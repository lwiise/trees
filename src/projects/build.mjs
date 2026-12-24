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
const views = JSON.parse(read('data/views.json')), soft = JSON.parse(read('data/soft.json')), provinces = JSON.parse(read('data/indonesia-provinces.json')).features;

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
const founding = site.founding;
/* ---------- Page A: all projects ---------- */
/* One sky, nine lands: the opening, then the regions of both countries. Every land is a photo with its sky cut away, in one cut for wide and one for tall windows. */
const upright = '(max-aspect-ratio:11/10)';
const viewPhoto = (file, alt, how) => `<picture>${source(`opening/${file}-phone`, upright)}${source(`opening/${file}`)}<img ${how} src="${assets}opening/${file}.webp" alt="${esc(alt)}"></picture>`;
// The opening pictures are larger and come in AVIF (WebP for older browsers). Morocco has two layers: the mountains with the palms, and the village in front of them.
const openingPhoto = (file, alt, how, sizes, cls = '') => `<picture${cls && ` class="${cls}"`} style="${softly(file).slice(1)}"><source media="(max-aspect-ratio:11/10)" type="image/avif" srcset="${assets}opening/${file}-phone.avif"><source media="(max-aspect-ratio:11/10)" srcset="${assets}opening/${file}-phone.webp"><source type="image/avif" srcset="${assets}opening/${file}-2160.avif 2160w, ${assets}opening/${file}.avif 3200w" sizes="${sizes}"><img ${how} srcset="${assets}opening/${file}-2160.webp 2160w, ${assets}opening/${file}.webp 3200w" sizes="${sizes}" src="${assets}opening/${file}-2160.webp" alt="${esc(alt)}"></picture>`;
const openingSizes = { morocco: 'max(103vw, 137vh)', indonesia: 'max(110vw, 156vh)' };
// The browser starts with these before it has read anything else of the page
const ahead = (file, sizes) => `<link rel="preload" as="image" type="image/avif" media="${upright}" href="${assets}opening/${file}-phone.avif" fetchpriority="high">
<link rel="preload" as="image" type="image/avif" media="(min-aspect-ratio:1101/1000)" href="${assets}opening/${file}-2160.avif" imagesrcset="${assets}opening/${file}-2160.avif 2160w, ${assets}opening/${file}.avif 3200w" imagesizes="${sizes}" fetchpriority="high">`;
const openingLand = (c) => {
  const how = c === countries[0] ? 'fetchpriority="high"' : 'loading="lazy"', sizes = openingSizes[c.slug];
  return `<div class="view-land ${c.slug}"><div class="view-in">${openingPhoto(c.slug, c.view, how, sizes, 'view-back')}<i class="view-mist"></i>${c.slug === 'morocco' ? openingPhoto('morocco-village', '', how, sizes, 'view-front') : ''}</div></div>`;
};
// A tiny blurred copy of the photo, until the photo itself is there (written by soft.py)
const softly = (file) => (soft[file] ?? []).map((data, i) => `;--soft${i ? '-tall' : ''}:url(data:image/webp;base64,${data})`).join('');
const viewRegion = (c, r, i) => {
  const v = r.view, file = `${c.slug}-${v.photo}`, m = views[i ? file : c.slug] ?? fail(`There are no measurements for "${file}" in data/views.json.`);
  const pic = i ? `<div class="view-shot" style="--at:${m.at}%;--tone:${m.tone}${softly(file)}">${viewPhoto(file, v.alt, 'loading="lazy" decoding="sync"')}</div>`
    : openingLand(c);
  const link = ready(c, r) ? `href="${home}${key(c, r)}/" data-page data-wide="${assets}${r.slug}/flight-first.avif" data-high="${assets}${r.slug}/flight-first-tall.avif"` : `href="#${c.slug}-region-${i + 1}"`;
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
<div class="view-foot"><ul class="view-bar glass" data-lens="20 34 9">${countries.map((c, i) => `<li><button type="button" data-land="${c.slug}" aria-pressed="${!i}">${c.name} <span>${c.regions.length} ${ui.regions}</span></button></li>`).join('')}</ul></div>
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
const goal = (g) => `<section class="million" data-million data-soft="${soft.goal.join(' ')}" aria-labelledby="million-title">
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
<picture style="--soft:url(data:image/webp;base64,${soft['ending/hands'][0]})">${source('ending/hands')}<img class="saying-hands" loading="lazy" decoding="async" src="${assets}ending/hands.webp" width="1100" height="1817" alt="${esc(projects.handsAlt)}"></picture>
<a class="saying-go" href="${href}">${ui.plantTree}</a>
</div>
</section>`;
const homeward = (href) => `<footer class="leave">
<div class="leave-photo"><picture class="soft" style="--soft:url(data:image/webp;base64,${soft['ending/walk'][0]});--soft-tall:url(data:image/webp;base64,${soft['ending/walk-phone'][0]})">${source('ending/walk-phone', '(max-aspect-ratio:1/1)')}${source('ending/walk')}<img loading="lazy" decoding="async" src="${assets}ending/walk.webp" width="1800" height="912" alt="${esc(projects.walkAlt)}"></picture></div>
<div class="leave-in"><a class="leave-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="leave-links">${menu.filter((m) => m.href !== home).map((m) => `<li><a href="${m.href}">${m.label}</a></li>`).join('')}<li><a href="${href}">${ui.plantTree}</a></li></ul>
<p class="leave-note">${showMarks ? projects.note : ui.noteWithoutMarks}</p></div>
</footer>`;

const projectsPage = () => {
  const plant = `${home}${Object.keys(pages)[0]}/#plant`;
  return page({
    path: home, title: projects.title, description: projects.description, bodyClass: 'page-projects',
    header: top(plant, home), footer: homeward(plant),
    first: `${ahead('morocco', openingSizes.morocco)}\n${ahead('morocco-village', openingSizes.morocco)}`, css: ['opening', 'ending'],
    head: `\n<script defer src="${assets}js/lens.js"></script>\n<script defer onerror="retry(this)" src="${assets}js/ending.js"></script>`,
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
