/* The megastructure city: the imperial megastructure in the middle of a Roman city, eight levels and 640 m of brick
   and steel. A forum ring round its foot, a via triumphalis running up to it from the south, radial avenues, an
   aqueduct carrying a maglev line past it, an imperial skyline in the north-east for scale, villas and a terraced
   sanctuary on a hill in the west. Saved views look at it from the city, inside its levels and under its dome. */
function megaCity() {
  setWorld(1600);
  const C = [800, 800],
    NL = 8,
    dC = (x, y) => Math.hypot(x - C[0], y - C[1]);
  const bump = (x, y, cx, cy, r, h) => h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r));
  const land = (x, y) =>
    6 + 1.1 * Math.sin(x / 180) * Math.cos(y / 220) + bump(x, y, 280, 1100, 130, 30) + bump(x, y, 1330, 1320, 160, 8);
  for (let j = 0; j < HV; j++)
    for (let i = 0; i < HV; i++) {
      const x = i * HC,
        y = j * HC,
        // the ground under the megastructure is levelled
        f = smooth01((dC(x, y) - 280) / 60);
      S.hm[j * HV + i] = lerp(6, land(x, y), f);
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
  const circle = (r, n, a0) => {
    const o = [];
    for (let k = 0; k < n; k++) {
      const a = (a0 || 0) + (k / n) * 2 * Math.PI;
      o.push([C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]);
    }
    return o;
  };
  // the forum ring round the foot of the megastructure, and a second ring street further out
  P('avenue', circle(318, 24), { closed: true });
  P('street', circle(545, 32, 0.05), { closed: true });
  // the via triumphalis from the south gate of the city to the forum ring
  P('triumph', [
    [800, 1560, 1],
    [800, 1118, 1]
  ]);
  // radial avenues out to the edges
  for (const a of [-Math.PI / 2, -Math.PI / 4, 0, Math.PI / 4, (3 * Math.PI) / 4, Math.PI, (-3 * Math.PI) / 4]) {
    const r1 = Math.abs(Math.cos(a)) > 0.5 && Math.abs(Math.sin(a)) > 0.5 ? 1010 : 760;
    P('avenue', [
      [C[0] + Math.cos(a) * 318, C[1] + Math.sin(a) * 318, 1],
      [clamp(C[0] + Math.cos(a) * r1, 40, 1560), clamp(C[1] + Math.sin(a) * r1, 40, 1560), 1]
    ]);
  }
  // street grid outside the forum ring, kept off the hill sanctuary and the baths
  const ok = (x, y) =>
    dC(x, y) > 352 &&
    Math.hypot(x - 280, y - 1100) > 120 &&
    Math.hypot(x - 282, y - 491) > 82 &&
    Math.hypot(x - 1300, y - 1100) > 60 &&
    x > 60 &&
    x < 1540 &&
    y > 60 &&
    y < 1540;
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
  for (let y = 120; y < 1540; y += 112) runs(true, y, 60, 1540, 'street', ok);
  for (let x = 120; x < 1540; x += 112) if (Math.abs(x - 800) > 30) runs(false, x, 60, 1540, 'street', ok);
  // narrow vici in the old quarter east of the megastructure
  const sub = (x, y) => ok(x, y) && Math.hypot(x - 1300, y - 760) < 200;
  for (let y = 176; y < 1540; y += 112) runs(true, y, 1100, 1540, 'alley', sub);
  // an aqueduct carrying a maglev line along the north of the forum, with a station facing the megastructure
  P(
    'rail',
    [
      [30, 330],
      [320, 380],
      [620, 400],
      [980, 400],
      [1280, 340],
      [1570, 230]
    ],
    { level: 'elev', h: 30, water: true }
  );
  P(
    'rail',
    [
      [1570, 1250],
      [1250, 1330],
      [1060, 1420],
      [980, 1570]
    ],
    { level: 'elev', h: 22, water: true }
  );
  S.stations = [
    { x: 800, y: 400, cover: 0 },
    { x: 1155, y: 1375, cover: 0 }
  ];
  for (let j = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++) {
      const x = (i + 0.5) * ZC,
        y = (j + 0.5) * ZC,
        d = dC(x, y),
        dSky = Math.hypot(x - 1330, y - 260),
        dHill = Math.hypot(x - 280, y - 1100);
      let z;
      if (x < 45 || y < 45 || x > 1555 || y > 1555) z = zoneByte(ZT.FOREST);
      else if (d < 345) z = zoneByte(ZT.PLAZA);
      else if (dHill < 110) z = zoneByte(ZT.PARK);
      else if (dHill < 230) z = zoneByte(ZT.HOUSES, 3);
      else if (dSky < 210) z = zoneByte(ZT.SKY, 84);
      else if (Math.abs(x - 800) < 70 && y > 1100) z = zoneByte(ZT.ACADEMY, 33);
      else if (d < 545) z = zoneByte(ZT.TOWERS, d < 440 ? 33 : 24);
      else if (Math.hypot(x - 1300, y - 760) < 200) z = zoneByte(ZT.OLD, 18);
      else if (x < 800 && y < 800) z = zoneByte(ZT.OLD, 18);
      else if (y > 1100 && x > 900) z = zoneByte(ZT.TOWERS, 48);
      else z = zoneByte(ZT.SETBACK, clamp(Math.round(14 - (d - 545) / 90), 6, 12));
      S.zone[j * ZN + i] = z;
    }
  S.marks = [
    { x: C[0], y: C[1], t: 'mega', a: 0, n: NL },
    { x: 800, y: 1230, t: 'gate', a: 0 },
    { x: 800, y: 1090, t: 'obelisk', a: 0 },
    { x: 280, y: 1100, t: 'sanct', a: -0.5 },
    // the baths stand outside the outer ring street and face it (they used to sit on it)
    { x: 282, y: 491, t: 'thermae', a: 2.108 },
    { x: 1300, y: 1100, t: 'capitol', a: -2.6 },
    { x: 1086, y: 800, t: 'colossus', a: 0 },
    { x: 514, y: 800, t: 'hcol', a: 0 }
  ];
  // the saved views: from the city, at its foot, inside its levels, on the open top and under the dome
  const gy = (x, y, d) => Math.max(WATER, land(x, y)) + d,
    lev = (k, d) => 5 + k * MEGA_LH + d;
  S.views = [
    { n: 'Up the via triumphalis', x: 800, z: 1470, y: gy(800, 1470, 2), yaw: -1.5708, pitch: 0.28, t: 17.4 },
    { n: 'At its foot: a tunnel through the skirt', x: 770, z: 1068, y: 10, yaw: -1.45, pitch: 0.62, t: 12 },
    { n: 'A street on the lowest level', x: 817.8, z: 681.3, y: lev(0, 2.2), yaw: 0.341, pitch: 0.15, t: 12 },
    { n: 'Towers under the deck, level 4', x: 916.8, z: 771.4, y: lev(3, 2.2), yaw: 1.639, pitch: 0.2, t: 12 },
    { n: 'A level at night', x: 800, z: 949, y: lev(5, 2), yaw: 0.25, pitch: 0.1, t: 21.6 },
    { n: 'The open top', x: 800, z: 1000, y: lev(7, 42), yaw: -1.5708, pitch: 0.22, t: 17.6 },
    { n: 'Under the dome at night', x: 800, z: 830, y: lev(7, 4), yaw: -1.5708, pitch: 1.0, t: 21.6 },
    { n: 'Night from the north-east towers', x: 1440, z: 190, y: 330, yaw: 2.4, pitch: -0.08, t: 21.4 },
    { n: 'Morning from the sanctuary hill', x: 310, z: 1080, y: gy(310, 1080, 40), yaw: -0.5, pitch: 0.05, t: 7.6 }
  ];
  S.spawn = { x: 800, y: 1500, a: -Math.PI / 2 };
  S.sun = 17.4;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}
