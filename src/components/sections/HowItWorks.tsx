import { Seedling } from "@/components/ui/icons";
import { steps } from "@/lib/site";

const receive = [
  { title: "A photo of your tree", text: "Taken the day it goes into the ground." },
  { title: "Its exact location", text: "Coordinates you can open on a map and visit." },
  { title: "News as it grows", text: "A short update each season, for as long as it stands." },
  { title: "A dedication card", text: "To keep, or to give to the person it honours." },
];

/** Three steps, on a sheet of paper that slides up over the story. */
export default function HowItWorks() {
  return (
    <section
      id="how"
      className="relative z-30 -mt-[9vh] rounded-t-[2.5rem] bg-cream px-6 pb-36 pt-24 shadow-[0_-30px_60px_-40px_rgb(28_47_36/0.35)] sm:px-10 lg:rounded-t-[3.5rem] lg:pb-48 lg:pt-32"
    >
      <div className="mx-auto max-w-[78rem]">
        <header className="mx-auto max-w-[44rem] text-center">
          <p data-reveal className="eyebrow text-moss">
            How it works
          </p>
          <h2 data-reveal style={{ "--d": 80 } as React.CSSProperties} className="display mt-5 text-[clamp(2.4rem,5vw,4.4rem)] text-forest">
            Simple to give.
            <span className="block italic text-moss">Looked after for years.</span>
          </h2>
          <p data-reveal style={{ "--d": 160 } as React.CSSProperties} className="mx-auto mt-6 max-w-[34rem] text-[1.05rem] leading-relaxed text-muted">
            You choose and dedicate. We do the planting, the watering and the watching over, and we show you where your tree stands.
          </p>
        </header>

        <ol className="relative mt-16 grid gap-14 md:grid-cols-3 md:gap-8 lg:mt-24 lg:gap-14">
          {/* a quiet thread joining the three steps */}
          <svg
            aria-hidden
            className="pointer-events-none absolute left-[16%] right-[16%] top-[9.5rem] hidden h-10 w-[68%] text-moss/35 md:block"
            viewBox="0 0 680 40"
            fill="none"
            preserveAspectRatio="none"
          >
            <path d="M0 20 C 120 -6, 220 46, 340 20 S 560 -6, 680 20" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 7" strokeLinecap="round" />
          </svg>

          {steps.map((s, i) => (
            <li key={s.n} className={["relative", i === 1 ? "md:mt-14" : ""].join(" ")}>
              <div
                data-reveal="image"
                style={{ "--d": i * 140 } as React.CSSProperties}
                className="arch relative mx-auto aspect-[4/5] w-full max-w-[21rem] overflow-hidden bg-sand shadow-[0_40px_70px_-45px_rgb(28_47_36/0.6)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image} alt={s.alt} className="h-full w-full object-cover" loading="lazy" decoding="async" />
              </div>
              <div data-reveal style={{ "--d": i * 140 + 200 } as React.CSSProperties} className="mx-auto mt-8 max-w-[21rem] text-center md:text-left">
                <p className="font-display text-[2.6rem] italic leading-none text-gold">{s.n}</p>
                <h3 className="display mt-3 text-[1.9rem] text-forest">{s.title}</h3>
                <p className="mt-3 text-[1rem] leading-relaxed text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div
          data-reveal
          className="mt-20 rounded-[2rem] border border-forest/10 bg-ivory/70 px-7 py-9 sm:px-10 lg:mt-28 lg:px-14 lg:py-12"
        >
          <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-16">
            <div className="lg:w-[17rem] lg:shrink-0">
              <Seedling className="h-8 w-8 text-moss" />
              <p className="display mt-4 text-[2rem] text-forest">What you receive</p>
              <p className="mt-3 text-[0.98rem] leading-relaxed text-muted">Every tree comes back to you, so the gift is something you can see.</p>
            </div>
            <ul className="grid flex-1 gap-x-10 gap-y-8 sm:grid-cols-2">
              {receive.map((r) => (
                <li key={r.title} className="border-t border-forest/10 pt-5">
                  <p className="font-display text-[1.45rem] leading-tight text-forest">{r.title}</p>
                  <p className="mt-2 text-[0.96rem] leading-relaxed text-muted">{r.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
