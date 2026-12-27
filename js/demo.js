// Phi Checker demo page: the temple front under the overlay, the dock, measuring, the loupe, the Φ box, the ladder
// and the feature list. The phi math is in js/phi-core.js and the frame in js/overlay.js; both load before this file.
{
const C = window.PhiCore, M = window.PhiMeasure, PHI = C.PHI, phi = C.phi, NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);
const store = { get(k, d) { try { const v = localStorage.getItem("phiChecker." + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem("phiChecker." + k, JSON.stringify(v)); } catch {} } };

// ---------- ladder ----------
{
  // bars to scale: a bar's length is its value (linear), so each rung is Φ times the one below it and the 1 bar is the unit
  const lo = -4, hi = 4, rows = []; for (let n = hi; n >= lo; n--) rows.push(C.power(n));
  // A hairline at the end of the 1 bar runs through every rung (--one), so each bar reads against the unit. The visible cells are
  // hidden from screen readers and each row carries one spoken line instead: the power, its value and how it compares with the 1.
  const top = C.value(hi), pct = (v) => (v / top * 100).toFixed(4) + "%";
  const say = (p) => p.n === 0 ? "one, the unit: 1.0000000000" : C.spoken(p.n) + ": " + p.value.toFixed(10) + ", " + (p.n > 0 ? p.n + (p.n === 1 ? " step" : " steps") + " above the 1, each step Φ times as long" : -p.n + (p.n === -1 ? " step" : " steps") + " below the 1, each step φ times as long");
  const lad = $("ladder");
  lad.style.setProperty("--one", pct(1));
  lad.setAttribute("role", "list");
  lad.innerHTML = rows.map((p) => `<div class="rung${p.n === 0 ? " one" : ""}" role="listitem"><span class="sr">${say(p)}</span><span class="p" aria-hidden="true">${p.label}</span><span class="tr" aria-hidden="true"><span class="t" style="width:${pct(p.value)}"></span></span><span class="x" aria-hidden="true">${p.text}</span><span class="d num" aria-hidden="true">${p.value.toFixed(10)}</span></div>`).join("");
}

// ---------- features ----------
{
  const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const F = [
    [ic('<rect x="2.5" y="6" width="19" height="11.7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M14.2 6v11.7" stroke="currentColor"/>'), "Golden rectangle frame", "Φ and φ marked on all four edges, running clockwise from the top left. Drag it anywhere; pull a corner to size it, held golden unless you free it."],
    ["Φ", "Powers of φ", "Slide the 1 along an edge and the labels step up or down the scale: φ², φ, 1, Φ, Φ², Φ³ and on."],
    [ic('<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" opacity=".55"/>'), "Opacity and extended marks", "See through the frame to what is under it, and run each mark on as a guide line, square to the edge it measures."],
    [ic('<rect x="2" y="10" width="20" height="4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.6 10v4M14.4 10v4" stroke="currentColor"/>'), "Minimize to a strip", "A long, narrow ruler across or down the screen. Labels condense to symbols that name themselves on hover and open a menu on a click."],
    [ic('<g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="6" r="2.2"/><path d="M6.7 16.6L17.3 7.4"/></g>'), "Click to measure", "Click point after point, snapping to corners and edges (Shift for a free point), then Measure: each length, each ratio, the nearest power of Φ and how far off it is, and each corner's angle against the golden angle. Switch to Angle to set a vertex and two arms and read the angle between them against 137.51° and its partner 222.49°, in degrees and percent. Copy the results as text."],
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
    $("strip-out").textContent = "a = " + a.toFixed(1) + ", b = " + b.toFixed(1) + " units; a ÷ b = Φ ≈ " + (a / b).toFixed(6);
  };
  r.addEventListener("input", draw); draw();
}

// ---------- the instrument ----------
const stage = $("stage"), scene = $("scene"), world = $("world");
const PAGE_DEF = { zoom: 3, at: "off", guides: true, refs: false, mode: "points" };
const ZOOMS = [2, 3, 5, 8, 10, 13];
const saved = store.get("state", {});
const P = { zoom: [2, 3, 5, 8, 10, 13].includes(saved.zoom) ? saved.zoom : PAGE_DEF.zoom, at: saved.at === "on" ? "on" : PAGE_DEF.at, guides: typeof saved.guides === "boolean" ? saved.guides : PAGE_DEF.guides, refs: saved.refs === true, mode: saved.mode === "angle" ? "angle" : "points" };
let W = 800, H = 494, measuring = false, lp = null, hover = null, ov = null, mg = null;
// measuring: the chain of kept points { x, y, kind, label }, what the next click would keep (mh), and what a click may snap to (cand)
// one: the next two points set the 1
let one = false, dragI = -1, pts = [], mh = null, cand = { points: [], segs: [], circles: [] }, kc = null, shown = false;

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

// ---------- a dropped-in picture (S13) ----------
// A screenshot or photo taken from a file, a drop or a paste stands in for the temple. It is read in this browser only, shown from a
// local blob address, and never stored or sent; leaving the page lets it go. Its corners and edges are the snap targets.
let pic = null;
function drawPicture(g) {
  cand = { points: [], segs: [], circles: [] };
  el("image", { x: 0, y: 0, width: W, height: H, href: pic.url, preserveAspectRatio: "none" }, g);
  M.boxTargets([{ x: 0, y: 0, width: W, height: H, label: "picture" }], cand);
}
function picStatus(t) { $("pic-s").textContent = t; }
function setPicture(file) {
  if (!file || !/^image\//.test(file.type)) { picStatus("That is not an image. Try a PNG, JPEG, WebP, GIF or SVG file."); return; }
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => {
    if (pic) URL.revokeObjectURL(pic.url);
    pic = { url, iw: im.naturalWidth || 1, ih: im.naturalHeight || 1, name: file.name || "pasted image" };
    pts = []; mh = null; kc = null; shown = false; $("m-out").replaceChildren(); $("m-text").hidden = true;
    $("pic-back").hidden = false; $("scene-t").textContent = "Your picture (" + pic.name + ") under a golden rectangle frame marked φ, 1 and Φ on each edge";
    picStatus("Showing " + pic.name + ", " + pic.iw + " × " + pic.ih + " px. It stays in this browser. Measure it as the drawing.");
    render(); counted();
  };
  im.onerror = () => { URL.revokeObjectURL(url); picStatus("That file could not be read as an image."); };
  im.src = url;
}
function clearPicture() {
  if (!pic) return;
  URL.revokeObjectURL(pic.url); pic = null; pts = []; mh = null; kc = null; shown = false; $("m-out").replaceChildren(); $("m-text").hidden = true;
  $("pic-back").hidden = true; $("scene-t").textContent = SCENE_T; picStatus("Back on the temple front."); render(); counted();
}
const SCENE_T = $("scene-t").textContent;
$("pic-file").addEventListener("change", (e) => { setPicture(e.target.files[0]); e.target.value = ""; });
$("pic-back").addEventListener("click", clearPicture);
stage.addEventListener("dragover", (e) => { if ([...(e.dataTransfer ? e.dataTransfer.types : [])].includes("Files")) { e.preventDefault(); stage.classList.add("drop"); } });
stage.addEventListener("dragleave", () => stage.classList.remove("drop"));
stage.addEventListener("drop", (e) => { stage.classList.remove("drop"); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) { e.preventDefault(); setPicture(f); } });
document.addEventListener("paste", (e) => {
  if (e.target && e.target.closest && e.target.closest("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,[contenteditable]")) return;
  const f = [...(e.clipboardData ? e.clipboardData.files : [])].find((x) => /^image\//.test(x.type)); if (f) { e.preventDefault(); setPicture(f); }
});

// the scene under the frame: temple, then measuring points
function renderScene() {
  W = Math.max(300, stage.clientWidth); H = pic ? Math.max(120, Math.round(W * pic.ih / pic.iw)) : Math.round(W / PHI);
  scene.setAttribute("viewBox", `0 0 ${W} ${H}`); scene.setAttribute("width", W); scene.setAttribute("height", H);
  world.replaceChildren();
  el("rect", { x: 0, y: 0, width: W, height: H, style: "fill:var(--sky)" }, world);
  if (pic) drawPicture(el("g", {}, world)); else drawScene(el("g", {}, world));
  // the points are kept as fractions of the drawing, so a resize keeps them on what they measured
  if (sized && (sized[0] !== W || sized[1] !== H)) { const kx = W / sized[0], ky = H / sized[1]; for (const p of pts) { p.x *= kx; p.y *= ky; } if (kc) kc = [kc[0] * kx, kc[1] * ky]; mh = null; }
  sized = [W, H];
  mg = el("g", { class: "pm" }, world);
  drawMeasure();
  if (shown) showResults();
}
let sized = null;
// the chain, the preview of the next point and the golden-angle guides; drawn alone while the pointer moves
const unitNow = () => (ov && ov.visible() ? ov.unitPx() : 0);
function drawMeasure() {
  if (!mg) return;
  if (!measuring) { mg.replaceChildren(); return; }
  // faint rings on the drawing's corners near the pointer, as a hint of where clicks snap
  const near = mh ? cand.points.filter((q) => Math.hypot(q.x - mh.x, q.y - mh.y) < 70) : [];
  const o = stage.getBoundingClientRect(), blocks = (ov ? ov.uiRects() : []).map((q) => ({ x0: q.left - o.left, y0: q.top - o.top, x1: q.right - o.left, y1: q.bottom - o.top }));
  if (angleOn()) M.drawArms(mg, { v: pts[0], a: pts[1], b: pts[2], hover: dragI >= 0 ? null : mh, next: pts.length >= 3 ? "V · new angle" : "", guides: P.guides, refs: P.refs, marks: near, unit: unitNow(), values: shown, w: W, h: H, blocks });
  else M.draw(mg, { points: pts, hover: mh, guides: P.guides, refs: P.refs, marks: near, unit: unitNow(), values: shown, w: W, h: H, blocks });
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
    parts.push(`Frame <b>${f.w.toFixed(1)} × ${f.h.toFixed(1)}</b> px`, `ratio <b>${ratio.toFixed(6)}</b> ` + (Math.abs(nr.gap) < 1e-9 ? `= <b>${nr.label}</b>` : `≈ ${nr.label} (${nr.gap >= 0 ? "+" : "−"}${Math.abs(nr.gapPercent).toFixed(2)}%)`));
  } else parts.push(`Strip <b>${Math.max(f.w, f.h).toFixed(1)}</b> px long`, ...(s.shape === "free" ? [`at <b>${f.deg.toFixed(1)}°</b>`] : []));
  parts.push(s.one > 0 || s.unit === 0 ? `1 = <b>${u.toFixed(1)}</b> px` : `1 at <b>${C.label(s.unit)}</b> = <b>${u.toFixed(1)}</b> px`);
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
    $("read-sr").textContent = (s.shape === "frame" ? `Frame ${f.w.toFixed(0)} by ${f.h.toFixed(0)} pixels, ratio ${r.toFixed(3)}. ` : `Strip ${Math.max(f.w, f.h).toFixed(0)} pixels long${s.shape === "free" ? `, at ${f.deg.toFixed(0)} degrees` : ""}. `) +
      (s.one > 0 ? `The 1 is set to ${ov.unitPx().toFixed(1)} pixels.` : `The 1 is at ${C.spoken(s.unit)}, ${ov.unitPx().toFixed(1)} pixels.`);
  }, 400);
}

