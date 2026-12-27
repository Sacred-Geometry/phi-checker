// Phi Checker measuring: a chain of clicked points, snapping, the results and their text. No network and no state of its own.
// Shared by the demo page, the extension and the desktop app; loads after js/phi-core.js. Sets globalThis.PhiMeasure.
//
//   snap(p, targets, opts)     the point to keep for a click at p: a corner, a point on an edge, or p itself (a free click)
//   boxTargets(rects)          corners and edges of boxes, such as element boxes in the extension
//   pageTargets(x, y, skip)    the boxes of the elements under a click at (x, y), in client px (the extension's snapping)
//   results(points, opts)      each length, each pair's ratio and its nearest power of Φ, each corner's angle against the golden angle and against 36°, 72° and 108°
//   text(results)              the results as plain text, for copying
//   CHANCE                     the share of ratios that fall within 1% of some power of Φ by chance, and the widest gaps to the nearest one
//   draw(g, view)              the chain, the snap preview and the golden-angle guides, into an SVG group (classes pm-*)
//   armsResult(v, a, c)        the angle tool: a vertex and two arms, the angle between them against the golden angle and its partner
//   armsLines(res), armsText(res)   the angle tool's results, as shown and as copied
//   drawArms(g, view)          the vertex, its two arms, a clockwise arc and the guides, into an SVG group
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
  // Reading error: a point set by hand (free, or anywhere along an edge) is good to about half a px each way; a corner's place is exact.
  // First order: a length may be off by the sum of its two ends' errors, a ratio by the sum of its two lengths' relative errors, and an
  // arm's direction by asin(error ÷ length). ERR is in px, the relative errors are in percent and the angle's in degrees.
  const ERR = 0.5;
  const ptErr = (p) => (p.kind === "corner" ? 0 : ERR);
  const lenErr = (p, q, len) => (len > 0 ? (ptErr(p) + ptErr(q)) / len * 100 : 0);
  const armErr = (p, q, len) => Math.asin(Math.min(1, lenErr(p, q, len) / 100)) * DEG;
  const reading = (err, gap, unit) => (!(err > 0) ? "" : err < 0.005 ? "; reading error under 0.01" + unit : (Math.abs(gap) <= err ? "; inside the reading error of ±" : "; reading error ±") + fix(err, 2) + unit);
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
    let best = null, bd = o.corner ?? CORNER;
    for (const q0 of t.points || []) { const q = P(q0), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = { x: q.x, y: q.y, kind: "corner", label: q.label || "" }; } }
    if (best) return best;
    bd = o.edge ?? EDGE;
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
      const s = { name: name(i - 1) + name(i), len, err: lenErr(pts[i - 1], pts[i], len) };
      if (unit && len > 0) { s.units = len / unit; s.nearest = C.nearest(s.units); }
      out.segs.push(s); out.total += len;
    }
    for (let i = 1; i < out.segs.length; i++) {
      const a = out.segs[i - 1], b = out.segs[i], big = b.len >= a.len ? b : a, small = big === b ? a : b;
      out.ratios.push(small.len > 0 ? { big: big.name, small: small.name, r: big.len / small.len, nearest: C.nearest(big.len / small.len), err: a.err + b.err } : { big: big.name, small: small.name, r: null, nearest: null });
    }
    for (let i = 1; i + 1 < pts.length; i++) {
      const deg = angleAt(pts[i - 1], pts[i], pts[i + 1]), nm = "∠" + name(i - 1) + name(i) + name(i + 1);
      out.angles.push(deg === null ? { name: nm, deg: null } : { name: nm, deg, gap: deg - GA.deg, gapPercent: (deg / GA.deg - 1) * 100, ref: C.nearestAngle(deg), err: armErr(pts[i - 1], pts[i], out.segs[i - 1].len) + armErr(pts[i], pts[i + 1], out.segs[i].len) });
    }
    return out;
  }
  // how a nearest power reads: "≈ Φ (+0.02%)", or "= Φ" only when nothing but floating-point rounding is left (a gap below 1e-9)
  const near = (nr) => (Math.abs(nr.gap) < 1e-9 ? "= " + nr.label : "≈ " + nr.label + " (" + signed(nr.gapPercent, 2) + "%)");
  // Every ratio is near some power of Φ: the powers are ln Φ apart in log, so the nearest is at most a factor √Φ away (gaps from
  // 1/√Φ − 1 to √Φ − 1), and of ratios spread evenly in log a share ln(1.01/0.99) ÷ ln Φ falls within 1% of one.
  const CHANCE = Object.freeze({ within1: Math.log(1.01 / 0.99) / Math.log(C.PHI), low: (1 / Math.sqrt(C.PHI) - 1) * 100, high: (Math.sqrt(C.PHI) - 1) * 100 });
  const NOTES = ["Reading error: each point set by hand may be off by half a px each way (corners are taken as exact).",
    "Every ratio is near some power of Φ: about 1 in " + Math.round(1 / CHANCE.within1) + " falls within 1% of one by chance (ratios spread evenly on a log scale). A close match on its own does not show that a design was made with Φ."];
  const KIND = { corner: "on a corner", edge: "on an edge", free: "free" };
  // the lines of the results, as shown and as copied
  function lines(res) {
    const L = { segs: [], ratios: [], angles: [] }, GA = C.goldenAngle();
    for (const s of res.segs) L.segs.push(s.name + " = " + fix(s.len, 1) + " px" + (s.nearest ? " = " + fix(s.units, 4) + " × the 1 " + near(s.nearest) + reading(s.err, s.nearest.gapPercent, "%") : ""));
    for (const r of res.ratios) L.ratios.push(r.r === null ? r.small + " has no length, so there is no ratio." : r.big + " ÷ " + r.small + " = " + fix(r.r, 4) + " " + near(r.nearest) + reading(r.err, r.nearest.gapPercent, "%"));
    for (const a of res.angles) L.angles.push(a.deg === null ? a.name + ": two points coincide, so there is no angle." : a.name + " = " + fix(a.deg, 2) + "°, golden angle " + fix(GA.deg, 2) + "° (" + signed(a.gap, 2) + "°, " + signed(a.gapPercent, 2) + "%); nearest of 36°, 72°, 108°: " + a.ref.label + " (" + signed(a.ref.gap, 2) + "°, " + signed(a.ref.gapPercent, 2) + "%)" + reading(a.err, Infinity, "°"));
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
    out.push(...NOTES);
    out.push("Lengths are in CSS pixels, which browser zoom and the screen change; ratios and angles do not.");
    return out.join("\n");
  }

  // ---------- the angle tool: a vertex and two arms ----------
  // v, a, b: the vertex and the two arm ends, { x, y, kind, label } or [x, y]; opts: { unit: the frame's 1 in px }.
  // The angle between the arms is theta, 0° to 180°; clockwise from the first arm to the second is cw (0° to 360°). Against the golden
  // angle theta is read one way round, and against its partner 360° − theta the other way round (C.againstGolden).
  function armsResult(v, a, b, opts) {
    const o = opts || {}, V = P(v), A = P(a), B = P(b), unit = o.unit > 0 ? o.unit : 0;
    const arm = (q, nm) => { const len = Math.hypot(q.x - V.x, q.y - V.y), r = { name: "V" + nm, len, err: lenErr(V, q, len), turn: armErr(V, q, len) }; if (unit && len > 0) { r.units = len / unit; r.nearest = C.nearest(r.units); } return r; };
    const out = { vertex: { x: V.x, y: V.y, kind: V.kind || "free", label: V.label || "" }, ends: [A, B].map((q, i) => ({ name: i ? "B" : "A", x: q.x, y: q.y, kind: q.kind || "free", label: q.label || "" })), unit, arms: [arm(A, "A"), arm(B, "B")], ratio: null, name: "∠AVB", theta: null };
    const big = out.arms[1].len >= out.arms[0].len ? out.arms[1] : out.arms[0], small = big === out.arms[1] ? out.arms[0] : out.arms[1];
    if (small.len > 0) out.ratio = { big: big.name, small: small.name, r: big.len / small.len, nearest: C.nearest(big.len / small.len), err: big.err + small.err };
    const t = C.turnBetween([A.x - V.x, A.y - V.y], [B.x - V.x, B.y - V.y]);
    if (!t) return out;
    out.err = out.arms[0].turn + out.arms[1].turn; out.theta = t.theta; out.cw = t.cw; out.ccw = t.ccw; out.vs = C.againstGolden(t.theta); out.ref = C.nearestAngle(t.theta);
    return out;
  }
  function armsLines(res) {
    const L = [], GA = C.goldenAngle();
    for (const a of res.arms) L.push("Arm " + a.name + " = " + fix(a.len, 1) + " px" + (a.nearest ? " = " + fix(a.units, 4) + " × the 1 " + near(a.nearest) + reading(a.err, a.nearest.gapPercent, "%") : ""));
    if (res.ratio) L.push("Arm " + res.ratio.big + " ÷ arm " + res.ratio.small + " = " + fix(res.ratio.r, 4) + " " + near(res.ratio.nearest) + reading(res.ratio.err, res.ratio.nearest.gapPercent, "%"));
    if (res.theta === null) { L.push("An arm has no length, so there is no angle."); return L; }
    const vs = res.vs;
    L.push(res.name + " = " + fix(res.theta, 2) + "° between the arms; clockwise from arm VA to arm VB " + fix(res.cw, 2) + "°, counterclockwise " + fix(res.ccw, 2) + "°" + reading(res.err, Infinity, "°"));
    L.push("Against the golden angle " + fix(GA.deg, 2) + "° (" + GA.text + " = 360°/Φ²): " + fix(vs.golden.turn, 2) + "° is off by " + signed(vs.golden.gap, 2) + "°, " + signed(vs.golden.gapPercent, 2) + "%");
    L.push("Against its partner " + fix(GA.partner.deg, 2) + "° (" + GA.partner.text + " = 360°/Φ): the other way round, " + fix(vs.partner.turn, 2) + "° is off by " + signed(vs.partner.gap, 2) + "°, " + signed(vs.partner.gapPercent, 2) + "%");
    L.push("Nearest of 36°, 72°, 108°: " + res.ref.label + " (" + signed(res.ref.gap, 2) + "°, " + signed(res.ref.gapPercent, 2) + "%)");
    return L;
  }
  function armsText(res) {
    const out = ["Phi Checker · angle", "Vertex V (" + fix(res.vertex.x, 1) + ", " + fix(res.vertex.y, 1) + ") " + (res.vertex.label || KIND[res.vertex.kind] || "free") + "; " + res.ends.map((p) => p.name + " (" + fix(p.x, 1) + ", " + fix(p.y, 1) + ") " + (p.label || KIND[p.kind] || "free")).join("; ")];
    if (res.unit) out.push("The 1 = " + fix(res.unit, 1) + " px");
    out.push(...armsLines(res));
    out.push("Golden angle = 360°/Φ² = " + C.goldenAngle().text + " = " + fix(C.goldenAngle().deg, 6) + "°; its partner = 360°/Φ = " + C.goldenAngle().partner.text + " = " + fix(C.goldenAngle().partner.deg, 6) + "° (recomputed in floating point).");
    out.push("The golden triangle's angles are 36°, 72° and 108° (multiples of 180°/5; cos 36° = Φ/2, cos 72° = φ/2, cos 108° = −φ/2).");
    out.push(...NOTES);
    out.push("Lengths are in CSS pixels, which browser zoom and the screen change; ratios and angles do not.");
    return out.join("\n");
  }
  // view: { v, a, b } (a and b may be missing while the arms are being placed), { hover, guides, refs, marks, unit, values, left, top, w, h, blocks } as for draw()
  function drawArms(g, view) {
    const w = view || {}, V = w.v && P(w.v), A = w.a && P(w.a), B = w.b && P(w.b), have = [V, A, B].filter(Boolean).length;
    g.replaceChildren();
    if (w.marks) for (const q0 of w.marks) { const q = P(q0); el("circle", { cx: r1(q.x), cy: r1(q.y), r: 3.5, class: "pm-snap" }, g); }
    const on = board(w, [A, B].filter((q) => V && q).map((q) => [V, q]));
    const t = V && A && B && C.turnBetween([A.x - V.x, A.y - V.y], [B.x - V.x, B.y - V.y]);
    if (t) {
      const lu = Math.hypot(A.x - V.x, A.y - V.y), lv = Math.hypot(B.x - V.x, B.y - V.y), rr = Math.max(14, Math.min(34, Math.min(lu, lv) * 0.35));
      if (w.guides || w.refs) guides(g, on, A, V, B, { golden: w.guides, refs: w.refs });
      // the measured angle's own arc, the short way round, from the first arm toward the second
      const t0 = Math.atan2(A.y - V.y, A.x - V.x), turn = t.cw <= 180 ? 1 : -1, t1 = t0 + turn * t.theta / DEG;
      el("path", { d: `M${r1(V.x + Math.cos(t0) * rr)} ${r1(V.y + Math.sin(t0) * rr)}A${rr} ${rr} 0 0 ${turn > 0 ? 1 : 0} ${r1(V.x + Math.cos(t1) * rr)} ${r1(V.y + Math.sin(t1) * rr)}`, class: "pm-arc" }, g);
      const tm = t0 + turn * t.theta / DEG / 2, k = rr + (w.guides || w.refs ? 32 : 12), spot = (d, m) => [V.x + Math.cos(tm + d) * m, V.y + Math.sin(tm + d) * m];
      place(g, on, [fix(t.theta, 2) + "°"], [spot(0, k), spot(0, k + 14), spot(Math.PI, 18), spot(Math.PI, 30)]);
    }
    [A, B].forEach((q) => {
      if (!V || !q) return;
      el("line", { x1: r1(V.x), y1: r1(V.y), x2: r1(q.x), y2: r1(q.y), class: "pm-seg" }, g);
    });
    const h = w.hover;
    if (h && V && have < 3) { el("line", { x1: r1(V.x), y1: r1(V.y), x2: r1(h.x), y2: r1(h.y), class: "pm-band" }, g); }
    [[V, "V"], [A, "A"], [B, "B"]].forEach(([q, nm]) => { if (!q) return; el("circle", { cx: r1(q.x), cy: r1(q.y), r: 3.2, class: "pm-pt" + (q.kind === "free" ? " free" : "") }, g); pointLabel(g, on, q, nm); });
    [[A, "VA", B], [B, "VB", A]].forEach(([q, nm, other]) => { if (V && q) segLabel(g, on, V, q, nm, w, other ? [other] : []); });
    if (h) drawHover(g, h, w.next || ["V", "A", "B"][Math.min(have, 2)], w.w, have < 3 ? V : null);
  }

  // ---------- drawing ----------
  function el(tag, a, parent) { const n = root.document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; }
  const r1 = (v) => Math.round(v * 100) / 100;
  // ---- labels that keep clear of each other ----
  // The labels are placed last: each tries a list of spots and takes the first that covers no other label, no line and no part of what the host
  // draws on top (v.blocks), or the one that covers least. Boxes are { x0, y0, x1, y1 }; the text size is estimated, not measured (11 px type).
  const CHW = 6.4, LINE = 13;
  const boxAt = (x, y, lines) => { const w = Math.max(...lines.map((t) => t.length)) * CHW / 2, h = lines.length * LINE / 2; return { x0: x - w, y0: y - h, x1: x + w, y1: y + h }; };
  const shared = (p, q) => Math.max(0, Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0)) * Math.max(0, Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0));
  // the length of the segment [a, b] that lies inside the box
  function inBox(s, q) {
    let t0 = 0, t1 = 1; const d = [s[1].x - s[0].x, s[1].y - s[0].y];
    for (const [o, v, lo, hi] of [[s[0].x, d[0], q.x0, q.x1], [s[0].y, d[1], q.y0, q.y1]]) {
      if (!v) { if (o < lo || o > hi) return 0; continue; }
      const u = (lo - o) / v, w = (hi - o) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
    }
    return t1 > t0 ? (t1 - t0) * Math.hypot(d[0], d[1]) : 0;
  }
  // on: { boxes, segs, blocks, left, top, w, h }: what is already there, and the drawing's sides
  function board(v, segs) { return { boxes: [], segs, blocks: v.blocks || [], left: v.left || 0, top: v.top || 0, w: v.w || Infinity, h: v.h || Infinity }; }
  function place(g, on, lines, spots, cls) {
    let best = null;
    for (const [x, y] of spots) {
      const q = boxAt(x, y, lines);
      let cost = on.boxes.reduce((n, p) => n + shared(p, q), 0) + on.blocks.reduce((n, p) => n + shared(p, q), 0) + on.segs.reduce((n, l) => n + inBox(l, q) * 4, 0);
      if (q.x0 < on.left || q.x1 > on.w || q.y0 < on.top || q.y1 > on.h) cost += 5000;
      if (!best || cost < best.cost - 1) best = { cost, x, y, q };
      if (!cost) break;
    }
    on.boxes.push(best.q);
    lines.forEach((t, i) => { const n = el("text", { x: r1(best.x), y: r1(best.y + (i - (lines.length - 1) / 2) * LINE + 4), "text-anchor": "middle", class: cls || "pm-lab" }, g); n.textContent = t; });
  }
  const cornerText = (a, b, c) => { const d = angleAt(a, b, c); return d === null ? "" : " " + fix(d, 1) + "°"; };
  // A segment's label, beside its middle: its name and length in px at all times, and once measured (v.values) a second line with its length in
  // units of the 1 (v.unit) and the nearest power of Φ. The side away from the points in `avoid` comes first.
  function segLabel(g, on, a, b, nm, v, avoid) {
    const len = Math.hypot(b.x - a.x, b.y - a.y), out = [nm + " " + fix(len, 1) + " px"];
    if (v.values && v.unit > 0 && len > 0) { const u = len / v.unit; out.push(fix(u, 3) + " " + near(C.nearest(u))); }
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    let nx = len ? -(b.y - a.y) / len : 0, ny = len ? (b.x - a.x) / len : 1;
    if (avoid.reduce((s, p) => s + (p.x - mx) * nx + (p.y - my) * ny, 0) > 0) { nx = -nx; ny = -ny; }
    const q = boxAt(0, 0, out), off = Math.abs(nx) * q.x1 + Math.abs(ny) * q.y1 + 5, spots = [];
    for (const more of [0, 14, 30, 50]) for (const side of [1, -1]) for (const t of [0.5, 0.35, 0.65, 0.2, 0.8, 0, 1]) {
      const k = side * (off + more); spots.push([a.x + (b.x - a.x) * t + nx * k, a.y + (b.y - a.y) * t + ny * k]);
    }
    place(g, on, out, spots);
  }
  // A point's name (with its angle once measured): up and to the right of it, or the nearest clear spot round it.
  function pointLabel(g, on, p, txt) {
    const hw = txt.length * CHW / 2, spots = [];
    for (const k of [0, 8]) for (const [x, y] of [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) spots.push([p.x + x * (hw + 6 + k), p.y + y * (LINE / 2 + (x ? 4 : 7) + k)]);
    place(g, on, [txt], spots);
  }
  // Guides at the corner b, from arm b→a, turning toward c (the side the second arm lies on): a dashed arm and clockwise-style arc for the exact
  // golden angle (o.golden), and a dotted arm for each of 36°, 72° and 108° (o.refs, I28), the nearest to the measured angle marked.
  function guides(g, on, a, b, c, o) {
    const ux = a.x - b.x, uy = a.y - b.y, vx = c.x - b.x, vy = c.y - b.y, lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    if (!(lu > 0 && lv > 0)) return;
    const turn = ux * vy - uy * vx >= 0 ? 1 : -1, t0 = Math.atan2(uy, ux);
    const arm = Math.max(24, Math.min(Math.max(lu, lv), 140)), rr = Math.max(14, Math.min(34, Math.min(lu, lv) * 0.35));
    const at = (t, k) => [b.x + Math.cos(t) * k, b.y + Math.sin(t) * k];
    if (o.refs) {
      const near = C.nearestAngle(angleAt(a, b, c));
      for (const ra of C.referenceAngles()) {
        const t = t0 + turn * ra.rad, e = at(t, arm * 0.8), hit = near && near.deg === ra.deg, lp = at(t, arm * 0.8 + 12);
        el("line", { x1: r1(b.x), y1: r1(b.y), x2: r1(e[0]), y2: r1(e[1]), class: "pm-ref" + (hit ? " hit" : "") }, g);
        place(g, on, [ra.label], [lp], "pm-refl" + (hit ? " hit" : ""));
      }
    }
    if (o.golden) {
      const t1 = t0 + turn * C.goldenAngle().rad, e = at(t1, arm);
      el("line", { x1: r1(b.x), y1: r1(b.y), x2: r1(e[0]), y2: r1(e[1]), class: "pm-ga" }, g);
      // in SVG's y-down view, a positive turn is clockwise: sweep 1
      const s0 = at(t0, rr), s1 = at(t1, rr);
      el("path", { d: `M${r1(s0[0])} ${r1(s0[1])}A${rr} ${rr} 0 0 ${turn > 0 ? 1 : 0} ${r1(s1[0])} ${r1(s1[1])}`, class: "pm-ga" }, g);
      const tm = t0 + turn * C.goldenAngle().rad / 2, txt = fix(C.goldenAngle().deg, 1) + "°";
      place(g, on, [txt], [at(tm, rr + 12), at(tm, rr + 26), at(tm + 0.5, rr + 18), at(tm - 0.5, rr + 18), at(t1, arm + 16)], "pm-gal");
    }
  }
  // what the next click would keep, and its distance from the point before it (from): a ring on a corner, a diamond on an edge, a cross for a free point, and its name and where it lies
  function drawHover(g, h, next, w, from) {
      if (h.kind === "corner") el("circle", { cx: r1(h.x), cy: r1(h.y), r: 7, class: "pm-hov" }, g);
      else if (h.kind === "edge") el("path", { d: `M${r1(h.x)} ${r1(h.y - 6)}l6 6l-6 6l-6-6z`, class: "pm-hov" }, g);
      else el("path", { d: `M${r1(h.x - 7)} ${r1(h.y)}h14M${r1(h.x)} ${r1(h.y - 7)}v14`, class: "pm-hov free" }, g);
      const tip = h.kind === "free" ? "free" : h.label || h.kind;
      // the tip reads to the right of the cursor, or to its left near the right side (v.w: the drawing's width)
      const txt = next + " · " + tip + (from ? " · " + fix(Math.hypot(h.x - from.x, h.y - from.y), 1) + " px" : ""), left = w && h.x + 16 + txt.length * 6.2 > w;
      const t = el("text", { x: r1(left ? h.x - 10 : h.x + 10), y: r1(h.y + 16), "text-anchor": left ? "end" : "start", class: "pm-tip" }, g); t.textContent = txt;
  }

  // view: { points, hover: { x, y, kind, label } | null, guides (golden angle at each corner), refs (36°, 72° and 108° at each corner), marks (snap targets to hint at),
  // unit (the frame's 1 in px), values (measured: show each length against the 1 and each corner's angle), left, top, w and h (the drawing's sides),
  // blocks (boxes { x0, y0, x1, y1 } the host draws on top, which the labels keep clear of) }
  function draw(g, view) {
    const v = view || {}, pts = (v.points || []).map(P);
    g.replaceChildren();
    if (v.marks) for (const q0 of v.marks) { const q = P(q0); el("circle", { cx: r1(q.x), cy: r1(q.y), r: 3.5, class: "pm-snap" }, g); }
    const on = board(v, pts.slice(1).map((p, i) => [pts[i], p]));
    if (v.guides || v.refs) for (let i = 1; i + 1 < pts.length; i++) guides(g, on, pts[i - 1], pts[i], pts[i + 1], { golden: v.guides, refs: v.refs });
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      el("line", { x1: r1(a.x), y1: r1(a.y), x2: r1(b.x), y2: r1(b.y), class: "pm-seg" }, g);
    }
    const h = v.hover;
    if (h && pts.length) { const a = pts[pts.length - 1]; el("line", { x1: r1(a.x), y1: r1(a.y), x2: r1(h.x), y2: r1(h.y), class: "pm-band" }, g); }
    pts.forEach((p, i) => { el("circle", { cx: r1(p.x), cy: r1(p.y), r: 3.2, class: "pm-pt" + (p.kind === "free" ? " free" : "") }, g); pointLabel(g, on, p, name(i) + (v.values && i > 0 && i + 1 < pts.length ? cornerText(pts[i - 1], p, pts[i + 1]) : "")); });
    for (let i = 1; i < pts.length; i++) segLabel(g, on, pts[i - 1], pts[i], name(i - 1) + name(i), v, [pts[i - 2], pts[i + 1]].filter(Boolean));
    if (h) drawHover(g, h, name(pts.length), v.w, pts[pts.length - 1]);
  }

  const api = Object.freeze({ CORNER, EDGE, CHANCE, name, snap, boxTargets, pageTargets, angleAt, results, lines, text, draw, near, armsResult, armsLines, armsText, drawArms });
  root.PhiMeasure = api;
  if (typeof module === "object" && module && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
