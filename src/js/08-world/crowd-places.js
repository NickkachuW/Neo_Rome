/* ================= crowd places: squares, markets, doorways and stairs for the crowd (crowds.js) =================
   The builders call small hooks while they build (placesDoor, placesSquare, placesStalls, placesFountain,
   placesGather, placesMarket, placesFront, placesAcademy, placesForum); each records what it was given, with the tile
   being built (W3.tileId) as its tag. placesFlush() turns the records into crowd lanes and spots once the crowd's
   pavement network exists: after buildCrowds for the first build, at the end of every tile built later. When a tile
   unloads, placesDrop(id) removes its lanes and spots (crowdRemoveTag) and its records not yet flushed. The
   grand stairways, escalators and the gathering places at landmarks are laid once for the whole city
   (placesWorld, after buildCrowds).
   - squares and piazzas (78-paved-squares.js, the Paving shade): 'square' lanes down the porphyry bands between the
     plots, joined where the bands cross, round each fountain on a ring, and out over the three steps to the
     pavements; a loose ring of people at each fountain ('gather'); customers at the stalls ('stall');
   - the forum: lanes across its square and out through the open colonnade, down its steps to the street; a ring at
     the rider; the academy grounds: lanes under the portico round the block, in through its openings, rings at the
     bronze figures;
   - market (64-market.js): lanes down the vaulted market lanes, joined at the crossings, out to the street; people
     at the shop fronts along the lanes and now and then on the street;
   - doorways (door() and bronzeDoor() of the kit): a short 'door' lane straight out of every door at ground level to
     the pavement in front of it (none where it is blocked or the pavement is far); figures step out of it and go in;
     a temple's bronze door gets its lane down the temple's stair, following the treads;
   - stairs: two 'stair' lanes down each grand stairway (one each side of the cascade, a point on every tread, so the
     figures follow the steps), one up each escalator, joined to the pavements at both ends.
   Walk heights where no builder gives them: placesFloor() reads the solids of the collision grid (the top of the
   highest solid under a point that is no more than half a metre above the last step; one higher than that blocks the
   way). Counts for the tests: W3.placesLog. */
const PLACES = {
  pend: [],
  made: [],
  grid: null,
  gi: 0,
  glanes: null,
  log: null,
  // doorways: how often one is taken by a passer-by at the node it makes (relative weight of the door lane), and the
  // chance in each half second that an idle door lets someone out (about one a minute a door)
  doorPick: 0.06,
  doorRate: 0.007
};
function placesReset() {
  PLACES.pend = [];
  PLACES.grid = null;
  PLACES.glanes = null;
  PLACES.log = {
    doorsSeen: 0,
    doors: 0,
    doorsBlocked: 0,
    doorsFar: 0,
    templeStairs: 0,
    squares: 0,
    squareLanes: 0,
    gather: 0,
    stall: 0,
    marketLanes: 0,
    stairLanes: 0,
    academyLanes: 0,
    forumLanes: 0,
    megaLanes: 0,
    trenchLanes: 0,
    flushMs: 0,
    flushes: 0
  };
  W3.placesLog = PLACES.log;
}
placesReset();
const placesTag = () => (W3.tileId ? 'tile:' + W3.tileId : null);
const placesPush = (kind, data) => PLACES.pend.push({ kind, data, tag: placesTag() });
const plFrame = (cx, cy, a) => {
  const ca = Math.cos(a),
    sa = Math.sin(a);
  return (u, v) => [cx + ca * u - sa * v, cy + sa * u + ca * v];
};

