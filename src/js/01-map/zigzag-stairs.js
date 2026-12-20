/* ===== Zigzag stairs on the steepest streets (Nicolas, 19 Dec 2026) =====
   A street, alley or walkway on the ground that climbs more than 45 % over a stretch of two bays or more and at least
   8 m (the stretches that had lift towers from 16 to 19 Dec 2026) gets zigzag stairs over its whole width: flights
   1.5 m wide at a normal stair's pitch (at most 62 %, and never more than 27 degrees off the road's line), running from one wall to the other, with a landing at each wall.
   A 12 m street gets two zigzags side by side, mirrored, so that every other landing is one terrace across the middle.
   The wedges of slope between the legs are planted. Where no zigzag fits in the road (steeper than about 100 % in an
   alley, and every walkway, 3.6 m wide) the stretch keeps a tower with a footbridge, but the tower holds a stair
   instead of a lift (91-level-roads-processional.js).

   The road's own surface is sunk out of sight along a zigzag (buildPaths, roads.js, asks zigSink), and the zigzag
   draws the ground between its legs itself, so that the stairs can be cut into the slope on one side and stand over it
   on the other (a flat landing on a steep ramp has to be one or the other).

   zigPlan(): { for, by: Map(profile record -> [stretch]), grid } for this world's roads, made once per build.
     stretch: { o, kind: 'zig' | 'tower', sLo, sHi (the foot and the head, metres along the road), yLo, yHi (the road's
       height there), dir (+1 when the road climbs with its line), k0, k1 (its bays, for stairKinds) }; a zig also has
       n (legs), S[0..n] (where the landings lie along the road), wf (flight width), lanes [{ vc, flights, landings }],
       path ([x, y, z] up the first lane, for the crowd), and Y(k), the top of landing k.
     grid: 12 m cells -> the footprints of the treads and landings ({ q, top }), where walking.js leaves the road's
       ramp out (zigOver), and the strip each zigzag takes ({ q, strip: true }), where nothing else may stand (zigIn).
   zigAt(o, s): the zig stretch of road o ({ pr }: a road's profile is enough) that covers s, or null.
   zigSink(o, s): how far the road's surface, and the floor of its cut through the ground (levelRoad), is sunk at s (0
     outside a zig). */
const ZIG = { pitch: 0.62, minClimb: 8, sink: 3, rise: 0.17 };

/* True where the point q, or anything within r metres of it, lies in the strip of another road on the ground than
   `own`. Every road's bounding box is made once per world. */
function roadStripHit(q, r, own) {
  if (!W3._stripBoxes || W3._stripBoxes.for !== W3.profiles)
    W3._stripBoxes = {
      for: W3.profiles,
      l: W3.profiles.map(o2 => {
        const m = o2.pr.sm,
          K2 = KINDS[o2.p.kind],
          b = { o: o2, h: K2.road / 2 + (K2.walk || 0), x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
        for (let i = 0; i < m.n; i++) {
          b.x0 = Math.min(b.x0, m.x[i]);
          b.x1 = Math.max(b.x1, m.x[i]);
          b.z0 = Math.min(b.z0, m.y[i]);
          b.z1 = Math.max(b.z1, m.y[i]);
        }
        return b;
      })
    };
  for (const b of W3._stripBoxes.l) {
    const lim = b.h + r;
    if (b.o === own || q[0] < b.x0 - lim || q[0] > b.x1 + lim || q[1] < b.z0 - lim || q[1] > b.z1 + lim) continue;
    const m = b.o.pr.sm,
      e = b.o.pr.e;
    // a deck more than 3 m up (a viaduct, the railway) is not in the way
    for (let i = 0; i < m.n - 1; i++)
      if (e[i] < 3 && distSeg(q[0], q[1], m.x[i], m.y[i], m.x[i + 1], m.y[i + 1]) < lim) return true;
  }
  return false;
}

// a point s metres along road record o and v metres to its side (the frame 91-level-roads-processional.js uses)
function zigPt(o, s, v) {
  const sm = o.pr.sm;
  s = clamp(s, 0, sm.len);
  let lo = 0,
    hi = sm.n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (sm.s[m] <= s) lo = m;
    else hi = m;
  }
  const i = Math.abs(sm.s[lo] - s) <= Math.abs(sm.s[hi] - s) ? lo : hi,
    u = s - sm.s[i];
  return [sm.x[i] + sm.ny[i] * u + sm.nx[i] * v, sm.y[i] - sm.nx[i] * u + sm.ny[i] * v];
}

