/**
 * The film: ONE GSAP timeline for the opening and "How it works".
 *
 * Its duration is the scroll budget in vh, so a tween at position 325 starts
 * when the page has scrolled 325vh. The timeline is paused; `film.ts` moves its
 * playhead from the scroll position. Everything here is numbers and opacities:
 *
 *  - `base`  the stage state the film asks for (camera, growth, light, record)
 *  - `v`     small values the per-frame drawing reads (the wipe, leader lines,
 *            the quotation, the lift-off of the name, the hand-over)
 *  - blocks of text and cards, by opacity only
 *
 * Every track is a chain of from/to pairs between explicit keyframes, so the
 * film reads the same at any position, forwards, backwards or after a jump.
 */
import gsap from "gsap";
import type { StagePreset, StagePresetName } from "../stage/presets";
import type { StageState } from "../stage/types";

export type Layout = "wide" | "mid" | "tall";

/** Scroll positions in vh from the top of the page. */
export const AT = {
  /** Where each of the five beats begins (rail, chip). */
  beat: [0, 58, 228, 352, 502],
  /** Where each beat has settled: the rail's buttons and the reduced-motion states. */
  settle: [0, 190, 290, 466, 612],
  /** From here the navigation marks "How it works". */
  how: 235,
  /** The scan plane rises (plant to trace) and comes back down (trace to grow). */
  wipeUp: [325, 380],
  wipeDown: [482, 525],
  /** The stage colour above the line turns from deep green to cream while the window is all night. */
  cream: 440,
  /** Trace: where each of the four steps lights up. */
  steps: [400, 417, 434, 451],
  /** Hand-over: texts leave, the camera pulls back, the circle opens. */
  leave: [624, 638],
  pull: [636, 672],
  circle: [660, 720],
  /** Where the film holds and the small scroll cue returns. */
  holds: [
    [162, 197],
    [266, 305],
    [404, 466],
    [610, 622],
  ],
} as const;

/** Values the film moves and the drawing code reads. */
export interface FilmValues {
  /** Position of the scan line: 0 below the window (all living), 1 above it (all drawn). */
  wipe: number;
  /** Ruler and tip dot. */
  overlay: number;
  /** Leader lines: 0 hidden, 1 drawn. */
  hot: number;
  traceLead: number;
  /** Which trace step the leader points at (0..3). */
  traceAt: number;
  growLead: number;
  /** Viewfinder corners around the plant. */
  brackets: number;
  /** The quotation: words lit, then the name's words turn to the accent colour. */
  lit: number;
  dim: number;
  /** The three words leave the quotation and become the first claim. */
  fly: number;
  /** Hand-over. */
  pull: number;
  circle: number;
  land: number;
  /** How much of the visitor's turn of the plant is applied. */
  spin: number;
}

export const makeValues = (): FilmValues => ({
  wipe: 0,
  overlay: 0,
  hot: 0,
  traceLead: 0,
  traceAt: 0,
  growLead: 0,
  brackets: 0,
  lit: 0,
  dim: 0,
  fly: 0,
  pull: 0,
  circle: 0,
  land: 0,
  spin: 0,
});

export interface TimelineCtx {
  root: HTMLElement;
  layout: Layout;
  /** Length of the film in vh. */
  budget: number;
  looks: Record<StagePresetName, StagePreset>;
  base: StageState;
  v: FilmValues;
  /** The stills path: pictures are cross-faded instead of a moving camera. */
  still: boolean;
  /** True when the lift-off of the name could be measured; otherwise the claim simply fades in. */
  canFly: boolean;
}

type Frame<T> = [at: number, values: Partial<T>, ease?: string];

const CAMERA = ["camAz", "camEl", "camDist", "tgtX", "tgtY", "tgtZ", "fov", "shiftX", "shiftY"] as const;