/* ---------- hooks for the builders ---------- */
// a door at (x, z) on floor y, facing (nx, nz) (unit, outward), w wide; bronze: a temple's or a palace's door
function placesDoor(x, z, y, nx, nz, w, bronze) {
  if (!isRome()) return;
  const l = Math.hypot(nx, nz);
  if (!(l > 1e-6)) return;
  PLACES.log.doorsSeen++;
  placesPush('door', [x, z, y, nx / l, nz / l, w, !!bronze]);
}
// a paved square (78-paved-squares.js): its frame F (u, v) -> [x, z], toUV, the plot grid and its cells, the outline
function placesSquare(sq) {
  placesPush('square', sq);
}
// a row of n stalls along u in frame f, counters facing -v, on ground y (paveStalls)
function placesStalls(f, n, y) {
  for (let k = 0; k < n; k++) {
    const u = (k - (n - 1) / 2) * 3.4,
      a = f(u, 0),
      b = f(u, -1);
    placesPush('stall', [a[0], a[1], y, Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
  }
}
// a basin of radius r on floor y: a ring of people round it
function placesFountain(x, z, y, r) {
  placesPush('gather', [x, z, y, r + 1.3, 0]);
}
// a figure on a plinth (half size e) on ground y
function placesGather(x, z, y, e, n) {
  placesPush('gather', [x, z, y, e + 1.5, n || 0]);
}
// the lanes of a market block (64-market.js): its segments, crossings, lane width and frame
function placesMarket(m) {
  placesPush('market', m);
}
// a shop front of the market from P to Q facing out, on floor yb: kind 'street' or 'lane' (mkFront)
function placesFront(kind, P, Q, out, yb) {
  if (kind === 'court') return;
  const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
  if (len < 3) return;
  const lane = kind === 'lane',
    step = lane ? 7 : 9,
    n = Math.max(1, Math.floor(len / step));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n,
      x = P[0] + (Q[0] - P[0]) * t,
      z = P[1] + (Q[1] - P[1]) * t;
    if (hash2(x * 0.73 + 3.1, z * 0.61 + 7.7) > (lane ? 0.45 : 0.25)) continue;
    // the spot is set back so that its arc stands 1.5 to 2 m out from the front
    placesPush('stall', [x - out[0] * 1.0, z - out[1] * 1.0, yb + 0.05, Math.atan2(out[1], out[0]), lane ? 1.4 : 1.2]);
  }
}
function placesAcademy(a) {
  placesPush('academy', a);
}
function placesForum(f) {
  placesPush('forum', f);
}
// one level of the megastructure (61-megastructure.js): its streets [p, q, perimeter, end0 at a crossing, end1 ...],
// its crossings, the height of its walks, its zone; core: the plaza round the neon's socket (level 0 only)
function placesMega(m) {
  placesPush('mega', m);
}
// a run of the excavated via (90-station-towers-trenches.js): the floor's middle line, the stairs up (from the floor,
// tread by tread, out onto the pavement above) and the street counters [x, z, y, dir]
function placesTrench(t) {
  placesPush('trench', t);
}

/* ---------- turning the records into lanes and spots ---------- */
function placesFlush() {
  if (!CROWD.ready || !PLACES.pend.length) return;
  const t0 = performance.now(),
    P = PLACES.pend;
  PLACES.pend = [];
  // doorways last, so that they can open onto the lanes of squares and markets of the same tile
  const order = { mega: 0, trench: 0, square: 0, market: 0, forum: 0, academy: 0, stall: 1, gather: 1, door: 2 };
  P.sort((a, b) => order[a.kind] - order[b.kind]);
  PLACES.made = [];
  for (const it of P) {
    const f = PLACES_DO[it.kind];
    if (f) f(it.data, it.tag);
  }
  // lane ends of squares, markets and grounds left without a way on (a landmark in the way, a lost plot): joined to
  // the nearest lane within 8 m if there is one, else the figures turn back there
  for (const L of PLACES.made)
    if (!L.dead)
      for (const e of [0, 1]) if (!L.links[e].length && !L.sink[e]) plConnect(L, e, 8, M => plWalkable(M) && M !== L);
  PLACES.made = [];
  PLACES.log.flushMs += performance.now() - t0;
  PLACES.log.flushes++;
}
// a tile unloads: its lanes and spots go, and the dead lanes leave the crowd's list
function placesDrop(id) {
  const tag = 'tile:' + id;
  PLACES.pend = PLACES.pend.filter(it => it.tag !== tag);
  if (!CROWD.ready) return;
  crowdRemoveTag(tag);
  CROWD.lanes = CROWD.lanes.filter(L => !L.dead);
}

/* the lanes in a 16 m grid of their segments (kept up as lanes are added; dead ones are skipped when asked) */
function plIndex() {
  if (PLACES.glanes !== CROWD.lanes || !PLACES.grid) {
    PLACES.grid = new Map();
    PLACES.gi = 0;
    PLACES.glanes = CROWD.lanes;
  }
  const G = PLACES.grid,
    A = CROWD.lanes;
  for (; PLACES.gi < A.length; PLACES.gi++) {
    const M = A[PLACES.gi];
    if (M.dead) continue;
    const X = M.xyz;
    for (let k = 0; k < M.n - 1; k++) {
      const x0 = Math.min(X[k * 3], X[k * 3 + 3]),
        x1 = Math.max(X[k * 3], X[k * 3 + 3]),
        z0 = Math.min(X[k * 3 + 2], X[k * 3 + 5]),
        z1 = Math.max(X[k * 3 + 2], X[k * 3 + 5]);
      for (let cx = (x0 / 16) | 0; cx <= ((x1 / 16) | 0); cx++)
        for (let cz = (z0 / 16) | 0; cz <= ((z1 / 16) | 0); cz++) {
          const key = cx * 4096 + cz;
          let l = G.get(key);
          if (!l) G.set(key, (l = []));
          l.push(M, k);
        }
    }
  }
}
/* the nearest point within r of (x, z) on a live lane that ok(lane) accepts, its height within dy of y:
   { M, s (metres along it), d, p: [x, y, z] } or null */
function plNearest(x, z, y, r, ok, dy) {
  plIndex();
  const G = PLACES.grid;
  let best = null,
    bd = r;
  dy = dy || 1.6;
  for (let cx = ((x - r) / 16) | 0; cx <= (((x + r) / 16) | 0); cx++)
    for (let cz = ((z - r) / 16) | 0; cz <= (((z + r) / 16) | 0); cz++) {
      const l = G.get(cx * 4096 + cz);
      if (!l) continue;
      for (let i = 0; i < l.length; i += 2) {
        const M = l[i],
          k = l[i + 1];
        if (M.dead || (ok && !ok(M))) continue;
        const X = M.xyz,
          ax = X[k * 3],
          az = X[k * 3 + 2],
          dx = X[k * 3 + 3] - ax,
          dz = X[k * 3 + 5] - az,
          l2 = dx * dx + dz * dz || 1,
          t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1),
          px = ax + dx * t,
          pz = az + dz * t,
          d = Math.hypot(px - x, pz - z);
        if (d >= bd) continue;
        const py = lerp(X[k * 3 + 1], X[k * 3 + 4], t);
        if (Math.abs(py - y) > dy) continue;
        bd = d;
        best = { M, s: M.cum[k] + (M.cum[k + 1] - M.cum[k]) * t, d, p: [px, py, pz] };
      }
    }
  return best;
}
// join end e of lane L to the nearest lane within reach (splitting it there); returns true if joined
function plConnect(L, e, reach, ok) {
  const p = crowdEndPt(L, e),
    hit = plNearest(p[0], p[2], p[1], reach, M => M !== L && (!ok || ok(M)));
  if (!hit) return false;
  const node = crowdSplit(hit.M, hit.s);
  if (!node) return false;
  for (const [N, f] of node) crowdLink(L, e, N, f, false);
  return true;
}
const PL_WALKS = new Set(['pave', 'walk', 'square']);
const plWalkable = M => PL_WALKS.has(M.type);

/* the walking height at (x, z) for someone at height yRef: the ground, or the top of the highest solid under the
   point no more than 0.5 m above yRef; null where a solid rises higher than that within body height */
function placesFloor(x, z, yRef) {
  let top = Math.max(hAt(x, z), SHORE);
  if (top > yRef + 0.5) top = -Infinity; // a bank of earth higher than a step: only solids can carry the way
  const l = W3.solidGrid && W3.solidGrid.get(((x / 40) | 0) * 1024 + ((z / 40) | 0));
  if (l)
    for (const s of l) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      if (s.y1 <= yRef + 0.5) {
        if (s.y1 <= top || !pointInPoly(x, z, s.outer)) continue;
        if (s.holes.some(h => pointInPoly(x, z, h))) continue;
        top = s.y1;
      } else if (s.y0 < yRef + 1.8) {
        if (!pointInPoly(x, z, s.outer) || s.holes.some(h => pointInPoly(x, z, h))) continue;
        return null;
      }
    }
  return top === -Infinity ? null : top;
}
/* walk a polyline [[x, z], ...] from height y0 in steps of 0.4 m: [[x, y, z], ...], or null where blocked
   (partial: the stretch up to the block instead, or null if that is under 2 m) */
function plTrace(P, y0, partial) {
  const out = [];
  let y = y0,
    run = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i],
      b = P[i + 1],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(len / 0.4));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const x = lerp(a[0], b[0], k / n),
        z = lerp(a[1], b[1], k / n),
        f = placesFloor(x, z, y);
      if (f === null) return partial && run >= 2 ? out : null;
      if (out.length) run += len / n;
      y = f;
      out.push([x, f + 0.05, z]);
    }
  }
  return out;
}
const plLane = (type, pts, o, tag, src) => {
  const L = crowdLane(type, pts, Object.assign({ tag }, o));
  if (L) {
    L.src = src || type; // where it comes from, for the tests
    if (type === 'square') PLACES.made.push(L);
  }
  return L;
};

