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
})();
