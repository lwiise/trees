/* Then Plant It, the project pages. No libraries.
   One reader measures how far each scene has scrolled; each scene only paints from that number.
   Nothing here positions the page, listens to the wheel or changes how scrolling works. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 64rem) and (min-height: 43.75rem)'), tall = matchMedia('(min-height: 34rem)');
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const between = (p, a, b) => clamp((p - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const moving = () => !calm.matches, pinned = () => moving() && wide.matches, held = () => moving() && tall.matches;
  const say = ((words) => (key, fill = {}) => words[key].replace(/\{(\w+)\}/g, (all, k) => fill[k] ?? all))(JSON.parse($('#say').textContent));
  root.classList.toggle('move', moving());

  /* ---------- the scroll reader ---------- */
  const scenes = [], refits = [];
  let asked = false;
  const run = () => {
    asked = false;
    const vh = innerHeight, due = scenes.filter((s) => s.live || s.due).map((s) => [s, s.measure(s.el.getBoundingClientRect(), vh)]);
    for (const [s, p] of due) { s.due = false; if (p !== s.last) { s.last = p; s.paint(p); } }
  };
  const ask = () => { if (!asked) { asked = true; requestAnimationFrame(run); } };
  const near = new IntersectionObserver((list) => {
    for (const e of list) for (const s of scenes) if (s.el === e.target) { s.live = e.isIntersecting; s.due = true; }
    ask();
  }, { rootMargin: '30% 0px' });
  const follow = (el, measure, paint) => { scenes.push({ el, measure, paint, live: false, due: true, last: null }); near.observe(el); };
  const refit = () => { for (const f of refits) f(); for (const s of scenes) { s.last = null; s.due = true; } ask(); };
  addEventListener('scroll', ask, { passive: true });
  let lastWidth = innerWidth, waiting;
  addEventListener('resize', () => { ask(); if (innerWidth !== lastWidth || wide.matches) { lastWidth = innerWidth; clearTimeout(waiting); waiting = setTimeout(refit, 120); } });
  calm.addEventListener('change', () => { root.classList.toggle('move', moving()); refit(); });
  for (const m of [wide, tall]) m.addEventListener('change', refit);
  document.fonts?.ready.then(refit);
  addEventListener('load', refit);
  /* with the Tab key the page jumps straight to the next control: a long smooth scroll would be cut short by the next press */
  addEventListener('keydown', (e) => { if (e.key === 'Tab') root.style.scrollBehavior = 'auto'; });
  addEventListener('pointerdown', () => { root.style.scrollBehavior = ''; }, { passive: true });

  const reading = (r, vh) => clamp((0.85 * vh - r.top) / (0.3 * vh + r.height));
  const stuck = (r, vh) => clamp(-r.top / Math.max(1, r.height - vh));
  const passing = (r, vh) => clamp((vh - r.top) / (vh + r.height));

  /* ---------- quotes fill with colour ---------- */
  for (const fill of $$('[data-fill]')) {
    if (fill.closest('[data-own-pace]')) continue;
    const words = fill.closest('[data-hadith]');
    follow(fill.closest('blockquote,.figures-goal'), reading, (p) => {
      const q = moving() ? p : 1;
      fill.style.setProperty('--p', q.toFixed(4));
      if (words) { words.style.setProperty('--g1', between(q, 0, 0.28)); words.style.setProperty('--g2', between(q, 0.22, 0.42)); words.style.setProperty('--g3', between(q, 0.36, 0.9)); }
    });
  }
  for (const el of $$('[data-pass]')) follow(el, passing, (p) => el.style.setProperty('--p', p.toFixed(4)));

  /* ---------- figures count up once, when they come into view ---------- */
  const count = new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) {
      const el = e.target, to = +el.dataset.up, from = performance.now(); count.unobserve(el);
      const tick = (now) => { const t = clamp((now - from) / 1200); el.textContent = Math.round(to * (1 - (1 - t) ** 3)).toLocaleString('en-US'); if (t < 1) requestAnimationFrame(tick); };
      if (moving()) requestAnimationFrame(tick);
    }
  }, { rootMargin: '0px 0px -15% 0px' });
  for (const el of $$('[data-up]')) count.observe(el);

  /* ---------- opening scene: ten thousand dots, a hundred trees each ---------- */
  const groundScene = $('[data-ground-scene]');
  if (groundScene) {
    const art = $('.ground-art', groundScene), stage = $('.ground-stage', groundScene), intro = $('.ground-intro', groundScene), number = $('.goal-number', groundScene);
    const [, , W, H] = art.getAttribute('viewBox').split(' ').map(Number), dots = [];
    for (const p of $$('path[data-level]', art)) {
      const level = +p.dataset.level;
      for (const m of p.getAttribute('d').matchAll(/M(\d+) (\d+)/g)) dots.push({ x: +m[1], y: +m[2], r: 1.2 + level * 0.21, k: 0.62 * (m[1] / W) + 0.38 * (1 - level / 7) + 0.05 * Math.sin(m[1] * 12.9 + m[2] * 78.2) });
    }
    dots.sort((a, b) => a.k - b.k);
    /* the graphics chip draws the dots, so scrolling stays light on phones. Without WebGL the drawing in the page simply stays. */
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { antialias: false }), field = new Float32Array(dots.length * 4);
    dots.forEach((d, i) => field.set([d.x, d.y, d.r, i / dots.length], i * 4));
    const vec = (h) => `vec3(${[1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).join()})`;
    const ramp = ([a, b, c]) => `(t<.5?mix(${vec(a)},${vec(b)},t*2.):mix(${vec(b)},${vec(c)},t*2.-1.))`;
    /* the dots make room for the words, the way contour lines on a map break around a name */
    const VERTEX = `attribute vec4 dot4;uniform vec4 place,words[2];uniform vec3 view;uniform float lit,shown;varying float t,on,R,D;
float room(vec2 p,vec4 box){return smoothstep(0.,20.,length(max(max(box.xy-p,p-box.zw),0.)));}
void main(){on=clamp((lit-dot4.w)/.042+.5,0.,1.);vec2 p=vec2(dot4.x*place.x-place.y,place.z+dot4.y*place.x);float open=mix(1.,room(p,words[0])*room(p,words[1]),shown),s=dot4.z*place.x*(.86+.44*on+.5*sin(3.14159*on))*view.z*open;
gl_Position=open<.1?vec4(2.,2.,2.,1.):vec4(p.x/view.x*2.-1.,1.-p.y/view.y*2.,0.,1.);R=s*place.w;D=R*2.+2.;gl_PointSize=D;t=dot4.x/${W}.;}`;
    const FRAGMENT = `precision mediump float;varying float t,on,R,D;
void main(){float a=1.-smoothstep(R-.7,R+.7,length(gl_PointCoord-.5)*D);vec3 pale=${ramp(['#D9C6A8', '#C9CDB9', '#A9C6E2'])},full=${ramp(['#8A6246', '#6B996D', '#3F7288'])};gl_FragColor=vec4(mix(pale,full,smoothstep(.2,.5,on))*a,a);}`;
    let set = null, vw = 0, vh = 0, dpr = 1, k = 1, slack = 0, from = 0.17, words = [];
    const start = () => {
      const program = gl.createProgram();
      for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const sh = gl.createShader(type); gl.shaderSource(sh, code); gl.compileShader(sh); gl.attachShader(program, sh); }
      gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { set = null; return; }
      gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, field, gl.STATIC_DRAW);
      const at = gl.getAttribLocation(program, 'dot4'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      set = Object.fromEntries(['place', 'words', 'view', 'lit', 'shown'].map((n) => [n, gl.getUniformLocation(program, n)]));
    };
    if (gl) {
      stage.insertBefore(canvas, art.nextSibling); start();
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); set = null; art.classList.remove('is-drawn'); });
      canvas.addEventListener('webglcontextrestored', () => { start(); refit(); });
    }
    const fit = () => {
      vw = stage.clientWidth; vh = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); if (set) gl.viewport(0, 0, canvas.width, canvas.height);
      k = Math.max(vw / W, (vh * 0.66) / H); slack = W * k - vw;
      /* the goal waits until the title and its buttons have left the screen */
      from = clamp((intro.offsetHeight - 0.035 * innerHeight) / Math.max(1, groundScene.offsetHeight - innerHeight), 0.1, 0.5);
      const at = stage.getBoundingClientRect(), range = document.createRange(), inside = (el) => { range.selectNodeContents(el); return range.getBoundingClientRect(); };
      const digits = inside(number), line = number.getBoundingClientRect(), text = $$('.goal-text,.goal-note', groundScene).map(inside);
      words = [digits.left, line.top, digits.right, line.bottom, Math.min(...text.map((b) => b.left)), Math.min(...text.map((b) => b.top)), Math.max(...text.map((b) => b.right)), Math.max(...text.map((b) => b.bottom))].map((n, i) => n - (i % 2 ? at.top : at.left));
    };
    const paint = (p) => {
      canvas.hidden = !held() || !set; art.classList.toggle('is-drawn', !canvas.hidden);
      if (!held()) { groundScene.style.removeProperty('--goal'); number.style.removeProperty('--p'); return; }
      const part = between(p, from + 0.05, 0.88), pan = slack * smooth(between(p, from + 0.07, 0.88)), shown = between(p, from, from + 0.07);
      groundScene.style.setProperty('--goal', shown.toFixed(3)); number.style.setProperty('--p', part.toFixed(4));
      if (!set) return;
      gl.uniform4f(set.place, k, pan, vh - H * k, dpr); gl.uniform3f(set.view, vw, vh, slack > 40 ? 1.12 : 1); gl.uniform1f(set.lit, part >= 1 ? 2 : part <= 0 ? -1 : part); gl.uniform4fv(set.words, words); gl.uniform1f(set.shown, shown);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, dots.length);
    };
    refits.push(fit); fit(); follow(groundScene, stuck, paint);
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (stage.clientHeight !== vh || stage.clientWidth !== vw) refit(); }).observe(stage);
  }

  /* ---------- country index and cards ---------- */
  const index = $('[data-index]');
  if (index) {
    const lands = $$('.land'), links = $$('a', index);
    follow($('.lands'), (r, vh) => lands.reduce((at, l, i) => (l.getBoundingClientRect().top < vh * 0.45 ? i : at), 0), (at) => {
      index.style.setProperty('--at', at);
      links.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    });
  }
  const rise = new IntersectionObserver((list) => {
    const up = list.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left);
    up.forEach((e, i) => { e.target.style.setProperty('--n', i); e.target.classList.add('is-up'); rise.unobserve(e.target); });
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const c of $$('[data-rise] > *')) { rise.observe(c); c.addEventListener('focusin', () => c.classList.add('is-up')); }

  /* ---------- the hadith whose words become the logo ---------- */
  const origin = $('[data-origin]');
  if (origin) {
    const box = $('.origin-logo', origin), fill = $('[data-fill]', origin), source = $('.source', origin), VW = 686.62, BASE = 126.48;
    const words = ['then', 'plant'].map((n) => ({ el: $(`[data-word="${n}"]`, origin), svg: $(`.o-${n}`, origin) }));
    let clear = 0;
    const fit = () => {
      const b = box.getBoundingClientRect(), k = b.width / VW, range = document.createRange(); range.selectNodeContents(source);
      const line = range.getBoundingClientRect(), foot = [...fill.getClientRects()].at(-1).bottom, at = words.map((w) => w.el.getBoundingClientRect());
      /* on one line of the hadith the words fall from their own places, side by side. From two lines they would cross, so there they come straight down */
      const level = Math.abs(at[0].top - at[1].top) < 4;
      clear = 0;
      words.forEach((w, i) => {
        const art = w.svg.getBBox(), t = at[i];                              // Manrope: ascent 1.066, descent 0.3
        w.s = t.width / (art.width * k); w.ox = art.x * k; w.oy = BASE * k;
        w.dx = level ? t.left - (b.left + w.ox) : 0; w.dy = t.top + t.height * (1.066 / 1.366) - (b.top + w.oy);
        w.svg.style.setProperty('--ox', `${w.ox}px`); w.svg.style.setProperty('--oy', `${w.oy}px`);
        /* nothing lies over the hadith or its source: both words stay unseen until both are below them */
        for (let q = 0; q < 1; q += 0.01) {
          const e = smooth(q), z = k * mix(w.s, 1, e), base = b.top + w.oy + (1 - e) * w.dy, top = base - (BASE - art.y) * z, bottom = base + (art.y + art.height - BASE) * z;
          if (top < foot || (top < line.bottom && bottom > line.top && b.left + w.ox + (1 - e) * w.dx < line.right + 12)) clear = Math.max(clear, q + 0.01);
        }
      });
    };
    refits.push(fit); fit();
    /* the section holds still: the hadith is read first, then its words come down as the logo and the sapling grows */
    follow(origin, (r, vh) => clamp(-r.top / Math.max(1, r.height - vh), -1, 1), (p) => {
      const still = !held(), q = still ? 1 : between(p, 0.34, 0.68), e = smooth(q), grow = still ? 1 : smooth(between(p, 0.62, 0.86));
      fill.style.setProperty('--p', still ? 1 : between(p, -0.22, 0.32).toFixed(4));
      for (const w of words) {
        w.svg.style.transform = q >= 1 ? 'none' : `translate(${(1 - e) * w.dx}px, ${(1 - e) * w.dy}px) scale(${mix(w.s, 1, e)})`;
        w.svg.style.opacity = still ? 1 : between(q, clear, Math.min(1, clear + 0.1)).toFixed(3);
      }
      origin.style.setProperty('--grow', grow.toFixed(4)); origin.classList.toggle('is-grown', grow > 0.4);
    });
  }

  /* ---------- three chapters that change as you scroll ---------- */
  const goTo = (scene, i, n) => { const r = scene.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * ((i + 0.5) / n), behavior: moving() ? 'smooth' : 'auto' }); };
  const stepper = (scene, n, items, on, onStep) => {
    follow(scene, (r, vh) => (on() ? Math.min(n - 1, Math.floor(stuck(r, vh) * n)) : -1), (at) => {
      if (at >= 0) items.forEach((el, i) => { el.classList.toggle('is-on', i === at); el.classList.toggle('is-past', i < at); });
      onStep(at);
    });
  };
  const steps = $('[data-steps]');
  if (steps) {
    const items = $$('.step', steps), n = items.length, buttons = $$('.step-btn', steps), names = $$('.step-name', steps), texts = $$('.step-text', steps);
    const on = () => steps.classList.contains('is-scene');
    const fit = () => {
      /* wide windows: one pinned scene, as long as every text has room under the three names */
      steps.classList.remove('is-stack'); steps.classList.toggle('is-scene', pinned());
      if (on()) {
        const size = parseFloat(getComputedStyle(names[0]).fontSize), end = names[0].offsetTop + size * (1.55 * (n - 1) + 1.3);
        if (texts.some((t) => t.offsetTop + parseFloat(getComputedStyle(t).paddingTop) < end)) steps.classList.remove('is-scene');
      }
      /* otherwise cards that stack up, as long as each one fits between the header and the bar */
      if (!on() && moving()) {
        const rem = parseFloat(getComputedStyle(root).fontSize), room = innerHeight - $('.top').offsetHeight - ($('[data-bar]')?.offsetHeight || 0);
        steps.classList.toggle('is-stack', items.every((el, i) => el.offsetHeight + rem * (0.75 + 0.55 * i) <= room));
      }
    };
    refits.push(fit); fit();
    stepper(steps, n, items, on, (at) => { steps.style.setProperty('--a', Math.max(0, at)); buttons.forEach((b, i) => b.setAttribute('aria-current', i === at ? 'step' : 'false')); });
    buttons.forEach((b, i) => b.addEventListener('click', () => goTo(steps, i, n)));
  }

  /* ---------- map: country, region, planting areas ---------- */
  const map = $('[data-map]');
  if (map) {
    const items = $$('.where-step', map), n = items.length, buttons = $$('.where-btn', map), frame = $('.where-map', map), cx = +map.dataset.cx, cy = +map.dataset.cy, zoom = +map.dataset.zoom;
    const show = (at) => { map.dataset.at = at; items.forEach((el, i) => el.classList.toggle('is-on', i === at)); buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === at)); };
    const fit = () => {
      const w = frame.clientWidth, h = frame.clientHeight, f = Math.min(w / 1122, h / 422), c = Math.max(w / 1122, h / 841.5);
      const x = w / 2 + (cx - 561) * f, y = h / 2 + (cy - 211) * f, set = (k, v) => frame.style.setProperty(k, v);
      set('--fx', `${x}px`); set('--fy', `${y}px`); set('--nx', `${x - w / 2}px`); set('--ny', `${y - h / 2}px`); set('--k', (zoom * c) / f);
    };
    refits.push(fit); fit(); show(moving() ? 0 : n - 1);
    stepper(map, n, [], pinned, (at) => { if (at >= 0) show(at); });
    buttons.forEach((b, i) => b.addEventListener('click', () => (pinned() ? goTo(map, i, n) : show(i))));
  }

  /* ---------- gallery: one full picture settles into the mosaic ---------- */
  const gallery = $('[data-gallery]');
  if (gallery) {
    const stage = $('.gallery-stage', gallery), first = $('.tile-a', gallery); let opener, g;
    const fit = () => {
      if (!pinned()) { opener?.remove(); opener = null; return; }
      if (!opener) {
        opener = document.createElement('div'); opener.className = 'opener'; opener.setAttribute('aria-hidden', 'true');
        const pic = $('picture', first).cloneNode(true); $('img', pic).alt = ''; $('img', pic).loading = 'eager'; opener.append(pic); stage.append(opener);
        opener.addEventListener('click', () => $('.tile-btn', first).click());
      }
      const s = stage.getBoundingClientRect(), t = first.getBoundingClientRect();
      g = { W: s.width, H: s.height, x: t.left - s.left, y: t.top - s.top, w: t.width, h: t.height };
    };
    refits.push(fit); fit();
    follow(gallery, (r, vh) => (pinned() ? stuck(r, vh) : 2 + clamp((vh - r.top) / (vh * 0.75))), (p) => {
      /* until the wall has settled, a click anywhere means the big picture */
      stage.classList.toggle('is-open', !opener || p >= 0.78);
      if (!opener) { first.style.setProperty('--p', moving() ? smooth(p - 2).toFixed(4) : 1); stage.style.removeProperty('--rest'); return; }
      const e = smooth(between(p, 0.12, 0.8)), S = mix(1, Math.max(g.w / g.W, g.h / g.H), e), w = mix(g.W, g.w, e), h = mix(g.H, g.h, e), set = (k, v) => opener.style.setProperty(k, v);
      set('--s', S); set('--tx', mix(0, g.x, e) + w / 2 - (S * g.W) / 2); set('--ty', mix(0, g.y, e) + h / 2 - (S * g.H) / 2);
      set('--cx', (g.W - w / S) / 2); set('--cy', (g.H - h / S) / 2); set('--r', (24 * between(e, 0, 0.3)) / S);
      opener.style.opacity = e >= 1 ? 0 : 1; stage.style.setProperty('--rest', between(e, 0.4, 0.95).toFixed(3));
    });
    /* a tile reached with the keyboard brings the settled wall into view */
    stage.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && pinned() && scenes.find((x) => x.el === gallery).last < 0.8) scrollTo({ top: scrollY + gallery.getBoundingClientRect().top + (gallery.offsetHeight - innerHeight) * 0.9 }); });
  }

  /* ---------- enlarged photos ---------- */
  const light = $('[data-light]');
  if (light) {
    const shots = $$('[data-shot]'), img = $('[data-light-img]', light), caption = $('[data-light-caption]', light), number = $('[data-light-n]', light), label = $('[data-light-mark]', light), figure = $('figure', light); let at = 0, from;
    const zoomed = () => Boolean(window.visualViewport && visualViewport.scale > 1.05);
    const show = (i) => {
      at = (i + shots.length) % shots.length; const b = shots[at];
      img.onerror = () => { img.onerror = null; img.src = b.dataset.fallback; };
      img.src = b.dataset.full; img.alt = $('img', b).alt; if (label) label.hidden = !('standIn' in b.dataset);
      caption.textContent = b.dataset.caption; number.textContent = say('photo', { n: at + 1, total: shots.length });
    };
    shots.forEach((b, i) => b.addEventListener('click', () => { from = b; show(i); light.showModal(); try { history.pushState({ photo: true }, ''); } catch { /* the Back button then simply leaves the page */ } root.style.overflow = 'hidden'; }));
    $('[data-prev]', light).addEventListener('click', () => show(at - 1)); $('[data-next]', light).addEventListener('click', () => show(at + 1)); $('[data-close]', light).addEventListener('click', () => light.close());
    light.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
    let x0 = null, y0 = 0;
    /* a swipe turns the page, except on a photo that is zoomed in: there it moves the photo */
    light.addEventListener('pointerdown', (e) => { x0 = null; if (e.pointerType !== 'mouse' && e.isPrimary && !zoomed()) { x0 = e.clientX; y0 = e.clientY; } });
    window.visualViewport?.addEventListener('resize', () => { figure.style.touchAction = zoomed() ? 'auto' : ''; });
    light.addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(at + (dx < 0 ? 1 : -1)); });
    light.addEventListener('pointercancel', () => { x0 = null; });
    addEventListener('popstate', () => { if (light.open) light.close(); });
    light.addEventListener('close', () => { root.style.overflow = ''; if (history.state?.photo) history.back(); from?.focus({ preventScroll: true }); });
  }

  /* ---------- cart: kept in this browser tab only ---------- */
  const store = { get() { try { return JSON.parse(sessionStorage.getItem('tpi-cart')) || []; } catch { return []; } }, set(v) { try { sessionStorage.setItem('tpi-cart', JSON.stringify(v)); } catch { /* private mode: the count lasts for this page */ } } };
  const trees = (n) => say(n === 1 ? 'tree' : 'trees', { n: n.toLocaleString('en-US') });
  let cart = store.get();
  const showCart = () => { const n = cart.reduce((a, c) => a + c.quantity, 0), el = $('[data-cart]'); if (el) { el.hidden = !n; el.parentNode.classList.toggle('has-cart', n > 0); el.textContent = n ? say('inCart', { trees: trees(n) }) : ''; } };
  showCart();
  addEventListener('pageshow', (e) => { if (e.persisted) { const kept = store.get(); if (kept.length) cart = kept; showCart(); } });

  /* ---------- plant trees here ---------- */
  const form = $('[data-plant]');
  if (form) {
    const qty = $('#qty', form), less = $('[data-less]', form), more = $('[data-more]', form), summary = $('[data-summary]', form), total = $('[data-total]', form), done = $('[data-done]', form);
    const plot = $$('.plot-art circle', form), gift = $('[data-gift]', form), bar = $('[data-bar]'), link = $('[data-bar-link]'), noPrice = total.innerHTML, MAX = 9999;
    const money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: form.dataset.currency, ...(Number.isInteger(n) ? { maximumFractionDigits: 0 } : {}) }).format(n);
    const amount = () => clamp(parseInt(qty.value.replace(/[,\s]/g, ''), 10) || 1, 1, MAX), species = () => $('[name=species]:checked', form), isGift = () => $('[name=for]:checked', form).value === 'gift';
    const flag = (id, input, text) => { const p = $(`#${id}`); p.textContent = text; p.hidden = !text; for (const el of [input].flat()) { if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); } };
    const update = () => {
      const n = amount(), s = species(), price = s && s.dataset.price;
      plot.forEach((c, i) => { c.style.transitionDelay = `${Math.min(i * 12, 300)}ms`; c.classList.toggle('is-tree', i < n); });
      summary.textContent = s ? `${say('chosen', { trees: trees(n), species: s.value })}${n > plot.length ? ` ${say('plotFirst', { max: plot.length })}` : ''}` : say('choose', { trees: trees(n) });
      if (price) total.textContent = money(price * n); else total.innerHTML = !s && form.dataset.currency ? '–' : noPrice;
      less.disabled = n <= 1; more.disabled = n >= MAX;
      link.textContent = s ? say('addFromBar', { trees: trees(n) }) : say('plantHere'); place();
    };
    const change = (d) => { qty.value = clamp(amount() + d, 1, MAX); done.textContent = ''; update(); };
    less.addEventListener('click', () => change(-1)); more.addEventListener('click', () => change(1));
    qty.addEventListener('input', update); qty.addEventListener('blur', () => { qty.value = amount(); update(); });
    form.addEventListener('change', (e) => {
      if (e.target.name === 'species') flag('species-error', $$('[name=species]', form), '');
      if (e.target.name === 'for') gift.classList.toggle('is-open', isGift());
      done.textContent = ''; update();
    });
    form.to.addEventListener('input', () => { if (form.to.value.trim()) flag('to-error', form.to, ''); });
    const add = () => {
      const s = species(), missing = !s, noName = isGift() && !form.to.value.trim();
      flag('species-error', $$('[name=species]', form), missing ? say('needSpecies') : ''); flag('to-error', form.to, noName ? say('needName') : '');
      if (missing || noName) { (missing ? $('[name=species]', form) : form.to).focus(); return; }
      const n = amount(), kept = store.get(); if (kept.length) cart = kept;
      cart.push({ species: s.value, quantity: n, gift: isGift() }); store.set(cart); showCart();
      done.textContent = say(isGift() ? 'addedGift' : 'added', { trees: trees(n), species: s.value, name: form.to.value.trim() });
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); add(); });
    link.addEventListener('click', (e) => { if (species()) { e.preventDefault(); add(); if ($('.error:not([hidden])', form) === null) $('.plot', form).scrollIntoView({ block: 'center', behavior: moving() ? 'smooth' : 'auto' }); } });
    /* the slim bar on phones: after the hero, never over the hadith, a field, or the form's own button.
       Inside the form it stays away until a species is chosen, because only then it has something new to say. */
    const hide = new Set(['hero']);
    function place() { bar.classList.toggle('is-away', [...hide].some((n) => n !== 'plant' || !species())); }
    gift.classList.toggle('is-open', isGift()); update(); bar.hidden = false;
    const watch = (el, name, margin) => el && new IntersectionObserver(([e]) => { if (e.isIntersecting) hide.add(name); else hide.delete(name); place(); }, { rootMargin: margin }).observe(el);
    watch($('.hero-front'), 'front', '0px'); watch(form, 'plant', '-25% 0px -25% 0px'); watch($('.facts'), 'hero', '0px 0px -20% 0px'); watch($('.hadith'), 'hadith', '-25% 0px 0px 0px'); watch($('[data-add]', form), 'button', '0px');
    document.addEventListener('focusin', (e) => { if (e.target.matches('input:not([type=radio]),textarea')) { hide.add('field'); place(); } });
    document.addEventListener('focusout', () => { hide.delete('field'); place(); });
  }

  ask();
})();
