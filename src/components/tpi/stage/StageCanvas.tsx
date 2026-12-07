"use client";

/**
 * Mounts the sapling stage: a transparent canvas that fills its positioned
 * parent (the element is `position: absolute; inset: 0`, class `tpg-stage`).
 *
 * The 3D engine is loaded only here, after mount, so it never weighs on the
 * first paint. The page gets the stage through `onReady` and directs it by
 * changing `stage.state` (see `engine.ts` and `presets.ts`).
 *
 * What this component does on its own:
 *  - reports real loading progress (`onProgress`: 0..7 of 7),
 *  - keeps the canvas the size of its box,
 *  - with `autoplay` (the default) starts the loop when the stage is ready and
 *    stops it while the canvas is off screen,
 *  - freezes motion under `prefers-reduced-motion` (`stage.setStill(true)`),
 *  - on failure removes the canvas and calls `onFail`, so the page can show
 *    the still images instead.
 *
 * For testing: `?stage=still` behaves as if the machine were too slow,
 * `?stage=live` never gives up on a slow machine. Automated browsers
 * (`navigator.webdriver`) are never judged too slow either.
 */
import { useEffect, useRef } from "react";
import "./stage.css";
import type { Stage } from "./types";

export type StageFailure = "no-webgl" | "error" | "slow" | "context-lost";

export interface StageCanvasProps {
  className?: string;
  onReady?: (stage: Stage) => void;
  onProgress?: (loaded: number, total: number) => void;
  onFail?: (reason: StageFailure) => void;
  /** Start the loop when ready and pause it while off screen. Default true. */
  autoplay?: boolean;
  /** Strength of the pool of lamp light behind the plant at night. Default 1, 0 for none. */
  glow?: number;
}

function hasWebGL2() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export default function StageCanvas({
  className,
  onReady,
  onProgress,
  onFail,
  autoplay = true,
  glow = 1,
}: StageCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onReady, onProgress, onFail });
  useEffect(() => {
    handlers.current = { onReady, onProgress, onFail };
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let dead = false;
    let failed = false;
    let stage: Stage | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let sizes: ResizeObserver | null = null;
    let sight: IntersectionObserver | null = null;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onCalm = () => stage?.setStill(calm.matches);

    const fail = (reason: StageFailure) => {
      if (dead || failed) return;
      failed = true;
      sizes?.disconnect();
      sight?.disconnect();
      stage?.dispose();
      stage = null;
      canvas?.remove();
      canvas = null;
      handlers.current.onFail?.(reason);
    };

    const mode = new URLSearchParams(window.location.search).get("stage");
    if (mode === "still") {
      queueMicrotask(() => fail("slow"));
    } else if (!hasWebGL2()) {
      queueMicrotask(() => fail("no-webgl"));
    } else {
      const cv = document.createElement("canvas");
      cv.setAttribute("aria-hidden", "true");
      host.appendChild(cv);
      canvas = cv;
      const guard = !(mode === "live" || navigator.webdriver);
      import("./engine")
        .then(({ createStage }) =>
          createStage({
            canvas: cv,
            guard,
            glow,
            onProgress: (loaded, total) => {
              if (!dead && !failed) handlers.current.onProgress?.(loaded, total);
            },
            onSlow: () => fail("slow"),
            onContextLost: () => fail("context-lost"),
          }),
        )
        .then((made) => {
          if (dead || failed) {
            made.dispose();
            return;
          }
          stage = made;
          made.setStill(calm.matches);
          calm.addEventListener("change", onCalm);
          sizes = new ResizeObserver(() => made.resize());
          sizes.observe(host);
          if (autoplay) {
            sight = new IntersectionObserver((entries) => {
              for (const entry of entries) made.setActive(entry.isIntersecting);
            });
            sight.observe(host);
          }
          handlers.current.onReady?.(made);
        })
        .catch(() => fail("error"));
    }

    return () => {
      dead = true;
      calm.removeEventListener("change", onCalm);
      sizes?.disconnect();
      sight?.disconnect();
      stage?.dispose();
      stage = null;
      canvas?.remove();
    };
  }, [autoplay, glow]);

  return <div ref={hostRef} className={className ? `tpg-stage ${className}` : "tpg-stage"} />;
}
