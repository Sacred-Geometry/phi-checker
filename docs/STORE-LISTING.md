# Store listing text · Phi Checker

For the owner's store step (S15). Plain text to paste into the Chrome Web Store, Edge Add-ons and Firefox Add-ons forms.

**Privacy policy address (every store asks for it):** https://sacred-geometry.github.io/phi-checker/privacy.html

**Short description:** Measure anything on a web page in powers of the golden ratio: a golden frame, a sliding scale, measuring clicks and a magnifier.

**Privacy answers**
- Collects or transmits user data: no. Nothing the tool sees leaves the browser.
- Permissions: `activeTab` (act on the tab you start it on, after a click or the shortcut) and `scripting` (put its own scripts there). No host permissions.
- Remote code: none. Network requests: none. Analytics, ads and tracking: none.
- Firefox: `data_collection_permissions` is `required: ["none"]` in the manifest.
- Stored locally: the options, and the last frame if the user asks for it, in the extension's own storage.
- Screen picture: the magnifier takes a picture of the visible tab, holds it in memory only and drops it when it is turned off.

Keep this file in step with the privacy page and `extension/manifest.json`.
