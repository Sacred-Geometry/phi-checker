# Handoff · Phi Checker (Stage 2)

Updated Dec 16, 2026, at the end of S9 ([PR #10](https://github.com/Sacred-Geometry/phi-checker/pull/10), a draft into `stage2` that the owner still has to merge; S8's PR #9 is merged there).

## State
The demo page loads `js/phi-core.js` (exact phi math, the golden angle, the angles 36°, 72°, 108°), `js/golden.js` (`PhiGolden`: the figures' geometry), `js/overlay.js` (frame, strip, toolbar), `js/measure.js` and `js/demo.js`. The APIs and the state keys are in `CONTRIBUTING.md`.
Golden figures, each from exact data and moving and scaling with the frame:
- circles: rings by Φ outward (0–5) and φ inward (0–6), labeled by power;
- triangle 36°–72°–72° or gnomon 108°–36°–36° with 1–8 nested cuts (a cut leaves the other shape and a smaller copy, × φ);
- spiral: clockwise quarter arcs, the true logarithmic spiral, or both, with a mirror switch and the pole marked;
- pentagon and pentagram with the φ²-nested inner pentagons.
Each has a menu (dock and strip toolbar share one item list through `ov.figureTools()`), a switch to label angles and ratios, and snap targets. They are drawn on the golden field: the frame, the largest golden rectangle inside a freed frame, or a golden cell hanging off a strip's measured edge; a dashed outline names it (I7, I19). Measure now also gives the nearest of 36°, 72°, 108° for each corner (I24). `node tools/validate.mjs` checks every figure to 1e-9. Headless at 1100 px and 375 px, light and dark: no console errors, no outside requests.

## This session (S9)
New `js/golden.js`; overlay figures rewritten on it; dock buttons for circles, triangles, spiral and the new pentagon now open menus (a click no longer toggles at once); portrait frames fixed for the spiral; I7, I19, I24 resolved. No outside audits: S9 is not a milestone.

## Known problems
- On touch, a tap handed to the 1 handle can still slide the 1 if the finger moves.
- Not tried on a real phone (I12). With every figure on, the labels crowd; turn labels off in a menu.
- The 36°, 72° and 108° are listed in the results but not drawn as guides at a corner, as the golden angle is.

## Next
S10 Magnifier: on the cursor or beside it (Sonnet · medium). Then S21, the golden-angle overlay that moves and turns with the frame.
