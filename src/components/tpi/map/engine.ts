import gsap from "gsap";
import type { FilterSpecification, GeoJSONSource, Map as MlMap, MapMouseEvent, Marker, PaddingOptions } from "maplibre-gl";
import { projects, type TpiProject } from "@/lib/tpi-map";
import { buildWhereStyle, handoverPaint, LAYER, plotFillLayer, SRC, TILEJSON_URL } from "./mapStyle";
import {
  fromMetres,
  getPlot,
  getPlots,
  getTree,
  LINK_DOTS,
  linkGeoJson,
  midpoint,
  OUTLINE_PIECES,
  outlineGeoJson,
  outlinePieceId,
  plantedBy,
  plotsGeoJson,
  toMetres,
  treesGeoJson,
} from "./trees";

/**
 * The map of "Where it grows", kept apart from React.
 *
 * One object owns the MapLibre map: its cameras for the three kinds of view
 * (the Earth, a site, one tree), the timed flights between them, the entrance,
 * the plot outline that draws itself, the tree dots and what the time axis does
 * to them, and the markers whose DOM nodes React fills through portals.
 * The section tells it WHERE to be (`go`); it tells the section what happened.
 */

export type ProjectId = TpiProject["id"];
export type Mode = "earth" | "site" | "tree";
export type Target = { mode: Mode; project: ProjectId | null; tree: string | null };

/** What the stage looks like right now, in CSS pixels of the stage. */
export type Frame = {
  w: number;
  h: number;
  /** Centre and size of the viewfinder window. The map's centre always sits under the window's centre. */
  cx: number;
  cy: number;
  size: number;
  phone: boolean;
  /** Room the globe may use: right edge of the left column, lowest point of what is above, top of what is below. */
  left: number;
  top: number;
  bottom: number;
  /** The cell with the big figure under the window, where there is one: its box on the stage. Map labels keep clear of it. */
  figure: { x: number; y: number; w: number; h: number } | null;
};

export type Readout = { lng: number; lat: number; zoom: number; metresPerPixel: number };

export type EngineNodes = {
  pins: Record<ProjectId, HTMLElement>;
  labels: Record<ProjectId, HTMLElement>;
  places: Record<ProjectId, HTMLElement[]>;
};

export type EngineHooks = {
  frame(): Frame;
  /** The camera moved: where the window's centre is now. */
  move(r: Readout): void;
  /** A tree dot was clicked. */
  tree(id: string): void;
  /** A plot was clicked, but no dot. */
  plot(project: ProjectId): void;
  hover(id: string | null, x: number, y: number): void;
  /** The visitor moved the camera away from where the level put it (or it was put back). */
  away(away: boolean): void;
  /** A flight has landed. */
  arrive(target: Target): void;
  /** A plot is about to come into view: it starts with no dots. */
  clear(project: ProjectId): void;
  /** A plot's outline is drawn: time to plant its dots (at once when `instant`). */
  reveal(project: ProjectId, instant: boolean): void;
};

export const EARTH: Target = { mode: "earth", project: null, tree: null };

