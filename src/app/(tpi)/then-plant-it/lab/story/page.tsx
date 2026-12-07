"use client";

import { useEffect, type CSSProperties } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import WhereSection from "@/components/tpi/map/WhereSection";
import Chip from "@/components/tpi/shell/Chip";
import Nav from "@/components/tpi/shell/Nav";
import Story from "@/components/tpi/story/Story";

/**
 * Dev-only: sections 1 and 2 (the story film) with the real map section after
 * them, exactly as on the page, so the hand-over can be judged.
 *
 * ?noloader=1  skip the loading layer and the first second.
 * ?nopin=1     the landing point of the hand-over is not published: the story
 *              falls back to 50% / 46% of the window.
 * ?stage=still as if there were no 3D: the still pictures.
 */
const block: CSSProperties = { minHeight: "110vh", display: "grid", placeItems: "center", background: "var(--tpi-cream)", padding: "0 var(--tpi-gutter)" };

export default function StoryLab() {
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("nopin") !== "1") return;
    const site = document.querySelector<HTMLElement>(".tpi");
    const strip = () => {
      site?.style.removeProperty("--tpi-pin-x");
      site?.style.removeProperty("--tpi-pin-y");
    };
    strip();
    const timer = window.setInterval(strip, 120);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main>
      <SmoothScroll />
      {/* The story comes first in the document, so "Skip story" is the first thing the Tab key reaches. */}
      <Story reveal='[data-tpi-stage="where"]' />
      <Nav />
      <Chip />
      <div className="tpi-over">
        <WhereSection lead={1} />
      </div>
      <div id="plant" className="tpi-after" data-tone="light" style={block}>
        <p className="tpi-tag">Lab · after the map · #plant</p>
      </div>
      <div id="footprint" className="tpi-after" data-tone="light" style={block}>
        <p className="tpi-tag">Lab · #footprint</p>
      </div>
      <div id="track" className="tpi-after" data-tone="light" style={block}>
        <p className="tpi-tag">Lab · #track</p>
      </div>
    </main>
  );
}
