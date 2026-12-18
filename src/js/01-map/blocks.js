function extractBlocks() {
  ensureMasks();
  const label = new Int32Array(ZN * ZN),
    stack = new Int32Array(ZN * ZN),
    blocks = [];
  /* Cells flood by shade type, whatever height is painted on them: a street block painted in one shade stays one block
     (a height fade or a second height inside it used to cut it apart). Its height leans to its highest cells: the
     height reached by the top BLOCK_TOP_SHARE of its area (see blockFloors), so the top of a painted hill still
     reads as a peak. */
  const ty = new Uint8Array(ZN * ZN);
  for (let k = 0; k < ZN * ZN; k++) ty[k] = S.zone[k] ? zoneType(S.zone[k]) : 0;
  /* A street that stops a cell or two short of the road it runs to leaves a thin strip of open land between them. Flooding through that strip
     would join the blocks on either side into one, with the side streets inside it. So cells pinched between road or water on both sides
     (within NECK_R cells along a row, a column or a diagonal) do not carry the flood; afterwards a pinched strip joins the one block it touches,
     or is a block of its own if it touches none, and is left out only where it would join two different blocks. */
  const NECK_R = 2,
    neck = new Uint8Array(ZN * ZN),
    shut = (i, j) => i >= 0 && j >= 0 && i < ZN && j < ZN && !M.open[j * ZN + i];
  for (let j = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++) {
      const k = j * ZN + i;
      if (!M.open[k] || !S.zone[k]) continue;
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1]
      ]) {
        let a = false,
          b = false;
        for (let s2 = 1; s2 <= NECK_R; s2++) {
          if (!a && shut(i + dx * s2, j + dy * s2)) a = true;
          if (!b && shut(i - dx * s2, j - dy * s2)) b = true;
        }
        if (a && b) {
          neck[k] = 1;
          break;
        }
      }
    }
  let L = 0;
  const flood = (start, L, pass) => {
    // pass 0: open land that is not pinched; pass 1: one pinched strip
    const zt = ty[start];
    let sp = 0;
    stack[sp++] = start;
    label[start] = L;
    const cells = [start];
    while (sp) {
      const c = stack[--sp],
        cx = c % ZN;
      for (const n of [cx > 0 ? c - 1 : -1, cx < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN]) {
        if (n < 0 || n >= ZN * ZN || label[n] || !M.open[n] || ty[n] !== zt || neck[n] !== pass) continue;
        label[n] = L;
        stack[sp++] = n;
        if (pass) cells.push(n);
      }
    }
    return cells;
  };
  for (let start = 0; start < ZN * ZN; start++)
    if (S.zone[start] && M.open[start] && !label[start] && !neck[start]) flood(start, ++L, 0);
  const first = new Int32Array(ZN * ZN + 1).fill(-1);
  for (let start = 0; start < ZN * ZN; start++) {
    if (!S.zone[start] || !M.open[start] || label[start] || !neck[start]) continue;
    const zt = ty[start],
      cells = flood(start, -1, 1),
      touch = new Set();
    for (const c of cells) {
      const cx = c % ZN;
      for (const n of [cx > 0 ? c - 1 : -1, cx < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN])
        if (n >= 0 && n < ZN * ZN && label[n] > 0 && ty[n] === zt) touch.add(label[n]);
    }
    const to = touch.size === 1 ? [...touch][0] : touch.size ? 0 : ++L; // 0: it would join two blocks, so it stays open ground
    for (const c of cells) label[c] = to;
  }
  // per block: cell count, cells per height step and bounds, then the blocks in the order a plain flood over the map would have found them
  const cnt = new Int32Array(L + 1),
    bx0 = new Int32Array(L + 1).fill(ZN),
    bx1 = new Int32Array(L + 1),
    by0 = new Int32Array(L + 1).fill(ZN),
    by1 = new Int32Array(L + 1),
    steps = new Int32Array((L + 1) * 32);
  for (let k = 0; k < ZN * ZN; k++) {
    const l = label[k];
    if (l <= 0) continue;
    const cx = k % ZN,
      cy = (k / ZN) | 0;
    cnt[l]++;
    steps[l * 32 + (S.zone[k] & 31)]++;
    if (first[l] < 0) first[l] = k;
    if (cx < bx0[l]) bx0[l] = cx;
    if (cx > bx1[l]) bx1[l] = cx;
    if (cy < by0[l]) by0[l] = cy;
    if (cy > by1[l]) by1[l] = cy;
  }
  const order = [];
  for (let l = 1; l <= L; l++) if (cnt[l]) order.push(l);
  order.sort((p, q) => first[p] - first[q]);
  // a block split off at a pinch keeps the seed of the whole patch it was cut from, so its houses keep their widths and colours
  const whole = new Int32Array(ZN * ZN),
    wseed = [0];
  let W = 0;
  for (let start = 0; start < ZN * ZN; start++) {
    const zt = ty[start];
    if (!zt || !M.open[start] || whole[start]) continue;
    W++;
    let sp = 0,
      x0 = ZN,
      x1 = 0,
      y0 = ZN,
      y1 = 0;
    stack[sp++] = start;
    whole[start] = W;
    while (sp) {
      const c = stack[--sp],
        cx = c % ZN,
        cy = (c / ZN) | 0;
      if (cx < x0) x0 = cx;
      if (cx > x1) x1 = cx;
      if (cy < y0) y0 = cy;
      if (cy > y1) y1 = cy;
      for (const n of [cx > 0 ? c - 1 : -1, cx < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN])
        if (n >= 0 && n < ZN * ZN && !whole[n] && M.open[n] && ty[n] === zt) {
          whole[n] = W;
          stack[sp++] = n;
        }
    }
    wseed[W] = hash2(x0 * 7 + y0, y1 * 13 + x1);
  }
  for (const L of order) {
    const count = cnt[L],
      x0 = bx0[L],
      x1 = bx1[L],
      y0 = by0[L],
      y1 = by1[L];
    const type = ty[first[L]],
      zb = zoneByteIn(type, blockFloors(type, steps, L * 32, count), S.zone[first[L]]);
    if (type < ZT.HOUSES && !(isRome() && (type === ZT.PARK || type === ZT.PLAZA))) continue; // only built zones need outlines (and Rome's formal gardens and paved squares)
    if (count * ZC * ZC < 60) continue;
    const loops = contourLoops(label, L, x0, y0, x1, y1)
      .map(l => simplifyClosed(l, 0.45))
      .filter(l => l.length >= 3);
    if (!loops.length) continue;
    let oi = 0,
      oa = 0,
      areas = loops.map(polyArea);
    areas.forEach((a, i) => {
      if (Math.abs(a) > oa) {
        oa = Math.abs(a);
        oi = i;
      }
    });
    // on long curved blocks the smooth outline can fall apart into slivers; trace the exact cell edges instead
    const lb = loops[oi],
      lw = Math.max(...lb.map(q => q[0])) - Math.min(...lb.map(q => q[0])),
      lh = Math.max(...lb.map(q => q[1])) - Math.min(...lb.map(q => q[1]));
    if (
      oa < count * ZC * ZC * 0.8 ||
      oa > count * ZC * ZC * 1.35 + 200 ||
      lw < (x1 - x0 + 1) * ZC * 0.85 ||
      lh < (y1 - y0 + 1) * ZC * 0.85
    ) {
      const px = pixelLoops(label, L, x0, y0, x1, y1)
        .map(unstair)
        .map(l => simplifyClosed(l, 1.1))
        .filter(l => l.length >= 3);
      if (px.length) {
        const pa = px.map(polyArea),
          big = Math.max(...pa.map(Math.abs)),
          real = count * ZC * ZC;
        if (big > real * 0.85 && big < real * 1.2) {
          loops.length = 0;
          loops.push(...px);
          areas = pa;
          oa = 0;
          areas.forEach((a, i) => {
            if (Math.abs(a) > oa) {
              oa = Math.abs(a);
              oi = i;
            }
          });
        }
      }
    }
    // an outline much bigger than the land it traces has gone round something else: leave the block out rather than build across streets
    // (the land inside the outline is its area less the holes in it: a landmark's ground, a ring road's inside. Judged by
    // the outline alone, a block round a large landmark looked as if it had gone round something else and was left bare.)
    const holeA = areas.reduce(
      (t, a, i) =>
        t + (i !== oi && Math.abs(a) > 6 && pointInPoly(loops[i][0][0], loops[i][0][1], loops[oi]) ? Math.abs(a) : 0),
      0
    );
    if (oa - holeA > count * ZC * ZC * 1.35 + 200) continue;
    if (oa < 60) continue;
    const holes = loops.filter(
      (l, i) =>
        i !== oi && Math.abs(areas[i]) > 6 && areas[i] > 0 !== areas[oi] > 0 && pointInPoly(l[0][0], l[0][1], loops[oi])
    );
    blocks.push({
      zb,
      type,
      floors: zoneFloors(zb),
      outer: type === ZT.PARK || type === ZT.PLAZA ? loops[oi] : snapToRoads(loops[oi]), // gardens and squares keep their paths at the edge
      holes,
      area: oa,
      seed: wseed[whole[first[L]]]
    });
  }
  return blocks;
}

