/* ---------- buildings ---------- */
function rectPoly(cx, cy, ang, a, b, ch) {
  const ux = Math.cos(ang),
    uy = Math.sin(ang),
    P = (u, v) => [cx + ux * u - uy * v, cy + uy * u + ux * v];
  if (!ch) return [P(-a, -b), P(a, -b), P(a, b), P(-a, b)];
  const c = Math.min(a, b) * ch;
  return [
    P(-a + c, -b),
    P(a - c, -b),
    P(a, -b + c),
    P(a, b - c),
    P(a - c, b),
    P(-a + c, b),
    P(-a, b - c),
    P(-a, -b + c),
  ];
}
function rectInside(cx, cy, ang, a, b, poly, holes) {
  const pts = rectPoly(cx, cy, ang, a, b, 0);
  const test = pts.concat(
    pts.map((q, i) => {
      const r = pts[(i + 1) % pts.length];
      return [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
    }),
  );
  for (const q of test) {
    if (!pointInPoly(q[0], q[1], poly) || distToPoly(q[0], q[1], poly) < 1.5)
      return false;
    if (holes)
      for (const h of holes) if (pointInPoly(q[0], q[1], h)) return false;
  }
  return true;
}
/* How deep a spot lies inside the area shaded with one zone type: 0 at the edge of that area, 1 in its middle. */
function zoneDepth(type) {
  const C = 8,
    N = ZN / C,
    inn = new Uint8Array(N * N),
    dil = new Uint8Array(N * N),
    d = new Float32Array(N * N),
    lab = new Int32Array(N * N),
    mx = [0];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let c = 0;
      for (let y = 0; y < C; y++)
        for (let x = 0; x < C; x++)
          if (zoneType(S.zone[(j * C + y) * ZN + i * C + x]) === type) c++;
      inn[j * N + i] = c >= 6 ? 1 : 0;
    }
  const at = (a, i, j) =>
    i >= 0 && j >= 0 && i < N && j < N ? a[j * N + i] : 0;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let v = 0;
      for (let y = -1; y <= 1 && !v; y++)
        for (let x = -1; x <= 1; x++)
          if (at(inn, i + x, j + y)) {
            v = 1;
            break;
          }
      dil[j * N + i] = v;
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let all = 1;
      for (let y = -1; y <= 1 && all; y++)
        for (let x = -1; x <= 1; x++)
          if (!at(dil, i + x, j + y)) {
            all = 0;
            break;
          }
      if (all) inn[j * N + i] = 1;
    } // roads inside the area count as inside
  for (let k = 0; k < N * N; k++) d[k] = inn[k] ? 1e6 : 0;
  const dv = (i, j) => (i >= 0 && j >= 0 && i < N && j < N ? d[j * N + i] : 0);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      if (d[k])
        d[k] = Math.min(
          d[k],
          dv(i - 1, j) + 1,
          dv(i, j - 1) + 1,
          dv(i - 1, j - 1) + 1.414,
          dv(i + 1, j - 1) + 1.414,
        );
    }
  for (let j = N - 1; j >= 0; j--)
    for (let i = N - 1; i >= 0; i--) {
      const k = j * N + i;
      if (d[k])
        d[k] = Math.min(
          d[k],
          dv(i + 1, j) + 1,
          dv(i, j + 1) + 1,
          dv(i + 1, j + 1) + 1.414,
          dv(i - 1, j + 1) + 1.414,
        );
    }
  for (let k0 = 0; k0 < N * N; k0++) {
    if (!inn[k0] || lab[k0]) continue;
    const L = mx.length,
      st = [k0];
    lab[k0] = L;
    let m = 0;
    while (st.length) {
      const k = st.pop(),
        i = k % N,
        j = (k / N) | 0;
      if (d[k] > m) m = d[k];
      for (let y = -1; y <= 1; y++)
        for (let x = -1; x <= 1; x++) {
          const ii = i + x,
            jj = j + y;
          if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
          const q = jj * N + ii;
          if (inn[q] && !lab[q]) {
            lab[q] = L;
            st.push(q);
          }
        }
    }
    mx.push(m);
  }
  return (x, y) => {
    const k =
      clamp((y / (C * ZC)) | 0, 0, N - 1) * N +
      clamp((x / (C * ZC)) | 0, 0, N - 1);
    return lab[k] ? clamp(d[k] / Math.max(1, mx[lab[k]] * 0.7), 0, 1) : 0;
  };
}
function longestEdgeAngle(poly) {
  const s = simplifyClosed(poly, 3);
  let best = 0,
    ang = 0;
  for (let i = 0; i < s.length; i++) {
    const q = s[(i + 1) % s.length],
      l = Math.hypot(q[0] - s[i][0], q[1] - s[i][1]);
    if (l > best) {
      best = l;
      ang = Math.atan2(q[1] - s[i][1], q[0] - s[i][0]);
    }
  }
  return ang;
}
function uvGen(dv) {
  return {
    generateTopUV: (g, v, a, b, c) => [
      new THREE.Vector2(v[a * 3], v[a * 3 + 1]),
      new THREE.Vector2(v[b * 3], v[b * 3 + 1]),
      new THREE.Vector2(v[c * 3], v[c * 3 + 1]),
    ],
    generateSideWallUV: (g, v, a, b, c, d) => {
      let ux = v[b * 3] - v[a * 3],
        uy = v[b * 3 + 1] - v[a * 3 + 1];
      const l = Math.hypot(ux, uy) || 1;
      ux /= l;
      uy /= l;
      const f = (i) =>
        new THREE.Vector2(v[i * 3] * ux + v[i * 3 + 1] * uy, v[i * 3 + 2] + dv);
      return [f(a), f(b), f(c), f(d)];
    },
  };
}
/* merge away very short edges so corners are clean before a block is cut into lots */
function cleanCorners(poly, minEdge) {
  let p = simplifyClosed(poly, 0.8);
  for (let guard = 0; guard < 300 && p.length > 4; guard++) {
    const n = p.length;
    let bi = -1,
      bl = minEdge;
    for (let i = 0; i < n; i++) {
      const q = p[(i + 1) % n],
        l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]);
      if (l < bl) {
        bl = l;
        bi = i;
      }
    }
    if (bi < 0) break;
    const a = p[(bi + n - 1) % n],
      b = p[bi],
      c = p[(bi + 1) % n],
      d = p[(bi + 2) % n];
    const r1x = b[0] - a[0],
      r1y = b[1] - a[1],
      r2x = c[0] - d[0],
      r2y = c[1] - d[1],
      den = r1x * r2y - r1y * r2x;
    let np = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
    if (Math.abs(den) > 1e-6) {
      const t = ((d[0] - a[0]) * r2y - (d[1] - a[1]) * r2x) / den,
        X = [a[0] + r1x * t, a[1] + r1y * t];
      if (Math.hypot(X[0] - np[0], X[1] - np[1]) < minEdge * 2.5) np = X;
    }
    const ci = (bi + 1) % n;
    p = p.filter((q, i) => i !== ci).map((q) => (q === b ? np : q));
  }
  for (let guard = 0; guard < 200 && p.length > 3; guard++) {
    const n = p.length;
    let ri = -1;
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n],
        c = p[(i + 1) % n];
      if (distSeg(p[i][0], p[i][1], a[0], a[1], c[0], c[1]) < 0.6) {
        ri = i;
        break;
      }
    }
    if (ri < 0) break;
    p.splice(ri, 1);
  }
  return p;
}
