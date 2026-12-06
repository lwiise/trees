"use client";

import { useEffect, useRef } from "react";
import type { Sapling } from "@/components/plant/sapling";

/** Dev-only stage for tuning and pre-rendering the sapling. */
export default function Lab() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let s: Sapling | undefined;
    let dead = false;
    const q = new URLSearchParams(location.search);
    (async () => {
      const { createSapling } = await import("@/components/plant/sapling");
      if (dead || !ref.current) return;
      s = await createSapling({
        canvas: ref.current,
        maxDpr: Number(q.get("dpr") ?? 1),
        toneMapping: (q.get("tm") as "aces" | "agx" | "neutral" | null) ?? undefined,
        exposure: q.get("ex") ? Number(q.get("ex")) : undefined,
      });
      const g = Number(q.get("g") ?? 1);
      s.setWind(Number(q.get("wind") ?? 0));
      s.setGrowth(g);
      s.renderAt(Number(q.get("t") ?? 0));
      if (q.get("live")) s.setActive(true);
      (window as unknown as { __sapling: Sapling }).__sapling = s;
      document.body.dataset.ready = "1";
    })().catch((e) => {
      document.body.dataset.error = String(e?.stack ?? e);
    });
    return () => {
      dead = true;
      s?.dispose();
    };
  }, []);
  return (
    <main style={{ width: "100vw", height: "100vh", background: "transparent" }}>
      <canvas ref={ref} style={{ width: "100%", height: "100%", display: "block" }} />
    </main>
  );
}
