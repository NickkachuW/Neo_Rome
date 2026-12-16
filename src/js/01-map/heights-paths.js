/* While the megastructure builds the town on one of its decks, the ground is that deck: every building helper that asks
   for the height of the ground gets the deck's height instead. */
let GROUND_OVR = null;
// ...and while it does, nothing may rise more than HEIGHT_CAP metres above that deck, and the age of the ground (how thick the
// Roman bases are) is AGE_OVR instead of the distance from the forum.
let HEIGHT_CAP = null,
  AGE_OVR = null;
/* Level the ground for a large building: flat at the height of (cx, cy) within r0 metres, eased back into the land
   by r1. For the built-in cities, which set S.hm themselves; call it after the heights are filled in. */
function levelSite(cx, cy, r0, r1) {
  const t0 = hAt(cx, cy);
  for (let j = 0; j < HV; j++)
    for (let i = 0; i < HV; i++) {
      const d = Math.hypot(i * HC - cx, j * HC - cy);
      if (d < r1) S.hm[j * HV + i] = lerp(t0, S.hm[j * HV + i], smooth01((d - r0) / (r1 - r0)));
    }
}
function hAt(x, y) {
  if (GROUND_OVR !== null) return GROUND_OVR;
  const gx = clamp(x / HC, 0, HN - 1e-6),
    gy = clamp(y / HC, 0, HN - 1e-6);
  const i = gx | 0,
    j = gy | 0,
    u = gx - i,
    v = gy - j,
    k = j * HV + i,
    hm = S.hm;
  const a = hm[k],
    b = hm[k + 1],
    c = hm[k + HV],
    d = hm[k + HV + 1];
  return u + v <= 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d);
}

