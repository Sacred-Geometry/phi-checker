// Phi Checker extension · the content script. Injected after js/phi-core.js, js/golden.js, js/overlay.js, js/measure.js and
// js/magnifier.js (the same files the demo page runs), only when the person clicks the toolbar button or presses its shortcut.
// It draws on the page and reads the page's layout for snapping; nothing it sees leaves the browser. The one message out is to
// this extension's own background: a picture of the visible tab for the magnifier, and the frame's state when "remember" is on.
(function () {
  "use strict";
  if (globalThis.__phiChecker) { globalThis.__phiChecker.toggle(); return; }

  const api = globalThis.browser || globalThis.chrome;
  const C = globalThis.PhiCore, M = globalThis.PhiMeasure, MG = globalThis.PhiMagnifier, O = globalThis.PhiOverlay;
  const given = globalThis.__phiCheckerPrefs || {};
  try { delete globalThis.__phiCheckerPrefs; } catch (e) { globalThis.__phiCheckerPrefs = undefined; }
  const P = Object.assign({ shape: "frame", op: 60, ext: false, more: false, theme: "auto", zoom: 3, at: "off", mode: "points", guides: true, refs: false, remember: false }, given.prefs || {});
  const last = P.remember && given.last ? given.last : null;
  if (last) for (const k of ["zoom", "at", "mode", "guides", "refs"]) if (k in last) P[k] = last[k];

  const doc = document, html = doc.documentElement;
  const vp = () => ({ W: html.clientWidth || innerWidth, H: html.clientHeight || innerHeight });
  const coarse = () => !!(globalThis.matchMedia && globalThis.matchMedia("(pointer:coarse)").matches);
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, a, parent) => { const n = doc.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; };
  const mk = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const PIN = "all:initial!important;position:fixed!important;inset:0!important;display:block!important;";

  // ---------- the measuring surface (under the frame) and the layer (over it) ----------
  // The surface takes the page's clicks only while measuring. The layer draws the measured chain, the results panel and the loupe;
  // it never takes a click but on its panel.
  const surface = doc.createElement("div");
  surface.setAttribute("data-phi-checker-surface", "");
  const pinSurface = () => { surface.style.cssText = PIN + "z-index:2147483645!important;pointer-events:" + (measuring ? "auto" : "none") + "!important;cursor:crosshair!important;outline:none!important;touch-action:none!important"; };

  const layer = doc.createElement("div");
  layer.setAttribute("data-phi-checker", "");
  layer.style.cssText = PIN + "z-index:2147483647!important;pointer-events:none!important";
  const shadow = layer.attachShadow({ mode: "closed" });
  const LIGHT = "--accent:#2c6694;--gold:#a8741a;--gold2:#835809;--surface:#fffdf8;--bg:#f7f3ea;--ink:#1f1c17;--muted:#6b6357;--line:#e2dacb";
  const DARK = "--accent:#7db7e3;--gold:#e0b35a;--gold2:#e9c477;--surface:#1a1815;--bg:#11100e;--ink:#eee7d7;--muted:#a69d8b;--line:#36312a";
  const CSS = `
:host{${LIGHT};--sans:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;--serif:"Iowan Old Style","Palatino Linotype",Palatino,"URW Palladio L",P052,"Book Antiqua",Georgia,serif}
@media (prefers-color-scheme:dark){:host(:not([data-theme=light])){${DARK}}}
:host([data-theme=dark]){${DARK}}
.mg{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none}
.pm-seg{stroke:var(--accent);stroke-width:1.25}
.pm-band{stroke:var(--accent);stroke-width:1;stroke-dasharray:3 3;opacity:.7}
.pm-pt{fill:var(--accent);stroke:var(--surface);stroke-width:1.5}
.pm-pt.free{fill:var(--surface);stroke:var(--accent)}
.pm-lab{font:600 11px var(--sans);fill:var(--accent);paint-order:stroke;stroke:var(--surface);stroke-width:3px;stroke-linejoin:round}
.pm-hov{fill:none;stroke:var(--accent);stroke-width:1.25}
.pm-hov.free{opacity:.8}
.pm-tip{font:500 11px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--surface);stroke-width:3px;stroke-linejoin:round}
.pm-snap{fill:none;stroke:var(--accent);stroke-width:.75;opacity:.45}
.pm-ga{fill:none;stroke:var(--gold2);stroke-width:1;stroke-dasharray:4 3}
.pm-gal{font:italic 600 11px var(--serif);fill:var(--gold2);paint-order:stroke;stroke:var(--surface);stroke-width:3px;stroke-linejoin:round}
.pm-arc{fill:none;stroke:var(--accent);stroke-width:1.25}
.pm-ref{stroke:var(--muted);stroke-width:.9;stroke-dasharray:1 3;stroke-linecap:round}
.pm-ref.hit{stroke:var(--accent);stroke-width:1.2}
.pm-refl{font:600 10px var(--sans);fill:var(--muted);paint-order:stroke;stroke:var(--surface);stroke-width:3px;stroke-linejoin:round}
.pm-refl.hit{fill:var(--accent)}
.lbox{position:absolute;inset:0;pointer-events:none}
.loupe{position:absolute;border-radius:50%;pointer-events:none;box-shadow:0 0 0 2px var(--gold),0 6px 24px rgba(0,0,0,.25);background:var(--surface);display:none}
.loupe .lens{background:var(--surface)}
.loupe::after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 3px color-mix(in srgb,var(--surface) 55%,transparent)}
.loupe .zx{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);font:600 11px/1 var(--sans);color:var(--gold2);background:color-mix(in srgb,var(--surface) 85%,transparent);padding:3px 6px;border-radius:6px}
.loupe .rd{color:var(--ink);background:color-mix(in srgb,var(--surface) 90%,transparent);box-shadow:0 0 0 1px var(--line)}
.panel{position:absolute;bottom:12px;left:12px;width:min(320px,calc(100% - 24px));max-height:min(46vh,420px);overflow:auto;box-sizing:border-box;pointer-events:auto;background:var(--surface);color:var(--ink);font:13px/1.4 var(--sans);border-radius:10px;box-shadow:0 0 0 1px var(--gold2),0 6px 22px rgba(60,45,20,.25);padding:10px 12px}
.panel[hidden]{display:none}
.panel.right{left:auto;right:12px}
.panel h2{font:600 14px/1.3 var(--serif);color:var(--gold2);margin:0 0 4px}
.panel p{margin:4px 0}
.panel .st{color:var(--ink)}
.panel .note{color:var(--muted);font-size:12px}
.row{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}
.chip{all:unset;box-sizing:border-box;min-height:30px;min-width:36px;padding:0 10px;display:inline-grid;place-items:center;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:600 13px var(--sans);cursor:pointer}
.chip[aria-pressed=true]{background:var(--gold);border-color:var(--gold);color:var(--bg)}
.chip:focus-visible,textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
ul{margin:6px 0 0;padding:0;list-style:none;font-variant-numeric:tabular-nums}
li{margin:2px 0}
li.hit{color:var(--accent);font-weight:600}
textarea{width:100%;box-sizing:border-box;min-height:90px;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:6px}
textarea[hidden]{display:none}
.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
@media(pointer:coarse){.chip{min-height:40px}}`;
  const style = mk("style"); style.textContent = CSS; shadow.append(style);
  const mgSvg = svgEl("svg", { class: "mg", "aria-hidden": "true" }, shadow);
  const mg = svgEl("g", { class: "pm" }, mgSvg);
  const lbox = mk("div", "lbox"); shadow.append(lbox);
  const sr = mk("div", "sr"); sr.setAttribute("role", "status"); sr.setAttribute("aria-live", "polite"); shadow.append(sr);

  // the results panel
  const panel = mk("section", "panel"); panel.hidden = true; panel.setAttribute("aria-label", "Phi Checker measuring");
  const ph = mk("h2", "", "Measure");
  const st = mk("p", "st"); st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
  const acts = mk("div", "row");
  const btn = (text, run, aria) => { const b = mk("button", "chip", text); b.type = "button"; if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", run); acts.append(b); return b; };
  const modes = mk("div", "row"); modes.setAttribute("role", "group"); modes.setAttribute("aria-label", "What to measure");
  const modeBtn = (m, text) => { const b = mk("button", "chip", text); b.type = "button"; b.addEventListener("click", () => setMode(m)); modes.append(b); return b; };
  const mPoints = modeBtn("points", "Points"), mAngle = modeBtn("angle", "Angle"), mOne = modeBtn("one", "Set the 1");
  const out = mk("ul"); const box = mk("textarea"); box.hidden = true; box.readOnly = true; box.setAttribute("aria-label", "Results as text");
  const zoomNote = mk("p", "note");
  panel.append(ph, modes, st, acts, out, box, zoomNote); shadow.append(panel);
  panel.addEventListener("pointerdown", (e) => e.stopPropagation());
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setMeasure(false); } });

  html.append(surface, layer);

  // ---------- state ----------
  let measuring = false, one = false /* the next two points set the 1 */, pts = [], shown = false, mh = null, kc = null, dragI = -1, press = null;
  const scroll = () => [globalThis.scrollX || 0, globalThis.scrollY || 0];
  const toPage = (q) => { const s = scroll(); return Object.assign({}, q, { x: q.x + s[0], y: q.y + s[1] }); };
  const toClient = (q) => { const s = scroll(); return [q.x - s[0], q.y - s[1]]; };

  // ---------- the frame ----------
  const state = Object.assign({ shape: P.shape, op: P.op, ext: P.ext, more: P.more }, last || {});
  let ov = null, lp = null, src = null, saveTimer = 0;
  const tools = {
    measure: { name: "Click to measure", on: () => measuring, setOne: () => { if (!measuring) setMeasure(true); setMode("one"); }, items: [
      { t: "switch", label: "Click to measure", get: () => measuring, set: (v) => setMeasure(v) },
      { t: "acts", when: () => measuring, opts: [["Measure", () => run()], ["Undo", () => undo(), "Undo the last point"], ["Clear", () => clearPts()], ["Copy", () => copy(), "Copy the results as text"]] },
      { t: "chips", label: "What to measure", opts: [["points", "Points"], ["angle", "Angle"], ["one", "Set the 1"]], get: () => (one ? "one" : P.mode), set: (v) => (v === "one" ? tools.measure.setOne() : setMode(v)) },
      { t: "switch", label: "Golden angle guide", get: () => P.guides, set: (v) => { P.guides = v; drawMeasure(); keep(); } },
      { t: "switch", label: "Guides at 36°, 72° and 108°", get: () => P.refs, set: (v) => { P.refs = v; drawMeasure(); keep(); } },
      { t: "note", text: "Click point after point on the page. Clicks snap to the corners and edges of what is under them and of the frame; hold Shift for a free point. In Angle mode, click a vertex and the ends of two arms. Lengths are in CSS pixels at this zoom." } ] },
    loupe: { name: "Magnifier", on: () => !!lp && lp.get().on, items: [
      { t: "switch", label: "Magnifier on", get: () => !!lp && lp.get().on, set: (v) => loupeOn(v) },
      { t: "chips", label: "Magnification", opts: MG.ZOOMS.map((z) => [z, z + "×"]), get: () => P.zoom, set: (z) => lp.setZoom(z) },
      { t: "chips", label: "Where it sits", opts: [["on", "On the cursor"], ["off", "Beside it"]], get: () => P.at, set: (v) => lp.setAt(v) },
      { t: "note", text: "+ and − step the magnification while it is on; so does Alt with the mouse wheel. The magnifier takes a picture of the visible tab when it turns on and after you scroll; the picture stays in memory and is dropped when it turns off. Nothing is saved or sent." },
      { t: "acts", opts: [["Options", () => api.runtime.sendMessage({ type: "options" }).catch(() => {}), "Open the Phi Checker options"]] } ] },
  };
  ov = O.create({
    container: html, fixed: true, size: vp, state, tools, frameTools: ["measure", "loupe"],
    // the measured lengths read against the 1, so they follow the frame
    onRender: () => { if (ov && measuring) { drawMeasure(); if (shown) results(); } if (lp) lp.refresh(); },
    onCommit: () => keep(),
    onHide: () => { setMeasure(false); loupeOn(false); say("Phi Checker hidden. Press the toolbar button or its shortcut to show it again."); },
  });
  if (P.theme !== "auto") { ov.theme(P.theme); layer.setAttribute("data-theme", P.theme); }

  // the frame as it was last left, kept by the background only while "remember" is on in the options
  function keep() {
    if (!P.remember) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { api.runtime.sendMessage({ type: "save", state: Object.assign(ov.get(), { zoom: P.zoom, at: P.at, mode: P.mode, guides: P.guides, refs: P.refs }) }).catch(() => {}); }, 500);
  }
  function say(t) { sr.textContent = ""; setTimeout(() => { sr.textContent = t; }, 30); }

  // ---------- measuring ----------
  // what a click may snap to: the frame's corners, edges, marks and circles, and the boxes of the page's elements around the point
  const skip = { contains: (n) => n === surface || n === layer || n === ov.host };
  function snapAt(c, off) {
    const t = ov.visible() ? ov.snapTargets() : { points: [], segs: [], circles: [] };
    const all = { points: t.points.slice(), segs: t.segs.slice(), circles: t.circles.slice() };
    if (!off) for (const [dx, dy] of [[0, 0], [-10, 0], [10, 0], [0, -10], [0, 10]]) {
      const pt = M.pageTargets(c[0] + dx, c[1] + dy, skip); all.points.push(...pt.points); all.segs.push(...pt.segs);
    }
    return toPage(M.snap(c, all, coarse() ? { off, corner: 22, edge: 14 } : { off }));
  }
  const where = (q) => (q.kind === "free" ? "free" : q.label ? "on the " + q.label : q.kind === "corner" ? "on a corner" : "on an edge");
  const ONE_STEP = ["Click one end of the length to call 1.", "Now click its other end: the distance between them becomes 1."];
  const angleOn = () => P.mode === "angle" && !one;
  const ANGLE_STEP = ["Click the vertex V of the angle.", "Vertex placed. Click the end of arm 1 (A).", "Click the end of arm 2 (B).", "Angle set. Measure, drag a point to adjust it, or click to start another."];
  function status(t) { st.textContent = t; }
  function counted() {
    if (one) { status(ONE_STEP[Math.min(pts.length, 1)]); return; }
    if (angleOn()) { status(ANGLE_STEP[Math.min(pts.length, 3)]); return; }
    status(pts.length ? pts.length + " point" + (pts.length === 1 ? "" : "s") + (pts.length < 2 ? ". Place one more, then Measure." : ". Measure, or add more points.") : "Click points on the page, one after another.");
  }
  function drawMeasure() {
    const s = scroll(), v = vp();
    mgSvg.setAttribute("viewBox", `0 0 ${v.W} ${v.H}`); mg.setAttribute("transform", `translate(${-s[0]} ${-s[1]})`);
    if (!measuring) { mg.replaceChildren(); return; }
    const rects = (ov ? ov.uiRects() : []).concat(panel.hidden ? [] : [panel.getBoundingClientRect()]);
    const blocks = rects.map((q) => ({ x0: q.left + s[0], y0: q.top + s[1], x1: q.right + s[0], y1: q.bottom + s[1] }));
    if (angleOn()) M.drawArms(mg, { v: pts[0], a: pts[1], b: pts[2], hover: dragI >= 0 ? null : mh, next: pts.length >= 3 ? "V · new angle" : "", guides: P.guides, refs: P.refs, marks: [], unit: unit(), values: shown, left: s[0], top: s[1], w: v.W + s[0], h: v.H + s[1], blocks });
    else M.draw(mg, { points: pts, hover: mh, guides: P.guides, refs: P.refs, marks: [], unit: unit(), values: shown, left: s[0], top: s[1], w: v.W + s[0], h: v.H + s[1], blocks });
  }
  function setMeasure(on) {
    on = !!on; if (on === measuring) return;
    ending = false;
    if (!on && one) { one = false; pts = []; }
    measuring = on; ov.passBody(on); panel.hidden = !on; pinSurface();
    if (on) {
      surface.tabIndex = 0; surface.setAttribute("role", "application"); surface.setAttribute("aria-roledescription", "measuring area");
      surface.setAttribute("aria-label", "Measuring area. Arrow keys move the cursor, Shift with arrows moves further, Enter sets a point that snaps to a corner or edge, Shift and Enter sets a free point, Backspace undoes the last point, Escape stops measuring.");
      zoomNote.textContent = "Lengths in CSS px; " + (globalThis.devicePixelRatio || 1).toFixed(2) + " device px per CSS px here (browser zoom × screen density). Ratios don't change with either.";
    } else {
      surface.removeAttribute("tabindex"); for (const a of ["role", "aria-roledescription", "aria-label"]) surface.removeAttribute(a);
      mh = null; dragI = -1; if (doc.activeElement === surface) ov.focus();
    }
    counted(); syncModes(); drawMeasure(); ov.refreshTools();
    if (on) movePanelClear();
  }
  function syncModes() { mPoints.setAttribute("aria-pressed", String(!one && P.mode === "points")); mAngle.setAttribute("aria-pressed", String(angleOn())); mOne.setAttribute("aria-pressed", String(one)); ph.textContent = one ? "Set the 1" : angleOn() ? "Measure · Angle" : "Measure · Points"; }
  function setMode(m) {
    if (m !== "points" && m !== "angle" && m !== "one") return;
    if ((one ? "one" : P.mode) !== m) { one = m === "one"; if (!one) P.mode = m; pts = []; shown = false; dragI = -1; out.replaceChildren(); box.hidden = true; keep(); }
    syncModes(); counted(); drawMeasure(); ov.refreshTools();
  }
  // the strip's toolbar may land on this panel: move the panel to the other side when that is clear of it
  function movePanelClear() {
    const hit = () => { const p = panel.getBoundingClientRect(); return ov.uiRects().some((q) => q.left < p.right && q.right > p.left && q.top < p.bottom && q.bottom > p.top); };
    if (!hit()) return;
    panel.classList.toggle("right"); if (hit()) panel.classList.toggle("right");
  }
  // the 1 is set: stop measuring, so the next click measures nothing. After a pointer press that waits for the press's own click, which the
  // surface still takes, so it can't land on what lies underneath; a press that gives no click (a long touch) ends shortly after it is let go.
  let down = false, ending = false;
  function endOne() { if (down) { ending = true; mh = null; drawMeasure(); } else setMeasure(false); }
  const endNow = () => { if (ending) setMeasure(false); };
  const letGo = () => { down = false; if (ending) setTimeout(endNow, 400); };
  function addPoint(q) {
    if (ending) return;
    if (one) {
      // two points set the 1: the strip is laid on them, and measuring ends by itself
      pts.push({ x: q.x, y: q.y, kind: q.kind, label: q.label });
      if (pts.length < 2) { counted(); drawMeasure(); return; }
      const r = ov.setOne(toClient(pts[0]), toClient(pts[1]));
      if (!r.ok) { pts.pop(); status("The two points are too close together: place them at least " + r.min + " px apart."); drawMeasure(); return; }
      endOne();
      return;
    }
    if (angleOn()) {
      if (pts.length >= 3) pts = [];
      pts.push({ x: q.x, y: q.y, kind: q.kind, label: q.label });
      status("Point " + ["vertex V", "arm 1 end A", "arm 2 end B"][pts.length - 1] + ", " + where(q) + ". " + ANGLE_STEP[Math.min(pts.length, 3)]);
    } else {
      pts.push({ x: q.x, y: q.y, kind: q.kind, label: q.label });
      const i = pts.length - 1, a = pts[i - 1];
      status("Point " + M.name(i) + ", " + where(q) + (a ? "; " + M.name(i - 1) + M.name(i) + " = " + Math.hypot(q.x - a.x, q.y - a.y).toFixed(1) + " px." : ".") + (pts.length >= 2 ? " Measure when ready." : ""));
    }
    drawMeasure(); if (shown) results();
  }
  function undo() { if (!pts.length) return; pts.pop(); counted(); drawMeasure(); if (shown) results(); }
  function clearPts() { pts = []; shown = false; out.replaceChildren(); box.hidden = true; counted(); drawMeasure(); }
  const unit = () => (ov.visible() ? ov.unitPx() : 0);
  const arms = () => (pts.length >= 3 ? M.armsResult(pts[0], pts[1], pts[2], { unit: unit() }) : null);
  function results() {
    out.replaceChildren();
    const add = (t, hit) => { const li = mk("li", hit ? "hit" : "", t); out.append(li); };
    if (angleOn()) {
      const res = arms(); if (!res) { add("Place the vertex and the ends of both arms first."); return null; }
      M.armsLines(res).forEach((t) => add(t, res.theta !== null && ((/^Against the golden/.test(t) && Math.abs(res.vs.golden.gap) < 1) || (/^Against its partner/.test(t) && Math.abs(res.vs.partner.gap) < 1) || (/^Arm V. ÷/.test(t) && res.ratio && Math.abs(res.ratio.nearest.gapPercent) < 1))));
      return res;
    }
    if (pts.length < 2) { add("Place at least two points first."); return null; }
    const res = M.results(pts, { unit: unit() }), L = M.lines(res);
    res.segs.forEach((sg, i) => add(L.segs[i], sg.nearest && Math.abs(sg.nearest.gapPercent) < 1));
    res.ratios.forEach((r, i) => add(L.ratios[i], r.nearest && Math.abs(r.nearest.gapPercent) < 1));
    res.angles.forEach((a, i) => add(L.angles[i], a.deg !== null && (Math.abs(a.gap) < 1 || Math.abs(a.ref.gap) < 1)));
    return res;
  }
  function run() {
    shown = true; const res = results(); drawMeasure(); out.scrollIntoView({ block: "nearest" });
    if (angleOn()) { status(res ? (res.theta === null ? "An arm has no length, so there is no angle." : "The angle is " + res.theta.toFixed(2) + "°, " + Math.abs(res.vs.golden.gap).toFixed(2) + "° " + (res.vs.golden.gap >= 0 ? "above" : "below") + " the golden angle. Marked lines are within 1° of the golden angle or its partner, or 1% of a power of Φ.") : "Place the vertex and the ends of both arms first."); return; }
    status(res ? res.segs.length + " length" + (res.segs.length === 1 ? "" : "s") + ", " + res.ratios.length + " ratio" + (res.ratios.length === 1 ? "" : "s") + " and " + res.angles.length + " angle" + (res.angles.length === 1 ? "" : "s") + " below. Marked lines are within 1% of a power of Φ, or within 1° of the golden angle, 36°, 72° or 108°." : "Place at least two points first.");
  }
  async function copy() {
    const a = angleOn() ? arms() : null;
    if (angleOn() ? !a : pts.length < 2) { status(angleOn() ? "Place the vertex and the ends of both arms first." : "Place at least two points first."); return; }
    const t = a ? M.armsText(a) : M.text(M.results(pts, { unit: unit() }));
    try { await navigator.clipboard.writeText(t); status("Copied the results as text."); return; } catch (e) { /* no clipboard here: show the text to copy by hand */ }
    box.hidden = false; box.value = t; box.focus(); box.select();
    status("The results are selected in the text box: copy them with Ctrl+C or Command+C.");
  }
  btn("Measure", run); btn("Undo", undo, "Undo the last point"); btn("Clear", clearPts); btn("Copy", copy, "Copy the results as text");
  btn("⇄", () => panel.classList.toggle("right"), "Move this panel to the other side");
  btn("Done", () => setMeasure(false), "Stop measuring");

  // pointer on the measuring surface: a press sets a point (Angle: a press on a placed point picks it up)
  const cxy = (e) => [e.clientX, e.clientY];
  surface.addEventListener("pointerdown", (e) => {
    if (!measuring || e.button !== 0) return;
    e.preventDefault(); e.stopPropagation(); press = e.pointerId;
    if (angleOn()) {
      const reach = coarse() ? 22 : 11; let best = -1, bd = reach;
      pts.forEach((q, i) => { const c = toClient(q), d = Math.hypot(c[0] - e.clientX, c[1] - e.clientY); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { dragI = best; mh = null; try { surface.setPointerCapture(e.pointerId); } catch (_) { /* capture is a nicety */ } status("Moving point " + ["V", "A", "B"][best] + ". Release to set it."); drawMeasure(); return; }
    }
    const q = snapAt(cxy(e), e.shiftKey); down = true; addPoint(q); kc = toClient(q);
    surface.focus({ preventScroll: true });
  });
  surface.addEventListener("click", (e) => { if (measuring) { e.preventDefault(); e.stopPropagation(); endNow(); } });
  const endDrag = () => { press = null; if (dragI < 0) return; dragI = -1; counted(); drawMeasure(); if (shown) results(); };
  surface.addEventListener("pointerup", letGo); surface.addEventListener("pointercancel", letGo);
  surface.addEventListener("pointerup", endDrag); surface.addEventListener("pointercancel", endDrag); surface.addEventListener("lostpointercapture", endDrag);
  surface.addEventListener("pointermove", (e) => {
    if (!measuring || ending) return;
    if (dragI >= 0) { const q = snapAt(cxy(e), e.shiftKey); pts[dragI] = { x: q.x, y: q.y, kind: q.kind, label: q.label }; drawMeasure(); if (shown) results(); return; }
    mh = snapAt(cxy(e), e.shiftKey); drawMeasure();
  });
  surface.addEventListener("pointerleave", () => { if (measuring && doc.activeElement !== surface) { mh = null; drawMeasure(); } });
  // the keyboard cursor, in client px
  const KEYSTEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  surface.addEventListener("focus", () => { if (!measuring) return; const v = vp(); if (!kc) kc = pts.length ? toClient(pts[pts.length - 1]) : [v.W / 2, v.H / 2]; mh = snapAt(kc, false); drawMeasure(); loupeAt(kc); });
  surface.addEventListener("blur", () => { if (measuring) { mh = null; drawMeasure(); } });
  surface.addEventListener("keydown", (e) => {
    if (!measuring || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key, s = KEYSTEP[k], v = vp();
    if (!kc) kc = [v.W / 2, v.H / 2];
    if (s) { const d = e.shiftKey ? 10 : 1; kc = [Math.max(0, Math.min(v.W, kc[0] + s[0] * d)), Math.max(0, Math.min(v.H, kc[1] + s[1] * d))]; mh = snapAt(kc, false); }
    else if (k === "Enter" || k === " ") { const q = e.shiftKey ? toPage({ x: kc[0], y: kc[1], kind: "free", label: "" }) : snapAt(kc, false); addPoint(q); kc = toClient(q); mh = snapAt(kc, false); }
    else if (k === "Backspace" || k === "Delete") undo();
    else if (k === "Escape") setMeasure(false);
    else return;
    e.preventDefault(); e.stopPropagation(); drawMeasure(); if (mh) loupeAt(toClient(mh));
  });
  // Shift pressed or let go: the preview follows at once
  let hover = null;
  const reSnap = (e) => { if (measuring && e.key === "Shift" && hover && doc.activeElement !== surface) { mh = snapAt(hover, e.type === "keydown"); drawMeasure(); } };
  doc.addEventListener("keydown", reSnap, true); doc.addEventListener("keyup", reSnap, true);

  // ---------- the magnifier: a picture of the visible tab (I33), with the frame and the measured chain laid over it, live ----------
  src = MG.captureSource({ overlay: () => {
    const g = svgEl("g", {});
    if (ov.visible()) g.append(ov.snapshot());
    if (measuring && mg.childNodes.length) { const c = mg.cloneNode(true); g.append(c); }
    return g;
  } });
  lp = MG.create({
    container: lbox, source: src, zoom: P.zoom, at: P.at, live: sr,
    onChange: (s) => { const was = P.zoom + P.at; P.zoom = s.zoom; P.at = s.at; if (ov) ov.refreshTools(); if (was !== P.zoom + P.at) keep(); },
  });
  const frames = (n) => new Promise((res) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : res()); f(); });
  function blobOf(url) {
    const i = url.indexOf(","), bin = atob(url.slice(i + 1)), u8 = new Uint8Array(bin.length);
    for (let j = 0; j < bin.length; j++) u8[j] = bin.charCodeAt(j);
    return new Blob([u8], { type: "image/png" });
  }
  let capBusy = false, capAgain = false, capTimer = 0;
  // Take the picture with Phi Checker's own drawing hidden for two frames, so the lens shows the page itself under a live copy.
  async function capture() {
    if (!lp.get().on) return;
    if (capBusy) { capAgain = true; return; }
    if (doc.visibilityState !== "visible") return;
    capBusy = true;
    const hosts = [ov.host, layer, surface];
    for (const h of hosts) h.style.setProperty("visibility", "hidden", "important");
    let res = null;
    try { await frames(2); res = await api.runtime.sendMessage({ type: "capture" }); } catch (e) { res = { error: String(e && e.message || e) }; }
    for (const h of hosts) h.style.removeProperty("visibility");
    try {
      if (res && res.url && lp.get().on) {
        const bmp = await createImageBitmap(blobOf(res.url));
        src.setImage(bmp, bmp.width / (globalThis.innerWidth || bmp.width)); lp.refresh();
      } else if (res && res.error) say("The magnifier can't take a picture of this tab: " + res.error + " It shows the frame alone.");
    } finally {
      capBusy = false;
      if (capAgain) { capAgain = false; later(); }
    }
  }
  function later() { clearTimeout(capTimer); capTimer = setTimeout(capture, 350); }
  function loupeOn(v) {
    if (!lp) return;
    lp.setOn(v);
    if (v) capture(); else { clearTimeout(capTimer); src.release(); }
    ov.refreshTools();
  }
  function loupeAt(c) { if (lp) lp.move(c[0], c[1]); }
  doc.addEventListener("pointermove", (e) => { hover = [e.clientX, e.clientY]; if (lp) lp.move(e.clientX, e.clientY); }, { capture: true, passive: true });
  doc.addEventListener("pointerout", (e) => { if (!e.relatedTarget && lp) { hover = null; lp.hide(); } }, true);

  // ---------- the page moves ----------
  // a scroll moves the page under the fixed frame: the measured points stay on what they measured, and the magnifier's picture is
  // dropped (the lens shows the frame alone) until a new one is taken a moment after the scroll stops. Scroll events don't bubble, so the
  // capture phase is what hears a scrolling panel inside the page.
  addEventListener("scroll", () => { drawMeasure(); if (lp.get().on) { src.release(); lp.refresh(); later(); } }, { capture: true, passive: true });
  addEventListener("resize", () => { ov.render(); drawMeasure(); if (lp.get().on) { src.release(); later(); } });
  doc.addEventListener("keydown", (e) => { if (e.key === "Escape" && measuring && e.target !== surface) setMeasure(false); });

  function toggle() {
    if (ov.visible()) { ov.hide(); return; }
    ov.show(true); say("Phi Checker shown. The frame has focus: the arrow keys move it, M makes it a strip, Escape hides it.");
  }
  globalThis.__phiChecker = Object.freeze({ toggle });
  pinSurface(); counted(); syncModes(); drawMeasure();
  ov.focus();
  say("Phi Checker shown. The frame has focus: the arrow keys move it, M makes it a strip, Escape hides it.");
})();