function zigPlan() {
  if (W3.zigPlan && W3.zigPlan.for === W3.profiles) return W3.zigPlan;
  const plan = (W3.zigPlan = { for: W3.profiles, by: new Map(), grid: new Map() });
  if (!isRome() || !W3.profiles) return plan;
  const BAY = HSTAIR.bay,
    STEEP = HSTAIR.max;
  for (const o of W3.profiles) {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm;
    if ((p.kind !== 'street' && p.kind !== 'alley' && p.kind !== 'foot') || p.level !== 'ground') continue;
    const NB = Math.floor(sm.len / BAY),
      Y = s => profileY(pr, s),
      gB = [],
      runs = [],
      list = [];
    for (let k = 0; k < NB; k++) gB.push((Y((k + 1) * BAY) - Y(k * BAY)) / BAY);
    /* every continuous stretch of bays steeper than 45 %; one bay alone is too short, and a single bay in the 25 to
       45 % range between two too steep ones does not end a stretch */
    for (let k = 0; k < NB;) {
      const sg = Math.sign(gB[k]);
      let e = k;
      while (e < NB && (gB[e] * sg > STEEP || (e > k && gB[e] * sg >= 0.25 && e + 1 < NB && gB[e + 1] * sg > STEEP)))
        e++;
      if (e - k >= 2) runs.push([k, e, sg]);
      k = Math.max(e, k + 1);
    }
    for (const [k0, k1, sg] of runs) {
      let sLo = (sg > 0 ? k0 : k1) * BAY,
        sHi = (sg > 0 ? k1 : k0) * BAY;
      /* Out of the roads this one meets. Its ramp often begins a metre inside the strip of the road it has just left,
         so the foot moves up the ramp until it is clear of that road (2.4 m of it: what a tower needs). The head may lie
         on the edge of the upper road; it moves down only from deep inside one. */
      const cross = (s, r) => roadStripHit(zigPt(o, s, 0), r, o);
      for (let i = 0; i < 12 && (cross(sLo, 0) || cross(sLo + sg * 2.4, 0)); i++) sLo += sg;
      for (let i = 0; i < 12 && cross(sHi, -3); i++) sHi -= sg;
      const yLo = Y(sLo),
        yHi = Y(sHi);
      if (
        (sHi - sLo) * sg < 6 ||
        yHi - yLo < ZIG.minClimb ||
        cross(sLo, 0) ||
        cross(sLo + sg * 2.4, 0) ||
        cross(sHi, -3)
      )
        continue;
      const st = { o, kind: 'tower', sLo, sHi, yLo, yHi, dir: sg, k0, k1 };
      zigFit(st);
      list.push(st);
    }
    if (list.length) {
      plan.by.set(o, list);
      pr.zig = list;
    }
  }
  return plan;
}

/* Can a zigzag take this stretch? The landings lie where the road reaches evenly spaced heights, every leg climbs
   the same, and no flight may be steeper than ZIG.pitch; the legs may not run into one another across the middle
   of the road. If it fits, lay it out (zigLayout). */
function zigFit(st) {
  const o = st.o,
    K = KINDS[o.p.kind],
    half = K.road / 2 + (K.walk || 0),
    two = half >= 5,
    Wl = two ? half : 2 * half,
    wf = Wl >= 5.5 ? 1.5 : 1.3,
    c = Wl - wf,
    dir = st.dir,
    pr = o.pr,
    R = s => profileY(pr, clamp(s, 0, pr.sm.len)),
    s0 = st.sLo + (dir * wf) / 2,
    sN = st.sHi - (dir * wf) / 2;
  if (c < 2.5 || (sN - s0) * dir < 2) return;
  const y0 = R(s0),
    yN = R(sN);
  let S = null,
    n = 1;
  for (; n <= 90; n++) {
    const T = [s0];
    let s = s0;
    for (let k = 1; k < n; k++) {
      const y = y0 + ((yN - y0) * k) / n;
      while ((sN - s) * dir > 0.05 && R(s) < y) s += 0.05 * dir;
      T.push(s);
    }
    T.push(sN);
    const dh = (st.yHi - st.yLo) / n;
    let ok = true;
    // and a zigzag, not a long flight along the road: every leg at least 27 degrees off the road's line
    for (let k = 0; k < n && ok; k++) {
      const du = Math.abs(T[k + 1] - T[k]);
      if (dh / (Math.hypot(du, c) - wf) > ZIG.pitch || du > 2 * c) ok = false;
    }
    if (ok) {
      S = T;
      break;
    }
  }
  if (!S) return;
  // across the middle of the road two legs that meet at a landing must lie a flight's width apart
  for (let k = 0; k + 1 < n; k++) {
    const du = (Math.abs(S[k + 1] - S[k]) + Math.abs(S[k + 2] - S[k + 1])) / 2;
    if (du < (wf * Math.hypot(du, c)) / c + 0.1) return;
  }
  Object.assign(st, { kind: 'zig', n, S, wf, Wl, two, half, Y: k => st.yLo + 0.2 + ((st.yHi - st.yLo) * k) / n });
  zigLayout(st);
}

