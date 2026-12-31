// Brookfield Library: a made-up site for the recording on the homepage. It has
// one member, and forgets everything when it stops.
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const NUMBER = '2048 7731';
const PASSWORD = process.env.LIBRARY_PASSWORD;
const sessions = new Set();
const loans = [
  { id: 1, title: 'The Cartographer’s Garden', by: 'Ines Halloway', due: 'Friday 8 January', late: true, c: '#b4532a' },
  { id: 2, title: 'Bread for Slow Mornings', by: 'Tomas Verne', due: 'Friday 8 January', late: true, c: '#3f6b4f' },
  { id: 3, title: 'A Short History of Tides', by: 'Maud Ellery', due: 'Monday 25 January', late: false, c: '#33557f' },
];
const page = (title, body, inside) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='%23234a3a'/><path d='M4 3h3v10H4zM9 3h3v10H9z' fill='white'/></svg>">
<style>
*{box-sizing:border-box}body{margin:0;font:25px/1.45 "Noto Sans","DejaVu Sans",Arial,sans-serif;color:#1c2b24;background:#fff}
header{background:#234a3a;color:#fff;padding:22px 60px;display:flex;justify-content:space-between;align-items:center}
header b{font-size:33px}header a{color:#fff;text-decoration:none;margin-left:32px}
main{max-width:1250px;margin:0 auto;padding:38px 60px}h1{font-size:50px;line-height:1.2;margin:0 0 12px}p{margin:0 0 20px}
.b,button{font:inherit;font-weight:600;background:#234a3a;color:#fff;border:0;border-radius:6px;padding:12px 26px;text-decoration:none;display:inline-block;cursor:pointer}
label{display:block;font-weight:600;margin:0 0 20px}input{display:block;width:480px;font:inherit;padding:11px 14px;margin-top:6px;border:2px solid #8fa39a;border-radius:6px}
input:focus{outline:3px solid #9fcbb5;border-color:#234a3a}
li{display:flex;align-items:center;gap:24px;padding:18px 0;border-top:1px solid #d5dfda}ul{list-style:none;margin:0;padding:0}
li i{width:62px;height:88px;border-radius:3px;flex:none}li div{flex:1}li b{font-size:28px;display:block}.late{color:#a5301c;font-weight:600}.ok{color:#1d6b45;font-weight:600}
@media (prefers-color-scheme:dark){:root{color-scheme:dark}body{background:#141b18;color:#e6eeea}header{background:#1d3f31}.b,button{background:#8fd0b0;color:#10231b}
input{background:#1d2622;color:#e6eeea;border-color:#5d7268}input:focus{outline-color:#3d7a5e;border-color:#8fd0b0}li{border-color:#2e3b35}.late{color:#ff9a86}.ok{color:#8fd0b0}}
</style><header><b>Brookfield Library</b><nav><a href="/">Catalogue</a><a href="/">Opening hours</a>${inside ? '<a href="/loans">My loans</a>' : '<a href="/sign-in">Sign in</a>'}</nav></header><main>${body}</main></html>`;
const signIn = (wrong) => page('Sign in | Brookfield Library', `<h1>Sign in</h1><p>${wrong ? 'That is not right. Try again.' : 'Use the number on your library card.'}</p>
<form method="post" action="/sign-in"><label>Card number<input name="number" autocomplete="off" autofocus></label><label>Password<input name="password" type="password"></label><button>Sign in</button></form>`);
const list = () => page('My loans | Brookfield Library', `<h1>My loans</h1><p>${loans.some((l) => l.late) ? 'Two books are due back this week.' : 'Nothing is due back this week.'}</p><ul>${loans.map((l) => `<li><i style="background:${l.c}"></i><div><b>${l.title}</b>${l.by}<br><span class="${l.late ? 'late' : l.renewed ? 'ok' : ''}">${l.renewed ? 'Renewed. ' : ''}Due ${l.due}</span></div>${l.late ? `<form method="post" action="/renew/${l.id}"><button aria-label="Renew ${l.title}">Renew</button></form>` : ''}</li>`).join('')}</ul>`, true);

https.createServer({ key: readFileSync('/certs/site.key'), cert: readFileSync('/certs/site.crt') }, async (req, res) => {
  const inside = sessions.has(/s=(\w+)/.exec(req.headers.cookie ?? '')?.[1]);
  let body = '';
  for await (const part of req) body += part;
  const html = (h) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(h);
  const to = (location, more = {}) => res.writeHead(303, { location, ...more }).end();
  if (req.method === 'POST' && req.url === '/sign-in') {
    const form = new URLSearchParams(body);
    if (form.get('number')?.replace(/\s/g, '') !== NUMBER.replace(/\s/g, '') || form.get('password') !== PASSWORD) return html(signIn(true));
    const id = randomBytes(12).toString('hex');
    sessions.add(id);
    return to('/loans', { 'set-cookie': `s=${id}; HttpOnly; Secure; Path=/` });
  }
  const renew = /^\/renew\/(\d)$/.exec(req.url);
  if (req.method === 'POST' && renew && inside) {
    Object.assign(loans.find((l) => l.id === Number(renew[1])), { late: false, renewed: true, due: 'Friday 29 January' });
    return to('/loans');
  }
  if (req.url === '/loans') return inside ? html(list()) : to('/sign-in');
  if (req.url === '/sign-in') return html(signIn());
  html(page('Brookfield Library', '<h1>Borrow, renew and reserve</h1><p>Sign in with your library card to see what you have at home.</p><a class="b" href="/sign-in">Sign in</a>', inside));
}).listen(443);
