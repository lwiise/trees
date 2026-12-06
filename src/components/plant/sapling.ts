/**
 * A sapling that grows from cracked earth.
 *
 * Built procedurally so that growth is real growth, not a scale-up: the stem
 * elongates from its tip, each leaf is born folded at the apex and opens as
 * the internode beneath it stretches. Surfaces use photo-scanned CC0 textures
 * (ambientCG leaves, Poly Haven earth and soil) under an HDRI sky.
 *
 * One number drives everything: growth 0..1.
 */
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

export interface SaplingOptions {
  canvas: HTMLCanvasElement;
  /** Folder that holds the textures. */
  assets?: string;
  maxDpr?: number;
  /** Called once if the device cannot hold a smooth frame rate. */
  onSlow?: () => void;
  /** Page colour behind the scene. The canvas is opaque and clears to it. */
  background?: string;
  /** Tuning hooks, used by the lab page. */
  toneMapping?: "aces" | "agx" | "neutral";
  exposure?: number;
}

export interface Sapling {
  setGrowth(g: number): void;
  getGrowth(): number;
  /** Start or stop the render loop (stopped while off screen). */
  setActive(on: boolean): void;
  /** Pointer position in -1..1, for a very small camera drift. */
  setPointer(x: number, y: number): void;
  /** Wind strength 0..1. */
  setWind(w: number): void;
  /** Render one frame at an explicit time. Used for the pre-rendered fallback. */
  renderAt(time: number): void;
  resize(): void;
  dispose(): void;
}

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

