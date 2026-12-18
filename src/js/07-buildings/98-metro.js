  /* ================= the metro, line M1: tunnels, stations, portals and the gorge viaduct (plan: 01-map/metro.js) =================
     Under the ground everything is a pit with the ground as its lid (pitAt in walking.js): you walk on the pit's floor
     and on the solids inside it (platforms, stairs) and cannot leave it except by a stair, whose own pit has a hole in
     the lid. The station halls are faced in the baths' tiles, which glow at all hours, so they read lit underground;
     the tunnels are dark stone with a lamp every 24 m and a cyan line along each wall. Each stair comes up into a small
     bronze and glass kiosk with a verdigris roof and a red disc on a pole; the ground is opened over its top (the
     terrain's dig mask). At each portal a rusticated face is set into the cliff; between them the line crosses the
     gorge on a viaduct of its own: a ballasted deck between steel girders, iron parapets with lamps, stone piers on the
     dry ground only, none in the river or on the quays. Built once, in the rest pass. */
  if (ROME && REST && typeof metroPlan === 'function' && metroPlan()) {
    const MP = metroPlan(),
      Y = METRO.Y,
      A = (s, v) => {
        const q = metroAt(MP, s, v);
        return [q[0], q[1]];
      },
      // a frame at s: u along the line (southwards), v to its east, as in A
      F = s => {
        const q = metroAt(MP, s, 0),
          fr = frame(q[0], q[1], Math.atan2(q[5], q[4]));
        return (u, v) => fr(u, -v);
      };
    W3.metroLog = { tunnel: 0, open: 0, stations: 0, stairs: 0, piers: 0 };
    W3.metroStairs = []; // the stairs built, for the test tools
    const addPit = (a, b, hw, y0, y1, la, lb) => {
      const e = [a[0], a[1], b[0], b[1], hw, y0, y1, la, lb];
      for (let gx = ((Math.min(a[0], b[0]) - hw) / 12) | 0; (gx <= (Math.max(a[0], b[0]) + hw) / 12) | 0; gx++)
        for (let gz = ((Math.min(a[1], b[1]) - hw) / 12) | 0; (gz <= (Math.max(a[1], b[1]) + hw) / 12) | 0; gz++) {
          const key = gx * 1024 + gz;
          let l = W3.pitGrid.get(key);
          if (!l) W3.pitGrid.set(key, (l = []));
          l.push(e);
        }
    };
    const dig = pts => {
      if (!W3.exCtx) return;
      const x = W3.exCtx,
        k = W3.exK;
      x.fillStyle = '#000';
      x.beginPath();
      x.moveTo(pts[0][0] * k, pts[0][1] * k);
      for (const q of pts.slice(1)) x.lineTo(q[0] * k, q[1] * k);
      x.closePath();
      x.fill();
      W3.exTex.needsUpdate = true;
    };
    const quadV = (key, p, q, ya, yb, yc, yd) =>
      quad(
        'W:' + key,
        [p[0], ya, p[1]],
        [q[0], yb, q[1]],
        [q[0], yd, q[1]],
        [p[0], yc, p[1]],
        [0, 0],
        [4, 0],
        [4, yd - yb],
        [0, yc - ya]
      );
    // a level strip from v0 to v1 between s0 and s1
    const strip = (key, s0, s1, v0, v1, y) => flat(key, [A(s0, v0), A(s1, v0), A(s1, v1), A(s0, v1)], y);
    // a sloped band between (v0, y0) and (v1, y1), the length of s0..s1
    const band = (key, s0, s1, v0, y0, v1, y1) => {
      const a = A(s0, v0),
        b = A(s1, v0),
        c = A(s1, v1),
        d = A(s0, v1);
      quad(
        'W:' + key,
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [c[0], y1, c[1]],
        [d[0], y1, d[1]],
        [0, 0],
        [4, 0],
        [4, 2],
        [0, 2]
      );
    };
    const rails = (s0, s1) => {
      const f = F(s0),
        L = s1 - s0;
      for (const t of [-METRO.TRACK, METRO.TRACK])
        for (const r of [-0.72, 0.72])
          box('iron', f, 0, L + 0.02, t + r - 0.04, t + r + 0.04, Y - 0.16, Y, 'megaSteel');
    };
    const pts = MP.pts,
      n = pts.length;
    // ---- tunnels and station halls, piece by piece (4 m) ----
    for (let i = 0; i + 2 < n; i += 2) {
      const a = pts[i],
        b = pts[i + 2],
        s0 = a.s,
        s1 = b.s,
        mode = a.mode === b.mode ? a.mode : a.mode === 'open' || b.mode === 'open' ? 'edge' : 'station';
      if (mode === 'open' || mode === 'edge') continue;
      rails(s0, s1);
      if (mode === 'tunnel') {
        W3.metroLog.tunnel += s1 - s0;
        const T = METRO.TW;
        strip('gravel', s0, s1, -T, T, Y - 0.3);
        wall('blockStone', A(s0, -T), A(s1, -T), Y - 0.3, Y + 4.6, Y);
        wall('blockStone', A(s1, T), A(s0, T), Y - 0.3, Y + 4.6, Y);
        band('blockStone', s0, s1, -T, Y + 4.6, -T + 1.5, Y + 6.1);
        band('blockStone', s0, s1, T, Y + 4.6, T - 1.5, Y + 6.1);
        strip('bitumen', s0, s1, -T + 1.5, T - 1.5, Y + 6.1);
        for (const sd of [-1, 1]) neonQuad('neonC', A(s0, sd * (T - 0.02)), A(s1, sd * (T - 0.02)), Y + 0.9, Y + 1.0);
        if (Math.round(s0) % 24 < 4) {
          const sd = Math.round(s0 / 24) % 2 ? 1 : -1;
          box('aquaFall', F(s0), 1, 1.5, sd * (T - 0.35), sd * (T - 0.05), Y + 3.6, Y + 4.0, 'aquaGlow');
        }
        addPit(A(s0, 0), A(s1, 0), T, Y - 0.3, Y - 0.3, a.g, b.g);
      } else {
        // a station hall: side platforms, tiled walls, a shallow vault in five facets, lamps on cords
        W3.metroLog.stations += s1 - s0;
        const H = METRO.HW,
          PL = METRO.PLAT,
          yP = Y + 1.05;
        strip('gravel', s0, s1, -PL, PL, Y - 0.3);
        for (const sd of [-1, 1]) {
          const v0 = Math.min(sd * PL, sd * H),
            v1 = Math.max(sd * PL, sd * H);
          solid(box('nymStone', F(s0), 0, s1 - s0 + 0.02, v0, v1, Y - 0.3, yP, 'nymFloor'), Y - 0.3, yP);
          neonQuad('neonC', A(s0, sd * (PL + 0.01)), A(s1, sd * (PL + 0.01)), yP - 0.14, yP - 0.04);
        }
        wall('nymWall', A(s0, -H), A(s1, -H), yP, Y + 6, yP);
        wall('nymWall', A(s1, H), A(s0, H), yP, Y + 6, yP);
        const vy = [Y + 6, Y + 7.6, Y + 8.6, Y + 9.0],
          vv = [H, H * 0.72, H * 0.4, 0];
        for (let k = 0; k < 3; k++)
          for (const sd of [-1, 1]) band('nymCeil', s0, s1, sd * vv[k], vy[k], sd * vv[k + 1], vy[k + 1]);
        if (Math.round(s0) % 12 < 4) {
          for (const sd of [-1, 1]) {
            box('bronzeP', F(s0), 1.9, 2.0, sd * 7 - 0.02, sd * 7 + 0.02, Y + 4.3, Y + 8.3, 'bronzeR');
            box('aquaFall', F(s0), 1.65, 2.25, sd * 7 - 0.3, sd * 7 + 0.3, Y + 3.8, Y + 4.3, 'aquaGlow');
            // a name board on the wall: red with a gold rim
            box('bandR', F(s0), 0.4, 3.6, sd * (H - 0.06) - 0.03, sd * (H - 0.06) + 0.03, Y + 3.0, Y + 3.9, 'goldR');
          }
        }
        addPit(A(s0, 0), A(s1, 0), H, Y - 0.3, Y - 0.3, a.g, b.g);
      }
    }
    // ---- station ends and stairs ----
    for (const st of MP.stations) {
      const H = METRO.HW,
        T = METRO.TW,
        yP = Y + 1.05,
        SW = 1.5;
      // each platform's stair, or its other one where the first would come up under a building or a landmark
      const clear = t => {
        const q0 = metroAt(MP, t.sA, t.side * METRO.STAIR),
          f = frame(q0[0], q0[1], Math.atan2(q0[5], q0[4]) + (t.dir < 0 ? Math.PI : 0));
        for (let u = Math.max(0, t.run - 8); u <= t.run + 4; u += 1)
          for (const v of [-SW - 0.4, 0, SW + 0.4]) {
            const q = f(u, v);
            if (solidAt(q[0], q[1], o => o.y1 > t.top + 0.8 && o.y0 < t.top + 2.5)) return false;
          }
        return true;
      };
      const use = st.stairs.map((t, i) => (clear(t) ? t : st.alts[i].find(c => !c.onMark && clear(c)) || t));
      for (const t of use) W3.metroStairs.push(Object.assign({ name: st.name }, t));
      W3.metroLog.moved = (W3.metroLog.moved || 0) + use.filter((t, i) => t !== st.stairs[i]).length;
      W3.metroLog.blocked = (W3.metroLog.blocked || 0) + use.filter(t => !clear(t)).length;
      for (const sE of [st.s0, st.s1]) {
        const here = use.filter(t => t.sA === sE);
        // the end wall from the tunnel's sides out to the hall's, leaving the stairways open, and over the tunnel
        for (const sd of [-1, 1]) {
          const open = here.some(t => t.side === sd),
            pieces = open
              ? [
                  [T, METRO.STAIR - SW],
                  [METRO.STAIR + SW, H]
                ]
              : [[T, H]];
          for (const [v0, v1] of pieces) wall('nymWall', A(sE, sd * v0), A(sE, sd * v1), Y - 0.3, Y + 9, yP);
          if (open)
            wall('nymWall', A(sE, sd * (METRO.STAIR - SW)), A(sE, sd * (METRO.STAIR + SW)), yP + 3.2, Y + 9, yP);
        }
        wall('nymWall', A(sE, -T), A(sE, T), Y + 6.1, Y + 9, yP);
        // (the stairs follow)
        for (const stair of here) {
          W3.metroLog.stairs++;
          const v = stair.side * METRO.STAIR;
          // the level passage from the hall to the stair's foot, where there is one
          if (stair.d > 0) {
            const g0 = metroAt(MP, sE, v),
              g = frame(g0[0], g0[1], Math.atan2(g0[5], g0[4]) + (stair.dir < 0 ? Math.PI : 0)),
              D = stair.d;
            solid(box('nymStone', g, -0.5, D, -SW, SW, yP - 0.3, yP, 'nymFloor'), yP - 0.3, yP);
            for (const sd of [-1, 1]) {
              quadV('nymWall', g(0, sd * SW), g(D, sd * SW), yP, yP, yP + 3.2, yP + 3.2);
              solid([g(0, sd * SW), g(D, sd * SW), g(D, sd * (SW + 0.3)), g(0, sd * (SW + 0.3))], yP - 0.3, yP + 3.2);
            }
            box('nymCeil', g, 0, D, -SW, SW, yP + 3.2, yP + 3.35, 'nymCeil');
            for (let u = 3; u < D; u += 6) box('aquaFall', g, u, u + 0.6, -0.3, 0.3, yP + 3.0, yP + 3.2, 'aquaGlow');
            const ga = g(-1, 0),
              gb = g(D, 0);
            addPit(ga, gb, SW, yP, yP, hAt(ga[0], ga[1]), hAt(gb[0], gb[1]));
          }
          const q0 = metroAt(MP, sE + stair.dir * stair.d, v),
            dirA = Math.atan2(q0[5], q0[4]) + (stair.dir < 0 ? Math.PI : 0),
            f = frame(q0[0], q0[1], dirA),
            N = Math.ceil(stair.run / 0.5),
            top = stair.top;
          for (let k = 0; k < N; k++) {
            const y = Math.min(top, yP + (k + 1) * 0.25);
            solid(box('nymStep', f, k * 0.5, (k + 1) * 0.5 + 0.02, -SW, SW, yP - 0.3, y, 'nymStep'), yP - 0.3, y);
          }
          // the stairway's walls and its sloping ceiling, 3.2 m over the steps, until it would meet the ground
          let uOpen = stair.run;
          for (let u = 0; u < stair.run; u += 1) {
            const y0 = yP + u * 0.5,
              y1 = yP + (u + 1) * 0.5;
            for (const sd of [-1, 1]) {
              const p = f(u, sd * SW),
                q = f(u + 1, sd * SW);
              quadV('nymWall', p, q, y0 - 0.3, y1 - 0.3, y0 + 3.2, y1 + 3.2);
              solid(
                [f(u, sd * SW), f(u + 1, sd * SW), f(u + 1, sd * (SW + 0.3)), f(u, sd * (SW + 0.3))],
                yP - 0.3,
                y1 + 3.2 < top - 0.4 ? y1 + 3.2 : top + 3 // under the ground only up to the ceiling, so the street over it stays walkable
              );
            }
            if (y1 + 3.2 < top - 0.4) {
              const a = f(u, -SW),
                b = f(u + 1, -SW),
                c = f(u + 1, SW),
                d = f(u, SW);
              quad(
                'W:nymCeil',
                [a[0], y0 + 3.2, a[1]],
                [b[0], y1 + 3.2, b[1]],
                [c[0], y1 + 3.2, c[1]],
                [d[0], y0 + 3.2, d[1]],
                [0, 0],
                [1, 0],
                [1, 3],
                [0, 3]
              );
            } else if (uOpen === stair.run) uOpen = u;
          }
          // the pit: the stairway's floor, and a hole in the lid all along it so the steps decide where you stand
          const pa = f(-1, 0),
            pb = f(stair.run + 0.3, 0);
          addPit(pa, pb, SW, yP, yP, top, top);
          W3.pitHoles.push([f(uOpen - 2.5, -SW), f(stair.run + 0.3, -SW), f(stair.run + 0.3, SW), f(uOpen - 2.5, SW)]);
          const mouth = [
            f(uOpen - 0.2, -SW + 0.1),
            f(stair.run + 0.2, -SW + 0.1),
            f(stair.run + 0.2, SW - 0.1),
            f(uOpen - 0.2, SW - 0.1)
          ];
          dig(mouth);
          W3.wellHoles.push(mouth); // no street deck over the open stair (surfaceAt)
          // the kiosk: bronze posts, glass sides, a back over the deep end, a verdigris roof, a red disc on a pole
          const k0 = uOpen - 1.2,
            k1 = stair.run + 0.6,
            KW = SW + 0.35;
          for (const sd of [-1, 1]) {
            for (let u = k0; u <= k1 + 0.01; u += (k1 - k0) / 3)
              box('bronzeP', f, u - 0.07, u + 0.07, sd * KW - 0.07, sd * KW + 0.07, top - 0.2, top + 3, 'bronzeR');
            box('iron', f, k0, k1, sd * KW - 0.03, sd * KW + 0.03, top + 0.9, top + 2.8, 'glassDeck');
            box('bronzeP', f, k0, k1, sd * KW - 0.05, sd * KW + 0.05, top + 0.85, top + 0.95, 'bronzeR');
            solid(
              [f(k0, sd * KW - 0.1), f(k1, sd * KW - 0.1), f(k1, sd * KW + 0.1), f(k0, sd * KW + 0.1)],
              top - 0.5,
              top + 3
            );
          }
          // the back, over the deep end of the stair: from head height over the steps up to the roof
          const yBack = Math.min(top, yP + k0 * 0.5 + 3.2);
          solid(box('iron', f, k0 - 0.06, k0 + 0.06, -KW, KW, yBack, top + 3, 'glassDeck'), yBack, top + 3);
          box('patina', f, k0 - 0.3, k1 + 0.4, -KW - 0.35, KW + 0.35, top + 3, top + 3.25, 'patina');
          box('patina', f, k0, k1 + 0.1, -KW + 0.2, KW - 0.2, top + 3.25, top + 3.7, 'patina');
          box('neonC', f, k0 - 0.3, k1 + 0.4, -KW - 0.36, -KW - 0.33, top + 3.02, top + 3.12, 'neonCore');
          box('neonC', f, k0 - 0.3, k1 + 0.4, KW + 0.33, KW + 0.36, top + 3.02, top + 3.12, 'neonCore');
          box('bronzeP', f, k1 + 0.9, k1 + 1.04, -KW - 0.07, -KW + 0.07, top - 0.2, top + 4.2, 'bronzeR');
          box('porteRed', f, k1 + 0.95, k1 + 0.99, -KW - 0.45, -KW + 0.45, top + 3.6, top + 4.5, 'goldR');
          box('aquaFall', f, k1 + 0.1, k1 + 0.4, -0.15, 0.15, top + 2.6, top + 2.95, 'aquaGlow');
        }
      }
    }
    // ---- portals: a rusticated face in the cliff ----
    for (const sp of MP.portals) {
      const T = METRO.TW,
        g = hAt(...A(sp, 0)),
        f = F(sp);
      box('rustic', f, -0.6, 0.6, -T - 3, -T, Y - 0.5, g + 1.5, 'travRoof');
      box('rustic', f, -0.6, 0.6, T, T + 3, Y - 0.5, g + 1.5, 'travRoof');
      box('rustic', f, -0.6, 0.6, -T, T, Y + 6.1, g + 1.5, 'travRoof');
      box('marble', f, -0.8, 0.8, -T - 3.2, T + 3.2, g + 1.5, g + 2.1, 'travRoof');
    }
    // ---- the cutting: wherever the ground along the open stretch stands over the deck's underside (near the portals,
    // and on the gorge's shoulders, where the terrain rises and falls again), it is opened and walled ----
    for (let i = 0; i + 1 < n; i++) {
      const a = pts[i];
      if (a.mode !== 'open' && pts[i + 1].mode !== 'open') continue;
      const T = METRO.TW,
        s0 = a.s,
        s1 = pts[i + 1].s,
        sm = (s0 + s1) / 2;
      let hi = -1e9;
      const gs = {};
      for (const v of [-T - 1, -T * 0.5, 0, T * 0.5, T + 1]) hi = Math.max(hi, hAt(...A(sm, v)));
      for (const sd of [-1, 1]) gs[sd] = Math.max(hAt(...A(s0, sd * (T + 1))), hAt(...A(s1, sd * (T + 1))));
      if (hi < Y - 1.2) continue;
      dig([A(s0 - 0.2, -T - 0.2), A(s1 + 0.2, -T - 0.2), A(s1 + 0.2, T + 0.2), A(s0 - 0.2, T + 0.2)]);
      W3.metroLog.cut = (W3.metroLog.cut || 0) + (s1 - s0);
      for (const sd of [-1, 1])
        if (gs[sd] > Y - 1.2) wall('rustic', A(s0, sd * T), A(s1, sd * T), Y - 1.0, Math.max(Y + 1, gs[sd] + 0.3), Y);
    }
    // ---- the gorge viaduct ----
    const quays = S.paths.filter(p => p.kind === 'quay').map(p => samplePath(p));
    const nearQuay = (x, y) =>
      quays.some(sm => {
        for (let i = 0; i < sm.n; i += 2) if ((sm.x[i] - x) ** 2 + (sm.y[i] - y) ** 2 < 20 * 20) return true;
        return false;
      });
    let lastPier = -1e9;
    const piers = [];
    for (let i = 0; i + 2 < n; i += 2) {
      const a = pts[i],
        b = pts[i + 2];
      if (a.mode !== 'open' && b.mode !== 'open') continue;
      const s0 = a.s,
        s1 = b.s,
        T = METRO.TW,
        f = F(s0),
        L = s1 - s0 + 0.02;
      W3.metroLog.open += s1 - s0;
      rails(s0, s1);
      solid(box('blockStone', f, 0, L, -T, T, Y - 1.0, Y - 0.3, 'gravel'), Y - 1.0, Y - 0.3);
      for (const sd of [-1, 1]) {
        const v0 = Math.min(sd * (T - 0.15), sd * T),
          v1 = Math.max(sd * (T - 0.15), sd * T);
        solid(box('iron', f, 0, L, v0, v1, Y - 0.3, Y + 1.0, 'megaSteel'), Y - 0.3, Y + 1.0);
        box('iron', f, 0, L, sd * (T - 0.7) - 0.25, sd * (T - 0.7) + 0.25, Y - 2.8, Y - 1.0, 'megaSteel');
        neonQuad('neonC', A(s0, sd * (T + 0.01)), A(s1, sd * (T + 0.01)), Y - 0.9, Y - 0.8);
      }
      if (Math.round(s0) % 20 < 4)
        for (const sd of [-1, 1]) {
          box('bronzeP', f, 0, 0.12, sd * T - 0.06, sd * T + 0.06, Y + 1.0, Y + 4.2, 'bronzeR');
          box('aquaFall', f, -0.12, 0.24, sd * T - 0.18, sd * T + 0.18, Y + 4.2, Y + 4.6, 'aquaGlow');
        }
      // a pier on dry ground every 32 m or so, never in the river or on a quay
      const q = A(s0, 0),
        gy = hAt(q[0], q[1]);
      if (s0 - lastPier > 30 && gy > SHORE + 0.6 && gy < Y - 4 && !nearQuay(q[0], q[1])) {
        piers.push([s0, gy]);
        lastPier = s0;
        W3.metroLog.piers++;
        solid(box('blockStone', f, -1.4, 1.4, -3.2, 3.2, gy - 1, Y - 2.8, 'travRoof'), gy - 1, Y - 2.8);
        box('marble', f, -1.7, 1.7, -3.5, 3.5, Y - 3.4, Y - 2.8, 'travRoof');
      }
    }
    /* over the river the piers are far apart: the widest gap gets a steel arch under the deck, two ribs springing from
       the piers either side, with struts up to the girders every 6 m */
    {
      let best = null;
      for (let k = 0; k + 1 < piers.length; k++)
        if (!best || piers[k + 1][0] - piers[k][0] > best[1][0] - best[0][0]) best = [piers[k], piers[k + 1]];
      if (best && best[1][0] - best[0][0] > 45) {
        const [[sa, ga], [sb, gb]] = best,
          span = sb - sa,
          yS = Math.max(ga, gb) + 4,
          top = Y - 2.8,
          N = Math.ceil(span / 3),
          T = METRO.TW;
        W3.metroLog.arch = Math.round(span);
        const ry = t => yS + (top - 0.4 - yS) * (1 - (2 * t - 1) ** 2);
        for (const sd of [-1, 1]) {
          const v = sd * (T - 0.7);
          for (let k = 0; k < N; k++) {
            const t0 = k / N,
              t1 = (k + 1) / N,
              p = A(sa + span * t0, v),
              q = A(sa + span * t1, v);
            for (const dv of [-0.3, 0.3]) {
              const P = A(sa + span * t0, v + dv),
                Q = A(sa + span * t1, v + dv);
              quadV('iron', P, Q, ry(t0) - 0.9, ry(t1) - 0.9, ry(t0), ry(t1));
            }
            quad(
              'W:iron',
              [p[0], ry(t0) - 0.9, p[1]],
              [q[0], ry(t1) - 0.9, q[1]],
              [q[0], ry(t1) - 0.9, q[1]],
              [p[0], ry(t0) - 0.9, p[1]],
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 1]
            );
          }
          for (let u = 6; u < span - 3; u += 6) {
            const t = u / span;
            if (ry(t) > top - 0.6) continue;
            box('iron', F(sa + u), -0.12, 0.12, v - 0.12, v + 0.12, ry(t), top, 'megaSteel');
          }
        }
        // the ribs' feet on the piers' sides, and a brace across the crown
        for (const [s, g] of best) box('blockStone', F(s), -2, 2, -T, T, g - 1, yS + 0.2, 'travRoof');
      }
    }
  }
