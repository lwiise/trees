"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects, where, whereChipHref, whereLevels, whereTourTree, whereUi, type TpiPlace, type TpiProject } from "@/lib/tpi-map";
import { Icon } from "../brand";
import { scrollToTarget } from "../shell/store";
import { useShellZone } from "../shell/zone";
import { clock } from "./clock";
import { createEngine, EARTH, type Engine, type EngineNodes, type Frame, type Readout, type Target } from "./engine";
import { DEM_ATTRIBUTION, MAP_CREDITS } from "./mapStyle";
import ProjectPanel from "./ProjectPanel";
import RecordCard from "./RecordCard";
import TimeAxis from "./TimeAxis";
import { formatCoord, formatCount, getTree, neighbour, totals, treeRecord } from "./trees";
import "maplibre-gl/dist/maplibre-gl.css";
import "./where.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 3, "Where it grows": find the tree.
 *
 * A pinned stage with a full-bleed map and a viewfinder that never moves. The
 * visitor goes from the whole Earth down to one tree and its record in four
 * levels (scroll, the tabs, the arrow keys or a click), then across the globe
 * to the second project.
 *
 * Hand-over from the story: the section root paints nothing and takes no
 * clicks. Everything happens in the pinned stage (`data-tpi-stage="where"`).
 * `lead` is the number of window heights at the start of the pinned scroll
 * during which the stage is still being revealed: the Earth holds still.
 */

type Level = 0 | 1 | 2 | 3;
type ProjectId = TpiProject["id"];
type View = { level: Level; tree: string | null };
type Phase = "pre" | "in" | "on";

/** Scroll, in window heights after the lead: where each level starts, and where its tab lands. */
const EDGE = [0.9, 1.9, 2.9];
const ANCHOR = [0, 1.4, 2.4, 3.4];
/** The pinned scroll after the lead. The section is this plus one window height (the stage itself). */
const SPAN = 3.9;
/** The scroll counts as "pinned" two pixels early, so that a jump to exactly the top of the section does too. */
const EARLY = 2;
/** How long the interface takes to arrive: after it, its timings are the ordinary ones again. Milliseconds. */
const ARRIVAL = 2700;
const PHONE = "(max-width: 1099px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

const BY_ID = Object.fromEntries(projects.map((p) => [p.id, p])) as Record<ProjectId, TpiProject>;

function targetOf(v: View): Target {
  if (v.level === 0) return EARTH;
  if (v.level === 1) return { mode: "site", project: "ma", tree: null };
  if (v.level === 2) return { mode: "tree", project: "ma", tree: v.tree ?? whereTourTree };
  return v.tree ? { mode: "tree", project: "id", tree: v.tree } : { mode: "site", project: "id", tree: null };
}

/**
 * Where the mark of the level gauge sits for a scroll position (window heights after the lead):
 * on a level's tick at its anchor, half way to the next tick at the moment the level changes.
 */
function gaugeAt(p: number): number {
  if (p <= ANCHOR[0]) return 0;
  for (let i = 0; i < EDGE.length; i++) {
    if (p < EDGE[i]) return i + (0.5 * (p - ANCHOR[i])) / (EDGE[i] - ANCHOR[i]);
    if (p < ANCHOR[i + 1]) return i + 0.5 + (0.5 * (p - EDGE[i])) / (ANCHOR[i + 1] - EDGE[i]);
  }
  return EDGE.length;
}

const noop = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** A scale bar length that reads well: 1, 2 or 5 times a power of ten. */
function niceLength(max: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  const lead = max / pow;
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * pow;
}

/* ---------------------------------- Pieces --------------------------------- */

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 8.5h3.2l1.6-2.4h7.4l1.6 2.4h3.2v10h-17z" />
      <circle cx="12" cy="13.4" r="3.3" />
    </svg>
  );
}

function Pin({ p, onGo }: { p: TpiProject; onGo: () => void }) {
  return (
    <button type="button" className="tpm-pin" onClick={onGo} aria-label={`${whereUi.pin.go} ${p.country}: ${formatCount(p.trees)} ${whereUi.panel.trees} ${whereUi.pin.funded}`}>
      <span className="tpm-pin__dot" aria-hidden="true" />
      <span className="tpm-pin__label" aria-hidden="true">
        <span className="tpm-k">
          {p.no} · {p.country}
        </span>
        <span className="tpm-pin__n tpi-num">
          {formatCount(p.trees)} <small>{whereUi.pin.funded}</small>
        </span>
      </span>
    </button>
  );
}

