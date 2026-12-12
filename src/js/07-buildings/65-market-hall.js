  /* ================= The great market hall (zoning items 33 and 37) =================
     One long vaulted nave with a glass ridge, crossed by vaults with great three-part windows in their ends, a tall
     entrance arch in a travertine frame on the front, a low aisle of shops with small domes along both long sides and
     one line of red-orange neon over its arcade. See docs/zoning/items-33-37-the-great-market-hall.jpg.
     Walkable inside (item 37): open bronze doors in the entrance arch and an arched portal in each end of the nave lead
     into a covered market in the manner of the old Roman markets of Constantinople: the nave vault is pierced by the
     cross vaults as true groins, so every crossing is a tall square bay on four great piers; between the crossings
     brick arcades on piers carry the clerestory, with a coffered ceiling over the aisles. Shops line every outer wall
     (painted lit arches, counters, a red-orange neon sign over some, blade signs over others, one conduit), stalls with
     red awnings stand in two rows down the nave with the central aisle free, and bronze ring lamps hang from the vaults.
     Galleries (answers after wave 3): the aisles rise to 11 m with a second storey of shops on a gallery floor at 5.5 m
     along both long sides, carried across the cross vaults (and over the entrance doors) on stone beams; the arcades are
     two-storeyed, with a bronze balustrade on a marble sill in every upper arch; one straight stair per side runs up in
     the aisle against the arcade, towards the middle of the hall. Outside, a row of arched windows over the shop
     arcade. Every balustrade's solid stands 1.8 m so it cannot be stepped over; the stairwell is a hole in the floor.
     Light rule (item 63, Market 2/1/2): neon over about 4 in 10 shops (upstairs too), one conduit per upstairs wall,
     blade signs on some shops.

     marketHall(x, y, ang, size, length)
       x, y    the middle of the footprint on the map
       ang     the direction of the nave (u); the front with the entrance faces -v, v = (-sin ang, cos ang)
       size    'full': about 62 by 26 m with three cross vaults; 'short': one cross vault (the entrance), 34 m long
       length  optional nave length in metres, overriding the size's own (the cross vaults keep their spacing)
     returns { pt, yF, L, poly, door }: its frame pt(u, v), floor level, length, footprint (with the entrance
     frontispiece, 1.5 m in front of the aisle), and the middle of the entrance doors. Used by the Market quarter
     (64-market.js) and placed by hand as the landmarks 'mhall' and 'mhallS' (99-hand-landmarks.js). Its floor clears the
     highest ground under it; steps run down from every door as far as the slope needs. W3.mhalls lists each hall (floor,
     gallery level, and each stair's foot and head in the hall's frame). */
  const MHALL = {
    W: 26,
    nave: 8,
    aisle: 5,
    rN: 8,
    rA: 6,
    armW: 6,
    yS: 14.4,
    yA: 11,
    yU: 5.5,
    yP: 6.4,
    full: 62,
    short: 34,
    T: 0.3,
    dw: 2.6
  };
  const marketHall = (x, y, ang, size, length) => {
    const short = size === 'short',
      Lh = length || (short ? MHALL.short : MHALL.full),
      H = Lh / 2,
      hw = MHALL.W / 2,
      nv = MHALL.nave,
      aw = MHALL.armW,
      T = MHALL.T,
      dw = MHALL.dw,
      fw = aw + 0.5,
      vf = -hw - 1.5,
      pt = frame(x, y, ang),
      arms = short ? [0] : [-20, 0, 20].map(u => (u * Lh) / MHALL.full);
    // the floor clears the highest ground under the hall
    let gHi = -Infinity,
      gLo = Infinity;
    for (let i = 0; i <= 8; i++)
      for (let j = 0; j <= 5; j++) {
        const q = pt(-H + (2 * H * i) / 8, vf + ((hw - vf) * j) / 5),
          h = Math.max(hAt(q[0], q[1]), SHORE);
        gHi = Math.max(gHi, h);
        gLo = Math.min(gLo, h);
      }
    const yF = gHi + 0.15,
      y0 = gLo - 1.5,
      yG = yF + MKT.gf,
      yA = yF + MHALL.yA,
      yS = yF + MHALL.yS,
      yU = yF + MHALL.yU, // the gallery floor
      yP = yF + MHALL.yP, // the top of the end portals' frames
      dirV = sv => {
        const o = pt(0, 0),
          e = pt(0, sv);
        return [e[0] - o[0], e[1] - o[1]];
      },
      dirU = su => {
        const o = pt(0, 0),
          e = pt(su, 0);
        return [e[0] - o[0], e[1] - o[1]];
      },
      R4 = (u0, u1, v0, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)],
      sol = (u0, u1, v0, v1, yb, yt) =>
        solid(R4(Math.min(u0, u1), Math.max(u0, u1), Math.min(v0, v1), Math.max(v0, v1)), yb, yt),
      neonK = hash2(x * 0.13, y * 0.17) < 0.5 ? 'neonP' : 'neonT';
    const rec = {
      x,
      z: y,
      a: ang,
      size: short ? 'short' : 'full',
      L: Lh,
      floor: yF,
      gallery: yF + MHALL.yU,
      stairs: [],
      stalls: [], // [u, v] of each stall down the nave, and each shop's counter [u, v, inward u, inward v, floor]
      bays: [] // (the people standing at them: crowd-interiors.js)
    };
    (W3.mhalls || (W3.mhalls = [])).push(rec);
    // a level rectangle textured in the hall's own metres, seen from above (or from below with down)
    const tile = (key, u0, u1, v0, v1, yy, down) => {
      const c = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1]
      ];
      if (!down) c.reverse(); // this order faces down
      quad('R:' + key, ...c.map(q => P3(pt(q[0], q[1]), yy)), ...c);
    };
    // a front on the street side of the aisle: plinth, arcade, neon, brick to the top, a stone coping
    const shopFront = (P, Q, out, yTop) => {
      const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      mkWall('plinth', P, Q, y0, yF, yF, out);
      mkWall('arcR3', P, Q, yF, yG, yF, out);
      mkLog('shops', Math.max(1, Math.round(len / 3.6)));
      // the gallery's shops behind a row of arched windows over the arcade, brick above
      const yW = yG + 0.3;
      if (yTop - yW > 3.6) {
        mkWall('megaB1', P, Q, yG, yW, yG, out);
        mkWall('brickArch', P, Q, yW, yW + 3.3, yW, out);
        mkWall('megaB1', P, Q, yW + 3.3, yTop, yW + 3.3, out);
      } else mkWall('megaB1', P, Q, yG, yTop, yG, out);
      const o = d => [
        [P[0] + out[0] * d, P[1] + out[1] * d],
        [Q[0] + out[0] * d, Q[1] + out[1] * d]
      ];
      const [N0, N1] = o(0.37);
      neonQuad(neonK, N0, N1, yG - 0.62, yG - 0.42);
      const [M0, M1] = o(0.2);
      mkWall('marble', M0, M1, yG - 0.05, yG + 0.3, yG, out);
      flat('travRoof', [P, Q, M1, M0], yG + 0.3);
    };
    const coping = (P, Q, out, yTop) => {
      const C0 = [P[0] + out[0] * 0.18, P[1] + out[1] * 0.18],
        C1 = [Q[0] + out[0] * 0.18, Q[1] + out[1] * 0.18];
      mkWall('marble', C0, C1, yTop - 0.45, yTop + 0.05, yTop, out);
      flat('travRoof', [P, Q, C1, C0], yTop + 0.05);
    };
    /* two bronze leaves standing open: F(s, d) is the point s across the opening (a0 to a1) and d inward from d0 */
    const leaves = (F, a0, a1, d0, h) => {
      const wl = (a1 - a0) / 2;
      for (const [s0, s1] of [
        [a0 + 0.02, a0 + 0.13],
        [a1 - 0.13, a1 - 0.02]
      ]) {
        box('bronzeP', F, s0, s1, d0, d0 + wl, yF, yF + h, 'bronzeR');
        for (const yy of [yF + h * 0.3, yF + h * 0.7])
          box('goldR', F, s0 - 0.02, s1 + 0.02, d0 + 0.2, d0 + wl - 0.2, yy, yy + 0.07);
        solid([F(s0, d0), F(s1, d0), F(s1, d0 + wl), F(s0, d0 + wl)], yF, yF + h);
      }
    };
    /* steps down from a door to the ground, as many as the slope needs: across c0..c1 at s, going dir along the axis
       (ax 'v': s is a v, the steps run along v; ax 'u': along u) */
    const stoop = (c0, c1, s, dir, ax) => {
      const at = (c, d) => (ax === 'v' ? pt(c, d) : pt(d, c));
      for (let k = 0; k < 14; k++) {
        const a = s + dir * k * 0.6,
          b = s + dir * (k + 1) * 0.6,
          yy = yF - 0.37 * (k + 1),
          q = at((c0 + c1) / 2, b),
          F = (c, d) => at(c, d);
        solid(box('marble', F, c0, c1, Math.min(a, b), Math.max(a, b), y0, yy, 'travRoof'), y0, yy);
        if (yy <= Math.max(hAt(q[0], q[1]), SHORE) + 0.3) break;
      }
    };
    /* A barrel vault cut where another vault runs into it (a groin): F(s, x) is the ground point s along its axis and x
       across it; segment k of N takes keyOf(k); cuts(a) lists the stretches of s, sorted, left open at the angle a up
       from the springing (each stretch keeps its place in the list at every angle). */
    const cutBarrel = (F, s0, s1, r, ys, N, keyOf, cuts) => {
      for (let k = 0; k < N; k++) {
        const a0 = (Math.PI * k) / N,
          a1 = (Math.PI * (k + 1)) / N,
          x0 = -r * Math.cos(a0),
          x1 = -r * Math.cos(a1),
          h0 = ys + r * Math.sin(a0),
          h1 = ys + r * Math.sin(a1),
          c0 = cuts(a0),
          c1 = cuts(a1);
        let p0 = s0,
          p1 = s0;
        for (let i = 0; i <= c0.length; i++) {
          const e0 = i < c0.length ? c0[i][0] : s1,
            e1 = i < c1.length ? c1[i][0] : s1;
          if (e0 - p0 > 0.01 || e1 - p1 > 0.01) {
            const A = F(p0, x0),
              B2 = F(e0, x0),
              C = F(e1, x1),
              D = F(p1, x1);
            quad(
              'R:' + keyOf(k),
              [A[0], h0, A[1]],
              [B2[0], h0, B2[1]],
              [C[0], h1, C[1]],
              [D[0], h1, D[1]],
              [p0, r * a0],
              [e0, r * a0],
              [e1, r * a1],
              [p1, r * a1]
            );
          }
          if (i < c0.length) {
            p0 = c0[i][1];
            p1 = c1[i][1];
          }
        }
      }
    };
    // bronze ribs over a cut barrel, one every `every` metres, left out where they would cross an opening
    const cutRibs = (F, s0, s1, r, ys, N, every, w, cuts) => {
      const n = Math.max(1, Math.round((s1 - s0) / every));
      for (let i = 0; i <= n; i++) {
        const s = clamp(s0 + ((s1 - s0) * i) / n, s0 + w / 2, s1 - w / 2),
          free = a => cuts(a).every(([c0, c1]) => s + w / 2 < c0 || s - w / 2 > c1);
        for (let k = 0; k < N; k++) {
          const a0 = (Math.PI * k) / N,
            a1 = (Math.PI * (k + 1)) / N;
          if (!free(a0) || !free(a1)) continue;
          const R = r + 0.09,
            yy = ys - 0.05,
            P0 = F(s - w / 2, -R * Math.cos(a0)),
            P1 = F(s + w / 2, -R * Math.cos(a0)),
            P2 = F(s + w / 2, -R * Math.cos(a1)),
            P4 = F(s - w / 2, -R * Math.cos(a1));
          quad(
            'R:bronzeR',
            [P0[0], yy + R * Math.sin(a0), P0[1]],
            [P1[0], yy + R * Math.sin(a0), P1[1]],
            [P2[0], yy + R * Math.sin(a1), P2[1]],
            [P4[0], yy + R * Math.sin(a1), P4[1]],
            Z2,
            Z2,
            Z2,
            Z2
          );
        }
      }
    };
    // the aisles: between the cross vaults along both long sides
    const gaps = [];
    {
      let g0 = -H;
      for (const uc of arms) {
        if (uc - aw - g0 > 0.5) gaps.push([g0, uc - aw]);
        g0 = uc + aw;
      }
      if (H - g0 > 0.5) gaps.push([g0, H]);
    }
    for (const sv of [-1, 1]) {
      const out = dirV(sv);
      for (const [g0, g1] of gaps) {
        const P = pt(g0, hw * sv),
          Q = pt(g1, hw * sv);
        shopFront(P, Q, out, yA);
        coping(P, Q, out, yA);
        flatUV('cotto', [pt(g0, nv * sv), pt(g1, nv * sv), Q, P], yA);
        // the clerestory over the aisle roof
        mkWall('brickArch', pt(g0, nv * sv), pt(g1, nv * sv), yA, yS, yA, out);
        // small domes over the outer shops
        const n = Math.max(1, Math.round((g1 - g0) / 6.2));
        for (let k = 0; k < n; k++)
          mkDome(pt(g0 + ((g1 - g0) * (k + 0.5)) / n, (hw - 2.4) * sv), yA, 1.55, 'megaB1', 10, 0.8);
        // the outer wall, the aisle's roof and the clerestory
        sol(g0, g1, sv * (hw - 0.4), sv * hw, y0, yA + 0.05);
        sol(g0, g1, sv * nv, sv * hw, yA - 0.15, yA);
      }
    }
    // the ends of the nave: shops on either side of an arched portal, brick above, a great lunette window under the vault
    for (const su of [-1, 1]) {
      const out = dirU(su),
        inn = dirU(-su),
        E = (v, d) => pt(su * (H - (d || 0)), v);
      for (const [v0, v1] of [
        [-hw, -dw - 0.9],
        [dw + 0.9, hw]
      ]) {
        const P = E(v0),
          Q = E(v1);
        shopFront(P, Q, out, yA);
        for (const [a, b] of [
          [v0, Math.sign(v0 + v1) * nv],
          [Math.sign(v0 + v1) * nv, v1]
        ]) {
          const tall = Math.abs(a + b) / 2 < nv;
          sol(su * H, su * (H - 0.4), a, b, y0, tall ? yS : yA + 0.05);
        }
      }
      for (const sv of [-1, 1]) coping(E(nv * sv), E(hw * sv), out, yA);
      // the portal: a travertine arch through the wall, its bronze doors standing open inside
      const PP = E(-dw - 0.9),
        PQ = E(dw + 0.9),
        ysP = yF + 3.6;
      mkWall('plinth', PP, PQ, y0, yF, yF, out);
      mkArchWall('marble', PP, PQ, yF, yP, 2 * dw, ysP, null, inn, 0.8, true);
      mkWall('megaB1', PP, PQ, yP, yA, yP, out);
      for (const s2 of [-1, 1]) {
        box(
          'marble',
          (s, d) => E(s, d),
          s2 * (dw + 0.9) - 0.45,
          s2 * (dw + 0.9) + 0.45,
          -0.35,
          0,
          yF,
          yP + 0.4,
          'travRoof'
        );
        sol(su * H, su * (H - 0.8), s2 * dw, s2 * (dw + 0.9), y0, yS);
      }
      box('marble', (s, d) => E(s, d), -dw - 1.5, dw + 1.5, -0.55, 0, yP + 0.4, yP + 0.75, 'travRoof');
      sol(su * H, su * (H - 0.8), -dw, dw, ysP, yS);
      leaves((s, d) => E(s, d), -dw, dw, 0.8, 3.5);
      stoop(-dw, dw, su * H, su, 'u');
      mkWall('megaB1', E(-nv), E(nv), yA, yS, yA, out);
      box('marble', pt, H * su - 0.3, H * su + 0.3, -nv - 0.3, nv + 0.3, yS - 0.35, yS + 0.05, 'travRoof');
      mkLunette((s, xx) => pt(s, xx), H * su, -su, MHALL.rN, yS, 14, 'vGlassW', 'marble', true);
    }
    // the cross vaults: side walls over the aisles, an end on each side with the great window, the entrance in front
    let door = null;
    const vN = b => Math.sqrt(Math.max(0, MHALL.rN * MHALL.rN - Math.pow(MHALL.rA * Math.sin(b), 2)));
    for (const uc of arms) {
      for (const sv of [-1, 1]) {
        for (const su of [-1, 1]) {
          const out = dirU(su);
          mkWall('megaB1', pt(uc + aw * su, nv * sv), pt(uc + aw * su, hw * sv), yA - 0.05, yS, yA, out);
        }
        const out = dirV(sv),
          P = pt(uc - aw, hw * sv),
          Q = pt(uc + aw, hw * sv),
          entrance = sv === -1 && Math.abs(uc) < 0.01;
        if (entrance) {
          // the frontispiece: a travertine block standing 1.5 m forward, a tall arch with lit glass over open bronze doors
          const Pf = pt(-fw, vf),
            Qf = pt(fw, vf),
            yT = yF + 5.8, // the top of the door's cornice, where the glass starts
            ysF = yF + 8.5,
            rF = 3.5,
            vg = vf + 0.6;
          mkWall('plinth', Pf, Qf, y0, yF, yF, out);
          mkArchWall('marble', Pf, Qf, yF, yS, 2 * rF, ysF, null, dirV(1), 0.6, false);
          for (const s2 of [-1, 1]) {
            mkWall('marble', pt(fw * s2, vf), pt(fw * s2, -hw), y0, yS, yF, dirU(s2));
            mkWall('megaB1', pt((fw - 0.4) * s2, vf + 0.6), pt((fw - 0.4) * s2, -hw), yF, yS, yF, dirU(-s2));
            sol(s2 * fw, s2 * (fw - 0.4), vf, -hw, y0, yS);
            sol(s2 * fw, s2 * 2.2, vf, vg, y0, yS);
            // the panels beside the door frame, inside the arch
            box('marble', pt, s2 > 0 ? 2.8 : -rF, s2 > 0 ? rF : -2.8, vg - 0.25, vg, yF, yT, null);
          }
          mkArchWall('megaB1', pt(fw - 0.4, vg), pt(-fw + 0.4, vg), yF, yS, 2 * rF, ysF, null, dirV(1), 0, false);
          flatUV('travRoof', [Pf, Qf, pt(fw, -hw), pt(-fw, -hw)], yS);
          box('marble', pt, -fw - 0.45, fw + 0.45, vf - 0.45, -hw, yS - 0.5, yS, 'travRoof');
          for (const s2 of [-1, 1])
            box('marble', pt, s2 * fw - 0.5, s2 * fw + 0.5, vf - 0.35, vf, yF, yS - 0.5, 'travRoof');
          // the glass over the doors, at the back of the reveals
          {
            const kf = bk('W:vGlassW'),
              G = (u, yy) => P3(pt(u, vg), yy),
              n = 12;
            quad(
              'W:vGlassW',
              G(-rF, yT),
              G(rF, yT),
              G(rF, ysF),
              G(-rF, ysF),
              [-rF, 0],
              [rF, 0],
              [rF, ysF - yT],
              [-rF, ysF - yT]
            );
            for (let k = 0; k < n; k++) {
              const a0 = (Math.PI * k) / n,
                a1 = (Math.PI * (k + 1)) / n;
              tri3(
                kf,
                G(0, ysF),
                G(rF * Math.cos(a0), ysF + rF * Math.sin(a0)),
                G(rF * Math.cos(a1), ysF + rF * Math.sin(a1)),
                [0, 0],
                [rF * Math.cos(a0), rF * Math.sin(a0)],
                [rF * Math.cos(a1), rF * Math.sin(a1)]
              );
            }
            box('bronzeP', pt, -rF, rF, vg - 0.16, vg, yT - 0.1, yT + 0.1, null);
            for (const u of [-rF / 3, rF / 3])
              box('bronzeP', pt, u - 0.08, u + 0.08, vg - 0.16, vg, yT, ysF + Math.sqrt(rF * rF - u * u) - 0.05, null);
          }
          // the door frame (as bronzeDoor in 40-classical-parts), its leaves swung in
          {
            const h = 4.6,
              u0 = -2.2,
              u1 = 2.2,
              B = (key, a, b, va, vb, ya, yb2, rk) => box(key, pt, a, b, vg - vb, vg - va, ya, yb2, rk || null);
            B('marble', u0 - 0.6, u0, 0, 0.25, yF, yF + h + 0.6, 'travRoof');
            B('marble', u1, u1 + 0.6, 0, 0.25, yF, yF + h + 0.6, 'travRoof');
            B('marble', u0 - 0.6, u1 + 0.6, 0, 0.25, yF + h, yF + h + 0.6, 'travRoof');
            B('marble', u0 - 1.0, u1 + 1.0, 0, 0.55, yF + h + 0.9, yF + h + 1.2, 'travRoof');
            for (const e of [u0 - 0.75, u1 + 0.75])
              B('marble', e - 0.15, e + 0.15, 0, 0.45, yF + h + 0.1, yF + h + 0.9, 'travRoof');
            B('marble', u0 - 0.6, u1 + 0.6, -0.9, 0.6, yF, yF + 0.04, 'travRoof'); // the threshold
            leaves((s, d) => pt(s, vg + d), u0, u1, 0, h);
            sol(u0, u1, vf, vg, yF + h, yS);
          }
          // the vestibule: its floor, the roof over it
          sol(-fw, fw, vf, -hw, y0, yF);
          tile('bathFloor', -fw + 0.4, fw - 0.4, vg, -hw + T, yF);
          sol(-fw, fw, vf, -hw, yS - 0.5, yS);
          stoop(-2.8, 2.8, vf, -1, 'v');
          door = pt(0, vf);
        } else {
          shopFront(P, Q, out, yS);
          sol(uc - aw, uc + aw, sv * (hw - 0.4), sv * hw, y0, yS);
        }
        box('marble', pt, uc - aw - 0.3, uc + aw + 0.3, hw * sv - 0.3, hw * sv + 0.3, yS - 0.35, yS + 0.05, 'travRoof');
        mkLunette((s, xx) => pt(uc + xx, s), hw * sv, -sv, MHALL.rA, yS, 12, 'vGlassW', 'marble', true);
      }
      // the cross vault, cut where the higher nave vault passes through it
      const Fa = (s, xx) => pt(uc + xx, s),
        cutA = b => [[-vN(b), vN(b)]];
      cutBarrel(Fa, -hw, hw, MHALL.rA, yS, 12, k => (k === 5 || k === 6 ? 'vGlassRoof' : 'vVerd'), cutA);
      cutRibs(Fa, -hw, hw, MHALL.rA, yS, 12, 4.4, 0.3, cutA);
      sol(uc - aw, uc + aw, -hw, hw, yS, yS + MHALL.rA);
    }
    // the nave's vault: verdigris, a glass ridge, bronze ribs; open where the cross vaults run into it
    const Fn = (s, xx) => pt(s, xx),
      cutN = a => {
        const w = Math.sqrt(Math.max(0, MHALL.rA * MHALL.rA - Math.pow(MHALL.rN * Math.sin(a), 2)));
        return arms.map(uc => [uc - w, uc + w]);
      };
    cutBarrel(Fn, -H, H, MHALL.rN, yS, 16, k => (k >= 6 && k <= 9 ? 'vGlassRoof' : 'vVerd'), cutN);
    cutRibs(Fn, -H, H, MHALL.rN, yS, 16, 5.2, 0.35, cutN);
    for (const sv of [-1, 1]) box('marble', pt, -H, H, nv * sv - 0.3, nv * sv + 0.3, yS - 0.35, yS + 0.05, null);
    sol(-H, H, -nv, nv, yS, yS + MHALL.rN);

    /* ---------------- inside ---------------- */
    sol(-H, H, -hw, hw, y0, yF);
    tile('bathFloor', -H + T, H - T, -hw + T, hw - T, yF);
    // the great piers at the corners of every crossing, up to the cornice under the vaults
    for (const uc of arms)
      for (const su of [-1, 1])
        for (const sv of [-1, 1]) {
          const u = uc + su * aw,
            v = sv * nv;
          box('marble', pt, u - 1.0, u + 1.0, v - 1.0, v + 1.0, yF, yF + 0.45, 'travRoof');
          box('megaB1', pt, u - 0.8, u + 0.8, v - 0.8, v + 0.8, yF + 0.45, yS - 1.0, null);
          box('marble', pt, u - 1.0, u + 1.0, v - 1.0, v + 1.0, yS - 1.0, yS - 0.35, 'travRoof');
          sol(u - 0.8, u + 0.8, v - 0.8, v + 0.8, y0, yS);
        }
    // a box with its corners sorted (v runs either way on the two sides)
    const bx = (key, u0, u1, v0, v1, yb, yt, rk) =>
      box(key, pt, Math.min(u0, u1), Math.max(u0, u1), Math.min(v0, v1), Math.max(v0, v1), yb, yt, rk || null);
    /* a gallery balustrade from s0 to s1 along u (ax 'u', d0..d1 its v) or along v: a marble sill, bronze balusters
       every half metre, a bronze rail; its solid stands higher than the rail so nobody steps over it */
    const balustrade = (s0, s1, d0, d1, ax) => {
      const a = Math.min(s0, s1),
        b = Math.max(s0, s1),
        dm = (d0 + d1) / 2,
        B = (key, p0, p1, q0, q1, yb, yt, rk) =>
          ax === 'u' ? bx(key, p0, p1, q0, q1, yb, yt, rk) : bx(key, q0, q1, p0, p1, yb, yt, rk);
      if (b - a < 0.3) return;
      B('marble', a, b, d0, d1, yU, yU + 0.16, 'travRoof');
      const n = Math.max(1, Math.round((b - a) / 0.5));
      for (let i = 0; i < n; i++) {
        const s = a + ((b - a) * (i + 0.5)) / n;
        B('bronzeP', s - 0.035, s + 0.035, dm - 0.035, dm + 0.035, yU + 0.16, yU + 0.98);
      }
      B('bronzeP', a, b, dm - 0.07, dm + 0.07, yU + 0.98, yU + 1.08, 'bronzeR');
      if (ax === 'u') sol(a, b, d0, d1, yU, yU + 1.8);
      else sol(d0, d1, a, b, yU, yU + 1.8);
      mkLog('hallRail', Math.round(b - a));
    };
    /* Two storeys of brick arcades on piers between the crossings: the lower one onto the aisle, the upper one onto the
       gallery with a balustrade in every arch; a coffered ceiling over the gallery under the aisle roof */
    for (const sv of [-1, 1]) {
      for (const [g0, g1] of gaps) {
        const n = Math.max(1, Math.round((g1 - g0) / 4.5)),
          sp = (g1 - g0) / n,
          ow = sp - 0.9,
          ys1 = yU - 0.4 - ow / 2 - 0.4,
          ys2 = yA - ow / 2 - 0.6;
        for (let i = 0; i < n; i++) {
          const a = g0 + i * sp,
            b = a + sp,
            A = pt(a, sv * (nv - 0.4)),
            B = pt(b, sv * (nv - 0.4));
          mkArchWall('megaB1', A, B, yF, yU, ow, ys1, null, dirV(sv), 0.8, true);
          mkArchWall('megaB1', A, B, yU, yA, ow, ys2, null, dirV(sv), 0.8, true);
          balustrade(a + 0.45, b - 0.45, sv * (nv - 0.16), sv * (nv + 0.16), 'u');
        }
        for (let i = 0; i <= n; i++) {
          const p = g0 + i * sp;
          if (i > 0 && i < n) {
            bx('marble', p - 0.6, p + 0.6, sv * (nv - 0.6), sv * (nv + 0.6), yF, yF + 0.35, 'travRoof');
            for (const ys of [ys1, ys2])
              bx('marble', p - 0.6, p + 0.6, sv * (nv - 0.6), sv * (nv + 0.6), ys - 0.3, ys, 'travRoof');
          }
          sol(p - 0.45, p + 0.45, sv * (nv - 0.4), sv * (nv + 0.4), y0, yA);
        }
        sol(g0, g1, sv * (nv - 0.4), sv * (nv + 0.4), ys1, yU);
        sol(g0, g1, sv * (nv - 0.4), sv * (nv + 0.4), ys2, yS);
        bx('marble', g0, g1, sv * (nv - 0.55), sv * (nv + 0.4), yU - 0.45, yU - 0.1, 'travRoof'); // under the gallery
        bx('marble', g0, g1, sv * (nv - 0.55), sv * (nv + 0.55), yA - 0.3, yA - 0.05);
        tile('bathCeil', g0, g1, sv * (nv + 0.4), sv * (hw - T), yA - 0.15, true);
      }
      // from each crossing pier to the outer wall, under the cross vault's side walls: an arch below and one above the gallery
      for (const uc of arms)
        for (const su of [-1, 1]) {
          const u = uc + su * aw,
            a = sv * (nv + 0.8),
            b = sv * (hw - T),
            len = Math.abs(b - a),
            ow = len - 1.0,
            ys1 = yU - 0.4 - ow / 2 - 0.4,
            ys2 = yA - ow / 2 - 0.6;
          mkArchWall('megaB1', pt(u - 0.4, a), pt(u - 0.4, b), yF, yU, ow, ys1, null, dirU(1), 0.8, true);
          mkArchWall('megaB1', pt(u - 0.4, a), pt(u - 0.4, b), yU, yA, ow, ys2, null, dirU(1), 0.8, true);
          sol(u - 0.4, u + 0.4, b, b - sv * 0.5, y0, yA);
          sol(u - 0.4, u + 0.4, a, a + sv * 0.5, y0, yA);
          sol(u - 0.4, u + 0.4, a, b, ys1, yU);
          sol(u - 0.4, u + 0.4, a, b, ys2, yS);
          bx('marble', u - 0.55, u + 0.55, a, b, yA - 0.3, yA - 0.05);
        }
    }
    /* The galleries: a floor along each long side over the aisles and across the cross vaults (over the entrance too),
       reached by a straight stair in the aisle against the arcade, rising towards the middle of the hall. */
    const NST = 19,
      TR = 0.285,
      RUN = NST * TR,
      RISE = (yU - yF) / NST;
    let nStairs = 0;
    for (const sv of [-1, 1]) {
      const vIn = sv * (nv + 0.25),
        vOut = sv * (hw - T),
        // room at the foot: past the arch's pier, or past the counters where the gap ends at the hall's end wall
        foot = ([g0, g1]) => (g0 + g1 < 0 ? (g0 < -H + 0.01 ? 2.4 : 1.3) : g1 > H - 0.01 ? 2.4 : 1.3),
        fits = g => g[1] - g[0] >= foot(g) + RUN + 1.2,
        mid = ([g0, g1]) => Math.abs(g0 + g1),
        side = gaps.filter(g => fits(g) && (sv < 0 ? g[0] + g[1] <= 0 : g[0] + g[1] >= 0)),
        pick = (side.length ? side : gaps.filter(fits)).sort((p, q) => mid(p) - mid(q))[0];
      let hole = null;
      if (pick) {
        const [g0, g1] = pick,
          d = g0 + g1 < 0 ? 1 : -1, // rising towards the middle
          uB = d > 0 ? g0 + foot(pick) : g1 - foot(pick),
          uT = uB + d * RUN,
          va = sv * (nv + 0.4),
          vb = sv * (nv + 1.8),
          vr = sv * (nv + 2.0),
          hs = uB + d * 9 * TR; // the head clears the gallery's underside up to the ninth step
        for (let k = 0; k < NST; k++) {
          const s0 = uB + d * k * TR,
            s1 = s0 + d * TR,
            top = yF + (k + 1) * RISE;
          solid(bx('marble', s0, s1, va, vb, yF, top, 'travRoof'), y0, top);
          sol(s0, s1, vb, vr, y0, top + 1.6); // the parapet on the open side
        }
        // the parapet: a sloping marble wall on the open side, level where it meets the gallery
        {
          const uC = uB + d * RUN * ((yU - yF - 1.0) / (yU - yF)),
            seg = [
              [uB, uC, yF + 1.0, yU],
              [uC, uT, yU, yU]
            ];
          for (const [p0, p1, t0, t1] of seg) {
            for (const vv of [vb, vr]) {
              const A = pt(p0, vv),
                B = pt(p1, vv);
              quad(
                'W:marble',
                P3(A, yF),
                P3(B, yF),
                P3(B, t1),
                P3(A, t0),
                [0, 0],
                [RUN, 0],
                [RUN, t1 - yF],
                [0, t0 - yF]
              );
            }
            quad(
              'R:travRoof',
              P3(pt(p0, vb), t0),
              P3(pt(p1, vb), t1),
              P3(pt(p1, vr), t1),
              P3(pt(p0, vr), t0),
              [p0, 0],
              [p1, 0],
              [p1, 0.2],
              [p0, 0.2]
            );
          }
        }
        hole = [Math.min(hs, uT), Math.max(hs, uT)];
        // round the stairwell: along the gallery side, and across its low end
        balustrade(hs, uT, vb, sv * (nv + 2.05), 'u');
        balustrade(vIn, sv * (nv + 2.05), hs - d * 0.25, hs, 'v');
        rec.stairs.push({ uB, uT, v: sv * (nv + 1.1) });
        nStairs++;
      }
      // the floor, tiled round the stairwell, coffered underneath; its solid with the stairwell left open
      const u0 = -H + T,
        u1 = H - T,
        rects = hole
          ? [
              [u0, hole[0], vIn, vOut],
              [hole[1], u1, vIn, vOut],
              [hole[0], hole[1], sv * (nv + 1.8), vOut]
            ]
          : [[u0, u1, vIn, vOut]];
      for (const [a, b, c, e] of rects) {
        tile('bathFloor', a, b, c, e, yU);
        tile('bathCeil', a, b, c, e, yU - 0.4, true);
      }
      solid(
        R4(u0, u1, Math.min(vIn, vOut), Math.max(vIn, vOut)),
        yU - 0.4,
        yU,
        hole ? [R4(hole[0], hole[1], Math.min(vIn, sv * (nv + 1.8)), Math.max(vIn, sv * (nv + 1.8)))] : undefined
      );
      // across the cross vaults: a stone beam along the open edge and a balustrade between the crossing piers
      for (const uc of arms) {
        bx('marble', uc - aw + 0.8, uc + aw - 0.8, vIn, sv * (nv + 0.5), yU - 0.5, yU, null);
        balustrade(uc - aw + 0.8, uc + aw - 0.8, vIn, sv * (nv + 0.55), 'u');
        if (sv === -1 && Math.abs(uc) < 0.01) {
          // over the entrance: the outer edge is open to the vestibule too
          bx('marble', -aw + 0.4, aw - 0.4, vOut, vOut + 0.3, yU - 0.5, yU, null);
          balustrade(-aw + 0.4, aw - 0.4, vOut, vOut + 0.3, 'u');
        }
      }
    }
    mkLog('hallStairs', nStairs);
    /* The shops along an outer wall: A to B on the inner face of the wall (in u, v), inn the way into the hall (u, v),
       standing on yB (the floor or the gallery). Painted lit arches with their stone frames, brick above to yTop (arched
       windows where the wall is tall), a cornice; in each bay a counter with goods on it, a neon sign over some, a blade
       sign over others, one conduit where the wall runs high enough. Counters only between c0 and c1 metres along. */
    let nBays = 0;
    const shopRun = (A, B, inn, yB, yTop, c0, c1) => {
      const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (len < 1) return;
      const tu = (B[0] - A[0]) / len,
        tv = (B[1] - A[1]) / len,
        Lf = (s, d) => pt(A[0] + tu * s + inn[0] * d, A[1] + tv * s + inn[1] * d),
        out = (() => {
          const o = pt(0, 0),
            e = pt(inn[0], inn[1]);
          return [e[0] - o[0], e[1] - o[1]];
        })(),
        P = Lf(0, 0),
        Q = Lf(len, 0),
        n = Math.max(1, Math.round(len / 3.6)),
        bw = len / n,
        yC = yB + MKT.gf;
      mkWall('arcR3', P, Q, yB, yC, yB, out);
      if (yTop > yC + 0.05) mkWall(yTop - yC > 3.2 ? 'brickArch' : 'megaB1', P, Q, yC, yTop, yC, out);
      box('marble', Lf, 0, len, 0, 0.45, yC, yC + 0.3, 'travRoof');
      if (yTop - yC > 1.2) box('bronzeP', Lf, 0, len, 0.02, 0.1, yC + 0.75, yC + 0.83, null); // the conduit
      for (let i = 0; i < n; i++) {
        const s0 = i * bw,
          s1 = s0 + bw,
          k0 = Math.max(s0 + 0.35, c0),
          k1 = Math.min(s1 - 0.35, len - c1);
        if (k1 - k0 < 1.4) continue;
        const Xm = Lf((s0 + s1) / 2, 0),
          hb = hash2(Xm[0] * 0.71 + (yB > yF + 1 ? 5.3 : 0), Xm[1] * 0.37),
          gk = ['awnR', 'awnY', 'awnG', 'goldR'][((hb * 97) % 4) | 0];
        box('marble', Lf, k0, k1, 0.45, 1.0, yB, yB + 0.95, 'travRoof');
        rec.bays.push([A[0] + (tu * (k0 + k1)) / 2, A[1] + (tv * (k0 + k1)) / 2, inn[0], inn[1], yB]);
        box(gk, Lf, k0 + 0.25, k1 - 0.25, 0.55, 0.9, yB + 0.95, yB + 1.12, gk);
        if (hb < 0.42) {
          neonQuad(neonK, Lf(k0 + 0.1, 0.47), Lf(k1 - 0.1, 0.47), yC + 0.06, yC + 0.24);
          mkLog('hallNeon');
        } else if (hb < 0.62) mkBlade(P, Q, out, (s0 + s1) / 2, yB, yC);
        nBays++;
        if (yB > yF + 1) mkLog('hallBaysUp');
      }
      solid([Lf(0, 0), Lf(len, 0), Lf(len, 1.0), Lf(0, 1.0)], yB > yF + 1 ? yB - 0.4 : y0, yB + 1.3);
    };
    // along the long walls: between the cross vaults' arches and in the crossings, on both floors; none at the entrance
    for (const sv of [-1, 1]) {
      const vI = sv * (hw - T),
        inn = [0, -sv],
        brk = [-H];
      for (const uc of arms) brk.push(uc - aw, uc + aw);
      brk.push(H);
      for (let i = 0; i + 1 < brk.length; i++) {
        const a = brk[i],
          b = brk[i + 1],
          inArm = i % 2 === 1,
          uc = (a + b) / 2;
        if (inArm && sv === -1 && Math.abs(uc) < 0.01) continue;
        const a2 = i === 0 ? -H + T : a,
          b2 = i + 2 === brk.length ? H - T : b,
          c0 = i === 0 ? 1.1 : 0.5,
          c1 = i + 2 === brk.length ? 1.1 : 0.5;
        shopRun([a2, vI], [b2, vI], inn, yF, yU - 0.4, c0, c1);
        shopRun([a2, vI], [b2, vI], inn, yU, inArm ? yS : yA - 0.15, c0, c1);
      }
    }
    // along the ends: beside the portal, in the aisle (on both floors) and under the nave's end wall
    for (const su of [-1, 1]) {
      const uI = su * (H - T),
        inn = [-su, 0];
      for (const [a, b] of [
        [-hw + T, -nv],
        [-nv, -dw - 0.9],
        [dw + 0.9, nv],
        [nv, hw - T]
      ]) {
        const tall = Math.abs(a + b) / 2 < nv,
          c0 = Math.abs(a) > nv - 0.01 && Math.abs(a) < nv + 0.01 ? 0.5 : 0,
          c1 = Math.abs(b) > nv - 0.01 && Math.abs(b) < nv + 0.01 ? 0.5 : 0;
        if (tall) shopRun([uI, a], [uI, b], inn, yF, yS, c0, c1);
        else {
          shopRun([uI, a], [uI, b], inn, yF, yU - 0.4, c0, c1);
          // upstairs from the arcade's back to the outer wall
          const a2 = a < 0 ? a : nv + 0.4,
            b2 = a < 0 ? -nv - 0.4 : b;
          shopRun([uI, a2], [uI, b2], inn, yU, yA - 0.15, a < 0 ? 0 : 0.3, a < 0 ? 0.3 : 0);
        }
      }
    }
    mkLog('hallBays', nBays);
    // two rows of stalls down the nave under red awnings, the central aisle free
    {
      const n = Math.max(1, Math.floor((2 * H - 10) / 6.2) + 1),
        st = (2 * H - 10) / Math.max(1, n - 1);
      for (const sv of [-1, 1])
        for (let i = 0; i < n; i++) {
          const u = n === 1 ? 0 : -H + 5 + i * st,
            v = sv * 5.6;
          if (Math.abs(u) < 3.5) continue; // the way in from the front door stays free
          const hb = hash2(pt(u, v)[0] * 0.53, pt(u, v)[1] * 0.29),
            gk = ['awnR', 'awnY', 'awnG', 'goldR'][((hb * 89) % 4) | 0];
          box('timber', pt, u - 1.3, u + 1.3, v - 0.5, v + 0.5, yF, yF + 0.9, 'travRoof');
          box(gk, pt, u - 1.1, u + 1.1, v - 0.35, v + 0.35, yF + 0.9, yF + 1.1, gk);
          for (const du of [-1.4, 1.4])
            for (const dv of [-0.8, 0.8])
              box('bronzeP', pt, u + du - 0.04, u + du + 0.04, v + dv - 0.04, v + dv + 0.04, yF, yF + 2.45, null);
          box('awnR', pt, u - 1.6, u + 1.6, v - 1.0, v + 1.0, yF + 2.45, yF + 2.55, 'awnR');
          sol(u - 1.3, u + 1.3, v - 0.5, v + 0.5, y0, yF + 1.3);
          rec.stalls.push([u, v]);
          mkLog('hallStalls');
        }
    }
    // bronze ring lamps hung from the vaults: over the middle of every crossing and bay of the nave, and in the arms
    const ringLamp = (u, v, yTop, yL) => {
      const X = pt(u, v),
        I = (a, b) => [X[0] + a, X[1] + b];
      box('bronzeP', I, -0.04, 0.04, -0.04, 0.04, yL, yTop, null);
      for (const [a0, a1, b0, b1] of [
        [-0.9, 0.9, -0.9, -0.82],
        [-0.9, 0.9, 0.82, 0.9],
        [-0.9, -0.82, -0.9, 0.9],
        [0.82, 0.9, -0.9, 0.9]
      ])
        box('bronzeP', I, a0, a1, b0, b1, yL - 0.06, yL, null);
      for (const [a, b] of [
        [-0.86, -0.86],
        [0.86, -0.86],
        [-0.86, 0.86],
        [0.86, 0.86],
        [0, 0]
      ])
        box('megaLamp', I, a - 0.17, a + 0.17, b - 0.17, b + 0.17, yL - 0.45, yL - 0.06, 'megaLamp');
      mkLog('hallLamps');
    };
    for (const uc of arms) {
      ringLamp(uc, 0, yS + MHALL.rN, yF + 8.5);
      for (const sv of [-1, 1]) ringLamp(uc, sv * 10.5, yS + MHALL.rA, yF + 9.5);
    }
    for (const [g0, g1] of gaps) ringLamp((g0 + g1) / 2, 0, yS + MHALL.rN, yF + 8.5);
    mkLog('halls');
    mkLog(short ? 'hallsShort' : 'hallsFull');
    // people walking in, up to the galleries, and standing at the stalls and shops (crowd-interiors.js)
    lifeMarketHall({
      pt,
      yF,
      yU,
      H,
      hw,
      nv,
      aw,
      arms,
      gaps,
      vf,
      short,
      stairs: rec.stairs,
      stalls: rec.stalls,
      bays: rec.bays
    });
    return {
      pt,
      yF,
      L: Lh,
      poly: [pt(-H, -hw - 1.5), pt(H, -hw - 1.5), pt(H, hw), pt(-H, hw)],
      door
    };
  };
