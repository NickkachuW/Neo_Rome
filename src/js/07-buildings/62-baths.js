  /* ----- what the bath buildings share (62-baths.js, 63-pool-hall.js): a level floor that clears the ground, textured
     floors and ceilings, walls with doorways and a material per face, steps down to the street -----
     M: the default materials { floor, ceil, wall }. */
  const bathKit = (mk, g, pt, M) => {
    // the floor clears the highest ground under the building; steps at every outer door run down to the lowest
    let gHi = g,
      gLo = g;
    for (let u = -52; u <= 52; u += 13)
      for (let v = -35; v <= 36; v += 11.8) {
        const q = pt(u, v),
          h = Math.max(hAt(q[0], q[1]), SHORE);
        gHi = Math.max(gHi, h);
        gLo = Math.min(gLo, h);
      }
    const yF = gHi + 0.4, // the ground floor
      yG = yF + 7, // gallery, lounge and library
      yB = gLo - 3, // the footing
      T = 0.8; // wall thickness
    (W3.baths || (W3.baths = [])).push({ t: mk.t, x: mk.x, z: mk.y, a: mk.a, floor: yF });
    const R4 = (u0, u1, v0, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
    // a level rectangle with its texture laid out in the building's own metres; down: seen from below
    const tile = (key, u0, u1, v0, v1, y, down, sc) => {
      const k = sc || 1,
        P3 = (u, v) => [pt(u, v)[0], y, pt(u, v)[1]],
        c = [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1]
        ];
      if (!down) c.reverse(); // this order faces down
      quad('R:' + key, ...c.map(q => P3(q[0], q[1])), ...c.map(q => [q[0] * k, q[1] * k]));
    };
    const ceil = (u0, u1, v0, v1, y) => tile(M.ceil, u0, u1, v0, v1, y, true);
    // a floor on its footing (a pool sunk into it is left out by the caller)
    const floor = (u0, u1, v0, v1, key) => {
      solid(box('marble', pt, u0, u1, v0, v1, yB, yF), yB, yF);
      tile(key || M.floor, u0, u1, v0, v1, yF);
    };
    // a slab you can stand on: an upper floor (marble on top) or a roof (key: its covering), coffered underneath
    const slab = (u0, u1, v0, v1, y, th, key) => {
      solid(box('marble', pt, u0, u1, v0, v1, y - th, y, key), y - th, y);
      if (!key) tile(M.floor, u0, u1, v0, v1, y);
      ceil(u0, u1, v0, v1, y - th);
    };
    // what a wall face is made of: one material, or bands [[up to this height, material], ...]
    const bands = (spec, y0, y1, each) => {
      if (typeof spec === 'string') return each(spec, y0, y1);
      let y = y0;
      for (const [top, key] of spec) {
        if (top > y) each(key, y, Math.min(top, y1));
        y = Math.max(y, top);
        if (y >= y1) break;
      }
    };
    // a straight wall along u (ax 0, at v = c) or along v (ax 1, at u = c), from a0 to a1. kA is the face toward
    // lower v (or lower u), kB the other one. doors: [from, to, height]; their jambs are marble (or M.jamb, with
    // M.head over the door).
    const run = (ax, a0, a1, c, yb, yt, doors, kA, kB) => {
      const Q = (s, d) => (ax ? pt(c + d, s) : pt(s, c + d)),
        h = T / 2;
      const piece = (s0, s1, y0, y1) => {
        if (s1 - s0 < 0.05 || y1 - y0 < 0.05) return;
        // a wall drawn from p to q faces the left of that direction (in u, v)
        const fa = ax ? [Q(s0, -h), Q(s1, -h)] : [Q(s1, -h), Q(s0, -h)],
          fb = ax ? [Q(s1, h), Q(s0, h)] : [Q(s0, h), Q(s1, h)];
        bands(kA || M.wall, y0, y1, (k, lo, hi) => wall(k, fa[0], fa[1], lo, hi, yF));
        bands(kB || M.wall, y0, y1, (k, lo, hi) => wall(k, fb[0], fb[1], lo, hi, yF));
        wall(M.jamb || 'marble', fa[1], fb[0], y0, y1, yF);
        wall(M.jamb || 'marble', fb[1], fa[0], y0, y1, yF);
        const r = ax ? [c - h, c + h, s0, s1] : [s0, s1, c - h, c + h];
        flat('travRoof', R4(r[0], r[1], r[2], r[3]), y1);
        if (y0 > yb) flat(M.head || 'travRoof', R4(r[0], r[1], r[2], r[3]).reverse(), y0);
        solid(R4(r[0], r[1], r[2], r[3]), y0, y1);
      };
      let s = a0;
      for (const [d0, d1, dh] of (doors || []).slice().sort((p, q) => p[0] - q[0])) {
        piece(s, d0, yb, yt);
        piece(d0, d1, yb + dh, yt);
        s = d1;
      }
      piece(s, a1, yb, yt);
    };
    // the street face of an outer wall, with its windows: p to q, seen from the right of that direction
    const face = (u0, v0, u1, v1, yb, yt) => wall('brickArch', pt(u0, v0), pt(u1, v1), yb, yt, yb);
    // steps down from an outer door at v to the ground, as many as the slope needs (dir -1: the street is toward -v)
    const stoop = (u0, u1, v, dir) => {
      for (let k = 0; k < 14; k++) {
        const a = v + dir * k * 0.6,
          b = v + dir * (k + 1) * 0.6,
          y = yF - 0.37 * (k + 1),
          q = pt((u0 + u1) / 2, b);
        solid(box('marble', pt, u0, u1, Math.min(a, b), Math.max(a, b), yB, y, 'travRoof'), yB, y);
        if (y <= Math.max(hAt(q[0], q[1]), SHORE) + 0.3) break;
      }
    };
    // a pool sunk 1.2 m into the floor: bottom, sides, water
    const pool = (u0, u1, v0, v1) => {
      const q = R4(u0, u1, v0, v1);
      solid(q, yB, yF - 1.2);
      tile('mosaic', u0, u1, v0, v1, yF - 1.2, false, 0.25);
      for (let i = 0; i < 4; i++) wall('marble', q[(i + 1) % 4], q[i], yF - 1.2, yF, yF - 1.2);
      flat('aquaGlow', q, yF - 0.3);
    };
    // a floor around one pool
    const floorPool = (u0, u1, v0, v1, p, key) => {
      floor(u0, u1, v0, p[2], key);
      floor(u0, u1, p[3], v1, key);
      floor(u0, p[0], p[2], p[3], key);
      floor(p[1], u1, p[2], p[3], key);
      pool(p[0], p[1], p[2], p[3]);
    };

    return { yF, yG, yB, T, R4, tile, ceil, floor, slab, bands, run, face, stoop, pool, floorPool };
  };

  /* ----- the baths (docs/bath-house.md): a building you walk into -----
     pt(u, v): u across the front, v from the street (negative) to the back (positive). On one axis: portico, entrance
     hall between the changing rooms, the cold hall (open roof over the atrium pool, a gallery around the void, two
     stairs), the warm room between sauna and furnace, the domed hot room. The exercise court lies to the left, the bar
     with the library above it to the right. This is the bare shell: walls, doorways, floors, pools, stairs, roofs. */
  const baths = (mk, g, pt) => {
    const { yF, yG, yB, R4, tile, ceil, floor, slab, run, face, stoop, floorPool } = bathKit(mk, g, pt, {
      floor: 'bathFloor',
      ceil: 'bathCeil',
      wall: 'bathWall'
    });
    /* --- the front block: entrance hall, changing rooms (frescoed), the lounge above, a terrace on the roof --- */
    const yT = yF + 12,
      OUT = 'bathBrick',
      yC3 = yF + 14; // where the hall's lunette storey starts
    floor(-24, 24, -35, -23);
    run(0, -24, 24, -35, yF, yT + 1, [[-2.5, 2.5, 5]], OUT);
    // the changing rooms' end walls carry a fresco on the ground storey
    const fr = k => [
      [yG - 0.4, 'myth' + (((mk.x + mk.y + k) | 0) % WALLART.MYTHS)],
      [1e9, 'bathWall']
    ];
    run(1, -35, -23, -24, yF, yT + 1, null, OUT, fr(0));
    run(1, -35, -23, 24, yF, yT + 1, null, fr(5), OUT);
    for (const s of [-1, 1]) run(1, -35, -23, s * 8, yF, yG - 0.4, [[-30, -27.6, 3.2]]);
    slab(-24, 24, -35, -23, yG, 0.4);
    slab(-24, 24, -35, -23, yT, 0.5, 'travRoof');
    face(-24, -35.45, -12.6, -35.45, yF, yT);
    face(12.6, -35.45, 24, -35.45, yF, yT);
    // portico: steps, eight columns, entablature with the inscription, pediment
    floor(-12, 12, -38.6, -35);
    stoop(-12, 12, -38.6, -1);
    for (let i = 0; i < 8; i++) column(pt, -10.8 + i * 3.086, -37.8, yF, yF + 7.8, 0.55);
    box('marble', pt, -12, 12, -38.5, -35.4, yF + 7.8, yF + 9.4, 'travRoof');
    ceil(-12, 12, -38.5, -35.4, yF + 7.8);
    pediment(pt, -12.4, 12.4, -38.8, -35.4, yF + 9.4, 3.6, 'tile');
    decal('in' + (((mk.x * 3 + mk.y) | 0) % INSCR.length), pt, -10, 10, -38.55, yF + 8, yF + 9.2);

    /* --- the cold hall: 21 m to a roof that is open over the atrium pool --- */
    const yH = yF + 21,
      yW = yF + 9, // roof of the warm rooms
      yL = yF + 13, // roof of the bar and library
      VD = [-14, 14, -17, -1]; // the void in the gallery and the opening in the roof
    floorPool(-24, 24, -23, 5, [-10, 10, -14, -4]);
    // marble and brick to the top of the second storey, then the lunette windows; outside, brick above the roofs
    const HALL = [
        [yC3, 'bathWall'],
        [1e9, 'bathClere']
      ],
      above = y => [
        [y, 'bathWall'],
        [yC3, OUT],
        [1e9, 'bathClere']
      ];
    // walls in two storeys where a doorway opens at gallery level too (to the lounge, to the library)
    run(
      0,
      -24,
      24,
      -23,
      yF,
      yG,
      [
        [-3, 3, 5],
        [-17, -14, 3.2],
        [14, 17, 3.2]
      ],
      'bathWall',
      HALL
    );
    run(0, -24, 24, -23, yG, yH + 1, [[-3, 3, 3.2]], above(yT), HALL);
    run(0, -24, -10, 5, yF, yH + 1, null, HALL, [
      [yW, 'redMarble'],
      [yC3, OUT],
      [1e9, 'bathClere']
    ]);
    run(0, -10, 10, 5, yF, yH + 1, [[-2.2, 2.2, 4.5]], HALL, above(yW));
    run(0, 10, 24, 5, yF, yH + 1, null, HALL, [
      [yC3, OUT],
      [1e9, 'bathClere']
    ]);
    run(
      1,
      -23,
      5,
      -24,
      yF,
      yH + 1,
      [[-11, -7, 4.5]],
      [
        [yC3, OUT],
        [1e9, 'bathClere']
      ],
      HALL
    );
    run(1, -23, 5, 24, yF, yG, [[-11, -7, 4.5]], HALL, 'bathWall');
    run(1, -23, 5, 24, yG, yH + 1, [[-11, -7, 3.2]], HALL, above(yL));
    // the gallery: a ring around the void, cut open above the two stairs
    for (const [u0, u1, v0, v1] of [
      [-24, VD[0], -23, 5],
      [VD[1], 24, -23, 5],
      [VD[0], VD[1], -23, VD[2]],
      [VD[0], VD[1], VD[3], 2.5],
      [-3, 3, 2.5, 5],
      [VD[0], -13, 2.5, 5],
      [13, VD[1], 2.5, 5]
    ])
      slab(u0, u1, v0, v1, yG, 0.4);
    // a colonnade round the void on both storeys, carrying the gallery and the roof
    for (const [u, v] of [
      ...[0, 1, 2, 3, 4, 5, 6].flatMap(q => [
        [-13.5 + q * 4.5, -16.5],
        [-13.5 + q * 4.5, -1.5]
      ]),
      ...[-11.5, -6.5].flatMap(v => [
        [-13.5, v],
        [13.5, v]
      ])
    ]) {
      column(pt, u, v, yF, yG - 0.4, 0.5);
      column(pt, u, v, yG, yH - 0.6, 0.42);
    }
    // the rail around the void (solid a little above its top, so it is not taken for a step)
    for (const [ax, a0, a1, c] of [
      [0, VD[0], VD[1], VD[2]],
      [0, VD[0], VD[1], VD[3]],
      [1, VD[2], VD[3], VD[0]],
      [1, VD[2], VD[3], VD[1]]
    ]) {
      const r = ax ? [c - 0.08, c + 0.08, a0, a1] : [a0, a1, c - 0.08, c + 0.08];
      box('bronzeP', pt, r[0], r[1], r[2], r[3], yG, yG + 1.1, 'bronzeR');
      solid(R4(r[0], r[1], r[2], r[3]), yG, yG + 1.4);
    }
    // two stairs along the back wall, rising outward from the middle: 20 steps of 0.35 m
    for (const s of [-1, 1])
      for (let i = 0; i < 20; i++) {
        const a = s * (3 + i * 0.5),
          b = s * (3.5 + i * 0.5),
          y = yF + 0.35 * (i + 1);
        solid(box('marble', pt, Math.min(a, b), Math.max(a, b), 2.5, 4.6, yF, y, 'travRoof'), yF, y);
      }
    // the roof, open over the void
    for (const [u0, u1, v0, v1] of [
      [-24, VD[0], -23, 5],
      [VD[1], 24, -23, 5],
      [VD[0], VD[1], -23, VD[2]],
      [VD[0], VD[1], VD[3], 5]
    ])
      slab(u0, u1, v0, v1, yH, 0.6, 'travRoof');
    for (let q = 0; q < 5; q++) {
      const c = pt(-3 + q * 1.5, -9 + (q % 2) * 2);
      puff(c[0], yH + 3 + q * 3.4, c[1], 2 + q * 0.9);
    }

    /* --- warm room (marble), sauna (red marble), furnace (bare brick) --- */
    floorPool(-10, 10, 5, 13, [-4, 4, 7.4, 10.6]);
    floor(-24, -10, 5, 13);
    floor(10, 24, 5, 13, 'travRoof');
    run(0, -24, -10, 13, yF, yW + 1, null, 'redMarble', OUT);
    run(0, -10, 10, 13, yF, yW + 1, [[-2.2, 2.2, 4.5]], 'bathWall', OUT);
    run(0, 10, 24, 13, yF, yW + 1, null, OUT, OUT);
    run(1, 5, 13, -10, yF, yW, [[8, 10.4, 3.2]], 'redMarble', 'bathWall');
    run(1, 5, 13, 10, yF, yW, [[8, 10.4, 3.2]], 'bathWall', OUT);
    run(1, 5, 13, -24, yF, yW + 1, null, OUT, 'redMarble');
    run(1, 5, 13, 24, yF, yW + 1, null, OUT, OUT);
    slab(-24, 24, 5, 13, yW, 0.5, 'travRoof');

    /* --- the hot room: a round drum under a closed, coffered dome --- */
    const HC = 24,
      RI = 11,
      RO = 12,
      N = 32,
      yD = yF + 12,
      P = (i, r) => pt(Math.cos((i / N) * 2 * Math.PI) * r, HC + Math.sin((i / N) * 2 * Math.PI) * r);
    {
      const fl = [],
        pr = [],
        NP = 16,
        L3 = (u, v, y) => [pt(u, v)[0], y, pt(u, v)[1]],
        C = (k, n, r) => [Math.cos((k / n) * 2 * Math.PI) * r, HC + Math.sin((k / n) * 2 * Math.PI) * r];
      for (let i = 0; i < N; i++) fl.push(P(i, RO));
      for (let i = 0; i < NP; i++) pr.push(pt(...C(i, NP, 5)));
      // the floor, a round pool in the middle
      solid(fl, yB, yF, [pr]);
      const fk = bk('R:bathFloor'),
        mk2 = bk('R:mosaic');
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N,
          k = Math.round((i * NP) / N) % NP,
          k2 = Math.round((j * NP) / N) % NP,
          a = C(i, N, RO),
          b = C(j, N, RO),
          c = C(k2, NP, 5),
          d = C(k, NP, 5);
        tri3(fk, L3(a[0], a[1], yF), L3(b[0], b[1], yF), L3(d[0], d[1], yF), a, b, d);
        if (k !== k2) tri3(fk, L3(b[0], b[1], yF), L3(c[0], c[1], yF), L3(d[0], d[1], yF), b, c, d);
        wall('marble', fl[i], fl[j], yB, yF, yB);
      }
      solid(pr, yB, yF - 1.2);
      for (let i = 0; i < NP; i++) {
        const a = C(i, NP, 5),
          b = C((i + 1) % NP, NP, 5);
        tri3(
          mk2,
          L3(0, HC, yF - 1.2),
          L3(a[0], a[1], yF - 1.2),
          L3(b[0], b[1], yF - 1.2),
          [0, HC / 4],
          [a[0] / 4, a[1] / 4],
          [b[0] / 4, b[1] / 4]
        );
        wall('marble', pr[(i + 1) % NP], pr[i], yF - 1.2, yF, yF - 1.2);
      }
      flat('aquaGlow', pr, yF - 0.3);
      // the drum: marble and brick inside, laid out so that 17 panels of 4 m go once round; the doorway faces the
      // warm room
      const U = i => (i / N) * 68;
      for (let i = 0; i < N; i++) {
        const j = i + 1,
          am = ((i + 0.5) / N) * 2 * Math.PI,
          door = Math.abs(am - 1.5 * Math.PI) < 0.21,
          y0 = door ? yF + 4.5 : yF,
          a = P(i, RI),
          b = P(j, RI);
        wall(OUT, P(j, RO), P(i, RO), y0, yD, yF);
        quad(
          'W:bathWall',
          [a[0], y0, a[1]],
          [b[0], y0, b[1]],
          [b[0], yD, b[1]],
          [a[0], yD, a[1]],
          [U(i), y0 - yF],
          [U(j), y0 - yF],
          [U(j), yD - yF],
          [U(i), yD - yF]
        );
        solid([P(i, RI), P(j, RI), P(j, RO), P(i, RO)], y0, yD);
        if (door) flat('travRoof', [P(i, RI), P(j, RI), P(j, RO), P(i, RO)], y0);
      }
    }
    domeAt(pt, 0, HC, RO, yD, OUT);
    // the dome from inside, coffered
    loft(
      [0, 0.35, 0.7, 1.05, 1.35, 1.54].map(a =>
        ring(pt, 0, HC, RI * Math.cos(a) + 0.08, 24, yD + RI * Math.sin(a)).reverse()
      ),
      'bathCoffer',
      'travRoof',
      yD,
      true
    );
    box('goldR', pt, -0.3, 0.3, HC - 0.3, HC + 0.3, yD + RO - 0.2, yD + RO + 1.6, 'glazedGold');

    /* --- the exercise court: open to the sky, sand underfoot, a colonnade on three sides --- */
    const yC = yF + 6.5;
    floor(-52, -24, -31, 5, 'gravel');
    for (const [u0, u1, v0, v1] of [
      [-52, -48, -31, 5],
      [-48, -24, -31, -27],
      [-48, -24, 1, 5]
    ])
      tile('bathFloor', u0, u1, v0, v1, yF + 0.02);
    run(0, -52, -24, -31, yF, yC, [[-40, -36, 4.2]], OUT, OUT);
    run(0, -52, -24, 5, yF, yC, null, OUT, OUT);
    run(1, -31, 5, -52, yF, yC, null, OUT, OUT);
    for (let v = -27.5; v <= 1.6; v += 3.5) column(pt, -48.5, v, yF, yF + 5.6, 0.42);
    for (let u = -45; u <= -27; u += 3.5) {
      column(pt, u, -27.5, yF, yF + 5.6, 0.42);
      column(pt, u, 1.5, yF, yF + 5.6, 0.42);
    }
    slab(-52, -48, -31, 5, yF + 6, 0.4, 'tile');
    slab(-48, -24, -31, -27, yF + 6, 0.4, 'tile');
    slab(-48, -24, 1, 5, yF + 6, 0.4, 'tile');
    stoop(-40, -36, -31, -1);

    /* --- the bar, and the library above it --- */
    floor(24, 52, -31, 5);
    run(0, 24, 52, -31, yF, yL + 1, [[36, 40, 4.2]], OUT);
    run(0, 24, 52, 5, yF, yL + 1, null, 'bathWall', OUT);
    run(1, -31, 5, 52, yF, yL + 1, null, 'bathWall', OUT);
    slab(24, 52, -31, 5, yG, 0.4);
    slab(24, 52, -31, 5, yL, 0.5, 'travRoof');
    face(24.4, -31.45, 35.6, -31.45, yF, yL);
    face(40.4, -31.45, 52, -31.45, yF, yL);
    face(52.45, -31, 52.45, 5, yF, yL);
    face(52, 5.45, 24.4, 5.45, yF, yL);
    stoop(36, 40, -31, -1);
    lifeBaths(pt, yF, yG); // the people inside (crowd-interiors.js)
  };
