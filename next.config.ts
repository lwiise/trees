import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole site is static, so `next build` writes it to `out/` as plain
  // files that any static host can serve. Netlify publishes that folder (see
  // netlify.toml). Cache Components and Partial Prefetching are not supported
  // with static exports, so they are left off.
  output: "export",
  // Keep the stage clean if the site is presented with `npm run dev`.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// The project pages are ready-made files in public/projects (see src/projects). A static host finds
// /projects/ and /projects/indonesia/region-01/ by itself. `next dev` has to be told where they are, and
// says that rewrites do not work with "output: export": that is fine, the finished site does not need them.
if (process.env.NODE_ENV === "development") {
  nextConfig.rewrites = async () => [{ source: "/projects/:path*", destination: "/projects/:path*/index.html" }];
}

export default nextConfig;
