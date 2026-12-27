# Changelog

Phi Checker · Golden Calipers. Versions: the page and the release share the tag (`v1.4.1`); the extension's manifest says `1.4.1`, the desktop app `1.4.1`.

## 1.4.1 (December 27, 2026)

Notes for the GitHub release: [docs/release-notes/v1.4.1.md](docs/release-notes/v1.4.1.md).

- **Setting the 1 ends measuring by itself.** The second point lays the strip and turns Click to measure off, so there is no Done to press, the next click measures nothing, and the strip can be moved at once. To measure against the new 1, turn Click to measure on again.
- **Page:** the drawing no longer jumps when the measuring controls under it open or close.
- The measuring panel opens on the side that is clear of the strip's toolbar.

## 1.4 (December 27, 2026)

Notes for the GitHub release: [docs/release-notes/v1.4.md](docs/release-notes/v1.4.md).

- **Set the 1 with two points.** In the Powers of φ menu, or **Set the 1** beside Points and Angle while measuring: click both ends of a length and a strip is laid on it with that length as 1. The marks run on by Φ beyond it and by φ back toward the start. The 1 then keeps its length while you move, turn or pull the strip or go back to the frame, so everything else can be read against it. **Let the 1 follow the shape** clears it.
- **Measurements on the drawing.** Click to measure now writes each segment's length beside it as you place points, and the distance to the cursor while you aim. **Measure** adds the length against the 1 with the nearest power of Φ, and each corner's angle. Before, the drawing carried only the names (AB, BC) and the numbers were in the results list, which could be out of sight.
- **Fixed (desktop app):** the measuring panel and the measured lines now lie over the frame, as in the extension, so a strip can't cover the results.
- **Measure brings the results into view**, and they follow the frame: moving the 1 or sizing the frame updates them at once.
- **Reading error.** Measure now gives, beside each length, ratio and angle, how much half a pixel at each point set by hand can change it, and says when the gap from the nearest power of Φ is inside that error. Points snapped to a corner count as exact.
- **How close is close?** The Precision section and the copied text say how often a ratio falls within 1% of a power of Φ by chance (about 1 in 24, evenly on a log scale), so a small gap is read as a measurement and not as evidence of intent.
- **= only when equal.** A measured gap reads "= Φ" only when nothing but floating-point rounding is left; before, anything under 0.005% did.
- **Fixed:** a freed square frame read "= Φ" in the Size and screen menu; it now reads "= 1". On a freed frame the inner line is named "side of the square" when you snap to it, not "golden cut", unless the frame is golden.
- **Fixed:** in the extension, scrolling a panel inside the page now refreshes the magnifier's picture. The extension and desktop app mark a golden pair of arms as the page does.
- **Page:** section links on phones; the Start here steps start folded on a phone, so the drawing is in reach; results sit right under the Measure buttons, and the long help texts fold away.
- **Offline app:** a new version is fetched past the browser's cache, so it can't keep an old copy of a file.

## 1.3 (December 17, 2026)

Notes for the GitHub release: [docs/release-notes/v1.3.md](docs/release-notes/v1.3.md).

- **Free strip** (shape `free`): a strip placed by its two ends, so it lies at any angle, diagonally included. Choose **Free strip (any angle)** under Shape, or hold Shift while pulling an end of a flat or upright strip. Pull either end anywhere; Shift snaps the angle to 15° steps. Move it by its body or the arrow keys (plus and minus resize it about its middle). The marks, the blue 1, the golden figures and the readout ("at −13.9°") turn with it, snap targets for Measure follow the true corners and marks, and its toolbar sits beyond an end or beside the middle, inside the screen. The grip levels it back to flat or upright. New state keys `bx`, `by`; the extension's options page can start in a free strip. The desktop app's pass-through test follows the turned strip (new `contains(x, y, pad)` on the overlay).
- **Flip the scale**: the Powers of φ menu has **Flip the horizontal edges** and **Flip the vertical edges** switches (and the F key on the frame or a toolbar: a strip flips its own direction, a frame both) that start each edge's marks from its other end: the smallest marks from the right of a horizontal edge or the top of a vertical one, instead of the left or bottom. The blue 1 slides, and its arrow keys step, from the flipped end; the mark reader names the end it counts from. New state keys `fliph` and `flipv`; the demo's Reset clears them.
- A small **arrow beside the 1**, just inside the edge, points the way the marks grow; the 1's spoken value says it too ("Larger marks lie toward the right").
- A mark reader's arrow keys now follow the screen: on a right-to-left edge (the bottom edge, or any flipped one) the Left arrow goes on to the next mark and the Right arrow back, as it looks.
- **Start here** (S22): a short numbered card above the demo's tools, in three steps: place the frame (drag it, pull a corner or an edge), slide the 1 and read the marks, then Click to measure, click two points and Measure to read the length as a ratio to the 1, the nearest power of Φ and the gap in percent. **Hide the steps** puts it away and the choice is remembered in this browser only (`phiChecker.startHidden`); **Show the steps** brings it back. The three lines are also in the extension's options page and README, the desktop README and the desktop app's first-run note.
- **Reset** now says "Reset" beside its icon in the demo's tools, and the Start here card has a Reset link under the steps.
- **Short clip** (I73): `media/frame-in-use.mp4` (silent, recorded from the real page by `tools/record-clip.mjs`, with a poster image) plays from a "Watch a short clip" disclosure under the steps; it loads only when played. The service worker leaves range requests (streamed media) to the browser.

