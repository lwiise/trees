/* A photo that does not arrive is asked for again, a little later each time, and from the third time in the older format (WebP).
   build.mjs puts this into the head of every project page, before the first photo. */
(() => {
  'use strict';
  const ask = (img) => { if (img.asked > 2) for (const s of img.parentNode.querySelectorAll('source[type="image/avif"]')) s.remove(); if (img.isConnected) img.src = img.getAttribute('src'); };
  addEventListener('error', (e) => { const img = e.target; if (img.tagName !== 'IMG' || !img.isConnected) return; img.classList.add('is-lost'); if ((img.asked = (img.asked || 0) + 1) > 9) return; setTimeout(ask, Math.min(12000, 300 * 2 ** (img.asked - 1)), img); }, true);
  // where a photo has clear parts, its blurred copy goes as soon as the photo is there
  addEventListener('load', (e) => { const img = e.target; if (img.tagName !== 'IMG') return; img.classList.remove('is-lost'); img.decode().catch(() => {}).then(() => img.classList.add('is-in')); }, true);
  addEventListener('online', () => { for (const img of document.images) if (img.complete && img.currentSrc && !img.naturalWidth) { img.asked = 0; ask(img); } });
})();
// a script that does not come is asked for again, too. When one that the page cannot do without never comes, the page is shown plain, with everything on it
window.retry = (was) => { const n = (was.n || 0) + 1, need = 'need' in was.dataset; if (n > 4) { if (need) document.documentElement.classList.remove('js'); return; }
  setTimeout(() => { const s = document.createElement('script'); s.n = n; if (need) s.dataset.need = ''; s.onerror = () => retry(s); s.src = `${was.src.replace(/&again=.*/, '')}&again=${n}`; document.head.append(s); }, 500 * n); };
