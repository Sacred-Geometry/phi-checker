# Changelog

Phi Checker · Golden Calipers. Versions: the page and the release share the tag (`v1.1`); the extension's manifest says `1.1`, the desktop app `1.1.0`.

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
