# Districts and neglect (design brief, decided with Nicolas on 20 Dec 2026)

Neo Rome is becoming the setting of a census-clerk RPG: Rome fell and nobody noticed, until the repairs stopped. The
city should show that. Neglect is not painted freely; it belongs to **districts**, and each district has one way of
decaying (or none). These are the decisions, with sketches in `docs/districts/`; what is built is under "Built" at the
end.

## Rules

- **A district is a set of whole road-bounded blocks.** One block has exactly one pattern, so district borders always
  run along roads (or walkways and water, which also cut blocks). Blocks are found as in `assign_blocks.py`: flood the
  open-land mask, whatever zones are painted inside. In the editor this wants a district tool: click blocks to assign
  them, and set each district's pattern and numbers.
- **Neglect is fixed by floor number, not by a share of each building.** Lifts, water pumps and roofs fail at a height
  (mains pressure alone reaches about six storeys), so short buildings survive and tall ones die, and the skyline itself
  shows the decay. The 3 floors on the living side of a line **fray** (shutters, scaffolding, half-working neon).
- **Default: upper floors rot first.** Higher floors are harder to reach and maintain. Two exceptions: **power** keeps
  the top alive where the state or the rich live high (the street rots instead), and **water** attacks from below on
  low ground.
- **Three separate axes** per district: upkeep (maintained or neglected), life (people there or not) and state presence
  (watched or not). Maintained and empty is the most on-premise case; no state means the people run it themselves.
- **Not every district decays.** Intact districts are the baseline that makes decay readable, and the lie the clerk
  works inside. One intact enclave (Portus) sits at the edge so the map is not a tidy bullseye.

## The districts of "the bend"

| # | District | What | Pattern | Numbers | State | Life |
|---|---|---|---|---|---|---|
| 2 | Forum Vetus | old core | intact | | watched | busy |
| 11 | Euripus | canal quarter | intact | | watched | ordinary |
| 6 | Portus | harbour works | intact | (it still earns money; who keeps it running?) | watched | busy |
| 5 | Horti | villa valley | maintained by automata | | watched | empty |
| 1 | Arx | census plateau | rots from the street up | forgotten below floor 3 (about 12% of floors) | watched | crowded above; elite use skybridges and flying cars |
| 12 | Vicus Scribarum | clerks' quarter, the player's home | rots from the top | line at floor 9 (about 34%) | watched | ordinary |
| 4 | Mons Australis | south skyline | rots from the top | line at floor 6 (about 64%): a dead second skyline | watched | emptying |
| 8 | Ima | low town | squeezed from both ends | flooded below floor 2, forgotten above floor 9 (about 52%) | watched | crammed into floors 2 to 8 |
| 3 | Fauces | the gorge | rots everywhere, heavy | about 50% of floors, no line | watched | crowded |
| 9 | Suburra | north hills | rots everywhere, moderate | about 30% of floors, no line | watched (cameras over the rot) | crowded |
| 10 | Clivus Desertus | south hills | no state: vertical slum | nothing forgotten; 2 to 6 self-built floors on top, bridges between buildings | none: no cameras, automata, emperors of light or census | packed, poor; deserted by the state, not by people |
| 7 | Insula | the megastructure | per level | level 4 of 6 sealed, the gap under the emperor's towers; lower levels fray | watched | |

Percentages are of the floors in the district, measured on the built-in city's heights (`docs/districts/3-*.png`,
`4-*.png`). "Rots everywhere" scatters dead floors among lived ones; if that reads as plain variety rather than decay
once built, cluster it into whole dead buildings instead (agreed fallback).

Clivus Desertus answers the open question of rooftop shacks on Stacked insulae (zoning plan, 12 Dec): there they grow.
It is also where the resistance would live, and the best parkour district.

## How the patterns look (decided 20 Dec 2026)

Sketches `5-street-looks.png`, `6-by-building-type.png`, `7-forgotten-age-and-hidden-life.png`. Seen at dusk or night,
**which windows are lit does most of the work**, and it is the cheapest part to build (window glow per floor), so build
order is: window lights, then street-level states, then close-up detail and growth.

Per floor state:
- **Lived in:** warm lit windows, curtains, plants on sills, laundry lines, whole cornices; open tabernae with
  red-orange neon; cameras with a red light.
- **Fraying:** about half the windows lit, shutters down, scaffolding across the band, stains.
- **Forgotten:** dark windows, broken glass or boards, broken cornices, stains, dead cameras, and nature reclaiming it
  (below).
- **Street level:** open shops; rolled-down shutters with graffiti (Arx, gorge); bricked-up arches under water (Ima).
- **Flooded and self-built** are overlays on any building type: a water line, high-water stain and algae at the
  bottom; mismatched shacks, planks to the neighbour, cables and bolted stairs on top.

