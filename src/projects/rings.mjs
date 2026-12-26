// Writes the pattern behind the countries: the brand's sapling with rings around it, like the rings of a tree.
// Run it by hand after changing a colour here: node src/projects/rings.mjs. The page shows them as pictures, because a drawing
// this large makes scrolling slow: save both as transparent WebP, 1400 and 800 pixels wide, into public/projects/assets/cards.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), assets = join(here, '../../public/projects/assets');
const d = readFileSync(join(assets, 'pattern-sapling.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
const band = 22, gap = 26, rings = 7, edge = rings * (band + gap);
const strokes = Array.from({ length: rings }, (_, i) => rings - i).map((n) => { const out = n * (band + gap); return `<use href="#s" stroke="#fff" stroke-width="${2 * out}"/><use href="#s" stroke="#000" stroke-width="${2 * (out - band)}"/>`; }).join('');
for (const [name, top, foot] of [['morocco', '#ff9d6b', '#f0703f'], ['indonesia', '#4fcfd0', '#2fb277']]) {
  writeFileSync(join(here, `data/rings/rings-${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-edge} ${-edge} ${500 + 2 * edge} ${658 + 2 * edge}" width="${500 + 2 * edge}" height="${658 + 2 * edge}"><defs><path id="s" d="${d}" stroke-linejoin="round"/><linearGradient id="g" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${foot}"/></linearGradient><radialGradient id="f"><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="m"><g>${strokes}</g><use href="#s" fill="#000"/></mask><mask id="n"><rect x="${-edge}" y="${-edge}" width="100%" height="100%" fill="url(#f)"/></mask></defs><g mask="url(#n)"><rect x="${-edge}" y="${-edge}" width="100%" height="100%" fill="url(#g)" mask="url(#m)" opacity=".34"/><use href="#s" fill="url(#g)" opacity=".62"/></g></svg>`);
}
