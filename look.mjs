import { webkit, devices } from 'playwright'; import { mkdirSync, writeFileSync } from 'node:fs';
const [kind, which] = process.argv[2].split('-'), site = 'https://deploy-preview-3--plant-it1.netlify.app/projects/' + (which === 'jambi' ? 'indonesia/jambi/' : '') + '?ntl-drawer-state=hidden';
const as = { phone: devices['iPhone 15 Pro'], side: devices['iPhone 15 Pro landscape'], pad: devices['iPad Pro 11'], mac: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 810 } } }[kind];
mkdirSync('out', { recursive: true });
const browser = await webkit.launch(), ctx = await browser.newContext({ ...as, deviceScaleFactor: 1 }), page = await ctx.newPage(), said = [], lost = [];
page.on('pageerror', (e) => said.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') said.push('console ' + m.text().slice(0, 200)); });
page.on('requestfailed', (r) => lost.push(r.url().split('/').pop() + ' ' + r.failure()?.errorText)); page.on('response', (r) => { if (r.status() > 399) lost.push(r.status() + ' ' + r.url()); });
const shot = (n) => page.screenshot({ path: `out/${n}.jpg`, type: 'jpeg', quality: 60, animations: 'allow' });
const t = Date.now(); await page.goto(site, { waitUntil: 'commit' }); await page.waitForTimeout(700); await shot('00-early'); await page.waitForTimeout(3500); await shot('01-start');
const times = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0], p = performance.getEntriesByType('paint').map((e) => e.name + ' ' + Math.round(e.startTime)); return { load: Math.round(n.loadEventEnd), paint: p }; });
const high = await page.evaluate(() => (document.documentElement.scrollHeight - innerHeight) / innerHeight), step = which === 'jambi' ? 1.25 : 1; let k = 2;
for (let y = step; y < high + step; y += step) { await page.evaluate((v) => scrollTo({ top: v * innerHeight, behavior: 'smooth' }), Math.min(y, high)); await page.waitForTimeout(1300); await shot(String(k++).padStart(2, '0') + '-' + Math.min(y, high).toFixed(1)); }
const end = await page.evaluate(() => ({ missing: [...document.images].filter((i) => i.offsetWidth && !i.naturalWidth).map((i) => i.currentSrc.split('/').pop() || i.alt), kinds: [...new Set([...document.images].map((i) => (i.currentSrc.match(/\.(\w+)\?/) || [])[1]))], wide: document.documentElement.scrollWidth - innerWidth, films: [...document.querySelectorAll('video')].map((v) => [v.dataset.film, v.readyState, v.error?.code ?? '', Math.round(v.currentTime * 10) / 10].join(':')), js: document.documentElement.className, blur: CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)') }));
const report = { what: process.argv[2], agent: await page.evaluate(() => navigator.userAgent), times, screens: Math.round(high * 10) / 10, ...end, said: [...new Set(said)], lost: [...new Set(lost)] };
writeFileSync('out/report.json', JSON.stringify(report, null, 1)); console.log(JSON.stringify(report)); await browser.close();
