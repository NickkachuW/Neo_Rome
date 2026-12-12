# Zoning plan: what Nicolas decided on 12 December 2026

Nicolas worked through every zoning and building idea one at a time, each with a render or a sketch, and answered
each. This file is the record. Nothing in it is built yet unless it says so.

- The full instruction for each item (numbers, file names, what to keep and what to avoid) is in the sheet
  "Neo Rome zoning plan": https://claude.ai/artifact/5HTHW9x6rjFoyWDanQ6zTV (column "Open question or next step").
  The item numbers below are the sheet's.
- The picture he was shown for each item is in `docs/zoning/` (`item-<n>-*.jpg`). The sketches are concept drawings,
  crude in places; the figures of people, statues and gods in them must not be copied. The renders are real.
- Tools made for this: `tools/test/shade.py` (render a city with one shade set to a height, repainted as another
  shade, or painted as a hill; `--find` lists where a shade is painted) and `tools/sketch/` (the sketch scripts).
- How he decides: he wants to place and draw things himself. Offered "appears by itself" or "you place it", he chose
  placing nearly every time. He rejects anything that blinks, sweeps, scans or reads as a robot ("not goofy").
  Sketches before larger visual changes, honest assessments, no flattery.

## The shades after the plan (12 slots, all used)

| Slot | Shade | Floors | What changes |
|---|---|---|---|
| 0 | Clear | | |
| 1 | Garden | | none |
| 2 | Pine grove | | none |
| 3 | Paving | | renamed from Forum paving (3); richer paving wanted, sketches first (73) |
| 4 | Villas | 1 to 7 | built; round corner houses at every sharp corner for 3 to 7 floors (30) |
| 5 | Stepped insulae | 4 to 20 | cap lowered from 31 (5); its own building for 15 to 20 floors, sketches first (17, 74) |
| 6 | Temple quarter | 15 to 90 | street wall rises with the slider, about 8 to 16 floors (11); guild identities (65) |
| 7 | Stacked insulae | 4 to 31 | none; cap stays 31 for good (6); rooftop shacks left as they are, open (77) |
| 8 | Market quarter | 2 to 4 | new, takes Twin insulae's slot; build it first of the new shades (8, 33) |
| 9 | Academy plaza | 15 to 60 | renamed from Giant-order plaza; one-line fix so it builds its own towers; richer ground, sketches first (12) |
| 10 | Works | 1 to 5 | new, takes Forum core's slot: warehouses at 1 to 2, workshops at 3 to 5; workshop band needs a revised sketch (9, 10) |
| 11 | Imperial skyline | 24 to 120 | cap kept; tower height rule loosened so the slider means what it says (13, 16) |

Removed as shades: Twin insulae (old cities load it as Stacked insulae; its skybridges become a street type, 7, 75)
and Forum core (old cities load it as Temple quarter, 14). Save version goes from 2 to 3 with one conversion step;
the file layout stays (19).

## Decided: to build

Engine and editor
- 76 Block cutting fix: a street block painted in one shade stays one block whatever heights are painted on it, and
  takes their average. Today two heights in one block split it and a smooth fade shatters the district
  (`src/js/01-map/blocks.js`, extractBlocks). Do this first.
- 19 Save version 3 and the conversions above. 16 Loosen the tower height rule, with a guard against thin spires.
- 15 Hill brush: paint an area with a low and a high value, fading from the middle to the edge. Needs 76.
- 20 Band stops under the floors slider, one short word per band.
- 75 Bridged street and 57 Boundary of light: two new things to draw on the map.

Shades and what they build
- 3, 5, 8, 9, 10, 11, 12, 13, 17, 30, 33, 73, 74 as in the table.
- 35 Automata stable hall: appears now and then in Works and the Market quarter, and can also be placed.
- 40 Crossroads shrine: appears at some crossroads in Stepped and Stacked insulae, and can also be placed.
- 67 Household gods: a small lit niche beside doors in the insulae and at villa gates.

Landmarks to place (new)
- 28 Island villa. 29 Canal garden. 37 Market hall, two sizes, walkable inside. 52 Forum complex, two sizes, with a
  walk-in basilica. 66 Emperor of light and the census hall (how they enter the city is to be confirmed with him).
