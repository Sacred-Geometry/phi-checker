#!/usr/bin/env node
// Checks the Phi Checker repo. No dependencies; runs on every push and pull request.
//   1. No outside calls: no outside <link>, <script>, <img>, <iframe>, <form>, CSS url() or @import, no network API
//      (fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon) except where listed in LOCAL_FETCH_OK.
//      Outside links are allowed only as <a href="https://…" target="_blank" rel="noopener">.
//   2. The page: every id used by the script exists, ids are unique, in-page anchors land, local files exist.
//   3. Both color schemes define every custom property the stylesheet uses, and text on gold (buttons, pressed chips)
//      meets WCAG AA, 4.5:1, in both schemes, on the page and in the overlay.
//   4. House style: American spelling, and no "proved"/"proof" claims.
//   5. Phi math: js/phi-core.js runs without a page and every power, exact text, label and mark it gives is checked
//      against BigInt Lucas and Fibonacci numbers, to 1e-12 (recomputed, not proved). No other script may copy the math.
//   6. The magnifier's zoom list, and where an extension can't draw (js/reach.js).
//   7. The extension (extension/): permissions activeTab and scripting only, no host permissions, a strict CSP, no remote code,
//      no outside address in its scripts, every file it names present, and the shared core files the same as js/, byte for byte.
//   9. Offline use: sw.js lists every file the page loads, clears only its own phi-checker- caches on activation (run against
//      a simulated Cache Storage that holds another page's cache), the web app manifest and install data are sound, and the
//      pages of the extension name only files that exist (I50).
//   8. The desktop app (desktop/): the same core files as js/, byte for byte; a strict CSP with IPC as its only connection;
//      no updater, no remote pages, no plugin beyond the global shortcut; only the Rust crates listed in DESKTOP_CRATES.
//
//   node tools/validate.mjs            check and print a summary
//   node tools/validate.mjs --quiet    check only

import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, relative } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const problems = [];
const bad = (m) => problems.push(m);

// Files that may call fetch() for files of this same site: the service worker (which also refuses other origins, checked in 9) and the install buttons.
const LOCAL_FETCH_OK = new Set(['sw.js', 'js/install.js']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'target', 'gen', 'dist']);
const TEXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.webmanifest', '.rs', '.toml', '.yml']);

async function walk(dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if ((await stat(p)).isDirectory()) out.push(...await walk(p));
    else out.push(p);
  }
  return out;
}
const rel = (p) => relative(root, p).split('\\').join('/');
const files = await walk(root);
const text = {};
for (const f of files) if (TEXT.has(extname(f))) text[rel(f)] = await readFile(f, 'utf8');

const isOutside = (u) => /^(?:https?:)?\/\//i.test(u.trim());

