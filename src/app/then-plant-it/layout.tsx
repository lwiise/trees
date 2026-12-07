import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./tpi.css";

// Then Plant It has its own typeface and palette. They are loaded here, for this
// route only, so the page at "/" is not touched.
const manrope = localFont({
  src: "../../fonts/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--ff-tpi",
  display: "swap",
});

// A companion face for data only: tree ids, coordinates, ledger entries.
const mono = localFont({
  src: "../../fonts/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--ff-tpi-mono",
  display: "swap",
});

const title = "Then Plant It · Sowing Sustainability, Reaping Blessings";
const description =
  "Plant trees in Morocco and Indonesia and follow each one from the nursery to the canopy, on the record. " +
  "A trusted platform for individuals, businesses, mosques and schools.";

// Metadata from the root layout is merged shallowly: `openGraph` and `twitter` are
// replaced as a whole, while `metadataBase` and `robots` (noindex) are inherited.
export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    type: "website",
    url: "/then-plant-it",
    siteName: "Then Plant It",
    title,
    description,
    images: [
      {
        url: "/brand/og-then-plant-it.jpg",
        width: 1200,
        height: 630,
        alt: "A young sapling in fresh soil on a deep green stage, with the line: Empowering Muslims to combat climate change through tree planting",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/brand/og-then-plant-it.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#182219",
  width: "device-width",
  initialScale: 1,
};

export default function ThenPlantItLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className={`tpi ${manrope.variable} ${mono.variable}`}>{children}</div>;
}
