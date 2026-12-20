/* ---------- boats on the river (18 Dec 2026, Nicolas: "more transport options... boats"; sketches docs/transport/) ----------
   The river runs between two embankments (quay paths). The boats keep to the stretch of it that no low crossing closes
   (a road over the water whose deck is too low for a cabin): in the showcase city the whole river since 20 Dec 2026
   (Nicolas: "let the boat lines follow the entire river"; the stone bridge became a humpback and the footbridge got an
   arch), from the eastern edge down to just short of the railway viaduct at the mouth.
   boatPlan() works it out once per city version:
     quays: the two embankments, each { q (the path), sm (its samples), w (+1/-1: the side its water is on, found the way
       91-level-roads-processional.js finds it), s0, s1 (the open stretch, in metres along it) };
     stops: the water-bus stops, boatStops() below;
     loops: closed lanes on the water, { pts: [[x, y, z]...], cum, len, side: [a or b per point] }: 'bus' hugs the quays
       at BOAT.LANE (the boat lies alongside the pontoons), 'taxi' further out, 'mid' in the middle for the barges.
   boatStops(): [{ q, s0, s1, x, y, ang, w }]: a pontoon from s0 to s1 along quay q (metres), x, y its middle on the map,
   ang the quay's direction there, w its water side. Each one starts at one of the quay's stairs (every 140 m from 60 m;
   one stair in BOAT.EVERY), so people come down the stair onto the lower walk and step across onto the pontoon. The
   quay builder keeps [s0 - 10, s1 + 10] free of moored boats and cranes (agreed with the sea and river edge work).
   ferryPlan(): the harbour ferry to the megastructure's island, when the city has both: { A, B, pts, cum, len }. A and
   B are the berths, each { x, z, ang (the ferry's heading there), side (+1/-1: the jetty on the car's left/right),
   jetty: { x, y (the middle of its land end), ang (out to the water), len, hw (half width), yLand, yWater (its deck at
   either end), level (metres from the land end where it has come down to yWater) } }. A is a finger jetty off the
   harbour quay beside the moored ships, B a stone pier out from the island's shore towards the harbour. */
const BOAT = {
  LANE: 12.6, // the water bus's middle line, metres out from the wall line (the lower walk ends at 6)
  TAXI: 18.5, // the water taxis' lanes
  MID: 24, // the barges' lanes
  PONT0: 6.2, // the pontoon, metres out from the wall line
  PONT1: 11.0,
  STOP_LEN: 28,
  EVERY: 4, // a stop at one stair in four (560 m)
  CLEAR: 4.6, // a crossing lower than this over the water closes the river to the boats
  CROSS_GAP: 80, // no stop this close to a crossing (metres from the stop's middle to the crossing's)
  END_TURN: 90, // how far short of a crossing near the quays' ends the boats turn back
  Y: 0.3 // a boat's origin over the water: its cabin floor (+0.55) is level with the pontoons
};
let _boatPlan = null,
  _boatPlanV = -1;
