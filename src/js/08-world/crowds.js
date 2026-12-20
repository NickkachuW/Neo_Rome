/* ================= crowds: people and automata walking the pavements near the player =================
   About 2,000 figures (CROWD.budget) live within a radius of the camera. They walk a graph of walk lanes: both
   pavements of every ground street, avenue, alley and via triumphalis, and the middle of every walkway, cut where
   another carriageway crosses them; each lane end is joined to the lane ends near it that a straight walk over road
   surface reaches (turn the corner, cross the side street, cross the road at the junction; never diagonally across a
   junction, never through a block). Figures walk both ways, each at its own speed and its own distance from the kerb,
   now and then stop for a moment, and at a lane end take a joined lane (weighted by how busy that lane should be) or
   turn back where there is none. The player passes through them (no collision).

   How many: each lane is cut into bins of 20 to 40 m, and each bin takes the shade painted beside it and the density
   of the plan (docs/life/PLAN.md): people / automata per 100 m of pavement (CROWD_DENSITY). The nearest bins are kept
   filled up to the budget; the radius that holds the budget (W3.crowdLog.radius) shrinks in busy quarters and grows
   in quiet ones (at most CROWD.rMax, measured from the camera, so a high camera sees few or none). Figures are
   spawned into bins short of their number and removed from bins over it and beyond the radius, only where the
   camera does not look (behind it, or far), except when the camera jumps (the whole crowd is laid out again).
   Dress by quarter (crowdDress): togas and stolae in the Temple quarter and on paving and forum squares, long coats
   with a thin red-orange trim (some hooded) in the insulae and Works, tunics and stolae in warm earth colours
   elsewhere; automata polished or worn by automatonMaterial(shade), some carrying crates.

   CPU: the figures are posed and moved on the GPU (crowd-figures.js). The CPU only hands a figure its next straight
   piece of path when it reaches the end of the last one (about once every 2 to 10 s per figure), and rebalances the
   bins twice a second. Seen from high up (flying, the overview) the budget falls from 2,000 at 60 m above the ground
   to none at 250 m. Deterministic: every choice is hash2 of a counter and a place, never Math.random; the same
   build and the same camera path give the same crowd.

   API for the next agents (lanes and spots may be added before or after the crowd is built; before, they are queued):
     crowdAddLane(type, pts, opts) -> lane
       type: 'pave' (pavement), 'walk' (walkway), 'square' (a path across a square or piazza), 'stair', 'door' (from a
             doorway to the pavement), 'interior' (inside a walk-in building). Only the type name differs for now;
             a later agent may give stairs their own gait.
       pts:  [[x, y, z], ...] in world coordinates (y up: the height of the walking surface), at least two points.
       opts: width (usable width, m; default 2), shade (ZT type; default: painted beside the lane), people, automata
             (per 100 m, default from the shade), connect (default true: each end is joined to lane ends within
             opts.reach (default 6 m), or else to the nearest point of a lane within reach, which is split there),
             sink0 / sink1 (true: a doorway at that end; figures that reach it go in and vanish, and new ones step
             out of it even in view), tag (crowdRemoveTag(tag) removes every lane and spot with it, e.g. a tile id;
             added while a tile builds, a lane or spot without a tag gets 'tile:' + its id and leaves with the tile),
             pick (its weight when a figure chooses its way at a lane end, default 1), rate (a doorway: the chance
             each half second that an idle door lets someone out, default 0.35). On a 'stair' lane figures walk at
             0.7 of their speed with shorter steps. Figures at spots come out of the budget (at most a third).
     crowdAddSpot(kind, x, y, z, opts)
       kind: 'gather' (figures standing in a ring round a point, facing it: a fountain, a shrine, a statue),
             'stall' (a short arc in front of a stall, facing it: market crowds), 'stand' (figures standing about),
             'door' (a doorway: a short 'door' lane from the point to the nearest lane within 15 m, sink at the door).
       opts: n (figures; default 6, 'stall' 4, 'stand' 2), r (ring radius, default 3), face ([x, z] they look at;
             default the spot), dir (for 'stall': the heading the stall faces, radians), shade, tag.
     crowdRemoveTag(tag)
     crowdLater(fn, tag): run fn once the crowd and the places' lanes exist (crowdLaterFlush; crowd-interiors.js).
   Interiors (the market hall, the forum's basilica and colonnades, the baths, the pool hall): crowd-interiors.js.
   Handcarts in the Market quarter and litters in the rich quarters walk the same lanes: crowd-carts.js.
   Test hooks: W3.crowdLog (the counts, computed when read by crowdStats()),
   crowdBench(n) (times n steps of the crowd, ms per step). W3.crowdOff = true stops and hides the crowd. */
const CROWD = {
  budget: 2000,
  budgetNow: 2000, // the budget for the camera's height (crowdStep)
  rMax: 420, // m from the camera
  rMin: 40,
  lanes: [],
  bins: [],
  spots: [],
  walkers: [],
  types: [],
  queue: { lanes: [], spots: [], fns: [] },
  ready: false
};
// run fn once the crowd exists (at once if it does); tag: crowdRemoveTag(tag) forgets it while it waits
function crowdLater(fn, tag) {
  CROWD.queue.fns.push([tag, fn]);
}
// and run them: after the places' lanes are laid (build-world.js, and the end of every tile built, tiles.js), so the
// interiors' doors find the square and door lanes too
function crowdLaterFlush() {
  if (!CROWD.ready) return;
  const q = CROWD.queue.fns;
  CROWD.queue.fns = [];
  for (const a of q) a[1]();
}
// people / automata per 100 m of pavement, by shade (docs/life/PLAN.md); unpainted, gardens and pine groves: quiet
const CROWD_DENSITY = {
  [ZT.OLD]: [40, 6],
  [ZT.MARKET]: [55, 8],
  [ZT.WORKS]: [12, 25],
  [ZT.SETBACK]: [28, 4],
  [ZT.TOWERS]: [22, 6],
  [ZT.SKY]: [18, 3],
  [ZT.ACADEMY]: [15, 2],
  [ZT.HOUSES]: [4, 3],
  [ZT.PLAZA]: [35, 5],
  [ZT.PARK]: [8, 1],
  [ZT.FOREST]: [4, 1],
  [ZT.NONE]: [6, 1]
};
const CROWD_LANE_TYPES = ['pave', 'walk', 'square', 'stair', 'door', 'interior'];
const CROWD_PEOPLE = ['tunicM', 'stolaF', 'stolaV', 'togaM', 'coatM', 'coatF', 'coatH'],
  CROWD_AUTO = ['autoPol', 'autoWorn', 'autoPolC', 'autoWornC'];

/* palettes (sRGB hex; turned linear when used) */
const CROWD_PAL = {
  skin: [0xf0c8a6, 0xe2b08c, 0xcf9a72, 0xb67e56, 0x9a643f, 0x7c4c2e, 0x5e3820, 0x46291a],
  earth: [0xc8955a, 0xa8502e, 0x6b7350, 0x8a5a3a, 0xd6c6a0, 0x7a2e22, 0x5a4a3c, 0xb07a3a, 0x9c6b4a, 0x7d6a48],
  belt: [0x5a3a22, 0x3a2a1c, 0x7a5a3a, 0x2a1e16, 0x6a4a2a],
  stola: [0x9b2a22, 0xc28a3e, 0x4e3446, 0x3e4a5e, 0xd8cdb4, 0x8a4a2a, 0x6b5a3a, 0xa8743c],
  stolaRich: [0x9b2a22, 0x7a1e2a, 0xd8cdb4, 0xe6dcc6, 0x3e4a5e, 0xc28a3e, 0x4e3446],
  palla: [0xe2d8c0, 0x9b2a22, 0xb88a4a, 0x5a4a3c, 0x3a3040, 0xd0c0a0],
  toga: [0xe8e0cc, 0xddd3bb, 0xefe8d8, 0xd9cfb6],
  togaSash: [0xd2c6aa, 0xc9bd9f, 0x7a1e2a, 0x8a2a22],
  coat: [0x2c2c33, 0x4a4650, 0x5f6a52, 0x3a2e28, 0xa9472e, 0x1e2026, 0x6a5a48, 0x4a3a30, 0x2e3a34, 0x7a3a24],
  trousers: [0x1e1c1c, 0x2a2622, 0x34302c, 0x24262a, 0x3a2e26],
  crate: [0x8a6038, 0x7a5430, 0x9a7044, 0x6a4a2c, 0x5a5048]
};
const _crowdCol = new Map();
function crowdLin(hex) {
  let c = _crowdCol.get(hex);
  if (!c) _crowdCol.set(hex, (c = lin(hex)));
  return c;
}

/* what a figure of this shade wears, from a die h in 0..1 (and h2 for the gender) */
function crowdDress(zt, h, h2) {
  const man = h2 < 0.5;
  if (zt === ZT.TOWERS || zt === ZT.PLAZA)
    return man ? (zt === ZT.PLAZA && h < 0.35 ? 'tunicM' : 'togaM') : h < 0.4 ? 'stolaV' : 'stolaF';
  if (zt === ZT.OLD || zt === ZT.SETBACK || zt === ZT.WORKS) return h < 0.33 ? 'coatH' : man ? 'coatM' : 'coatF';
  // elsewhere tunics and stolae; a few togas in the rich quarters
  if (man) return (zt === ZT.SKY || zt === ZT.ACADEMY || zt === ZT.HOUSES) && h < 0.18 ? 'togaM' : 'tunicM';
  return h < 0.3 ? 'stolaV' : 'stolaF';
}

