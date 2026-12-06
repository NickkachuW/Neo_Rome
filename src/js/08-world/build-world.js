/* ---------- build everything ---------- */
function buildWorld() {
  if (W3.city) {
    disposeGroup(W3.city);
    W3.scene.remove(W3.city);
  }
  const city = (W3.city = new THREE.Group());
  W3.scene.add(city);
  ensureMasks();
  W3.solids = [];
  W3.solidGrid = new Map();
  W3.pitGrid = new Map();
  W3.pitHoles = [];
  W3.formal = new Uint8Array(ZN * ZN);
  W3.deckGrid = new Map();
  W3.archFalls = [];
  W3.dbgUsed = [];
  W3.levelGrid = new Map();
  W3.cutQuads = [];
  W3.retain = [];
  W3.moverGrid = new Map();
  W3.trains = [];
  W3.rcols = [];
  W3.openGrid = new Map();
  buildTerrain(city);
  const profiles = (W3.profiles = S.paths.map(p => ({ p, pr: pathProfile(p) })).filter(o => o.pr.n >= 2));
  buildPaths(city, profiles);
  buildStations(city, profiles);
  // tests only: W3.testRegion = { x, z, r } builds just the blocks near one spot, for quick looks (tools/test/spot.py)
  const R = W3.testRegion,
    near = b => !R || b.outer.some(q => Math.hypot(q[0] - R.x, q[1] - R.z) < R.r);
  buildBuildings(city, extractBlocks().filter(near));
  buildRomeStreets(city, profiles);
  buildColumns(city);
  buildTrees(city, profiles);
  buildLamps(city, profiles);
  // everything that moves (trains, trams, flying craft, airships) in one group, so tests can hide it
  const moving = (W3.moving = new THREE.Group());
  city.add(moving);
  buildTrains(moving, profiles);
  W3.movers = [];
  buildMovers(moving, profiles);
  // three r128 culls instanced meshes by the bounds of one copy at the origin; keep them all drawn
  city.traverse(o => {
    if (o.isInstancedMesh) o.frustumCulled = false;
  });
  W3.builtVersion = cityVersion;
}
