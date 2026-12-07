"use client";

import { useEffect } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import PlatformSection from "@/components/tpi/platform/PlatformSection";
import Chip from "@/components/tpi/shell/Chip";
import Nav from "@/components/tpi/shell/Nav";
import { setTone, shell } from "@/components/tpi/shell/store";

/** Dev-only: section 4 alone (platform bento, closing band, footer) after a night block. */
export default function PlatformLab() {
  useEffect(() => {
    setTone("dark");
    shell.set({ ready: true, current: "", chip: null });
    return () => shell.set({ ready: false, chip: null, current: "" });
  }, []);

  return (
    <main>
      <SmoothScroll />
      <Nav />
      <Chip />
      <div
        data-tone="dark"
        style={{ minHeight: "60vh", background: "var(--tpi-night)", display: "grid", placeItems: "center", padding: "0 var(--tpi-gutter)" }}
      >
        <p className="tpi-tag">Lab · the platform section alone · scroll down</p>
      </div>
      <PlatformSection
        closingArt={
          <picture>
            <source media="(max-width: 760px)" srcSet="/tpi/stills/grow-tall.webp" />
            <img src="/tpi/stills/grow-wide.webp" alt="" loading="lazy" decoding="async" />
          </picture>
        }
      />
    </main>
  );
}
