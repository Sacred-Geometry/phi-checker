// Phi Checker measuring: a chain of clicked points, snapping, the results and their text. No network and no state of its own.
// Shared by the demo page, the extension and the desktop app; loads after js/phi-core.js. Sets globalThis.PhiMeasure.
//
//   snap(p, targets, opts)     the point to keep for a click at p: a corner, a point on an edge, or p itself (a free click)
//   boxTargets(rects)          corners and edges of boxes, such as element boxes in the extension
//   pageTargets(x, y, skip)    the boxes of the elements under a click at (x, y), in client px (the extension's snapping)
//   results(points, opts)      each length, each pair's ratio and its nearest power of Φ, each corner's angle against the golden angle and against 36°, 72° and 108°
//   text(results)              the results as plain text, for copying
//   draw(g, view)              the chain, the snap preview and the golden-angle guides, into an SVG group (classes pm-*)
(function (root) {
  "use strict";
  const C = root.PhiCore;
  if (!C) throw new Error("PhiMeasure needs js/phi-core.js loaded first.");
  const NS = "http://www.w3.org/2000/svg";
  const CORNER = 12, EDGE = 8;           // snap reach in px: a corner within 12 px wins over an edge within 8 px
  const DEG = 180 / Math.PI;

  // A, B, … Z, then A2, B2, …
  const name = (i) => String.fromCharCode(65 + (i % 26)) + (i < 26 ? "" : String(Math.floor(i / 26) + 1));
  const fix = (v, d) => (Object.is(+v.toFixed(d), -0) ? 0 : v).toFixed(d);
  const signed = (v, d) => (v >= 0 ? "+" : "−") + fix(Math.abs(v), d);

  // ---------- snapping ----------
  // targets: { points: [{ x, y, label }], segs: [{ x1, y1, x2, y2, label }], circles: [{ cx, cy, r, label }] }; arrays [x, y] and
  // [x1, y1, x2, y2] and [cx, cy, r] work too. opts: { off (Shift held: no snapping), corner, edge (reach in px) }.
  // Returns { x, y, kind: "corner" | "edge" | "free", label }.
  const P = (p) => (Array.isArray(p) ? { x: p[0], y: p[1], label: p[2] } : p);
  const S = (s) => (Array.isArray(s) ? { x1: s[0], y1: s[1], x2: s[2], y2: s[3], label: s[4] } : s);
  const O = (c) => (Array.isArray(c) ? { cx: c[0], cy: c[1], r: c[2], label: c[3] } : c);
  function nearOnSeg(px, py, s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((px - s.x1) * dx + (py - s.y1) * dy) / L2)) : 0;
    return [s.x1 + t * dx, s.y1 + t * dy];
  }
  function snap(p, targets, opts) {
    const o = opts || {}, x = p[0], y = p[1], t = targets || {};
    if (o.off) return { x, y, kind: "free", label: "" };
    let best = null, bd = o.corner || CORNER;
    for (const q0 of t.points || []) { const q = P(q0), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = { x: q.x, y: q.y, kind: "corner", label: q.label || "" }; } }
    if (best) return best;
    bd = o.edge || EDGE;
    for (const s0 of t.segs || []) { const s = S(s0), [qx, qy] = nearOnSeg(x, y, s), d = Math.hypot(qx - x, qy - y); if (d < bd) { bd = d; best = { x: qx, y: qy, kind: "edge", label: s.label || "" }; } }
    for (const c0 of t.circles || []) {
      const c = O(c0), dx = x - c.cx, dy = y - c.cy, r = Math.hypot(dx, dy);
      if (!(r > 0)) continue;
      const d = Math.abs(r - c.r); if (d < bd) { bd = d; best = { x: c.cx + dx / r * c.r, y: c.cy + dy / r * c.r, kind: "edge", label: c.label || "" }; }
    }
    return best || { x, y, kind: "free", label: "" };
  }
  // corners and edges of boxes { left, top, right, bottom } (a DOMRect works) or { x, y, width, height }
  function boxTargets(rects, into) {
    const t = into || { points: [], segs: [], circles: [] };
    for (const r of rects) {
      const l = r.left !== undefined ? r.left : r.x, tp = r.top !== undefined ? r.top : r.y;
      const rt = r.right !== undefined ? r.right : l + r.width, b = r.bottom !== undefined ? r.bottom : tp + r.height, pl = r.label ? r.label + " corner" : "", sl = r.label ? r.label + " edge" : "";
      if (!(rt > l) && !(b > tp)) continue;
      t.points.push({ x: l, y: tp, label: pl }, { x: rt, y: tp, label: pl }, { x: rt, y: b, label: pl }, { x: l, y: b, label: pl });
      t.segs.push({ x1: l, y1: tp, x2: rt, y2: tp, label: sl }, { x1: rt, y1: tp, x2: rt, y2: b, label: sl }, { x1: rt, y1: b, x2: l, y2: b, label: sl }, { x1: l, y1: b, x2: l, y2: tp, label: sl });
    }
    return t;
  }
  // The boxes of the elements under a click, in client px: the deepest few, skipping the page itself and the overlay (skip).
  function pageTargets(x, y, skip) {
    const d = root.document; if (!d || !d.elementsFromPoint) return { points: [], segs: [], circles: [] };
    const rects = [];
    for (const n of d.elementsFromPoint(x, y)) {
      if (n === d.documentElement || n === d.body || (skip && (n === skip || skip.contains(n)))) continue;
      const r = n.getBoundingClientRect(); if (r.width < 2 && r.height < 2) continue;
      rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, label: n.tagName.toLowerCase() });
      if (rects.length >= 4) break;
    }
    return boxTargets(rects);
  }

  // ---------- results ----------
  // points: [{ x, y, kind, label }] (or [x, y]); opts: { unit: the frame's 1 in px, to give each length in powers of Φ too }
  function angleAt(a, b, c) {
    const ux = a.x - b.x, uy = a.y - b.y, vx = c.x - b.x, vy = c.y - b.y;
    if (!(Math.hypot(ux, uy) > 0 && Math.hypot(vx, vy) > 0)) return null;
    return Math.atan2(Math.abs(ux * vy - uy * vx), ux * vx + uy * vy) * DEG;   // 0° to 180°
  }
  function results(points, opts) {
    const o = opts || {}, pts = points.map(P), GA = C.goldenAngle();
    const unit = o.unit > 0 ? o.unit : 0;
    const out = { points: pts.map((p, i) => ({ name: name(i), x: p.x, y: p.y, kind: p.kind || "free", label: p.label || "" })), segs: [], ratios: [], angles: [], unit, total: 0 };
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      const s = { name: name(i - 1) + name(i), len };
      if (unit && len > 0) { s.units = len / unit; s.nearest = C.nearest(s.units); }
      out.segs.push(s); out.total += len;
    }
    for (let i = 1; i < out.segs.length; i++) {
      const a = out.segs[i - 1], b = out.segs[i], big = b.len >= a.len ? b : a, small = big === b ? a : b;
      out.ratios.push(small.len > 0 ? { big: big.name, small: small.name, r: big.len / small.len, nearest: C.nearest(big.len / small.len) } : { big: big.name, small: small.name, r: null, nearest: null });
    }
    for (let i = 1; i + 1 < pts.length; i++) {
      const deg = angleAt(pts[i - 1], pts[i], pts[i + 1]), nm = "∠" + name(i - 1) + name(i) + name(i + 1);
      out.angles.push(deg === null ? { name: nm, deg: null } : { name: nm, deg, gap: deg - GA.deg, gapPercent: (deg / GA.deg - 1) * 100, ref: C.nearestAngle(deg) });
    }
    return out;
  }
  // how a nearest power reads: "≈ Φ (+0.02%)", or "= Φ" when the gap is below 0.005%
  const near = (nr) => (Math.abs(nr.gapPercent) < 0.005 ? "= " : "≈ ") + nr.label + " (" + signed(nr.gapPercent, 2) + "%)";
  const KIND = { corner: "on a corner", edge: "on an edge", free: "free" };
  // the lines of the results, as shown and as copied
  function lines(res) {
    const L = { segs: [], ratios: [], angles: [] }, GA = C.goldenAngle();
    for (const s of res.segs) L.segs.push(s.name + " = " + fix(s.len, 1) + " px" + (s.nearest ? " = " + fix(s.units, 4) + " × the 1 " + near(s.nearest) : ""));
    for (const r of res.ratios) L.ratios.push(r.r === null ? r.small + " has no length, so there is no ratio." : r.big + " ÷ " + r.small + " = " + fix(r.r, 4) + " " + near(r.nearest));
    for (const a of res.angles) L.angles.push(a.deg === null ? a.name + ": two points coincide, so there is no angle." : a.name + " = " + fix(a.deg, 2) + "°, golden angle " + fix(GA.deg, 2) + "° (" + signed(a.gap, 2) + "°, " + signed(a.gapPercent, 2) + "%); nearest of 36°, 72°, 108°: " + a.ref.label + " (" + signed(a.ref.gap, 2) + "°, " + signed(a.ref.gapPercent, 2) + "%)");
    return L;
  }
  function text(res) {
    const L = lines(res), out = ["Phi Checker · measure"];
    out.push("Points: " + res.points.map((p) => p.name + " (" + fix(p.x, 1) + ", " + fix(p.y, 1) + ") " + (p.label ? p.label : KIND[p.kind] || "free")).join("; "));
    if (res.unit) out.push("The 1 = " + fix(res.unit, 1) + " px");
    out.push(...L.segs);
    if (res.segs.length > 1) out.push("Whole chain = " + fix(res.total, 1) + " px");
    out.push(...L.ratios, ...L.angles);
    out.push("Golden angle = 360°/Φ² = " + C.goldenAngle().text + " = " + fix(C.goldenAngle().deg, 6) + "° (recomputed in floating point).");
    out.push("The golden triangle's angles are 36°, 72° and 108° (multiples of 180°/5; cos 36° = Φ/2, cos 72° = φ/2, cos 108° = −φ/2).");
    out.push("Lengths are in CSS pixels, which browser zoom and the screen change; ratios and angles do not.");
    return out.join("\n");
  }

  // ---------- drawing ----------
  function el(tag, a, parent) { const n = root.document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; }
  const r1 = (v) => Math.round(v * 100) / 100;
  // the exact golden angle laid at corner b, from arm b→a, turning toward c: a dashed arm and its arc, so the gap to b→c shows
  function goldenGuide(g, a, b, c) {
    const ux = a.x - b.x, uy = a.y - b.y, vx = c.x - b.x, vy = c.y - b.y, lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    if (!(lu > 0 && lv > 0)) return;
    const turn = ux * vy - uy * vx >= 0 ? 1 : -1, t0 = Math.atan2(uy, ux), t1 = t0 + turn * C.goldenAngle().rad;
    const arm = Math.max(24, Math.min(lv, 140)), rr = Math.max(14, Math.min(34, Math.min(lu, lv) * 0.35));
    el("line", { x1: r1(b.x), y1: r1(b.y), x2: r1(b.x + Math.cos(t1) * arm), y2: r1(b.y + Math.sin(t1) * arm), class: "pm-ga" }, g);
    // in SVG's y-down view, a positive turn is clockwise: sweep 1
    el("path", { d: `M${r1(b.x + Math.cos(t0) * rr)} ${r1(b.y + Math.sin(t0) * rr)}A${rr} ${rr} 0 0 ${turn > 0 ? 1 : 0} ${r1(b.x + Math.cos(t1) * rr)} ${r1(b.y + Math.sin(t1) * rr)}`, class: "pm-ga" }, g);
    const tm = t0 + turn * C.goldenAngle().rad / 2, lab = el("text", { x: r1(b.x + Math.cos(tm) * (rr + 12)), y: r1(b.y + Math.sin(tm) * (rr + 12) + 4), "text-anchor": "middle", class: "pm-gal" }, g);
    lab.textContent = fix(C.goldenAngle().deg, 1) + "°";
  }
  // view: { points, hover: { x, y, kind, label } | null, guides (golden angle at each corner), marks (snap targets to hint at), w (width) }
  function draw(g, view) {
    const v = view || {}, pts = (v.points || []).map(P);
    g.replaceChildren();
    if (v.marks) for (const q0 of v.marks) { const q = P(q0); el("circle", { cx: r1(q.x), cy: r1(q.y), r: 3.5, class: "pm-snap" }, g); }
    if (v.guides) for (let i = 1; i + 1 < pts.length; i++) goldenGuide(g, pts[i - 1], pts[i], pts[i + 1]);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      el("line", { x1: r1(a.x), y1: r1(a.y), x2: r1(b.x), y2: r1(b.y), class: "pm-seg" }, g);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l;
      const t = el("text", { x: r1(mx + nx * 10), y: r1(my + ny * 10 + 4), "text-anchor": "middle", class: "pm-lab" }, g); t.textContent = name(i - 1) + name(i);
    }
    const h = v.hover;
    if (h && pts.length) { const a = pts[pts.length - 1]; el("line", { x1: r1(a.x), y1: r1(a.y), x2: r1(h.x), y2: r1(h.y), class: "pm-band" }, g); }
    pts.forEach((p, i) => { el("circle", { cx: r1(p.x), cy: r1(p.y), r: 3.2, class: "pm-pt" + (p.kind === "free" ? " free" : "") }, g); const t = el("text", { x: r1(p.x + 7), y: r1(p.y - 7), class: "pm-lab" }, g); t.textContent = name(i); });
    if (h) {
      // what the next click would keep: a ring on a corner, a diamond on an edge, a cross for a free point
      if (h.kind === "corner") el("circle", { cx: r1(h.x), cy: r1(h.y), r: 7, class: "pm-hov" }, g);
      else if (h.kind === "edge") el("path", { d: `M${r1(h.x)} ${r1(h.y - 6)}l6 6l-6 6l-6-6z`, class: "pm-hov" }, g);
      else el("path", { d: `M${r1(h.x - 7)} ${r1(h.y)}h14M${r1(h.x)} ${r1(h.y - 7)}v14`, class: "pm-hov free" }, g);
      const tip = h.kind === "free" ? "free" : h.label || h.kind;
      // the tip reads to the right of the cursor, or to its left near the right side (v.w: the drawing's width)
      const txt = name(pts.length) + " · " + tip, left = v.w && h.x + 16 + txt.length * 6.2 > v.w;
      const t = el("text", { x: r1(left ? h.x - 10 : h.x + 10), y: r1(h.y + 16), "text-anchor": left ? "end" : "start", class: "pm-tip" }, g); t.textContent = txt;
    }
  }

  const api = Object.freeze({ CORNER, EDGE, name, snap, boxTargets, pageTargets, angleAt, results, lines, text, draw, near });
  root.PhiMeasure = api;
  if (typeof module === "object" && module && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
