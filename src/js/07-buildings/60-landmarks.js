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
      markGate(mk, g, pt, hs, hs2); // 60-marks-state.js
    } else if (mk.t === 'colossus') {
      markColossus(mk, g, pt, hs, hs2); // 60-marks-state.js
    } else if (mk.t === 'capitol') {
      markCapitol(mk, g, pt, hs, hs2); // 60-marks-state.js
    } else if (mk.t === 'hcol') {
      markHonoraryColumn(mk, g, pt, hs, hs2); // 60-marks-state.js
    } else if (mk.t === 'cavea') {
      markCavea(mk, g, pt, hs, hs2); // 60-marks-arenas.js
    } else if (mk.t === 'harbour') {
      markHarbour(mk, g, pt, hs, hs2); // 60-marks-sacred-water.js
    } else if (mk.t === 'sanct') {
      markSanctuary(mk, g, pt, hs, hs2); // 60-marks-sacred-water.js
    } else if (mk.t === 'mega') {
      megaStructure(mk, g);
    } else if (mk.t === 'amph') {
      markAmphitheatre(mk, g, pt, hs, hs2); // 60-marks-arenas.js
    } else if (mk.t === 'thermae') {
      markThermae(mk, g, pt, hs, hs2); // 60-marks-arenas.js
    } else if (mk.t === 'poolhall') {
      poolHall(mk, g, pt); // 63-pool-hall.js
    } else if (mk.t === 'forum') {
      forum(mk, g, pt); // 66-forum.js
    } else if (mk.t === 'obelisk') {
      markObelisk(mk, g, pt, hs, hs2); // 60-marks-state.js
    } else if (mk.t === 'basilica') {
      markBasilica(mk, g, pt, hs, hs2); // 60-marks-arenas.js
    } else if (mk.t === 'rotunda') {
      markRotunda(mk, g, pt, hs, hs2); // 60-marks-sacred-water.js
    } else if (mk.t === 'nymph') {
      markNymphaeum(mk, g, pt, hs, hs2); // 60-marks-sacred-water.js
    } else if (mk.t === 'mast') {
      markMast(mk, g, pt, hs, hs2); // 60-marks-state.js
    }
  };
