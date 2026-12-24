// The page of one region. Every region has this same page: its words are in regions/<slug>.mjs, its films and photos in public/projects/assets/<slug>/.
// The order: the flight and the four facts, the map, three chapters, the partner's words, the hadith, the wall of photos, planting, other projects.
import { existsSync, readFileSync } from 'node:fs';
import { contains, mapDots, path } from './dots.mjs';

/* ---------- the map: land as dots, on one even grid. It travels as a short text: runs of sea (a), land (b) and the lit province (c), row by row ---------- */
const GRID = { west: 94.9, north: 6.2, east: 141.2, south: -11.2, gap: 0.15 };
const gridRow = (j) => GRID.north - j * GRID.gap * 0.866, gridCol = (i, j) => GRID.west + (i + (j % 2) / 2) * GRID.gap;
const boxOf = (geometry) => { const all = geometry.coordinates.flat(geometry.type === 'Polygon' ? 1 : 2); return all.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [999, 999, -999, -999]); };
const mapText = (provinces, lit) => {
  const boxes = provinces.map((f) => ({ f, box: boxOf(f.geometry) })), rows = [];
  for (let j = 0; gridRow(j) >= GRID.south; j++) {
    const y = gridRow(j), here = boxes.filter(({ box }) => y >= box[1] && y <= box[3]); let row = '', now = '', n = 0;
    for (let i = 0; gridCol(i, j) <= GRID.east; i++) {
      const x = gridCol(i, j), hit = here.find(({ f, box }) => x >= box[0] && x <= box[2] && contains(f.geometry, x, y)), k = !hit ? 'a' : hit.f.properties.name === lit ? 'c' : 'b';
      if (k !== now) { if (n) row += now + n; now = k; n = 0; } n++;
    }
    rows.push(now === 'a' ? row : row + now + n);
  }
  return rows.join('/');
};
const smallMap = (provinces, at) => {
  const to = ([x, y]) => [(x - 94.6) * 4, (6.4 - y) * 4], [x, y] = to(at);
  return `<svg class="small-map" viewBox="0 0 187 71" aria-hidden="true"><path d="${path(mapDots(provinces, [95, -11.2, 141.2, 6.1], 0.98).map(to), 1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6"/></svg>`;
};

