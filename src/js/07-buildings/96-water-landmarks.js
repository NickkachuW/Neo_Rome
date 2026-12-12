  /* ================= the two villa showpieces, placed by hand (zoning items 28 and 29) =================
     islandVilla (MARKS_R 'island'): after the Maritime Theatre at Hadrian's villa. A round brick wall about 57 m
     across, frescoed inside behind a ring portico with a verdigris roof; within it a ring of water, and on the round
     island two little bridges lead to a villa: a colonnade round it, eight small rooms with marble floors, and a garden
     court with a fountain under a low glass dome on bronze ribs.
     canalGarden (MARKS_R 'canal'): after the Canopus. A long pool (16 by 65 m) on a 45 by 90 m terrace, colonnades down
     both sides whose columns carry flat beams and arches in turn, a statue under every arch looking at the water,
     hedged beds and cypresses beside them, and at the far end a brick exedra with a verdigris half dome over four
     statues in dark niches and a cascade into a basin.
     Both stand on a stone podium whose top is just above the highest ground under it (a low step on flat ground, a
     plinth on a slope), with a stair down to the ground at the front; the front (the gate, the open end of the pool)
     is toward -v, which faces the way you drag. Villa light level 0/0/0: no neon, signs or cables; warm lamps, lit
     glass and the soft wall glows of the street details (sdGlow, drawn by streetFlush). Everything is a function of
     the mark's position and angle, nothing random. */
  const WL = { n: { island: 0, canal: 0 } };
  W3.waterMarkLog = WL.n;
  const WL_FIG = 0.6; // statue scale: about 2.4 m, a little over life size (the bodies are about 4 m at 1)
  // lowest and highest ground under a set of frame points
  const wlGround = (pt, pts) => {
    let lo = Infinity,
      hi = -Infinity;
    for (const [u, v] of pts) {
      const q = pt(u, v),
        h = Math.max(hAt(q[0], q[1]), SHORE);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    return [lo, hi];
  };
  // n + 1 map points on an arc from a0 to a1 (frame angles), radius R round (uc, vc)
  const wlArc = (pt, uc, vc, R, n, a0, a1) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      o.push(pt(uc + Math.cos(a) * R, vc + Math.sin(a) * R));
    }
    return o;
  };
  const wlCirc = (pt, R, n) => wlArc(pt, 0, 0, R, n, 0, 2 * Math.PI).slice(0, n);
  const wlRect = (pt, u0, u1, v0, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
  // upright faces along a run of map points
  const wlBand = (key, pts, y0, y1) => {
    let s = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      quad('W:' + key, P3(a, y0), P3(b, y0), P3(b, y1), P3(a, y1), [s, 0], [s + l, 0], [s + l, y1 - y0], [s, y1 - y0]);
      s += l;
    }
  };
  const wlLoop = pts => pts.concat([pts[0]]);
  // a flat ring (or a sector of one) between radii r0 and r1
  const wlAnnulus = (key, pt, uc, vc, r0, r1, y, n, a0, a1) => {
    a0 = a0 || 0;
    a1 = a1 === undefined ? 2 * Math.PI : a1;
    const A = wlArc(pt, uc, vc, r0, n, a0, a1),
      Bq = wlArc(pt, uc, vc, r1, n, a0, a1);
    for (let i = 0; i < n; i++) flat(key, [A[i], Bq[i], Bq[i + 1], A[i + 1]], y);
  };
  // a frame at map point q whose -v faces the map direction (dx, dz): for statues, lamps and niches
  const wlFacing = (q, dx, dz) => frame(q[0], q[1], Math.atan2(dx, -dz));
  // a small bronze wall lamp with a warm flame and its glow on the wall, at map point q facing (dx, dz)
  const wlLamp = (q, dx, dz, y) => {
    const F = wlFacing(q, dx, dz);
    box('bronzeP', F, -0.07, 0.07, -0.32, 0, y - 0.1, y + 0.04, null);
    box('sdFlame', F, -0.04, 0.04, -0.3, -0.22, y + 0.04, y + 0.2, null);
    sdGlow(F, 0, -0.03, y + 0.1, 1.4);
  };
  // a lamp on a bronze post, its glow facing (dx, dz)
  const wlPostLamp = (q, dx, dz, y) => {
    const F = wlFacing(q, dx, dz);
    box('bronzeP', F, -0.08, 0.08, -0.08, 0.08, y, y + 2.3, null);
    box('bronzeP', F, -0.2, 0.2, -0.2, 0.2, y + 2.3, y + 2.4, 'bronzeR');
    box('sdFlame', F, -0.07, 0.07, -0.07, 0.07, y + 2.4, y + 2.62, null);
    sdGlow(F, 0, -0.25, y + 2.5, 1.5);
    solid(wlRect(F, -0.12, 0.12, -0.12, 0.12), y, y + 2.4);
  };
  // stone steps from the podium edge v = vEdge down the front (-v) to the ground there
  const wlStair = (pt, u0, u1, vEdge, yTop) => {
    const f = pt((u0 + u1) / 2, vEdge - 4),
      yG = Math.max(hAt(f[0], f[1]), SHORE),
      dh = yTop - yG;
    if (dh < 0.45) return;
    const n = Math.min(20, Math.ceil(dh / 0.3)),
      rise = dh / n;
    for (let i = 0; i < n; i++) {
      const top = yTop - (i + 1) * rise,
        vb = vEdge - i * 0.42,
        va = vb - 0.42;
      box('blockStone', pt, u0, u1, va, vb, yG - 0.8, top, 'travRoof');
      solid(wlRect(pt, u0, u1, va, vb), yG - 0.8, top);
    }
  };
  /* a round wall of n segments (centre radius R, thickness t) from y0 to y1, segment 0 centred on frame angle aC.
     open(i) → 0 closed, 1 a doorway dw wide (lintel from yL), 2 a window dw wide (sill 1 m, glass to yL) */
  const wlRingWall = (pt, R, t, y0, y1, n, aC, keyO, keyI, open, dw, yL) => {
    const st = (2 * Math.PI) / n,
      ro = R + t / 2,
      ri = R - t / 2,
      c = pt(0, 0),
      P = (r, a) => pt(r * Math.cos(a), r * Math.sin(a));
    const piece = (aa, ab, parts) => {
      const O0 = P(ro, aa),
        O1 = P(ro, ab),
        I0 = P(ri, aa),
        I1 = P(ri, ab),
        far = P(2 * R + 4, (aa + ab) / 2);
      for (const [ya, yb] of parts) {
        wall(keyO, O0, O1, ya, yb, y0, c);
        wall(keyI, I0, I1, ya, yb, y0, far);
      }
      flat('travRoof', [O0, O1, I1, I0], y1);
      return [O0, O1, I1, I0];
    };
    for (let i = 0; i < n; i++) {
      const aa = aC + (i - 0.5) * st,
        ab = aa + st,
        kind = open ? open(i) : 0;
      if (!kind) {
        solid(piece(aa, ab, [[y0, y1]]), y0, y1);
        continue;
      }
      const half = Math.min(0.48 * st, dw / 2 / R),
        aL = aa + st / 2 - half,
        aR = aa + st / 2 + half;
      solid(piece(aa, aL, [[y0, y1]]), y0, y1);
      solid(piece(aR, ab, [[y0, y1]]), y0, y1);
      const q = piece(
        aL,
        aR,
        kind === 1
          ? [[yL, y1]]
          : [
              [y0, y0 + 1],
              [yL, y1]
            ]
      );
      solid(q, kind === 1 ? yL : y0, y1);
      // the reveals, and in a window the glass
      for (const a of [aL, aR]) wall(keyI, P(ro, a), P(ri, a), kind === 1 ? y0 : y0 + 1, yL, y0);
      if (kind === 2) wall('vGlassW', P(R, aL), P(R, aR), y0 + 1, yL, y0, c);
    }
  };

  /* ----- 28: the island villa ----- */
  const islandVilla = (mk, pt) => {
    const RP = 28.6, // podium
      RW = 27, // outer wall (centre line)
      RC = 23.2, // portico columns
      RM = 22.6, // outer edge of the water
      RI = 13.6, // the island
      RV = 12.9, // the villa's colonnade
      RH = 9.6, // the villa's outer wall
      RT = 4.8, // the court wall
      samp = [[0, 0]];
    for (const r of [9, 18, RP])
      for (let k = 0; k < 16; k++) samp.push([r * Math.cos(k * 0.3927), r * Math.sin(k * 0.3927)]);
    const [gLo, gHi] = wlGround(pt, samp),
      yP = gHi + 0.4,
      yB = gLo - 1.5,
      yI = yP + 0.3,
      FRONT = -Math.PI / 2,
      dirAt = a => {
        const o = pt(0, 0),
          e = pt(Math.cos(a), Math.sin(a));
        return [e[0] - o[0], e[1] - o[1]];
      },
      P = (r, a) => pt(r * Math.cos(a), r * Math.sin(a));
    // the podium, its top under the portico, the water and its stone edges
    wlBand('blockStone', wlLoop(wlCirc(pt, RP, 48)), yB, yP - 0.3);
    wlBand('marble', wlLoop(wlCirc(pt, RP + 0.15, 48)), yP - 0.3, yP);
    wlAnnulus('travRoof', pt, 0, 0, RM + 0.5, RP + 0.15, yP, 48);
    wlAnnulus('marble', pt, 0, 0, RM, RM + 0.5, yP, 48);
    solid(wlCirc(pt, RP, 48), yB, yP, [wlCirc(pt, RM, 48)]);
    wlAnnulus('waterR', pt, 0, 0, RI, RM, yP - 0.35, 48);
    wlBand('marble', wlLoop(wlCirc(pt, RM, 48)), yP - 1.2, yP);
    wlBand('marble', wlLoop(wlCirc(pt, RI, 40)), yP - 1.2, yI);
    solid(wlCirc(pt, RM, 48), yB, yP - 1.0, [wlCirc(pt, RI, 40)]); // you can wade in it
    solid(wlCirc(pt, RI, 40), yB, yI);
    // the round wall: brick outside, fresco inside, one gate at the front; a cornice and a bronze conduit along the top
    wlRingWall(pt, RW, 0.9, yP, yP + 7.2, 56, FRONT, 'bathBrick', 'vFresco', i => (i === 0 ? 1 : 0), 3.0, yP + 3.8);
    wlBand('marble', wlLoop(wlCirc(pt, RW + 0.6, 56)), yP + 6.9, yP + 7.45);
    wlAnnulus('travRoof', pt, 0, 0, RW - 0.45, RW + 0.6, yP + 7.45, 56);
    wlBand('bronzeP', wlLoop(wlCirc(pt, RW + 0.5, 56)), yP + 6.2, yP + 6.42);
    // the gate: two marble piers and a verdigris canopy, a lamp either side
    for (const s of [-1, 1]) {
      box('marble', pt, s < 0 ? -2.5 : 1.6, s < 0 ? -1.6 : 2.5, -(RW + 1.3), -(RW + 0.4), yP, yP + 4.3, 'travRoof');
      solid(wlRect(pt, s < 0 ? -2.5 : 1.6, s < 0 ? -1.6 : 2.5, -(RW + 1.3), -(RW + 0.4)), yP, yP + 4.3);
      const a = FRONT + s * 0.115,
        d = dirAt(a);
      wlLamp(P(RW + 0.46, a), d[0], d[1], yP + 3.0);
    }
    box('marble', pt, -2.8, 2.8, -(RW + 1.5), -(RW + 0.4), yP + 4.3, yP + 4.9, 'patina');
    wlStair(pt, -3.2, 3.2, -RP, yP);
    // the ring portico: columns, an entablature, a verdigris roof back to the wall; lamps on the frescoed wall
    for (let k = 0; k < 44; k++) {
      const a = FRONT + ((k + 0.5) / 44) * 2 * Math.PI;
      column(pt, RC * Math.cos(a), RC * Math.sin(a), yP, yP + 5.4, 0.3);
    }
    wlBand('marble', wlLoop(wlCirc(pt, RC + 0.45, 64)), yP + 5.4, yP + 6.25);
    wlBand('marble', wlLoop(wlCirc(pt, RC - 0.45, 64)), yP + 5.4, yP + 6.25);
    wlAnnulus('marble', pt, 0, 0, RC - 0.45, RC + 0.45, yP + 5.4, 64);
    wlAnnulus('patina', pt, 0, 0, RC - 0.45, RW - 0.45, yP + 6.25, 64);
    for (let k = 0; k < 8; k++) {
      const a = FRONT + ((k + 0.5) / 8) * 2 * Math.PI,
        d = dirAt(a);
      wlLamp(P(RW - 0.46, a), -d[0], -d[1], yP + 3.2);
    }
    // two little bridges over the water, front and back, with bronze rails you cannot step over (their solid reaches
    // a little above the handrail, as the walk needs)
    for (const s of [-1, 1]) {
      const va = s < 0 ? -(RM + 0.4) : RI - 0.4,
        vb = s < 0 ? -(RI - 0.4) : RM + 0.4;
      box('marble', pt, -1.6, 1.6, va, vb, yP - 0.2, yP + 0.3, 'travRoof');
      solid(wlRect(pt, -1.6, 1.6, va, vb), yP - 0.2, yP + 0.3);
      for (const u of [-1.5, 1.5]) {
        solid(wlRect(pt, u - 0.1, u + 0.1, va, vb), yP + 0.3, yP + 1.75);
        box('bronzeP', pt, u - 0.05, u + 0.05, va, vb, yP + 1.2, yP + 1.3, 'bronzeR');
        for (let v = va + 0.3; v < vb; v += 2.2)
          box('bronzeP', pt, u - 0.05, u + 0.05, v - 0.05, v + 0.05, yP + 0.3, yP + 1.2, null);
      }
    }
    // the island: a walk round it, the villa's colonnade, entablature and verdigris roof
    wlAnnulus('travRoof', pt, 0, 0, RH - 0.3, RI, yI, 40);
    for (let k = 0; k < 20; k++) {
      const a = FRONT + ((k + 0.5) / 20) * 2 * Math.PI;
      column(pt, RV * Math.cos(a), RV * Math.sin(a), yI, yI + 4.3, 0.26);
    }
    wlBand('marble', wlLoop(wlCirc(pt, RV + 0.38, 40)), yI + 4.3, yI + 5.3);
    wlBand('marble', wlLoop(wlCirc(pt, RV - 0.38, 40)), yI + 4.3, yI + 5.0);
    wlAnnulus('marble', pt, 0, 0, RV - 0.38, RV + 0.38, yI + 4.3, 40);
    wlAnnulus('patina', pt, 0, 0, RT + 0.25, RV + 0.38, yI + 5.0, 40);
    // the villa: an outer wall with tall windows and two doors (toward the bridges), eight small rooms between radial
    // walls, a court wall with a door into every room
    wlRingWall(
      pt,
      RH,
      0.6,
      yI,
      yI + 5.0,
      24,
      FRONT,
      'marble',
      'vFresco',
      i => (i === 0 || i === 12 ? 1 : 2),
      1.5,
      yI + 3.0
    );
    wlRingWall(pt, RT, 0.5, yI, yI + 5.0, 8, FRONT, 'vFresco', 'marble', () => 1, 1.6, yI + 2.9);
    wlAnnulus('bathFloor', pt, 0, 0, RT + 0.25, RH - 0.3, yI, 40);
    for (let k = 0; k < 8; k++) {
      const a = FRONT + ((k + 0.5) / 8) * 2 * Math.PI,
        F = frame(mk.x, mk.y, mk.a + a);
      for (const [r0, r1] of [
        [RT + 0.25, 6.4],
        [7.9, RH - 0.3]
      ]) {
        box('vFresco', F, r0, r1, -0.15, 0.15, yI, yI + 5.0, 'travRoof');
        solid(wlRect(F, r0, r1, -0.15, 0.15), yI, yI + 5.0);
      }
      box('vFresco', F, 6.4, 7.9, -0.15, 0.15, yI + 2.8, yI + 5.0, null);
      // a lamp in every room, on the court wall beside its door
      const al = FRONT + (k / 8) * 2 * Math.PI + 0.3,
        d = dirAt(al);
      wlLamp(P(RT + 0.26, al), d[0], d[1], yI + 2.2);
    }
    // the garden court: lawn, a fountain with a bronze figure, the glass dome on bronze ribs over it
    wlAnnulus('garden', pt, 0, 0, 0, RT - 0.25, yI + 0.04, 24);
    wlBand('marble', wlLoop(wlCirc(pt, 1.3, 16)), yI, yI + 0.55);
    wlAnnulus('marble', pt, 0, 0, 1.1, 1.3, yI + 0.55, 16);
    flat('waterR', wlCirc(pt, 1.1, 16), yI + 0.45);
    solid(wlCirc(pt, 1.3, 16), yI, yI + 0.55);
    box('marble', pt, -0.35, 0.35, -0.35, 0.35, yI + 0.45, yI + 1.15, 'travRoof');
    statue(pt, 0, 0, yI + 1.15, WL_FIG * 0.6, 'bronzeP', { kind: 'venus' });
    const RD = RT + 0.2,
      yD = yI + 5.0,
      PHI = [0, 0.35, 0.7, 1.05, 1.35, 1.54];
    domeAt(pt, 0, 0, RD, yD, 'vGlassW', 'vGlassRoof');
    wlBand('bronzeP', wlLoop(wlCirc(pt, RD + 0.25, 24)), yD, yD + 0.35);
    wlAnnulus('bronzeR', pt, 0, 0, RD - 0.1, RD + 0.25, yD + 0.35, 24);
    for (let k = 0; k < 8; k++) {
      const a = FRONT + (k / 8) * 2 * Math.PI,
        ca = Math.cos(a),
        sa = Math.sin(a);
      for (let j = 0; j < PHI.length - 1; j++) {
        const R0 = RD * Math.cos(PHI[j]) + 0.14,
          R1 = RD * Math.cos(PHI[j + 1]) + 0.14,
          y0 = yD + RD * Math.sin(PHI[j]),
          y1 = yD + RD * Math.sin(PHI[j + 1]),
          w = 0.09;
        quad(
          'W:bronzeP',
          P3(pt(R0 * ca - w * sa, R0 * sa + w * ca), y0),
          P3(pt(R0 * ca + w * sa, R0 * sa - w * ca), y0),
          P3(pt(R1 * ca + w * sa, R1 * sa - w * ca), y1),
          P3(pt(R1 * ca - w * sa, R1 * sa + w * ca), y1),
          Z2,
          Z2,
          Z2,
          Z2
        );
      }
    }
    box('bronzeP', pt, -0.12, 0.12, -0.12, 0.12, yD + RD - 0.1, yD + RD + 0.7, 'bronzeR');
    WL.n.island++;
  };

  /* ----- 29: the canal garden ----- */
  const canalGarden = (mk, pt) => {
    const UW = 22.5, // half width of the terrace
      VF = -45, // front edge
      VB = 45, // back edge
      PU = 8, // half width of the pool
      PV0 = -38, // pool, front end
      PV1 = 27, // pool, far end
      CU = 9.1, // the colonnades
      EC = 31.5, // centre of the exedra
      ER = 8, // its inner radius
      ET = 1.2, // its wall
      samp = [];
    for (let u = -UW; u <= UW + 0.1; u += 7.5) for (let v = VF; v <= VB + 0.1; v += 9) samp.push([u, v]);
    const [gLo, gHi] = wlGround(pt, samp),
      yP = gHi + 0.4,
      yB = gLo - 1.5,
      yC = yP + 5.6,
      toward = (q, du, dv) => {
        const e = pt(du, dv),
          o = pt(0, 0);
        return wlFacing(q, e[0] - o[0], e[1] - o[1]);
      };
    // the terrace, its top and the pool
    box('blockStone', pt, -UW, UW, VF, VB, yB, yP - 0.3, null);
    box('marble', pt, -UW - 0.15, UW + 0.15, VF - 0.15, VB + 0.15, yP - 0.3, yP, null);
    solid(wlRect(pt, -UW, UW, VF, VB), yB, yP, [wlRect(pt, -PU, PU, PV0, PV1)]);
    solid(wlRect(pt, -PU, PU, PV0, PV1), yB, yP - 1.0); // you can wade in it
    flat('waterR', wlRect(pt, -PU, PU, PV0, PV1), yP - 0.35);
    wlBand('marble', wlLoop(wlRect(pt, -PU, PU, PV0, PV1)), yP - 1.2, yP);
    const C = 0.5;
    for (const r of [
      [-PU - C, PU + C, PV0 - C, PV0],
      [-PU - C, PU + C, PV1, PV1 + C],
      [-PU - C, -PU, PV0, PV1],
      [PU, PU + C, PV0, PV1]
    ])
      flat('marble', wlRect(pt, ...r), yP);
    flat('travRoof', wlRect(pt, -UW - 0.15, UW + 0.15, VF - 0.15, PV0 - C), yP);
    flat('travRoof', wlRect(pt, -UW - 0.15, UW + 0.15, PV1 + C, VB + 0.15), yP);
    // beside the colonnades: a paved walk, then gravel, four hedged beds and a row of cypresses along the edge
    const G0 = PV0 - C,
      G1 = PV1 + C,
      BL = (G1 - G0 - 5 * 1.6) / 4;
    for (const s of [-1, 1]) {
      const U = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
      flat('travRoof', wlRect(pt, ...U(PU + C, 12.5), G0, G1), yP);
      flat('gravel', wlRect(pt, ...U(12.5, 14), G0, G1), yP);
      flat('gravel', wlRect(pt, ...U(21, UW + 0.15), G0, G1), yP);
      for (let i = 0; i < 5; i++) {
        const v0 = G0 + i * (BL + 1.6);
        flat('gravel', wlRect(pt, ...U(14, 21), v0, v0 + 1.6), yP);
        if (i === 4) break;
        const va = v0 + 1.6,
          vb = va + BL;
        flat('garden', wlRect(pt, ...U(14, 21), va, vb), yP);
        for (const [a, b, c, d] of [
          [14, 21, va, va + 0.6],
          [14, 21, vb - 0.6, vb],
          [14, 14.6, va + 0.6, vb - 0.6],
          [20.4, 21, va + 0.6, vb - 0.6]
        ])
          box('hedge', pt, ...U(a, b), c, d, yP, yP + 0.8, 'hedgeTop');
        solid(wlRect(pt, ...U(14, 21), va, vb), yP, yP + 0.8);
      }
      for (let k = 0; k < 8; k++) {
        const v = G0 + 4 + k * 8.4,
          q = pt(s * 21.8, v),
          f = frame(q[0], q[1], 0),
          hh = 8 + 3 * hash2(q[0] * 0.37, q[1] * 0.53);
        loft(
          [ring(f, 0, 0, 0.8, 8, yP), ring(f, 0, 0, 1.0, 8, yP + hh * 0.4), ring(f, 0, 0, 0.05, 8, yP + hh)],
          'hedge',
          'hedgeTop',
          yP,
          false
        );
      }
    }
    // the colonnades: columns at the pool's edge carrying flat beams and arches in turn; under every arch a statue on
    // a plinth, looking at the water (marble, every other one bronze); a hanging lamp under every other beam
    const NC = 17,
      SP = (PV1 - PV0 - 2) / (NC - 1);
    for (const s of [-1, 1]) {
      const u = s * CU;
      for (let k = 0; k < NC; k++) {
        const v = PV0 + 1 + k * SP;
        column(pt, u, v, yP, yC, 0.33);
        box('marble', pt, u - 0.45, u + 0.45, v - 0.45, v + 0.45, yC, yC + 0.7, 'travRoof');
      }
      for (let k = 0; k < NC - 1; k++) {
        const va = PV0 + 1 + k * SP + 0.45,
          vb = va + SP - 0.9,
          vm = (va + vb) / 2;
        if (k % 2 === 0) {
          box('marble', pt, u - 0.4, u + 0.4, va, vb, yC, yC + 0.7, 'travRoof');
          if (k % 4 === 0) {
            box('bronzeP', pt, u - 0.03, u + 0.03, vm - 0.03, vm + 0.03, yC - 1.1, yC, null);
            box('sdFlame', pt, u - 0.1, u + 0.1, vm - 0.1, vm + 0.1, yC - 1.35, yC - 1.1, null);
            sdGlow(toward(pt(u, vm), -s, 0), 0, 0, yC - 1.25, 1.2);
          }
          continue;
        }
        const w = vb - va,
          rr = w / 2,
          H = rr + 0.55,
          sh = new THREE.Shape();
        sh.moveTo(0, 0);
        sh.absarc(rr, 0, rr, Math.PI, 0, true);
        sh.lineTo(w, H);
        sh.lineTo(0, H);
        sh.lineTo(0, 0);
        extrudeV(sh, 0.8, (x, z) => pt(u - z, va + x), -0.4, yC, 'marble');
        flat('travRoof', wlRect(pt, u - 0.4, u + 0.4, va, vb), yC + H);
        box('marble', pt, u - 0.45, u + 0.45, vm - 0.5, vm + 0.5, yP, yP + 0.9, 'travRoof');
        solid(wlRect(pt, u - 0.45, u + 0.45, vm - 0.5, vm + 0.5), yP, yP + 0.9);
        statue(toward(pt(u, vm), -s, 0), 0, 0, yP + 0.9, WL_FIG, (k >> 1) % 2 ? 'bronzeP' : 'marble');
      }
    }
    // lamps on posts at the front corners of the pool
    const fd = (() => {
      const e = pt(0, -1),
        o = pt(0, 0);
      return [e[0] - o[0], e[1] - o[1]];
    })();
    for (const s of [-1, 1]) wlPostLamp(pt(s * (PU + 1.6), PV0 - 1.6), fd[0], fd[1], yP);
    // the exedra at the far end: a brick half round, marble inside, a raised floor, four statues in dark niches and a
    // cascade into a basin in the middle one, a marble arch over the opening and a verdigris half dome
    const yE = yP + 7,
      yD = yP + 0.6,
      NE = 12,
      Ai = wlArc(pt, 0, EC, ER, NE, 0, Math.PI),
      Ao = wlArc(pt, 0, EC, ER + ET, NE, 0, Math.PI),
      cE = pt(0, EC);
    for (let i = 0; i < NE; i++) {
      const am = ((i + 0.5) / NE) * Math.PI,
        far = pt(Math.cos(am) * 30, EC + Math.sin(am) * 30);
      wall('bathBrick', Ao[i], Ao[i + 1], yP, yE, yP, cE);
      wall('marble', Ai[i], Ai[i + 1], yP, yE, yP, far);
      flat('travRoof', [Ai[i], Ao[i], Ao[i + 1], Ai[i + 1]], yE);
      solid([Ai[i], Ao[i], Ao[i + 1], Ai[i + 1]], yP, yE);
    }
    for (const s of [-1, 1]) {
      const r = s > 0 ? [ER - 0.2, ER + ET + 0.3] : [-ER - ET - 0.3, -ER + 0.2];
      box('marble', pt, r[0], r[1], EC - 1.0, EC + 0.4, yP, yE, 'travRoof');
      solid(wlRect(pt, r[0], r[1], EC - 1.0, EC + 0.4), yP, yE);
    }
    const dais = wlArc(pt, 0, EC, ER, NE, 0, Math.PI);
    flat('bathFloor', dais, yD);
    wall('marble', pt(-ER, EC), pt(ER, EC), yP, yD, yP);
    solid(dais, yP, yD);
    for (const t of [30, 60, 90, 120, 150]) {
      const a = (t * Math.PI) / 180,
        q = pt(Math.cos(a) * (ER - 0.02), EC + Math.sin(a) * (ER - 0.02)),
        F = toward(q, -Math.cos(a), -Math.sin(a));
      archPanel('loggiaDark', F, -1.0, 1.0, -0.01, yD + 1.0, yD + 4.0);
      sdGlow(F, 0, -0.04, yD + 2.6, 1.7);
      if (t === 90) {
        // the cascade: a bronze mask, a sheet of water, a half-round basin
        box('bronzeP', F, -0.3, 0.3, -0.35, 0, yD + 4.1, yD + 4.7, null);
        quad(
          'W:fall',
          P3(F(-0.7, -0.3), yD + 4.2),
          P3(F(0.7, -0.3), yD + 4.2),
          P3(F(0.7, -0.6), yD + 0.45),
          P3(F(-0.7, -0.6), yD + 0.45),
          Z2,
          Z2,
          Z2,
          Z2
        );
        const bs = wlArc(pt, 0, EC + ER, 2.2, 8, Math.PI, 2 * Math.PI);
        wlBand('marble', bs, yD, yD + 0.55);
        flat('waterR', bs, yD + 0.45);
        solid(bs, yD, yD + 0.55);
        continue;
      }
      box('marble', F, -0.55, 0.55, -1.4, -0.3, yD, yD + 1.0, 'travRoof');
      solid(wlRect(F, -0.55, 0.55, -1.4, -0.3), yD, yD + 1.0);
      statue(F, 0, -0.85, yD + 1.0, WL_FIG * 1.15, 'bronzeP');
    }
    {
      const Ro = ER + ET + 0.1,
        Ri = ER - 0.2,
        sh = new THREE.Shape();
      sh.moveTo(-Ro, 0);
      sh.absarc(0, 0, Ro, Math.PI, 0, true);
      sh.lineTo(Ri, 0);
      sh.absarc(0, 0, Ri, 0, Math.PI, false);
      sh.lineTo(-Ro, 0);
      extrudeV(sh, 0.9, pt, EC - 0.8, yE, 'marble');
    }
    const RD = ER + ET / 2,
      PH = [0, 0.3, 0.6, 0.9, 1.2, 1.42, Math.PI / 2];
    for (let j = 0; j < PH.length - 1; j++)
      for (let i = 0; i < NE; i++) {
        const D = (ph, t) => {
          const a = (t / NE) * Math.PI,
            r = RD * Math.cos(ph);
          return P3(pt(Math.cos(a) * r, EC + Math.sin(a) * r), yE + RD * Math.sin(ph));
        };
        quad('R:patina', D(PH[j], i), D(PH[j], i + 1), D(PH[j + 1], i + 1), D(PH[j + 1], i), Z2, Z2, Z2, Z2);
      }
    // two lamps on posts at the front of the raised floor
    for (const s of [-1, 1]) wlPostLamp(pt(s * (ER - 1.2), EC + 0.8), fd[0], fd[1], yD);
    wlStair(pt, -6, 6, VF - 0.15, yP);
    WL.n.canal++;
  };
  // called from 99-hand-landmarks for the marks 'island' and 'canal'
  const waterMark = (mk, pt) => (mk.t === 'island' ? islandVilla(mk, pt) : canalGarden(mk, pt));
