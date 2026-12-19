  /* ================= the hanging funiculars: girders, steel arches, river arches, station houses (plan: 01-map/hanging.js) =================
     Riveted steel throughout (Nicolas, 19 Dec 2026). Two plate girders run along each line, one either side of the
     street's middle, HANG.CL over the street. Every HANG.ARCH metres a steel arch spans the street from house front to
     house front, on two steel posts standing against the fronts, and the girders hang from it. Over the river two
     steel ribs spring from the quays and carry cross beams the girders hang from. Each station is a pair of station
     houses facing each other across the street, built where the lots keep clear (hangOff in 05-bound-keep.js): a
     platform floor inside at the cars' floor height, opened to the street by a loggia, and a stair inside down to a
     door in the street front. The cars themselves are in 08-world/hanging.js. Built once, in the rest pass. */
  if (ROME && REST && typeof hangLines === 'function' && hangLines().length) {
    const MW = W3.mats.wall,
      MR = W3.mats.roof;
    if (!MW.hangSteel) {
      const tex = canvasTex(128, 128, (g, w, h) => {
        g.fillStyle = '#4f5d5a';
        g.fillRect(0, 0, w, h);
        speckle(g, w, h, 900, 0.12);
        g.fillStyle = 'rgba(20,26,26,0.45)';
        g.fillRect(0, 0, w, 6);
        g.fillRect(0, h - 6, w, 6);
        g.fillRect(0, 0, 6, h);
        g.fillStyle = 'rgba(170,185,180,0.5)';
        for (let x = 10; x < w; x += 14) {
          g.fillRect(x, 2, 3, 3);
          g.fillRect(x, h - 5, 3, 3);
        }
        for (let y = 10; y < h; y += 14) g.fillRect(2, y, 3, 3);
        g.fillStyle = 'rgba(120,70,40,0.18)';
        for (let i = 0; i < 14; i++) g.fillRect(hash2(i, 4) * w, hash2(i, 9) * h, 6 + 10 * hash2(i, 2), 3);
      });
      MW.hangSteel = MR.hangSteel = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
    }
    const HL = (W3.hangLog = { lines: 0, arches: 0, ribs: 0, houses: 0, steps: 0 });
    W3.hangHouses = [];
    // an upright quad strip piece of steel: a box between two map points p, q (its width w across p..q), y0..y1 at p
    // and y2..y3 at q
    const beam = (p, q, w, ya0, ya1, yb0, yb1) => {
      const dx = q[0] - p[0],
        dz = q[1] - p[1],
        l = Math.hypot(dx, dz) || 1,
        nx = (-dz / l) * (w / 2),
        nz = (dx / l) * (w / 2),
        A = [p[0] + nx, p[1] + nz],
        B = [q[0] + nx, q[1] + nz],
        C = [q[0] - nx, q[1] - nz],
        D = [p[0] - nx, p[1] - nz],
        U = l,
        side = (a, b, y0a, y1a, y0b, y1b) =>
          quad(
            'W:hangSteel',
            [a[0], y0a, a[1]],
            [b[0], y0b, b[1]],
            [b[0], y1b, b[1]],
            [a[0], y1a, a[1]],
            [0, y0a],
            [U, y0b],
            [U, y1b],
            [0, y1a]
          );
      side(A, B, ya0, ya1, yb0, yb1);
      side(C, D, yb0, yb1, ya0, ya1);
      side(B, C, yb0, yb1, yb0, yb1);
      side(D, A, ya0, ya1, ya0, ya1);
      quad('R:hangSteel', [A[0], ya1, A[1]], [D[0], ya1, D[1]], [C[0], yb1, C[1]], [B[0], yb1, B[1]], Z2, Z2, Z2, Z2);
      quad('R:hangSteel', [A[0], ya0, A[1]], [B[0], yb0, B[1]], [C[0], yb0, C[1]], [D[0], ya0, D[1]], Z2, Z2, Z2, Z2);
    };
    // a level slab you can stand on: top, underside and edges, and its solid
    const slab = (poly, y0, y1, key, edgeKey) => {
      flat(key, poly, y1);
      flat(key, poly.slice().reverse(), y0);
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i],
          b = poly[(i + 1) % poly.length];
        quad(
          'W:' + (edgeKey || 'blockStone'),
          [a[0], y0, a[1]],
          [b[0], y0, b[1]],
          [b[0], y1, b[1]],
          [a[0], y1, a[1]],
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        );
      }
      W3.solids.push(solid(poly, y0, y1));
    };
    for (const L of hangLines()) {
      HL.lines++;
      const st0 = L.stations[0].s - 8,
        st1 = L.stations[L.stations.length - 1].s + 8,
        A = (s, v) => hangAt(L, s, v),
        R = s => hangRail(L, s),
        G = s => hangStreet(L, s),
        wet = s => L.water && s > L.water[0] - 1 && s < L.water[1] + 1;
      // the girders, in 2 m pieces
      for (let s = st0; s < st1; s += 2) {
        const s2 = Math.min(st1, s + 2);
        for (const sd of [-1, 1])
          beam(A(s, sd * HANG.GIRD), A(s2, sd * HANG.GIRD), 0.45, R(s) - 1.2, R(s), R(s2) - 1.2, R(s2));
      }
      // the arches over the street, on posts against the house fronts
      const h = L.half - 0.3;
      for (let s = st0 + 2; s <= st1 - 1; s += HANG.ARCH) {
        if (wet(s) || (L.water && Math.abs(s - L.water[0]) < 4) || (L.water && Math.abs(s - L.water[1]) < 4)) continue;
        HL.arches++;
        const r = R(s),
          yS = r - 1.4,
          yC = r + 1.9,
          N = 12,
          // a circular arc through (±h, yS) and (0, yC)
          rad = (h * h + (yC - yS) ** 2) / (2 * (yC - yS)),
          yc0 = yC - rad,
          arcY = v => yc0 + Math.sqrt(Math.max(0, rad * rad - v * v));
        for (let k = 0; k < N; k++) {
          const v0 = -h + (2 * h * k) / N,
            v1 = -h + (2 * h * (k + 1)) / N;
          beam(A(s, v0), A(s, v1), 0.4, arcY(v0) - 0.55, arcY(v0), arcY(v1) - 0.55, arcY(v1));
        }
        for (const sd of [-1, 1]) {
          const gy = G(s) - 0.3;
          // the post, square, with a wider foot and a capital where the arch springs
          beam(A(s - 0.25, sd * h), A(s + 0.25, sd * h), 0.5, gy, yS, gy, yS);
          beam(A(s - 0.4, sd * h), A(s + 0.4, sd * h), 0.75, gy, gy + 0.9, gy, gy + 0.9);
          beam(A(s - 0.35, sd * h), A(s + 0.35, sd * h), 0.7, yS - 0.3, yS + 0.1, yS - 0.3, yS + 0.1);
          // the hanger from the arch down to the girder
          const v = sd * HANG.GIRD;
          beam(A(s - 0.08, v), A(s + 0.08, v), 0.16, r - 0.1, arcY(v) - 0.5, r - 0.1, arcY(v) - 0.5);
        }
      }
      // over the river: two ribs from quay to quay, cross beams every 4 m, the girders hung from them
      if (L.water) {
        const sa = L.water[0] - 1,
          sb = L.water[1] + 1,
          span = sb - sa,
          yQ = L.quayY,
          top = R((sa + sb) / 2) + 5,
          ry = t => yQ + (top - yQ) * (1 - (2 * t - 1) ** 2),
          N = Math.ceil(span / 2.5);
        HL.ribs += 2;
        for (const sd of [-1, 1]) {
          const v = sd * 3.5;
          for (let k = 0; k < N; k++) {
            const t0 = k / N,
              t1 = (k + 1) / N;
            beam(A(sa + span * t0, v), A(sa + span * t1, v), 0.6, ry(t0) - 1.1, ry(t0), ry(t1) - 1.1, ry(t1));
          }
          // the ribs' feet: stone blocks on the quays
          const f0 = A(sa - 1.5, v),
            f1 = A(sa + 1, v),
            f2 = A(sb - 1, v),
            f3 = A(sb + 1.5, v);
          beam(f0, f1, 1.6, yQ - 1, yQ + 0.8, yQ - 1, yQ + 0.8);
          beam(f2, f3, 1.6, yQ - 1, yQ + 0.8, yQ - 1, yQ + 0.8);
        }
        for (let u = 4; u < span - 3; u += 4) {
          const s = sa + u,
            t = u / span,
            y = ry(t),
            r = R(s);
          beam(A(s, -3.5), A(s, 3.5), 0.3, r, r + 0.35, r, r + 0.35);
          // up from the cross beam to the rib, or down to it where the rib runs below the rails
          for (const sd of [-1, 1]) {
            const v = sd * 3.5;
            if (y - 1.1 > r + 0.35) beam(A(s - 0.1, v), A(s + 0.1, v), 0.3, r + 0.35, y - 1.1, r + 0.35, y - 1.1);
            else if (y < r) beam(A(s - 0.12, v), A(s + 0.12, v), 0.35, y, r, y, r);
          }
        }
      }
      // the station houses
      for (const st of L.stations)
        for (const sd of [-1, 1]) {
          HL.houses++;
          const H = HANG.HOUSE,
            v0 = L.half,
            v1 = L.half + HANG.DEEP,
            P = (u, v) => A(st.s + u, sd * v),
            F = st.F,
            gA = G(st.s - H),
            gB = G(st.s + H),
            up = gB >= gA ? 1 : -1, // the way the street climbs, in u
            yB = Math.min(gA, gB) - 1.5,
            yT = Math.max(F + 9, Math.max(gA, gB) + 8),
            rect = (ua, ub, va, vb) => {
              const q = [P(ua, va), P(ub, va), P(ub, vb), P(ua, vb)];
              // wound the same way whichever side
              return sd > 0 ? q : q.reverse();
            };
          W3.hangHouses.push({ line: L.name, name: st.name, side: sd, x: P(0, v0)[0], z: P(0, v0)[1], F });
          // the stair inside, along the street front: from the platform at the downhill end, down toward the uphill
          // end, where the street is higher, to a door in the front
          const sv0 = v0 + 0.6,
            sv1 = v0 + 2.4,
            uTop = -up * (H - 1.2);
          let uBot = uTop,
            yb = F;
          for (let d = 0; d < 2 * H - 2.4; d += 0.3) {
            const u = uTop + up * d,
              y = F - 0.6 * d;
            uBot = u;
            yb = y;
            if (y <= G(st.s + u) + 0.18) break;
          }
          const yDoor = Math.max(yb, G(st.s + uBot)),
            nSt = Math.max(1, Math.round((F - yDoor) / 0.18)),
            rise = (F - yDoor) / nSt,
            run = Math.abs(uBot - uTop) / nSt;
          for (let k = 0; k < nSt; k++) {
            const ua = uTop + up * k * run,
              ub = ua + up * run,
              y1 = F - rise * (k + 1);
            const pg = rect(Math.min(ua, ub), Math.max(ua, ub), sv0, sv1);
            if (y1 > yDoor + 0.02) {
              flat('stepTread', pg, y1);
              const a = P(ub, sv0),
                b = P(ub, sv1);
              quad(
                'W:stepRiser',
                [a[0], y1 - rise, a[1]],
                [b[0], y1 - rise, b[1]],
                [b[0], y1, b[1]],
                [a[0], y1, a[1]],
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 1]
              );
              W3.solids.push(solid(pg, yB, y1));
              HL.steps++;
            }
          }
          const uS0 = Math.min(uTop, uBot) - 0.3,
            uS1 = Math.max(uTop, uBot) + 0.3,
            dA = uBot - up * 1.6,
            dB = uBot + up * 0.2,
            dU0 = Math.min(dA, dB),
            dU1 = Math.max(dA, dB);
          // the solid house below the platform, round the stairwell, and its front with the door
          W3.solids.push(solid(rect(-H, H, sv1, v1), yB, F));
          if (uS0 > -H) W3.solids.push(solid(rect(-H, uS0, v0, sv1), yB, F));
          if (uS1 < H) W3.solids.push(solid(rect(uS1, H, v0, sv1), yB, F));
          if (dU0 > uS0) W3.solids.push(solid(rect(uS0, dU0, v0, sv0), yB, F));
          if (dU1 < uS1) W3.solids.push(solid(rect(dU1, uS1, v0, sv0), yB, F));
          W3.solids.push(solid(rect(dU0, dU1, v0, sv0), yDoor + 2.5, F));
          // the platform: the house's floor beside the stairwell, and the gallery out to the car
          const gv = HANG.GIRD + 1.24 + 0.06;
          slab(rect(-H + 0.3, H - 0.3, sv1, v1 - 0.3), F - 0.35, F, 'travRoof');
          if (uS0 > -H + 0.3) slab(rect(-H + 0.3, uS0, v0, sv1), F - 0.35, F, 'travRoof');
          if (uS1 < H - 0.3) slab(rect(uS1, H - 0.3, v0, sv1), F - 0.35, F, 'travRoof');
          slab(rect(-6.2, 6.2, gv, v0), F - 0.35, F, 'travRoof', 'hangSteel');
          // the gallery's ends: steel rails
          for (const u of [-6.2, 6.2]) beam(P(u, gv + 0.2), P(u, v0), 0.08, F, F + 1.05, F, F + 1.05);
          // the walls: rusticated stone, the street front opened at the platform by a loggia of three bays, a door
          // at the foot of the stair; inside the hall the walls show from within too
          const sq = (k, p, q, ya, yb) => {
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            quad(
              'W:' + k,
              [p[0], ya, p[1]],
              [q[0], ya, q[1]],
              [q[0], yb, q[1]],
              [p[0], yb, p[1]],
              [0, ya],
              [l, ya],
              [l, yb],
              [0, yb]
            );
          };
          // a wall seen from outside: rusticated stone below the platform, Roman brick with windows above; both: the
          // hall's side of it too; inner: only that
          const W2 = (p, q, ya, yb, both, inner) => {
            if (!inner) {
              if (ya < F - 0.1) sq('blockStone', p, q, ya, Math.min(yb, F));
              if (yb > F + 0.1) wall('brickR', p, q, Math.max(ya, F), yb, F);
            }
            if (both || inner) sq('blockStone', q, p, ya, yb);
          };
          // faces out: the street front runs u -H..H at v0 (seen from the street, v < v0)
          const fr = (ua, ub, ya, yb) =>
            sd > 0 ? W2(P(ub, v0), P(ua, v0), ya, yb, ya >= F - 0.4) : W2(P(ua, v0), P(ub, v0), ya, yb, ya >= F - 0.4);
          const yL = F + 4.4; // the loggia's head
          // below the platform, round the door
          fr(-H, dU0, yB, F);
          fr(dU1, H, yB, F);
          fr(dU0, dU1, yDoor + 2.5, F);
          // the loggia: piers between three open bays, solid ends
          fr(-H, -6.2, F, yT);
          fr(6.2, H, F, yT);
          fr(-6.2, 6.2, yL, yT);
          for (const u of [-2.3, 1.9]) box('blockStone', (uu, vv) => P(uu, vv), u, u + 0.4, v0 - 0.1, v0 + 0.5, F, yL);
          W3.solids.push(solid(rect(-2.3, -1.9, v0, v0 + 0.5), F, yL));
          W3.solids.push(solid(rect(1.9, 2.3, v0, v0 + 0.5), F, yL));
          // the other three walls, out and (in the hall) in
          const back = sd > 0 ? [P(-H, v1), P(H, v1)] : [P(H, v1), P(-H, v1)];
          W2(back[0], back[1], yB, yT, false);
          W2(back[0], back[1], F, yL, false, true);
          for (const u of [-H, H]) {
            const ends = u > 0 !== sd > 0 ? [P(u, v0), P(u, v1)] : [P(u, v1), P(u, v0)];
            W2(ends[0], ends[1], yB, yT, false);
            W2(ends[0], ends[1], F, yL, false, true);
          }
          // the hall's walls as solids, and its ceiling; the roof
          W3.solids.push(solid(rect(-H, H, v1 - 0.3, v1), F, yL));
          W3.solids.push(solid(rect(-H, -H + 0.3, v0, v1), F, yL));
          W3.solids.push(solid(rect(H - 0.3, H, v0, v1), F, yL));
          W3.solids.push(solid(rect(-H, -6.2, v0, v0 + 0.3), F, yL));
          W3.solids.push(solid(rect(6.2, H, v0, v0 + 0.3), F, yL));
          flat('travRoof', rect(-H, H, v0, v1).slice().reverse(), yL);
          flat('travRoof', rect(-H, H, v0, v1), yT);
          // a steel cornice and the name band over the loggia
          beam(P(-H, v0 - 0.2), P(H, v0 - 0.2), 0.5, yL, yL + 0.5, yL, yL + 0.5);
          beam(P(-H, v0 - 0.15), P(H, v0 - 0.15), 0.4, yT - 0.5, yT, yT - 0.5, yT);
        }
    }
  }