function boatPlan() {
  if (_boatPlan && _boatPlanV === cityVersion) return _boatPlan;
  _boatPlanV = cityVersion;
  _boatPlan = { quays: [], stops: [], loops: {} };
  // river embankments only: the seafront's quays (p.sea) face no other bank
  const qs = S.paths.filter(p => p.kind === 'quay' && !p.sea && p.pts.length > 1);
  if (qs.length < 2) return _boatPlan;
  qs.sort((p, q) => samplePath(q).len - samplePath(p).len);
  const F = (sm, i, v) => [sm.x[i] + sm.nx[i] * v, sm.y[i] + sm.ny[i] * v];
  const near = (sm, x, y) => {
    let b = 0,
      bd = Infinity;
    for (let i = 0; i < sm.n; i++) {
      const d = (sm.x[i] - x) ** 2 + (sm.y[i] - y) ** 2;
      if (d < bd) {
        bd = d;
        b = i;
      }
    }
    return [b, Math.sqrt(bd)];
  };
  const Q = qs.slice(0, 2).map(q => {
    const sm = samplePath(q),
      mid = sm.n >> 1,
      w = hAt(...F(sm, mid, 12)) < hAt(...F(sm, mid, -12)) ? 1 : -1;
    return { q, sm, w, s0: 0, s1: sm.len };
  });
  // the two must face each other across one river
  const [A, Bq] = Q,
    [, dMid] = near(Bq.sm, A.sm.x[A.sm.n >> 1], A.sm.y[A.sm.n >> 1]);
  if (dMid > 160) return _boatPlan;
  // low crossings: roads that span the water (a wet run over 20 m) with a deck under BOAT.CLEAR somewhere over it
  const lowS = [];
  for (const p of S.paths) {
    if (p.kind === 'quay') continue;
    const sm = samplePath(p);
    let run = 0,
      wet = [];
    for (let i = 0; i < sm.n; i++)
      if (hAt(sm.x[i], sm.y[i]) < SHORE) {
        run++;
        wet.push(i);
      }
    if (run < 10) continue;
    const pr = pathProfile(p);
    if (!wet.some(i => pr.d[i] < WATER + BOAT.CLEAR)) continue;
    const i = wet[wet.length >> 1],
      [ia] = near(A.sm, sm.x[i], sm.y[i]);
    lowS.push(A.sm.s[ia]);
  }
  // every crossing over the river, for the stops to keep away from (their lanes are steered through its arches)
  const crossXY = [];
  /* near the ends of the quays (the river mouth, where the railway viaduct and the coast avenue's arch stand close
     together) the boats turn back BOAT.END_TURN short of the last crossing over the water, high or low, so that the
     turn does not swing through its piers */
  for (const p of S.paths) {
    if (p.kind === 'quay') continue;
    const sm = samplePath(p),
      wet = [];
    for (let i = 0; i < sm.n; i++) if (hAt(sm.x[i], sm.y[i]) < SHORE) wet.push(i);
    // a crossing, not a line that runs along the river (the railway on the east bank)
    if (wet.length < 10 || sm.s[wet[wet.length - 1]] - sm.s[wet[0]] > 200) continue;
    const i = wet[wet.length >> 1],
      [ia, d] = near(A.sm, sm.x[i], sm.y[i]),
      s = A.sm.s[ia];
    if (d > 160) continue;
    crossXY.push([sm.x[i], sm.y[i]]);
    if (s < 250) lowS.push(s + BOAT.END_TURN - 45);
    else if (s > A.sm.len - 250) lowS.push(s - BOAT.END_TURN + 45);
  }
  // the longest stretch of quay A between low crossings (and the ends), kept 45 m clear of them for the boats to turn
  const cuts = [0, ...lowS.sort((a, b) => a - b), A.sm.len];
  let best = null;
  for (let k = 0; k < cuts.length - 1; k++) {
    const a = cuts[k] + 45,
      b = cuts[k + 1] - 45;
    if (b - a > 300 && (!best || b - a > best[1] - best[0])) best = [a, b];
  }
  if (!best) return _boatPlan;
  const at = (Qq, s) => {
    const sm = Qq.sm;
    let i = 0;
    while (i < sm.n - 1 && sm.s[i + 1] <= s) i++;
    return i;
  };
  A.s0 = best[0];
  A.s1 = best[1];
  const iA0 = at(A, A.s0),
    iA1 = at(A, A.s1),
    [iB0] = near(Bq.sm, ...F(A.sm, iA0, 0)),
    [iB1] = near(Bq.sm, ...F(A.sm, iA1, 0));
  Bq.s0 = Math.min(Bq.sm.s[iB0], Bq.sm.s[iB1]);
  Bq.s1 = Math.max(Bq.sm.s[iB0], Bq.sm.s[iB1]);
  _boatPlan.quays = [A, Bq];
  /* the stops: one stair in BOAT.EVERY on each quay, inside its open stretch; a stop that would lie within
     BOAT.CROSS_GAP of a crossing moves to the next stair downstream (or else upstream), as the lanes there bend towards its arches */
  const nearCross = (sm, s) => {
    const i = at({ sm }, s);
    return crossXY.some(c => Math.hypot(c[0] - sm.x[i], c[1] - sm.y[i]) < BOAT.CROSS_GAP);
  };
  for (const Qq of [A, Bq]) {
    const sm = Qq.sm;
    let k = 0;
    for (let a0 = 60; a0 < sm.len - 40; a0 += 140, k++) {
      if (k % BOAT.EVERY !== 1) continue;
      const a = [a0, a0 + 140, a0 - 140].find(
        a => a + 2 >= Qq.s0 + 20 && a + 2 + BOAT.STOP_LEN <= Qq.s1 - 20 && !nearCross(sm, a + 2 + BOAT.STOP_LEN / 2)
      );
      if (a === undefined) continue;
      const s0 = a + 2,
        s1 = s0 + BOAT.STOP_LEN,
        i = at(Qq, (s0 + s1) / 2),
        [x, y] = F(sm, i, Qq.w * (BOAT.PONT0 + BOAT.PONT1) * 0.5);
      _boatPlan.stops.push({ q: Qq.q, s0, s1, x, y, ang: Math.atan2(-sm.nx[i], sm.ny[i]), w: Qq.w });
    }
  }
  // the lanes: down one quay at an offset, a turn across, up the other, a turn back
  const loop = off => {
    const pts = [],
      side = [];
    const run = (Qq, sA, sB, tag) => {
      const sm = Qq.sm,
        dir = sB > sA ? 1 : -1;
      for (let s = sA; dir > 0 ? s <= sB : s >= sB; s += dir * 3) {
        const i = at(Qq, s),
          u = (s - sm.s[i]) / (sm.s[Math.min(i + 1, sm.n - 1)] - sm.s[i] || 1),
          j = Math.min(i + 1, sm.n - 1),
          x = lerp(sm.x[i], sm.x[j], u) + lerp(sm.nx[i], sm.nx[j], u) * Qq.w * off,
          y = lerp(sm.y[i], sm.y[j], u) + lerp(sm.ny[i], sm.ny[j], u) * Qq.w * off;
        pts.push([x, BOAT.Y, y]);
        side.push(tag);
      }
    };
    const turn = (p0, p1) => {
      const d0 = dirOf(pts, true),
        D = dist3(p0, p1),
        c = bez(p0, d0, p1, [-d0[0], 0, -d0[2]], D * 0.75);
      for (let k = 1; k < c.length - 1; k++) {
        pts.push([c[k][0], BOAT.Y, c[k][2]]);
        side.push('turn');
      }
    };
    // A from its upstream end to its downstream end is whichever way its samples run; B the other way
    const bA = Bq.sm.s[iB0] < Bq.sm.s[iB1];
    run(A, A.s0, A.s1, 'a');
    const p1 = [0, 0, 0];
    {
      const i = at(Bq, bA ? Bq.s1 : Bq.s0);
      p1[0] = Bq.sm.x[i] + Bq.sm.nx[i] * Bq.w * off;
      p1[2] = Bq.sm.y[i] + Bq.sm.ny[i] * Bq.w * off;
    }
    turn(pts[pts.length - 1], p1);
    run(Bq, bA ? Bq.s1 : Bq.s0, bA ? Bq.s0 : Bq.s1, 'b');
    turn(pts[pts.length - 1], pts[0]);
    const cum = [0];
    for (let i = 1; i <= pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i % pts.length];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2]));
    }
    return { pts, side, cum, len: cum[pts.length] };
  };
  _boatPlan.loops.bus = loop(BOAT.LANE);
  _boatPlan.loops.taxi = loop(BOAT.TAXI);
  _boatPlan.loops.mid = loop(BOAT.MID);
  return _boatPlan;
}
function boatStops() {
  return boatPlan().stops;
}

