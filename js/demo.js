// Phi Checker demo page: the instrument drawn over a temple front, the Φ box, the ladder and the feature list.
// S3 keeps the settled artifact's script as one file. S4 splits the phi math into js/phi-core.js and the frame into js/overlay.js.
{
const PHI = (1 + Math.sqrt(5)) / 2, phi = PHI - 1, NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);
const store = { get(k, d) { try { const v = localStorage.getItem("phiChecker." + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem("phiChecker." + k, JSON.stringify(v)); } catch {} } };

// exact powers: Φ^n = (L_n + F_n √5) / 2
// F(-k) = (-1)^(k+1) F(k), L(-k) = (-1)^k L(k)
function fibLuc(n) { let f0 = 0, f1 = 1, l0 = 2, l1 = 1; const k = Math.abs(n); for (let i = 0; i < k; i++) { [f0, f1] = [f1, f0 + f1]; [l0, l1] = [l1, l0 + l1]; } if (n < 0 && k % 2 === 0) f0 = -f0; if (n < 0 && k % 2 === 1) l0 = -l0; return { F: f0, L: l0 }; }
const powVal = (n) => { const { F, L } = fibLuc(n); return (L + F * Math.sqrt(5)) / 2; };
const sup = (n) => String(n).split("").map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"["0123456789".indexOf(c)] || "").join("");
const pname = (n) => n === 0 ? "1" : n === 1 ? "Φ" : n === -1 ? "φ" : n > 0 ? "Φ" + sup(n) : "φ" + sup(-n);
const exactText = (n) => { const { F, L } = fibLuc(n); if (n === 0) return "1"; const fs = F === 0 ? "" : (F > 0 ? " + " : " − ") + (Math.abs(F) === 1 ? "" : Math.abs(F)) + "√5"; return "(" + L + fs + ") / 2"; };
const nearest = (r) => { const n = Math.round(Math.log(r) / Math.log(PHI)); const v = powVal(n); return { n, v, gap: (r / v - 1) * 100 }; };

// ---------- ladder ----------
{
  const rows = []; for (let n = 4; n >= -4; n--) rows.push(n);
  const max = powVal(4);
  $("ladder").innerHTML = rows.map((n) => `<div class="rung${n === 0 ? " one" : ""}"><span class="p">${pname(n)}</span><span class="t" style="width:${(powVal(n) / max * 100).toFixed(2)}%"></span><span class="x">${exactText(n)}</span><span class="d num">${powVal(n).toFixed(10)}</span></div>`).join("");
}

// ---------- features ----------
{
  const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const F = [
    [ic('<rect x="2.5" y="6" width="19" height="11.7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M14.2 6v11.7" stroke="currentColor"/>'), "Golden rectangle frame", "Φ and φ marked on all four edges, running clockwise from the top left. Drag it anywhere; pull a corner to size it, held golden unless you free it."],
    ["Φ", "Powers of φ", "Slide the 1 along an edge and the labels step up or down the scale: φ², φ, 1, Φ, Φ², Φ³ and on."],
    [ic('<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" opacity=".55"/>'), "Opacity and extended marks", "See through the frame to what is under it, and run each mark on as a guide line, square to the edge it measures."],
    [ic('<rect x="2" y="10" width="20" height="4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.6 10v4M14.4 10v4" stroke="currentColor"/>'), "Minimize to a strip", "A long, narrow ruler across or down the screen. Labels condense to symbols that name themselves on hover and open a menu on a click."],
    [ic('<g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="6" r="2.2"/><path d="M6.7 16.6L17.3 7.4"/></g>'), "Click to measure", "Click point after point, snapping to corners nearby, then Measure: each length, each ratio, the nearest power of Φ and how far off it is."],
    [ic('<g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="3.8"/></g>'), "Golden circles, triangles, spirals", "Concentric rings growing by Φ outward and shrinking by φ inward, the golden triangle and its gnomon, and the golden spiral, turning clockwise."],
    [ic('<g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6" stroke-linecap="round"/></g>'), "Magnifier", "A loupe on the cursor or just beside it, from 2× to 13×, stepped with + and −."],
    [ic('<path d="M4 20h16M7 20V9l5-5 5 5v11" fill="none" stroke="currentColor" stroke-width="1.5"/>'), "For design and building", "Check a layout, a logo, a facade or a photograph against the golden scale, at the size you see it."],
  ];
  $("feat").innerHTML = F.map(([g, h, p]) => `<div><span class="g">${g}</span><h3>${h}</h3><p>${p}</p></div>`).join("");
}

// ---------- strip in the Φ box ----------
{
  const svg = $("strip"), r = $("strip-len");
  const draw = () => {
    const L = +r.value, x0 = 10, a = L * phi, b = L - a, y = 44;
    svg.innerHTML = `<rect x="${x0}" y="${y - 14}" width="${L}" height="28" rx="3" style="fill:var(--goldsoft);stroke:var(--gold2)" stroke-width="1.2"/>
      <line x1="${x0 + a}" y1="${y - 22}" x2="${x0 + a}" y2="${y + 22}" style="stroke:var(--gold2)" stroke-width="1.6"/>
      <circle cx="${x0 + a}" cy="${y - 22}" r="3" style="fill:var(--gold2)"/>
      <line x1="${x0}" y1="${y + 26}" x2="${x0 + a}" y2="${y + 26}" style="stroke:var(--parta)" stroke-width="2.4"/>
      <line x1="${x0 + a}" y1="${y + 26}" x2="${x0 + L}" y2="${y + 26}" style="stroke:var(--gold2)" stroke-width="2.4"/>
      <text x="${x0 + a / 2}" y="${y + 6}" text-anchor="middle"  font-style="italic" font-weight="600" font-size="16" style="fill:var(--parta);font-family:var(--serif)">a</text>
      <text x="${x0 + a + b / 2}" y="${y + 6}" text-anchor="middle"  font-style="italic" font-weight="600" font-size="16" style="fill:var(--gold2);font-family:var(--serif)">b</text>`;
    $("strip-out").textContent = "a = " + a.toFixed(1) + ", b = " + b.toFixed(1) + " units; a ÷ b = " + (a / b).toFixed(6) + " = Φ";
  };
  r.addEventListener("input", draw); draw();
}

// ---------- the instrument ----------
const stage = $("stage"), scene = $("scene"), world = $("world");
const DEF = { x: 0.13, y: 0.13, w: 0.74, unit: 0, shape: "frame", op: 16, ext: false, more: false, free: false, circles: false, tri: false, spiral: false, zoom: 3, at: "off" };
const S = Object.assign({}, DEF, store.get("state", {}));
let W = 800, H = 494, measuring = false, pts = [], loupeOn = false, hover = null, snaps = [];

function el(tag, a, parent) { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; }
const save = () => store.set("state", { x: S.x, y: S.y, w: S.w, h: S.h, unit: S.unit, shape: S.shape, op: S.op, ext: S.ext, more: S.more, free: S.free, circles: S.circles, tri: S.tri, spiral: S.spiral, zoom: S.zoom, at: S.at });

// frame in px
function frame() {
  const w = S.w * W, h = S.shape === "frame" ? (S.h ? S.h * H : w / PHI) : S.shape === "h" ? 30 : w;
  if (S.shape === "v") return { x: S.x * W, y: S.y * H, w: 30, h: Math.min(H * 0.92, S.w * W / PHI * PHI) };
  return { x: S.x * W, y: S.y * H, w, h };
}
// the unit (length called 1) in px: short side × Φ^unit
function unitPx(f) { const base = S.shape === "frame" ? Math.min(f.w, f.h) : (S.shape === "h" ? f.w : f.h) * phi; return base * powVal(S.unit); }

// ---------- temple front (drawn for this page) ----------
function drawScene(g) {
  snaps = [];
  const gw = Math.min(W * 0.74, H * 0.78 * PHI), gh = gw / PHI, gx = (W - gw) / 2, gy = H * 0.08 + (H * 0.84 - gh) / 2;
  el("rect", { x: 0, y: gy + gh, width: W, height: H - gy - gh, class: "st-ground" }, g);
  el("circle", { cx: gx + gw * 0.82, cy: gy + gh * 0.16, r: gh * 0.2, class: "st-sun" }, g);
  // heights: pediment φ³, entablature φ⁵, columns φ, steps φ⁶ of the whole (φ³ + φ⁵ + φ + φ⁶ = 1)
  const ped = gh * phi ** 3, ent = gh * phi ** 5, base = gh * phi ** 6;
  const colTop = gy + ped + ent, colBot = colTop + gh * phi;
  // pediment
  el("path", { d: `M${gx} ${gy + ped}L${gx + gw / 2} ${gy}L${gx + gw} ${gy + ped}Z`, class: "st-stone" }, g);
  el("path", { d: `M${gx + gw * 0.1} ${gy + ped * 0.86}L${gx + gw / 2} ${gy + ped * 0.18}L${gx + gw * 0.9} ${gy + ped * 0.86}Z`, class: "st-line" }, g);
  el("rect", { x: gx, y: gy + ped, width: gw, height: ent, class: "st-stone" }, g);
  el("rect", { x: gx, y: gy + ped + ent * 0.62, width: gw, height: ent * 0.38, class: "st-shade" }, g);
  // columns
  const n = 6, cw = gw * 0.072, gap = (gw * 0.9 - n * cw) / (n - 1), c0 = gx + gw * 0.05;
  for (let i = 0; i < n; i++) {
    const cx = c0 + i * (cw + gap);
    el("rect", { x: cx - cw * 0.12, y: colTop, width: cw * 1.24, height: cw * 0.28, class: "st-stone" }, g);
    el("rect", { x: cx, y: colTop + cw * 0.28, width: cw, height: colBot - colTop - cw * 0.28, class: "st-col" }, g);
    el("rect", { x: cx + cw * 0.62, y: colTop + cw * 0.28, width: cw * 0.38, height: colBot - colTop - cw * 0.28, class: "st-shade" }, g);
    snaps.push([cx, colBot], [cx + cw, colBot]);
  }
  // steps
  const s3 = base / 3;
  for (let i = 0; i < 3; i++) el("rect", { x: gx - i * gw * 0.018, y: colBot + i * s3, width: gw + i * gw * 0.036, height: s3, class: "st-stone" }, g);
  snaps.push([gx, gy + ped], [gx + gw, gy + ped], [gx + gw / 2, gy], [gx, colTop], [gx + gw, colTop], [gx, colBot], [gx + gw, colBot], [gx - 2 * gw * 0.018, gy + gh], [gx + gw + 2 * gw * 0.018, gy + gh], [gx, gy + gh], [gx + gw, gy + gh]);
  return { gx, gy, gw, gh };
}

// marks along a side: from (x0,y0) direction (dx,dy), length L, normal (nx,ny) pointing out
function sideMarks(g, x0, y0, dx, dy, L, nx, ny, u, handle) {
  const lo = S.more ? -6 : -2, hi = S.more ? 6 : 1;
  for (let n = lo; n <= hi; n++) {
    const d = u * powVal(n);
    if (d > L + 0.5 || d < 6) continue;
    const px = x0 + dx * d, py = y0 + dy * d, t = n === 0 ? 11 : 7;
    if (S.ext) el("line", { x1: px - nx * 4000, y1: py - ny * 4000, x2: px + nx * 4000, y2: py + ny * 4000, class: "ov-ext" }, g);
    el("line", { x1: px, y1: py, x2: px + nx * t, y2: py + ny * t, class: "ov-tick" + (n === 0 ? " one" : "") }, g);
    const lx = px + nx * (t + 9) + (dx ? 0 : 0), ly = py + ny * (t + 9) + 4;
    const tx = el("text", { x: lx, y: ly, "text-anchor": nx < 0 ? "end" : nx > 0 ? "start" : "middle", class: "ov-lab" + (n === 0 ? " one" : "") }, g);
    tx.textContent = pname(n);
    if (n === 0 && handle) { const h = el("circle", { cx: px, cy: py, r: 7, class: "ov-one" + (dy ? " v" : ""), "data-h": "one", "data-ax": dy ? "y" : "x" }, g); h.dataset.x0 = x0; h.dataset.y0 = y0; }
  }
}

function spiralPath(x, y, w, h) {
  let d = "", side = 0, started = false;
  for (let i = 0; i < 10 && w > 1.5 && h > 1.5; i++) {
    const s = Math.min(w, h); let a, b, c;
    // clockwise: square at left, top, right, bottom of the remaining rectangle
    if (side === 0) { a = [x, y + s]; b = [x + s, y]; x += s; w -= s; }
    else if (side === 1) { a = [x, y]; b = [x + s, y + s]; y += s; h -= s; }
    else if (side === 2) { a = [x + w, y]; b = [x + w - s, y + s]; w -= s; }
    else { a = [x + s, y + h]; b = [x, y + h - s]; h -= s; }
    if (!started) { d += `M${a[0]} ${a[1]}`; started = true; }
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

function render() {
  W = Math.max(300, stage.clientWidth); H = Math.round(W / PHI);
  scene.setAttribute("viewBox", `0 0 ${W} ${H}`); scene.setAttribute("width", W); scene.setAttribute("height", H);
  world.replaceChildren();
  el("rect", { x: 0, y: 0, width: W, height: H, style: "fill:var(--sky)" }, world);
  drawScene(el("g", {}, world));
  const f = frame(), u = unitPx(f), ov = el("g", { id: "ov" }, world);
  // golden overlays first, under the frame
  const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  if (S.circles) { const r0 = Math.min(f.w, f.h) / 2; for (let n = -4; n <= 3; n++) { const r = r0 * powVal(n); if (r > 2 && r < W * 1.2) el("circle", { cx, cy, r, class: "ov-ring" + (n === 0 ? " base" : "") }, ov); } }
  if (S.tri && S.shape === "frame") {
    // golden triangle: apex at top middle, legs : base = Φ, base on the bottom edge
    const hgt = f.h, base = 2 * hgt * Math.tan(Math.PI / 10), bx = cx - base / 2;
    const A = [cx, f.y], B = [bx + base, f.y + hgt], C = [bx, f.y + hgt];
    el("path", { d: `M${A}L${B}L${C}Z`, class: "ov-tri" }, ov);
    // nested: point D on AB with BD = base, splitting into a smaller golden triangle and a gnomon
    let P = [A, B, C];
    // apex X, base Y Z: the cut from Z meets XY at D with YD = XY·φ², leaving the golden triangle Z Y D and a gnomon
    for (let i = 0; i < 6; i++) { const [X, Y, Z] = P, k = phi * phi, D = [Y[0] + (X[0] - Y[0]) * k, Y[1] + (X[1] - Y[1]) * k]; el("line", { x1: Z[0], y1: Z[1], x2: D[0], y2: D[1], class: "ov-tri" }, ov); P = [Z, Y, D]; }
  }
  if (S.spiral && S.shape === "frame") { spiralSquares(ov, f.x, f.y, f.w, f.h); el("path", { d: spiralPath(f.x, f.y, f.w, f.h), class: "ov-spiral" }, ov); }
  // frame
  const body = el("rect", { x: f.x, y: f.y, width: f.w, height: f.h, class: "ov-fill ov-body", "fill-opacity": S.op / 100, "data-h": "move" }, ov);
  el("rect", { x: f.x, y: f.y, width: f.w, height: f.h, class: "ov-edge", "pointer-events": "none" }, ov);
  if (S.shape === "frame") {
    // golden cut lines inside the frame (the square and the smaller golden rectangle)
    const s = Math.min(f.w, f.h);
    if (f.w >= f.h) el("line", { x1: f.x + s, y1: f.y, x2: f.x + s, y2: f.y + f.h, class: "ov-sq", "pointer-events": "none" }, ov);
    sideMarks(ov, f.x, f.y, 1, 0, f.w, 0, -1, u, true);                 // top, left to right
    sideMarks(ov, f.x + f.w, f.y, 0, 1, f.h, 1, 0, u, false);           // right, top to bottom
    sideMarks(ov, f.x + f.w, f.y + f.h, -1, 0, f.w, 0, 1, u, false);    // bottom, right to left
    sideMarks(ov, f.x, f.y + f.h, 0, -1, f.h, -1, 0, u, true);          // left, bottom to top
  } else if (S.shape === "h") { sideMarks(ov, f.x, f.y, 1, 0, f.w, 0, -1, u, true); sideMarks(ov, f.x, f.y + f.h, 1, 0, f.w, 0, 1, u, false); }
  else { sideMarks(ov, f.x, f.y + f.h, 0, -1, f.h, -1, 0, u, true); sideMarks(ov, f.x + f.w, f.y + f.h, 0, -1, f.h, 1, 0, u, false); }
  // corner handles
  const cs = S.shape === "frame" ? [[f.x, f.y, "nw"], [f.x + f.w, f.y, "ne"], [f.x + f.w, f.y + f.h, "se"], [f.x, f.y + f.h, "sw"]] : S.shape === "h" ? [[f.x + f.w, f.y + f.h / 2, "e"]] : [[f.x + f.w / 2, f.y, "n"]];
  for (const [hx, hy, k] of cs) el("rect", { x: hx - 6, y: hy - 6, width: 12, height: 12, rx: 2, class: "ov-h", "data-h": k, style: "cursor:" + (k === "e" ? "ew" : k === "n" ? "ns" : k === "nw" || k === "se" ? "nwse" : "nesw") + "-resize" }, ov);
  // measuring
  if (measuring) {
    const mg = el("g", {}, world);
    for (const [sx, sy] of snaps) el("circle", { cx: sx, cy: sy, r: 4, class: "snap" }, mg);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "ms-seg" }, mg); const t = el("text", { x: (a[0] + b[0]) / 2 + 6, y: (a[1] + b[1]) / 2 - 6, class: "ms-lab" }, mg); t.textContent = String.fromCharCode(64 + i) + String.fromCharCode(65 + i); }
    pts.forEach(([x, y], i) => { el("circle", { cx: x, cy: y, r: 5, class: "ms-pt" }, mg); const t = el("text", { x: x + 8, y: y + 14, class: "ms-lab" }, mg); t.textContent = String.fromCharCode(65 + i); });
  }
  ov.setAttribute("tabindex", "0"); ov.setAttribute("role", "group");
  ov.setAttribute("aria-label", "Phi Checker frame. Arrow keys move it, Shift with arrows moves further, plus and minus resize, [ and ] step the 1 along the scale.");
  readout(f, u);
  if (loupeOn && hover) moveLoupe(hover[0], hover[1]);
}

