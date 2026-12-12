function exampleCity() {
  setWorld(1600);
  const rcx = y => 760 + 120 * Math.sin((y - 200) / 230) + 40 * Math.sin(y / 97);
  for (let j = 0; j < HV; j++)
    for (let i = 0; i < HV; i++) {
      const x = i * HC,
        y = j * HC;
      const land =
        5 +
        1.2 * Math.sin(x / 170) * Math.cos(y / 210) +
        46 * Math.exp(-((x - 1230) ** 2 + (y - 330) ** 2) / (2 * 210 * 210));
      const r = Math.abs(x - rcx(y));
      S.hm[j * HV + i] = r < 34 ? -4 : r < 78 ? lerp(-4, land, smooth01((r - 34) / 44)) : land;
    }
  const P = (kind, pts, o) =>
    S.paths.push(
      Object.assign(
        {
          id: nextId++,
          kind,
          level: 'ground',
          h: 8,
          closed: false,
          pts: pts.map(q => ({ x: q[0], y: q[1], c: q[2] ? 1 : 0 }))
        },
        o || {}
      )
    );
  S.paths = [];
  const quayW = [],
    quayE = [];
  for (let y = 330; y <= 1290; y += 120) {
    quayW.push([rcx(y) - 112, y]);
    quayE.push([rcx(y) + 112, y]);
  }
  P('street', quayW);
  P('street', quayE);
  const by = 815,
    bx = rcx(by);
  P('avenue', [
    [110, 838],
    [450, 824],
    [bx, by],
    [1060, 806],
    [1500, 772]
  ]);
  P('street', [
    [150, 560, 1],
    [1450, 560, 1]
  ]);
  P('street', [
    [150, 1090, 1],
    [1450, 1090, 1]
  ]);
  for (const y of [440, 690, 960, 1210]) {
    P('street', [
      [150, y, 1],
      [rcx(y) - 112, y, 1]
    ]);
    P('street', [
      [rcx(y) + 112, y, 1],
      [1450, y, 1]
    ]);
  }
  for (const x of [150, 270, 390])
    P('street', [
      [x, 330, 1],
      [x, 1290, 1]
    ]);
  for (const x of [1080, 1210, 1330, 1450])
    P('street', [
      [x, 330, 1],
      [x, 1290, 1]
    ]);
  P('street', [
    [150, 330, 1],
    [rcx(330) - 112, 330, 1]
  ]);
  P('street', [
    [rcx(330) + 112, 330, 1],
    [1450, 330, 1]
  ]);
  P('street', [
    [150, 1290, 1],
    [rcx(1290) - 112, 1290, 1]
  ]);
  P('street', [
    [rcx(1290) + 112, 1290, 1],
    [1450, 1290, 1]
  ]);
  P('alley', [
    [1330, 330],
    [1370, 250],
    [1310, 170],
    [1200, 150],
    [1120, 220],
    [1150, 330]
  ]);
  P(
    'rail',
    [
      [30, 1450],
      [330, 1310],
      [620, 1150],
      [bx + 60, 1010],
      [1130, 890],
      [1380, 640],
      [1570, 300]
    ],
    { level: 'elev', h: 10 }
  );
  for (let j = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++) {
      const x = (i + 0.5) * ZC,
        y = (j + 0.5) * ZC,
        r = Math.abs(x - rcx(y));
      const d1 = Math.hypot(x - 1145, y - 745),
        d2 = Math.hypot(x - 330, y - 890),
        dh = Math.hypot(x - 1230, y - 330);
      let z = 0;
      if (x > 150 && x < 1450 && y > 330 && y < 1290) {
        if (r < 108) z = zoneByte(ZT.PARK);
        else if (x > 1080 && x < 1210 && y > 690 && y < 806) z = zoneByte(ZT.PLAZA);
        else if (x > 270 && x < 390 && y > 560 && y < 690) z = zoneByte(ZT.PARK);
        else if (d1 < 75) z = zoneByte(ZT.TOWERS, 66);
        else if (d1 < 165) z = zoneByte(ZT.TOWERS, 42);
        else if (d2 < 95) z = zoneByte(ZT.TOWERS, 33);
        else if (d1 < 330) z = zoneByte(ZT.SETBACK, 7);
        else if (d2 < 250) z = zoneByte(ZT.PARIS, 7);
        else if (y > 440 && y < 1210 && x > 270 && x < 1330) z = zoneByte(ZT.SETBACK, 5);
        else z = zoneByte(ZT.HOUSES, 2);
        if (dh < 150) z = zoneByte(ZT.FOREST);
      } else if (dh < 330 || y < 190 || x < 95 + 30 * Math.sin(y / 70)) z = zoneByte(ZT.FOREST);
      S.zone[j * ZN + i] = z;
    }
  S.stations = [{ x: 1130, y: 890 }];
  S.marks = [{ x: 1145, y: 748, t: 'strand', a: 0.4 }];
  S.spawn = { x: bx, y: by, a: 0 };
  S.sun = 8;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}

