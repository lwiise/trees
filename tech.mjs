// the four background sketches in WebKit, the engine of Safari: do they draw, move and stay free of errors?
import { webkit, devices } from 'playwright'; import { mkdirSync } from 'node:fs';
const kind = process.argv[2], site = 'https://deploy-preview-7--plant-it1.netlify.app/projects-look/tech/';
const as = kind === 'phone' ? { ...devices['iPhone 15 Pro'], deviceScaleFactor: 2 } : { ...devices['Desktop Safari'], viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 };
mkdirSync('out', { recursive: true }); const browser = await webkit.launch();
for (const n of [1, 2, 3, 4]) {
  const ctx = await browser.newContext(as), page = await ctx.newPage(), said = [];
  page.on('pageerror', (e) => said.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() !== 'log') said.push(m.type() + ' ' + m.text().slice(0, 220)); });
  await page.goto(site + '#' + n, { waitUntil: 'load' }); await page.waitForTimeout(2600);
  for (const p of [0, .37, .6, 1]) { await page.evaluate((v) => scrollTo({ top: v * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }), p); await page.waitForTimeout(1500); await page.screenshot({ path: `out/${kind}-${n}-${p}.jpg`, type: 'jpeg', quality: 72, animations: 'allow' }); }
  const end = await page.evaluate(async () => { const c = document.querySelector('canvas'), g = c.getContext('webgl2'); let f = 0, on = true; const tick = () => { f++; on && requestAnimationFrame(tick); }; requestAnimationFrame(tick); await new Promise((r) => setTimeout(r, 1500)); on = false; return { webgl: !!g, error: g && g.getError(), lost: g && g.isContextLost(), size: [c.width, c.height], perSecond: Math.round(f / 1.5), missing: [...document.images].filter((i) => !i.naturalWidth).length, wide: document.documentElement.scrollWidth - innerWidth }; });
  console.log(kind, n, JSON.stringify(end), '| said:', [...new Set(said)].join(' | ') || 'nothing'); await ctx.close();
}
await browser.close();
