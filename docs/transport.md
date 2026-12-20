# Transport: boats and a metro (proposal, 18 Dec 2026)

Nicolas asked for more transport, specifically boats and an underground metro ("some underground parts, and above
ground parts, given the elevation differences"). Concept sketches in `docs/transport/` (scripts that drew them in
`docs/transport/tools/`, reading a dump of the showcase city). Nicolas chose boats first, then M1 (18 Dec 2026). Boats, M1 and M2 are built (below).

## Metro
- M1 north-south along the via triumphalis axis (x 1691), 1.8 km, track level at 45 m the whole way: tunnel under the
  57 m core plateau (stations about 12 m down: Porta Septentrionalis on the ring, Porta Capitolina, Forum, Circus,
  Porta Meridiana on the ring), out of the cliff into a gallery inside the top of the triumphal bridge, 9 m under its
  road deck (54 m), and back into the south plateau.
- M2 west-east, 2.5 km: from the coast line's station (773, 1196) on a viaduct over the low west quarter climbing
  3.4 %, portal into the west face of the hill about x 1160, Capitolium and Forum (21 m down, under M1), out of the east
  cliff onto its own viaduct 45 m over the river, Amphitheatrum, Porta Orientalis on the ring.
- Build notes: a new rail level (tunnel with an explicit track height); tunnels and stations as pits with lids
  (`pitAt` in walking.js already does floor + lid + stairwell holes); portals need the dig mask in the cliff; stations
  walk-in like the baths; underground needs its own lighting (sun must not reach it).

## Boats
- River water-bus line about 3.3 km, 7 stops on pontoons off the quays' lower walk, at the quay stairs (the sea and
  river edge thread keeps those stretches free; shape agreed: `boatStops()` in 01-map/boats.js returning
  `{ q, s0, s1, x, y, ang }`). Cabin 3 m high: four bridges near x 870-1380 and the island causeway clear only 3.2 m.
- Barges and water taxis on the river; a harbour ferry from inside the moles to the megastructure island; moored
  ships could sail out and back.

## Built: boats (18 Dec 2026)
- `01-map/boats.js`: `boatPlan()` (the two river quays, the open stretch between low crossings, stops, lane loops
  `bus` 12.6 m, `taxi` 18.5 m, `mid` 24 m out from the wall line), `boatStops()`, `ferryPlan()`.
- `07-buildings/97-boat-stops.js`: the pontoons (deck 0.85, solid) and the ferry's two jetties (rest pass).
- `08-world/boats.js`: `buildBoats` (water buses: a tram cabin `BUS_DIMS` on a hull, in `W3.boats` so walking.js lets
  you board; taxis; barges; all in `W3.boatFleet`, loops in `W3.boatLoops`, counts in `W3.boatLog`) and `buildFerry`.
- `06-build/roads.js` records `W3.waterBays` (each arch opening over the river); `steer` moves each lane through the
  middle of a free opening it fits (height and width), a different one per lane.
- Test: `python3 tools/test/board.py --boat` (walks onto the ferry or a bus and off again).
- Whole river (20 Dec 2026, Nicolas: "let the boat lines follow the entire river"; drawings in the project files,
  boats-whole-river/): the stone bridge is a humpback (`STONE_HUMP` 0.27 in constants.js, ends stepped, middle three
  arches 4.7-5.9 m clear), the lower footbridge has `arch: 5` and stands on two steel ribs (`steelArch` in roads.js; no
  water bay, so the lanes run straight under it), and masonry great arches over water now spring from the water. The
  loops run from the east end to 90 m short of the railway viaduct at the mouth (`BOAT.END_TURN`), 12 stops, 6 buses;
  a stop within `BOAT.CROSS_GAP` (80 m) of a crossing moves one stair down (or up) the quay.
- Open: seafront stops on the new sea quays; no wake or bow wave; the ferry's hull reads small under its cabin;
  boats do not avoid each other across lanes at the turns; no crowd on the pontoons.

