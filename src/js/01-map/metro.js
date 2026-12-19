/* ---------- the metro, line M1 (18 Dec 2026; Nicolas: "some underground parts, and above ground parts, given the
   elevation differences"; chose boats first, then M1. Sketches and notes: docs/transport.md, docs/transport/) ----------
   M1 runs north to south under the via triumphalis, from the ring line's station north of the forum to its station
   south of the gorge, its track level the whole way (METRO.Y): in a tunnel under the old core's plateau, out of the
   cliff on a light viaduct of its own beside the triumphal bridge, 45 m over the river, and back into the south
   plateau. Where the track would pass under the bridge's own arcade the line swings out to the east (METRO.SWING)
   on a long S curve before the gorge and back after it.
   M2 (19 Dec 2026, Nicolas: "Start second line") runs west to east: from the coast line's station (Litus) on a
   viaduct over the low west quarter, climbing, into the hill, under the Capitolium and the forum (3 m under M1's
   hall), climbing again to the east cliff, over the gorge on its own viaduct at 45 m, to the Amphitheatrum and the
   ring line's eastern station. Its track rises and falls between stations (yAt), never steeper than METRO.GRADE.
   M3 (19 Dec 2026, Nicolas chose the loop) is a closed loop of 16 stations round the city: under the north and
   south plateaus, changing to M1 at Porta Septentrionalis and Circus and to M2 at Amphitheatrum, and on a viaduct at
   24 m over the low west side, through two arches of the megastructure (station Megastructura). Its plan has loop:
   true; s wraps at len, and the trains go round without reversing.
   metroLines() works all three out once per city version (metroPlan() is M1 alone); each plan is
     { id, pts, stations, portals, len, yAt(s) }:
     pts: the line's middle, every 2 m, each { x, y (map), s (metres from the start: north end, west end), nx, ny (unit,
       to the left of the way on: east for M1, north for M2), g (the ground), ty (the top of the rails), mode:
       'tunnel', 'station' (a hall underground), 'elev' (a hall on the viaduct) or 'open' };
     stations: { name, s (middle), s0, s1 (the hall), y (the rails), elev, stairs: [{ side (+1 left, -1 right), sA
       (the hall end it leaves from), dir (+1 onwards), d (a level passage first), run (metres), top (the ground it
       meets), down (from a hall on the viaduct) }], alts: for each of them, the others to try in order };
     portals: s of each change between underground and open air; len. Null when the city has no such stations. */
const METRO = {
  Y: 45, // the top of the rails
  TRACK: 2.4, // each track's middle, metres either side of the line's
  HALL: 40, // half a station hall's length
  HW: 11, // half a station hall's width
  PLAT: 3.95, // the platform edge, metres out from the line's middle
  TW: 5, // half a tunnel's width
  STAIR: 8.5, // the middle of a stair, metres out (on the platform's outer part)
  SWING: 30, // how far east the line runs over the gorge
  COVER: 3, // ground less than this over the rails is open air: viaduct, or a cutting at a portal
  GRADE: 0.034 // the steepest a line climbs (the ring and coast lines keep under 3.5 %)
};
let _metroLines = null,
  _metroLinesV = -1;
function metroLines() {
  if (_metroLinesV === cityVersion) return _metroLines;
  _metroLinesV = cityVersion;
  _metroLines = isRome() ? [metroPlanM1(), metroPlanM2(), metroPlanM3()].filter(Boolean) : [];
  return _metroLines;
}
/* is (x, z) within r m of a metro line running in the open air or a hall on a viaduct (or of a raised railway or road), low enough over the ground
   there that a tree would grow into it (trees keep off: walkthrough of 19 Dec 2026, a crown on the M3 ramp) */
let _metroAirG = null,
  _metroAirV = -1;
