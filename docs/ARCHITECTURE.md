# How Neo Rome is put together

A first map of the code. Each section names the files to open for a kind of change.

## The big picture

- **The map (2D):** the city is stored as paths (roads, rail, aqueducts...), a zone grid (what to build, how tall),
  a terrain height grid, and hand-placed landmarks ("marks"). Everything lives in the global `S`.
- **The world (3D):** entering Walk calls `buildWorld()` (`08-world/build-world.js`), which builds the whole city
  from `S` into one `THREE.Group`. It is deterministic: the same city always gives the same geometry.
- **Speed:** most geometry is merged per material into a few hundred big meshes, and repeated objects (trees, lamps,
  columns, movers) are instanced. Collision is a separate list of extruded polygons, `W3.solids`.

## File map (`src/js/`)

| Folder | What is in it |
|---|---|
| `00-core` | constants (`WORLD`, grid sizes), road kinds `KINDS`, landmark tables `MARKS_R`, zone tables `ZONES_R`; the state `S` |
| `01-map` | heights `hAt`, path sampling (`samplePath`, `pathAt`), polygon tools (inset, simplify, pole), `extractBlocks()`: the street grid cut into city blocks (one block per shade type in a street block, at the 99th percentile of its painted heights) |
| `02-cities` | saving and loading the city format; the one built-in city, `showcaseCity()` (`showcase-city.js`, zoning wave 4): 3.2 km, tiled, a river in a gorge crossed by a high bridge, the old core on the highest hill, two skyline peaks and the megastructure, the seafront, every shade and landmark, with its saved viewpoints; and `showcaseCity2()` (`showcase-city-2.js`, menu "Showcase city, new streets"): the same city built first, its streets replaced by street plan v5 (`showcase-plan-v5.js`, a compact string written by `docs/street-plan/to_city2.py` from the approved plan), each street block repainted in the shade most of it had. The older built-in cities (example, hill, Rome, mega, river) were removed on 12 Dec 2026; `tools/city2/` is the old river city's generator and audit, kept as an archive |
| `03-editor` | undo/redo, map drawing, map mouse and keyboard tools |
| `04-world` | canvas textures (`canvasTex`, `wallTex`), every material (`makeMaterials`, in nine pieces under `materials/`: facades, Rome, megastructure and paving, decals and water, weathering and signs, trains and roads, roofs, baths, pool hall), the wall art (`WALLART`, in pieces under `wallart/`) and the round 2 signs (`R2SIGNS`, under `signs-r2/`; its last piece `65-moving-neon.js` is the neon that lights letter by letter), the light mosaics and advertising columns' band (`SIGNANIM`, `signs-anim.js`), the Market quarter's lanterns, dome lights and gateway neon with their movement (`MKTLIGHT`, `market-lights.js`), scene setup `initWorld`, sky, sun, haze, and the fog banks (`fog-banks.js`, 20 Dec 2026: the River fog and Low cloud settings; a fog lake in the river valley from a mask of the river worked out from the ground, and a deck of cloud broken by drifting noise, both worked out in the shared fog chunk `FOG_GLSL` as `fogBanks()`, so materials, sky and post-processing fade with them). Like `07-buildings`, the files in each of those folders are consecutive pieces of one function or scope |
| `05-gfx` | the High graphics pipeline: depth AO, bloom, light shafts, colour grade (`gfxBuild`, `renderView`) |
| `06-build` | terrain mesh, roads and bridges (`pathProfile`: a road's height along its length), stations, lot helpers |
| `07-buildings` | `buildBuildings(city, blocks)`, in pieces (below) |
| `08-world` | Rome street furniture, trees, lamps, every column (`columns.js`: Attic base, fluted shaft, Corinthian capital, instanced), statues (`statues.js`: 14 figures, instanced; bodies from `statue-sdf.js`; hologram looks in `holo-shader.js`), trains, movers (trams, flying craft, airships), boats (`boats.js`: water buses, taxis, barges, the harbour ferry), metro trains (`metro.js`, lines M1, M2 and the M3 loop), hanging-railway cars (`hanging.js`), `buildWorld`, `tiles.js` (large cities built in tiles around the player), walking and collision |
| `09-app` | autosave (localStorage and IndexedDB), menus, views, dialogs |

### `07-buildings`: one function in pieces

| File | Contents |
|---|---|
| `00-kit` | geometry kit: `quad`, `wall`, `flat`, `solid`, `box`, `door`, `frame`, roofs, `frescoWall` |
| `10-lots` | `frontLots` (a block cut into lots along its streets), `infill` (deep blocks). Mitred corners (20 Dec 2026, Stepped and Stacked insulae, so Towers and Skyline too): where two streets meet more than 15 degrees off square, each street's lots reach back only to the line halfway between the streets (`mitreTo` adds a limit per neighbouring street, `lotDepthAt`, `fitsOwn`), lots are cut where that line bends, and `mitredBack` gives each lot its two back corners; `lot()` then stretches the lot's (u, v) frame behind the street line so builders such as `romeLot` draw a four-sided lot unchanged. In front of the street line the frame is untouched, so a direction taken from `pt(0, -1)` is exact (not `pt(0, 1)`). Round corner houses and hinge houses stay; lots close up to them |
| `12-craft-spots` | landing spots for the flying craft (sky-craft.js): `craftRoof` (a roof deck on brick piers or a skiff perch, offered by `romeLot` and `steppedHill`, which leave out their own roof dressing when it builds), `yardBays` (bays of a works yard, from `worksYard`), `bayFront` (no portico over a kerb bay). Each spot goes into `W3.pads` with its way in (`padAccess`, `padAir`) |
| `20-towers` | modern towers: `loft`, `strandTower`, `tower` |
| `05-street-rules` | the one place that says what a building may put in front of its wall line: `mayBuildOut` (no columns or piers on alleys, nothing in a carriageway), `narrowFront`, `pavementY` (where something standing on the pavement starts). Every portico, gallery or arcade asks here; a new one must too |
| `71-hill-rooms` | the lived-in side of the hill stairs: street bars, homes, workshops, shrines and the tapped pipes, built per tile from the plan in `01-map/hill-stairs.js`; all painted on one sheet, `04-world/hill-mats.js` |
| `30-rome-lot` | `romeLot`: one Roman lot, arcaded ground floor, then the later ages stacked on top |
| `32-villa` | the villa quarter (the Villas shade): `villaAttr`, `villaLot` and its garden kit, `vStreetWall`; see docs/VILLAS.md |
| `37-works` | the Works shade: `worksBlock` (called from `romeBlock`), `worksLot`, `worksCorner`, `worksStreetWall` (through frontLots, `o.rome === 'works'`), `worksYard` (kilns, chimneys, pipe bridge, automata); `worksHooks.stableHall` is the hook for the automata stable hall. Materials in `04-world/works-mats.js` |
| `33-villa-corners` | round corner houses at every sharp villa corner at 3 to 7 floors (`vSharpCorner`, `vCornerCrown`: dome, pergola terrace, glazed rotunda; slim towers on very sharp points) |
| `35-facade-relief` | real depth on the Roman street fronts, instanced: window surrounds, sills, lintels, shutters, flower boxes, string courses and cornice on the base; pilasters, archivolts, entablatures on the arched tiers; archivolts, imposts, jambs on the arcade. Called from `romeLot`, drawn by `reliefFlush` at the end of `buildBuildings` |
| `40-classical-parts` | `column`, `pediment`, `tholos`, `eagle`, `statue`, `brazier`, `eraTower` |
| `50-skyline` | `shaft`, `skyTower` (the imperial skyline towers), `templeTower` |
| `60-landmarks` | `romeMark1`: picks what to build for each landmark type; the small ones (pagoda, temple, strand) are here, the large ones are a function each: `60-marks-state` (`markGate`, `markColossus`, `markCapitol`, `markHonoraryColumn`, `markObelisk`, `markMast`), `60-marks-arenas` (`markCavea`, `markAmphitheatre`, `markThermae`, `markBasilica`), `60-marks-sacred-water` (`markHarbour`, `markSanctuary`, `markRotunda`, `markNymphaeum`). A new landmark gets its own function too |
| `61-megastructure` | `megaStructure`: the imperial megastructure (levels of arches, steel decks with light slots, a town per level and an empty top level, the neon core with its night lights, and the summit after Erik's drawing: struts, lattice bowl, drum, copper coil, mast). Its thickening rules are `megaGrowth(n)` in `00-core/constants.js` |
| `62-walk-in-kit` | the kit for buildings you walk into, used by the baths, pool hall, forum and market hall: `walkGround` (highest and lowest ground over a footprint, with `walkRange`/`walkSpread`), and `walkInKit(pt, yF, yB, T, M)` giving `R4`, `tile` and `tileIn` (level textured rectangles), `ceil`, `floor`, `slab`, `bands`, `run` (a wall with doorways and a material per face), `steps` (down to the ground, tread, rise and probes adjustable). A new walk-in building uses these |
| `62-baths` | `bathKit` (the walk-in kit plus what both bath houses share: their floor level, `face`, `stoop`, pools) and `baths`: the baths, a building you walk into (brief and sketches: `docs/bath-house.md`). Rooms are laid out in the landmark's frame; `run` builds a wall with doorways and a material per face (bands by height), `slab` a floor you can stand on, `tile` a textured level surface, `stoop` steps down to the street. Its floor clears the highest ground under it. Its materials (`bath*`, end of `materials.js`) are the only textured floors and ceilings in the game |
| `63-pool-hall` | `poolHall`: the second bath house, one vaulted room (brief: `docs/pool-hall.md`). Uses `bathKit` from `62-baths` (floor level, `run`, `slab`, `stoop`); its own helpers: `sheet` (a level polygon with holes, for a floor with pools cut out), `strip` (an upright quad turned to face a point), `basin` (a rimmed pool), `arch`. Layout numbers in `POOLH`. Materials `nym*` glow at all hours |
| `66-forum` | `forum`: the forum complex (zoning item 52), a landmark in two sizes (`m.n` 1 small, 2 large; `FORUM_DIMS`, `forumDims` in constants.js, `MARK_SIZES` in city-io.js for the editor's Size buttons). Square paved with the Paving shade's textures (`paveMats`, `gFill` from 78-paved-squares), colonnades, temple, gate, and a walk-in basilica built the baths' way (own `run`, `tileF`, `steps`; solids for floors and walls) |
| `67-sunken-arena` | `sunkenArena` (called from the `amph` landmark, `markAmphitheatre` in 60-marks-arenas): the arena dug out inside the ring of houses, 12 m deep: a walk at street level, two banks of eight rows with a walkway between, a podium round a sand floor, a wedge of stairs under each passage, half-step stairs in the quarters, two fighters of light. Pieces are patches between two `d` (metres in from the walk's edge) and two `t` (the oval's parameter). Opens the ground with the dig mask (`W3.exCtx`) and registers a pit with a polygon outline (`e.poly`, read by `pitAt` in walking.js); records `W3.arenas` for the crowd's ring on the sand (crowd-places.js). Own materials made at build time (`arenaMats`: `roof.arenaSand`, `wall.arenaRiser`) |
| `64-market` | the Market quarter (ZT.MARKET, items 8 and 33): `marketBlock` cuts a block by vaulted lanes (glass ridge, bronze ribs, lamps, a gateway arch at the street, a glass lantern over crossings) into ranges of shops built to every street line (`mkFront`: arcade `arcR3`, one neon line, blade signs, pipes' anchors), a brick dome with a lit eye over each shop (`mkDome`), courts, taller corner buildings, sharp noses cut off; the great hall on deep blocks. Helpers: `mkClip`/`mkRect` (polygon by half planes), `mkFlat` (a level polygon with holes), `mkWall`, `mkArchWall`, `mkBarrel`, `mkRibs`, `mkLunette`. Hook `marketStableHall` for the automata stable hall (item 35). Night lights (20 Dec 2026): a moving neon board in every street arch, blades about every 8 m, coloured dome eyes with a neon ring (`mkDome`), lantern strings zigzagging down the lanes with cloth banners, the gateways' gold arch and MERCATVS letters (`mkGateLights`, also used by the hall courts in 99-hand-landmarks); `marketLights()` (called after `infra`) strings lanterns across the market streets (or swags them along a front nothing faces) and draws every lantern and cord instanced (`mkString` collects them in `W3.mkLamps`; positions in `W3.mkCordLog` when set). Counts in `W3.marketLog` |
| `65-market-hall` | `marketHall(x, y, ang, size, length)`: the great market hall, walkable inside (item 37): a verdigris nave vault with a glass ridge, cross vaults with three-part lunette windows cut into it as true groins (`cutBarrel`, `cutRibs`), a travertine entrance arch with open bronze doors, an arched portal in each end, aisles of shops with small domes; inside great piers at the crossings, brick arcades (`mkArchWall`), two-storey arcades, upper galleries of shops on both long sides behind bronze balustrades (`balustrade`) with one stair per side, coffered ceilings, shops on every wall and both floors (`shopRun`), awning stalls, ring lamps; floor clears the highest ground, steps at the doors (`stoop`). `'full'` 62 x 26 m, `'short'` one cross vault. Placed by the Market quarter and by hand (marks `mhall`, `mhallS`); `W3.mhalls` lists each hall |
| `88-trench-life` | life in the excavated via (Nicolas, 20 Dec 2026): `trenchMats` (the dig's band over the shops `trStrata`, inscription `trInscr`, windows into the old city `trVit`/`trDig`/`trFres` with alphaTest arches, counter front `trInlay`, jar `trJar`, hologram menu `trMenu`) and `trenchPuff` (steam over the counters, one mesh). 90's trench uses them: every third shop arch a window (a half-buried `column` in `trDig`), one in five a counter, cables and lanterns parapet to parapet every 5 m (`cab`, `lightPts`), and `placesTrench` gives the crowd the floor, the stairs and the counters (`plTrench` in crowd-places.js) |
| `89-arch-homes` | people in the big masonry (street walk item 4b): homes, hung rooms, waterwheels and hoists in the viaducts' lower arches (`archHome`, from `W3.archHomes`, recorded by roads.js `bay`); `wallRooms`, called by 91 for runs of tall retaining wall, cuts the water edge's `weVault` into them with a tenant. Counts in `W3.archLog`, places in `W3.archAt` |
| `70-infra-bridges` | pipes and conduits, `clash` tests, skybridges between towers |
| `75-street-details`, `76-automata-hall` | zoning items 40, 67, 35: `crossShrine` and `autoShrine` (crossroads shrines at block corners of the insulae), `doorNiche` (`lotNiche` beside insula doors, `gateNiche` in villa gate piers), `streetMark` (the hand-placed `shrine` and `stable`), `automataHall`; glows drawn by `streetFlush`. Materials and `automatonMaterial(zoneType)` (item 62) in `04-world/street-mats.js`; `streetCorner` in `01-map/street-corner.js` |
| `97-boat-stops` | the water-bus pontoons and the harbour ferry's jetties (plans in `01-map/boats.js`, boats in `08-world/boats.js`, notes in docs/transport.md) |
| `98-metro` | metro M1, M2 and M3: tunnels, station halls (some on viaducts), stairs and kiosks, the change stairs (`ixPlan`), portals and cutting, viaducts (plans in `01-map/metro.js`, trains in `08-world/metro.js`, keep-out in `05-bound-keep.js`) |
| `98-hanging` | the hanging railway (Schwebebahn-style funiculars, 19 Dec 2026): riveted steel arches every 13 m over eight steep streets, two girders, steel river arches where four lines cross the gorge, and the stations carved out of the houses beside the street (`findFront`, `carveTris`, `carveSolids`; hall, back stair, passage, steel loggia and gallery). Plans (`hangLines`, `hangAt`, `hangRail`) in `01-map/hanging.js`, cars in `08-world/hanging.js` (`W3.hang`), pipes kept clear in `70-infra-bridges.js`; notes in docs/transport.md |
| `82-dead-ends` | the endings of dead ends (16 Dec 2026; sketches in `docs/dead-ends/`): `deadEnds()` in `01-map/heights-paths.js` finds every street, alley or walkway that stops in nothing; here each gets a fountain niche (`deFountain`), a pocket park (`dePark`), a wall of neon adverts (`deAdverts`), a round terrace in the pines at the fishbone's rib tips (`deGrove`: bench and spring, bench and shrine, or a lamp; a footpath on) or a quiet fountain and bench (`deQuiet`, the Villas and walkways). Built in the rest pass on the way's own strip. Hooks: `W3.clearings` (no forest tree there), `W3.restTrees` (trees a rest-pass builder plants; each grows with its tile), `W3.deadTrim` (the crowd keeps off the last metres); counts in `W3.deadLog` |
| `89-water-edge` | the working water edge (street walk item 4d, 18 Dec 2026; drawings in `docs/sea-river-edge/`): the kit the Embankment (kind `quay`, in 91) puts along river quays and the seafront: `weVault` (brick vaults in the quay wall with a tenant: pump room, eel smoker, boat store, ferry office, shrine; a pit floor and a dig in the terrain mask so you can walk in), `weCrane`, `weStall`, `weBarge`, `weBollard`, `weFireBowl`; sea only (`p.sea`): `weSheds` (boat sheds, fry stalls, net lofts), `weMole`, `weEnd` (end walls and a stair to the sand), `weBeach` (`p.beach`: slipway, boats hauled up). Frame `G(u, v)`: u along the quay, +v over the water, wall face at v 0.3, lower walk to v 6 at 0.6 m. Reads `boatStops()` if it exists (stretches kept free). Counts `W3.edgeLog`, positions `W3.edgeAt` |
| `94-state-eyes` | zoning item 66: `emperorOfLight` and `censusHall` (the hand-placed `emperor` and `census`, via `stateMark`), `eagleStandard` (pairs along avenues and the via triumphalis; at gates through the global `eagleAtGate`, which queues until a build); materials, `emperorDims` and `eagleAtGate` in `04-world/state-mats.js`; the still solid light `holoE` (holo-shader.js `still`) |
| `95-kerb-bays` | the kerb bays on the avenues, planned by `kerbBays` in sky-craft.js (`W3.skyPlan.bays`): dark field, bronze inlay and slot rings, warm edge light, posts with lamps |
| `80-blocks` | `romeBlock`, and the main loop over all blocks that decides what each block becomes (one branch per shade; Market quarter and Works share a marked placeholder branch) |
| `90-...` to `99-...` | towers over stations, excavated streets (and the garden avenue, `gardenVia`: three stepped levels of arcades with hanging gardens, footbridges, stairs and a vault under every street that crosses or meets it; `excCross` in constants.js finds those; the excavated via, `EXC.trench.under`, also runs on under crossing streets in a low vaulted passage: `excRuns` joins its runs and lists those stretches in `run.cover`, the ground stays over them, the street is a lid in `pitAt`, and `excStairs` keeps stairs out of them), level roads with retaining walls, steps, zigzag stairs and stair towers on roads over 45 % (`zigzag`, `stairTower`; the plan in `01-map/zigzag-stairs.js`), processional ways and aqueduct water, street life (fountains, stalls, plaques, holograms), deck shops, station stoas, hand-placed landmarks |

## Conventions that matter

- **Coordinates:** map `(x, y)` in metres is world `(x, z)`; height is `y`. `WORLD` is 1600 for most cities and set per city by `setWorld(W)` (saved as `meta.world`); the cells stay 8 m (heights) and 2 m (zones), only their number changes.
- **Merged geometry:** `quad('W:key', ...)` adds to the wall bucket for material `m.wall[key]`; `'R:key'` adds to
  the roof bucket `m.roof[key]`. Wall UVs are in metres, so textures tile with `canvasTex(..., 1/20, 1/20)` (20 m a tile).
- **Frames:** `frame(cx, cy, angle)` returns `pt(u, v)`: u along the street, v into the block. Most building code is
  written in (u, v).
- **Collision:** call `solid(polygon, y0, y1)` for anything you can't walk through. You stand on the top of any solid
  within a 1.2 m step of your feet, and walk under one that starts more than 1.7 m above them: floors, stairs and
  doorways inside a building are all just solids (`62-baths.js`). A solid lower than 1.2 m is a step, not a barrier.
- **Which way a face points:** `wall(key, p, q, ...)` faces the left of the direction p to q in the frame's (u, v);
  a level polygon given in the order of `box()`'s corners faces down. Most materials are two-sided, so it only shows
  with one-sided ones and with pictures and lettering, which come out mirrored on a wall drawn the wrong way round.
- **Night light:** a material with `userData.lit = k` gets emissive intensity k at night. Neon-only materials
  (`MeshBasicMaterial`) are always bright.
- **No randomness:** variety comes from `hash2(a, b)` of positions, so every build is identical. Keep it that way:
  the build check relies on it.
- **Single file at the end:** no imports between files. Everything is joined into one script in the order in
  `src/js/ORDER`, so a file can use anything defined in an earlier one (and functions defined anywhere).

## Large cities: tiles

A city larger than 1.6 km (`tiledWorld()`) is not built whole. `buildWorld` builds once what is not a block:
terrain, roads, stations, and `buildBuildings` with `W3.buildPart = 'rest'` (station towers, excavated and level roads,
street life, stoas, landmarks except the megastructure). Then `tilesInit` groups the blocks into 400 m tiles by where
their middle lies (the megastructure is a tile of its own) and builds a plain massing for each. Every frame
`tilesUpdate` drops the tiles left behind and builds the nearest missing one with `W3.buildPart = 'blocks'`
(blocks, skybridges, pipes, columns, trees of the tile's square). Solids built for a tile carry its id (`s.t`) and
leave the grid with it. `W3.tileSync = true` (set by the test tools) builds every needed tile at once.

## Testing hooks

- `python3 tools/test/baths.py` renders views placed in the baths' own frame and walks through the building on foot
  with the game's collision (in at the portico, up the stair, round the gallery); `--type poolhall` does the same for
  the pool hall; `W3.baths` holds each one's type and floor.

- `W3.liftLog = []` set before a build collects `[x, z, foot height, climb, bridge length]` for every stair tower on
  the roads too steep for zigzags (`stairTower` in 91-level-roads-processional.js); `W3.zigLog = []` one line per
  zigzag stair, `W3.stairTowerLog = []` each tower's way up for the walking tests.
- `W3.towerLog = []` set before a build collects `[shade, height, plot width, plot depth]` for every tower of the
  Temple quarter, Academy plaza and Imperial skyline (tallest tower per shade without rendering).
- `W3.testRegion = { x, z, r }` set before a build keeps only the blocks within r metres (used by `spot.py` and
  `views.py --near/--fast`). The test tools share browser slots (`common.py`): `open_page(area=True)` takes one,
  anything else the whole machine.
- `python3 tools/test/streets.py` (`npm run streets`) checks every street without drawing (`streetcheck.js` holds the
  rules; add new ones there). Run it after any change to roads, house fronts or landmarks.
- The test tools stop the animation loop and draw frames themselves (`draw_now` in `tools/test/common.py`).
