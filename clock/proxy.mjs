// The preview, with one small change per variant, so that the real pages can be compared on the simulated iPhone
import http from 'node:http';
const from = 'https://deploy-preview-5--plant-it1.netlify.app', V = {
  base: '',
  tall: '.js .stay>.stage{min-height:calc(100lvh + 64px)!important}',
  loose: '.js .stay>.stage{position:relative!important}',
  zero: '.js .stay>.stage{top:0!important}',
  dusk: '.dusk{display:none!important}',
  open: '.js .stay>.stage{overflow:visible!important}',
  bare: '.top{display:none!important}',
  flat: '.js .stay>.stage{background-color:transparent!important}',
  film: 'video{display:none!important}',
};
http.createServer(async (q, a) => {
  const u = new URL(q.url, 'http://x'), v = u.searchParams.get('variant'), r = await fetch(from + u.pathname + (v ? '' : u.search), { headers: { range: q.headers.range ?? '' } }).catch(() => null); if (!r) { a.writeHead(502); a.end(); return; }
  const type = r.headers.get('content-type') || '', head = { 'content-type': type, 'cache-control': 'no-store' }; for (const h of ['content-range', 'accept-ranges']) if (r.headers.get(h)) head[h] = r.headers.get(h);
  let body = Buffer.from(await r.arrayBuffer());
  if (/html/.test(type)) body = Buffer.from(String(body).replace('</head>', `<style>${V[v] ?? ''}</style></head>`).replace('</body>', `<script>(() => { const go = (s, k) => { const e = document.querySelector(s); if (e) scrollTo({ top: scrollY + (e.closest('.stay') || e).getBoundingClientRect().top - k * innerHeight, behavior: 'instant' }); }; let n = 0; const steps = [['.eats', .75], ['.plant', .35], ['.plant', 0], ['.where', -1.1]]; const next = () => { const s = steps[n++]; if (!s) return; go(...s); setTimeout(next, 5000); }; setTimeout(next, 9000); })()</script></body>`));
  a.writeHead(r.status, head); a.end(body);
}).listen(8081);
