// Draws land as dots. One idea runs through the pages: every dot is a tree.
// Everything here is computed at build time and is the same on every build.

export function rng(seed) {
  let s = 2166136261;
  for (const c of String(seed)) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(rand, size) {
  const n = 24, g = Array.from({ length: n * n }, rand);
  const at = (x, y) => g[(((y % n) + n) % n) * n + (((x % n) + n) % n)];
  const ease = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    x /= size; y /= size;
    const x0 = Math.floor(x), y0 = Math.floor(y), u = ease(x - x0), v = ease(y - y0);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * u;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * u;
    return a + (b - a) * v - 0.5;
  };
}

// Contour lines of a height field, returned as polylines with their level (0 to 1).
function contours(height, w, h, cell, levels) {
  const nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1, z = new Float64Array(nx * ny);
  let min = Infinity, max = -Infinity;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = height(i * cell, j * cell);
    z[j * nx + i] = v; if (v < min) min = v; if (v > max) max = v;
  }
  const lines = [];
  for (let k = 1; k < levels; k++) {
    const level = min + ((max - min) * k) / levels, points = new Map(), links = new Map();
    const cross = (i, j, vertical) => {
      const id = (vertical ? nx * ny : 0) + j * nx + i;
      if (!points.has(id)) {
        const a = z[j * nx + i], b = vertical ? z[(j + 1) * nx + i] : z[j * nx + i + 1], t = (level - a) / (b - a);
        points.set(id, vertical ? [i * cell, (j + t) * cell] : [(i + t) * cell, j * cell]);
      }
      return id;
    };
    const link = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) (links.get(p) ?? links.set(p, []).get(p)).push(q); };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = z[j * nx + i] > level, b = z[j * nx + i + 1] > level, c = z[(j + 1) * nx + i + 1] > level, d = z[(j + 1) * nx + i] > level;
      const top = () => cross(i, j, false), right = () => cross(i + 1, j, true), bottom = () => cross(i, j + 1, false), left = () => cross(i, j, true);
      switch ((a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0)) {
        case 1: case 14: link(left(), bottom()); break;
        case 2: case 13: link(bottom(), right()); break;
        case 3: case 12: link(left(), right()); break;
        case 4: case 11: link(top(), right()); break;
        case 6: case 9: link(top(), bottom()); break;
        case 7: case 8: link(left(), top()); break;
        case 5: link(left(), top()); link(bottom(), right()); break;
        case 10: link(left(), bottom()); link(top(), right()); break;
      }
    }
    const seen = new Set();
    const walk = (start) => {
      const line = [points.get(start)]; seen.add(start);
      let at = start, next = links.get(start).find((q) => !seen.has(q));
      while (next !== undefined) { line.push(points.get(next)); seen.add(next); at = next; next = links.get(at).find((q) => !seen.has(q)); }
      if (line.length > 2 && links.get(at).includes(start)) line.push(points.get(start));
      if (line.length > 3) lines.push({ level: k / levels, line });
    };
    for (const [id, l] of links) if (l.length === 1 && !seen.has(id)) walk(id);
    for (const id of links.keys()) if (!seen.has(id)) walk(id);
  }
  return lines;
}

// Exactly `count` dots, spaced evenly along the contour lines, like rows planted across a slope.
export function terrain({ w, h, seed, hills, levels = 24, count, cell = 6, rough = 0.1, roughSize = 170, keep = () => true }) {
  const rand = rng(seed), n1 = valueNoise(rand, roughSize), n2 = valueNoise(rand, roughSize / 2.3);
  const height = (x, y) => {
    let v = rough * (n1(x, y) + 0.5 * n2(x, y));
    for (const { x: hx, y: hy, rx, ry, h: hh, turn = 0 } of hills) {
      const c = Math.cos(turn), s = Math.sin(turn), dx = x - hx, dy = y - hy, u = (dx * c + dy * s) / rx, t = (dy * c - dx * s) / ry;
      v += hh * Math.exp(-(u * u + t * t));
    }
    return v;
  };
  const lines = contours(height, w, h, cell, levels), step = 0.5;
  const steps = (emit) => {
    for (const { level, line } of lines) for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / step));
      for (let k = 0; k < n; k++) { const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; if (keep(x, y)) emit(x, y, level, len / n); }
    }
  };
  let total = 0; steps((x, y, l, d) => { total += d; });
  const gap = total / count, dots = []; let due = gap / 2;
  steps((x, y, l, d) => { due += d; if (due >= gap) { due -= gap; dots.push([x, y, l]); } });
  while (dots.length > count) dots.splice(Math.floor(rand() * dots.length), 1);
  while (dots.length < count) { const p = dots[Math.floor(rand() * dots.length)]; dots.push([p[0] + 2, p[1] + 2, p[2]]); }
  return { dots, gap };
}

const inside = (x, y, ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
export const contains = (geometry, x, y) => {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some(([outer, ...holes]) => inside(x, y, outer) && !holes.some((r) => inside(x, y, r)));
};

// A country or region as an even grid of dots, in degrees.
export function mapDots(features, [west, south, east, north], gap) {
  const out = []; let row = 0;
  for (let y = north; y >= south; y -= gap * 0.866, row++)
    for (let x = west + (row % 2 ? gap / 2 : 0); x <= east; x += gap) {
      const f = features.find((g) => contains(g.geometry, x, y));
      if (f) out.push([x, y, f.properties.name]);
    }
  return out;
}

// Dots as one tiny path: a zero-length line with round ends is a dot.
export const path = (dots, d = 0) => dots.map(([x, y]) => `M${+x.toFixed(d)} ${+y.toFixed(d)}h0`).join('');
