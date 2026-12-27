/* Then Plant It, what all project pages share: their short texts, the menu, the quiet motion, and the number of trees in the cart, which is kept in this browser tab only. */
(() => {
  'use strict';
  const words = JSON.parse(document.getElementById('say').textContent), say = (key, fill = {}) => words[key].replace(/\{(\w+)\}/g, (all, k) => fill[k] ?? all);
  const read = () => { try { return JSON.parse(sessionStorage.getItem('tpi-cart')) || []; } catch { return []; } };
  let cart = read();
  const show = () => { const n = cart.reduce((sum, c) => sum + c.quantity, 0), el = document.querySelector('[data-cart]'); if (!el) return; el.hidden = !n; el.parentNode.classList.toggle('has-cart', n > 0); el.textContent = n ? say('inCart', { trees: say(n === 1 ? 'tree' : 'trees', { n: n.toLocaleString('en-US') }) }) : ''; };
  const add = (item) => { const kept = read(); if (kept.length) cart = kept; cart.push(item); try { sessionStorage.setItem('tpi-cart', JSON.stringify(cart)); } catch { /* private mode: the count lasts for this page */ } show(); };
  show(); addEventListener('pageshow', (e) => { if (e.persisted) { const kept = read(); if (kept.length) cart = kept; show(); } });
  window.tpi = { say, cart: { add } };

  const all = (s) => [...document.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, part = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  // with a mouse the page glides (Lenis). Phones and tablets already do so by themselves
  if (!still && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const s = document.createElement('script'); s.src = `/projects/assets/js/lenis.js?v=${document.documentElement.dataset.v}`;
    s.onload = () => { const glide = window.tpi.glide = new window.Lenis({ autoRaf: true, lerp: 0.085 });
      addEventListener('click', (e) => { const a = e.target.closest?.('a[href*="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.origin + a.pathname !== location.origin + location.pathname) return; const to = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (!to) return;
        e.preventDefault(); history.pushState(null, '', a.hash); glide.scrollTo(to, { duration: 1.3, onComplete: () => { to.tabIndex = -1; to.focus({ preventScroll: true }); to.style.outline = 'none'; } }); }); };
    document.head.append(s);
  }
  if (!still) {
    // Pictures in a frame open to the edges. A picture that stands still darkens a little while the next part comes over it. The words of a hadith or a quote light up while they are read
    const stays = all('[data-stay]').map((el) => { const dusk = document.createElement('i'); dusk.className = 'dusk'; dusk.setAttribute('aria-hidden', 'true'); el.firstElementChild.append(dusk); return { el, stage: el.firstElementChild, dusk, deep: el.matches('[data-dark]') || el.querySelector(':scope>[data-dark]') ? 0.5 : 0.14, more: 0 }; });
    // "more": how far the still part goes on under the next one. A part that is taller than the window stands still by its lower edge
    const fit = () => { const over = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--more')) || 0; /* phones: this much of every picture is meant to lie below the window */ for (const s of stays) { s.more = -parseFloat(getComputedStyle(s.el).marginBottom) || 0; if (s.el.matches('.stay')) s.el.style.setProperty('--up', `${Math.min(0, s.more + over - s.stage.offsetHeight)}px`); } };
    const frames = all('[data-frame]'), reads = all('[data-read]').map((el) => [el, el.querySelector('.fill'), el.querySelector('blockquote'), el.closest('.stay')]), near = new Set(); let asked = false;
    const paint = () => { asked = false; const vh = innerHeight;
      for (const el of frames) if (near.has(el)) { const o = part(0.96 * vh, 0.22 * vh, el.getBoundingClientRect().top), v = o * o * (3 - 2 * o); el.style.setProperty('--o', v.toFixed(4)); el.classList.toggle('is-whole', v === 1); }
      for (const s of stays) if (near.has(s.el)) { const next = s.el.getBoundingClientRect().bottom - s.more, gone = next < -vh, /* only when it has left the window: a finger scrolls ahead of the script */ half = next < vh / 2; s.dusk.style.opacity = (part(vh, 0, next) * s.deep).toFixed(3); if (gone !== s.gone || half !== s.half) { s.gone = gone; s.half = half; s.el.classList.toggle('is-under', gone); s.el.classList.toggle('is-half', half); s.el.dispatchEvent(new Event('under')); } }
      for (const [el, fill, quote, host] of reads) if (near.has(el)) { const r = quote.getBoundingClientRect(), from = r.top - el.getBoundingClientRect().top; /* words on a picture that stands still: they go on while the page does */ fill.style.setProperty('--p', (host ? part(0.86 * vh, from - 0.32 * vh, from + host.getBoundingClientRect().top) : part(0.82 * vh, Math.max(0.42 * vh - r.height * 0.75, Math.min(0.3 * vh, 0.88 * vh - r.height)), r.top)).toFixed(4)); } };
    const ask = () => { if (!asked && near.size) { asked = true; requestAnimationFrame(paint); } };
    const watch = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) near.add(e.target); else near.delete(e.target); ask(); }, { rootMargin: '30% 0px' });
    for (const el of new Set([...frames, ...reads.map((r) => r[0]), ...stays.map((s) => s.el)])) watch.observe(el);
    fit(); const grown = new ResizeObserver(() => { fit(); ask(); }); for (const s of stays) grown.observe(s.stage);
    // a phone that is turned stays at the picture it was at. (The scenes of the region page do this themselves)
    const own = stays.filter((s) => s.el.matches('.stay')); let wide = innerWidth, kept = null;
    const keep = () => { if (innerWidth !== wide) return; kept = null; for (const s of own) { const r = s.el.getBoundingClientRect(); if (r.top <= 1 && r.bottom - s.more > innerHeight / 2) kept = { s, k: -r.top / (r.height - s.more) }; } };
    const turn = () => { fit(); if (innerWidth !== wide) { wide = innerWidth; if (kept) { const r = kept.s.el.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + kept.k * (r.height - kept.s.more), behavior: 'instant' }); } } ask(); };
    addEventListener('scroll', () => { keep(); ask(); }, { passive: true }); addEventListener('resize', turn);
    // things that come into their place once, when they are reached. Nobody who walks by keyboard lands on something hidden
    const once = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-in'); once.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
    for (const el of all('.rises,.card,.pop')) once.observe(el);
    addEventListener('focusin', (e) => e.target.closest?.('.rises,.card,.pop')?.classList.add('is-in'));
    // a button on a picture that stands still may lie under the next part already: then the page goes back until it is free
    addEventListener('focusin', (e) => { const s = stays.find((x) => x.el.contains(e.target)); if (s && e.target !== s.el && e.target.matches(':focus-visible')) setTimeout(() => { const next = s.el.getBoundingClientRect().bottom - s.more; if (document.activeElement === e.target && next < e.target.getBoundingClientRect().bottom + 8) scrollBy({ top: next - innerHeight, behavior: 'instant' }); }, 700); });
  } else for (const el of all('[data-frame]')) el.style.setProperty('--o', 1);

  // the menu hovers over the page. Over a photo its words are white, over a light part they are green. A later part of the page always lies over the one before
  const root = document.documentElement, bar = document.querySelector('.top .menu'), sky = document.querySelector('meta[name=theme-color]');
  const parts = document.querySelector('[data-dark]') ? all('main>*,.lands>*,.leave').filter((el) => !el.matches('svg,dialog,script,.lands,.rail')).map((el) => { const dark = el.matches('[data-dark]') ? el : el.querySelector(':scope>[data-dark]'); return { el, dark: Boolean(dark), colour: getComputedStyle(dark || el).backgroundColor }; }) : [];
  let over, asks = false;
  const look = () => { asks = false; const b = bar.getBoundingClientRect(), y = (b.top + b.bottom) / 2; let now = parts[0]; for (const p of parts) { const r = p.el.getBoundingClientRect(); if (r.top <= y && r.bottom > y) now = p; } if (now === over) return; over = now; root.classList.toggle('on-photo', now.dark); sky.content = now.colour; };
  if (parts.length) { const soon = () => { if (!asks) { asks = true; requestAnimationFrame(look); } }; addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon); document.fonts.ready.then(soon); look(); }
  // the menu on phones
  const more = document.querySelector('.menu-more'); if (!more) return;
  const panel = document.getElementById('menu-panel');
  const open = (yes) => { if (yes) root.style.setProperty('--panel', `${panel.offsetHeight}px`); more.setAttribute('aria-expanded', yes); panel.classList.toggle('is-open', yes); root.classList.toggle('has-menu', yes); };
  more.addEventListener('click', () => open(more.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { open(false); more.focus(); } });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu')) open(false); });
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
  panel.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.menu')) open(false); });
})();
