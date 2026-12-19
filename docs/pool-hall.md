# The pool hall (second bath house)

Started 11 Dec 2026 from a picture Nicolas found (someone's dream: a vast hall of thick tiled columns, winding pools,
warm lamps, palms, a shop at the end). Same footprint as the baths (104 x 70 m), built as its own landmark
(`poolhall`, label "Pool hall"; the name Nymphaeum was already taken by the fountain landmark `nymph`).
Code: `src/js/07-buildings/63-pool-hall.js`, materials `nym*` in `04-world/materials/90-pool-hall.js`.

Sketches he approved ("OMG yes this is gorgeous", 12 Dec): `docs/pool-hall/01...03`.

## What it is

- One room, 104 x 70 m, flat ceiling at +14 m on arches that spring at +9.5 m.
- Columns 2.2 m thick, tiled floor to capital, on a 13 x 11.67 m grid (7 x 5, less the one in front of the shop).
  Some stand in the water.
- Seven free-form pools with a raised tiled rim (0.3 m; the bottom is 0.8 m below the floor) and eight round hot tubs.
- Four upper decks at +5 m between columns, each with one or two small pools, a bronze rail, a stair of 14 steps, and
  a sheet of water falling from one edge into the pool below. He asked for "the occasional second layer" with "small
  pools too".
- Lockers in the two front corners, a lit shop front ("TABERNA THERMARVM") at the far end, wall lamps in niches, potted
  palms.
- No cyberpunk layer here and, as in the baths, no cables or exposed wiring: light comes from fixed, sealed fittings.

## Layout (u across the front, v from the street; metres)

The numbers live in `POOLH` at the top of `63-pool-hall.js`: pools (centre, half-sizes, outline seed), tubs, decks
(rectangle, pools, stair, the gap in the rail, the waterfall), palms. `/sketch/layout.py` in the working notes checked
that every stair foot, the lockers and the shop can be reached dry; `tools/test/baths.py --type poolhall` walks it.

## How it is lit

The hall has no windows, so it looks the same at noon and at midnight. Its materials are pictures of the surface as
the lamps light it, and glow by themselves at all hours (constant `emissiveIntensity`, no `userData.lit`); their
diffuse colour is dark so daylight adds little. Light on the columns is painted (bright at the base, fading upward),
as are the lamp washes on the walls and the pools of light on the floor. Nothing casts real light or reflections.

## Not done

- The outside is a plain ashlar box with a wide doorway: no portico, cornice or sign.
- The shop is a picture on a wall; you cannot go in.
- The water does not move and reflects nothing; the falling sheets are opaque and still.
- Palms are few and simple; no benches, loungers, towels, people.
- Lamplight on the floor comes from the floor texture, so it does not line up with the columns.
- Only in the showcase city so far.

## Where it stands, and why there

Showcase city, (774, 1337), on the river quay and facing it. It was first put on the via triumphalis at (1340, 742).
That changed buildings up to 480 m away along the road and 14 of the saved viewpoints (tower-portico, tower-loggia,
tower-neon-night, triumphal-arch and others showed different buildings): a landmark inside a block makes the whole
block divide into lots afresh, and the blocks along the via are 600 m long. Ten sites were measured by which collision
solids change (40 m cells); the quay site changes nothing further than 150 m away.
A new landmark in a built-in city should be placed the same way: measure first.

Its cleared area (`markShape`) is 4 m wider than the building behind and beside it: the neighbours' porticoes, vines
and hanging signs otherwise come through the walls.