export function buildTimeline(ctx: TimelineCtx): gsap.core.Timeline {
  const { root, looks, base, v, layout, budget } = ctx;
  const q = gsap.utils.selector(root);
  const tall = layout === "tall";
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none", overwrite: false } });

  /** A chain of keyframes on one target. Frames must name the same properties. */
  const keys = <T extends object>(target: T | Element[], frames: Frame<Record<string, number>>[]) => {
    if (Array.isArray(target) && !target.length) return;
    gsap.set(target, { ...frames[0][1] });
    for (let i = 1; i < frames.length; i++) {
      const [t0, from] = frames[i - 1];
      const [t1, to, ease] = frames[i];
      let same = true;
      for (const k in to) if (to[k] !== from[k]) same = false;
      if (same || t0 >= budget) continue;
      tl.fromTo(target, { ...from }, { ...to, duration: Math.max(0.01, t1 - t0), ease: ease ?? "none", immediateRender: false }, t0);
    }
  };
  /** Opacity of a block over time: pairs of [position, opacity]. Hidden blocks cannot be focused or clicked. */
  const alpha = (sel: string, ...pts: [number, number][]) =>
    keys(
      q(sel),
      pts.map(([at, a]) => [at, { autoAlpha: a }]),
    );
  /** Plain opacity, for pieces inside a block. */
  const fade = (target: Element | null | undefined, ...pts: [number, number][]) => {
    if (target)
      keys(
        [target],
        pts.map(([at, a]) => [at, { opacity: a }]),
      );
  };
  const val = (name: keyof FilmValues, ...pts: [number, number, string?][]) =>
    keys(
      v,
      pts.map(([at, x, ease]) => [at, { [name]: x }, ease]),
    );
  const stage = (name: keyof StageState, ...pts: [number, number, string?][]) =>
    keys(
      base,
      pts.map(([at, x, ease]) => [at, { [name]: x }, ease]),
    );

  const look = (name: StagePresetName) => {
    const out: Record<string, number> = {};
    for (const k of CAMERA) out[k] = looks[name][k] ?? 0;
    return out;
  };
  const L = looks;
  const num = (name: StagePresetName, key: keyof StageState) => L[name][key] ?? 0;

  /* ------------------------------ The stage ------------------------------ */

  keys(base, [
    [0, look("hero")],
    [38, look("hero")],
    [80, look("name"), "power2.inOut"],
    [200, look("name")],
    [235, look("plant"), "power2.inOut"],
    [AT.wipeUp[0], look("plant")],
    [376, look("trace"), "sine.inOut"],
    [379, look("trace")],
    [400, look("traceRecord"), "sine.inOut"],
    [480, look("traceRecord")],
    [AT.wipeDown[1], look("grow"), "power2.inOut"],
    [582, look("grow")],
    [600, look("growMacro"), "power2.inOut"],
  ]);
  stage("wind", [0, 1]);
  stage("tgtX", [0, 0]);
  stage(
    "growth",
    [0, num("hero", "growth")],
    [238, num("hero", "growth")],
    [300, num("plant", "growth"), "sine.inOut"],
    [525, num("plant", "growth")],
    [578, num("grow", "growth"), "sine.inOut"],
  );
  // Light: night with a lamp from behind, then daylight once the window is all night.
  stage("day", [0, num("hero", "day")], [AT.wipeUp[0], num("hero", "day")], [AT.wipeUp[1], 0], [468, 0], [482, 1]);
  stage(
    "dust",
    [0, num("hero", "dust")],
    [38, num("hero", "dust")],
    [80, num("name", "dust")],
    [AT.wipeUp[0], num("plant", "dust")],
    [AT.wipeUp[1], num("trace", "dust")],
    [460, num("trace", "dust")],
    [468, 0],
    [486, 0],
    [520, num("grow", "dust")],
    [582, num("grow", "dust")],
    [600, num("growMacro", "dust")],
  );
  stage("roots", [0, 0], [377, 0], [397, 1], [532, 1], [533, 0]);
  stage("layers", [0, 0], [381, 0], [401, 1], [532, 1], [533, 0]);
  const [s1, s2, s3, s4] = AT.steps;
  stage("focus", [0, 0], [s1 - 2, 0], [s1 + 2, 1], [s2 - 2, 1], [s2 + 2, 2], [s3 - 2, 2], [s3 + 2, 3], [s4 - 2, 3], [s4 + 2, 4], [470, 4], [479, 0]);

  val("wipe", [0, 0], [AT.wipeUp[0], 0], [AT.wipeUp[1], 1], [AT.wipeDown[0], 1], [AT.wipeDown[1], 0]);
  val("overlay", [0, 0], [64, 0], [80, 1], [626, 1], [640, 0]);
  val("spin", [0, 0], [205, 0], [240, 1], [624, 1], [650, 0]);

  /* -------------------------------- Hero --------------------------------- */

  alpha(".tps-heroblk", [0, 1], [34, 1], [52, 0]);
  alpha(".tps-shade", [0, 1], [34, 1], [58, 0]);
  alpha(".tps-toptag", [0, 1], [226, 1], [234, 0]);
  // On a phone the figures share the top line with the tag and make room for the chapter counter.
  if (tall) alpha(".tps-readout", [0, 1], [226, 1], [234, 0]);
  else alpha(".tps-readout", [0, 1], [AT.leave[0], 1], [AT.leave[1], 0]);
  alpha(".tps-railwrap", [0, 1], [AT.leave[0], 1], [AT.leave[1], 0]);

  /* ----------------------------- Why the name ---------------------------- */

  alpha(".tps-name", [0, 0], [78, 0], [86, 1], [200, 1], [214, 0]);
  alpha(".tps-attr", [0, 0], [158, 0], [166, 1]);
  val("lit", [0, 0], [84, 0], [158, 1]);
  val("dim", [0, 0], [170, 0], [186, 1]);

  // The name leaves the line and becomes the first claim.
  if (ctx.canFly) {
    val("fly", [0, 0], [200, 0], [235, 1, "power2.inOut"]);
    alpha(".tps-fly", [0, 0], [199, 0], [201.5, 1], [234.9, 1], [235, 0]);
    alpha('.tps-claim[data-claim="plant"]', [0, 0], [234.9, 0], [235, 1], [385, 1], [386, 0]);
  } else {
    alpha(".tps-fly", [0, 0]);
    alpha('.tps-claim[data-claim="plant"]', [0, 0], [214, 0], [235, 1], [385, 1], [386, 0]);
  }

  /* ---------------------------- How it works ----------------------------- */

  alpha(".tps-head", [0, 0], [236, 0], [246, 1], [AT.leave[0], 1], [AT.leave[1], 0]);
  const counts = q(".tps-count__n > span");
  fade(counts[0], [0, 1], [351, 1], [353, 0]);
  fade(counts[1], [0, 0], [351, 0], [353, 1], [501, 1], [503, 0]);
  fade(counts[2], [0, 0], [501, 0], [503, 1]);

  // Then plant it.
  if (tall) {
    // The card sits right under the plant, the words under the card.
    alpha('.tps-card[data-ch="plant"]', [0, 0], [243, 0], [253, 1], [308, 1], [320, 0]);
    alpha('.tps-copy[data-ch="plant"]', [0, 0], [249, 0], [259, 1], [308, 1], [320, 0]);
  } else {
    alpha('.tps-copy[data-ch="plant"]', [0, 0], [242, 0], [252, 1], [308, 1], [320, 0]);
    alpha('.tps-card[data-ch="plant"]', [0, 0], [250, 0], [261, 1], [308, 1], [320, 0]);
  }
  val("hot", [0, 0], [254, 0], [266, 1], [306, 1], [316, 0]);
  alpha(".tps-hint", [0, 0], [262, 0], [270, 1], [298, 1], [308, 0]);

  // Then trace it. The claim is written on the night: the wipe itself reveals it.
  alpha('.tps-claim[data-claim="trace"]', [0, 0], [322, 0], [322.1, 1], [527, 1], [527.1, 0]);
  if (tall) {
    // A phone has room for one block under the plant: first the words, then the record.
    alpha('.tps-copy[data-ch="trace"]', [0, 0], [350, 0], [361, 1], [390, 1], [398, 0]);
    alpha('.tps-card[data-ch="trace"]', [0, 0], [397, 0], [406, 1], [468, 1], [479, 0]);
  } else {
    alpha('.tps-copy[data-ch="trace"]', [0, 0], [390, 0], [400, 1], [468, 1], [479, 0]);
    alpha('.tps-card[data-ch="trace"]', [0, 0], [386, 0], [396, 1], [468, 1], [479, 0]);
  }
  const steps = q(".tps-step");
  const checks = q(".tps-step__check");
  const dots = q(".tps-dots i");
  AT.steps.forEach((at, i) => {
    if (tall) {
      // One step at a time on a phone.
      const next = AT.steps[i + 1];
      const pts: [number, number][] = i === 0 ? [[0, 1]] : [[0, 0], [at - 0.5, 0], [at + 2, 1]];
      if (next !== undefined) pts.push([next - 3, 1], [next - 0.5, 0]);
      fade(steps[i], ...pts);
    } else fade(steps[i], [0, 0.34], [at - 0.5, 0.34], [at + 2.5, 1]);
    fade(checks[i], [0, 0], [at + 1, 0], [at + 4, 1]);
    fade(dots[i], [0, 0.3], [at - 0.5, 0.3], [at + 2, 1]);
  });
  const rows: [string, number][] = [
    ["id", s1 + 1],
    ["species", s1 + 5],
    ["coords", s1 + 9],
    ["planted", s2 + 2],
    ["photo", s2 + 7],
    ["partner", s3 + 3],
    ["hash", s4 + 3],
    ["block", s4 + 7],
    ["status", s4 + 11],
  ];
  for (const [row, at] of rows) fade(q(`.tps-rec dd[data-row="${row}"]`)[0], [0, 0], [at, 0], [at + 3, 1]);
  alpha(".tps-tomap", [0, 0], [s4 + 11, 0], [s4 + 15, 1]);
  val(
    "traceLead",
    [0, 0],
    [s1 - 1, 0],
    [s1 + 4, 1],
    [s2 - 3, 1],
    [s2 - 0.6, 0],
    [s2 + 4, 1],
    [s3 - 3, 1],
    [s3 - 0.6, 0],
    [s3 + 4, 1],
    [s4 - 3, 1],
    [s4 - 0.6, 0],
    [s4 + 4, 1],
    [468, 1],
    [476, 0],
  );
  val("traceAt", [0, 0], [s2 - 0.6, 0], [s2 - 0.5, 1], [s3 - 0.6, 1], [s3 - 0.5, 2], [s4 - 0.6, 2], [s4 - 0.5, 3]);
  val("brackets", [0, 0], [s2, 0], [s2 + 3, 1], [s3 - 4, 1], [s3 - 1, 0]);

  // Then watch it grow.
  alpha('.tps-claim[data-claim="grow"]', [0, 0], [AT.cream - 0.1, 0], [AT.cream, 1], [AT.leave[0], 1], [AT.leave[1], 0]);
  // The words stay while the plant grows; the push-in on the tip then brings the figures.
  alpha('.tps-copy[data-ch="grow"]', [0, 0], [522, 0], [533, 1], [578, 1], [589, 0]);
  alpha('.tps-card[data-ch="grow"]', [0, 0], [596, 0], [606, 1], [AT.leave[0], 1], [AT.leave[1] - 2, 0]);
  val("growLead", [0, 0], [600, 0], [610, 1], [AT.leave[0] - 2, 1], [AT.leave[0] + 8, 0]);

  /* ------------------------------ Hand-over ------------------------------ */

  val("pull", [0, 0], [AT.pull[0], 0], [AT.pull[1], 1]);
  val("circle", [0, 0], [AT.circle[0], 0], [AT.circle[1], 1]);
  val("land", [0, 0], [657, 0], [667, 1]);
  alpha(".tps-canvas", [0, 1], [663, 1], [672, 0]);

  /* ------------------------------- Stills -------------------------------- */

  if (ctx.still) {
    const img = (name: StagePresetName) => q(`.tps-stills img[data-still="${name}"]`)[0];
    fade(img("hero"), [0, 1], [42, 1], [62, 0]);
    fade(img("name"), [0, 0], [42, 0], [62, 1], [206, 1], [230, 0]);
    fade(img("plant"), [0, 0], [206, 0], [230, 1], [332, 1], [370, 0]);
    fade(img("trace"), [0, 0], [332, 0], [370, 1], [380, 1], [398, 0]);
    fade(img("traceRecord"), [0, 0], [380, 0], [398, 1], [486, 1], [520, 0]);
    fade(img("grow"), [0, 0], [486, 0], [520, 1], [580, 1], [596, 0]);
    fade(img("growMacro"), [0, 0], [580, 0], [596, 1], [640, 1], [668, 0]);
  }

  // The film is exactly as long as the scroll budget.
  tl.set({}, {}, budget);
  return tl;
}
