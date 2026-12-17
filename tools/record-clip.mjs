// Records media/frame-in-use.mp4 and media/frame-in-use.jpg: a short, silent clip of the real demo page (served from this folder on
// localhost, nothing outside) with a drawn cursor, so the three "Start here" steps can be seen once. Not part of the page's build or CI;
// run it by hand after the frame's look changes:   node tools/record-clip.mjs      (needs Playwright and ffmpeg on this machine)
// A cursor dot and a ring on each click are added in the recording only, and the header, the hero's text, the Start here card and the sections below the demo are hidden in it
// so the picture holds the instrument alone; the page itself is untouched.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = req('playwright')); }
catch { ({ chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR || '/opt/node22/lib/node_modules', 'x.js'))('playwright')); }

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webmanifest: 'application/json' };
const srv = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e || !f.startsWith(root)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const port = srv.address().port;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'phi-clip-'));
const W = 720, H = 880;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, recordVideo: { dir: tmp, size: { width: W, height: H } } });
await ctx.addInitScript(() => {
  try { localStorage.setItem('phiChecker.startHidden', 'true'); } catch (e) { /* none */ }
  addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = 'header.site,main>section:not(.hero),footer,.hero>div:first-child,#start{display:none!important}#clip-cur{position:fixed;z-index:99999;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(224,179,90,.9);border:2px solid #11100e;pointer-events:none;transition:transform .12s}'
      + '#clip-cur.down{transform:scale(.7)}.clip-ring{position:fixed;z-index:99998;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid #2c6694;pointer-events:none;animation:clipring .6s ease-out forwards}'
      + '@keyframes clipring{to{transform:scale(3.2);opacity:0}}';
    document.head.append(st);
    const c = document.createElement('div'); c.id = 'clip-cur'; c.style.display = 'none'; document.body.append(c);
    addEventListener('mousemove', (e) => { c.style.display = 'block'; c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', (e) => { c.classList.add('down'); const r = document.createElement('div'); r.className = 'clip-ring'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.append(r); setTimeout(() => r.remove(), 700); }, true);
    addEventListener('mouseup', () => c.classList.remove('down'), true);
  });
});
const page = await ctx.newPage();
await page.goto(`http://localhost:${port}/index.html`);
await page.waitForTimeout(600);

// bring the demo to the top of the view
const top = (await page.locator('#demo').boundingBox()).y + (await page.evaluate(() => scrollY));
await page.evaluate((y) => scrollTo(0, y), Math.max(0, top - 8));
await page.waitForTimeout(300);
// the frame's geometry follows from the stage: it starts at x .13, y .13, width .74 of the stage, golden (the demo's defaults)
const st = await page.locator('#stage').boundingBox();
const PHI = (1 + Math.sqrt(5)) / 2;
const fx = st.x + 0.13 * st.width, fy = st.y + 0.13 * st.height, fw = 0.74 * st.width, fh = fw / PHI;
const mouse = page.mouse;
let cx = st.x + 40, cy = st.y + 40;
async function go(x, y, ms = 800) {
  const n = Math.max(8, Math.round(ms / 25)), sx = cx, sy = cy;
  for (let i = 1; i <= n; i++) { const t = i / n, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; await mouse.move(sx + (x - sx) * e, sy + (y - sy) * e); await page.waitForTimeout(ms / n); }
  cx = x; cy = y;
}
async function drag(x0, y0, x1, y1, ms = 900) { await go(x0, y0, 600); await page.waitForTimeout(150); await mouse.down(); await go(x1, y1, ms); await mouse.up(); await page.waitForTimeout(350); }
async function click(x, y, ms = 700) { await go(x, y, ms); await page.waitForTimeout(120); await mouse.down(); await page.waitForTimeout(80); await mouse.up(); await page.waitForTimeout(450); }
const center = async (sel) => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

await page.waitForTimeout(1500);
// 1. place the frame: move it, then pull its bottom-right corner
const dx = -30, dy = 34;
await drag(fx + fw * 0.5, fy + fh * 0.62, fx + fw * 0.5 + dx, fy + fh * 0.62 + dy, 1100);
await page.waitForTimeout(500);
await drag(fx + fw + dx - 2, fy + fh + dy - 2, fx + fw + dx + 24, fy + fh + dy + 6, 700);
await page.waitForTimeout(800);
// 2. slide the 1 along the top edge: the marks re-label
const left = fx + dx, width = fw + 26;
await drag(left + width * 0.618, fy + dy, left + width * 0.382, fy + dy, 1000);
await page.waitForTimeout(1600);
// 3. measure: Click to measure, two clicks on the drawing, then Measure
await click(...(await center('#b-measure')), 900);
await page.waitForTimeout(500);
await click(st.x + 0.2 * st.width, st.y + 0.9 * st.height, 900);
await click(st.x + 0.8 * st.width, st.y + 0.9 * st.height, 900);
await click(...(await center('#m-run')), 800);
// the result list is under the panel's notes: scroll it into view, hold, and scroll back
await page.evaluate(() => { const r = document.querySelector('#m-out').getBoundingClientRect(); scrollBy({ top: r.bottom - innerHeight + 24, behavior: 'smooth' }); });
await page.waitForTimeout(4200);
await page.evaluate((y) => scrollTo({ top: y, behavior: 'smooth' }), Math.max(0, top - 8));
await page.waitForTimeout(1000);
// the end: Reset puts the frame back
await click(...(await center('#b-reset')), 900);
await page.waitForTimeout(1500);

await ctx.close(); await browser.close(); srv.close();

const webm = fs.readdirSync(tmp).filter((f) => f.endsWith('.webm')).map((f) => path.join(tmp, f))[0];
const out = path.join(root, 'media');
fs.mkdirSync(out, { recursive: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1', '-i', webm, '-vf', 'fps=25,scale=720:-2', '-c:v', 'libx264', '-crf', '30', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', path.join(out, 'frame-in-use.mp4')]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', process.env.POSTER_AT || '12', '-i', path.join(out, 'frame-in-use.mp4'), '-frames:v', '1', '-q:v', '4', path.join(out, 'frame-in-use.jpg')]);
console.log('wrote media/frame-in-use.mp4 and .jpg,', (fs.statSync(path.join(out, 'frame-in-use.mp4')).size / 1024).toFixed(0), 'KB');
fs.rmSync(tmp, { recursive: true, force: true });
