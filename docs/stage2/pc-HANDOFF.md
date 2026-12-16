# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S7 (PR #8, draft into `stage2`, waiting for the owner's merge). Phase 1 (core overlay) is complete.

## State
The demo page loads `js/phi-core.js` (exact phi math), `js/overlay.js` (frame, strip, toolbar; `PhiOverlay.create`) and `js/demo.js` (temple, dock, measuring, loupe, Φ box). APIs are in `CONTRIBUTING.md`.
The frame minimizes (M key, a small button, or the dock's shape menu) to a horizontal or vertical strip with its own toolbar at the end: Φ powers, φ size and screen, ◐ opacity and marks, ⊕ measure, ◎ circles, △ triangles, spiral, magnifier, back to frame. Symbols name themselves on hover or focus and open small menus; one tab stop, arrow keys, Escape. Measure and magnifier come from the host through the `tools` option. Ticks name themselves on hover; each edge has a keyboard reader. `node tools/validate.mjs` passes; headless 1280 px and 375 px, light and dark, no console errors.

## This session (S7)
- Strip toolbar, menus, `tools` option, M key; I9, I11, I16, I17 done.
- Outside audits run (NVIDIA, OpenRouter free); six small fixes, the rest dismissed.
- The φ symbol is Size and screen, Φ is Powers (an interpretation of the brief). Symbols are SVG, not font glyphs.
- Minimizing keeps a freed frame's height; the dock's shape chips no longer reset it.
- The session pushes only to `claude/relaxed-bardeen-y09xui`, not `pc-s7-…`.

## Known problems
- Triangles and spiral need the golden rectangle; switching them on from a strip brings the frame back (S9).
- Spiral and triangle still draw on a freed, non-golden frame (S9).
- Edge readers lose focus if the page resizes while one is focused.
- Not tried on a real phone (I12 open); touch cells are 44 px.

## Next
S8 Click to measure, with snapping (Opus · high). In fixed mode (S12) pass the viewport size through `size()`.
