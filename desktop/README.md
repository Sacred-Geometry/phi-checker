# Phi Checker · desktop overlay

The golden frame over any app or the desktop: a transparent window that stays on top of the screen and lets every click through to the apps underneath, except on the frame, its toolbar and menus, and the measuring panel. It runs the same core files as the demo page and the browser extension (`app/js/` is a byte-for-byte copy of the repo's `js/`, checked by `tools/validate.mjs`). Built with [Tauri](https://tauri.app/), which uses the system's own web view, so a download is a few MB.

## Install

Download the installer for your system from the repository's Releases page, and check it against `SHA256SUMS.txt` there if you like (`sha256sum <file>` on Linux, `shasum -a 256 <file>` on macOS, `Get-FileHash <file>` in PowerShell on Windows).

- **Windows 10 and 11:** `phi-checker-windows-setup.exe` (or `phi-checker-windows.msi`). It needs Microsoft Edge WebView2, which Windows 11 and current Windows 10 already have. On a system without it, the installer (not the app) downloads Microsoft's WebView2 runtime once, from Microsoft, while it installs (decision D9: this keeps the installer a few MB instead of about 130 MB more). Phi Checker sends nothing with that download.
- **macOS 10.15 or later** (Apple silicon and Intel in one app): open `phi-checker-macos.dmg` and drag Phi Checker to Applications.
- **Linux:** `phi-checker-linux.deb` (Debian, Ubuntu), `phi-checker-linux.rpm` (Fedora, openSUSE) or `phi-checker-linux.AppImage` (any distribution: make it executable with `chmod +x`, then run it). It needs WebKitGTK 4.1, which the `.deb` and `.rpm` pull in.

### If the system warns that the app is not signed (I4)

Signing needs a paid certificate on Windows and an Apple Developer account on macOS. The release workflow signs each build as soon as those are set up; until then a build may be unsigned, and the system says so the first time it starts. The app is the same either way: its source is this folder, and the release builds come from this repository's own workflow (`.github/workflows/desktop.yml`).

- **Windows** (SmartScreen, "Windows protected your PC"): click **More info**, then **Run anyway**.
- **macOS** ("Phi Checker can't be opened because Apple cannot check it" or "is from an unidentified developer"): click **Done** (or **Cancel**), open **System Settings › Privacy & Security**, scroll to the message about Phi Checker and click **Open Anyway**, then confirm. On macOS 14 and earlier, Control-click the app in Applications and choose **Open** instead.
- **Linux:** packages are not signed by the system; check the checksum.

## Use

**Start here:** (1) place the frame: drag it over what you want to measure and pull a corner or an edge to size it; (2) slide the 1: drag the blue **1** along the top or left edge, and the marks re-label … φ², φ, 1, Φ, Φ² … so you read each length against it; (3) measure: press Click to measure, click two points anywhere on the screen, press Measure, and read the length as a ratio to the 1, the nearest power of Φ and the gap from it in percent. The first time the app starts, a short note says the same.

- **Alt+Shift+G** shows and hides the overlay (on the monitor the cursor is on). So does the tray icon (the menu bar on macOS); its menu also opens the privacy page in your browser (the app itself makes no request) and quits. The extension's Alt+Shift+P is left alone, so both can run.
- Drag the frame to move it; pull a corner or any edge to size it (Shift frees the golden shape; Shape → Free strip puts a strip at any angle by its two ends; **E** then the arrow keys pull an edge from the keyboard). The corner toolbar has a grip to move the toolbar by itself, then Size and screen, Click to measure, the Magnifier, Show all tools and Minimize. A strip's toolbar can be dragged away from the strip by its grip, so the strip can run the full screen. **M** turns the frame into a strip; the arrow keys move it; **Esc** hides it.
- **Clicks go through** everywhere else: work in the apps underneath as usual. Click the frame again to bring the keys back to it.
- **Measure:** turn on Click to measure, then click point after point anywhere on the screen. While measuring, the overlay takes every click (the apps underneath don't get them) until you press **Done** or **Esc**. Clicks snap to the frame's corners, edges, marks and circles; elsewhere a point is free, because the overlay can't read other apps' layout. Shift sets a free point; the arrow keys and Enter measure from the keyboard. Lengths are in screen points (CSS px); ratios don't depend on the display.
- **Magnifier:** 2× to 13×, on the cursor or beside it, anywhere on the screen; **+** and **−** step it. It works on a picture of the screen, taken when it turns on, when you press **R** or **New picture**, and when you come back to the overlay. Taking the picture hides the frame for a moment so the picture shows what is under it.

## Privacy and permissions

- **No network access at all.** The app loads only its own bundled files (the one download is the Windows installer's, above, and only where WebView2 is missing); its content security policy allows no outside address (only the app's own internal channel between the page and the shell). There is no updater, no telemetry and no crash reporting. New versions come from the Releases page when you choose.
- **The screen is read only for the magnifier**, and only at the moments above. The picture stays in memory and is dropped when the magnifier turns off; nothing is written to disk or sent anywhere.
- **macOS asks for Screen Recording permission** the first time the magnifier turns on. Without it the magnifier shows the frame alone; allow it in **System Settings › Privacy & Security › Screen Recording**, then turn the magnifier on again.
- The frame's position, size and settings are kept in the app's own storage on this computer.
- The cursor's position is read about 60 times a second while the overlay is shown, only to decide whether a click is for the frame or for the app underneath.

## Known limits

- **Linux:** the app runs through X11 (XWayland under a Wayland session), where an always-on-top, click-through window and the cursor position work. A Wayland compositor may still keep some panels above it, and the global shortcut may only work while an X11 window has focus; the tray icon always works. The magnifier on Wayland asks the desktop's screenshot portal for permission.
- A taskbar, dock or menu bar may stay above the overlay on some systems.
- Full-screen apps on macOS live in their own space, where the overlay doesn't follow.
- A CSS pixel here is a screen point: the display's scale changes how many device pixels make one. Use the Yin Yang Generator's screen check to verify tolerance on your display.

## Build it yourself

You need [Rust](https://www.rust-lang.org/tools/install), Node.js (for the Tauri command line) and, on Linux, `libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev libssl-dev libpipewire-0.3-dev libgbm-dev libegl-dev libclang-dev`.

```bash
node tools/sync-extension.mjs
```

```bash
cd desktop && npx @tauri-apps/cli@2.13.1 build
```

The installers land in `desktop/src-tauri/target/release/bundle/`. For a quick run without installers, `cargo run` in `desktop/src-tauri`.

## Files

- `app/`: the page the window shows. `index.html`, `desktop.css`, `desktop.js` (click-through, measuring, the magnifier's picture, show and hide), and `js/` (the shared core, copied by `tools/sync-extension.mjs`).
- `src-tauri/`: the shell. `src/main.rs` (the window over the monitor, the cursor follower, the global shortcut, the tray icon, and the `capture` command for the magnifier), `tauri.conf.json` (the window, the CSP, the bundles), `capabilities/main.json` (the page may hear the shell's events and nothing more), `Info.plist` (macOS: no Dock icon, and the Screen Recording reason), and `icons/`.
