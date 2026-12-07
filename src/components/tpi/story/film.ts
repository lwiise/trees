/**
 * The wiring of the film: scroll position in, pictures out.
 *
 *  scroll  ->  position in vh  ->  the timeline (`timeline.ts`) writes the
 *  wanted stage state and the film's values  ->  this file hands them to the
 *  3D stage, works out the scan line, the hand-over and the fixed interface
 *  ->  the stage draws  ->  `overlay.ts` draws over it.
 *
 * It also runs the first second (loading layer, the drawn sapling coming to
 * life), the stills path when there is no 3D, reduced motion, the drag that
 * turns the plant, and the circle that opens the next section.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { storyBeats, storyChips } from "@/lib/tpi-story";
import { scrollToTarget, setTone, shell } from "../shell/store";
import { STAGE_PRESET_NAMES, stagePresets, type StagePreset, type StagePresetName } from "../stage/presets";
import { DEFAULT_STATE, STAGE, STATE_KEYS } from "../stage/spec";
import type { FrameInfo, Stage, StageState } from "../stage/types";
import { createOverlay } from "./overlay";
import { AT, buildTimeline, makeValues, type Layout } from "./timeline";

export type { Layout } from "./timeline";

gsap.registerPlugin(ScrollTrigger);

/** Where the navigation's "How it works" lands, in vh: the first chapter, settled. */
export const HOW_AT = 270;

/** The film in vh. Under reduced motion there is no hand-over, so it ends at the last chapter. */
const BUDGET = 720;
const BUDGET_CALM = 620;
/** Reduced motion: no film, a few settled pictures. Where each begins (vh of scroll) and which moment of the film it shows. */
const CALM = [
  { from: 0, at: 0 },
  { from: 60, at: 190 },
  { from: 215, at: 290 },
  { from: 350, at: 466 },
  { from: 480, at: 560 },
  { from: 560, at: 612 },
];
/** Stills: from here the picture behind the text is a daylight one. */
const STILL_DAY = 503;
/** The fixed interface sits this many CSS px from the top (see shell/zone.ts). */
const SHELL_LINE = 44;
/** How far the camera ends up from the plant in the hand-over, metres. */
const FAR = 64;
const RAD = Math.PI / 180;
const SEEN = "tpi-story-seen";

export interface FilmOptions {
  root: HTMLElement;
  /** CSS selector of the next section's pinned stage, opened through a circle at the end. */
  reveal?: string;
  onBeat(index: number): void;
  onLayout(layout: Layout): void;
  onStill(on: boolean): void;
}

export interface Film {
  /** Real loading progress of the 3D stage. */
  progress(loaded: number, total: number): void;
  stageReady(stage: Stage): void;
  stageFailed(): void;
  /** Scroll to a beat (0..4), to the point where it has settled. */
  goTo(index: number): void;
  destroy(): void;
}

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => x * x * (3 - 2 * x);
/** The x at which smoothstep reaches y. */
function unsmooth(y: number) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (smooth(m) < y) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/**
 * The `scan` value for a position of the wipe (0 all living .. 1 all drawn).
 * The scan plane is only on screen for part of its travel; which part depends
 * on the camera. The wipe spends most of its time on that part, so the line
 * crosses the window evenly whatever the framing.
 */
function scanFor(u: number, s: StageState): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const k = Math.tan((s.fov * RAD) / 2);
  const edge = (n: number) => {
    const c = (n - 2 * s.shiftY) * k;
    return s.tgtY + (c * s.camDist) / (Math.cos(s.camEl) + c * Math.sin(s.camEl));
  };
  const span = STAGE.scanY1 - STAGE.scanY0;
  const bottom = clamp((edge(-1) - STAGE.scanY0) / span);
  const top = clamp((edge(1) - STAGE.scanY0) / span);
  if (top - bottom < 0.02) return u;
  const OFF = 0.25;
  const x = u * (OFF * bottom + (top - bottom) + OFF * (1 - top));
  if (x < OFF * bottom) return x / OFF;
  if (x < OFF * bottom + (top - bottom)) return bottom + (x - OFF * bottom);
  return top + (x - OFF * bottom - (top - bottom)) / OFF;
}

/**
 * The camera looks of the stage for this window.
 *
 * The tall looks were tuned on a phone 844 px high, where the plant has the
 * band between the labels under the navigation (about 128 px) and the reading
 * (from 55% down). The labels do not shrink on a shorter phone, so there the
 * plant is drawn a little smaller, measured from the top of the reading.
 */
