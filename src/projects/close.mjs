// Runs by itself after `npm run build`. Only the project pages are open for now: every other finished page is taken out of `out/`,
// and all other addresses show "Coming soon" (soonPage in build.mjs, its words are "soon" in content.mjs).
// In this preview the old home page stays open too.
// To open the whole site again: delete the "postbuild" line in package.json.
import { copyFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '../../out');
const soon = join(out, 'projects/soon/index.html');
const open = new Set(['projects', '_next']);
const home = /^(index\.(html|txt)|__next\..*\.txt)$/; // the files of the home page, at the top of out/
const pages = (dir) => readdirSync(join(out, dir), { withFileTypes: true }).flatMap((f) => {
  const at = dir ? `${dir}/${f.name}` : f.name;
  return f.isDirectory() ? (open.has(at) ? [] : pages(at)) : /\.(html|txt)$/.test(f.name) && !home.test(at) ? [at] : [];
});
const shut = pages('');
for (const p of shut) rmSync(join(out, p));
copyFileSync(soon, join(out, '404.html')); // Netlify shows this one for every address that does not exist
rmSync(dirname(soon), { recursive: true });
console.log(`Coming soon: ${shut.length} files of closed pages taken out. Open: / and /projects/`);