const TILES_KEY = "tpm:tile-template";
/** A narrow lens: the globe reads like a plate in an atlas, a site like a model on a table. */
const FIELD_OF_VIEW = 12;
const DEG = Math.PI / 180;
const MAX_ZOOM = 17.8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Starts gently, then a long ease out. */
const softOut = (t: number) => 1 - Math.pow(1 - Math.pow(t, 1.3), 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Distance from the camera to the map centre, in pixels. */
const focalLength = (height: number) => (0.5 * height) / Math.tan((FIELD_OF_VIEW * DEG) / 2);
/** The sphere's radius in MapLibre's terms for a wanted radius of the globe's outline on screen. */
const sphereForOutline = (outline: number, f: number) => (outline * outline + outline * Math.hypot(outline, f)) / f;
const outlineForSphere = (sphere: number, f: number) => (f * sphere) / Math.sqrt(f * f + 2 * f * sphere);
const sphereAtZoom = (zoom: number, lat: number) => (512 * Math.pow(2, zoom)) / (2 * Math.PI * Math.cos(lat * DEG));
const zoomForSphere = (sphere: number, lat: number) => Math.log2((sphere * 2 * Math.PI * Math.cos(lat * DEG)) / 512);

const BY_ID = Object.fromEntries(projects.map((p) => [p.id, p])) as Record<ProjectId, TpiProject>;
const IDS = projects.map((p) => p.id);
/** The globe looks at the point half way between the two projects, so both are on the near side. */
const EARTH_CENTER = midpoint(projects[0].center, projects[1].center);

type Camera = { center: [number, number]; zoom: number; pitch: number; bearing: number; padding: PaddingOptions };

/** Padding that puts the map's centre under the centre of the viewfinder window. */
function paddingFor(f: Frame): PaddingOptions {
  return {
    left: Math.max(0, Math.round(2 * f.cx - f.w)),
    right: Math.max(0, Math.round(f.w - 2 * f.cx)),
    top: Math.max(0, Math.round(2 * f.cy - f.h)),
    bottom: Math.max(0, Math.round(f.h - 2 * f.cy)),
  };
}

/** How large the globe is drawn: as large as the stage allows while both sites stay clear of the panels. */
function earthOutline(f: Frame): number {
  if (f.phone) return Math.max(96, Math.min(0.4 * f.w, Math.min(f.cy - f.top, f.bottom - f.cy) - 12));
  return Math.max(120, Math.min(0.36 * f.h, 0.25 * f.w, (f.cx - f.left - 30) / 0.77));
}

/** The middle of a plot (of its bounding box), so the outline sits centred in the window. */
function plotCentre(id: ProjectId): [number, number] {
  const ring = getPlot(id).ring;
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

export function cameraFor(t: Target, f: Frame): Camera {
  const padding = paddingFor(f);
  // The cameras are written for a 320 px window. A smaller window sees the same ground from a little higher.
  const fit = clamp(Math.log2(f.size / 320), -0.9, 0.3);
  if (t.mode !== "earth" && t.project) {
    const p = BY_ID[t.project];
    const tree = t.mode === "tree" ? getTree(t.tree) : null;
    const pose = tree ? p.camera.tree : p.camera.site;
    return { center: tree ? tree.at : plotCentre(p.id), zoom: pose.zoom + fit, pitch: pose.pitch, bearing: pose.bearing, padding };
  }
  const focal = focalLength(f.h);
  return {
    center: EARTH_CENTER,
    zoom: zoomForSphere(sphereForOutline(earthOutline(f), focal), EARTH_CENTER[1]),
    pitch: 0,
    bearing: 0,
    padding,
  };
}

/** Where a place lands on the stage for a globe camera with no tilt. Pure maths, so it works before the map does. */
export function placeOnGlobe(place: [number, number], cam: Camera, f: Frame): { x: number; y: number } {
  const [l0, p0] = [cam.center[0] * DEG, cam.center[1] * DEG];
  const [l, p] = [place[0] * DEG, place[1] * DEG];
  const x = Math.cos(p) * Math.sin(l - l0);
  const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l - l0);
  const c = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l - l0);
  const focal = focalLength(f.h);
  const sphere = sphereAtZoom(cam.zoom, cam.center[1]);
  const k = (sphere * focal) / (focal + sphere * (1 - c));
  return { x: f.cx + x * k, y: f.cy - y * k };
}

/** The other way round: the place under a point of the stage, or null when the point is off the globe. */
function globeAt(x: number, y: number, cam: Camera, f: Frame): [number, number] | null {
  const focal = focalLength(f.h);
  const sphere = sphereAtZoom(cam.zoom, cam.center[1]);
  const dx = x - f.cx;
  const dy = f.cy - y;
  // The unit vector (px, py, c) on the sphere satisfies px = dx / k and py = dy / k with k as in placeOnGlobe.
  const a = (dx * dx + dy * dy) / (sphere * sphere * focal * focal);
  const far = focal + sphere;
  const A = a * sphere * sphere + 1;
  const B = -2 * a * far * sphere;
  const C = a * far * far - 1;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return null;
  const c = (-B + Math.sqrt(disc)) / (2 * A);
  const k = (sphere * focal) / (focal + sphere * (1 - c));
  const px = dx / k;
  const py = dy / k;
  const [l0, p0] = [cam.center[0] * DEG, cam.center[1] * DEG];
  const lat = Math.asin(clamp(py * Math.cos(p0) + c * Math.sin(p0), -1, 1));
  const lng = l0 + Math.atan2(px, c * Math.cos(p0) - py * Math.sin(p0));
  return [lng / DEG, lat / DEG];
}

