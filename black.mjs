import { webkit, devices } from 'playwright'; import { mkdirSync } from 'node:fs';
const [kind, site, tag, late = '0'] = process.argv.slice(2); mkdirSync('out', { recursive: true });
const as = { phone: devices['iPhone 15 Pro'], side: devices['iPhone 15 Pro landscape'], mac: { viewport: { width: 1440, height: 810 } } }[kind], browser = await webkit.launch();
for (let round = 0; round < 2; round++) {
  const ctx = await browser.newContext({ ...as, deviceScaleFactor: 1 }), page = await ctx.newPage(); const said = []; page.on('console', (m) => said.push(m.text().slice(0, 160))); page.on('pageerror', (e) => said.push('ERR ' + e.message));
  await page.addInitScript(() => { window.__p = []; const put = WebGL2RenderingContext.prototype.texImage2D; const sheet = document.createElement('canvas'); sheet.width = sheet.height = 4; let pen;
    const see = (s) => { try { pen ??= sheet.getContext('2d', { willReadFrequently: true }); pen.drawImage(s, 0, 0, 4, 4); const d = pen.getImageData(0, 0, 4, 4).data; let n = 0; for (let i = 0; i < 64; i += 4) n += d[i] + d[i + 1] + d[i + 2]; return Math.round(n / 48); } catch (e) { return e.name; } };
    for (const name of ['texImage2D', 'texSubImage2D']) { const old = WebGL2RenderingContext.prototype[name]; WebGL2RenderingContext.prototype[name] = function (...a) { const s = a.at(-1); old.apply(this, a); const e = this.getError(); if (s instanceof HTMLVideoElement) { const v = see(s); if (v < 20 || typeof v === 'string' || e) __p.push(`${Math.round(performance.now())} film t=${s.currentTime.toFixed(2)} ready=${s.readyState} light=${v} gl=${e}`); } else if (e) __p.push('gl error ' + e + ' ' + (s?.tagName || typeof s)); }; }
    addEventListener('webglcontextlost', () => __p.push('context lost ' + Math.round(performance.now())), true); });
  if (+late) await page.route(/flight.*\.mp4/, async (r) => { await new Promise((ok) => setTimeout(ok, +late)); await r.continue().catch(() => {}); });
  await page.goto(site, { waitUntil: 'commit' }); await page.waitForTimeout(1500);
  for (let k = 0; k < 12; k++) { if (k % 3 === 0) await page.evaluate((v) => scrollTo({ top: v * innerHeight, behavior: 'smooth' }), .6 + k * .28); await page.waitForTimeout(160);
    const i = await page.evaluate(() => { const v = document.querySelector('.land-film video'), g = document.querySelector('.land-film canvas, .land canvas'); return `y${(scrollY / innerHeight).toFixed(2)} film ${v.currentTime.toFixed(2)} ready${v.readyState} ${v.paused ? 'paused' : 'runs'} ${v.className} canvas ${g?.className} ${g?.width}x${g?.height}`; });
    await page.screenshot({ path: `out/${tag}-r${round}-${String(k).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 50, animations: 'allow' }); console.log(tag, round, k, i); }
  console.log(tag, 'uploads that were dark or failed:', (await page.evaluate(() => __p)).slice(0, 14).join(' | ') || 'none', '| said', [...new Set(said)].slice(0, 5).join(' | ')); await ctx.close();
}
await browser.close();
