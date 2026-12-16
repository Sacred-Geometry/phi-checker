// Phi Checker · where a browser extension can't draw (issue I3).
// Pure: no DOM, no state, no calls. The extension (S12) asks `PhiReach.cantDraw(url)` before it starts and shows the
// answer's `message` when it can't; the demo page reads `PhiReach.LIST` for its own wording. The rules are data, at the top.
(function (root) {
  "use strict";

  // Each rule matches by URL scheme, by host (with an optional path start) or by file ending. `fix` is what the person can do:
  // "desktop" (the desktop app draws over it) or "settings" (a switch in the extension's browser settings allows it).
  const RULES = [
    { scheme: ["chrome:", "edge:", "brave:", "vivaldi:", "opera:", "about:", "chrome-untrusted:", "devtools:", "view-source:"], name: "Browser settings and built-in pages", why: "the browser keeps its own pages closed to every extension", fix: "desktop" },
    { scheme: ["chrome-extension:", "moz-extension:"], name: "Other extensions' pages", why: "an extension can't draw on another extension's pages", fix: "desktop" },
    { host: ["chrome.google.com"], path: "/webstore", name: "Extension stores", why: "the browsers close their own extension stores to extensions", fix: "desktop" },
    { host: ["chromewebstore.google.com", "addons.mozilla.org", "microsoftedge.microsoft.com"], name: "Extension stores", why: "the browsers close their own extension stores to extensions", fix: "desktop" },
    { scheme: ["file:"], name: "Local files", why: "the browser lets an extension draw on a file address only if you allow it in the extension's settings", fix: "settings" },
    { scheme: ["data:", "blob:", "filesystem:"], name: "Pages made in the browser", why: "they have no web address an extension may be given", fix: "desktop" },
    { ext: [".pdf"], name: "Built-in PDF viewers", why: "some browsers show a PDF in a viewer that extensions can't draw on", fix: "desktop" },
  ];

  const LIST = RULES.map((r) => ({ name: r.name, why: r.why, fix: r.fix }));
  const DESKTOP = "The desktop overlay app draws a frame over any app or the desktop.";

  function parse(url) {
    try { const u = new URL(String(url)); return { scheme: u.protocol, host: u.hostname, path: u.pathname }; } catch (e) { return null; }
  }

  // null when an extension may try to draw on `url`, else { rule, reason, fix, message }
  function cantDraw(url) {
    const u = parse(url);
    if (!u) return { rule: "No address", reason: "there is no page address to draw on", fix: "desktop", message: "Phi Checker can't tell which page this is, so it can't start here. " + DESKTOP };
    for (const r of RULES) {
      const hit = (r.scheme && r.scheme.indexOf(u.scheme) >= 0)
        || (r.host && r.host.indexOf(u.host) >= 0 && (!r.path || u.path.indexOf(r.path) === 0))
        || (r.ext && r.ext.some((e) => u.path.toLowerCase().slice(-e.length) === e));
      if (!hit) continue;
      const message = r.fix === "settings"
        ? "Phi Checker can't draw here yet: " + r.why + ". Or use the desktop overlay app, which draws over any app or the desktop."
        : "Phi Checker can't draw here: " + r.why + ". " + DESKTOP;
      return { rule: r.name, reason: r.why, fix: r.fix, message };
    }
    return null;
  }

  root.PhiReach = Object.freeze({ cantDraw, LIST: Object.freeze(LIST), DESKTOP });
})(typeof globalThis !== "undefined" ? globalThis : this);
