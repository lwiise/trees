import { projects, whereAxis, whereUi, type TpiProject, type TpiTree } from "@/lib/tpi-map";

/**
 * The mapped trees of the two plots.
 *
 * Every dot is generated once, from a seeded generator, inside the hand-drawn
 * plot outline: rows that follow the slope loosely, numbered in planting order.
 * The sample trees of `tpi-map.ts` sit at their own coordinates and keep their
 * own records. Everything here is SAMPLE data and deterministic: the same dots
 * on every visit and on every machine.
 */

/* ----------------------------- Dates (pure) ------------------------------ */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Days since 1 January 1970 for an ISO date (YYYY-MM-DD). */
export function dayNumber(iso: string): number {
  const [yy, mm, dd] = iso.split("-").map(Number);
  const y = mm <= 2 ? yy - 1 : yy;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (mm + (mm > 2 ? -3 : 9)) + 2) / 5) + dd - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function civil(day: number): { y: number; m: number; d: number } {
  const z = Math.floor(day) + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return { y: yoe + era * 400 + (m <= 2 ? 1 : 0), m, d };
}

/** "12 March 2026", "12 Mar 2026" or "March 2027". */
export function formatDay(day: number, style: "long" | "short" | "month" = "short"): string {
  const { y, m, d } = civil(day);
  const name = MONTHS[m - 1];
  if (style === "month") return `${name} ${y}`;
  return `${d} ${style === "long" ? name : name.slice(0, 3)} ${y}`;
}

export const AXIS = {
  from: dayNumber(whereAxis.from),
  today: dayNumber(whereAxis.today),
  to: dayNumber(whereAxis.to),
};

/* ---------------------------- Geometry (pure) ---------------------------- */

const DEG = Math.PI / 180;
const M_PER_DEG_LAT = 110574;
const M_PER_DEG_LNG = 111320;

/** Metres east and north of `center` to [longitude, latitude]. */
export function fromMetres(center: [number, number], x: number, y: number): [number, number] {
  return [center[0] + x / (M_PER_DEG_LNG * Math.cos(center[1] * DEG)), center[1] + y / M_PER_DEG_LAT];
}

export function toMetres(center: [number, number], at: [number, number]): [number, number] {
  return [(at[0] - center[0]) * M_PER_DEG_LNG * Math.cos(center[1] * DEG), (at[1] - center[1]) * M_PER_DEG_LAT];
}

function inside(p: [number, number], ring: [number, number][]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function edgeDistance(p: [number, number], ring: [number, number][]): number {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j];
    const [bx, by] = ring[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(p[0] - (ax + t * dx), p[1] - (ay + t * dy)));
  }
  return best;
}

/** Rounds the corners of a hand-drawn outline a little (Chaikin), so it reads as a field edge, not a polygon. */
function soften(ring: [number, number][], rounds = 2): [number, number][] {
  let pts = ring;
  for (let r = 0; r < rounds; r++) {
    const next: [number, number][] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      next.push([a[0] * 0.78 + b[0] * 0.22, a[1] * 0.78 + b[1] * 0.22], [a[0] * 0.22 + b[0] * 0.78, a[1] * 0.22 + b[1] * 0.78]);
    }
    pts = next;
  }
  return pts;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------- The trees ------------------------------- */

export type TreeDot = {
  id: string;
  /** The number in the id: trees are numbered in planting order. */
  no: number;
  project: TpiProject["id"];
  /** [longitude, latitude] */
  at: [number, number];
  species: string;
  /** Day number of planting, or null while the tree is funded and still to be planted. */
  day: number | null;
  /** The hand-written record, for the trees that have one. */
  sample: TpiTree | null;
};

export type Plot = {
  project: TpiProject;
  /** Closed ring, [longitude, latitude]. */
  ring: [number, number][];
  /** Sorted by tree number. */
  trees: TreeDot[];
  planted: number;
  /** Sorted day numbers of the planted trees, for counting. */
  days: number[];
};

const pad6 = (n: number) => String(n).padStart(6, "0");
export const treeId = (p: TpiProject, no: number) => `TPI-${p.id.toUpperCase()}-${pad6(no)}`;
const noOf = (id: string) => Number(id.slice(-6));

