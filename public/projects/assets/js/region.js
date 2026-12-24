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
  const tint = $('meta[name=theme-color]'), below = (yes) => { root.classList.toggle('is-below', yes); tint.content = yes ? '#f2efe8' : '#469cee'; };
  const px = (n) => `${n.toFixed(1)}px`, scenes = [];

  /* ---------- films. Each one is fetched when its scene comes near, and runs only while it is seen ---------- */
  let held = false; const seen = new Set(), saving = navigator.connection?.saveData;
  /* the finer kind of film (AV1) is taken where the graphics chip can play it */
  let fine = false, known = false; const ways = navigator.mediaCapabilities?.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="av01.0.08M.10"', width: 1920, height: 1080, bitrate: 5e6, framerate: 30 } }).then((w) => { if (!known) fine = w.supported && w.powerEfficient; }, () => {});
  const knows = Promise.race([ways, new Promise((ok) => setTimeout(ok, 500))]).then(() => { known = true; }), file = (v) => `${own}${v.dataset.film}${tall.matches ? '-tall' : ''}${fine && 'fine' in v.dataset ? '-av1' : ''}.mp4${mark}`;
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
  /* the corners of a scene are round while it comes over the one before */
  const round = (s, t) => { const r = 34 * (1 - ease(-0.3, -0.02, t)); s.stage.style.setProperty('--round', px(r)); };

  /* ---------- 1. The flight, the four facts, the map ---------- */
  const land = $('[data-land]');
  if (land) {
    const stage = land.firstElementChild, lens = $('.land-lens', land), frame = $('.land-film', land), flight = $('video', frame), first = $('img', frame), word = $('.land-word h1', land), wordBox = word.parentNode, sky = $('.land-sky', land), foot = $('.land-foot', land), view = $('.land-view', land), hold = $('.hold', land);
    const where = $('.land-where', land), region = $('.land-region', land), spot = $('.land-spot', land), figures = $('.land-figures', land), canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    const [west, north, gap] = land.dataset.grid.split(',').map(Number), home = land.dataset.at.split(',').map(Number), focus = land.dataset.focus.split(',').map(Number), ridge = +land.dataset.ridge;
    /* the land as dots: runs of sea (a), land (b) and the lit province (c), row by row */
    const dots = { b: [], c: [] }; land.dataset.map.split('/').forEach((row, j) => { let i = 0; for (const [, k, n] of row.matchAll(/([abc])(\d+)/g)) { if (k !== 'a') for (let q = i; q < i + +n; q++) dots[k].push(west + (q + (j % 2) / 2) * gap, north - j * gap * 0.866); i += +n; } });
    let g = {}, dpr = 1;
    canvas.className = 'land-dots'; canvas.setAttribute('aria-hidden', 'true');

    const measure = (W, S) => (tall.matches
      ? { z: Math.min(0.086 * W, 0.05 * S), spot: { x: 0.6 * W, y: 0.42 * S }, lens: { x: 0.78 * W, y: 84 + 0.158 * W, r: Math.min(0.158 * W, 0.1 * S) } }
      : { z: Math.min(0.0455 * W, 0.105 * S), spot: { x: 0.365 * W, y: 0.44 * S }, lens: { x: 0.63 * W, y: 0.4 * S, r: Math.min(0.23 * S, 0.125 * W, Math.max(0.12 * S, S / 2 - 120)) } });
    const y1of = (g) => g.y1 + ridge * g.h * g.k;
    /* the thousands of dots are drawn once, larger than needed. While the map moves only that picture is scaled, and when it rests the dots are drawn again exactly */
    const plate = document.createElement('canvas'); let grain = 1, shown = '';
    const press = (to, m, z, x0, y0, W, H) => { const r = gap * z * 0.29, at = (all, colour, alpha, more) => {
      to.globalAlpha = alpha; to.fillStyle = colour; to.beginPath();
      for (let i = 0; i < all.length; i += 2) { const x = x0 + (all[i] - home[0]) * z, y = y0 + (home[1] - all[i + 1]) * z; if (x > -r && x < W + r && y > -r && y < H + r) { to.moveTo(x + r * more, y); to.arc(x, y, r * more, 0, 6.2832); } }
      to.fill(); }; at(dots.b, '#0b3d35', 0.27, 1); at(dots.c, '#17944d', 1, 1.24); to.globalAlpha = 1; };
    const prepare = (W, H) => { grain = Math.min(2 * dpr, Math.sqrt(12e6 / (W * H))); plate.width = Math.round(W * grain); plate.height = Math.round(H * grain); const to = plate.getContext('2d'); to.setTransform(grain, 0, 0, grain, 0, 0); press(to, g.map, g.map.z, g.map.spot.x, g.map.spot.y, W, H); };
    const map = (W, H, S, u, lead) => {
      const what = u <= 0.02 ? 'none' : `${W} ${H} ${dpr} ${u} ${lead}`; if (what === shown) return; shown = what;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.clearRect(0, 0, W, H); if (u <= 0.02) return;
      const m = g.map;
      if (u === 1 && lead % 1 === 0) press(pen, m, m.z, m.spot.x, m.spot.y, W, H);
      else { const z = 9 ** (1 - u); pen.globalAlpha = ease(0.1, 0.6, u); pen.drawImage(plate, mix(W / 2, m.spot.x, u) - m.spot.x * z, mix(S / 2, m.spot.y, u) - m.spot.y * z, W * z, H * z); pen.globalAlpha = 1; }
      if (lead > 0) { /* a dotted line from the round window to its place on the map */
        const dx = m.spot.x - m.lens.x, dy = m.spot.y - m.lens.y, far = Math.hypot(dx, dy), from = m.lens.r + 16, to = far - 20, n = Math.floor((to - from) / 11); pen.fillStyle = '#0b3d35'; pen.beginPath();
        for (let i = 0; i <= n * lead; i++) { const v = (from + i * 11) / far, x = m.lens.x + dx * v, y = m.lens.y + dy * v; pen.moveTo(x + 2.3, y); pen.arc(x, y, 2.3, 0, 6.2832); } pen.fill();
      }
    };
    const sharp = (w, h) => { shown = ''; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); };

    if (still) { /* only the finished map, as a picture above the figures */
      const draw = () => { const w = where.clientWidth, h = Math.round(Math.min(w * 0.62, innerHeight * 0.7)); canvas.style.cssText = `position:static;display:block;width:100%;height:${h}px`; sharp(w, h); g.map = { z: w * (tall.matches ? 0.08 : 0.045), spot: { x: w * 0.42, y: h * 0.5 } }; map(w, h, h, 1, 0); };
      region.after(canvas); draw(); addEventListener('resize', draw);
      new IntersectionObserver(([e]) => below(!e.isIntersecting), { rootMargin: '-45% 0px 0px' }).observe(view);
    } else {
      wordBox.after(canvas);
      const LATE = 0.95;
      /* ---------- what the land tells. One fact after the other in large words, and the picture itself changes with them:
         the forest shrinks to the share that is left, the green grows back from one place, and in the evening a lamp is lit at every home ---------- */
      const tell = (() => {
        const box = $('.land-tells', land), facts = $$('.land-fact', box), tabs = $('.land-tabs', box), picks = $$('button', tabs), part = $('.land-part', box), was = $('.land-was', box), pin = $('.land-pin', box), glass = $('.land-live', land);
        const told = JSON.parse(land.dataset.tells), live = window.tpi.paint?.(glass, 'land'), lamps = new Float32Array(56), STEPS = [0.6, 1.22, 2.24, 2.88, 3.42], LESS = 1.72;
        const now = { line: -0.08, heal: 0, evening: 0, bar: 0, shade: 0, low: 0 }, goal = { ...now }, speed = { line: 0, heal: 0, evening: 0, bar: 0, shade: 0, low: 0 }, RATE = { line: 3.3, heal: 2.1, evening: 2.4, bar: 5.5, shade: 5, low: 4 };
        let loop = 0, before = 0, ready = false, shown = false, tries = 0, last = null, fresh = true, V = [0, 0, 1, 1], cover = [0, 0, 1, 1], bar = [0, 0, 0, 0], one = -1, less = false, seen = false, size = 0;
        const painted = (yes) => { box.classList.toggle('is-painted', yes); stage.classList.toggle('is-painted', yes); };
        const ask = () => { if (!loop && seen) { before = performance.now(); loop = requestAnimationFrame(step); } };
        /* the film goes into the picture frame by frame. Until it runs, its first picture stands there */
        const put = (source) => { if (!live?.ok) return; try { live.picture('film', source); } catch { return; } last = source; ready = true; fresh = true; ask(); };
        /* the drawing comes into view when it is really there, never as an empty black field */
        const show = () => { if (!live.dark()) { shown = true; tries = 0; glass.classList.add('is-here'); painted(true); } else if (tries++ < 20) setTimeout(() => { if (!shown && last) put(last); }, 200); };
        const each = () => { if (flight.currentTime || !('last' in land.dataset)) put(flight); flight.requestVideoFrameCallback(each); };
        if (live) { live.gone = () => painted(false); live.back = () => { ready = shown = false; tries = 0; fit(); if (flight.readyState > 1 && flight.classList.contains('is-here')) put(flight); else if (first.complete && first.naturalWidth) put(first); };
          const still = () => { if (flight.readyState < 2 || flight.classList.contains('is-here') === false) put(first); }; if (first.complete && first.naturalWidth) still(); first.addEventListener('load', still);
          if (flight.requestVideoFrameCallback) flight.requestVideoFrameCallback(each); else flight.addEventListener('timeupdate', () => put(flight)); flight.addEventListener('ended', () => put(flight)); }
        const place = (list) => { const T = told.times, t = flight.currentTime || ('last' in land.dataset ? T.at(-1) : 0), i = T.findIndex((v) => v > t); let [x, y] = i < 0 ? list.at(-1) : list[0]; if (i > 0) { const q = (t - T[i - 1]) / (T[i] - T[i - 1]); x = mix(list[i - 1][0], list[i][0], q); y = mix(list[i - 1][1], list[i][1], q); }
          if (tall.matches) x = (x - told.tall[0]) / told.tall[1]; return [(x - cover[0]) / cover[2], (y - cover[1]) / cover[3]]; };
        const fit = () => {
          if (!g.w) return; const F = tall.matches ? 608 / 1080 : 16 / 9, A = g.w / g.h; cover = F > A ? [(1 - A / F) / 2, 0, A / F, 1] : [0, (1 - F / A) / 2, 1, F / A];
          bar = [tabs.offsetLeft + (tall.matches ? 0 : -tabs.offsetWidth / 2) + tabs.offsetWidth / 2, tabs.offsetTop + tabs.offsetHeight / 2, tabs.offsetWidth / 2, tabs.offsetHeight / 2]; drop(Math.max(0, one)); if (part) { box.style.setProperty('--say', px(facts[1].offsetHeight)); box.style.setProperty('--part', px(part.offsetHeight)); }
          if (!live?.ok) return; const sharp = Math.min(2, devicePixelRatio || 1) * g.k; live.size(Math.round(g.w * sharp), Math.round(g.h * sharp)); const high = 1080;
          live.set('cover', ...cover); live.set('texel', 1 / (high * F * cover[2]), 1 / (high * cover[3])); live.set('ratio', A); live.set('screen', g.W, g.H); live.set('body', bar[3], 15, 32, 14); live.set('tint', 0.8, 0.18, 0.5, 0.7); fresh = true; ask();
        };
        const drop = (i) => { const b = picks[i].parentNode; tabs.style.setProperty('--l', px(b.offsetLeft)); tabs.style.setProperty('--r', px(tabs.clientWidth - b.offsetLeft - b.offsetWidth)); };
        function step(t) {
          loop = 0; const dt = Math.min(0.05, Math.max(0, (t - before) / 1000)); before = t; let more = false;
          for (const k in goal) { const r = RATE[k], d = now[k] - goal[k], e = Math.exp(-r * dt), n = (speed[k] + r * d) * dt; now[k] = goal[k] + (d + n) * e; speed[k] = (speed[k] - r * n) * e; if (Math.abs(now[k] - goal[k]) > 0.0004 || Math.abs(speed[k]) > 0.001) more = true; else { now[k] = goal[k]; speed[k] = 0; } }
          const low = (1 - now.bar) * (bar[3] * 2 + 60), [vx, vy] = place(told.village); tabs.style.transform = `translate3d(0,${px(low)},0)`; if (part) part.style.transform = tall.matches ? '' : `translate3d(${px(now.line * g.W)},0,0)`; pin.style.transform = `translate3d(${px(V[0] + vx * V[2])},${px(V[1] + vy * V[3])},0)`;
          /* drawn only when the film, the place or a colour has moved */
          if (ready && live.ok && (fresh || more)) {
            fresh = false;
            live.set('view', ...V); live.set('line', now.line); const [hx, hy] = told.grow; live.set('heal', ((tall.matches ? (hx - told.tall[0]) / told.tall[1] : hx) - cover[0]) / cover[2], (hy - cover[1]) / cover[3], now.heal); live.set('evening', now.evening); live.set('shade', now.shade); live.set('low', now.low);
            /* the lamps are lit one after the other */
            told.homes.forEach((h, i) => { const [x, y] = place(h); lamps.set([x, y, (0.052 + 0.052 * y) * (tall.matches ? 0.6 : 0.9), Math.min(1, Math.max(0, now.evening * (told.homes.length + 3) - 2 - i))], i * 4); }); live.set('lamps', lamps);
            live.set('pane', bar[0], bar[1] + low, now.bar > 0.01 ? bar[2] : 0, bar[3]); live.draw(); if (!shown) show();
          }
          if (more && seen) { loop = requestAnimationFrame(step); }
        }
        picks.forEach((b, i) => b.addEventListener('click', () => goTo(s, [0.9, 1.98, 2.56, 3.14][i])));
        return {
          fit, stop: () => { seen = false; cancelAnimationFrame(loop); loop = 0; },
          at: (t, x, y, k) => {
            if (!seen || ((now.shade > 0 || now.evening > 0 || now.line > -0.079 || now.bar > 0) && (V[0] !== x || V[1] !== y || V[2] !== g.w * k))) fresh = true; seen = true; V = [x, y, g.w * k, g.h * k]; const i = t < STEPS[0] || t > STEPS[4] ? -1 : STEPS.findLastIndex((v) => t >= v), later = t >= LESS;
            goal.line = t < STEPS[1] ? -0.08 : 1 - told.share[later ? 1 : 0] / 100; goal.heal = t < STEPS[2] ? 0 : 1.5; goal.evening = t > STEPS[3] && t < STEPS[4] ? 1 : 0; goal.bar = goal.shade = i < 0 ? 0 : 1; goal.low = i === 1 ? 1 : 0;
            if (i !== one) { const up = i > one; if (i >= 0) { tabs.classList.toggle('is-back', !up); drop(i); } one = i; box.classList.toggle('is-on', t > 0.3 && t < STEPS[4] + 0.6); facts.forEach((f, n) => { f.classList.toggle('is-on', n === i); f.classList.toggle('is-gone', i < 0 ? t > 2 : n < i); }); picks.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); pin.classList.toggle('is-on', i === 0); part?.classList.toggle('is-on', i === 1); }
            box.classList.toggle('is-on', t > 0.3 && t < STEPS[4] + 0.6); part?.classList.toggle('is-later', later); was?.classList.toggle('is-on', i === 1 && later);
            below(t > 0.42 && t < 3.85); ask();
          },
        };
      })();
      const fit = (s) => {
        const w = frame.offsetWidth, h = frame.offsetHeight, k = Math.max(1, s.H / (0.945 * h)), P = tall.matches ? focus.slice(2) : focus.slice(0, 2), m = measure(s.W, s.S);
        sharp(s.W, s.H);
        g = { map: m, w, h, k, x: frame.offsetLeft, y: frame.offsetTop, x1: (s.W - w * k) / 2, y1: -(ridge - 0.007) * h * k, P, end: 2 * m.lens.r / ((tall.matches ? 0.46 : 0.62) * h), big: Math.hypot(s.W, s.H) / 2 * 1.02, H: s.H, W: s.W };
        tell.fit(); prepare(s.W, s.H);
      };
      const paint = (s, t) => {
        /* LATE: the four facts take this much longer than one screen and a half */
        const { W, H, S } = s, v = t - LATE, up = ease(0, 0.7, t), u = ease(2.5, 3.5, v), m = g.map;
        /* the hills rise until they fill the screen, and the word sets behind them */
        let k = mix(1, g.k, up), x = mix(g.x, g.x1, up), y = mix(g.y, g.y1, up);
        word.style.transform = `translate3d(0,${px(0.06 * S * up)},0)`; const seen = 1 - ease(0.3, 0.62, up); wordBox.style.opacity = seen; wordBox.style.visibility = seen ? '' : 'hidden';
        sky.style.transform = `translate3d(0,${px(-(g.y + ridge * g.h - y1of(g)) * up * (1 - u))},0)`; stage.style.backgroundColor = up > 0.6 && u < 0.4 ? '#dfeaf1' : '';
        /* then the film becomes a small round window */
        if (u > 0) {
          const fx = mix((W / 2 - x) / (g.w * k), g.P[0], u), fy = mix((H / 2 - y) / (g.h * k), g.P[1], u), cx = mix(W / 2, m.lens.x, u), cy = mix(H / 2, m.lens.y, u), r = g.big ** (1 - u) * m.lens.r ** u;
          /* large enough to fill the round window on every side */
          k = Math.max(k ** (1 - u) * g.end ** u, Math.min(r, cx) / (fx * g.w), Math.min(r, W - cx) / ((1 - fx) * g.w), Math.min(r, cy) / ((fy - 0.03) * g.h), Math.min(r, H - cy) / ((1 - fy) * g.h)) * mix(1, 1.01, ease(0, 0.1, u)); x = cx - fx * g.w * k; y = cy - fy * g.h * k; lens.style.clipPath = `circle(${px(r)} at ${px(cx)} ${px(cy)})`;
        } else lens.style.clipPath = '';
        frame.style.transform = `translate3d(${px(x - g.x)},${px(y - g.y)},0) scale(${k.toFixed(4)})`;
        const lead = ease(3.42, 3.72, v); map(W, H, S, u, lead); tell.at(t, x, y, k);

        const out = ease(0.03, 0.26, t); foot.style.opacity = out ? 1 - out : ''; foot.style.translate = out ? `0 ${px(40 * out)}` : ''; foot.style.visibility = out === 1 ? 'hidden' : '';
        const name = ease(3.02, 3.42, v), low = ease(3.2, 3.62, v); where.style.visibility = v > 3 ? 'visible' : '';
        region.style.opacity = name; region.style.transform = `translate3d(0,${px((1 - name) * 0.09 * S)},0)`;
        spot.style.opacity = ease(3.3, 3.5, v); spot.style.transform = `translate3d(${px(mix(W / 2, m.spot.x, u))},${px(mix(S / 2, m.spot.y, u))},0)`;
        figures.style.transform = `translate3d(0,${px((1 - low) * (H - figures.offsetTop + 20))},0)`; where.style.pointerEvents = '';

        film(flight, set && t > -1 && v < 4.98); if (t > 0.2) hold.style.opacity = 1 - ease(0.05, 0.3, t); else hold.style.opacity = ''; hold.style.visibility = t > 0.3 ? 'hidden' : '';
      };
      const s = scene(land, 5 + LATE, fit, paint, { close: () => { film(flight, false); tell.stop(); below(true); } });
      /* the first photo has the line to itself, then the film starts. It begins with the same picture */
      let set = false; const begin = () => { if (!set) { set = true; s.at = null; wake(); } }; if (first.complete && first.naturalWidth) begin(); else { first.addEventListener('load', begin, { once: true }); setTimeout(begin, 4000); }
      const over = () => { hold.hidden = true; }; flight.addEventListener('ended', over);
      /* a phone that saves its battery plays no film: then the picture of the village stands here */
      const last = () => { land.dataset.last = ''; for (const q of $$('source', first.parentNode)) q.media = 'not all'; first.src = `${own}flight-last${tall.matches ? '-tall' : ''}.webp${mark}`; hold.hidden = true; }; flight.addEventListener('refused', () => { if (!flight.currentTime) last(); }); if (saving) last();
      tall.addEventListener('change', () => { if ('last' in land.dataset && !flight.currentTime) last(); });
      $('[data-where]', land).addEventListener('click', (e) => { e.preventDefault(); goTo(s, 3.85 + LATE); });
      if (location.hash === '#where') addEventListener('load', () => goTo(s, 3.85 + LATE), { once: true });
    }
  }
  if (still) for (const f of $$('.fill')) f.style.setProperty('--p', 1);

  /* ---------- 2. Three chapters ---------- */
  const work = $('[data-work]');
  if (work && !still) {
    const films = $$('.work-film', work), cuts = $$('.work-cut', work), clips = $$('video', work), words = $$('.work-word', work), n = films.length; let now = 0;
    const starts = films.map((f, i) => (i ? i * 1.05 - 0.12 : -9));
    const s = scene(work, 4.3, () => {}, (s, t) => {
      round(s, t); const q = starts.map((a) => ease(a, a + 0.62, t));
      films.forEach((f, i) => { const next = q[i + 1] ?? 0; f.style.transform = `translate3d(0,${((1 - q[i]) * 100).toFixed(2)}%,0)`; f.style.visibility = q[i] === 0 || next === 1 ? 'hidden' : ''; cuts[i].style.transform = `translate3d(0,${(-(1 - q[i]) * 66 - next * 16).toFixed(2)}%,0)`; film(clips[i], t > -1 && t < 4.4 && q[i] > 0 && next < 1); });
      const at = q.findLastIndex((v) => v > 0.5); if (at !== now) { now = at; words.forEach((w, i) => { w.classList.toggle('is-on', i === at); $('button', w).setAttribute('aria-current', i === at); }); }
    }, { open: () => clips.forEach(fetchFilm), close: () => clips.forEach((v) => film(v, false)) });
    words.forEach((w, i) => { const b = $('button', w); b.setAttribute('aria-current', i === 0); b.addEventListener('click', () => goTo(s, i ? starts[i] + 0.72 : 0.02)); });
  }

  /* ---------- 3. The partner's words fill with colour while they are read ---------- */
  if (!still) for (const el of $$('[data-read]')) {
    const fill = $('.fill', el); let near = false, asked = false;
    const read = () => { asked = false; const r = $('blockquote', el).getBoundingClientRect(), vh = innerHeight; fill.style.setProperty('--p', part(0.82 * vh, 0.42 * vh - r.height * 0.75, r.top).toFixed(4)); };
    const ask = () => { if (near && !asked) { asked = true; requestAnimationFrame(read); } };
    new IntersectionObserver(([e]) => { near = e.isIntersecting; read(); }, { rootMargin: '20% 0px' }).observe(el); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  }

  /* ---------- 4. The hadith. It stands on a pane of glass, and the picture behind it changes with the words "a bird", "a person", "an animal":
     the new one comes out of the word itself, as a drop of clear water that grows until it fills the screen ---------- */
  const eats = $('[data-eats]');
  if (eats && !still) {
    const pics = $$('.eats-pic', eats), stage = $('.eats-stage', eats), words = $('.eats-words', eats), glass = $('.eats-live', eats), live = window.tpi.paint?.(glass, 'glass');
    const fill = $('.fill', eats), text = fill.lastChild, at = [0.5, 1.06, 1.62], TURN = 1.5; let keys = [[-0.3, 0], [2.5, 1]], now = 0;
    for (const p of pics) $('img', p).decoding = 'sync';
    const v = { W: 0, H: 0, dpr: 1, from: [], pane: [0, 0, 0, 0], pos: 0, near: false, seen: false, t: -1, angle: -2.14, hand: null }, age = pics.map(() => 0), wide = { x: 0, v: 0 }, high = { x: 0, v: 0 }, sheet = document.createElement('canvas');
    let loop = 0, before = 0, due = false, queue = Promise.resolve(); const up = [];
    const ask = () => { if (!loop && v.seen && live) { before = performance.now(); loop = requestAnimationFrame(step); } };
    /* each photo is brought to exactly the size of the screen, so it stays as sharp as it can be, and goes to the graphics chip once */
    const bring = (i) => { const img = $('img', pics[i]); return img.decode().then(() => new Promise((done) => setTimeout(() => {
      const key = [img.currentSrc, v.W, v.H, v.dpr].join(' '); if (up[i] === key) { done(); return; }
      const w = Math.round(v.W * v.dpr), h = Math.round(v.H * v.dpr), k = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / k, sh = h / k, [fx, fy] = getComputedStyle(img).objectPosition.split(' ').map((n) => parseFloat(n) / 100);
      sheet.width = w; sheet.height = h; const pen = sheet.getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(img, (img.naturalWidth - sw) * fx, (img.naturalHeight - sh) * fy, sw, sh, 0, 0, w, h);
      if (live.ok) { up[i] = key; live.picture(String(i), sheet); if (!glass.classList.contains('is-here') && pics.every((_, k) => k > now || live.has(String(k)))) due = true; } ask(); done(); }, 30))).catch(() => {}); };
    const prime = () => { if (!live?.ok || !v.W) return; live.size(Math.round(v.W * v.dpr), Math.round(v.H * v.dpr)); live.set('screen', v.W, v.H); live.set('deep', Math.log2(v.dpr)); live.set('shade', 0.16); live.set('tint', 0.745, 0.235, 0.62, 0.8); };
    const load = () => { if (live?.ok && v.near && v.W) pics.forEach((_, i) => { queue = queue.then(() => bring(i)); }); };
    if (live) { live.gone = () => eats.classList.remove('is-painted'); live.back = () => { up.length = 0; prime(); load(); };
      /* after the window was turned the other photo arrives a little later, and so does one that was asked for again */
      pics.forEach((p, i) => $('img', p).addEventListener('load', () => { if (live.ok && v.near && v.W) queue = queue.then(() => bring(i)); }));
      if (matchMedia('(hover:hover) and (pointer:fine)').matches) stage.addEventListener('pointermove', (e) => { const b = stage.getBoundingClientRect(); v.hand = Math.atan2(e.clientY - b.top - v.pane[1], e.clientX - b.left - v.pane[0]); ask(); }); }
    const spring = (s, goal, k, c, dt) => { for (let i = 0; i < 2; i++) { s.v += (-k * (s.x - goal) - c * s.v) * dt / 2; s.x += s.v * dt / 2; } if (Math.abs(s.x - goal) < 0.0005 && Math.abs(s.v) < 0.004) { s.x = goal; s.v = 0; return false; } return true; };
    function step(time) {
      loop = 0; const dt = Math.min(0.033, Math.max(0, (time - before) / 1000)); before = time; let more = false;
      /* the turn of the pictures runs in time, never by hand: also when somebody scrolls fast it stays one calm movement */
      let goal = 0; while (goal < now && live.has(String(goal + 1))) goal++; if (due) v.pos = goal; const d = goal - v.pos; if (d) { v.pos += Math.sign(d) * Math.min(Math.abs(d), dt / TURN * (Math.abs(d) > 1 ? 1.8 : 1)); more = true; }
      pics.forEach((_, i) => { if (v.pos > i - 1 || !i) { if (age[i] < 6) { age[i] += dt; more = true; } } else age[i] = 0; });
      const open = v.t > -0.16; more = spring(wide, open ? 1 : 0, 95, 14, dt) || more; more = spring(high, open && wide.x > 0.45 ? 1 : 0, 70, 12.5, dt) || more; eats.classList.toggle('is-open', open && wide.x > 0.7);
      let turn = (v.hand ?? -2.14 + v.t * 0.5) - v.angle; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); if (Math.abs(turn) > 0.002) { v.angle += turn * (1 - Math.exp(-5 * dt)); more = true; }
      if (live.ok && live.has('0')) {
        const top = Math.max(1, Math.ceil(v.pos)), f = v.pos - top + 1, a = String(top - 1), b = live.has(String(top)) ? String(top) : a, zoom = (i) => { const z = 1 + 0.13 * Math.exp(-1.05 * age[i]) + 0.09 * part(0, 1, -v.t); return [(1 - 1 / z) / 2, (1 - 1 / z) / 2, 1 / z, 1 / z]; };
        const [ox, oy] = v.from[top] ?? [0, 0], reach = Math.hypot(Math.max(ox, v.W - ox), Math.max(oy, v.H - oy)) + 60, R = f <= 0 || a === b ? 0 : reach * f * f;
        live.look(0, a); live.look(1, b); live.set('oneAt', ...zoom(top - 1)); live.set('twoAt', ...zoom(Math.min(top, pics.length - 1))); live.set('drop', ox, oy, R, Math.min(v.W > v.H ? 150 : 90, 16 + R * 0.34)); live.set('sun', Math.cos(v.angle), Math.sin(v.angle));
        const [px0, py0, hw, hh] = v.pane, w = Math.max(0, hw * (0.08 + 0.92 * wide.x)), h = Math.max(0, hh * (0.16 + 0.84 * high.x)), on = Math.min(1, wide.x * 6); live.set('pane', px0 - hw + w, py0 + hh - h, on > 0.02 ? w * on : 0, h * on); live.set('body', Math.min(v.round, h * on, w * on), Math.min(v.W > v.H ? 54 : 34, h * on), v.W > v.H ? 120 : 76, v.W > v.H ? 19 : 14);
        live.draw(); if (due) { if (live.dark()) more = true; else { due = false; glass.classList.add('is-here'); eats.classList.add('is-painted'); } }
      }
      if (more && v.seen) loop = requestAnimationFrame(step);
    }
    const fit = (s) => {
      /* how far along the lines each word stands: the colour runs along them like one long line */
      const long = (node, a, b) => { const r = document.createRange(); r.setStart(...a); r.setEnd(node, b); let w = 0; for (const q of r.getClientRects()) if (q.width) w += q.width; return w; }, begin = [fill.firstChild, 0], all = long(text, begin, text.length), box = stage.getBoundingClientRect();
      keys = [[-0.3, 0]]; pics.forEach((p, i) => { const w = p.dataset.word; if (!w) return; const j = text.data.indexOf(w); if (j < 0) return; keys.push([at[i - 1], long(text, begin, j) / all], [at[i - 1] + 0.24, long(text, begin, j + w.length + 1) / all]);
        const r = document.createRange(); r.setStart(text, j); r.setEnd(text, j + w.length); const q = r.getBoundingClientRect(); v.from[i] = [q.left + q.width / 2 - box.left, q.top + q.height / 2 - box.top]; }); keys.push([2.5, 1]);
      v.pane = [words.offsetLeft + words.offsetWidth / 2, words.offsetTop + words.offsetHeight / 2, words.offsetWidth / 2, words.offsetHeight / 2]; v.round = parseFloat(getComputedStyle(words).borderTopLeftRadius) || 34;
      if (!live) return; const W = stage.offsetWidth, H = stage.offsetHeight, dpr = Math.min(2, devicePixelRatio || 1), other = W !== v.W || H !== v.H || dpr !== v.dpr; Object.assign(v, { W, H, dpr });
      prime(); if (other) load(); ask();
    };
    scene(eats, 3.7, fit, (s, t) => {
      round(s, t); const i = keys.findIndex(([a]) => a > t), [a, b] = i < 0 ? [keys.at(-1), keys.at(-1)] : i === 0 ? [keys[0], keys[0]] : [keys[i - 1], keys[i]];
      fill.style.setProperty('--p', (a === b ? a[1] : mix(a[1], b[1], part(a[0], b[0], t))).toFixed(4)); v.t = t; v.seen = true;
      const pic = at.filter((n) => t >= n).length; if (pic !== now) { now = pic; pics.forEach((p, k) => { p.classList.toggle('is-on', k === pic); p.classList.toggle('is-past', k < pic); }); }
      if (!live?.ok) eats.classList.toggle('is-open', t > -0.16); ask();
    }, { open: () => { for (const p of pics) $('img', p).loading = 'eager'; if (!v.near) { v.near = true; load(); } }, close: () => { v.seen = false; cancelAnimationFrame(loop); loop = 0; } });
  }

  /* ---------- 5. The wall: a film as large as the screen takes its place between the photos ---------- */
  const wall = $('[data-wall]');
  if (wall && !still) {
    const main = $('.wall-main', wall), plate = $('.wall-film', main), clip = $('video', main), title = $('.wall-title', wall), tiles = $$('.wall-tile:not(.wall-main)', wall); let g = {};
    const fit = (s) => {
      const box = main.parentNode, l = box.offsetLeft, o = box.offsetTop, w = main.offsetWidth, h = main.offsetHeight, c = (e) => [l + e.offsetLeft + e.offsetWidth / 2, o + e.offsetTop + e.offsetHeight / 2], [cx, cy] = c(main), k = Math.max(s.W / w, s.H / h) * 1.02;
      g = { k, w, h, x: s.W / 2 - cx, y: s.H / 2 - cy, ways: tiles.map((e) => { const [x, y] = c(e); return [x - cx, y - cy]; }) };
      plate.style.cssText = `width:${px(w * k)};height:${px(h * k)};border-radius:${px(parseFloat(getComputedStyle(main).borderRadius) * k)}`;
    };
    /* the wall is one flat thing, and the camera goes back from it: at first only the film is in view */
    const s = scene(wall, 2.9, fit, (s, t) => {
      round(s, t); const u = ease(0.34, 1.46, t), z = g.k ** (1 - u), v = (z - 1) / (g.k - 1), x = g.x * v, y = g.y * v;
      plate.style.transform = `translate3d(${px(x + (g.w - g.w * z) / 2)},${px(y + (g.h - g.h * z) / 2)},0) scale(${(z / g.k).toFixed(4)})`;
      tiles.forEach((e, i) => { const [dx, dy] = g.ways[i]; e.style.transform = u === 1 ? '' : `translate3d(${px(dx * (z - 1) + x)},${px(dy * (z - 1) + y)},0) scale(${z.toFixed(4)})`; e.style.visibility = u === 0 ? 'hidden' : ''; });
      const up = ease(-0.5, -0.05, t), off = ease(0.3, 0.66, t); title.style.opacity = up * (1 - off); title.style.transform = `translate3d(0,${px((1 - up) * 70 - off * 60)},0)`; title.style.visibility = off === 1 ? 'hidden' : ''; plate.style.setProperty('--shade', (1 - off).toFixed(3));
      film(clip, t > -1 && t < 3);
    }, { open: () => { fetchFilm(clip); for (const i of $$('img', wall)) i.loading = 'eager'; }, close: () => film(clip, false) });
    /* a photo reached with the keyboard brings the finished wall into view */
    wall.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && s.S && place(s) < 1.46) scrollTo({ top: scrollY + wall.getBoundingClientRect().top + 1.55 * s.S, behavior: 'auto' }); });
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

  /* ---------- 6. Planting. The camera over the nursery rises until about as many seedlings are seen as were chosen ---------- */
  const form = $('[data-plant]');
  if (form) {
    const qty = $('#qty', form), mirror = $('[data-mirror]', form), less = $('[data-less]', form), more = $('[data-more]', form), unit = $('[data-unit]', form), label = $('[data-add]', form), total = $('[data-total]', form), done = $('[data-done]', form), gift = $('[data-gift]', form), MAX = 9999;
    const box = $('.plant-field', form), one = $('img', box), canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), assets = form.dataset.field, SEED = { x: 0.6195, y: 0.5869 }, LEAVES = 0.0935, EACH = 74; // EACH: seedlings in one print of the nursery
    let levels = [], fine = null, W = 0, H = 0, dpr = 1, wide = 0, goal = 0, busy = 0, before = 0, asked = false;
    const amount = () => Math.min(MAX, Math.max(1, parseInt(qty.value.replace(/[^\d]/g, ''), 10) || 1)), trees = (n) => say(n === 1 ? 'tree' : 'trees', { n: n.toLocaleString('en-US') });
    const target = (n) => Math.min(Math.sqrt(W * H * 1.5 * EACH / n), 0.86 * Math.min(W, H) / LEAVES);
    const draw = () => {
      const w = wide, h = w * 2 / 3, x0 = W * 0.5 - SEED.x * w, y0 = H * 0.42 - SEED.y * h, print = levels.findLast((c) => c.width >= w * dpr * 0.8) || levels[0]; if (!print) return;
      for (let j = Math.floor(-y0 / h); y0 + j * h < H; j++) for (let i = Math.floor(-x0 / w); x0 + i * w < W; i++) { pen.setTransform(dpr, 0, 0, dpr, (x0 + i * w) * dpr, (y0 + j * h) * dpr); pen.drawImage(print, 0, 0, w + 0.6, h + 0.6); }
      pen.setTransform(dpr, 0, 0, dpr, 0, 0); const need = ease(0.85, 1.25, w * dpr / levels[0].width);
      if (fine && need > 0) { const [cx, cy, cw, ch] = fine.at; pen.globalAlpha = need; pen.drawImage(fine.img, x0 + (cx - cw / 2) * w, y0 + (cy - ch / 2) * h, cw * w, ch * h); pen.globalAlpha = 1; }
      const green = 1 - ease(Math.log(260), Math.log(900), Math.log(w)); if (green > 0) { pen.globalCompositeOperation = 'lighten'; pen.globalAlpha = 0.8 * green; pen.fillStyle = '#14663d'; pen.fillRect(0, 0, W, H); pen.globalAlpha = 1; pen.globalCompositeOperation = 'source-over'; }
    };
    const fly = (now) => { const dt = Math.min(0.05, Math.max(0, (now - before) / 1000)); before = now; const a = Math.log(wide), b = Math.log(goal), d = (a - b) * Math.exp(-5.2 * dt); wide = Math.exp(b + d); if (Math.abs(d) < 0.002) wide = goal; draw(); busy = wide === goal ? 0 : requestAnimationFrame(fly); };
    const look = (jump) => { if (!W || !levels.length) return; goal = target(amount()); if (jump || still || !wide) { wide = goal; draw(); } else if (!busy) { before = performance.now(); busy = requestAnimationFrame(fly); } };
    const fit = () => { if (box.clientWidth === W && box.clientHeight === H) return; W = box.clientWidth; H = box.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); look(true); };
    const shrink = (img, w) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 2 / 3); const p = c.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(img, 0, 0, c.width, c.height); return c; };
    const photos = async () => {
      if (asked) return; asked = true; const small = tall.matches ? '-phone' : '', kind = /\.avif/.test(one.currentSrc) ? 'avif' : 'webp';
      const load = async (name) => { for (let n = 0; ; n++) try { const i = new Image(); i.src = `${assets}${name}${mark}${n ? `&again=${n}` : ''}`; await i.decode(); return i; } catch (e) { if (n === 6) throw e; await new Promise((ok) => setTimeout(ok, Math.min(12000, 500 * 2 ** n))); } };
      try { const all = await load(`nursery${small}.webp`), a = shrink(all, all.naturalWidth), b = shrink(a, a.width / 2), c = shrink(b, b.width / 2); levels = [a, b, c, shrink(c, c.width / 2)]; fine = { img: await load(`one${small}.${kind}`), at: small ? [0.6174, 0.5837, 0.19125, 0.4781] : [0.6174, 0.5837, 0.3825, 0.3825] }; one.parentNode.after(canvas); one.hidden = true; canvas.setAttribute('aria-hidden', 'true'); W = 0; fit(); } catch { asked = false; }
    };
    new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); photos(); } }, { rootMargin: '150% 0px' }).observe(form); addEventListener('resize', () => { if (levels.length) fit(); });

    const kind = () => $('[name=species]:checked', form), isGift = () => $('[name=for]:checked', form).value === 'gift', money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: form.dataset.currency, ...(Number.isInteger(n) ? { maximumFractionDigits: 0 } : {}) }).format(n);
    const flag = (text) => { const p = $('#to-error', form); p.textContent = text; p.hidden = !text; if (text) form.to.setAttribute('aria-invalid', 'true'); else form.to.removeAttribute('aria-invalid'); };
    const update = () => {
      const n = amount(), price = kind()?.dataset.price; mirror.textContent = qty.value || '0'; unit.textContent = say(n === 1 ? 'one' : 'many'); label.textContent = say('add', { trees: trees(n) }); total.textContent = price ? money(price * n) : ''; less.disabled = n <= 1; more.disabled = n >= MAX; look();
      for (const b of $$('[data-pick]', form)) b.setAttribute('aria-pressed', +b.dataset.pick === n);
    };
    const change = (n) => { qty.value = Math.min(MAX, Math.max(1, n)); done.textContent = ''; update(); };
    /* one more with every press. Held down, it goes on, faster and faster */
    for (const [b, way] of [[less, -1], [more, 1]]) {
      let timer = 0, held = 0; const stop = () => { clearTimeout(timer); timer = 0; };
      const go = () => { held++; change(amount() + way * (held > 60 ? 25 : held > 24 ? 5 : 1)); if (b.disabled) return stop(); timer = setTimeout(go, held > 8 ? 55 : 110); };
      b.addEventListener('pointerdown', (e) => { if (e.button) return; held = 0; timer = setTimeout(go, 420); }); for (const k of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(k, stop);
      b.addEventListener('click', () => { if (held) { held = 0; return; } change(amount() + way); }); b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    for (const b of $$('[data-pick]', form)) b.addEventListener('click', () => change(+b.dataset.pick));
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