Signature per building type, beyond the lights:
- Stepped insula: terrace planters on the setbacks (green, dead brown, then wild growth spilling over every step).
- Stacked insula: balconies (laundry, boxed in with panels, then bare steel stubs).
- Imperial tower: glass and crown (patchy floors and half the red-orange crown out; then missing glass panels as black
  holes, crown and mast lamp dark).
- Temple quarter: gilding and hologram (gold and a full solid-light figure; scaffolding and a broken, flickering figure;
  then grey stone, cracked pediment, dead projector).
- Market hall: lit stalls with awnings and neon; some shuttered; then caved-in vaults showing their ribs.
- Works: furnace glow and smoke; one chimney cold; then the roof down to its trusses.
- Villa (Horti): maintained but empty, so dark windows over a perfectly trimmed roof garden tended by a living-statue
  automaton; fraying gardens; then the garden swallows the roof.

### Forgotten: nature by age, and hidden life

Growth depends on **how long ago the state let go**:
- **Months:** stains, first weeds, ivy at the base.
- **Years:** ivy over the lower half, hanging vines, shrubs in windows.
- **Decades:** trees on roofs and setbacks, ivy to the top, moss, the street gone green.

| Where | Forgotten for |
|---|---|
| Mons Australis (tops) | months (still emptying) |
| Vicus Scribarum (tops), Arx (street floors) | years |
| Fauces, Suburra | a mix of years and decades |
| Ima (dead tops), Insula (sealed level 4) | decades |

**Forgotten is not empty.** About **1 in 4** forgotten buildings shows hidden life, and who moves in depends on the age:
- Months, **scavengers:** balcony rails and panels stripped, ropes lowering scrap to a cart, torches moving between
  floors at night.
- Years, **vagrants and people hiding from the state:** tarps over broken glass, cooking fires, stove pipes, laundry
  behind the vines, blackout cloth with light at the edges.
- Decades, **rebels in deep cover:** a path cut through the ivy to a lit side door, a lookout on the roof, planks to the
  next building, a painted mark by the door (placeholder: a crossed-out eye, "nobody is watching").

From the street a forgotten building at night is either fully dark or shows a sliver of light; a sliver means someone
is there. That is something the clerk can read, for missions, danger and the slow realisation that nobody watches.

In the game, ivy and moss can be facade textures (cheap); trees and shrubs are extra objects on ledges and roofs, so
their density is dosed by district and age.

## Files

- `docs/districts/districts.json`: the districts above as data (pattern, numbers, state, life, seed polygon in world
  metres).
- `docs/districts/district-ids.png`: the block assignment, 800 x 800 grey levels = district id (4 m cells over the
  3200 m world, north up; 0 unassigned, 255 road or water). Some blocks near borders may be on the wrong side (for
  example north of the river by the megastructure bridge); fix them by hand once the district tool exists.
- `docs/districts/assign_blocks.py` and `seeds.json`: how the assignment was made.
- Sketches: `1-first-proposal.png` (free polygons, superseded), `2-districts-by-block.png` (the agreed map),
  `3-rots-from-the-top.png`, `4-remaining-districts.png` (cross-sections; Forum Vetus, Euripus and Portus in sheet 3
  were later made intact), `5-street-looks.png`, `6-by-building-type.png` (its forgotten row shows decades of growth; younger
  places get less, per the growth rules), `7-forgotten-age-and-hidden-life.png`.
- `districts.json` also holds each district's `forgotten_age` and the `hidden_life_share` (0.25).

## Built (20 Dec 2026, branch claude/project-thread-ayz1qt)

- **Data:** `S.dist` (the district id of every zone cell, 0 none) and `S.districts` (id 1 to 15, name, pattern, `line`,
  `flood`, `share`, `age`...), in `00-core/districts.js`. Saved in the city file as `districts` (`{ n, rle, list }`, run
  length coded like the zones) and as its own document in the online save. The built-in city gets the 12 districts
  above and the block map from `district-ids.png` (`02-cities/showcase-districts.js`, written by `to_js.py`). A
  3.2 km city saved before districts existed is taken to be the built-in one and gets them too.
- **District tool** in the editor (D): click a block to give it to the chosen district (the open land the roads,
  walkways and water close off, as the Shade fill does); "No district" clears it. Name, pattern and numbers per
  district; add and delete districts. The map shows them in their pattern's colour while the tool is on.