function mulberry(seed: number) {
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

const GROUND_Y0 = -0.016; // the stem starts just under the surface
const HYPO = 0.046; // seed-leaf stalk
const INTER = [0.024, 0.027, 0.029, 0.029, 0.027, 0.025, 0.022, 0.018, 0.014];
const NODES = INTER.length + 1;
const BIRTH0 = 0.1;
const BIRTH_STEP = 0.0775;
const SPAN = 0.28;
const nodeBirth = (k: number) => (k === 0 ? 0 : BIRTH0 + (k - 1) * BIRTH_STEP);

// Atlas tiles: fraction of the tile height the blade occupies, and base padding.
const TILE_LEN = [0.769, 0.674, 0.675, 0.728];
const TILE_PAD = 26 / 1024;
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
/* Scene                                                                */
/* ------------------------------------------------------------------ */

const STEM_SAMPLES = 72;
const STEM_RADIAL = 10;
const LEAF_NX = 8;
const LEAF_NY = 14;
const PET_RINGS = 4;
const PET_RADIAL = 6;

export async function createSapling(opts: SaplingOptions): Promise<Sapling> {
  const { canvas } = opts;
  const assets = opts.assets ?? "/3d/";
  const maxDpr = opts.maxDpr ?? 2;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  });
  renderer.setClearColor(new THREE.Color(opts.background ?? "#f6f0e4"), 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping =
    opts.toneMapping === "agx"
      ? THREE.AgXToneMapping
      : opts.toneMapping === "neutral"
        ? THREE.NeutralToneMapping
        : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(27, 1, 0.05, 20);
  const camHome = new THREE.Vector3(0.05, 0.235, 0.86);
  const camTarget = new THREE.Vector3(0.008, 0.15, 0);
  camera.position.copy(camHome);
  camera.lookAt(camTarget);

  /* ---------- textures ---------- */
  const tl = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const load = async (file: string, srgb: boolean, repeat: boolean) => {
    const t = await tl.loadAsync(assets + file);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = maxAniso;
    }
    return t;
  };
  const [leafColor, leafNormal, earthDiff, earthNor, earthDisp, soilDiff, soilNor, soilDisp, sky] = await Promise.all([
    load("leaf_color.webp", true, false),
    load("leaf_normal.webp", false, false),
    load("earth_diff.webp", true, true),
    load("earth_nor.webp", false, true),
    load("earth_disp.webp", false, true),
    load("soil_diff.webp", true, true),
    load("soil_nor.webp", false, true),
    load("soil_disp.webp", false, true),
    new HDRLoader().loadAsync(assets + "sky_512.hdr"),
  ]);
  leafColor.anisotropy = 4;
  leafNormal.anisotropy = 4;

  /* ---------- light ---------- */
  sky.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(sky);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;
  scene.environmentRotation.set(0, 2.5, 0);
  sky.dispose();
  pmrem.dispose();

  // Low, warm sun from behind the plant: leaves glow, shadows fall forward.
  const sun = new THREE.DirectionalLight(0xffe2bf, 4.6);
  sun.target.position.set(0.08, 0.06, 0.06);
  sun.position.set(-0.95, 1.1, -0.7).multiplyScalar(1.5).add(sun.target.position);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -0.36;
  sc.right = 0.36;
  sc.top = 0.36;
  sc.bottom = -0.36;
  sc.near = 0.4;
  sc.far = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.0011;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // A touch of sky fill from the front so the camera side never goes dead.
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.35);
  fill.position.set(0.9, 0.9, 1.4);
  scene.add(fill);

  /* ---------- ground ---------- */
  const EARTH_TILE = 0.72; // metres covered by one repeat
  const groundUniforms = {
    uEarthDisp: { value: earthDisp },
    uSoilDiff: { value: soilDiff },
    uSoilNor: { value: soilNor },
    uSoilDisp: { value: soilDisp },
    uSoilRep: { value: 1 / 0.46 },
    uLife: { value: 0 },
    uCenter: { value: new THREE.Vector2(0, 0) },
    uFade: { value: new THREE.Vector2(0.08, 0.4) },
    uEarthH: { value: 0.02 },
    uSoilH: { value: 0.016 },
    uMound: { value: 0 },
    uFocus: { value: 0.9 },
    uBlur: { value: 6.0 },
  };
  const ground = (() => {
    // A wide strip of land: it runs off both sides of the frame and
    // dissolves into the page behind the plant.
    const X0 = -0.8;
    const X1 = 1.4;
    const Z0 = -0.5;
    const Z1 = 0.46;
    const STEP = 0.0046;
    const nx = Math.round((X1 - X0) / STEP) + 1;
    const nz = Math.round((Z1 - Z0) / STEP) + 1;
    const pos = new Float32Array(nx * nz * 3);
    const nor = new Float32Array(nx * nz * 3);
    const uv = new Float32Array(nx * nz * 2);
    let p = 0;
    let q = 0;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const x = X0 + ((X1 - X0) * i) / (nx - 1);
        const z = Z0 + ((Z1 - Z0) * j) / (nz - 1);
        pos[p] = x;
        pos[p + 1] = 0;
        pos[p + 2] = z;
        nor[p] = 0;
        nor[p + 1] = 1;
        nor[p + 2] = 0;
        p += 3;
        uv[q++] = x / EARTH_TILE + 0.37;
        uv[q++] = -z / EARTH_TILE + 0.21;
      }
    }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
    let t = 0;
    for (let j = 0; j < nz - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i;
        const b = a + 1;
        const c = a + nx;
        const dd = c + 1;
        idx[t++] = a;
        idx[t++] = c;
        idx[t++] = b;
        idx[t++] = b;
        idx[t++] = c;
        idx[t++] = dd;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.4, 0, 0), 2.2);

    const m = new THREE.MeshStandardMaterial({
      map: earthDiff,
      normalMap: earthNor,
      displacementMap: earthDisp,
      displacementScale: 0,
      roughness: 0.96,
      metalness: 0,
      transparent: true,
    });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, groundUniforms);
      const common = /* glsl */ `
        uniform sampler2D uEarthDisp;
        uniform sampler2D uSoilDisp;
        uniform float uSoilRep;
        uniform float uLife;
        uniform vec2 uCenter;
        uniform float uEarthH;
        uniform float uSoilH;
        uniform float uMound;
        varying vec2 vGround;
        // 1 inside the living soil, 0 on dead earth. The border follows the cracks.
        float lifeMask( float dist, float dEarth, float dSoil ) {
          float edge = dist + ( dEarth - 0.6 ) * 0.07 + ( dSoil - 0.5 ) * 0.05;
          return 1.0 - smoothstep( uLife * 0.78, uLife * 1.04 + 0.004, edge );
        }
      `;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\n" + common)
        .replace(
          "#include <displacementmap_vertex>",
          /* glsl */ `
          vGround = position.xz;
          {
            float dEarth = textureLod( uEarthDisp, uv, 1.0 ).x;
            float dSoil = textureLod( uSoilDisp, position.xz * uSoilRep, 2.5 ).x;
            float dist = length( position.xz - uCenter );
            float m = lifeMask( dist, dEarth, dSoil );
            float mound = uMound * exp( - dist * dist / 0.0026 );
            float hEarth = ( dEarth - 0.72 ) * uEarthH;
            float hSoil = ( dSoil - 0.5 ) * uSoilH + mound - 0.002;
            transformed.y += mix( hEarth, hSoil, m );
          }
          `,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\n" +
            common +
            /* glsl */ `
          uniform sampler2D uSoilDiff;
          uniform sampler2D uSoilNor;
          uniform vec2 uFade;
          uniform float uFocus;
          uniform float uBlur;
          float gMask;
          float gSoft;
          `,
        )
        .replace(
          "#include <map_fragment>",
          /* glsl */ `
          // A long lens: only the plant's own ground is sharp.
          gSoft = clamp( abs( 1.0 / uFocus - 1.0 / max( vViewPosition.z, 0.05 ) ) * uBlur - 0.5, 0.0, 5.0 );
          diffuseColor *= texture2D( map, vMapUv, gSoft );
          {
            float dEarth = texture2D( uEarthDisp, vMapUv ).x;
            vec2 sUv = vGround * uSoilRep;
            float dSoil = texture2D( uSoilDisp, sUv ).x;
            float dist = length( vGround - uCenter );
            gMask = lifeMask( dist, dEarth, dSoil );
            vec3 soil = texture2D( uSoilDiff, sUv, gSoft ).rgb;
            // Damp, dark and rich close to the stem, drying toward the rim.
            float wet = 1.0 - smoothstep( 0.0, uLife + 0.001, dist );
            soil *= mix( vec3( 0.9, 0.84, 0.78 ), vec3( 0.6, 0.53, 0.46 ), wet );
            vec3 earth = diffuseColor.rgb * vec3( 1.02, 0.99, 0.95 );
            // A darker, damp halo just outside the soil.
            float halo = ( 1.0 - smoothstep( uLife * 0.9, uLife * 1.5 + 0.02, dist ) ) * step( 0.001, uLife );
            earth *= mix( 1.0, 0.72, halo );
            diffuseColor.rgb = mix( earth, soil, gMask );

            // The patch of earth dissolves into the page: cracks let go first.
            float r = - vGround.y + abs( vGround.x - 0.2 ) * 0.045;
            float fade = 1.0 - smoothstep( uFade.x, uFade.y, r );
            float cut = fade + ( dEarth - 0.62 ) * 0.42 * ( 1.0 - fade );
            diffuseColor.a *= smoothstep( 0.08, 0.46, cut ) * smoothstep( 0.0, 0.2, fade );
          }
          `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          /* glsl */ `
          #include <roughnessmap_fragment>
          roughnessFactor = mix( 0.97, 0.8, gMask );
          `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          /* glsl */ `
          vec3 mapN = texture2D( normalMap, vNormalMapUv, gSoft ).xyz * 2.0 - 1.0;
          vec3 mapS = texture2D( uSoilNor, vGround * uSoilRep, gSoft ).xyz * 2.0 - 1.0;
          mapN.xy *= 1.25;
          mapS.xy *= 1.5;
          mapN = normalize( mix( mapN, mapS, gMask ) );
          normal = normalize( tbn * mapN );
          `,
        );
    };
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  })();

  /* ---------- plant ---------- */
  const { leaves, dirs } = buildSpecs();

  // Stem (plus leaf stalks) in one dynamic mesh.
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
  stemGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 0.6);

  // Fine bark streaks and lenticels, drawn once.
  const barkTex = (() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 512;
    const x = c.getContext("2d")!;
    x.fillStyle = "#f2f2f2";
    x.fillRect(0, 0, 128, 512);
    const r = mulberry(77);
    for (let i = 0; i < 900; i++) {
      const px = r() * 128;
      const py = r() * 512;
      const len = 14 + r() * 70;
      const v = Math.floor(150 + r() * 100);
      x.strokeStyle = `rgba(${v},${v},${v},${0.1 + r() * 0.22})`;
      x.lineWidth = 0.6 + r() * 1.6;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + (r() - 0.5) * 3, py + len);
      x.stroke();
    }
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(235,235,225,${0.25 + r() * 0.35})`;
      x.beginPath();
      x.ellipse(r() * 128, r() * 512, 2.2 + r() * 2, 1 + r(), 0, 0, TAU);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  })();

  const stemMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: barkTex,
    bumpMap: barkTex,
    bumpScale: 0.6,
    roughness: 0.58,
    metalness: 0,
  });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.castShadow = true;
  stem.receiveShadow = true;
  stem.frustumCulled = false;
  scene.add(stem);

  // Leaves: one mesh, rebuilt each frame on the CPU (about two thousand vertices).
  const LV = (LEAF_NX + 1) * (LEAF_NY + 1);
  const leafPos = new Float32Array(leaves.length * LV * 3);
  const leafCol = new Float32Array(leaves.length * LV * 3);
  const leafUv = new Float32Array(leaves.length * LV * 2);
  const leafIdx: number[] = [];
  for (let l = 0; l < leaves.length; l++) {
    const o = l * LV;
    const tile = leaves[l].tile;
    for (let j = 0; j <= LEAF_NY; j++) {
      for (let i = 0; i <= LEAF_NX; i++) {
        const k = (o + j * (LEAF_NX + 1) + i) * 2;
        leafUv[k] = (tile + i / LEAF_NX) / TILES;
        leafUv[k + 1] = j / LEAF_NY;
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
  leafGeo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(leaves.length * LV * 3), 3).setUsage(THREE.DynamicDrawUsage));
  leafGeo.setAttribute("color", leafColAttr);
  leafGeo.setAttribute("uv", new THREE.BufferAttribute(leafUv, 2));
  leafGeo.setIndex(leafIdx);
  leafGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 0.6);

  const leafMat = new THREE.MeshStandardMaterial({
    map: leafColor,
    normalMap: leafNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    alphaTest: 0.5,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.52,
    metalness: 0,
    envMapIntensity: 0.8,
  });
  const leafUniforms = {
    uTrans: { value: 0.85 },
    uTransTint: { value: new THREE.Color(0.78, 1.0, 0.24) },
  };
  leafMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, leafUniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <lights_physical_pars_fragment>",
        /* glsl */ `
        #include <lights_physical_pars_fragment>
        uniform float uTrans;
        uniform vec3 uTransTint;
        // Light passing through the blade from behind: the glow of a backlit leaf.
        void RE_Direct_Leaf( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
          RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
          float through = saturate( dot( - geometryNormal, directLight.direction ) * 0.9 + 0.1 );
          // Transmitted light is brighter and more yellow than the reflected green.
          reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( sqrt( material.diffuseColor ) ) * uTransTint * through * uTrans;
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Leaf
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        #include <map_fragment>
        // Scans are flatly lit: restore depth between veins and blade.
        diffuseColor.rgb = pow( diffuseColor.rgb, vec3( 1.28 ) );
        // The underside of a leaf is paler and a little greyer.
        if ( ! gl_FrontFacing ) diffuseColor.rgb = diffuseColor.rgb * vec3( 1.16, 1.14, 1.32 ) + vec3( 0.008, 0.012, 0.008 );
        `,
      )
      .replace(
        "#include <lights_fragment_end>",
        /* glsl */ `
        #include <lights_fragment_end>
        #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
          // Sky light coming through the blade from the far side.
          reflectedLight.indirectDiffuse += getIBLIrradiance( - geometryNormal ) * BRDF_Lambert( sqrt( material.diffuseColor ) ) * uTransTint * uTrans * 0.8;
        #endif
        `,
      );
  };
  const leafMesh = new THREE.Mesh(leafGeo, leafMat);
  leafMesh.castShadow = true;
  leafMesh.receiveShadow = true;
  leafMesh.frustumCulled = false;
  scene.add(leafMesh);

  /* ---------- growth solver ---------- */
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

  let growth = 0;
  let wind = 1;

  function solve(g: number, time: number) {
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

    /* stem tube */
    const rBase = lerp(0.001, 0.0027, smooth(0, 1, g));
    const rTip = 0.0007;
    const wood = smooth(0.3, 1, g);
    let p = 0;
    let q = 0;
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
    }

    /* leaves */
    for (let l = 0; l < leaves.length; l++) {
      const sp = leaves[l];
      const f = smoother(sp.birth, sp.birth + sp.span, g);
      const open = smoother(sp.birth + sp.span * 0.22, sp.birth + sp.span, g) * sp.maxOpen;
      const scale = f <= 0 ? 0 : 0.05 + 0.95 * f;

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
          leafPos[lp] = v2.x + vS.x * x + vD.x * ly + vU.x * lz;
          leafPos[lp + 1] = v2.y + vS.y * x + vD.y * ly + vU.y * lz;
          leafPos[lp + 2] = v2.z + vS.z * x + vD.z * ly + vU.z * lz;
          leafCol[lp] = mr;
          leafCol[lp + 1] = mg;
          leafCol[lp + 2] = mb;
          lp += 3;
        }
      }
    }

    stemPosAttr.needsUpdate = true;
    stemNorAttr.needsUpdate = true;
    stemColAttr.needsUpdate = true;
    stemUvAttr.needsUpdate = true;
    leafPosAttr.needsUpdate = true;
    leafColAttr.needsUpdate = true;
    leafGeo.computeVertexNormals();

    /* the land comes alive around the stem */
    const life = smooth(0.0, 0.16, g) * 0.035 + smooth(0.1, 1, g) * 0.085;
    groundUniforms.uLife.value = g <= 0 ? 0 : life;
    groundUniforms.uMound.value = 0.01 * smooth(0.02, 0.3, g);
  }

  /* ---------- frame loop ---------- */
  let active = false;
  let raf = 0;
  let disposed = false;
  let pointerX = 0;
  let pointerY = 0;
  let camX = 0;
  let camY = 0;
  let slowChecked = false;
  let dprScale = 1;
  let baseAvg = 0;
  let frames = 0;
  let frameAcc = 0;
  let last = 0;
  const t0 = performance.now();

  function draw(time: number) {
    solve(growth, time);
    camX += (pointerX - camX) * 0.04;
    camY += (pointerY - camY) * 0.04;
    camera.position.set(camHome.x + camX * 0.035, camHome.y - camY * 0.02, camHome.z);
    camera.lookAt(camTarget);
    renderer.render(scene, camera);
  }

  function loop(now: number) {
    if (!active || disposed) return;
    raf = requestAnimationFrame(loop);
    const dt = last ? now - last : 16;
    last = now;
    draw((now - t0) / 1000);
    if (!slowChecked) {
      frames++;
      if (frames > 12) frameAcc += dt; // skip warm-up frames
      if (frames === 72) {
        const avg = frameAcc / 60;
        frames = 0;
        frameAcc = 0;
        if (dprScale === 1) {
          if (avg > 21) {
            // Not holding a smooth rate: try fewer pixels and measure again.
            baseAvg = avg;
            dprScale = 0.7;
            resize();
          } else slowChecked = true;
        } else {
          slowChecked = true;
          const helped = avg < baseAvg * 0.85;
          if (avg > 42) opts.onSlow?.();
          else if (!helped) {
            // The pixels were not the bottleneck (a capped refresh rate, say).
            dprScale = 1;
            resize();
          }
        }
      }
    }
  }

  // A hidden tab stops the loop; do not count the gap as a slow frame.
  const onVisibility = () => {
    last = 0;
    frames = 0;
    frameAcc = 0;
  };
  document.addEventListener("visibilitychange", onVisibility);

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const dpr = Math.max(0.75, Math.min(window.devicePixelRatio || 1, maxDpr) * dprScale);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole plant in frame on narrow screens.
    camera.fov = camera.aspect < 0.72 ? 27 + (0.72 - camera.aspect) * 26 : 27;
    // On wide stages the plant sits left of centre (lens shift, no distortion).
    const shift = smooth(1.05, 1.6, camera.aspect) * 0.205;
    camera.filmOffset = shift * camera.getFilmWidth();
    camera.updateProjectionMatrix();
    if (!active && !disposed) draw((performance.now() - t0) / 1000);
  }
  resize();
  // Compile and upload everything before the first visible frame.
  solve(0, 0);
  renderer.compile(scene, camera);
  draw(0);

  return {
    setGrowth(g) {
      growth = clamp01(g);
      if (!active && !disposed) draw((performance.now() - t0) / 1000);
    },
    getGrowth: () => growth,
    setActive(on) {
      if (on === active || disposed) return;
      active = on;
      if (on) {
        last = 0;
        raf = requestAnimationFrame(loop);
      } else cancelAnimationFrame(raf);
    },
    setPointer(x, y) {
      pointerX = x;
      pointerY = y;
    },
    setWind(w) {
      wind = w;
    },
    renderAt(time) {
      camX = pointerX;
      camY = pointerY;
      draw(time);
    },
    resize,
    dispose() {
      disposed = true;
      active = false;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat) mat.dispose();
      });
      [leafColor, leafNormal, earthDiff, earthNor, earthDisp, soilDiff, soilNor, soilDisp, barkTex].forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
    },
  };
}