/* ---------- doorways ---------- */
function plDoor([x, z, y, nx, nz, w, bronze], tag) {
  const L0 = PLACES.log,
    ox = x + nx * 0.5,
    oz = z + nz * 0.5;
  if (bronze && plTempleDoor(x, z, y, nx, nz, tag)) return;
  const hit = plNearest(ox, oz, y, 12, plWalkable, 1.2);
  if (!hit) {
    L0.doorsFar++;
    return;
  }
  // out in front of the door (within about 50 degrees of straight out)
  const vx = hit.p[0] - ox,
    vz = hit.p[2] - oz,
    d = Math.hypot(vx, vz);
  if (d > 0.4 && (vx * nx + vz * nz) / d < 0.64) {
    L0.doorsFar++;
    return;
  }
  const pts = plTrace(
    [
      [x + nx * 0.15, z + nz * 0.15],
      [hit.p[0], hit.p[2]]
    ],
    y
  );
  if (!pts || Math.abs(pts[pts.length - 1][1] - hit.p[1]) > 0.8) {
    L0.doorsBlocked++;
    return;
  }
  // out onto a stair, whose treads lie above the ground the trace follows: climb evenly to the lane's height
  const yE = pts[pts.length - 1][1];
  if (hit.p[1] - yE > 0.1)
    pts.forEach((q, i) => (q[1] = Math.max(q[1], lerp(pts[0][1], hit.p[1], i / Math.max(1, pts.length - 1)))));
  pts[pts.length - 1] = hit.p;
  if (Math.hypot(hit.p[0] - pts[0][0], hit.p[2] - pts[0][2]) < 0.6) pts.unshift([x, y + 0.05, z]);
  const node = crowdSplit(hit.M, hit.s);
  if (!node) return;
  const L = plLane(
    'door',
    pts,
    // nobody is put on a doorway to fill it: figures only step out of it (rate) or turn into it (pick)
    {
      width: Math.max(1.2, Math.min(w, 2.4)),
      sink0: true,
      pick: PLACES.doorPick,
      rate: PLACES.doorRate,
      people: 0,
      automata: 0
    },
    tag
  );
  if (!L) return;
  for (const [N, f] of node) crowdLink(L, 1, N, f, false);
  L0.doors++;
}
/* a bronze door on a podium: out through the porch, down the stair to the ground, then on to the nearest lane */
function plTempleDoor(x, z, y, nx, nz, tag) {
  const L0 = PLACES.log;
  // walk out until the ground is reached (at most 45 m), then up to 8 m on to a lane
  const far = [x + nx * 45, z + nz * 45],
    pts = plTrace([[x + nx * 0.3, z + nz * 0.3], far], y, true);
  if (!pts) return false;
  // where the walk reaches the ground (within 0.3 m of the terrain), plus 2 m
  let end = pts.length - 1;
  for (let i = 0; i < pts.length; i++) {
    const q = pts[i];
    if (q[1] < Math.max(hAt(q[0], q[2]), SHORE) + 0.6 && Math.hypot(q[0] - x, q[2] - z) > 3) {
      end = Math.min(pts.length - 1, i + 5);
      break;
    }
  }
  const P = pts.slice(0, end + 1);
  // no stair (a door on the level, a villa's): an ordinary doorway
  if (P.length < 4 || P[0][1] - P[P.length - 1][1] < 1) return false;
  const L = plLane('stair', P, { width: 4, sink0: true, pick: PLACES.doorPick * 3, rate: PLACES.doorRate * 3 }, tag);
  if (!L) return false;
  if (!plConnect(L, 1, 10, plWalkable)) {
    L.dead = true;
    for (const b of L.bins) b.dead = true;
    CROWD.binGridDirty = true;
    return false;
  }
  L0.templeStairs++;
  return true;
}

/* ---------- squares and piazzas ---------- */
/* sq: { F, toUV, cu, cv, nU, nV, cellAt, outer (world), R4 (the plots' outline, uv), placed (fountains, uv + y),
   rise, tread } */
