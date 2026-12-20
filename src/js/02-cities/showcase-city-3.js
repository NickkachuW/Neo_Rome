/* The built-in city: "Showcase city, the bend" (planned with Nicolas as sketches on 15 Dec 2026, one layer at
   a time: avenues, streets, alleys and walkways, rail, special roads, zones, landmarks).
   - The sea is the western border, steep hills close the north and the south. The river comes in from the east and
     swings south in a horseshoe round a spur of the north plateau: a gorge all round the bend, an open valley
     upstream, low ground from the gorge's mouth to the sea.
   - The old core stands on the spur (the forum in the middle, an inner and an outer ring street). The via
     triumphalis runs from a station on the north plateau through the forum, over the gorge on the high bridge, to a
     station on the south plateau.
   - Avenues never go straight up a slope: each climb is a zigzag long enough for 7.4 % (climb), and the ground is
     benched to the avenue (bench), so the road and the land agree. Stairways, escalators and stepped alleys take the
     straight line across every zigzag.
   - Every kind of road is used at least twice. Excavated kinds stay on the plateaus (their cuts stay dry) and never
     cross each other; the two garden avenues cross on the south plateau.
   - Rail: a loop at plateau height (two long viaducts, over the valley in the east and the low ground in the west)
     and a low harbour line along the coast that ends under the western viaduct, at the rotunda.
   - Zones: Stepped insulae are the common block. Three Imperial skyline clusters, each with its own peak (north
     plateau 120 floors, south plateau 80, harbour 50) and its own shoulder; ten small markets, each sharing a block
     with another zone; some zone edges curve through the inside of a block.
   - The megastructure stands on an island in a bay north of the river mouth, reached by an avenue on a bridge.
   Places are written in the sketches' own coordinates (a 420-unit square from 40 to 460, north up) and turned into
   metres by U and M. Everything is computed here, deterministically. */
