function polyArea(p) {
  let a = 0;
  for (let i = 0, n = p.length; i < n; i++) {
    const q = p[(i + 1) % n];
    a += p[i][0] * q[1] - q[0] * p[i][1];
  }
  return a / 2;
}
function pointInPoly(x, y, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0],
      yi = p[i][1],
      xj = p[j][0],
      yj = p[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distSeg(x, y, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay,
    l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1) : 0;
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}
function distToPoly(x, y, p) {
  let d = Infinity;
  for (let i = 0, n = p.length; i < n; i++) {
    const q = p[(i + 1) % n];
    const v = distSeg(x, y, p[i][0], p[i][1], q[0], q[1]);
    if (v < d) d = v;
  }
  return d;
}
function dpSimplify(pts, tol) {
  const n = pts.length;
  if (n < 3) return pts.slice();
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack = [0, n - 1];
  while (stack.length) {
    const b = stack.pop(),
      a = stack.pop();
    let md = 0,
      mi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = distSeg(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]);
      if (d > md) {
        md = d;
        mi = i;
      }
    }
    if (mi >= 0 && md > tol) {
      keep[mi] = 1;
      stack.push(a, mi, mi, b);
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i]);
  return out;
}
function simplifyClosed(pts, tol) {
  const n = pts.length;
  if (n < 5) return pts.slice();
  let far = 0,
    fd = 0;
  for (let i = 1; i < n; i++) {
    const d = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2;
    if (d > fd) {
      fd = d;
      far = i;
    }
  }
  const a = dpSimplify(pts.slice(0, far + 1), tol),
    b = dpSimplify(pts.slice(far).concat([pts[0]]), tol);
  return a.slice(0, -1).concat(b.slice(0, -1));
}
function segsCross(a, b, c, d) {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const o1 = o(a, b, c),
    o2 = o(a, b, d),
    o3 = o(c, d, a),
    o4 = o(c, d, b);
  return o1 > 0 !== o2 > 0 && o3 > 0 !== o4 > 0;
}
function selfIntersects(p) {
  const n = p.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segsCross(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return true;
    }
  return false;
}
/* move every edge inward by d; returns null when the result is not a clean polygon */
function insetPoly(poly, d) {
  const src = simplifyClosed(poly, Math.max(0.6, d * 0.25)),
    n = src.length;
  if (n < 3) return null;
  const A = polyArea(src),
    sg = A > 0 ? 1 : -1,
    out = [];
  for (let i = 0; i < n; i++) {
    const p0 = src[(i + n - 1) % n],
      p1 = src[i],
      p2 = src[(i + 1) % n];
    let ax = p1[0] - p0[0],
      ay = p1[1] - p0[1],
      bx = p2[0] - p1[0],
      by = p2[1] - p1[1];
    const la = Math.hypot(ax, ay) || 1,
      lb = Math.hypot(bx, by) || 1;
    ax /= la;
    ay /= la;
    bx /= lb;
    by /= lb;
    const n1x = -ay * sg,
      n1y = ax * sg,
      n2x = -by * sg,
      n2y = bx * sg,
      den = 1 + n1x * n2x + n1y * n2y;
    if (den < 0.03) continue;
    out.push([p1[0] + ((n1x + n2x) * d) / den, p1[1] + ((n1y + n2y) * d) / den]);
  }
  if (out.length < 3) return null;
  const A2 = polyArea(out);
  if (A2 * sg <= 4 || Math.abs(A2) >= Math.abs(A)) return null;
  if (selfIntersects(out)) return null;
  for (const q of out) {
    if (!pointInPoly(q[0], q[1], src) || distToPoly(q[0], q[1], src) < d * 0.6) return null;
  }
  return out;
}
function shrinkPoly(poly, pole, d) {
  if (pole.r < d + 2) return null;
  const f = 1 - d / pole.r,
    out = poly.map(q => [pole.x + (q[0] - pole.x) * f, pole.y + (q[1] - pole.y) * f]);
  for (const q of out) if (!pointInPoly(q[0], q[1], poly)) return null;
  return out;
}
function insetOrShrink(poly, pole, d) {
  return insetPoly(poly, d) || shrinkPoly(poly, pole, d);
}
/* the point farthest from every edge, with that distance as r */
function polePoint(poly, holes) {
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (const q of poly) {
    if (q[0] < x0) x0 = q[0];
    if (q[0] > x1) x1 = q[0];
    if (q[1] < y0) y0 = q[1];
    if (q[1] > y1) y1 = q[1];
  }
  const best = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: -1 };
  const test = (x, y) => {
    if (!pointInPoly(x, y, poly)) return;
    let r = distToPoly(x, y, poly);
    if (holes)
      for (const h of holes) {
        if (pointInPoly(x, y, h)) return;
        r = Math.min(r, distToPoly(x, y, h));
      }
    if (r > best.r) {
      best.x = x;
      best.y = y;
      best.r = r;
    }
  };
  let step = Math.max(x1 - x0, y1 - y0) / 18;
  for (let y = y0 + step / 2; y < y1; y += step) for (let x = x0 + step / 2; x < x1; x += step) test(x, y);
  for (let pass = 0; pass < 2; pass++) {
    const bx = best.x,
      by = best.y;
    step /= 4;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) test(bx + i * step, by + j * step);
  }
  return best;
}

