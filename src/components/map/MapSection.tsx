"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import type { Map as MlMap, Marker as MlMarker, Popup as MlPopup } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";
import { caseStudies, caseStudyTotals, formatTrees, thrivingPercent, type CaseStudy } from "@/data/caseStudies";
import { LAND_HANDOVER_ZOOM, LAND_SOURCE, TILEJSON_URL, VECTOR_SOURCE, buildMapStyle } from "./mapStyle";

/* -------------------------------------------------------------------------- */
/* Camera numbers                                                              */
/* -------------------------------------------------------------------------- */

/** A narrow lens: the globe reads almost like a plate in an atlas and shows nearly a full hemisphere. */
const FIELD_OF_VIEW = 12;
/** Middle of the six plantings, so all of them sit on the visible side of the globe. */
const OVERVIEW_CENTER: [number, number] = [45.5, 8];
/** Where the camera starts before it turns to the overview. */
const ENTRANCE_FROM = { lng: -68, lat: 30, scale: 0.44 };
const SITE_ZOOM = 4.35;
const MAX_ZOOM = 9;
/** Distance from a place on the map up to the bottom edge of its popup card. */
const POPUP_LIFT = 58;
const MOBILE_QUERY = "(max-width: 899px)";
const TILES_KEY = "fm:tile-template";

const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Starts gently, then a long graceful ease out. */
const softOut = (t: number) => 1 - Math.pow(1 - Math.pow(t, 1.3), 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Distance from the camera to the map centre, in pixels. */
const focalLength = (height: number) => (0.5 * height) / Math.tan((FIELD_OF_VIEW * DEG) / 2);
/** The sphere's radius in MapLibre's terms for a wanted radius of the globe's outline on screen. */
const sphereForOutline = (outline: number, f: number) => (outline * outline + outline * Math.hypot(outline, f)) / f;
/** The radius of the globe's outline on screen for a sphere radius. */
const outlineForSphere = (sphere: number, f: number) => (f * sphere) / Math.sqrt(f * f + 2 * f * sphere);
const sphereAtZoom = (zoom: number, lat: number) => (512 * Math.pow(2, zoom)) / (2 * Math.PI * Math.cos(lat * DEG));
const zoomForSphere = (sphere: number, lat: number) => Math.log2((sphere * 2 * Math.PI * Math.cos(lat * DEG)) / 512);

function angleBetween(a: [number, number], b: [number, number]) {
  const [l1, p1, l2, p2] = [a[0] * DEG, a[1] * DEG, b[0] * DEG, b[1] * DEG];
  const cos = Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l2 - l1);
  return Math.acos(clamp(cos, -1, 1)) / DEG;
}

type Layout = { w: number; h: number; mobile: boolean; left: number };
type Camera = {
  center: [number, number];
  zoom: number;
  padding: { top: number; bottom: number; left: number; right: number };
};

/* -------------------------------------------------------------------------- */
/* The map itself                                                              */
/* -------------------------------------------------------------------------- */

/**
 * The tile address changes weekly, so it has to be looked up. The last good
 * answer is remembered: with it, a laptop that has shown the map once can show
 * it again from the browser cache with no network at all.
 */
async function resolveTileTemplate(): Promise<string | null> {
  let remembered: string | null = null;
  try {
    remembered = window.localStorage.getItem(TILES_KEY);
  } catch {
    /* private mode */
  }
  try {
    const abort = new AbortController();
    const timer = window.setTimeout(() => abort.abort(), remembered ? 2000 : 4000);
    const res = await fetch(TILEJSON_URL, { signal: abort.signal });
    window.clearTimeout(timer);
    if (res.ok) {
      const json: { tiles?: unknown } = await res.json();
      const template = Array.isArray(json.tiles) ? json.tiles[0] : null;
      if (typeof template === "string" && template.startsWith("https://")) {
        try {
          window.localStorage.setItem(TILES_KEY, template);
        } catch {
          /* private mode */
        }
        return template;
      }
    }
  } catch {
    /* offline or too slow: use what we remember */
  }
  return remembered;
}

/**
 * The one place that knows which map library is in use.
 *
 * MOVING TO MAPBOX LATER: swap the import for `mapbox-gl`, set
 * `lib.accessToken = "<token>"`, and pass a Mapbox style URL as `style`
 * (or keep `buildMapStyle` and point its vector source at Mapbox tiles).
 * Marker, Popup, jumpTo, flyTo and the events used below have the same names
 * there. Drop the worker line and `setVerticalFieldOfView`, which are MapLibre only.
 */
