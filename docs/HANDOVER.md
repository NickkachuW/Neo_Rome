# Handover, 18 Dec 2026 (branch `hill-stairs`)

Read this first in a new session, then docs/ARCHITECTURE.md and docs/TODO.md.

## Where things stand
- Branch `hill-stairs` (pushed). NOT merged into `main`; the live page (artifact 127f19d9-4c56-46d2-98e4-0588ff86840c)
  is untouched. Preview artifact: c2acdd85-4e3b-453d-93f9-12fd6aa489a7 ("Neo Rome (hill stairs preview)").
- On the branch:
  - Straight hill stairs: 25-45 % streets are one flight of 17 cm steps (91-level-roads-processional.js, `flight`).
  - Lived-in side on poor hills: plan in 01-map/hill-stairs.js, rooms + pipe kit B in 07-buildings/71-hill-rooms.js,
    one painted sheet in 04-world/hill-mats.js. 594 module spots.
  - Wedges between parting roads closed with stone faces (91, `closeWedges`).
  - Block outlines follow the roads: 01-map/blocks.js `snapToRoads` (0.8 m behind back of pavement), `unstair` in
    polygons.js for cell-traced outlines. Parks and plazas not snapped.
  - Columns over a sunken (level) road stand on stone piers (40-classical-parts.js `column`).
  - Street check rule `straight` (hold W up every stair). Baseline: passable 1, jolt 4, straight 0, inroad 20, floating 2.
- Checks: `npm run format`, `npm run streets` (~4 min), `python3 tools/test/check.py`, `tools/test/craft.py`.
  Only one browser tool at a time (machine-wide lock); kill stray headless_shell if a page "crashes".

## Camera on Nicolas's graphics card
Folder C:\Users\nicwo\Documents\Neo Rome (device tools). Jobs: jobs/<name>.json {"steps":[...],"draft":false};
steps as in tools/test/walk_page.js (pos x z y yaw pitch hour, goto, yaw, pitch, hour, walk, walkto, shot).
Results in shots/<name>/ with done.json. Needs the camera page open and the folder chosen; after a rebuild
(`node tools/gpu/build.mjs`, copy dist/neo-rome-camera.html to the folder) he must reopen it.
The 10 longest hill stairs (foot, facing up): see docs/pipe-kit or rerun hillPlan(); e.g. 2547.4 2900.8 123.2 2.56.

## Next, in order (Nicolas's call pending on the first)
1. Fixes from the stair walk of 18 Dec: DONE on hill-stairs (18 Dec evening), waiting for Nicolas's GPU re-walk
   (jobs wa*c/wb*c). House fronts stand on their top step over a stone base (stairFrontAt, stairRunW, stairCellar in
   00-kit.js), crowd on the treads with keep-right/give-way, clutter and stair ends (stairBayAt, flightSteps), night
   (stepTread/stepRiser glow, lamps every 12 m on flights, half the cones, dimmer arch heads). Still open: wall stubs
   at stair tops, leaning pipe-support posts at stairs 1 and 7, ground poking above the road at some flight feet
   (e.g. alley 109 near 2919 2793), downhill doors of a stepped lot float up to ~2.4 m (no stoop yet), a gallery
   over alley 1016 near 1355 467 (streets check inroad, reshuffled by the narrower stair lots; accepted into the baseline 18 Dec, still to fix).
   Original list:
   - Buildings opposite the strip are buried: doors/shopfronts stay at old street height while steps rise.
     Recommended: step the house fronts up with the stairs (stone base growing downhill). Asked Nicolas; no answer yet.
   - Crowd walks at old street height, through the player and each other, on side ledges.
   - Things on the steps: tap valve at tread level (wb8a top), column in a home doorway (wb6a side_b1),
     lamp pole on a terrace (wa5a m30_left), downpipe ending on treads, tree at stair 7 foot.
   - Messy stair ends: tread slabs through street paving at top, wall stubs, dark band at stair 1 foot.
   - Night: dark lines on step edges, haze too bright on some stairs, dark between lamps, arch infills too bright.
   - Mirrored blade sign at top of stair 4; one room shows a blank back wall; few workshops/shrines.
2. Merge `hill-stairs` into `main` and update the live page once Nicolas approves.
3. Pipe kit B on flat streets of poor quarters: approved by Nicolas 18/19 Dec and built (hillPlan().pipes in
   01-map/hill-stairs.js, drawn by 71-hill-rooms.js; the houses opposite come from the block outlines, blockV, since
   they are usually in another tile). Stacked full, Stepped light, Works mains+tanks only. Open: a tap may cross to a
   gallery opposite at deck height; no GPU walk yet.
4. From the street-walk report (artifact d4024ec5-02c0-4348-ac7f-dd40facea04e; full text in docs/street-walk-2026-12-17.md, every section's scores, faults with positions and ideas in docs/street-walk-2026-12-17.json), still open:
   rougher houses on the poor hills; people living in viaduct/retaining-wall arches and the megastructure (crowd never
   reads its inner streets; bridge avenue ends on a blank buttress); landmarks that arrive (built 18 Dec on claude/project-thread-raaf06, see TODO; was: triumphal way vs forum,
   market hall entrance walled in, column behind a house, doorless capitol, colossus on an apartment block, empty
   amphitheatre); a working sea and river edge.
