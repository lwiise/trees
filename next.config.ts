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

export default nextConfig;
