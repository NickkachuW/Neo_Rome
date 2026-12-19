  /* ===== Boundary of light: buildings keep off its line (zoning item 57, Nicolas's answer after wave 3) =====
     A strip about 3 m either side of each boundary (S.bounds, 03-editor/bounds-tool.js) is kept free of buildings:
     the lots (frontLots, infill, peristyle courts) treat it like a landmark's keep-out, so the kerb of
     81-drawn-lines.js runs through courts, gardens and gaps between lots instead of through walls. The block is not
     cut and no road changes: a lot that meets the strip is only made shallower or left out. keptOff(x, y) is true in
     the strip; at ground level only (not on the megastructure's decks). Counts in W3.drawnLog.keepRejects. */
  const BOUND_KEEP = 3.2; // metres either side of the line (the kerb itself is 0.8 m thick)
  const boundOff = (() => {
    if (!S.bounds || !S.bounds.length) return () => false;
    const G = new Map(),
      c = 16,
      R = BOUND_KEEP;
    for (const b of S.bounds) {
      const s = samplePath(b),
        nseg = b.closed ? s.n : s.n - 1;
      for (let j = 0; j < nseg; j++) {
        const j2 = (j + 1) % s.n,
          seg = [s.x[j], s.y[j], s.x[j2], s.y[j2]];
        for (
          let gx = Math.floor((Math.min(seg[0], seg[2]) - R) / c);
          gx <= Math.floor((Math.max(seg[0], seg[2]) + R) / c);
          gx++
        )
          for (
            let gy = Math.floor((Math.min(seg[1], seg[3]) - R) / c);
            gy <= Math.floor((Math.max(seg[1], seg[3]) + R) / c);
            gy++
          ) {
            const k = gx * 8192 + gy;
            let l = G.get(k);
            if (!l) G.set(k, (l = []));
            l.push(seg);
          }
      }
    }
    let rejects = 0;
    W3.keepLog = () => rejects;
    return (x, y) => {
      if (GROUND_OVR !== null) return false;
      const l = G.get(Math.floor(x / c) * 8192 + Math.floor(y / c));
      if (!l) return false;
      for (const q of l)
        if (distSeg(x, y, q[0], q[1], q[2], q[3]) < R) {
          rejects++;
          return true;
        }
      return false;
    };
  })();

  /* The metro's lines in the open air (01-map/metro.js) are kept the same way: a strip METRO_KEEP either side of each
     viaduct (wider along a hall on the viaduct), from a little before each portal, so the deck flies over a clear
     strip instead of through the buildings; and so is the top of every station stair, where its kiosk stands (the
     whole of a stair that goes down from a hall on the viaduct). */
  const METRO_KEEP = 8;
  const metroOff = (() => {
    const lines = typeof metroLines === 'function' ? metroLines() : [],
      segs = [];
    for (const M of lines) {
      const air = M.pts.map(p => p.mode === 'open' || p.mode === 'elev');
      for (let i = 1; i < M.pts.length; i++) {
        // within 12 m (6 points) of open air
        let near = false;
        for (let k = Math.max(0, i - 6); k <= Math.min(M.pts.length - 1, i + 6) && !near; k++) near = air[k];
        if (!near) continue;
        const a = M.pts[i - 1],
          b = M.pts[i],
          r = a.mode === 'elev' || b.mode === 'elev' ? METRO.HW + 2 : METRO_KEEP;
        segs.push([a.x, a.y, b.x, b.y, r]);
      }
      // the stairs as planned, and, once the rest pass has built them, as built: a stair whose planned exit was blocked
      // moves to another place (98-metro.js), which the blocks built afterwards in the tiles must keep clear as well
      const built = W3.buildPart === 'blocks' && W3.metroStairs ? W3.metroStairs.filter(t => t.line === M.id) : [];
      for (const st of M.stations)
        for (const sr of st.stairs.concat(built.filter(t => t.name === st.name))) {
          const v = sr.side * METRO.STAIR,
            a = metroAt(M, sr.sA + sr.dir * (sr.d + (sr.down ? -2 : Math.max(0, sr.run - 9))), v),
            b = metroAt(M, sr.sA + sr.dir * (sr.d + sr.run + (sr.down ? 5 : 8)), v);
          // 4.5 m round the kiosk and 8 m on past its open end: the lots test this at sample points only, and a lot
          // that slipped in between them stood across a kiosk's mouth (Porta Meridiana, 19 Dec 2026)
          segs.push([a[0], a[1], b[0], b[1], sr.down ? 3.4 : 4.5, true]); // [5]: a stair exit
        }
    }
    if (!segs.length) return () => false;
    const G = new Map(),
      c = 16;
    for (const g of segs)
      for (
        let gx = Math.floor((Math.min(g[0], g[2]) - g[4]) / c);
        gx <= Math.floor((Math.max(g[0], g[2]) + g[4]) / c);
        gx++
      )
        for (
          let gy = Math.floor((Math.min(g[1], g[3]) - g[4]) / c);
          gy <= Math.floor((Math.max(g[1], g[3]) + g[4]) / c);
          gy++
        ) {
          const k = gx * 8192 + gy;
          let l = G.get(k);
          if (!l) G.set(k, (l = []));
          l.push(g);
        }
    // stairOnly: only the stairs' exits count (metroStairIn)
    return (x, y, stairOnly) => {
      if (GROUND_OVR !== null) return false;
      const l = G.get(Math.floor(x / c) * 8192 + Math.floor(y / c));
      if (!l) return false;
      for (const g of l) if ((!stairOnly || g[5]) && distSeg(x, y, g[0], g[1], g[2], g[3]) < g[4]) return true;
      return false;
    };
  })();
  /* the hanging funiculars' station houses (01-map/hanging.js, 98-hanging.js): the lots keep off their footprints */
  const hangOff = (() => {
    const L = typeof hangLines === 'function' ? hangLines() : [],
      boxes = [];
    for (const l of L)
      for (const st of l.stations)
        for (const sd of [-1, 1]) {
          const c = hangAt(l, st.s, sd * (l.half + HANG.DEEP / 2));
          boxes.push([c[0], c[1], l.ax, l.ay, HANG.HOUSE + 1, HANG.DEEP / 2 + 1]);
        }
    if (!boxes.length) return () => false;
    return (x, y) => {
      if (GROUND_OVR !== null) return false;
      for (const b of boxes) {
        const dx = x - b[0],
          dy = y - b[1];
        if (Math.abs(dx * b[2] + dy * b[3]) < b[4] && Math.abs(-dx * b[3] + dy * b[2]) < b[5]) return true;
      }
      return false;
    };
  })();
  const keptOff = (x, y) => boundOff(x, y) || metroOff(x, y) || hangOff(x, y);
  // true when the metro's kept strip crosses a block's outline (sampled every 3 m inside it); stairOnly: a stair's exit
  const metroOverBlock = (poly, stairOnly) => {
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const q of poly) {
      x0 = Math.min(x0, q[0]);
      y0 = Math.min(y0, q[1]);
      x1 = Math.max(x1, q[0]);
      y1 = Math.max(y1, q[1]);
    }
    for (let x = x0; x <= x1; x += 3)
      for (let y = y0; y <= y1; y += 3) if (metroOff(x, y, stairOnly) && pointInPoly(x, y, poly)) return true;
    return false;
  };