function plSquare(sq, tag) {
  const { F, cu, cv, nU, nV, cellAt } = sq,
    outerUV = sq.outer.map(sq.toUV),
    shade = ZT.PLAZA,
    made = [],
    log = PLACES.log;
  log.squares++;
  // the height of the square at (u, v): its plot's level, the steps near the outline, the pavement outside
  const cellOf = (u, v) => {
    let i = 0,
      j = 0;
    while (i < nU - 1 && u > cu(i + 1)) i++;
    while (j < nV - 1 && v > cv(j + 1)) j++;
    return cellAt(i, j);
  };
  const yAt = (u, v) => {
    const p = F(u, v);
    if (!pointInPoly(u, v, outerUV)) return Math.max(hAt(p[0], p[1]), SHORE) + 0.1;
    let y = -Infinity;
    for (const [du, dv] of [
      [0.3, 0.3],
      [-0.3, 0.3],
      [0.3, -0.3],
      [-0.3, -0.3]
    ]) {
      const c = cellOf(u + du, v + dv);
      if (c && c.plot) y = Math.max(y, c.y);
    }
    if (y === -Infinity) return null;
    const d = distToPoly(u, v, outerUV);
    return (d < sq.tread ? y - 2 * sq.rise : d < 2 * sq.tread ? y - sq.rise : y) + 0.02;
  };
  const fount = sq.placed.map(f => ({ u: f.u, v: f.v, y: f.y }));
  const RF = 5.4; // the ring round a fountain (its basin is 3.6 m)
  // the nodes where bands cross; a lane between two nodes; each band line cut into runs where the square is
  const nodes = new Map(),
    node = (i, j) => {
      const k = i * 8192 + j * 2;
      let n = nodes.get(k);
      if (!n) nodes.set(k, (n = { ends: [], f: fount.find(f => Math.abs(f.u - cu(i)) + Math.abs(f.v - cv(j)) < 0.5) }));
      return n;
    };
  // the outline's extent along each axis
  let U0 = Infinity,
    U1 = -Infinity,
    V0 = Infinity,
    V1 = -Infinity;
  for (const q of outerUV) {
    U0 = Math.min(U0, q[0]);
    U1 = Math.max(U1, q[0]);
    V0 = Math.min(V0, q[1]);
    V1 = Math.max(V1, q[1]);
  }
  // the band lines; a square one plot across gets a line down its middle instead
  const lines = [];
  for (let i = 1; i < nU; i++) lines.push({ ax: 0, c: cu(i), k: i });
  if (nU === 1) lines.push({ ax: 0, c: cu(0.5), k: 0.5 });
  for (let j = 1; j < nV; j++) lines.push({ ax: 1, c: cv(j), k: j });
  if (nV === 1) lines.push({ ax: 1, c: cv(0.5), k: 0.5 });
  // where each crosses the lines of the other axis: { s, i, j }
  for (const ln of lines)
    ln.cuts = lines.filter(o => o.ax !== ln.ax).map(o => ({ s: o.c, i: ln.ax ? o.k : ln.k, j: ln.ax ? ln.k : o.k }));
  for (const ln of lines) {
    const uv = s => (ln.ax ? [s, ln.c] : [ln.c, s]),
      lo = (ln.ax ? U0 : V0) - 2.5,
      hi = (ln.ax ? U1 : V1) + 2.5;
    // samples every 0.45 m (a tread): inside the square where a plot is beside it, or on the pavement just outside
    const S = [];
    for (let s = lo; s <= hi; s += 0.45) {
      const q = uv(s),
        inside = pointInPoly(q[0], q[1], outerUV),
        y = yAt(q[0], q[1]);
      S.push({ s, inside, y, ok: y !== null && (inside || distToPoly(q[0], q[1], outerUV) < 2.2) });
    }
    // runs of good samples that hold the square's inside
    let a = -1;
    for (let k = 0; k <= S.length; k++) {
      if (k < S.length && S[k].ok) {
        if (a < 0) a = k;
        continue;
      }
      if (a >= 0) plSquareRun(ln, S.slice(a, k), uv, F, node, made, tag, shade, RF);
      a = -1;
    }
  }
  // link the lanes at each node; round a fountain, a ring of four arcs through the lanes' ends
  for (const [k, n] of nodes) {
    if (n.f) {
      const c = F(n.f.u, n.f.v),
        ends = n.ends;
      const ring = [];
      for (let q = 0; q < 4; q++) {
        const a0 = (q * Math.PI) / 2,
          pts = [];
        for (let t = 0; t <= 6; t++) {
          const a = a0 + (t / 6) * (Math.PI / 2),
            uu = n.f.u + Math.cos(a) * RF,
            vv = n.f.v + Math.sin(a) * RF,
            p = F(uu, vv);
          pts.push([p[0], n.f.y + 0.02, p[1]]);
        }
        const L = plLane('square', pts, { width: 2.4, shade }, tag, 'squareRing');
        if (L) ring.push(L);
      }
      ring.forEach((L, q) => crowdLink(L, 1, ring[(q + 1) % ring.length], 0, false));
      // each lane's end meets the arc that starts at its direction (the ring's points at 0, 90, 180, 270 degrees)
      for (const [L, e] of ends) {
        const p = crowdEndPt(L, e);
        let bq = 0,
          bd = Infinity;
        ring.forEach((R, q) => {
          const r0 = crowdEndPt(R, 0),
            d = Math.hypot(r0[0] - p[0], r0[2] - p[2]);
          if (d < bd) {
            bd = d;
            bq = q;
          }
        });
        if (ring.length === 4 && bd < 1.5) {
          crowdLink(L, e, ring[bq], 0, false);
          crowdLink(L, e, ring[(bq + 3) % 4], 1, false);
        }
      }
      made.push(...ring);
      crowdAddSpot('gather', c[0], n.f.y, c[1], {
        r: 4.5,
        n: 7 + ((hash2(c[0] * 0.3, c[1] * 0.3) * 4) | 0),
        shade,
        tag
      });
      log.gather++;
      continue;
    }
    const E = n.ends;
    for (let p = 0; p < E.length; p++)
      for (let q = p + 1; q < E.length; q++) crowdLink(E[p][0], E[p][1], E[q][0], E[q][1], false);
  }
  log.squareLanes += made.length;
}
// one run of samples along a band line: cut at the crossings into lanes; the ends at the outline go on to the pavement
function plSquareRun(ln, S, uv, F, node, made, tag, shade, RF) {
  if (!S.some(q => q.inside)) return;
  const s0 = S[0].s,
    s1 = S[S.length - 1].s;
  // the crossings inside the run
  const cuts = ln.cuts.filter(c => c.s > s0 + 1 && c.s < s1 - 1).sort((p, q) => p.s - q.s);
  const bounds = [{ s: s0, edge: true }].concat(cuts, [{ s: s1, edge: true }]);
  for (let b = 0; b < bounds.length - 1; b++) {
    const A = bounds[b],
      B = bounds[b + 1],
      nA = A.edge ? null : node(A.i, A.j),
      nB = B.edge ? null : node(B.i, B.j),
      sa = A.s + (nA && nA.f ? RF : 0),
      sb = B.s - (nB && nB.f ? RF : 0);
    if (sb - sa < 1.5) continue;
    const pts = [];
    for (const q of S) if (q.s > sa && q.s < sb) pts.push(q);
    const P = [],
      push = (s, y) => {
        const w = uv(s),
          p = F(w[0], w[1]);
        P.push([p[0], y, p[1]]);
      };
    const yEnd = s => {
      const w = uv(s);
      let best = null;
      for (const q of S) if (!best || Math.abs(q.s - s) < Math.abs(best.s - s)) best = q;
      return best.y;
    };
    push(sa, yEnd(sa));
    for (const q of pts) push(q.s, q.y);
    push(sb, yEnd(sb));
    const L = plLane('square', P, { width: 3, shade }, tag, 'square');
    if (!L) continue;
    made.push(L);
    if (nA) nA.ends.push([L, 0]);
    else plConnect(L, 0, 6, M => M.type === 'pave' || M.type === 'walk');
    if (nB) nB.ends.push([L, 1]);
    else plConnect(L, 1, 6, M => M.type === 'pave' || M.type === 'walk');
  }
}

/* ---------- spots ---------- */
function plStall([x, z, y, dir, r], tag) {
  const n = 2 + ((hash2(x * 1.3 + 1, z * 1.7 + 2) * 3) | 0);
  crowdAddSpot('stall', x, y, z, { dir, n, r: r || 1.6, tag });
  PLACES.log.stall++;
}
function plGather([x, z, y, r, n], tag) {
  crowdAddSpot('gather', x, y, z, {
    r,
    n: n || clamp(Math.round(r * 1.6 + 2 * hash2(x * 0.7, z * 0.9)), 5, 12),
    tag
  });
  PLACES.log.gather++;
}

