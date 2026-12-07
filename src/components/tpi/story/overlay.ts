/**
 * Everything that is drawn over or behind the stage and has to follow it:
 * the night below the scan line, the ruler and the tip, leader lines from the
 * plant to the cards, the viewfinder corners, the tone of small labels the
 * scan line passes, the quotation, the lift-off of the name and the figures.
 *
 * `frame()` runs after every drawn frame of the 3D stage (it needs the plant's
 * position on screen), `values()` on every step of the film. Both only write
 * what has changed.
 */
import { storyUi } from "@/lib/tpi-story";
import type { Anchor, AnchorName, FrameInfo, StageState } from "../stage/types";
import { chartShare, chartX, chartY, readingFor, type Reading } from "./chart";
import type { FilmValues, Layout } from "./timeline";

type Box = { l: number; t: number; r: number; b: number; cx: number; cy: number; w: number; h: number };
type Mark = { x: number; y: number; dir: "h" | "v" };
type Leader = { g: SVGGElement; paths: SVGPathElement[]; mark: SVGRectElement; ring: SVGCircleElement; dot: SVGCircleElement; on: boolean };
type FlyWord = { el: HTMLElement; a: Box; b: Box; right: boolean; last: string };

export interface Overlay {
  /** Read sizes and positions again (after a resize or a change of layout). */
  measure(layout: Layout): void;
  /** After a drawn frame of the stage. */
  frame(info: FrameInfo): void;
  /** Without a stage: only the scan line's position (CSS px from the top) is given. */
  flat(scanY: number): void;
  /** On every step of the film. */
  values(): void;
  /** The circle's edge and the dot the plant has become. */
  handover(x: number, y: number, r: number, ring: number, land: number): void;
  /** The stage colour has changed: tones have to be worked out again. */
  restage(): void;
  /** Where the scan line was on the last frame, CSS px from the top. */
  scanY(): number;
  /** True when the name's lift-off could be measured. */
  canFly(): boolean;
  size(): { w: number; h: number };
}

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const TRACE_ANCHORS: AnchorName[] = ["site", "leaf", "plot", "ledger"];

/** How far left of the stem the ruler stands, in metres: clear of the leaves at every age. */
const rulerOff = (growth: number) => 0.06 + 0.024 * clamp((growth - 0.36) / 0.3);