/* a terraced peninsula between two rivers: steep ground, contour streets, escalators, rail through a building, old town */
function hillCity() {
  setWorld(1600);
  const ys = x => 1240 + 55 * Math.sin(x / 290),
    xe = y => 1290 + 45 * Math.sin(y / 240 + 1);
  const dS = (x, y) => ys(x) - y,
    dE = (x, y) => xe(y) - x,
    dist = (x, y) => Math.min(dS(x, y), dE(x, y));
  for (let j = 0; j < HV; j++)
    for (let i = 0; i < HV; i++) {
      const x = i * HC,
        y = j * HC,
        d = dist(x, y);
      let h;
      if (d < 0) h = Math.max(-6, d * 0.3) - 0.3;
      else if (d < 14) h = lerp(0.4, 4, smooth01(d / 14));
      else {
        const r = Math.min(d, 600) / 96,
          k = Math.floor(r),
          f = r - k;
        h = 4 + 12 * (k + smooth01((f - 0.62) / 0.38));
      }
      S.hm[j * HV + i] = h;
    }
  S.paths = [];
  S.stations = [];
  S.marks = [];
  S.views = [];
  const P = (kind, pts, o) =>
    S.paths.push(
      Object.assign(
        {
          id: nextId++,
          kind,
          level: 'ground',
          h: 8,
          closed: false,
          pts: pts.map(q => ({ x: q[0], y: q[1], c: q[2] ? 1 : 0 }))
        },
        o || {}
      )
    );
  const contour = (D, x0) => {
    const pts = [],
      xc = 1290 - D - 30;
    for (let x = x0; x < xc - 70; x += 150) pts.push([x, ys(x) - D]);
    const yc = ys(xc) - D;
    pts.push([xe(yc) - D - 26, yc + 26]);
    for (let y = yc - 110; y > 70; y -= 150) pts.push([xe(y) - D, y]);
    return pts;
  };
  P('street', contour(30, 60));
  P('avenue', contour(126, 60));
  for (const D of [222, 318, 414, 510]) P('street', contour(D, 60));
  for (const x of [250, 780])
    P('alley', [
      [x, ys(x) - 30, 1],
      [x, ys(x) - 510, 1]
    ]);
  for (const y of [330, 760])
    P('alley', [
      [xe(y) - 30, y, 1],
      [xe(y) - 510, y, 1]
    ]);
  for (const x of [470, 940])
    P('escal', [
      [x, ys(x) - 34, 1],
      [x, ys(x) - 506, 1]
    ]);
  P('escal', [
    [xe(540) - 34, 540, 1],
    [xe(540) - 410, 540, 1]
  ]);
  P(
    'foot',
    [
      [880, ys(880) - 318, 1],
      [880, ys(880) - 200, 1]
    ],
    { level: 'flat' }
  );
  P(
    'avenue',
    [
      [660, ys(660) - 126, 1],
      [660, 1595, 1]
    ],
    { level: 'bridge' }
  );
  const rail = [];
  for (let x = 20; x < 1000; x += 160) rail.push([x, ys(x) - 174]);
  rail.push([1090, ys(1090) - 168], [1290, 1080], [1590, 1040]);
  P('rail', rail, { level: 'elev', h: 14 });
  S.stations = [
    { x: 500, y: ys(500) - 174, cover: 1 },
    { x: 980, y: ys(980) - 174, cover: 0 }
  ];
  for (let j = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++) {
      const x = (i + 0.5) * ZC,
        y = (j + 0.5) * ZC,
        d = dist(x, y),
        ds = dS(x, y),
        de = dE(x, y);
      let z = 0;
      if (d < 0) z = 0;
      else if (d < 16) z = zoneByte(ZT.PARK);
      else if (ds < 300 && de < 300) z = zoneByte(ZT.TOWERS, ds < 190 && de < 190 ? 66 : 45);
      else if (d < 96) z = zoneByte(ZT.OLD, 2);
      else if (d < 192)
        z = Math.hypot(x - 820, y - (ys(820) - 140)) < 56 ? zoneByte(ZT.OLD, 2) : zoneByte(ZT.SETBACK, 9);
      else if (d < 288)
        z = Math.hypot(x - 600, y - (ys(600) - 240)) < 74 ? zoneByte(ZT.TOWERS, 48) : zoneByte(ZT.SETBACK, 7);
      else if (d < 384)
        z = Math.hypot(x - (xe(420) - 336), y - 420) < 70 ? zoneByte(ZT.TOWERS, 39) : zoneByte(ZT.SETBACK, 6);
      else if (d < 480) z = zoneByte(ZT.SETBACK, 5);
      else if (d < 576) z = zoneByte(ZT.HOUSES, 3);
      else if (Math.hypot(x - 330, y - 330) < 64) z = zoneByte(ZT.PLAZA);
      else z = d < 700 ? zoneByte(ZT.PARK) : zoneByte(ZT.FOREST);
      S.zone[j * ZN + i] = z;
    }
  S.marks = [
    { x: 330, y: 330, t: 'temple', a: 0.78 },
    { x: 640, y: 640, t: 'pagoda', a: 0 },
    { x: 560, y: ys(560) - 62, t: 'gate', a: 0.1 },
    { x: 820, y: ys(820) - 150, t: 'pagoda', a: 0 },
    { x: 1150, y: 1090, t: 'strand', a: 0.3 },
    { x: 170, y: 640, t: 'mast', a: 0 }
  ];
  S.spawn = { x: 660, y: 1410, a: -Math.PI / 2 };
  S.sun = 16.5;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}