function readout(f, u) {
  const r = f.w / f.h, nr = nearest(r);
  const parts = S.shape === "frame"
    ? [`Frame <b>${f.w.toFixed(1)} × ${f.h.toFixed(1)}</b> px`, `ratio <b>${r.toFixed(6)}</b>`, nr.n === 1 && Math.abs(nr.gap) < 1e-9 ? `= <b>Φ</b>` : `≈ ${pname(nr.n)} (${nr.gap >= 0 ? "+" : ""}${nr.gap.toFixed(2)}%)`]
    : [`Strip <b>${Math.max(f.w, f.h).toFixed(1)}</b> px long`];
  parts.push(`1 = <b>${u.toFixed(1)}</b> px`);
  $("read").innerHTML = parts.join(" · ");
}

// ---------- pointer ----------
let drag = null;
const toLocal = (e) => { const b = scene.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
stage.addEventListener("pointerdown", (e) => {
  const p = toLocal(e), h = e.target.dataset && e.target.dataset.h;
  if (measuring && h !== "one" && !(h && h !== "move")) { addPoint(p); return; }
  if (!h) return;
  e.preventDefault(); stage.setPointerCapture(e.pointerId);
  const f = frame(); drag = { h, p, f, S0: { x: S.x, y: S.y, w: S.w, h: S.h, unit: S.unit } , el: e.target };
});
stage.addEventListener("pointermove", (e) => {
  const p = toLocal(e); hover = p;
  if (loupeOn) moveLoupe(p[0], p[1]);
  if (!drag) return;
  const dx = p[0] - drag.p[0], dy = p[1] - drag.p[1], f = drag.f, free = S.free || e.shiftKey;
  if (drag.h === "move") { S.x = drag.S0.x + dx / W; S.y = drag.S0.y + dy / H; }
  else if (drag.h === "one") {
    const t = drag.el.dataset.ax === "x" ? (p[0] - f.x) : (f.y + f.h - p[1]);
    const base = unitPx(f) / powVal(S.unit);
    const k = Math.log(Math.max(4, t) / base) / Math.log(PHI);
    S.unit = Math.max(-6, Math.min(6, Math.round(k)));
  } else if (drag.h === "e") { S.w = Math.max(60, f.w + dx) / W; }
  else if (drag.h === "n") { const nh = Math.max(60, f.h - dy); S.y = (f.y + f.h - nh) / H; S.w = nh / W; }
  else {
    const right = drag.h.includes("e"), bottom = drag.h.includes("s");
    let nw = Math.max(48, f.w + (right ? dx : -dx)), nh = Math.max(30, f.h + (bottom ? dy : -dy));
    if (!free) { if (Math.abs(dx) >= Math.abs(dy) * PHI) nh = nw / PHI; else nw = nh * PHI; S.h = 0; }
    else S.h = nh / H;
    S.w = nw / W;
    S.x = (right ? f.x : f.x + f.w - nw) / W; S.y = (bottom ? f.y : f.y + f.h - nh) / H;
  }
  render();
});
const end = () => { if (drag) { drag = null; save(); } };
stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
stage.addEventListener("pointerleave", () => { hover = null; if (loupeOn) $("loupe").style.display = "none"; });

// keyboard on the frame
scene.addEventListener("keydown", (e) => {
  const k = e.key, st = e.shiftKey ? 10 : 1; let hit = true;
  if (k === "ArrowLeft") S.x -= st / W; else if (k === "ArrowRight") S.x += st / W;
  else if (k === "ArrowUp") S.y -= st / H; else if (k === "ArrowDown") S.y += st / H;
  else if (k === "+" || k === "=") { S.w *= 1.03; if (S.h) S.h *= 1.03; } else if (k === "-" || k === "_") { S.w /= 1.03; if (S.h) S.h /= 1.03; }
  else if (k === "[") S.unit = Math.max(-6, S.unit - 1); else if (k === "]") S.unit = Math.min(6, S.unit + 1);
  else hit = false;
  if (hit) { e.preventDefault(); render(); save(); const o = $("ov"); if (o) o.focus(); }
});
document.addEventListener("keydown", (e) => {
  if (loupeOn && (e.key === "+" || e.key === "-") && document.activeElement && document.activeElement.closest && !document.activeElement.closest("#scene")) { stepZoom(e.key === "+" ? 1 : -1); }
  if (e.key === "Escape") { closeMenus(); if (measuring) setMeasure(false); }
});

// ---------- menus ----------
const menus = [["b-powers", "m-powers"], ["b-look", "m-look"], ["b-shape", "m-shape"], ["b-loupe", "m-loupe"]];
function closeMenus(except) { for (const [b, m] of menus) if (b !== except) { $(m).hidden = true; $(b).setAttribute("aria-expanded", "false"); } }
for (const [b, m] of menus) $(b).addEventListener("click", () => {
  const open = $(m).hidden; closeMenus(b); $(m).hidden = !open; $(b).setAttribute("aria-expanded", String(open));
  if (open) { const bb = $(b).getBoundingClientRect(), db = $("dock").getBoundingClientRect(), mw = Math.min(330, db.width - 12); $(m).style.left = Math.max(6, Math.min(bb.left - db.left, db.width - mw - 6)) + "px"; }
});
document.addEventListener("click", (e) => { if (!e.target.closest(".menu") && !e.target.closest(".sym")) closeMenus(); });

$("o-more").checked = S.more; $("o-more").addEventListener("change", (e) => { S.more = e.target.checked; render(); save(); });
$("o-up").addEventListener("click", () => { S.unit = Math.min(6, S.unit + 1); render(); save(); });
$("o-down").addEventListener("click", () => { S.unit = Math.max(-6, S.unit - 1); render(); save(); });
$("o-op").value = S.op; $("o-op").addEventListener("input", (e) => { S.op = +e.target.value; const b = document.querySelector("#ov .ov-body"); if (b) b.setAttribute("fill-opacity", S.op / 100); save(); });
$("o-ext").checked = S.ext; $("o-ext").addEventListener("change", (e) => { S.ext = e.target.checked; render(); save(); });
$("o-free").checked = S.free; $("o-free").addEventListener("change", (e) => { S.free = e.target.checked; save(); });
const shapeBtns = [...document.querySelectorAll("[data-shape]")];
const syncShape = () => shapeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.shape === S.shape)));
shapeBtns.forEach((b) => b.addEventListener("click", () => { S.shape = b.dataset.shape; if (S.shape !== "frame") S.h = 0; syncShape(); render(); save(); }));
syncShape();
const tog = (id, key) => { const b = $(id); b.setAttribute("aria-pressed", String(!!S[key])); b.addEventListener("click", () => { S[key] = !S[key]; b.setAttribute("aria-pressed", String(S[key])); if (S[key] && S.shape !== "frame") { S.shape = "frame"; syncShape(); } render(); save(); }); };
tog("b-circles", "circles"); tog("b-tri", "tri"); tog("b-spiral", "spiral");
$("b-reset").addEventListener("click", () => { Object.assign(S, DEF, { h: 0 }); ["b-circles", "b-tri", "b-spiral"].forEach((i) => $(i).setAttribute("aria-pressed", "false")); $("o-more").checked = false; $("o-ext").checked = false; $("o-free").checked = false; $("o-op").value = DEF.op; syncShape(); render(); save(); });

