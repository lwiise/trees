// The preview, with one small change per variant. The test moves the page: it asks for /go?s=<place>&k=<screens>, the page asks /where every half second
import http from 'node:http';
const from = 'https://deploy-preview-5--plant-it1.netlify.app';
const colour = (what) => `const tone=(y)=>{let c='';for(const e of document.querySelectorAll('main>*,.lands>*,.leave')){if(e.matches('svg,dialog,script,.lands,.rail'))continue;const r=e.getBoundingClientRect();if(r.top<=y&&r.bottom>y){const d=e.matches('[data-dark]')?e:e.querySelector(':scope>[data-dark]');c=getComputedStyle(d||e).backgroundColor}}return c};const paint=()=>{${what}};addEventListener('scroll',paint,{passive:true});setInterval(paint,400);paint();`;
const strip = (id, side) => `const ${id}=document.createElement('i');${id}.style.cssText='position:fixed;left:0;right:0;${side}:0;height:8px;z-index:60;-webkit-background-clip:text;background-clip:text';document.body.append(${id});`;
const V = {
  base: ['', ''],
  top: ['.top{pointer-events:auto!important;-webkit-background-clip:text;background-clip:text}', colour(`document.querySelector('.top').style.backgroundColor=tone(40)`)],
  strip: ['', strip('a', 'top') + colour('a.style.backgroundColor=tone(40)')],
  both: ['', strip('a', 'top') + strip('b', 'bottom') + colour('a.style.backgroundColor=tone(40);b.style.backgroundColor=tone(innerHeight-4)')],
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