async function createMap(container: HTMLElement, tiles: string | null, camera: Camera) {
  const lib = await import("maplibre-gl");
  // MapLibre 6 ships its worker as a separate module; the bundler hands us its address.
  if (!lib.getWorkerUrl()) {
    lib.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
  }
  const map = new lib.Map({
    container,
    style: buildMapStyle({ tiles, pins: caseStudies.map((c) => c.coords) }),
    center: camera.center,
    zoom: camera.zoom,
    minZoom: -2,
    // Raised to MAX_ZOOM once the first tile has arrived (see LAND_HANDOVER_ZOOM).
    maxZoom: LAND_HANDOVER_ZOOM - 0.05,
    attributionControl: { compact: true },
    // The page keeps scrolling over the map: zoom needs Ctrl or Cmd, or a pinch.
    cooperativeGestures: true,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    boxZoom: false,
    keyboard: false,
    fadeDuration: 450,
    canvasContextAttributes: { antialias: true },
    locale: {
      "CooperativeGesturesHandler.WindowsHelpText": "Hold Ctrl and scroll to zoom the map",
      "CooperativeGesturesHandler.MacHelpText": "Hold ⌘ and scroll to zoom the map",
      "CooperativeGesturesHandler.MobileHelpText": "Use two fingers to move the map",
    },
  });
  map.touchZoomRotate.disableRotation();
  map.setVerticalFieldOfView(FIELD_OF_VIEW);
  map.jumpTo(camera);
  return { lib, map };
}

/* -------------------------------------------------------------------------- */
/* Icons                                                                       */
/* -------------------------------------------------------------------------- */

const LeafIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2.6 13.4C2.2 7.2 6 2.9 13.4 2.6c.3 7.4-4 11.2-10.8 10.8Z" fill="currentColor" />
    <path d="M2.4 13.6 8.6 7.4" stroke="#fbf7ee" strokeOpacity="0.75" strokeWidth="1" strokeLinecap="round" />
  </svg>
);
const PlaceIcon = () => (
  <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path
      d="M6 11s3.6-3.3 3.6-6.2A3.6 3.6 0 0 0 6 1.2a3.6 3.6 0 0 0-3.6 3.6C2.4 7.7 6 11 6 11Z"
      stroke="currentColor"
      strokeWidth="1.1"
    />
    <circle cx="6" cy="4.8" r="1.1" fill="currentColor" />
  </svg>
);
const SproutIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M7 12.6V6.4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M7 7.2C7 4.6 5.3 3 2.4 3c0 2.7 1.7 4.2 4.6 4.2Z" fill="currentColor" />
    <path d="M7 5.6c0-2.2 1.5-3.6 4.2-3.6 0 2.3-1.5 3.6-4.2 3.6Z" fill="currentColor" opacity="0.7" />
  </svg>
);
const HandsIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path
      d="M7 11.6s-4.4-2.5-4.4-5.5A2.4 2.4 0 0 1 7 4.8a2.4 2.4 0 0 1 4.4 1.3c0 3-4.4 5.5-4.4 5.5Z"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
  </svg>
);
const CloseIcon = () => (
  <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="m2 2 8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const ArrowIcon = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" style={back ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M2.5 8h11M9.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const PlusIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);
const MinusIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2.5 8h11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);
const GlobeIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="5.6" stroke="currentColor" strokeWidth="1.2" />
    <path d="M2.4 8h11.2M8 2.4c2 1.6 2.9 3.5 2.9 5.6S10 12 8 13.6C6 12 5.1 10.1 5.1 8S6 4 8 2.4Z" stroke="currentColor" strokeWidth="1.1" />
  </svg>
);
const ArchIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3.5 14V7.2C3.5 4.4 5.6 2.6 8 1.6c2.4 1 4.5 2.8 4.5 5.6V14" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M2 14h12" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Pieces                                                                      */
/* -------------------------------------------------------------------------- */

function Pin({ study, active, onSelect }: { study: CaseStudy; active: boolean; onSelect: () => void }) {
  const pressedAt = useRef<{ x: number; y: number } | null>(null);
  return (
    <div className="fm-pin-body">
      <button
        type="button"
        className="fm-pin-pill"
        aria-pressed={active}
        aria-label={`${study.place}, ${study.country}. ${formatTrees(study.trees)} trees. Show this planting.`}
        onPointerDown={(e) => {
          pressedAt.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          const from = pressedAt.current;
          pressedAt.current = null;
          // Dragging the globe by a pin is a drag, not a choice. Keyboard "clicks" have detail 0.
          if (from && e.detail > 0 && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) return;
          onSelect();
        }}
      >
        <LeafIcon />
        <span>{formatTrees(study.trees)}</span>
        <span className="fm-pin-tip" aria-hidden="true">
          <b>{study.place}</b>
          <span>, {study.country}</span>
        </span>
      </button>
      <span className="fm-pin-stem" aria-hidden="true" />
      <span className="fm-pin-dot" aria-hidden="true">
        <span className="fm-pin-ripple" />
        <span className="fm-pin-ring" />
        <span className="fm-pin-ring" />
      </span>
    </div>
  );
}