/* Rome that never fell: the Tiber on the west, the forum in the middle, the Palatine with the palace to the south,
   the Subura's stacked towers to the north-east, the Campus Martius with its temples by the river bend, aqueducts carrying maglevs */
function romeCity() {
  setWorld(1600);
  const rcx = y => 330 + 150 * Math.sin(y / 330 + 0.4);
  const bump = (x, y, cx, cy, r, h) => h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r));
  for (let j = 0; j < HV; j++)
    for (let i = 0; i < HV; i++) {
      const x = i * HC,
        y = j * HC,
        dP = Math.hypot(x - 820, y - 1140);
      const land =
        6 +
        1.5 * Math.sin(x / 190) * Math.cos(y / 230) +
        32 * smooth01((215 - dP) / 105) +
        bump(x, y, 640, 890, 55, 14) +
        bump(x, y, 1200, 700, 240, 7) +
        bump(x, y, 1390, 240, 190, 20);
      const r = Math.abs(x - rcx(y));
      S.hm[j * HV + i] = r < 36 ? -4 : r < 80 ? lerp(-4, land, smooth01((r - 36) / 44)) : land;
    }
  S.paths = [];
  S.stations = [];
  S.marks = [];
  S.views = [];
  const P = (kind, pts, o) =>
    S.paths.push(
      Object.assign(
        {
          id: nextId++,
          kind,
          level: 'ground',
          h: 8,
          closed: false,
          pts: pts.map(q => ({ x: q[0], y: q[1], c: q[2] ? 1 : 0 }))
        },
        o || {}
      )
    );
  const dPal = (x, y) => Math.hypot(x - 820, y - 1140);
  const inForum = (x, y) => x > 690 && x < 950 && y > 700 && y < 805;
  const MEGA = [1290, 1120],
    AMPH = [1000, 380],
    THERM = [600, 700];
  const ok = (x, y) => {
    const r = x - rcx(y);
    return (
      Math.abs(r) > 100 &&
      dPal(x, y) > 232 &&
      !inForum(x, y) &&
      x > 60 &&
      x < 1540 &&
      y > 60 &&
      y < 1540 &&
      Math.hypot(x - MEGA[0], y - MEGA[1]) > 238 &&
      Math.hypot(x - AMPH[0], y - AMPH[1]) > 92 &&
      Math.hypot(x - THERM[0], y - THERM[1]) > 82
    );
  };
  const runs = (horiz, c, a0, a1, kind, test) => {
    let start = null,
      prev = null;
    for (let s = a0; s <= a1 + 0.1; s += 10) {
      const x = horiz ? s : c,
        y = horiz ? c : s,
        good = s <= a1 && test(x, y);
      if (good && start === null) start = s;
      if (!good && start !== null) {
        if (prev - start >= 60)
          P(
            kind,
            horiz
              ? [
                  [start, c, 1],
                  [prev, c, 1]
                ]
              : [
                  [c, start, 1],
                  [c, prev, 1]
                ]
          );
        start = null;
      }
      prev = s;
    }
  };
  // main axes: the decumanus over the forum and across the river, the cardo down to the Palatine, radial vias
  P('avenue', [
    [60, 812, 1],
    [1470, 812, 1]
  ]);
  P('avenue', [
    [60, 420, 1],
    [1540, 420, 1]
  ]);
  P('triumph', [
    [820, 60, 1],
    [820, 925, 1]
  ]); // the processional way to the palace
  P('avenue', [
    [950, 760],
    [1110, 600],
    [1300, 400],
    [1540, 190]
  ]);
  P('avenue', [
    [608, 1160],
    [470, 1210]
  ]);
  // the Palatine ring, and an escalator up the hill to the palace terraces
  const ring = [];
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * 2 * Math.PI;
    ring.push([820 + Math.cos(a) * 215, 1140 + Math.sin(a) * 215]);
  }
  P('street', ring, { closed: true });
  P('escal', [
    [820, 928, 1],
    [820, 1082, 1]
  ]);
  P('gstair', [
    [820, 1198, 1],
    [820, 1352, 1]
  ]); // the two halves of the hill stay separate blocks
  // river quays
  const qW = [],
    qE = [];
  for (let y = 80; y <= 1530; y += 110) {
    qE.push([rcx(y) + 92, y]);
    qW.push([rcx(y) - 92, y]);
  }
  P('street', qE);
  P('street', qW);
  // street grid, and the Subura's narrow vici
  const away = (v, list) => list.every(a => Math.abs(v - a) > 30);
  for (let y = 140; y < 1540; y += 115) if (away(y, [812, 420])) runs(true, y, 60, 1540, 'street', ok);
  for (let x = 150; x < 1540; x += 115) if (away(x, [820])) runs(false, x, 60, 1540, 'street', ok);
  const sub = (x, y) => ok(x, y) && Math.hypot(x - 1110, y - 560) < 220;
  for (let y = 197; y < 800; y += 115) runs(true, y, 880, 1340, 'alley', sub);
  for (let x = 207; x < 1540; x += 115)
    runs(false, x, 330, 790, 'alley', (x, y) => sub(x, y) && Math.abs(y - 485) > 20);
  // excavated streets: a trench through the Subura, a glass deck in the forum, a cryptoporticus on the Palatine
  for (let k = S.paths.length - 1; k >= 0; k--) {
    const q = S.paths[k];
    if (q.kind !== 'street' || q.pts.length !== 2 || q.pts[0].y !== 485 || q.pts[1].y !== 485) continue;
    const x0 = Math.min(q.pts[0].x, q.pts[1].x),
      x1 = Math.max(q.pts[0].x, q.pts[1].x);
    if (x1 <= 955 || x0 >= 1300) continue;
    S.paths.splice(k, 1);
    if (955 - x0 >= 40)
      P('street', [
        [x0, 485, 1],
        [955, 485, 1]
      ]);
    if (x1 - 1300 >= 40)
      P('street', [
        [1300, 485, 1],
        [x1, 485, 1]
      ]);
  }
  P('trench', [
    [955, 485, 1],
    [1300, 485, 1]
  ]);
  P('glassvia', [
    [700, 725, 1],
    [815, 725, 1]
  ]);
  P('crypto', [
    [720, 1060, 1],
    [920, 1060, 1]
  ]);
  // aqueducts carrying maglev lines; the southern one is tall enough for two tiers of arches
  P(
    'rail',
    [
      [1590, 640],
      [1380, 660],
      [1180, 600],
      [1020, 540],
      [880, 470],
      [700, 330],
      [560, 250],
      [300, 200],
      [30, 160]
    ],
    { level: 'elev', h: 22, water: true }
  );
  P(
    'rail',
    [
      [1062, 1000],
      [920, 900],
      [700, 920],
      [560, 1000],
      [360, 1080],
      [30, 1150]
    ],
    { level: 'elev', h: 30, water: true }
  );
  S.stations = [
    { x: 1128, y: 581, cover: 0 },
    { x: 700, y: 920, cover: 0 }
  ];
  for (let j = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++) {
      const x = (i + 0.5) * ZC,
        y = (j + 0.5) * ZC,
        r = x - rcx(y),
        dF = Math.hypot(x - 820, y - 760),
        dP = dPal(x, y);
      const dS = Math.hypot(x - 1110, y - 560),
        dC = Math.hypot(x - 560, y - 560),
        dSE = Math.hypot(x - 1290, y - 1120),
        dPin = Math.hypot(x - 1390, y - 240);
      let z;
      if (Math.abs(r) < 92) z = zoneByte(ZT.PARK);
      else if (x < 50 || y < 50 || x > 1550 || y > 1550) z = zoneByte(ZT.FOREST);
      else if (dPin < 180) z = zoneByte(ZT.SKY, 84);
      else if (dPin < 215) z = zoneByte(ZT.PARK);
      else if (dP < 140)
        z = zoneByte(ZT.PARK); // palace gardens on the hilltop
      else if (dP < 205)
        z = zoneByte(ZT.HOUSES, 3); // villas round the rim
      else if (dP < 230) z = zoneByte(ZT.PARK);
      else if (inForum(x, y)) z = zoneByte(ZT.PLAZA);
      else if (Math.hypot(x - 640, y - 890) < 58) z = zoneByte(ZT.PARK);
      else if (dF < 265 && r > 0) z = zoneByte(ZT.PDOWN, 36);
      else if (dS < 235)
        z =
          (((x / 115) | 0) + ((y / 115) | 0)) % 3 === 0 ? zoneByte(ZT.PARIS, 18) : zoneByte(ZT.OLD, dS < 120 ? 20 : 15);
      else if (dC < 215 && r > 0) z = dC < 110 ? zoneByte(ZT.DECK, 39) : zoneByte(ZT.TOWERS, 54);
      else if (r < 0) z = zoneByte(ZT.SETBACK, y > 1000 ? 6 : 9);
      else if (x < 640 && y > 1040) z = zoneByte(ZT.SETBACK, 6);
      else z = zoneByte(ZT.SETBACK, clamp(Math.round(15 - dF / 110), 8, 14));
      S.zone[j * ZN + i] = z;
    }
  S.marks = [
    { x: 820, y: 1140, t: 'mast', a: 0 },
    { x: 880, y: 752, t: 'strand', a: 0 },
    { x: 700, y: 812, t: 'gate', a: -Math.PI / 2 },
    { x: 965, y: 812, t: 'gate', a: -Math.PI / 2 },
    { x: 820, y: 900, t: 'gate', a: 0 },
    { x: 640, y: 890, t: 'temple', a: 0 },
    { x: 1250, y: 866, t: 'pagoda', a: 0 },
    { x: 480, y: 870, t: 'pagoda', a: 0 },
    { x: MEGA[0], y: MEGA[1], t: 'mega', a: 0 },
    { x: AMPH[0], y: AMPH[1], t: 'amph', a: 0.3 },
    { x: 720, y: 1230, t: 'sanct', a: Math.PI },
    { x: 310, y: 545, t: 'capitol', a: 0 },
    { x: 430, y: 1355, t: 'cavea', a: Math.PI },
    { x: 250, y: 1400, t: 'colossus', a: 0 },
    { x: 250, y: 305, t: 'hcol', a: 0 },
    { x: 140, y: 1420, t: 'harbour', a: Math.PI / 2 },
    { x: THERM[0], y: THERM[1], t: 'thermae', a: 0 },
    { x: 1029, y: 977, t: 'basilica', a: 0 },
    { x: 1480, y: 650, t: 'rotunda', a: 0 },
    { x: 760, y: 752, t: 'obelisk', a: 0 },
    { x: 820, y: 420, t: 'obelisk', a: 0 },
    { x: 1490, y: 812, t: 'nymph', a: -Math.PI / 2 }
  ];
  S.spawn = { x: 600, y: 815, a: 0 };
  S.sun = 17.25;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}

