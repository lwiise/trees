"use client";

import { useState, type CSSProperties } from "react";
import { whereUi } from "@/lib/tpi-map";
import { formatCoord, treeRecord } from "./trees";

type Part = "record" | "life" | "proof" | "person";

/**
 * One tree's record, set like an identity card: the id large, what it is and
 * where, who planted and funded it, then its life line. Done steps sit on a
 * solid line; what is promised but not yet done sits on a dashed one.
 */
export default function RecordCard({
  id,
  open,
  onStep,
  onClose,
}: {
  id: string | null;
  open: boolean;
  /** To the record before or after this one. */
  onStep: (dir: 1 | -1) => void;
  onClose: () => void;
}) {
  // The card keeps its last record while it slides away.
  const [last, setLast] = useState(id);
  if (id && id !== last) setLast(id);
  const [part, setPart] = useState<Part>("record");

  const r = treeRecord(id ?? last);
  const R = whereUi.record;
  if (!r) return <aside className="tpm-record tpm-card" data-open="0" aria-hidden="true" />;

  const done = r.steps.filter((s) => s.done).length;
  const parts: { key: Part; label: string }[] = [
    { key: "record", label: R.partRecord },
    { key: "life", label: R.lifeLine },
    { key: "proof", label: R.evidence },
  ];
  if (r.person) parts.push({ key: "person", label: R.partPerson });
  const shownPart = part === "person" && !r.person ? "record" : part;

  return (
    <aside className="tpm-record tpm-card" data-open={open ? "1" : "0"} data-part={shownPart} data-planted={r.planted ? "1" : "0"} aria-label={`${R.title} ${r.id}`} inert={!open}>
      {/* The key restarts the small arrival animations (seal, hash, life line) for every new record. */}
      <div className="tpm-record__in" key={r.id}>
        <header className="tpm-record__head">
          <span className="tpm-k">{R.title}</span>
          <span className="tpm-record__nav">
            <button type="button" onClick={() => onStep(-1)} aria-label={R.prev} title={R.prev}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 3.5 5.5 8l4.5 4.5" />
              </svg>
            </button>
            <button type="button" onClick={() => onStep(1)} aria-label={R.next} title={R.next}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
            <button type="button" onClick={onClose} aria-label={R.close} title={R.close}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </span>
        </header>

        <div className="tpm-record__top">
          <p className="tpm-record__id tpi-num">{r.id}</p>
          <span className="tpm-seal" data-on={r.planted ? "1" : "0"}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="10" r="8.6" />
              {r.planted ? <path d="m6 10.4 2.7 2.7L14.2 7.4" pathLength={1} /> : null}
            </svg>
            <span>{r.planted ? R.seal : R.pending}</span>
          </span>
          <p className="tpm-record__name">
            {r.species}
            <i>{r.latin}</i>
          </p>
        </div>

        <div className="tpm-parts" role="group" aria-label={R.title}>
          {parts.map((p) => (
            <button key={p.key} type="button" aria-pressed={shownPart === p.key} onClick={() => setPart(p.key)}>
              {p.label}
            </button>
          ))}
        </div>

        <section className="tpm-record__part" data-part="record">
          <dl className="tpm-facts">
            <div>
              <dt>{R.site}</dt>
              <dd>
                {r.project.place}, {r.plotName} · <span className="tpm-code">{r.project.code}</span>
              </dd>
            </div>
            <div>
              <dt>{r.planted ? R.position : R.planned}</dt>
              <dd className="tpi-num tpm-record__at">
                {formatCoord(r.at[1], "lat")} <span>{formatCoord(r.at[0], "lng")}</span>
              </dd>
              <dd className="tpm-record__note">{R.positionNote}</dd>
            </div>
            {r.planted ? (
              <div>
                <dt>{R.planted}</dt>
                <dd className="tpi-num">{r.plantedOn}</dd>
              </div>
            ) : null}
            <div>
              <dt>{R.plantedBy}</dt>
              <dd>{r.project.partner}</dd>
            </div>
            <div>
              <dt>{R.fundedBy}</dt>
              <dd>{r.by}</dd>
            </div>
            <div>
              <dt>{R.dedication}</dt>
              <dd>{r.dedication}</dd>
            </div>
          </dl>
        </section>

        <section className="tpm-record__part" data-part="life">
          <p className="tpm-k tpm-record__sub">
            <span>{R.lifeLine}</span>
            <span className="tpi-num">
              {done} {R.of} {r.steps.length} {R.stepsDone}
            </span>
          </p>
          <ol className="tpm-life">
            {r.steps.map((s, i) => (
              <li key={s.key} data-done={s.done ? "1" : "0"} style={{ "--tpm-i": i } as CSSProperties}>
                <span className="tpm-life__what">{s.label}</span>
                <span className="tpm-life__when tpi-num">{s.when}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="tpm-record__part" data-part="proof">
          <dl className="tpm-facts">
            <div>
              <dt>{R.evidence}</dt>
              <dd>{r.evidence}</dd>
            </div>
            {r.hash ? (
              <div>
                <dt>{R.ledger}</dt>
                <dd className="tpm-hash tpi-num">
                  <span className="tpm-typed" style={{ "--tpm-n": r.hash.length } as CSSProperties}>
                    {r.hash}
                  </span>
                  <i>
                    {R.block} {r.block}
                  </i>
                </dd>
                <dd className="tpm-record__note">{R.ledgerNote}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        {r.person ? (
          <section className="tpm-record__part tpm-person" data-part="person">
            <p className="tpm-k tpm-record__sub">
              <span>{R.behind}</span>
            </p>
            <div className="tpm-person__row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.person.photo} alt={r.person.alt} loading="lazy" decoding="async" />
              <p>
                <b>{r.person.name}</b>
                <span>{r.person.role}</span>
              </p>
            </div>
            <blockquote>{r.person.quote}</blockquote>
            <p className="tpm-k tpm-person__tag">{R.sampleStory}</p>
          </section>
        ) : null}
      </div>
    </aside>
  );
}
