/**
 * The soil the sapling stands on: a small heap of dark earth on a crumbling
 * apron, floating as an island. From the front, with the first leaves open, it
 * rhymes with the brand mark: a sprout on a lumpy pile.
 *
 * The surface is displaced on the CPU from the soil height map (so the living
 * look, the drawn look and the scattered crumbs all share one surface), and
 * its rim breaks up along the crumbs of that same map.
 */
import * as THREE from "three";
import { mulberry } from "./plant";
import { STAGE } from "./spec";

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Metres covered by one repeat of the soil textures. */
const TILE = 0.3;
const GRID = 0.0036;
const EXTENT = STAGE.moundRadius + 0.03;
const HEAP_R = STAGE.heapRadius;
const RIM = STAGE.moundRadius;

/** Outline of the island: a little off round, so it never reads as a disc. */
export const rimRadius = (theta: number) =>
  RIM * (1 + 0.07 * Math.sin(3 * theta + 0.6) + 0.05 * Math.sin(5 * theta + 2.1) + 0.03 * Math.sin(9 * theta + 4.0));

/** The same outline in GLSL: `float rim = moundRim( atan( p.y, p.x ) );` */
export const RIM_GLSL = /* glsl */ `
  float moundRim( float th ) {
    return ${RIM.toFixed(4)} * ( 1.0 + 0.07 * sin( 3.0 * th + 0.6 ) + 0.05 * sin( 5.0 * th + 2.1 ) + 0.03 * sin( 9.0 * th + 4.0 ) );
  }
`;

/** GLSL shared by every living material: the scan plane cuts it, and glows where it cuts. */
export const LIVING_PARS_VERTEX = /* glsl */ `
  varying vec3 vStageW;
`;
export const LIVING_VERTEX = /* glsl */ `
  {
    vec4 stageWp = vec4( transformed, 1.0 );
    #ifdef USE_INSTANCING
      stageWp = instanceMatrix * stageWp;
    #endif
    vStageW = ( modelMatrix * stageWp ).xyz;
  }
`;
export const LIVING_PARS_FRAGMENT = /* glsl */ `
  uniform float uPlaneY;
  uniform float uScanOn;
  uniform vec3 uScanHi;
  varying vec3 vStageW;
  // 1 above the scan plane (still living), 0 below it (already drawn), one pixel of blend between.
  float stageKeep() {
    float d = ( vStageW.y - uPlaneY ) / max( fwidth( vStageW.y ), 1e-6 );
    return clamp( d + 0.5, 0.0, 1.0 );
  }
`;
export const LIVING_CUT = /* glsl */ `
  diffuseColor.a *= stageKeep();
  if ( diffuseColor.a <= 0.0 ) discard;
`;
export const LIVING_GLOW = /* glsl */ `
  outgoingLight += uScanHi * ( uScanOn * 1.5 * ( 1.0 - smoothstep( 0.0, 0.0035, vStageW.y - uPlaneY ) ) );
`;

export interface LivingUniforms {
  uPlaneY: { value: number };
  uScanOn: { value: number };
  uScanHi: { value: THREE.Color };
}

/**
 * Living surfaces are cut-outs with alpha to coverage. They mark the samples
 * they cover in the stencil buffer; one sealing pass then sets alpha to 1 on
 * exactly those samples, so edges composite cleanly over any page colour.
 */
export function asLiving<T extends THREE.Material>(m: T, sealed = true): T {
  if (!sealed) {
    // No stencil buffer to seal with: plain cut-outs (hard edges, still clean alpha).
    if (m.alphaTest <= 0) m.alphaTest = 0.5;
    return m;
  }
  m.alphaToCoverage = true;
  m.stencilWrite = true;
  m.stencilRef = 1;
  m.stencilFunc = THREE.AlwaysStencilFunc;
  m.stencilZPass = THREE.ReplaceStencilOp;
  return m;
}