- The bars in "One scale, stepping by Φ" are now drawn to scale: a bar's length is its value, so Φ is 1.618 times the 1 bar and each rung is Φ times the one below. They were spaced in equal steps from a shifted baseline (Φ looked 1.2 times the 1), which was not a true log scale either; the text no longer says "log scale".
- A thin line runs on from the end of the 1 bar through every rung, so each bar reads against the unit. New CSS variable `--one` (the 1 bar's share of the longest bar, set from the data by `js/demo.js`).
- Each rung of the scale has one spoken line for screen readers (the power, its value, and how many steps it is above or below the 1); the drawn cells are hidden from them so nothing is read twice.
- The offline cache is `phi-checker-v13`.

## 1.2 (December 16, 2026)

Notes for the GitHub release: [docs/release-notes/v1.2.md](docs/release-notes/v1.2.md).

- The scale no longer stops at Φ⁶ and φ⁶: with more steps on, marks run up to Φ¹⁶ and down to φ¹⁶ either side of the 1, as far as the edge reaches, and the 1 may sit at any of those powers whose mark lies on the edge. `UNIT_MIN` and `UNIT_MAX` are now −16 and 16.
- The frame's compact toolbar ends with a **Show all tools** button: every tool (Powers of φ, Size, Opacity, Click to measure, the golden figures, the Magnifier) lays out in rows beside the grip, with **Show fewer tools** to fold it back. New state key `tbx`.
- A strip's toolbar can be dragged away from the strip's end by its grip, so the strip runs the full width or height of the screen with nothing held back for the toolbar. The strip itself moves by its body or the arrow keys; **Dock the toolbar at the strip's end** in the Size and screen menu puts the toolbar back. New state keys `tdet`, `tx`, `ty`. While it is away it may lie as a row or a column (**Toolbar lies** in the Size and screen menu, state `tori`), and a moved frame toolbar has **Put the toolbar back in its place** in the same menu.
- The offline cache is `phi-checker-v9`.

## 1.1 (December 16, 2026)

Notes for the GitHub release: [docs/release-notes/v1.1.md](docs/release-notes/v1.1.md).

- Corners are drawn as two short marks along the edges, with a transparent target, so nothing covers the start of a mark. The label of a 1 whose handle steps out from a corner now sits beyond the handle, not under it.
- Pull a frame from any side: each edge is a pull zone (a golden frame stays golden, centered across the pull; a freed frame changes only that dimension; Shift frees a golden one). A strip is pulled from either end.
- The frame's toolbar has a grip at its head: drag it to move the toolbar without moving the frame, click it to put the toolbar back. A narrow frame (under 56 px high) no longer loses its toolbar; it sits just beyond the right edge. New state keys `rx` and `ry`; Reset puts the toolbar back.
- From the keyboard, with the frame focused: **E** picks an edge (a strip's end), the arrow keys pull it (Shift: 10 px), **E** again moves on to the next and then ends it, **Esc** stops. The picked edge is outlined.
- On a touch screen each pull zone carries a small grip at its middle.
- The how-to text (the Frame or strip menu, the READMEs, the frame's spoken description) now covers the grip and the edge pulls.

## 1.0 (December 16, 2026)

The first release. Notes for the GitHub release: [docs/release-notes/v1.0.md](docs/release-notes/v1.0.md).

- Demo page and offline web app: the golden frame over a drawn temple front, or over a picture you drop in.
- The instrument: golden rectangle (corners keep it golden, Shift frees them), powers-of-φ scale with a sliding 1, opacity, extended phi marks, strip mode with symbol menus, click to measure with snapping, the golden angle, golden circles, triangles, gnomons, spirals and the pentagram, a magnifier from 2× to 13×.
- Browser extension 1.0 (Manifest V3, Chromium browsers and Firefox; `activeTab` and `scripting` only), as a zip until the stores list it.
- Desktop overlay 1.0.0 for Windows, macOS and Linux (Tauri): transparent, always on top, clicks pass through except on the frame. Unsigned builds (decision D8). On Windows, the installer downloads Microsoft's WebView2 runtime only where it is missing (decision D9).
- Privacy page; a check in the repository fails on any outside request.
- Outside audits (Dec 2026): the service worker clears only its own `phi-checker-` caches, not other Sacred Geometry pages' caches on the shared origin (cache `phi-checker-v5`, then `v6` when the download buttons went live); dark text on gold buttons and pressed chips in the light theme (WCAG AA); the download buttons stay on the release page until `data/install.json` says `"released": true`; clearer wording on signing, precision and manual measuring.
- Release audit: GitHub Actions pinned to commit SHAs, checkouts without kept credentials, one shared release-notes file for both release workflows, extension start failures logged (I64), privacy and README wording for the Windows installer's WebView2 download.
