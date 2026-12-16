// Phi Checker demo page: the temple front under the overlay, the dock, measuring, the loupe, the Φ box, the ladder
// and the feature list. The phi math is in js/phi-core.js and the frame in js/overlay.js; both load before this file.
{
const C = window.PhiCore, PHI = C.PHI, phi = C.phi, NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);
const store = { get(k, d) { try { const v = localStorage.getItem("phiChecker." + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem("phiChecker." + k, JSON.stringify(v)); } catch {} } };

// ---------- ladder ----------
{
  // bars on a log scale: each rung is one equal step longer, a factor of Φ
  const lo = -4, hi = 4, rows = []; for (let n = hi; n >= lo; n--) rows.push(C.power(n));
  $("ladder").innerHTML = rows.map((p) => `<div class="rung${p.n === 0 ? " one" : ""}"><span class="p">${p.label}</span><span class="t" style="width:${((p.n - lo + 1) / (hi - lo + 1) * 100).toFixed(2)}%"></span><span class="x">${p.text}</span><span class="d num">${p.value.toFixed(10)}</span></div>`).join("");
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
const PAGE_DEF = { zoom: 3, at: "off" };
const ZOOMS = [2, 3, 5, 8, 10, 13];
const saved = store.get("state", {});
const P = { zoom: [2, 3, 5, 8, 10, 13].includes(saved.zoom) ? saved.zoom : PAGE_DEF.zoom, at: saved.at === "on" ? "on" : PAGE_DEF.at };
let W = 800, H = 494, measuring = false, pts = [], loupeOn = false, hover = null, snaps = [], ov = null;

function el(tag, a, parent) { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; }
const save = () => { if (ov) store.set("state", Object.assign(ov.get(), P)); };

// ---------- temple front (drawn for this page) ----------
function drawScene(g) {
  snaps = [];
  const gw = Math.min(W * 0.74, H * 0.78 * PHI), gh = gw / PHI, gx = (W - gw) / 2, gy = H * 0.08 + (H * 0.84 - gh) / 2;
  el("rect", { x: 0, y: gy + gh, width: W, height: H - gy - gh, class: "st-ground" }, g);
  el("circle", { cx: gx + gw * 0.82, cy: gy + gh * 0.16, r: gh * 0.2, class: "st-sun" }, g);
  // heights: pediment φ³, entablature φ⁵, columns φ, steps φ⁶ of the whole (φ³ + φ⁵ + φ + φ⁶ = 1)
  const ped = gh * C.value(-3), ent = gh * C.value(-5), base = gh * C.value(-6);
  const colTop = gy + ped + ent, colBot = colTop + gh * phi;
  el("path", { d: `M${gx} ${gy + ped}L${gx + gw / 2} ${gy}L${gx + gw} ${gy + ped}Z`, class: "st-stone" }, g);
  el("path", { d: `M${gx + gw * 0.1} ${gy + ped * 0.86}L${gx + gw / 2} ${gy + ped * 0.18}L${gx + gw * 0.9} ${gy + ped * 0.86}Z`, class: "st-line" }, g);
  el("rect", { x: gx, y: gy + ped, width: gw, height: ent, class: "st-stone" }, g);
  el("rect", { x: gx, y: gy + ped + ent * 0.62, width: gw, height: ent * 0.38, class: "st-shade" }, g);
  const n = 6, cw = gw * 0.072, gap = (gw * 0.9 - n * cw) / (n - 1), c0 = gx + gw * 0.05;
  for (let i = 0; i < n; i++) {
    const cx = c0 + i * (cw + gap);
    el("rect", { x: cx - cw * 0.12, y: colTop, width: cw * 1.24, height: cw * 0.28, class: "st-stone" }, g);
    el("rect", { x: cx, y: colTop + cw * 0.28, width: cw, height: colBot - colTop - cw * 0.28, class: "st-col" }, g);
    el("rect", { x: cx + cw * 0.62, y: colTop + cw * 0.28, width: cw * 0.38, height: colBot - colTop - cw * 0.28, class: "st-shade" }, g);
    snaps.push([cx, colBot], [cx + cw, colBot]);
  }
  const s3 = base / 3;
  for (let i = 0; i < 3; i++) el("rect", { x: gx - i * gw * 0.018, y: colBot + i * s3, width: gw + i * gw * 0.036, height: s3, class: "st-stone" }, g);
  snaps.push([gx, gy + ped], [gx + gw, gy + ped], [gx + gw / 2, gy], [gx, colTop], [gx + gw, colTop], [gx, colBot], [gx + gw, colBot], [gx - 2 * gw * 0.018, gy + gh], [gx + gw + 2 * gw * 0.018, gy + gh], [gx, gy + gh], [gx + gw, gy + gh]);
}

// the scene under the frame: temple, then measuring points
function renderScene() {
  W = Math.max(300, stage.clientWidth); H = Math.round(W / PHI);
  scene.setAttribute("viewBox", `0 0 ${W} ${H}`); scene.setAttribute("width", W); scene.setAttribute("height", H);
  world.replaceChildren();
  el("rect", { x: 0, y: 0, width: W, height: H, style: "fill:var(--sky)" }, world);
  drawScene(el("g", {}, world));
  if (measuring) {
    const mg = el("g", {}, world);
    for (const [sx, sy] of snaps) el("circle", { cx: sx, cy: sy, r: 4, class: "snap" }, mg);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "ms-seg" }, mg); const t = el("text", { x: (a[0] + b[0]) / 2 + 6, y: (a[1] + b[1]) / 2 - 6, class: "ms-lab" }, mg); t.textContent = String.fromCharCode(64 + i) + String.fromCharCode(65 + i); }
    pts.forEach(([x, y], i) => { el("circle", { cx: x, cy: y, r: 5, class: "ms-pt" }, mg); const t = el("text", { x: x + 8, y: y + 14, class: "ms-lab" }, mg); t.textContent = String.fromCharCode(65 + i); });
  }
}
function render() { renderScene(); if (ov) ov.render(); }

