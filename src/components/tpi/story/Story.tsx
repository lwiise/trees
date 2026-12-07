"use client";

/**
 * Sections 1 and 2 of the Then Plant It page: the opening and "How it works".
 *
 * One pinned stage, full window; the sapling never leaves it and scroll is the
 * playhead. This file is the markup and the few coarse pieces of React state
 * (current beat, chosen project, live stage or stills). Everything that moves
 * is in `film.ts` (wiring), `timeline.ts` (the one GSAP timeline) and
 * `overlay.ts` (per-frame drawing over the stage).
 *
 * Props: `reveal` is a CSS selector for the next section's pinned stage. The
 * story keeps it clipped to a circle of radius 0 and opens it at the end.
 */
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { brand, namesake, ongoingCharity } from "@/lib/tpi-brand";
import { projects } from "@/lib/tpi-map";
import {
  chapters,
  growCard,
  how,
  opening,
  plantCard,
  sampleGrowth,
  sampleRecord,
  sampleRecordExtra,
  storyBeats,
  storyUi,
  traceCard,
  traceSteps,
} from "@/lib/tpi-story";
import StageCanvas from "../stage/StageCanvas";
import { scrollToTarget } from "../shell/store";
import { CHART, chartPath, chartX, chartY } from "./chart";
import Fallback from "./Fallback";
import { createFilm, HOW_AT, type Film, type Layout } from "./film";
import Loader from "./Loader";
import "./story.css";

type ProjectId = (typeof projects)[number]["id"];

const [visionBefore] = brand.vision.split(brand.visionEmphasis);
const VISION_WORDS = visionBefore.trim().split(" ");
const EMPHASIS_WORDS = brand.visionEmphasis.trim().split(" ");

/** The quotation, word by word. The words of the last line that become the name are marked. */
const QUOTE = namesake.lines.map((line, i) => {
  const last = i === namesake.lines.length - 1;
  let k = 0;
  return {
    line,
    words: line.split(" ").map((word) => {
      const name = last && k < namesake.nameWords.length && word === namesake.nameWords[k];
      if (name) k++;
      return { word, name };
    }),
  };
});

const CLAIMS = chapters.map((c) => {
  const [first, ...rest] = c.claim.split(" ");
  return { id: c.id, first, rest };
});

const RULER_TICKS = Array.from({ length: 31 }, (_, i) => i);
const RULER_LABELS = [0, 5, 10, 15, 20, 25, 30];

const shortDate = (long: string) => {
  const [d, m, y] = long.split(" ");
  return `${d} ${m.slice(0, 3)} ${y}`.toUpperCase();
};

/** SAMPLE record of the tree that is traced: the first sample tree of the chosen project. */
function recordOf(id: ProjectId) {
  const p = projects.find((x) => x.id === id) ?? projects[0];
  const tree = p.trees_sample[0];
  return {
    id: tree.id,
    species: `${tree.species} · ${p.latin[0]}`,
    coords: sampleRecordExtra[p.id].coords,
    planted: shortDate(tree.planted),
    photo: sampleRecordExtra[p.id].photo,
    partner: p.partner,
    hash: tree.hash,
    block: tree.block,
    status: sampleRecord.status,
  };
}

const RECORD_ROWS = ["id", "species", "coords", "planted", "photo", "partner", "hash", "block", "status"] as const;
/** The four cells that stay on a phone. */
const RECORD_SHORT: readonly string[] = ["id", "coords", "hash", "status"];

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function Down() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3v10M4 9l4 4 4-4" />
    </svg>
  );
}

function Frame() {
  return (
    <div className="tpi-frame tps-frame" aria-hidden="true">
      <i className="tpi-mark" data-m="tl" />
      <i className="tpi-mark" data-m="tr" />
      <i className="tpi-mark" data-m="bl" />
      <i className="tpi-mark" data-m="br" />
    </div>
  );
}

