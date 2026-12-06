import { Logo } from "@/components/tpi/brand";

/** Then Plant It: the landing page. Sections are added below. */
export default function ThenPlantItPage() {
  return (
    <main>
      <div className="tpi-wrap" style={{ paddingBlock: "6rem" }}>
        <Logo style={{ width: 240, height: "auto" }} mark="#B8E5BA" word="#F2EFE8" />
        <h1 className="tpi-display" style={{ fontSize: "4rem", marginTop: "3rem" }}>
          Empowering Muslims to combat climate change through <em>tree planting.</em>
        </h1>
      </div>
    </main>
  );
}
