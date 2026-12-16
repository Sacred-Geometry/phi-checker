# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S11 ([PR #13](https://github.com/Sacred-Geometry/phi-checker/pull/13), a draft into `stage2` that the owner still has to merge). Phase 2 (Instruments) is complete.

## State
The demo page loads `js/phi-core.js`, `js/golden.js`, `js/overlay.js`, `js/measure.js`, `js/magnifier.js`, `js/reach.js` and `js/demo.js`. APIs and state keys are in `CONTRIBUTING.md`.
- Frame, powers of φ, opacity, extended marks, strips with symbol menus, click-to-measure with snapping, golden circles, triangles, spiral, pentagon, magnifier, the golden angle and its angle tool (S1–S10, S21).
- **Tolerance note (S11):** the Size and screen box and the Exact ratios section say that browser zoom and the screen's pixel density change a CSS pixel, that a page can't read the zoom alone, and show the device pixels per CSS pixel this window sees. Ratios are exact (recomputed, checked to 1e-12); lengths are relative to the screen. The Yin Yang Generator's screen check is linked in both places.
- Validator (`node tools/validate.mjs`) also checks the screen check link and the zoom wording.

## This session (S11)
- Wording and link above; the validator checks added.
- Milestone audit (NVIDIA and OpenRouter free, public code only): three notes fixed (`??` for snap reach, the magnifier's contenteditable check, `clip-path` on visually hidden text). The rest were dismissed; reasons are in PR #13.
- Headless Chromium at 1280 px light and 375 px dark: no console errors, no outside requests. Magnifier not re-driven after the audit fixes (syntax-checked and loads clean).

## Known problems
- The first click after turning measuring on is lost (carried from S21; see the ledger).
- With the vertex at a corner of the golden field, part of the angle figure can fall outside the drawing.
- Magnifier's live status isn't announced when the loupe appears; the wheel-step timing is unmeasured on a real trackpad.
- The capture source and the extension await S12; not tried on a real phone.

## Next
S12 Browser extension, Manifest V3 (Opus · high). Phase 3 starts there.
