/**
 * The sapling stage.
 *
 * One real sapling on a mound of earth, drawn on a transparent canvas so the
 * page behind it stays the page. Everything the page can direct is one plain
 * object of numbers (`stage.state`): growth, light, camera, and the scan that
 * turns the living plant into a drawing of itself with its roots and its record.
 *
 * How it is put together:
 *  - `plant.ts`    the sapling and its growth solver (forked from the first page)
 *  - `ground.ts`   the soil mound, and the cut every living surface shares
 *  - `drawing.ts`  the drawn look: contours, outlines, roots, record layers
 *  - this file     renderer, light, camera rig, loop, and what the page is told
 *
 * Compositing: living surfaces are alpha-to-coverage cut-outs that mark the
 * samples they cover in the stencil buffer; one sealing pass sets alpha to 1 on
 * exactly those samples. The canvas therefore holds true premultiplied
 * coverage and sits cleanly on any page colour, dark or light.
 */
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import {
  createDust,
  createInkUniforms,
  createLayers,
  createRoots,
  createScanDisc,
  createGlow,
  createSeal,
  displayColor,
  LAYER_CORNER,
  leafInk,
  moundInk,
  stemInk,
} from "./drawing";
import { asLiving, createGround, livingPatch, type LivingUniforms } from "./ground";
import { createPlant, GROUND_Y0, mulberry } from "./plant";
import { DEFAULT_STATE, STAGE, STATE_KEYS, scanHeight } from "./spec";
import type { Anchor, AnchorName, FrameInfo, Stage, StageOptions, StageState, StageStats } from "./types";

export type { Anchor, AnchorName, FrameInfo, Stage, StageOptions, StageState, StageStats } from "./types";

const TAU = Math.PI * 2;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const num = (v: number, fallback: number) => (Number.isFinite(v) ? v : fallback);

/**
 * How the plant is turned at `spin` 0: chosen so that from the front its first
 * leaves open to both sides under the top pair, like the brand mark.
 */
const POSE = 2.85;

/** Six files, then the compile and the first frame. */
const TOTAL = 7;

/**
 * The two moods, as seen from the camera: x to its right, y up, z toward it.
 * The rig turns with the camera's azimuth, so every framing is lit the same way.
 */
const MOOD = {
  night: {
    // A low, warm lamp behind the plant: leaves glow, the soil stays dark, shadows fall forward.
    key: new THREE.Vector3(-0.78, 0.5, -0.9),
    keyColor: new THREE.Color(0xffcf98),
    keyPower: 7.6,
    rim: new THREE.Vector3(0.95, 0.5, -0.6),
    rimColor: new THREE.Color(0xbfe9de),
    rimPower: 1.2,
    fillColor: new THREE.Color(0xcfe3ff),
    fillPower: 0.1,
    env: 0.09,
    exposure: 1.0,
    shadow: 0.95,
  },
  day: {
    // High, soft sun from the left and a little behind: bright, open, still translucent.
    key: new THREE.Vector3(-0.8, 1.2, -0.32),
    keyColor: new THREE.Color(0xfff0da),
    keyPower: 5.4,
    rim: new THREE.Vector3(0.9, 0.7, -0.8),
    rimColor: new THREE.Color(0xfff6e6),
    rimPower: 0.8,
    fillColor: new THREE.Color(0xdfe8ff),
    fillPower: 0.26,
    env: 0.36,
    exposure: 1.0,
    shadow: 0.6,
  },
};

