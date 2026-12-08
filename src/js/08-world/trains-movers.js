/* ---------- trains ---------- */
function buildTrains(city, profiles) {
  const M3 = W3.mats,
    box = (w, h, d, mat, y) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.y = y;
      m.castShadow = true;
      return m;
    };
  /* Every line is double track and carries two trains, one each way. A train keeps to the track on its right; at the end
     of an open line it waits, crosses over to the other track and comes back. */
  const makeCars = nCars => {
    const cars = [];
    for (let k = 0; k < nCars; k++) {
      const g = new THREE.Group();
      g.rotation.order = 'YZX';
      const R = isRome();
      g.add(
        box(18, 2.9, 2.9, R ? M3.mBody : M3.trainBody, 2.35),
        box(18.04, R ? 0.18 : 0.4, 2.94, R ? M3.mStripe : M3.trainStripe, 1.5),
        box(16.4, 0.95, 2.96, R ? M3.mDark : M3.trainWin, 2.95),
        box(17.4, 0.3, 2.5, R ? M3.mRoof : M3.trainRoof, 3.95),
        box(16, 0.7, 2.3, R ? M3.mStripe : M3.trainDark, 0.55)
      );
      city.add(g);
      cars.push(g);
    }
    return cars;
  };
  for (const o of profiles) {
    if (o.p.kind !== 'rail' || o.pr.sm.len < 30) continue;
    const len = o.pr.sm.len,
      nCars = len > 170 ? 3 : len > 90 ? 2 : 1,
      half = (nCars * 19) / 2,
      stops = (W3.stationSpans || []).filter(q => q.o === o).map(q => q.s0),
      closed = o.pr.sm.closed,
      short = !closed && len <= half * 4 + 8; // too short for two trains to pass: one shuttles
    for (const dir of short ? [1] : [1, -1]) {
      const pos = closed
        ? dir > 0
          ? 0
          : len / 2
        : short
          ? Math.min(len / 2, half + 1)
          : dir > 0
            ? half + 1
            : len - half - 1;
      W3.trains.push({
        pr: o.pr,
        sm: o.pr.sm,
        len,
        cars: makeCars(nCars),
        half,
        stops,
        pos,
        dir,
        off: dir * RAIL_TRACK,
        v: 0,
        wait: 1 + (dir < 0 ? 3 : 0),
        closed
      });
    }
  }
}
const _pa = {};
function stepTrain(t, dt, vmax) {
  if (!t.closed && t.len <= t.half * 2 + 4) t.pos = t.len / 2;
  else if (t.wait > 0) t.wait -= dt;
  else {
    let dist = Infinity,
      isEnd = false;
    if (t.closed) {
      for (const s of t.stops) {
        const d = ((((s - t.pos) * t.dir) % t.len) + t.len) % t.len;
        if (d > 1.5 && d < dist) dist = d;
      }
    } else {
      dist = ((t.dir > 0 ? t.len - t.half - 1 : t.half + 1) - t.pos) * t.dir;
      isEnd = true;
      for (const s of t.stops) {
        const d = (s - t.pos) * t.dir;
        if (d > 1.5 && d < dist) {
          dist = d;
          isEnd = false;
        }
      }
    }
    t.v = Math.min(vmax, t.v + 2.2 * dt, Math.sqrt(Math.max(0, 2 * 1.4 * dist)) + 0.5);
    t.pos += t.dir * t.v * dt;
    if (t.closed) t.pos = ((t.pos % t.len) + t.len) % t.len;
    if (dist <= 0.4) {
      if (isEnd) t.dir = -t.dir;
      t.wait = isEnd ? 4 : 6;
      t.v = 0;
    }
  }
  // keep to the right-hand track for the direction of travel; at a terminus the train eases across while it waits
  if (t.off === undefined) t.off = 0;
  t.off += clamp(t.dir * RAIL_TRACK - t.off, -dt * 1.2, dt * 1.2);
  t.cars.forEach((g, k) => {
    let s = t.pos + (k - (t.cars.length - 1) / 2) * 19;
    if (t.closed) s = ((s % t.len) + t.len) % t.len;
    pathAt(t.sm, s, _pa);
    const y = profileY(t.pr, s),
      y2 = profileY(t.pr, s + 4),
      y1 = profileY(t.pr, s - 4);
    const ni = Math.min(_pa.i, t.sm.n - 1);
    g.position.set(_pa.x + t.sm.nx[ni] * t.off, y + 0.32, _pa.y + t.sm.ny[ni] * t.off);
    g.rotation.y = -Math.atan2(_pa.ty, _pa.tx);
    g.rotation.z = Math.atan2(y2 - y1, 8);
  });
}

