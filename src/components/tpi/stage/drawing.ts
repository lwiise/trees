/**
 * The drawn look: the sapling as an engineer's x-ray of itself.
 *
 * Everything below the scan plane is redrawn in ink: contour lines at constant
 * world height through leaves, stem and soil, the true leaf outline with its
 * midrib and veins, the stem's silhouette, and under the ground the roots and
 * three record layers. Lines are antialiased with screen-space derivatives, so
 * they keep their weight at any distance. Drawn parts never hide each other.
 *
 * Colours: ink (cream, settable), light green for small highlights, teal for
 * the ledger emphasis. Nothing else.
 */
import * as THREE from "three";
import { RIM_GLSL } from "./ground";
import { mulberry } from "./plant";
import { STAGE } from "./spec";

/** Uniforms shared by every drawn material. */
export interface InkUniforms {
  uInk: { value: THREE.Color };
  uHi: { value: THREE.Color };
  uTeal: { value: THREE.Color };
  uPlaneY: { value: number };
  uScanOn: { value: number };
  uPx: { value: number };
  uSlice: { value: number };
  uTime: { value: number };
  uFocus: { value: number };
  uRes: { value: THREE.Vector2 };
  /** Overall line weight: 1 close up, thinner as the plant gets small on screen. */
  uWeight: { value: number };
}

/** A colour as raw sRGB numbers: the drawn materials write display values directly. */
export const displayColor = (css: string) => {
  const c = new THREE.Color();
  c.setStyle(css, THREE.LinearSRGBColorSpace);
  return c;
};

export function createInkUniforms(): InkUniforms {
  return {
    uInk: { value: displayColor("#F2EFE8") },
    uHi: { value: displayColor("#B8E5BA") },
    uTeal: { value: displayColor("#11C1A7") },
    uPlaneY: { value: STAGE.scanY0 },
    uScanOn: { value: 0 },
    uPx: { value: 1 },
    uSlice: { value: STAGE.slice },
    uTime: { value: 0 },
    uFocus: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uWeight: { value: 1 },
  };
}

const INK_PARS = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uHi;
  uniform vec3 uTeal;
  uniform float uPlaneY;
  uniform float uScanOn;
  uniform float uPx;
  uniform float uSlice;
  uniform float uTime;
  uniform float uFocus;
  uniform float uWeight;
  varying vec3 vWorld;

  // A line of half width w (pixels) at distance d (pixels) from its centre.
  float aaLine( float d, float w ) {
    return clamp( w * uWeight + 0.5 - d, 0.0, 1.0 );
  }
  // 1 below the scan plane (drawn), 0 above it (still living): the exact
  // complement of the living materials' cut.
  float inkKeep() {
    float d = ( uPlaneY - vWorld.y ) / max( fwidth( vWorld.y ), 1e-6 );
    return clamp( d + 0.5, 0.0, 1.0 );
  }
  // Lines brighten within a centimetre of the plane while the scan is under way.
  float scanNear() {
    return uScanOn * ( 1.0 - smoothstep( 0.0, 0.012, uPlaneY - vWorld.y ) );
  }
  // The section line where the plane cuts a surface.
  float scanCut() {
    float d = ( uPlaneY - vWorld.y ) / max( fwidth( vWorld.y ), 1e-6 );
    return uScanOn * clamp( 1.5 * uPx + 0.5 - abs( d - 0.5 ), 0.0, 1.0 );
  }
  // Contour lines at constant world height. Every fifth line is an index line.
  float contourAt( float y, out float major ) {
    float f = y / uSlice;
    float fw = max( fwidth( f ), 1e-5 );
    float n = floor( f + 0.5 );
    major = 1.0 - step( 0.5, mod( n, 5.0 ) );
    float w = mix( 0.4, 0.68, major ) * uPx;
    float line = aaLine( abs( f - n ) / fw, w );
    // Where lines would crowd closer than a few pixels, hand over to an even tone.
    float dense = smoothstep( 0.2, 0.55, fw );
    return mix( line, min( 1.0, 2.0 * w * fw ), dense );
  }
  float contour( out float major ) {
    return contourAt( vWorld.y, major );
  }
  // How much one thing is lit by the focus (k = its number, 0 = never chosen).
  float focusGain( float k, float dim, float bright ) {
    float any = clamp( uFocus, 0.0, 1.0 );
    float w = k > 0.5 ? max( 0.0, 1.0 - abs( uFocus - k ) ) : 0.0;
    return mix( 1.0, mix( dim, bright, w ), any );
  }
  float focusOn( float k ) {
    return max( 0.0, 1.0 - abs( uFocus - k ) );
  }