/** Fine bark streaks and lenticels, drawn once. */
function makeBark() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 512;
  const x = c.getContext("2d");
  if (x) {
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
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export async function createStage(opts: StageOptions): Promise<Stage> {
  const { canvas } = opts;
  const assets = opts.assets ?? "/3d/";
  const maxDpr = opts.maxDpr ?? 2;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    premultipliedAlpha: true,
    stencil: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Without a stencil buffer the sealing pass cannot work: fall back to plain cut-outs.
  const sealed = renderer.getContext().getContextAttributes()?.stencil === true;

  let disposed = false;
  let lost = false;
  let raf = 0;
  const onLost = (e: Event) => {
    e.preventDefault();
    if (lost) return;
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
    if (!disposed) opts.onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost, false);

  /* ---------- files ---------- */
  let loaded = 0;
  const step = () => {
    loaded++;
    opts.onProgress?.(loaded, TOTAL);
  };
  opts.onProgress?.(0, TOTAL);
  const tl = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const load = async (file: string, srgb: boolean, repeat: boolean) => {
    const t = await tl.loadAsync(assets + file);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = maxAniso;
    } else t.anisotropy = Math.min(4, maxAniso);
    step();
    return t;
  };
  let files: [THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.DataTexture];
  try {
    files = await Promise.all([
      load("leaf_color.webp", true, false),
      load("leaf_normal.webp", false, false),
      load("soil_diff.webp", true, true),
      load("soil_nor.webp", false, true),
      load("soil_disp.webp", false, true),
      new HDRLoader().loadAsync(assets + "sky_512.hdr").then((t) => {
        step();
        return t;
      }),
    ]);
  } catch (err) {
    canvas.removeEventListener("webglcontextlost", onLost, false);
    renderer.dispose();
    if (!lost && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
    throw err;
  }
  const [leafColor, leafNormal, soilDiff, soilNor, soilDisp, sky] = files;

  /* ---------- scene and light ---------- */
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(27, 1, 0.05, 20);

  sky.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(sky);
  scene.environment = envRT.texture;
  sky.dispose();
  pmrem.dispose();

  const lightTarget = new THREE.Vector3(0.0, 0.07, 0.0);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  {
    const sc = sun.shadow.camera;
    sc.left = -0.36;
    sc.right = 0.36;
    sc.top = 0.36;
    sc.bottom = -0.36;
    sc.near = 0.4;
    sc.far = 5;
  }
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.0011;
  sun.shadow.radius = 3;
  const rim = new THREE.DirectionalLight(0xffffff, 1);
  const fill = new THREE.DirectionalLight(0xffffff, 1);
  for (const l of [sun, rim, fill]) {
    l.target.position.copy(lightTarget);
    scene.add(l, l.target);
  }

  /* ---------- what the scan shares ---------- */
  const ink = createInkUniforms();
  const living: LivingUniforms = {
    uPlaneY: ink.uPlaneY,
    uScanOn: ink.uScanOn,
    uScanHi: { value: new THREE.Color("#B8E5BA") },
  };

  /* ---------- the plant ---------- */
  const plant = createPlant();
  const bark = makeBark();
  const stemMat = asLiving(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: bark,
      bumpMap: bark,
      bumpScale: 0.6,
      roughness: 0.58,
      metalness: 0,
    }),
    sealed,
  );
  stemMat.onBeforeCompile = (shader) => livingPatch(shader, living);
  stemMat.customProgramCacheKey = () => "tpg-stem-1";

  const leafMat = asLiving(
    new THREE.MeshStandardMaterial({
      map: leafColor,
      normalMap: leafNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      shadowSide: THREE.DoubleSide,
      vertexColors: true,
      roughness: 0.52,
      metalness: 0,
      envMapIntensity: 0.8,
    }),
    sealed,
  );
  const leafUniforms = {
    uTrans: { value: 0.85 },
    uTransTint: { value: new THREE.Color(0.78, 1.0, 0.24) },
  };
  leafMat.onBeforeCompile = (shader) => {
    livingPatch(shader, living);
    Object.assign(shader.uniforms, leafUniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 blade;\nvarying vec2 vBlade;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBlade = blade;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <lights_physical_pars_fragment>",
        /* glsl */ `
        #include <lights_physical_pars_fragment>
        uniform float uTrans;
        uniform vec3 uTransTint;
        varying vec2 vBlade;
        // Veins are thicker than the blade between them: they let less light through.
        float gVein;
        // The blade thins out from the midrib to the margin.
        float gThin;
        vec3 leafThrough() {
          vec3 tint = mix( uTransTint * vec3( 0.8, 0.96, 0.62 ), uTransTint, gThin );
          return tint * mix( 1.1, 0.4, gVein ) * mix( 0.8, 1.04, gThin );
        }
        // Light passing through the blade from behind: the glow of a backlit leaf.
        void RE_Direct_Leaf( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
          RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
          float through = saturate( dot( - geometryNormal, directLight.direction ) * 0.9 + 0.1 );
          // Transmitted light is brighter and more yellow than the reflected green.
          reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( sqrt( material.diffuseColor ) ) * leafThrough() * through * uTrans;
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Leaf
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        #include <map_fragment>
        {
          // Veins photograph lighter than the blade around them: compare each
          // point with its blurred neighbourhood to find the whole network.
          const vec3 LUMA = vec3( 0.2126, 0.7152, 0.0722 );
          float fine = dot( texture2D( map, vMapUv, 0.7 ).rgb, LUMA );
          float wide = dot( texture2D( map, vMapUv, 3.6 ).rgb, LUMA );
          gVein = smoothstep( 0.003, 0.06, fine - wide );
          gThin = smoothstep( 0.0, 0.2, abs( vBlade.x ) );
        }
        // Scans are flatly lit: restore depth between veins and blade.
        diffuseColor.rgb = pow( diffuseColor.rgb, vec3( 1.28 ) );
        // The underside of a leaf is paler and a little greyer.
        if ( ! gl_FrontFacing ) diffuseColor.rgb = diffuseColor.rgb * vec3( 1.1, 1.1, 1.2 ) + vec3( 0.006, 0.009, 0.006 );
        `,
      )
      .replace(
        "#include <lights_fragment_end>",
        /* glsl */ `
        #include <lights_fragment_end>
        #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
          // Sky light coming through the blade from the far side.
          reflectedLight.indirectDiffuse += getIBLIrradiance( - geometryNormal ) * BRDF_Lambert( sqrt( material.diffuseColor ) ) * leafThrough() * uTrans * 0.8;
        #endif
        `,
      );
  };
  leafMat.customProgramCacheKey = () => "tpg-leaf-4";

  const stem = new THREE.Mesh(plant.stemGeo, stemMat);
  const leaf = new THREE.Mesh(plant.leafGeo, leafMat);
  for (const m of [stem, leaf]) {
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
  }
  const stemDrawnMat = stemInk(ink);
  const leafDrawnMat = leafInk(ink, leafColor);
  const stemDrawn = new THREE.Mesh(plant.stemGeo, stemDrawnMat);
  const leafDrawn = new THREE.Mesh(plant.leafGeo, leafDrawnMat);

  /* ---------- soil, roots, record, scan, dust ---------- */
  const ground = createGround({ soilDiff, soilNor, soilDisp }, living, sealed);
  const moundDrawnMat = moundInk(ink);
  const moundDrawn = new THREE.Mesh(ground.geometry, moundDrawnMat);
  const roots = createRoots(ink);
  const layers = createLayers(ink);
  const disc = createScanDisc(ink);
  const seal = createSeal();
  const glow = createGlow();
  const glowAmount = Math.max(0, opts.glow ?? 1);
  const dust = createDust();

  // Everything that turns with `spin`.
  const turn = new THREE.Group();
  turn.add(stem, leaf, ground.mound, ground.clods, moundDrawn, roots.mesh, stemDrawn, leafDrawn);
  scene.add(turn, layers.mesh, disc.mesh, seal.mesh, glow.mesh, dust.points);

  // Drawn parts never hide each other; this is only the order they are laid down in.
  seal.mesh.renderOrder = -10;
  glow.mesh.renderOrder = -9;
  layers.mesh.renderOrder = 1;
  moundDrawn.renderOrder = 2;
  roots.mesh.renderOrder = 3;
  stemDrawn.renderOrder = 4;
  leafDrawn.renderOrder = 5;
  disc.mesh.renderOrder = 6;
  dust.points.renderOrder = 7;
  for (const m of [stemDrawn, leafDrawn, moundDrawn]) m.frustumCulled = false;

  /* ---------- state ---------- */
  const state: StageState = { ...DEFAULT_STATE };
  const seen = new Float64Array(STATE_KEYS.length).fill(NaN);

  let ready = false;
  let active = false;
  let still = false;
  let dirty = true;
  let clock = 0;
  let last = 0;
  let frameCb: ((info: FrameInfo) => void) | null = null;

  let cssW = 1;
  let cssH = 1;
  let bufW = 1;
  let bufH = 1;
  let dpr = 1;
  let dprScale = 1;

  let pointerX = 0;
  let pointerY = 0;
  let ptrX = 0;
  let ptrY = 0;

  // what the last draw found, for the loop to decide whether anything still moves
  let moving = false;

  // resolution guard
  const guardOn = opts.guard !== false;
  let guardDone = !guardOn;
  let warm = 0;
  let nSamples = 0;
  const samples = new Float32Array(60);
  let baseMs = 0;
  let frameMs = 0;

  const solved = { g: NaN, t: NaN, w: NaN };

  // the `leaf` anchor follows the most prominent open leaf, without jumping
  let leafPick = -1;
  let leafMix = 1;
  const leafFrom = new THREE.Vector3();
  const leafAt = new THREE.Vector3();
  const leafTo = new THREE.Vector3();

  const mkAnchor = (): Anchor => ({ x: 0, y: 0, visible: false });
  const info: FrameInfo = {
    anchors: {
      collar: mkAnchor(),
      stem: mkAnchor(),
      leaf: mkAnchor(),
      tip: mkAnchor(),
      root: mkAnchor(),
      site: mkAnchor(),
      plot: mkAnchor(),
      ledger: mkAnchor(),
    },
    box: { left: 0, top: 0, right: 0, bottom: 0 },
    scanY: 0,
    groundY: 0,
    time: 0,
    height: 0,
    leafCount: 0,
    pxPerMeter: 0,
    scanWindow: { top: 1, bottom: 0 },
  };

  const vp = new THREE.Matrix4();
  const mvp = new THREE.Matrix4();
  const v3 = new THREE.Vector3();
  const keyDir = new THREE.Vector3();
  const rimDir = new THREE.Vector3();
  const colA = new THREE.Color();
  const dustNight = new THREE.Color(1.0, 0.9, 0.74);
  const dustDay = new THREE.Color(0.8, 0.63, 0.34);
  const layerNames: AnchorName[] = ["site", "plot", "ledger"];
  const proj = { fov: NaN, aspect: NaN, near: NaN, far: NaN, sx: NaN, sy: NaN, w: NaN, h: NaN };

  /** Project a point through a matrix into CSS pixels. */
  const place = (m: THREE.Matrix4, x: number, y: number, z: number, out: Anchor, shown: boolean) => {
    const e = m.elements;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    if (w <= 1e-6) {
      out.visible = false;
      return;
    }
    out.x = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w) * 0.5 * cssW + 0.5 * cssW;
    out.y = 0.5 * cssH - ((e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * 0.5 * cssH;
    out.visible = shown && out.x >= 0 && out.x <= cssW && out.y >= 0 && out.y <= cssH;
  };

  let boxL = 0;
  let boxT = 0;
  let boxR = 0;
  let boxB = 0;
  const grow = (x: number, y: number, z: number) => {
    const e = mvp.elements;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    if (w <= 1e-6) return;
    const px = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w) * 0.5 * cssW + 0.5 * cssW;
    const py = 0.5 * cssH - ((e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * 0.5 * cssH;
    if (px < boxL) boxL = px;
    if (px > boxR) boxR = px;
    if (py < boxT) boxT = py;
    if (py > boxB) boxB = py;
  };

  /** Turn a direction given in the camera's frame into the world, by the camera's azimuth. */
  const turned = (v: THREE.Vector3, az: number, out: THREE.Vector3) => {
    const c = Math.cos(az);
    const s = Math.sin(az);
    return out.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
  };

  /* ---------- one frame ---------- */
  function draw(dt: number, snap: boolean) {
    if (disposed || lost) return;
    dirty = false;
    for (let i = 0; i < STATE_KEYS.length; i++) seen[i] = state[STATE_KEYS[i]];

    const s = state;
    const growth = clamp01(num(s.growth, 0));
    const wind = Math.max(0, num(s.wind, 0));
    const day = clamp01(num(s.day, 0));
    const scan = clamp01(num(s.scan, 0));
    const rootsV = clamp01(num(s.roots, 0));
    const lay = clamp01(num(s.layers, 0));
    const focus = clamp(num(s.focus, 0), 0, 4);
    const dist = Math.max(0.05, num(s.camDist, 1));
    const fov = clamp(num(s.fov, 27), 4, 90);
    const camAz = num(s.camAz, 0);
    const tx = num(s.tgtX, 0);
    const ty = num(s.tgtY, 0);
    const tz = num(s.tgtZ, 0);
    const t = clock;

    /* the plant */
    if (growth !== solved.g || t !== solved.t || wind !== solved.w) {
      plant.solve(growth, t, wind);
      solved.g = growth;
      solved.t = t;
      solved.w = wind;
      ground.uniforms.uStemAt.value.set(plant.collar.x, plant.collar.z);
    }
    turn.rotation.y = POSE + num(s.spin, 0);

    /* the scan plane: living above, drawn below */
    const planeY = scanHeight(scan);
    const scanOn = smooth(0, 0.035, scan) * (1 - smooth(0.965, 1, scan));
    ink.uPlaneY.value = scan <= 0 ? -1e3 : scan >= 1 ? 1e3 : planeY;
    ink.uScanOn.value = scanOn;
    const anyLiving = scan < 1;
    const anyDrawn = scan > 0;
    const livePlant = anyLiving && planeY < plant.topY + 0.004;
    const liveSoil = anyLiving && planeY < 0.03;
    stem.visible = livePlant;
    leaf.visible = livePlant;
    ground.mound.visible = liveSoil;
    ground.clods.visible = liveSoil;
    stemDrawn.visible = anyDrawn && planeY > GROUND_Y0 - 0.002;
    leafDrawn.visible = stemDrawn.visible;
    moundDrawn.visible = anyDrawn && planeY > -0.06;
    seal.mesh.visible = sealed && (livePlant || liveSoil);
    disc.mesh.visible = scanOn > 0;
    // The ring hugs the plant above the ground and widens to the record below it.
    disc.uniforms.uRadius.value = lerp(STAGE.scanRadiusRecord, STAGE.scanRadiusPlant, smooth(-0.07, 0.02, planeY));
    renderer.shadowMap.autoUpdate = livePlant || liveSoil;

    /* roots and record */
    roots.uniforms.uRoots.value = rootsV;
    roots.uniforms.uLayers.value = lay;
    roots.mesh.visible = anyDrawn && rootsV > 0 && planeY > STAGE.rootEndY;
    let lowest = 0;
    for (let k = 0; k < 3; k++) {
      const e = ease(clamp01(lay * 1.12 - k * 0.06));
      const y = lerp(STAGE.layerRestY, STAGE.layerY[k], e);
      layers.uniforms.uLayerY.value[k] = y;
      layers.uniforms.uLayerA.value[k] = smooth(k * 0.08, k * 0.08 + 0.34, lay);
      layers.uniforms.uLayerS.value[k] = lerp(0.88, 1, e);
      if (y < lowest) lowest = y;
    }
    layers.mesh.visible = anyDrawn && lay > 0 && planeY > lowest;
    ink.uFocus.value = focus;

    /* camera: orbit about the target, lens shift for placement */
    const follow = snap || still ? 1 : 1 - Math.exp(-dt * 3.2);
    const wantX = still ? 0 : pointerX;
    const wantY = still ? 0 : pointerY;
    ptrX += (wantX - ptrX) * follow;
    ptrY += (wantY - ptrY) * follow;
    const az = camAz + ptrX * 0.05;
    const el = clamp(num(s.camEl, 0) - ptrY * 0.028, -1.55, 1.55);
    const ce = Math.cos(el);
    camera.position.set(tx + dist * Math.sin(az) * ce, ty + dist * Math.sin(el), tz + dist * Math.cos(az) * ce);
    camera.lookAt(tx, ty, tz);
    const near = Math.max(0.01, dist - 0.75);
    const far = dist + 0.95;
    const sx = num(s.shiftX, 0);
    const sy = num(s.shiftY, 0);
    if (
      proj.fov !== fov ||
      proj.near !== near ||
      proj.far !== far ||
      proj.sx !== sx ||
      proj.sy !== sy ||
      proj.w !== cssW ||
      proj.h !== cssH
    ) {
      proj.fov = fov;
      proj.near = near;
      proj.far = far;
      proj.sx = sx;
      proj.sy = sy;
      proj.w = cssW;
      proj.h = cssH;
      camera.fov = fov;
      camera.near = near;
      camera.far = far;
      camera.aspect = cssW / cssH;
      // Lens shift: the picture slides, the perspective does not change.
      if (sx !== 0 || sy !== 0) camera.setViewOffset(cssW, cssH, -sx * cssW, sy * cssH, cssW, cssH);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }
    const halfTan = Math.tan((fov * Math.PI) / 360);
    const ppm = (cssH * 0.5) / halfTan / dist;

    /* light: two moods, turned with the camera */
    const N = MOOD.night;
    const D = MOOD.day;
    turned(v3.copy(N.key).lerp(D.key, day).normalize(), camAz, keyDir);
    sun.position.copy(lightTarget).addScaledVector(keyDir, 2.4);
    sun.color.copy(colA.copy(N.keyColor).lerp(D.keyColor, day));
    sun.intensity = lerp(N.keyPower, D.keyPower, day);
    sun.shadow.intensity = lerp(N.shadow, D.shadow, day);
    turned(v3.copy(N.rim).lerp(D.rim, day).normalize(), camAz, rimDir);
    rim.position.copy(lightTarget).addScaledVector(rimDir, 2.4);
    rim.color.copy(colA.copy(N.rimColor).lerp(D.rimColor, day));
    rim.intensity = lerp(N.rimPower, D.rimPower, day);
    turned(v3.set(0.55, 0.6, 1.0).normalize(), camAz, rimDir);
    fill.position.copy(lightTarget).addScaledVector(rimDir, 2.4);
    fill.color.copy(colA.copy(N.fillColor).lerp(D.fillColor, day));
    fill.intensity = lerp(N.fillPower, D.fillPower, day);
    scene.environmentIntensity = lerp(N.env, D.env, day);
    scene.environmentRotation.set(0, 2.5 + camAz, 0);
    renderer.toneMappingExposure = lerp(N.exposure, D.exposure, day);

    /* the look of the lines and the air */
    ink.uTime.value = t;
    ink.uPx.value = dpr;
    ink.uRes.value.set(bufW, bufH);
    ink.uWeight.value = lerp(0.62, 1, smooth(650, 2600, ppm));
    ground.uniforms.uSoilFocus.value = dist;
    // On the night stage the earth is nearly black: a shape, not a subject.
    ground.setTone(lerp(0.36, 1, day));
    ground.uniforms.uPool.value = lerp(1, 0.12, day);
    const dustV = clamp01(num(s.dust, 0)) * (1 - smooth(1.4, 4.0, dist));
    dust.points.visible = dustV > 0.004;
    dust.uniforms.uDust.value = dustV * lerp(1, 0.8, day);
    dust.uniforms.uSolid.value = day;
    dust.uniforms.uTime.value = t;
    dust.uniforms.uScale.value = (bufH * 0.5) / halfTan;
    dust.uniforms.uPx.value = dpr;
    dust.uniforms.uColor.value.copy(dustNight).lerp(dustDay, day);

    /* lamp light in the air behind the living plant, at night only */
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    {
      const tall = Math.max(0.03, plant.tip.y - plant.collar.y);
      const strength = glowAmount * 0.1 * Math.pow(1 - day, 1.5) * (1 - scan) * smooth(0.1, 0.3, growth);
      glow.mesh.visible = strength > 0.002;
      if (glow.mesh.visible) {
        const e = vp.elements;
        const gy = plant.collar.y + tall * 0.62;
        const w = e[7] * gy + e[15];
        // Never wider than the frame: the page colour stays true at its edges.
        const r = Math.min((0.075 + tall * 1.3) * ppm, 0.86 * Math.min(cssW, cssH));
        glow.uniforms.uCenter.value.set((e[4] * gy + e[12]) / w, (e[5] * gy + e[13]) / w);
        glow.uniforms.uRadius.value.set(r / (cssW * 0.5), r / (cssH * 0.5));
        glow.uniforms.uStrength.value = strength;
      }
    }

    renderer.render(scene, camera);

    /* what the page is told */
    mvp.multiplyMatrices(vp, turn.matrixWorld);
    const a = info.anchors;
    place(mvp, plant.collar.x, plant.collar.y, plant.collar.z, a.collar, true);
    place(mvp, plant.third.x, plant.third.y, plant.third.z, a.stem, growth > 0.03);
    place(mvp, plant.tip.x, plant.tip.y, plant.tip.z, a.tip, growth > 0.01);

    // the most prominent open leaf: the longest blade, with a margin before it changes
    let best = -1;
    let bestLen = 0;
    for (let l = 0; l < plant.leafCount; l++) {
      if (plant.leafOpen[l] > 0.5 && plant.leafLen[l] > bestLen) {
        best = l;
        bestLen = plant.leafLen[l];
      }
    }
    if (best < 0) {
      leafPick = -1;
      leafMix = 1;
      a.leaf.x = a.tip.x;
      a.leaf.y = a.tip.y;
      a.leaf.visible = false;
    } else {
      if (leafPick < 0 || plant.leafOpen[leafPick] <= 0.5) {
        leafPick = best;
        leafMix = 1;
      } else if (best !== leafPick && bestLen > plant.leafLen[leafPick] * 1.12) {
        leafFrom.copy(leafAt);
        leafPick = best;
        leafMix = 0;
      }
      leafMix = snap || still ? 1 : Math.min(1, leafMix + dt / 0.4);
      plant.leafTip(leafPick, leafTo);
      leafAt.copy(leafFrom).lerp(leafTo, ease(leafMix));
      place(mvp, leafAt.x, leafAt.y, leafAt.z, a.leaf, true);
    }

    place(mvp, roots.end.x, roots.end.y, roots.end.z, a.root, anyDrawn && rootsV >= 0.62 && planeY > roots.end.y);
    // the corner of each record layer that faces the camera
    const q = Math.round(az / (Math.PI / 2));
    const cornerX = Math.sin(q * (Math.PI / 2)) * LAYER_CORNER;
    const cornerZ = Math.cos(q * (Math.PI / 2)) * LAYER_CORNER;
    for (let i = 0; i < 3; i++) {
      const y = layers.uniforms.uLayerY.value[i];
      const sc = layers.uniforms.uLayerS.value[i];
      const shown = anyDrawn && layers.uniforms.uLayerA.value[i] > 0.5 && planeY > y;
      place(vp, cornerX * sc, y, cornerZ * sc, a[layerNames[i]], shown);
    }

    boxL = Infinity;
    boxT = Infinity;
    boxR = -Infinity;
    boxB = -Infinity;
    plant.outline(grow);
    if (boxL > boxR) {
      boxL = boxR = a.collar.x;
      boxT = boxB = a.collar.y;
    }
    info.box.left = boxL;
    info.box.top = boxT;
    info.box.right = boxR;
    info.box.bottom = boxB;

    // The scan line: where the plane crosses the plant's axis.
    {
      const e = vp.elements;
      const w = e[7] * planeY + e[15];
      let y = w > 1e-6 ? 0.5 * cssH - ((e[5] * planeY + e[13]) / w) * 0.5 * cssH : scan < 0.5 ? cssH + 1 : -1;
      // At the two ends the plane is beyond everything: take the line off the canvas.
      if (scan < 0.05) y = lerp(y, Math.max(y, cssH + 1), 1 - smooth(0, 0.05, scan));
      else if (scan > 0.95) y = lerp(y, Math.min(y, -1), smooth(0.95, 1, scan));
      info.scanY = clamp(y, -1, cssH + 1);
      const span = STAGE.scanY1 - STAGE.scanY0;
      // world heights on the axis that land on the top (ndc +1) and bottom (ndc -1) edges
      const dTop = e[5] - e[7];
      const dBot = e[5] + e[7];
      const yTop = Math.abs(dTop) > 1e-9 ? (e[15] - e[13]) / dTop : 1e3;
      const yBot = Math.abs(dBot) > 1e-9 ? (-e[15] - e[13]) / dBot : -1e3;
      info.scanWindow.top = (yTop - STAGE.scanY0) / span;
      info.scanWindow.bottom = (yBot - STAGE.scanY0) / span;
    }
    info.groundY = a.collar.y;
    info.time = t;
    info.height = Math.max(0, plant.tip.y - plant.collar.y);
    info.leafCount = plant.openLeaves;
    info.pxPerMeter = ppm;

    moving =
      (wind > 0.0005 && growth > 0) ||
      dust.points.visible ||
      scanOn > 0 ||
      roots.mesh.visible ||
      leafMix < 1 ||
      Math.abs(wantX - ptrX) > 0.0005 ||
      Math.abs(wantY - ptrY) > 0.0005;

    frameCb?.(info);
  }

  const changed = () => {
    for (let i = 0; i < STATE_KEYS.length; i++) if (state[STATE_KEYS[i]] !== seen[i]) return true;
    return false;
  };

  /* ---------- size ---------- */
  function resize() {
    if (disposed || lost) return;
    cssW = Math.max(1, canvas.clientWidth);
    cssH = Math.max(1, canvas.clientHeight);
    dpr = Math.max(0.75, Math.min(window.devicePixelRatio || 1, maxDpr) * dprScale);
    renderer.setPixelRatio(dpr);
    renderer.setSize(cssW, cssH, false);
    bufW = renderer.domElement.width;
    bufH = renderer.domElement.height;
    // Small screens do not need the large shadow map.
    const want = Math.min(cssW, cssH) < 620 ? 1024 : 2048;
    if (sun.shadow.mapSize.x !== want) {
      sun.shadow.mapSize.set(want, want);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    // Setting the size clears the canvas: draw again at once.
    if (ready) draw(0, false);
  }

  /* ---------- loop ---------- */
  function measure(gap: number) {
    if (guardDone || gap <= 0 || gap > 250) return;
    if (++warm <= 12) return;
    samples[nSamples++] = gap;
    if (nSamples < samples.length) return;
    const sorted = Array.from(samples).sort((x, y) => x - y);
    const med = sorted[sorted.length >> 1];
    frameMs = med;
    warm = 0;
    nSamples = 0;
    if (dprScale === 1) {
      if (med > 21) {
        // Not holding a smooth rate: try fewer pixels and measure again.
        baseMs = med;
        dprScale = 0.7;
        resize();
      } else guardDone = true;
    } else {
      guardDone = true;
      if (med > 42) opts.onSlow?.();
      else if (med > baseMs * 0.85) {
        // The pixels were not the bottleneck (a capped refresh rate, say).
        dprScale = 1;
        resize();
      }
    }
  }

  function frame(now: number) {
    raf = 0;
    if (disposed || lost) return;
    if (active) raf = requestAnimationFrame(frame);
    const gap = last ? now - last : 0;
    last = active ? now : 0;
    const dt = gap ? Math.min(0.1, gap / 1000) : 1 / 60;
    const running = active && !still;
    if (running && gap) clock += dt;
    if (dirty || changed() || (running && moving)) {
      draw(dt, false);
      if (running) measure(gap);
    } else {
      warm = 0;
      nSamples = 0;
    }
  }

  const schedule = () => {
    if (!raf && !disposed && !lost) raf = requestAnimationFrame(frame);
  };

  // A hidden tab stops the loop; do not count the gap as a slow frame.
  const onVisibility = () => {
    last = 0;
    warm = 0;
    nSamples = 0;
  };
  document.addEventListener("visibilitychange", onVisibility);

  /* ---------- first frame ---------- */
  resize();
  ground.uniforms.uSoilBlur.value = 5;
  // Compile every program before the first visible frame, with every part present.
  plant.solve(0.4, 0, 0);
  seal.mesh.visible = sealed;
  if (renderer.extensions.has("KHR_parallel_shader_compile")) {
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      renderer.compile(scene, camera);
    }
  } else renderer.compile(scene, camera);
  if (!lost) {
    ready = true;
    draw(0, true);
  }
  step();

  const textureMB = () => {
    let bytes = 0;
    for (const tx of [leafColor, leafNormal, soilDiff, soilNor, soilDisp, bark]) {
      const img = tx.image as { width?: number; height?: number } | null;
      bytes += (img?.width ?? 0) * (img?.height ?? 0) * 4 * (4 / 3);
    }
    const env = envRT.texture.image as { width?: number; height?: number } | null;
    bytes += (env?.width ?? 0) * (env?.height ?? 0) * 8;
    bytes += sun.shadow.mapSize.x * sun.shadow.mapSize.y * 4;
    return Math.round((bytes / 1048576) * 10) / 10;
  };

  const stage: Stage = {
    state,
    set(patch) {
      for (const key of STATE_KEYS) {
        const v = patch[key];
        if (typeof v === "number" && Number.isFinite(v)) state[key] = v;
      }
      stage.invalidate();
    },
    invalidate() {
      dirty = true;
      schedule();
    },
    setActive(on) {
      if (on === active || disposed) return;
      active = on;
      last = 0;
      if (on) schedule();
    },
    setPointer(x, y) {
      pointerX = clamp(num(x, 0), -1, 1);
      pointerY = clamp(num(y, 0), -1, 1);
      if (!still) schedule();
    },
    setInk(color) {
      ink.uInk.value.copy(displayColor(color));
      stage.invalidate();
    },
    onFrame(cb) {
      frameCb = cb;
    },
    renderAt(time) {
      clock = num(time, 0);
      draw(0, true);
    },
    resize,
    setStill(on) {
      still = on;
      stage.invalidate();
    },
    stats(): StageStats {
      const r = renderer.info;
      return {
        calls: r.render.calls,
        triangles: r.render.triangles,
        points: r.render.points,
        geometries: r.memory.geometries,
        textures: r.memory.textures,
        programs: r.programs?.length ?? 0,
        textureMB: textureMB(),
        width: bufW,
        height: bufH,
        dpr,
        shadowMap: sun.shadow.mapSize.x,
        frameMs,
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      active = false;
      frameCb = null;
      cancelAnimationFrame(raf);
      raf = 0;
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost, false);
      plant.dispose();
      ground.dispose();
      roots.dispose();
      layers.dispose();
      disc.dispose();
      seal.dispose();
      glow.dispose();
      dust.dispose();
      for (const m of [stemMat, leafMat, stemDrawnMat, leafDrawnMat, moundDrawnMat]) m.dispose();
      for (const tx of [leafColor, leafNormal, soilDiff, soilNor, soilDisp, bark]) tx.dispose();
      envRT.dispose();
      sun.dispose();
      rim.dispose();
      fill.dispose();
      renderer.dispose();
      // Give the context back now: browsers allow only a handful at a time.
      // (A context the browser already took cannot be given back.)
      if (!lost && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
  };
  return stage;
}
