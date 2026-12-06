  /* ----- Rome: level roads on slopes: retaining walls where the ground rises, terrace walls and balustrades where it falls ----- */
  if (ROME) {
    if (W3.exCtx && W3.cutQuads.length) {
      const c = W3.exCtx,
        k = W3.exK;
      c.fillStyle = "#000";
      c.beginPath();
      for (const q of W3.cutQuads) {
        c.moveTo(q[0][0] * k, q[0][1] * k);
        for (let j = 1; j < 4; j++) c.lineTo(q[j][0] * k, q[j][1] * k);
        c.closePath();
      }
      c.fill();
      W3.exTex.needsUpdate = true;
    }
    for (const r of W3.retain) {
      const up = (r.ga + r.gb) / 2 > (r.ya + r.yb) / 2;
      const Ya0 = Math.min(r.ya, r.ga) - (up ? 0.05 : 0.6),
        Yb0 = Math.min(r.yb, r.gb) - (up ? 0.05 : 0.6),
        Ya1 = Math.max(r.ya, r.ga) + (up ? 0.25 : 0.02),
        Yb1 = Math.max(r.yb, r.gb) + (up ? 0.25 : 0.02);
      quad(
        "W:ashlar",
        P3(r.a, Ya0),
        P3(r.b, Yb0),
        P3(r.b, Yb1),
        P3(r.a, Ya1),
        Z2,
        Z2,
        Z2,
        Z2,
      );
      quad(
        "W:ashlar",
        P3(r.b, Yb0),
        P3(r.a, Ya0),
        P3(r.a, Ya1),
        P3(r.b, Yb1),
        Z2,
        Z2,
        Z2,
        Z2,
      );
      if (!up && Math.min(r.ya - r.ga, r.yb - r.gb) > 1.2) {
        quad(
          "W:marble",
          P3(r.a, r.ya),
          P3(r.b, r.yb),
          P3(r.b, r.yb + 1.0),
          P3(r.a, r.ya + 1.0),
          Z2,
          Z2,
          Z2,
          Z2,
        );
        quad(
          "W:marble",
          P3(r.b, r.yb),
          P3(r.a, r.ya),
          P3(r.a, r.ya + 1.0),
          P3(r.b, r.yb + 1.0),
          Z2,
          Z2,
          Z2,
          Z2,
        );
      }
      if (up && Math.min(r.ga - r.ya, r.gb - r.yb) > 1.0) {
        const o = (q, d) => [q[0] + Math.sign(r.sg) * 0, q[1]];
        flat(
          "travRoof",
          [r.a, r.b, r.b, r.a].map(o),
          Math.max(r.ga, r.gb) + 0.25,
        );
      }
    }
  }
  /* ----- Rome: processional ways, grand stairways, aqueducts that carry water ----- */
  if (ROME)
    for (const o of W3.profiles) {
      const p = o.p,
        pr = o.pr,
        sm = pr.sm,
        K = KINDS[p.kind],
        F = (i) => (u, v) => [
          sm.x[i] + sm.ny[i] * u + sm.nx[i] * v,
          sm.y[i] - sm.nx[i] * u + sm.ny[i] * v,
        ];
      const near = (s) => {
        let lo = 0,
          hi = sm.n - 1;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (sm.s[m] <= s) lo = m;
          else hi = m;
        }
        return Math.abs(sm.s[lo] - s) <= Math.abs(sm.s[hi] - s) ? lo : hi;
      };
      const car = (q) =>
        M.carA[
          Math.min(ZN - 1, Math.max(0, (q[1] / ZC) | 0)) * ZN +
            Math.min(ZN - 1, Math.max(0, (q[0] / ZC) | 0))
        ] > 30;
      const nearMark = (q) => {
        for (const [m, sh] of markShapes)
          if (
            Math.hypot(q[0] - m.x, q[1] - m.y) <
              (MARKS[m.t] || MARKS.gate).r + 12 &&
            (pointInPoly(q[0], q[1], sh) || distToPoly(q[0], q[1], sh) < 6)
          )
            return true;
        return false;
      };
      if (p.kind === "triumph") {
        // giant porphyry columns with gilded globes, and statues on pedestals between them, along both pavements
        let k = 0;
        for (let s = 8; s < sm.len - 8; s += 13, k++) {
          const i = near(s);
          if (pr.e[i] > 0.3) continue;
          for (const sg of [-1, 1]) {
            const v = sg * (K.road / 2 + K.walk * 0.45),
              q = F(i)(s - sm.s[i], v);
            if (car(q) || nearMark(q)) continue;
            const y = pr.d[i] + 0.1,
              f = frame(q[0], q[1], Math.atan2(sm.ny[i], sm.nx[i]));
            if (k % 2 === 0) {
              IMP = true;
              column(f, 0, 0, y, y + 22, 1.05);
              IMP = false;
              domeAt(f, 0, 0, 1.5, y + 22.4, "goldR", "glazedGold");
              loft(
                [
                  ring(f, 0, 0, 1.5, 16, y + 22.4),
                  ring(f, 0, 0, 1.5, 16, y + 22.45),
                ],
                "goldR",
                "glazedGold",
                y + 22.4,
                true,
              );
            } else {
              solid(
                box("marble", f, -1.3, 1.3, -1.3, 1.3, y, y + 3.4, "travRoof"),
                y,
                y + 3.4,
              );
              box(
                "marble",
                f,
                -1.5,
                1.5,
                -1.5,
                1.5,
                y + 3.1,
                y + 3.5,
                "travRoof",
              );
              statue(
                f,
                0,
                0,
                y + 3.5,
                1.15,
                (k >> 1) % 3 === 0 ? "goldR" : "bronzeP",
              );
              brazier(f, 0, -2.2, y);
              brazier(f, 0, 2.2, y);
            }
          }
        }
      } else if (p.kind === "gstair") {
        // broad steps up the slope, a glowing cascade down the middle, balustrades, braziers on the landings, a basin at the foot
        const half = K.road / 2,
          ch = 1.3,
          run = 0.75;
        let prev = null,
          kk = 0;
        const lo = pr.d[0] <= pr.d[sm.n - 1] ? 0 : sm.n - 1;
        for (let s = 0; s + run <= sm.len; s += run, kk++) {
          const i = near(s),
            j = near(s + run),
            y = profileY(pr, s),
            u0 = s - sm.s[i],
            u1 = s + run - sm.s[j],
            A = (u, v) => F(i)(u0 + u, v),
            Bq = (v) => F(j)(u1, v);
          for (const [v0, v1] of [
            [-half, -ch - 0.3],
            [ch + 0.3, half],
          ]) {
            flat("travRoof", [A(0, v0), Bq(v0), Bq(v1), A(0, v1)], y + 0.05);
            if (prev !== null && Math.abs(y - prev) > 0.02)
              wall(
                "marble",
                A(0, v0),
                A(0, v1),
                Math.min(prev, y) + 0.05,
                Math.max(prev, y) + 0.05,
                Math.min(prev, y),
              );
          }
          const yN = profileY(pr, s + run);
          quad(
            "W:aquaFall",
            P3(A(0, -ch), y + 0.15),
            P3(A(0, ch), y + 0.15),
            P3(Bq(ch), yN + 0.15),
            P3(Bq(-ch), yN + 0.15),
            Z2,
            Z2,
            Z2,
            Z2,
          );
          flat(
            "aquaGlow",
            [A(0, -ch), A(0, ch), Bq(ch), Bq(-ch)],
            Math.min(y, yN) - 0.05,
          );
          for (const v of [-ch - 0.3, ch])
            wall("marble", A(0, v), Bq(v), y + 0.05, y + 0.6, y);
          if (kk % 4 === 0)
            for (const v of [-half, half - 0.25]) {
              wall(
                "marble",
                A(0, v),
                F(near(s + run * 4))(s + run * 4 - sm.s[near(s + run * 4)], v),
                y + 0.05,
                y + 1.05,
                y,
              );
            }
          if (kk % 14 === 7)
            for (const sg of [-1, 1])
              brazier(F(i), u0, sg * (half - 0.9), y + 0.05);
          prev = y;
        }
        const iL = lo,
          yL = pr.d[iL],
          fL = F(iL),
          dirL = iL === 0 ? -1 : 1;
        loft(
          [
            ring(fL, dirL * 4.5, 0, 4.2, 20, yL - 0.4),
            ring(fL, dirL * 4.5, 0, 4.2, 20, yL + 0.5),
          ],
          "marble",
          "travRoof",
          yL - 0.4,
          true,
        );
        flat(
          "aquaGlow",
          ring(fL, dirL * 4.5, 0, 3.8, 20, 0).map((q) => [q[0], q[2]]),
          yL + 0.52,
        );
      } else if (p.kind === "quay") {
        /* Embankment: the line is the top of the quay wall. The water side is found from the land; on the land side a paved cap
         at street level, a balustrade along the edge, the wall face down to a lower walk by the water with lamps and benches,
         a stair down every 140 m. */
        const mid = near(sm.len / 2),
          w = hAt(...F(mid)(0, 12)) < hAt(...F(mid)(0, -12)) ? 1 : -1,
          yW = WATER + 1.4;
        const yTa = [];
        for (let i = 0; i < sm.n; i++)
          yTa.push(Math.max(WATER + 3.2, hAt(...F(i)(0, -w * 12))));
        const yTs = yTa.map((_, i) => {
          let a = 0,
            c = 0;
          for (
            let k = Math.max(0, i - 3);
            k <= Math.min(sm.n - 1, i + 3);
            k++
          ) {
            a += yTa[k];
            c++;
          }
          return a / c;
        });
        const stairs = [];
        for (let s2 = 60; s2 < sm.len - 40; s2 += 140) stairs.push(s2);
        const inStair = (s2) => stairs.some((a) => s2 > a - 2 && s2 < a + 26);
        const Q = (P4) => (w > 0 ? P4 : P4.slice().reverse());
        for (let i = 0; i < sm.n - 1; i++) {
          const j = i + 1,
            Pp = (k, v) => F(k)(0, v),
            yT = (yTs[i] + yTs[j]) / 2;
          flat(
            "travRoof",
            Q([Pp(i, -w * 9), Pp(j, -w * 9), Pp(j, 0), Pp(i, 0)]),
            yT,
          );
          solid(
            Q([Pp(i, -w * 9), Pp(j, -w * 9), Pp(j, 0), Pp(i, 0)]),
            yT - 3,
            yT,
          );
          if (!inStair(sm.s[i])) {
            wall("marble", Pp(i, w * 0.05), Pp(j, w * 0.05), yT, yT + 1.0, yT);
            wall("marble", Pp(j, w * 0.25), Pp(i, w * 0.25), yT, yT + 1.0, yT);
            flat(
              "travRoof",
              Q([
                Pp(i, w * 0.05),
                Pp(j, w * 0.05),
                Pp(j, w * 0.25),
                Pp(i, w * 0.25),
              ]),
              yT + 1.0,
            );
          }
          for (const [a, b] of [
            [Pp(i, w * 0.3), Pp(j, w * 0.3)],
            [Pp(j, w * 0.3), Pp(i, w * 0.3)],
          ])
            wall("ashlar", a, b, yW, yT, yW);
          flat(
            "travRoof",
            Q([Pp(i, w * 0.3), Pp(j, w * 0.3), Pp(j, w * 6), Pp(i, w * 6)]),
            yW,
          );
          solid(
            Q([Pp(i, w * 0.3), Pp(j, w * 0.3), Pp(j, w * 6), Pp(i, w * 6)]),
            WATER - 3,
            yW,
          );
          for (const [a, b] of [
            [Pp(i, w * 6), Pp(j, w * 6)],
            [Pp(j, w * 6), Pp(i, w * 6)],
          ])
            wall("ashlar", a, b, WATER - 1.5, yW, WATER - 1.5);
          neonQuad(
            "neonC",
            Pp(i, w * 6.04),
            Pp(j, w * 6.04),
            yW - 0.4,
            yW - 0.15,
          );
          neonQuad(
            "neonC",
            Pp(j, w * 6.04),
            Pp(i, w * 6.04),
            yW - 0.4,
            yW - 0.15,
          );
        }
        for (let s2 = 12; s2 < sm.len - 6; s2 += 24) {
          if (inStair(s2)) continue;
          const i = near(s2),
            f = frame(
              ...F(i)(s2 - sm.s[i], 0),
              Math.atan2(-sm.nx[i], sm.ny[i]),
            );
          box(
            "bronzeP",
            f,
            -0.1,
            0.1,
            w * 1.1 - 0.1,
            w * 1.1 + 0.1,
            yW,
            yW + 3.6,
            "bronzeR",
          );
          box(
            "aquaFall",
            f,
            -0.25,
            0.25,
            w * 1.1 - 0.25,
            w * 1.1 + 0.25,
            yW + 3.6,
            yW + 4.1,
            "aquaGlow",
          );
          box(
            "marble",
            f,
            4,
            6,
            w * 1.0 - 0.3,
            w * 1.0 + 0.3,
            yW,
            yW + 0.45,
            "travRoof",
          );
        }
        for (const a of stairs) {
          const i = near(a),
            yT = yTs[i],
            f = frame(...F(i)(a - sm.s[i], 0), Math.atan2(-sm.nx[i], sm.ny[i])),
            n = Math.ceil((yT - yW) / 0.3),
            run = 0.6;
          for (let k = 0; k < n; k++) {
            const y1 = yT - (k * (yT - yW)) / n,
              v0 = Math.min(w * 0.35, w * 2.7),
              v1 = Math.max(w * 0.35, w * 2.7);
            solid(
              box(
                "marble",
                f,
                k * run,
                (k + 1) * run + 0.02,
                v0,
                v1,
                yW - 0.2,
                y1,
                "travRoof",
              ),
              yW - 0.2,
              y1,
            );
          }
          box(
            "marble",
            f,
            -0.3,
            n * run,
            w > 0 ? 2.7 : -2.95,
            w > 0 ? 2.95 : -2.7,
            yW,
            yT + 1.0,
            "travRoof",
          );
        }
      } else if (p.kind === "rail" && p.water) {
        // a trough along the outside of the deck, glowing at night; waterfalls through every fourth arch, and into the river
        for (let i = 0; i < sm.n - 1; i++) {
          if (pr.e[i] < 2 || pr.e[i + 1] < 2) continue;
          const j = i + 1,
            d0 = pr.d[i] - 0.5,
            d1 = pr.d[j] - 0.5;
          const P = (k, v) => F(k)(0, v);
          const ym = (d0 + d1) / 2;
          for (const sg of [-1, 1]) {
            const w0 = sg * 4.7,
              w1 = sg * 6.3,
              o0 = sg > 0 ? [P(i, w1), P(j, w1)] : [P(j, w1), P(i, w1)],
              o1 = sg > 0 ? [P(j, w0), P(i, w0)] : [P(i, w0), P(j, w0)];
            flat(
              "aquaGlow",
              sg > 0
                ? [P(i, w0), P(j, w0), P(j, w1), P(i, w1)]
                : [P(i, w1), P(j, w1), P(j, w0), P(i, w0)],
              ym,
            );
            wall("marble", o0[0], o0[1], ym - 1.3, ym + 0.8, d0);
            wall("marble", o1[0], o1[1], ym - 1.3, ym + 0.5, d0);
            if (i % 3 === 0) {
              const q = F(i)(0, (w0 + w1) / 2),
                fq = frame(q[0], q[1], Math.atan2(sm.ny[i], sm.nx[i]));
              box(
                "marble",
                fq,
                -0.4,
                0.4,
                -0.8,
                0.8,
                ym - 2.6,
                ym - 1.3,
                "travRoof",
              );
            }
          }
        }
        // a curtain of water through the arches: every arch over the river, every second one over land
        let k = 0;
        for (const a of W3.archFalls) {
          if (a.id !== p.id) continue;
          const wet = a.g < WATER;
          if (!wet && k++ % 2) continue;
          const ys = a.yc - a.r,
            hw = a.r * 0.62,
            top = ys + Math.sqrt(a.r * a.r - hw * hw) - 0.15,
            g0 = wet ? WATER - 0.1 : a.g + 0.05;
          for (const [off, sc] of [
            [0, 1],
            [0.35, 0.8],
            [-0.35, 0.8],
          ]) {
            const ox = -a.ez * off,
              oz = a.ex * off,
              L = [a.x - a.ex * hw * sc + ox, a.z - a.ez * hw * sc + oz],
              Rr = [a.x + a.ex * hw * sc + ox, a.z + a.ez * hw * sc + oz];
            quad(
              "W:aquaFall",
              P3(L, top),
              P3(Rr, top),
              P3(Rr, g0),
              P3(L, g0),
              Z2,
              Z2,
              Z2,
              Z2,
            );
          }
          const fq = frame(a.x, a.z, Math.atan2(a.ez, a.ex));
          if (wet)
            box(
              "aquaFall",
              fq,
              -hw * 1.3,
              hw * 1.3,
              -2.2,
              2.2,
              g0,
              g0 + 0.4,
              "aquaGlow",
            );
          else {
            box(
              "marble",
              fq,
              -hw - 0.9,
              hw + 0.9,
              -2.6,
              2.6,
              g0,
              g0 + 0.8,
              "travRoof",
            );
            flat(
              "aquaGlow",
              [
                fq(-hw - 0.4, -2.1),
                fq(hw + 0.4, -2.1),
                fq(hw + 0.4, 2.1),
                fq(-hw - 0.4, 2.1),
              ],
              g0 + 0.7,
            );
          }
        }
      }
    }