/** The ground under a point `dx`, `dy` pixels from the window's centre, for a tilted camera close to the ground. */
function groundAt(cam: Camera, f: Frame, dx: number, dy: number): [number, number] {
  const metres = (40075016.686 * Math.cos(cam.center[1] * DEG)) / (512 * Math.pow(2, cam.zoom));
  const focal = focalLength(f.h);
  const cos = Math.cos(cam.pitch * DEG);
  const sin = Math.sin(cam.pitch * DEG);
  // Ground further up the screen is further from the camera, so it is drawn smaller.
  const up = (-dy * focal) / (cos * focal + dy * sin);
  const right = (dx * (focal + up * sin)) / focal;
  const b = cam.bearing * DEG;
  return fromMetres(cam.center, (right * Math.cos(b) + up * Math.sin(b)) * metres, (-right * Math.sin(b) + up * Math.cos(b)) * metres);
}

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

type Lib = typeof import("maplibre-gl");

export type EngineOptions = {
  container: HTMLElement;
  /** The pinned stage: the engine writes a few data attributes on it for the styles. */
  stage: HTMLElement;
  /** The hairline circle around the globe. */
  ring: HTMLElement | null;
  reduced: boolean;
  hooks: EngineHooks;
};

export class Engine {
  readonly nodes: EngineNodes;
  private readonly map: MlMap;
  private readonly stage: HTMLElement;
  private readonly ring: HTMLElement | null;
  private readonly reduced: boolean;
  private readonly hooks: EngineHooks;
  private frame: Frame;
  /** Where the section wants the camera, and where the camera has been sent. */
  private want: Target = EARTH;
  private at: Target = EARTH;
  private entered = false;
  private entering: gsap.core.Tween | null = null;
  private flying = false;
  private flight = 0;
  private goTimer = 0;
  private away = false;
  private stale = false;
  /** The project whose outline and markers are on the map. */
  private shown: ProjectId | null = null;
  /** How many pieces of each outline are lit, and how many dots of the line between the projects. */
  private lit: Record<ProjectId, number> = { ma: 0, id: 0 };
  private linkLit = 0;
  /** How many of each plot's trees are drawn as planted (they are numbered in planting order). */
  private inGround: Record<ProjectId, number>;
  private hoverId: string | null = null;
  private raf = 0;
  private zoomClass = "";
  private markers: Marker[] = [];
  private tweens = new Set<gsap.core.Tween>();
  private disposed = false;
  private wheel: (e: WheelEvent) => void;

