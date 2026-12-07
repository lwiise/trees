"use client";

/**
 * Dev-only: the sapling stage on its own, driven by the address.
 *
 *   ?preset=hero            one of hero, name, plant, trace, traceRecord, grow, growMacro (applied first)
 *   &growth=0.5&scan=0.5    any field of the stage state by name (applied after the preset)
 *   &bg=074D43              page colour behind the canvas (default #074D43, "transparent" for stills)
 *   &bg2=182219             colour painted below the scan line whenever scan > 0 (default #182219)
 *   &t=2                    draw one deterministic frame at that time (default 2)
 *   &live=1                 run the loop instead
 *   &dpr=1                  upper limit for the pixel ratio (default 2)
 *   &ink=F2EFE8             colour of the drawn look
 *   &anchors=1              show the anchors, the plant's box, the scan line and the ground line
 *
 * Sets `document.body.dataset.ready = "1"` after the first frame (or `dataset.error`),
 * and exposes `window.__stage` (the stage) and `window.__stageInfo` (the last frame's report).
 */
import { useEffect, useRef } from "react";
import { STAGE_PRESET_NAMES, stagePresets, type StagePresetName } from "@/components/tpi/stage/presets";
import { STATE_KEYS } from "@/components/tpi/stage/spec";
import type { AnchorName, FrameInfo, Stage, StageState } from "@/components/tpi/stage/types";

type LabWindow = Window & {
  __stage?: Stage;
  __stageInfo?: FrameInfo;
  __stageProgress?: number[];
  /** For scripts: apply a look by name with overrides, or change the colours behind the canvas. */
  __stageLab?: {
    look(name: StagePresetName | null, extra?: Partial<StageState>, time?: number): void;
    colours(bg: string, bg2: string): void;
  };
};

const ANCHORS: AnchorName[] = ["collar", "stem", "leaf", "tip", "root", "site", "plot", "ledger"];
const colour = (v: string | null, fallback: string) => (!v ? fallback : /^[0-9a-f]{3,8}$/i.test(v) ? `#${v}` : v);
const isPreset = (v: string | null): v is StagePresetName => v !== null && (STAGE_PRESET_NAMES as string[]).includes(v);

