// Writes the project pages into public/projects from content.mjs.
// Runs by itself before `npm run dev` and `npm run build`. By hand: npm run projects
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, menu, countries, projects, pages, ui, showMarks, soon as soonWords } from './content.mjs';
import { regionPage } from './region.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../../public/projects');
const home = '/projects/', assets = `${home}assets/`;
const read = (p) => readFileSync(join(here, p), 'utf8');
const soft = JSON.parse(read('data/soft.json')), provinces = JSON.parse(read('data/indonesia-provinces.json')).features;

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
const honorific = (sign) => `<span class="honorific" lang="ar">${sign}</span>`;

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

/* ---------- files ---------- */
// Browsers keep the photos, films, fonts and scripts for a year (public/_headers). So every address carries this mark, made from the content of all files:
// when one file changes, the mark changes, and everybody gets the new files at once. The scripts read it from <html data-v="...">
const mark = createHash('sha256');
for (const f of readdirSync(join(root, 'assets'), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== 'icon.svg').map((f) => join(f.parentPath, f.name)).sort()) mark.update(f.slice(root.length).replaceAll('\\', '/')).update(readFileSync(f));
const version = mark.digest('hex').slice(0, 10);
const marked = (html) => html.replace(/\/projects\/assets\/[\w./-]+\.(?:webp|avif|mp4|woff2?|svg|js|css)(?![\w?])/g, `$&?v=${version}`);
// The styles stand in the page itself, so the first picture waits for nothing else
const styles = (...names) => `<style>${names.map((n) => readFileSync(join(root, `assets/css/${n}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n{2,}/g, '\n').replace(/url\(\.\.\//g, `url(${assets}`).trim()).join('\n')}</style>`;
const has = (file) => existsSync(join(root, 'assets', `${file}.avif`));
// One photo for one kind of window: first the lighter AVIF, where there is one (lighter.py writes them), then WebP
const source = (file, media = '') => `${has(file) ? `<source${media && ` media="${media}"`} type="image/avif" srcset="${assets}${file}.avif">` : ''}${media ? `<source media="${media}" srcset="${assets}${file}.webp">` : ''}`;

/* ---------- shared page parts ---------- */
const dots = '<svg class="view-arrow" viewBox="0 0 30 22" aria-hidden="true"><path d="M3 11h0M9 11h0M15 11h0M21 11h0M27 11h0M21.6 5.6h0M21.6 16.4h0M16.2 2h0M16.2 20h0"/></svg>';
const shared = readFileSync(join(root, 'assets/js/site.js'), 'utf8').replace(/^(\/\*[\s\S]*?\*\/\s*)+/, '');
const say = `<script type="application/json" id="say">${JSON.stringify(ui.script).replace(/</g, '\\u003c')}</script>`;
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
const page = ({ path, title, description, sky = '#0d43a6', body, bodyClass, header = '', first = '', css, head = '', footer, data = '' }) => `<!doctype html>
<html lang="en" data-v="${version}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="${sky}">${preview(path, title, description)}
<link rel="icon" type="image/svg+xml" href="${assets}icon.svg">
${first}
<link rel="preload" as="font" type="font/woff2" href="${assets}fonts/manrope-wght.woff2" crossorigin>
<script>document.documentElement.classList.add('js');
${read('again.js').replace(/^\/\*[\s\S]*?\*\/\s*/, '')}</script>
${styles('site', ...css)}${head}
</head>
<body class="${bodyClass}"${data}>
<a class="skip" href="#main">${ui.skip}</a>
${header}
${body}
${footer}
${say}
<script>${shared}</script>
</body>
</html>
`;
const top = (plantHref, path) => `<header class="top"><nav class="menu glass" data-lens="18 28 3" aria-label="${ui.mainNav}">
${path === home ? '' : `<a class="menu-back" href="${home}" aria-label="${ui.allProjects}">${dots}</a>\n`}<a class="menu-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="menu-links">${menu.map((m) => `<li><a href="${m.href}"${m.href === path ? ' aria-current="page"' : path.startsWith(m.href) ? ' aria-current="true"' : ''}>${m.label}</a></li>`).join('')}</ul>
<p class="cart" data-cart hidden></p>
<a class="menu-plant" href="${plantHref}">${ui.plantTree}</a>
</nav></header>`;

const key = (c, r) => `${c.slug}/${r.slug}`, ready = (c, r) => Boolean(r.slug && pages[key(c, r)]);
/* ---------- Page A: all projects ---------- */
// The large photo of "Coming soon". AVIF, and WebP for older browsers.
const upright = '(max-aspect-ratio:11/10)';
const softly = (file) => (soft[file] ?? fail(`there is no soft copy of "${file}". Run src/projects/soft.py.`)).map((data, i) => `;--soft${i ? '-tall' : ''}:url(data:image/webp;base64,${data})`).join('');
const openingPhoto = (file, alt, how, sizes) => `<picture style="${softly(file).slice(1)}"><source media="${upright}" type="image/avif" srcset="${assets}opening/${file}-phone.avif"><source media="${upright}" srcset="${assets}opening/${file}-phone.webp"><source type="image/avif" srcset="${assets}opening/${file}-2160.avif 2160w, ${assets}opening/${file}.avif 3200w" sizes="${sizes}"><img ${how} srcset="${assets}opening/${file}-2160.webp 2160w, ${assets}opening/${file}.webp 3200w" sizes="${sizes}" src="${assets}opening/${file}-2160.webp" alt="${esc(alt)}"></picture>`;
// The browser starts with this before it has read anything else of the page
const ahead = (file, sizes) => `<link rel="preload" as="image" type="image/avif" media="${upright}" href="${assets}opening/${file}-phone.avif" fetchpriority="high">
<link rel="preload" as="image" type="image/avif" media="(min-aspect-ratio:1101/1000)" href="${assets}opening/${file}-2160.avif" imagesrcset="${assets}opening/${file}-2160.avif 2160w, ${assets}opening/${file}.avif 3200w" imagesizes="${sizes}" fetchpriority="high">`;

// A photo from the folder "cards", in two sizes
const cardPhoto = ({ file, alt, w = 1280, h = 960 }, sizes, how) => {
  const set = (type) => `${assets}cards/${file}-small.${type} ${w / 2 + 80}w, ${assets}cards/${file}.${type} ${w}w`;
  return `<picture class="soft" style="${softly(`cards/${file}`).slice(1)}"><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><img ${how} srcset="${set('webp')}" sizes="${sizes}" src="${assets}cards/${file}.webp" width="${w}" height="${h}" alt="${esc(alt)}"></picture>`;
};
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const landLinks = (cls, numbers) => `<ul class="${cls}">${countries.map((c, i) => `<li><a href="#${c.slug}" data-land="${c.slug}"${i ? '' : ' aria-current="true"'}>${numbers ? `<i aria-hidden="true">${i + 1}</i>` : ''}<span>${c.name}</span></a></li>`).join('')}</ul>`;

const opening = () => `<section class="open" aria-labelledby="open-title">
<div class="open-words"><p class="open-label">${esc(projects.label)}</p>
<h1 id="open-title">${projects.heading.map((l) => `<span><span>${esc(l)}</span></span>`).join(' ')}</h1>
<p class="open-intro">${esc(projects.intro)}</p></div>
<div class="open-photos">${projects.photos.map((p, i) => `<div class="open-photo is-${i + 1}" data-drift="${[-.1, -.24, -.15][i]}"><div>${cardPhoto(p, '(max-width:48rem) 46vw, 24vw', i ? 'fetchpriority="low"' : 'fetchpriority="high"')}</div></div>`).join('')}</div>
<a class="open-down" href="#${countries[0].slug}" aria-label="${esc(projects.down)}">${arrow}</a>
</section>`;
const regionCard = (c, r, i) => {
  const open = ready(c, r), name = r.view.name ?? `Region ${i + 1}`;
  const words = `<span>${esc(name)}</span>`;
  return `<li class="card" id="${c.slug}-region-${i + 1}" style="--k:${i % 3}"><div class="card-photo">${cardPhoto({ file: r.photo, alt: r.view.alt ?? c.view }, '(min-width:64rem) 25vw, (min-width:40rem) 46vw, 92vw', 'loading="lazy" decoding="async"')}</div>
<div class="card-words"><h3>${open ? `<a class="card-link" href="${home}${key(c, r)}/">${words}</a>` : `<button class="card-link" type="button">${words}</button>`}</h3>
<p class="card-place"><svg viewBox="0 0 16 20" aria-hidden="true"><path fill-rule="evenodd" d="M8 1a7 7 0 0 0-7 7c0 5 7 11 7 11s7-6 7-11a7 7 0 0 0-7-7Zm0 4.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5Z"/></svg>${esc(r.place ? `${r.place}, ${c.name}` : c.name)}</p>
<p class="card-intro">${esc(r.intro)}</p></div>
<div class="card-go">${open ? '' : `<span class="card-soon" role="status" data-say="${esc(ui.soon)}"></span>`}<i>${arrow}</i></div></li>`;
};
const countryPart = (c) => `<section class="country ${c.slug}" id="${c.slug}" data-land="${c.slug}" aria-labelledby="${c.slug}-name">
<div class="country-rings" aria-hidden="true"><img src="${assets}cards/rings-${c.slug}.webp" srcset="${assets}cards/rings-${c.slug}-small.webp 800w, ${assets}cards/rings-${c.slug}.webp 1400w" sizes="(max-width:39.99rem) 107vw, 112vw" width="1400" height="1589" alt="" loading="lazy" decoding="async"></div>
<h2 class="country-name" id="${c.slug}-name" aria-label="${c.name}"><span aria-hidden="true">${[...c.name].map((l, i) => `<i style="--i:${i}">${l}</i>`).join('')}</span></h2>
<ul class="cards">
${c.regions.map((r, i) => regionCard(c, r, i)).join('\n')}
</ul>
</section>`;

const projectsPage = () => {
  const plant = `${home}${Object.keys(pages)[0]}/#plant`, links = menu.map((m) => `<li><a href="${m.href}"${m.href === home ? ' aria-current="page"' : ''}>${m.label}</a></li>`).join('');
  return page({
    path: home, title: projects.title, description: projects.description, sky: '#a9d8fb', bodyClass: 'page-projects', css: ['projects'],
    header: top(plant, home).replace('</nav></header>', () => `${landLinks('menu-lands')}
<button class="menu-more" type="button" aria-expanded="false" aria-controls="menu-panel" aria-label="${ui.menu}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16"/><path d="M4 15h16"/></svg></button>
<div class="menu-panel" id="menu-panel"><ul>${links}<li><a class="menu-panel-plant" href="${plant}">${ui.plantTree}</a></li></ul></div>
</nav></header>`),
    footer: `<footer class="leave"><div class="leave-in"><a class="leave-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="leave-links">${menu.filter((m) => m.href !== home).map((m) => `<li><a href="${m.href}">${m.label}</a></li>`).join('')}<li><a href="${plant}">${ui.plantTree}</a></li></ul>
<p class="leave-note">${showMarks ? projects.note : ui.noteWithoutMarks}</p></div></footer>`,
    body: `<main id="main">
${opening()}
<div class="lands"><nav class="rail" aria-label="${esc(projects.list)}"><div class="rail-in"><p>${esc(projects.list)}</p>${landLinks('rail-list', true)}</div></nav>
${countries.map(countryPart).join('\n')}
</div>
<a class="plant-near" href="${plant}">${ui.plantTree}</a>
</main>
<script>${read('projects.js').replace(/^\/\*[\s\S]*?\*\/\s*/, '')}</script>`,
  });
};

/* ---------- Page B: one page for every entry in "pages" ---------- */
// Under "Other projects": the rest of the same country first, then the other one.
const othersOf = (c, reg) => [...countries].sort((a, b) => (b === c) - (a === c)).flatMap((x) => x.regions.filter((y) => y !== reg && y.view.card).map((y) => {
  const i = x.regions.indexOf(y);
  return { word: y.view.name ?? x.name, name: y.view.name ?? x.name, line: y.view.line, look: y.view.photo ?? x.slug, pic: `opening/${i ? `${x.slug}-${y.view.photo}` : x.slug}-phone`, href: ready(x, y) ? `${home}${key(x, y)}/` : `${home}#${x.slug}-region-${i + 1}` };
})).slice(0, 3);

/* ---------- what every page that is not open yet shows. close.mjs puts it in their place after the build ---------- */
const soonPage = () => page({
  path: '/', title: soonWords.title, description: soonWords.description, sky: '#054f78', bodyClass: 'page-soon', css: ['soon'], footer: '',
  first: ahead('indonesia', '110vw'),
  body: `<main id="main">
<header class="top"><div class="menu glass"><a class="menu-logo" href="/" aria-label="${ui.home}">${logo()}</a></div></header>
<div class="soon-words"><h1>${esc(soonWords.heading)}</h1><p>${esc(soonWords.line)}</p></div>
<div class="soon-land">${openingPhoto('indonesia', countries.find((c) => c.slug === 'indonesia').view, 'fetchpriority="high"', '110vw')}</div>
<a class="soon-go" href="${home}">${esc(soonWords.button)}</a>
</main>`,
});

/* ---------- write the files ---------- */
const out = (p, html) => { const f = join(root, p); mkdirSync(dirname(f), { recursive: true }); html = marked(html); writeFileSync(f, html); console.log(`public/projects/${p}`, (html.length / 1024).toFixed(0), 'KB'); };
writeFileSync(join(root, 'assets/icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -1 165 165">${draw(logoParts.icon, '#6B976D')}</svg>`);
out('index.html', projectsPage());
out('soon/index.html', soonPage());
const kit = { source, has, soft, esc, text, isTodo, plain, para, put, money, honorific, logo, dots, page, top, ui, menu, home, assets, showMarks, provinces, hadith: site.hadith };
for (const [where, entry] of Object.entries(pages)) {
  const c = countries.find((x) => x.regions.some((r) => key(x, r) === where)) ?? fail(`"${where}" is not in the list of countries and regions.`);
  out(`${where}/index.html`, regionPage(entry, `${home}${where}/`, { ...kit, others: othersOf(c, c.regions.find((r) => key(c, r) === where)) }));
}
