/**
 * The sapling stage: its public types.
 *
 * No dependency on three.js. `engine.ts` re-exports everything here, so both
 * `import type { Stage } from ".../stage/engine"` and `".../stage/types"` work.
 */

export interface StageOptions {
  canvas: HTMLCanvasElement;
  /** Folder of the 3D assets, with a trailing slash. Default "/3d/". */
  assets?: string;
  /** Upper limit for the device pixel ratio. Default 2. */
  maxDpr?: number;
  /** Real loading progress: six files, then the compile and first frame. */
  onProgress?: (loaded: number, total: number) => void;
  /** The machine cannot hold a usable frame rate even at reduced resolution. */
  onSlow?: () => void;
  /** The browser took the WebGL context away. The stage has stopped. */
  onContextLost?: () => void;
  /** Measure the frame rate and lower the resolution if needed. Default true. */
  guard?: boolean;
  /**
   * Strength of the soft pool of lamp light in the air behind the living plant
   * at night (it fades with `day` and with `scan`). 1 is the designed amount, 0 is none.
   */
  glow?: number;
}

export interface StageState {
  /** 0 seed .. 1 the sapling at 25 cm to its growing tip (28 cm to the top of its highest leaf). Nothing shows above ground below about 0.12. */
  growth: number;
  /** 0 still .. 1 a light breeze. */
  wind: number;
  /** 0 night stage with a warm back light .. 1 soft daylight. */
  day: number;
  /** 0 all living .. 1 all drawn. A horizontal plane rising through the world. */
  scan: number;
  /** 0..1 draws the roots in from the stem outward (only below the scan plane). */
  roots: number;
  /** 0..1 lifts the three record layers apart from a collapsed, invisible state. */
  layers: number;
  /** 0 nothing, 1 Site layer, 2 leaves, 3 Plot layer, 4 Ledger layer and root pulses. Fractions blend. */
  focus: number;
  /** 0..1 dust motes in the light. */
  dust: number;
  /** Camera orbit about the target: azimuth in radians (0 = from the front, + = from the right). */
  camAz: number;
  /** Camera elevation in radians (0 = level with the target, + = looking down). */
  camEl: number;
  /** Camera distance from the target in metres. Works from about 0.15 to 80. */
  camDist: number;
  /** The point the camera looks at, in metres. The collar is at 0, 0, 0. */
  tgtX: number;
  tgtY: number;
  tgtZ: number;
  /** Vertical field of view in degrees. */
  fov: number;
  /** Lens shift in stage widths: +0.2 moves the subject 20% of the width to the right. */
  shiftX: number;
  /** Lens shift in stage heights: + is up. */
  shiftY: number;
  /** Extra rotation of the plant (with its soil and roots) about its own axis, radians. */
  spin: number;
}

export type AnchorName = "collar" | "stem" | "leaf" | "tip" | "root" | "site" | "plot" | "ledger";

/** A point of the scene in CSS pixels from the canvas top-left. */
export interface Anchor {
  x: number;
  y: number;
  /** False when behind the camera, off the canvas, or when its part is not shown. */
  visible: boolean;
}

export interface FrameInfo {
  anchors: Record<AnchorName, Anchor>;
  /** The visible plant above the ground, in CSS px. Not clamped to the canvas. */
  box: { left: number; top: number; right: number; bottom: number };
  /**
   * Height of the scan line in CSS px from the canvas top, valid for every scan
   * value: at scan 0 it is at or below the bottom edge, at scan 1 at or above
   * the top edge. Paint the night below it.
   */
  scanY: number;
  /** Height of the collar (where the stem meets the soil) in CSS px. */
  groundY: number;
  /** Seconds on the stage clock. */
  time: number;

  /* ----- additions to the agreed contract ----- */

  /** Height of the growing tip above the collar, metres. */
  height: number;
  /** Number of unfolded leaves. */
  leafCount: number;
  /** CSS pixels per metre at the camera target. */
  pxPerMeter: number;
  /**
   * The `scan` values at which the scan line crosses the top and the bottom edge
   * of the canvas in the current framing (may lie outside 0..1). Animate `scan`
   * between these two and the line travels the visible stage.
   */
  scanWindow: { top: number; bottom: number };
}

export interface StageStats {
  /** Draw calls, triangles and points of the last frame (shadow pass included). */
  calls: number;
  triangles: number;
  points: number;
  /** Live GPU objects. */
  geometries: number;
  textures: number;
  programs: number;
  /** Estimated texture memory in megabytes (mip chains and the shadow map included). */
  textureMB: number;
  /** Size of the drawing buffer and the pixel ratio in use. */
  width: number;
  height: number;
  dpr: number;
  shadowMap: number;
  /** Median frame time measured by the resolution guard, ms (0 until measured). */
  frameMs: number;
}

export interface Stage {
  /** The live state. Tween it directly and call `invalidate()`, or use `set()`. */
  readonly state: StageState;
  set(patch: Partial<StageState>): void;
  /** Ask for a redraw. Coalesced: at most one draw per animation frame. */
  invalidate(): void;
  /** Start or stop the loop. While stopped, `set()` and `invalidate()` still draw on demand. */
  setActive(on: boolean): void;
  /** Pointer position over the stage, -1..1 on both axes: a small parallax. */
  setPointer(x: number, y: number): void;
  /** Colour of the drawn look. Default "#F2EFE8". */
  setInk(color: string): void;
  /** Called after every drawn frame. The object is reused: copy what you keep. */
  onFrame(cb: ((info: FrameInfo) => void) | null): void;
  /** Draw one deterministic frame at a time on the stage clock, right now. */
  renderAt(time: number): void;
  /** Read the canvas size again. Draws at once, so there is never a blank frame. */
  resize(): void;
  dispose(): void;

  /* ----- additions to the agreed contract ----- */

  /** Freeze all motion (reduced motion): the stage then draws only when the state changes. */
  setStill(on: boolean): void;
  /** Numbers from the renderer for the last frame. */
  stats(): StageStats;
}
