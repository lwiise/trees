import { webkit } from 'playwright'; import { mkdirSync, writeFileSync } from 'node:fs';
const [w, h, off = ''] = process.argv.slice(2), site = 'https://deploy-preview-3--plant-it1.netlify.app/projects/?ntl-drawer-state=hidden'; mkdirSync('out', { recursive: true });
const browser = await webkit.launch(), ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 }), page = await ctx.newPage();
await page.addInitScript((off) => {
  window.__t = []; window.__f = []; const say = (m) => __t.push(Math.round(performance.now()) + ' ' + m); let last = performance.now();
  const f = () => { const n = performance.now(); if (n - last > 120) __f.push(Math.round(last) + ':' + Math.round(n - last)); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
  new MutationObserver((L) => { for (const m of L) if (m.type === 'attributes' && m.target.matches?.('.view,.view-land')) say(m.target.className); }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('load', (e) => { if (e.target.tagName === 'IMG') say('loaded ' + e.target.currentSrc.split('/').pop().split('?')[0]); }, true);
  if (off) document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = off; document.head.append(s); });
}, off);
const t = Date.now(); await page.goto(site, { waitUntil: 'commit' }); const shots = [];
while (Date.now() - t < 9000) { const a = Date.now() - t; await page.screenshot({ path: `out/${String(a).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 45, animations: 'allow' }); shots.push(a + '+' + (Date.now() - t - a)); await page.waitForTimeout(350); }
console.log('shots (start+took)', shots.join(' ')); console.log('events', (await page.evaluate(() => __t)).join('\n  ')); console.log('pauses over 120 ms (start:length)', (await page.evaluate(() => __f)).join(' ')); await browser.close();
