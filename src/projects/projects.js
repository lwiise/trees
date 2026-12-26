/* The projects page: what moves while you scroll. build.mjs puts this into the page. Without it, or with "reduce motion", everything simply stands there. */
(() => {
  'use strict';
  const $ = (s) => [...document.querySelectorAll(s)], root = document.documentElement;
  const countries = $('.country'), lands = document.querySelector('.lands'), links = $('[data-land] a, a[data-land]');

  // cards and names come in once, when they are reached
  const seen = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-in'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -9% 0px' });
  for (const el of $('.card, .country-name')) seen.observe(el);
  // whoever walks through the page by keyboard never lands on something that is still hidden
  addEventListener('focusin', (e) => e.target.closest?.('.card')?.classList.add('is-in'));

  // the list of countries: which one is on screen
  let here = '';
  const mark = () => {
    const line = innerHeight * .55, now = countries.reduce((found, c) => (c.getBoundingClientRect().top < line ? c : found), countries[0]).id, box = lands.getBoundingClientRect();
    root.classList.toggle('in-lands', box.top < innerHeight * .3 && box.bottom > innerHeight * .3);
    root.classList.toggle('in-regions', box.top < innerHeight * .3 && box.bottom > innerHeight);
      if (now === here) return;
    here = now;
    for (const a of links) a.dataset.land === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  };

  addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark();

  // a region that has no page yet says so
  for (const b of $('button.card-link')) b.addEventListener('click', () => {
    const card = b.closest('.card'), says = card.querySelector('.card-soon');
    for (const o of $('.card.is-told')) if (o !== card) { o.classList.remove('is-told'); o.querySelector('.card-soon').textContent = ''; }
    says.textContent = says.dataset.say; card.classList.add('is-told');
    clearTimeout(card.later); card.later = setTimeout(() => { card.classList.remove('is-told'); says.textContent = ''; }, 3200);
  });

})();
