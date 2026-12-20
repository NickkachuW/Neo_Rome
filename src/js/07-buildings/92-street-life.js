  /* ----- Rome: street life. Junctions get fountain roundabouts (two wide ways) or a name plaque and a hologram,
     the forum squares get market stalls. ----- */
  if (ROME && REST) {
    const wide = k => k === 'avenue' || k === 'triumph',
      named = k => wide(k) || k === 'street';
    const car = q =>
      M.carA[Math.min(ZN - 1, Math.max(0, (q[1] / ZC) | 0)) * ZN + Math.min(ZN - 1, Math.max(0, (q[0] / ZC) | 0))] > 30;
    const pts = new Map(),
      jn = [];
    W3.profiles.forEach((o, oi) => {
      const p = o.p,
        sm = o.pr.sm;
      if (!named(p.kind) || p.level !== 'ground') return;
      for (let i = 0; i < sm.n; i++) {
        if (o.pr.e[i] > 0.3) continue;
        const key = ((sm.x[i] / 8) | 0) * 4096 + ((sm.y[i] / 8) | 0);
        let l = pts.get(key);
        if (!l) pts.set(key, (l = []));
        l.push([sm.x[i], sm.y[i], oi, i]);
      }
    });
    for (const [key, l] of pts)
      for (const a of l) {
        const cx = (key / 4096) | 0,
          cy = key % 4096;
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (const b of pts.get((cx + dx) * 4096 + cy + dy) || []) {
              if (b[2] <= a[2] || Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.5) continue;
              const x = (a[0] + b[0]) / 2,
                z = (a[1] + b[1]) / 2;
              if (jn.some(j => Math.hypot(j.x - x, j.z - z) < 30)) continue;
              jn.push({
                x,
                z,
                A: W3.profiles[a[2]],
                ia: a[3],
                B: W3.profiles[b[2]],
                ib: b[3]
              });
            }
      }
    W3.dbgJn = jn.map(j => [Math.round(j.x), Math.round(j.z), j.A.p.kind, j.B.p.kind]);
    const nearMk = (x, z, pad) => {
      for (const m of S.marks) if (Math.hypot(x - m.x, z - m.y) < (MARKS[m.t] || MARKS.gate).r + pad) return true;
      return false;
    };
    let sgN = 0;
    W3.colLog = []; // the advertising columns: [x, z, y]
    const adColumn = (f, y) => {
      const r = 0.72,
        y0 = y + 0.72,
        y1 = y + 4.9,
        N = 20;
      box('marble', f, -0.95, 0.95, -0.95, 0.95, y, y + 0.5, 'travRoof');
      loft([ring(f, 0, 0, 0.86, N, y + 0.5), ring(f, 0, 0, 0.86, N, y0)], 'bronzeP', 'bronzeR', y + 0.5, true);
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * 2 * Math.PI,
          a1 = ((i + 1) / N) * 2 * Math.PI,
          p0 = f(Math.cos(a0) * r, Math.sin(a0) * r),
          p1 = f(Math.cos(a1) * r, Math.sin(a1) * r),
          v1 = (y1 - y0) / SIGNANIM.COL_PITCH;
        quad(
          'W:colBand',
          [p1[0], y0, p1[1]],
          [p0[0], y0, p0[1]],
          [p0[0], y1, p0[1]],
          [p1[0], y1, p1[1]],
          [1 - (i + 1) / N, 0],
          [1 - i / N, 0],
          [1 - i / N, v1],
          [1 - (i + 1) / N, v1]
        );
      }
      loft([ring(f, 0, 0, 0.92, N, y1), ring(f, 0, 0, 0.92, N, y1 + 0.25)], 'bronzeP', 'bronzeR', y1, true);
      loft(
        [ring(f, 0, 0, 0.82, N, y1 + 0.25), ring(f, 0, 0, 0.62, N, y1 + 0.7), ring(f, 0, 0, 0.3, N, y1 + 1.0)],
        'bronzeP',
        'bronzeR',
        y1 + 0.25,
        true
      );
      loft([ring(f, 0, 0, 0.14, 8, y1 + 1.0), ring(f, 0, 0, 0.14, 8, y1 + 1.3)], 'trimGold', 'goldR', y1 + 1.0, true);
      solid(
        ring(f, 0, 0, 0.95, 12, 0).map(q => [q[0], q[2]]),
        y,
        y1 + 1.3
      );
      W3.colLog.push([+f(0, 0)[0].toFixed(1), +f(0, 0)[1].toFixed(1), +y.toFixed(1)]);
      W3.clearings.push([f(0, 0)[0], f(0, 0)[1], 2.6]); // no tree planted against it (buildTrees)
    };
    for (const j of jn) {
      if (nearMk(j.x, j.z, 14)) continue;
      (W3.dbgUsed = W3.dbgUsed || []).push([Math.round(j.x), Math.round(j.z), wide(j.A.p.kind) && wide(j.B.p.kind)]);
      const y = Math.max(j.A.pr.d[j.ia], j.B.pr.d[j.ib]) + 0.1,
        smA = j.A.pr.sm;
      if (wide(j.A.p.kind) && wide(j.B.p.kind)) {
        // the roundabout: a round basin, four arcs of water from a pedestal, a gilded figure on top
        const f = frame(j.x, j.z, 0),
          C = (r, yy) => ring(f, 0, 0, r, 28, yy);
        loft(
          [C(4.0, y - 0.3), C(4.0, y + 0.75), C(3.5, y + 0.75), C(3.5, y + 0.45)],
          'marble',
          'travRoof',
          y - 0.3,
          false
        );
        flat(
          'aquaGlow',
          C(3.5, 0).map(q => [q[0], q[2]]),
          y + 0.5
        );
        solid(
          C(4.0, 0).map(q => [q[0], q[2]]),
          y - 0.3,
          y + 0.75
        );
        loft([C(1.6, y + 0.5), C(1.3, y + 3.2), C(1.6, y + 3.6)], 'marble', 'travRoof', y + 0.5, true);
        statue(f, 0, 0, y + 3.6, 1.3, 'goldR');
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * 2 * Math.PI,
            c = Math.cos(a),
            s2 = Math.sin(a),
            P = (r, yy) => P3(f(c * r, s2 * r), yy),
            w = 0.25,
            Q = (r, yy, o) => P3(f(c * r - s2 * o, s2 * r + c * o), yy);
          quad(
            'W:aquaFall',
            Q(1.4, y + 3.0, -w),
            Q(1.4, y + 3.0, w),
            Q(2.4, y + 3.3, w * 1.6),
            Q(2.4, y + 3.3, -w * 1.6),
            Z2,
            Z2,
            Z2,
            Z2
          );
          quad(
            'W:aquaFall',
            Q(2.4, y + 3.3, -w * 1.6),
            Q(2.4, y + 3.3, w * 1.6),
            Q(3.3, y + 0.5, w * 2.0),
            Q(3.3, y + 0.5, -w * 2.0),
            Z2,
            Z2,
            Z2,
            Z2
          );
        }
        continue;
      }
      // a name plaque on a bronze post at a free corner, and on wide ways a hologram on a plinth at the opposite corner
      const tA = [smA.ny[j.ia], -smA.nx[j.ia]],
        nA = [smA.nx[j.ia], smA.ny[j.ia]],
        ofs = KINDS[j.A.p.kind].road / 2 + KINDS[j.A.p.kind].walk * 0.6,
        ofB = KINDS[j.B.p.kind].road / 2 + KINDS[j.B.p.kind].walk + 1.5;
      const corners = [
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1]
      ]
        .map(([a, b]) => [j.x + nA[0] * a * ofs + tA[0] * b * ofB, j.z + nA[1] * a * ofs + tA[1] * b * ofB])
        .filter(q => !car(q) && !solidAt(q[0], q[1], () => true));
      if (!corners.length) continue;
      const q = corners[0],
        f = frame(q[0], q[1], Math.atan2(tA[1], tA[0])),
        k = 'W:lat' + (sgN++ % 10);
      box('bronzeP', f, -0.08, 0.08, -0.08, 0.08, y, y + 3.6, 'bronzeR');
      const yb = y + 2.6,
        A0 = f(-0.95, 0.1),
        B0 = f(0.95, 0.1),
        A1 = f(-0.95, -0.1),
        B1 = f(0.95, -0.1);
      // both faces read left to right: the lettering runs opposite ways on them (the front one was mirrored: walkthrough 19 Dec 2026)
      quad(k, P3(B0, yb), P3(A0, yb), P3(A0, yb + 0.6), P3(B0, yb + 0.6), [1, 0], [0, 0], [0, 1], [1, 1]);
      quad(k, P3(A1, yb), P3(B1, yb), P3(B1, yb + 0.6), P3(A1, yb + 0.6), [1, 0], [0, 0], [0, 1], [1, 1]);
      box('bronzeP', f, -1.0, 1.0, -0.09, 0.09, yb - 0.08, yb, 'bronzeR');
      /* an advertising column (columna nuntiorum) at a second free corner, at about one crossing in two where the light
         rule allows moving signs: a drum wound with a spiral band of lit tesserae that climbs slowly (signs-anim.js;
         Nicolas, 19 Dec 2026) */
      const holo = (wide(j.A.p.kind) || wide(j.B.p.kind)) && corners.length > 1,
        zj = zoneType(S.zone[Math.min(ZN - 1, (j.z / ZC) | 0) * ZN + Math.min(ZN - 1, (j.x / ZC) | 0)]);
      if (corners.length > (holo ? 2 : 1) && lightAnim(zj) && hash2(j.x * 0.37, j.z * 0.61 + 4.4) < 0.5)
        adColumn(frame(corners[1][0], corners[1][1], hash2(j.z, j.x) * 6.28), y);
      if (holo) {
        const h = corners[corners.length - 1],
          fh = frame(h[0], h[1], sgN);
        loft([ring(fh, 0, 0, 1.4, 16, y), ring(fh, 0, 0, 1.4, 16, y + 0.7)], 'marble', 'travRoof', y, true);
        loft(
          [ring(fh, 0, 0, 1.1, 16, y + 0.72), ring(fh, 0, 0, 1.1, 16, y + 0.8)],
          'neonC',
          'travRoof',
          y + 0.72,
          true
        );
        solid(
          ring(fh, 0, 0, 1.4, 16, 0).map(r => [r[0], r[2]]),
          y,
          y + 0.7
        );
        statue(fh, 0, 0, y + 0.8, 1.6, sgN % 2 ? 'holoC' : 'holoV');
      }
    }
    // market stalls on the forum squares: short rows of counters under striped awnings, a lantern on each
    const awn = ['awnR', 'awnB', 'awnG', 'awnY', 'awnW'];
    for (let jy = 3; jy < ZN - 3; jy += 4)
      for (let ix = 3; ix < ZN - 3; ix += 4) {
        const zi = jy * ZN + ix;
        if (pavedSquares || zoneType(S.zone[zi]) !== ZT.PLAZA || hash2(ix * 1.7, jy * 3.1) > 0.16) continue;
        let ok = true;
        for (let d = -3; d <= 3; d += 3)
          for (let e = -3; e <= 3; e += 3) if (zoneType(S.zone[(jy + d) * ZN + ix + e]) !== ZT.PLAZA) ok = false;
        const x0 = (ix + 0.5) * ZC,
          z0 = (jy + 0.5) * ZC;
        if (!ok || nearMk(x0, z0, 10) || car([x0, z0]) || hAt(x0, z0) < WATER + 1.5) continue;
        const ang = hash2(ix, jy) > 0.5 ? 0 : Math.PI / 2,
          f = frame(x0, z0, ang),
          n = 2 + ((hash2(jy, ix) * 3) | 0);
        for (let k = 0; k < n; k++) {
          const u = (k - (n - 1) / 2) * 3.4;
          if (solidAt(...f(u, 0), () => true)) continue;
          const y = hAt(...f(u, 0)),
            c = awn[(ix * 7 + jy * 3 + k) % 5];
          if (y < WATER + 1.5) continue;
          box('ochreR', f, u - 1.4, u + 1.4, -0.6, 0.6, y, y + 1.0, 'travRoof');
          box(awn[(k + 2) % 5], f, u - 1.3, u + 1.3, -0.5, 0.5, y + 1.0, y + 1.25, awn[(k + 3) % 5]);
          for (const [a, b] of [
            [-1.45, -0.8],
            [1.45, -0.8],
            [-1.45, 0.9],
            [1.45, 0.9]
          ])
            box('bronzeP', f, u + a - 0.05, u + a + 0.05, b - 0.05, b + 0.05, y, y + (b > 0 ? 2.5 : 2.2), 'bronzeR');
          quad(
            'W:' + c,
            P3(f(u - 1.6, -1.4), y + 2.0),
            P3(f(u + 1.6, -1.4), y + 2.0),
            P3(f(u + 1.6, 1.0), y + 2.6),
            P3(f(u - 1.6, 1.0), y + 2.6),
            Z2,
            Z2,
            Z2,
            Z2
          );
          box(k % 2 ? 'neonC' : 'neonV', f, u - 0.12, u + 0.12, -0.92, -0.68, y + 1.7, y + 1.95, 'travRoof');
        }
      }
  }
  /* ----- Rome: where a raised street passes a building, the deck reaches the facade and the building gets a shopfront at deck level:
     doors, an awning, a lamp. A second ground floor on the deck. ----- */
  if (ROME && REST)
    for (const o of W3.profiles) {
      const p = o.p,
        pr = o.pr,
        sm = pr.sm;
      if (p.kind === 'rail' || p.level !== 'elev' || EXC[p.kind]) continue;
      const K = KINDS[p.kind];
      if (!K || K.road < 4) continue;
      const tot = K.road / 2 + K.walk;
      const near = s2 => {
        let lo = 0,
          hi = sm.n - 1;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (sm.s[m] <= s2) lo = m;
          else hi = m;
        }
        return lo;
      };
      const E = (i, v) => [sm.x[i] + sm.nx[i] * v, sm.y[i] + sm.ny[i] * v];
      let k = 0;
      for (let s2 = 4; s2 < sm.len - 10; s2 += 6, k++) {
        const i0 = near(s2),
          i1 = near(s2 + 6),
          y = Math.min(pr.d[i0], pr.d[i1]) + 0.14;
        if (pr.e[i0] < 2.5 || pr.e[i1] < 2.5 || Math.abs(pr.d[i0] - pr.d[i1]) > 0.7) continue;
        for (const sg of [-1, 1]) {
          const face = i => {
            for (let d = tot + 0.4; d < tot + 7; d += 0.5) {
              const q = E(i, sg * d);
              if (solidAt(q[0], q[1], b => b.y0 <= y + 0.5 && b.y1 >= y + 3.5)) return d;
            }
            return null;
          };
          const d0 = face(i0),
            d1 = face(i1);
          if (d0 === null || d1 === null || Math.abs(d0 - d1) > 1.2) continue;
          const df = Math.min(d0, d1) - 0.1,
            Q = [E(i0, sg * tot), E(i1, sg * tot), E(i1, sg * df), E(i0, sg * df)];
          flat('travRoof', sg > 0 ? Q.slice().reverse() : Q, y);
          flat('travRoof', sg > 0 ? Q : Q.slice().reverse(), y);
          solid(Q, y - 0.5, y);
          const mid = E(near(s2 + 3), (sg * (tot + df)) / 2),
            key = ((mid[0] / 12) | 0) * 1024 + ((mid[1] / 12) | 0);
          let l = W3.deckGrid.get(key);
          if (!l) W3.deckGrid.set(key, (l = []));
          l.push({
            x: mid[0],
            z: mid[1],
            y,
            hw: Math.max(1.2, (df - tot) / 2 + 2)
          });
          const F0 = E(i0, sg * (df + 0.05)),
            F1 = E(i1, sg * (df + 0.05)),
            shop = (k + (sg > 0 ? 1 : 0)) % 2 ? 'shopA' : 'shopB';
          wall(shop, F0, F1, y, y + 4.2, y);
          wall(shop, F1, F0, y, y + 4.2, y);
          const aw = pick(['awnR', 'awnB', 'awnG', 'awnY', 'awnW'], hash2(k, sg + 3)),
            A0 = E(i0, sg * (df - 1.7)),
            A1 = E(i1, sg * (df - 1.7));
          quad('W:' + aw, P3(F0, y + 3.7), P3(F1, y + 3.7), P3(A1, y + 3.2), P3(A0, y + 3.2), Z2, Z2, Z2, Z2);
          quad('W:' + aw, P3(F1, y + 3.7), P3(F0, y + 3.7), P3(A0, y + 3.2), P3(A1, y + 3.2), Z2, Z2, Z2, Z2);
          if (k % 3 === 0) {
            const L0 = E(i0, sg * (tot + 0.4)),
              f = frame(L0[0], L0[1], 0);
            box('bronzeP', f, -0.08, 0.08, -0.08, 0.08, y, y + 3.4, 'bronzeR');
            box('aquaFall', f, -0.22, 0.22, -0.22, 0.22, y + 3.4, y + 3.8, 'aquaGlow');
          }
        }
      }
    }
