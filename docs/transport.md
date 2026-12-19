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
- Open: the river west of the low bridges (x < 1440) has no boats (the four low crossings have their arch openings
  under water); seafront stops on the new sea quays; no wake or bow wave; the ferry's hull reads small under its cabin;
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
