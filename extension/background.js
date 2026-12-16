// Phi Checker extension · the background. It does three things, and only when asked:
//   1. On a click of the toolbar button (or its shortcut) it checks the tab's address with PhiReach.cantDraw (I32); where an
//      extension can't draw it shows why, in a small popup, and otherwise injects the same core files the demo page runs.
//   2. When the magnifier is on, it takes a picture of the visible tab for the content script (I33); the picture is handed
//      over and not kept.
//   3. It keeps the options in this browser's own storage for the extension (IndexedDB), never anywhere else.
// Permissions: activeTab and scripting only. No host permissions, no network, no remote code.
import "./js/reach.js";
import "./prefs.js";

const api = globalThis.browser || globalThis.chrome;
const Reach = globalThis.PhiReach, Prefs = globalThis.PhiPrefs;
const FILES = ["js/phi-core.js", "js/golden.js", "js/overlay.js", "js/measure.js", "js/magnifier.js", "content.js"];
const TITLE = "Phi Checker: show or hide the golden frame";

// A failure is logged to the extension's own console (I64): open the extension's service worker inspector to read why nothing appeared.
api.action.onClicked.addListener((tab) => { start(tab).catch((e) => console.warn("Phi Checker could not start on this tab:", e)); });

// Pages the browser keeps closed to extensions, when the tab gives no address to check against
const BUILT_IN = Reach.cantDraw("chrome://settings/");

async function start(tab) {
  if (!tab || typeof tab.id !== "number") return;
  const why = tab.url ? Reach.cantDraw(tab.url) : null;
  // A local file may be open to the extension if the person allowed it in the extension's settings: try, and explain if not.
  if (why && why.fix !== "settings") return blocked(tab, why);
  try {
    await inject(tab.id);
    await clear(tab.id);
  } catch (e) {
    console.warn("Phi Checker could not draw on this tab:", e && e.message || e);
    await blocked(tab, why || BUILT_IN);
  }
}

async function inject(tabId) {
  const target = { tabId };
  const [probe] = await api.scripting.executeScript({ target, func: () => !!globalThis.__phiChecker });
  if (probe && probe.result) { await api.scripting.executeScript({ target, func: () => globalThis.__phiChecker.toggle() }); return; }
  const prefs = await Prefs.load(), last = prefs.remember ? await Prefs.last() : null;
  await api.scripting.executeScript({ target, func: (p) => { globalThis.__phiCheckerPrefs = p; }, args: [{ prefs, last }] });
  await api.scripting.executeScript({ target, files: FILES });
}

// Where it can't draw: a popup that says why (opened at once where the browser allows it, else on the next click), a mark on the button.
async function blocked(tab, why) {
  const q = new URLSearchParams({ m: why.message, r: why.rule, fix: why.fix, tab: String(tab.id) });
  await api.action.setPopup({ tabId: tab.id, popup: "blocked.html?" + q.toString() });
  await api.action.setBadgeText({ tabId: tab.id, text: "!" });
  await api.action.setBadgeBackgroundColor({ tabId: tab.id, color: "#835809" });
  await api.action.setTitle({ tabId: tab.id, title: "Phi Checker can't draw here. " + why.message });
  try { await api.action.openPopup(); } catch (e) { /* this browser opens it on the next click */ }
}
async function clear(tabId) {
  await api.action.setPopup({ tabId, popup: "" });
  await api.action.setBadgeText({ tabId, text: "" });
  await api.action.setTitle({ tabId, title: TITLE });
}

// The content script's requests. Only from this extension's own content script, in a tab that is showing.
api.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || sender.id !== api.runtime.id) return false;
  const tab = sender.tab;
  if (!tab) return false;
  if (msg.type === "capture") {
    // the visible part of the tab, as a PNG data address, for the magnifier; nothing is stored here
    if (!tab.active) { reply({ error: "The tab is not showing." }); return false; }
    api.tabs.captureVisibleTab(tab.windowId, { format: "png" }).then((url) => reply({ url }), (e) => reply({ error: String(e && e.message || e) }));
    return true;
  }
  if (msg.type === "save") { Prefs.load().then((p) => (p.remember ? Prefs.saveLast(msg.state) : null)).then(() => reply({ ok: true }), () => reply({ ok: false })); return true; }
  if (msg.type === "options") { api.runtime.openOptionsPage().then(() => reply({ ok: true }), () => reply({ ok: false })); return true; }
  return false;
});
