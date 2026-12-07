/**
 * The sapling itself: its description and the growth solver.
 *
 * Forked from `src/components/plant/sapling.ts` (the page at "/" keeps its own
 * copy untouched). Growth is real growth, not a scale-up: the stem elongates
 * from its tip, each leaf is born folded at the apex and opens as the internode
 * beneath it stretches. One number drives it: growth 0..1.
 *
 * Changes against the original: finer stem, leaf texture centred on the true
 * midrib (the blade folds where the photographed leaf folds), per-vertex data
 * for the drawn look, and the named points the stage reports to the page.
 */
import * as THREE from "three";

const TAU = Math.PI * 2;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const smoother = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Plant description                                                    */
/* ------------------------------------------------------------------ */

/** The stem starts just under the surface. */
export const GROUND_Y0 = -0.016;
const HYPO = 0.046; // seed-leaf stalk
const INTER = [0.024, 0.027, 0.029, 0.029, 0.027, 0.025, 0.022, 0.018, 0.014];
const NODES = INTER.length + 1;
const BIRTH0 = 0.1;
const BIRTH_STEP = 0.0775;
const SPAN = 0.28;
const nodeBirth = (k: number) => (k === 0 ? 0 : BIRTH0 + (k - 1) * BIRTH_STEP);

// Atlas tiles: fraction of the tile height the blade occupies, base padding,
// and where the photographed midrib sits across each tile.
const TILE_LEN = [0.769, 0.674, 0.675, 0.728];
const TILE_PAD = 26 / 1024;
const TILE_MID = [0.485, 0.542, 0.558, 0.53];
const TILES = 4;

interface LeafSpec {
  node: number; // -1 = stem tip
  azimuth: number;
  birth: number;
  span: number;
  length: number;
  elev: number;
  droop: number;
  fold: number;
  twist: number;
  roll: number;
  cup: number;
  wave: number;
  phase: number;
  tile: number;
  petiole: number;
  maxOpen: number;
  tint: number;
  flutter: number;
}

function buildSpecs() {
  const r = mulberry(20240611);
  const phi0 = 0.55;
  const leaves: LeafSpec[] = [];
  const base = (over: Partial<LeafSpec>): LeafSpec => ({
    node: 0,
    azimuth: 0,
    birth: 0,
    span: SPAN,
    length: 0.05,
    elev: 1.1,
    droop: 0.5,
    fold: 0.16,
    twist: (r() - 0.5) * 0.5,
    roll: 0,
    cup: 0.1 + r() * 0.08,
    wave: 0.0016 + r() * 0.0014,
    phase: r() * TAU,
    tile: Math.floor(r() * TILES) % TILES,
    petiole: 0.008,
    maxOpen: 1,
    tint: r(),
    flutter: r() * TAU,
    ...over,
  });

  // First pair, opposite each other at the top of the seed stalk.
  for (let i = 0; i < 2; i++) {
    leaves.push(
      base({
        node: 0,
        azimuth: phi0 + i * Math.PI,
        birth: 0.015,
        span: 0.31,
        length: 0.044 + i * 0.004,
        elev: 1.22,
        droop: 0.42,
        fold: 0.2,
        petiole: 0.005,
        tile: i === 0 ? 1 : 2,
      }),
    );
  }

  const lengths = [0.06, 0.07, 0.078, 0.084, 0.086, 0.082, 0.073, 0.061, 0.047];
  const azimuths: number[] = [phi0, phi0 + Math.PI];
  for (let k = 1; k < NODES; k++) {
    const u = (k - 1) / (NODES - 2);
    const az = phi0 + 1.25 + k * 2.39996 + (r() - 0.5) * 0.35;
    azimuths.push(az);
    leaves.push(
      base({
        node: k,
        azimuth: az,
        birth: nodeBirth(k) + 0.008,
        span: SPAN - 0.012,
        length: lengths[k - 1] * (0.95 + r() * 0.1),
        elev: lerp(1.28, 0.78, u) + (r() - 0.5) * 0.16,
        droop: lerp(0.82, 0.28, u) * (0.85 + r() * 0.3),
        fold: lerp(0.13, 0.24, u),
        petiole: lerp(0.012, 0.006, u),
        tile: k % TILES,
      }),
    );
  }

  // Terminal bud: two small leaves that stay folded.
  for (let i = 0; i < 2; i++) {
    leaves.push(
      base({
        node: -1,
        azimuth: phi0 + 0.7 + i * Math.PI,
        birth: 0.74,
        span: 0.26,
        length: 0.017 + i * 0.004,
        elev: 0.3,
        droop: 0.1,
        fold: 0.9,
        petiole: 0.0015,
        maxOpen: 0.22,
        tile: i,
      }),
    );
  }

  // Leaves turn their faces: most toward the light behind the plant (seen
  // from the front they glow), a few toward the viewer.
  const toSun = new THREE.Vector3(-0.59, 0.68, -0.43);
  const toEye = new THREE.Vector3(0.12, 0.62, 0.78).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const P = new THREE.Vector3();
  const O = new THREE.Vector3();
  const D0 = new THREE.Vector3();
  const U0 = new THREE.Vector3();
  const S0 = new THREE.Vector3();
  for (const lf of leaves) {
    if (lf.node < 0) continue;
    const w = r();
    P.copy(toSun).lerp(toEye, w < 0.42 ? 0.92 : 0.12).normalize();
    O.set(Math.cos(lf.azimuth), 0, Math.sin(lf.azimuth));
    D0.copy(up).multiplyScalar(Math.cos(lf.elev)).addScaledVector(O, Math.sin(lf.elev));
    U0.copy(up).multiplyScalar(Math.sin(lf.elev)).addScaledVector(O, -Math.cos(lf.elev));
    S0.crossVectors(D0, U0);
    const want = Math.atan2(S0.dot(P), U0.dot(P));
    lf.roll = Math.max(-0.8, Math.min(0.8, want * (0.5 + r() * 0.2)));
  }

  // Stem direction for each segment: a slight zigzag away from each leaf.
  const dirs: THREE.Vector3[] = [];
  let d = new THREE.Vector3(-0.045, 1, 0.03).normalize();
  dirs.push(d.clone());
  for (let k = 1; k < NODES; k++) {
    const az = azimuths[k + 1] ?? 0;
    const leafDir = new THREE.Vector3(Math.cos(az), 0, Math.sin(az));
    d = d.clone().addScaledVector(leafDir, -0.085).add(new THREE.Vector3(0, 0.07, 0)).normalize();
    dirs.push(d.clone());
  }
  dirs.push(d.clone());
  return { leaves, dirs };
}

