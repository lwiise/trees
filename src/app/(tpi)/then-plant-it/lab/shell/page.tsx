"use client";

import { useEffect } from "react";
import Chip from "@/components/tpi/shell/Chip";
import Nav from "@/components/tpi/shell/Nav";
import { setTone, shell } from "@/components/tpi/shell/store";

/** Dev-only: the navigation pill, the chip and the type scale on both tones. ?tone=light */
export default function ShellLab() {
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    setTone(q.get("tone") === "light" ? "light" : "dark");
    shell.set({ ready: true, current: "#how", chip: { label: "Plant your first tree", href: "#plant" } });
    return () => shell.set({ ready: false, chip: null, current: "" });
  }, []);
  return (
    <main style={{ minHeight: "100vh", position: "relative" }}>
      <Nav />
      <Chip />
      <div className="tpi-lab-surface" style={{ position: "absolute", inset: 0 }}>
        <div className="tpi-frame" />
        <div className="tpi-wrap" style={{ paddingTop: "9rem" }}>
          <p className="tpi-tag">Tree 000128 · 31.1803° N, 8.0792° W</p>
          <h1 className="tpi-display" style={{ fontSize: "var(--tpi-fs-hero)", marginTop: "1.5rem", maxWidth: "16ch" }}>
            Empowering Muslims to combat climate change through <em>tree planting.</em>
          </h1>
          <p className="tpi-lede" style={{ marginTop: "1.5rem", maxWidth: "44ch" }}>
            Pick a project in Morocco or Indonesia. Our local partners raise your sapling in the nursery and set it in the ground.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", marginTop: "2rem", flexWrap: "wrap" }}>
            <a className="tpi-btn tpi-btn--primary" href="#plant">Plant your first tree today</a>
            <a className="tpi-btn tpi-btn--ghost" href="#footprint">Calculate carbon footprint</a>
          </div>
          <p className="tpi-display" style={{ fontSize: "var(--tpi-fs-jumbo)", marginTop: "3rem", letterSpacing: "-0.05em" }}>
            Then trace it.
          </p>
        </div>
      </div>
    </main>
  );
}
