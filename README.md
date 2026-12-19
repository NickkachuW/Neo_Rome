# Neo Rome

A cyberpunk "Rome never fell" city builder: draw roads and zones on a map, then walk, fly or ride the train through
the 3D city it grows. It runs as a single HTML page (three.js r128), published as a Claude artifact.

## Layout

```
src/shell.html            the page: markup, with placeholders for the style and the scripts
src/style.css             all styling
src/vendor/three-addons.js   three.js post-processing classes (EffectComposer, UnrealBloomPass, ...), unchanged
src/js/ORDER              the order the script files are joined in
src/js/**.js              the game, in about 125 files (see docs/ARCHITECTURE.md)
tools/build.mjs           joins everything into dist/index.html, the page that gets published
tools/format.mjs          formats all source with prettier
tools/test/               the test tools (below)
tests/baseline/           build fingerprints the build check compares against
tests/viewpoints.txt      the viewpoints for the regression sheet
```

The files in `src/js/07-buildings/` are consecutive pieces of one large function (`buildBuildings`), so they share
its local helpers. They only make sense joined; `tools/format.mjs` handles that.

## Setup

Needs Node 18+, Python 3 with Playwright, and Chrome or Chromium.

```
npm install
pip install playwright pillow
```

The test tools use `/usr/bin/google-chrome`; set `CHROME=/path/to/chrome` to use another.

## Everyday commands

| Command | What it does | Time |
|---|---|---|
| `npm run build` | writes `dist/index.html` | 1 s |
| `npm run format` | formats the source | 2 s |
| `npm run check` | builds the showcase city without drawing it (the parts that are not blocks, and the tiles round its spawn point); compares errors, triangles per material, draw calls, collision solids and a geometry hash with `tests/baseline/` | ~1 min |
| `npm run check -- --accept` | accepts the current numbers as the new baseline, after a change you meant to make | ~1 min |
| `npm run spot -- "x z y yaw pitch time"` | renders one or more views, building only the area around the first one | ~70 s |
| `npm run streets` | walks all 909 streets with the game's collision, without drawing: blocked streets, sudden jumps, things standing in the road, columns in the air; lists the ones not yet known (`tests/baseline/streets.json`) | ~3 min |
| `npm run walk -- <who> '<steps>'` | pictures from a walk, through one shared city (start `python3 tools/test/walk_server.py` once); a draft by default, `--full` for the whole view with shadows | ~5 s a picture, `--full` ~15 s |
| `node tools/gpu/build.mjs` | `dist/neo-rome-camera.html`: the same walker as one file for a computer with a graphics card. Open it in Chrome or Edge, choose a folder; jobs go in `jobs/`, pictures come out in `shots/` | |
| `npm run views -- --near "x z y yaw pitch time"` | the fast check: only the views within 300 m of the place you changed, and that place itself, building only that area; repeat `--near` for several places, which render side by side; sheet `test-out/views_fast_sheet.png` | ~2 min |
| `npm run views` | the full set: every view in `tests/viewpoints.txt`, whole city, into a contact sheet, with views that changed since the last run framed in red. Before merging or publishing | ~12 min |
| `npm run views -- tram arcade` | only the views whose names contain these words (`--fast` builds just their areas when they are close together) | |

Up to two browsers run at once on a 16 GB machine (one per 6 GB; `NEO_ROME_BROWSERS=N` to change): spot checks, fast
views and the build check take one each, while the full views, `streets` and the walk server take the machine to
themselves and wait for the others. A fast render leaves out the blocks beyond its area, so it is only ever compared
with the previous fast render.

Positions are pasted exactly as the game's "Copy position" gives them. Test renders use Low graphics and hide the
walk panels; add `--high` or `--ui` to change that. Output goes to `test-out/` (not in git).

## A change, start to finish

1. Edit the files under `src/`.
2. `npm run format`, then `npm run check`. If the numbers changed in the way you meant, `npm run check -- --accept`.
3. `npm run spot -- "<position>"` to look at the place you changed, and `npm run views -- --near "<position>"` for the
   test views round it.
4. Before merging or publishing, the full `npm run views`, and look over the sheet.
5. Commit, and publish `dist/index.html`.
