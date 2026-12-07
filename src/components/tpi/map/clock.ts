import type { TpiProject } from "@/lib/tpi-map";
import { AXIS, getPlot } from "./trees";

/**
 * The date on the map.
 *
 * One small store shared by the time axis (which shows and moves the date) and
 * the map (which draws every tree planted up to that date). Kept outside React
 * so that a playing season does not re-render the whole section sixty times a
 * second: only the axis listens.
 */

type ProjectId = TpiProject["id"];

export type ClockState = {
  /** The plot the axis is about. */
  project: ProjectId | null;
  /** Day number (days since 1 January 1970). */
  day: number;
  playing: boolean;
};

type Sink = (project: ProjectId, day: number) => void;

/**
 * Playing does not move through the calendar evenly: the weeks in which trees
 * went into the ground get the time, the long dry season between them passes
 * quickly. Returns the day for a share of the playing time, and back.
 */
function warp(project: ProjectId) {
  const days = [...new Set(getPlot(project).days)].filter((d) => d > AXIS.from && d < AXIS.today).sort((a, b) => a - b);
  const stops = [AXIS.from, ...days, AXIS.today];
  const weights: number[] = [];
  let total = 0;
  for (let i = 1; i < stops.length; i++) {
    const w = Math.min(stops[i] - stops[i - 1], 16);
    weights.push(w);
    total += w;
  }
  return {
    toDay(u: number) {
      let left = Math.max(0, Math.min(1, u)) * total;
      for (let i = 0; i < weights.length; i++) {
        if (left <= weights[i]) return stops[i] + (left / weights[i]) * (stops[i + 1] - stops[i]);
        left -= weights[i];
      }
      return AXIS.today;
    },
    toShare(day: number) {
      let done = 0;
      for (let i = 0; i < weights.length; i++) {
        if (day <= stops[i + 1]) return (done + ((day - stops[i]) / (stops[i + 1] - stops[i])) * weights[i]) / total;
        done += weights[i];
      }
      return 1;
    },
  };
}

function createClock() {
  const initial: ClockState = { project: null, day: AXIS.today, playing: false };
  let state = initial;
  let sink: Sink | null = null;
  let reduced = false;
  let raf = 0;
  const listeners = new Set<() => void>();

  const commit = (next: ClockState) => {
    if (next.project === state.project && next.day === state.day && next.playing === state.playing) return;
    const moved = next.project !== state.project || next.day !== state.day;
    state = next;
    if (moved && next.project) sink?.(next.project, next.day);
    listeners.forEach((l) => l());
  };

  const halt = () => {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  };

  const run = (project: ProjectId, from: number, seconds: number) => {
    halt();
    if (reduced) {
      commit({ project, day: AXIS.today, playing: false });
      return;
    }
    const w = warp(project);
    const u0 = w.toShare(from);
    const span = Math.max(0.2, seconds * (1 - u0)) * 1000;
    let t0 = 0;
    commit({ project, day: Math.floor(from), playing: true });
    const frame = (now: number) => {
      if (!t0) t0 = now;
      const k = Math.min(1, (now - t0) / span);
      const day = k >= 1 ? AXIS.today : Math.floor(w.toDay(u0 + (1 - u0) * k));
      commit({ project, day, playing: k < 1 });
      raf = k < 1 ? window.requestAnimationFrame(frame) : 0;
    };
    raf = window.requestAnimationFrame(frame);
  };

  return {
    get: () => state,
    getServer: () => initial,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    /** The map exists: from now on it draws what the clock says. */
    attach(next: Sink, reducedMotion: boolean) {
      sink = next;
      reduced = reducedMotion;
    },
    detach() {
      halt();
      sink = null;
      state = initial;
    },
    /** A plot is on its way into view: no tree is planted yet. */
    clear(project: ProjectId) {
      halt();
      commit({ project, day: AXIS.from, playing: false });
    },
    /** A plot has arrived: plant it in planting order (or show today at once). */
    reveal(project: ProjectId, instant: boolean) {
      if (instant) {
        halt();
        commit({ project, day: AXIS.today, playing: false });
      } else run(project, AXIS.from, 2.8);
    },
    /** The visitor moved the date: playing stops. */
    seek(day: number) {
      if (!state.project) return;
      halt();
      commit({ project: state.project, day: Math.max(AXIS.from, Math.min(AXIS.today, Math.round(day))), playing: false });
    },
    toggle() {
      if (!state.project) return;
      if (state.playing) {
        halt();
        commit({ ...state, playing: false });
        return;
      }
      run(state.project, state.day >= AXIS.today ? AXIS.from : state.day, 7.5);
    },
    pause() {
      if (!state.playing) return;
      halt();
      commit({ ...state, playing: false });
    },
  };
}

/** One clock per page: the section is mounted once. */
export const clock = createClock();