function showcaseCity3() {
  setWorld(3200);
  const W = WORLD,
    K = W / 420,
    U = v => (v - 40) * K,
    M = (a, b) => [U(a), U(b)],
    PX = v => v / K + 40,
    PI = Math.PI;
  S.paths = [];
  S.stations = [];
  S.marks = [];
  S.views = [];
  S.bounds = [];

  /* ---------- the river: a smooth curve through control points, from the east edge round the bend to the sea ---------- */
  const RCP = [
    [480, 200],
    [460, 200],
    [430, 198],
    [402, 198.5],
    [376, 203],
    [352, 212],
    [339, 227],
    [334, 249],
    [329, 272],
    [320, 292],
    [300, 307],
    [270, 313],
    [240, 309],
    [220, 300],
    [204, 288],
    [193, 274],
    [180, 260],
    [160, 250],
    [140, 248],
    [118, 250],
    [96, 250],
    [40, 250],
    [10, 250]
  ].map(q => M(q[0], q[1]));
  const RV = [];
  for (let i = 0; i + 1 < RCP.length; i++) {
    const p0 = RCP[Math.max(0, i - 1)],
      p1 = RCP[i],
      p2 = RCP[i + 1],
      p3 = RCP[Math.min(RCP.length - 1, i + 2)],
      n = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 12);
    for (let k = 0; k < n; k++) {
      const t = k / n,
        cr = j =>
          0.5 *
          (2 * p1[j] +
            (-p0[j] + p2[j]) * t +
            (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t +
            (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t * t * t);
      RV.push([cr(0), cr(1), 0]);
    }
  }
  RV.push([RCP[RCP.length - 1][0], RCP[RCP.length - 1][1], 0]);
  for (let i = 1; i < RV.length; i++)
    RV[i][2] = RV[i - 1][2] + Math.hypot(RV[i][0] - RV[i - 1][0], RV[i][1] - RV[i - 1][1]);
  // nearest point of the river within REACH: each 80 m square lists the pieces of the line that can come that near
  const REACH = 480,
    RG = 80,
    RN = Math.ceil(W / RG),
    near = Array.from({ length: RN * RN }, () => []);
  for (let i = 0; i + 1 < RV.length; i++) {
    const c0 = v => clamp(Math.floor((v - REACH) / RG), 0, RN - 1),
      c1 = v => clamp(Math.floor((v + REACH) / RG), 0, RN - 1);
    for (let b = c0(Math.min(RV[i][1], RV[i + 1][1])); b <= c1(Math.max(RV[i][1], RV[i + 1][1])); b++)
      for (let a = c0(Math.min(RV[i][0], RV[i + 1][0])); a <= c1(Math.max(RV[i][0], RV[i + 1][0])); a++)
        near[b * RN + a].push(i);
  }
  // d: metres from the river's middle line; s: how far along it (from the east); side: 1 on the right bank (the
  // north bank upstream, the spur's side in the bend), -1 on the left
  const riverAt = (x, y) => {
    let best = 9999,
      s = 0,
      side = 1;
    for (const i of near[clamp(Math.floor(y / RG), 0, RN - 1) * RN + clamp(Math.floor(x / RG), 0, RN - 1)]) {
      const ax = RV[i][0],
        ay = RV[i][1],
        dx = RV[i + 1][0] - ax,
        dy = RV[i + 1][1] - ay,
        l2 = dx * dx + dy * dy || 1,
        t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1),
        d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
      if (d < best) {
        best = d;
        s = lerp(RV[i][2], RV[i + 1][2], t);
        side = dx * (y - ay) - dy * (x - ax) > 0 ? 1 : -1;
      }
    }
    return { d: best, s, side };
  };
  const arcAt = (a, b) => riverAt(U(a), U(b)).s,
    sE = arcAt(392, 200), // the open valley ends, the gorge begins
    sB = arcAt(270, 313), // the bottom of the bend
    sW = arcAt(186, 262), // the gorge's mouth
    sL = arcAt(150, 249), // the lower reach, widening to the sea
    sT = arcAt(352, 212); // the bend begins
  const gorgeF = s => smooth01((s - sE) / 160) * (1 - smooth01((s - sW + 160) / 160)),
    HW = s => 34 + 16 * smooth01((s - sL) / 300), // half the water's width
    QY = 3.5, // the terrace at the water
    QW = s => lerp(55, 20, gorgeF(s)), // its width: a quay on the low ground, a narrower one in the gorge
    // the slope's run above it. Round the bend the gorge's walls are 150 m wide (about 1 in 3), so they can be built on;
    // before the bend the north wall is narrower, to leave the north plateau its streets
    SL = (s, side) =>
      lerp(s < sB ? (side > 0 ? 120 : 280) : 60, side > 0 ? lerp(90, 150, smooth01((s - sT) / 200)) : 150, gorgeF(s));
  const RIM = (s, side) => HW(s) + QW(s) + SL(s, side); // from the middle line to the top of the gorge's wall

  /* ---------- the ground ---------- */
  // the shore: nearly straight, with a bay behind the megastructure's island
  const coastPx = y => 98 + 2 * Math.sin(y / 23) + 30 * smooth01((y - 150) / 12) * (1 - smooth01((y - 226) / 12)),
    coast = y => U(coastPx(PX(y)));
  const MEGA = M(77, 190),
    MEGA_N = 6, // six levels: it stands in front of the skyline, so it stays lower than the default eight
    MR = megaGrowth(MEGA_N).r0 + 3,
    FC = M(262, 245), // the forum, in the middle of the old core
    FR = 120, // the forum's ring avenue: every road that reaches the forum joins it (no dead ends at the square)
    KN = M(330, 87), // the north knoll: the imperial palace
    KS = M(242, 432); // the south knoll: the terraced sanctuary
  /* The working seafront (street walk item 4d, drawings approved by Nicolas, 18 Dec 2026): a quay along the shore, its
     wall on the waterline, where the shore is free; a pocket beach every 270 m or so (46 m of the old sandy shore), and
     the old shore round the harbour, the megastructure's bridge, the colossus and the river mouth. seaQ(y): 1 on a quay,
     0 on the old shore, blended over 8 m; the ground (below) and the quays (with the river's embankments) both read it. */
  const SEA_GAPS = [
      [U(136), 95], // the harbour (its own quay)
      [U(190), 32], // the megastructure's bridge
      [U(262), 40] // the colossus, on its strip of shore
    ],
    SEA_BEACH = [150, 270, 46], // first beach, spacing, width (m along the shore)
    seaQ = y => {
      let k = smooth01((y - 60) / 8) * smooth01((W - 60 - y) / 8);
      for (const [g, r] of SEA_GAPS) k *= smooth01((Math.abs(y - g) - r) / 8);
      const m = (((y - SEA_BEACH[0]) % SEA_BEACH[1]) + SEA_BEACH[1]) % SEA_BEACH[1];
      k *= 1 - smooth01(m / 8) * smooth01((SEA_BEACH[2] - m) / 8);
      if (k > 0) {
        const r = riverAt(coast(y), y);
        k *= smooth01((r.d - HW(r.s) - 50) / 10);
      }
      return k;
    };
  // the low ground by the sea: inside this outline the land is low, and it rises to the plateaus over an
  // escarpment outside it (300 m wide north of the river, 190 m south of it)
  const LOWP = [
    [10, 96],
    [150, 100],
    [150, 188],
    [160, 200],
    [170, 212],
    [178, 238],
    [184, 256],
    [190, 268],
    [200, 285],
    [204, 305],
    [198, 326],
    [172, 338],
    [140, 346],
    [108, 356],
    [10, 362]
  ].map(q => M(q[0], q[1]));
  const escW = y => lerp(300, 190, smooth01((y - U(245)) / 230)),
    lowF = (x, y) => (pointInPoly(x, y, LOWP) ? 1 : 1 - smooth01(distToPoly(x, y, LOWP) / escW(y)));
  /* How far the river swings north or south of its mean at each x (smoothed over 300 m each way): the hills follow it */
  const RYD = (() => {
    const n = 81,
      ys = new Float32Array(n),
      cnt = new Float32Array(n);
    for (const q of RV) {
      const i = Math.round((q[0] / W) * (n - 1));
      if (i >= 0 && i < n) {
        ys[i] += q[1];
        cnt[i]++;
      }
    }
    let last = 0;
    for (let i = 0; i < n; i++) if (cnt[i]) last = ys[i] /= cnt[i];
    for (let i = n - 1; i >= 0; i--)
      if (cnt[i]) last = ys[i];
      else ys[i] = last; // beyond the river's ends: the nearest end
    for (let i = 0; i < n; i++)
      if (!cnt[i])
        for (let j = i; j >= 0; j--)
          if (cnt[j]) {
            ys[i] = ys[j];
            break;
          }
    const sm = new Float32Array(n),
      R = Math.round((300 / W) * (n - 1));
    let mean = 0;
    for (let i = 0; i < n; i++) {
      let t = 0,
        c = 0;
      for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) ((t += ys[j]), c++);
      sm[i] = t / c;
      mean += sm[i] / n;
    }
    return x => {
      const f = clamp((x / W) * (n - 1), 0, n - 1.001),
        i = Math.floor(f);
      return lerp(sm[i], sm[i + 1], f - i) - mean;
    };
  })();
  /* The foot of the hills winds like the river (Nicolas, 16 Dec 2026: "Can the range have bends like the river does?";
     "The hills should meander in the same direction as the river"): both feet swing north and south with the river, spurs of hill pushing into the city and bays where the city climbs into the hills. The
     spurs stop short of the rail loop and the plateau avenues (north at most 820 m, south no nearer than 2640 m); the bays go back less
     (to 520 and 2850 m), so above them there is still room for the fishbone and the pines. */
  const FN = U(128), // the mean foot of the north hills
    FS = U(399), // and of the south hills
    footN = x => clamp(670 + 0.42 * RYD(x) + 25 * Math.sin(x / 170), 520, 820),
    footS = x => clamp(FS + 0.42 * RYD(x) + 25 * Math.sin(x / 190), 2640, 2850),
    RISE = (x, y) => Math.max(footN(x) - y, y - footS(x)), // how far up the hills, from the nearer foot
    // mountains (Nicolas, 16 Dec 2026: "steeper and higher like mountains"): 10 % for the first 120 m, then about 40 %
    prof = (r, k) => (r <= 0 ? 0 : r < 120 ? 0.1 * r : 12 + k * (r - 120)),
    hillAt = (x, y) => (prof(footN(x) - y, 0.4) + prof(y - footS(x), 0.42)) * (1 + 0.15 * Math.sin(x / 260));
  showcaseCity3.rise = RISE; // for the test tools
  const land = (x, y) => {
    const pl = 56 + 2 * Math.sin(x / 410) * Math.cos(y / 370),
      low = 4 + 3 * smooth01((x - coast(y)) / 500);
    let g = lerp(pl, low, lowF(x, y)) + hillAt(x, y);
    for (const k of [KN, KS]) g += 14 * Math.exp(-((x - k[0]) ** 2 + (y - k[1]) ** 2) / (2 * 130 * 130));
    return g;
  };
  const ground = (x, y) => {
    const s = x - coast(y),
      L0 = land(x, y);
    let L = L0;
    if (s < 160)
      L =
        s < 0
          ? lerp(-6, 0.8, smooth01((s + 14) / 14))
          : s < 40
            ? 0.8 + (2 * s) / 40
            : lerp(2.8, L0, smooth01((s - 40) / 120));
    // the seafront quay: deep water at its wall, the land behind it level with its paving (just under it)
    if (s < 80) {
      const k = seaQ(y);
      if (k > 0) L = lerp(L, s < 0 ? Math.min(-3.5, L) : s < 6 ? lerp(-3.5, 3.1, s / 6) : Math.max(3.1, L), k);
    }
    const r = riverAt(x, y);
    let g = L;
    if (r.d < 470) {
      const hw = HW(r.s),
        qw = QW(r.s),
        d = r.d;
      if (d < hw - 2) g = -3.5;
      else if (d < hw + 4) g = lerp(-3.5, QY, (d - hw + 2) / 6);
      else if (d < hw + qw) g = QY;
      else g = QY + (L - QY) * smooth01((d - hw - qw) / SL(r.s, r.side));
      g = Math.min(g, Math.max(L, QY));
      if (s < 40) g = Math.min(g, L);
    }
    // the megastructure's island: level, with open water round it
    return lerp(3, g, smooth01((Math.hypot(x - MEGA[0], y - MEGA[1]) - MR - 14) / 30));
  };
  for (let j = 0; j < HV; j++) for (let i = 0; i < HV; i++) S.hm[j * HV + i] = ground(i * HC, j * HC);
  // the river on the 8 m grid, for the many lookups of the zones
  const FD = new Float32Array(HV * HV),
    FA = new Float32Array(HV * HV),
    FI = new Int8Array(HV * HV);
  for (let j = 0; j < HV; j++)
    for (let i = 0; i < HV; i++) {
      const r = riverAt(i * HC, j * HC);
      FD[j * HV + i] = r.d;
      FA[j * HV + i] = r.s;
      FI[j * HV + i] = r.side;
    }
  const RF = (x, y) => {
    const k = clamp(Math.round(y / HC), 0, HN) * HV + clamp(Math.round(x / HC), 0, HN);
    return { d: FD[k], s: FA[k], side: FI[k] };
  };

  /* ---------- landmarks ---------- */
  const face = (dx, dy) => Math.atan2(dx, -dy); // turns a landmark's front toward map direction (dx, dy)
  const mk = (a, b, t, ang, n) => ({ x: U(a), y: U(b), t, a: ang, n });
  const marks = [
    // the old core
    { x: FC[0], y: FC[1], t: 'forum', a: PI, n: 2 },
    { x: FC[0], y: FC[1] + 82, t: 'emperor', a: PI, n: 14 },
    mk(240, 226, 'capitol', face(1, 1)),
    // the megastructure on its island
    // turned half a bay so that its gate arch (61-megastructure.js) stands on the bridge avenue's axis
    { x: MEGA[0], y: MEGA[1], t: 'mega', a: Math.PI / 24, n: MEGA_N },
    // the hilltops
    { x: KN[0], y: KN[1], t: 'mast', a: PI },
    { x: KS[0], y: KS[1], t: 'sanct', a: 0 },
    mk(222, 117, 'island', PI),
    mk(392, 116, 'canal', PI),
    // north plateau
    mk(290, 140, 'census', PI),
    mk(246, 183, 'strand', 0),
    mk(254, 183, 'obelisk', 0),
    mk(350, 166, 'temple', -PI / 2, 50),
    mk(217, 185, 'poolhall', 0),
    // south plateau
    mk(215, 376.5, 'thermae', PI),
    mk(280, 354, 'pagoda', -PI / 2, 45),
    mk(384, 357, 'pagoda', PI, 35),
    mk(296, 334, 'cavea', 0),
    mk(341, 389, 'mhallS', 0),
    // the honorary column on its own small square at the corner where the via, the avenue and the diagonal meet, on the
    // diagonal's axis, its inscription toward it (it stood inside a block behind a house; street walk of 17 Dec 2026)
    { x: 1667.5, y: 2465, t: 'hcol', a: 2.23 },
    // the east bank
    mk(379, 281, 'amph', 0),
    // the low ground and the coast
    mk(186, 298, 'pagoda', PI, 40),
    mk(170, 316, 'rotunda', 0),
    mk(113, 112.5, 'basilica', -PI / 2),
    { x: coast(U(136)) + 14, y: U(136), t: 'harbour', a: -PI / 2 },
    mk(100.5, 262, 'colossus', -PI / 2),
    mk(121, 279, 'mhall', 0),
    // the obelisk in the middle of the C1 market hall's forecourt, on its axis (it stood in a back yard between houses;
    // Nicolas, 18 Dec 2026: "All landmarks")
    { x: U(121), y: U(279) - 26, t: 'obelisk', a: 0 },
    mk(160, 226, 'stable', PI), // its arched front to the street on its west (it showed that street its blank back)
    // fountains: where the cryptoporticus meets the outer ring, the escalator's head, the diagonal's foot
    mk(305, 249.5, 'nymph', face(-1, 0)),
    mk(199, 156, 'nymph', face(1, 0)),
    mk(200, 204, 'nymph', face(1, -1)),
    // crossroads shrines placed by hand (each goes to the nearest street corner)
    mk(209, 151, 'shrine', 0),
    mk(300, 383, 'shrine', 0),
    mk(140, 304, 'shrine', 0),
    mk(372, 262, 'shrine', 0)
  ];
  // level ground for the big ones
  for (const [a, b, r0, r1] of [
    [262, 245, 100, 165],
    [240, 226, 46, 80],
    [330, 87, 62, 115],
    [242, 432, 52, 95],
    [290, 140, 40, 70],
    [217, 185, 72, 105],
    [215, 376.5, 72, 105],
    [379, 281, 92, 140],
    [170, 316, 32, 60],
    [121, 279, 40, 70],
    [246, 183, 45, 75]
  ])
    levelSite(U(a), U(b), r0, r1);

  // the forum's outline grown by 14 % (FWALK, the walkway that borders it) and by 18 % (FPAVE, the edge of its paving)
  const FSH = markShape(marks[0]),
    grow = k => FSH.map(q => [FC[0] + (q[0] - FC[0]) * k, FC[1] + (q[1] - FC[1]) * k]),
    FWALK = grow(1.14),
    FPAVE = grow(1.18);

  /* ---------- roads ---------- */
  const P = (kind, pts, o) => {
    const p = Object.assign(
      {
        id: nextId++,
        kind,
        level: 'ground',
        h: 8,
        closed: false,
        pts: pts.map(q => ({ x: q[0], y: q[1], c: q[2] ? 1 : 0 }))
      },
      o || {}
    );
    S.paths.push(p);
    return p;
  };
  // straight pieces through places given in sketch units (R), or a smooth curve through them (C)
  const R = (kind, q, o) =>
      P(
        kind,
        q.map(p => [U(p[0]), U(p[1]), 1]),
        o
      ),
    C = (kind, q, o) =>
      P(
        kind,
        q.map(p => [U(p[0]), U(p[1]), 0]),
        o
      ),
    RM = (kind, q, o) =>
      P(
        kind,
        q.map(p => [p[0], p[1], 1]),
        o
      );
  /* A climb: a zigzag of n legs from F at the foot to T at the top (metres), long enough for 5.4 % (the rounded turns shorten it again). Every leg crosses
     the slope at the same angle (the two end legs are half as long as the others). skew moves the turns sideways. */
  const CLIMBS = [];
  const climb = (F, T, n, skew, flip) => {
    const dx = T[0] - F[0],
      dy = T[1] - F[1],
      D = Math.hypot(dx, dy),
      ux = dx / D,
      uy = dy / D,
      H = Math.abs(hAt(T[0], T[1]) - hAt(F[0], F[1])),
      L = Math.max(D * 1.05, H / 0.054),
      ae = D / (2 * n - 2),
      c = Math.sqrt(Math.max(0, (L / (2 * n - 2)) ** 2 - ae * ae)),
      out = [F];
    for (let k = 1; k < n; k++) {
      const t = ae * (2 * k - 1),
        v = (k % 2 ? c : -c) * (flip ? -1 : 1) + (skew || 0);
      out.push([F[0] + ux * t - uy * v, F[1] + uy * t + ux * v]);
    }
    out.push(T);
    CLIMBS.push({ F, T, c });
    return out;
  };
  /* Bench the ground to a road: its height along the line is the land's, held to slope k (the mean of the steepest
     allowed line from above and from below), and the land within `half` metres takes that height, easing back to
     itself over `fade` more. */
  const bench = (pts, k, half, fade) => {
    const X = [],
      Y = [],
      SD = [];
    let acc = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]),
        n = Math.max(1, Math.round(l / 6));
      for (let j = i ? 1 : 0; j <= n; j++) {
        X.push(lerp(pts[i][0], pts[i + 1][0], j / n));
        Y.push(lerp(pts[i][1], pts[i + 1][1], j / n));
        SD.push(acc + (l * j) / n);
      }
      acc += l;
    }
    const n = X.length,
      t = X.map((x, i) => hAt(x, Y[i])),
      d = new Float32Array(n),
      dry = t.map(v => v > 1.2);
    // each dry stretch by itself: water is bridged, never filled
    for (let a = 0; a < n; a++) {
      if (!dry[a]) continue;
      let b = a;
      while (b + 1 < n && dry[b + 1]) b++;
      for (let i = a; i <= b; i++) {
        let lo = -1e9,
          hi = 1e9;
        for (let j = a; j <= b; j++) {
          const dd = k * Math.abs(SD[i] - SD[j]);
          lo = Math.max(lo, t[j] - dd);
          hi = Math.min(hi, t[j] + dd);
        }
        d[i] = (lo + hi) / 2;
      }
      a = b;
    }
    const R0 = half + fade,
      i0 = Math.max(0, Math.floor((Math.min(...X) - R0) / HC)),
      i1 = Math.min(HN, Math.ceil((Math.max(...X) + R0) / HC)),
      j0 = Math.max(0, Math.floor((Math.min(...Y) - R0) / HC)),
      j1 = Math.min(HN, Math.ceil((Math.max(...Y) + R0) / HC));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        let bd = 1e9,
          bi = 0;
        for (let q = 0; q < n; q++) {
          const dd = (X[q] - i * HC) ** 2 + (Y[q] - j * HC) ** 2;
          if (dd < bd) {
            bd = dd;
            bi = q;
          }
        }
        bd = Math.sqrt(bd);
        if (bd < R0 && dry[bi] && S.hm[j * HV + i] > 1.2)
          S.hm[j * HV + i] = lerp(d[bi], S.hm[j * HV + i], smooth01((bd - half) / fade));
      }
    return pts;
  };
  /* Round every sharp turn of a line: an arc of radius r touching both legs, so the two legs of a hairpin never
     overlap (they did at first: one ramp lay 1.5 m over the other for 20 m either side of the corner). */
  const fillet = (pts, r) => {
    const out = [pts[0]];
    for (let i = 1; i + 1 < pts.length; i++) {
      const a = pts[i - 1],
        v = pts[i],
        b = pts[i + 1],
        l1 = Math.hypot(a[0] - v[0], a[1] - v[1]),
        l2 = Math.hypot(b[0] - v[0], b[1] - v[1]),
        u1 = [(a[0] - v[0]) / l1, (a[1] - v[1]) / l1],
        u2 = [(b[0] - v[0]) / l2, (b[1] - v[1]) / l2],
        th = Math.acos(clamp(u1[0] * u2[0] + u1[1] * u2[1], -1, 1)); // the angle between the legs
      if (th > 1.9) {
        out.push(v);
        continue;
      }
      const d = Math.min(r / Math.tan(th / 2), l1 * 0.45, l2 * 0.45),
        rr = d * Math.tan(th / 2),
        bx = u1[0] + u2[0],
        by = u1[1] + u2[1],
        bl = Math.hypot(bx, by) || 1,
        cx = v[0] + (bx / bl) * (rr / Math.sin(th / 2)),
        cy = v[1] + (by / bl) * (rr / Math.sin(th / 2)),
        a0 = Math.atan2(v[1] + u1[1] * d - cy, v[0] + u1[0] * d - cx);
      let da = Math.atan2(v[1] + u2[1] * d - cy, v[0] + u2[0] * d - cx) - a0;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      for (let k = 0; k <= 8; k++)
        out.push([cx + rr * Math.cos(a0 + (da * k) / 8), cy + rr * Math.sin(a0 + (da * k) / 8)]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  const graded = (pts, o) => RM('avenue', bench(fillet(pts, 20), 0.066, 15, 34), o);
  const cross = []; // the straight lines across the zigzags: [foot, top]

  // the coast avenue, 7 sketch units inland, over the river mouth on one great arch that boats pass under (Nicolas,
  // 16 Dec 2026): its deck is kept 10 m over the water and its approaches climb to it at the avenue's 8 %
  {
    const q = [];
    for (const y of [
      118, 130, 142, 152, 160, 168, 178, 190, 202, 214, 222, 230, 238, 250, 268, 285, 302, 322, 345, 368, 392
    ])
      q.push([coastPx(y) + 7, y]);
    C('avenue', q, { arch: 10 });
  }
  const CA = y => coastPx(y) + 7; // the coast avenue's x, in sketch units
  // the megastructure's avenue: over the water on a bridge, across the coast avenue, on to the foot of the escarpment
  RM('avenue', [[MEGA[0] + MR - 6, U(190)], M(CA(190), 190)]);
  // ...and up to the north plateau
  {
    const F = M(151.5, 190),
      T = M(190, 177);
    graded([M(CA(190), 190), ...climb(F, T, 5, 0, true)]);
    cross.push(['gstair', F, T]);
  }
  // the north plateau's avenue, from the head of that climb to the head of the valley's
  C('avenue', [
    [190, 177],
    [230, 172.5],
    [262, 171],
    [300, 171],
    [330, 170],
    [370, 168],
    [400, 166],
    [416, 164.5]
  ]);
  // over the valley upstream on a tall viaduct, from the north plateau to the east bank (Nicolas, 15 Dec 2026: avenues
  // cross rivers high, they do not zigzag down to a low bridge). Stairs and an escalator go down to the quays.
  RM('avenue', [M(416, 164.5), M(414, 247)], { level: 'flat', h: 8 });
  cross.push(['alley', M(432, 193.3), M(416, 164.5)]);
  cross.push(['escal', M(430, 203.3), M(414, 247)]);
  C('avenue', [
    [414, 247],
    [413, 280],
    [411, 320],
    [410, 366]
  ]);
  // the south plateau's avenue
  C('avenue', [
    [182, 366],
    [220, 368.5],
    [262, 366],
    [300, 364],
    [340, 363],
    [380, 364],
    [410, 366]
  ]);
  // from the coast to the south plateau
  {
    const F = M(172, 335),
      T = M(182, 366);
    graded([M(CA(322), 322), M(160, 330), ...climb(F, T, 5, 0, true)]);
    cross.push(['gstair', F, T]);
  }
  // along the river's north bank from the coast, and up the spur's west face to the old core
  {
    const F = M(178, 240),
      T = M(220.5, 240);
    C('avenue', [
      [CA(238), 238],
      [140, 238.5],
      [162, 239.5],
      [178, 240]
    ]);
    graded([...climb(F, T, 5, -30), [FC[0] - FR, FC[1]]]);
    cross.push(['gstair', F, T]);
  }
  // up to the two hilltops
  for (const [ax, y0, yF, yT, ky] of [
    [330, 170, 130, 96, KN[1] + 66],
    [242, 368, 399, 424, KS[1] - 56]
  ]) {
    R('avenue', [
      [ax, y0],
      [ax, yF]
    ]);
    const F = M(ax, yF),
      T = [U(ax), ky];
    graded(climb(F, T, 5, 0));
    cross.push(['gstair', F, T]);
  }

  /* The city does not stop at the foot of the hills (Nicolas, 15 Dec 2026: "let there be some roads zigzagging
     upwards with some buildings"): four streets leave the last cross street, climb into the pines in zigzags, and
     carry villas along them (HILLM, read by the zones). The two hilltop avenues carry villas the same way. */
  const HILLR = [];
  /* they climb in the bays, where the foot lies furthest back; each starts 54 m (north) or 131 m (south) inside the
     city, as before, so it meets the grid */
  const bays = [];
  for (const [foot, dir] of [
    [footN, -1],
    [footS, 1]
  ]) {
    const back = x => (foot(x) - (dir < 0 ? FN : FS)) * dir; // > 0: the foot lies back from its mean, a bay
    let lastX = -1e9;
    for (let x = 700; x < W - 250; x += 40)
      if (back(x) > 10 && x - lastX > 600 && back(x) >= back(x - 40) && back(x) >= back(x + 40) - 2) {
        bays.push([x, dir, foot]);
        lastX = x;
      }
    // where the foot runs in front of its mean, still one zigzag about every 600 m
    for (let x = 900; x < W - 250; x += 600)
      if (!bays.some(b => b[1] === dir && Math.abs(b[0] - x) < 420)) bays.push([x, dir, foot]);
  }
  for (const [ax, dir, foot] of bays) {
    const y0 = foot(ax) - dir * (dir < 0 ? 54 : 131),
      yF = foot(ax) + dir * (dir < 0 ? 183 : 191),
      yT = foot(ax) + dir * 300; // on the steep mountainside a higher top makes legs hundreds of metres long
    const q = fillet([[ax, y0], ...climb([ax, yF], [ax, yT], 6, 0, hash2(ax, dir) < 0.5)], 13);
    CLIMBS.pop(); // side streets may cross these
    HILLR.push(RM('street', bench(q, 0.08, 8, 22)));
  }
  /* The city's edge is a street (Nicolas, 17 Dec 2026: building shade must end on a road, not against the pines). It
     follows the mountain 150 m up from each foot, where the street grid stops; the wedges below it become blocks it
     bounds. It breaks where it would cross water, the sea front or a landmark's ground. */
  for (const [foot, dir] of [
    [footN, -1],
    [footS, 1]
  ]) {
    let run = [];
    const flush = () => {
      if (run.length > 3) RM('street', run).edge = true;
      run = [];
    };
    for (let x = 300; x <= W - 20; x += 30) {
      const y = foot(x) + dir * 150,
        ok =
          y > 30 &&
          y < W - 30 &&
          hAt(x, y) > 1 &&
          x - coast(y) > 40 &&
          !marks.some(m => Math.hypot(x - m.x, y - m.y) < (MARKS[m.t] ? MARKS[m.t].r : 10) + 14);
      if (ok) run.push([x, y]);
      else flush();
    }
    flush();
  }
  for (const p of S.paths) if (p.kind === 'avenue' && RISE(p.pts[0].x, p.pts[0].y) > -80) HILLR.push(p);
  const HILLM = new Uint8Array(HV * HV);
  for (const p of HILLR) {
    const sm = samplePath(p);
    for (let q = 0; q < sm.n; q += 3) {
      const ci = Math.round(sm.x[q] / HC),
        cj = Math.round(sm.y[q] / HC);
      for (let j = Math.max(0, cj - 8); j <= Math.min(HN, cj + 8); j++)
        for (let i = Math.max(0, ci - 8); i <= Math.min(HN, ci + 8); i++)
          if (Math.hypot(i * HC - sm.x[q], j * HC - sm.y[q]) < 46) HILLM[j * HV + i] = 1;
    }
  }

  /* The edge of the city on the hills: a fishbone, like logging roads cut into a forest (Nicolas, 15 Dec 2026). A spine
     alley climbs from the last cross streets straight into the pines every 215 to 265 m; above the street grid short
     ribs leave it left and right in turn, turned a little uphill, and end in the trees. The zones put dense Stacked
     insulae along all of it (FISH) and leave the pines between. Spines keep clear of the zigzag roads. */
  const FISH = new Uint8Array(HV * HV),
    FISHSEG = []; // every spine and rib: { p, a, b, ux, uy, len, spine, dead }; dead (its far end stops in nothing) is set once all roads exist
  {
    const cell = (x, y) => clamp(Math.round(y / HC), 0, HN) * HV + clamp(Math.round(x / HC), 0, HN),
      okAt = (x, y) =>
        x > 40 &&
        y > 40 &&
        x < W - 40 &&
        y < W - 40 &&
        x - coast(y) > 120 &&
        Math.hypot(x - MEGA[0], y - MEGA[1]) > MR + 80,
      clear = (a, b) => {
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10);
        for (let q = 0; q <= n; q++) {
          const x = lerp(a[0], b[0], q / n),
            y = lerp(a[1], b[1], q / n);
          if (!okAt(x, y) || HILLM[cell(x, y)]) return false;
        }
        return true;
      },
      lay = (a, b, spine) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        FISHSEG.push({ p: RM('alley', [a, b]), a, b, ux: (b[0] - a[0]) / len, uy: (b[1] - a[1]) / len, len, spine });
        const n = Math.ceil(len / 6);
        for (let q = 0; q <= n; q++) {
          const x = lerp(a[0], b[0], q / n),
            y = lerp(a[1], b[1], q / n),
            ci = Math.round(x / HC),
            cj = Math.round(y / HC);
          for (let j = Math.max(0, cj - 4); j <= Math.min(HN, cj + 4); j++)
            for (let i = Math.max(0, ci - 4); i <= Math.min(HN, ci + 4); i++)
              if (Math.hypot(i * HC - x, j * HC - y) < 30) FISH[j * HV + i] = 1;
        }
      };
    for (const dir of [-1, 1])
      for (let k = 0, x = 190 + 60 * hash2(dir, 5); x < W - 120; x += 215 + 50 * hash2(k, dir + 9), k++) {
        const foot = dir < 0 ? footN : footS,
          fp = (foot(x + 20) - foot(x - 20)) / 40, // the foot's slope: the spine climbs square to it
          nl = Math.hypot(fp, 1),
          tilt = (hash2(k, 3 + dir) - 0.5) * 0.3,
          gx = (dir < 0 ? fp : -fp) / nl,
          gy = dir / nl,
          ux = gx * Math.cos(tilt) - gy * Math.sin(tilt),
          uy = gx * Math.sin(tilt) + gy * Math.cos(tilt),
          A = [x, foot(x) - dir * 20],
          len = 430,
          B = [A[0] + ux * len, A[1] + uy * len];
        if (!clear(A, B)) continue;
        lay(A, B, true);
        for (let t = 272, r = 0; t <= len - 8; t += 24, r++) {
          const sd = r % 2 ? 1 : -1,
            L = 70 + 60 * hash2(k * 7 + r, 11 + dir),
            vx = -uy * sd * Math.cos(0.22) + ux * Math.sin(0.22),
            vy = ux * sd * Math.cos(0.22) + uy * Math.sin(0.22),
            P0 = [A[0] + ux * t, A[1] + uy * t],
            P1 = [P0[0] + vx * L, P0[1] + vy * L];
          if (clear([P0[0] + vx * 30, P0[1] + vy * 30], P1)) lay(P0, P1);
        }
      }
  }

  // every avenue once more along its own line (the plateau avenues too), so that where two meet neither steps
  const regrade = () => {
    for (const p of S.paths) {
      if ((p.kind !== 'avenue' && p.kind !== 'triumph') || p.level !== 'ground') continue;
      const sm = samplePath(p),
        q = [];
      for (let i = 0; i < sm.n; i += 3) q.push([sm.x[i], sm.y[i]]);
      q.push([sm.x[sm.n - 1], sm.y[sm.n - 1]]);
      bench(q, 0.066, 13, 30);
    }
  };
  for (let pass = 0; pass < 4; pass++) regrade();

  /* ---------- the via triumphalis and the high bridge ---------- */
  const BX = U(262);
  let yR = 0;
  for (const q of RV) if (q[1] > U(290) && Math.abs(q[0] - BX) < 12) yR = q[1];
  let maxN = 0,
    maxS = 0;
  for (let y = yR; y > yR - 400; y -= 4) maxN = Math.max(maxN, hAt(BX, y));
  for (let y = yR; y < yR + 420; y += 4) maxS = Math.max(maxS, hAt(BX, y));
  const DECK = Math.min(60, maxN - 1, maxS - 1);
  let yN = yR - 60,
    yS = yR + 60;
  while (yN > yR - 400 && hAt(BX, yN) < DECK) yN -= 2;
  while (yS < yR + 420 && hAt(BX, yS) < DECK) yS += 2;
  RM('triumph', [
    [BX, U(142)],
    [BX, FC[1] - FR]
  ]);
  RM('triumph', [
    [BX, yN],
    [BX, FC[1] + FR]
  ]);
  RM('triumph', [
    [BX, yS],
    [BX, U(392)]
  ]);
  RM(
    'avenue',
    [
      [BX, yN],
      [BX, yS]
    ],
    { level: 'flat', h: 8 }
  );
  marks.push({ x: BX, y: yN - 48, t: 'gate', a: 0 }, { x: BX, y: yS + 48, t: 'gate', a: 0 }, mk(262, 200, 'gate', 0));

  /* ---------- rail: the loop at plateau height, the low harbour line ---------- */
  C(
    'rail',
    [
      [184, 160],
      [262, 160],
      [380, 160],
      [428, 160],
      [442, 164],
      [446, 178],
      [446, 262],
      [446, 372],
      [442, 391],
      [426, 396],
      [330, 396],
      [262, 396],
      [192, 396],
      [175, 392],
      [170, 376],
      [170, 300],
      [170, 178],
      [174, 164]
    ],
    { level: 'elev', h: 14, closed: true }
  );
  C(
    'rail',
    [
      [113, 118],
      [113, 142],
      [121, 156],
      [138, 167],
      [141.5, 182],
      [141.5, 204],
      [138, 220],
      [125, 231],
      [116, 242],
      [116, 268],
      [117, 292],
      [124, 307],
      [142, 314.5],
      [178, 316]
    ],
    { level: 'elev', h: 9 }
  );
  S.stations = [
    [262, 160],
    [380, 160],
    [446, 262],
    [330, 396],
    [262, 396],
    [113, 134],
    [141.5, 197]
  ].map(q => ({ x: U(q[0]), y: U(q[1]), cover: 0 }));

  /* ---------- the old core's rings ---------- */
  {
    // round the forum itself: the via's two arms, the avenue from the west and the three lanes all end on this ring
    const fr = [];
    for (let k = 0; k < 24; k++)
      fr.push([FC[0] + Math.cos((k / 24) * 2 * PI) * FR, FC[1] + Math.sin((k / 24) * 2 * PI) * FR]);
    P('avenue', fr, { closed: true }); // an avenue (Nicolas, 16 Dec 2026)
    // the forum is bordered by a walkway, and eight walkways lead in to it from the ring (Nicolas, 16 Dec 2026); the
    // ground between is built on, so the forum is enclosed by buildings and reached on foot
    P(
      'foot',
      FWALK.map(q => [q[0], q[1], 1]),
      { closed: true }
    );
    for (let k = 0; k < 8; k++) {
      const ca = Math.cos((k / 8) * 2 * PI),
        sa = Math.sin((k / 8) * 2 * PI);
      let r = FR;
      while (r > 10 && !pointInPoly(FC[0] + ca * r, FC[1] + sa * r, FWALK)) r -= 1;
      P('foot', [
        [FC[0] + ca * FR, FC[1] + sa * FR, 1],
        [FC[0] + ca * r, FC[1] + sa * r, 1]
      ]);
    }
    const rg = [];
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * 2 * PI + 0.11;
      rg.push([FC[0] + Math.cos(a) * 165, FC[1] + Math.sin(a) * 165]);
    }
    P('street', rg, { closed: true });
  }
  C(
    'street',
    [
      [286, 219],
      [302, 249],
      [286, 272],
      [262, 281],
      [238, 271],
      [221, 254],
      [220.5, 240],
      [222, 228],
      [240, 212],
      [262, 209]
    ],
    { closed: true }
  );
  for (const [sx, sy, a, b] of [
    [1, -1, 286, 219],
    [1, 1, 286, 272],
    [-1, 1, 238, 271]
  ])
    RM('street', [[FC[0] + sx * FR * Math.SQRT1_2, FC[1] + sy * FR * Math.SQRT1_2], M(a, b)]);
  R('crypto', [
    [283.6, 246],
    [302, 249]
  ]);

  /* ---------- streets ---------- */
  const ST = q => R('street', q);
  // north plateau, the west grid and the east grid at their own angles, the diagonal that ends on the via
  ST([
    [209, 138],
    [203, 200]
  ]);
  ST([
    [232, 134],
    [226, 204],
    [222, 228]
  ]);
  R('glassvia', [
    [196, 152],
    [262, 148]
  ]);
  ST([
    [262, 148],
    [395, 140],
    [440, 137]
  ]);
  ST([
    [203, 200],
    [262, 180]
  ]);
  ST([
    [292, 132],
    [298, 206]
  ]);
  ST([
    [318, 132],
    [324, 203]
  ]);
  ST([
    [346, 141],
    [349, 189],
    [324, 203],
    [298, 206],
    [286, 219]
  ]);
  ST([
    [372, 138],
    [378, 180]
  ]);
  R('trench', [
    [297, 193],
    [348.5, 180]
  ]);
  // the foot of the north hills: a street along the villas, from the palace's avenue both ways
  ST([
    [209, 138],
    [232, 134],
    [262, 132],
    [292, 132],
    [318, 132],
    [330, 131.5]
  ]);
  ST([
    [330, 131.5],
    [372, 138],
    [395, 140]
  ]);
  ST([
    [262, 132],
    [262, 142]
  ]);
  // the port and the low ground north of the river
  ST([
    [CA(134), 134],
    [150, 134]
  ]);
  ST([
    [CA(150), 150],
    [150, 150]
  ]);
  ST([
    [124, 120],
    [125, 150]
  ]);
  ST([
    [138, 120],
    [138, 190]
  ]);
  ST([
    [150, 134],
    [150, 150]
  ]);
  ST([
    [124, 120],
    [138, 120]
  ]);
  ST([
    [151.5, 190],
    [153.5, 214],
    [155.5, 239.2]
  ]);
  ST([
    [CA(214), 214],
    [153.5, 214],
    [169, 215]
  ]);
  ST([
    [169, 215],
    [170, 239.8]
  ]);
  // the fan from the river-mouth piazza, south of the river
  ST([
    [CA(268), 268],
    [176, 290],
    [198, 311]
  ]);
  ST([
    [CA(268), 268],
    [140, 304]
  ]);
  ST([
    [CA(302), 302],
    [140, 304],
    [152, 306]
  ]);
  ST([
    [132, 275],
    [136, 326.5]
  ]);
  ST([
    [158, 284],
    [160, 330]
  ]);
  ST([
    [152, 306],
    [159, 306],
    [178, 310]
  ]);
  ST([
    [178, 292],
    [178, 310],
    [172, 335]
  ]);
  // south plateau
  R('crypto', [
    [201.3, 347.8],
    [203.6, 383.9]
  ]);
  R('trench', [
    [230, 341],
    [226.6, 383.7]
  ]);
  ST([
    [296, 337],
    [300, 392]
  ]);
  R('gardenvia', [
    [330, 337],
    [326, 390]
  ]);
  ST([
    [366, 338],
    [370, 388]
  ]);
  ST([
    [186, 348],
    [262, 345]
  ]);
  ST([
    [262, 345],
    [297, 347]
  ]);
  R('gardenvia', [
    [297, 347],
    [400, 348]
  ]);
  ST([
    [190, 384],
    [400, 382]
  ]);
  ST([
    [262, 366],
    [284, 383.2]
  ]);
  ST([
    [400, 348],
    [400, 382]
  ]);
  ST([
    [186, 348],
    [190, 384]
  ]);
  // the south rim: a street from the cavea steps to the via and on to the crypt's head
  ST([
    [230, 341],
    [262, 338],
    [296, 337],
    [330, 337],
    [366, 338]
  ]);
  // the east bank
  ST([
    [372, 250],
    [372, 262],
    [366, 300],
    [362, 320],
    [366, 338]
  ]);
  R('glassvia', [
    [372, 262],
    [413.5, 262]
  ]);
  ST([
    [413.5, 262],
    [458, 258]
  ]);
  ST([
    [366, 300],
    [411.8, 300],
    [458, 296]
  ]);
  ST([
    [372, 250],
    [414, 247]
  ]);
  ST([
    [436, 212],
    [436, 259.8],
    [436, 298],
    [434, 330],
    [410, 340]
  ]);
  // the north-east corner
  ST([
    [400, 139.7],
    [400, 166]
  ]);

  /* ---------- alleys, stairways, escalators, walkways ---------- */
  for (const [kind, F, T] of cross) RM(kind, [F, T]);
  R('alley', [
    [150, 134],
    [209, 138]
  ]);
  R('escal', [
    [150, 150],
    [196, 152]
  ]);
  R('escal', [
    [172, 320],
    [186, 348]
  ]);
  for (const q of [
    [
      [220, 139],
      [215, 196]
    ],
    [
      [305, 139],
      [310, 190]
    ],
    [
      [334, 139.5],
      [336, 184]
    ],
    [
      [360, 141],
      [362, 177]
    ],
    [
      [213, 347],
      [213, 366]
    ],
    [
      [246, 345.5],
      [245, 367]
    ],
    [
      [280, 346],
      [282, 365]
    ],
    [
      [312, 365],
      [313, 382.8]
    ],
    [
      [348, 363],
      [349, 382.5]
    ],
    [
      [384, 364],
      [385, 382.2]
    ],
    [
      [392, 262],
      [391, 300]
    ],
    [
      [131, 134],
      [131.5, 150]
    ],
    [
      [162, 214.5],
      [163, 239.6]
    ],
    [
      [146, 285],
      [147, 305.5]
    ],
    [
      [166, 287],
      [168, 308]
    ]
  ])
    R('alley', q);
  // along the river, offset to one side by off(s) from its middle line, sampled every 8 m
  const SN = [];
  {
    let acc = 0;
    for (let i = 0; i + 1 < RV.length; i++) {
      const dx = RV[i + 1][0] - RV[i][0],
        dy = RV[i + 1][1] - RV[i][1],
        l = Math.hypot(dx, dy);
      for (; acc < l; acc += 8) {
        const t = acc / l;
        SN.push({ x: RV[i][0] + dx * t, y: RV[i][1] + dy * t, nx: -dy / l, ny: dx / l, s: RV[i][2] + acc }); // nx, ny: to the right bank
      }
      acc -= l;
    }
  }
  const along = (side, off) =>
    SN.map(q => {
      const o = off(q.s);
      return [q.x + side * q.nx * o, q.y + side * q.ny * o, q.s, o];
    });
  const inWorld = (x, y, m) => x > m && y > m && x < W - m && y < W - m;
  const runs = (pts, test, kind, minLen) => {
    let cur = [];
    const flush = () => {
      if (cur.length >= 2) {
        let L = 0;
        for (let i = 1; i < cur.length; i++) L += Math.hypot(cur[i][0] - cur[i - 1][0], cur[i][1] - cur[i - 1][1]);
        if (L >= minLen)
          P(
            kind,
            cur.filter((_, i) => i % 4 === 0 || i === cur.length - 1).map(p => [p[0], p[1]])
          );
      }
      cur = [];
    };
    for (const p of pts) {
      if (test(p)) cur.push(p);
      else flush();
    }
    flush();
  };
  const trueOff = p => Math.abs(riverAt(p[0], p[1]).d - p[3]) < 5,
    seaside = (x, y) => x - coast(y);
  for (const side of [1, -1]) {
    // embankments at the water, on the low ground and in the open valley
    runs(
      along(side, s => HW(s)),
      p => inWorld(p[0], p[1], 20) && seaside(p[0], p[1]) > 25 && trueOff(p), // on under the coast avenue's arch
      'quay',
      60
    );
  }
  // the seafront quays (seaQ): pieces between the pocket beaches; each piece knows the beach after it (p.beach, metres)
  {
    const pieces = [];
    let cur = [];
    for (let y = 40; y <= W - 40; y += 8) {
      if (seaQ(y) > 0.999) cur.push([coast(y), y]);
      else {
        if (cur.length > 8) pieces.push(cur);
        cur = [];
      }
    }
    if (cur.length > 8) pieces.push(cur);
    pieces.forEach((q, i) => {
      const nx = pieces[i + 1],
        gap = nx ? nx[0][1] - q[q.length - 1][1] : 0;
      P(
        'quay',
        q.filter((_, k) => k % 2 === 0 || k === q.length - 1),
        Object.assign({ sea: 1 }, gap > 30 && gap < 80 ? { beach: gap } : {})
      );
    });
  }
  // the footbridge over the lower river, on one arch high enough for the boats to pass under (Nicolas, 20 Dec 2026:
  // "let the boat lines follow the entire river"); paths on the hills
  R(
    'foot',
    [
      [154, 239],
      [155, 264]
    ],
    { arch: 5 }
  );
  C('foot', [
    [322, 92],
    [290, 108],
    [262, 132]
  ]);
  C('foot', [
    [250, 428],
    [290, 414],
    [326, 390]
  ]);

  const poly = q => {
    const p = q.map(v => M(v[0], v[1]));
    p.bb = [
      Math.min(...p.map(v => v[0])),
      Math.min(...p.map(v => v[1])),
      Math.max(...p.map(v => v[0])),
      Math.max(...p.map(v => v[1]))
    ];
    return p;
  };
  const inP = (x, y, p) => x >= p.bb[0] && x <= p.bb[2] && y >= p.bb[1] && y <= p.bb[3] && pointInPoly(x, y, p);

  /* ---------- terraces on the slopes, side streets in the districts, and no block without a road ----------
     Nicolas, 15 Dec 2026, on the first build: "too many absolutely gigantic shaded areas with no road bounding them",
     "one long road with endless facade", and the gorge "should be built up, with narrow winding roads (even steps)".
     - Slopes get ladders: terrace roads along the slope, and stairs, stepped alleys and escalators straight up it
       every 80 to 90 m. A terrace runs from one stair to another, so it never ends in nothing.
     - Each district is filled in with two families of straight side streets at its own angle. A side street runs
       through the streets it crosses and stops at a landmark, water, a slope over 30 % along its line, or a strip
       26 m either side of a road running nearly the same way.
     - Whatever is still more than 64 m from every road gets streets of its own (the catch-all families).
     - Every end is put exactly on a road: carried on to the next one, or cut back to the last one crossed.
     - What is then still more than 66 m from every road becomes pine grove (farRoad, used by the zones). */
  let farRoad = () => false;
  {
    const SHAPES = marks
      .filter(m => !['gate', 'shrine', 'obelisk', 'hcol'].includes(m.t))
      .map(m => {
        const sh = markShape(m);
        let r = 0;
        for (const q of sh) r = Math.max(r, Math.hypot(q[0] - m.x, q[1] - m.y));
        return { m, sh, r };
      });
    const onMark = (x, y, pad) => {
      for (const o of SHAPES)
        if (Math.hypot(x - o.m.x, y - o.m.y) < o.r + pad && (pointInPoly(x, y, o.sh) || distToPoly(x, y, o.sh) < pad))
          return true;
      return false;
    };
    // every road so far as straight pieces 8 m long, in 64 m squares
    const SG = 64,
      SNn = Math.ceil(W / SG),
      grid = Array.from({ length: SNn * SNn }, () => []),
      segs = [];
    const addSeg = (ax, ay, bx, by) => {
      const l = Math.hypot(bx - ax, by - ay) || 1,
        g = [ax, ay, bx, by, (bx - ax) / l, (by - ay) / l];
      segs.push(g);
      const n = Math.max(1, Math.ceil(l / 30));
      let last = -1;
      for (let k = 0; k <= n; k++) {
        const c =
          clamp(Math.floor(lerp(ay, by, k / n) / SG), 0, SNn - 1) * SNn +
          clamp(Math.floor(lerp(ax, bx, k / n) / SG), 0, SNn - 1);
        if (c !== last) grid[c].push(g);
        last = c;
      }
    };
    const addPath = p => {
      const sm = samplePath(p);
      for (let i = 0; i + 1 < sm.n; i += 4) {
        const j = Math.min(sm.n - 1, i + 4);
        addSeg(sm.x[i], sm.y[i], sm.x[j], sm.y[j]);
      }
    };
    for (const p of S.paths) if (p.kind !== 'rail' && p.kind !== 'foot' && p.level !== 'flat') addPath(p);
    const alongside = (x, y, ux, uy) => {
      const ci = clamp(Math.floor(x / SG), 0, SNn - 1),
        cj = clamp(Math.floor(y / SG), 0, SNn - 1);
      for (let b = Math.max(0, cj - 1); b <= Math.min(SNn - 1, cj + 1); b++)
        for (let a = Math.max(0, ci - 1); a <= Math.min(SNn - 1, ci + 1); a++)
          for (const g of grid[b * SNn + a])
            if (Math.abs(g[4] * ux + g[5] * uy) > 0.9 && distSeg(x, y, g[0], g[1], g[2], g[3]) < 26) return true;
      return false;
    };
    let cands = [];
    /* A line of a ladder cut where it would cross the river (Nicolas, 19 Dec 2026: "I do not want these roads to go
       over the river like this"). The escarpment's outline runs over the water where the river leaves the gorge, so
       its terraces and stairs, laid along it, crossed the river on long skewed decks. pts: [x, y] in order. Returns
       the dry runs. Points on the embankment's paving (within QUAY_CAP of the water's edge) are left out, and an end
       cut at the water is carried on to the paving's landward edge, where the ground is level at the quay's height
       (nearer the edge its last metres ran down the bank); it is recorded as cutA or cutB with its bank. A line that
       never touches the water comes back as it was. */
    const dryRuns = pts => {
      const rv = q => riverAt(q[0], q[1]),
        wet = q => {
          const r = rv(q);
          return r.d < HW(r.s);
        },
        onQuay = q => {
          const r = rv(q);
          return r.d < HW(r.s) + QUAY_CAP;
        };
      if (!pts.some(wet)) return [{ pts }];
      // the point between a (dry) and b (wet) at the embankment's edge
      const bank = (a, b) => {
        let lo = 0,
          hi = 1;
        for (let k = 0; k < 24; k++) {
          const t = (lo + hi) / 2,
            q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)],
            r = rv(q);
          if (r.d >= HW(r.s) + QUAY_CAP) lo = t;
          else hi = t;
        }
        const q = [lerp(a[0], b[0], lo), lerp(a[1], b[1], lo)];
        return Object.assign(q, { side: rv(q).side });
      };
      const out = [];
      let cur = [],
        wetBefore = null;
      const close = wetAfter => {
        if (wetBefore) while (cur.length > 1 && onQuay(cur[0])) cur.shift();
        if (wetAfter) while (cur.length > 1 && onQuay(cur[cur.length - 1])) cur.pop();
        const run = { pts: cur };
        if (wetBefore && cur.length) cur.unshift((run.cutA = bank(cur[0], wetBefore)));
        if (wetAfter && cur.length) cur.push((run.cutB = bank(cur[cur.length - 1], wetAfter)));
        let L = 0;
        for (let i = 1; i < cur.length; i++) L += Math.hypot(cur[i][0] - cur[i - 1][0], cur[i][1] - cur[i - 1][1]);
        if (cur.length >= 2 && L >= 30) out.push(run);
        cur = [];
      };
      for (let i = 0; i < pts.length; i++) {
        if (wet(pts[i])) {
          if (cur.length) close(pts[i]);
          wetBefore = pts[i];
        } else {
          cur.push(pts[i]);
          if (cur.length === 1 && !(i > 0 && wet(pts[i - 1]))) wetBefore = null;
        }
      }
      if (cur.length) close(null);
      return out;
    };
    const bankEnds = []; // [kind, cut end] of every ladder terrace cut at the river
    /* A ladder on a slope. smp: places along the slope's foot, each with the direction up the slope (nx, ny), the
       slope's run w, ok (the slope is there and simple) and skip (no stair here). */
    const ladder = (smp, fracs, kinds, crossKinds, every) => {
      for (let a = 0; a < smp.length; a++) {
        if (!smp[a].ok) continue;
        let b = a;
        while (b + 1 < smp.length && smp[b + 1].ok) b++;
        const xs = [];
        for (let i = a + (every >> 1); i <= b - 2; i += every) xs.push(i);
        if (xs.length >= 2) {
          fracs.forEach((f, fi) => {
            const pts = [];
            for (let i = xs[0]; i <= xs[xs.length - 1]; i++) {
              const q = smp[i];
              pts.push([q.x + q.nx * q.w * f, q.y + q.ny * q.w * f]);
            }
            for (const run of dryRuns(pts)) {
              const q = run.pts;
              addPath(
                P(
                  kinds[fi],
                  q.filter((_, i) => i % 4 === 0 || i === q.length - 1)
                )
              );
              for (const e of [run.cutA, run.cutB]) if (e) bankEnds.push([kinds[fi], e]);
            }
          });
          xs.forEach((i, k) => {
            const q = smp[i];
            if (q.skip) return;
            const a = [q.x - q.nx * 6, q.y - q.ny * 6],
              L = q.w + 20,
              line = [];
            for (let t = 0; t < L; t += 4) line.push([a[0] + q.nx * t, a[1] + q.ny * t]);
            line.push([a[0] + q.nx * L, a[1] + q.ny * L]);
            for (const run of dryRuns(line))
              cands.push({
                a: run.pts === line ? a : run.pts[0],
                b: run.pts === line ? [q.x + q.nx * (q.w + 14), q.y + q.ny * (q.w + 14)] : run.pts[run.pts.length - 1],
                ux: q.nx,
                uy: q.ny,
                live: true,
                kind: crossKinds[k % crossKinds.length],
                ext: 260
              });
          });
        }
        a = b;
      }
    };
    // the gorge's two walls
    for (const side of [1, -1])
      ladder(
        SN.map(q => {
          const base = HW(q.s) + QW(q.s),
            w = SL(q.s, side),
            x = q.x + side * q.nx * base,
            y = q.y + side * q.ny * base;
          return {
            x,
            y,
            nx: side * q.nx,
            ny: side * q.ny,
            w,
            ok: gorgeF(q.s) > 0.5 && Math.abs(riverAt(x + side * q.nx * w, y + side * q.ny * w).d - base - w) < 6,
            skip: Math.abs(x - BX) < 45
          };
        }),
        [0.3, 0.63],
        ['alley', 'street'],
        ['alley', 'gstair', 'alley', 'alley', 'escal', 'alley'],
        10
      );
    // the escarpment above the low ground (not where an avenue zigzags up it)
    {
      const E = LOWP.slice(1, 14),
        smp = [];
      const nrm = (a, b) => {
        let nx = b[1] - a[1],
          ny = a[0] - b[0];
        const l = Math.hypot(nx, ny) || 1;
        nx /= l;
        ny /= l;
        return pointInPoly((a[0] + b[0]) / 2 + nx * 6, (a[1] + b[1]) / 2 + ny * 6, LOWP) ? [-nx, -ny] : [nx, ny];
      };
      const push = (x, y, n) => {
        const w = escW(y),
          tx = x + n[0] * w,
          ty = y + n[1] * w;
        let ok = !pointInPoly(tx, ty, LOWP) && Math.abs(distToPoly(tx, ty, LOWP) - w) < 6;
        for (const c of CLIMBS) if (distSeg(x, y, c.F[0], c.F[1], c.T[0], c.T[1]) < c.c + 20) ok = false;
        smp.push({ x, y, nx: n[0], ny: n[1], w, ok, skip: false });
      };
      for (let i = 0; i + 1 < E.length; i++) {
        const a = E[i],
          b = E[i + 1],
          n = nrm(a, b),
          m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8));
        for (let k = 0; k < m; k++) push(lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m), n);
        if (i + 2 < E.length) {
          // round a corner the terraces fan out
          const n2 = nrm(b, E[i + 2]);
          for (let k = 1; k < 5; k++) {
            const vx = lerp(n[0], n2[0], k / 5),
              vy = lerp(n[1], n2[1], k / 5),
              vl = Math.hypot(vx, vy) || 1;
            push(b[0], b[1], [vx / vl, vy / vl]);
          }
        }
      }
      ladder(smp, [0.36, 0.7], ['street', 'alley'], ['alley', 'alley', 'gstair'], 11);
    }
    /* Where a terrace street was cut at the river on both banks, one stone bridge takes its place, square to the river
       halfway between the two cut ends, from embankment to embankment (Nicolas, 19 Dec 2026, option B of
       docs/road-fixes/1-river-crossings.png). On the ground it is raised over the water and stands on Rome's arcades
       (roads.js), so it has piers and arches like the other low crossings. */
    {
      const ends = bankEnds.filter(e => e[0] === 'street').map(e => e[1]),
        L = ends.filter(e => e.side < 0),
        Rb = ends.filter(e => e.side > 0);
      for (const a of L) {
        let b = null;
        for (const c of Rb)
          if (!b || Math.hypot(c[0] - a[0], c[1] - a[1]) < Math.hypot(b[0] - a[0], b[1] - a[1])) b = c;
        if (!b || Math.hypot(b[0] - a[0], b[1] - a[1]) > 400) continue;
        const sm = (riverAt(a[0], a[1]).s + riverAt(b[0], b[1]).s) / 2;
        let i = 0;
        while (i + 2 < RV.length && RV[i + 1][2] < sm) i++;
        const t = clamp((sm - RV[i][2]) / (RV[i + 1][2] - RV[i][2] || 1), 0, 1),
          dx = RV[i + 1][0] - RV[i][0],
          dy = RV[i + 1][1] - RV[i][1],
          l = Math.hypot(dx, dy) || 1,
          cx = RV[i][0] + dx * t,
          cy = RV[i][1] + dy * t,
          nx = -dy / l,
          ny = dx / l,
          hw = HW(sm) + QUAY_CAP; // its ends on the embankment's paving, on level ground
        addPath(
          P(
            'street',
            [
              [cx - nx * hw, cy - ny * hw, 1],
              [cx + nx * hw, cy + ny * hw, 1]
            ],
            { stone: 1 }
          )
        );
      }
    }
    // where a straight street may run
    const free = (x, y, ux, uy) => {
      if (!inWorld(x, y, 30)) return false;
      if (hAt(x, y) < 1.5 || seaside(x, y) < 70 || Math.hypot(x - MEGA[0], y - MEGA[1]) < MR + 60) return false;
      if (Math.abs(hAt(x + ux * 8, y + uy * 8) - hAt(x - ux * 8, y - uy * 8)) > 0.3 * 16) return false;
      const r = RF(x, y);
      if (r.d < (gorgeF(r.s) > 0.3 ? RIM(r.s, r.side) + 10 : HW(r.s) + 30)) return false;
      return !onMark(x, y, 12) && !alongside(x, y, ux, uy);
    };
    // two families of lines over a box, kept where test holds
    /* Two families of lines over a box, kept where test holds. The lines are close (0.62 of the spacing given: blocks
       40 to 50 m across, so courtyards stay small), every other one is an alley, and each line is turned a little
       off its family's angle, so the grid is tight and not quite regular. */
    const families = (bb, ang, su, sv, salt, test, ext) => {
      const ox = (bb[0] + bb[2]) / 2,
        oy = (bb[1] + bb[3]) / 2,
        Rr = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + 20,
        ca = Math.cos(ang),
        sa = Math.sin(ang);
      for (const fam of [0, 1]) {
        const nx = fam ? ca : -sa,
          ny = fam ? sa : ca,
          sp = (fam ? su : sv) * 0.62,
          off = sp * (0.25 + 0.5 * hash2(salt * 7 + fam, 31));
        for (let k = -Math.ceil(Rr / sp); k <= Math.ceil(Rr / sp); k++) {
          const c = off + k * sp,
            aj = ang + (fam ? Math.PI / 2 : 0) + (hash2(k * 13 + salt, 57 + fam) - 0.5) * 0.06,
            ux = Math.cos(aj),
            uy = Math.sin(aj),
            kind = (k & 1) === 0 ? 'street' : 'alley';
          let a = null,
            b = null,
            steep = 0;
          for (let t = -Rr; t <= Rr + 8; t += 8) {
            const x = ox + nx * c + ux * t,
              y = oy + ny * c + uy * t,
              ok = t <= Rr && test(x, y) && free(x, y, ux, uy);
            if (ok) {
              if (!a) {
                a = [x, y];
                steep = 0;
              }
              b = [x, y];
              // a line that has to take a slope over 12 % for a quarter of its length becomes a stepped alley (settle)
              if (Math.abs(hAt(x + ux * 8, y + uy * 8) - hAt(x - ux * 8, y - uy * 8)) > 0.12 * 16) steep += 8;
            } else if (a) {
              if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= 24)
                cands.push({ a, b, ux, uy, live: true, kind, ext, steep });
              a = null;
            }
          }
        }
      }
    };
    const DIST = [
      // outline (sketch units), angle of the first family, spacing across the first family and across the second
      [
        [
          [192, 132],
          [262, 132],
          [262, 208],
          [206, 204],
          [190, 178]
        ],
        0.09,
        92,
        78
      ],
      [
        [
          [262, 132],
          [398, 132],
          [440, 134],
          [440, 163],
          [400, 166],
          [352, 186],
          [349, 189],
          [324, 203],
          [298, 206],
          [262, 208]
        ],
        -0.07,
        96,
        80
      ],
      [
        [
          [262, 209],
          [286, 219],
          [302, 249],
          [286, 272],
          [262, 281],
          [238, 271],
          [221, 254],
          [222, 228],
          [240, 212]
        ],
        0.42,
        74,
        74
      ],
      [
        [
          [104, 116],
          [152, 116],
          [152, 162],
          [104, 162]
        ],
        0.02,
        78,
        70
      ],
      [
        [
          [128, 190],
          [152, 190],
          [178, 240],
          [128, 240]
        ],
        0.04,
        84,
        72
      ],
      [
        [
          [104, 264],
          [190, 268],
          [204, 305],
          [198, 326],
          [172, 338],
          [104, 330]
        ],
        0.31,
        88,
        76
      ],
      [
        [
          [184, 338],
          [404, 336],
          [412, 366],
          [404, 393],
          [180, 393],
          [178, 366]
        ],
        -0.01,
        92,
        74
      ],
      [
        [
          [352, 246],
          [414, 247],
          [458, 212],
          [458, 332],
          [410, 340],
          [366, 338],
          [345, 300]
        ],
        0.05,
        90,
        78
      ],
      [
        [
          [152, 104],
          [190, 110],
          [190, 174],
          [152, 186]
        ],
        0,
        80,
        80
      ],
      [
        [
          [172, 206],
          [216, 206],
          [220, 262],
          [186, 262]
        ],
        0,
        80,
        80
      ],
      [
        [
          [380, 212],
          [458, 212],
          [458, 246],
          [372, 248]
        ],
        0.02,
        90,
        70
      ],
      [
        [
          [398, 166],
          [446, 164],
          [446, 190],
          [398, 190]
        ],
        0.02,
        90,
        60
      ],
      [
        [
          [108, 330],
          [160, 334],
          [200, 330],
          [210, 345],
          [182, 366],
          [176, 392],
          [108, 392],
          [104, 356]
        ],
        -0.27,
        90,
        76
      ],
      [
        [
          [404, 336],
          [446, 334],
          [446, 393],
          [404, 393]
        ],
        -0.01,
        92,
        74
      ]
    ];
    DIST.forEach(([out, ang, su, sv], di) => {
      const D = poly(out);
      families(D.bb, ang, su, sv, di, (x, y) => inP(x, y, D), 260);
    });
    // where the line through a candidate meets a piece [ax, ay, bx, by]: metres along it from its first end
    const hit = (c, ax, ay, bx, by) => {
      const rx = bx - ax,
        ry = by - ay,
        den = c.ux * ry - c.uy * rx;
      if (Math.abs(den) < 1e-6) return null;
      const t = ((ax - c.a[0]) * ry - (ay - c.a[1]) * rx) / den,
        u = ((ax - c.a[0]) * c.uy - (ay - c.a[1]) * c.ux) / den;
      return u >= -0.001 && u <= 1.001 ? t : null;
    };
    /* May a road run on from (x0, y0) for len metres along (ux, uy)? -1 if not (water, a landmark, the pines, the
       megastructure, a road alongside), else the share of it steeper than 12 %. */
    const reach = (x0, y0, ux, uy, len) => {
      let steep = 0,
        n = 0;
      for (let t = 4; t < len - 3; t += 6) {
        const x = x0 + ux * t,
          y = y0 + uy * t;
        if (!inWorld(x, y, 20) || hAt(x, y) < -2 || seaside(x, y) < 40) return -1;
        const r = RF(x, y);
        if (r.d < HW(r.s) - 1 || Math.hypot(x - MEGA[0], y - MEGA[1]) < MR + 40 || onMark(x, y, 6)) return -1;
        if (RISE(x, y) > 150 && !HILLM[clamp(Math.round(y / HC), 0, HN) * HV + clamp(Math.round(x / HC), 0, HN)])
          return -1;
        if (t > 30 && t < len - 30 && alongside(x, y, ux, uy)) return -1;
        const g = Math.abs(hAt(x + ux * 6, y + uy * 6) - hAt(x - ux * 6, y - uy * 6)) / 12;
        if (g > 0.6) return -1;
        if (g > 0.12) steep++;
        n++;
      }
      return n ? steep / n : 0;
    };
    /* No road on top of another. Two lines of one family are turned a little against each other, so far from the
       middle of their box they close in and cross at a very small angle, and a stair straight up a slope can lie
       along a side street: the two then ran in each other's corridor for 50 to 300 m. (Neither is a crossing the
       engine can make a place of: it held the newer one at one height all the way, on a slope, or let the two lie
       side by side at two heights.) So of a line that is about to be laid, every stretch of more than 24 m that runs
       within SIDE metres of a road already there, the same way to within 8 degrees, is left out. Either side of it
       the line is cut back to the last road it crosses; where it crosses none, it may run on for up to 30 m until it
       lies on the road it closes in on (within its carriageway) and end there. What is left shorter than 30 m, or
       would end on nothing, is dropped.
       Returns the pieces to lay, as [from, to] in metres along the line. */
    const SIDE = 9,
      onLine = (c, t) => [c.a[0] + c.ux * t, c.a[1] + c.uy * t];
    const clearOf = (c, len) => {
      const iv = [],
        cross = [],
        seen = new Set(),
        m = Math.max(1, Math.ceil(len / 30));
      for (let k = 0; k <= m; k++) {
        const q = onLine(c, (len * k) / m),
          ci = clamp(Math.floor(q[0] / SG), 0, SNn - 1),
          cj = clamp(Math.floor(q[1] / SG), 0, SNn - 1);
        for (let b = Math.max(0, cj - 1); b <= Math.min(SNn - 1, cj + 1); b++)
          for (let a = Math.max(0, ci - 1); a <= Math.min(SNn - 1, ci + 1); a++)
            for (const g of grid[b * SNn + a]) {
              if (seen.has(g)) continue;
              seen.add(g);
              const dot = Math.abs(g[4] * c.ux + g[5] * c.uy);
              if (dot < 0.94) {
                const t = hit(c, g[0], g[1], g[2], g[3]);
                if (t !== null && t > -1 && t < len + 1) cross.push(t);
              }
              if (dot < 0.99) continue;
              // the piece of road in the line's own frame: t along it, v to its side
              let t0 = (g[0] - c.a[0]) * c.ux + (g[1] - c.a[1]) * c.uy,
                t1 = (g[2] - c.a[0]) * c.ux + (g[3] - c.a[1]) * c.uy,
                v0 = Math.abs((g[0] - c.a[0]) * c.uy - (g[1] - c.a[1]) * c.ux),
                v1 = Math.abs((g[2] - c.a[0]) * c.uy - (g[3] - c.a[1]) * c.ux);
              if (t0 > t1) [t0, t1, v0, v1] = [t1, t0, v1, v0];
              if (t1 < 0 || t0 > len || Math.max(v0, v1) > SIDE) continue;
              iv.push([t0, t1, Math.min(v0, v1) < 2.5]);
            }
      }
      if (!iv.length) return [[0, len]];
      // the lines of this round that are still to be laid cross it too
      for (const o of cands)
        if (o !== c && o.live && !o.laid && Math.abs(o.ux * c.ux + o.uy * c.uy) < 0.94) {
          const t = hit(c, o.a[0], o.a[1], o.b[0], o.b[1]);
          if (t !== null && t > -1 && t < len + 1) cross.push(t);
        }
      iv.sort((p, q) => p[0] - q[0]);
      // stretches alongside (gaps of under 10 m closed), each with where the line first and last lies on the road
      const runs = [];
      for (const [t0, t1, on] of iv) {
        let r = runs[runs.length - 1];
        if (r && t0 <= r[1] + 10) r[1] = Math.max(r[1], t1);
        else runs.push((r = [t0, t1, null, null]));
        if (on) {
          if (r[2] === null) r[2] = t0;
          r[3] = Math.max(r[3] === null ? t1 : r[3], t1);
        }
      }
      const out = [];
      let from = 0;
      for (const r of runs) {
        const a = Math.max(0, r[0]),
          b = Math.min(len, r[1]);
        if (b - a < 24) continue;
        // an end of the line that lies in the stretch stays where it is: there the line starts or ends on that road
        if (a > 1) {
          let to = null;
          for (const t of cross) if (t >= from + 30 && t <= a + 1 && (to === null || t > to)) to = t;
          if (to === null && r[2] !== null && r[2] - from >= 30 && r[2] - a < 30) to = clamp(r[2], a, b);
          if (to !== null) out.push([from, to]);
        }
        from = len;
        if (b < len - 1) {
          for (const t of cross) if (t >= b - 1 && t <= len - 30 && t < from) from = t;
          if (from === len && r[3] !== null && b - r[3] < 30) from = clamp(r[3], a, b);
        }
      }
      if (len - from >= 30) out.push([from, len]);
      return out;
    };
    /* Put every candidate's ends on a road: each end runs on to the next road ahead (up to its ext, and only where
       reach allows), or is cut back to the last road it crossed. What is left too short is dropped. A street that
       had to take a steep slope to get there becomes a stepped alley. */
    const settle = () => {
      for (let pass = 0; pass < 3; pass++)
        for (const c of cands) {
          if (!c.live) continue;
          const L = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]),
            E = c.ext,
            ts = [];
          const x0 = Math.min(c.a[0], c.b[0]) - E - 8,
            x1 = Math.max(c.a[0], c.b[0]) + E + 8,
            y0 = Math.min(c.a[1], c.b[1]) - E - 8,
            y1 = Math.max(c.a[1], c.b[1]) + E + 8;
          for (const g of segs) {
            if (
              Math.max(g[0], g[2]) < x0 ||
              Math.min(g[0], g[2]) > x1 ||
              Math.max(g[1], g[3]) < y0 ||
              Math.min(g[1], g[3]) > y1
            )
              continue;
            const t = hit(c, g[0], g[1], g[2], g[3]);
            if (t !== null) ts.push(t);
          }
          for (const o of cands) {
            if (o === c || !o.live) continue;
            const t = hit(c, o.a[0], o.a[1], o.b[0], o.b[1]);
            if (t !== null) ts.push(t);
            /* Another piece of the same line (a line broken where it may not run gives several candidates): its ends
               are places to stop at too, so the two meet end to end. A line through them is no crossing, so each
               used to run on through the gap and through the other, to the next road beyond: two roads on top of
               each other for up to 150 m, which the junctions then held at one height on a slope. */
            if (Math.abs(c.ux * o.uy - c.uy * o.ux) < 0.02)
              for (const e of [o.a, o.b])
                if (Math.abs((e[0] - c.a[0]) * c.uy - (e[1] - c.a[1]) * c.ux) < 1.5)
                  ts.push((e[0] - c.a[0]) * c.ux + (e[1] - c.a[1]) * c.uy);
          }
          const pick = fwd => {
            let best = null;
            for (const t of ts) {
              const o = fwd ? t - L : -t;
              if (o >= -6 && o <= E && (best === null || o < best)) best = o;
            }
            if (best !== null && best > 6) {
              const e = fwd ? c.b : c.a,
                sg = fwd ? 1 : -1,
                sh = reach(e[0], e[1], c.ux * sg, c.uy * sg, best);
              if (sh < 0) best = null;
              else c.steep = (c.steep || 0) + sh * best;
            }
            if (best === null)
              for (const t of ts) {
                const o = fwd ? t - L : -t;
                if (o < -6 && o > 30 - L && (best === null || o > best)) best = o;
              }
            return best;
          };
          const ob = pick(true),
            oa = pick(false);
          if (oa === null || ob === null || L + oa + ob < 30) {
            c.live = false;
            continue;
          }
          const A = [c.a[0] - c.ux * oa, c.a[1] - c.uy * oa],
            B = [c.b[0] + c.ux * ob, c.b[1] + c.uy * ob];
          c.a = A;
          c.b = B;
        }
      let n = 0;
      for (const c of cands)
        if (c.live) {
          const len = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]),
            kind = c.kind === 'street' && (c.steep || 0) > 0.25 * len ? 'alley' : c.kind;
          const pcs = clearOf(c, len);
          c.laid = true;
          for (const [t0, t1] of pcs) {
            addPath(RM(kind, [t0 > 0 ? onLine(c, t0) : c.a, t1 < len ? onLine(c, t1) : c.b]));
            n++;
          }
        }
      cands = [];
      return n;
    };
    // which 8 m squares have a road within rad metres
    const nearRoad = rad => {
      const m = new Uint8Array(HV * HV);
      for (const g of segs) {
        const i0 = Math.max(0, Math.floor((Math.min(g[0], g[2]) - rad) / HC)),
          i1 = Math.min(HN, Math.ceil((Math.max(g[0], g[2]) + rad) / HC)),
          j0 = Math.max(0, Math.floor((Math.min(g[1], g[3]) - rad) / HC)),
          j1 = Math.min(HN, Math.ceil((Math.max(g[1], g[3]) + rad) / HC));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++)
            if (!m[j * HV + i] && distSeg(i * HC, j * HC, g[0], g[1], g[2], g[3]) < rad) m[j * HV + i] = 1;
      }
      return m;
    };
    const at = (m, x, y) => m[clamp(Math.round(y / HC), 0, HN) * HV + clamp(Math.round(x / HC), 0, HN)];
    const nSide = settle();
    // the catch-all: streets for whatever buildable ground is still far from every road, in seven passes at different
    // angles and with a shrinking idea of far (42 m down to 32 m), so a block about 80 m across or more gets cut
    let nGap = 0;
    for (const [ang, salt, far] of [
      [0.13, 91, 42],
      [-0.31, 92, 42],
      [0.62, 93, 36],
      [0.0, 94, 34],
      [0.4, 95, 34],
      [-0.6, 96, 32],
      [0.85, 97, 32]
    ]) {
      const N1 = nearRoad(far);
      families([0, 0, W, W], ang, 86, 78, salt, (x, y) => !at(N1, x, y) && RISE(x, y) < 150, 260);
      nGap += settle();
    }
    // long blocks: any ordinary block still more than 115 m long gets alleys across it about every 75 m (twice, so a
    // block that is long both ways is cut both ways). The catch-all cannot do this: a long thin block has no middle
    // far enough from a road for a line to start in.
    const buildable = (x, y) => {
      if (hAt(x, y) < 1.5 || seaside(x, y) < 70 || RISE(x, y) > 150) return false;
      if (Math.hypot(x - MEGA[0], y - MEGA[1]) < MR + 60 || Math.hypot(x - FC[0], y - FC[1]) < FR + 12) return false;
      const r = RF(x, y);
      return r.d > HW(r.s) + 12 && !onMark(x, y, 10);
    };
    for (let pass = 0; pass < 2; pass++) {
      for (const c of longBlockCuts(buildable))
        cands.push({ a: c.a, b: c.b, ux: c.ux, uy: c.uy, live: true, kind: 'alley', ext: 34 });
      nGap += settle();
    }
    const N2 = nearRoad(66);
    farRoad = (x, y) => !at(N2, x, y);
    /* The fishbone's ends, now that every road exists (16 Dec 2026).
       - A spine's foot stood 10 to 27 m short of the next cross street, a dead end pointing into the city: it runs on
         along its own line to the first road it meets (up to 70 m, and only where reach allows).
       - A rib or spine whose far end has no other road within 10 m is a dead end (dead): the zones stop the insulae at
         its tip, so that it ends in the pines and not against a last house. */
    const sms = S.paths.map(p => (p.kind === 'rail' ? null : samplePath(p)));
    showcaseCity3.spineFeet = [];
    for (const f of FISHSEG) {
      if (f.spine) {
        // its foot: on a road already (leave it), else on to the first road ahead if that is near, else back to the last
        // road the spine crossed (the stub below that crossing goes)
        const c = { a: f.a, ux: -f.ux, uy: -f.uy },
          k = { a: f.a, ux: f.ux, uy: f.uy };
        let on = 1e9,
          fwd = null,
          back = null;
        S.paths.forEach((q, j) => {
          if (q === f.p || !sms[j]) return;
          const sq = sms[j];
          for (let a = 0; a < sq.n; a++) on = Math.min(on, Math.hypot(sq.x[a] - f.a[0], sq.y[a] - f.a[1]));
        });
        for (const g of segs) {
          if (Math.min(Math.hypot(g[0] - f.a[0], g[1] - f.a[1]), Math.hypot(g[2] - f.a[0], g[3] - f.a[1])) > 90)
            continue;
          const t = hit(c, g[0], g[1], g[2], g[3]),
            u = hit(k, g[0], g[1], g[2], g[3]);
          if (t !== null && t > 0.5 && t <= 70 && (fwd === null || t < fwd)) fwd = t;
          if (u !== null && u > 0.5 && u <= 70 && (back === null || u < back)) back = u;
        }
        if (fwd !== null && reach(f.a[0], f.a[1], c.ux, c.uy, fwd) < 0) fwd = null;
        const move = on < 3 ? 0 : fwd !== null && (fwd <= 30 || back === null) ? -fwd : back !== null ? back : 0;
        showcaseCity3.spineFeet.push([
          Math.round(f.a[0]),
          Math.round(f.a[1]),
          +on.toFixed(1),
          fwd && +fwd.toFixed(1),
          back && +back.toFixed(1),
          +move.toFixed(1)
        ]);
        if (move) {
          f.p.pts[0].x = f.a[0] + f.ux * move;
          f.p.pts[0].y = f.a[1] + f.uy * move;
          touchPath(f.p);
        }
      }
      // its far end: the nearest other road. Within 10 m it is as good as joined; a rib 10 to 16 m short of one (two
      // ribs of neighbouring spines nearly meeting) runs on to it; anything else ends in the pines
      let d = 1e9,
        near = null;
      for (const q of S.paths) {
        if (q === f.p || q.kind === 'rail') continue;
        const sq = samplePath(q);
        for (let a = 0; a < sq.n; a++) {
          const dd = Math.hypot(sq.x[a] - f.b[0], sq.y[a] - f.b[1]);
          if (dd < d) {
            d = dd;
            near = [sq.x[a], sq.y[a]];
          }
        }
      }
      if (!f.spine && d > 10 && d <= 16) {
        f.b = near;
        f.len = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
        f.ux = (f.b[0] - f.a[0]) / f.len;
        f.uy = (f.b[1] - f.a[1]) / f.len;
        f.p.pts[1].x = near[0];
        f.p.pts[1].y = near[1];
        touchPath(f.p);
        d = 0;
      }
      f.dead = d > 10;
    }
    showcaseCity3.sideStreets = [nSide, nGap];
  }

  /* ---------- streets give way to landmarks ----------
     Nicolas, 17 Dec 2026: "adjust streets for landmarks". The street plan and the side streets ran through some of them.
     A street bends round a landmark where cutting it would leave one very large block, and is cut where the streets
     around already close the block. Gates and the fountains' forecourts are meant to be walked over and stay. */
  {
    const mark = (t, x) => marks.find(m => m.t === t && Math.abs(m.x - x) < 30),
      // the road of a kind that passes nearest to a place
      road = (kind, x, y) => {
        let best = null,
          bd = 25;
        for (const p of S.paths) {
          if (p.kind !== kind) continue;
          const sm = samplePath(p);
          for (let i = 0; i < sm.n; i++) {
            const d = Math.hypot(sm.x[i] - x, sm.y[i] - y);
            if (d < bd) {
              bd = d;
              best = p;
            }
          }
        }
        return best;
      },
      half = p => KINDS[p.kind].road / 2 + KINDS[p.kind].walk,
      near = (p, x, y) => {
        const sm = samplePath(p);
        let b = 0,
          bd = 1e9;
        for (let i = 0; i < sm.n; i++) {
          const d = Math.hypot(sm.x[i] - x, sm.y[i] - y);
          if (d < bd) {
            bd = d;
            b = i;
          }
        }
        return { i: b, d: bd, x: sm.x[b], y: sm.y[b] };
      },
      // where two roads come closest, as a sample of p
      cross = (p, q) => {
        const sm = samplePath(p);
        let b = null;
        for (let i = 0; i < sm.n; i++) {
          const c = near(q, sm.x[i], sm.y[i]);
          if (!b || c.d < b.d) b = { i, d: c.d, x: c.x, y: c.y };
        }
        return b;
      },
      // the path's own points before and after sample i
      parts = (p, i0, i1) => {
        const at = p.pts.map(q => near(p, q.x, q.y).i);
        return [p.pts.filter((_, k) => at[k] < i0), p.pts.filter((_, k) => at[k] > i1)];
      },
      set = (p, pts) => {
        p.pts = pts;
        touchPath(p);
      },
      blocked = (m, sh, x, y, pad) => pointInPoly(x, y, sh) || distToPoly(x, y, sh) < pad;
    // round the landmark m on the side [sx, sy]
    const bend = (p, m, sx, sy) => {
      const sh = markShape(m),
        pad = half(p) + 2.5,
        sm = samplePath(p);
      let i0 = -1,
        i1 = -1;
      for (let i = 0; i < sm.n; i++)
        if (blocked(m, sh, sm.x[i], sm.y[i], pad)) {
          if (i0 < 0) i0 = i;
          i1 = i;
        }
      if (i0 < 0) return;
      const cx = sh.reduce((t, q) => t + q[0], 0) / sh.length,
        cy = sh.reduce((t, q) => t + q[1], 0) / sh.length,
        ring = a => {
          let r = 2;
          while (r < 160 && blocked(m, sh, cx + Math.cos(a) * r, cy + Math.sin(a) * r, pad + 1)) r += 0.5;
          return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, c: 0 };
        },
        a0 = Math.atan2(sm.y[i0] - cy, sm.x[i0] - cx),
        turn = (((Math.atan2(sm.y[i1] - cy, sm.x[i1] - cx) - a0) % (2 * PI)) + 2 * PI) % (2 * PI),
        mid = a0 + turn / 2,
        da = Math.cos(mid) * sx + Math.sin(mid) * sy > 0 ? turn : turn - 2 * PI,
        n = Math.max(2, Math.ceil(Math.abs(da) / 0.3)),
        arc = [];
      for (let k = i0 ? 1 : 0; k <= n - (i1 < sm.n - 1 ? 1 : 0); k++) arc.push(ring(a0 + (da * k) / n));
      const run = 14; // the bend starts this far before the landmark
      let j0 = i0,
        j1 = i1;
      while (j0 > 0 && sm.s[i0] - sm.s[j0] < run) j0--;
      while (j1 < sm.n - 1 && sm.s[j1] - sm.s[i1] < run) j1++;
      const [pre, post] = parts(p, j0, j1);
      if (i0) pre.push({ x: sm.x[j0], y: sm.y[j0], c: 1 });
      if (i1 < sm.n - 1) post.unshift({ x: sm.x[j1], y: sm.y[j1], c: 1 });
      set(p, pre.concat(arc, post));
    };
    // p ends on the road q: what lies past it on the side of (x, y) goes
    const endAt = (p, q, x, y) => {
      const c = cross(p, q),
        far = near(p, x, y).i,
        [pre, post] = parts(p, c.i, c.i),
        e = { x: c.x, y: c.y, c: 1 };
      set(p, far > c.i ? [...pre, e] : [e, ...post]);
    };
    // p goes from the road a to the road b no more
    const gap = (p, a, b) => {
      const ca = cross(p, a),
        cb = cross(p, b),
        [lo, hi] = ca.i < cb.i ? [ca, cb] : [cb, ca],
        pre = parts(p, lo.i, lo.i)[0],
        post = parts(p, hi.i, hi.i)[1],
        kind = p.kind;
      const q0 = [...pre, { x: lo.x, y: lo.y, c: 1 }],
        q1 = [{ x: hi.x, y: hi.y, c: 1 }, ...post],
        len = q => q.reduce((t, v, i) => (i ? t + Math.hypot(v.x - q[i - 1].x, v.y - q[i - 1].y) : 0), 0);
      const keep = [q0, q1].filter(q => q.length > 1 && len(q) > 12);
      if (!keep.length) return S.paths.splice(S.paths.indexOf(p), 1);
      set(p, keep[0]);
      if (keep[1])
        P(
          kind,
          keep[1].map(q => [q.x, q.y, q.c])
        );
    };
    // an end that lay inside a landmark goes on to the road that now passes it
    const rejoin = (p, m, q) => {
      const sh = markShape(m),
        sm = samplePath(p),
        atStart = blocked(m, sh, sm.x[0], sm.y[0], half(p) + 2);
      let i = atStart ? 0 : sm.n - 1;
      while (i > 0 || atStart) {
        if (!blocked(m, sh, sm.x[i], sm.y[i], half(p) + 2)) break;
        i += atStart ? 1 : -1;
        if (i <= 0 || i >= sm.n - 1) break;
      }
      const c = near(q, sm.x[i], sm.y[i]),
        e = { x: c.x, y: c.y, c: 1 },
        [pre, post] = parts(p, i, i);
      set(p, atStart ? [e, ...post] : [...pre, e]);
    };
    const island = mark('island', 1387),
      strand = mark('strand', 1570),
      temple = mark('temple', 2362),
      pool = mark('poolhall', 1349),
      towerS = mark('pagoda', 1829),
      towerW = mark('pagoda', 1112),
      cavea = mark('cavea', 1950),
      amph = mark('amph', 2583),
      emperor = mark('emperor', 1691);
    // found first, while every road still lies where the plan put it
    const rib = road('alley', 1322, 557),
      hill = road('alley', 1397, 674),
      diag = road('street', 1462, 1147),
      byTemple = road('street', 2338, 863),
      pool0 = road('alley', 1354, 1002),
      poolN = road('alley', 1381, 1053),
      byTowerS = road('alley', 1840, 2449),
      rim = road('street', 1831, 2266),
      rimS = road('street', 1954, 2308),
      rimN = road('alley', 1953, 2162),
      slope = road('street', 1961, 2200),
      quayS = road('street', 1182, 2025),
      quayX = road('alley', 1182, 1967),
      byTowerW = road('street', 1050, 1918),
      byAmph = road('street', 2510, 1796),
      toEmperor = road('foot', 1691, 1672);
    showcaseCity3.gaveWay = [
      rib,
      hill,
      diag,
      byTemple,
      pool0,
      poolN,
      byTowerS,
      rim,
      rimS,
      rimN,
      slope,
      quayS,
      quayX,
      byTowerW,
      byAmph,
      toEmperor
    ].map(p => p && p.id);
    bend(hill, island, -1, 0);
    if (rib !== hill) rejoin(rib, island, hill);
    gap(pool0, poolN, diag);
    bend(diag, strand, 0, 1);
    bend(byTemple, temple, -1, 0);
    bend(byTowerS, towerS, 1, 0);
    bend(rim, cavea, 0, 1);
    rejoin(rimS, cavea, rim);
    endAt(rimN, slope, cavea.x, cavea.y);
    endAt(quayS, quayX, towerW.x, towerW.y);
    bend(byTowerW, towerW, -1, 1);
    bend(byAmph, amph, -1, 0);
    bend(toEmperor, emperor, -1, 0);
  }

  /* ---------- zones: what each place is, and how tall ---------- */
  const SKY_A = poly([
      [266, 152],
      [312, 149],
      [322, 152],
      [330, 162],
      [331, 176],
      [322, 191],
      [268, 193]
    ]),
    SKY_B = poly([
      [300, 338],
      [352, 338],
      [358, 343],
      [360, 352],
      [358, 361],
      [352, 366],
      [302, 366]
    ]),
    SKY_C = poly([
      [150, 294],
      [174, 290],
      [196, 310],
      [188, 332],
      [162, 332],
      [152, 322],
      [148, 308]
    ]),
    TEMPLE = [
      poly([
        [234, 148],
        [260, 146],
        [260, 191],
        [228, 193]
      ]),
      poly([
        [312, 149],
        [370, 145],
        [377, 180],
        [348, 180],
        [322, 191],
        [331, 176],
        [330, 162],
        [322, 152]
      ]),
      poly([
        [264, 336],
        [296, 337],
        [299, 366],
        [264, 366]
      ])
    ],
    ACAD = [
      poly([
        [266, 134],
        [316, 132],
        [317, 147],
        [266, 150]
      ]),
      poly([
        [301, 368],
        [352, 368],
        [351, 382],
        [303, 384]
      ])
    ],
    STACK = [
      poly([
        [194, 150],
        [232, 148],
        [227, 204],
        [206, 204],
        [191, 177]
      ]),
      poly([
        [150, 104],
        [190, 110],
        [190, 172],
        [150, 186]
      ]),
      poly([
        [108, 268],
        [176, 286],
        [202, 310],
        [192, 346],
        [160, 334],
        [108, 324]
      ]),
      poly([
        [356, 338],
        [400, 336],
        [410, 366],
        [358, 366]
      ]),
      poly([
        [430, 250],
        [456, 248],
        [458, 276],
        [432, 274]
      ])
    ],
    WORKS = poly([
      [103, 116],
      [150, 116],
      [150, 162],
      [103, 162]
    ]),
    VILLA_E = poly([
      [416, 212],
      [458, 212],
      [458, 330],
      [416, 330]
    ]),
    GARDENS = [
      poly([
        [378, 148],
        [398, 141.5],
        [404, 163],
        [380, 165]
      ]),
      poly([
        [203, 344],
        [229, 342],
        [228, 350],
        [222, 356],
        [214, 359],
        [204, 358]
      ]),
      poly([
        [116, 296],
        [126, 292],
        [136, 295],
        [144, 306],
        [118, 306]
      ])
    ],
    // ten small markets, 80 by 70 m, each inside a block it shares
    MARKETS = [
      [273, 262],
      [119, 286],
      [272, 375],
      [251, 166],
      [143, 142],
      [182, 325],
      [392, 152],
      [366, 173],
      [318, 388],
      [438, 268]
    ].map(q => M(q[0], q[1])),
    PIAZZAS = [M(CA(268), 268), M(262, 366)];
  const expo = (d, R0, lo, hi) => {
    const t = Math.max(0, 1 - d / R0);
    return lo + ((hi - lo) * (Math.exp(3.2 * t) - 1)) / (Math.exp(3.2) - 1);
  };
  const dist = (x, y, p) => Math.hypot(x - p[0], y - p[1]),
    Z = (t, f) => zoneByte(t, f || 1),
    PA = M(294, 171),
    PB = M(329, 351),
    PC = M(172, 311);
  /* a market hall's forecourt: paved, as wide as its entrance (24 m), from its doors straight ahead to the back of the
     first street's pavement (both halls faced the back of their block; street walk of 17 Dec 2026). The hall builds its
     gateway arch and stalls there (99-hand-landmarks.js, hallCourt) */
  const COURTS = [],
    // per landmark type: its front's map direction, how far in front of its middle the front is, the court's half width
    COURT_T = {
      mhall: { f: a => [Math.sin(a), -Math.cos(a)], d0: 18.5, hw: 12 },
      mhallS: { f: a => [Math.sin(a), -Math.cos(a)], d0: 18.5, hw: 12 },
      census: { f: a => [Math.cos(a), Math.sin(a)], d0: 14, hw: 16 } // 94-state-eyes.js: its frame is turned a quarter
    };
  for (const m of marks) {
    const T = COURT_T[m.t];
    if (!T) continue;
    const [fx, fy] = T.f(m.a),
      vx = -fx,
      vy = -fy,
      ux = -vy,
      uy = vx,
      near = [];
    for (const p of S.paths) {
      if (p.kind === 'rail' || (p.level && p.level !== 'ground')) continue;
      const sm = samplePath(p),
        hw = KINDS[p.kind].road / 2 + KINDS[p.kind].walk;
      for (let i = 0; i < sm.n; i++)
        if (Math.hypot(sm.x[i] - m.x, sm.y[i] - m.y) < 100) near.push([sm.x[i], sm.y[i], hw]);
    }
    for (let d = T.d0; d < T.d0 + 45; d += 0.5) {
      const x = m.x + fx * d,
        y = m.y + fy * d;
      if (near.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2])) {
        if (d > T.d0 + 1) COURTS.push({ m, d, ux, uy, vx, vy, hw: T.hw, d0: T.d0 });
        break;
      }
    }
  }
  // the street trees keep out of the courts, so nothing stands on the axis between the street and the doors
  S.courtClear = [];
  for (const c of COURTS)
    for (let d = c.d0; d < c.d + c.hw; d += c.hw * 0.8)
      S.courtClear.push([c.m.x - c.vx * d, c.m.y - c.vy * d, c.hw + 1]);
  const inCourt = (x, y) =>
    COURTS.some(c => {
      const dx = x - c.m.x,
        dy = y - c.m.y,
        u = dx * c.ux + dy * c.uy,
        v = dx * c.vx + dy * c.vy;
      return Math.abs(u) < c.hw && v < -(c.d0 - 3.5) && v > -c.d - 1;
    });
  const PLOTS = marks
    .filter(k =>
      [
        'capitol',
        'amph',
        'thermae',
        'poolhall',
        'census',
        'cavea',
        'mhall',
        'mhallS',
        'strand',
        'temple',
        'pagoda',
        'stable'
      ].includes(k.t)
    )
    .map(k => [k.x, k.y, MARKS[k.t].r + 12]);
  const STRIP = new Uint8Array(ZN * ZN); // filled just before the zones are drawn
  const zoneAt = (x, y) => {
    const g = hAt(x, y),
      s = seaside(x, y);
    if (dist(x, y, MEGA) < MR + 12) return Z(ZT.PLAZA);
    if (g < 0.4 || s < 30) return 0;
    const r = RF(x, y),
      hw = HW(r.s),
      gf = gorgeF(r.s);
    if (r.d < hw + QUAY_CAP) return 0; // the river and its embankment; the houses start at the embankment's paving
    if (Math.abs(x - BX) < 20 && y > yN && y < yS) return 0;
    if (s < 60) return Z(ZT.PARK); // the seafront
    // the via triumphalis arrives at the forum: a paved way 24 m wide from the ring avenue to the basilica's porch, in
    // place of a 3.6 m walkway between two stepped blocks (street walk of 17 Dec 2026; Nicolas, 18 Dec)
    if (Math.abs(x - FC[0]) < 12 && y > FC[1] - FR && y < FC[1]) return Z(ZT.PLAZA);
    if (x > 1648 && x < 1679 && y > 2455 && y < 2475) return Z(ZT.PLAZA); // the column's square
    if (inCourt(x, y)) return Z(ZT.PLAZA);
    if (Math.abs(x - KN[0]) < 10 && y > KN[1] + 45 && y < KN[1] + 320) return Z(ZT.PARK); // the palace stair (60-landmarks.js)
    for (const p of PIAZZAS) if (dist(x, y, p) < 34) return Z(ZT.PLAZA);
    // only the steepest ground carries pines; the slopes are built on, on terraces
    if (Math.hypot(hAt(x + 10, y) - hAt(x - 10, y), hAt(x, y + 10) - hAt(x, y - 10)) > 0.5 * 20)
      // not in the gorge (its walls are all city), and not on the mountains: the favelas climb the steep sides too
      if (!(gf > 0.3 && r.d < RIM(r.s, r.side)) && RISE(x, y) <= 0) return Z(ZT.FOREST);
    const n1 = vnoise(x, y, 90, 3),
      n2 = vnoise(x, y, 130, 11);
    for (const m of MARKETS) if (Math.abs(x - m[0]) < 40 && Math.abs(y - m[1]) < 35) return Z(ZT.MARKET, 2 + 2 * n1);
    for (const p of GARDENS) if (inP(x, y, p)) return Z(ZT.PARK);
    // the two hilltops: a garden round each landmark
    if (dist(x, y, KN) < 120 || dist(x, y, KS) < 105) return Z(ZT.PARK);
    if (inP(x, y, SKY_A)) return Z(ZT.SKY, expo(dist(x, y, PA), 300, 24, 120));
    if (inP(x, y, SKY_B)) return Z(ZT.SKY, expo(dist(x, y, PB), 250, 24, 80));
    if (inP(x, y, SKY_C)) return Z(ZT.SKY, expo(dist(x, y, PC), 230, 24, 50));
    // the two Academy plaza areas of the plan are Temple quarter now: with blocks this small the Academy's towers find no
    // room and it left flat paved blocks (Nicolas, 16 Dec 2026)
    for (let i = 0; i < 2; i++) if (inP(x, y, ACAD[i])) return Z(ZT.TOWERS, (i ? 22 : 30) + (i ? 18 : 15) * n1);
    if (inP(x, y, TEMPLE[0]) || inP(x, y, TEMPLE[1]))
      return Z(ZT.TOWERS, 20 + 45 * smooth01(1 - dist(x, y, PA) / 520) * (0.7 + 0.3 * n1));
    if (inP(x, y, TEMPLE[2])) return Z(ZT.TOWERS, 20 + 25 * n1);
    if (inP(x, y, STACK[0])) return Z(ZT.OLD, 12 + 14 * n1);
    if (inP(x, y, STACK[1])) return Z(ZT.OLD, 8 + 12 * n1);
    if (inP(x, y, STACK[2])) return Z(ZT.OLD, 12 + 19 * smooth01(1 - dist(x, y, PC) / 450));
    if (inP(x, y, STACK[3])) return Z(ZT.OLD, 14 + 14 * n1);
    if (inP(x, y, STACK[4])) return Z(ZT.OLD, 10 + 10 * n1);
    if (inP(x, y, WORKS)) return Z(ZT.WORKS, 1 + 3 * n1);
    // warehouses on the valley's south quay
    if (gf < 0.05 && r.s < sE && r.side < 0 && r.d < hw + QW(r.s) + 30) return Z(ZT.WORKS, 1 + 2 * n1);
    // the gorge's walls: Stacked insulae on both (the terraced-hill blocks read as one long mass there), taller on the old core's side
    if (gf > 0.3 && r.d < RIM(r.s, r.side)) return Z(ZT.OLD, r.side > 0 ? 9 + 9 * n1 : 4 + 7 * n2); // the old core's side steps down from the cluster above it
    // the hills
    const rise = RISE(x, y);
    /* beyond the edge road: insulae only in straight strips 30 m either side of a road (the fishbone, the zigzags),
       pines between them and past every road's end, so the pines come up to the terrace at a rib tip */
    if (rise > 150) {
      return STRIP[clamp(Math.floor(y / ZC), 0, ZN - 1) * ZN + clamp(Math.floor(x / ZC), 0, ZN - 1)]
        ? Z(ZT.OLD, 12 + 18 * n1)
        : Z(ZT.FOREST);
    }
    if (rise > 0) return Z(ZT.OLD, 12 + 18 * n2);
    if (inP(x, y, VILLA_E)) return Z(ZT.HOUSES, 2 + 3 * n1);
    // a landmark stands on its own paved square: the whole-block Stepped insula otherwise builds straight over it (the
    // Capitol and the forum were buried under one each; found by Nicolas on 16 Dec 2026)
    for (const q of PLOTS) if (dist(x, y, q) < q[2]) return Z(ZT.PLAZA);
    // the forum's own paving stops at the walkway round it; from there to the ring street it is built on. The old note: the
    // inner ring is cut into six blocks by them and is not one ring-shaped block round the forum
    if (dist(x, y, FC) < FR - 5 && (pointInPoly(x, y, FPAVE) || Math.hypot(x - FC[0], y - FC[1] - 82) < 22))
      return Z(ZT.PLAZA);
    // the old core is a fourth cluster (Nicolas, 16 Dec 2026: it felt too short; same building types, only taller):
    // Stepped insulae at their full 20 floors round the forum, easing to about 11 at the outer ring
    if (dist(x, y, FC) < 300)
      return Z(ZT.SETBACK, Math.min(20, 10 + 9 * smooth01(1.15 - dist(x, y, FC) / 300) + 3 * n1));
    if (lowF(x, y) > 0.9) return Z(ZT.SETBACK, 5 + 6 * n1);
    return Z(ZT.SETBACK, 6 + 9 * n2);
  };
  // the strips: every stretch of ground road beyond the edge road, 30 m either side, cut square at the road's ends
  for (const p of S.paths) {
    if (p.kind === 'rail' || p.edge || (p.level && p.level !== 'ground')) continue;
    const sm = samplePath(p);
    for (let i = 1; i < sm.n; i++) {
      const ax = sm.x[i - 1],
        ay = sm.y[i - 1],
        bx = sm.x[i],
        by = sm.y[i],
        L = Math.hypot(bx - ax, by - ay);
      if (L < 0.01 || RISE((ax + bx) / 2, (ay + by) / 2) < 150) continue;
      const ux = (bx - ax) / L,
        uy = (by - ay) / L,
        x0 = Math.floor((Math.min(ax, bx) - 31) / ZC),
        x1 = Math.ceil((Math.max(ax, bx) + 31) / ZC),
        y0 = Math.floor((Math.min(ay, by) - 31) / ZC),
        y1 = Math.ceil((Math.max(ay, by) + 31) / ZC);
      for (let Y = Math.max(0, y0); Y <= Math.min(ZN - 1, y1); Y++)
        for (let X = Math.max(0, x0); X <= Math.min(ZN - 1, x1); X++) {
          const dx = (X + 0.5) * ZC - ax,
            dy = (Y + 0.5) * ZC - ay,
            t = dx * ux + dy * uy;
          if (t >= -1 && t <= L + 1 && Math.abs(dx * uy - dy * ux) <= 30) STRIP[Y * ZN + X] = 1;
        }
      // and a disc where the road turns (not at its ends), to fill the outside of the hairpins
      const turn =
        i < sm.n - 1 &&
        Math.abs(
          Math.atan2(
            Math.sin(Math.atan2(sm.y[i + 1] - by, sm.x[i + 1] - bx) - Math.atan2(uy, ux)),
            Math.cos(Math.atan2(sm.y[i + 1] - by, sm.x[i + 1] - bx) - Math.atan2(uy, ux))
          )
        ) > 0.25;
      if (turn)
        for (let Y = Math.max(0, Math.floor(by / ZC) - 15); Y <= Math.min(ZN - 1, Math.floor(by / ZC) + 15); Y++)
          for (let X = Math.max(0, Math.floor(bx / ZC) - 15); X <= Math.min(ZN - 1, Math.floor(bx / ZC) + 15); X++)
            if (Math.hypot((X + 0.5) * ZC - bx, (Y + 0.5) * ZC - by) <= 30) STRIP[Y * ZN + X] = 1;
    }
  }
  for (let j = 0, k = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++, k++) {
      const x = (i + 0.5) * ZC,
        y = (j + 0.5) * ZC;
      let z = zoneAt(x, y);
      // on the hills only: what lies more than 66 m from every road stays pine grove. In the city nothing is thinned out
      // (Nicolas, 15 Dec 2026: it should be chaotic, cramped, crowded; smaller blocks come from more roads, not from gaps)
      if (z && zoneType(z) >= ZT.HOUSES && RISE(x, y) > 0 && farRoad(x, y)) z = Z(ZT.FOREST);
      S.zone[k] = z;
    }
  S.marks = marks;
  blockZones(
    37,
    (x, y) => RISE(x, y) > 0,
    (x, y) => RISE(x, y) > 150
  );
  // the boundary of light round the old core: gates where its streets cross it
  {
    const pts = [];
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * 2 * PI + 0.07;
      pts.push({ x: FC[0] + Math.cos(a) * 140, y: FC[1] + Math.sin(a) * 140, c: 0 });
    }
    S.bounds = [{ pts, closed: true }];
  }

  /* ---------- viewpoints ---------- */
  const gy = (x, y, d) => Math.max(WATER, hAt(x, y)) + d,
    V = (n, a, b, up, ta, tb, pitch, t) => {
      const x = U(a),
        z = U(b);
      return { n, x, z, y: gy(x, z, up), yaw: Math.atan2(U(tb) - z, U(ta) - x), pitch, t };
    };
  S.views = [
    {
      n: 'Down the gorge from the high bridge, to the sea',
      x: BX,
      z: yR,
      y: DECK + 1.7,
      yaw: PI,
      pitch: -0.1,
      t: 18.2
    },
    { n: 'Upstream from the high bridge', x: BX, z: yR + 20, y: DECK + 1.7, yaw: 0, pitch: -0.12, t: 9.5 },
    V('The north skyline over the old core, from the south rim', 296, 331, 6, 290, 172, 0.1, 16.5),
    V('The megastructure from the coast avenue', CA(214), 214, 4, 74, 190, 0.3, 18.5),
    V('The harbour cluster and the western viaduct', 132, 290, 12, 172, 311, 0.25, 17),
    V('The garden avenues cross', 329, 344, 3, 329, 380, -0.1, 12),
    V('Zigzag avenue up to the old core', 180, 244, 25, 222, 238, -0.05, 15),
    V('The forum, from the emperor of light', 262, 258.5, 2.5, 262, 245, 0.06, 10.5),
    V('The valley from the head of the upstream viaduct', 416, 166, 8, 420, 230, -0.15, 10),
    V('Imperial palace on the north hill', 330, 128, 6, 330, 87, 0.3, 14),
    V('The whole city from over the sea', 50, 250, 300, 262, 250, -0.25, 17),
    V('The old core at night', 262, 290, 60, 262, 245, -0.2, 22)
  ];
  S.spawn = { x: BX, y: FC[1] + 130, a: PI / 2 };
  S.sun = 17.5;
  showcaseCity3.info = { DECK, yN, yS, yR, MR };
  // the districts and how each decays (docs/DISTRICTS.md; the block map in showcase-districts.js)
  unpackDistricts(Object.assign({ list: districtDefaults() }, SHOWCASE_DISTRICT_GRID));
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}