// ---------- measure ----------
function setMeasure(on) { measuring = on; $("b-measure").setAttribute("aria-pressed", String(on)); $("measure").hidden = !on; if (!on) { pts = []; $("m-out").replaceChildren(); } render(); }
$("b-measure").addEventListener("click", () => setMeasure(!measuring));
function addPoint(p) {
  let best = null, bd = 14;
  for (const s of snaps) { const d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < bd) { bd = d; best = s; } }
  pts.push(best ? [best[0], best[1]] : p);
  $("m-count").textContent = pts.length + " point" + (pts.length === 1 ? "" : "s") + ". Press Measure when you have two or more.";
  render();
}
$("m-clear").addEventListener("click", () => { pts = []; $("m-out").replaceChildren(); $("m-count").textContent = "Click points on the drawing. Each click snaps to a corner nearby."; render(); });
$("m-run").addEventListener("click", () => {
  const out = $("m-out"); out.replaceChildren();
  if (pts.length < 2) { const li = document.createElement("li"); li.textContent = "Place at least two points first."; out.append(li); return; }
  const seg = []; for (let i = 1; i < pts.length; i++) seg.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const name = (i) => String.fromCharCode(65 + i) + String.fromCharCode(66 + i);
  seg.forEach((d, i) => { const li = document.createElement("li"); li.textContent = name(i) + " = " + d.toFixed(1) + " px"; out.append(li); });
  for (let i = 1; i < seg.length; i++) {
    const r = Math.max(seg[i], seg[i - 1]) / Math.min(seg[i], seg[i - 1]), nr = nearest(r), li = document.createElement("li");
    const big = seg[i] >= seg[i - 1] ? name(i) : name(i - 1), small = big === name(i) ? name(i - 1) : name(i);
    li.innerHTML = ""; const a = document.createElement("span"); a.textContent = big + " ÷ " + small + " = " + r.toFixed(4) + " ≈ ";
    const b = document.createElement("span"); b.className = Math.abs(nr.gap) < 1 ? "hit" : ""; b.textContent = pname(nr.n);
    const c = document.createElement("span"); c.className = "gap"; c.textContent = " (" + (nr.gap >= 0 ? "+" : "") + nr.gap.toFixed(2) + "%)";
    li.append(a, b, c); out.append(li);
  }
});

