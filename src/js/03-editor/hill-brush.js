/* ================= hill brush (zoning item 15) =================
   Shade an area so its height fades from the middle to the edge: the edge gets the low number of floors, the
   cell farthest from the edge the high one, with a smooth (smoothstep) fall in between. Works with all three ways
   of shading (Fill block, Polygon, Brush): each first marks the area's cells in a mask, then hillApply paints them. */
function hillMask() {
  return { m: new Uint8Array(ZN * ZN), i0: ZN, i1: -1, j0: ZN, j1: -1 };
}
function hillMark(H, i, j) {
  H.m[j * ZN + i] = 1;
  if (i < H.i0) H.i0 = i;
  if (i > H.i1) H.i1 = i;
  if (j < H.j0) H.j0 = j;
  if (j > H.j1) H.j1 = j;
}
// the cells paintZone would shade
function hillCircle(H, x, y, r) {
  const x0 = clamp(Math.floor((x - r) / ZC), 0, ZN - 1),
    x1 = clamp(Math.floor((x + r) / ZC), 0, ZN - 1),
    y0 = clamp(Math.floor((y - r) / ZC), 0, ZN - 1),
    y1 = clamp(Math.floor((y + r) / ZC), 0, ZN - 1);
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      const dx = (i + 0.5) * ZC - x,
        dy = (j + 0.5) * ZC - y;
      if (dx * dx + dy * dy <= r * r) hillMark(H, i, j);
    }
}
// the cells paintZonePoly would shade
function hillPoly(H, pts) {
  const P = pts.map(p => [p.x, p.y]),
    x0 = clamp(Math.floor(Math.min(...pts.map(p => p.x)) / ZC), 0, ZN - 1),
    x1 = clamp(Math.floor(Math.max(...pts.map(p => p.x)) / ZC), 0, ZN - 1),
    y0 = clamp(Math.floor(Math.min(...pts.map(p => p.y)) / ZC), 0, ZN - 1),
    y1 = clamp(Math.floor(Math.max(...pts.map(p => p.y)) / ZC), 0, ZN - 1);
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) if (pointInPoly((i + 0.5) * ZC, (j + 0.5) * ZC, P)) hillMark(H, i, j);
}
// the cells fillBlock would shade: open ground of the same shade as the clicked cell, up to roads, water and other
// shades. Returns false on a road or water.
function hillFill(H, x, y) {
  ensureMasks();
  const ci = clamp(Math.floor(x / ZC), 0, ZN - 1),
    cj = clamp(Math.floor(y / ZC), 0, ZN - 1),
    start = cj * ZN + ci;
  if (!M.open[start]) return false;
  const from = S.zone[start],
    stack = new Int32Array(ZN * ZN);
  let sp = 0;
  stack[sp++] = start;
  hillMark(H, ci, cj);
  while (sp) {
    const c = stack[--sp],
      i = c % ZN,
      j = (c - i) / ZN;
    for (const [n, ni, nj, ok] of [
      [c - 1, i - 1, j, i > 0],
      [c + 1, i + 1, j, i < ZN - 1],
      [c - ZN, i, j - 1, j > 0],
      [c + ZN, i, j + 1, j < ZN - 1]
    ])
      if (ok && !H.m[n] && M.open[n] && S.zone[n] === from) {
        hillMark(H, ni, nj);
        stack[sp++] = n;
      }
  }
  return true;
}
/* Paint the marked cells with shade `type`: `lo` floors at the edge, `hi` in the middle (lo above hi makes a
   hollow). Distance to the edge is a chamfer distance in cells, over the mask's bounding box plus a free margin.
   Returns the number of cells painted. */
function hillApply(H, type, lo, hi) {
  if (H.i1 < 0) return 0;
  const i0 = H.i0 - 1,
    j0 = H.j0 - 1,
    w = H.i1 - H.i0 + 3,
    h = H.j1 - H.j0 + 3,
    D = new Float32Array(w * h),
    R2 = Math.SQRT2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = i0 + x,
        j = j0 + y;
      D[y * w + x] = i >= 0 && j >= 0 && i < ZN && j < ZN && H.m[j * ZN + i] ? 1e9 : 0;
    }
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const k = y * w + x;
      if (D[k]) D[k] = Math.min(D[k], D[k - 1] + 1, D[k - w] + 1, D[k - w - 1] + R2, D[k - w + 1] + R2);
    }
  let dMax = 1;
  for (let y = h - 2; y > 0; y--)
    for (let x = w - 2; x > 0; x--) {
      const k = y * w + x;
      if (D[k]) {
        D[k] = Math.min(D[k], D[k + 1] + 1, D[k + w] + 1, D[k + w + 1] + R2, D[k + w - 1] + R2);
        if (D[k] > dMax) dMax = D[k];
      }
    }
  let n = 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const d = D[y * w + x];
      if (!d) continue;
      const t = dMax > 1 ? (d - 1) / (dMax - 1) : 1,
        s = t * t * (3 - 2 * t);
      S.zone[(j0 + y) * ZN + i0 + x] = zoneByte(type, lerp(lo, hi, s));
      n++;
    }
  return n;
}
