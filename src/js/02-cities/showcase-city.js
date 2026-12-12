/* The showcase city: the one built-in city, 3.2 km a side, built in tiles around the player (zoning wave 4, 12 Dec
   2026, Nicolas: "River with bridges, and hills and flat surfaces. Imagine Porto at the Gustave Eiffel bridge. Seafront
   too.").
   - A river from the east edge to the sea in the west. In the middle it runs in a gorge between two high hills: steep
     slopes with terraces of Stacked insulae (north, with bridged alleys, stairs and an escalator) and Stepped insulae
     (south, the terraced hill shape on a slope), a quay terrace at the water on both banks, Market quarter fronts on
     the north quay and warehouses (Works) on the south quay.
   - The great high bridge carries the via triumphalis across the gorge from hilltop to hilltop (a 'flat' road, on two
     tiers of arches, steel spans over the quays and the streets below); a low bridge crosses at quay level downstream,
     a low avenue bridge upstream, the seafront avenue over the river mouth, and a rail aqueduct further east.
   - The old core on the highest hill, inside a ring street and a boundary of light: the large forum on the levelled
     summit, the Capitol behind it, the emperor of light at the head of the via, the census hall, guild towers and
     giant-order temples at set heights, Temple quarter painted as a hill (15 floors at the edge to 90 in the middle).
   - Imperial skyline in two peaks (north-east downtown to 120 floors, a second in the south-west to 92) and the
     megastructure in the south-east, with low Stepped and Stacked insulae between them; the Academy plaza north-east
     of the core; the Market quarter on the low ground between the core and the river, with both market halls placed;
     Works at the river mouth and upstream; villas on three outer hills and along the seafront, pine groves on their
     crests, the island villa and the canal garden; the baths on the south plateau, the pool hall on the seafront, the
     harbour where the river meets the sea.
   Streets are laid per district as two families of straight streets at the district's own angle, ending at avenues,
   the ring street, the gorge's terrace streets or the river streets. Everything is computed here, deterministically. */