// ---------- readout ----------
function readout(info) {
  const r = $("read");
  if (!ov || !ov.visible()) {
    r.replaceChildren("Frame hidden. ");
    const b = document.createElement("button"); b.type = "button"; b.className = "linkbtn"; b.textContent = "Show the frame";
    b.addEventListener("click", () => ov.show(true));
    r.append(b); return;
  }
  const f = info.frame, u = info.unitPx, s = info.state;
  const parts = [];
  if (s.shape === "frame") {
    const ratio = f.w / f.h, nr = C.nearest(ratio);
    parts.push(`Frame <b>${f.w.toFixed(1)} × ${f.h.toFixed(1)}</b> px`, `ratio <b>${ratio.toFixed(6)}</b>`,
      nr.n === 1 && Math.abs(nr.gap) < 1e-9 ? `= <b>Φ</b>` : `≈ ${nr.label} (${nr.gap >= 0 ? "+" : ""}${nr.gapPercent.toFixed(2)}%)`);
  } else parts.push(`Strip <b>${Math.max(f.w, f.h).toFixed(1)}</b> px long`);
  parts.push(s.unit === 0 ? `1 = <b>${u.toFixed(1)}</b> px` : `1 at <b>${C.label(s.unit)}</b> = <b>${u.toFixed(1)}</b> px`);
  // I1: a CSS pixel is not a fixed length; say what the tool sees
  parts.push(`<span title="Device pixels per CSS pixel. Browser zoom and the screen change it; ratios between marks do not.">${info.dpr.toFixed(2)} screen px per px</span>`);
  r.innerHTML = parts.join(" · ");
}

