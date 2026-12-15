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
- a power of Φ in `js/demo.js` that differs from its exact form (Lₙ + Fₙ√5) / 2 or from Φⁿ by more than 1e-12.

## House style

- American spelling, system font stacks only, capital Φ = 1.618… and small φ = 0.618….
- Links that leave the page open in a new tab (`target="_blank" rel="noopener"`).
- No absolute claims; outside sources are reported as the source's claim.
- Circles, arcs and spirals turn clockwise; a mirror view turns the other way.
- Fast and readable on a 375 px phone and in dark mode; every control works from the keyboard.
- The repo is public: no personal information in files, commit messages, branch names or pull requests.

## Data formats

The page has no data files yet. Content and exact values will live in `data/*.json`, and each format will be documented here when its file is added (the exact powers of Φ in S4, the feature list and the page text as they move out of the script).

The one stored format today is the demo's own state, kept in the browser's `localStorage` only under the key `phiChecker.state`, as JSON: `x`, `y`, `w`, `h` (the frame's position and size as fractions of the stage; `h` is 0 while the frame is golden), `unit` (the power of Φ the 1 mark sits at, −6 to 6), `shape` (`frame`, `h` or `v`), `op` (fill opacity, 0 to 60), `ext`, `more`, `free`, `circles`, `tri`, `spiral` (switches), `zoom` (2, 3, 5, 8, 10 or 13) and `at` (`on` or `off`, where the loupe sits). It never leaves the browser.

## Uploading a zip

A zip placed in the root of `main` is unpacked into the repo by `.github/workflows/unpack-zip.yml`, which removes the zip afterward.