function showcaseCity() {
  setWorld(3200);
  const W = WORLD;
  S.paths = [];
  S.stations = [];
  S.marks = [];
  S.views = [];
  S.bounds = [];

  /* ---------- the river: a smooth curve through control points, east to west, into the sea ---------- */
  const RCP = [
    [3260, 1380],
    [2900, 1440],
    [2600, 1555],
    [2300, 1600],
    [2050, 1565],
    [1800, 1600],
    [1550, 1665],
    [1300, 1660],
    [1050, 1700],
    [800, 1760],
    [560, 1790],
    [300, 1800],
    [40, 1800]
  ];
  const RV = [];
  for (let i = 0; i + 1 < RCP.length; i++) {
    const p0 = RCP[Math.max(0, i - 1)],
      p1 = RCP[i],
      p2 = RCP[i + 1],
      p3 = RCP[Math.min(RCP.length - 1, i + 2)],
      n = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 20);
    for (let k = 0; k < n; k++) {
      const t = k / n,
        cr = j =>
          0.5 *
          (2 * p1[j] +
            (-p0[j] + p2[j]) * t +
            (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t +
            (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t * t * t);
      RV.push([cr(0), cr(1)]);
    }
  }
  RV.push(RCP[RCP.length - 1]);
  // the river's y at a given x (its x falls all the way along)
  const riverY = x => {
    if (x >= RV[0][0]) return RV[0][1];
    for (let i = 0; i + 1 < RV.length; i++)
      if (x <= RV[i][0] && x >= RV[i + 1][0])
        return lerp(RV[i][1], RV[i + 1][1], (RV[i][0] - x) / (RV[i][0] - RV[i + 1][0] || 1));
    return RV[RV.length - 1][1];
  };
  // half the water's width, the gorge (1 between the two high hills, 0 on the low ground), the slope's run
  const HW = xr => 40 + 50 * smooth01((1050 - xr) / 450) + 15 * smooth01((xr - 2300) / 400);
  const gorgeF = xr => smooth01((xr - 1150) / 200) * (1 - smooth01((xr - 2250) / 250));
  const QY = 3.5, // the quay terrace, above the water
    QW = 36, // from the river's middle line, half the water plus this is quay terrace
    SLOPE = xr => lerp(140, 230, gorgeF(xr)),
    DMAX = xr => HW(xr) + QW + 185; // the gorge's terrace streets reach this far from the river's middle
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
  const riverAt = (x, y) => {
    let best = Infinity,
      bi = -1,
      bt = 0;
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
        bi = i;
        bt = t;
      }
    }
    const north = y < riverY(x);
    if (bi < 0) return { d: 9999, sd: north ? 9999 : -9999, xr: x, north };
    return {
      d: best,
      sd: north ? best : -best,
      xr: lerp(RV[bi][0], RV[bi + 1][0], bt),
      north
    };
  };
  // the same on the 8 m grid, for the many lookups of streets and zones (signed: north of the river positive)
  const FSD = new Float32Array(HV * HV),
    FXR = new Float32Array(HV * HV);
  for (let j = 0; j < HV; j++)
    for (let i = 0; i < HV; i++) {
      const r = riverAt(i * HC, j * HC);
      FSD[j * HV + i] = r.sd;
      FXR[j * HV + i] = r.xr;
    }
  const RF = (x, y) => {
    const gx = clamp(x / HC, 0, HN - 1e-6),
      gy = clamp(y / HC, 0, HN - 1e-6),
      i = gx | 0,
      j = gy | 0,
      u = gx - i,
      v = gy - j,
      k = j * HV + i,
      sd = lerp(lerp(FSD[k], FSD[k + 1], u), lerp(FSD[k + HV], FSD[k + HV + 1], u), v);
    return { sd, d: Math.abs(sd), north: sd > 0, xr: FXR[k + (u > 0.5 ? 1 : 0) + (v > 0.5 ? HV : 0)] };
  };

  /* ---------- the ground ---------- */
  const coast = y => 290 + 22 * Math.sin(y / 340);
  const C = [1600, 1150], // the old core, on the highest hill
    RING = 282, // its ring street
    BOUND = 245, // its boundary of light
    PA = [2450, 1060], // Imperial skyline, first peak
    ST = [2370, 1200], // the bridging temple, on its square beside the first peak
    PB = [1300, 2450], // and the second
    MEGA = [2650, 2550],
    AC = [1880, 930], // the Academy plaza
    SU = [2040, 1230]; // the Subura
  const HILLS = [
    [C[0], C[1], 52, 300], // the core
    [1650, 2080, 38, 260], // the south hill across the gorge
    [720, 820, 42, 200], // villas over the sea, north-west
    [700, 2620, 38, 210], // villas over the sea, south-west
    [2700, 520, 30, 240] // villas, north-east
  ];
  const VHILLS = [
    [720, 820, 290],
    [700, 2620, 270],
    [2700, 520, 300]
  ];
  const land = (x, y) => {
    let g =
      5 + 25 * smooth01((x - 450) / 900) - 6 * smooth01((x - 2600) / 500) + 2 * Math.sin(x / 310) * Math.cos(y / 270);
    for (const [hx, hy, hh, r] of HILLS) g += hh * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (2 * r * r));
    return g;
  };
  const MR = megaGrowth(undefined).r0 + 3,
    gMega = land(MEGA[0], MEGA[1]);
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
    const r = riverAt(x, y);
    let g = L;
    if (r.d < 470) {
      const hw = HW(r.xr),
        d = r.d;
      if (d < hw - 2) g = -3.5;
      else if (d < hw + 4) g = lerp(-3.5, QY, (d - hw + 2) / 6);
      else if (d < hw + QW) g = QY;
      else g = QY + (L - QY) * smooth01((d - hw - QW) / SLOPE(r.xr));
      if (s < 40) g = Math.min(g, L);
    }
    const f = smooth01((Math.hypot(x - MEGA[0], y - MEGA[1]) - MR - 10) / 80);
    return lerp(gMega, g, f);
  };
  for (let j = 0; j < HV; j++) for (let i = 0; i < HV; i++) S.hm[j * HV + i] = ground(i * HC, j * HC);

  /* ---------- landmarks ---------- */
  const PI = Math.PI,
    // the angle that turns a landmark's front (-v) toward map direction (dx, dy)
    face = (dx, dy) => Math.atan2(dx, -dy);
  const bankY = (x, side, off) => riverY(x) - side * (HW(x) + off); // a point off the river's bank, north side 1
  const marks = [
    // the old core
    { x: 1600, y: 1170, t: 'forum', a: PI, n: 2 },
    { x: 1600, y: 1040, t: 'capitol', a: PI },
    { x: 1600, y: 1252, t: 'emperor', a: PI, n: 14 },
    { x: 1770, y: 1170, t: 'census', a: -PI / 2 },
    { x: 1440, y: 1060, t: 'pagoda', a: PI / 2, n: 90 },
    { x: 1760, y: 1040, t: 'pagoda', a: -PI / 2, n: 70 },
    { x: 1450, y: 1300, t: 'pagoda', a: PI, n: 55 },
    { x: 1730, y: 1300, t: 'pagoda', a: PI, n: 35 },
    { x: 1500, y: 970, t: 'temple', a: PI / 2, n: 80 },
    { x: 1700, y: 990, t: 'temple', a: -PI / 2, n: 50 },
    { x: 1395, y: 1170, t: 'temple', a: PI / 2, n: 25 },
    { x: 1530, y: 1290, t: 'hcol', a: 0 },
    { x: 1665, y: 1290, t: 'obelisk', a: 0 },
    // the via triumphalis' arches: one inside the boundary, one at the far end of the bridge (set below)
    { x: 1600, y: 1340, t: 'gate', a: 0 },
    // Market quarter: both halls by hand, a guild tower over the market
    { x: 1130, y: 1520, t: 'mhall', a: 0 },
    { x: 1250, y: 1425, t: 'mhallS', a: -PI / 2 },
    { x: 1150, y: 1370, t: 'pagoda', a: 0, n: 45 },
    // the river mouth and the seafront
    { x: coast(1560) + 14, y: 1560, t: 'harbour', a: -PI / 2 },
    { x: 360, y: 1672, t: 'colossus', a: -PI / 2 },
    { x: 455, y: 1150, t: 'poolhall', a: -PI / 2 },
    { x: 760, y: 1600, t: 'stable', a: 0 },
    // the villa hills
    { x: 560, y: 650, t: 'island', a: -PI / 2 },
    { x: 560, y: 900, t: 'sanct', a: -PI / 2 },
    { x: 570, y: 2480, t: 'canal', a: -PI / 2 },
    { x: 2700, y: 520, t: 'mast', a: PI },
    // north plateau
    { x: 1150, y: 560, t: 'amph', a: 0 },
    { x: ST[0], y: ST[1], t: 'strand', a: 0 },
    { x: ST[0] - 70, y: ST[1], t: 'obelisk', a: 0 },
    { x: 2950, y: 740, t: 'rotunda', a: 0 },
    // the gorge
    { x: 1450, y: bankY(1450, 1, QW + 125), t: 'nymph', a: face(0, 1) },
    // south of the river
    { x: 1670, y: 2060, t: 'forum', a: -PI / 2, n: 1 },
    { x: 1950, y: 2268, t: 'thermae', a: PI },
    { x: 1000, y: 2180, t: 'cavea', a: 0 },
    { x: PB[0] - 90, y: PB[1] + 60, t: 'temple', a: 0, n: 65 },
    { x: MEGA[0], y: MEGA[1], t: 'mega', a: 0 },
    { x: 2950, y: 3040, t: 'basilica', a: PI / 2 },
    // crossroads shrines placed by hand (each goes to the nearest street corner)
    { x: 1330, y: bankY(1330, 1, QW + 90), t: 'shrine', a: 0 },
    { x: 1900, y: bankY(1900, 1, QW + 90), t: 'shrine', a: 0 },
    { x: 2050, y: 1900, t: 'shrine', a: 0 },
    { x: 900, y: 1150, t: 'shrine', a: 0 }
  ];
  // level ground for the big ones
  for (const [x, y, r0, r1] of [
    [1600, 1170, 95, 160],
    [1600, 1040, 46, 80],
    [1770, 1170, 40, 70],
    [455, 1150, 72, 110],
    [1950, 2268, 72, 110],
    [1150, 560, 92, 150],
    [1130, 1520, 40, 70],
    [1250, 1425, 26, 50],
    [1670, 2060, 58, 100],
    [1000, 2180, 48, 80],
    [ST[0], ST[1], 45, 80],
    [2950, 3040, 52, 85],
    [2950, 740, 32, 60]
  ])
    levelSite(x, y, r0, r1);

  /* ---------- the great bridge: the via triumphalis over the gorge, from hilltop to hilltop ---------- */
  const BX = 1600,
    yR = riverY(BX);
  let maxN = 0,
    maxS = 0;
  for (let y = yR; y > yR - 400; y -= 4) maxN = Math.max(maxN, hAt(BX, y));
  for (let y = yR; y < yR + 420; y += 4) maxS = Math.max(maxS, hAt(BX, y));
  const DECK = Math.min(60, maxN - 1, maxS - 1);
  let yN = yR - 100,
    yS = yR + 100;
  while (yN > yR - 400 && hAt(BX, yN) < DECK) yN -= 2;
  while (yS < yR + 420 && hAt(BX, yS) < DECK) yS += 2;
  marks.push({ x: BX, y: yS + 48, t: 'gate', a: 0 });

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
  // what a street keeps clear of: each landmark's own ground, plus a margin (arches stand on roads; shrines have none)
  const SHAPES = marks
    .filter(m => !['gate', 'shrine', 'obelisk'].includes(m.t))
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
  const inWorld = (x, y, m) => x > m && y > m && x < W - m && y < W - m;
  const seaside = (x, y) => x - coast(y); // metres inland from the shore

  /* ---------- the big roads ---------- */
  const PROM = 400, // the seafront avenue's x
    A1 = 850, // the north avenue's y
    A3 = 2350, // the south avenue's y
    AE = 2620; // the east avenue's x
  const AV = []; // straight avenues, for the street grids to keep off when running alongside
  const avenue = (a, b, kind, o) => {
    AV.push({ a, b, w: KINDS[kind || 'avenue'].road / 2 + KINDS[kind || 'avenue'].walk });
    return P(
      kind || 'avenue',
      [
        [a[0], a[1], 1],
        [b[0], b[1], 1]
      ],
      o
    );
  };
  avenue([PROM, 150], [PROM, 3050]); // the seafront, over the river mouth on a low bridge
  avenue([PROM, A1], [3150, A1]);
  avenue([PROM, A3], [MEGA[0] - MR - 30, A3]);
  avenue([BX, 150], [BX, C[1] - RING]);
  avenue([AE, A1], [AE, MEGA[1] - MR - 60]); // a low bridge upstream
  avenue([BX, yS], [BX, A3]);
  avenue([BX, yN], [BX, 1275], 'triumph');
  // the high bridge itself: level from one hilltop to the other
  const bridge = P(
    'avenue',
    [
      [BX, yN, 1],
      [BX, yS, 1]
    ],
    { level: 'flat', h: 8 }
  );
  AV.push({ a: [BX, yN], b: [BX, yS], w: 14 });
  // the ring street round the old core
  {
    const rg = [];
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * 2 * PI;
      rg.push([C[0] + Math.cos(a) * RING, C[1] + Math.sin(a) * RING]);
    }
    P('street', rg, { closed: true });
  }
  // rail: an aqueduct carrying the line along the north plateau, a second line north to south over the river
  P(
    'rail',
    [
      [700, 740],
      [3170, 740]
    ],
    { level: 'elev', h: 22, water: true }
  );
  P(
    'rail',
    [
      [2950, 180],
      [2950, 3000]
    ],
    { level: 'elev', h: 20 }
  );
  S.stations = [
    { x: 1250, y: 740, cover: 0 },
    { x: 2150, y: 740, cover: 0 },
    { x: 2950, y: 2000, cover: 0 }
  ];

  /* ---------- the river streets: quays at the water, a street on each quay terrace, the gorge's terraces ---------- */
  // along the river, offset to one side (north 1) by off(xr) from its middle line, sampled every 8 m
  const SN = [];
  {
    let acc = 0;
    for (let i = 0; i + 1 < RV.length; i++) {
      const dx = RV[i + 1][0] - RV[i][0],
        dy = RV[i + 1][1] - RV[i][1],
        l = Math.hypot(dx, dy);
      for (; acc < l; acc += 8) {
        const t = acc / l;
        SN.push({ x: RV[i][0] + dx * t, y: RV[i][1] + dy * t, nx: dy / l, ny: -dx / l }); // nx, ny: to the south
      }
      acc -= l;
    }
  }
  const along = (side, off) =>
    SN.map(q => {
      const o = off(q.x);
      return [q.x - side * q.nx * o, q.y - side * q.ny * o, q.x, o];
    });
  // runs of points where test holds, as paths: smooth curves through every fourth point, or straight from end to end
  const runs = (pts, test, kind, o, minLen, straight) => {
    let cur = [];
    const out = [];
    const flush = () => {
      if (cur.length >= 2) {
        let L = 0;
        for (let i = 1; i < cur.length; i++) L += Math.hypot(cur[i][0] - cur[i - 1][0], cur[i][1] - cur[i - 1][1]);
        if (L >= minLen) {
          const q = straight
            ? [
                [cur[0][0], cur[0][1], 1],
                [cur[cur.length - 1][0], cur[cur.length - 1][1], 1]
              ]
            : cur.filter((_, i) => i % 4 === 0 || i === cur.length - 1).map(p => [p[0], p[1]]);
          out.push(P(kind, q, Object.assign({}, o || {})));
        }
      }
      cur = [];
    };
    for (const p of pts) {
      if (test(p)) cur.push(p);
      else flush();
    }
    flush();
    return out;
  };
  // an offset point is good only where the river really is that far away (no loops inside the bends)
  const trueOff = p => Math.abs(riverAt(p[0], p[1]).d - p[3]) < 5;
  const bridgeClear = (x, y) => !(Math.abs(x - BX) < 18 && y > yN - 6 && y < yS + 6 && hAt(x, y) > DECK - 10);
  for (const side of [1, -1]) {
    // the quay at the water's edge, and the street on the quay terrace behind it
    runs(
      along(side, xr => HW(xr)),
      p => inWorld(p[0], p[1], 20) && seaside(p[0], p[1]) > 20 && trueOff(p) && !onMark(p[0], p[1], 2),
      'quay',
      null,
      60
    );
    runs(
      along(side, xr => HW(xr) + 22),
      p => inWorld(p[0], p[1], 20) && seaside(p[0], p[1]) > 30 && trueOff(p) && !onMark(p[0], p[1], 6),
      'street',
      null,
      60
    );
    // the gorge's terrace streets, along the slope
    for (const off of [QW + 55, QW + 120, QW + 185])
      runs(
        along(side, xr => HW(xr) + off),
        p =>
          gorgeF(p[2]) > 0.5 &&
          trueOff(p) &&
          Math.hypot(p[0] - C[0], p[1] - C[1]) > RING + 14 &&
          bridgeClear(p[0], p[1]) &&
          !onMark(p[0], p[1], 8),
        'street',
        null,
        60
      );
  }
  // across the slope, every 85 m: stairs, alleys (bridged among the Stacked insulae north of the river), an escalator
  const bridgedAlleys = [];
  {
    const KN = ['bridged', 'gstair', 'bridged', 'escal', 'bridged', 'street', 'bridged', 'alley'],
      KS = ['street', 'gstair', 'alley', 'street', 'alley'];
    let kn = 0,
      ks = 0,
      escal = 0;
    for (let i = 0; i < SN.length; i += 11) {
      const q = SN[i];
      if (gorgeF(q.x) < 0.6 || Math.abs(q.x - BX) < 60) continue;
      for (const side of [1, -1]) {
        const d0 = HW(q.x) + 22,
          d1 = HW(q.x) + QW + 185,
          pts = [];
        for (let d = d0; d <= d1 + 0.1; d += 6) pts.push([q.x - side * q.nx * d, q.y - side * q.ny * d, q.x, d]);
        let kind = side > 0 ? KN[kn++ % KN.length] : KS[ks++ % KS.length];
        if (kind === 'escal' && escal++) kind = 'alley';
        const out = runs(
          pts,
          p => Math.hypot(p[0] - C[0], p[1] - C[1]) > RING + 6 && bridgeClear(p[0], p[1]) && !onMark(p[0], p[1], 7),
          kind === 'bridged' ? 'alley' : kind,
          kind === 'bridged' ? { bridged: true } : null,
          kind === 'gstair' || kind === 'escal' ? 40 : 30,
          true
        );
        if (kind === 'bridged') bridgedAlleys.push(...out);
      }
    }
  }
  // a low bridge at quay level, downstream of the high one
  {
    const x = 1400,
      y0 = riverY(x);
    P('street', [
      [x, y0 - HW(x) - 22, 1],
      [x, y0 + HW(x) + 22, 1]
    ]);
  }

  /* ---------- the districts' streets: two families of straight streets at each district's angle ---------- */
  const district = (x, y) => {
    if (!inWorld(x, y, 40) || seaside(x, y) < 112) return -1; // west of the seafront avenue: the promenade
    const r = RF(x, y);
    if (r.d < HW(r.xr) + 30) return -1;
    if (Math.hypot(x - C[0], y - C[1]) < RING) return 0;
    if (gorgeF(r.xr) > 0.5 && r.d < DMAX(r.xr)) return -1;
    if (Math.hypot(x - MEGA[0], y - MEGA[1]) < MR + 20) return -1;
    if (r.north) {
      if (y < A1) return x < BX ? 1 : 2;
      return x < BX ? 3 : 4;
    }
    if (y > A3 && x < BX) return 7;
    return x < BX ? 5 : 6;
  };
  const DISTRICTS = [
    // id, angle, spacing across the first family, across the second, offsets
    [0, 0, 80, 70, 0, 35],
    [1, 0.14, 92, 74, 11, 23],
    [2, -0.12, 96, 76, 40, 19],
    [3, 0.3, 84, 66, 7, 31],
    [4, -0.22, 100, 80, 13, 47],
    [5, -0.2, 92, 72, 29, 3],
    [6, 0.1, 96, 78, 57, 21],
    [7, -0.08, 90, 76, 19, 41]
  ];
  for (const [id, ang, su, sv, ou, ov] of DISTRICTS) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      O = id === 0 ? C : [1600, 1600],
      R = id === 0 ? RING + 20 : 2400;
    for (const fam of [0, 1]) {
      // fam 0: lines along (ca, sa), spaced sv apart; fam 1: along (-sa, ca), spaced su apart
      const dir = fam ? [-sa, ca] : [ca, sa],
        nrm = fam ? [ca, sa] : [-sa, ca],
        sp = fam ? su : sv,
        off = fam ? ou : ov,
        par = AV.filter(a => {
          const dx = a.b[0] - a.a[0],
            dy = a.b[1] - a.a[1],
            l = Math.hypot(dx, dy) || 1;
          return Math.abs((dx * dir[0] + dy * dir[1]) / l) > 0.88;
        });
      for (let k = -Math.ceil(R / sp); k <= Math.ceil(R / sp); k++) {
        const c = off + k * sp - (id === 0 ? 0 : 0),
          pts = [];
        for (let t = -R; t <= R; t += 6) {
          const x = O[0] + nrm[0] * c + dir[0] * t,
            y = O[1] + nrm[1] * c + dir[1] * t;
          pts.push([x, y]);
        }
        const good = p =>
          district(p[0], p[1]) === id &&
          !onMark(p[0], p[1], 9) &&
          par.every(a => distSeg(p[0], p[1], a.a[0], a.a[1], a.b[0], a.b[1]) > a.w + 24) &&
          hAt(p[0], p[1]) > 0.8;
        // reach the road at each end of a run: up to 14 m on, where nothing is in the way
        const soft = p => inWorld(p[0], p[1], 10) && hAt(p[0], p[1]) > 0.8 && !onMark(p[0], p[1], 5);
        let i = 0;
        while (i < pts.length) {
          if (!good(pts[i])) {
            i++;
            continue;
          }
          let j = i;
          while (j + 1 < pts.length && good(pts[j + 1])) j++;
          let a = i,
            b = j;
          for (let e = 0; e < 2 && a > 0 && soft(pts[a - 1]); e++) a--;
          for (let e = 0; e < 2 && b < pts.length - 1 && soft(pts[b + 1]); e++) b++;
          const A = pts[a],
            B = pts[b],
            L = Math.hypot(B[0] - A[0], B[1] - A[1]);
          if (L >= 48)
            P('street', [
              [A[0], A[1], 1],
              [B[0], B[1], 1]
            ]);
          i = j + 1;
        }
      }
    }
  }

  // the Subura's lanes: a bridged alley down the middle of each block, between the district's streets
  {
    const [, ang, , sv, , ov] = DISTRICTS[4],
      dir = [Math.cos(ang), Math.sin(ang)],
      nrm = [-Math.sin(ang), Math.cos(ang)];
    for (let k = -40; k <= 40; k++) {
      const c = ov + (k + 0.5) * sv,
        pts = [];
      for (let t = -2400; t <= 2400; t += 6) pts.push([1600 + nrm[0] * c + dir[0] * t, 1600 + nrm[1] * c + dir[1] * t]);
      if (!pts.some(p => Math.hypot(p[0] - SU[0], p[1] - SU[1]) < 140)) continue;
      bridgedAlleys.push(
        ...runs(
          pts,
          p => Math.hypot(p[0] - SU[0], p[1] - SU[1]) < 140 && district(p[0], p[1]) === 4 && !onMark(p[0], p[1], 8),
          'alley',
          { bridged: true },
          50,
          true
        )
      );
    }
  }

  /* ---------- zones: what each place is, and how tall ---------- */
  const expo = (d, R, lo, hi) => {
    const t = Math.max(0, 1 - d / R);
    return lo + ((hi - lo) * (Math.exp(3.2 * t) - 1)) / (Math.exp(3.2) - 1);
  };
  const nz = (x, y, cell, salt) => vnoise(x, y, cell, salt);
  const dist = (x, y, p) => Math.hypot(x - p[0], y - p[1]);
  const Z = (t, f) => zoneByte(t, f || 1);
  const zoneAt = (x, y) => {
    const g = hAt(x, y),
      s = seaside(x, y);
    if (g < 0.4 || s < 45) return 0;
    const r = RF(x, y),
      hw = HW(r.xr),
      d = r.d,
      gf = gorgeF(r.xr);
    if (d < hw + 14) return 0;
    if (s < 100) return Z(hash2(Math.floor(y / 260), 7) > 0.7 && y % 260 < 70 ? ZT.PLAZA : ZT.PARK);
    if (dist(x, y, MEGA) < MR + 8) return Z(ZT.PLAZA);
    // under the high bridge: open ground
    if (Math.abs(x - BX) < 20 && y > yN && y < yS) return 0;
    // squares: before the forum and the emperor, round the bridging temple
    if ((Math.abs(x - BX) < 75 && y > 1214 && y < 1285) || dist(x, y, ST) < 56) return Z(ZT.PLAZA);
    const dC = dist(x, y, C);
    if (dC < 72 + 40 && Math.abs(y - 1040) < 60 && Math.abs(x - BX) < 75) return Z(ZT.PARK); // the Capitol's garden
    if (dC < RING - 2) return Z(ZT.TOWERS, 15 + 75 * Math.pow(smooth01(1 - dC / RING), 1.3));
    const dAc = dist(x, y, AC);
    if (dAc < 135 && dC > RING + 10) return Z(ZT.ACADEMY, 15 + 45 * smooth01(1 - dAc / 135));
    // the Subura: a quarter of tall Stacked insulae in the dip between the core and the first peak
    const dSu = dist(x, y, SU);
    if (dSu < 150) return Z(ZT.OLD, 10 + 12 * smooth01(1 - dSu / 150) + 4 * nz(x, y, 70, 5));
    const dA = dist(x, y, PA);
    if (dA < 300) return Z(ZT.SKY, expo(dA, 300, 24, 120));
    const dB = dist(x, y, PB);
    if (dB < 270) return Z(ZT.SKY, expo(dB, 270, 24, 92));
    for (const [hx, hy, hr] of VHILLS) {
      const dH = Math.hypot(x - hx, y - hy);
      if (dH < 55) return Z(ZT.FOREST);
      if (dH < hr) return Z(ZT.HOUSES, 1 + 6 * smooth01((1 - dH / hr) * 1.15));
    }
    if (s < 230 && (r.north ? y < 1380 : y > 1960)) return Z(ZT.HOUSES, 1 + 2 * smooth01((230 - s) / 130));
    const n1 = nz(x, y, 90, 3),
      n2 = nz(x, y, 130, 11);
    // Works: the river mouth, the warehouses on the south quay of the gorge, upstream on the north bank
    if (r.xr < 1000 && d < hw + 260) return Z(ZT.WORKS, d < hw + 110 ? 1 + (n1 > 0.5 ? 1 : 0) : 3 + 2 * n1);
    if (gf > 0.5 && !r.north && d < hw + QW + 50) return Z(ZT.WORKS, 1 + (n1 > 0.55 ? 1 : 0));
    if (r.xr > 2350 && r.north && d < hw + 200) return Z(ZT.WORKS, 1 + 4 * n1);
    // the Market quarter: the low ground between the core and the river, and the north quay of the gorge
    if (r.north && x > 1000 && x < 1380 && y > 1320) return Z(ZT.MARKET, 2 + 2 * n1);
    if (gf > 0.5 && r.north && d < hw + QW + 50 && r.xr < 1560) return Z(ZT.MARKET, 3 + n1);
    // the gorge's slopes: Stacked insulae climbing the north side, the terraced hill on the south side
    if (gf > 0.4 && d < DMAX(r.xr) + 25) {
      const up = smooth01((d - hw - QW) / 185);
      if (r.north) return n2 > 0.66 ? Z(ZT.SETBACK, 15 + 5 * n1) : Z(ZT.OLD, 8 + 23 * up * (0.75 + 0.25 * n1));
      return n2 < 0.3 ? Z(ZT.OLD, 10 + 10 * n1) : Z(ZT.SETBACK, 15 + 5 * up);
    }
    // the low city between the peaks: now and then a garden or a paved square
    const hc = hash2(Math.floor(x / 150) * 3 + 1, Math.floor(y / 150) * 7 + 2);
    if (hc > 0.94) return Z(ZT.PARK);
    if (hc > 0.925) return Z(ZT.PLAZA);
    return n2 > 0.5 ? Z(ZT.OLD, 4 + 12 * n1) : Z(ZT.SETBACK, 4 + 8 * n1);
  };
  for (let j = 0, k = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++, k++) S.zone[k] = zoneAt((i + 0.5) * ZC, (j + 0.5) * ZC);
  S.marks = marks;
  /* ---------- the boundary of light round the old core: gates where its streets cross it ---------- */
  {
    const pts = [];
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * 2 * PI + 0.07;
      pts.push({ x: C[0] + Math.cos(a) * BOUND, y: C[1] + Math.sin(a) * BOUND, c: 0 });
    }
    S.bounds = [{ pts, closed: true }];
  }

  /* ---------- viewpoints ---------- */
  const gy = (x, y, d) => Math.max(WATER, hAt(x, y)) + d,
    V = (n, x, z, y, yaw, pitch, t) => ({ n, x, z, y, yaw, pitch, t }),
    look = (x, y, tx, ty) => Math.atan2(ty - y, tx - x);
  const mh = marks.find(m => m.t === 'mhall');
  let mhTop = -Infinity;
  for (let u = -31; u <= 31; u += 4) for (const v of [-13, 0, 13]) mhTop = Math.max(mhTop, hAt(mh.x + u, mh.y + v));
  const ba = bridgedAlleys.find(p => Math.abs(p.pts[0].x - BX) < 400) || bridgedAlleys[0];
  const bam = ba ? [(ba.pts[0].x + ba.pts[1].x) / 2, (ba.pts[0].y + ba.pts[1].y) / 2] : [1400, 1450];
  const baYaw = ba ? Math.atan2(ba.pts[1].y - ba.pts[0].y, ba.pts[1].x - ba.pts[0].x) + PI : -PI / 2;
  S.views = [
    V('The gorge from the high bridge, to the sea', BX, yR, DECK + 1.7, PI, -0.1, 18.2),
    V('Upstream from the high bridge', BX, yR + 30, DECK + 1.7, 0, -0.12, 9.5),
    V(
      'The high bridge from the north quay',
      1430,
      bankY(1430, 1, 6),
      QY + 1.7,
      look(1430, bankY(1430, 1, 6), BX, yR),
      0.28,
      17
    ),
    V(
      'Skyline peaks from the south hill',
      1640,
      1990,
      gy(1640, 1990, 45),
      look(1640, 1990, PA[0], PA[1]) - 0.35,
      -0.02,
      16.5
    ),
    V('Imperial downtown from the low city', 2100, 1150, gy(2100, 1150, 2), look(2100, 1150, PA[0], PA[1]), 0.32, 15),
    V('The forum, from the emperor of light', BX, 1278, gy(BX, 1278, 2.5), -PI / 2, 0.06, 10.5),
    V('Market hall: the nave', mh.x - 24, mh.y, mhTop + 2.0, 0, 0.05, 12),
    V('Harbour and lighthouse', PROM, 1700, gy(PROM, 1700, 7), look(PROM, 1700, coast(1560) - 30, 1520), -0.04, 18.5),
    V('Villa hill above the sea', 760, 860, gy(760, 860, 25), PI, -0.16, 19),
    V('The old core at night', BX, yN + 40, DECK + 30, -PI / 2, -0.1, 22),
    V('Bridged alleys in the Stacked insulae', bam[0], bam[1], gy(bam[0], bam[1], 1.7), baYaw, 0.38, 20.5),
    V('The whole city from over the sea', 120, 1650, 260, 0, -0.2, 17),
    V('Megastructure from the south avenue', 2200, A3, gy(2200, A3, 2), look(2200, A3, MEGA[0], MEGA[1]), 0.2, 16)
  ];
  S.spawn = { x: BX, y: 1300, a: PI / 2 };
  S.sun = 17.5;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}
