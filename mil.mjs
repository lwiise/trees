// the 1,000,000 section in WebKit, the engine of Safari: does it draw, count to the end and stay free of errors?
import { webkit, devices } from 'playwright'; import { mkdirSync } from 'node:fs';
const kind = process.argv[2], site = 'https://deploy-preview-7--plant-it1.netlify.app/projects-look/million/';
const as = kind === 'phone' ? { ...devices['iPhone 15 Pro'], deviceScaleFactor: 2 } : { ...devices['Desktop Safari'], viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 };
mkdirSync('out', { recursive: true }); const browser = await webkit.launch();
for (const [name, url] of [['page', site], ['region', site + 'region/']]) {
  const ctx = await browser.newContext(as), page = await ctx.newPage(), said = [];
  page.on('pageerror', (e) => said.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() !== 'log') said.push(m.type() + ' ' + m.text().slice(0, 220)); });
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(3000);
  const top = await page.evaluate(() => Math.round(document.querySelector('.mil').getBoundingClientRect().top + scrollY));
  for (const [i, [at, ms]] of [[-0.24, 1800], [-0.1, 1500], [0.02, 700], [0.02, 3500], [0.6, 900]].entries()) {
    await page.evaluate(([y, a]) => scrollTo({ top: y + a * innerHeight, behavior: 'instant' }), [top, at]); await page.waitForTimeout(ms);
    await page.screenshot({ path: `out/${kind}-${name}-${i}.jpg`, type: 'jpeg', quality: 78, animations: 'allow' });
    console.log(kind, name, at, await page.evaluate(() => { const m = document.querySelector('.mil'), c = m.querySelector('canvas'), g = c.getContext('webgl2'); return JSON.stringify({ as: m.className, canvas: [c.width, c.height], words: m.style.getPropertyValue('--say'), lost: g && g.isContextLost(), error: g && g.getError(), sideways: document.documentElement.scrollWidth - innerWidth }); }));
  }
  console.log(kind, name, 'said:', said.slice(0, 6).join(' | ') || 'nothing'); await ctx.close();
}
await browser.close();
