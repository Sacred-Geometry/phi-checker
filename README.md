# Phi Checker · Golden Calipers

An overlay that measures anything on screen in powers of the golden ratio, for design, architecture and any precision work. A golden frame, marked Φ and φ on all four edges, that you lay over a drawing, a photo, a web page or any app.

Planned live address: https://sacred-geometry.github.io/phi-checker/ (GitHub Pages, `main`, root).

Free, no signup, no ads, no tracking and no third-party calls: no analytics, no CDN fonts or scripts. Nothing the tool sees leaves the browser.

By Giacomo Aureo. Part of the Sacred Geometry pages with [Golden Section](https://github.com/Sacred-Geometry/golden-section), [Golden Angle](https://github.com/Sacred-Geometry/golden-angle), [Nine Square](https://github.com/Sacred-Geometry/nine-square), [Forms](https://github.com/Sacred-Geometry/forms) and the [Yin Yang Generator](https://github.com/Sacred-Geometry/YinYangGenerator).

## What is here

- `index.html`, `css/`, `js/`: the explanation and demo page, with the instrument drawn over a temple front. Static files, no build step.
- `tools/validate.mjs`: checks the page and fails on any outside request. It runs on every push and pull request.
- `extension/`: the browser extension, one Manifest V3 folder for Chromium browsers (Chrome, Edge, Brave) and Firefox, running the same core files. It asks only for `activeTab` and `scripting`. Until the stores list it, install it by hand: see [extension/README.md](extension/README.md).
- `desktop/`: the desktop overlay app for Windows, macOS and Linux, a transparent, always-on-top window that lets clicks through to the apps underneath except on the frame. It runs the same core files and makes no network requests. Installers come from the Releases page: see [desktop/README.md](desktop/README.md).
- An offline web app: the page installs from the browser and opens with no connection (service worker, `sw.js`), and measures screenshots or photos dropped in.

## Run it

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. Check it with:

```bash
node tools/validate.mjs
```

## Notation

Capital Φ = (1 + √5) / 2 = 1.618…; small φ = 1 / Φ = Φ − 1 = 0.618…. Powers come from the exact form Φⁿ = (Lₙ + Fₙ√5) / 2 (Lucas and Fibonacci numbers) and are recomputed in floating point, checked to 1e-12. Ratios between marks are exact; a CSS pixel is not a fixed physical length, because browser zoom, the device pixel ratio and the display change it.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under the [MIT License](LICENSE).