  constructor(lib: Lib, map: MlMap, opts: EngineOptions) {
    this.map = map;
    this.stage = opts.stage;
    this.ring = opts.ring;
    this.reduced = opts.reduced;
    this.hooks = opts.hooks;
    this.frame = opts.hooks.frame();
    this.inGround = Object.fromEntries(getPlots().map((p) => [p.project.id, p.planted])) as Record<ProjectId, number>;

    // Tile, glyph or terrain trouble must never surface: the bundled land carries the map on its own.
    map.on("error", () => {});

    /* ---- Markers: the engine places empty nodes, React fills them ---- */
    const node = (at: [number, number], className: string, anchor: "center" | "bottom", covered: boolean) => {
      const element = document.createElement("div");
      element.className = className;
      const marker = new lib.Marker({ element, anchor, subpixelPositioning: true, ...(covered ? { opacityWhenCovered: "0" } : {}) })
        .setLngLat(at)
        .addTo(map);
      this.markers.push(marker);
      return element;
    };
    const nodes: EngineNodes = { pins: {} as EngineNodes["pins"], labels: {} as EngineNodes["labels"], places: {} as EngineNodes["places"] };
    for (const p of projects) {
      nodes.pins[p.id] = node(p.center, "tpm-mk tpm-mk--pin", "center", true);
      // The site code sits above the outline's highest point as the site camera sees it.
      const b = p.camera.site.bearing * DEG;
      const ring = getPlot(p.id).ring;
      let top = ring[0];
      let best = -Infinity;
      for (const at of ring) {
        const [x, y] = toMetres(p.center, at);
        const up = x * Math.sin(b) + y * Math.cos(b);
        if (up > best) {
          best = up;
          top = at;
        }
      }
      nodes.labels[p.id] = node(top, "tpm-mk tpm-mk--code", "bottom", false);
      nodes.places[p.id] = p.places.map((place) => node(place.at, `tpm-mk tpm-mk--place tpm-mk--${place.kind}`, "center", false));
      nodes.pins[p.id].dataset.project = p.id;
      nodes.labels[p.id].dataset.project = p.id;
      nodes.places[p.id].forEach((el, i) => {
        el.dataset.project = p.id;
        el.style.setProperty("--tpm-i", String(i + 1));
      });
    }
    this.nodes = nodes;

    /* ---- What the map reports ---- */
    map.on("move", this.queueSync);
    map.on("movestart", (e) => {
      // Only movement the visitor made counts as "away".
      if (!(e as { originalEvent?: Event }).originalEvent) return;
      this.flight++;
      this.flying = false;
      this.setAway(true);
    });
    map.on("click", this.onClick);
    map.on("mousemove", this.onPointer);
    map.getCanvas().addEventListener("mouseleave", this.clearHover);

    // A wheel turn the map has used for zooming (Ctrl or Cmd held, or a pinch) must not
    // also reach the page's smooth scroller. Every other wheel turn passes straight
    // through, so the page never gets stuck on the map.
    this.wheel = (e: WheelEvent) => {
      if (e.defaultPrevented) e.stopPropagation();
    };
    opts.container.addEventListener("wheel", this.wheel);

    // Once a real tile has arrived, the tiles draw the land above the handover zoom.
    const tile = map.on("sourcedata", (e) => {
      if (e.sourceId !== SRC.vector || !e.tile) return;
      tile.unsubscribe();
      if (this.disposed) return;
      const paint = handoverPaint(true);
      map.setPaintProperty(LAYER.ground, "background-color", paint.ground);
      map.setLayerZoomRange(LAYER.land, 0, paint.landMaxZoom);
    });

    this.publish();
    this.syncNow();
  }

  /* --------------------------------- Camera -------------------------------- */

  /**
   * What depends on the size of the stage alone: where the Morocco marker will be once
   * the Earth has settled (the story's circle opens from there), how far each pin's label
   * has to reach to sit inside the window, and where map labels must make room.
   */
  private publish() {
    const f = this.frame;
    const earth = cameraFor(EARTH, f);
    const half = f.size / 2;
    const blocks: GeoJSON.Feature[] = [];
    const block = (at: [number, number] | null, far: 0 | 1, chars: number, lines: number, size: number) => {
      if (!at) return;
      const t = Array.from({ length: lines }, () => "0".repeat(chars)).join("\n");
      blocks.push({ type: "Feature", properties: { far, s: size, t }, geometry: { type: "Point", coordinates: at } });
    };

    projects.forEach((p, i) => {
      const at = placeOnGlobe(p.center, earth, f);
      if (i === 0) {
        const x = `${at.x.toFixed(1)}px`;
        const y = `${at.y.toFixed(1)}px`;
        const root = document.querySelector<HTMLElement>(".tpi");
        root?.style.setProperty("--tpi-pin-x", x);
        root?.style.setProperty("--tpi-pin-y", y);
        this.stage.style.setProperty("--tpm-pin-x", x);
        this.stage.style.setProperty("--tpm-pin-y", y);
      }
      // The label sits just inside the window's nearer edge, joined to its pin by a hairline.
      const west = at.x < f.cx;
      const reach = Math.max(30, (west ? f.cx - half - at.x : at.x - f.cx - half) + 12);
      const node = this.nodes.pins[p.id];
      node.dataset.side = west ? "w" : "e";
      node.style.setProperty("--tpm-reach", `${reach.toFixed(1)}px`);
      const width = f.phone ? 92 : 118;
      block(globeAt(at.x + (west ? 1 : -1) * (reach + width / 2), at.y, earth, f), 1, f.phone ? 7 : 9, 2, 26);
      block(p.center, 1, 2, 1, 26);
    });
    // The window's own label on its top edge, and the gauge of levels on its left edge.
    block(globeAt(f.cx - half + 62, f.cy - half - 13, earth, f), 1, 9, 1, 20);
    if (!f.phone) block(globeAt(f.cx - half - 62, f.cy + half - 58, earth, f), 1, 6, 4, 24);

    // The cell with the big figure: under the window at the Earth, and at each site.
    if (f.figure) {
      const chars = Math.max(6, Math.round(f.figure.w / 16.5));
      const lines = Math.max(2, Math.round(f.figure.h / 31));
      const fx = f.figure.x + f.figure.w / 2;
      const fy = f.figure.y + f.figure.h / 2;
      block(globeAt(fx, fy, earth, f), 1, chars, lines, 28);
      for (const p of projects) {
        const cam = cameraFor({ mode: "site", project: p.id, tree: null }, f);
        block(groundAt(cam, f, fx - f.cx, fy - f.cy), 0, chars, lines, 28);
      }
    }
    void this.map.getSource<GeoJSONSource>(SRC.clear)?.setData({ type: "FeatureCollection", features: blocks });
  }