/* Lines that cut the long blocks: for every ordinary block (ground no road covers, where ok holds, up to 6 ha) more
   than 115 m long along its own long axis, cuts across it about every 75 m, each from edge to edge of the block.
   A function of its own because inside showcaseCity3 the name M is the sketch-to-metres helper, not the road masks. */
function longBlockCuts(ok) {
  dirty.roads = true;
  ensureMasks();
  const N = ZN * ZN,
    lab = new Int32Array(N),
    stack = new Int32Array(N),
    out = [];
  let id = 0;
  const good = c => ok(((c % ZN) + 0.5) * ZC, (((c / ZN) | 0) + 0.5) * ZC);
  for (let s0 = 0; s0 < N; s0++) {
    if (lab[s0] || !M.open[s0]) continue;
    if (!good(s0)) {
      lab[s0] = -1;
      continue;
    }
    id++;
    const cells = [];
    let sp = 0,
      big = false;
    stack[sp++] = s0;
    lab[s0] = id;
    while (sp) {
      const c = stack[--sp],
        cx = c % ZN;
      if (cells.length < 15000) cells.push(c);
      else big = true;
      for (const q of [cx > 0 ? c - 1 : -1, cx < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN]) {
        if (q < 0 || q >= N || lab[q] || !M.open[q]) continue;
        if (!good(q)) {
          lab[q] = -1;
          continue;
        }
        lab[q] = id;
        stack[sp++] = q;
      }
    }
    if (big || cells.length < 400) continue;
    let mx = 0,
      my = 0;
    for (const c of cells) {
      mx += c % ZN;
      my += (c / ZN) | 0;
    }
    mx /= cells.length;
    my /= cells.length;
    let sxx = 0,
      syy = 0,
      sxy = 0;
    for (const c of cells) {
      const dx = (c % ZN) - mx,
        dy = ((c / ZN) | 0) - my;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy),
      ux = Math.cos(th),
      uy = Math.sin(th);
    let t0 = 1e9,
      t1 = -1e9;
    for (const c of cells) {
      const t = ((c % ZN) - mx) * ux + (((c / ZN) | 0) - my) * uy;
      if (t < t0) t0 = t;
      if (t > t1) t1 = t;
    }
    if ((t1 - t0) * ZC <= 115) continue;
    const n = Math.max(1, Math.round(((t1 - t0) * ZC) / 75) - 1);
    for (let i = 1; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / (n + 1),
        px = mx + ux * t,
        py = my + uy * t;
      let best = null,
        cur = null;
      for (let v = -120; v <= 121; v++) {
        const cx = Math.round(px - uy * v),
          cy = Math.round(py + ux * v),
          inb = v <= 120 && cx >= 0 && cy >= 0 && cx < ZN && cy < ZN && lab[cy * ZN + cx] === id;
        if (inb) {
          if (!cur) cur = [v, v];
          cur[1] = v;
        } else if (cur) {
          if (!best || cur[1] - cur[0] > best[1] - best[0]) best = cur;
          cur = null;
        }
      }
      if (!best || (best[1] - best[0]) * ZC < 20) continue;
      const at = v => [(px - uy * v + 0.5) * ZC, (py + ux * v + 0.5) * ZC];
      out.push({ a: at(best[0]), b: at(best[1]), ux: -uy, uy: ux });
    }
  }
  return out;
}

