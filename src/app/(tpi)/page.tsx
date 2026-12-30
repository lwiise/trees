import SmoothScroll from "@/components/SmoothScroll";
import PlatformSection from "@/components/tpi/platform/PlatformSection";
import Chip from "@/components/tpi/shell/Chip";
import Nav from "@/components/tpi/shell/Nav";
import Story from "@/components/tpi/story/Story";

/**
 * Then Plant It: the landing page.
 * 1 Opening and 2 How it works are one scroll film (Story) on the 3D sapling.
 * 3 The platform and the footer close the page.
 * This preview leaves out the globe map and the closing call to action.
 */
export default function ThenPlantItPage() {
  return (
    <main>
      <SmoothScroll />
      {/* The story comes first in the document, so "Skip story" is the first thing the Tab key reaches. */}
      <Story />
      <Nav />
      <Chip />
      <div className="tpi-slide">
        <PlatformSection />
      </div>
    </main>
  );
}
