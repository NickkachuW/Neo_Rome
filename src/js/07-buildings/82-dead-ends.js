  /* ================= dead ends (Nicolas, 16 Dec 2026) =================
     A street, alley or walkway that stops in nothing (deadEnds, 01-map/heights-paths.js) gets an ending, chosen by where
     it is and then by hash2 of its tip (sketches: docs/dead-ends/):
     - between buildings: A a fountain niche (a small nymphaeum closing the way), B a pocket park on its last 8 m (only
       where the way runs at least 20 m from its last junction), or C a wall of neon adverts over a bar (only in the
       Stacked insulae, the Works and the Market quarter, where the light rule allows adverts);
     - where it runs out into the pines (the fishbone's ribs and the upper ends of its spines): D a round terrace among
       the first trees, with a curved bench and a spring, a bench and a crossroads shrine, or only a lamp, and a
       footpath going on;
     - in the Villas and on a walkway: a quiet one, a small fountain and a bench, no neon.
     All stand on the way's own strip, so they need nothing from the lots either side. Everything is in the frame of the
     tip: u across the way, v on past the tip. Light: red-orange and amber only. Counts in W3.deadLog. */
  if (REST) {
    // set afresh by every build of what is not a block, so nothing is left over from the city before
    W3.deadLog = [];
    W3.deadTrim = new Map(); // road -> [metres at its start, at its end] the crowd keeps off (crowdBuildNet)
  }
  if (ROME && REST) {
    const prOf = new Map(W3.profiles.map(o => [o.p, o.pr]));
    const DE_AWN = ['awnR', 'awnW'];
    // a piece of a ring round (uc, vc) from angle a0 to a1 (0 = +u, a quarter turn = +v), r0 to r1, y0 to y1
    const deArc = (f, key, roofKey, uc, vc, r0, r1, a0, a1, y0, y1, n, noSolid) => {
      for (let i = 0; i < n; i++) {
        const b0 = a0 + ((a1 - a0) * i) / n,
          b1 = a0 + ((a1 - a0) * (i + 1)) / n,
          Q = (r, a) => f(uc + Math.cos(a) * r, vc + Math.sin(a) * r),
          A = Q(r0, b0),
          B2 = Q(r1, b0),
          C = Q(r1, b1),
          D = Q(r0, b1),
          mid = Q((r0 + r1) / 2, (b0 + b1) / 2);
        wall(key, B2, C, y0, y1, y0, mid);
        wall(key, A, D, y0, y1, y0, mid);
        if (i === 0) wall(key, A, B2, y0, y1, y0, mid);
        if (i === n - 1) wall(key, D, C, y0, y1, y0, mid);
        if (roofKey) flatUV(roofKey, [A, B2, C, D], y1);
        if (!noSolid) solid([A, B2, C, D], y0 - 0.5, y1);
      }
    };
    // a flat ring strip standing upright in the plane v (a tube of light round an arch): centre (uc, yc)
    const deTube = (f, key, uc, v, yc, r0, r1, a0, a1, n) => {
      for (let i = 0; i < n; i++) {
        const b0 = a0 + ((a1 - a0) * i) / n,
          b1 = a0 + ((a1 - a0) * (i + 1)) / n,
          Q = (r, a) => P3(f(uc + Math.cos(a) * r, v), yc + Math.sin(a) * r);
        quad('W:' + key, Q(r0, b0), Q(r1, b0), Q(r1, b1), Q(r0, b1), Z2, Z2, Z2, Z2);
      }
    };
    // a bronze lamp post with an amber head
    const deLamp = (f, u, v, y, h) => {
      box('bronzeP', f, u - 0.07, u + 0.07, v - 0.07, v + 0.07, y, y + h, null);
      box('bronzeP', f, u - 0.2, u + 0.2, v - 0.2, v + 0.2, y + h, y + h + 0.06, 'bronzeR');
      box('neonG', f, u - 0.15, u + 0.15, v - 0.15, v + 0.15, y + h + 0.06, y + h + 0.42, null);
      box('bronzeP', f, u - 0.22, u + 0.22, v - 0.22, v + 0.22, y + h + 0.42, y + h + 0.5, 'bronzeR');
      solid([f(u - 0.12, v - 0.12), f(u + 0.12, v - 0.12), f(u + 0.12, v + 0.12), f(u - 0.12, v + 0.12)], y, y + h);
    };
    // a stone bench with a back, its seat toward -v when turn is 0, toward +u or -u when turn is 1 or -1
    const deBench = (f, u, v, y, len, turn) => {
      const B = (k, a0, a1, b0, b1, y0, y1, rk) =>
        turn
          ? box(k, f, u + turn * b0, u + turn * b1, v + a0, v + a1, y + y0, y + y1, rk || null)
          : box(k, f, u + a0, u + a1, v - b1, v - b0, y + y0, y + y1, rk || null);
      const h = len / 2;
      for (const s of [-1, 1]) B('marble', s * (h - 0.25) - 0.12, s * (h - 0.25) + 0.12, 0.05, 0.5, -0.4, 0.38);
      B('marble', -h, h, 0, 0.55, 0.38, 0.48, 'travRoof');
      B('marble', -h, h, -0.14, 0, 0.38, 1.0, 'travRoof');
      const c = turn
        ? [f(u, v - h), f(u + turn * 0.55, v - h), f(u + turn * 0.55, v + h), f(u, v + h)]
        : [f(u - h, v - 0.55), f(u + h, v - 0.55), f(u + h, v), f(u - h, v)];
      solid(c, y - 0.4, y + 0.48);
    };
    // the plain walls either side of a screen w wide, set back from its face: they close whatever gap is left to the
    // house fronts (which stand about hw from the middle, some of them further back behind an arcade)
    const deWings = (f, g, hw, w, v0, v1, H, key) => {
      for (const s of [-1, 1]) {
        const a = s * (w / 2 - 0.05),
          b = s * (hw + 0.9),
          c = box(key, f, Math.min(a, b), Math.max(a, b), v0, v1, g - 1.5, g + H, null);
        box('marble', f, Math.min(a, b), Math.max(a, b), v0 - 0.06, v1 + 0.06, g + H, g + H + 0.18, 'travRoof');
        solid(c, g - 1.5, g + H + 0.18);
      }
    };

    /* A: the fountain niche. A marble screen 8 m tall closes the way: an arched niche with a bronze figure, water
       falling from it into a half-round basin with a rim to sit on, two columns, an inscription and a pediment, one
       red-orange tube round the arch and two bronze lamps. */
    const deFountain = (f, g, hw, h) => {
      const w = clamp(2 * hw - 0.3, 5.7, 8.4),
        a = w / 2,
        v0 = 0.6,
        v1 = 1.9,
        H = 6.0,
        r = 1.15,
        yS = 3.4,
        B = (key, u0, u1, b0, b1, y0, y1, rk) => box(key, f, u0, u1, b0, b1, g + y0, g + y1, rk || null),
        P = (u, v, y) => P3(f(u, v), g + y);
      B('marble', -a - 0.1, a + 0.1, v0 - 1.0, v1, -1.5, 0.18, 'travRoof'); // the step it stands on
      B('blockStone', -a, a, v0 + 0.8, v1, 0.18, H);
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(w, 0);
      sh.lineTo(w, H - 0.18);
      sh.lineTo(0, H - 0.18);
      sh.lineTo(0, 0);
      const hp = new THREE.Path();
      hp.moveTo(a - r, 0.6);
      hp.lineTo(a + r, 0.6);
      hp.lineTo(a + r, yS);
      hp.absarc(a, yS, r, 0, Math.PI, false);
      hp.lineTo(a - r, 0.6);
      sh.holes.push(hp);
      extrudeV(sh, 0.8, (u, v) => f(u - a, v), v0, g + 0.18, 'blockStone');
      quad(
        'W:loggiaDark',
        P(r, v0 + 0.79, 0.7),
        P(-r, v0 + 0.79, 0.7),
        P(-r, v0 + 0.79, yS + r + 0.2),
        P(r, v0 + 0.79, yS + r + 0.2),
        Z2,
        Z2,
        Z2,
        Z2
      );
      // the figure on its pedestal, and the water
      B('marble', -0.5, 0.5, v0 + 0.1, v0 + 0.78, 0.78, 1.5, 'travRoof');
      statue(f, 0, v0 + 0.45, g + 1.5, 0.62, 'bronzeP', { kind: 'neptune' });
      quad(
        'W:fall',
        P(-0.2, v0 + 0.15, 1.5),
        P(0.2, v0 + 0.15, 1.5),
        P(0.32, v0 - 0.55, 0.64),
        P(-0.32, v0 - 0.55, 0.64),
        Z2,
        Z2,
        Z2,
        Z2
      );
      deTube(f, 'neonP', 0, v0 - 0.02, g + yS + 0.18, r + 0.12, r + 0.2, 0, Math.PI, 14);
      sdGlow(f, 0, v0 + 0.77, g + 2.9, 1.9);
      // two columns on plinths carrying the entablature, the inscription, the pediment
      for (const s of [-1, 1]) {
        B('marble', s * (r + 0.75) - 0.36, s * (r + 0.75) + 0.36, v0 - 0.78, v0 - 0.06, 0.18, 0.7, 'travRoof');
        column(f, s * (r + 0.75), v0 - 0.42, g + 0.7, g + H, 0.25);
      }
      B('marble', -a - 0.05, a + 0.05, v0 - 0.8, v1, H, H + 0.9, 'travRoof');
      decal('in' + (((h * 977) | 0) % INSCR.length), f, -a + 0.45, a - 0.45, v0 - 0.82, g + H + 0.14, g + H + 0.76);
      pediment(f, -a - 0.05, a + 0.05, v0 - 0.8, v1, g + H + 1.3, 1.25, 'tile', { group: false });
      B('goldR', -0.18, 0.18, v0 - 0.6, v0 - 0.52, H + 1.55, H + 1.91);
      // the lamps
      for (const s of [-1, 1]) {
        const u = s * (a - 0.42);
        B('bronzeP', u - 0.05, u + 0.05, v0 - 0.3, v0, 2.5, 2.56);
        B('bronzeP', u - 0.12, u + 0.12, v0 - 0.38, v0 - 0.14, 2.56, 2.62, 'bronzeR');
        B('sdFlame', u - 0.05, u + 0.05, v0 - 0.31, v0 - 0.21, 2.62, 2.86);
        sdGlow(f, u, v0 - 0.02, g + 2.8, 1.1);
      }
      // the basin
      const R = Math.min(2.0, a - 0.75),
        vc = v0 - 0.2,
        N = 14,
        arc = rr => {
          const p = [];
          for (let i = 0; i <= N; i++) {
            const t = Math.PI + (Math.PI * i) / N;
            p.push(f(Math.cos(t) * rr, vc + Math.sin(t) * rr));
          }
          return p;
        },
        O = arc(R),
        I = arc(R - 0.32);
      for (let i = 0; i < N; i++) {
        wall('marble', O[i], O[i + 1], g - 0.6, g + 0.8, g, f(0, vc - 0.5));
        wall('marble', I[i + 1], I[i], g + 0.55, g + 0.8, g, O[i]);
        flatUV('travRoof', [O[i], O[i + 1], I[i + 1], I[i]], g + 0.8);
      }
      flatUV('waterR', I, g + 0.62);
      solid(O, g - 1, g + 0.8);
      solid([f(-a, v0 - 0.05), f(a, v0 - 0.05), f(a, v1), f(-a, v1)], g - 1.5, g + H + 2.2);
      deWings(f, g, hw, w, v0 + 0.55, v0 + 1.0, H + 0.9, 'blockStone');
    };

    /* B: the pocket park. The paving stops at a kerb and the last 8 m is gravel: clipped beds along both walls, lemon
       trees in pots at the kerb, one umbrella pine, a bench under an old garden fresco on the wall that closes it, the
       crossroads shrine in a corner and a string of small lamps. */
    const dePark = (f, g, hw, h, zt) => {
      const a = hw - 0.12,
        L = 8,
        v1 = 0.9,
        y = g + 0.1,
        B = (key, u0, u1, b0, b1, y0, y1, rk) => box(key, f, u0, u1, b0, b1, g + y0, g + y1, rk || null);
      /* on a sloping way the garden, level at the end's height, stood up to 1.8 m over the road at its kerb: steps up
         from the road into it there (street check, 20 Dec 2026) */
      const kq = f(0, -L - 0.3),
        kl = levelYAt(kq[0], kq[1]),
        gK = kl === null ? hAt(kq[0], kq[1]) : kl,
        nS = y - gK > 0.4 ? Math.min(12, Math.ceil((y - gK) / 0.18)) : 0,
        vS = -L + nS * 0.3;
      B('marble', -a, a, -L - 0.22, -L, -0.5, nS ? gK - g + 0.17 : 0.17, 'travRoof');
      // the steps between two raised planters, which carry the pots and lemon trees at the kerb
      const aS = nS ? Math.max(0.8, a - 1.25) : a;
      for (let k = 0; k < nS; k++) {
        const yk = gK + ((y - gK) * (k + 1)) / nS;
        solid(box('marble', f, -aS, aS, -L + k * 0.3, -L + (k + 1) * 0.3, g - 1, yk, 'travRoof'), g - 1, yk);
      }
      if (nS)
        for (const sg of [-1, 1]) {
          const p0 = Math.min(sg * aS, sg * a),
            p1 = Math.max(sg * aS, sg * a);
          solid(box('marble', f, p0, p1, -L, vS, g - 1, y, 'hedgeTop'), g - 1, y);
        }
      const G = [f(-aS, vS), f(aS, vS), f(aS, v1), f(-aS, v1)];
      flatUV('gravel', G, y);
      if (nS)
        for (const [p0, p1] of [
          [-a, -aS],
          [aS, a]
        ])
          flatUV('gravel', [f(p0, vS), f(p1, vS), f(p1, v1), f(p0, v1)], y);
      solid([f(-a, vS), f(a, vS), f(a, v1), f(-a, v1)], g - 1, y);
      // the wall that closes it: brick, a garden fresco, a coping
      const Hw = 5.6,
        wb = B('bathBrick', -hw - 0.9, hw + 0.9, v1, v1 + 0.5, -1.5, Hw);
      wall(
        'myth' + (((h * 571) | 0) % WALLART.MYTHS),
        f(-a + 0.3, v1 - 0.03),
        f(a - 0.3, v1 - 0.03),
        g + 0.2,
        g + Hw - 0.1,
        g - 1,
        f(0, v1 + 1)
      );
      B('marble', -hw - 0.9, hw + 0.9, v1 - 0.08, v1 + 0.58, Hw, Hw + 0.2, 'travRoof');
      solid(wb, g - 1.5, g + Hw + 0.2);
      // beds along both walls, lemon trees at the kerb
      const bw = Math.min(0.95, hw * 0.3);
      for (const s of [-1, 1]) {
        const u0 = s * (a - bw),
          u1 = s * a;
        B('marble', Math.min(u0, u1) - 0.05, Math.max(u0, u1) + 0.05, -L + 0.75, -1.55, 0.1, 0.36);
        B('hedge', Math.min(u0, u1), Math.max(u0, u1), -L + 0.8, -1.6, 0.3, 0.95, 'hedgeTop');
        B('ochreR', s * (a - 0.62) - 0.26, s * (a - 0.62) + 0.26, -L + 0.12, -L + 0.64, 0.16, 0.66, 'travRoof');
        vTree(f, s * (a - 0.62), -L + 0.38, g + 0.6, 0.5);
      }
      deBench(f, -0.2, v1 - 0.1, y, Math.min(2.6, 2 * a - 3.2), 0);
      crossShrine(...f(a - 0.95, v1 - 0.05), Math.atan2(f(0, -1)[1] - f(0, 0)[1], f(0, -1)[0] - f(0, 0)[0]), y);
      // the pine, a little off the middle
      const tp = f(-0.5, -L * 0.52);
      W3.restTrees.push({ x: tp[0], z: tp[1], y, conifer: false, wild: false, r: 0.02 + 0.2 * h, zt, sp: 'pine' });
      solid(
        [
          f(-0.75, -L * 0.52 - 0.25),
          f(-0.25, -L * 0.52 - 0.25),
          f(-0.25, -L * 0.52 + 0.25),
          f(-0.75, -L * 0.52 + 0.25)
        ],
        y,
        y + 8
      );
      // a string of small lamps across the garden, sagging in the middle
      for (let i = 0; i <= 8; i++) {
        const t = i / 8,
          u = -a + 2 * a * t,
          yy = 4.6 - 1.1 * Math.sin(Math.PI * t);
        B('neonG', u - 0.06, u + 0.06, -2.56, -2.44, yy, yy + 0.14);
        if (i < 8) {
          const u2 = -a + 2 * a * (t + 0.125),
            y2 = 4.6 - 1.1 * Math.sin(Math.PI * (t + 0.125));
          quad(
            'W:bronzeP',
            P3(f(u, -2.5), g + yy + 0.14),
            P3(f(u2, -2.5), g + y2 + 0.14),
            P3(f(u2, -2.5), g + y2 + 0.17),
            P3(f(u, -2.5), g + yy + 0.17),
            Z2,
            Z2,
            Z2,
            Z2
          );
        }
      }
      sdGlow(f, a - 0.9, v1 - 0.5, g + 1.6, 1.2);
    };

    /* C: the wall of neon adverts. A blind brick wall closes the way, stacked with lit boards from 3 m up to its
       coping: a wide screen, the THERMAE and CAVPONA tubes either side of a screen and a painted trade, another screen
       below; at its foot a bar counter under a striped awning, and a doorway with a lamp. */
    const deAdverts = (f, g, hw, h) => {
      const w = clamp(2 * hw - 0.3, 5.7, 8.4),
        a = w / 2,
        k = w / 5.7,
        v0 = 0.6,
        v1 = 1.3,
        H = 9.4 + 2.6 * k + 0.6,
        B = (key, u0, u1, b0, b1, y0, y1, rk) => box(key, f, u0, u1, b0, b1, g + y0, g + y1, rk || null),
        n = (h * 6) | 0,
        scr = i => 'scr' + ((n + i) % 3);
      const wb = B('bathBrick', -a, a, v0, v1, -1.5, H);
      B('marble', -a - 0.06, a + 0.06, v0 - 0.08, v1 + 0.08, H, H + 0.22, 'travRoof');
      solid(wb, g - 1.5, g + H + 0.22);
      // a board: a bronze frame proud of the wall, the sign on it
      const board = (key, u0, u1, y0, y1, uvr) => {
        B('bronzeP', u0 - 0.09, u1 + 0.09, v0 - 0.1, v0, y0 - 0.09, y1 + 0.09);
        decal(key, f, u0, u1, v0 - 0.115, g + y0, g + y1, 0, uvr);
      };
      // the top board is a light mosaic (a scene by h), the middle one the eagle (signs-anim.js; Nicolas, 19 Dec 2026)
      board(SIGNANIM.key(h, n % SIGNANIM.NSC === 1 ? 0 : n % SIGNANIM.NSC), -2.6 * k, 2.6 * k, 9.1, 9.1 + 2.6 * k);
      board('vsR2A0', -2.6 * k, -2.6 * k + 0.68, 5.2, 8.8, R2SIGNS.cell('vsR2', 0));
      board('vsR2A1', 2.6 * k - 0.68, 2.6 * k, 5.2, 8.8, R2SIGNS.cell('vsR2', 1));
      board(SIGNANIM.key(h, 1), -1.7, 1.7, 7.1, 8.8);
      board('trades', -1.7, 1.7, 5.2, 6.9, R2SIGNS.cell('trades', ((h * 180) | 0) % 18));
      board(scr(2), -1.9, 1.9, 3.1, 5.0);
      if (k > 1.2)
        for (const s of [-1, 1]) {
          const u = s * (2.6 * k - 1.4);
          board('vs' + (s > 0 ? 2 : 3), u - 0.225, u + 0.225, 5.2, 8.8);
        }
      sdGlow(f, 0, v0 - 0.13, g + 10.2, 3.2);
      sdGlow(f, 0, v0 - 0.13, g + 6.9, 3.0);
      sdGlow(f, 0, v0 - 0.13, g + 4.0, 2.4);
      // the bar: a counter under a striped awning on bronze posts, jars, two stools, a lantern
      const u0 = -a + 0.25,
        u1 = Math.min(u0 + 3.2, a - 1.9);
      solid(B('ochreR', u0 + 0.15, u1 - 0.15, -1.05, -0.45, -0.3, 1.0, 'travRoof'), g - 0.3, g + 1.3); // a barrier, not a step
      for (let i = 0, u = u0; u < u1 - 0.01; i++, u += 0.4) {
        const ub = Math.min(u1, u + 0.4),
          c = 'W:' + DE_AWN[i % 2];
        quad(
          c,
          P3(f(u, v0 - 0.02), g + 2.95),
          P3(f(ub, v0 - 0.02), g + 2.95),
          P3(f(ub, -1.7), g + 2.3),
          P3(f(u, -1.7), g + 2.3),
          Z2,
          Z2,
          Z2,
          Z2
        );
        quad(
          c,
          P3(f(u, -1.7), g + 2.3),
          P3(f(ub, -1.7), g + 2.3),
          P3(f(ub, -1.7), g + 2.05),
          P3(f(u, -1.7), g + 2.05),
          Z2,
          Z2,
          Z2,
          Z2
        );
      }
      for (const u of [u0 + 0.05, u1 - 0.05]) B('bronzeP', u - 0.04, u + 0.04, -1.7, -1.62, 0, 2.3);
      B('bronzeP', u0 + 0.5, u0 + 0.72, -0.9, -0.68, 1.0, 1.36, 'bronzeR');
      B('ochreR', u0 + 1.2, u0 + 1.5, -0.92, -0.62, 1.0, 1.42, 'travRoof');
      B('bronzeP', u1 - 0.9, u1 - 0.66, -0.88, -0.64, 1.0, 1.3, 'bronzeR');
      for (const u of [u0 + 0.8, u0 + 2.0])
        if (u < u1 - 0.3) B('bronzeP', u - 0.19, u + 0.19, -1.75, -1.37, 0, 0.55, 'bronzeR');
      B('neonT', (u0 + u1) / 2 - 0.12, (u0 + u1) / 2 + 0.12, -0.95, -0.71, 1.82, 2.08, 'travRoof');
      // the doorway
      const d0 = Math.max(u1 + 0.35, a - 1.75),
        d1 = a - 0.35;
      if (d1 - d0 > 0.9) {
        B('marble', d0 - 0.14, d1 + 0.14, v0 - 0.07, v0, 0, 2.62);
        decal('loggiaDark', f, d0, d1, v0 - 0.08, g, g + 2.5);
        B('neonG', (d0 + d1) / 2 - 0.12, (d0 + d1) / 2 + 0.12, v0 - 0.22, v0 - 0.08, 2.66, 2.86);
        sdGlow(f, (d0 + d1) / 2, v0 - 0.1, g + 1.6, 1.3);
      }
      deWings(f, g, hw, w, v0 + 0.1, v0 + 0.55, H, 'bathBrick');
    };

    /* D: the rib tip in the pines. The paving runs out into a round terrace 6.6 m across: a curved stone bench with a
       high back toward the trees (an exedra), and by hash a spring (a rough stone with a bronze mask ringed by one
       red-orange tube, water into a small basin), the crossroads shrine, or only a lamp; two lamp posts at its mouth;
       a footpath on into the pines. Where the ground stands higher than the terrace its edge is a retaining wall,
       where it falls away a parapet. */
    const deGrove = (f, g, hw, h) => {
      const R = 3.3,
        vc = R - 0.3,
        y = g + 0.06,
        N = 24,
        C = f(0, vc),
        mode = h < 0.5 ? 0 : h < 0.83 ? 1 : 2,
        at = (r, t) => f(Math.cos(t) * r, vc + Math.sin(t) * r),
        ang = i => (2 * Math.PI * i) / N,
        th = [];
      let lo = g,
        hi = -1e9;
      for (let i = 0; i < N; i++) {
        const q = at(R + 0.45, ang(i + 0.5));
        th.push(hAt(q[0], q[1]));
        lo = Math.min(lo, th[i]);
        hi = Math.max(hi, th[i]);
      }
      hi = Math.max(hi, hAt(C[0], C[1]));
      const ringP = ring(f, 0, vc, R, N, 0).map(q => [q[0], q[2]]);
      loft([ring(f, 0, vc, R, N, lo - 0.8), ring(f, 0, vc, R, N, y)], 'blockStone', 'travRoof', lo - 0.8, true);
      flatUV(
        'cotto',
        ring(f, 0, vc, 1.15, 16, 0).map(q => [q[0], q[2]]),
        y + 0.012
      );
      solid(ringP, lo - 0.8, y);
      // the paving between the way's square end and the round of the terrace, spread a little to both sides
      box('blockStone', f, -hw - 1.2, hw + 1.2, -0.25, vc, lo - 0.8, y - 0.02, 'travRoof');
      /* Where the ground stands higher than the terrace it is cut away (the terrain's dig mask). The mask's pixels are
         0.8 m, so a cut reaches that far past its edge: where the ground is higher the cut goes to the edge and a
         thick retaining wall covers what it takes beyond (below); where it is not, the cut stays inside the edge, or
         a hole in the ground would show the sky beside the terrace. */
      const mouth = Math.asin(Math.min(0.95, (hw + 0.3) / R)), // the opening toward the way, as an angle either side of -v
        inMouth = t => Math.abs(Math.atan2(Math.sin(t + Math.PI / 2), Math.cos(t + Math.PI / 2))) < mouth,
        high = th.map((t, i) => t > y + 0.04 && !inMouth(ang(i + 0.5)));
      if (hi > y + 0.04) {
        const dig = [];
        for (let i = 0; i < N; i++) dig.push(at(high[i] && high[(i + N - 1) % N] ? R + 0.12 : R - 0.5, ang(i)));
        vDig(dig);
        vDig([f(-hw + 0.6, 0.4), f(hw - 0.6, 0.4), f(hw - 0.6, vc), f(-hw + 0.6, vc)]);
        // a low wall along the paving's side where the ground stands over it there
        for (const sd of [-1, 1]) {
          const tS = Math.max(hAt(...f(sd * (hw - 0.2), 0.5)), hAt(...f(sd * (hw - 0.2), 1.9))) - y;
          if (tS < 0.1) continue;
          const u0 = sd * (hw - 0.8),
            u1 = sd * (hw + 0.2),
            c = box('blockStone', f, Math.min(u0, u1), Math.max(u0, u1), -0.2, 2.1, y, y + tS + 0.4, 'travRoof');
          solid(c, y, y + tS + 0.4);
        }
      }
      // the gap for the footpath, on the side where the ground is nearest the terrace's level
      const iR = N - 1, // just right of +u
        iL = N / 2,
        side = Math.abs(th[iR] - y) <= Math.abs(th[iL] - y) ? iR : iL,
        path = Math.abs(th[side] - y) < 1.1 ? side : -1,
        bench = t => mode < 2 && t > 0.42 && t < Math.PI - 0.42;
      // the edge: the bench's back, a retaining wall, or a parapet over a drop
      for (let i = 0; i < N; i++) {
        const t = ang(i + 0.5);
        if (inMouth(t) || i === path) continue;
        const up = th[i] - y,
          hb = Math.max(bench(t) ? 1.8 : 0, up > 0.1 ? up + 0.4 : 0, up < -0.9 ? 1.25 : 0);
        if (hb <= 0) continue;
        deArc(f, 'blockStone', 'travRoof', 0, vc, R - 0.3, up > 0.04 ? R + 0.95 : R, ang(i), ang(i + 1), y, y + hb, 1);
      }
      if (mode < 2) {
        // the seat, on a low step
        deArc(f, 'marble', 'travRoof', 0, vc, R - 0.98, R - 0.3, 0.42, Math.PI - 0.42, y, y + 0.46, 9);
      }
      if (mode === 0) {
        // the spring: a rough stone, a bronze mask, the tube of light, water into a round basin
        const vs = vc + 1.35,
          S6 = (r, yy, tw) => ring(frame(...f(0, vs), tw), 0, 0, r, 6, y + yy);
        loft(
          [S6(0.72, 0, 0.3), S6(0.62, 1.1, 0.5), S6(0.4, 2.0, 0.9), S6(0.16, 2.35, 1.2)],
          'blockStone',
          'travRoof',
          y,
          true
        );
        solid(
          S6(0.72, 0, 0.3).map(q => [q[0], q[2]]),
          y,
          y + 2.3
        );
        box('bronzeP', f, -0.19, 0.19, vs - 0.66, vs - 0.54, y + 1.12, y + 1.52, 'bronzeR');
        box('goldR', f, -0.05, 0.05, vs - 0.7, vs - 0.66, y + 1.2, y + 1.28, null);
        deTube(f, 'neonP', 0, vs - 0.68, y + 1.32, 0.34, 0.4, -0.35, Math.PI + 0.35, 14);
        quad(
          'W:fall',
          P3(f(-0.07, vs - 0.7), y + 1.2),
          P3(f(0.07, vs - 0.7), y + 1.2),
          P3(f(0.1, vs - 1.15), y + 0.44),
          P3(f(-0.1, vs - 1.15), y + 0.44),
          Z2,
          Z2,
          Z2,
          Z2
        );
        const vb = vs - 1.3,
          Rb = (r, yy) => ring(f, 0, vb, r, 14, y + yy);
        loft([Rb(0.72, 0), Rb(0.72, 0.5), Rb(0.56, 0.5), Rb(0.56, 0.42)], 'marble', 'waterR', y, true);
        solid(
          Rb(0.72, 0).map(q => [q[0], q[2]]),
          y,
          y + 0.5
        );
        sdGlow(f, 0, vs - 0.7, y + 1.4, 1.0);
      } else if (mode === 1) {
        const b = f(0, vc + R - 1.15);
        crossShrine(b[0], b[1], Math.atan2(f(0, -1)[1] - f(0, 0)[1], f(0, -1)[0] - f(0, 0)[0]), y);
      } else deLamp(f, 0, vc + 0.4, y, 3.4);
      // two lamp posts at the mouth
      const ul = Math.min(R - 0.7, hw - 0.4);
      for (const s of [-1, 1]) deLamp(f, s * ul, vc - Math.sqrt((R - 0.4) ** 2 - ul * ul), y, 3.0);
      W3.clearings.push([C[0], C[1], R + 1.6]);
      // the footpath: gravel, 1.3 m wide, bending away into the trees on the ground as it lies
      if (path >= 0) {
        const t0 = ang(path + 0.5),
          sg = path === iR ? 1 : -1,
          pts = [];
        for (let i = 0; i <= 9; i++) {
          const t = t0 + sg * 0.11 * i,
            q = at(R - 0.1 + i * 1.5, t);
          pts.push([q, [Math.cos(t + sg * 0.5), Math.sin(t + sg * 0.5)]]);
        }
        for (let i = 0; i < 9; i++) {
          const E = (j, s) => {
            const [q] = pts[j],
              n = pts[Math.min(9, j + 1)][0],
              p = pts[Math.max(0, j - 1)][0],
              l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1,
              x = q[0] - ((n[1] - p[1]) / l) * 0.65 * s,
              z = q[1] + ((n[0] - p[0]) / l) * 0.65 * s;
            return [x, j === 0 ? y + 0.02 : hAt(x, z) + 0.14, z];
          };
          const A = E(i, -1),
            B2 = E(i, 1),
            D = E(i + 1, -1),
            C2 = E(i + 1, 1);
          quad('R:gravel', A, B2, C2, D, [0, i * 1.5], [1.3, i * 1.5], [1.3, i * 1.5 + 1.5], [0, i * 1.5 + 1.5]);
          quad('R:gravel', D, C2, B2, A, [0, i * 1.5 + 1.5], [1.3, i * 1.5 + 1.5], [1.3, i * 1.5], [0, i * 1.5]);
          W3.clearings.push([pts[i + 1][0][0], pts[i + 1][0][1], 1.7]);
        }
      }
      return mode + (path >= 0 ? 'p' : '');
    };

    /* The quiet ending (the Villas, a walkway): a small round fountain on a stone floor, a bench or two, and at the
       end of a villa street a pair of cypresses. No neon. */
    const deQuiet = (f, g, hw) => {
      const wide = hw > 3,
        r = wide ? 1.5 : 0.95,
        vc = r + 0.9,
        c = f(0, vc),
        y = Math.max(g, hAt(c[0], c[1]) + 0.03),
        Rf = r + (wide ? 1.9 : 0.75);
      let lo = y;
      for (let i = 0; i < 12; i++) {
        const q = f(Math.cos((i * Math.PI) / 6) * Rf, vc + Math.sin((i * Math.PI) / 6) * Rf);
        lo = Math.min(lo, hAt(q[0], q[1]));
      }
      loft([ring(f, 0, vc, Rf, 18, lo - 0.6), ring(f, 0, vc, Rf, 18, y)], 'blockStone', 'travRoof', lo - 0.6, true);
      solid(
        ring(f, 0, vc, Rf, 18, 0).map(q => [q[0], q[2]]),
        lo - 0.6,
        y
      );
      vFountain(f, 0, vc, y, r);
      if (wide) {
        for (const s of [-1, 1]) {
          deBench(f, s * (r + 1.55), vc, y, 2.2, -s);
          vCypress(f, s * (hw - 0.9), 0.9, Math.max(g, hAt(...f(s * (hw - 0.9), 0.9))), 0.9);
        }
      } else deBench(f, 0, vc + r + 0.62, y, 1.7, 0);
      W3.clearings.push([c[0], c[1], Rf + 1.2]);
    };

    const nearMark = (x, z, pad) => {
      for (const m of S.marks) if (Math.hypot(x - m.x, z - m.y) < (MARKS[m.t] || MARKS.gate).r + pad) return true;
      return false;
    };
    for (const e of deadEnds()) {
      const pr = prOf.get(e.p);
      if (!pr || nearMark(e.x, e.y, 8)) continue;
      const k = e.end ? pr.sm.n - 1 : 0,
        g = pr.d[k] + 0.18, // about the top of the carriageway (roads.js lays it 0.14 to 0.22 over the profile)
        f = frame(e.x, e.y, Math.atan2(e.dy, e.dx) - Math.PI / 2),
        h = hash2(e.x * 0.37 + 3.9, e.y * 0.53 + 12.3), // salted so the showcase city's eight urban ends come out 3 A, 2 B, 3 C
        h2 = hash2(e.y * 0.91 + 4.4, e.x * 0.29 + 2.2),
        villa = e.beside === ZT.HOUSES || e.ahead === ZT.HOUSES;
      let kind,
        trim = 0;
      if (e.kind === 'foot' || (villa && e.ahead !== ZT.FOREST)) {
        kind = 'quiet';
        deQuiet(f, g, e.half);
      } else if (e.ahead === ZT.FOREST) {
        kind = 'grove' + deGrove(f, g, e.half, h);
      } else {
        const opts = ['A'];
        if (e.leg >= 20) opts.push('B');
        if (e.beside === ZT.OLD || e.beside === ZT.WORKS || e.beside === ZT.MARKET) opts.push('C');
        kind = opts[Math.min(opts.length - 1, (h * opts.length) | 0)];
        if (kind === 'A') deFountain(f, g, e.half, h2);
        else if (kind === 'B') dePark(f, g, e.half, h2, e.beside);
        else deAdverts(f, g, e.half, h2);
        trim = kind === 'B' ? 8.4 : 2.4;
      }
      if (trim) {
        const t = W3.deadTrim.get(e.p) || [0, 0];
        t[e.end] = trim;
        W3.deadTrim.set(e.p, t);
      }
      W3.deadLog.push([kind, +e.x.toFixed(1), +e.y.toFixed(1), +g.toFixed(1), e.kind, +e.leg.toFixed(1)]);
    }
  }
