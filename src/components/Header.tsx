"use client";

import { useEffect, useState } from "react";
import { cta, nav, site } from "@/lib/site";
import { Seedling } from "@/components/ui/icons";

/** Wide and quiet over the hero; gathers into a floating pill once you scroll. */
export default function Header() {
  const [compact, setCompact] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 40);
    onScroll();
    const t = window.setTimeout(() => setShown(true), 250);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(t);
    };
  }, []);

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 transition-[opacity,transform] duration-1000 ease-[var(--ease-soft)]"
      style={{ opacity: shown ? 1 : 0, transform: shown ? "none" : "translateY(-12px)" }}
    >
      <div
        className={[
          "pointer-events-auto flex items-center justify-between gap-6 transition-all duration-700 ease-[var(--ease-soft)]",
          compact
            ? "mt-3 w-[min(40rem,100%)] rounded-full border border-forest/10 bg-cream/85 py-2 pl-5 pr-2 shadow-[0_12px_40px_-18px_rgb(28_47_36/0.45)] backdrop-blur-md"
            : "mt-0 w-full max-w-[92rem] rounded-none border border-transparent bg-transparent px-2 py-6 sm:px-6",
        ].join(" ")}
      >
        <a href="#top" className="flex items-center gap-2 text-forest" aria-label={`${site.name}, back to top`}>
          <Seedling className="h-6 w-6 text-moss" />
          <span className="font-display text-[1.55rem] font-medium leading-none tracking-wide">{site.name}</span>
        </a>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {nav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="text-[0.82rem] font-medium uppercase tracking-[0.2em] text-forest/70 transition-colors duration-300 hover:text-forest"
            >
              {n.label}
            </a>
          ))}
        </nav>

        <a
          href={cta.href}
          className={[
            "btn btn-primary !py-2.5 !text-[0.85rem]",
            compact ? "!px-5" : "!px-6",
          ].join(" ")}
        >
          {cta.label}
        </a>
      </div>
    </header>
  );
}