/* A block's height, from how many of its cells are painted at each height step (h[o + step], every cell the same
   area): the height reached by its highest BLOCK_TOP_SHARE of area, the 99th percentile. A block painted at one height
   keeps it; the block on top of a 15 to 90 hill gets 87 (the mean of its slope would be far lower: the top of a hill
   is a small area). The 1% left out keeps a stray dab of paint from lifting a whole block; it is nearly the maximum. */
const BLOCK_TOP_SHARE = 0.01;
function blockFloors(type, h, o, count) {
  const z = ZONES[type];
  if (!z || !z.mult) return 0;
  let acc = 0,
    s = 31;
  for (; s > 0; s--) if ((acc += h[o + s]) >= count * BLOCK_TOP_SHARE) break;
  return s * z.mult;
}
/* Lots follow the paint: a block is one block whatever heights are painted in it (b.floors leans to its peak, above),
   but each building takes its height from the cells painted under its own lot, so a hill painted across a big block
   rises inside it. The height reached by the top LOT_TOP_SHARE of the open cells of the shade under a footprint;
   0 where none lie under it (the caller falls back to the block's own floors). floorsUnder takes a polygon,
   floorsAt a square of half-side r metres round a point (a lot's frontage, when its footprint is not known yet). */
const LOT_TOP_SHARE = 0.1;
function floorsIn(type, x0, z0, x1, z1, inside) {
  const z = ZONES[type];
  if (!z || !z.mult) return 0;
  const h = floorsIn.h || (floorsIn.h = new Int32Array(32)),
    i0 = clamp(Math.floor(x0 / ZC), 0, ZN - 1),
    i1 = clamp(Math.floor(x1 / ZC), 0, ZN - 1),
    j0 = clamp(Math.floor(z0 / ZC), 0, ZN - 1),
    j1 = clamp(Math.floor(z1 / ZC), 0, ZN - 1);
  h.fill(0);
  let n = 0;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * ZN + i,
        zb = S.zone[k];
      if (!zb || !M.open[k] || zoneType(zb) !== type || (inside && !inside((i + 0.5) * ZC, (j + 0.5) * ZC))) continue;
      h[zb & 31]++;
      n++;
    }
  if (!n) return 0;
  let acc = 0,
    s = 31;
  for (; s > 1; s--) if ((acc += h[s]) >= n * LOT_TOP_SHARE) break;
  return clamp(s * z.mult, z.min, z.max);
}
function floorsAt(x, z, type, r = 8) {
  return floorsIn(type, x - r, z - r, x + r, z + r, null);
}
function floorsUnder(poly, type) {
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const q of poly) {
    if (q[0] < x0) x0 = q[0];
    if (q[0] > x1) x1 = q[0];
    if (q[1] < z0) z0 = q[1];
    if (q[1] > z1) z1 = q[1];
  }
  return (
    floorsIn(type, x0, z0, x1, z1, (x, z) => pointInPoly(x, z, poly)) || floorsAt((x0 + x1) / 2, (z0 + z1) / 2, type)
  );
}
/* The zone byte of a shade at a number of floors: the nearest height step, kept inside the shade's floor range.
   cellByte stands for shades without heights, which have one byte. */
