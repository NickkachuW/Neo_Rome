/* The geometry audit, run inside the game's page by geoaudit.py (nothing is drawn).
   It builds the city once without its blocks, then every tile in turn, and measures what was built against the ground:

   plinth   blank foundation walls (the 'plinth' material) standing more than a step out of the ground
   buried   level surfaces (floors, paving, pool bottoms, water) that lie under the terrain: the ground shows through
   door     doors whose threshold hangs over the ground with no steps, or sits under it
   column   columns whose foot hangs in the air, or is sunk in the ground
   bare     ground in a built shade that nothing covers (no paving, no building): it shows as flat colour
   plain    paving at ground level in a material without any texture: it shows as a blank sheet
   roadend  a road that ends above or below the road (or stairway, quay, walkway) or ground it should meet
   step     two road surfaces over the same spot at heights 0.3 to 1.5 m apart: a ledge where there should be one surface
   lowbridge  a road passing under another with less than a storey between the two surfaces
   guide    tram guide lines that float over, or sink under, the road they run on

   Returns { meta, findings: { check: [ { x, z, y, v, n, ... } ] }, totals }.  x z is the worst point of each finding. */
async opts => {
  const T0 = performance.now(),
    O = Object.assign({ tiles: null, cell: 12, bare: true }, opts || {}),
    AUD = { doors: [], restCols: null, restDoors: 0 };
  /* ---------- hooks: doors as they are built, the columns of the part that is not blocks, no tiles by themselves ---------- */
  const _pd = placesDoor,
    _ti = tilesInit,
    _tu = tilesUpdate;
  placesDoor = function (x, z, y, nx, nz, w) {
    const l = Math.hypot(nx, nz) || 1;
    AUD.doors.push([x, z, y, nx / l, nz / l, w]);
    return _pd.apply(this, arguments);
  };
  tilesInit = function (c, b) {
    AUD.restCols = W3.rcols.slice();
    return _ti(c, b);
  };
  tilesUpdate = function () {};
  replaceCity(window[O.city], '');
  if (!W3.scene) initWorld();
  W3.testRegion = null;
  try {
    buildWorld();
  } finally {
    tilesUpdate = _tu;
    tilesInit = _ti;
  }
  const tBuild = performance.now() - T0;
  if (!W3.tiles) return { error: 'this audit is written for the tiled cities' };

  /* ---------- helpers ---------- */
  const names = new Map();
  (function walk(o, p, d) {
    if (!o || d > 3) return;
    for (const k in o) {
      const v = o[k];
      if (v && v.isMaterial) {
        if (!names.has(v)) names.set(v, p + k);
      } else if (v && typeof v === 'object' && !v.isTexture && !ArrayBuffer.isView(v)) walk(v, p + k + '.', d + 1);
    }
  })(W3.mats, '', 0);
  const matName = o => {
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    return names.get(m) || '?';
  };
  const megas = S.marks.filter(m => m.t === 'mega').map(m => [m.x, m.y, (MARKS.mega.r || 232) + 20]);
  const inMega = (x, z) => megas.some(m => (x - m[0]) ** 2 + (z - m[1]) ** 2 < m[2] * m[2]);
  // the mask of ground that is dug away (excavated streets, cuts for level roads): the terrain is not drawn there
  let exA = null,
    exN = 0,
    exK = 0;
  if (W3.exCtx) {
    exN = W3.exCtx.canvas.width;
    exK = W3.exK;
    const d = W3.exCtx.getImageData(0, 0, exN, exN).data;
    exA = new Uint8Array(exN * exN);
    for (let i = 0; i < exA.length; i++) exA[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  }
  const dug = (x, z) => {
    if (pitAt(x, z, -1e9) !== null) return true;
    if (!exA) return false;
    const i = Math.min(exN - 1, Math.max(0, (x * exK) | 0)),
      j = Math.min(exN - 1, Math.max(0, (z * exK) | 0));
    return exA[j * exN + i] === 1;
  };
  const gAt = (x, z) => Math.max(hAt(clamp(x, 0, WORLD), clamp(z, 0, WORLD)), WATER);
  const inWorld = (x, z) => x > 2 && z > 2 && x < WORLD - 2 && z < WORLD - 2;

  /* findings are gathered per cell of O.cell metres and merged into spots afterwards */
  const CELL = O.cell,
    CN = Math.ceil(WORLD / CELL),
    acc = {};
  const note = (check, x, z, y, v, amount, extra) => {
    const A = acc[check] || (acc[check] = new Map()),
      k = Math.min(CN - 1, Math.max(0, (z / CELL) | 0)) * CN + Math.min(CN - 1, Math.max(0, (x / CELL) | 0));
    let e = A.get(k);
    if (!e) A.set(k, (e = { v: -Infinity, amount: 0, n: 0 }));
    e.amount += amount;
    e.n++;
    if (v > e.v) {
      e.v = v;
      e.x = x;
      e.z = z;
      e.y = y;
      e.extra = extra;
    }
  };
  const merge = (check, byAmount) => {
    const A = acc[check],
      out = [];
    if (!A) return out;
    const seen = new Set();
    for (const k0 of A.keys()) {
      if (seen.has(k0)) continue;
      const st = [k0],
        f = { v: -Infinity, amount: 0, n: 0, cells: 0 };
      seen.add(k0);
      while (st.length) {
        const k = st.pop(),
          e = A.get(k),
          ci = k % CN,
          cj = (k / CN) | 0;
        f.amount += e.amount;
        f.n += e.n;
        f.cells++;
        if (e.v > f.v) Object.assign(f, { v: e.v, x: e.x, z: e.z, y: e.y, extra: e.extra });
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++) {
            const i = ci + a,
              j = cj + b,
              k2 = j * CN + i;
            if (i < 0 || j < 0 || i >= CN || j >= CN || seen.has(k2) || !A.has(k2)) continue;
            seen.add(k2);
            st.push(k2);
          }
      }
      out.push(
        Object.assign(
          { x: +f.x.toFixed(1), z: +f.z.toFixed(1), y: +f.y.toFixed(1), v: +f.v.toFixed(2), amount: +f.amount.toFixed(1), n: f.n },
          f.extra || {},
          inMega(f.x, f.z) ? { mega: 1 } : {}
        )
      );
    }
    return byAmount ? out.sort((a, b) => b.amount - a.amount) : out.sort((a, b) => b.v * Math.sqrt(1 + b.amount) - a.v * Math.sqrt(1 + a.amount));
  };

  /* ---------- the coverage map: 1 m cells that some surface covers, seen from above ---------- */
  const CW = Math.ceil(WORLD),
    cov = O.bare ? new Uint8Array(CW * CW) : null;
  const cover = (ax, az, bx, bz, cx, cz) => {
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
      x1 = Math.min(CW - 1, Math.floor(Math.max(ax, bx, cx))),
      z0 = Math.max(0, Math.floor(Math.min(az, bz, cz))),
      z1 = Math.min(CW - 1, Math.floor(Math.max(az, bz, cz)));
    const d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(d) < 0.02) return;
    const id = 1 / d;
    for (let j = z0; j <= z1; j++) {
      const pz = j + 0.5;
      for (let i = x0; i <= x1; i++) {
        const px = i + 0.5,
          u = ((px - ax) * (cz - az) - (cx - ax) * (pz - az)) * id,
          v = ((bx - ax) * (pz - az) - (px - ax) * (bz - az)) * id;
        if (u >= -0.02 && v >= -0.02 && u + v <= 1.02) cov[j * CW + i] = 1;
      }
    }
  };

  /* ---------- one pass over a group's meshes: coverage, buried surfaces, plinth walls, guide lines ---------- */
  const V = new THREE.Vector3(),
    stats = { tris: 0, meshes: 0 };
  const ROADISH = /^(street|avenue|alley|foot|walk|rail|escal)/,
    STRUCT = /^(aqueduct|conc|girder|abut|balus|pier|railing)/; // piers and abutments are meant to stand in the ground
  const SOFTMAT = /garden|hedge|water|aqua|pool|glass|neon|lawn|grass|moss|vine|ivy/i; // lawns and water are plain by nature
  // the materials of road and pavement surfaces, and their two-sided copies (squares, kerbs)
  const M3 = W3.mats,
    ROADMATS = new Set();
  for (const m of [M3.walkR, M3.streetR, M3.avenueR, M3.alleyR, M3.walk, M3.street, M3.avenue, M3.alley]) {
    if (!m) continue;
    ROADMATS.add(m);
    if (W3.dsMats && W3.dsMats.get(m)) ROADMATS.add(W3.dsMats.get(m));
  }
  /* triangles in a 4 m grid: index.ys(x, z, out) lists the heights of the surfaces over a point, lowest first */
  const mkIndex = () => {
    const T = [],
      Gm = new Map();
    return {
      n: () => T.length / 9,
      add(ax, ay, az, bx, by, bz, cx, cy, cz) {
        const id = T.length / 9;
        T.push(ax, ay, az, bx, by, bz, cx, cy, cz);
        const x0 = Math.floor(Math.min(ax, bx, cx) / 4),
          x1 = Math.floor(Math.max(ax, bx, cx) / 4),
          z0 = Math.floor(Math.min(az, bz, cz) / 4),
          z1 = Math.floor(Math.max(az, bz, cz) / 4);
        if (x1 - x0 > 40 || z1 - z0 > 40) return;
        for (let i = x0; i <= x1; i++)
          for (let j = z0; j <= z1; j++) {
            const k = i * 4096 + j;
            let l = Gm.get(k);
            if (!l) Gm.set(k, (l = []));
            l.push(id);
          }
      },
      ys(x, z, out) {
        out.length = 0;
        const l = Gm.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4));
        if (!l) return out;
        for (const id of l) {
          const o = id * 9,
            ax = T[o],
            az = T[o + 2],
            bx = T[o + 3],
            bz = T[o + 5],
            cx = T[o + 6],
            cz = T[o + 8],
            d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
          if (Math.abs(d) < 1e-6) continue;
          const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / d,
            v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / d;
          if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
          out.push(T[o + 1] * (1 - u - v) + T[o + 4] * u + T[o + 7] * v);
        }
        return out.sort((p, q) => p - q);
      }
    };
  };
  const ROADS = mkIndex(), // road and pavement surfaces
    FLOORS = mkIndex(), // every other level surface of the part that is not blocks
    guideV = [],
    _ys = [];
  let TILEF = null; // the level surfaces of the tile being looked at
  const roadYs = (x, z, out) => ROADS.ys(x, z, out);
  /* what stands under a point at or below yMax: the walking surface (ground, decks, steps, floors with collision), a
     road, or any level surface that is only drawn */
  const support = (x, z, yMax) => {
    let s = surfaceAt(x, z, yMax);
    if (s > yMax + 1.2) return s; // the ground itself is higher: sunk
    for (const ix of [ROADS, FLOORS, TILEF]) {
      if (!ix) continue;
      ix.ys(x, z, _ys);
      for (const y of _ys) if (y <= yMax && y > s) s = y;
    }
    return s;
  };
  const scan = (root, skip, floors) => {
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return;
      for (let q = o; q; q = q.parent) if (skip.has(q)) return;
      const g = o.geometry,
        P = g.attributes.position,
        ix = g.index ? g.index.array : null,
        nT = ((ix ? ix.length : P.count) / 3) | 0,
        name = matName(o),
        e = o.matrixWorld.elements,
        ident = e[0] === 1 && e[5] === 1 && e[10] === 1 && e[12] === 0 && e[13] === 0 && e[14] === 0 && e[1] === 0 && e[4] === 0;
      let a = P.array;
      if (!ident) {
        a = new Float32Array(P.count * 3);
        for (let i = 0; i < P.count; i++) {
          V.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
          a[i * 3] = V.x;
          a[i * 3 + 1] = V.y;
          a[i * 3 + 2] = V.z;
        }
      }
      const UV = g.attributes.uv ? g.attributes.uv.array : null;
      stats.meshes++;
      stats.tris += nT;
      const m0 = Array.isArray(o.material) ? o.material[0] : o.material,
        plinth = name === 'wall.plinth',
        guide = name === 'guideSlot',
        roadSurf = ROADMATS.has(m0),
        road = roadSurf || ROADISH.test(name),
        struct = STRUCT.test(name),
        plainMat = !m0.map && !road && !struct && !SOFTMAT.test(name) && m0.type !== 'MeshBasicMaterial' && !m0.transparent;
      for (let t = 0; t < nT; t++) {
        const i0 = (ix ? ix[t * 3] : t * 3) * 3,
          i1 = (ix ? ix[t * 3 + 1] : t * 3 + 1) * 3,
          i2 = (ix ? ix[t * 3 + 2] : t * 3 + 2) * 3;
        const ax = a[i0],
          ay = a[i0 + 1],
          az = a[i0 + 2],
          bx = a[i1],
          by = a[i1 + 1],
          bz = a[i1 + 2],
          cx = a[i2],
          cy = a[i2 + 1],
          cz = a[i2 + 2];
        // the triangle's area seen from above; the water plane and the like are no part of the city
        const axz = Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) / 2;
        if (axz > 50000) continue;
        if (cov) cover(ax, az, bx, bz, cx, cz);
        if (roadSurf) ROADS.add(ax, ay, az, bx, by, bz, cx, cy, cz);
        if (guide) {
          // tram guide lines: each corner against the surface under it
          for (const [x, y, z] of [
            [ax, ay, az],
            [bx, by, bz],
            [cx, cy, cz]
          ]) {
            if (inWorld(x, z)) guideV.push(x, y, z);
          }
          continue;
        }
        if (plinth) {
          // a wall quad is two triangles; take the one that holds the bottom edge (two corners low, one high)
          const ys = [ay, by, cy],
            lo = Math.min(ay, by, cy),
            hi = Math.max(ay, by, cy),
            low = ys.filter(y => y - lo < 0.01).length;
          if (low !== 2 || hi - lo < 0.05) continue;
          const pts = [
              [ax, az, ay],
              [bx, bz, by],
              [cx, cz, cy]
            ].filter(q => q[2] - lo < 0.01),
            p = pts[0],
            q = pts[1],
            len = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (len < 0.3) continue;
          const nx = -(q[1] - p[1]) / len,
            nz = (q[0] - p[0]) / len,
            steps = Math.max(1, Math.round(len));
          for (let s = 0; s < steps; s++) {
            const f = (s + 0.5) / steps,
              x = p[0] + (q[0] - p[0]) * f,
              z = p[1] + (q[1] - p[1]) * f;
            if (!inWorld(x, z)) continue;
            // the ground on the lower side of the wall, steps and landings included
            const sa = surfaceAt(x + nx * 0.6, z + nz * 0.6, hi + 0.3),
              sb = surfaceAt(x - nx * 0.6, z - nz * 0.6, hi + 0.3),
              sg = sa < sb ? 1 : -1,
              ground = Math.min(sa, sb),
              ex = hi - ground;
            if (ex > 1.2) note('plinth', x, z, hi, ex, len / steps, { nx: +(nx * sg).toFixed(2), nz: +(nz * sg).toFixed(2), gap: +Math.max(0, lo - ground).toFixed(2) });
          }
          continue;
        }
        if (axz < 0.05 || struct) continue;
        // buried: a surface that faces up or down and lies under the terrain
        const ux = bx - ax,
          uy = by - ay,
          uz = bz - az,
          vx = cx - ax,
          vy = cy - ay,
          vz = cz - az,
          nxx = uy * vz - uz * vy,
          nyy = uz * vx - ux * vz,
          nzz = ux * vy - uy * vx,
          nl = Math.hypot(nxx, nyy, nzz) || 1;
        if (Math.abs(nyy) / nl < 0.85) continue;
        if (!roadSurf) floors.add(ax, ay, az, bx, by, bz, cx, cy, cz);
        if (axz < 0.4) continue;
        if (plainMat || (UV && m0.map && !road && !struct && UV[(i0 / 3) * 2] === UV[(i1 / 3) * 2] && UV[(i0 / 3) * 2] === UV[(i2 / 3) * 2] && UV[(i0 / 3) * 2 + 1] === UV[(i1 / 3) * 2 + 1] && UV[(i0 / 3) * 2 + 1] === UV[(i2 / 3) * 2 + 1] && !SOFTMAT.test(name))) {
          const x = (ax + bx + cx) / 3,
            z = (az + bz + cz) / 3,
            y = (ay + by + cy) / 3;
          if (inWorld(x, z) && !inMega(x, z)) {
            const h = hAt(x, z);
            if (y > h - 0.3 && y < h + 1.2) note('plain', x, z, y, axz, axz, { mat: name });
          }
        }
        let hit = 0,
          worst = 0,
          wx = 0,
          wz = 0,
          wy = 0;
        for (let k = 0; k < 4; k++) {
          const w0 = k === 0 ? 1 / 3 : k === 1 ? 0.6 : 0.2,
            w1 = k === 0 ? 1 / 3 : k === 2 ? 0.6 : 0.2,
            w2 = 1 - w0 - w1,
            x = ax * w0 + bx * w1 + cx * w2,
            z = az * w0 + bz * w1 + cz * w2,
            y = ay * w0 + by * w1 + cy * w2;
          if (!inWorld(x, z)) continue;
          const h = hAt(x, z),
            d = h - y;
          if (d > (road ? 0.35 : 0.25) && h > SHORE && !dug(x, z)) {
            hit++;
            if (d > worst) {
              worst = d;
              wx = x;
              wz = z;
              wy = y;
            }
          }
        }
        if (hit) note(road ? 'buriedRoad' : 'buried', wx, wz, wy, worst, (axz * hit) / 4, { mat: name });
      }
    });
  };

  /* ---------- doors and columns ---------- */
  const doorsCheck = list => {
    for (const [x, z, y, nx, nz, w] of list) {
      if (!inWorld(x, z) || inMega(x, z)) continue;
      // what you would step onto a pace outside the door: ground, road, steps, a landing, a terrace
      const s = Math.max(support(x + nx * 0.9, z + nz * 0.9, y + 0.4), support(x + nx * 0.35, z + nz * 0.35, y + 0.4)),
        drop = y - s;
      if (drop > 0.6) note('door', x, z, y, drop, 1, { how: 'hangs', nx: +nx.toFixed(2), nz: +nz.toFixed(2) });
      else if (drop < -0.35 && !dug(x + nx * 0.9, z + nz * 0.9)) note('door', x, z, y, -drop, 1, { how: 'sunk', nx: +nx.toFixed(2), nz: +nz.toFixed(2) });
    }
  };
  const colsCheck = list => {
    for (const c of list) {
      const [x, z, yb] = c;
      if (!inWorld(x, z) || inMega(x, z)) continue;
      const s = support(x, z, yb + 0.3),
        gap = yb - s,
        h = hAt(x, z);
      // upper storeys are left alone: a column there may stand on a wall top that is no surface
      if (gap > 0.4 && yb - h < 4) note('column', x, z, yb, gap, 1, { how: 'floats' });
      else if (h - yb > 0.6 && h > SHORE && !dug(x, z)) note('column', x, z, yb, h - yb, 1, { how: 'sunk' });
    }
  };

  /* ---------- the part that is not blocks ---------- */
  const skip = new Set([W3.tileGroup, W3.moving]);
  for (const t of W3.tiles) if (t.mass) skip.add(t.mass);
  W3.city.children.forEach(o => {
    // the terrain itself, and the apron round the map
    if (o.isMesh && o.geometry.attributes.position.count === HV * HV) skip.add(o);
    if (o.isMesh && o.material === W3.mats.apron) skip.add(o);
    if (o.isMesh && o.material === W3.mats.water) skip.add(o);
  });
  scan(W3.city, skip, FLOORS);
  {
    const ys = [];
    // tram guide lines: 0.36 m over the road by design; against the nearest road surface, else the walking surface
    for (let i = 0; i < guideV.length; i += 3) {
      const x = guideV[i],
        y = guideV[i + 1],
        z = guideV[i + 2];
      roadYs(x, z, ys);
      let s = null;
      for (const r of ys) if (s === null || Math.abs(y - 0.36 - r) < Math.abs(y - 0.36 - s)) s = r;
      if (s === null) s = surfaceAt(x, z, y + 0.6);
      const off = y - s;
      if (off > 0.8) note('guide', x, z, y, off, 0.5, { how: 'floats' });
      else if (off < 0.02) note('guide', x, z, y, -off, 0.5, { how: 'sunk' });
    }
    // two road surfaces over one spot: a ledge, or a road under another without headroom
    for (let z = 1; z < WORLD; z += 2)
      for (let x = 1; x < WORLD; x += 2) {
        roadYs(x, z, ys);
        for (let k = 1; k < ys.length; k++) {
          const dy = ys[k] - ys[k - 1];
          if (dy >= 0.3 && dy < 1.5) note('step', x, z, ys[k], dy, 4, {});
          else if (dy >= 1.5 && dy < 4.2) note('lowbridge', x, z, ys[k], 4.2 - dy, 4, { between: +dy.toFixed(2) });
        }
      }
  }
  AUD.restDoors = AUD.doors.length;
  doorsCheck(AUD.doors);
  colsCheck(AUD.restCols || []);
  const restStats = Object.assign({}, stats);

  /* ---------- the tiles, one at a time ---------- */
  const tileMs = [];
  let nDoors = AUD.doors.length,
    nCols = (AUD.restCols || []).length;
  const order = W3.tiles.filter(t => (!O.tiles || O.tiles.includes(t.id)) && (!O.near || tileDist(t, O.near[0], O.near[1]) < O.near[2]));
  for (const t of order) {
    const t0 = performance.now();
    AUD.doors.length = 0;
    tileBuild(t);
    TILEF = mkIndex();
    scan(t.group, new Set(), TILEF);
    doorsCheck(AUD.doors);
    colsCheck(W3.rcols);
    nDoors += AUD.doors.length;
    nCols += W3.rcols.length;
    tileDrop(t);
    TILEF = null;
    tileMs.push(Math.round(performance.now() - t0));
    if (tileMs.length % 8 === 0) await new Promise(r => setTimeout(r, 0));
  }
  placesDoor = _pd;

  /* ---------- roads: ends in the air, and crossings without a bridge's clearance ---------- */
  const SOFT = { rail: 1, escal: 1, gstair: 1, quay: 1, foot: 1 };
  const hwOf = p => KINDS[p.kind].road / 2 + KINDS[p.kind].walk;
  const G = new Map(),
    gk = (x, z) => ((x / 16) | 0) * 4096 + ((z / 16) | 0);
  W3.profiles.forEach((o, pi) => {
    const sm = o.pr.sm;
    for (let i = 0; i < sm.n; i++) {
      const k = gk(sm.x[i], sm.y[i]);
      let l = G.get(k);
      if (!l) G.set(k, (l = []));
      l.push([pi, i]);
    }
  });
  const nearOthers = (pi, x, z, r, fn) => {
    const cx = (x / 16) | 0,
      cz = (z / 16) | 0,
      R = Math.ceil(r / 16);
    for (let a = -R; a <= R; a++)
      for (let b = -R; b <= R; b++) {
        const l = G.get((cx + a) * 4096 + cz + b);
        if (!l) continue;
        for (const [pj, j] of l) {
          if (pj === pi) continue;
          const q = W3.profiles[pj],
            d = Math.hypot(q.pr.sm.x[j] - x, q.pr.sm.y[j] - z);
          if (d < r) fn(q, j, d);
        }
      }
  };
  W3.profiles.forEach((o, pi) => {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm,
      n = pr.n;
    if (EXC[p.kind] || SOFT[p.kind] || sm.closed) return;
    for (const i of [0, n - 1]) {
      // the nearest point of another road within its own width: that is the road this end meets. An end that meets no
      // road may still stand on a stairway, an escalator, a quay or a walkway: then that is what it meets (an alley
      // that ends on the embankment's deck, 3 m over the river bed, is not in the air)
      let best = null,
        bd = 1e9,
        soft = null,
        sd = 1e9;
      nearOthers(pi, sm.x[i], sm.y[i], 16, (q, j, d) => {
        if (EXC[q.p.kind] || q.p.kind === 'rail' || d > hwOf(q.p) + 1) return;
        if (SOFT[q.p.kind]) {
          if (d < sd) {
            sd = d;
            soft = q.pr.d[j];
          }
        } else if (d < bd) {
          bd = d;
          best = q.pr.d[j];
        }
      });
      const lift = pr.d[i] - Math.max(pr.t[i], WATER),
        info = { kind: p.kind, level: p.level || 'ground' },
        met = best !== null ? best : soft;
      if (met !== null) {
        const dy = pr.d[i] - met,
          what = best !== null ? 'road' : 'stair, quay or walkway';
        if (Math.abs(dy) > 0.5) note('roadend', sm.x[i], sm.y[i], Math.max(pr.d[i], met), Math.abs(dy), 1, Object.assign({ how: (dy > 0 ? 'above the ' : 'below the ') + what + ' it meets' }, info));
      } else if (lift > 0.5) note('roadend', sm.x[i], sm.y[i], pr.d[i], lift, 1, Object.assign({ how: 'above the ground, meeting nothing' }, info));
    }
  });

  /* ---------- bare ground in the built shades ---------- */
  const bare = [];
  let bareTotal = 0;
  if (cov) {
    const BUILT = new Set([ZT.SETBACK, ZT.TOWERS, ZT.OLD, ZT.MARKET, ZT.ACADEMY, ZT.WORKS, ZT.SKY]),
      ZNAME = {};
    for (const k in ZT) ZNAME[ZT[k]] = k;
    const B = new Uint8Array(CW * CW);
    for (let j = 2; j < CW - 2; j++)
      for (let i = 2; i < CW - 2; i++) {
        if (cov[j * CW + i]) continue;
        const x = i + 0.5,
          z = j + 0.5,
          zt = zoneTypeAt(x, z);
        if (!BUILT.has(zt) || hAt(x, z) <= SHORE + 0.2 || dug(x, z) || inMega(x, z)) continue;
        B[j * CW + i] = 1;
      }
    const st = new Int32Array(CW * CW);
    for (let k0 = 0; k0 < B.length; k0++) {
      if (B[k0] !== 1) continue;
      let sp = 0,
        area = 0,
        sx = 0,
        sz = 0,
        x0 = 1e9,
        x1 = -1,
        z0 = 1e9,
        z1 = -1;
      st[sp++] = k0;
      B[k0] = 2;
      while (sp) {
        const k = st[--sp],
          i = k % CW,
          j = (k / CW) | 0;
        area++;
        sx += i;
        sz += j;
        if (i < x0) x0 = i;
        if (i > x1) x1 = i;
        if (j < z0) z0 = j;
        if (j > z1) z1 = j;
        for (const k2 of [k - 1, k + 1, k - CW, k + CW])
          if (B[k2] === 1) {
            B[k2] = 2;
            st[sp++] = k2;
          }
      }
      bareTotal += area;
      if (area >= 60) {
        const x = sx / area + 0.5,
          z = sz / area + 0.5;
        bare.push({ x: +x.toFixed(1), z: +z.toFixed(1), y: +gAt(x, z).toFixed(1), v: area, amount: area, n: 1, w: x1 - x0 + 1, d: z1 - z0 + 1, zone: ZNAME[zoneTypeAt(x, z)] || '?' });
      }
    }
    bare.sort((a, b) => b.v - a.v);
  }

  // every cell that holds a finding: [x, z, worst value, amount], for the map and for looking a place up
  const cells = {};
  for (const c in acc) cells[c] = [...acc[c].values()].map(e => [+e.x.toFixed(1), +e.z.toFixed(1), +e.v.toFixed(2), +e.amount.toFixed(1), +e.y.toFixed(1)]);
  cells.bare = bare.map(b => [b.x, b.z, b.v, b.v, b.y]);
  const findings = { bare, plain: merge('plain', true).filter(f => f.amount >= 150) };
  for (const c of ['plinth', 'buried', 'buriedRoad', 'door', 'column', 'guide', 'roadend', 'step', 'lowbridge']) findings[c] = merge(c);
  return {
    meta: {
      city: O.city,
      world: WORLD,
      tiles: order.length,
      tilesAll: W3.tiles.length,
      doors: nDoors,
      columns: nCols,
      triangles: stats.tris,
      restTriangles: restStats.tris,
      buildMs: Math.round(tBuild),
      tileMs,
      totalMs: Math.round(performance.now() - T0),
      bareTotal,
      roadTriangles: ROADS.n()
    },
    findings,
    cells,
    map: {
      roads: W3.profiles.map(o => {
        const sm = o.pr.sm,
          pts = [],
          st = Math.max(1, Math.round(10 / (sm.len / Math.max(1, sm.n - 1) || 1)));
        for (let i = 0; i < sm.n; i += st) pts.push(Math.round(sm.x[i]), Math.round(sm.y[i]));
        pts.push(Math.round(sm.x[sm.n - 1]), Math.round(sm.y[sm.n - 1]));
        return [o.p.kind, KINDS[o.p.kind].road, pts];
      }),
      // heights and shades on a 16 m grid
      hm: (() => {
        const n = Math.ceil(WORLD / 16),
          h = [],
          z = [];
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            h.push(Math.round(hAt(i * 16 + 8, j * 16 + 8)));
            z.push(zoneTypeAt(i * 16 + 8, j * 16 + 8));
          }
        return { n, h, z };
      })(),
      marks: S.marks.map(m => [m.t, Math.round(m.x), Math.round(m.y)])
    }
  };
}
