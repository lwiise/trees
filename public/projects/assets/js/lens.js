/* Then Plant It: glass that bends what lies behind it, like a real lens. For every element with data-lens="<width of the bent edge> <strength> <blur>".
   Chrome, Edge and most Android browsers can do it with an SVG filter. All other browsers keep the frosted glass of the stylesheet. */
(() => {
  'use strict';
  const all = [...document.querySelectorAll('[data-lens]')];
  if (!all.length || !navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium') || matchMedia('(prefers-reduced-transparency:reduce)').matches) return;
  const NS = 'http://www.w3.org/2000/svg', make = (name, on, parent) => { const el = document.createElementNS(NS, name); for (const k in on) el.setAttribute(k, on[k]); parent?.append(el); return el; };
  const svg = make('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute;pointer-events:none' }, document.body);
  // the map says for every point how far the glass bends the light there: not at all in the middle, more and more towards the rounded edge
  const draw = (w, h, r, bevel) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h), a = w / 2 - r, b = h / 2 - r;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const X = x + .5 - w / 2, Y = y + .5 - h / 2, qx = Math.abs(X) - a, qy = Math.abs(Y) - b, mx = Math.max(qx, 0), my = Math.max(qy, 0), l = Math.hypot(mx, my), deep = r - l - Math.min(Math.max(qx, qy), 0);
      const f = deep >= bevel ? 0 : (1 - Math.max(0, deep) / bevel) ** 2.1; let nx = 0, ny = 0; if (f) { if (l) { nx = mx / l * Math.sign(X); ny = my / l * Math.sign(Y); } else if (qx > qy) nx = Math.sign(X); else ny = Math.sign(Y); }
      d.data[i] = 127.5 - nx * f * 127.5; d.data[i + 1] = 127.5 - ny * f * 127.5; d.data[i + 2] = 128; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0); return c.toDataURL();
  };
  all.forEach((el, n) => {
    const [bevel, strength, blur] = el.dataset.lens.split(' ').map(Number), id = `lens-${n}`, f = make('filter', { id, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, svg);
    const map = make('feImage', { preserveAspectRatio: 'none', result: 'map' }, f);
    // red, green and blue are bent a little differently: that gives the fine edge of colour real glass has
    const only = ['1 0 0 0 0 0 0 0 0 0 0 0 0 0 0', '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0', '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0'];
    only.forEach((m, k) => { make('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: strength * 2 * [1.08, 1, .92][k], xChannelSelector: 'R', yChannelSelector: 'G', result: `bent${k}` }, f); make('feColorMatrix', { in: `bent${k}`, values: `${m} 0 0 0 1 0`, result: `c${k}` }, f); });
    make('feBlend', { in: 'c0', in2: 'c1', mode: 'screen', result: 'c01' }, f); make('feBlend', { in: 'c01', in2: 'c2', mode: 'screen' }, f);
    let size = '';
    const fit = () => { const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || size === w + 'x' + h) return; size = w + 'x' + h; const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
      for (const e of [f, map]) for (const [k, v] of [['x', 0], ['y', 0], ['width', w], ['height', h]]) e.setAttribute(k, v);
      map.setAttribute('href', draw(w, h, r, bevel)); el.style.backdropFilter = `blur(${blur}px) url(#${id}) saturate(1.4)`; el.classList.add('has-lens'); };
    new ResizeObserver(fit).observe(el);
  });
})();