  /** The first pose: the globe a little smaller and turned to the west, waiting to turn into place. */
  private startPose(end: Camera): Camera {
    return { ...end, center: [end.center[0] - 82, end.center[1] + 12], zoom: end.zoom - 0.85 };
  }

  /** Before the entrance: wait in the starting pose (or, with reduced motion, already settled). */
  prepare() {
    if (this.entered || this.disposed) return;
    const end = cameraFor(EARTH, this.frame);
    this.map.jumpTo(this.reduced ? end : this.startPose(end));
  }

  /** The globe turns into place. Called once, when the stage becomes pinned. */
  enter() {
    if (this.entered || this.disposed) return;
    this.entered = true;
    const end = cameraFor(EARTH, this.frame);
    this.map.setMinZoom(Math.max(-2, end.zoom - 0.9));
    if (this.reduced || this.want.mode !== "earth") {
      this.landOnEarth(true);
      if (this.want.mode !== "earth") this.fly(true);
      return;
    }
    const start = this.startPose(end);
    const state = { t: 0 };
    this.entering = gsap.to(state, {
      t: 1,
      duration: 2.4,
      ease: "none",
      onUpdate: () => {
        const e = softOut(state.t);
        this.map.jumpTo({
          center: [lerp(start.center[0], end.center[0], e), lerp(start.center[1], end.center[1], e)],
          zoom: lerp(start.zoom, end.zoom, e),
          padding: end.padding,
        });
        // The two sites light up just before the globe has come to rest.
        if (state.t > 0.85) this.stage.dataset.pins = "1";
      },
      onComplete: () => {
        this.entering = null;
        this.landOnEarth(false);
      },
    });
  }

  private landOnEarth(instant: boolean) {
    this.stage.dataset.pins = "1";
    if (instant) this.map.jumpTo(cameraFor(EARTH, this.frame));
    this.drawLink(instant || this.reduced);
  }

  /** The dotted line between the two projects: its dots light up one after the other. */
  private drawLink(instant: boolean) {
    const light = (upTo: number) => {
      for (; this.linkLit < upTo; this.linkLit++) this.map.setFeatureState({ source: SRC.link, id: this.linkLit }, { on: true });
    };
    if (instant) {
      light(LINK_DOTS);
      return;
    }
    const state = { t: 0 };
    this.tween(state, { t: 1, duration: 1.5, ease: "power2.inOut", onUpdate: () => light(Math.round(state.t * LINK_DOTS)) });
  }

  /** Send the camera to a level. Several calls in quick succession fly only once, to the last one. */
  go(target: Target) {
    this.want = target;
    window.clearTimeout(this.goTimer);
    if (!this.entered || this.disposed) return;
    if (this.reduced) {
      this.fly(true);
      return;
    }
    this.goTimer = window.setTimeout(() => this.fly(false), 140);
  }

  private same(a: Target, b: Target) {
    return a.mode === b.mode && a.project === b.project && a.tree === b.tree;
  }