/* ---------- lanes ---------- */
// a lane from points [[x, y, z], ...]: simplified, with arc lengths, normals, and its bins
function crowdLane(type, pts, o) {
  o = o || {};
  // drop points closer than 0.2 m (0.1 m where the height changes: the edges of the treads on a stair), then simplify:
  // keep a point where the direction turns or every 18 m
  const P = [];
  for (const q of pts) {
    const l = P[P.length - 1];
    if (!l || Math.hypot(q[0] - l[0], q[2] - l[2]) > (Math.abs(q[1] - l[1]) > 0.05 ? 0.1 : 0.2)) P.push(q);
  }
  if (P.length < 2) return null;
  const K = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const a = K[K.length - 1],
      b = P[i],
      c = P[i + 1],
      d1x = b[0] - a[0],
      d1z = b[2] - a[2],
      d2x = c[0] - b[0],
      d2z = c[2] - b[2],
      l1 = Math.hypot(d1x, d1z),
      l2 = Math.hypot(d2x, d2z),
      cr = Math.abs(d1x * d2z - d1z * d2x) / (l1 * l2 || 1);
    // the deviation of b from the chord a-c, and height changes, decide
    const ex = c[0] - a[0],
      ez = c[2] - a[2],
      el = Math.hypot(ex, ez) || 1,
      dev = Math.abs((b[0] - a[0]) * ez - (b[2] - a[2]) * ex) / el,
      dy = Math.abs(b[1] - lerp(a[1], c[1], l1 / (l1 + l2 || 1)));
    if (dev > 0.12 || dy > 0.08 || l1 > 18 || cr > 0.06) K.push(b);
  }
  K.push(P[P.length - 1]);
  const n = K.length,
    xyz = new Float32Array(n * 3),
    nrm = new Float32Array(n * 2),
    cum = new Float32Array(n),
    st = K.some(q => q[3]) ? new Uint8Array(n) : null; // 1 on the treads of a stair
  K.forEach((q, i) => {
    if (st) st[i] = q[3] ? 1 : 0;
    xyz[i * 3] = q[0];
    xyz[i * 3 + 1] = q[1];
    xyz[i * 3 + 2] = q[2];
    if (i) cum[i] = cum[i - 1] + Math.hypot(q[0] - K[i - 1][0], q[2] - K[i - 1][2]);
  });
  for (let i = 0; i < n; i++) {
    const a = K[Math.max(0, i - 1)],
      b = K[Math.min(n - 1, i + 1)],
      dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dz) || 1;
    // the left of the direction of the points
    nrm[i * 2] = -dz / l;
    nrm[i * 2 + 1] = dx / l;
  }
  const L = {
    id: CROWD.lanes.length,
    type,
    n,
    xyz,
    nrm,
    cum,
    st,
    len: cum[n - 1],
    w: Math.max(0, (o.width == null ? 2 : o.width) / 2 - 0.35), // how far either side of the line a figure may walk
    links: [[], []],
    sink: [!!o.sink0, !!o.sink1],
    side: o.side || 0, // for a pavement: which side of its street (+1 left, -1 right), to find the shade beside it
    shade: o.shade,
    dens: o.people != null || o.automata != null ? [o.people || 0, o.automata || 0] : null,
    tag: o.tag,
    pick: o.pick, // weight of this lane when a figure picks its way at a lane end (default 1; doorways less)
    rate: o.rate, // a doorway: the chance each half second that an idle door lets someone out (default 0.35)
    bins: [],
    binOf: null,
    dead: false
  };
  CROWD.lanes.push(L);
  crowdBins(L);
  return L;
}
// cut a lane into bins of 20 to 40 m (at its points), each with its shade and its numbers
function crowdBins(L) {
  for (const b of L.bins) b.dead = true;
  L.bins = [];
  L.binOf = new Int32Array(L.n);
  let k0 = 0;
  const close = k1 => {
    const b = { lane: L, k0, k1, len: L.cum[k1] - L.cum[k0], np: 0, na: 0, dead: false, id: CROWD.bins.length };
    // the middle of the bin, and the shade beside it
    const s = (L.cum[k0] + L.cum[k1]) / 2,
      q = crowdLanePoint(L, s, 0);
    b.x = q[0];
    b.y = q[1];
    b.z = q[2];
    let zt = L.shade;
    if (zt == null) {
      zt = 0;
      const k = Math.min(L.n - 1, Math.max(0, (k0 + k1) >> 1)),
        nx = L.nrm[k * 2],
        nz = L.nrm[k * 2 + 1],
        sd = L.side || 1;
      for (const d of L.side ? [3, 7, 12, -9] : [4, -4, 9, -9]) {
        const t = zoneTypeAt(b.x + nx * sd * d, b.z + nz * sd * d);
        if (t) {
          zt = t;
          break;
        }
      }
    }
    b.shade = zt;
    const D = L.dens || CROWD_DENSITY[zt] || CROWD_DENSITY[0];
    b.tp = (D[0] * b.len) / 100;
    b.ta = (D[1] * b.len) / 100;
    for (let k = k0; k < k1; k++) L.binOf[k] = L.bins.length;
    L.binOf[k1] = L.bins.length;
    L.bins.push(b);
    CROWD.bins.push(b);
    CROWD.binGridDirty = true;
    k0 = k1;
  };
  for (let k = 1; k < L.n; k++) {
    const rest = L.len - L.cum[k];
    if (k === L.n - 1 || (L.cum[k] - L.cum[k0] >= 20 && rest >= 10) || L.cum[k] - L.cum[k0] >= 40) close(k);
  }
  if (!L.bins.length) close(L.n - 1);
}
// a point s metres along a lane, lat metres to its left: [x, y, z]
function crowdLanePoint(L, s, lat) {
  const c = L.cum;
  let k = 0;
  while (k < L.n - 2 && c[k + 1] < s) k++;
  const t = clamp((s - c[k]) / (c[k + 1] - c[k] || 1), 0, 1),
    X = L.xyz,
    N = L.nrm;
  return [
    lerp(X[k * 3], X[k * 3 + 3], t) + lerp(N[k * 2], N[k * 2 + 2], t) * lat,
    lerp(X[k * 3 + 1], X[k * 3 + 4], t),
    lerp(X[k * 3 + 2], X[k * 3 + 5], t) + lerp(N[k * 2 + 1], N[k * 2 + 3], t) * lat
  ];
}
const crowdEndPt = (L, e) => {
  const k = e ? L.n - 1 : 0;
  return [L.xyz[k * 3], L.xyz[k * 3 + 1], L.xyz[k * 3 + 2]];
};
function crowdLink(A, ea, B, eb, cross) {
  if (A.links[ea].some(l => l.lane === B && l.end === eb)) return;
  A.links[ea].push({ lane: B, end: eb, cross: !!cross });
  B.links[eb].push({ lane: A, end: ea, cross: !!cross });
}

/* ---------- the pavement network from the street profiles ---------- */
/* Stairs (hill stairs, 18 Dec 2026). The treads a road's stair flights and stepped bays lay (o.stairs, recorded by
   91-level-roads-processional.js) lie above the road's own profile, and at the foot of a flight, where the road
   bends up out of a level junction, by up to 0.9 m; a lane at the profile walked people through the steps there.
   crowdStairY(o, s, v): the top of the tread s metres along road o, v metres to its side, or null where there is
   none (off the stair, or on the smooth strip down the middle of a stepped bay).
   crowdStairPts(o, a, b, v): [s, y] just inside both ends of every tread between a and b, so that a lane climbs
   tread by tread instead of gliding up a ramp through them. */
