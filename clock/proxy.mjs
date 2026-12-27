// The preview, with one small change per variant. The test moves the page: it asks for /go?s=<place>&k=<screens>, the page asks /where every half second
import http from 'node:http';
const from = 'https://deploy-preview-5--plant-it1.netlify.app';
// nothing that stands still may touch the edges in one screen's height: then Safari lets the page run on under its bars
const calm = `[data-netlify-deploy-id]{display:none!important}@media (max-aspect-ratio:1/1){.js .snap-title{width:82%}.rail-in{width:max-content!important;margin-inline:auto!important}}`;
const tones = { start: '#859ea4', open: '#4a5c31', people: '#595e5a', eats: '#41472b', plant: '#040c08' };
const grounds = Object.entries(tones).map(([k, c]) => `.stay:has(>.${k}){background:${c}}`).join('') + '.snap{background:#899190!important}.wall{background:#273f36!important}';
const free = calm + grounds + `.top{top:var(--edge)!important;height:calc(var(--top) - var(--edge))!important;padding-top:0!important}main{background:#fff}`;
const at = `const T=${JSON.stringify(tones)};const tone=(y)=>{let c='';for(const e of document.querySelectorAll('main>*,.lands>*,.leave')){if(e.matches('svg,dialog,script,.lands,.rail'))continue;const r=e.getBoundingClientRect();if(r.top<=y&&r.bottom>y){const k=Object.keys(T).find((n)=>e.querySelector(':scope>.'+n));c=k?T[k]:getComputedStyle(e.querySelector(':scope>[data-dark]')||e).backgroundColor}}return c};`;
const V = {
  base: ['', ''],
  free: [free + 'html{background:#859ea4!important}', ''],
  open: [free + 'html{background:#4a5c31!important}', ''],
  tone: [calm + grounds + '.top{-webkit-background-clip:text;background-clip:text}main{background:#fff}html{background:#859ea4!important}', at + `const paint=()=>{document.querySelector('.top').style.backgroundColor=tone(4)};addEventListener('scroll',paint,{passive:true});setInterval(paint,400);paint();`],
};
let to = { n: 0, s: '', k: 0 };
http.createServer(async (q, a) => {
  const u = new URL(q.url, 'http://x'), v = u.searchParams.get('variant');
  if (u.pathname === '/go') { to = { n: to.n + 1, s: u.searchParams.get('s'), k: +u.searchParams.get('k') }; a.end('ok\n'); return; }
  if (u.pathname === '/where') { a.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); a.end(JSON.stringify(to)); return; }
  const r = await fetch(from + u.pathname + (v ? '' : u.search), { headers: q.headers.range ? { range: q.headers.range } : {} }).catch(() => null); if (!r) { a.writeHead(502); a.end(); return; }
  const type = r.headers.get('content-type') || '', head = { 'content-type': type, 'cache-control': type.includes('html') ? 'no-store' : 'max-age=900' }; for (const h of ['content-range', 'accept-ranges']) if (r.headers.get(h)) head[h] = r.headers.get(h);
  let body = Buffer.from(await r.arrayBuffer());
  if (/html/.test(type)) { const [css, js] = V[v] ?? V.base;
    body = Buffer.from(String(body).replace(/<div data-netlify-deploy-id[\s\S]*?<\/div>/, '').replace(/<script[^>]*netlify\/scripts\/cdp[^>]*><\/script>/, '').replace('</head>', `<style>html{scroll-behavior:auto!important}${css}</style></head>`)
      .replace('</body>', `<script>(()=>{${js}})();(()=>{let had=-1;setInterval(async()=>{const t=await fetch('/where').then(r=>r.json()).catch(()=>null);if(!t||t.n===had)return;const first=had<0;had=t.n;if(first||!t.s)return;const e=document.querySelector(t.s),a=scrollY,b=t.s==='body'?0:scrollY+(e.closest('.stay')||e).getBoundingClientRect().top-t.k*innerHeight;let i=0;const step=()=>{i++;scrollTo(0,a+(b-a)*i/20);if(i<20)setTimeout(step,40)};step()},500)})()</script></body>`)); }
  a.writeHead(r.status, head); a.end(body);
}).listen(8081);