/* ================= block extraction ================= */
const MS_TABLE = [
  [],
  ['L', 'B'],
  ['B', 'R'],
  ['L', 'R'],
  ['T', 'R'],
  ['T', 'R', 'L', 'B'],
  ['T', 'B'],
  ['T', 'L'],
  ['T', 'L'],
  ['T', 'B'],
  ['T', 'L', 'B', 'R'],
  ['T', 'R'],
  ['L', 'R'],
  ['B', 'R'],
  ['L', 'B'],
  []
];
/* the exact outline of a labelled region along cell edges, as closed loops in world metres */
/* A loop traced along cell edges runs in steps of 2 m wherever the land runs on a slant: seen from above, a roof
   with a saw edge beside a smooth road (Nicolas, 18 Dec 2026, at 646, 2486). In a staircase the turns go left, right,
   left, right; such corners are dropped and only the middles of the edges kept, so it becomes the slant it stands for.
   A real corner (its neighbour turns the same way) stays. Simplify the result with a tolerance near 1 m. */
function unstair(pts) {
  const n = pts.length,
    out = [];
  if (n < 6) return pts.slice();
  const turn = i => {
    const a = pts[(i + n - 1) % n],
      b = pts[i],
      c = pts[(i + 1) % n];
    return Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]));
  };
  const T = pts.map((p, i) => turn(i));
  for (let i = 0; i < n; i++) {
    const p = pts[i],
      q = pts[(i + 1) % n];
    if (T[i] === T[(i + n - 1) % n] || T[i] === T[(i + 1) % n] || T[i] === 0) out.push(p);
    out.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  }
  return out;
}
function pixelLoops(label, L, x0, y0, x1, y1) {
  const W = ZN + 1,
    nxt = new Map(),
    inR = (i, j) => i >= 0 && j >= 0 && i < ZN && j < ZN && label[j * ZN + i] === L;
  const add = (a, b) => {
    let l = nxt.get(a);
    if (!l) nxt.set(a, (l = []));
    l.push(b);
  };
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      if (!inR(i, j)) continue;
      const c = j * W + i; // corner ids: top-left of cell (i, j)
      if (!inR(i, j - 1)) add(c, c + 1);
      if (!inR(i + 1, j)) add(c + 1, c + 1 + W);
      if (!inR(i, j + 1)) add(c + 1 + W, c + W);
      if (!inR(i - 1, j)) add(c + W, c);
    }
  const loops = [];
  for (const [start, l0] of nxt)
    while (l0.length) {
      const loop = [];
      let a = start,
        b = l0.pop(),
        prev = a,
        guard = 0;
      while (guard++ < 200000) {
        loop.push([(a % W) * ZC, ((a / W) | 0) * ZC]);
        if (b === start) break;
        const outs = nxt.get(b);
        if (!outs || !outs.length) break;
        // at a corner shared diagonally, keep turning the same way so loops do not cross
        let k = 0;
        if (outs.length > 1) {
          const dx = (b % W) - (a % W),
            dy = ((b / W) | 0) - ((a / W) | 0);
          k = outs.findIndex(o => {
            const ex = (o % W) - (b % W),
              ey = ((o / W) | 0) - ((b / W) | 0);
            return dx * ey - dy * ex > 0;
          });
          if (k < 0) k = 0;
        }
        const nb = outs.splice(k, 1)[0];
        a = b;
        b = nb;
      }
      if (loop.length >= 4) loops.push(loop);
    }
  return loops;
}
function contourLoops(label, L, x0, y0, x1, y1) {
  const w = x1 - x0 + 3,
    h = y1 - y0 + 3,
    g = new Float32Array(w * h);
  // membership (this block, or road/water next to it), blurred so brushed zone edges come out straight instead of stepped
  const mw = w + 2,
    mh = h + 2,
    memb = new Uint8Array(mw * mh);
  for (let j = 0; j < mh; j++) {
    const gy = y0 - 2 + j;
    if (gy < 0 || gy >= ZN) continue;
    for (let i = 0; i < mw; i++) {
      const gx = x0 - 2 + i;
      if (gx < 0 || gx >= ZN) continue;
      const idx = gy * ZN + gx;
      memb[j * mw + i] = label[idx] === L || !M.open[idx] ? 1 : 0;
    }
  }
  for (let j = 0; j < h; j++) {
    const gy = y0 - 1 + j;
    if (gy < 0 || gy >= ZN) continue;
    for (let i = 0; i < w; i++) {
      const gx = x0 - 1 + i;
      if (gx < 0 || gx >= ZN) continue;
      const idx = gy * ZN + gx,
        m = (j + 1) * mw + i + 1;
      const f =
        (memb[m - mw - 1] +
          memb[m - mw] +
          memb[m - mw + 1] +
          memb[m - 1] +
          memb[m] +
          memb[m + 1] +
          memb[m + mw - 1] +
          memb[m + mw] +
          memb[m + mw + 1]) /
        9;
      g[j * w + i] = Math.min(M.base[idx], f);
    }
  }
  const segA = [],
    segB = [],
    edgeSeg = new Int32Array(w * h * 4).fill(-1);
  const addSeg = (a, b) => {
    const s = segA.length;
    segA.push(a);
    segB.push(b);
    for (const e of [a, b]) {
      if (edgeSeg[e * 2] < 0) edgeSeg[e * 2] = s;
      else edgeSeg[e * 2 + 1] = s;
    }
  };
  for (let j = 0; j < h - 1; j++)
    for (let i = 0; i < w - 1; i++) {
      const k = j * w + i;
      const code =
        (g[k] > 0.5 ? 8 : 0) | (g[k + 1] > 0.5 ? 4 : 0) | (g[k + w + 1] > 0.5 ? 2 : 0) | (g[k + w] > 0.5 ? 1 : 0);
      const t = MS_TABLE[code];
      if (!t.length) continue;
      const E = { T: 2 * k, B: 2 * (k + w), L: 2 * k + 1, R: 2 * (k + 1) + 1 };
      addSeg(E[t[0]], E[t[1]]);
      if (t.length > 2) addSeg(E[t[2]], E[t[3]]);
    }
  const pt = e => {
    const k = e >> 1,
      i = k % w,
      j = (k / w) | 0;
    let px, py;
    if (e & 1) {
      const a = g[k],
        b = g[k + w];
      px = i;
      py = j + (0.5 - a) / (b - a);
    } else {
      const a = g[k],
        b = g[k + 1];
      px = i + (0.5 - a) / (b - a);
      py = j;
    }
    return [(x0 - 1 + px + 0.5) * ZC, (y0 - 1 + py + 0.5) * ZC];
  };
  const used = new Uint8Array(segA.length),
    loops = [];
  for (let s0 = 0; s0 < segA.length; s0++) {
    if (used[s0]) continue;
    used[s0] = 1;
    const start = segA[s0];
    let e = segB[s0],
      cur = s0,
      guard = 0;
    const pts = [pt(start)];
    while (e !== start && guard++ < 400000) {
      pts.push(pt(e));
      const nxt = edgeSeg[e * 2] === cur ? edgeSeg[e * 2 + 1] : edgeSeg[e * 2];
      if (nxt < 0 || used[nxt]) break;
      used[nxt] = 1;
      e = segA[nxt] === e ? segB[nxt] : segA[nxt];
      cur = nxt;
    }
    if (pts.length >= 4) loops.push(pts);
  }
  return loops;
}
/* Distance from a block's outline sampled on a 2 m grid, and the outline moved inward by d traced from it: works for any block shape. */
function polyField(poly) {
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (const q of poly) {
    if (q[0] < x0) x0 = q[0];
    if (q[0] > x1) x1 = q[0];
    if (q[1] < y0) y0 = q[1];
    if (q[1] > y1) y1 = q[1];
  }
  const c = 2,
    w = Math.ceil((x1 - x0) / c) + 3,
    h = Math.ceil((y1 - y0) / c) + 3,
    g = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + (i - 1) * c,
        y = y0 + (j - 1) * c;
      g[j * w + i] = pointInPoly(x, y, poly) ? distToPoly(x, y, poly) : -1;
    }
  return { g, w, h, x0: x0 - c, y0: y0 - c, c };
}
function fieldLoops(F, d, minArea) {
  const g = F.g,
    w = F.w,
    h = F.h,
    segA = [],
    segB = [],
    edgeSeg = new Int32Array(w * h * 4).fill(-1);
  const addSeg = (a, b) => {
    const s = segA.length;
    segA.push(a);
    segB.push(b);
    for (const e of [a, b]) {
      if (edgeSeg[e * 2] < 0) edgeSeg[e * 2] = s;
      else edgeSeg[e * 2 + 1] = s;
    }
  };
  for (let j = 0; j < h - 1; j++)
    for (let i = 0; i < w - 1; i++) {
      const k = j * w + i;
      const code = (g[k] > d ? 8 : 0) | (g[k + 1] > d ? 4 : 0) | (g[k + w + 1] > d ? 2 : 0) | (g[k + w] > d ? 1 : 0);
      const t = MS_TABLE[code];
      if (!t.length) continue;
      const E = { T: 2 * k, B: 2 * (k + w), L: 2 * k + 1, R: 2 * (k + 1) + 1 };
      addSeg(E[t[0]], E[t[1]]);
      if (t.length > 2) addSeg(E[t[2]], E[t[3]]);
    }
  const pt = e => {
    const k = e >> 1,
      i = k % w,
      j = (k / w) | 0;
    let px = i,
      py = j;
    if (e & 1) {
      const a = g[k],
        b = g[k + w];
      py = j + (d - a) / (b - a);
    } else {
      const a = g[k],
        b = g[k + 1];
      px = i + (d - a) / (b - a);
    }
    return [F.x0 + px * F.c, F.y0 + py * F.c];
  };
  const used = new Uint8Array(segA.length),
    loops = [];
  for (let s0 = 0; s0 < segA.length; s0++) {
    if (used[s0]) continue;
    used[s0] = 1;
    const start = segA[s0];
    let e = segB[s0],
      cur = s0,
      guard = 0,
      closed = false;
    const pts = [pt(start)];
    while (guard++ < 200000) {
      if (e === start) {
        closed = true;
        break;
      }
      pts.push(pt(e));
      const nxt = edgeSeg[e * 2] === cur ? edgeSeg[e * 2 + 1] : edgeSeg[e * 2];
      if (nxt < 0 || used[nxt]) break;
      used[nxt] = 1;
      e = segA[nxt] === e ? segB[nxt] : segA[nxt];
      cur = nxt;
    }
    if (!closed || pts.length < 4) continue;
    const sp = simplifyClosed(pts, 0.7);
    if (sp.length >= 3 && Math.abs(polyArea(sp)) >= minArea) loops.push(sp);
  }
  return loops.sort((a, b) => Math.abs(polyArea(b)) - Math.abs(polyArea(a)));
}
/* Every zoned patch of free land bounded by roads, water or another zone becomes a block. */
