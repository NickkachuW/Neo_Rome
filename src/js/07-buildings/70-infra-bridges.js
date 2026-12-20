  /* Above-ground infrastructure: cables sagging across the streets (some strung with lights), pipes bridging
     between facing buildings, drainpipes, conduits and service runs on the fronts. Densest in the Subura.
     Pipes have flanged joints every 4 m (up to 12 m above their foot), wall brackets with clamps, curved elbows where a crossing turns down the
     wall, flanges where they meet a wall, and now and then a valve with a hand wheel. */
  // bulb colours on the strings of lights: magenta, cyan, amber, green, and the warm white of the plain strings
  const STRING_COLS = [0xff3cc8, 0x34e8ff, 0xffb43c, 0x8cff3c, 0xffc27a].map(c => {
    const k = new THREE.Color(c);
    return [k.r, k.g, k.b];
  });
  const infra = () => {
    const L = W3.ranch;
    if (!L.length) return;
    const cab = [],
      lights = [],
      lightCol = [],
      pipes = { pipeCu: [], pipeSt: [], pipeRu: [] },
      elbows = { pipeCu: [], pipeSt: [], pipeRu: [] },
      // the light rule (04-world/light-rule.js): cables and pipes by the shade of the lot's block (the Stacked insulae,
      // level 3, keep today's density 1); the Market quarter and the stepped hill note only their kind
      KZ = { stack: ZT.OLD, step: ZT.SETBACK, market: ZT.MARKET },
      dens = q => lightK('cables', q.zt != null ? q.zt : KZ[q.kind] || null);
    const G = new Map(),
      cell = 44;
    L.forEach((q, i) => {
      const k = ((q.c[0] / cell) | 0) * 4096 + ((q.c[1] / cell) | 0);
      let l = G.get(k);
      if (!l) G.set(k, (l = []));
      l.push(i);
    });
    const sag = (A, B, s, light) => {
      const n = 10,
        P = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - s * 4 * t * (1 - t), lerp(A[2], B[2], t)];
      // not across a hanging car's way: every piece of the sagging curve, not just the chords (a chord misses the
      // curve by up to a quarter of the sag)
      if (ROME) for (let i = 0; i < n; i++) if (inWay(P(i / n), P((i + 1) / n), 0.05)) return;
      for (let i = 0; i < n; i++) {
        const a = P(i / n),
          b = P((i + 1) / n);
        cab.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      }
      if (light) {
        const len = Math.hypot(B[0] - A[0], B[2] - A[2]),
          m = Math.max(4, Math.round(len / 1.4)),
          // one string in three is coloured: magenta, cyan, amber and green bulbs in turn (walkthrough of 19 Dec
          // 2026, idea 1); the rest stay warm
          coloured = hash2(A[0] * 0.37 + B[2] * 0.11, A[2] * 0.29 + 5.5) < 0.34;
        for (let i = 1; i < m; i++) {
          const q = P(i / m);
          lights.push(q[0], q[1] - 0.12, q[2]);
          lightCol.push(...(coloured ? STRING_COLS[i % 4] : STRING_COLS[4]));
        }
      }
    };
    // a pipe from A to B; wn = [nx, nz, off] when it runs along a wall at distance off (wall normal n), for brackets;
    // ends = which ends meet a wall and get a wall flange (1 = A, 2 = B)
    // (none through a hanging car's way: 01-map/hanging.js)
    const inWay = (A, B, r) => {
      const n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / 0.5);
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          y = A[1] + (B[1] - A[1]) * t;
        if (hangInWay(A[0] + (B[0] - A[0]) * t, A[2] + (B[2] - A[2]) * t, y - r, y + r, r)) return true;
      }
      return false;
    };
    const pipe = (key, A, B, r, wn, ends) => {
      if (ROME && inWay(A, B, r)) return;
      pipes[key].push([A, B, r, wn || null, ends || 0]);
      W3.mkAvoid.pipes.push([A, B, r]); // the market's lantern cords keep clear (64-market.js)
    };
    const at = (a, u, off, y) => [a.c[0] + a.t[0] * u + a.n[0] * off, y, a.c[1] + a.t[1] * u + a.n[1] * off];
    // the foot of a pipe down the front: on the steps where a stair climbs past the house, not buried in them (stair walk,
    // 18 Dec 2026: drainpipes ending in the treads, a valve's hand wheel at tread level)
    // no pipe comes down in front of a door (stair walk, 18 Dec 2026: a thick riser stood in a doorway like a column)
    const doors = PLACES.pend.filter(d => d.kind === 'door' && d.tag === placesTag()).map(d => d.data),
      atDoor = (q, r) =>
        doors.some(d => Math.hypot(d[0] - q[0], d[1] - q[2]) < d[5] / 2 + r + 0.3 && Math.abs(d[2] - q[1]) < 3.5);
    const foot = (a, u, off, y) => {
      const q = at(a, u, off, y),
        b = stairBayAt(q[0], q[2], 1.4);
      if (b && b.y > y) q[1] = b.y;
      return q;
    };
    // no pipe bridges a via triumphalis (the forum way: landmarks that arrive, 18 Dec 2026, left open)
    const viaG = new Map();
    for (const q of W3.profiles || [])
      if (q.p.kind === 'triumph')
        for (let i = 0; i < q.pr.sm.n; i++) {
          const k = ((q.pr.sm.x[i] / 16) | 0) * 4096 + ((q.pr.sm.y[i] / 16) | 0);
          if (!viaG.has(k)) viaG.set(k, []);
          viaG.get(k).push([q.pr.sm.x[i], q.pr.sm.y[i]]);
        }
    const overVia = (A, B) => {
      for (const t of [0.25, 0.5, 0.75]) {
        const x = A[0] + (B[0] - A[0]) * t,
          z = A[2] + (B[2] - A[2]) * t;
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++)
            for (const q of viaG.get((((x / 16) | 0) + i) * 4096 + ((z / 16) | 0) + j) || [])
              if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < 144) return true;
      }
      return false;
    };
    L.forEach((a, ia) => {
      const cx = (a.c[0] / cell) | 0,
        cy = (a.c[1] / cell) | 0,
        cands = [];
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (const ib of G.get((cx + dx) * 4096 + cy + dy) || []) {
            if (ib <= ia) continue;
            const b = L[ib],
              ddx = b.c[0] - a.c[0],
              ddy = b.c[1] - a.c[1],
              d = Math.hypot(ddx, ddy);
            if (d < 6 || d > 42) continue;
            if ((a.n[0] * ddx + a.n[1] * ddy) / d < 0.7 || -(b.n[0] * ddx + b.n[1] * ddy) / d < 0.7) continue;
            cands.push([d, b]);
          }
      cands.sort((p, q) => p[0] - q[0]);
      for (const [d, b] of cands.slice(0, 2)) {
        const h = hash2(a.c[0] * 3.1 + b.c[0], a.c[1] * 1.7 + b.c[1]),
          dn = (dens(a) + dens(b)) / 2;
        const lo = Math.max(a.yG, b.yG) + 0.8,
          hi = Math.min(a.top, b.top, lo + 26) - 1;
        if (hi - lo < 1.5) continue;
        // (no cables strung across the street)
        if (dn > 0.6 && h > 0.68 && d < 30) {
          // a pipe bridging the street on brackets
          const y = lo + 2 + h * Math.min(10, hi - lo - 2),
            key = pick(['pipeCu', 'pipeSt', 'pipeRu'], hash2(h, 9)),
            r = 0.22 + 0.25 * hash2(h, 3),
            A = at(a, a.w * 0.3, 0, y),
            B = at(b, -b.w * 0.3, 0, y);
          if (clash(A, B, y - 1, y + 2) || atDoor(at(a, a.w * 0.3, 0, a.yF), 0.5) || overVia(A, B)) continue;
          // the crossing and its riser meet in a curved elbow of radius 2r
          const dx = B[0] - A[0],
            dz = B[2] - A[2],
            dl = Math.hypot(dx, dz),
            e = 2 * r,
            A1 = [A[0] + (dx / dl) * e, y, A[2] + (dz / dl) * e];
          pipe(key, A1, B, r, null, 2);
          pipe(key, [A[0], y - e, A[2]], foot(a, a.w * 0.3, 0, a.yF), r);
          elbows[key].push([A, [dx / dl, 0, dz / dl], e, r]);
          if (h > 0.84) pipe(key, [A[0], y + 0.9, A[2]], [B[0], y + 0.9, B[2]], r * 0.6, null, 3);
        }
      }
    });
    L.forEach(a => {
      const h = hash2(a.c[0] * 1.7, a.c[1] * 2.3),
        h2 = hash2(a.c[1] * 0.9, a.c[0] * 4.1),
        dn = dens(a),
        side = h2 > 0.5 ? 1 : -1;
      if (dn && h < 0.15 + 0.55 * dn && !atDoor(at(a, side * (a.w / 2 - 0.55), 0.25, a.yF), 0.17))
        pipe(
          h2 > 0.7 ? 'pipeCu' : 'pipeSt',
          foot(a, side * (a.w / 2 - 0.55), 0.25, a.yF),
          at(a, side * (a.w / 2 - 0.55), 0.25, a.top + 0.8),
          0.11 + 0.06 * h2,
          [a.n[0], a.n[1], 0.25]
        );
      if (h > 1 - 0.5 * dn) {
        const y = a.yG + 0.55;
        pipe('pipeRu', at(a, -a.w / 2 + 0.4, 0.32, y), at(a, a.w / 2 - 0.4, 0.32, y), 0.17, [a.n[0], a.n[1], 0.32]);
      }
      if (dn >= 0.9 && h2 > 0.35) {
        // cable bundles and conduits snaking over the front
        const y = a.yG + 2 + (a.top - a.yG) * 0.4 * h,
          yy = Math.min(a.top - 1, y + 6 * h2);
        sag(at(a, -a.w / 2 + 0.3, 0.12, yy), at(a, a.w / 2 - 0.3, 0.12, y), 0.8, false);
        sag(at(a, -a.w / 2 + 0.3, 0.14, yy - 0.3), at(a, a.w / 2 - 0.3, 0.14, y - 0.2), 1.1, false);
        if (!atDoor(at(a, -side * (a.w / 2 - 0.9), 0.2, a.yG), 0.08))
          pipe(
            'pipeSt',
            foot(a, -side * (a.w / 2 - 0.9), 0.2, a.yG),
            at(a, -side * (a.w / 2 - 0.9), 0.2, a.top + 0.5),
            0.08,
            [a.n[0], a.n[1], 0.2]
          );
      }
    });
    if (cab.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(cab, 3));
      city.add(new THREE.LineSegments(g, W3.mats.cable));
    }
    if (lights.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(lightCol, 3));
      const pts = new THREE.Points(g, W3.mats.stringsC);
      pts.renderOrder = 5;
      city.add(pts);
    }
    const geo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true),
      ringG = new THREE.CylinderGeometry(1, 1, 1, 6),
      clampG = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true),
      boxG = new THREE.BoxGeometry(1, 1, 1),
      elbowG = new THREE.TorusGeometry(1, 0.5, 8, 5, Math.PI / 2),
      wheelG = new THREE.TorusGeometry(1, 0.1, 4, 10),
      mx = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      dir = new THREE.Vector3(),
      V = (x, y, z) => new THREE.Vector3(x, y, z);
    const draw = (list, g, mat, shadow) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(g, mat, list.length);
      list.forEach((m4, i) => im.setMatrixAt(i, m4));
      im.castShadow = shadow !== false;
      im.receiveShadow = true;
      city.add(im);
    };
    // a cylinder of radius r and length len, centred at c, along the unit vector d
    const along = (c, d, r, len) => {
      q.setFromUnitVectors(up, dir.set(d[0], d[1], d[2]));
      return new THREE.Matrix4().compose(V(c[0], c[1], c[2]), q, V(r, len, r));
    };
    const iron = { bracket: [], clamp: [], valve: [], wheel: [] };
    for (const key in pipes) {
      const list = pipes[key],
        tubes = [],
        rings = [];
      list.forEach(([A, B, r, wn, ends]) => {
        const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
          len = Math.hypot(...d),
          u = d.map(v => v / len),
          P = s2 => [A[0] + u[0] * s2, A[1] + u[1] * s2, A[2] + u[2] * s2];
        tubes.push(along(P(len / 2), u, r, len));
        const yLow = Math.min(A[1], B[1]),
          seen = y => r >= 0.1 && y < yLow + 12; // fittings only near the street, and not on thin conduits
        for (let s2 = 4; s2 < len - 0.4; s2 += 4) if (seen(P(s2)[1])) rings.push(along(P(s2), u, r * 1.45, 0.12));
        if (ends & 1) rings.push(along(P(0.06), u, r * 1.7, 0.12));
        if (ends & 2) rings.push(along(P(len - 0.06), u, r * 1.7, 0.12));
        if (wn)
          for (let s2 = 2; s2 < len - 0.3; s2 += 4) {
            const c = P(s2);
            if (!seen(c[1])) continue;
            const off = wn[2];
            // a stand-off from the wall to the pipe, and a clamp band round it
            q.setFromUnitVectors(up, dir.set(wn[0], 0, wn[1]));
            iron.bracket.push(
              new THREE.Matrix4().compose(
                V(c[0] - (wn[0] * off) / 2, c[1], c[2] - (wn[1] * off) / 2),
                q,
                V(0.07, off, 0.07)
              )
            );
            iron.clamp.push(along(c, u, r * 1.18, 0.07));
          }
        // a valve with a red hand wheel on some risers, at hand height
        if (wn && Math.abs(u[1]) > 0.9 && len > 6 && hash2(A[0] * 1.3, A[2] * 0.7) > 0.7) {
          const c = [A[0], Math.min(A[1], B[1]) + 1.6, A[2]];
          iron.valve.push(along(c, [0, 1, 0], r * 2.1, 0.4));
          iron.valve.push(along([c[0] + wn[0] * r * 2, c[1], c[2] + wn[1] * r * 2], [wn[0], 0, wn[1]], 0.035, r * 4));
          q.setFromUnitVectors(V(0, 0, 1), dir.set(wn[0], 0, wn[1]));
          iron.wheel.push(
            new THREE.Matrix4().compose(V(c[0] + wn[0] * r * 4, c[1], c[2] + wn[1] * r * 4), q, V(0.28, 0.28, 0.28))
          );
        }
      });
      // elbows: the torus's local x is up, its local y points back along the crossing, so its quarter runs from the
      // start of the crossing (corner + d e) to the top of the riser (corner - up e)
      const els = elbows[key].map(([C, d, e, r]) => {
        const X = V(0, 1, 0),
          Y = V(-d[0], 0, -d[2]),
          Z = new THREE.Vector3().crossVectors(X, Y),
          m4 = new THREE.Matrix4().makeBasis(X, Y, Z);
        m4.scale(V(e, e, e));
        m4.setPosition(C[0] + d[0] * e, C[1] - e, C[2] + d[2] * e);
        return m4;
      });
      draw(tubes, geo, W3.mats[key]);
      draw(rings, ringG, W3.mats[key]);
      draw(els, elbowG, W3.mats[key]);
    }
    draw(iron.bracket, boxG, W3.mats.pipeIron, false);
    draw(iron.clamp, clampG, W3.mats.pipeIron, false);
    draw(iron.valve, ringG, W3.mats.pipeIron);
    draw(iron.wheel, wheelG, W3.mats.pipeWheel, false);
  };
  // does a crossing from A to B, between heights ylo and yhi, run into a raised line, its arcade or a station?
  // Where the line spans a street there is no arcade, so a walkway can pass under the deck there.
  const openAt = (x, z) => {
    const cx = (x / 12) | 0,
      cz = (z / 12) | 0;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of W3.openGrid.get((cx + i) * 1024 + cz + j) || [])
          if (Math.hypot(q[0] - x, q[1] - z) < 8) return true;
    return false;
  };
  // the hanging lines (01-map/hanging.js): their arches, girders and hanging cars, and the station houses
  const hangL = ROME ? hangLines() : [];
  const hangClash = (x, z, ylo, yhi) => {
    for (const L of hangL) {
      const dx = x - L.pts[0].x,
        dz = z - L.pts[0].y,
        s = dx * L.ax + dz * L.ay,
        v = dx * L.nx + dz * L.ny;
      if (s < -4 || s > L.len + 4) continue;
      const av = Math.abs(v);
      if (av > L.half + HANG.DEEP + 2) continue;
      for (const st of L.stations) if (Math.abs(s - st.s) < HANG.HOUSE + 2 && ylo < st.F + 12) return true;
      if (av > L.half + 1.5) continue;
      const rr = hangRail(L, clamp(s, 0, L.len));
      if (ylo < rr + 6 && yhi > rr - 8) return true;
    }
    return false;
  };
  const clashI = (A, B, ylo, yhi) => {
    const ax = A[0],
      az = A.length > 2 ? A[2] : A[1],
      bx = B[0],
      bz = B.length > 2 ? B[2] : B[1],
      n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
    const r = { hit: false, open: true, minY: 1e9, maxY: -1e9 };
    for (let k = 0; k <= n; k++) {
      const x = lerp(ax, bx, k / n),
        z = lerp(az, bz, k / n),
        cx = (x / 12) | 0,
        cz = (z / 12) | 0;
      if (hangClash(x, z, ylo, yhi)) r.hit = true; // never through a hanging line, its cars or stations
      for (const [m, sh] of markShapes)
        if (
          Math.hypot(x - m.x, z - m.y) < (MARKS[m.t] || MARKS.gate).r + 14 &&
          (pointInPoly(x, z, sh) || distToPoly(x, z, sh) < 3)
        )
          r.hit = true; // never through a landmark
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const e of W3.deckGrid.get((cx + i) * 1024 + cz + j) || []) {
            if (Math.hypot(e.x - x, e.z - z) >= e.hw + 2) continue;
            const open = e.hw <= 8 && openAt(x, z),
              top = e.y + (e.hw > 8 ? 14 : 6),
              bottom = open ? e.y - 2.6 : -1e9;
            r.minY = Math.min(r.minY, e.y);
            r.maxY = Math.max(r.maxY, e.y);
            if (!open) r.open = false;
            if (ylo < top && yhi > bottom) r.hit = true;
          }
    }
    return r;
  };
  const clash = (A, B, ylo, yhi) => clashI(A, B, ylo, yhi).hit;
  // the skybridges also keep out of the craft's lanes and the landing platforms (08-world/sky-craft.js)
  const clashS = (A, B, ylo, yhi) => skyPlanClash(A, B, ylo, yhi, clashI(A, B, ylo, yhi));
  // skybridges between twin insulae that face each other across a street
  const skybridges = () => {
    const L = W3.rbr;
    if (!L.length) return;
    const G = new Map(),
      cell = 32,
      key = (x, y) => ((x / cell) | 0) * 4096 + ((y / cell) | 0);
    L.forEach((q, i) => {
      const k = key(q.c[0], q.c[1]);
      let l = G.get(k);
      if (!l) G.set(k, (l = []));
      l.push(i);
    });
    L.forEach((a, ia) => {
      if (a.used >= 2) return;
      const cx = (a.c[0] / cell) | 0,
        cy = (a.c[1] / cell) | 0;
      let best = null,
        bd = 1e9;
      for (let dx = -2; dx <= 2; dx++)
        for (let dy = -2; dy <= 2; dy++)
          for (const ib of G.get((cx + dx) * 4096 + cy + dy) || []) {
            if (ib <= ia) continue;
            const b = L[ib];
            if (b.used >= 2) continue;
            const ddx = b.c[0] - a.c[0],
              ddy = b.c[1] - a.c[1],
              d = Math.hypot(ddx, ddy);
            if (d < 5 || d > (a.long && b.long ? 50 : 30)) continue;
            if ((a.n[0] * ddx + a.n[1] * ddy) / d < 0.85 || -(b.n[0] * ddx + b.n[1] * ddy) / d < 0.85) continue;
            if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 6) continue;
            if (d < bd) {
              bd = d;
              best = b;
            }
          }
      if (!best) return;
      a.used++;
      best.used++;
      skySpan(a, best);
    });
  };
  /* One skybridge pair: arched galleries from anchor a to anchor b ({ c: [x, z], y0, y1, yF }), one to four levels
     between their common y0 and y1 - 3.4. Also used by the bridged alleys (81-drawn-lines.js). Returns how many
     galleries it built. */
  function skySpan(a, b) {
    let built = 0;
    {
      const lo = Math.max(a.y0, b.y0),
        hi = Math.min(a.y1, b.y1) - 3.4,
        hh = hash2(a.c[0], b.c[1]);
      const levels =
        hi - lo > 90 ? [0.12, 0.38, 0.63, 0.88] : hi - lo > 45 ? [0.2, 0.55, 0.85] : hi - lo > 18 ? [0.3, 0.78] : [hh];
      const d0 = Math.hypot(b.c[0] - a.c[0], b.c[1] - a.c[1]),
        ux = (b.c[0] - a.c[0]) / d0,
        uz = (b.c[1] - a.c[1]) / d0;
      const bp = (u, v) => [a.c[0] + ux * u - uz * v, a.c[1] + uz * u + ux * v],
        W2 = 1.8,
        rise = Math.min(5, d0 * 0.28) + 1;
      for (const f of levels) {
        // a stone arch carries the deck; above it a brick gallery with a row of arched openings each side
        let y = lo + (hi - lo) * f;
        const ci = clashS(a.c, b.c, y - rise, y + 4);
        if (ci.hit) {
          // hop over the line, or slip under its deck where it spans the street; otherwise leave the bridge out
          const yo = ci.maxY + 7 + rise,
            yu = ci.minY - 2.8 - 4.2;
          if (yo + 4 < hi + 3.4 && !clashS(a.c, b.c, yo - rise, yo + 4).hit) y = yo;
          else if (
            ci.open &&
            yu - rise > Math.max(a.yF || 0, b.yF || 0, lo - 12) &&
            !clashS(a.c, b.c, yu - rise, yu + 4).hit
          )
            y = yu;
          else continue;
        }
        const under = new THREE.Shape();
        under.moveTo(0, -rise);
        for (let i = 1; i <= 14; i++) {
          const t = i / 14;
          under.lineTo(t * d0, -rise + (rise - 0.55) * 4 * t * (1 - t));
        }
        under.lineTo(d0, 0);
        under.lineTo(0, 0);
        under.lineTo(0, -rise);
        extrudeV(under, 2 * W2, bp, -W2, y, 'marble');
        const n = Math.max(2, Math.round(d0 / 2.7)),
          w = d0 / n,
          r = Math.min((w - 0.8) / 2, 1.1);
        for (const v0 of [-W2, W2 - 0.35]) {
          const sh = new THREE.Shape();
          sh.moveTo(0, 0);
          sh.lineTo(d0, 0);
          sh.lineTo(d0, 3.6);
          sh.lineTo(0, 3.6);
          sh.lineTo(0, 0);
          for (let k = 0; k < n; k++) {
            const x0 = k * w + w / 2 - r,
              x1 = k * w + w / 2 + r,
              ys = 2.9 - r,
              hp = new THREE.Path();
            hp.moveTo(x0, 0.75);
            hp.lineTo(x1, 0.75);
            hp.lineTo(x1, ys);
            hp.absarc(k * w + w / 2, ys, r, 0, Math.PI, false);
            hp.lineTo(x0, 0.75);
            sh.holes.push(hp);
          }
          extrudeV(sh, 0.35, bp, v0, y, 'brickP');
        }
        const C = [bp(0, -W2), bp(d0, -W2), bp(d0, W2), bp(0, W2)];
        flat('travRoof', C, y + 0.02);
        flat(
          'tile',
          [bp(-0.2, -W2 - 0.3), bp(d0 + 0.2, -W2 - 0.3), bp(d0 + 0.2, W2 + 0.3), bp(-0.2, W2 + 0.3)],
          y + 3.6
        );
        box('marble', bp, 0, d0, -W2 - 0.3, W2 + 0.3, y + 3.6, y + 3.9, 'travRoof');
        neonQuad(hh > 0.5 ? 'neonP' : 'neonT', bp(0.5, -W2 - 0.04), bp(d0 - 0.5, -W2 - 0.04), y - 0.35, y - 0.12);
        solid(C, y, y + 3.6);
        built++;
      }
    }
    return built;
  }
