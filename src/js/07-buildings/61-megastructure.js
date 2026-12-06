  /* ----- the imperial megastructure -----
     Open levels of 80 m Roman brick arches around a hollow core. The arches only carry the ring; each level's floor is a
     steel deck spanning to the core, held up by steel columns on the spokes, with a town on it under the deck above.
     How thick the old levels are follows from how many stand on top of them (megaGrowth): rings of newer brick set inside
     the arches, buttresses, and at last a brick skirt over the lowest levels with deep tunnel arches through it.
     The top level is open to the sky. On its floor stands a steel frame carrying an inverted red marble dome (the
     electrical equipment) and above it the temple of the god of lightning; the neon light hangs from the dome the full
     height of the core. */
  const megaStructure = (mk, g) => {
    const G = megaGrowth(mk.n),
      n = G.n,
      LH = MEGA_LH,
      NBAY = 24,
      BA = (2 * Math.PI) / NBAY,
      T = 15,
      RC = 25,
      cx = mk.x,
      cz = mk.y,
      a0 = mk.a || 0,
      yb = g - 1,
      BRK = ['megaB1', 'megaB2', 'megaB3', 'megaB4'],
      S = y => (G.skirt ? G.skirt(y) : 0);
    const P = (th, r, y) => [cx + Math.cos(th) * r, y, cz + Math.sin(th) * r],
      P2 = (th, r) => [cx + Math.cos(th) * r, cz + Math.sin(th) * r];
    const tri = (key, A, B, C, ua, ub, uc) => tri3(bk('W:' + key), A, B, C, ua, ub, uc);
    // an arch outline in (u along the face, v up), from the left foot over the crown to the right foot
    const archPts = (a, spring, v0) => {
      const o = [];
      for (let v = v0; v < spring; v += 8) o.push([-a, v]);
      for (let j = 0; j <= 14; j++) {
        const t = Math.PI - (j / 14) * Math.PI;
        o.push([a * Math.cos(t), spring + a * Math.sin(t)]);
      }
      for (let v = spring - 8; v > v0; v -= 8) o.push([a, v]);
      o.push([a, v0]);
      return o;
    };
    const fill = (key, poly2, map) => {
      const tr = THREE.ShapeUtils.triangulateShape(
        poly2.map(([u, v]) => new THREE.Vector2(u, v)),
        []
      );
      for (const [i, j, k] of tr) tri(key, map(poly2[i]), map(poly2[j]), map(poly2[k]), poly2[i], poly2[j], poly2[k]);
    };

    // which sectors of which levels hold one of the four halls that rise through two levels
    const halls = [];
    if (n >= 3)
      for (let q = 0; q < 4; q++) {
        const k = 1 + ((hash2(q * 3.1 + cx, cz * 0.7) * (n - 2)) | 0),
          th = a0 + q * (Math.PI / 2) + 0.35 + hash2(q, cx) * 0.6;
        if (!halls.some(h => h.k === k && Math.abs(h.th - th) < 0.8)) halls.push({ k, th, w: 0.22 });
      }
    const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    // the street plan shared by every level: two ring avenues, with the slots in the deck above them
    const AVENUES = [
        [88, 102],
        [148, 162]
      ],
      SLOTS = [
        [91, 99],
        [151, 159]
      ];
    const levelPlan = k => {
      const ns = 5 + ((hash2(k * 7.7, cx) * 4) | 0),
        ph = a0 + hash2(k, cz) * 1.3,
        spokes = [],
        mids = [];
      for (let s = 0; s < ns; s++) {
        spokes.push(ph + (s / ns) * 2 * Math.PI);
        mids.push(ph + ((s + 0.5) / ns) * 2 * Math.PI);
      }
      return { ns, ph, spokes, mids };
    };
    const legsAt = [0, 1, 2, 3].map(j => P2(a0 + Math.PI / 4 + (j * Math.PI) / 2, 84));
    const inHall = (k, th, r) =>
      halls.some(
        h =>
          (h.k === k || h.k === k - 1) && r > 62 && Math.abs(Math.atan2(Math.sin(th - h.th), Math.cos(th - h.th))) < h.w
      );

    for (let k = 0; k < n; k++) {
      const L = G.lv[k],
        r = L.r,
        ri = r - T,
        Y0 = yb + k * LH,
        Y1 = Y0 + LH,
        top = k === n - 1,
        skirted = k < G.nsk,
        rOut = y => Math.max(r, S(y - yb)),
        buried = S(Y1 - yb) > r + 0.2,
        band = buried ? 1.5 : 4,
        Ht = LH - band,
        w = BA * r,
        f0 = L.fr[0],
        crown0 = LH - band - 3,
        arch = f => {
          const a = (f * w) / 2,
            crown = crown0 - ((f0 - f) * w) / 2;
          return [a, crown - a];
        };
      const fin = skirted
        ? [(L.fs * w) / 2, LH - 12 - ((0.74 - L.fs) * w) / 3 - (L.fs * w) / 2]
        : arch(L.fr[L.fr.length - 1]);
      const baseKey = skirted ? 'megaB4' : BRK[L.cols[0]];
      for (let i = 0; i < NBAY; i++) {
        const thc = a0 + (i + 0.5) * BA,
          map =
            rad =>
            ([u, v]) =>
              P(thc + u / r, typeof rad === 'function' ? rad(Y0 + v) : rad, Y0 + v),
          outer = map(rOut),
          inner = map(ri);
        const wallPoly = a => {
          const o = [[-w / 2, 0]];
          for (const q of archPts(a[0], a[1], 0)) o.push(q);
          o.push([w / 2, 0]);
          for (let v = 10; v < Ht; v += 10) o.push([w / 2, v]);
          o.push([w / 2, Ht], [-w / 2, Ht]);
          for (let v = Ht - 10; v > 0; v -= 10) o.push([-w / 2, v]);
          return o;
        };
        if (skirted) fill(baseKey, wallPoly(fin), outer);
        else {
          fill(baseKey, wallPoly(arch(f0)), outer);
          // rings of later brick set inside the old arch, each narrowing it further
          for (let j = 1; j < L.fr.length; j++) {
            const A = archPts(...arch(L.fr[j - 1]), 0),
              B = archPts(...arch(L.fr[j]), 0).reverse();
            fill(BRK[L.cols[j]], A.concat(B), outer);
          }
        }
        // the inner face, and the reveal of the opening through the wall (deep tunnels through the skirt)
        fill(baseKey, wallPoly(fin), inner);
        const c = archPts(fin[0], fin[1], 0);
        let run = 0;
        for (let j = 0; j < c.length - 1; j++) {
          const p = c[j],
            q = c[j + 1],
            l = Math.hypot(q[0] - p[0], q[1] - p[1]),
            dp = rOut(Y0 + p[1]) - ri,
            dq = rOut(Y0 + q[1]) - ri;
          quad(
            'W:' + baseKey,
            outer(p),
            outer(q),
            inner(q),
            inner(p),
            [run, dp],
            [run + l, dq],
            [run + l, 0],
            [run, 0]
          );
          run += l;
        }
        // the band on top of the level: a travertine ring beam, or a thin string course where the skirt buried it
        const rb = rOut(Y1) + (buried ? 0.15 : 0.6),
          t0 = thc - BA / 2,
          t1 = thc + BA / 2;
        quad(
          'W:megaBand',
          P(t0, rb, Y1 - band),
          P(t1, rb, Y1 - band),
          P(t1, rb, Y1),
          P(t0, rb, Y1),
          [0, 0],
          [w, 0],
          [w, band],
          [0, band]
        );
        // collision: the piers, and the wall over the opening
        const pa = fin[0] / r;
        solid([P2(t0, ri), P2(t0, rOut(Y0)), P2(thc - pa, rOut(Y0)), P2(thc - pa, ri)], Y0, Y1);
        solid([P2(thc + pa, ri), P2(thc + pa, rOut(Y0)), P2(t1, rOut(Y0)), P2(t1, ri)], Y0, Y1);
        solid(
          [P2(thc - pa, ri), P2(thc - pa, rOut(Y0)), P2(thc + pa, rOut(Y0)), P2(thc + pa, ri)],
          Y0 + fin[1] + fin[0] * 0.7,
          Y1
        );
        // buttresses in front of the piers; below the skirt only their heads still show
        if (L.but) {
          const th = t1,
            bw = 6 + L.but * 0.35,
            Yb2 = Y0 + LH * (k + 1 < n ? 1.35 : 0.9);
          for (const [ya, yt, pj] of [
            [Y0, Y0 + (Yb2 - Y0) * 0.62, L.but],
            [Y0 + (Yb2 - Y0) * 0.62, Yb2, L.but * 0.55]
          ]) {
            const ro = r + pj;
            let y = ya;
            while (y < yt && S(y - yb) >= ro - 0.3) y += 2;
            if (y >= yt - 2) continue;
            const d = bw / 2 / ro,
              ds = bw / 2 / r,
              bkey = BRK[Math.min(3, L.camp + 2)];
            const f = [P2(th - ds, r), P2(th - d, ro), P2(th + d, ro), P2(th + ds, r)];
            wall(bkey, f[1], f[2], y, yt, Y0);
            wall(bkey, f[0], f[1], y, yt, Y0);
            wall(bkey, f[2], f[3], y, yt, Y0);
            quad(
              'R:travRoof',
              P(th - d, ro, yt),
              P(th + d, ro, yt),
              P(th + ds, r, yt + pj * 0.9),
              P(th - ds, r, yt + pj * 0.9),
              Z2,
              Z2,
              Z2,
              Z2
            );
            solid(f, y, yt);
          }
        }
      }
      // the ledge where the next level steps back, or the open top of the wall
      const rNext = top ? ri : Math.max(ri, G.lv[k + 1].r);
      if (!buried && rNext < r + 0.6)
        for (let m = 0; m < 96; m++) {
          const t0 = a0 + (m / 96) * 2 * Math.PI,
            t1 = a0 + ((m + 1) / 96) * 2 * Math.PI;
          flat('travRoof', [P2(t1, rNext), P2(t1, r + 0.6), P2(t0, r + 0.6), P2(t0, rNext)], Y1);
        }
      // the steel deck that is the next level's floor: lamps underneath, the core open in the middle, and long slots
      // above the ring avenues for light and air, bridged where the beams run along the spokes
      const plan = levelPlan(k);
      if (!top) {
        const yd = Y1 - 5;
        for (let m = 0; m < 96; m++) {
          const t0 = a0 + (m / 96) * 2 * Math.PI,
            t1 = a0 + ((m + 1) / 96) * 2 * Math.PI,
            tm = (t0 + t1) / 2,
            hall = halls.some(h => h.k === k && angDist(tm, h.th) < h.w),
            bridge =
              plan.spokes.some(sp => angDist(tm, sp) * 125 < 8) || plan.mids.some(sp => angDist(tm, sp) * 125 < 8),
            spans = hall
              ? [
                  [RC, 62],
                  [ri - 22, ri]
                ]
              : bridge
                ? [[RC, ri]]
                : [
                    [RC, SLOTS[0][0]],
                    [SLOTS[0][1], SLOTS[1][0]],
                    [SLOTS[1][1], ri]
                  ];
          for (const [ra, rb] of spans) {
            if (rb <= ra) continue;
            const poly = [P2(t1, ra), P2(t1, rb), P2(t0, rb), P2(t0, ra)],
              ua = (t0 - a0) * 140,
              ub = (t1 - a0) * 140;
            flat('megaDeck', poly, Y1);
            quad(
              'W:megaCeil',
              P(t0, ra, yd),
              P(t1, ra, yd),
              P(t1, rb, yd),
              P(t0, rb, yd),
              [ua, ra],
              [ub, ra],
              [ub, rb],
              [ua, rb]
            );
            solid(poly, yd, Y1);
            for (const re of [ra, rb])
              if (re !== ri) {
                wall('megaSteel', P2(t0, re), P2(t1, re), yd, Y1, yd);
                if (re !== RC || true) {
                  wall('marble', P2(t0, re), P2(t1, re), Y1, Y1 + 1.1, Y1);
                  const d = re === ra ? 0.3 : -0.3;
                  solid([P2(t0, re), P2(t1, re), P2(t1, re + d), P2(t0, re + d)], Y1, Y1 + 1.1);
                }
              }
          }
        }
      } else {
        // the top of the ring wall, open to the sky
        for (let m = 0; m < 96; m++) {
          const t0 = a0 + (m / 96) * 2 * Math.PI,
            t1 = a0 + ((m + 1) / 96) * 2 * Math.PI;
          flat('travRoof', [P2(t1, ri), P2(t1, r + 0.6), P2(t0, r + 0.6), P2(t0, ri)], Y1);
        }
      }
      if (k === 0)
        for (let m = 0; m < 96; m++) {
          const t0 = a0 + (m / 96) * 2 * Math.PI,
            t1 = a0 + ((m + 1) / 96) * 2 * Math.PI;
          flat('megaDeck', [P2(t1, RC), P2(t1, ri), P2(t0, ri), P2(t0, RC)], g + 0.05);
        }

      /* ----- the town on this level: ring avenues under the light slots, a radial avenue down every sector, blocks between ----- */
      const floorY = k === 0 ? g : Y0,
        ceilY = top ? Infinity : Y1 - 5,
        hMax = top ? 34 : ceilY - floorY - 10,
        { ns, spokes, mids } = plan,
        yR = floorY + 0.08;
      const sectorOf = th => {
        const d = (((th - plan.ph) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        return Math.floor(d / ((2 * Math.PI) / ns));
      };
      for (const [ra, rb] of AVENUES) {
        // the floor below has its slot in the middle of the avenue, so only its edges are paved there
        const parts =
          k === 0
            ? [[ra, rb]]
            : [
                [ra, ra + 3],
                [rb - 3, rb]
              ];
        for (let m = 0; m < 96; m++) {
          const t0 = a0 + (m / 96) * 2 * Math.PI,
            t1 = a0 + ((m + 1) / 96) * 2 * Math.PI;
          for (const [pa, pb] of parts) flat('megaRoad', [P2(t1, pa), P2(t1, pb), P2(t0, pb), P2(t0, pa)], yR);
        }
      }
      for (const tm of mids)
        for (let ra = RC + 4; ra < ri - 2; ra += 24) {
          const rb = Math.min(ri - 2, ra + 24);
          flat(
            'megaRoad',
            [P2(tm + 6 / ra, ra), P2(tm + 6 / rb, rb), P2(tm - 6 / rb, rb), P2(tm - 6 / ra, ra)],
            yR + 0.02
          );
        }
      // the lowest levels are dark: factories and stores; the higher ones offices and houses; the open top houses and gardens
      const kinds = top
        ? ['house', 'house', 'garden', 'house']
        : k < 2
          ? ['factory', 'store', 'factory', 'shop']
          : k < 4
            ? ['factory', 'office', 'shop', 'house']
            : ['office', 'house', 'shop', 'office'];
      const kindOf = s => pick(kinds, hash2(s * 5.3 + k, cx * 0.01 + 3));
      const bands = [
        [34, 56],
        [64, 86],
        [104, 116],
        [124, 146],
        [164, 176]
      ];
      for (let rr = 184; rr + 14 < ri - 4; rr += 26) bands.push([rr, Math.min(rr + 18, ri - 4)]);
      for (const [r0, r1] of bands) {
        const rm = (r0 + r1) / 2,
          nc = Math.max(8, Math.round((2 * Math.PI * rm) / 18)),
          da = (2 * Math.PI) / nc;
        for (let c = 0; c < nc; c++) {
          const tA = plan.ph + c * da,
            tm = tA + da / 2,
            s = sectorOf(tm),
            kind = kindOf(s);
          if (inHall(k, tm, rm)) continue;
          if (mids.some(sp => angDist(tm, sp) * rm < 13)) continue;
          if (
            top &&
            legsAt.some(([lx, lz]) => Math.hypot(cx + Math.cos(tm) * rm - lx, cz + Math.sin(tm) * rm - lz) < 20)
          )
            continue;
          if (kind === 'factory' && c % 2) continue;
          const span = kind === 'factory' ? 2 * da : da,
            lane = c % 3 === 2 || spokes.some(sp => angDist(tA, sp) * rm < 6) ? 5 : 1.4,
            t0 = tA + lane / rm,
            t1 = tA + span - 1.4 / rm,
            hh = hash2(c * 1.7 + k * 13, rm),
            poly = [P2(t1, r0), P2(t1, r1), P2(t0, r1), P2(t0, r0)];
          if (kind === 'garden') {
            flat('garden', poly, floorY + 0.35);
            continue;
          }
          let h =
            kind === 'shop' || kind === 'store'
              ? 8 + 10 * hh
              : kind === 'house'
                ? 13 + 17 * hh
                : kind === 'factory'
                  ? 15 + 7 * hh
                  : 20 + 26 * hh + 22 * (1 - rm / ri);
          h = Math.min(h, hMax);
          const key =
              kind === 'factory'
                ? pick(['brickArch', 'brickArch', 'concR'], hh)
                : kind === 'store'
                  ? pick(['concR', 'ochreR'], hh)
                  : kind === 'office'
                    ? pick(['travR', 'concR', 'travArch'], hh)
                    : kind === 'shop'
                      ? pick(['ochreArch', 'terraR'], hh)
                      : pick(['terraR', 'ochreR', 'travR', 'ochreArch'], hh),
            yT = floorY + h;
          for (let e = 0; e < 4; e++) wall(key, poly[e], poly[(e + 1) % 4], floorY, yT, floorY);
          if (kind === 'factory') {
            // a sawtooth roof of steel and north lights
            const nT = 4;
            for (let q = 0; q < nT; q++) {
              const ta = t0 + ((t1 - t0) * q) / nT,
                tb = t0 + ((t1 - t0) * (q + 1)) / nT;
              quad('R:megaSteel', P(ta, r0, yT), P(ta, r1, yT), P(tb, r1, yT + 4), P(tb, r0, yT + 4), Z2, Z2, Z2, Z2);
              quad('W:loggiaDark', P(tb, r0, yT), P(tb, r1, yT), P(tb, r1, yT + 4), P(tb, r0, yT + 4), Z2, Z2, Z2, Z2);
            }
          } else flat(kind === 'house' && hh > 0.6 ? 'garden' : hh > 0.4 ? 'tile' : 'travRoof', poly, yT);
          solid(poly, floorY, yT);
        }
      }
      // the halls that rise through two levels
      for (const hl of halls.filter(h => h.k === k)) {
        const t0 = hl.th - hl.w + 10 / 140,
          t1 = hl.th + hl.w - 10 / 140,
          rA = 72,
          rB = ri - 30,
          poly = [P2(t1, rA), P2(t1, rB), P2(t0, rB), P2(t0, rA)],
          yT = floorY + LH + 48;
        for (let e = 0; e < 4; e++) wall('travArch', poly[e], poly[(e + 1) % 4], floorY, yT, floorY);
        flat('tile', poly, yT);
        solid(poly, floorY, yT);
        const pm = P2(hl.th, (rA + rB) / 2);
        tholos(frame(pm[0], pm[1], 0), 0, 0, 7, yT, true);
      }
      // steel columns on the spokes carry the deck above, with a beam under it along each spoke
      if (!top)
        for (const sp of spokes) {
          for (const rc of [60, 120, 180]) {
            if (rc > ri - 8) continue;
            const q = P2(sp, rc);
            solid(box('megaSteel', frame(q[0], q[1], sp), -1.6, 1.6, -1.6, 1.6, floorY, ceilY, null), floorY, ceilY);
          }
          const rm = (RC + ri) / 2,
            q = P2(sp, rm);
          box('megaSteel', frame(q[0], q[1], sp), -(ri - RC) / 2, (ri - RC) / 2, -1.2, 1.2, ceilY - 3.5, ceilY, null);
        }
    }

    /* ----- the core: the neon hangs from the dome down to a bronze socket on the ground ----- */
    const Yf = yb + (n - 1) * LH,
      Yr = yb + n * LH,
      Yp = Yr + 54,
      yBot = Yp - 5 - 35,
      cpt = frame(cx, cz, a0),
      C = (rr, y, nn) => ring(cpt, 0, 0, rr, nn || 24, y);
    loft([C(9, g), C(9, g + 1.4), C(4, g + 2.4)], 'bronzeP', 'bronzeR', g, true);
    {
      const len = yBot - (g + 2.4),
        mid = (yBot + g + 2.4) / 2;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, len, 18, 1, true), W3.mats.wall.neonCore);
      core.position.set(cx, mid, cz);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, len, 18, 1, true), W3.mats.megaGlow);
      glow.position.set(cx, mid, cz);
      glow.renderOrder = 7;
      city.add(core, glow);
      // the arcs: a crackle between the boss of the dome and the tube, now and then
      const pos = [];
      for (let q = 0; q < 4; q++) {
        const a = a0 + q * 1.7;
        let x = 0,
          y = yBot - 1,
          z = 0;
        for (let j = 0; j < 7; j++) {
          const x2 = Math.cos(a) * (1.5 + j * 0.9) + (hash2(q, j) - 0.5) * 1.6,
            z2 = Math.sin(a) * (1.5 + j * 0.9) + (hash2(j, q) - 0.5) * 1.6,
            y2 = y - 1.2 - hash2(q + j, 4) * 1.5;
          for (const [ax, ay, az, bx, by, bz] of [[x, y, z, x2, y2, z2]]) {
            pos.push(cx + ax, ay, cz + az, cx + bx, by, cz + bz, cx + bx, by + 0.35, cz + bz);
            pos.push(cx + ax, ay, cz + az, cx + bx, by + 0.35, cz + bz, cx + ax, ay + 0.35, cz + az);
          }
          x = x2;
          y = y2;
          z = z2;
        }
      }
      const ag = new THREE.BufferGeometry();
      ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const arcs = new THREE.Mesh(ag, W3.mats.megaArc);
      arcs.visible = false;
      city.add(arcs);
      W3.megaArcs.push(arcs);
    }

    /* ----- the summit: a steel frame on the top floor, the red marble dome hanging from it, the temple above ----- */
    const beam = (p, q, wd, key) => {
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
        l = Math.hypot(d[0], d[1], d[2]);
      if (l < 0.01) return;
      const t = d.map(x => x / l);
      let up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        nrm = a => {
          const m = Math.hypot(a[0], a[1], a[2]);
          return a.map(x => x / m);
        };
      const e1 = nrm(cr(t, up)),
        e2 = nrm(cr(e1, t)),
        h = wd / 2,
        off = (o, s1, s2) => [
          o[0] + (e1[0] * s1 + e2[0] * s2) * h,
          o[1] + (e1[1] * s1 + e2[1] * s2) * h,
          o[2] + (e1[2] * s1 + e2[2] * s2) * h
        ];
      const cs = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1]
      ];
      for (let j = 0; j < 4; j++) {
        const [a1, a2] = cs[j],
          [b1, b2] = cs[(j + 1) % 4];
        quad(
          'W:' + key,
          off(p, a1, a2),
          off(p, b1, b2),
          off(q, b1, b2),
          off(q, a1, a2),
          [0, 0],
          [wd, 0],
          [wd, l],
          [0, l]
        );
      }
    };
    const legs = [];
    for (let j = 0; j < 4; j++) {
      const ph = a0 + Math.PI / 4 + (j * Math.PI) / 2,
        rad = [Math.cos(ph), 0, Math.sin(ph)],
        tan = [-Math.sin(ph), 0, Math.cos(ph)],
        A = [cx + rad[0] * 84, Yf, cz + rad[2] * 84],
        B = [cx + rad[0] * 50, Yp - 5, cz + rad[2] * 50];
      legs.push([A, B]);
      // a lattice leg: four chords and zigzag webs on every face
      const corner = (o, s1, s2) => [
        o[0] + (rad[0] * s1 + tan[0] * s2) * 1.8,
        o[1],
        o[2] + (rad[2] * s1 + tan[2] * s2) * 1.8
      ];
      const cs = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1]
      ];
      for (const [s1, s2] of cs) beam(corner(A, s1, s2), corner(B, s1, s2), 1.1, 'megaSteel');
      const N = Math.max(6, Math.round((Yp - Yf) / 9));
      const at = (s1, s2, f) => {
        const a = corner(A, s1, s2),
          b = corner(B, s1, s2);
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      };
      for (let f = 0; f < 4; f++) {
        const [p1, p2] = cs[f],
          [q1, q2] = cs[(f + 1) % 4];
        for (let z = 0; z < N; z++) beam(at(p1, p2, z / N), at(q1, q2, (z + 1) / N), 0.5, 'megaSteel');
      }
      const fp = [];
      for (const [s1, s2] of cs) fp.push(corner(A, s1, s2));
      solid(
        fp.map(q => [q[0], q[2]]),
        Yf,
        Yp - 5
      );
    }
    // bracing between the legs, outside the dome
    for (let j = 0; j < 4; j++) {
      const [A1, B1] = legs[j],
        [A2, B2] = legs[(j + 1) % 4],
        at = (A, B, f) => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f],
        NP = 4;
      for (let z = 0; z < NP; z++) {
        const fa = 0.06 + (0.88 * z) / NP,
          fb = 0.06 + (0.88 * (z + 1)) / NP;
        beam(at(A1, B1, fa), at(A2, B2, fb), 0.9, 'megaSteel');
        beam(at(A2, B2, fa), at(A1, B1, fb), 0.9, 'megaSteel');
        beam(at(A1, B1, fa), at(A2, B2, fa), 1.2, 'megaSteel');
      }
    }
    // the platform: a plate under the temple, girders out to the tops of the legs and round between them
    const plat = box('megaSteel', cpt, -28, 28, -28, 28, Yp - 5, Yp, 'megaSteel');
    solid(plat, Yp - 5, Yp);
    box('megaBand', cpt, -28.3, 28.3, -28.3, 28.3, Yp - 1.2, Yp, null);
    const tops = legs.map(([, B]) => B);
    for (let j = 0; j < 4; j++) {
      const B = tops[j],
        B2 = tops[(j + 1) % 4],
        ph = a0 + Math.PI / 4 + (j * Math.PI) / 2,
        I = [cx + Math.cos(ph) * 39, Yp - 2.5, cz + Math.sin(ph) * 39];
      beam([B[0], Yp - 2.5, B[2]], I, 5, 'megaSteel');
      beam([B[0], Yp - 2.5, B[2]], [B2[0], Yp - 2.5, B2[2]], 4, 'megaSteel');
    }
    // the inverted dome of red marble, gilded ribs, a cornice at the rim, a bronze boss the light hangs from
    const bowl = [];
    for (let j = 0; j <= 10; j++) {
      const t = (j / 10) * (Math.PI / 2);
      bowl.push(C(Math.max(0.3, 28 * Math.cos(t)), Yp - 5 - 35 * Math.sin(t), 36));
    }
    loft(bowl, 'redMarble', 'redMarble', Yp - 40, true);
    for (let q = 0; q < 12; q++) {
      const th = a0 + (q / 12) * 2 * Math.PI;
      for (let j = 0; j < 10; j++) {
        const t0 = (j / 10) * (Math.PI / 2),
          t1 = ((j + 1) / 10) * (Math.PI / 2);
        beam(
          P(th, 28.25 * Math.cos(t0), Yp - 5 - 35.2 * Math.sin(t0)),
          P(th, 28.25 * Math.cos(t1) + 0.25, Yp - 5 - 35.2 * Math.sin(t1)),
          0.45,
          'goldR'
        );
      }
    }
    loft([C(29.6, Yp - 6.6, 36), C(29.6, Yp - 4.6, 36)], 'marble', 'travRoof', Yp - 6.6, true);
    loft([C(3.8, yBot + 2), C(3.8, yBot), C(2.6, yBot - 1)], 'bronzeP', 'bronzeR', yBot - 1, true);
    tholos(cpt, 0, 0, 22, Yp, false, 'patina');
    const yDome = Yp + 1.2 + 22 * 0.95 + 1.5 + 22 * 0.75 + 0.5 + 22 * 0.45;
    box('bronzeP', cpt, -0.35, 0.35, -0.35, 0.35, yDome + 1.4, yDome + 16, 'bronzeR');
    W3.megaCores.push({ x: cx, z: cz });
  };
