import MapSection from "@/components/map/MapSection";

/** Dev-only stage for the map section: spacers above and below so the scroll-in entrance can be tested. */
export default function MapLab() {
  return (
    <main className="bg-ivory">
      <div style={{ height: "60vh" }} />
      <MapSection />
      <div style={{ height: "60vh" }} />
    </main>
  );
}
