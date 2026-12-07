import SmoothScroll from "@/components/SmoothScroll";
import WhereSection from "@/components/tpi/map/WhereSection";
import PlatformSection from "@/components/tpi/platform/PlatformSection";
import Chip from "@/components/tpi/shell/Chip";
import Nav from "@/components/tpi/shell/Nav";
import Story from "@/components/tpi/story/Story";

/**
 * Then Plant It: the landing page, four sections.
 * 1 Opening and 2 How it works are one scroll film (Story) on the 3D sapling.
 * 3 Where it grows is the map; it lies over the end of the story, which opens it
 *   through a growing circle.
 * 4 The platform closes the page.
 */
export default function ThenPlantItPage() {
  return (
    <main>
      <SmoothScroll />
      {/* The story comes first in the document, so "Skip story" is the first thing the Tab key reaches. */}
      <Story reveal='[data-tpi-stage="where"]' />
      <Nav />
      <Chip />
      <div className="tpi-over">
        <WhereSection lead={1} />
      </div>
      <PlatformSection
        closingArt={
          <picture>
            <source media="(max-width: 760px)" srcSet="/tpi/stills/grow-tall.webp" />
            <img src="/tpi/stills/grow-wide.webp" alt="" loading="lazy" decoding="async" />
          </picture>
        }
      />
    </main>
  );
}
