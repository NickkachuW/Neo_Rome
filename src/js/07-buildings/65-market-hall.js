  /* ================= The great market hall (zoning items 33 and 37) =================
     One long vaulted nave with a glass ridge, crossed by vaults with great three-part windows in their ends, a tall
     entrance arch in a travertine frame on the front, a low aisle of shops with small domes along both long sides and
     one line of red-orange neon over its arcade. See docs/zoning/items-33-37-the-great-market-hall.jpg.
     For now it is closed (outside only): the glass of the vaults and windows is lit, so the nave seems to glow.

     marketHall(x, y, ang, size, length)
       x, y    the middle of the footprint on the map
       ang     the direction of the nave (u); the front with the entrance faces -v, v = (-sin ang, cos ang)
       size    'full': about 62 by 26 m with three cross vaults; 'short': one cross vault (the entrance), 34 m long
       length  optional nave length in metres, overriding the size's own (the cross vaults keep their spacing)
     returns { pt, yF, L, poly, door }: its frame pt(u, v), floor level, length, footprint (with the entrance
     frontispiece, 1.5 m in front of the aisle), and the middle of the entrance doors. Used by the Market quarter
     (64-market.js); later to be walkable inside and placeable as a landmark in both sizes. */
  const MHALL = { W: 26, nave: 8, aisle: 5, rN: 8, rA: 6, armW: 6, yS: 13, yA: 6.4, full: 62, short: 34 };
  const marketHall = (x, y, ang, size, length) => {
    const short = size === 'short',
      Lh = length || (short ? MHALL.short : MHALL.full),
      H = Lh / 2,
      hw = MHALL.W / 2,
      nv = MHALL.nave,
      aw = MHALL.armW,
      pt = frame(x, y, ang),
      arms = short ? [0] : [-20, 0, 20].map(u => (u * Lh) / MHALL.full);
    let lo = Infinity;
    for (const q of [pt(-H, -hw - 1.5), pt(H, -hw - 1.5), pt(H, hw), pt(-H, hw)]) lo = Math.min(lo, hAt(q[0], q[1]));
    const yF = Math.max(SHORE, hAt(x, y)),
      y0 = Math.min(yF, lo) - 1.5,
      yG = yF + MKT.gf,
      yA = yF + MHALL.yA,
      yS = yF + MHALL.yS,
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
      neonK = hash2(x * 0.13, y * 0.17) < 0.5 ? 'neonP' : 'neonT';
    // a front on the street side of the aisle: plinth, arcade, neon, brick to the top, a stone coping
    const shopFront = (P, Q, out, yTop) => {
      const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      mkWall('plinth', P, Q, y0, yF, yF, out);
      mkWall('arcR3', P, Q, yF, yG, yF, out);
      mkLog('shops', Math.max(1, Math.round(len / 3.6)));
      mkWall('megaB1', P, Q, yG, yTop, yG, out);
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
      }
    }
    // the ends of the nave: shops along the whole width, brick above, a great lunette window under the vault
    for (const su of [-1, 1]) {
      const out = dirU(su),
        P = pt(H * su, -hw),
        Q = pt(H * su, hw);
      shopFront(P, Q, out, yA);
      mkWall('megaB1', pt(H * su, -nv), pt(H * su, nv), yA, yS, yA, out);
      for (const sv of [-1, 1]) coping(pt(H * su, nv * sv), pt(H * su, hw * sv), out, yA);
      box('marble', pt, H * su - 0.3, H * su + 0.3, -nv - 0.3, nv + 0.3, yS - 0.35, yS + 0.05, 'travRoof');
      mkLunette((s, xx) => pt(s, xx), H * su, -su, MHALL.rN, yS, 14, 'vGlassW', 'marble', true);
    }
    // the cross vaults: side walls over the aisles, an end on each side with the great window, the entrance in front
    let door = null;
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
          // the frontispiece: a travertine block standing 1.5 m forward, a tall arch with lit glass and bronze doors
          const fw = aw + 0.5,
            vf = -hw - 1.5,
            Pf = pt(-fw, vf),
            Qf = pt(fw, vf);
          mkWall('plinth', Pf, Qf, y0, yF, yF, out);
          mkArchWall('marble', Pf, Qf, yF, yS, 7, yF + 8.5, 'vGlassW', dirV(1), 0.6, false);
          for (const s2 of [-1, 1]) mkWall('marble', pt(fw * s2, vf), pt(fw * s2, -hw), y0, yS, yF, dirU(s2));
          flatUV('travRoof', [Pf, Qf, pt(fw, -hw), pt(-fw, -hw)], yS);
          box('marble', pt, -fw - 0.45, fw + 0.45, vf - 0.45, -hw, yS - 0.5, yS, 'travRoof');
          for (const s2 of [-1, 1])
            box('marble', pt, s2 * fw - 0.5, s2 * fw + 0.5, vf - 0.35, vf, yF, yS - 0.5, 'travRoof');
          bronzeDoor(pt, -2.2, 2.2, vf + 0.6, yF, 4.6, -1);
          solid([pt(-fw, vf), pt(fw, vf), pt(fw, -hw), pt(-fw, -hw)], y0, yS);
          door = pt(0, vf);
        } else {
          shopFront(P, Q, out, yS);
        }
        box('marble', pt, uc - aw - 0.3, uc + aw + 0.3, hw * sv - 0.3, hw * sv + 0.3, yS - 0.35, yS + 0.05, 'travRoof');
        mkLunette((s, xx) => pt(uc + xx, s), hw * sv, -sv, MHALL.rA, yS, 12, 'vGlassW', 'marble', true);
      }
      const Fa = (s, xx) => pt(uc + xx, s);
      mkBarrel(Fa, -hw, hw, MHALL.rA, yS, 12, k => (k === 5 || k === 6 ? 'vGlassRoof' : 'vVerd'));
      mkRibs(Fa, -hw, hw, MHALL.rA, yS, 12, 4.4, 0.3);
      solid([pt(uc - aw, -hw), pt(uc + aw, -hw), pt(uc + aw, hw), pt(uc - aw, hw)], y0, yS + MHALL.rA);
    }
    // the nave's vault: verdigris, a glass ridge, bronze ribs
    const Fn = (s, xx) => pt(s, xx);
    mkBarrel(Fn, -H, H, MHALL.rN, yS, 16, k => (k >= 6 && k <= 9 ? 'vGlassRoof' : 'vVerd'));
    mkRibs(Fn, -H, H, MHALL.rN, yS, 16, 5.2, 0.35);
    for (const sv of [-1, 1]) box('marble', pt, -H, H, nv * sv - 0.3, nv * sv + 0.3, yS - 0.35, yS + 0.05, null);
    solid([pt(-H, -nv), pt(H, -nv), pt(H, nv), pt(-H, nv)], y0, yS + MHALL.rN);
    for (const sv of [-1, 1]) solid([pt(-H, nv * sv), pt(H, nv * sv), pt(H, hw * sv), pt(-H, hw * sv)], y0, yA);
    mkLog('halls');
    mkLog(short ? 'hallsShort' : 'hallsFull');
    return {
      pt,
      yF,
      L: Lh,
      poly: [pt(-H, -hw - 1.5), pt(H, -hw - 1.5), pt(H, hw), pt(-H, hw)],
      door
    };
  };
