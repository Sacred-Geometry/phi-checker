# Handoff · Phi Checker (Stage 2)

## Audit of December 22, 2026 (after v1.3)
- `main` is at v1.3 plus this audit's changes, listed under Unreleased in `CHANGELOG.md`. The page gets them on merge; the extension and the desktop app need a new tag (the owner tags and publishes).
- New: reading error (`err` in `PhiMeasure.results()` and `armsResult()`), `PhiMeasure.CHANCE`, "How close is close?" on the page. Checked in `tools/validate.mjs`.
- Tested in Chromium: the page at 1280 and 375 px, light and dark, offline; the extension measuring on a test page; the desktop page in a plain browser. Not tested: the desktop shell itself, Firefox.
- Outside audit (two Nemotron models, `js/phi-core.js` and `js/measure.js`): 5 notes, all dismissed. `err` is already in percent, not px; (L + F√5)/2 does cancel for negative n; the gap bounds are −21.4% and +27.2%; the sign wording is as meant.
Updated Dec 17, 2026, after S22 (PR into `stage2`; `main` already carries v1.2 and is 19 commits ahead of `stage2`, so the PR shows those too).

## State
The demo page runs the shared core in `js/`. `extension/` (Manifest V3, 1.2) and `desktop/` (Tauri, 1.2.0) run the same core files. Offline web app: `sw.js`, cache `phi-checker-v11`. `node tools/validate.mjs` passes (new section 10 checks Start here).

## S22 · Start here
- Demo page: a three-step "Start here" card above the tools (place the frame; slide the 1 and read the marks; Click to measure, two points, Measure: ratio to the 1, nearest power of Φ, percent gap). **Hide the steps** is remembered in `localStorage` (`phiChecker.startHidden`, in CONTRIBUTING); the label flips to "Show the steps" (no `aria-expanded`, on purpose).
- Reset shows the word "Reset" beside its icon and has a link under the steps.
- I73: `media/frame-in-use.mp4` (250 KB, silent) and its poster, recorded from the real page by `tools/record-clip.mjs` (Playwright and ffmpeg, run by hand). Loads only on play; only the poster is kept offline; `sw.js` leaves Range requests alone.
- Same three lines in `extension/options.html`, both READMEs, and the desktop app's first-run note (`white-space: pre-line`, 20 s, click-through).
- Audits (Nemotron ultra on the S22 diff; OpenRouter free): taken: read the desktop settings once, say what the clip shows and that it is online only. Dismissed: drop the `aria-expanded` (label flips instead), Range bypass "leaks" (same-origin), cache the mp4 (206 from cache needs its own handler), guard `b-reset` (static element), note card blocks the UI (it is `pointer-events: none`), `gripDrag` arithmetic (checked, correct). OpenRouter: 429s, then only a reasoning trace with no findings (I66 again).

## Known problems
- Rust tray change and the desktop first-run note are not compiled or run here (the desktop check job compiles on the PR).
- I67: install dialog not accepted in a real browser (not automatable). Hub card and sister links are in other repositories.
- The extension has no Reset in its menus (Options has "Back to the defaults").

## Next
S17 (Haiku · low): share card for the demo page on Golden Angle. Then S18 (owner): confirm the release and merge `stage2` and `main` so they agree.
