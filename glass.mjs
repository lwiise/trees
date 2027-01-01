// the page with the clear glass in WebKit, the engine of Safari: does the glass draw, does the menu change at the right places, is everything free of errors?
import { webkit, devices } from 'playwright'; import { mkdirSync } from 'node:fs';
const kind = process.argv[2], site = 'https://deploy-preview-7--plant-it1.netlify.app/projects-look/glass/';
const as = kind === 'phone' ? { ...devices['iPhone 15 Pro'], deviceScaleFactor: 2 } : { ...devices['Desktop Safari'], viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 };
mkdirSync('out', { recursive: true }); const browser = await webkit.launch(), ctx = await browser.newContext(as), page = await ctx.newPage(), said = [];
page.on('pageerror', (e) => said.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() !== 'log') said.push(m.type() + ' ' + m.text().slice(0, 220)); });
await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(3000);
const at = await page.evaluate(() => ({ top: 0, name: L[0].y + H * .5, closing: L[0].y + H * .78, cards: L[0].y + H * 1.55, morocco: L[1].y + H * .1, half: L[1].y + H * .5, more: L[1].y + H * 1.5, dots: P.y - P.h * .2, one: P.y + P.h * .1, two: P.y + P.pin * P.h * .5, three: P.y + P.pin * P.h * .95, end: 1e6, back: L[1].y + H * 1.3 }));
let i = 0; for (const [n, y] of Object.entries(at)) {
  await page.evaluate((a) => scrollTo({ top: a, behavior: 'instant' }), y); await page.waitForTimeout(/one|two|three/.test(n) ? 2600 : 1100);
  await page.screenshot({ path: `out/${kind}-${String(i++).padStart(2, '0')}-${n}.jpg`, type: 'jpeg', quality: 80, animations: 'allow' });
  console.log(kind, n.padEnd(8), await page.evaluate(() => { const f = (q) => { const e = document.querySelector(q), c = getComputedStyle(e); return (e.classList.contains('night') ? 'night' : 'day') + ' ' + (c.webkitBackdropFilter || c.backdropFilter) + ' ' + c.color; }; return f('header') + ' || ' + (getComputedStyle(document.querySelector('.where')).visibility === 'visible' ? f('.where') : 'bar hidden') + (full ? ' full' : ''); }));
}
console.log(kind, 'missing', await page.evaluate(() => [...document.images].filter((e) => e.complete && !e.naturalWidth).length), 'sideways', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'plant', await page.evaluate(() => !!gTex[1]), 'dots', await page.evaluate(() => dTex.map((t) => t && t.w).join()), 'said:', said.slice(0, 6).join(' | ') || 'nothing');
// the same page with less motion
const calm = await browser.newContext({ ...as, reducedMotion: 'reduce' }), q = await calm.newPage(); await q.goto(site, { waitUntil: 'load' }); await q.waitForTimeout(1800);
for (const n of ['cards', 'morocco', 'two']) { await q.evaluate((a) => scrollTo({ top: a, behavior: 'instant' }), at[n]); await q.waitForTimeout(900); await q.screenshot({ path: `out/${kind}-calm-${n}.jpg`, type: 'jpeg', quality: 76 }); console.log(kind, 'calm', n, await q.evaluate(() => document.querySelector('header').className || 'day')); }
await browser.close();
