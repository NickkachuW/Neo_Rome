/* ---------- street corners (zoning item 40: the crossroads shrine snaps to one) ----------
   streetCorner(x, y, R): the building corner nearest to (x, y) at a crossroads or a T of ground-level streets,
   within R metres. Each junction has up to four corners where the outer edges of the two streets' pavements meet;
   at a T only the two on the side the ending street runs off to. Returns { x, y, jx, jy } (the corner and the
   middle of the junction) or null. */
const CORNER_KINDS = ['street', 'avenue', 'alley', 'triumph', 'foot'];
function streetCorner(x, y, R) {
  const paths = S.paths.filter(p => CORNER_KINDS.includes(p.kind) && (p.level || 'ground') === 'ground'),
    sms = paths.map(p => samplePath(p)),
    near = (sm, px, py) => {
      // the nearest point of a sampled line: its position, the direction there, and how far
      let best = null;
      for (let i = 0; i < sm.n - 1; i++) {
        const ax = sm.x[i],
          ay = sm.y[i],
          dx = sm.x[i + 1] - ax,
          dy = sm.y[i + 1] - ay,
          l2 = dx * dx + dy * dy;
        if (!l2) continue;
        const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1),
          qx = ax + dx * t,
          qy = ay + dy * t,
          d = Math.hypot(px - qx, py - qy);
        if (!best || d < best.d) {
          const l = Math.sqrt(l2);
          best = { x: qx, y: qy, d, tx: dx / l, ty: dy / l };
        }
      }
      return best;
    };
  let out = null,
    bd = R;
  const tryCorners = (J, A, B, hA, hB, onlyB) => {
    // A, B: unit directions of the two streets at the junction; hA, hB: half their full widths (pavement included)
    const det = A[0] * B[1] - A[1] * B[0];
    if (Math.abs(det) < 0.25) return; // nearly parallel: not a crossing
    for (const sa of [-1, 1])
      for (const sb of [-1, 1]) {
        // the corner where the edge of A on side sa meets the edge of B on side sb
        const nA = [-A[1] * sa, A[0] * sa],
          nB = [-B[1] * sb, B[0] * sb],
          pA = [J[0] + nA[0] * hA, J[1] + nA[1] * hA],
          pB = [J[0] + nB[0] * hB, J[1] + nB[1] * hB],
          t = ((pB[0] - pA[0]) * B[1] - (pB[1] - pA[1]) * B[0]) / det,
          c = [pA[0] + A[0] * t, pA[1] + A[1] * t];
        if (onlyB && (c[0] - J[0]) * onlyB[0] + (c[1] - J[1]) * onlyB[1] < 0) continue;
        const d = Math.hypot(c[0] - x, c[1] - y);
        if (d < bd) {
          bd = d;
          out = { x: c[0], y: c[1], jx: J[0], jy: J[1] };
        }
      }
  };
  for (let a = 0; a < paths.length; a++)
    for (let b = 0; b < paths.length; b++) {
      if (a === b) continue;
      const sa = sms[a],
        sb = sms[b],
        hA = totalWidth(paths[a]) / 2,
        hB = totalWidth(paths[b]) / 2;
      // crossings: segments of a and b that cut each other (each pair once)
      if (a < b)
        for (let i = 0; i < sa.n - 1; i++) {
          const ax = sa.x[i],
            ay = sa.y[i],
            ux = sa.x[i + 1] - ax,
            uy = sa.y[i + 1] - ay;
          if (Math.hypot(ax - x, ay - y) > R + 60) continue;
          for (let j = 0; j < sb.n - 1; j++) {
            const bx = sb.x[j],
              by = sb.y[j],
              vx = sb.x[j + 1] - bx,
              vy = sb.y[j + 1] - by,
              den = ux * vy - uy * vx;
            if (!den) continue;
            const s = ((bx - ax) * vy - (by - ay) * vx) / den,
              t = ((bx - ax) * uy - (by - ay) * ux) / den;
            if (s < 0 || s > 1 || t < 0 || t > 1) continue;
            const lu = Math.hypot(ux, uy),
              lv = Math.hypot(vx, vy);
            tryCorners([ax + ux * s, ay + uy * s], [ux / lu, uy / lu], [vx / lv, vy / lv], hA, hB, null);
          }
        }
      // a T: an end of b that stops on (or just short of) a
      for (const e of [0, sb.n - 1]) {
        const ex = sb.x[e],
          ey = sb.y[e];
        if (Math.hypot(ex - x, ey - y) > R + 30) continue;
        const q = near(sa, ex, ey);
        if (!q || q.d > hA + 3) continue;
        const k = e ? sb.n - 2 : 1,
          ix = sb.x[k] - ex,
          iy = sb.y[k] - ey,
          il = Math.hypot(ix, iy);
        if (!il) continue;
        const into = [ix / il, iy / il];
        tryCorners([q.x, q.y], [q.tx, q.ty], into, hA, hB, into);
      }
    }
  return out;
}
/* A crossroads shrine placed by hand goes to the nearest street corner (within 40 m), its front to the junction;
   with no corner near, it stays where it was put. */
function shrineSnap(m) {
  const c = streetCorner(m.x, m.y, 40);
  if (!c) return;
  m.x = c.x;
  m.y = c.y;
  m.a = Math.atan2(c.jy - c.y, c.jx - c.x);
}
