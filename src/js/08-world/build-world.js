/* ---------- build everything ---------- */
function buildWorld() {
  if (W3.city) {
    disposeGroup(W3.city);
    W3.scene.remove(W3.city);
  }
  const city = (W3.city = new THREE.Group());
  crowdReset(); // lanes and spots from this build wait for its crowd
  placesReset(); // and so do the places the builders record (crowd-places.js)
  W3.scene.add(city);
  ensureMasks();
  W3.solids = [];
  W3.solidGrid = new Map();
  W3.pitGrid = new Map();
  W3.pitHoles = [];
  W3.wellHoles = [];
  W3.arenas = []; // each sunken arena: middle, floor height, radius of the stone in it (67-sunken-arena.js)
  W3.formal = new Uint8Array(ZN * ZN);
  W3.deckGrid = new Map();
  W3.archFalls = [];
  W3.waterBays = []; // the openings of arches over the river, for the boats (roads.js, boats.js)
  W3.archHomes = []; // the lower arches of the viaducts (roads.js), some filled with homes (89-arch-homes.js)
  W3.dbgUsed = [];
  W3.levelGrid = new Map();
  W3.cutQuads = [];
  W3.retain = [];
  W3.moverGrid = new Map();
  W3.trains = [];
  W3.trams = [];
  W3.statueLog = [];
  STAT_LIST.length = 0;
  W3.rcols = [];
  W3.baths = []; // where each baths stands and its floor height (62-baths.js), for the test tools
  W3.mhalls = []; // each market hall: middle, direction, size, floor height (65-market-hall.js)
  W3.openGrid = new Map();
  lifeReset(); // crowd-interiors.js
  buildTerrain(city);
  const profiles = (W3.profiles = S.paths.map(p => ({ p, pr: pathProfile(p) })).filter(o => o.pr.n >= 2));
  gradeAvenues(profiles); // avenues keep to their longest incline (roads.js)
  levelJunctions(profiles); // one height where roads meet (roads.js)
  buildPaths(city, profiles);
  buildStations(city, profiles);
  W3.skyPlan = skyPlan(profiles); // the flying craft's lanes, before the buildings, which keep clear of them (sky-craft.js)
  // tests only: W3.testRegion = { x, z, r } builds just the blocks near one spot, for quick looks (tools/test/spot.py)
  const R = W3.testRegion,
    near = b => !R || b.outer.some(q => Math.hypot(q[0] - R.x, q[1] - R.z) < R.r);
  W3.megaCores = [];
  W3.megaFloors = [];
  W3.scrPos = new Map();
  W3.sunkLots = [];
  W3.megaArcs = [];
  W3.tiles = null;
  if (tiledWorld()) {
    // a large city: what is not a block is built once, the blocks tile by tile around the player (tiles.js)
    W3.buildPart = 'rest';
    W3.markOk = m => m.t !== 'mega';
    try {
      buildBuildings(city, []);
    } finally {
      W3.buildPart = null;
      W3.markOk = null;
    }
    buildRomeStreets(city, profiles);
    buildColumns(city);
    buildLamps(city, profiles);
    tilesInit(city, extractBlocks().filter(near));
    tilesUpdate(R ? R.x : S.spawn.x, R ? R.z : S.spawn.y, true);
  } else {
    buildBuildings(city, extractBlocks().filter(near));
    buildRomeStreets(city, profiles);
    buildColumns(city);
    buildTrees(city, profiles);
    buildLamps(city, profiles);
  }
  // everything that moves (trains, trams, flying craft, airships) in one group, so tests can hide it
  const moving = (W3.moving = new THREE.Group());
  city.add(moving);
  buildTrains(moving, profiles);
  W3.movers = [R2SIGNS.step];
  if (W3.megaCores.length || (W3.tiles && S.marks.some(m => m.t === 'mega'))) W3.movers.push(megaCoreFlicker);
  buildMovers(moving, profiles);
  buildCrowds(moving, profiles); // people and automata on the pavements near the player (crowds.js)
  placesWorld(profiles); // stairways, escalators, rings at monuments; then the squares, markets and doors recorded (crowd-places.js)
  placesFlush();
  crowdLaterFlush(); // the people inside the walk-in buildings (crowd-interiors.js)
  // three r128 culls instanced meshes by the bounds of one copy at the origin; keep them all drawn
  city.traverse(o => {
    if (o.isInstancedMesh) o.frustumCulled = false;
  });
  W3.builtVersion = cityVersion;
}

/* The neon of the megastructure's core: low power by day, a constant shimmer, now and then a stutter and a crackle of
   arcs at the dome. Steady while the test tools hide everything that moves, so their renders compare cleanly. */
function megaCoreFlicker(dt) {
  const mt = W3.mats.wall.neonCore,
    nf = W3.night || 0,
    lvl = 0.5 + 0.5 * nf;
  if (W3.moving && !W3.moving.visible) {
    mt.color.copy(mt.userData.neon).multiplyScalar(lvl);
    for (const a of W3.megaArcs) a.visible = false;
    return;
  }
  const t = (W3.coreT = (W3.coreT || 0) + dt),
    k = Math.floor(t * 14),
    f1 = hash2(k, 7.3),
    f2 = hash2(Math.floor(t * 0.8), 2.1);
  let fl = 1 - 0.07 * f1;
  if (f2 > 0.8 && f1 > 0.5) fl *= 0.5 + 0.3 * hash2(k, 1.1);
  if (nf < 0.5 && f2 > 0.6 && f1 > 0.82) fl *= 0.55;
  mt.color.copy(mt.userData.neon).multiplyScalar(lvl * fl);
  W3.mats.megaGlow.opacity = 0.16 * lvl * fl;
  const on = f2 > 0.86 && hash2(k, 3.3) > 0.55;
  for (const a of W3.megaArcs) a.visible = on;
}
