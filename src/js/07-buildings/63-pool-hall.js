  /* ----- the pool hall (docs/pool-hall.md): the second bath house, one great room -----
     Same footprint as the baths, 104 x 70 m, and nothing like them: a single vaulted hall of thick tiled columns,
     free-form pools with raised rims winding between and around them, round hot tubs, four upper decks with small pools
     of their own and water falling from their edges, lockers in the two front corners, a lit shop at the far end.
     Quiet: warm lamps, no pipes, no neon. pt(u, v) as in the baths: the street is toward -v. */
  const POOLH = {
    // free-form pools: centre u, v, half-sizes, a seed for the outline
    pools: [
      [-33, -14.5, 11, 7, 0.4],
      [0, -25.5, 6, 4, 1.7],
      [24, -13, 12.5, 7.6, 2.9],
      [-38, 17.5, 7, 7, 4.0],
      [-14, 8, 10, 7, 5.2],
      [16, 17, 9, 5.5, 0.9],
      [43.6, 3, 4.5, 9, 2.2]
    ],
    // round hot tubs: u, v, radius
    tubs: [
      [-21, -3.5, 2.2],
      [7, -4, 2],
      [29, -28, 2.2],
      [-4, 19, 2.2],
      [-20, 27, 2],
      [45, -15, 1.8],
      [33, 28, 2],
      [-18, -27, 1.9]
    ],
    // upper decks between the columns: rectangle, its small pools, its stair [axis, start, direction, across from, to],
    // the gap in the rail where the stair arrives [edge, from, to], and where water falls [edge, from, to].
    // Edges: 0 = low v, 1 = high v, 2 = low u, 3 = high u.
    decks: [
      {
        r: [-39, -26, 0, 11.67],
        pools: [[-32.5, 6, 2.3]],
        stair: [0, -36, 1, -2, 0],
        gap: [0, -30, -28.6],
        fall: [1, -37.5, -33.5]
      },
      {
        r: [0, 26, -11.67, 0],
        pools: [
          [6.5, -6, 2.4],
          [19.5, -5.5, 2.1]
        ],
        stair: [0, 9, -1, 0, 2],
        gap: [1, 1.6, 3],
        fall: [0, 15, 21]
      },
      {
        r: [-26, -13, -23.33, -11.67],
        pools: [[-19.5, -17.5, 2.2]],
        stair: [1, -21, 1, -13, -11],
        gap: [3, -15, -13.6],
        fall: [2, -19.5, -15.5]
      },
      {
        r: [26, 39, 11.67, 23.33],
        pools: [[32.5, 17.5, 2.3]],
        stair: [0, 29, 1, 9.67, 11.67],
        gap: [0, 35, 36.4],
        fall: [2, 15, 19]
      }
    ],
    palms: [
      [-50, -22],
      [50, -22],
      [-50, 32],
      [50, 32],
      [-13, 31],
      [13, 31],
      [-28, -33],
      [28, -33]
    ]
  };
  const poolHall = (mk, g, pt) => {
    const { yF, yB, slab, run, stoop } = bathKit(mk, g, pt, {
      floor: 'nymFloor',
      ceil: 'nymCeil',
      wall: 'nymWall',
      jamb: 'nymStep',
      head: 'nymStep'
    });
    const yV = yF + 9.5, // where the vaults spring
      yH = yF + 14, // the ceiling
      yD = yF + 5, // the upper decks
      UP = [0, 1, 0],
      DN = [0, -1, 0],
      W2 = q => pt(q[0], q[1]),
      P3 = (q, y) => [pt(q[0], q[1])[0], y, pt(q[0], q[1])[1]],
      dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    // a closed, wobbling outline round (cx, cy); w = 0 gives an ellipse
    const blob = (cx, cy, a, b, seed, n, w) => {
      const o = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 2 * Math.PI,
          r = 1 + w * Math.sin(3 * t + seed) + 0.6 * w * Math.sin(5 * t + seed * 2.3);
        o.push([cx + a * r * Math.cos(t), cy + b * r * Math.sin(t)]);
      }
      return o;
    };
    const circle = (cx, cy, r, n) => blob(cx, cy, r, r, 0, n, 0);
    // a level polygon with holes, textured in the building's own metres, seen from above (UP) or below (DN)
    const sheet = (key, outer, holes, y, out, sc) => {
      const k = sc || 1,
        all = outer.concat(...holes),
        V = q => new THREE.Vector2(q[0], q[1]),
        uv = q => [q[0] * k, q[1] * k];
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(
        outer.map(V),
        holes.map(h => h.map(V))
      ))
        oquad('R:' + key, P3(all[a], y), P3(all[b], y), P3(all[c], y), null, out, [uv(all[a]), uv(all[b]), uv(all[c])]);
    };
    // an upright strip from p to q (in u, v), between two heights, turned to face the point `to`; texture along it
    // from u0 (by its length, or to u1)
    const strip = (key, p, q, y0, y1, to, u0, u1) => {
      const m = W2([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]),
        t = W2(to),
        ua = u0 || 0,
        ub = u1 === undefined ? ua + dist(p, q) : u1;
      oquad(
        'W:' + key,
        P3(p, y0),
        P3(q, y0),
        P3(q, y1),
        P3(p, y1),
        [t[0] - m[0], 0, t[1] - m[1]],
        [
          [ua, y0 - yF],
          [ub, y0 - yF],
          [ub, y1 - yF],
          [ua, y1 - yF]
        ]
      );
    };
    // the point as far beyond m as c is before it: what a face on the outside of a ring looks toward
    const beyond = (c, m) => [2 * m[0] - c[0], 2 * m[1] - c[1]];
    // a pool: water outline Wp, rim outline Rp (same number of points), centre c, sunk `depth` below the level y and
    // rimmed `rim` above it; y0 is where its bottom's solid starts; wl: the water level above y
    const basin = (Wp, Rp, c, y, rim, depth, y0, waterKey, wl) => {
      const n = Wp.length;
      solid(Rp.map(W2), y, y + rim, [Wp.map(W2)]);
      solid(Wp.map(W2), y0, y - depth);
      sheet('nymPoolTile', Wp, [], y - depth, UP);
      sheet(waterKey, Wp, [], y + wl, UP);
      let ua = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          mo = [(Rp[i][0] + Rp[j][0]) / 2, (Rp[i][1] + Rp[j][1]) / 2];
        strip('nymTile', Wp[i], Wp[j], y - depth, y + rim, c, ua);
        strip('nymTile', Rp[i], Rp[j], y, y + rim, beyond(c, mo), ua);
        oquad('R:nymTile', P3(Rp[i], y + rim), P3(Rp[j], y + rim), P3(Wp[j], y + rim), P3(Wp[i], y + rim), UP, [
          Rp[i],
          Rp[j],
          Wp[j],
          Wp[i]
        ]);
        ua += dist(Wp[i], Wp[j]);
      }
    };

    /* --- the floor, with every pool and tub cut out of it --- */
    const pools = POOLH.pools.map(p => ({
        c: [p[0], p[1]],
        W: blob(p[0], p[1], p[2], p[3], p[4], 28, 0.16),
        R: blob(p[0], p[1], p[2] + 0.8, p[3] + 0.8, p[4], 28, 0.16)
      })),
      tubs = POOLH.tubs.map(t => ({
        c: [t[0], t[1]],
        W: circle(t[0], t[1], t[2], 16),
        R: circle(t[0], t[1], t[2] + 0.6, 16)
      })),
      holes = pools.concat(tubs).map(b => b.W),
      outer = [
        [-52, -35],
        [52, -35],
        [52, 35],
        [-52, 35]
      ];
    solid(
      outer.map(W2),
      yB,
      yF,
      holes.map(h => h.map(W2))
    );
    box('marble', pt, -52, 52, -35, 35, yB, yF);
    sheet('nymFloor', outer, holes, yF, UP);
    for (const b of pools) basin(b.W, b.R, b.c, yF, 0.3, 0.8, yB, 'nymWater', 0.12);
    for (const b of tubs) basin(b.W, b.R, b.c, yF, 0.45, 0.6, yB, 'nymTub', 0.3);

    /* --- the columns: 2.2 m thick, tiled, some standing in the water; arches between them carry a flat ceiling --- */
    const US = [-39, -26, -13, 0, 13, 26, 39],
      VS = [-23.33, -11.67, 0, 11.67, 23.33],
      has = (i, j) => !(i === 3 && j === 4); // no column in front of the shop
    const tcol = (u, v) => {
      const wet = pools.some(b => pointInPoly(u, v, b.W)),
        yb = wet ? yF - 0.8 : yF,
        n = 16,
        A = circle(u, v, 1.1, n),
        B2 = circle(u, v, 1.38, n),
        C2 = circle(u, v, 1.42, n);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          m = [(A[i][0] + A[j][0]) / 2, (A[i][1] + A[j][1]) / 2],
          out = beyond([u, v], m);
        strip('nymCol', A[i], A[j], yb, yV - 0.5, out, i * 0.4, (i + 1) * 0.4);
        strip('nymStone', B2[i], B2[j], yb, yb + 0.5, out);
        oquad('R:nymStone', P3(B2[i], yb + 0.5), P3(B2[j], yb + 0.5), P3(A[j], yb + 0.5), P3(A[i], yb + 0.5), UP, [
          B2[i],
          B2[j],
          A[j],
          A[i]
        ]);
        strip('nymStone', C2[i], C2[j], yV - 0.5, yV, out);
        oquad('R:nymStone', P3(C2[i], yV - 0.5), P3(C2[j], yV - 0.5), P3(A[j], yV - 0.5), P3(A[i], yV - 0.5), DN, [
          C2[i],
          C2[j],
          A[j],
          A[i]
        ]);
      }
      solid(circle(u, v, 1.15, 8).map(W2), yb, yV);
    };
    for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if (has(i, j)) tcol(US[i], VS[j]);
    // an arch along u (ax 0, at v = c) or along v (ax 1, at u = c) from a0 to a1: a wall from the curve up to the
    // ceiling, 1.2 m thick
    const arch = (ax, c, a0, a1) => {
      const n = 10,
        h = 0.6,
        mid = (a0 + a1) / 2,
        hw = (a1 - a0) / 2,
        rise = Math.min(4, hw * 0.75),
        Q = (s, d) => (ax ? [c + d, s] : [s, c + d]),
        yy = s => yV + rise * Math.sqrt(Math.max(0, 1 - ((s - mid) / hw) ** 2));
      for (let k = 0; k < n; k++) {
        const s0 = a0 + ((a1 - a0) * k) / n,
          s1 = a0 + ((a1 - a0) * (k + 1)) / n,
          y0 = yy(s0),
          y1 = yy(s1);
        for (const d of [-h, h]) {
          const m = W2(Q((s0 + s1) / 2, d)),
            t = W2(Q((s0 + s1) / 2, 3 * d));
          oquad(
            'W:nymStone',
            P3(Q(s0, d), y0),
            P3(Q(s1, d), y1),
            P3(Q(s1, d), yH),
            P3(Q(s0, d), yH),
            [t[0] - m[0], 0, t[1] - m[1]],
            [
              [s0, y0 - yF],
              [s1, y1 - yF],
              [s1, yH - yF],
              [s0, yH - yF]
            ]
          );
        }
        oquad('W:nymStone', P3(Q(s0, -h), y0), P3(Q(s1, -h), y1), P3(Q(s1, h), y1), P3(Q(s0, h), y0), DN, [
          [s0, 0],
          [s1, 0],
          [s1, 1.2],
          [s0, 1.2]
        ]);
      }
    };
    for (let j = 0; j < 5; j++) {
      const at = US.filter((u, i) => has(i, j)),
        stops = [-51.6 - 1.1, ...at, 51.6 + 1.1]; // the end arches reach the walls
      for (let k = 0; k + 1 < stops.length; k++) arch(0, VS[j], stops[k] + 1.1, stops[k + 1] - 1.1);
    }
    for (let i = 0; i < 7; i++) {
      const at = VS.filter((v, j) => has(i, j)),
        stops = [-34.6 - 1.1, ...at, 34.6 + 1.1];
      for (let k = 0; k + 1 < stops.length; k++) arch(1, US[i], stops[k] + 1.1, stops[k + 1] - 1.1);
    }
    slab(-52, 52, -35, 35, yH + 0.6, 0.6, 'travRoof');

    /* --- the walls, the way in, the lockers, the shop --- */
    run(0, -52, 52, -35, yF, yH + 1.6, [[-6, 6, 6.5]], 'nymOut', 'nymWall');
    run(0, -52, 52, 35, yF, yH + 1.6, null, 'nymWall', 'nymOut');
    run(1, -35, 35, -52, yF, yH + 1.6, null, 'nymOut', 'nymWall');
    run(1, -35, 35, 52, yF, yH + 1.6, null, 'nymWall', 'nymOut');
    stoop(-6, 6, -35, -1);
    for (const s of [-1, 1]) {
      run(0, Math.min(s * 34, s * 52), Math.max(s * 34, s * 52), -25, yF, yF + 6);
      run(1, -35, -25, s * 34, yF, yF + 6, [[-31.5, -28.5, 3.2]]);
      slab(Math.min(s * 34, s * 52), Math.max(s * 34, s * 52), -35, -25, yF + 6.4, 0.4);
    }
    strip('nymShop', [10, 27], [-10, 27], yF, yF + 8, [0, 0], 0, 20);
    solid([W2([-10, 26.8]), W2([10, 26.8]), W2([10, 27.2]), W2([-10, 27.2])], yF, yF + 8);
    run(1, 27, 35, -10, yF, yF + 8);
    run(1, 27, 35, 10, yF, yF + 8);
    slab(-10, 10, 27, 35, yF + 8.4, 0.4);

    /* --- the upper decks: a thick slab between columns, small pools sunk into it, a stair, a rail, falling water --- */
    for (const D of POOLH.decks) {
      const [u0, u1, v0, v1] = D.r,
        rect = [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1]
        ],
        mid = [(u0 + u1) / 2, (v0 + v1) / 2],
        dp = D.pools.map(p => ({
          c: [p[0], p[1]],
          W: circle(p[0], p[1], p[2], 16),
          R: circle(p[0], p[1], p[2] + 0.5, 16)
        }));
      solid(
        rect.map(W2),
        yD - 1.3,
        yD,
        dp.map(b => b.W.map(W2))
      );
      sheet(
        'nymFloor',
        rect,
        dp.map(b => b.W),
        yD,
        UP
      );
      sheet('nymStone', rect, [], yD - 1.3, DN);
      for (let i = 0; i < 4; i++) {
        const p = rect[i],
          q = rect[(i + 1) % 4];
        strip('nymStone', p, q, yD - 1.3, yD, beyond(mid, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]));
      }
      for (const b of dp) basin(b.W, b.R, b.c, yD, 0.3, 0.8, yD - 1.3, 'nymTub', 0.15);
      // the rail on all four edges, open where the stair arrives
      const edge = e => (e < 2 ? [0, u0, u1, e ? v1 : v0] : [1, v0, v1, e === 3 ? u1 : u0]);
      for (let e = 0; e < 4; e++) {
        const [ax, a0, a1, c] = edge(e),
          parts =
            D.gap[0] === e
              ? [
                  [a0, D.gap[1]],
                  [D.gap[2], a1]
                ]
              : [[a0, a1]];
        for (const [s0, s1] of parts) {
          if (s1 - s0 < 0.1) continue;
          const r = ax ? [c - 0.07, c + 0.07, s0, s1] : [s0, s1, c - 0.07, c + 0.07];
          box('bronzeP', pt, r[0], r[1], r[2], r[3], yD + 0.95, yD + 1.1, 'bronzeR');
          solid([pt(r[0], r[2]), pt(r[1], r[2]), pt(r[1], r[3]), pt(r[0], r[3])], yD, yD + 1.4);
          for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / Math.max(1, Math.round((s1 - s0) / 1.6))) {
            const q = ax ? [c - 0.06, c + 0.06, s - 0.06, s + 0.06] : [s - 0.06, s + 0.06, c - 0.06, c + 0.06];
            box('bronzeP', pt, q[0], q[1], q[2], q[3], yD, yD + 0.95);
          }
        }
      }
      // the stair: 14 steps of 0.5 m, rising 5 m
      const [sx, sa, sd, c0, c1] = D.stair;
      for (let i = 0; i < 14; i++) {
        const a = sa + sd * 0.5 * i,
          b = sa + sd * 0.5 * (i + 1),
          y = yF + ((i + 1) * 5) / 14,
          r = sx ? [c0, c1, Math.min(a, b), Math.max(a, b)] : [Math.min(a, b), Math.max(a, b), c0, c1];
        solid(box('nymStep', pt, r[0], r[1], r[2], r[3], yF, y, 'nymStep'), yF, y);
      }
      // water falling from the edge into the pool below
      const [fe, f0, f1] = D.fall,
        [fx, , , fc] = edge(fe),
        off = fc + (fe === 0 || fe === 2 ? -0.35 : 0.35),
        F = s => (fx ? [off, s] : [s, off]);
      strip('nymFall', F(f0), F(f1), yF + 0.12, yD - 0.15, beyond(mid, F((f0 + f1) / 2)));
      strip('nymStone', F(f0), F(f1), yD - 0.15, yD, beyond(mid, F((f0 + f1) / 2)));
      {
        const e0 = fx ? [fc, f0] : [f0, fc],
          e1 = fx ? [fc, f1] : [f1, fc];
        oquad('R:nymTub', P3(e0, yD + 0.02), P3(e1, yD + 0.02), P3(F(f1), yD + 0.02), P3(F(f0), yD + 0.02), UP, [
          e0,
          e1,
          F(f1),
          F(f0)
        ]);
      }
    }

    /* --- palms in pots --- */
    for (const [u, v] of POOLH.palms) {
      const pot = circle(u, v, 0.7, 8);
      for (let i = 0; i < 8; i++) strip('nymStone', pot[i], pot[(i + 1) % 8], yF, yF + 1, beyond([u, v], pot[i]));
      sheet('nymStone', pot, [], yF + 1, UP);
      solid(pot.map(W2), yF, yF + 1);
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * 2 * Math.PI + hash2(u, v + k) * 0.5,
          len = 2.4 + hash2(k, u) * 0.9,
          S = t => {
            const o = len * t,
              w = 0.42 * (1 - t) + 0.05,
              cx = u + Math.cos(a) * o,
              cy = v + Math.sin(a) * o,
              y = yF + 1 + 2.6 * t - 2.7 * t * t;
            return [
              P3([cx - Math.sin(a) * w, cy + Math.cos(a) * w], y),
              P3([cx + Math.sin(a) * w, cy - Math.cos(a) * w], y)
            ];
          };
        for (let q = 0; q < 4; q++) {
          const s0 = S(q / 4),
            s1 = S((q + 1) / 4);
          quad('W:nymPalm', s0[0], s0[1], s1[1], s1[0], Z2, Z2, Z2, Z2);
        }
      }
    }
    lifePoolHall(pt, yF, yD, POOLH); // the people inside (crowd-interiors.js)
  };
