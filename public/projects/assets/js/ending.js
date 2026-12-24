/* Then Plant It, the last part of the projects page: the goal and the founding hadith. No libraries.
   Both scenes stand still on the screen while the page scrolls under them, and only paint what belongs to that place.
   All times are counted in screens: 0 is the moment a scene has reached the top of the window. */
(() => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); calm.addEventListener('change', () => location.reload());
  if (calm.matches) return;
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const mix = (a, b, t) => a + (b - a) * t, part = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a))), ease = (a, b, v) => { v = part(a, b, v); return v * v * (3 - 2 * v); };
  const tall = matchMedia('(max-aspect-ratio:1/1)'), scenes = [], tint = $('meta[name=theme-color]'), tone = (c) => { if (document.documentElement.classList.contains('is-below') && tint.content !== c) tint.content = c; };

  /* ---------- one loop for both: a scene follows the page softly, and rests when it has caught up ---------- */
  let raf = 0, last = 0;
  const scene = (el, screens, fit, paint) => { const s = { el, stage: el.firstElementChild, screens, fit, paint, near: false, at: null, W: 0, H: 0, S: 0 }; scenes.push(s); watch.observe(el); return s; };
  const place = (s) => -s.el.getBoundingClientRect().top / s.S;
  const size = (s) => { const W = s.stage.clientWidth, H = s.stage.clientHeight; if (W === s.W && H === s.H) return; s.W = W; s.H = H; s.S = (s.el.offsetHeight - H) / s.screens; s.fit(s); s.at = null; };
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; let more = false;
    for (const s of scenes) if (s.near) { const to = place(s), d = s.at === null ? 0 : (s.at - to) * Math.exp(-11 * dt), rest = Math.abs(d) < 0.0006, at = rest ? to : to + d; if (at !== s.at) { s.at = at; s.paint(s, at); } if (!rest) more = true; }
    raf = more ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const watch = new IntersectionObserver((list) => { for (const e of list) for (const s of scenes) if (s.el === e.target) { s.near = e.isIntersecting; if (s.near) { size(s); s.at = null; s.open?.(); } } wake(); }, { rootMargin: '150% 0px' });
  const again = () => { for (const s of scenes) if (s.near) { s.W = 0; size(s); } wake(); };
  addEventListener('scroll', wake, { passive: true });
  /* a phone that is turned stays at the same moment of the same scene. (Its address bar changes only the height, and moves nothing) */
  addEventListener('resize', () => { const on = scenes.find((s) => s.near && s.at !== null && s.at >= 0 && s.at <= s.screens && s.stage.clientWidth !== s.W), at = on?.at;
    for (const s of scenes) if (s.near) size(s); if (on) scrollTo({ top: scrollY + on.el.getBoundingClientRect().top + at * on.S, behavior: 'instant' }); wake(); });
  document.fonts.ready.then(again);

  /* the last two pictures come early, right after those of the goal, and each one shows when all of it is there */
  const early = () => {
    for (const img of $$('.saying-hands, .leave-photo img')) if (img.loading !== 'eager') {
      img.loading = 'eager'; /* one that does not arrive is asked for again: src/projects/again.js */
      const here = () => img.decode().catch(() => {}).then(() => { img.classList.add('is-here'); again(); });
      if (img.complete && img.naturalWidth) here(); else img.addEventListener('load', here, { once: true });
    }
  };

  /* ---------- the goal. The camera stands over one seedling and rises: more and more of them, until they fill the number ---------- */
  const million = $('[data-million]');
  if (million) {
    const stage = million.firstElementChild, canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), mask = document.createElement('canvas'), cut = mask.getContext('2d');
    const lines = $$('.million-one > span > span', stage), one = $('.million-one', stage), late = [$('h2', stage), $('.million-unit', stage)], digits = $$('.million-digits span', stage), assets = new URL('../ending/', document.currentScript.src), mark = `?v=${document.documentElement.dataset.v}`;
    canvas.className = 'million-field'; canvas.setAttribute('aria-hidden', 'true'); stage.prepend(canvas); stage.classList.add('is-drawn');
    /* where the one seedling stands in the photo, how wide its leaves are, and which part of the photo the finer print shows (all in parts of the photo's width and height) */
    const seed = { x: 0.6195, y: 0.5869 }, leaves = 0.0935, prints = { wide: [0.6174, 0.5837, 0.3825, 0.3825], tall: [0.6174, 0.5837, 0.19125, 0.4781] };
    let levels = [], fine = null, asked = '', sharp = false, glyphs = [], g = {}, dpr = 1;
    /* the photo in three sizes, so that it stays calm when it gets small */
    const shrink = (img, w) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 2 / 3); const p = c.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(img, 0, 0, c.width, c.height); return c; };
    const fetchPhotos = async () => {
      const form = tall.matches ? 'tall' : 'wide'; if (asked === form) return; asked = form;
      const open = async (src) => { const img = new Image(); img.src = src; await img.decode(); return img; };
      /* a file that does not arrive is asked for again, and the others do not wait for it */
      const load = async (name, small = form === 'tall') => { const kind = name === 'one' && $$('img').some((i) => /\.avif/.test(i.currentSrc) && i.naturalWidth), src = (n) => new URL(`${name}${small ? '-phone' : ''}.${kind && n < 2 ? 'avif' : 'webp'}${mark}${n ? `&again=${n}` : ''}`, assets).href; for (let n = 0; ; n++) try { return await open(src(n)); } catch (e) { if (n === 6 || asked !== form) throw e; await new Promise((r) => setTimeout(r, 700 * (n + 1))); } };
      const lay = (all) => { const a = shrink(all, all.naturalWidth), b = shrink(a, a.width / 2); levels = [a, b, shrink(b, b.width / 2)]; again(); };
      /* the scene is never empty: tiny blurred copies come with the page itself (written by soft.py) */
      const [ground, wide, high] = million.dataset.soft.split(' ').map((data) => open(`data:image/webp;base64,${data}`)), print = (img) => { if (asked === form) { fine = { img, at: prints[form] }; again(); } };
      try { if (!levels.length) { const all = await ground; levels = [all]; } print(await (form === 'tall' ? high : wide)); } catch { /* then the photos themselves */ }
      /* the one seedling is seen first. The small photo (ending.css uses it as well) comes with it, and then the large photo */
      const all = await Promise.allSettled([load('one').then(print), load('nursery', true).then((img) => { if (!sharp) lay(img); })]);
      if (form === 'wide' && !sharp) all.push(...await Promise.allSettled([load('nursery').then((img) => { sharp = true; lay(img); })]));
      if (all.some((r) => r.status === 'rejected') && asked === form) asked = ''; early();
    };
    const fit = (s) => {
      const box = stage.getBoundingClientRect(), fs = parseFloat(getComputedStyle(digits[0]).fontSize), phone = tall.matches;
      dpr = Math.min(2, devicePixelRatio || 1); for (const c of [canvas, mask]) { c.width = Math.round(s.W * dpr); c.height = Math.round(s.H * dpr); }
      glyphs = digits.flatMap((span) => { const foot = document.createElement('i'); foot.style.cssText = 'display:inline-block;width:0;height:0'; span.append(foot); const y = foot.getBoundingClientRect().bottom - box.top; foot.remove(); const r = document.createRange(), walk = document.createTreeWalker(span, NodeFilter.SHOW_TEXT), all = []; for (let text; (text = walk.nextNode());) [...text.data].forEach((ch, i) => { r.setStart(text, i); r.setEnd(text, i + 1); all.push({ ch, x: r.getBoundingClientRect().left - box.left, y }); }); return all; });
      /* the middle of the upright of the 1 */
      const slip = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); slip.canvas.width = slip.canvas.height = 200; slip.font = '800 160px Manrope'; slip.fillText('1', 20, 180); const row = slip.getImageData(0, 120, 200, 1).data; let a = 200, b = 0; for (let x = 0; x < 200; x++) if (row[x * 4 + 3] > 128) { a = Math.min(a, x); b = Math.max(b, x); }
      const home = { x: glyphs[0].x + ((a + b) / 2 - 20) / 160 * fs, y: glyphs[0].y - 0.36 * fs }, eye = phone ? { x: 0.5 * s.W, y: 0.62 * s.S } : { x: 0.7 * s.W, y: 0.53 * s.S };
      const span = phone ? Math.min(0.76 * s.W, 0.42 * s.S) : 0.64 * s.S, wide = fs * (phone ? 1.22 : 1), far = span / leaves / wide;
      g = { fs, home, span, wide, far, still: { x: (home.x * far - eye.x) / (far - 1), y: (home.y * far - eye.y) / (far - 1) }, box: [Math.min(...glyphs.map((q) => q.x)), glyphs[0].y - fs, Math.max(...glyphs.map((q) => q.x)) + fs, glyphs.at(-1).y + 0.3 * fs] };
    };
    const field = (s, z, whole) => {
      const w = g.wide * z, h = w * 2 / 3, to = (v, k) => g.still[k] + (v - g.still[k]) * z, x0 = to(g.home.x, 'x') - seed.x * w, y0 = to(g.home.y, 'y') - seed.y * h;
      const [l, t, r, b] = whole ? [0, 0, s.W, s.H] : [Math.max(0, to(g.box[0], 'x')), Math.max(0, to(g.box[1], 'y')), Math.min(s.W, to(g.box[2], 'x')), Math.min(s.H, to(g.box[3], 'y'))];
      const print = levels.findLast((c) => c.width >= w * dpr * 0.8) || levels[0];
      if (!print) { pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.fillStyle = '#46591d'; pen.fillRect(l, t, r - l, b - t); return; }
      /* the photo goes on in all directions: its left edge fits its right edge, its top fits its bottom */
      for (let j = Math.floor((t - y0) / h); y0 + j * h < b; j++) for (let i = Math.floor((l - x0) / w); x0 + i * w < r; i++) { pen.setTransform(dpr, 0, 0, dpr, (x0 + i * w) * dpr, (y0 + j * h) * dpr); pen.drawImage(print, 0, 0, w + 0.6, h + 0.6); }
      const need = ease(0.85, 1.25, w * dpr / levels[0].width);
      if (fine && need > 0) { const [cx, cy, cw, ch] = fine.at; pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.globalAlpha = need; pen.drawImage(fine.img, x0 + (cx - cw / 2) * w, y0 + (cy - ch / 2) * h, cw * w, ch * h); pen.globalAlpha = 1; }
    };
    const paint = (s, t) => {
      const z = g.far ** (1 - ease(0.22, 1.95, t)) * (1 + 0.14 * ease(0, 1, -t)), around = ease(Math.log(2), Math.log(4.6), Math.log(z)), W = canvas.width, H = canvas.height;
      pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalCompositeOperation = 'source-over'; pen.clearRect(0, 0, W, H);
      field(s, z, around > 0); pen.setTransform(1, 0, 0, 1, 0, 0);
      /* at first only the one seedling stands in the light */
      const shade = 1 - ease(0.3, 1.05, t);
      if (shade > 0) { const x = (g.still.x + (g.home.x - g.still.x) * z) * dpr, y = (g.still.y + (g.home.y - g.still.y) * z) * dpr, r = g.span * z / g.far * dpr, k = pen.createRadialGradient(x, y, r * 0.42, x, y, r * 1.15); k.addColorStop(0, 'rgba(4,24,12,0)'); k.addColorStop(0.45, 'rgba(4,24,12,.3)'); k.addColorStop(1, 'rgba(4,24,12,.66)'); pen.globalAlpha = shade; pen.fillStyle = k; pen.fillRect(0, 0, W, H); pen.globalAlpha = 1; }
      /* seen from high up the dark ground between the leaves turns green */
      const green = 1 - ease(Math.log(1.3), Math.log(7), Math.log(z)); if (green > 0) { pen.globalCompositeOperation = 'lighten'; pen.globalAlpha = green; pen.fillStyle = '#14663d'; pen.fillRect(0, 0, W, H); pen.globalAlpha = 1; pen.globalCompositeOperation = 'source-over'; }
      /* then the field goes, and only what lies inside the number stays */
      if (around < 1) {
        cut.setTransform(1, 0, 0, 1, 0, 0); cut.globalCompositeOperation = 'source-over'; cut.clearRect(0, 0, W, H); cut.font = `800 ${g.fs}px Manrope`; cut.fillStyle = '#000';
        for (const q of glyphs) { cut.setTransform(z * dpr, 0, 0, z * dpr, (g.still.x + (q.x - g.still.x) * z) * dpr, (g.still.y + (q.y - g.still.y) * z) * dpr); cut.fillText(q.ch, 0, 0); }
        cut.setTransform(1, 0, 0, 1, 0, 0);
        if (around > 0) { cut.globalCompositeOperation = 'source-in'; cut.drawImage(canvas, 0, 0); pen.globalCompositeOperation = 'destination-in'; pen.globalAlpha = around; pen.fillRect(0, 0, W, H); pen.globalAlpha = 1; pen.globalCompositeOperation = 'source-over'; pen.drawImage(mask, 0, 0); }
        else { pen.globalCompositeOperation = 'destination-in'; pen.drawImage(mask, 0, 0); }
      }
      /* it comes over the last land with a soft edge */
      const melt = 0.32 * s.S * dpr * ease(0, 0.42, -t);
      if (melt > 1) { const k = pen.createLinearGradient(0, 0, 0, melt); for (let i = 0; i <= 6; i++) k.addColorStop(i / 6, `rgba(0,0,0,${1 - ease(0, 1, i / 6)})`); pen.globalCompositeOperation = 'destination-out'; pen.fillStyle = k; pen.fillRect(0, 0, W, melt); }
      /* the strip behind an iPhone's clock takes this colour */
      stage.style.backgroundColor = around === 1 && t > -0.01 ? '#26330f' : ''; if (t > -0.01 && t < 2.5) tone(around === 1 ? '#26330f' : '#53a2ef');
      const gone = ease(0.42, 0.8, t); one.style.opacity = 1 - gone; one.style.visibility = gone === 1 ? 'hidden' : '';
      lines.forEach((el, i) => { el.style.transform = `translateY(${((1 - ease(-0.46 + 0.1 * i, 0.02 + 0.1 * i, t)) * 120).toFixed(2)}%)`; });
      late.forEach((el, i) => { const u = ease(1.78 + 0.07 * i, 2.08 + 0.07 * i, t); el.style.opacity = u; el.style.transform = `translateY(${((1 - u) * 26).toFixed(1)}px)`; });
    };
    scene(million, 2.5, fit, paint).open = fetchPhotos; tall.addEventListener('change', fetchPhotos);
    /* they come as soon as the opening has what it needs, long before anybody is here */
    if (document.readyState === 'complete') fetchPhotos(); else addEventListener('load', fetchPhotos, { once: true });
  }

  /* ---------- the founding hadith. It is read first. Then two of its words become the name, and the hands offer the tree ---------- */
  const saying = $('[data-saying]');
  if (saying) {
    const text = $('.saying-text', saying), fill = $('.saying-fill', saying), logo = $('.saying-logo', saying), hands = $('.saying-hands', saying), go = $('.saying-go', saying), icon = $('.saying-icon', saying), tm = $('.saying-tm', saying), sky = $('.rest-sky'), dawn = $('.rest-dawn'), WIDE = 686.62, BASE = 126.48;
    const words = ['then', 'plant'].map((n) => ({ el: $(`[data-word="${n}"]`, saying), svg: $(`.saying-${n}`, saying) })); let peek = 0, high = 0;
    const fit = (s) => {
      const b = logo.getBoundingClientRect(), k = b.width / WIDE;
      for (const w of words) { const art = w.svg.getBBox(), t = w.el.getBoundingClientRect(); w.s = t.width / (art.width * k); w.svg.style.setProperty('--ox', `${art.x * k}px`); w.svg.style.setProperty('--oy', `${BASE * k}px`); w.dx = t.left - (b.left + art.x * k); w.dy = t.top + t.height * (1.066 / 1.366) - (b.top + BASE * k); } // Manrope: ascent 1.066, descent 0.3
      /* while the hadith is read the leaves stay clear of it */
      high = hands.offsetHeight; const free = s.S - (text.getBoundingClientRect().bottom - s.stage.getBoundingClientRect().top) - 10; peek = tall.matches ? Math.max(0, Math.min(0.5 * high, free)) : 0.6 * high;
    };
    const paint = (s, t) => {
      const day = ease(-0.95, -0.15, t); dawn.style.opacity = day; sky.style.backgroundColor = `rgb(${[[83, 140], [162, 198], [239, 250]].map(([a, b]) => Math.round(mix(a, b, day)))})`; if (t > -1) tone(t < 3.3 ? sky.style.backgroundColor : '#f2efe8'); // the strip behind an iPhone's clock takes this colour
      s.stage.style.setProperty('--end', ease(2.36, 2.7, t).toFixed(3)); fill.style.setProperty('--p', part(-0.3, 1.02, t).toFixed(4));
      const gone = ease(1.2, 1.46, t), fly = ease(1.28, 1.98, t), grow = ease(1.84, 2.14, t), ask = ease(1.98, 2.22, t);
      text.style.opacity = 1 - gone; text.style.visibility = gone === 1 ? 'hidden' : '';
      for (const w of words) { w.svg.style.opacity = part(1.1, 1.2, t); w.el.style.visibility = t > 1.17 ? 'hidden' : ''; w.svg.style.transform = fly === 1 ? 'none' : `translate(${((1 - fly) * w.dx).toFixed(2)}px,${((1 - fly) * w.dy).toFixed(2)}px) scale(${mix(w.s, 1, fly).toFixed(4)})`; }
      icon.style.opacity = grow > 0 ? 1 : 0; icon.style.transform = `scale(${grow.toFixed(4)})`; tm.style.opacity = grow;
      hands.style.transform = `translate3d(0,${(high - mix(peek * ease(-0.35, 0.75, t), high, ease(1.22, 2.06, t))).toFixed(1)}px,0)`;
      go.style.opacity = ask; go.style.visibility = ask > 0 ? 'visible' : ''; go.style.translate = `0 ${((1 - ask) * 22).toFixed(1)}px`;
    };
    scene(saying, 2.7, fit, paint).open = early;
  }
})();
