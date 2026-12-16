# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S13 ([PR #16](https://github.com/Sacred-Geometry/phi-checker/pull/16), a draft into `stage2` for the owner to merge).

## State
The demo page runs the shared core files in `js/` (APIs in `CONTRIBUTING.md`): frame, powers of φ, opacity, marks, strips with symbol menus, measuring, golden figures, the magnifier and the tolerance note. `extension/` (S12) is the Manifest V3 extension; `desktop/` (S20) is the Tauri overlay app.

## This session (S13)
- **Offline web app:** `sw.js` (stale while revalidate, own origin only), `manifest.webmanifest`, `icons/`, `js/install.js` (registers the worker, install prompt, offline status). Bump `CACHE` in `sw.js` when a listed file changes.
- **Pictures:** drop, paste or choose an image; it replaces the temple, snaps at its corners and edges, works with the magnifier, never stored or sent.
- **Install buttons (D5):** extension zip with load-unpacked steps; store buttons appear from `data/install.json` when a store address is set (all `null`); desktop buttons link to the latest release.
- **Release:** `.github/workflows/extension-release.yml` zips `extension/` on each `v*` tag (tag must match the manifest version) onto the draft release.
- **Validator check 9:** the service worker list must cover every file the page loads; manifest and install data; local files named in extension pages (I50).

## Known problems
- The zip link 404s until the first release is published (the tag workflows have not run yet).
- Not tried on a real phone, real Safari or Firefox; the install prompt was not seen in a real browser (headless only).
- No "update available" notice when a new service worker takes over.
- From earlier steps: Windows/macOS/Wayland desktop untested, escape in a frame menu, no real Firefox or trackpad test.

## Next
S14 Privacy page and outside audit (Sonnet · medium). Run the NVIDIA and OpenRouter audits there (milestone); none was run in S13.
