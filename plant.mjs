// the projects page with the dotted plant in WebKit, the engine of Safari: does it draw, grow and stay free of errors?
import { webkit, devices } from 'playwright'; import { mkdirSync } from 'node:fs';
const kind = process.argv[2], site = 'https://deploy-preview-7--plant-it1.netlify.app/projects-look/plant/';
const as = kind === 'phone' ? { ...devices['iPhone 15 Pro'], deviceScaleFactor: 2 } : { ...devices['Desktop Safari'], viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 };
mkdirSync('out', { recursive: true }); const browser = await webkit.launch(), ctx = await browser.newContext(as), page = await ctx.newPage(), said = [];
page.on('pageerror', (e) => said.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() !== 'log') said.push(m.type() + ' ' + m.text().slice(0, 220)); });
await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(5200);
const stops = kind === 'phone' ? ['0', 'H*1.3', 'H*2', 'H*2.9', 'L[1].y+H*.6', 'L[1].y+H*1', 'L[1].y+H*2.4', 'G[0].y-H'] : ['0', 'H*1.3', 'H*1.6', 'H*1.95', 'L[1].y+H*.6', 'L[1].y+H*1.05', 'L[1].y+H*1.6', 'G[0].y-H'];
for (const [i, s] of stops.entries()) {
  await page.evaluate((s) => { const y = eval(s); scrollTo({ top: y, behavior: 'instant' }); }, s); await page.waitForTimeout(1400); await page.screenshot({ path: `out/${kind}-${i}.jpg`, type: 'jpeg', quality: 76, animations: 'allow' });
  console.log(kind, s, await page.evaluate(() => JSON.stringify({ grown: +gNow.toFixed(3), wanted: +plantAt(scrollY)[1].toFixed(3), canvas: grow.style.visibility, files: gTex.map(Boolean), error: gl && gl.getError() })));
}
console.log(kind, 'at the end', await page.evaluate(async () => { scrollTo({ top: L[0].y + H * 1.7, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 900)); let n = 0; const d = gl.drawArrays.bind(gl); gl.drawArrays = (...a) => { n++; d(...a); }; await new Promise((r) => setTimeout(r, 1500)); const atRest = n / 1.5; await new Promise((r) => setTimeout(r, 9500)); n = 0; await new Promise((r) => setTimeout(r, 1000)); return JSON.stringify({ lost: gl.isContextLost(), canvas: [grow.width, grow.height], perSecondAtRest: Math.round(atRest), perSecondAsleep: n, missing: [...document.images].filter((i) => !i.naturalWidth).length, wide: document.documentElement.scrollWidth - innerWidth }); }), '| said:', [...new Set(said)].join(' | ') || 'nothing');
await browser.close();
