import type { CSSProperties, ElementType } from "react";

/**
 * A sentence cut into pieces (letters or words) so a scroll position can light
 * it up piece by piece. Assistive technology gets the sentence once, whole.
 *
 * Drive it with `setLetters(element, progress)`.
 */
export function Letters({
  text,
  by = "letter",
  as,
  className,
  style,
  id,
}: {
  text: string;
  by?: "letter" | "word";
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  id?: string;
}) {
  const Tag: ElementType = as ?? "span";
  const words = text.split(" ");
  return (
    <Tag id={id} className={className} style={style} data-letters={by}>
      <span className="tpi-sr">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <span key={w}>
            {by === "word" ? (
              <span className="tpi-ch">{word}</span>
            ) : (
              <span className="tpi-wd">
                {Array.from(word).map((ch, c) => (
                  <span key={c} className="tpi-ch">
                    {ch}
                  </span>
                ))}
              </span>
            )}
            {w < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </Tag>
  );
}

const cache = new WeakMap<Element, HTMLElement[]>();

/**
 * Light the pieces of a `Letters` element up to `progress` (0 = none, 1 = all).
 * `from` is the opacity of a piece that is not lit yet, `spread` is how many
 * pieces are in transition at once (a soft edge instead of a hard one).
 */
export function setLetters(root: Element | null, progress: number, opts?: { from?: number; spread?: number }) {
  if (!root) return;
  let pieces = cache.get(root);
  if (!pieces) {
    pieces = Array.from(root.querySelectorAll<HTMLElement>(".tpi-ch"));
    cache.set(root, pieces);
  }
  const n = pieces.length;
  if (!n) return;
  const from = opts?.from ?? 0;
  const spread = Math.max(0.0001, opts?.spread ?? Math.min(6, Math.max(2, n * 0.3)));
  const head = Math.min(1, Math.max(0, progress)) * (n + spread);
  for (let i = 0; i < n; i++) {
    const t = Math.min(1, Math.max(0, (head - i) / spread));
    const o = from + (1 - from) * t;
    const s = o >= 0.999 ? "1" : o.toFixed(3);
    if (pieces[i].style.opacity !== s) pieces[i].style.opacity = s;
  }
}