/* Zones by block (Nicolas, 16 Dec 2026: "too many very large zones"; "let the borders be streets, or straight lines with
   other zones. Right now some of the borders are jagged"). The plan above paints districts as smooth shapes, which cross
   blocks and meet in ragged edges, and one shade covered whole districts. Here every built block takes one shade: the
   shade most of it had, at its mean height. A big block is first cut into pieces by straight lines across its long
   axis (pieces of about 85 m), and each piece takes its own. Then neighbouring pieces are mixed: a piece keeps its
   district's shade 55 % of the time and otherwise takes a related one (ALT), and no shade may grow, across the
   streets, into one patch of more than CAP. Heights stay those of the plan (clamped to the new shade's range), so
   the skyline clusters keep their shape. Parks, pines, paving and water are left as the plan drew them. */
function blockZones(salt, fixed, asDrawn) {
  dirty.roads = true;
  ensureMasks();
  const N = ZN * ZN,
    CAP = 22000,
    PIECE = 85,
    built = k => M.open[k] && S.zone[k] && zoneType(S.zone[k]) >= ZT.HOUSES,
    lab = new Int32Array(N),
    stack = new Int32Array(N),
    pid = new Int32Array(N),
    pieces = [];
  /* First, pines or buildings by whole block (Nicolas, 16 Dec 2026: "The zoning or building shading should reach the
     road. Now there are slivers of building with no access to the road"). A block (open ground between roads, built
     or pine) that is mostly pines becomes all pines, otherwise all built, so that edge too runs along streets. The
     pine forest the fishbone ribs run into is one huge open area; it is left as drawn. Then any built patch that
     touches no road at all becomes pines. */
  {
    const wood = k => M.open[k] && S.zone[k] && zoneType(S.zone[k]) === ZT.FOREST,
      blk = k => built(k) || wood(k),
      seen = new Uint8Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (seen[s0] || !blk(s0)) continue;
      const cells = [];
      let sp = 0,
        nw = 0;
      const votes = new Map();
      stack[sp++] = s0;
      seen[s0] = 1;
      while (sp) {
        const c = stack[--sp],
          cx = c % ZN;
        cells.push(c);
        if (wood(c)) nw++;
        else votes.set(S.zone[c], (votes.get(S.zone[c]) || 0) + 1);
        for (const q of [cx > 0 ? c - 1 : -1, cx < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN])
          if (q >= 0 && q < N && !seen[q] && blk(q)) {
            seen[q] = 1;
            stack[sp++] = q;
          }
      }
      if (cells.length * ZC * ZC > 80000) continue; // the forest round the fishbone, and the like
      if (asDrawn) {
        // beyond the city's edge road the strips along the roads are drawn exactly; a block there is not voted on
        let sx = 0,
          sy = 0;
        for (const c of cells) {
          sx += c % ZN;
          sy += (c / ZN) | 0;
        }
        if (asDrawn((sx / cells.length + 0.5) * ZC, (sy / cells.length + 0.5) * ZC)) continue;
      }
      if (nw * 2 > cells.length) for (const c of cells) S.zone[c] = zoneByte(ZT.FOREST, 1);
      else if (nw) {
        let zb = 0,
          best = -1;
        for (const [z, n] of votes)
          if (n > best) {
            best = n;
            zb = z;
          }
        for (const c of cells) if (wood(c)) S.zone[c] = zb;
      }
    }
    const seen2 = new Uint8Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (seen2[s0] || !built(s0)) continue;
      const cells = [];
      let sp = 0,
        road = false;
      stack[sp++] = s0;
      seen2[s0] = 1;
      while (sp) {
        const c = stack[--sp],
          cx = c % ZN;
        cells.push(c);
        for (const q of [cx > 0 ? c - 1 : -1, cx < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN]) {
          if (q < 0 || q >= N) continue;
          if (!M.open[q] && !road) {
            const qx = ((q % ZN) + 0.5) * ZC,
              qy = (((q / ZN) | 0) + 0.5) * ZC;
            if (hAt(qx, qy) > 0.3) road = true; // a road, not the river or the sea
          }
          if (!seen2[q] && built(q)) {
            seen2[q] = 1;
            stack[sp++] = q;
          }
        }
      }
      if (!road || cells.length * ZC * ZC < 150) for (const c of cells) S.zone[c] = zoneByte(ZT.FOREST, 1);
    }
  }
  let nb = 0;
  for (let s0 = 0; s0 < N; s0++) {
    if (lab[s0] || !built(s0)) continue;
    nb++;
    const cells = [];
    let sp = 0;
    stack[sp++] = s0;
    lab[s0] = nb;
    while (sp) {
      const c = stack[--sp],
        cx = c % ZN;
      cells.push(c);
      for (const q of [cx > 0 ? c - 1 : -1, cx < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN])
        if (q >= 0 && q < N && !lab[q] && built(q)) {
          lab[q] = nb;
          stack[sp++] = q;
        }
    }
    // the long axis (principal axis of the cells), and the cuts across it
    let mx = 0,
      my = 0;
    for (const c of cells) {
      mx += c % ZN;
      my += (c / ZN) | 0;
    }
    mx /= cells.length;
    my /= cells.length;
    let sxx = 0,
      syy = 0,
      sxy = 0;
    for (const c of cells) {
      const dx = (c % ZN) - mx,
        dy = ((c / ZN) | 0) - my;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy),
      ux = Math.cos(ang),
      uy = Math.sin(ang);
    let t0 = 1e9,
      t1 = -1e9;
    for (const c of cells) {
      const t = ((c % ZN) - mx) * ux + (((c / ZN) | 0) - my) * uy;
      if (t < t0) t0 = t;
      if (t > t1) t1 = t;
    }
    const L = (t1 - t0 + 1) * ZC,
      area = cells.length * ZC * ZC,
      n = area < 7000 && L < 140 ? 1 : Math.max(2, Math.round(L / PIECE)),
      base = pieces.length;
    for (let i = 0; i < n; i++) pieces.push({ cells: [], votes: {}, fl: 0, sx: 0, sy: 0, block: nb });
    for (const c of cells) {
      const t = ((c % ZN) - mx) * ux + (((c / ZN) | 0) - my) * uy,
        i = Math.min(n - 1, Math.floor(((t - t0) / (t1 - t0 + 1e-6)) * n)),
        P = pieces[base + i],
        z = S.zone[c],
        ty = zoneType(z);
      P.cells.push(c);
      P.votes[ty] = (P.votes[ty] || 0) + 1;
      P.fl += zoneFloors(z);
      P.sx += c % ZN;
      P.sy += (c / ZN) | 0;
      pid[c] = base + i + 1;
    }
  }
  // which pieces touch: in the same block across a cut, or across a street (up to 18 m of road between them)
  const adj = pieces.map(() => new Set());
  for (let k = 0; k < N; k++) {
    const a = pid[k];
    if (!a) continue;
    const kx = k % ZN;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1]
    ]) {
      for (let d = 1; d <= 9; d++) {
        const x = kx + dx * d,
          y = ((k / ZN) | 0) + dy * d;
        if (x >= ZN || y >= ZN) break;
        const b = pid[y * ZN + x];
        if (b === a) break;
        if (b) {
          adj[a - 1].add(b - 1);
          adj[b - 1].add(a - 1);
          break;
        }
        if (d === 1 && M.open[y * ZN + x]) break; // open but unbuilt (a park, a square): not a street
      }
    }
  }
  const ALT = {
    [ZT.SETBACK]: [ZT.OLD, ZT.TOWERS, ZT.MARKET],
    [ZT.OLD]: [ZT.SETBACK, ZT.TOWERS, ZT.MARKET],
    [ZT.TOWERS]: [ZT.SKY, ZT.SETBACK, ZT.OLD],
    [ZT.SKY]: [ZT.TOWERS, ZT.SETBACK, ZT.OLD],
    [ZT.HOUSES]: [ZT.OLD, ZT.SETBACK],
    [ZT.WORKS]: [ZT.OLD, ZT.MARKET],
    [ZT.MARKET]: [ZT.OLD, ZT.SETBACK],
    [ZT.ACADEMY]: [ZT.TOWERS, ZT.SETBACK]
  };
  // union-find over pieces of the same shade, to know how big a patch would grow
  const par = pieces.map((_, i) => i),
    size = pieces.map(P => P.cells.length * ZC * ZC),
    type = pieces.map(() => -1),
    find = i => (par[i] === i ? i : (par[i] = find(par[i])));
  const order = pieces.map((_, i) => i);
  for (const P of pieces) {
    P.cx = (P.sx / P.cells.length + 0.5) * ZC;
    P.cy = (P.sy / P.cells.length + 0.5) * ZC;
  }
  order.sort(
    (a, b) =>
      hash2(pieces[a].cx * 0.13 + salt, pieces[a].cy * 0.17) - hash2(pieces[b].cx * 0.13 + salt, pieces[b].cy * 0.17)
  );
  for (const i of order) {
    const P = pieces[i],
      area = size[i];
    let t0 = ZT.SETBACK,
      best = -1;
    for (const k in P.votes)
      if (P.votes[k] > best) {
        best = P.votes[k];
        t0 = +k;
      }
    P.f0 = P.fl / P.cells.length;
    const r = fixed && fixed(P.cx, P.cy) ? 0 : hash2(P.cx * 0.31 + salt * 7, P.cy * 0.29 + 5),
      alts = (ALT[t0] || []).filter(t => t !== ZT.MARKET || area < 4500),
      // keep 55 %, then the related shades in falling shares: 30, 10, 5 % (a market is the last and rarest)
      pick = r < 0.55 || !alts.length ? t0 : alts[Math.min(alts.length - 1, r < 0.85 ? 0 : r < 0.95 ? 1 : 2)],
      cand = [pick, t0, ...alts].filter((t, j, a) => a.indexOf(t) === j);
    const grow = t => {
      const roots = new Set();
      for (const j of adj[i]) if (type[j] === t) roots.add(find(j));
      let g = area;
      for (const q of roots) g += size[q];
      return g;
    };
    let ch = cand[0],
      gmin = Infinity;
    for (const t of cand) {
      const g = grow(t);
      if (g <= CAP) {
        ch = t;
        gmin = -1;
        break;
      }
      if (g < gmin) {
        gmin = g;
        ch = t;
      }
    }
    type[i] = ch;
    for (const j of adj[i])
      if (type[j] === ch) {
        const a = find(i),
          b = find(j);
        if (a !== b) {
          par[a] = b;
          size[b] += size[a];
        }
      }
    const Z = ZONES[ch],
      f = clamp(P.f0, Z.min, Z.max),
      zb = zoneByte(ch, f);
    for (const c of P.cells) S.zone[c] = zb;
  }
}
