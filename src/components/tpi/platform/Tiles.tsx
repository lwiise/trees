"use client";

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import gsap from "gsap";
import { projects } from "@/lib/tpi-map";
import { audiences, growth, pendingLife, platform, platformUi as ui, sampleTree, tiles } from "@/lib/tpi-platform";
import { LeafOutline, Logo } from "../brand";
import { clampQty, money, num, store, usePlatform, type LedgerRow, type ProjectId } from "./store";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8.5l3.2 3.2L13 5" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

function Tile({
  id,
  name,
  tone,
  no,
  label,
  emph,
  aside,
  children,
  onPointerMove,
  onPointerLeave,
}: {
  id: string;
  name: string;
  tone: "dark" | "light";
  no: string;
  label: string;
  emph?: string | false;
  aside?: ReactNode;
  children: ReactNode;
  onPointerMove?: (e: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: () => void;
}) {
  return (
    <article
      id={id}
      className={`tpp-tile tpp-tile--${name}`}
      data-tone={tone}
      data-emph={emph ? "1" : undefined}
      aria-labelledby={`${id}-title`}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div className="tpp-tile__head">
        <span className="tpi-tag">
          {no} {label}
        </span>
        {emph ? <span className="tpp-tile__for">{emph}</span> : aside}
      </div>
      {children}
    </article>
  );
}

/* ------------------------------------------------------------------ 1. Plant */

export function PlantTile() {
  const s = usePlatform();
  const uid = useId();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ id: string; count: number } | null>(null);
  const audience = audiences.find((a) => a.id === s.audience) ?? audiences[0];
  const project = projects.find((p) => p.id === s.project) ?? projects[0];
  const unit = s.qty === 1 ? ui.plant.tree : ui.plant.trees;

  const onPlant = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (busy) return;
    const rec = store.draft();
    const finish = () => {
      store.commit(rec);
      setDone({ id: rec.id, count: rec.count });
      setBusy(false);
    };
    const chip = document.querySelector<HTMLElement>("[data-tpp-chip]");
    const bento = document.querySelector<HTMLElement>("[data-tpp-bento]");
    const target = document.querySelector<HTMLElement>("[data-tpp-ledger]");
    if (reduced() || !chip || !bento || !target) {
      finish();
      return;
    }
    setBusy(true);
    const b = bento.getBoundingClientRect();
    const f = e.currentTarget.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const label = chip.querySelector<HTMLElement>("[data-tpp-chip-label]");
    if (label) label.textContent = `${rec.id} · ${rec.hash.slice(0, 6)}…${rec.hash.slice(-4)}`;
    gsap.killTweensOf(chip);
    gsap.set(chip, { x: f.left - b.left + f.width / 2, y: f.top - b.top + f.height / 2, xPercent: -50, yPercent: -50, opacity: 0, scale: 0.92 });
    gsap
      .timeline({ onComplete: finish })
      .to(chip, { opacity: 1, scale: 1, duration: 0.25, ease: "expo.out" })
      .to(chip, { x: t.left - b.left + Math.min(t.width / 2, 170), y: t.top - b.top + 64, duration: 0.9, ease: "expo.inOut" }, 0.12)
      .to(chip, { opacity: 0, duration: 0.3, ease: "power1.out" }, ">-0.02");
  };

  return (
    <Tile id="plant" name="plant" tone="dark" no={ui.plant.no} label={tiles.plant.label}>
      <h3 id="plant-title" className="tpp-h3">
        {tiles.plant.title}
      </h3>
      <p className="tpp-text">{tiles.plant.text}</p>

      <fieldset className="tpp-field tpp-projects">
        <legend className="tpp-label">{ui.plant.projectLabel}</legend>
        <div className="tpp-projects__grid">
          {projects.map((p) => (
            <label key={p.id} className="tpp-project" data-on={s.project === p.id ? "1" : undefined}>
              <input
                type="radio"
                className="tpi-sr"
                name={`${uid}-project`}
                checked={s.project === p.id}
                onChange={() => store.setProject(p.id as ProjectId)}
              />
              <span className="tpp-project__photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photo.src} alt="" loading="lazy" decoding="async" />
              </span>
              <span className="tpp-project__body">
                <span className="tpp-project__name">{p.country}</span>
                <span className="tpp-project__meta">
                  {p.region} · {p.code}
                </span>
                <span className="tpp-project__species">{p.species.join(", ")}</span>
              </span>
              <span className="tpp-project__dot" aria-hidden="true" />
            </label>
          ))}
        </div>
        <p className="tpp-fine">{ui.plant.sampleImage}s</p>
      </fieldset>

      <div className="tpp-field">
        <span className="tpp-label" id={`${uid}-qty`}>
          {ui.plant.quantityLabel}
        </span>
        <div className="tpp-qty">
          <div className="tpp-chips" role="group" aria-labelledby={`${uid}-qty`}>
            {audience.quantities.map((q) => (
              <button key={q} type="button" className="tpp-chipbtn" aria-pressed={s.qty === q} onClick={() => store.setQty(q)}>
                {num(q)}
              </button>
            ))}
          </div>
          <div className="tpp-stepper">
            <button type="button" aria-label={ui.plant.fewer} disabled={s.qty <= 1} onClick={() => store.setQty(s.qty - 1)}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M3.5 8h9" />
              </svg>
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              aria-label={ui.plant.quantityInput}
              value={s.qty}
              onChange={(e) => store.setQty(clampQty(Number(e.target.value)))}
            />
            <button type="button" aria-label={ui.plant.more} disabled={s.qty >= 9999} onClick={() => store.setQty(s.qty + 1)}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M3.5 8h9M8 3.5v9" />
              </svg>
            </button>
            {s.qtyFlash ? <span key={s.qtyFlash} className="tpp-flash" aria-hidden="true" /> : null}
          </div>
        </div>
      </div>

      <div className="tpp-field">
        <label className="tpp-label" htmlFor={`${uid}-name`}>
          {tiles.plant.nameLabel}
        </label>
        <input
          id={`${uid}-name`}
          className="tpp-input"
          type="text"
          autoComplete="off"
          maxLength={48}
          placeholder={tiles.plant.namePlaceholder}
          value={s.name}
          onChange={(e) => store.setName(e.target.value)}
        />
      </div>

      <div className="tpp-plant__foot">
        <p className="tpp-summary">
          <span className="tpp-summary__label">{ui.plant.summaryLabel}</span>
          <span className="tpp-summary__rule" aria-hidden="true" />
          <span className="tpp-summary__value">
            {num(s.qty)} {unit} · {project.country} · {money(s.qty * platform.pricePerTree)}
          </span>
        </p>
        <p className="tpp-fine tpp-fine--right">
          {platform.priceNote}: {money(platform.pricePerTree)} per tree
        </p>
        <button type="button" className="tpi-btn tpi-btn--primary tpp-plant__btn" data-busy={busy ? "1" : undefined} aria-disabled={busy} onClick={onPlant}>
          {busy ? (
            <>
              <Check /> {ui.plant.funded}
            </>
          ) : (
            <>
              {tiles.plant.button} <Arrow />
            </>
          )}
        </button>
        <div className="tpp-done" aria-live="polite">
          {done ? (
            <p className="tpp-done__in">
              <span className="tpp-done__mark">
                <Check />
              </span>
              <span>
                <b>
                  {num(done.count)} {done.count === 1 ? ui.plant.tree : ui.plant.trees}
                </b>{" "}
                {done.count === 1 ? ui.plant.doneOne : ui.plant.doneMany}{" "}
                <a href="#track" className="tpp-link">
                  {ui.plant.seeRecord} <span className="tpi-mono">{done.id}</span>
                </a>
              </span>
            </p>
          ) : null}
        </div>
        <p className="tpp-fine">{ui.plant.previewNote}</p>
      </div>
    </Tile>
  );
}

