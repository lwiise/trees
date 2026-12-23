// Writes the project pages into public/projects from content.mjs.
// Runs by itself before `npm run dev` and `npm run build`. By hand: npm run projects
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { terrain, mapDots, contains, path, rng } from './dots.mjs';
import { site, menu, countries, projects, pages, ui, showMarks } from './content.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../../public/projects');
const home = '/projects/', assets = `${home}assets/`;
const read = (p) => readFileSync(join(here, p), 'utf8');
const sizes = JSON.parse(read('data/photos.json')), views = JSON.parse(read('data/views.json'));

/* ---------- small helpers ---------- */
const fail = (message) => { throw new Error(message); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isTodo = (v) => v !== null && typeof v === 'object' && 'todo' in v;
const plain = (v) => (isTodo(v) ? v.todo : String(v ?? ''));
const text = (v) => (!isTodo(v) ? esc(plain(v)) : showMarks ? `<span class="todo">${esc(v.todo)}</span>` : v.marksOnly ? '' : esc(v.todo));
const para = (v, cls = '') => { const t = text(v); return t ? `<p${cls ? ` class="${cls}"` : ''}>${t}</p>` : ''; };
const put = (words, fill) => words.replace(/\{(\w+)\}/g, (all, k) => fill[k] ?? all);
const num = (n) => n.toLocaleString('en-US');
const money = (n, currency) => new Intl.NumberFormat('en-US', { style: 'currency', currency, ...(Number.isInteger(n) ? { maximumFractionDigits: 0 } : {}) }).format(n);
const colour = { soil: '#8A6246', sand: '#CDB28A', water: '#3F7288', sky: '#8DB6DE', olive: '#666A3A', mid: '#6B996D', deep: '#074D43' };
const mark = (label) => (showMarks ? `<span class="mark">${esc(label)}</span>` : '');
const standIn = (p) => (p.standIn ? mark(ui.standIn) : '');
const honorific = (sign) => `<span class="honorific" lang="ar">${sign}</span>`;

const arrow = (dir = 'right') => `<svg class="arrow arrow-${dir}" viewBox="0 0 30 22" aria-hidden="true"><path d="M3 11h0M9 11h0M15 11h0M21 11h0M27 11h0M21.6 5.6h0M21.6 16.4h0M16.2 2h0M16.2 20h0"/></svg>`;
const icon = (name, cls = 'icon') => {
  const src = read(`brand/${name}.svg`), box = src.match(/viewBox="([^"]+)"/)[1];
  const body = src.match(/<g id="Camada_1-2"[^>]*>([\s\S]*)<\/g>\s*<\/svg>/)[1].replace(/class="cls-2"/g, 'data-solid=""').replace(/ class="cls-1"/g, '').replace(/\s+/g, ' ');
  return `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${body.replace(/<(path|line|circle|polyline|polygon)/g, '<$1 pathLength="1"')}</svg>`;
};

/* The brand logo, unchanged, split into its parts so that they can arrive one by one. */
const logoSource = read('brand/logo.svg');
const logoBox = logoSource.match(/viewBox="([^"]+)"/)[1];
const logoParts = (() => {
  const d = [...logoSource.matchAll(/<path class="(cls-\d)" d="([^"]+)"/g)].map((m) => ({ cls: m[1], d: m[2], x: +m[2].match(/^M([\d.]+)/)[1] }));
  const words = d.filter((p) => p.cls === 'cls-1');
  const tm = words.filter((p) => p.x > 660), rest = words.filter((p) => p.x <= 660);
  return { icon: d.filter((p) => p.cls === 'cls-2'), then: rest.filter((p) => p.x < 345), plant: rest.filter((p) => p.x >= 345), tm };
})();
const draw = (parts, fill) => parts.map((p) => `<path fill="${fill}" d="${p.d}"/>`).join('');
const logo = () => `<svg class="logo-art" viewBox="${logoBox}" aria-hidden="true">${draw(logoParts.icon, '#6B976D')}${draw([...logoParts.then, ...logoParts.plant, ...logoParts.tm], '#074D43')}</svg>`;