function buildPlot(project: TpiProject): Plot {
  const { plot, center } = project;
  const outline = soften(plot.outline);
  const rand = mulberry32(plot.seed);

  // 1. Rows. u runs along a row, v across the rows; rows bend gently, like terraces along a slope.
  const cos = Math.cos(plot.rowBearing * DEG);
  const sin = Math.sin(plot.rowBearing * DEG);
  const reach = Math.max(...outline.map(([x, y]) => Math.hypot(x, y))) + 20;
  const phase = rand() * 6.28;
  const positions: [number, number][] = [];
  let row = 0;
  for (let v = -reach; v <= reach; v += plot.rowGap, row++) {
    const line: [number, number][] = [];
    const shift = row % 2 ? plot.treeGap / 2 : 0;
    for (let u = -reach + shift; u <= reach; u += plot.treeGap) {
      const bend = 7.5 * Math.sin(u / 58 + phase + v / 170) + 2.6 * Math.sin(u / 21 + v / 60);
      const uu = u + (rand() - 0.5) * 1.5;
      const vv = v + bend + (rand() - 0.5) * 1.3;
      const p: [number, number] = [uu * cos - vv * sin, uu * sin + vv * cos];
      if (inside(p, outline) && edgeDistance(p, outline) > 6.5) line.push(p);
    }
    // Planting walks the rows there and back.
    if (row % 2) line.reverse();
    positions.push(...line);
  }

  // 2. Numbers in planting order, species by the plot's mix.
  const pick = () => {
    let r = rand();
    for (let i = 0; i < plot.mix.length; i++) {
      r -= plot.mix[i];
      if (r <= 0) return project.species[i];
    }
    return project.species[0];
  };
  const trees: TreeDot[] = positions.map(([x, y], i) => ({
    id: "",
    no: plot.firstNo + i,
    project: project.id,
    at: fromMetres(center, x, y),
    species: pick(),
    day: null,
    sample: null,
  }));

  // 3. The hand-written sample trees take the dot nearest to their own coordinates, and their own number.
  for (const sample of project.trees_sample) {
    const no = noOf(sample.id);
    const [sx, sy] = toMetres(center, sample.at);
    let near = 0;
    let best = Infinity;
    trees.forEach((t, i) => {
      const [x, y] = toMetres(center, t.at);
      const d = Math.hypot(x - sx, y - sy);
      if (d < best && !t.sample) {
        best = d;
        near = i;
      }
    });
    const holder = trees.findIndex((t) => t.no === no);
    if (holder >= 0 && holder !== near) trees[holder].no = trees[near].no;
    trees[near].no = no;
    trees[near].at = sample.at;
    trees[near].species = sample.species;
    trees[near].sample = sample;
  }

  // 4. Planting days.
  trees.sort((a, b) => a.no - b.no);
  const plan = project.planting.map((p) => ({ day: dayNumber(p.date), upTo: p.upTo }));
  for (const t of trees) {
    t.id = treeId(project, t.no);
    const step = plan.find((p) => t.no <= p.upTo);
    t.day = step ? step.day : null;
  }
  const days = trees.filter((t) => t.day !== null).map((t) => t.day as number);

  const ring = outline.map(([x, y]) => fromMetres(center, x, y));
  ring.push(ring[0]);
  return { project, ring, trees, planted: days.length, days };
}

let cache: { plots: Plot[]; byId: Map<string, TreeDot> } | null = null;

function build() {
  if (!cache) {
    const plots = projects.map(buildPlot);
    const byId = new Map<string, TreeDot>();
    plots.forEach((p) => p.trees.forEach((t) => byId.set(t.id, t)));
    cache = { plots, byId };
  }
  return cache;
}

export const getPlots = (): Plot[] => build().plots;
export const getPlot = (id: TpiProject["id"]): Plot => build().plots.find((p) => p.project.id === id) as Plot;
export const getTree = (id: string | null | undefined): TreeDot | null => (id ? (build().byId.get(id) ?? null) : null);

/** How many mapped trees of a plot were in the ground on a day. */
export function plantedBy(plot: Plot, day: number): number {
  let lo = 0;
  let hi = plot.days.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (plot.days[mid] <= day) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The tree before or after another one in its plot, by number. */
export function neighbour(id: string, step: 1 | -1): TreeDot | null {
  const tree = getTree(id);
  if (!tree) return null;
  const list = getPlot(tree.project).trees;
  const i = list.indexOf(tree);
  return list[(i + step + list.length) % list.length];
}

/* ------------------------------- GeoJSON --------------------------------- */

/** A day number that no date on the axis reaches: "not planted yet". */
export const NEVER = 999999;

export function treesGeoJson(): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: getPlots().flatMap((plot) =>
      plot.trees.map((t) => ({
        type: "Feature" as const,
        properties: { id: t.id, p: t.project, day: t.day ?? NEVER, due: t.day === null ? 1 : 0 },
        geometry: { type: "Point" as const, coordinates: t.at },
      })),
    ),
  };
}