`;

const WORLD_VERTEX = /* glsl */ `
  vec4 wp = modelMatrix * vec4( position, 1.0 );
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
`;

function inkMaterial(
  shared: InkUniforms,
  own: Record<string, THREE.IUniform>,
  vertexShader: string,
  fragmentShader: string,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, ...own },
    vertexShader,
    fragmentShader: INK_PARS + fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    // Lines over lines: one pass is enough, there is no order to get right.
    forceSinglePass: true,
    toneMapped: false,
  });
}

/* ------------------------------------------------------------------ */
/* Leaves, stem, soil                                                   */
/* ------------------------------------------------------------------ */

export function leafInk(shared: InkUniforms, leafMap: THREE.Texture) {
  return inkMaterial(
    shared,
    { uLeafMap: { value: leafMap } },
    /* glsl */ `
    attribute vec2 blade;
    varying vec2 vUv;
    varying vec2 vBlade;
    varying vec3 vWorld;
    void main() {
      vUv = uv;
      vBlade = blade;
      ${WORLD_VERTEX}
    }
    `,
    /* glsl */ `
    uniform sampler2D uLeafMap;
    varying vec2 vUv;
    varying vec2 vBlade;
    void main() {
      float keep = inkKeep();
      if ( keep <= 0.0 ) discard;
      // The outline is the true edge of the photographed leaf.
      float a = texture2D( uLeafMap, vUv ).a;
      float e = ( a - 0.5 ) / max( fwidth( a ), 1e-5 );
      float inside = clamp( e + 0.5, 0.0, 1.0 );
      float outline = aaLine( abs( e ), 0.62 * uPx );
      if ( inside + outline <= 0.0 ) discard;

      float onBlade = step( -0.012, vBlade.y ) * step( vBlade.y, 1.0 );
      float mid = aaLine( abs( vBlade.x ) / max( fwidth( vBlade.x ), 1e-6 ), mix( 0.62, 0.3, clamp( vBlade.y, 0.0, 1.0 ) ) * uPx ) * onBlade;

      // Veins leave the midrib at a steady angle, as on the leaf itself.
      float ph = ( vBlade.y - abs( vBlade.x ) * 1.12 ) * 13.0;
      float fph = max( fwidth( ph ), 1e-5 );
      float vein = aaLine( abs( fract( ph ) - 0.5 ) / fph, 0.34 * uPx );
      vein *= ( 1.0 - smoothstep( 0.16, 0.42, fph ) ) * step( 0.03, vBlade.y ) * step( vBlade.y, 0.96 );

      float major;
      float c = contour( major );

      float lit = focusOn( 2.0 );
      float fill = 0.06 + 0.07 * lit;
      float ink = max( max( mid * 0.92, vein * 0.5 ), max( c * mix( 0.26, 0.5, major ), fill ) ) * inside;
      ink = max( ink, outline * 0.96 );

      float near = scanNear();
      float cut = scanCut() * max( inside, outline );
      ink = max( min( 1.0, ink * ( 1.0 + 1.4 * near ) ), cut );
      vec3 col = mix( uInk, uHi, clamp( near * 0.8 + cut + lit * 0.12, 0.0, 1.0 ) );
      gl_FragColor = vec4( col, min( 1.0, ink * focusGain( 2.0, 0.55, 1.15 ) ) * keep );
    }
    `,
  );
}

export function stemInk(shared: InkUniforms) {
  return inkMaterial(
    shared,
    {},
    /* glsl */ `
    varying vec3 vWorld;
    varying vec3 vNormalW;
    void main() {
      vNormalW = normalize( mat3( modelMatrix ) * normal );
      ${WORLD_VERTEX}
    }
    `,
    /* glsl */ `
    varying vec3 vNormalW;
    void main() {
      float keep = inkKeep();
      if ( keep <= 0.0 ) discard;
      // Silhouette: where the surface turns away from the eye. Near the edge of
      // a tube, facing / its gradient is about twice the distance in pixels.
      float facing = abs( dot( normalize( vNormalW ), normalize( cameraPosition - vWorld ) ) );
      float sil = aaLine( 0.5 * facing / max( fwidth( facing ), 1e-5 ), 0.62 * uPx );
      float major;
      float c = contour( major );
      float ink = max( sil * 0.96, max( c * mix( 0.5, 0.8, major ), 0.05 ) );
      float near = scanNear();
      float cut = scanCut();
      ink = max( min( 1.0, ink * ( 1.0 + 1.4 * near ) ), cut );
      vec3 col = mix( uInk, uHi, clamp( near * 0.8 + cut, 0.0, 1.0 ) );
      gl_FragColor = vec4( col, min( 1.0, ink * focusGain( 2.0, 0.55, 1.1 ) ) * keep );
    }
    `,
  );
}

export function moundInk(shared: InkUniforms) {
  return inkMaterial(
    shared,
    {},
    /* glsl */ `
    attribute float aSmooth;
    attribute vec3 aSmoothN;
    varying vec3 vWorld;
    varying vec2 vMoundP;
    varying vec3 vNormalW;
    void main() {
      vMoundP = position.xz;
      vNormalW = normalize( mat3( modelMatrix ) * aSmoothN );
      // The drawing is of the heap itself, without its crumbs: clean lines.
      vec4 wp = modelMatrix * vec4( position.x, aSmooth, position.z, 1.0 );
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
    `,
    RIM_GLSL +
      /* glsl */ `
    varying vec2 vMoundP;
    varying vec3 vNormalW;
    void main() {
      float keep = inkKeep();
      if ( keep <= 0.0 ) discard;
      float r = length( vMoundP );
      float th = atan( vMoundP.y, vMoundP.x );
      float rim = moundRim( th );
      // The survey ends where the island ends.
      vec2 dir = vMoundP / max( r, 1e-5 );
      float fw = max( length( vec2( dot( dFdx( vMoundP ), dir ), dot( dFdy( vMoundP ), dir ) ) ), 1e-6 );
      float body = clamp( ( rim - r ) / fw + 0.5, 0.0, 1.0 );
      float edge = aaLine( abs( r - rim ) / fw, 0.5 * uPx );
      if ( body + edge <= 0.0 ) discard;
      // Contours at constant height: a clean topographic map of the heap.
      float major;
      float c = contour( major );
      // Its profile: where the heap turns away from the eye.
      float facing = abs( dot( normalize( vNormalW ), normalize( cameraPosition - vWorld ) ) );
      // (Only the heap: seen from low down the flat apron is all edge.)
      float sil = aaLine( 0.5 * facing / max( fwidth( facing ), 1e-5 ), 0.5 * uPx ) * body * ( 1.0 - smoothstep( 0.0734, 0.0936, r ) );
      float ink = max( c * mix( 0.3, 0.7, major ), 0.03 ) * body;
      ink = max( ink, max( edge * 0.8, sil * 0.85 ) );
      float near = scanNear();
      float cut = scanCut() * body;
      ink = max( min( 1.0, ink * ( 1.0 + 1.4 * near ) ), cut * 0.9 );
      vec3 col = mix( uInk, uHi, clamp( near * 0.8 + cut, 0.0, 1.0 ) );
      gl_FragColor = vec4( col, min( 1.0, ink * focusGain( 0.0, 0.5, 1.0 ) ) * keep );
    }
    `,
  );
}

/* ------------------------------------------------------------------ */
/* Roots                                                                */
/* ------------------------------------------------------------------ */

export interface Roots {
  mesh: THREE.Mesh;
  uniforms: { uRoots: { value: number }; uLayers: { value: number } };
  /** The deepest root end (where the tap root ends), in plant space. */
  end: THREE.Vector3;
  dispose(): void;
}

export function createRoots(shared: InkUniforms): Roots {
  const r = mulberry(90210);
  const pos: number[] = [];
  const next: number[] = [];
  const side: number[] = [];
  // t: when it is drawn (0 first, 1 last), w: width in px, s: arc length in metres, kind: 0 root, 1 data line
  const data: number[] = [];
  const seed: number[] = [];
  const idx: number[] = [];

  const addLine = (pts: THREE.Vector3[], t0: number, t1: number, w0: number, w1: number, kind: number, phase: number) => {
    const base = pos.length / 3;
    let arc = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const nx = i < pts.length - 1 ? pts[i + 1] : p.clone().multiplyScalar(2).sub(pts[i - 1]);
      if (i > 0) arc += p.distanceTo(pts[i - 1]);
      const u = i / (pts.length - 1);
      for (const sgn of [-1, 1]) {
        pos.push(p.x, p.y, p.z);
        next.push(nx.x, nx.y, nx.z);
        side.push(sgn);
        data.push(t0 + (t1 - t0) * u, w0 + (w1 - w0) * u, arc, kind);
        seed.push(phase);
      }
      if (i < pts.length - 1) {
        const a = base + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  };

  const origin = new THREE.Vector3(0, -0.0155, 0);

  // The tap root: wanders a little, finds the axis, and runs on as the data line
  // through the three record layers.
  {
    const pts: THREE.Vector3[] = [];
    const N = 40;
    const yTurn = STAGE.rootTipY;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const y = origin.y + (yTurn - origin.y) * u;
      const wob = Math.sin(u * 3.14159) * (1 - u * 0.4);
      pts.push(new THREE.Vector3(Math.sin(u * 7.3 + 0.4) * 0.006 * wob, y, Math.cos(u * 5.9 + 1.1) * 0.005 * wob));
    }
    addLine(pts, 0, 0.62, 1.7, 1.0, 0, 0);
    const line: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) line.push(new THREE.Vector3(0, yTurn + (STAGE.rootEndY - yTurn) * (i / 12), 0));
    addLine(line, 0.62, 1.0, 1.0, 1.0, 1, 0);
  }

  // Lateral roots: leave the stem base, spread, and go down to about ten centimetres.
  const LATERALS = 6;
  for (let k = 0; k < LATERALS; k++) {
    const az = (k / LATERALS) * Math.PI * 2 + 0.5 + (r() - 0.5) * 0.5;
    const reach = 0.05 + r() * 0.046;
    const depth = 0.036 + r() * 0.04;
    const y0 = origin.y + 0.004 - r() * 0.007;
    const f1 = 2 + r() * 2.5;
    const f2 = 5 + r() * 4;
    const p1 = r() * 6.28;
    const p2 = r() * 6.28;
    const N = 34;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const rad = reach * (1 - Math.pow(1 - u, 1.7));
      const a = az + (Math.sin(u * f1 + p1) * 0.26 + Math.sin(u * f2 + p2) * 0.09) * u;
      const y = y0 - depth * Math.pow(u, 1.35) + Math.sin(u * f2 * 1.3 + p1) * 0.0028 * u;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
    }
    const delay = 0.05 + r() * 0.12;
    addLine(pts, delay, delay + 0.6 + r() * 0.15, 1.5, 0.55, 0, r());
    // rootlets
    const twigs = 2 + Math.floor(r() * 3);
    for (let j = 0; j < twigs; j++) {
      const u = 0.24 + ((j + r() * 0.6) / twigs) * 0.62;
      const i0 = Math.min(N - 1, Math.floor(u * N));
      const start = pts[i0];
      const dir = pts[i0 + 1].clone().sub(start).normalize();
      const turn = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7);
      const out = new THREE.Vector3(dir.x * Math.cos(turn) - dir.z * Math.sin(turn), dir.y - 0.35 - r() * 0.5, dir.x * Math.sin(turn) + dir.z * Math.cos(turn)).normalize();
      const len = 0.01 + r() * 0.018;
      const tw: THREE.Vector3[] = [];
      const M = 10;
      const bend = (r() - 0.5) * 0.5;
      for (let m = 0; m <= M; m++) {
        const v = m / M;
        const p = start.clone().addScaledVector(out, len * v);
        p.y -= len * 0.35 * v * v;
        p.x += Math.sin(v * 3.0) * bend * len * 0.3;
        tw.push(p);
      }
      const tStart = delay + (0.6 * i0) / N + 0.04;
      addLine(tw, tStart, tStart + 0.22, 0.85, 0.4, 0, r());
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aNext", new THREE.Float32BufferAttribute(next, 3));
  geo.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1));
  geo.setAttribute("aData", new THREE.Float32BufferAttribute(data, 4));
  geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.1, 0), 0.3);

  const uniforms = { uRoots: { value: 0 }, uLayers: { value: 0 } };
  const mat = inkMaterial(
    shared,
    uniforms,
    /* glsl */ `
    attribute vec3 aNext;
    attribute float aSide;
    attribute vec4 aData;
    attribute float aSeed;
    uniform vec2 uRes;
    uniform float uPx;
    uniform float uWeight;
    varying vec3 vWorld;
    varying float vAcross;
    varying float vHalf;
    varying vec4 vData;
    varying float vSeed;
    void main() {
      vec4 wp = modelMatrix * vec4( position, 1.0 );
      vec4 wn = modelMatrix * vec4( aNext, 1.0 );
      vWorld = wp.xyz;
      vec4 c0 = projectionMatrix * viewMatrix * wp;
      vec4 c1 = projectionMatrix * viewMatrix * wn;
      vec2 s0 = c0.xy / c0.w * uRes * 0.5;
      vec2 s1 = c1.xy / c1.w * uRes * 0.5;
      vec2 d = s1 - s0;
      d = length( d ) > 1e-4 ? normalize( d ) : vec2( 0.0, -1.0 );
      vec2 nrm = vec2( -d.y, d.x );
      // The ribbon is wider than the line: the rest carries the glow of a pulse.
      float halfLine = aData.y * 0.5 * uPx * uWeight;
      float halfAll = halfLine + 3.5 * uPx;
      c0.xy += nrm * aSide * halfAll / ( uRes * 0.5 ) * c0.w;
      vAcross = aSide * halfAll;
      vHalf = halfLine;
      vData = aData;
      vSeed = aSeed;
      gl_Position = c0;
    }
    `,
    /* glsl */ `
    uniform float uRoots;
    uniform float uLayers;
    varying float vAcross;
    varying float vHalf;
    varying vec4 vData;
    varying float vSeed;
    void main() {
      float keep = inkKeep();
      if ( keep <= 0.0 ) discard;
      // Roots are drawn in from the stem outward. The data line below them
      // runs on down only as the record appears: it has nowhere to go before.
      float when = mix( vData.x, ( vData.x - 0.62 ) * 2.1, vData.w );
      float drive = mix( uRoots, uLayers * smoothstep( 0.55, 0.7, uRoots ), vData.w );
      float shown = clamp( ( drive * 1.04 - when ) * 40.0, 0.0, 1.0 );
      if ( shown <= 0.0 ) discard;
      float core = clamp( vHalf + 0.5 - abs( vAcross ), 0.0, 1.0 );
      // The data line under the roots is dashed.
      float dashed = mix( 1.0, step( 0.42, fract( vData.z / 0.006 ) ), vData.w );
      // Pulses travel away from the stem: data going down to the record.
      float ph = fract( uTime * 0.16 + vSeed - vData.z / 0.085 );
      float head = exp( -ph * 14.0 ) + exp( -( 1.0 - ph ) * 90.0 );
      float chain = focusOn( 4.0 );
      float pulse = head * mix( 0.85, 1.6, chain ) * step( 0.0, uTime );
      float halo = exp( -vAcross * vAcross / ( 2.6 * uPx * uPx ) ) * pulse * 0.55;
      float base = core * dashed * mix( 0.78, 0.5, vData.w ) * focusGain( 0.0, 0.62, 1.0 );
      float lineA = min( 1.0, base + core * pulse );
      float near = scanNear();
      float a = max( min( 1.0, lineA * ( 1.0 + 1.2 * near ) ), halo );
      vec3 hi = mix( uHi, uTeal, chain );
      vec3 col = mix( uInk, hi, clamp( pulse * 1.4 + near * 0.6 + vData.w * 0.35, 0.0, 1.0 ) );
      gl_FragColor = vec4( col, a * shown * keep );
    }
    `,
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    end: new THREE.Vector3(0, STAGE.rootTipY, 0),
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ------------------------------------------------------------------ */
/* The record under the ground: three layers                            */
/* ------------------------------------------------------------------ */

export interface Layers {
  mesh: THREE.Mesh;
  uniforms: {
    uLayerY: { value: number[] };
    uLayerA: { value: number[] };
    uLayerS: { value: number[] };
  };
  dispose(): void;
}

/** Half the diagonal of a layer: how far its corners are from the axis. */
export const LAYER_CORNER = (STAGE.layerSize / 2) * Math.SQRT2;
/** The sheet is a little larger than its border, so the border line is whole. */
const LAYER_PAD = 1.07;

export function createLayers(shared: InkUniforms): Layers {
  const pos: number[] = [];
  const pl: number[] = [];
  const kind: number[] = [];
  const idx: number[] = [];
  const h = (STAGE.layerSize / 2) * LAYER_PAD;
  const c = Math.SQRT1_2;
  for (let k = 0; k < 3; k++) {
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      // A square turned 45 degrees: (a, b) = (-1, 1) is the corner facing the front camera.
      pos.push(h * c * (a + b), 0, h * c * (b - a));
      pl.push(a * LAYER_PAD, b * LAYER_PAD);
      kind.push(k);
    }
  }
  // Drawn from the deepest sheet up, so the nearer sheet always lies over the farther one.
  for (let k = 2; k >= 0; k--) {
    const base = k * 4;
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aPlane", new THREE.Float32BufferAttribute(pl, 2));
  geo.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.12, 0), 0.4);

  const uniforms = {
    uLayerY: { value: [STAGE.layerRestY, STAGE.layerRestY, STAGE.layerRestY] },
    uLayerA: { value: [0, 0, 0] },
    uLayerS: { value: [1, 1, 1] },
  };
  const mat = inkMaterial(
    shared,
    uniforms,
    /* glsl */ `
    attribute vec2 aPlane;
    attribute float aKind;
    uniform float uLayerY[ 3 ];
    uniform float uLayerA[ 3 ];
    uniform float uLayerS[ 3 ];
    varying vec3 vWorld;
    varying vec2 vP;
    varying float vKind;
    varying float vAlpha;
    void main() {
      int k = int( aKind + 0.5 );
      vP = aPlane;
      vKind = aKind;
      vAlpha = uLayerA[ k ];
      vec3 p = position * uLayerS[ k ];
      p.y = uLayerY[ k ];
      vec4 wp = modelMatrix * vec4( p, 1.0 );
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
    `,
    /* glsl */ `
    varying vec2 vP;
    varying float vKind;
    varying float vAlpha;

    // Pixels from a shape whose signed distance is d (in plane units) and whose
    // gradient points along g. Uses the smooth plane coordinates, so tiled
    // patterns do not leak lines at their seams.
    float px( float d, vec2 g, vec2 dx, vec2 dy ) {
      return abs( d ) / max( length( vec2( dot( dx, g ), dot( dy, g ) ) ), 1e-6 );
    }
    float sdRound( vec2 q, vec2 b, float rr ) {
      vec2 w = abs( q ) - ( b - vec2( rr ) );
      return length( max( w, 0.0 ) ) + min( max( w.x, w.y ), 0.0 ) - rr;
    }
    float terrain( vec2 p ) {
      vec2 a = p - vec2( -0.46, 0.34 );
      vec2 b = p - vec2( 0.5, -0.42 );
      vec2 c = p - vec2( 0.58, 0.6 );
      vec2 d = p - vec2( -0.18, -0.72 );
      float h = 0.64 * exp( -dot( a, a ) / 0.24 ) + 0.5 * exp( -dot( b, b ) / 0.17 ) + 0.3 * exp( -dot( c, c ) / 0.1 ) - 0.2 * exp( -dot( d, d ) / 0.2 );
      return h + 0.1 * p.x - 0.07 * p.y + 0.045 * sin( p.x * 5.1 + p.y * 3.3 );
    }

    void main() {
      float keep = inkKeep();
      if ( keep <= 0.0 || vAlpha <= 0.0 ) discard;
      vec2 p = vP;
      vec2 dx = dFdx( p );
      vec2 dy = dFdy( p );
      vec2 ex = vec2( 1.0, 0.0 );
      vec2 ey = vec2( 0.0, 1.0 );
      float m = max( abs( p.x ), abs( p.y ) );
      float inside = 1.0 - step( 1.0, m );

      // Hairline border and small square marks at the corners.
      float border = max(
        aaLine( px( abs( p.x ) - 1.0, ex, dx, dy ), 0.5 * uPx ) * step( abs( p.y ), 1.0 ),
        aaLine( px( abs( p.y ) - 1.0, ey, dx, dy ), 0.5 * uPx ) * step( abs( p.x ), 1.0 ) );
      vec2 cq = abs( p ) - 1.0;
      float mark = ( 1.0 - step( 0.034, max( abs( cq.x ), abs( cq.y ) ) ) );

      float lines = 0.0;   // ink
      float accent = 0.0;  // drawn in the highlight colour
      float solid = 0.0;   // filled shapes
      float k = vKind;

      if ( k < 0.5 ) {
        // 1 Site: the lie of the land, with a crosshair where the tree stands.
        float f = terrain( p ) * 13.0;
        float fw = max( fwidth( f ), 1e-5 );
        float n = floor( f + 0.5 );
        float idxLine = 1.0 - step( 0.5, mod( n, 4.0 ) );
        lines = aaLine( abs( f - n ) / fw, mix( 0.36, 0.6, idxLine ) * uPx ) * mix( 0.62, 0.95, idxLine );
        lines *= 1.0 - smoothstep( 0.25, 0.6, fw );
        float r = length( p );
        vec2 g = p / max( r, 1e-5 );
        float ring = aaLine( px( r - 0.105, g, dx, dy ), 0.6 * uPx );
        float arm = max(
          aaLine( px( p.x, ex, dx, dy ), 0.55 * uPx ) * step( 0.045, abs( p.y ) ) * step( abs( p.y ), 0.2 ),
          aaLine( px( p.y, ey, dx, dy ), 0.55 * uPx ) * step( 0.045, abs( p.x ) ) * step( abs( p.x ), 0.2 ) );
        accent = max( ring, arm );
        lines *= 1.0 - smoothstep( 0.24, 0.14, r ) * 0.85;
      } else if ( k < 1.5 ) {
        // 2 Plot: every tree of the planting plot is a dot. This one is ringed.
        float cell = 1.0 / 6.0;
        vec2 q = ( fract( p / cell + 0.5 ) - 0.5 ) * cell;
        float inPlot = 1.0 - step( 0.885, m );
        float dl = length( q );
        vec2 g = q / max( dl, 1e-5 );
        float dotD = px( dl, g, dx, dy ) - px( 0.021, g, dx, dy );
        float r = length( p );
        float centre = 1.0 - step( cell * 0.5, r );
        solid = clamp( 0.5 - dotD, 0.0, 1.0 ) * inPlot * ( 1.0 - centre );
        // planting rows
        lines = aaLine( px( q.y, ey, dx, dy ), 0.3 * uPx ) * 0.32 * inPlot * ( 1.0 - smoothstep( 0.03, 0.06, length( vec2( dx.y, dy.y ) ) ) );
        vec2 gr = p / max( r, 1e-5 );
        float ring = aaLine( px( r - 0.092, gr, dx, dy ), 0.62 * uPx );
        float core = clamp( 0.5 - ( px( r, gr, dx, dy ) - px( 0.034, gr, dx, dy ) ), 0.0, 1.0 );
        accent = max( ring, core );
        lines *= 1.0 - step( r, 0.092 );
      } else {
        // 3 Ledger: a chain of blocks. One of them holds this tree.
        // u runs along the chain (left to right from the story's camera), v toward the viewer.
        vec2 uv = vec2( p.x + p.y, p.y - p.x ) * 0.5;
        vec2 ux = vec2( dx.x + dx.y, dx.y - dx.x ) * 0.5;
        vec2 uy = vec2( dy.x + dy.y, dy.y - dy.x ) * 0.5;
        float step_ = 0.2;
        float kk = clamp( floor( uv.x / step_ + 0.5 ), -3.0, 3.0 );
        vec2 q = vec2( uv.x - kk * step_, uv.y );
        // Blocks are deep rather than wide: seen from low down they read as squares.
        vec2 b = vec2( 0.062, 0.19 );
        float rr = 0.022;
        float d = sdRound( q, b, rr );
        float eps = 0.004;
        vec2 g = normalize( vec2(
          sdRound( q + vec2( eps, 0.0 ), b, rr ) - sdRound( q - vec2( eps, 0.0 ), b, rr ),
          sdRound( q + vec2( 0.0, eps ), b, rr ) - sdRound( q - vec2( 0.0, eps ), b, rr ) ) + 1e-6 );
        float dpx = px( d, g, ux, uy );
        float box = aaLine( dpx, 0.55 * uPx );
        float filled = ( 1.0 - step( 0.5, abs( kk ) ) ) * clamp( 0.5 - sign( d ) * dpx, 0.0, 1.0 );
        float link = aaLine( px( uv.y, ey, ux, uy ), 0.5 * uPx ) * step( b.x, abs( q.x ) ) * step( abs( uv.x ), 3.0 * step_ + b.x );
        // a short stroke inside each block: the entry's hash
        float tick = max(
          aaLine( px( uv.y - 0.06, ey, ux, uy ), 0.34 * uPx ) * step( abs( q.x ), b.x * 0.55 ),
          aaLine( px( uv.y - 0.105, ey, ux, uy ), 0.34 * uPx ) * step( abs( q.x ), b.x * 0.3 ) );
        lines = max( max( box, link ) * 0.95, tick * 0.55 * ( 1.0 - filled ) );
        solid = filled;
      }

      float num = k + 1.0;
      float fNum = num > 2.5 ? 4.0 : ( num > 1.5 ? 3.0 : 1.0 );
      float gain = focusGain( fNum, 0.42, 1.5 );
      float lit = focusOn( fNum );
      float chain = k > 1.5 ? focusOn( 4.0 ) : 0.0;

      float a = max( max( lines * 0.8, solid * 0.8 ), 0.035 ) * inside;
      a = max( a, max( border * 0.85, mark * 0.9 ) );
      a = min( 1.0, a * gain );
      float acc = accent * inside;
      a = max( a, acc * min( 1.0, 0.85 * mix( gain, 1.0, 0.5 ) ) );

      vec3 col = mix( uInk, uTeal, chain * 0.92 );
      col = mix( col, mix( uHi, uTeal, chain ), acc );
      // the filled block is the highlight of the ledger
      if ( k > 1.5 ) col = mix( col, mix( uHi, uTeal, chain ), solid );
      float near = scanNear();
      a = min( 1.0, a * ( 1.0 + 1.3 * near ) + lit * 0.02 * inside );
      col = mix( col, uHi, near * 0.6 );
      gl_FragColor = vec4( col, a * vAlpha * keep );
    }
    `,
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ------------------------------------------------------------------ */
/* The scan plane                                                       */
/* ------------------------------------------------------------------ */

export function createScanDisc(shared: InkUniforms) {
  const R = STAGE.scanRadiusRecord;
  const geo = new THREE.PlaneGeometry(R * 2.2, R * 2.2);
  geo.rotateX(-Math.PI / 2);
  const uniforms = { uRadius: { value: R as number } };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...shared, ...uniforms },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      uniform float uPlaneY;
      void main() {
        vP = position.xz;
        gl_Position = projectionMatrix * viewMatrix * vec4( position.x, uPlaneY, position.z, 1.0 );
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uHi;
      uniform float uScanOn;
      uniform float uPx;
      uniform float uTime;
      uniform float uRadius;
      varying vec2 vP;
      void main() {
        if ( uScanOn <= 0.0 ) discard;
        float r = length( vP );
        vec2 dir = vP / max( r, 1e-5 );
        vec2 tan_ = vec2( -dir.y, dir.x );
        vec2 dx = dFdx( vP );
        vec2 dy = dFdy( vP );
        float fwr = max( length( vec2( dot( dx, dir ), dot( dy, dir ) ) ), 1e-6 );
        float fwt = max( length( vec2( dot( dx, tan_ ), dot( dy, tan_ ) ) ), 1e-6 );
        float rim = clamp( 0.7 * uPx + 0.5 - abs( r - uRadius ) / fwr, 0.0, 1.0 );
        float inner = clamp( 0.35 * uPx + 0.5 - abs( r - uRadius * 0.955 ) / fwr, 0.0, 1.0 );
        float ang = atan( vP.y, vP.x );
        // tick marks every five degrees, longer every thirty
        float t = ang / 6.28318 * 72.0;
        float dt = abs( t - floor( t + 0.5 ) ) / 72.0 * 6.28318 * r;
        float long_ = 1.0 - step( 0.5, mod( floor( t + 0.5 ) + 72.0, 6.0 ) );
        float len = mix( 0.03, 0.075, long_ ) * uRadius;
        float tick = clamp( 0.38 * uPx + 0.5 - dt / fwt, 0.0, 1.0 ) * step( uRadius * 0.955 - len, r ) * step( r, uRadius * 0.955 );
        float disc = 1.0 - smoothstep( uRadius - fwr, uRadius + fwr, r );
        float fill = disc * mix( 0.014, 0.05, smoothstep( 0.25, 1.0, r / uRadius ) );
        // a brighter arc that keeps turning: the scan is live
        float sweep = pow( max( 0.0, cos( ang - uTime * 0.7 ) ), 8.0 );
        float a = max( max( rim * mix( 0.55, 1.0, sweep ), inner * 0.32 ), max( tick * mix( 0.3, 0.75, long_ ), fill + disc * sweep * 0.03 ) );
        gl_FragColor = vec4( uHi, a * uScanOn );
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    /** `uRadius`: the ring's radius in metres. */
    uniforms,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ------------------------------------------------------------------ */
/* Sealing pass and dust                                                */
/* ------------------------------------------------------------------ */

/**
 * One triangle over the whole view that writes alpha = 1 into every sample a
 * living surface covered (marked in the stencil buffer). After it, cut-out
 * edges are exact premultiplied coverage and blend cleanly over the page.
 */
export function createSeal() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mat = new THREE.ShaderMaterial({
    vertexShader: "void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }",
    fragmentShader: "void main() { gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 ); }",
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.ZeroFactor,
    stencilWrite: true,
    stencilWriteMask: 0,
    stencilFunc: THREE.EqualStencilFunc,
    stencilRef: 1,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export interface Glow {
  mesh: THREE.Mesh;
  uniforms: {
    /** Centre and half size, in clip space. */
    uCenter: { value: THREE.Vector2 };
    uRadius: { value: THREE.Vector2 };
    uColor: { value: THREE.Color };
    uStrength: { value: number };
  };
  dispose(): void;
}

/**
 * Lamp light caught in the air behind the plant: a wide, very soft pool of
 * light added to the page. It sits behind everything, writes no alpha and is
 * dithered, so it never shows an edge or a band.
 */
export function createGlow(): Glow {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const uniforms = {
    uCenter: { value: new THREE.Vector2(0, 0) },
    uRadius: { value: new THREE.Vector2(0.5, 0.5) },
    uColor: { value: new THREE.Color(0.6, 0.86, 0.42) },
    uStrength: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform vec2 uCenter;
      uniform vec2 uRadius;
      varying vec2 vP;
      void main() {
        vP = position.xy;
        // As far back as the depth buffer goes: the plant and the soil hide it.
        gl_Position = vec4( uCenter + position.xy * uRadius, 0.99995, 1.0 );
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec2 vP;
      void main() {
        float d2 = dot( vP, vP );
        if ( d2 >= 1.0 ) discard;
        float a = ( exp( -d2 * 3.4 ) - 0.0334 ) * uStrength;
        float n = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        vec3 c = uColor * a;
        c += ( n - 0.5 ) / 255.0 * min( 1.0, a * 400.0 );
        gl_FragColor = vec4( max( c, 0.0 ), 0.0 );
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export interface Dust {
  points: THREE.Points;
  uniforms: {
    uTime: { value: number };
    uDust: { value: number };
    uScale: { value: number };
    uPx: { value: number };
    uColor: { value: THREE.Color };
    /** 0: pure light added to the page (dark pages), 1: a solid speck over it (light pages). */
    uSolid: { value: number };
  };
  dispose(): void;
}

export function createDust(): Dust {
  const COUNT = 96;
  const r = mulberry(1987);
  const pos = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT * 4);
  for (let i = 0; i < COUNT; i++) {
    const a = r() * Math.PI * 2;
    const rad = 0.03 + Math.sqrt(r()) * 0.3;
    pos[i * 3] = Math.cos(a) * rad;
    pos[i * 3 + 1] = r();
    pos[i * 3 + 2] = Math.sin(a) * rad;
    seed[i * 4] = r();
    seed[i * 4 + 1] = 0.0006 + r() * r() * 0.0021; // diameter, metres
    seed[i * 4 + 2] = 0.5 + r();
    seed[i * 4 + 3] = 0.3 + r() * 0.7;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.15, 0), 0.6);
  const uniforms = {
    uTime: { value: 0 },
    uDust: { value: 0 },
    uScale: { value: 1000 },
    uPx: { value: 1 },
    uColor: { value: new THREE.Color(1.0, 0.93, 0.8) },
    uSolid: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uDust;
      uniform float uScale;
      uniform float uPx;
      varying float vAlpha;
      varying float vCore;
      void main() {
        vec3 p = position;
        // Motes rise very slowly through a column of air and start again at the bottom.
        float h = fract( p.y + uTime * 0.006 * aSeed.z );
        p.y = -0.03 + h * 0.44;
        p.x += sin( uTime * 0.13 * aSeed.z + aSeed.x * 6.28 ) * 0.018;
        p.z += cos( uTime * 0.11 * aSeed.z + aSeed.x * 4.1 ) * 0.018;
        vec4 mv = viewMatrix * vec4( p, 1.0 );
        float dist = -mv.z;
        float size = aSeed.y * uScale / max( dist, 0.01 );
        // Each mote is drawn as a soft disc a little larger than itself.
        float shown = clamp( size * 1.6, 2.5 * uPx, 40.0 * uPx );
        gl_PointSize = shown;
        // A mote too small or too large for its sprite keeps its light, not its size.
        float energy = min( 1.0, ( size * size * 2.56 ) / ( shown * shown ) );
        float big = smoothstep( 9.0 * uPx, 34.0 * uPx, shown );
        vCore = mix( 0.55, 0.05, big );
        float twinkle = 0.7 + 0.3 * sin( uTime * 0.7 * aSeed.z + aSeed.x * 40.0 );
        vAlpha = uDust * 0.5 * aSeed.w * twinkle * mix( 1.0, 0.22, big ) * max( energy, 0.1 )
          * smoothstep( 0.0, 0.08, h ) * ( 1.0 - smoothstep( 0.9, 1.0, h ) )
          * smoothstep( 0.04, 0.12, dist );
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uSolid;
      varying float vAlpha;
      varying float vCore;
      void main() {
        float d = length( gl_PointCoord - 0.5 ) * 2.0;
        // A bright core in a soft halo: light caught on a speck, never a hard dot.
        float a = ( 1.0 - smoothstep( 0.0, 1.0, d ) );
        a = min( 1.0, a * a * mix( 1.0, 2.2, vCore * ( 1.0 - smoothstep( 0.0, 0.5, d ) ) ) * vAlpha );
        gl_FragColor = vec4( uColor * a, a * uSolid );
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    // Premultiplied. With no alpha it is pure light: it adds to the page behind
    // the canvas and never darkens it. With alpha it sits over the page, which
    // is what a mote in daylight in front of a pale wall does.
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    toneMapped: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return {
    points,
    uniforms,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