function metroAirNear(x, z, r) {
  if (_metroAirV !== cityVersion) {
    _metroAirV = cityVersion;
    _metroAirG = new Map();
    for (const L of metroLines())
      for (const p of L.pts) {
        if (p.mode !== 'open' && p.mode !== 'elev') continue;
        if (p.ty - hAt(p.x, p.y) > 16) continue;
        const k = ((p.x / 16) | 0) * 4096 + ((p.y / 16) | 0);
        let l = _metroAirG.get(k);
        if (!l) _metroAirG.set(k, (l = []));
        l.push({ x: p.x, y: p.y, pad: 0 });
      }
    /* and raised railways and roads, as far out as their own deck: a pad keeps the test to the same distance from the
       deck's edge as a metro viaduct's (the coast line by 712, 2062: walkthrough of 19 Dec 2026) */
    for (const o of W3.profiles || []) {
      const qs = o.pr.sm,
        K = KINDS[o.p.kind];
      if (!qs || !K || o.p.level === 'ground') continue;
      const pad = METRO.HW - (K.road / 2 + (K.walk || 0) + 0.6);
      for (let i = 0; i < qs.n; i += 3) {
        if (o.pr.e[i] < 0.5 || o.pr.d[i] - hAt(qs.x[i], qs.y[i]) > 16) continue;
        const k = ((qs.x[i] / 16) | 0) * 4096 + ((qs.y[i] / 16) | 0);
        let l = _metroAirG.get(k);
        if (!l) _metroAirG.set(k, (l = []));
        l.push({ x: qs.x[i], y: qs.y[i], pad });
      }
    }
  }
  if (!_metroAirG.size) return false;
  const gx = (x / 16) | 0,
    gz = (z / 16) | 0,
    n = Math.ceil(r / 16);
  for (let i = gx - n; i <= gx + n; i++)
    for (let j = gz - n; j <= gz + n; j++) {
      const l = _metroAirG.get(i * 4096 + j);
      if (l) for (const p of l) if ((p.x - x) ** 2 + (p.y - z) ** 2 < Math.max(0, r - p.pad) ** 2) return true;
    }
  return false;
}
function metroPlan() {
  return metroLines().find(l => l.id === 'M1') || null;
}
// points every 2 m along a path given every half metre or so: [{ x, y, s }]
function metroResample(dense) {
  const pts = [];
  let s = 0,
    prev = null;
  for (const [x, y] of dense) {
    if (prev) s += Math.hypot(x - prev[0], y - prev[1]);
    if (!prev || s - pts[pts.length - 1].s >= 2 - 1e-6) pts.push({ x, y, s });
    prev = [x, y];
  }
  return pts;
}
// M1, north to south at a level 45 m
function metroPlanM1() {
  const fo = S.marks.find(m => m.t === 'forum');
  if (!fo) return null;
  const col = S.stations.filter(st => Math.abs(st.x - fo.x) < 8),
    north = col.filter(st => st.y < fo.y).sort((a, b) => b.y - a.y)[0],
    south = col.filter(st => st.y > fo.y).sort((a, b) => a.y - b.y)[0];
  if (!north || !south) return null;
  const X = fo.x,
    yA = north.y + 45 - METRO.HALL - 18,
    yB = south.y - 45 + METRO.HALL + 18;
  // the gorge, along the straight line: from the last ground over the track to the first again
  let gA = null,
    gB = null;
  for (let y = fo.y; y < yB; y += 2) {
    const g = hAt(X, y);
    if (g < METRO.Y + METRO.COVER && gA === null) gA = y;
    if (gA !== null && gB === null && g >= METRO.Y + METRO.COVER) gB = y;
  }
  // the swing east: on over [gA - 230, gA - 50], off over [gB + 50, gB + 230]
  const off = y => {
    if (gA === null || gB === null) return 0;
    if (y < gA - 230 || y > gB + 230) return 0;
    if (y < gA - 50) return METRO.SWING * smooth01((y - (gA - 230)) / 180);
    if (y > gB + 50) return METRO.SWING * (1 - smooth01((y - (gB + 50)) / 180));
    return METRO.SWING;
  };
  const pts = [];
  let s = 0,
    prev = null;
  for (let y = yA; y <= yB; y += 0.5) {
    const x = X + off(y);
    if (prev) s += Math.hypot(x - prev[0], y - prev[1]);
    if (!prev || s - pts[pts.length - 1].s >= 2 - 1e-6) {
      pts.push({ x, y, s });
    }
    prev = [x, y];
  }
  const near = y => {
    let b = 0;
    for (let i = 0; i < pts.length; i++) if (Math.abs(pts[i].y - y) < Math.abs(pts[b].y - y)) b = i;
    return pts[b].s;
  };
  const names = ['Porta Septentrionalis', 'Porta Capitolina', 'Forum', 'Circus', 'Porta Meridiana'],
    ys = [north.y + 45, (north.y + 45 + fo.y) / 2 + 20, fo.y, (gB || fo.y) + 290, south.y - 45];
  return metroFinish(
    'M1',
    pts,
    () => METRO.Y,
    ys.map((y, k) => ({ name: names[k], s: near(y) }))
  );
}
/* M2, west to east: a polyline through the coast line's station, the forum, a bend on the far side of the gorge and
   the ring's eastern station, its corners rounded; the track at the coast line's height at Litus, 33 m under the
   capitol and the forum, 47 m from the gorge on */