/* a road that keeps level across its width: remember where to cut the ground, where to build walls, and the height to walk on */
function levelRoad(p, pr, sm, n, tot) {
  const E = (i, v) => [sm.x[i] + sm.nx[i] * v * sm.ms[i], sm.y[i] + sm.ny[i] * v * sm.ms[i]];
  for (let i = 0; i < n; i++) {
    if (pr.e[i] > 0.3) continue;
    const o = { x: sm.x[i], z: sm.y[i], y: pr.t[i], r: tot + 0.25, p },
      cx = (o.x / 12) | 0,
      cz = (o.z / 12) | 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const k = (cx + a) * 1024 + cz + b;
        let l = W3.levelGrid.get(k);
        if (!l) W3.levelGrid.set(k, (l = []));
        l.push(o);
      }
    if (i === n - 1 || pr.e[i + 1] > 0.3) continue;
    /* the ground cut under this piece of road, and both of its sides. Whether a side really cuts into the ground, and
       what closes it (a retaining wall, a terrace wall, a step down to another road), is decided once every level road
       is known (07-buildings/91-level-roads-processional.js) */
    W3.cutQuads.push([
      E(i, -tot - 0.2),
      E(i + 1, -tot - 0.2),
      E(i + 1, tot + 0.2),
      E(i, tot + 0.2),
      pr.t[i],
      pr.t[i + 1],
      tot,
      p,
      // the road's own heights: [4] and [5] are the floor's, which may be lowered under a lower carriageway (roads.js)
      pr.t[i],
      pr.t[i + 1]
    ]);
    for (const sg of [-1, 1])
      W3.retain.push({
        a: E(i, sg * (tot + 0.15)),
        b: E(i + 1, sg * (tot + 0.15)),
        oa: E(i, sg * (tot + 0.8)),
        ob: E(i + 1, sg * (tot + 0.8)),
        fa: E(i, sg * (tot + 1.8)),
        fb: E(i + 1, sg * (tot + 1.8)),
        ya: pr.t[i],
        yb: pr.t[i + 1],
        sg,
        p
      });
    // the open end of the road, where the path itself ends (in a junction, or against something else)
    if (i === 0) W3.retain.push(levelEnd(sm, pr, 0, 1, tot, p, E));
    if (i + 1 === n - 1) W3.retain.push(levelEnd(sm, pr, n - 1, n - 2, tot, p, E));
  }
}
// the edge across a level road's end, facing away from the road (k2 is the sample next to the end k)
function levelEnd(sm, pr, k, k2, tot, p, E) {
  const tx = sm.x[k] - sm.x[k2],
    tz = sm.y[k] - sm.y[k2],
    l = Math.hypot(tx, tz) || 1,
    sh = (q, d) => [q[0] + (tx / l) * d, q[1] + (tz / l) * d],
    a = E(k, -tot - 0.2),
    b = E(k, tot + 0.2);
  return {
    a: sh(a, -0.05),
    b: sh(b, -0.05),
    oa: sh(a, 0.6),
    ob: sh(b, 0.6),
    fa: sh(a, 1.6),
    fb: sh(b, 1.6),
    ya: pr.t[k],
    yb: pr.t[k],
    sg: 0,
    p,
    end: true
  };
}

/* ---------- movers: trams in the processional ways, flying craft in sky lanes over the avenues, airships circling ----------
   Every mover is a function of dt kept in W3.movers; the frame loop steps them all. */