/* ---------- market lanes ---------- */
/* m: { segs (axis, x0, r0, r1, floor (uv), yf, end0, end1), cross (c), a, w, pt, gy } */
function plMarket(m, tag) {
  const { segs, w, pt } = m,
    shade = ZT.MARKET,
    ends = new Map(),
    made = [];
  for (const s of segs) {
    if (!s.floor || s.floor.length < 3) continue;
    const ax = s.axis === 'u' ? 0 : 1;
    let lo = Infinity,
      hi = -Infinity;
    for (const q of s.floor) {
      lo = Math.min(lo, q[ax]);
      hi = Math.max(hi, q[ax]);
    }
    if (hi - lo < 2) continue;
    const mid = s.x0 + w / 2,
      at = t => (ax ? pt(mid, t) : pt(t, mid));
    // to a crossing's middle where the lane meets one, else 2 m out of the block onto the pavement
    const t0 = s.end0 ? lo - w / 2 : lo - 2,
      t1 = s.end1 ? hi + w / 2 : hi + 2,
      n = Math.max(1, Math.ceil((t1 - t0) / 2.5)),
      P = [];
    for (let k = 0; k <= n; k++) {
      const t = lerp(t0, t1, k / n),
        q = at(t);
      // the lanes are paved on the ground as it lies (mkDrape, 64-market.js), so that is where people walk
      P.push([q[0], Math.max(hAt(q[0], q[1]), SHORE) + 0.1, q[1]]);
    }
    const L = plLane('square', P, { width: 3.6, shade }, tag, 'market');
    if (!L) continue;
    made.push(L);
    for (const [e, cr] of [
      [0, s.end0],
      [1, s.end1]
    ]) {
      if (cr) {
        const p = crowdEndPt(L, e),
          key = Math.round(p[0] * 2) * 100000 + Math.round(p[2] * 2);
        let l = null;
        for (const [k2, l2] of ends) {
          const q = l2.p;
          if (Math.hypot(q[0] - p[0], q[2] - p[2]) < 1.5) {
            l = l2;
            break;
          }
        }
        if (!l) ends.set(key, (l = { p, e: [] }));
        l.e.push([L, e]);
      } else plConnect(L, e, 6, M => M.type === 'pave' || M.type === 'walk');
    }
  }
  for (const l of ends.values())
    for (let p = 0; p < l.e.length; p++)
      for (let q = p + 1; q < l.e.length; q++) crowdLink(l.e[p][0], l.e[p][1], l.e[q][0], l.e[q][1], false);
  PLACES.log.marketLanes += made.length;
}

/* ---------- the academy grounds ---------- */
/* a: { O, I (the portico's outer and inner lines, world), sp (bay spacing), y (ground) } */
function plAcademy(a, tag) {
  const { O, I, sp } = a,
    shade = ZT.ACADEMY,
    made = [];
  if (!O || !I) return;
  const n = O.length,
    M = O.map((o, i) => [(o[0] + I[i][0]) / 2, (o[1] + I[i][1]) / 2]);
  // under the portico, edge by edge (blocked where a tower or a landmark takes the portico's place)
  const ring = [];
  for (let i = 0; i < n; i++) {
    const A = M[i],
      B = M[(i + 1) % n],
      pts = plTrace([A, B], Math.max(hAt(A[0], A[1]), SHORE), true);
    if (!pts || pts.length < 3) {
      ring.push(null);
      continue;
    }
    const L = plLane('square', pts, { width: 3, shade }, tag, 'academy');
    ring.push(L);
    if (L) made.push(L);
  }
  // corners: each edge's lane joins the next one's
  for (let i = 0; i < n; i++) {
    const L = ring[i],
      N = ring[(i + 1) % n];
    if (!L || !N || L === N) continue;
    const p = crowdEndPt(L, 1),
      q = crowdEndPt(N, 0);
    if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 2) crowdLink(L, 1, N, 0, false);
  }
  // the openings in the back wall (the middle bay of each long side, every eighth of a very long one): a lane from
  // the street through the portico and into the court until something stands in the way
  for (let i = 0; i < n; i++) {
    const o0 = O[i],
      o1 = O[(i + 1) % n],
      i0 = I[i],
      i1 = I[(i + 1) % n],
      len = Math.hypot(i1[0] - i0[0], i1[1] - i0[1]),
      ns = Math.max(1, Math.round(len / sp));
    if (ns < 5) continue;
    for (let k = 0; k < ns; k++) {
      if (!(k === ns >> 1 || (ns > 12 && k % 8 === 4))) continue;
      const t = (k + 0.5) / ns,
        oP = [lerp(o0[0], o1[0], t), lerp(o0[1], o1[1], t)],
        iP = [lerp(i0[0], i1[0], t), lerp(i0[1], i1[1], t)],
        dx = iP[0] - oP[0],
        dz = iP[1] - oP[1],
        dl = Math.hypot(dx, dz) || 1,
        ux = dx / dl,
        uz = dz / dl,
        start = [oP[0] - ux * 3, oP[1] - uz * 3],
        y0 = Math.max(hAt(start[0], start[1]), SHORE) + 0.1,
        pts = plTrace([start, [oP[0] + ux * 60, oP[1] + uz * 60]], y0, true);
      if (!pts || pts.length < 12) continue;
      const L = plLane('square', pts, { width: 3, shade }, tag, 'academyIn');
      if (!L) continue;
      made.push(L);
      plConnect(L, 0, 6, M2 => M2.type === 'pave' || M2.type === 'walk');
      // where it crosses the portico's lane: split both there
      const mid = [(oP[0] + iP[0]) / 2, (oP[1] + iP[1]) / 2],
        hit = plNearest(
          mid[0],
          mid[1],
          y0,
          2.5,
          M2 => ring.includes(M2) || (M2.tag === tag && M2.type === 'square' && M2 !== L)
        );
      if (hit) {
        const sL = plNearest(mid[0], mid[1], y0, 2.5, M2 => M2 === L);
        if (sL) {
          const nA = crowdSplit(hit.M, hit.s),
            nB = crowdSplit(L, sL.s);
          if (nA && nB) for (const [P1, e1] of nA) for (const [P2, e2] of nB) crowdLink(P1, e1, P2, e2, false);
        }
      }
    }
  }
  PLACES.log.academyLanes += made.length;
}