// I10: the visible readout updates on every frame but is not a live region; a short spoken summary is set once a drag, key or switch settles
let srTimer = 0;
function speak() {
  clearTimeout(srTimer);
  srTimer = setTimeout(() => {
    if (!ov || !ov.visible()) { $("read-sr").textContent = "Frame hidden."; return; }
    const f = ov.frame(), s = ov.get(), r = f.w / f.h;
    $("read-sr").textContent = (s.shape === "frame" ? `Frame ${f.w.toFixed(0)} by ${f.h.toFixed(0)} pixels, ratio ${r.toFixed(3)}. ` : `Strip ${Math.max(f.w, f.h).toFixed(0)} pixels long. `) +
      `The 1 is at ${C.spoken(s.unit)}, ${ov.unitPx().toFixed(1)} pixels.`;
  }, 400);
}

// the strip's own toolbar carries these two page tools as symbols: measuring and the magnifier
const stripTools = {
  measure: { name: "Click to measure", on: () => measuring, items: [
    { t: "switch", label: "Click to measure", get: () => measuring, set: (v) => setMeasure(v) },
    { t: "acts", when: () => measuring, opts: [["Measure", () => $("m-run").click()], ["Clear", () => $("m-clear").click()]] },
    { t: "note", text: "Click points on the drawing; each click snaps to a corner nearby. Press Measure for each distance, each ratio and the nearest power of Φ. The results appear below the drawing." } ] },
  loupe: { name: "Magnifier", on: () => loupeOn, items: [
    { t: "switch", label: "Magnifier on", get: () => loupeOn, set: (v) => setLoupe(v) },
    { t: "chips", label: "Magnification", opts: ZOOMS.map((z) => [z, z + "×"]), get: () => P.zoom, set: (z) => { P.zoom = z; syncZoom(); save(); if (hover) moveLoupe(...hover); } },
    { t: "chips", label: "Where it sits", opts: [["on", "On the cursor"], ["off", "Beside it"]], get: () => P.at, set: (v) => { P.at = v; syncAt(); save(); } },
    { t: "note", text: "+ and − step the magnification while it is on." } ] },
};

ov = PhiOverlay.create({
  container: stage,
  state: saved,
  size: () => ({ W, H }),
  tools: stripTools,
  onRender: (info) => { readout(info); if (loupeOn && hover) moveLoupe(hover[0], hover[1]); },
  onCommit: (st) => { save(st); speak(); syncDock(); },
  onHide: () => { speak(); readout(null); const b = $("read").querySelector("button"); if (b) b.focus(); },
  onShow: () => {},
});

