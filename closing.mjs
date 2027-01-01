// the closing section in WebKit, the engine of Safari: do the dots draw, do all three photos arrive, is everything free of errors?
import { webkit, devices } from 'playwright'; import { mkdirSync } from 'node:fs';
const kind = process.argv[2], site = 'https://deploy-preview-7--plant-it1.netlify.app/projects-look/closing/';
const as = kind === 'phone' ? { ...devices['iPhone 15 Pro'], deviceScaleFactor: 2 } : { ...devices['Desktop Safari'], viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 };
mkdirSync('out', { recursive: true }); const browser = await webkit.launch(), ctx = await browser.newContext(as), page = await ctx.newPage(), said = [];
page.on('pageerror', (e) => said.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() !== 'log') said.push(m.type() + ' ' + m.text().slice(0, 220)); });
await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(2500);
const go = (at) => page.evaluate((a) => scrollTo({ top: P.y + a * P.h, behavior: 'instant' }), at);
await go(-1.3); for (let n = 0; n < 40; n++) { if (await page.evaluate(() => dTex.length === 3 && dTex.every(Boolean))) break; await page.waitForTimeout(300); }
console.log(kind, 'ready', await page.evaluate(() => JSON.stringify({ dots: !!dg, photos: dTex.map((t) => t && t.w), plant: !!gTex[1], sideways: document.documentElement.scrollWidth - innerWidth, missing: [...document.images].filter((i) => !i.naturalWidth).length })));
for (const [i, [at, ms]] of [[-0.3, 1800], [0.03, 1500], [0.25, 650], [0.25, 2600], [0.8, 500], [0.8, 2200], [1.4, 2200], [0.03, 2200]].entries()) {
  await go(at); await page.waitForTimeout(ms); await page.screenshot({ path: `out/${kind}-${i}.jpg`, type: 'jpeg', quality: 78, animations: 'allow' });
  console.log(kind, at, await page.evaluate(() => JSON.stringify({ as: prf.className, photo: pics.map((e) => +getComputedStyle(e).opacity), changing: !!run, dots: getComputedStyle(dots).visibility, error: dg && dg.getError(), lost: dg && dg.isContextLost() })));
}
console.log(kind, 'said:', said.slice(0, 6).join(' | ') || 'nothing'); await browser.close();