/* The showcase: everything Neo Rome can do in one city. A narrow river between stone embankments with a lower walk,
   bridges at every height and some over each other, and five views recreated from the inspiration pictures. */
function showcaseCity() {
  setWorld(1600);
  const rcx = y => 800 + 110 * Math.sin(y / 280 + 0.3);
  const bump = (x, y, cx, cy, r, h) => h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r));
  const CAP = [470, 560],
    H2 = [410, 1060],
    AMPH = [1180, 1275];
  const land = (x, y) =>
    6 +
    1.2 * Math.sin(x / 170) * Math.cos(y / 210) +
    bump(x, y, CAP[0], CAP[1], 95, 34) +
    bump(x, y, H2[0], H2[1], 100, 26);
  for (let j = 0; j < HV; j++)
    for (let i = 0; i < HV; i++) {
      const x = i * HC,
        y = j * HC,
        r = Math.abs(x - rcx(y)),
        L = land(x, y);
      S.hm[j * HV + i] = r < 23 ? -4 : r < 31 ? lerp(-4, L, smooth01((r - 23) / 8)) : L;
    }
  levelSite(450, 870, 72, 110); // a terrace for the baths
  levelSite(774, 1337, 72, 110); // and one for the pool hall
  S.paths = [];
  S.stations = [];
  S.marks = [];
  S.views = [];
  const P = (kind, pts, o) =>
    S.paths.push(
      Object.assign(
        {
          id: nextId++,
          kind,
          level: 'ground',
          h: 8,
          closed: false,
          pts: pts.map(q => ({ x: q[0], y: q[1], c: q[2] ? 1 : 0 }))
        },
        o || {}
      )
    );
  // the embankments and the streets along them
  for (const sg of [-1, 1]) {
    const q = [],
      st = [];
    for (let y = 20; y <= 1580; y += 40) {
      q.push([rcx(y) + sg * 22, y]);
      st.push([rcx(y) + sg * 37, y]);
    }
    P('quay', q);
    P('street', st);
  }
  // bridges: low ones at street level, high ones on arcades, and some crossing over others
  P('avenue', [
    [60, 200, 1],
    [1540, 200, 1]
  ]); // low
  // the garden avenue: dug three storeys deep, arcades and hanging gardens down its sides, the cross streets bridge over it
  P('gardenvia', [
    [60, 800, 1],
    [560, 800, 1]
  ]);
  P('triumph', [
    [560, 800, 1],
    [1480, 800, 1]
  ]); // photo 1: the via triumphalis, low over the river
  P(
    'street',
    [
      [600, 300],
      [830, 410],
      [1050, 520]
    ],
    { level: 'elev', h: 40 }
  ); // high, over the aqueduct
  P(
    'rail',
    [
      [30, 360],
      [330, 370],
      [600, 400],
      [800, 430],
      [1000, 470],
      [1300, 520],
      [1570, 520]
    ],
    { level: 'elev', h: 24, water: true }
  ); // aqueduct with water
  P(
    'street',
    [
      [600, 690],
      [800, 790],
      [1000, 900]
    ],
    { level: 'elev', h: 44 }
  ); // high, over the low via
  P(
    'foot',
    [
      [rcx(1000) - 70, 1000],
      [rcx(1000) + 70, 1000]
    ],
    { level: 'elev', h: 14 }
  ); // footbridge
  P('street', [
    [600, 1180, 1],
    [1050, 1180, 1]
  ]); // low
  P(
    'rail',
    [
      [560, 1330],
      [700, 1260],
      [1000, 1180],
      [1560, 1150]
    ],
    { level: 'elev', h: 46 }
  ); // maglev high over the low bridge
  P('avenue', [
    [60, 1460, 1],
    [1540, 1460, 1]
  ]); // low
  // photo 4: an avenue to the amphitheatre through a triumphal arch, elevated lines on both sides
  P('avenue', [
    [1180, 800, 1],
    [1180, 1195, 1]
  ]);
  P(
    'rail',
    [
      [1140, 830],
      [1140, 1190]
    ],
    { level: 'elev', h: 14 }
  );
  P(
    'rail',
    [
      [1222, 830],
      [1222, 1190]
    ],
    { level: 'elev', h: 14 }
  );
  // photo 7: a grand stairway down from the Capitol to the baths; photo 3: up from the cavea to the white towers, a curved high street across it
  P('gstair', [
    [450, 625, 1],
    [450, 768, 1]
  ]);
  P('gstair', [
    [410, 1252, 1],
    [410, 1122, 1]
  ]);
  P(
    'street',
    [
      [285, 1205],
      [410, 1182],
      [535, 1205]
    ],
    { level: 'elev', h: 12 }
  );
  {
    const rg = [];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 2 * Math.PI;
      rg.push([H2[0] + Math.cos(a) * 86, H2[1] + Math.sin(a) * 86]);
    }
    P('street', rg, { closed: true });
  }
  // street grid
  const marks = [
    { x: CAP[0], y: CAP[1], t: 'capitol', a: Math.PI / 2 },
    { x: 490, y: 640, t: 'hcol', a: 0 },
    { x: 450, y: 870, t: 'thermae', a: 0 },
    { x: 774, y: 1337, t: 'poolhall', a: -1.722 }, // on the river quay, facing it; chosen so that no other block changes
    { x: 410, y: 1300, t: 'cavea', a: Math.PI },
    { x: 560, y: 1060, t: 'sanct', a: Math.PI / 2 },
    { x: AMPH[0], y: AMPH[1], t: 'amph', a: 0 },
    { x: 1180, y: 1110, t: 'gate', a: 0 },
    { x: 1060, y: 800, t: 'gate', a: -Math.PI / 2 },
    { x: 1525, y: 800, t: 'pagoda', a: -Math.PI / 2 },
    { x: 1000, y: 735, t: 'colossus', a: Math.PI / 2 },
    { x: rcx(1060) + 82, y: 1060, t: 'nymph', a: -Math.PI / 2 },
    { x: 960, y: 630, t: 'obelisk', a: 0 },
    { x: 1330, y: 1460, t: 'obelisk', a: 0 }
  ];
  // The streets stop 60 m from the baths' centre, as they did round the smaller baths: the side streets then end at
  // its flank walls. Stopping them short of the larger footprint left stubs that the block tracer could not close,
  // and the land round the baths stayed bare.
  const CLEAR = { thermae: 60 };
  const avoid = (x, y) =>
    marks.some(m => Math.hypot(x - m.x, y - m.y) < (CLEAR[m.t] || (MARKS[m.t] || MARKS.gate).r + 10));
  const ok = (x, y) =>
    Math.abs(x - rcx(y)) > 52 &&
    x > 60 &&
    x < 1540 &&
    y > 60 &&
    y < 1540 &&
    !avoid(x, y) &&
    Math.hypot(x - CAP[0], y - CAP[1]) > 75 &&
    Math.hypot(x - H2[0], y - H2[1]) > 80 &&
    !(Math.abs(x - 450) < 30 && y > 600 && y < 790) &&
    !(Math.abs(x - 410) < 30 && y > 1100 && y < 1270) &&
    Math.abs(x - 1180) > 70 + (y > 790 && y < 1200 ? 0 : 1e9) * 0;
  const runs = (horiz, c, a0, a1, kind, test) => {
    let start = null,
      prev = null;
    for (let s2 = a0; s2 <= a1 + 0.1; s2 += 10) {
      const x = horiz ? s2 : c,
        y = horiz ? c : s2,
        good = s2 <= a1 && test(x, y);
      if (good && start === null) start = s2;
      if (!good && start !== null) {
        if (prev - start >= 60)
          P(
            kind,
            horiz
              ? [
                  [start, c, 1],
                  [prev, c, 1]
                ]
              : [
                  [c, start, 1],
                  [c, prev, 1]
                ]
          );
        start = null;
      }
      prev = s2;
    }
  };
  const away = (v, list) => list.every(a => Math.abs(v - a) > 34);
  for (let y = 95; y < 1540; y += 115)
    if (away(y, [200, 800, 1180, 1460]))
      runs(true, y, 60, 1540, 'street', (x, yy) => ok(x, yy) && !(x > 1100 && x < 1260 && yy > 790 && yy < 1360));
  for (let x = 110; x < 1540; x += 115)
    if (away(x, [1180, 1140, 1222]))
      runs(
        false,
        x,
        60,
        1540,
        'street',
        (xx, y) => ok(xx, y) && !(Math.abs(y - 800) < 16) && !(xx > 900 && xx < 1500 && y > 690 && y < 910)
      );
  S.stations = [
    { x: 1000, y: 470, cover: 0 },
    { x: 1140, y: 1000, cover: 0 }
  ];
  // zones
  for (let j = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++) {
      const x = (i + 0.5) * ZC,
        y = (j + 0.5) * ZC,
        r = Math.abs(x - rcx(y)),
        dC = Math.hypot(x - CAP[0], y - CAP[1]),
        d2 = Math.hypot(x - H2[0], y - H2[1]),
        dA = Math.hypot(x - AMPH[0], y - AMPH[1]);
      let z;
      if (r < 45) z = zoneByte(ZT.PLAZA);
      else if (x < 45 || y < 45 || x > 1555 || y > 1555) z = zoneByte(ZT.FOREST);
      else if (dC < 72) z = zoneByte(ZT.PARK);
      else if (dC < 125) z = zoneByte(ZT.HOUSES, 3);
      else if (d2 < 82) z = zoneByte(ZT.SKY, 70);
      else if (d2 < 128) z = zoneByte(ZT.HOUSES, 2);
      else if (x > 880 && x < 1500 && Math.abs(y - 800) < 125) z = zoneByte(ZT.SKY, 76);
      else if (dA < 96) z = zoneByte(ZT.PLAZA);
      else if (dA < 270 || (x > 1080 && x < 1300 && y > 900 && y < 1300)) z = zoneByte(ZT.SKY, 58);
      else if (x > 860 && y < 650) z = zoneByte(ZT.TOWERS, 48);
      else if (x > 860) z = zoneByte(ZT.OLD, 18);
      else if (y < 470) z = zoneByte(ZT.PARIS, 18);
      else if (Math.hypot(x - 410, y - 1370) < 62) z = zoneByte(ZT.PLAZA);
      else if (y > 1340 && x < 700) z = zoneByte(ZT.SETBACK, 6);
      else if (y > 1340) z = zoneByte(ZT.PDOWN, 30);
      else z = zoneByte(ZT.SETBACK, 9);
      S.zone[j * ZN + i] = z;
    }
  S.marks = marks;
  // the recreated views and a few more, ready in the Viewpoints list
  const gy = (x, y, d) => Math.max(WATER, land(x, y)) + d;
  S.views = [
    {
      n: 'Photo 1: the via triumphalis',
      x: 905,
      z: 800,
      y: gy(905, 800, 2),
      yaw: 0,
      pitch: 0.1,
      t: 17.6
    },
    {
      n: 'Photo 2: from the Capitol steps',
      x: 500,
      z: 586,
      y: gy(470, 560, 9.6),
      yaw: -0.5,
      pitch: -0.1,
      t: 18.6
    },
    {
      n: 'Photo 3: cavea, stair and white towers',
      x: 410,
      z: 1430,
      y: 62,
      yaw: -1.5708,
      pitch: -0.2,
      t: 11
    },
    {
      n: 'Photo 4: neon avenue to the arena',
      x: 1180,
      z: 985,
      y: 24,
      yaw: 1.5708,
      pitch: -0.1,
      t: 21.6
    },
    {
      n: 'Photo 7: down the stair to the baths',
      x: 450,
      z: 618,
      y: gy(450, 618, 3),
      yaw: 1.5708,
      pitch: -0.2,
      t: 12
    },
    {
      n: 'River: bridges over bridges',
      x: rcx(735) + 18,
      z: 735,
      y: WATER + 3.2,
      yaw: 1.5708,
      pitch: 0.22,
      t: 19.2
    },
    {
      n: 'River at night, from above',
      x: rcx(480),
      z: 470,
      y: 70,
      yaw: 1.5708,
      pitch: -0.28,
      t: 21.8
    },
    {
      n: 'Skyline and airships',
      x: 700,
      z: 1020,
      y: 150,
      yaw: -0.35,
      pitch: -0.05,
      t: 16.5
    },
    { n: 'Baths: in the cold hall', x: 450, z: 849, y: 10.2, yaw: 1.57, pitch: 0.26, t: 12 },
    { n: 'Pool hall: from the quay', x: 721.4, z: 1336.9, y: 6.7, yaw: 0.38, pitch: 0.22, t: 12 },
    { n: 'Pool hall: inside', x: 742.7, z: 1350.9, y: 7.8, yaw: -0.35, pitch: -0.02, t: 12 }
  ];
  S.spawn = { x: 905, y: 800, a: 0 };
  S.sun = 17.6;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}

('use strict');
const $ = id => document.getElementById(id);
const APP = { view: 'map' };

/* ================= history ================= */
const Hist = { undo: [], redo: [], cur: null };