const picture = (p, { sizes: vw = '100vw', cls = '', eager = false } = {}) => {
  const known = (n) => sizes[n] ?? fail(`There is no photo called "${n}" in public/projects/assets/photos.`);
  const set = (n) => known(n).sizes.map(([w]) => `${assets}photos/${n}-${w}.avif ${w}w`).join(', ');
  const [w, h] = known(p.file).sizes.at(-1);
  return `<picture${cls ? ` class="${cls}"` : ''}>${p.phone ? `<source media="(max-width: 47.99rem)" type="image/avif" srcset="${set(p.phone)}" sizes="${vw}">` : ''}<source type="image/avif" srcset="${set(p.file)}" sizes="${vw}"><img src="${assets}photos/${p.file}.webp" alt="${esc(p.alt)}" width="${w}" height="${h}" style="${p.focus ? `object-position:${p.focus};` : ''}background:url(data:image/webp;base64,${known(p.file).preview}) 50%/cover" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
};

/* ---------- land drawn as dots ---------- */
let artCount = 0;
const landscape = (seed, { from, to }, { w = 400, h = 500, count = 980, levels = 11, size = 3 } = {}) => {
  const r = rng(seed), id = `art${++artCount}`;
  const hills = Array.from({ length: 3 }, (_, i) => ({ x: w * (0.1 + 0.8 * r()), y: h * (0.18 + 0.27 * i + 0.16 * r()), rx: w * (0.3 + 0.28 * r()), ry: h * (0.13 + 0.14 * r()), h: 0.6 + 0.6 * r(), turn: r() * 1.4 - 0.7 }));
  const { dots } = terrain({ w, h, seed, levels, count, rough: 0.35, roughSize: 150, cell: 5, hills });
  const low = dots.filter((d) => d[2] < 0.5), high = dots.filter((d) => d[2] >= 0.5);
  return `<svg class="land-art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="${h}"><stop offset=".15" stop-color="${colour[from]}"/><stop offset=".95" stop-color="${colour[to]}"/></linearGradient></defs><path stroke="url(#${id})" stroke-width="${size}" d="${path(low)}"/><path stroke="url(#${id})" stroke-width="${(size * 1.45).toFixed(1)}" d="${path(high)}"/></svg>`;
};

/* ---------- maps ---------- */
// One outline file and frame per country. Morocco follows later.
const MAP = { west: 94.6, north: 6.4, scale: 24, w: 1122, h: 422 }, NEAR = 5.2;
const toMap = ([x, y]) => [(x - MAP.west) * MAP.scale, (MAP.north - y) * MAP.scale];
const provinces = JSON.parse(read('data/indonesia-provinces.json')).features;
const farDots = mapDots(provinces, [95, -11.2, 141.2, 6.1], 0.36);
const regionMap = ({ province, areas }) => {
  const lit = provinces.find((f) => f.properties.name === province) ?? fail(`There is no province called "${province}" in src/projects/data.`);
  for (const a of areas) if (!contains(lit.geometry, ...a.at)) fail(`${a.name} (${a.at}) is outside ${province}.`);
  const p = mapDots([lit], [95, -11.2, 141.2, 6.1], 0.1), centre = [0, 1].map((i) => p.reduce((t, d) => t + d[i], 0) / p.length);
  const h = MAP.w * 0.75, halfW = MAP.w / 2 / (MAP.scale * NEAR), halfH = h / 2 / (MAP.scale * NEAR), box = [centre[0] - halfW, centre[1] - halfH, centre[0] + halfW, centre[1] + halfH];
  const flip = ([x, y, n]) => [(x - box[0]) * MAP.scale * NEAR, (box[3] - y) * MAP.scale * NEAR, n];
  const close = mapDots(provinces, box, 0.098).map(flip), split = (dots, here) => path(dots.filter((d) => (d[2] === province) === here));
  const far = farDots.map(([x, y, n]) => [...toMap([x, y]), n]), land = `<path class="map-land" d="${split(far, false)}"/><path class="map-lit" d="${split(far, true)}"/>`;
  const spots = areas.map((a) => [a.name, ...flip([...a.at, '']).slice(0, 2).map(Math.round)]);
  return {
    centre: toMap(centre),
    far: `<svg class="map map-far" viewBox="0 0 ${MAP.w} ${MAP.h}" aria-hidden="true">${land}</svg>`,
    card: `<svg class="map map-card" viewBox="0 0 ${MAP.w} ${MAP.h}" aria-hidden="true">${land}<g class="map-spots">${areas.map((a) => { const [x, y] = toMap(a.at); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/>`; }).join('')}</g></svg>`,
    near: `<svg class="map map-near" viewBox="0 0 ${MAP.w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="map-land" d="${split(close, false)}"/><path class="map-lit" d="${split(close, true)}"/><g class="map-areas">${spots.map(([name, x, y], i) => `<g><path class="map-lead" d="M${x} ${y}v${i % 2 ? -150 : 150}"/><circle cx="${x}" cy="${y}" r="13"/><text class="map-n" x="${x}" y="${y}">${i + 1}</text><text class="map-name" x="${x}" y="${y + (i % 2 ? -168 : 188)}">${esc(name)}</text></g>`).join('')}</g></svg>`,
  };
};