function CodeTag({ p }: { p: TpiProject }) {
  return (
    <span className="tpm-codetag">
      <Icon name="pine-tree" />
      <b>{p.code}</b>
      <span>{p.plot.name}</span>
    </span>
  );
}

function Place({ place, p }: { place: TpiPlace; p: TpiProject }) {
  if (place.kind === "photo") {
    return (
      <span className="tpm-place" data-kind="photo">
        <span className="tpm-place__icon">
          <CameraIcon />
        </span>
        <span className="tpm-place__pop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.photo.src} alt="" loading="lazy" decoding="async" />
          <span>
            <b>{place.title}</b>
            <i>{place.note}</i>
            <i className="tpm-k">{whereUi.panel.sampleImage}</i>
          </span>
        </span>
      </span>
    );
  }
  return (
    <span className="tpm-place" data-kind="nursery">
      <span className="tpm-place__icon">
        <Icon name="sprout" />
      </span>
      <span className="tpm-place__label">
        <b>{place.title}</b>
        <i>{place.note}</i>
      </span>
    </span>
  );
}

/** The person behind a tree: on wide screens a card of its own, to the left of the viewfinder. */
function PersonCard({ person, open }: { person: TpiProject["person"] | null; open: boolean }) {
  // The card keeps its last person while it fades away.
  const [last, setLast] = useState(person);
  if (person && person !== last) setLast(person);
  const who = person ?? last;
  const shown = open && person !== null;
  if (!who) return null;
  return (
    <aside className="tpm-who tpm-card" data-open={shown ? "1" : "0"} inert={!shown}>
      <p className="tpm-k tpm-who__k">
        <span>{whereUi.record.behind}</span>
        <span>{whereUi.record.sampleStory}</span>
      </p>
      <div className="tpm-who__row">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={who.photo} alt={who.alt} loading="lazy" decoding="async" />
        <p>
          <b>{who.name}</b>
          <span>{who.role}</span>
        </p>
      </div>
      <blockquote>{who.quote}</blockquote>
    </aside>
  );
}

/* --------------------------------- Section --------------------------------- */

