"use client";

import { useState } from "react";
import { Arrow, Seedling } from "@/components/ui/icons";
import { ayah, cta, site } from "@/lib/site";

const suggestions = ["My mother", "My father", "My daughter", "A dear friend"];

/** The close: the verse, and a first taste of dedicating a tree. */
export default function Closing() {
  const [name, setName] = useState("");
  const [noted, setNoted] = useState(false);
  const shown = name.trim();

  return (
    <section id="plant" className="relative isolate overflow-hidden bg-ivory">
      {/* the old tree at sunrise, set to the right so the words have sky */}
      <div className="absolute inset-0 -z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/closing/closing-1.jpg"
          alt="A lone old tree in an open field at sunrise, its long shadow reaching toward us"
          className="h-full w-full object-cover object-[50%_80%] lg:origin-bottom lg:translate-x-[20%] lg:scale-[1.42]"
          loading="lazy"
          decoding="async"
        />
        <div
          className="absolute inset-0 lg:hidden"
          style={{ background: "linear-gradient(180deg, rgb(246 240 228 / 0.95) 0%, rgb(246 240 228 / 0.88) 42%, rgb(246 240 228 / 0.55) 100%)" }}
        />
        <div
          className="absolute inset-0 hidden lg:block"
          style={{ background: "linear-gradient(90deg, rgb(246 240 228 / 0.97) 0%, rgb(246 240 228 / 0.94) 30%, rgb(246 240 228 / 0.64) 44%, rgb(246 240 228 / 0.14) 58%, rgb(246 240 228 / 0) 66%)" }}
        />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ivory to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-forest/45 to-transparent" />
      </div>

      <div className="mx-auto flex min-h-[100vh] max-w-[84rem] flex-col justify-center px-6 py-28 sm:px-10 lg:py-36">
        <div className="max-w-[35rem]">
          <p data-reveal className="eyebrow flex items-center gap-3 text-moss">
            <span className="h-px w-8 bg-moss/50" />
            {ayah.reference}
          </p>
          <blockquote
            data-reveal
            style={{ "--d": 100 } as React.CSSProperties}
            className="mt-6 font-display text-[clamp(2.1rem,3.9vw,3.6rem)] italic leading-[1.12] text-forest"
          >
            {ayah.text}
          </blockquote>
          <p data-reveal style={{ "--d": 220 } as React.CSSProperties} className="mt-7 max-w-[30rem] text-[1.08rem] leading-relaxed text-forest/75">
            Leave a trace that keeps growing. Plant a tree in your own name, or in the name of someone you love.
          </p>

          <form
            data-reveal
            style={{ "--d": 320 } as React.CSSProperties}
            className="mt-10 rounded-[1.75rem] border border-forest/10 bg-cream/92 p-6 shadow-[0_40px_80px_-45px_rgb(28_47_36/0.6)] backdrop-blur-sm sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              setNoted(true);
            }}
          >
            <label htmlFor="dedication" className="eyebrow text-moss">
              Whose name will it carry?
            </label>
            <input
              id="dedication"
              value={name}
              onChange={(e) => {
                setName(e.target.value.slice(0, 40));
                setNoted(false);
              }}
              placeholder="Type a name"
              autoComplete="off"
              className="mt-3 w-full border-b border-forest/25 bg-transparent pb-2 font-display text-[1.7rem] text-forest outline-none transition-colors placeholder:text-forest/30 focus:border-forest"
            />
            <div className="mt-4 flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setName(s);
                    setNoted(false);
                  }}
                  className="rounded-full border border-forest/15 px-3.5 py-1.5 text-[0.82rem] text-forest/75 transition-colors hover:border-forest/40 hover:bg-mist/60 hover:text-forest"
                >
                  {s}
                </button>
              ))}
            </div>

            {/* the dedication card, written as you type */}
            <div className="mt-7 rounded-[1.25rem] border border-gold/35 bg-ivory px-6 py-6 text-center" aria-live="polite">
              <Seedling className="mx-auto h-7 w-7 text-moss" />
              <p className="eyebrow mt-3 !text-[0.62rem] text-muted">A tree, planted in the name of</p>
              <p
                className={[
                  "mt-2 break-words font-display text-[clamp(2rem,3.2vw,2.7rem)] italic leading-[1.1] transition-colors duration-500",
                  shown ? "text-forest" : "text-forest/30",
                ].join(" ")}
              >
                {shown || "someone you love"}
              </p>
              <p className="mt-3 text-[0.92rem] text-muted">as an ongoing charity, a sadaqah jariyah.</p>
              <p className="mx-auto mt-4 w-fit border-t border-forest/10 pt-3 text-[0.72rem] uppercase tracking-[0.2em] text-forest/45">
                {site.name} · photo and location to follow
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button type="submit" className="btn btn-primary">
                {cta.label}
                <Arrow className="h-4 w-4" />
              </button>
              <p className={["text-[0.86rem] text-muted transition-opacity duration-500", noted ? "opacity-100" : "opacity-0"].join(" ")} role="status">
                {noted ? "Thank you. Choosing a tree and giving comes next in the full site." : ""}
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
