import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/lib/site";
import "./globals.css";

// All fonts are self-hosted so the pitch runs with no network.
const display = localFont({
  src: [
    { path: "../fonts/cormorant-garamond-latin-wght-normal.woff2", weight: "300 700", style: "normal" },
    { path: "../fonts/cormorant-garamond-latin-wght-italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--ff-display",
  display: "swap",
});

const sans = localFont({
  src: "../fonts/jost-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--ff-sans",
  display: "swap",
});

// Amiri: classical Naskh with precise harakat placement. "block" avoids a
// flash of a fallback Arabic face before the hadith is revealed.
const arabic = localFont({
  src: [
    { path: "../fonts/amiri-arabic-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/amiri-arabic-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--ff-arabic",
  display: "block",
});

const title = `${site.name} · ${site.tagline}`;

// Netlify sets URL to the site's main address while it builds. Chat apps only
// show a link preview when the image address is absolute, so it is built from that.
function siteUrl(): URL {
  try {
    return new URL(process.env.URL ?? "");
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title,
  description: site.description,
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.name,
    title,
    description: site.description,
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: "The hadith on reviving dead land, beside a young sapling growing out of cracked earth",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: site.description,
    images: ["/og.jpg"],
  },
  // A concept preview with sample content: keep it out of search results.
  // Remove this line when the real site launches.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#f6f0e4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${arabic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