// ---------- pointer (scene: measuring and the loupe; the overlay handles its own drags) ----------
const toLocal = (e) => { const b = scene.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
stage.addEventListener("pointerdown", (e) => { if (measuring && e.button === 0) addPoint(toLocal(e)); });
stage.addEventListener("pointermove", (e) => { const p = toLocal(e); hover = p; if (loupeOn) moveLoupe(p[0], p[1]); });
stage.addEventListener("pointerleave", () => { hover = null; if (loupeOn) $("loupe").style.display = "none"; });

document.addEventListener("keydown", (e) => {
  if (loupeOn && (e.key === "+" || e.key === "-") && !(e.target && e.target.closest && e.target.closest("[data-phi-checker]"))) stepZoom(e.key === "+" ? 1 : -1);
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

const S0 = ov.get();
// the dock and the strip's toolbar drive the same state: whichever changed it, the dock's controls follow
function syncDock() {
  const s = ov.get();
  $("o-more").checked = s.more; $("o-ext").checked = s.ext; $("o-free").checked = s.free; opShow(s.op);
  for (const [id, k] of [["b-circles", "circles"], ["b-tri", "tri"], ["b-spiral", "spiral"]]) $(id).setAttribute("aria-pressed", String(!!s[k]));
  syncShape();
}
$("o-more").checked = S0.more; $("o-more").addEventListener("change", (e) => ov.set({ more: e.target.checked }));
$("o-up").addEventListener("click", () => ov.set({ unit: ov.get().unit + 1 }));
$("o-down").addEventListener("click", () => ov.set({ unit: ov.get().unit - 1 }));
const opBtns = [...document.querySelectorAll("[data-op]")];
const opShow = (v) => { $("o-op").value = v; $("o-op-v").textContent = v + "%"; $("o-op").setAttribute("aria-valuetext", v + " percent"); opBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.op === v))); };
opShow(S0.op); $("o-op").addEventListener("input", (e) => { opShow(+e.target.value); ov.set({ op: +e.target.value }); });
opBtns.forEach((b) => b.addEventListener("click", () => { opShow(+b.dataset.op); ov.set({ op: +b.dataset.op }); }));
$("o-ext").checked = S0.ext; $("o-ext").addEventListener("change", (e) => ov.set({ ext: e.target.checked }));
$("o-free").checked = S0.free; $("o-free").addEventListener("change", (e) => ov.set({ free: e.target.checked }));
const shapeBtns = [...document.querySelectorAll("[data-shape]")];
const syncShape = () => { const sh = ov.get().shape; shapeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.shape === sh))); };
shapeBtns.forEach((b) => b.addEventListener("click", () => { ov.set({ shape: b.dataset.shape }); syncShape(); }));
syncShape();
const tog = (id, key) => {
  const b = $(id); b.setAttribute("aria-pressed", String(!!S0[key]));
  b.addEventListener("click", () => { const on = !ov.get()[key], part = { [key]: on }; if (on) part.shape = "frame"; b.setAttribute("aria-pressed", String(on)); ov.set(part); syncShape(); });
};
tog("b-circles", "circles"); tog("b-tri", "tri"); tog("b-spiral", "spiral");
$("b-reset").addEventListener("click", () => {
  ["b-circles", "b-tri", "b-spiral"].forEach((i) => $(i).setAttribute("aria-pressed", "false"));
  $("o-more").checked = false; $("o-ext").checked = false; $("o-free").checked = false; opShow(PhiOverlay.DEFAULTS.op);
  Object.assign(P, PAGE_DEF); syncZoom(); syncAt();
  ov.set(PhiOverlay.DEFAULTS); ov.show(); syncShape();
});

// ---------- measure ----------
function setMeasure(on) { measuring = on; ov.passBody(on); $("b-measure").setAttribute("aria-pressed", String(on)); $("measure").hidden = !on; if (!on) { pts = []; $("m-out").replaceChildren(); } renderScene(); if (ov) ov.refreshTools(); }
$("b-measure").addEventListener("click", () => setMeasure(!measuring));
function addPoint(p) {
  let best = null, bd = 14;
  for (const s of snaps) { const d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < bd) { bd = d; best = s; } }
  pts.push(best ? [best[0], best[1]] : p);
  $("m-count").textContent = pts.length + " point" + (pts.length === 1 ? "" : "s") + ". Press Measure when you have two or more.";
  renderScene();
}
$("m-clear").addEventListener("click", () => { pts = []; $("m-out").replaceChildren(); $("m-count").textContent = "Click points on the drawing. Each click snaps to a corner nearby."; renderScene(); });
$("m-run").addEventListener("click", () => {
  const out = $("m-out"); out.replaceChildren();
  if (pts.length < 2) { const li = document.createElement("li"); li.textContent = "Place at least two points first."; out.append(li); return; }
  const seg = []; for (let i = 1; i < pts.length; i++) seg.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const name = (i) => String.fromCharCode(65 + i) + String.fromCharCode(66 + i);
  seg.forEach((d, i) => { const li = document.createElement("li"); li.textContent = name(i) + " = " + d.toFixed(1) + " px"; out.append(li); });
  for (let i = 1; i < seg.length; i++) {
    const li = document.createElement("li"), lo = Math.min(seg[i], seg[i - 1]);
    if (!(lo > 0)) { li.textContent = name(i - 1) + " or " + name(i) + " has no length, so there is no ratio."; out.append(li); continue; }
    const r = Math.max(seg[i], seg[i - 1]) / lo, nr = C.nearest(r);
    const big = seg[i] >= seg[i - 1] ? name(i) : name(i - 1), small = big === name(i) ? name(i - 1) : name(i);
    const a = document.createElement("span"); a.textContent = big + " ÷ " + small + " = " + r.toFixed(4) + " ≈ ";
    const b = document.createElement("span"); b.className = Math.abs(nr.gapPercent) < 1 ? "hit" : ""; b.textContent = nr.label;
    const c = document.createElement("span"); c.className = "gap"; c.textContent = " (" + (nr.gap >= 0 ? "+" : "") + nr.gapPercent.toFixed(2) + "%)";
    li.append(a, b, c); out.append(li);
  }
});