  private fly(instant: boolean) {
    if (this.disposed) return;
    const from = this.at;
    const to = this.want;
    if (this.same(from, to) && !this.away && !this.entering) return;

    if (this.entering) {
      this.entering.kill();
      this.entering = null;
      this.stage.dataset.pins = "1";
      this.drawLink(true);
    }
    this.at = to;
    this.setAway(false);
    this.select(to.mode === "tree" ? to.tree : null);
    // A plot that is about to be shown starts empty: its dots are planted once its outline has drawn.
    if (to.project && to.project !== this.shown && !this.reduced && !instant) this.hooks.clear(to.project);

    const cam = cameraFor(to, this.frame);
    const token = ++this.flight;
    if (instant || this.reduced) {
      this.map.jumpTo(cam);
      this.flying = false;
      this.arrive(to, true);
      return;
    }
    this.flying = true;
    const sameSite = from.project !== null && from.project === to.project;
    if (sameSite) {
      this.map.easeTo({ ...cam, duration: 1200, easing: easeInOut, essential: true });
    } else if (to.mode === "earth") {
      this.map.flyTo({ ...cam, duration: 2600, curve: 1.2, easing: easeInOut, essential: true });
    } else if (from.project === null) {
      this.map.flyTo({ ...cam, duration: 2800, curve: 1.42, easing: easeInOut, essential: true });
    } else {
      // From one project to the other: up until the globe is seen turning, then down again.
      this.map.flyTo({ ...cam, duration: 3500, minZoom: 2, easing: easeInOut, essential: true });
    }
    void this.map.once("moveend").then(() => {
      if (token !== this.flight || this.disposed) return;
      this.flying = false;
      this.arrive(to, false);
    });
  }

  private arrive(to: Target, instant: boolean) {
    if (this.stale) {
      this.stale = false;
      this.map.jumpTo(cameraFor(to, this.frame));
    }
    if (to.project) this.reveal(to.project, instant);
    else this.conceal();
    this.hooks.arrive(to);
  }

  /* ------------------------------ Plots and trees --------------------------- */

  /** Light the first `share` (0..1) of a plot's outline. */
  private outline(id: ProjectId, share: number) {
    const plot = IDS.indexOf(id);
    const next = Math.round(clamp(share, 0, 1) * OUTLINE_PIECES);
    const prev = this.lit[id];
    if (next === prev) return;
    const [lo, hi] = next > prev ? [prev, next] : [next, prev];
    for (let i = lo; i < hi; i++) this.map.setFeatureState({ source: SRC.outline, id: outlinePieceId(plot, i) }, { on: next > prev });
    this.lit[id] = next;
  }

  private fill(id: ProjectId, on: boolean) {
    if (this.map.getLayer(plotFillLayer(id))) this.map.setPaintProperty(plotFillLayer(id), "fill-opacity", on ? 0.075 : 0);
  }

  private conceal() {
    const id = this.shown;
    if (!id) return;
    this.shown = null;
    this.outline(id, 0);
    this.fill(id, false);
    this.stage.dataset.site = "";
  }

  /** The outline draws itself, its fill follows, then the section is told to plant the dots. */
  private reveal(id: ProjectId, instant: boolean) {
    if (this.shown === id) return;
    this.conceal();
    this.shown = id;
    this.stage.dataset.site = id;
    if (instant || this.reduced) {
      this.outline(id, 1);
      this.fill(id, true);
      this.hooks.reveal(id, true);
      return;
    }
    const state = { t: 0 };
    this.tween(state, {
      t: 1,
      duration: 0.9,
      ease: "power2.inOut",
      onUpdate: () => {
        if (this.shown === id) this.outline(id, state.t);
      },
      onComplete: () => {
        if (this.shown !== id) return;
        this.outline(id, 1);
        this.fill(id, true);
        this.hooks.reveal(id, false);
      },
    });
  }

  /** The time axis: every tree planted up to `day` is drawn solid, the later ones hollow. */
  plant(id: ProjectId, day: number) {
    if (this.disposed) return;
    const plot = getPlot(id);
    const next = plantedBy(plot, day);
    const prev = this.inGround[id];
    if (next === prev) return;
    const [lo, hi] = next > prev ? [prev, next] : [next, prev];
    for (let i = lo; i < hi; i++) {
      this.map.setFeatureState({ source: SRC.trees, id: plot.trees[i].id }, { out: next < prev });
    }
    this.inGround[id] = next;
  }