// the convex hull of points [x, y]
function zigHull(pts) {
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    cr = (O, A, B) => (A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0]),
    lo = [],
    up = [];
  for (const q of P) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-9) lo.pop();
    lo.push(q);
  }
  for (let i = P.length - 1; i >= 0; i--) {
    const q = P[i];
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 1e-9) up.pop();
    up.push(q);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

/* The flights and landings of a zig, in (s, v) along the road and then on the map. A flight's steps are ZIG.rise
   high or less, the last one level with the landing it reaches. */
function zigLayout(st) {
  const o = st.o,
    { n, S, wf, Wl, two, half } = st,
    a = Wl / 2 - wf / 2,
    dh = (st.yHi - st.yLo) / n,
    ns = Math.max(2, Math.ceil(dh / ZIG.rise - 0.05)),
    foot = zigPt(o, st.sLo, 0),
    lanes = two
      ? [
          { vc: -half / 2, s0: 1 },
          { vc: half / 2, s0: -1 }
        ]
      : [{ vc: 0, s0: hash2(foot[0] * 3 + 5, foot[1] * 3 + 1) < 0.5 ? 1 : -1 }],
    M = q => zigPt(o, q[0], q[1]);
  st.ns = ns;
  for (const ln of lanes) {
    const sig = k => ln.s0 * (k % 2 ? -1 : 1),
      Lc = k => [S[k], ln.vc + sig(k) * a],
      ends = [];
    ln.flights = [];
    ln.landings = [];
    for (let k = 0; k <= n; k++) ends.push([]);
    for (let k = 0; k < n; k++) {
      const A = Lc(k),
        B = Lc(k + 1),
        D = Math.hypot(B[0] - A[0], B[1] - A[1]),
        d = [(B[0] - A[0]) / D, (B[1] - A[1]) / D],
        nr = [-d[1], d[0]],
        Sa = [A[0] + (d[0] * wf) / 2, A[1] + (d[1] * wf) / 2],
        Sb = [B[0] - (d[0] * wf) / 2, B[1] - (d[1] * wf) / 2],
        C = (t, sg) => [
          Sa[0] + (Sb[0] - Sa[0]) * t + (nr[0] * sg * wf) / 2,
          Sa[1] + (Sb[1] - Sa[1]) * t + (nr[1] * sg * wf) / 2
        ],
        steps = [];
      for (let i = 0; i < ns; i++) {
        const sv = [C(i / ns, -1), C((i + 1) / ns, -1), C((i + 1) / ns, 1), C(i / ns, 1)];
        steps.push({ sv, q: sv.map(M), top: st.Y(k) + (dh * (i + 1)) / ns });
      }
      ends[k].push(C(0, -1), C(0, 1));
      ends[k + 1].push(C(1, -1), C(1, 1));
      // the two long sides, from the foot of the flight to its head, on the map
      ln.flights.push({ k, steps, sides: [-1, 1].map(sg => [M(C(0, sg)), M(C(1, sg))]), y0: st.Y(k), y1: st.Y(k + 1) });
    }
    const vLo = ln.vc - Wl / 2,
      vHi = ln.vc + Wl / 2;
    for (let k = 0; k <= n; k++) {
      const c = Lc(k),
        wallV = ln.vc + (sig(k) * Wl) / 2,
        pts = ends[k].concat([
          [c[0] - wf / 2, c[1] - wf / 2],
          [c[0] + wf / 2, c[1] - wf / 2],
          [c[0] + wf / 2, c[1] + wf / 2],
          [c[0] - wf / 2, c[1] + wf / 2]
        ]),
        us = pts.map(q => q[0]),
        all = pts
          .concat([
            [Math.min(...us), wallV],
            [Math.max(...us), wallV]
          ])
          .map(q => [clamp(q[0], Math.min(st.sLo, st.sHi), Math.max(st.sLo, st.sHi)), clamp(q[1], vLo, vHi)]),
        sv = zigHull(all);
      ln.landings.push({ k, sv, q: sv.map(M), top: st.Y(k), side: sig(k), c: M(c) });
    }
  }
  st.lanes = lanes;
  // the crowd's way up the first lane: landing to landing, tread by tread
  const L0 = lanes[0],
    path = [];
  for (let k = 0; k <= n; k++) {
    const ld = L0.landings[k];
    path.push([ld.c[0], ld.top, ld.c[1]]);
    if (k < n)
      for (const t of L0.flights[k].steps) {
        const c = [0, 1, 2, 3].reduce((m, j) => [m[0] + t.q[j][0] / 4, m[1] + t.q[j][1] / 4], [0, 0]);
        path.push([c[0], t.top, c[1]]);
      }
  }
  st.path = path;
  // footprints, for walking.js
  const grid = W3.zigPlan.grid,
    add = zigFoot;
  for (const ln of lanes) {
    for (const f of ln.flights) for (const t of f.steps) add(t.q, t.top);
    for (const ld of ln.landings) add(ld.q, ld.top);
  }
  // the whole strip of road the zigzag takes, for zigIn, and 2.5 m beyond either end: the ways on to it stay clear
  const a0 = Math.max(0, Math.min(st.sLo, st.sHi) - 2.5),
    a1 = Math.min(o.pr.sm.len, Math.max(st.sLo, st.sHi) + 2.5),
    side = [];
  for (let s = a0; s < a1 + 0.5; s += 1) side.push(Math.min(s, a1));
  st.strip = side.map(s => zigPt(o, s, -half - 0.3)).concat(side.reverse().map(s => zigPt(o, s, half + 0.3)));
  const sb = { q: st.strip, top: null, strip: true, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const p of st.strip) {
    sb.x0 = Math.min(sb.x0, p[0]);
    sb.x1 = Math.max(sb.x1, p[0]);
    sb.z0 = Math.min(sb.z0, p[1]);
    sb.z1 = Math.max(sb.z1, p[1]);
  }
  for (let gx = (sb.x0 / 12) | 0; gx <= ((sb.x1 / 12) | 0); gx++)
    for (let gz = (sb.z0 / 12) | 0; gz <= ((sb.z1 / 12) | 0); gz++) {
      const k = gx * 1024 + gz;
      let l = grid.get(k);
      if (!l) grid.set(k, (l = []));
      l.push(sb);
    }
}

