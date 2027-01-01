// the glass boxes of the region cards in WebKit, the engine of Safari: one line of name, one line of text, nothing cut, the glass inside the photo
import { webkit, devices } from 'playwright'; import { mkdirSync } from 'node:fs';
const kind = process.argv[2], site = 'https://deploy-preview-7--plant-it1.netlify.app/projects-look/plant/?plain';
const phone = { ...devices['iPhone 15 Pro'], deviceScaleFactor: 2 }, mac = { ...devices['Desktop Safari'], deviceScaleFactor: 1 };
const sizes = kind === 'phone' ? [[393, 659, phone], [320, 568, phone], [844, 390, phone], [430, 739, phone]] : [[1440, 810, mac], [1280, 720, mac], [1024, 768, mac], [1920, 1000, mac]];
mkdirSync('out', { recursive: true }); const browser = await webkit.launch();
for (const [width, height, as] of sizes) {
  const ctx = await browser.newContext({ ...as, viewport: { width, height }, screen: { width, height } }), page = await ctx.newPage(), said = [];
  page.on('pageerror', (e) => said.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') said.push(m.text().slice(0, 200)); });
  await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(3600);
  const edge = [];
  for (const i of [0, 1]) {
    await page.evaluate((i) => scrollTo({ top: L[i].y + H * (i ? 1.02 : 1.3), behavior: 'instant' }), i); await page.waitForTimeout(1500); await page.screenshot({ path: `out/${kind}-${width}-${i}.jpg`, type: 'jpeg', quality: 78, animations: 'allow' });
    edge.push(await page.evaluate((i) => { const m = L[i], r = m.win.getBoundingClientRect(), n = getComputedStyle(m.win).clipPath.match(/-?[\d.]+(?=px)/g).map(Number), g = m.l.querySelector('.first-card').getBoundingClientRect(), [t, ri, b, l] = n.length > 4 ? n : [n[0], n[1] ?? n[0], n[2] ?? n[0], n[3] ?? n[1] ?? n[0]]; return [g.left - r.left - l, r.right - ri - g.right, r.bottom - b - g.bottom].map((x) => +x.toFixed(1)); }, i));
  }
  console.log(kind, `${width}x${height}`, 'glass to photo', JSON.stringify(edge), await page.evaluate(() => {
    const box = (n) => { const r = document.createRange(); r.selectNodeContents(n); return r; }, lines = (n) => new Set([...box(n).getClientRects()].map((x) => Math.round(x.top))).size;
    const s = [...document.querySelectorAll('.say')].map((e) => { const a = e.querySelector('strong'), b = e.querySelector('strong+span'), q = getComputedStyle(e); return { two: lines(a.firstChild) > 1 || lines(b) > 1, cut: b.scrollWidth - b.clientWidth, free: e.getBoundingClientRect().right - parseFloat(q.paddingRight) - box(b).getBoundingClientRect().right, h: e.offsetHeight, f: parseFloat(getComputedStyle(b).fontSize) }; });
    return JSON.stringify({ boxes: s.length, twoLines: s.filter((x) => x.two).length, cut: s.filter((x) => x.cut > 0).length, leastFree: +Math.min(...s.map((x) => x.free)).toFixed(1), heights: [...new Set(s.map((x) => x.h))], text: [...new Set(s.map((x) => +x.f.toFixed(1)))], font: document.fonts.check('500 16px Manrope'), missing: [...document.images].filter((i) => !i.naturalWidth).length, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth });
  }), '| said:', [...new Set(said)].join(' | ') || 'nothing'); await ctx.close();
}
await browser.close();