function metroPlanM2() {
  const fo = S.marks.find(m => m.t === 'forum');
  if (!fo) return null;
  const pick = (x, y) =>
    S.stations
      .filter(st => Math.hypot(st.x - x, st.y - y) < 300)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const W = pick(fo.x - 920, fo.y - 370),
    E = pick(fo.x + 1400, fo.y + 130);
  if (!W || !E) return null;
  const C = [
      [W.x, W.y],
      [fo.x, fo.y],
      [fo.x + 849, fo.y + 228],
      [E.x, E.y]
    ],
    R = [0, 600, 350, 0];
  // the corners' arcs: for each inner corner the points where its straight legs meet the arc
  const unit = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const dense = [];
  let from = C[0];
  const arcs = [];
  for (let k = 1; k < C.length; k++) {
    const B = C[k],
      d1 = unit(from, B);
    if (k === C.length - 1) {
      const L = Math.hypot(B[0] - from[0], B[1] - from[1]);
      for (let t = 0; t <= L; t += 0.5) dense.push([from[0] + d1[0] * t, from[1] + d1[1] * t]);
      break;
    }
    const d2 = unit(B, C[k + 1]),
      th = Math.acos(clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1)),
      tl = R[k] * Math.tan(th / 2),
      P = [B[0] - d1[0] * tl, B[1] - d1[1] * tl],
      L = Math.hypot(P[0] - from[0], P[1] - from[1]);
    for (let t = 0; t < L; t += 0.5) dense.push([from[0] + d1[0] * t, from[1] + d1[1] * t]);
    // the arc: turn the heading from d1 to d2 over R * th metres
    const turn = Math.sign(d1[0] * d2[1] - d1[1] * d2[0]),
      a0 = Math.atan2(d1[1], d1[0]),
      len = R[k] * th;
    let x = P[0],
      y = P[1];
    arcs.push(dense.length);
    for (let t = 0; t < len; t += 0.5) {
      dense.push([x, y]);
      const a = a0 + (turn * th * (t + 0.25)) / len;
      x += Math.cos(a) * 0.5;
      y += Math.sin(a) * 0.5;
    }
    arcs.push(dense.length);
    from = [x, y];
  }
  // start 12 m on from the coast line's station, end 12 m short of the ring's
  const all = metroResample(dense),
    s0 = 12,
    s1 = all[all.length - 1].s - 12,
    pts = all.filter(p => p.s >= s0 && p.s <= s1).map(p => ({ x: p.x, y: p.y, s: p.s - s0 }));
  const sOf = i => {
    let s = 0;
    for (let j = 1; j <= i; j++) s += Math.hypot(dense[j][0] - dense[j - 1][0], dense[j][1] - dense[j - 1][1]);
    return s - s0;
  };
  const proj = (x, y) => {
    let b = 0;
    for (let i = 0; i < pts.length; i++)
      if ((pts[i].x - x) ** 2 + (pts[i].y - y) ** 2 < (pts[b].x - x) ** 2 + (pts[b].y - y) ** 2) b = i;
    return pts[b].s;
  };
  const len = pts[pts.length - 1].s,
    cap = S.marks.find(m => m.t === 'capitol'),
    amph = S.marks.find(m => m.t === 'amph'),
    sF = proj(fo.x, fo.y),
    sC = Math.min(cap ? proj(cap.x, cap.y) : sF - 200, sF - 170),
    bendEnd = sOf(arcs[3]),
    sA = Math.max(amph ? proj(amph.x, amph.y) : 0, bendEnd + 48),
    st = [
      { name: 'Litus', s: 58, y: 13.5 },
      { name: 'Capitolium', s: sC, y: 33 },
      { name: 'Forum', s: sF, y: 33 },
      // 2 m over M1's level: the alleys on the gorge's east slope pass under the viaduct with headroom
      { name: 'Amphitheatrum', s: sA, y: METRO.Y + 2 },
      { name: 'Porta Orientalis', s: len - 58, y: METRO.Y + 2 }
    ];
  // the track: level through each hall; between two, it climbs as soon as it may (or falls as late as it may), never
  // steeper than METRO.GRADE, straight from one height to the next where that is too steep
  const yAt = s => {
    for (let k = 0; k < st.length; k++) if (Math.abs(s - st[k].s) <= METRO.HALL) return st[k].y;
    if (s < st[0].s) return st[0].y;
    if (s > st[st.length - 1].s) return st[st.length - 1].y;
    let k = 0;
    while (st[k + 1].s < s) k++;
    const a = st[k].s + METRO.HALL,
      b = st[k + 1].s - METRO.HALL,
      ya = st[k].y,
      yb = st[k + 1].y,
      G = METRO.GRADE;
    if (Math.abs(yb - ya) > G * (b - a)) return ya + ((yb - ya) * (s - a)) / (b - a);
    return yb > ya ? Math.min(yb, ya + G * (s - a)) : Math.min(ya, yb + G * (b - s));
  };
  return metroFinish('M2', pts, yAt, st);
}
/* M3 (19 Dec 2026, Nicolas chose the loop, sketch docs/transport/m3-loop-proposal.png): a closed loop round the city,
   from the south market by the ring, up the east side under M2's Amphitheatrum, over the river's north-east arm by
   Ripa, west along the north under M1's Porta Septentrionalis, down to the harbour, across the bay into the
   megastructure's lowest level and out again, along the coast to the Rotunda, up under the Thermae and M1's Circus and
   back. Each station is a middle and a heading (degrees, the way on); the line runs
   straight for 86 m through each hall, joined by smooth curves through a few waypoints. Track heights: 24 m on
   the low west (over the coast line's deck at 11 to 16 m, under the ring's at 37 to 58 m), 33 m under M1's halls
   (12 m under, for the change stairs), 35 m under M2's, 40 to 45 m on the plateau. The loop starts (s = 0) between
   Pagoda and Macellum Australe, in a tunnel; its last point is its first again. */
