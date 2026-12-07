import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Reveal from "@/components/Reveal";
import SmoothScroll from "@/components/SmoothScroll";
import MapSection from "@/components/map/MapSection";
import Closing from "@/components/sections/Closing";
import HowItWorks from "@/components/sections/HowItWorks";
import HeroStory from "@/components/story/HeroStory";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Reveal />
      <Header />
      <main>
        <HeroStory />
        <HowItWorks />
        <MapSection />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
