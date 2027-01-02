// Records the homepage's video: the user's page, with an agent (agent.mjs) and
// a user (this script's mouse and keyboard) on it. Run ./up.sh first.
//   node record.mjs [light|dark]   writes .work/frames, .work/story.json and .work/start.png
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { connectAgent } from './agent.mjs';

const { chromium } = createRequire(process.env.PATCHRIGHT ?? `${homedir()}/dev/cobrowser/mcp/`)('patchright');
const work = (p) => new URL(`.work/${p}`, import.meta.url).pathname;
const env = Object.fromEntries(readFileSync(work('env'), 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/)));
const URL_ = 'http://localhost:18930', SITE = 'https://nightjar-hotels.example';
// 1440 x 674 shows the browser's screen without bars; its right and bottom edge, outside Chrome, are cut off.
const SCHEME = process.argv[2] === 'dark' ? 'dark' : 'light';
const VIEW = { width: 1440, height: 674 }, SCALE = 1.5;

// Chrome's own scale: a screencast ignores the emulated one.
const browser = await chromium.launch({ channel: 'chrome', args: [`--force-device-scale-factor=${SCALE}`] });
const context = await browser.newContext({ viewport: null, colorScheme: SCHEME });
const page = await context.newPage();
// On New Year's Eve and Day fireworks lie over the browser until the first click: as if seen already.
await context.addInitScript(() => { try { localStorage.setItem('nye', new Date().toDateString()); } catch {} });
const cdp = await context.newCDPSession(page);
{
  const { windowId } = await cdp.send('Browser.getWindowForTarget');
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: VIEW });
  await page.waitForTimeout(500);
  const inner = () => page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  const got = await inner();
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: 2 * VIEW.width - got.width, height: 2 * VIEW.height - got.height } });
  await page.waitForTimeout(500);
  console.log('the page is', await inner());
}
const wait = (ms) => page.waitForTimeout(ms);
await page.goto(URL_);
await page.fill('input[type=password]', env.PAGE_PASSWORD);
await page.keyboard.press('Enter');
const view = page.frameLocator('#browser');
await view.locator('html.noVNC_connected').waitFor({ state: 'attached' });
await wait(SCHEME === 'dark' ? 9000 : 2500); // Chrome restarts to turn dark

// The user's cursor, which a recording does not have by itself.
await page.evaluate(() => {
  const c = document.createElement('div');
  c.id = 'you';
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:30px;height:34px';
  c.innerHTML = '<svg viewBox="0 0 24 28" width="30" height="34"><path d="M3 2v20l5-5 4 9 4-2-4-8h7z" fill="#1d1d1b" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  document.body.append(c);
});
let at = { x: 760, y: 560 };
const put = (x, y) => page.evaluate(([x, y]) => { document.getElementById('you').style.transform = `translate(${x - 4}px,${y - 2}px)`; }, [x, y]);
async function move(x, y) {
  const from = at, n = 26;
  for (let i = 1; i <= n; i++) {
    const t = i / n, e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    at = { x: from.x + (x - from.x) * e, y: from.y + (y - from.y) * e - Math.sin(Math.PI * t) * 14 };
    await Promise.all([page.mouse.move(at.x, at.y), put(at.x, at.y)]);
    await wait(12);
  }
}
async function click(x, y) { await move(x, y); await wait(180); await page.mouse.down(); await wait(70); await page.mouse.up(); }
const middle = async (locator) => { const b = await locator.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
// A point of the browser's own screen (1920 x 1080), on the user's page.
const canvas = await view.locator('canvas').first().boundingBox();
const screen = (x, y) => [canvas.x + (x * canvas.width) / 1920, canvas.y + (y * canvas.height) / 1080];

await click(...screen(1650, 114)); // Chrome's notice about a flag
await wait(4000); // agents wait for a user at work
await put(760, 560); at = { x: 760, y: 560 };

const agent = await connectAgent(`${URL_}/mcp`, env.MCP_TOKEN);
const act = async (name, args) => { const r = await agent(name, args); console.log(name, r.error ? 'ERROR' : 'ok', r.text.slice(0, 90).replaceAll('\n', ' | ')); if (r.error) throw new Error(r.text); return r; };
await agent('browser_open', { url: SITE, why: 'To compare hotels for 12 to 15 March' });
const allowed = agent('wait_for_access', { title: 'Find a hotel in Lisbon', accounts: 'To see your member prices' });
await wait(1800);
const allow = page.getByRole('button', { name: 'Run with my profile' });
const box = await allow.boundingBox();
await page.evaluate(() => { document.getElementById('you').style.display = 'none'; });
await page.screenshot({ path: work('start.png') });
await page.evaluate(() => { document.getElementById('you').style.display = ''; });

rmSync(work('frames'), { recursive: true, force: true });
mkdirSync(work('frames'));
const frames = [], steps = [];
let t0 = 0;
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  const name = `${String(frames.length).padStart(5, '0')}.jpg`;
  writeFileSync(work(`frames/${name}`), Buffer.from(data, 'base64'));
  frames.push({ name, t: metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: VIEW.width * SCALE, maxHeight: VIEW.height * SCALE });
const step = (name) => { const now = Date.now() / 1000; t0 ||= now; steps.push({ name, t: now }); };

step('allow');
await click(...(await middle(allow)));
await allowed;
step('open');
await act('browser_open', { url: `${SITE}/lisbon`, why: 'To see your member prices' });
await wait(1800);
step('ask');
const signedIn = agent('ask_user', { what: 'Sign in, and tick that you’re not a robot' });
await wait(2600);
step('sign-in');
const form = { email: screen(520, 420), password: screen(520, 543), human: screen(339, 631), button: screen(375, 719) };
await click(...form.email);
await wait(250);
await page.keyboard.type('sam@mail.example', { delay: 85 });
await wait(250);
await page.keyboard.press('Tab');
await page.keyboard.type(env.SITE_PASSWORD, { delay: 75 });
await wait(250);
await click(...form.human);
await wait(350);
await click(...form.button);
await wait(1500);
await click(...(await middle(page.getByRole('button', { name: /done/i }).first())));
console.log('ask_user', (await signedIn).text.slice(0, 90));
step('save');
await act('browser_read', { why: 'To compare the hotels' });
await wait(500);
for (const [hotel, why] of [['Pátio da Andorinha', 'Quiet, and close to the river'], ['Casa Sardinha', 'A roof terrace, and rated 9.0'], ['Vila Figueira', 'The best rated, with breakfast']]) {
  await act('browser_click', { target: `[aria-label="Save ${hotel}"]`, why });
  await wait(700);
}
await act('browser_click', { target: 'text="My list (3)"', why: 'To check that all three are there' });
await wait(1500);
step('done');
await act('access_done', { keep_tab: true });
await wait(2200);
step('history');
await click(...(await middle(page.getByText('View what it did').first())));
await wait(1500);
await move(860, 420);
for (let i = 0; i < 60; i++) { await page.mouse.wheel(0, 34); await wait(45); }
await wait(1800);
step('end');
await cdp.send('Page.stopScreencast');
writeFileSync(work('story.json'), JSON.stringify({ scheme: SCHEME, view: VIEW, scale: SCALE, allow: box, t0, steps: steps.map((s) => ({ ...s, t: +(s.t - t0).toFixed(2) })), frames }, null, 1));
await page.screenshot({ path: work('end.png') });
await browser.close();
console.log(frames.length, 'frames', steps.map((s) => `${s.name} ${(s.t - t0).toFixed(1)}`).join(', '));
process.exit(0);
