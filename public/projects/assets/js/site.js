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
    s.onload = () => { const glide = window.tpi.glide = new window.Lenis({ autoRaf: true, lerp: 0.11 });
      addEventListener('click', (e) => { const a = e.target.closest?.('a[href*="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.origin + a.pathname !== location.origin + location.pathname) return; const to = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (!to) return;
        e.preventDefault(); history.pushState(null, '', a.hash); glide.scrollTo(to, { duration: 1.3, onComplete: () => { to.tabIndex = -1; to.focus({ preventScroll: true }); to.style.outline = 'none'; } }); }); };
    document.head.append(s);
  }
  if (!still) {
    // pictures in a frame open to the edges, and the words of a hadith or a quote light up while they are read
    const frames = all('[data-frame]'), reads = all('[data-read]').map((el) => [el, el.querySelector('.fill'), el.querySelector('blockquote')]), near = new Set(); let asked = false;
    const paint = () => { asked = false; const vh = innerHeight;
      for (const el of frames) if (near.has(el)) { const from = Number(el.dataset.frame) || 0.75; el.style.setProperty('--o', part(from * vh, (from - 0.42) * vh, el.getBoundingClientRect().top).toFixed(4)); }
      for (const [el, fill, quote] of reads) if (near.has(el)) { const r = quote.getBoundingClientRect(); fill.style.setProperty('--p', part(0.82 * vh, Math.max(0.42 * vh - r.height * 0.75, Math.min(0.3 * vh, 0.88 * vh - r.height)), r.top).toFixed(4)); } };
    const ask = () => { if (!asked && near.size) { asked = true; requestAnimationFrame(paint); } };
    const watch = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) near.add(e.target); else near.delete(e.target); ask(); }, { rootMargin: '30% 0px' });
    for (const el of [...frames, ...reads.map((r) => r[0])]) watch.observe(el);
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    // things that rise into their place once, when they are reached. Nobody who walks by keyboard lands on something hidden
    const once = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-in'); once.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
    for (const el of all('.rises,.card')) once.observe(el);
    addEventListener('focusin', (e) => e.target.closest?.('.rises,.card')?.classList.add('is-in'));
  } else for (const el of all('[data-frame]')) el.style.setProperty('--o', 1);

  // over the photo of an opening the header is clear. It becomes white as soon as the first words reach it
  const words1 = document.querySelector('[data-words]'), head = document.querySelector('.top'), sky = document.querySelector('meta[name=theme-color]'), clear = sky.content; let line = 8, under;
  const below = () => { const now = scrollY > line; if (now === under) return; under = now; document.documentElement.classList.toggle('is-below', now); if (words1) sky.content = now ? '#ffffff' : clear; };
  const lineUp = () => { if (words1) line = Math.max(8, words1.getBoundingClientRect().top + scrollY - head.offsetHeight - 12); below(); };
  addEventListener('scroll', below, { passive: true }); addEventListener('resize', lineUp); document.fonts.ready.then(lineUp); lineUp();
  // the menu on phones
  const more = document.querySelector('.menu-more'); if (!more) return;
  const panel = document.getElementById('menu-panel');
  const open = (yes) => { more.setAttribute('aria-expanded', yes); panel.classList.toggle('is-open', yes); document.documentElement.classList.toggle('has-menu', yes); };
  more.addEventListener('click', () => open(more.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { open(false); more.focus(); } });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu')) open(false); });
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
  panel.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.menu')) open(false); });
})();
