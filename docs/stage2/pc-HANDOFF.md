# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S21 ([PR #12](https://github.com/Sacred-Geometry/phi-checker/pull/12), a draft into `stage2` that the owner still has to merge; S10's [PR #11](https://github.com/Sacred-Geometry/phi-checker/pull/11) is merged there).

## State
The demo page loads `js/phi-core.js`, `js/golden.js`, `js/overlay.js`, `js/measure.js`, `js/magnifier.js`, `js/reach.js` and `js/demo.js`. APIs and state keys are in `CONTRIBUTING.md`.
- Frame, powers of φ, opacity, extended marks, strips with symbol menus, click-to-measure with snapping, golden circles, triangles, spiral, pentagon, magnifier, and where an extension can't draw (S1–S10).
- **Golden-angle overlay (S21):** a figure on the golden field (tool `gangle`): arms 360°/Φ² apart, clockwise arc with arrowhead, optional partner arc 360°/Φ, vertex at center or a corner, turned by a handle on arm 1 (drag, arrows, Home) or a slider, mirror view. It moves and sizes with the frame.
- **Angle tool (S21):** the Measure panel has Points (chain) and Angle (vertex V, arm ends A and B, fourth click restarts, points draggable). It reads the angle between the arms, clockwise and counterclockwise, the gap from 137.5077…° and from the partner 222.4922…° in degrees and percent, and copies as text.
- **I28:** guides for 36°, 72° and 108° at a measured corner (the page's "Guides at 36°, 72° and 108°").
- `PhiCore.againstGolden` and `turnBetween`; the validator checks them, the written-out decimals and the angle tool to 1e-12 / 1e-9.

## This session (S21)
Headless at 1100 px light and 375 px dark: no console errors, no outside requests; a 130° test angle read back as 130.00°; handle drag and keyboard turn work; mode and guides persist. No outside audits (not a milestone).

## Known problems
- The first click after turning measuring on is lost (also on `stage` before S21); see the ledger-sync issue.
- With the vertex at a corner of the field, part of the figure and its labels can fall outside the drawing.
- The turn is whole degrees; "Copy as text" showed no confirmation in headless Chromium (clipboard permission).
- The capture source and the extension still await S12; not tried on a real phone.

## Next
S11 Tolerance note and screen check link (Haiku · low), then S12 (Opus · high).