export function createOverlay(o: { root: HTMLElement; pin: HTMLElement; v: FilmValues; base: StageState }): Overlay {
  const { root, pin, v, base } = o;
  const one = <T extends Element>(sel: string) => root.querySelector<T>(sel);
  const all = <T extends Element>(sel: string) => Array.from(root.querySelectorAll<T>(sel));

  let W = pin.clientWidth;
  let H = pin.clientHeight;
  let layout: Layout = "wide";
  let lastScan = NaN;
  let scanNow = -2;

  /* ------------------------------ Elements ------------------------------ */

  const night = one<HTMLElement>(".tps-night");
  const grads = all<SVGLinearGradientElement>('.tps-svg linearGradient[data-grad="1"]');
  const rulerGrads = all<SVGLinearGradientElement>('.tps-svg linearGradient[data-grad="ruler"]');
  const stops = all<SVGStopElement>(".tps-svg stop");
  const claimsX = all<HTMLElement>(".tps-claims__x");

  const ov = one<SVGGElement>(".tps-ov");
  const rulers = all<SVGGElement>(".tps-ruler");
  const rulerMains = all<SVGLineElement>(".tps-ruler__main");
  const ticks = all<SVGLineElement>(".tps-ruler [data-tick]").map((el) => ({ el, t: Number(el.dataset.tick) }));
  const labels = all<SVGTextElement>(".tps-ov text[data-rl]").map((el) => ({ el, t: Number(el.dataset.rl) }));
  const datums = all<SVGLineElement>(".tps-datum");
  const tipLines = all<SVGLineElement>(".tps-tipline");
  const tipRing = one<SVGCircleElement>(".tps-tipring");
  const tipDot = one<SVGCircleElement>(".tps-tipdot");
  const tipText = one<SVGTextElement>(".tps-tiptext");
  const unit = one<SVGTextElement>(".tps-unit");

  const leaderOf = (name: string): Leader | null => {
    const g = one<SVGGElement>(`.tps-leader[data-l="${name}"]`);
    const paths = g ? Array.from(g.querySelectorAll("path")) : [];
    const mark = g?.querySelector("rect");
    const ring = g?.querySelector<SVGCircleElement>('circle[data-p="ring"]');
    const dot = g?.querySelector<SVGCircleElement>('circle[data-p="dot"]');
    return g && paths.length && mark && ring && dot ? { g, paths, mark, ring, dot, on: false } : null;
  };
  const leaders = { plant: leaderOf("plant"), trace: leaderOf("trace"), grow: leaderOf("grow") };
  const brackets = one<SVGGElement>(".tps-brackets");
  const corners = all<SVGPathElement>(".tps-brackets path");
  const ringEl = one<SVGCircleElement>(".tps-ring");
  const landEl = one<SVGCircleElement>(".tps-land");

  const quoteWords = all<HTMLElement>(".tps-quote .tpi-ch").map((el) => ({ el, name: el.dataset.nw === "1", accent: el.querySelector<HTMLElement>(".tps-nw__a"), last: "", lastA: "" }));
  const flyEls = all<HTMLElement>(".tps-fly > span");
  let fly: FlyWord[] = [];
  let flyScale = 0.3;
  let flySize = 100;

  const readEls = {
    day: one<HTMLElement>('.tps-readout [data-r="day"]'),
    h: one<HTMLElement>('.tps-readout [data-r="h"]'),
    n: one<HTMLElement>('.tps-readout [data-r="n"]'),
    unit: one<HTMLElement>('.tps-readout [data-r="unit"]'),
    gh: one<HTMLElement>('.tps-figs [data-g="height"]'),
    gd: one<HTMLElement>('.tps-figs [data-g="days"]'),
    gl: one<HTMLElement>('.tps-figs [data-g="leaves"]'),
    line: one<SVGPathElement>(".tps-chart__line"),
    dot: one<SVGCircleElement>(".tps-chart__dot"),
  };

  /** Small labels the scan line passes: each takes the ink of the surface behind it. */
  let flips: { el: HTMLElement; y: number }[] = [];
  let cards: Partial<Record<"plant" | "trace" | "grow", Box>> = {};
  let stepBoxes: Box[] = [];

  const boxOf = (el: Element, origin: DOMRect): Box => {
    const r = el.getBoundingClientRect();
    const l = r.left - origin.left;
    const t = r.top - origin.top;
    return { l, t, r: l + r.width, b: t + r.height, cx: l + r.width / 2, cy: t + r.height / 2, w: r.width, h: r.height };
  };
  const text = (el: Element | null, s: string) => {
    if (!el) return;
    const node = el.firstChild;
    if (node && node.nodeType === 3) {
      if (node.nodeValue !== s) node.nodeValue = s;
    } else el.textContent = s;
  };

  /* ------------------------------ Measuring ------------------------------ */

  function measure(next: Layout) {
    layout = next;
    W = pin.clientWidth;
    H = pin.clientHeight;
    const origin = pin.getBoundingClientRect();
    for (const g of grads) g.setAttribute("y2", String(H));

    cards = {};
    for (const name of ["plant", "trace", "grow"] as const) {
      const el = one(`.tps-card[data-ch="${name}"]`);
      if (el) cards[name] = boxOf(el, origin);
    }
    stepBoxes = all(".tps-step").map((el) => boxOf(el, origin));

    flips = all<HTMLElement>(".tps-hud [data-tone], .tps-head, .tps-skip, .tps-hint").map((el) => ({ el, y: boxOf(el, origin).cy }));

    // The lines of the headline rise one after the other.
    const words = all<HTMLElement>(".tps-h1 .tps-w");
    let line = -1;
    let top = -1e9;
    for (const w of words) {
      if (w.offsetTop > top + 4) {
        line++;
        top = w.offsetTop;
      }
      w.style.setProperty("--l", String(line));
    }

    // The name's lift-off: from its three words in the quotation to the three words of the first claim.
    for (const x of claimsX) x.style.transform = "none";
    const from = all<HTMLElement>(".tps-quote .tpi-ch[data-nw]");
    const to = all<HTMLElement>('.tps-claim[data-claim="plant"] [data-cw]');
    const quote = one<HTMLElement>(".tps-quote");
    const claim = one<HTMLElement>('.tps-claim[data-claim="plant"]');
    fly = [];
    if (quote && claim && flyEls.length === 2 && from.length >= 2 && to.length === from.length) {
      flySize = parseFloat(getComputedStyle(claim).fontSize) || 100;
      flyScale = (parseFloat(getComputedStyle(quote).fontSize) || 30) / flySize;
      // Two travellers: the first word alone, the rest of the name as one piece.
      const span = (els: HTMLElement[]): Box => {
        const first = boxOf(els[0], origin);
        const last = boxOf(els[els.length - 1], origin);
        return { ...first, r: last.r, w: last.r - first.l, cx: (first.l + last.r) / 2 };
      };
      fly = flyEls.map((el, i) => ({
        el,
        a: i ? span(from.slice(1)) : boxOf(from[0], origin),
        b: i ? span(to.slice(1)) : boxOf(to[0], origin),
        right: el.dataset.side === "right",
        last: "",
      }));
      if (fly.some((f) => f.a.w < 2 || f.b.w < 2)) fly = [];
    }

    lastScan = NaN;
    lastTop = NaN;
    lastRead = null;
    follow = NaN;
  }

  /* ----------------------- The scan line and the inks ---------------------- */

  function paintScan(y0: number) {
    const y = clamp(y0, -2, H + 2);
    scanNow = y;
    if (Math.abs(y - lastScan) < 0.05) return;
    lastScan = y;
    if (night) {
      const gone = y >= H;
      night.style.visibility = gone ? "hidden" : "visible";
      if (!gone) night.style.clipPath = y <= 0 ? "inset(0px 0px 0px 0px)" : `inset(${y.toFixed(1)}px 0px 0px 0px)`;
    }
    const at = clamp(y / H).toFixed(4);
    for (const s of stops) s.setAttribute("offset", at);
    const cream = pin.dataset.stage === "cream";
    for (const f of flips) {
      const tone = cream && y > f.y ? "light" : "dark";
      if (f.el.dataset.tone !== tone) f.el.dataset.tone = tone;
    }
    const tone = cream && y > H * 0.5 ? "light" : "dark";
    if (pin.dataset.tone !== tone) pin.dataset.tone = tone;
  }

  /* ------------------------------- The ruler ------------------------------ */

  let ovOn = false;
  let lastTop = NaN;
  let lastRead: Reading | null = null;
  let lastGrowth = NaN;
  const reading = () => {
    if (!lastRead || base.growth !== lastGrowth) {
      lastGrowth = base.growth;
      lastRead = readingFor(base.growth);
    }
    return lastRead;
  };

  function drawRuler(info: FrameInfo) {
    if (!ov || !rulers.length) return;
    const a = v.overlay;
    if (a <= 0.002) {
      if (ovOn) ov.setAttribute("opacity", "0");
      ovOn = false;
      return;
    }
    ovOn = true;
    ov.setAttribute("opacity", a.toFixed(3));

    const ppm = info.pxPerMeter;
    const ppcm = ppm / 100;
    const collar = info.anchors.collar;
    const tip = info.anchors.tip;
    const gy = info.groundY;
    const rx = collar.x - rulerOff(base.growth) * ppm;
    const r = reading();
    const top = Math.min(30, r.cm + 2.4);

    const place = `translate(${rx.toFixed(1)} ${gy.toFixed(1)}) scale(1 ${ppcm.toFixed(3)})`;
    for (const g of rulers) g.setAttribute("transform", place);
    // The same split at the scan line, expressed in the ruler's own units.
    const y1 = (-gy / ppcm).toFixed(3);
    const y2 = ((H - gy) / ppcm).toFixed(3);
    for (const g of rulerGrads) {
      g.setAttribute("y1", y1);
      g.setAttribute("y2", y2);
    }
    if (top !== lastTop) {
      lastTop = top;
      for (const m of rulerMains) m.setAttribute("y2", (-top).toFixed(2));
      for (const t of ticks) t.el.style.opacity = clamp(top - t.t + 0.4).toFixed(2);
    }
    const step = ppcm * 5 >= 26 ? 5 : 10;
    for (const l of labels) {
      const y = gy - l.t * ppcm;
      const show = l.t <= top - 0.5 && l.t % step === 0 && y > 8 && y < H - 4;
      l.el.style.opacity = show ? "1" : "0";
      if (show) {
        l.el.setAttribute("x", (rx - 15).toFixed(1));
        l.el.setAttribute("y", (y + 3.6).toFixed(1));
      }
    }
    if (unit) {
      unit.setAttribute("x", (rx - 15).toFixed(1));
      unit.setAttribute("y", (gy - top * ppcm - 7).toFixed(1));
    }
    for (const datum of datums) {
      datum.setAttribute("x1", (rx - 12).toFixed(1));
      datum.setAttribute("x2", (collar.x + 0.09 * ppm).toFixed(1));
      datum.setAttribute("y1", gy.toFixed(1));
      datum.setAttribute("y2", gy.toFixed(1));
    }
    const tipOn = info.height > 0.01 && tip.y > 4 && tip.y < H + 40;
    for (const el of [...tipLines, tipRing, tipDot, tipText]) if (el) el.style.opacity = tipOn ? "1" : "0";
    if (tipOn) {
      for (const tipLine of tipLines) {
        tipLine.setAttribute("x1", rx.toFixed(1));
        tipLine.setAttribute("x2", (tip.x - 13).toFixed(1));
        tipLine.setAttribute("y1", tip.y.toFixed(1));
        tipLine.setAttribute("y2", tip.y.toFixed(1));
      }
      for (const c of [tipRing, tipDot]) {
        c?.setAttribute("cx", tip.x.toFixed(1));
        c?.setAttribute("cy", tip.y.toFixed(1));
      }
      if (tipText) {
        tipText.setAttribute("x", (rx + 9).toFixed(1));
        tipText.setAttribute("y", (tip.y - 8).toFixed(1));
        text(tipText, `${r.cm.toFixed(1)} ${storyUi.ruler.unit}`);
      }
    }
  }

  /* ----------------------------- Leader lines ----------------------------- */

  function markFor(name: "plant" | "trace" | "grow", y: number): Mark | null {
    const c = cards[name];
    if (!c || c.w < 4) return null;
    // Under the plant the card's top edge is the nearest: the line comes down on the right, clear of the ruler.
    if (layout === "tall") return { x: c.r - 30, y: c.t, dir: "v" };
    if (name === "trace") {
      const s = stepBoxes[Math.round(clamp(v.traceAt, 0, 3))];
      return { x: c.l, y: s ? s.cy : c.t + 30, dir: "h" };
    }
    // On the card's edge, at the height of the point it speaks about (as far as the edge reaches).
    return { x: c.l, y: clamp(y, c.t + 28, c.b - 28), dir: "h" };
  }

  function drawLeader(l: Leader | null, a: Anchor | null, m: Mark | null, amount: number) {
    if (!l) return;
    if (amount <= 0.002 || !a || !m || !a.visible) {
      if (l.on) l.g.setAttribute("opacity", "0");
      l.on = false;
      return;
    }
    l.on = true;
    l.g.setAttribute("opacity", clamp(amount * 4).toFixed(3));
    const dx = m.x - a.x;
    const dy = m.y - a.y;
    const sx = Math.sign(dx) || 1;
    const sy = Math.sign(dy) || 1;
    const k = 6.5 / Math.SQRT2;
    let d: string;
    if (m.dir === "h") {
      // 45 degrees away from the point, then level to the card's edge.
      const run = Math.min(Math.abs(dy), Math.abs(dx) * 0.7);
      d = `M${(a.x + sx * k).toFixed(1)} ${(a.y + sy * k).toFixed(1)} L${(a.x + sx * run).toFixed(1)} ${(a.y + sy * run).toFixed(1)} L${(a.x + sx * run).toFixed(1)} ${m.y.toFixed(1)} L${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
      if (Math.abs(dy) <= Math.abs(dx) * 0.7) d = `M${(a.x + sx * k).toFixed(1)} ${(a.y + sy * k).toFixed(1)} L${(a.x + sx * run).toFixed(1)} ${m.y.toFixed(1)} L${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
    } else {
      const run = Math.min(Math.abs(dx), Math.abs(dy) * 0.7);
      d = `M${(a.x + sx * k).toFixed(1)} ${(a.y + sy * k).toFixed(1)} L${m.x.toFixed(1)} ${(a.y + sy * run).toFixed(1)} L${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
      if (Math.abs(dx) > Math.abs(dy) * 0.7) d = `M${(a.x + sx * k).toFixed(1)} ${(a.y + sy * k).toFixed(1)} L${(a.x + sx * run).toFixed(1)} ${(a.y + sy * run).toFixed(1)} L${m.x.toFixed(1)} ${(a.y + sy * run).toFixed(1)} L${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
    }
    const off = (1 - clamp((amount - 0.08) / 0.8)).toFixed(4);
    for (const path of l.paths) {
      path.setAttribute("d", d);
      path.style.strokeDashoffset = off;
    }
    l.mark.setAttribute("transform", `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`);
    l.mark.style.opacity = clamp((amount - 0.82) / 0.18).toFixed(2);
    for (const c of [l.ring, l.dot]) {
      c.setAttribute("cx", a.x.toFixed(1));
      c.setAttribute("cy", a.y.toFixed(1));
    }
  }

  let bracketsOn = false;
  function drawBrackets(info: FrameInfo) {
    if (!brackets || corners.length < 4) return;
    const b = v.brackets;
    if (b <= 0.002) {
      if (bracketsOn) brackets.setAttribute("opacity", "0");
      bracketsOn = false;
      return;
    }
    bracketsOn = true;
    brackets.setAttribute("opacity", b.toFixed(3));
    const pad = 16 + (1 - b) * 22;
    const len = 18;
    const l = Math.max(8, info.box.left - pad);
    const t = Math.max(8, info.box.top - pad);
    const r = Math.min(W - 8, info.box.right + pad);
    const bt = Math.min(H - 8, info.box.bottom + pad * 0.6);
    const f = (n: number) => n.toFixed(1);
    corners[0].setAttribute("d", `M${f(l)} ${f(t + len)}V${f(t)}H${f(l + len)}`);
    corners[1].setAttribute("d", `M${f(r - len)} ${f(t)}H${f(r)}V${f(t + len)}`);
    corners[2].setAttribute("d", `M${f(r)} ${f(bt - len)}V${f(bt)}H${f(r - len)}`);
    corners[3].setAttribute("d", `M${f(l + len)} ${f(bt)}H${f(l)}V${f(bt - len)}`);
  }

  function frame(info: FrameInfo) {
    paintScan(info.scanY);
    drawRuler(info);
    const a = info.anchors;
    drawLeader(leaders.plant, a.collar, markFor("plant", a.collar.y - 34), v.hot);
    drawLeader(leaders.trace, a[TRACE_ANCHORS[Math.round(clamp(v.traceAt, 0, 3))]], markFor("trace", 0), v.traceLead);
    drawLeader(leaders.grow, a.tip, markFor("grow", a.tip.y), v.growLead);
    drawBrackets(info);
  }

  function flat(scanY: number) {
    paintScan(scanY);
    if (ovOn && ov) ov.setAttribute("opacity", "0");
    ovOn = false;
    drawLeader(leaders.plant, null, null, 0);
    drawLeader(leaders.trace, null, null, 0);
    drawLeader(leaders.grow, null, null, 0);
    if (bracketsOn && brackets) brackets.setAttribute("opacity", "0");
    bracketsOn = false;
  }

  /* --------------------- What follows the film's values -------------------- */

  let follow = NaN;
  let shownRead: Reading | null = null;

  function values() {
    // The claims stay behind the plant when the camera places it off centre.
    const fx = Math.round(base.shiftX * W * 10) / 10;
    if (fx !== follow) {
      follow = fx;
      for (const x of claimsX) x.style.transform = `translate3d(${fx}px,0,0)`;
    }

    // The quotation: words light up one after the other, then all but the name step back.
    const n = quoteWords.length;
    const lifted = v.fly > 0.0005;
    quoteWords.forEach((w, i) => {
      const lit = clamp(v.lit * (n + 3) - i);
      let a = 0.2 + 0.8 * lit;
      if (w.name) a = lifted ? 0 : a;
      else a *= 1 - 0.66 * v.dim;
      const s = a.toFixed(3);
      if (s !== w.last) {
        w.last = s;
        w.el.style.opacity = s;
      }
      if (w.accent) {
        const sa = v.dim.toFixed(3);
        if (sa !== w.lastA) {
          w.lastA = sa;
          w.accent.style.opacity = sa;
        }
      }
    });

    // The name leaves the line: each word travels and grows into its place in the claim.
    if (fly.length) {
      fly.forEach((f, i) => {
        const e = clamp(v.fly * 1.12 - 0.06 * i);
        const s = mix(flyScale, 1, e);
        const x = f.right ? mix(f.a.r, f.b.r, e) : mix(f.a.l, f.b.l, e);
        const y = mix(f.a.cy, f.b.cy, e) - (flySize * s) / 2;
        const t = `translate3d(${(x + follow * e).toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`;
        if (t === f.last) return;
        f.last = t;
        f.el.style.transform = t;
        f.el.style.letterSpacing = `${mix(-0.028, -0.05, e).toFixed(4)}em`;
        if (i === 0) {
          // "then" becomes "Then" and takes the colour of the claim's first line.
          const [low, cap] = Array.from(f.el.children) as HTMLElement[];
          const c = clamp((e - 0.35) / 0.3);
          if (low) low.style.opacity = (1 - c).toFixed(3);
          if (cap) cap.style.opacity = c.toFixed(3);
          f.el.style.color = `color-mix(in srgb, var(--tpi-text) ${(e * 100).toFixed(1)}%, var(--tpi-accent))`;
        } else {
          f.el.style.fontWeight = String(Math.round(mix(500, 800, e)));
          f.el.style.color = "var(--tpi-accent)";
        }
      });
    }

    // Figures: the readout, the card and the chart all read the same plant.
    const r = reading();
    if (r !== shownRead) {
      shownRead = r;
      text(readEls.day, String(r.day).padStart(3, "0"));
      text(readEls.h, r.cm.toFixed(1));
      text(readEls.n, String(r.leaves));
      text(readEls.unit, r.leaves === 1 ? storyUi.readout.leaf : storyUi.readout.leaves);
      text(readEls.gh, r.cm.toFixed(1));
      text(readEls.gd, String(r.day));
      text(readEls.gl, String(r.leaves));
      if (readEls.line) readEls.line.style.strokeDashoffset = (1 - chartShare(r.day)).toFixed(4);
      if (readEls.dot) {
        readEls.dot.setAttribute("cx", chartX(r.day).toFixed(1));
        readEls.dot.setAttribute("cy", chartY(r.cm).toFixed(1));
      }
    }
  }

  let ringOn = false;
  let landOn = false;
  function handover(x: number, y: number, r: number, ring: number, land: number) {
    if (ringEl) {
      if (ring > 0.002 && r > 0.5) {
        ringOn = true;
        ringEl.setAttribute("cx", x.toFixed(1));
        ringEl.setAttribute("cy", y.toFixed(1));
        ringEl.setAttribute("r", r.toFixed(1));
        ringEl.setAttribute("opacity", ring.toFixed(3));
      } else if (ringOn) {
        ringOn = false;
        ringEl.setAttribute("opacity", "0");
      }
    }
    if (landEl) {
      if (land > 0.002) {
        landOn = true;
        landEl.setAttribute("cx", x.toFixed(1));
        landEl.setAttribute("cy", y.toFixed(1));
        landEl.setAttribute("opacity", land.toFixed(3));
      } else if (landOn) {
        landOn = false;
        landEl.setAttribute("opacity", "0");
      }
    }
  }

  return {
    measure,
    frame,
    flat,
    values,
    handover,
    restage: () => {
      lastScan = NaN;
      paintScan(scanNow);
    },
    scanY: () => scanNow,
    canFly: () => fly.length > 0,
    size: () => ({ w: W, h: H }),
  };
}
