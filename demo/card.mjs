// Makes docs/card.png, the picture that shows where the homepage is shared, out of card.html.
import { createRequire } from 'node:module'; import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(process.env.PATCHRIGHT ?? `${homedir()}/dev/cobrowser/mcp/`)('patchright');
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await p.goto(`file://${here('card.html')}`);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: here('../docs/card.png') });
await b.close();