function PopupCard({ study, onClose }: { study: CaseStudy; onClose: () => void }) {
  return (
    <article className="fm-pop" role="group" aria-label={`${study.title}. ${study.place}, ${study.country}`}>
      <div className="fm-pop-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={study.image}
          alt={study.imageAlt}
          width={1500}
          height={1000}
          draggable={false}
          style={{ objectPosition: study.imageFocus }}
        />
        <button type="button" className="fm-pop-close" aria-label="Close this card" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div className="fm-pop-body">
        <h3 className="fm-pop-title">{study.title}</h3>
        <p className="fm-pop-place">
          <PlaceIcon />
          {study.place}, {study.country}
        </p>
        <dl className="fm-pop-facts">
          <div>
            <dt>Trees</dt>
            <dd>{formatTrees(study.trees)}</dd>
          </div>
          <div>
            <dt>Species</dt>
            <dd>{study.species}</dd>
          </div>
          <div>
            <dt>Planted</dt>
            <dd>{study.planted}</dd>
          </div>
        </dl>
        <p className="fm-pop-summary">{study.summary}</p>
        <p className="fm-pop-care">
          <span className="fm-pop-meter" aria-hidden="true">
            <i style={{ width: `${thrivingPercent(study)}%` }} />
          </span>
          <b>{study.survival}</b>
          <span className="fm-pop-carer">
            <HandsIcon />
            <span className="fm-sr">Cared for by </span>
            <span>{study.caretaker}</span>
          </span>
        </p>
        <button type="button" className="fm-pop-more">
          Read the full story
          <ArrowIcon />
        </button>
      </div>
    </article>
  );
}

