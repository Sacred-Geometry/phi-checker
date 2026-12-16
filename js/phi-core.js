// Phi Checker core: exact powers of the golden ratio. Pure: no DOM, no network, no state.
// Shared by the demo page, the overlay, the extension, the desktop app and tools/validate.mjs.
//
//   Φⁿ = (Lₙ + Fₙ√5) / 2, with Lₙ and Fₙ the Lucas and Fibonacci numbers (BigInt, exact for any integer n).
//   F₋ₖ = (−1)^(k+1) Fₖ and L₋ₖ = (−1)^k Lₖ, so the same form holds for negative powers.
//
// The exact text is the reference; decimals are recomputed from it in floating point (checked to 1e-12 by the
// validator). Loaded as a classic script it sets globalThis.PhiCore; under Node it is also module.exports.
(function (root) {
  "use strict";

  const SQRT5 = Math.sqrt(5);
  const PHI = (1 + SQRT5) / 2;    // Φ = 1.618…
  const phi = PHI - 1;            // φ = 1/Φ = Φ − 1 = 0.618…
  const LN_PHI = Math.log(PHI);
  const MINUS = "−";         // typographic minus for display text

  // Fibonacci pair (F(k), F(k+1)) by fast doubling, k ≥ 0, in BigInt.
  function fibPair(k) {
    if (k === 0n) return [0n, 1n];
    const [a, b] = fibPair(k >> 1n);
    const c = a * (2n * b - a), d = a * a + b * b;
    return k & 1n ? [d, c + d] : [c, d];
  }

  const exactCache = new Map();
  // Exact Lucas and Fibonacci numbers for any integer n, as BigInt: { L, F }.
  function lucasFib(n) {
    if (!Number.isSafeInteger(n)) throw new RangeError("PhiCore: n must be a safe integer, got " + n);
    let hit = exactCache.get(n);
    if (hit) return hit;
    const k = Math.abs(n), [f, f1] = fibPair(BigInt(k));
    let F = f, L = 2n * f1 - f;                     // Lₖ = 2Fₖ₊₁ − Fₖ
    if (n < 0) { if (k % 2 === 0) F = -F; else L = -L; }
    hit = Object.freeze({ L, F });
    if (exactCache.size < 4096) exactCache.set(n, hit);
    return hit;
  }

  // Φⁿ as a number. Negative powers are taken as 1/Φ^|n|: the form (L + F√5)/2 cancels badly there.
  function value(n) {
    if (n < 0) return 1 / value(-n);
    const { L, F } = lucasFib(n);
    return (Number(L) + Number(F) * SQRT5) / 2;
  }

  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const sup = (k) => String(k).split("").map((c) => SUP[+c]).join("");
  // Label of Φⁿ on the scale: … φ², φ, 1, Φ, Φ², …
  function label(n) {
    if (n === 0) return "1";
    if (n === 1) return "Φ";
    if (n === -1) return "φ";
    return n > 0 ? "Φ" + sup(n) : "φ" + sup(-n);
  }
  // Spoken form for screen readers.
  function spoken(n) {
    if (n === 0) return "one";
    const base = n > 0 ? "capital phi" : "small phi", k = Math.abs(n);
    return k === 1 ? base : base + " to the power " + k;
  }

  const num = (b) => (b < 0n ? MINUS + (-b) : String(b));
  // Exact text "(Lₙ + Fₙ√5) / 2"; "1" for n = 0.
  function exactText(n) {
    if (n === 0) return "1";
    const { L, F } = lucasFib(n), a = F < 0n ? -F : F;
    return "(" + num(L) + (F < 0n ? " " + MINUS + " " : " + ") + (a === 1n ? "" : String(a)) + "√5) / 2";
  }

  // Everything about one power.
  function power(n) {
    const { L, F } = lucasFib(n);
    return { n, L, F, label: label(n), spoken: spoken(n), text: exactText(n), value: value(n) };
  }

  // Nearest power of Φ to a ratio r > 0, on the multiplicative scale (nearest in log), and the gap r/Φⁿ − 1.
  // Returns null for a ratio that is not a finite positive number.
  function nearest(r) {
    if (!(r > 0) || !Number.isFinite(r)) return null;
    const n = Math.round(Math.log(r) / LN_PHI), v = value(n), gap = r / v - 1;
    return { n, label: label(n), text: exactText(n), value: v, gap, gapPercent: gap * 100 };
  }

  // The marks of a scale: unit u (the length called 1, in px), powers lo…hi, along an edge of length len.
  // A mark is kept when its distance d = u·Φⁿ lies within the edge (slack 0.5 px) and at least minPx from its start.
  function marks(u, len, lo, hi, minPx) {
    const out = [], min = minPx === undefined ? 6 : minPx;
    for (let n = lo; n <= hi; n++) {
      const d = u * value(n);
      if (d > len + 0.5 || d < min) continue;
      out.push({ n, d, label: label(n) });
    }
    return out;
  }

  // The golden angle: the smaller of the two arcs that cut a full turn in the golden ratio, 360°/Φ² = 360°·φ² = 180(3 − √5)°
  // (φ² = (L₋₂ + F₋₂√5)/2 = (3 − √5)/2). Its partner, the larger arc, is 360°/Φ = 180(√5 − 1)°. Decimals recomputed from the exact form.
  const GOLDEN = Object.freeze({
    deg: 360 * value(-2), rad: 2 * Math.PI * value(-2), text: "180(3 " + MINUS + " √5)°",
    partner: Object.freeze({ deg: 360 * value(-1), rad: 2 * Math.PI * value(-1), text: "180(√5 " + MINUS + " 1)°" }),
  });
  const goldenAngle = () => GOLDEN;
  // An angle against the golden angle and its partner. theta is the angle between two arms, 0° to 180°. Read one way around it is theta, to
  // be compared with the golden angle; read the other way around the same two arms make 360° − theta, to be compared with the partner.
  // The gap is in degrees (read − reference) and in percent of the reference. Returns null for anything outside 0° to 180°.
  function againstGolden(theta) {
    if (!(theta >= 0 && theta <= 180)) return null;
    const row = (turn, ref) => ({ turn, ref: ref.deg, gap: turn - ref.deg, gapPercent: (turn / ref.deg - 1) * 100, text: ref.text });
    return { theta, golden: row(theta, GOLDEN), partner: row(360 - theta, GOLDEN.partner) };
  }
  // The clockwise turn from one arm to the other (0° to 360°) and the angle between the arms (0° to 180°), from the arms' directions.
  // Directions are vectors [x, y] on a screen, where y grows downward, so a positive turn is clockwise. null if an arm has no length.
  function turnBetween(u, v) {
    if (!(Math.hypot(u[0], u[1]) > 0 && Math.hypot(v[0], v[1]) > 0)) return null;
    let cw = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * 180 / Math.PI;
    if (cw < 0) cw += 360;
    return { cw, ccw: cw === 0 ? 0 : 360 - cw, theta: Math.min(cw, 360 - cw) };
  }

  // The angles of the golden triangle (36°–72°–72°), the gnomon (108°–36°–36°) and the regular pentagon, all multiples of 36° = 180°/5:
  // cos 36° = Φ/2, cos 72° = φ/2 = 1/(2Φ), cos 108° = −φ/2. The exact cosine text is kept, and the degrees are recomputed from the multiple.
  const REF_ANGLES = Object.freeze([1, 2, 3].map((k) => Object.freeze({
    k, deg: 36 * k, rad: Math.PI * k / 5, label: 36 * k + "°", text: k + " × 180°/5",
    cos: k === 1 ? "Φ/2" : k === 2 ? "φ/2" : MINUS + "φ/2", cosValue: k === 1 ? PHI / 2 : k === 2 ? phi / 2 : -phi / 2,
  })));
  const referenceAngles = () => REF_ANGLES;
  // Which of 36°, 72° and 108° an angle (in degrees, 0 to 180) is nearest to, and the gap in degrees and percent. null for anything else.
  function nearestAngle(deg) {
    if (!(deg >= 0 && deg <= 180)) return null;
    let best = REF_ANGLES[0];
    for (const r of REF_ANGLES) if (Math.abs(deg - r.deg) < Math.abs(deg - best.deg)) best = r;
    return { deg: best.deg, label: best.label, text: best.text, cos: best.cos, gap: deg - best.deg, gapPercent: (deg / best.deg - 1) * 100 };
  }

  const api = Object.freeze({ PHI, phi, SQRT5, lucasFib, value, label, spoken, exactText, power, nearest, marks, goldenAngle, againstGolden, turnBetween, referenceAngles, nearestAngle });
  root.PhiCore = api;
  if (typeof module === "object" && module && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
