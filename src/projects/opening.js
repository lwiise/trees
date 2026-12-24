/* The first part of the projects page: the opening, then nine regions under one sky. No libraries.
   build.mjs puts this script into the page, right after that part itself, so it starts at once and waits for nothing else.
   CUTS and OUTLINES are the measurements of the photos, from data/views.json. */
/* global CUTS, OUTLINES */
(() => {
  'use strict';
  const view = document.querySelector('.view'), bar = document.querySelector('.view-bar'), buttons = [...bar.querySelectorAll('button')], tint = document.querySelector('meta[name=theme-color]'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // #indonesia in the address opens the first region of that country, #indonesia-region-2 the second one
  const place = (hash) => { const m = hash.match(/^#(morocco|indonesia)(?:-region-(\d))?$/); return m && { land: m[1], j: (m[2] || 1) - 1 }; }, asked = place(location.hash);
  let ready = false, below = false, now = asked?.land || history.state?.land || 'morocco', want = now, busy = true, touched = false;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), wait = (ms) => sleep(calm ? 0 : ms), seen = async () => { while (document.hidden) await sleep(300); };
  // a photo is there when it has arrived and is unpacked. One that does not arrive is asked for again (again.js): then it takes longer, and until then its blurred copy stands in its place
  const here = (img) => new Promise((ok) => { img.loading = 'eager'; const go = () => img.decode().then(ok, () => { if (img.complete && img.naturalWidth) ok(); }); if (img.complete && img.naturalWidth) go(); else { img.addEventListener('load', go); img.decode?.().then(ok, () => {}); } });
  // Indonesia's photo is fetched when Morocco's is there. A change of the country waits for the photo for 2.5 seconds at most
  const whole = (land) => { const el = document.querySelector(`.view-land.${land}`); el.classList.add('is-go'); return Promise.all([...el.querySelectorAll('img')].map(here)).then(() => { el.classList.add('is-in'); }); }, photo = (land) => Promise.race([whole(land), sleep(2500)]);
  const tops = { morocco: '#0d43a6', indonesia: '#065880' };
  const light = (land) => { view.dataset.sky = land; view.style.backgroundColor = tops[land]; if (!below) tint.content = view.style.backgroundColor; };
  const mark = (land) => { want = land; bar.classList.toggle('is-second', land === 'indonesia'); buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.land === land)); };
  async function show(land) {
    mark(land); if (busy || land === now) return; busy = true; roll.hold = touched && !roll.moving;
    await photo(land); if (!roll.moving) { light(want); view.classList.add('is-away'); await wait(900); }
    // somebody has started to scroll: the country stays
    if (roll.moving) { view.classList.remove('is-away'); mark(now); light(now); busy = false; return; }
    view.classList.replace('is-' + now, 'is-' + want); now = want; light(now); history.replaceState({ ...history.state, land: now }, ''); roll.sort(); await wait(80); roll.hold = false;
    view.classList.remove('is-away'); await wait(700);
    busy = false; if (want !== now) await show(want);
  }
  // a press on the other country shows it. A press on the one that is there leads to its first region
  buttons.forEach((b) => b.addEventListener('click', () => { touched = true; if (b.dataset.land === now && want === now && !busy && !roll.moving) roll.go(0); else show(b.dataset.land); }));
  // the other country shows itself once, then Morocco comes back. A press on either button, or scrolling, ends that
  async function tour() { for (const land of ['indonesia', 'morocco']) { await wait(5800); await seen(); if (touched) return; await show(land); } }

  // ---------- the regions ----------
  const roll = (() => {
    const trip = document.querySelector('.trip'), size = view.querySelector('.view-size'), slim = matchMedia('(max-aspect-ratio:11/10)'), pick = (s) => view.querySelector(s);
    const skies = pick('.view-skies'), dusk = pick('.view-sky.indonesia'), ground = pick('.view-ground'), sinking = pick('.view-sinking'), foot = pick('.view-foot'), said = pick('.view-said'), h1 = pick('h1'), menu = document.querySelector('.menu');
    // for each land and layout: width divided by height, where its ridge is, the part in the middle when it is open, and when it is narrow
    const cuts = CUTS;
    // the outline of each phone photo: how high the land stands at 17 places from left to right, in thousandths of the photo's height. A press on a band looks here which land it hits
    const outlines = OUTLINES;
    const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, px = (v) => v.toFixed(2) + 'px';
    const rgb = (el) => getComputedStyle(el).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number), sands = { morocco: rgb(pick('.view-sky.morocco')), indonesia: rgb(dusk) };
    const countries = [...view.querySelectorAll('.view-country')].map((el) => { const id = el.dataset.land, C = { id, el, at: [], name: el.querySelector('.view-name'), letters: [...el.querySelectorAll('.view-name i')] };
      C.lands = [...el.querySelectorAll('.view-region')].map((li, j) => { const f = (s) => li.querySelector(s), light = pick(`.view-light[data-of='${id}-${j + 1}']`); return { C, j, li, light, sand: light && rgb(light), cuts: cuts[id][j], outline: outlines[id][j], top: light ? getComputedStyle(light).backgroundImage.match(/rgba?\([^)]*\)/)?.[0] : tops[id], win: f('.view-win'), cut: f('.view-cut'), pic: f('.view-pic'), shot: f('.view-shot,.view-land'), front: f('.view-front'), tag: f('.view-tag'), link: f('.view-tag a'), label: f('.view-nm'), line: f('.view-say'), asked: !j }; }); return C; });
    const all = countries.flatMap((C) => C.lands), N = all.length;
    let first, second, lands, n1, E, W, H, L, low1, phone, R0, R1, low, far, away, total, A, step, leap, end, pos = 0, aim = 0, vel = 0, raf = 0, last = 0, from = 0, way = 1, home = 0, idle = 0, shift = 0, held = false, reach = 1, finger = false, moving = false, open = -2, leanX = 0, leanY = 0;
    // the country that was chosen comes first, then the other one. The way between two countries is a little longer than between two regions
    function order() { first = countries.find((C) => C.id === now); second = countries.find((C) => C !== first); first.el.classList.remove('is-next'); second.el.classList.add('is-next'); if (first.el.nextElementSibling !== second.el) first.el.after(second.el); n1 = first.lands.length; lands = [...first.lands, ...second.lands]; lands.forEach((l, k) => { l.k = k; });
      E = [0, A]; for (let n = 1; n < N; n++) E.push(E[n] + (n === n1 ? leap : step)); }
    function measure() {
      phone = slim.matches; W = view.clientWidth; L = view.clientHeight; H = size.offsetHeight; const big = parseFloat(getComputedStyle(countries[0].el.querySelector('h2')).fontSize), css = (l, k, v) => l.tag.style.setProperty(k, px(v));
      R0 = H * (phone ? .5 : .45); R1 = phone ? Math.max(H * .215, menu.offsetTop + menu.offsetHeight + 14 + .72 * big - .015 * H) : R0; total = phone ? H - R1 : W; away = phone ? L - R1 + 80 : W; far = L - R1 + 130; A = H * .9; step = H * .5; leap = H * .8; low = H < 480 ? 10 : 20; end = 5.42 * H; low1 = Math.min(H, innerHeight);
      for (const C of countries) { C.big = C.letters[0].offsetHeight; const many = C.lands.length > 4, shrink = +getComputedStyle(C.lands[0].tag).getPropertyValue('--shrink'), names = C.lands.map((l) => l.label.offsetWidth * shrink + 25);
        // how much a land keeps when another one is open: at least its small label. Three lands have more room than six
        C.thin = phone ? (many ? Math.min(58, H * .07) : Math.min(92, H * .11)) : many ? Math.max(W / 9.6, Math.min(W / 8.4, names[0] + 10)) : W * .25;
        const large = phone ? W - 24 : Math.min(440, W - (C.lands.length - 1) * C.thin - 2 * low); C.el.style.setProperty('--large', px(large));
        for (const l of C.lands) { const j = l.j, [shape, top, mid, part, zoom = 1] = l.cuts[phone ? 1 : 0], room = total - (phone && many ? Math.min(j, 3) : j) * C.thin, body = phone ? 0 : L - R0 + 6;
          // the size of the photo: when its land is open it fills the room, when it is narrow it steps back
          const fit = (wide, tall) => Math.max(wide, tall / (1 - top) * shape), w0 = l.shot.offsetWidth, w = phone ? fit(W * 1.03, room + W * .1 + L - H) : fit(Math.max(room * 1.03, j ? 0 : w0), body), n = phone ? fit(W * 1.03, 0) : fit(C.thin, body * zoom); if (phone) l.win.style.transform = l.cut.style.transform = '';
          if (j) { l.shot.style.width = px(w); l.shot.style.height = px(w / shape); l.base = w; l.edge = 0; l.line0 = top * w / shape; l.up = 1; } else { const s = getComputedStyle(l.shot); l.base = w0; l.edge = l.shot.offsetLeft - s.getPropertyValue('--focus') * w0; l.line0 = R0; l.up = w / w0; }
          l.down = n / l.base; const place = (span, size, c) => Math.min(0, Math.max(span - size, span / 2 - c * size)); l.end = place(phone ? W : room, w, mid); l.ready = place(phone ? W : C.thin, n, phone ? mid : part);
          l.small = phone ? names[j] : Math.min(names[j], C.thin - 4); css(l, '--small', l.small); l.tag.style.removeProperty('--text'); css(l, '--text', l.line.offsetHeight); } }
      order();
    }
    const put = (el, x, y, s) => { el.style.transform = `translate3d(${px(x)},${px(y)},0)${s === undefined ? '' : ` scale(${s.toFixed(4)})`}`; };
    function draw() {
      const p = Math.min(1, pos), o = Math.max(0, pos - 1), g = clamp(o - n1 + 1, 0, 1), m = phone ? ease(0, .94, p) : ease(.1, 1, p), ridge = mix(R0, R1, m), moved = p > .002, main = p > .72 ? (g > 0 && g < 1 ? n1 - 1 + (g > .6) : Math.round(o)) : -1, come = (1 - ease(.04, .74, g)) * far;
      if (moved !== moving) { moving = moved; view.classList.toggle('is-moved', moved); if (moved) { touched = true; if (view.classList.contains('is-start') && pos > .5) { view.querySelector('.view-dawn')?.remove(); view.classList.remove('is-start'); } if (!view.classList.contains('is-start')) view.classList.remove('is-away'); } }
      // the opening goes: its bar fades, its words set behind the ridge
      foot.style.opacity = 1 - ease(0, .3, p); foot.style.visibility = p > .3 ? 'hidden' : ''; put(foot, 0, p * 60);
      put(sinking, 0, ease(0, .46, p) * (phone ? 70 : h1.offsetHeight + W * .054 + 12)); sinking.style.visibility = p > .75 ? 'hidden' : '';
      // the sky. Between the countries the light turns first
      const turn = ease(.1, .74, g), asia = second.id === 'indonesia' ? turn : 1 - turn; skies.style.transform = `scaleY(${(ridge / R0 * (1 + (phone ? 1.5 : .8) * ease(0, .5, g) * (1 - ease(.5, 1, g)))).toFixed(4)})`; dusk.style.transition = g > 0 ? 'none' : ''; dusk.style.opacity = g > 0 ? asia : '';
      for (const l of lands) if (l.light) { l.glow = Math.max(0, 1 - Math.abs(o - l.k)); l.light.style.opacity = l.glow; }
      if (main !== open || (g > 0 && g < 1)) { let c = sands.morocco.map((v, q) => mix(v, sands.indonesia[q], asia)); for (const l of all) if (l.light) c = c.map((v, q) => mix(v, l.sand[q], l.glow)); ground.style.backgroundColor = `rgb(${c.map(Math.round)})`; }
      if (main !== open) { open = main; for (const l of lands) { l.li.classList.toggle('is-on', l.k === main); l.li.classList.toggle('is-shut', l.k !== main); l.li.classList.toggle('is-later', l.k > main); } view.style.backgroundColor = main >= 0 ? lands[main].top : tops[now]; if (!below) tint.content = view.style.backgroundColor; if (main >= 0) { ask(lands[main]); if ('page' in lands[main].link.dataset) next(lands[main].link);  } feed(); }
      for (const C of [first, second]) { const lead = C === first, n = C.lands.length, o1 = lead ? Math.min(o, n - 1) : Math.max(0, o - n1), i = Math.min(n - 2, Math.floor(o1)), many = C.letters.length - 1;
        // the name comes up behind the ridge, letter by letter, and sets when the country goes
        put(C.name, 0, ridge - R0 + (lead ? 0 : come)); C.letters.forEach((el, x) => { const q = x / many, up = lead ? ease(.3 + .18 * q, .78 + .216 * q, p) * (1 - ease(.1 - .1 * q, .3 - .1 * q, g)) : ease(.5 + .12 * q, .82 + .12 * q, g); put(el, 0, (1 - up) * (C.big + 90)); });
        // where each land begins: the ones seen before stay as a narrow piece, the next one comes over the last
        const gone = (k) => phone && n > 4 ? Math.max(0, k - 3) : 0, spot = (j, k) => j <= k ? Math.max(0, j - gone(k)) * C.thin + (gone(k) ? 18 : 0) : away; C.at = C.lands.map((l) => mix(spot(l.j, i), spot(l.j, i + 1), o1 - i));
        for (const l of C.lands) { const j = l.j, k = l.k, u = Math.max(0, 1 - Math.abs(o1 - j)), t = lead && !j ? m : 1, s = mix(1, mix(l.down, l.up, u), t), X = mix(l.edge, mix(l.ready, l.end, u), t) - s * l.edge;
          // from one country to the next the first land of the second one comes up in front, while the lands of the first go down behind it: there is land on the screen at any moment
          const d = .16 + (n - 1 - j) / (n - 1) * .14, lift = lead ? ease(d, d + .54, g) * far : come, ready = k === Math.floor(o) + 1 && p === 1;
          l.win.style.visibility = ready || (C.at[j] < away - 1 && lift < far - 1) ? '' : 'hidden'; // the next land is made ready outside the screen
          // the village comes a little nearer than the mountains
          if (l.front && !calm) { l.near = -Math.min(1, lead ? p : g) * H * .03; l.front.style.translate = `${px(leanX * -13)} ${px(l.near + leanY * -5)}`; }
          if (phone) { const y = (j ? R1 : ridge) + C.at[j] + lift; put(l.pic, X, y - s * l.line0, s); put(l.tag, 12, k === main ? low1 - 14 + (lead ? lift : 0) : y + C.thin * .5 + 22); const seen = n > 4 && o1 - j > 3 ? Math.max(0, 1 - (o1 - j - 3) * 2.5) : lead || j ? '' : ease(.62, .85, g); l.tag.style.opacity = seen; l.tag.style.visibility = seen === 0 ? 'hidden' : ''; }
          else { l.tag.style.visibility = ''; const v = (j < n - 1 ? Math.min(W, C.at[j + 1]) : W) - C.at[j]; put(l.win, C.at[j], lift); put(l.cut, v - W, 0); put(l.pic, W - v + X, R0 - s * l.line0, s); put(l.tag, C.at[j] + mix(Math.min(14, (C.thin - l.small) / 2), low, u), low1 - low + (lead || k !== main ? lift : 0)); l.tag.style.opacity = j ? '' : lead ? ease(.7, .9, p) : ease(.62, .85, g); } } }
    }
    // the picture leans a little with the mouse: the village most, the mountains less, the words the other way
    if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) {
      const words = pick('.view-words'), ins = all.filter((l) => !l.j).map((l) => l.shot.querySelector('.view-in')); let toX = 0, toY = 0, on = 0;
      const lean = () => { leanX += (toX - leanX) * .07; leanY += (toY - leanY) * .07; for (const el of ins) el.style.translate = `${px(leanX * -7)} ${px(leanY * -3)}`; words.style.translate = `${px(leanX * 6)} ${px(leanY * 3)}`;
        for (const l of all) if (l.front) l.front.style.translate = `${px(leanX * -13)} ${px((l.near || 0) + leanY * -5)}`; on = Math.abs(toX - leanX) + Math.abs(toY - leanY) > .002 ? requestAnimationFrame(lean) : 0; };
      view.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const far = pos > .5 ? 0 : 1; toX = (e.clientX / innerWidth * 2 - 1) * far; toY = (e.clientY / innerHeight * 2 - 1) * far; on ||= requestAnimationFrame(lean); }, { passive: true });
    }
    // the page of an open region is fetched before anybody presses: its text, and its first photo in the kind this window takes
    const next = (link) => { if (!ready || link.done || navigator.connection?.saveData) return; link.done = true; setTimeout(() => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = link.href; document.head.append(l); if (/\.avif/.test(pick('.view-land.is-in img')?.currentSrc)) new Image().src = matchMedia('(max-aspect-ratio:1/1)').matches ? link.dataset.high : link.dataset.wide; }, 600); };
    // ---------- the photos, three at a time, never more than three lands ahead ----------
    let loading = 0;
    function ask(l) { if (l.asked) return; l.asked = true; loading++; const img = l.shot.querySelector('img'); l.shot.classList.add('is-go', 'is-wait'); const come = here(img).then(() => { l.shot.classList.remove('is-wait'); }); Promise.race([come, sleep(8000)]).then(() => { loading--; feed(); }); }
    function feed() { if (!ready) return; const k = Math.max(0, open); const dear = (l) => l.k >= k ? l.k - k : N + k - l.k; for (const l of lands.filter((l) => !l.asked && (l.k < k || l.k <= k + 3)).sort((a, b) => dear(a) - dear(b))) { if (loading > 2) break; ask(l); } }
    // the first three are already fetched while the opening comes up. They are unpacked later, so that nothing disturbs it
    function early() { for (const l of lands.slice(1, 4)) l.shot.querySelector('img').loading = 'eager'; }
    // ---------- the scroll position says which land is open. In between the lands follow the finger, and when it stops the nearest one in that direction opens fully ----------
    function near() { ask(lands[Math.min(N, Math.max(1, Math.round(pos))) - 1]); }
    // a phone that was turned gets photos of the other shape. Until they are there the blurred copy stands there, never a stretched photo
    slim.addEventListener('change', () => { const old = lands.filter((l) => l.asked && l.j); for (const l of old) l.shot.classList.add('is-wait'); setTimeout(() => { for (const l of old) here(l.shot.querySelector('img')).then(() => l.shot.classList.remove('is-wait')); }, 60); });
    const rest = (n) => n ? E[n] + .14 * step : 0;
    const read = (y) => { if (y <= A) return ease(.02, .98, y / A); let i = N; while (i > 1 && y < rest(i)) i--; return i === N ? N : i + clamp((y - rest(i)) / (rest(i + 1) - rest(i)), 0, 1); };
    // one touch, or one push on a touchpad, opens one more region at most, also when the page then runs on by itself. No region is skipped that way
    // (from + shift is the last place that was seen: the browser may already have moved the page when it tells about the wheel)
    let stay = false; const at = () => Math.max(0, scrollY - trip.offsetTop), goal = (y) => stay ? 0 : held ? clamp(read(y - shift), home - reach, home + reach) : read(y - shift);
    const hold = (most) => { const y = from + shift; held = true; reach = most; done = false; if (y > end + 2 && aim > N - .5) { home = N; reach = shift = 0; from = y; return; } home = Math.round(aim); done = !most && home === N; if (Math.abs(read(y - shift) - aim) > .01) { shift = y - rest(home); from = rest(home); } };
    // a strong push near the last land would run past it: the way gets longer for that moment, until the last land is open
    // (used: the push that is running has already opened its land. done: that was the last land, and the push ends there)
    let turned = 0, longer = false, used = false, done = false; const extra = (on) => { if (on !== longer) { longer = on; trip.style.setProperty('--extra', on ? '400vh' : '0px'); } };
    // a soft spring brings the picture to where the page is. From one country to the other it never hurries: that change takes about a second and a half, unless somebody wants to go further
    function move(dt) { const k = 10.5, p0 = pos, v0 = vel, d = pos - aim, e = Math.exp(-k * dt), n = (vel + k * d) * dt; pos = aim + (d + n) * e; vel = (vel - k * n) * e;
      if (p0 >= n1 && p0 <= n1 + 1 && Math.abs(d) < 1.1) { const most = Math.max(.85, Math.abs(v0) * Math.exp(-5 * dt)); if (Math.abs(vel) > most) { vel = Math.sign(vel) * most; pos = p0 + vel * dt; } }
      const more = Math.abs(aim - pos) > .0004 || Math.abs(vel) > .003; if (!more) { pos = aim; vel = 0; } return more; }
    function tick(t) { const dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t; const more = move(dt); draw(); raf = more ? requestAnimationFrame(tick) : 0; }
    const wake = () => { if (calm) { const n = Math.round(aim); if (n !== pos) { pos = n; draw(); } } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const jump = (n) => { home = n; shift = 0; held = false; from = rest(n); if (Math.abs(scrollY - trip.offsetTop - from) > 1) scrollTo({ top: trip.offsetTop + from, behavior: 'instant' }); extra(false); };
    // Several quick flicks in a row move the page further than the picture. A new push puts it back on the open land first: nothing that is seen moves by that, and no flick can run past the last land
    const rebase = () => { const n = Math.round(aim); if (Math.abs(aim - n) < .01 && (longer ? n === N : n < N) && Math.abs(from + shift - rest(n)) > 2) jump(n); };
    // the page is at rest when nothing moved for a moment and two more pictures were drawn without movement. So a page that only stutters does not count as resting
    let beat = 0; const resting = () => { clearTimeout(idle); cancelAnimationFrame(beat); idle = setTimeout(() => { beat = requestAnimationFrame(() => { beat = requestAnimationFrame(settle); }); }, 125); };
    function settle() { if (finger || stay) return resting(); if (scrollY < trip.offsetTop - 2) return; const by = from - rest(home); let n = way > 0 ? Math.ceil(aim - .03) : Math.floor(aim + .03);
      // one turn of the wheel or one press of an arrow key is enough for the next land, in both directions
      if (way > 0 && by > 30 && n <= home) n = home + 1; if (way < 0 && by < -30 && n >= home) n = home - 1; if (held) n = clamp(n, home - reach, home + reach); n = clamp(n, 0, N);
      if (n === N && at() > rest(N) && !longer) { home = n; shift = 0; held = false; used = true; from = at(); aim = n; wake(); return; } if (n !== home) used = true; aim = n; jump(n); wake(); }
    addEventListener('scroll', () => { const y = at(); const by = y - shift - from; if (by * way >= 0) turned = 0; else if ((turned += Math.abs(by)) > 12) { way = -way; turned = 0; } from = y - shift; aim = goal(y); if (held && (home < N || done) && y > end - H * .7) extra(true); resting(); wake(); }, { passive: true });
    addEventListener('touchstart', () => { finger = true; rebase(); hold(1); }, { passive: true });
    for (const type of ['touchend', 'touchcancel']) addEventListener(type, () => { finger = false; resting(); }, { passive: true });
    // a press ends the hold, so a jump that follows goes where it should
    addEventListener('click', () => { held = false; }, true);
    // a press while the page still runs on unseen: the browser only uses it to stop the page. Here it counts all the same
    let ran = -1e4, press = null; addEventListener('scroll', () => { ran = performance.now(); }, { passive: true }); addEventListener('click', () => { press = null; }, true);
    addEventListener('touchstart', (e) => { const q = e.changedTouches[0]; press = performance.now() - ran < 120 && Math.abs(pos - aim) < .05 && (longer || at() <= end + 2) ? { x: q.clientX, y: q.clientY, on: e.target } : null; }, { passive: true });
    addEventListener('touchend', (e) => { const q = e.changedTouches[0], a = press; if (a && Math.hypot(q.clientX - a.x, q.clientY - a.y) < 10) setTimeout(() => { if (press === a) a.on.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: a.x, clientY: a.y })); }, 60); }, { passive: true });
    // the wheel: each new push opens one land. A touchpad goes on for a while after a push and gets weaker: that does not count any more. Somebody who keeps turning gets the next land as soon as this one is open
    // (flow: how strong the push is just now, no matter in how many pieces the browser hands it over. A busy computer hands over one big piece late: that is no new push, so it counts
    // for the whole time that passed. A mouse wheel hands over equal pieces, and each one counts in full. rise: only two strong ones in a row are a new push)
    let spun = -1e4, since = 0, flow = 0, peak = 0, least = 0, size0 = 0, rise = 0;
    addEventListener('wheel', (e) => { const t = e.timeStamp, d = Math.abs(e.deltaY), gap = t - spun; if (!d || e.ctrlKey) return; const fade = Math.exp(-gap / 60); flow = flow * fade + d * (d === size0 || gap < 1 ? 1 : (1 - fade) * 60 / gap); rise = flow > least * 1.7 + 20 ? rise + 1 : 0;
      if (gap > 500 || (gap > 140 && d > 30 && d === size0) || (t - since > 250 && rise > 1) || (t - since > 650 && flow > peak * .6 && Math.abs(pos - aim) < .04)) { since = t; peak = rise = 0; used = false; rebase(); hold(1); } else if (!held) { if (used) hold(0); else { held = true; reach = 1; } }
      if (flow >= peak) peak = least = flow; else least = Math.min(least, flow); size0 = d; spun = t; }, { passive: true });
    const go = (k) => { used = true; aim = k + 1; jump(k + 1); wake(); };
    // the space bar and the page keys go from land to land
    addEventListener('keydown', (e) => { if (!finger) held = false; const on = (list) => e.target.closest?.(list); if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || on('input,textarea,select,[contenteditable]')) return;
      const by = e.key === 'PageDown' ? 1 : e.key === 'PageUp' ? -1 : e.key === ' ' && !on('button') ? (e.shiftKey ? -1 : 1) : 0, n = Math.round(aim) + by; if (!by || n < 0 || n > N || scrollY - trip.offsetTop < -2 || at() > end + 2) return; e.preventDefault(); touched = true; go(n - 1); });
    // coming back to the window is not a press of the Tab key
    let back = false; addEventListener('focus', () => { back = true; setTimeout(() => { back = false; }); });
    for (const l of all) { const words = l.line.textContent;
      l.link.addEventListener('focus', () => { if (!back && l.link.matches(':focus-visible') && l.k !== open) go(l.k); });
      l.link.addEventListener('click', (e) => { const page = 'page' in l.link.dataset; if (page && (e.ctrlKey || e.metaKey || e.shiftKey)) return; const there = l.k === open && Math.abs(pos - aim) <= .1; if (page && there) return; e.preventDefault(); if (l.k !== open) return go(l.k); if (!there) return; l.line.textContent = said.textContent = view.dataset.soon; clearTimeout(l.quiet); l.quiet = setTimeout(() => { l.line.textContent = words; said.textContent = ''; }, 2200); }); }
    const edge = (l, x) => { const r = l.shot.getBoundingClientRect(), f = clamp((x - r.left) / r.width, 0, .999) * (l.outline.length - 1), i = f | 0; return r.top - view.getBoundingClientRect().top + r.height * mix(l.outline[i], l.outline[i + 1], f - i) / 1000; };
    // pressing a narrow land opens it again, pressing the open one leads to its page
    view.addEventListener('click', (e) => { if (open < 0 || e.target.closest('a,button,header')) return; const box = view.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top; const C = lands[open].C, l = phone ? C.lands.findLast((l) => C.at[l.j] < away - 1 && y >= edge(l, x)) : y > R1 * .92 && C.lands[C.at.findLastIndex((a) => a <= x)]; if (!l) return; if (l.k === open) l.link.click(); else go(l.k); });
    // another window size: the same land stays open
    const fresh = (e) => { const w = W, h = H, l = L, y = from + shift, past = W ? y - rest(N) : 0, under = y - end;
      // Safari reports a new size each time its address bar folds away. When nothing here has changed, nothing is measured
      if (e?.type === 'resize' && W === view.clientWidth && L === view.clientHeight && H === size.offsetHeight && low1 === Math.min(H, innerHeight)) return; measure();
      const q = 3 * l + 5.2 * h, Q = 3 * L + 5.2 * H; // the length of the two scenes after the regions, as in ending.css
      if (w && (w !== W || h !== H)) { if (past > 2) { home = N; shift = 0; held = false; extra(false); from = under > 0 ? end + (under < q ? under * Q / q : under - q + Q) : Math.min(end, rest(N) + past); scrollTo({ top: trip.offsetTop + from, behavior: 'instant' }); } else if (aim > 0) jump(Math.round(aim)); } draw(); feed(); };
    addEventListener('resize', fresh); document.fonts.ready.then(fresh); fresh(); from = Math.max(0, scrollY - trip.offsetTop); home = aim = pos = Math.round(goal(from)); draw();
    return { draw, go, read, rest, feed, early, near, sort: () => { order(); open = -2; draw(); }, get moving() { return moving; }, set hold(v) { stay = v; if (!v) { aim = goal(at()); resting(); wake(); } }, place: (v) => { pos = aim = v; vel = 0; draw(); }, get pos() { return pos; }, get aim() { return aim; }, set aim(v) { aim = v; }, move, get lands() { return lands; }, get E() { return E; } };
  })();

  // the page can be opened at a region
  if (asked) { const n = roll.lands.findIndex((l) => l.C.id === asked.land && l.j === asked.j) + 1; if (n) { roll.place(n); roll.go(n - 1); } }
  addEventListener('hashchange', () => { const to = place(location.hash), k = to ? roll.lands.findIndex((l) => l.C.id === to.land && l.j === to.j) : -1; if (k >= 0) roll.go(k); });
  // under this part the page is paper: that shows when a phone's page is pulled up at its end
  new IntersectionObserver(([e]) => { below = !e.isIntersecting; document.documentElement.classList.toggle('is-below', below); tint.content = below ? '#f2efe8' : view.style.backgroundColor || tops[now]; }, { rootMargin: calm ? '-72px 0px 0px' : '-34% 0px 0px' }).observe(document.querySelector('.trip'));
  // after a reload the country that was chosen is still there
  if (now !== 'morocco') { view.classList.replace('is-morocco', 'is-' + now); mark(now); light(now); }
  // The first land comes up almost at once: on a slow line as its blurred copy, which turns sharp on the way
  // (opened further down: the photo of that region comes first)
  if (roll.pos >= 1) { roll.near(); ready = true; roll.feed(); }
  const first = whole(now); Promise.race([first, sleep(6000)]).then(() => { photo('indonesia'); photo('morocco'); roll.early(); });
  Promise.race([Promise.all([document.fonts.ready, first]), sleep(450)]).then(async () => {
    await seen(); await wait(40); view.classList.remove('is-away', 'is-start'); await wait(1900); busy = false; ready = true;
    setTimeout(() => document.querySelector('.view-dawn')?.remove(), 1400); roll.feed();
    if (want !== now) show(want); else if (!calm && !asked) tour();
  });
})();