## Built: metro M1 (18 Dec 2026)
- Plan: `metroPlan()` in `src/js/01-map/metro.js` (line every 2 m, stations, stairs and their alternatives, portals).
  Static build: `07-buildings/98-metro.js`. Trains: `08-world/metro.js` (two three-car trains, one per track, shuttling
  end to end with 16 s stops). `W3.metroLog` and `W3.metroStairs` for the test tools; `board.py --metro`.
- Route: from the ring station north of the forum to the one south of the gorge, track at 45 m. Stations Porta
  Septentrionalis, Porta Capitolina, Forum, Circus, Porta Meridiana; side platforms, tiled vault, one stair per
  platform with a bronze and glass kiosk at the top.
- Differences from the sketch: the line does not run in a gallery inside the triumphal bridge; it swings 30 m east on
  an S curve and crosses on its own viaduct (iron girders, stone piers, a steel arch over the river), beside the bridge.
- Keep-out (`05-bound-keep.js`, through `keptOff`): lots, works yards, eagle standards and the via triumphalis'
  columns and statues keep 8 m off the viaduct and 3.4 m off each stair exit; a market block under the viaduct is
  built as old lots. Each stair avoids landmark ground in the plan, and in the build takes the hall's other end, or a
  12 or 24 m passage first, where its exit is still blocked by a solid.
- Walking: the open mouth of a stair (`W3.wellHoles`) cuts through street and road decks in `surfaceAt`; the street
  over the underground part of a stair stays walkable. All 10 stairs walk up and back down; boarding works.
- Open: interiors are lit by the sun's light setting, not by their own lamps, in Low graphics; the stairs can only
  leave along the line (no side exits); no metro map or signs at street level beyond the red disc.

## Built: metro M2 (19 Dec 2026, Nicolas: "Start second line")
- Plan: `metroPlanM2()` in `01-map/metro.js`: a polyline from the coast line's station (Litus) through the forum and a
  bend beyond the gorge to the ring's eastern station, corners rounded (600 and 350 m). Both lines come from
  `metroLines()`; `metroFinish()` gives each point its track height (`ty`) and mode, and each station its stairs.
- Track: 13.5 m at Litus (the coast line's height), climbing at 3.4 % to 33 m under the Capitolium and the Forum (3 m
  under M1's hall), climbing again to 47 m (2 m over M1's level, so the alleys on the gorge's east slope pass under
  the viaduct), level to Porta Orientalis. Stations: Litus (a hall on the viaduct: platforms, canopies, stairs down
  to the street), Capitolium, Forum, Amphitheatrum, Porta Orientalis.
- Change at the Forum: a stair from M2's north platform up along M1's west platform, through a railed opening in
  M1's platform (`IX` in 98-metro.js; its pit goes first in `pitAt`, which otherwise takes the highest floor under
  your feet where pits overlap).
- The ring line's arcade crosses over M2's west viaduct: raised roads and rails treat a metro viaduct below like a
  road (`somethingBelow` in roads.js), so a steel span stands there instead of a pier. Viaduct piers keep off streets.
- A paved square with a stair exit in it is left as plain ground (`metroOverBlock(poly, true)` in 78-paved-squares.js):
  its raised steps capped M1's west Forum stair after the merge of 19 Dec.
- Tests: all 20 stairs of both lines and the change stair walk up and down; boarding works on both lines
  (`board.py --metro --line M2`); streets: no new faults.
- Open: the west viaduct runs through a tall quarter and is hard to see from the street except under Litus; no
  through-running between the lines; Litus's stairs both leave from its east end (the west end is boxed in by the
  coast line's station).

## Built: metro M3, the loop (19 Dec 2026, Nicolas chose the loop, v3)
- Plan: `metroPlanM3()` in `01-map/metro.js`: 16 stations in loop order, each hall straight for 86 m, joined by
  cubic curves (tightest radius about 75 m). The plan has `loop: true`; `metroFinish` and `metroAt` wrap round, the
  line starts and ends at the seam between Pagoda and Macellum Australe. Length about 6.8 km.