/* ---------- the forum ---------- */
/* f: { pt, sq: {u0, u1, v0, v1}, U, V, yF } */
function plForum(f, tag) {
  const { pt, sq, V, yF } = f,
    shade = ZT.PLAZA,
    made = [],
    yL = yF + 0.05;
  // lanes along u at three lines, and along v every 20 m or so: traced so that the temple, the speakers' platform and
  // the rider's pedestal break them; the v lanes run out through the open colonnade and down the steps to the street
  const vs = [sq.v0 + 3, (sq.v0 + sq.v1) / 2 - 7, sq.v1 - 3],
    nu = Math.max(2, Math.round((sq.u1 - sq.u0) / 20)),
    us = [];
  for (let k = 0; k <= nu; k++) us.push(lerp(sq.u0 + 4, sq.u1 - 4, k / nu));
  const runs = [];
  for (const v of vs) {
    const P = [];
    for (let u = sq.u0 + 1; u <= sq.u1 - 1; u += 0.5) P.push(pt(u, v));
    runs.push(...plRuns(P, yF));
  }
  for (const u of us) {
    const P = [];
    for (let v = -V - 4; v <= sq.v1 - 1; v += 0.5) P.push(pt(u, v));
    runs.push(...plRuns(P, yF, true));
  }
  for (const r of runs) {
    const L = plLane('square', r, { width: 3, shade }, tag, 'forum');
    if (L) made.push(L);
  }
  // join where they cross, and their open ends to the street's pavements
  plCrossLink(made);
  for (const L of made)
    for (const e of [0, 1]) if (!L.links[e].length) plConnect(L, e, 6, M => M.type === 'pave' || M.type === 'walk');
  PLACES.log.forumLanes += made.length;
}
// a polyline of close points traced from height y0: the stretches between blocks, each at least 4 m long
function plRuns(P, y0, fromGround) {
  const out = [];
  let cur = [],
    y = fromGround ? Math.max(hAt(P[0][0], P[0][1]), SHORE) : y0;
  for (const q of P) {
    const f = placesFloor(q[0], q[1], y);
    if (f === null) {
      if (cur.length >= 9) out.push(cur);
      cur = [];
      continue;
    }
    y = f;
    cur.push([q[0], f + 0.05, q[1]]);
  }
  if (cur.length >= 9) out.push(cur);
  return out;
}
// lanes that cross each other (within 1 m, at one height): split both there and join
function plCrossLink(lanes) {
  for (let a = 0; a < lanes.length; a++)
    for (let b = a + 1; b < lanes.length; b++) {
      const A = lanes[a],
        B = lanes[b];
      if (A.dead || B.dead) continue;
      const X = plSegCross(A, B);
      if (!X) continue;
      const nA = crowdSplit(A, X[0]),
        nB = crowdSplit(B, X[1]);
      if (!nA || !nB) continue;
      for (const [P1, e1] of nA) for (const [P2, e2] of nB) crowdLink(P1, e1, P2, e2, false);
      // the halves replace the lanes in the list
      for (const [N] of nA) if (!lanes.includes(N)) lanes.push(N);
      for (const [N] of nB) if (!lanes.includes(N)) lanes.push(N);
    }
  for (let i = lanes.length - 1; i >= 0; i--) if (lanes[i].dead) lanes.splice(i, 1);
}
// where two lanes cross: [s on A, s on B] or null
function plSegCross(A, B) {
  const X = A.xyz,
    Y = B.xyz;
  for (let i = 0; i < A.n - 1; i++)
    for (let j = 0; j < B.n - 1; j++) {
      const ax = X[i * 3],
        az = X[i * 3 + 2],
        bx = X[i * 3 + 3],
        bz = X[i * 3 + 5],
        cx = Y[j * 3],
        cz = Y[j * 3 + 2],
        dx = Y[j * 3 + 3],
        dz = Y[j * 3 + 5],
        den = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
      if (Math.abs(den) < 1e-6) continue;
      const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / den,
        u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      if (Math.abs(lerp(X[i * 3 + 1], X[i * 3 + 4], t) - lerp(Y[j * 3 + 1], Y[j * 3 + 4], u)) > 0.6) continue;
      return [A.cum[i] + (A.cum[i + 1] - A.cum[i]) * t, B.cum[j] + (B.cum[j + 1] - B.cum[j]) * u];
    }
  return null;
}

/* ---------- the megastructure's streets ---------- */
/* m: { streets, nodes, y (top of the walks), zone, cx, cz, rS (perimeter street), core (level 0: true) }
   The streets of a level are the city's kind (7 m road between 2.5 m walks) but exist only in the megastructure's plan,
   so the crowd's own network never sees them. A lane down the middle of each walk, stopping 6 m short of a crossing
   (where the walks stop); at a crossing each walk end is joined to the one round the corner and to the one across its
   own road. The perimeter street's two walks go all the way round; the streets that end on it join its inner walk,
   with a crossing to its outer walk (under the arches). On level 0 a ring round the neon's socket, a lane from each of
   the four crossings of the plaza to it, and a gathering at the socket. */
