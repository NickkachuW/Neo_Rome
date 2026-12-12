/* The second built-in city: "Showcase city, new streets" (street plan v5, approved by Nicolas on 12 Dec 2026).
   The same ground, river, sea, high bridge, rail lines, landmarks and shades as showcaseCity (it is built first and
   kept), with its streets replaced by the plan (PLAN_V5, written by docs/street-plan/to_city2.py):
   - avenues that meet only at piazzas: a ring road round the core, four winding avenues climbing from the river, the
     city-edge avenues and the coast road; five diagonal streets; side streets that join others at both ends, terrace
     streets along the slopes and climbing streets between them, a street round every landmark plot;
   - inside the ring two ring lanes and three radial lanes (the via triumphalis is the fourth);
   - the high bridge, the via, the quays and the rail lines stay as they are; the stairs, the escalator and the alleys
     across the gorge stay where they still run from one street to another, cut back to that stretch.
   Shades: every street block takes the shade (and height) most of it had in the first city, so no shade patch
   crosses a street; the core and the landmark plots keep theirs. Each piazza is paved. */
function showcaseCity2() {
  showcaseCity();
  const C = [1600, 1150],
    RING_IN = 279, // inside the ring avenue (r 290): the core, shaded as in the first city
    old = S.paths;
  // kept from the first city: rail, quays, the high bridge and the via up to the forum
  S.paths = old.filter(p => p.kind === 'rail' || p.kind === 'quay' || p.level === 'flat' || p.kind === 'triumph');
  const stairs = old.filter(p => p.kind === 'gstair' || p.kind === 'escal' || p.kind === 'alley');
  const P = (kind, pts, o) => {
    const p = Object.assign({ id: nextId++, kind, level: 'ground', h: 8, closed: false, pts }, o || {});
    S.paths.push(p);
    return p;
  };
  const piazzas = [],
    plots = [];
  for (const rec of PLAN_V5.split('|')) {
    const tag = rec.match(/^[A-Za-z]+/)[0],
      pts = rec
        .slice(tag.length)
        .split(';')
        .map(s => s.split(',').map(Number));
    if (tag === 'P') piazzas.push(...pts);
    else if (tag === 'K') plots.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
    else if (tag === 'A' || tag === 'R')
      P(
        'avenue',
        pts.map((q, i) => ({ x: q[0], y: q[1], c: tag === 'A' && (i === 0 || i === pts.length - 1) ? 1 : 0 })),
        { closed: tag === 'R' }
      );
    else
      P(
        'street',
        pts.map(q => ({ x: q[0], y: q[1], c: 1 })),
        { closed: tag.length > 1 }
      );
  }
  const plan = S.paths.filter(p => p.kind === 'street' || p.kind === 'avenue' || p.kind === 'quay');

  /* ---------- the gorge's stairs, escalator and alleys: cut back to the stretch between the first and the last
     street they cross (12 m past each end allowed), kept if 30 m or more of it is left ---------- */
  const segX = (ax, ay, bx, by, cx, cy, dx, dy) => {
    const rx = bx - ax,
      ry = by - ay,
      sx = dx - cx,
      sy = dy - cy,
      den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-9) return -1;
    const t = ((cx - ax) * sy - (cy - ay) * sx) / den,
      u = ((cx - ax) * ry - (cy - ay) * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
  };
  let stairsKept = 0;
  for (const s of stairs) {
    const a = s.pts[0],
      b = s.pts[s.pts.length - 1],
      L = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      ux = (b.x - a.x) / L,
      uy = (b.y - a.y) / L,
      ax = a.x - ux * 12,
      ay = a.y - uy * 12,
      bx = b.x + ux * 12,
      by = b.y + uy * 12,
      L2 = L + 24;
    let t0 = Infinity,
      t1 = -Infinity;
    for (const p of plan) {
      const sm = samplePath(p);
      for (let i = 0; i + 1 < sm.n; i++) {
        if (
          Math.max(sm.x[i], sm.x[i + 1]) < Math.min(ax, bx) - 1 ||
          Math.min(sm.x[i], sm.x[i + 1]) > Math.max(ax, bx) + 1 ||
          Math.max(sm.y[i], sm.y[i + 1]) < Math.min(ay, by) - 1 ||
          Math.min(sm.y[i], sm.y[i + 1]) > Math.max(ay, by) + 1
        )
          continue;
        const t = segX(ax, ay, bx, by, sm.x[i], sm.y[i], sm.x[i + 1], sm.y[i + 1]);
        if (t < 0) continue;
        t0 = Math.min(t0, t * L2);
        t1 = Math.max(t1, t * L2);
      }
    }
    if (!(t1 - t0 >= 30)) continue;
    s.pts = [
      { x: ax + ux * t0, y: ay + uy * t0, c: 1 },
      { x: ax + ux * t1, y: ay + uy * t1, c: 1 }
    ];
    s._s = null;
    S.paths.push(s);
    stairsKept++;
  }

  /* ---------- shades: each street block one shade, the one most of it had ---------- */
  dirty.roads = true;
  ensureMasks();
  const inPlot = (x, y) => {
    if (Math.hypot(x - C[0], y - C[1]) < RING_IN) return true;
    for (const r of plots) if (x > r[0] && y > r[1] && x < r[2] && y < r[3]) return true;
    return false;
  };
  const N = ZN * ZN,
    lab = new Int32Array(N),
    stack = new Int32Array(N),
    fixed = new Uint8Array(N);
  for (let j = 0, k = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++, k++) fixed[k] = inPlot((i + 0.5) * ZC, (j + 0.5) * ZC) ? 1 : 0;
  let nBlocks = 0,
    nChanged = 0;
  const byType = new Int32Array(16),
    byByte = new Int32Array(256),
    cells = [];
  for (let start = 0; start < N; start++) {
    if (!M.open[start] || lab[start] || fixed[start]) continue;
    nBlocks++;
    let sp = 0;
    stack[sp++] = start;
    lab[start] = nBlocks;
    cells.length = 0;
    byType.fill(0);
    while (sp) {
      const c = stack[--sp],
        cx = c % ZN;
      cells.push(c);
      byType[S.zone[c] ? zoneType(S.zone[c]) : 0]++;
      for (const n of [cx > 0 ? c - 1 : -1, cx < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN]) {
        if (n < 0 || n >= N || lab[n] || !M.open[n] || fixed[n]) continue;
        lab[n] = nBlocks;
        stack[sp++] = n;
      }
    }
    let T = 0;
    for (let t = 1; t < 16; t++) if (byType[t] > byType[T]) T = t;
    // the height: cells already of that shade keep theirs, the others take the commonest height of that shade
    byByte.fill(0);
    for (const c of cells) if ((S.zone[c] ? zoneType(S.zone[c]) : 0) === T) byByte[S.zone[c]]++;
    let B = 0;
    for (let b = 1; b < 256; b++) if (byByte[b] > byByte[B]) B = b;
    if (!T) B = 0;
    for (const c of cells)
      if ((S.zone[c] ? zoneType(S.zone[c]) : 0) !== T) {
        S.zone[c] = B;
        nChanged++;
      }
  }
  // piazzas: paved where no road is, out to 30 m from the middle (not in the core or a landmark plot)
  const paving = zoneByte(ZT.PLAZA, 1);
  for (const [px, py] of piazzas)
    for (let j = Math.floor((py - 30) / ZC); j <= Math.ceil((py + 30) / ZC); j++)
      for (let i = Math.floor((px - 30) / ZC); i <= Math.ceil((px + 30) / ZC); i++) {
        if (i < 0 || j < 0 || i >= ZN || j >= ZN) continue;
        const k = j * ZN + i,
          x = (i + 0.5) * ZC,
          y = (j + 0.5) * ZC;
        if (!M.open[k] || fixed[k] || Math.hypot(x - px, y - py) > 30) continue;
        S.zone[k] = paving;
      }

  /* ---------- viewpoints: the first city's that do not stand in its streets, and the new streets' own ---------- */
  const firstViews = S.views,
    gy = (x, y, d) => Math.max(WATER, hAt(x, y)) + d,
    V = (n, x, z, y, yaw, pitch, t) => ({ n, x, z, y, yaw, pitch, t }),
    look = (x, y, tx, ty) => Math.atan2(ty - y, tx - x),
    deck = firstViews[0];
  const dg = PLAN_V5.split('|').filter(r => r[0] === 'S')[0], // the first diagonal (they follow the avenues)
    [d0, d1] = dg
      .slice(1)
      .split(';')
      .map(s => s.split(',').map(Number)),
    dv = [lerp(d0[0], d1[0], 0.3), lerp(d0[1], d1[1], 0.3)];
  S.views = [
    ...firstViews.filter(
      v => !/Bridged alleys|Imperial downtown from the low city|Megastructure from the south avenue/.test(v.n)
    ),
    V('A diagonal street, north-east', dv[0], dv[1], gy(dv[0], dv[1], 1.7), look(d0[0], d0[1], d1[0], d1[1]), 0.05, 16),
    V('The gorge terraces from the high bridge', 1600, deck.z - 20, deck.y, look(1600, deck.z, 2050, 1440), -0.16, 10),
    V(
      'The ring avenue round the core',
      C[0] + 290 * Math.cos(0.8),
      C[1] + 290 * Math.sin(0.8),
      gy(C[0] + 290 * Math.cos(0.8), C[1] + 290 * Math.sin(0.8), 1.7),
      0.8 + Math.PI / 2 + 0.15,
      0.08,
      15.5
    ),
    V('The core inside its ring, from above', 1180, 760, gy(1180, 760, 150), look(1180, 760, C[0], C[1]), -0.32, 17)
  ];
  showcaseCity2.stats = { blocks: nBlocks, shadeCellsChanged: nChanged, stairsKept, piazzas: piazzas.length };
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
}
