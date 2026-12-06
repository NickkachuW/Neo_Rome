  /* ----- towers built over stations: the train runs through the middle floors ----- */
  for (const sp of W3.stationSpans) {
    if (!sp.cover) continue;
    const pr = sp.o.pr,
      sm = pr.sm,
      i = sp.ic,
      pt = (u, v) => [
        sm.x[i] + sm.ny[i] * u + sm.nx[i] * v,
        sm.y[i] - sm.nx[i] * u + sm.ny[i] * v,
      ];
    const HL = 32,
      HW = 12.4,
      d0 = pr.d[i],
      hall = d0 + 8.6,
      top = hall + 15 * 3.3,
      cs = [pt(-HL, -HW), pt(HL, -HW), pt(HL, HW), pt(-HL, HW)],
      g = Math.min(...cs.map((q) => hAt(q[0], q[1])));
    if (d0 - g > 5) {
      box("podium", pt, -HL, HL, -HW, HW, g - 1.5, d0 - 1.3, null);
      solid(cs, g - 1.5, d0 - 1.3);
    }
    wall("slab", cs[0], cs[1], d0 - 1.3, hall, d0 + 1);
    wall("slab", cs[3], cs[2], d0 - 1.3, hall, d0 + 1);
    for (const u of [-HL, HL]) {
      wall("slab", pt(u, -HW), pt(u, -4.2), d0 - 1.3, hall, d0 + 1);
      wall("slab", pt(u, 4.2), pt(u, HW), d0 - 1.3, hall, d0 + 1);
      wall("slab", pt(u, -4.2), pt(u, 4.2), d0 + 6.8, hall, d0 + 1);
    }
    flat("light", cs, hall);
    box("render", pt, -HL, HL, -HW, HW, hall, top, "grey");
    solid(cs, hall, top);
  }
  /* ----- Rome: excavated streets. The trench: the old street 6 m down with bars and shops in its walls, stairs, arched bridges
     and strings of lights. The glass deck: walk on glass over the ruins. The cryptoporticus: a frescoed vault under the street. ----- */
  if (ROME) {
    const lightPts = [],
      cab = [];
    const addDeck = (x, z, y, hw) => {
      const key = ((x / 12) | 0) * 1024 + ((z / 12) | 0);
      let l = W3.deckGrid.get(key);
      if (!l) W3.deckGrid.set(key, (l = []));
      l.push({ x, z, y, hw });
    };
    const addPit = (ax, az, bx, bz, hw, ya, yb, la, lb) => {
      const e = [ax, az, bx, bz, hw, ya, yb, la, lb];
      for (
        let gx = ((Math.min(ax, bx) - hw) / 12) | 0;
        (gx <= (Math.max(ax, bx) + hw) / 12) | 0;
        gx++
      )
        for (
          let gz = ((Math.min(az, bz) - hw) / 12) | 0;
          (gz <= (Math.max(az, bz) + hw) / 12) | 0;
          gz++
        ) {
          const key = gx * 1024 + gz;
          let l = W3.pitGrid.get(key);
          if (!l) W3.pitGrid.set(key, (l = []));
          l.push(e);
        }
    };
    for (const o of W3.profiles) {
      const p = o.p,
        E = EXC[p.kind];
      if (!E) continue;
      const pr = o.pr,
        sm = pr.sm,
        K = KINDS[p.kind],
        H2 = E.w / 2,
        tot = K.road / 2 + K.walk,
        kind = p.kind;
      const F = (i) => (u, v) => [
        sm.x[i] + sm.ny[i] * u + sm.nx[i] * v,
        sm.y[i] - sm.nx[i] * u + sm.ny[i] * v,
      ];
      const PV = (i, v) => F(i)(0, v),
        dS = (i) => pr.d[i],
        yF = (i) => Math.max(pr.d[i] - E.d, WATER + 0.8);
      for (const [a, b] of excRuns(p, sm)) {
        const near = (s) => {
          let lo = a,
            hi = b;
          while (hi - lo > 1) {
            const m = (lo + hi) >> 1;
            if (sm.s[m] <= s) lo = m;
            else hi = m;
          }
          return Math.abs(sm.s[lo] - s) <= Math.abs(sm.s[hi] - s) ? lo : hi;
        };
        const at = (s, v) => {
          const i = near(s);
          return F(i)(s - sm.s[i], v);
        };
        const stairs = kind === "glassvia" ? [] : excStairs(p, sm, a, b),
          bridges = [];
        if (kind === "trench")
          for (let s0 = sm.s[a] + 31; s0 < sm.s[b] - 7; s0 += 46)
            bridges.push(s0);
        const inStair = (s, side, pad) =>
          stairs.some(
            (st) =>
              (side === 0 || st.side === side) &&
              s > st.s0 - pad &&
              s < st.s0 + st.L + pad,
          );
        const gapAt = (s, side) =>
          bridges.some((q) => Math.abs(q - s) < 2.2) ||
          stairs.some(
            (st) =>
              st.side === side &&
              s > st.s0 + st.L - 3.2 &&
              s < st.s0 + st.L + 1,
          );
        // floor, pits and the street-level surfaces
        for (let i = a; i < b; i++) {
          const j = i + 1,
            fa = yF(i),
            fb = yF(j),
            A0 = PV(i, -H2),
            A1 = PV(i, H2),
            B0 = PV(j, -H2),
            B1 = PV(j, H2),
            sa = sm.s[i] / 4,
            sb = sm.s[j] / 4;
          const fkey =
            kind === "glassvia" && ((sm.s[i] / 9) | 0) % 3 === 1
              ? "R:mosaic"
              : "R:basaltV";
          quad(
            fkey,
            P3(A0, fa),
            P3(B0, fb),
            P3(B1, fb),
            P3(A1, fa),
            [-H2 / 4, sa],
            [-H2 / 4, sb],
            [H2 / 4, sb],
            [H2 / 4, sa],
          );
          addPit(
            sm.x[i],
            sm.y[i],
            sm.x[j],
            sm.y[j],
            kind === "trench" ? H2 - 0.05 : H2 + 0.05,
            fa,
            fb,
            kind === "trench" ? null : dS(i) + 0.02,
            kind === "trench" ? null : dS(j) + 0.02,
          );
          for (const sg of [-1, 1]) {
            const v0 = sg * H2,
              v1 = sg * tot,
              ya = dS(i) + 0.07,
              yb = dS(j) + 0.07;
            if (kind === "crypto") continue;
            quad(
              "R:walkRV",
              P3(PV(i, v0), ya),
              P3(PV(j, v0), yb),
              P3(PV(j, v1), yb),
              P3(PV(i, v1), ya),
              [0, sm.s[i] / 2],
              [0, sm.s[j] / 2],
              [K.walk / 2, sm.s[j] / 2],
              [K.walk / 2, sm.s[i] / 2],
            );
          }
          if (kind === "crypto") {
            // the street over the vault: paved right across, except where a stair goes down; walkable at the top
            const mid = (sm.s[i] + sm.s[j]) / 2,
              cut = stairs.find((st) => mid > st.s0 && mid < st.s0 + st.L);
            const spans = cut
              ? cut.side > 0
                ? [
                    [-tot, H2 - 2.35],
                    [H2 - 0.1, tot],
                  ]
                : [
                    [-tot, -H2 + 0.1],
                    [-H2 + 2.35, tot],
                  ]
              : [[-tot, tot]];
            for (const [v0, v1] of spans)
              quad(
                "R:streetRV",
                P3(PV(i, v0), dS(i) + 0.07),
                P3(PV(j, v0), dS(j) + 0.07),
                P3(PV(j, v1), dS(j) + 0.07),
                P3(PV(i, v1), dS(i) + 0.07),
                [v0 / 8, sm.s[i] / 8],
                [v0 / 8, sm.s[j] / 8],
                [v1 / 8, sm.s[j] / 8],
                [v1 / 8, sm.s[i] / 8],
              );
          }
          if (kind === "glassvia") {
            quad(
              "R:glassDeck",
              P3(A0, dS(i) + 0.04),
              P3(B0, dS(j) + 0.04),
              P3(B1, dS(j) + 0.04),
              P3(A1, dS(i) + 0.04),
              Z2,
              Z2,
              Z2,
              Z2,
            );
          }
        }
        // walls in straight chunks of about 7 m
        const cuts = [a];
        for (let i = a + 1; i <= b; i++)
          if (sm.s[i] - sm.s[cuts[cuts.length - 1]] >= 7 || i === b)
            cuts.push(i);
        for (let c = 0; c < cuts.length - 1; c++) {
          const i0 = cuts[c],
            i1 = cuts[c + 1],
            fl = Math.min(yF(i0), yF(i1)),
            top = Math.max(dS(i0), dS(i1)),
            mid = (sm.s[i0] + sm.s[i1]) / 2,
            hh = hash2(i0 * 7 + 3, sm.x[a]);
          for (const sg of [-1, 1]) {
            const A = PV(i0, sg * H2),
              B = PV(i1, sg * H2),
              Ao = PV(i0, sg * (H2 + 0.6)),
              Bo = PV(i1, sg * (H2 + 0.6));
            if (kind === "trench") {
              const shop = pick(["arcR1", "arcR3", "arcR2"], hash2(hh, sg));
              wall(shop, A, B, fl - 0.2, fl + 4.8, fl);
              wall("brickP", A, B, fl + 4.8, top, fl + 4.8);
              if (!inStair(mid, sg, 0)) {
                const ai = PV(i0, sg * (H2 - 0.06)),
                  bi = PV(i1, sg * (H2 - 0.06));
                neonQuad(
                  hh > 0.5 ? "neonT" : "neonP",
                  ai,
                  bi,
                  fl + 4.95,
                  fl + 5.15,
                );
              }
            } else if (kind === "glassvia") {
              wall("ashlar", A, B, fl - 0.2, top, fl);
            } else {
              wall("marble", A, B, fl - 0.2, top, fl);
              if (!inStair(mid, sg, 1))
                decal(
                  "fr" + (((i0 * 3 + (sg > 0 ? 1 : 0)) | 0) % TRADES.length),
                  F(i0),
                  0.6,
                  sm.s[i1] - sm.s[i0] - 0.6,
                  sg * (H2 - 0.04),
                  fl + 0.9,
                  fl + 3.0,
                  sg > 0 ? -1 : 1,
                );
            }
            const par =
              kind === "trench" && !gapAt(mid, sg)
                ? 1.0
                : kind === "crypto" &&
                    stairs.some(
                      (st) =>
                        st.side === sg && mid > st.s0 && mid < st.s0 + st.L,
                    )
                  ? 1.0
                  : 0;
            solid([A, B, Bo, Ao], fl - 0.5, top + (par ? 1.3 : 0));
            if (par) {
              const pA = PV(i0, sg * (H2 + 0.05)),
                pB = PV(i1, sg * (H2 + 0.05)),
                qA = PV(i0, sg * (H2 + 0.35)),
                qB = PV(i1, sg * (H2 + 0.35));
              wall("marble", pA, pB, top, top + 1, top);
              wall("marble", qA, qB, top, top + 1, top);
              flat("travRoof", [pA, pB, qB, qA], top + 1);
              if (hash2(i0, sg * 5) > 0.6)
                box(
                  "pot",
                  frame(...PV(i0, sg * (H2 + 0.2)), 0),
                  -0.25,
                  0.25,
                  -0.25,
                  0.25,
                  top + 1,
                  top + 1.45,
                  hash2(i0, 3) > 0.5 ? "flowerR" : "flowerP",
                );
            }
          }
        }
        // ends of the run
        for (const [i, dir] of [
          [a, -1],
          [b, 1],
        ]) {
          const A = PV(i, -H2),
            B = PV(i, H2),
            Ao = F(i)(dir * 0.6, -H2),
            Bo = F(i)(dir * 0.6, H2);
          wall(
            kind === "crypto" ? "marble" : "brickP",
            A,
            B,
            yF(i) - 0.2,
            dS(i),
            yF(i),
          );
          solid(
            [A, B, Bo, Ao],
            yF(i) - 0.5,
            dS(i) + (kind === "trench" ? 1.3 : 0),
          );
          if (kind === "trench") {
            wall("marble", A, B, dS(i), dS(i) + 1, dS(i));
            flat("travRoof", [A, B, Bo, Ao], dS(i) + 1);
          }
        }
        // stairs down from the street, against the wall
        for (const st of stairs) {
          const N = 13,
            iT = near(st.s0 + st.L),
            yTop = dS(iT),
            yBot = yF(near(st.s0)),
            dy = (yTop - yBot) / N,
            v0 = st.side * (H2 - 2.25),
            v1 = st.side * (H2 - 0.02);
          for (let j = 0; j < N; j++) {
            const sa = st.s0 + j * 0.9,
              sb = sa + 0.9,
              yt = yBot + (j + 1) * dy,
              poly = [at(sa, v0), at(sa, v1), at(sb, v1), at(sb, v0)];
            flat("travRoof", poly, yt);
            wall("marble", poly[0], poly[1], yt - dy, yt, yt - dy);
            wall("marble", poly[3], poly[0], yBot - 0.2, yt, yBot);
            solid(poly, yBot - 0.3, yt);
          }
          if (kind === "crypto") {
            // the stairwell: a shaft through the vault, a balustrade round the opening
            W3.pitHoles.push([
              at(st.s0, v0),
              at(st.s0 + st.L, v0),
              at(st.s0 + st.L, st.side * (H2 + 0.2)),
              at(st.s0, st.side * (H2 + 0.2)),
            ]);
            const ys = yBot + 3,
              ins = [at(st.s0, v0), at(st.s0 + st.L, v0)],
              outs = [
                at(st.s0, st.side * (H2 - 0.1)),
                at(st.s0 + st.L, st.side * (H2 - 0.1)),
              ];
            wall("marble", ins[0], ins[1], ys, yTop, ys);
            wall("marble", ins[0], outs[0], ys - 1, yTop, ys);
            for (const [P0, P1] of [
              [ins[0], ins[1]],
              [ins[0], outs[0]],
              [outs[0], outs[1]],
            ]) {
              wall("marble", P0, P1, yTop, yTop + 1, yTop);
              const l = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]),
                nx = ((P1[1] - P0[1]) / l) * 0.25,
                nz = (-(P1[0] - P0[0]) / l) * 0.25;
              const Q = [
                P0,
                P1,
                [P1[0] + nx, P1[1] + nz],
                [P0[0] + nx, P0[1] + nz],
              ];
              flat("travRoof", Q, yTop + 1);
              solid(Q, yTop - 0.2, yTop + 1.3);
            }
            box(
              "neonG",
              frame(...at(st.s0 + st.L + 0.6, st.side * (H2 - 1.2)), 0),
              -0.2,
              0.2,
              -0.2,
              0.2,
              yTop + 2.2,
              yTop + 2.7,
              null,
            );
            box(
              "bronzeP",
              frame(...at(st.s0 + st.L + 0.6, st.side * (H2 - 1.2)), 0),
              -0.07,
              0.07,
              -0.07,
              0.07,
              yTop,
              yTop + 2.2,
              null,
            );
          }
        }
        if (kind === "trench") {
          // arched footbridges across at street level
          for (const s0 of bridges) {
            const i = near(s0),
              Fb = F(i),
              yT = dS(i) + 0.25,
              f0 = yF(i),
              Hb = yT - f0,
              ptX = (x, z) => Fb(z + (s0 - sm.s[i]) - 1.6, x);
            const sh = new THREE.Shape();
            sh.moveTo(-H2 - 0.4, Hb - 2.8);
            sh.lineTo(-H2 - 0.4, Hb);
            sh.lineTo(H2 + 0.4, Hb);
            sh.lineTo(H2 + 0.4, Hb - 2.8);
            sh.quadraticCurveTo(0, Hb + 0.2, -H2 - 0.4, Hb - 2.8);
            extrudeV(sh, 3.2, ptX, 0, f0, "marble");
            for (const u of [-1.6, 1.6]) {
              const P0 = Fb(s0 - sm.s[i] + u, -H2 - 0.4),
                P1 = Fb(s0 - sm.s[i] + u, H2 + 0.4);
              wall("marble", P0, P1, yT, yT + 0.95, yT);
            }
            for (let v = -H2 - 0.5; v <= H2 + 0.5; v += 1.2) {
              const q = Fb(s0 - sm.s[i], v);
              addDeck(q[0], q[1], yT, 1.5);
            }
            neonQuad(
              "neonT",
              Fb(s0 - sm.s[i] - 1.62, -H2),
              Fb(s0 - sm.s[i] - 1.62, H2),
              yT - 0.6,
              yT - 0.4,
            );
          }
          // café tables in front of the bars, and strings of lights across
          for (let s = sm.s[a] + 3; s < sm.s[b] - 3; s += 4.6)
            for (const sg of [-1, 1]) {
              if (inStair(s, sg, 1.2) || hash2(s, sg) < 0.25) continue;
              const q = at(s, sg * (H2 - 1.5)),
                fq = frame(q[0], q[1], 0),
                f0 = yF(near(s));
              box("bronzeP", fq, -0.06, 0.06, -0.06, 0.06, f0, f0 + 0.72, null);
              box(
                "bronzeP",
                fq,
                -0.4,
                0.4,
                -0.4,
                0.4,
                f0 + 0.72,
                f0 + 0.78,
                "bronzeR",
              );
              for (const d of [-0.75, 0.75])
                box(
                  "redPlain",
                  fq,
                  d - 0.2,
                  d + 0.2,
                  -0.2,
                  0.2,
                  f0 + 0.42,
                  f0 + 0.48,
                  "bronzeR",
                );
            }
        } else if (kind === "glassvia") {
          // the ruins under the glass: column stumps, broken walls, lights among them; a bronze grid in the glass
          for (let s = sm.s[a] + 4; s < sm.s[b] - 3; s += 6.5) {
            const i = near(s),
              f0 = yF(i),
              h = hash2(s * 3, sm.x[a]),
              v = (h > 0.5 ? 1 : -1) * (2.2 + h * 1.4);
            column(F(i), s - sm.s[i], v, f0, f0 + 0.8 + h * 2.4, 0.5);
            if (h > 0.4)
              box(
                "brickP",
                F(i),
                s - sm.s[i] - 1.8,
                s - sm.s[i] + 1.4,
                -v * 0.9 - 0.3,
                -v * 0.9 + 0.3,
                f0,
                f0 + 0.5 + h * 1.6,
                "brickP",
              );
            box(
              "neonC",
              F(i),
              s - sm.s[i] + 0.8,
              s - sm.s[i] + 1.1,
              v - 0.15,
              v + 0.15,
              f0,
              f0 + 0.2,
              null,
            );
          }
          for (let s = sm.s[a]; s <= sm.s[b]; s += 3) {
            const i = near(s),
              u = s - sm.s[i],
              y = dS(i) + 0.06;
            quad(
              "R:bronzeR",
              P3(F(i)(u - 0.06, -H2), y),
              P3(F(i)(u + 0.06, -H2), y),
              P3(F(i)(u + 0.06, H2), y),
              P3(F(i)(u - 0.06, H2), y),
              Z2,
              Z2,
              Z2,
              Z2,
            );
          }
          for (let i = a; i < b; i++)
            for (const v of [-H2, 0, H2]) {
              const y0 = dS(i) + 0.06,
                y1 = dS(i + 1) + 0.06,
                A = PV(i, v - 0.07),
                B = PV(i + 1, v - 0.07),
                C2 = PV(i + 1, v + 0.07),
                D2 = PV(i, v + 0.07);
              quad(
                "R:bronzeR",
                P3(A, y0),
                P3(B, y1),
                P3(C2, y1),
                P3(D2, y0),
                Z2,
                Z2,
                Z2,
                Z2,
              );
            }
        } else {
          // the vault, lamps hung from the crown
          const NA = 10,
            ry = 2.2;
          for (let i = a; i < b; i++) {
            const mid = (sm.s[i] + sm.s[i + 1]) / 2,
              cut = stairs.find(
                (st) => mid > st.s0 - 0.2 && mid < st.s0 + st.L + 0.2,
              );
            for (let k = 0; k < NA; k++) {
              const t0 = (k / NA) * Math.PI,
                t1 = ((k + 1) / NA) * Math.PI,
                vm = Math.cos((t0 + t1) / 2) * H2;
              if (cut && vm * cut.side > H2 - 2.6) continue;
              const Q = (ii, t) => {
                const q = PV(ii, Math.cos(t) * H2),
                  y = yF(ii) + 3 + Math.sin(t) * ry;
                return [q[0], y, q[1]];
              };
              quad(
                "W:marble",
                Q(i, t0),
                Q(i + 1, t0),
                Q(i + 1, t1),
                Q(i, t1),
                Z2,
                Z2,
                Z2,
                Z2,
              );
            }
          }
          for (let s = sm.s[a] + 3; s < sm.s[b] - 2; s += 6) {
            if (inStair(s, 0, 0.5)) continue;
            const i = near(s),
              q = F(i)(s - sm.s[i], 0),
              f0 = yF(i);
            box(
              "neonG",
              frame(q[0], q[1], 0),
              -0.22,
              0.22,
              -0.22,
              0.22,
              f0 + 3.9,
              f0 + 4.4,
              null,
            );
            box(
              "bronzeP",
              frame(q[0], q[1], 0),
              -0.03,
              0.03,
              -0.03,
              0.03,
              f0 + 4.4,
              f0 + 5.15,
              null,
            );
          }
        }
      }
    }
    if (cab.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(cab, 3));
      city.add(new THREE.LineSegments(g, W3.mats.cable));
    }
    if (lightPts.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(lightPts, 3));
      const pts = new THREE.Points(g, W3.mats.strings);
      pts.renderOrder = 5;
      city.add(pts);
    }
  }
