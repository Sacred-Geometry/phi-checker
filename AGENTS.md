# AGENTS.md · phi-checker

Canonical notes for any coding agent. Claude Code reads them through CLAUDE.md. Keep this file short; `/end-session` updates it only when something durable changes. The day-to-day state lives in `docs/HANDOFF.md` (added in the scaffold step).

## Project

**Phi Checker · Golden Calipers**: an overlay that measures anything on screen in powers of the golden ratio, for design, architecture and any precision work. By Giacomo Aureo.
Planned live address: https://sacred-geometry.github.io/phi-checker/ (GitHub Pages, `main`, root, from this repo), plus a browser extension, an offline web app and a desktop overlay app, all built from this repo.

Part of the Sacred Geometry pages with [Golden Section](https://github.com/Sacred-Geometry/golden-section), [Golden Angle](https://github.com/Sacred-Geometry/golden-angle), [Nine Square](https://github.com/Sacred-Geometry/nine-square), [Forms](https://github.com/Sacred-Geometry/forms) and the [Yin Yang Generator](https://github.com/Sacred-Geometry/YinYangGenerator). It grows out of the golden-ratio calipers on those pages (`js/calipers.js` in golden-angle, the Yin Yang Generator's measure tool), in a new shape: a frame, not hand calipers.

## The instrument

- **Default:** a golden rectangle with Φ and φ labels on all four edges. Drag to move; pull a corner to expand or reduce it (the golden shape is kept unless the ledger decides otherwise).
- **Powers of φ:** the default shows φ, 1, Φ; it expands to more steps, labeled "Powers of φ". Slide the 1 mark left or right (up or down on a vertical edge) and the labels re-index along … φ², φ, 1, Φ, Φ², Φ³ …
- **Opacity slider** to see through to what is under it, and **Extend phi marks**: guide lines run on from each mark, perpendicular to the measured edge.
- **Minimize** to a long narrow strip, horizontal or vertical. Labels and features condense to symbols; hover or focus shows their text, a click opens a small menu of options and switches.
- **Click to measure:** snap to what is clicked where the page allows, else a free click; click again for the next point, and so on; **Measure** then gives each distance, each ratio, the nearest power of Φ and the gap.
- **Golden overlays:** concentric golden circles adding rings by Φ outward and φ inward, golden triangles and gnomons, golden spirals, the pentagram.
- **Magnifier:** on the cursor or just off it, with an easy list to step the magnification up and down (2×, 3×, 5×, 8×, 10×, 13×).
- **Where it runs:** the demo page (online, and offline as an installable web app), a browser extension for any web page (Chromium browsers and Firefox, from one Manifest V3 folder), and a desktop overlay app for any app or the desktop (a transparent, always-on-top, click-through window on Windows, macOS and Linux). Download and Install buttons on the page; until the stores list the extension, the download is a zip with load-unpacked steps.
- A dedicated explanation and demo page in the golden-section page shell, reusing the Φ and φ introduction from the other pages.

## Constraints

- **Free, with no signup, no ads, no tracking and no third-party calls**: no analytics, no CDN fonts or scripts, no remote code in the extension. Nothing the tool sees leaves the browser. The validator should fail on any outside request.
- **Exact phi math.** Powers come from Φⁿ = (Lₙ + Fₙ√5)/2 (Lucas and Fibonacci numbers), φ = 1/Φ = Φ − 1; keep exact text in the data and compute decimals from it. Say "recomputed" or "checked to 1e-12" for floating point, never "proved".
- **Browser zoom and screens vary.** Ratios between marks are exact, but a CSS pixel is not a fixed physical length: browser zoom, the device pixel ratio and the display change it. Say so on the page and in the tool, show the zoom the tool sees, and link the Yin Yang Generator's screen check for verifying tolerance.
- An extension can't draw on browser settings or store pages, some built-in PDF viewers, or outside the browser; say so when the tool can't start, and point to the desktop app for the rest.
- The extension asks for the fewest permissions that work (`activeTab`, `scripting`), has a strict content security policy, and runs the same core files as the page. So does the desktop app, which makes no network requests (no auto-updater unless the owner asks) and reads the screen only when the magnifier is on.

## Look for enhancements

**Standing instruction:** all along the design and development, look for enhancements to the instrument and the page: precision, grace, ease of use, keyboard and screen-reader access, speed on a phone, clarity of wording. Note each one in the session's `ledger-sync` block (`newIssues`) or in the PR description, even when it is out of the step's scope. Aim for an elegant, graceful, exquisite precision instrument: fine hairlines, engraved-style labels, calm motion, nothing that hides what is being measured.

## House style (shared with the other Sacred Geometry pages)

- Author: **Giacomo Aureo**, in the footer only ("By Giacomo Aureo").
- Capital **Φ = 1.618…** (golden ratio), small **φ = 0.618…** (= 1/Φ). In code, `PHI` is Φ. The Φ and φ box opens by saying that phi is the 21st letter of the Greek alphabet.
- American spelling (*center*, *color*, *gray*, *labeled*). System font stacks only.
- Links that leave the page open in a new tab (`target="_blank" rel="noopener"`); in-page anchors don't.
- No absolute claims. Outside sources are reported as the source's claim.
- Circles, arcs and spirals are drawn clockwise; a mirror view turns the other way.
- A page with a hero animation gets a "↻ Replay" button for it.
- Symmetric figures show the top-right portion and say the other side is its mirror image.

## Ground rules

- **Logo and tab icon (22 Dec 2026).** `favicon.svg`, `favicon.png` and `apple-touch-icon.png` are one drawing: the golden frame with its section mark drawn as Φ, on bronze. The page shows `favicon.svg` beside its name. All the Sacred Geometry logos are one family drawn by `tools/make-icons.py` in the golden-section repo (`python3 tools/make-icons.py phi-checker ../phi-checker`); change them there, not by hand. It also writes `icons/`, `extension/icons/` and `desktop/src-tauri/icons/`, so the web app, the extension and the desktop app carry the same mark; bump `CACHE` in `sw.js` after a change.
- No build step. Static HTML, CSS and JavaScript served from the root of `main`. A library only if vendored into the repo (no CDN calls, unlike the other pages).
- Content and exact values live in data files; document every data format in `CONTRIBUTING.md`.
- Fast and readable on a 375 px phone and in dark mode; every control works from the keyboard.
- `extension/js/` and `desktop/app/js/` hold byte-for-byte copies of the shared core files: after changing any of them, run `node tools/sync-extension.mjs` (the validator fails when they differ).
- The desktop app (`desktop/`, Tauri) is the one part with a build, and only in CI (`.github/workflows/desktop.yml`); it makes no network requests and has no updater. A new Rust crate goes into `DESKTOP_CRATES` in `tools/validate.mjs` only after it is read for network use.
- Search large files and read only the ranges you need.
- The repo is public and open source: no personal information in files, commit messages, branch names or PRs.

## Session loop

The owner plans work in a private ledger (the Stage 2 ledger, project key `pc`). Its link is at the top of every brief. One step is one session and one pull request into `main`.

- **Start:** the owner pastes `Ledger: <link>`, `/start-session S<n>` and a brief.
- **End:** `/end-session` rewrites `docs/HANDOFF.md` and prints a `ledger-sync` JSON block with `"project": "pc"`.
- **Private steps:** read them in the ledger (`db_get` on `pc-items/S<n>`). Nothing private goes into this repo.
- The session commands are in `.claude/commands/`. `docs/BUILD-PLAN.md` and `docs/HANDOFF.md` point to the Stage 2 files `docs/stage2/pc-PLAN.md` and `docs/stage2/pc-HANDOFF.md`.

## Outside audits

Outside audits from NVIDIA and the OpenRouter free tier are set up for this environment. Run them at milestones and before a release, not every session. Check each note against the code, fix what holds up, and list dismissed notes with a one-line reason. Send no private ledger content to them.

## Model and effort

The owner sets these before pasting the brief. Opus 5.5 · high: the overlay core, measuring and the extension. Sonnet 5.5 · medium: most features. Haiku 5.5 · low: docs and small text changes.

## Stage 2 · 3D pages

The 3D pages (Platonic Solids, Torus, Human Body, Cosmic Planes) are planned in a second private ledger. For any Stage 2 step, read `docs/stage2/AGENTS-3D.md` first; where it differs for a 3D page, it wins.