// ---------- magnifier ----------
$("zooms").innerHTML = ZOOMS.map((z) => `<button type="button" class="chip" data-z="${z}" aria-pressed="${z === P.zoom}">${z}×</button>`).join("");
function syncZoom() { document.querySelectorAll("[data-z]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.z === P.zoom))); $("lz").textContent = P.zoom + "×"; if (ov) ov.refreshTools(); }
document.querySelectorAll("[data-z]").forEach((b) => b.addEventListener("click", () => { P.zoom = +b.dataset.z; syncZoom(); save(); if (hover) moveLoupe(...hover); }));
const atBtns = [...document.querySelectorAll("[data-at]")];
function syncAt() { atBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.at === P.at))); if (ov) ov.refreshTools(); }
atBtns.forEach((b) => b.addEventListener("click", () => { P.at = b.dataset.at; syncAt(); save(); }));
function stepZoom(d) { const i = Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(P.zoom) + d)); P.zoom = ZOOMS[i]; syncZoom(); save(); if (hover) moveLoupe(...hover); }
function setLoupe(on) { loupeOn = on; $("o-loupe").checked = on; $("b-loupe").setAttribute("aria-pressed", String(on)); if (!on) $("loupe").style.display = "none"; if (ov) ov.refreshTools(); }
$("o-loupe").addEventListener("change", (e) => setLoupe(e.target.checked));
function moveLoupe(x, y) {
  const L = $("loupe"), b = scene.getBoundingClientRect(), k = b.width / W, D = 168, sz = D / k / P.zoom;
  const ls = $("lsvg"); ls.setAttribute("viewBox", `${x - sz / 2} ${y - sz / 2} ${sz} ${sz}`);
  // the frame lives in a shadow root, out of reach of <use>: the loupe shows a styled copy of it
  $("lov").replaceChildren(...(ov.visible() ? [ov.snapshot()] : []));
  const lx = $("lx"); lx.replaceChildren();
  el("line", { x1: x - sz * 0.12, y1: y, x2: x + sz * 0.12, y2: y, style: "stroke:var(--accent)", "stroke-width": 1.2 / P.zoom }, lx);
  el("line", { x1: x, y1: y - sz * 0.12, x2: x, y2: y + sz * 0.12, style: "stroke:var(--accent)", "stroke-width": 1.2 / P.zoom }, lx);
  let px = x * k - D / 2, py = y * k - D / 2;
  if (P.at === "off") { px += D * 0.62; py -= D * 0.62; if (py < 4) py += D * 1.24; if (px + D > b.width - 4) px -= D * 1.24; }
  L.style.left = px + "px"; L.style.top = py + "px"; L.style.display = "block";
}
syncZoom(); syncAt();

// ---------- zoom note ----------
function zoomNote() {
  const dpr = window.devicePixelRatio || 1;
  $("zoom").innerHTML = `This screen now: <b>${dpr.toFixed(2)}</b> device pixels per CSS pixel, so one CSS pixel spans ${dpr.toFixed(2)} of the screen's own. Browser zoom changes this number too; ratios between marks do not change.`;
}
zoomNote(); window.addEventListener("resize", () => { zoomNote(); render(); });

const ro = new ResizeObserver(() => render()); ro.observe(stage);
render();
}