// the strip's own toolbar carries these two page tools as symbols: measuring and the magnifier
const stripTools = {
  measure: { name: "Click to measure", on: () => measuring, setOne: () => { if (!measuring) setMeasure(true); setMode("one"); }, items: [
    { t: "switch", label: "Click to measure", get: () => measuring, set: (v) => setMeasure(v) },
    { t: "acts", when: () => measuring, opts: [["Measure", () => $("m-run").click()], ["Undo", () => $("m-undo").click(), "Undo the last point"], ["Clear", () => $("m-clear").click()], ["Copy", () => $("m-copy").click(), "Copy the results as text"]] },
    { t: "chips", label: "What to measure", opts: [["points", "Points"], ["angle", "Angle"], ["one", "Set the 1"]], get: () => (one ? "one" : P.mode), set: (v) => (v === "one" ? stripTools.measure.setOne() : setMode(v)) },
    { t: "switch", label: "Golden angle guide", get: () => P.guides, set: (v) => setGuides(v) },
    { t: "switch", label: "Guides at 36°, 72° and 108°", get: () => P.refs, set: (v) => setRefs(v) },
    { t: "note", text: "Click point after point on the drawing. Clicks snap to corners and edges of the drawing and of the frame; hold Shift for a free point. Measure gives each length, each ratio, the nearest power of Φ and each corner's angle against the golden angle, below the drawing. In Angle mode, click a vertex and the ends of two arms: the angle between them against 137.51° and its partner 222.49°, in degrees and percent." } ] },
  loupe: { name: "Magnifier", on: () => !!lp && lp.get().on, items: [
    { t: "switch", label: "Magnifier on", get: () => !!lp && lp.get().on, set: (v) => lp.setOn(v) },
    { t: "chips", label: "Magnification", opts: ZOOMS.map((z) => [z, z + "×"]), get: () => P.zoom, set: (z) => lp.setZoom(z) },
    { t: "chips", label: "Where it sits", opts: [["on", "On the cursor"], ["off", "Beside it"]], get: () => P.at, set: (v) => lp.setAt(v) },
    { t: "note", text: "+ and − step the magnification while it is on; so does Alt with the mouse wheel over the drawing." } ] },
};

