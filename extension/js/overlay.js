// Phi Checker overlay: the golden-rectangle frame, drawn in its own closed shadow root so page styles can't reach it.
// Needs js/phi-core.js loaded first. The demo page uses it now; the extension and the desktop app will run the same file.
//
//   const ov = PhiOverlay.create({ container, state, size, fixed, tools, onRender, onCommit, onHide, onShow });
//
// container  element the frame lies over (the host is appended to it, absolutely positioned over all of it)
// state      saved state to start from (see DEFAULTS and CONTRIBUTING.md); unknown keys are ignored
// size()     optional: returns { W, H }, the drawing size in CSS px (default: the container's client size, or the viewport's when fixed)
// fixed      true to pin the host to the viewport (an extension over any page) instead of the container
// onRender(info)  after every drawing: { frame, unitPx, W, H, state, dpr }
// onCommit(state) when a drag, a key or set() has settled: the moment to save
// onHide(), onShow()  when Esc hides the frame and when it comes back
// tools      optional host tools for the strip's toolbar: { measure, loupe }, each { name, icon, on(), items } (see CONTRIBUTING.md)
// frameTools optional ids of host tools ("measure", "loupe") to show in the frame's own corner toolbar too (the extension's)
(function (root) {
  "use strict";
  const C = root.PhiCore, G = root.PhiGolden;
  if (!C) throw new Error("PhiOverlay needs js/phi-core.js loaded first.");
  if (!G) throw new Error("PhiOverlay needs js/golden.js loaded after js/phi-core.js.");
  const { PHI, phi } = C;
  const NS = "http://www.w3.org/2000/svg";

  const DEFAULTS = Object.freeze({ x: 0.13, y: 0.13, w: 0.74, h: 0, unit: 0, one: 0, shape: "frame", op: 60, ext: false, more: false, fliph: false, flipv: false, free: false, bx: 0.7, by: 0.45, rx: 0, ry: 0, tbx: false, tdet: false, tx: 0, ty: 0, tori: "auto",
    circles: false, rout: 3, rin: 4, tri: false, tkind: "tri", tdepth: 6, spiral: false, skind: "arcs", mirror: false, pent: false, pkind: "both", pdepth: 2, gangle: false, grot: 0, gat: "center", gkind: "both", gmirror: false, glab: true });
  // the values a state key may take, besides its type
  const ENUM = { shape: ["frame", "h", "v", "free"], tori: ["auto", "h", "v"], tkind: ["tri", "gnomon"], skind: ["arcs", "log", "both"], pkind: ["both", "pentagon", "star"], gat: ["center", "nw", "ne", "se", "sw"], gkind: ["golden", "both"] };
  const RANGE = { rout: [0, 5], rin: [0, 6], tdepth: [1, 8], pdepth: [1, 4], grot: [0, 359] };
  const UNIT_MIN = -16, UNIT_MAX = 16;   // where the 1 mark may sit, and how far the marks run either side of it, as powers of Φ (Φ¹⁶ ≈ 2207 covers a screen 8K wide)
  const KEEP = 24;                        // px of the frame that always stay inside the container
  const MINONE = 8;                       // the shortest length two points may set as the 1, px
  const MINFREE = 60;                     // the shortest a free strip is pulled, px
  const MINMARK = 6;                      // px: the nearest a mark may lie to the start of its edge
  const STRIP = 30;                       // thickness of a strip, px
  const CELL = 30, CELL_TOUCH = 44;       // a toolbar button, px (larger on a touch screen)
  const GAP = 26;                         // between the end of the measured edge and the toolbar, px
  const MARGIN = 6;                       // a strip and its toolbar keep this far inside the container
  const PAD = 34;                         // room for the labels outside a strip's long edges
  const MINLEN = 100;                     // the shortest a strip is made before its toolbar wraps to more lines
  const SCREEN_CHECK = "https://sacred-geometry.github.io/YinYangGenerator/";

  // Colors are the page's palette, named --pc-* so a host page's own custom properties can't collide.
  const LIGHT = "--pc-gold:#a8741a;--pc-gold2:#835809;--pc-one:#2f6db3;--pc-surface:#fffdf8;--pc-violet:#7a4fb0;--pc-teal:#1f7a74;--pc-focus:#2c6694;--pc-ink:#1f1c17;--pc-muted:#6b6357;--pc-line:#e2dacb;--pc-bg:#f7f3ea;--pc-ongold:#11100e";
  const DARK = "--pc-gold:#e0b35a;--pc-gold2:#e9c477;--pc-one:#86b6ec;--pc-surface:#1a1815;--pc-violet:#b89be6;--pc-teal:#6cc5bd;--pc-focus:#7db7e3;--pc-ink:#eee7d7;--pc-muted:#a69d8b;--pc-line:#36312a;--pc-bg:#11100e;--pc-ongold:#11100e";
  const CSS = `
:host{${LIGHT};--pc-serif:"Iowan Old Style","Palatino Linotype",Palatino,"URW Palladio L",P052,"Book Antiqua",Georgia,serif}
@media (prefers-color-scheme:dark){:host(:not([data-theme=light])){${DARK}}}
:host([data-theme=dark]){${DARK}}
.cv{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;-webkit-user-select:none;user-select:none}
.ov{outline:none}
.ov-fill{fill:var(--pc-gold)}
.ov-edge{fill:none;stroke:var(--pc-gold2);stroke-width:1.25}
.ov:focus-visible .ov-edge{stroke:var(--pc-focus);stroke-width:2.5}
.ov-tick{stroke:var(--pc-gold2);stroke-width:1}
.ov-tick.one{stroke:var(--pc-one);stroke-width:2}
.ov-labs{pointer-events:none}
.ov-lead{stroke:var(--pc-one);stroke-width:1}
.ov-dir{fill:none;stroke:var(--pc-one);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;opacity:.85;pointer-events:none}
.ov-lab{font:600 13px var(--pc-serif);fill:var(--pc-gold2);paint-order:stroke;stroke:var(--pc-surface);stroke-width:3px;stroke-linejoin:round}
.ov-lab.one{fill:var(--pc-one)}
.ov-ext{stroke:var(--pc-gold);stroke-width:.75;stroke-dasharray:3 4;opacity:.8}
.ov-h{fill:transparent;stroke:none}
.ov-cm{fill:none;stroke:var(--pc-gold2);stroke-width:2.5;stroke-linecap:butt;stroke-linejoin:miter;pointer-events:none}
.ov-hg:hover .ov-cm{stroke:var(--pc-focus);stroke-width:3.5}
.ov-ehit{fill:none;stroke:transparent;stroke-width:10}
.ov-ehit:hover{stroke:var(--pc-gold);stroke-opacity:.3}
.ov-pm{fill:none;stroke:var(--pc-gold2);stroke-width:4;stroke-linecap:round;opacity:.85;pointer-events:none}
.ov-pulling{fill:none;stroke:var(--pc-focus);stroke-width:3;opacity:.9;pointer-events:none}
.ov-one{fill:var(--pc-one);stroke:var(--pc-surface);stroke-width:1.5;cursor:ew-resize}
.ov-one.v{cursor:ns-resize}
.ov:not(.dragging) .ov-one:focus-visible{stroke:var(--pc-focus);stroke-width:3}
.ov-one:focus{outline:none}
.ov-hit{fill:transparent;stroke:none}
.ov-cap{font:italic 600 12px var(--pc-serif);fill:var(--pc-gold2);paint-order:stroke;stroke:var(--pc-surface);stroke-width:3px;stroke-linejoin:round;pointer-events:none}
.ov-ghost{fill:none;stroke:var(--pc-one);stroke-width:1;stroke-dasharray:2 3;pointer-events:none}
.ov-body{cursor:move}
.ov-body,.ov-h,.ov-one,.ov-hit,.ov-ehit{pointer-events:all;touch-action:none}
.pass .ov-body{pointer-events:none}
.ov-ring{fill:none;stroke:var(--pc-violet);stroke-width:1}
.ov-ring.base{stroke-width:1.6}
.ov-tri{fill:none;stroke:var(--pc-teal);stroke-width:1.2}
.ov-tri.o{stroke-width:1.7}
.ov-tfill{stroke:none;fill-opacity:.1}
.ov-tfill.tri{fill:var(--pc-teal)}
.ov-tfill.gn{fill:var(--pc-violet)}
.ov-spiral{fill:none;stroke:var(--pc-gold2);stroke-width:1.6}
.ov-log{fill:none;stroke:var(--pc-one);stroke-width:1.3}
.ov-pole{fill:var(--pc-one);stroke:var(--pc-surface);stroke-width:1}
.ov-pent{fill:none;stroke:var(--pc-teal);stroke-width:1.2}
.ov-star{fill:none;stroke:var(--pc-violet);stroke-width:1.2}
.ov-field{fill:none;stroke:var(--pc-gold);stroke-width:.9;stroke-dasharray:5 4;pointer-events:none}
.ov-gl{font:italic 600 11px var(--pc-serif);fill:var(--pc-ink);paint-order:stroke;stroke:var(--pc-surface);stroke-width:3px;stroke-linejoin:round;pointer-events:none}
.ov-gl.t{fill:var(--pc-teal)}
.ov-gl.v{fill:var(--pc-violet)}
.ov-gl.g{fill:var(--pc-gold2)}
.ov-ga{fill:none;stroke:var(--pc-gold2);stroke-width:1.4}
.ov-ga.p{stroke:var(--pc-violet);stroke-dasharray:5 3}
.ov-gah{fill:var(--pc-gold2);stroke:none}
.ov-gah.p{fill:var(--pc-violet)}
.ov-garm{fill:var(--pc-gold2);stroke:var(--pc-surface);stroke-width:1.5;cursor:grab;pointer-events:all;touch-action:none}
.ov-garm:focus{outline:none}
.ov:not(.dragging) .ov-garm:focus-visible{stroke:var(--pc-focus);stroke-width:3}
.dragging .ov-garm{cursor:grabbing}
.ov-sq{fill:none;stroke:var(--pc-gold);stroke-width:.6;opacity:.7}
.ov-tickhit{stroke:transparent;stroke-width:12;pointer-events:stroke}
.pass .ov-tickhit{pointer-events:none}
.ov-eg{outline:none}
.ov-egl{fill:none;stroke:var(--pc-focus);stroke-width:3;opacity:0;pointer-events:none}
.ov-eg:focus-visible .ov-egl{opacity:.85}
.ov-tip{font:600 12px var(--pc-serif);fill:var(--pc-ink);paint-order:stroke;stroke:var(--pc-surface);stroke-width:4px;stroke-linejoin:round;pointer-events:none}
.ui{position:absolute;inset:0;overflow:hidden;pointer-events:none;font:13px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;color:var(--pc-ink)}
.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.rail{position:absolute;display:flex;flex-wrap:wrap;pointer-events:auto;background:var(--pc-surface);border-radius:6px;box-shadow:0 0 0 1px var(--pc-gold2),0 2px 8px rgba(60,45,20,.2);touch-action:manipulation}
.rail[hidden]{display:none}
.tb{all:unset;box-sizing:border-box;position:relative;display:flex;align-items:center;justify-content:center;flex:none;color:var(--pc-gold2);font:600 17px/1 var(--pc-serif);cursor:pointer;border-radius:5px;-webkit-tap-highlight-color:transparent}
.tb svg{display:block;width:18px;height:18px}
.tb span{display:block;line-height:1}
.tb:hover{background:rgba(168,116,26,.14)}
.tb[data-on]{background:rgba(168,116,26,.18);box-shadow:inset 0 -2px 0 var(--pc-gold2)}
.tb[aria-expanded=true]{box-shadow:inset 0 0 0 1.5px var(--pc-gold2)}
.tb:focus-visible{outline:2px solid var(--pc-focus);outline-offset:-3px}
.tip{position:absolute;white-space:nowrap;background:var(--pc-ink);color:var(--pc-bg);font:500 12px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:5px 8px;border-radius:5px;pointer-events:none;opacity:0;transition:opacity .15s;z-index:3}
.tb:hover .tip,.tb:focus-visible .tip{opacity:1}
.tb[aria-expanded=true] .tip{opacity:0}
.rail[data-tip=below] .tip{top:calc(100% + 7px);left:50%;transform:translateX(-50%)}
.rail[data-tip=above] .tip{bottom:calc(100% + 7px);left:50%;transform:translateX(-50%)}
.rail[data-tip=right] .tip{left:calc(100% + 7px);top:50%;transform:translateY(-50%)}
.rail[data-tip=left] .tip{right:calc(100% + 7px);top:50%;transform:translateY(-50%)}
.tb[data-al=l] .tip{left:0;transform:none}
.tb[data-al=r] .tip{left:auto;right:0;transform:none}
.menu{position:absolute;pointer-events:auto;box-sizing:border-box;overflow:auto;background:var(--pc-surface);color:var(--pc-ink);border-radius:10px;box-shadow:0 0 0 1px var(--pc-gold2),0 6px 22px rgba(60,45,20,.25);padding:10px 12px;z-index:4}
.menu[hidden]{display:none}
.menu h3{font:600 14px/1.3 var(--pc-serif);margin:0 0 6px;color:var(--pc-gold2)}
.menu .it{margin:6px 0}
.menu label{display:flex;align-items:center;gap:8px;min-height:30px;cursor:pointer}
.menu input[type=checkbox]{width:17px;height:17px;accent-color:var(--pc-gold);margin:0}
.menu input[type=range]{flex:1;min-width:80px;accent-color:var(--pc-gold)}
.menu .cap{font-weight:600;color:var(--pc-ink);margin:0 0 3px}
.menu .chips{display:flex;flex-wrap:wrap;gap:5px}
.menu .chip{all:unset;box-sizing:border-box;min-height:30px;min-width:36px;padding:0 10px;display:inline-grid;place-items:center;border-radius:999px;border:1px solid var(--pc-line);background:var(--pc-bg);color:var(--pc-ink);font-weight:600;cursor:pointer}
.menu .chip[aria-pressed=true]{background:var(--pc-gold);border-color:var(--pc-gold);color:var(--pc-ongold)}
.menu .chip:focus-visible,.menu input:focus-visible,.menu a:focus-visible{outline:2px solid var(--pc-focus);outline-offset:2px}
.menu .note{color:var(--pc-muted);font-size:12px;margin:6px 0 0}
.menu .read{margin:0;padding:0;list-style:none;font-variant-numeric:tabular-nums}
.menu .read li{margin:2px 0}
.menu a{color:var(--pc-focus)}
@media(pointer:coarse){.menu label,.menu .chip{min-height:40px}.menu input[type=checkbox]{width:22px;height:22px}}
@media(prefers-reduced-motion:reduce){.tip{transition:none}}`;

  function el(tag, a, parent) { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // Flip: fliph starts the scale on the horizontal edges from the right, flipv on the vertical edges from the top
  const flipOn = (S, ax) => (ax === "x" ? S.fliph : S.flipv);
  function pick(s) {
    const o = {}; if (s) for (const k in DEFAULTS) if (k in s && typeof s[k] === typeof DEFAULTS[k]) o[k] = s[k];
    for (const k in ENUM) if (k in o && !ENUM[k].includes(o[k])) delete o[k];
    for (const k of ["x", "y", "w", "h", "bx", "by", "rx", "ry", "tx", "ty"]) if (k in o && !Number.isFinite(o[k])) delete o[k];
    if ("one" in o && !(Number.isFinite(o.one) && o.one >= 0)) delete o.one;
    for (const k in RANGE) if (k in o) { if (Number.isFinite(o[k])) o[k] = clamp(Math.round(o[k]), RANGE[k][0], RANGE[k][1]); else delete o[k]; }
    return o;
  }

  const n2 = (v) => Math.round(v * 100) / 100;
  const centroid = (pts) => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];

  function create(opts) {
    const o = opts || {};
    const container = o.container;
    if (!container) throw new Error("PhiOverlay.create needs a container element.");
    const S = Object.assign({}, DEFAULTS, pick(o.state));
    // I20: a fixed host covers the viewport, so its drawing size is the viewport's (without scrollbars), whatever the container is
    const viewport = () => { const d = document.documentElement; return { W: (d && d.clientWidth) || root.innerWidth, H: (d && d.clientHeight) || root.innerHeight }; };
    const size = o.size || (o.fixed ? viewport : () => ({ W: container.clientWidth, H: container.clientHeight }));
    let lg = null, gd = null, xf = null, W = 1, H = 1, drag = null, version = 0, snap = null, refocus = null, ghost = null;
    let targets = { points: [], segs: [], circles: [] };   // what a measuring click may snap to: the frame's corners, edges and marks
    const coarse = () => !!(root.matchMedia && root.matchMedia("(pointer:coarse)").matches);
    const cell = () => (coarse() ? CELL_TOUCH : CELL);
    // A free strip (shape "free") is placed by its two ends, (x, y) and (bx, by), as fractions of the container, so it can lie at any angle.
    // It is drawn exactly as a horizontal strip, in a group turned about its start (the left end, or the lower one when it stands upright),
    // so its labels read left to right and the marks, the 1, the figures and the handles all turn with it. xf is that turn while drawing.
    function ends() {
      const p1 = [S.x * W, S.y * H];
      let p2 = [S.bx * W, S.by * H];
      if (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) < 1) p2 = [p1[0] + MINFREE, p1[1]];
      const fwd = p2[0] - p1[0] > 0.5 || (Math.abs(p2[0] - p1[0]) <= 0.5 && p2[1] < p1[1]);
      const L = fwd ? p1 : p2, R = fwd ? p2 : p1, th = Math.atan2(R[1] - L[1], R[0] - L[0]);
      return { L, R, th, deg: -th * 180 / Math.PI, len: Math.hypot(R[0] - L[0], R[1] - L[1]), swapped: !fwd };
    }
    const turnOf = (e) => ({ c: Math.cos(e.th), s: Math.sin(e.th), x: e.L[0], y: e.L[1] });
    const toScreen = (x, y) => (xf ? [xf.x + (x - xf.x) * xf.c - (y - xf.y) * xf.s, xf.y + (x - xf.x) * xf.s + (y - xf.y) * xf.c] : [x, y]);
    const toLocalXY = (x, y) => (xf ? [xf.x + (x - xf.x) * xf.c + (y - xf.y) * xf.s, xf.y - (x - xf.x) * xf.s + (y - xf.y) * xf.c] : [x, y]);
    let tipKey = null, tips = {}, tg = null, menuOpen = null, nStrip = 0, gaHandle = null, edgeSel = null;   // edgeSel: the side the arrow keys pull (E picks it)
    const edgeAt = {};                      // the mark each edge's keyboard reader stands on, kept across drawings

    const host = document.createElement("div");
    host.setAttribute("data-phi-checker", "");
    // the host's own box is pinned inline with !important, so a page rule such as div{display:none} can't move or hide it
    let shown = true;
    const pin = () => { host.style.cssText = "all:initial!important;position:" + (o.fixed ? "fixed" : "absolute") + "!important;inset:0!important;display:" + (shown ? "block" : "none") + "!important;pointer-events:none!important;z-index:" + (o.fixed ? 2147483646 : 2) + "!important"; };
    pin();
    const shadow = host.attachShadow({ mode: "closed" });
    // a constructed sheet where the browser allows it; a <style> where it doesn't (some content-script worlds refuse adopted sheets)
    let adopted = false;
    if ("adoptedStyleSheets" in shadow && typeof CSSStyleSheet === "function" && "replaceSync" in CSSStyleSheet.prototype) {
      try { const sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); shadow.adoptedStyleSheets = [sheet]; adopted = true; } catch (e) { adopted = false; }
    }
    if (!adopted) { const st = document.createElement("style"); st.textContent = CSS; shadow.appendChild(st); }
    const svg = el("svg", { class: "cv" }, shadow);
    const g = el("g", { class: "ov", tabindex: "0", role: "group", "aria-roledescription": "measuring frame" }, svg);
    const ui = document.createElement("div"); ui.className = "ui"; shadow.appendChild(ui);
    container.appendChild(host);

    // ---------- geometry ----------
    // A strip is its measured length plus a toolbar at its end. The toolbar wraps to 2 or 3 lines when the container is short,
    // and the length is held to what fits (I9: a vertical strip no longer runs past the bottom).
    // A strip whose toolbar was dragged away (tdet) keeps nothing back for it: it may run the full width or height of the container.
    function layout() {
      if (S.shape === "free") {      // a free strip's toolbar lies as a row or a column, whichever the strip is nearer to, and holds nothing back
        const e = ends(), c = cell(), rh = S.tori === "auto" ? Math.abs(Math.cos(e.th)) >= Math.abs(Math.sin(e.th)) : S.tori === "h";
        let L = 1; while (L < 3 && Math.ceil(nStrip / L) * c > (rh ? W : H) - 2 * MARGIN) L++;
        return { L, rhoriz: rh, rail: Math.ceil(nStrip / L) * c, c, avail: Math.max(40, W - 2 * MARGIN), res: 0, len: e.len };
      }
      const horiz = S.shape === "h", A = (horiz ? W : H - 12) - 2 * MARGIN, c = cell();   // a vertical strip also leaves 12 px above its top end for the label and handle
      let L = 1;
      if (S.tdet) {          // a toolbar that was dragged away may lie as a row or a column, whichever way the strip lies (tori "auto")
        const rh = S.tori === "auto" ? horiz : S.tori === "h";
        while (L < 3 && Math.ceil(nStrip / L) * c > (rh ? W : H) - 2 * MARGIN) L++;
        return { L, rhoriz: rh, rail: Math.ceil(nStrip / L) * c, c, avail: Math.max(40, A), res: 0, len: clamp(S.w * W, Math.min(60, A), Math.max(40, A)) };
      }
      while (L < 3 && A - Math.ceil(nStrip / L) * c - GAP < MINLEN) L++;
      const rail = Math.ceil(nStrip / L) * c, avail = Math.max(40, A - rail - GAP);
      return { L, rhoriz: horiz, rail, c, avail, res: rail + GAP, len: clamp(S.w * W, Math.min(60, avail), avail) };
    }
    function frame() {
      const x = S.x * W, y = S.y * H, w = S.w * W;
      if (S.shape === "free") { const e = ends(); return { x: e.L[0], y: e.L[1] - STRIP / 2, w: e.len, h: STRIP, free: true, deg: e.deg, ends: e }; }   // x, y: the unturned strip, its start at the left
      if (S.shape === "h") return { x, y, w: layout().len, h: STRIP };
      if (S.shape === "v") return { x, y, w: STRIP, h: layout().len };
      return { x, y, w, h: S.h ? S.h * H : w / PHI };
    }
    // the unit (the length called 1) in px: the frame's short side, or φ of a strip's length, times Φ^unit
    // A 1 set by two points (S.one > 0) is a length of its own instead: it stays as it is while the frame or strip is moved, pulled or turned.
    // It is kept in px over a page or a screen (fixed), and as a fraction of the container's width where the drawing scales with it.
    const oneScale = () => (o.fixed ? 1 : W);
    const unitBase = (f) => (S.one > 0 ? S.one * oneScale() : S.shape === "frame" ? Math.min(f.w, f.h) : (S.shape === "v" ? f.h : f.w) * phi);
    const unitPx = (f) => unitBase(f) * C.value(S.unit);
    // The 1 slides along the primary edge (the top of a frame or horizontal strip, the left of a vertical strip) and snaps to its marks,
    // so it may sit at any power whose mark lies on that edge: at least MINMARK px from the start and no further than the edge's end.
    function unitRange(f) {
      const base = unitBase(f), len = S.shape === "v" ? f.h : f.w;
      let lo = UNIT_MAX, hi = UNIT_MIN;
      for (let n = UNIT_MIN; n <= UNIT_MAX; n++) { const d = base * C.value(n); if (d >= MINMARK && d <= len + 0.5) { if (n < lo) lo = n; if (n > hi) hi = n; } }
      return lo > hi ? [0, 0] : [lo, hi];
    }
    // (a 1 set by two points may be longer than the edge: it keeps its length, and the edge shows the smaller marks)
    const fitUnit = () => { const r = S.one > 0 ? [UNIT_MIN, UNIT_MAX] : unitRange(frame()); S.unit = clamp(Math.round(S.unit), r[0], r[1]); };
    // keep at least KEEP px of the frame inside the container
    function keepIn() {
      if (S.shape === "free") { keepFree(); return; }
      const f = frame();
      if (S.shape === "frame") {
        S.x = clamp(f.x, KEEP - f.w, W - KEEP) / W;
        S.y = clamp(f.y, KEEP - f.h, H - KEEP) / H;
        return;
      }
      // a strip stays whole inside the container: its measured length, its toolbar and the room for its labels
      const l = layout(), horiz = S.shape === "h", cross = S.tdet ? STRIP : Math.max(STRIP, l.L * l.c);
      const bw = horiz ? f.w + l.res : cross, bh = horiz ? cross : f.h + l.res;
      const px = horiz ? MARGIN : MARGIN + PAD, py = horiz ? MARGIN + PAD : MARGIN + 12;
      S.x = clamp(f.x, px, Math.max(px, W - px - bw)) / W;
      S.y = clamp(f.y, py, Math.max(py, H - py - bh)) / H;
    }

    // a free strip stays whole inside the container (both ends, FREEIN px in): too long, it is shortened about its middle; else moved in
    // (a strip laid between two chosen points may reach the container's sides, so that it stays on them)
    const FREEIN = 14;
    function keepFree() {
      const in_ = S.one > 0 ? 0 : FREEIN;
      const e = ends(); let a = e.swapped ? e.R : e.L, b = e.swapped ? e.L : e.R;
      const dx = b[0] - a[0], dy = b[1] - a[1], kx = Math.abs(dx) > W - 2 * in_ ? (W - 2 * in_) / Math.abs(dx) : 1, ky = Math.abs(dy) > H - 2 * in_ ? (H - 2 * in_) / Math.abs(dy) : 1, k = Math.min(kx, ky);
      if (k < 1) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; a = [mx - dx * k / 2, my - dy * k / 2]; b = [mx + dx * k / 2, my + dy * k / 2]; }
      const sx = clamp(0, in_ - Math.min(a[0], b[0]), W - in_ - Math.max(a[0], b[0])) , sy = clamp(0, in_ - Math.min(a[1], b[1]), H - in_ - Math.max(a[1], b[1]));
      S.x = (a[0] + sx) / W; S.y = (a[1] + sy) / H; S.bx = (b[0] + sx) / W; S.by = (b[1] + sy) / H;
    }
    // Set the 1 with two points: a free strip starts at a, its 1 mark lies on b, and the marks go on by Φ beyond b and by φ back toward a,
    // as far as Φ³ or the container's side. Where Φ has no room beyond b but has beyond a, the strip runs from b through a instead.
    function setOne(a, b) {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!(d >= MINONE)) return { ok: false, px: d, min: MINONE };
      if (!shown) show();
      const ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
      const room = (p, x, y) => Math.min(x > 1e-9 ? (W - FREEIN - p[0]) / x : x < -1e-9 ? (FREEIN - p[0]) / x : Infinity, y > 1e-9 ? (H - FREEIN - p[1]) / y : y < -1e-9 ? (FREEIN - p[1]) / y : Infinity);
      const ra = room(a, ux, uy), rb = room(b, -ux, -uy), back = ra < d * PHI && rb >= d * PHI;
      const p = back ? b : a, k = back ? -1 : 1, len = Math.max(d, Math.min(Math.max(d * C.value(3) + 1, 180), back ? rb : ra));
      Object.assign(S, { shape: "free", one: d / oneScale(), unit: 0, more: true, x: p[0] / W, y: p[1] / H, bx: (p[0] + k * ux * len) / W, by: (p[1] + k * uy * len) / H });
      S.fliph = ends().swapped;      // the scale starts at the strip's first point, whichever way it lies
      for (const e in edgeAt) delete edgeAt[e];
      render(); refreshUI(); commit(); say("The 1 is set to " + d.toFixed(1) + " pixels.");
      return { ok: true, px: d, back };
    }
    const freeOne = () => { set({ one: 0, unit: 0, fliph: false }); say("The 1 follows the " + (S.shape === "frame" ? "frame" : "strip") + " again."); };
    // The golden field: the golden rectangle the circles, triangles, spiral and pentagon are drawn on. A golden frame is its own field.
    // A freed frame gets the largest golden rectangle inside it (I7), and a strip gets a golden cell on its measured edge, as long as the
    // strip and on the side with more room (I19), so none of these ever needs the frame back.
    function field(f) {
      if (S.shape === "frame") return G.goldenIn(f);
      const horiz = S.shape !== "v", t = (horiz ? f.w : f.h) * phi;
      if (S.shape === "free") return { x: f.x, y: f.y + f.h, w: f.w, h: t };   // below the strip as it lies, turning with it
      if (horiz) { const below = H - (f.y + f.h), r = below >= t || below >= f.y ? f.y + f.h : f.y - t; return { x: f.x, y: r, w: f.w, h: t }; }
      const right = W - (f.x + f.w), r = right >= t || right >= f.x ? f.x + f.w : f.x - t;
      return { x: r, y: f.y, w: t, h: f.h };
    }
    // Draws the figures that are on and notes their snap targets; returns the labels, to be drawn above the frame.
    function figures(f) {
      const L = [], fd = field(f), own = S.shape === "frame" && G.isGolden(f) && fd.w === f.w && fd.h === f.h;
      const any = S.circles || S.tri || S.spiral || S.pent || S.gangle, tp = (x, y, label) => targets.points.push({ x, y, label }), ts = (a, b, label) => targets.segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], label });
      const line = (a, b, cls) => el("line", { x1: n2(a[0]), y1: n2(a[1]), x2: n2(b[0]), y2: n2(b[1]), class: cls }, gd);
      const poly = (pts, cls) => el("path", { d: "M" + pts.map((p) => n2(p[0]) + " " + n2(p[1])).join("L") + "Z", class: cls }, gd);
      if (any && !own) {
        el("rect", { x: n2(fd.x), y: n2(fd.y), width: n2(fd.w), height: n2(fd.h), class: "ov-field" }, gd);
        for (const [x, y] of [[fd.x, fd.y], [fd.x + fd.w, fd.y], [fd.x + fd.w, fd.y + fd.h], [fd.x, fd.y + fd.h]]) tp(x, y, "golden field corner");
        if (S.glab && fd.w > 90) L.push({ x: fd.x + 8, y: fd.y + 15, a: "start", t: S.shape === "frame" ? "golden rectangle inside the frame" : "golden cell of the strip" });
      }
      if (S.circles) {
        const cx = fd.x + fd.w / 2, cy = fd.y + fd.h / 2, r0 = Math.min(fd.w, fd.h) / 2; let lastR = 0;
        for (const q of G.rings(r0, S.rout, S.rin)) {
          if (!(q.r > 2 && q.r < Math.max(W, H) * 1.2)) continue;
          el("circle", { cx: n2(cx), cy: n2(cy), r: n2(q.r), class: "ov-ring" + (q.n === 0 ? " base" : "") }, gd);
          targets.circles.push({ cx, cy, r: q.r, label: "golden circle " + q.label });
          const lx = cx + q.r * Math.SQRT1_2, ly = cy - q.r * Math.SQRT1_2;
          if (S.glab && q.r - lastR >= 14 && lx > 8 && lx < W - 8 && ly > 14 && ly < H - 6) { L.push({ x: lx + 3, y: ly - 3, a: "start", t: q.label, c: "v" }); lastR = q.r; }
        }
        tp(cx, cy, "center of the circles");
      }
      if (S.tri) {
        const tr = G.triangles(fd, S.tkind, S.tdepth), name = S.tkind === "gnomon" ? "gnomon" : "triangle";
        for (const q of tr.pieces) poly(q.pts, "ov-tfill " + (q.kind === "tri" ? "tri" : "gn"));
        poly(tr.outline, "ov-tri o");
        for (const c of tr.cuts) { line(c[0], c[1], "ov-tri"); tp(c[1][0], c[1][1], "cut point of the " + name); ts(c[0], c[1], "cut of the " + name); }
        tr.outline.forEach((p, i) => { const q = tr.outline[(i + 1) % 3]; tp(p[0], p[1], (i === 0 ? "apex" : "base corner") + " of the " + name); ts(p, q, "side of the " + name); });
        if (S.glab && tr.k * 0.55 > 38) { const m = centroid(tr.outline); tr.outline.forEach((p, i) => { const d = Math.hypot(m[0] - p[0], m[1] - p[1]) || 1, w = Math.min(30, d * 0.45); L.push({ x: p[0] + (m[0] - p[0]) / d * w, y: p[1] + (m[1] - p[1]) / d * w + 4, t: tr.angles[i] + "°", c: "t" }); }); }
      }
      if (S.spiral) {
        const arcs = S.skind !== "log", log = S.skind !== "arcs", sp = G.spiral(fd, { mirror: S.mirror, log });
        if (arcs) {
          for (const q of sp.squares) line(q[0], q[1], "ov-sq");
          const a = sp.arcs; let d = "M" + n2(a[0].from[0]) + " " + n2(a[0].from[1]);
          for (const q of a) d += "A" + n2(q.r) + " " + n2(q.r) + " 0 0 " + q.sweep + " " + n2(q.to[0]) + " " + n2(q.to[1]);
          el("path", { d, class: "ov-spiral" }, gd);
          sp.joins.forEach((p, i) => tp(p[0], p[1], "spiral corner " + (i + 1)));
        }
        if (log) el("path", { d: "M" + sp.log.map((p) => n2(p[0]) + " " + n2(p[1])).join("L"), class: "ov-log" }, gd);
        el("circle", { cx: n2(sp.pole[0]), cy: n2(sp.pole[1]), r: 3, class: "ov-pole" }, gd);
        tp(sp.pole[0], sp.pole[1], "pole of the spiral");
        if (S.glab && fd.w > 90) L.push({ x: sp.pole[0] + 7, y: sp.pole[1] - 6, a: "start", t: "pole", c: "" });
      }
      if (S.pent) {
        const pg = G.pentagon(fd, S.pdepth);
        pg.levels.forEach((lv, i) => {
          const v = lv.verts, nm = i === 0 ? "" : " (inner " + i + ")";
          if (S.pkind !== "star") { poly(v, "ov-pent"); v.forEach((p, j) => ts(p, v[(j + 1) % 5], "pentagon side" + nm)); }
          if (S.pkind !== "pentagon") { el("path", { d: "M" + [0, 2, 4, 1, 3].map((j) => n2(v[j][0]) + " " + n2(v[j][1])).join("L") + "Z", class: "ov-star" }, gd); v.forEach((p, j) => ts(p, v[(j + 2) % 5], "pentagram line" + nm)); }
          v.forEach((p) => tp(p[0], p[1], (S.pkind === "star" ? "pentagram" : "pentagon") + " corner" + nm));
        });
        if (S.glab && pg.R > 50) {
          // the side is 1 and the diagonal Φ; a corner of the pentagon is 108° and a tip of the pentagram 36°
          const v = pg.levels[0].verts, toward = (p, k) => { const d = Math.hypot(pg.cx - p[0], pg.cy - p[1]) || 1; return [p[0] + (pg.cx - p[0]) / d * k, p[1] + (pg.cy - p[1]) / d * k + 4]; };
          if (S.pkind !== "star") {
            const m = [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2], o = toward(m, -10), c = toward(v[1], 26);
            L.push({ x: o[0], y: o[1] - 4, t: "1", c: "t" }); if (pg.R > 80) L.push({ x: c[0], y: c[1], t: "108°", c: "t" });
          }
          if (S.pkind !== "pentagon") {
            const m = [(v[0][0] + v[2][0]) / 2, (v[0][1] + v[2][1]) / 2], o = toward(m, 0), c = toward(v[0], 24);
            L.push({ x: o[0] + 8, y: o[1] - 6, a: "start", t: "Φ", c: "v" }); if (pg.R > 80) L.push({ x: c[0], y: c[1], t: "36°", c: "v" });
          }
        }
      }
      gaHandle = null;
      if (S.gangle) goldenAngle(fd, L, tp, ts);
      return L;
    }

    // The golden angle laid on the field: a vertex at the field's center or a corner, arm 1 turned grot° clockwise from straight up, arm 2 turned
    // 360°/Φ² = 137.51° clockwise from it (counterclockwise in the mirror view), a clockwise arc between them and, for "both", the partner arc
    // 360°/Φ = 222.49° running on to arm 1 again. It lies on the field, so it moves, resizes and (when the frame is freed) follows with the frame.
    function goldenAngle(fd, L, tp, ts) {
      const GA = C.goldenAngle(), mir = S.gmirror ? -1 : 1, centered = S.gat === "center";
      const vx = centered ? fd.x + fd.w / 2 : S.gat === "nw" || S.gat === "sw" ? fd.x : fd.x + fd.w, vy = centered ? fd.y + fd.h / 2 : S.gat === "nw" || S.gat === "ne" ? fd.y : fd.y + fd.h;
      const len = Math.min(fd.w, fd.h) * (centered ? 0.5 : 1), t0 = (S.grot - 90) * Math.PI / 180, t1 = t0 + mir * GA.rad;
      const at = (t, k) => [vx + Math.cos(t) * k, vy + Math.sin(t) * k], sweep = mir > 0 ? 1 : 0;
      const e0 = at(t0, len), e1 = at(t1, len);
      el("line", { x1: n2(vx), y1: n2(vy), x2: n2(e0[0]), y2: n2(e0[1]), class: "ov-ga" }, gd);
      el("line", { x1: n2(vx), y1: n2(vy), x2: n2(e1[0]), y2: n2(e1[1]), class: "ov-ga" }, gd);
      // an arc from direction ta turning by da radians (clockwise when sign is 1), with a small arrowhead at its end
      const arc = (ta, da, sign, r, cls) => {
        const a = at(ta, r), b = at(ta + sign * da, r);
        el("path", { d: `M${n2(a[0])} ${n2(a[1])}A${n2(r)} ${n2(r)} 0 ${da > Math.PI ? 1 : 0} ${sign > 0 ? 1 : 0} ${n2(b[0])} ${n2(b[1])}`, class: "ov-ga" + cls }, gd);
        const tan = ta + sign * da + sign * Math.PI / 2, hs = 6, bx = b[0], by = b[1];
        const p1 = [bx - Math.cos(tan) * hs + Math.cos(tan + Math.PI / 2) * hs * 0.45, by - Math.sin(tan) * hs + Math.sin(tan + Math.PI / 2) * hs * 0.45];
        const p2 = [bx - Math.cos(tan) * hs - Math.cos(tan + Math.PI / 2) * hs * 0.45, by - Math.sin(tan) * hs - Math.sin(tan + Math.PI / 2) * hs * 0.45];
        el("path", { d: `M${n2(bx)} ${n2(by)}L${n2(p1[0])} ${n2(p1[1])}L${n2(p2[0])} ${n2(p2[1])}Z`, class: "ov-gah" + cls }, gd);
      };
      const r1 = len * 0.5, r2 = len * 0.34;
      arc(t0, GA.rad, mir, r1, "");
      if (S.gkind === "both") arc(t1, GA.partner.rad, mir, r2, " p");
      if (S.glab) {
        const lab = (tm, r, txt, c) => { const q = at(tm, r); L.push({ x: q[0], y: q[1] + 4, t: txt, c }); };
        if (r1 > 26) lab(t0 + mir * GA.rad / 2, r1 + 15, GA.deg.toFixed(2) + "° = 360°/Φ²", "g");
        if (S.gkind === "both" && r2 > 20) lab(t1 + mir * GA.partner.rad / 2, r2 - 12, GA.partner.deg.toFixed(2) + "° = 360°/Φ", "v");
      }
      tp(vx, vy, "vertex of the golden angle"); tp(e0[0], e0[1], "end of arm 1, golden angle"); tp(e1[0], e1[1], "end of arm 2, golden angle");
      ts([vx, vy], e0, "arm 1 of the golden angle"); ts([vx, vy], e1, "arm 2 of the golden angle");
      gaHandle = { x: e0[0], y: e0[1], vx, vy };
    }

    // marks along a side: from (x0, y0) in direction (dx, dy), edge length len, outward normal (nx, ny); id and name say which edge
    function sideMarks(x0, y0, dx, dy, len, nx, ny, u, handle, id, name) {
      // Flip: the scale starts from the other end of the edge and runs back the way it came (the smallest marks nearest that end);
      // fliph does this to the horizontal edges, flipv to the vertical ones
      if (dx ? S.fliph : S.flipv) { x0 += dx * len; y0 += dy * len; dx = -dx; dy = -dy; }
      const from = dx > 0 ? "left" : dx < 0 ? "right" : dy > 0 ? "top" : "bottom";
      const lo = S.more ? UNIT_MIN : -2, hi = S.more ? UNIT_MAX : 1;
      const list = C.marks(u, len, lo, hi, MINMARK);
      // I13: a label is drawn only where it clears the ones already placed (the 1 first, then the nearest powers); every tick stays
      const gap = dx ? 30 : 16, placed = [], show = new Set();
      for (const m of list.slice().sort((a, b) => Math.abs(a.n) - Math.abs(b.n) || b.n - a.n)) {
        if (placed.every((d) => Math.abs(d - m.d) >= gap)) { placed.push(m.d); show.add(m.n); }
      }
      const reads = [];
      for (const m of list) {
        const px = x0 + dx * m.d, py = y0 + dy * m.d, one = m.n === 0, t = one ? 11 : 7, key = id + ":" + m.n;
        // Extend phi marks: only the measured edge (where the 1 slides) runs on, square to it, across the whole drawing
        if (S.ext && handle) el("line", { x1: nx ? 0 : px, y1: ny ? 0 : py, x2: nx ? W : px, y2: ny ? H : py, class: "ov-ext" }, gd);
        el("line", { x1: px, y1: py, x2: px + nx * t, y2: py + ny * t, class: "ov-tick" + (one ? " one" : "") }, gd);
        // I16: every tick, labeled or skipped, tells what it is on hover; the edge's reader below does the same from the keyboard
        const txt = m.label + (one ? "" : " = " + C.value(m.n).toFixed(4)) + " · " + m.d.toFixed(1) + " px";
        tips[key] = { x: px, y: py, nx, ny, t, text: txt };
        targets.points.push({ x: px, y: py, label: m.label + " mark, " + name + " edge" });
        reads.push({ key, say: C.spoken(m.n) + ", " + m.d.toFixed(1) + " pixels from the " + from + " end of the " + name + " edge" + (one ? "" : ", " + C.value(m.n).toFixed(4) + " times the 1") });
        el("line", { x1: px, y1: py, x2: px + nx * (t + 12), y2: py + ny * (t + 12), class: "ov-tickhit", "data-tip": key }, gd);
        if (!show.has(m.n)) continue;
        // a 1 whose handle stepped out from the edge (I14) has its label beyond the handle, not under it
        const near = one && handle && Math.min(m.d, len - m.d) < 20, lo9 = near ? 29 : t + 9;
        const tx = el("text", { x: px + nx * lo9, y: py + ny * lo9 + 4, "text-anchor": nx < 0 ? "end" : nx > 0 ? "start" : "middle", class: "ov-lab" + (one ? " one" : "") }, lg);
        tx.textContent = m.label;
        if (one && handle) {
          const ax = dy ? "y" : "x", way = dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up";
          // a small arrow just inside the edge, beside the 1, points the way the marks grow (away from where the scale starts)
          { const cx = px - nx * 15, cy = py - ny * 15, qx = -dy, qy = dx;
            el("path", { d: "M" + n2(cx - dx * 3 + qx * 3.5) + " " + n2(cy - dy * 3 + qy * 3.5) + "L" + n2(cx + dx * 4) + " " + n2(cy + dy * 4) + "L" + n2(cx - dx * 3 - qx * 3.5) + " " + n2(cy - dy * 3 - qy * 3.5), class: "ov-dir" }, gd); }
          // I14: within reach of a corner handle the 1's handle steps out from the edge on a short lead, so both stay reachable
          if (near) { el("line", { x1: px, y1: py, x2: px + nx * 16, y2: py + ny * 16, class: "ov-lead" }, gd); }
          const hx = near ? px + nx * 16 : px, hy = near ? py + ny * 16 : py;
          if (coarse()) el("circle", { cx: hx, cy: hy, r: 22, class: "ov-hit", "data-h": "one", "data-ax": ax }, gd);   // a finger-sized target (I12)
          const hd = el("circle", { cx: hx, cy: hy, r: 7, class: "ov-one" + (dy ? " v" : ""), "data-h": "one", "data-ax": ax, tabindex: "0", role: "slider",
            "aria-label": "The 1 mark, " + (dy ? "left" : "top") + " edge", "aria-orientation": dy ? "vertical" : "horizontal",
            "aria-valuemin": unitRange(frame())[0], "aria-valuemax": unitRange(frame())[1], "aria-valuenow": S.unit, "aria-valuetext": (S.one > 0 ? "1 set to " : "1 at " + C.spoken(S.unit) + ", ") + u.toFixed(1) + " px. Larger marks lie toward the " + way + ". [ and ] or the arrow keys step it." }, gd);
          if (refocus === ax) { refocus = null; hd.focus({ preventScroll: true }); }
        }
      }
      if (!reads.length) return;
      // the edge's reader: one tab stop per edge; the arrows step through its marks, showing each one's text and speaking it
      const eg = el("g", { class: "ov-eg", tabindex: "0", role: "group", "aria-roledescription": "mark reader", "data-edge": id,
        "aria-label": "Marks on the " + name + " edge: " + list.map((m) => m.label).join(", ") + ". Arrow keys step through them, starting from the " + from + " end, and read each." }, gd);
      el("line", { x1: x0, y1: y0, x2: x0 + dx * len, y2: y0 + dy * len, class: "ov-egl" }, eg);
      eg.addEventListener("keydown", (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        // the arrows follow the screen: the one pointing along the edge from its start goes to the next mark, the opposite one back
        // (on a horizontal edge Up and Down step too, Down onward; on a vertical edge Left and Right, Right onward)
        const k = e.key, ahead = dx ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : (dy > 0 ? "ArrowDown" : "ArrowUp"), behind = dx ? (dx > 0 ? "ArrowLeft" : "ArrowRight") : (dy > 0 ? "ArrowUp" : "ArrowDown");
        const fwd = k === ahead || (dx ? k === "ArrowDown" : k === "ArrowRight"), back = k === behind || (dx ? k === "ArrowUp" : k === "ArrowLeft");
        if (!(fwd || back || k === "Home" || k === "End")) return;
        e.preventDefault(); e.stopPropagation();
        let i = edgeAt[id] === undefined ? -1 : edgeAt[id];
        i = k === "Home" ? 0 : k === "End" ? reads.length - 1 : clamp(i + (fwd ? 1 : -1), 0, reads.length - 1);
        edgeAt[id] = i; tipKey = reads[i].key; showTip(); say(reads[i].say);
      });
      eg.addEventListener("focus", () => { if (edgeAt[id] !== undefined && reads[edgeAt[id]]) { tipKey = reads[edgeAt[id]].key; showTip(); } });
      eg.addEventListener("blur", () => { tipKey = null; showTip(); });
    }
    // the small text that names a tick, drawn outside the edge (inside if that would leave the container)
    function showTip() {
      if (!tg) return;
      tg.replaceChildren();
      const d = tipKey && tips[tipKey]; if (!d) return;
      const tx = el("text", { x: 0, y: 0, class: "ov-tip" }, tg); tx.textContent = d.text;
      let wide = d.text.length * 6.6 + 8; try { wide = tx.getBBox().width + 8; } catch (_) { /* not laid out yet: keep the estimate */ }
      const o = d.t + 30; let x = d.x + d.nx * o, y = d.y + d.ny * o + 4, a = "middle";
      if (d.nx) {
        x = d.x + d.nx * (d.t + 8); a = d.nx < 0 ? "end" : "start"; y = d.y + 4;
        if (x - (a === "end" ? wide : 0) < 4 || x + (a === "start" ? wide : 0) > W - 4) { x = d.x - d.nx * 10; a = d.nx < 0 ? "start" : "end"; }
      } else { if (y < 14 || y > H - 8) y = d.y - d.ny * (d.t + 14) + 4; x = clamp(x, wide / 2 + 4, Math.max(wide / 2 + 4, W - wide / 2 - 4)); }
      tx.setAttribute("x", x); tx.setAttribute("y", y); tx.setAttribute("text-anchor", a);
    }
    function say(text) { sr.textContent = ""; sr.textContent = text; }

    function label() {
      const what = S.shape === "frame" ? (S.h ? "Freed frame" : "Golden rectangle frame") : "Strip";
      return what + ", marked " + (S.one > 0 ? "with the 1 set to " + unitPx(frame()).toFixed(1) + " pixels" : S.unit === 0 ? "with the 1 on the short side" : "with the 1 at " + C.spoken(S.unit)) +
        ". Drag to move, pull a " + (S.shape === "frame" ? "corner or an edge" : "end") + (S.shape === "free" ? " to put it at any angle (Shift snaps to 15 degrees)" : " to resize") + (S.shape === "frame" ? " (Shift frees the golden shape)" : "") +
        ". Arrow keys move it, Shift with arrows moves further, plus and minus resize, [ and ] step the 1 along the scale, F flips the scale to start from the other end, M " + (S.shape === "frame" ? "minimizes it to a strip" : "brings the frame back") + ", E picks an edge and then the arrow keys pull it, Escape hides it." +
        " Lengths are in CSS pixels, which browser zoom and the screen change; ratios between marks do not.";
    }

    const labelOpacity = () => (0.3 + 0.7 * S.op / 100).toFixed(3);
    // ---------- drawing ----------
    function render() {
      const s = size(); W = Math.max(1, s.W); H = Math.max(1, s.H);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      // I21: a drawing replaces the marks, so note which edge reader or 1 mark has focus and give it back afterward
      const act = shadow.activeElement, keep = act && g.contains(act) && act !== g ? (act.getAttribute("data-edge") ? "[data-edge=" + act.getAttribute("data-edge") + "]" : act.getAttribute("data-ax") ? ".ov-one[data-ax=" + act.getAttribute("data-ax") + "]" : null) : null;
      g.replaceChildren();
      targets = { points: [], segs: [], circles: [] };
      if (S.shape !== "frame") keepIn();     // a strip stays whole inside the container, after a resize or a change of shape too
      fitUnit();
      const f = frame(), u = unitPx(f), cx = f.x + f.w / 2, cy = f.y + f.h / 2;
      tips = {};
      // a free strip is drawn as a horizontal one in a group turned about its start; the snap targets are turned back to the screen below
      xf = S.shape === "free" ? turnOf(f.ends) : null;
      gd = xf ? el("g", { class: "ov-turn", transform: "rotate(" + n2(f.ends.th * 180 / Math.PI) + " " + n2(xf.x) + " " + n2(xf.y) + ")" }, g) : g;
      // golden overlays first, under the frame, on the golden field: the frame itself when it is golden
      const figLabels = figures(f);
      // the frame; opacity softens the fill and the labels, never the lines
      lg = el("g", { class: "ov-labs", opacity: labelOpacity() }, gd);
      el("rect", { x: f.x, y: f.y, width: f.w, height: f.h, class: "ov-fill ov-body", "fill-opacity": (S.op / 100 * 0.4).toFixed(3), "data-h": "move" }, gd);
      el("rect", { x: f.x, y: f.y, width: f.w, height: f.h, class: "ov-edge" }, gd);
      const fc = [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]], what = S.shape === "frame" ? "frame" : "strip";
      fc.forEach((p, i) => { const q = fc[(i + 1) % 4]; targets.points.push({ x: p[0], y: p[1], label: what + " corner" }); targets.segs.push({ x1: p[0], y1: p[1], x2: q[0], y2: q[1], label: what + " edge" }); });
      // pull zones sit under the marks, so a 1 handle on an edge is still the one grabbed
      const cur = { n: "ns", s: "ns", e: "ew", w: "ew", nw: "nwse", se: "nwse", ne: "nesw", sw: "nesw" };
      const pulls = S.shape === "frame" ? [["n", f.x, f.y, f.x + f.w, f.y], ["e", f.x + f.w, f.y, f.x + f.w, f.y + f.h], ["s", f.x, f.y + f.h, f.x + f.w, f.y + f.h], ["w", f.x, f.y, f.x, f.y + f.h]]
        : S.shape !== "v" ? [["e", f.x + f.w, f.y, f.x + f.w, f.y + f.h], ["w", f.x, f.y, f.x, f.y + f.h]] : [["n", f.x, f.y, f.x + f.w, f.y], ["s", f.x, f.y + f.h, f.x + f.w, f.y + f.h]];
      for (const [k, x1, y1, x2, y2] of pulls) {
        const a = { x1, y1, x2, y2, class: "ov-ehit", "data-h": k, style: S.shape === "free" ? "cursor:move" : "cursor:" + cur[k] + "-resize" };
        if (S.shape === "frame") { const sx = Math.sign(x2 - x1), sy = Math.sign(y2 - y1), r = Math.min(8, (Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 4); a.x1 = x1 + sx * r; a.y1 = y1 + sy * r; a.x2 = x2 - sx * r; a.y2 = y2 - sy * r; }
        if (coarse()) a.style += ";stroke-width:26";
        el("line", a, gd);
      }
      // a touch screen has no hover to show a pull zone, so each one carries a small grip at its middle (when the side is long enough)
      if (coarse()) for (const [, x1, y1, x2, y2] of pulls) {
        const len = Math.hypot(x2 - x1, y2 - y1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ux = (x2 - x1) / len, uy = (y2 - y1) / len, hl = Math.min(10, len / 4);
        if (len >= 40) el("line", { x1: n2(mx - ux * hl), y1: n2(my - uy * hl), x2: n2(mx + ux * hl), y2: n2(my + uy * hl), class: "ov-pm" }, gd);
      }
      if (edgeSel && !sidesOf().includes(edgeSel)) edgeSel = null;
      const sel = edgeSel && pulls.find((q) => q[0] === edgeSel);
      if (sel) el("line", { x1: sel[1], y1: sel[2], x2: sel[3], y2: sel[4], class: "ov-pulling" }, gd);
      if (S.shape === "frame") {
        // the golden cut: the square off the left and the smaller golden rectangle beside it
        // (a freed frame has the same square, but its side is a golden cut only while the frame is golden, so it is named for what it is)
        if (f.w >= f.h) { el("line", { x1: f.x + f.h, y1: f.y, x2: f.x + f.h, y2: f.y + f.h, class: "ov-sq" }, gd); targets.segs.push({ x1: f.x + f.h, y1: f.y, x2: f.x + f.h, y2: f.y + f.h, label: G.isGolden(f) ? "golden cut" : "side of the square" }); }
        sideMarks(f.x, f.y, 1, 0, f.w, 0, -1, u, true, "top", "top");                    // top, left to right
        sideMarks(f.x + f.w, f.y, 0, 1, f.h, 1, 0, u, false, "right", "right");          // right, top to bottom
        sideMarks(f.x + f.w, f.y + f.h, -1, 0, f.w, 0, 1, u, false, "bottom", "bottom"); // bottom, right to left
        sideMarks(f.x, f.y + f.h, 0, -1, f.h, -1, 0, u, true, "left", "left");           // left, bottom to top
      } else if (S.shape !== "v") { sideMarks(f.x, f.y, 1, 0, f.w, 0, -1, u, true, "top", "top"); sideMarks(f.x, f.y + f.h, 1, 0, f.w, 0, 1, u, false, "bottom", "bottom"); }
      else { sideMarks(f.x, f.y + f.h, 0, -1, f.h, -1, 0, u, true, "left", "left"); sideMarks(f.x + f.w, f.y + f.h, 0, -1, f.h, 1, 0, u, false, "right", "right"); }
      // the scale's name, when the steps are expanded
      if (S.more && f.w > 150 && f.h > 44) { const cap = el("text", { x: f.x + 10, y: f.y + 18, class: "ov-cap" }, lg); cap.textContent = S.one > 0 ? "Powers of φ · 1 = " + u.toFixed(1) + " px" : "Powers of φ · 1 at " + C.label(S.unit); }
      if (figLabels.length) { const fl = el("g", { class: "ov-fl" }, gd); for (const q of figLabels) { const t = el("text", { x: n2(q.x), y: n2(q.y), "text-anchor": q.a || "middle", class: "ov-gl" + (q.c ? " " + q.c : "") }, fl); t.textContent = q.t; } }
      // Handles (D10): nothing is drawn over the start of a mark. A corner shows two short marks along its edges and has a transparent target;
      // each edge of a frame is a transparent pull zone (hover shows it), so the frame can be pulled from any side. A strip is pulled from either
      // end: the right or left end of a horizontal strip, the top or bottom end of a vertical one.
      const cn = [[f.x, f.y, "nw", 1, 1], [f.x + f.w, f.y, "ne", -1, 1], [f.x + f.w, f.y + f.h, "se", -1, -1], [f.x, f.y + f.h, "sw", 1, -1]], arm = Math.max(4, Math.min(11, f.w / 3, f.h / 3));
      for (const [hx, hy, k, sx, sy] of cn) {
        const hg = el("g", { class: "ov-hg" }, gd);
        el("path", { d: "M" + n2(hx + sx * arm) + " " + n2(hy) + "L" + n2(hx) + " " + n2(hy) + "L" + n2(hx) + " " + n2(hy + sy * arm), class: "ov-cm" }, hg);
        if (S.shape !== "frame") continue;      // a strip's ends are its pull zones; its corners are marks only
        if (coarse()) el("rect", { x: hx - 22, y: hy - 22, width: 44, height: 44, class: "ov-hit", "data-h": k, style: "cursor:pointer" }, hg);
        el("rect", { x: hx - 8, y: hy - 8, width: 16, height: 16, class: "ov-h", "data-h": k, style: "cursor:" + cur[k] + "-resize" }, hg);
      }
      if (gaHandle) {
        if (coarse()) el("circle", { cx: n2(gaHandle.x), cy: n2(gaHandle.y), r: 22, class: "ov-hit", "data-h": "garm" }, gd);
        el("circle", { cx: n2(gaHandle.x), cy: n2(gaHandle.y), r: 6.5, class: "ov-garm", "data-h": "garm", tabindex: "0", role: "slider", "aria-label": "Turn the golden angle",
          "aria-valuemin": 0, "aria-valuemax": 359, "aria-valuenow": S.grot, "aria-valuetext": "Arm 1 turned " + S.grot + " degrees clockwise from straight up. The arrow keys turn it by 1 degree, Shift by 10, Home resets it." }, gd);
        if (refocus === "garm") { refocus = null; const hd = g.querySelector(".ov-garm[tabindex]"); if (hd) hd.focus({ preventScroll: true }); }
      }
      if (drag && drag.h === "one" && ghost) { const gx = drag.ax === "x" ? ghost[0] : f.x, gy = drag.ax === "x" ? f.y : ghost[1]; el("circle", { cx: gx, cy: gy, r: 11, class: "ov-ghost" }, gd); }
      if (xf) {
        for (const q of targets.points) { const t = toScreen(q.x, q.y); q.x = t[0]; q.y = t[1]; }
        for (const q of targets.segs) { const a = toScreen(q.x1, q.y1), b = toScreen(q.x2, q.y2); q.x1 = a[0]; q.y1 = a[1]; q.x2 = b[0]; q.y2 = b[1]; }
        for (const q of targets.circles) { const t = toScreen(q.cx, q.cy); q.cx = t[0]; q.cy = t[1]; }
      }
      tg = el("g", { class: "ov-tipg" }, gd); if (tipKey && !tips[tipKey]) tipKey = null; showTip();
      if (keep && !g.contains(shadow.activeElement)) { const back = g.querySelector(keep); (back || g).focus({ preventScroll: true }); }
      g.classList.toggle("dragging", !!drag);
      g.setAttribute("aria-label", label());
      syncUI(f);
      version++;
      if (o.onRender) o.onRender({ frame: f, unitPx: u, W, H, state: get(), dpr: root.devicePixelRatio || 1 });
    }

    // ---------- pointer ----------
    // D10: pull one side of the frame (n, e, s, w), or one end of a strip, by (dx, dy) from the shape f it had when the pull began; the
    // opposite side stays put. A golden frame stays golden (centered across the pull); a freed frame stays freed, changing only that
    // dimension; free (Shift, or the Free switch) frees a golden one. A strip's pulled end stops where the strip and its toolbar still
    // fit inside the container, so the other end is never pushed.
    // Free strip: one end ("w" the start, "e" the other) goes to where the pull puts it, anywhere in the container; the other stays. Shift (snap)
    // keeps the angle to whole 15° steps. Never shorter than MINFREE.
    function pullFree(side, f, dx, dy, snap) {
      const e = f.ends, mover = side === "w" ? e.L : e.R, fixed = side === "w" ? e.R : e.L, STEP = Math.PI / 12;
      let nx = mover[0] + dx, ny = mover[1] + dy;
      if (snap) { const a = Math.round(Math.atan2(ny - fixed[1], nx - fixed[0]) / STEP) * STEP, r = Math.hypot(nx - fixed[0], ny - fixed[1]); nx = fixed[0] + r * Math.cos(a); ny = fixed[1] + r * Math.sin(a); }
      const r = Math.hypot(nx - fixed[0], ny - fixed[1]);
      if (r < MINFREE) { const a = r > 0.5 ? Math.atan2(ny - fixed[1], nx - fixed[0]) : (side === "w" ? Math.PI : 0); nx = fixed[0] + MINFREE * Math.cos(a); ny = fixed[1] + MINFREE * Math.sin(a); }
      nx = clamp(nx, FREEIN, W - FREEIN); ny = clamp(ny, FREEIN, H - FREEIN);
      if ((side === "w") !== e.swapped) { S.x = nx / W; S.y = ny / H; } else { S.bx = nx / W; S.by = ny / H; }   // the start is (x, y) unless the ends have swapped
      keepIn();
    }
    // the two ends of the strip that lies (or stands) now, as free-strip state: x, y the start, bx, by the other end
    function freeEnds() {
      const f = frame();
      if (S.shape === "free") return { x: S.x, y: S.y, bx: S.bx, by: S.by };
      if (S.shape === "v") return { x: (f.x + STRIP / 2) / W, y: (f.y + f.h) / H, bx: (f.x + STRIP / 2) / W, by: f.y / H };
      return { x: f.x / W, y: (f.y + f.h / 2) / H, bx: (f.x + f.w) / W, by: (f.y + f.h / 2) / H };
    }
    // leaving a free strip for a frame or a horizontal or vertical strip: put it where its start was, as long as it is
    function fromFree(shape) {
      const e = ends(), L = e.L;
      if (shape === "v") return { x: (L[0] - STRIP / 2) / W, y: (L[1] - e.len) / H, w: e.len / W };
      if (shape === "h") return { x: L[0] / W, y: (L[1] - STRIP / 2) / H, w: e.len / W };
      return { x: L[0] / W, y: (L[1] - S.w * W / PHI / 2) / H };
    }
    function pullEdge(side, f, dx, dy, free, freed) {
      if (S.shape === "free") { pullFree(side, f, dx, dy, free); return; }
      if (S.shape !== "frame") {
        const l = layout(), horiz = S.shape === "h", len = horiz ? f.w : f.h, d = horiz ? dx : dy, far = side === "e" || side === "s";
        const room = far ? (horiz ? W - MARGIN - l.res - f.x : H - MARGIN - 12 - l.res - f.y) : (horiz ? f.x + f.w - MARGIN : f.y + f.h - MARGIN - 12);
        const lim = Math.min(l.avail, room), nl = clamp(len + (far ? d : -d), Math.min(60, lim), Math.max(Math.min(60, lim), lim));
        if (horiz) S.x = (far ? f.x : f.x + f.w - nl) / W; else S.y = (far ? f.y : f.y + f.h - nl) / H;
        S.w = nl / W; keepIn(); return;
      }
      const keepGolden = !free && !freed;
      let nw = f.w, nh = f.h;
      if (side === "e" || side === "w") nw = Math.max(48, f.w + (side === "e" ? dx : -dx)); else nh = Math.max(30, f.h + (side === "s" ? dy : -dy));
      let x = side === "w" ? f.x + f.w - nw : f.x, y = side === "n" ? f.y + f.h - nh : f.y;
      if (keepGolden) {
        if (side === "e" || side === "w") { nh = nw / PHI; y = f.y + (f.h - nh) / 2; } else { nw = nh * PHI; x = f.x + (f.w - nw) / 2; }
        S.h = 0;
      } else S.h = nh / H;
      S.w = nw / W; S.x = x / W; S.y = y / H; keepIn();
    }
    // the sides that can be pulled, in the order the E key steps through them
    const sidesOf = () => (S.shape === "frame" ? ["n", "e", "s", "w"] : S.shape === "v" ? ["s", "n"] : ["e", "w"]);
    const SIDE = { n: "top", e: "right", s: "bottom", w: "left" };

    const toLocal = (e) => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) * W / (b.width || 1), (e.clientY - b.top) * H / (b.height || 1)]; };
    svg.addEventListener("pointerover", (e) => { const k = e.target.getAttribute && e.target.getAttribute("data-tip"); if (k && !drag) { tipKey = k; showTip(); } });
    svg.addEventListener("pointerout", (e) => { if (e.target.getAttribute && e.target.getAttribute("data-tip") && !(e.relatedTarget && e.relatedTarget.getAttribute && e.relatedTarget.getAttribute("data-tip"))) { tipKey = null; showTip(); } });
    svg.addEventListener("pointerdown", (e) => {
      closeMenu();
      const h = e.target.getAttribute && e.target.getAttribute("data-h");
      if (!h || e.button > 0) return;
      e.preventDefault(); e.stopPropagation();
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* capture is a nicety */ }
      drag = { h, ax: e.target.getAttribute("data-ax"), p: toLocal(e), f: frame(), id: e.pointerId, ga: gaHandle, freed: S.h !== 0, s0: { x: S.x, y: S.y, bx: S.bx, by: S.by } };
      g.focus({ preventScroll: true });
    });
    svg.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = toLocal(e), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1], free = S.free || e.shiftKey, q = toLocalXY(p[0], p[1]);   // q: the pointer in the strip's own (unturned) drawing
      // Shift on an end of a flat or upright strip frees it: from then on the end goes wherever the pointer does
      if (e.shiftKey && (S.shape === "h" || S.shape === "v") && ["e", "w", "n", "s"].includes(drag.h) && Math.hypot(dx, dy) > 3) {
        const ge = freeEnds(), side = S.shape === "v" ? (drag.h === "s" ? "w" : "e") : drag.h;
        Object.assign(S, ge, { shape: "free" }); drag.h = side; drag.f = frame(); drag.p = p; drag.s0 = { x: S.x, y: S.y, bx: S.bx, by: S.by };
        render(); return;
      }
      const f = drag.f;
      if (drag.h === "garm") {
        // turn arm 1 to point at the pointer: degrees clockwise from straight up, whole degrees (Shift: whole 5s)
        if (drag.ga && Math.hypot(q[0] - drag.ga.vx, q[1] - drag.ga.vy) > 3) {
          let a = Math.atan2(q[1] - drag.ga.vy, q[0] - drag.ga.vx) * 180 / Math.PI + 90; a = ((a % 360) + 360) % 360;
          S.grot = Math.round(e.shiftKey ? Math.round(a / 5) * 5 : a) % 360;
        }
      } else if (drag.h === "move") {
        if (S.shape === "free") { const z = drag.s0; S.x = z.x + dx / W; S.y = z.y + dy / H; S.bx = z.bx + dx / W; S.by = z.by + dy / H; } else { S.x = (f.x + dx) / W; S.y = (f.y + dy) / H; }
        keepIn();
      }
      else if (drag.h === "one") {
        const t = drag.ax === "x" ? (S.fliph ? f.x + f.w - q[0] : q[0] - f.x) : (S.flipv ? q[1] - f.y : f.y + f.h - q[1]);
        ghost = q;
        const base = unitPx(f) / C.value(S.unit);
        const r = unitRange(f); S.unit = clamp(Math.round(Math.log(Math.max(4, t) / base) / Math.log(PHI)), r[0], r[1]);
      } else if (drag.h.length === 1) pullEdge(drag.h, f, dx, dy, free, drag.freed);
      else {
        // D4: a corner pull keeps the golden rectangle; Shift (or the Free switch) frees it
        const right = drag.h.includes("e"), bottom = drag.h.includes("s");
        let nw = Math.max(48, f.w + (right ? dx : -dx)), nh = Math.max(30, f.h + (bottom ? dy : -dy));
        if (!free) { if (Math.abs(dx) >= Math.abs(dy) * PHI) nh = nw / PHI; else nw = nh * PHI; S.h = 0; }
        else S.h = nh / H;
        S.w = nw / W;
        S.x = (right ? f.x : f.x + f.w - nw) / W; S.y = (bottom ? f.y : f.y + f.h - nh) / H;
      }
      render();
    });
    const end = (e) => { if (drag && e.pointerId === drag.id) { const one = drag.h === "one" ? drag.ax : null; drag = null; ghost = null; if (one) refocus = one; render(); commit(); } };
    svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
    svg.addEventListener("lostpointercapture", end);

    // F: flip the scale on the axes this shape measures along: a strip's own, a frame's both (all flipped back if any is)
    function flipScale() {
      const axes = S.shape === "h" || S.shape === "free" ? ["fliph"] : S.shape === "v" ? ["flipv"] : ["fliph", "flipv"], on = !axes.some((k) => S[k]);
      for (const k of axes) S[k] = on;
      for (const k in edgeAt) delete edgeAt[k];   // the readers count marks from the other end now
      say(on ? "Scale flipped." : "Scale back to its first direction.");
    }
    // ---------- keyboard (when the frame has focus) ----------
    g.addEventListener("blur", () => { if (edgeSel) { edgeSel = null; const m = g.querySelector(".ov-pulling"); if (m) m.remove(); } });
    g.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key, st = e.shiftKey ? 10 : 1; let hit = true;
      const onOne = e.target && e.target.getAttribute && e.target.getAttribute("data-h") === "one";
      if (onOne && (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown" || k === "Home" || k === "End")) {
        // on the 1 mark itself the arrows slide it: toward the far end of the edge (from where the scale starts) raises the power
        const ax = e.target.getAttribute("data-ax"), rg = unitRange(frame()), fl = flipOn(S, ax);
        const up = ax === "x" ? k === (fl ? "ArrowLeft" : "ArrowRight") : k === (fl ? "ArrowDown" : "ArrowUp");
        const down = ax === "x" ? k === (fl ? "ArrowRight" : "ArrowLeft") : k === (fl ? "ArrowUp" : "ArrowDown");
        S.unit = k === "Home" ? rg[0] : k === "End" ? rg[1] : clamp(S.unit + (up ? 1 : down ? -1 : 0), rg[0], rg[1]);
        e.preventDefault(); e.stopPropagation(); refocus = ax; render(); commit(); return;
      }
      if (e.target && e.target.getAttribute && e.target.getAttribute("data-h") === "garm" && (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown" || k === "Home")) {
        // on the golden angle's turning handle the arrows turn it: right and up clockwise, left and down counterclockwise
        const d = k === "ArrowRight" || k === "ArrowUp" ? 1 : -1;
        S.grot = k === "Home" ? 0 : (((S.grot + d * st) % 360) + 360) % 360;
        e.preventDefault(); e.stopPropagation(); refocus = "garm"; render(); commit(); return;
      }
      // D10: E picks a side (a strip's ends too) and the arrow keys pull it; Shift steps 10 px; E again moves on to the next side and then ends it
      if (e.target === g && (k === "e" || k === "E" || edgeSel)) {
        const ss = sidesOf();
        const stop = () => { edgeSel = null; const m = g.querySelector(".ov-pulling"); if (m) m.remove(); };
        if (k === "e" || k === "E") {
          const i = edgeSel ? ss.indexOf(edgeSel) : -1; edgeSel = i + 1 < ss.length ? ss[i + 1] : null;
          e.preventDefault(); e.stopPropagation(); render();
          say(edgeSel ? "Pulling the " + SIDE[edgeSel] + (S.shape === "frame" ? " edge" : " end") + ". The arrow keys pull it, Shift for 10 pixels, E for the next " + (S.shape === "frame" ? "edge" : "end") + ", Escape to stop." : "Not pulling a " + (S.shape === "frame" ? "side" : "end") + " any more.");
          return;
        }
        const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        if (mv && edgeSel) {
          e.preventDefault(); e.stopPropagation(); pullEdge(edgeSel, frame(), mv[0] * st, mv[1] * st, S.free, S.h !== 0); render(); commit();
          const f = frame(); say(S.shape === "frame" ? f.w.toFixed(0) + " by " + f.h.toFixed(0) + " pixels" : Math.max(f.w, f.h).toFixed(0) + " pixels long"); return;
        }
        if (k === "Escape" && edgeSel) { e.preventDefault(); e.stopPropagation(); stop(); say("Stopped pulling."); return; }
        if (k !== "Shift" && k !== "Tab" && edgeSel) stop();
      }
      if (onOne && (k === "[" || k === "]")) refocus = e.target.getAttribute("data-ax");
      const fr = S.shape === "free";   // a free strip moves and resizes by both its ends
      if (k === "ArrowLeft") { S.x -= st / W; if (fr) S.bx -= st / W; } else if (k === "ArrowRight") { S.x += st / W; if (fr) S.bx += st / W; }
      else if (k === "ArrowUp") { S.y -= st / H; if (fr) S.by -= st / H; } else if (k === "ArrowDown") { S.y += st / H; if (fr) S.by += st / H; }
      else if (k === "+" || k === "=" || k === "-" || k === "_") {
        const m = k === "+" || k === "=" ? 1.03 : 1 / 1.03;
        if (fr) { const mx = (S.x + S.bx) / 2, my = (S.y + S.by) / 2; S.x = mx + (S.x - mx) * m; S.y = my + (S.y - my) * m; S.bx = mx + (S.bx - mx) * m; S.by = my + (S.by - my) * m; }
        else { S.w *= m; if (S.h) S.h *= m; }
      }
      else if (k === "[") S.unit = Math.max(UNIT_MIN, S.unit - 1); else if (k === "]") S.unit = Math.min(UNIT_MAX, S.unit + 1);
      else if (k === "m" || k === "M") toggleStrip();
      else if (k === "f" || k === "F") flipScale();
      else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); hide(); return; }
      else hit = false;
      if (hit) { e.preventDefault(); e.stopPropagation(); keepIn(); render(); commit(); }
    });

    // ---------- the toolbar of a strip: symbols that name themselves, each opening a small menu of options and switches ----------
    // A tool is { id, name, sym | icon, on(), items }; an item is one of
    //   { t: "switch", label, get(), set(v) }   { t: "range", label, min, max, get(), set(v), text(v) }
    //   { t: "chips", label, opts: [[value, text]], get(), set(v) }   { t: "acts", opts: [[text, run, aria-label]] }
    //   { t: "note", text }   { t: "read", lines() }   { t: "link", text, href }     (any item may carry when() to show or hide itself)
    const sr = document.createElement("div"); sr.className = "sr"; sr.setAttribute("role", "status"); sr.setAttribute("aria-live", "polite"); ui.appendChild(sr);
    const ICON = {
      look: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" opacity=".55"/>',
      measure: '<g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="6" r="2.2"/><path d="M6.7 16.6L17.3 7.4"/><path d="M5 3v4M3 5h4" stroke-linecap="round"/></g>',
      circles: '<g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="3.8"/></g>',
      tri: '<path d="M12 2.5L18.2 21.5H5.8Z M5.8 21.5L15.8 13.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
      pent: '<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M12 2.5l9 6.5-3.4 10.5H6.4L3 9z"/><path d="M12 2.5l5.6 17H6.4L21 9H3z" opacity=".75"/></g>',
      spiral: '<path d="M2 19A12 12 0 0 1 14 7A7.4 7.4 0 0 1 21.4 14.4A4.6 4.6 0 0 1 16.8 19A2.8 2.8 0 0 1 14 16.2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      gangle: '<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M12 3v9l-6.6 6.4"/><path d="M12 7.2a4.8 4.8 0 1 1-3.2 8.4"/></g>',
      loupe: '<g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6" stroke-linecap="round"/></g>',
      min: '<rect x="1.5" y="8" width="21" height="8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.5 8v8M15.5 8v8" stroke="currentColor"/>',
      grip: '<g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g>',
      expand: '<path d="M5 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
      collapse: '<path d="M19 6l-6 6 6 6M12 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
      restore: '<rect x="2.5" y="6" width="19" height="11.7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M14.2 6v11.7" stroke="currentColor"/>',
    };
    const dpr = () => root.devicePixelRatio || 1;
    function readLines() {
      const f = frame(), u = unitPx(f), out = [];
      if (S.shape === "frame") {
        const r = f.w / f.h, nr = C.nearest(r);
        out.push("Frame " + f.w.toFixed(1) + " × " + f.h.toFixed(1) + " px", "Ratio " + r.toFixed(6) + (nr ? (Math.abs(nr.gap) < 1e-9 ? " = " + nr.label : " ≈ " + nr.label + " (" + (nr.gap >= 0 ? "+" : "−") + Math.abs(nr.gapPercent).toFixed(2) + "%)") : ""));
      } else out.push("Strip " + Math.max(f.w, f.h).toFixed(1) + " px long" + (S.shape === "free" ? " at " + f.deg.toFixed(1) + "° (0° flat, up to the right is positive)" : ""));
      out.push(S.one > 0 || S.unit === 0 ? "1 = " + u.toFixed(1) + " px" + (S.one > 0 ? " (set by you)" : "") : "1 at " + C.label(S.unit) + " = " + u.toFixed(1) + " px", dpr().toFixed(2) + " screen px per CSS px");
      return out;
    }
    // The golden figures' tools, shared by the strip's toolbar and the demo's dock (through figureTools). Each has a switch first, then its options.
    const chipsOf = (label, key, vals) => ({ t: "chips", label, opts: vals.map((v) => (Array.isArray(v) ? v : [v, String(v)])), get: () => S[key], set: (v) => set({ [key]: v }) });
    const labelsItem = { t: "switch", label: "Label angles and ratios", get: () => S.glab, set: (v) => set({ glab: v }) };
    const figTools = [
      { id: "gangle", name: "Golden angle", icon: "gangle", on: () => S.gangle, items: [
        { t: "switch", label: "Golden angle", get: () => S.gangle, set: (v) => set({ gangle: v }) },
        { t: "range", label: "Turn (degrees clockwise from straight up)", min: 0, max: 359, get: () => S.grot, set: (v) => set({ grot: v }), text: (v) => v + "°" },
        chipsOf("Vertex at the golden field's", "gat", [["center", "Center"], ["nw", "Top left"], ["ne", "Top right"], ["se", "Bottom right"], ["sw", "Bottom left"]]),
        chipsOf("Show", "gkind", [["golden", "Golden angle only"], ["both", "With its partner"]]),
        { t: "switch", label: "Mirror (turns counterclockwise)", get: () => S.gmirror, set: (v) => set({ gmirror: v }) },
        labelsItem,
        { t: "note", text: "Two arms 360°/Φ² = 180(3 − √5)° = 137.5077…° apart, with a clockwise arc; its partner, 360°/Φ = 222.4922…°, runs on to the first arm. Drag the dot at the end of arm 1, or focus it and use the arrow keys, to turn the figure. It moves with the frame. Values are recomputed in floating point." } ] },
      { id: "circles", name: "Golden circles", icon: "circles", on: () => S.circles, items: [
        { t: "switch", label: "Golden circles", get: () => S.circles, set: (v) => set({ circles: v }) },
        chipsOf("Rings outward, each Φ times the last", "rout", [0, 1, 2, 3, 4, 5]),
        chipsOf("Rings inward, each φ times the last", "rin", [0, 1, 2, 3, 4, 5, 6]),
        labelsItem,
        { t: "note", text: "The base ring (1) is the golden field's inscribed circle. Rings are labeled by their power of Φ." } ] },
      { id: "tri", name: "Golden triangles and gnomons", icon: "tri", on: () => S.tri, items: [
        { t: "switch", label: "Golden triangles and gnomons", get: () => S.tri, set: (v) => set({ tri: v }) },
        chipsOf("Outer shape", "tkind", [["tri", "Triangle 36°–72°–72°"], ["gnomon", "Gnomon 108°–36°–36°"]]),
        chipsOf("Nested cuts", "tdepth", [1, 2, 4, 6, 8]),
        labelsItem,
        { t: "note", text: "A triangle has legs : base = Φ : 1; a cut from a base corner leaves a gnomon and a golden triangle φ times as long. A gnomon has base : legs = Φ : 1." } ] },
      { id: "spiral", name: "Golden spiral", icon: "spiral", on: () => S.spiral, items: [
        { t: "switch", label: "Golden spiral", get: () => S.spiral, set: (v) => set({ spiral: v }) },
        chipsOf("Kind", "skind", [["arcs", "Quarter turns"], ["log", "True logarithmic"], ["both", "Both"]]),
        { t: "switch", label: "Mirror (turns counterclockwise)", get: () => S.mirror, set: (v) => set({ mirror: v }) },
        labelsItem,
        { t: "note", text: "Quarter arcs run clockwise through the squares of a golden rectangle. The logarithmic spiral r = a·Φ^(2θ/π) passes through the same corners and winds to the pole." } ] },
      { id: "pent", name: "Pentagon and pentagram", icon: "pent", on: () => S.pent, items: [
        { t: "switch", label: "Pentagon and pentagram", get: () => S.pent, set: (v) => set({ pent: v }) },
        chipsOf("Show", "pkind", [["both", "Both"], ["pentagon", "Pentagon"], ["star", "Pentagram"]]),
        chipsOf("Nested pentagons", "pdepth", [1, 2, 3, 4]),
        labelsItem,
        { t: "note", text: "Diagonal : side = Φ : 1. The pentagram's inner pentagon is the outer one turned 180° and scaled by φ²." } ] },
    ];
    const T = o.tools || {};
    const tools = [
      { id: "powers", name: "Powers of φ", sym: "Φ", items: [
        { t: "switch", label: "Show more steps", get: () => S.more, set: (v) => set({ more: v }) },
        { t: "switch", label: "Flip the scale (F)", when: () => S.shape === "free", get: () => S.fliph, set: (v) => { set({ fliph: v }); say(v ? "Scale flipped: it starts from the other end." : "Scale starts from its first end."); } },
        { t: "switch", label: "Flip the horizontal edges (F)", when: () => S.shape !== "v" && S.shape !== "free", get: () => S.fliph, set: (v) => { set({ fliph: v }); say(v ? "Horizontal scale flipped: it starts from the right." : "Horizontal scale starts from the left."); } },
        { t: "switch", label: "Flip the vertical edges (F)", when: () => S.shape === "frame" || S.shape === "v", get: () => S.flipv, set: (v) => { set({ flipv: v }); say(v ? "Vertical scale flipped: it starts from the top." : "Vertical scale starts from the bottom."); } },
        { t: "acts", opts: [["1 ÷ Φ", () => set({ unit: S.unit - 1 }), "Move the 1 down the scale"], ["1 × Φ", () => set({ unit: S.unit + 1 }), "Move the 1 up the scale"]] },
        T.measure && T.measure.setOne && { t: "acts", opts: [["Set the 1 with two points", () => { closeMenu(false); T.measure.setOne(); }, "Set the 1 with two points: click both ends of the length to call 1"]] },
        { t: "acts", when: () => S.one > 0, opts: [["Let the 1 follow the shape", freeOne, "Clear the set 1: it follows the frame or strip again"]] },
        { t: "note", text: "Slide the blue 1 along the top or left edge and the labels step along … φ², φ, 1, Φ, Φ², Φ³ … With the frame or the 1 focused, [ and ] step it. Flip starts the smallest marks from the other end (the right of a horizontal edge, the top of a vertical one), each direction on its own, and the 1 slides from there. The small arrow beside the 1 points the way the marks grow. Set the 1 with two points lays a strip on them: the distance between them is 1, and it stays 1 while you move, turn or pull the strip." } ].filter(Boolean) },
      { id: "size", name: "Size and screen", sym: "φ", items: [
        { t: "read", lines: readLines },
        { t: "note", text: "A CSS pixel is not a fixed length. Browser zoom and the screen's pixel density change it; the device pixels per CSS pixel above is what this window sees. Ratios between marks do not change." },
        { t: "chips", label: "Shape", opts: [["frame", "Golden rectangle"], ["h", "Horizontal strip"], ["v", "Vertical strip"], ["free", "Free strip (any angle)"]], get: () => S.shape, set: (v) => set({ shape: v }) },
        { t: "switch", label: "Free corners (Shift does the same)", when: () => S.shape === "frame", get: () => S.free, set: (v) => set({ free: v }) },
        { t: "note", when: () => S.shape === "free", text: "Pull either end of the strip anywhere and the strip lies at any angle; Shift snaps the angle to 15° steps. Move it by its body or the arrow keys. Shift while pulling an end of a flat or upright strip frees it the same way. The golden figures turn with it." },
        { t: "chips", label: "Toolbar lies", when: () => S.shape !== "frame" && S.tdet, opts: [["auto", "With the strip"], ["h", "As a row"], ["v", "As a column"]], get: () => S.tori, set: (v) => set({ tori: v }) },
        { t: "acts", when: () => S.shape === "frame" && !!(S.rx || S.ry), opts: [["Put the toolbar back in its place", () => { set({ rx: 0, ry: 0 }); say("Toolbar back in its place."); }, "Put the frame's toolbar back in its place"]] },
        { t: "acts", when: () => S.shape !== "frame" && S.tdet, opts: [["Dock the toolbar at the strip's end", () => { set({ tdet: false, tx: 0, ty: 0, tori: "auto" }); say("Toolbar docked at the strip's end."); }, "Put the toolbar back at the end of the strip"]] },
        { t: "link", text: "Check your screen's tolerance (Yin Yang Generator)", href: SCREEN_CHECK } ] },
      { id: "look", name: "Opacity and marks", icon: "look", items: [
        { t: "chips", label: "Presets", opts: [[100, "Solid"], [0, "See-through"]], get: () => S.op, set: (v) => set({ op: v }) },
        { t: "range", label: "Opacity of fill and labels", min: 0, max: 100, get: () => S.op, set: (v) => set({ op: v }), text: (v) => v + "%" },
        { t: "note", text: "Lines stay crisp. At 0 the fill is clear and the labels stay faintly visible." },
        { t: "switch", label: "Extend phi marks", get: () => S.ext, set: (v) => set({ ext: v }) } ] },
      T.measure && Object.assign({ id: "measure", icon: "measure" }, T.measure),
      ...figTools,
      T.loupe && Object.assign({ id: "loupe", icon: "loupe" }, T.loupe),
    ].filter(Boolean);
    nStrip = tools.length + 2;
    function toggleStrip() { set(S.shape === "frame" ? { shape: "h" } : { shape: "frame" }); }
    // I22: a grip at the head of a strip's toolbar. Drag it to move the strip; click it (or Enter) to turn the strip between lying and
    // standing; Shift and the arrow keys move it by 10 px. The strip keeps its start and its length.
    function turnStrip() {
      if (S.shape === "frame") return;
      if (S.shape === "free") { const e = ends(), to = Math.abs(Math.cos(e.th)) >= Math.abs(Math.sin(e.th)) ? "h" : "v"; set({ shape: to }); say(to === "h" ? "Strip levelled: lying horizontal." : "Strip levelled: standing vertical."); return; }
      set({ shape: S.shape === "h" ? "v" : "h" }); say(S.shape === "h" ? "Strip lying horizontal." : "Strip standing vertical.");
    }
    // The grip also frees the toolbar from the strip's end: drag it anywhere (tdet, tx, ty), so the strip can run the whole screen. The strip
    // itself is moved by its body. "Dock the toolbar" in the Size menu puts the toolbar back at the end.
    const grip = { id: "grip", icon: "grip", run: turnStrip, grip: true, stripRail: true,
      get name() { return (S.shape === "free" ? "Grip: drag to move the toolbar, click to level the strip" : S.shape === "v" ? "Grip: drag to move the toolbar, click to lay the strip flat" : "Grip: drag to move the toolbar, click to stand the strip upright") + (S.tdet ? "; the Size menu docks it again" : ""); } };
    // D10: the same grip at the head of the frame's toolbar moves the toolbar by itself, so it can be put out of the way of the ruler; click it
    // (or Enter) to put the toolbar back in its place; Shift and the arrow keys move it by 10 px. rx and ry keep the offset (fractions of the stage).
    const railGrip = { id: "fgrip", icon: "grip", grip: true, rail: true,
      get name() { return S.rx || S.ry ? "Grip: drag to move the toolbar, click to put it back" : "Grip: drag to move the toolbar out of the way"; },
      run: () => { if (S.rx || S.ry) { set({ rx: 0, ry: 0 }); say("Toolbar back in its place."); } } };
    const minimize = { id: "min", name: "Minimize to a strip", icon: "min", run: () => { toggleStrip(); focusIn(railStrip, "restore"); } };
    const expandTb = { id: "tbx", name: "Show all tools", icon: "expand", run: () => { set({ tbx: true }); focusIn(railFull, "tbxoff"); say("All tools shown."); } };
    const collapseTb = { id: "tbxoff", name: "Show fewer tools", icon: "collapse", run: () => { set({ tbx: false }); focusIn(railFrame, "tbx"); say("Compact toolbar."); } };
    const restore = { id: "restore", name: "Back to the golden frame", icon: "restore", run: () => { toggleStrip(); focusIn(railFrame, "min"); } };

    // menus: one per tool, built once and refreshed from the state
    function mk(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
    function buildItem(it) {
      const box = mk("div", "it"); let refresh = null;
      if (it.t === "switch") {
        const lab = mk("label"), cb = mk("input"); cb.type = "checkbox"; lab.append(cb, document.createTextNode(it.label)); box.append(lab);
        cb.addEventListener("change", () => it.set(cb.checked)); refresh = () => { cb.checked = !!it.get(); };
      } else if (it.t === "range") {
        const lab = mk("label"), rg = mk("input"), out = mk("output"); out.setAttribute("aria-hidden", "true"); rg.type = "range"; rg.min = it.min; rg.max = it.max;
        lab.append(document.createTextNode(it.label)); box.append(lab); const row = mk("label"); row.append(rg, out); box.append(row);
        rg.setAttribute("aria-label", it.label);
        rg.addEventListener("input", () => it.set(+rg.value));
        refresh = () => { const v = it.get(); if (+rg.value !== v) rg.value = v; out.textContent = it.text(v); rg.setAttribute("aria-valuetext", it.text(v)); };
      } else if (it.t === "chips") {
        if (it.label) box.append(mk("p", "cap", it.label));
        const row = mk("div", "chips"); row.setAttribute("role", "group"); row.setAttribute("aria-label", it.label || "Choices");
        const bs = it.opts.map(([v, text]) => { const b = mk("button", "chip", text); b.type = "button"; b.addEventListener("click", () => it.set(v)); row.append(b); return [v, b]; });
        box.append(row); refresh = () => { const cur = it.get(); for (const [v, b] of bs) b.setAttribute("aria-pressed", String(v === cur)); };
      } else if (it.t === "acts") {
        const row = mk("div", "chips");
        for (const [text, run, aria] of it.opts) { const b = mk("button", "chip", text); b.type = "button"; if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", run); row.append(b); }
        box.append(row);
      } else if (it.t === "read") {
        const ul = mk("ul", "read"); box.append(ul);
        refresh = () => ul.replaceChildren(...it.lines().map((t) => mk("li", "", t)));
      } else if (it.t === "link") {
        const a = mk("a", "", it.text); a.href = it.href; a.target = "_blank"; a.rel = "noopener"; box.append(a);
      } else { box.className = "note"; box.textContent = it.text; }
      if (it.when) { const inner = refresh; refresh = () => { box.hidden = !it.when(); if (inner) inner(); }; }
      return { node: box, refresh };
    }
    const menus = {};
    for (const tool of tools) {
      if (!tool.items) continue;
      const m = mk("div", "menu"); m.hidden = true; m.id = "pc-m-" + tool.id; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", tool.name);
      m.append(mk("h3", "", tool.name));
      const fns = []; for (const it of tool.items) { const b = buildItem(it); m.append(b.node); if (b.refresh) fns.push(b.refresh); }
      m.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(true); } });
      menus[tool.id] = { el: m, refresh: () => fns.forEach((f) => f()) };
    }

    // a toolbar symbol from the fixed ICON strings above, parsed as SVG (no innerHTML, so nothing from the page could ever be read as markup)
    function icon(body) {
      const d = new DOMParser().parseFromString('<svg xmlns="' + NS + '" viewBox="0 0 24 24" aria-hidden="true">' + body + "</svg>", "image/svg+xml");
      return document.importNode(d.documentElement, true);
    }
    // rails: a row of buttons with one tab stop and arrow-key movement
    function buildRail(label, entries) {
      const r = mk("div", "rail"); r.hidden = true; r.setAttribute("role", "toolbar"); r.setAttribute("aria-label", label);
      const btns = entries.map((tool, i) => {
        const b = mk("button", "tb"); b.type = "button"; b.tabIndex = i === 0 ? 0 : -1; b.setAttribute("data-tool", tool.id);
        if (tool.sym) b.append(mk("span", "", tool.sym)); else b.append(icon(ICON[tool.icon || "look"]));
        const tip = mk("span", "tip"); tip.setAttribute("aria-hidden", "true"); b.append(tip);
        if (tool.items) { b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "pc-m-" + tool.id); }
        b.addEventListener("click", () => { if (tool.grip && gripDrag && gripDrag.moved) { gripDrag = null; return; } if (tool.items) (menuOpen && menuOpen.tool === tool ? closeMenu(true) : openMenu(tool, b)); else tool.run(); });
        if (tool.grip) {
          b.style.cursor = "move"; b.style.touchAction = "none";
          b.addEventListener("pointerdown", (e) => {
            if (e.button > 0) return; closeMenu(false);
            gripDrag = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x: tool.stripRail ? stripRailAt.x : S.rx, y: tool.stripRail ? stripRailAt.y : S.ry, moved: false };
            try { b.setPointerCapture(e.pointerId); } catch (_) { /* capture is a nicety */ }
          });
          b.addEventListener("pointermove", (e) => {
            if (!gripDrag || e.pointerId !== gripDrag.id) return;
            const hb = host.getBoundingClientRect(), k = W / (hb.width || W), dx = (e.clientX - gripDrag.cx) * k, dy = (e.clientY - gripDrag.cy) * k;
            if (!gripDrag.moved && Math.hypot(dx, dy) < 4) return;
            gripDrag.moved = true;
            if (tool.stripRail) { S.tdet = true; S.tx = (gripDrag.x + dx) / W; S.ty = (gripDrag.y + dy) / H; } else { S.rx = gripDrag.x + dx / W; S.ry = gripDrag.y + dy / H; }
            railSet = true; render();
          });
          const gripEnd = (e) => { if (gripDrag && e.pointerId === gripDrag.id) { if (gripDrag.moved) commit(); else gripDrag = null; } };
          b.addEventListener("pointerup", gripEnd); b.addEventListener("pointercancel", (e) => { gripEnd(e); gripDrag = null; });
        }
        r.append(b); return { tool, b, tip };
      });
      r.addEventListener("focusin", (e) => { for (const x of btns) x.b.tabIndex = x.b === e.target ? 0 : -1; });
      r.addEventListener("keydown", (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const i = btns.findIndex((x) => x.b === e.target); if (i < 0) return;
        const k = e.key, n = btns.length; let j = -1;
        if (k === "ArrowRight" || k === "ArrowDown") j = (i + 1) % n; else if (k === "ArrowLeft" || k === "ArrowUp") j = (i + n - 1) % n; else if (k === "Home") j = 0; else if (k === "End") j = n - 1;
        const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        if (btns[i].tool.grip && e.shiftKey && mv) {
          e.preventDefault(); e.stopPropagation();
          if (btns[i].tool.stripRail) { S.tdet = true; S.tx = (stripRailAt.x + mv[0] * 10) / W; S.ty = (stripRailAt.y + mv[1] * 10) / H; } else { S.rx += mv[0] * 10 / W; S.ry += mv[1] * 10 / H; }
          railSet = true; render(); commit(); return;
        }
        if (j >= 0) { e.preventDefault(); e.stopPropagation(); btns[j].b.focus({ preventScroll: true }); }
        else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); if (menuOpen) closeMenu(true); else hide(); }
        else if (k === "m" || k === "M") { e.preventDefault(); e.stopPropagation(); toggleStrip(); }
        else if (k === "f" || k === "F") { e.preventDefault(); e.stopPropagation(); flipScale(); render(); commit(); }
      });
      ui.appendChild(r);
      return { el: r, btns };
    }
    let gripDrag = null, railSet = false, stripRailAt = { x: 0, y: 0 };   // stripRailAt: where the strip's toolbar was last drawn, px   // railSet: the next drawing writes the frame toolbar's clamped place back into rx and ry
    const railStrip = buildRail("Phi Checker strip tools", [grip].concat(tools, [restore]));
    const railFrame = buildRail("Phi Checker frame tools", [railGrip, tools.find((t) => t.id === "size")].concat((o.frameTools || []).map((id) => tools.find((t) => t.id === id)).filter(Boolean), [expandTb, minimize]));
    const railFull = buildRail("Phi Checker frame tools, all", [railGrip].concat(tools, [collapseTb, minimize]));
    const rails = [railStrip, railFrame, railFull];
    for (const k in menus) ui.appendChild(menus[k].el);
    function focusIn(rail, id) { const x = rail.btns.find((y) => y.tool.id === id); if (x) x.b.focus({ preventScroll: true }); }

    function openMenu(tool, btn) {
      closeMenu(false);
      const m = menus[tool.id]; menuOpen = { tool, btn };
      m.refresh(); m.el.hidden = false; btn.setAttribute("aria-expanded", "true"); placeMenu();
      const first = m.el.querySelector("input,button,a"); if (first) first.focus({ preventScroll: true });
    }
    function closeMenu(refocus) {
      if (!menuOpen) return;
      const { tool, btn } = menuOpen; menuOpen = null;
      menus[tool.id].el.hidden = true;
      for (const r of rails) for (const x of r.btns) if (x.tool === tool) x.b.setAttribute("aria-expanded", "false");
      if (refocus && !btn.closest(".rail").hidden) btn.focus({ preventScroll: true });
    }
    // beside the button that opened it: below, above, to the right or to the left, whichever fits first (vertical strips try the sides first)
    function placeMenu() {
      if (!menuOpen) return;
      const m = menus[menuOpen.tool.id].el, hb = host.getBoundingClientRect(), k = W / (hb.width || W), bb = menuOpen.btn.getBoundingClientRect();
      const ax = (bb.left - hb.left) * k, ay = (bb.top - hb.top) * k, aw = bb.width * k, ah = bb.height * k;
      m.style.width = Math.min(300, W - 2 * MARGIN) + "px"; m.style.maxHeight = Math.max(80, H - 2 * MARGIN) + "px";
      const mw = m.offsetWidth, mh = m.offsetHeight;
      const spots = { below: [ax + aw / 2 - mw / 2, ay + ah + 6], above: [ax + aw / 2 - mw / 2, ay - 6 - mh], right: [ax + aw + 6, ay + ah / 2 - mh / 2], left: [ax - 6 - mw, ay + ah / 2 - mh / 2] };
      const order = S.shape === "v" ? ["right", "left", "below", "above"] : ["below", "above", "right", "left"];
      const fits = (p) => p[0] >= MARGIN - 1 && p[1] >= MARGIN - 1 && p[0] + mw <= W - MARGIN + 1 && p[1] + mh <= H - MARGIN + 1;
      const p = (order.map((n) => spots[n]).find((q) => fits(q))) || spots[order[0]];
      m.style.left = clamp(p[0], MARGIN, Math.max(MARGIN, W - MARGIN - mw)) + "px"; m.style.top = clamp(p[1], MARGIN, Math.max(MARGIN, H - MARGIN - mh)) + "px";
    }
    ui.addEventListener("pointerdown", (e) => e.stopPropagation());   // a click on the toolbar is not a click on the page under it
    const onDocDown = (e) => { if (menuOpen && !e.composedPath().includes(host)) closeMenu(false); };
    document.addEventListener("pointerdown", onDocDown, true);
    ui.addEventListener("focusout", (e) => { if (menuOpen && e.relatedTarget && !ui.contains(e.relatedTarget) && e.relatedTarget !== host) closeMenu(false); });

    function refreshUI() {
      for (const r of rails) for (const x of r.btns) {
        const on = !!(x.tool.on && x.tool.on()), name = x.tool.name + (on ? ", on" : "");
        x.b.setAttribute("aria-label", name); x.tip.textContent = name; if (on) x.b.setAttribute("data-on", ""); else x.b.removeAttribute("data-on");
      }
      if (menuOpen) { menus[menuOpen.tool.id].refresh(); }
    }
    function syncUI(f) {
      const strip = S.shape !== "frame", c = cell(), l = layout();
      railStrip.el.hidden = !strip;
      railFrame.el.hidden = strip || S.tbx; railFull.el.hidden = strip || !S.tbx;
      if (strip) {
        const horiz = S.shape === "h", st = railStrip.el.style, per = Math.ceil(nStrip / l.L);
        const rr = l.rhoriz, rw = rr ? l.rail : l.L * c, rh = rr ? l.L * c : l.rail;
        let px = horiz ? f.x + f.w + GAP : (l.L === 1 ? f.x + (STRIP - c) / 2 : f.x), py = horiz ? (l.L === 1 ? f.y + (STRIP - c) / 2 : f.y) : f.y + f.h + GAP;
        if (S.shape === "free") {   // beyond the end it points to, else beyond the other end, else beside the strip's middle; always inside the container
          const e = f.ends, ux = Math.cos(e.th), uy = Math.sin(e.th), nx = -uy, ny = ux, mx = (e.L[0] + e.R[0]) / 2, my = (e.L[1] + e.R[1]) / 2;
          const along = (Math.abs(ux) * rw + Math.abs(uy) * rh) / 2, across = (Math.abs(nx) * rw + Math.abs(ny) * rh) / 2, off = STRIP / 2 + PAD + across;
          const cands = [[e.R[0] + ux * (GAP + along), e.R[1] + uy * (GAP + along)], [e.L[0] - ux * (GAP + along), e.L[1] - uy * (GAP + along)], [mx + nx * off, my + ny * off], [mx - nx * off, my - ny * off]]
            .map((q) => [q[0] - rw / 2, q[1] - rh / 2]);
          const inside = (q) => q[0] >= MARGIN && q[1] >= MARGIN && q[0] + rw <= W - MARGIN && q[1] + rh <= H - MARGIN, q = cands.find(inside) || cands[0];
          px = clamp(q[0], MARGIN, Math.max(MARGIN, W - MARGIN - rw)); py = clamp(q[1], MARGIN, Math.max(MARGIN, H - MARGIN - rh));
        }
        if (S.tdet) {          // dragged away: it keeps its own place, inside the container
          px = clamp(S.tx * W, MARGIN, Math.max(MARGIN, W - MARGIN - rw)); py = clamp(S.ty * H, MARGIN, Math.max(MARGIN, H - MARGIN - rh));
          if (railSet) { S.tx = px / W; S.ty = py / H; }
        }
        railSet = false; stripRailAt = { x: px, y: py };
        st.left = px + "px"; st.top = py + "px"; st.width = rw + "px"; st.height = rh + "px"; st.flexDirection = rr ? "row" : "column";
        railStrip.el.setAttribute("aria-orientation", rr ? "horizontal" : "vertical");
        railStrip.el.setAttribute("data-tip", rr ? (py + rh / 2 < H / 2 ? "below" : "above") : (px < W / 2 ? "right" : "left"));
        railStrip.btns.forEach((x, i) => {
          x.b.style.width = x.b.style.height = c + "px";
          const bx = px + (i % per) * c + c / 2;
          if (rr && bx > W - 90) x.b.setAttribute("data-al", "r"); else if (rr && bx < 90) x.b.setAttribute("data-al", "l"); else x.b.removeAttribute("data-al");
        });
      } else {
        // the frame's toolbar: inside the frame's top right corner when it fits; else (a narrow strip of a frame) just beyond its right edge, clear of
        // the marks. rx and ry move it from there, and it stays inside the container. All tools (tbx) wrap to rows as wide as the frame.
        const rf = S.tbx ? railFull : railFrame, nF = rf.btns.length, maxCols = Math.max(1, Math.min(nF, Math.floor((W - 2 * MARGIN) / c)));
        const cols = S.tbx ? Math.min(maxCols, Math.max(Math.min(5, nF), Math.floor((f.w - 16) / c))) : nF, rows = Math.ceil(nF / cols);
        const fits = f.w >= Math.max(140, cols * c + 24) && f.h >= Math.max(56, rows * c + 24), bx = fits ? f.x + f.w - 8 - cols * c : f.x + f.w + 44, by = fits ? f.y + 8 : f.y;
        const px = clamp(bx + S.rx * W, MARGIN, Math.max(MARGIN, W - MARGIN - cols * c)), py = clamp(by + S.ry * H, MARGIN, Math.max(MARGIN, H - MARGIN - rows * c));
        if (railSet) { S.rx = (px - bx) / W; S.ry = (py - by) / H; railSet = false; }
        const st = rf.el.style; st.left = px + "px"; st.top = py + "px"; st.width = cols * c + "px"; st.height = rows * c + "px"; st.flexDirection = "row";
        rf.el.setAttribute("data-tip", py + rows * c + 120 > H && py > 120 ? "above" : "below"); rf.el.setAttribute("aria-orientation", "horizontal");
        rf.btns.forEach((x) => { x.b.style.width = x.b.style.height = c + "px"; x.b.removeAttribute("data-al"); });
      }
      // an open menu follows its tool to the toolbar that is showing now, or closes if there is none
      if (menuOpen) {
        const vis = rails.filter((r) => !r.el.hidden), x = vis.map((r) => r.btns.find((y) => y.tool === menuOpen.tool)).find(Boolean);
        if (!x) { const had = menus[menuOpen.tool.id].el.contains(shadow.activeElement); closeMenu(false); if (had) (vis.length ? vis[0].btns[0].b : g).focus({ preventScroll: true }); } else { if (x.b !== menuOpen.btn) { menuOpen.btn.setAttribute("aria-expanded", "false"); menuOpen.btn = x.b; x.b.setAttribute("aria-expanded", "true"); } placeMenu(); }
      }
      refreshUI();
    }

    // ---------- public ----------
    function get() { return Object.assign({}, S); }
    function commit() { if (o.onCommit) o.onCommit(get()); }
    function set(part, quiet) {
      // a change of shape carries the strip's place with it: into a free strip from its two ends, out of one from where its start was
      const to = part && typeof part.shape === "string" ? pick({ shape: part.shape }).shape : undefined;
      if (to && to !== S.shape && !("bx" in part)) {
        if (to === "free") Object.assign(S, freeEnds());
        else if (S.shape === "free") Object.assign(S, fromFree(to));
        if (to === "frame" && S.one > 0) S.fliph = false;      // the flip came from the two points' order, which a frame does not have
      }
      Object.assign(S, pick(part)); if ("fliph" in part || "flipv" in part) for (const k in edgeAt) delete edgeAt[k]; render(); if (!quiet) commit(); }
    function hide() { if (!shown) return; closeMenu(false); drag = null; shown = false; host.hidden = true; pin(); if (o.onHide) o.onHide(); }
    function show(focus) { const was = !shown; shown = true; host.hidden = false; pin(); render(); if (focus) g.focus({ preventScroll: true }); if (was && o.onShow) o.onShow(); }
    // a copy of the drawing with its colors written in, for a loupe outside the shadow root
    function snapshot() {
      if (snap && snap.v === version) return snap.node.cloneNode(true);
      const copy = g.cloneNode(true), a = g.querySelectorAll("*"), b = copy.querySelectorAll("*");
      const props = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-dasharray", "opacity", "font", "paint-order", "stroke-linejoin"];
      for (let i = 0; i < a.length; i++) { const cs = getComputedStyle(a[i]); b[i].setAttribute("style", props.map((p) => p + ":" + cs.getPropertyValue(p)).join(";")); }
      for (const n of copy.querySelectorAll(".ov-tickhit,.ov-eg,.ov-tipg")) n.remove();      // hover and keyboard aids belong to the live frame only
      for (const n of copy.querySelectorAll("[tabindex]")) n.removeAttribute("tabindex");
      copy.removeAttribute("tabindex"); copy.removeAttribute("role"); copy.removeAttribute("aria-label"); copy.removeAttribute("aria-roledescription");
      snap = { v: version, node: copy };
      return copy.cloneNode(true);
    }
    function destroy() { document.removeEventListener("pointerdown", onDocDown, true); host.remove(); }

    render();
    return {
      host, get, set, render, show, hide, snapshot, destroy, refreshTools: refreshUI, toggleStrip, field: () => field(frame()),
      figureTools: () => figTools.map((t) => ({ id: t.id, name: t.name, svg: ICON[t.icon], on: t.on, items: t.items })),
      frame, unitPx: () => unitPx(frame()),
      setOne, freeOne,       // setOne([x, y], [x, y]) in container px: { ok, px }; freeOne() clears it
      // is a point (container px) on the frame or strip, within pad px; a free strip is tested in its own turned frame
      contains: (x, y, pad) => {
        const f = frame(), d = pad || 0;
        if (S.shape !== "free") return x >= f.x - d && y >= f.y - d && x <= f.x + f.w + d && y <= f.y + f.h + d;
        const e = f.ends, c = Math.cos(e.th), s = Math.sin(e.th), lx = (x - e.L[0]) * c + (y - e.L[1]) * s, ly = -(x - e.L[0]) * s + (y - e.L[1]) * c;
        return lx >= -d && lx <= e.len + d && Math.abs(ly) <= STRIP / 2 + d;
      },
      // what a measuring click may snap to, in the container's px: the frame's corners, edges, golden cut and marks, and the circles
      // which part of the overlay is under a point in client px: "ui" (toolbar or menu), a handle ("move", "one", "nw", "e", …) or null
      partAt: (x, y) => { const n = shown && shadow.elementFromPoint ? shadow.elementFromPoint(x, y) : null; return !n || n === host ? null : ui.contains(n) ? "ui" : (n.getAttribute && n.getAttribute("data-h")) || null; },
      snapTargets: () => (shown ? { points: targets.points.slice(), segs: targets.segs.slice(), circles: targets.circles.slice() } : { points: [], segs: [], circles: [] }),
      // where the toolbar and an open menu lie, in client px, so a host can keep its own marks clear of them
      uiRects: () => (shown ? [...ui.children].filter((n) => !n.hidden).map((n) => n.getBoundingClientRect()).filter((q) => q.width > 0 && q.height > 0) : []),
      visible: () => shown,
      focus: () => g.focus({ preventScroll: true }),
      passBody: (on) => svg.classList.toggle("pass", !!on),   // let clicks on the frame's body fall through (measuring)
      theme: (t) => (t ? host.setAttribute("data-theme", t) : host.removeAttribute("data-theme")),
    };
  }

  root.PhiOverlay = Object.freeze({ create, DEFAULTS, UNIT_MIN, UNIT_MAX });
})(typeof globalThis !== "undefined" ? globalThis : this);
