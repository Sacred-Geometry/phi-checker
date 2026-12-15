# Handoff · Phi Checker (Stage 2)

Updated Dec 15, 2026, at the end of S4 (PR #5, draft into `stage2`, waiting for the owner's merge).

## State
The demo page (`index.html`, `css/phi-checker.css`) now loads three scripts: `js/phi-core.js` (pure phi math, BigInt-exact Φⁿ for any n, `nearest`, `marks`), `js/overlay.js` (the frame in a closed shadow root, `PhiOverlay.create`) and `js/demo.js` (temple front, dock, measuring, loupe, Φ box, ladder). Both core files are ready for the extension and the desktop app. The APIs are in `CONTRIBUTING.md`.
The frame keeps 1 : Φ on a corner pull, Shift frees it (D4); arrows nudge, Esc hides it with a "Show the frame" button. The readout shows screen px per CSS px (I1).
`node tools/validate.mjs` runs phi-core without a page and checks 81 powers, every label and every mark to 1e-12 against its own BigInt recomputation; it fails if another script copies the power formula.
Checked headless at 1280 px light and 375 px dark: no console errors, no outside requests; drag, corner pulls, keys, Esc, measuring, loupe, strips, golden overlays, and a hostile page stylesheet.

## This session (S4)
- Split `js/demo.js` into phi-core, overlay and page; overlay styles moved out of the page CSS.
- I8 cleanups done; the ladder bars are on a log scale, and the page says so.
- I5: `stage2` exists and PR #5 targets it. The session pushes only to `claude/festive-maxwell-dtwppt`, not `pc-s4-…`.
- S21 "Measure the golden angle" added to the ledger and the plan (owner's S2 note).

## Known problems
- Spiral and triangle still draw on a freed, non-golden frame (S9).
- The vertical strip runs past the stage bottom (S7).
- `#read` is `aria-live` and speaks on every drag frame.
- Not tried on a real phone or with touch.

## Next
S5 Powers-of-φ scale with a sliding 1 (Sonnet · medium), in `js/overlay.js` with `PhiCore.marks`.
