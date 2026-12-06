"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setTone, shell, type Tone } from "./store";

gsap.registerPlugin(ScrollTrigger);

/** The height, in CSS pixels from the top of the window, at which a section "owns" the fixed interface. */
export const SHELL_LINE = 44;

export type ShellZone = {
  /** Surface behind the navigation pill while this block is under it. */
  tone: Tone;
  /** Nav link to mark as current ("" for none). */
  current: string;
  /** Floating chip: both given shows it, leaving them out hides it. */
  chipLabel?: string;
  chipHref?: string;
  /**
   * Start this many window heights after the element's top reaches the pill. For a
   * block whose first stretch of scroll happens while it is still being revealed.
   */
  delayVh?: number;
};

/**
 * While the block under the navigation pill is this element, the fixed interface
 * (pill, chip, tone) follows what the block asks for. Change the values at any
 * time: they are applied again if the block is still the one under the pill.
 */
export function useShellZone(ref: RefObject<HTMLElement | null>, zone: ShellZone, enabled = true) {
  const { tone, current, chipLabel, chipHref, delayVh = 0 } = zone;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    const apply = () => {
      setTone(tone);
      shell.set({ current, chip: chipLabel && chipHref ? { label: chipLabel, href: chipHref } : null });
    };

    const delay = () => Math.round(delayVh * window.innerHeight);

    const st = ScrollTrigger.create({
      trigger: el,
      start: () => `top+=${delay()} ${SHELL_LINE}px`,
      end: `bottom ${SHELL_LINE}px`,
      invalidateOnRefresh: true,
      onToggle: (self) => {
        if (self.isActive) apply();
      },
    });

    const box = el.getBoundingClientRect();
    if (box.top + delay() <= SHELL_LINE && box.bottom > SHELL_LINE) apply();

    return () => st.kill();
  }, [ref, enabled, tone, current, chipLabel, chipHref, delayVh]);
}
