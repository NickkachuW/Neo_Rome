/* The river city: the second showcase, 3.2 km a side (four times the others), built in tiles around the player.
   A river from north to south-east, its bends rounded, with embankments that follow it; the Palatine with villas and
   pines, a long ridge in the north-east, two lower hills. Two skyline peaks whose heights rise exponentially toward
   their middles: the imperial downtown east of the river (to 120 floors) and a second peak round a giant-order plaza.
   The forum and its core under the Palatine. Every district has two families of straight streets at its own angles,
   never square, from avenue to avenue: no dead ends. Three roads cross the river one over another at 12, 28 and 44 m;
   a double-track rail loop on a viaduct; an aqueduct carrying rail from the ridge to a terminus on the Palatine; every
   road kind, every shade and one of each landmark. Generated from tools/city2/design.py (export.py writes this file). */
const RIVER_CITY = __DATA__;

function riverCity() {
  const D = RIVER_CITY;
  setWorld(D.world);
  const RV = D.river,
    half = D.riverW / 2;
  // The river's line is the plan's rounded course as points every 15 m; the quays are the same line moved sideways,
  // so water, banks and quays agree. Only distances under REACH matter (water, then the banks coming down to it), so
  // each 80 m square lists the pieces of the line that can come that near: exact below REACH, Infinity beyond.
  const REACH = half + 40,
    RG = 80,
    RN = Math.ceil(D.world / RG),
    near = Array.from({ length: RN * RN }, () => []);
  for (let i = 0; i + 1 < RV.length; i++) {
    const c0 = v => clamp(Math.floor((v - REACH) / RG), 0, RN - 1),
      c1 = v => clamp(Math.floor((v + REACH) / RG), 0, RN - 1);
    for (let b = c0(Math.min(RV[i][1], RV[i + 1][1])); b <= c1(Math.max(RV[i][1], RV[i + 1][1])); b++)
      for (let a = c0(Math.min(RV[i][0], RV[i + 1][0])); a <= c1(Math.max(RV[i][0], RV[i + 1][0])); a++)
        near[b * RN + a].push(i);
  }
  const riverDist = (x, y) => {
    let best = Infinity;
    for (const i of near[clamp(Math.floor(y / RG), 0, RN - 1) * RN + clamp(Math.floor(x / RG), 0, RN - 1)])
      best = Math.min(best, distSeg(x, y, RV[i][0], RV[i][1], RV[i + 1][0], RV[i + 1][1]));
    return best;
  };
  const [MX, MY, MR] = D.mega;
  // the same ground as design.py: a gentle swell, four hills, the banks brought down to the embankments, the
  // megastructure's ground levelled
  const land = (x, y) => {
    let g = 7 + 3 * Math.sin(x / 700) * Math.cos(y / 900);
    for (const [hx, hy, hh, rx, ry, a] of D.hills) {
      const dx = x - hx,
        dy = y - hy,
        u = dx * Math.cos(a) + dy * Math.sin(a),
        v = -dx * Math.sin(a) + dy * Math.cos(a);
      g += hh * Math.exp(-((u / rx) ** 2 + (v / ry) ** 2) * 1.6);
    }
    return g;
  };
  const gMega = land(MX, MY);
  const ground = (x, y) => {
    const d = riverDist(x, y);
    if (d < half) return -3.5;
    let g = land(x, y);
    const f = smooth01((Math.hypot(x - MX, y - MY) - MR - 10) / 80);
    g = lerp(gMega, g, f);
    if (d < half + 40) g = Math.min(g, 2.5 + (d - half) * 0.15);
    return g;
  };
  for (let j = 0; j < HV; j++) for (let i = 0; i < HV; i++) S.hm[j * HV + i] = ground(i * HC, j * HC);

  // zones: each district's kind, heights drifting with a slow noise, villas then pines up the hills, and the three
  // cores where heights climb exponentially (a gentle rise far out, then steeper and steeper toward the middle)
  const ZID = { PARK: 1, FOREST: 2, PLAZA: 3, HOUSES: 4, SETBACK: 5, TOWERS: 6, OLD: 7, PARIS: 7, DECK: 9, PDOWN: 6, SKY: 11 };
  // every zone cell whose middle lies inside a polygon
  const fillPoly = (poly, fn) => {
    let y0 = Infinity,
      y1 = -Infinity;
    for (const q of poly) {
      y0 = Math.min(y0, q[1]);
      y1 = Math.max(y1, q[1]);
    }
    for (let j = Math.max(0, Math.floor(y0 / ZC)); j < Math.min(ZN, Math.ceil(y1 / ZC)); j++) {
      const y = (j + 0.5) * ZC,
        xs = [];
      for (let i = 0, n = poly.length; i < n; i++) {
        const a = poly[i],
          b = poly[(i + 1) % n];
        if (a[1] <= y !== b[1] <= y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2)
        for (let i = Math.max(0, Math.ceil(xs[q] / ZC - 0.5)); i < Math.min(ZN, xs[q + 1] / ZC - 0.5); i++) fn(j * ZN + i);
    }
  };
  const did = new Int16Array(ZN * ZN).fill(-1);
  D.districts.forEach(([zone, fl, flat], k) => {
    const poly = [];
    for (let i = 0; i + 1 < flat.length; i += 2) poly.push([flat[i], flat[i + 1]]);
    fillPoly(poly, c => (did[c] = k));
  });
  const h01 = (a, b) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const noise = (x, y) => {
    const u = x / 60 - 0.5,
      v = y / 60 - 0.5,
      i = Math.floor(u),
      j = Math.floor(v),
      fu = smooth01(u - i),
      fv = smooth01(v - j);
    return lerp(lerp(h01(i, j), h01(i + 1, j), fu), lerp(h01(i, j + 1), h01(i + 1, j + 1), fu), fv);
  };
  const expo = (d, R, lo, hi) => {
    const t = Math.max(0, 1 - d / R);
    return lo + ((hi - lo) * (Math.exp(3.2 * t) - 1)) / (Math.exp(3.2) - 1);
  };
  const DRIFT = { 5: [5, 14], 7: [8, 22], 8: [10, 24] },
    FL = new Float32Array(ZN * ZN);
  for (let j = 0, k = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++, k++) {
      const x = (i + 0.5) * ZC,
        y = (j + 0.5) * ZC,
        dk = did[k];
      const g = ground(x, y);
      if (dk < 0 || g < 0 || Math.hypot(x - MX, y - MY) < MR + 8) {
        S.zone[k] = Math.hypot(x - MX, y - MY) < MR + 8 ? zoneByte(ZT.PLAZA) : 0;
        continue;
      }
      const dA = Math.hypot(x - 1760, y - 1230),
        dB = Math.hypot(x - 2620, y - 1980),
        dF = Math.hypot(x - 1000, y - 1240);
      const base = ZID[D.districts[dk][0]];
      let z = base,
        f = D.districts[dk][1];
      if (DRIFT[base]) {
        const [lo, hi] = DRIFT[base];
        f = lo + (hi - lo) * noise(x, y) + 6 * Math.exp(-Math.min(dA, dB, dF) / 700);
      }
      if (g > 50) z = 2;
      else if (g > 30) {
        z = 4;
        f = clamp(1 + (g - 30) / 6, 1, 4);
      }
      if (dF < 110) z = 3;
      else if (dB < 230) {
        z = 9;
        f = expo(dB, 400, 15, 60);
      } else if (dB < 400) {
        z = 11;
        f = expo(dB, 400, 24, 70);
      } else if (dF < 330) {
        z = 6; // was Forum core, now Temple quarter
        f = Math.max(15, expo(dF, 330, 12, 45));
      } else if (dA < 320) {
        z = 11;
        f = expo(dA, 520, 24, 120);
      } else if (dA < 560) {
        z = 6;
        f = expo(dA, 560, 15, 90);
      }
      if ((z === 5 || z === 7 || z === 8) && h01(Math.floor(x / 140) * 3.1, Math.floor(y / 140) * 1.7) > 0.93) z = 1;
      if (base === 1) z = 1;
      // for now one height per kind: a height that changed cell by cell would cut the blocks into rings
      FL[k] = f;
      S.zone[k] = zoneByte(z, 8);
    }

  // a path through three or more points is drawn as a smooth curve unless its points are corners (the ring)
  S.paths = D.paths.map(([kind, level, h, closed, water, corner, flat]) => {
    const pts = [];
    for (let i = 0; i + 1 < flat.length; i += 2) pts.push({ x: flat[i], y: flat[i + 1], c: corner });
    return { id: nextId++, kind, level, h, closed: !!closed, water: !!water, pts };
  });
  S.stations = D.stations.map(([x, y, cover]) => ({ x, y, cover }));
  // then each block takes the height asked for at its middle, all of it: the skyline steps block by block
  dirty.heights = dirty.roads = true;
  ensureMasks();
  for (const b of extractBlocks()) {
    const P = polePoint(b.outer, b.holes || []),
      kp = clamp((P.y / ZC) | 0, 0, ZN - 1) * ZN + clamp((P.x / ZC) | 0, 0, ZN - 1),
      zp = S.zone[kp],
      t = zoneType(zp);
    if (!zoneFloors(zp)) continue;
    const zb = zoneByte(t, FL[kp]);
    fillPoly(b.outer, c => {
      if (zoneType(S.zone[c]) === t) S.zone[c] = zb;
    });
  }
  S.marks = D.marks.map(([t, x, y, a]) => ({ x, y, t, a }));
  const V = (n, x, z, y, yaw, pitch, t) => ({ n, x, z, y, yaw, pitch, t });
  S.views = [
    V('The whole city from the south-west', 900, 2300, 260, -0.89, -0.25, 16),
    V('Downtown peak and the megastructure', 1450, 1780, 80, -1.07, 0.3, 17),
    V('Embankment under the towers', 1250, 1230, 6, -0.05, 0.4, 18),
    V('Three levels over the river', 1560, 1600, 5, -2.61, 0.3, 18.5),
    V('The second peak', 2300, 2400, 120, -0.785, -0.05, 16),
    V('Garden avenue', 2100, 2491, -4, -0.07, 0.05, 12),
    V('Megastructure from the ridge', 2500, 700, 100, 0.76, -0.05, 15),
    V('Palatine villas and pines', 640, 1650, 70, -1.08, -0.2, 9.5),
    V('Forum', 1010, 1290, 9, 2.52, 0.12, 10)
  ];
  S.spawn = { x: 1060, y: 1290, a: 0 };
  S.sun = 10;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}
