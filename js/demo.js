// Phi Checker demo page: the temple front under the overlay, the dock, measuring, the loupe, the Φ box, the ladder
// and the feature list. The phi math is in js/phi-core.js and the frame in js/overlay.js; both load before this file.
{
const C = window.PhiCore, M = window.PhiMeasure, PHI = C.PHI, phi = C.phi, NS = "http://www.w3.org/2000/svg";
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
    [ic('<g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="6" r="2.2"/><path d="M6.7 16.6L17.3 7.4"/></g>'), "Click to measure", "Click point after point, snapping to corners and edges (Shift for a free point), then Measure: each length, each ratio, the nearest power of Φ and how far off it is, and each corner's angle against the golden angle. Copy the results as text."],
    [ic('<g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="3.8"/></g>'), "Golden circles, triangles, spirals", "Concentric rings growing by Φ outward and shrinking by φ inward, the golden triangle and gnomon with their nested cuts, the golden spiral in quarter turns or the true logarithmic one, and the pentagon with its pentagram. Each moves and scales with the frame."],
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
const PAGE_DEF = { zoom: 3, at: "off", guides: true };
const ZOOMS = [2, 3, 5, 8, 10, 13];
const saved = store.get("state", {});
const P = { zoom: [2, 3, 5, 8, 10, 13].includes(saved.zoom) ? saved.zoom : PAGE_DEF.zoom, at: saved.at === "on" ? "on" : PAGE_DEF.at, guides: typeof saved.guides === "boolean" ? saved.guides : PAGE_DEF.guides };
let W = 800, H = 494, measuring = false, loupeOn = false, hover = null, ov = null, mg = null;
// measuring: the chain of kept points { x, y, kind, label }, what the next click would keep (mh), and what a click may snap to (cand)
let pts = [], mh = null, cand = { points: [], segs: [], circles: [] }, kc = null, shown = false;

function el(tag, a, parent) { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; }
const save = () => { if (ov) store.set("state", Object.assign(ov.get(), P)); };

// ---------- temple front (drawn for this page) ----------
// Every shape drawn here is also a snap target: its corners and its edges (the sun: its rim and its center).
function drawScene(g) {
  cand = { points: [], segs: [], circles: [] };
  const box = (x, y, w, h, label) => M.boxTargets([{ x, y, width: w, height: h, label }], cand);
  const poly = (ps, label) => ps.forEach((p, i) => { const q = ps[(i + 1) % ps.length]; cand.points.push({ x: p[0], y: p[1], label: label + " corner" }); cand.segs.push({ x1: p[0], y1: p[1], x2: q[0], y2: q[1], label: label + " edge" }); });
  const gw = Math.min(W * 0.74, H * 0.78 * PHI), gh = gw / PHI, gx = (W - gw) / 2, gy = H * 0.08 + (H * 0.84 - gh) / 2;
  el("rect", { x: 0, y: gy + gh, width: W, height: H - gy - gh, class: "st-ground" }, g);
  el("circle", { cx: gx + gw * 0.82, cy: gy + gh * 0.16, r: gh * 0.2, class: "st-sun" }, g);
  cand.segs.push({ x1: 0, y1: gy + gh, x2: W, y2: gy + gh, label: "ground line" });
  cand.circles.push({ cx: gx + gw * 0.82, cy: gy + gh * 0.16, r: gh * 0.2, label: "rim of the sun" }); cand.points.push({ x: gx + gw * 0.82, y: gy + gh * 0.16, label: "center of the sun" });
  // heights: pediment φ³, entablature φ⁵, columns φ, steps φ⁶ of the whole (φ³ + φ⁵ + φ + φ⁶ = 1)
  const ped = gh * C.value(-3), ent = gh * C.value(-5), base = gh * C.value(-6);
  const colTop = gy + ped + ent, colBot = colTop + gh * phi;
  el("path", { d: `M${gx} ${gy + ped}L${gx + gw / 2} ${gy}L${gx + gw} ${gy + ped}Z`, class: "st-stone" }, g);
  poly([[gx, gy + ped], [gx + gw / 2, gy], [gx + gw, gy + ped]], "pediment");
  el("path", { d: `M${gx + gw * 0.1} ${gy + ped * 0.86}L${gx + gw / 2} ${gy + ped * 0.18}L${gx + gw * 0.9} ${gy + ped * 0.86}Z`, class: "st-line" }, g);
  poly([[gx + gw * 0.1, gy + ped * 0.86], [gx + gw / 2, gy + ped * 0.18], [gx + gw * 0.9, gy + ped * 0.86]], "inner pediment");
  el("rect", { x: gx, y: gy + ped, width: gw, height: ent, class: "st-stone" }, g); box(gx, gy + ped, gw, ent, "entablature");
  el("rect", { x: gx, y: gy + ped + ent * 0.62, width: gw, height: ent * 0.38, class: "st-shade" }, g);
  const n = 6, cw = gw * 0.072, gap = (gw * 0.9 - n * cw) / (n - 1), c0 = gx + gw * 0.05;
  for (let i = 0; i < n; i++) {
    const cx = c0 + i * (cw + gap);
    el("rect", { x: cx - cw * 0.12, y: colTop, width: cw * 1.24, height: cw * 0.28, class: "st-stone" }, g); box(cx - cw * 0.12, colTop, cw * 1.24, cw * 0.28, "capital " + (i + 1));
    el("rect", { x: cx, y: colTop + cw * 0.28, width: cw, height: colBot - colTop - cw * 0.28, class: "st-col" }, g); box(cx, colTop + cw * 0.28, cw, colBot - colTop - cw * 0.28, "column " + (i + 1));
    el("rect", { x: cx + cw * 0.62, y: colTop + cw * 0.28, width: cw * 0.38, height: colBot - colTop - cw * 0.28, class: "st-shade" }, g);
  }
  const s3 = base / 3;
  for (let i = 0; i < 3; i++) { el("rect", { x: gx - i * gw * 0.018, y: colBot + i * s3, width: gw + i * gw * 0.036, height: s3, class: "st-stone" }, g); box(gx - i * gw * 0.018, colBot + i * s3, gw + i * gw * 0.036, s3, "step " + (i + 1)); }
}

// the scene under the frame: temple, then measuring points
function renderScene() {
  W = Math.max(300, stage.clientWidth); H = Math.round(W / PHI);
  scene.setAttribute("viewBox", `0 0 ${W} ${H}`); scene.setAttribute("width", W); scene.setAttribute("height", H);
  world.replaceChildren();
  el("rect", { x: 0, y: 0, width: W, height: H, style: "fill:var(--sky)" }, world);
  drawScene(el("g", {}, world));
  // the points are kept as fractions of the drawing, so a resize keeps them on what they measured
  if (sized && (sized[0] !== W || sized[1] !== H)) { const kx = W / sized[0], ky = H / sized[1]; for (const p of pts) { p.x *= kx; p.y *= ky; } if (kc) kc = [kc[0] * kx, kc[1] * ky]; mh = null; }
  sized = [W, H];
  mg = el("g", { class: "pm" }, world);
  drawMeasure();
  if (shown) showResults();
}
let sized = null;
// the chain, the preview of the next point and the golden-angle guides; drawn alone while the pointer moves
function drawMeasure() {
  if (!mg) return;
  if (!measuring) { mg.replaceChildren(); return; }
  // faint rings on the drawing's corners near the pointer, as a hint of where clicks snap
  const near = mh ? cand.points.filter((q) => Math.hypot(q.x - mh.x, q.y - mh.y) < 70) : [];
  M.draw(mg, { points: pts, hover: mh, guides: P.guides, marks: near, w: W });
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
    { t: "acts", when: () => measuring, opts: [["Measure", () => $("m-run").click()], ["Undo", () => $("m-undo").click(), "Undo the last point"], ["Clear", () => $("m-clear").click()], ["Copy", () => $("m-copy").click(), "Copy the results as text"]] },
    { t: "switch", label: "Golden angle at each corner", get: () => P.guides, set: (v) => setGuides(v) },
    { t: "note", text: "Click point after point on the drawing. Clicks snap to corners and edges of the drawing and of the frame; hold Shift for a free point. Measure gives each length, each ratio, the nearest power of Φ and each corner's angle against the golden angle, below the drawing." } ] },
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
// a press on the frame's own handles or toolbar (the overlay's host) moves the frame and sets no point
const onFrame = (e) => ov && e.target === ov.host;
// A press on the drawing sets a point. A press the overlay takes: on its toolbar or a menu, nothing; on one of its handles (the
// corners, the 1), a point too if it ends without a drag, while the overlay keeps the press. A tap that the browser's touch
// adjustment hands to a handle nearby, with nothing of the overlay under the finger, counts as a tap on the drawing.
let press = null, swallow = false;
stage.addEventListener("pointerdown", (e) => {
  press = null; swallow = false;
  if (!measuring || e.button !== 0) return;
  const part = onFrame(e) ? ov.partAt(e.clientX, e.clientY) : null;
  if (onFrame(e) && !part) { e.stopPropagation(); swallow = true; }     // keep an adjusted tap from the overlay, and its click too
  if (!part) { e.preventDefault(); addPoint(snapAt(toLocal(e), e.shiftKey)); return; }
  if (part !== "ui") press = { p: toLocal(e), id: e.pointerId, shift: e.shiftKey };
}, true);
stage.addEventListener("click", (e) => { if (swallow && onFrame(e)) { e.stopPropagation(); e.preventDefault(); } swallow = false; }, true);
stage.addEventListener("pointerup", (e) => {
  const q = press; press = null;
  if (!q || !measuring || e.pointerId !== q.id) return;
  const p = toLocal(e); if (Math.hypot(p[0] - q.p[0], p[1] - q.p[1]) >= 4) return;
  const k = snapAt(q.p, q.shift); addPoint(k); kc = [k.x, k.y];
  stage.focus({ preventScroll: true });   // back to the drawing, so the keys go on measuring rather than moving or hiding the frame
});
stage.addEventListener("pointermove", (e) => {
  const p = toLocal(e); hover = p; if (loupeOn) moveLoupe(p[0], p[1]);
  if (measuring) { mh = onFrame(e) && e.buttons ? null : snapAt(p, e.shiftKey); drawMeasure(); }
});
stage.addEventListener("pointerleave", () => { hover = null; if (loupeOn) $("loupe").style.display = "none"; if (measuring && document.activeElement !== stage) { mh = null; drawMeasure(); } });
// Shift pressed or let go over the drawing: the preview follows at once
const reSnap = (e) => { if (measuring && e.key === "Shift" && hover && document.activeElement !== stage) { mh = snapAt(hover, e.type === "keydown"); drawMeasure(); } };
document.addEventListener("keydown", reSnap); document.addEventListener("keyup", reSnap);

