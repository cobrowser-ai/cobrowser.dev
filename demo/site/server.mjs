// Nightjar Hotels: a made-up site for the recording on the homepage. It has one
// member, and forgets everything when it stops.
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const { SITE_PASSWORD, CERTS = '/certs', PORT = 443 } = process.env;
const EMAIL = 'sam@mail.example';
const sessions = new Set();

const windows = (x, y, cols, rows, dx, dy, glass) => Array.from({ length: cols * rows }, (_, i) => `<rect x="${x + (i % cols) * dx}" y="${y + Math.floor(i / cols) * dy}" width="17" height="26" rx="2" fill="${glass}" stroke="#fff" stroke-width="3"/>`).join('');
const house = (x, w, top, wall, roof) => `<path d="M${x - 6} ${top}L${x + 10} ${top - 20}H${x + w - 10}L${x + w + 6} ${top}Z" fill="${roof}"/><rect x="${x}" y="${top}" width="${w}" height="${200 - top}" fill="${wall}"/>`;
const tree = (x, y, r, c = '#3f7a4d') => `<rect x="${x - 3}" y="${y}" width="6" height="${200 - y}" fill="#6b4a34"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const sun = (x, y, c) => `<circle cx="${x}" cy="${y}" r="20" fill="${c}"/>`;
const ground = (c) => `<rect x="-70" y="182" width="620" height="18" fill="${c}"/>`;
const scene = (sky, parts) => `<svg viewBox="-70 0 620 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect x="-70" width="620" height="200" fill="${sky}"/>${parts.join('')}</svg>`;
const hotels = [
  { id: 'patio', name: 'Pátio da Andorinha', where: 'Alfama', about: 'Quiet courtyard by the river', score: '9.2', was: 138, now: 118,
    art: scene('#bfe0ea', [sun(410, 42, '#fff2c4'), house(40, 110, 92, '#f6d9c4', '#b5533a'), windows(58, 110, 3, 1, 29, 0, '#5b8aa0'), house(150, 180, 66, '#fdf6ea', '#b5533a'), windows(172, 84, 5, 1, 30, 0, '#5b8aa0'), '<path d="M216 200v-42a24 24 0 0 1 48 0v42z" fill="#2f6f73"/>', house(330, 110, 100, '#f2c67b', '#b5533a'), windows(348, 116, 3, 1, 29, 0, '#5b8aa0'), ground('#d8c7ad'), tree(128, 150, 22), tree(346, 156, 18)]) },
  { id: 'tram', name: 'The Yellow Tram', where: 'Graça', about: 'On a busy tram line', score: '8.1', was: 112, now: 96,
    art: scene('#f7d9b5', [house(20, 130, 70, '#d98d74', '#8f4030'), windows(40, 88, 3, 2, 36, 42, '#4d6d80'), house(150, 150, 50, '#f4efe4', '#8f4030'), windows(172, 68, 4, 2, 32, 42, '#4d6d80'), house(300, 160, 78, '#9fc2b4', '#8f4030'), windows(320, 94, 4, 1, 36, 0, '#4d6d80'), ground('#a99a8a'), '<path d="M-70 118H550" stroke="#4a4540" stroke-width="2"/><path d="M232 138l14-20" stroke="#4a4540" stroke-width="3"/><rect x="164" y="138" width="152" height="44" rx="8" fill="#f2b705"/><rect x="164" y="164" width="152" height="6" fill="#fff"/>', ...[176, 210, 244, 278].map((x) => `<rect x="${x}" y="145" width="26" height="16" rx="2" fill="#35505e"/>`), '<circle cx="196" cy="184" r="7" fill="#35302c"/><circle cx="284" cy="184" r="7" fill="#35302c"/>']) },
  { id: 'sardinha', name: 'Casa Sardinha', where: 'Chiado', about: 'Roof terrace, castle view', score: '9.0', was: 149, now: 126,
    art: scene('#f3c6b0', [sun(76, 60, '#fff0c9'), '<path d="M300 92l60-34 190 30v112H300z" fill="#8a9d6b"/><path d="M350 62V38h10v8h10v-8h10v8h10v-8h10v8h10v-8h10v30z" fill="#c9a878"/>', '<rect x="110" y="72" width="200" height="128" fill="#3f8f95"/><rect x="102" y="66" width="216" height="8" fill="#fff"/>', windows(132, 90, 5, 2, 34, 44, '#173f47'), '<path d="M142 40l32-16 32 16z" fill="#e4572e"/><path d="M174 40v26M236 40v26" stroke="#5a4438" stroke-width="3"/><path d="M204 40l32-16 32 16z" fill="#f2b84b"/>', ground('#cdb79c')]) },
  { id: 'nightcap', name: 'Hotel Nightcap', where: 'Bairro Alto', about: 'Above a bar that closes at 3:00', score: '7.6', was: 99, now: 89,
    art: scene('#2c2f55', ['<circle cx="404" cy="44" r="18" fill="#f6eecb"/><circle cx="412" cy="38" r="16" fill="#2c2f55"/>', house(60, 130, 76, '#5b4a7a', '#3a2d52'), windows(80, 94, 3, 1, 36, 0, '#f2c95c'), house(190, 140, 54, '#7a4a68', '#3a2d52'), windows(208, 72, 4, 1, 30, 0, '#f2c95c'), windows(208, 110, 4, 1, 30, 0, '#3b3150'), '<rect x="200" y="146" width="120" height="14" rx="3" fill="#ff5d8f"/><rect x="246" y="164" width="28" height="36" fill="#f2c95c"/>', house(330, 90, 90, '#46527f', '#3a2d52'), windows(346, 108, 2, 1, 36, 0, '#f2c95c'), ground('#1e2040')]) },
  { id: 'figueira', name: 'Vila Figueira', where: 'Príncipe Real', about: 'Breakfast in the garden', score: '9.4', was: 158, now: 134,
    art: scene('#cfe6d2', [sun(70, 44, '#fff6cf'), house(150, 190, 72, '#f0a7a0', '#9c4636'), windows(174, 90, 5, 1, 32, 0, '#4f7f8a'), windows(174, 132, 2, 1, 32, 0, '#4f7f8a'), windows(270, 132, 2, 1, 32, 0, '#4f7f8a'), '<path d="M234 200v-48a12 12 0 0 1 24 0v48z" fill="#fff"/>', ground('#7fae6e'), tree(66, 118, 44, '#4b8a55'), tree(112, 146, 26, '#6aa564'), tree(410, 112, 50, '#3f7a4d'), tree(360, 150, 24, '#6aa564')]) },
  { id: 'nine', name: 'Riverside Nine', where: 'Belém', about: '25 minutes from the centre', score: '8.4', was: 125, now: 109,
    art: scene('#b9d9ee', [house(150, 250, 84, '#f7f7f2', '#6f8797'), windows(172, 100, 7, 1, 32, 0, '#3f6f8f'), windows(172, 138, 7, 1, 32, 0, '#3f6f8f'), '<rect x="-70" y="172" width="620" height="28" fill="#4a90b8"/><path d="M-80 184q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#dff1fa" stroke-width="3"/><path d="M50 176h72l-12 14H62z" fill="#8c3f2c"/><path d="M84 172V96l42 70z" fill="#fff"/><path d="M80 172v-60l-28 54z" fill="#f2b84b"/>']) },
];
const saved = [];
const heart = (full) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.3A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9.5 1.7c0 3.7-2.5 7.2-9.5 12.2z" fill="${full ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2"/></svg>`;
const page = (title, body, inside) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='%230f4c50'/><circle cx='8' cy='8' r='5' fill='%23f2b84b'/><circle cx='10.5' cy='6.5' r='4.2' fill='%230f4c50'/></svg>">
<style>
*{box-sizing:border-box}:root{--ink:#14282a;--page:#fff;--top:#0f4c50;--go:#0f4c50;--on:#fff;--line:#d3dfdf;--soft:#4f6567;--deal:#a33a16;--field:#fff}
body{margin:0;font:25px/1.45 "Noto Sans","DejaVu Sans",Arial,sans-serif;color:var(--ink);background:var(--page)}
header{background:var(--top);color:#fff;padding:22px 60px;display:flex;justify-content:space-between;align-items:center}
header b{font-size:33px}header a{color:#fff;text-decoration:none;margin-left:32px}
main{max-width:1250px;margin:0 auto;padding:38px 60px}main.wide{max-width:1800px;padding-top:22px}
h1{font-size:50px;line-height:1.2;margin:0 0 12px}.wide h1{font-size:42px;margin:0 0 4px}p{margin:0 0 20px}
button{font:inherit;font-weight:600;background:var(--go);color:var(--on);border:0;border-radius:6px;padding:12px 26px;cursor:pointer}
label{display:block;font-weight:600;margin:0 0 20px}input{display:block;width:480px;height:60px;font:inherit;padding:0 14px;margin-top:6px;border:2px solid #869c9d;border-radius:6px;background:var(--field);color:inherit}
input:focus{outline:3px solid #7fc3c0;border-color:var(--go)}
.human{display:flex;align-items:center;gap:18px;width:480px;height:76px;padding:0 20px;border:2px solid var(--line);border-radius:6px;font-weight:400}
.human input{width:34px;height:34px;margin:0;accent-color:#1d8a5b}
.hotels{display:grid;grid-template-columns:repeat(3,1fr);gap:22px 30px}
article{border:2px solid var(--line);border-radius:12px;overflow:hidden}article>svg{display:block;width:100%;height:168px}
.about{padding:10px 20px 14px;display:grid;grid-template-columns:1fr auto;gap:0 14px;align-items:center}
h2{font-size:28px;line-height:1.3;margin:0}.about p{margin:0;grid-column:1/-1;color:var(--soft);font-size:22px}
.score{font-weight:600;text-align:right}.price{font-size:30px;font-weight:600}s{font-size:22px;font-weight:400;color:var(--soft);margin-right:10px}small{font-size:20px;font-weight:400;color:var(--soft)}
.save{display:flex;align-items:center;gap:10px;padding:7px 18px;background:none;color:var(--go);box-shadow:inset 0 0 0 2px var(--go)}.save svg{width:26px;height:26px}
.save.on{background:#c2274b;color:#fff;box-shadow:none}
.list article{display:flex;align-items:center;margin-bottom:22px}.list article>svg{width:330px;height:170px;flex:none}.list .about{flex:1;padding:0 30px}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--ink:#e5efef;--page:#10191a;--top:#0d3b3f;--go:#86d3cf;--on:#06282a;--line:#2b3d3f;--soft:#a3b8b9;--field:#182425}article>svg{filter:brightness(.88)}}
</style><header><b>Nightjar Hotels</b><nav><a href="/">Cities</a><a href="/">Help</a>${inside ? `<a href="/saved">My list (${saved.length})</a>` : '<a href="/sign-in">Sign in</a>'}</nav></header>${body}</html>`;
const signIn = (wrong) => page('Sign in | Nightjar Hotels', `<main><h1>Sign in</h1><p>${wrong ? 'That is not right. Try again.' : 'To see member prices and your list.'}</p>
<form method="post" action="/sign-in"><label>Email<input name="email" autocomplete="off" autofocus></label><label>Password<input name="password" type="password"></label><label class="human"><input name="human" type="checkbox">I’m not a robot</label><button>Sign in</button></form></main>`);
const words = (h) => `<div class="about"><h2>${h.name}</h2><span class="score">${h.score}</span><p>${h.where}. ${h.about}</p><span class="price"><s>€${h.was}</s>€${h.now} <small>a night</small></span>`;
const lisbon = () => page('Lisbon | Nightjar Hotels', `<main class="wide"><h1>Hotels in Lisbon</h1><p>12 to 15 March, 2 guests. These are your member prices.</p><div class="hotels">${hotels.map((h) => `<article>${h.art}${words(h)}${saved.includes(h) ? `<button class="save on">${heart(true)}Saved</button>` : `<form method="post" action="/save/${h.id}"><button class="save" aria-label="Save ${h.name}">${heart(false)}Save</button></form>`}</div></article>`).join('')}</div></main>`, true);
const list = () => page('My list | Nightjar Hotels', `<main class="list"><h1>My list</h1><p>${saved.length} hotels in Lisbon, 12 to 15 March. Nothing is booked.</p>${saved.map((h) => `<article>${h.art}${words(h)}<button>See rooms</button></div></article>`).join('')}</main>`, true);

https.createServer({ key: readFileSync(`${CERTS}/site.key`), cert: readFileSync(`${CERTS}/site.crt`) }, async (req, res) => {
  const inside = sessions.has(/s=(\w+)/.exec(req.headers.cookie ?? '')?.[1]);
  let body = '';
  for await (const part of req) body += part;
  const html = (h) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(h);
  const to = (location, more = {}) => res.writeHead(303, { location, ...more }).end();
  if (req.method === 'POST' && req.url === '/sign-in') {
    const form = new URLSearchParams(body);
    if (form.get('email') !== EMAIL || form.get('password') !== SITE_PASSWORD || !form.get('human')) return html(signIn(true));
    const id = randomBytes(12).toString('hex');
    sessions.add(id);
    return to('/lisbon', { 'set-cookie': `s=${id}; HttpOnly; Secure; Path=/` });
  }
  const save = /^\/save\/(\w+)$/.exec(req.url);
  if ((save || ['/lisbon', '/saved'].includes(req.url)) && !inside) return to('/sign-in');
  if (req.method === 'POST' && save) {
    const hotel = hotels.find((h) => h.id === save[1]);
    if (hotel && !saved.includes(hotel)) saved.push(hotel);
    return to('/lisbon');
  }
  if (req.url === '/lisbon') return html(lisbon());
  if (req.url === '/saved') return html(list());
  if (req.url === '/sign-in') return html(signIn());
  html(page('Nightjar Hotels', '<main><h1>Small hotels, good nights</h1><p>Sign in to see member prices.</p></main>', inside));
}).listen(PORT);