/* ------------------------------------------------------------------ */
/* Geometry and the growth solver                                       */
/* ------------------------------------------------------------------ */

const STEM_SAMPLES = 96;
const STEM_RADIAL = 14;
const LEAF_NX = 8;
const LEAF_NY = 14;
const PET_RINGS = 4;
const PET_RADIAL = 6;

export interface Plant {
  stemGeo: THREE.BufferGeometry;
  leafGeo: THREE.BufferGeometry;
  /** Number of leaves and vertices per leaf, for reading `leafPos`. */
  leafCount: number;
  leafVerts: number;
  /** Local positions of all leaf vertices (x, y, z, ...), rewritten by `solve`. */
  leafPos: Float32Array;
  /** Rebuild the plant for a growth value, at a time, in a wind. */
  solve(growth: number, time: number, wind: number): void;
  /** Named points in plant space, valid after `solve`. */
  collar: THREE.Vector3;
  third: THREE.Vector3;
  tip: THREE.Vector3;
  /** Highest point of the plant. */
  topY: number;
  /** Current blade length of each leaf (0 while unborn) and how far it has opened. */
  leafLen: Float32Array;
  leafOpen: Float32Array;
  /** Tip of a leaf's blade in plant space. */
  leafTip(index: number, out: THREE.Vector3): THREE.Vector3;
  /** Leaves that have unfolded. */
  openLeaves: number;
  /** Visit points that outline the plant above the ground (blades and stem), in plant space. */
  outline(visit: (x: number, y: number, z: number) => void): void;
  dispose(): void;
}

