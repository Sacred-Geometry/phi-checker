# Contributing · Phi Checker

Static HTML, CSS and JavaScript served from the root of `main`. There is no build step and no dependency. A library may be added only if it is vendored into the repo; nothing loads from a CDN.

## Run and check

```bash
python3 -m http.server 8000
```

```bash
node tools/validate.mjs
```

The validator also runs on every push and pull request. It fails on:

- any outside request: an outside `<link>`, `<script>`, `<img>`, `<iframe>`, CSS `url()` or `@import`, or a network API (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`). A file that only reads this site's own files with `fetch` is listed in `LOCAL_FETCH_OK` in `tools/validate.mjs`;
- an outside link that lacks `target="_blank" rel="noopener"`;
- a duplicate id, a dead in-page anchor, or an id the script uses that the page does not have;
- a color variable that dark mode sets but the default does not (or the reverse), or one used but never defined;
- British spelling, or the words "proved" or "proof of" (say "recomputed" or "checked to 1e-12");
- a power of Φ, an exact text, a label or a mark from `js/phi-core.js` that differs from the exact form (Lₙ + Fₙ√5) / 2, worked out again in BigInt, or from Φⁿ, by more than 1e-12; a golden angle other than 180(3 − √5)° = 360°/Φ² (and its partner 180(√5 − 1)°), to 1e-12; snapping or results from `js/measure.js` that miss on a chain laid out exactly golden; and any other script that computes powers of Φ itself instead of calling `PhiCore`.

## House style

- American spelling, system font stacks only, capital Φ = 1.618… and small φ = 0.618….
- Links that leave the page open in a new tab (`target="_blank" rel="noopener"`).
- No absolute claims; outside sources are reported as the source's claim.
- Circles, arcs and spirals turn clockwise; a mirror view turns the other way.
- Fast and readable on a 375 px phone and in dark mode; every control works from the keyboard.
- The repo is public: no personal information in files, commit messages, branch names or pull requests.

## Scripts

The page loads four classic scripts, in this order. The extension and the desktop app will load the first three as they are.

- `js/phi-core.js` sets `PhiCore`: pure functions, no DOM and no state. `lucasFib(n)` gives the exact Lucas and Fibonacci numbers `{ L, F }` as BigInt for any integer n; `value(n)` is Φⁿ as a number (negative powers as 1/Φ^|n|, which keeps full precision); `exactText(n)` is the text `(Lₙ + Fₙ√5) / 2` with a typographic minus; `label(n)` gives … `φ²`, `φ`, `1`, `Φ`, `Φ²` …; `spoken(n)` the same for screen readers; `power(n)` all of these at once; `nearest(r)` the nearest power of Φ to a ratio r > 0 on the multiplicative scale, with `gap` = r/Φⁿ − 1 and `gapPercent` (null for a ratio that is not a finite positive number); `marks(u, len, lo, hi, minPx)` the marks `{ n, d, label }` at d = u·Φⁿ that fit on an edge of length len; `goldenAngle()` the golden angle `{ deg, rad, text, partner }`: 360°/Φ² = 180(3 − √5)° = 137.5077…°, and its partner 360°/Φ = 180(√5 − 1)° = 222.4922…°, the two arcs that cut a full turn in the ratio Φ (decimals worked out from φ² and φ). It also gives `PHI` (Φ) and `phi` (φ). Under Node it is also `module.exports`.
- `js/overlay.js` sets `PhiOverlay`. `PhiOverlay.create({ container, state, size, fixed, tools, onRender, onCommit, onHide, onShow })` draws the frame in a closed shadow root over `container` and returns `get`, `set`, `render`, `show`, `hide`, `visible`, `focus`, `frame`, `unitPx`, `passBody` (let clicks on the frame's body fall through, for measuring), `snapTargets()` (what a measuring click may snap to, in the container's px: the frame's corners and edges, the golden cut, every mark as a point labeled like "Φ mark, top edge", and the golden circles), `partAt(x, y)` (which part of the overlay is under a point in client px: `"ui"` for the toolbar or a menu, a handle such as `"one"` or `"se"`, or null), `snapshot` (a styled copy of the drawing, for a loupe), `refreshTools` (redraw the toolbar's states after the host changed something), `toggleStrip` and `destroy`. The keys it keeps are in `PhiOverlay.DEFAULTS`; the 1 mark sits between `PhiOverlay.UNIT_MIN` and `UNIT_MAX`, and is held to the powers whose mark lies on the primary edge (top of a frame or horizontal strip, left of a vertical strip), so it snaps from mark to mark along that edge. The 1 mark is a focusable slider: [ and ] (or the arrow keys on the mark itself) step it. On a touch screen (`pointer: coarse`) the handles and toolbar buttons get finger-sized hit areas.
  - **Strip and toolbar.** A strip (`shape` `h` or `v`) is its measured length plus a toolbar at its end. The toolbar is one row of symbol buttons with a single tab stop (arrow keys, Home and End move along it): Φ (Powers of φ), φ (Size and screen: frame or strip size, ratio, the 1 in px, screen px per CSS px, the shape, and a link to the screen check), ◐ (Opacity and marks: Solid and See-through presets, the slider, Extend phi marks), ⊕ (measure, from the host), ◎ (golden circles), △ (golden triangles), ꩜ (golden spiral), 🔍 (magnifier, from the host) and a button back to the golden frame. Each button is named for screen readers (with ", on" when its switch is on), shows its name on hover or focus, and opens a small menu of options and switches; Escape closes the menu and returns to the button, and Escape on the toolbar hides the frame. The toolbar wraps to 2 or 3 lines when the container is short, and the strip's length is held to what fits, so a strip and its toolbar always stay whole inside the container. A frame wide and tall enough shows a small two-button toolbar in its top right corner (Size and screen, Minimize). The M key minimizes the frame to a horizontal strip and brings it back.
  - **`tools`.** The host adds its own tools as `{ measure, loupe }` (the extension will fill them in S8 and S10), each `{ name, icon, on(), items }`. An item is `{ t: "switch", label, get(), set(v) }`, `{ t: "range", label, min, max, get(), set(v), text(v) }`, `{ t: "chips", label, opts: [[value, text], …], get(), set(v) }` (one choice, `aria-pressed`), `{ t: "acts", opts: [[text, run, aria-label], …] }` (buttons), `{ t: "note", text }`, `{ t: "read", lines() }` or `{ t: "link", text, href }` (opens in a new tab); any item may carry `when()` to show or hide itself. Call `refreshTools()` when the host changes something the items read.
  - **Marks you can read.** Every tick, labeled or skipped, names itself on hover in a small tip. Each edge also has one tab stop, a reader: the arrow keys step through the edge's marks, showing each tip and speaking it in a polite live region. A reader or the 1 mark that has focus keeps it when the frame is drawn again (on a resize, say).
- `js/measure.js` sets `PhiMeasure`, for measuring a chain of points; it draws nothing on its own and keeps no state. `snap(p, targets, opts)` gives the point a click at `p = [x, y]` keeps: `{ x, y, kind, label }`, where `kind` is `corner` (a target point within 12 px), `edge` (the nearest point of a segment or circle within 8 px) or `free`; `opts` is `{ off, corner, edge }` (`off` for Shift: no snapping; the reach in px, larger on a touch screen). Targets are `{ points: [{ x, y, label }], segs: [{ x1, y1, x2, y2, label }], circles: [{ cx, cy, r, label }] }`. `boxTargets(rects)` makes targets from boxes (a `DOMRect` works), labeled "… corner" and "… edge"; `pageTargets(x, y, skip)` from the boxes of the elements under a click in client px, for the extension. `results(points, { unit })` gives each segment's length (and, given the frame's 1 in px, its length in units of the 1 with the nearest power of Φ), each pair of neighboring segments' ratio (larger ÷ smaller, with `PhiCore.nearest`), and each inner corner's angle with its gap to the golden angle in degrees and percent. `lines(results)` and `text(results)` give the same as text (the second for copying, with the points, a note on CSS pixels and the golden angle's exact form). `draw(g, view)` draws the chain into an SVG group: segments, points (A, B, …, Z, A2, …), the dashed band to the next point, the snap preview (a ring on a corner, a diamond on an edge, a cross for a free point, with its label) and, when `guides` is on, the exact golden angle laid at each inner corner from its first arm. Its classes are `pm-*`; the host styles them.
- `js/demo.js` is the page: the temple front, the dock, measuring, the loupe, the Φ box, the ladder and the feature list. Every shape of the temple is also a snap target. Measuring keys, with the drawing focused: the arrows move a cursor (Shift: 10 px), Enter sets a point (Shift+Enter: a free one), N and Shift+N jump between corners, Backspace undoes.

## Data formats

The page has no data files yet. The exact powers of Φ are not stored: `js/phi-core.js` works them out exactly, in BigInt, for any n, and the validator checks them against its own BigInt recomputation. The feature list and the page text will move to `data/*.json` later, and each format will be documented here when its file is added.

The one stored format today is the demo's own state, kept in the browser's `localStorage` only under the key `phiChecker.state`, as JSON: the overlay's keys `x`, `y`, `w`, `h` (the frame's position and size as fractions of the stage; `h` is 0 while the frame is golden; a frame keeps 24 px inside the stage; a strip and its toolbar stay wholly inside it), `unit` (the power of Φ the 1 mark sits at, −6 to 6), `shape` (`frame`, `h` or `v`), `op` (opacity of the fill and the labels, 0 to 100; the lines are never faded), `ext`, `more`, `free`, `circles`, `tri`, `spiral` (switches; golden circles also draw on a strip, centered on it with the 1's length as their base, while triangles and the spiral need the golden rectangle and bring it back when switched on), `zoom` (2, 3, 5, 8, 10 or 13), `at` (`on` or `off`, where the loupe sits) and `guides` (the golden angle at each corner of a measured chain). Measured points are not stored. It never leaves the browser.

## Uploading a zip

A zip placed in the root of `main` is unpacked into the repo by `.github/workflows/unpack-zip.yml`, which removes the zip afterward.
