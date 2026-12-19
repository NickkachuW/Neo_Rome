  /* ================= the metro, line M1: tunnels, stations, portals and the gorge viaduct (plan: 01-map/metro.js) =================
     Under the ground everything is a pit with the ground as its lid (pitAt in walking.js): you walk on the pit's floor
     and on the solids inside it (platforms, stairs) and cannot leave it except by a stair, whose own pit has a hole in
     the lid. The station halls are faced in the baths' tiles, which glow at all hours, so they read lit underground;
     the tunnels are dark stone with a lamp every 24 m and a cyan line along each wall. Each stair comes up into a small
     bronze and glass kiosk with a verdigris roof and a red disc on a pole; the ground is opened over its top (the
     terrain's dig mask). At each portal a rusticated face is set into the cliff; between them the line crosses the
     gorge on a viaduct of its own: a ballasted deck between steel girders, iron parapets with lamps, stone piers on the
     dry ground only, none in the river or on the quays. Built once, in the rest pass. */
  if (ROME && REST && typeof metroLines === 'function' && metroLines().length) {
    W3.metroLog = { tunnel: 0, open: 0, stations: 0, elev: 0, stairs: 0, piers: 0 };
    W3.metroStairs = []; // the stairs built, for the test tools
    /* The change at the Forum: M2's hall lies 12 m under M1's, across it. A stair climbs from M2's north platform
       straight up along M1's west platform, through M2's north wall and the ground between, and comes out through a
       railed opening in M1's platform, beside the foot of M1's own stair to the street. IX: where it is. */
    const IX = (() => {
      const L1 = metroLines().find(l => l.id === 'M1'),
        L2 = metroLines().find(l => l.id === 'M2'),
        a = L1 && L1.stations.find(t => t.name === 'Forum'),
        b = L2 && L2.stations.find(t => t.name === 'Forum');
      if (!a || !b || a.elev || b.elev) return null;
      const v1 = -METRO.STAIR,
        near2 = L2.pts.filter(p => p.s > b.s0 - 20 && p.s < b.s1 + 20),
        v2At = q => {
          let best = near2[0];
          for (const p of near2)
            if ((p.x - q[0]) ** 2 + (p.y - q[1]) ** 2 < (best.x - q[0]) ** 2 + (best.y - q[1]) ** 2) best = p;
          return [(q[0] - best.x) * best.nx + (q[1] - best.y) * best.ny, best.s];
        };
      let sB = null,
        bd = 1e9;
      for (let s = a.s0; s <= a.s1; s += 0.25) {
        const d = Math.abs(v2At(metroAt(L1, s, v1))[0] - 7.5);
        if (d < bd) {
          bd = d;
          sB = s;
        }
      }
      const rise = a.y - b.y,
        run = rise / 0.5,
        sT = sB - run;
      if (bd > 1 || sT < a.s0 + 1) return null;
      // where the stair's middle passes M2's north wall (v = HW), in M2's s
      let sW = null;
      for (let u = 0; u < run; u += 0.1) {
        const [v, s2] = v2At(metroAt(L1, sB - u, v1));
        if (v >= METRO.HW) {
          sW = s2;
          break;
        }
      }
      const uOpen = (a.y - 0.3 - 0.3 - 3.2 - (b.y + 1.05)) / 0.5; // from here on, the stair is open into M1's hall
      return { L1, L2, v1, sB, sT, run, sW, yB: b.y + 1.05, yT: a.y + 1.05, hole: [sB - run - 0.2, sB - uOpen + 0.2] };
    })();
    for (const MP of metroLines()) {
      // Y: the top of the rails where the piece being built is (the track climbs between stations on M2)
      let Y = METRO.Y;
      const A = (s, v) => {
          const q = metroAt(MP, s, v);
          return [q[0], q[1]];
        },
        // a frame at s: u along the line (southwards), v to its east, as in A
        F = s => {
          const q = metroAt(MP, s, 0),
            fr = frame(q[0], q[1], Math.atan2(q[5], q[4]));
          return (u, v) => fr(u, -v);
        };
      const addPit = (a, b, hw, y0, y1, la, lb) => {
        const e = [a[0], a[1], b[0], b[1], hw, y0, y1, la, lb];
        for (let gx = ((Math.min(a[0], b[0]) - hw) / 12) | 0; (gx <= (Math.max(a[0], b[0]) + hw) / 12) | 0; gx++)
          for (let gz = ((Math.min(a[1], b[1]) - hw) / 12) | 0; (gz <= (Math.max(a[1], b[1]) + hw) / 12) | 0; gz++) {
            const key = gx * 1024 + gz;
            let l = W3.pitGrid.get(key);
            if (!l) W3.pitGrid.set(key, (l = []));
            l.push(e);
          }
        return e;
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
      /* ---- a hall on the viaduct (Litus): the deck widened to side platforms, stone balustrades, a long verdigris
       canopy on bronze posts over each platform, lamps; the ends closed but for the stairs ---- */
      const elevHall = (s0, s1, f, L) => {
        const H = METRO.HW,
          PL = METRO.PLAT,
          yP = Y + 1.05;
        W3.metroLog.elev += s1 - s0;
        solid(box('blockStone', f, 0, L, -H, H, Y - 1.0, Y - 0.3, 'gravel'), Y - 1.0, Y - 0.3);
        box('iron', f, 0, L, -H, H, Y - 1.6, Y - 1.0, 'megaSteel');
        for (const sd of [-1, 1]) {
          const v0 = Math.min(sd * PL, sd * H),
            v1 = Math.max(sd * PL, sd * H);
          solid(box('nymStone', f, 0, L, v0, v1, Y - 0.3, yP, 'nymFloor'), Y - 0.3, yP);
          neonQuad('neonC', A(s0, sd * (PL + 0.01)), A(s1, sd * (PL + 0.01)), yP - 0.14, yP - 0.04);
          // the balustrade
          const w0 = Math.min(sd * (H - 0.3), sd * H),
            w1 = Math.max(sd * (H - 0.3), sd * H);
          solid(box('marble', f, 0, L, w0, w1, yP, yP + 1.1, 'travRoof'), yP, yP + 1.1);
          // the canopy over the platform, from the balustrade to the platform's edge
          const c0 = Math.min(sd * (PL - 0.4), sd * (H + 0.4)),
            c1 = Math.max(sd * (PL - 0.4), sd * (H + 0.4));
          box('patina', f, 0, L, c0, c1, yP + 4.2, yP + 4.45, 'patina');
          neonQuad('neonC', A(s0, sd * (PL - 0.41)), A(s1, sd * (PL - 0.41)), yP + 4.2, yP + 4.3);
        }
        if (Math.round(s0) % 8 < 2)
          for (const sd of [-1, 1]) {
            box('bronzeP', f, 0, 0.16, sd * (H - 0.6) - 0.08, sd * (H - 0.6) + 0.08, yP, yP + 4.2, 'bronzeR');
            box('aquaFall', f, -0.2, 0.36, sd * 7 - 0.3, sd * 7 + 0.3, yP + 3.9, yP + 4.2, 'aquaGlow');
            if (Math.round(s0) % 24 < 2)
              box('bandR', f, -1.6, 1.6, sd * 7 - 0.03, sd * 7 + 0.03, yP + 2.9, yP + 3.7, 'goldR');
          }
        // a pier under the hall every 12 m: wider than the viaduct's
        if (Math.round(s0) % 12 < 2) {
          const q = A(s0, 0),
            gy = hAt(q[0], q[1]);
          if (gy < Y - 4) {
            W3.metroLog.piers++;
            solid(box('blockStone', f, -1.2, 1.2, -H + 1, H - 1, gy - 1, Y - 1.6, 'travRoof'), gy - 1, Y - 1.6);
          }
        }
      };
      // the stairs from a hall on the viaduct down to the street: stone steps on a brick wall, iron rails either side;
      // the hall's ends closed by a balustrade but for the stairs
      const elevStairs = st => {
        const H = METRO.HW,
          T = METRO.TW,
          yP = Y + 1.05,
          SW = 1.5,
          clearDown = t => {
            const q0 = metroAt(MP, t.sA + t.dir * t.d, t.side * METRO.STAIR),
              f = frame(q0[0], q0[1], Math.atan2(q0[5], q0[4]) + (t.dir < 0 ? Math.PI : 0));
            for (let u = 0; u <= t.run + 4; u += 1)
              for (const v of [-SW - 0.4, 0, SW + 0.4]) {
                const q = f(u, v);
                if (solidAt(q[0], q[1], o => o.y1 > hAt(q[0], q[1]) + 0.8 && o.y0 < yP)) return false;
              }
            return true;
          };
        const use = st.stairs.map((t, i) =>
          clearDown(t) ? t : st.alts[i].find(c => !c.onMark && c.d === 0 && clearDown(c)) || t
        );
        for (const t of use) W3.metroStairs.push(Object.assign({ name: st.name, line: MP.id }, t));
        // the hall: the 4 m pieces of the line that reach into it, so it meets the viaduct's own pieces end to end
        let h0 = Infinity,
          h1 = -Infinity;
        for (let i = 0; i + 2 < n; i += 2) {
          const a = pts[i].s,
            b = pts[i + 2].s;
          if (b <= st.s0 || a >= st.s1) continue;
          h0 = Math.min(h0, a);
          h1 = Math.max(h1, b);
          rails(a, b);
          elevHall(a, b, F(a), b - a + 0.02);
        }
        for (const sE of [st.s0, st.s1]) {
          const here = use.filter(t => t.sA === sE),
            sH = sE === st.s0 ? h0 : h1,
            fE = F(sH);
          for (const sd of [-1, 1]) {
            const open = here.some(t => t.side === sd),
              pieces = open
                ? [
                    [T, METRO.STAIR - SW],
                    [METRO.STAIR + SW, H]
                  ]
                : [[T, H]];
            for (const [v0, v1] of pieces) {
              const a = Math.min(sd * v0, sd * v1),
                b = Math.max(sd * v0, sd * v1);
              solid(box('marble', fE, -0.15, 0.15, a, b, yP, yP + 1.1, 'travRoof'), yP, yP + 1.1);
            }
          }
          for (const stair of here) {
            W3.metroLog.stairs++;
            const v = stair.side * METRO.STAIR,
              q0 = metroAt(MP, sH, v),
              f = frame(q0[0], q0[1], Math.atan2(q0[5], q0[4]) + (stair.dir < 0 ? Math.PI : 0)),
              N = Math.ceil(stair.run / 0.5),
              foot = stair.top;
            for (let k = 0; k < N; k++) {
              const y = Math.max(foot, yP - (k + 1) * 0.25),
                q = f(k * 0.5 + 0.25, 0),
                gy = Math.min(foot, hAt(q[0], q[1]));
              solid(box('nymStep', f, k * 0.5, (k + 1) * 0.5 + 0.02, -SW, SW, y - 0.3, y, 'nymStep'), gy - 0.5, y);
              box('brickR', f, k * 0.5, (k + 1) * 0.5 + 0.02, -SW, SW, gy - 0.5, y - 0.3, 'grey');
              for (const sd of [-1, 1]) {
                const w0 = Math.min(sd * SW, sd * (SW + 0.12)),
                  w1 = Math.max(sd * SW, sd * (SW + 0.12));
                solid(
                  box('iron', f, k * 0.5, (k + 1) * 0.5 + 0.02, w0, w1, y - 0.3, y + 1.0, 'megaSteel'),
                  y - 0.3,
                  y + 1.0
                );
              }
            }
            // a red disc on a pole at the foot
            box(
              'bronzeP',
              f,
              stair.run + 0.6,
              stair.run + 0.74,
              -SW - 0.5,
              -SW - 0.36,
              foot - 0.2,
              foot + 4.2,
              'bronzeR'
            );
            box(
              'porteRed',
              f,
              stair.run + 0.65,
              stair.run + 0.69,
              -SW - 0.88,
              -SW + 0.02,
              foot + 3.6,
              foot + 4.5,
              'goldR'
            );
          }
        }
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
        if (mode === 'open' || mode === 'edge' || mode === 'elev') continue;
        Y = MP.yAt((s0 + s1) / 2);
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
          const SWX = 1.6,
            holeHere = IX && MP.id === 'M1' && s1 > IX.hole[0] && s0 < IX.hole[1];
          for (const sd of [-1, 1]) {
            const v0 = Math.min(sd * PL, sd * H),
              v1 = Math.max(sd * PL, sd * H);
            neonQuad('neonC', A(s0, sd * (PL + 0.01)), A(s1, sd * (PL + 0.01)), yP - 0.14, yP - 0.04);
            if (holeHere && sd < 0) {
              // the opening for the stair up from M2: the platform round it in pieces
              const hv0 = IX.v1 - SWX,
                hv1 = IX.v1 + SWX,
                pieces = [
                  [0, s1 - s0 + 0.02, hv1, v1],
                  [0, s1 - s0 + 0.02, v0, hv0]
                ],
                h0 = Math.max(s0, IX.hole[0]) - s0,
                h1 = Math.min(s1, IX.hole[1]) - s0;
              if (h0 > 0.01) pieces.push([0, h0, hv0, hv1]);
              if (h1 < s1 - s0 - 0.01) pieces.push([h1, s1 - s0 + 0.02, hv0, hv1]);
              for (const [u0, u1, a0, a1] of pieces)
                solid(box('nymStone', F(s0), u0, u1, a0, a1, Y - 0.3, yP, 'nymFloor'), Y - 0.3, yP);
              continue;
            }
            solid(box('nymStone', F(s0), 0, s1 - s0 + 0.02, v0, v1, Y - 0.3, yP, 'nymFloor'), Y - 0.3, yP);
          }
          wall('nymWall', A(s0, -H), A(s1, -H), yP, Y + 6, yP);
          if (IX && MP.id === 'M2' && s1 > IX.sW - 2.4 && s0 < IX.sW + 2.4) {
            // the doorway of the stair up to M1 in the north wall, with the wall over it
            const w0 = IX.sW - 2.2,
              w1 = IX.sW + 2.2,
              yL = Math.min(Y + 6, yP + (IX.uW || 3.5) * 0.5 + 3.3);
            if (s0 < w0) wall('nymWall', A(w0, H), A(s0, H), yP, Y + 6, yP);
            if (s1 > w1) wall('nymWall', A(s1, H), A(w1, H), yP, Y + 6, yP);
            wall('nymWall', A(Math.min(s1, w1), H), A(Math.max(s0, w0), H), yL, Y + 6, yP);
          } else wall('nymWall', A(s1, H), A(s0, H), yP, Y + 6, yP);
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
        Y = st.y;
        if (st.elev) {
          elevStairs(st);
          continue;
        }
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
        for (const t of use) W3.metroStairs.push(Object.assign({ name: st.name, line: MP.id }, t));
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
            W3.pitHoles.push([
              f(uOpen - 2.5, -SW),
              f(stair.run + 0.3, -SW),
              f(stair.run + 0.3, SW),
              f(uOpen - 2.5, SW)
            ]);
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
      // ---- the change at the Forum (IX), built with M2 ----
      if (IX && MP.id === 'M2') {
        const L1 = IX.L1,
          q0 = metroAt(L1, IX.sB, IX.v1),
          f = frame(q0[0], q0[1], Math.atan2(q0[5], q0[4]) + Math.PI),
          SWX = 1.5,
          N = Math.ceil(IX.run / 0.5),
          yB = IX.yB,
          yT = IX.yT,
          uW = (() => {
            // how far up the stair M2's north wall is
            const q = metroAt(L1, IX.sB, IX.v1);
            for (let u = 0; u < IX.run; u += 0.1) {
              const p = f(u, 0),
                c = metroAt(MP, IX.sW, 0);
              if ((p[0] - c[0]) * c[2] + (p[1] - c[1]) * c[3] >= METRO.HW) return u;
            }
            return 3.5 + 0 * q[0];
          })(),
          uOpen = IX.sB - IX.hole[1];
        IX.uW = uW;
        W3.metroIX = { sB: IX.sB, run: IX.run, v1: IX.v1, yB, yT, uW, uOpen }; // for the test tools
        W3.metroLog.change = Math.round(IX.run);
        for (let k = 0; k < N; k++) {
          const y = Math.min(yT, yB + (k + 1) * 0.25);
          solid(box('nymStep', f, k * 0.5, (k + 1) * 0.5 + 0.02, -SWX, SWX, yB - 0.3, y, 'nymStep'), yB - 0.3, y);
        }
        for (let u = 0; u < IX.run; u += 1) {
          const y0 = yB + u * 0.5,
            y1 = yB + (u + 1) * 0.5,
            inM2 = u + 1 <= uW,
            inM1 = u >= uOpen - 0.5;
          for (const sd of [-1, 1]) {
            const p = f(u, sd * SWX),
              q = f(u + 1, sd * SWX),
              top = inM2 ? y1 + 1.0 : inM1 ? yT + 1.0 : y1 + 3.2;
            quadV('nymWall', p, q, y0 - 0.3, y1 - 0.3, inM2 ? y0 + 1.0 : top, top);
            solid([p, q, f(u + 1, sd * (SWX + 0.2)), f(u, sd * (SWX + 0.2))], yB - 0.3, top);
          }
          if (!inM2 && !inM1) {
            const a = f(u, -SWX),
              b = f(u + 1, -SWX),
              c = f(u + 1, SWX),
              d = f(u, SWX);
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
          }
        }
        // the rail across the opening's low end, on M1's platform
        box('marble', f, uOpen - 0.7, uOpen - 0.5, -SWX - 0.2, SWX + 0.2, yT, yT + 1.0, 'travRoof');
        solid(
          [
            f(uOpen - 0.7, -SWX - 0.2),
            f(uOpen - 0.5, -SWX - 0.2),
            f(uOpen - 0.5, SWX + 0.2),
            f(uOpen - 0.7, SWX + 0.2)
          ],
          yT - 0.3,
          yT + 1.0
        );
        // its own pit, so the floors of the halls above and below do not decide where you stand on it
        addPit(f(-0.5, 0), f(IX.run, 0), SWX, yB - 0.3, yB - 0.3, hAt(...f(-0.5, 0)), hAt(...f(IX.run, 0))).first =
          true;
        // signs: a red board over the doorway in M2, one at the head of the stair in M1
        box('bandR', f, uW + 0.3, uW + 0.36, -1.4, 1.4, yB + uW * 0.5 + 2.6, yB + uW * 0.5 + 3.2, 'goldR');
      }
      // ---- portals: a rusticated face in the cliff ----
      for (const sp of MP.portals) {
        Y = MP.yAt(sp);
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
        Y = MP.yAt(sm);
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
      // nor on a street or alley that passes under the viaduct
      const streets = S.paths
        .filter(p => p.kind !== 'quay' && p.kind !== 'rail' && p.level === 'ground')
        .map(p => [KINDS[p.kind], samplePath(p)]);
      const onStreet = (x, y) =>
        streets.some(([K, sm]) => {
          const r = ((K && K.road) || 6) / 2 + 4.5;
          for (let i = 0; i < sm.n; i++) if ((sm.x[i] - x) ** 2 + (sm.y[i] - y) ** 2 < r * r) return true;
          return false;
        });
      let lastPier = -1e9;
      const piers = [];
      for (let i = 0; i + 2 < n; i += 2) {
        const a = pts[i],
          b = pts[i + 2];
        const air = m => m === 'open' || m === 'elev';
        if (!air(a.mode) && !air(b.mode)) continue;
        // a hall on the viaduct builds its own pieces (elevStairs)
        if (MP.stations.some(st => st.elev && b.s > st.s0 && a.s < st.s1)) continue;
        const s0 = a.s,
          s1 = b.s,
          T = METRO.TW,
          f = F(s0),
          L = s1 - s0 + 0.02;
        Y = MP.yAt((s0 + s1) / 2);
        W3.metroLog.open += s1 - s0;
        rails(s0, s1);
        // (halls on the viaduct are built with their stairs)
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
        if (s0 - lastPier > 30 && gy > SHORE + 0.6 && gy < Y - 4 && !nearQuay(q[0], q[1]) && !onStreet(q[0], q[1])) {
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
        // between two piers of the same open stretch only (M2 has one west of the hill and one over the gorge)
        const openBetween = (sa, sb) => pts.every(p => p.s <= sa || p.s >= sb || p.mode === 'open');
        for (let k = 0; k + 1 < piers.length; k++)
          if (
            (!best || piers[k + 1][0] - piers[k][0] > best[1][0] - best[0][0]) &&
            openBetween(piers[k][0], piers[k + 1][0])
          )
            best = [piers[k], piers[k + 1]];
        if (best && best[1][0] - best[0][0] > 45) {
          const [[sa, ga], [sb, gb]] = best,
            span = sb - sa;
          Y = MP.yAt((sa + sb) / 2);
          const yS = Math.max(ga, gb) + 4,
            top = Y - 2.8,
            N = Math.ceil(span / 3),
            T = METRO.TW;
          W3.metroLog.arch = Math.max(W3.metroLog.arch || 0, Math.round(span));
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
  }
