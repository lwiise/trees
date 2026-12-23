/* The opening of the projects page: one sky, two countries.
   build.mjs puts this script into the page, right after the opening itself, so it starts at once and waits for nothing else. */
(() => {
  'use strict';
  const root = document.documentElement, view = document.querySelector('[data-view]'), bar = view.querySelector('.view-bar'), buttons = [...bar.querySelectorAll('button')];
  const tint = document.querySelector('meta[name=theme-color]'), paper = tint.content, blue = { morocco: '#53a2ef', indonesia: '#3d9cf0' };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let now = view.dataset.sky, want = now, busy = true, touched = false, below = false;

  const sleep = (ms) => new Promise((done) => setTimeout(done, ms)), wait = (ms) => sleep(calm ? 0 : ms);
  const seen = async () => { while (document.hidden) await sleep(300); };
  /* a photo gets at most 4 seconds, then the page goes on. A photo that cannot be loaded leaves only the sky and the words */
  const photo = (country) => { const img = view.querySelector(`.view-land.${country} img`); return Promise.race([img.decode().catch(() => { if (img.complete && !img.naturalWidth) img.parentElement.style.display = 'none'; }), sleep(4000)]); };
  const light = (country) => { view.dataset.sky = country; if (!below) tint.content = blue[country]; };

  async function show(country) {
    want = country; bar.classList.toggle('is-second', country !== buttons[0].dataset.country);
    for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.country === country);
    if (busy || country === now) return;
    busy = true;
    await photo(country); light(want); view.classList.add('is-away'); await wait(900);
    view.classList.replace(`is-${now}`, `is-${want}`); now = want; light(now); await wait(80);
    view.classList.remove('is-away'); await wait(700);
    busy = false; if (want !== now) await show(want);
  }
  for (const b of buttons) b.addEventListener('click', () => { touched = true; show(b.dataset.country); });

  /* the other country shows itself once, then the first one comes back. A press on a button ends that, and so does scrolling on */
  async function tour() {
    await wait(5800); await seen(); if (touched || scrollY > innerHeight / 4) return; await show('indonesia');
    await wait(5800); await seen(); if (!touched) await show('morocco');
  }

  /* the colour behind a phone's clock: the sky while the opening is there, the page's own colour after it */
  new IntersectionObserver(([e]) => { below = !e.isIntersecting; root.classList.toggle('is-below', below); tint.content = below ? paper : blue[view.dataset.sky]; }, { rootMargin: '-72px 0px 0px' }).observe(view);

  Promise.race([Promise.all([document.fonts.ready, photo('morocco')]), sleep(4000)]).then(async () => {
    await seen(); await wait(200); view.classList.remove('is-away', 'is-start'); await wait(1900); busy = false;
    setTimeout(() => view.querySelector('.view-dawn').remove(), 1400);
    if (want !== now) show(want); else if (!calm) tour();
  });
})();