export function plotsGeoJson(): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: getPlots().map((plot) => ({
      type: "Feature" as const,
      properties: { p: plot.project.id },
      geometry: { type: "Polygon" as const, coordinates: [plot.ring] },
    })),
  };
}

/** A plot's outline is cut into this many pieces of equal length. Lighting them up in order draws the outline. */
export const OUTLINE_PIECES = 72;
/** The feature id of piece `i` of the outline of plot number `plot` (0, 1). */
export const outlinePieceId = (plot: number, i: number) => (plot + 1) * 1000 + i;

/** Both outlines, in pieces. Every piece is hidden until the map switches it on (feature state `on`). */
export function outlineGeoJson(): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  getPlots().forEach((plot, index) => {
    const ring = plot.ring;
    const along: number[] = [0];
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = toMetres(plot.project.center, ring[i - 1]);
      const [bx, by] = toMetres(plot.project.center, ring[i]);
      along.push(along[i - 1] + Math.hypot(bx - ax, by - ay));
    }
    const total = along[along.length - 1];
    const pointAt = (d: number): [number, number] => {
      let i = 1;
      while (i < ring.length - 1 && along[i] < d) i++;
      const span = along[i] - along[i - 1] || 1;
      const t = Math.min(1, Math.max(0, (d - along[i - 1]) / span));
      return [ring[i - 1][0] + (ring[i][0] - ring[i - 1][0]) * t, ring[i - 1][1] + (ring[i][1] - ring[i - 1][1]) * t];
    };
    for (let k = 0; k < OUTLINE_PIECES; k++) {
      const from = (k / OUTLINE_PIECES) * total;
      const to = ((k + 1) / OUTLINE_PIECES) * total;
      const coordinates: [number, number][] = [pointAt(from)];
      for (let i = 1; i < ring.length - 1; i++) if (along[i] > from && along[i] < to) coordinates.push(ring[i]);
      coordinates.push(pointAt(to));
      features.push({ type: "Feature", id: outlinePieceId(index, k), properties: { p: plot.project.id }, geometry: { type: "LineString", coordinates } });
    }
  });
  return { type: "FeatureCollection", features };
}

