// The page of one region. Every region has this same page: its words are in regions/<slug>.mjs, its films and photos in public/projects/assets/<slug>/.
// The order: opening with the map, the snapshot, the map up close, the story, the film, how we work, the partner, the numbers, the hadith, the photos, choosing a tree, other projects.
import { existsSync } from 'node:fs';
import { contains } from './dots.mjs';

/* ---------- the map: the land in one colour, the region of the page in green. 10 units are one degree ---------- */
let from = [0, 0];
const X = (lon) => (lon - from[0]) * 10, Y = (lat) => (from[1] - lat) * 10;
const shape = (features) => features.map(({ geometry: g }) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flat().map((ring) => {
  let last = ''; const points = ring.map(([x, y]) => `${+X(x).toFixed(1)} ${+Y(y).toFixed(1)}`).filter((p) => p !== last && (last = p));
  return points.length > 3 ? `M${points.join('L')}Z` : '';
}).join('')).join('');

export const regionPage = (r, at, kit) => {
  const { esc, text, isTodo, plain, para, put, money, honorific, logo, dots, page, top, ui, menu, home, assets, showMarks, outlines, degrees, hadith, nearby, source, soft, cardPhoto, arrow, pin, digits, traced, letters, record, recordRows, recordTag } = kit;
  const own = `${assets}${r.slug}/`, fail = (message) => { throw new Error(`${r.name}: ${message}`); };
  from = r.map.from; const provinces = outlines(r.map.data);
  const lit = provinces.find((f) => f.properties.name === r.map.province) ?? fail(`there is no province called "${r.map.province}" in data/${r.map.data}.json.`);
  const also = (r.map.also ?? []).map((n) => provinces.find((f) => f.properties.name === n) ?? fail(`there is no province called "${n}" in src/projects/data.`));
  for (const a of r.map.areas) if (!contains(lit.geometry, ...a.at)) fail(`${a.name} lies outside ${r.map.province}.`);
  const isTall = '(max-aspect-ratio:1/1)', has = (file) => existsSync(new URL(`../../public/projects/assets/${r.slug}/${file}`, import.meta.url));
  /* until a photo is there: its tiny blurred copy (written by soft.py) */
  const blur = (file) => soft[`${r.slug}/${file}`] ?? fail(`there is no soft copy of "${file}". Run src/projects/soft.py.`);
  const softly = (wide, high) => `--soft:url(data:image/webp;base64,${blur(wide)})${high ? `;--soft-tall:url(data:image/webp;base64,${blur(high)})` : ''}`;
  /* a film and its first picture. The script fetches the film when it comes near. "one": the same film for wide and tall windows */
  const film = (name, alt, { eager = false, once = false, one = false } = {}) => { const first = `${name}${has(`${name}-first.webp`) ? '-first' : ''}`; return `<picture class="soft" style="${softly(first, one ? '' : `${first}-tall`)}">${one ? '' : source(`${r.slug}/${first}-tall`, isTall)}${source(`${r.slug}/${first}`)}<img src="${own}${first}.webp" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture><video data-film="${name}"${one ? ' data-one' : ''}${has(`${name}-av1.mp4`) ? ' data-fine' : ''} muted playsinline${once ? ' data-once' : ' loop'} preload="none" tabindex="-1" aria-hidden="true"></video>`; };
  const photo = (p, { cls = '', vw = '100vw' } = {}) => { const small = has(`${p.file}-small.webp`), sizes = (kind) => (small ? `srcset="${own}${p.file}-small.${kind} 760w, ${own}${p.file}.${kind} 1600w" sizes="${vw}"` : `srcset="${own}${p.file}.${kind}"`);
    return `<picture class="soft" style="${softly(p.file)}">${has(`${p.file}.avif`) && (!small || has(`${p.file}-small.avif`)) ? `<source type="image/avif" ${sizes('avif')}>` : ''}<img${cls ? ` class="${cls}"` : ''} src="${own}${p.file}.webp" ${sizes('webp')} alt="${esc(p.alt ?? '')}" loading="lazy" decoding="async"${p.focus ? ` style="object-position:${p.focus};background-position:${p.focus}"` : ''}></picture>`; };
  /* a photo that fills the screen, with its own cut for phones */
  const full = (p) => `<picture class="soft" style="${softly(p.file, `${p.file}-tall`)}">${source(`${r.slug}/${p.file}-tall`, isTall)}${source(`${r.slug}/${p.file}`)}<img src="${own}${p.file}.webp" alt="${esc(p.alt)}" loading="lazy" decoding="async"></picture>`;
  const hold = `<button type="button" class="hold glass" data-hold hidden aria-label="${ui.pause}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="hold-on" d="M9 6v12M15 6v12"/><path class="hold-off" d="M8.5 5.5v13l10-6.5z"/></svg></button>`;

  /* one drawing of the land for all maps of the page. "size": how large a dot is, in units of the map */
  const land = `<svg class="sr" aria-hidden="true"><defs><path id="land" d="${shape(provinces.filter((f) => f !== lit && !also.includes(f)))}"/><path id="isle" d="${shape(provinces.filter((f) => r.map.island.includes(f.properties.name)))}"/><path id="also" d="${shape(also)}"/><path id="region" d="${shape([lit])}"/></defs></svg>`;
  const view = r.map.views;
  const middle = (f) => { const ends = shape([f]).match(/-?[\d.]+ -?[\d.]+/g).map((v) => v.split(' ').map(Number)); return [0, 1].map((k) => ((Math.min(...ends.map((v) => v[k])) + Math.max(...ends.map((v) => v[k]))) / 2).toFixed(1)).join(' '); };
  const called = (f, y) => `<g class="map-area is-name" transform="translate(${middle(f)}) scale(1)"><text y="${y}">${esc(f === lit ? r.name : f.properties.name)}</text></g>`;
  const map = (box, size, { label = '', isle = false, fill = false } = {}) => `<svg class="map" viewBox="${box.join(' ')}"${fill ? ' preserveAspectRatio="xMidYMid slice"' : ''} role="img" aria-label="${esc(put(ui.mapOf, { region: r.name, country: r.country }))}"><use class="map-land" href="#${isle ? 'isle' : 'land'}"/><use class="map-also" href="#also"/><use class="map-region" href="#region"/>${r.map.areas.map((a) => `<g class="map-area" transform="translate(${X(a.at[0]).toFixed(1)} ${Y(a.at[1]).toFixed(1)}) scale(${size})"><circle class="map-ring" r="14"/><circle class="map-dot" r="6"/>${label === 'area' ? `<text y="-20">${esc(a.name)}</text>` : ''}</g>`).join('')}${label === 'area' ? called(lit, -22) + also.map((f) => called(f, 36)).join('') : ''}</svg>`;

  /* ---------- 1. Opening: country, region, and the map beside them ---------- */
  const [x, y, w] = view.island;
  const start = `<section class="start" aria-labelledby="start-title">
<div class="start-film veil">${film('flight', r.opening.alt, { eager: true, once: true })}</div>
<div class="start-in"><h1 id="start-title" aria-label="${esc(r.country)}, ${esc(r.name)}"><span class="start-country" aria-hidden="true"><span>${esc(r.country)}</span></span><span class="start-region" aria-hidden="true">${esc(r.name)}</span></h1>
<a class="start-map glass" href="#where" data-words><span class="start-sea">${map(view.island, w / 330, { isle: true })}</span><span class="start-lead"><b>${esc(r.opening.title)}</b><span>${esc(r.opening.text)}</span></span></a>
${hold}</div>
</section>`;

  /* ---------- 2. The map up close: it moves from the country to the region to the planting area ---------- */
  const where = `<section class="where" id="where" data-where aria-label="${ui.where}">
<div class="where-stage">
<div class="where-words">${r.map.steps.map((s, i) => `<div class="where-step${i ? '' : ' is-on'}"><h2>${esc(s.title)}</h2>${s.tag ? `<p class="where-tag">${esc(s.tag)}</p>` : ''}${para(s.text, 'where-text')}${s.more ? para(s.more, 'where-more') : ''}</div>`).join('')}</div>
<div class="where-map" data-views="${esc(JSON.stringify([view.country, view.island, view.region]))}" data-tall="${esc(JSON.stringify(view.near))}">${map(view.region, .05, { label: 'area' })}<ul class="where-dots">${r.map.steps.map((s, i) => `<li><button type="button" data-step="${i}" aria-label="${esc(s.title)}"${i ? '' : ' aria-current="true"'}></button></li>`).join('')}</ul></div>
</div>
</section>`;

  /* ---------- 3. Snapshot: glass cards rise over the photo, the map in the middle ---------- */
  const icons = { where: '<path d="M12 21s7-6.4 7-11.5a7 7 0 1 0-14 0C5 14.600 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>', threats: '<path d="M12 4 21 19.500H3Z"/><path d="M12 10v4.500M12 17h0"/>', trees: '<path d="M12 21v-9M12 14c-5 0-7-2.500-7-7 5 0 7 2.500 7 7ZM12 11c0-4 2-6.500 7-6.500 0 4.500-2.500 6.500-7 6.500Z"/>', people: '<circle cx="9" cy="8" r="3.200"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M15.500 5.200a3 3 0 0 1 0 5.600M17.500 14.400c2.300.7 3.500 2.600 3.500 5.600"/>', map: '<path d="M4 6.500 9 4.500l6 2 5-2v13l-5 2-6-2-5 2ZM9 4.500v13M15 6.500v13"/>' };
  const fact = (f) => `<li class="fact is-${f.icon} glass rises"><h3><svg viewBox="0 0 24 24" aria-hidden="true">${icons[f.icon]}</svg>${esc(f.label)}${f.record ? recordTag : ''}</h3>${f.map ? `<div class="fact-map">${map(view.region, .11, { fill: true })}</div>` : ''}${f.photo ? `<div class="fact-photo">${cardPhoto(f.photo, '(min-width:64rem) 24vw, 90vw', 'loading="lazy" decoding="async"')}<span class="spot">${pin}${degrees(r.map.areas[0].at)}</span></div>` : ''}${[f.text].flat().map((t) => para(t)).join('')}${f.record ? recordRows() : ''}${f.photo ? `<a class="fact-link" href="https://www.google.com/maps?q=${r.map.areas[0].at[1]},${r.map.areas[0].at[0]}" target="_blank" rel="noopener">${ui.openMaps}</a>` : ''}</li>`;
  const snap = `<section class="snap" aria-labelledby="snap-title">
<div class="snap-photo veil">${full(r.snapshot.photo)}</div>
<div class="snap-in"><div class="snap-title"><h2 id="snap-title">${esc(r.snapshot.title)}</h2>${para(r.snapshot.text)}</div>
<ul class="snap-facts">${r.snapshot.facts.map(fact).join('\n')}</ul></div>
</section>`;

  /* ---------- 4. The story of the place ---------- */
  const story = `<section class="story" aria-labelledby="story-title">
<div class="story-in"><div class="story-photo">${photo(r.story.photo, { vw: '(max-width:63.99rem) 92vw, 46vw' })}</div>
<div class="story-words"><p class="label">${esc(r.story.label)}</p><h2 id="story-title">${esc(r.story.title)}</h2>${r.story.text.map((t, i) => para(t, i ? '' : 'lead')).join('')}</div></div>
</section>`;

  /* ---------- 5. The film of the people ---------- */
  const people = `<section class="people" data-frame=".8" aria-labelledby="people-title"><div class="people-film veil" data-near>${film(r.films.main.file, r.films.main.alt, { one: true })}<h2 id="people-title">${esc(r.films.title)}</h2>${hold}</div></section>`;

  /* ---------- 6. How we work: the names on the left, film and words on the right ---------- */
  const how = `<section class="how" data-how aria-labelledby="how-title">
<div class="how-stage">
<div class="how-card"><h2 class="label" id="how-title">${ui.howWeWork}</h2><ol class="how-names">${r.chapters.map((c, i) => `<li><button type="button"${i ? '' : ' aria-current="true"'}>${esc(c.title)}</button></li>`).join('')}</ol></div>
<div class="how-films">${r.chapters.map((c, i) => `<article class="how-film${i ? '' : ' is-on'}"><div class="how-cut veil">${film(c.film, c.alt)}</div><div class="how-text glass"><h3>${esc(c.title)}</h3>${para(c.text)}</div></article>`).join('')}</div>
${hold}
</div>
</section>`;

  /* ---------- 7. The partner ---------- */
  const voice = `<section class="voice"><div class="story-trace">${traced}</div><figure class="voice-in" data-read><blockquote><p><span class="fill">${r.quote.standIn ? esc(r.quote.text) : `“${esc(r.quote.text)}”`}</span></p></blockquote>
<figcaption>${para(r.quote.by)}</figcaption></figure></section>`;

  /* ---------- 8. The numbers ---------- */
  const count = `<section class="count" aria-labelledby="count-title"><h2 id="count-title">${esc(r.numbers.title)}</h2>
<div class="count-hold rises"><picture style="${softly(r.numbers.photo.file)}"><source type="image/avif" srcset="${own}${r.numbers.photo.file}.avif"><img src="${own}${r.numbers.photo.file}.webp" width="1100" height="1762" alt="${esc(r.numbers.photo.alt)}" loading="lazy" decoding="async" onload="const here = () => this.parentNode.classList.add('is-here'); this.decode().then(here, here)"></picture></div>
<dl class="count-cards">${r.numbers.cards.map((c) => `<div class="glass rises${/^\d/.test(plain(c.value)) ? '' : ' is-word'}"><dt>${esc(c.label)}</dt><dd>${typeof c.value === 'string' && /^\d/.test(c.value) ? digits(c.value) : text(c.value)}</dd></div>`).join('')}</dl></section>`;

  /* ---------- 9. The hadith, over one wildlife photo ---------- */
  const eats = `<section class="eats" data-read data-frame=".8" aria-label="${esc(hadith.source)}"><div class="eats-photo veil">${full(r.wildlife)}</div>
<div class="eats-words"><blockquote><p><span class="fill">${esc(hadith.before)}${honorific(hadith.honorific)}${esc(hadith.after)}</span></p></blockquote><p class="eats-source">${hadith.source}</p></div></section>`;

  /* ---------- 10. The gallery: one film fills the window, then the camera goes back and shows what is around it ---------- */
  const shots = r.gallery.photos; if (shots.length !== 4) fail('the gallery holds four photos, one for each corner.');
  const by = (file) => { const c = r.credits.find((k) => k.file === file); return c ? ` data-by="${esc(put(ui.photoBy, { name: `${c.by}, ${c.licence}` }))}"` : ''; };
  const shot = (p, i) => `<li class="wall-tile wall-${'abcd'[i]}"><button type="button" class="veil" data-shot="${i}" data-full="${own}${p.file}.webp"${has(`${p.file}.avif`) ? ` data-fine="${own}${p.file}.avif"` : ''} data-caption="${esc(p.caption)}"${by(p.file)} aria-label="${ui.enlarge} ${esc(p.caption)}">${photo(p, { vw: '(max-aspect-ratio:1/1) 60vw, 50vw' })}</button></li>`;
  const side = (s, k) => `<li class="wall-tile wall-${k} veil">${film(s.file, s.alt, { one: true })}</li>`;
  const wall = `<section class="wall" data-wall aria-labelledby="wall-title">
<div class="wall-stage">
<div class="wall-words"><h2 class="wall-title" id="wall-title">${letters(r.gallery.title)}</h2><p class="wall-title">${letters(r.gallery.then)}</p></div>
<ul class="wall-tiles">${shot(shots[0], 0)}${shot(shots[1], 1)}
${side(r.gallery.sides[0], 'left')}<li class="wall-tile wall-main"><div class="wall-film veil">${film(r.gallery.film, r.gallery.filmAlt)}</div></li>${side(r.gallery.sides[1], 'right')}
${shot(shots[2], 2)}${shot(shots[3], 3)}</ul>
${hold}
</div>
</section>
<dialog class="light" data-light aria-label="${ui.gallery}"><button type="button" class="light-btn light-close" data-close aria-label="${ui.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
<figure><img alt="" data-light-img><figcaption aria-live="polite" aria-atomic="true"><span data-light-caption></span> <small data-light-by></small> <span class="light-n" data-light-n></span></figcaption></figure>
<button type="button" class="light-btn light-prev" data-prev aria-label="${ui.previous}">${dots}</button><button type="button" class="light-btn light-next" data-next aria-label="${ui.next}">${dots}</button></dialog>`;

  /* ---------- 11. Choose a tree ---------- */
  for (const s of r.plant.species) if (s.price != null && (typeof s.price !== 'number' || !r.plant.currency)) fail('a price is a plain number, and prices need a currency, for example currency: \'USD\'.');
  const blank = `<i class="blank"><span class="sr">${esc(plain(ui.toCome))}</span></i>`;
  const species = (s, i) => `<label class="kind"><input type="radio" name="species" value="${esc(plain(s.name))}"${i ? '' : ' checked'}${s.price == null ? '' : ` data-price="${s.price}"`}><span class="kind-box"><span class="kind-photo">${photo({ file: s.photo, focus: s.focus }, { vw: '(max-width:39.99rem) 40vw, 30vw' })}</span><span class="kind-words"><b>${text(s.name)}</b><span class="kind-row"><small>${ui.priceRow}</small> ${s.price == null ? blank : esc(money(s.price, r.plant.currency))}</span><span class="kind-row"><small>${ui.seasonRow}</small> ${s.season == null ? blank : esc(s.season)}</span></span><span class="kind-pick" aria-hidden="true"><i>${ui.choose}</i><i>${ui.chosen}</i></span></span></label>`;
  const plant = `<section class="plant" id="plant" aria-labelledby="plant-title">
<form class="plant-form" data-plant method="dialog"${r.plant.currency ? ` data-currency="${r.plant.currency}"` : ''} novalidate>
<h2 id="plant-title">${esc(r.plant.heading)}</h2>
${r.plant.species.some((s) => isTodo(s.name) || s.price == null || s.season == null) ? `<p class="plant-later">${ui.later}</p>\n` : ''}<fieldset class="plant-kinds"><legend class="sr">${ui.species}</legend>${r.plant.species.map(species).join('\n')}</fieldset>
<div class="plant-bar"><div class="plant-many"><label class="label" for="qty">${ui.howMany}</label><div class="plant-step"><button type="button" data-less aria-label="${ui.fewer}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><input id="qty" name="quantity" type="text" inputmode="numeric" autocomplete="off" value="1" maxlength="5"><button type="button" data-more aria-label="${ui.more}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button></div></div>
<fieldset class="plant-whom"><legend class="label">${ui.who}</legend><div class="plant-who"><label><input type="radio" name="for" value="me" checked><span>${ui.forMe}</span></label><label><input type="radio" name="for" value="gift"><span>${ui.asGift}</span></label></div></fieldset>
<div class="plant-gift" data-gift hidden><label>${ui.theirName}<input type="text" name="to" autocomplete="off" aria-describedby="to-error"><span class="plant-error" id="to-error" role="alert" hidden></span></label><label>${ui.yourName}<input type="text" name="from" autocomplete="off"></label><label>${ui.message} ${ui.optional}<input type="text" name="message" maxlength="200" autocomplete="off"></label></div>
<button class="plant-add" type="submit"><span data-add>${put(ui.script.add, { trees: put(ui.script.tree, { n: 1 }) })}</span> <span data-total></span></button></div>
<p class="plant-done" data-done role="status"></p><p class="plant-small">${ui.sampleOnly}</p>
</form></section>`;

  /* ---------- 12. Other projects ---------- */
  const other = (o) => `<li class="other rises"><a class="other-land" href="${o.href}"><div class="other-photo">${cardPhoto({ file: o.photo, alt: '' }, '(min-width:40rem) 46vw, 92vw', 'loading="lazy" decoding="async"')}</div><h3>${esc(o.country)}</h3></a>
<ul class="other-list">${o.regions.map((x) => `<li>${x.here ? `<span aria-current="page">${esc(x.name)} <small>${ui.youAreHere}</small></span>` : `<a href="${x.href}"${x.open ? ' class="is-open"' : ''}>${esc(x.name)}${x.open ? dots : ''}</a>`}</li>`).join('')}</ul></li>`;
  const more = `<section class="others" aria-labelledby="others-title"><div class="others-head"><div><h2 id="others-title">${ui.otherProjects}</h2>${nearby.some((o) => o.regions.some((x) => !x.here && !x.open)) ? `<p>${ui.othersSoon}</p>` : ''}</div><a href="${home}">${ui.allProjects}${dots}</a></div>
<ul class="others-row">${nearby.map(other).join('\n')}</ul></section>`;

  const DEEDS = { Pexels: 'https://www.pexels.com/license/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/' };
  const credit = (c) => `<li><a href="${c.href}">${esc(c.what)}</a>, ${c.by ? `${esc(c.by)}, ` : ''}<a href="${DEEDS[c.licence] ?? fail(`the licence "${c.licence}" is not in the list.`)}">${c.licence}</a></li>`;
  const footer = `<footer class="leave"><div class="leave-in"><a class="leave-logo" href="/" aria-label="${ui.home}">${logo()}</a>
<ul class="leave-links">${menu.map((m) => `<li><a href="${m.href}">${m.label}</a></li>`).join('')}<li><a href="#plant">${ui.plantTree}</a></li></ul>
<div class="leave-note"><p>${showMarks ? esc(r.note) : ui.noteWithoutMarks}</p>
<details class="leave-more"><summary>${ui.sources}</summary><ul>${r.sources.map((s) => `<li><a href="${s.href}">${esc(s.text)}</a></li>`).join('')}${r.credits.map(credit).join('')}</ul><p>${ui.edited}</p></details></div></div></footer>`;

  return page({
    path: at, title: r.title, description: r.description, sky: '#5d6f5b', bodyClass: 'page-region', data: ` data-media="${own}"`, header: top('#plant', at), footer,
    first: [['-tall', isTall], ['', '(min-aspect-ratio:1001/1000)']].map(([k, media]) => `<link rel="preload" as="image" type="image/avif" media="${media}" href="${own}flight-first${k}.avif" fetchpriority="high">`).join('\n'), css: ['region'],
    head: `\n<script defer data-need onerror="retry(this)" src="${assets}js/region.js"></script>`,
    body: `${land}\n<main id="main">\n${[start, snap, where, story, people, how, voice, count, eats, wall, plant, more].join('\n\n')}\n</main>`,
  });
};
