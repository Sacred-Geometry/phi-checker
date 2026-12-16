// Phi Checker extension · the options page: reads and saves PhiPrefs (prefs.js). No network, no remote code.
(function () {
  "use strict";
  const Prefs = globalThis.PhiPrefs, f = document.getElementById("f"), said = document.getElementById("said");
  const opOut = document.getElementById("op-out");
  function fill(p) {
    for (const el of f.elements) {
      if (!el.name || !(el.name in p)) continue;
      const v = p[el.name];
      if (el.type === "radio") el.checked = String(v) === el.value;
      else if (el.type === "checkbox") el.checked = !!v;
      else el.value = String(v);
    }
    opOut.textContent = f.elements.op.value + "%";
  }
  function read() {
    const p = {};
    for (const k of Object.keys(Prefs.DEFAULTS)) {
      const el = f.elements[k]; if (!el) continue;
      const d = Prefs.DEFAULTS[k];
      if (typeof d === "boolean") p[k] = !!el.checked;
      else if (typeof d === "number") p[k] = Number(el.value);
      else p[k] = el.value;
    }
    return p;
  }
  const tell = (t) => { said.textContent = ""; setTimeout(() => { said.textContent = t; }, 30); };
  f.elements.op.addEventListener("input", () => { opOut.textContent = f.elements.op.value + "%"; });
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    try { fill(await Prefs.save(read())); tell("Saved. They apply the next time Phi Checker starts on a page."); }
    catch (err) { tell("This browser would not keep the options (private windows may not). Phi Checker will use the defaults."); }
  });
  document.getElementById("reset").addEventListener("click", async () => {
    try { fill(await Prefs.save(Prefs.DEFAULTS)); tell("Back to the defaults, and saved."); } catch (err) { fill(Prefs.DEFAULTS); tell("Shown the defaults; this browser would not keep them."); }
  });
  Prefs.load().then(fill);
})();
