# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S12 ([PR #14](https://github.com/Sacred-Geometry/phi-checker/pull/14), a draft into `stage2` for the owner to merge). Phase 3 has started.

## State
The demo page runs `js/phi-core.js`, `golden.js`, `overlay.js`, `measure.js`, `magnifier.js`, `reach.js` and `demo.js` (APIs in `CONTRIBUTING.md`): frame, powers of φ, opacity, marks, strips with symbol menus, measuring (points and angle), golden figures, the magnifier and the tolerance note.
- **Extension (S12):** `extension/` is one Manifest V3 folder for Chromium browsers and Firefox. It has `activeTab` and `scripting` only, CSP `script-src 'self'` and `connect-src 'none'`, and runs byte-for-byte copies of the core files in `extension/js/`. The toolbar button or Alt+Shift+P toggles it. Where it can't draw, it shows `PhiReach.cantDraw`'s reason in a popup. It measures with page snapping, and its magnifier works on a picture of the visible tab with a pixel readout. Options are kept in its own IndexedDB. Install steps are in `extension/README.md`.
- Tools: `sync-extension.mjs` (copy the shared files), `pack-extension.mjs` (zip to `dist/`), and `validate.mjs`, which also checks the manifest, CSP, named files, copies and outside addresses.

## This session (S12)
- Extension, options page and blocked popup.
- Overlay: viewport size when fixed (I20), strip grip (I22), `frameTools`, icons without `innerHTML`.
- Magnifier: spoken on and off (I44), `overlay()` and `read()` on the capture source (I36), a steadier wheel sum.
- Checked:
  - Headless Chromium with the extension loaded (measure, angle, a real tab capture at 150% zoom, grip, blocked popup, options).
  - `web-ext lint`: 0 errors.
  - The demo page at 1280 and 375 px: clean.

## Known problems
- Not tried in a real Firefox, on a real HiDPI screen, with a real trackpad (I45) or on a phone.
- The overlay hides for two frames on each recapture after a scroll, which flickers.
- No N / Shift+N corner jumping in the extension's keyboard measuring.
- The demo's first click after turning measuring on is still lost (from S21).

## Next
S20 Desktop overlay app (Opus · high), then S13 Offline use and the Download and Install buttons, which put the extension's install wording (I2) on the page.
