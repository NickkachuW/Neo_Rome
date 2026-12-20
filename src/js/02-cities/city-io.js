/* Landmarks with a height setting: m.n is their height in floors of 3.6 m (for the megastructure m.n is its
   levels). A mark saved without m.n keeps the height it always had, varied by its position. */
const MARK_FLOORS = {
  pagoda: { min: 20, max: 90, def: 50 },
  temple: { min: 20, max: 90, def: 45 },
  emperor: { min: 6, max: 18, def: 10 } // the whole monument, plinth and figure (94-state-eyes)
};
/* Landmarks with a size choice instead: m.n is the size (1 small, 2 large); saved without m.n they are large */
const MARK_SIZES = {
  forum: {
    def: 2,
    opts: [
      [1, 'Small'],
      [2, 'Large']
    ]
  }
};
function packPaths() {
  return S.paths.map(p => ({
    id: p.id,
    k: p.kind,
    l: p.level,
    h: p.h,
    c: p.closed ? 1 : 0,
    w: p.water ? 1 : 0,
    ...(p.arch ? { a: p.arch } : {}), // a deck kept this high over water, for boats (pathProfile)
    ...(p.stone ? { s: 1 } : {}), // a stone bridge where it crosses water: hump, low arches, cutwaters (roads.js)
    ...(p.bridged ? { b: 1 } : {}), // a bridged alley (zoning item 75): skybridges across it
    p: p.pts.flatMap(q => [Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10, q.c ? 1 : 0])
  }));
}
function unpackPaths(arr) {
  const out = [];
  for (const a of arr || []) {
    if (!KINDS[a.k] || !Array.isArray(a.p)) continue;
    const pts = [];
    for (let i = 0; i + 2 < a.p.length; i += 3) pts.push({ x: +a.p[i], y: +a.p[i + 1], c: a.p[i + 2] ? 1 : 0 });
    if (pts.length < 2) continue;
    out.push({
      id: nextId++,
      kind: a.k,
      level: ['ground', 'bridge', 'elev', 'flat'].includes(a.l) ? a.l : 'ground',
      h: clamp(+a.h || 8, 3, 60),
      closed: !!a.c,
      water: !!a.w,
      ...(+a.a > 0 ? { arch: clamp(+a.a, 3, 30) } : {}),
      ...(a.s ? { stone: 1 } : {}),
      bridged: !!a.b && a.k === 'alley', // saves from before 12 Dec 2026 had bridged streets: those load as plain streets
      pts
    });
  }
  return out;
}
function packTerrain() {
  const q = new Int16Array(HV * HV);
  for (let i = 0; i < q.length; i++) q[i] = Math.round(S.hm[i] * 20);
  return { v: 1, n: HN, data: b64FromBytes(new Uint8Array(q.buffer)) };
}
function unpackTerrain(t) {
  if (!t || t.n !== HN || typeof t.data !== 'string') return false;
  const u = bytesFromB64(t.data);
  if (u.length !== HV * HV * 2) return false;
  const q = new Int16Array(u.buffer);
  for (let i = 0; i < q.length; i++) S.hm[i] = q[i] / 20;
  return true;
}
function packZones() {
  const out = [];
  let i = 0;
  const z = S.zone,
    n = z.length;
  while (i < n) {
    const v = z[i];
    let run = 1;
    while (i + run < n && z[i + run] === v && run < 0xffffff) run++;
    out.push(v, run & 255, (run >> 8) & 255, (run >> 16) & 255);
    i += run;
  }
  return { v: 1, n: ZN, rle: b64FromBytes(new Uint8Array(out)) };
}
function unpackZones(zd) {
  if (!zd || zd.n !== ZN || typeof zd.rle !== 'string') return false;
  const u = bytesFromB64(zd.rle);
  let k = 0;
  S.zone.fill(0);
  for (let i = 0; i + 3 < u.length; i += 4) {
    const run = u[i + 1] | (u[i + 2] << 8) | (u[i + 3] << 16);
    if (k + run > S.zone.length) return false;
    S.zone.fill(u[i], k, k + run);
    k += run;
  }
  return true;
}
function packMeta() {
  return {
    v: SAVE_VERSION,
    savedAt: Date.now(),
    paths: packPaths(),
    stations: S.stations.map(q => [Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10, q.cover ? 1 : 0]),
    views: (S.views || []).map(v => [
      String(v.n).slice(0, 60),
      +v.x.toFixed(1),
      +v.z.toFixed(1),
      +v.y.toFixed(1),
      +v.yaw.toFixed(2),
      +v.pitch.toFixed(2),
      +(+v.t).toFixed(2)
    ]),
    marks: S.marks.map(q => {
      const o = [Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10, q.t, Math.round(q.a * 100) / 100];
      if (q.n) o.push(q.n);
      return o;
    }),
    bounds: packBounds(),
    spawn: { x: S.spawn.x, y: S.spawn.y, a: S.spawn.a },
    sun: S.sun,
    style: MODE.cur,
    world: WORLD
  };
}
function applyCity(c) {
  if (!c || !c.meta) return false;
  c = migrateCity(c);
  if (!c) return false;
  const hm = S.hm.slice(),
    zone = S.zone.slice(),
    W0 = WORLD;
  setWorld(+c.meta.world || 1600);
  if (!unpackTerrain(c.terrain) || !unpackZones(c.zones)) {
    setWorld(W0);
    S.hm.set(hm);
    S.zone.set(zone);
    return false;
  }
  /* Cities saved before districts have none, except a 3.2 km city, which is taken to be the built-in one saved before
     20 Dec 2026 and gets its districts */
  if (c.districts || WORLD !== 3200) unpackDistricts(c.districts);
  else unpackDistricts(Object.assign({ list: districtDefaults() }, SHOWCASE_DISTRICT_GRID));
  S.paths = unpackPaths(c.meta.paths);
  S.bounds = unpackBounds(c.meta.bounds); // saves from before the boundaries of light have none
  S.stations = (Array.isArray(c.meta.stations) ? c.meta.stations : [])
    .filter(q => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]))
    .map(q => ({ x: +q[0], y: +q[1], cover: q[2] ? 1 : 0 }));
  S.marks = (Array.isArray(c.meta.marks) ? c.meta.marks : [])
    .filter(q => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]) && MARKS[q[2]])
    .map(q => {
      const m = { x: +q[0], y: +q[1], t: q[2], a: +q[3] || 0 };
      const mf = MARK_FLOORS[m.t];
      if (isFinite(q[4]) && +q[4] > 0)
        m.n = mf
          ? clamp(Math.round(+q[4]), mf.min, mf.max)
          : MARK_SIZES[m.t]
            ? clamp(Math.round(+q[4]), 1, MARK_SIZES[m.t].opts.length)
            : clamp(Math.round(+q[4]), 1, 12);
      return m;
    });
  S.views = (Array.isArray(c.meta.views) ? c.meta.views : [])
    .filter(v => Array.isArray(v) && v.length >= 7 && v.slice(1).every(isFinite))
    .map(v => ({
      n: String(v[0]),
      x: +v[1],
      z: +v[2],
      y: +v[3],
      yaw: +v[4],
      pitch: +v[5],
      t: +v[6]
    }));
  const sp = c.meta.spawn || {};
  S.spawn = {
    x: clamp(+sp.x || WORLD / 2, 0, WORLD),
    y: clamp(+sp.y || WORLD / 2, 0, WORLD),
    a: +sp.a || 0
  };
  S.sun = clamp(isFinite(+c.meta.sun) ? +c.meta.sun : 9, 0, 24);
  if (typeof syncViews === 'function' && $('pos-views')) syncViews();
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
  return true;
}
/* saves carry a version; older ones are brought forward here, one step at a time */
function migrateCity(c) {
  const v = +(c.meta.v || 1);
  if (v > SAVE_VERSION) return null;
  // v1 -> v2: cities from the Walkable City Designer's Rome mode; nothing in them changes
  // v2 -> v3: Twin insulae and Forum core are no longer shades, and Stepped insulae stop at 20 floors (zoning plan,
  // items 7, 14, 5). Their slots now hold Market quarter and Works, so old cells are repainted here.
  if (v < 3 && c.zones && typeof c.zones.rle === 'string') c.zones.rle = migrateZonesV3(c.zones.rle);
  c.meta.v = SAVE_VERSION;
  return c;
}
/* The v2 -> v3 zone conversion, on the raw bytes (type in the top three bits, height step in the low five; types
   8 to 11 use the spare values 0 to 3 with a nonzero step):
   - Twin insulae (type 8, step x1) -> Stacked insulae (7, x1) at the same floors;
   - Forum core (type 10, step x3) -> Temple quarter (6, x3) at the same floors, raised to 15 where lower;
   - Stepped insulae (5, x1) above 20 floors -> 20. */
function migrateZonesV3(rle) {
  const u = bytesFromB64(rle);
  for (let i = 0; i + 3 < u.length; i += 4) {
    const b = u[i],
      hi = b >> 5,
      st = b & 31;
    if (hi === 0 && st) u[i] = (7 << 5) | st;
    else if (hi === 2 && st) u[i] = (6 << 5) | Math.max(st, 5);
    else if (hi === 5 && st > 20) u[i] = (5 << 5) | 20;
  }
  return b64FromBytes(u);
}
function packCity() {
  return {
    format: 'walkable-city',
    meta: packMeta(),
    terrain: packTerrain(),
    zones: packZones(),
    districts: packDistricts()
  };
}

/* ================= starting maps ================= */
function blankCity(W) {
  setWorld(W || 1600);
  S.paths = [];
  S.bounds = [];
  S.stations = [];
  S.marks = [];
  S.views = [];
  S.hm.fill(4);
  S.zone.fill(0);
  S.dist.fill(0);
  S.districts = [];
  S.spawn = { x: WORLD / 2, y: WORLD / 2, a: 0 };
  S.sun = 9;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}
