# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S14 (a draft PR into `stage2` for the owner to merge).

## State
The demo page runs the shared core files in `js/` (APIs in `CONTRIBUTING.md`): frame, powers of φ, opacity, marks, strips with symbol menus, measuring, golden figures, the magnifier and the tolerance note. `extension/` (S12) is the Manifest V3 extension; `desktop/` (S20) is the Tauri overlay app. S13 added the offline web app (`sw.js`, `manifest.webmanifest`, `js/install.js`), pictures and the Install buttons.

## This session (S14)
- **Privacy page:** `privacy.html` (page shell, kept offline). Linked from the page footer, the extension options page and README, `data/install.json` (`privacy`) and `docs/STORE-LISTING.md`, which holds the text for the store forms (S15).
- **I58 update notice:** `js/install.js` shows a "newer version is ready" bar with Reload and Later when a new service worker takes over a page that already had one (not on the first install). Checked in real Chromium.
- **I59 install prompt:** seen in real headed Chromium (under a virtual display): `beforeinstallprompt` fires, the Install button calls `prompt()`, the page loads offline. Accepting the dialog and the installed window were not seen (can't be automated).
- **Validator:** checks the privacy page, its links, the update-bar ids and that `sw.js` lists `privacy.html`.
- **Outside audits (milestone):** NVIDIA (nemotron-3-ultra) ran; one note held up and is fixed (the service worker kept every same-origin GET; now only its own folder). OpenRouter's free models were rate-limited or returned nothing on five tries: not run.

## Known problems
- The zip link 404s until the first release is published.
- Not tried on a real phone, real Safari or Firefox; install dialog not accepted in a real browser.
- From earlier steps: Windows/macOS/Wayland desktop untested, escape in a frame menu, no real Firefox or trackpad test.

## Next
S15 List the extension in the stores (owner, with chat); use `docs/STORE-LISTING.md`. Then S16 Release. Re-run the OpenRouter audit before the release.