export const regionPage = (r, at, kit) => {
  const { esc, text, isTodo, plain, para, put, money, honorific, logo, dots, page, top, ui, menu, home, assets, showMarks, provinces, hadith, others, source, soft } = kit;
  const own = `${assets}${r.slug}/`, fail = (message) => { throw new Error(`${r.name}: ${message}`); };
  const lit = provinces.find((f) => f.properties.name === r.map.province) ?? fail(`there is no province called "${r.map.province}" in src/projects/data.`);
  if (!contains(lit.geometry, ...r.map.at)) fail(`${r.map.place} lies outside ${r.map.province}.`);
  const isTall = '(max-aspect-ratio:1/1)', has = (file) => existsSync(new URL(`../../public/projects/assets/${r.slug}/${file}`, import.meta.url));
  /* until a photo is there: its tiny blurred copy (written by soft.py) */
  const softly = (wide, high) => ['', high && '-tall'].filter((k) => k !== undefined).map((k, i) => { const data = soft[`${r.slug}/${i ? high : wide}`] ?? fail(`there is no soft copy of "${i ? high : wide}". Run src/projects/soft.py.`); return `--soft${k}:url(data:image/webp;base64,${data})`; }).join(';');
  /* a film and its first picture. The script fetches the film when it comes near. If there are the finer kinds (first picture .avif, film -av1.mp4), they are offered first */
  const film = (name, alt, { eager = false, once = false } = {}) => { const first = `${name}${once ? '-first' : ''}`; return `<picture class="soft" style="${softly(first, `${first}-tall`)}">${source(`${r.slug}/${first}-tall`, isTall)}${source(`${r.slug}/${first}`)}<img src="${own}${first}.webp" width="1600" height="900" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture><video data-film="${name}"${has(`${name}-av1.mp4`) ? ' data-fine' : ''} muted playsinline${once ? ' data-once' : ' loop'} preload="none" tabindex="-1" aria-hidden="true"></video>`; };
  const photo = (p, { cls = '', small = true, vw = '100vw' } = {}) => { const sizes = (kind) => (small ? `srcset="${own}${p.file}-small.${kind} 760w, ${own}${p.file}.${kind} ${p.wide ?? 1600}w" sizes="${vw}"` : `srcset="${own}${p.file}.${kind}"`);
    return `<picture class="soft" style="${softly(p.file)}">${has(`${p.file}.avif`) && has(`${p.file}-small.avif`) ? `<source type="image/avif" ${sizes('avif')}>` : ''}<img${cls ? ` class="${cls}"` : ''} src="${own}${p.file}.webp" ${sizes('webp')} alt="${esc(p.alt ?? '')}" loading="lazy" decoding="async"${p.focus ? ` style="object-position:${p.focus};background-position:${p.focus}"` : ''}></picture>`; };
  /* the outline of the ridge stands in the page itself: without it the whole film would be invisible */
  const inside = (file) => `url(data:image/webp;base64,${readFileSync(new URL(`../../public/projects/assets/${r.slug}/${file}.webp`, import.meta.url)).toString('base64')})`;
  const hold = `<button type="button" class="hold" data-hold hidden aria-label="${ui.pause}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="hold-on" d="M9 6v12M15 6v12"/><path class="hold-off" d="M8.5 5.5v13l10-6.5z"/></svg></button>`;

  /* ---------- 1. The flight, the four facts, the map ---------- */
  const degrees = ([x, y]) => `${Math.abs(y).toFixed(2)}° ${y < 0 ? 'S' : 'N'}, ${Math.abs(x).toFixed(2)}° ${x < 0 ? 'W' : 'E'}`;
  const share = ([year, n]) => `<span class="share"><b>${n}%</b><svg viewBox="0 0 199 7" aria-hidden="true"><path d="${Array.from({ length: 25 }, (_, i) => `M${3.5 + i * 8} 3.5h0`).join('')}"/><path class="share-lit" d="${Array.from({ length: Math.round(n / 4) }, (_, i) => `M${3.5 + i * 8} 3.5h0`).join('')}"/></svg><small>${year}</small></span>`;
  const rising = (t) => t.split(' ').map((w, i) => `<span class="rise" style="--i:${i}"><i>${esc(w)}</i></span>`).join(' ');
  const flip = (a, b) => [...String(a)].map((c, i) => (c === String(b)[i] ? c : `<span class="flip" style="--i:${i}"><i>${c}</i><i>${String(b)[i]}</i></span>`)).join('');
  const fact = (f) => `<li class="land-fact"><h2>${esc(f.label)}</h2><p class="land-say">${rising(f.text)}</p>${f.share ? `<div class="land-share">${f.share.map(share).join('')}<p class="land-note">${text(f.note)}</p></div>` : para(f.note, 'land-note')}</li>`;
  /* the share of the forest, in large figures on the edge of the forest itself. The same is said in the list, so it is hidden from screen readers here */
  const lost = r.facts.find((f) => f.share), [[y1, n1], [y2, n2]] = lost?.share ?? [[0, 0], [0, 0]];
  const tells = { ...r.flight.tells, share: [n1, n2] };
  const figure = (f) => `<div><dt>${esc(f.label)}</dt><dd class="${isTodo(f.value) ? 'is-word' : /\d/.test(f.value) ? '' : 'is-word'}">${text(f.value)}</dd>${f.note ? `<dd class="land-more">${text(f.note)}</dd>` : ''}</div>`;
  const land = `<section class="land" data-land data-ridge="${r.flight.ridge}" data-focus="${[...r.flight.focus.wide, ...r.flight.focus.tall].join()}" data-at="${r.map.at.join()}" data-map="${mapText(provinces, r.map.province)}" data-grid="${[GRID.west, GRID.north, GRID.gap].join()}" data-tells="${esc(JSON.stringify(tells))}">
<div class="land-stage">
<div class="land-view">
<div class="land-sky"></div>
<div class="land-word"><h1 aria-label="${esc(r.name)}, ${esc(r.country)}">${[...r.country].map((l, i) => `<i aria-hidden="true" style="--i:${i}">${l}</i>`).join('')}</h1></div>
<div class="land-lens"><div class="land-film" style="--from:${r.flight.ridge};--edge:${inside('flight-edge')};--edge-tall:${inside('flight-edge-tall')}">${film('flight', r.flight.alt, { eager: true, once: true })}<canvas class="land-live" aria-hidden="true"></canvas></div></div>
<div class="land-foot"><a class="land-bar" href="#where" data-where>${smallMap(provinces, r.map.at)}<span class="land-bar-words"><b>${esc(r.name)}</b><span>${esc(r.line)}</span></span><em>${dots}</em></a></div>
</div>
<div class="land-tells"><div class="land-shade"></div>
<ol class="land-facts">${r.facts.map(fact).join('\n')}</ol>
${lost ? `<div class="land-was" aria-hidden="true" style="--at:${100 - n1}%"><span>${y1}</span></div><div class="land-part" aria-hidden="true"><p class="land-year">${flip(y1, y2)}</p><p class="land-n">${flip(n1, n2)}<small>%</small></p><p class="land-of">${text(lost.note)}</p></div>` : ''}
<p class="land-pin" aria-hidden="true"><span>${esc(r.map.place)}</span></p>
<ul class="land-tabs glass">${r.facts.map((f, i) => `<li><button type="button" data-fact="${i}">${esc(f.label)}</button></li>`).join('')}</ul></div>
<div class="land-where" id="where"><h2 class="land-region">${esc(r.name)}</h2>
<p class="land-spot"><i></i><span><b>${esc(r.map.place)}</b><small>${degrees(r.map.at)}</small></span></p>
<dl class="land-figures">${r.figures.map(figure).join('\n')}</dl></div>
${hold}
</div>
</section>`;

  /* ---------- 2. Three chapters: the words stay, the film behind them changes ---------- */
  const work = `<section class="work" data-work aria-label="${ui.howWeWork}">
<div class="work-stage" style="--n:${r.chapters.length}">
<div class="work-films">${r.chapters.map((c, i) => `<div class="work-film" style="--i:${i}"><div class="work-cut">${film(c.film, c.alt)}</div></div>`).join('')}</div>
<div class="work-words">${r.chapters.map((c, i) => `<div class="work-word${i ? '' : ' is-on'}" style="--i:${i}"><h2><button type="button">${esc(c.title)}</button></h2><div class="work-text">${para(c.text)}</div></div>`).join('')}</div>
${hold}
</div>
</section>`;

  /* ---------- 3. The partner ---------- */
  const voice = `<section class="voice"><figure class="voice-in" data-read><blockquote><p><span class="fill">${r.quote.standIn ? esc(r.quote.text) : `“${esc(r.quote.text)}”`}</span></p></blockquote>
<figcaption>${photo(r.quote.photo, { cls: 'voice-pic', vw: '96px' })}${para(r.quote.by)}</figcaption></figure></section>`;

  /* ---------- 4. The hadith. "a bird, or a person or an animal": the picture follows the words ---------- */
  const eats = `<section class="eats" data-eats aria-label="${esc(hadith.source)}">
<div class="eats-stage">
<div class="eats-pics">${r.eats.map((p, i) => `<picture class="eats-pic soft${i ? '' : ' is-on'}"${p.word ? ` data-word="${p.word}"` : ''} style="--wide:${p.focus[0]};--tall:${p.focus[1]};${softly(`eats-${p.file}`, `eats-${p.file}-tall`)}"><source media="${isTall}" type="image/avif" srcset="${own}eats-${p.file}-tall.avif"><source media="${isTall}" srcset="${own}eats-${p.file}-tall.webp"><source media="(min-width:2000px),(min-resolution:1.25dppx)" type="image/avif" srcset="${own}eats-${p.file}.avif"><source type="image/avif" srcset="${own}eats-${p.file}-1920.avif"><img src="${own}eats-${p.file}.webp" alt="${esc(p.alt)}" loading="lazy" decoding="async"></picture>`).join('')}</div>
<canvas class="eats-live" aria-hidden="true"></canvas>
<div class="eats-words glass"><blockquote><p><span class="fill">${esc(hadith.before)}${honorific(hadith.honorific)}${esc(hadith.after)}</span></p></blockquote><p class="eats-source">${hadith.source}</p></div>
</div>
</section>`;

  /* ---------- 5. The wall of photos ---------- */
  const shots = r.gallery.photos; if (shots.length > 10) fail('the wall holds ten photos at most.');
  const by = (file) => { const c = r.credits.find((x) => x.file === file); return c ? ` data-by="${esc(put(ui.photoBy, { name: `${c.by}, ${c.licence}` }))}"` : ''; };
  const wall = `<section class="wall" data-wall aria-label="${esc(r.gallery.title)}">
<div class="wall-stage">
<ul class="wall-tiles"><li class="wall-tile wall-main"><div class="wall-film">${film(r.gallery.film, r.gallery.filmAlt)}</div></li>
${shots.map((p, i) => `<li class="wall-tile wall-${'abcdefghij'[i]}"><button type="button" data-shot="${i}" data-full="${own}${p.file}.webp"${has(`${p.file}.avif`) ? ` data-fine="${own}${p.file}.avif"` : ''} data-caption="${esc(p.caption)}"${by(p.file)} aria-label="${ui.enlarge} ${esc(p.caption)}">${photo(p, { vw: '(max-aspect-ratio:1/1) 46vw, 24vw' })}</button></li>`).join('\n')}</ul>
<h2 class="wall-title">${esc(r.gallery.title)}</h2>
</div>
</section>
<dialog class="light" data-light aria-label="${ui.gallery}"><button type="button" class="light-btn light-close" data-close aria-label="${ui.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
<figure><img alt="" data-light-img><figcaption aria-live="polite" aria-atomic="true"><span data-light-caption></span> <small data-light-by></small> <span class="light-n" data-light-n></span></figcaption></figure>
<button type="button" class="light-btn light-prev" data-prev aria-label="${ui.previous}">${dots}</button><button type="button" class="light-btn light-next" data-next aria-label="${ui.next}">${dots}</button></dialog>`;

  /* ---------- 6. Planting: choose a tree, see how many ---------- */
  for (const s of r.plant.species) if (s.price != null && (typeof s.price !== 'number' || !r.plant.currency)) fail('a price is a plain number, and prices need a currency, for example currency: \'USD\'.');
  const species = (s, i) => `<label class="kind"><input type="radio" name="species" value="${esc(plain(s.name))}"${i ? '' : ' checked'}${s.price == null ? '' : ` data-price="${s.price}"`}><span class="kind-box">${photo({ file: s.photo, focus: s.focus }, { vw: '96px' })}<span class="kind-words"><b>${text(s.name)}</b><small>${s.price == null ? text(ui.priceToCome) : esc(put(ui.price, { price: money(s.price, r.plant.currency) }))}</small>${s.season == null ? '' : `<small>${esc(put(ui.season, { season: s.season }))}</small>`}</span></span></label>`;
  const plant = `<section class="plant" id="plant" aria-labelledby="plant-title">
<form class="plant-form" data-plant method="dialog" data-field="${assets}ending/"${r.plant.currency ? ` data-currency="${r.plant.currency}"` : ''} novalidate>
<h2 id="plant-title">${esc(r.plant.heading)}</h2>
<div class="plant-field"><picture class="soft" style="--soft:url(data:image/webp;base64,${soft['ending/one-phone'][0]})">${source('ending/one-phone')}<img src="${assets}ending/one-phone.webp" alt="" loading="lazy" decoding="async"></picture>
<div class="plant-count"><label class="plant-n"><span class="sr">${ui.howMany}</span><span class="plant-mirror" data-mirror aria-hidden="true">1</span><input id="qty" name="quantity" type="text" inputmode="numeric" autocomplete="off" value="1" maxlength="5"></label><span class="plant-unit" data-unit aria-hidden="true">${ui.script.one}</span></div>
<div class="plant-picks">${[1, 10, 100, 1000].map((n) => `<button type="button" data-pick="${n}" aria-label="${put(n === 1 ? ui.script.tree : ui.script.trees, { n: n.toLocaleString('en-US') })}">${n.toLocaleString('en-US')}</button>`).join('')}</div>
<div class="plant-step"><button type="button" data-less aria-label="${ui.fewer}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><button type="button" data-more aria-label="${ui.more}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button></div></div>
<div class="plant-side"><fieldset class="plant-kinds"><legend class="sr">${ui.species}</legend>${r.plant.species.map(species).join('\n')}</fieldset>
<fieldset class="plant-who"><legend class="sr">${ui.who}</legend><label><input type="radio" name="for" value="me" checked><span>${ui.forMe}</span></label><label><input type="radio" name="for" value="gift"><span>${ui.asGift}</span></label></fieldset>
<div class="plant-gift" data-gift hidden><label>${ui.theirName}<input type="text" name="to" autocomplete="off" aria-describedby="to-error"></label><p class="plant-error" id="to-error" role="alert" hidden></p><label>${ui.message} <span>${ui.optional}</span><input type="text" name="message" maxlength="200" autocomplete="off"></label></div>
<button class="plant-add" type="submit"><span data-add>${put(ui.script.add, { trees: put(ui.script.tree, { n: 1 }) })}</span> <span data-total></span></button>
<div class="plant-says"><p class="plant-done" data-done role="status"></p><p class="plant-small">${ui.sampleOnly}</p></div></div>
</form></section>`;

  /* ---------- 7. Other projects ---------- */
  const other = (o) => `<li><a class="other ${o.look}" href="${o.href}" style="--n:${Math.max(8, o.word.length)}"><span class="other-word" aria-hidden="true">${esc(o.word)}</span><picture style="--soft:url(data:image/webp;base64,${soft[o.pic.replace(/^opening\/|-phone$/g, '')][1]})">${source(o.pic)}<img src="${assets}${o.pic}.webp" alt="" loading="lazy" decoding="async"></picture><span class="other-bar"><span><b>${esc(o.name)}</b><small>${esc(o.line)}</small></span><em>${dots}</em></span></a></li>`;
  const more = `<section class="others" aria-labelledby="others-title"><div class="others-head"><h2 id="others-title">${ui.otherProjects}</h2><a href="${home}">${ui.allProjects}</a></div>
<ul class="others-row">${others.map(other).join('\n')}</ul></section>`;

  const DEEDS = { Pexels: 'https://www.pexels.com/license/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/' };
  const credit = (c) => `<li><a href="${c.href}">${esc(c.what)}</a>, ${c.by ? `${esc(c.by)}, ` : ''}<a href="${DEEDS[c.licence] ?? fail(`the licence "${c.licence}" is not in the list.`)}">${c.licence}</a></li>`;
  const footer = `<footer class="leave">
<div class="leave-photo">${photo(r.walk).replace('<img', '<img width="1600" height="1067"')}</div>
<div class="leave-in"><a class="leave-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="leave-links">${menu.map((m) => `<li><a href="${m.href}">${m.label}</a></li>`).join('')}<li><a href="#plant">${ui.plantTree}</a></li></ul>
<p class="leave-note">${showMarks ? esc(r.note) : ui.noteWithoutMarks}</p>
<details class="leave-more"><summary>${ui.sources}</summary><ul>${r.sources.map((s) => `<li><a href="${s.href}">${esc(s.text)}</a></li>`).join('')}${r.credits.map(credit).join('')}</ul><p>${ui.edited}</p></details></div>
</footer>`;

  return page({
    path: at, title: r.title, description: r.description, sky: '#469cee', bodyClass: 'page-region', data: ` data-media="${own}"`, header: top('#plant', at), footer,
    first: [['-tall', isTall], ['', '(min-aspect-ratio:1001/1000)']].map(([k, media]) => `<link rel="preload" as="image" type="image/avif" media="${media}" href="${own}flight-first${k}.avif" fetchpriority="high">`).join('\n'), css: ['region'],
    head: `\n<script defer src="${assets}js/lens.js"></script>\n<script defer src="${assets}js/paint.js"></script>\n<script defer data-need onerror="retry(this)" src="${assets}js/region.js"></script>`,
    body: `<main id="main">\n${[land, work, voice, eats, wall, plant, more].join('\n\n')}\n</main>`,
  });
};