  private select(id: string | null) {
    const filter: FilterSpecification = ["==", ["get", "id"], id ?? ""];
    if (this.map.getLayer(LAYER.treeHalo)) this.map.setFilter(LAYER.treeHalo, filter);
    if (this.map.getLayer(LAYER.treeCore)) this.map.setFilter(LAYER.treeCore, filter);
  }

  /* -------------------------------- Pointer -------------------------------- */

  private treeAt(e: MapMouseEvent): string | null {
    if (this.map.getZoom() < 13.6 || !this.map.getLayer(LAYER.trees)) return null;
    const { x, y } = e.point;
    const reach = this.map.getZoom() > 15.5 ? 9 : 6;
    const hits = this.map.queryRenderedFeatures(
      [
        [x - reach, y - reach],
        [x + reach, y + reach],
      ],
      { layers: [LAYER.trees] },
    );
    let best: string | null = null;
    let near = Infinity;
    for (const hit of hits) {
      const tree = getTree(String(hit.properties?.id ?? ""));
      if (!tree) continue;
      const p = this.map.project(tree.at);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < near) {
        near = d;
        best = tree.id;
      }
    }
    return best;
  }

  private onClick = (e: MapMouseEvent) => {
    const id = this.treeAt(e);
    if (id) {
      this.hooks.tree(id);
      return;
    }
    const layers = IDS.map(plotFillLayer).filter((l) => this.map.getLayer(l));
    if (!layers.length || this.map.getZoom() < 10) return;
    const hit = this.map.queryRenderedFeatures(e.point, { layers })[0];
    const project = hit?.properties?.p;
    if (project === "ma" || project === "id") this.hooks.plot(project);
  };

  private onPointer = (e: MapMouseEvent) => {
    const id = this.treeAt(e);
    if (id === this.hoverId) return;
    if (this.hoverId) this.map.setFeatureState({ source: SRC.trees, id: this.hoverId }, { hover: false });
    this.hoverId = id;
    this.map.getCanvas().style.cursor = id ? "pointer" : "";
    if (!id) {
      this.hooks.hover(null, 0, 0);
      return;
    }
    this.map.setFeatureState({ source: SRC.trees, id }, { hover: true });
    const p = this.map.project((getTree(id) as { at: [number, number] }).at);
    this.hooks.hover(id, p.x, p.y);
  };

  private clearHover = () => {
    if (!this.hoverId) return;
    this.map.setFeatureState({ source: SRC.trees, id: this.hoverId }, { hover: false });
    this.hoverId = null;
    this.map.getCanvas().style.cursor = "";
    this.hooks.hover(null, 0, 0);
  };

  private setAway(away: boolean) {
    if (this.away === away) return;
    this.away = away;
    this.hooks.away(away);
  }

  /* -------------------------------- Controls ------------------------------- */

  zoomBy(delta: number) {
    if (this.disposed || !this.entered) return;
    this.flight++;
    this.flying = false;
    this.setAway(true);
    this.map.easeTo({ zoom: clamp(this.map.getZoom() + delta, this.map.getMinZoom(), MAX_ZOOM), duration: this.reduced ? 0 : 520, essential: true });
  }

  /** Back to where the level put the camera. */
  recentre() {
    if (this.disposed || !this.entered) return;
    const cam = cameraFor(this.at, this.frame);
    this.flight++;
    this.setAway(false);
    if (this.reduced) this.map.jumpTo(cam);
    else this.map.easeTo({ ...cam, duration: 1200, easing: easeInOut, essential: true });
  }

  /** The stage changed size: keep the camera under the window and tell the story where the pin is. */
  resize() {
    if (this.disposed) return;
    this.frame = this.hooks.frame();
    this.publish();
    this.map.resize();
    if (!this.entered) {
      this.prepare();
    } else if (!this.entering) {
      const earth = cameraFor(EARTH, this.frame);
      this.map.setMinZoom(Math.max(-2, earth.zoom - 0.9));
      if (this.flying) this.stale = true;
      else if (!this.away) this.map.jumpTo(cameraFor(this.at, this.frame));
    }
    this.syncNow();
  }

  /** Far off screen nothing needs to move. */
  rest() {
    if (this.disposed || !this.flying) return;
    this.map.stop();
    this.map.jumpTo(cameraFor(this.at, this.frame));
    this.flying = false;
    this.flight++;
    this.arrive(this.at, true);
  }

  /* ---------------------------------- Sync --------------------------------- */

  private queueSync = () => {
    if (this.raf) return;
    this.raf = window.requestAnimationFrame(() => {
      this.raf = 0;
      this.syncNow();
    });
  };

  private syncNow() {
    if (this.disposed) return;
    const map = this.map;
    const c = map.getCenter();
    const zoom = map.getZoom();
    const f = this.frame;

    const cls = zoom < 5.4 ? "far" : zoom < 11.4 ? "mid" : "near";
    if (cls !== this.zoomClass) {
      this.zoomClass = cls;
      this.stage.dataset.zoom = cls;
    }

    if (this.ring) {
      const r = outlineForSphere(sphereAtZoom(zoom, c.lat), focalLength(f.h));
      const shown = r < Math.max(f.w, f.h) * 0.75 && map.getPitch() < 1;
      this.ring.style.opacity = shown ? "1" : "0";
      if (shown) {
        const d = 2 * r + 18;
        this.ring.style.width = `${d.toFixed(1)}px`;
        this.ring.style.height = `${d.toFixed(1)}px`;
        this.ring.style.transform = `translate(${(f.cx - d / 2).toFixed(1)}px, ${(f.cy - d / 2).toFixed(1)}px)`;
      }
    }

    this.hooks.move({ lng: c.lng, lat: c.lat, zoom, metresPerPixel: (40075016.686 * Math.cos(c.lat * DEG)) / (512 * Math.pow(2, zoom)) });
  }

  private tween(target: object, vars: gsap.TweenVars) {
    const done = vars.onComplete as (() => void) | undefined;
    const t: gsap.core.Tween = gsap.to(target, {
      ...vars,
      onComplete: () => {
        this.tweens.delete(t);
        done?.();
      },
    });
    this.tweens.add(t);
    return t;
  }

  destroy() {
    if (this.disposed) return;
    this.disposed = true;
    window.clearTimeout(this.goTimer);
    if (this.raf) window.cancelAnimationFrame(this.raf);
    this.entering?.kill();
    this.tweens.forEach((t) => t.kill());
    this.map.getCanvas().removeEventListener("mouseleave", this.clearHover);
    this.map.getContainer().removeEventListener("wheel", this.wheel);
    this.markers.forEach((m) => m.remove());
    this.map.remove();
  }
}

