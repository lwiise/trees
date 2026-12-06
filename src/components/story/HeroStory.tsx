"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import PlantCanvas, { type PlantApi } from "@/components/plant/PlantCanvas";
import { Arrow, ArrowDown, StoryIcon } from "@/components/ui/icons";
import { cta, hadith, story } from "@/lib/site";

/**
 * The opening of the site, in one pinned stage.
 *
 * 1. On load the hadith is written out word by word while the sapling grows
 *    beside it. Both arrive together.
 * 2. On scroll the stage stays put: the hadith gives way to five messages on
 *    the right, the sapling to a photograph on the left that changes with
 *    each message, and small cards carrying the sources rise through it.
 *
 * Scroll distances are measured in viewport heights.
 */
const INTRO = 0.85; // hadith out, photograph in
const FIRST = 0.6; // first message appears
const HOLD = 0.92; // scroll length each message holds
const TOTAL = FIRST + story.length * HOLD + 0.3;

// The hadith as four phrases. Word boundaries only: the text is untouched.
const WORDS = hadith.arabic.split(" ");
const LINES = [WORDS.slice(0, 4), WORDS.slice(4, 7), WORDS.slice(7, 11), WORDS.slice(11)];

const GROW_START = 0.5;
const WORD_START = 1.1;
const WORD_GAP = 0.52;
const WORD_DUR = 1.05;
const PHRASE_PAUSE = 0.28;

