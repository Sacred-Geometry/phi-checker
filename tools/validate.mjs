#!/usr/bin/env node
// Checks the Phi Checker repo. No dependencies; runs on every push and pull request.
//   1. No outside calls: no outside <link>, <script>, <img>, <iframe>, <form>, CSS url() or @import, no network API
//      (fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon) except where listed in LOCAL_FETCH_OK.
//      Outside links are allowed only as <a href="https://…" target="_blank" rel="noopener">.
//   2. The page: every id used by the script exists, ids are unique, in-page anchors land, local files exist.
//   3. Both color schemes define every custom property the stylesheet uses.
//   4. House style: American spelling, and no "proved"/"proof" claims.
//   5. Phi math: the page's exact-power code is evaluated and checked against BigInt Lucas and Fibonacci numbers,
//      to 1e-12 (recomputed, not proved).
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

// Files that may call fetch() for files of this same site (none yet; S13 adds the service worker's).
const LOCAL_FETCH_OK = new Set([]);
const SKIP_DIRS = new Set(['.git', 'node_modules']);
const TEXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.webmanifest']);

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
  if (!/By Giacomo Aureo/.test(page)) bad('index.html: the footer byline "By Giacomo Aureo" is missing.');
  if (!/21st letter of the Greek alphabet/.test(page)) bad('index.html: the Φ and φ box must open by saying phi is the 21st letter of the Greek alphabet.');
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

// ---------- 4. house style ----------
const SPELL = /\b(centre|centred|colour\w*|grey|labelled|labelling|metre|favourite|behaviour|neighbour\w*|analyse\w*|organis\w+|realis\w+|programme|catalogue|dialogue|ageing|judgement|licence|practise|recognis\w+|minimis\w+|maximis\w+)\b/i;
const CLAIM = /\b(proved|proven|proof of)\b/i;
for (const [f, src] of Object.entries(text)) {
  if (!/\.(html|css|js|mjs)$/.test(f) || f === 'tools/validate.mjs') continue;
  const sm = src.match(SPELL); if (sm) bad(`${f}: American spelling, please ("${sm[0]}").`);
  const cm = src.match(CLAIM); if (cm) bad(`${f}: say "recomputed" or "checked to 1e-12", not "${cm[0]}".`);
}

// ---------- 5. phi math ----------
{
  let checked = 0;
  const js = text['js/demo.js'] || '';
  const grab = (name) => { const m = js.match(new RegExp('^(?:function ' + name + '\\b[\\s\\S]*?\\n|const ' + name + ' = [^\\n]*\\n)', 'm')); return m ? m[0] : null; };
  const parts = ['fibLuc', 'powVal', 'exactText', 'pname', 'sup'].map(grab);
  if (parts.includes(null)) bad('js/demo.js: could not find fibLuc, powVal, exactText, pname and sup to check.');
  else {
    const ctx = vm.createContext({});
    vm.runInContext(parts.join('\n') + '\nthis.powVal = powVal; this.exactText = exactText; this.pname = pname;', ctx);
    // exact Lucas and Fibonacci numbers with BigInt
    const exact = (n) => { const k = Math.abs(n); let f0 = 0n, f1 = 1n, l0 = 2n, l1 = 1n; for (let i = 0; i < k; i++) { [f0, f1] = [f1, f0 + f1]; [l0, l1] = [l1, l0 + l1]; } if (n < 0) { if (k % 2 === 0) f0 = -f0; else l0 = -l0; } return { F: f0, L: l0 }; };
    const PHI = (1 + Math.sqrt(5)) / 2;
    for (let n = -12; n <= 12; n++) {
      const { F, L } = exact(n), v = ctx.powVal(n), want = (Number(L) + Number(F) * Math.sqrt(5)) / 2;
      if (Math.abs(v - want) > 1e-12 * Math.max(1, Math.abs(want))) bad(`js/demo.js: powVal(${n}) = ${v}, exact form gives ${want}.`);
      if (Math.abs(v - PHI ** n) > 1e-12 * Math.max(1, PHI ** n)) bad(`js/demo.js: powVal(${n}) differs from Φ^${n} by more than 1e-12.`);
      if (n >= -11 && Math.abs(ctx.powVal(n + 1) - ctx.powVal(n) - ctx.powVal(n - 1)) > 1e-11 * Math.max(1, ctx.powVal(n + 1))) bad(`js/demo.js: Φ^${n + 1} ≠ Φ^${n} + Φ^${n - 1}.`);
      checked++;
    }
    if (Math.abs(ctx.powVal(-1) - (PHI - 1)) > 1e-12 || Math.abs(ctx.powVal(-1) * ctx.powVal(1) - 1) > 1e-12) bad('js/demo.js: φ must equal Φ − 1 and 1/Φ.');
    if (ctx.pname(-2) !== 'φ²' || ctx.pname(3) !== 'Φ³' || ctx.pname(0) !== '1') bad('js/demo.js: pname gives the wrong labels.');
    if (!quiet) console.log(`phi math: ${checked} powers of Φ recomputed and checked to 1e-12`);
  }
}

// ---------- required files ----------
for (const f of ['LICENSE', 'README.md', 'CONTRIBUTING.md', 'AGENTS.md', 'CLAUDE.md', 'docs/BUILD-PLAN.md', 'docs/HANDOFF.md', 'favicon.svg', '.claude/commands/start-session.md', '.claude/commands/end-session.md']) {
  try { await stat(join(root, f)); } catch { bad(`${f} is missing.`); }
}

if (problems.length) {
  console.error(problems.map((p) => '✗ ' + p).join('\n'));
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'}.`);
  process.exit(1);
}
if (!quiet) console.log(`ok: ${Object.keys(text).length} text files checked, no outside calls`);