function crowdStairAt(o, s) {
  const ST = o.stairs;
  if (!ST || !ST.length) return -1;
  let lo = 0,
    hi = ST.length - 1;
  if (s < ST[0].s || s > ST[hi].s + ST[hi].len) return -1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (ST[m].s <= s) lo = m;
    else hi = m - 1;
  }
  return s <= ST[lo].s + ST[lo].len ? lo : -1;
}
function crowdStairY(o, s, v) {
  const q = crowdStairAt(o, s);
  if (q < 0) return null;
  const t = o.stairs[q];
  if (Math.abs(v) < t.strip) return null;
  const n = t.tops.length;
  return t.tops[clamp(Math.floor(((s - t.s) / t.len) * n), 0, n - 1)];
}
function crowdStairPts(o, a, b, v) {
  const ST = o.stairs,
    out = [];
  if (!ST || !ST.length) return out;
  const dir = b >= a ? 1 : -1,
    lo = Math.min(a, b),
    hi = Math.max(a, b);
  if (lo > ST[ST.length - 1].s + ST[ST.length - 1].len || hi < ST[0].s) return out;
  // the first stair bay that could reach past lo
  let q0 = 0,
    q1 = ST.length - 1;
  while (q0 < q1) {
    const m = (q0 + q1 + 1) >> 1;
    if (ST[m].s <= lo) q0 = m;
    else q1 = m - 1;
  }
  for (let q = q0; q < ST.length && ST[q].s < hi; q++) {
    const t = ST[q];
    if (t.s + t.len <= lo || Math.abs(v) < t.strip) continue;
    const n = t.tops.length,
      e = t.len / n;
    for (let k = 0; k < n; k++) {
      const s0 = t.s + e * k,
        y = t.tops[k];
      for (const sq of [s0 + Math.min(0.06, e * 0.15), s0 + e - Math.min(0.06, e * 0.15)])
        if (sq > lo + 0.05 && sq < hi - 0.05) out.push([sq, y]);
    }
  }
  out.sort((p, q) => (p[0] - q[0]) * dir);
  return out;
}
function crowdBuildNet(profiles) {
  const WAYS = new Set(['street', 'avenue', 'alley', 'triumph']),
    ways = [],
    walks = [];
  for (const o of profiles) {
    if (WAYS.has(o.p.kind) && o.p.level === 'ground') ways.push(o);
    else if (o.p.kind === 'foot') walks.push(o);
  }
  // the road surface: every carriageway (ways) and walkway, as segments in a 16 m grid
  const all = ways.concat(walks),
    grid = new Map(),
    cell = (x, z) => ((x / 16) | 0) * 4096 + ((z / 16) | 0);
  all.forEach((o, wi) => {
    const sm = o.pr.sm,
      K = KINDS[o.p.kind],
      half = K.road / 2;
    o._crow = {
      wi,
      half,
      tot: half + K.walk,
      cw: WAYS.has(o.p.kind),
      half4: (half + 0.4) ** 2,
      tot6: (half + K.walk + 0.6) ** 2
    };
    const n = sm.closed ? sm.n + 1 : sm.n;
    for (let j = 0; j < n - 1; j++) {
      const a = j % sm.n,
        b = (j + 1) % sm.n,
        x0 = Math.min(sm.x[a], sm.x[b]),
        x1 = Math.max(sm.x[a], sm.x[b]),
        z0 = Math.min(sm.y[a], sm.y[b]),
        z1 = Math.max(sm.y[a], sm.y[b]);
      const r = o._crow.tot + 0.7;
      for (let cx = ((x0 - r) / 16) | 0; (cx <= (x1 + r) / 16) | 0; cx++)
        for (let cz = ((z0 - r) / 16) | 0; (cz <= (z1 + r) / 16) | 0; cz++) {
          const k = cx * 4096 + cz;
          let l = grid.get(k);
          if (!l) grid.set(k, (l = []));
          l.push(wi, a, b);
        }
    }
  });
  // squared distance from a point to a segment
  const segD2 = (px, pz, ax, az, bx, bz) => {
    const dx = bx - ax,
      dz = bz - az,
      l2 = dx * dx + dz * dz || 1;
    let t = ((px - ax) * dx + (pz - az) * dz) / l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + dx * t - px,
      ez = az + dz * t - pz;
    return ex * ex + ez * ez;
  };
  // which carriageways cover a point (into out), and is it on any road surface at all
  const probe = (x, z, out) => {
    const l = grid.get(cell(x, z));
    let on = false;
    if (!l) return false;
    for (let i = 0; i < l.length; i += 3) {
      const o = all[l[i]],
        sm = o.pr.sm,
        C = o._crow,
        d2 = segD2(x, z, sm.x[l[i + 1]], sm.y[l[i + 1]], sm.x[l[i + 2]], sm.y[l[i + 2]]);
      if (d2 < C.tot6) on = true;
      if (C.cw && d2 < C.half4) out.add(l[i]);
    }
    return on;
  };
  // is a point on a carriageway other than way skip's?
  const blocked = (x, z, skip) => {
    const l = grid.get(cell(x, z));
    if (!l) return false;
    for (let i = 0; i < l.length; i += 3) {
      if (l[i] === skip) continue;
      const o = all[l[i]],
        C = o._crow;
      if (!C.cw) continue;
      const sm = o.pr.sm;
      if (segD2(x, z, sm.x[l[i + 1]], sm.y[l[i + 1]], sm.x[l[i + 2]], sm.y[l[i + 2]]) < C.half4) return true;
    }
    return false;
  };
  const made = [],
    tA = performance.now();
  // 1. the pavements of every way, cut where another carriageway crosses them
  for (const o of ways) {
    const sm = o.pr.sm,
      pr = o.pr,
      C = o._crow,
      K = KINDS[o.p.kind];
    if (K.walk < 0.8) continue;
    const n = sm.closed ? sm.n + 1 : sm.n;
    // the carriageway too: nothing drives on the ground in Neo Rome (the cars fly), so people walk in the street
    for (const sgn of [-1, 0, 1]) {
      const road = sgn === 0;
      if (road && C.half < 1.5) continue;
      const off0 = road ? 0 : sgn * (C.half + K.walk / 2),
        pts = [],
        free = [],
        trim = W3.deadTrim && W3.deadTrim.get(o.p); // what stands on the last metres of a dead end (82-dead-ends.js)
      let zigDone = null;
      for (let j = 0; j < n; j++) {
        const i = j % sm.n,
          zs = zigAt(o, sm.s[i]);
        /* zigzag stairs (01-map/zigzag-stairs.js): the walk up the middle follows the first zigzag, landing to landing
           and tread by tread; the pavements stop at its foot and head */
        if (zs) {
          if (!road) {
            const q = zigPt(o, sm.s[i], off0);
            pts.push([q[0], pr.d[i], q[1], 0]);
            free.push(false);
            continue;
          }
          if (zigDone === zs) continue;
          zigDone = zs;
          for (const q of zs.dir > 0 ? zs.path : zs.path.slice().reverse()) {
            pts.push([q[0], q[1] + 0.03, q[2], 1]);
            free.push(true);
          }
          continue;
        }
        const ms = Math.min(sm.ms[i] || 1, 2),
          // beside the small buildings of a hill stair (hill-stairs.js): nobody on their side, and on an alley the
          // people in the middle keep over to the other
          hv = C.half + K.walk - HSTAIR.wide / 2,
          strip =
            hillStripAt(sm.x[i] + sm.nx[i] * hv, sm.y[i] + sm.ny[i] * hv, 0.8) ||
            hillStripAt(sm.x[i] - sm.nx[i] * hv, sm.y[i] - sm.ny[i] * hv, 0.8),
          off = road && C.half + K.walk < 4 ? -strip * 0.7 : off0,
          x = sm.x[i] + sm.nx[i] * off * ms,
          z = sm.y[i] + sm.ny[i] * off * ms;
        const i0 = Math.max(0, i - 2),
          i1 = Math.min(sm.n - 1, i + 2),
          steep = Math.abs(pr.d[i1] - pr.d[i0]) > HSTAIR.min * (sm.s[i1] - sm.s[i0]), // on the treads of a stair
          ty = crowdStairY(o, sm.s[i], off * ms),
          ok =
            (road || (!blocked(x, z, C.wi) && strip !== sgn)) &&
            !(trim && (sm.s[i] < trim[0] || sm.s[i] > sm.len - trim[1]));
        pts.push([x, ty !== null ? ty + 0.03 : pr.d[i] + (steep ? 0.3 : road ? 0.16 : 0.1), z, ty !== null ? 1 : 0]);
        free.push(ok);
        // up the treads to the next sample, one by one
        if (j < n - 1 && !sm.closed) {
          const i2 = i + 1,
            ms2 = Math.min(sm.ms[i2] || 1, 2),
            ds = sm.s[i2] - sm.s[i] || 1;
          for (const [sq, y] of crowdStairPts(o, sm.s[i], sm.s[i2], off)) {
            const t = (sq - sm.s[i]) / ds,
              m = lerp(ms, ms2, t);
            pts.push([
              lerp(sm.x[i], sm.x[i2], t) + lerp(sm.nx[i], sm.nx[i2], t) * off * m,
              y + 0.03,
              lerp(sm.y[i], sm.y[i2], t) + lerp(sm.ny[i], sm.ny[i2], t) * off * m,
              1
            ]);
            free.push(ok);
          }
        }
      }
      // closed and never cut: one ring, its two ends joined
      if (sm.closed && free.every(Boolean)) {
        const L = crowdLane(
          road ? 'walk' : 'pave',
          pts,
          road ? { width: 2 * C.half - 1 } : { width: K.walk, side: sgn }
        );
        if (L) {
          crowdLink(L, 0, L, 1, false);
          made.push(L);
        }
        continue;
      }
      let a = -1;
      const np = pts.length;
      for (let j = 0; j <= np; j++) {
        if (j < np && free[j]) {
          if (a < 0) a = j;
          continue;
        }
        if (a >= 0 && j - a >= 2) {
          const L = crowdLane(
            road ? 'walk' : 'pave',
            pts.slice(a, j),
            road ? { width: 2 * C.half - 1 } : { width: K.walk, side: sgn }
          );
          if (L && L.len >= 3) made.push(L);
          else if (L) L.dead = true;
        }
        a = -1;
      }
    }
  }
  // 2. walkways: one lane along the middle of each
  for (const o of walks) {
    const sm = o.pr.sm,
      pr = o.pr,
      pts = [];
    for (let i = 0; i < sm.n; i++) {
      const ty = crowdStairY(o, sm.s[i], 0);
      pts.push([sm.x[i], ty !== null ? ty + 0.03 : pr.d[i] + 0.1, sm.y[i], ty !== null ? 1 : 0]);
      if (i < sm.n - 1)
        for (const [sq, y] of crowdStairPts(o, sm.s[i], sm.s[i + 1], 0)) {
          const t = (sq - sm.s[i]) / (sm.s[i + 1] - sm.s[i] || 1);
          pts.push([lerp(sm.x[i], sm.x[i + 1], t), y + 0.03, lerp(sm.y[i], sm.y[i + 1], t), 1]);
        }
    }
    const L = crowdLane('walk', pts, { width: KINDS.foot.road });
    if (L) made.push(L);
  }
  const tB = performance.now();
  // 3. join lane ends that a straight walk over road surface reaches: turn the corner, cross the side street, cross
  //    the road; not across two carriageways (diagonally over a junction), not through a block
  const eg = new Map(),
    ends = [];
  for (const L of made)
    for (const e of [0, 1]) {
      const p = crowdEndPt(L, e),
        k = ((p[0] / 32) | 0) * 4096 + ((p[2] / 32) | 0),
        // the way out of the lane at this end
        kk = e ? L.n - 1 : 0,
        k2 = e ? L.n - 2 : 1,
        dx = (L.xyz[kk * 3] - L.xyz[k2 * 3]) / (Math.abs(L.cum[kk] - L.cum[k2]) || 1),
        dz = (L.xyz[kk * 3 + 2] - L.xyz[k2 * 3 + 2]) / (Math.abs(L.cum[kk] - L.cum[k2]) || 1),
        E = { L, e, p, dx, dz, i: ends.length };
      ends.push(E);
      let l = eg.get(k);
      if (!l) eg.set(k, (l = []));
      l.push(E);
    }
  const crossed = new Set();
  let nLinks = 0;
  for (const E of ends) {
    const cx = (E.p[0] / 32) | 0,
      cz = (E.p[2] / 32) | 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const l = eg.get((cx + a) * 4096 + cz + b);
        if (!l) continue;
        for (const F of l) {
          if (F.i <= E.i || F.L === E.L) continue;
          const vx = F.p[0] - E.p[0],
            vz = F.p[2] - E.p[2],
            d = Math.hypot(vx, vz);
          if (d > 30 || Math.abs(F.p[1] - E.p[1]) > 1.6) continue;
          if (d > 0.5 && (vx * E.dx + vz * E.dz < -1 || -vx * F.dx - vz * F.dz < -1)) continue;
          crossed.clear();
          let ok = true;
          const steps = Math.max(1, Math.ceil(d / 1.5));
          for (let s = 0; s <= steps && ok; s++) {
            const t = s / steps;
            if (!probe(E.p[0] + vx * t, E.p[2] + vz * t, crossed) || crossed.size > 1) ok = false;
          }
          if (!ok) continue;
          // the carriageways crossed, not counting a way whose pavement the walk starts or ends on beside it
          if (crossed.size > 1) continue;
          crowdLink(E.L, E.e, F.L, F.e, crossed.size === 1);
          nLinks++;
        }
      }
  }
  return {
    ways: ways.length,
    walks: walks.length,
    lanes: made.length,
    links: nLinks,
    msLanes: Math.round(tB - tA),
    msLinks: Math.round(performance.now() - tB)
  };
}

