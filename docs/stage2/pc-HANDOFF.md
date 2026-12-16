# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S20 ([PR #15](https://github.com/Sacred-Geometry/phi-checker/pull/15), a draft into `stage2` for the owner to merge).

## State
The demo page runs the shared core files in `js/` (APIs in `CONTRIBUTING.md`): frame, powers of φ, opacity, marks, strips with symbol menus, measuring (points and angle), golden figures, the magnifier and the tolerance note. `extension/` (S12) is the Manifest V3 extension for Chromium browsers and Firefox.
- **Desktop app (S20):** `desktop/` is a Tauri 2 app: a transparent, always-on-top window over the monitor under the cursor, running byte-for-byte copies of the core in `desktop/app/js/`.
  - Clicks pass through except on the frame, its toolbar and menus, and the panel. The shell sends the cursor's place; the page answers with `pass`.
  - Alt+Shift+G and a tray icon show and hide it. Measuring snaps to the frame only.
  - The magnifier reads the monitor only on demand (`capture`). macOS asks for Screen Recording first.
  - No network, no updater.
- **Release builds:** `.github/workflows/desktop.yml` builds installers on each `v*` tag into a draft release, with `SHA256SUMS.txt`. It signs only when the signing secrets are set (I4); `desktop/README.md` says how to open unsigned builds. Pull requests that touch `desktop/` or `js/` get a Linux compile check.
- **Tools:** `sync-extension.mjs` fills both copies. `validate.mjs` check 8 covers the desktop: CSP, capabilities, the `DESKTOP_CRATES` allowlist and outside addresses.

## Known problems
- **Not tried on real Windows or macOS,** on Wayland or on HiDPI. The tag workflow has not run yet.
- **Linux builds:** they are made on Ubuntu 24.04, so the AppImage needs a recent glibc.
- **Magnifier picture:** it refreshes only on turn-on, R, focus and show, and each picture hides the frame for a moment.
- **Escape in a frame menu:** after a switch is toggled, it doesn't always close the menu (shared overlay).
- **From earlier steps:**
  - No real Firefox, trackpad (I45) or phone test.
  - Flicker on extension recapture.
  - No N/Shift+N in the extension.
  - The demo's first measuring click is lost.

## Next
S13 Offline use and the Download and Install buttons (Sonnet · medium): the extension's install wording (I2), and links to the desktop release.