/** Adds the scan cut and its glow to a standard material's shader. */
export function livingPatch(shader: THREE.WebGLProgramParametersWithUniforms, living: LivingUniforms) {
  Object.assign(shader.uniforms, living);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\n" + LIVING_PARS_VERTEX)
    .replace("#include <project_vertex>", "#include <project_vertex>\n" + LIVING_VERTEX);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\n" + LIVING_PARS_FRAGMENT)
    .replace("#include <alphatest_fragment>", "#include <alphatest_fragment>\n" + LIVING_CUT)
    .replace("#include <opaque_fragment>", LIVING_GLOW + "\n#include <opaque_fragment>");
}

export interface Ground {
  mound: THREE.Mesh;
  clods: THREE.InstancedMesh;
  /** The mound's geometry. Besides position, normal and uv it carries the heap without its crumbs: `aSmooth` (height) and `aSmoothN` (normal). */
  geometry: THREE.BufferGeometry;
  /** Height of the soil surface at a point of the mound, in mound space. */
  heightAt(x: number, z: number): number;
  /** How light the soil is: 1 as scanned, lower for wet, dark earth. */
  setTone(gain: number): void;
  uniforms: {
    uSoilFocus: { value: number };
    uSoilBlur: { value: number };
    uStemAt: { value: THREE.Vector2 };
    uSoilTint: { value: THREE.Color };
    /** 0..1: how much the light falls away from the stem towards the edge of the island (a lamp, not a sky). */
    uPool: { value: number };
  };
  dispose(): void;
}

