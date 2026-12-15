# Handoff · Phi Checker (Stage 2)

Updated Dec 15, 2026, at the end of S5 (PR #6, draft into `stage2`, waiting for the owner's merge).

## State
The demo page loads `js/phi-core.js` (exact phi math), `js/overlay.js` (the frame, `PhiOverlay.create`) and `js/demo.js` (temple, dock, measuring, loupe, Φ box, ladder). APIs are in `CONTRIBUTING.md`.
The 1 mark slides along the top edge (left edge of a vertical strip) and snaps to each mark; labels re-index. It is held to powers whose mark lies on that edge. "Show more steps" adds the caption "Powers of φ · 1 at …". The 1 is a focusable slider: [ and ] step it, arrows on the mark itself, Home/End to the ends.
`node tools/validate.mjs` passes. Checked headless at 1280 px and 375 px (mouse and emulated touch): no console errors.

## This session (S5)
- Sliding 1 with snapping, slider keys, drag ghost ring, "Powers of φ" caption.
- I10 done: `#read` is not live; a hidden `#read-sr` status speaks one debounced summary after a drag, key or switch settles.
- I12 partly: 44 px hit areas on `pointer: coarse`, drag tried with emulated touch. Not tried on a real phone, so it stays open.
- The session pushes only to `claude/vigilant-shannon-yg6usz`, not `pc-s5-…`.

## Known problems
- Labels crowd at the short end of an expanded scale.
- At unit 0 the left-edge 1 sits under the corner handle.
- Spiral and triangle still draw on a freed, non-golden frame (S9); the vertical strip runs past the stage bottom (S7).
- No real-phone test yet.

## Next
S6 Opacity slider and Extend phi marks (Sonnet · medium).
