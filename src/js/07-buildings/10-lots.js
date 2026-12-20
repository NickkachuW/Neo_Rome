  /* ----- a block built as separate lots along its street edges, leaving a court behind ----- */
  const frontLots = (b, yF, y0, o) => {
    if (!markShapes.size && S.marks.length) for (const m of S.marks) markShapes.set(m, markShape(m));
    let src = cleanCorners(b.outer, 2.5);
    // tidying corners can, on long curved blocks, cut a chord straight across the block; fall back to the plain outline then
    for (let i = 0; i < src.length; i++) {
      const p = src[i],
        q = src[(i + 1) % src.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 30 && distToPoly((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b.outer) > 3) {
        src = simplifyClosed(b.outer, 1.2);
        break;
      }
    }
    const n = src.length;
    if (n < 3) return false;
    const sg = polyArea(src) > 0 ? 1 : -1,
      F0 = b.floors,
      seed = (b.seed * 9973) | 0,
      D = o.depth,
      FH = o.FH,
      GF = o.GF;
    const inside = (x, y) => pointInPoly(x, y, src),
      maxT = Math.max(0, Math.floor((D - 5) / o.step));
    const attr = (h, corner, pos) => {
      // lots follow the paint: b.fl(x, z), where given, is the floors painted at the lot (floorsAt, blocks.js)
      const F = b.fl && pos ? b.fl(pos[0], pos[1]) : F0;
      const h2 = hash2(h * 7919, seed + 3),
        h3 = hash2(h * 104729, seed + 11);
      if (o.rome) return romeAttr(h, corner, h2, h3, F, seed, o, pos);
      if (o.old)
        return {
          floors: clamp(F + Math.round(h * 1.2 - 0.6), 1, 3),
          jit: h3 * 0.4,
          wall: pick(['timber', 'timberB', 'timber'], h2),
          roof: pick(['glazed', 'glazed', 'glazedGreen'], h3),
          door: 'doorRed'
        };
      if (o.paris) {
        const shop = !o.inner && h3 < 0.72;
        return {
          floors: clamp(F, 3, 12),
          jit: 0,
          wall: h2 < 0.7 ? 'lutece' : 'luteceB',
          ground: shop ? pick(['shopP1', 'shopP2', 'shopP3'], h) : 'rustic',
          back: 'plaster',
          door: pick(['porteBlue', 'porteGreen', 'porteRed'], hash2(h * 31, seed + 5)),
          awn: shop && h3 < 0.4 ? pick(['awnR', 'awnG', 'awnN'], h2) : null
        };
      }
      if (o.houses)
        return {
          floors: clamp(F + Math.round(h * 1.6 - 0.8), 1, 5),
          jit: h3 * 0.5,
          wall: pick(
            o.romeVilla
              ? ['ochreR', 'terraR', 'travR', 'loggR', 'housePale', 'rustR', 'ochreR']
              : ['house', 'housePale', 'brick', 'plaster', 'houseWhite'],
            h2
          ),
          roof: pick(o.romeVilla ? ['tile', 'tile', 'tileDark'] : ['tile', 'tile', 'tileDark', 'slate'], h3),
          door: o.romeVilla ? 'arcDoor' : 'door'
        };
      const floors = clamp(
        Math.round(F * (0.78 + 0.44 * h)) + (corner ? Math.max(1, Math.round(F * 0.22)) : 0),
        2,
        Math.round(F * 1.5) + 1
      );
      const wallKey = pick(['stone', 'plaster', 'brick', 'sand', 'brickDark', 'render'], h2);
      const shop = o.shops ? true : o.inner ? false : h3 < 0.62;
      return {
        floors,
        jit: h3 * 0.35,
        wall: wallKey,
        ground: shop ? (h2 > 0.5 ? 'shopA' : 'shopB') : wallKey,
        tier: pick(['pale', 'paleB', 'zinc'], h3),
        sw: clamp(F <= 4 ? floors : 3 + (h3 > 0.7 ? 1 : 0), 2, floors),
        tierF: F >= 10 ? 3 : 2,
        roof: pick(['grey', 'light', 'dark'], h2),
        planter: h3 > 0.4,
        door: shop ? 'entrance' : 'door'
      };
    };
    const corners = src.map((p, i) => {
      const a = src[(i + n - 1) % n],
        c = src[(i + 1) % n],
        cr = ((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])) * sg;
      let turn = Math.abs(Math.atan2(c[1] - p[1], c[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]));
      if (turn > Math.PI) turn = 2 * Math.PI - turn;
      const sharp = cr > 0 && turn > 0.6;
      return {
        convex: cr > 0,
        sharp,
        turn,
        at: attr(hash2(p[0] * 3.3, p[1] * 7.1), sharp, p)
      };
    });
    const frontWalls = (at, P, Q, nOut, yTop, withDoor) => {
      wall('plinth', P, Q, y0, yF, yF);
      wall(o.houses || o.old ? at.wall : at.ground, P, Q, yF, yF + GF, yF);
      wall(at.wall, P, Q, yF + GF, yTop, yF + GF);
      if (withDoor)
        door(
          P,
          Q,
          nOut,
          yF,
          o.houses ? 1.15 : at.door === 'entrance' ? 2.6 : 1.6,
          o.houses ? 2.35 : at.door === 'entrance' ? 3.0 : 2.7,
          at.door,
          o.houses || o.old ? 0 : 0.9
        );
    };
    const cornice = (P, Q, nOut, y) => {
      const C0 = [P[0] + nOut[0] * 0.32, P[1] + nOut[1] * 0.32],
        C1 = [Q[0] + nOut[0] * 0.32, Q[1] + nOut[1] * 0.32];
      wall('trim', C0, C1, y - 0.2, y + 0.4, 0);
      flat('trim', [P, Q, C1, C0], y - 0.2);
      flat('trim', [P, Q, C1, C0], y + 0.4);
    };
    /* A Parisian house: shops under a mezzanine, stone floors with iron balconies on the main and the top floor, one cornice line for the
       whole street, then a slate mansard with dormers under a low zinc roof, and chimney stacks on the party walls. pt(u, v): u along the street, v into the block. */
    const parisLot = (pt, u0, u1, at, trim0, trim1, open0, open1, backG, dep, flatTop) => {
      const Dd = dep || D;
      const s = 1.5,
        Hm = 3.3,
        nS = Math.max(1, at.floors - 2),
        yG = yF + GF,
        yC = yG + nS * FH,
        yM = yC + Hm,
        yR = yM + 0.9,
        len = u1 - u0,
        P3 = (q, y) => [q[0], y, q[1]];
      const F0 = pt(u0, 0),
        F1 = pt(u1, 0),
        K0 = pt(u0, Dd),
        K1 = pt(u1, Dd),
        a0 = u0 + (trim0 ? s : 0),
        a1 = u1 - (trim1 ? s : 0),
        o0 = pt(0, 0),
        o1 = pt(0, -1),
        nOut = [o1[0] - o0[0], o1[1] - o0[1]],
        nIn = [-nOut[0], -nOut[1]];
      const ledge = (ua, ub, y, d, th) => {
        const P = pt(ua, 0),
          Q = pt(ub, 0),
          C0 = pt(ua, -d),
          C1 = pt(ub, -d);
        wall('lutTrim', C0, C1, y - th, y, 0);
        flat('lutece', [P, Q, C1, C0], y - th);
        flat('lutece', [P, Q, C1, C0], y);
      };
      const balcony = (ua, ub, y) => {
        const w = 0.7,
          P = pt(ua, 0),
          Q = pt(ub, 0),
          P2 = pt(ua, -w),
          Q2 = pt(ub, -w);
        flat('lutece', [P, Q, Q2, P2], y);
        flat('lutece', [P, Q, Q2, P2], y - 0.16);
        wall('lutTrim', P2, Q2, y - 0.16, y, 0);
        wall('lutTrim', P, P2, y - 0.16, y, 0);
        wall('lutTrim', Q2, Q, y - 0.16, y, 0);
        wall('iron', P2, Q2, y, y + 1, y);
        wall('iron', P, P2, y, y + 1, y);
        wall('iron', Q2, Q, y, y + 1, y);
      };
      wall('plinth', F0, F1, y0, yF, yF);
      wall(at.ground, F0, F1, yF, yG, yF);
      wall(at.wall, F0, F1, yG, yC, yG);
      door(F0, F1, nOut, yF, 2.3, 3.5, at.door, 0);
      if (backG - yF > 2.6 && backG < yC - 2.9) door(K1, K0, nIn, backG, 1.5, 2.7, 'door', 0.9);
      wall('plinth', K1, K0, y0, yF, yF);
      wall(at.back, K1, K0, yF, yC, yF);
      const e0 = trim0 ? 0.25 : 0,
        e1 = trim1 ? 0.25 : 0;
      wall(open1 ? at.back : 'party', pt(u1 - e1, 0), pt(u1 - e1, Dd), open1 ? yF : y0, yC, yF);
      wall(open0 ? at.back : 'party', pt(u0 + e0, Dd), pt(u0 + e0, 0), open0 ? yF : y0, yC, yF);
      if (open1) wall('plinth', pt(u1, 0), pt(u1, Dd), y0, yF, yF);
      if (open0) wall('plinth', pt(u0, Dd), pt(u0, 0), y0, yF, yF);
      ledge(u0, u1, yG, 0.2, 0.26);
      ledge(u0 - (trim0 ? 0.5 : 0), u1 + (trim1 ? 0.5 : 0), yC, 0.5, 0.4);
      if (!o.inner) {
        const jA = nS >= 4 ? 1 : 0,
          jB = nS >= 3 ? nS - 1 : -1,
          ua = u0 + (trim0 ? -0.7 : 0.2),
          ub = u1 - (trim1 ? -0.7 : 0.2);
        balcony(ua, ub, yG + jA * FH);
        if (jB > jA) balcony(ua, ub, yG + jB * FH);
      }
      if (at.awn) {
        const mid = (u0 + u1) / 2;
        for (const sp of [
          [u0 + 0.5, mid - 1.5],
          [mid + 1.5, u1 - 0.5]
        ]) {
          if (sp[1] - sp[0] < 2) continue;
          const A = pt(sp[0], 0),
            B2 = pt(sp[1], 0),
            A2 = pt(sp[0], -1.25),
            Bo = pt(sp[1], -1.25),
            ya = yF + 3.02,
            yb = yF + 2.5,
            L2 = sp[1] - sp[0];
          quad('W:' + at.awn, P3(A2, yb), P3(Bo, yb), P3(B2, ya), P3(A, ya), [0, 0], [L2, 0], [L2, 1], [0, 1]);
          wall(at.awn, A2, Bo, yb - 0.24, yb, yb - 0.24);
        }
      }
      if (flatTop) {
        flat('lutece', [F0, F1, K1, K0], yC);
        solid([F0, F1, K1, K0], y0, yC);
        return yC;
      }
      // mansard: slate slope on the street side, hipped where the street turns a corner
      const U = Math.max(1, Math.round(len / 2.6)) * 2.6,
        ku = U / len;
      quad(
        'W:mansard',
        P3(F0, yC),
        P3(F1, yC),
        P3(pt(a1, s), yM),
        P3(pt(a0, s), yM),
        [0, 0],
        [U, 0],
        [(a1 - u0) * ku, Hm],
        [(a0 - u0) * ku, Hm]
      );
      for (const en of [
        [u1, a1, trim1],
        [u0, a0, trim0]
      ]) {
        const A = P3(pt(en[0], 0), yC),
          B2 = P3(pt(en[0], Dd), yC),
          C2 = P3(pt(en[1], Dd), yM),
          D2 = P3(pt(en[1], s), yM);
        if (en[2]) quad('W:mansard', A, B2, C2, D2, [0, 0], [Dd, 0], [Dd, Hm], [s, Hm]);
        else quad('W:party', A, B2, C2, D2, Z2, Z2, Z2, Z2);
      }
      const kb = BAY[at.back] ? (Math.max(1, Math.round(len / BAY[at.back])) * BAY[at.back]) / len : 1;
      quad(
        'W:' + at.back,
        P3(K1, yC),
        P3(K0, yC),
        P3(pt(a0, Dd), yM),
        P3(pt(a1, Dd), yM),
        [0, yC - yF],
        [len * kb, yC - yF],
        [(u1 - a0) * kb, yM - yF],
        [(u1 - a1) * kb, yM - yF]
      );
      const vm = (s + Dd) / 2,
        T0 = P3(pt(a0, s), yM),
        T1 = P3(pt(a1, s), yM),
        T2 = P3(pt(a1, Dd), yM),
        T3 = P3(pt(a0, Dd), yM),
        R0 = P3(pt(a0, vm), yR),
        R1 = P3(pt(a1, vm), yR);
      quad('R:zincTop', T0, T1, R1, R0, Z2, Z2, Z2, Z2);
      quad('R:zincTop', T2, T3, R0, R1, Z2, Z2, Z2, Z2);
      tri3(bk(trim0 ? 'R:zincTop' : 'W:party'), T0, T3, R0, Z2, Z2, Z2);
      tri3(bk(trim1 ? 'R:zincTop' : 'W:party'), T1, T2, R1, Z2, Z2, Z2);
      // a dormer over every window bay
      const nb = Math.max(1, Math.round(len / 2.6)),
        vb = (s * 2.05) / Hm,
        hb = yC + 0.25,
        ht = yC + 2.05;
      for (let i = 0; i < nb; i++) {
        const uc = u0 + ((i + 0.5) * len) / nb;
        if (uc - 0.6 < a0 + 0.2 || uc + 0.6 > a1 - 0.2) continue;
        const A = pt(uc - 0.55, 0.12),
          B2 = pt(uc + 0.55, 0.12),
          A2 = pt(uc - 0.55, vb),
          Bb = pt(uc + 0.55, vb);
        quad('W:dormer', P3(A, hb), P3(B2, hb), P3(B2, ht), P3(A, ht), [0, 0], [1, 0], [1, 1], [0, 1]);
        quad('R:zincTop', P3(A, ht), P3(B2, ht), P3(Bb, ht), P3(A2, ht), Z2, Z2, Z2, Z2);
        tri3(bk('R:zincDark'), P3(A, hb), P3(A, ht), P3(A2, ht), Z2, Z2, Z2);
        tri3(bk('R:zincDark'), P3(B2, hb), P3(Bb, ht), P3(B2, ht), Z2, Z2, Z2);
      }
      // chimney stack with its pots, on the party wall
      if (!trim1 && Dd - s > 5 && len > 4) {
        const c0 = s + 0.8,
          c1 = Math.min(Dd - 1, c0 + 3.2);
        box('party', pt, u1 - 0.75, u1 - 0.1, c0, c1, yM - 0.2, yR + 1.0, 'lutece');
        for (let v = c0 + 0.35; v < c1 - 0.5; v += 1.0)
          box('pot', pt, u1 - 0.58, u1 - 0.28, v, v + 0.3, yR + 1.0, yR + 1.45, 'tile');
      }
      solid([F0, F1, K1, K0], y0, yR);
    };
    const lot = (O0, t, nIn, u0, u1, at, trim0, trim1, open0, open1, Dl = D) => {
      const pt = (u, v) => [O0[0] + t[0] * u + nIn[0] * v, O0[1] + t[1] * u + nIn[1] * v],
        nOut = [-nIn[0], -nIn[1]];
      const F0 = pt(u0, 0),
        F1 = pt(u1, 0),
        K0 = pt(u0, Dl),
        K1 = pt(u1, Dl),
        base = [F0, F1, K1, K0];
      const mid = pt((u0 + u1) / 2, 0),
        hb = base.map(q => hAt(q[0], q[1])),
        backG = (hb[2] + hb[3]) / 2;
      yF = Math.max(hAt(mid[0], mid[1]), SHORE, streetY(mid[0], mid[1]));
      // on a flight of steps the house stands on the top step in front of it, over a stone base (stairFrontAt, 00-kit.js)
      stairFront = o.inner ? null : stairFrontAt(pt, u0, u1);
      if (stairFront) yF = Math.max(SHORE, stairFront.top);
      // test hook: W3.stairLog = [] collects [x, z, width, base height, shade] of every lot on a flight
      if (stairFront && W3.stairLog) W3.stairLog.push([mid[0], mid[1], u1 - u0, yF - stairFront.low, o.rome || '-']);
      y0 = Math.min(yF, hb[0], hb[1], hb[2], hb[3]) - 1.5; // each lot sits on its own street level
      // test hook: W3.lotLog = [] (with W3.towerLog) collects [shade, block, floors, inner ring, footprint] for every lot
      if (W3.lotLog) W3.lotLog.push([W3.logT, W3.logB, at.floors, o.inner ? 1 : 0, base]);
      // export hook (tools/unreal, test B): W3.lotRec = [] collects every lot as data, for rebuilding it from pieces
      if (W3.lotRec)
        W3.lotRec.push({
          kind: o.rome || (o.paris ? 'paris' : o.old ? 'old' : o.houses ? 'houses' : 'lots'),
          inner: !!o.inner,
          front: [F0, F1],
          nIn,
          depth: Dl,
          y: yF,
          floors: at.floors,
          FH: o.FH,
          GF: o.GF,
          wall: at.wall || null,
          ground: at.ground || null,
          roof: at.roof || null,
          tier: at.tier || null,
          band: at.band || null,
          top: at.top || null,
          trim: [trim0, trim1],
          stair: !!stairFront
        });
      if (o.rome === 'villa') {
        villaLot(pt, u0, u1, at, trim0, trim1, open0, open1, Dl, yF, y0, o);
        return;
      }
      if (o.rome === 'works') {
        worksLot(pt, u0, u1, at, trim0, trim1, open0, open1, Dl, yF, y0, o); // 37-works.js
        return;
      }
      if (o.rome) {
        romeLot(pt, u0, u1, at, trim0, trim1, open0, open1, Dl, yF, y0, o, Math.max(0, Math.floor((Dl - 5) / o.step)));
        stairCellar(pt, yF);
        stairFront = null;
        return;
      }
      if (o.paris) {
        parisLot(pt, u0, u1, at, trim0, trim1, open0, open1, backG);
        return;
      }
      const sw = o.houses || o.old || !maxT ? at.floors : at.sw,
        ySW = yF + GF + (sw - 1) * FH + at.jit;
      frontWalls(at, F0, F1, nOut, ySW, true);
      if (backG - yF > 2.6 && backG < ySW - 2.9) door(K1, K0, nIn, backG, 1.5, 2.7, 'door', 0.9); // a second door on the higher ground behind
      wall('plinth', K1, K0, y0, yF, yF);
      wall(at.wall, K1, K0, yF, ySW, yF);
      {
        const e0 = trim0 ? 0.25 : 0,
          e1 = trim1 ? 0.25 : 0;
        wall(open1 ? at.wall : 'party', pt(u1 - e1, 0), pt(u1 - e1, D), open1 ? yF : y0, ySW, yF);
        wall(open0 ? at.wall : 'party', pt(u0 + e0, D), pt(u0 + e0, 0), open0 ? yF : y0, ySW, yF);
        if (open1) wall('plinth', pt(u1, 0), pt(u1, D), y0, yF, yF);
        if (open0) wall('plinth', pt(u0, D), pt(u0, 0), y0, yF, yF);
      }
      if (o.old) {
        curvedRoof(pt, u0, u1, 0, D, ySW, Math.min(D * 0.3, 3.0), 1.1, at.roof, 'party');
        solid(base, y0, ySW + 1.2);
        return;
      }
      if (o.houses) {
        const R0 = pt(u0, D / 2),
          R1 = pt(u1, D / 2),
          yR = ySW + Math.min(D * 0.32, 3.4),
          rk = 'R:' + at.roof;
        quad(rk, [F0[0], ySW, F0[1]], [F1[0], ySW, F1[1]], [R1[0], yR, R1[1]], [R0[0], yR, R0[1]], Z2, Z2, Z2, Z2);
        quad(rk, [K1[0], ySW, K1[1]], [K0[0], ySW, K0[1]], [R0[0], yR, R0[1]], [R1[0], yR, R1[1]], Z2, Z2, Z2, Z2);
        tri3(bk('W:party'), [F0[0], ySW, F0[1]], [K0[0], ySW, K0[1]], [R0[0], yR, R0[1]], Z2, Z2, Z2);
        tri3(bk('W:party'), [F1[0], ySW, F1[1]], [K1[0], ySW, K1[1]], [R1[0], yR, R1[1]], Z2, Z2, Z2);
        solid(base, y0, ySW + 1.2);
        return;
      }
      flat(at.floors > sw ? 'light' : at.roof, base, ySW);
      solid(base, y0, ySW);
      cornice(F0, F1, nOut, ySW);
      let rem = at.floors - sw,
        k = 1,
        yb = ySW;
      if (rem > 0 && at.planter && u1 - u0 > 4) {
        const a = [pt(u0 + 0.4, 0.5), pt(u1 - 0.4, 0.5)],
          c = [pt(u0 + 0.4, 1.4), pt(u1 - 0.4, 1.4)];
        wall('hedge', a[0], a[1], ySW, ySW + 0.8, 0);
        wall('hedge', c[0], c[1], ySW, ySW + 0.8, 0);
        flat('hedge', [a[0], a[1], c[1], c[0]], ySW + 0.8);
      }
      while (rem > 0) {
        const tf = k >= maxT ? rem : Math.min(rem, at.tierF),
          v = k * o.step,
          a0 = u0 + (trim0 ? v : 0),
          a1 = u1 - (trim1 ? v : 0);
        if (a1 - a0 < 2.5) break;
        const A = pt(a0, v),
          Bq = pt(a1, v),
          T0 = pt(a0, D),
          T1 = pt(a1, D),
          yt = yb + tf * FH,
          tp = [A, Bq, T1, T0];
        wall(at.tier, A, Bq, yb, yt, yb);
        wall(at.wall, T1, T0, yb, yt, yF);
        wall(trim1 ? at.tier : 'party', Bq, T1, yb, yt, yb);
        wall(trim0 ? at.tier : 'party', T0, A, yb, yt, yb);
        flat(rem - tf > 0 ? 'light' : at.roof, tp, yt);
        solid(tp, yb, yt);
        rem -= tf;
        yb = yt;
        k++;
      }
    };
    /* A tower on a street plot: the base fills the plot wall to wall like its neighbours, the shaft above stands clear of the plot's sides and back. */
    const stoneTower = (pt, u0, u1, v0, v1, yb, yt) => {
      const H = yt - yb,
        tiers =
          H > 40
            ? [
                [0, 0.7, 0],
                [0.7, 0.9, 2.2]
              ]
            : [[0, 0.88, 0]],
        crownAt = H > 40 ? 0.9 : 0.88;
      let ins = 0;
      for (const tr of tiers) {
        ins = tr[2];
        const ya = yb + H * tr[0],
          yz = yb + H * tr[1],
          c4 = box('lutece', pt, u0 + ins, u1 - ins, v0 + ins, v1 - ins, ya, yz, 'lutece');
        box('lutTrim', pt, u0 + ins - 0.45, u1 - ins + 0.45, v0 + ins - 0.45, v1 - ins + 0.45, yz - 0.5, yz, 'lutece');
        solid(c4, ya, yz);
      }
      const yc = yb + H * crownAt,
        m = ins + 0.3,
        sl = Math.min(3.2, (Math.min(u1 - u0, v1 - v0) / 2 - m) * 0.6);
      const A = [
          [u0 + m, v0 + m],
          [u1 - m, v0 + m],
          [u1 - m, v1 - m],
          [u0 + m, v1 - m]
        ],
        Bq = [
          [u0 + m + sl, v0 + m + sl],
          [u1 - m - sl, v0 + m + sl],
          [u1 - m - sl, v1 - m - sl],
          [u0 + m + sl, v1 - m - sl]
        ];
      for (let j = 0; j < 4; j++) {
        const a1 = pt(A[j][0], A[j][1]),
          a2 = pt(A[(j + 1) % 4][0], A[(j + 1) % 4][1]),
          b1 = pt(Bq[j][0], Bq[j][1]),
          b2 = pt(Bq[(j + 1) % 4][0], Bq[(j + 1) % 4][1]),
          w = Math.hypot(a2[0] - a1[0], a2[1] - a1[1]);
        quad(
          'W:mansard',
          [a1[0], yc, a1[1]],
          [a2[0], yc, a2[1]],
          [b2[0], yt, b2[1]],
          [b1[0], yt, b1[1]],
          [0, 0],
          [w, 0],
          [w - sl, 3.3],
          [sl, 3.3]
        );
      }
      flat(
        'zincTop',
        Bq.map(q => pt(q[0], q[1])),
        yt
      );
      const cu = (u0 + u1) / 2,
        cv = (v0 + v1) / 2;
      box('metal', pt, cu - 0.2, cu + 0.2, cv - 0.2, cv + 0.2, yt, yt + Math.min(9, H * 0.08), 'dark');
    };
    const capH = H => (HEIGHT_CAP === null ? H : Math.min(H, HEIGHT_CAP));
    /* Height rules (item 16). Imperial skyline past 36 floors: up to nine times the plot's short side, at most SKY_MAX.
       Temple quarter towers stop at TEMPLE_MAX, well under the tallest state towers. */
    const SKY_MAX = 420,
      SKY_SLENDER = 9,
      TEMPLE_MAX = 250;
    // test hook: W3.towerLog = [] before a build collects [shade, height, plot width, plot depth, block, plot] for every tower
    const logT = (H, p) => {
      if (W3.towerLog)
        W3.towerLog.push([W3.logT, Math.round(H), Math.round(p.u1 - p.u0), Math.round(p.dep), W3.logB, p.poly]);
      skyPad(H, p.poly, yF); // a landing platform on some tall towers (11-sky-pads.js)
      return H;
    };
    const towerPlot = (e, p, k) => {
      const pt = e.P,
        mid = pt((p.u0 + p.u1) / 2, 0),
        c4 = p.poly,
        hb = c4.map(q => hAt(q[0], q[1])),
        T = o.tower,
        nOut = [-e.nIn[0], -e.nIn[1]];
      yF = Math.max(hAt(mid[0], mid[1]), SHORE, streetY(mid[0], mid[1]));
      y0 = Math.min(yF, hb[0], hb[1], hb[2], hb[3]) - 1.5;
      const hsA = hash2(mid[0] * 3.1, mid[1] * 7.7),
        hsB = hash2(mid[1] * 1.7, mid[0] * 5.3),
        Fl =
          (T.fl ? T.fl(c4) : T.floors) * (k === 0 ? 1 : TOWER_VAR0 + (1 - TOWER_VAR0) * hash2(mid[0] + 1, mid[1] + 3));
      if (o.skyline && hsB > 0.74 && Math.min(p.u1 - p.u0, p.dep) > 18) {
        eraTower(
          pt,
          p.u0 + 0.3,
          p.u1 - 0.3,
          0.3,
          p.dep - 0.3,
          yF,
          y0,
          logT(
            T.supertall
              ? clamp(Fl * 3.4, 70, Math.min(SKY_MAX - 20, Math.min(p.u1 - p.u0, p.dep) * SKY_SLENDER))
              : clamp(Fl * 3.6, 70, Math.min(200, Math.min(p.u1 - p.u0, p.dep) * 5)),
            p
          ),
          hsA,
          hsB
        );
        return;
      }
      if (o.skyline) {
        // a second random factor for variety, never above the painted height (Nicolas, 12 Dec 2026)
        const H = T.supertall
          ? clamp(
              Fl * 3.4 * Math.min(1, 0.85 + 0.3 * hsB),
              70,
              Math.min(SKY_MAX, Math.min(p.u1 - p.u0, p.dep) * SKY_SLENDER)
            )
          : clamp(Fl * 3.6 * Math.min(1, 0.75 + 0.5 * hsB), 70, Math.min(220, Math.min(p.u1 - p.u0, p.dep) * 5));
        skyTower(((hsA * 4 + k) % 4) | 0, pt, p.u0 + 0.3, p.u1 - 0.3, 0.3, p.dep - 0.3, yF, y0, logT(H, p), hsA, hsB);
        return;
      }
      if (o.rome && hsB < 0.42 && Math.min(p.u1 - p.u0, p.dep) > 16) {
        eraTower(
          pt,
          p.u0 + 0.3,
          p.u1 - 0.3,
          0.3,
          p.dep - 0.3,
          yF,
          y0,
          logT(capH(clamp(Fl * 3.6, 60, Math.min(TEMPLE_MAX, 2 * Math.min(p.u1 - p.u0, p.dep) * 5))), p),
          hsA,
          hsB
        );
        return;
      }
      if (o.rome) {
        const H = logT(capH(clamp(Fl * 3.6, 45, Math.min(TEMPLE_MAX, 2 * Math.min(p.u1 - p.u0, p.dep) * 8))), p);
        templeTower(
          hsA < (T.pB || 0) ? 'B' : 'A',
          pt,
          p.u0 + 0.3,
          p.u1 - 0.3,
          0.3,
          p.dep - 0.3,
          yF,
          y0,
          H,
          hsA,
          hsB,
          T.sky && hsB > 0.35,
          o.guild ? guildAt(mid[0], mid[1]) : null
        );
        return;
      }
      let yB;
      if (o.paris)
        yB = parisLot(pt, p.u0, p.u1, attr(hsA, false), false, false, true, true, (hb[2] + hb[3]) / 2, p.dep, true);
      else {
        const key = pick(T.keys, hsB);
        yB = yF + GF + 4 * 3.8;
        for (let j = 0; j < 4; j++) {
          const A = c4[j],
            Bp = c4[(j + 1) % 4],
            front = j === 0 || (j === 3 && p.cL) || (j === 1 && p.cR);
          wall('plinth', A, Bp, y0, yF, yF);
          wall(front ? (hsB > 0.5 ? 'shopA' : 'shopB') : key, A, Bp, yF, yF + GF, yF);
          wall(key, A, Bp, yF + GF, yB, yF + GF);
        }
        flat('light', c4, yB);
        solid(c4, y0, yB);
        cornice(c4[0], c4[1], nOut, yB);
        door(c4[0], c4[1], nOut, yF, 2.6, 3.0, 'entrance', 0.9);
      }
      const su0 = p.u0 + (p.cL ? 3 : 6.5),
        su1 = p.u1 - (p.cR ? 3 : 6.5),
        sv0 = 3,
        sv1 = p.dep - 4,
        a = (su1 - su0) / 2,
        bb = (sv1 - sv0) / 2;
      if (a < 6 || bb < 6) return;
      const H = Math.min(
        Math.max(yB - yF + 18, Fl * (o.paris ? 3.3 : 3.8)),
        2 * Math.min(a, bb) * (o.paris ? 6.5 : 7.5)
      );
      if (o.paris) stoneTower(pt, su0, su1, sv0, sv1, yB, yF + H);
      else {
        const c = pt((su0 + su1) / 2, (sv0 + sv1) / 2);
        tower({ x: c[0], y: c[1] }, Math.atan2(e.t[1], e.t[0]), a, bb, yB, yF + H, yF, pick(T.keys, hsB), hsA, hsB);
      }
    };
    const spans = [],
      E = [],
      plots = [],
      avoid = (o.avoid || []).slice();
    let built = 0;
    const openG = (x, y) => M.open[clamp((y / ZC) | 0, 0, ZN - 1) * ZN + clamp((x / ZC) | 0, 0, ZN - 1)];
    const hit = (x, y) => {
      if (GROUND_OVR !== null) {
        for (const r of avoid) if (pointInPoly(x, y, r)) return true;
        return false;
      }
      if (!openG(x, y) || keptOff(x, y)) return true; // keptOff: the boundary of light's strip (05-bound-keep.js)
      for (const m of S.marks)
        if (Math.hypot(x - m.x, y - m.y) < (MARKS[m.t] || MARKS.gate).r + 12 && pointInPoly(x, y, markShapes.get(m)))
          return true;
      for (const r of avoid) if (pointInPoly(x, y, r)) return true;
      return false;
    };
    for (let i = 0; i < n; i++) {
      const O0 = src[i],
        O1 = src[(i + 1) % n],
        L = Math.hypot(O1[0] - O0[0], O1[1] - O0[1]);
      spans.push(null);
      E.push(null);
      if (L < 4) continue;
      const t = [(O1[0] - O0[0]) / L, (O1[1] - O0[1]) / L],
        nIn = [-t[1] * sg, t[0] * sg],
        P = (u, v) => [O0[0] + t[0] * u + nIn[0] * v, O0[1] + t[1] * u + nIn[1] * v];
      const fits = (s, dep) => {
        for (const v of [1.4, dep * 0.5, dep - 0.3]) {
          /* the outline runs up to a metre into the road mask: probe a little further in */ const q = P(s, v);
          if (!inside(q[0], q[1]) || hit(q[0], q[1])) return false;
        }
        // and no street or water between those probes: a dead-end street poking into a deep plot can pass all three (a road that only clips a back corner is let be)
        for (let v = 3.5; v < dep - 1; v += 3) {
          const q = P(s, v),
            a = P(s - 1.5, v),
            c = P(s + 1.5, v);
          if (GROUND_OVR === null && !openG(q[0], q[1]) && !openG(a[0], a[1]) && !openG(c[0], c[1])) return false;
          if (keptOff(q[0], q[1])) return false;
        }
        return true;
      };
      E[i] = { O0, L, t, nIn, P, fits };
    }
    // tower plots are chosen first: wide and deep, on the street line, at a corner where one fits
    if (o.tower) {
      const order = E.map((e, i) => i)
        .filter(i => E[i] && E[i].L >= 34)
        .sort((p, q) => E[q].L - E[p].L + (hash2(p, seed) - hash2(q, seed)) * 30);
      for (const i of order) {
        if (plots.length >= o.tower.n) break;
        // supertall skyline towers want broad bases: wider plots, and deeper ones where the block allows
        const big = !!o.tower.supertall,
          e = E[i],
          W = Math.min(e.L - 0.6, (big ? 44 : 34) + (big ? 12 : 14) * hash2(i * 7.3, seed + 2)),
          c0 = corners[i].convex,
          c1 = corners[(i + 1) % n].convex,
          flip = hash2(i * 3.1, seed + 9) > 0.5,
          tries = [];
        if (c0 && !flip) tries.push([0.3, true, false]);
        if (c1) tries.push([e.L - 0.3 - W, false, true]);
        if (c0 && flip) tries.push([0.3, true, false]);
        tries.push([(e.L - W) / 2, false, false]);
        let done = false;
        for (const tr of tries) {
          if (done) break;
          for (const dep of big ? [50, 44, 38, 32, 26] : [36, 31, 26]) {
            const u0 = tr[0],
              u1 = u0 + W;
            let ok = e.fits(u1 - 0.5, dep);
            for (let sx = u0 + 0.5; ok && sx < u1 - 0.5; sx += 3) ok = e.fits(sx, dep);
            if (!ok) continue;
            const poly = [e.P(u0, 0), e.P(u1, 0), e.P(u1, dep), e.P(u0, dep)];
            plots.push({ i, u0, u1, dep, cL: tr[1], cR: tr[2], poly });
            avoid.push(poly);
            if (o.out) o.out.push(poly);
            done = true;
            break;
          }
        }
      }
    }
    /* Roman lots take the depth that fits where they stand, between Dmin and D, so a block that narrows or bends is
       still built to its edges. */
    const adapt = !!o.rome && !o.inner && GROUND_OVR === null,
      Dmin = adapt ? Math.min(D, 9) : D;
    /* Corners get a building of their own, set out before the lots (Rome):
       - a sharp corner (under about 70 degrees) a prow house with a domed drum at its nose, and in front of it a small
         paved point with a fountain where the wedge is too thin to build;
       - a wide corner (the street turning 20 to 60 degrees) one hinge house whose front bends with the street, a turret
         at the bend.
       The lots then start square against these, instead of leaving the corner open. */
    const cornerHouse = (poly, nFront, at, drum, big) => {
      if (o.rome === 'works') {
        worksCorner(poly, nFront, at, drum, big, sg); // 37-works.js
        built++;
        return;
      }
      let cx = 0,
        cy = 0,
        lo = Infinity;
      for (const q of poly) {
        cx += q[0] / poly.length;
        cy += q[1] / poly.length;
        lo = Math.min(lo, hAt(q[0], q[1]));
      }
      const yf = Math.max(hAt(cx, cy), SHORE),
        yb0 = Math.min(yf, lo) - 1.5,
        fl = at.v ? Math.max(2, at.floors) : clamp(at.base + 2, 4, Math.max(4, at.floors)),
        yG = yf + GF,
        yT = yG + (fl - 1) * FH,
        m = poly.length;
      let best = 0,
        bl = 0;
      for (let j = 0; j < m; j++) {
        const P = poly[j],
          Q = poly[(j + 1) % m],
          len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
        if (len < 0.3) continue;
        if (j < nFront) {
          const tx = (Q[0] - P[0]) / len,
            ty = (Q[1] - P[1]) / len,
            nO = [ty * sg, -tx * sg];
          wall('plinth', P, Q, yb0, yf, yf);
          wall(at.ground, P, Q, yf, yG, yf);
          wall(at.wall, P, Q, yG, yT, yG);
          for (const [y, d] of [
            [yG, 0.35],
            [yT, 0.5]
          ]) {
            const C0 = [P[0] + nO[0] * d, P[1] + nO[1] * d],
              C1 = [Q[0] + nO[0] * d, Q[1] + nO[1] * d];
            wall('marble', C0, C1, y - 0.3, y + 0.3, 0);
            flat('travRoof', [P, Q, C1, C0], y + 0.3);
            flat('travRoof', [P, Q, C1, C0], y - 0.3);
          }
          if (at.band)
            neonQuad(
              at.band,
              [P[0] + nO[0] * 0.37, P[1] + nO[1] * 0.37],
              [Q[0] + nO[0] * 0.37, Q[1] + nO[1] * 0.37],
              yG - 0.62,
              yG - 0.42
            );
          if (len > bl) {
            bl = len;
            best = j;
          }
        } else {
          wall('plinth', P, Q, yb0, yf, yf);
          wall(at.wall, P, Q, yf, yT, yf);
        }
      }
      {
        const P = poly[best],
          Q = poly[(best + 1) % m],
          len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
        door(P, Q, [((Q[1] - P[1]) / len) * sg, (-(Q[0] - P[0]) / len) * sg], yf, 2.2, 3.3, 'arcDoor', 0);
      }
      flatUV('cotto', poly, yT);
      solid(poly, yb0, yT);
      // the drum: arches all the way up, a marble cornice, a gilded dome
      const I = (u, v) => [u, v],
        R = drum.r,
        yD = yT + (drum.slim ? 2.2 : big ? 1.6 : 1) * FH,
        C = (r, y, k) => ring(I, drum.x, drum.y, r, k || 20, y);
      loft([C(R, yb0), C(R, yf)], 'plinth', 'travRoof', yb0);
      loft([C(R, yf), C(R, yD)], 'travArch', 'travRoof', yf);
      loft([C(R + 0.4, yD), C(R + 0.4, yD + 0.6)], 'marble', 'travRoof', yD, true);
      for (const y of [yG, yT])
        loft([C(R + 0.3, y - 0.25), C(R + 0.3, y + 0.25)], 'marble', 'travRoof', y - 0.25, true);
      if (drum.crown) {
        // villa corners at 3 to 7 floors: the crown varies (33-villa-corners.js)
        vCornerCrown(drum, yD + 0.6);
        solid(
          C(R, 0, 10).map(q => [q[0], q[2]]),
          yb0,
          yD + 0.6
        );
      } else {
        const dm = [];
        for (const a of [0, 0.5, 0.95, 1.3, 1.52])
          dm.push(C(Math.max(0.08, (R + 0.1) * Math.cos(a)), yD + 0.6 + R * 0.85 * Math.sin(a)));
        loft(dm, at.v ? 'vVerd' : 'goldR', at.v ? 'vVerd' : 'glazedGold', yD + 0.6);
        box(
          'goldR',
          I,
          drum.x - 0.15,
          drum.x + 0.15,
          drum.y - 0.15,
          drum.y + 0.15,
          yD + 0.5 + R * 0.85,
          yD + 1.7 + R * 0.85,
          'glazedGold'
        );
        solid(
          C(R, 0, 10).map(q => [q[0], q[2]]),
          yb0,
          yD + 0.6 + R * 0.85
        );
      }
      if (W3.cornerLog)
        W3.cornerLog.push([
          big ? 'prow' : 'hinge',
          Math.round(drum.x),
          Math.round(drum.y),
          Math.round(yT),
          drum.crown,
          drum.slim
        ]); // for the test tools
      built++;
    };
    // the whole footprint must be free ground inside the block, and level enough
    // (pull: probes at least this many metres in from the outline, past the 2 m steps of the road mask on a slant)
    const footOk = (poly, pull) => {
      let cx = 0,
        cy = 0;
      for (const q of poly) {
        cx += q[0] / poly.length;
        cy += q[1] / poly.length;
      }
      const probes = [[cx, cy]],
        inw = (x, y) => {
          const f = pull ? Math.min(0.5, Math.max(0.15, pull / (Math.hypot(cx - x, cy - y) || 1))) : 0.15;
          return [x + (cx - x) * f, y + (cy - y) * f];
        };
      for (let j = 0; j < poly.length; j++) {
        const q = poly[j],
          r2 = poly[(j + 1) % poly.length];
        probes.push(inw(q[0], q[1]));
        probes.push(inw((q[0] + r2[0]) / 2, (q[1] + r2[1]) / 2));
      }
      if (probes.some(q => !inside(q[0], q[1]) || hit(q[0], q[1]))) return false;
      const hs = poly.map(q => hAt(q[0], q[1]));
      return !(Math.max(...hs) - Math.min(...hs) > 3 || Math.min(...hs) < SHORE - 0.2);
    };
    if (adapt)
      for (let i = 0; i < n; i++) {
        const c = corners[i],
          ep = E[(i + n - 1) % n],
          en = E[i];
        if (!c.convex || !ep || !en) continue;
        const V = src[i],
          th = Math.PI - c.turn, // the corner's own angle
          bx = en.t[0] - ep.t[0],
          by = en.t[1] - ep.t[1],
          bl = Math.hypot(bx, by) || 1,
          bis = [bx / bl, by / bl],
          on = (e, sgn, d) => [V[0] + sgn * e.t[0] * d, V[1] + sgn * e.t[1] * d];
        let poly = null,
          nFront = 0,
          drum = null,
          tip = null;
        if (c.at.v && c.at.v.band && th < 1.22) {
          // the villa quarter at 3 to 7 floors: a round corner house at every sharp corner that can take one (33-villa-corners.js)
          const pl = vSharpCorner(V, th, bis, ep, en, on, Dmin, footOk);
          if (!pl) {
            if (W3.cornerLog) W3.cornerLog.push(['vgarden', Math.round(V[0]), Math.round(V[1]), th]); // for the test tools
            continue;
          }
          ({ poly, nFront, drum, tip } = pl);
        } else if (th > 0.38 && th < 1.22) {
          const cc = Math.min(4.5 / Math.sin(th / 2), 14),
            s1 = Dmin / Math.tan(th / 2);
          if (s1 - cc < 4 || ep.L < s1 + 5 || en.L < s1 + 5) continue;
          const C1 = on(ep, -1, cc),
            C2 = on(en, 1, cc),
            hb = s1 / Math.cos(th / 2),
            rr = Math.hypot(C2[0] - C1[0], C2[1] - C1[1]) * 0.5,
            dc = cc * Math.cos(th / 2) + rr * 0.45;
          poly = [on(ep, -1, s1), C1, C2, on(en, 1, s1), [V[0] + bis[0] * hb, V[1] + bis[1] * hb]];
          if (o.rome === 'works') {
            // Works: a yard wall with a gate at a sharp corner, no corner house (37-works.js)
            if (!footOk(poly)) continue;
            worksCornerYard(V, C1, C2, poly[0], poly[3], ep, en, bis, poly);
            avoid.push(poly, [V, C1, C2]);
            if (o.out) o.out.push(poly);
            c.done = true;
            built++;
            continue;
          }
          nFront = 3;
          drum = { x: V[0] + bis[0] * dc, y: V[1] + bis[1] * dc, r: rr * 0.98 };
          tip = [V, C1, C2];
        } else if (c.turn > 0.35 && c.turn < 1.05) {
          const w = clamp(o.lotW * 0.6, 7, 11),
            Dh = Math.min(D, (0.8 * w) / Math.tan(c.turn / 2));
          if (Dh < 6 || ep.L < w + 6 || en.L < w + 6) continue;
          const Pa = on(ep, -1, w),
            Nb = on(en, 1, w);
          poly = [
            Pa,
            V,
            Nb,
            [Nb[0] + en.nIn[0] * Dh, Nb[1] + en.nIn[1] * Dh],
            [Pa[0] + ep.nIn[0] * Dh, Pa[1] + ep.nIn[1] * Dh]
          ];
          nFront = 2;
          drum = { x: V[0] + bis[0] * 1.5, y: V[1] + bis[1] * 1.5, r: 2.5 };
        } else continue;
        if (!drum.crown && !footOk(poly)) continue; // (villa corners were checked already)
        cornerHouse(poly, nFront, c.at, drum, !!tip);
        avoid.push(poly);
        if (o.out) o.out.push(poly);
        c.done = true;
        if (tip) avoid.push(tip);
        if (tip && drum.crown)
          vCornerTip(tip, drum, th, bis); // villa corners: paved, with a fountain (33-villa-corners.js)
        else if (tip) {
          const yt = Math.max(hAt(tip[1][0], tip[1][1]), hAt(tip[2][0], tip[2][1]), SHORE) + 0.06,
            I = (u, v) => [u, v],
            fd = Math.hypot(tip[1][0] - V[0], tip[1][1] - V[1]) * Math.cos(th / 2) * 0.66,
            fx = V[0] + bis[0] * fd,
            fy = V[1] + bis[1] * fd,
            rf = clamp(fd * Math.tan(th / 2) * 0.55, 0.7, 1.7);
          flat('travRoof', tip, yt);
          loft([ring(I, fx, fy, rf, 14, yt), ring(I, fx, fy, rf, 14, yt + 0.55)], 'marble', 'travRoof', yt, true);
          flat(
            'waterR',
            ring(I, fx, fy, rf - 0.2, 14, 0).map(q => [q[0], q[2]]),
            yt + 0.45
          );
          box('bronzeP', I, fx - 0.18, fx + 0.18, fy - 0.18, fy + 0.18, yt + 0.4, yt + 1.9, 'bronzeR');
          solid(
            ring(I, fx, fy, rf, 8, 0).map(q => [q[0], q[2]]),
            yt - 1,
            yt + 0.55
          );
        }
      }
    for (let i = 0; i < n; i++) {
      const ed = E[i];
      if (!ed) continue;
      const O0 = ed.O0,
        L = ed.L,
        t = ed.t,
        nIn = ed.nIn,
        runs = [],
        first = 0.3,
        last = L - 0.3;
      let ra = -1;
      for (let s = first; ; s += 1) {
        const ss = Math.min(s, last),
          good = ed.fits(ss, Dmin);
        if (good && ra < 0) ra = ss;
        if ((!good || ss >= last) && ra >= 0) {
          const rb = good ? ss : ss - 1;
          if (rb - ra >= 4) runs.push([ra <= first + 0.01 ? 0 : ra, rb >= last - 0.01 ? L : rb]);
          ra = -1;
        }
        if (ss >= last) break;
      }
      const mine = plots.filter(p => p.i === i);
      if (!runs.length && !mine.length) continue;
      let sa = Infinity,
        se = -Infinity;
      for (const r of runs) {
        sa = Math.min(sa, r[0]);
        se = Math.max(se, r[1]);
      }
      for (const p of mine) {
        sa = Math.min(sa, p.u0 < 1 ? 0 : p.u0);
        se = Math.max(se, p.u1 > L - 1 ? L : p.u1);
      }
      spans[i] = { a: sa, e: se, L, t, nIn };
      runs.forEach((run, ri) => {
        const a = run[0],
          e = run[1],
          len = e - a;
        let cnt = Math.max(1, Math.round(len / o.lotW));
        if (cnt === 1 && len >= 10) cnt = 2;
        // along a flight of steps the houses are narrower, so that each one's base stays low (stairFrontAt)
        const wStair = o.inner ? Infinity : stairRunW(ed.P, a, e);
        if (wStair < Infinity) cnt = Math.max(cnt, Math.round(len / wStair));
        const cuts = [a];
        if (o.rome && !o.inner && GROUND_OVR === null && len >= 20) {
          /* Roman street fronts are uneven: slivers of two bays beside palazzi twice the usual width. Widths are drawn
             one by one until the run is full, then stretched to fit it exactly; the lots at a street corner are never
             slivers, and nothing is narrower than 6.5 m. */
          const ws = [];
          let sum = 0;
          for (let k = 0; sum < len && k < 60; k++) {
            const hw = hash2(i * 31 + k * 7 + ri * 97, seed + 5);
            let f = hw < 0.2 ? 0.5 : hw < 0.38 ? 0.72 : hw < 0.7 ? 1 : hw < 0.88 ? 1.35 : 1.85;
            if (k === 0 && a === 0 && f < 1) f = 1;
            const w = Math.min(Math.max(6.5, o.lotW * f), wStair);
            ws.push(w);
            sum += w;
          }
          if (ws.length > 1 && sum - len > ws[ws.length - 1] * 0.5) sum -= ws.pop(); // the last one would be squeezed thin
          if (e === L && ws.length > 1 && ws[ws.length - 1] < o.lotW) {
            sum += o.lotW - ws[ws.length - 1];
            ws[ws.length - 1] = o.lotW;
          }
          cnt = ws.length;
          let u = a;
          for (let k = 0; k < cnt - 1; k++) {
            u += (ws[k] * len) / sum;
            cuts.push(u);
          }
        } else
          for (let k = 1; k < cnt; k++)
            cuts.push(a + (len * (k + (hash2(i * 31 + k + ri * 97, seed) - 0.5) * 0.5)) / cnt);
        cuts.push(e);
        // a house on a flight of steps whose front still climbs more than 2.4 m is cut in two or three (stairFrontAt)
        if (!o.inner && GROUND_OVR === null && isRome())
          for (let k = cuts.length - 2; k >= 0; k--) {
            const f = stairFrontAt(ed.P, cuts[k], cuts[k + 1]),
              w = cuts[k + 1] - cuts[k],
              m = f ? Math.min(3, Math.floor(w / 3.6), Math.ceil((f.top - f.low) / 2.2)) : 1;
            for (let q = m - 1; q >= 1; q--) cuts.splice(k + 1, 0, cuts[k] + (w * q) / m);
          }
        cnt = cuts.length - 1;
        const gapAt = o.gaps && len >= 46 && cnt >= 2 ? cnt >> 1 : -1; // a passage through to the alleys behind
        for (let k = 0; k < cnt; k++) {
          const atStart = k === 0 && a === 0,
            atEnd = k === cnt - 1 && e === L,
            c0 = corners[i],
            c1 = corners[(i + 1) % n];
          let Dl = D;
          if (adapt && D > Dmin) {
            const ua = cuts[k] + (k === gapAt ? 2.4 : 0) + 0.4,
              ub = cuts[k + 1] - (k + 1 === gapAt ? 2.4 : 0) - 0.4,
              ns = Math.max(1, Math.ceil((ub - ua) / 2.5));
            for (; Dl > Dmin; Dl -= 1.5) {
              let ok = true;
              for (let q = 0; ok && q <= ns; q++) ok = ed.fits(clamp(ua + ((ub - ua) * q) / ns, first, last), Dl);
              if (ok) break;
            }
            Dl = Math.max(Dl, Dmin);
          }
          lot(
            O0,
            t,
            nIn,
            cuts[k] + (k === gapAt ? 2.4 : 0),
            cuts[k + 1] - (k + 1 === gapAt ? 2.4 : 0),
            atStart
              ? c0.at
              : atEnd
                ? c1.at
                : attr(hash2(i * 17 + k * 5 + ri * 53, seed + 1), false, ed.P((cuts[k] + cuts[k + 1]) / 2, 0)),
            atStart && c0.sharp,
            atEnd && c1.sharp,
            k === gapAt,
            k + 1 === gapAt,
            Dl
          );
          built++;
          {
            const ua = cuts[k] + 0.3,
              ub = cuts[k + 1] - 0.3;
            if (ub > ua) avoid.push([ed.P(ua, 0.3), ed.P(ub, 0.3), ed.P(ub, Dl - 0.3), ed.P(ua, Dl - 0.3)]);
          } // later edges keep out of this lot, so corners are not built twice
        }
      });
    }
    plots.forEach((p, k) => {
      towerPlot(E[p.i], p, k);
      built++;
    });
    // pointed corners that the lots cannot reach get a wedge building of their own
    for (let i = 0; i < n; i++) {
      const sp = spans[(i + n - 1) % n],
        sn = spans[i],
        c = corners[i];
      if (!sp || !sn || !c.convex || c.done) continue;
      const gp = sp.L - sp.e,
        gn = sn.a;
      if (o.rome === 'villa' || o.rome === 'works') continue; // the villa quarter and the works wall their leftover corners in (below)
      if (gp < 2 || gn < 2 || (o.rome && (gp > 12 || gn > 12))) continue; // big leftover corners stay open in Rome: they read as crude wedges
      const V = src[i],
        A1 = [V[0] - sp.t[0] * gp, V[1] - sp.t[1] * gp],
        A2 = [V[0] + sn.t[0] * gn, V[1] + sn.t[1] * gn],
        at = c.at;
      {
        const C = [(V[0] + A1[0] + A2[0]) / 3, (V[1] + A1[1] + A2[1]) / 3],
          M2 = (P, Q) => [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
        if ([V, A1, A2, C, M2(A1, A2), M2(V, A1), M2(V, A2), M2(C, M2(A1, A2))].some(q => hit(q[0], q[1]))) continue;
      }
      yF = Math.max(hAt(V[0], V[1]), SHORE, streetY(V[0], V[1]));
      y0 = Math.min(yF, hAt(A1[0], A1[1]), hAt(A2[0], A2[1])) - 1.5;
      const yT = yF + GF + ((o.rome ? Math.min(at.floors, at.base + 2) : at.floors) - 1) * FH + at.jit;
      frontWalls(at, A1, V, [-sp.nIn[0], -sp.nIn[1]], yT, gp >= gn);
      frontWalls(at, V, A2, [-sn.nIn[0], -sn.nIn[1]], yT, gn > gp);
      wall('party', A2, A1, y0, yT, yF);
      flat(o.houses ? at.roof : o.paris ? 'zincTop' : 'dark', [A1, V, A2], yT);
      solid([A1, V, A2], y0, yT);
      if (!o.houses && !o.old) {
        cornice(A1, V, [-sp.nIn[0], -sp.nIn[1]], yT);
        cornice(V, A2, [-sn.nIn[0], -sn.nIn[1]], yT);
      }
    }
    /* The villa quarter leaves no bare frontage: wherever no lot or corner house stands on the street line (a corner
       too thin to build, a passage, a stretch where the block is too shallow), a garden wall follows the street to
       the corner, with cypresses behind it. The ground behind is garden already (terrain) and gets the quarter's trees. */
    if (built > 0 && (o.rome === 'villa' || o.rome === 'works') && !o.inner && GROUND_OVR === null)
      for (let i = 0; i < n; i++) {
        const ed = E[i];
        if (!ed) continue;
        const fin = corners[i].at.v ? corners[i].at.v.fin : null,
          I = (u, v) => [u, v],
          free = (s, v) => {
            const p = ed.P(s, v);
            return inside(p[0], p[1]) && !avoid.some(r => pointInPoly(p[0], p[1], r));
          };
        let s0 = -1;
        for (let s = 0.5; ; s += 1) {
          const end = s > ed.L - 0.5,
            ok = !end && free(s, 1);
          if (ok && s0 < 0) s0 = s;
          if (!ok && s0 >= 0) {
            const a = s0 < 4.6 && !corners[i].done ? 0 : s0 - 0.5,
              b = s > ed.L - 4.6 && !corners[(i + 1) % n].done ? ed.L : s - 0.5;
            if (b - a >= 2 && o.rome === 'works')
              worksStreetWall(ed.P(a, 0), ed.P(b, 0), ed.nIn, a > 0 && b < ed.L); // 37-works.js
            else if (b - a >= 2) {
              vStreetWall(ed.P(a, 0), ed.P(b, 0), ed.nIn, fin);
              for (let c = a + 2.2; c < b - 1.5; c += 5.5)
                if (free(c, 1.9) && free(c, 3.2)) {
                  const q = ed.P(c, 1.9);
                  vCypress(I, q[0], q[1], Math.max(hAt(q[0], q[1]), SHORE), 0.85 + 0.3 * hash2(q[0], q[1]));
                }
            }
            s0 = -1;
          }
          if (end) break;
        }
      }
    return built > 0;
  };

  /* deep blocks: further rings of buildings behind the street front, with alleys between, and cross wings that cut the middle into small courts */
  const infill = (b, pole, o) => {
    const alley = o.houses ? 8 : o.rome === 'villa' ? 7 : o.old ? 4 : 5.5,
      Dm = o.houses ? 9 : o.old ? 9 : 13,
      keep = o.houses ? 5 : o.old ? 6 : 8;
    if (pole.r - o.depth <= alley + keep + 2.5) return;
    const F = polyField(b.outer);
    let r = pole.r - o.depth,
      inset = o.depth;
    for (let level = 1; level <= 6 && r > alley + keep + 2.5; level++) {
      const rin = r - alley,
        D2 = Math.min(Dm, rin - keep);
      if (D2 < 6) break;
      const io = Object.assign({}, o, { depth: D2, inner: true, gaps: true, alley }),
        seed = (b.seed + 0.31 * level) % 1,
        fl = Math.max(o.old || o.houses ? 1 : 2, Math.round(b.floors * 0.85)),
        flAt = b.fl && ((x, z) => Math.max(o.old || o.houses ? 1 : 2, Math.round(b.fl(x, z) * 0.85)));
      for (const poly of fieldLoops(F, inset + alley, 150))
        frontLots({ outer: poly, holes: [], floors: fl, seed, fl: flAt }, 0, 0, io);
      inset += alley + D2;
      r = rin - D2;
    }
    if (o.houses || o.rome === 'villa' || r < 10) return;
    fieldLoops(F, inset, 300).forEach((court, ci) => {
      let cx = 0,
        cy = 0,
        c2 = 0,
        s2 = 0;
      const n = court.length;
      for (let i = 0; i < n; i++) {
        const q = court[i],
          q2 = court[(i + 1) % n],
          dx = q2[0] - q[0],
          dy = q2[1] - q[1],
          L = Math.hypot(dx, dy),
          an = Math.atan2(dy, dx);
        cx += q[0] / n;
        cy += q[1] / n;
        c2 += L * Math.cos(2 * an);
        s2 += L * Math.sin(2 * an);
      }
      const th = 0.5 * Math.atan2(s2, c2),
        ux = Math.cos(th),
        uy = Math.sin(th),
        pt = (u, v) => [cx + ux * u - uy * v, cy + uy * u + ux * v];
      let a0 = Infinity,
        a1 = -Infinity;
      for (const q of court) {
        const t = (q[0] - cx) * ux + (q[1] - cy) * uy;
        if (t < a0) a0 = t;
        if (t > a1) a1 = t;
      }
      const len = a1 - a0,
        T = clamp(1.7 * r, 22, 34),
        WW = o.old ? 8 : 11,
        nW = Math.floor((len - T) / (T + WW));
      if (nW < 1) return;
      const seg = (len - nW * WW) / (nW + 1),
        R = 3 * pole.r + 30,
        ins = (u, v) => {
          const q = pt(u, v);
          return pointInPoly(q[0], q[1], court);
        };
      for (let k = 0; k < nW; k++) {
        const t = a0 + seg * (k + 1) + WW * k + WW / 2;
        let best = null,
          run = null;
        for (let v = -R; v <= R; v += 1) {
          if (ins(t, v) && ins(t - WW / 2, v) && ins(t + WW / 2, v)) {
            if (!run) run = [v, v];
            run[1] = v;
            if (!best || run[1] - run[0] > best[1] - best[0]) best = run;
          } else run = null;
        }
        if (!best || best[1] - best[0] < 12) continue;
        if (
          [best[0], (best[0] + best[1]) / 2, best[1]].some(v => {
            const q = pt(t, v);
            return keptOff(q[0], q[1]) || (o.avoid && o.avoid.some(r => pointInPoly(q[0], q[1], r)));
          })
        )
          continue;
        const hh = hash2(b.seed * 77 + k * 3.1 + ci * 9.3, k * 5.7 + 1),
          v0 = best[0] - 0.6 + (k % 2 ? 4.5 : 0),
          v1 = best[1] + 0.6 - (k % 2 ? 0 : 4.5),
          m = pt(t, (v0 + v1) / 2);
        // the court is traced from the block outline alone: a wing must still keep off any street, water or hole that lies inside it
        {
          let clear = true;
          for (
            let v = v0 + 0.8;
            clear && v <= v1 - 0.8 + 1e-6;
            v += Math.max(1, (v1 - v0 - 1.6) / Math.ceil((v1 - v0 - 1.6) / 2))
          )
            for (const u of [t - WW / 2 + 0.8, t, t + WW / 2 - 0.8]) {
              const q = pt(u, v);
              if (
                (GROUND_OVR === null &&
                  !M.open[clamp((q[1] / ZC) | 0, 0, ZN - 1) * ZN + clamp((q[0] / ZC) | 0, 0, ZN - 1)]) ||
                b.holes.some(h => pointInPoly(q[0], q[1], h)) ||
                keptOff(q[0], q[1]) ||
                (o.avoid && o.avoid.some(r => pointInPoly(q[0], q[1], r)))
              ) {
                clear = false;
                break;
              }
            }
          if (!clear) continue;
        }
        const g = Math.max(hAt(m[0], m[1]), SHORE),
          fl = Math.max(o.old ? 1 : 2, Math.round((b.fl ? b.fl(m[0], m[1]) : b.floors) * (0.55 + 0.3 * hh))),
          yT = g + o.GF + (fl - 1) * o.FH + hh * 0.4;
        const key = o.rome
          ? pick(['brickR', 'ochreR', 'travArch', 'travR', 'terraR', 'brickBR', 'retiR'], hh)
          : o.old
            ? pick(['timber', 'timberB'], hh)
            : o.paris
              ? pick(['plaster', 'pale'], hh)
              : pick(['brick', 'plaster', 'render', 'brickDark', 'sand'], hh);
        const c = box(key, pt, t - WW / 2, t + WW / 2, v0, v1, g - 3, yT, null);
        if (o.old) curvedRoof(pt, t - WW / 2, t + WW / 2, v0, v1, yT, 2.2, 0.9, 'glazed', 'party');
        else flat(o.paris ? 'zincTop' : pick(['grey', 'dark', 'light'], hh), c, yT);
        solid(c, g - 3, yT);
        door(
          pt(t - WW / 2, (v0 + v1) / 2 + 2),
          pt(t - WW / 2, (v0 + v1) / 2 - 2),
          [-ux, -uy],
          g,
          1.5,
          2.7,
          o.old ? 'doorRed' : 'door',
          0
        );
      }
    });
  };
