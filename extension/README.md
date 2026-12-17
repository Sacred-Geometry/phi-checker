# Phi Checker · browser extension

The golden frame, the powers-of-φ scale, measuring clicks and the magnifier on any web page. One folder serves Chromium browsers (Chrome, Edge, Brave) and Firefox. It runs the same core files as the demo page (`js/` here is a byte-for-byte copy of the repo's `js/`, checked by `tools/validate.mjs`).

## Install

Browsers don't install extensions straight from a website. Until Phi Checker is listed in the stores, install it by hand:

**Chrome, Edge, Brave and other Chromium browsers**

1. Download the zip from the [latest release](https://github.com/Sacred-Geometry/phi-checker/releases/latest) (or the Download button on the [Phi Checker page](https://sacred-geometry.github.io/phi-checker/#get)) and unzip it into a folder you will keep (the browser loads it from there each time it starts).
2. Open the extensions page (`chrome://extensions`, `edge://extensions` or `brave://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Pin Phi Checker to the toolbar if you like.

The browser may remind you now and then that a developer-mode extension is on. Once the store listing is up, install from the store instead and remove this copy.

**Firefox**

Firefox installs only extensions signed by Mozilla, even from a file. Until the signed version is listed on addons.mozilla.org, you can try it for one session:

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and choose `manifest.json` in the unzipped folder (or the zip itself).

A temporary add-on is removed when Firefox closes.

## Use

**Start here:** (1) place the frame: drag it over what you want to measure and pull a corner or an edge to size it; (2) slide the 1: drag the blue **1** along the top or left edge, and the marks re-label … φ², φ, 1, Φ, Φ² … so you read each length against it; (3) measure: press Click to measure, click two points, press Measure, and read the length as a ratio to the 1, the nearest power of Φ and the gap from it in percent. The demo page has the same three steps with a short clip.

- Click the Phi Checker button, or press **Alt+Shift+P**. Click or press again to hide it; **Esc** with the frame focused hides it too.
- Drag the frame to move it; pull a corner or any edge to size it (Shift frees the golden shape; Shape → Free strip puts a strip at any angle by its two ends; with the frame focused, **E** picks an edge and the arrow keys pull it). The frame's corner toolbar has a grip at its head (drag it to move the toolbar by itself, click it to put it back), then Size and screen, Click to measure, the Magnifier and Minimize. **M** turns the frame into a strip; a strip's toolbar starts with a grip: drag it to move the toolbar by itself, so the strip can run the full screen (the Size menu docks it again), click it (or press Enter) to stand the strip upright or lay it flat, Shift and the arrow keys move the toolbar. The frame's toolbar has a Show all tools button for every tool.
- **Measure:** click points on the page. Clicks snap to the corners and edges of the elements under them and of the frame; Shift sets a free point. The panel gives each length, each ratio, the nearest power of Φ and each corner's angle against the golden angle; **Angle** measures a vertex and two arms. Points stay on the page when it scrolls.
- **Magnifier:** 2× to 13×, on the cursor or beside it; **+** and **−** step it. It takes a picture of the visible tab when it turns on and after a scroll, holds it in memory only, and drops it when it turns off. Under the lens it reads the point in CSS pixels and how many of the picture's pixels make one CSS pixel.
- **Options** (in the browser's extension menu): the shape the frame starts in, opacity, extended marks, colors, measuring mode and guides, the magnifier, and whether to start where you left off.

## Where it can't draw

Browsers keep some pages closed to every extension: settings and built-in pages, other extensions' pages, the extension stores, some built-in PDF viewers and pages made in the browser (`data:`, `blob:`). There Phi Checker says why in a small popup. Local files work after you allow file access in the extension's settings. For these, and for any app or the desktop, the desktop overlay app draws a frame over the whole screen.

## Privacy and permissions

The full statement is on the [privacy page](https://sacred-geometry.github.io/phi-checker/privacy.html).

- **Permissions:** `activeTab` (act on the tab you start it on, only after you click or press the shortcut) and `scripting` (put its own scripts there). No host permissions: it can't see any other tab or site.
- No network requests, no remote code, no analytics. The extension pages' content security policy allows only the extension's own scripts and no connections (`connect-src 'none'`).
- Options, and the last frame if you ask for it, are kept in the extension's own storage in this browser (IndexedDB). Nothing is synced or sent.

## Pixels and zoom

Ratios between marks are exact (recomputed, checked to 1e-12). Lengths are in CSS pixels, and a CSS pixel is not a fixed length: browser zoom and the screen's pixel density change it. To check your own screen, use the [Yin Yang Generator's screen check](https://sacred-geometry.github.io/YinYangGenerator/).

## For developers

- `node tools/sync-extension.mjs` copies the shared files from `js/` into `extension/js/` after any change to them.
- `node tools/pack-extension.mjs` writes `dist/phi-checker-extension-<version>.zip` (one zip for both browsers; `dist/` is not committed).
- `node tools/validate.mjs` checks the manifest (permissions, CSP, files) and that no file makes a network request.
- The background is one file that Chromium runs as a module service worker and Firefox as a module background script (Chromium 121+, Firefox 121+).
