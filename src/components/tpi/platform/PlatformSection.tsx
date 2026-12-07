"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { brand } from "@/lib/tpi-brand";
import { audiences, closing, footer, platform, platformUi as ui } from "@/lib/tpi-platform";
import { Icon, LeafOutline, Logo } from "../brand";
import { Letters, setLetters } from "../shell/Letters";
import { scrollToTarget } from "../shell/store";
import { useShellZone } from "../shell/zone";
import { FootprintTile, FundraiseTile, GiftTile, PlantTile, TrackTile } from "./Tiles";
import { store, usePlatform, type AudienceId } from "./store";
import "./platform.css";

gsap.registerPlugin(ScrollTrigger);

const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

/** The heading with one phrase set in bold mid green. */
function Heading() {
  const text = platform.heading;
  const at = text.indexOf(ui.headingEmphasis);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <em>{ui.headingEmphasis}</em>
      {text.slice(at + ui.headingEmphasis.length)}
    </>
  );
}

/**
 * Section 4 of the Then Plant It page: the platform as five working previews,
 * then the closing band and the footer.
 *
 * `closingArt` is a slot for a transparent picture of the sapling: it stands on
 * the bottom edge of the closing band (right on wide screens, behind the words
 * on phones).
 */
export default function PlatformSection({ closingArt }: { closingArt?: ReactNode }) {
  const s = usePlatform();
  const section = useRef<HTMLElement>(null);
  const bento = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const [plantOn, setPlantOn] = useState(false);
  const audience = audiences.find((a) => a.id === s.audience) ?? audiences[0];

  useShellZone(
    section,
    plantOn ? { tone: "light", current: "#platform" } : { tone: "light", current: "#platform", chipLabel: "Plant a tree", chipHref: "#plant" },
  );
  useShellZone(end, { tone: "dark", current: "#platform" });

  // The floating chip steps aside while the Plant tile itself is on screen.
  useEffect(() => {
    const el = document.getElementById("plant");
    if (!el) return;
    const io = new IntersectionObserver((entries) => setPlantOn(entries.some((e) => e.isIntersecting)), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Tiles rise in once. The closing line appears letter by letter with the scroll.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const grid = bento.current;
      if (grid) {
        gsap.from(grid.querySelectorAll(".tpp-tile"), {
          opacity: 0,
          y: 24,
          duration: 0.8,
          ease: "expo.out",
          stagger: 0.1,
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: grid, start: "top 82%", once: true },
        });
      }
      const b = band.current;
      const line = b?.querySelector<HTMLElement>(".tpp-close__line");
      if (b && line) {
        setLetters(line, 0, { from: 0.08 });
        ScrollTrigger.create({
          trigger: b,
          start: "top 85%",
          endTrigger: line,
          end: "center 45%",
          onUpdate: (self) => setLetters(line, self.progress, { from: 0.08 }),
          onRefresh: (self) => setLetters(line, self.progress, { from: 0.08 }),
        });
      }
    });
    return () => ctx.revert();
  }, []);

  const emph = (tile: string) => (audience.emphasis === tile ? audience.forLabel : false);

  return (
    <>
      <section id="platform" ref={section} className="tpp tpp-sheet" data-tone="light" aria-labelledby="platform-title">
        <div className="tpp-sheet__in">
          <span className="tpp-rule tpp-rule--l" aria-hidden="true" />
          <span className="tpp-rule tpp-rule--r" aria-hidden="true" />

          <header className="tpp-head">
            <div className="tpp-head__main">
              <p className="tpi-tag">{ui.tag}</p>
              <h2 id="platform-title" className="tpi-display tpp-head__title">
                <Heading />
              </h2>
            </div>
            <div className="tpp-head__side">
              <p className="tpi-lede">{platform.text}</p>
              <fieldset className="tpp-aud">
                <legend className="tpp-label">{ui.audienceLabel}</legend>
                <div className="tpp-aud__opts">
                  {audiences.map((a) => (
                    <label key={a.id} className="tpp-aud__opt" data-on={s.audience === a.id ? "1" : undefined}>
                      <input
                        type="radio"
                        className="tpi-sr"
                        name="tpp-audience"
                        checked={s.audience === a.id}
                        onChange={() => store.setAudience(a.id as AudienceId)}
                      />
                      <Icon name={a.icon} accent="currentColor" />
                      <span>{a.label}</span>
                    </label>
                  ))}
                </div>
                <p className="tpp-aud__line" aria-live="polite">
                  {audience.line}
                </p>
              </fieldset>
            </div>
          </header>

          <div className="tpp-divider" aria-hidden="true">
            <i className="tpi-mark" />
            <i className="tpi-mark" />
          </div>

          <p className="tpp-sample">
            <span className="tpi-tag">{ui.sampleNote}</span>
            <span className="tpi-tag tpp-sample__n">05 previews · try them</span>
          </p>

          <div ref={bento} className="tpp-bento" data-tpp-bento>
            <PlantTile />
            <FootprintTile />
            <GiftTile emph={emph("gift")} />
            <FundraiseTile emph={emph("fundraise")} />
            <TrackTile emph={emph("track")} />
            <div className="tpp-fly" data-tpp-chip aria-hidden="true">
              <i />
              <span data-tpp-chip-label />
            </div>
          </div>

          <div className="tpp-divider tpp-divider--end" aria-hidden="true">
            <i className="tpi-mark" />
            <i className="tpi-mark" />
          </div>
        </div>
      </section>

      <div ref={end} className="tpp tpp-end">
        <div ref={band} className="tpp-close" data-tone="dark" data-art={closingArt ? "1" : undefined}>
          <div className="tpp-close__leaves" aria-hidden="true">
            <LeafOutline />
            <LeafOutline />
            <LeafOutline />
          </div>
          {closingArt ? (
            <div className="tpp-close__art" aria-hidden="true">
              {closingArt}
            </div>
          ) : null}
          <div className="tpp-close__in">
            <p className="tpi-tag">{brand.name}</p>
            <Letters as="h2" text={closing.line} className="tpi-display tpp-close__line" />
            <div className="tpp-close__row">
              <p className="tpp-close__sub">{closing.sub}</p>
              <div className="tpp-close__cta">
                <a className="tpi-btn tpi-btn--primary" href={closing.primary.href}>
                  {closing.primary.label} <Arrow />
                </a>
                <a className="tpi-btn tpi-btn--ghost" href={closing.secondary.href}>
                  {closing.secondary.label}
                </a>
              </div>
            </div>
          </div>
        </div>

        <footer className="tpp-foot" data-tone="dark">
          <div className="tpp-foot__in">
            <div className="tpp-foot__brand">
              <Logo className="tpp-foot__logo" mark="var(--tpi-logo-mark)" word="var(--tpi-logo-word)" />
              <p className="tpp-foot__tagline">{brand.tagline}</p>
            </div>
            <nav className="tpp-foot__cols" aria-label="Footer">
              {footer.columns.map((c) => (
                <div key={c.title}>
                  <p className="tpp-foot__h">{c.title}</p>
                  <ul>
                    {c.links.map((l) => (
                      <li key={l.href}>
                        <a href={l.href}>{l.label}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div>
                <p className="tpp-foot__h">{ui.footer.contact}</p>
                <ul>
                  <li>
                    <a href={`mailto:${brand.email}`}>
                      <Icon name="mail" accent="currentColor" /> {brand.email}
                    </a>
                  </li>
                  <li>
                    <span>
                      <Icon name="share" accent="currentColor" /> {brand.handle}
                    </span>
                  </li>
                </ul>
              </div>
            </nav>
          </div>
          <div className="tpp-foot__base">
            <div className="tpp-foot__notes">
              <p className="tpp-foot__note">
                <span className="tpi-tag">{footer.note}</span>
              </p>
              <p>
                {footer.credits.map((c) => (
                  <a key={c.href} href={c.href} target="_blank" rel="noreferrer">
                    {c.label}
                  </a>
                ))}
              </p>
              <p>{footer.thanks}</p>
            </div>
            <button type="button" className="tpi-btn tpi-btn--ghost tpp-foot__top" onClick={() => scrollToTarget(0)}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 13V3M4 7l4-4 4 4" />
              </svg>
              {ui.footer.top}
            </button>
          </div>
        </footer>
      </div>
    </>
  );
}