/* ================= path sampling ================= */
function crPoint(p0, p1, p2, p3, t, out) {
  const d01 = Math.pow((p1.x - p0.x) ** 2 + (p1.y - p0.y) ** 2, 0.25) || 1e-3;
  const d12 = Math.pow((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2, 0.25) || 1e-3;
  const d23 = Math.pow((p3.x - p2.x) ** 2 + (p3.y - p2.y) ** 2, 0.25) || 1e-3;
  const t1 = d01,
    t2 = t1 + d12,
    t3 = t2 + d23,
    tt = t1 + (t2 - t1) * t;
  const a1x = (p0.x * (t1 - tt) + p1.x * tt) / t1,
    a1y = (p0.y * (t1 - tt) + p1.y * tt) / t1;
  const a2x = (p1.x * (t2 - tt) + p2.x * (tt - t1)) / (t2 - t1),
    a2y = (p1.y * (t2 - tt) + p2.y * (tt - t1)) / (t2 - t1);
  const a3x = (p2.x * (t3 - tt) + p3.x * (tt - t2)) / (t3 - t2),
    a3y = (p2.y * (t3 - tt) + p3.y * (tt - t2)) / (t3 - t2);
  const b1x = (a1x * (t2 - tt) + a2x * tt) / t2,
    b1y = (a1y * (t2 - tt) + a2y * tt) / t2;
  const b2x = (a2x * (t3 - tt) + a3x * (tt - t1)) / (t3 - t1),
    b2y = (a2y * (t3 - tt) + a3y * (tt - t1)) / (t3 - t1);
  out.x = (b1x * (t2 - tt) + b2x * (tt - t1)) / (t2 - t1);
  out.y = (b1y * (t2 - tt) + b2y * (tt - t1)) / (t2 - t1);
}

/* Sample a path into a dense polyline. Points flagged c:1 are corners; the rest are smooth. */
function buildSamples(pts, closed, step) {
  const P = [];
  for (const q of pts) {
    const l = P[P.length - 1];
    if (!l || Math.hypot(q.x - l.x, q.y - l.y) > 0.05) P.push(q);
  }
  if (closed && P.length > 2 && Math.hypot(P[0].x - P[P.length - 1].x, P[0].y - P[P.length - 1].y) <= 0.05) P.pop();
  const n = P.length;
  if (n < 2)
    return {
      n: 0,
      len: 0,
      x: [],
      y: [],
      s: [],
      nx: [],
      ny: [],
      ms: [],
      closed: false
    };
  closed = closed && n > 2;
  const xs = [],
    ys = [],
    sg = [],
    segs = closed ? n : n - 1,
    tmp = { x: 0, y: 0 };
  const get = i => (closed ? P[((i % n) + n) % n] : P[i]);
  for (let i = 0; i < segs; i++) {
    const p1 = get(i),
      p2 = get(i + 1);
    let p0 = !p1.c && (closed || i > 0) ? get(i - 1) : null;
    let p3 = !p2.c && (closed || i + 2 < n) ? get(i + 2) : null;
    if (!p0) p0 = { x: 2 * p1.x - p2.x, y: 2 * p1.y - p2.y };
    if (!p3) p3 = { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y };
    const chord = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const m = Math.max(1, Math.ceil((chord * 1.12) / step));
    for (let k = 0; k < m; k++) {
      sg.push(i);
      if (k === 0) {
        xs.push(p1.x);
        ys.push(p1.y);
        continue;
      }
      crPoint(p0, p1, p2, p3, k / m, tmp);
      xs.push(tmp.x);
      ys.push(tmp.y);
    }
  }
  const last = closed ? P[0] : P[n - 1];
  xs.push(last.x);
  ys.push(last.y);
  sg.push(segs - 1);
  const N = xs.length,
    ss = new Float32Array(N),
    nx = new Float32Array(N),
    ny = new Float32Array(N),
    ms = new Float32Array(N);
  for (let i = 1; i < N; i++) ss[i] = ss[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
  for (let i = 0; i < N; i++) {
    let ia = i - 1,
      ib = i + 1;
    if (closed) {
      if (ia < 0) ia = N - 2;
      if (ib >= N) ib = 1;
    }
    let ax = 0,
      ay = 0,
      bx = 0,
      by = 0;
    if (ia >= 0) {
      ax = xs[i] - xs[ia];
      ay = ys[i] - ys[ia];
      const l = Math.hypot(ax, ay) || 1;
      ax /= l;
      ay /= l;
    }
    if (ib < N) {
      bx = xs[ib] - xs[i];
      by = ys[ib] - ys[i];
      const l = Math.hypot(bx, by) || 1;
      bx /= l;
      by /= l;
    }
    if (ia < 0) {
      ax = bx;
      ay = by;
    }
    if (ib >= N) {
      bx = ax;
      by = ay;
    }
    let tx = ax + bx,
      ty = ay + by;
    const l = Math.hypot(tx, ty);
    if (l < 1e-4) {
      tx = ax;
      ty = ay;
    } else {
      tx /= l;
      ty /= l;
    }
    nx[i] = -ty;
    ny[i] = tx;
    ms[i] = 1 / Math.max(0.5, tx * ax + ty * ay);
  }
  return {
    n: N,
    len: ss[N - 1],
    x: xs,
    y: ys,
    s: ss,
    nx,
    ny,
    ms,
    seg: sg,
    closed
  };
}
function samplePath(p) {
  if (!p._s)
    Object.defineProperty(p, '_s', {
      value: buildSamples(p.pts, p.closed, 2),
      writable: true,
      enumerable: false,
      configurable: true
    });
  return p._s;
}
function touchPath(p) {
  if (p._s) p._s = null;
  dirty.roads = true;
}

/* Dead ends: the open ends of ground streets, alleys and walkways that stop in nothing (16 Dec 2026; the street details
   give each an ending, 82-dead-ends.js). An end is dead when no other road (rail apart) comes within 10 m of its tip.
   Left out: ends within 30 m of the map's edge, tips less than 6 m from another road's kerb (a near miss that reads as
   a junction), and ends that open onto paving, a garden or unzoned ground such as the beach (nothing closes them).
   Each: { p, end (0 or 1), x, y, dx, dy (unit, out of the tip), kind, half (kerb to middle), leg (metres back to the
   last junction: another road's line within 3 m, or another road's end within 10 m), d (to the nearest other road),
   ahead and beside (the shade 6 to 18 m past the tip, and either side of the last 12 m) }. all: the left-out ones
   too, each with why (skip: 'edge', 'kerb' or 'open'). */
function deadEnds(all) {
  const CAND = { street: 1, alley: 1, foot: 1 },
    G = 12,
    grid = new Map(),
    sms = S.paths.map(p => (p.kind === 'rail' ? null : samplePath(p))),
    half = p => KINDS[p.kind].road / 2 + KINDS[p.kind].walk;
  sms.forEach((sm, j) => {
    if (!sm) return;
    for (let a = 0; a < sm.n; a++) {
      const k = ((sm.x[a] / G) | 0) * 4096 + ((sm.y[a] / G) | 0);
      let l = grid.get(k);
      if (!l) grid.set(k, (l = []));
      l.push(j, a);
    }
  });
  // every sample of another road within r of (x, y): fn(road index, sample index, distance)
  const around = (x, y, r, fn) => {
    for (let cx = ((x - r) / G) | 0; (cx <= (x + r) / G) | 0; cx++)
      for (let cy = ((y - r) / G) | 0; (cy <= (y + r) / G) | 0; cy++) {
        const l = grid.get(cx * 4096 + cy);
        if (!l) continue;
        for (let q = 0; q < l.length; q += 2) {
          const sq = sms[l[q]],
            d = Math.hypot(sq.x[l[q + 1]] - x, sq.y[l[q + 1]] - y);
          if (d < r) fn(l[q], l[q + 1], d);
        }
      }
  };
  const zAt = (x, y) =>
    x < 0 || y < 0 || x >= WORLD || y >= WORLD
      ? 0
      : zoneType(S.zone[Math.min(ZN - 1, (y / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0)]);
  const most = c => {
    let b = 0;
    for (const z in c) if (c[z] > (c[b] || 0)) b = +z;
    return b;
  };
  const out = [];
  S.paths.forEach((p, i) => {
    if (!CAND[p.kind] || p.closed || p.level !== 'ground') return;
    const sm = sms[i];
    if (sm.n < 3) return;
    for (const e of [0, 1]) {
      const k = e ? sm.n - 1 : 0,
        x = sm.x[k],
        y = sm.y[k];
      let d = 30,
        dK = 30;
      around(x, y, 30, (j, a, dd) => {
        if (j === i && Math.abs(sm.s[a] - sm.s[k]) < 25) return;
        if (dd < d) d = dd;
        dK = Math.min(dK, dd - half(S.paths[j]));
      });
      if (d <= 10) continue;
      const k2 = e ? Math.max(0, sm.n - 4) : Math.min(sm.n - 1, 3),
        L = Math.hypot(x - sm.x[k2], y - sm.y[k2]) || 1,
        dx = (x - sm.x[k2]) / L,
        dy = (y - sm.y[k2]) / L;
      let leg = sm.len;
      for (let a = k; a >= 0 && a < sm.n && leg === sm.len; a += e ? -1 : 1)
        around(sm.x[a], sm.y[a], 10, (j, b, dd) => {
          if (j === i) return;
          const sq = sms[j];
          if (dd < 3 || (!S.paths[j].closed && (b === 0 || b === sq.n - 1))) leg = Math.abs(sm.s[a] - sm.s[k]);
        });
      const za = {},
        zb = {};
      for (let a = 6; a <= 18; a += 3)
        for (let b = -8; b <= 8; b += 4) {
          const z = zAt(x + dx * a - dy * b, y + dy * a + dx * b);
          za[z] = (za[z] || 0) + 1;
        }
      for (let a = -12; a <= -2; a += 2)
        for (const b of [-9, 9]) {
          const z = zAt(x + dx * a - dy * b, y + dy * a + dx * b);
          zb[z] = (zb[z] || 0) + 1;
        }
      const ahead = most(za),
        skip =
          Math.min(x, y, WORLD - x, WORLD - y) < 30
            ? 'edge'
            : dK < 6
              ? 'kerb'
              : ahead === 0 || ahead === ZT.PLAZA || ahead === ZT.PARK
                ? 'open'
                : '';
      if (skip && !all) continue;
      out.push({ p, end: e, x, y, dx, dy, kind: p.kind, half: half(p), leg, d, ahead, beside: most(zb), skip });
    }
  });
  return out;
}

/* position along a sampled path at arc length s */
function pathAt(sm, s, out) {
  s = clamp(s, 0, sm.len);
  let lo = 0,
    hi = sm.n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (sm.s[mid] <= s) lo = mid;
    else hi = mid;
  }
  const seg = sm.s[hi] - sm.s[lo] || 1,
    t = (s - sm.s[lo]) / seg;
  out.x = lerp(sm.x[lo], sm.x[hi], t);
  out.y = lerp(sm.y[lo], sm.y[hi], t);
  out.i = lo;
  out.t = t;
  const dx = sm.x[hi] - sm.x[lo],
    dy = sm.y[hi] - sm.y[lo],
    l = Math.hypot(dx, dy) || 1;
  out.tx = dx / l;
  out.ty = dy / l;
  return out;
}

/* a station sits on the nearest rail line and takes up a stretch of it */
function stationSpan(st) {
  let best = null,
    bd = 16;
  for (const p of S.paths) {
    if (p.kind !== 'rail') continue;
    const sm = samplePath(p);
    for (let i = 0; i < sm.n; i++) {
      const d = Math.hypot(sm.x[i] - st.x, sm.y[i] - st.y);
      if (d < bd) {
        bd = d;
        best = { p, sm, i };
      }
    }
  }
  if (!best) return null;
  const sm = best.sm,
    s0 = sm.s[best.i];
  return {
    p: best.p,
    sm,
    s0,
    sa: Math.max(0, s0 - STATION.len / 2),
    sb: Math.min(sm.len, s0 + STATION.len / 2),
    cx: sm.x[best.i],
    cy: sm.y[best.i]
  };
}

/* ================= raster masks ================= */
const M = {
  h: new Float32Array(ZN * ZN), // ground height at each zone cell
  roadA: new Uint8Array(ZN * ZN), // coverage by full road corridors
  carA: new Uint8Array(ZN * ZN), // coverage by carriageways only
  base: new Float32Array(ZN * ZN), // 1 = free buildable land, 0 = road or water
  open: new Uint8Array(ZN * ZN)
};
let maskCanvas = null,
  maskCtx = null;
function rasterPaths(widthFn, target, withStations) {
  if (!maskCanvas) {
    maskCanvas = document.createElement('canvas');
    maskCanvas.width = maskCanvas.height = ZN;
    maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  }
  const c = maskCtx;
  c.clearRect(0, 0, ZN, ZN);
  c.strokeStyle = '#000';
  c.fillStyle = '#000';
  c.lineJoin = 'round';
  for (const p of S.paths) {
    const s = samplePath(p);
    if (s.n < 2) continue;
    c.lineWidth = widthFn(p) / ZC;
    c.lineCap = p.kind === 'rail' ? 'butt' : 'round';
    c.beginPath();
    c.moveTo(s.x[0] / ZC, s.y[0] / ZC);
    for (let i = 1; i < s.n; i++) c.lineTo(s.x[i] / ZC, s.y[i] / ZC);
    c.stroke();
  }
  if (withStations)
    for (const st of S.stations) {
      const sp = stationSpan(st);
      if (!sp) continue;
      c.lineWidth = (STATION.half * 2 + (isRome() ? 11 : 3)) / ZC;
      c.lineCap = 'butt';
      c.beginPath();
      let on = false;
      const ext = isRome() ? 62 : 0;
      for (let i = 0; i < sp.sm.n; i++) {
        if (sp.sm.s[i] < sp.sa - ext || sp.sm.s[i] > sp.sb + ext) continue;
        if (on) c.lineTo(sp.sm.x[i] / ZC, sp.sm.y[i] / ZC);
        else {
          c.moveTo(sp.sm.x[i] / ZC, sp.sm.y[i] / ZC);
          on = true;
        }
      }
      c.stroke();
    }
  if (withStations)
    for (const m of S.marks) {
      const sh = markShape(m);
      c.beginPath();
      sh.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] / ZC, q[1] / ZC));
      c.closePath();
      c.fill();
    }
  const d = c.getImageData(0, 0, ZN, ZN).data;
  for (let i = 0, k = 3; i < ZN * ZN; i++, k += 4) target[i] = d[k];
}
function ensureMasks() {
  if (!dirty.heights && !dirty.roads) return;
  if (dirty.heights) {
    for (let j = 0, k = 0; j < ZN; j++) {
      const y = (j + 0.5) * ZC;
      for (let i = 0; i < ZN; i++, k++) M.h[k] = hAt((i + 0.5) * ZC, y);
    }
  }
  if (dirty.roads) {
    rasterPaths(totalWidth, M.roadA, true);
    rasterPaths(p => KINDS[p.kind].road, M.carA);
  }
  for (let k = 0; k < ZN * ZN; k++) {
    const land = clamp(0.5 + (M.h[k] - SHORE) * 0.7, 0, 1);
    const b = Math.min(1 - M.roadA[k] / 255, land);
    M.base[k] = b;
    M.open[k] = b > 0.5 ? 1 : 0;
  }
  dirty.heights = dirty.roads = false;
}

