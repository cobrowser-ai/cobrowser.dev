// Opens the homepage in Chrome, desktop and phone, and tries the demo and Copy.
//   node check.mjs <directory for the pictures> [address]
import { createRequire } from 'node:module'; import { homedir } from 'node:os';
import http from 'node:http'; import { createReadStream, readFileSync, statSync } from 'node:fs'; import { extname, join } from 'node:path';
const { chromium } = createRequire(process.env.PATCHRIGHT ?? `${homedir()}/dev/cobrowser/mcp/`)('patchright');
const [out, address] = process.argv.slice(2), root = new URL('../docs/', import.meta.url).pathname;
const DEMO = JSON.parse(readFileSync(join(root, 'demo.js'), 'utf8').replace(/^window.DEMO = |;\s*$/g, ''));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const f = join(root, q.url === '/' ? 'index.html' : new URL(q.url, 'http://x').pathname); let size;
  try { size = statSync(f).size; } catch { return r.writeHead(404).end(); }
  const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? ''), a = m ? +m[1] : 0, b = m?.[2] ? +m[2] : size - 1;
  r.writeHead(m ? 206 : 200, { 'content-type': types[extname(f)] ?? 'text/plain', 'accept-ranges': 'bytes', 'content-length': b - a + 1, ...(m && { 'content-range': `bytes ${a}-${b}/${size}` }) });
  createReadStream(f, { start: a, end: b }).pipe(r);
}).listen(18931, '127.0.0.1');
const U = address ?? 'http://localhost:18931/';
const b = await chromium.launch({ channel: 'chrome' });
let bad = 0; const ok = (what, yes) => { console.log(yes ? 'ok  ' : 'FAIL', what); if (!yes) bad++; };
async function visit(name, options) {
  const c = await b.newContext({ ...options, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(), errors = [], hosts = new Set();
  p.on('pageerror', (e) => errors.push(e.message)); p.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`)); p.on('request', (r) => hosts.add(new URL(r.url()).host));
  await p.goto(U); await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/${name}-top.png` });
  await p.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
  ok(`${name}: no sideways scroll`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  ok(`${name}: the demo's buttons fit`, await p.evaluate(() => { const r = document.getElementById('demo').getBoundingClientRect(); return [...document.querySelectorAll('.acts button')].every((b) => b.getBoundingClientRect().right <= r.right); }));
  return { p, c, done: async () => { ok(`${name}: no errors ${errors.join(' ')}`, !errors.length); ok(`${name}: only its own host (${[...hosts]})`, hosts.size === 1); await c.close(); } };
}
await Promise.all([(async () => {
  const { p, done } = await visit('desktop', { viewport: { width: 1440, height: 900 } });
  const time = () => p.evaluate(() => document.getElementById('video').currentTime), says = () => p.textContent('#caption');
  ok('still until allowed', (await time()) === 0);
  await p.click('#no'); ok('deny: ' + (await says()), /Denied/.test(await says()) && (await time()) === 0);
  await p.click('#spot'); await p.waitForTimeout(2500); const t = await time();
  ok(`allow in the picture plays (${t.toFixed(1)} s): ${await says()}`, t > 1);
  await p.click('#yes'); const s = await time(); await p.waitForTimeout(600); ok('stop stops: ' + (await says()), (await time()) === s && /Stopped/.test(await says()));
  await p.click('#yes'); await p.waitForTimeout(500); ok('allow goes on from there', (await time()) > s);
  await p.evaluate(() => { document.getElementById('video').currentTime = 11; }); await p.waitForTimeout(600); ok('sign-in: ' + (await says()), /password/.test(await says()));
  await p.screenshot({ path: `${out}/desktop-runs.png` });
  await p.evaluate(() => { const v = document.getElementById('video'); v.currentTime = v.duration - 0.6; }); await p.waitForTimeout(1500);
  ok('end: ' + (await p.textContent('#yes')), /again/.test(await p.textContent('#yes')));
  await p.click('#copy'); ok('copy', (await p.evaluate(() => navigator.clipboard.readText())) === (await p.textContent('#commands')));
  await done();
})(), (async () => {
  const { p, done } = await visit('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.tap('#spot'); await p.waitForTimeout(1500); ok('phone: plays', await p.evaluate(() => document.getElementById('video').currentTime > 0.5));
  await p.evaluate(() => { document.getElementById('video').currentTime = 11; }); await p.waitForTimeout(1300); await p.screenshot({ path: `${out}/phone-runs.png` });
  await done();
})(), (async () => {
  const { p, done } = await visit('nojs', { viewport: { width: 1000, height: 800 }, javaScriptEnabled: false });
  ok('without JavaScript the video has controls and the bar is away', (await p.locator('video[controls]').count()) === 1 && !(await p.locator('#bar').isVisible()));
  await done();
})(), (async () => {
  const { p, c, done } = await visit('dark', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor), DARK = 'rgb(16, 20, 31)', LIGHT = 'rgb(255, 255, 255)';
  ok('dark device: dark', (await page()) === DARK);
  const film = () => p.evaluate(() => { const v = document.getElementById('video'); return `${v.dataset.scheme} ${v.currentSrc.split('/').pop()} ${v.paused ? 'still' : 'plays'}`; });
  ok('the demo is dark: ' + (await film()), (await film()) === 'dark demo-dark.mp4 still');
  await p.click('#spot'); await p.waitForTimeout(1500); await p.evaluate((at) => { document.getElementById('video').currentTime = at; }, DEMO.dark.steps['sign-in'] + 0.5); await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/dark-runs.png` });
  await p.check('[value=light]'); await p.waitForTimeout(1200); ok('light chosen: light', (await page()) === LIGHT);
  ok('the demo goes on in light, same step: ' + (await film()) + ', ' + (await p.textContent('#caption')), (await film()) === 'light demo-light.mp4 plays' && /sign in yourself/.test(await p.textContent('#caption')));
  await p.reload(); ok('kept after a reload', (await page()) === LIGHT && (await p.isChecked('[value=light]')));
  await p.check('[value=system]'); ok('back to system: dark', (await page()) === DARK);
  await p.emulateMedia({ colorScheme: 'light' }); ok('the device switches: light', (await page()) === LIGHT);
  await p.check('[value=dark]'); ok('dark chosen on a light device: dark', (await page()) === DARK && (await p.getAttribute('meta[name=theme-color]', 'content')) === '#1f50c8');
  await done();
})(), (async () => {
  const { p, done } = await visit('dark-phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  await p.tap('#yes'); await p.waitForTimeout(800); await p.screenshot({ path: `${out}/dark-phone-runs.png` });
  await done();
})()]);
{ const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(U); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/card.png` }); }
await b.close(); server.close(); process.exit(bad ? 1 : 0);
