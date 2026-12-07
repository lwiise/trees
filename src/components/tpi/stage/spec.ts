/**
 * The sapling stage: measures and defaults.
 *
 * This file has no dependency on three.js, so the page can import it (and
 * `presets.ts`) without pulling the 3D engine into its first bundle.
 * Units are metres. The world origin is the collar: the point where the stem
 * meets the soil. +Y is up, the camera at `camAz` 0 looks from +Z.
 */
import type { StageState } from "./types";

export const STAGE = {
  /** World height of the scan plane at `scan` 0 (below the lowest record layer). */
  scanY0: -0.295,
  /** World height of the scan plane at `scan` 1 (above the tip at growth 1, wind included). */
  scanY1: 0.33,
  /** Contour interval of the drawing. Every fifth line is an index line. */
  slice: 0.0045,
  /** The soil: mean radius of the island, radius of the heap at its middle, and the heap's height at the stem. */
  moundRadius: 0.118,
  heapRadius: 0.072,
  moundHeight: 0.03,
  /** Record layers: width of the square and resting heights (Site, Plot, Ledger). */
  layerSize: 0.28,
  layerY: [-0.115, -0.175, -0.235] as const,
  /** Where the three layers sit together before `layers` lifts them apart. */
  layerRestY: -0.072,
  /** Where the tap root ends: the deepest root. */
  rootTipY: -0.095,
  /** Below it the tap root runs on as the dashed data line through the layers, down to here. */
  rootEndY: -0.25,
  /** Radius of the scan ring: around the plant above the ground, around the record below it. */
  scanRadiusPlant: 0.105,
  scanRadiusRecord: 0.215,
} as const;

/** World height of the scan plane for a `scan` value. Linear, so the wipe moves evenly. */
export const scanHeight = (scan: number) => STAGE.scanY0 + (STAGE.scanY1 - STAGE.scanY0) * Math.min(1, Math.max(0, scan));

/** The `scan` value that puts the plane at a given world height. */
export const scanAt = (y: number) => Math.min(1, Math.max(0, (y - STAGE.scanY0) / (STAGE.scanY1 - STAGE.scanY0)));

export const DEFAULT_STATE: StageState = {
  growth: 0.36,
  wind: 1,
  day: 0.15,
  scan: 0,
  roots: 0,
  layers: 0,
  focus: 0,
  dust: 0.6,
  camAz: 0,
  camEl: 0.2,
  camDist: 0.9,
  tgtX: 0,
  tgtY: 0.05,
  tgtZ: 0,
  fov: 27,
  shiftX: 0,
  shiftY: 0,
  spin: 0,
};

export const STATE_KEYS = Object.keys(DEFAULT_STATE) as (keyof StageState)[];

/**
 * Height of the growing tip above the collar, in metres, for a growth value
 * (no wind). Measured from the solver in steps of 0.025, so the page can show
 * a truthful figure even where the 3D stage is not running.
 */
// prettier-ignore
const HEIGHT_LUT: number[] = [
  0, 0, 0, 0, 0, 0.0047, 0.0202, 0.0312, 0.0376, 0.0426,
  0.0487, 0.0559, 0.064, 0.0728, 0.0816, 0.0906, 0.1, 0.1093, 0.1186, 0.128,
  0.1372, 0.1461, 0.1551, 0.1638, 0.1722, 0.1804, 0.1885, 0.1961, 0.2034, 0.2105,
  0.2171, 0.2233, 0.2292, 0.2344, 0.239, 0.2428, 0.2456, 0.2475, 0.2487, 0.2493,
  0.2495,
];
// prettier-ignore
const LEAVES_LUT: number[] = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 3, 3, 3,
  4, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8,
  8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 11, 11,
];

const sample = (lut: number[], g: number) => {
  if (!lut.length) return 0;
  const x = Math.min(1, Math.max(0, g)) * (lut.length - 1);
  const i = Math.min(lut.length - 2, Math.floor(x));
  return lut[i] + (lut[i + 1] - lut[i]) * (x - i);
};

export const saplingHeight = (growth: number) => sample(HEIGHT_LUT, growth);
/** Number of unfolded leaves for a growth value (whole number, from the nearest measured step). */
export const saplingLeaves = (growth: number) =>
  LEAVES_LUT[Math.round(Math.min(1, Math.max(0, growth)) * (LEAVES_LUT.length - 1))];