/* Fill the block under (x,y) with a zone byte: every open cell of the same shade type as the one clicked, whatever
   heights are painted on them (a block is cut by shade type, see extractBlocks). Changing the shade scales each cell's
   own height from the old shade's floor range into the new one's (the old minimum becomes the new minimum, the old
   maximum the new maximum), so a painted hill keeps its shape; cells that had no height take zb's. Keeping the shade
   sets every cell to zb's height, as the floors slider asks. Returns the number of cells changed (-1 on a road or water). */
function fillBlock(x, y, zb) {
  ensureMasks();
  const cx = clamp(Math.floor(x / ZC), 0, ZN - 1),
    cy = clamp(Math.floor(y / ZC), 0, ZN - 1),
    start = cy * ZN + cx;
  if (!M.open[start]) return -1;
  const from = S.zone[start] ? zoneType(S.zone[start]) : 0,
    to = zb ? zoneType(zb) : 0,
    zf = ZONES[from],
    zt = ZONES[to],
    keepHeights = from !== to && zf && zf.mult && zt && zt.mult,
    scale = fl => (zf.max > zf.min ? zt.min + ((fl - zf.min) * (zt.max - zt.min)) / (zf.max - zf.min) : zt.def),
    typeOf = c => (S.zone[c] ? zoneType(S.zone[c]) : 0),
    seen = new Uint8Array(ZN * ZN),
    stack = new Int32Array(ZN * ZN);
  let sp = 0,
    count = 0;
  stack[sp++] = start;
  seen[start] = 1;
  while (sp) {
    const c = stack[--sp],
      i = c % ZN,
      old = S.zone[c],
      fl = keepHeights ? zoneFloors(old) : 0,
      nb = fl ? zoneByteIn(to, scale(fl), zb) : zb;
    if (nb !== old) {
      S.zone[c] = nb;
      count++;
    }
    for (const n of [
      i > 0 ? c - 1 : -1,
      i < ZN - 1 ? c + 1 : -1,
      c >= ZN ? c - ZN : -1,
      c < ZN * (ZN - 1) ? c + ZN : -1
    ])
      if (n >= 0 && !seen[n] && M.open[n] && typeOf(n) === from) {
        seen[n] = 1;
        stack[sp++] = n;
      }
  }
  return count;
}
/* shade every zone cell whose centre lies inside the polygon pts [{x, y}]; returns the number of cells */
function paintZonePoly(pts, zb) {
  const P = pts.map(p => [p.x, p.y]),
    xs = pts.map(p => p.x),
    ys = pts.map(p => p.y),
    x0 = clamp(Math.floor(Math.min(...xs) / ZC), 0, ZN - 1),
    x1 = clamp(Math.floor(Math.max(...xs) / ZC), 0, ZN - 1),
    y0 = clamp(Math.floor(Math.min(...ys) / ZC), 0, ZN - 1),
    y1 = clamp(Math.floor(Math.max(...ys) / ZC), 0, ZN - 1);
  let n = 0;
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++)
      if (pointInPoly((i + 0.5) * ZC, (j + 0.5) * ZC, P)) {
        S.zone[j * ZN + i] = zb;
        n++;
      }
  return n;
}
function paintZone(x, y, r, zb) {
  const x0 = clamp(Math.floor((x - r) / ZC), 0, ZN - 1),
    x1 = clamp(Math.floor((x + r) / ZC), 0, ZN - 1);
  const y0 = clamp(Math.floor((y - r) / ZC), 0, ZN - 1),
    y1 = clamp(Math.floor((y + r) / ZC), 0, ZN - 1),
    r2 = r * r;
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      const dx = (i + 0.5) * ZC - x,
        dy = (j + 0.5) * ZC - y;
      if (dx * dx + dy * dy <= r2) S.zone[j * ZN + i] = zb;
    }
}

/* ================= polygon tools ================= */