/** The great circle between two places, as a line of `steps` pieces. */
export function greatCircle(a: [number, number], b: [number, number], steps = 72): [number, number][] {
  const toVec = ([lng, lat]: [number, number]) => [Math.cos(lat * DEG) * Math.cos(lng * DEG), Math.cos(lat * DEG) * Math.sin(lng * DEG), Math.sin(lat * DEG)];
  const va = toVec(a);
  const vb = toVec(b);
  const omega = Math.acos(Math.max(-1, Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ka = Math.sin((1 - t) * omega) / Math.sin(omega);
    const kb = Math.sin(t * omega) / Math.sin(omega);
    const x = ka * va[0] + kb * vb[0];
    const y = ka * va[1] + kb * vb[1];
    const z = ka * va[2] + kb * vb[2];
    out.push([Math.atan2(y, x) / DEG, Math.atan2(z, Math.hypot(x, y)) / DEG]);
  }
  return out;
}

/** The point half way along the great circle between the two projects: where the globe looks. */
export function midpoint(a: [number, number], b: [number, number]): [number, number] {
  const line = greatCircle(a, b, 2);
  return line[1];
}

/** The dotted line that joins the two projects is made of this many dots. */
export const LINK_DOTS = 120;

/**
 * The great circle between the two projects as a row of dots (feature ids 0, 1, 2, ...
 * from the first project). They are spaced evenly as seen from above the half-way point,
 * which is where the globe looks from, and hidden until the map switches them on.
 */
export function linkGeoJson(): GeoJSON.FeatureCollection {
  const [a, b] = [projects[0].center, projects[1].center];
  const toVec = ([lng, lat]: [number, number]) => [Math.cos(lat * DEG) * Math.cos(lng * DEG), Math.cos(lat * DEG) * Math.sin(lng * DEG), Math.sin(lat * DEG)];
  const va = toVec(a);
  const vb = toVec(b);
  const omega = Math.acos(Math.max(-1, Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  const features: GeoJSON.Feature[] = [];
  for (let i = 0; i < LINK_DOTS; i++) {
    // Even steps of the sine: even steps on screen. The two ends stay free for the pins.
    const u = ((i + 2.5) / (LINK_DOTS + 4)) * 2 - 1;
    const t = 0.5 + Math.asin(u * Math.sin(omega / 2)) / omega;
    const ka = Math.sin((1 - t) * omega) / Math.sin(omega);
    const kb = Math.sin(t * omega) / Math.sin(omega);
    const x = ka * va[0] + kb * vb[0];
    const y = ka * va[1] + kb * vb[1];
    const z = ka * va[2] + kb * vb[2];
    features.push({
      type: "Feature",
      id: i,
      properties: { odd: i % 2 },
      geometry: { type: "Point", coordinates: [Math.atan2(y, x) / DEG, Math.atan2(z, Math.hypot(x, y)) / DEG] },
    });
  }
  return { type: "FeatureCollection", features };
}

/* ------------------------------- Records --------------------------------- */

export type RecordStep = { key: string; label: string; when: string; done: boolean };

export type TreeRecord = {
  id: string;
  no: number;
  project: TpiProject;
  plotName: string;
  species: string;
  latin: string;
  at: [number, number];
  planted: boolean;
  plantedOn: string;
  by: string;
  dedication: string;
  /** The person the visitor can meet, when this is their tree. */
  person: TpiProject["person"] | null;
  hash: string;
  block: string;
  steps: RecordStep[];
  evidence: string;
};

const thousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

function shortHash(no: number, seed: number): string {
  const rand = mulberry32(no * 2654435761 + seed);
  const hex = Array.from({ length: 8 }, () => Math.floor(rand() * 16).toString(16)).join("");
  return `0x${hex.slice(0, 4)}…${hex.slice(4)}`;
}

/** The full record of one tree: hand-written for the sample trees, generated to match them for the others. */
export function treeRecord(id: string | null | undefined): TreeRecord | null {
  const tree = getTree(id);
  if (!tree) return null;
  const project = projects.find((p) => p.id === tree.project) as TpiProject;
  const R = whereUi.record;
  const sample = tree.sample;
  const latin = project.latin[project.species.indexOf(tree.species)] ?? "";
  const planted = tree.day !== null;
  const steps: RecordStep[] = [];

  if (tree.day !== null) {
    const d = tree.day;
    // The site's 6-month field check counts for every tree that was in the ground by then.
    const check = dayNumber(project.fieldCheck.date);
    const checked = d < check && check <= AXIS.today;
    steps.push(
      { key: "funded", label: R.steps.funded, when: formatDay(d - 16), done: true },
      { key: "nursery", label: R.steps.nursery, when: formatDay(d - 12), done: true },
      { key: "planted", label: R.steps.planted, when: formatDay(d), done: true },
      { key: "geotagged", label: R.steps.geotagged, when: formatDay(d), done: true },
      { key: "verified", label: R.steps.verified, when: formatDay(d + 1), done: true },
      { key: "recorded", label: R.steps.recorded, when: formatDay(d + 1), done: true },
      { key: "check6", label: project.fieldCheck.label, when: checked ? formatDay(check) : `${R.due} ${formatDay(d + 182, "month")}`, done: checked },
      { key: "check", label: project.nextCheck.label, when: `${R.due} ${formatDay(d + 365, "month")}`, done: false },
    );
  } else {
    const funded = AXIS.today - 24 - (tree.no % 61);
    steps.push(
      { key: "funded", label: R.steps.funded, when: formatDay(funded), done: true },
      { key: "nursery", label: R.steps.nursery, when: formatDay(funded + 7), done: true },
      { key: "planting", label: R.steps.planting, when: `${R.due} ${formatDay(AXIS.today + 45, "month")}`, done: false },
    );
  }

  const ledgerDay = tree.day !== null ? tree.day - dayNumber(project.ledger.date) : 0;
  return {
    id: tree.id,
    no: tree.no,
    project,
    plotName: project.plot.name,
    species: tree.species,
    latin,
    at: tree.at,
    planted,
    plantedOn: sample ? sample.planted : tree.day !== null ? formatDay(tree.day, "long") : "",
    by: sample ? sample.by : R.privateBy,
    dedication: sample ? sample.dedication : R.privateDedication,
    person: sample && sample.by === project.person.name ? project.person : null,
    hash: sample ? sample.hash : planted ? shortHash(tree.no, project.plot.seed) : "",
    block: sample ? sample.block : planted ? thousands(project.ledger.block + ledgerDay * project.ledger.perDay) : "",
    steps,
    evidence: planted ? R.evidenceDone : R.evidenceNone,
  };
}

/* ------------------------------- Figures --------------------------------- */

export const formatCount = thousands;

/** "31.18030° N" and "8.07920° W". */
export function formatCoord(value: number, axis: "lat" | "lng", digits = 5): string {
  const hemi = axis === "lat" ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
  return `${Math.abs(value).toFixed(digits)}° ${hemi}`;
}

export const totals = {
  funded: projects.reduce((s, p) => s + p.trees, 0),
  inGround: projects.reduce((s, p) => s + p.inGround, 0),
  hectares: projects.reduce((s, p) => s + p.hectares, 0),
  countries: projects.length,
};
