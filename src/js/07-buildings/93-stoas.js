  /* ----- Rome: every station a stoa on the viaduct; where a via runs underneath, the middle becomes a triumphal arch ----- */
  if (ROME)
    for (const sp of W3.stationSpans) {
      if (sp.cover) continue;
      const pr = sp.o.pr,
        sm = pr.sm,
        HALF = STATION.half,
        ia = sp.ia,
        ib = sp.ib,
        raised = pr.e[sp.ic] > 2.5;
      const fr = (i) => (u, v) => [
        sm.x[i] + sm.ny[i] * u + sm.nx[i] * v,
        sm.y[i] - sm.nx[i] * u + sm.ny[i] * v,
      ];
      const py = (i) => pr.d[i] + STATION.plat,
        name =
          "st" +
          (Math.abs((sm.x[sp.ic] * 7 + sm.y[sp.ic] * 3) | 0) %
            STATIONES.length);
      let X = null;
      if (raised)
        for (const p of S.paths) {
          if (
            (p.kind !== "avenue" &&
              p.kind !== "street" &&
              p.kind !== "triumph") ||
            p.level !== "ground"
          )
            continue;
          const rs = samplePath(p);
          for (let i = ia; i < ib; i++)
            for (let j = 0; j < rs.n - 1; j++) {
              const ax = sm.x[i],
                ay = sm.y[i],
                bx = sm.x[i + 1] - ax,
                by = sm.y[i + 1] - ay,
                cx2 = rs.x[j],
                cy2 = rs.y[j],
                dx = rs.x[j + 1] - cx2,
                dy = rs.y[j + 1] - cy2,
                den = bx * dy - by * dx;
              if (Math.abs(den) < 1e-6) continue;
              const t = ((cx2 - ax) * dy - (cy2 - ay) * dx) / den,
                w = ((cx2 - ax) * by - (cy2 - ay) * bx) / den;
              if (t < 0 || t > 1 || w < 0 || w > 1) continue;
              const l = Math.hypot(dx, dy),
                sn = Math.max(
                  0.5,
                  Math.abs((sm.ny[i] * dy) / l - (sm.nx[i] * dx) / l),
                ),
                RW = Math.min(
                  24,
                  (KINDS[p.kind].road / 2 + KINDS[p.kind].walk) / sn,
                );
              if (!X || Math.abs(i - sp.ic) < Math.abs(X.i - sp.ic))
                X = { i, RW };
            }
        }
      const HLa = X ? X.RW + 8 : 0;
      if (X) {
        // the triumphal arch: a face on each side with the via passing through the middle, the platforms inside the attic
        const F = fr(X.i),
          yb =
            Math.min(hAt(...F(-HLa, 0)), hAt(...F(HLa, 0)), hAt(...F(0, 0))) -
            1.5,
          yD = pr.d[X.i] - 1.3,
          yP = py(X.i),
          yT = yP + 10,
          W = HALF + 2.6,
          hw = X.RW;
        const ys = Math.max(4, yD - yb - 1.5 - hw),
          ry = Math.min(hw, yD - yb - 1.5 - ys);
        IMP = true;
        for (const sg of [-1, 1]) {
          const sh = new THREE.Shape();
          sh.moveTo(-HLa, 0);
          sh.lineTo(HLa, 0);
          sh.lineTo(HLa, yD - yb);
          sh.lineTo(-HLa, yD - yb);
          sh.lineTo(-HLa, 0);
          if (ry > 1) {
            const h = new THREE.Path();
            h.moveTo(-hw, 0);
            h.lineTo(hw, 0);
            h.lineTo(hw, ys);
            h.absellipse(0, ys, hw, ry, 0, Math.PI, false);
            h.lineTo(-hw, 0);
            sh.holes.push(h);
          }
          for (const c of [-hw - 4, hw + 4]) {
            const h = new THREE.Path();
            h.moveTo(c - 1.6, 0);
            h.lineTo(c + 1.6, 0);
            h.lineTo(c + 1.6, 4);
            h.absarc(c, 4, 1.6, 0, Math.PI, false);
            h.lineTo(c - 1.6, 0);
            sh.holes.push(h);
          }
          const v0 = sg > 0 ? HALF + 0.4 : -W;
          extrudeV(sh, 2.2, F, v0, yb, "marble");
          for (const [a, b] of [
            [-HLa, -hw - 5.6],
            [-hw - 2.4, -hw],
            [hw, hw + 2.4],
            [hw + 5.6, HLa],
          ])
            solid([F(a, v0), F(b, v0), F(b, v0 + 2.2), F(a, v0 + 2.2)], yb, yD);
          for (const u of [-HLa + 1.2, -hw - 1.2, hw + 1.2, HLa - 1.2])
            column(F, u, sg * (W + 0.55), yb + 1.5, yD - 0.3, 0.7);
          box(
            "marble",
            F,
            -HLa - 0.6,
            HLa + 0.6,
            sg > 0 ? HALF + 0.4 : -W - 1.4,
            sg > 0 ? W + 1.4 : -HALF - 0.4,
            yD - 0.3,
            yD + 0.9,
            "travRoof",
          );
          wall(
            "travArch",
            F(-HLa, sg * W),
            F(HLa, sg * W),
            yD + 0.9,
            yT,
            yD + 0.9,
          );
          decal(
            name,
            F,
            -HLa + 3,
            HLa - 3,
            sg * (W + 0.07),
            yT - 3.3,
            yT - 0.6,
            sg > 0 ? 1 : -1,
          );
          neonQuad(
            "neonT",
            F(-HLa + 2, sg * (W + 0.09)),
            F(HLa - 2, sg * (W + 0.09)),
            yT - 3.85,
            yT - 3.55,
          );
          // a neon line around the great arch
          if (ry > 1)
            for (let k = 0; k < 16; k++) {
              const a0 = (k / 16) * Math.PI,
                a1 = ((k + 1) / 16) * Math.PI,
                vv = sg * (W + 0.06),
                Q = (a, e) => {
                  const q = F(Math.cos(a) * (hw + e), vv);
                  return [q[0], yb + ys + Math.sin(a) * (ry + e), q[1]];
                };
              quad(
                "W:neonT",
                Q(a0, 0.1),
                Q(a1, 0.1),
                Q(a1, 0.45),
                Q(a0, 0.45),
                Z2,
                Z2,
                Z2,
                Z2,
              );
            }
        }
        IMP = false;
        for (const u of [-HLa, HLa])
          wall("marble", F(u, -W), F(u, W), yP + 7.5, yT, yP + 7.5);
        flat(
          "loggiaDark",
          [F(-HLa, -W), F(HLa, -W), F(HLa, W), F(-HLa, W)],
          yP + 7.5,
        );
        box(
          "marble",
          F,
          -HLa - 0.8,
          HLa + 0.8,
          -W - 0.8,
          W + 0.8,
          yT,
          yT + 0.9,
          "travRoof",
        );
        // the quadriga on top
        box("marble", F, -6, 6, -2.4, 2.4, yT + 0.9, yT + 2.6, "travRoof");
        for (const k of [-3.9, -1.3, 1.3, 3.9]) {
          box(
            "bronzeP",
            F,
            k - 0.45,
            k + 0.45,
            -2,
            0.8,
            yT + 2.6,
            yT + 4.2,
            "bronzeR",
          );
          box(
            "bronzeP",
            F,
            k - 0.35,
            k + 0.35,
            -2.1,
            -1.2,
            yT + 4.2,
            yT + 5.6,
            "bronzeR",
          );
        }
        box("goldR", F, -1.6, 1.6, 0.6, 2.2, yT + 2.6, yT + 4.4, "glazedGold");
        box("goldR", F, -0.5, 0.5, 1, 1.9, yT + 4.4, yT + 7.4, "glazedGold");
      }
      // the stoa: columns along both platform edges, an architrave with the name, a tiled gable roof, lanterns
      const runs = [];
      let run = [],
        next = -1e9;
      for (let i = ia; i <= ib; i++) {
        if (X && Math.abs(sm.s[i] - sm.s[X.i]) < HLa + 2) {
          if (run.length) runs.push(run);
          run = [];
          next = -1e9;
          continue;
        }
        if (sm.s[i] < next && i !== ib) continue;
        next = sm.s[i] + 6.4;
        run.push(i);
      }
      if (run.length) runs.push(run);
      const longest = runs.reduce((a, b) => (b.length > a.length ? b : a), []);
      for (const R of runs) {
        if (R.length < 2) continue;
        for (const i of R) {
          for (const sg of [-1, 1]) {
            column(fr(i), 0, sg * (HALF - 0.5), py(i), py(i) + 6.2, 0.42);
            box(
              "neonG",
              fr(i),
              -0.22,
              0.22,
              sg * (HALF - 2.4) - 0.22,
              sg * (HALF - 2.4) + 0.22,
              py(i) + 4.9,
              py(i) + 5.35,
              null,
            );
          }
        }
        for (let k = 0; k < R.length - 1; k++) {
          const i0 = R[k],
            i1 = R[k + 1],
            F0 = fr(i0),
            F1 = fr(i1),
            y6 = Math.max(py(i0), py(i1)) + 6.2,
            ye = y6 + 1.6,
            yr = ye + 4.4;
          for (const sg of [-1, 1]) {
            const Ao = F0(0, sg * (HALF + 0.15)),
              Bo = F1(0, sg * (HALF + 0.15)),
              Ai = F0(0, sg * (HALF - 1.15)),
              Bi = F1(0, sg * (HALF - 1.15));
            wall("marble", Ao, Bo, y6, ye, y6);
            wall("marble", Ai, Bi, y6, ye, y6);
            flat("travRoof", [Ao, Bo, Bi, Ai], y6);
            neonQuad(
              "neonT",
              F0(0, sg * (HALF + 0.2)),
              F1(0, sg * (HALF + 0.2)),
              y6 + 0.05,
              y6 + 0.22,
            );
            const E0 = F0(0, sg * (HALF + 1)),
              E1 = F1(0, sg * (HALF + 1)),
              C0 = F0(0, 0),
              C1 = F1(0, 0);
            quad(
              "R:tile",
              P3(E0, ye),
              P3(E1, ye),
              P3(C1, yr),
              P3(C0, yr),
              Z2,
              Z2,
              Z2,
              Z2,
            );
            wall("marble", E0, E1, ye - 0.35, ye, ye);
          }
          if (k === 0 || k === R.length - 2) {
            const iE = k === 0 ? i0 : i1,
              FE = fr(iE),
              yE = py(iE) + 7.8;
            quad(
              "W:marble",
              P3(FE(0, -HALF - 1), yE),
              P3(FE(0, HALF + 1), yE),
              P3(FE(0, 0), yE + 4.4),
              P3(FE(0, 0), yE + 4.4),
              Z2,
              Z2,
              Z2,
              Z2,
            );
          }
        }
        if (R === longest) {
          const im = R[R.length >> 1],
            y6 = py(im) + 6.2;
          for (const sg of [-1, 1])
            decal(
              name,
              fr(im),
              -7,
              7,
              sg * (HALF + 0.2),
              y6 + 0.3,
              y6 + 1.5,
              sg > 0 ? 1 : -1,
            );
        }
      }
      // a stair from the street up to one platform, at the end farthest from the arch
      if (raised) {
        // inward along the platform if there is room before the arch, otherwise outward along the viaduct past the station's end;
        // try each end and each side, and use the first stair that stays off the carriageways below
        const nearest = (s) => {
          let b = 0;
          for (let i = 0; i < sm.n; i++)
            if (Math.abs(sm.s[i] - s) < Math.abs(sm.s[b] - s)) b = i;
          return b;
        };
        const car = (q) =>
          M.carA[
            Math.min(ZN - 1, Math.max(0, (q[1] / ZC) | 0)) * ZN +
              Math.min(ZN - 1, Math.max(0, (q[0] / ZC) | 0))
          ] > 30;
        const pref = !X || X.i > (ia + ib) / 2;
        let pick2 = null;
        for (const fa of [pref, !pref])
          for (const sgc of [1, -1]) {
            if (pick2) break;
            const sEndC = fa ? sm.s[ia] : sm.s[ib],
              yTopC = py(fa ? ia : ib),
              gEC = hAt(...fr(fa ? ia : ib)(0, sgc * (HALF + 2))),
              NC2 = Math.ceil((yTopC - gEC) / 0.5);
            const roomC = X
              ? fa
                ? sm.s[X.i] - HLa - 2 - (sEndC + 6)
                : sEndC - 6 - (sm.s[X.i] + HLa + 2)
              : sm.s[ib] - sm.s[ia] - 12;
            const inw = NC2 * 0.9 < roomC,
              dirC = fa ? 1 : -1,
              s0C = inw ? sEndC + dirC * 6 : sEndC + dirC * (1 - NC2 * 0.9);
            let ok = NC2 > 2;
            for (let t = 0; ok && t <= NC2 * 0.9; t += 1.5) {
              const ss = s0C + dirC * t,
                ii = nearest(ss);
              for (const v of [HALF + 0.8, HALF + 2, HALF + 3.2])
                if (car(fr(ii)(ss - sm.s[ii], sgc * v))) {
                  ok = false;
                  break;
                }
            }
            if (ok)
              pick2 = {
                fromA: fa,
                sg: sgc,
                sEnd: sEndC,
                yTop: yTopC,
                N: NC2,
                dir: dirC,
                s0: s0C,
              };
          }
        const { sg, yTop, N, dir, s0 } = pick2 || {
            sg: 1,
            yTop: 0,
            N: 0,
            dir: 1,
            s0: 0,
          },
          gS = pick2 ? hAt(...fr(nearest(s0))(0, sg * (HALF + 2))) : 0;
        // no room for a straight flight: a switchback stair tower beside the platform, flights of eight steps zig-zagging up
        if (!pick2)
          for (const fa of [true, false])
            for (const sgc of [1, -1]) {
              if (W3.__towerDone === sp) break;
              const dirC = fa ? 1 : -1,
                sE = fa ? sm.s[ia] : sm.s[ib],
                Lnd = 1.8,
                Lf = 7.2,
                Ltot = Lf + 2 * Lnd,
                sA = sE + dirC * 2;
              if (
                X &&
                Math.abs(sA + (dirC * Ltot) / 2 - sm.s[X.i]) <
                  HLa + Ltot / 2 + 2
              )
                continue;
              const iT = nearest(sA + (dirC * Ltot) / 2),
                F2 = fr(iT),
                u0 = sA - sm.s[iT],
                U = (t) => u0 + dirC * t,
                V = (w) => sgc * (HALF + w);
              let ok = true;
              for (let t = 0; t <= Ltot && ok; t += 1.5)
                for (const w of [0.6, 3.5, 6.4])
                  if (car(F2(U(t), V(w)))) {
                    ok = false;
                    break;
                  }
              if (!ok) continue;
              W3.__towerDone = sp;
              const yTopT = py(iT),
                gT = Math.min(
                  hAt(...F2(U(0), V(3.5))),
                  hAt(...F2(U(Ltot), V(3.5))),
                ),
                nF = Math.max(1, Math.ceil((yTopT - gT) / 4)),
                rise = (yTopT - gT) / nF,
                dy = rise / 8;
              const lanes = [
                  [0.5, 3.3],
                  [3.7, 6.5],
                ],
                P4 = (t0, t1, w0, w1) => [
                  F2(U(t0), V(w0)),
                  F2(U(t1), V(w0)),
                  F2(U(t1), V(w1)),
                  F2(U(t0), V(w1)),
                ];
              for (let k = 0; k < nF; k++) {
                const lane = lanes[(nF - 1 - k) % 2],
                  fwd = (nF - 1 - k) % 2 === 0,
                  h0 = gT + k * rise; // the last flight runs on the inner lane, toward the platform
                for (let j = 0; j < 8; j++) {
                  const tA = fwd ? Lnd + j * 0.9 : Lnd + Lf - (j + 1) * 0.9,
                    tB = tA + 0.9,
                    yt = h0 + (j + 1) * dy,
                    poly = P4(tA, tB, lane[0], lane[1]);
                  flat("travRoof", poly, yt);
                  solid(poly, yt - 0.45, yt);
                  wall(
                    "marble",
                    fwd ? poly[0] : poly[1],
                    fwd ? poly[3] : poly[2],
                    yt - dy,
                    yt,
                    yt - dy,
                  );
                }
                const tL = fwd ? Lnd + Lf : 0,
                  landing = P4(tL, tL + Lnd, 0.5, 6.5),
                  hL = h0 + rise;
                flat("travRoof", landing, hL);
                solid(landing, hL - 0.45, hL);
              }
              {
                const st = (nF - 1) % 2 === 0,
                  tS = st ? 0 : Lnd + Lf,
                  base = P4(tS, tS + Lnd, 0.5, 6.5);
                flat("travRoof", base, gT + 0.05);
              }
              // the tower: brick walls with arched windows on three sides, open toward the platform, a tiled roof
              const yRoof = yTopT + 3.4,
                C4 = [
                  F2(U(-0.2), V(0.3)),
                  F2(U(Ltot + 0.2), V(0.3)),
                  F2(U(Ltot + 0.2), V(6.9)),
                  F2(U(-0.2), V(6.9)),
                ];
              wall("brickArch", C4[1], C4[2], gT - 0.5, yRoof, gT);
              wall("brickArch", C4[2], C4[3], gT - 0.5, yRoof, gT);
              wall("brickArch", C4[3], C4[0], gT - 0.5, yRoof, gT);
              wall("brickArch", C4[0], C4[1], yTopT + 0.1, yRoof, yTopT);
              flat("tile", C4, yRoof);
              box(
                "marble",
                F2,
                Math.min(U(-0.6), U(Ltot + 0.6)),
                Math.max(U(-0.6), U(Ltot + 0.6)),
                Math.min(V(0), V(7.3)),
                Math.max(V(0), V(7.3)),
                yRoof - 0.6,
                yRoof,
                "travRoof",
              );
              neonQuad(
                "neonT",
                F2(U(1), V(6.95)),
                F2(U(Ltot - 1), V(6.95)),
                yRoof - 2.2,
                yRoof - 1.9,
              );
            }
        if (N > 2)
          for (let j = 0; j < N; j++) {
            const sa = s0 + dir * j * 0.9,
              sb = sa + dir * 0.9,
              iA = nearest(sa),
              iB = nearest(sb),
              dy = (yTop - gS) / N,
              yt = gS + (j + 1) * dy;
            const pA = (u) => fr(iA)(sa - sm.s[iA], u),
              pB = (u) => fr(iB)(sb - sm.s[iB], u),
              v0 = sg * (HALF + 0.5),
              v1 = sg * (HALF + 3.5);
            const poly = [pA(v0), pA(v1), pB(v1), pB(v0)],
              gg = hAt(...pA(v1)) - 0.5;
            flat("travRoof", poly, yt);
            wall("marble", poly[0], poly[1], yt - dy, yt, yt - dy);
            const yb2 = j >= 12 ? gg + 5.3 : gg;
            if (yt - 0.8 > yb2)
              wall("brickP", poly[1], poly[2], yb2, yt - 0.8, yb2);
            if (j >= 12 && (j - 12) % 6 === 0) {
              const sc = Math.min(sa + dir * 6 * 0.9, s0 + dir * N * 0.9),
                iC = nearest(sc),
                q2 = fr(iC)(sc - sm.s[iC], v1);
              wall("arcR3", poly[1], q2, gg, gg + 5.3, gg);
            }
            wall(
              "marble",
              poly[1],
              poly[2],
              Math.max(gg, yt - 0.8),
              yt + 1.05,
              yt,
            );
            solid(poly, gg, yt);
          }
      }
    }
