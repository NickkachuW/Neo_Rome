# Building round 2: brief for a builder agent

You build one part of round 2 into Neo Rome (a single-page three.js r128 city game built from `src/js`). Three
other builders work at the same time in their own clones on other parts, so stay inside your part.

## Ground rules

- Work only in your own clone (path given to you), on the branch it is already on. Read `CLAUDE.md`, `README.md`
  and `docs/ARCHITECTURE.md` there first, then only the files your task touches. Never hand-edit `dist/`.
  `src/js/07-buildings/*` are pieces of one function (buildBuildings) and share its helpers.
- What to build: `tools/city2/audit/r2/README.md` (what each key is, where its drawing code is) and
  `tools/city2/audit/r2/PICKS.md` (what Nicolas chose). The drawings in `tools/city2/audit/r2/proposals/js/` are the
  approved designs: port them faithfully (same layout, colours, details). Do not redesign. If something cannot work
  in the game as drawn, make the smallest change and say so in your report.
- New texture code goes in NEW files under `src/js/04-world/` (add them to `src/js/ORDER` before `materials.js`),
  wrapped in their own scope so their helper names cannot clash with the game's globals. Hook them into
  `makeMaterials()` with as few lines as possible, at one place, so merging with the other builders is easy.
- Deterministic: seed everything from fixed numbers or `hash2()`, never `Math.random`.
- Keep the game's existing texture sizes unless your task says otherwise. Every lit texture also needs its night
  glow (emissive) version, following the existing `glow2()` pattern in `materials.js`.
- Watch the cost: new materials add draw calls (the show city is about 900). Prefer packing several designs into one
  atlas texture and choosing by UV, over one material per design, where the code allows it.
- Do not publish, do not push, do not run git in any other folder. Commit in your clone with clear messages.

## The one browser

Only one headless browser fits on this machine. Every test tool waits for a machine-wide lock, so a command may sit
silent for many minutes while another agent renders: that is normal. Give render commands a 600000 ms timeout and
never kill and retry them in a loop. Render only when you have a real change to look at, and batch your positions.

## Checking your work

- `npm run format`, then `npm run check -- show` (do NOT pass `--accept`; report the summary lines: triangles, draw
  calls, errors).
- Photograph what you changed: `npm run spot -- "x z y yaw pitch time"` (positions as the game's Copy position
  button gives them: x east, z south, y height, yaw 0 east / 1.57 south, pitch negative down, time in hours). Find
  places where your textures appear in the show city (`showcaseCity`) by reading where the code uses them. Look at
  the images with your image-reading tool and judge honestly. Fix what looks broken before you finish.
- Save 3 to 6 of your best after-images as PNG under `tools/city2/audit/r2/after/<your part>/` and commit them.

## Report

What you built (files, functions), how each design is chosen in the city (which buildings or walls get it, how
often), the check numbers (triangles and draw calls before and after), the images you saved with an honest verdict
on each, and anything that does not match the drawing or that you could not do.
