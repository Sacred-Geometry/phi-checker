# Phi Checker · Golden Calipers

An overlay that measures anything on screen in powers of the golden ratio, for design, architecture and any precision work. A golden frame, marked Φ and φ on all four edges, that you lay over a drawing, a photo, a web page or any app.

Live: https://sacred-geometry.github.io/phi-checker/ (GitHub Pages, `main`, root).

Free, no signup, no ads, no tracking and no third-party calls: no analytics, no CDN fonts or scripts. Nothing the tool sees leaves your device. The one outside download is on Windows, where the desktop installer (not the app) fetches Microsoft's WebView2 runtime once from Microsoft if the system lacks it (decision D9).

By Giacomo Aureo. Part of the Sacred Geometry pages with [Golden Section](https://github.com/Sacred-Geometry/golden-section), [Golden Angle](https://github.com/Sacred-Geometry/golden-angle), [Nine Square](https://github.com/Sacred-Geometry/nine-square), [Forms](https://github.com/Sacred-Geometry/forms) and the [Yin Yang Generator](https://github.com/Sacred-Geometry/YinYangGenerator).

## Version 1.0

Phi Checker 1.0 is the first release ([changes](CHANGELOG.md)): the demo page (online, and offline as an installable web app), the browser extension (version 1.0) and the desktop overlay (version 1.0.0). Privacy: [what it does and does not do](https://sacred-geometry.github.io/phi-checker/privacy.html). The desktop app's tray menu opens the same page.

![Phi Checker: a golden frame marked Φ and φ, with the words Phi Checker](og-image.png)

## Download

Version 1.0 is being prepared: until its release is published, the release page is empty and the download links below lead nowhere yet. The demo page works today.

- **Demo page:** [sacred-geometry.github.io/phi-checker](https://sacred-geometry.github.io/phi-checker/). Install it from the browser's menu to use it offline.
- **Browser extension:** [the zip from the latest release](https://github.com/Sacred-Geometry/phi-checker/releases/latest/download/phi-checker-extension.zip). Unzip it, open `chrome://extensions` (or `edge://extensions`, `brave://extensions`), turn on Developer mode, and choose Load unpacked. Firefox: open `about:debugging`, choose This Firefox, and Load Temporary Add-on (pick the `manifest.json` in the folder). Store listings are on the way; the zip works until then.
- **Desktop app:** the installer for your system, from the [latest release](https://github.com/Sacred-Geometry/phi-checker/releases/latest):
  - Windows: `phi-checker-windows-setup.exe` (or `phi-checker-windows.msi`); where WebView2 is missing, the installer downloads it from Microsoft once
  - macOS: `phi-checker-macos.dmg` (Apple silicon and Intel)
  - Linux: `phi-checker-linux.AppImage`, `phi-checker-linux.deb` or `phi-checker-linux.rpm`

Check a download against `SHA256SUMS.txt` (the installers) or `SHA256SUMS-extension.txt` (the extension zip) in the same release (`sha256sum` on Linux and macOS, `certutil -hashfile <file> SHA256` on Windows).

**Unsigned builds (decision D8).** The 1.0 installers are not yet signed and notarized with a trusted publisher identity (macOS builds carry only an ad-hoc signature), so the system may warn on first start. Windows: click **More info**, then **Run anyway**. macOS: open **System Settings › Privacy & Security** and click **Open Anyway**. Linux: make the AppImage executable (`chmod +x`). The full steps are in [desktop/README.md](desktop/README.md#if-the-system-warns-that-the-app-is-not-signed-i4).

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