- Stations: Macellum Australe, Pagoda Orientalis, Amphitheatrum (change to M2), Ripa, Porta Aquilonia, Templum,
  Census, Porta Septentrionalis (change to M1), Nymphaeum, Portus, Megastructura, Colossus, Rotunda, Thermae, Circus
  (change to M1), Pagoda. Sketch's Macellum was dropped (too close to Thermae and Circus), so 16, not 17.
- Track: 24 m on the low west side (viaduct from Nymphaeum's portal round past Portus, through the megastructure and
  down the coast to Rotunda), 33 m under M1's halls, 35 m under M2's, 40 to 45 m under the plateau. Over the river
  mouth and the harbour the piers stand in water; long open stretches get steel arches (up to about 257 m).
- Megastructure: the line passes through two arches of the lowest ring, near the bay middles at -45 and +45 degrees.
  Megastructura is a hall on the viaduct over the ground-level town; its stairs come down into the town. Town blocks
  and steel columns under the line are left out (`metroOverBlock`, `metroOff` in 61-megastructure.js), and a plain
  block under the viaduct elsewhere is skipped (80-blocks.js).
- Change stairs: `ixPlan(hi, lo, name)` in 98-metro.js finds one for each pair (Forum M1/M2, Porta Septentrionalis
  and Circus M1/M3, Amphitheatrum M2/M3): it leaves the lower hall through a doorway in its side wall and comes up
  through a railed opening in the upper platform. `W3.metroIXs`, `W3.metroLog.changes`.
- Trains: four on the loop, two each way, spread round; they never reverse.
- Fixes on the way: M2's height rule had a bug in the falling branch (M2 never falls, so it was unaffected); station
  stairs refuse to come up into a sunken lane or trench, and stairs down from a viaduct hall refuse water.
- Tests: all 52 station stairs and the 4 change stairs walk up and back; boarding works on M3 (`board.py --metro
  --line M3`); the trains run round both ways and stop at every station; streets: no new faults.
- Open: no through-running between lines; the tightest curves (about 75 m) are sharp for a metro, trains do not
  slow for them; some town blocks in the megastructure's ground level are gone under the line; the west viaduct is
  mostly at 24 m between low houses, so it is very visible (intended, but not yet looked at from every street).
  As-built map: /mnt/project-files/transport/metro-map-m3.png (project files, not in the repo).