/* ---------- shared page parts ---------- */
const say = `<script type="application/json" id="say">${JSON.stringify({ ...ui.script, plantHere: ui.plantHere }).replace(/</g, '\\u003c')}</script>`;
// A link preview needs full addresses. Netlify sets URL to the site's address while it builds; a build on a computer reads it from .env.local.
try { process.loadEnvFile(join(here, '../../.env.local')); } catch { /* there is none */ }
const address = (() => { try { return new URL(process.env.URL ?? '').origin; } catch { return ''; } })();
const preview = (path, title, description) => (address ? `
<meta property="og:type" content="website">
<meta property="og:site_name" content="Then Plant It">
<meta property="og:url" content="${address}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${address}/brand/og-then-plant-it.jpg">
<meta name="twitter:card" content="summary_large_image">` : '');
const foot = () => `<footer class="foot">
<div class="foot-in">
<a class="foot-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<p class="foot-note">${showMarks ? ui.noteWithMarks : ui.noteWithoutMarks}</p>
</div>
</footer>`;
const page = ({ path, title, description, body, bodyClass, header = '', head = '', footer = foot() }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#F2EFE8">${preview(path, title, description)}
<link rel="icon" type="image/svg+xml" href="${assets}icon.svg">
<link rel="stylesheet" href="${assets}css/site.css">${head}
<script>document.documentElement.classList.add('js')</script>
<script defer src="${assets}js/site.js"></script>
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">${ui.skip}</a>
${header}
${body}
${footer}
${say}
</body>
</html>
`;
const top = (plantHref, path) => `<header class="top"><nav class="menu" aria-label="${ui.mainNav}">
<a class="menu-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="menu-links">${menu.map((m) => `<li><a href="${m.href}"${m.href === path ? ' aria-current="page"' : path.startsWith(m.href) ? ' aria-current="true"' : ''}>${m.label}</a></li>`).join('')}</ul>
<p class="cart" data-cart hidden></p>
<a class="menu-plant" href="${plantHref}">${ui.plantTree}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a>
</nav></header>`;

const key = (c, r) => `${c.slug}/${r.slug}`, ready = (c, r) => Boolean(r.slug && pages[key(c, r)]);
const card = (c, r, i, { country = false, vw = '(min-width: 64rem) 26rem, (min-width: 40rem) 45vw, 92vw' } = {}) => {
  const open = ready(c, r);
  const pic = r.photo ? `${picture(r.photo, { sizes: vw })}${standIn(r.photo)}` : `${landscape(`${c.slug}-${i + 1}`, r.look)}${mark(ui.photoToCome)}`;
  const name = open ? `<a class="card-link" href="${home}${key(c, r)}/">${text(r.name)}${country ? `<span class="sr">, ${c.name}</span>` : ''}</a>` : text(r.name);
  return `<li class="card${open ? ' card-open' : ''}"><div class="card-pic"${r.photo ? '' : ` data-ground="${r.look.ground}"`}>${pic}</div>
<div class="card-text"><div>${country ? `<p class="card-country">${c.name}</p>` : ''}<h3 class="card-name">${name}</h3>${para(r.line, 'card-line')}</div>
${open ? `<span class="card-go">${arrow()}</span>` : `<p class="card-soon">${ui.soon}</p>`}</div></li>`;
};

const founding = site.founding;
const goalBlock = (g) => `<p class="goal-label">${text(g.label)}</p><p class="goal-number"><span class="fill" data-fill>${num(g.value)}</span></p>${para(g.text, 'goal-text')}${g.note ? para(g.note, 'goal-note') : ''}`;

/* ---------- Page A: all projects ---------- */
const dots = '<svg class="view-arrow" viewBox="0 0 30 22" aria-hidden="true"><path d="M3 11h0M9 11h0M15 11h0M21 11h0M27 11h0M21.6 5.6h0M21.6 16.4h0M16.2 2h0M16.2 20h0"/></svg>';
/* One sky, nine lands: the opening, then the regions of both countries. Every land is a photo with its sky cut away, in one cut for wide and one for tall windows. */
const viewPhoto = (file, alt, how) => `<picture><source media="(max-aspect-ratio:11/10)" srcset="${assets}opening/${file}-phone.webp"><img ${how} src="${assets}opening/${file}.webp" alt="${esc(alt)}"></picture>`;
const viewRegion = (c, r, i) => {
  const v = r.view, file = `${c.slug}-${v.photo}`, m = views[i ? file : c.slug] ?? fail(`There are no measurements for "${file}" in data/views.json.`), near = i || c.slug !== 'indonesia' ? null : views.near;
  const pic = i ? `<div class="view-shot" style="--at:${m.at}%;--tone:${m.tone}">${viewPhoto(file, v.alt, 'loading="lazy" decoding="sync"')}</div>`
    : `<div class="view-land ${c.slug}">${viewPhoto(c.slug, c.view, c === countries[0] ? 'fetchpriority="high"' : 'loading="lazy"')}${near ? `<img class="view-near" loading="lazy" decoding="sync" alt="" src="${assets}opening/${c.slug}-near.webp" style="--nx:${near.x}%;--ny:${near.y}%;--nw:${near.w}%;--nz:${near.h}%">` : ''}</div>`;
  const link = ready(c, r) ? `href="${home}${key(c, r)}/" data-page` : `href="#${c.slug}-region-${i + 1}"`;
  return `<li class="view-region is-shut" style="--k:${i}"><div class="view-win"><div class="view-cut"><div class="view-pic">${pic}</div></div></div><div class="view-tag"><a ${link}><b><span class="view-nm">${esc(v.name ?? `Region ${i + 1}`)}</span> <small>${v.name ? `${i + 1} of` : 'of'} ${c.regions.length}</small></b><span class="view-say">${esc(v.line)}</span><em>${dots}</em></a></div></li>`;
};
const trip = () => {
  const measured = (what) => JSON.stringify(Object.fromEntries(countries.map((c) => [c.slug, c.regions.map((r, i) => views[i ? `${c.slug}-${r.view.photo}` : c.slug][what])])));
  return `<section class="trip" aria-label="${esc(projects.heading)}">
<div class="view is-${countries[0].slug}" data-sky="${countries[0].slug}" data-soon="${ui.soon}">
<script>document.currentScript.parentElement.classList.add('is-start', 'is-away')</script>
<div class="view-size"></div><div class="view-ground"></div>
<div class="view-skies">${countries.map((c) => `<div class="view-sky ${c.slug}"></div>`).join('')}${countries.flatMap((c) => c.regions.map((r, i) => (i ? `<div class="view-light ${r.view.photo}" data-of="${c.slug}-${i + 1}"></div>` : ''))).join('')}</div>
<div class="view-layer view-sinking"><div class="view-words"><h1>${esc(projects.heading).replace(' ', '<br> ')}</h1></div></div>
<div class="view-foot"><ul class="view-bar">${countries.map((c, i) => `<li><button type="button" data-land="${c.slug}" aria-pressed="${!i}">${c.name} <span>${c.regions.length} ${ui.regions}</span></button></li>`).join('')}</ul></div>
${countries.map((c) => `<div class="view-country ${c.slug}" data-land="${c.slug}">
<div class="view-name"><h2 aria-label="${c.name}">${[...c.name].map((l) => `<i aria-hidden="true">${l}</i>`).join('')}</h2></div>
<ol class="view-regions">
${c.regions.map((r, i) => viewRegion(c, r, i)).join('\n')}
</ol></div>`).join('\n')}
<div class="view-dawn"></div>
<p class="view-said" role="status"></p>
</div>
</section>
<script>${read('opening.js').replace(/^(\/\*[\s\S]*?\*\/\s*)+/, '').replace('CUTS', () => measured('cuts')).replace('OUTLINES', () => measured('outline'))}</script>`;
};

/* After the regions one more sky, for the goal and for the founding hadith. Both scenes are in assets/js/ending.js. */
const goal = (g) => `<section class="million" data-million aria-labelledby="million-title">
<div class="million-stage">
<p class="million-one">${g.first.map((l) => `<span><span>${esc(l)}</span></span>`).join(' ')}</p>
<div class="million-sum"><h2 id="million-title">${esc(g.label)}</h2>
<p class="million-number"><span class="million-digits">${num(g.value).split(/(?<=,)/).map((l) => `<span>${l.replace(',', '<i>,</i>')}</span>`).join('')}</span> <span class="million-unit">${esc(g.unit)}</span></p></div>
</div>
</section>`;
const saying = (href) => `<section class="saying" data-saying aria-label="${esc(founding.source)}">
<div class="saying-stage">
<div class="saying-text"><p class="saying-who">${esc(founding.says[0])}${honorific(founding.says[1])}${esc(founding.says[2])}</p>
<blockquote class="saying-quote"><p><span class="saying-fill">${esc(founding.before)}<span class="saying-keep"><span data-word="then">${founding.then}</span>${founding.middle}<span data-word="plant">${founding.plant}</span>${founding.after}</span></span></p></blockquote>
<p class="saying-source">${founding.source}</p></div>
<div class="saying-logo" role="img" aria-label="Then Plant It">${[['icon', '#6B976D'], ['then', '#074D43'], ['plant', '#074D43'], ['tm', '#074D43']].map(([k, fill]) => `<svg class="saying-${k}" viewBox="${logoBox}" aria-hidden="true">${draw(logoParts[k], fill)}</svg>`).join('')}</div>
<img class="saying-hands" loading="lazy" decoding="async" src="${assets}ending/hands.webp" width="1100" height="1798" alt="${esc(projects.handsAlt)}">
<a class="saying-go" href="${href}">${ui.plantTree}</a>
</div>
</section>`;
const homeward = (href) => `<footer class="leave">
<div class="leave-photo"><picture><source media="(max-aspect-ratio:1/1)" srcset="${assets}ending/walk-phone.webp"><img loading="lazy" decoding="async" src="${assets}ending/walk.webp" width="2000" height="1015" alt="${esc(projects.walkAlt)}"></picture></div>
<div class="leave-in"><a class="leave-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="leave-links">${menu.filter((m) => m.href !== home).map((m) => `<li><a href="${m.href}">${m.label}</a></li>`).join('')}<li><a href="${href}">${ui.plantTree}</a></li></ul>
<p class="leave-note">${showMarks ? projects.note : ui.noteWithoutMarks}</p></div>
</footer>`;

const projectsPage = () => {
  const plant = `${home}${Object.keys(pages)[0]}/#plant`;
  return page({
    path: home, title: projects.title, description: projects.description, bodyClass: 'page-projects',
    header: top(plant, home), footer: homeward(plant),
    head: `\n<link rel="preload" as="font" type="font/woff2" href="${assets}fonts/manrope-wght.woff2" crossorigin>\n<link rel="stylesheet" href="${assets}css/opening.css">\n<link rel="stylesheet" href="${assets}css/ending.css">\n<script defer src="${assets}js/ending.js"></script>`,
    body: `<main id="main">
${trip()}
<div class="rest"><div class="rest-sky"><div class="rest-dawn"></div></div>
${goal(site.goal)}
${saying(plant)}
</div>
</main>`,
  });
};

