"use client";

import { useRef, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { whereUi, type TpiProject } from "@/lib/tpi-map";
import { clock } from "./clock";
import { AXIS, civil, dayNumber, formatCount, formatDay, getPlot, plantedBy } from "./trees";

/**
 * The time axis: a small instrument that shows the planting season of one plot.
 * A baseline, a short tick per month and a taller one per quarter, the planting
 * days as bars, the field checks as squares, and a square marker for the date
 * the map is showing. Drag it, use the arrow keys, or press play.
 */

const SPAN = AXIS.to - AXIS.from;
const at = (day: number) => `${(((day - AXIS.from) / SPAN) * 100).toFixed(3)}%`;
const LETTERS = "JFMAMJJASOND";

/** The first day of every month on the axis. */
const MONTHS = (() => {
  const out: { day: number; letter: string; quarter: boolean; year: number | null }[] = [];
  let { y, m } = civil(AXIS.from);
  for (;;) {
    const day = dayNumber(`${y}-${String(m).padStart(2, "0")}-01`);
    if (day > AXIS.to) break;
    if (day >= AXIS.from) out.push({ day, letter: LETTERS[m - 1], quarter: (m - 1) % 3 === 0, year: m === 1 ? y : null });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
})();

const TODAY_SHARE = at(AXIS.today);

export default function TimeAxis({ project, hidden }: { project: TpiProject; hidden: boolean }) {
  const state = useSyncExternalStore(clock.subscribe, clock.get, clock.getServer);
  const dragging = useRef(false);

  const T = whereUi.time;
  const plot = getPlot(project.id);
  // Until the clock has been told about this plot, the axis shows today.
  const day = state.project === project.id ? state.day : AXIS.today;
  const playing = state.project === project.id && state.playing;
  const count = plantedBy(plot, day);

  // How many trees went into the ground on each planting day: the height of its bar.
  const events: { day: number; n: number }[] = [];
  for (const d of plot.days) {
    const last = events[events.length - 1];
    if (last && last.day === d) last.n += 1;
    else events.push({ day: d, n: 1 });
  }
  const most = Math.max(1, ...events.map((e) => e.n));
  const check = dayNumber(project.fieldCheck.date);
  const next = dayNumber(project.nextCheck.date);

  const dayFrom = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return AXIS.from + ((e.clientX - box.left) / Math.max(1, box.width)) * SPAN;
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    clock.seek(dayFrom(e));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) clock.seek(dayFrom(e));
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 7 : 1;
    let to: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") to = day + step;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to = day - step;
    else if (e.key === "PageUp") to = day + 30;
    else if (e.key === "PageDown") to = day - 30;
    else if (e.key === "Home") to = AXIS.from;
    else if (e.key === "End") to = AXIS.today;
    if (to === null) return;
    e.preventDefault();
    e.stopPropagation();
    clock.seek(to);
  };

  return (
    <div className="tpm-time" data-playing={playing ? "1" : "0"} data-hidden={hidden ? "1" : "0"} inert={hidden}>
      <div className="tpm-time__head">
        <span className="tpm-k">
          {T.title} · {project.plot.name}
        </span>
        <span className="tpm-time__date tpi-num">{formatDay(day)}</span>
      </div>

      <div className="tpm-time__row">
        <button type="button" className="tpm-time__play" aria-label={playing ? T.pause : T.play} onClick={() => clock.toggle()}>
          {playing ? (
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3 2v8M9 2v8" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          ) : (
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3.2 1.8 10 6l-6.8 4.2Z" fill="currentColor" />
            </svg>
          )}
        </button>

        <div
          className="tpm-time__track"
          role="slider"
          tabIndex={hidden ? -1 : 0}
          aria-label={T.slider}
          aria-valuemin={AXIS.from}
          aria-valuemax={AXIS.today}
          aria-valuenow={day}
          aria-valuetext={`${formatDay(day, "long")}: ${formatCount(count)} ${T.of} ${formatCount(plot.trees.length)} ${T.mapped} ${T.inGround}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onKey}
        >
          <span className="tpm-time__base" style={{ width: TODAY_SHARE }} />
          <span className="tpm-time__future" style={{ left: TODAY_SHARE }} />
          <span className="tpm-time__done" style={{ width: at(day) }} />

          {MONTHS.map((m) => (
            <span key={m.day} className="tpm-time__tick" data-q={m.quarter ? "1" : "0"} data-future={m.day > AXIS.today ? "1" : "0"} style={{ left: at(m.day) }}>
              <i>{m.letter}</i>
              {m.year ? <b>{m.year}</b> : null}
            </span>
          ))}

          {events.map((e) => (
            <span
              key={e.day}
              className="tpm-time__bar"
              data-on={e.day <= day ? "1" : "0"}
              style={{ left: at(e.day), "--tpm-n": (0.25 + 0.75 * (e.n / most)).toFixed(3) } as CSSProperties}
            />
          ))}

          <span className="tpm-time__check" data-on={check <= day ? "1" : "0"} style={{ left: at(check) }} title={`${project.fieldCheck.label}, ${formatDay(check)}`} />
          <span className="tpm-time__check tpm-time__check--due" style={{ left: at(next) }}>
            <i>
              {project.nextCheck.label}, {whereUi.record.due} {formatDay(next, "month")}
            </i>
          </span>

          <span className="tpm-time__today" style={{ left: TODAY_SHARE }}>
            <i>{T.today}</i>
          </span>

          <span className="tpm-time__marker" style={{ left: at(day) }} />
        </div>
      </div>

      {/* The legend of the dots on the map, with what it counts at the date shown. */}
      <p className="tpm-time__legend">
        <span data-kind="in">
          <b className="tpi-num">{formatCount(count)}</b> {T.legendPlanted}
        </span>
        <span data-kind="due">
          <b className="tpi-num">{formatCount(plot.trees.length - count)}</b> {T.legendDue}
        </span>
      </p>
    </div>
  );
}