/* -------------------------------------------------------------- 2. Calculate */

export function FootprintTile() {
  const uid = useId();
  const [tonnes, setTonnes] = useState(8);
  const [used, setUsed] = useState(0);
  const round = (n: number) => Math.max(10, Math.round(n / 10) * 10);
  const low = round((tonnes * 1000) / platform.kgPerTreePerYear.high);
  const high = round((tonnes * 1000) / platform.kgPerTreePerYear.low);
  const ticks = Array.from({ length: 39 }, (_, i) => i);

  return (
    <Tile id="footprint" name="footprint" tone="light" no={ui.footprint.no} label={tiles.footprint.label}>
      <h3 id="footprint-title" className="tpp-h3">
        {tiles.footprint.title}
      </h3>
      <p className="tpp-text">{tiles.footprint.text}</p>

      <div className="tpp-slider">
        <div className="tpp-slider__top">
          <label className="tpp-label" htmlFor={`${uid}-t`}>
            {ui.footprint.sliderLabel}
          </label>
          <output className="tpp-slider__value" htmlFor={`${uid}-t`}>
            <b className="tpi-num">{tonnes.toFixed(1)}</b> {tiles.footprint.unit}
          </output>
        </div>
        <input
          id={`${uid}-t`}
          className="tpp-range"
          type="range"
          min={1}
          max={20}
          step={0.5}
          value={tonnes}
          aria-valuetext={`${tonnes} ${tiles.footprint.unit}`}
          onChange={(e) => setTonnes(Number(e.target.value))}
        />
        <div className="tpp-range__scale" aria-hidden="true">
          <svg viewBox="0 0 380 10" preserveAspectRatio="none">
            {ticks.map((i) => (
              <path key={i} d={`M${i * 10} 0v${i % 2 === 0 ? (i % 10 === 8 || i === 0 ? 10 : 6) : 3}`} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          <div className="tpp-range__nums">
            {[1, 5, 10, 15, 20].map((n) => (
              <span key={n} style={{ left: `${((n - 1) / 19) * 100}%` }}>
                {n}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="tpp-result" aria-live="polite" aria-atomic="true">
        <p className="tpp-result__label">{tiles.footprint.resultLabel}</p>
        <p className="tpp-result__value tpi-num">
          {num(low)} <span>{ui.footprint.to}</span> {num(high)}
        </p>
        <p className="tpp-result__per">{ui.footprint.perTree}</p>
      </div>

      <div className="tpp-footprint__foot">
        <button
          type="button"
          className="tpi-btn tpi-btn--deep"
          onClick={() => {
            store.useNumber(low);
            setUsed(low);
          }}
        >
          {tiles.footprint.button} <Arrow />
        </button>
        <p className="tpp-fine" aria-live="polite">
          {used ? (
            <a href="#plant" className="tpp-link">
              {num(Math.min(9999, used))} {ui.plant.trees}: {ui.footprint.used}
            </a>
          ) : (
            platform.calculatorNote
          )}
        </p>
        {used ? <p className="tpp-fine">{platform.calculatorNote}</p> : null}
      </div>
    </Tile>
  );
}

/* ------------------------------------------------------------------- 3. Give */

export function GiftTile({ emph }: { emph?: string | false }) {
  const s = usePlatform();
  const uid = useId();
  const cert = useRef<HTMLDivElement>(null);
  const project = projects.find((p) => p.id === s.latest.project) ?? projects[0];
  const name = s.name.trim() || tiles.gift.fallbackName;

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const el = cert.current;
    if (!el || e.pointerType !== "mouse" || reduced()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${(px * 8).toFixed(2)}deg) rotateX(${(-py * 8).toFixed(2)}deg)`;
  };
  const onLeave = () => {
    if (cert.current) cert.current.style.transform = "";
  };

  return (
    <Tile id="gift" name="gift" tone="light" no={ui.gift.no} label={tiles.gift.label} emph={emph} onPointerMove={onMove} onPointerLeave={onLeave}>
      <h3 id="gift-title" className="tpp-h3">
        {tiles.gift.title}
      </h3>
      <p className="tpp-text">{tiles.gift.text}</p>

      <div className="tpp-cert__stage">
        <div ref={cert} className="tpp-cert" data-pending={s.latest.pending ? "1" : undefined}>
          <LeafOutline className="tpp-cert__leaf" />
          <Logo className="tpp-cert__logo" />
          <p className="tpp-cert__occasion">{tiles.gift.occasions[s.occasion]}</p>
          <p className="tpp-cert__title">{s.latest.pending ? tiles.gift.certificateTitlePending : tiles.gift.certificateTitle}</p>
          <p className="tpp-cert__for">{tiles.gift.certificateFor}</p>
          <p className="tpp-cert__name">{name}</p>
          <dl className="tpp-cert__data">
            <div>
              <dt>{ui.gift.treeLabel}</dt>
              <dd>{s.latest.id}</dd>
            </div>
            <div>
              <dt>{ui.gift.projectLabel}</dt>
              <dd>
                {project.country}, {project.region}
              </dd>
            </div>
            <div>
              <dt>{s.latest.pending ? ui.gift.fundedLabel : ui.gift.plantedLabel}</dt>
              <dd>{s.latest.date}</dd>
            </div>
          </dl>
          <p className="tpp-cert__note">{s.latest.pending ? tiles.gift.certificatePendingNote : ui.gift.sample}</p>
        </div>
      </div>

      <div className="tpp-field">
        <span className="tpp-label" id={`${uid}-occ`}>
          {ui.gift.occasionLabel}
        </span>
        <div className="tpp-chips" role="group" aria-labelledby={`${uid}-occ`}>
          {tiles.gift.occasions.map((o, i) => (
            <button key={o} type="button" className="tpp-chipbtn" aria-pressed={s.occasion === i} onClick={() => store.setOccasion(i)}>
              {o}
            </button>
          ))}
        </div>
      </div>
      <div className="tpp-field">
        <label className="tpp-label" htmlFor={`${uid}-name`}>
          {ui.gift.nameLabel}
        </label>
        <input
          id={`${uid}-name`}
          className="tpp-input"
          type="text"
          autoComplete="off"
          maxLength={48}
          placeholder={tiles.plant.namePlaceholder}
          value={s.name}
          onChange={(e) => store.setName(e.target.value)}
        />
      </div>
      <a href="#track" className="tpp-link tpp-gift__received">
        {tiles.gift.received} <Arrow />
      </a>
    </Tile>
  );
}

/* -------------------------------------------------------------- 4. Fundraise */

const COLS = 40;
const ROWS = 25;

function dots(from: number, to: number) {
  let d = "";
  for (let i = from; i < to; i++) {
    const x = (i % COLS) * 10 + 3;
    const y = Math.floor(i / COLS) * 10 + 3;
    d += `M${x} ${y}h4v4h-4z`;
  }
  return d;
}

export function FundraiseTile({ emph }: { emph?: string | false }) {
  const s = usePlatform();
  const f = tiles.fundraise;
  const raised = f.raised + s.forestAdded;
  const full = raised >= f.goal;
  const paths = useMemo(
    () => ({ funded: dots(0, f.raised), you: dots(f.raised, f.raised + s.forestAdded), open: dots(f.raised + s.forestAdded, COLS * ROWS) }),
    [f.raised, s.forestAdded],
  );
  const rows = s.forestAdded ? [{ name: ui.fundraise.you, trees: s.forestAdded, note: ui.fundraise.youNote }, ...f.latest.slice(0, 2)] : f.latest;

  return (
    <Tile id="fundraise" name="fundraise" tone="light" no={ui.fundraise.no} label={f.label} emph={emph}>
      <div className="tpp-forest">
        <div className="tpp-forest__a">
          <p className="tpp-kicker">{ui.fundraise.kicker}</p>
          <h3 id="fundraise-title" className="tpp-h3">
            {f.title.replace("-", "\u2011")}
          </h3>
          <p className="tpp-text">{f.text}</p>
          <p className="tpp-forest__count" aria-live="polite">
            <b className="tpi-num">{num(raised)}</b>
            <span>
              {ui.fundraise.of} {num(f.goal)} {ui.fundraise.treesFunded}
            </span>
          </p>
        </div>
        <div className="tpp-forest__b">
          <p className="tpp-sub">
            <span>{ui.fundraise.fieldLabel}</span>
            <span>
              {COLS} × {ROWS}
            </span>
          </p>
          <svg className="tpp-forest__field" viewBox="0 0 400 250" role="img" aria-label={`${ui.fundraise.fieldLabel}: ${num(raised)} ${ui.fundraise.of} ${num(f.goal)} ${ui.fundraise.treesFunded}`}>
            <path className="tpp-forest__open" d={paths.open} />
            <path className="tpp-forest__funded" d={paths.funded} />
            <path className="tpp-forest__you" d={paths.you} />
          </svg>
          <p className="tpp-forest__legend" aria-hidden="true">
            <span data-k="funded">{ui.fundraise.legendFunded}</span>
            <span data-k="you">{ui.fundraise.legendYou}</span>
            <span data-k="open">{ui.fundraise.legendOpen}</span>
          </p>
        </div>
        <div className="tpp-forest__c">
          <p className="tpp-sub">
            <span>{ui.fundraise.latestLabel}</span>
            <span>
              {num(f.supporters + (s.forestAdded ? 1 : 0))} {ui.fundraise.supporters}
            </span>
          </p>
          <ul className="tpp-forest__latest" aria-label={ui.fundraise.latestLabel}>
            {rows.map((r) => (
              <li key={r.name} data-you={r.name === ui.fundraise.you ? "1" : undefined}>
                <span className="tpp-forest__who">{r.name}</span>
                <span className="tpp-forest__note">{r.note}</span>
                <span className="tpp-forest__n tpi-num">
                  {num(r.trees)} {r.trees === 1 ? ui.plant.tree : ui.plant.trees}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="tpp-forest__foot">
          <button type="button" className="tpi-btn tpi-btn--deep" aria-disabled={full} onClick={() => store.addToForest()}>
            {full ? ui.fundraise.full : f.button}
          </button>
        </div>
      </div>
    </Tile>
  );
}

/* -------------------------------------------------------------- 5. Dashboard */

function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [anim, setAnim] = useState<number | null>(0);
  const seen = useRef(false);
  const last = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obj = { v: last.current };
    let tween: gsap.core.Tween | null = null;
    const run = () => {
      seen.current = true;
      if (reduced()) {
        last.current = value;
        setAnim(null);
        return;
      }
      tween = gsap.to(obj, {
        v: value,
        duration: last.current === 0 ? 1.4 : 0.7,
        ease: "expo.out",
        onUpdate: () => {
          last.current = obj.v;
          setAnim(Math.round(obj.v));
        },
        onComplete: () => {
          last.current = value;
          setAnim(null);
        },
      });
    };
    if (seen.current) {
      run();
      return () => {
        tween?.kill();
      };
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      tween?.kill();
    };
  }, [value]);

  return (
    <span ref={ref} className="tpi-num">
      {num(anim ?? value)}
    </span>
  );
}

function niceMax(n: number) {
  if (n <= 40) return 40;
  const pow = Math.pow(10, Math.floor(Math.log10(n)));
  const m = n / pow;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 4 ? 4 : m <= 6 ? 6 : 10) * pow;
}

function Chart({ funded }: { funded: number }) {
  const W = 360;
  const H = 168;
  const L = 34;
  const R = 12;
  const T = 16;
  const B = 26;
  const max = niceMax(funded);
  const x = (i: number) => L + (i / 11) * (W - L - R);
  const y = (v: number) => H - B - (v / max) * (H - T - B);
  const g = growth.inGround;
  let d = `M${x(0)} ${y(g[0])}`;
  for (let i = 1; i < g.length; i++) d += `H${x(i).toFixed(1)}V${y(g[i]).toFixed(1)}`;
  const last = g[g.length - 1];
  return (
    <figure className="tpp-chart">
      <figcaption className="tpp-sub">
        <span>{ui.track.chartLabel}</span>
        <span>
          <b>
            {last} {ui.track.chartUnit}
          </b>{" "}
          · {growth.year}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${ui.track.chartLabel}, ${growth.year}: ${last} ${ui.track.chartUnit}. ${num(funded)} ${ui.track.chartFunded}.`}>
        {[0, max / 2, max].map((v) => (
          <g key={v}>
            <path className="tpp-chart__grid" d={`M${L} ${y(v)}H${W - R}`} />
            <text className="tpp-chart__tick" x={L - 8} y={y(v) + 3} textAnchor="end">
              {num(v)}
            </text>
          </g>
        ))}
        <path className="tpp-chart__axis" d={`M${L} ${T - 6}V${H - B}H${W - R}`} />
        {growth.months.map((m, i) => (
          <g key={i}>
            <path className="tpp-chart__axis" d={`M${x(i)} ${H - B}v4`} />
            <text className="tpp-chart__tick" x={x(i)} y={H - 8} textAnchor="middle">
              {m}
            </text>
          </g>
        ))}
        <path className="tpp-chart__funded" d={`M${L} ${y(funded)}H${W - R}`} />
        <text className="tpp-chart__note" x={L + 6} y={y(funded) - 6}>
          {num(funded)} {ui.track.chartFunded}
        </text>
        <path className="tpp-chart__line" d={d} />
        <rect className="tpp-chart__end" x={x(11) - 3.5} y={y(last) - 3.5} width="7" height="7" />
      </svg>
    </figure>
  );
}

function Row({ row, open, onToggle }: { row: LedgerRow; open: boolean; onToggle: () => void }) {
  const uid = useId();
  return (
    <li className="tpp-row" data-fresh={row.fresh ? "1" : undefined} data-open={open ? "1" : undefined}>
      <button
        type="button"
        className="tpp-row__btn"
        aria-expanded={open}
        aria-controls={`${uid}-more`}
        aria-label={`${row.id}, ${row.event}, ${row.when}, ${ui.track.recorded}`}
        onClick={onToggle}
      >
        <span className="tpp-row__mark">
          <Check />
          <span className="tpi-sr">{ui.track.recorded}</span>
        </span>
        <span className="tpp-row__id">
          {row.id}
          {row.count > 1 ? (
            <i>
              +{num(row.count - 1)} {ui.track.more}
            </i>
          ) : null}
        </span>
        <span className="tpp-row__event">{row.event}</span>
        <span className="tpp-row__hash">{row.hash}</span>
        <span className="tpp-row__when">{row.when}</span>
        <svg className="tpp-row__chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>
      {open ? (
        <div id={`${uid}-more`} className="tpp-row__more">
          <dl className="tpp-pairs">
            <div>
              <dt>{ui.track.block}</dt>
              <dd>{row.block}</dd>
            </div>
            <div>
              <dt>{ui.track.hash}</dt>
              <dd className="tpp-row__full">{row.fullHash}</dd>
            </div>
            <div>
              <dt>{ui.track.evidence}</dt>
              <dd className="tpp-row__ev">{row.evidence}</dd>
            </div>
          </dl>
          <a href="#where" className="tpp-link">
            {ui.track.onMap} <Arrow />
          </a>
        </div>
      ) : null}
    </li>
  );
}

export function TrackTile({ emph }: { emph?: string | false }) {
  const s = usePlatform();
  const [open, setOpen] = useState<string | null>(null);
  const added = s.fundedMa + s.fundedId;
  const stats = tiles.track.stats;
  const funded = Number(stats[0].value) + added;
  const values = [funded, Number(stats[1].value), Number(stats[2].value)];
  const life = s.latest.pending
    ? pendingLife.map((label, i) => ({ label, date: i === 0 ? s.latest.day : ui.track.toCome, done: i === 0 }))
    : sampleTree.life;
  const doneSteps = life.filter((l) => l.done).length;

  return (
    <Tile
      id="track"
      name="track"
      tone="dark"
      no={ui.track.no}
      label={tiles.track.label}
      emph={emph}
      aside={<span className="tpp-state">{ui.track.state}</span>}
    >
      <div className="tpp-track__intro">
        <h3 id="track-title" className="tpp-h3">
          {tiles.track.title}
        </h3>
        <p className="tpp-text">{tiles.track.text}</p>
        {emph ? <p className="tpp-state">{ui.track.state}</p> : null}
      </div>

      <div className="tpp-track__grid">
        <div className="tpp-track__col">
          <dl className="tpp-stats">
            {stats.map((st, i) => (
              <div key={st.label}>
                <dt>{st.label}</dt>
                <dd>
                  <Count value={values[i]} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="tpp-fine">
            {stats[2].label}: {tiles.track.statsNote}
          </p>
          <p className="tpp-fine">
            {tiles.track.impact.label}: <b>{tiles.track.impact.value}</b>
          </p>
          <Chart funded={funded} />
        </div>

        <div className="tpp-track__col tpp-life">
          <p className="tpp-sub">
            <span>
              {ui.track.lifeLabel} · {s.latest.id}
            </span>
            <span>
              {doneSteps} {ui.track.lifeOf} {life.length} {ui.track.lifeDone}
            </span>
          </p>
          <ol className="tpp-life__list">
            {life.map((l) => (
              <li key={l.label} data-done={l.done ? "1" : undefined}>
                <span className="tpp-life__label">{l.label}</span>
                <span className="tpp-life__rule" aria-hidden="true" />
                <span className="tpp-life__date">{l.date}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="tpp-track__col tpp-ledger" data-tpp-ledger>
          <p className="tpp-sub">
            <span>{ui.track.ledgerLabel}</span>
            <span>
              {s.rows.length} · <i className="tpp-ledger__dot" /> {ui.track.recorded}
            </span>
          </p>
          <ul className="tpp-ledger__list">
            {s.rows.map((r) => (
              <Row key={r.key} row={r} open={open === r.key} onToggle={() => setOpen(open === r.key ? null : r.key)} />
            ))}
          </ul>
          <p className="tpp-fine">{ui.track.ledgerNote}</p>
        </div>
      </div>
    </Tile>
  );
}