/* ---------- the figures' meshes ---------- */
function crowdMeshes(group) {
  const M3 = W3.mats;
  automatonMats(M3);
  const pm = crowdPatch(new THREE.MeshLambertMaterial({ color: 0xffffff }), CROWD_PIV.people, 'people', true),
    am = {
      autoPol: crowdPatch(M3.wall.autoPol, CROWD_PIV.auto, 'autoPol', false),
      autoWorn: crowdPatch(M3.wall.autoWorn, CROWD_PIV.auto, 'autoWorn', false)
    },
    cm = crowdPatch(new THREE.MeshLambertMaterial({ color: 0xffffff }), CROWD_PIV.auto, 'crate', true);
  CROWD.mats = [pm, am.autoPol, am.autoWorn, cm];
  const geos = {};
  for (const k of CROWD_PEOPLE) geos[k] = crowdPersonGeo(k);
  geos.auto = crowdAutomatonGeo(false);
  geos.autoC = crowdAutomatonGeo(true);
  geos.crate = crowdCrateGeo();
  const make = (name, geo, mat, cap, auto, extra) => {
    const G = new THREE.InstancedBufferGeometry();
    G.index = geo.index;
    for (const k in geo.attributes) G.setAttribute(k, geo.attributes[k]);
    const A = {};
    for (const [k, w] of [
      ['aP0', 4],
      ['aV', 4],
      ['aW', 4],
      ['aC1', 3],
      ['aC2', 3],
      ['aSk', 4]
    ]) {
      A[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * w), w);
      A[k].setUsage(THREE.DynamicDrawUsage);
      G.setAttribute(k, A[k]);
    }
    G.instanceCount = 0;
    const mesh = new THREE.Mesh(G, mat);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.name = 'crowd-' + name;
    group.add(mesh);
    const T = {
      name,
      auto,
      cap,
      n: 0,
      A,
      mesh,
      meshes: [mesh],
      slots: [],
      lo: Infinity,
      hi: -1,
      tri: (geo.index ? geo.index.count : geo.attributes.position.count) / 3
    };
    if (extra) {
      // a second mesh sharing the instances (the crate on a carrier's head)
      const G2 = new THREE.InstancedBufferGeometry();
      for (const k in extra.geo.attributes) G2.setAttribute(k, extra.geo.attributes[k]);
      for (const k in A) G2.setAttribute(k, A[k]);
      G2.instanceCount = 0;
      const m2 = new THREE.Mesh(G2, extra.mat);
      m2.frustumCulled = false;
      m2.receiveShadow = true;
      m2.name = 'crowd-' + name + '-crate';
      group.add(m2);
      T.meshes.push(m2);
      T.tri += extra.geo.attributes.position.count / 3;
    }
    CROWD.types.push(T);
    return T;
  };
  const cap = CROWD.budget + 400;
  CROWD.types = [];
  CROWD.typeOf = {};
  for (const k of CROWD_PEOPLE) CROWD.typeOf[k] = make(k, geos[k], pm, cap, false);
  CROWD.typeOf.autoPol = make('autoPol', geos.auto, am.autoPol, cap >> 1, true);
  CROWD.typeOf.autoWorn = make('autoWorn', geos.auto, am.autoWorn, cap >> 1, true);
  CROWD.typeOf.autoPolC = make('autoPolC', geos.autoC, am.autoPol, cap >> 2, true, { geo: geos.crate, mat: cm });
  CROWD.typeOf.autoWornC = make('autoWornC', geos.autoC, am.autoWorn, cap >> 2, true, { geo: geos.crate, mat: cm });
}

/* ---------- build ---------- */
function buildCrowds(group, profiles) {
  const t0 = performance.now();
  CROWD.ready = false;
  CROWD.lanes = [];
  CROWD.bins = [];
  CROWD.spots = [];
  CROWD.walkers = [];
  CROWD.free = [];
  CROWD.T = 0;
  CROWD.serial = 0;
  CROWD.cam = null;
  CROWD.active = [];
  CROWD.binGridDirty = true;
  CROWD.radius = 0;
  CROWD.spotWant = 0;
  CROWD.tick = 0;
  CROWD_U.uTime.value = 0;
  // W3.crowdLog: the counts, computed when read
  if (!Object.getOwnPropertyDescriptor(W3, 'crowdLog'))
    Object.defineProperty(W3, 'crowdLog', { get: () => (CROWD.ready ? crowdStats() : null), configurable: true });
  if (!isRome()) return;
  const net = crowdBuildNet(profiles);
  crowdMeshes(group);
  crowdCartMeshes(group); // handcarts and litters (crowd-carts.js)
  CROWD.group = group;
  CROWD.ready = true;
  // lanes and spots other builders queued before the crowd existed
  const Q = CROWD.queue;
  CROWD.queue = { lanes: [], spots: [], fns: Q.fns || [] };
  for (const a of Q.lanes) crowdAddLane(...a);
  for (const a of Q.spots) crowdAddSpot(...a);
  CROWD.net = net;
  CROWD.buildMs = Math.round(performance.now() - t0);
  W3.movers.push(crowdStep); // the first step lays the crowd out round the camera
}

/* ---------- figures ---------- */
const _cv = { x: 0, y: 0, z: 0 };
function crowdPos(w, T) {
  const t = Math.max(0, T - w.t0);
  _cv.x = w.x0 + w.vx * t;
  _cv.y = w.y0 + w.vy * t;
  _cv.z = w.z0 + w.vz * t;
  return _cv;
}
// write one figure's instance
function crowdPut(w) {
  const T = w.T,
    i = w.slot,
    A = T.A,
    p = A.aP0.array,
    v = A.aV.array,
    k = A.aW.array;
  p[i * 4] = w.x0;
  p[i * 4 + 1] = w.y0;
  p[i * 4 + 2] = w.z0;
  p[i * 4 + 3] = w.t0;
  v[i * 4] = w.vx;
  v[i * 4 + 1] = w.vy;
  v[i * 4 + 2] = w.vz;
  v[i * 4 + 3] = w.yaw0;
  k[i * 4] = w.ph0;
  k[i * 4 + 1] = w.cpsS;
  k[i * 4 + 2] = w.yaw;
  k[i * 4 + 3] = w.scale;
  if (i < T.lo) T.lo = i;
  if (i > T.hi) T.hi = i;
}
function crowdPutColours(w) {
  const T = w.T,
    i = w.slot,
    A = T.A;
  A.aC1.array.set(w.c1, i * 3);
  A.aC2.array.set(w.c2, i * 3);
  A.aSk.array.set(w.sk, i * 4);
  w.colDirty = true;
}
// a new straight piece of path: from where the figure is now to (x, y, z) at its speed, or standing for `pause` s
function crowdGo(w, x, y, z, pause, cpsSign) {
  const T = CROWD.T,
    c = crowdPos(w, T),
    x0 = c.x,
    y0 = c.y,
    z0 = c.z,
    ph = w.ph0 + T * Math.abs(w.cpsS) * 6.2831853;
  w.x0 = x0;
  w.y0 = y0;
  w.z0 = z0;
  w.t0 = T;
  let cps;
  if (pause) {
    w.vx = w.vy = w.vz = 0;
    w.tEnd = T + pause;
    cps = 0;
  } else {
    const dx = x - x0,
      dy = y - y0,
      dz = z - z0,
      d = Math.hypot(dx, dz),
      onTreads = w.mode === 'lane' && w.L && w.L.st && w.L.st[w.k],
      stair = (w.L && w.L.type === 'stair') || onTreads, // on stairs: slower, shorter steps
      // on the treads of a hill stair everyone climbs at one pace, so nobody walks through the one ahead
      spd = onTreads ? (w.auto ? 0.72 : 0.78) : stair ? w.spd * 0.7 : w.spd,
      dur = d / spd;
    w.vx = dur > 1e-4 ? dx / dur : 0;
    w.vy = dur > 1e-4 ? dy / dur : 0;
    w.vz = dur > 1e-4 ? dz / dur : 0;
    w.tEnd = T + dur;
    if (d > 0.05) {
      let yaw = Math.atan2(dx, dz);
      // the last heading, brought within half a turn of the new one so the figure turns the short way
      const yNow = w.yaw;
      while (yaw - yNow > Math.PI) yaw -= 2 * Math.PI;
      while (yaw - yNow < -Math.PI) yaw += 2 * Math.PI;
      w.yaw0 = yNow;
      w.yaw = yaw;
    } else w.yaw0 = w.yaw;
    cps = spd / (stair ? w.stride * 0.8 : w.stride);
  }
  if (pause) w.yaw0 = w.yaw;
  w.cpsS = cps * (cpsSign || 1);
  w.ph0 = ph - T * cps * 6.2831853;
  crowdPut(w);
}
// keep headings small (they only ever grow by the short way round)
const crowdWrapYaw = w => {
  if (Math.abs(w.yaw) > 50) {
    const k = Math.round(w.yaw / (2 * Math.PI)) * 2 * Math.PI;
    w.yaw -= k;
    w.yaw0 -= k;
  }
};
const crowdH = w => hash2(w.id * 7919 + (w.n = (w.n || 0) + 1) * 31, w.ser * 13 + 7);

