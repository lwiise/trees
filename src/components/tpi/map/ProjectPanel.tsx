"use client";

import { projects, whereUi, type TpiProject } from "@/lib/tpi-map";
import { formatCount, getPlot } from "./trees";

type ProjectId = TpiProject["id"];

/**
 * The two projects as an accordion. The one the map is at is open (at site
 * level): photo, one sentence, and the figures with their units and sources.
 * Clicking a row travels there.
 */
export default function ProjectPanel({
  active,
  open,
  onGo,
}: {
  /** The project the map is at, if any. */
  active: ProjectId | null;
  /** Whether that project's facts are open (site level) or folded (tree level). */
  open: boolean;
  onGo: (id: ProjectId) => void;
}) {
  const P = whereUi.panel;
  return (
    <div className="tpm-panel tpm-card" data-active={active ?? ""}>
      <p className="tpm-panel__title tpm-k">
        <span>{P.title}</span>
        <span>
          {projects.length} {P.sites}
        </span>
      </p>
      {projects.map((p) => {
        const isActive = p.id === active;
        const isOpen = isActive && open;
        const share = Math.round((p.inGround / p.trees) * 100);
        const mapped = getPlot(p.id).trees.length;
        return (
          <div className="tpm-proj" key={p.id} data-id={p.id} data-active={isActive ? "1" : "0"} data-open={isOpen ? "1" : "0"} data-dim={active && !isActive ? "1" : "0"}>
            <button
              type="button"
              className="tpm-proj__row"
              aria-expanded={isOpen}
              aria-controls={`tpm-proj-${p.id}`}
              aria-label={`${P.open} ${p.country}, ${p.region}: ${formatCount(p.trees)} ${P.trees} ${P.fundedShort}`}
              onClick={() => onGo(p.id)}
            >
              <span className="tpm-proj__no tpi-num">{p.no}</span>
              <span className="tpm-proj__name">
                {p.country}
                <small>
                  {p.region} · {p.code}
                </small>
              </span>
              <span className="tpm-proj__count tpi-num">
                {formatCount(p.trees)}
                <small>{P.fundedShort}</small>
              </span>
              <svg className="tpm-proj__arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>

            <div className="tpm-proj__body" id={`tpm-proj-${p.id}`}>
              <div className="tpm-proj__inner" inert={!isOpen}>
                <div className="tpm-proj__lead">
                  <figure className="tpm-proj__photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.photo.src} alt={p.photo.alt} loading="lazy" decoding="async" />
                  </figure>
                  <p className="tpm-proj__blurb">{p.blurb}</p>
                  <p className="tpm-proj__credit tpm-k">
                    <span>{P.sampleImage}</span>
                    <span>
                      {P.photoCredit}: {p.photo.credit}
                    </span>
                  </p>
                </div>

                <div className="tpm-counts">
                  <div>
                    <span className="tpm-k">{P.funded}</span>
                    <b className="tpi-num">{formatCount(p.trees)}</b>
                    <small>{P.trees}</small>
                  </div>
                  <div>
                    <span className="tpm-k">{P.inGround}</span>
                    <b className="tpi-num">{formatCount(p.inGround)}</b>
                    <small>{P.trees}</small>
                  </div>
                  <div className="tpm-counts__bar" role="img" aria-label={`${share}% ${P.share}`}>
                    <span style={{ width: `${share}%` }} />
                  </div>
                  <p className="tpm-counts__note">
                    <b className="tpi-num">{share}%</b> {P.share}
                  </p>
                </div>

                <dl className="tpm-facts">
                  <div>
                    <dt>{P.survival}</dt>
                    <dd>
                      <b className="tpi-num">{p.survival}%</b> {P.at} {p.survivalAt}
                    </dd>
                    <dd className="tpm-record__note tpi-num">{p.survivalOn}</dd>
                  </div>
                  <div>
                    <dt>{P.area}</dt>
                    <dd>
                      <b className="tpi-num">{p.hectares}</b> {P.hectares}
                    </dd>
                  </div>
                  <div>
                    <dt>{P.species}</dt>
                    <dd>{p.species.join(", ")}</dd>
                  </div>
                  <div>
                    <dt>{P.partner}</dt>
                    <dd>{p.partner}</dd>
                  </div>
                  <div>
                    <dt>{P.mapped}</dt>
                    <dd>
                      <b className="tpi-num">{formatCount(mapped)}</b> {P.mappedIn} {p.plot.name}
                    </dd>
                  </div>
                </dl>
                <p className="tpm-proj__source tpm-k">
                  {P.updated} {p.updated} · {P.method}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
