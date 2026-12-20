/* ---------- the hanging funiculars (19 Dec 2026; Nicolas: "schwebebahn" on the steep roads, arches built into the
   buildings around them; then: down the slopes to the river and over it, stations inside the houses, steel. Sketches
   and notes: docs/transport.md, "Hanging funiculars") ----------
   Eight lines, each on a straight street: four cross the gorge (down a grand stair to the river, over it on a steel
   arch and up the twin stair on the far bank, which lies on the same straight line), four climb the steepest streets
   at the edges of the mountains. Each has two girders, one either side of the street's middle, and one car on each,
   hanging from a pivot so its cabin stays level on any slope. The cars shuttle end to end on their own and stop at
   every station; a station is a pair of station houses facing each other across the street, the left one serving the
   left girder's car and the right one the right's.
   hangLines() works them out once per build (it needs the roads' heights, W3.profiles), each
     { name, pts, len, half, stations, water: [s0, s1] or null, quayY };
     pts: every metre along the line, { x, y (map), s, g (the street, or the quay's height over the water), r (the top
       of the rails), wet };
     half: from the street's middle to the house fronts;
     stations: { name, s (where a car stops), F (the platform) }.
   hangAt(L, s, v): the map point s along the line and v to its left. hangRail(L, s): the rails' height there. */
const HANG = {
  CL: 11.5, // the rails over the street, smoothed
  MINCL: 9, // never less than this
  GIRD: 1.6, // each girder's middle, either side of the line's
  HANGY: 4.05, // from the top of the rails down to a car's origin (its floor is 0.55 above that)
  ARCH: 13, // between arches
  HOUSE: 12, // half a station house's length along the street
  DEEP: 9, // a station house's depth behind the house fronts
  SPEED: 5 // the cars' top speed, m/s
};
// each line: the points it runs through, from one end to the other: [top, foot, foot, top] for a crossing (the two
// feet at the quays), [foot, top] for a mountain street. A line whose streets are not found is left out.
const HANG_ROUTES = [
  {
    name: 'Ripa Templi',
    pts: [
      [1589.1, 1807.3],
      [1535.6, 2017.4],
      [1518.8, 2083.3],
      [1465.7, 2291.6]
    ]
  },
  {
    name: 'Scalae Rubrae',
    pts: [
      [1872.6, 1768.9],
      [1982.5, 1996.3],
      [2012.1, 2057.5],
      [2111.3, 2262.9]
    ]
  },
  {
    name: 'Gradus Magni',
    pts: [
      [2414.1, 1060.7],
      [2469.3, 1233.0],
      [2490.0, 1297.7],
      [2556.9, 1506.8]
    ]
  },
  {
    name: 'Ripa Media',
    pts: [
      [2085.8, 1606.1],
      [2198.3, 1627.3],
      [2265.1, 1639.9],
      [2499.0, 1683.9]
    ]
  },
  {
    name: 'Mons Septentrionalis',
    pts: [
      [1667.1, 824.3],
      [1617.4, 413.1]
    ]
  },
  {
    name: 'Mons Occidentalis',
    pts: [
      [934.8, 672.7],
      [1072.9, 280.0]
    ]
  },
  {
    name: 'Mons Australis',
    pts: [
      [2208.1, 2712.5],
      [2423.5, 3084.6]
    ]
  },
  {
    name: 'Mons Litoris',
    pts: [
      [696.2, 2710.0],
      [754.3, 3117.4]
    ]
  }
];
let _hangLines = null,
  _hangFor = null;
