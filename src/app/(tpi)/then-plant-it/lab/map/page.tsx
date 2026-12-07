"use client";

import { useEffect, useSyncExternalStore } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import WhereSection from "@/components/tpi/map/WhereSection";
import Chip from "@/components/tpi/shell/Chip";
import Nav from "@/components/tpi/shell/Nav";
import { setTone, shell } from "@/components/tpi/shell/store";

/**
 * Dev-only: the map section alone, between two cream blocks.
 *
 * ?lead=0  the section simply follows the block before it.
 * ?lead=1  as on the real page: the section lies over the end of the block before
 *          it and its stage is opened through a circle that grows from the point
 *          the section publishes (--tpi-pin-x, --tpi-pin-y) during the first
 *          window height after pinning. Here a small script fakes that circle.
 */

const noop = () => () => {};
const readLead = () => (new URLSearchParams(window.location.search).get("lead") === "1" ? 1 : 0);

export default function MapLab() {
  const lead = useSyncExternalStore(noop, readLead, () => 0);

  useEffect(() => {
    setTone("light");
    shell.set({ ready: true, current: "", chip: null });
    return () => shell.set({ ready: false, chip: null, current: "" });
  }, []);

  // The stand-in for the story's hand-over: a circle that opens from the published pin point.
  useEffect(() => {
    if (lead !== 1) return;
    const stage = document.querySelector<HTMLElement>('[data-tpi-stage="where"]');
    const root = document.querySelector<HTMLElement>(".tpi");
    const section = stage?.parentElement;
    if (!stage || !root || !section) return;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / vh));
      const x = root.style.getPropertyValue("--tpi-pin-x") || "50%";
      const y = root.style.getPropertyValue("--tpi-pin-y") || "44%";
      if (p >= 1) stage.style.clipPath = "";
      else stage.style.clipPath = `circle(${(p * p * Math.hypot(window.innerWidth, vh)).toFixed(1)}px at ${x} ${y})`;
    };
    const queue = () => {
      if (!raf) raf = window.requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    const poll = window.setInterval(queue, 400);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      window.clearInterval(poll);
      if (raf) window.cancelAnimationFrame(raf);
      stage.style.clipPath = "";
    };
  }, [lead]);

  const block = { background: "var(--tpi-cream)", display: "grid", placeItems: "center", padding: "0 var(--tpi-gutter)" } as const;

  return (
    <main>
      <SmoothScroll />
      <Nav />
      <Chip />
      <div data-tone="light" style={{ ...block, minHeight: lead ? "320vh" : "120vh", alignItems: lead ? "start" : "center", paddingTop: lead ? "40vh" : 0 }}>
        <p className="tpi-tag">Lab · the map section alone · lead {lead} · scroll down</p>
      </div>
      <div style={lead ? { marginTop: "-200vh", position: "relative", zIndex: 2, pointerEvents: "none" } : undefined}>
        <WhereSection lead={lead} />
      </div>
      <div id="plant" data-tone="light" style={{ ...block, minHeight: "120vh", position: "relative", zIndex: 3 }}>
        <p className="tpi-tag">Lab · after the map · #plant</p>
      </div>
    </main>
  );
}
