// Phi Checker desktop overlay · the page the transparent window shows. It runs after js/phi-core.js, js/golden.js,
// js/overlay.js, js/measure.js and js/magnifier.js (the same files as the demo page and the extension).
//
// Click-through: the window lets every click through to the apps under it, except where this page draws something of its own.
// The shell (src-tauri/src/main.rs) sends the cursor's place ("phi-cursor") as it moves; `ours()` says whether that spot is the
// frame, its toolbar, a menu or the panel, and the shell is told to take or pass the clicks. While measuring, the whole window
// takes them, so every click sets a point; Done or Escape gives them back.
//
// The screen is read only for the magnifier, when it turns on, when you ask for a new picture (R) and when the overlay comes back:
// the drawing hides for two frames, the shell reads the monitor, and the picture stays in memory until the magnifier turns off.
// Nothing is saved but the frame's own settings (in this app's own storage) and nothing is sent anywhere.
(function () {
  "use strict";
  const C = globalThis.PhiCore, M = globalThis.PhiMeasure, MG = globalThis.PhiMagnifier, O = globalThis.PhiOverlay;
  const T = globalThis.__TAURI__;
  // Outside the app (a plain browser, for checking the page), the shell's calls do nothing.
  const invoke = T && T.core ? T.core.invoke : async () => null;
  const listen = T && T.event ? T.event.listen : async () => () => {};
  const KEY = "phiChecker.desktop";

  const doc = document, $ = (id) => doc.getElementById(id);
  const vp = () => ({ W: doc.documentElement.clientWidth || innerWidth, H: doc.documentElement.clientHeight || innerHeight });

  // ---------- settings: the frame as it was left, and the measuring and magnifier choices ----------
  let saved = {}, firstRun = false;
  try { const raw = localStorage.getItem(KEY); firstRun = raw === null; saved = JSON.parse(raw || "{}") || {}; } catch (e) { saved = {}; }
  const P = { zoom: MG.ZOOMS.indexOf(saved.zoom) >= 0 ? saved.zoom : 3, at: saved.at === "on" ? "on" : "off", mode: saved.mode === "angle" ? "angle" : "points", guides: saved.guides !== false, refs: !!saved.refs };
  let saveTimer = 0;
  function keep() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(ov.get(), { zoom: P.zoom, at: P.at, mode: P.mode, guides: P.guides, refs: P.refs }))); } catch (e) { /* storage full or off: the frame simply starts fresh */ } }, 400);
  }

  const surface = $("surface"), mgSvg = $("chain"), mg = $("chain-g"), lbox = $("lbox"), panel = $("panel"), st = $("status"), out = $("out"), box = $("box"), sr = $("sr"), note = $("note");
  function say(t) { sr.textContent = ""; setTimeout(() => { sr.textContent = t; }, 30); }
  let noteTimer = 0;
  function tell(t, ms) {
    clearTimeout(noteTimer); note.textContent = t; note.hidden = false; note.classList.remove("fade");
    noteTimer = setTimeout(() => { note.classList.add("fade"); noteTimer = setTimeout(() => { note.hidden = true; }, 700); }, ms || 6000);
  }

  // ---------- state ----------
  let measuring = false, one = false /* the next two points set the 1 */, pts = [], shown = false, mh = null, kc = null, dragI = -1, hover = null, cursorIn = true, pressed = false;
  let ov = null, lp = null, src = null, shortcut = "Alt+Shift+G";

  const tools = {
    measure: { name: "Click to measure", on: () => measuring, setOne: () => { if (!measuring) setMeasure(true); setMode("one"); }, items: [
      { t: "switch", label: "Click to measure", get: () => measuring, set: (v) => setMeasure(v) },
      { t: "acts", when: () => measuring, opts: [["Measure", () => run()], ["Undo", () => undo(), "Undo the last point"], ["Clear", () => clearPts()], ["Copy", () => copy(), "Copy the results as text"]] },
      { t: "chips", label: "What to measure", opts: [["points", "Points"], ["angle", "Angle"], ["one", "Set the 1"]], get: () => (one ? "one" : P.mode), set: (v) => (v === "one" ? tools.measure.setOne() : setMode(v)) },
      { t: "switch", label: "Golden angle guide", get: () => P.guides, set: (v) => { P.guides = v; drawMeasure(); keep(); } },
      { t: "switch", label: "Guides at 36°, 72° and 108°", get: () => P.refs, set: (v) => { P.refs = v; drawMeasure(); keep(); } },
      { t: "note", text: "While measuring, every click on this screen sets a point (the apps underneath don't get it until you press Done or Escape). Clicks snap to the frame's corners, edges and marks; elsewhere a point is free, because the overlay can't read other apps' layout. Hold Shift for a free point. Lengths are in screen points (CSS px)." } ] },
    loupe: { name: "Magnifier", on: () => !!lp && lp.get().on, items: [
      { t: "switch", label: "Magnifier on", get: () => !!lp && lp.get().on, set: (v) => loupeOn(v) },
      { t: "chips", label: "Magnification", opts: MG.ZOOMS.map((z) => [z, z + "×"]), get: () => P.zoom, set: (z) => lp.setZoom(z) },
      { t: "chips", label: "Where it sits", opts: [["on", "On the cursor"], ["off", "Beside it"]], get: () => P.at, set: (v) => lp.setAt(v) },
      { t: "acts", when: () => !!lp && lp.get().on, opts: [["New picture", () => capture(), "Take a new picture of the screen for the magnifier"]] },
      { t: "note", text: "The magnifier works on a picture of this screen, taken when it turns on, when you press R or New picture, and when the overlay comes back. The picture stays in memory and is dropped when it turns off; nothing is saved or sent. On a Mac, the first picture asks for Screen Recording permission. + and − step the magnification; so does Alt with the mouse wheel." } ] },
  };
  // first run: a modest golden frame in the middle of the screen (a monitor is much larger than a page)
  if (!("w" in saved)) { const v = vp(), w = 0.36, h = (w * v.W) / C.PHI / v.H; Object.assign(saved, { w, x: (1 - w) / 2, y: Math.max(0.05, (1 - h) / 2) }); }
  ov = O.create({
    container: doc.body, fixed: true, size: vp, state: saved, tools, frameTools: ["measure", "loupe"],
    // the measured lengths read against the 1, so they follow the frame
    onRender: () => { if (ov && measuring) { drawMeasure(); if (shown) results(); } if (lp) lp.refresh(); },
    onCommit: () => keep(),
    onHide: () => { setMeasure(false); loupeOn(false); invoke("hide").catch(() => {}); },
  });

  // ---------- click-through ----------
  // Is the cursor (window CSS px) over something of this page's own? Then the window takes the click; else it lets it through.
  function ours(x, y) {
    if (!cursorIn || !ov.visible()) return false;
    if (measuring || pressed || dragI >= 0) return true;
    const n = doc.elementFromPoint(x, y);
    if (!n || n === doc.documentElement || n === doc.body || n === surface || n === lbox || n === note || n === mgSvg) return false;
    if (n === ov.host) return ov.partAt(x, y) !== null || inFrame(x, y);
    return true;
  }
  // the frame's own rectangle, so its edge marks (which name themselves on hover) take the cursor too
  function inFrame(x, y) { return ov.contains(x, y, 4); }
  let through = true;
  function decide() {
    const want = !(hover && ours(hover[0], hover[1]));
    if (want === through) return;
    through = want; invoke("pass", { through }).catch(() => {});
  }
  // a press inside keeps the window's clicks until it is let go, so a quick drag can't slip off the frame onto another app
  doc.addEventListener("pointerdown", () => { pressed = true; }, true);
  const unpress = () => { if (!pressed) return; pressed = false; decide(); };
  doc.addEventListener("pointerup", unpress, true); doc.addEventListener("pointercancel", unpress, true);
  doc.addEventListener("pointermove", (e) => { hover = [e.clientX, e.clientY]; cursorIn = true; if (lp) lp.move(e.clientX, e.clientY); }, { capture: true, passive: true });
  listen("phi-cursor", (e) => {
    const p = e.payload || {};
    cursorIn = !!p.inside; hover = cursorIn ? [p.x, p.y] : null;
    if (lp && lp.get().on) { if (cursorIn) lp.move(p.x, p.y); else lp.hide(); }
    decide();
  });

  // ---------- measuring ----------
  // what a click may snap to: the frame's corners, edges, golden cut, marks and circles (other apps' layout can't be read)
  function snapAt(c, off) {
    const t = ov.visible() ? ov.snapTargets() : { points: [], segs: [], circles: [] };
    return M.snap(c, t, { off });
  }
  const where = (q) => (q.kind === "free" ? "free" : q.label ? "on the " + q.label : q.kind === "corner" ? "on a corner" : "on an edge");
  const ONE_STEP = ["Click one end of the length to call 1.", "Now click its other end: the distance between them becomes 1."];
  const angleOn = () => P.mode === "angle" && !one;
  const ANGLE_STEP = ["Click the vertex V of the angle.", "Vertex placed. Click the end of arm 1 (A).", "Click the end of arm 2 (B).", "Angle set. Measure, drag a point to adjust it, or click to start another."];
  const status = (t) => { st.textContent = t; };
  function counted() {
    if (one) { status(ONE_STEP[Math.min(pts.length, 1)]); return; }
    if (angleOn()) { status(ANGLE_STEP[Math.min(pts.length, 3)]); return; }
    status(pts.length ? pts.length + " point" + (pts.length === 1 ? "" : "s") + (pts.length < 2 ? ". Place one more, then Measure." : ". Measure, or add more points.") : "Click points on the screen, one after another.");
  }
  function drawMeasure() {
    const v = vp();
    mgSvg.setAttribute("viewBox", `0 0 ${v.W} ${v.H}`);
    if (!measuring) { mg.replaceChildren(); return; }
    const rects = (ov ? ov.uiRects() : []).concat(panel.hidden ? [] : [panel.getBoundingClientRect()]);
    const blocks = rects.map((q) => ({ x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }));
    if (angleOn()) M.drawArms(mg, { v: pts[0], a: pts[1], b: pts[2], hover: dragI >= 0 ? null : mh, next: pts.length >= 3 ? "V · new angle" : "", guides: P.guides, refs: P.refs, marks: [], unit: unit(), values: shown, w: v.W, h: v.H, blocks });
    else M.draw(mg, { points: pts, hover: mh, guides: P.guides, refs: P.refs, marks: [], unit: unit(), values: shown, w: v.W, h: v.H, blocks });
  }
  function setMeasure(on) {
    on = !!on; if (on === measuring) return;
    ending = false;
    if (!on && one) { one = false; pts = []; }
    measuring = on; ov.passBody(on); panel.hidden = !on; surface.classList.toggle("on", on);
    if (on) {
      surface.tabIndex = 0; surface.setAttribute("role", "application"); surface.setAttribute("aria-roledescription", "measuring area");
      surface.setAttribute("aria-label", "Measuring area. Arrow keys move the cursor, Shift with arrows moves further, Enter sets a point that snaps to a corner or edge of the frame, Shift and Enter sets a free point, Backspace undoes the last point, Escape stops measuring.");
      $("zoom-note").textContent = "Lengths in screen points (CSS px); " + (globalThis.devicePixelRatio || 1).toFixed(2) + " device px per point on this display. Ratios don't change with it.";
      surface.focus({ preventScroll: true });
    } else {
      surface.removeAttribute("tabindex"); for (const a of ["role", "aria-roledescription", "aria-label"]) surface.removeAttribute(a);
      mh = null; dragI = -1; if (doc.activeElement === surface || panel.contains(doc.activeElement)) ov.focus();
    }
    counted(); syncModes(); drawMeasure(); ov.refreshTools(); decide();
    if (on) movePanelClear();
  }
  function syncModes() { $("m-points").setAttribute("aria-pressed", String(!one && P.mode === "points")); $("m-angle").setAttribute("aria-pressed", String(angleOn())); $("m-one").setAttribute("aria-pressed", String(one)); $("panel-h").textContent = one ? "Set the 1" : angleOn() ? "Measure · Angle" : "Measure · Points"; }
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
      const r = ov.setOne([pts[0].x, pts[0].y], [pts[1].x, pts[1].y]);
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
    const add = (t, hit) => { const li = doc.createElement("li"); if (hit) li.className = "hit"; li.textContent = t; out.append(li); };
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
    try { await navigator.clipboard.writeText(t); status("Copied the results as text."); return; } catch (e) { /* no clipboard: show the text to copy by hand */ }
    box.hidden = false; box.value = t; box.focus(); box.select();
    status("The results are selected in the text box: copy them with Ctrl+C or Command+C.");
  }
  $("m-points").addEventListener("click", () => setMode("points")); $("m-angle").addEventListener("click", () => setMode("angle")); $("m-one").addEventListener("click", () => setMode("one"));
  $("b-run").addEventListener("click", run); $("b-undo").addEventListener("click", undo); $("b-clear").addEventListener("click", clearPts);
  $("b-copy").addEventListener("click", copy); $("b-side").addEventListener("click", () => panel.classList.toggle("right"));
  $("b-done").addEventListener("click", () => setMeasure(false));
  panel.addEventListener("pointerdown", (e) => e.stopPropagation());
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setMeasure(false); } });

  // pointer on the measuring surface: a press sets a point (Angle: a press on a placed point picks it up)
  const cxy = (e) => [e.clientX, e.clientY];
  surface.addEventListener("pointerdown", (e) => {
    if (!measuring || e.button !== 0) return;
    e.preventDefault();
    if (angleOn()) {
      let best = -1, bd = 11;
      pts.forEach((q, i) => { const d = Math.hypot(q.x - e.clientX, q.y - e.clientY); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { dragI = best; mh = null; try { surface.setPointerCapture(e.pointerId); } catch (_) { /* a nicety */ } status("Moving point " + ["V", "A", "B"][best] + ". Release to set it."); drawMeasure(); return; }
    }
    const q = snapAt(cxy(e), e.shiftKey); down = true; addPoint(q); kc = [q.x, q.y];
    surface.focus({ preventScroll: true });
  });
  const endDrag = () => { if (dragI < 0) return; dragI = -1; counted(); drawMeasure(); if (shown) results(); };
  surface.addEventListener("pointerup", letGo); surface.addEventListener("pointercancel", letGo);
  surface.addEventListener("click", endNow);
  surface.addEventListener("pointerup", endDrag); surface.addEventListener("pointercancel", endDrag); surface.addEventListener("lostpointercapture", endDrag);
  surface.addEventListener("pointermove", (e) => {
    if (!measuring || ending) return;
    if (dragI >= 0) { const q = snapAt(cxy(e), e.shiftKey); pts[dragI] = { x: q.x, y: q.y, kind: q.kind, label: q.label }; drawMeasure(); if (shown) results(); return; }
    mh = snapAt(cxy(e), e.shiftKey); drawMeasure();
  });
  // the keyboard cursor
  const KEYSTEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  surface.addEventListener("focus", () => { if (!measuring) return; const v = vp(); if (!kc) kc = pts.length ? [pts[pts.length - 1].x, pts[pts.length - 1].y] : [v.W / 2, v.H / 2]; mh = snapAt(kc, false); drawMeasure(); if (lp) lp.move(kc[0], kc[1]); });
  surface.addEventListener("keydown", (e) => {
    if (!measuring || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key, s = KEYSTEP[k], v = vp();
    if (!kc) kc = [v.W / 2, v.H / 2];
    if (s) { const d = e.shiftKey ? 10 : 1; kc = [Math.max(0, Math.min(v.W, kc[0] + s[0] * d)), Math.max(0, Math.min(v.H, kc[1] + s[1] * d))]; mh = snapAt(kc, false); }
    else if (k === "Enter" || k === " ") { const q = e.shiftKey ? { x: kc[0], y: kc[1], kind: "free", label: "" } : snapAt(kc, false); addPoint(q); kc = [q.x, q.y]; mh = snapAt(kc, false); }
    else if (k === "Backspace" || k === "Delete") undo();
    else if (k === "Escape") setMeasure(false);
    else return;
    e.preventDefault(); e.stopPropagation(); drawMeasure(); if (mh && lp) lp.move(mh.x, mh.y);
  });
  const reSnap = (e) => { if (measuring && e.key === "Shift" && hover && doc.activeElement !== surface) { mh = snapAt(hover, e.type === "keydown"); drawMeasure(); } };
  doc.addEventListener("keydown", reSnap, true); doc.addEventListener("keyup", reSnap, true);
  doc.addEventListener("keydown", (e) => {
    // Escape in the frame's own menus and toolbar is the frame's (it closes a menu first); elsewhere it stops measuring
    if (e.key === "Escape" && measuring && e.target !== surface && e.target !== ov.host) { setMeasure(false); return; }
    // R: a new picture for the magnifier, when the focus is not in a text field
    if ((e.key === "r" || e.key === "R") && !e.altKey && !e.ctrlKey && !e.metaKey && lp && lp.get().on && !(e.target && e.target.closest && e.target.closest("textarea,input"))) { e.preventDefault(); capture(); }
  });

  // ---------- the magnifier: a picture of this monitor, with the frame and the measured chain laid over it live ----------
  const NS = "http://www.w3.org/2000/svg";
  src = MG.captureSource({ overlay: () => {
    const g = doc.createElementNS(NS, "g");
    if (ov.visible()) g.append(ov.snapshot());
    if (measuring && mg.childNodes.length) g.append(mg.cloneNode(true));
    return g;
  } });
  lp = MG.create({
    container: lbox, source: src, zoom: P.zoom, at: P.at, live: sr,
    onChange: (s) => { const was = P.zoom + P.at; P.zoom = s.zoom; P.at = s.at; if (ov) ov.refreshTools(); if (was !== P.zoom + P.at) keep(); },
  });
  const frames = (n) => new Promise((res) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : res()); f(); });
  let capBusy = false, asked = false;
  async function capture() {
    if (!lp.get().on || capBusy || !T) { if (!T && lp.get().on) tell("The magnifier reads the screen only in the desktop app; here it shows the frame alone."); return; }
    capBusy = true;
    try {
      // macOS: ask once for Screen Recording (the system shows its own request), else say where to allow it
      if (!(await invoke("screen_access", { ask: !asked }))) { asked = true; tell("Allow Phi Checker under System Settings › Privacy & Security › Screen Recording, then turn the magnifier on again. Until then it shows the frame alone.", 12000); return; }
      // the frame's host resets its own styles, so it is hidden on its own as well as the page
      const hosts = [doc.body, ov.host];
      for (const h of hosts) h.style.setProperty("visibility", "hidden", "important");
      let buf = null;
      try { await frames(2); buf = await invoke("capture"); } finally { for (const h of hosts) h.style.removeProperty("visibility"); }
      if (!buf || !lp.get().on) return;
      const dv = new DataView(buf), w = dv.getUint32(0, true), h = dv.getUint32(4, true);
      const bmp = await createImageBitmap(new ImageData(new Uint8ClampedArray(buf, 8, w * h * 4), w, h));
      src.setImage(bmp, bmp.width / (vp().W || bmp.width)); lp.refresh();
    } catch (e) {
      tell("The magnifier can't read the screen here (" + String(e && e.message || e) + "). It shows the frame alone.", 9000);
    } finally { capBusy = false; }
  }
  function loupeOn(v) {
    if (!lp) return;
    lp.setOn(v);
    if (v) capture(); else src.release();
    ov.refreshTools();
  }
  // back from another app: the screen under the frame may have changed
  addEventListener("focus", () => { if (lp && lp.get().on) capture(); });

  // ---------- show and hide, from the shortcut or the tray ----------
  function showAll() {
    if (!ov.visible()) ov.show(true); else ov.focus();
    say("Phi Checker shown. The frame has focus: the arrow keys move it, M makes it a strip, Escape hides it. " + shortcut + " shows and hides it.");
    if (lp.get().on) capture();
  }
  listen("phi-show", showAll);
  listen("phi-hide", () => { setMeasure(false); src.release(); });
  addEventListener("resize", () => { ov.render(); drawMeasure(); if (lp.get().on) src.release(); });

  invoke("shortcut_text").then((s) => { if (s) shortcut = s; }).catch(() => {}).finally(() => {
    // the first run also says the three steps (the same as "Start here" on the page); later runs keep the one short line
    if (firstRun) tell("Phi Checker is on. Start here:\n1. Place the frame: drag it over what you want to measure; pull a corner or an edge to size it.\n2. Slide the 1: drag the blue 1 along the top or left edge, and read the marks.\n3. Measure: Click to measure, click two points, then Measure.\n" + shortcut + " or the tray icon shows and hides it. Clicks outside the frame reach the apps underneath.", 20000);
    else tell("Phi Checker is on. Clicks outside the frame reach the apps underneath. " + shortcut + " or the tray icon shows and hides it.", 7000);
  });
  counted(); syncModes(); drawMeasure();
  showAll();
})();
