"use client";

import { LogoMark } from "../brand";
import { scrollToTarget, useShell } from "./store";

/**
 * The floating chip: one relevant next step, bottom centre. Sections set its
 * label and target through the shell store; `chip: null` hides it.
 */
export default function Chip() {
  const { ready, chip: c, chipShown } = useShell();
  const shown = ready && chipShown;

  return (
    <a
      className="tpi-chip tpi-glass"
      data-shown={shown ? "1" : "0"}
      href={c.href}
      tabIndex={shown ? 0 : -1}
      aria-hidden={shown ? undefined : true}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const el = document.querySelector<HTMLElement>(c.href);
        if (!el) return;
        e.preventDefault();
        scrollToTarget(el);
      }}
    >
      <span className="tpi-chip__thumb" aria-hidden="true">
        <LogoMark />
      </span>
      <span className="tpi-chip__label">{c.label}</span>
      <svg className="tpi-chip__arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 8h10M9 4l4 4-4 4" />
      </svg>
    </a>
  );
}