- Fixes 19 Dec (from Nicolas's screenshots): every tunnel's roof and haunches faced up, so from inside the city showed
  through (now wound to face down, haunches both ways); where a hall's last piece reaches past its end wall the tunnel
  begins with a wall of its own, and the end walls show from both sides; level paving drawn over a stair's open mouth
  (a raised street's walk and road at Porta Meridiana) is cut out of the finished meshes (`wellCut` in build-world.js).
- Station lighting 19 Dec (Nicolas chose sketch A of /mnt/project-files/transport/station-lighting/): two-tier gilt ring
  chandeliers with small flames hang every 12 m over each platform (`chandelier` in 98-metro.js, with soft glows); the
  pale lamp boxes in tunnels, passages, viaduct halls and kiosks are small bronze lanterns with a flame (`lantern`,
  material `flameW`). The halls' own lighting is unchanged: the chandeliers glow but do not light the walls.

## Built: streets over the metro (20 Dec 2026, Nicolas: "This metro goes straight through the street. Maybe we need to raise the road above it a little bit")

Where a line comes out of the hill its open cutting met two streets at their own height, so the cutting's walls stood in
the paving: M2 at x 1122 z 1335 (rails 1.3 m under the street) and M3 by Ripa at x 2662 z 1457 (a stair street 1.4 m
over the rails). Lowering the track or moving the portal cannot clear them: both sit on hillsides of 16 to 30 % and the
lines already climb as steeply as METRO.GRADE allows. Sketch: `docs/transport/metro-street-bridge.png`; Nicolas chose
"build it, and fix Ripa too".

- `metroHumps` (06-build/roads.js, after gradeAvenues): a street, alley or walkway that crosses an open stretch (or a
  tunnel next to it) less than METRO_DECK (6 m) over the rails gets a deck METRO_DECK over them for as long as it is
  within the cutting's reach, as a lift (pr.e). Either side it comes down on a bank (pr.t, walled by the level road
  machinery) at the gentlest slope from 16 to 44 % that meets its own height before the next junction; levelJunctions
  leaves those samples alone (pr.hump). Crossings over a tunnel alone, and roads running along a line, are left out.
  W3.humpLog lists each bridge.
- Under the deck the raised road's arcade has one great arch, standing on the rails' level, 4.6 m clear over them in
  its middle (greatArch with metroY); tunnel pieces and portal faces under the deck are left out (`underHump`), with the
  ground dug and the bed laid.
- The deck is walked on exactly as long as it is (deck records with hl in W3.deckGrid), so the banks are not overhung
  by a deck's width of surface.
- As built: M2's street is up 5.9 m at its lowest sample (deck 29.0), ramps 28 % north, 44 % south; Ripa's deck 48.5,
  ramps 16 % west, 44 % east. Views `metro-street-*` in tests/viewpoints.txt.
- Open: the deck has the raised roads' concrete edge and railing, not the stone balustrade and lamps of the sketch; the
  arch is the arcades' brick. An alley runs along M2's cutting at x 2374 z 1747 (beside the track, not across it), not
  changed. Several tunnels have less cover than their roof (Y + 6.1) near portals, so the roof can show above the ground.

## Built: hanging railway (19 Dec 2026, Nicolas: "I agree to the routes")

An original suspended line in the spirit of Wuppertal and Dresden: cars hang under steel girders carried by riveted
steel arches that spring from posts in the house fronts. Steep streets (39-49 %) rule out wheel-on-rail climbing, so the
lines are drawn as funiculars: each car shuttles end to end on its own girder and stops at every station. Cabins hang
from a pivot and stay level, which a line that goes down to the river and up again needs.

- Eight straight lines (`HANG_ROUTES` in `src/js/01-map/hanging.js`): four gorge crossings on the twin grand stairs
  (Ripa Templi 500 m, Scalae Rubrae 549 m, Gradus Magni 468 m, Ripa Media 420 m, plateau to plateau, over the river on
  two parabolic steel ribs) and four mountain streets (Mons Septentrionalis, Occidentalis, Australis, Litoris).
- Rails follow the street smoothed, at least 9 m over it (about 11.5 m most of the way). Arches every 13 m, width from
  the median street width.
- Stations: near both ends where the street stops climbing, and on crossings 16 m back from each quay, one each
  side of the street. They are carved out of the houses already there (Nicolas, 19 Dec: no new buildings): in the
  pass that builds the block, the house front is found, and a hall (24 x 9 m, platform at car-floor height), a stair
  along its back and a passage from a street door are cut out of whatever that pass built (triangles clipped, solids
  split, relief dropped), then lined in stone, with a steel loggia and a gallery out to the car. A house lower than
  the hall gets a storey added in its own wall; where no house stands (a few mountain tops), a plain one is put up
  and carved the same way. Street pipes keep off the line.
- Cars and steep streets (20 Dec, Nicolas chose B: keep the 10.6 m cabin): the cabin hangs level from two bogies on
  hangers of different length, its roof just under the lowest girder over its length (`hangCarY`); the rails are
  raised wherever the street under a car would come within 2.6 m of its underside, so steep stretches have rails up to
  about 14-19 m over the street. The cars' way (both cars, floor to girders) is cleared of everything the city built:
  triangles and solids cut (`clearWay`), relief, columns, pipes, cables and street lamps left out (`hangInWay`).
- Cars: oxblood cabins with cream bands, glass at both ends, two per line; walk in through the door on the station side
  (`W3.hang` counted by `rideVehicles`). Test: `python3 tools/test/board.py --hang --line "Ripa Templi"`.
- Sketches: /mnt/project-files/hanging-railway/ (route plan, sections, gorge crossing).