function buildMovers(city, profiles) {
  if (!isRome()) return;
  const M3 = W3.mats,
    B = (w, h, d, mat, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x || 0, y || 0, z || 0);
      return m;
    };
  const _p = { x: 0, y: 0, tx: 1, ty: 0 };
  const at = (sm, pr, s, off, dy) => {
    s = clamp(s, 0, sm.len);
    pathAt(sm, s, _p);
    return [_p.x - _p.ty * off, profileY(pr, s) + (dy || 0), _p.y + _p.tx * off];
  };
  // a racetrack along a path: out on one side, back on the other, a narrow turn at each end
  const loop = (sm, pr, off, turn, hOut, hBack) => {
    const L = sm.len,
      T = Math.min(turn, L / 3),
      P = u => {
        u = ((u % (2 * L)) + 2 * L) % (2 * L);
        const back = u >= L,
          s = back ? 2 * L - u : u,
          e = Math.min(s, L - s);
        const w = e < T ? 0.5 + 0.5 * Math.cos(Math.PI * (1 - e / T)) : 1,
          side = back ? -1 : 1,
          h = back ? hBack : hOut,
          hm = (hOut + hBack) / 2;
        return at(sm, pr, s, side * off * w, lerp(hm, h, w));
      };
    return { L, P };
  };
  const place = (g, P, u) => {
    const a = P(u),
      b = P(u + 1.5);
    g.position.set(a[0], a[1], a[2]);
    g.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]);
    g.rotation.z = Math.atan2(b[1] - a[1], 1.5);
  };
  const ribbon = (pts, w, mat) => {
    const pos = [],
      idx = [];
    pts.forEach((q, i) => {
      const r = pts[Math.min(pts.length - 1, i + 1)],
        l = pts[Math.max(0, i - 1)],
        dx = r[0] - l[0],
        dz = r[2] - l[2],
        d = Math.hypot(dx, dz) || 1,
        nx = ((-dz / d) * w) / 2,
        nz = ((dx / d) * w) / 2;
      pos.push(q[0] + nx, q[1], q[2] + nz, q[0] - nx, q[1], q[2] - nz);
      if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    W3.city.add(m); // the guide lines stay with the city, not with the moving things
  };
  const crafts = [];
  for (const o of profiles) {
    const p = o.p,
      sm = o.pr.sm,
      pr = o.pr;
    const wide = p.kind === 'avenue' || p.kind === 'triumph';
    // trams on the wide ways at street level: rails, an overhead wire, two cars per tram, one tram each way
    if (wide && p.level === 'ground' && sm.len > 140) {
      for (const sg of [-1, 1]) {
        // no rails and no overhead wire: the tram follows a neon guide line set into the paving, in a dark stone channel
        const lane = [];
        for (let s = 0; s <= sm.len; s += 1.5) {
          const q = at(sm, pr, s, sg * 5.4, 0.04),
            sf = surfaceAt(q[0], q[2]);
          q[1] += 0.32;
          if (sf > q[1] - 0.6 && sf < q[1] + 1.5) q[1] = Math.max(q[1], sf + 0.3);
          lane.push(q);
        } // above the paving and the lamp pools
        ribbon(
          lane,
          0.9,
          M3.guideSlot ||
            (M3.guideSlot = new THREE.MeshLambertMaterial({
              color: 0x1a1c20,
              side: THREE.DoubleSide
            }))
        );
        ribbon(
          lane.map(q => [q[0], q[1] + 0.02, q[2]]),
          0.28,
          M3.guideNeon ||
            (M3.guideNeon = new THREE.MeshBasicMaterial({
              color: 0xff9a2a,
              side: THREE.DoubleSide
            }))
        );
      }
      const { L, P } = loop(sm, pr, 5.4, 9, 0.4, 0.4),
        trams = [];
      for (let k = 0; k < 2; k++) {
        const cars = [0, 1].map(c => {
          const g = new THREE.Group();
          g.rotation.order = 'YZX';
          g.add(
            B(10.6, 2.6, 2.5, M3.tramBody, 0, 1.75),
            B(10.62, 0.22, 2.52, M3.cyanB, 0, 1.0),
            B(9.6, 0.9, 2.54, M3.mDark, 0, 2.2),
            B(10.2, 0.25, 2.2, M3.mBody, 0, 3.15)
          );
          g.add(B(8.4, 0.06, 0.4, M3.cyanB, 0, 0.42)); // the guide shoe over the neon line
          if (c === 0) g.add(B(0.1, 0.4, 1.6, M3.amberB, 5.32, 1.5));
          g.add(B(0.1, 0.3, 1.4, M3.redB, -5.32, 1.5));
          city.add(g);
          return g;
        });
        trams.push({ cars, u: k * L + L * 0.3, wait: 0, nextStop: 0 });
      }
      W3.movers.push(dt => {
        for (const t of trams) {
          if (t.wait > 0) {
            t.wait -= dt;
          } else {
            t.u += 8.5 * dt;
            t.nextStop -= 8.5 * dt;
            if (t.nextStop <= 0) {
              t.wait = 4;
              t.nextStop = 140;
            }
          }
          t.cars.forEach((g, c) => place(g, P, t.u - c * 11));
        }
      });
    }
    // flying craft: four sky lanes above every long avenue or street (out and back, at two pairs of heights)
    if ((wide || p.kind === 'street') && p.level === 'ground' && sm.len > 220 && crafts.length < 184)
      for (const [hA, hB] of (o.p.id || 0) % 2
        ? [
            [48, 66],
            [82, 104]
          ]
        : [
            [82, 104],
            [48, 66]
          ]) {
        const { L, P } = loop(sm, pr, 9, 40, hA, hB),
          n = wide ? 8 : 4,
          speed = (wide ? 26 : 20) * (hA > 60 ? 1.15 : 1);
        for (let k = 0; k < n && crafts.length < 184; k++)
          crafts.push({ P, speed, neon: (k + crafts.length) % 2, u: (k * 2 * L) / n + (o.p.id || 0) * 37 + hA * 5 });
      }
  }
  /* the craft are instanced: one mesh per part (and per neon colour), moved together every frame */
  if (crafts.length) {
    const parts = [
        [6, 1.1, 2.6, 'mBody', 0, 0, 0],
        [2.8, 0.8, 2.0, 'mDark', 0.6, 0.85, 0],
        [0.2, 0.5, 2.4, 'NEON', -3.05, 0.1, 0],
        [6.04, 0.12, 2.64, 'NEON', 0, -0.35, 0],
        [0.1, 0.25, 0.8, 'amberB', 3.02, 0.15, 0],
        [2.4, 0.5, 0.9, 'mBody', -0.5, -0.2, -1.7],
        [2.4, 0.5, 0.9, 'mBody', -0.5, -0.2, 1.7]
      ],
      meshes = [];
    for (const [w, h, d, mk, x, y, z] of parts)
      for (const nv of mk === 'NEON' ? [0, 1] : [-1]) {
        const list = nv < 0 ? crafts : crafts.filter(c => c.neon === nv);
        if (!list.length) continue;
        const im = new THREE.InstancedMesh(
          new THREE.BoxGeometry(w, h, d),
          mk === 'NEON' ? (nv ? M3.cyanB : M3.violetB) : M3[mk],
          list.length
        );
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.frustumCulled = false;
        city.add(im);
        meshes.push({ im, list, off: new THREE.Matrix4().makeTranslation(x, y, z) });
      }
    const g = new THREE.Object3D(),
      mx = new THREE.Matrix4();
    g.rotation.order = 'YZX';
    const step = dt => {
      for (const c of crafts) {
        c.u += c.speed * dt;
        place(g, c.P, c.u);
        g.updateMatrix();
        (c.m || (c.m = new THREE.Matrix4())).copy(g.matrix);
      }
      for (const { im, list, off } of meshes) {
        list.forEach((c, i) => im.setMatrixAt(i, mx.multiplyMatrices(c.m, off)));
        im.instanceMatrix.needsUpdate = true;
      }
    };
    step(0);
    W3.movers.push(step);
  }
  // airships: long envelopes with neon bands and screens on the flanks, a gondola underneath, circling slowly
  const scr = k => M3.wall['scr' + k] || M3.mDark;
  [
    [WORLD * 0.5, WORLD * 0.5, WORLD * 0.3, 215, 1, 0],
    [WORLD * 0.32, WORLD * 0.3, WORLD * 0.17, 170, -1, 1],
    [WORLD * 0.7, WORLD * 0.66, WORLD * 0.19, 250, 1, 2]
  ].forEach(([cx, cz, R, H, dir, k]) => {
    const g = new THREE.Group(),
      env = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), k === 1 ? M3.envelopeB : M3.envelope);
    env.scale.set(46, 11, 11);
    env.castShadow = true;
    g.add(env);
    for (const x of [-28, -8, 12, 30]) {
      const r = 11 * Math.sqrt(1 - (x / 46) ** 2) + 0.12,
        t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.25, 6, 40), k === 1 ? M3.violetB : M3.cyanB);
      t.rotation.y = Math.PI / 2;
      t.position.x = x;
      g.add(t);
    }
    for (const sd of [-1, 1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), scr(k));
      pl.position.set(2, 0.5, sd * 10.9);
      if (sd < 0) pl.rotation.y = Math.PI;
      g.add(pl);
    }
    g.add(B(22, 3.4, 5.6, M3.mBody, 2, -12.5), B(20, 1.1, 5.7, M3.mDark, 2, -12.2), B(2, 2, 1.5, M3.mBody, 2, -10.5));
    for (const [w, h, d, y] of [
      [11, 13, 0.5, 0],
      [11, 0.5, 26, 0]
    ])
      g.add(B(w, h, d, M3.mBody, -40, y));
    for (const sd of [-1, 1]) g.add(B(0.4, 0.4, 0.4, sd < 0 ? M3.redB : M3.cyanB, 2, -12.5, sd * 3.1));
    city.add(g);
    const st = { a: k * 2.1 };
    W3.movers.push(dt => {
      st.a += ((dir * 9) / R) * dt;
      const x = cx + R * Math.cos(st.a),
        z = cz + R * Math.sin(st.a);
      g.position.set(x, H + 6 * Math.sin(st.a * 3), z);
      g.rotation.y = -Math.atan2(dir * Math.cos(st.a), -dir * Math.sin(st.a));
    });
  });
}
