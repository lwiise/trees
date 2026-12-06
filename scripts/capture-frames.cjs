// Re-renders the pre-rendered sapling fallback from the /lab stage.
// Needs Playwright (not a project dependency) and the site running locally.
//
//   npm run dev                                  (or: npm run build && npm start)
//   node scripts/capture-frames.cjs 96 2304 1200 /tmp/frames
//   python3 scripts/convert-frames.py /tmp/frames public/plant/frames 76
//
// The count and size must match FRAMES, FRAME_W and FRAME_H in
// src/components/plant/PlantCanvas.tsx. Software rendering is forced so the
// result is the same on any machine: expect roughly 8 seconds per frame.
//
// usage: node scripts/capture-frames.cjs <count> <width> <height> <outdir> [deviceScaleFactor]
const fs = require("fs");
const { chromium } = require("playwright");

(async () => {
  const count = Number(process.argv[2] || 96);
  const width = Number(process.argv[3] || 2304);
  const height = Number(process.argv[4] || 1200);
  const out = process.argv[5] || "frames";
  const dsf = Number(process.argv[6] || 1);
  const base = process.env.BASE_URL || "http://localhost:3000";
  fs.mkdirSync(out, { recursive: true });

  const browser = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
  });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dsf });
  page.on("pageerror", (e) => console.log("[pageerror]", String(e).slice(0, 400)));
  await page.goto(`${base}/lab?g=0&dpr=${dsf}`, { waitUntil: "load" });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForFunction(() => document.body.dataset.ready || document.body.dataset.error, null, {
    timeout: 180000,
  });

  const t0 = Date.now();
  for (let i = 0; i < count; i++) {
    const g = i / (count - 1);
    await page.evaluate(async (growth) => {
      const s = window.__sapling;
      s.setGrowth(growth);
      s.renderAt(0);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, g);
    await page.screenshot({ path: `${out}/f${String(i).padStart(3, "0")}.png` });
    if (i % 12 === 0) console.log("frame", i, Math.round((Date.now() - t0) / 1000) + "s");
  }
  console.log("done", Math.round((Date.now() - t0) / 1000) + "s");
  await browser.close();
})();
