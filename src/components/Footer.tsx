import { Seedling } from "@/components/ui/icons";
import credits from "@/data/image-credits.json";
import { cta, nav, site, sources } from "@/lib/site";

type Credit = { file: string; source: string; pageUrl: string; photographer: string; license: string };

/** Photographs whose licence asks for a credit are named here, with a link. */
const attributed = (credits as Credit[]).filter((c) => c.license.startsWith("CC BY"));

export default function Footer() {
  return (
    <footer className="relative bg-forest text-cream/80">
      <div className="mx-auto max-w-[84rem] px-6 pb-10 pt-20 sm:px-10 lg:pt-24">
        <div className="grid gap-14 lg:grid-cols-[1.1fr_1.6fr]">
          <div>
            <a href="#top" className="flex items-center gap-2.5 text-cream">
              <Seedling className="h-7 w-7 text-sage" />
              <span className="font-display text-[2.1rem] leading-none">{site.name}</span>
            </a>
            <p className="mt-5 max-w-[24rem] font-display text-[1.45rem] italic leading-snug text-cream/85">
              Trees planted in your name, or in the name of someone you love.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 text-[0.82rem] uppercase tracking-[0.2em]">
              {nav.map((n) => (
                <a key={n.href} href={n.href} className="text-cream/70 transition-colors hover:text-cream">
                  {n.label}
                </a>
              ))}
              <a href={cta.href} className="text-sage transition-colors hover:text-cream">
                {cta.label}
              </a>
            </div>
          </div>

          <div>
            <p className="eyebrow text-sage">Sources</p>
            <ul className="mt-5 divide-y divide-cream/10 border-y border-cream/10">
              {sources.map((s) => (
                <li key={s.label} className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
                  <span className="font-display text-[1.2rem] text-cream/90">{s.label}</span>
                  <span className="shrink-0 text-[0.8rem] tracking-[0.06em] text-cream/55">{s.refs}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-cream/10 pt-7 text-[0.78rem] leading-relaxed text-cream/45 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
          <p className="max-w-[38rem]">
            Concept preview. The name {site.name} is a placeholder, and the people, numbers and stories shown are sample content. Photographs are stand-ins
            from Pexels and Wikimedia Commons
            {attributed.length > 0 && (
              <>
                , including work by{" "}
                {attributed.map((c, i) => (
                  <span key={c.file}>
                    <a href={c.pageUrl} target="_blank" rel="noreferrer" className="underline decoration-cream/25 underline-offset-2 hover:text-cream/80">
                      {c.photographer}
                    </a>{" "}
                    ({c.license}){i < attributed.length - 1 ? " and " : ""}
                  </span>
                ))}
              </>
            )}
            . Textures from Poly Haven and ambientCG.
          </p>
          <p className="shrink-0">© 2026 {site.name}</p>
        </div>
      </div>
    </footer>
  );
}