/** Build the map. Resolves to null when the browser cannot draw it (no WebGL). */
export async function createEngine(opts: EngineOptions): Promise<Engine | null> {
  try {
    const [lib, tiles] = await Promise.all([import("maplibre-gl"), resolveTileTemplate()]);
    // MapLibre 6 ships its worker as a separate module; the bundler hands us its address. Set once per page load.
    if (!lib.getWorkerUrl()) {
      lib.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
    }
    const frame = opts.hooks.frame();
    const camera = cameraFor(EARTH, frame);
    const map = new lib.Map({
      container: opts.container,
      style: buildWhereStyle({
        tiles,
        relief: true,
        plots: plotsGeoJson(),
        trees: treesGeoJson(),
        outline: outlineGeoJson(),
        link: linkGeoJson(),
      }),
      center: camera.center,
      zoom: camera.zoom,
      minZoom: -2,
      maxZoom: MAX_ZOOM,
      maxPitch: 60,
      attributionControl: false,
      // The page keeps scrolling over the map: zoom needs Ctrl or Cmd, or two fingers.
      cooperativeGestures: true,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      boxZoom: false,
      keyboard: false,
      fadeDuration: 320,
      canvasContextAttributes: { antialias: true },
    });
    map.touchZoomRotate.disableRotation();
    // The keys do not move this map (arrows change the level), so the canvas is not a stop for
    // the Tab key: the pins, the level rail, the lists and the zoom buttons are.
    map.getCanvas().tabIndex = -1;
    map.setVerticalFieldOfView(FIELD_OF_VIEW);
    map.jumpTo(camera);
    // The engine switches features on and off and fills sources: all of them have to exist first.
    await map.once("style.load");
    const engine = new Engine(lib, map, opts);
    engine.prepare();
    return engine;
  } catch {
    return null;
  }
}
