// Phi Checker golden figures: the geometry of the overlays, from exact data. Pure: no DOM, no network, no state.
// Loaded after js/phi-core.js; sets globalThis.PhiGolden (and module.exports under Node, for tools/validate.mjs).
//
// Every figure is laid out from the exact relations below and fitted, without changing its shape, into a box the caller gives
// (the frame, or the golden field of a freed frame or a strip). Coordinates are SVG's: x to the right, y down, so a positive
// turn is clockwise. Circles, arcs and spirals run clockwise; mirror turns the other way.
//
//   rings        concentric circles r₀·Φⁿ: Φ outward, φ inward
//   triangle     golden triangle 36°–72°–72°, legs : base = Φ : 1; cut from a base vertex into a gnomon and a smaller golden triangle (× φ)
//   gnomon       golden gnomon 108°–36°–36°, base : legs = Φ : 1; cut into a golden triangle and a smaller gnomon (× φ)
//   spiral       quarter-turn arcs through the squares of a golden rectangle, and the true logarithmic spiral through the same points
//   pentagon     regular pentagon of circumradius R, its pentagram, and the next pentagon inside, turned 180° and scaled by φ²
(function (root) {
  "use strict";
  const C = root.PhiCore;
  if (!C) throw new Error("PhiGolden needs js/phi-core.js loaded first.");
  const { PHI, phi } = C;
  const RAD = Math.PI / 180;

  // The exact relations, as text, with the shapes they belong to. The numbers below are computed from PHI, never typed in.
  const SHAPES = Object.freeze({
    triangle: Object.freeze({ name: "Golden triangle", angles: Object.freeze([36, 72, 72]), ratio: "legs : base = Φ : 1", cut: "the bisector of a base angle cuts a gnomon (108°–36°–36°) and a golden triangle φ times as long" }),
    gnomon: Object.freeze({ name: "Golden gnomon", angles: Object.freeze([108, 36, 36]), ratio: "base : legs = Φ : 1", cut: "a golden triangle with legs equal to its legs leaves a smaller gnomon, φ times as long" }),
    pentagon: Object.freeze({ name: "Pentagon and pentagram", angles: Object.freeze([108, 36]), ratio: "diagonal : side = Φ : 1", cut: "the pentagram's inner pentagon is the outer one turned 180° and scaled by φ²" }),
    spiral: Object.freeze({ name: "Golden spiral", ratio: "each quarter turn shrinks by φ", cut: "quarter arcs through the squares of a golden rectangle, and the logarithmic spiral r = a·Φ^(2θ/π) through the same points" }),
    rings: Object.freeze({ name: "Golden circles", ratio: "each ring is Φ times the one inside", cut: "radii r₀·Φⁿ from the field's inscribed circle" }),
  });

  const COS36 = PHI / 2;                                      // cos 36° = Φ/2
  const SIN72 = Math.sqrt(1 - phi * phi / 4);                  // sin 72° (cos 18°), from sin 18° = φ/2
  const close = (a, b, t) => Math.abs(a - b) <= (t === undefined ? 1e-9 : t) * Math.max(1, Math.abs(b));

  // ---------- boxes ----------
  // A box { x, y, w, h } is golden when its long side is Φ times its short side.
  const isGolden = (b) => close(Math.max(b.w, b.h) / Math.min(b.w, b.h), PHI, 1e-6);
  // The largest rectangle of the given width : height ratio inside a box, centered.
  function fitRatio(b, ratio) {
    let w = b.w, h = w / ratio;
    if (h > b.h) { h = b.h; w = h * ratio; }
    return { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h };
  }
  // The golden rectangle an overlay is drawn on, inside a box: the box itself when it is golden, else the largest golden one
  // inside it with the same orientation (landscape when the box is at least as wide as tall).
  const goldenIn = (b) => (isGolden(b) ? { x: b.x, y: b.y, w: b.w, h: b.h } : fitRatio(b, b.w >= b.h ? PHI : 1 / PHI));
  // Fit a shape of the given bounding width and height inside a box, centered, at the largest size that keeps its shape.
  function fitShape(b, sw, sh) { const k = Math.min(b.w / sw, b.h / sh); return { k, ox: b.x + (b.w - sw * k) / 2, oy: b.y + (b.h - sh * k) / 2 }; }

  // ---------- circles ----------
  // Rings r₀·Φⁿ for n from −inward to outward; n = 0 is the base ring (the inscribed circle of the golden field).
  function rings(r0, outward, inward) {
    const out = [];
    for (let n = -Math.max(0, inward | 0); n <= Math.max(0, outward | 0); n++) out.push({ n, r: r0 * C.value(n), label: C.label(n) });
    return out;
  }

  // ---------- triangles and gnomons ----------
  // Vertices are [apex, base1, base2], apex first. The unit shape has legs of length 1, apex at the origin and the base below it.
  function unitShape(kind) {
    const s = kind === "gnomon" ? PHI / 2 : phi / 2;           // sin of half the apex angle: sin 18° = φ/2, sin 54° = Φ/2
    const c = Math.sqrt(1 - s * s);
    return [[0, 0], [s, c], [-s, c]];
  }
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  // One cut. A triangle [X, Y, Z] gives the gnomon [D, X, Z] and the triangle [Z, Y, D], with D on XY and YD = XY·φ².
  // A gnomon [X, Y, Z] gives the triangle [Z, X, D] and the gnomon [D, X, Y], with D on YZ and ZD = XZ (so YD = YZ·φ²).
  function cut(kind, v) {
    const [X, Y, Z] = v;
    if (kind === "tri") { const D = lerp(Y, X, phi * phi); return { line: [Z, D], gnomon: [D, X, Z], tri: [Z, Y, D], next: "tri" }; }
    const D = lerp(Z, Y, phi); return { line: [X, D], tri: [Z, X, D], gnomon: [D, X, Y], next: "gnomon" };
  }
  // The shape kind ("tri" or "gnomon") cut `depth` times, always again in the piece of the same kind.
  // Returns { kind, outline, cuts: [[p, q]], pieces: [{ kind, pts, level }], box: { w, h } } in the unit shape's coordinates.
  function nested(kind, depth) {
    const outline = unitShape(kind === "gnomon" ? "gnomon" : "tri"), cuts = [], pieces = [];
    let v = outline;
    for (let i = 0; i < Math.max(0, depth | 0); i++) {
      const c = cut(kind, v); cuts.push(c.line);
      if (kind === "tri") { pieces.push({ kind: "gnomon", pts: c.gnomon, level: i }); v = c.tri; } else { pieces.push({ kind: "tri", pts: c.tri, level: i }); v = c.gnomon; }
    }
    pieces.push({ kind, pts: v, level: Math.max(0, depth | 0) });
    const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
    return { kind, outline, cuts, pieces, box: { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) } };
  }
  // The nest fitted into a box: every point in px.
  function triangles(box, kind, depth) {
    const n = nested(kind === "gnomon" ? "gnomon" : "tri", depth), f = fitShape(box, n.box.w, n.box.h);
    const P = (p) => [f.ox + (p[0] - n.box.x) * f.k, f.oy + (p[1] - n.box.y) * f.k];
    return {
      kind: n.kind, k: f.k, outline: n.outline.map(P), cuts: n.cuts.map((c) => c.map(P)),
      pieces: n.pieces.map((q) => ({ kind: q.kind, pts: q.pts.map(P), level: q.level })),
      angles: SHAPES[n.kind === "gnomon" ? "gnomon" : "triangle"].angles,
    };
  }

  // ---------- spirals ----------
  // Worked out on the canonical golden rectangle, width Φ and height 1, then laid on the field by `place`: a landscape field is scaled,
  // a portrait one is turned a quarter clockwise first (so the spiral still runs clockwise), and mirror flips the canonical rectangle.
  // Squares come off the left, top, right and bottom in turn, and a quarter arc runs through each, clockwise.
  function canonSquares(turns) {
    let x = 0, y = 0, w = PHI, h = 1, side = 0;
    const sq = [];
    for (let i = 0; i < turns && w > 1e-4 && h > 1e-4; i++) {
      const s = Math.min(w, h); let a, b, c, line;
      if (side === 0) { a = [x, y + s]; b = [x + s, y]; c = [x + s, y + s]; line = [[x + s, y], [x + s, y + h]]; x += s; w -= s; }
      else if (side === 1) { a = [x, y]; b = [x + s, y + s]; c = [x, y + s]; line = [[x, y + s], [x + w, y + s]]; y += s; h -= s; }
      else if (side === 2) { a = [x + w, y]; b = [x + w - s, y + s]; c = [x + w - s, y]; line = [[x + w - s, y], [x + w - s, y + h]]; w -= s; }
      else { a = [x + s, y + h]; b = [x, y + h - s]; c = [x + s, y + h - s]; line = [[x, y + h - s], [x + w, y + h - s]]; h -= s; }
      sq.push({ a, b, c, s, line }); side = (side + 1) % 4;
    }
    return sq;
  }
  // The pole the logarithmic spiral winds to: each quarter turn clockwise about it takes a point to φ times as far. Solving
  // P₂ − O = φ·R(P₁ − O) for the first corners P₁ = (1, 0), P₂ = (Φ, φ) gives O = (Φ/(1 + φ²), φ·Φ/(1 + φ²)).
  const POLE = Object.freeze([PHI / (1 + phi * phi), phi * PHI / (1 + phi * phi)]);
  function place(rect, mirror) {
    const land = rect.w >= rect.h, k = land ? rect.h : rect.w;
    return (p) => {
      const u = mirror ? PHI - p[0] : p[0], v = p[1];
      return land ? [rect.x + u * k, rect.y + v * k] : [rect.x + (1 - v) * k, rect.y + u * k];
    };
  }
  // opts: { mirror, arcs (quarter arcs and their squares), log (the true logarithmic spiral), turns (quarter arcs, up to 12), minPx }
  // Returns { arcs: [{ from, to, center, r, sweep }], squares: [[p, q]], joins: [[x, y]], log: [[x, y]], pole: [x, y] } in px; sweep is the SVG sweep flag.
  function spiral(rect, opts) {
    const o = opts || {}, f = place(rect, !!o.mirror), land = rect.w >= rect.h, k = land ? rect.h : rect.w, sweep = o.mirror ? 0 : 1;
    const out = { arcs: [], squares: [], joins: [], log: [], pole: f(POLE) };
    const sq = canonSquares(Math.min(12, o.turns === undefined ? 10 : o.turns));
    sq.forEach((q, i) => {
      out.arcs.push({ from: f(q.a), to: f(q.b), center: f(q.c), r: q.s * k, sweep });
      out.squares.push(q.line.map(f));
      if (i === 0) out.joins.push(f(q.a));
      out.joins.push(f(q.b));
    });
    if (o.log) {
      // from the first corner P₀ = (0, 1) inward: a quarter turn clockwise about the pole takes P₀ to φ·R(P₀ − O) + O, and so on
      const p0 = [0 - POLE[0], 1 - POLE[1]], minPx = o.minPx === undefined ? 0.4 : o.minPx, per = 24;
      for (let i = 0; i <= 16 * per; i++) {
        const t = i / per, a = t * Math.PI / 2, sc = Math.pow(phi, t), co = Math.cos(a), si = Math.sin(a);
        out.log.push(f([POLE[0] + sc * (p0[0] * co - p0[1] * si), POLE[1] + sc * (p0[0] * si + p0[1] * co)]));
        if (sc * Math.hypot(p0[0], p0[1]) * k < minPx) break;
      }
    }
    return out;
  }

  // ---------- pentagon and pentagram ----------
  // The regular pentagon with a vertex at the top, fitted into the box, then `depth` pentagons one inside the next: each is the
  // last one turned 180° and scaled by φ², which is the inner pentagon of the last one's pentagram. Vertices run clockwise from the top.
  function pentagon(box, depth) {
    const R = Math.min(box.w / (2 * SIN72), box.h / (1 + COS36));
    const cx = box.x + box.w / 2, cy = box.y + (box.h - R * (1 + COS36)) / 2 + R, levels = [];
    for (let i = 0; i < Math.max(1, depth | 0); i++) {
      const r = R * Math.pow(phi, 2 * i), turn = i % 2 ? Math.PI : 0, verts = [];
      for (let j = 0; j < 5; j++) { const a = turn + j * 72 * RAD; verts.push([cx + r * Math.sin(a), cy - r * Math.cos(a)]); }
      levels.push({ R: r, verts });
    }
    return { R, cx, cy, levels };
  }

  const api = Object.freeze({ SHAPES, POLE, isGolden, fitRatio, goldenIn, rings, nested, triangles, canonSquares, spiral, pentagon });
  root.PhiGolden = api;
  if (typeof module === "object" && module && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
