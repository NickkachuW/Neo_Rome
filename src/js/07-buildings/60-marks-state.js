  /* romeMark1's landmarks, part of buildBuildings: the state landmarks: triumphal gate, colossus, capitol, honorary column, obelisk, mast. Each takes the mark, its ground height g, its frame pt, and two hashes of its place (hs, hs2). */
  const markGate = (mk, g, pt, hs, hs2) => {
    // a triumphal arch: one tall middle opening and two low side ones, an attic with a neon band, a bronze group on top
    const sh = new THREE.Shape();
    sh.moveTo(-18, 0);
    sh.lineTo(18, 0);
    sh.lineTo(18, 30);
    sh.lineTo(-18, 30);
    sh.lineTo(-18, 0);
    const hole = (c, hw, ys) => {
      const p = new THREE.Path();
      p.moveTo(c - hw, 0);
      p.lineTo(c + hw, 0);
      p.lineTo(c + hw, ys);
      p.absarc(c, ys, hw, 0, Math.PI, false);
      p.lineTo(c - hw, 0);
      sh.holes.push(p);
    };
    hole(0, 6, 14);
    hole(-12.5, 2.25, 8.5);
    hole(12.5, 2.25, 8.5);
    const yb = g - 1;
    extrudeV(sh, 10, pt, -5, yb, 'blockStone');
    for (const [a, b] of [
      [-18, -14.75],
      [-10.25, -6],
      [6, 10.25],
      [14.75, 18]
    ])
      solid([pt(a, -5), pt(b, -5), pt(b, 5), pt(a, 5)], yb, yb + 30);
    // a pair of eagle standards before the front, in front of the piers either side of the middle opening, facing
    // each other across the road
    for (const s2 of [-1, 1]) {
      const q = pt(s2 * 8.1, -10.2),
        o = pt(-s2 * 8.1, -10.2);
      eagleAtGate(q[0], q[1], Math.atan2(o[1] - q[1], o[0] - q[0]), undefined, 'arch');
    }
    box('marble', pt, -19, 19, -5.8, 5.8, yb + 29.4, yb + 30.4, 'travRoof');
    solid(box('travR', pt, -18.2, 18.2, -5.2, 5.2, yb + 30.4, yb + 38, 'travRoof'), yb + 30.4, yb + 38);
    for (const v of [-5.26, 5.26]) {
      neonQuad('neonV', pt(-17, v), pt(17, v), yb + 30.6, yb + 30.95);
      decal('in' + (((mk.x + mk.y) | 0) % INSCR.length), pt, -16, 16, v, yb + 31.6, yb + 37, v < 0 ? -1 : 1);
    }
    for (const v of [-6.4, 6.4])
      for (const u of [-16.3, -7.8, 7.8, 16.3]) {
        box('blockStone', pt, u - 1.3, u + 1.3, v - 1.3, v + 1.3, yb, yb + 5, 'travRoof');
        box('marble', pt, u - 1.5, u + 1.5, v - 1.5, v + 1.5, yb + 4.6, yb + 5.1, 'travRoof');
        column(pt, u, v, yb + 5.1, yb + 29.4, 0.85);
        box('marble', pt, u - 1.4, u + 1.4, v - 1.4, v + 1.4, yb + 29.2, yb + 30.6, 'travRoof');
      }
    for (const v of [-5.25, 5.25])
      for (const s2 of [-1, 1]) {
        // a relief panel over each side passage: a darker field, a framed edge, two bronze figures
        box('ashlar', pt, s2 * 9.6 - 2.6, s2 * 9.6 + 2.6, v - 0.12, v + 0.12, yb + 11.5, yb + 19.5, 'travRoof');
        for (const [p0, p1, y0, y1] of [
          [-2.9, 2.9, 11.2, 11.6],
          [-2.9, 2.9, 19.4, 19.8],
          [-2.9, -2.5, 11.2, 19.8],
          [2.5, 2.9, 11.2, 19.8]
        ])
          box('marble', pt, s2 * 9.6 + p0, s2 * 9.6 + p1, v - 0.2, v + 0.2, yb + y0, yb + y1, 'travRoof');
        for (const du of [-1.1, 1.1]) statue(pt, s2 * 9.6 + du, v + Math.sign(v) * 0.25, yb + 12, 0.85, 'bronzeP');
      }
    // the vault of the main passage: coffers in dark and light bands; the keystone with a figure
    for (let k = 0; k < 14; k++) {
      const a0 = (k / 14) * Math.PI,
        a1 = ((k + 1) / 14) * Math.PI,
        P = (a, v) => P3(pt(Math.cos(a) * 5.95, v), yb + 14 + Math.sin(a) * 5.95);
      quad(
        'W:' + (k % 2 ? 'loggiaDark' : 'ashlar'),
        P(a0, -4.98),
        P(a1, -4.98),
        P(a1, 4.98),
        P(a0, 4.98),
        Z2,
        Z2,
        Z2,
        Z2
      );
      quad(
        'W:' + (k % 2 ? 'loggiaDark' : 'ashlar'),
        P(a1, -4.98),
        P(a0, -4.98),
        P(a0, 4.98),
        P(a1, 4.98),
        Z2,
        Z2,
        Z2,
        Z2
      );
    }
    for (const u of [-5.95, 5.95]) {
      wall('loggiaDark', pt(u, -4.98), pt(u, 4.98), yb, yb + 15, yb);
      wall('loggiaDark', pt(u, 4.98), pt(u, -4.98), yb, yb + 15, yb);
    }
    for (const v of [-5.35, 5.35]) {
      box('marble', pt, -1, 1, v - 0.35, v + 0.35, yb + 19.4, yb + 22.2, 'travRoof');
      statue(pt, 0, v + Math.sign(v) * 0.5, yb + 22.2, 0.6, 'goldR');
    }
    for (const v of [-5.3, 5.3])
      for (const [p0, p1, y0, y1] of [
        [-17, 17, 31.1, 31.5],
        [-17, 17, 37.1, 37.5],
        [-17, -16.6, 31.1, 37.5],
        [16.6, 17, 31.1, 37.5]
      ])
        box('marble', pt, p0, p1, v - 0.25, v + 0.25, yb + y0, yb + y1, 'travRoof');
    // the quadriga: a chariot with a gilded driver and four bronze horses
    box('bronzeP', pt, -2, 2, -1.6, 1.6, yb + 38, yb + 40.2, 'bronzeR');
    statue(pt, 0, 0.3, yb + 40.2, 1.1, 'goldR');
    for (const u of [-3.6, -1.2, 1.2, 3.6]) {
      box('bronzeP', pt, u - 0.55, u + 0.55, -5, -2, yb + 39.4, yb + 40.6, 'bronzeR');
      box('bronzeP', pt, u - 0.3, u + 0.3, -5.6, -4.6, yb + 40.2, yb + 41.8, 'bronzeR');
      for (const [du, dv] of [
        [-0.4, -4.6],
        [0.4, -4.6],
        [-0.4, -2.4],
        [0.4, -2.4]
      ])
        box('bronzeP', pt, u + du - 0.12, u + du + 0.12, dv - 0.12, dv + 0.12, yb + 38, yb + 39.5, 'bronzeR');
    }
  };
  const markColossus = (mk, g, pt, hs, hs2) => {
    // a bronze giant on a pedestal: radiate crown, a raised torch that burns warm gold (neonC), the standard in the other hand
    const yb = g - 1,
      yP = yb + 13,
      S5 = 8;
    // the pedestal in plain coursed stone (it showed a house facade's windows; street walk of 17 Dec 2026), a bronze door
    // on the +v face (toward the coast avenue), bronze cramps; a paved plinth round it with steps down on every side
    solid(box('templeStone', pt, -7, 7, -7, 7, yb, yP, 'travRoof'), yb, yP);
    bronzeDoor(pt, -1.5, 1.5, 8, g + 0.4, 3.8, 1);
    for (const v of [-7.04, 7.04])
      for (const u of [-5, -2.5, 2.5, 5])
        box('bronzeP', pt, u - 0.3, u + 0.3, Math.min(v, v * 1.01), Math.max(v, v * 1.01), yb + 10.6, yb + 10.8, null);
    for (let k = 0; k < 3; k++) {
      const e = 11 + 1.2 * (2 - k),
        yk = g - 0.6 + 0.2 * (k + 1);
      solid(box('templeStone', pt, -e, e, -e, e, g - 1.2, yk, 'travRoof'), g - 1.2, yk);
    }
    for (const [y0, y1, d] of [
      [yb, yb + 1.4, 1.0],
      [yP - 1.2, yP, 0.7]
    ])
      box('marble', pt, -7 - d, 7 + d, -7 - d, 7 + d, y0, y1, 'travRoof');
    for (const v of [-7.06, 7.06]) {
      decal('in' + (((mk.x + mk.y) | 0) % INSCR.length), pt, -6, 6, v, yb + 7, yb + 10, v < 0 ? -1 : 1);
      neonQuad('neonC', pt(-7, v * 1.01), pt(7, v * 1.01), yb + 5.5, yb + 5.85);
    }
    for (const u of [-7.06, 7.06]) neonQuad('neonC', pt(u * 1.01, -7), pt(u * 1.01, 7), yb + 5.5, yb + 5.85);
    statue(pt, 0, 0, yP, S5, 'bronzeV', { kind: 'augustus' }); // his raised right hand under the torch
    solid([pt(-5, -3), pt(5, -3), pt(5, 3), pt(-5, 3)], yP, yP + 4 * S5);
    const hy = yP + 3.45 * S5;
    for (let k = 0; k < 9; k++) {
      const a = -1.25 + (k * 2.5) / 8,
        b0 = [Math.sin(a) * 0.32 * S5, hy + Math.cos(a) * 0.32 * S5],
        t = [Math.sin(a) * 1.05 * S5, hy + Math.cos(a) * 1.05 * S5],
        w = 0.07 * S5,
        c = Math.cos(a),
        sn = Math.sin(a);
      const A = P3(pt(b0[0] - c * w, 0), b0[1] + sn * w),
        B = P3(pt(b0[0] + c * w, 0), b0[1] - sn * w),
        T = P3(pt(t[0], 0), t[1]);
      quad('W:goldR', A, B, T, T, Z2, Z2, Z2, Z2);
      quad('W:goldR', B, A, T, T, Z2, Z2, Z2, Z2);
    }
    const tu = 0.69 * S5,
      ty = yP + 4.25 * S5 + 0.3;
    box('goldR', pt, tu - 0.5, tu + 0.5, -0.5, 0.5, ty - 1.2, ty, 'glazedGold');
    loft(
      [ring(pt, tu, 0, 1.3, 10, ty), ring(pt, tu, 0, 0.9, 10, ty + 2.2), ring(pt, tu, 0, 0.05, 10, ty + 4.2)],
      'neonC',
      'travRoof',
      ty,
      false
    );
    for (const [u, v] of [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10]
    ])
      brazier(pt, u, v, g);
  };
  const markCapitol = (mk, g, pt, hs, hs2) => {
    // the temple of Jupiter: a high podium, a stair the full width of the porch, columns all round, a gilded roof, an eagle on the gable
    const yb = g - 1,
      yP = yb + 8,
      yC = yP + 17,
      U = 17.5,
      V0 = -18.5,
      V1 = 23.5;
    // the podium in plain coursed stone with a moulded base (it showed a house facade's windows; street walk of 17 Dec 2026)
    solid(box('templeStone', pt, -22, 22, -20, 26, yb, yP, 'travRoof'), yb, yP);
    box('marble', pt, -22.6, 22.6, -20.6, 26.6, yP - 0.9, yP, 'travRoof');
    box('marble', pt, -22.35, 22.35, -20.35, 26.35, g - 0.2, g + 0.6, 'travRoof');
    /* on each long side: a bronze door into the treasury under a carved name, and small shops cut into the podium
       (lamps, letter-writers), lit at night; the city has moved in, the temple keeps its dignity: no adverts */
    const faces = [
      [(a, b) => pt(-b, a), -1, 22, [2, 5.2], [-13, -7.5, 12, 18.5]],
      [(a, b) => pt(b, a), 1, 22, [2, 5.2], [-13, -7.5, 12, 18.5]],
      [(a, b) => pt(a, b), 1, 26, [-1.6, 1.6], [-15, -8.5, 8.5, 15]] // the back
    ];
    for (const [pS, sd, D, [s0, s1], centres] of faces) {
      // pS(s, d): s along the face, d outward (signed by sd); the face stands at d = sd * D
      bronzeDoor(pS, s0, s1, sd * D, g, 4.4, sd);
      decal(
        'in' + (((mk.x * 3 + mk.y + sd + D) | 0) % INSCR.length),
        pS,
        s0 - 3,
        s1 + 3,
        sd * (D + 0.05),
        g + 5.6,
        g + 6.6,
        sd
      );
      for (const c of centres) {
        const w = 1.7,
          dO = sd * D,
          dI = sd * (D - 1.1),
          yT = g + 3.8,
          lo = Math.min(dO, dI),
          hi = Math.max(dO, dI);
        box('templeStone', pS, c - w - 0.4, c - w, lo, hi, g, yT + 0.6, null);
        box('templeStone', pS, c + w, c + w + 0.4, lo, hi, g, yT + 0.6, null);
        wall('shopB', pS(sd > 0 ? c + w : c - w, dI), pS(sd > 0 ? c - w : c + w, dI), g, yT, g);
        box(
          'marble',
          pS,
          c - w - 0.4,
          c + w + 0.4,
          Math.min(dO, dO + sd * 0.3),
          Math.max(dO, dO + sd * 0.3),
          yT,
          yT + 0.35,
          'travRoof'
        );
        const ak = ['awnR', 'awnB', 'awnG', 'awnY'][((mk.x | 0) + c * 3 + sd + 4) & 3];
        quad(
          'W:' + ak,
          P3(pS(c - w, dO), yT - 0.1),
          P3(pS(c + w, dO), yT - 0.1),
          P3(pS(c + w, dO + sd * 1.6), yT - 0.8),
          P3(pS(c - w, dO + sd * 1.6), yT - 0.8),
          Z2,
          Z2,
          Z2,
          Z2
        );
        solid([pS(c - w, dO), pS(c + w, dO), pS(c + w, dO + sd * 0.6), pS(c - w, dO + sd * 0.6)], g, g + 0.9);
        box(
          'ochreR',
          pS,
          c - w + 0.2,
          c + w - 0.2,
          Math.min(dO, dO + sd * 0.6),
          Math.max(dO, dO + sd * 0.6),
          g,
          g + 0.9,
          'travRoof'
        );
      }
    }
    // statues on plinths round the bare paving, and a few stalls along the sides
    for (const [u, v] of [
      [-19, -40],
      [19, -40],
      [-31, -16],
      [31, -16],
      [-31, 10],
      [31, 10],
      [-24, 34],
      [24, 34]
    ]) {
      const y0 = Math.max(hAt(...pt(u, v)), SHORE);
      solid(
        box('templeStone', pt, u - 0.9, u + 0.9, v - 0.9, v + 0.9, y0 - 0.5, y0 + 2.2, 'travRoof'),
        y0 - 0.5,
        y0 + 2.2
      );
      box('marble', pt, u - 1.05, u + 1.05, v - 1.05, v + 1.05, y0 + 2.0, y0 + 2.3, 'travRoof');
      statue(pt, u, v, y0 + 2.3, 1.5, 'bronzeV');
    }
    for (const sd of [-1, 1])
      for (const v of [-6, -1.5, 3]) {
        const u = sd * 30,
          y0 = Math.max(hAt(...pt(u, v)), SHORE),
          ak = ['awnR', 'awnB', 'awnG', 'awnY', 'awnW'][((v + 6) / 4.5 + (sd > 0 ? 2 : 0)) | 0];
        solid(box('ochreR', pt, u - 0.6, u + 0.6, v - 1.4, v + 1.4, y0, y0 + 1.0, 'travRoof'), y0, y0 + 1.0);
        for (const dv of [-1.5, 1.5])
          box('bronzeP', pt, u - 0.05, u + 0.05, v + dv - 0.05, v + dv + 0.05, y0, y0 + 2.4, 'bronzeR');
        box(ak, pt, u - 1.3, u + 1.3, v - 1.7, v + 1.7, y0 + 2.4, y0 + 2.55, ak);
      }
    neonQuad('neonP', pt(-22.7, -20.7), pt(22.7, -20.7), yP - 0.7, yP - 0.4);
    const n = Math.ceil((yP - g) / 0.3),
      run = 14 / n;
    for (let j = 0; j < n; j++) {
      const y1s = g + ((j + 1) * (yP - g)) / n,
        va = -20 - 14 + j * run;
      solid(box('marble', pt, -14, 14, va, va + run + 0.02, yb, y1s, 'travRoof'), yb, y1s);
    }
    for (const u of [-14.6, 14.6]) {
      box('marble', pt, u - 0.6, u + 0.6, -34, -20, yb, yP - 1, 'travRoof');
      brazier(pt, u, -20.8, yP);
    }
    for (let c = 0; c < 6; c++) {
      const u = -15 + c * 6;
      column(pt, u, -17, yP, yC, 1.0);
      column(pt, u, -11, yP, yC, 1.0);
    }
    for (let v = -5; v <= 22; v += 6) for (const u of [-15, 15]) column(pt, u, v, yP, yC, 1.0);
    for (let c = 0; c < 6; c++) column(pt, -15 + c * 6, 22, yP, yC, 1.0);
    solid(box('templeStone', pt, -11, 11, -7, 20, yP, yC, 'travRoof'), yP, yC);
    bronzeDoor(pt, -3, 3, -7, yP, 11, -1);
    // the entablature as beams over the column rows, so the porch has a coffered ceiling: three fasciae, a frieze
    const yF = yC + 1.2,
      yT = yC + 2.6,
      beams = [
        [-U, U, V0, -15.5],
        [-U, U, -12.2, -9.8],
        [-U, -13.8, V0, V1],
        [13.8, U, V0, V1],
        [-U, U, -7, V1]
      ];
    for (const [u0, u1, v0, v1] of beams) {
      for (let k = 0; k < 3; k++) {
        const e = k * 0.06;
        box('marble', pt, u0 - e, u1 + e, v0 - e, v1 + e, yC + k * 0.4, yC + (k + 1) * 0.4, null);
      }
      box('marble', pt, u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2, yF - 0.08, yF, null);
      box('marble', pt, u0, u1, v0, v1, yF, yT, null);
      under('marble', pt, u0, u1, v0, v1, yC);
    }
    for (const [v0, v1] of [
      [-15.5, -12.2],
      [-9.8, -7]
    ]) {
      under('marble', pt, -13.8, 13.8, v0, v1, yT);
      for (let u = -13.8 + 1.725; u < 13.7; u += 1.725)
        box('marble', pt, u - 0.14, u + 0.14, v0, v1, yT - 0.4, yT, null);
      for (let u = -13.8 + 0.86; u < 13.8; u += 1.725) {
        const vm = (v0 + v1) / 2;
        box('marble', pt, u - 0.86, u + 0.86, vm - 0.12, vm + 0.12, yT - 0.4, yT, null);
        for (const vv of [(v0 + vm) / 2, (vm + v1) / 2]) {
          box('goldR', pt, u - 0.16, u + 0.16, vv - 0.16, vv + 0.16, yT - 0.12, yT, null);
          under('goldR', pt, u - 0.16, u + 0.16, vv - 0.16, vv + 0.16, yT - 0.12);
        }
      }
    }
    decal('in' + (((mk.x * 5 + mk.y) | 0) % INSCR.length), pt, -15, 15, V0 - 0.06, yF + 0.15, yT - 0.15, -1);
    neonQuad('neonT', pt(-U - 0.13, V0 - 0.13), pt(U + 0.13, V0 - 0.13), yF - 0.3, yF - 0.12);
    const yR = yT + 1.26,
      hp = 6.4;
    pediment(pt, -U, U, V0, V1, yR, hp, 'goldR');
    eagle(pt, 0, V0, yR + hp - 0.2, 2.2);
    for (const u of [-U, U]) statue(pt, u, V0 + 0.5, yR, 1.2, 'goldR');
    for (const u of [-9, 9]) statue(pt, u, -24, g, 1.3, 'holoC');
  };
  const markHonoraryColumn = (mk, g, pt, hs, hs2) => {
    // an honorific column: a pedestal with an inscription, a spiral band of neon winding up the shaft, a gilded figure on top
    const yb = g - 1,
      y0 = yb + 6,
      H = 34,
      R = 2.0;
    solid(box('templeStone', pt, -4.2, 4.2, -4.2, 4.2, yb, y0, 'travRoof'), yb, y0);
    box('marble', pt, -4.7, 4.7, -4.7, 4.7, y0 - 0.8, y0, 'travRoof');
    for (const v of [-4.26, 4.26])
      decal('in' + (((mk.x + mk.y * 3) | 0) % INSCR.length), pt, -3.6, 3.6, v, yb + 2, yb + 4.5, v < 0 ? -1 : 1);
    loft(
      [ring(pt, 0, 0, R * 1.15, 24, y0), ring(pt, 0, 0, R, 24, y0 + 1.2), ring(pt, 0, 0, R * 0.92, 24, y0 + H)],
      'marble',
      'travRoof',
      y0,
      false
    );
    solid(
      ring(pt, 0, 0, R, 12, 0).map(q => [q[0], q[2]]),
      y0,
      y0 + H
    );
    /* the spiral frieze, as on Trajan's column: a raised band winding nine times up the shaft, crowded with gilded figures
       (marching, carrying standards), and a thin line of sunset neon along its upper edge */
    const turns = 9,
      N = 270,
      bandH = (H - 3) / turns - 0.35,
      Pq = (a, r, y) => P3(pt(Math.cos(a) * r, Math.sin(a) * r), y),
      kb = 'W:marble';
    for (let i = 0; i < N; i++) {
      const t0 = i / N,
        t1 = (i + 1) / N,
        a0 = t0 * turns * 2 * Math.PI,
        a1 = t1 * turns * 2 * Math.PI,
        r0 = R * (1 - 0.08 * t0),
        r1 = R * (1 - 0.08 * t1),
        y0a = y0 + 1.4 + t0 * (H - 3),
        y1a = y0 + 1.4 + t1 * (H - 3),
        o0 = r0 + 0.16,
        o1 = r1 + 0.16,
        am = (a0 + a1) / 2,
        out = [Math.cos(am), 0, Math.sin(am)],
        w = pt(out[0], out[2]),
        c = pt(0, 0),
        ow = [w[0] - c[0], 0, w[1] - c[1]];
      oquad(kb, Pq(a0, o0, y0a), Pq(a1, o1, y1a), Pq(a1, o1, y1a + bandH), Pq(a0, o0, y0a + bandH), ow);
      oquad(
        kb,
        Pq(a0, r0, y0a + bandH),
        Pq(a1, r1, y1a + bandH),
        Pq(a1, o1, y1a + bandH),
        Pq(a0, o0, y0a + bandH),
        [0, 1, 0]
      );
      oquad(kb, Pq(a0, r0, y0a), Pq(a1, r1, y1a), Pq(a1, o1, y1a), Pq(a0, o0, y0a), [0, -1, 0]);
      oquad(
        'W:neonT',
        Pq(a0, o0 + 0.02, y0a + bandH - 0.14),
        Pq(a1, o1 + 0.02, y1a + bandH - 0.14),
        Pq(a1, o1 + 0.02, y1a + bandH - 0.04),
        Pq(a0, o0 + 0.02, y0a + bandH - 0.04),
        ow
      );
      // a figure standing on the band every third step: body, head, and now and then a standard
      if (i % 3 === 1) {
        const fy = y0a + 0.05,
          fh = bandH * 0.72,
          fr = o0 + 0.12,
          f = (da, rr, ya, yb2, wd) => {
            const pa = Pq(am - wd, rr - 0.12, ya),
              pb = Pq(am + wd, rr - 0.12, ya),
              pc = Pq(am + wd, rr - 0.12, yb2),
              pd = Pq(am - wd, rr - 0.12, yb2),
              qa = Pq(am - wd, rr, ya),
              qb = Pq(am + wd, rr, ya),
              qc = Pq(am + wd, rr, yb2),
              qd = Pq(am - wd, rr, yb2);
            oquad('W:goldR', qa, qb, qc, qd, ow);
            oquad('W:goldR', qd, qc, pc, pd, [0, 1, 0]);
            oquad('W:goldR', pa, qa, qd, pd, [-ow[2], 0, ow[0]]);
            oquad('W:goldR', qb, pb, pc, qc, [ow[2], 0, -ow[0]]);
          };
        f(0, fr, fy, fy + fh * 0.78, 0.085);
        f(0, fr + 0.02, fy + fh * 0.8, fy + fh, 0.045);
        if (i % 9 === 4) f(0, fr + 0.03, fy + fh * 0.5, fy + bandH - 0.16, 0.018);
      }
    }
    box('marble', pt, -2.9, 2.9, -2.9, 2.9, y0 + H, y0 + H + 1.4, 'travRoof');
    loft(
      [ring(pt, 0, 0, 1.4, 16, y0 + H + 1.4), ring(pt, 0, 0, 1.2, 16, y0 + H + 3.2)],
      'marble',
      'travRoof',
      y0 + H + 1.4,
      true
    );
    statue(pt, 0, 0, y0 + H + 3.2, 1.5, 'goldR');
    for (const [u, v] of [
      [-7, -7],
      [7, -7],
      [-7, 7],
      [7, 7]
    ])
      brazier(pt, u, v, g);
  };
  const markObelisk = (mk, g, pt, hs, hs2) => {
    for (let s = 0; s < 3; s++)
      box('marble', pt, -4 + s, 4 - s, -4 + s, 4 - s, g - 1 + s * 0.8, g - 0.2 + s * 0.8, 'travRoof');
    solid(box('porphyry', pt, -1.8, 1.8, -1.8, 1.8, g + 1.4, g + 5.4, 'travRoof'), g - 1, g + 5.4);
    const sq = (k, y) =>
      [
        [-k, -k],
        [k, -k],
        [k, k],
        [-k, k]
      ].map(([u, v]) => P3(pt(u, v), y));
    loft([sq(1.3, g + 5.4), sq(0.85, g + 34)], 'granite', 'goldR', g + 5.4, true);
    loft([sq(0.85, g + 34), sq(0.04, g + 36.2)], 'goldR', 'goldR', g + 34, true);
    for (const [a, b] of [
      [
        [-1.85, -1.86],
        [1.85, -1.86]
      ],
      [
        [1.86, -1.85],
        [1.86, 1.85]
      ],
      [
        [1.85, 1.86],
        [-1.85, 1.86]
      ],
      [
        [-1.86, 1.85],
        [-1.86, -1.85]
      ]
    ])
      neonQuad('neonV', pt(...a), pt(...b), g + 5.0, g + 5.3);
  };
  const markMast = (mk, g, pt, hs, hs2) => {
    // the imperial palace: terraced gardens, then a round tower ringed by colonnades, a bronze dome and a spire
    const T = [
      [46, 38],
      [40, 32],
      [33, 26]
    ];
    T.forEach(([a, b], k) => {
      const ya = k ? g + 6 * k : g - 2,
        yz = g + 6 * (k + 1);
      solid(box(k ? 'travR' : 'brickR', pt, -a, a, -b, b, ya, yz, 'garden'), ya, yz);
      box('marble', pt, -a - 0.4, a + 0.4, -b - 0.4, b + 0.4, yz - 0.5, yz, 'travRoof');
      for (const s of [-1, 1]) {
        box('hedge', pt, -a + 1, a - 1, s * (b - 1.6) - 0.5, s * (b - 1.6) + 0.5, yz, yz + 1, 'hedge');
        box('hedge', pt, s * (a - 1.6) - 0.5, s * (a - 1.6) + 0.5, -b + 1, b - 1, yz, yz + 1, 'hedge');
      }
    });
    for (let s = 0; s < 8; s++)
      box('marble', pt, -8, 8, -38 - 12 + 1.5 * s, -38, g - 2, g + 0.75 * (s + 1), 'travRoof');
    door(pt(-46, -38), pt(46, -38), [pt(0, -1)[0] - mk.x, pt(0, -1)[1] - mk.y], g, 4.5, 5.5, 'arcDoor', 0);
    palaceStair(mk, pt, g);
    const C = (R, y) => ring(pt, 0, 0, R, 24, y),
      yb = g + 18;
    const seg = (y0, y1, r0, r1, k) => {
      loft([C(r0, y0), C(r1, y1)], k, 'travRoof', y0);
      loft([C(r1 + 0.6, y1), C(r1 + 0.6, y1 + 0.9)], 'neonV', 'travRoof', y1, true);
    };
    const loggia = (y0, h, rc, rcol, n) => {
      loft([C(rc, y0), C(rc, y0 + h)], 'loggiaDark', 'travRoof', y0);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI;
        column(pt, Math.cos(a) * rcol, Math.sin(a) * rcol, y0, y0 + h, 0.8);
      }
      loft([C(rcol + 1.6, y0 + h), C(rcol + 1.6, y0 + h + 2)], 'marble', 'travRoof', y0 + h);
    };
    seg(yb, yb + 72, 24, 22, 'travR');
    loggia(yb + 73, 12, 18, 21.5, 18);
    seg(yb + 87, yb + 172, 21, 18, 'glassRB');
    loggia(yb + 173, 10, 15, 17.2, 14);
    seg(yb + 185, yb + 244, 17, 15, 'goldGlass');
    const yd = yb + 245.5;
    loft([C(16.4, yb + 244), C(16.4, yd)], 'marble', 'travRoof', yb + 244, true);
    loft(
      [0, 0.35, 0.7, 1.05, 1.35, 1.52].map(a => C(15 * Math.cos(a) + 0.3, yd + 15 * Math.sin(a))),
      'bronzeP',
      'bronzeR',
      yd,
      true
    );
    loft([C(2.6, yd + 14.8), C(2.6, yd + 23)], 'trimGold', 'glazedGold', yd, true);
    loft([C(0.5, yd + 23), C(0.06, yd + 62)], 'metal', 'dark', yd, true);
  };
