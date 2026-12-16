// Phi Checker overlay: the golden-rectangle frame, drawn in its own closed shadow root so page styles can't reach it.
// Needs js/phi-core.js loaded first. The demo page uses it now; the extension and the desktop app will run the same file.
//
//   const ov = PhiOverlay.create({ container, state, size, fixed, onRender, onCommit, onHide, onShow });
//
// container  element the frame lies over (the host is appended to it, absolutely positioned over all of it)
// state      saved state to start from (see DEFAULTS and CONTRIBUTING.md); unknown keys are ignored
// size()     optional: returns { W, H }, the drawing size in CSS px (default: the container's client size)
// fixed      true to pin the host to the viewport (an extension over any page) instead of the container
// onRender(info)  after every drawing: { frame, unitPx, W, H, state, dpr }
// onCommit(state) when a drag, a key or set() has settled: the moment to save
// onHide(), onShow()  when Esc hides the frame and when it comes back
(function (root) {
  "use strict";
  const C = root.PhiCore;
  if (!C) throw new Error("PhiOverlay needs js/phi-core.js loaded first.");
  const { PHI, phi } = C;
  const NS = "http://www.w3.org/2000/svg";

  const DEFAULTS = Object.freeze({ x: 0.13, y: 0.13, w: 0.74, h: 0, unit: 0, shape: "frame", op: 60, ext: false, more: false, free: false, circles: false, tri: false, spiral: false });
  const UNIT_MIN = -6, UNIT_MAX = 6;     // where the 1 mark may sit, as a power of Φ
  const KEEP = 24;                        // px of the frame that always stay inside the container
  const MINMARK = 6;                      // px: the nearest a mark may lie to the start of its edge
  const STRIP = 30;                       // thickness of a strip, px

  // Colors are the page's palette, named --pc-* so a host page's own custom properties can't collide.
  const LIGHT = "--pc-gold:#a8741a;--pc-gold2:#835809;--pc-one:#2f6db3;--pc-surface:#fffdf8;--pc-violet:#7a4fb0;--pc-teal:#1f7a74;--pc-focus:#2c6694";
  const DARK = "--pc-gold:#e0b35a;--pc-gold2:#e9c477;--pc-one:#86b6ec;--pc-surface:#1a1815;--pc-violet:#b89be6;--pc-teal:#6cc5bd;--pc-focus:#7db7e3";
  const CSS = `
:host{${LIGHT};--pc-serif:"Iowan Old Style","Palatino Linotype",Palatino,"URW Palladio L",P052,"Book Antiqua",Georgia,serif}
@media (prefers-color-scheme:dark){:host(:not([data-theme=light])){${DARK}}}
:host([data-theme=dark]){${DARK}}
svg{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;-webkit-user-select:none;user-select:none}
.ov{outline:none}
.ov-fill{fill:var(--pc-gold)}
.ov-edge{fill:none;stroke:var(--pc-gold2);stroke-width:1.25}
.ov:focus-visible .ov-edge{stroke:var(--pc-focus);stroke-width:2.5}
.ov-tick{stroke:var(--pc-gold2);stroke-width:1}
.ov-tick.one{stroke:var(--pc-one);stroke-width:2}
.ov-labs{pointer-events:none}
.ov-lead{stroke:var(--pc-one);stroke-width:1}
.ov-lab{font:600 13px var(--pc-serif);fill:var(--pc-gold2);paint-order:stroke;stroke:var(--pc-surface);stroke-width:3px;stroke-linejoin:round}
.ov-lab.one{fill:var(--pc-one)}
.ov-ext{stroke:var(--pc-gold);stroke-width:.75;stroke-dasharray:3 4;opacity:.8}
.ov-h{fill:var(--pc-surface);stroke:var(--pc-gold2);stroke-width:1.25}
.ov-one{fill:var(--pc-one);stroke:var(--pc-surface);stroke-width:1.5;cursor:ew-resize}
.ov-one.v{cursor:ns-resize}
.ov:not(.dragging) .ov-one:focus-visible{stroke:var(--pc-focus);stroke-width:3}
.ov-one:focus{outline:none}
.ov-hit{fill:transparent;stroke:none}
.ov-cap{font:italic 600 12px var(--pc-serif);fill:var(--pc-gold2);paint-order:stroke;stroke:var(--pc-surface);stroke-width:3px;stroke-linejoin:round;pointer-events:none}
.ov-ghost{fill:none;stroke:var(--pc-one);stroke-width:1;stroke-dasharray:2 3;pointer-events:none}
.ov-body{cursor:move}
.ov-body,.ov-h,.ov-one,.ov-hit{pointer-events:all;touch-action:none}
.pass .ov-body{pointer-events:none}
.ov-ring{fill:none;stroke:var(--pc-violet);stroke-width:1}
.ov-ring.base{stroke-width:1.6}
.ov-tri{fill:none;stroke:var(--pc-teal);stroke-width:1.2}
.ov-spiral{fill:none;stroke:var(--pc-gold2);stroke-width:1.6}
.ov-sq{fill:none;stroke:var(--pc-gold);stroke-width:.6;opacity:.7}`;

  function el(tag, a, parent) { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function pick(s) { const o = {}; if (s) for (const k in DEFAULTS) if (k in s && typeof s[k] === typeof DEFAULTS[k]) o[k] = s[k]; return o; }

  // Golden spiral of quarter arcs, clockwise: a square comes off the left, top, right, bottom of what remains.
  function spiralPath(x, y, w, h) {
    let d = "", side = 0;
    for (let i = 0; i < 10 && w > 1.5 && h > 1.5; i++) {
      const s = Math.min(w, h); let a, b;
      if (side === 0) { a = [x, y + s]; b = [x + s, y]; x += s; w -= s; }
      else if (side === 1) { a = [x, y]; b = [x + s, y + s]; y += s; h -= s; }
      else if (side === 2) { a = [x + w, y]; b = [x + w - s, y + s]; w -= s; }
      else { a = [x + s, y + h]; b = [x, y + h - s]; h -= s; }
      if (!d) d = `M${a[0]} ${a[1]}`;
      d += `A${s} ${s} 0 0 1 ${b[0]} ${b[1]}`;
      side = (side + 1) % 4;
    }
    return d;
  }
  function spiralSquares(g, x, y, w, h) {
    let side = 0;
    for (let i = 0; i < 8 && w > 2 && h > 2; i++) {
      const s = Math.min(w, h);
      if (side === 0) { el("line", { x1: x + s, y1: y, x2: x + s, y2: y + h, class: "ov-sq" }, g); x += s; w -= s; }
      else if (side === 1) { el("line", { x1: x, y1: y + s, x2: x + w, y2: y + s, class: "ov-sq" }, g); y += s; h -= s; }
      else if (side === 2) { el("line", { x1: x + w - s, y1: y, x2: x + w - s, y2: y + h, class: "ov-sq" }, g); w -= s; }
      else { el("line", { x1: x, y1: y + h - s, x2: x + w, y2: y + h - s, class: "ov-sq" }, g); h -= s; }
      side = (side + 1) % 4;
    }
  }

  function create(opts) {
    const o = opts || {};
    const container = o.container;
    if (!container) throw new Error("PhiOverlay.create needs a container element.");
    const S = Object.assign({}, DEFAULTS, pick(o.state));
    const size = o.size || (() => ({ W: container.clientWidth, H: container.clientHeight }));
    let lg = null, W = 1, H = 1, drag = null, version = 0, snap = null, refocus = null, ghost = null;
    const coarse = () => !!(root.matchMedia && root.matchMedia("(pointer:coarse)").matches);

    const host = document.createElement("div");
    host.setAttribute("data-phi-checker", "");
    // the host's own box is pinned inline with !important, so a page rule such as div{display:none} can't move or hide it
    let shown = true;
    const pin = () => { host.style.cssText = "all:initial!important;position:" + (o.fixed ? "fixed" : "absolute") + "!important;inset:0!important;display:" + (shown ? "block" : "none") + "!important;pointer-events:none!important;z-index:" + (o.fixed ? 2147483646 : 2) + "!important"; };
    pin();
    const shadow = host.attachShadow({ mode: "closed" });
    if ("adoptedStyleSheets" in shadow && typeof CSSStyleSheet === "function" && "replaceSync" in CSSStyleSheet.prototype) {
      const sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); shadow.adoptedStyleSheets = [sheet];
    } else { const st = document.createElement("style"); st.textContent = CSS; shadow.appendChild(st); }
    const svg = el("svg", {}, shadow);
    const g = el("g", { class: "ov", tabindex: "0", role: "group", "aria-roledescription": "measuring frame" }, svg);
    container.appendChild(host);

    // ---------- geometry ----------
    function frame() {
      const x = S.x * W, y = S.y * H, w = S.w * W;
      if (S.shape === "h") return { x, y, w, h: STRIP };
      if (S.shape === "v") return { x, y, w: STRIP, h: Math.min(H * 0.92, w) };
      return { x, y, w, h: S.h ? S.h * H : w / PHI };
    }
    // the unit (the length called 1) in px: the frame's short side, or φ of a strip's length, times Φ^unit
    function unitPx(f) {
      const base = S.shape === "frame" ? Math.min(f.w, f.h) : (S.shape === "h" ? f.w : f.h) * phi;
      return base * C.value(S.unit);
    }
    // The 1 slides along the primary edge (the top of a frame or horizontal strip, the left of a vertical strip) and snaps to its marks,
    // so it may sit at any power whose mark lies on that edge: at least MINMARK px from the start and no further than the edge's end.
    function unitRange(f) {
      const base = (S.shape === "frame" ? Math.min(f.w, f.h) : (S.shape === "h" ? f.w : f.h) * phi), len = S.shape === "v" ? f.h : f.w;
      let lo = UNIT_MAX, hi = UNIT_MIN;
      for (let n = UNIT_MIN; n <= UNIT_MAX; n++) { const d = base * C.value(n); if (d >= MINMARK && d <= len + 0.5) { if (n < lo) lo = n; if (n > hi) hi = n; } }
      return lo > hi ? [0, 0] : [lo, hi];
    }
    const fitUnit = () => { const r = unitRange(frame()); S.unit = clamp(Math.round(S.unit), r[0], r[1]); };
    // keep at least KEEP px of the frame inside the container
    function keepIn() {
      const f = frame();
      S.x = clamp(f.x, KEEP - f.w, W - KEEP) / W;
      S.y = clamp(f.y, KEEP - f.h, H - KEEP) / H;
    }

    // marks along a side: from (x0, y0) in direction (dx, dy), edge length len, outward normal (nx, ny)
    function sideMarks(x0, y0, dx, dy, len, nx, ny, u, handle) {
      const lo = S.more ? UNIT_MIN : -2, hi = S.more ? UNIT_MAX : 1;
      const list = C.marks(u, len, lo, hi, MINMARK);
      // I13: a label is drawn only where it clears the ones already placed (the 1 first, then the nearest powers); every tick stays
      const gap = dx ? 30 : 16, placed = [], show = new Set();
      for (const m of list.slice().sort((a, b) => Math.abs(a.n) - Math.abs(b.n) || b.n - a.n)) {
        if (placed.every((d) => Math.abs(d - m.d) >= gap)) { placed.push(m.d); show.add(m.n); }
      }
      for (const m of list) {
        const px = x0 + dx * m.d, py = y0 + dy * m.d, one = m.n === 0, t = one ? 11 : 7;
        // Extend phi marks: only the measured edge (where the 1 slides) runs on, square to it, across the whole drawing
        if (S.ext && handle) el("line", { x1: nx ? 0 : px, y1: ny ? 0 : py, x2: nx ? W : px, y2: ny ? H : py, class: "ov-ext" }, g);
        el("line", { x1: px, y1: py, x2: px + nx * t, y2: py + ny * t, class: "ov-tick" + (one ? " one" : "") }, g);
        if (!show.has(m.n)) continue;
        const tx = el("text", { x: px + nx * (t + 9), y: py + ny * (t + 9) + 4, "text-anchor": nx < 0 ? "end" : nx > 0 ? "start" : "middle", class: "ov-lab" + (one ? " one" : "") }, lg);
        tx.textContent = m.label;
        if (one && handle) {
          const ax = dy ? "y" : "x";
          // I14: within reach of a corner handle the 1's handle steps out from the edge on a short lead, so both stay reachable
          const near = Math.min(m.d, len - m.d) < 20;
          if (near) { el("line", { x1: px, y1: py, x2: px + nx * 16, y2: py + ny * 16, class: "ov-lead" }, g); }
          const hx = near ? px + nx * 16 : px, hy = near ? py + ny * 16 : py;
          if (coarse()) el("circle", { cx: hx, cy: hy, r: 22, class: "ov-hit", "data-h": "one", "data-ax": ax }, g);   // a finger-sized target (I12)
          const hd = el("circle", { cx: hx, cy: hy, r: 7, class: "ov-one" + (dy ? " v" : ""), "data-h": "one", "data-ax": ax, tabindex: "0", role: "slider",
            "aria-label": "The 1 mark, " + (dy ? "left" : "top") + " edge", "aria-orientation": dy ? "vertical" : "horizontal",
            "aria-valuemin": UNIT_MIN, "aria-valuemax": UNIT_MAX, "aria-valuenow": S.unit, "aria-valuetext": "1 at " + C.spoken(S.unit) + ", " + u.toFixed(1) + " px. [ and ] or the arrow keys step it." }, g);
          if (refocus === ax) { refocus = null; hd.focus({ preventScroll: true }); }
        }
      }
    }

    function label() {
      const what = S.shape === "frame" ? (S.h ? "Freed frame" : "Golden rectangle frame") : "Strip";
      return what + ", marked " + (S.unit === 0 ? "with the 1 on the short side" : "with the 1 at " + C.spoken(S.unit)) +
        ". Drag to move, pull a corner to resize" + (S.shape === "frame" ? " (Shift frees the golden shape)" : "") +
        ". Arrow keys move it, Shift with arrows moves further, plus and minus resize, [ and ] step the 1 along the scale, Escape hides it." +
        " Lengths are in CSS pixels, which browser zoom and the screen change; ratios between marks do not.";
    }

    const labelOpacity = () => (0.3 + 0.7 * S.op / 100).toFixed(3);
    // ---------- drawing ----------
    function render() {
      const s = size(); W = Math.max(1, s.W); H = Math.max(1, s.H);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      g.replaceChildren();
      fitUnit();
      const f = frame(), u = unitPx(f), cx = f.x + f.w / 2, cy = f.y + f.h / 2;
      // golden overlays first, under the frame
      if (S.circles) { const r0 = Math.min(f.w, f.h) / 2; for (let n = -4; n <= 3; n++) { const r = r0 * C.value(n); if (r > 2 && r < W * 1.2) el("circle", { cx, cy, r, class: "ov-ring" + (n === 0 ? " base" : "") }, g); } }
      if (S.tri && S.shape === "frame") {
        // golden triangle: apex at the top middle, legs : base = Φ, base on the bottom edge
        const hgt = f.h, base = 2 * hgt * Math.tan(Math.PI / 10), bx = cx - base / 2;
        const A = [cx, f.y], B = [bx + base, f.y + hgt], Cc = [bx, f.y + hgt];
        el("path", { d: `M${A}L${B}L${Cc}Z`, class: "ov-tri" }, g);
        // apex X, base Y Z: the cut from Z meets XY at D with YD = XY·φ², leaving the golden triangle Z Y D and a gnomon
        let P = [A, B, Cc];
        for (let i = 0; i < 6; i++) { const [X, Y, Z] = P, k = phi * phi, D = [Y[0] + (X[0] - Y[0]) * k, Y[1] + (X[1] - Y[1]) * k]; el("line", { x1: Z[0], y1: Z[1], x2: D[0], y2: D[1], class: "ov-tri" }, g); P = [Z, Y, D]; }
      }
      if (S.spiral && S.shape === "frame") { spiralSquares(g, f.x, f.y, f.w, f.h); el("path", { d: spiralPath(f.x, f.y, f.w, f.h), class: "ov-spiral" }, g); }
      // the frame; opacity softens the fill and the labels, never the lines
      lg = el("g", { class: "ov-labs", opacity: labelOpacity() }, g);
      el("rect", { x: f.x, y: f.y, width: f.w, height: f.h, class: "ov-fill ov-body", "fill-opacity": (S.op / 100 * 0.4).toFixed(3), "data-h": "move" }, g);
      el("rect", { x: f.x, y: f.y, width: f.w, height: f.h, class: "ov-edge" }, g);
      if (S.shape === "frame") {
        // the golden cut: the square off the left and the smaller golden rectangle beside it
        if (f.w >= f.h) el("line", { x1: f.x + f.h, y1: f.y, x2: f.x + f.h, y2: f.y + f.h, class: "ov-sq" }, g);
        sideMarks(f.x, f.y, 1, 0, f.w, 0, -1, u, true);                 // top, left to right
        sideMarks(f.x + f.w, f.y, 0, 1, f.h, 1, 0, u, false);           // right, top to bottom
        sideMarks(f.x + f.w, f.y + f.h, -1, 0, f.w, 0, 1, u, false);    // bottom, right to left
        sideMarks(f.x, f.y + f.h, 0, -1, f.h, -1, 0, u, true);          // left, bottom to top
      } else if (S.shape === "h") { sideMarks(f.x, f.y, 1, 0, f.w, 0, -1, u, true); sideMarks(f.x, f.y + f.h, 1, 0, f.w, 0, 1, u, false); }
      else { sideMarks(f.x, f.y + f.h, 0, -1, f.h, -1, 0, u, true); sideMarks(f.x + f.w, f.y + f.h, 0, -1, f.h, 1, 0, u, false); }
      // the scale's name, when the steps are expanded
      if (S.more && f.w > 150 && f.h > 44) { const cap = el("text", { x: f.x + 10, y: f.y + 18, class: "ov-cap" }, lg); cap.textContent = "Powers of φ · 1 at " + C.label(S.unit); }
      // corner handles
      const cs = S.shape === "frame" ? [[f.x, f.y, "nw"], [f.x + f.w, f.y, "ne"], [f.x + f.w, f.y + f.h, "se"], [f.x, f.y + f.h, "sw"]] : S.shape === "h" ? [[f.x + f.w, f.y + f.h / 2, "e"]] : [[f.x + f.w / 2, f.y, "n"]];
      for (const [hx, hy, k] of cs) if (coarse()) el("rect", { x: hx - 22, y: hy - 22, width: 44, height: 44, class: "ov-hit", "data-h": k, style: "cursor:pointer" }, g);
      for (const [hx, hy, k] of cs) el("rect", { x: hx - 6, y: hy - 6, width: 12, height: 12, rx: 2, class: "ov-h", "data-h": k, style: "cursor:" + (k === "e" ? "ew" : k === "n" ? "ns" : k === "nw" || k === "se" ? "nwse" : "nesw") + "-resize" }, g);
      if (drag && drag.h === "one" && ghost) { const gx = drag.ax === "x" ? ghost[0] : f.x, gy = drag.ax === "x" ? f.y : ghost[1]; el("circle", { cx: gx, cy: gy, r: 11, class: "ov-ghost" }, g); }
      g.classList.toggle("dragging", !!drag);
      g.setAttribute("aria-label", label());
      version++;
      if (o.onRender) o.onRender({ frame: f, unitPx: u, W, H, state: get(), dpr: root.devicePixelRatio || 1 });
    }

    // ---------- pointer ----------
    const toLocal = (e) => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) * W / (b.width || 1), (e.clientY - b.top) * H / (b.height || 1)]; };
    svg.addEventListener("pointerdown", (e) => {
      const h = e.target.getAttribute && e.target.getAttribute("data-h");
      if (!h || e.button > 0) return;
      e.preventDefault(); e.stopPropagation();
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* capture is a nicety */ }
      drag = { h, ax: e.target.getAttribute("data-ax"), p: toLocal(e), f: frame(), id: e.pointerId };
      g.focus({ preventScroll: true });
    });
    svg.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = toLocal(e), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1], f = drag.f, free = S.free || e.shiftKey;
      if (drag.h === "move") { S.x = (f.x + dx) / W; S.y = (f.y + dy) / H; keepIn(); }
      else if (drag.h === "one") {
        const t = drag.ax === "x" ? p[0] - f.x : f.y + f.h - p[1];
        ghost = p;
        const base = unitPx(f) / C.value(S.unit);
        const r = unitRange(f); S.unit = clamp(Math.round(Math.log(Math.max(4, t) / base) / Math.log(PHI)), r[0], r[1]);
      } else if (drag.h === "e") { S.w = Math.max(60, f.w + dx) / W; }
      else if (drag.h === "n") { const nh = Math.max(60, f.h - dy); S.y = (f.y + f.h - nh) / H; S.w = nh / W; }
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

    // ---------- keyboard (when the frame has focus) ----------
    g.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key, st = e.shiftKey ? 10 : 1; let hit = true;
      const onOne = e.target && e.target.getAttribute && e.target.getAttribute("data-h") === "one";
      if (onOne && (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown" || k === "Home" || k === "End")) {
        // on the 1 mark itself the arrows slide it: toward the far end of the edge raises the power
        const ax = e.target.getAttribute("data-ax"), rg = unitRange(frame()), up = ax === "x" ? k === "ArrowRight" : k === "ArrowUp";
        const down = ax === "x" ? k === "ArrowLeft" : k === "ArrowDown";
        S.unit = k === "Home" ? rg[0] : k === "End" ? rg[1] : clamp(S.unit + (up ? 1 : down ? -1 : 0), rg[0], rg[1]);
        e.preventDefault(); e.stopPropagation(); refocus = ax; render(); commit(); return;
      }
      if (onOne && (k === "[" || k === "]")) refocus = e.target.getAttribute("data-ax");
      if (k === "ArrowLeft") S.x -= st / W; else if (k === "ArrowRight") S.x += st / W;
      else if (k === "ArrowUp") S.y -= st / H; else if (k === "ArrowDown") S.y += st / H;
      else if (k === "+" || k === "=") { S.w *= 1.03; if (S.h) S.h *= 1.03; } else if (k === "-" || k === "_") { S.w /= 1.03; if (S.h) S.h /= 1.03; }
      else if (k === "[") S.unit = Math.max(UNIT_MIN, S.unit - 1); else if (k === "]") S.unit = Math.min(UNIT_MAX, S.unit + 1);
      else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); hide(); return; }
      else hit = false;
      if (hit) { e.preventDefault(); e.stopPropagation(); keepIn(); render(); commit(); }
    });

    // ---------- public ----------
    function get() { return Object.assign({}, S); }
    function commit() { if (o.onCommit) o.onCommit(get()); }
    function set(part, quiet) { Object.assign(S, pick(part)); render(); if (!quiet) commit(); }
    function hide() { if (!shown) return; drag = null; shown = false; host.hidden = true; pin(); if (o.onHide) o.onHide(); }
    function show(focus) { const was = !shown; shown = true; host.hidden = false; pin(); render(); if (focus) g.focus({ preventScroll: true }); if (was && o.onShow) o.onShow(); }
    // a copy of the drawing with its colors written in, for a loupe outside the shadow root
    function snapshot() {
      if (snap && snap.v === version) return snap.node.cloneNode(true);
      const copy = g.cloneNode(true), a = g.querySelectorAll("*"), b = copy.querySelectorAll("*");
      const props = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-dasharray", "opacity", "font", "paint-order", "stroke-linejoin"];
      for (let i = 0; i < a.length; i++) { const cs = getComputedStyle(a[i]); b[i].setAttribute("style", props.map((p) => p + ":" + cs.getPropertyValue(p)).join(";")); }
      copy.removeAttribute("tabindex"); copy.removeAttribute("role"); copy.removeAttribute("aria-label"); copy.removeAttribute("aria-roledescription");
      snap = { v: version, node: copy };
      return copy.cloneNode(true);
    }
    function destroy() { host.remove(); }

    render();
    return {
      host, get, set, render, show, hide, snapshot, destroy,
      frame, unitPx: () => unitPx(frame()),
      visible: () => shown,
      focus: () => g.focus({ preventScroll: true }),
      passBody: (on) => svg.classList.toggle("pass", !!on),   // let clicks on the frame's body fall through (measuring)
      theme: (t) => (t ? host.setAttribute("data-theme", t) : host.removeAttribute("data-theme")),
    };
  }

  root.PhiOverlay = Object.freeze({ create, DEFAULTS, UNIT_MIN, UNIT_MAX });
})(typeof globalThis !== "undefined" ? globalThis : this);