function zoneByteIn(type, floors, cellByte) {
  const z = ZONES[type];
  if (!z || !z.mult) return cellByte;
  let zb = zoneByte(type, clamp(floors, z.min, z.max));
  while (zoneFloors(zb) < z.min && (zb & 31) < 31) zb++;
  while (zoneFloors(zb) > z.max && (zb & 31) > 1) zb--;
  return zb;
}

/* ================= serialisation ================= */
function b64FromBytes(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
function bytesFromB64(b) {
  const s = atob(b),
    u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}

/* The outline traced from the 2 m cells wanders up to a cell either side of the kerb line, in and out: from above, a
   block's roofs had a saw edge beside a straight road (Nicolas, 18 Dec 2026: "I just want the building footprint to
   match the shape of the roads around it"). Each point of the outline (one every 4 m at most) that lies within 2.6 m
   of a ground road's back of pavement is moved to SNAP_BACK behind it; a point near two roads goes to where their lines cross, so
   corners stay corners. An outline that would come out tangled, or much bigger or smaller, stays as it was. */
function snapToRoads(loop) {
  if (!S.paths.length || loop.length < 3) return loop;
  const R = snapRoadGrid(),
    pts = [];
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i],
      b = loop[(i + 1) % loop.length],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    for (let k = 0; k < n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  // the back of the pavement of road j nearest to p: [x, y, how far p is from it]
  const kerb = (p, cand) => {
    let best = null;
    for (const c of cand) {
      const sm = c.sm;
      let bi = -1,
        bd = Infinity;
      for (let i = Math.max(0, (c.i0 ?? 0) - 6); i < Math.min(sm.n - 1, (c.i1 ?? sm.n) + 6); i++) {
        const ax = sm.x[i],
          ay = sm.y[i],
          dx = sm.x[i + 1] - ax,
          dy = sm.y[i + 1] - ay,
          L2 = dx * dx + dy * dy || 1,
          t = clamp(((p[0] - ax) * dx + (p[1] - ay) * dy) / L2, 0, 1),
          d = (p[0] - ax - dx * t) ** 2 + (p[1] - ay - dy * t) ** 2;
        if (d < bd) [bd, bi] = [d, i + t];
      }
      if (bi < 0) continue;
      const i = Math.min(sm.n - 2, Math.floor(bi)),
        t = bi - i,
        cx = sm.x[i] + (sm.x[i + 1] - sm.x[i]) * t,
        cy = sm.y[i] + (sm.y[i + 1] - sm.y[i]) * t,
        tx = sm.x[i + 1] - sm.x[i],
        ty = sm.y[i + 1] - sm.y[i],
        tl = Math.hypot(tx, ty) || 1,
        nx = -ty / tl,
        ny = tx / tl,
        sd = (p[0] - cx) * nx + (p[1] - cy) * ny >= 0 ? 1 : -1,
        q = [cx + nx * sd * c.half, cy + ny * sd * c.half],
        off = Math.hypot(q[0] - p[0], q[1] - p[1]);
      // the end of a road is no line to snap to
      if ((bi < 0.02 || bi > sm.n - 1.02) && !c.closed) continue;
      if (off < 2.6) (best = best || []).push([q, off, c]);
    }
    return best ? best.sort((u, v) => u[1] - v[1]) : null;
  };
  // the roads near p, each with the stretch of its samples that lies near
  const near = p => {
    const m = new Map();
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const [c, i] of R.get((((p[0] / 32) | 0) + a) * 4096 + ((p[1] / 32) | 0) + b) || []) {
          const q = m.get(c);
          if (q) {
            q.i0 = Math.min(q.i0, i);
            q.i1 = Math.max(q.i1, i);
          } else m.set(c, { sm: c.sm, half: c.half, closed: c.closed, i0: i, i1: i });
        }
    return [...m.values()];
  };
  const out = pts.map(p => {
    const k = kerb(p, near(p));
    if (!k) return p;
    let q = k[0][0];
    if (k.length > 1) {
      // two kerbs: go back and forth between their lines until it settles where they cross
      const two = [k[0][2], k[1][2]];
      for (let it = 0; it < 12; it++) {
        const a = kerb(q, [two[it % 2]]);
        if (!a) break;
        q = a[0][0];
      }
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 3.2) q = k[0][0];
    }
    return q;
  });
  const res = simplifyClosed(out, 0.25),
    A0 = Math.abs(polyArea(loop)),
    A1 = Math.abs(polyArea(res));
  if (res.length < 3 || A1 < A0 * 0.8 || A1 > A0 * 1.2 || selfIntersects(res)) return loop;
  return res;
}
// how far behind the back of the pavement a snapped outline stands: about where the traced cells kept it on average,
// so porches, steps and front gardens that reach out from the wall line still end on the pavement
const SNAP_BACK = 0.8;
function snapRoadGrid() {
  if (snapRoadGrid.for === S.paths && snapRoadGrid.n === S.paths.length) return snapRoadGrid.g;
  const g = new Map();
  for (const p of S.paths) {
    const K = KINDS[p.kind];
    if (!K || p.kind === 'rail' || (p.level || 'ground') !== 'ground') continue;
    const sm = samplePath(p),
      c = { sm, half: K.road / 2 + (K.walk || 0) + SNAP_BACK, closed: p.closed };
    for (let i = 0; i < sm.n; i += 4) {
      const k = ((sm.x[i] / 32) | 0) * 4096 + ((sm.y[i] / 32) | 0);
      let l = g.get(k);
      if (!l) g.set(k, (l = []));
      l.push([c, i]);
    }
  }
  Object.assign(snapRoadGrid, { for: S.paths, n: S.paths.length, g });
  return g;
}