export default function StageLab() {
  const rootRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const bgEl = bgRef.current;
    const night = nightRef.current;
    const host = hostRef.current;
    const over = overRef.current;
    const note = noteRef.current;
    if (!root || !bgEl || !night || !host || !over || !note) return;
    // A canvas of its own for every run of this effect: disposing a stage gives
    // its WebGL context back, and a canvas can never get a second one.
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
    host.appendChild(canvas);
    const win = window as LabWindow;
    const q = new URLSearchParams(window.location.search);
    const bg = colour(q.get("bg"), "#074D43");
    const bg2 = colour(q.get("bg2"), "#182219");
    bgEl.style.background = bg;
    night.style.background = bg2;

    // For stills: nothing behind the canvas at all.
    const undo: (() => void)[] = [];
    if (bg === "transparent") {
      for (const el of [document.documentElement, document.body, root.closest(".tpi")]) {
        if (!(el instanceof HTMLElement)) continue;
        const before = el.style.background;
        el.style.background = "transparent";
        undo.push(() => {
          el.style.background = before;
        });
      }
    }

    const preset = q.get("preset");
    const live = q.get("live") === "1";
    const time = q.get("t") !== null ? Number(q.get("t")) || 0 : 2;
    const showAnchors = q.get("anchors") === "1";
    const maxDpr = Number(q.get("dpr")) > 0 ? Number(q.get("dpr")) : 2;

    const apply = (stage: Stage) => {
      const patch: Partial<StageState> = {};
      if (isPreset(preset)) Object.assign(patch, stagePresets(window.innerWidth / window.innerHeight)[preset]);
      for (const key of STATE_KEYS) {
        const v = q.get(key);
        if (v !== null && v !== "" && Number.isFinite(Number(v))) patch[key] = Number(v);
      }
      stage.set(patch);
    };

    // Markers for what the stage reports.
    const dots = new Map<AnchorName, HTMLElement>();
    let boxEl: HTMLElement | null = null;
    let scanEl: HTMLElement | null = null;
    let groundEl: HTMLElement | null = null;
    if (showAnchors) {
      const mk = (css: string) => {
        const el = document.createElement("div");
        el.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;" + css;
        over.appendChild(el);
        return el;
      };
      boxEl = mk("border:1px dashed rgba(184,229,186,.7);");
      scanEl = mk("width:100%;height:0;border-top:1px solid rgba(17,193,167,.9);");
      groundEl = mk("width:100%;height:0;border-top:1px dotted rgba(242,239,232,.5);");
      for (const name of ANCHORS) {
        const el = mk(
          "width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;border:1px solid #F2EFE8;background:rgba(17,193,167,.85);" +
            "font:10px/1 var(--ff-tpi-mono),monospace;color:#F2EFE8;white-space:nowrap;text-indent:13px;letter-spacing:.04em;text-transform:uppercase;",
        );
        el.textContent = name;
        dots.set(name, el);
      }
    }

    const onFrame = (info: FrameInfo) => {
      win.__stageInfo = info;
      const scan = win.__stage?.state.scan ?? 0;
      night.style.display = scan > 0 ? "block" : "none";
      night.style.clipPath = `inset(${info.scanY.toFixed(2)}px 0 0 0)`;
      if (!showAnchors) return;
      for (const name of ANCHORS) {
        const a = info.anchors[name];
        const el = dots.get(name);
        if (!el) continue;
        el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`;
        el.style.opacity = a.visible ? "1" : "0.18";
      }
      if (boxEl) {
        const b = info.box;
        boxEl.style.transform = `translate(${b.left.toFixed(1)}px, ${b.top.toFixed(1)}px)`;
        boxEl.style.width = `${Math.max(0, b.right - b.left).toFixed(1)}px`;
        boxEl.style.height = `${Math.max(0, b.bottom - b.top).toFixed(1)}px`;
      }
      if (scanEl) scanEl.style.transform = `translateY(${info.scanY.toFixed(1)}px)`;
      if (groundEl) groundEl.style.transform = `translateY(${info.groundY.toFixed(1)}px)`;
      note.textContent =
        `${(info.height * 100).toFixed(1)} cm · ${info.leafCount} leaves · ${Math.round(info.pxPerMeter)} px/m · ` +
        `scan window ${info.scanWindow.bottom.toFixed(2)} to ${info.scanWindow.top.toFixed(2)}`;
    };

    let dead = false;
    let stage: Stage | null = null;
    let onResize: (() => void) | null = null;
    win.__stageProgress = [];
    note.textContent = "loading 0 / 7";

    import("@/components/tpi/stage/engine")
      .then(({ createStage }) =>
        createStage({
          canvas,
          maxDpr,
          guard: false,
          onProgress: (loaded, total) => {
            win.__stageProgress?.push(loaded);
            if (!dead) note.textContent = `loading ${loaded} / ${total}`;
          },
          onContextLost: () => {
            document.body.dataset.error = "context lost";
          },
        }),
      )
      .then((made) => {
        if (dead) {
          made.dispose();
          return;
        }
        stage = made;
        win.__stage = made;
        note.textContent = "";
        const ink = q.get("ink");
        if (ink) made.setInk(colour(ink, "#F2EFE8"));
        made.onFrame(onFrame);
        apply(made);
        if (live) made.setActive(true);
        else made.renderAt(time);
        onResize = () => {
          made.resize();
          apply(made);
          if (!live) made.renderAt(time);
        };
        window.addEventListener("resize", onResize);
        win.__stageLab = {
          look(name, extra, at) {
            const looks = stagePresets(window.innerWidth / window.innerHeight);
            made.set({ ...(name ? looks[name] : {}), ...extra });
            made.renderAt(at ?? time);
          },
          colours(a, b) {
            bgEl.style.background = a;
            night.style.background = b;
          },
        };
        document.body.dataset.ready = "1";
      })
      .catch((err: unknown) => {
        document.body.dataset.error = err instanceof Error ? err.message : String(err);
        note.textContent = "The stage could not start.";
      });

    return () => {
      dead = true;
      if (onResize) window.removeEventListener("resize", onResize);
      stage?.dispose();
      stage = null;
      delete win.__stage;
      delete win.__stageInfo;
      delete win.__stageLab;
      delete document.body.dataset.ready;
      for (const fn of undo) fn();
      over.replaceChildren();
      canvas.remove();
    };
  }, []);

  return (
    <main ref={rootRef} style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      <div ref={bgRef} style={{ position: "absolute", inset: 0 }} />
      <div ref={nightRef} style={{ position: "absolute", inset: 0, display: "none" }} />
      <div ref={hostRef} style={{ position: "absolute", inset: 0 }} />
      <div ref={overRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
      <p
        ref={noteRef}
        style={{
          position: "absolute",
          left: 16,
          bottom: 12,
          margin: 0,
          font: "11px/1.4 var(--ff-tpi-mono), monospace",
          letterSpacing: "0.04em",
          color: "rgba(242,239,232,.7)",
          pointerEvents: "none",
        }}
      />
    </main>
  );
}
