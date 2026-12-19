  const romeMark = (mk, g, pt) => {
    IMP = ['temple', 'strand', 'gate', 'mast', 'mega'].includes(mk.t);
    romeMark1(mk, g, pt);
    IMP = false;
  };
  // helpers for round and oval monuments
  const ringFlat = (cx, cz, r0, r1, y, key, n) => {
    n = n || 64;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * Math.PI,
        a1 = ((i + 1) / n) * 2 * Math.PI,
        c0 = Math.cos(a0),
        s0 = Math.sin(a0),
        c1 = Math.cos(a1),
        s1 = Math.sin(a1);
      flat(
        key,
        [
          [cx + c0 * r0, cz + s0 * r0],
          [cx + c0 * r1, cz + s0 * r1],
          [cx + c1 * r1, cz + s1 * r1],
          [cx + c1 * r0, cz + s1 * r0]
        ],
        y
      );
    }
  };
  // one wall panel with an arch, between two map points, facing away from (cx, cz); an engaged column on its left edge
  const arcPanel = (A, B, cx, cz, yb, h, key, ground, depth) => {
    const w = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (w < 2) return;
    const tx = (B[0] - A[0]) / w,
      tz = (B[1] - A[1]) / w,
      mx = (A[0] + B[0]) / 2,
      mz = (A[1] + B[1]) / 2;
    let ix = -tz,
      iz = tx;
    if (ix * (cx - mx) + iz * (cz - mz) < 0) {
      ix = -ix;
      iz = -iz;
    }
    const pt = (u, v) => [A[0] + tx * u + ix * v, A[1] + tz * u + iz * v],
      sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(w, 0);
    sh.lineTo(w, h);
    sh.lineTo(0, h);
    sh.lineTo(0, 0);
    const x0 = Math.min(1.2, w * 0.14),
      x1 = w - x0,
      rr = (x1 - x0) / 2,
      yb0 = ground ? 0 : 1.1,
      ys = h - 2.6 - rr;
    if (ys > yb0 + 1) {
      const hp = new THREE.Path();
      hp.moveTo(x0, yb0);
      hp.lineTo(x1, yb0);
      hp.lineTo(x1, ys);
      hp.absarc(w / 2, ys, rr, 0, Math.PI, false);
      hp.lineTo(x0, yb0);
      sh.holes.push(hp);
    }
    extrudeV(sh, depth || 1.4, pt, 0, yb, key);
    column(pt, 0, -0.45, yb + (ground ? 0 : 0.15), yb + h - 2, Math.min(0.6, w * 0.06));
  };
  const domeAt = (pt, u, v, R, y, key, roofKey) =>
    loft(
      [0, 0.35, 0.7, 1.05, 1.35, 1.54].map(a => ring(pt, u, v, R * Math.cos(a) + 0.08, 20, y + R * Math.sin(a))),
      key,
      roofKey || 'travRoof',
      y,
      true
    );
  const puff = (x, y, z, r) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), W3.mats.steam);
    m.position.set(x, y, z);
    m.renderOrder = 6;
    city.add(m);
  };
  /* The way up to the imperial palace (street walk, 18 Dec 2026: the avenue ended on a lawn under a bare cliff). A
     straight stair from the avenue's end to the palace steps, 12 m wide, its line smoothed out of the hill's terraces
     (no flight steeper than 1 in 2), landings where the ground is level; where it cuts into the hill a terraced wall
     holds the ground back on each side, where it stands out a parapet; a gatehouse arch at the foot. Where it is flush
     with the ground the sides stay open, so the garden stair that zigzags across the hill still crosses it. */
  const palaceStair = (mk, pt, g) => {
    const v0 = -50, // the foot of the palace's own steps
      v1 = -314, // the avenue's end (showcase-city-3.js, the hilltop avenues); v falls from the palace toward it
      ds = 0.5,
      n = Math.round((v0 - v1) / ds) + 1,
      K = 0.5 * ds, // the steepest a flight may be
      gc = [],
      gs = [];
    for (let i = 0; i < n; i++) {
      const v = v0 - i * ds;
      gc.push(Math.max(hAt(...pt(0, v)), SHORE));
      gs.push(Math.max(hAt(...pt(-8, v)), hAt(...pt(8, v)), SHORE));
    }
    gc[0] = g;
    const F = gc.slice(),
      B = gc.slice();
    for (let i = 1; i < n; i++) F[i] = Math.max(gc[i], F[i - 1] - K); // from the top: never falls faster than K
    for (let i = n - 2; i >= 0; i--) B[i] = Math.min(gc[i], B[i + 1] + K); // from the foot: never rises faster than K
    const t = F.map((f, i) => (f + B[i]) / 2),
      q = t.map(y => Math.round(y / 0.3) * 0.3);
    q[0] = Math.round(g / 0.3) * 0.3;
    // the treads: one box for each run at one height
    for (let i = 0; i < n;) {
      let j = i;
      while (j + 1 < n && q[j + 1] === q[i]) j++;
      const va = v0 - (j + 1) * ds + ds / 2,
        vb = v0 - i * ds + ds / 2;
      let lo = Infinity,
        hi = -Infinity,
        hiS = -Infinity;
      for (let k = i; k <= j; k++) {
        lo = Math.min(lo, gc[k]);
        hi = Math.max(hi, gc[k]);
        hiS = Math.max(hiS, gs[k]);
      }
      const y = Math.max(q[i], hi + 0.08), // never under the turf
        yb = Math.min(lo, y) - 1.2;
      solid(box(j - i > 6 ? 'blockStone' : 'marble', pt, -6, 6, va, vb + 0.02, yb, y, 'travRoof'), yb, y);
      // the sides: a terraced wall where the hill stands over the stair, a parapet where the stair stands out
      const cut = hiS - y,
        fill = y - lo;
      if (cut > 0.7 || fill > 0.7) {
        const yt = cut > 0.7 ? Math.ceil((hiS + 0.4) / 1.5) * 1.5 : y + 1.0;
        for (const sx of [-1, 1]) {
          solid(box('blockStone', pt, sx > 0 ? 6 : -7, sx > 0 ? 7 : -6, va, vb + 0.02, yb, yt, 'travRoof'), yb, yt);
          box('marble', pt, sx > 0 ? 5.9 : -7.1, sx > 0 ? 7.1 : -5.9, va, vb + 0.02, yt, yt + 0.25, 'travRoof');
        }
      }
      i = j + 1;
    }
    // no tree on the stair
    for (let v = v0; v > v1; v -= 10) W3.clearings.push([...pt(0, v), 9]);
    // the gatehouse at the foot: an arch across the stair, the palace's neon in its frieze, a lamp each side
    const vg = v1 + 4,
      yg = q[n - 1],
      hw = 9,
      ow = 8,
      ys = yg + 4.5,
      yt = yg + 11.5,
      G = (u, v) => pt(u, vg + v),
      dn = [-Math.sin(mk.a), Math.cos(mk.a)];
    mkArchWall('ochreArch', pt(-hw, vg), pt(hw, vg), yg - 1.5, yt, ow, ys, null, dn, 1.6, true);
    for (const sx of [-1, 1])
      solid([G(sx * hw, 0), G((sx * ow) / 2, 0), G((sx * ow) / 2, 1.6), G(sx * hw, 1.6)], yg - 1.5, yt);
    solid([G(-hw, 0), G(hw, 0), G(hw, 1.6), G(-hw, 1.6)], ys + ow / 2, yt);
    box('marble', G, -hw - 0.4, hw + 0.4, -0.4, 2.0, yt, yt + 0.6, 'travRoof');
    box('marble', G, -hw - 0.3, hw + 0.3, -0.3, 1.9, yg - 1.5, yg + 0.8, 'travRoof');
    for (const v of [-0.06, 1.66]) neonQuad('neonV', G(-ow / 2, v), G(ow / 2, v), yt - 1.6, yt - 1.3);
    eagle(G, 0, -0.1, yt - 3.4, 1.3);
    for (const sx of [-1, 1]) brazier(pt, sx * 11, vg - 2, yg);
  };
  const romeMark1 = (mk, g, pt) => {
    const hs = hash2(mk.x * 1.3, mk.y * 2.1),
      hs2 = hash2(mk.y * 0.7, mk.x * 1.9);
    // height: the floors set when it was placed (3.6 m each), or for older saves the varied height it always had
    if (mk.t === 'pagoda')
      templeTower(
        'A',
        pt,
        -16,
        16,
        -21,
        21,
        g,
        g - 2,
        mk.n ? mk.n * 3.6 : 150 + 70 * hs,
        hs,
        hs2,
        hs > 0.5,
        guildAt(mk.x, mk.y)
      );
    else if (mk.t === 'temple')
      templeTower(
        'B',
        pt,
        -21,
        21,
        -25,
        25,
        g,
        g - 2,
        mk.n ? mk.n * 3.6 : 130 + 60 * hs,
        hs,
        hs2,
        false,
        guildAt(mk.x, mk.y)
      );
    else if (mk.t === 'strand') {
      // the old temple, whole, with columns all round
      const yP = g + 2,
        Hc = 10;
      solid(box('marble', pt, -10, 10, -17, 17, g - 2, yP, 'travRoof'), g - 2, yP);
      for (let s = 0; s < 4; s++)
        box('marble', pt, -8, 8, -17 - 3 + 0.75 * s, -17, g - 2, g + 0.5 * (s + 1), 'travRoof');
      for (let i = 0; i < 6; i++) {
        const u = -8 + i * 3.2;
        column(pt, u, -15.6, yP, yP + Hc, 0.55);
        column(pt, u, 15.6, yP, yP + Hc, 0.55);
      }
      for (let j = 1; j < 10; j++) {
        const v = -15.6 + j * 3.12;
        column(pt, -8.4, v, yP, yP + Hc, 0.55);
        column(pt, 8.4, v, yP, yP + Hc, 0.55);
      }
      solid(box('ochreR', pt, -5.5, 5.5, -11, 13, yP, yP + Hc, null), yP, yP + Hc);
      bronzeDoor(pt, -1.5, 1.5, -11, yP, 6, -1);
      box('marble', pt, -9.4, 9.4, -16.4, 16.4, yP + Hc, yP + Hc + 1.6, 'travRoof');
      pediment(pt, -9.4, 9.4, -16.4, 16.4, yP + Hc + 2.4, 4, 'tile');
      // four legs, a transfer storey with a neon belt, and the corporation's tower above
      const yL = g + 36;
      for (const [u, v] of [
        [-21, -22],
        [21, -22],
        [-21, 22],
        [21, 22]
      ]) {
        const c = box('travR', pt, u - 4.5, u + 4.5, v - 4.5, v + 4.5, g - 1.5, yL, 'travRoof');
        solid(c, g - 1.5, yL);
        for (let y = g + 6; y < yL; y += 10)
          box('bronzeP', pt, u - 4.8, u + 4.8, v - 4.8, v + 4.8, y, y + 0.7, 'bronzeR');
      }
      const slab = box('concR', pt, -27, 27, -27, 27, yL, yL + 7, null);
      flat('travRoof', slab, yL);
      solid(slab, yL, yL + 7);
      const c4 = [
        [-27, -27.08],
        [27, -27.08],
        [27.08, 27],
        [-27.08, 27]
      ];
      neonQuad('neonT', pt(-27, -27.08), pt(27, -27.08), yL + 3, yL + 3.6);
      neonQuad('neonT', pt(27.08, -27), pt(27.08, 27), yL + 3, yL + 3.6);
      neonQuad('neonT', pt(27, 27.08), pt(-27, 27.08), yL + 3, yL + 3.6);
      neonQuad('neonT', pt(-27.08, 27), pt(-27.08, -27), yL + 3, yL + 3.6);
      shaft(pt, -23, 23, -21, 21, yL + 7, g + 235, pick(['glassR', 'glassRB', 'goldGlass'], hs2), hs, { dome: true });
    } else if (mk.t === 'gate') {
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
    } else if (mk.t === 'colossus') {
      // a bronze giant on a pedestal: radiate crown, a raised torch that burns cyan, the standard in the other hand
      const yb = g - 1,
        yP = yb + 13,
        S5 = 8;
      // the pedestal in plain coursed stone (it showed a house facade's windows; street walk of 17 Dec 2026), a bronze door
      // on the +v face (toward the coast avenue), bronze cramps; a paved plinth round it with steps down on every side
      solid(box('templeStone', pt, -7, 7, -7, 7, yb, yP, 'travRoof'), yb, yP);
      bronzeDoor(pt, -1.5, 1.5, 8, g + 0.4, 3.8, 1);
      for (const v of [-7.04, 7.04])
        for (const u of [-5, -2.5, 2.5, 5])
          box(
            'bronzeP',
            pt,
            u - 0.3,
            u + 0.3,
            Math.min(v, v * 1.01),
            Math.max(v, v * 1.01),
            yb + 10.6,
            yb + 10.8,
            null
          );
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
    } else if (mk.t === 'capitol') {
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
    } else if (mk.t === 'hcol') {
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
    } else if (mk.t === 'cavea') {
      /* Cavea steps: eighteen rows of stone seats in a half circle, a stage in front with a screen in the scaenae frons,
         a colonnade along the top. You can sit anywhere on it: every row is a step. */
      const yb = g - 1,
        NR = 18,
        R0 = 12,
        DR = 1.6,
        RH = 0.5,
        NA = 28,
        arc = r => {
          const o = [];
          for (let i = 0; i <= NA; i++) {
            const t = (i / NA) * Math.PI;
            o.push(pt(Math.cos(t) * r, Math.sin(t) * r));
          }
          return o;
        };
      for (let k = 0; k < NR; k++) {
        const r0 = R0 + k * DR,
          r1 = r0 + DR,
          yt = g + (k + 1) * RH,
          a0 = arc(r0),
          a1 = arc(r1),
          poly = a1.concat(a0.slice().reverse());
        solid(poly, yb, yt);
        for (let i = 0; i < NA; i++) {
          flat(k % 6 === 5 ? 'travRoof' : 'travRoof', [a0[i], a0[i + 1], a1[i + 1], a1[i]], yt);
          wall('marble', a0[i + 1], a0[i], yt - RH - 0.02, yt, yb);
        }
        wall('travArch', a0[0], a1[0], yb, yt, yb);
        wall('travArch', a1[NA], a0[NA], yb, yt, yb);
        if (k === 0) for (let i = 0; i < NA; i++) neonQuad('neonC', a0[i + 1], a0[i], yt - 0.12, yt + 0.02);
      }
      const yTop = g + NR * RH,
        rT = R0 + NR * DR,
        aT = arc(rT);
      for (let i = 0; i < NA; i++) wall('arcR3', aT[i], aT[i + 1], yb, yTop, yb);
      for (let i = 0; i <= NA; i += 2) {
        const t = (i / NA) * Math.PI;
        column(pt, Math.cos(t) * (rT - 0.8), Math.sin(t) * (rT - 0.8), yTop, yTop + 6, 0.45);
      }
      for (let i = 0; i < NA; i++) {
        const t0 = (i / NA) * Math.PI,
          t1 = ((i + 1) / NA) * Math.PI,
          A0 = pt(Math.cos(t0) * (rT - 1.6), Math.sin(t0) * (rT - 1.6)),
          A1 = pt(Math.cos(t1) * (rT - 1.6), Math.sin(t1) * (rT - 1.6)),
          B0 = pt(Math.cos(t0) * (rT + 0.1), Math.sin(t0) * (rT + 0.1)),
          B1 = pt(Math.cos(t1) * (rT + 0.1), Math.sin(t1) * (rT + 0.1));
        flat('travRoof', [A0, A1, B1, B0], yTop + 6.8);
        wall('marble', B0, B1, yTop + 6, yTop + 6.8, yTop + 6);
        wall('marble', A1, A0, yTop + 6, yTop + 6.8, yTop + 6);
      }
      // the stage and the scaenae frons
      solid(box('templeStone', pt, -16, 16, -12, -1, yb, g + 1.4, 'travRoof'), yb, g + 1.4);
      neonQuad('neonV', pt(16, -0.95), pt(-16, -0.95), g + 1.1, g + 1.35);
      solid(box('marble', pt, -19, 19, -14.5, -12, yb, g + 15, 'travRoof'), yb, g + 15);
      screenDecal(((mk.x + mk.y) | 0) % 5, pt, -8, 8, -11.94, g + 3.5, g + 11.5, 1);
      for (const u of [-16.5, -13, -10, 10, 13, 16.5]) column(pt, u, -11.2, g + 1.4, g + 13, 0.55);
      box('marble', pt, -19.5, 19.5, -12.2, -10.4, g + 13, g + 14.2, 'travRoof');
      for (const u of [-14, 14]) statue(pt, u, -6.5, g + 1.4, 1.3, u < 0 ? 'holoC' : 'holoV');
      for (const u of [-rT + 1, rT - 1]) brazier(pt, u, 1, yTop);
    } else if (mk.t === 'harbour') {
      /* Harbour: a quay along the shore, two moles reaching into the water with a lighthouse on the west one,
         warehouses with arcades behind the quay, ships moored inside the moles. The front (-v) faces the sea. */
      const qy = WATER + 1.8,
        yd = Math.min(WATER - 3, g - 2);
      solid(box('blockStone', pt, -55, 55, -12, 18, yd, qy, 'travRoof'), yd, qy);
      neonQuad('neonC', pt(55, -12.06), pt(-55, -12.06), qy - 0.35, qy - 0.1);
      flat('travRoof', [pt(-55, -12), pt(55, -12), pt(55, 18), pt(-55, 18)], qy + 0.01);
      for (const sg of [-1, 1]) {
        const u0 = sg < 0 ? -55 : 48,
          u1 = sg < 0 ? -48 : 55;
        solid(box('blockStone', pt, u0, u1, -50, -12, yd, qy, 'travRoof'), yd, qy);
        wall(
          'arcR3',
          sg < 0 ? pt(u1 + 0.05, -50) : pt(u0 - 0.05, -12),
          sg < 0 ? pt(u1 + 0.05, -12) : pt(u0 - 0.05, -50),
          WATER - 0.5,
          qy - 0.4,
          yd
        );
        for (let v = -46; v < -12; v += 6) {
          const f = frame(...pt((u0 + u1) / 2, v), 0);
          box('bronzeP', f, -0.3, 0.3, -0.3, 0.3, qy, qy + 0.7, 'bronzeR');
        }
      }
      for (let u = -50; u <= 50; u += 8) box('bronzeP', pt, u - 0.3, u + 0.3, -11.2, -10.6, qy, qy + 0.7, 'bronzeR');
      // the lighthouse: a square tower, an octagonal stage, a round lantern with a beacon
      {
        const lu = -51.5,
          lv = -44,
          ya = qy + 16,
          yb2 = ya + 11,
          yc = yb2 + 7;
        solid(box('travArch', pt, lu - 5, lu + 5, lv - 5, lv + 5, qy, ya, 'travRoof'), qy, ya);
        box('marble', pt, lu - 5.6, lu + 5.6, lv - 5.6, lv + 5.6, ya - 0.8, ya, 'travRoof');
        loft([ring(pt, lu, lv, 4, 8, ya), ring(pt, lu, lv, 3.6, 8, yb2)], 'travR', 'travRoof', ya, true);
        loft([ring(pt, lu, lv, 4.4, 8, yb2), ring(pt, lu, lv, 4.4, 8, yb2 + 0.8)], 'marble', 'travRoof', yb2, true);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * 2 * Math.PI;
          column(pt, lu + Math.cos(a) * 2.6, lv + Math.sin(a) * 2.6, yb2 + 0.8, yc, 0.3);
        }
        loft(
          [ring(pt, lu, lv, 1.7, 12, yb2 + 0.8), ring(pt, lu, lv, 1.4, 12, yc - 0.5)],
          'neonC',
          'travRoof',
          yb2 + 0.8,
          true
        );
        domeAt(pt, lu, lv, 3.2, yc, 'goldR', 'glazedGold');
        statue(pt, lu, lv, yc + 3, 0.9, 'goldR');
      }
      // warehouses
      solid(box('brickArch', pt, -46, 46, 19, 31, qy, qy + 12, 'travRoof'), qy, qy + 12);
      wall('arcR3', pt(-45, 18.94), pt(45, 18.94), qy, qy + 4.8, qy);
      box('marble', pt, -46.5, 46.5, 18.5, 31.5, qy + 11.3, qy + 12, 'tile');
      for (const u of [-30, 0, 30])
        screenDecal([4, 3, 2][((u + 30) / 30) | 0], pt, u - 6, u + 6, 18.9, qy + 6, qy + 10.5, -1);
      // ships: a hull, a deck, a mast with a sail and a lantern
      for (const [u, sail] of [
        [-28, 'awnR'],
        [-6, 'awnW'],
        [20, 'awnB']
      ]) {
        const L = 24,
          W = 6.5,
          sec = [],
          NS = 9,
          v0 = -40;
        for (let k = 0; k <= NS; k++) {
          const t = k / NS,
            w = (W / 2) * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), 0.6),
            v = v0 + t * L,
            top = WATER + 1.6 + 1.4 * Math.pow(Math.abs(t - 0.5) * 2, 3),
            bot = WATER - 1.2;
          sec.push(
            [
              [-w, top],
              [w, top],
              [w * 0.45, bot],
              [-w * 0.45, bot]
            ].map(([du, y]) => P3(pt(u + du, v), y))
          );
        }
        loft(sec, 'porphyry', 'travRoof', WATER - 1.2, true);
        const yd2 = WATER + 1.6;
        box('bronzeP', pt, u - 0.2, u + 0.2, -29.2, -28.8, yd2, yd2 + 16, 'bronzeR');
        quad(
          'W:' + sail,
          P3(pt(u - 5, -29.4), yd2 + 15),
          P3(pt(u + 5, -29.4), yd2 + 15),
          P3(pt(u + 5.6, -29.8), yd2 + 4),
          P3(pt(u - 5.6, -29.8), yd2 + 4),
          Z2,
          Z2,
          Z2,
          Z2
        );
        neonQuad('neonV', pt(u - 5, -29.35), pt(u + 5, -29.35), yd2 + 14.6, yd2 + 15);
      }
    } else if (mk.t === 'sanct') {
      /* Terraced sanctuary, after Praeneste: four terraces, each fronted by an arcade, gardens on every level,
         one broad stairway straight up the middle, statues and braziers on the edges, a gilded tholos on the top */
      const NT = 4,
        TH = 7,
        D = 15,
        yb =
          Math.min(
            g,
            ...[
              [-40, -36],
              [0, -36],
              [40, -36]
            ].map(([u, v]) => hAt(...pt(u, v)))
          ) - 1,
        tops = [];
      for (let k = 0; k < NT; k++) {
        const gf = Math.max(...[-30, 0, 30].map(u => hAt(...pt(u, -36 + k * D + 2))));
        tops.push(Math.max(k ? tops[k - 1] + TH : yb + TH, gf + TH));
      }
      const top = k => tops[k];
      for (let k = 0; k < NT; k++) {
        const u0 = -40 + k * 4,
          u1 = 40 - k * 4,
          v0 = -36 + k * D,
          v1 = 36,
          yt = top(k),
          key = k % 2 ? 'travArch' : 'ochreArch';
        solid(box(key, pt, u0, u1, v0, v1, k ? top(k - 1) : yb, yt, 'travRoof'), k ? top(k - 1) : yb, yt);
        // the arcade along the front, split by the stairway
        for (const [a, b] of [
          [u0 + 1, -7],
          [7, u1 - 1]
        ])
          wall(
            pick(['arcR1', 'arcR3'], k * 0.37),
            pt(a, v0 - 0.06),
            pt(b, v0 - 0.06),
            yt - TH + 0.6,
            yt - 1.4,
            yt - TH
          );
        box('marble', pt, u0 - 0.5, u1 + 0.5, v0 - 0.5, v1 + 0.3, yt - 0.8, yt, 'travRoof');
        neonQuad(k % 2 ? 'neonC' : 'neonV', pt(u0 - 0.55, v0 - 0.56), pt(u1 + 0.55, v0 - 0.56), yt - 0.65, yt - 0.35);
        // the garden on the terrace in front of the next level: lawn, a hedge along the edge, cypresses, statues, braziers
        const gv1 = k < NT - 1 ? v0 + D : v1 - 2;
        for (const [a, b] of [
          [u0 + 1.5, -7.5],
          [7.5, u1 - 1.5]
        ]) {
          flat('garden', [pt(a, v0 + 1.2), pt(b, v0 + 1.2), pt(b, gv1 - 1), pt(a, gv1 - 1)], yt + 0.02);
          box('hedge', pt, a, b, v0 + 0.3, v0 + 1.1, yt, yt + 1.1, 'hedgeTop');
          for (let u = a + 3; u < b - 2; u += 7) {
            const f = frame(...pt(u, (v0 + gv1) / 2), 0);
            loft(
              [
                ring(f, 0, 0, 0.9, 8, yt),
                ring(f, 0, 0, 1.1, 8, yt + 4),
                ring(f, 0, 0, 0.05, 8, yt + 9 + ((u * 7) % 3))
              ],
              'hedge',
              'hedgeTop',
              yt,
              false
            );
          }
        }
        for (const u of [u0 + 1, u1 - 1]) {
          box('marble', pt, u - 1, u + 1, v0 + 0.4, v0 + 2.4, yt, yt + 2.4, 'travRoof');
          statue(pt, u, v0 + 1.4, yt + 2.4, 1, k === NT - 1 ? 'goldR' : 'bronzeP');
        }
        for (const u of [-8.5, 8.5]) brazier(pt, u, v0 + 1.2, yt);
        // the stairway: up the front of this terrace from the level below
        const ys = k ? top(k - 1) : yb + 1,
          n = Math.ceil((yt - ys) / 0.3),
          run = Math.min(0.62, (D - 3) / n),
          sv0 = v0 - n * run - 0.5;
        for (let j = 0; j < n; j++) {
          const y1s = ys + ((j + 1) * (yt - ys)) / n,
            va = sv0 + j * run;
          solid(box('marble', pt, -6.5, 6.5, va, va + run + 0.02, ys - 0.2, y1s, 'travRoof'), ys - 0.2, y1s);
          // the cheek walls: solid, stepping up with the stair a metre over each tread (they were bare ribbons)
          for (const sg of [-1, 1])
            solid(
              box(
                'marble',
                pt,
                sg > 0 ? 6.5 : -7.3,
                sg > 0 ? 7.3 : -6.5,
                va,
                va + run + 0.02,
                ys - 0.2,
                y1s + 1,
                'travRoof'
              ),
              ys - 0.2,
              y1s + 1
            );
        }
      }
      /* the forecourt: a paved stone apron from the avenue's end to the first arcade, level with the foot of the stair,
         clear of trees, so the stair starts from a square and not from the lawn (street walk, 18 Dec 2026) */
      {
        const yF = Math.max(yb + 1.05, hAt(...pt(0, -50)) + 0.12);
        solid(box('blockStone', pt, -24, 24, -51, -36.6, yb - 1.5, yF, 'travRoof'), yb - 1.5, yF);
        for (const u of [-16, 0, 16]) W3.clearings.push([...pt(u, -43), 13]);
        for (const u of [-12, 12]) W3.clearings.push([...pt(u, -53), 8]);
        for (const u of [-22, 22]) brazier(pt, u, -44.5, yF);
      }
      const yT = top(NT - 1);
      tholos(pt, 0, 16, 10, yT, true);
      for (const u of [-24, 24])
        for (const v of [14, 28]) {
          box('marble', pt, u - 1.2, u + 1.2, v - 1.2, v + 1.2, yT, yT + 3, 'travRoof');
          statue(pt, u, v, yT + 3, 1.3, u > 0 === v > 20 ? 'holoC' : 'holoV');
        }
    } else if (mk.t === 'mega') {
      megaStructure(mk, g);
    } else if (mk.t === 'amph') {
      /* The absorbed amphitheatre: two storeys of the old arena's arcades still stand; houses have grown into the ring
         above and behind them; the arena itself is dug out again, a steep bowl of seats round a sand floor three
         storeys below the street (67-sunken-arena.js). */
      const A = 80,
        B = 66,
        Ai = 56,
        Bi = 42,
        N = 44,
        E = (a, b, t) => pt(a * Math.cos(t), b * Math.sin(t)),
        cx = mk.x,
        cz = mk.y;
      for (let i = 0; i < N; i++) {
        const t0 = (i / N) * 2 * Math.PI,
          t1 = ((i + 1) / N) * 2 * Math.PI,
          O0 = E(A, B, t0),
          O1 = E(A, B, t1);
        arcPanel(O0, O1, cx, cz, g - 1, 9.5, 'marble', true, 1.2);
        arcPanel(O0, O1, cx, cz, g + 8.5, 9.5, 'marble', false, 1.2);
        const Q0 = E(A - 2.6, B - 2.6, t0),
          Q1 = E(A - 2.6, B - 2.6, t1),
          I0 = E(Ai, Bi, t0),
          I1 = E(Ai, Bi, t1);
        flat('loggiaDark', [O0, O1, Q1, Q0], g + 8.5);
        flat('travRoof', [O0, O1, Q1, Q0], g + 18);
        if (i % 11 === 0) {
          // a passage into the piazza: its name carved over the arch with a line of light, a ticket booth and a food
          // seller beside it on the street, so the arena announces itself
          const Mx = (O0[0] + O1[0]) / 2,
            Mz = (O0[1] + O1[1]) / 2,
            l = Math.hypot(O1[0] - O0[0], O1[1] - O0[1]),
            ex = (O1[0] - O0[0]) / l,
            ez = (O1[1] - O0[1]) / l,
            sg = -ez * (Mx - cx) + ex * (Mz - cz) > 0 ? 1 : -1,
            nx = -ez * sg,
            nz = ex * sg,
            pF = (s2, d) => [Mx + ex * s2 + nx * d, Mz + ez * s2 + nz * d];
          decal('in' + ((i + (cx | 0)) % INSCR.length), pF, -3.6, 3.6, 0.35, g + 7.0, g + 8.2, 1);
          neonQuad('neonC', pF(-3.6, 0.37), pF(3.6, 0.37), g + 6.8, g + 6.95);
          for (const [s2, key2] of [
            [-7.5, 'awnR'],
            [7.5, 'awnY']
          ]) {
            const y0 = Math.max(hAt(...pF(s2, 2.5)), g - 0.5);
            solid(box('ochreR', pF, s2 - 0.9, s2 + 0.9, 1.6, 3.2, y0 - 0.3, y0 + 1.1, 'travRoof'), y0 - 0.3, y0 + 1.1);
            for (const [a2, b2] of [
              [-0.95, 1.55],
              [0.95, 1.55],
              [-0.95, 3.25],
              [0.95, 3.25]
            ])
              box('bronzeP', pF, s2 + a2 - 0.05, s2 + a2 + 0.05, b2 - 0.05, b2 + 0.05, y0, y0 + 2.5, 'bronzeR');
            box(key2, pF, s2 - 1.1, s2 + 1.1, 1.4, 3.4, y0 + 2.5, y0 + 2.65, key2);
            box(s2 < 0 ? 'neonC' : 'neonV', pF, s2 - 0.5, s2 + 0.5, 1.55, 1.6, y0 + 1.6, y0 + 2.0, null);
          }
          continue;
        }
        const hh = hash2(i * 5.3, cx),
          fl = 5 + ((hh * 4) | 0),
          top = g + 4.8 + (fl - 1) * 3.3 + hh * 0.6,
          key = pick(['ochreR', 'terraR', 'travArch', 'ochreArch', 'brickR'], hh),
          par = 'party' + (i % 3);
        /* behind the ground arches: taberna fronts, workshops and patched brick, each its own, a few left dark (they were
           all flat black; street walk of 17 Dec 2026); the upper loggia stays dark */
        const hf = hash2(i * 2.9 + 0.4, cz * 0.01 + 3.3);
        if (hf < 0.14) wall('loggiaDark', Q0, Q1, g - 1, g + 8.5, g);
        else {
          wall(pick(['arcR1', 'arcR3', 'shopB', 'arcR2', 'shopA', 'arcR3'], hf), Q0, Q1, g - 1, g + 4.8, g - 1);
          wall(hf > 0.6 ? 'brickR' : key, Q0, Q1, g + 4.8, g + 8.5, g + 4.8);
        }
        wall('loggiaDark', Q0, Q1, g + 8.5, g + 18, g);
        wall(key, Q0, Q1, g + 18, top, g + 18);
        wall(pick(['arcR1', 'arcR3', 'arcR2', 'arcR3'], hash2(hh, 3)), I1, I0, g - 1, g + 4.8, g - 1);
        wall(key, I1, I0, g + 4.8, top, g + 4.8);
        const inH = [(Q0[0] + Q1[0] + I0[0] + I1[0]) / 4, (Q0[1] + Q1[1] + I0[1] + I1[1]) / 4]; // the side walls face out of the house
        wall(par, Q1, I1, g - 1, top, g, inH);
        wall(par, I0, Q0, g - 1, top, g, inH);
        flat(hh > 0.7 ? 'garden' : 'tile', [Q0, Q1, I1, I0], top);
        solid([Q0, Q1, I1, I0], g - 1, top);
        if (hh > 0.55) box('pot', frame(I0[0], I0[1], 0), -0.3, 0.3, -0.3, 0.3, top, top + 0.5, 'flowerR');
      }
      // rings of light round the old arcades: warm white-gold along the top, deep red between the storeys
      for (const [dd, y0n, y1n, nk] of [
        [0.25, g + 17.6, g + 18.05, 'neonC'],
        [0.25, g + 8.6, g + 8.9, 'neonV']
      ]) {
        const rA = [],
          rB = [];
        for (let i = 0; i <= 88; i++) {
          const t = (i / 88) * 2 * Math.PI,
            q = E(A + dd, B + dd, t);
          rA.push([q[0], y0n, q[1]]);
          rB.push([q[0], y1n, q[1]]);
        }
        for (let i = 0; i < 88; i++) {
          quad('W:' + nk, rA[i + 1], rA[i], rB[i], rB[i + 1], Z2, Z2, Z2, Z2);
          quad('W:' + nk, rA[i], rA[i + 1], rB[i + 1], rB[i], Z2, Z2, Z2, Z2);
        }
      }
      if (W3.exCtx) sunkenArena(mk, g, pt, E, Ai, Bi, N);
      else {
        // (no dig mask to open the ground with: the old level piazza) a ring of holograms of the old games
        for (let k = 0; k < 6; k++) {
          const t = (k / 6) * 2 * Math.PI + 0.26,
            q = E(Ai - 8, Bi - 8, t),
            f = frame(q[0], q[1], t + Math.PI / 2);
          loft([ring(f, 0, 0, 1.6, 16, g), ring(f, 0, 0, 1.6, 16, g + 0.5)], 'marble', 'travRoof', g, true);
          loft(
            [ring(f, 0, 0, 1.3, 16, g + 0.52), ring(f, 0, 0, 1.3, 16, g + 0.6)],
            k % 2 ? 'neonV' : 'neonC',
            'travRoof',
            g + 0.52,
            true
          );
          statue(f, 0, 0, g + 0.6, 2.4, k % 2 ? 'holoV' : 'holoC', { wide: true });
        }
        // the piazza fountain
        const pq = frame(cx, cz, 0);
        box('marble', pq, -4, 4, -4, 4, g - 0.5, g + 0.7, 'waterR');
        box('marble', pq, -0.6, 0.6, -0.6, 0.6, g + 0.7, g + 3.6, 'travRoof');
        box('bronzeP', pq, -0.3, 0.3, -0.3, 0.3, g + 3.6, g + 5.4, 'bronzeR');
      }
    } else if (mk.t === 'thermae') {
      baths(mk, g, pt); // 62-baths.js
      /* the forecourt was bare (street walk of 17 Dec 2026): stalls down both sides facing the middle, benches and
         a tree in a stone ring at each corner, the walk to the portico left free */
      for (let v = -59; v <= -47; v += 4)
        for (const sx of [-1, 1]) marketStall(pt, sx * 24, v, -sx, (v + 60) / 4 + (sx > 0 ? 2 : 0));
      for (const sx of [-1, 1]) {
        for (const v of [-56, -50]) bench(pt, sx * 15, v);
        for (const v of [-60, -46]) {
          const q = pt(sx * 19, v),
            y = Math.max(hAt(q[0], q[1]), SHORE);
          loft(
            [ring(pt, sx * 19, v, 1.3, 16, y), ring(pt, sx * 19, v, 1.3, 16, y + 0.5)],
            'marble',
            'travRoof',
            y,
            true
          );
          (W3.restTrees = W3.restTrees || []).push({
            x: q[0],
            z: q[1],
            y: y + 0.5,
            conifer: false,
            wild: false,
            r: 0.3,
            zt: ZT.PLAZA,
            sp: 'plane'
          });
        }
      }
    } else if (mk.t === 'poolhall') {
      poolHall(mk, g, pt); // 63-pool-hall.js
    } else if (mk.t === 'forum') {
      forum(mk, g, pt); // 66-forum.js
    } else if (mk.t === 'obelisk') {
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
    } else if (mk.t === 'basilica') {
      /* A basilica hall raised onto the viaduct: the line runs up the nave between colonnades, the apse closes the far end.
         It turns to follow the nearest rail line and sits at that line's height. */
      const rl = railNear(mk.x, mk.y, 50)[0],
        o = rl && W3.profiles.find(q => q.p === rl.p),
        ang = rl ? rl.ang : mk.a;
      const yF = o ? o.pr.d[Math.min(rl.i, o.pr.n - 1)] - 1.3 : g + 6,
        yP = yF + 1.3 + STATION.plat,
        flip = rl && rl.endA < rl.endB ? -1 : 1;
      const Q = frame(mk.x, mk.y, ang + (flip < 0 ? Math.PI : 0)),
        HL = 45,
        NW = 13,
        W = 21,
        yA = yF + 13,
        yC = yF + 28,
        yR = yC + 7;
      const base = box('brickArch', Q, -HL, HL, -W, W, g - 1.5, yF, null);
      solid(base, g - 1.5, yF);
      flat('travRoof', base, yF);
      for (const sg of [-1, 1]) {
        // aisle walls, lean-to roofs, clerestory, the nave colonnades
        wall('travArch', Q(-HL, sg * W), Q(HL, sg * W), yF, yA, yF);
        solid([Q(-HL, sg * W), Q(HL, sg * W), Q(HL, sg * (W - 0.8)), Q(-HL, sg * (W - 0.8))], yF, yA);
        quad(
          'R:tile',
          P3(Q(-HL, sg * (W + 0.8)), yA),
          P3(Q(HL, sg * (W + 0.8)), yA),
          P3(Q(HL, sg * NW), yA + 4.5),
          P3(Q(-HL, sg * NW), yA + 4.5),
          Z2,
          Z2,
          Z2,
          Z2
        );
        wall('travArch', Q(-HL, sg * NW), Q(HL, sg * NW), yA + 4.5, yC, yA + 4.5);
        neonQuad('neonT', Q(-HL, sg * (W + 0.06)), Q(HL, sg * (W + 0.06)), yA - 0.7, yA - 0.4);
        quad(
          'R:tile',
          P3(Q(-HL - 1, sg * (NW + 1)), yC),
          P3(Q(HL + 1, sg * (NW + 1)), yC),
          P3(Q(HL + 1, 0), yR),
          P3(Q(-HL - 1, 0), yR),
          Z2,
          Z2,
          Z2,
          Z2
        );
        for (let u = -HL + 4; u <= HL - 3; u += 6.5) column(Q, u, sg * NW, yP, yA + 4.5, 0.6);
        box(
          'marble',
          Q,
          -HL,
          HL,
          sg > 0 ? NW - 0.7 : -NW - 0.7,
          sg > 0 ? NW + 0.7 : -NW + 0.7,
          yA + 4.5,
          yA + 5.6,
          'travRoof'
        );
        flat(
          'travRoof',
          [Q(-HL, sg * (NW + 0.7)), Q(HL, sg * (NW + 0.7)), Q(HL, sg * (W - 0.8)), Q(-HL, sg * (W - 0.8))],
          yP
        );
        solid([Q(-HL, sg * (NW + 0.7)), Q(HL, sg * (NW + 0.7)), Q(HL, sg * (W - 0.8)), Q(-HL, sg * (W - 0.8))], yF, yP);
        for (let u = -HL + 6; u < HL - 4; u += 13)
          box('neonG', Q, u - 0.3, u + 0.3, sg * (NW - 3) - 0.3, sg * (NW - 3) + 0.3, yA - 1, yA - 0.4, null);
      }
      // the entrance front: a pedimented facade with a great arch for the trains
      const E = (a, b) => Q(-HL + b, a),
        sh = new THREE.Shape();
      sh.moveTo(-W, 0);
      sh.lineTo(W, 0);
      sh.lineTo(W, yA - yF);
      sh.lineTo(NW, yA - yF);
      sh.lineTo(NW, yC - yF);
      sh.lineTo(-NW, yC - yF);
      sh.lineTo(-NW, yA - yF);
      sh.lineTo(-W, yA - yF);
      sh.lineTo(-W, 0);
      const hh = new THREE.Path();
      hh.moveTo(-8.5, 0);
      hh.lineTo(8.5, 0);
      hh.lineTo(8.5, 8);
      hh.absarc(0, 8, 8.5, 0, Math.PI, false);
      hh.lineTo(-8.5, 0);
      sh.holes.push(hh);
      for (const c of [-17, 17]) {
        const h2 = new THREE.Path();
        h2.moveTo(c - 1.6, 1.3);
        h2.lineTo(c + 1.6, 1.3);
        h2.lineTo(c + 1.6, 6);
        h2.absarc(c, 6, 1.6, 0, Math.PI, false);
        h2.lineTo(c - 1.6, 1.3);
        sh.holes.push(h2);
      }
      extrudeV(sh, 1.6, E, -0.8, yF, 'marble');
      quad(
        'W:marble',
        P3(Q(-HL - 0.9, -NW - 1), yC),
        P3(Q(-HL - 0.9, NW + 1), yC),
        P3(Q(-HL - 0.9, 0), yR),
        P3(Q(-HL - 0.9, 0), yR),
        Z2,
        Z2,
        Z2,
        Z2
      );
      IMP = true;
      for (const v of [-NW + 1, -10.4, 10.4, NW - 1]) column(Q, -HL - 1.6, v, yF + 0.2, yA + 4.5, 0.75);
      IMP = false;
      decal('in' + (((mk.x + mk.y * 5) | 0) % INSCR.length), Q, -NW + 1, NW - 1, -HL - 1.7, yA + 6, yA + 8.8, -1);
      if (true) {
        const k = bk('W:neonT');
        for (let j = 0; j < 14; j++) {
          const a0 = (j / 14) * Math.PI,
            a1 = ((j + 1) / 14) * Math.PI,
            P = (a, e) => {
              const q = Q(-HL - 0.85, Math.cos(a) * (8.5 + e));
              return [q[0], yF + 8 + Math.sin(a) * (8.5 + e), q[1]];
            };
          quad('W:neonT', P(a0, 0.1), P(a1, 0.1), P(a1, 0.45), P(a0, 0.45), Z2, Z2, Z2, Z2);
        }
      }
      // the far end: closed aisles and the apse with its half-dome, a colossal bronze figure and the golden milestone
      for (const sg of [-1, 1]) wall('travArch', Q(HL, sg * NW), Q(HL, sg * W), yF, yA, yF);
      wall('marble', Q(HL, -NW), Q(HL, NW), yA + 4.5, yC, yA + 4.5);
      const ap = [];
      for (let j = 0; j <= 12; j++) {
        const t = -Math.PI / 2 + (j / 12) * Math.PI;
        ap.push(Q(HL + Math.cos(t) * NW, Math.sin(t) * NW));
      }
      for (let j = 0; j < 12; j++) {
        wall('travArch', ap[j], ap[j + 1], yF, yA + 4.5, yF);
        solid([ap[j], ap[j + 1], Q(HL, 0)], yF, yP - 0.6);
      }
      const half = [0, 0.4, 0.8, 1.15, 1.45].map(a => {
        const Rr = NW * Math.cos(a) + 0.05,
          y = yA + 4.5 + NW * Math.sin(a),
          q = [];
        for (let j = 0; j <= 12; j++) {
          const t = -Math.PI / 2 + (j / 12) * Math.PI,
            pp = Q(HL + Rr * Math.cos(t), Rr * Math.sin(t));
          q.push([pp[0], y, pp[1]]);
        }
        return q;
      });
      loft(half, 'brickP', 'travRoof', yA + 4.5, true);
      flat('travRoof', ap.concat([Q(HL, 0)]), yP - 0.6);
      box('marble', Q, HL + 4, HL + 8, -2.5, 2.5, yP - 0.6, yP + 3, 'travRoof');
      box('bronzeP', Q, HL + 5, HL + 7, -1.4, 1.4, yP + 3, yP + 13, 'bronzeR');
      box('goldR', Q, HL + 5.6, HL + 6.4, -0.4, 0.4, yP + 13, yP + 15, 'glazedGold');
      {
        const mq = Q(HL - 3, 0),
          mf = frame(mq[0], mq[1], 0);
        loft([ring(mf, 0, 0, 0.9, 12, yP), ring(mf, 0, 0, 0.75, 12, yP + 3.2)], 'goldR', 'glazedGold', yP, true);
      }
      box('neonG', Q, HL - 0.6, HL - 0.3, -6, 6, yA + 1, yA + 3.4, null);
    } else if (mk.t === 'rotunda') {
      /* A domed drum the lines pass through: arched openings wherever a line crosses the wall, an oculus at the top */
      const lines = railNear(mk.x, mk.y, 40).map(r => {
        const o = W3.profiles.find(q => q.p === r.p);
        return { ang: r.ang, d: o ? o.pr.d[Math.min(r.i, o.pr.n - 1)] : g + 8 };
      });
      const RD = 26,
        hiD = lines.length ? Math.max(...lines.map(l => l.d)) : g + 8,
        yTop = hiD + 16,
        cq = frame(mk.x, mk.y, 0),
        n = 48,
        op = Math.asin(7.5 / RD);
      const cut = a => {
        const o = [];
        for (const l of lines)
          for (const b of [l.ang, l.ang + Math.PI]) {
            const d = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
            if (d < op) o.push([l.d - 1.6, l.d + 9]);
          }
        return o;
      };
      for (let j = 0; j < n; j++) {
        const a0 = (j / n) * 2 * Math.PI,
          a1 = ((j + 1) / n) * 2 * Math.PI,
          A = cq(Math.cos(a0) * RD, Math.sin(a0) * RD),
          B = cq(Math.cos(a1) * RD, Math.sin(a1) * RD),
          cs = cut((a0 + a1) / 2);
        let y = g - 1;
        for (const [c0, c1] of cs.sort((p, q) => p[0] - q[0])) {
          if (c0 > y) wall(y < g + 4 ? 'travArch' : 'travArch', A, B, y, c0, g);
          y = Math.max(y, c1);
        }
        wall('travArch', A, B, y, yTop, g);
        if (!cs.length || cs[0][0] > g + 5)
          solid(
            [
              A,
              B,
              cq(Math.cos(a1) * (RD - 1.2), Math.sin(a1) * (RD - 1.2)),
              cq(Math.cos(a0) * (RD - 1.2), Math.sin(a0) * (RD - 1.2))
            ],
            g - 1,
            cs.length ? cs[0][0] : yTop
          );
      }
      for (let j = 0; j < 16; j++) {
        const a = (j / 16) * 2 * Math.PI;
        if (!cut(a).length)
          column(cq, Math.cos(a) * (RD + 1.1), Math.sin(a) * (RD + 1.1), g - 0.5, Math.min(yTop - 1, g + 16), 0.8);
      }
      loft(
        [ring(cq, 0, 0, RD + 2.1, 40, g + 15.6), ring(cq, 0, 0, RD + 2.1, 40, g + 17)],
        'marble',
        'travRoof',
        g + 15.6,
        true
      );
      ringFlat(mk.x, mk.y, RD, RD + 2.1, g + 15.6, 'loggiaDark');
      ringFlat(mk.x, mk.y, RD, RD + 2.1, g + 17, 'tile');
      loft(
        [ring(cq, 0, 0, RD + 1.4, 40, yTop - 1.2), ring(cq, 0, 0, RD + 1.4, 40, yTop)],
        'marble',
        'travRoof',
        yTop - 1.2,
        true
      );
      loft(
        [ring(cq, 0, 0, RD + 1.45, 40, yTop - 2), ring(cq, 0, 0, RD + 1.45, 40, yTop - 1.6)],
        'neonT',
        'travRoof',
        yTop - 2,
        true
      );
      loft(
        [0, 0.3, 0.6, 0.9, 1.15, 1.32].map(a =>
          ring(cq, 0, 0, RD * Math.cos(a) + 0.08, 32, yTop + RD * 0.8 * Math.sin(a))
        ),
        'goldR',
        'glazedGold',
        yTop,
        true
      );
      const yO = yTop + RD * 0.8 * Math.sin(1.32);
      loft(
        [ring(cq, 0, 0, RD * Math.cos(1.32) + 0.3, 24, yO), ring(cq, 0, 0, RD * Math.cos(1.32) + 0.3, 24, yO + 0.8)],
        'neonC',
        'travRoof',
        yO,
        true
      );
      decal(
        'in' + (((mk.x * 2 + mk.y) | 0) % INSCR.length),
        frame(mk.x, mk.y, (lines[0] ? lines[0].ang : 0) + Math.PI / 2),
        -14,
        14,
        -RD - 0.15,
        yTop - 6.5,
        yTop - 3.2,
        -1
      );
      for (const a of [0.35, 0.35 + Math.PI]) {
        const b = (lines[0] ? lines[0].ang : 0) + a,
          p = cq(Math.cos(b) * RD, Math.sin(b) * RD),
          q = cq(Math.cos(b + 0.25) * RD, Math.sin(b + 0.25) * RD);
        door(p, q, [Math.cos(b + 0.12), Math.sin(b + 0.12)], g, 3, 4.2, 'arcDoor', 0);
      }
    } else if (mk.t === 'nymph') {
      /* Nymphaeum: a fountain wall with two rows of niches and statues, columns between, water falling into a long basin */
      solid(box('travR', pt, -20, 20, 2, 7, g - 1, g + 23, 'travRoof'), g - 1, g + 23);
      wall('loggiaDark', pt(-19, 1.98), pt(19, 1.98), g, g + 18, g);
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(40, 0);
      sh.lineTo(40, 23);
      sh.lineTo(0, 23);
      sh.lineTo(0, 0);
      for (const [yb, hN] of [
        [2.5, 7],
        [11, 6.5]
      ])
        for (let c = 0; c < 5; c++) {
          const x0 = 2.4 + c * 7.4,
            x1 = x0 + 4.2,
            r = 2.1,
            hp = new THREE.Path();
          hp.moveTo(x0, yb);
          hp.lineTo(x1, yb);
          hp.lineTo(x1, yb + hN - r);
          hp.absarc((x0 + x1) / 2, yb + hN - r, r, 0, Math.PI, false);
          hp.lineTo(x0, yb);
          sh.holes.push(hp);
        }
      extrudeV(sh, 1.0, (u, v) => pt(u - 20, v), 1, g - 1, 'marble');
      for (const [yb, hN] of [
        [2.5, 7],
        [11, 6.5]
      ])
        for (let c = 0; c < 5; c++) {
          const uc = -20 + 2.4 + c * 7.4 + 2.1,
            y0 = g - 1 + yb;
          box('marble', pt, uc - 0.8, uc + 0.8, 1.2, 2.0, y0, y0 + 0.9, 'travRoof');
          box('bronzeP', pt, uc - 0.45, uc + 0.45, 1.4, 1.9, y0 + 0.9, y0 + 3.5, 'bronzeR');
          box('bronzeP', pt, uc - 0.25, uc + 0.25, 1.45, 1.85, y0 + 3.5, y0 + 4.1, 'bronzeR');
          quad(
            'W:fall',
            P3(pt(uc - 0.7, 0.95), y0),
            P3(pt(uc + 0.7, 0.95), y0),
            P3(pt(uc + 0.7, 0.9), g + 0.6),
            P3(pt(uc - 0.7, 0.9), g + 0.6),
            Z2,
            Z2,
            Z2,
            Z2
          );
        }
      for (let c = 0; c <= 5; c++) {
        const u = -20 + 1.2 + c * 7.4;
        column(pt, Math.min(18.8, u), 0.5, g - 1, g + 18.5, 0.45);
      }
      decal('in' + (((mk.x + mk.y * 7) | 0) % INSCR.length), pt, -17, 17, 0.95, g + 19, g + 22);
      for (const [a, b] of [
        [
          [-22, -8],
          [22, -8]
        ],
        [
          [22, -8],
          [22, 1]
        ],
        [
          [-22, 1],
          [-22, -8]
        ]
      ])
        wall('marble', pt(...a), pt(...b), g - 0.5, g + 0.9, g);
      flat('travRoof', [pt(-22.4, -8.4), pt(22.4, -8.4), pt(22.4, -7.6), pt(-22.4, -7.6)], g + 0.9);
      flat('waterR', [pt(-22, -8), pt(22, -8), pt(22, 1.5), pt(-22, 1.5)], g + 0.6);
      // the square in front: paving, colonnades down both sides, holograms on plinths, braziers, a neon line along the basin
      flat('travRoof', [pt(-25, -31), pt(25, -31), pt(25, -8.5), pt(-25, -8.5)], g + 0.08);
      for (const sg of [-1, 1]) {
        const u = sg * 23.5;
        for (let v = -30; v <= -10; v += 4) column(pt, u, v, g, g + 8, 0.45);
        box('marble', pt, u - 1.2, u + 1.2, -30.8, -9.2, g + 8, g + 9, 'travRoof');
        loft(
          [ring(pt, sg * 12, -22, 1.4, 16, g), ring(pt, sg * 12, -22, 1.4, 16, g + 0.7)],
          'marble',
          'travRoof',
          g,
          true
        );
        statue(pt, sg * 12, -22, g + 0.7, 1.4, sg < 0 ? 'holoC' : 'holoV', { wide: true });
        brazier(pt, sg * 18, -10, g);
        brazier(pt, sg * 18, -29, g);
      }
      neonQuad('neonC', pt(22.4, -8.45), pt(-22.4, -8.45), g + 0.55, g + 0.85);
    } else if (mk.t === 'mast') {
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
    }
  };