function metroPlanM3() {
  if (!S.marks.find(m => m.t === 'mega') || !S.marks.find(m => m.t === 'amph')) return null;
  const L1 = metroPlanM1(),
    L2 = metroPlanM2();
  const stOf = (L, name) => {
    const st = L && L.stations.find(t => t.name === name);
    return st ? metroAt(L, st.s, 0) : null;
  };
  const ps = stOf(L1, 'Porta Septentrionalis'),
    ci = stOf(L1, 'Circus'),
    am = stOf(L2, 'Amphitheatrum');
  if (!ps || !ci || !am) return null;
  // heading across a line's hall (its tangent turned a quarter)
  const across = (q, sgn) => (Math.atan2(q[5], q[4]) * 180) / Math.PI + 90 * sgn;
  const ST = [
    // [name, x, y, heading or null (no hall: a waypoint), rails]
    ['Macellum Australe', 2300, 2565, null, 45],
    ['Pagoda Orientalis', 2640, 2330, null, 45],
    [null, 2668, 2050],
    ['Amphitheatrum', am[0], am[1], across(am, -1), 35],
    ['Ripa', 2678, 1530, null, 41],
    ['Porta Aquilonia', 2455, 1088, null, 45],
    ['Templum', 2270, 995, null, 45],
    ['Census', 1995, 935, null, 40],
    ['Porta Septentrionalis', ps[0], ps[1], across(ps, 1), 33],
    ['Nymphaeum', 1330, 960, null, 33],
    [null, 1000, 905],
    ['Portus', 665, 805, 172, 24],
    ['Megastructura', 432, 1135, 86, 24],
    [null, 447.5, 1315.5],
    [null, 482, 1520],
    ['Colossus', 525, 1765, null, 24],
    [null, 600, 1965],
    ['Rotunda', 850, 2172, null, 24],
    [null, 990, 2245],
    ['Thermae', 1265, 2470, null, 33],
    ['Circus', ci[0], ci[1], across(ci, -1), 33],
    ['Pagoda', 1995, 2505, null, 40]
  ];
  // the nodes: each hall's two ends (86 m apart, the way on fixed), each waypoint (its way on from its neighbours)
  // a heading left null: halfway between the way in (from the point before) and the way out (to the point after)
  for (let i = 0; i < ST.length; i++)
    if (ST[i][0] && ST[i][3] === null) {
      const a = ST[(i - 1 + ST.length) % ST.length],
        b = ST[(i + 1) % ST.length],
        c = ST[i],
        la = Math.hypot(c[1] - a[1], c[2] - a[2]),
        lb = Math.hypot(b[1] - c[1], b[2] - c[2]);
      ST[i][3] =
        (Math.atan2((c[2] - a[2]) / la + (b[2] - c[2]) / lb, (c[1] - a[1]) / la + (b[1] - c[1]) / lb) * 180) / Math.PI;
    }
  const nodes = [];
  for (const [name, x, y, hd] of ST) {
    if (!name) {
      nodes.push({ p: [x, y], d: null });
      continue;
    }
    const a = (hd * Math.PI) / 180,
      d = [Math.cos(a), Math.sin(a)];
    nodes.push({ p: [x - d[0] * 43, y - d[1] * 43], d, hall: true }, { p: [x + d[0] * 43, y + d[1] * 43], d });
  }
  const N = nodes.length;
  for (let i = 0; i < N; i++)
    if (!nodes[i].d) {
      const a = nodes[(i - 1 + N) % N].p,
        b = nodes[(i + 1) % N].p,
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      nodes[i].d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    }
  // from each node to the next: straight through a hall, otherwise a cubic Hermite curve, every half metre or so
  const dense = [];
  for (let i = 0; i < N; i++) {
    const A = nodes[i],
      B = nodes[(i + 1) % N],
      L = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]),
      m = Math.max(2, Math.ceil(L / 0.5));
    for (let k = 0; k < m; k++) {
      const t = k / m;
      if (A.hall) {
        dense.push([A.p[0] + (B.p[0] - A.p[0]) * t, A.p[1] + (B.p[1] - A.p[1]) * t]);
        continue;
      }
      const t2 = t * t,
        t3 = t2 * t,
        h00 = 2 * t3 - 3 * t2 + 1,
        h10 = t3 - 2 * t2 + t,
        h01 = -2 * t3 + 3 * t2,
        h11 = t3 - t2;
      dense.push([0, 1].map(j => h00 * A.p[j] + h10 * L * A.d[j] + h01 * B.p[j] + h11 * L * B.d[j]));
    }
  }
  // start between Pagoda and Macellum Australe (the first hall's start, the last hall's end)
  const seam = [(nodes[N - 1].p[0] + nodes[0].p[0]) / 2, (nodes[N - 1].p[1] + nodes[0].p[1]) / 2];
  let k0 = 0;
  for (let i = 0; i < dense.length; i++)
    if (
      (dense[i][0] - seam[0]) ** 2 + (dense[i][1] - seam[1]) ** 2 <
      (dense[k0][0] - seam[0]) ** 2 + (dense[k0][1] - seam[1]) ** 2
    )
      k0 = i;
  const ring = dense.slice(k0).concat(dense.slice(0, k0));
  ring.push(ring[0]);
  const pts = metroResample(ring);
  // close it exactly: the last point is the first, at s = len
  const last = pts[pts.length - 1],
    endS = last.s + Math.hypot(ring[0][0] - last.x, ring[0][1] - last.y);
  if (endS - last.s > 0.5) pts.push({ x: ring[0][0], y: ring[0][1], s: endS });
  else Object.assign(last, { x: ring[0][0], y: ring[0][1] });
  const len = pts[pts.length - 1].s;
  const proj = (x, y) => {
    let b = 0;
    for (let i = 0; i < pts.length; i++)
      if ((pts[i].x - x) ** 2 + (pts[i].y - y) ** 2 < (pts[b].x - x) ** 2 + (pts[b].y - y) ** 2) b = i;
    return pts[b].s;
  };
  const st = ST.filter(o => o[0])
    .map(([name, x, y, , ry]) => ({ name, s: proj(x, y), y: ry }))
    .sort((a, b) => a.s - b.s);
  // the track: level through each hall; between two (round the loop) as in M2, never steeper than METRO.GRADE where
  // there is room, straight from one height to the next where there is not
  const yAt = s0 => {
    const s = ((s0 % len) + len) % len;
    for (const t of st) {
      const d = Math.abs(s - t.s);
      if (Math.min(d, len - d) <= METRO.HALL) return t.y;
    }
    let k = st.length - 1;
    for (let j = 0; j < st.length; j++) if (st[j].s < s) k = j;
    const A = st[k],
      B = st[(k + 1) % st.length],
      sa = A.s + METRO.HALL,
      sb0 = B.s - METRO.HALL,
      sb = sb0 < sa ? sb0 + len : sb0,
      ss = s < sa ? s + len : s,
      G = METRO.GRADE;
    if (Math.abs(B.y - A.y) > G * (sb - sa)) return A.y + ((B.y - A.y) * (ss - sa)) / (sb - sa);
    return B.y > A.y ? Math.min(B.y, A.y + G * (ss - sa)) : Math.min(A.y, B.y + G * (sb - ss));
  };
  yAt.loop = true;
  return metroFinish('M3', pts, yAt, st);
}
// normals, ground, track and mode for every point; the stations' halls and stairs; the portals
function metroFinish(id, pts, yAt, list) {
  const loop = !!(yAt && yAt.loop),
    nP = pts.length;
  for (let i = 0; i < nP; i++) {
    // on a loop the last point is the first again (s = len): the neighbours wrap round past it
    const a = loop && i === 0 ? pts[nP - 2] : pts[Math.max(0, i - 1)],
      b = loop && i === nP - 1 ? pts[1] : pts[Math.min(nP - 1, i + 1)],
      dx = b.x - a.x,
      dy = b.y - a.y,
      l = Math.hypot(dx, dy) || 1;
    // to the left of the way on: (dx, dy) = (0, 1) gives (1, 0)
    pts[i].nx = dy / l;
    pts[i].ny = -dx / l;
    pts[i].g = hAt(pts[i].x, pts[i].y);
    pts[i].ty = yAt(pts[i].s);
    pts[i].mode = pts[i].g < pts[i].ty + METRO.COVER ? 'open' : 'tunnel';
  }
  const len = pts[pts.length - 1].s,
    P = { id, pts, yAt, loop, len };
  const stations = list.map(o => {
    const sc = o.s,
      y = yAt(sc),
      c = metroAt(P, sc, 0),
      elev = hAt(c[0], c[1]) < y + METRO.COVER,
      st = { name: o.name, s: sc, s0: sc - METRO.HALL, s1: sc + METRO.HALL, y, elev, stairs: [] },
      yP = y + 1.05;
    // a stair from each platform: the left one out of the hall's near end, the right one out of its far end; each
    // climbs (or, from a hall on the viaduct, goes down) along the line at half a metre per metre to the ground it
    // meets. alts: the same platform's stair out of the other end, and both again after a level passage of 12 or
    // 24 m (d), which the build takes in that order where the first one would come up under a building
    const stairOut = (side, sA, dir, d) => {
      let run = 0,
        top = yP;
      for (; run < 60; run += 0.5) {
        const q = metroAt(P, sA + dir * (d + run), side * METRO.STAIR),
          g = hAt(q[0], q[1]),
          yy = elev ? yP - run * 0.5 : yP + run * 0.5;
        if (elev ? yy <= g + 0.02 : yy >= g - 0.02) {
          top = g;
          break;
        }
      }
      return { side, sA, dir, d, run, top, down: elev };
    };
    // a stair must not come up on a landmark's ground (a column, the forum's halls)
    const near = S.marks.filter(m => m.t !== 'mega' && Math.hypot(m.x - c[0], m.y - c[1]) < 400).map(m => markShape(m)); // (the megastructure's shape is its whole island: its station's stairs come down inside)
    const exitOnMark = t => {
      for (let u = Math.max(0, t.run - 8); u <= t.run + 4; u += 1)
        for (const v of [-2, 0, 2]) {
          const q = metroAt(P, t.sA + t.dir * (t.d + u), t.side * METRO.STAIR + v);
          if (near.some(sh => sh && sh.length > 2 && (pointInPoly(q[0], q[1], sh) || distToPoly(q[0], q[1], sh) < 3)))
            return true;
        }
      return false;
    };
    st.alts = [];
    for (const side of [1, -1]) {
      const A = side > 0 ? [st.s0, -1] : [st.s1, 1],
        B = side > 0 ? [st.s1, 1] : [st.s0, -1];
      const all = [
          [A, 0],
          [B, 0],
          [A, 12],
          [B, 12],
          [A, 24],
          [B, 24]
        ].map(([E, d]) => stairOut(side, E[0], E[1], d)),
        k = Math.max(
          0,
          all.findIndex(t => !exitOnMark(t))
        );
      for (const t of all) t.onMark = exitOnMark(t);
      st.stairs.push(all[k]);
      st.alts.push(all.filter((t, j) => j !== k));
    }
    for (const p of pts)
      if (p.s >= st.s0 - 2 && p.s <= st.s1 + 2) {
        if (elev) p.mode = 'elev';
        else if (p.mode === 'tunnel') p.mode = 'station';
      }
    return st;
  });
  const under = p => p.mode === 'tunnel' || p.mode === 'station',
    portals = [];
  for (let i = 1; i < pts.length; i++) if (under(pts[i]) !== under(pts[i - 1])) portals.push(pts[i].s);
  return Object.assign(P, { stations, portals, len });
}
// a map point on the line at s, v metres east of its middle; out = [x, y, nx, ny, tx, ty]
function metroAt(P, s, v) {
  const pts = P.pts,
    n = pts.length,
    L = pts[n - 1].s;
  s = P.loop ? ((s % L) + L) % L : clamp(s, 0, L);
  let lo = 0,
    hi = n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (pts[m].s <= s) lo = m;
    else hi = m;
  }
  const a = pts[lo],
    b = pts[hi],
    u = (s - a.s) / (b.s - a.s || 1),
    nx = lerp(a.nx, b.nx, u),
    ny = lerp(a.ny, b.ny, u),
    x = lerp(a.x, b.x, u) + nx * (v || 0),
    y = lerp(a.y, b.y, u) + ny * (v || 0);
  return [x, y, nx, ny, -ny, nx];
}
