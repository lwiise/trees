/* The projects page: what moves while you scroll. build.mjs puts this into the page. Without it, or with "reduce motion", everything simply stands there. */
(() => {
  'use strict';
  const $ = (s) => [...document.querySelectorAll(s)], root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
  const countries = $('.country'), lands = document.querySelector('.lands'), links = $('[data-land] a, a[data-land]');

  // cards and names come in once, when they are reached
  const seen = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-in'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -9% 0px' });
  for (const el of $('.card, .country-name')) seen.observe(el);
  // whoever walks through the page by keyboard never lands on something that is still hidden
  addEventListener('focusin', (e) => e.target.closest?.('.card')?.classList.add('is-in'));

  // the list of countries: which one is on screen
  let here = '';
  const bar = document.querySelector('meta[name=theme-color]'), colours = { morocco: '#ffd3a6', indonesia: '#b4e8ea' };
  const mark = () => {
    const line = innerHeight * .55, now = countries.reduce((found, c) => (c.getBoundingClientRect().top < line ? c : found), countries[0]).id, box = lands.getBoundingClientRect();
    root.classList.toggle('in-lands', box.top < innerHeight * .3 && box.bottom > innerHeight * .3);
    root.classList.toggle('in-regions', box.top < innerHeight * .3 && box.bottom > innerHeight);
    root.classList.toggle('is-below', scrollY > 40);
    // the bar of a phone's browser takes the colour of the part below it
    const top = countries.filter((c) => c.getBoundingClientRect().top <= 0).pop(), tint = top ? colours[top.id] : '#a9d8fb';
    if (bar.content !== tint) bar.content = tint;
    if (now === here) return;
    here = now;
    for (const a of links) a.dataset.land === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  };

  // parallax: small photos, card photos and the rings move a little slower or faster than the page, and glide to a stop
  let parts = [], tall = innerHeight, at = scrollY, running = 0;
  const measure = () => {
    tall = innerHeight;
    const y = scrollY, list = [];
    const add = (el, box, how) => { const r = box.getBoundingClientRect(); list.push({ el, top: r.top + y, h: r.height, how }); };
    if (!still.matches) {
      for (const el of $('[data-drift]')) add(el, el.parentNode, ((k) => (p, s) => `translate3d(0,${(s * k).toFixed(1)}px,0)`)(+el.dataset.drift));
      for (const el of $('.card-photo img')) add(el, el.closest('.card'), (p) => `translate3d(0,${(p * 5.5).toFixed(2)}%,0)`);
      for (const el of $('.country-rings img')) add(el, el.closest('.country'), (p, s, q) => `translate3d(0,${(p * -7).toFixed(2)}%,0) scale(${(.8 + .26 * q).toFixed(4)})`);
    } else for (const el of $('[data-drift], .card-photo img, .country-rings img')) el.style.transform = '';
    parts = list; draw();
  };
  const draw = () => {
    for (const q of parts) {
      const near = at + tall - q.top;
      if (near < -300 || at > q.top + q.h + 300) continue;
      const p = Math.max(-1, Math.min(1, 2 * near / (tall + q.h) - 1));
      q.el.style.transform = q.how(p, at, Math.max(0, Math.min(1, near / (tall * 1.5))));
    }
  };
  const step = () => { const gap = scrollY - at; at = Math.abs(gap) < .4 || Math.abs(gap) > tall * 2 ? scrollY : at + gap * .16; draw(); running = at === scrollY ? 0 : requestAnimationFrame(step); };
  addEventListener('scroll', () => { mark(); if (!running && parts.length) running = requestAnimationFrame(step); }, { passive: true });
  let wide = 0, waiting;
  // a phone's address bar changes the height all the time: only a new width counts there
  addEventListener('resize', () => { mark(); if (innerWidth === wide && matchMedia('(pointer:coarse)').matches) return; wide = innerWidth; clearTimeout(waiting); waiting = setTimeout(measure, 120); });
  still.addEventListener('change', measure);
  new ResizeObserver(() => { clearTimeout(waiting); waiting = setTimeout(measure, 120); }).observe(lands);
  wide = innerWidth; mark(); measure();

  // a region that has no page yet says so
  for (const b of $('button.card-link')) b.addEventListener('click', () => {
    const card = b.closest('.card'), says = card.querySelector('.card-soon');
    for (const o of $('.card.is-told')) if (o !== card) { o.classList.remove('is-told'); o.querySelector('.card-soon').textContent = ''; }
    says.textContent = says.dataset.say; card.classList.add('is-told');
    clearTimeout(card.later); card.later = setTimeout(() => { card.classList.remove('is-told'); says.textContent = ''; }, 3200);
  });

  // the menu on phones
  const more = document.querySelector('.menu-more'), panel = document.getElementById('menu-panel');
  const show = (open) => { more.setAttribute('aria-expanded', open); panel.classList.toggle('is-open', open); };
  more.addEventListener('click', () => show(more.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { show(false); more.focus(); } });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu')) show(false); });
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) show(false); });
  panel.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.menu')) show(false); });
})();
