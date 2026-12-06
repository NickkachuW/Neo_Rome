function solidAt(x, z, test) {
  const l = W3.solidGrid.get(((x / 40) | 0) * 1024 + ((z / 40) | 0));
  if (!l) return null;
  for (const s of l) {
    if (
      x < s.x0 ||
      x > s.x1 ||
      z < s.z0 ||
      z > s.z1 ||
      !test(s) ||
      !pointInPoly(x, z, s.outer)
    )
      continue;
    let hole = false;
    for (const h of s.holes)
      if (pointInPoly(x, z, h)) {
        hole = true;
        break;
      }
    if (!hole) return s;
  }
  return null;
}

/* ---------- Rome: the great colonnade down the middle of every via, stepping stones in the alleys ---------- */
function buildRomeStreets(city, profiles) {
  if (!isRome()) return;
  const M3 = W3.mats,
    beams = [],
    heads = [],
    pools = [],
    stones = [],
    cab = [],
    lights = [],
    fountains = [];
  const free = (x, z) => x > 0 && z > 0 && x < WORLD && z < WORLD;
  for (const o of profiles) {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm;
    if (p.kind === "avenue" && p.level === "ground") {
      let next = 10,
        prev = null;
      for (let i = 0; i < sm.n; i++) {
        if (sm.s[i] < next) continue;
        next = sm.s[i] + 22;
        const x = sm.x[i],
          z = sm.y[i],
          nx = sm.nx[i],
          ny = sm.ny[i];
        let cross = pr.e[i] > 0.3;
        for (const off of [-12, 12]) {
          const qx = x + nx * off,
            qz = z + ny * off;
          if (
            !free(qx, qz) ||
            M.carA[
              Math.min(ZN - 1, (qz / ZC) | 0) * ZN +
                Math.min(ZN - 1, (qx / ZC) | 0)
            ] > 30
          )
            cross = true;
        }
        for (const mk of S.marks)
          if (
            Math.hypot(mk.x - x, mk.y - z) <
            (MARKS[mk.t] || MARKS.gate).r + 70
          )
            cross = true; // leave the view down the avenue to a monument open
        if (cross) {
          prev = null;
          continue;
        }
        const y = pr.d[i] + 0.12,
          ang = Math.atan2(-ny, nx);
        for (const sg of [-1, 1])
          W3.rcols.push([
            x + nx * sg * 1.15,
            z + ny * sg * 1.15,
            y + 0.25,
            y + 6,
            0.36,
            0,
            ang,
          ]);
        beams.push([x, y + 6.3, z, 3.4, 0.6, 1.1, ang]);
        stones.push([x, y + 0.12, z, 3.6, 0.25, 22, ang]);
        heads.push([x, y + 7.0, z]);
        pools.push([x + nx * 4, y, z + ny * 4]);
        pools.push([x - nx * 4, y, z - ny * 4]);
        const top = [x, y + 6.6, z];
        if (prev) {
          const sag = (a, b, s, light) => {
            const P = (t) => [
              lerp(a[0], b[0], t),
              lerp(a[1], b[1], t) - s * 4 * t * (1 - t),
              lerp(a[2], b[2], t),
            ];
            for (let k = 0; k < 8; k++) {
              const q1 = P(k / 8),
                q2 = P((k + 1) / 8);
              cab.push(...q1, ...q2);
            }
            if (light)
              for (let k = 1; k < 9; k++) {
                const q = P(k / 9);
                lights.push(q[0], q[1] - 0.1, q[2]);
              }
          };
        }
        prev = top;
      }
    }
    if (p.kind === "street" && p.level === "ground") {
      let next = 45,
        side = 1;
      for (let i = 0; i < sm.n; i++) {
        if (sm.s[i] < next) continue;
        next = sm.s[i] + 115;
        side = -side;
        if (pr.e[i] > 0.3) continue;
        const K = KINDS.street,
          off = side * (K.road / 2 + K.walk * 0.55),
          x = sm.x[i] + sm.nx[i] * off,
          z = sm.y[i] + sm.ny[i] * off;
        if (!free(x, z)) continue;
        const car = (px, pz) =>
          M.carA[
            Math.min(ZN - 1, (pz / ZC) | 0) * ZN +
              Math.min(ZN - 1, (px / ZC) | 0)
          ] > 30;
        let bad = false;
        for (const d of [-1.2, 0, 1.2])
          for (const e of [-0.8, 0.8])
            if (
              car(
                x - sm.ny[i] * d + sm.nx[i] * e,
                z + sm.nx[i] * d + sm.ny[i] * e,
              )
            )
              bad = true;
        if (bad) continue;
        fountains.push([
          x,
          pr.d[i] + 0.1,
          z,
          Math.atan2(-sm.ny[i], sm.nx[i]),
          side,
        ]);
      }
    }
    if (p.kind === "alley" && p.level === "ground") {
      let next = 12;
      for (let i = 0; i < sm.n; i++) {
        if (sm.s[i] < next) continue;
        next = sm.s[i] + 24;
        if (pr.e[i] > 0.3) continue;
        for (const off of [-1.15, 0, 1.15])
          stones.push([
            sm.x[i] + sm.nx[i] * off,
            pr.d[i] + 0.2,
            sm.y[i] + sm.ny[i] * off,
            0.8,
            0.32,
            0.55,
            Math.atan2(-sm.ny[i], sm.nx[i]),
          ]);
      }
    }
  }
  const mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    boxG = new THREE.BoxGeometry(1, 1, 1);
  const inst = (list, geo, mat, fn, shadow) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((e, i) => {
      fn(e);
      im.setMatrixAt(i, mx);
    });
    im.castShadow = !!shadow;
    im.receiveShadow = true;
    city.add(im);
    return im;
  };
  const bx = (e) => {
    q.setFromAxisAngle(up, e[6]);
    mx.compose(
      new THREE.Vector3(e[0], e[1], e[2]),
      q,
      new THREE.Vector3(e[3], e[4], e[5]),
    );
  };
  inst(beams, boxG, M3.wall.marble, bx, true);
  inst(stones, boxG, M3.walkR, bx, false);
  // street fountains: a stone trough, a pillar with a bronze spout, water in the basin
  const fp = (f, along, up, across, sx, sy, sz) => {
    const ca = Math.cos(f[3]),
      sa = Math.sin(f[3]),
      ax = -sa,
      az = -ca;
    q.setFromAxisAngle(up1, f[3]);
    mx.compose(
      new THREE.Vector3(
        f[0] + ca * across * f[4] + ax * along,
        f[1] + up,
        f[2] - sa * across * f[4] + az * along,
      ),
      q,
      new THREE.Vector3(sx, sy, sz),
    );
  };
  const up1 = new THREE.Vector3(0, 1, 0);
  inst(
    fountains,
    boxG,
    M3.wall.ashlar,
    (f) => fp(f, 0, 0.38, 0, 1.0, 0.76, 1.9),
    true,
  );
  inst(
    fountains,
    boxG,
    M3.wall.ashlar,
    (f) => fp(f, 0, 1.1, 0.62, 0.36, 2.2, 0.55),
    true,
  );
  inst(
    fountains,
    boxG,
    M3.wall.bronzeP,
    (f) => fp(f, 0, 1.55, 0.38, 0.12, 0.12, 0.5),
    false,
  );
  inst(
    fountains,
    boxG,
    M3.roof.waterR,
    (f) => fp(f, 0, 0.73, 0, 0.82, 0.04, 1.72),
    false,
  );
  inst(heads, new THREE.SphereGeometry(0.45, 10, 8), M3.lampHead, (e) =>
    mx.makeTranslation(e[0], e[1], e[2]),
  );
  const rot = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(1, 0, 0),
      -Math.PI / 2,
    ),
    sc = new THREE.Vector3(7, 7, 1);
  const pm = inst(pools, new THREE.CircleGeometry(1, 20), M3.lampPool, (e) =>
    mx.compose(new THREE.Vector3(e[0], e[1] + 0.13, e[2]), rot, sc),
  );
  if (pm) pm.renderOrder = 4;
  if (cab.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(cab, 3));
    city.add(new THREE.LineSegments(g, M3.cable));
  }
  if (lights.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(lights, 3));
    const pts = new THREE.Points(g, M3.strings);
    pts.renderOrder = 5;
    city.add(pts);
  }
}
/* every column in the city in one go: shaft, base, capital and three bronze bands; imperial columns stand on porphyry with gold */
function buildColumns(city) {
  const L = W3.rcols;
  if (!L.length) return;
  const M3 = W3.mats,
    mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    boxG = new THREE.BoxGeometry(1, 1, 1),
    cyl = new THREE.CylinderGeometry(0.86, 1, 1, 14),
    ring = new THREE.CylinderGeometry(1, 1, 1, 14);
  const parts = {
    shaft: [],
    base: [],
    ped: [],
    capM: [],
    capG: [],
    bandB: [],
    bandG: [],
  };
  for (const [x, z, yb, yt, r, imp, ang] of L) {
    const H = yt - yb,
      ped = imp ? Math.min(H * 0.13, 3.4) : 0,
      y0 = yb + ped,
      bh = Math.max(0.14, r * 0.2);
    if (imp) parts.ped.push([x, yb + ped / 2, z, r * 3, ped, r * 3, ang]);
    parts.base.push([x, y0 + 0.28, z, r * 2.7, 0.56, r * 2.7, ang]);
    parts.shaft.push([
      x,
      (y0 + 0.56 + yt - 0.7) / 2,
      z,
      r,
      yt - 0.7 - y0 - 0.56,
      r,
      0,
    ]);
    (imp ? parts.capG : parts.capM).push([
      x,
      yt - 0.35,
      z,
      r * 2.9,
      0.7,
      r * 2.9,
      ang,
    ]);
    for (const y of H > 14
      ? [y0 + 0.56 + bh, (y0 + yt) / 2, yt - 0.7 - bh]
      : [y0 + 0.56 + bh, yt - 0.7 - bh])
      (imp ? parts.bandG : parts.bandB).push([
        x,
        y,
        z,
        r * 1.1,
        bh,
        r * 1.1,
        0,
      ]);
  }
  const put = (list, geo, mat) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((e, i) => {
      q.setFromAxisAngle(up, e[6]);
      mx.compose(
        new THREE.Vector3(e[0], e[1], e[2]),
        q,
        new THREE.Vector3(e[3], e[4], e[5]),
      );
      im.setMatrixAt(i, mx);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    city.add(im);
  };
  put(parts.shaft, cyl, M3.wall.marble);
  put(parts.base, boxG, M3.wall.marble);
  put(parts.ped, boxG, M3.wall.porphyry);
  put(parts.capM, boxG, M3.wall.marble);
  put(parts.capG, boxG, M3.wall.goldR);
  put(parts.bandB, ring, M3.wall.bandR);
  put(parts.bandG, ring, M3.wall.goldR);
}

/* ---------- trees and lamps ---------- */
function buildTrees(city, profiles) {
  const trees = [],
    P = 5.5,
    N = Math.floor(WORLD / P);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const r = hash2(i * 3 + 1, j * 5 + 2),
        x = (i + hash2(i, j)) * P,
        z = (j + hash2(j + 99, i)) * P;
      const k =
        Math.min(ZN - 1, (z / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0);
      if (!M.open[k] || M.h[k] < 0.8 || (W3.formal && W3.formal[k])) continue;
      const zt = zoneType(S.zone[k]);
      let ok = false,
        conifer = false;
      if (zt === ZT.FOREST) {
        ok = r < 0.8;
        conifer = hash2(i, j * 7) < 0.55;
      } else if (zt === ZT.PARK) ok = r < 0.2;
      else if (zt === ZT.HOUSES || zt === ZT.SETBACK)
        ok = r < 0.09 && !solidAt(x, z, () => true);
      else if (zt === ZT.PARIS || zt === ZT.PDOWN)
        ok = r < 0.04 && !solidAt(x, z, () => true);
      else if (zt === ZT.PLAZA) ok = r < 0.025;
      else if (zt === ZT.DECK || zt === ZT.SKY)
        ok = r < 0.03 && !solidAt(x, z, () => true);
      else if (zt === ZT.OLD) ok = r < 0.05 && !solidAt(x, z, () => true);
      if (ok)
        trees.push({
          x,
          z,
          y: hAt(x, z),
          conifer,
          wild: zt === ZT.FOREST,
          r: hash2(i * 11, j * 13),
          zt,
        });
    }
  for (const o of profiles) {
    // avenue trees
    if (o.p.kind !== "avenue") continue;
    const sm = o.pr.sm,
      K = KINDS.avenue;
    let next = 8;
    for (let i = 0; i < sm.n; i++) {
      if (sm.s[i] < next) continue;
      next = sm.s[i] + 15;
      if (o.pr.e[i] > 0.2) continue;
      for (const sgn of [-1, 1]) {
        const off = sgn * (K.road / 2 + K.walk * 0.55),
          x = sm.x[i] + sm.nx[i] * off,
          z = sm.y[i] + sm.ny[i] * off;
        if (x < 0 || z < 0 || x >= WORLD || z >= WORLD) continue;
        if (
          M.carA[
            Math.min(ZN - 1, (z / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0)
          ] > 30
        )
          continue;
        trees.push({
          x,
          z,
          y: hAt(x, z),
          conifer: false,
          r: hash2(i, sgn + 5),
          zt: -1,
        });
      }
    }
  }
  if (trees.length > 26000) trees.length = 26000;
  if (!trees.length) return;
  if (isRome()) {
    romeTrees(city, trees);
    return;
  }
  const dec = trees.filter((t) => !t.conifer && !t.wild),
    wild = trees.filter((t) => !t.conifer && t.wild),
    con = trees.filter((t) => t.conifer),
    mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    col = new THREE.Color();
  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1, 5),
    W3.mats.trunk,
    trees.length,
  );
  trees.forEach((t, i) => {
    const h = t.conifer ? 2 : 2.6 + t.r * 2;
    mx.compose(
      new THREE.Vector3(t.x, t.y + h / 2 - 0.2, t.z),
      q,
      new THREE.Vector3(1 + t.r, h, 1 + t.r),
    );
    trunks.setMatrixAt(i, mx);
  });
  city.add(trunks);
  const mk = (list, geo, fn) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, W3.mats.crown, list.length);
    list.forEach((t, i) => {
      fn(t, mx, col);
      im.setMatrixAt(i, mx);
      im.setColorAt(i, col);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    city.add(im);
  };
  const crown = (t, m, c) => {
    const r = 2.3 + t.r * 2.1,
      h = 2.6 + t.r * 2;
    m.compose(
      new THREE.Vector3(t.x, t.y + h + r * 0.55, t.z),
      q,
      new THREE.Vector3(r, r * 0.85, r),
    );
    c.setHSL(0.27 + t.r * 0.06, 0.42, 0.2 + t.r * 0.09);
  };
  mk(dec, new THREE.IcosahedronGeometry(1, 1), crown);
  mk(wild, new THREE.DodecahedronGeometry(1, 0), crown);
  mk(con, new THREE.ConeGeometry(1, 1, 7), (t, m, c) => {
    const h = 8 + t.r * 7,
      r = 2 + t.r * 1.4;
    m.compose(
      new THREE.Vector3(t.x, t.y + 1.4 + h / 2, t.z),
      q,
      new THREE.Vector3(r, h, r),
    );
    c.setHSL(0.36 + t.r * 0.04, 0.4, 0.13 + t.r * 0.06);
  });
}
function romeTrees(city, trees) {
  for (const t of trees) {
    const h = hash2(t.x * 1.3, t.z * 0.7),
      zt = t.zt;
    t.sp =
      zt === -1
        ? "plane"
        : zt === ZT.FOREST
          ? h < 0.6
            ? "pine"
            : "cypress"
          : zt === ZT.PARK
            ? h < 0.5
              ? "pine"
              : h < 0.75
                ? "cypress"
                : "olive"
            : zt === ZT.HOUSES
              ? h < 0.55
                ? "olive"
                : "cypress"
              : zt === ZT.PLAZA || zt === ZT.DECK
                ? h < 0.5
                  ? "pine"
                  : "cypress"
                : h < 0.5
                  ? "olive"
                  : "cypress";
  }
  const mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    col = new THREE.Color(),
    V = (x, y, z) => new THREE.Vector3(x, y, z);
  const trunkH = (t) =>
    t.sp === "pine"
      ? 8 + 5 * t.r
      : t.sp === "cypress"
        ? 1.4
        : t.sp === "plane"
          ? 4 + 2 * t.r
          : 1.8 + 0.6 * t.r;
  const trunkW = (t) =>
    t.sp === "pine"
      ? 1.3
      : t.sp === "cypress"
        ? 1
        : t.sp === "plane"
          ? 1.6
          : 2.3;
  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1, 6),
    W3.mats.trunk,
    trees.length,
  );
  trees.forEach((t, i) => {
    const h = trunkH(t),
      w = trunkW(t);
    q.setFromAxisAngle(V(0, 0, 1), t.sp === "pine" ? (t.r - 0.5) * 0.25 : 0);
    mx.compose(V(t.x, t.y + h / 2 - 0.2, t.z), q, V(w, h, w));
    trunks.setMatrixAt(i, mx);
  });
  trunks.castShadow = true;
  city.add(trunks);
  q.identity();
  const crowns = [];
  for (const t of trees) {
    const h = trunkH(t),
      lean = t.sp === "pine" ? (t.r - 0.5) * 0.25 * h : 0;
    if (t.sp === "pine") {
      const R = 4 + 2.4 * t.r;
      crowns.push([
        t.x - lean,
        t.y + h + R * 0.12,
        t.z,
        R,
        R * 0.3,
        R * 0.95,
        0.29,
        0.42,
        0.17 + 0.05 * t.r,
      ]);
      crowns.push([
        t.x - lean + R * 0.35,
        t.y + h + R * 0.25,
        t.z + R * 0.2,
        R * 0.6,
        R * 0.24,
        R * 0.55,
        0.3,
        0.42,
        0.2 + 0.05 * t.r,
      ]);
    } else if (t.sp === "cypress") {
      const H = 6 + 4 * t.r,
        R = 1.1 + 0.35 * t.r;
      crowns.push([
        t.x,
        t.y + 1 + H * 0.5,
        t.z,
        R,
        H * 0.55,
        R,
        0.34,
        0.42,
        0.1 + 0.04 * t.r,
      ]);
    } else if (t.sp === "plane") {
      const R = 3 + 1.6 * t.r;
      crowns.push([
        t.x,
        t.y + h + R * 0.55,
        t.z,
        R,
        R * 0.85,
        R,
        0.24,
        0.46,
        0.27 + 0.06 * t.r,
      ]);
    } else {
      const R = 2.1 + 1.1 * t.r;
      crowns.push([
        t.x,
        t.y + h + 0.8,
        t.z,
        R,
        R * 0.6,
        R * 0.9,
        0.2,
        0.17,
        0.4 + 0.06 * t.r,
      ]);
    }
  }
  const im = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    W3.mats.crown,
    crowns.length,
  );
  crowns.forEach((c, i) => {
    mx.compose(V(c[0], c[1], c[2]), q, V(c[3], c[4], c[5]));
    im.setMatrixAt(i, mx);
    col.setHSL(c[6], c[7], c[8]);
    im.setColorAt(i, col);
  });
  im.castShadow = true;
  im.receiveShadow = true;
  city.add(im);
}
function buildLamps(city, profiles) {
  const lamps = [];
  profiles.forEach((o) => {
    const R = isRome();
    if (
      o.p.kind !== "street" &&
      o.p.kind !== "avenue" &&
      !(R && o.p.kind === "alley")
    )
      return;
    if (R && o.p.kind === "avenue" && o.p.level === "ground") return;
    const sm = o.pr.sm,
      K = KINDS[o.p.kind];
    let next = 12,
      side = 1;
    for (let i = 0; i < sm.n; i++) {
      if (sm.s[i] < next) continue;
      next = sm.s[i] + (o.p.kind === "alley" ? 18 : R ? 24 : 30);
      side = -side;
      const off = side * (K.road / 2 + 0.8),
        x = sm.x[i] + sm.nx[i] * off,
        z = sm.y[i] + sm.ny[i] * off;
      if (x < 0 || z < 0 || x >= WORLD || z >= WORLD) continue;
      if (
        M.carA[
          Math.min(ZN - 1, (z / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0)
        ] > 30
      )
        continue;
      const w = clamp(o.pr.e[i] / 0.6, 0, 1);
      lamps.push({
        x,
        z,
        y: lerp(hAt(x, z), o.pr.d[i], w),
        hx: -sm.nx[i] * side,
        hz: -sm.ny[i] * side,
      });
    }
  });
  if (!lamps.length) return;
  const mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    one = new THREE.Vector3(1, 1, 1);
  const poles = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.06, 0.1, 6.5, 5),
      W3.mats.lamp,
      lamps.length,
    ),
    heads = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.5, 0.14, 0.5),
      W3.mats.lampHead,
      lamps.length,
    );
  lamps.forEach((l, i) => {
    mx.compose(new THREE.Vector3(l.x, l.y + 3.25, l.z), q, one);
    poles.setMatrixAt(i, mx);
    mx.compose(
      new THREE.Vector3(l.x + l.hx * 0.5, l.y + 6.5, l.z + l.hz * 0.5),
      q,
      one,
    );
    heads.setMatrixAt(i, mx);
  });
  city.add(poles);
  city.add(heads);
  const pools = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 20),
      W3.mats.lampPool,
      lamps.length,
    ),
    rot = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(1, 0, 0),
      -Math.PI / 2,
    ),
    sc = new THREE.Vector3(7.5, 7.5, 1);
  lamps.forEach((l, i) => {
    mx.compose(
      new THREE.Vector3(l.x + l.hx * 1.2, l.y + 0.12, l.z + l.hz * 1.2),
      rot,
      sc,
    );
    pools.setMatrixAt(i, mx);
  });
  pools.renderOrder = 4;
  city.add(pools);
}
