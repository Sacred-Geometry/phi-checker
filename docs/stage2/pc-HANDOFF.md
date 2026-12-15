# Handoff · Phi Checker (Stage 2)

Updated Dec 15, 2026, at the end of S3 (PR #2, merged into `stage2`).

## State
The settled S1 demo page is in the repo as `index.html`, `css/phi-checker.css` and `js/demo.js` (the artifact's script kept as one file). It has the frame, powers of φ, opacity, extended marks, strip shapes, golden circles, triangles and spiral, click-to-measure with snapping, and the loupe, over a drawn temple front. Checked headless at 1280 px and 375 px, light and dark: no console errors, no outside requests.
`node tools/validate.mjs` (and the `validate` CI job) fails on any outside request, bad outside links, dead ids, dark-mode variable gaps, British spelling and "proved" claims, and recomputes 25 powers of Φ to 1e-12.
Session commands are in `.claude/commands/`; `docs/BUILD-PLAN.md` and `docs/HANDOFF.md` point here. Branch `stage2` exists (created from `main`). Pages is not on yet (owner turns on main / root).

## This session (S3)
- Scaffold: LICENSE, README, CONTRIBUTING, unpack-zip workflow, validator and CI, Stage 2 notes.
- S2 hero note applied: "Nothing leaves your browser" removed from the hero facts.
- `css/style.css` from golden-section not copied: the page does not use it.
- Outside audits run; validator loopholes (indirect fetch, dynamic import, getElementById) fixed.

## Known problems
- Spiral and triangle overlays still draw on a freed, non-golden frame.
- Small cleanups left for S4: dead `(dx ? 0 : 0)` in `sideMarks`, redundant `S.w * W / PHI * PHI`, tiny ladder bars for negative powers.
- Not tried on a real phone.

## Next
S4 Phi core and the golden-rectangle overlay (Opus · high): split `js/demo.js` into `js/phi-core.js` and `js/overlay.js`. The S2 golden-angle measure feature needs its own step (see the ledger).
