// Phi Checker extension · the options, kept in the extension's own IndexedDB in this browser (no "storage" permission needed,
// nothing synced or sent). Loaded by the background (as a module import) and by the options page (as a classic script).
//   PhiPrefs.DEFAULTS            the options a fresh install starts with
//   PhiPrefs.load()              the saved options, cleaned against DEFAULTS (DEFAULTS when there are none or storage fails)
//   PhiPrefs.save(p)             saves the options (cleaned)
//   PhiPrefs.last() / saveLast(state) / forget()   the frame as it was last left, kept only while "remember" is on
(function (root) {
  "use strict";
  const DB = "phiChecker", STORE = "prefs";
  const DEFAULTS = Object.freeze({ shape: "frame", op: 60, ext: false, more: false, theme: "auto", zoom: 3, at: "off", mode: "points", guides: true, refs: false, remember: false });
  const ENUM = { shape: ["frame", "h", "v", "free"], theme: ["auto", "light", "dark"], zoom: [2, 3, 5, 8, 10, 13], at: ["on", "off"], mode: ["points", "angle"] };

  function clean(v) {
    const out = Object.assign({}, DEFAULTS);
    if (!v || typeof v !== "object") return out;
    for (const k of Object.keys(DEFAULTS)) {
      const x = v[k];
      if (ENUM[k]) { if (ENUM[k].indexOf(x) >= 0) out[k] = x; }
      else if (typeof DEFAULTS[k] === "boolean") { if (typeof x === "boolean") out[k] = x; }
      else if (k === "op") { if (Number.isFinite(x)) out[k] = Math.max(0, Math.min(100, Math.round(x))); }
    }
    return out;
  }
  // the frame's last state: plain values only, a few dozen keys at most
  function cleanState(s) {
    if (!s || typeof s !== "object") return null;
    const out = {};
    for (const k of Object.keys(s).slice(0, 64)) { const x = s[k]; if (typeof x === "boolean" || typeof x === "string" || Number.isFinite(x)) out[k] = typeof x === "string" ? x.slice(0, 16) : x; }
    return out;
  }

  function open() {
    return new Promise((res, rej) => {
      // No version number: a new database starts at version 1 and gets the store; an existing one opens at the version it has,
      // so a later schema bump can't fail here with VersionError (I65). The store is created only when it is missing.
      const r = root.indexedDB.open(DB);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function run(mode, fn) {
    const db = await open();
    try {
      return await new Promise((res, rej) => {
        const t = db.transaction(STORE, mode), q = fn(t.objectStore(STORE));
        t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
      });
    } finally { db.close(); }
  }
  const get = (k) => run("readonly", (s) => s.get(k));
  const put = (k, v) => run("readwrite", (s) => s.put(v, k));
  const del = (k) => run("readwrite", (s) => s.delete(k));

  async function load() { try { return clean(await get("defaults")); } catch (e) { return clean(null); } }
  async function save(p) { const c = clean(p); await put("defaults", c); if (!c.remember) await del("last"); return c; }
  async function last() { try { return cleanState(await get("last")); } catch (e) { return null; } }
  const saveLast = (s) => put("last", cleanState(s));
  const forget = () => del("last");

  root.PhiPrefs = Object.freeze({ DEFAULTS, ENUM, clean, load, save, last, saveLast, forget });
})(typeof globalThis !== "undefined" ? globalThis : this);
