/* The projects page: what moves while you scroll. build.mjs puts this into the page. Without it, or with "reduce motion", everything simply stands there. */
(() => {
  'use strict';
  const $ = (s) => [...document.querySelectorAll(s)];
  const countries = $('.country'), links = $('[data-land] a, a[data-land]'), [lands] = $('.lands'), head = document.querySelector('.top');

  // the list of countries: which one is on screen
  let here = '';
  const mark = () => {
    const at = (line) => countries.reduce((found, c) => (c.getBoundingClientRect().top < line ? c : found), countries[0]).id, now = at(innerHeight * .55);
    const under = at(head.offsetHeight + 36); if (lands.dataset.ground !== under) lands.dataset.ground = under; // on phones the list has the colour of the ground it stands on
    if (now === here) return;
    here = now;
    for (const a of links) a.dataset.land === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  };

  addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark();
})();
