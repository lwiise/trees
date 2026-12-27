/* Then Plant It, the page of one region. 
   The scenes stand still on the screen while the page scrolls under them, and only paint what belongs to that place.
   All times are counted in screens: 0 is the moment a scene has reached the top of the window.
   When less motion is wanted no scene runs and no film plays: then only the photo viewer, the map picture and the form work. */
(() => {
  'use strict';
  const root = document.documentElement, $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); calm.addEventListener('change', () => location.reload());
  const still = calm.matches, tall = matchMedia('(max-aspect-ratio:1/1)'), own = document.body.dataset.media, mark = `?v=${root.dataset.v}`, { say, cart } = window.tpi;
  const mix = (a, b, t) => a + (b - a) * t, part = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a))), ease = (a, b, v) => { v = part(a, b, v); return v * v * (3 - 2 * v); };
  const px = (n) => `${n.toFixed(1)}px`, scenes = [];

  /* ---------- films. Each one is fetched when its scene comes near, and runs only while it is seen ---------- */
  let held = false; const seen = new Set(), saving = navigator.connection?.saveData;
  /* the finer kind of film (AV1) is taken where the graphics chip can play it */
  let fine = false, known = false; const ways = navigator.mediaCapabilities?.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="av01.0.08M.10"', width: 1920, height: 1080, bitrate: 5e6, framerate: 30 } }).then((w) => { if (!known) fine = w.supported && w.powerEfficient; }, () => {});
  const knows = Promise.race([ways, new Promise((ok) => setTimeout(ok, 500))]).then(() => { known = true; }), file = (v) => `${own}${v.dataset.film}${tall.matches && !('one' in v.dataset) ? '-tall' : ''}${fine && 'fine' in v.dataset ? '-av1' : ''}.mp4${mark}`;
  const play = (v) => { if (held || still || saving) return; if (!known) { knows.then(() => { if (seen.has(v)) play(v); }); return; } const src = file(v); if (v.dataset.src !== src) { v.classList.remove('is-here'); v.dataset.src = src; v.src = src; } if (!v.ended) v.play().catch((e) => { if (e.name !== 'NotAllowedError') return; halt(true); v.dispatchEvent(new Event('refused')); }); };
  /* a film that breaks off is asked for again: from the second time in the kind that plays everywhere */
  const broke = (v) => { if (!v.hasAttribute('src')) return; const n = v.lost = (v.lost || 0) + 1; v.classList.remove('is-here'); if (n > 6) return; if (n > 1) delete v.dataset.fine; setTimeout(() => { v.dataset.src = ''; if (seen.has(v)) play(v); else v.removeAttribute('src'); }, Math.min(12000, 500 * 2 ** (n - 1))); };
  const film = (v, on) => { if (!v || on === seen.has(v)) return; if (on) { seen.add(v); play(v); } else { seen.delete(v); v.pause(); } };
  /* films that come later are fetched one at a time, and only when the photos around the reader are there */
  const line = []; let busy = false;
  const fetchFilm = (v) => { if (still || saving || v.src || line.includes(v)) return; line.push(v); knows.then(nextFilm); };
  const waiting = () => [...document.images].some((i) => { if (i.complete || i.loading === 'lazy') return false; const r = i.getBoundingClientRect(); return r.width && r.bottom > -innerHeight && r.top < 2.5 * innerHeight; });
  const nextFilm = async () => {
    if (busy) return; busy = true;
    while (line.length) {
      for (let n = 0; n < 20 && waiting(); n++) await new Promise((ok) => setTimeout(ok, 200));
      const v = line.shift(); if (!v || v.src) continue; // while waiting, a film that was passed may have left the line
      v.dataset.src = file(v); v.preload = 'auto'; v.src = v.dataset.src;
      await new Promise((ok) => { for (const e of ['canplaythrough', 'error', 'emptied']) v.addEventListener(e, ok, { once: true }); setTimeout(ok, 6000); });
    }
    busy = false;
  };
  for (const v of $$('video[data-film]')) { v.addEventListener('playing', () => { v.lost = 0; v.classList.add('is-here'); }); v.addEventListener('error', () => broke(v)); }
  const holds = $$('[data-hold]');
  /* an iPhone that saves its battery plays no film by itself: then the button shows "play", and one press is enough */
  const halt = (on) => { held = on; root.classList.toggle('is-held', held); for (const x of holds) x.setAttribute('aria-label', say(held ? 'play' : 'pause')); };
  for (const b of holds) { b.hidden = still || Boolean(saving); b.addEventListener('click', () => { halt(!held); for (const v of seen) if (held) v.pause(); else play(v); }); }
  document.addEventListener('visibilitychange', () => { for (const v of seen) if (document.hidden) v.pause(); else play(v); });
  tall.addEventListener('change', () => { for (const v of seen) play(v); });

  /* ---------- one loop: a scene follows the page softly, and rests when it has caught up ---------- */
  let raf = 0, last = 0;
  const place = (s) => -s.el.getBoundingClientRect().top / s.S;
  const size = (s) => { const W = s.stage.clientWidth, H = s.stage.clientHeight; if (W === s.W && H === s.H) return; s.W = W; s.H = H; /* the last screen of a scene belongs to the next part, which comes over it */ s.S = (s.el.offsetHeight - H + (parseFloat(getComputedStyle(s.el).marginBottom) || 0)) / s.screens; s.fit(s); s.at = null; };
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; let more = false;
    for (const s of scenes) if (s.near) { const to = place(s), d = s.at === null ? 0 : (s.at - to) * Math.exp(-(window.tpi.glide ? 28 : 11) * dt), rest = Math.abs(d) < 0.0006, at = rest ? to : to + d; if (at !== s.at) { s.at = at; s.paint(s, at); } if (!rest) more = true; }
    raf = more ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const watch = new IntersectionObserver((list) => { for (const e of list) for (const s of scenes) if (s.el === e.target) { s.near = e.isIntersecting; if (s.near) { size(s); s.at = null; s.open?.(); } else s.close?.(); } wake(); }, { rootMargin: '120% 0px' });
  const scene = (el, screens, fit, paint, more = {}) => { const s = { el, stage: el.firstElementChild, screens, fit, paint, near: false, at: null, W: 0, H: 0, S: 0, ...more }; scenes.push(s); watch.observe(el); return s; };
  const goTo = (s, at) => { if (!s.S) size(s); const top = scrollY + s.el.getBoundingClientRect().top + at * s.S; if (window.tpi.glide) window.tpi.glide.scrollTo(top, { duration: 1.1 }); else scrollTo({ top, behavior: still ? 'auto' : 'smooth' }); };
  addEventListener('scroll', wake, { passive: true });
  /* a phone that is turned stays at the same moment of the same scene. (Its address bar changes only the height, and moves nothing) */
  addEventListener('resize', () => { const on = scenes.find((s) => s.near && s.at !== null && s.at >= 0 && s.at <= s.screens && s.stage.clientWidth !== s.W), at = on?.at;
    for (const s of scenes) if (s.near) size(s); if (on) scrollTo({ top: scrollY + on.el.getBoundingClientRect().top + at * on.S, behavior: 'instant' }); wake(); });
  document.fonts.ready.then(() => { for (const s of scenes) if (s.near) { s.W = 0; size(s); } wake(); });
  /* films that simply stand in the page: they run while they are seen */
  /* the reader has passed a film before it was there: it gives the line back to the photos, and is asked for again when the reader returns */
  const drop = (v) => { const at = line.indexOf(v); if (at >= 0) line.splice(at, 1); if (v.hasAttribute('src') && v.readyState < 4 && !seen.has(v)) { v.removeAttribute('src'); v.dataset.src = ''; v.classList.remove('is-here'); v.load(); } };
  const coming = new IntersectionObserver((all) => { for (const e of all) { const v = $('video', e.target); if (e.isIntersecting) fetchFilm(v); else if (v) drop(v); } }, { rootMargin: '80% 0px' });
  const inside = new Set(), run = (el) => film($('video', el), inside.has(el) && !el.closest('[data-stay]')?.classList.contains('is-half')); /* only while more than half of it is free: two films at once make the page jerky */
  const running = new IntersectionObserver((all) => { for (const e of all) { if (e.isIntersecting) inside.add(e.target); else inside.delete(e.target); run(e.target); } }, { threshold: 0.2 });
  for (const el of $$('[data-near], .start-film')) { if (!el.matches('.start-film')) coming.observe(el); running.observe(el); el.closest('[data-stay]')?.addEventListener('under', () => run(el)); }

  /* ---------- the snapshot on a phone: its title stands still, and fades while the first card comes over it ---------- */
  const snap = $('.snap');
  if (snap && !still) {
    const title = $('.snap-title', snap), a = $('h2', title), b = $('p', title), first = $('.fact', snap); let was = 1, asked = false;
    const fade = () => { asked = false; const r = snap.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const y = a.getBoundingClientRect().top, o = tall.matches ? part(0, 1, (first.getBoundingClientRect().top - y) / (b.getBoundingClientRect().bottom - y)) : 1; if (o !== was) { was = o; title.style.opacity = o; } };
    const ask = () => { if (!asked) { asked = true; requestAnimationFrame(fade); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();
  }

  /* ---------- the map up close: country, region, planting area ---------- */
  const where = $('[data-where]');
  if (where) {
    const svg = $('.where-map .map', where), views = JSON.parse($('.where-map', where).dataset.views), close = $('.where-map', where).dataset.tall, areas = $$('.map-area', svg), names = $$('.map-area:not(.is-name) text', svg), spots = $$('.map-area:not(.is-name)', svg), called = $$('.is-name', svg), words = $$('.where-step', where), dots = $$('.where-dots button', where);
    if (tall.matches && close) views[0] = JSON.parse(close); /* on a phone the whole country would be a thin strip: the islands around the region are enough */
    /* the place the map is looking at, written out: it counts along while the map comes closer */
    const at = $('.where-at span', where), places = JSON.parse(at.dataset.at), tell = ([lon, lat]) => { at.textContent = `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`; }; let spot = places.at(-1);
    let box = views.at(-1), now = -1, loop = 0;
    const show = (v) => { box = v; svg.setAttribute('viewBox', v.map((n) => n.toFixed(2)).join(' ')); const unit = Math.max(v[2] / svg.clientWidth, v[3] / svg.clientHeight); for (const a of areas) a.setAttribute('transform', a.getAttribute('transform').replace(/scale\([^)]*\)/, `scale(${unit.toFixed(4)})`)); };
    if (!still) {
      const go = (i) => {
        if (i === now) return; const jump = now < 0; now = i; words.forEach((w, k) => w.classList.toggle('is-on', k === i)); dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
        svg.classList.toggle('is-near', i > 0); for (const a of spots) a.style.opacity = i ? 1 : 0; for (const a of called) a.style.opacity = i ? 0 : 1; for (const n of names) n.style.opacity = i === 2 ? 1 : 0;
        cancelAnimationFrame(loop); const from = box, to = views[i], left = spot, begin = performance.now(); if (jump) { show(to); spot = places[i]; tell(spot); return; }
        const step = (t) => { const p = part(0, 1100, t - begin), k = p * p * p * (p * (p * 6 - 15) + 10), w = from[2] * (to[2] / from[2]) ** k, q = Math.abs(to[2] - from[2]) < 0.01 ? k : (w - from[2]) / (to[2] - from[2]); show(from.map((a, n) => mix(a, to[n], q))); spot = left.map((a, n) => mix(a, places[i][n], q)); tell(spot); if (p < 1) loop = requestAnimationFrame(step); };
        loop = requestAnimationFrame(step);
      };
      for (const a of areas) a.style.transition = 'opacity .5s'; for (const n of names) n.style.transition = 'opacity .4s';
      const s = scene(where, 1.1, () => show(box), (_, t) => go(t < 0.3 ? 0 : t < 0.72 ? 1 : 2));
      dots.forEach((d, i) => d.addEventListener('click', () => goTo(s, [0, 0.5, 1][i])));
      go(0);
    } else { new ResizeObserver(() => show(box)).observe(svg); }
  }

  /* ---------- how we work: the name rolls to the middle, the next film rises over the last one ---------- */
  const how = $('[data-how]');
  if (how && !still) {
    const films = $$('.how-film', how), cuts = films.map((f) => $('.how-cut', f)), views = cuts.map((c) => $$('img,video', c)), texts = films.map((f) => $('.how-text', f)), names = $$('.how-names button', how), list = $('.how-names', how), last = films.length - 1;
    /* screens: the first film stands still, then each next one rises over it, one after the other */
    const HOLD = 0.3, RISE = 0.9, STEP = 0.95, start = (i) => HOLD + (i - 1) * STEP; let now = 0, on = false;
    const go = (i) => { if (i === now) return; now = i; list.style.setProperty('--now', i); films.forEach((f, k) => f.classList.toggle('is-on', k === i)); names.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); b.parentElement.classList.toggle('is-far', Math.abs(k - i) > 1); }); };
    names.forEach((b, k) => b.parentElement.classList.toggle('is-far', k > 1));
    const fit = () => { for (const x of texts) x.style.minHeight = ''; const h = Math.max(...texts.map((x) => x.offsetHeight)); for (const x of texts) x.style.minHeight = `${h}px`; };
    const s = scene(how, HOLD + last * STEP + 0.2, fit, (_, t) => {
      on = t > -0.8 && t < s.screens + 0.9; const up = films.map((_f, i) => (i ? part(start(i), start(i) + RISE, t) : 1));
      cuts.forEach((c, i) => { if (!i) return; const down = 1 - up[i]; c.style.transform = down ? `translate3d(0,${(down * 100).toFixed(3)}%,0)` : 'none'; for (const x of views[i]) x.style.translate = down ? `0 ${(down * -90).toFixed(3)}%` : ''; });
      let i = last; while (i && up[i] < 0.24) i -= 1; /* now the next film stands behind all of the words */ go(i);
      /* of two films that are both in view only the larger one runs */
      films.forEach((f, k) => film($('video', f), on && t > -0.45 && (!k || up[k] >= 0.5) && !(up[k + 1] >= 0.5)));
    }, { open: () => { for (const f of films) fetchFilm($('video', f)); for (const i of $$('img', how)) i.loading = 'eager'; }, close: () => { on = false; for (const f of films) { film($('video', f), false); drop($('video', f)); } } });
    names.forEach((b, i) => b.addEventListener('click', () => goTo(s, i ? start(i) + RISE + 0.02 : 0.1)));
  }

  /* ---------- the gallery: one film fills the window with a sentence on it. The camera goes back, and shows what is around it ---------- */
  const wall = $('[data-wall]');
  if (wall && !still) {
    const main = $('.wall-main', wall), plate = $('.wall-film', main), clip = $('video', main), sides = $$('.wall-left video,.wall-right video', wall), titles = $$('.wall-title', wall).map((e) => ({ e, list: $$('.letters i', e).map((i) => ({ i, at: null })) })), tiles = $$('.wall-tile:not(.wall-main)', wall); let g = {};
    const fit = (s) => {
      const box = main.parentNode, l = box.offsetLeft, o = box.offsetTop, w = main.offsetWidth, h = main.offsetHeight, c = (e) => [l + e.offsetLeft + e.offsetWidth / 2, o + e.offsetTop + e.offsetHeight / 2], [cx, cy] = c(main), k = Math.max(s.W / w, s.H / h) * 1.02;
      g = { k, w, h, x: s.W / 2 - cx, y: s.H / 2 - cy, ways: tiles.map((e) => { const [x, y] = c(e); return [x - cx, y - cy]; }) };
      plate.style.cssText = `width:${px(w * k)};height:${px(h * k)};border-radius:${px(12 * k)}`;
    };
    /* the camera goes back from one flat wall: at first only the film is in view. The first sentence is there when the film is, the second one follows it */
    const says = [[-0.35, 0.05, 0.42, 0.62], [0.66, 0.92, 1.3, 1.5]];
    const s = scene(wall, 1.6, fit, (s, t) => {
      const u = part(0.05, 1.45, t), z = 1 + (g.k - 1) * (1 - u), v = 1 - u, x = g.x * v, y = g.y * v;
      plate.style.transform = `translate3d(${px(x + (g.w - g.w * z) / 2)},${px(y + (g.h - g.h * z) / 2)},0) scale(${(z / g.k).toFixed(4)})`;
      tiles.forEach((e, i) => { const [dx, dy] = g.ways[i]; e.style.transform = u === 1 ? '' : `translate3d(${px(dx * (z - 1) + x)},${px(dy * (z - 1) + y)},0) scale(${z.toFixed(4)})`; });
      titles.forEach(({ e, list }, k) => { const [a, b, c, d] = says[k], n = list.length + 5, come = part(a, b, t) * n, go = part(c, d, t) * n; e.style.visibility = t <= a || t >= d ? 'hidden' : ''; list.forEach((l, i) => { const o = Math.min(part(0, 5, come - i), 1 - part(0, 5, go - i)).toFixed(2); if (o !== l.at) { l.at = o; l.i.style.opacity = o; } }); });
      wall.style.setProperty('--d', (1 - part(1.28, 1.55, t)).toFixed(2));
      film(clip, t > -1 && t < 2.6); /* the two small films come alive when the camera has arrived: three films at once would make the way there jerky */ for (const f of sides) film(f, !tall.matches && u > 0.97 && t < 1.9);
    }, { open: () => { fetchFilm(clip); if (!tall.matches) for (const f of sides) fetchFilm(f); for (const i of $$('img', wall)) i.loading = 'eager'; }, close: () => { for (const f of [clip, ...sides]) { film(f, false); drop(f); } } });
    /* a photo reached with the keyboard brings the finished gallery into view */
    const reach = () => { if (s.S && place(s) < 1.45) scrollTo({ top: scrollY + wall.getBoundingClientRect().top + 1.5 * s.S, behavior: 'instant' }); };
    /* and again when the browser has done its own scrolling to what is focused */
    wall.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { reach(); setTimeout(() => { if (wall.contains(document.activeElement)) reach(); }, 700); } });
  }

  /* ---------- photos, enlarged ---------- */
  const light = $('[data-light]');
  if (light) {
    const shots = $$('[data-shot]'), img = $('[data-light-img]', light), caption = $('[data-light-caption]', light), author = $('[data-light-by]', light), number = $('[data-light-n]', light), figure = $('figure', light); let at = 0, from;
    const best = (b) => (b.dataset.fine && /\.avif/.test($('img', b).currentSrc) ? b.dataset.fine : b.dataset.full);
    const near = () => Boolean(window.visualViewport && visualViewport.scale > 1.05);
    const show = (i) => { at = (i + shots.length) % shots.length; const b = shots[at], small = $('img', b), full = new Image(); img.style.setProperty('--r', small.naturalWidth / small.naturalHeight || 1.5); img.src = small.naturalWidth ? small.currentSrc : best(b); full.src = best(b); full.decode().then(() => { if (shots[at] === b) img.src = full.src; }, () => {}); img.alt = small.alt; caption.textContent = b.dataset.caption; author.textContent = b.dataset.by ?? ''; number.textContent = say('photo', { n: at + 1, total: shots.length }); for (const d of [1, -1]) new Image().src = best(shots.at((at + d) % shots.length)); };
    shots.forEach((b, i) => b.addEventListener('click', () => { from = b; show(i); light.showModal(); try { history.scrollRestoration = 'manual'; /* the page stands still behind the photo: a phone turned meanwhile must not be sent to the old place */ history.pushState({ photo: true }, ''); } catch { /* the Back button then simply leaves the page */ } root.style.overflow = 'hidden'; window.tpi.glide?.stop(); }));
    $('[data-prev]', light).addEventListener('click', () => show(at - 1)); $('[data-next]', light).addEventListener('click', () => show(at + 1)); $('[data-close]', light).addEventListener('click', () => light.close());
    light.addEventListener('click', (e) => { if (e.target === figure || e.target === light) light.close(); });
    light.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
    let x0 = null, y0 = 0; /* a swipe turns the page, except on a photo that is zoomed in: there it moves the photo */
    light.addEventListener('pointerdown', (e) => { x0 = null; if (e.pointerType !== 'mouse' && e.isPrimary && !near()) { x0 = e.clientX; y0 = e.clientY; } });
    window.visualViewport?.addEventListener('resize', () => { figure.style.touchAction = near() ? 'auto' : ''; });
    light.addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(at + (dx < 0 ? 1 : -1)); });
    light.addEventListener('pointercancel', () => { x0 = null; });
    addEventListener('popstate', () => { if (light.open) light.close(); setTimeout(() => { history.scrollRestoration = 'auto'; }); });
    light.addEventListener('close', () => { root.style.overflow = ''; window.tpi.glide?.start(); if (history.state?.photo) history.back(); from?.focus({ preventScroll: true }); });
  }

  /* ---------- choosing a tree ---------- */
  const form = $('[data-plant]');
  if (form) {
    const qty = $('#qty', form), less = $('[data-less]', form), more = $('[data-more]', form), label = $('[data-add]', form), total = $('[data-total]', form), done = $('[data-done]', form), gift = $('[data-gift]', form), views = $$('.plant-view'), picks = $$('[name=species]', form), MAX = 9999;
    const amount = () => Math.min(MAX, Math.max(1, parseInt(qty.value.replace(/[.,]\d{1,2}$/, '').replace(/\D/g, ''), 10) || 1)), trees = (n) => say(n === 1 ? 'tree' : 'trees', { n: n.toLocaleString('en-US') });
    const kind = () => $('[name=species]:checked', form), isGift = () => $('[name=for]:checked', form).value === 'gift', money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: form.dataset.currency, ...(Number.isInteger(n) ? { maximumFractionDigits: 0 } : {}) }).format(n).replace(/^\$/, 'US$\u00a0');
    const flag = (text) => { const p = $('#to-error', form); p.textContent = text; p.hidden = !text; if (text) form.to.setAttribute('aria-invalid', 'true'); else form.to.removeAttribute('aria-invalid'); };
    const update = () => {
      const n = amount(), { price, cost, season } = kind().dataset; $('[data-cost]:not(input)', form).textContent = cost; $('[data-season]:not(input)', form).textContent = season; views.forEach((v, i) => v.classList.toggle('is-on', picks[i].checked)); /* the photo of the chosen tree */
      label.textContent = say('add', { trees: trees(n) }); total.textContent = price ? money(price * n) : ''; less.disabled = n <= 1; more.disabled = n >= MAX;
    };
    const show = () => { gift.hidden = !isGift(); form.parentNode.classList.toggle('is-gift', isGift()); if (!isGift()) flag(''); };
    const change = (n) => { qty.value = Math.min(MAX, Math.max(1, n)); done.textContent = ''; update(); };
    /* one more with every press. Held down, it goes on, faster and faster */
    for (const [b, way] of [[less, -1], [more, 1]]) {
      let timer = 0, held = 0; const stop = () => { clearTimeout(timer); timer = 0; };
      const go = () => { held++; change(amount() + way * (held > 60 ? 25 : held > 24 ? 5 : 1)); if (b.disabled) return stop(); timer = setTimeout(go, held > 8 ? 55 : 110); };
      b.addEventListener('pointerdown', (e) => { if (e.button) return; held = 0; timer = setTimeout(go, 420); }); for (const k of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(k, stop);
      b.addEventListener('click', (e) => { if (held && e.detail) { held = 0; return; } held = 0; change(amount() + way); }); b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    qty.addEventListener('input', () => { done.textContent = ''; update(); }); /* Safari lets go of the selection when the press ends: so it is made again after it */ let fresh = false; qty.addEventListener('focus', () => { fresh = true; qty.select(); }); qty.addEventListener('click', () => { if (fresh) { fresh = false; setTimeout(() => qty.setSelectionRange(0, qty.value.length)); } }); qty.addEventListener('blur', () => { fresh = false; change(amount()); }); qty.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); qty.blur(); } });
    form.addEventListener('change', (e) => { if (e.target.name === 'for') show(); if (e.target !== qty) done.textContent = ''; update(); });
    form.to.addEventListener('input', () => { if (form.to.value.trim()) flag(''); });
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const to = form.to.value.trim(), n = amount(); flag(isGift() && !to ? say('needName') : ''); if (isGift() && !to) { form.to.focus(); return; }
      cart.add({ species: kind().value, quantity: n, gift: isGift() }); done.textContent = say(isGift() ? 'addedGift' : 'added', { trees: trees(n), name: to });
    });
    show(); update();
    addEventListener('pageshow', () => { show(); update(); }); // after Back the browser puts the old choices in again, and does so later than this script
  }
})();