/* where across its lane a figure walks (metres to the lane's left), from a die h: most keep to their right, so that
   people going up and down a stair or a pavement pass each other instead of through each other */
const crowdKeepRight = (h, L, dir) => -dir * (h * 1.3 - 0.3) * L.w;
// the next piece of path, at the end of the last one
function crowdNext(w) {
  const T = CROWD.T;
  crowdWrapYaw(w);
  if (w.mode === 'stand') {
    w.tEnd = T + 1e9;
    return true;
  }
  const L = w.L;
  if (w.mode === 'link') {
    // across to the other lane's end: walk on along it
    w.mode = 'lane';
    w.dir = w.end ? -1 : 1;
    w.k = w.end ? L.n - 1 : 0;
  }
  const last = w.dir > 0 ? L.n - 1 : 0;
  if (w.mode === 'pause') {
    w.mode = 'lane';
    w.resume = true;
  } else if (w.k !== last) {
    // now and then a short stop
    const seg = Math.abs(L.cum[w.k + w.dir] - L.cum[w.k]),
      h = crowdH(w);
    if (h < seg / (w.auto ? 260 : 110)) {
      w.mode = 'pause';
      crowdGo(w, 0, 0, 0, 1.5 + 5 * crowdH(w));
      return true;
    }
  }
  if (w.k === last) {
    const e = w.dir > 0 ? 1 : 0;
    if (L.sink[e]) return false; // in at the door
    // a handcart or litter keeps to the lanes it may take (no stairs, its own quarters)
    const links = w.ok ? L.links[e].filter(l => w.ok(l.lane)) : L.links[e];
    // weighted by how busy each lane should be; turning back has a small weight (all of it at a dead end)
    let tot = 0;
    const wt = l => {
      const b = l.lane.bins[l.end ? l.lane.bins.length - 1 : 0];
      return (l.lane.pick || 1) * (0.3 + (w.auto ? b.ta : b.tp) / Math.max(1, b.len));
    };
    for (const l of links) tot += wt(l);
    const back = links.length ? 0.04 * tot : 1;
    let r = crowdH(w) * (tot + back);
    let pick = null;
    for (const l of links) {
      r -= wt(l);
      if (r < 0) {
        pick = l;
        break;
      }
    }
    if (!pick) {
      w.dir = -w.dir;
    } else {
      w.L = pick.lane;
      w.end = pick.end;
      w.mode = 'link';
      // a new distance from the kerb on the other side
      w.lat = crowdKeepRight(crowdH(w), pick.lane, pick.end ? -1 : 1) * (w.latK == null ? 1 : w.latK);
      const kk = pick.end ? pick.lane.n - 1 : 0,
        X = pick.lane.xyz,
        N = pick.lane.nrm;
      w.bin = pick.lane.bins[pick.lane.binOf[kk]];
      crowdGo(
        w,
        X[kk * 3] + N[kk * 2] * w.lat,
        X[kk * 3 + 1],
        X[kk * 3 + 2] + N[kk * 2 + 1] * w.lat,
        0,
        w.resume ? -1 : 1
      );
      w.resume = false;
      return true;
    }
  }
  const k = w.k + w.dir,
    X = L.xyz,
    N = L.nrm;
  w.k = k;
  w.bin = L.bins[L.binOf[Math.min(k, k - w.dir)]] || L.bins[0];
  crowdGo(w, X[k * 3] + N[k * 2] * w.lat, X[k * 3 + 1], X[k * 3 + 2] + N[k * 2 + 1] * w.lat, 0, w.resume ? -1 : 1);
  w.resume = false;
  return true;
}

/* spawn a figure in bin b (automaton or not), at s metres along its lane (or a spot's place) */
function crowdSpawn(b, auto, s, spot, si, dirForce, force) {
  const ser = ++CROWD.serial,
    L = b ? b.lane : null,
    zt = b ? b.shade : spot.shade,
    h = k => hash2(ser * 92821 + k * 1013, (b ? b.id : 77777) * 31 + k),
    dir = dirForce || (h(1) < 0.5 ? 1 : -1);
  let type,
    c1,
    c2,
    sk = [0, 0, 0, h(9)];
  const pick = (arr, k) => crowdLin(arr[Math.min(arr.length - 1, (h(k) * arr.length) | 0)]);
  if (auto) {
    const rich = automatonMaterial(zt) === 'autoPol',
      carry = h(3) < (zt === ZT.WORKS || zt === ZT.MARKET ? 0.38 : rich ? 0.08 : 0.18) && !spot;
    type = (rich ? 'autoPol' : 'autoWorn') + (carry ? 'C' : '');
    c1 = [1, 1, 1];
    const cc = pick(CROWD_PAL.crate, 4);
    c2 = [cc.r, cc.g, cc.b];
  } else {
    type = crowdDress(zt, h(3), h(2));
    const P = CROWD_PAL,
      rich = zt === ZT.TOWERS || zt === ZT.PLAZA || zt === ZT.SKY;
    let a, bb;
    if (type === 'tunicM') [a, bb] = [pick(P.earth, 4), pick(P.belt, 5)];
    else if (type === 'togaM') [a, bb] = [pick(P.toga, 4), pick(P.togaSash, 5)];
    else if (type.startsWith('stola')) [a, bb] = [pick(rich ? P.stolaRich : P.stola, 4), pick(P.palla, 5)];
    else [a, bb] = [pick(P.coat, 4), pick(P.trousers, 5)];
    c1 = [a.r, a.g, a.b];
    c2 = [bb.r, bb.g, bb.b];
    const s0 = pick(P.skin, 6);
    sk = [s0.r, s0.g, s0.b, h(9)];
  }
  // a handcart or a litter (crowd-carts.js): its own body, colours and gait
  if (force) [type, c1, c2, sk] = [force.type, force.c1 || c1, force.c2 || c2, force.sk || sk];
  const T = CROWD.typeOf[type];
  if (!T || T.n >= T.cap) return null;
  const man = !auto && (type.endsWith('M') || (type === 'coatH' && h(2) < 0.5));
  const w = {
    id: CROWD.free.length ? CROWD.free.pop() : CROWD.walkers.length,
    ser,
    auto,
    T,
    slot: T.n,
    L,
    bin: b,
    spot: spot || null,
    dir,
    k: 0,
    lat: L ? crowdKeepRight(h(7), L, dir) : 0,
    spd: auto ? 1.0 + 0.3 * h(8) : 0.95 + 0.6 * h(8) * (h(10) < 0.15 ? 0.4 : 1),
    scale: auto ? 0.52 * (0.97 + 0.06 * h(11)) : (man ? 1.68 + 0.22 * h(11) : 1.57 + 0.19 * h(11)) / 1.75,
    c1,
    c2,
    sk,
    yaw: 0,
    yaw0: 0,
    ph0: h(12) * 6.28,
    cpsS: 0,
    mode: 'lane',
    n: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    t0: CROWD.T,
    vx: 0,
    vy: 0,
    vz: 0,
    tEnd: 0
  };
  if (force && force.w) {
    Object.assign(w, force.w);
    if (w.latK != null) w.lat *= w.latK;
  }
  // a full walk cycle (two steps) is about 0.8 of the figure's height
  w.stride = (auto ? 1.95 : 1.75 * w.scale) * 0.8;
  T.slots[w.slot] = w;
  T.n++;
  CROWD.walkers[w.id] = w;
  crowdPutColours(w);
  if (spot) {
    // standing at a spot, facing it
    const a = spot.a0 + (spot.arc * (si + 0.5)) / spot.n + (h(13) - 0.5) * 0.3,
      r = spot.r * (0.85 + 0.3 * h(14)),
      x = spot.x + Math.cos(a) * r,
      z = spot.z + Math.sin(a) * r;
    w.x0 = x;
    w.y0 = spot.y;
    w.z0 = z;
    w.yaw = w.yaw0 = Math.atan2(spot.fx - x, spot.fz - z);
    w.mode = 'stand';
    w.tEnd = CROWD.T + 1e9;
    w.si = si;
    crowdPut(w);
    spot.have++;
    return w;
  }
  // on its lane: between two points, heading to the one in its direction
  let k = 0;
  while (k < L.n - 2 && L.cum[k + 1] < s) k++;
  const q = crowdLanePoint(L, s, w.lat);
  w.x0 = q[0];
  w.y0 = q[1];
  w.z0 = q[2];
  // the point it heads for, and the one behind it (crowdNext steps on from there)
  const X = L.xyz,
    kk = dir > 0 ? k + 1 : k;
  w.k = kk - dir;
  w.yaw = w.yaw0 = Math.atan2(X[kk * 3] - q[0], X[kk * 3 + 2] - q[2]);
  if (h(15) < 0.08) {
    // standing for a moment first, now and then
    w.mode = 'pause';
    crowdGo(w, 0, 0, 0, 1 + 4 * h(16));
  } else crowdNext(w);
  return w;
}
function crowdDespawn(w) {
  const T = w.T,
    i = w.slot,
    j = T.n - 1;
  if (i !== j) {
    // the last figure of this body takes the freed slot
    const o = T.slots[j];
    for (const k in T.A) {
      const A = T.A[k],
        s = A.itemSize;
      A.array.copyWithin(i * s, j * s, j * s + s);
    }
    o.slot = i;
    T.slots[i] = o;
    o.colDirty = true;
    if (i < T.lo) T.lo = i;
    if (i > T.hi) T.hi = i;
  }
  T.slots[j] = null;
  T.n--;
  if (w.spot) w.spot.have--;
  CROWD.walkers[w.id] = null;
  CROWD.free.push(w.id);
}

