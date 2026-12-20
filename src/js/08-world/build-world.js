/* the open mouth of each metro stair (W3.wellHoles, from 98-metro.js): level paving laid over it at street height,
   by the streets (roads.js) or the builders, is cut out of the finished meshes so the steps show. Each mesh's own
   attributes are carried over, interpolated where a triangle is cut. */
function wellCut(city) {
  const keep = new Set(['nymStep', 'nymFloor', 'nymCeil', 'patina'].map(k => W3.mats.roof[k]));
  const holes = (W3.wellHoles || [])
    .filter(h => h.top != null)
    .map(h => {
      let x0 = Infinity,
        x1 = -Infinity,
        z0 = Infinity,
        z1 = -Infinity,
        ar = 0;
      h.forEach((p, k) => {
        const q = h[(k + 1) % h.length];
        x0 = Math.min(x0, p[0]);
        x1 = Math.max(x1, p[0]);
        z0 = Math.min(z0, p[1]);
        z1 = Math.max(z1, p[1]);
        ar += p[0] * q[1] - q[0] * p[1];
      });
      return { h, top: h.top, x0, x1, z0, z1, sg: ar > 0 ? 1 : -1 };
    });
  if (!holes.length) return;
  // > 0: outside edge k of the mouth
  const side = (H, k, x, z) => {
    const p = H.h[k],
      q = H.h[(k + 1) % H.h.length];
    return -H.sg * ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]));
  };
  const meshes = [];
  city.traverse(o => {
    // (not the ground, which the stair already digs through its own mask; not moved or turned pieces)
    if (
      o.isMesh &&
      !o.isInstancedMesh &&
      !(o.material && o.material.userData && o.material.userData.exTex) &&
      o.geometry &&
      o.geometry.attributes.position &&
      !keep.has(o.material) &&
      (o.updateMatrix(), o.matrix.equals(new THREE.Matrix4()))
    )
      meshes.push(o);
  });
  for (const m of meshes) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox,
      hs = holes.filter(
        H =>
          bb.min.x < H.x1 &&
          bb.max.x > H.x0 &&
          bb.min.z < H.z1 &&
          bb.max.z > H.z0 &&
          bb.min.y < H.top + 1.2 &&
          bb.max.y > H.top - 0.15
      );
    if (!hs.length) continue;
    let g = m.geometry;
    const P0 = g.index ? g.index.count : g.attributes.position.count,
      idx = k => (g.index ? g.index.getX(k) : k),
      pos = g.attributes.position;
    // which triangles to cut: level ones in a mouth's box, at its height
    const hitOf = t => {
      const a = idx(t * 3),
        b = idx(t * 3 + 1),
        c = idx(t * 3 + 2),
        xs = [pos.getX(a), pos.getX(b), pos.getX(c)],
        ys = [pos.getY(a), pos.getY(b), pos.getY(c)],
        zs = [pos.getZ(a), pos.getZ(b), pos.getZ(c)];
      if (
        Math.max(...ys) - Math.min(...ys) >
        0.3 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs))
      )
        return null;
      return hs.find(
        H =>
          Math.min(...xs) < H.x1 &&
          Math.max(...xs) > H.x0 &&
          Math.min(...zs) < H.z1 &&
          Math.max(...zs) > H.z0 &&
          Math.min(...ys) > H.top - 0.15 &&
          Math.max(...ys) < H.top + 1.2
      );
    };
    const T = P0 / 3,
      hits = [];
    for (let t = 0; t < T; t++) {
      const H = hitOf(t);
      if (H) hits.push([t, H]);
    }
    if (!hits.length) continue;
    const names = Object.keys(g.attributes),
      out = Object.fromEntries(names.map(n => [n, []])),
      hitMap = new Map(hits),
      vert = k =>
        names.map(n => {
          const A = g.attributes[n],
            v = [];
          for (let c = 0; c < A.itemSize; c++) v.push(A.array[k * A.itemSize + c]);
          return v;
        }),
      emit = v => names.forEach((n, i) => out[n].push(...v[i])),
      mix = (a, b, t) => a.map((arr, i) => arr.map((c, j) => c + (b[i][j] - c) * t)),
      pi = names.indexOf('position');
    for (let t = 0; t < T; t++) {
      const tri = [0, 1, 2].map(k => vert(idx(t * 3 + k))),
        H = hitMap.get(t);
      if (!H) {
        tri.forEach(emit);
        continue;
      }
      // the triangle less the (convex) mouth: peel off the part outside each edge in turn
      let rem = tri;
      for (let k = 0; k < H.h.length && rem.length >= 3; k++) {
        const o = [],
          n = [];
        for (let q = 0; q < rem.length; q++) {
          const a = rem[q],
            c = rem[(q + 1) % rem.length],
            da = side(H, k, a[pi][0], a[pi][2]),
            dc = side(H, k, c[pi][0], c[pi][2]);
          (da > 0 ? o : n).push(a);
          if (da > 0 !== dc > 0) {
            const v = mix(a, c, da / (da - dc));
            o.push(v);
            n.push(v);
          }
        }
        for (let q = 1; q + 1 < o.length; q++) [o[0], o[q], o[q + 1]].forEach(emit);
        rem = n;
      }
    }
    const ng = new THREE.BufferGeometry();
    names.forEach(n => ng.setAttribute(n, new THREE.Float32BufferAttribute(out[n], g.attributes[n].itemSize)));
    ng.computeBoundingBox();
    ng.computeBoundingSphere();
    m.geometry = ng;
    g.dispose();
    W3.wellCuts = (W3.wellCuts || 0) + hits.length;
  }
}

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
  neglectRefresh(); // the districts' patterns for the window lights (04-world/neglect-light.js)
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
  W3.digGrid = new Map();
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
  metroHumps(profiles); // streets cross the metro's cuttings on bridges (roads.js)
  levelJunctions(profiles); // one height where roads meet (roads.js)
  buildPaths(city, profiles);
  buildStations(city, profiles);
  W3.skyPlan = skyPlan(profiles); // the flying craft's lanes, before the buildings, which keep clear of them (sky-craft.js)
  // tests only: W3.testRegion = { x, z, r } builds just the blocks near one spot, for quick looks (tools/test/spot.py)
  const R = W3.testRegion,
    near = b => !R || b.outer.some(q => Math.hypot(q[0] - R.x, q[1] - R.z) < R.r);
  W3.megaCores = [];
  for (const l of W3.megaLights || []) W3.scene.remove(l);
  W3.megaLights = [];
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
    wellCut(city);
    buildRomeStreets(city, profiles);
    buildColumns(city);
    buildLamps(city, profiles);
    tilesInit(city, extractBlocks().filter(near));
    tilesUpdate(R ? R.x : S.spawn.x, R ? R.z : S.spawn.y, true);
  } else {
    buildBuildings(city, extractBlocks().filter(near));
    wellCut(city);
    buildRomeStreets(city, profiles);
    buildColumns(city);
    buildTrees(city, profiles);
    buildLamps(city, profiles);
  }
  // everything that moves (trains, trams, flying craft, airships) in one group, so tests can hide it
  const moving = (W3.moving = new THREE.Group());
  city.add(moving);
  buildTrains(moving, profiles);
  W3.movers = [R2SIGNS.step, SIGNANIM.step, MKTLIGHT.step];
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
const MEGA_LAMP = 2; // the core's lights at full night (61-megastructure.js)
function megaCoreFlicker(dt) {
  const mt = W3.mats.wall.neonCore,
    nf = W3.night || 0,
    lvl = 0.5 + 0.5 * nf;
  if (W3.moving && !W3.moving.visible) {
    mt.color.copy(mt.userData.neon).multiplyScalar(lvl);
    for (const l of W3.megaLights || []) l.intensity = MEGA_LAMP * nf;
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
  for (const l of W3.megaLights || []) l.intensity = MEGA_LAMP * nf * fl;
  const on = f2 > 0.86 && hash2(k, 3.3) > 0.55;
  for (const a of W3.megaArcs) a.visible = on;
}