export function createPlant(): Plant {
  const { leaves, dirs } = buildSpecs();

  /* ---------- stem (plus leaf stalks) in one dynamic mesh ---------- */
  const stemVerts = STEM_SAMPLES * (STEM_RADIAL + 1) + leaves.length * PET_RINGS * (PET_RADIAL + 1) + 1;
  const stemPos = new Float32Array(stemVerts * 3);
  const stemNor = new Float32Array(stemVerts * 3);
  const stemCol = new Float32Array(stemVerts * 3);
  const stemUv = new Float32Array(stemVerts * 2);
  const stemIdx: number[] = [];
  for (let j = 0; j < STEM_SAMPLES - 1; j++) {
    for (let i = 0; i < STEM_RADIAL; i++) {
      const a = j * (STEM_RADIAL + 1) + i;
      const b = a + 1;
      const c = a + STEM_RADIAL + 1;
      const d2 = c + 1;
      stemIdx.push(a, b, c, b, d2, c);
    }
  }
  const petBase = STEM_SAMPLES * (STEM_RADIAL + 1);
  for (let l = 0; l < leaves.length; l++) {
    const o = petBase + l * PET_RINGS * (PET_RADIAL + 1);
    for (let j = 0; j < PET_RINGS - 1; j++) {
      for (let i = 0; i < PET_RADIAL; i++) {
        const a = o + j * (PET_RADIAL + 1) + i;
        const b = a + 1;
        const c = a + PET_RADIAL + 1;
        const d2 = c + 1;
        stemIdx.push(a, b, c, b, d2, c);
      }
    }
  }
  // Tip cap.
  const tipIndex = stemVerts - 1;
  {
    const o = (STEM_SAMPLES - 1) * (STEM_RADIAL + 1);
    for (let i = 0; i < STEM_RADIAL; i++) stemIdx.push(o + i, o + i + 1, tipIndex);
  }
  const stemGeo = new THREE.BufferGeometry();
  const stemPosAttr = new THREE.BufferAttribute(stemPos, 3).setUsage(THREE.DynamicDrawUsage);
  const stemNorAttr = new THREE.BufferAttribute(stemNor, 3).setUsage(THREE.DynamicDrawUsage);
  const stemColAttr = new THREE.BufferAttribute(stemCol, 3).setUsage(THREE.DynamicDrawUsage);
  const stemUvAttr = new THREE.BufferAttribute(stemUv, 2).setUsage(THREE.DynamicDrawUsage);
  stemGeo.setAttribute("position", stemPosAttr);
  stemGeo.setAttribute("normal", stemNorAttr);
  stemGeo.setAttribute("color", stemColAttr);
  stemGeo.setAttribute("uv", stemUvAttr);
  stemGeo.setIndex(stemIdx);
  stemGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.15, 0), 0.6);

  /* ---------- leaves: one mesh, rebuilt each frame on the CPU ---------- */
  const LV = (LEAF_NX + 1) * (LEAF_NY + 1);
  const leafPos = new Float32Array(leaves.length * LV * 3);
  const leafCol = new Float32Array(leaves.length * LV * 3);
  const leafUv = new Float32Array(leaves.length * LV * 2);
  // For the drawn look: x = distance from the midrib in blade lengths, y = position along the blade (0 base, 1 tip).
  const leafBlade = new Float32Array(leaves.length * LV * 2);
  const leafIdx: number[] = [];
  for (let l = 0; l < leaves.length; l++) {
    const o = l * LV;
    const tile = leaves[l].tile;
    for (let j = 0; j <= LEAF_NY; j++) {
      for (let i = 0; i <= LEAF_NX; i++) {
        const k = (o + j * (LEAF_NX + 1) + i) * 2;
        const au = i / LEAF_NX - 0.5;
        const bv = j / LEAF_NY;
        // The mesh centre line carries the photographed midrib.
        leafUv[k] = (tile + TILE_MID[tile] + au) / TILES;
        leafUv[k + 1] = bv;
        leafBlade[k] = (au * 0.5) / TILE_LEN[tile];
        leafBlade[k + 1] = (bv - TILE_PAD) / TILE_LEN[tile];
      }
    }
    for (let j = 0; j < LEAF_NY; j++) {
      for (let i = 0; i < LEAF_NX; i++) {
        const a = o + j * (LEAF_NX + 1) + i;
        const b = a + 1;
        const c = a + LEAF_NX + 1;
        const d2 = c + 1;
        leafIdx.push(a, b, c, b, d2, c);
      }
    }
  }
  const leafGeo = new THREE.BufferGeometry();
  const leafPosAttr = new THREE.BufferAttribute(leafPos, 3).setUsage(THREE.DynamicDrawUsage);
  const leafColAttr = new THREE.BufferAttribute(leafCol, 3).setUsage(THREE.DynamicDrawUsage);
  leafGeo.setAttribute("position", leafPosAttr);
  leafGeo.setAttribute(
    "normal",
    new THREE.BufferAttribute(new Float32Array(leaves.length * LV * 3), 3).setUsage(THREE.DynamicDrawUsage),
  );
  leafGeo.setAttribute("color", leafColAttr);
  leafGeo.setAttribute("uv", new THREE.BufferAttribute(leafUv, 2));
  leafGeo.setAttribute("blade", new THREE.BufferAttribute(leafBlade, 2));
  leafGeo.setIndex(leafIdx);
  leafGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.15, 0), 0.6);

  /* ---------- solver state ---------- */
  const cYoung = new THREE.Color("#a9c26a");
  const cGreen = new THREE.Color("#7f9a4f");
  const cWood = new THREE.Color("#8a6648");
  const cPet = new THREE.Color("#9db862");
  const tmpC = new THREE.Color();
  const lYoung = new THREE.Color(0.95, 0.96, 0.62);
  const lBud = new THREE.Color(1.0, 0.86, 0.6);
  const lMatureA = new THREE.Color(0.5, 0.6, 0.95);
  const lMatureB = new THREE.Color(0.64, 0.74, 0.82);

  const sP = new Float32Array(STEM_SAMPLES * 3);
  const sT = new Float32Array(STEM_SAMPLES * 3);
  const sN = new Float32Array(STEM_SAMPLES * 3);
  const sB = new Float32Array(STEM_SAMPLES * 3);
  const nodeS = new Float32Array(NODES);
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const vT = new THREE.Vector3();
  const vN = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vO = new THREE.Vector3();
  const vD = new THREE.Vector3();
  const vU = new THREE.Vector3();
  const vS = new THREE.Vector3();
  const hookAxis = new THREE.Vector3(Math.sin(0.55), 0, -Math.cos(0.55)).normalize();
  const FULL_LEN = HYPO + INTER.reduce((a, b) => a + b, 0);

  const leafLen = new Float32Array(leaves.length);
  const leafOpen = new Float32Array(leaves.length);
  // Row of the mesh nearest the blade's tip, per leaf (the tip sits between two rows).
  const tipRow = leaves.map((sp) => (TILE_PAD + TILE_LEN[sp.tile]) * LEAF_NY);
  const vOut = new THREE.Vector3();

  const plant: Plant = {
    stemGeo,
    leafGeo,
    leafCount: leaves.length,
    leafVerts: LV,
    leafPos,
    collar: new THREE.Vector3(),
    third: new THREE.Vector3(),
    tip: new THREE.Vector3(),
    topY: 0,
    leafLen,
    leafOpen,
    openLeaves: 0,
    leafTip(index, out) {
      const fr = Math.min(LEAF_NY, tipRow[index]);
      const j0 = Math.min(LEAF_NY - 1, Math.floor(fr));
      const t = fr - j0;
      const a = (index * LV + j0 * (LEAF_NX + 1) + LEAF_NX / 2) * 3;
      const b = a + (LEAF_NX + 1) * 3;
      return out.set(
        lerp(leafPos[a], leafPos[b], t),
        lerp(leafPos[a + 1], leafPos[b + 1], t),
        lerp(leafPos[a + 2], leafPos[b + 2], t),
      );
    },
    outline(visit) {
      for (let j = 0; j < STEM_SAMPLES; j += 3) {
        const y = sP[j * 3 + 1];
        if (y >= 0) visit(sP[j * 3], y, sP[j * 3 + 2]);
      }
      visit(plant.tip.x, Math.max(0, plant.tip.y), plant.tip.z);
      for (let l = 0; l < leaves.length; l++) {
        if (leafLen[l] <= 1e-5) continue;
        // Only the middle of each sheet is leaf: skip the empty margins of the quad.
        const jEnd = Math.min(LEAF_NY, Math.floor(tipRow[l]));
        for (let j = 1; j <= jEnd; j++) {
          for (let i = 2; i <= LEAF_NX - 2; i++) {
            const k = (l * LV + j * (LEAF_NX + 1) + i) * 3;
            if (leafPos[k + 1] >= 0) visit(leafPos[k], leafPos[k + 1], leafPos[k + 2]);
          }
        }
        plant.leafTip(l, vOut);
        if (vOut.y >= 0) visit(vOut.x, vOut.y, vOut.z);
      }
    },
    solve,
    dispose() {
      stemGeo.dispose();
      leafGeo.dispose();
    },
  };

  function solve(g: number, time: number, wind: number) {
    /* arc positions of the nodes */
    nodeS[0] = HYPO * smoother(0, 0.22, g);
    for (let k = 1; k < NODES; k++) {
      const b = nodeBirth(k);
      nodeS[k] = nodeS[k - 1] + INTER[k - 1] * smoother(b, b + SPAN, g);
    }
    const L = Math.max(0.0006, nodeS[NODES - 1] + 0.004 * g);
    const hookAngle = 2.7 * (1 - smooth(0.05, 0.215, g));
    const hookLen = Math.min(L, 0.024);

    /* march the centreline */
    v0.set(0, GROUND_Y0, 0);
    const ds = L / (STEM_SAMPLES - 1);
    let seg = 0;
    for (let j = 0; j < STEM_SAMPLES; j++) {
      const s = ds * j;
      while (seg < NODES - 1 && s > nodeS[seg] + 0.008) seg++;
      const w = smooth(nodeS[seg] - 0.008, nodeS[seg] + 0.008, s);
      v1.copy(dirs[seg]).lerp(dirs[seg + 1], w).normalize();
      if (hookAngle > 0.001) {
        const a = hookAngle * smooth(L - hookLen, L, s);
        v1.applyAxisAngle(hookAxis, a);
      }
      sP[j * 3] = v0.x;
      sP[j * 3 + 1] = v0.y;
      sP[j * 3 + 2] = v0.z;
      v0.addScaledVector(v1, ds);
    }

    /* wind: the whole plant leans and returns, more toward the top */
    const amp = 0.0045 * wind * smooth(0.15, 1, g);
    const swx = (Math.sin(time * 0.83) * 0.7 + Math.sin(time * 1.37 + 1.3) * 0.3) * amp;
    const swz = (Math.sin(time * 0.61 + 0.6) * 0.6 + Math.sin(time * 1.13 + 2.1) * 0.4) * amp * 0.7;
    for (let j = 0; j < STEM_SAMPLES; j++) {
      const u = (ds * j) / FULL_LEN;
      const k = u * u * 1.4;
      sP[j * 3] += swx * k;
      sP[j * 3 + 2] += swz * k;
    }

    /* frames by parallel transport */
    for (let j = 0; j < STEM_SAMPLES; j++) {
      const a = Math.max(0, j - 1) * 3;
      const b = Math.min(STEM_SAMPLES - 1, j + 1) * 3;
      vT.set(sP[b] - sP[a], sP[b + 1] - sP[a + 1], sP[b + 2] - sP[a + 2]);
      if (vT.lengthSq() < 1e-14) vT.set(0, 1, 0);
      vT.normalize();
      if (j === 0) {
        vN.set(1, 0, 0).addScaledVector(vT, -vT.x).normalize();
      } else {
        vN.set(sN[(j - 1) * 3], sN[(j - 1) * 3 + 1], sN[(j - 1) * 3 + 2]);
        vN.addScaledVector(vT, -vN.dot(vT)).normalize();
      }
      vB.crossVectors(vT, vN);
      sT[j * 3] = vT.x;
      sT[j * 3 + 1] = vT.y;
      sT[j * 3 + 2] = vT.z;
      sN[j * 3] = vN.x;
      sN[j * 3 + 1] = vN.y;
      sN[j * 3 + 2] = vN.z;
      sB[j * 3] = vB.x;
      sB[j * 3 + 1] = vB.y;
      sB[j * 3 + 2] = vB.z;
    }

    /* named points on the stem */
    {
      // collar: where the centreline crosses the soil surface (y = 0)
      let jc = 0;
      while (jc < STEM_SAMPLES - 2 && sP[(jc + 1) * 3 + 1] < 0) jc++;
      const ya = sP[jc * 3 + 1];
      const yb = sP[(jc + 1) * 3 + 1];
      const tc = yb - ya > 1e-9 ? clamp01((0 - ya) / (yb - ya)) : 0;
      plant.collar.set(lerp(sP[jc * 3], sP[(jc + 1) * 3], tc), 0, lerp(sP[jc * 3 + 2], sP[(jc + 1) * 3 + 2], tc));
      // a third of the way up the part above ground
      const fj = Math.min(STEM_SAMPLES - 1.001, jc + tc + (STEM_SAMPLES - 1 - jc - tc) / 3);
      const j0 = Math.floor(fj);
      const ft = fj - j0;
      plant.third.set(
        lerp(sP[j0 * 3], sP[j0 * 3 + 3], ft),
        lerp(sP[j0 * 3 + 1], sP[j0 * 3 + 4], ft),
        lerp(sP[j0 * 3 + 2], sP[j0 * 3 + 5], ft),
      );
    }

    /* stem tube */
    const rBase = lerp(0.001, 0.0027, smooth(0, 1, g));
    const rTip = 0.0007;
    const wood = smooth(0.3, 1, g);
    let p = 0;
    let q = 0;
    let top = -1;
    for (let j = 0; j < STEM_SAMPLES; j++) {
      const s = ds * j;
      const u = s / L;
      let rad = lerp(rTip, rBase, Math.pow(1 - u, 0.85));
      // slight swelling at each node, and a flare where the stem meets the soil
      for (let k = 0; k < NODES; k++) {
        const dd = (s - nodeS[k]) / 0.0035;
        if (dd > -3 && dd < 3) rad *= 1 + 0.14 * Math.exp(-dd * dd) * smooth(0, 0.01, nodeS[k]);
      }
      rad *= 1 + 0.35 * Math.exp(-(s * s) / 0.00035);
      if (j === STEM_SAMPLES - 1) rad *= 0.55;
      const age = clamp01((1 - s / (FULL_LEN * 0.9)) * wood);
      tmpC.copy(cYoung).lerp(cGreen, smooth(0, 0.35, 1 - u)).lerp(cWood, smooth(0.25, 0.95, age) * 0.85);
      const px = sP[j * 3];
      const py = sP[j * 3 + 1];
      const pz = sP[j * 3 + 2];
      if (py > top) top = py;
      for (let i = 0; i <= STEM_RADIAL; i++) {
        const a = (i / STEM_RADIAL) * TAU;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const nx = sN[j * 3] * ca + sB[j * 3] * sa;
        const ny = sN[j * 3 + 1] * ca + sB[j * 3 + 1] * sa;
        const nz = sN[j * 3 + 2] * ca + sB[j * 3 + 2] * sa;
        stemPos[p] = px + nx * rad;
        stemPos[p + 1] = py + ny * rad;
        stemPos[p + 2] = pz + nz * rad;
        stemNor[p] = nx;
        stemNor[p + 1] = ny;
        stemNor[p + 2] = nz;
        stemCol[p] = tmpC.r;
        stemCol[p + 1] = tmpC.g;
        stemCol[p + 2] = tmpC.b;
        p += 3;
        stemUv[q++] = i / STEM_RADIAL;
        stemUv[q++] = s / 0.16;
      }
    }
    // tip cap vertex
    {
      const j = STEM_SAMPLES - 1;
      const o = tipIndex * 3;
      stemPos[o] = sP[j * 3] + sT[j * 3] * 0.0012;
      stemPos[o + 1] = sP[j * 3 + 1] + sT[j * 3 + 1] * 0.0012;
      stemPos[o + 2] = sP[j * 3 + 2] + sT[j * 3 + 2] * 0.0012;
      stemNor[o] = sT[j * 3];
      stemNor[o + 1] = sT[j * 3 + 1];
      stemNor[o + 2] = sT[j * 3 + 2];
      stemCol[o] = cYoung.r;
      stemCol[o + 1] = cYoung.g;
      stemCol[o + 2] = cYoung.b;
      stemUv[tipIndex * 2] = 0.5;
      stemUv[tipIndex * 2 + 1] = L / 0.16;
      plant.tip.set(stemPos[o], stemPos[o + 1], stemPos[o + 2]);
    }

    /* leaves */
    let opened = 0;
    for (let l = 0; l < leaves.length; l++) {
      const sp = leaves[l];
      const f = smoother(sp.birth, sp.birth + sp.span, g);
      const open = smoother(sp.birth + sp.span * 0.22, sp.birth + sp.span, g) * sp.maxOpen;
      const scale = f <= 0 ? 0 : 0.05 + 0.95 * f;
      leafOpen[l] = open;
      if (open > 0.5) opened++;

      // where on the stem
      const sNode = sp.node < 0 ? L : nodeS[sp.node];
      const fj = clamp01(sNode / L) * (STEM_SAMPLES - 1);
      const j0 = Math.min(STEM_SAMPLES - 2, Math.floor(fj));
      const ft = fj - j0;
      const a3 = j0 * 3;
      const b3 = a3 + 3;
      v0.set(lerp(sP[a3], sP[b3], ft), lerp(sP[a3 + 1], sP[b3 + 1], ft), lerp(sP[a3 + 2], sP[b3 + 2], ft));
      vT.set(lerp(sT[a3], sT[b3], ft), lerp(sT[a3 + 1], sT[b3 + 1], ft), lerp(sT[a3 + 2], sT[b3 + 2], ft)).normalize();
      vN.set(lerp(sN[a3], sN[b3], ft), lerp(sN[a3 + 1], sN[b3 + 1], ft), lerp(sN[a3 + 2], sN[b3 + 2], ft));
      vN.addScaledVector(vT, -vN.dot(vT)).normalize();
      vB.crossVectors(vT, vN);
      const ca = Math.cos(sp.azimuth);
      const sa = Math.sin(sp.azimuth);
      vO.copy(vN).multiplyScalar(ca).addScaledVector(vB, sa); // outward from the stem

      // flutter in the wind
      const fl = wind * smooth(0.2, 1, f);
      const flE = Math.sin(time * 1.9 + sp.flutter) * 0.035 * fl + Math.sin(time * 3.1 + sp.flutter * 2.0) * 0.012 * fl;
      const flT = Math.sin(time * 2.3 + sp.flutter * 1.7) * 0.06 * fl;

      const elev = lerp(0.1, sp.elev, open) + flE;
      const fold = lerp(1.36, sp.fold, open);
      const droop = sp.droop * Math.pow(open, 1.4);
      const twist = sp.twist * open + flT;

      // stalk
      const uNode = clamp01(sNode / L);
      const stemR = lerp(rTip, rBase, Math.pow(1 - uNode, 0.85));
      const petLen = sp.petiole * scale;
      const petElev = elev * 0.72;
      vD.copy(vT).multiplyScalar(Math.cos(petElev)).addScaledVector(vO, Math.sin(petElev));
      const o0 = petBase + l * PET_RINGS * (PET_RADIAL + 1);
      const petR0 = Math.min(stemR * 0.7, 0.00095) * (0.4 + 0.6 * f);
      const petR1 = petR0 * 0.62;
      // side vector for the stalk ring
      vS.crossVectors(vD, vT);
      if (vS.lengthSq() < 1e-10) vS.copy(vB);
      vS.normalize();
      vU.crossVectors(vD, vS).normalize();
      let pp = o0 * 3;
      let pq = o0 * 2;
      for (let j = 0; j < PET_RINGS; j++) {
        const t = j / (PET_RINGS - 1);
        const rr = scale <= 0 ? 0 : lerp(petR0, petR1, t);
        const cx = v0.x + vO.x * stemR * 0.6 + vD.x * petLen * t;
        const cy = v0.y + vO.y * stemR * 0.6 + vD.y * petLen * t;
        const cz = v0.z + vO.z * stemR * 0.6 + vD.z * petLen * t;
        for (let i = 0; i <= PET_RADIAL; i++) {
          const a = (i / PET_RADIAL) * TAU;
          const cA = Math.cos(a);
          const sA = Math.sin(a);
          const nx = vS.x * cA + vU.x * sA;
          const ny = vS.y * cA + vU.y * sA;
          const nz = vS.z * cA + vU.z * sA;
          stemPos[pp] = cx + nx * rr;
          stemPos[pp + 1] = cy + ny * rr;
          stemPos[pp + 2] = cz + nz * rr;
          stemNor[pp] = nx;
          stemNor[pp + 1] = ny;
          stemNor[pp + 2] = nz;
          stemCol[pp] = cPet.r;
          stemCol[pp + 1] = cPet.g;
          stemCol[pp + 2] = cPet.b;
          pp += 3;
          stemUv[pq++] = i / PET_RADIAL;
          stemUv[pq++] = t * 0.1;
        }
      }
      // blade origin
      v2.set(
        v0.x + vO.x * stemR * 0.6 + vD.x * petLen,
        v0.y + vO.y * stemR * 0.6 + vD.y * petLen,
        v0.z + vO.z * stemR * 0.6 + vD.z * petLen,
      );

      // blade frame: D along the midrib, U the upper surface, S across
      vD.copy(vT).multiplyScalar(Math.cos(elev)).addScaledVector(vO, Math.sin(elev));
      vU.copy(vT).multiplyScalar(Math.sin(elev)).addScaledVector(vO, -Math.cos(elev));
      vS.crossVectors(vD, vU); // right-handed (S, D, U)
      const roll = sp.roll * open;
      if (roll !== 0) {
        const cr = Math.cos(roll);
        const sr = Math.sin(roll);
        v1.copy(vU).multiplyScalar(cr).addScaledVector(vS, sr);
        vS.multiplyScalar(cr).addScaledVector(vU, -sr);
        vU.copy(v1);
      }

      const Lb = sp.length * scale;
      leafLen[l] = Lb;
      const tileH = Lb / TILE_LEN[sp.tile];
      const tileW = tileH * 0.5;
      const kappa = Lb > 1e-6 ? droop / Lb : 0;
      const cf = Math.cos(fold);
      const sf = Math.sin(fold);
      // colour: young leaves are yellow-green, they deepen as they mature
      const mat = smooth(0.35, 1, f);
      tmpC.copy(sp.maxOpen < 1 ? lBud : lYoung).lerp(lMatureA, mat);
      const mr = lerp(tmpC.r, lerp(lMatureA.r, lMatureB.r, sp.tint), mat * 0.6);
      const mg = lerp(tmpC.g, lerp(lMatureA.g, lMatureB.g, sp.tint), mat * 0.6);
      const mb = lerp(tmpC.b, lerp(lMatureA.b, lMatureB.b, sp.tint), mat * 0.6);

      let lp = l * LV * 3;
      for (let j = 0; j <= LEAF_NY; j++) {
        const bv = j / LEAF_NY;
        const along = (bv - TILE_PAD) * tileH;
        const un = Lb > 1e-6 ? clamp01(along / Lb) : 0;
        // midrib: a circular arc bending away from the upper surface
        const th = kappa * Math.max(0, along) * (0.75 + 0.5 * un);
        let cyl: number;
        let czl: number;
        if (Math.abs(th) < 1e-4 || along <= 0) {
          cyl = along;
          czl = 0;
        } else {
          const rad = Math.max(0, along) / th;
          cyl = Math.sin(th) * rad;
          czl = -(1 - Math.cos(th)) * rad;
        }
        // normal of the bent midrib in (D, U)
        const nY = Math.sin(th);
        const nZ = Math.cos(th);
        const tw = twist * un;
        const cT = Math.cos(tw);
        const sT2 = Math.sin(tw);
        const foldHere = 1 - 0.35 * un;
        for (let i = 0; i <= LEAF_NX; i++) {
          const au = i / LEAF_NX - 0.5;
          const ax = Math.abs(au) * 2;
          let x = au * tileW * lerp(1, cf, foldHere);
          let z = Math.abs(au) * tileW * sf * foldHere;
          z += Math.sin(along * 62 + sp.phase + (au > 0 ? 0.9 : 0)) * sp.wave * ax * ax * scale;
          z -= sp.cup * ax * ax * tileW * 0.5 * open;
          // twist about the midrib
          const xr = x * cT - z * sT2;
          const zr = x * sT2 + z * cT;
          x = xr;
          z = zr;
          const ly = cyl + nY * z;
          const lz = czl + nZ * z;
          const wy = v2.y + vS.y * x + vD.y * ly + vU.y * lz;
          leafPos[lp] = v2.x + vS.x * x + vD.x * ly + vU.x * lz;
          leafPos[lp + 1] = wy;
          leafPos[lp + 2] = v2.z + vS.z * x + vD.z * ly + vU.z * lz;
          leafCol[lp] = mr;
          leafCol[lp + 1] = mg;
          leafCol[lp + 2] = mb;
          lp += 3;
          // only the middle of the sheet is leaf: the corners of the quad are empty
          if (scale > 0 && ax < 0.55 && un > 0 && un <= 1 && wy > top) top = wy;
        }
      }
    }
    plant.openLeaves = opened;
    plant.topY = Math.max(top, plant.tip.y);

    stemPosAttr.needsUpdate = true;
    stemNorAttr.needsUpdate = true;
    stemColAttr.needsUpdate = true;
    stemUvAttr.needsUpdate = true;
    leafPosAttr.needsUpdate = true;
    leafColAttr.needsUpdate = true;
    leafGeo.computeVertexNormals();
  }

  return plant;
}
