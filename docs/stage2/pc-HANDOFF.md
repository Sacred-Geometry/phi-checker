# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S10 ([PR #11](https://github.com/Sacred-Geometry/phi-checker/pull/11), a draft into `stage2` that the owner still has to merge; S9's [PR #10](https://github.com/Sacred-Geometry/phi-checker/pull/10) is merged there).

## State
The demo page loads `js/phi-core.js`, `js/golden.js`, `js/overlay.js`, `js/measure.js`, `js/magnifier.js`, `js/reach.js` and `js/demo.js`. The APIs and the state keys are in `CONTRIBUTING.md`.
- Frame, powers of φ, opacity and extended marks, strips with symbol menus, click-to-measure with snapping, golden circles, triangles, spiral and pentagon (S1–S9).
- Magnifier (S10): `PhiMagnifier`, a 168 px round loupe with a fixed-width crosshair, 2×, 3×, 5×, 8×, 10×, 13×, on the cursor or beside it (flips at edges), + and − keys, Alt and the wheel. Two sources: `drawingSource` (the demo: the page's drawing plus a copy of the frame) and `captureSource` (a picture of the screen for the extension and desktop app; `release()` drops it when the magnifier goes off). A keyboard measuring cursor takes the loupe with it.
- Where an extension can't draw (I3): `PhiReach.cantDraw(url)` names the address kinds and says where the desktop app takes over; the page's "get" section says it too.
`node tools/validate.mjs` also checks the zoom list and 13 blocked and 5 open addresses. Headless at 1100 px and 375 px, light and dark: no console errors, no outside requests; the lens is exactly 168 px and the magnification equals the chosen zoom; the capture source magnified a known pixel correctly.

## This session (S10)
Loupe moved out of `js/demo.js` into `js/magnifier.js` (it had a scaled crosshair and a 2 px border that made the true zoom 2% low; both fixed); new `js/reach.js`; validator and CONTRIBUTING updated. No outside audits: S10 is not a milestone.

## Known problems
- The capture source is tested with a canvas only; real `tabs.captureVisibleTab` pictures, their `scale` and the tab's zoom come in S12.
- S12 must call `PhiReach.cantDraw(tab.url)` before injecting, and show its `message`.
- On touch the loupe shows only while a finger is down on the drawing; not tried on a real phone (I12).
- Turning the magnifier on from a menu shows nothing until the pointer or keyboard cursor moves over the drawing.

## Next
S21, the golden-angle overlay that moves and turns with the frame, or S11 Tolerance note and screen check link (Haiku · low), as the ledger orders.