document.addEventListener("keydown", (e) => {
  if (loupeOn && (e.key === "+" || e.key === "-") && !(e.target && e.target.closest && e.target.closest("[data-phi-checker]"))) stepZoom(e.key === "+" ? 1 : -1);
  if (e.key === "Escape") { closeMenus(); if (measuring) setMeasure(false); }
});

// ---------- menus ----------
const menus = [["b-powers", "m-powers"], ["b-look", "m-look"], ["b-shape", "m-shape"], ["b-loupe", "m-loupe"]];
// the golden figures' menus are built from the overlay's own item lists, so the dock and a strip's toolbar offer the same options
const figs = ov.figureTools(), figSync = [];
for (const t of figs) {
  const m = $("m-" + t.id); m.setAttribute("role", "dialog"); m.setAttribute("aria-label", t.name);
  const h = document.createElement("h3"); h.textContent = t.name; m.append(h);
  for (const it of t.items) {
    let node, sync = null;
    if (it.t === "switch") {
      node = document.createElement("label"); const cb = document.createElement("input"); cb.type = "checkbox"; node.append(cb, document.createTextNode(" " + it.label));
      cb.addEventListener("change", () => it.set(cb.checked)); sync = () => { cb.checked = !!it.get(); };
    } else if (it.t === "chips") {
      node = document.createElement("div"); const cap = document.createElement("p"); cap.textContent = it.label; const row = document.createElement("div"); row.className = "row"; row.setAttribute("role", "group"); row.setAttribute("aria-label", it.label);
      const bs = it.opts.map(([v, text]) => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = text; b.addEventListener("click", () => it.set(v)); row.append(b); return [v, b]; });
      node.append(cap, row); sync = () => { for (const [v, b] of bs) b.setAttribute("aria-pressed", String(v === it.get())); };
    } else { node = document.createElement("p"); node.textContent = it.text; }
    m.append(node); if (sync) figSync.push(sync);
  }
  menus.push(["b-" + t.id, "m-" + t.id]);
}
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
  for (const t of figs) $("b-" + t.id).setAttribute("aria-pressed", String(!!t.on()));
  figSync.forEach((f) => f());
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
syncDock();
$("b-reset").addEventListener("click", () => {
  $("o-more").checked = false; $("o-ext").checked = false; $("o-free").checked = false; opShow(PhiOverlay.DEFAULTS.op);
  Object.assign(P, PAGE_DEF); syncZoom(); syncAt();
  ov.set(PhiOverlay.DEFAULTS); ov.show(); syncShape();
});

