// Runs by itself after `npm run build`. Only the project pages are open for now: every other finished page is taken out of `out/`,
// and the home page and all other addresses show "Coming soon" (soonPage in build.mjs, its words are "soon" in content.mjs).
// To open the whole site again: delete the "postbuild" line in package.json.
import { copyFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '../../out');
const soon = join(out, 'projects/soon/index.html');
const open = new Set(['projects', 'region-look', 'projects-look', '_next']);
const pages = (dir) => readdirSync(join(out, dir), { withFileTypes: true }).flatMap((f) => {
  const at = dir ? `${dir}/${f.name}` : f.name;
  return f.isDirectory() ? (open.has(at) ? [] : pages(at)) : /\.(html|txt)$/.test(f.name) ? [at] : [];
});
const shut = pages('');
for (const p of shut) rmSync(join(out, p));
copyFileSync(soon, join(out, 'index.html'));
copyFileSync(soon, join(out, '404.html')); // Netlify shows this one for every address that does not exist
rmSync(dirname(soon), { recursive: true });
console.log(`Coming soon: ${shut.length} files of closed pages taken out. Open: /projects/`);
