"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Sapling } from "./sapling";

/**
 * The growing sapling.
 *
 * Live mode renders it in WebGL. If WebGL is missing, fails, or the device
 * cannot hold a smooth frame rate, it switches to a pre-rendered frame
 * sequence of the very same scene, driven by the same growth value.
 *
 *   ?plant=live    force the real-time scene
 *   ?plant=video   force the pre-rendered sequence
 */
export type PlantApi = {
  /** 0 = bare cracked earth, 1 = the full sapling. */
  setGrowth(g: number): void;
  /** Pause rendering while the plant is hidden. */
  setActive(on: boolean): void;
  /** Resolves when the first frame can be shown (never rejects). */
  whenReady(): Promise<void>;
};

const FRAMES = 96;
const FRAME_W = 2304;
const FRAME_H = 1200;
/** The live camera's lens shift, in stage heights (see resize() in sapling.ts). */
const LENS = 0.205 / (2 * Math.tan((27 * Math.PI) / 360));
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const frameUrl = (i: number) => `/plant/frames/f${String(i).padStart(3, "0")}.webp`;

type Mode = "pending" | "live" | "frames";

const PlantCanvas = forwardRef<PlantApi, { className?: string; background?: string }>(function PlantCanvas(
  { className, background = "#f6f0e4" },
  ref,
) {
  const liveRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>("pending");
  const [shown, setShown] = useState(false);

  const growth = useRef(0);
  const active = useRef(true);
  const sapling = useRef<Sapling | null>(null);
  const modeRef = useRef<Mode>("pending");
  const frames = useRef<(HTMLImageElement | null)[]>([]);
  const drawFrame = useRef<() => void>(() => {});
  const readyResolve = useRef<() => void>(() => {});
  const ready = useRef<Promise<void> | null>(null);
  if (!ready.current) ready.current = new Promise<void>((res) => (readyResolve.current = res));

  useImperativeHandle(
    ref,
    () => ({
      setGrowth(g) {
        growth.current = g;
        if (modeRef.current === "live") sapling.current?.setGrowth(g);
        else if (modeRef.current === "frames") drawFrame.current();
      },
      setActive(on) {
        active.current = on;
        if (modeRef.current === "live") sapling.current?.setActive(on);
      },
      whenReady: () => ready.current!,
    }),
    [],
  );

  useEffect(() => {
    let dead = false;
    const q = new URLSearchParams(window.location.search).get("plant");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const markReady = () => {
      if (dead) return;
      setShown(true);
      readyResolve.current();
    };

    /* ---------- pre-rendered sequence ---------- */
    const startFrames = () => {
      if (dead) return;
      modeRef.current = "frames";
      setMode("frames");
      sapling.current?.dispose();
      sapling.current = null;
      const canvas = framesRef.current;
      if (!canvas) return markReady();
      const ctx = canvas.getContext("2d");
      const imgs: (HTMLImageElement | null)[] = new Array(FRAMES).fill(null);
      frames.current = imgs;

      const fit = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
        drawFrame.current();
      };
      drawFrame.current = () => {
        if (!ctx) return;
        const want = Math.round(Math.min(1, Math.max(0, growth.current)) * (FRAMES - 1));
        // nearest frame that has arrived
        let img: HTMLImageElement | null = null;
        for (let d = 0; d < FRAMES && !img; d++) {
          img = imgs[want - d] ?? imgs[want + d] ?? null;
        }
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (!img) return;
        // Same framing as the live camera. The frames are wider than any screen
        // needs and carry the full lens shift: fill the height, then slide the
        // frame so the plant lands where the live lens would put it.
        const cw = canvas.width;
        const ch = canvas.height;
        let s = ch / FRAME_H;
        let w = FRAME_W * s;
        let x = 0.5 * cw - smooth(1.05, 1.6, cw / ch) * LENS * ch - (0.5 * w - LENS * ch);
        if (w < cw) {
          s = cw / FRAME_W;
          w = cw;
          x = 0;
        }
        x = Math.min(0, Math.max(cw - w, x));
        ctx.drawImage(img, x, ch - FRAME_H * s, w, FRAME_H * s);
      };
      const loadOne = (i: number) =>
        new Promise<void>((res) => {
          const im = new Image();
          im.decoding = "async";
          im.onload = () => {
            imgs[i] = im;
            if (!dead) drawFrame.current();
            res();
          };
          im.onerror = () => res();
          im.src = frameUrl(i);
        });
      const ro = new ResizeObserver(fit);
      ro.observe(canvas);
      fit();
      // First and last frame first, then fill in the rest in coarse-to-fine order.
      Promise.all([loadOne(0), loadOne(FRAMES - 1)]).then(async () => {
        markReady();
        const order: number[] = [];
        for (let step = 16; step >= 1; step = Math.floor(step / 2)) {
          for (let i = step; i < FRAMES - 1; i += step) if (!order.includes(i)) order.push(i);
        }
        for (let k = 0; k < order.length && !dead; k += 6) {
          await Promise.all(order.slice(k, k + 6).map(loadOne));
        }
      });
      cleanups.push(() => ro.disconnect());
    };

    /* ---------- real-time scene ---------- */
    const cleanups: (() => void)[] = [];
    const startLive = async () => {
      const canvas = liveRef.current;
      if (!canvas) return startFrames();
      try {
        const probe = document.createElement("canvas").getContext("webgl2");
        if (!probe) throw new Error("no webgl2");
        const { createSapling } = await import("./sapling");
        if (dead) return;
        const s = await createSapling({
          canvas,
          background,
          maxDpr: 2,
          onSlow: () => {
            if (q !== "live") startFrames();
          },
        });
        if (dead) return s.dispose();
        sapling.current = s;
        modeRef.current = "live";
        setMode("live");
        s.setWind(reduce ? 0 : 1);
        s.setGrowth(growth.current);
        s.setActive(active.current && !reduce);
        const ro = new ResizeObserver(() => s.resize());
        ro.observe(canvas);
        const onMove = (e: PointerEvent) => {
          s.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        };
        if (!reduce) window.addEventListener("pointermove", onMove, { passive: true });
        const onLost = (e: Event) => {
          e.preventDefault();
          startFrames();
        };
        canvas.addEventListener("webglcontextlost", onLost);
        cleanups.push(() => {
          ro.disconnect();
          window.removeEventListener("pointermove", onMove);
          canvas.removeEventListener("webglcontextlost", onLost);
        });
        markReady();
      } catch {
        startFrames();
      }
    };

    if (q === "video" || q === "frames") startFrames();
    else startLive();

    return () => {
      dead = true;
      cleanups.forEach((f) => f());
      sapling.current?.dispose();
      sapling.current = null;
    };
  }, [background]);

  return (
    <div className={className} style={{ background }} aria-hidden="true">
      <canvas
        ref={liveRef}
        className="absolute inset-0 h-full w-full"
        style={{ opacity: shown && mode === "live" ? 1 : 0, transition: "opacity 1.2s ease", display: mode === "frames" ? "none" : "block" }}
      />
      <canvas
        ref={framesRef}
        className="absolute inset-0 h-full w-full"
        style={{ opacity: shown && mode === "frames" ? 1 : 0, transition: "opacity 1.2s ease", display: mode === "frames" ? "block" : "none" }}
      />
    </div>
  );
});

export default PlantCanvas;
