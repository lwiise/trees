/* Then Plant It, what all project pages share: their short texts, and the number of trees in the cart, which is kept in this browser tab only. */
(() => {
  'use strict';
  const words = JSON.parse(document.getElementById('say').textContent), say = (key, fill = {}) => words[key].replace(/\{(\w+)\}/g, (all, k) => fill[k] ?? all);
  const read = () => { try { return JSON.parse(sessionStorage.getItem('tpi-cart')) || []; } catch { return []; } };
  let cart = read();
  const show = () => { const n = cart.reduce((sum, c) => sum + c.quantity, 0), el = document.querySelector('[data-cart]'); if (!el) return; el.hidden = !n; el.parentNode.classList.toggle('has-cart', n > 0); el.textContent = n ? say('inCart', { trees: say(n === 1 ? 'tree' : 'trees', { n: n.toLocaleString('en-US') }) }) : ''; };
  const add = (item) => { const kept = read(); if (kept.length) cart = kept; cart.push(item); try { sessionStorage.setItem('tpi-cart', JSON.stringify(cart)); } catch { /* private mode: the count lasts for this page */ } show(); };
  show(); addEventListener('pageshow', (e) => { if (e.persisted) { const kept = read(); if (kept.length) cart = kept; show(); } });
  window.tpi = { say, cart: { add } };

  // the line under the header once the page has moved
  const below = () => document.documentElement.classList.toggle('is-below', scrollY > 8); addEventListener('scroll', below, { passive: true }); below();
  // the menu on phones
  const more = document.querySelector('.menu-more'); if (!more) return;
  const panel = document.getElementById('menu-panel');
  const open = (yes) => { more.setAttribute('aria-expanded', yes); panel.classList.toggle('is-open', yes); };
  more.addEventListener('click', () => open(more.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { open(false); more.focus(); } });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu')) open(false); });
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
  panel.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.menu')) open(false); });
})();