const MEGA_WALK = 4.75; // the middle of a walk, from the middle of its road
function plMega(m, tag) {
  const { streets, nodes, y, zone, cx, cz, rS } = m,
    shade = zone,
    made = [],
    rings = [],
    ends = new Map(),
    keyOf = p => Math.round(p[0] * 2) * 100000 + Math.round(p[1] * 2),
    lane = (pts, o) => {
      const L = crowdLane('pave', pts, Object.assign({ tag, shade, width: 2.2 }, o));
      if (L) {
        L.src = 'mega';
        made.push(L);
      }
      return L;
    };
  // the perimeter's walks: each ring in four quarters joined end to end
  for (const r of [rS - MEGA_WALK, rS + MEGA_WALK]) {
    const Q = [];
    for (let q = 0; q < 4; q++) {
      const P = [];
      for (let j = 0; j <= 12; j++) {
        const t = ((q * 12 + j) / 48) * 2 * Math.PI + (m.a0 || 0);
        P.push([cx + Math.cos(t) * r, y, cz + Math.sin(t) * r]);
      }
      const L = lane(P);
      if (L) Q.push(L);
    }
    for (let q = 0; q < Q.length; q++) crowdLink(Q[q], 1, Q[(q + 1) % Q.length], 0, false);
    rings.push(Q);
  }
  // a lane of the ring of radius r (or a piece of one, split): both its ends on the circle
  const rOf = (L, e) => {
      const q = crowdEndPt(L, e);
      return Math.hypot(q[0] - cx, q[2] - cz);
    },
    onRing = (r, x, z, reach) =>
      plNearest(
        x,
        z,
        y,
        reach,
        M => M.tag === tag && Math.abs(rOf(M, 0) - r) < 0.8 && Math.abs(rOf(M, 1) - r) < 0.8,
        0.5
      );
  // the streets' walks
  const toRing = [],
    axis = [];
  streets.forEach(([p, q, per, e0, e1, ax], si) => {
    if (per) return;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 14) return;
    const ux = (q[0] - p[0]) / len,
      uz = (q[1] - p[1]) / len;
    for (const sg of [-1, 1]) {
      const at = s => [p[0] + ux * s - uz * sg * MEGA_WALK, y, p[1] + uz * s + ux * sg * MEGA_WALK],
        P = [];
      for (let s = 6; s < len - 6; s += 16) P.push(at(s));
      P.push(at(len - 6));
      const L = lane(P, { side: sg });
      if (!L) continue;
      if (ax) {
        axis.push(L);
        continue;
      }
      for (const [e, c, inner] of [
        [0, p, e0],
        [1, q, e1]
      ]) {
        if (!inner) {
          toRing.push([L, e, c]);
          continue;
        }
        const k = keyOf(c);
        let l = ends.get(k);
        if (!l) ends.set(k, (l = []));
        l.push([L, e, si]);
      }
    }
  });
  // at each crossing: round the corner, and across the walk's own road
  for (const l of ends.values())
    for (let a = 0; a < l.length; a++)
      for (let b = a + 1; b < l.length; b++) {
        const [A, ea, sa] = l[a],
          [B, eb, sb] = l[b],
          pa = crowdEndPt(A, ea),
          pb = crowdEndPt(B, eb),
          d = Math.hypot(pa[0] - pb[0], pa[2] - pb[2]);
        if (sa !== sb && d < 6.5) crowdLink(A, ea, B, eb, false);
        else if (sa === sb && d < 11) crowdLink(A, ea, B, eb, true);
      }
  // the streets that end on the perimeter: onto its inner walk, and from there across to the outer one
  const rIn = rS - MEGA_WALK,
    rOut = rS + MEGA_WALK,
    crossed = new Set();
  for (const [L, e, c] of toRing) {
    const p = crowdEndPt(L, e),
      hit = onRing(rIn, p[0], p[2], 7);
    if (!hit) continue;
    const nI = crowdSplit(hit.M, hit.s);
    if (!nI) continue;
    for (const [N, f] of nI) crowdLink(L, e, N, f, false);
    // one crossing per street end
    const ck = keyOf(c);
    if (crossed.has(ck)) continue;
    crossed.add(ck);
    const t = Math.atan2(c[1] - cz, c[0] - cx),
      ho = onRing(rOut, cx + Math.cos(t) * rOut, cz + Math.sin(t) * rOut, 3),
      hi = onRing(rIn, cx + Math.cos(t) * rIn, cz + Math.sin(t) * rIn, 3);
    if (!ho || !hi) continue;
    const nO = crowdSplit(ho.M, ho.s),
      nJ = crowdSplit(hi.M, hi.s);
    if (nO && nJ) for (const [A, ea] of nJ) for (const [B, eb] of nO) crowdLink(A, ea, B, eb, true);
  }
  // the gate's street (level 0): crosses the others on the way (joined where the walks cross), meets the avenue
  // from the bridge at its outer end and the plaza's ring at its inner end
  if (axis.length) {
    const list = made.filter(L => !L.dead);
    plCrossLink(list);
    for (const L of made)
      if (!L.dead && L.links.some(l => !l.length))
        for (const e of [0, 1])
          if (!L.links[e].length) {
            const pE = crowdEndPt(L, e);
            if (Math.hypot(pE[0] - cx, pE[2] - cz) > rS + 8)
              plConnect(L, e, 12, M => plWalkable(M) && M.src !== 'mega');
          }
  }
  // level 0: the plaza round the core
  if (m.core) {
    const R = 14,
      ring = [];
    for (let q = 0; q < 2; q++) {
      const P = [];
      for (let j = 0; j <= 16; j++) {
        const t = ((q * 16 + j) / 32) * 2 * Math.PI;
        P.push([cx + Math.cos(t) * R, y, cz + Math.sin(t) * R]);
      }
      const L = lane(P, { width: 3 });
      if (L) ring.push(L);
    }
    if (ring.length === 2) {
      crowdLink(ring[0], 1, ring[1], 0, false);
      crowdLink(ring[1], 1, ring[0], 0, false);
    }
    for (const nd of nodes) {
      if (Math.abs(nd.i) + Math.abs(nd.j) !== 1) continue;
      const t = Math.atan2(nd.p[1] - cz, nd.p[0] - cx),
        A = [cx + Math.cos(t) * R, y, cz + Math.sin(t) * R],
        L = lane([[nd.p[0], y, nd.p[1]], A], { width: 4 });
      if (!L) continue;
      const hit = plNearest(A[0], A[2], y, 2, M => ring.includes(M) && !M.dead, 0.5);
      if (hit) {
        const nr = crowdSplit(hit.M, hit.s);
        if (nr) {
          for (const [N, f] of nr) crowdLink(L, 1, N, f, false);
          for (const [N] of nr) if (!ring.includes(N)) ring.push(N);
        }
      }
      // the crossing's walk ends: all four corners are within reach of its middle
      const l = ends.get(keyOf(nd.p)) || [];
      for (const [B, eb] of l) crowdLink(L, 0, B, eb, true);
    }
    // the gate's street: from the middle of its end to the ring, joined to both its walks' ends there
    const sx = streets.find(st => st[5]);
    if (sx) {
      const t = Math.atan2(sx[0][1] - cz, sx[0][0] - cx),
        r0 = Math.hypot(sx[0][0] - cx, sx[0][1] - cz) + 6,
        A = [cx + Math.cos(t) * r0, y, cz + Math.sin(t) * r0],
        B = [cx + Math.cos(t) * R, y, cz + Math.sin(t) * R],
        L = lane([A, B], { width: 4 });
      if (L) {
        for (const M of made)
          for (const e of [0, 1]) {
            if (M === L || M.dead || M.links[e].length) continue;
            const q = crowdEndPt(M, e);
            if (Math.hypot(q[0] - A[0], q[2] - A[2]) < 6) crowdLink(L, 0, M, e, true);
          }
        const hit = plNearest(B[0], B[2], y, 2, M => ring.includes(M) && !M.dead, 0.5),
          nr = hit && crowdSplit(hit.M, hit.s);
        if (nr) for (const [N, f] of nr) crowdLink(L, 1, N, f, false);
      }
    }
    crowdAddSpot('gather', cx, y, cz, { r: 11.5, n: 14, tag, shade });
  }
  PLACES.log.megaLanes += made.length;
}

