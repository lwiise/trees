"use client";

/**
 * Dev-only: the smallest honest use of <StageCanvas>, as the page will mount it.
 *
 *   ?preset=hero     which look to apply when the stage is ready (default hero)
 *   &autoplay=0      do not start the loop: one frame is drawn and nothing moves
 *   &stage=still     behave as if the machine were too slow: the still image is shown
 *   &stage=live      never give up on a slow machine
 *
 * `document.body.dataset.stage` goes from "loading" to "ready" or "failed:<reason>",
 * and `window.__stageC` holds what the component reported.
 */
import { useCallback, useState } from "react";
import StageCanvas, { type StageFailure } from "@/components/tpi/stage/StageCanvas";
import { STAGE_PRESET_NAMES, stagePresets, type StagePresetName } from "@/components/tpi/stage/presets";
import type { Stage } from "@/components/tpi/stage/types";

type DemoWindow = Window & {
  __stageC?: { progress: string[]; ready: number; failed: string[]; stage?: Stage };
};

const report = () => {
  const win = window as DemoWindow;
  if (!win.__stageC) win.__stageC = { progress: [], ready: 0, failed: [] };
  return win.__stageC;
};

const presetFromAddress = (): StagePresetName => {
  const v = new URLSearchParams(window.location.search).get("preset");
  return v !== null && (STAGE_PRESET_NAMES as string[]).includes(v) ? (v as StagePresetName) : "hero";
};

export default function StageComponentLab() {
  const [note, setNote] = useState("loading 0 of 7");
  const [still, setStill] = useState<string | null>(null);
  const [autoplay] = useState(() =>
    typeof window === "undefined" ? true : new URLSearchParams(window.location.search).get("autoplay") !== "0",
  );

  const onProgress = useCallback((loaded: number, total: number) => {
    report().progress.push(`${loaded}/${total}`);
    document.body.dataset.stage = "loading";
    setNote(`loading ${loaded} of ${total}`);
  }, []);

  const onReady = useCallback(
    (stage: Stage) => {
      const r = report();
      r.ready++;
      r.stage = stage;
      const name = presetFromAddress();
      stage.set(stagePresets(window.innerWidth / window.innerHeight)[name]);
      if (!autoplay) stage.renderAt(2);
      document.body.dataset.stage = "ready";
      setNote(`ready: ${name}${autoplay ? "" : " (one frame, loop off)"}`);
    },
    [autoplay],
  );

  const onFail = useCallback((reason: StageFailure) => {
    report().failed.push(reason);
    const name = presetFromAddress();
    const shape = window.innerWidth / window.innerHeight < 1 ? "tall" : "wide";
    document.body.dataset.stage = `failed:${reason}`;
    setStill(`/tpi/stills/${name}-${shape}.webp`);
    setNote(`still image (${reason})`);
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, background: "#074D43", overflow: "hidden" }}>
      {still ? (
        <div
          role="img"
          aria-label="A young sapling on a mound of soil"
          style={{ position: "absolute", inset: 0, background: `url(${still}) center / cover no-repeat` }}
        />
      ) : (
        <StageCanvas autoplay={autoplay} onProgress={onProgress} onReady={onReady} onFail={onFail} />
      )}
      <p
        style={{
          position: "absolute",
          left: 16,
          bottom: 12,
          margin: 0,
          font: "11px/1.4 var(--ff-tpi-mono), ui-monospace, monospace",
          letterSpacing: "0.04em",
          color: "rgba(242,239,232,.7)",
        }}
      >
        {note}
      </p>
    </div>
  );
}