/* ---------- each frame ---------- */
function crowdBinGrid() {
  const g = new Map();
  CROWD.bins = CROWD.bins.filter(b => !b.dead && !b.lane.dead);
  for (const b of CROWD.bins) {
    const k = ((b.x / 50) | 0) * 4096 + ((b.z / 50) | 0);
    let l = g.get(k);
    if (!l) g.set(k, (l = []));
    l.push(b);
  }
  CROWD.binGrid = g;
  CROWD.binGridDirty = false;
}
// the bins nearest the camera that hold the budget; returns the radius
function crowdActive(cx, cy, cz) {
  if (CROWD.binGridDirty) crowdBinGrid();
  const R = CROWD.rMax,
    c0 = ((cx - R) / 50) | 0,
    c1 = ((cx + R) / 50) | 0,
    r0 = ((cz - R) / 50) | 0,
    r1 = ((cz + R) / 50) | 0,
    near = [];
  for (let a = c0; a <= c1; a++)
    for (let b = r0; b <= r1; b++) {
      const l = CROWD.binGrid.get(a * 4096 + b);
      if (!l) continue;
      for (const B of l) {
        const d = Math.hypot(B.x - cx, B.y - cy, B.z - cz);
        if (d < R) {
          B.d = d;
          near.push(B);
        }
      }
    }
  near.sort((p, q) => p.d - q.d);
  let sum = 0,
    rad = 0;
  const act = [];
  // the figures standing at spots near the camera come out of the same budget (at most a third of it), and so do the
  // handcarts and litters wanted near (CROWD.reserve, crowd-carts.js)
  const bud = CROWD.budgetNow - Math.min(CROWD.spotWant || 0, CROWD.budgetNow / 3) - (CROWD.reserve || 0);
  for (const B of near) {
    if (sum >= bud && B.d > CROWD.rMin) break;
    sum += B.tp + B.ta;
    rad = B.d;
    act.push(B);
  }
  CROWD.active = act;
  for (const B of CROWD.bins) B.on = false;
  for (const B of act) B.on = true;
  return near.length && sum < bud ? CROWD.rMax : rad;
}
// is a point out of the camera's sight (behind it, or far)?
function crowdHidden(x, y, z, cam) {
  const dx = x - cam.x,
    dy = y - cam.y,
    dz = z - cam.z,
    d = Math.hypot(dx, dy, dz);
  if (d > Math.max(140, CROWD.radius * 0.85)) return true;
  if (d < 12) return false;
  return (dx * cam.fx + dy * cam.fy + dz * cam.fz) / d < cam.cosV;
}
function crowdRebalance(full) {
  const cam = CROWD.cam,
    Rr = CROWD.radius,
    T = CROWD.T;
  for (const B of CROWD.active) B.np = B.na = 0;
  let spotWant = 0;
  for (const S2 of CROWD.spots) {
    S2.on = !S2.dead && Math.hypot(S2.x - cam.x, S2.y - cam.y, S2.z - cam.z) < Math.min(Rr, S2.rOn || 160);
    if (S2.on) spotWant += S2.n;
  }
  CROWD.spotWant = spotWant;
  // count, and remove those beyond the radius or on a dead lane
  for (const w of CROWD.walkers) {
    if (!w) continue;
    if (w.spot) {
      if (!w.spot.on || w.spot.dead) {
        const p = crowdPos(w, T);
        if (full || w.spot.dead || crowdHidden(p.x, p.y, p.z, cam)) crowdDespawn(w);
      }
      continue;
    }
    if (w.L.dead) {
      crowdDespawn(w);
      continue;
    }
    const b = w.bin;
    if (!b || !b.on) {
      const p = crowdPos(w, T);
      if (full || crowdHidden(p.x, p.y, p.z, cam)) crowdDespawn(w);
      continue;
    }
    if (w.extra) continue; // handcarts and litters are kept by crowdCartsBalance
    if (w.auto) b.na++;
    else b.np++;
  }
  // too many in a bin: take away some that are out of sight
  for (const w of CROWD.walkers) {
    if (!w || w.spot || w.extra) continue;
    const b = w.bin,
      over = w.auto ? b.na - Math.ceil(b.ta * 1.4 + 1) : b.np - Math.ceil(b.tp * 1.4 + 1);
    if (over > 0) {
      const p = crowdPos(w, T);
      if (crowdHidden(p.x, p.y, p.z, cam)) {
        crowdDespawn(w);
        if (w.auto) b.na--;
        else b.np--;
      }
    }
  }
  // too few: new ones out of sight (anywhere when the whole crowd is laid out again)
  let budget = full ? 1e9 : 90,
    total = 0;
  const budgetNow = CROWD.budgetNow;
  for (const w of CROWD.walkers) if (w) total += w.cost || 1; // a litter counts its four bearers
  for (const B of CROWD.active) {
    if (budget <= 0 || total >= budgetNow) break;
    for (const auto of [false, true]) {
      const want = auto ? B.ta : B.tp;
      let have = auto ? B.na : B.np;
      // a fractional number: the bin's own die decides whether the last one is there
      const n = Math.floor(want) + (hash2(B.id * 3 + (auto ? 1 : 0), 917) < want - Math.floor(want) ? 1 : 0);
      let tries = 0;
      while (have < n && budget > 0 && total < budgetNow && tries < n + 3) {
        tries++;
        const s0 = B.lane.cum[B.k0],
          s = s0 + B.len * hash2(++CROWD.serial * 13 + B.id, 4049),
          q = crowdLanePoint(B.lane, s, 0);
        if (!full && !crowdHidden(q[0], q[1], q[2], cam)) continue;
        if (crowdSpawn(B, auto, s)) {
          have++;
          budget--;
          total++;
        }
      }
      if (auto) B.na = have;
      else B.np = have;
    }
  }
  // doorways: now and then someone steps out, in view or not
  for (const B of CROWD.active) {
    const L = B.lane;
    // (a little over the budget: the bins fill it, and doorways would otherwise never open)
    if (!(L.sink[0] || L.sink[1]) || total >= budgetNow + 40) continue;
    if (B.np >= Math.max(1, Math.ceil(B.tp)) || hash2(++CROWD.serial, B.id * 7 + 3) > (L.rate != null ? L.rate : 0.35))
      continue;
    const e = L.sink[0] ? 0 : 1;
    if (crowdSpawn(B, false, e ? L.len - 0.2 : 0.2, null, 0, e ? -1 : 1)) total++;
  }
  // spots: fill those near
  for (const S2 of CROWD.spots) {
    if (!S2.on || S2.have >= S2.n || total >= budgetNow + 40) continue; // (spots too keep to the budget)
    if (!full && crowdHidden(S2.x, S2.y, S2.z, cam)) {
      const taken = new Set();
      for (const w of CROWD.walkers) if (w && w.spot === S2) taken.add(w.si);
      for (let i = 0; i < S2.n && S2.have < S2.n; i++) if (!taken.has(i) && crowdSpawn(null, false, 0, S2, i)) total++;
    } else if (full) for (let i = 0; i < S2.n; i++) if (crowdSpawn(null, false, 0, S2, i)) total++;
  }
}
function crowdUpload() {
  for (const T of CROWD.types) {
    for (const m of T.meshes) {
      m.geometry.instanceCount = T.n;
      m.visible = T.n > 0; // no empty draw calls
    }
    let col = false;
    for (let i = 0; i < T.n; i++)
      if (T.slots[i].colDirty) {
        T.slots[i].colDirty = false;
        col = true;
        if (i < T.lo) T.lo = i;
        if (i > T.hi) T.hi = i;
      }
    if (T.hi < T.lo) continue;
    for (const k in T.A) {
      if (!col && (k === 'aC1' || k === 'aC2' || k === 'aSk')) continue;
      const A = T.A[k];
      A.updateRange.offset = T.lo * A.itemSize;
      A.updateRange.count = (T.hi - T.lo + 1) * A.itemSize;
      A.needsUpdate = true;
    }
    T.lo = Infinity;
    T.hi = -1;
  }
}
/* Giving way (18 Dec 2026): figures walked through the player and through each other, worst on the hill stairs.
   Ten times a second, each walking figure near the camera looks 1.8 m ahead along its path; if the player or another
   figure stands there it steps aside across its lane (to its right of the one in the way, 0.8 m, as far as the lane
   allows), or, on a lane too narrow for that, waits a moment. It then walks on to the point it was heading for. Only
   figures within 30 m of the camera do this; further off nobody can see them meet. Deterministic: no dice. */