function hangLines() {
  if (!W3.profiles || !isRome() || WORLD !== 3200) return [];
  if (_hangLines && _hangFor === W3.profiles) return _hangLines;
  _hangFor = W3.profiles;
  // every road's samples on a grid, to find the street under each point of a line
  const G = new Map(),
    C = 8;
  W3.profiles.forEach(o => {
    if (o.p.kind === 'rail' || o.p.kind === 'quay' || o.p.level === 'elev') return;
    const sm = o.pr.sm;
    for (let i = 0; i < sm.n; i++) {
      const k = Math.floor(sm.x[i] / C) * 4096 + Math.floor(sm.y[i] / C);
      let l = G.get(k);
      if (!l) G.set(k, (l = []));
      l.push(sm.x[i], sm.y[i], o.pr.d[i], KINDS[o.p.kind].road || 0, KINDS[o.p.kind].walk || 0);
    }
  });
  const street = (x, y) => {
    let best = null,
      bd = 2.5 * 2.5;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const l = G.get((Math.floor(x / C) + a) * 4096 + Math.floor(y / C) + b);
        if (!l) continue;
        for (let i = 0; i < l.length; i += 5) {
          const d = (l[i] - x) ** 2 + (l[i + 1] - y) ** 2;
          if (d < bd) {
            bd = d;
            best = l.slice(i, i + 5);
          }
        }
      }
    return best;
  };
  _hangLines = [];
  for (const R of HANG_ROUTES) {
    const [x0, y0] = R.pts[0],
      [x1, y1] = R.pts[R.pts.length - 1],
      len = Math.hypot(x1 - x0, y1 - y0),
      ax = (x1 - x0) / len,
      ay = (y1 - y0) / len,
      pts = [];
    let found = 0,
      halves = [],
      ws0 = null,
      ws1 = null;
    for (let s = 0; s <= len; s += 1) {
      const x = x0 + ax * s,
        y = y0 + ay * s,
        st = street(x, y),
        h = hAt(x, y),
        wet = !st && h < SHORE;
      if (st) {
        found++;
        halves.push(st[3] / 2 + st[4]);
      }
      if (wet) {
        if (ws0 === null) ws0 = s;
        ws1 = s;
      }
      pts.push({ x, y, s, g: st ? st[2] : h, wet });
    }
    if (found < 0.6 * pts.length) continue;
    // over the water the quays' height counts (the two feet), so the rails cross level
    const quayY =
      R.pts.length === 4 ? Math.min(pts[Math.max(0, ws0 - 2)].g, pts[Math.min(pts.length - 1, ws1 + 2)].g) : 0;
    for (const p of pts) if (p.wet) p.g = quayY;
    // the rails: the street smoothed over 15 m each way, CL over it, never under MINCL over the street
    let r = boxSmooth(
      pts.map(p => p.g),
      15
    ).map(v => v + HANG.CL);
    for (let it = 0; it < 4; it++) {
      r = r.map((v, i) => Math.max(v, pts[i].g + HANG.MINCL));
      r = boxSmooth(Array.from(r), 4);
    }
    pts.forEach((p, i) => (p.r = Math.max(r[i], p.g + HANG.MINCL - 0.3)));
    const L = {
      name: R.name,
      pts,
      len,
      ax,
      ay,
      nx: -ay,
      ny: ax,
      half: halves.sort((a, b) => a - b)[halves.length >> 1] + 0.6,
      stations: [],
      quayY,
      water: ws0 !== null && R.pts.length === 4 ? [ws0, ws1] : null
    };
    // the stations: near each end where the street stops climbing, and at a crossing 14 m up from each quay
    const grade = s => {
      const a = pts[clamp(Math.round(s - 6), 0, pts.length - 1)],
        b = pts[clamp(Math.round(s + 6), 0, pts.length - 1)];
      return Math.abs(b.g - a.g) / Math.max(1, b.s - a.s);
    };
    let sLo = 0,
      sHi = len;
    while (sLo < len - 20 && grade(sLo) < 0.15) sLo += 1;
    while (sHi > 20 && grade(sHi) < 0.15) sHi -= 1;
    const stops = [Math.max(HANG.HOUSE, sLo + 8), Math.min(len - HANG.HOUSE, sHi - 8)];
    if (L.water) stops.splice(1, 0, L.water[0] - 2 - 14, L.water[1] + 2 + 14);
    const names = L.water ? [' (top)', ' (quay)', ' (far quay)', ' (far top)'] : [' (foot)', ' (top)'];
    stops.forEach((s, k) => {
      s = Math.round(s);
      L.stations.push({ name: R.name + names[k], s, F: hangRail(L, s) - HANG.HANGY + 0.55 });
    });
    _hangLines.push(L);
  }
  return _hangLines;
}
function hangAt(L, s, v) {
  return [L.pts[0].x + L.ax * s + L.nx * v, L.pts[0].y + L.ay * s + L.ny * v];
}
function hangRail(L, s) {
  const P = L.pts,
    i = clamp(Math.floor(s), 0, P.length - 2),
    t = clamp(s - i, 0, 1);
  return P[i].r + (P[i + 1].r - P[i].r) * t;
}
function hangStreet(L, s) {
  const P = L.pts,
    i = clamp(Math.floor(s), 0, P.length - 2),
    t = clamp(s - i, 0, 1);
  return P[i].g + (P[i + 1].g - P[i].g) * t;
}
