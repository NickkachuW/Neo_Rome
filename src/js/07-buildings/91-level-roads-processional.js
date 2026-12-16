  /* ----- Rome: level roads on slopes: retaining walls where the ground rises, terrace walls and balustrades where it falls ----- */
  if (ROME && REST) {
    /* What lies just outside a level road: another level road (its height), or else the ground. A wall at the side of a
       cut goes from the road to that surface, so where two level roads meet at different heights the step between them
       is closed, and no wall stands up to the height of ground that a neighbouring road has dug away. */
    const surfOut = (q, p) => {
      const l = W3.levelGrid.get(((q[0] / 12) | 0) * 1024 + ((q[1] / 12) | 0));
      let best = null,
        bd = Infinity;
      if (l)
        for (const o of l) {
          if (o.p === p) continue;
          const d2 = (o.x - q[0]) ** 2 + (o.z - q[1]) ** 2;
          if (d2 < o.r * o.r && d2 < bd) {
            bd = d2;
            best = o;
          }
        }
      return best ? { y: best.y, road: true } : { y: hAt(q[0], q[1]), road: false };
    };
    const onRoad = (x, z) =>
      x < 0 ||
      z < 0 ||
      x >= WORLD ||
      z >= WORLD ||
      M.roadA[Math.min(ZN - 1, (z / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0)] > 128;
    const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    // stone with courses: uv in metres / 2.6 gives blocks of about 0.8 by 0.33 m
    const stoneQuad = (A, B, ya0, yb0, ya1, yb1) => {
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2.6;
      for (const [P, Q, y0, y1, y2, y3, u0, u1] of [
        [A, B, ya0, yb0, yb1, ya1, 0, L],
        [B, A, yb0, ya0, ya1, yb1, L, 0]
      ])
        quad(
          'W:blockStone',
          P3(P, y0),
          P3(Q, y1),
          P3(Q, y2),
          P3(P, y3),
          [u0, y0 / 2.6],
          [u1, y1 / 2.6],
          [u1, y2 / 2.6],
          [u0, y3 / 2.6]
        );
    };
    if (W3.exCtx && W3.cutQuads.length) {
      const c = W3.exCtx,
        k = W3.exK,
        halves = [];
      /* Each half of a cut quad (centre line to one edge) is dug out only where the ground there rises above the road.
         Where the road runs on a fill the ground stays: the road lies on top of it and the wall at its side closes the
         bank. (Dug away under a fill, the mask's 0.8 m pixels left holes in the low ground at the foot of the bank,
         with the sky seen through them.) */
      for (const q of W3.cutQuads) {
        const m0 = lerpP(q[0], q[3], 0.5),
          m1 = lerpP(q[1], q[2], 0.5);
        for (const [e0, e1] of [
          [q[0], q[1]],
          [q[3], q[2]]
        ]) {
          let rise = -Infinity;
          for (const t of [0, 0.5, 1])
            for (const f of [0.25, 0.5, 0.75, 1]) {
              const P = lerpP(lerpP(m0, e0, f), lerpP(m1, e1, f), t);
              rise = Math.max(rise, hAt(P[0], P[1]) - lerp(q[8], q[9], t));
            }
          if (rise > 0.04) halves.push([m0, m1, e1, e0, q[4], q[5], q[6], q[7]]);
        }
      }
      // filled a few dozen at a time: one path of thousands of overlapping quads takes minutes to fill
      c.fillStyle = '#000';
      for (let i0 = 0; i0 < halves.length; i0 += 48) {
        c.beginPath();
        for (const h of halves.slice(i0, i0 + 48)) {
          c.moveTo(h[0][0] * k, h[0][1] * k);
          for (let j = 1; j < 4; j++) c.lineTo(h[j][0] * k, h[j][1] * k);
          c.closePath();
        }
        c.fill();
      }
      W3.exTex.needsUpdate = true;
      /* under every dug half, a floor just below the road: where the road's own surfaces leave a gap at the edge of the
         cut (the mask's edge is ragged at 0.8 m a pixel), the eye finds stone, not the sky through the ground. It reaches
         1 m past the cut only where the ground there is higher still, so it never lies over anything lower; its height
         is the quad's [4], [5], which roads.js (lowerCutFloors) lowers under any lower carriageway the cut crosses. */
      for (const h of halves) {
        const [m0, m1, e1, e0, y0, y1, tot] = h,
          wide = (q, y) => hAt(q[0], q[1]) > y + 0.1,
          ext = (tot + 1.2) / (tot + 0.2),
          o0 = lerpP(m0, e0, ext),
          o1 = lerpP(m1, e1, ext),
          w = wide(o0, y0) && wide(o1, y1),
          A = w ? o0 : e0,
          B = w ? o1 : e1;
        quad('R:travRoof', P3(m0, y0 - 0.12), P3(m1, y1 - 0.12), P3(B, y1 - 0.12), P3(A, y0 - 0.12), Z2, Z2, Z2, Z2);
        quad('R:travRoof', P3(A, y0 - 0.12), P3(B, y1 - 0.12), P3(m1, y1 - 0.12), P3(m0, y0 - 0.12), Z2, Z2, Z2, Z2);
      }
    }
    /* the sides (and open ends) of level roads: wherever the surface outside stands higher or lower than the road, a
       stone wall closes the step. Against the ground: a retaining wall with a coping where the ground rises, a terrace
       wall (with a balustrade when the drop is deep) where it falls. Against another level road: a plain step. */
    for (const r of W3.retain) {
      const A = surfOut(r.oa, r.p),
        B = surfOut(r.ob, r.p),
        ga = A.y,
        gb = B.y,
        road = A.road || B.road,
        // two level roads: their pavements lie 0.14 to 0.3 m over their heights, so a smaller step closes itself
        tol = road ? 0.12 : 0.06;
      if (Math.abs(ga - r.ya) < tol && Math.abs(gb - r.yb) < tol) continue;
      const up = (ga + gb) / 2 > (r.ya + r.yb) / 2,
        open = !road && !onRoad(...r.fa) && !onRoad(...r.fb),
        Ya0 = Math.min(r.ya, ga) - (up ? 0.05 : 0.6),
        Yb0 = Math.min(r.yb, gb) - (up ? 0.05 : 0.6),
        // against a higher road the step stops under its paving (at a grazing angle any more shows as a line on it)
        top = up ? (road ? 0.1 : 0.25) : 0.02,
        Ya1 = Math.max(r.ya, ga) + top,
        Yb1 = Math.max(r.yb, gb) + top;
      stoneQuad(r.a, r.b, Ya0, Yb0, Ya1, Yb1);
      if (up && !road) {
        // the coping: a band of travertine over the top of the wall and on over the ragged edge of the cut
        const t = 0.6 / Math.hypot(r.oa[0] - r.a[0], r.oa[1] - r.a[1]),
          Ao = lerpP(r.a, r.oa, t),
          Bo = lerpP(r.b, r.ob, t),
          Ai = lerpP(r.a, r.oa, -0.15 * t),
          Bi = lerpP(r.b, r.ob, -0.15 * t);
        quad('R:travRoof', P3(Ai, Ya1), P3(Bi, Yb1), P3(Bo, Yb1), P3(Ao, Ya1), Z2, Z2, Z2, Z2);
        quad('R:travRoof', P3(Ao, Ya1), P3(Bo, Yb1), P3(Bi, Yb1), P3(Ai, Ya1), Z2, Z2, Z2, Z2);
        stoneQuad(Ai, Bi, Ya1 - 0.12, Yb1 - 0.12, Ya1, Yb1);
      }
      if (!up && open && !r.end && Math.min(r.ya - ga, r.yb - gb) > 1.2) {
        quad('W:marble', P3(r.a, r.ya), P3(r.b, r.yb), P3(r.b, r.yb + 1.0), P3(r.a, r.ya + 1.0), Z2, Z2, Z2, Z2);
        quad('W:marble', P3(r.b, r.yb), P3(r.a, r.ya), P3(r.a, r.ya + 1.0), P3(r.b, r.yb + 1.0), Z2, Z2, Z2, Z2);
      }
    }
  }
  /* ----- Rome: processional ways, grand stairways, aqueducts that carry water ----- */
  if (ROME && REST)
    for (const o of W3.profiles) {
      const p = o.p,
        pr = o.pr,
        sm = pr.sm,
        K = KINDS[p.kind],
        F = i => (u, v) => [sm.x[i] + sm.ny[i] * u + sm.nx[i] * v, sm.y[i] - sm.nx[i] * u + sm.ny[i] * v];
      const near = s => {
        let lo = 0,
          hi = sm.n - 1;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (sm.s[m] <= s) lo = m;
          else hi = m;
        }
        return Math.abs(sm.s[lo] - s) <= Math.abs(sm.s[hi] - s) ? lo : hi;
      };
      const car = q =>
        M.carA[Math.min(ZN - 1, Math.max(0, (q[1] / ZC) | 0)) * ZN + Math.min(ZN - 1, Math.max(0, (q[0] / ZC) | 0))] >
        30;
      const nearMark = q => {
        for (const [m, sh] of markShapes)
          if (
            Math.hypot(q[0] - m.x, q[1] - m.y) < (MARKS[m.t] || MARKS.gate).r + 12 &&
            (pointInPoly(q[0], q[1], sh) || distToPoly(q[0], q[1], sh) < 6)
          )
            return true;
        return false;
      };
      /* Steps on steep roads (Nicolas, 16 Dec 2026). A street, alley or walkway on the ground is stepped wherever it climbs
         between 12 % and 45 %: low, deep steps (1.5 m treads) across its full width, with a smooth strip left down the
         middle for carts. Each tread lies at the height of its uphill edge, over the road's own ramp. Level places at
         junctions have no slope, so they stay plain. From 25 to 45 % the steps zigzag (zig, below). Lift towers above 45 % are
         still to come. */
      if ((p.kind === 'street' || p.kind === 'alley' || p.kind === 'foot') && p.level === 'ground') {
        const half = K.road / 2 + (K.walk || 0),
          run = 1.5,
          strip = 0.45;
        const tread = s => {
          const y0 = profileY(pr, s),
            y1 = profileY(pr, s + run),
            g = Math.abs(y1 - y0) / run;
          if (g < 0.12 || g > 0.45) return;
          const i = near(s),
            j = near(s + run),
            u0 = s - sm.s[i],
            u1 = s + run - sm.s[j],
            A = v => F(i)(u0, v),
            B = v => F(j)(u1, v),
            top = Math.max(y0, y1) + 0.04,
            low = Math.min(y0, y1),
            E = y1 >= y0 ? A : B; // the downhill edge, where the riser stands
          for (const [v0, v1] of [
            [-half, -strip],
            [strip, half]
          ]) {
            flat('travRoof', [A(v0), B(v0), B(v1), A(v1)], top);
            wall('marble', E(v0), E(v1), low, top, low);
            wall('marble', E(v1), E(v0), low, top, low);
          }
        };
        /* Zigzag steps, 25 to 45 %: the road is taken in bays 4.5 m long. In each bay one half of the width is a flight
           of six steps and the other half a terrace at the bay's upper height, on a retaining wall; the sides swap from
           bay to bay, so the way up crosses from side to side. The terraces are solid, so you are walked round them. */
        const BAY = 4.5,
          zig = (s, y0, y1, sd) => {
            const i = near(s),
              j = near(s + BAY),
              u0 = s - sm.s[i],
              u1 = s + BAY - sm.s[j],
              A = v => F(i)(u0, v),
              B = v => F(j)(u1, v),
              up = y1 >= y0,
              low = Math.min(y0, y1),
              high = Math.max(y0, y1) + 0.04,
              v0 = sd > 0 ? 0 : -half,
              v1 = sd > 0 ? half : 0,
              w0 = sd > 0 ? -half : 0,
              w1 = sd > 0 ? 0 : half,
              T = [A(w0), B(w0), B(w1), A(w1)],
              D = up ? A : B;
            flat('travRoof', T, high);
            solid(T, low - 0.6, high);
            for (const [a, b] of [
              [D(w0), D(w1)],
              [D(w1), D(w0)],
              [A(0), B(0)],
              [B(0), A(0)]
            ])
              wall('marble', a, b, low, high, low);
            for (let k = 0; k < 6; k++) {
              const mix = (v, t) => [A(v)[0] + (B(v)[0] - A(v)[0]) * t, A(v)[1] + (B(v)[1] - A(v)[1]) * t],
                P0 = v => mix(v, k / 6),
                P1 = v => mix(v, (k + 1) / 6),
                yt = up ? low + ((high - low) * (k + 1)) / 6 : high - ((high - low) * k) / 6,
                yr = yt - (high - low) / 6,
                R = up ? P0 : P1;
              flat('travRoof', [P0(v0), P1(v0), P1(v1), P0(v1)], yt);
              wall('marble', R(v0), R(v1), yr, yt, yr);
              wall('marble', R(v1), R(v0), yr, yt, yr);
            }
          };
        let bay = 0;
        for (let s = 0; s + BAY <= sm.len; s += BAY) {
          const y0 = profileY(pr, s),
            y1 = profileY(pr, s + BAY),
            gb = Math.abs(y1 - y0) / BAY;
          if (gb >= 0.25 && gb <= 0.45) zig(s, y0, y1, bay++ % 2 ? 1 : -1);
          else for (let k = 0; k < 3; k++) tread(s + k * run);
        }
      }
      if (p.kind === 'triumph') {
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
              domeAt(f, 0, 0, 1.5, y + 22.4, 'goldR', 'glazedGold');
              loft(
                [ring(f, 0, 0, 1.5, 16, y + 22.4), ring(f, 0, 0, 1.5, 16, y + 22.45)],
                'goldR',
                'glazedGold',
                y + 22.4,
                true
              );
            } else {
              solid(box('marble', f, -1.3, 1.3, -1.3, 1.3, y, y + 3.4, 'travRoof'), y, y + 3.4);
              box('marble', f, -1.5, 1.5, -1.5, 1.5, y + 3.1, y + 3.5, 'travRoof');
              statue(f, 0, 0, y + 3.5, 1.15, (k >> 1) % 3 === 0 ? 'goldR' : 'bronzeP');
              brazier(f, 0, -2.2, y);
              brazier(f, 0, 2.2, y);
            }
          }
        }
      } else if (p.kind === 'gstair') {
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
            Bq = v => F(j)(u1, v);
          for (const [v0, v1] of [
            [-half, -ch - 0.3],
            [ch + 0.3, half]
          ]) {
            flat('travRoof', [A(0, v0), Bq(v0), Bq(v1), A(0, v1)], y + 0.05);
            if (prev !== null && Math.abs(y - prev) > 0.02)
              wall('marble', A(0, v0), A(0, v1), Math.min(prev, y) + 0.05, Math.max(prev, y) + 0.05, Math.min(prev, y));
          }
          const yN = profileY(pr, s + run);
          quad(
            'W:aquaFall',
            P3(A(0, -ch), y + 0.15),
            P3(A(0, ch), y + 0.15),
            P3(Bq(ch), yN + 0.15),
            P3(Bq(-ch), yN + 0.15),
            Z2,
            Z2,
            Z2,
            Z2
          );
          flat('aquaGlow', [A(0, -ch), A(0, ch), Bq(ch), Bq(-ch)], Math.min(y, yN) - 0.05);
          for (const v of [-ch - 0.3, ch]) wall('marble', A(0, v), Bq(v), y + 0.05, y + 0.6, y);
          if (kk % 4 === 0)
            for (const v of [-half, half - 0.25]) {
              wall(
                'marble',
                A(0, v),
                F(near(s + run * 4))(s + run * 4 - sm.s[near(s + run * 4)], v),
                y + 0.05,
                y + 1.05,
                y
              );
            }
          if (kk % 14 === 7) for (const sg of [-1, 1]) brazier(F(i), u0, sg * (half - 0.9), y + 0.05);
          prev = y;
        }
        const iL = lo,
          yL = pr.d[iL],
          fL = F(iL),
          dirL = iL === 0 ? -1 : 1;
        loft(
          [ring(fL, dirL * 4.5, 0, 4.2, 20, yL - 0.4), ring(fL, dirL * 4.5, 0, 4.2, 20, yL + 0.5)],
          'marble',
          'travRoof',
          yL - 0.4,
          true
        );
        flat(
          'aquaGlow',
          ring(fL, dirL * 4.5, 0, 3.8, 20, 0).map(q => [q[0], q[2]]),
          yL + 0.52
        );
      } else if (p.kind === 'quay') {
        /* Embankment: the line is the top of the quay wall. The water side is found from the land; on the land side a paved cap
         at street level, a balustrade along the edge, the wall face down to a lower walk by the water with lamps and benches,
         a stair down every 140 m. */
        const mid = near(sm.len / 2),
          w = hAt(...F(mid)(0, 12)) < hAt(...F(mid)(0, -12)) ? 1 : -1,
          yW = WATER + 1.4;
        const yTa = [];
        for (let i = 0; i < sm.n; i++) yTa.push(Math.max(WATER + 3.2, hAt(...F(i)(0, -w * 12))));
        const yTs = yTa.map((_, i) => {
          let a = 0,
            c = 0;
          for (let k = Math.max(0, i - 3); k <= Math.min(sm.n - 1, i + 3); k++) {
            a += yTa[k];
            c++;
          }
          return a / c;
        });
        const stairs = [];
        for (let s2 = 60; s2 < sm.len - 40; s2 += 140) stairs.push(s2);
        const inStair = s2 => stairs.some(a => s2 > a - 2 && s2 < a + 26);
        const Q = P4 => (w > 0 ? P4 : P4.slice().reverse());
        for (let i = 0; i < sm.n - 1; i++) {
          const j = i + 1,
            Pp = (k, v) => F(k)(0, v),
            yT = (yTs[i] + yTs[j]) / 2;
          flat('travRoof', Q([Pp(i, -w * 9), Pp(j, -w * 9), Pp(j, 0), Pp(i, 0)]), yT);
          solid(Q([Pp(i, -w * 9), Pp(j, -w * 9), Pp(j, 0), Pp(i, 0)]), yT - 3, yT);
          if (!inStair(sm.s[i])) {
            wall('marble', Pp(i, w * 0.05), Pp(j, w * 0.05), yT, yT + 1.0, yT);
            wall('marble', Pp(j, w * 0.25), Pp(i, w * 0.25), yT, yT + 1.0, yT);
            flat('travRoof', Q([Pp(i, w * 0.05), Pp(j, w * 0.05), Pp(j, w * 0.25), Pp(i, w * 0.25)]), yT + 1.0);
          }
          for (const [a, b] of [
            [Pp(i, w * 0.3), Pp(j, w * 0.3)],
            [Pp(j, w * 0.3), Pp(i, w * 0.3)]
          ])
            wall('ashlar', a, b, yW, yT, yW);
          flat('travRoof', Q([Pp(i, w * 0.3), Pp(j, w * 0.3), Pp(j, w * 6), Pp(i, w * 6)]), yW);
          solid(Q([Pp(i, w * 0.3), Pp(j, w * 0.3), Pp(j, w * 6), Pp(i, w * 6)]), WATER - 3, yW);
          for (const [a, b] of [
            [Pp(i, w * 6), Pp(j, w * 6)],
            [Pp(j, w * 6), Pp(i, w * 6)]
          ])
            wall('ashlar', a, b, WATER - 1.5, yW, WATER - 1.5);
          neonQuad('neonC', Pp(i, w * 6.04), Pp(j, w * 6.04), yW - 0.4, yW - 0.15);
          neonQuad('neonC', Pp(j, w * 6.04), Pp(i, w * 6.04), yW - 0.4, yW - 0.15);
        }
        for (let s2 = 12; s2 < sm.len - 6; s2 += 24) {
          if (inStair(s2)) continue;
          const i = near(s2),
            f = frame(...F(i)(s2 - sm.s[i], 0), Math.atan2(-sm.nx[i], sm.ny[i]));
          box('bronzeP', f, -0.1, 0.1, w * 1.1 - 0.1, w * 1.1 + 0.1, yW, yW + 3.6, 'bronzeR');
          box('aquaFall', f, -0.25, 0.25, w * 1.1 - 0.25, w * 1.1 + 0.25, yW + 3.6, yW + 4.1, 'aquaGlow');
          box('marble', f, 4, 6, w * 1.0 - 0.3, w * 1.0 + 0.3, yW, yW + 0.45, 'travRoof');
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
            solid(box('marble', f, k * run, (k + 1) * run + 0.02, v0, v1, yW - 0.2, y1, 'travRoof'), yW - 0.2, y1);
          }
          box('marble', f, -0.3, n * run, w > 0 ? 2.7 : -2.95, w > 0 ? 2.95 : -2.7, yW, yT + 1.0, 'travRoof');
        }
      } else if (p.kind === 'rail' && p.water) {
        /* The specus: a stone channel along each side of the deck, placed from the rail's half width so it follows the
           deck: a base slab on stepped corbels, ashlar walls with a coping, dark water with moss at the waterline,
           stretches covered with slabs, now and then a bronze sluice; lime and damp streaks run down the channel's
           outer face and the arcade below, where it has leaked for centuries. */
        const hw = K.road / 2,
          dwA = hw + 0.6,
          wi = hw + 1.7,
          wo = hw + 3.3,
          T = 0.35,
          kS = 'W:specus';
        for (let i = 0; i < sm.n - 1; i++) {
          if (pr.e[i] < 2 || pr.e[i + 1] < 2) continue;
          const j = i + 1,
            d0 = pr.d[i] - 0.5,
            d1 = pr.d[j] - 0.5,
            s0 = sm.s[i],
            s1 = sm.s[j],
            P = (k, v, y) => P3(F(k)(0, v), y),
            yi = (d0 + d1) / 2;
          for (const sg of [-1, 1]) {
            const W = v => sg * v,
              out = [sm.nx[i] * sg, 0, sm.ny[i] * sg],
              inn = [-out[0], 0, -out[2]],
              face = (key, v, ya, yb, dir, vs) =>
                oquad(key, P(i, W(v), d0 + ya), P(j, W(v), d1 + ya), P(j, W(v), d1 + yb), P(i, W(v), d0 + yb), dir, [
                  [s0 / (vs || 1), ya],
                  [s1 / (vs || 1), ya],
                  [s1 / (vs || 1), yb],
                  [s0 / (vs || 1), yb]
                ]),
              top = (key, v0, v1, y, dir) =>
                oquad(
                  key,
                  P(i, W(v0), d0 + y),
                  P(j, W(v0), d1 + y),
                  P(j, W(v1), d1 + y),
                  P(i, W(v1), d0 + y),
                  dir || [0, 1, 0],
                  [
                    [s0, v0],
                    [s1, v0],
                    [s1, v1],
                    [s0, v1]
                  ]
                );
            // base slab (y relative to the water line d - 0.5): -1.4 to -1.0, from the deck edge to the outer wall
            top(kS, dwA, wo + T, -1.4, [0, -1, 0]);
            face(kS, wo + T, -1.4, 0.7, out);
            // inner wall wi - T .. wi, top at +0.5; outer wall wo .. wo + T, top at +0.7; copings
            face(kS, wi - T, -1.0, 0.5, inn);
            face(kS, wi, -1.0, 0.5, out);
            face(kS, wo, -1.0, 0.7, inn);
            top(kS, wi - T - 0.06, wi + 0.06, 0.5);
            top(kS, wo - 0.06, wo + T + 0.06, 0.7);
            face(kS, wo + T + 0.06, 0.55, 0.7, out);
            // the water, and moss along the waterline on both walls
            top('R:aqWater', wi, wo, -0.15);
            face('W:moss', wi + 0.01, -0.15, 0.2, out);
            face('W:moss', wo - 0.01, -0.15, 0.25, inn);
            if (hash2(s0 * 0.7, sg * 3.1) > 0.55) top('R:moss', wo - 0.06, wo + T + 0.06, 0.71);
            // lime and damp streaks down the channel's outer face and the arcade face under it
            const st = (v, ya, yb, dir) =>
              oquad(
                'W:streak',
                P(i, W(v), d0 + ya),
                P(j, W(v), d1 + ya),
                P(j, W(v), d1 + yb),
                P(i, W(v), d0 + yb),
                dir,
                [
                  [s0 / 8, 0],
                  [s1 / 8, 0],
                  [s1 / 8, 1],
                  [s0 / 8, 1]
                ]
              );
            st(wo + T + 0.07, -1.4, 0.55, out);
            // cover slabs over six metres in every thirty
            if ((s0 + (sg > 0 ? 0 : 15)) % 30 < 6) {
              top(kS, wi - T, wo + T, 0.92);
              top(kS, wi - T, wo + T, 0.7, [0, -1, 0]);
              face(kS, wo + T + 0.02, 0.7, 0.92, out);
            }
          }
          // stepped stone corbels under the slab, every third metre or so
          if (i % 2 === 0)
            for (const sg of [-1, 1]) {
              const q = F(i)(0, sg * (dwA + wo + T) * 0.5),
                fq = frame(q[0], q[1], Math.atan2(sm.ny[i], sm.nx[i])),
                half = (wo + T - dwA) / 2;
              box('specus', fq, -half + 0.0, half, -0.35, 0.35, yi - 1.95, yi - 1.4, null);
              box(
                'specus',
                fq,
                -half + (sg > 0 ? 0 : 0.6),
                half - (sg > 0 ? 0.6 : 0),
                -0.3,
                0.3,
                yi - 2.55,
                yi - 1.95,
                null
              );
              box(
                'specus',
                fq,
                -half + (sg > 0 ? 0 : 1.2),
                half - (sg > 0 ? 1.2 : 0),
                -0.25,
                0.25,
                yi - 3.05,
                yi - 2.55,
                null
              );
            }
          // a bronze sluice across the channel every 150 m: two posts, a lintel, a gate, a hand wheel on a screw
          if (Math.floor(sm.s[i] / 150) !== Math.floor(sm.s[j] / 150))
            for (const sg of [-1, 1]) {
              const q = F(i)(0, sg * (wi + wo) * 0.5),
                fq = frame(q[0], q[1], Math.atan2(sm.ny[i], sm.nx[i])),
                hv = (wo - wi) / 2 + 0.15;
              for (const u of [-hv, hv]) box('bronzeP', fq, u - 0.1, u + 0.1, -0.1, 0.1, yi - 1.0, yi + 1.7, 'bronzeR');
              box('bronzeP', fq, -hv - 0.12, hv + 0.12, -0.12, 0.12, yi + 1.55, yi + 1.75, 'bronzeR');
              box('bronzeP', fq, -hv + 0.1, hv - 0.1, -0.04, 0.04, yi - 0.9, yi + 0.7, 'bronzeR');
              box('bronzeP', fq, -0.02, 0.02, -0.02, 0.02, yi + 1.75, yi + 2.15, null);
              box('redPlain', fq, -0.34, 0.34, -0.03, 0.03, yi + 2.1, yi + 2.18, null);
              box('redPlain', fq, -0.04, 0.04, -0.03, 0.03, yi + 1.8, yi + 2.48, null);
            }
        }
        // streaks down the arcade: on the spandrel over each arch and down the pier beside it, on both faces
        for (const a of W3.archFalls) {
          if (a.id !== p.id) continue;
          const yD = a.yc + 1.8,
            u0 = (a.x * 0.37 + a.z * 0.11) % 1;
          for (const sg of [-1, 1]) {
            const nx = -a.ez * sg,
              nz = a.ex * sg,
              off = (K.road / 2 + 0.6) * 0.92 + 0.04,
              Pf = (t, y) => [a.x + a.ex * t + nx * off, y, a.z + a.ez * t + nz * off],
              sq = (t0, t1, ya, yb, us) =>
                oquad(
                  'W:streak',
                  Pf(t0, ya),
                  Pf(t1, ya),
                  Pf(t1, yb),
                  Pf(t0, yb),
                  [nx, 0, nz],
                  [
                    [us, 0],
                    [us + (t1 - t0) / 8, 0],
                    [us + (t1 - t0) / 8, 1],
                    [us, 1]
                  ]
                );
            sq(-a.r * 0.9, a.r * 0.9, a.yc + 0.15, yD, u0);
            const pc = a.r * 1.25,
              yb = Math.max(a.g, yD - 11);
            sq(pc - 0.8, pc + 0.8, yb, yD, (u0 + 0.5) % 1);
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
            [-0.35, 0.8]
          ]) {
            const ox = -a.ez * off,
              oz = a.ex * off,
              L = [a.x - a.ex * hw * sc + ox, a.z - a.ez * hw * sc + oz],
              Rr = [a.x + a.ex * hw * sc + ox, a.z + a.ez * hw * sc + oz];
            quad('W:aqFall', P3(L, top), P3(Rr, top), P3(Rr, g0), P3(L, g0), Z2, Z2, Z2, Z2);
          }
          const fq = frame(a.x, a.z, Math.atan2(a.ez, a.ex));
          if (wet) box('aqFall', fq, -hw * 1.3, hw * 1.3, -2.2, 2.2, g0, g0 + 0.4, 'aqWater');
          else {
            box('marble', fq, -hw - 0.9, hw + 0.9, -2.6, 2.6, g0, g0 + 0.8, 'travRoof');
            flat('aqWater', [fq(-hw - 0.4, -2.1), fq(hw + 0.4, -2.1), fq(hw + 0.4, 2.1), fq(-hw - 0.4, 2.1)], g0 + 0.7);
          }
        }
      }
    }
