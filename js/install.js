// Phi Checker demo page: the offline app and the install buttons (S13). Page only; the extension and the desktop app don't load it.
// It reads data/install.json (this site's own file), registers the service worker, and offers the browser's own install prompt.
{
const $ = (id) => document.getElementById(id);

// ---------- offline ----------
const off = $("off-state");
function say(t) { if (off) off.textContent = t; }
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => say("Ready for offline use: this page is kept in your browser, and it opens with no connection."), () => say("Offline use could not start in this browser. The page works online as usual."));
} else say("Offline use needs a secure address (https) and a browser with service workers. The page works online as usual.");

// ---------- update notice (I58): a new service worker took over, so the open page may be an older copy ----------
const note = $("update-note");
if ("serviceWorker" in navigator && note) {
  let had = !!navigator.serviceWorker.controller; // a first visit has no controller yet: the worker claiming the page is the install, not an update
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (had) note.hidden = false;
    had = true;
  });
  $("update-reload").addEventListener("click", () => location.reload());
  $("update-later").addEventListener("click", () => { note.hidden = true; });
}

let deferred = null;
const ib = $("pwa-install");
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; });
ib.addEventListener("click", async () => {
  if (!deferred) { $("pwa-how").open = true; $("pwa-how").scrollIntoView({ block: "nearest" }); return; }
  deferred.prompt(); try { await deferred.userChoice; } catch (_) {} deferred = null;
});
window.addEventListener("appinstalled", () => { say("Installed. Open it from your apps; it works with no connection."); ib.hidden = true; });
if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) { ib.hidden = true; }

// ---------- links: the zip, the store buttons once they are live, the releases ----------
// Until "released" is true (the owner sets it once the first release is published), the buttons stay on the release page
// and say so, rather than pointing at files that are not there yet (outside audit, Dec 2026).
fetch("data/install.json").then((r) => r.json()).then((d) => {
  const zip = $("ext-zip"), live = d.released === true;
  document.querySelectorAll("a[data-releases]").forEach((a) => { if (d.releases) a.href = d.releases; });
  if (live) {
    if (zip && d.extensionZip) zip.href = d.extensionZip;
    document.querySelectorAll("a[data-desktop]").forEach((a) => { const u = d.desktop && d.desktop[a.dataset.desktop]; if (typeof u === "string" && /^https:\/\//.test(u)) a.href = u; });
  } else {
    document.querySelectorAll(".pre-release").forEach((p) => { p.hidden = false; });
  }
  const names = { chrome: "Add to Chrome", edge: "Add to Edge", firefox: "Add to Firefox" }, box = $("ext-stores"), any = [];
  for (const k of Object.keys(names)) if (d.stores && typeof d.stores[k] === "string" && /^https:\/\//.test(d.stores[k])) {
    const a = document.createElement("a"); a.className = "btn primary"; a.href = d.stores[k]; a.target = "_blank"; a.rel = "noopener"; a.textContent = names[k]; box.append(a); any.push(k);
  }
  if (any.length) { $("ext-pill").textContent = "In the store"; $("ext-pill").classList.add("ok"); $("ext-note").textContent = "The store installs it and keeps it up to date. The zip below still works for loading by hand."; zip.classList.remove("primary"); }
}).catch(() => {});
}