export default function WhereSection({ lead = 0 }: { lead?: number }) {
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const winRef = useRef<HTMLDivElement>(null);
  const colRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const latRef = useRef<HTMLSpanElement>(null);
  const lngRef = useRef<HTMLSpanElement>(null);
  const scaleRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  /** A tab or button is scrolling the page to a level: the levels passed on the way are not visited. */
  const travel = useRef<{ level: Level; until: number } | null>(null);
  const pinned = useRef(false);

  const [view, setView] = useState<View>({ level: 0, tree: null });
  const [phase, setPhase] = useState<Phase>("pre");
  const [mapState, setMapState] = useState<"idle" | "ready" | "failed">("idle");
  const [nodes, setNodes] = useState<EngineNodes | null>(null);
  const [away, setAway] = useState(false);
  /** The view the camera has landed on ("tree:ma"). The record card waits for it. */
  const [landed, setLanded] = useState<string | null>(null);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const mac = useSyncExternalStore(noop, isMac, () => false);

  const target = targetOf(view);
  const { mode } = target;
  const project = target.project ? BY_ID[target.project] : null;
  const record = mode === "tree" ? treeRecord(target.tree) : null;
  const here = `${mode}:${target.project ?? ""}`;
  const arrived = mapState === "failed" || landed === here;
  const level = view.level;

  /* ------------------------------ Moving around ----------------------------- */

  const goLevel = (n: Level, treeId?: string) => {
    setView({ level: n, tree: n === 2 ? (treeId ?? whereTourTree) : n === 3 ? (treeId ?? null) : null });
    if (n > 0) setPhase((p) => (p === "in" ? "on" : p));
    const st = triggerRef.current;
    if (!st) return;
    travel.current = { level: n, until: performance.now() + 2600 };
    scrollToTarget(Math.round(st.start + EARLY + (lead + ANCHOR[n]) * window.innerHeight));
  };

  const pickTree = (id: string) => {
    const tree = getTree(id);
    if (!tree) return;
    const n: Level = tree.project === "ma" ? 2 : 3;
    if (view.level === n) setView({ level: n, tree: id });
    else goLevel(n, id);
  };

  const pickPlot = (id: ProjectId) => {
    if (id === "ma") {
      if (view.level !== 2) goLevel(2);
    } else if (view.level === 3) setView({ level: 3, tree: BY_ID.id.trees_sample[0].id });
    else goLevel(3);
  };

  const closeRecord = () => {
    if (view.level === 2) goLevel(1);
    else setView({ level: view.level, tree: null });
  };

  const stepRecord = (dir: 1 | -1) => {
    const next = target.tree ? neighbour(target.tree, dir) : null;
    if (next) pickTree(next.id);
  };

  /** What the map and the keyboard call: always the latest closures. */
  const live = useRef({ level, phase, lead, goLevel, pickTree, pickPlot, target });
  useEffect(() => {
    live.current = { level, phase, lead, goLevel, pickTree, pickPlot, target };
  });

  /* --------------------------------- The map -------------------------------- */

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const host = hostRef.current;
    if (!section || !stage || !host) return;
    let cancelled = false;
    let engine: Engine | null = null;
    let idle = 0;
    let timer = 0;
    const reduced = window.matchMedia(REDUCED).matches;

    const frame = (): Frame => {
      const s = stage.getBoundingClientRect();
      const w = (winRef.current ?? stage).getBoundingClientRect();
      const phone = window.matchMedia(PHONE).matches;
      const col = colRef.current?.getBoundingClientRect();
      const sheet = sheetRef.current?.getBoundingClientRect();
      const cap = capRef.current?.getBoundingClientRect();
      return {
        w: s.width,
        h: s.height,
        cx: w.left - s.left + w.width / 2,
        cy: w.top - s.top + w.height / 2,
        size: w.width,
        phone,
        left: !phone && col ? col.right - s.left : 0,
        top: phone ? 70 : 0,
        bottom: phone && sheet ? sheet.top - s.top : s.height,
        // On phones there is no cell under the window: the sheet carries the figures.
        figure: cap && cap.width > 0 ? { x: cap.left - s.left, y: cap.top - s.top, w: cap.width, h: cap.height } : null,
      };
    };

    const move = (r: Readout) => {
      const digits = r.zoom < 5 ? 2 : r.zoom < 10 ? 3 : r.zoom < 14 ? 4 : 5;
      if (latRef.current) latRef.current.textContent = formatCoord(r.lat, "lat", digits);
      if (lngRef.current) lngRef.current.textContent = formatCoord(r.lng, "lng", digits);
      const scale = scaleRef.current;
      if (!scale) return;
      if (r.zoom < 5.5) {
        scale.dataset.on = "0";
        return;
      }
      const metres = niceLength(r.metresPerPixel * 96);
      scale.dataset.on = "1";
      scale.style.setProperty("--tpm-scale", `${(metres / r.metresPerPixel).toFixed(1)}px`);
      const text = metres >= 1000 ? `${metres / 1000} km` : `${metres} m`;
      if (scale.lastElementChild && scale.lastElementChild.textContent !== text) scale.lastElementChild.textContent = text;
    };

    const hover = (id: string | null, x: number, y: number) => {
      const tip = hoverRef.current;
      if (!tip) return;
      const tree = getTree(id);
      if (!tree) {
        tip.dataset.on = "0";
        return;
      }
      tip.dataset.on = "1";
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      tip.textContent = `${tree.id} · ${tree.species}`;
    };

    const init = async () => {
      const made = await createEngine({
        container: host,
        stage,
        ring: ringRef.current,
        reduced,
        hooks: {
          frame,
          move,
          hover,
          tree: (id) => live.current.pickTree(id),
          plot: (id) => live.current.pickPlot(id),
          away: (a) => setAway(a),
          arrive: (t) => setLanded(`${t.mode}:${t.project ?? ""}`),
          clear: (id) => clock.clear(id),
          reveal: (id, instant) => clock.reveal(id, instant),
        },
      });
      if (cancelled) {
        made?.destroy();
        return;
      }
      if (!made) {
        setMapState("failed");
        return;
      }
      engine = made;
      engineRef.current = made;
      clock.attach((id, day) => made.plant(id, day), reduced);
      setNodes(made.nodes);
      setMapState("ready");
    };

    // Build the map one screen before it is needed, in an idle moment: the story's
    // own drawing is still moving on screen and must not stutter for our style.
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        const run = () => void init();
        if ("requestIdleCallback" in window) idle = window.requestIdleCallback(run, { timeout: 1200 });
        else timer = globalThis.setTimeout(run, 200) as unknown as number;
      },
      { rootMargin: "100% 0px 100% 0px" },
    );
    near.observe(section);

    // Far off screen nothing needs to move.
    const seen = new IntersectionObserver((entries) => {
      const on = entries.some((e) => e.isIntersecting);
      stage.dataset.live = on ? "1" : "0";
      if (!on) {
        engineRef.current?.rest();
        clock.pause();
      }
    });
    seen.observe(stage);

    const resize = new ResizeObserver(() => engineRef.current?.resize());
    resize.observe(stage);

    return () => {
      cancelled = true;
      near.disconnect();
      seen.disconnect();
      resize.disconnect();
      if (idle && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
      if (timer) window.clearTimeout(timer);
      clock.detach();
      engine?.destroy();
      engineRef.current = null;
    };
  }, []);

  // The camera follows the level.
  useEffect(() => {
    if (mapState !== "ready") return;
    engineRef.current?.go({ mode: target.mode, project: target.project, tree: target.tree });
  }, [mapState, target.mode, target.project, target.tree]);

  // The entrance: the globe turns into place once the stage is pinned.
  useEffect(() => {
    if (phase !== "pre" && mapState === "ready") engineRef.current?.enter();
  }, [phase, mapState]);
  useEffect(() => {
    if (phase !== "in") return;
    const t = window.setTimeout(() => setPhase("on"), 2700);
    return () => window.clearTimeout(t);
  }, [phase]);

  /* --------------------------------- Scroll --------------------------------- */

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const reduced = window.matchMedia(REDUCED).matches;

    // Two arrivals. The globe turns into place when the stage becomes pinned (`phase`).
    // The interface arrives when the stage is pinned AND fully revealed: with a lead, the
    // story is still opening its circle on this stage for the first `lead` window heights
    // (`held`), and through that circle only the Earth and the hairline frame are seen.
    // Both are plain attributes on the stage, so crossing the line costs no render.
    let begun = false;
    let held = lead > 0;
    let ui: "pre" | "in" | "on" = "pre";
    let timer = 0;

    const arrange = () => {
      // While the circle is opening nothing here filters what lies behind it either:
      // see "held" in the styles.
      stage.dataset.held = held ? "1" : "0";
      const show = begun && !held;
      if (show === (ui !== "pre")) return;
      window.clearTimeout(timer);
      ui = !show ? "pre" : reduced ? "on" : "in";
      stage.dataset.ui = ui;
      if (ui === "in") timer = window.setTimeout(settle, ARRIVAL);
    };
    // The arrival is over (or the visitor has moved on): ordinary timings from here.
    const settle = () => {
      if (ui !== "in") return;
      window.clearTimeout(timer);
      ui = "on";
      stage.dataset.ui = ui;
    };
    const begin = () => {
      begun = true;
      setPhase((p) => (p === "pre" ? (reduced ? "on" : "in") : p));
      arrange();
    };
    const place = (self: ScrollTrigger) => {
      const p = (self.scroll() - self.start - EARLY) / window.innerHeight - lead;
      held = p < 0;
      arrange();
      stage.style.setProperty("--tpm-at", gaugeAt(p).toFixed(3));
      return p;
    };
    stage.dataset.ui = ui;
    arrange();

    const sync = (self: ScrollTrigger) => {
      const p = place(self);
      const n: Level = p < EDGE[0] ? 0 : p < EDGE[1] ? 1 : p < EDGE[2] ? 2 : 3;
      const lock = travel.current;
      if (lock) {
        if (n === lock.level || performance.now() > lock.until) travel.current = null;
        else return;
      }
      if (n > 0) {
        settle();
        setPhase((ph) => (ph === "in" ? "on" : ph));
      }
      setView((v) => (v.level === n ? v : { level: n, tree: n === 2 ? whereTourTree : null }));
    };

    const st = ScrollTrigger.create({
      trigger: section,
      start: `top ${EARLY}px`,
      end: "bottom bottom",
      invalidateOnRefresh: true,
      onToggle: (self) => {
        pinned.current = self.isActive;
        if (self.isActive) begin();
      },
      onUpdate: sync,
      onRefresh: (self) => {
        pinned.current = self.isActive;
        if (self.isActive) {
          begin();
          sync(self);
        } else place(self);
      },
    });
    triggerRef.current = st;

    // The visitor takes over: a wheel turn or a finger ends a programmed scroll.
    const release = () => {
      travel.current = null;
    };
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });

    // Keyboard focus that lands on the stage while its interface is not there yet (the
    // stage is not pinned, or still being revealed) brings the page to where it is.
    const onFocus = (e: FocusEvent) => {
      // Only for the keyboard: a press of the mouse on the map must not move the page.
      if (!(e.target instanceof Element) || !e.target.matches(":focus-visible")) return;
      const y = st.scroll();
      const first = Math.round(st.start + EARLY + lead * window.innerHeight);
      if (y < first) scrollToTarget(first, { immediate: true });
      else if (y > st.end) scrollToTarget(Math.round(st.end), { immediate: true });
    };
    stage.addEventListener("focusin", onFocus);

    return () => {
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      stage.removeEventListener("focusin", onFocus);
      window.clearTimeout(timer);
      st.kill();
      triggerRef.current = null;
    };
  }, [lead]);

  // Arrow keys change level while the stage is pinned; Escape goes back to the Earth.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!pinned.current || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.("input, textarea, select, [role='slider'], [contenteditable='true']")) return;
      const now = live.current.level;
      if (e.key === "ArrowRight" && now < 3) {
        e.preventDefault();
        live.current.goLevel((now + 1) as Level);
      } else if (e.key === "ArrowLeft" && now > 0) {
        e.preventDefault();
        live.current.goLevel((now - 1) as Level);
      } else if (e.key === "Escape" && now > 0) {
        e.preventDefault();
        live.current.goLevel(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useShellZone(sectionRef, {
    tone: "dark",
    current: "#where",
    chipLabel: whereLevels[level].chip,
    chipHref: whereChipHref,
    delayVh: lead * 0.7,
  });

  /* --------------------------------- Words ---------------------------------- */

  const V = whereUi.viewfinder;
  const [headBefore, headAfter] = where.heading.split(where.headingEmphasis);
  const label = away ? V.free : mode === "earth" ? V.earth : mode === "site" && project ? `${V.site} ${project.no} · ${project.country}` : `${V.tree} · ${record?.plotName ?? ""}`;
  const share = Math.round((totals.inGround / totals.funded) * 100);
  const status =
    mode === "earth" ? whereUi.status.earth : mode === "site" && project ? `${whereUi.status.site}: ${project.place}, ${project.country}` : `${whereUi.status.tree}: ${record?.id ?? ""}`;

  const style = { "--tpm-lead": lead, "--tpm-span": SPAN } as CSSProperties;

  return (
    <section ref={sectionRef} className="tpm" aria-labelledby={headingId} data-tone="dark" style={style}>
      <div
        ref={stageRef}
        className="tpm-stage"
        data-tpi-stage="where"
        data-level={level}
        data-mode={mode}
        data-project={target.project ?? ""}
        data-phase={phase}
        data-map={mapState}
        data-away={away ? "1" : "0"}
        data-arrived={arrived ? "1" : "0"}
        data-lead={lead > 0 ? "1" : "0"}
      >
        {/* ---- The map and what lies on it ---- */}
        <div ref={hostRef} className="tpm-map" />
        <div ref={ringRef} className="tpm-ring" aria-hidden="true" />
        <div className="tpm-dim" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="tpm-lines" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="tpm-ghost" aria-hidden="true" />

        {/* ---- The viewfinder: it never moves, the map moves under it ---- */}
        <div ref={winRef} className="tpm-win" aria-hidden="true">
          <span className="tpm-win__label tpm-k" key={label}>
            {label}
          </span>
          <i className="tpm-corner" data-c="tl" />
          <i className="tpm-corner" data-c="tr" />
          <i className="tpm-corner" data-c="br" />
          <i className="tpm-corner" data-c="bl" />
          <span className="tpm-reticle">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="tpm-lock" />
          <span ref={latRef} className="tpm-read tpm-read--lat tpi-num">
            {formatCoord(21.98, "lat", 2)}
          </span>
          <span ref={lngRef} className="tpm-read tpm-read--lng tpi-num">
            {formatCoord(55.93, "lng", 2)}
          </span>
          <div ref={scaleRef} className="tpm-scale" data-on="0">
            <i />
            <span className="tpi-num" />
          </div>
        </div>
        <span className="tpm-leader" aria-hidden="true" />

        {/* ---- Under the window, between its two hairlines: the one big figure of the level ---- */}
        <div ref={capRef} className="tpm-caption">
          <div className="tpm-figure" key={`${here}:${target.tree ?? ""}`}>
            {mode === "earth" ? (
              <>
                <p className="tpm-figure__big tpi-num">
                  {projects.length} <small>{V.projects}</small>
                </p>
                <p className="tpm-figure__sub">
                  <span>
                    <b className="tpi-num">{formatCount(totals.funded)}</b> {V.funded}
                  </span>
                  <span>
                    <b className="tpi-num">{formatCount(totals.inGround)}</b> {V.inGround}
                  </span>
                </p>
              </>
            ) : mode === "site" && project ? (
              <>
                <p className="tpm-figure__big tpi-num">
                  {formatCount(project.trees)} <small>{V.funded}</small>
                </p>
                <p className="tpm-figure__sub">
                  <span>
                    <b className="tpi-num">{formatCount(project.inGround)}</b> {V.inGround}
                  </span>
                  <span className="tpm-code">{project.code}</span>
                </p>
              </>
            ) : record ? (
              <>
                <p className="tpm-figure__big tpm-figure__big--id tpi-num">{record.id}</p>
                <p className="tpm-figure__sub">
                  <span>{record.species}</span>
                  <span>{record.planted ? `${whereUi.record.planted.toLowerCase()} ${record.plantedOn}` : whereUi.record.pending.toLowerCase()}</span>
                </p>
              </>
            ) : null}
          </div>
          <i className="tpm-caption__marks" aria-hidden="true" />
        </div>
        <p className="tpm-touch tpm-k">{whereUi.gesture.mobile}</p>
        <div ref={hoverRef} className="tpm-hover" data-on="0" aria-hidden="true" />

        {/* ---- The frame of the page: tag left, sample note right ---- */}
        <p className="tpm-tag tpi-tag">{where.tag}</p>
        <p className="tpm-sample tpi-tag">{where.sampleNote}</p>
        <p className="tpi-sr" role="status">
          {status}
        </p>

        <div ref={sheetRef} className="tpm-sheet">
          <nav className="tpm-tabs" aria-label={whereUi.levelsLabel}>
            {whereLevels.map((l, i) => (
              <button key={l.key} type="button" aria-current={level === i ? "step" : undefined} onClick={() => goLevel(i as Level)}>
                <span className="tpi-num">{String(i + 1).padStart(2, "0")}</span>
                {l.label}
              </button>
            ))}
            <i className="tpm-tabs__mark" aria-hidden="true" />
          </nav>

          <div ref={colRef} className="tpm-col">
            <div className="tpm-intro" inert={mode !== "earth"}>
              <div>
                <h2 id={headingId} className="tpm-heading tpi-display">
                  {headBefore}
                  <em>{where.headingEmphasis}</em>
                  {headAfter}
                </h2>
                <p className="tpm-lede tpi-lede">{where.text}</p>
                <div className="tpm-actions">
                  <button type="button" className="tpi-btn tpi-btn--primary" onClick={() => goLevel(1)}>
                    {where.tour}
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 8h10M9 4l4 4-4 4" />
                    </svg>
                  </button>
                  <button type="button" className="tpi-btn tpi-btn--ghost" onClick={() => goLevel(2)}>
                    {where.find}
                  </button>
                </div>
              </div>
            </div>
            <ProjectPanel active={target.project} open={mode === "site"} onGo={(id) => goLevel(id === "ma" ? 1 : 3)} />
            <PersonCard person={record?.person ?? null} open={mode === "tree" && arrived} />
          </div>

          <aside className="tpm-totals tpm-card" inert={mode !== "earth"}>
            <p className="tpm-k tpm-totals__title">
              <span>{whereUi.totals.title}</span>
              <span>
                {whereUi.panel.updated} {projects[0].updated}
              </span>
            </p>
            <dl className="tpm-facts">
              <div>
                <dt>{whereUi.totals.funded}</dt>
                <dd>
                  <b className="tpi-num">{formatCount(totals.funded)}</b> {whereUi.panel.trees}
                </dd>
              </div>
              <div>
                <dt>{whereUi.totals.inGround}</dt>
                <dd>
                  <b className="tpi-num">{formatCount(totals.inGround)}</b> {whereUi.panel.trees}
                </dd>
              </div>
            </dl>
            <div className="tpm-counts__bar" role="img" aria-label={`${share}% ${whereUi.panel.share}`}>
              <span style={{ width: `${share}%` }} />
            </div>
            <p className="tpm-counts__note">
              <b className="tpi-num">{share}%</b> {whereUi.panel.share}
            </p>
            <dl className="tpm-facts">
              <div>
                <dt>{whereUi.totals.area}</dt>
                <dd>
                  <b className="tpi-num">{totals.hectares}</b> {whereUi.panel.hectares}
                </dd>
              </div>
              <div>
                <dt>{whereUi.totals.countries}</dt>
                <dd>{projects.map((p) => p.country).join(", ")}</dd>
              </div>
            </dl>
          </aside>

          <RecordCard id={mode === "tree" ? target.tree : null} open={mode === "tree" && arrived} onStep={stepRecord} onClose={closeRecord} />

          <TimeAxis project={project ?? projects[0]} hidden={mode === "earth"} />
        </div>

        {/* ---- Controls sit on the viewfinder; credits in the corner ---- */}
        <div className="tpm-keys" role="group" aria-label={whereUi.controls.group}>
          <button type="button" aria-label={whereUi.controls.zoomIn} title={whereUi.controls.zoomIn} onClick={() => engineRef.current?.zoomBy(1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M8 3v10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button" aria-label={whereUi.controls.zoomOut} title={whereUi.controls.zoomOut} onClick={() => engineRef.current?.zoomBy(-1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={whereUi.controls.earth}
            title={whereUi.controls.earth}
            onClick={() => {
              if (level === 0) engineRef.current?.recentre();
              else goLevel(0);
            }}
          >
            <Icon name="globe" />
          </button>
          <button type="button" className="tpm-keys__info" aria-label={whereUi.credits} aria-expanded={creditsOpen} onClick={() => setCreditsOpen((o) => !o)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 7.2v4.3M8 4.6v.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {away && mode !== "earth" ? (
          <button type="button" className="tpm-pill" onClick={() => engineRef.current?.recentre()}>
            {mode === "tree" ? whereUi.controls.recentre : whereUi.panel.showArea}
          </button>
        ) : null}
        <p className="tpm-hint tpm-k">{mac ? whereUi.gesture.mac : whereUi.gesture.windows}</p>
        <p className="tpm-credits" data-open={creditsOpen ? "1" : "0"}>
          {MAP_CREDITS.map((c) => (
            <a key={c.href} href={c.href} target="_blank" rel="noopener noreferrer">
              {c.label}
            </a>
          ))}
          <span>{DEM_ATTRIBUTION}</span>
        </p>

        {mapState === "failed" ? <p className="tpm-fallback">{whereUi.fallback}</p> : null}

        {/* ---- Markers: the map places the nodes, React fills them ---- */}
        {nodes
          ? projects.map((p) => [
              createPortal(<Pin p={p} onGo={() => goLevel(p.id === "ma" ? 1 : 3)} />, nodes.pins[p.id], `pin-${p.id}`),
              createPortal(<CodeTag p={p} />, nodes.labels[p.id], `code-${p.id}`),
              ...p.places.map((place, i) => createPortal(<Place place={place} p={p} />, nodes.places[p.id][i], `place-${p.id}-${i}`)),
            ])
          : null}
      </div>

      {/* Where the navigation lands: the first moment the stage is fully revealed. */}
      <span id="where" className="tpm-anchor" style={{ top: `calc(${lead} * 100vh)` }} />
    </section>
  );
}
