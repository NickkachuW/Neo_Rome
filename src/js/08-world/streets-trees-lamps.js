function solidAt(x, z, test) {
  const l = W3.solidGrid.get(((x / 40) | 0) * 1024 + ((z / 40) | 0));
  if (!l) return null;
  for (const s of l) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || !test(s) || !pointInPoly(x, z, s.outer)) continue;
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
    fountains = [],
    cones = [],
    medians = []; // the avenues' middle strips: [o, s of the first gate, s of the last] for each run of gates
  const free = (x, z) => x > 0 && z > 0 && x < WORLD && z < WORLD;
  for (const o of profiles) {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm;
    if (p.kind === 'avenue' && p.level === 'ground') {
      let next = 10,
        prev = null,
        run = null;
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
          if (!free(qx, qz) || M.carA[Math.min(ZN - 1, (qz / ZC) | 0) * ZN + Math.min(ZN - 1, (qx / ZC) | 0)] > 30)
            cross = true;
        }
        for (const mk of S.marks) if (Math.hypot(mk.x - x, mk.y - z) < (MARKS[mk.t] || MARKS.gate).r + 70) cross = true; // leave the view down the avenue to a monument open
        if (cross) {
          prev = null;
          run = null;
          continue;
        }
        const y = pr.d[i] + 0.12,
          ang = Math.atan2(-ny, nx);
        for (const sg of [-1, 1])
          W3.rcols.push([x + nx * sg * 1.15, z + ny * sg * 1.15, y + 0.25, y + 6, 0.36, 0, ang]);
        beams.push([x, y + 6.3, z, 3.4, 0.6, 1.1, ang]);
        if (run) run[2] = sm.s[i];
        else medians.push((run = [o, sm.s[i], sm.s[i]]));
        heads.push([x, y + 7.0, z]);
        pools.push([x + nx * 4, y, z + ny * 4]);
        pools.push([x - nx * 4, y, z - ny * 4]);
        for (const sg of [-1, 1])
          cones.push([x + sg * nx * 1.5, y + 6.05, z + sg * ny * 1.5, x + sg * nx * 4, y + 0.1, z + sg * ny * 4, 3.6]);
        const top = [x, y + 6.6, z];
        if (prev) {
          const sag = (a, b, s, light) => {
            const P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - s * 4 * t * (1 - t), lerp(a[2], b[2], t)];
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
    if (p.kind === 'street' && p.level === 'ground') {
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
        const car = (px, pz) => M.carA[Math.min(ZN - 1, (pz / ZC) | 0) * ZN + Math.min(ZN - 1, (px / ZC) | 0)] > 30;
        let bad = false;
        for (const d of [-1.2, 0, 1.2])
          for (const e of [-0.8, 0.8])
            if (car(x - sm.ny[i] * d + sm.nx[i] * e, z + sm.nx[i] * d + sm.ny[i] * e)) bad = true;
        if (bad) continue;
        if (zigAt(o, sm.s[i])) continue;
        fountains.push([x, pr.d[i] + 0.1, z, Math.atan2(-sm.ny[i], sm.nx[i]), side]);
      }
    }
    if (p.kind === 'alley' && p.level === 'ground') {
      let next = 12;
      for (let i = 0; i < sm.n; i++) {
        if (sm.s[i] < next) continue;
        next = sm.s[i] + 24;
        if (pr.e[i] > 0.3 || zigAt(o, sm.s[i])) continue;
        for (const off of [-1.15, 0, 1.15])
          stones.push([
            sm.x[i] + sm.nx[i] * off,
            pr.d[i] + 0.2,
            sm.y[i] + sm.ny[i] * off,
            0.8,
            0.32,
            0.55,
            Math.atan2(-sm.ny[i], sm.nx[i])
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
  const bx = e => {
    q.setFromAxisAngle(up, e[6]);
    mx.compose(new THREE.Vector3(e[0], e[1], e[2]), q, new THREE.Vector3(e[3], e[4], e[5]));
  };
  inst(beams, boxG, M3.wall.marble, bx, true);
  inst(stones, boxG, M3.walkR, bx, false);
  medianStrips(city, medians, M3.walkR);
  // street fountains: a stone trough, a pillar with a bronze spout, water in the basin
  const fp = (f, along, up, across, sx, sy, sz) => {
    const ca = Math.cos(f[3]),
      sa = Math.sin(f[3]),
      ax = -sa,
      az = -ca;
    q.setFromAxisAngle(up1, f[3]);
    mx.compose(
      new THREE.Vector3(f[0] + ca * across * f[4] + ax * along, f[1] + up, f[2] - sa * across * f[4] + az * along),
      q,
      new THREE.Vector3(sx, sy, sz)
    );
  };
  const up1 = new THREE.Vector3(0, 1, 0);
  inst(fountains, boxG, M3.wall.ashlar, f => fp(f, 0, 0.38, 0, 1.0, 0.76, 1.9), true);
  inst(fountains, boxG, M3.wall.ashlar, f => fp(f, 0, 1.1, 0.62, 0.36, 2.2, 0.55), true);
  inst(fountains, boxG, M3.wall.bronzeP, f => fp(f, 0, 1.55, 0.38, 0.12, 0.12, 0.5), false);
  inst(fountains, boxG, M3.roof.waterR, f => fp(f, 0, 0.73, 0, 0.82, 0.04, 1.72), false);
  inst(heads, new THREE.SphereGeometry(0.45, 10, 8), M3.lampHead, e => mx.makeTranslation(e[0], e[1], e[2]));
  const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2),
    sc = new THREE.Vector3(7, 7, 1);
  const pm = inst(pools, new THREE.CircleGeometry(1, 20), M3.lampPool, e =>
    mx.compose(new THREE.Vector3(e[0], e[1] + 0.4, e[2]), rot, sc)
  );
  if (pm) pm.renderOrder = 4;
  lightCones(city, cones);
  if (cab.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(cab, 3));
    city.add(new THREE.LineSegments(g, M3.cable));
  }
  if (lights.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
    const pts = new THREE.Points(g, M3.strings);
    pts.renderOrder = 5;
    city.add(pts);
  }
}
/* The middle strip of an avenue under its light gates (Nicolas, 19 Dec 2026: "These rectangles in the middle of the
   avenue should curve with the avenue"). Until then each gate stood on its own straight 22 m slab, which stuck out into
   the lanes on a bend. Now each run of gates [o, sa, sb] gets one strip 3.6 m wide that follows the avenue's line and
   its height from 11 m before the first gate to 11 m after the last, with a round nose at both ends. */
function medianStrips(city, runs, mat) {
  if (!runs.length) return;
  const HW = 1.8,
    REACH = 11,
    top = 0.365,
    foot = 0.05,
    pos = [],
    uv = [];
  const tri = (a, b, c) => {
    pos.push(...a.p, ...b.p, ...c.p);
    uv.push(...a.t, ...b.t, ...c.t);
  };
  const quad4 = (a, b, c, d) => {
    tri(a, b, c);
    tri(a, c, d);
  };
  for (const [o, sa, sb] of runs) {
    const pr = o.pr,
      sm = pr.sm,
      s0 = Math.max(0, sa - REACH),
      s1 = Math.min(sm.len, sb + REACH);
    // the line at s: position, sideways unit, height of the road
    const at = s => {
      let lo = 0,
        hi = sm.n - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (sm.s[m] <= s) lo = m;
        else hi = m;
      }
      const t = sm.s[hi] > sm.s[lo] ? clamp((s - sm.s[lo]) / (sm.s[hi] - sm.s[lo]), 0, 1) : 0,
        nx = lerp(sm.nx[lo], sm.nx[hi], t),
        ny = lerp(sm.ny[lo], sm.ny[hi], t),
        l = Math.hypot(nx, ny) || 1;
      return {
        x: lerp(sm.x[lo], sm.x[hi], t),
        z: lerp(sm.y[lo], sm.y[hi], t),
        nx: nx / l,
        ny: ny / l,
        y: lerp(pr.d[lo], pr.d[hi], t)
      };
    };
    const V = (q, v, h, s) => ({ p: [q.x + q.nx * v, q.y + h, q.z + q.ny * v], t: [(v + HW) / (2 * HW), s / 22] });
    // the straight part runs between the noses' centres
    const a0 = s0 + HW,
      a1 = s1 - HW;
    if (a1 <= a0) continue;
    const ss = [a0];
    for (let i = 0; i < sm.n; i++) if (sm.s[i] > a0 + 0.3 && sm.s[i] < a1 - 0.3) ss.push(sm.s[i]);
    ss.push(a1);
    for (let k = 0; k + 1 < ss.length; k++) {
      const A = at(ss[k]),
        B = at(ss[k + 1]);
      quad4(V(A, -HW, top, ss[k]), V(A, HW, top, ss[k]), V(B, HW, top, ss[k + 1]), V(B, -HW, top, ss[k + 1]));
      for (const v of [-HW, HW])
        quad4(V(A, v, foot, ss[k]), V(B, v, foot, ss[k + 1]), V(B, v, top, ss[k + 1]), V(A, v, top, ss[k]));
    }
    // round noses: half discs out from each end
    for (const [s, dir] of [
      [a0, -1],
      [a1, 1]
    ]) {
      const c = at(s),
        tx = c.ny * dir, // along the line, outward (the sideways unit turned a quarter)
        tz = -c.nx * dir,
        P = (a, h) => {
          const u = Math.cos(a) * HW,
            w = Math.sin(a) * HW;
          return {
            p: [c.x + c.nx * u + tx * w, c.y + h, c.z + c.ny * u + tz * w],
            t: [(u + HW) / (2 * HW), (s + dir * w) / 22]
          };
        },
        mid = { p: [c.x, c.y + top, c.z], t: [0.5, s / 22] },
        N = 8;
      for (let k = 0; k < N; k++) {
        const a = (Math.PI * k) / N,
          b = (Math.PI * (k + 1)) / N;
        tri(mid, P(a, top), P(b, top));
        quad4(P(a, foot), P(b, foot), P(b, top), P(a, top));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  city.add(mesh);
}
/* ---------- trees and lamps ---------- */
function buildTrees(city, profiles) {
  const trees = [],
    P = 5.5,
    N = Math.floor(WORLD / P),
    // a tile of a large city plants only its own ground (tiles.js)
    TR = W3.treeRect,
    inR = (x, z) => !TR || (x >= TR.x0 && x < TR.x1 && z >= TR.z0 && z < TR.z1);
  for (
    let j = TR ? Math.max(0, Math.floor(TR.z0 / P) - 1) : 0;
    j < (TR ? Math.min(N, Math.ceil(TR.z1 / P) + 1) : N);
    j++
  )
    for (
      let i = TR ? Math.max(0, Math.floor(TR.x0 / P) - 1) : 0;
      i < (TR ? Math.min(N, Math.ceil(TR.x1 / P) + 1) : N);
      i++
    ) {
      const r = hash2(i * 3 + 1, j * 5 + 2),
        x = (i + hash2(i, j)) * P,
        z = (j + hash2(j + 99, i)) * P;
      if (!inR(x, z)) continue;
      const k = Math.min(ZN - 1, (z / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0);
      if (!M.open[k] || M.h[k] < 0.8 || (W3.formal && W3.formal[k])) continue;
      const zt = zoneType(S.zone[k]);
      let ok = false,
        conifer = false;
      if (zt === ZT.FOREST) {
        ok = r < 0.8 && !(W3.clearings && W3.clearings.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])); // a dead end's terrace and footpath stay clear (82-dead-ends.js)
        conifer = hash2(i, j * 7) < 0.55;
      } else if (zt === ZT.PARK) ok = r < 0.2;
      else if (zt === ZT.HOUSES) ok = r < (isRome() ? 0.17 : 0.09) && !solidAt(x, z, () => true);
      else if (zt === ZT.SETBACK) ok = r < 0.09 && !solidAt(x, z, () => true);
      else if (zt === ZT.MARKET)
        ok = r < 0.012 && !solidAt(x, z, () => true); // a dense bazaar: a tree now and then in a lane or court
      else if (zt === ZT.WORKS)
        ok = r < 0.012 && !solidAt(x, z, () => true); // works yards: a stray tree, no more
      else if (zt === ZT.MARKET || zt === ZT.WORKS) ok = r < 0.04 && !solidAt(x, z, () => true);
      else if (zt === ZT.PLAZA)
        ok = r < 0.025 && !(S.courtClear && S.courtClear.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])); // a landmark's forecourt stays open (showcase-city-3.js)
      else if (zt === ZT.ACADEMY || zt === ZT.SKY) ok = r < 0.03 && !solidAt(x, z, () => true);
      else if (zt === ZT.OLD) ok = r < 0.05 && !solidAt(x, z, () => true);
      // a landmark's forecourt (60-landmarks.js) stays clear whatever the zone
      if (ok && zt !== ZT.FOREST && W3.clearings && W3.clearings.some(c => Math.hypot(x - c[0], z - c[1]) < c[2]))
        ok = false;
      // none on a stair, its landings or its edges (stair walk, 18 Dec 2026: a tree at the foot of stair 7)
      if (ok && isRome() && (stairBayAt(x, z, 2.5) || zigIn(x, z))) ok = false;
      // nor under or beside a metro viaduct, whose deck its crown would grow through
      if (ok && typeof metroAirNear === 'function' && metroAirNear(x, z, METRO.HW + 4)) ok = false;
      if (ok)
        trees.push({
          x,
          z,
          y: hAt(x, z),
          conifer,
          wild: zt === ZT.FOREST,
          r: hash2(i * 11, j * 13),
          zt
        });
    }
  for (const o of profiles) {
    // avenue trees
    if (o.p.kind !== 'avenue') continue;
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
        if (x < 0 || z < 0 || x >= WORLD || z >= WORLD || !inR(x, z)) continue;
        if (M.carA[Math.min(ZN - 1, (z / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0)] > 30) continue;
        if (kerbBayAt(x, z, 2.5)) continue; // a kerb bay for the flying craft (sky-craft.js)
        if (W3.clearings && W3.clearings.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) continue; // a forecourt
        if (typeof metroAirNear === 'function' && metroAirNear(x, z, METRO.HW + 4)) continue;
        trees.push({
          x,
          z,
          y: hAt(x, z),
          conifer: false,
          r: hash2(i, sgn + 5),
          zt: -1
        });
      }
    }
  }
  // the academy courts' pine groves (79-academy-ground.js), planted by the build that laid them out
  if (W3.groveTrees) trees.push(...W3.groveTrees.splice(0));
  // trees planted once by the build of what is not a block (a pocket park's pine, 82-dead-ends.js): each grows with the
  // tile it stands in
  if (W3.restTrees) for (const t of W3.restTrees) if (inR(t.x, t.z)) trees.push(t);
  if (trees.length > 26000) trees.length = 26000;
  if (!trees.length) return;
  if (isRome()) {
    romeTrees(city, trees);
    return;
  }
  const dec = trees.filter(t => !t.conifer && !t.wild),
    wild = trees.filter(t => !t.conifer && t.wild),
    con = trees.filter(t => t.conifer),
    mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    col = new THREE.Color();
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1, 5), W3.mats.trunk, trees.length);
  trees.forEach((t, i) => {
    const h = t.conifer ? 2 : 2.6 + t.r * 2;
    mx.compose(new THREE.Vector3(t.x, t.y + h / 2 - 0.2, t.z), q, new THREE.Vector3(1 + t.r, h, 1 + t.r));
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
    m.compose(new THREE.Vector3(t.x, t.y + h + r * 0.55, t.z), q, new THREE.Vector3(r, r * 0.85, r));
    c.setHSL(0.27 + t.r * 0.06, 0.42, 0.2 + t.r * 0.09);
  };
  mk(dec, new THREE.IcosahedronGeometry(1, 1), crown);
  mk(wild, new THREE.DodecahedronGeometry(1, 0), crown);
  mk(con, new THREE.ConeGeometry(1, 1, 7), (t, m, c) => {
    const h = 8 + t.r * 7,
      r = 2 + t.r * 1.4;
    m.compose(new THREE.Vector3(t.x, t.y + 1.4 + h / 2, t.z), q, new THREE.Vector3(r, h, r));
    c.setHSL(0.36 + t.r * 0.04, 0.4, 0.13 + t.r * 0.06);
  });
}
function romeTrees(city, trees) {
  for (const t of trees) {
    if (t.sp) continue; // given by whoever planted it
    const h = hash2(t.x * 1.3, t.z * 0.7),
      zt = t.zt;
    t.sp =
      zt === -1
        ? 'plane'
        : zt === ZT.FOREST
          ? h < 0.6
            ? 'pine'
            : 'cypress'
          : zt === ZT.PARK
            ? h < 0.5
              ? 'pine'
              : h < 0.75
                ? 'cypress'
                : 'olive'
            : zt === ZT.HOUSES
              ? h < 0.55
                ? 'olive'
                : 'cypress'
              : zt === ZT.PLAZA || zt === ZT.ACADEMY
                ? h < 0.5
                  ? 'pine'
                  : 'cypress'
                : h < 0.5
                  ? 'olive'
                  : 'cypress';
  }
  const mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    col = new THREE.Color(),
    V = (x, y, z) => new THREE.Vector3(x, y, z);
  const trunkH = t =>
    t.sp === 'pine' ? 8 + 5 * t.r : t.sp === 'cypress' ? 1.4 : t.sp === 'plane' ? 4 + 2 * t.r : 1.8 + 0.6 * t.r;
  const trunkW = t => (t.sp === 'pine' ? 1.3 : t.sp === 'cypress' ? 1 : t.sp === 'plane' ? 1.6 : 2.3);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1, 6), W3.mats.trunk, trees.length);
  trees.forEach((t, i) => {
    const h = trunkH(t),
      w = trunkW(t);
    q.setFromAxisAngle(V(0, 0, 1), t.sp === 'pine' ? (t.r - 0.5) * 0.25 : 0);
    mx.compose(V(t.x, t.y + h / 2 - 0.2, t.z), q, V(w, h, w));
    trunks.setMatrixAt(i, mx);
  });
  trunks.castShadow = true;
  city.add(trunks);
  q.identity();
  const crowns = [];
  for (const t of trees) {
    const h = trunkH(t),
      lean = t.sp === 'pine' ? (t.r - 0.5) * 0.25 * h : 0;
    if (t.sp === 'pine') {
      const R = 4 + 2.4 * t.r;
      crowns.push([t.x - lean, t.y + h + R * 0.12, t.z, R, R * 0.3, R * 0.95, 0.29, 0.42, 0.17 + 0.05 * t.r]);
      crowns.push([
        t.x - lean + R * 0.35,
        t.y + h + R * 0.25,
        t.z + R * 0.2,
        R * 0.6,
        R * 0.24,
        R * 0.55,
        0.3,
        0.42,
        0.2 + 0.05 * t.r
      ]);
    } else if (t.sp === 'cypress') {
      const H = 6 + 4 * t.r,
        R = 1.1 + 0.35 * t.r;
      crowns.push([t.x, t.y + 1 + H * 0.5, t.z, R, H * 0.55, R, 0.34, 0.42, 0.1 + 0.04 * t.r]);
    } else if (t.sp === 'plane') {
      const R = 3 + 1.6 * t.r;
      crowns.push([t.x, t.y + h + R * 0.55, t.z, R, R * 0.85, R, 0.24, 0.46, 0.27 + 0.06 * t.r]);
    } else {
      const R = 2.1 + 1.1 * t.r;
      crowns.push([t.x, t.y + h + 0.8, t.z, R, R * 0.6, R * 0.9, 0.2, 0.17, 0.4 + 0.06 * t.r]);
    }
  }
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), W3.mats.crown, crowns.length);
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
/* the slope of the road under a lamp, as the turn that lays its pool of light on it */
function lampTilt(pr, i) {
  const sm = pr.sm,
    a = Math.max(0, i - 2),
    b = Math.min(sm.n - 1, i + 2),
    L = sm.s[b] - sm.s[a] || 1,
    g = clamp((pr.d[b] - pr.d[a]) / L, -0.7, 0.7),
    tx = (sm.x[b] - sm.x[a]) / L,
    tz = (sm.y[b] - sm.y[a]) / L;
  return new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(-g * tx, 1, -g * tz).normalize()
  );
}
function buildLamps(city, profiles) {
  const lamps = [];
  let nFl = 0;
  profiles.forEach(o => {
    const R = isRome();
    if (o.p.kind !== 'street' && o.p.kind !== 'avenue' && !(R && o.p.kind === 'alley')) return;
    if (R && o.p.kind === 'avenue' && o.p.level === 'ground') return;
    const sm = o.pr.sm,
      K = KINDS[o.p.kind];
    let next = 12,
      side = 1;
    for (let i = 0; i < sm.n; i++) {
      if (sm.s[i] < next) continue;
      // on a flight of steps every 12 m: between the alleys' 18 m pools the steps went dark (stair walk, 18 Dec 2026)
      const onFlight = R && (stairBayAt(sm.x[i], sm.y[i], 0) || {}).k === 2;
      next = sm.s[i] + (onFlight ? 12 : o.p.kind === 'alley' ? 18 : R ? 24 : 30);
      side = -side;
      const w0 = K.road / 2 + 0.8;
      // beside the small buildings of a hill stair (71-hill-rooms.js): across from them
      if (R && hillStripAt(sm.x[i] + sm.nx[i] * side * w0, sm.y[i] + sm.ny[i] * side * w0, 0.4)) side = -side;
      const off = side * w0,
        x = sm.x[i] + sm.nx[i] * off,
        z = sm.y[i] + sm.ny[i] * off;
      if (x < 0 || z < 0 || x >= WORLD || z >= WORLD) continue;
      // not right beside an advertising column (92-street-life.js): they stood touching (signs that move, 19 Dec 2026)
      if (W3.colLog && W3.colLog.some(c => (c[0] - x) ** 2 + (c[1] - z) ** 2 < 2.4 * 2.4)) continue;
      // zigzag stairs have lamps of their own; none just before or after one, in the way on to it
      if (R && (zigAt(o, sm.s[i]) || zigAt(o, sm.s[i] - 2.5) || zigAt(o, sm.s[i] + 2.5))) continue;
      if (M.carA[Math.min(ZN - 1, (z / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0)] > 30) continue;
      // none in a hanging car's way (pole and the head reaching 0.5 m out over the street)
      if (R && hangInWay(x - sm.nx[i] * side * 0.5, z - sm.ny[i] * side * 0.5, o.pr.d[i], o.pr.d[i] + 6.7, 0.4))
        continue;
      const w = clamp(o.pr.e[i] / 0.6, 0, 1),
        sb = R ? stairBayAt(x, z, 0.3) : null; // beside a stair: on its steps
      lamps.push({
        x,
        z,
        y: Math.max(lerp(levelYAt(x, z) ?? hAt(x, z), o.pr.d[i], w), sb ? sb.y : -Infinity), // on a road cut into a slope, the road's own height
        g: lampTilt(o.pr, i),
        hx: -sm.nx[i] * side,
        hz: -sm.ny[i] * side,
        fl: onFlight ? ++nFl : 0
      });
    }
  });
  if (!lamps.length) return;
  const mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    one = new THREE.Vector3(1, 1, 1);
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 6.5, 5), W3.mats.lamp, lamps.length),
    heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), W3.mats.lampHead, lamps.length);
  lamps.forEach((l, i) => {
    mx.compose(new THREE.Vector3(l.x, l.y + 3.25, l.z), q, one);
    poles.setMatrixAt(i, mx);
    mx.compose(new THREE.Vector3(l.x + l.hx * 0.5, l.y + 6.5, l.z + l.hz * 0.5), q, one);
    heads.setMatrixAt(i, mx);
  });
  city.add(poles);
  city.add(heads);
  const pools = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), W3.mats.lampPool, lamps.length),
    sc = new THREE.Vector3(8.5, 8.5, 1);
  lamps.forEach((l, i) => {
    mx.compose(new THREE.Vector3(l.x + l.hx * 1.2, l.y + 0.4, l.z + l.hz * 1.2), l.g, sc);
    pools.setMatrixAt(i, mx);
  });
  pools.renderOrder = 4;
  city.add(pools);
  // the light falling through the air from each lamp to its pool on the ground (seen at night)
  lightCones(
    city,
    /* on the stairs every other lamp shows its cone, a narrower one: looking up a flight the cones lie one behind the
       other and added up to a bright haze (stair walk, 18 Dec 2026) */
    lamps
      .filter(l => !l.fl || l.fl % 2)
      .map(l => [
        l.x + l.hx * 0.5,
        l.y + 6.4,
        l.z + l.hz * 0.5,
        l.x + l.hx * 1.2,
        l.y + 0.1,
        l.z + l.hz * 1.2,
        l.fl ? 3.2 : 4.2
      ])
  );
}