/* ---------- the excavated via ---------- */
/* the floor is one wide lane from end wall to end wall; each stair a narrow lane joined to it at its foot and to the
   nearest pavement at its top; customers stand at the counters */
function plTrench(t, tag) {
  const L = plLane('square', t.floor, { width: 6 }, tag, 'trench');
  if (!L) return;
  PLACES.log.trenchLanes++;
  for (const pts of t.stairs) {
    const S = plLane('square', pts, { width: 1.4 }, tag, 'trench');
    if (!S) continue;
    PLACES.log.trenchLanes++;
    plConnect(S, 0, 6, M => M === L);
    plConnect(S, 1, 10, M => M.type === 'pave' || M.type === 'walk' || M.type === 'square');
  }
  for (const [x, z, y, dir] of t.counters) plStall([x, z, y, dir, 1.5], tag);
}
const PLACES_DO = {
  door: plDoor,
  square: plSquare,
  stall: plStall,
  gather: plGather,
  market: plMarket,
  academy: plAcademy,
  forum: plForum,
  mega: plMega,
  trench: plTrench
};

/* ---------- once for the whole city: stairways, escalators, landmarks ---------- */
function placesWorld(profiles) {
  if (!CROWD.ready) return;
  const t0 = performance.now(),
    log = PLACES.log;
  for (const o of profiles) {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm;
    if (p.kind !== 'gstair' && p.kind !== 'escal') continue;
    if (sm.len < 6) continue;
    // a point s metres along, v to the side (the frame of 91-level-roads-processional.js: v along the normal)
    const at = (s, v) => {
      let i = 0;
      while (i < sm.n - 2 && sm.s[i + 1] < s) i++;
      const t = clamp((s - sm.s[i]) / (sm.s[i + 1] - sm.s[i] || 1), 0, 1),
        x = lerp(sm.x[i], sm.x[i + 1], t),
        z = lerp(sm.y[i], sm.y[i + 1], t),
        nx = lerp(sm.nx[i], sm.nx[i + 1], t),
        nz = lerp(sm.ny[i], sm.ny[i + 1], t);
      return [x + nx * v, z + nz * v];
    };
    const made = [];
    if (p.kind === 'gstair') {
      // treads of 0.75 m, each level at the height of its start (as 91 builds them); a point on the middle of each
      const run = 0.75,
        half = KINDS.gstair.road / 2,
        vL = (1.6 + half) / 2,
        lo = pr.d[0] <= pr.d[sm.n - 1] ? 0 : 1; // the lower end (0: the start)
      for (const sg of [-1, 1]) {
        const P = [];
        // two points on each tread, so the figures keep to the treads and step up at the risers
        for (let s = 0; s + run <= sm.len; s += run) {
          const y = profileY(pr, s) + 0.07;
          for (const d of [0.2, 0.55]) {
            const q = at(s + d, sg * vL);
            P.push([q[0], y, q[1]]);
          }
        }
        if (P.length < 2) continue;
        // at the lower end the basin stands 4.5 m out on the axis: step out round it, wide of the cascade
        const sLow = lo ? sm.len : 0,
          dir = lo ? 1 : -1,
          yLow = profileY(pr, sLow) + 0.07,
          w1 = at(sLow + dir * 1.5, sg * (half + 1)),
          w2 = at(sLow + dir * 5, sg * (half + 2));
        const ext = [
          [w1[0], yLow, w1[1]],
          [w2[0], Math.max(hAt(w2[0], w2[1]), SHORE) + 0.1, w2[1]]
        ];
        const pts = lo ? P.concat(ext) : ext.reverse().concat(P);
        const L = crowdLane('stair', pts, { width: 3.4 });
        if (L) made.push(L);
      }
    } else {
      // an escalator: one lane up the middle of the belt
      const P = [],
        n = Math.max(2, Math.ceil(sm.len / 2));
      for (let k = 0; k <= n; k++) {
        const s = (sm.len * k) / n,
          q = at(s, 0);
        P.push([q[0], profileY(pr, s) + 0.15, q[1]]);
      }
      const L = crowdLane('stair', P, { width: 2 });
      if (L) made.push(L);
    }
    for (const L of made) for (const e of [0, 1]) plConnect(L, e, 9, plWalkable);
    log.stairLanes += made.length;
  }
  // gathering at monuments: a ring round each, as wide as what stands there
  for (const m of S.marks) {
    if (!['obelisk', 'hcol', 'colossus', 'shrine', 'emperor', 'amph', 'nymph'].includes(m.t)) continue;
    // the amphitheatre's arena is dug out (67-sunken-arena.js): its crowd stands down on the sand, round the fight
    const ar = m.t === 'amph' ? (W3.arenas || []).find(a => a.x === m.x && a.z === m.y) : null,
      g = ar ? ar.y : Math.max(hAt(m.x, m.y), SHORE),
      pt = plFrame(m.x, m.y, m.a || 0);
    if (m.t === 'nymph') {
      // in front of the basin: an arc facing the fountain wall
      let d = 0;
      for (; d < 20; d += 0.5) {
        const q = pt(0, 1.5 - d);
        if (placesFloor(q[0], q[1], g) !== null) break;
      }
      const c = pt(0, 1.5 - d - 1),
        b = pt(0, -100);
      crowdAddSpot('stall', c[0], g + 0.05, c[1], {
        dir: Math.atan2(b[1] - c[1], b[0] - c[0]),
        r: 4,
        n: 8
      });
      log.gather++;
      continue;
    }
    // a level amphitheatre's piazza fountain stands in its middle (60-landmarks: a basin 8 m square)
    const r = plClearRadius(m.x, m.y, g, ar ? ar.r : m.t === 'amph' ? 4.5 : 0);
    if (r === null || r > 16) continue;
    crowdAddSpot('gather', m.x, g + 0.05, m.y, { r: r + 1.2, n: clamp(Math.round((r + 1.2) * 1.5), 6, 14) });
    log.gather++;
  }
  log.worldMs = Math.round(performance.now() - t0);
}
// how far from (x, z) the ground is free in every direction (the widest of 12 rays), from r0 on; null if not within 16 m
function plClearRadius(x, z, g, r0) {
  let R = 0;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    let r = r0 || 0.5;
    for (; r <= 16; r += 0.5) {
      const qx = x + Math.cos(a) * r,
        qz = z + Math.sin(a) * r;
      if (placesFloor(qx, qz, g) !== null && !solidAt(qx, qz, s => s.y1 > g + 0.4 && s.y0 < g + 2)) break;
    }
    if (r > 16) return null;
    R = Math.max(R, r);
  }
  return R;
}
