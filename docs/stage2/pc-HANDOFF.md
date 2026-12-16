# Handoff · Phi Checker (Stage 2)
Updated Dec 16, 2026, after the outside audits by Grok and GPT (draft PR into `main`; the release audit was PR #19, merged).

## State
The demo page runs the shared core in `js/`. `extension/` (Manifest V3, version 1.0) and `desktop/` (Tauri, version 1.0.0) run the same core files. The offline web app (`sw.js`, cache `phi-checker-v6`) and the privacy page are in place. The share card `og-image.png` (2400 × 1260, from `tools/og-image.html`) is linked from the page's meta tags and the README.
`node tools/validate.mjs` passes: no outside requests, phi math recomputed, core copies match `js/`.

## Outside audits (Grok, GPT; Dec 16)
- Fixed: `sw.js` cleared every cache on the shared `sacred-geometry.github.io` origin; now only `phi-checker-*` (validator runs it on a simulated Cache Storage). Light-theme text on gold buttons and pressed chips was 4.06:1; now `#11100e` (4.69:1), checked by the validator.
- `data/install.json` `released: false`: the download buttons open the release page and the page says v1.0 is being prepared. Set it to `true` right after publishing the release.
- Wording: signing ("not yet signed with a trusted publisher identity"), precision, "you place it and read it yourself", the measure percent.
- Dismissed: spiral arcs vs log spiral (already in the spiral menu); "Checking offline use…" (placeholder until the script runs).
- To the ledger: S22 first-run guide; repo About section (settings writes are blocked from Code).

## Release audit (after S16)
- Actions pinned to commit SHAs, `persist-credentials: false`, extension zip job write-scoped; both release workflows take their notes from `docs/release-notes/<tag>.md`; `CHANGELOG.md` added.
- D9 decided (download WebView2 only if missing): privacy page, README and desktop/README say the installer, not the app, may fetch it once. I64: background.js logs start failures.
- Before tagging: merge `stage2` into `main` (Pages serves `main`; privacy.html and og-image.png 404 there today).

## S16
- Versions: extension `1.0`, desktop `1.0.0`. Tag `v1.0` after the merge into `stage2`.
- I63: the desktop workflow names installers `phi-checker-windows-setup.exe`, `phi-checker-windows.msi`, `phi-checker-macos.dmg`, `phi-checker-linux.AppImage/.deb/.rpm`; the page's buttons use `data/install.json` `desktop`.
- I65: extension options open IndexedDB without a fixed version; checked on an existing v1 and a v2 database.
- I68: the desktop tray has a Privacy item (opens the privacy page in the system browser; the app makes no request).
- Decisions: D8 unsigned desktop builds, explained in README; D9 WebView2 unchanged (download only if missing).
- Audit: NVIDIA nemotron-3-ultra run. Taken: NUL-safe `find` in the desktop workflow. Dismissed: `r.result` in `onupgradeneeded` (valid; fresh profile tested); releases-page fallback on the desktop buttons (direct links 404 until the first release).

## Known problems
- I60: closed once this PR is merged: `v1.0` is published with the extension zip, the desktop installers and checksums (verified), and `released` is `true`. The stale tag `V.10` still needs deleting (owner).
- I66: OpenRouter free models rate-limited on every try; re-run before release.
- I67: install dialog not accepted in a real browser (not automatable).
- Hub card and sister links on the other pages are in other repositories, not done.
- Rust tray change not compiled here (the desktop check job compiles it on the PR).

## Next
S15 (owner): list the extension in the stores, using `docs/STORE-LISTING.md`. Then merge PR #18 into `stage2`, tag `v1.0`, publish the draft release, and re-run the OpenRouter audit (I66) before S17.
