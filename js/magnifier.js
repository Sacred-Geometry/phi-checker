// Phi Checker · the magnifier: a round loupe with a crosshair, on the cursor or just beside it.
// It draws nothing of its own but the ring and the crosshair; a *source* fills the lens:
//   drawingSource  the demo page: a magnified view of the page's own drawing (SVG), with a copy of the frame on top
//   captureSource  the extension and the desktop app: a magnified view of a picture of the screen, taken on demand and
//                  held in memory only while the magnifier is on (release() lets go of it); nothing is stored or sent
// A source is { mount(lens, D), draw(cx, cy, zoom, D), unmount() }, and optionally read(cx, cy) for a line of text under the lens
// (I36: the capture source gives the point in CSS px and the picture's pixels per CSS px); cx, cy are client pixels (the pointer's own).
(function (root) {
  "use strict";

  const ZOOMS = Object.freeze([2, 3, 5, 8, 10, 13]);
  const AT = Object.freeze(["on", "off"]);
  const NS = "http://www.w3.org/2000/svg";
  const SR = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0";

  const mk = (tag, a, parent) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (parent) parent.appendChild(n); return n; };
  const nearestZoom = (z) => ZOOMS.reduce((b, v) => (Math.abs(v - z) < Math.abs(b - z) ? v : b), ZOOMS[0]);
  // where the pointer is a typing place: the + and − keys belong to it
  const typing = (t) => !!(t && t.closest && (t.closest("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select,[contenteditable]:not([contenteditable=false])")));

  // ---------- sources ----------
  // A drawing in an SVG `scene` whose user units run 0..W by 0..H. `overlay()` returns a node to lay over it (the frame's copy) or null.
  function drawingSource(o) {
    let svg, ov, use;
    return {
      mount(lens) {
        svg = mk("svg", { "aria-hidden": "true" }); svg.style.cssText = "width:100%;height:100%;display:block";
        use = mk("use", { href: o.world || "#world" }, svg); ov = mk("g", {}, svg); lens.append(svg);
      },
      draw(cx, cy, zoom, D) {
        const b = o.scene.getBoundingClientRect(), s = o.size(), k = b.width / s.W;
        const x = (cx - b.left) / k, y = (cy - b.top) / k, w = D / k / zoom;
        svg.setAttribute("viewBox", `${x - w / 2} ${y - w / 2} ${w} ${w}`);
        const node = o.overlay ? o.overlay() : null; ov.replaceChildren(...(node ? [node] : []));
      },
      unmount() { if (svg) svg.remove(); svg = ov = use = null; },
    };
  }

  // A picture of the visible screen: `image` is anything drawImage takes (an ImageBitmap, an image, a canvas); `scale` is picture
  // pixels per CSS pixel (the capture's width over the window's inner width). Past 3× the pixels show square, as they are.
  // `overlay()` may return an SVG node in client px (the frame's copy, the measured points) to lay over the picture, live, so the
  // picture can be taken with them hidden and they still show in the lens as they are now.
  function captureSource(o) {
    o = o || {};
    let image = o.image || null, scale = o.scale || 1, cv, ctx, svg, ov;
    return {
      mount(lens, D) {
        const dpr = Math.min(2, (root.devicePixelRatio || 1));
        cv = document.createElement("canvas"); cv.width = cv.height = Math.round(D * dpr); cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
        cv.setAttribute("aria-hidden", "true"); ctx = cv.getContext("2d"); lens.append(cv);
        if (o.overlay) { svg = mk("svg", { "aria-hidden": "true" }); svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;overflow:hidden"; ov = mk("g", {}, svg); lens.append(svg); }
      },
      draw(cx, cy, zoom, D) {
        if (!ctx) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
        if (svg) { const w = D / zoom; svg.setAttribute("viewBox", `${cx - w / 2} ${cy - w / 2} ${w} ${w}`); const node = o.overlay(); ov.replaceChildren(...(node ? [node] : [])); }
        if (!image) return;
        const sw = D / zoom * scale;
        ctx.imageSmoothingEnabled = zoom <= 3;
        ctx.drawImage(image, cx * scale - sw / 2, cy * scale - sw / 2, sw, sw, 0, 0, cv.width, cv.height);
      },
      // I36: the point to the tenth of a CSS pixel, and how many of the picture's pixels make one CSS pixel
      read(cx, cy) { return cx.toFixed(1) + ", " + cy.toFixed(1) + " px" + (image ? " · " + scale.toFixed(2) + " picture px per px" : ""); },
      setImage(img, s) { release(); image = img; if (s) scale = s; },
      has: () => !!image,
      scale: () => scale,
      release,
      unmount() { release(); if (cv) cv.remove(); if (svg) svg.remove(); cv = ctx = svg = ov = null; },
    };
    function release() { if (image && typeof image.close === "function") { try { image.close(); } catch (e) { /* already closed */ } } image = null; if (ctx) ctx.clearRect(0, 0, cv.width, cv.height); }
  }

  // ---------- the magnifier ----------
  // create({ container, source, diameter, zoom, at, on, keys, wheel, live, onChange })
  //   container  the positioned element the loupe sits in (it is placed within this element's box)
  //   live       optional: a polite live region of the host's (in its toolbar or menu) to speak in; else one is made in `container`
  //   keys       true: + and − (and = and _) step the magnification while it is on, except while typing
  //   wheel      "alt": Alt and the wheel steps it (the plain wheel still scrolls); "off" for none
  //   onChange   ({ on, zoom, at }) after any change, for the host to save and to refresh its menus
  function create(o) {
    const D = o.diameter || 168, box = o.container;
    let zoom = ZOOMS.indexOf(o.zoom) >= 0 ? o.zoom : 3, at = o.at === "on" ? "on" : "off", on = false, last = null, wheelAcc = 0, wheelAt = 0;
    const src = o.source;

    const loupe = document.createElement("div"); loupe.className = "loupe"; loupe.setAttribute("aria-hidden", "true");
    loupe.style.cssText = `position:absolute;width:${D}px;height:${D}px;display:none;pointer-events:none;left:0;top:0`;
    const lens = document.createElement("div"); lens.className = "lens"; lens.style.cssText = "position:absolute;inset:0;border-radius:50%;overflow:hidden";
    const cross = mk("svg", { class: "cross", viewBox: `0 0 ${D} ${D}` }); cross.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    // a hairline with a light edge under it, so it reads over any picture; a gap at the middle keeps the measured point in view
    const c = D / 2, arm = [[c - 30, c - 5], [c + 5, c + 30]];
    for (const [pass, w, stroke] of [["halo", 3.6, "var(--bg,#fff)"], ["line", 1.4, "var(--accent,#2c6694)"]]) {
      const g = mk("g", { class: pass, fill: "none", "stroke-width": w, "stroke-linecap": "butt" }, cross); g.style.stroke = stroke;
      for (const [a, b] of arm) { mk("line", { x1: a, y1: c, x2: b, y2: c }, g); mk("line", { x1: c, y1: a, x2: c, y2: b }, g); }
    }
    const zx = document.createElement("span"); zx.className = "zx";
    const rd = document.createElement("span"); rd.className = "rd"; rd.hidden = !src.read;
    rd.style.cssText = "position:absolute;top:calc(100% + 6px);left:50%;transform:translateX(-50%);white-space:nowrap;font:500 11px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-variant-numeric:tabular-nums;padding:3px 6px;border-radius:5px";
    loupe.append(lens, cross, zx, rd); src.mount(lens, D);

    // I44: the live region is made before the loupe and is never hidden, so a screen reader has it in view when it speaks;
    // a host may pass its own (in its menu) instead
    const own = !o.live, live = o.live || document.createElement("span");
    if (own) { live.setAttribute("role", "status"); live.setAttribute("aria-live", "polite"); live.style.cssText = SR; box.append(live); }
    box.append(loupe);

    const tell = (t) => { live.textContent = ""; setTimeout(() => { live.textContent = t; }, 30); };
    const sayZoom = () => { zx.textContent = zoom + "×"; };
    const changed = () => { sayZoom(); if (o.onChange) o.onChange({ on, zoom, at }); };

    function place(cx, cy) {
      const b = box.getBoundingClientRect(); let px = cx - b.left - D / 2, py = cy - b.top - D / 2;
      if (at === "off") {
        // up and to the right, off the point; flip to the other side at an edge, then keep inside the box
        px += D * 0.62; py -= D * 0.62;
        if (py < 4) py += D * 1.24; if (px + D > b.width - 4) px -= D * 1.24;
        px = Math.max(4, Math.min(b.width - D - 4, px)); py = Math.max(4, Math.min(b.height - D - 4, py));
      }
      loupe.style.transform = `translate(${px}px,${py}px)`;
    }
    function move(cx, cy) {
      last = [cx, cy]; if (!on) return;
      src.draw(cx, cy, zoom, D); if (src.read) rd.textContent = src.read(cx, cy); place(cx, cy); loupe.style.display = "block";
    }
    const hide = () => { last = null; loupe.style.display = "none"; };
    function setOn(v, quiet) {
      const was = on; on = !!v;
      if (!on) { loupe.style.display = "none"; if (src.release) src.release(); } else if (last) move(last[0], last[1]);
      changed();
      if (!quiet && was !== on) tell(on ? "Magnifier on, " + zoom + " times, " + (at === "on" ? "on the cursor" : "beside the cursor") + ". Plus and minus step it." : "Magnifier off.");
    }
    function setZoom(z, quiet) { zoom = nearestZoom(z); if (last) move(last[0], last[1]); changed(); if (!quiet) tell("Magnification " + zoom + " times."); }
    function step(d) { const i = Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + d)); if (ZOOMS[i] === zoom) { tell("Magnification " + zoom + " times, the " + (d > 0 ? "most" : "least") + " it gives."); return; } setZoom(ZOOMS[i]); }
    function setAt(a) { at = a === "on" ? "on" : "off"; if (last) move(last[0], last[1]); changed(); }

    const onKey = (e) => {
      if (!on || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const t = e.target;
      if (typing(t) || (t && t.closest && t.closest("[data-phi-checker]"))) return;
      if (e.key === "+" || e.key === "=") { step(1); e.preventDefault(); }
      else if (e.key === "-" || e.key === "_" || e.key === "−") { step(-1); e.preventDefault(); }
    };
    // Alt and the wheel: one step for each notch; a trackpad's small deltas add up to a step each 60 units, no faster than every 90 ms.
    // Lines and pages are turned into pixels first, a pause of 250 ms starts the sum again (so a slow drift never steps by itself),
    // and a turn of direction drops what was summed the other way. (I45: still to be tried on a real trackpad.)
    let wheelLast = 0;
    const onWheel = (e) => {
      if (!on || !e.altKey) return;
      e.preventDefault();
      const now = Date.now(), d = e.deltaMode === 1 ? e.deltaY * 20 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
      if (now - wheelLast > 250 || (d && wheelAcc && Math.sign(d) !== Math.sign(wheelAcc))) wheelAcc = 0;
      wheelLast = now; wheelAcc += d;
      if (Math.abs(wheelAcc) < 60 || now - wheelAt < 90) return;
      step(wheelAcc < 0 ? 1 : -1); wheelAcc = 0; wheelAt = now;
    };
    if (o.keys !== false) document.addEventListener("keydown", onKey);
    if (o.wheel !== "off") box.addEventListener("wheel", onWheel, { passive: false });

    sayZoom();
    return {
      setOn, setZoom, step, setAt, move, hide, refresh: () => { if (last) move(last[0], last[1]); },
      get: () => ({ on, zoom, at }), element: loupe, source: src,
      destroy() { document.removeEventListener("keydown", onKey); box.removeEventListener("wheel", onWheel); src.unmount(); loupe.remove(); if (own) live.remove(); },
    };
  }

  root.PhiMagnifier = Object.freeze({ create, drawingSource, captureSource, ZOOMS, AT });
})(typeof globalThis !== "undefined" ? globalThis : this);