function crowdGiveWay(T) {
  const P = W3.player,
    c = CROWD.cam,
    R2 = 30 * 30,
    near = [];
  for (const w of CROWD.walkers) {
    if (!w || w.extra) continue;
    const p = crowdPos(w, T);
    if ((p.x - c.x) ** 2 + (p.z - c.z) ** 2 < R2) near.push([w, p.x, p.y, p.z]);
  }
  const obs = near.map(q => [q[1], q[2], q[3], 0.45, q[0]]);
  if (P && !(P.flying && P.y - surfaceAt(P.x, P.z, P.y) > 2.5)) obs.push([P.x, P.y - 1.6, P.z, 0.55, null]);
  /* tram cars near the camera: figures on the street step out of their way, and one a car has reached is pushed
     aside at once (cars are 2 x TRAM_DIMS.L long, their group sits at the car's middle) */
  const cars = [];
  for (const t of W3.trams || [])
    for (const g of t.cars) {
      const q = g.position;
      if ((q.x - c.x) ** 2 + (q.z - c.z) ** 2 > (30 + 8) ** 2) continue;
      cars.push([q.x, q.y, q.z, Math.cos(g.rotation.y), -Math.sin(g.rotation.y)]);
      for (let u = -4.5; u <= 4.5; u += 1.5)
        obs.push([q.x + Math.cos(g.rotation.y) * u, q.y, q.z - Math.sin(g.rotation.y) * u, TRAM_DIMS.OW, 'tram']);
    }
  for (const [w, x, y, z] of near) {
    if (w.spot || w.mode !== 'lane' || T >= w.tEnd || (w.avoidT && T - w.avoidT < 0.6)) continue;
    const sp = Math.hypot(w.vx, w.vz);
    if (sp < 0.1) continue;
    const fx = w.vx / sp,
      fz = w.vz / sp;
    let hit = null,
      best = 1.8;
    for (const o of obs) {
      if (o[4] === w || Math.abs(o[1] - y) > 1.2) continue;
      const dx = o[0] - x,
        dz = o[2] - z,
        a = dx * fx + dz * fz, // ahead
        b = dz * fx - dx * fz; // to the right (positive) of the heading
      if (a > 0.05 && a < best && Math.abs(b) < 0.35 + o[3]) {
        // another figure that walks the same way at least as fast is not in the way
        const v = o[4];
        if (v && v.mode === 'lane' && T < v.tEnd && v.vx * fx + v.vz * fz >= sp * 0.9) continue;
        best = a;
        hit = b;
      }
    }
    // inside a car's footprint: out of its way now, whichever way the figure faces
    for (const [qx, qy, qz, ux, uz] of cars) {
      const dx = x - qx,
        dz = z - qz;
      if (
        Math.abs(qy - y) < 1.5 &&
        Math.abs(dx * ux + dz * uz) < TRAM_DIMS.L + 0.4 &&
        Math.abs(dz * ux - dx * uz) < TRAM_DIMS.OW + 0.3
      )
        hit = dz * fx - dx * fz > 0 ? -0.01 : 0.01;
    }
    if (hit === null) {
      if (w.waits && T - w.avoidT > 3) w.waits = 0;
      continue;
    }
    w.avoidT = T;
    const L = w.L,
      k = w.k,
      side = hit > 0 ? -1 : 1, // away from the one in the way, to the right when it is dead ahead
      // lat is to the lane's left; the figure's right is the lane's right when it walks with the lane (dir > 0)
      lat = clamp(w.lat - side * w.dir * 0.8, -L.w, L.w);
    if (Math.abs(lat - w.lat) > 0.3) {
      w.lat = lat;
      const X = L.xyz,
        N = L.nrm;
      crowdGo(w, X[k * 3] + N[k * 2] * lat, X[k * 3 + 1], X[k * 3 + 2] + N[k * 2 + 1] * lat, 0);
    } else if ((w.waits = (w.waits || 0) + 1) > 4) {
      // kept waiting (the player stands in a narrow alley): turn back
      w.waits = 0;
      w.dir = -w.dir;
      w.mode = 'pause';
      crowdGo(w, 0, 0, 0, 0.3);
    } else {
      // no room to step aside: wait, then walk on to the same point
      w.k = k - w.dir;
      w.mode = 'pause';
      crowdGo(w, 0, 0, 0, 0.7);
    }
  }
}
// the ground under the camera: the terrain, or the floor of the megastructure's level it is on (61-megastructure.js)
function crowdGround(x, y, z) {
  let g = Math.max(hAt(clamp(x, 0, WORLD), clamp(z, 0, WORLD)), SHORE);
  for (const f of W3.megaFloors || [])
    for (const [ri, fy] of f.lv) if (fy > g && fy <= y && Math.hypot(x - f.x, z - f.z) < ri) g = fy;
  return g;
}
function crowdStep(dt) {
  if (!CROWD.ready) return;
  const off = W3.crowdOff || (W3.moving && !W3.moving.visible);
  for (const m of CROWD.mats || []) m.visible = !off;
  if (off) return;
  CROWD.T += dt;
  CROWD_U.uTime.value = CROWD.T;
  const T = CROWD.T;
  // the camera: where it is and where it looks
  const c = W3.camera,
    d = c.getWorldDirection(_crowdDir),
    hf = Math.atan(Math.tan(((c.fov || 68) * Math.PI) / 360) * Math.max(1, c.aspect || 1)) + 0.25,
    prev = CROWD.cam;
  const cam = (CROWD.cam = {
    x: c.position.x,
    y: c.position.y,
    z: c.position.z,
    fx: d.x,
    fy: d.y,
    fz: d.z,
    cosV: Math.cos(hf)
  });
  // walk on
  for (let i = 0; i < CROWD.walkers.length; i++) {
    const w = CROWD.walkers[i];
    if (!w || T < w.tEnd) continue;
    let guard = 0;
    while (w && T >= w.tEnd && guard++ < 4)
      if (!crowdNext(w)) {
        crowdDespawn(w);
        break;
      }
  }
  if (T - (CROWD.lastWay || -9) >= 0.1) {
    CROWD.lastWay = T;
    crowdGiveWay(T);
  }
  // twice a second (and at once when the camera jumps): which bins are near, then fill and thin them
  const jump = !prev || Math.hypot(cam.x - prev.x, cam.y - prev.y, cam.z - prev.z) > 60;
  if (jump || T - (CROWD.lastBal || -9) >= 0.5) {
    // high above the ground the figures are a few pixels tall: fewer of them, none above 250 m
    const above = cam.y - crowdGround(cam.x, cam.y, cam.z),
      bud = Math.round(CROWD.budget * clamp((250 - above) / 190, 0, 1)),
      la = CROWD.lastAct;
    if (
      jump ||
      !la ||
      CROWD.binGridDirty ||
      bud !== CROWD.budgetNow ||
      CROWD.spotWant !== CROWD.spotWantAct ||
      Math.hypot(cam.x - la[0], cam.y - la[1], cam.z - la[2]) > 8
    ) {
      CROWD.budgetNow = bud;
      CROWD.radius = crowdActive(cam.x, cam.y, cam.z);
      CROWD.spotWantAct = CROWD.spotWant;
      CROWD.lastAct = [cam.x, cam.y, cam.z];
    }
    crowdRebalance(jump);
    crowdCartsBalance(jump); // handcarts and litters (crowd-carts.js)
    CROWD.lastBal = T;
  }
  crowdUpload();
}
const _crowdDir = window.THREE ? new THREE.Vector3() : null;

/* ---------- counts, for tests ---------- */
function crowdStats() {
  const per = {},
    types = {};
  let people = 0,
    automata = 0,
    spot = 0,
    tri = 0;
  for (const w of CROWD.walkers) {
    if (!w) continue;
    if (w.spot) spot++;
    if (w.auto) automata++;
    else people++;
    const zt = w.bin ? w.bin.shade : w.spot.shade,
      nm = (ZONES_R[zt] && ZONES_R[zt].label) || String(zt);
    const e = (per[nm] = per[nm] || [0, 0]);
    e[w.auto ? 1 : 0]++;
  }
  let draws = 0;
  for (const T of CROWD.types) {
    types[T.name] = T.n;
    tri += T.tri * T.n;
    draws += T.n ? T.meshes.length : 0;
  }
  const act = CROWD.active || [];
  let len = 0,
    tp = 0,
    ta = 0;
  for (const B of act) {
    len += B.len;
    tp += B.tp;
    ta += B.ta;
  }
  return {
    figures: people + automata,
    people,
    automata,
    atSpots: spot,
    perShade: per,
    perBody: types,
    radius: Math.round(CROWD.radius),
    activeBins: act.length,
    activePavementM: Math.round(len),
    target: [Math.round(tp), Math.round(ta)],
    lanes: CROWD.lanes.filter(l => !l.dead).length,
    lanesByType: CROWD_LANE_TYPES.reduce(
      (o, t) => ((o[t] = CROWD.lanes.filter(l => !l.dead && l.type === t).length), o),
      {}
    ),
    bins: CROWD.bins.length,
    spots: CROWD.spots.filter(s => !s.dead).length,
    links: CROWD.lanes.reduce((s, l) => s + (l.dead ? 0 : l.links[0].length + l.links[1].length), 0) / 2,
    deadEnds: CROWD.lanes.reduce(
      (s, l) => s + (l.dead ? 0 : (l.links[0].length ? 0 : 1) + (l.links[1].length ? 0 : 1)),
      0
    ),
    triangles: Math.round(tri),
    drawCalls: draws,
    trianglesPerBody: CROWD.types.reduce((o, T) => ((o[T.name] = T.tri), o), {}),
    buildMs: CROWD.buildMs,
    net: CROWD.net
  };
}
// time n steps of 1/60 s (the camera where it is), ms per step
function crowdBench(n) {
  n = n || 100;
  const t0 = performance.now();
  for (let i = 0; i < n; i++) crowdStep(1 / 60);
  return (performance.now() - t0) / n;
}