export function createGround(
  tex: { soilDiff: THREE.Texture; soilNor: THREE.Texture; soilDisp: THREE.Texture },
  living: LivingUniforms,
  sealed = true,
): Ground {
  /* ---------- the height map, read once on the CPU ---------- */
  const N = 192;
  const cv = document.createElement("canvas");
  cv.width = N;
  cv.height = N;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  let px: Uint8ClampedArray | null = null;
  if (cx) {
    cx.drawImage(tex.soilDisp.image as CanvasImageSource, 0, 0, N, N);
    try {
      px = cx.getImageData(0, 0, N, N).data;
    } catch {
      px = null; // a tainted canvas: fall back to a smooth heap
    }
  }
  let mean = 0.5;
  if (px) {
    let s = 0;
    for (let i = 0; i < N * N; i++) s += px[i * 4];
    mean = s / (N * N) / 255;
  }
  const texel = (ix: number, iy: number) => (px ? px[((((iy % N) + N) % N) * N + (((ix % N) + N) % N)) * 4] / 255 : mean);
  /** Bilinear sample at texture coordinates (u, v), wrapped. v runs up, as on the GPU. */
  const sampleH = (u: number, v: number) => {
    const fx = (u - Math.floor(u)) * N - 0.5;
    const fy = (1 - (v - Math.floor(v))) * N - 0.5;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    const a = texel(x0, y0);
    const b = texel(x0 + 1, y0);
    const c = texel(x0, y0 + 1);
    const d = texel(x0 + 1, y0 + 1);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
  const uvOf = (x: number, z: number, out: { u: number; v: number }) => {
    out.u = x / TILE + 0.5;
    out.v = -z / TILE + 0.5;
    return out;
  };
  const tmpUv = { u: 0, v: 0 };

  // A few large clumps on the flank of the heap: its outline is lumpy, like a real pile.
  const rr = mulberry(5150);
  const clumps: { x: number; z: number; r: number; h: number }[] = [];
  for (let i = 0; i < 11; i++) {
    const th = (i / 11) * Math.PI * 2 + rr() * 0.5;
    const rad = HEAP_R * (0.42 + rr() * 0.62);
    clumps.push({ x: Math.cos(th) * rad, z: Math.sin(th) * rad, r: 0.011 + rr() * 0.012, h: 0.0035 + rr() * 0.006 });
  }

  /** The heap without its crumbs: what the drawn look takes its contour lines from. */
  const smoothAt = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    const t = clamp01(r / HEAP_R);
    // A bell: rounded on top, easing out into the apron.
    const heap = -STAGE.moundHeight * (0.5 - 0.5 * Math.cos(Math.PI * Math.pow(t, 0.9)));
    // The apron falls away gently, and drops at the very edge so the rim is thin.
    const apron = -0.006 * smooth(HEAP_R * 0.7, RIM, r) - 0.008 * smooth(RIM * 0.86, EXTENT, r);
    let lump = 0;
    for (const c of clumps) {
      const dx = x - c.x;
      const dz = z - c.z;
      const q = (dx * dx + dz * dz) / (c.r * c.r);
      if (q < 6) lump += c.h * Math.exp(-q);
    }
    uvOf(x, z, tmpUv);
    const swell = (sampleH(tmpUv.u * 0.27 + 0.13, tmpUv.v * 0.27 - 0.21) - mean) * 0.01 * smooth(0.015, 0.07, r);
    const collar = 0.0012 * (1 - smooth(0, 0.014, r));
    return heap + apron + lump * smooth(0.012, 0.03, r) + swell + collar;
  };
  const heightAt = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    uvOf(x, z, tmpUv);
    const crumb = (sampleH(tmpUv.u, tmpUv.v) - mean) * 0.011 * smooth(0.004, 0.035, r);
    return smoothAt(x, z) + crumb;
  };

  /* ---------- the surface: a regular grid cut to a disc ---------- */
  const n = Math.ceil(EXTENT / GRID);
  const side = 2 * n + 1;
  const index = new Int32Array(side * side).fill(-1);
  const pos: number[] = [];
  const uv: number[] = [];
  const soft: number[] = [];
  const softN: number[] = [];
  let count = 0;
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const x = (i - n) * GRID;
      const z = (j - n) * GRID;
      if (Math.hypot(x, z) > EXTENT + GRID) continue;
      index[j * side + i] = count++;
      pos.push(x, heightAt(x, z), z);
      soft.push(smoothAt(x, z));
      {
        // normal of the heap without its crumbs, for the drawn silhouette
        const gx = (smoothAt(x + GRID, z) - smoothAt(x - GRID, z)) / (2 * GRID);
        const gz = (smoothAt(x, z + GRID) - smoothAt(x, z - GRID)) / (2 * GRID);
        const len = Math.hypot(gx, 1, gz);
        softN.push(-gx / len, 1 / len, -gz / len);
      }
      uvOf(x, z, tmpUv);
      uv.push(tmpUv.u, tmpUv.v);
    }
  }
  const tri: number[] = [];
  for (let j = 0; j < side - 1; j++) {
    for (let i = 0; i < side - 1; i++) {
      const a = index[j * side + i];
      const b = index[j * side + i + 1];
      const c = index[(j + 1) * side + i];
      const d = index[(j + 1) * side + i + 1];
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      tri.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("aSmooth", new THREE.Float32BufferAttribute(soft, 1));
  geometry.setAttribute("aSmoothN", new THREE.Float32BufferAttribute(softN, 3));
  geometry.setIndex(tri);
  geometry.computeVertexNormals();
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.02, 0), EXTENT + 0.03);

  /* ---------- soil material ---------- */
  const uniforms = {
    uSoilDisp: { value: tex.soilDisp },
    uSoilFocus: { value: 0.9 },
    uSoilBlur: { value: 0.0 },
    uStemAt: { value: new THREE.Vector2(0, 0) },
    uSoilTint: { value: new THREE.Color(0.62, 0.56, 0.55) },
    uPool: { value: 0 },
  };
  const soil = asLiving(
    new THREE.MeshStandardMaterial({
      map: tex.soilDiff,
      normalMap: tex.soilNor,
      normalScale: new THREE.Vector2(1.6, 1.6),
      roughness: 0.94,
      metalness: 0,
      side: THREE.DoubleSide,
      envMapIntensity: 0.9,
    }),
    sealed,
  );
  soil.onBeforeCompile = (shader) => {
    livingPatch(shader, living);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vMoundP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvMoundP = position.xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\n" +
          RIM_GLSL +
          /* glsl */ `
        uniform sampler2D uSoilDisp;
        uniform float uSoilFocus;
        uniform float uSoilBlur;
        uniform vec2 uStemAt;
        uniform vec3 uSoilTint;
        uniform float uPool;
        varying vec2 vMoundP;
        float gSoft;
        float gHeight;
        vec2 gUvB;
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        // A long lens: the soil goes soft away from the plane of focus.
        gSoft = clamp( abs( 1.0 / uSoilFocus - 1.0 / max( vViewPosition.z, 0.02 ) ) * uSoilBlur, 0.0, 4.0 );
        // Two scales of the same scan: crumbs, and the grain between them.
        gUvB = mat2( 0.82, 0.57, -0.57, 0.82 ) * vMapUv * 3.1 + vec2( 0.37, 0.61 );
        vec3 soilA = texture2D( map, vMapUv, gSoft ).rgb;
        vec3 soilB = texture2D( map, gUvB, gSoft ).rgb;
        float hA = texture2D( uSoilDisp, vMapUv, gSoft ).r;
        float hB = texture2D( uSoilDisp, gUvB, gSoft ).r;
        gHeight = mix( hA, hB, 0.4 );
        // Fine grain for the colour, the large scan for its drift from patch to patch.
        vec3 soilC = soilB * ( 0.55 + 0.9 * dot( soilA, vec3( 2.2, 3.4, 1.4 ) ) );
        // Dark in the gaps between crumbs, a little dry on their tops.
        soilC *= mix( 0.22, 1.12, smoothstep( 0.3, 0.8, gHeight ) );
        soilC *= uSoilTint;
        {
          float r = length( vMoundP );
          // Soil pressed against the stem sits in its shade.
          soilC *= mix( 0.4, 1.0, smoothstep( 0.0025, 0.02, length( vMoundP - uStemAt ) ) );
          // The island ends where the crumbs end: high crumbs reach further out.
          float rim = moundRim( atan( vMoundP.y, vMoundP.x ) );
          float m = ( rim - r ) / 0.024 + ( hA - 0.56 ) * 2.3 + ( hB - 0.5 ) * 0.9;
          diffuseColor.a *= clamp( m / max( fwidth( m ), 1e-5 ) + 0.5, 0.0, 1.0 );
          // Thin soil at the edge is darker.
          soilC *= mix( 0.55, 1.0, smoothstep( 0.0, 0.6, m ) );
          // Lamp light pools around the stem and falls away towards the edge.
          soilC *= mix( 1.0, mix( 0.26, 1.0, exp( -r * r / 0.0066 ) ), uPool );
        }
        diffuseColor.rgb *= soilC;
        `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `
        vec3 mapN = texture2D( normalMap, vNormalMapUv, gSoft ).xyz * 2.0 - 1.0;
        vec3 mapB = texture2D( normalMap, gUvB, gSoft ).xyz * 2.0 - 1.0;
        mapN.xy = mapN.xy * normalScale * 0.7 + mat2( 0.82, -0.57, 0.57, 0.82 ) * mapB.xy * normalScale;
        normal = normalize( tbn * normalize( mapN ) );
        `,
      );
  };
  soil.customProgramCacheKey = () => "tpg-soil-3";
  const mound = new THREE.Mesh(geometry, soil);
  mound.receiveShadow = true;
  mound.castShadow = false;
  mound.frustumCulled = false;

  /* ---------- crumbs: real lumps with real silhouettes and shadows ---------- */
  const r = mulberry(4417);
  const clodGeo = new THREE.IcosahedronGeometry(1, 2);
  {
    // Knock the sphere out of round. Normals follow the lumps, shared across faces, so it shades as one soft clod.
    const p = clodGeo.getAttribute("position") as THREE.BufferAttribute;
    const nrm = clodGeo.getAttribute("normal") as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    const g = new THREE.Vector3();
    const lumpy = (q: THREE.Vector3) =>
      1 +
      0.2 * Math.sin(q.x * 3.1 + q.y * 1.7 + 0.4) +
      0.17 * Math.sin(q.y * 4.3 - q.z * 2.9 + 1.9) +
      0.13 * Math.sin(q.z * 5.2 + q.x * 3.7 + 3.1) +
      0.07 * Math.sin(q.x * 9.1 - q.y * 7.3 + q.z * 8.2);
    const e = 0.02;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const k = lumpy(v);
      // gradient of the radius over the sphere, by small steps
      g.set(
        lumpy(v.clone().add(new THREE.Vector3(e, 0, 0)).normalize()) - k,
        lumpy(v.clone().add(new THREE.Vector3(0, e, 0)).normalize()) - k,
        lumpy(v.clone().add(new THREE.Vector3(0, 0, e)).normalize()) - k,
      ).divideScalar(e);
      g.addScaledVector(v, -g.dot(v));
      const nx = v.x * k - g.x;
      const ny = (v.y * k - g.y) / 0.78;
      const nz = v.z * k - g.z;
      const len = Math.hypot(nx, ny, nz) || 1;
      nrm.setXYZ(i, nx / len, ny / len, nz / len);
      p.setXYZ(i, v.x * k, v.y * k * 0.78, v.z * k);
    }
    p.needsUpdate = true;
    nrm.needsUpdate = true;
  }
  const clodMat = asLiving(
    new THREE.MeshStandardMaterial({
      map: tex.soilDiff,
      normalMap: tex.soilNor,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughness: 0.95,
      metalness: 0,
      envMapIntensity: 0.9,
    }),
    sealed,
  );
  clodMat.onBeforeCompile = (shader) => {
    livingPatch(shader, living);
    shader.uniforms.uPool = uniforms.uPool;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vClodP;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n#ifdef USE_INSTANCING\nvClodP = ( instanceMatrix * vec4( transformed, 1.0 ) ).xz;\n#else\nvClodP = transformed.xz;\n#endif",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uPool;\nvarying vec2 vClodP;")
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.rgb *= mix( 1.0, mix( 0.26, 1.0, exp( -dot( vClodP, vClodP ) / 0.0066 ) ), uPool );",
      );
  };
  clodMat.customProgramCacheKey = () => "tpg-clod-3";
  const CLODS = 130;
  const clods = new THREE.InstancedMesh(clodGeo, clodMat, CLODS);
  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const s3 = new THREE.Vector3();
  const p3 = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < CLODS; i++) {
    const theta = r() * Math.PI * 2;
    const rim = rimRadius(theta);
    // Most crumbs gather where the island breaks up; some have rolled down the heap.
    const u = r();
    const rad = u < 0.62 ? rim * (0.74 + r() * 0.3) : 0.024 + r() * (rim * 0.74 - 0.024);
    const x = Math.cos(theta) * rad;
    const z = Math.sin(theta) * rad;
    const big = r();
    const size = 0.0014 + 0.0046 * big * big * big + (rad > rim ? -0.0004 : 0);
    eul.set(r() * 6.28, r() * 6.28, r() * 6.28);
    q4.setFromEuler(eul);
    s3.set(size * (0.8 + r() * 0.5), size * (0.7 + r() * 0.4), size * (0.8 + r() * 0.5));
    p3.set(x, heightAt(x, z) + size * 0.3, z);
    m4.compose(p3, q4, s3);
    clods.setMatrixAt(i, m4);
    const shade = 0.42 + r() * 0.4;
    col.setRGB(0.8 * shade, 0.72 * shade, 0.68 * shade);
    clods.setColorAt(i, col);
  }
  clods.instanceMatrix.needsUpdate = true;
  if (clods.instanceColor) clods.instanceColor.needsUpdate = true;
  clods.castShadow = true;
  clods.receiveShadow = true;
  clods.frustumCulled = false;

  return {
    mound,
    clods,
    geometry,
    heightAt,
    setTone(gain) {
      soil.color.setScalar(gain);
      clodMat.color.setScalar(gain);
    },
    uniforms,
    dispose() {
      geometry.dispose();
      soil.dispose();
      clodGeo.dispose();
      clodMat.dispose();
      clods.dispose();
    },
  };
}
