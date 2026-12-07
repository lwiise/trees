import { storyUi } from "@/lib/tpi-story";
import { LogoMark } from "../brand";

/**
 * The loading layer: frame one of the story. Night, the mark, and a hairline
 * that fills with real progress (the stage's files, then the typefaces).
 *
 * It is in the HTML from the first paint and covers the stage until the film
 * (`film.ts`) plays the first second: the drawn sapling, then life arriving
 * from the top. `data-state` goes loading, ready, out, gone. If scripts never
 * run, a CSS animation removes the layer after nine seconds.
 */
export default function Loader() {
  return (
    <div className="tps-loader" data-state="loading" data-tone="dark" role="status" aria-label={storyUi.loading}>
      <div className="tpi-frame" aria-hidden="true" />
      <div className="tps-loader__mid" aria-hidden="true">
        <LogoMark className="tps-loader__mark" />
        <span className="tps-loader__bar">
          <i />
        </span>
      </div>
    </div>
  );
}
