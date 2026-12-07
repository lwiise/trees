/**
 * Camera looks for the story, for wide and for tall screens.
 *
 * No dependency on three.js. Every preset sets every field of the stage state,
 * so moving from any preset to any other is fully determined:
 *
 *   const looks = stagePresets(window.innerWidth / window.innerHeight);
 *   gsap.to(stage.state, { ...looks.name, duration: 1.4, onUpdate: () => stage.invalidate() });
 *
 * Placement is done with lens shift (`shiftX`, `shiftY`), never by moving the
 * camera sideways, so the plant keeps its perspective wherever it sits.
 * Wide: aspect 1.2 and above. Tall: aspect below 0.8 (the plant sits in the
 * upper 55% of the window). Between the two the numbers are interpolated.
 */
import { DEFAULT_STATE } from "./spec";
import type { StageState } from "./types";

export type StagePreset = Partial<StageState>;
export type StagePresetName = "hero" | "name" | "plant" | "trace" | "traceRecord" | "grow" | "growMacro";

export const STAGE_PRESET_NAMES: StagePresetName[] = ["hero", "name", "plant", "trace", "traceRecord", "grow", "growMacro"];

type Look = Record<StagePresetName, StageState>;

const base: StageState = { ...DEFAULT_STATE, wind: 1, focus: 0, spin: 0, tgtX: 0, tgtZ: 0 };

/** Aspect 1.2 and above (tuned at 1440 x 900). */
const WIDE: Look = {
  // A macro of the first leaves, lit from behind, seen from low down. The soil is a dark shape low in the frame.
  hero: { ...base, growth: 0.36, day: 0.15, scan: 0, roots: 0, layers: 0, dust: 0.7, camAz: 0.25, camEl: 0.0, camDist: 0.5, tgtY: 0.05, fov: 20, shiftX: 0, shiftY: 0.062 },
  // Pulled back: the whole small sapling on its mound, right of centre.
  name: { ...base, growth: 0.36, day: 0.15, scan: 0, roots: 0, layers: 0, dust: 0.6, camAz: 0.12, camEl: 0.09, camDist: 0.74, tgtY: 0.03, fov: 24, shiftX: 0.21, shiftY: 0 },
  // Wide and centred, from lower down. The mound is whole.
  plant: { ...base, growth: 0.5, day: 0.15, scan: 0, roots: 0, layers: 0, dust: 0.6, camAz: -0.08, camEl: 0.05, camDist: 0.78, tgtY: 0.05, fov: 24, shiftX: -0.02, shiftY: 0 },
  // Night. Lower and further back, the drawn plant left of centre, the ground opened below it.
  trace: { ...base, growth: 0.5, day: 0, scan: 1, roots: 1, layers: 0, dust: 0.25, camAz: -0.16, camEl: 0.12, camDist: 1.25, tgtY: -0.02, fov: 24, shiftX: -0.03, shiftY: 0 },
  // The same, settled lower and closer on the three record layers.
  traceRecord: { ...base, growth: 0.5, day: 0, scan: 1, roots: 1, layers: 1, dust: 0.25, camAz: -0.16, camEl: 0.16, camDist: 1.42, tgtY: -0.075, fov: 24, shiftX: -0.03, shiftY: 0 },
  // Daylight. The grown sapling, centred, with room above it.
  grow: { ...base, growth: 1, day: 1, scan: 0, roots: 0, layers: 0, dust: 0.35, camAz: 0.1, camEl: 0.1, camDist: 1.2, tgtY: 0.13, fov: 24, shiftX: -0.02, shiftY: -0.005 },
  // Daylight push-in on the upper leaves and the growing tip, left of centre.
  growMacro: { ...base, growth: 1, day: 1, scan: 0, roots: 0, layers: 0, dust: 0.45, camAz: 0.3, camEl: 0.04, camDist: 0.74, tgtY: 0.2, fov: 22, shiftX: -0.11, shiftY: 0.02 },
};

/** Aspect below 0.8 (tuned at 390 x 844): the plant in the upper 55%, the reading below. */
const TALL: Look = {
  hero: { ...base, growth: 0.36, day: 0.15, scan: 0, roots: 0, layers: 0, dust: 0.7, camAz: 0.25, camEl: 0.0, camDist: 0.86, tgtY: 0.05, fov: 24, shiftX: 0, shiftY: 0.195 },
  name: { ...base, growth: 0.36, day: 0.15, scan: 0, roots: 0, layers: 0, dust: 0.6, camAz: 0.12, camEl: 0.09, camDist: 1.3, tgtY: 0.03, fov: 27, shiftX: 0, shiftY: 0.2 },
  plant: { ...base, growth: 0.5, day: 0.15, scan: 0, roots: 0, layers: 0, dust: 0.6, camAz: -0.08, camEl: 0.05, camDist: 1.45, tgtY: 0.05, fov: 27, shiftX: 0, shiftY: 0.2 },
  trace: { ...base, growth: 0.5, day: 0, scan: 1, roots: 1, layers: 0, dust: 0.25, camAz: -0.16, camEl: 0.12, camDist: 1.9, tgtY: -0.02, fov: 27, shiftX: 0, shiftY: 0.13 },
  traceRecord: { ...base, growth: 0.5, day: 0, scan: 1, roots: 1, layers: 1, dust: 0.25, camAz: -0.16, camEl: 0.16, camDist: 2.5, tgtY: -0.075, fov: 27, shiftX: 0, shiftY: 0.14 },
  grow: { ...base, growth: 1, day: 1, scan: 0, roots: 0, layers: 0, dust: 0.35, camAz: 0.1, camEl: 0.1, camDist: 1.75, tgtY: 0.13, fov: 27, shiftX: 0, shiftY: 0.2 },
  // On a phone the reading needs the lower 45%: a gentler push-in that keeps the whole plant above it.
  growMacro: { ...base, growth: 1, day: 1, scan: 0, roots: 0, layers: 0, dust: 0.45, camAz: 0.3, camEl: 0.08, camDist: 1.5, tgtY: 0.15, fov: 27, shiftX: 0, shiftY: 0.2 },
};

const KEYS = Object.keys(base) as (keyof StageState)[];

/** The seven looks for a window of the given aspect (width / height). */
export function stagePresets(aspect: number): Record<StagePresetName, StagePreset> {
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1.6;
  const x = Math.min(1, Math.max(0, (a - 0.8) / 0.4));
  const t = x * x * (3 - 2 * x); // 0 tall .. 1 wide
  const out = {} as Record<StagePresetName, StagePreset>;
  for (const name of STAGE_PRESET_NAMES) {
    const w = WIDE[name];
    const n = TALL[name];
    const look = {} as StageState;
    for (const k of KEYS) look[k] = n[k] + (w[k] - n[k]) * t;
    out[name] = look;
  }
  return out;
}
