/* Then Plant It, the page of one region. No libraries.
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
  const fetchFilm = (v) => { if (still || saving || v.src) return; if (!known) { knows.then(() => fetchFilm(v)); return; } v.dataset.src = file(v); v.preload = 'auto'; v.src = v.dataset.src; };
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
  const size = (s) => { const W = s.stage.clientWidth, H = s.stage.clientHeight; if (W === s.W && H === s.H) return; s.W = W; s.H = H; s.S = (s.el.offsetHeight - H) / s.screens; s.fit(s); s.at = null; };
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; let more = false;
    for (const s of scenes) if (s.near) { const to = place(s), d = s.at === null ? 0 : (s.at - to) * Math.exp(-11 * dt), rest = Math.abs(d) < 0.0006, at = rest ? to : to + d; if (at !== s.at) { s.at = at; s.paint(s, at); } if (!rest) more = true; }
    raf = more ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const watch = new IntersectionObserver((list) => { for (const e of list) for (const s of scenes) if (s.el === e.target) { s.near = e.isIntersecting; if (s.near) { size(s); s.at = null; s.open?.(); } else s.close?.(); } wake(); }, { rootMargin: '120% 0px' });
  const scene = (el, screens, fit, paint, more = {}) => { const s = { el, stage: el.firstElementChild, screens, fit, paint, near: false, at: null, W: 0, H: 0, S: 0, ...more }; scenes.push(s); watch.observe(el); return s; };
  const goTo = (s, at) => { if (!s.S) size(s); scrollTo({ top: scrollY + s.el.getBoundingClientRect().top + at * s.S, behavior: still ? 'auto' : 'smooth' }); };
  addEventListener('scroll', wake, { passive: true });
  /* a phone that is turned stays at the same moment of the same scene. (Its address bar changes only the height, and moves nothing) */
  addEventListener('resize', () => { const on = scenes.find((s) => s.near && s.at !== null && s.at >= 0 && s.at <= s.screens && s.stage.clientWidth !== s.W), at = on?.at;
    for (const s of scenes) if (s.near) size(s); if (on) scrollTo({ top: scrollY + on.el.getBoundingClientRect().top + at * on.S, behavior: 'instant' }); wake(); });
  document.fonts.ready.then(() => { for (const s of scenes) if (s.near) { s.W = 0; size(s); } wake(); });
  /* things that rise into their place once, when they are reached */
  const seenOnce = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-in'); seenOnce.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of $$('.rises')) seenOnce.observe(el);
  addEventListener('focusin', (e) => e.target.closest?.('.rises')?.classList.add('is-in'));
  /* films that simply stand in the page: they run while they are seen */
  const coming = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) { coming.unobserve(e.target); fetchFilm($('video', e.target)); } }, { rootMargin: '80% 0px' });
  const running = new IntersectionObserver((all) => { for (const e of all) film($('video', e.target), e.isIntersecting); }, { threshold: 0.2 });
  for (const el of $$('[data-near], .start-film')) { if (!el.matches('.start-film')) coming.observe(el); running.observe(el); }

  /* ---------- the map up close: country, region, planting area ---------- */
  const where = $('[data-where]');
  if (where) {
    const svg = $('.where-map .map', where), views = JSON.parse($('.where-map', where).dataset.views), areas = $$('.map-area', svg), names = $$('.map-area:not(.is-name) text', svg), spots = $$('.map-area:not(.is-name)', svg), called = $$('.is-name', svg), words = $$('.where-step', where), dots = $$('.where-dots button', where);
    let box = views.at(-1), now = -1, loop = 0;
    const show = (v) => { box = v; svg.setAttribute('viewBox', v.map((n) => n.toFixed(2)).join(' ')); const unit = Math.max(v[2] / svg.clientWidth, v[3] / svg.clientHeight); for (const a of areas) a.setAttribute('transform', a.getAttribute('transform').replace(/scale\([^)]*\)/, `scale(${unit.toFixed(4)})`)); };
    if (!still) {
      const go = (i) => {
        if (i === now) return; const jump = now < 0; now = i; words.forEach((w, k) => w.classList.toggle('is-on', k === i)); dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
        for (const a of spots) a.style.opacity = i ? 1 : 0; for (const a of called) a.style.opacity = i ? 0 : 1; for (const n of names) n.style.opacity = i === 2 ? 1 : 0;
        cancelAnimationFrame(loop); const from = box, to = views[i], begin = performance.now(); if (jump) { show(to); return; }
        const step = (t) => { const p = part(0, 1100, t - begin), k = p * p * p * (p * (p * 6 - 15) + 10), w = from[2] * (to[2] / from[2]) ** k, q = Math.abs(to[2] - from[2]) < 0.01 ? k : (w - from[2]) / (to[2] - from[2]); show(from.map((a, n) => mix(a, to[n], q))); if (p < 1) loop = requestAnimationFrame(step); };
        loop = requestAnimationFrame(step);
      };
      for (const a of areas) a.style.transition = 'opacity .5s'; for (const n of names) n.style.transition = 'opacity .4s';
      const s = scene(where, 1.5, () => show(box), (_, t) => go(t < 0.4 ? 0 : t < 0.95 ? 1 : 2));
      dots.forEach((d, i) => d.addEventListener('click', () => goTo(s, [0, 0.65, 1.3][i])));
      go(0);
    } else { new ResizeObserver(() => show(box)).observe(svg); }
  }

  /* ---------- how we work: a name shows its film and its words ---------- */
  const how = $('[data-how]');
  if (how && !still) {
    const films = $$('.how-film', how), names = $$('.how-names button', how); let now = 0, on = false;
    const go = (i) => { now = i; films.forEach((f, k) => { f.classList.toggle('is-on', k === i); film($('video', f), on && k === i); }); names.forEach((n, k) => (k === i ? n.setAttribute('aria-current', 'true') : n.removeAttribute('aria-current'))); };
    names.forEach((n, i) => n.addEventListener('click', () => go(i)));
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); for (const f of films) fetchFilm($('video', f)); for (const i of $$('img', how)) i.loading = 'eager'; }, { rootMargin: '80% 0px' }); near.observe(how);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; go(now); }, { threshold: 0.2 }).observe(how);
  }

  /* ---------- photos, enlarged ---------- */
  const light = $('[data-light]');
  if (light) {
    const shots = $$('[data-shot]'), img = $('[data-light-img]', light), caption = $('[data-light-caption]', light), author = $('[data-light-by]', light), number = $('[data-light-n]', light), figure = $('figure', light); let at = 0, from;
    const best = (b) => (b.dataset.fine && /\.avif/.test($('img', b).currentSrc) ? b.dataset.fine : b.dataset.full);
    const near = () => Boolean(window.visualViewport && visualViewport.scale > 1.05);
    const show = (i) => { at = (i + shots.length) % shots.length; const b = shots[at], small = $('img', b), full = new Image(); img.style.setProperty('--r', small.naturalWidth / small.naturalHeight || 1.5); img.src = small.naturalWidth ? small.currentSrc : best(b); full.src = best(b); full.decode().then(() => { if (shots[at] === b) img.src = full.src; }, () => {}); img.alt = small.alt; caption.textContent = b.dataset.caption; author.textContent = b.dataset.by ?? ''; number.textContent = say('photo', { n: at + 1, total: shots.length }); for (const d of [1, -1]) new Image().src = best(shots.at((at + d) % shots.length)); };
    shots.forEach((b, i) => b.addEventListener('click', () => { from = b; show(i); light.showModal(); try { history.pushState({ photo: true }, ''); } catch { /* the Back button then simply leaves the page */ } root.style.overflow = 'hidden'; }));
    $('[data-prev]', light).addEventListener('click', () => show(at - 1)); $('[data-next]', light).addEventListener('click', () => show(at + 1)); $('[data-close]', light).addEventListener('click', () => light.close());
    light.addEventListener('click', (e) => { if (e.target === figure || e.target === light) light.close(); });
    light.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
    let x0 = null, y0 = 0; /* a swipe turns the page, except on a photo that is zoomed in: there it moves the photo */
    light.addEventListener('pointerdown', (e) => { x0 = null; if (e.pointerType !== 'mouse' && e.isPrimary && !near()) { x0 = e.clientX; y0 = e.clientY; } });
    window.visualViewport?.addEventListener('resize', () => { figure.style.touchAction = near() ? 'auto' : ''; });
    light.addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(at + (dx < 0 ? 1 : -1)); });
    light.addEventListener('pointercancel', () => { x0 = null; });
    addEventListener('popstate', () => { if (light.open) light.close(); });
    light.addEventListener('close', () => { root.style.overflow = ''; if (history.state?.photo) history.back(); from?.focus({ preventScroll: true }); });
  }

  /* ---------- choosing a tree ---------- */
  const form = $('[data-plant]');
  if (form) {
    const qty = $('#qty', form), less = $('[data-less]', form), more = $('[data-more]', form), label = $('[data-add]', form), total = $('[data-total]', form), done = $('[data-done]', form), gift = $('[data-gift]', form), MAX = 9999;
    const amount = () => Math.min(MAX, Math.max(1, parseInt(qty.value.replace(/[^\d]/g, ''), 10) || 1)), trees = (n) => say(n === 1 ? 'tree' : 'trees', { n: n.toLocaleString('en-US') });
    const kind = () => $('[name=species]:checked', form), isGift = () => $('[name=for]:checked', form).value === 'gift', money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: form.dataset.currency, ...(Number.isInteger(n) ? { maximumFractionDigits: 0 } : {}) }).format(n);
    const flag = (text) => { const p = $('#to-error', form); p.textContent = text; p.hidden = !text; if (text) form.to.setAttribute('aria-invalid', 'true'); else form.to.removeAttribute('aria-invalid'); };
    const update = () => {
      const n = amount(), price = kind()?.dataset.price; label.textContent = say('add', { trees: trees(n) }); total.textContent = price ? money(price * n) : ''; less.disabled = n <= 1; more.disabled = n >= MAX;
    };
    const change = (n) => { qty.value = Math.min(MAX, Math.max(1, n)); done.textContent = ''; update(); };
    /* one more with every press. Held down, it goes on, faster and faster */
    for (const [b, way] of [[less, -1], [more, 1]]) {
      let timer = 0, held = 0; const stop = () => { clearTimeout(timer); timer = 0; };
      const go = () => { held++; change(amount() + way * (held > 60 ? 25 : held > 24 ? 5 : 1)); if (b.disabled) return stop(); timer = setTimeout(go, held > 8 ? 55 : 110); };
      b.addEventListener('pointerdown', (e) => { if (e.button) return; held = 0; timer = setTimeout(go, 420); }); for (const k of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(k, stop);
      b.addEventListener('click', (e) => { if (held && e.detail) { held = 0; return; } held = 0; change(amount() + way); }); b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    qty.addEventListener('input', () => { done.textContent = ''; update(); }); /* Safari lets go of the selection when the press ends: so it is made again after it */ let fresh = false; qty.addEventListener('focus', () => { fresh = true; qty.select(); }); qty.addEventListener('click', () => { if (fresh) { fresh = false; setTimeout(() => qty.setSelectionRange(0, qty.value.length)); } }); qty.addEventListener('blur', () => { fresh = false; change(amount()); }); qty.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); qty.blur(); } });
    form.addEventListener('change', (e) => { if (e.target.name === 'for') gift.hidden = !isGift(); if (e.target !== qty) done.textContent = ''; update(); });
    form.to.addEventListener('input', () => { if (form.to.value.trim()) flag(''); });
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const to = form.to.value.trim(), n = amount(); flag(isGift() && !to ? say('needName') : ''); if (isGift() && !to) { form.to.focus(); return; }
      cart.add({ species: kind().value, quantity: n, gift: isGift() }); done.textContent = say(isGift() ? 'addedGift' : 'added', { trees: trees(n), name: to });
    });
    gift.hidden = !isGift(); update();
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
  const start = () => setTimeout(() => { next(); next(); next(); }, 400);
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
