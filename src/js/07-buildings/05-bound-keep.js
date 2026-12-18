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

  /* The metro's open stretch (01-map/metro.js) is kept the same way: a strip METRO_KEEP either side of the viaduct, from
     a little before one portal to a little after the other, so the deck flies over a clear strip on the gorge's slopes
     instead of through the buildings there; and so is the top of every station stair, where its kiosk stands. */
  const METRO_KEEP = 8;
  const metroOff = (() => {
    const M = typeof metroPlan === 'function' ? metroPlan() : null;
    const o = M ? M.pts.filter(p => p.mode === 'open') : [];
    if (!o.length) return () => false;
    // and where each station stair comes up: the kiosk over its upper end and room to walk out of it
    const exits = [];
    for (const st of M.stations)
      for (const sr of st.stairs) {
        const v = sr.side * METRO.STAIR,
          a = metroAt(M, sr.sA + sr.dir * (sr.d + Math.max(0, sr.run - 9)), v),
          b = metroAt(M, sr.sA + sr.dir * (sr.d + sr.run + 5), v);
        exits.push([a[0], a[1], b[0], b[1]]);
      }
    const s0 = o[0].s - 12,
      s1 = o[o.length - 1].s + 12,
      q = M.pts.filter(p => p.s >= s0 && p.s <= s1),
      bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of q) {
      bb[0] = Math.min(bb[0], p.x - METRO_KEEP);
      bb[1] = Math.min(bb[1], p.y - METRO_KEEP);
      bb[2] = Math.max(bb[2], p.x + METRO_KEEP);
      bb[3] = Math.max(bb[3], p.y + METRO_KEEP);
    }
    return (x, y) => {
      if (GROUND_OVR !== null) return false;
      for (const e of exits) if (distSeg(x, y, e[0], e[1], e[2], e[3]) < 3.4) return true;
      if (x < bb[0] || x > bb[2] || y < bb[1] || y > bb[3]) return false;
      for (let i = 1; i < q.length; i++)
        if (distSeg(x, y, q[i - 1].x, q[i - 1].y, q[i].x, q[i].y) < METRO_KEEP) return true;
      return false;
    };
  })();
  const keptOff = (x, y) => boundOff(x, y) || metroOff(x, y);
  // true when the metro's kept strip crosses a block's outline (sampled every 3 m inside it)
  const metroOverBlock = poly => {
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
      for (let y = y0; y <= y1; y += 3) if (metroOff(x, y) && pointInPoly(x, y, poly)) return true;
    return false;
  };