- **Window lights by floor** (`04-world/neglect-light.js`): every window wall carries per vertex its floor number,
  district and a seed per building (`ngA`, set in `quad`, 07-buildings/00-kit.js; each lot and tower plot calls
  `ngLot`, each block sets its district by `blockDistrict`). Floors count from the lot's floor, floor 0 the ground.
  Rules: lived in as before; fraying (3 floors on the living side of a line, plus 15 % of floors in "rots
  everywhere"): half the windows dark; forgotten: dark, but in one building in four about one window in ten shows a dim
  warm sliver; flooded: dark; Horti (automata): about one window in eight at half strength. Intact, the vertical slum and
  the megastructure (per level) are unchanged. `NG_U.on.value = 0` switches it off (for comparisons).
- **Street level** (`04-world/neglect-mats.js`, same day): every Roman ground floor (arcR1..3 and their old versions,
  tabG, thermG) has three shut versions (`_S`, `_S1`, `_S2`: steel shutters, rust, graffiti, each with other tags) and
  a walled-up one (`_B`: later brick in the openings, a high-water line about 2.6 m up, tide stain, algae), painted from
  its own textures (the glow map gives the openings). romeLot and the stepped hill pick them by floor 0's state
  (`ngGroundKey`, `ngFloorState` in 00-core/districts.js): forgotten and half the fraying ones shut, flooded ones walled
  up. A dead ground floor gets no neon band, shop board or blade sign. Test hooks: `W3.ngOff = true` before a build
  gives the city as before neglect; `W3.ngLog = []` lists every shut or walled-up front. Cost: +196 draw calls in the
  build check (the new materials). Not done: water in Ima's streets, the villa, works and market ground floors.
- **Close-up detail by state** (same day). By day, in the window wall shader (`ngSurface`, neglect-light.js): on
  fraying floors most of the dark half of the windows show closed shutters (green or brown slats); on forgotten and
  flooded floors grime streaks run down the wall, and the panes are boarded (planks and a diagonal batten; all of
  them under the flood line), black and broken, or dusty; curtain walls lose panels. In romeLot (30-rome-lot.js),
  by the floor each piece stands on: about one run of fraying front floors in three gets scaffolding (tubes, a plank
  deck per floor, rails; standing on the pavement or hung above a portico), half of those a green debris net over part
  of it; balconies on forgotten floors are stripped to three steel stubs, and on fraying floors six in ten are boxed in
  with corrugated panels and a little window; pots, vines, hedges, terrace gardens and roof planters turn dead brown
  where fraying (or forgotten for only months), and grow wild where forgotten for years. `W3.ngOff` also switches
  these off; `W3.ngLog` lists scaffolds too ('scaf', 'scafNet'). Cost with step 2: +417 draw calls, +0.3 % triangles
  in the build check.
- **Broken cornices** (same day, from sketch 5; `crownBroken` in 35-facade-relief.js). The crowning cornice of the
  stacked and twin houses breaks by the top floor's state: chipped (fraying, or forgotten for months: bites out of a
  third of the bays, raw core, rusty bars, soft dirt run down the wall, a little rubble), fallen (forgotten for years:
  also a run of one to four bays gone, one slab hanging on its bars, a heap below), made safe (a third of the fraying
  houses: some bites patched with planks, a green net strapped over a stretch, no rubble). `W3.ngLog` lists them
  ('crown1..3'). Cost: +82 draw calls, about +110 k triangles. Not on the stepped houses' parapets or the towers.
- **Nature by age** (same day, from sketch 7-nature-by-age-sketch.jpg in the project files; branch only so far). In the
  wall shader (`ngGrow`, neglect-light.js; age code in `ngD.w` from `NG_AGE`): moss low on the wall, and ivy drawn leaf
  by leaf close up (blended to its average farther off) climbing in tongues from where the forgotten floors begin, about
  2 m after months, 11 m after years, the whole wall after decades. In romeLot (stacked and twin houses; `ngGrowth`,
  the CPU twin): leaf-card bushes on the ledges the ivy has reached after years, weeds at the foot of the front and moss
  on the pavement (all Roman fronts; low bushes at the foot after decades), trees on the roof (two to four after decades, one on some houses after years). Cost: +54 draw calls, +100 k triangles.
- **Hidden life** (20-21 Dec, on main; hidden-life block in 30-rome-lot.js). In the forgotten Roman houses whose
  seed is under HIDDEN_LIFE (the ones with light slivers at night): after months a beam, rope and crate down the front
  and a cart below, a torch in one window; after years stove pipes, a laundry line, and blue or orange tarps over many
  panes (shader); after decades a plank door with a lamp and the crossed-out eye at the foot of the front, a lookout's
  tarp shelter on the roof. Pieces were enlarged after the first close-ups (crate 1.1 m, cart with a load of scrap,
  eye 1.4 m and double-sided, lookout 2.6 m square with a back tarp). `W3.ngLog` lists houses ('life1..3') and pieces for
  close-up cameras ('pRope', 'pDoor', 'pLook'). Cost: +30 k triangles. Not yet: torches moving, smoke,
  planks to the next house, a path cut through the ivy.
- Not yet: other building types' balconies (stacked towers, villas), nature by age beyond the
  terraces, hidden life beyond the light slivers, Clivus Desertus's rooftop shacks, the megastructure's sealed level.
  Shop fronts on the ground floor (their own materials) stay lit everywhere. Whole-dead-building clustering for "rots
  everywhere" not needed so far (to be judged in the game). The upper-floor day look shows close up; from a few
  hundred metres the skyline looks much as before by day (the night lights carry it there).

## Not decided yet

The resistance's real mark.
