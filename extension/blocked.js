// Phi Checker extension · the popup shown where an extension can't draw (I32). The background put the reason in the address;
// this page shows it, then sets the button back so the next click tries again.
(function () {
  "use strict";
  const api = globalThis.browser || globalThis.chrome;
  const q = new URLSearchParams(location.search), tab = Number(q.get("tab"));
  document.getElementById("msg").textContent = q.get("m") || "This page is closed to browser extensions. The desktop overlay app draws a frame over any app or the desktop.";
  document.getElementById("settings").hidden = q.get("fix") !== "settings";
  document.getElementById("close").addEventListener("click", () => window.close());
  document.getElementById("opts").addEventListener("click", () => { api.runtime.openOptionsPage(); window.close(); });
  if (Number.isInteger(tab)) {
    Promise.all([
      api.action.setPopup({ tabId: tab, popup: "" }),
      api.action.setBadgeText({ tabId: tab, text: "" }),
      api.action.setTitle({ tabId: tab, title: "Phi Checker: show or hide the golden frame" }),
    ]).catch(() => {});
  }
  document.getElementById("close").focus();
})();