// ---------- magnifier ----------
const ZOOMS = [2, 3, 5, 8, 10, 13];
$("zooms").innerHTML = ZOOMS.map((z) => `<button type="button" class="chip" data-z="${z}" aria-pressed="${z === S.zoom}">${z}×</button>`).join("");
const syncZoom = () => { document.querySelectorAll("[data-z]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.z === S.zoom))); $("lz").textContent = S.zoom + "×"; };
document.querySelectorAll("[data-z]").forEach((b) => b.addEventListener("click", () => { S.zoom = +b.dataset.z; syncZoom(); save(); if (hover) moveLoupe(...hover); }));
const atBtns = [...document.querySelectorAll("[data-at]")];
const syncAt = () => atBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.at === S.at)));
atBtns.forEach((b) => b.addEventListener("click", () => { S.at = b.dataset.at; syncAt(); save(); }));
function stepZoom(d) { const i = Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(S.zoom) + d)); S.zoom = ZOOMS[i]; syncZoom(); save(); if (hover) moveLoupe(...hover); }
function setLoupe(on) { loupeOn = on; $("o-loupe").checked = on; $("b-loupe").setAttribute("aria-pressed", String(on)); if (!on) $("loupe").style.display = "none"; }
$("o-loupe").addEventListener("change", (e) => setLoupe(e.target.checked));
function moveLoupe(x, y) {
  const L = $("loupe"), b = scene.getBoundingClientRect(), k = b.width / W, D = 168, sz = D / k / S.zoom;
  const ls = $("lsvg"); ls.setAttribute("viewBox", `${x - sz / 2} ${y - sz / 2} ${sz} ${sz}`);
  const lx = $("lx"); lx.replaceChildren();
  el("line", { x1: x - sz * 0.12, y1: y, x2: x + sz * 0.12, y2: y, style: "stroke:var(--accent)", "stroke-width": 1.2 / S.zoom }, lx);
  el("line", { x1: x, y1: y - sz * 0.12, x2: x, y2: y + sz * 0.12, style: "stroke:var(--accent)", "stroke-width": 1.2 / S.zoom }, lx);
  let px = x * k - D / 2, py = y * k - D / 2;
  if (S.at === "off") { px += D * 0.62; py -= D * 0.62; if (py < 4) py += D * 1.24; if (px + D > b.width - 4) px -= D * 1.24; }
  L.style.left = px + "px"; L.style.top = py + "px"; L.style.display = "block";
}
syncZoom(); syncAt();

// ---------- zoom note ----------
function zoomNote() {
  const dpr = window.devicePixelRatio || 1;
  $("zoom").innerHTML = `This screen now: <b>${dpr.toFixed(2)}</b> device pixels per CSS pixel, so one CSS pixel spans ${dpr.toFixed(2)} of the screen's own. Browser zoom changes this number too; ratios between marks do not change.`;
}
zoomNote(); window.addEventListener("resize", zoomNote);

const ro = new ResizeObserver(() => render()); ro.observe(stage);
render();
}