// ---------- measure ----------
// what a click may snap to: the drawing's corners and edges, then the frame's corners, edges, marks and circles
const coarse = () => !!(window.matchMedia && window.matchMedia("(pointer:coarse)").matches);
function snapAt(p, off) {
  const t = ov && ov.visible() ? ov.snapTargets() : { points: [], segs: [], circles: [] };
  const all = { points: cand.points.concat(t.points), segs: cand.segs.concat(t.segs), circles: cand.circles.concat(t.circles) };
  return M.snap(p, all, coarse() ? { off, corner: 22, edge: 14 } : { off });
}
const KIND = { corner: "on a corner", edge: "on an edge", free: "free" };
const where = (q) => (q.kind === "free" ? "free" : (q.label ? "on the " + q.label : KIND[q.kind]));
function status(text) { $("m-count").textContent = text; }
function counted() {
  status(pts.length ? pts.length + " point" + (pts.length === 1 ? "" : "s") + (pts.length < 2 ? ". Place one more, then Measure." : ". Measure, or add more points.") : "Click points on the drawing, one after another.");
}
function setMeasure(on) {
  measuring = on; ov.passBody(on);
  $("b-measure").setAttribute("aria-pressed", String(on)); $("measure").hidden = !on;
  // the drawing takes keyboard focus while measuring, for placing points without a pointer
  if (on) { stage.tabIndex = 0; stage.setAttribute("role", "application"); stage.setAttribute("aria-roledescription", "measuring area"); stage.setAttribute("aria-label", "Measuring area. Arrow keys move the cursor, Shift with arrows moves further, Enter sets a point that snaps to a corner or edge, Shift and Enter sets a free point, N and Shift N jump between corners, Backspace undoes the last point, Escape stops measuring."); }
  else { stage.removeAttribute("tabindex"); for (const a of ["role", "aria-roledescription", "aria-label"]) stage.removeAttribute(a); mh = null; if (document.activeElement === stage) $("b-measure").focus(); }
  counted(); drawMeasure(); if (ov) ov.refreshTools();
}
$("b-measure").addEventListener("click", () => setMeasure(!measuring));
function setGuides(v) { P.guides = v; $("m-ga").checked = v; save(); drawMeasure(); if (ov) ov.refreshTools(); }
$("m-ga").checked = P.guides; $("m-ga").addEventListener("change", (e) => setGuides(e.target.checked));
function addPoint(q) {
  pts.push({ x: q.x, y: q.y, kind: q.kind, label: q.label });
  const i = pts.length - 1, a = pts[i - 1];
  status("Point " + M.name(i) + ", " + where(q) + ", at " + q.x.toFixed(1) + ", " + q.y.toFixed(1) + (a ? "; " + M.name(i - 1) + M.name(i) + " = " + Math.hypot(q.x - a.x, q.y - a.y).toFixed(1) + " px." : ".") + (pts.length >= 2 ? " Measure when ready." : ""));
  drawMeasure(); if (shown) showResults();
}
function undo() { if (!pts.length) return; pts.pop(); counted(); drawMeasure(); if (shown) showResults(); }
$("m-undo").addEventListener("click", undo);
$("m-clear").addEventListener("click", () => { pts = []; shown = false; $("m-out").replaceChildren(); counted(); drawMeasure(); });
// the results stay up to date once shown: each new point, undo or resize redraws them
function result() { return M.results(pts, { unit: ov && ov.visible() ? ov.unitPx() : 0 }); }
function showResults() {
  const out = $("m-out"); out.replaceChildren();
  if (pts.length < 2) { const li = document.createElement("li"); li.textContent = "Place at least two points first."; out.append(li); return null; }
  const res = result(), L = M.lines(res);
  const add = (t, hit) => { const li = document.createElement("li"); li.textContent = t; if (hit) li.className = "hit"; out.append(li); };
  res.segs.forEach((sg, i) => add(L.segs[i], sg.nearest && Math.abs(sg.nearest.gapPercent) < 1));
  res.ratios.forEach((r, i) => add(L.ratios[i], r.nearest && Math.abs(r.nearest.gapPercent) < 1));
  res.angles.forEach((a, i) => add(L.angles[i], a.deg !== null && (Math.abs(a.gap) < 1 || Math.abs(a.ref.gap) < 1)));
  return res;
}
$("m-run").addEventListener("click", () => {
  shown = true; const res = showResults();
  status(res ? res.segs.length + " length" + (res.segs.length === 1 ? "" : "s") + ", " + res.ratios.length + " ratio" + (res.ratios.length === 1 ? "" : "s") + " and " + res.angles.length + " angle" + (res.angles.length === 1 ? "" : "s") + " below. Marked lines are within 1% (or 1°) of a power of Φ or the golden angle." : "Place at least two points first.");
});
// Copy as text: the clipboard where the browser allows it, else a selected text box to copy by hand
$("m-copy").addEventListener("click", async () => {
  if (pts.length < 2) { status("Place at least two points first."); return; }
  const t = M.text(result());
  try { await navigator.clipboard.writeText(t); status("Copied the results as text."); return; } catch (_) { /* no clipboard here: show the text to copy by hand */ }
  const box = $("m-text"); box.hidden = false; box.value = t; box.focus(); box.select();
  status("The results are selected in the text box below: copy them with Ctrl+C or Command+C.");
});
// the keyboard cursor on the drawing
const KEYSTEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
stage.addEventListener("focus", () => { if (!measuring) return; if (!kc) kc = pts.length ? [pts[pts.length - 1].x, pts[pts.length - 1].y] : [W / 2, H / 2]; mh = snapAt(kc, false); drawMeasure(); });
stage.addEventListener("blur", () => { if (measuring) { mh = null; drawMeasure(); } });
stage.addEventListener("keydown", (e) => {
  if (!measuring || e.target !== stage || e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key, st = KEYSTEP[k];
  if (!kc) kc = [W / 2, H / 2];
  if (st) { const d = e.shiftKey ? 10 : 1; kc = [Math.max(0, Math.min(W, kc[0] + st[0] * d)), Math.max(0, Math.min(H, kc[1] + st[1] * d))]; mh = snapAt(kc, false); }
  else if (k === "Enter" || k === " ") { const q = e.shiftKey ? { x: kc[0], y: kc[1], kind: "free", label: "" } : snapAt(kc, false); addPoint(q); kc = [q.x, q.y]; mh = snapAt(kc, false); e.preventDefault(); return; }
  else if (k === "n" || k === "N") {
    // corners in reading order, top to bottom and left to right: N steps forward from the cursor, Shift N back
    const all = cand.points.concat(ov && ov.visible() ? ov.snapTargets().points : []).sort((a, b) => Math.round(a.y) - Math.round(b.y) || a.x - b.x);
    if (!all.length) return;
    const key = (q) => Math.round(q.y) * 1e5 + q.x, here = Math.round(kc[1]) * 1e5 + kc[0];
    const q = e.shiftKey ? [...all].reverse().find((c) => key(c) < here - 1e-6) || all[all.length - 1] : all.find((c) => key(c) > here + 1e-6) || all[0];
    kc = [q.x, q.y]; mh = { x: q.x, y: q.y, kind: "corner", label: q.label || "" }; status("Cursor " + where(mh) + ", at " + q.x.toFixed(1) + ", " + q.y.toFixed(1) + ". Enter sets the point.");
  }
  else if (k === "Backspace" || k === "Delete") undo();
  else return;
  e.preventDefault(); drawMeasure();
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
