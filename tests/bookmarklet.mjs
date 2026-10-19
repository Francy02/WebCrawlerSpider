// Runs the real bookmarklet (javascript: URL) in Chrome on a dark, Wikipedia-like page, takes screenshots
// while the chaos ramps up, and checks the page is byte-for-byte identical after the spider is recalled.
//   npm run build && npm test      (set WIKI=1 to also try en.wikipedia.org/wiki/Spider)
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(root, 'tests', 'out');
mkdirSync(shots, { recursive: true });
const bookmarklet = readFileSync(join(root, 'bookmarklet', 'bookmarklet.txt'), 'utf8');
const chrome = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);

const words = 'spiders are arachnids with eight legs and silk glands; the orb web is built from radial threads and a sticky spiral; jumping spiders hunt by sight'.split(' ');
const para = (i) => `<p>${Array.from({ length: 70 }, (_, k) => {
  const w = words[(i * 7 + k) % words.length];
  return k % 9 === 4 ? `<a href="#r${i}-${k}">${w}</a>` : k % 23 === 7 ? `<b>${w}</b>` : k % 31 === 3 ? `<code>ISBN 978-0-${1000 + i * 31 + k}-${k}</code>` : w;
}).join(' ')}</p>`;
const page = (bg, fg) => `<!doctype html><html lang="en"><head><title>Spider</title><style>
body{margin:0;background:${bg};color:${fg};font:16px/1.7 system-ui;} main{max-width:760px;margin:0 auto;padding:30px}a{color:#7aa7ff}</style></head>
<body><main><h1>Spider</h1>${Array.from({ length: 40 }, (_, i) => para(i)).join('\n')}</main></body></html>`;

const server = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(req.url.includes('light') ? page('#fff', '#222') : page('#101418', '#d8dde3')); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, pipe: true, args: ['--no-sandbox'], defaultViewport: { width: 1280, height: 800 } });
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); if (!ok) failed++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// strictHtml: byte-for-byte equality (own pages). Third-party sites mutate their own DOM while scrolling
// (Wikipedia adds a body class, for instance), so there we check that none of OUR leftovers remain.
async function run(label, url, { seconds = 14, shotAt = [3, 8, 13], strictHtml = true, userJump = false } = {}) {
  const tab = await browser.newPage();
  const errors = [];
  tab.on('pageerror', (e) => errors.push(String(e)));
  tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await tab.goto(url, { waitUntil: 'load' });
  const before = await tab.evaluate(() => document.documentElement.outerHTML);

  await tab.evaluate((b) => { location.href = b; }, bookmarklet); // exactly what clicking the bookmark does
  await tab.waitForFunction(() => !!document.getElementById('spider-bm-host'), { timeout: 8000 });
  check(`${label}: bookmarklet started from javascript: URL`, true);

  let peak = 0, stretch = 0, t0 = Date.now();
  for (const s of shotAt) {
    while ((Date.now() - t0) / 1000 < s) {
      peak = Math.max(peak, await tab.evaluate(() => [...document.querySelectorAll('[style*="transform"]')].length));
      stretch = Math.max(stretch, await tab.evaluate(() => window.__spiderBookmarklet.stats().stretch));
      await wait(250);
    }
    await tab.screenshot({ path: join(shots, `bm-${label}-${s}s.png`) });
  }
  while ((Date.now() - t0) / 1000 < seconds) { await wait(250); }
  check(`${label}: elements were transformed while running`, peak >= 2, `peak=${peak}`);
  check(`${label}: no leg ever fully stretched (dragged)`, stretch < 0.99, `max stretch=${stretch.toFixed(2)}`);
  const v = await tab.evaluate(() => ({ y: Math.round(window.__spiderBookmarklet.stats().y), top: Math.round(scrollY), h: innerHeight }));
  check(`${label}: camera keeps the spider in view`, v.y > v.top - 40 && v.y < v.top + v.h + 40, JSON.stringify(v));
  if (userJump) {
    // the user scrolls far away: the spider must come to them, and the camera must not drag them back
    const jumped = await tab.evaluate(() => { scrollTo(0, scrollY + 3500); return scrollY; });
    await wait(4500);
    const r = await tab.evaluate(() => ({ y: Math.round(window.__spiderBookmarklet.stats().y), top: Math.round(scrollY), h: innerHeight }));
    await tab.screenshot({ path: join(shots, `bm-${label}-after-jump.png`) });
    check(`${label}: spider followed the user after a jump`, r.y > r.top - 20 && r.y < r.top + r.h + 20, JSON.stringify(r));
    check(`${label}: camera did not drag the user back`, r.top > jumped - 300, `jumped to ${jumped}, now ${r.top}`);
  }
  check(`${label}: no page errors`, errors.length === 0, errors.slice(0, 3).join(' | '));

  // recall: running it again toggles it off and must restore every element
  await tab.evaluate((b) => { location.href = b; }, bookmarklet);
  await wait(600);
  const gone = await tab.evaluate(() => !document.getElementById('spider-bm-host'));
  const after = await tab.evaluate(() => document.documentElement.outerHTML);
  check(`${label}: second click recalls the spider`, gone);
  if (strictHtml) check(`${label}: page HTML identical after recall`, after === before, after === before ? '' : `len ${before.length} -> ${after.length}`);
  const leftovers = await tab.evaluate(() => document.querySelectorAll('[data-sbm]').length + [...document.querySelectorAll('[style]')].filter((e) => /2147483000/.test(e.getAttribute('style'))).length);
  check(`${label}: no spider leftovers in the page`, leftovers === 0, `found ${leftovers}`);
  await tab.close();
}

try {
  await run('dark', base + '/', { userJump: true });
  await run('light', base + '/light', { seconds: 16, shotAt: [8, 15] });
  if (process.env.WIKI) await run('wiki', 'https://en.wikipedia.org/wiki/Spider', { seconds: 16, shotAt: [4, 10, 15], strictHtml: false });
} catch (e) {
  console.error('ERROR', e);
  failed++;
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
