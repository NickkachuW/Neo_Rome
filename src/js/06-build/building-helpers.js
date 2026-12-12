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
    P(-a, -b + c)
  ];
}
function rectInside(cx, cy, ang, a, b, poly, holes) {
  const pts = rectPoly(cx, cy, ang, a, b, 0);
  const test = pts.concat(
    pts.map((q, i) => {
      const r = pts[(i + 1) % pts.length];
      return [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
    })
  );
  for (const q of test) {
    if (!pointInPoly(q[0], q[1], poly) || distToPoly(q[0], q[1], poly) < 1.5) return false;
    if (holes) for (const h of holes) if (pointInPoly(q[0], q[1], h)) return false;
  }
  return true;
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
      new THREE.Vector2(v[c * 3], v[c * 3 + 1])
    ],
    generateSideWallUV: (g, v, a, b, c, d) => {
      let ux = v[b * 3] - v[a * 3],
        uy = v[b * 3 + 1] - v[a * 3 + 1];
      const l = Math.hypot(ux, uy) || 1;
      ux /= l;
      uy /= l;
      const f = i => new THREE.Vector2(v[i * 3] * ux + v[i * 3 + 1] * uy, v[i * 3 + 2] + dv);
      return [f(a), f(b), f(c), f(d)];
    }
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
    p = p.filter((q, i) => i !== ci).map(q => (q === b ? np : q));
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
