/* ---------- the metro, line M1 (18 Dec 2026; Nicolas: "some underground parts, and above ground parts, given the
   elevation differences"; chose boats first, then M1. Sketches and notes: docs/transport.md, docs/transport/) ----------
   M1 runs north to south under the via triumphalis, from the ring line's station north of the forum to its station
   south of the gorge, its track level the whole way (METRO.Y): in a tunnel under the old core's plateau, out of the
   cliff on a light viaduct of its own beside the triumphal bridge, 45 m over the river, and back into the south
   plateau. Where the track would pass under the bridge's own arcade the line swings out to the east (METRO.SWING)
   on a long S curve before the gorge and back after it.
   metroPlan() works it out once per city version from the two ring stations that lie due north and south of the forum:
     pts: the line's middle, every 2 m, each { x, y (map), s (metres from the north end), nx, ny (unit, to the east of
       the way south), g (the ground), mode: 'tunnel', 'station' or 'open' };
     stations: { name, s (middle), s0, s1 (the hall), stairs: [{ side (+1 east, -1 west), sA (the hall end it
       leaves from), dir (+1 south), d (a level passage first), run (metres), top (ground) }], alts: for each
       of them, the others to try in order };
     portals: s of each change from tunnel to open; len. Null when the city has no such pair of stations. */
const METRO = {
  Y: 45, // the top of the rails
  TRACK: 2.4, // each track's middle, metres either side of the line's
  HALL: 40, // half a station hall's length
  HW: 11, // half a station hall's width
  PLAT: 3.95, // the platform edge, metres out from the line's middle
  TW: 5, // half a tunnel's width
  STAIR: 8.5, // the middle of a stair, metres out (on the platform's outer part)
  SWING: 30, // how far east the line runs over the gorge
  COVER: 3 // ground less than this over the rails is open air: viaduct, or a cutting at a portal
};
let _metroPlan = null,
  _metroPlanV = -1;
function metroPlan() {
  if (_metroPlanV === cityVersion) return _metroPlan;
  _metroPlanV = cityVersion;
  _metroPlan = null;
  const fo = S.marks.find(m => m.t === 'forum');
  if (!fo || !isRome()) return null;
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
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      dx = b.x - a.x,
      dy = b.y - a.y,
      l = Math.hypot(dx, dy) || 1;
    // east of the way south: (dx, dy) = (0, 1) gives (1, 0)
    pts[i].nx = dy / l;
    pts[i].ny = -dx / l;
    pts[i].g = hAt(pts[i].x, pts[i].y);
    pts[i].mode = pts[i].g < METRO.Y + METRO.COVER ? 'open' : 'tunnel';
  }
  const len = pts[pts.length - 1].s,
    near = y => {
      let b = 0;
      for (let i = 0; i < pts.length; i++) if (Math.abs(pts[i].y - y) < Math.abs(pts[b].y - y)) b = i;
      return pts[b].s;
    };
  const names = ['Porta Septentrionalis', 'Porta Capitolina', 'Forum', 'Circus', 'Porta Meridiana'],
    ys = [north.y + 45, (north.y + 45 + fo.y) / 2 + 20, fo.y, (gB || fo.y) + 290, south.y - 45];
  const stations = ys.map((y, k) => {
    const sc = near(y),
      st = { name: names[k], s: sc, s0: sc - METRO.HALL, s1: sc + METRO.HALL, stairs: [] };
    // a stair from each platform: the east one out of the hall's north end, the west one out of its south end; each
    // climbs along the line at half a metre per quarter metre up to the ground it meets. alts: the same platform's
    // stair out of the other end, and both again after a level passage of 12 or 24 m (d), which the build takes in
    // that order where the first one would come up under a building
    const stairOut = (side, sA, dir, d) => {
      let run = 0,
        top = METRO.Y + 1.05;
      // walk outwards until the stair, rising 0.5 per metre, has reached the ground over it
      for (; run < 60; run += 0.5) {
        const q = metroAt({ pts }, sA + dir * (d + run), side * METRO.STAIR),
          y = METRO.Y + 1.05 + run * 0.5;
        if (y >= hAt(q[0], q[1]) - 0.02) {
          top = hAt(q[0], q[1]);
          break;
        }
      }
      return { side, sA, dir, d, run, top };
    };
    // a stair must not come up on a landmark's ground (a column, the forum's halls)
    const exitOnMark = t => {
      const near = S.marks.filter(m => Math.hypot(m.x - X, m.y - (yA + t.sA)) < 400).map(m => markShape(m));
      for (let u = Math.max(0, t.run - 8); u <= t.run + 4; u += 1)
        for (const v of [-2, 0, 2]) {
          const q = metroAt({ pts }, t.sA + t.dir * (t.d + u), t.side * METRO.STAIR + v);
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
      st.stairs.push(all[k]);
      for (const t of all) t.onMark = exitOnMark(t);
      st.alts.push(all.filter((t, j) => j !== k));
    }
    for (const p of pts) if (p.s >= st.s0 - 2 && p.s <= st.s1 + 2 && p.mode === 'tunnel') p.mode = 'station';
    return st;
  });
  const portals = [];
  for (let i = 1; i < pts.length; i++)
    if ((pts[i].mode === 'open') !== (pts[i - 1].mode === 'open')) portals.push(pts[i].s);
  _metroPlan = { pts, stations, portals, len, X };
  return _metroPlan;
}
// a map point on the line at s, v metres east of its middle; out = [x, y, nx, ny, tx, ty]
function metroAt(P, s, v) {
  const pts = P.pts,
    n = pts.length;
  s = clamp(s, 0, pts[n - 1].s);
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
