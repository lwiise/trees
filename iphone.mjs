// The page with the clear glass in the real Safari of a simulated iPhone: pictures at 14 places, what the glass says there, and two films.
import { execFile, spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs';
const SITE = 'https://deploy-preview-7--plant-it1.netlify.app/projects-look/glass/?ntl-drawer-state=hidden', OUT = 'out', SAFARI = 'com.apple.mobilesafari', BEGAN = Date.now();
mkdirSync(OUT, { recursive: true }); let phone, driver, session; const ignore = () => {}, sleep = (s) => new Promise((d) => setTimeout(d, s * 1000)), say = (t) => console.log(`[${Math.round((Date.now() - BEGAN) / 1000)} s] ${t}`);
const run = (s, ...c) => new Promise((ok, no) => execFile(c[0], c.slice(1), { timeout: s * 1000, killSignal: 'SIGKILL', maxBuffer: 5e7 }, (e, o) => (e ? no(e) : ok(o)))), simctl = (s, ...w) => run(s, 'xcrun', 'simctl', ...w);
async function ask(method, path, body, s = 130) { const r = await fetch(`http://127.0.0.1:4444${path}`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(s * 1000) }), { value } = await r.json(); if (!r.ok) throw new Error(`${value?.error}: ${value?.message}`); return value; }
const inPage = (code, ...args) => ask('POST', `/session/${session}/execute/sync`, { script: `return (${code}).apply(null, arguments)`, args });
async function freshSafari() { driver?.kill(); driver = session = null; await simctl(300, 'launch', '--terminate-running-process', phone, SAFARI).catch(ignore); await sleep(15); }
const { devices } = JSON.parse(await simctl(180, 'list', 'devices', 'available', '-j')), systems = Object.keys(devices).filter((n) => /\.iOS-\d/.test(n)).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
const phones = systems.flatMap((system) => devices[system].filter((d) => /^iPhone \d+$/.test(d.name)).map((d) => ({ ...d, system }))), chosen = phones.find((d) => d.system === phones[0].system && d.name === 'iPhone 17') || phones[0]; phone = chosen.udid; say(`${chosen.name}, iOS ${chosen.system.match(/\d+/g).join('.')}`);
const boot = () => simctl(480, 'bootstatus', phone, '-b'); await boot().catch(async () => { for (const w of ['shutdown', 'erase']) await simctl(60, w, phone).catch(ignore); await boot(); }); say('phone started');
for (const c of [['spawn', phone, 'defaults', 'write', SAFARI, 'com.apple.TipKit.HideAllTips', '-bool', 'YES'], ['status_bar', phone, 'override', '--time', '9:41', '--batteryState', 'charged', '--batteryLevel', '100'], ['spawn', phone, 'launchctl', 'disable', 'user/foreground/com.apple.apsd'], ['spawn', phone, 'launchctl', 'bootout', 'user/foreground/com.apple.apsd']]) await simctl(60, ...c).catch(ignore);
await run(30, 'sudo', 'safaridriver', '--enable').catch(ignore); await freshSafari();
for (const end = Date.now() + 15 * 60e3; Date.now() < end && !session; ) {
  try {
    driver ??= spawn('safaridriver', ['--port', '4444'], { stdio: 'ignore' }).on('error', ignore);
    for (let i = 0; i < 90 && !(await ask('GET', '/status', undefined, 5).then(() => true, () => false)); i++) await sleep(2);
    session = (await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': phone } } }, 150)).sessionId;
    await ask('POST', `/session/${session}/timeouts`, { script: 60000, pageLoad: 120000 });
  } catch (e) { say('not ready yet: ' + e.message); if (!/timed out while connecting/.test(e.message)) await freshSafari(); await sleep(15); }
}
if (!session) { say('Safari could not be controlled'); process.exit(1); } say('Safari is ready');
await ask('POST', `/session/${session}/url`, { url: SITE }).catch((e) => say(e.message)); await sleep(12);
const at = await inPage(() => ({ top: 0, name: L[0].y + H * .5, closing: L[0].y + H * .78, cards: L[0].y + H * 1.55, second: L[0].y + H * 2.4, morocco: L[1].y + H * .1, half: L[1].y + H * .5, more: L[1].y + H * 1.5, dots: P.y - P.h * .2, one: P.y + P.h * .1, two: P.y + P.pin * P.h * .5, three: P.y + P.pin * P.h * .95, end: 1e6, back: L[1].y + H * 1.3 }));
say('window ' + JSON.stringify(await inPage(() => [innerWidth, innerHeight, document.documentElement.scrollHeight, devicePixelRatio])));
let i = 0; for (const [n, y] of Object.entries(at)) {
  await inPage((a) => { scrollTo({ top: a, behavior: 'instant' }); }, y); await sleep(/one|two|three/.test(n) ? 4 : 2.5);
  const file = `${OUT}/iphone-${String(i++).padStart(2, '0')}-${n}.jpg`; await simctl(120, 'io', phone, 'screenshot', '--type=jpeg', '--mask=ignored', file).catch((e) => say('no picture ' + e.message));
  say(n.padEnd(8) + ' ' + await inPage(() => { const f = (q) => { const e = document.querySelector(q), c = getComputedStyle(e); return (e.classList.contains('night') ? 'night' : 'day') + ' ' + (c.webkitBackdropFilter || c.backdropFilter) + ' ' + c.color; }; return f('header') + ' || ' + (getComputedStyle(document.querySelector('.where')).visibility === 'visible' ? f('.where') : 'bar hidden') + (full ? ' full' : ''); }));
}
say('missing ' + await inPage(() => [...document.images].filter((e) => e.complete && !e.naturalWidth).length) + ', sideways ' + await inPage(() => document.documentElement.scrollWidth - innerWidth) + ', plant ' + await inPage(() => !!gTex[1]) + ', dots ' + await inPage(() => dTex.map((t) => t && t.w).join()));
// two films: from the opening to the cards, and from the last cards to the end
for (const [name, a, b, s] of [['start', 0, at.cards, 9], ['morocco', at.morocco - 500, at.more, 9], ['last', at.dots - 300, at.three, 14]]) {
  await inPage((y) => { scrollTo({ top: y, behavior: 'instant' }); }, a); await sleep(3); const file = `${OUT}/iphone-${name}.mp4`, cam = spawn('xcrun', ['simctl', 'io', phone, 'recordVideo', '--codec=h264', '--force', file], { stdio: ['ignore', 'ignore', 'pipe'] }).on('error', ignore);
  const closed = new Promise((d) => cam.on('close', () => d('closed'))), started = new Promise((d) => cam.stderr.on('data', (t) => /Recording started/.test(t) && d('started')));
  if ((await Promise.race([started, closed, sleep(30)])) === 'started') {
    await inPage((a, b, s) => { const t = performance.now(), all = (window.steps = []); let was = t; const go = (now) => { all.push(Math.round(now - was)); was = now; const p = Math.min(1, (now - t) / (s * 1000)); scrollTo({ top: a + (b - a) * p, behavior: 'instant' }); if (p < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }, a, b, s).catch(ignore); await sleep(s + 1.5);
    say(name + ' film, pictures drawn: ' + await inPage(() => { const a = steps.slice(1).sort((x, y) => x - y); return a.length + ', middle ' + a[a.length >> 1] + ' ms, longest ' + a.slice(-4).join(' '); }));
  }
  cam.kill('SIGINT'); await Promise.race([closed, sleep(60)]); cam.kill('SIGKILL');
}
await ask('DELETE', `/session/${session}`).catch(ignore); driver?.kill(); say('done'); process.exit(0);
