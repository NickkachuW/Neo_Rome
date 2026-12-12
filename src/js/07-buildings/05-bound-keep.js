  /* ===== Boundary of light: buildings keep off its line (zoning item 57, Nicolas's answer after wave 3) =====
     A strip about 3 m either side of each boundary (S.bounds, 03-editor/bounds-tool.js) is kept free of buildings:
     the lots (frontLots, infill, peristyle courts) treat it like a landmark's keep-out, so the kerb of
     81-drawn-lines.js runs through courts, gardens and gaps between lots instead of through walls. The block is not
     cut and no road changes: a lot that meets the strip is only made shallower or left out. keptOff(x, y) is true in
     the strip; at ground level only (not on the megastructure's decks). Counts in W3.drawnLog.keepRejects. */
  const BOUND_KEEP = 3.2; // metres either side of the line (the kerb itself is 0.8 m thick)
  const keptOff = (() => {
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