function looksFor(aspect: number, layout: Layout, height: number): Record<StagePresetName, StagePreset> {
  const looks = stagePresets(aspect);
  if (layout !== "tall") return looks;
  const fit = clamp((0.55 - 128 / Math.max(1, height)) / (0.55 - 128 / 844), 0.7, 1);
  if (fit > 0.995) return looks;
  for (const name of STAGE_PRESET_NAMES) {
    const look = looks[name];
    look.camDist = (look.camDist ?? 1) / fit;
    look.shiftY = (0.05 + (look.shiftY ?? 0)) * fit - 0.05;
  }
  return looks;
}

const noop: Film = { progress() {}, stageReady() {}, stageFailed() {}, goTo() {}, destroy() {} };

export function createFilm(opts: FilmOptions): Film {
  const { root } = opts;
  const found = root.querySelector<HTMLElement>(".tps-pin");
  if (!found) return noop;
  const pin: HTMLElement = found;

  const params = new URLSearchParams(window.location.search);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  let reduced = calm.matches;

  const base: StageState = { ...DEFAULT_STATE };
  const v = makeValues();
  const overlay = createOverlay({ root, pin, v, base });

  const loader = root.querySelector<HTMLElement>(".tps-loader");
  const loaderBar = root.querySelector<HTMLElement>(".tps-loader__bar i");
  const skip = root.querySelector<HTMLElement>(".tps-skip");
  const cue = root.querySelector<HTMLElement>(".tps-scroll");
  const drag = root.querySelector<HTMLElement>(".tps-drag");
  const dayLayers = Array.from(root.querySelectorAll<HTMLElement>(".tps-bg, .tps-claims--day"));

  let dead = false;
  let stage: Stage | null = null;
  let mode: "wait" | "live" | "still" = "wait";
  let layout: Layout | null = null;
  let tl: gsap.core.Timeline | null = null;
  let pos = 0;
  let beat = -1;
  let W = pin.clientWidth;
  let H = pin.clientHeight;
  /** The first second: the wipe starts all drawn and the hero waits. */
  const intro = { on: true, wipe: 0 };
  let introTl: gsap.core.Timeline | null = null;
  let active = false;
  let inView = true;
  const user = { spin: 0, vel: 0, held: false, x: 0, t: 0 };

  const budget = () => (reduced ? BUDGET_CALM : BUDGET);
  const set = (el: HTMLElement | null, key: string, value: string) => {
    if (el && el.dataset[key] !== value) el.dataset[key] = value;
  };

  /* --------------------------- The next section --------------------------- */

  let revealEl: HTMLElement | null = null;
  const findReveal = () => {
    if (!revealEl && opts.reveal) revealEl = document.querySelector<HTMLElement>(opts.reveal);
    return revealEl;
  };
  /** Where the next section says the plant should land, CSS px in the window. */
  function landing(): [number, number] {
    const site = root.closest<HTMLElement>(".tpi");
    const px = (name: string, size: number, fallback: number) => {
      const raw = site?.style.getPropertyValue(name).trim() ?? "";
      const n = parseFloat(raw);
      if (!raw || !Number.isFinite(n)) return fallback * size;
      return raw.endsWith("%") ? (n / 100) * size : n;
    };
    return [px("--tpi-pin-x", W, 0.5), px("--tpi-pin-y", H, 0.46)];
  }
  /** From here on the next section looks after the navigation, the chip and the tone. */
  const shellEnd = () => (findReveal() && !reduced ? 690 - (SHELL_LINE / Math.max(1, H)) * 100 - 0.05 : budget() + 1);

  /* ------------------------------ One update ------------------------------ */

  const beatAt = (t: number, from: readonly number[]) => {
    let b = 0;
    for (let i = 0; i < from.length; i++) if (t >= from[i]) b = i;
    return b;
  };

  /** The opening circle of the hand-over: where it is and how far it has opened. */
  const circle = { x: 0, y: 0, r: 0 };

  function syncTone() {
    if (intro.on || pos >= shellEnd()) return;
    // Once the circle has reached the navigation, what lies behind it is the next section.
    if (circle.r > 0 && Math.hypot(W / 2 - circle.x, SHELL_LINE - circle.y) < circle.r - 8) {
      setTone(findReveal()?.closest<HTMLElement>("[data-tone]")?.dataset.tone === "light" ? "light" : "dark");
      return;
    }
    setTone(pin.dataset.stage === "cream" && overlay.scanY() > SHELL_LINE ? "light" : "dark");
  }

  function drive(s: StageState) {
    for (const k of STATE_KEYS) s[k] = base[k];
    s.scan = scanFor(Math.max(v.wipe, intro.wipe), base);
    s.spin = base.spin + user.spin * v.spin;
    if (v.pull > 0) {
      // The camera leaves: tens of metres back, while the lens puts the plant on the landing point.
      const e = smooth(v.pull);
      const [x, y] = landing();
      s.camDist = base.camDist * Math.pow(FAR / base.camDist, e);
      s.tgtY = mix(base.tgtY, 0.125, e);
      s.camEl = mix(base.camEl, 0.1, e);
      s.shiftX = mix(base.shiftX, x / W - 0.5, e);
      s.shiftY = mix(base.shiftY, 0.5 - y / H, e);
      s.dust = base.dust * (1 - e);
    }
  }

  function handover() {
    const el = findReveal();
    const [x, y] = landing();
    let r = 0;
    let ring = 0;
    if (!reduced && v.circle > 0) {
      // The circle is past the navigation and the chip by the time the next section takes them over.
      const far = Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y)) + 2;
      const reach = Math.max(Math.hypot(W / 2 - x, SHELL_LINE - y), Math.hypot(W / 2 - x, H - 56 - y)) + 36;
      const need = clamp(reach / far, 0.2, 0.92);
      const when = clamp((shellEnd() - AT.circle[0]) / (AT.circle[1] - AT.circle[0]), 0.2, 0.6);
      const full = clamp(when / unsmooth(need), 0.5, 1);
      const g = smooth(clamp(v.circle / full));
      r = far * g;
      ring = clamp(v.circle * 14) * (1 - clamp((g - 0.12) / 0.4));
    }
    circle.x = x;
    circle.y = y;
    circle.r = el ? r : 0;
    if (el) {
      if (reduced || pos >= BUDGET - 0.01) el.style.clipPath = "";
      else el.style.clipPath = `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
    }
    overlay.handover(x, y, r, el ? ring : 0, reduced ? 0 : v.land * (1 - clamp((v.circle - 0.5) / 0.3)));
  }

  function loop() {
    // Nothing is drawn while the next section covers the stage or the stage is off screen.
    const want = mode === "live" && inView && !document.hidden && pos < BUDGET - 0.01;
    if (stage && want !== active) {
      active = want;
      stage.setActive(want);
    }
  }

  function apply() {
    if (dead || !tl) return;
    const t = reduced ? CALM[beatAt(pos, CALM.map((c) => c.from))].at : pos;
    const b = beatAt(t, AT.beat);
    tl.time(clamp(t, 0, BUDGET), false);

    const cream = mode === "still" ? t >= STILL_DAY : t >= AT.cream;
    const stageColour = cream ? "cream" : "green";
    if (pin.dataset.stage !== stageColour) {
      pin.dataset.stage = stageColour;
      for (const el of dayLayers) el.dataset.tone = cream ? "light" : "dark";
      overlay.restage();
    }

    if (b !== beat) {
      beat = b;
      opts.onBeat(b);
    }
    set(skip, "on", !intro.on && t >= AT.beat[1] && t < AT.leave[1] ? "1" : "0");
    set(cue, "on", !intro.on && !reduced && AT.holds.some(([from, to]) => t >= from && t <= to) ? "1" : "0");
    set(drag, "on", mode === "live" && !intro.on && v.spin > 0.5 ? "1" : "0");

    if (!intro.on && pos < shellEnd()) {
      const chip = t < 62 || (t > 478 && t < 527) || t >= AT.leave[0] + 2 ? null : storyChips[storyBeats[b].id];
      shell.set({ current: t >= AT.how ? "#how" : "", chip });
    }

    if (stage && mode === "live") {
      drive(stage.state);
      stage.invalidate();
    } else {
      overlay.flat(cream ? H + 2 : -2);
    }
    overlay.values();
    handover();
    syncTone();
    loop();
  }

  /* ----------------------------- Build, resize ---------------------------- */

  function build() {
    if (dead) return;
    W = pin.clientWidth;
    H = pin.clientHeight;
    const aspect = W / Math.max(1, H);
    const next: Layout = aspect < 0.95 ? "tall" : aspect < 1.45 || W < 1100 ? "mid" : "wide";
    if (next !== layout) {
      layout = next;
      root.dataset.layout = next;
      opts.onLayout(next);
    }
    overlay.measure(next);
    tl?.kill();
    tl = buildTimeline({
      root,
      layout: next,
      budget: BUDGET,
      looks: looksFor(aspect, next, H),
      base,
      v,
      still: mode === "still",
      canFly: overlay.canFly() && !reduced && mode !== "still",
    });
    apply();
  }

  const st = ScrollTrigger.create({
    trigger: root,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (self) => {
      pos = self.progress * budget();
      apply();
    },
    onRefresh: (self) => {
      pos = self.progress * budget();
      apply();
    },
  });

  let sizeTimer = 0;
  const sizes = new ResizeObserver(() => {
    if (Math.abs(pin.clientWidth - W) < 1 && Math.abs(pin.clientHeight - H) < 1) return;
    window.clearTimeout(sizeTimer);
    sizeTimer = window.setTimeout(() => {
      build();
      ScrollTrigger.refresh();
    }, 120);
  });
  sizes.observe(pin);

  const sight = new IntersectionObserver((entries) => {
    for (const e of entries) inView = e.isIntersecting;
    loop();
  });
  sight.observe(pin);
  const onHidden = () => loop();
  document.addEventListener("visibilitychange", onHidden);

  const onCalm = () => {
    reduced = calm.matches;
    build();
    ScrollTrigger.refresh();
  };
  calm.addEventListener("change", onCalm);

  /* --------------------------- The first second --------------------------- */

  let unlock: (() => void) | null = null;
  function lockScroll() {
    // The show is short. Any wish to scroll during it simply hurries it along.
    const hurry = () => introTl?.timeScale(3.5);
    const stop = (e: Event) => {
      e.preventDefault();
      hurry();
    };
    const keys = (e: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "End", "Home"].includes(e.key)) stop(e);
    };
    let raf = 0;
    const hold = () => {
      window.__lenis?.stop();
      raf = window.requestAnimationFrame(hold);
    };
    hold();
    window.addEventListener("wheel", stop, { passive: false });
    window.addEventListener("touchmove", stop, { passive: false });
    window.addEventListener("keydown", keys);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", keys);
      window.__lenis?.start();
    };
  }

  function endIntro() {
    if (!intro.on) return;
    intro.on = false;
    intro.wipe = 0;
    pin.dataset.intro = "1";
    set(loader, "state", "out");
    window.setTimeout(() => set(loader, "state", "gone"), 700);
    unlock?.();
    unlock = null;
    shell.set({ ready: true });
    try {
      window.sessionStorage.setItem(SEEN, "1");
    } catch {
      /* private mode: the full show plays again next time */
    }
    apply();
  }

  /** Is this a plain first view of the top of the page? Only then the show plays. */
  const plainStart = () => !params.has("noloader") && !window.location.hash && window.scrollY < 8;

  function playIntro(kind: "live" | "still") {
    introTl?.kill();
    if (!intro.on) return;
    if (!plainStart()) {
      endIntro();
      return;
    }
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(SEEN) === "1";
    } catch {
      /* ignore */
    }
    const show = gsap.timeline({ onComplete: endIntro });
    introTl = show;
    show.call(() => set(loader, "state", "ready"), [], 0);
    show.call(() => set(loader, "state", "out"), [], 0.25);
    if (kind === "live" && !reduced) {
      // The drawn sapling holds for a moment, then life arrives from the top down.
      const hold = seen ? 0.15 : 0.4;
      const wipe = seen ? 1.05 : 1.6;
      show.to(intro, { wipe: 0, duration: wipe, ease: "power1.inOut", onUpdate: apply }, 0.25 + 0.5 + hold);
      show.call(() => set(pin, "intro", "1"), [], `-=${wipe * 0.42}`);
      show.to({}, { duration: 0.35 });
    } else {
      show.call(() => set(pin, "intro", "1"), [], 0.5);
      show.to({}, { duration: 0.5 }, 0.5);
    }
  }

  /* ------------------------- Live stage or stills ------------------------- */

  const onFrame = (info: FrameInfo) => {
    if (dead || mode !== "live") return;
    overlay.frame(info);
    syncTone();
  };

  function goLive(made: Stage) {
    stage = made;
    const first = mode === "wait";
    mode = "live";
    root.dataset.mode = "live";
    opts.onStill(false);
    made.onFrame(onFrame);
    if (first && plainStart() && !reduced) intro.wipe = 1;
    build();
    active = false;
    loop();
    if (first) playIntro("live");
  }

  let stillPoll = 0;
  function goStill() {
    if (mode !== "wait" || dead) return;
    mode = "still";
    root.dataset.mode = "still";
    opts.onStill(true);
    intro.wipe = 0;
    // The pictures are put in by React: build once they are there, lift the loading layer when the first has loaded.
    let tries = 0;
    const wait = () => {
      const first = root.querySelector<HTMLImageElement>(".tps-stills img");
      if (!first && tries++ < 90) {
        stillPoll = window.requestAnimationFrame(wait);
        return;
      }
      build();
      const go = () => playIntro("still");
      if (!first || first.complete) go();
      else {
        const timer = window.setTimeout(go, 2500);
        first.addEventListener(
          "load",
          () => {
            window.clearTimeout(timer);
            go();
          },
          { once: true },
        );
      }
    };
    wait();
  }

  // Before anything is ready: the hero waits behind the loading layer.
  if (plainStart()) {
    pin.dataset.intro = "0";
    unlock = lockScroll();
  }
  build();
  findReveal();
  handover();
  const deadline = window.setTimeout(goStill, 7000);

  /* --------------------------- Turning the plant -------------------------- */

  let spinning = false;
  const spinTick = () => {
    if (user.held) return;
    user.spin += user.vel;
    user.vel *= 0.94;
    if (Math.abs(user.vel) < 0.0004) {
      user.vel = 0;
      spinning = false;
      gsap.ticker.remove(spinTick);
      // A whole turn more or less looks the same: keep the number small.
      user.spin = Math.atan2(Math.sin(user.spin), Math.cos(user.spin));
    }
    apply();
  };
  const onDown = (e: PointerEvent) => {
    if (mode !== "live" || (e.pointerType === "mouse" && e.button !== 0)) return;
    user.held = true;
    user.x = e.clientX;
    user.vel = 0;
    set(drag, "held", "1");
    if (e.pointerType === "mouse") drag?.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (user.held) {
      const dx = e.clientX - user.x;
      user.x = e.clientX;
      user.vel = dx * 0.008;
      user.spin += user.vel;
      apply();
    }
  };
  const onUp = () => {
    if (!user.held) return;
    user.held = false;
    set(drag, "held", "0");
    if (!spinning && Math.abs(user.vel) > 0.0004) {
      spinning = true;
      gsap.ticker.add(spinTick);
    }
  };
  drag?.addEventListener("pointerdown", onDown);
  drag?.addEventListener("pointermove", onMove);
  drag?.addEventListener("pointerup", onUp);
  drag?.addEventListener("pointercancel", onUp);
  drag?.addEventListener("pointerleave", onUp);

  const onPointer = (e: PointerEvent) => {
    if (!stage || !active || e.pointerType !== "mouse" || !fine.matches || reduced) return;
    stage.setPointer((e.clientX / Math.max(1, W)) * 2 - 1, (e.clientY / Math.max(1, H)) * 2 - 1);
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  /* -------------------------------- Public -------------------------------- */

  return {
    progress(loaded, total) {
      if (loaderBar) loaderBar.style.transform = `scaleX(${clamp(loaded / Math.max(1, total)).toFixed(3)})`;
    },
    stageReady(made) {
      if (dead) return;
      window.clearTimeout(deadline);
      window.cancelAnimationFrame(stillPoll);
      goLive(made);
    },
    stageFailed() {
      if (dead) return;
      window.clearTimeout(deadline);
      stage = null;
      if (mode === "live") {
        // The stage was lost on the way: carry on with the pictures.
        mode = "wait";
        intro.on = false;
      }
      goStill();
    },
    goTo(index) {
      const i = clamp(Math.round(index), 0, storyBeats.length - 1);
      const calm = CALM.find((c) => c.at >= AT.beat[i]) ?? CALM[0];
      const at = reduced ? calm.from + (i ? 6 : 0) : AT.settle[i];
      scrollToTarget(Math.round(st.start + (at / budget()) * (st.end - st.start)));
    },
    destroy() {
      dead = true;
      window.clearTimeout(deadline);
      window.clearTimeout(sizeTimer);
      window.cancelAnimationFrame(stillPoll);
      introTl?.kill();
      unlock?.();
      gsap.ticker.remove(spinTick);
      tl?.kill();
      st.kill();
      sizes.disconnect();
      sight.disconnect();
      document.removeEventListener("visibilitychange", onHidden);
      calm.removeEventListener("change", onCalm);
      drag?.removeEventListener("pointerdown", onDown);
      drag?.removeEventListener("pointermove", onMove);
      drag?.removeEventListener("pointerup", onUp);
      drag?.removeEventListener("pointercancel", onUp);
      drag?.removeEventListener("pointerleave", onUp);
      window.removeEventListener("pointermove", onPointer);
      stage?.onFrame(null);
      stage = null;
      if (revealEl) revealEl.style.clipPath = "";
    },
  };
}