// The photos further down come in while the opening is on screen, in the order of the page, three at a time. So each one is there before anybody gets to it,
// and none takes the line away from the one that is needed first. Those near the screen are fetched by the browser itself at any time
(() => {
  if (navigator.connection?.saveData) return;
  const list = [...document.querySelectorAll('img[loading="lazy"]')], sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const place = (img) => { const r = (img.closest('section,footer') || img).getBoundingClientRect(); return r.bottom < 0 ? 1e6 - r.bottom : Math.max(0, r.top); };
  const big = (img) => Number(Boolean(img.closest('.wall-main'))); // the picture that fills the screen comes before the small ones around it
  const next = async () => { for (;;) { const img = list.filter((i) => i.loading === 'lazy' && i.offsetWidth).sort((a, b) => place(a) - place(b) || big(b) - big(a))[0]; if (!img) return; img.loading = 'eager'; if (!img.complete) await Promise.race([new Promise((ok) => { img.addEventListener('load', ok, { once: true }); }), sleep(8000)]); } };
  const start = () => setTimeout(() => { next(); next(); next(); }, 150);
  const first = document.querySelector('.start img'); // the picture of the opening has the line for itself
  if (!first || first.complete) start(); else for (const e of ['load', 'error']) first.addEventListener(e, start, { once: true });
})();
