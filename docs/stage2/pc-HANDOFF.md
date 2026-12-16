# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S8 ([PR #9](https://github.com/Sacred-Geometry/phi-checker/pull/9), a draft into `stage2` that the owner still has to merge).

## State
The demo page loads `js/phi-core.js` (exact phi math and the golden angle), `js/overlay.js` (frame, strip, toolbar), `js/measure.js` (`PhiMeasure`: snapping, results, copy text, drawing) and `js/demo.js`. The APIs are in `CONTRIBUTING.md`.
Measure mode: click point after point, a chain. Each click snaps to the temple's corners and edges and to the frame's corners, edges, marks and golden circles; Shift gives a free point. A preview shows where the next click lands. Measure lists:
- each length, also in units of the 1;
- each neighbor ratio, with the nearest power of Φ and the gap;
- each corner's angle against the golden angle, which is drawn dashed at each corner.

Copy as text uses the clipboard, or a selected text box where the browser blocks it. From the keyboard: arrows, Enter, Shift+Enter, N, Backspace. `node tools/validate.mjs` passes and checks the golden angle and a golden chain. Headless checks at 1280 px and on a 375 px phone, light and dark: no console errors and no outside requests.

## This session (S8)
- Measure mode with snapping, results and copying, as above. Measured points are not saved.
- Overlay: added `snapTargets()` and `partAt()`. I21 fixed: focus stays on an edge reader or the 1 mark when the frame is redrawn.
- I6, measure half: the golden angle at each measured corner. The overlay that moves and turns with the frame is left for S21.
- Fixed: clicks on the frame's handles and toolbar while measuring, and taps on a phone that touch adjustment handed to the frame.
- No outside audits: S8 is not a milestone.

## Known problems
- Triangles and spiral need the golden rectangle and still draw on a freed frame (S9).
- On touch, a tap handed to the 1 handle can still slide the 1 if the finger moves.
- Not tried on a real phone (I12).

## Next
S9 Golden circles, triangles and spirals (Sonnet · high). In S12 the extension calls `PhiMeasure.pageTargets` for element boxes.
