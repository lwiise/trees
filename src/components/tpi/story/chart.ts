/**
 * The small growth chart of "Then watch it grow", and the figures of the live readout.
 *
 * The height comes from the 3D sapling (`saplingHeight`), the day is read off the
 * sample growth curve for that height, so the readout, the chart and the plant on
 * stage always agree. No dependency on the DOM.
 */
import { sampleGrowth } from "@/lib/tpi-story";
import { saplingHeight, saplingLeaves } from "../stage/spec";

const PTS = sampleGrowth.points;

/** Chart box in SVG units. */
export const CHART = { w: 300, h: 100, left: 24, right: 8, top: 8, bottom: 18 };

export const chartX = (day: number) => CHART.left + (day / sampleGrowth.days) * (CHART.w - CHART.left - CHART.right);
export const chartY = (cm: number) => CHART.h - CHART.bottom - (cm / sampleGrowth.heightCm) * (CHART.h - CHART.top - CHART.bottom);

/** The sample curve as an SVG path. */
export const chartPath = PTS.map(([d, cm], i) => `${i ? "L" : "M"}${chartX(d).toFixed(1)} ${chartY(cm).toFixed(1)}`).join(" ");

/** Day on the sample curve at which the sapling has a given height (centimetres). */
export function dayForHeight(cm: number) {
  if (cm <= PTS[0][1]) return PTS[0][0];
  for (let i = 1; i < PTS.length; i++) {
    const [d0, h0] = PTS[i - 1];
    const [d1, h1] = PTS[i];
    if (cm <= h1) return d0 + ((cm - h0) / Math.max(1e-6, h1 - h0)) * (d1 - d0);
  }
  return PTS[PTS.length - 1][0];
}

/** Share of the curve's length that lies before a given day (0..1), for drawing it as far as "today". */
const SEG = PTS.slice(1).map(([d, cm], i) => Math.hypot(chartX(d) - chartX(PTS[i][0]), chartY(cm) - chartY(PTS[i][1])));
const TOTAL = SEG.reduce((a, b) => a + b, 0);
export function chartShare(day: number) {
  let run = 0;
  for (let i = 1; i < PTS.length; i++) {
    const d0 = PTS[i - 1][0];
    const d1 = PTS[i][0];
    if (day <= d1) return (run + SEG[i - 1] * Math.min(1, Math.max(0, (day - d0) / (d1 - d0)))) / TOTAL;
    run += SEG[i - 1];
  }
  return 1;
}

export type Reading = { cm: number; day: number; leaves: number };

/**
 * What the instruments show for a growth value. Snapped to steps a person
 * would read off a ruler: half centimetres and whole days.
 */
export function readingFor(growth: number): Reading {
  const exact = saplingHeight(growth) * 100;
  const top = sampleGrowth.heightCm;
  // The sapling stops a hair under its nominal height: read the last step as reached.
  const cm = exact >= top - 0.08 ? top : Math.round(exact * 10) / 10;
  return { cm, day: Math.round(dayForHeight(Math.min(top, cm))), leaves: saplingLeaves(growth) };
}
