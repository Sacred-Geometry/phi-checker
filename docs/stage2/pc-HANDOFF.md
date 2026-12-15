# Handoff · Phi Checker (Stage 2)

Updated Dec 15, 2026, at the end of S6 (PR #7, draft into `stage2`, waiting for the owner's merge).

## State
The demo page loads `js/phi-core.js` (exact phi math), `js/overlay.js` (the frame, `PhiOverlay.create`) and `js/demo.js` (temple, dock, measuring, loupe, Φ box, ladder). APIs are in `CONTRIBUTING.md`.
The 1 mark slides along the measured edge and snaps to each mark. The opacity slider (0 to 100) softens the fill and the labels; ticks, edges and guide lines stay crisp. "Extend phi marks" runs each mark of the measured edges (top, left) on as a dashed guide, square to the edge, across the whole drawing. Both are saved in `localStorage` (`phiChecker.state`) only.
`node tools/validate.mjs` passes. Checked headless at 1280 px: no console errors, state survives a reload.

## This session (S6)
- Opacity covers labels as well as the fill (`op` is now 0 to 100, default 60; an older saved value just reads lighter).
- Extend runs only from the measured edges and spans the container.
- I13: labels are thinned where they would overlap (the 1 first, then nearest powers); every tick stays.
- I14: a 1 handle within 20 px of a corner steps out on a short lead.
- The session pushes only to `claude/relaxed-carson-hohqtn`, not `pc-s6-…`.

## Known problems
- Skipped labels have no hover or focus text yet.
- Spiral and triangle still draw on a freed, non-golden frame (S9); the vertical strip runs past the stage bottom (S7).
- Not checked at 375 px this session; no real-phone test yet (I12 stays open).

## Next
S7 Minimize to a strip with symbol menus (Sonnet · high).
