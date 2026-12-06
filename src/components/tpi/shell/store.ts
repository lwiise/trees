"use client";

import { useSyncExternalStore } from "react";

/**
 * A very small store shared by the sections of the Then Plant It page.
 *
 * The page is made of separate client components (the story stage, the map, the
 * platform). They tell the shell (navigation pill and floating chip) where the
 * visitor is through this store, so none of them has to own the others.
 */
export type Tone = "dark" | "light";

export type ChipState = {
  label: string;
  href: string;
};

export type ShellState = {
  /** False until the opening has finished: the pill and the chip stay away. */
  ready: boolean;
  /** Which nav link is current: "", "#how", "#where" or "#platform". */
  current: string;
  /** What the floating chip says. It keeps its last words while it slides away. */
  chip: ChipState;
  chipShown: boolean;
};

/** What a section may send: `chip: null` hides the chip. */
export type ShellPatch = { ready?: boolean; current?: string; chip?: ChipState | null };

const initial: ShellState = { ready: false, current: "", chip: { label: "Plant a tree", href: "#plant" }, chipShown: false };
let state: ShellState = initial;
const listeners = new Set<() => void>();

export const shell = {
  get: () => state,
  set(patch: ShellPatch) {
    const next: ShellState = { ...state };
    if (patch.ready !== undefined) next.ready = patch.ready;
    if (patch.current !== undefined) next.current = patch.current;
    if (patch.chip === null) next.chipShown = false;
    else if (patch.chip) {
      next.chipShown = true;
      if (patch.chip.label !== state.chip.label || patch.chip.href !== state.chip.href) next.chip = patch.chip;
    }
    if (
      next.ready === state.ready &&
      next.current === state.current &&
      next.chip === state.chip &&
      next.chipShown === state.chipShown
    )
      return;
    state = next;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

const serverState: ShellState = initial;

export function useShell(): ShellState {
  return useSyncExternalStore(shell.subscribe, shell.get, () => serverState);
}

/**
 * The tone of what is behind the fixed interface ("dark" surface with cream ink,
 * or "light" surface with deep green ink). It is a data attribute on the page
 * root, so a change costs one style recalculation and no React render.
 */
export function setTone(tone: Tone) {
  const root = document.querySelector<HTMLElement>(".tpi");
  if (root && root.dataset.tone !== tone) root.dataset.tone = tone;
}

/** Scroll to an in-page target, through Lenis when it is running. */
export function scrollToTarget(target: string | number | HTMLElement, opts?: { offset?: number; immediate?: boolean }) {
  const lenis = window.__lenis;
  if (lenis) {
    lenis.scrollTo(target, { offset: opts?.offset ?? 0, immediate: opts?.immediate, duration: 1.6, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
    return;
  }
  let y = 0;
  if (typeof target === "number") y = target;
  else {
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;
    y = el.getBoundingClientRect().top + window.scrollY;
  }
  window.scrollTo({ top: y + (opts?.offset ?? 0), behavior: "auto" });
}
