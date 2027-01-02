// Slowdough Pizza: a made-up site for the recording on the homepage. It has one
// customer, and forgets everything when it stops.
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const EMAIL = 'sam@mail.example';
const PASSWORD = process.env.SITE_PASSWORD;
const sessions = new Set();
// A pizza from above: crust, sauce or cheese, and what is on it.
const pizza = (base, dots) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#c98a45"/><circle cx="50" cy="50" r="41" fill="${base}"/>${dots.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')}</svg>`;
const usual = [
  { what: 'Margherita, large', more: 'Extra basil', price: '£12.50', art: pizza('#d8432b', [[36, 34, 10, '#fff3d6'], [65, 40, 11, '#fff3d6'], [45, 66, 11, '#fff3d6'], [70, 66, 7, '#fff3d6'], [51, 48, 5, '#3f7d3a'], [30, 54, 5, '#3f7d3a'], [60, 76, 5, '#3f7d3a'], [52, 22, 5, '#3f7d3a']]) },
  { what: 'Pepperoni, medium', more: 'With chilli honey', price: '£11.00', art: pizza('#f2c14e', [[35, 33, 9, '#b3261e'], [63, 30, 9, '#b3261e'], [50, 52, 9, '#b3261e'], [27, 59, 9, '#b3261e'], [74, 54, 9, '#b3261e'], [43, 76, 9, '#b3261e'], [66, 74, 9, '#b3261e']]) },
];
let ordered = false;
const page = (title, body, inside) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='%239c2a1b'/><circle cx='8' cy='8' r='5' fill='%23f2c14e'/><circle cx='6.5' cy='7' r='1.3' fill='%239c2a1b'/><circle cx='9.5' cy='9' r='1.3' fill='%239c2a1b'/></svg>">
<style>
*{box-sizing:border-box}body{margin:0;font:25px/1.45 "Noto Sans","DejaVu Sans",Arial,sans-serif;color:#2b1d19;background:#fff}
header{background:#9c2a1b;color:#fff;padding:22px 60px;display:flex;justify-content:space-between;align-items:center}
header b{font-size:33px}header a{color:#fff;text-decoration:none;margin-left:32px}
main{max-width:1250px;margin:0 auto;padding:38px 60px}h1{font-size:50px;line-height:1.2;margin:0 0 12px}p{margin:0 0 20px}
.b,button{font:inherit;font-weight:600;background:#9c2a1b;color:#fff;border:0;border-radius:6px;padding:12px 26px;text-decoration:none;display:inline-block;cursor:pointer}
label{display:block;font-weight:600;margin:0 0 20px}input{display:block;width:480px;font:inherit;padding:11px 14px;margin-top:6px;border:2px solid #b09a93;border-radius:6px}
input:focus{outline:3px solid #f0b9ad;border-color:#9c2a1b}
li{display:flex;align-items:center;gap:24px;padding:18px 0;border-top:1px solid #eaded9}ul{list-style:none;margin:0;padding:0}
li svg{width:104px;height:104px;flex:none}li div{flex:1}li b{font-size:28px;display:block}.total{font-size:28px;font-weight:600;border-top:1px solid #eaded9;padding-top:20px}
@media (prefers-color-scheme:dark){:root{color-scheme:dark}body{background:#1b1513;color:#f3eae6}header{background:#7a2216}.b,button{background:#ffb09e;color:#3a0f08}
input{background:#28201d;color:#f3eae6;border-color:#7d6861}input:focus{outline-color:#94432f;border-color:#ffb09e}li{border-color:#40332e}.total{border-color:#40332e}}
</style><header><b>Slowdough Pizza</b><nav><a href="/">Menu</a><a href="/">Opening hours</a>${inside ? '<a href="/usual">My usual</a>' : '<a href="/sign-in">Sign in</a>'}</nav></header><main>${body}</main></html>`;
const signIn = (wrong) => page('Sign in | Slowdough Pizza', `<h1>Sign in</h1><p>${wrong ? 'That is not right. Try again.' : 'To see your orders and your usual.'}</p>
<form method="post" action="/sign-in"><label>Email<input name="email" autocomplete="off" autofocus></label><label>Password<input name="password" type="password"></label><button>Sign in</button></form>`);
const list = `<ul>${usual.map((u) => `<li>${u.art}<div><b>${u.what}</b>${u.more}</div>${u.price}</li>`).join('')}</ul>`;
const myUsual = () => page('My usual | Slowdough Pizza', `<h1>Your usual, Sam?</h1><p>You ordered this on the last four Fridays.</p>${list}<p class="total">£23.50</p><a class="b" href="/order">Order again</a>`, true);
const check = () => page('Your order | Slowdough Pizza', `<h1>Your order</h1><p>To 12 Mill Lane, in about 35 minutes. You pay at the door.</p>${list}<p class="total">£23.50</p><form method="post" action="/order"><button>Place order</button></form>`, true);
const thanks = () => page('Thank you | Slowdough Pizza', `<h1>It’s in the oven</h1><p>Your order is at 12 Mill Lane in about 35 minutes. You pay £23.50 at the door.</p>${list}`, true);

https.createServer({ key: readFileSync('/certs/site.key'), cert: readFileSync('/certs/site.crt') }, async (req, res) => {
  const inside = sessions.has(/s=(\w+)/.exec(req.headers.cookie ?? '')?.[1]);
  let body = '';
  for await (const part of req) body += part;
  const html = (h) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(h);
  const to = (location, more = {}) => res.writeHead(303, { location, ...more }).end();
  if (req.method === 'POST' && req.url === '/sign-in') {
    const form = new URLSearchParams(body);
    if (form.get('email') !== EMAIL || form.get('password') !== PASSWORD) return html(signIn(true));
    const id = randomBytes(12).toString('hex');
    sessions.add(id);
    return to('/usual', { 'set-cookie': `s=${id}; HttpOnly; Secure; Path=/` });
  }
  if (['/usual', '/order', '/thanks'].includes(req.url) && !inside) return to('/sign-in');
  if (req.method === 'POST' && req.url === '/order') { ordered = true; return to('/thanks'); }
  if (req.url === '/usual') return html(myUsual());
  if (req.url === '/order') return html(check());
  if (req.url === '/thanks') return ordered ? html(thanks()) : to('/usual');
  if (req.url === '/sign-in') return html(signIn());
  html(page('Slowdough Pizza', '<h1>Dough that takes three days</h1><p>And about 35 minutes to your door. Sign in to order your usual.</p><a class="b" href="/sign-in">Sign in</a>', inside));
}).listen(443);