/* ---------- the API (see the top of this file) ---------- */
function crowdAddLane(type, pts, opts) {
  opts = crowdTileTag(opts);
  if (!CROWD.ready) {
    CROWD.queue.lanes.push([type, pts, opts]);
    return null;
  }
  opts = opts || {};
  const L = crowdLane(CROWD_LANE_TYPES.includes(type) ? type : 'walk', pts, opts);
  if (!L) return null;
  if (opts.connect !== false) {
    const reach = opts.reach || 6;
    for (const e of [0, 1]) {
      if (L.sink[e]) continue; // a doorway leads nowhere else
      const p = crowdEndPt(L, e);
      // lane ends near this end
      let best = null,
        bd = reach;
      for (const M of CROWD.lanes) {
        if (M === L || M.dead) continue;
        for (const f of [0, 1]) {
          const q = crowdEndPt(M, f),
            d = Math.hypot(q[0] - p[0], q[2] - p[2]);
          if (d < reach && !M.sink[f] && Math.abs(q[1] - p[1]) < 1.6) crowdLink(L, e, M, f, false);
          if (d < bd) bd = d;
        }
      }
      if (L.links[e].length) continue;
      // else the nearest point of a lane, split there
      for (const M of CROWD.lanes) {
        if (M === L || M.dead) continue;
        for (let k = 0; k < M.n - 1; k++) {
          const ax = M.xyz[k * 3],
            az = M.xyz[k * 3 + 2],
            bx = M.xyz[k * 3 + 3],
            bz = M.xyz[k * 3 + 5],
            dx = bx - ax,
            dz = bz - az,
            l2 = dx * dx + dz * dz || 1,
            t = clamp(((p[0] - ax) * dx + (p[2] - az) * dz) / l2, 0, 1),
            d = Math.hypot(ax + dx * t - p[0], az + dz * t - p[2]),
            y = lerp(M.xyz[k * 3 + 1], M.xyz[k * 3 + 4], t);
          if (d < bd && Math.abs(y - p[1]) < 1.6) {
            bd = d;
            best = [M, k, t];
          }
        }
      }
      if (best) {
        const [M, k, t] = best,
          s = M.cum[k] + (M.cum[k + 1] - M.cum[k]) * t,
          node = crowdSplit(M, s);
        if (node) for (const [N, f] of node) crowdLink(L, e, N, f, false);
      }
    }
  }
  return L;
}
/* split lane M at s metres: two lanes meeting at that point; returns their ends there [[A, 1], [B, 0]] */
function crowdSplit(M, s) {
  if (s < 0.5) return [[M, 0]];
  if (s > M.len - 0.5) return [[M, 1]];
  let m = 0;
  while (m < M.n - 1 && M.cum[m] <= s) m++; // the first point past s
  const q = crowdLanePoint(M, s, 0),
    pts = [];
  for (let k = 0; k < M.n; k++) pts.push([M.xyz[k * 3], M.xyz[k * 3 + 1], M.xyz[k * 3 + 2]]);
  const o = { width: (M.w + 0.35) * 2, side: M.side, shade: M.shade, tag: M.tag, pick: M.pick, rate: M.rate };
  if (M.dens) [o.people, o.automata] = M.dens;
  const A = crowdLane(M.type, pts.slice(0, m).concat([q]), o),
    B = crowdLane(M.type, [q].concat(pts.slice(m)), o);
  if (!A || !B) {
    for (const X of [A, B]) if (X) X.dead = true;
    return null;
  }
  if (M.src) A.src = B.src = M.src; // where it comes from, for the tests (crowd-places.js)
  // the old lane's ends become theirs, in every link that named them
  A.links[0] = M.links[0];
  B.links[1] = M.links[1];
  A.sink[0] = M.sink[0];
  B.sink[1] = M.sink[1];
  // (links are both ways: only the lanes joined to M name it)
  for (const N of new Set(M.links[0].concat(M.links[1]).map(l => (l.lane === M ? null : l.lane))))
    if (N)
      for (const e of [0, 1])
        for (const l of N.links[e])
          if (l.lane === M) {
            l.lane = l.end ? B : A;
          }
  for (const X of [A, B])
    for (const e of [0, 1])
      for (const l of X.links[e])
        if (l.lane === M) {
          l.lane = l.end ? B : A;
        }
  crowdLink(A, 1, B, 0, false);
  // figures on the old lane carry on along the two halves (the piece of path they are on stays as it is)
  const kmA = A.n - 1; // A's points: old 0..m-1, then q
  for (const w of CROWD.walkers) {
    if (!w || w.L !== M) continue;
    if (w.mode === 'link') {
      w.L = w.end ? B : A;
      continue;
    }
    if (w.dir > 0) {
      if (w.k <= m - 1) w.L = A;
      else {
        w.L = B;
        w.k = w.k - m + 1;
      }
    } else if (w.k >= m) {
      w.L = B;
      w.k = w.k - m + 1;
    } else {
      w.L = A;
      w.k = Math.min(w.k, kmA);
    }
    w.bin = w.L.bins[w.L.binOf[clamp(w.k, 0, w.L.n - 1)]];
  }
  M.dead = true;
  for (const b of M.bins) b.dead = true;
  CROWD.binGridDirty = true;
  return [
    [A, 1],
    [B, 0]
  ];
}
function crowdAddSpot(kind, x, y, z, opts) {
  opts = crowdTileTag(opts);
  if (!CROWD.ready) {
    CROWD.queue.spots.push([kind, x, y, z, opts]);
    return null;
  }
  opts = opts || {};
  if (kind === 'door') {
    // a doorway: a short lane from the door to the nearest lane point within 15 m
    let best = null,
      bd = opts.reach || 15;
    for (const M of CROWD.lanes) {
      if (M.dead) continue;
      for (let k = 0; k < M.n; k++) {
        const d = Math.hypot(M.xyz[k * 3] - x, M.xyz[k * 3 + 2] - z);
        if (d < bd && Math.abs(M.xyz[k * 3 + 1] - y) < 2) {
          bd = d;
          best = [M.xyz[k * 3], M.xyz[k * 3 + 1], M.xyz[k * 3 + 2]];
        }
      }
    }
    if (!best) return null;
    return crowdAddLane('door', [[x, y, z], best], {
      width: 1.4,
      sink0: true,
      reach: 1.5,
      tag: opts.tag,
      shade: opts.shade
    });
  }
  const n = opts.n || (kind === 'stall' ? 4 : kind === 'stand' ? 2 : 6),
    face = opts.face || [x, z],
    stall = kind === 'stall',
    S2 = {
      kind,
      x,
      y,
      z,
      n,
      r: opts.r || (stall ? 1.6 : kind === 'stand' ? 1.2 : 3),
      fx: face[0],
      fz: face[1],
      // a ring all round, or an arc in front of a stall
      a0: stall ? (opts.dir || 0) - 0.9 : 0,
      arc: stall ? 1.8 : Math.PI * 2,
      shade: opts.shade != null ? opts.shade : zoneTypeAt(x, z),
      tag: opts.tag,
      rOn: opts.rOn, // filled within this distance of the camera (default 160 m, never beyond the crowd's radius)
      have: 0,
      dead: false
    };
  if (stall) {
    // the stall faces dir: its customers stand in front of it, facing back toward it
    const dx = Math.cos(opts.dir || 0),
      dz = Math.sin(opts.dir || 0);
    S2.x = x + dx * 1.2;
    S2.z = z + dz * 1.2;
    S2.a0 = (opts.dir || 0) - 0.9;
    S2.fx = x;
    S2.fz = z;
  }
  if (kind === 'stand') {
    S2.fx = x + 1;
    S2.fz = z;
  }
  CROWD.spots.push(S2);
  return S2;
}
// added while a tile builds: tagged with the tile ('tile:' + id), removed when it unloads (tiles.js)
function crowdTileTag(opts) {
  if (W3.tileId && (!opts || opts.tag == null)) return Object.assign({}, opts, { tag: 'tile:' + W3.tileId });
  return opts;
}
// a new build begins: lanes and spots from here on wait for the new crowd (none join the old one)
function crowdReset() {
  CROWD.ready = false;
  CROWD.queue = { lanes: [], spots: [], fns: [] }; // fns: crowdLater (crowd-interiors.js)
}
function crowdRemoveTag(tag) {
  CROWD.queue.lanes = CROWD.queue.lanes.filter(a => !a[2] || a[2].tag !== tag);
  CROWD.queue.spots = CROWD.queue.spots.filter(a => !a[4] || a[4].tag !== tag);
  CROWD.queue.fns = CROWD.queue.fns.filter(a => a[0] !== tag);
  for (const L of CROWD.lanes)
    if (L.tag === tag && !L.dead) {
      L.dead = true;
      for (const b of L.bins) b.dead = true;
    }
  for (const L of CROWD.lanes) if (!L.dead) for (const e of [0, 1]) L.links[e] = L.links[e].filter(l => !l.lane.dead);
  for (const S2 of CROWD.spots) if (S2.tag === tag) S2.dead = true;
  CROWD.spots = CROWD.spots.filter(s => !s.dead || s.have > 0);
  CROWD.binGridDirty = true;
}