function Claim({ id, first, rest }: { id: string; first: string; rest: string[] }) {
  return (
    <p className="tps-claim" data-claim={id}>
      <span className="tps-claim__a">
        <span data-cw="0">{first}</span>
      </span>
      <span className="tps-claim__b">
        {rest.map((w, i) => (
          <span key={i}>
            <span data-cw={i + 1}>{w}</span>
            {i < rest.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </p>
  );
}

export default function Story({ reveal }: { reveal?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const h1Id = `${uid}-h1`;
  const h2Id = `${uid}-h2`;
  const inkId = `${uid}-ink`;
  const accentId = `${uid}-accent`;
  const haloId = `${uid}-halo`;
  const ink = `url(#${inkId})`;
  const accent = `url(#${accentId})`;
  const halo = `url(#${haloId})`;

  const rootRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<Film | null>(null);

  const [beat, setBeat] = useState(0);
  const [project, setProject] = useState<ProjectId>("ma");
  const [still, setStill] = useState(false);
  const [layout, setLayout] = useState<Layout>("wide");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const film = createFilm({
      root,
      reveal,
      onBeat: setBeat,
      onLayout: setLayout,
      onStill: setStill,
    });
    filmRef.current = film;
    return () => {
      filmRef.current = null;
      film.destroy();
    };
  }, [reveal]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const el = document.querySelector<HTMLElement>(href);
    if (!el) return;
    e.preventDefault();
    scrollToTarget(el);
    history.replaceState(null, "", href);
  };

  const record = recordOf(project);
  const chosen = projects.find((p) => p.id === project) ?? projects[0];

  return (
    <div ref={rootRef} id="top" className="tps-story" data-layout="wide" data-mode="live">
      <div className="tps-pin" data-tone="dark" data-stage="green" data-intro="1">
        <a className="tps-skip" href={storyUi.skipHref} aria-label={storyUi.skip} onClick={(e) => go(e, storyUi.skipHref)}>
          <span className="tps-skip__long">{storyUi.skip}</span>
          <span className="tps-skip__short">{storyUi.skipShort}</span>
          <Down />
        </a>

        {/* ---- Behind the plant: stage colour, claims, the night below the scan line ---- */}
        <div className="tps-bg">
          <Frame />
        </div>
        <div className="tps-claims tps-claims--day" aria-hidden="true">
          <div className="tps-claims__x">
            <Claim {...CLAIMS[0]} />
            <Claim {...CLAIMS[2]} />
          </div>
          <div className="tps-fly">
            <span data-fly="0" data-side="right">
              <i>{namesake.nameWords[0]}</i>
              <i>{CLAIMS[0].first}</i>
            </span>
            <span data-fly="1" data-side="left">
              <i>{CLAIMS[0].rest.join(" ")}</i>
            </span>
          </div>
        </div>
        <div className="tps-night" data-tone="dark">
          <Frame />
          <div className="tps-claims tps-claims--night" aria-hidden="true">
            <div className="tps-claims__x">
              <Claim {...CLAIMS[1]} />
            </div>
          </div>
        </div>

        {still ? <Fallback tall={layout === "tall"} /> : null}
        <StageCanvas
          className="tps-canvas"
          autoplay={false}
          onProgress={(loaded, total) => filmRef.current?.progress(loaded, total)}
          onReady={(stage) => filmRef.current?.stageReady(stage)}
          onFail={() => filmRef.current?.stageFailed()}
        />
        <div className="tps-drag" data-on="0" aria-hidden="true" />
        <div className="tps-shade tps-blk" aria-hidden="true" />

        {/* ---- The drawing over the stage: ruler, tip, leader lines, brackets, the circle's edge ---- */}
        <svg className="tps-svg" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={inkId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900" data-grad="1">
              <stop offset="1" className="tps-stop tps-stop--day" />
              <stop offset="1" className="tps-stop tps-stop--night" />
            </linearGradient>
            <linearGradient id={accentId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900" data-grad="1">
              <stop offset="1" className="tps-stop tps-stop--aday" />
              <stop offset="1" className="tps-stop tps-stop--anight" />
            </linearGradient>
            <linearGradient id={haloId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900" data-grad="1">
              <stop offset="1" className="tps-stop tps-stop--hday" />
              <stop offset="1" className="tps-stop tps-stop--hnight" />
            </linearGradient>
            {/* The ruler is drawn in its own units (centimetres from the ground): its two inks are placed in those units every frame. */}
            <linearGradient id={`${inkId}-r`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900" data-grad="ruler">
              <stop offset="1" className="tps-stop tps-stop--day" />
              <stop offset="1" className="tps-stop tps-stop--night" />
            </linearGradient>
            <linearGradient id={`${haloId}-r`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900" data-grad="ruler">
              <stop offset="1" className="tps-stop tps-stop--hday" />
              <stop offset="1" className="tps-stop tps-stop--hnight" />
            </linearGradient>
          </defs>

          <g className="tps-ov" opacity="0">
            {/* Every line twice: a wide one in the colour of the stage under a thin one in ink, so the drawing stays readable over the big type. */}
            {[`url(#${haloId}-r)`, `url(#${inkId}-r)`].map((paint, k) => (
              <g key={k} className={k ? "tps-ruler" : "tps-ruler tps-halo"} stroke={paint}>
                <line className="tps-thin tps-ruler__main" x1="0" y1="0" x2="0" y2="-10" strokeOpacity={k ? 0.62 : 0.8} />
                {RULER_TICKS.map((t) => (
                  <line key={t} className="tps-thin" data-tick={t} x1={t % 5 === 0 ? -10 : -5} y1={-t} x2="0" y2={-t} strokeOpacity={k ? (t % 5 === 0 ? 0.75 : 0.42) : 0.8} />
                ))}
              </g>
            ))}
            {RULER_LABELS.map((t) => (
              <text key={t} className="tps-lined" data-rl={t} x="0" y="0" textAnchor="end" fill={ink} fillOpacity="0.62" stroke={halo}>
                {t}
              </text>
            ))}
            <line className="tps-datum tps-halo" stroke={halo} strokeOpacity="0.8" />
            <line className="tps-datum" stroke={ink} strokeOpacity="0.42" strokeDasharray="2 4" />
            <line className="tps-tipline tps-halo" stroke={halo} strokeOpacity="0.8" />
            <line className="tps-tipline" stroke={accent} strokeOpacity="0.8" strokeDasharray="2 4" />
            <circle className="tps-tipring" r="8" fill="none" stroke={accent} strokeOpacity="0.4" />
            <circle className="tps-tipdot" r="3" fill={accent} />
            <text className="tps-tiptext tps-lined" textAnchor="start" fill={ink} fillOpacity="0.95" stroke={halo}>
              {" "}
            </text>
            <text className="tps-unit tps-lined" textAnchor="end" fill={ink} fillOpacity="0.5" stroke={halo}>
              {storyUi.ruler.unit}
            </text>
          </g>

          {(["plant", "trace", "grow"] as const).map((name) => (
            <g key={name} className="tps-leader" data-l={name} opacity="0">
              <path className="tps-halo" fill="none" stroke={halo} strokeOpacity="0.8" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
              <path fill="none" stroke={accent} strokeOpacity="0.8" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
              <rect width="5" height="5" x="-2.5" y="-2.5" fill={accent} />
              <circle data-p="ring" r="8.5" fill="none" stroke={accent} strokeOpacity="0.45" />
              <circle data-p="dot" r="3.5" fill={accent} />
            </g>
          ))}

          <g className="tps-brackets" opacity="0" fill="none" stroke={accent} strokeWidth="1.25">
            <path />
            <path />
            <path />
            <path />
          </g>

          <circle className="tps-ring" r="0" fill="none" opacity="0" />
          <circle className="tps-land" r="4.5" opacity="0" />
        </svg>

        {/* ---- Section 1: the opening ---- */}
        <section className="tps-sec tps-opening" aria-labelledby={h1Id}>
          <p className="tps-corner tps-corner--tl tpi-tag tps-toptag">
            <span className="tps-in">{opening.tag}</span>
          </p>
          <p className="tps-corner tps-corner--tr tpi-tag tps-heroblk">
            <span className="tps-in" style={{ "--d": "0.5s" } as CSSProperties}>
              {opening.eyebrow}
            </span>
          </p>

          <div className="tps-hero tps-heroblk">
            <h1 id={h1Id} className="tps-h1 tpi-display">
              {VISION_WORDS.map((w, i) => (
                <span key={i}>
                  <span className="tps-w">
                    <span>{w}</span>
                  </span>{" "}
                </span>
              ))}
              <em>
                {EMPHASIS_WORDS.map((w, i) => (
                  <span key={i}>
                    <span className="tps-w">
                      <span>{w}</span>
                    </span>
                    {i < EMPHASIS_WORDS.length - 1 ? " " : null}
                  </span>
                ))}
              </em>
            </h1>
            <div className="tps-hero__cta tps-in" style={{ "--d": "0.75s" } as CSSProperties}>
              <a className="tpi-btn tpi-btn--primary" href={opening.primary.href} onClick={(e) => go(e, opening.primary.href)}>
                {opening.primary.label}
                <Arrow />
              </a>
              <a className="tpi-btn tpi-btn--ghost" href={opening.secondary.href} onClick={(e) => go(e, opening.secondary.href)}>
                {opening.secondary.label}
              </a>
            </div>
          </div>

          <p className="tps-corner tps-corner--bl tpi-tag tps-heroblk">
            <span className="tps-in" style={{ "--d": "0.95s" } as CSSProperties}>
              {brand.tagline}
            </span>
          </p>
          <p className="tps-cue tps-k tps-heroblk" aria-hidden="true">
            <span className="tps-in" style={{ "--d": "1.1s" } as CSSProperties}>
              {opening.cue}
            </span>
            <i />
          </p>

          <div className="tps-name tps-blk">
            <p className="tps-name__label tpi-tag">{opening.whyTheName}</p>
            <blockquote className="tps-quote">
              {QUOTE.map((q, i) => (
                <span key={i} className="tps-quote__line">
                  <span className="tpi-sr">{q.line} </span>
                  <span aria-hidden="true">
                    {q.words.map((w, j) => (
                      <span key={j}>
                        <span className="tpi-ch" data-nw={w.name ? "1" : undefined}>
                          {w.word}
                          {w.name ? <span className="tps-nw__a">{w.word}</span> : null}
                        </span>
                        {j < q.words.length - 1 ? " " : null}
                      </span>
                    ))}
                  </span>
                </span>
              ))}
            </blockquote>
            <p className="tps-attr tps-k tps-blk">
              <i aria-hidden="true" />
              <span>{namesake.speaker}</span>
              <span className="tps-attr__dot" aria-hidden="true">
                ·
              </span>
              <cite>{namesake.reference}</cite>
            </p>
          </div>
        </section>

        {/* ---- Section 2: how it works ---- */}
        <section className="tps-sec tps-how" aria-labelledby={h2Id}>
          <header className="tps-head tps-blk">
            <p className="tpi-tag">{how.tag}</p>
            <h2 id={h2Id} className="tps-h2">
              {how.heading}
            </h2>
            <p className="tps-count tps-k" aria-hidden="true">
              <span className="tps-count__n">
                {chapters.map((c) => (
                  <span key={c.id}>{c.n}</span>
                ))}
              </span>
              <i />
              <span>{String(chapters.length).padStart(2, "0")}</span>
            </p>
          </header>

          {/* Then plant it. */}
          <article className="tps-ch" data-ch="plant" aria-labelledby={`${uid}-c0`}>
            <h3 id={`${uid}-c0`} className="tpi-sr">
              {chapters[0].claim}
            </h3>
            <div className="tps-copy tps-blk" data-ch="plant">
              <p className="tps-kicker">{chapters[0].kicker}</p>
              <p className="tps-text">{chapters[0].text}</p>
            </div>
            <div className="tps-card tps-card--plant tps-blk" data-ch="plant">
              <div className="tps-card__head">
                <p className="tps-card__title">{plantCard.title}</p>
                <p className="tps-k">{plantCard.step}</p>
              </div>
              <ul className="tps-rows">
                {projects.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="tps-row" aria-pressed={project === p.id} onClick={() => setProject(p.id)}>
                      <span className="tps-row__mark" aria-hidden="true" />
                      <span className="tps-row__name">
                        {p.country}
                        <small>{p.region}</small>
                      </span>
                      <span className="tps-row__sub tps-k">{p.species.join(" · ")}</span>
                      <span className="tps-row__state tps-k" aria-hidden="true">
                        {project === p.id ? plantCard.chosen : plantCard.choose}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="tps-card__foot">
                <p className="tps-note tps-k">{plantCard.note}</p>
                <p className="tps-k" aria-live="polite">
                  {chosen.place}, {chosen.country}
                </p>
              </div>
            </div>
            <p className="tps-hint tps-k tps-blk" aria-hidden="true">
              <svg viewBox="0 0 30 14" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 7h28M5 3 1 7l4 4M25 3l4 4-4 4" />
              </svg>
              {storyUi.drag}
            </p>
          </article>

          {/* Then trace it. */}
          <article className="tps-ch" data-ch="trace" aria-labelledby={`${uid}-c1`}>
            <h3 id={`${uid}-c1`} className="tpi-sr">
              {chapters[1].claim}
            </h3>
            <div className="tps-copy tps-blk" data-ch="trace">
              <p className="tps-kicker">{chapters[1].kicker}</p>
              <p className="tps-text">{chapters[1].text}</p>
            </div>
            <div className="tps-card tps-card--trace tps-blk" data-ch="trace">
              <div className="tps-card__head">
                <p className="tps-card__title">{traceCard.title}</p>
                <p className="tps-dots" aria-hidden="true">
                  {traceSteps.map((s) => (
                    <i key={s.id} data-on="0" />
                  ))}
                </p>
                <p className="tps-k tpi-num">{record.id}</p>
              </div>
              <ol className="tps-steps">
                {traceSteps.map((s, i) => (
                  <li key={s.id} className="tps-step" data-step={i}>
                    <span className="tps-step__n tps-k" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <span className="tps-step__label">{s.label}</span>
                      <span className="tps-step__detail">{s.detail}</span>
                    </span>
                    <svg className="tps-step__check" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m3 8.5 3.2 3.2L13 5" />
                    </svg>
                  </li>
                ))}
              </ol>
              <div className="tps-rec">
                <p className="tps-rec__title tps-k">
                  <span>{traceCard.record}</span>
                </p>
                <dl>
                  {RECORD_ROWS.map((row) => (
                    <div key={row} data-wide={RECORD_SHORT.includes(row) ? "1" : "0"}>
                      <dt>{traceCard.rows[row]}</dt>
                      <dd data-row={row}>{record[row]}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="tps-card__foot">
                <p className="tps-note tps-k">{traceCard.note}</p>
                <a className="tps-link tps-tomap" href={traceCard.toMapHref} onClick={(e) => go(e, traceCard.toMapHref)}>
                  {traceCard.toMap}
                  <Arrow />
                </a>
              </div>
            </div>
          </article>

          {/* Then watch it grow. */}
          <article className="tps-ch" data-ch="grow" aria-labelledby={`${uid}-c2`}>
            <h3 id={`${uid}-c2`} className="tpi-sr">
              {chapters[2].claim}
            </h3>
            <div className="tps-copy tps-blk" data-ch="grow">
              <p className="tps-kicker">{chapters[2].kicker}</p>
              <p className="tps-text">{chapters[2].text}</p>
            </div>
            <div className="tps-card tps-card--grow tps-blk" data-ch="grow">
              <div className="tps-card__head">
                <p className="tps-card__title">{growCard.title}</p>
                <p className="tps-note tps-k">{growCard.note}</p>
              </div>
              <dl className="tps-figs">
                {sampleGrowth.cards.map((c) => (
                  <div key={c.id}>
                    <dt className="tps-k">{c.label}</dt>
                    <dd className="tpi-num">
                      <span data-g={c.id}>{c.id === "height" ? sampleGrowth.heightCm.toFixed(1) : c.id === "days" ? sampleGrowth.days : 11}</span>
                      {c.unit ? <small>{c.unit}</small> : null}
                    </dd>
                  </div>
                ))}
              </dl>
              <svg className="tps-chart" viewBox={`0 0 ${CHART.w} ${CHART.h}`} role="img" aria-label={`${growCard.chart}. ${storyUi.sample}.`}>
                {[10, 20].map((cm) => (
                  <line key={cm} className="tps-chart__grid" x1={CHART.left} x2={CHART.w - CHART.right} y1={chartY(cm)} y2={chartY(cm)} />
                ))}
                <line className="tps-chart__axis" x1={CHART.left} x2={CHART.left} y1={CHART.top - 2} y2={CHART.h - CHART.bottom} />
                <line className="tps-chart__axis" x1={CHART.left} x2={CHART.w - CHART.right} y1={CHART.h - CHART.bottom} y2={CHART.h - CHART.bottom} />
                {[0, 10, 20].map((cm) => (
                  <text key={cm} x={CHART.left - 5} y={chartY(cm) + 3} textAnchor="end">
                    {cm}
                  </text>
                ))}
                {[0, 80, 160, 240].map((d) => (
                  <text key={d} x={chartX(d)} y={CHART.h - 5} textAnchor={d === 0 ? "start" : d === 240 ? "end" : "middle"}>
                    {d}
                  </text>
                ))}
                <text x={CHART.left + 5} y={CHART.top + 5}>
                  {growCard.axisY}
                </text>
                <text x={CHART.w - CHART.right - 26} y={CHART.h - CHART.bottom - 5} textAnchor="end">
                  {growCard.axisX}
                </text>
                <path className="tps-chart__rest" d={chartPath} />
                <path className="tps-chart__line" d={chartPath} pathLength="1" strokeDasharray="1 1" strokeDashoffset="0" />
                <circle className="tps-chart__dot" r="3" cx={chartX(sampleGrowth.days)} cy={chartY(sampleGrowth.heightCm)} />
              </svg>
              <aside className="tps-charity">
                <p className="tps-k">{ongoingCharity.label}</p>
                <p className="tps-charity__text">{ongoingCharity.text}</p>
                <p className="tps-charity__src tps-k">{ongoingCharity.source}</p>
              </aside>
            </div>
          </article>
        </section>

        {/* ---- Always there ---- */}
        <div className="tps-hud">
          <nav className="tps-blk tps-railwrap" aria-label={storyUi.rail}>
            <ol className="tps-rail">
              {storyBeats.map((b, i) => (
                <li key={b.id} data-tone="dark">
                  <button type="button" aria-current={beat === i ? "step" : undefined} onClick={() => filmRef.current?.goTo(i)}>
                    <span>{b.label}</span>
                    <i aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <p className="tps-scroll" data-on="0" data-tone="dark" aria-hidden="true">
            <i>
              <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 3.5 5 6.5 8 3.5" />
              </svg>
            </i>
            <span>{storyUi.scroll}</span>
          </p>
          <p className="tps-readout tps-k tps-blk" data-tone="dark">
            <span className="tps-in" style={{ "--d": "1.05s" } as CSSProperties}>
              <span data-r="id">
                <b>{record.id}</b> ·{" "}
              </span>
              {storyUi.readout.day} <b data-r="day">071</b> · <b data-r="h">8.5</b> {storyUi.readout.unit}
              <span data-r="more">
                {" "}
                · <b data-r="n">4</b> <span data-r="unit">{storyUi.readout.leaves}</span>
              </span>
            </span>
          </p>
        </div>

        <Loader />
      </div>

      <div id="how" className="tps-anchor" style={{ top: `${HOW_AT}vh` }} />
    </div>
  );
}