// the measured lengths read against the 1, so they follow the frame as it moves, sizes or steps its 1
function followFrame() { if (!ov || !measuring) return; drawMeasure(); if (shown) showResults(); }

ov = PhiOverlay.create({
  container: stage,
  state: saved,
  size: () => ({ W, H }),
  tools: stripTools,
  onRender: (info) => { readout(info); followFrame(); if (lp) lp.refresh(); },
  onCommit: (st) => { save(st); speak(); syncDock(); },
  onHide: () => { speak(); readout(null); followFrame(); const b = $("read").querySelector("button"); if (b) b.focus(); },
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
  if (!part) {
    e.preventDefault();
    // Angle: a press on a placed point picks it up, to drag it somewhere else
    if (angleOn()) {
      const p = toLocal(e), reach = coarse() ? 22 : 11; let best = -1, bd = reach;
      pts.forEach((q, i) => { const d = Math.hypot(q.x - p[0], q.y - p[1]); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { dragI = best; mh = null; try { stage.setPointerCapture(e.pointerId); } catch (_) { /* capture is a nicety */ } status("Moving point " + ["V", "A", "B"][best] + ". Release to set it."); drawMeasure(); return; }
    }
    addPoint(snapAt(toLocal(e), e.shiftKey)); return;
  }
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
const endDrag = () => { if (dragI < 0) return; dragI = -1; counted(); drawMeasure(); if (shown) showResults(); };
stage.addEventListener("pointerup", endDrag); stage.addEventListener("pointercancel", endDrag); stage.addEventListener("lostpointercapture", endDrag);
stage.addEventListener("pointermove", (e) => {
  const p = toLocal(e); hover = p; lp.move(e.clientX, e.clientY);
  if (dragI >= 0) { const q = snapAt(p, e.shiftKey); pts[dragI] = { x: q.x, y: q.y, kind: q.kind, label: q.label }; kc = [q.x, q.y]; drawMeasure(); if (shown) showResults(); return; }
  if (measuring) { mh = onFrame(e) && e.buttons ? null : snapAt(p, e.shiftKey); drawMeasure(); }
});
stage.addEventListener("pointerleave", () => { hover = null; lp.hide(); if (measuring && document.activeElement !== stage) { mh = null; drawMeasure(); } });
// Shift pressed or let go over the drawing: the preview follows at once
const reSnap = (e) => { if (measuring && e.key === "Shift" && hover && document.activeElement !== stage) { mh = snapAt(hover, e.type === "keydown"); drawMeasure(); } };
document.addEventListener("keydown", reSnap); document.addEventListener("keyup", reSnap);

document.addEventListener("keydown", (e) => {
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
    } else if (it.t === "range") {
      node = document.createElement("div"); const cap = document.createElement("p"); cap.textContent = it.label; const lab = document.createElement("label"), rg = document.createElement("input"), out = document.createElement("output");
      rg.type = "range"; rg.min = it.min; rg.max = it.max; rg.setAttribute("aria-label", it.label); out.setAttribute("aria-hidden", "true"); lab.append(rg, out); node.append(cap, lab);
      rg.addEventListener("input", () => it.set(+rg.value));
      sync = () => { const v = it.get(); if (+rg.value !== v) rg.value = v; out.textContent = it.text(v); rg.setAttribute("aria-valuetext", it.text(v)); };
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
  $("o-onefree").hidden = !(s.one > 0); $("o-more").checked = s.more; $("o-fliph").checked = s.fliph; $("o-flipv").checked = s.flipv; $("o-ext").checked = s.ext; $("o-free").checked = s.free; opShow(s.op);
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
$("o-fliph").checked = S0.fliph; $("o-fliph").addEventListener("change", (e) => ov.set({ fliph: e.target.checked }));
$("o-flipv").checked = S0.flipv; $("o-flipv").addEventListener("change", (e) => ov.set({ flipv: e.target.checked }));
$("o-ext").checked = S0.ext; $("o-ext").addEventListener("change", (e) => ov.set({ ext: e.target.checked }));
$("o-free").checked = S0.free; $("o-free").addEventListener("change", (e) => ov.set({ free: e.target.checked }));
const shapeBtns = [...document.querySelectorAll("[data-shape]")];
const syncShape = () => { const sh = ov.get().shape; shapeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.shape === sh))); };
shapeBtns.forEach((b) => b.addEventListener("click", () => { ov.set({ shape: b.dataset.shape }); syncShape(); }));
syncShape();
syncDock();
// Start here: three steps above the tools. Hiding them is remembered in this browser only (localStorage), and the title stays so they can come back.
{
  const box = $("start"), tg = $("start-toggle");
  const show = (on) => { box.toggleAttribute("data-off", !on); tg.textContent = on ? "Hide the steps" : "Show the steps"; };
  // on a phone the steps start folded, so the drawing is in reach at once; a choice made here before wins
  show(!store.get("startHidden", !!(window.matchMedia && window.matchMedia("(max-width:600px)").matches)));
  tg.addEventListener("click", () => { const on = box.hasAttribute("data-off"); show(on); store.set("startHidden", !on); });
  $("start-reset").addEventListener("click", () => $("b-reset").click());
}
$("b-reset").addEventListener("click", () => {
  $("o-more").checked = false; $("o-fliph").checked = false; $("o-flipv").checked = false; $("o-ext").checked = false; $("o-free").checked = false; opShow(PhiOverlay.DEFAULTS.op);
  Object.assign(P, PAGE_DEF); lp.setZoom(P.zoom, true); lp.setAt(P.at); $("m-ga").checked = P.guides; $("m-refs").checked = P.refs; setMode(P.mode, true);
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
const ONE_STEP = ["Click one end of the length to call 1.", "Now click its other end: the distance between them becomes 1."];
const angleOn = () => P.mode === "angle" && !one;
const ANGLE_STEP = ["Click the vertex V of the angle.", "Vertex placed. Click the end of arm 1 (A).", "Click the end of arm 2 (B).", "Angle set. Measure, drag a point to adjust it, or click to start another."];
function counted() {
  if (one) { status(ONE_STEP[Math.min(pts.length, 1)]); return; }
  if (angleOn()) { status(ANGLE_STEP[Math.min(pts.length, 3)]); return; }
  status(pts.length ? pts.length + " point" + (pts.length === 1 ? "" : "s") + (pts.length < 2 ? ". Place one more, then Measure." : ". Measure, or add more points.") : "Click points on the drawing, one after another.");
}
function setMeasure(on) {
  if (!on && one) { one = false; pts = []; syncModes(); }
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
function setRefs(v) { P.refs = v; $("m-refs").checked = v; save(); drawMeasure(); if (ov) ov.refreshTools(); }
$("m-refs").checked = P.refs; $("m-refs").addEventListener("change", (e) => setRefs(e.target.checked));
function syncModes() {
  for (const [id, m] of [["mm-points", "points"], ["mm-angle", "angle"], ["mm-one", "one"]]) $(id).setAttribute("aria-pressed", String((one ? "one" : P.mode) === m));
  $("m-anglehint").hidden = !angleOn();
}
// Points (a chain) or Angle (a vertex and two arms): the points placed so far do not carry over, as they mean something else
function setMode(m, quiet) {
  if (m !== "points" && m !== "angle" && m !== "one") return;
  const was = one, changed = (one ? "one" : P.mode) !== m; one = m === "one"; if (!one) P.mode = m;
  syncModes();
  if (was && !changed) { counted(); return; }
  if (changed) { pts = []; shown = false; dragI = -1; $("m-out").replaceChildren(); $("m-text").hidden = true; }
  if (!quiet) save();
  counted(); drawMeasure(); if (ov) ov.refreshTools();
}
$("mm-points").addEventListener("click", () => setMode("points")); $("mm-angle").addEventListener("click", () => setMode("angle")); $("mm-one").addEventListener("click", () => setMode("one"));
$("o-one").addEventListener("click", () => { closeMenus(); stripTools.measure.setOne(); $("stage").scrollIntoView({ block: "nearest" }); stage.focus({ preventScroll: true }); });
$("o-onefree").addEventListener("click", () => ov.freeOne());
setMode(P.mode, true);
function addPoint(q) {
  if (one) {
    // two points set the 1: the strip is laid on them, and measuring goes on in the mode it was in
    pts.push({ x: q.x, y: q.y, kind: q.kind, label: q.label });
    if (pts.length < 2) { counted(); drawMeasure(); return; }
    const r = ov.setOne([pts[0].x, pts[0].y], [pts[1].x, pts[1].y]);
    if (!r.ok) { pts.pop(); status("The two points are too close together: place them at least " + r.min + " px apart."); drawMeasure(); return; }
    setMode(P.mode); status("The 1 is now " + r.px.toFixed(1) + " px, and the strip runs on by powers of Φ. Click points to measure against it, or stop measuring (Escape) to move the strip.");
    return;
  }
  if (angleOn()) {
    if (pts.length >= 3) pts = [];
    pts.push({ x: q.x, y: q.y, kind: q.kind, label: q.label });
    const i = pts.length - 1, nm = ["vertex V", "arm 1 end A", "arm 2 end B"][i];
    status("Point " + nm + ", " + where(q) + ", at " + q.x.toFixed(1) + ", " + q.y.toFixed(1) + ". " + ANGLE_STEP[Math.min(pts.length, 3)]);
    drawMeasure(); if (shown) showResults();
    return;
  }
  pts.push({ x: q.x, y: q.y, kind: q.kind, label: q.label });
  const i = pts.length - 1, a = pts[i - 1];
  status("Point " + M.name(i) + ", " + where(q) + ", at " + q.x.toFixed(1) + ", " + q.y.toFixed(1) + (a ? "; " + M.name(i - 1) + M.name(i) + " = " + Math.hypot(q.x - a.x, q.y - a.y).toFixed(1) + " px." : ".") + (pts.length >= 2 ? " Measure when ready." : ""));
  drawMeasure(); if (shown) showResults();
}
function undo() { if (!pts.length) return; pts.pop(); counted(); drawMeasure(); if (shown) showResults(); }
$("m-undo").addEventListener("click", undo);
$("m-clear").addEventListener("click", () => { pts = []; shown = false; $("m-out").replaceChildren(); $("m-text").hidden = true; counted(); drawMeasure(); });
// the results stay up to date once shown: each new point, undo or resize redraws them
function result() { return M.results(pts, { unit: unitNow() }); }
function armsResult() { return pts.length >= 3 ? M.armsResult(pts[0], pts[1], pts[2], { unit: unitNow() }) : null; }
function showResults() {
  const out = $("m-out"); out.replaceChildren();
  const add = (t, hit) => { const li = document.createElement("li"); li.textContent = t; if (hit) li.className = "hit"; out.append(li); };
  if (angleOn()) {
    const res = armsResult();
    if (!res) { add("Place the vertex and the ends of both arms first."); return null; }
    M.armsLines(res).forEach((t) => add(t, res.theta !== null && ((/^Against the golden/.test(t) && Math.abs(res.vs.golden.gap) < 1) || (/^Against its partner/.test(t) && Math.abs(res.vs.partner.gap) < 1) || (/^Arm V. ÷/.test(t) && res.ratio && Math.abs(res.ratio.nearest.gapPercent) < 1))));
    return res;
  }
  if (pts.length < 2) { add("Place at least two points first."); return null; }
  const res = result(), L = M.lines(res);
  res.segs.forEach((sg, i) => add(L.segs[i], sg.nearest && Math.abs(sg.nearest.gapPercent) < 1));
  res.ratios.forEach((r, i) => add(L.ratios[i], r.nearest && Math.abs(r.nearest.gapPercent) < 1));
  res.angles.forEach((a, i) => add(L.angles[i], a.deg !== null && (Math.abs(a.gap) < 1 || Math.abs(a.ref.gap) < 1)));
  return res;
}
$("m-run").addEventListener("click", () => {
  shown = true; const res = showResults(); drawMeasure();
  // on a small screen the results lie below the fold: bring them into view
  $("m-out").scrollIntoView({ block: "nearest" });
  if (angleOn()) { status(res ? (res.theta === null ? "An arm has no length, so there is no angle." : "The angle is " + res.theta.toFixed(2) + "°, " + Math.abs(res.vs.golden.gap).toFixed(2) + "° " + (res.vs.golden.gap >= 0 ? "above" : "below") + " the golden angle. Details below; marked lines are within 1° of the golden angle or its partner, or 1% of a power of Φ.") : "Place the vertex and the ends of both arms first."); return; }
  status(res ? res.segs.length + " length" + (res.segs.length === 1 ? "" : "s") + ", " + res.ratios.length + " ratio" + (res.ratios.length === 1 ? "" : "s") + " and " + res.angles.length + " angle" + (res.angles.length === 1 ? "" : "s") + " below. Marked lines are within 1% of a power of Φ, or within 1° of the golden angle, 36°, 72° or 108°." : "Place at least two points first.");
});
// Copy as text: the clipboard where the browser allows it, else a selected text box to copy by hand
$("m-copy").addEventListener("click", async () => {
  const arms = angleOn() ? armsResult() : null;
  if (angleOn() ? !arms : pts.length < 2) { status(angleOn() ? "Place the vertex and the ends of both arms first." : "Place at least two points first."); return; }
  const t = arms ? M.armsText(arms) : M.text(result());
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
  e.preventDefault(); drawMeasure(); if (mh) loupeAtLocal([mh.x, mh.y]);
});

// ---------- magnifier ----------
// js/magnifier.js draws the loupe; here it magnifies the page's own drawing, with a styled copy of the frame laid on top
// (the frame lives in a closed shadow root, out of reach of <use>). The menu's buttons and the strip's toolbar read it through P.
$("zooms").innerHTML = ZOOMS.map((z) => `<button type="button" class="chip" data-z="${z}" aria-pressed="${z === P.zoom}">${z}×</button>`).join("");
const atBtns = [...document.querySelectorAll("[data-at]")];
function syncLoupe(s) {
  P.zoom = s.zoom; P.at = s.at;
  document.querySelectorAll("[data-z]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.z === s.zoom)));
  atBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.at === s.at)));
  $("o-loupe").checked = s.on; $("b-loupe").setAttribute("aria-pressed", String(s.on));
  if (ov) ov.refreshTools();
}
lp = PhiMagnifier.create({
  container: stage, zoom: P.zoom, at: P.at,
  source: PhiMagnifier.drawingSource({ scene, size: () => ({ W, H }), overlay: () => (ov && ov.visible() ? ov.snapshot() : null) }),
  onChange: (s) => { const was = P.zoom + P.at; syncLoupe(s); if (was !== P.zoom + P.at) save(); },
});
document.querySelectorAll("[data-z]").forEach((b) => b.addEventListener("click", () => lp.setZoom(+b.dataset.z)));
atBtns.forEach((b) => b.addEventListener("click", () => lp.setAt(b.dataset.at)));
$("o-loupe").addEventListener("change", (e) => lp.setOn(e.target.checked));
syncLoupe(lp.get());
// a keyboard cursor (measuring, drawing focused) takes the loupe with it
function loupeAtLocal(p) { const b = scene.getBoundingClientRect(), k = b.width / W; lp.move(b.left + p[0] * k, b.top + p[1] * k); }

// ---------- zoom note ----------
function zoomNote() {
  const dpr = window.devicePixelRatio || 1;
  $("zoom").innerHTML = `This window now: <b>${dpr.toFixed(2)}</b> device pixels per CSS pixel. That number is browser zoom times the screen's own pixel density; a page can't read the zoom on its own, so this is the figure the tool sees (1.00 at 100% zoom on a standard screen). Ratios between marks do not change with either; lengths in pixels do.`;
}
zoomNote(); window.addEventListener("resize", () => { zoomNote(); render(); });

const ro = new ResizeObserver(() => render()); ro.observe(stage);
render();
}