// ---------- 1. no outside calls ----------
for (const [f, src] of Object.entries(text)) {
  if (f.startsWith('docs/') || f.startsWith('tools/')) continue;
  if (f.endsWith('.html')) {
    for (const m of src.matchAll(/<(link|script|img|iframe|source|video|audio|embed|object|form|base)\b[^>]*>/gi)) {
      const tag = m[0], name = m[1].toLowerCase();
      const attr = name === 'link' || name === 'base' ? 'href' : name === 'form' ? 'action' : 'src';
      const a = tag.match(new RegExp('\\b' + attr + '\\s*=\\s*["\']([^"\']*)["\']', 'i'));
      if (a && isOutside(a[1]) && !(name === 'link' && /rel\s*=\s*["']canonical["']/i.test(tag))) bad(`${f}: <${name}> loads an outside address (${a[1]}).`);
      if (name === 'link' && /rel\s*=\s*["']?(?:preconnect|dns-prefetch|prefetch)/i.test(tag)) bad(`${f}: <link> ${tag.match(/rel\s*=\s*["']?(\w+)/i)[1]} would contact another host.`);
    }
    for (const m of src.matchAll(/<a\b[^>]*>/gi)) {
      const h = m[0].match(/\bhref\s*=\s*["']([^"']*)["']/i);
      if (h && isOutside(h[1]) && !(/target\s*=\s*["']_blank["']/i.test(m[0]) && /rel\s*=\s*["'][^"']*noopener/i.test(m[0]))) bad(`${f}: outside link ${h[1]} needs target="_blank" rel="noopener".`);
    }
  }
  if (f.endsWith('.css') || f.endsWith('.html')) {
    for (const m of src.matchAll(/url\(\s*["']?([^"')]+)/gi)) if (isOutside(m[1])) bad(`${f}: CSS url() points outside (${m[1]}).`);
    if (/@import\b/.test(src)) bad(`${f}: @import is not allowed.`);
  }
  if (f.endsWith('.js') || f.endsWith('.mjs') || f.endsWith('.html')) {
    const code = src.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, '$1');
    for (const m of code.matchAll(/\b(XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b/g)) bad(`${f}: uses ${m[1]}.`);
    if (/\b(?:window\.|self\.|globalThis\.)?fetch\b/.test(code) && !LOCAL_FETCH_OK.has(f)) bad(`${f}: uses fetch; list the file in LOCAL_FETCH_OK in tools/validate.mjs if it only reads this site's own files.`);
    for (const m of code.matchAll(/\bimport\s*\(\s*([^"'`\s)][^)]*|[`][^)]*)\)/g)) bad(`${f}: dynamic import(${m[1]}) cannot be checked; use a literal local path.`);
    for (const m of code.matchAll(/\b(?:import\s*\(|from\s+|import\s+)["'](https?:)?\/\/[^"']+/g)) bad(`${f}: imports from outside (${m[0]}).`);
  }
}

// ---------- 2. the page ----------
const page = text['index.html'];
if (!page) bad('index.html is missing.');
else {
  const ids = [...page.matchAll(/\sid\s*=\s*"([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) { if (seen.has(id)) bad(`index.html: id "${id}" appears twice.`); seen.add(id); }
  for (const m of page.matchAll(/\bhref\s*=\s*"#([^"]*)"/g)) if (m[1] && !seen.has(m[1])) bad(`index.html: link to #${m[1]} has no target.`);
  for (const m of page.matchAll(/\b(?:aria-controls|aria-labelledby|for)\s*=\s*"([^"]+)"/g)) for (const id of m[1].split(/\s+/)) if (!seen.has(id)) bad(`index.html: ${m[0]} names a missing id.`);
  for (const m of page.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:href|src)\s*=\s*"([^"#]+)"/g)) {
    if (isOutside(m[1])) continue;
    try { await stat(join(root, m[1])); } catch { bad(`index.html: ${m[1]} does not exist.`); }
  }
  if (!/<html lang="en"/.test(page)) bad('index.html: <html lang="en"> is missing.');
  if (!/name="viewport"/.test(page)) bad('index.html: viewport meta is missing.');
  if (!/By Giacomo Aureo\. Made with AI\./.test(page)) bad('index.html: the footer byline "By Giacomo Aureo. Made with AI." is missing.');
  if (!/21st letter of the Greek alphabet/.test(page)) bad('index.html: the Φ and φ box must open by saying phi is the 21st letter of the Greek alphabet.');
  // S11: the tolerance note. The screen check link must be on the page and in the Size and screen box; the zoom wording must name browser zoom.
  const SCREEN = 'https://sacred-geometry.github.io/YinYangGenerator/';
  if (!page.includes(SCREEN)) bad('index.html: the Yin Yang Generator screen check link is missing.');
  if (!(text['js/overlay.js'] || '').includes(SCREEN)) bad('js/overlay.js: the Size and screen box must link the Yin Yang Generator screen check.');
  if (!/[Bb]rowser zoom/.test(text['js/demo.js'] || '') || !/[Bb]rowser zoom/.test(text['js/overlay.js'] || '')) bad('js/demo.js, js/overlay.js: the zoom note must name browser zoom.');
  for (const [f, src] of Object.entries(text)) {
    if (!f.startsWith('js/')) continue;
    for (const m of src.matchAll(/getElementById\(\s*["']([^"']+)["']|querySelector(?:All)?\(\s*["']#([\w-]+)["']/g)) if (!seen.has(m[1] || m[2])) bad(`${f}: ${m[0]} has no element in index.html.`);
    const made = new Set([...src.matchAll(/\bid:\s*"([^"]+)"/g)].map((m) => m[1]));
    for (const m of src.matchAll(/\$\("([^"]+)"\)/g)) if (!seen.has(m[1]) && !made.has(m[1])) bad(`${f}: $("${m[1]}") has no element in index.html.`);
  }
}

// ---------- 3. both color schemes ----------
for (const f of Object.keys(text).filter((n) => n.startsWith('css/'))) {
  const css = text[f];
  const used = new Set([...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]));
  const block = (re) => { const m = css.match(re); return new Set(m ? [...m[1].matchAll(/(--[\w-]+)\s*:/g)].map((x) => x[1]) : []); };
  const light = block(/^:root\{([\s\S]*?)\}/m);
  const dark = block(/prefers-color-scheme:dark\)\{:root:not\(\[data-theme=light\]\)\{([\s\S]*?)\}\}/);
  const themed = block(/:root\[data-theme=dark\]\{([\s\S]*?)\}/);
  const colors = [...dark];
  if (!dark.size) bad(`${f}: no dark-mode block found.`);
  for (const v of colors) if (!light.has(v)) bad(`${f}: ${v} is set in dark mode but not in the default.`);
  for (const v of dark) if (!themed.has(v)) bad(`${f}: ${v} is in the automatic dark block but not in :root[data-theme=dark].`);
  for (const v of used) if (!light.has(v)) bad(`${f}: var(${v}) is used but never defined.`);
}
// text on gold must reach WCAG AA (4.5:1): the page's buttons and chips, and the overlay's pressed chips (outside audit, Dec 2026)
{
  const lum = (h) => { const c = h.replace('#', ''); const x = c.length === 3 ? [...c].map((d) => d + d) : [c.slice(0, 2), c.slice(2, 4), c.slice(4, 6)];
    const [r, g, b] = x.map((v) => { const s = parseInt(v, 16) / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((m, n) => n - m); return (p + 0.05) / (q + 0.05); };
  const vars = (body) => Object.fromEntries([...(body || '').matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\b/g)].map((m) => [m[1], m[2]]));
  const check = (where, set, bg, fg) => { const a = set[bg], b = set[fg];
    if (!a || !b) bad(`${where}: ${bg} or ${fg} is not a plain hex color, so its contrast can't be checked.`);
    else if (ratio(a, b) < 4.5) bad(`${where}: ${fg} on ${bg} is ${ratio(a, b).toFixed(2)}:1, below WCAG AA (4.5:1).`); };
  const css = text['css/phi-checker.css'] || '';
  const blocks = { light: /^:root\{([\s\S]*?)\}/m, dark: /:root\[data-theme=dark\]\{([\s\S]*?)\}/ };
  for (const [k, re] of Object.entries(blocks)) check(`css/phi-checker.css (${k})`, vars((css.match(re) || [])[1]), '--gold', '--ongold');
  const ov = text['js/overlay.js'] || '';
  for (const k of ['LIGHT', 'DARK']) check(`js/overlay.js (${k})`, vars((ov.match(new RegExp(`const ${k} = "([^"]*)"`)) || [])[1]), '--pc-gold', '--pc-ongold');
  if (!/\.chip\[aria-pressed=true\]\{[^}]*color:var\(--pc-ongold\)/.test(ov)) bad('js/overlay.js: a pressed chip must use --pc-ongold for its text.');
}

// ---------- 4. house style ----------
const SPELL = /\b(centre|centred|colour\w*|grey|labelled|labelling|metre|favourite|behaviour|neighbour\w*|analyse\w*|organis\w+|realis\w+|programme|catalogue|dialogue|ageing|judgement|licence|practise|recognis\w+|minimis\w+|maximis\w+)\b/i;
const CLAIM = /\b(proved|proven|proof of)\b/i;
for (const [f, src] of Object.entries(text)) {
  if (!/\.(html|css|js|mjs)$/.test(f) || f === 'tools/validate.mjs') continue;
  const sm = src.match(SPELL); if (sm) bad(`${f}: American spelling, please ("${sm[0]}").`);
  const cm = src.match(CLAIM); if (cm) bad(`${f}: say "recomputed" or "checked to 1e-12", not "${cm[0]}".`);
}

// ---------- 5. phi math ----------
// js/phi-core.js is the one source of the phi math. It runs here in a bare context (no DOM) and every value it gives is
// recomputed against BigInt Lucas and Fibonacci numbers worked out independently below: checked to 1e-12, not proved.
{
  const core = text['js/phi-core.js'] || '';
  const ov = text['js/overlay.js'] || '';
  let checked = 0, labels = 0;
  const ctx = vm.createContext({});
  try { vm.runInContext(core, ctx, { filename: 'js/phi-core.js' }); } catch (e) { bad(`js/phi-core.js does not run without a page: ${e.message}`); }
  const P = ctx.PhiCore;
  if (!P) bad('js/phi-core.js must set globalThis.PhiCore.');
  else {
    const exact = (n) => { const k = Math.abs(n); let f0 = 0n, f1 = 1n, l0 = 2n, l1 = 1n; for (let i = 0; i < k; i++) { [f0, f1] = [f1, f0 + f1]; [l0, l1] = [l1, l0 + l1]; } if (n < 0) { if (k % 2 === 0) f0 = -f0; else l0 = -l0; } return { F: f0, L: l0 }; };
    const PHI = (1 + Math.sqrt(5)) / 2, close = (a, b, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
    // exact text back to integers: "(L ± F√5) / 2", with a typographic minus
    const parse = (t) => { if (t === '1') return { L: 2n, F: 0n }; const m = t.match(/^\((−?\d+) ([+−]) (\d*)√5\) \/ 2$/); if (!m) return null; const L = BigInt(m[1].replace('−', '-')), F = BigInt(m[3] || '1'); return { L, F: m[2] === '−' ? -F : F }; };
    for (let n = -40; n <= 40; n++) {
      const want = exact(n), got = P.lucasFib(n), v = P.value(n), ref = PHI ** n;
      if (got.L !== want.L || got.F !== want.F) bad(`js/phi-core.js: L and F for n = ${n} are (${got.L}, ${got.F}), want (${want.L}, ${want.F}).`);
      if (want.L * want.L - 5n * want.F * want.F !== (n % 2 ? -4n : 4n)) bad(`L² − 5F² ≠ 4(−1)ⁿ at n = ${n}.`);
      const back = parse(P.exactText(n));
      if (!back || back.L !== want.L || back.F !== want.F) bad(`js/phi-core.js: exactText(${n}) = "${P.exactText(n)}" does not read back as (${want.L} + ${want.F}√5) / 2.`);
      if (n >= 0 && !close(v, (Number(want.L) + Number(want.F) * Math.sqrt(5)) / 2)) bad(`js/phi-core.js: value(${n}) = ${v} differs from its exact form.`);
      if (!close(v, ref)) bad(`js/phi-core.js: value(${n}) = ${v} differs from Φ^${n} = ${ref} by more than 1e-12.`);
      if (!close(v * P.value(-n), 1)) bad(`js/phi-core.js: Φ^${n} · Φ^${-n} ≠ 1.`);
      if (n > -40 && n < 40 && !close(P.value(n + 1), P.value(n) + P.value(n - 1), 1e-11)) bad(`js/phi-core.js: Φ^${n + 1} ≠ Φ^${n} + Φ^${n - 1}.`);
      const nr = P.nearest(ref);
      if (!nr || nr.n !== n || Math.abs(nr.gap) > 1e-12) bad(`js/phi-core.js: nearest(Φ^${n}) should be Φ^${n} with no gap.`);
      if (P.nearest(PHI ** (n + 0.49)).n !== n || P.nearest(PHI ** (n - 0.49)).n !== n) bad(`js/phi-core.js: nearest picks the wrong power near Φ^${n}.`);
      checked++;
    }
    if (!close(P.phi, PHI - 1) || !close(P.phi * P.PHI, 1) || !close(P.PHI, PHI)) bad('js/phi-core.js: φ must equal Φ − 1 and 1/Φ.');
    for (const r of [0, -1, NaN, Infinity]) if (P.nearest(r) !== null) bad(`js/phi-core.js: nearest(${r}) should be null.`);
    if (!close(P.nearest(2).gap, 2 / PHI - 1)) bad('js/phi-core.js: nearest(2) should be Φ with a gap of 2/Φ − 1.');
    // every label the instrument shows: the overlay's marks (1 at Φ^UNIT_MIN … Φ^UNIT_MAX) and the page's ladder (φ⁴ … Φ⁴)
    const um = ov.match(/UNIT_MIN = (-?\d+), UNIT_MAX = (-?\d+)/);
    if (!um) bad('js/overlay.js: UNIT_MIN and UNIT_MAX not found.');
    const lo = Math.min(um ? +um[1] : -6, -4), hi = Math.max(um ? +um[2] : 6, 4), seen = new Map();
    const want = (n) => n === 0 ? '1' : n === 1 ? 'Φ' : n === -1 ? 'φ' : (n > 0 ? 'Φ' : 'φ') + String(Math.abs(n)).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
    for (let n = lo; n <= hi; n++) {
      const lab = P.label(n), p = P.power(n);
      if (lab !== want(n) || p.label !== lab) bad(`js/phi-core.js: label(${n}) is "${lab}", want "${want(n)}".`);
      if (seen.has(lab)) bad(`js/phi-core.js: label "${lab}" is used for both n = ${seen.get(lab)} and n = ${n}.`);
      seen.set(lab, n);
      if (!close(p.value, PHI ** n) || p.text !== P.exactText(n)) bad(`js/phi-core.js: power(${n}) disagrees with value or exactText.`);
      labels++;
    }
    // the marks on an edge: mark n sits at u·Φⁿ, so each mark over the 1 mark is its label's value
    for (const u of [37.5, 100, 233.3]) for (let unit = um ? +um[1] : -6; unit <= (um ? +um[2] : 6); unit++) {
      const uu = u * P.value(unit), ms = P.marks(uu, 1e15, lo, hi, 0);
      if (ms.length !== hi - lo + 1) { bad(`js/phi-core.js: marks() dropped a mark on a long edge.`); break; }
      for (const m of ms) if (!close(m.d / uu, PHI ** m.n) || m.label !== P.label(m.n)) bad(`js/phi-core.js: mark ${m.label} sits at ${m.d / uu} units, want Φ^${m.n}.`);
    }
    const short = P.marks(100, 200, lo, hi, 6);
    if (short.some((m) => m.d > 200.5 || m.d < 6)) bad('js/phi-core.js: marks() keeps a mark off the edge.');
    if (!quiet) console.log(`phi math: ${checked} powers of Φ recomputed from exact Lucas and Fibonacci numbers, ${labels} labels and their marks checked to 1e-12`);
    // the golden angle: 360°/Φ² = 180(3 − √5)°, and its partner 360°/Φ = 180(√5 − 1)°; the two make a full turn in the ratio Φ
    const GA = typeof P.goldenAngle === 'function' ? P.goldenAngle() : null;
    if (!GA) bad('js/phi-core.js: goldenAngle() is missing.');
    else {
      if (!close(GA.deg, 180 * (3 - Math.sqrt(5))) || !close(GA.deg, 360 / PHI ** 2)) bad(`js/phi-core.js: the golden angle is ${GA.deg}°, want 180(3 − √5)° = 360°/Φ².`);
      if (!close(GA.partner.deg, 180 * (Math.sqrt(5) - 1)) || !close(GA.deg + GA.partner.deg, 360) || !close(GA.partner.deg / GA.deg, PHI)) bad('js/phi-core.js: the golden angle\'s partner must be 180(√5 − 1)°, with the two making 360° in the ratio Φ.');
      if (!close(GA.rad, GA.deg * Math.PI / 180) || !close(GA.partner.rad, GA.partner.deg * Math.PI / 180)) bad('js/phi-core.js: the golden angle in radians disagrees with its degrees.');
      if (GA.text !== '180(3 − √5)°' || GA.partner.text !== '180(√5 − 1)°') bad('js/phi-core.js: the golden angle\'s exact text should be 180(3 − √5)° and 180(√5 − 1)°.');
      // the decimals written out once, apart from the code: 137.50776405003785° and 222.49223594996215°
      if (!close(GA.deg, 137.50776405003785) || !close(GA.partner.deg, 222.49223594996215)) bad('js/phi-core.js: the golden angle should read 137.5077640500…° and its partner 222.4922359499…°.');
      // an angle against the golden angle (read one way round) and its partner (the other way round): gaps in degrees and percent
      const ag = typeof P.againstGolden === 'function' ? P.againstGolden : null;
      if (!ag) bad('js/phi-core.js: againstGolden() is missing.');
      else {
        const z = ag(GA.deg), q = ag(90), e = 90 - 137.50776405003785;
        if (!z || !close(z.golden.gap, 0) || !close(z.partner.gap, 0) || !close(z.golden.gapPercent, 0) || !close(z.partner.turn, GA.partner.deg)) bad('js/phi-core.js: againstGolden(137.5077…°) should be no gap from the golden angle and no gap from its partner the other way round.');
        if (!q || !close(q.golden.gap, e) || !close(q.golden.gapPercent, e / 137.50776405003785 * 100) || !close(q.partner.turn, 270) || !close(q.partner.gap, 270 - 222.49223594996215) || !close(q.partner.gapPercent, (270 / 222.49223594996215 - 1) * 100)) bad('js/phi-core.js: againstGolden(90°) gives the wrong gaps.');
        if (ag(-1) !== null || ag(181) !== null || ag(NaN) !== null) bad('js/phi-core.js: againstGolden() should refuse an angle outside 0° to 180°.');
      }
      // the turn between two arms: clockwise on a screen (y downward), the angle between them the smaller way round
      const tb = typeof P.turnBetween === 'function' ? P.turnBetween : null;
      if (!tb) bad('js/phi-core.js: turnBetween() is missing.');
      else {
        const a = tb([1, 0], [0, 1]), b = tb([1, 0], [0, -1]), c = tb([2, 0], [3 * Math.cos(GA.rad), 3 * Math.sin(GA.rad)]);
        if (!a || !close(a.cw, 90) || !close(a.ccw, 270) || !close(a.theta, 90)) bad('js/phi-core.js: turnBetween() should read right then down as 90° clockwise.');
        if (!b || !close(b.cw, 270) || !close(b.theta, 90)) bad('js/phi-core.js: turnBetween() should read right then up as 270° clockwise and 90° between the arms.');
        if (!c || !close(c.cw, GA.deg) || !close(c.theta, GA.deg) || !close(c.ccw, GA.partner.deg)) bad('js/phi-core.js: turnBetween() should read a golden turn clockwise as 137.5077…° and 222.4922…° the other way.');
        if (tb([0, 0], [1, 0]) !== null) bad('js/phi-core.js: turnBetween() should refuse an arm with no length.');
      }
    }
    // js/measure.js: snapping and the results of a chain laid out exactly golden
    const mctx = vm.createContext({ PhiCore: P });
    try { vm.runInContext(text['js/measure.js'] || '', mctx, { filename: 'js/measure.js' }); } catch (e) { bad(`js/measure.js does not run without a page: ${e.message}`); }
    const M = mctx.PhiMeasure;
    if (!M) bad('js/measure.js must set globalThis.PhiMeasure.');
    else if (GA) {
      const t = { points: [[10, 10, 'corner']], segs: [[0, 50, 200, 50, 'edge']], circles: [[100, 100, 30]] };
      const a = M.snap([15, 14], t), b = M.snap([80, 55], t), c = M.snap([80, 55], t, { off: true }), d = M.snap([100, 135], t);
      if (a.kind !== 'corner' || a.x !== 10 || a.y !== 10) bad('js/measure.js: snap() misses a corner within reach.');
      if (b.kind !== 'edge' || b.x !== 80 || b.y !== 50) bad('js/measure.js: snap() does not land on the nearest point of an edge.');
      if (c.kind !== 'free' || c.x !== 80 || c.y !== 55) bad('js/measure.js: snap() with off (Shift) must keep the free click.');
      if (d.kind !== 'edge' || !close(d.x, 100) || !close(d.y, 130)) bad('js/measure.js: snap() does not land on a circle.');
      // A → B → C: AB = 100 px, BC = 100·Φ px, the corner at B the golden angle; with the 1 at 100 px
      const th = Math.PI - GA.rad, pts = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100 + 100 * PHI * Math.cos(th), y: 100 * PHI * Math.sin(th) }];
      const r = M.results(pts, { unit: 100 });
      if (r.segs.length !== 2 || !close(r.segs[0].len, 100) || !close(r.segs[1].len, 100 * PHI, 1e-9)) bad('js/measure.js: results() lengths are wrong.');
      if (!r.ratios[0] || r.ratios[0].nearest.n !== 1 || Math.abs(r.ratios[0].nearest.gap) > 1e-9 || r.ratios[0].big !== 'BC') bad('js/measure.js: results() should read BC ÷ AB = Φ.');
      if (!r.segs[1].nearest || r.segs[1].nearest.n !== 1 || r.segs[0].nearest.n !== 0) bad('js/measure.js: results() should read AB as 1 and BC as Φ in units of the 1.');
      if (!r.angles[0] || Math.abs(r.angles[0].gap) > 1e-9) bad(`js/measure.js: the angle at B should be the golden angle, got ${r.angles[0] && r.angles[0].deg}°.`);
      const tx = M.text(r);
      if (!/BC ÷ AB = 1\.6180 = Φ/.test(tx) || !/∠ABC = 137\.51°/.test(tx) || !/nearest of 36°, 72°, 108°: 108°/.test(tx)) bad('js/measure.js: text() does not read the golden chain back.');
      // the reading error: half a px at each free point, none at a corner; = only for a gap of rounding size; the page's chance figures
      const cor = M.results(pts.map((p) => ({ ...p, kind: 'corner' })), { unit: 100 });
      if (!close(r.segs[0].err, 1) || !close(r.ratios[0].err, 1 + 1 / PHI) || !close(r.angles[0].err, (Math.asin(0.01) + Math.asin(0.01 / PHI)) * 180 / Math.PI)) bad('js/measure.js: the reading error of a free chain is wrong.');
      if (cor.segs[0].err !== 0 || cor.ratios[0].err !== 0 || cor.angles[0].err !== 0 || /; (inside the )?reading error/.test(M.lines(cor).ratios[0])) bad('js/measure.js: corners must carry no reading error.');
      if (!/^≈ Φ \(\+0\.00%\)$/.test(M.near(P.nearest(PHI * 1.00001)))) bad('js/measure.js: near() may write = only for a gap below 1e-9.');
      {
        // counted, not taken from the formula: ratios spread evenly in log over one step of Φ, and the gap at the middle between two powers
        const N = 200000; let hit = 0; for (let i = 0; i < N; i++) if (Math.abs(P.nearest(PHI ** ((i + 0.5) / N)).gap) <= 0.01) hit++;
        const hi = (Math.sqrt(PHI) - 1) * 100, lo = (1 / Math.sqrt(PHI) - 1) * 100, K = M.CHANCE;
        if (Math.abs(K.within1 - hit / N) > 1e-4 || !close(K.high, hi) || !close(K.low, lo)) bad('js/measure.js: CHANCE is wrong.');
        for (const s of ['+' + hi.toFixed(1) + '%', '−' + Math.abs(lo).toFixed(1) + '%', '1 ratio in ' + Math.round(N / hit)]) if (!page.includes(s)) bad(`index.html: "How close is close?" should say ${s}.`);
      }
      // the drawing: every segment carries its length in px, and once measured its length against the 1; labels keep clear of each other
      {
        const node = (tag) => ({ tag, at: {}, kids: [], setAttribute(k, v) { this.at[k] = v; }, appendChild(n) { this.kids.push(n); }, replaceChildren() { this.kids = []; } });
        mctx.document = { createElementNS: (ns, tag) => node(tag) };
        const texts = (view, arms) => { const g = node('g'); (arms ? M.drawArms : M.draw)(g, view); return g.kids.filter((n) => n.tag === 'text').map((n) => ({ t: n.textContent, x: +n.at.x, y: +n.at.y })); };
        const chain = [{ x: 100, y: 200 }, { x: 200, y: 200 }, { x: 200 + 100 * PHI * Math.cos(th), y: 200 + 100 * PHI * Math.sin(th) }];
        const before = texts({ points: chain, unit: 100, w: 600, h: 500 }).map((n) => n.t), after = texts({ points: chain, unit: 100, values: true, guides: true, w: 600, h: 500 });
        if (!before.includes('AB 100.0 px') || !before.includes('BC 161.8 px')) bad('js/measure.js: draw() must label each segment with its length in px.');
        const said = after.map((n) => n.t);
        if (!said.includes('1.000 = 1') || !said.includes('1.618 = Φ') || !said.includes('B 137.5°')) bad(`js/measure.js: once measured, draw() must show each length against the 1 and each corner's angle, got ${said.join(' | ')}.`);
        const arms = texts({ v: chain[1], a: chain[0], b: chain[2], unit: 100, values: true, w: 600, h: 500 }, true).map((n) => n.t);
        for (const s of ['VA 100.0 px', '1.000 = 1', 'VB 161.8 px', '1.618 = Φ', '137.51°']) if (!arms.includes(s)) bad(`js/measure.js: drawArms() must show ${s}, got ${arms.join(' | ')}.`);
        for (const [i, p] of after.entries()) for (const q of after.slice(i + 1)) if (Math.abs(p.y - q.y) < 11 && Math.abs(p.x - q.x) < (p.t.length + q.t.length) * 3) bad(`js/measure.js: the labels ${p.t} and ${q.t} overlap.`);
      }
      // the angle tool: a vertex and two arms laid exactly golden (arm B turned 137.5077…° clockwise from arm A), with the 1 at 100 px
      if (typeof M.armsResult !== 'function' || typeof M.armsLines !== 'function' || typeof M.armsText !== 'function' || typeof M.drawArms !== 'function') bad('js/measure.js: armsResult(), armsLines(), armsText() and drawArms() are missing.');
      else {
        const V = { x: 50, y: 50 }, A = { x: 150, y: 50 }, B = { x: 50 + 100 * PHI * Math.cos(GA.rad), y: 50 + 100 * PHI * Math.sin(GA.rad) };
        const ar = M.armsResult(V, A, B, { unit: 100 });
        if (!close(ar.theta, GA.deg, 1e-9) || !close(ar.cw, GA.deg, 1e-9) || !close(ar.ccw, GA.partner.deg, 1e-9)) bad(`js/measure.js: armsResult() should read the golden angle clockwise from arm VA to arm VB, got ${ar.theta}°.`);
        if (!ar.vs || Math.abs(ar.vs.golden.gap) > 1e-9 || Math.abs(ar.vs.partner.gap) > 1e-9 || Math.abs(ar.vs.golden.gapPercent) > 1e-9) bad('js/measure.js: armsResult() should find no gap from the golden angle or its partner.');
        if (!ar.ratio || ar.ratio.nearest.n !== 1 || Math.abs(ar.ratio.nearest.gap) > 1e-9 || ar.arms[0].nearest.n !== 0) bad('js/measure.js: armsResult() should read the arms as 1 and Φ.');
        const off = M.armsResult(V, A, { x: 50, y: 150 }), want = 90 - GA.deg;
        if (!close(off.vs.golden.gap, want, 1e-9) || !close(off.vs.golden.gapPercent, want / GA.deg * 100, 1e-9) || !close(off.vs.partner.turn, 270, 1e-9)) bad('js/measure.js: armsResult() gets a right angle wrong against the golden angle.');
        const lines = M.armsLines(ar).join('\n'), at = M.armsText(ar);
        if (!/∠AVB = 137\.51°/.test(lines) || !/golden angle 137\.51°/.test(lines) || !/partner 222\.49°/.test(lines) || !/off by [+−]0\.00°/.test(lines)) bad('js/measure.js: armsLines() does not read the golden angle back.');
        if (!/Phi Checker · angle/.test(at) || !/360°\/Φ² = 180\(3 − √5\)° = 137\.507764°/.test(at)) bad('js/measure.js: armsText() does not name the golden angle and its exact form.');
        if (M.armsResult(V, V, B).theta !== null) bad('js/measure.js: armsResult() should give no angle when an arm has no length.');
      }
      if (!quiet) console.log(`golden angle: ${GA.deg.toFixed(10)}° = 180(3 − √5)° checked to 1e-12; measuring checked on a golden chain`);
    }
  }
  // js/golden.js: the figures, laid out from the exact relations and recomputed here in floating point (checked to 1e-9; recomputed, not proved)
  {
    const gctx = vm.createContext({ PhiCore: P });
    try { vm.runInContext(text['js/golden.js'] || '', gctx, { filename: 'js/golden.js' }); } catch (e) { bad(`js/golden.js does not run without a page: ${e.message}`); }
    const G = gctx.PhiGolden;
    if (!G) bad('js/golden.js must set globalThis.PhiGolden.');
    else {
      const PHI = (1 + Math.sqrt(5)) / 2, phi = PHI - 1, tol = 1e-9, close = (a, b, t = tol) => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const ang = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; return Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
      const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      // the angles 36°, 72° and 108°, and their exact cosines Φ/2, φ/2 and −φ/2
      const RA = P.referenceAngles ? P.referenceAngles() : [];
      if (RA.length !== 3 || RA.some((r, i) => r.deg !== 36 * (i + 1))) bad('js/phi-core.js: referenceAngles() should list 36°, 72° and 108°.');
      else {
        const want = [PHI / 2, phi / 2, -phi / 2];
        RA.forEach((r, i) => { if (!close(Math.cos(r.deg * Math.PI / 180), want[i]) || !close(r.cosValue, want[i]) || !close(r.rad, r.deg * Math.PI / 180)) bad(`js/phi-core.js: cos ${r.deg}° should be ${r.cos}.`); });
        const na = P.nearestAngle(100);
        if (!na || na.deg !== 108 || !close(na.gap, -8) || P.nearestAngle(50).deg !== 36 || P.nearestAngle(60).deg !== 72 || P.nearestAngle(181) !== null) bad('js/phi-core.js: nearestAngle() picks the wrong angle.');
      }
      // rings
      const rg = G.rings(100, 3, 4);
      if (rg.length !== 8 || rg.some((q, i) => !close(q.r, 100 * PHI ** (q.n)) || (i && !close(q.r / rg[i - 1].r, PHI)))) bad('js/golden.js: rings() must grow by Φ outward and shrink by φ inward.');
      // triangles and gnomons, nested
      for (const kind of ['tri', 'gnomon']) {
        const n = G.nested(kind, 6);
        if (n.pieces.length !== 7 || n.cuts.length !== 6) bad(`js/golden.js: nested(${kind}, 6) should give 6 cuts and 7 pieces.`);
        n.pieces.forEach((q, i) => {
          const [X, Y, Z] = q.pts, a = [ang(Y, X, Z), ang(X, Y, Z), ang(X, Z, Y)], want = q.kind === 'tri' ? [36, 72, 72] : [108, 36, 36];
          if (a.some((v, j) => !close(v, want[j], 1e-7))) bad(`js/golden.js: nested(${kind}) piece ${i} (${q.kind}) has angles ${a.map((v) => v.toFixed(4))}, want ${want}.`);
          const legs = dist(X, Y), base = dist(Y, Z);
          if (!close(dist(X, Z), legs) || !close(q.kind === 'tri' ? legs / base : base / legs, PHI)) bad(`js/golden.js: nested(${kind}) piece ${i} (${q.kind}) is not golden: legs ${legs}, base ${base}.`);
        });
        // each cut piece of the same kind is φ times as long as the shape it was cut from
        const same = n.pieces.filter((q) => q.kind === (kind === 'tri' ? 'tri' : 'gnomon')), side = (q) => dist(q.pts[1], q.pts[2]);
        for (let i = 1; i < same.length; i++) if (!close(side(same[i]) / side(same[i - 1]), phi, 1e-7) && !close(side(same[i]) / side(same[i - 1]), 1 / PHI, 1e-7)) bad(`js/golden.js: nested(${kind}) is not shrinking by φ (${side(same[i]) / side(same[i - 1])}).`);
        const box = { x: 20, y: 30, w: 300, h: 200 }, t = G.triangles(box, kind, 3);
        if (t.outline.some((p) => p[0] < box.x - 1e-6 || p[0] > box.x + box.w + 1e-6 || p[1] < box.y - 1e-6 || p[1] > box.y + box.h + 1e-6)) bad(`js/golden.js: triangles(${kind}) leaves its box.`);
      }
      // the field: a golden rectangle inside any box
      for (const b of [{ x: 0, y: 0, w: 400, h: 400 }, { x: 5, y: 5, w: 100, h: 700 }, { x: 0, y: 0, w: 161.80339887498948, h: 100 }]) {
        const f = G.goldenIn(b), r = Math.max(f.w, f.h) / Math.min(f.w, f.h);
        if (!close(r, PHI, 1e-9) || f.x < b.x - 1e-9 || f.y < b.y - 1e-9 || f.x + f.w > b.x + b.w + 1e-9 || f.y + f.h > b.y + b.h + 1e-9) bad(`js/golden.js: goldenIn() gives ${JSON.stringify(f)} in ${JSON.stringify(b)}.`);
      }
      // spirals: clockwise quarter arcs that join end to end, each φ times the last, and the logarithmic spiral through the same corners
      for (const [rect, mirror] of [[{ x: 10, y: 20, w: 100 * PHI, h: 100 }, false], [{ x: 10, y: 20, w: 100 * PHI, h: 100 }, true], [{ x: 0, y: 0, w: 100, h: 100 * PHI }, false], [{ x: 0, y: 0, w: 100, h: 100 * PHI }, true]]) {
        const sp = G.spiral(rect, { mirror, log: true, turns: 8 }), tag = `spiral ${rect.w > rect.h ? 'landscape' : 'portrait'}${mirror ? ', mirrored' : ''}`;
        if (sp.arcs.length !== 8) { bad(`js/golden.js: ${tag} should have 8 arcs.`); continue; }
        sp.arcs.forEach((a, i) => {
          if (!close(dist(a.from, a.center), a.r) || !close(dist(a.to, a.center), a.r) || !close(ang(a.from, a.center, a.to), 90, 1e-7)) bad(`js/golden.js: ${tag}, arc ${i} is not a quarter of a circle.`);
          const turn = cross(a.center, a.from, a.to) > 0 ? 1 : 0;   // y down: a positive cross is clockwise on the screen
          if (turn !== a.sweep || a.sweep !== (mirror ? 0 : 1)) bad(`js/golden.js: ${tag}, arc ${i} turns the wrong way.`);
          if (i && (!close(dist(a.from, sp.arcs[i - 1].to), 0) || !close(a.r / sp.arcs[i - 1].r, phi, 1e-7))) bad(`js/golden.js: ${tag}, arc ${i} does not join the last or is not φ times it.`);
        });
        const near = (p) => Math.min(...sp.log.map((q) => dist(p, q)));
        for (const j of sp.joins) if (near(j) > 0.05) bad(`js/golden.js: ${tag}: the logarithmic spiral misses the corner (${j.map((v) => v.toFixed(2))}).`);
        // the pole: each quarter turn clockwise about it takes a corner to φ times as far (the opposite turn when mirrored)
        const O = sp.pole;
        for (let i = 0; i + 1 < sp.joins.length; i++) {
          const a = sp.joins[i], b = sp.joins[i + 1];
          if (!close(dist(b, O) / dist(a, O), phi, 1e-7) || !close(ang(a, O, b), 90, 1e-6)) bad(`js/golden.js: ${tag}: corner ${i + 1} to ${i + 2} is not a quarter turn shrinking by φ about the pole.`);
        }
      }
      // pentagon: diagonal : side = Φ, the next pentagon is φ² as large, turned 180°, and sits on the pentagram's crossings
      {
        const pg = G.pentagon({ x: 0, y: 0, w: 300, h: 300 }, 3), v = pg.levels[0].verts, s0 = dist(v[0], v[1]);
        for (let j = 0; j < 5; j++) {
          if (!close(dist(v[j], v[(j + 1) % 5]), s0) || !close(dist(v[j], v[(j + 2) % 5]) / s0, PHI) || !close(ang(v[(j + 4) % 5], v[j], v[(j + 1) % 5]), 108, 1e-7)) bad('js/golden.js: pentagon() is not a regular pentagon with diagonal : side = Φ.');
          if (!close(ang(v[(j + 2) % 5], v[j], v[(j + 3) % 5]), 36, 1e-7)) bad('js/golden.js: the pentagram tip should be 36°.');
        }
        pg.levels.forEach((lv, i) => { if (i && !close(lv.R / pg.levels[i - 1].R, phi * phi)) bad('js/golden.js: each inner pentagon should be φ² as large.'); });
        const inner = pg.levels[1].verts, onLine = (p, a, b) => Math.abs(cross(a, b, p)) / dist(a, b);
        for (let j = 0; j < 5; j++) {
          const p = inner[j]; let hits = 0;
          for (let k = 0; k < 5; k++) if (onLine(p, v[k], v[(k + 2) % 5]) < 1e-7) hits++;
          if (hits < 2) bad('js/golden.js: the inner pentagon should sit on the pentagram\'s crossings.');
        }
        if (!(pg.cy - pg.R >= -1e-9 && Math.min(...pg.levels[0].verts.map((p) => p[0])) >= -1e-9 && Math.max(...pg.levels[0].verts.map((p) => p[1])) <= 300 + 1e-9)) bad('js/golden.js: pentagon() leaves its box.');
      }
      if (!quiet) console.log('golden figures: rings, triangles, gnomons, spirals and pentagon checked to 1e-9 (recomputed)');
    }
  }
  // one source: no other script may carry its own copy of the power formula
  for (const [f, src] of Object.entries(text)) {
    if (!/^(?:extension\/)?js\/.*\.js$|^extension\/[^/]+\.js$/.test(f) || /^(?:extension\/)?js\/phi-core\.js$/.test(f)) continue;
    if (/\bfibLuc\b|Math\.sqrt\(5\)|PHI\s*\*\*/.test(src)) bad(`${f}: computes powers of Φ itself; use PhiCore from js/phi-core.js.`);
  }
}

// ---------- 6. the magnifier's list and where an extension can't draw ----------
// js/reach.js runs bare (no page): each address that an extension can't draw on must say so, with a reason and a way on;
// ordinary web pages must pass. js/magnifier.js must offer exactly the zoom list the brief names.
{
  const rctx = vm.createContext({ URL }); try { vm.runInContext(text['js/reach.js'] || '', rctx, { filename: 'js/reach.js' }); } catch (e) { bad(`js/reach.js does not run without a page: ${e.message}`); }
  const R = rctx.PhiReach;
  if (!R) bad('js/reach.js must set globalThis.PhiReach.');
  else {
    const no = ['chrome://settings', 'about:blank', 'edge://extensions', 'view-source:https://example.com/', 'chrome-extension://abc/page.html', 'moz-extension://abc/page.html',
      'https://chrome.google.com/webstore/detail/x', 'https://chromewebstore.google.com/detail/x', 'https://addons.mozilla.org/en-US/firefox/addon/x/', 'file:///home/a/b.html', 'https://example.com/paper.PDF', 'data:text/html,hi', 'not an address'];
    const yes = ['https://example.com/', 'http://localhost:8080/a/b.html', 'https://chrome.google.com/other', 'https://example.com/pdf-guide', 'https://sacred-geometry.github.io/phi-checker/'];
    for (const u of no) { const r = R.cantDraw(u); if (!r || !r.message || !r.reason || !r.fix) bad(`js/reach.js: cantDraw("${u}") should say an extension can't draw there, with a message.`); else if (!/desktop/i.test(r.message)) bad(`js/reach.js: the message for "${u}" must point to the desktop app.`); }
    for (const u of yes) if (R.cantDraw(u) !== null) bad(`js/reach.js: cantDraw("${u}") should allow it.`);
    if (!R.LIST.length || R.LIST.some((r) => !r.name || !r.why)) bad('js/reach.js: LIST needs a name and a reason for each rule.');
    if (!quiet) console.log(`reach: ${no.length} blocked addresses and ${yes.length} open ones checked`);
  }
  const mg = text['js/magnifier.js'] || '', zl = /const ZOOMS = Object\.freeze\(\[([^\]]*)\]\)/.exec(mg);
  if (!zl || zl[1].replace(/\s/g, '') !== '2,3,5,8,10,13') bad('js/magnifier.js: ZOOMS must be 2, 3, 5, 8, 10, 13.');
}

// ---------- 7. the extension ----------
{
  const SHARED = ['phi-core.js', 'golden.js', 'overlay.js', 'measure.js', 'magnifier.js', 'reach.js'];
  const ALLOWED = new Set(['activeTab', 'scripting']);
  const exists = async (f) => { try { await stat(join(root, f)); return true; } catch { return false; } };
  let m = null;
  try { m = JSON.parse(text['extension/manifest.json'] || ''); } catch (e) { bad(`extension/manifest.json does not parse: ${e.message}`); }
  if (m) {
    if (m.manifest_version !== 3) bad('extension/manifest.json: manifest_version must be 3.');
    const perms = m.permissions || [];
    for (const p of perms) if (!ALLOWED.has(p)) bad(`extension/manifest.json: permission "${p}" is not allowed; only activeTab and scripting.`);
    for (const p of ALLOWED) if (!perms.includes(p)) bad(`extension/manifest.json: permission "${p}" is missing.`);
    for (const k of ['host_permissions', 'optional_permissions', 'optional_host_permissions', 'content_scripts', 'externally_connectable', 'web_accessible_resources', 'update_url', 'oauth2', 'key'])
      if (k in m) bad(`extension/manifest.json: "${k}" is not allowed (no host access, no outside connections, no remote code).`);
    const csp = (m.content_security_policy || {}).extension_pages || '';
    const dir = (name) => { const d = csp.split(';').map((x) => x.trim()).find((x) => x.split(/\s+/)[0] === name); return d ? d.split(/\s+/).slice(1) : null; };
    const ss = dir('script-src');
    if (!ss || ss.join(' ') !== "'self'") bad("extension/manifest.json: the CSP must set script-src 'self' and nothing else.");
    if (!(dir('object-src') || []).includes("'none'")) bad("extension/manifest.json: the CSP must set object-src 'none'.");
    if ((dir('connect-src') || ['?']).join(' ') !== "'none'") bad("extension/manifest.json: the CSP must set connect-src 'none' (no network from extension pages).");
    if (/unsafe-|https?:|\*|wasm/.test(csp)) bad('extension/manifest.json: the CSP must not allow unsafe sources, outside hosts or wildcards.');
    if ('sandbox' in (m.content_security_policy || {})) bad('extension/manifest.json: no sandbox pages.');
    const g = (m.browser_specific_settings || {}).gecko;
    if (!g || !g.id) bad('extension/manifest.json: browser_specific_settings.gecko.id is needed for Firefox (D2).');
    const bg = m.background || {};
    if (!bg.service_worker || !(bg.scripts || []).includes(bg.service_worker)) bad('extension/manifest.json: one background file serves both, as service_worker (Chromium) and in scripts (Firefox).');
    const named = [bg.service_worker, ...(bg.scripts || []), (m.options_ui || {}).page, (m.action || {}).default_popup,
      ...Object.values(m.icons || {}), ...Object.values((m.action || {}).default_icon || {})].filter(Boolean);
    for (const f of named) if (!(await exists('extension/' + f))) bad(`extension/manifest.json names ${f}, which does not exist.`);
    if (!m.commands || !m.commands._execute_action) bad('extension/manifest.json: a shortcut (_execute_action) is expected.');
  }
  // the files the background injects, and the module imports, must be in the folder
  const bgSrc = text['extension/background.js'] || '';
  const files = /const FILES = \[([^\]]*)\]/.exec(bgSrc);
  if (!files) bad('extension/background.js: the FILES list is missing.');
  else for (const f of [...files[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])) if (!(await exists('extension/' + f))) bad(`extension/background.js injects ${f}, which does not exist.`);
  for (const x of bgSrc.matchAll(/^import\s+["']([^"']+)["']/gm)) if (!(await exists(join('extension', x[1])))) bad(`extension/background.js imports ${x[1]}, which does not exist.`);
  if (!/PhiReach\.cantDraw|Reach\.cantDraw/.test(bgSrc)) bad('extension/background.js must ask PhiReach.cantDraw before injecting (I32).');
  // the extension runs the same core files as the page
  for (const f of SHARED) {
    const a = text['js/' + f], b = text['extension/js/' + f];
    if (b === undefined) bad(`extension/js/${f} is missing; run node tools/sync-extension.mjs.`);
    else if (a !== b) bad(`extension/js/${f} differs from js/${f}; run node tools/sync-extension.mjs.`);
  }
  // no outside address in the extension's scripts, and no way to run code from a string
  for (const [f, src] of Object.entries(text)) {
    if (!f.startsWith('extension/') || !f.endsWith('.js')) continue;
    const code = src.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, '$1');
    const allowedUrl = (u) => u === 'https://sacred-geometry.github.io/YinYangGenerator/' || u === 'http://www.w3.org/2000/svg';
    for (const u of code.matchAll(/["'`](https?:\/\/[^"'`]*)/g)) if (!allowedUrl(u[1])) bad(`${f}: names an outside address (${u[1]}).`);
    if (/\beval\s*\(|new\s+Function\s*\(|\bsetTimeout\s*\(\s*["'`]|\bconnectNative\b|\bsendNativeMessage\b/.test(code)) bad(`${f}: runs code from a string or talks to a native app.`);
  }
  if (!quiet && m) console.log(`extension: permissions ${(m.permissions || []).join(', ')}; no host access; strict CSP; ${SHARED.length} shared files match js/`);
}

// ---------- 8. the desktop app ----------
// The Rust crates the app may use. Each was read for network use: none makes a request (no updater, no HTTP client).
const DESKTOP_CRATES = new Set(['tauri', 'tauri-build', 'tauri-plugin-global-shortcut', 'xcap', 'serde']);
{
  const DESKTOP = ['phi-core.js', 'golden.js', 'overlay.js', 'measure.js', 'magnifier.js'];
  for (const f of DESKTOP) {
    const a = text['js/' + f], b = text['desktop/app/js/' + f];
    if (b === undefined) bad(`desktop/app/js/${f} is missing; run node tools/sync-extension.mjs.`);
    else if (a !== b) bad(`desktop/app/js/${f} differs from js/${f}; run node tools/sync-extension.mjs.`);
  }
  // the overlay page loads only its own files
  const dp = text['desktop/app/index.html'] || '';
  if (!dp) bad('desktop/app/index.html is missing.');
  for (const m of dp.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:href|src)\s*=\s*"([^"#]+)"/g)) {
    if (isOutside(m[1])) continue;
    try { await stat(join(root, 'desktop/app', m[1])); } catch { bad(`desktop/app/index.html: ${m[1]} does not exist.`); }
  }
  const dIds = new Set([...dp.matchAll(/\sid\s*=\s*"([^"]+)"/g)].map((m) => m[1]));
  for (const m of (text['desktop/app/desktop.js'] || '').matchAll(/\$\("([^"]+)"\)/g)) if (!dIds.has(m[1])) bad(`desktop/app/desktop.js: $("${m[1]}") has no element in desktop/app/index.html.`);
  let c = null;
  try { c = JSON.parse(text['desktop/src-tauri/tauri.conf.json'] || ''); } catch (e) { bad(`desktop/src-tauri/tauri.conf.json does not parse: ${e.message}`); }
  if (c) {
    const app = c.app || {}, sec = app.security || {};
    if ((c.build || {}).frontendDist !== '../app') bad('desktop/src-tauri/tauri.conf.json: build.frontendDist must be ../app (the bundled page, never a remote address).');
    if ((c.build || {}).devUrl) bad('desktop/src-tauri/tauri.conf.json: no devUrl; the app loads only its bundled files.');
    for (const w of app.windows || []) if (w.url && isOutside(w.url)) bad(`desktop/src-tauri/tauri.conf.json: window ${w.label} loads an outside address.`);
    const csp = sec.csp || '';
    const dir = (name) => { const d = csp.split(';').map((x) => x.trim()).find((x) => x.split(/\s+/)[0] === name); return d ? d.split(/\s+/).slice(1) : null; };
    if ((dir('script-src') || []).join(' ') !== "'self'") bad("desktop/src-tauri/tauri.conf.json: the CSP must set script-src 'self' and nothing else.");
    if ((dir('default-src') || []).join(' ') !== "'none'") bad("desktop/src-tauri/tauri.conf.json: the CSP must set default-src 'none'.");
    const cs = (dir('connect-src') || []).sort().join(' ');
    if (cs !== 'http://ipc.localhost ipc:') bad('desktop/src-tauri/tauri.conf.json: connect-src must be the app\'s own IPC only (ipc: http://ipc.localhost).');
    if (/https:|\*|wasm|unsafe-eval/.test(csp) || /https?:\/\/(?!ipc\.localhost)/.test(csp)) bad('desktop/src-tauri/tauri.conf.json: the CSP must not allow outside hosts, wildcards or eval.');
    if (sec.dangerousDisableAssetCspModification || sec.dangerousRemoteDomainIpcAccess || sec.dangerousUseHttpScheme) bad('desktop/src-tauri/tauri.conf.json: no "dangerous" security switches.');
    if ('updater' in (c.plugins || {}) || (c.bundle || {}).createUpdaterArtifacts) bad('desktop/src-tauri/tauri.conf.json: no updater (the owner has not asked for one).');
  }
  // capabilities: the page gets the shell's events and no plugin permission that reaches outside
  for (const [f, src] of Object.entries(text)) {
    if (!f.startsWith('desktop/src-tauri/capabilities/')) continue;
    let cap = null; try { cap = JSON.parse(src); } catch (e) { bad(`${f} does not parse.`); continue; }
    if (cap.remote) bad(`${f}: no remote pages may use the app's commands.`);
    for (const p of cap.permissions || []) { const id = typeof p === 'string' ? p : p.identifier; if (!/^core:(event|window|app):/.test(id)) bad(`${f}: permission ${id} is not allowed (core events and window calls only).`); }
  }
  // the Rust crates: only the listed ones
  const toml = (text['desktop/src-tauri/Cargo.toml'] || '').replace(/#.*$/gm, '');
  if (!toml) bad('desktop/src-tauri/Cargo.toml is missing.');
  for (const sec of toml.matchAll(/^\[((?:[\w.'"()=, -]*\.)?(?:build-)?dependencies)\]\s*\n([\s\S]*?)(?=^\[|(?![\s\S]))/gm))
    for (const d of sec[2].matchAll(/^([\w-]+)\s*=/gm)) if (!DESKTOP_CRATES.has(d[1])) bad(`desktop/src-tauri/Cargo.toml: crate ${d[1]} is not in DESKTOP_CRATES; read it for network use first.`);
  if (/updater|reqwest|ureq|hyper|tauri-plugin-http/.test(toml)) bad('desktop/src-tauri/Cargo.toml: no updater or HTTP client.');
  // no outside address in the app's scripts or Rust, and no code from a string
  for (const [f, src] of Object.entries(text)) {
    if (!f.startsWith('desktop/') || !/\.(js|rs)$/.test(f) || f.startsWith('desktop/app/js/')) continue;
    const code = src.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, '$1');
    const privacyUrl = 'https://sacred-geometry.github.io/phi-checker/privacy.html'; // the tray's privacy item opens it; the app does not fetch it (I68)
    for (const u of code.matchAll(/["'`](https?:\/\/[^"'`]*)/g)) if (u[1] !== 'http://www.w3.org/2000/svg' && !(f === 'desktop/src-tauri/src/main.rs' && u[1] === privacyUrl)) bad(`${f}: names an outside address (${u[1]}).`);
    if (/\beval\s*\(|new\s+Function\s*\(|\bsetTimeout\s*\(\s*["'`]/.test(code)) bad(`${f}: runs code from a string.`);
  }
  if (!quiet && c) console.log(`desktop: CSP with IPC only, no updater, crates ${[...DESKTOP_CRATES].join(', ')}; ${DESKTOP.length} shared files match js/`);
}

// ---------- 9. offline use, the install buttons and the pages of the extension ----------
{
  const exists = async (f) => { try { await stat(join(root, f)); return true; } catch { return false; } };
  const local = (u) => u && !isOutside(u) && !/^(?:data:|blob:|mailto:|javascript:|#)/i.test(u.trim());
  // I50: every local file an extension page names (script, style, image, icon) must be in the extension folder
  for (const [f, src] of Object.entries(text)) {
    if (!f.startsWith('extension/') || !f.endsWith('.html')) continue;
    for (const m of src.matchAll(/<(?:link|script|img|source)\b[^>]*?\b(?:href|src)\s*=\s*["']([^"'#?]+)/gi)) {
      if (!local(m[1])) continue;
      const target = m[1].startsWith('/') ? 'extension' + m[1] : join(dirname(f), m[1]).split('\\').join('/');
      if (!(await exists(target))) bad(`${f} names ${m[1]}, which does not exist in the extension folder.`);
      if (m[1].startsWith('..') || target.startsWith('..')) bad(`${f} names ${m[1]}, outside the extension folder; the zip would not carry it.`);
    }
  }
  // the web app manifest
  let wm = null;
  try { wm = JSON.parse(text['manifest.webmanifest'] || ''); } catch (e) { bad(`manifest.webmanifest does not parse: ${e.message}`); }
  if (wm) {
    for (const k of ['name', 'short_name', 'start_url', 'display', 'icons']) if (!wm[k]) bad(`manifest.webmanifest: "${k}" is missing.`);
    if (!(wm.icons || []).some((i) => /192x192/.test(i.sizes)) || !(wm.icons || []).some((i) => /512x512/.test(i.sizes))) bad('manifest.webmanifest: icons of 192x192 and 512x512 are needed to install.');
    for (const i of wm.icons || []) if (!local(i.src) || !(await exists(i.src))) bad(`manifest.webmanifest: icon ${i.src} is missing or not local.`);
    if (!local(wm.start_url)) bad('manifest.webmanifest: start_url must be local.');
  }
  // the service worker keeps this site's own files and refuses any other origin; its list must name every file the page loads
  const sw = text['sw.js'] || '';
  if (!sw) bad('sw.js is missing.');
  else {
    const list = /const FILES = \[([\s\S]*?)\];/.exec(sw);
    const named = list ? [...list[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
    if (!list) bad('sw.js: the FILES list is missing.');
    for (const f of named) { const t = f === './' ? 'index.html' : f; if (!(await exists(t))) bad(`sw.js keeps ${f}, which does not exist.`); }
    if (!/u\.origin\s*!==\s*self\.location\.origin/.test(sw)) bad('sw.js: must return early for any request to another origin.');
    if (/https?:\/\//.test(sw.replace(/\/\/.*$/gm, ''))) bad('sw.js: names an outside address.');
    const need = new Set(['index.html', 'manifest.webmanifest', 'data/install.json']);
    for (const m of (page || '').matchAll(/<(?:link|script|img)\b[^>]*?\b(?:href|src)\s*=\s*"([^"#?]+)"/g)) if (local(m[1]) && !/^(?:https?:)/.test(m[1])) need.add(m[1]);
    for (const i of (wm && wm.icons) || []) need.add(i.src);
    for (const f of need) if (!named.includes(f)) bad(`sw.js: ${f} is loaded by the page or its manifest but is not in FILES, so it would be missing offline.`);
    // Cache Storage is shared by the whole origin (every Sacred Geometry page), so activation may clear only this app's old caches.
    // Run sw.js against a simulated Cache Storage that holds another page's cache, an old one of ours and the current one.
    try {
      const store = new Set(['golden-angle-v3', 'workbox-precache-v2', 'phi-checker-v1']), handlers = {}, waits = [];
      const ctx = { self: { addEventListener: (t, h) => { handlers[t] = h; }, skipWaiting: () => Promise.resolve(), clients: { claim: () => Promise.resolve() }, location: { origin: 'https://example.test' }, registration: { scope: 'https://example.test/phi-checker/' } },
        caches: { keys: async () => [...store], delete: async (k) => store.delete(k), open: async () => ({ addAll: async () => {} }) }, URL, Promise, console };
      vm.createContext(ctx);
      vm.runInContext(sw + '\n;globalThis.__cache = CACHE;', ctx, { filename: 'sw.js' });
      store.add(ctx.__cache);
      if (!handlers.activate) bad('sw.js: no activate handler.');
      else {
        handlers.activate({ waitUntil: (p) => waits.push(p) });
        await Promise.all(waits);
        for (const k of ['golden-angle-v3', 'workbox-precache-v2']) if (!store.has(k)) bad(`sw.js: activation deleted "${k}", another page's cache on the shared origin; clear only caches named phi-checker-.`);
        if (store.has('phi-checker-v1')) bad('sw.js: activation kept an old phi-checker- cache.');
        if (!store.has(ctx.__cache)) bad('sw.js: activation deleted its own current cache.');
        if (!/^phi-checker-/.test(ctx.__cache)) bad('sw.js: CACHE must start with "phi-checker-".');
      }
    } catch (e) { bad(`sw.js: could not run its activation against a simulated Cache Storage: ${e.message}`); }
  }
  // the install data: store links only on https, and the zip must come from this project's own releases
  let inst = null;
  try { inst = JSON.parse(text['data/install.json'] || ''); } catch (e) { bad(`data/install.json does not parse: ${e.message}`); }
  if (inst) {
    const own = /^https:\/\/github\.com\/Sacred-Geometry\/phi-checker\/releases\//;
    if (!own.test(inst.extensionZip || '')) bad('data/install.json: extensionZip must be on this repo\'s releases page.');
    if (!own.test(inst.releases || '')) bad('data/install.json: releases must be on this repo\'s releases page.');
    for (const [k, v] of Object.entries(inst.stores || {})) if (v !== null && !/^https:\/\//.test(v)) bad(`data/install.json: store "${k}" must be null or an https address.`);
    if (typeof inst.released !== 'boolean') bad('data/install.json: "released" must be true or false (true only once the first release is published).');
    if (!/class="[^"]*\bpre-release\b[^"]*" hidden/.test(page || '')) bad('index.html: the hidden .pre-release note for the time before the first release is missing.');
  }
  // the privacy page (S14): present, linked from the footer and the extension, kept offline, same promises as the manifest
  const priv = text['privacy.html'] || '';
  if (!priv) bad('privacy.html is missing.');
  else {
    if (!/By Giacomo Aureo\. Made with AI\./.test(priv)) bad('privacy.html: the footer byline is missing.');
    for (const w of ['no signup', 'no ads', 'no tracking', 'third-party', 'Nothing you measure is sent anywhere']) if (!new RegExp(w, 'i').test(priv)) bad(`privacy.html: must say "${w}".`);
    if (!/activeTab/.test(priv) || !/scripting/.test(priv)) bad('privacy.html: must name the extension permissions.');
  }
  if (!/href="privacy\.html"/.test(page || '')) bad('index.html: the footer must link to privacy.html.');
  if (inst && !/\/privacy\.html$/.test(inst.privacy || '')) bad('data/install.json: "privacy" must be the address of privacy.html.');
  if (!/privacy\.html/.test(text['extension/options.html'] || '')) bad('extension/options.html: must link to the privacy page.');
  if (!/privacy\.html/.test(await readFile(join(root, 'docs/STORE-LISTING.md'), 'utf8').catch(() => ''))) bad('docs/STORE-LISTING.md must give the privacy page address.');
  if (!/"privacy\.html"/.test(sw)) bad('sw.js: privacy.html is not in FILES, so it would be missing offline.');
  // the page's install buttons exist, and the release workflow zips the extension
  for (const id of ['ext-zip', 'ext-stores', 'pwa-install', 'off-state', 'pwa-how', 'pic-file', 'pic-back', 'update-note', 'update-reload', 'update-later']) if (!(page || '').includes(`id="${id}"`)) bad(`index.html: #${id} is missing.`);
  if (!/pack-extension\.mjs/.test(text['.github/workflows/extension-release.yml'] || '')) bad('.github/workflows/extension-release.yml must run tools/pack-extension.mjs.');
  if (!quiet) console.log('offline: service worker list, web app manifest, install data and extension pages checked');
}

// ---------- 10. Start here (S22) ----------
// The page's three numbered steps, dismissible and remembered locally, a visible Reset, the clip kept light and loaded only on play,
// and the same three lines in the extension's options page and in both READMEs.
{
  const pg = page || '', demo = text['js/demo.js'] || '';
  const steps = /<ol id="start-steps">([\s\S]*?)<\/ol>/.exec(pg);
  if (!steps) bad('index.html: the "Start here" list (ol#start-steps) is missing.');
  else if ((steps[1].match(/<li>/g) || []).length !== 3) bad('index.html: "Start here" must have exactly three steps.');
  for (const id of ['start', 'start-t', 'start-toggle', 'start-body', 'start-reset', 'clip', 'clip-v']) if (!pg.includes(`id="${id}"`)) bad(`index.html: id "${id}" of the Start here card is missing.`);
  if (!/id="b-reset"[^>]*>[\s\S]*?<span class="lbl">Reset<\/span>/.test(pg)) bad('index.html: the Reset button must show the word "Reset" beside its icon.');
  if (!/startHidden/.test(demo)) bad('js/demo.js: hiding the Start here card must be remembered (phiChecker.startHidden).');
  const vid = /<video\b[^>]*>/.exec(pg);
  if (!vid) bad('index.html: the clip (video) is missing.');
  else {
    if (!/\bpreload="none"/.test(vid[0]) || !/\bcontrols\b/.test(vid[0]) || /\bautoplay\b/.test(vid[0])) bad('index.html: the clip must have controls, preload="none" and no autoplay.');
    for (const u of [/poster="([^"]+)"/.exec(vid[0]), /<source\b[^>]*\bsrc="([^"]+)"/.exec(pg)]) {
      if (!u || isOutside(u[1])) { bad('index.html: the clip and its poster must be local files.'); continue; }
      try { const st = await stat(join(root, u[1])); if (st.size > 1024 * 1024) bad(`${u[1]} is over 1 MB; keep the clip short and light.`); } catch { bad(`index.html: ${u[1]} does not exist.`); }
    }
  }
  if (/\.mp4/.test((text['sw.js'] || '').replace(/\/\/.*$/gm, ''))) bad('sw.js: the clip is streamed in parts and must not be kept in FILES.');
  for (const [f, src] of [['extension/options.html', text['extension/options.html']], ['extension/README.md', await readFile(join(root, 'extension/README.md'), 'utf8').catch(() => '')], ['desktop/README.md', await readFile(join(root, 'desktop/README.md'), 'utf8').catch(() => '')]]) {
    if (!src || !/place the frame/i.test(src) || !/slide the 1/i.test(src) || !/measure/i.test(src)) bad(`${f}: must carry the three Start here steps (place the frame, slide the 1, measure).`);
  }
  if (!/Place the frame/.test(text['desktop/app/desktop.js'] || '') || !/Slide the 1/.test(text['desktop/app/desktop.js'] || '')) bad('desktop/app/desktop.js: the first-run note must say the three Start here steps.');
  if (!quiet) console.log('start here: three steps, remembered hide, visible Reset, light clip, mirrored in the extension and desktop help');
}

// ---------- required files ----------
for (const f of ['LICENSE', 'README.md', 'CONTRIBUTING.md', 'AGENTS.md', 'CLAUDE.md', 'docs/BUILD-PLAN.md', 'docs/HANDOFF.md', 'favicon.svg', '.claude/commands/start-session.md', '.claude/commands/end-session.md', 'js/phi-core.js', 'js/golden.js', 'js/overlay.js', 'js/measure.js', 'extension/manifest.json', 'extension/README.md', 'tools/sync-extension.mjs', 'tools/pack-extension.mjs', 'desktop/README.md', 'desktop/src-tauri/tauri.conf.json', '.github/workflows/desktop.yml', '.github/workflows/extension-release.yml', 'sw.js', 'manifest.webmanifest', 'data/install.json', 'js/install.js', 'privacy.html', 'docs/STORE-LISTING.md']) {
  try { await stat(join(root, f)); } catch { bad(`${f} is missing.`); }
}

if (problems.length) {
  console.error(problems.map((p) => '✗ ' + p).join('\n'));
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'}.`);
  process.exit(1);
}
if (!quiet) console.log(`ok: ${Object.keys(text).length} text files checked, no outside calls`);