/* ---------- Page B: one page for every entry in "pages" ---------- */
const regionPage = (c, reg, r) => {
  const path = `${home}${key(c, reg)}/`, h = site.hadith, name = text(reg.name), map = r.map ? regionMap(r.map) : null, shots = r.gallery.photos;
  if (shots.length !== 7) fail(`The photo wall holds seven photos, ${key(c, reg)} has ${shots.length}.`);

  const fact = (f) => `<li class="fact glass">${icon(f.icon)}<h2 class="fact-label">${f.label}</h2>${para(f.text)}</li>`;
  const figure = (f) => {
    let value = '';
    if (f.list) value = `<dd><ul class="figure-names">${f.list.map((x) => `<li>${text(x)}</li>`).join('')}</ul></dd>`;
    else if (f.value != null) {
      if (!f.asOf) fail(`"${f.label}" has a figure without a date. Add asOf, for example asOf: 'March 2027'.`);
      const shown = typeof f.value === 'number' ? num(f.value) : String(f.value);
      value = `<dd class="figure-value" style="--len:${shown.length}"><span class="sr">${esc(shown)}</span><span aria-hidden="true"${typeof f.value === 'number' ? ` data-up="${f.value}"` : ''}>${esc(shown)}</span></dd><dd class="figure-note">${ui.asOf} ${esc(f.asOf)}</dd>`;
    }
    return `<div class="figure"><dt>${text(f.label)}</dt>${value}${f.note ? `<dd class="figure-note">${text(f.note)}</dd>` : ''}</div>`;
  };
  const tile = (p, i) => `<li class="tile tile-${'abcdefg'[i]}"><button type="button" class="tile-btn" data-shot="${i}" data-caption="${esc(plain(p.caption))}"${p.standIn ? ' data-stand-in' : ''} data-full="${assets}photos/${p.file}-${sizes[p.file].sizes.at(-1)[0]}.avif" data-fallback="${assets}photos/${p.file}.webp"><span class="sr">${ui.enlarge} </span>${picture(p, { sizes: i ? '(min-width: 64rem) 25vw, 50vw' : '100vw' })}</button>${standIn(p)}</li>`;
  /* six curved rows of ten, planted across a slope: easy to count, filled row by row */
  const perRow = 10, plot = Array.from({ length: r.plant.maxInPlot }, (_, i) => {
    const row = Math.floor(i / perRow), radius = 640 - row * 40, turn = ((i % perRow) - (perRow - 1) / 2 + (row % 2 ? 0.25 : -0.25)) * (38 / radius);
    return { x: 210 + radius * Math.sin(turn), y: 690 - radius * Math.cos(turn) };
  });
  for (const s of r.plant.species) if (s.price != null && (typeof s.price !== 'number' || !r.plant.currency)) fail('A price is a plain number, and prices need a currency, for example currency: \'USD\'.');
  const species = (s) => `<label class="sp"><input type="radio" name="species" value="${esc(plain(s.name))}"${s.price == null ? '' : ` data-price="${s.price}"`} aria-describedby="species-error"><span class="sp-box">${icon(s.icon)}<span class="sp-name">${text(s.name)}</span><span class="sp-more">${s.price == null ? text(ui.priceToCome) : esc(put(ui.price, { price: money(s.price, r.plant.currency) }))}</span><span class="sp-more">${s.season == null ? text(ui.seasonToCome) : esc(put(ui.season, { season: s.season }))}</span></span></label>`;
  const step = (s, i) => `<div class="step" data-i="${i}" style="--i:${i}"><h3 class="step-name"><button type="button" class="step-btn">${s.title}</button><span class="step-plain">${s.title}</span></h3>${para(s.text, 'step-text')}<figure class="step-pic">${picture(s.photo, { sizes: '(min-width: 64rem) 50vw, 92vw' })}${standIn(s.photo)}<figcaption class="glass">${text(s.photo.caption)}</figcaption></figure></div>`;
  /* the same country first, then the others; this region is left out */
  const others = [...countries].sort((a, b) => (b === c) - (a === c)).flatMap((x) => x.regions.map((y, i) => [x, y, i])).filter(([, y]) => y !== reg).slice(0, 3);
  if (others.length === 3 && others.every(([x]) => x === c)) { const away = countries.find((x) => x !== c); if (away) others[2] = [away, away.regions[0], 0]; }

  return page({
    path, title: r.title, description: r.description, bodyClass: 'page-region',
    header: top('#plant', path),
    body: `<main id="main">
<section class="hero">
<div class="hero-stage">${picture(r.hero, { cls: 'hero-pic', eager: true })}</div>
<div class="hero-front">${standIn(r.hero)}
<nav class="crumbs glass" aria-label="${ui.breadcrumb}"><ol><li><a href="${home}">${ui.projects}</a></li><li><a href="${home}#${c.slug}">${c.name}</a></li><li aria-current="page">${esc(plain(reg.name))}</li></ol></nav>
<h1 class="hero-name"><span class="hero-region">${name}<span class="sr">, </span></span><span class="hero-country">${c.name}</span></h1>
<div class="hero-lead glass">${para(r.intro)}<a class="btn" href="#plant">${ui.plantHere}</a></div>
</div>
<ul class="facts">${r.facts.map(fact).join('\n')}
${map ? `<li class="fact fact-map glass"><a class="fact-map-link" href="#map">${icon(r.mapCard.icon)}<h2 class="fact-label">${r.mapCard.label}</h2>${map.card}${para(r.mapCard.text)}</a></li>` : ''}</ul>
</section>

<div class="sheet">
<section class="context wrap">
<div class="context-text"><h2 class="heading">${r.context.heading}</h2>${para(r.context.lead, 'context-lead')}${r.context.more ? `<details class="more"><summary>${ui.readMore}</summary>${[r.context.more].flat().map((t) => para(t)).join('')}</details>` : ''}</div>
<figure class="context-pic">${picture(r.context.photo, { sizes: '(min-width: 64rem) 32rem, 92vw' })}${standIn(r.context.photo)}<figcaption>${text(r.context.photo.caption)}</figcaption></figure>
</section>

<figure class="wide" data-pass><div class="wide-crop">${picture(r.wide)}${standIn(r.wide)}</div><figcaption class="wrap">${text(r.wide.caption)}</figcaption></figure>
</div>

<section class="figures" aria-labelledby="figures-title"><div class="figures-bg" data-pass>${picture(r.figures.photo)}</div>
<div class="figures-in wrap"><h2 class="heading" id="figures-title">${r.figures.heading}</h2>
<div class="figures-goal">${goalBlock(r.figures.goal)}</div>
<div class="figures-low">${standIn(r.figures.photo)}<div class="figures-panel glass"><h3>${r.figures.lead}</h3><dl>${r.figures.items.map(figure).join('\n')}</dl></div></div></div>
</section>

<section class="steps-section" aria-labelledby="work-title"><h2 class="heading steps-title wrap" id="work-title">${r.chapters.heading}</h2>
<div class="steps" data-steps style="--n:${r.chapters.items.length}"><div class="steps-stage">${r.chapters.items.map(step).join('\n')}</div></div>
</section>

<section class="voice wrap">${r.quote.standIn ? mark(ui.quoteToCome) : ''}<blockquote class="big-quote"><p><span class="fill" data-fill>${r.quote.standIn ? esc(r.quote.text) : `“${esc(r.quote.text)}”`}</span></p></blockquote>${para(r.quote.by, 'source')}</section>

<section class="film wrap"><h2 class="heading">${r.film.heading}</h2><div class="film-panel">${landscape('film', { from: 'water', to: 'sand' }, { w: 1200, h: 620, count: 3000, levels: 15, size: 3 })}<div class="film-text glass"><p class="film-title">${r.film.title}</p>${para(r.film.text)}</div></div></section>

<section class="hadith"><div class="hadith-in wrap" data-hadith>
<div class="hadith-words">${icon('sapling', 'grow')}<blockquote class="big-quote"><p><span class="fill" data-fill>${esc(h.before)}${honorific(h.honorific)}${esc(h.after)}</span></p></blockquote><p class="source">${h.source}</p></div>
<figure class="hadith-pic">${picture(r.hadithPhoto, { sizes: '(min-width: 64rem) 34rem, 92vw' })}${standIn(r.hadithPhoto)}<figcaption>${text(r.hadithPhoto.caption)}</figcaption></figure>
</div></section>

<section class="gallery" aria-labelledby="gallery-title"><div class="wrap gallery-head"><h2 class="heading" id="gallery-title">${r.gallery.heading}</h2>${para(r.gallery.lead)}</div>
<div class="gallery-scene" data-gallery><div class="gallery-stage"><ul class="tiles">${shots.map(tile).join('\n')}<li class="tile tile-h tile-note">${landscape('wild', { from: 'olive', to: 'water' }, { w: 500, h: 300, count: 620, levels: 8, size: 2.8 })}${para(r.gallery.wildlife)}</li></ul></div></div>
</section>

${map ? `<section class="where" id="map" aria-labelledby="map-title">
<div class="where-scene" data-map data-at="2" data-zoom="${NEAR}" data-cx="${map.centre[0].toFixed(1)}" data-cy="${map.centre[1].toFixed(1)}"><div class="where-stage wrap">
<h2 class="heading" id="map-title">${r.map.heading}</h2>
<div class="where-map">${map.far}${map.near}${r.map.example ? mark(ui.example) : ''}</div>
<ol class="where-steps">${r.map.steps.map((s, i, all) => `<li class="where-step" data-i="${i}"><h3><button type="button" class="where-btn">${s.name}</button><span class="step-plain">${s.name}</span></h3><div class="where-text">${para(s.text)}${i === all.length - 1 ? `<ul class="areas">${r.map.areas.map((a, n) => `<li><span class="area-n" aria-hidden="true">${n + 1}</span>${esc(a.name)}</li>`).join('')}</ul>` : ''}</div></li>`).join('\n')}</ol>
</div></div></section>
` : ''}
<section class="plant" id="plant" aria-labelledby="plant-title"><div class="wrap">
<div class="plant-head"><h2 class="heading" id="plant-title">${r.plant.heading}</h2><p class="lead">${r.plant.lead}</p></div>
<form class="plant-form" method="dialog" data-plant${r.plant.currency ? ` data-currency="${r.plant.currency}"` : ''} novalidate>
<div class="plant-choices">
<fieldset class="field"><legend>${ui.species}</legend><p class="error" id="species-error" role="alert" hidden></p><div class="species">${r.plant.species.map(species).join('\n')}</div></fieldset>
<div class="field"><label class="field-label" for="qty">${ui.howMany}</label><div class="qty"><button type="button" data-less aria-label="${ui.fewer}">−</button><input id="qty" name="quantity" type="text" inputmode="numeric" autocomplete="off" value="1"><button type="button" data-more aria-label="${ui.more}">+</button></div></div>
<fieldset class="field"><legend>${ui.who}</legend><div class="who"><label><input type="radio" name="for" value="me" checked><span>${ui.forMe}</span></label><label><input type="radio" name="for" value="gift"><span>${ui.asGift}</span></label></div>
<div class="gift" data-gift><p class="gift-note">${ui.giftOnly}</p><label><span>${ui.theirName}</span><input type="text" name="to" autocomplete="off" aria-describedby="to-error"></label><p class="error" id="to-error" role="alert" hidden></p><label><span>${ui.yourName} <span class="optional">${ui.optional}</span></span><input type="text" name="from" autocomplete="off"></label><label><span>${ui.message} <span class="optional">${ui.messageOptional}</span></span><textarea name="message" rows="3" maxlength="200"></textarea></label></div></fieldset>
</div>
<aside class="plot" aria-label="${ui.order}"><svg class="plot-art" viewBox="0 0 420 300" aria-hidden="true">${plot.map((d) => `<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="8"/>`).join('')}</svg>
<p class="plot-line" data-summary aria-live="polite">${put(ui.script.choose, { trees: put(ui.script.tree, { n: 1 }) })}</p>
<p class="plot-total"><span>${ui.total}</span> <span data-total>${text(ui.totalToCome)}</span></p>
<button class="btn btn-wide" type="submit" data-add>${ui.addToCart}</button><p class="plot-done" data-done role="status"></p>
<p class="plot-small">${ui.sampleOnly}</p></aside>
</form></div></section>

<section class="others" aria-labelledby="others-title"><h2 class="heading wrap" id="others-title">${ui.otherProjects}</h2>
<ul class="others-row">${others.map(([x, y, i]) => card(x, y, i, { country: true, vw: '(min-width: 64rem) 22rem, 75vw' })).join('\n')}
<li class="card card-all"><a href="${home}"><span>${ui.allProjects}</span>${arrow()}</a></li></ul></section>
</main>
<div class="bar" data-bar role="region" aria-label="${ui.shortcut}" hidden><a class="btn btn-wide" href="#plant" data-bar-link>${ui.plantHere}</a></div>
<dialog class="light" data-light aria-label="${ui.gallery}"><div class="light-in"><button type="button" class="light-btn light-close" data-close aria-label="${ui.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
<figure><img alt="" data-light-img><figcaption aria-live="polite" aria-atomic="true">${showMarks ? `<span class="light-mark" data-light-mark hidden>${ui.standIn}</span> ` : ''}<span data-light-caption></span> <span class="light-n" data-light-n></span></figcaption></figure>
<button type="button" class="light-btn light-prev" data-prev aria-label="${ui.previous}">${arrow('left')}</button><button type="button" class="light-btn light-next" data-next aria-label="${ui.next}">${arrow()}</button></div></dialog>`,
  });
};

/* ---------- write the files ---------- */
const out = (p, html) => { const f = join(root, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); console.log(`public/projects/${p}`, (html.length / 1024).toFixed(0), 'KB'); };
writeFileSync(join(root, 'assets/icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -1 165 165">${draw(logoParts.icon, '#6B976D')}</svg>`);
out('index.html', projectsPage());
for (const [where, entry] of Object.entries(pages)) {
  const c = countries.find((x) => x.regions.some((r) => key(x, r) === where)) ?? fail(`"${where}" is not in the list of countries and regions.`);
  out(`${where}/index.html`, regionPage(c, c.regions.find((r) => key(c, r) === where), entry));
}