function Person({ study, leaving = false, dir }: { study: CaseStudy; leaving?: boolean; dir: 1 | -1 }) {
  const { person } = study;
  const delay = (i: number) => ({ "--fm-i": i }) as React.CSSProperties;
  return (
    <div
      className={`fm-person ${leaving ? "fm-person-out" : "fm-person-in"}`}
      style={{ "--fm-dir": dir } as React.CSSProperties}
      aria-hidden={leaving || undefined}
    >
      <div className="fm-person-top" style={delay(0)}>
        <div className="fm-portrait">
          <span className="fm-portrait-line arch" aria-hidden="true" />
          <div className="fm-portrait-frame arch">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={person.photo}
              alt={person.photoAlt}
              width={900}
              height={900}
              draggable={false}
              style={{ objectPosition: person.photoFocus }}
            />
          </div>
        </div>
        <div className="fm-person-id">
          <h3 className="fm-person-name">{person.name}</h3>
          <p className="fm-person-role">{person.role}</p>
          <p className="fm-person-for">
            <SproutIcon />
            <span>{person.dedication}</span>
          </p>
        </div>
      </div>
      <blockquote className="fm-quote" style={delay(2)}>
        <p>{person.intention}</p>
      </blockquote>
      <div className="fm-facts-wrap" style={delay(3)}>
        <dl className="fm-facts">
          <dt>Place</dt>
          <dd>
            {study.place}, {study.country}
          </dd>
          <dt>Trees</dt>
          <dd>
            {formatTrees(study.trees)}, {study.species.toLowerCase()}
          </dd>
          <dt>Cared for by</dt>
          <dd>{study.caretaker}</dd>
        </dl>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* The section                                                                 */
/* -------------------------------------------------------------------------- */

type View = { index: number | null; prev: number | null; dir: 1 | -1; stamp: number };

export default function MapSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const statRefs = useRef<(HTMLElement | null)[]>([]);

  const mapRef = useRef<MlMap | null>(null);
  const popupRef = useRef<MlPopup | null>(null);
  const flight = useRef(0);
  const reducedRef = useRef(false);
  const inViewRef = useRef(false);
  const layoutRef = useRef<() => Layout>(() => ({ w: 0, h: 0, mobile: false, left: 0 }));

  const [pinNodes, setPinNodes] = useState<HTMLElement[] | null>(null);
  const [popupNode, setPopupNode] = useState<HTMLElement | null>(null);
  const [view, setView] = useState<View>({ index: null, prev: null, dir: 1, stamp: 0 });
  const [popupOpen, setPopupOpen] = useState(false);
  const [entered, setEntered] = useState(false);
  const [away, setAway] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  const viewRef = useRef(view);
  const awayRef = useRef(away);
  useEffect(() => {
    viewRef.current = view;
    awayRef.current = away;
  }, [view, away]);

  const active = view.index;
  const study = active == null ? null : caseStudies[active];

  /* ----- Cameras ----- */

  const overviewCamera = useCallback((m: Layout): Camera & { outline: number } => {
    const outline = Math.min(m.h * 0.42, (m.w - m.left) * 0.43);
    const sphere = sphereForOutline(outline, focalLength(m.h));
    return {
      center: OVERVIEW_CENTER,
      zoom: zoomForSphere(sphere, OVERVIEW_CENTER[1]),
      padding: { left: m.left, right: 0, top: 0, bottom: 0 },
      outline,
    };
  }, []);

  /** Puts the place where its popup card fits above it, in the part of the map the panel does not cover. */
  const siteCamera = useCallback((s: CaseStudy, m: Layout): Camera => {
    const cardHeight = m.mobile ? 388 : 480;
    const stack = cardHeight + POPUP_LIFT;
    const pinY = clamp((m.h + stack) / 2, stack + 14, m.h - 40);
    return {
      center: s.coords,
      zoom: SITE_ZOOM,
      padding: { left: m.left, right: 0, top: clamp(2 * pinY - m.h, 0, m.h - 80), bottom: 0 },
    };
  }, []);

  /* ----- Choosing a planting ----- */

  const show = useCallback((index: number, dir: 1 | -1) => {
    setView((v) =>
      v.index === index ? v : { index, prev: v.index, dir, stamp: v.stamp + 1 },
    );
  }, []);

  // The outgoing person only needs to stay mounted while it fades.
  useEffect(() => {
    if (view.prev == null) return;
    const stamp = view.stamp;
    const timer = window.setTimeout(() => {
      setView((v) => (v.stamp === stamp ? { ...v, prev: null } : v));
    }, 420);
    return () => window.clearTimeout(timer);
  }, [view.prev, view.stamp]);

  const goTo = useCallback(
    (raw: number, dir: 1 | -1 = 1) => {
      const count = caseStudies.length;
      const index = ((raw % count) + count) % count;
      const map = mapRef.current;
      const same = viewRef.current.index === index;
      show(index, dir);
      if (!map) return;

      const camera = siteCamera(caseStudies[index], layoutRef.current());
      const token = ++flight.current;
      setPopupOpen(false);
      setAway(true);
      if (reducedRef.current) {
        map.jumpTo(camera);
        setPopupOpen(true);
        return;
      }
      const centre = map.getCenter();
      const hop = angleBetween([centre.lng, centre.lat], camera.center);
      const settled = same && hop < 1.5 && Math.abs(map.getZoom() - camera.zoom) < 0.2;
      const duration = settled ? 500 : clamp(1900 + hop * 17, 2000, 3400);
      map.once("moveend", () => {
        if (flight.current === token) setPopupOpen(true);
      });
      map.flyTo({ ...camera, duration, curve: 1.3, essential: true, easing: easeInOut });
    },
    [show, siteCamera],
  );

  const resetView = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    flight.current++;
    setPopupOpen(false);
    setAway(false);
    const camera = overviewCamera(layoutRef.current());
    if (reducedRef.current) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: 2400, curve: 1.2, essential: true, easing: easeInOut });
  }, [overviewCamera]);

  const zoomBy = useCallback((delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    flight.current++;
    setAway(true);
    map.easeTo({ zoom: map.getZoom() + delta, duration: reducedRef.current ? 0 : 520, essential: true });
  }, []);

  /* ----- Popup follows the state ----- */

  useEffect(() => {
    const map = mapRef.current;
    const popup = popupRef.current;
    if (!map || !popup) return;
    if (popupOpen && active != null) popup.setLngLat(caseStudies[active].coords).addTo(map);
    else popup.remove();
  }, [popupOpen, active, popupNode]);

  useEffect(() => {
    pinNodes?.forEach((node, i) => {
      node.dataset.active = i === active ? "1" : "0";
      node.dataset.open = i === active && popupOpen ? "1" : "0";
    });
  }, [pinNodes, active, popupOpen]);

  /* ----- Keys: left and right walk through the plantings, Escape closes the card ----- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!inViewRef.current || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("input, textarea, select, [contenteditable='true']")) return;
      const current = viewRef.current.index;
      if (e.key === "Escape") {
        setPopupOpen(false);
      } else if (current != null && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        goTo(current + dir, dir);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo]);

  /* ----- Header reveal and the three figures counting up ----- */

  useEffect(() => {
    const section = sectionRef.current;
    const head = headRef.current;
    if (!section || !head) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = [caseStudyTotals.trees, caseStudyTotals.plantings, caseStudyTotals.countries];
    let tween: gsap.core.Tween | undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        section.dataset.inview = "1";
        if (reduced) return;
        const counter = { t: 0 };
        tween = gsap.to(counter, {
          t: 1,
          duration: 2,
          delay: 0.35,
          ease: "power2.out",
          onUpdate: () => {
            statRefs.current.forEach((el, i) => {
              if (el) el.textContent = formatTrees(Math.round(targets[i] * counter.t));
            });
          },
        });
      },
      { threshold: 0.25 },
    );
    io.observe(head);
    return () => {
      io.disconnect();
      tween?.kill();
      statRefs.current.forEach((el, i) => {
        if (el) el.textContent = formatTrees(targets[i]);
      });
    };
  }, []);

  /* ----- The map: created when the section comes near, removed on unmount ----- */

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    const mapEl = mapElRef.current;
    const veil = veilRef.current;
    const panel = panelRef.current;
    if (!section || !frame || !mapEl || !veil || !panel) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reducedRef.current = reduced;

    let disposed = false;
    let map: MlMap | null = null;
    const markers: MlMarker[] = [];
    const nodes: HTMLElement[] = [];
    const timers: number[] = [];
    const ctx = gsap.context(() => {});
    let shade: HTMLElement | null = null;

    let staged = false; // camera in its starting pose, canvas visible
    let played = false; // entrance started
    let finished = false; // entrance done, everything live
    let wanted = false; // the map is far enough into view for the entrance
    let landReady = false;

    const measure = (): Layout => {
      const mobile = window.matchMedia(MOBILE_QUERY).matches;
      return {
        w: frame.clientWidth,
        h: frame.clientHeight,
        mobile,
        left: mobile ? 0 : panel.offsetLeft + panel.offsetWidth,
      };
    };
    layoutRef.current = measure;

    /** Keeps the CSS glow, orbit lines and sphere shading exactly on the globe. */
    const syncGlobe = () => {
      if (!map) return;
      const centre = map.getCenter();
      const at = map.project(centre);
      const w = frame.clientWidth || 1;
      const h = frame.clientHeight || 1;
      const outline = outlineForSphere(sphereAtZoom(map.getZoom(), centre.lat), focalLength(h));
      const fit = Math.min(w, h);
      // Fade the globe dressing out as the earth grows past the frame.
      const alpha = clamp((0.92 * fit - outline) / (0.3 * fit), 0, 1);
      frame.style.setProperty("--fm-gx", `${at.x.toFixed(2)}px`);
      frame.style.setProperty("--fm-gy", `${at.y.toFixed(2)}px`);
      frame.style.setProperty("--fm-gr", `${outline.toFixed(2)}px`);
      frame.style.setProperty("--fm-ga", alpha.toFixed(3));
    };

    const setCard = (open: number, m: Layout) => {
      const from = m.mobile ? { x: 6, y: 6, r: 28 } : { x: 13, y: 9, r: 44 };
      frame.style.setProperty("--fm-cx", `${(from.x * (1 - open)).toFixed(3)}%`);
      frame.style.setProperty("--fm-cy", `${(from.y * (1 - open)).toFixed(3)}%`);
      frame.style.setProperty("--fm-cr", `${(from.r * (1 - open)).toFixed(2)}px`);
      frame.style.setProperty("--fm-cs", (0.965 + 0.035 * open).toFixed(4));
      frame.style.setProperty("--fm-card", (1 - open * open).toFixed(3));
    };

    /** The entrance camera at progress 0..1: far and turned away, easing round to the overview. */
    const pose = (p: number, m: Layout) => {
      if (!map) return;
      const to = overviewCamera(m);
      const lng = lerp(ENTRANCE_FROM.lng, to.center[0], p);
      const lat = lerp(ENTRANCE_FROM.lat, to.center[1], p);
      const outline = lerp(to.outline * ENTRANCE_FROM.scale, to.outline, p);
      const sphere = sphereForOutline(outline, focalLength(m.h));
      map.jumpTo({
        center: [lng, lat],
        zoom: zoomForSphere(sphere, lat),
        padding: { left: to.padding.left * p, right: 0, top: 0, bottom: 0 },
      });
    };

    const onWheel = (e: WheelEvent) => {
      if (e.defaultPrevented) e.stopPropagation();
    };

    const pinParts = () =>
      nodes.map((node) => ({
        body: node.querySelector<HTMLElement>(".fm-pin-body"),
        ripple: node.querySelector<HTMLElement>(".fm-pin-ripple"),
      }));

    const finish = () => {
      if (finished || disposed || !map) return;
      finished = true;
      frame.dataset.phase = "live";
      const cam = overviewCamera(measure());
      map.setMinZoom(Math.max(-2, cam.zoom - 0.7));
      setEntered(true);
      section.dataset.ready = "1";
    };

    /** No choreography: straight to the final picture. */
    const settle = () => {
      if (!map) return;
      staged = played = true;
      const m = measure();
      map.jumpTo(overviewCamera(m));
      setCard(1, m);
      mapEl.dataset.visible = "1";
      gsap.set(veil, { opacity: 0 });
      gsap.set(panel, { x: 0, y: 0, autoAlpha: 1 });
      // Pins are rendered by React a moment after the markers exist.
      const reveal = () => {
        const parts = pinParts();
        if (parts.some((p) => !p.body)) {
          timers.push(window.setTimeout(reveal, 30));
          return;
        }
        parts.forEach((p) => gsap.set(p.body, { autoAlpha: 1 }));
      };
      reveal();
      show(0, 1);
      finish();
    };

    const stage = () => {
      if (staged || disposed || !map) return;
      staged = true;
      pose(0, measure());
      mapEl.dataset.visible = "1";
    };

    const play = () => {
      if (played || disposed || !map) return;
      played = true;
      stage();
      const m = measure();
      frame.dataset.phase = "opening";
      setCard(0, m);
      const state = { open: 0, p: 0 };

      ctx.add(() => {
        const tl = gsap.timeline({ onComplete: finish });
        // The card opens out to full bleed while the earth turns towards the plantings.
        tl.to(state, { open: 1, duration: 2.5, ease: "power3.inOut", onUpdate: () => setCard(state.open, m) }, 0);
        tl.to(state, { p: 1, duration: 3.2, ease: softOut, onUpdate: () => pose(state.p, m) }, 0);
        tl.to(veil, { opacity: 0, duration: 1.9, ease: "power2.out" }, 0.1);

        // Pins land west to east, each with a soft overshoot and a ripple on the ground.
        const order = caseStudies.map((_, i) => i).sort((a, b) => caseStudies[a].coords[0] - caseStudies[b].coords[0]);
        tl.add(() => {
          const parts = pinParts();
          order.forEach((index, n) => {
            const { body, ripple } = parts[index];
            if (!body) return;
            gsap.fromTo(
              body,
              { y: -42, scale: 0.5, autoAlpha: 0 },
              { y: 0, scale: 1, autoAlpha: 1, duration: 0.8, delay: n * 0.13, ease: "back.out(2.1)" },
            );
            if (ripple) {
              gsap.fromTo(
                ripple,
                { scale: 0.6, opacity: 0.95 },
                { scale: 6, opacity: 0, duration: 1.2, delay: n * 0.13 + 0.3, ease: "power2.out" },
              );
            }
          });
        }, 2.55);

        // Then the person: the panel slides in, and the first planting is chosen as it settles.
        tl.to(panel, { x: 0, y: 0, autoAlpha: 1, duration: 1.05, ease: "power3.out" }, 3.4);
        tl.add(() => show(0, 1), 3.78);
        tl.to({}, { duration: 0.25 }, 4.45);
      });
    };

    const maybePlay = () => {
      if (wanted && landReady && !played) play();
    };

    const init = async () => {
      // Warm the photographs so the panel and the cards never pop in.
      caseStudies.forEach((c) => {
        new Image().src = c.image;
        new Image().src = c.person.photo;
      });

      let created: Awaited<ReturnType<typeof createMap>>;
      try {
        const tiles = await resolveTileTemplate();
        if (disposed) return;
        created = await createMap(mapEl, tiles, overviewCamera(measure()));
      } catch {
        // No WebGL, or the library failed to load: the people are still worth reading.
        if (disposed) return;
        frame.dataset.phase = "live";
        gsap.set(veil, { opacity: 0 });
        gsap.set(panel, { x: 0, y: 0, autoAlpha: 1 });
        setMapFailed(true);
        show(0, 1);
        section.dataset.ready = "1";
        return;
      }
      if (disposed) {
        created.map.remove();
        return;
      }
      const { lib } = created;
      map = created.map;
      mapRef.current = map;

      // Tile, glyph or network trouble must never surface: the bundled land is enough to carry the map.
      map.on("error", () => {});

      // Sphere shading sits between the canvas and the pins.
      shade = document.createElement("div");
      shade.className = "fm-shade";
      shade.setAttribute("aria-hidden", "true");
      map.getCanvasContainer().insertBefore(shade, map.getCanvas().nextSibling);

      caseStudies.forEach((c) => {
        const node = document.createElement("div");
        node.className = "fm-pin";
        nodes.push(node);
        markers.push(
          new lib.Marker({ element: node, anchor: "bottom", offset: [0, 5], opacityWhenCovered: "0" })
            .setLngLat(c.coords)
            .addTo(created.map),
        );
      });
      const popupHost = document.createElement("div");
      popupRef.current = new lib.Popup({
        closeButton: false,
        closeOnClick: false,
        focusAfterOpen: false,
        anchor: "bottom",
        offset: [0, -POPUP_LIFT],
        maxWidth: "none",
        className: "fm-popup",
        locationOccludedOpacity: 0,
      }).setDOMContent(popupHost);
      setPinNodes(nodes);
      setPopupNode(popupHost);

      map.on("move", syncGlobe);
      map.on("resize", () => {
        syncGlobe();
        if (!map || !finished) return;
        const cam = overviewCamera(measure());
        map.setMinZoom(Math.max(-2, cam.zoom - 0.7));
        if (!awayRef.current) map.jumpTo(cam);
      });
      map.on("moveend", (e) => {
        // Only movement the visitor made counts as "away from the overview".
        if ((e as { originalEvent?: Event }).originalEvent) setAway(true);
      });
      map.on("click", (e) => {
        const target = e.originalEvent?.target as Element | null;
        if (target?.closest?.(".fm-pin")) return;
        setPopupOpen(false);
      });
      // A wheel turn the map has used for zooming (Ctrl or Cmd held, or a pinch)
      // must not also reach the page's smooth scroller. Every other wheel turn
      // passes straight through, so the page never gets stuck on the map.
      mapEl.addEventListener("wheel", onWheel);
      // Once a real tile has arrived the map may zoom past the bundled land.
      const onTile = (e: { sourceId?: string; tile?: unknown }) => {
        if (e.sourceId !== VECTOR_SOURCE || !e.tile || !map) return;
        map.off("sourcedata", onTile);
        map.setMaxZoom(MAX_ZOOM);
      };
      map.on("sourcedata", onTile);

      const w = window as unknown as { __fmMap?: MlMap };
      w.__fmMap = map;
      syncGlobe();

      if (reduced) {
        settle();
        return;
      }

      // The entrance waits for the bundled land, so the globe never opens empty.
      const landCheck = () => {
        if (!map || landReady) return;
        if (map.getSource(LAND_SOURCE) && map.isSourceLoaded(LAND_SOURCE)) {
          landReady = true;
          map.off("sourcedata", landCheck);
          maybePlay();
        }
      };
      map.on("sourcedata", landCheck);
      timers.push(
        window.setTimeout(() => {
          landReady = true;
          maybePlay();
        }, 2500),
      );

      // While still off screen the map sits at the overview so those tiles are
      // already in memory when the camera arrives there. Then it takes its
      // starting pose and becomes visible.
      map.once("idle", stage);
      timers.push(window.setTimeout(stage, 2800));
    };

    // 1. Build the map when the section is within a screen of the viewport.
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        void init();
      },
      { rootMargin: "100% 0px 100% 0px" },
    );
    near.observe(section);

    // 2. Play the entrance once about a third of the map is on screen.
    const enter = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          inViewRef.current = e.isIntersecting;
          if (e.isIntersecting && e.intersectionRatio >= 0.35) {
            wanted = true;
            maybePlay();
          }
        }
      },
      { threshold: [0, 0.35] },
    );
    enter.observe(frame);

    return () => {
      disposed = true;
      near.disconnect();
      enter.disconnect();
      mapEl.removeEventListener("wheel", onWheel);
      timers.forEach((t) => window.clearTimeout(t));
      ctx.revert();
      gsap.killTweensOf([veil, panel]);
      nodes.forEach((n) => gsap.killTweensOf(n.querySelectorAll("*")));
      popupRef.current?.remove();
      popupRef.current = null;
      markers.forEach((m) => m.remove());
      shade?.remove();
      map?.remove();
      mapRef.current = null;
      const w = window as unknown as { __fmMap?: MlMap };
      if (w.__fmMap === map) delete w.__fmMap;
      setPinNodes(null);
      setPopupNode(null);
    };
  }, [overviewCamera, show]);

  /* ----- Render ----- */

  const count = caseStudies.length;
  const stats = [
    { label: "Trees planted", value: caseStudyTotals.trees },
    { label: "Plantings", value: caseStudyTotals.plantings },
    { label: "Countries", value: caseStudyTotals.countries },
  ];

  return (
    <section id="impact" ref={sectionRef} className="fm-section" aria-labelledby="fm-title">
      <header ref={headRef} className="fm-head">
        <div className="fm-head-copy">
          <p className="eyebrow fm-eyebrow fm-reveal">Where it grows</p>
          <h2 id="fm-title" className="display fm-title fm-reveal" style={{ "--fm-i": 1 } as React.CSSProperties}>
            Every tree has a place, and a person who meant it.
          </h2>
          <p className="fm-lede fm-reveal" style={{ "--fm-i": 2 } as React.CSSProperties}>
            A few of the plantings so far. Choose a place to meet the person behind it.
          </p>
        </div>
        <div className="fm-aside fm-reveal" style={{ "--fm-i": 3 } as React.CSSProperties}>
          <dl className="fm-stats">
            {stats.map((s, i) => (
              <div key={s.label} className="fm-stat">
                <dt>{s.label}</dt>
                <dd
                  ref={(el) => {
                    statRefs.current[i] = el;
                  }}
                >
                  {formatTrees(s.value)}
                </dd>
              </div>
            ))}
          </dl>
          <p className="fm-chip">Sample data for this preview</p>
        </div>
      </header>

      <div className="fm-stage">
        <div ref={frameRef} className="fm-frame" data-phase="pre">
          <div className="fm-backdrop" aria-hidden="true" />
          <div className="fm-orbit fm-orbit-2" aria-hidden="true" />
          <div className="fm-orbit fm-orbit-1" aria-hidden="true" />
          <div className="fm-aura" aria-hidden="true" />
          <div ref={mapElRef} className="fm-map" />
          <div ref={veilRef} className="fm-veil" aria-hidden="true" />

          {!mapFailed && (
            <div className="fm-controls" data-shown={entered ? "1" : "0"}>
              <div className="fm-zoom" role="group" aria-label="Zoom">
                <button type="button" className="fm-ctl" aria-label="Zoom in" onClick={() => zoomBy(1)}>
                  <PlusIcon />
                </button>
                <button type="button" className="fm-ctl" aria-label="Zoom out" onClick={() => zoomBy(-1)}>
                  <MinusIcon />
                </button>
              </div>
              <button type="button" className="fm-reset" onClick={resetView} disabled={!away} aria-label="Reset view">
                <GlobeIcon />
                <span>Reset view</span>
              </button>
            </div>
          )}
          {mapFailed && (
            <p className="fm-fallback-note">
              The map needs WebGL, which this browser has switched off. The people and their plantings are all here.
            </p>
          )}
        </div>

        <aside ref={panelRef} className="fm-panel" aria-label="The person behind the selected planting">
          <div className="fm-panel-scroll">
            <p className="eyebrow fm-panel-eyebrow">
              The person behind it
              <ArchIcon />
            </p>
            <div className="fm-panel-live" aria-live="polite" aria-atomic="true">
              {view.prev != null && (
                <Person key={`out-${view.stamp}`} study={caseStudies[view.prev]} dir={view.dir} leaving />
              )}
              {study && <Person key={`in-${view.stamp}`} study={study} dir={view.dir} />}
            </div>
          </div>
          <div className="fm-panel-nav">
            <button
              type="button"
              className="fm-nav-btn"
              aria-label="Previous planting"
              disabled={active == null}
              onClick={() => active != null && goTo(active - 1, -1)}
            >
              <ArrowIcon back />
            </button>
            <button
              type="button"
              className="fm-nav-btn"
              aria-label="Next planting"
              disabled={active == null}
              onClick={() => active != null && goTo(active + 1, 1)}
            >
              <ArrowIcon />
            </button>
            <span className="fm-progress" aria-hidden="true">
              <i style={{ width: `${(((active ?? 0) + 1) / count) * 100}%` }} />
            </span>
            <p className="fm-count" aria-label={`Planting ${(active ?? 0) + 1} of ${count}`}>
              {(active ?? 0) + 1} <i>/</i> {count}
            </p>
          </div>
        </aside>
      </div>

      {pinNodes?.map((node, i) =>
        createPortal(
          <Pin study={caseStudies[i]} active={i === active} onSelect={() => goTo(i, i >= (active ?? 0) ? 1 : -1)} />,
          node,
          caseStudies[i].id,
        ),
      )}
      {popupNode &&
        study &&
        createPortal(
          <PopupCard key={`${study.id}-${view.stamp}`} study={study} onClose={() => setPopupOpen(false)} />,
          popupNode,
        )}
    </section>
  );
}