- 50 Temple tower stays (renamed Guild tower) and Giant-order temple stays; both get a height setting.
- Walk-in interiors, in this order: baths (in progress), pool hall, market hall, forum basilica.

World rules (guides for detail, not simulation)
- 18 Skyline shape: several peaks with low city between them.
- 59 Who lives where: the shade shows the wealth level. 58 People, money, state. 60 No slaves; bronze automata.
- 62 Automata are living statues only, polished in rich quarters and worn in poor ones. No herms, no armatures.
- 63 Technology shows where life is hardest: levels of neon, cables and signs per shade (in the sheet).
- 65 Guilds as brands: one mark, one warm accent colour, a patron god of light, two still guards, a votive dedication.
- 66 The state's eyes: large still emperors of light, eagle standards on poles, the census hall. Nothing moves.

## Decided: not wanted

- 34 No covered street as a street type (glass roofs stay in market lanes and the rare insula passage).
- 64 No rule about height inside a building, in either direction.
- 70 No barracks. Nothing built for servants.
- 71 Class stays painted; the game never repaints a block by itself.
- From item 62: no herms and no armatures. From item 6: Stacked insulae never go to 40 floors.

## Later (parked, not decided)

32 Relief on the villa finishes. 41 Fire watch. 42 Library. 43 Grain dispensers and games on the walls. 51 Circus.
55 Aqueduct as a drawn line. 56 Water tower and power house. 68 Oracles. 69 Patrons and clients.
72 Simulation (power, heat, water, seasons). 77 Rooftop shacks on Stacked insulae.

## A suggested order of work (Claude's suggestion, not decided by Nicolas)

1. 76 block cutting fix, then 19 save version 3 with Twin and Forum core removed, the renames (3, 12, 50) and the
   Stepped cap (5). Small, and everything else stands on it.
2. 12 the Academy plaza one-line fix, 16 the tower height rule, 11 the Temple quarter street wall. These change how
   existing cities look, so re-accept the test baselines once, together.
3. 15 hill brush and 20 band stops.
4. 8 Market quarter with 33 its hall as a closed building at first, then 35 and 40.
5. Sketch rounds he asked for before building: Works workshop band (9), Stepped 15 to 20 (17), Academy ground (12),
   richer paving (73).
6. Landmarks and the two drawn lines, then the walk-in interiors in their queue.

## Answers after wave 2 (12 Dec 2026, Nicolas)

- Market hall frequency: keep about 4 in 10 deep market blocks. Lane vaults at 4 floors: keep the 12 m canyons.
- Academy plaza, single-tower block: a colonnade behind the tower.
- Villa corners, the tip in front of a slim corner tower: paved, with a fountain.
- Tower variety under painted height: milder, 0.75 to 1.0 (was 0.5 to 0.95).
- Works sharp street corners: a yard wall with a gate.
- Monuments always look kept (they do not follow the shade's wealth; living statues still do).
- Door niches: keep them all (about 1,200 on a big map).
- 66 Emperor of light: placed by hand only. Eagle standards: appear by themselves along big streets and at gates.
  Census hall: placed by hand, one landmark.
- Walk-in interiors for the market hall (37) and the forum basilica (52): build both now (the baths and pool hall are
  done in another session on main).

## Answers after wave 3 (12 Dec 2026, Nicolas)

- Tower lights above 30 m in Imperial, Temple and Academy: keep them as the skyline's landmark lights; the light rule
  applies at street level only.
- Side walls in the calm shades (Temple, Imperial, Academy, Villas): myth frescoes, murals and edict boards instead of
  posters, billboards, enamel signs and painted adverts.
- Moving screens, the news ticker and the rare hologram glitch: leave as they are.
- Boundary of light: keep buildings off its line.
- Eagle standards: pairs facing each other across the road; in Villa and Academy shades keep them but with no lantern
  and no glow; add a pair flanking each triumphal arch.
- Bridged street: Alley (he picked Alley alone, not Street or Avenue).
- Island villa: keep the glass dome over the garden court.
- Forum: stairs up to the colonnade's upper storey; basilica clerestory windows glow warm at night.
- Market hall interior: raise the aisles and add real upper galleries of shops.
- Imperial skyline towers: never above the painted height (cap the second random factor).
- Academy plaza: the forecourt turns to face the main street.
- Census hall niches: lit day and night. Villa lamp lines: keep.