/* a footprint where walking.js leaves the road's ramp and the ground out: a tread or landing of a zigzag, or the inside
   of a stair tower (91-level-roads-processional.js), whose floors are all solids */
function zigFoot(q, top) {
  const grid = zigPlan().grid,
    r = { q, top, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const p of q) {
    r.x0 = Math.min(r.x0, p[0]);
    r.x1 = Math.max(r.x1, p[0]);
    r.z0 = Math.min(r.z0, p[1]);
    r.z1 = Math.max(r.z1, p[1]);
  }
  for (let gx = (r.x0 / 12) | 0; gx <= ((r.x1 / 12) | 0); gx++)
    for (let gz = (r.z0 / 12) | 0; gz <= ((r.z1 / 12) | 0); gz++) {
      const k = gx * 1024 + gz;
      let l = grid.get(k);
      if (!l) grid.set(k, (l = []));
      l.push(r);
    }
}
function zigAt(o, s) {
  zigPlan();
  const l = o.pr.zig;
  if (l)
    for (const st of l)
      if (st.kind === 'zig' && s >= Math.min(st.sLo, st.sHi) && s <= Math.max(st.sLo, st.sHi)) return st;
  return null;
}
// the road's surface goes under the zigzag, all but a sample's width at either end
function zigSink(o, s) {
  const st = zigAt(o, s);
  if (!st) return 0;
  const a = Math.min(st.sLo, st.sHi),
    b = Math.max(st.sLo, st.sHi);
  return s > a + 0.3 && s < b - 0.3 ? ZIG.sink : 0;
}
// is (x, z) on a tread or landing of a zig? (walking.js: the ramp under it is not walked on)
function zigOver(x, z) {
  const P = W3.zigPlan;
  if (!P || P.for !== W3.profiles) return false;
  const l = P.grid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
  if (l)
    for (const r of l)
      if (!r.strip && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && pointInPoly(x, z, r.q)) return true;
  return false;
}
// is (x, z) in the strip of road a zigzag takes (with its pavements, and 0.3 m more)? Nothing else stands there.
function zigIn(x, z) {
  const P = zigPlan(),
    l = P.grid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
  if (l)
    for (const r of l)
      if (r.strip && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && pointInPoly(x, z, r.q)) return true;
  return false;
}