export default function HeroStory() {
  const wrap = useRef<HTMLElement>(null);
  const plant = useRef<PlantApi>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = wrap.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dead = false;
    let heroTl: gsap.core.Timeline | null = null;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      const words = q<HTMLElement>(".hadith-word");
      const heroCopy = q<HTMLElement>("[data-hero-copy]")[0];
      const heroFades = q<HTMLElement>("[data-h]");
      const cue = q<HTMLElement>("[data-cue]")[0];
      const plantWrap = q<HTMLElement>("[data-plant]")[0];
      const media = q<HTMLElement>("[data-media]")[0];
      const frames = q<HTMLElement>("[data-frame]");
      const msgs = q<HTMLElement>("[data-msg]");
      const giant = q<HTMLElement>("[data-giant]")[0];
      const ticks = q<HTMLElement>("[data-tick]");
      const rail = q<HTMLElement>("[data-rail]")[0];

      /* ---------- 1. the hadith and the sapling ---------- */
      // The scroll cue shows once the opening has finished, and only at the very top.
      let heroDone = reduce;
      let atTop = true;
      let cueOn = false;
      const syncCue = () => {
        const on = heroDone && atTop;
        if (on === cueOn) return;
        cueOn = on;
        gsap.to(cue, { autoAlpha: on ? 1 : 0, duration: on ? 1.2 : 0.3, ease: "power2.out", overwrite: true });
      };
      const setHeroDone = () => {
        heroDone = true;
        syncCue();
      };
      const growth = { v: 0 };
      const applyGrowth = () => plant.current?.setGrowth(growth.v);

      if (reduce) {
        growth.v = 1;
        gsap.set(words, { "--reveal": 1, opacity: 1 });
        gsap.set(heroFades, { autoAlpha: 1, y: 0, filter: "none" });
        plant.current?.whenReady().then(applyGrowth);
        applyGrowth();
      } else {
        gsap.set(words, { "--reveal": 0, opacity: 0, filter: "blur(5px)", y: 6 });
        const tl = gsap.timeline({ paused: true });
        heroTl = tl;
        tl.to(q("[data-h='eyebrow']"), { autoAlpha: 1, duration: 1.2, ease: "power2.out" }, 0.4);
        let t = WORD_START;
        let wi = 0;
        LINES.forEach((line, li) => {
          line.forEach(() => {
            const el = words[wi++];
            tl.to(el, { "--reveal": 1, duration: WORD_DUR, ease: "power1.inOut" }, t);
            tl.to(el, { opacity: 1, filter: "blur(0px)", y: 0, duration: WORD_DUR * 0.9, ease: "power2.out" }, t);
            t += WORD_GAP;
          });
          if (li < LINES.length - 1) t += PHRASE_PAUSE;
        });
        const end = t - WORD_GAP + WORD_DUR; // the last word settles here
        // The sapling arrives with the last word.
        tl.to(growth, { v: 1, duration: end - GROW_START, ease: "sine.inOut", onUpdate: applyGrowth }, GROW_START);
        tl.to(q("[data-h='ref']"), { autoAlpha: 1, y: 0, duration: 1.1, ease: "power2.out" }, end + 0.1);
        tl.to(q("[data-h='meaning']"), { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.5, ease: "power2.out" }, end + 0.7);
        tl.call(() => setHeroDone(), [], end + 1.6);

        // Begin once the Arabic face and the scene are both ready (or after a short wait).
        const fonts = document.fonts?.ready ?? Promise.resolve();
        const scene = plant.current?.whenReady() ?? Promise.resolve();
        const cap = new Promise((r) => setTimeout(r, 4500));
        Promise.race([Promise.all([fonts, scene]), cap]).then(() => {
          if (dead) return;
          applyGrowth();
          tl.play(0);
        });
      }

      /* ---------- 2. the pinned story ---------- */
      gsap.set(media, { autoAlpha: 1, y: () => window.innerHeight * 1.08 });
      gsap.set(frames, { clipPath: "inset(100% 0% 0% 0%)" });
      gsap.set(frames[0], { clipPath: "inset(0% 0% 0% 0%)" });
      gsap.set(giant, { yPercent: 60, autoAlpha: 0 });
      gsap.set(rail, { autoAlpha: 0 });

      const intro = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      intro
        .to(heroCopy, { autoAlpha: 0, y: -60, duration: 0.5, ease: "power1.in" }, 0)
        .to(plantWrap, { autoAlpha: 0, duration: 0.45, ease: "power1.inOut" }, 0.3)
        .to(media, { y: 0, duration: 0.85, ease: "power2.out" }, 0.15)
        .fromTo(q("[data-frame-img]"), { scale: 1.22 }, { scale: 1, duration: 0.85, ease: "power2.out" }, 0.15)
        .to(rail, { autoAlpha: 1, duration: 0.2 }, 0.7);

      const outro = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      outro.to(giant, { yPercent: 0, autoAlpha: 1, duration: 1, ease: "power1.out" }, 0);

      let step = -1;
      let shownFrame = 0;
      let z = 2;
      const dur = (d: number) => (reduce ? 0 : d);

      const hideMsg = (i: number, dir: number) => {
        const el = msgs[i];
        if (!el) return;
        const lines = el.querySelectorAll<HTMLElement>("[data-line]");
        const fades = el.querySelectorAll<HTMLElement>("[data-fade]");
        gsap.killTweensOf([el, ...lines, ...fades]);
        gsap.to(lines, { yPercent: -115 * dir, duration: dur(0.5), ease: "power2.in", stagger: dur(0.035) });
        gsap.to(fades, { autoAlpha: 0, y: -12 * dir, duration: dur(0.35), ease: "power1.in" });
        gsap.set(el, { autoAlpha: 0, delay: dur(0.62) });
      };
      const showMsg = (i: number, dir: number, wait: number) => {
        const el = msgs[i];
        if (!el) return;
        const lines = el.querySelectorAll<HTMLElement>("[data-line]");
        const fades = el.querySelectorAll<HTMLElement>("[data-fade]");
        gsap.killTweensOf([el, ...lines, ...fades]);
        gsap.set(el, { autoAlpha: 1, delay: dur(wait) });
        gsap.fromTo(
          lines,
          { yPercent: 115 * dir },
          { yPercent: 0, duration: dur(1.05), ease: "power3.out", stagger: dur(0.1), delay: dur(wait) },
        );
        gsap.fromTo(
          fades,
          { autoAlpha: 0, y: 16 * dir },
          { autoAlpha: 1, y: 0, duration: dur(0.9), ease: "power2.out", stagger: dur(0.09), delay: dur(wait + 0.25) },
        );
      };
      const showFrame = (i: number, dir: number) => {
        const el = frames[i];
        if (!el) return;
        const img = el.querySelector("[data-frame-img]");
        gsap.killTweensOf([el, img]);
        gsap.set(el, { zIndex: ++z });
        gsap.fromTo(
          el,
          { clipPath: dir > 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: dur(1.15), ease: "power3.inOut" },
        );
        gsap.fromTo(img, { scale: 1.2 }, { scale: 1, duration: dur(1.7), ease: "power2.out" });
      };
      const setStep = (next: number) => {
        if (next === step) return;
        const dir = next > step ? 1 : -1;
        const prev = step;
        step = next;
        if (prev >= 0) hideMsg(prev, dir);
        if (next >= 0) {
          showMsg(next, dir, prev >= 0 ? 0.42 : 0.05);
          // The first photograph is already in the frame when it rises.
          if (next !== shownFrame) {
            showFrame(next, dir);
            shownFrame = next;
          }
        }
        ticks.forEach((tk, i) => tk.toggleAttribute("data-on", i === next));
      };

      let plantOn = true;
      const update = (progress: number) => {
        const sv = progress * TOTAL;
        intro.progress(gsap.utils.clamp(0, 1, sv / INTRO));
        const tail0 = FIRST + (story.length - 1) * HOLD + 0.3;
        outro.progress(gsap.utils.clamp(0, 1, (sv - tail0) / (TOTAL - tail0)));
        setStep(sv < FIRST ? -1 : Math.min(story.length - 1, Math.floor((sv - FIRST) / HOLD)));
        // If the visitor scrolls before the hadith has finished, let it finish quickly.
        if (heroTl && sv > 0.04 && heroTl.progress() < 1) heroTl.timeScale(7);
        atTop = sv < 0.03;
        syncCue();
        const on = sv < INTRO * 0.8;
        if (on !== plantOn) {
          plantOn = on;
          plant.current?.setActive(on);
        }
      };

      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => update(self.progress),
        onRefresh: (self) => update(self.progress),
      });

      // R replays the opening: handy when presenting.
      const onKey = (e: KeyboardEvent) => {
        if (e.key.toLowerCase() !== "r" || e.metaKey || e.ctrlKey || e.altKey) return;
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true });
        else window.scrollTo(0, 0);
        if (!heroTl) return;
        heroTl.timeScale(1).restart();
        // Back to bare earth at once, so the land is empty before the first word.
        growth.v = 0;
        applyGrowth();
        heroDone = false;
        syncCue();
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, root);

    return () => {
      dead = true;
      ctx.revert();
    };
  }, []);

  let wordIndex = 0;

  return (
    <section ref={wrap} id="top" className="relative" style={{ height: `${(1 + TOTAL) * 100}vh` }}>
      <div className="sticky top-0 h-screen overflow-hidden bg-ivory">
        {/* ---------- the sapling ---------- */}
        <div data-plant className="absolute inset-x-0 bottom-0 top-[47%] lg:top-0">
          <PlantCanvas ref={plant} className="absolute inset-0" />
        </div>

        {/* ---------- the hadith ---------- */}
        <div
          data-hero-copy
          className="absolute inset-x-0 top-0 z-10 flex h-[50%] items-start justify-center px-6 pt-[5rem] lg:inset-y-0 lg:left-auto lg:right-0 lg:h-auto lg:w-[60%] lg:items-start lg:px-0 lg:pr-[5vw] lg:pt-[clamp(4.9rem,12vh,9rem)]"
        >
          <div className="relative w-full max-w-[50rem] text-center">
            {/* A breath of page colour behind the words, where they meet the land. */}
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-x-6 -bottom-20 top-[62%] -z-10 hidden lg:block"
              style={{ background: "radial-gradient(58% 62% at 50% 50%, rgb(246 240 228 / 0.9), rgb(246 240 228 / 0) 74%)" }}
            />
            <p data-h="eyebrow" className="eyebrow flex items-center justify-center gap-4 text-moss" style={{ opacity: 0 }}>
              <span className="h-px w-10 bg-moss/40" />
              Hadith
              <span className="h-px w-10 bg-moss/40" />
            </p>

            <p
              lang="ar"
              dir="rtl"
              className="hadith mt-[clamp(0.4rem,1.6vh,1.2rem)] text-[clamp(1.3rem,5.9vw,2.6rem)] text-forest lg:text-[clamp(1.55rem,min(3.35vw,5.3vh),3.6rem)]"
              style={{ lineHeight: 1.82 }}
            >
              {LINES.map((line, li) => (
                <span key={li} className="block">
                  {line.map((w, i) => {
                    const k = wordIndex++;
                    return (
                      <span key={k}>
                        <span className="hadith-word">{w}</span>
                        {i < line.length - 1 || li < LINES.length - 1 ? " " : ""}
                      </span>
                    );
                  })}
                </span>
              ))}
            </p>

            <div
              data-h="ref"
              className="mt-[clamp(0.6rem,2vh,1.4rem)] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[0.8rem] text-muted"
              style={{ opacity: 0, transform: "translateY(8px)" }}
            >
              <span lang="ar" dir="rtl" className="font-arabic text-[1.12rem] leading-none text-moss">
                {hadith.narrators}
              </span>
              <span aria-hidden className="hidden h-3 w-px bg-forest/25 sm:block" />
              <span className="tracking-[0.08em]">{hadith.references.join(" · ")}</span>
            </div>

            <p
              data-h="meaning"
              className="mx-auto mt-[clamp(0.7rem,2.2vh,1.5rem)] max-w-[34rem] font-display text-[1.05rem] italic leading-[1.42] text-forest/80 max-lg:[@media(max-height:690px)]:hidden lg:text-[clamp(1.05rem,min(1.5vw,2.5vh),1.42rem)]"
              style={{ opacity: 0, transform: "translateY(10px)", filter: "blur(4px)" }}
            >
              {hadith.meaning}
            </p>
          </div>
        </div>

        {/* ---------- scroll cue ---------- */}
        <div
          data-cue
          className="absolute bottom-6 right-5 z-10 flex items-center gap-3 rounded-full bg-cream/80 px-5 py-2.5 text-forest/80 shadow-[0_10px_30px_-18px_rgb(28_47_36/0.5)] backdrop-blur-sm lg:right-[4vw]"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          <span className="eyebrow !text-[0.66rem]">Scroll</span>
          <span className="cue-line" />
          <ArrowDown className="h-4 w-4" />
        </div>

        {/* ---------- story: the photograph (left) ---------- */}
        <div className="pointer-events-none absolute inset-x-0 top-[9vh] z-10 flex h-[40vh] justify-center lg:inset-y-0 lg:left-[6vw] lg:right-auto lg:top-0 lg:h-auto lg:items-center">
          <div
            data-media
            className="relative h-full w-[min(64vw,300px)] lg:h-[min(76vh,720px)] lg:w-[min(31vw,470px)]"
            style={{ visibility: "hidden" }}
          >
            <div className="arch relative h-full w-full overflow-hidden bg-sand shadow-[0_40px_80px_-40px_rgb(28_47_36/0.55)]">
              {story.map((s, i) => (
                <div key={s.id} data-frame className="absolute inset-0 will-change-[clip-path]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    data-frame-img
                    src={s.image}
                    alt={s.alt}
                    className="h-full w-full object-cover"
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </div>
              ))}
              <div className="pointer-events-none absolute inset-0 z-[60] bg-gradient-to-t from-forest/25 via-transparent to-transparent" />
            </div>
            {/* a fine outline that echoes the arch */}
            <div className="arch pointer-events-none absolute -inset-3 border border-forest/15" />
          </div>
        </div>

        {/* ---------- story: the messages (right) ---------- */}
        <div className="absolute inset-x-7 bottom-0 top-[52vh] z-10 lg:inset-y-0 lg:left-[45.5%] lg:right-[4vw] lg:top-0">
          {story.map((s, i) => (
            <article
              key={s.id}
              data-msg
              className="absolute inset-0 flex flex-col justify-start lg:justify-center"
              style={{ visibility: "hidden", opacity: 0 }}
            >
              <p data-fade className="eyebrow flex items-center gap-3 text-moss">
                <span className="tabular-nums text-forest/45">
                  {String(i + 1).padStart(2, "0")} / {String(story.length).padStart(2, "0")}
                </span>
                <span className="h-px w-8 bg-moss/40" />
                {s.eyebrow}
              </p>
              <h2
                className={[
                  "display mt-5 text-forest",
                  Math.max(...s.lines.map((l) => l.length)) > 30
                    ? "text-[clamp(1.3rem,6.2vw,1.75rem)] leading-[1.12] lg:text-[clamp(1.75rem,2.95vw,3.1rem)]"
                    : "text-[clamp(1.6rem,7.4vw,2.1rem)] lg:text-[clamp(2.1rem,3.75vw,4rem)]",
                ].join(" ")}
              >
                {s.lines.map((l) => (
                  <span key={l} className="block overflow-hidden pb-[0.12em]">
                    <span data-line className="block will-change-transform">
                      {l}
                    </span>
                  </span>
                ))}
              </h2>
              {s.sub && (
                <p data-fade className="mt-6 max-w-[30rem] text-[clamp(1rem,1.2vw,1.15rem)] leading-relaxed text-muted">
                  {s.sub}
                </p>
              )}
              {s.card.source && (
                <p data-fade className="mt-5 text-[0.78rem] tracking-[0.06em] text-muted lg:hidden">
                  Reference: {s.card.source}
                </p>
              )}
              {i === story.length - 1 && (
                <div data-fade className="mt-9 flex flex-wrap items-center gap-5">
                  <a href={cta.href} className="btn btn-primary">
                    {cta.label}
                    <Arrow className="h-4 w-4" />
                  </a>
                  <a href="#how" className="text-[0.9rem] font-medium text-forest/70 underline decoration-forest/25 underline-offset-[6px] transition-colors hover:text-forest">
                    See how it works
                  </a>
                </div>
              )}
            </article>
          ))}
        </div>

        {/* ---------- progress rail ---------- */}
        <div data-rail className="absolute right-[2vw] top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-2 lg:flex" style={{ visibility: "hidden" }}>
          {story.map((s) => (
            <span key={s.id} data-tick className="story-tick" />
          ))}
        </div>

        {/* ---------- the giant word ---------- */}
        <div
          data-giant
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-[-0.16em] z-0 whitespace-nowrap text-center font-display text-[17.5vw] italic leading-none text-forest/[0.07]"
          style={{ visibility: "hidden" }}
        >
          sadaqah jariyah
        </div>
      </div>

      {/* ---------- cards that rise through the stage, carrying the sources ---------- */}
      <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block" aria-label="Sources">
        {story.map((s, i) => {
          const mid = FIRST + (i + 0.6) * HOLD;
          const right = i % 2 === 0;
          return (
            <aside
              key={s.id}
              className="rise-card absolute"
              style={{
                top: `calc(${(mid + 0.5).toFixed(3)} * 100vh)`,
                left: right ? "calc(6vw + min(31vw, 470px) - 10rem)" : "max(1vw, calc(6vw - 9rem))",
                rotate: right ? "1.6deg" : "-1.6deg",
              }}
            >
              <span className="rise-card-icon">
                <StoryIcon name={s.card.icon} className="h-5 w-5" />
              </span>
              <p className="eyebrow !text-[0.62rem] text-moss">{s.card.label}</p>
              <p className="mt-2 font-display text-[1.24rem] leading-[1.22] text-forest">{s.card.text}</p>
              {s.card.source && <p className="mt-3 border-t border-forest/10 pt-2.5 text-[0.7rem] tracking-[0.05em] text-muted">{s.card.source}</p>}
            </aside>
          );
        })}
      </div>

      <noscript>
        <style>{`.hadith-word{-webkit-mask-image:none!important;mask-image:none!important;opacity:1!important}[data-h]{opacity:1!important;transform:none!important;filter:none!important}`}</style>
      </noscript>
    </section>
  );
}
