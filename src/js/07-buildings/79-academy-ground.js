  /* ----- Rome: the academy plaza's ground (item 12; option A of docs/zoning/round2/academy-plaza-options.png with C's
     pools and pines). Around the giant-order towers that romeBlock's Academy branch sets on the block: a portico all
     round the block edge (a block-stone back wall to the street with openings, columns to the inside, a lean-to of
     coppi), low double colonnades splitting the block into courts, one per tower where the towers leave room, a long
     pool on each side of every tower with a bronze figure at its front end, a figure in each forecourt, and pine groves
     in the courts behind and beside the towers. Light rule 0/0/0: nothing lit but the lamps. Pines are planted by
     buildTrees from W3.groveTrees (romeTrees keeps their species). ----- */
  W3.groveTrees = [];
  // the way to the block's main street in the block's (u, v), a unit vector: the outward side of the block edge along
  // the widest street (pavements included) that runs within a few metres of it; the longer edge among equals
  const acadMainDir = (b, toUV) => {
    const s = simplifyClosed(b.outer, 2),
      n = s.length,
      paths = S.paths.filter(p => KINDS[p.kind] && p.kind !== 'rail' && (p.level || 'ground') === 'ground'),
      sms = paths.map(p => samplePath(p)),
      ccw = polyArea(s) > 0;
    let best = -1,
      dir = [0, -1];
    for (let i = 0; i < n; i++) {
      const A = s[i],
        B = s[(i + 1) % n],
        len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (len < 4) continue;
      const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      let w = 0;
      paths.forEach((p, k) => {
        const sm = sms[k],
          hw = totalWidth(p) / 2 + 4;
        for (let j = 0; j < sm.n; j++)
          if (
            Math.abs(sm.x[j] - m[0]) < hw + 2 &&
            Math.abs(sm.y[j] - m[1]) < hw + 2 &&
            Math.hypot(sm.x[j] - m[0], sm.y[j] - m[1]) < hw
          ) {
            w = Math.max(w, totalWidth(p));
            break;
          }
      });
      const score = w * 1000 + len;
      if (score > best) {
        best = score;
        const tx = (B[0] - A[0]) / len,
          ty = (B[1] - A[1]) / len,
          f = ccw ? 1 : -1,
          o = pointInPoly(m[0] + ty * f * 0.5, m[1] - tx * f * 0.5, s) ? [-ty * f, tx * f] : [ty * f, -tx * f], // outward normal
          p0 = toUV(m),
          p1 = toUV([m[0] + o[0], m[1] + o[1]]);
        dir = [p1[0] - p0[0], p1[1] - p0[1]];
      }
    }
    return dir;
  };
  const ACAD = { porch: 5, colW: 3.4, colH: 4.2, sp: 3.4, poolGap: 2, poolW: 3.2 };
  const academyGround = (b, pole, chosen, ang) => {
    if (!chosen.length) return;
    const F = frame(pole.x, pole.y, ang),
      toUV = gToUV(pole.x, pole.y, ang),
      ID = (u, v) => [u, v];
    gFormal(b.outer);
    // the towers in the block's (u, v): the same turn as the towers (romeBlock, ZT.ACADEMY), so their sides run along u and v
    const T = chosen.map(c => {
      const [u, v] = toUV([c.x, c.y]);
      return { u, v, a: c.size * 0.85, b: c.size * 1.15 };
    });
    // landmarks standing in the block: nothing of the ground is laid over them
    const marksUV = [];
    for (const sh of markShapes.values())
      if (sh && sh.length > 2 && b.outer.some(q => pointInPoly(q[0], q[1], sh) || distToPoly(q[0], q[1], sh) < 40))
        marksUV.push(sh.map(toUV));
    const onMark = (q, pad) => marksUV.some(sh => pointInPoly(q[0], q[1], sh) || distToPoly(q[0], q[1], sh) < pad);
    const ext = t => [t.a + ACAD.poolGap + ACAD.poolW + 1.5, t.b + 1.5],
      inTower = (q, pad) => T.some(t => Math.abs(q[0] - t.u) < t.a + pad && Math.abs(q[1] - t.v) < t.b + pad),
      lerpQ = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    let nCol = 0,
      nPool = 0,
      nPine = 0,
      nStat = 0;

    // the portico round the block edge: outer line O (the back wall), inner line I (the columns), one vertex each
    let O = null,
      I = null;
    for (const tol of [0.8, 2, 4]) {
      const simp = simplifyClosed(b.outer, tol);
      O = insetPoly(simp, 0.5);
      I = insetPoly(simp, 0.5 + ACAD.porch);
      if (O && I && O.length === simp.length && I.length === simp.length) break;
      O = shrinkPoly(simp, pole, 0.5);
      I = shrinkPoly(simp, pole, 0.5 + ACAD.porch);
      if (O && I) break;
    }
    const inner = I || insetOrShrink(b.outer, pole, 1) || b.outer;
    if (O && I) {
      const n = O.length;
      for (let i = 0; i < n; i++) {
        const o0 = O[i],
          o1 = O[(i + 1) % n],
          i0 = I[i],
          i1 = I[(i + 1) % n],
          len = Math.hypot(i1[0] - i0[0], i1[1] - i0[1]),
          ns = Math.max(1, Math.round(len / ACAD.sp));
        for (let k = 0; k < ns; k++) {
          const A = lerpQ(o0, o1, k / ns),
            B = lerpQ(o0, o1, (k + 1) / ns),
            D = lerpQ(i0, i1, k / ns),
            C = lerpQ(i0, i1, (k + 1) / ns);
          if ([A, B, C, D, lerpQ(A, C, 0.5)].some(q => inTower(toUV(q), 1) || onMark(toUV(q), 1))) continue;
          const gA = hAt(A[0], A[1]),
            gB = hAt(B[0], B[1]),
            gD = hAt(D[0], D[1]),
            gC = hAt(C[0], C[1]),
            yA = gA + 6.4,
            yB = gB + 6.4,
            yD = gD + 5.6,
            yC = gC + 5.6;
          // the lean-to of coppi, high at the wall, low over the columns
          const a3 = [A[0], yA, A[1]],
            b3 = [B[0], yB, B[1]],
            c3 = [C[0], yC, C[1]],
            d3 = [D[0], yD, D[1]];
          slopeTri('coppi', d3, c3, a3, b3, c3);
          slopeTri('coppi', d3, c3, a3, c3, d3);
          // the entablature over the columns
          wall('marble', D, C, yD - 0.8, yD, yD - 0.8);
          wall('marble', C, D, yC - 0.8, yC, yC - 0.8);
          if (len > 1.5) {
            column(ID, D[0], D[1], gD, yD - 0.8, 0.28);
            nCol++;
          }
          // the back wall to the street, open in the middle of each long side and every eighth bay of a very long one
          if (ns >= 5 && (k === ns >> 1 || (ns > 12 && k % 8 === 4))) continue;
          const yb = Math.min(gA, gB) - 0.3,
            nx = D[0] - A[0],
            nz = D[1] - A[1],
            nl = Math.hypot(nx, nz) || 1,
            t = [(nx / nl) * 0.5, (nz / nl) * 0.5];
          wall('blockStone', A, B, yb, Math.min(yA, yB), yb);
          wall('blockStone', B, A, yb, Math.min(yA, yB), yb);
          solid([A, B, [B[0] + t[0], B[1] + t[1]], [A[0] + t[0], A[1] + t[1]]], yb, Math.min(yA, yB));
        }
      }
    }

    // the courts: split the block between the towers, along u or v where the gap between them is widest
    const Iuv = inner.map(toUV);
    let r0 = [Infinity, -Infinity, Infinity, -Infinity];
    for (const q of Iuv)
      r0 = [Math.min(r0[0], q[0]), Math.max(r0[1], q[0]), Math.min(r0[2], q[1]), Math.max(r0[3], q[1])];
    const lines = [];
    const split = (r, ts) => {
      if (ts.length < 2) return;
      let best = null;
      for (const ax of [0, 1]) {
        const key = ax ? 'v' : 'u',
          half = t => ext(t)[ax],
          s = ts.slice().sort((p, q) => p[key] - q[key]);
        for (let k = 1; k < s.length; k++) {
          const g0 = Math.max(...s.slice(0, k).map(t => t[key] + half(t))),
            g1 = Math.min(...s.slice(k).map(t => t[key] - half(t)));
          if (g1 - g0 >= ACAD.colW + 2 && (!best || g1 - g0 > best.gap))
            best = { ax, at: (g0 + g1) / 2, gap: g1 - g0, A: s.slice(0, k), B: s.slice(k) };
        }
      }
      if (!best) return;
      lines.push({ ax: best.ax, at: best.at, lo: best.ax ? r[0] : r[2], hi: best.ax ? r[1] : r[3] });
      const rA = r.slice(),
        rB = r.slice();
      rA[best.ax * 2 + 1] = rB[best.ax * 2] = best.at;
      split(rA, best.A);
      split(rB, best.B);
    };
    split(r0, T);
    let nBack = 0;
    // the front: the forecourts, their figures and the pools' figures face the main street (Nicolas, 12 Dec 2026);
    // fax is the axis (0 u, 1 v) that points to it, fs its sign
    const [mu, mv] = acadMainDir(b, toUV),
      fax = Math.abs(mv) >= Math.abs(mu) ? 1 : 0,
      fs = (fax ? mv : mu) > 0 ? 1 : -1;
    // a block with a single tower has nothing to split: one colonnade crosses the court behind the tower, on the side
    // away from the main street (Nicolas, 12 Dec 2026), halfway to the portico and at most 12 m behind
    if (T.length === 1 && !lines.length) {
      const t = T[0],
        ax = fax,
        sg = -fs, // the back: away from the street
        c = ax ? t.v : t.u,
        back = c + sg * ext(t)[ax],
        edge = sg > 0 ? r0[ax * 2 + 1] : r0[ax * 2],
        room = (edge - back) * sg;
      if (room >= ACAD.colW + 2) {
        lines.push({
          ax,
          at: back + sg * Math.min(room / 2, 12),
          lo: ax ? r0[0] : r0[2],
          hi: ax ? r0[1] : r0[3]
        });
        nBack = 1;
      }
    }
    // the colonnades along the split lines, where they run inside the portico and clear of the towers
    const segs = [],
      w2 = ACAD.colW / 2;
    for (const L of lines) {
      const P = s => (L.ax === 0 ? [L.at, s] : [s, L.at]),
        ok = s => {
          const q = P(s);
          return (
            pointInPoly(q[0], q[1], Iuv) &&
            !inTower(q, w2 + 1) &&
            !onMark(q, w2 + 1) &&
            !b.holes.some(h => pointInPoly(...F(q[0], q[1]), h))
          );
        },
        runs = [];
      let s0 = null;
      for (let s = L.lo; s <= L.hi + 0.5; s += 0.5) {
        const good = s <= L.hi && ok(s);
        if (good && s0 === null) s0 = s;
        if (!good && s0 !== null) {
          runs.push([s0, s - 0.5]);
          s0 = null;
        }
      }
      for (const [a, c] of runs) {
        if (c - a < 6) continue;
        segs.push([P(a), P(c)]);
        // the colonnade's own frame: lu along the line, lv across it
        const cf = L.ax === 0 ? (lu, lv) => F(L.at - lv, lu) : (lu, lv) => F(lu, L.at + lv),
          nc = Math.max(2, Math.round((c - a - 1.2) / ACAD.sp) + 1),
          sp = (c - a - 1.2) / (nc - 1);
        let gTop = -Infinity;
        for (let k = 0; k < nc; k++) {
          const q = cf(a + 0.6 + k * sp, 0);
          gTop = Math.max(gTop, hAt(q[0], q[1]));
        }
        gTop += ACAD.colH;
        for (let k = 0; k < nc; k++)
          for (const lv of [-w2, w2]) {
            const q = cf(a + 0.6 + k * sp, lv);
            column(ID, q[0], q[1], hAt(q[0], q[1]), gTop, 0.26);
            nCol++;
          }
        for (const lv of [-w2, w2]) box('marble', cf, a, c, lv - 0.3, lv + 0.3, gTop, gTop + 0.6, 'travRoof');
        hipRoof(cf, a - 0.3, c + 0.3, -w2 - 0.6, w2 + 0.6, gTop + 0.6, 0.5);
      }
    }
    const segD = q =>
      segs.reduce((m, [p, r]) => {
        const dx = r[0] - p[0],
          dz = r[1] - p[1],
          t = clamp(((q[0] - p[0]) * dx + (q[1] - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        return Math.min(m, Math.hypot(q[0] - p[0] - dx * t, q[1] - p[1] - dz * t));
      }, Infinity);
    const roomy = (q, d) =>
      pointInPoly(q[0], q[1], Iuv) && distToPoly(q[0], q[1], Iuv) > d && segD(q) > w2 + d && !onMark(q, d);

    // a long pool on each side of every tower, a bronze figure on a plinth at its front end; a figure in each forecourt
    // a figure stands facing its frame's -v, so it is set in a frame turned to face d (the main street by default)
    const plinthFigure = (u, v, s, wide, d = fax ? [0, fs] : [fs, 0]) => {
      const p = F(u, v),
        y = hAt(p[0], p[1]),
        hp = wide ? 2.2 : 1.6,
        e = wide ? 1.3 : 0.65,
        G = (a, c) => F(u - d[1] * a - d[0] * c, v + d[0] * a - d[1] * c);
      solid(box('marble', F, u - e, u + e, v - e, v + e, y - 0.3, y + hp, 'travRoof'), y - 0.3, y + hp);
      statue(G, 0, 0, y + hp, s, 'bronzeP', wide ? { wide: true } : null);
      placesGather(p[0], p[1], y, e); // a ring of people round it (crowd-places.js)
      nStat++;
    };
    for (const t of T) {
      for (const sg of [-1, 1]) {
        // as wide as the court allows beside the tower, 1.8 to 3.2 m
        let pw = ACAD.poolW;
        while (pw > 1.8 && !roomy([t.u + sg * (t.a + ACAD.poolGap + pw), t.v], 1.2)) pw -= 0.2;
        const ua = t.u + sg * (t.a + ACAD.poolGap),
          ub = t.u + sg * (t.a + ACAD.poolGap + pw),
          u0 = Math.min(ua, ub),
          u1 = Math.max(ua, ub),
          v0 = t.v - t.b,
          v1 = t.v + t.b,
          pf = fax && fs > 0 ? 1 : -1, // the pool's front end: toward the street where it runs along v, else -v
          pts = [
            [u0, v0],
            [u1, v0],
            [u1, v1],
            [u0, v1],
            [(u0 + u1) / 2, (v0 + v1) / 2],
            [(u0 + u1) / 2, pf > 0 ? v1 + 2 : v0 - 2]
          ];
        if (
          pts.some(
            q =>
              !roomy(q, 1.2) ||
              T.some(o => o !== t && Math.abs(q[0] - o.u) < o.a + 1.5 && Math.abs(q[1] - o.v) < o.b + 1.5)
          )
        )
          continue;
        const c = F((u0 + u1) / 2, (v0 + v1) / 2),
          y = hAt(c[0], c[1]),
          rim = 0.35;
        for (const [p0, p1, q0, q1] of [
          [u0, u1, v0, v0 + rim],
          [u0, u1, v1 - rim, v1],
          [u0, u0 + rim, v0 + rim, v1 - rim],
          [u1 - rim, u1, v0 + rim, v1 - rim]
        ])
          box('marble', F, p0, p1, q0, q1, y - 0.3, y + 0.5, 'travRoof');
        flat(
          'waterR',
          [F(u0 + rim, v0 + rim), F(u1 - rim, v0 + rim), F(u1 - rim, v1 - rim), F(u0 + rim, v1 - rim)],
          y + 0.38
        );
        solid([F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)], y - 0.3, y + 0.5);
        nPool++;
        plinthFigure((u0 + u1) / 2, pf > 0 ? v1 + 1.4 : v0 - 1.4, 0.85, false, [0, pf]);
      }
      // the forecourt figure, 10 m out from the tower toward the main street (past the pools when that is along u)
      const fq = fax ? [t.u, t.v + fs * (t.b + 10)] : [t.u + fs * (ext(t)[0] + 5), t.v];
      if (roomy(fq, 2.5) && !inTower(fq, 2)) plinthFigure(fq[0], fq[1], 1.1, true);
    }

    // pine groves in the courts, behind and beside the towers; the forecourts stay open
    for (let v = r0[2] + 3.5, j = 0; v < r0[3]; v += 7, j++)
      for (let u = r0[0] + 3.5, i = 0; u < r0[1]; u += 7, i++) {
        const w = F(u, v),
          h = hash2(w[0] * 0.7 + 3, w[1] * 0.7 + 9),
          q = [u + (hash2(w[0] * 1.3, w[1] * 1.1) - 0.5) * 3.5, v + (hash2(w[1] * 1.7, w[0] * 0.9) - 0.5) * 3.5];
        if (h > 0.6 || !roomy(q, 3)) continue;
        if (T.some(t => Math.abs(q[0] - t.u) < ext(t)[0] + 2 && Math.abs(q[1] - t.v) < t.b + 3)) continue;
        // the forecourt: up to 30 m in front of the tower, toward the main street
        if (
          T.some(t => {
            const d = fax ? fs * (q[1] - t.v) - t.b : fs * (q[0] - t.u) - t.a,
              side = fax ? Math.abs(q[0] - t.u) < t.a + 8 : Math.abs(q[1] - t.v) < t.b + 8;
            return d > 0 && d < 30 && side;
          })
        )
          continue;
        const p = F(q[0], q[1]),
          y = hAt(p[0], p[1]);
        if (solidAt(p[0], p[1], s => s.y1 > y + 0.3)) continue;
        W3.groveTrees.push({
          x: p[0],
          z: p[1],
          y,
          conifer: false,
          wild: false,
          r: h / 0.6,
          zt: ZT.ACADEMY,
          sp: 'pine'
        });
        nPine++;
      }
    placesAcademy({ O, I, sp: ACAD.sp }); // the crowd's lanes under the portico and in (crowd-places.js)
    if (W3.acadLog)
      W3.acadLog.push([
        Math.round(Math.abs(polyArea(b.outer))),
        T.length,
        !!(O && I),
        segs.length,
        nCol,
        nBack,
        nPool,
        nStat,
        nPine
      ]);
  };