let _ferryPlan = null,
  _ferryPlanV = -1;
function ferryPlan() {
  if (_ferryPlanV === cityVersion) return _ferryPlan;
  _ferryPlanV = cityVersion;
  _ferryPlan = null;
  const H = S.marks.find(m => m.t === 'harbour'),
    Mg = S.marks.find(m => m.t === 'mega');
  if (!H || !Mg) return null;
  const ca = Math.cos(H.a || 0),
    sa = Math.sin(H.a || 0),
    hp = (u, v) => [H.x + ca * u - sa * v, H.y + sa * u + ca * v],
    FY = 0.55;
  // A: the ferry lies along the harbour's v axis at u 37.5, bow to the sea (-v); a jetty on its +u side
  const deckA = WATER + 1.35,
    aMid = hp(37.5, -27),
    aDir = [-sa * -1, ca * -1]; // -v
  const A = {
    x: aMid[0],
    z: aMid[1],
    ang: Math.atan2(aDir[1], aDir[0]),
    jetty: {
      x: hp(41.125, -12)[0],
      y: hp(41.125, -12)[1],
      ang: Math.atan2(aDir[1], aDir[0]),
      len: 29,
      hw: 1.875,
      yLand: WATER + 1.8,
      yWater: deckA,
      level: 12
    }
  };
  // B: from the island's middle towards the harbour, the last land before the water; a 50 m pier out from there
  const dx = H.x - Mg.x,
    dz = H.y - Mg.y,
    dl = Math.hypot(dx, dz),
    ux = dx / dl,
    uz = dz / dl;
  let r = 60;
  while (r < 600 && hAt(Mg.x + ux * r, Mg.y + uz * r) > SHORE + 0.3) r += 2;
  if (r >= 600) return null;
  const root = [Mg.x + ux * (r - 6), Mg.y + uz * (r - 6)],
    px = -uz,
    pz = ux,
    hw = 2,
    bMid = [Mg.x + ux * (r + 26) - px * (hw + 1.75), Mg.y + uz * (r + 26) - pz * (hw + 1.75)];
  const B = {
    x: bMid[0],
    z: bMid[1],
    ang: Math.atan2(-uz, -ux), // heading in to the shore
    jetty: {
      x: root[0],
      y: root[1],
      ang: Math.atan2(uz, ux),
      len: 50,
      hw,
      yLand: Math.max(deckA, hAt(...root) + 0.1),
      yWater: deckA,
      level: 16
    }
  };
  // the side the jetty is on, in the car's frame (+z is the heading turned a quarter to the left on the map)
  const sideOf = (P, cx, cz) => {
    const fx = Math.cos(P.ang),
      fz = Math.sin(P.ang),
      jx = cx - P.x,
      jz = cz - P.z;
    return jx * -fz + jz * fx > 0 ? 1 : -1;
  };
  A.side = sideOf(A, ...hp(41, -27));
  B.side = sideOf(B, Mg.x + ux * (r + 26), Mg.y + uz * (r + 26));
  // the course: out of the harbour mouth, then a curve in to the pier
  const pts = [],
    out = hp(37.5, -80);
  for (let k = 0; k <= 18; k++) {
    const t = k / 18;
    pts.push([lerp(A.x, out[0], t), lerp(A.z, out[1], t)]);
  }
  const d0 = [Math.cos(A.ang), 0, Math.sin(A.ang)],
    d3 = [Math.cos(B.ang), 0, Math.sin(B.ang)],
    c = bez([out[0], 0, out[1]], d0, [B.x, 0, B.z], d3, Math.hypot(B.x - out[0], B.z - out[1]) * 0.5);
  for (let k = 1; k < c.length; k++) pts.push([c[k][0], c[k][2]]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  _ferryPlan = { A, B, pts, cum, len: cum[cum.length - 1], FY };
  return _ferryPlan;
}
