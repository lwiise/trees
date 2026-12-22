"use client";

import { nav } from "@/lib/tpi-brand";
import { Logo } from "../brand";
import { scrollToTarget, useShell } from "./store";

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/** The navigation: one glass pill, centred at the top. */
export default function Nav() {
  const { ready, current } = useShell();

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    // Only sections of this page are scrolled to. Another page opens like any link.
    if (!href.startsWith("#") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const el = document.querySelector<HTMLElement>(href);
    if (!el) return;
    e.preventDefault();
    scrollToTarget(el);
    history.replaceState(null, "", href);
  };

  return (
    <nav className="tpi-nav tpi-glass" data-shown={ready ? "1" : "0"} aria-label="Main">
      <a
        className="tpi-nav__logo"
        href="#top"
        aria-label="Then Plant It, back to the top"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          scrollToTarget(0);
          history.replaceState(null, "", location.pathname);
        }}
      >
        <Logo mark="var(--tpi-logo-mark)" word="var(--tpi-logo-word)" aria-hidden="true" />
      </a>
      <ul className="tpi-nav__links">
        {nav.links.map((l) => (
          <li key={l.href}>
            <a className="tpi-nav__link" href={l.href} aria-current={current === l.href ? "true" : undefined} onClick={(e) => go(e, l.href)}>
              {l.label}
            </a>
          </li>
        ))}
      </ul>
      <a className="tpi-nav__cta" href={nav.cta.href} onClick={(e) => go(e, nav.cta.href)}>
        {nav.cta.label}
        <Arrow />
      </a>
    </nav>
  );
}
