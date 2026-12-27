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
const soft = JSON.parse(read('data/soft.json'));
// The outlines of a country's regions: data/<name>.json, made of GeoJSON features with a "name"
const outlines = (name) => JSON.parse(read(`data/${name}.json`)).features;

/* ---------- small helpers ---------- */
const fail = (message) => { throw new Error(message); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isTodo = (v) => v !== null && typeof v === 'object' && 'todo' in v;
const plain = (v) => (isTodo(v) ? v.todo : String(v ?? ''));
const text = (v) => (!isTodo(v) ? esc(plain(v)) : showMarks ? `<span class="todo">${esc(v.todo)}</span>` : v.marksOnly ? '' : esc(v.todo));
const para = (v, cls = '') => { const t = text(v); return t ? `<p${cls ? ` class="${cls}"` : ''}>${t.replace(/ (\S{1,8})$/, '\u00a0$1')}</p>` : ''; }; // the last word never stands alone
const put = (words, fill) => words.replace(/\{(\w+)\}/g, (all, k) => fill[k] ?? all);
const num = (n) => n.toLocaleString('en-US');
const money = (n, currency) => new Intl.NumberFormat('en-US', { style: 'currency', currency, ...(Number.isInteger(n) ? { maximumFractionDigits: 0 } : {}) }).format(n).replace(/^\$/, 'US$\u00a0');
const degrees = ([x, y]) => `${Math.abs(y).toFixed(2)}° ${y < 0 ? 'S' : 'N'}, ${Math.abs(x).toFixed(2)}° ${x < 0 ? 'W' : 'E'}`;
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
<script>document.documentElement.classList.add('js'${/page-(projects|region)/.test(bodyClass) ? ", 'on-photo'" : ''}); // both openings are photos: so the words of the menu are white from the first moment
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
const top = (plantHref, path, extra = '') => { const links = menu.map((m) => `<li><a href="${m.href}"${m.href === path ? ' aria-current="page"' : path.startsWith(m.href) ? ' aria-current="true"' : ''}>${m.label}</a></li>`).join(''); return `<header class="top"><nav class="menu" aria-label="${ui.mainNav}">
<a class="menu-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="menu-links">${links}</ul>
<a class="cart" href="${plantHref}" data-cart hidden></a>
${extra}<a class="menu-plant" href="${plantHref}">${ui.plantTree}</a>
<button class="menu-more" type="button" aria-expanded="false" aria-controls="menu-panel" aria-label="${ui.menu}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16"/><path d="M4 15h16"/></svg></button>
<div class="menu-panel" id="menu-panel"><ul>${links}<li><a href="${plantHref}">${ui.plantTree}</a></li></ul></div>
</nav></header>`; };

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
// "tall": when its own cut for phones (<file>-tall) is shown
const cardPhoto = ({ file, alt, w = 1280, h = 960 }, sizes, how, tall = '') => {
  const set = (type) => `${assets}cards/${file}-small.${type} ${w / 2 + 80}w, ${assets}cards/${file}.${type} ${w}w`;
  return `<picture class="soft" style="${softly(`cards/${file}`).slice(1)}${tall ? softly(`cards/${file}-tall`).replace('--soft:', '--soft-tall:') : ''}">${tall ? source(`cards/${file}-tall`, tall) : ''}<source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><img ${how} srcset="${set('webp')}" sizes="${sizes}" src="${assets}cards/${file}.webp" width="${w}" height="${h}" alt="${esc(alt)}"></picture>`;
};
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const pin = '<svg viewBox="0 0 16 20" aria-hidden="true"><path fill-rule="evenodd" d="M8 1a7 7 0 0 0-7 7c0 5 7 11 7 11s7-6 7-11a7 7 0 0 0-7-7Zm0 4.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5Z"/></svg>';
const landLinks = (cls, numbers) => `<ul class="${cls}">${countries.map((c, i) => `<li><a href="#${c.slug}" data-land="${c.slug}"${i ? '' : ' aria-current="true"'}>${numbers ? `<i aria-hidden="true">${i + 1}</i>` : ''}<span>${c.name}</span></a></li>`).join('')}</ul>`;

// Figures that light up one after the other. Who listens to the page hears the whole number
const digits = (v) => `<span class="sr">${esc(v)}</span><span class="digits" aria-hidden="true">${[...v].map((d, i) => `<i style="--i:${i}">${esc(d)}</i>`).join('')}</span>`;
// Words that come in letter by letter while the page scrolls (--in and --out go from 0 to 1). Who listens to the page hears the whole sentence
const letters = (t) => `<span class="sr">${esc(t)}</span><span class="letters" aria-hidden="true">${t.split(' ').map((w) => `<b>${[...w].map((l) => `<i>${esc(l)}</i>`).join('')}</b>`).join(' ')}</span>`;
const go = `<i class="go" aria-hidden="true">${dots}</i>`;
const opening = () => `<div class="stay" data-stay><section class="open stage" data-dark aria-labelledby="open-title"><div class="open-photo veil">${cardPhoto(projects.photo, '100vw', 'fetchpriority="high"', '(max-width:48rem),(max-aspect-ratio:11/10)')}</div>
<div class="open-in"><h1 id="open-title" data-words>${projects.heading.map((l) => `<span>${esc(l)}</span>`).join(' ')}</h1>
<p class="open-intro">${esc(projects.intro)}</p>
<ul class="open-lands">${countries.map((c) => `<li><a class="clear" href="#${c.slug}"><span class="open-thumb">${cardPhoto({ file: projects.lands[c.slug], alt: '' }, '4rem', 'decoding="async"')}</span>${c.name}</a></li>`).join('')}</ul></div>
</section></div>`;
// What a person can see of one tree later. The rows are an example, and marked as one
const { record } = site, recordRows = () => `<dl class="record-rows">${record.rows.map(([k, v, live]) => `<div><dt>${esc(k)}</dt><dd${live ? ' class="is-live"' : ''}>${esc(v)}</dd></div>`).join('')}</dl>`, recordTag = `<span class="record-tag">${esc(record.tag)}</span>`;
// The founding hadith stands on the same ground as the last country. Then the frame of the goal opens: so the page goes over without an edge
const { founding } = site, million = projects.million;
const vow = () => `<section class="vow" data-read aria-label="${esc(founding.source)}"><p class="vow-says">${esc(founding.says[0])}${honorific(founding.says[1])}${esc(founding.says[2])}</p>
<blockquote><p><span class="fill">${esc(founding.text)}</span></p></blockquote><p class="vow-source">${esc(founding.source)}</p></section>`;
const goal = () => `<div class="million-ground"><section class="million" data-dark data-frame aria-labelledby="million-title"><div class="million-photo veil"><picture class="soft" style="${softly(`cards/${million.photo}`).slice(1)}">${source(`cards/${million.photo}-tall`, '(max-aspect-ratio:1/1)')}${source(`cards/${million.photo}`)}<img src="${assets}cards/${million.photo}.webp" alt="${esc(million.alt)}" loading="lazy" decoding="async"></picture></div>
<div class="million-in"><h2 id="million-title" class="rises">${esc(million.heading[0])} ${digits(million.heading[1])} ${esc(million.heading[2])}</h2>
<div class="million-cards"><dl class="million-so clear pop"><dt>${esc(million.so.label)}</dt><dd>${digits(million.so.value)}</dd><dd class="unit">${esc(million.so.unit)}</dd></dl>
<div class="million-record clear pop"><div class="million-shot">${cardPhoto({ file: record.photo.file, alt: record.photo.alt, w: 1200, h: 1014 }, '(min-width:64rem) 20rem, 92vw', 'loading="lazy" decoding="async"')}<span class="spot">${pin}${degrees(Object.values(pages)[0].map.areas[0].at)}</span></div><div><h3>${esc(record.title)}${recordTag}</h3><p>${esc(record.text)}</p>${recordRows()}<a class="button" href="${home}${Object.keys(pages)[0]}/#plant">${ui.plantTree}</a></div></div></div></div>
</section></div>`;
const regionCard = (c, r, i) => {
  const open = ready(c, r), name = r.view.name ?? `Region ${i + 1}`;
  const words = esc(name);
  return `<li class="card${open ? ' is-open' : ''}" id="${c.slug}-region-${i + 1}" style="--k:${i % 3}"><div class="card-photo${open ? ' notch' : ''}">${cardPhoto({ file: r.photo, alt: r.view.alt ?? c.view }, '(min-width:64rem) 25vw, (min-width:40rem) 46vw, 92vw', 'loading="lazy" decoding="async"')}</div>${open ? go : `<span class="card-soon clear">${esc(ui.soon)}</span>`}
<div class="card-words"><h3>${open ? `<a class="card-link" href="${home}${key(c, r)}/">${words}</a>` : words}</h3>
<p class="card-place">${pin}${esc(r.place ? `${r.place}, ${c.name}` : c.name)}</p>
<p class="card-intro">${esc(r.intro)}</p></div></li>`;
};
// The sapling of the logo, traced in a thin line: the quiet pattern behind a country
const traced = `<svg class="traced" viewBox="-4 -4 133 165" aria-hidden="true">${logoParts.icon.map((p) => `<path d="${p.d}"/>`).join('')}</svg>`;
const countryPart = (c) => `<section class="country sheet ${c.slug}" id="${c.slug}" data-land="${c.slug}" aria-labelledby="${c.slug}-name">
<div class="country-trace">${traced}</div>
<h2 class="country-name" id="${c.slug}-name">${c.name}</h2>
<ul class="cards">
${c.regions.map((r, i) => regionCard(c, r, i)).join('\n')}
</ul>
</section>`;

const projectsPage = () => {
  const plant = `${home}${Object.keys(pages)[0]}/#plant`; // the first region with a page. With more pages: the list of countries, so that people choose the place first
  return page({
    path: home, title: projects.title, description: projects.description, sky: '#4d5f47', bodyClass: 'page-projects', css: ['projects'],
    header: top(plant, home),
    footer: `<footer class="leave" data-dark><div class="leave-in"><a class="leave-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="leave-links">${menu.filter((m) => m.href !== home).map((m) => `<li><a href="${m.href}">${m.label}</a></li>`).join('')}<li><a href="${plant}">${ui.plantTree}</a></li></ul>
<p class="leave-note">${showMarks ? projects.note : ui.noteWithoutMarks} ${ui.photosBy} ${projects.credits.map((c) => `<a href="${c.href}">${esc(c.what)}</a>, ${esc(c.by)}`).join('. ')}. <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, cropped.</p></div></footer>`,
    body: `<main id="main">
${opening()}
<div class="lands"><nav class="rail" aria-label="${esc(projects.list)}"><div class="rail-in"><p>${esc(projects.list)}</p>${landLinks('rail-list', true)}</div></nav>
${countries.map(countryPart).join('\n')}
</div>
${vow()}
${goal()}
</main>
<script>${read('projects.js').replace(/^\/\*[\s\S]*?\*\/\s*/, '')}</script>`,
  });
};

/* ---------- Page B: one page for every entry in "pages" ---------- */
// Under "Browse other projects": every country with its regions, the page's own country last. The region of the page itself is no link.
const nearbyOf = (c, reg) => [...countries.filter((x) => x !== c), c].map((x) => { const shown = x.regions.find((r) => r !== reg) ?? x.regions[0]; return { country: x.name, href: `${home}#${x.slug}`, photo: x.cover ?? shown.photo, alt: shown.view.alt ?? x.view, regions: x.regions.map((r, i) => ({ name: r.view.name ?? `Region ${i + 1}`, here: r === reg, open: ready(x, r), href: ready(x, r) ? `${home}${key(x, r)}/` : `${home}#${x.slug}-region-${i + 1}` })) }; });

/* ---------- what every page that is not open yet shows. close.mjs puts it in their place after the build ---------- */
const soonPage = () => page({
  path: '/', title: soonWords.title, description: soonWords.description, sky: '#054f78', bodyClass: 'page-soon', css: ['soon'], footer: '',
  first: ahead('indonesia', '110vw'),
  body: `<main id="main">
<header class="top"><div class="menu"><a class="menu-logo" href="/" aria-label="${ui.home}">${logo()}</a></div></header>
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
const kit = { source, has, soft, esc, text, isTodo, plain, para, put, money, honorific, logo, dots, page, top, ui, menu, home, assets, showMarks, outlines, degrees, hadith: site.hadith, cardPhoto, arrow, pin, digits, traced, letters, record, recordRows, recordTag };
for (const [where, entry] of Object.entries(pages)) {
  const c = countries.find((x) => x.regions.some((r) => key(x, r) === where)) ?? fail(`"${where}" is not in the list of countries and regions.`);
  out(`${where}/index.html`, regionPage(entry, `${home}${where}/`, { ...kit, nearby: nearbyOf(c, c.regions.find((r) => key(c, r) === where)) }));
}
