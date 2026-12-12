  /* ================= Stepped insulae, 15 to 20 floors: the terraced hill (zoning items 17 and 74) =================
     Option A of docs/zoning/round2/stepped-insulae-options.png. From 15 painted floors a Stepped insulae block is no
     longer a row of lots each terracing back into its own depth (that turns into slabs and needles when tall); the
     whole block is one broad building that steps back on all four sides: an arcaded base on the street line with the
     portico of today's stepped insula, then a tier every three floors, each set back by one terrace (4.5 to 7.5 m deep)
     with a balustrade, a box hedge, small trees and vines hanging over the floor below. Same walls as today's stepped
     lots (base, tier and top families of romeAttr), same facade relief while low enough, same neon band, trade and
     blade signs, and the same cable and pipe density (W3.ranch kind 'step'): neon 2, cables 1, signs 2.
     The tiers take three floors each; what is left (up to 8 floors) goes to the base, so a block with room for only
     two terraces stops at 14 floors and one with three at 17 rather than rising as a sheer slab.
     The middle of the block is solid (dark); no light court. steppedHill returns false where the block cannot hold
     at least two terraces (too narrow, a hole in it, inside the megastructure); romeBlock then builds today's
     stepped lots, capped at 14 floors. W3.hillLog = [] before a build collects one entry per block tried. */
  const HILL = { T0: 4.5, T1: 7.5, core: 8, per: 3, baseMax: 8, seg: 16 };
  // a level surface between an outline and an optional hole inside it, facing up
  const hillFlat = (key, outer, inner, y) => {
    const c = outer.map(q => new THREE.Vector2(q[0], q[1])),
      h = inner ? [inner.map(q => new THREE.Vector2(q[0], q[1]))] : [];
    let tris;
    try {
      tris = THREE.ShapeUtils.triangulateShape(c, h);
    } catch (e) {
      return;
    }
    const all = c.concat(...h),
      k = bk('R:' + key);
    for (const [i, j, l] of tris) {
      const a = all[i];
      let b = all[j],
        d = all[l];
      if ((b.y - a.y) * (d.x - a.x) - (b.x - a.x) * (d.y - a.y) < 0) [b, d] = [d, b];
      tri3(k, [a.x, y, a.y], [b.x, y, b.y], [d.x, y, d.y], Z2, Z2, Z2);
    }
  };
  const hillCCW = p => (p && polyArea(p) < 0 ? p.slice().reverse() : p);
  // q lies inside p with at least dmin between them, and no corner of p pokes into q
  const hillNested = (q, p, dmin) =>
    q.every(r => pointInPoly(r[0], r[1], p) && distToPoly(r[0], r[1], p) >= dmin) &&
    !p.some(r => pointInPoly(r[0], r[1], q));
  // each edge of an outline (counter-clockwise) with a frame: u along it, v into the outline
  const hillEdges = p =>
    p.map((P, i) => {
      const Q = p[(i + 1) % p.length],
        L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      return { P, Q, L, pt: frame(P[0], P[1], Math.atan2(Q[1] - P[1], Q[0] - P[0])), i };
    });
  // the turn at the start of edge e: true where the corner is re-entrant (the outline bends inward)
  const hillReflex = (p, i) => {
    const n = p.length,
      A = p[(i + n - 1) % n],
      B = p[i],
      C = p[(i + 1) % n];
    return (B[0] - A[0]) * (C[1] - B[1]) - (B[1] - A[1]) * (C[0] - B[0]) < 0;
  };
  /* the dressing of one terrace: the outline `out` at height y, the next tier standing on `inn`. A balustrade on the
     edge, a box hedge behind it, small trees (cypress or clipped bay) down the middle, pots, vines over the edge and
     now and then a pergola against the tier behind. */
  const hillTerrace = (out, inn, y, T, sd) => {
    hillFlat('garden', out, inn, y + 0.05);
    for (const e of hillEdges(out)) {
      const { pt, L } = e;
      if (L < 1.2) continue;
      box('marble', pt, 0, L, 0.05, 0.3, y, y + 0.95, 'travRoof');
      const h = hash2(e.P[0] * 0.71 + sd, e.P[1] * 1.13 + y);
      if (L > 3) box('hedge', pt, 0.6, L - 0.6, 0.4, 1.0, y, y + 0.85, 'hedgeTop');
      if (L > 3 && h < 0.55) wall('vine', pt(0.4, -0.06), pt(L - 0.4, -0.06), y + 0.9 - 3.3, y + 0.9, y + 0.9 - 3.3);
      if (!inn) continue;
      const vm = 1.0 + (T - 1.0) * 0.45,
        ok = (u, v, r) => {
          const q = pt(u, v);
          return pointInPoly(q[0], q[1], out) && !pointInPoly(q[0], q[1], inn) && distToPoly(q[0], q[1], inn) > r;
        };
      const nt = Math.floor((L - 4) / 7);
      for (let k = 0; k <= nt; k++) {
        const u = nt ? 2 + ((L - 4) * k) / nt : L / 2,
          ht = hash2(u * 1.7 + e.P[0], e.P[1] * 0.9 + k);
        if (L < 4 || ht > 0.7 || !ok(u, vm, 1.4)) continue;
        if (ht < 0.42) vCypress(pt, u, vm, y + 0.05, 0.55 + 0.2 * hash2(ht, 3.3));
        else vTree(pt, u, vm, y + 0.05, 0.6);
      }
      for (let u = 1.5; u < L - 1; u += 3.1)
        if (hash2(u * 1.3 + e.P[1], h * 17) < 0.35 && ok(u, T - 0.7, 0.3))
          rfPut(RO.pot, pt, u, T - 0.7, y, 1, 0.9 + 0.3 * hash2(u, sd), 1, null);
      if (L > 12 && T >= 5.4 && h > 0.86 && ok(L / 2 - 3, T - 0.5, 0.2) && ok(L / 2 + 3, T - 0.5, 0.2))
        vPergola(pt, L / 2 - 3, L / 2 + 3, T - 3, T - 0.5, y);
    }
  };
  const steppedHill = (b, yF, y0, pole, rb) => {
    const log = W3.hillLog,
      F = b.floors,
      fail = why => {
        if (log) log.push({ floors: F, built: 0, why, r: +pole.r.toFixed(1) });
        return false;
      };
    if (GROUND_OVR !== null || HEIGHT_CAP !== null) return fail('mega');
    if (b.holes.length) return fail('hole');
    const P0 = hillCCW(simplifyClosed(b.outer, 1.0));
    if (P0.length < 3) return fail('shape');
    let nT = Math.min(Math.floor((F - 3) / HILL.per), Math.floor((pole.r - HILL.core) / HILL.T0));
    if (nT < 2) return fail('narrow');
    /* the tiers: each one the tier below moved in by one terrace (mitred; traced from the distance field where the
       mitre fails on an awkward shape or comes out narrower than 85% of the terrace anywhere along the edge below).
       The terrace depth is as broad as the block allows, up to 7.5 m. */
    const narrowest = (p, q) => {
      let m = Infinity;
      for (const e of hillEdges(p))
        for (let u = 0; u <= e.L + 0.01; u += Math.max(0.5, e.L / Math.ceil(e.L))) {
          const r = e.pt(u, 0);
          m = Math.min(m, distToPoly(r[0], r[1], q));
        }
      return m;
    };
    const tiersFor = T => {
      const ps = [P0],
        dT = [];
      for (let k = 1; k <= nT; k++) {
        const prev = ps[k - 1],
          good = q =>
            q && Math.abs(polyArea(q)) >= 40 && hillNested(q, prev, T * 0.6) && narrowest(prev, q) >= T * 0.85;
        let q = hillCCW(insetPoly(prev, T));
        if (!good(q)) {
          const lp = fieldLoops(polyField(prev), T + 0.7, 30)[0]; // a little further: the 2 m grid rounds inward
          q = lp ? hillCCW(simplifyClosed(lp, 0.6)) : null;
          if (!good(q)) break;
        }
        ps.push(q);
        dT.push(narrowest(prev, q));
      }
      ps.dT = dT;
      return ps;
    };
    const Tw = clamp((pole.r - HILL.core) / nT, HILL.T0, HILL.T1);
    let T = Tw,
      polys = tiersFor(T);
    if (polys.length < nT + 1 && Tw > HILL.T0) {
      const p2 = tiersFor(HILL.T0);
      if (p2.length > polys.length) {
        polys = p2;
        T = HILL.T0;
      }
    }
    nT = polys.length - 1;
    if (nT < 2) return fail('inset');
    const base = Math.min(HILL.baseMax, F - HILL.per * nT),
      Fb = base + HILL.per * nT,
      FH = 3.3,
      GF = 4.8,
      yG = yF + GF,
      yBase = yG + (base - 1) * FH,
      seed = (b.seed * 9973) | 0,
      o = { rome: 'step', romeBase: rb, FH, GF, step: 3.5 },
      pos = [pole.x, pole.y];
    // the walls of the tiers and the top: one family across the block (the same drift over the map as the lots)
    const h0 = hash2(pole.x * 0.37, pole.y * 0.53 + seed),
      atB = romeAttr(h0, false, hash2(h0 * 7919, seed + 3), hash2(h0 * 104729, seed + 11), Fb, seed, o, pos),
      atB2 = romeAttr(hash2(h0, 5.5), false, hash2(h0, 6.6), hash2(h0, 7.7), Fb, seed, o, pos),
      tierKey = k => (k === nT ? atB.top : k % 2 ? atB.tier : atB2.tier);
    /* ---- the base: an arcade on the street line, the base floors over it, cut into shop fronts of about 16 m, each
       with its own wall, arcade paint, neon band and signs, as the lots of today's stepped insula ---- */
    const pool = TRADE_BY.m;
    solid(P0, y0, yBase);
    for (const e of hillEdges(P0)) {
      const { pt, L } = e;
      if (L < 4) {
        wall('plinth', e.P, e.Q, y0, yF, yF);
        wall(atB.wall, e.P, e.Q, yF, yBase, yF);
        continue;
      }
      const o0 = pt(0, 0),
        o1 = pt(0, -1),
        t1 = pt(1, 0),
        nOut = [o1[0] - o0[0], o1[1] - o0[1]],
        tU = [t1[0] - o0[0], t1[1] - o0[1]],
        rx0 = hillReflex(P0, e.i),
        rx1 = hillReflex(P0, (e.i + 1) % P0.length),
        nS = Math.max(1, Math.round(L / HILL.seg));
      for (let s = 0; s < nS; s++) {
        const u0 = (L * s) / nS,
          u1 = (L * (s + 1)) / nS,
          len = u1 - u0,
          F0 = pt(u0, 0),
          F1 = pt(u1, 0),
          M = pt((u0 + u1) / 2, 0),
          h = hash2(M[0] * 0.913 + seed, M[1] * 0.577),
          at = romeAttr(h, false, hash2(h * 7919, seed + 3), hash2(h * 104729, seed + 11), Fb, seed, o, M),
          gKey = at.ground === 'thermG' && len < 6 ? 'tabG' : at.ground;
        wall('plinth', F0, F1, y0, yF, yF);
        wall(gKey, F0, F1, yF, yG, yF);
        wall(at.wall, F0, F1, yG, yBase, yG);
        const nb = Math.max(1, Math.round(len / 3.6)),
          bw = len / nb;
        door(nb % 2 ? F0 : pt(u0 + bw, 0), F1, nOut, yF, 2.2, 3.3, 'arcDoor', 0);
        for (const [y, d] of [
          [yG, 0.35],
          [yBase, 0.5]
        ]) {
          const C0 = pt(u0, -d),
            C1 = pt(u1, -d);
          wall('marble', C0, C1, y - 0.3, y + 0.3, 0);
          flat('travRoof', [F0, F1, C1, C0], y + 0.3);
          flat('travRoof', [F0, F1, C1, C0], y - 0.3);
        }
        reliefBase(pt, u0, u1, at, o, yF, yG, yBase);
        const nP = gKey === 'thermG' ? Math.max(1, Math.round(len / BAY.thermG)) : nb;
        for (let k = 1; k < nP; k++) {
          const u = u0 + (k * len) / nP;
          box('marble', pt, u - 0.34, u + 0.34, -0.32, 0, yF + 0.25, (rfOn(o) ? yG : yBase) - 0.3, 'travRoof');
        }
        // trade signs on the first base floor (as romeLot)
        for (let k = 0; k < nb; k++) {
          const hf = hash2(u0 * 7.3 + k * 1.9 + F0[0], F0[1] * 2.1 + k),
            uc = u0 + (k + 0.5) * bw,
            hw = Math.min(bw - 0.9, 2.7) / 2;
          if (hf < 0.18 || hw < 0.6 || yBase - yG < 1.6) continue;
          decal(
            'trades',
            pt,
            uc - hw,
            uc + hw,
            -0.06,
            yG + 0.5,
            yG + 0.5 + hw,
            0,
            R2SIGNS.cell('trades', pool[(hf * pool.length) | 0])
          );
        }
        // the portico over the pavement, short of a re-entrant corner so two porticos do not cross
        const pv = -2.3,
          yb2 = yG - 0.55,
          p0 = s === 0 && rx0 ? u0 + 2.6 : u0,
          p1 = s === nS - 1 && rx1 ? u1 - 2.6 : u1,
          hv = hash2(F0[0] * 0.37 + u0, F0[1] * 0.91);
        if (p1 - p0 > 4) {
          const nc = Math.max(1, Math.round((p1 - p0) / 3.6)),
            cw = (p1 - p0) / nc;
          for (let k = 0; k <= nc; k++) column(pt, clamp(p0 + k * cw, p0 + 0.45, p1 - 0.45), pv + 0.4, yF, yb2, 0.27);
          wall('marble', pt(p0, pv), pt(p1, pv), yb2, yG + 0.3, 0);
          wall('marble', pt(p0, pv), pt(p0, 0), yb2, yG + 0.3, 0);
          wall('marble', pt(p1, 0), pt(p1, pv), yb2, yG + 0.3, 0);
          flat('loggiaDark', [pt(p0, pv), pt(p1, pv), pt(p1, 0), pt(p0, 0)], yb2);
          flat('tile', [pt(p0 - 0.1, pv - 0.25), pt(p1 + 0.1, pv - 0.25), pt(p1, 0), pt(p0, 0)], yG + 0.32);
          if (hv < 0.6)
            wall('vine', pt(p0 + 0.2, pv - 0.06), pt(p1 - 0.2, pv - 0.06), yG + 0.3 - 3.3, yG + 0.3, yG + 0.3 - 3.3);
          if (hv > 0.7)
            for (let k = 0; k < nc; k++) {
              const u = p0 + (k + 0.5) * cw;
              box('pot', pt, u - 0.3, u + 0.3, pv + 0.2, pv + 0.8, yG + 0.32, yG + 0.82, k % 2 ? 'flowerR' : 'flowerP');
            }
        }
        // a blade sign standing out past the portico (the stepped share, as romeLot)
        if (len > 5 && hash2(u1 * 1.7 + F0[1], F0[0] * 0.3) < 0.45) {
          const ti = pool[(hash2(F0[0] * 9.1, u0 * 3.3) * pool.length) | 0],
            us = u0 + 0.7,
            ys0 = yG + 1.4,
            ys1 = ys0 + Math.min(5.2, yBase - yG - 0.5),
            sv0 = -2.7,
            sv1 = sv0 - 1.3,
            A = pt(us, sv0),
            B2 = pt(us, sv1),
            A2 = pt(us + 0.14, sv0),
            B3 = pt(us + 0.14, sv1),
            [c0, c1, c2, c3] = R2SIGNS.cell('blades', ti);
          if (ys1 > ys0 + 2) {
            quad('W:blades', P3(A, ys0), P3(B2, ys0), P3(B2, ys1), P3(A, ys1), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
            quad(
              'W:blades',
              P3(B3, ys0),
              P3(A2, ys0),
              P3(A2, ys1),
              P3(B3, ys1),
              [c2, c1],
              [c0, c1],
              [c0, c3],
              [c2, c3]
            );
            wall('metal', B2, B3, ys0, ys1, ys0);
            flat('grey', [A, B2, B3, A2], ys1);
            flat('grey', [A, B2, B3, A2], ys0);
            box('metal', pt, us - 0.06, us + 0.2, sv0 + 0.2, sv0 + 2.38, ys1 - 0.4, ys1 - 0.2, null);
          }
        }
        if (at.band) neonQuad(at.band, pt(u0 + 0.4, -0.37), pt(u1 - 0.4, -0.37), yG - 0.62, yG - 0.42);
        W3.ranch.push({ c: M, n: nOut, t: tU, w: len, yF, yG, top: yBase, kind: 'step' });
      }
    }
    /* ---- the tiers: three floors each, a cornice at the top, the relief of today's terraces while low enough ---- */
    for (let k = 1; k <= nT; k++) {
      const p = polys[k],
        yb = yBase + (k - 1) * HILL.per * FH,
        yt = yb + HILL.per * FH,
        key = tierKey(k);
      for (const e of hillEdges(p)) {
        const { pt, L } = e;
        wall(key, e.P, e.Q, yb, yt, yb);
        if (L < 2) continue;
        reliefTier(pt, key, 0, L, 0, yb, yt, e.P[0] * 1.3 + e.P[1] * 0.7 + k, o, -1, L > 7);
        const C0 = pt(0, -0.45),
          C1 = pt(L, -0.45);
        wall('marble', C0, C1, yt - 0.55, yt, 0);
        flat('travRoof', [e.P, e.Q, C1, C0], yt);
        flat('travRoof', [e.P, e.Q, C1, C0], yt - 0.55);
      }
      solid(p, yb, yt);
      hillTerrace(polys[k - 1], p, yb, T, seed + k);
    }
    // the top: a garden behind the balustrade, a pavilion with a hipped roof or a pergola at its middle
    const top = polys[nT],
      yTop = yBase + nT * HILL.per * FH,
      tp = polePoint(top, null);
    hillTerrace(top, null, yTop, T, seed + 99);
    const ht = hash2(tp.x * 0.31 + seed, tp.y * 0.47),
      ang = Math.atan2(top[1][1] - top[0][1], top[1][0] - top[0][0]),
      f = frame(tp.x, tp.y, ang);
    if (tp.r > 6) {
      if (ht < 0.55) {
        const w = Math.min(4, tp.r - 2.5),
          d = Math.min(3, tp.r - 3);
        box(pick(['ochreR', 'terraR', 'travR'], ht * 7), f, -w, w, -d, d, yTop, yTop + 3.1, 'tile');
        hipRoof(f, -w - 0.3, w + 0.3, -d - 0.3, d + 0.3, yTop + 3.1, 0.45);
        rfPut(RO.chim, f, w - 0.8, d - 0.8, yTop + 2.5, 1, 0.9, 1, null);
        door(f(-1, -d - 0.02), f(1, -d - 0.02), [f(0, -1)[0] - tp.x, f(0, -1)[1] - tp.y], yTop, 1.2, 2.2, 'arcDoor', 0);
        solid([f(-w, -d), f(w, -d), f(w, d), f(-w, d)], yTop, yTop + 3.1);
      } else vPergola(f, -3, 3, -1.8, 1.8, yTop);
    }
    if (log)
      log.push({
        floors: F,
        built: Fb,
        tiers: nT,
        base,
        T: +T.toFixed(2),
        minT: +Math.min(...polys.dT).toFixed(2),
        r: +pole.r.toFixed(1)
      });
    return true;
  };
