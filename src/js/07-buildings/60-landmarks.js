  const romeMark = (mk, g, pt) => {
    IMP = ["temple", "strand", "gate", "mast", "mega"].includes(mk.t);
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
          [cx + c1 * r0, cz + s1 * r0],
        ],
        y,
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
    column(
      pt,
      0,
      -0.45,
      yb + (ground ? 0 : 0.15),
      yb + h - 2,
      Math.min(0.6, w * 0.06),
    );
  };
  const domeAt = (pt, u, v, R, y, key, roofKey) =>
    loft(
      [0, 0.35, 0.7, 1.05, 1.35, 1.54].map((a) =>
        ring(pt, u, v, R * Math.cos(a) + 0.08, 20, y + R * Math.sin(a)),
      ),
      key,
      roofKey || "travRoof",
      y,
      true,
    );
  const puff = (x, y, z, r) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), W3.mats.steam);
    m.position.set(x, y, z);
    m.renderOrder = 6;
    city.add(m);
  };
  const romeMark1 = (mk, g, pt) => {
    const hs = hash2(mk.x * 1.3, mk.y * 2.1),
      hs2 = hash2(mk.y * 0.7, mk.x * 1.9);
    if (mk.t === "pagoda")
      templeTower(
        "A",
        pt,
        -16,
        16,
        -21,
        21,
        g,
        g - 2,
        150 + 70 * hs,
        hs,
        hs2,
        hs > 0.5,
      );
    else if (mk.t === "temple")
      templeTower("B", pt, -21, 21, -25, 25, g, g - 2, 130 + 60 * hs, hs, hs2);
    else if (mk.t === "strand") {
      // the old temple, whole, with columns all round
      const yP = g + 2,
        Hc = 10;
      solid(
        box("marble", pt, -10, 10, -17, 17, g - 2, yP, "travRoof"),
        g - 2,
        yP,
      );
      for (let s = 0; s < 4; s++)
        box(
          "marble",
          pt,
          -8,
          8,
          -17 - 3 + 0.75 * s,
          -17,
          g - 2,
          g + 0.5 * (s + 1),
          "travRoof",
        );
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
      solid(
        box("ochreR", pt, -5.5, 5.5, -11, 13, yP, yP + Hc, null),
        yP,
        yP + Hc,
      );
      door(
        pt(-5.5, -11),
        pt(5.5, -11),
        [pt(0, -1)[0] - mk.x, pt(0, -1)[1] - mk.y],
        yP,
        3,
        6,
        "arcDoor",
        0,
      );
      box(
        "marble",
        pt,
        -9.4,
        9.4,
        -16.4,
        16.4,
        yP + Hc,
        yP + Hc + 1.6,
        "travRoof",
      );
      pediment(pt, -9.4, 9.4, -16.4, 16.4, yP + Hc + 2.4, 4, "tile");
      // four legs, a transfer storey with a neon belt, and the corporation's tower above
      const yL = g + 36;
      for (const [u, v] of [
        [-21, -22],
        [21, -22],
        [-21, 22],
        [21, 22],
      ]) {
        const c = box(
          "travR",
          pt,
          u - 4.5,
          u + 4.5,
          v - 4.5,
          v + 4.5,
          g - 1.5,
          yL,
          "travRoof",
        );
        solid(c, g - 1.5, yL);
        for (let y = g + 6; y < yL; y += 10)
          box(
            "bronzeP",
            pt,
            u - 4.8,
            u + 4.8,
            v - 4.8,
            v + 4.8,
            y,
            y + 0.7,
            "bronzeR",
          );
      }
      const slab = box("concR", pt, -27, 27, -27, 27, yL, yL + 7, null);
      flat("travRoof", slab, yL);
      solid(slab, yL, yL + 7);
      const c4 = [
        [-27, -27.08],
        [27, -27.08],
        [27.08, 27],
        [-27.08, 27],
      ];
      neonQuad("neonT", pt(-27, -27.08), pt(27, -27.08), yL + 3, yL + 3.6);
      neonQuad("neonT", pt(27.08, -27), pt(27.08, 27), yL + 3, yL + 3.6);
      neonQuad("neonT", pt(27, 27.08), pt(-27, 27.08), yL + 3, yL + 3.6);
      neonQuad("neonT", pt(-27.08, 27), pt(-27.08, -27), yL + 3, yL + 3.6);
      shaft(
        pt,
        -23,
        23,
        -21,
        21,
        yL + 7,
        g + 235,
        pick(["glassR", "glassRB", "goldGlass"], hs2),
        hs,
        { dome: true },
      );
    } else if (mk.t === "gate") {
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
      extrudeV(sh, 10, pt, -5, yb, "blockStone");
      for (const [a, b] of [
        [-18, -14.75],
        [-10.25, -6],
        [6, 10.25],
        [14.75, 18],
      ])
        solid([pt(a, -5), pt(b, -5), pt(b, 5), pt(a, 5)], yb, yb + 30);
      box("marble", pt, -19, 19, -5.8, 5.8, yb + 29.4, yb + 30.4, "travRoof");
      solid(
        box(
          "travR",
          pt,
          -18.2,
          18.2,
          -5.2,
          5.2,
          yb + 30.4,
          yb + 38,
          "travRoof",
        ),
        yb + 30.4,
        yb + 38,
      );
      for (const v of [-5.26, 5.26]) {
        neonQuad("neonV", pt(-17, v), pt(17, v), yb + 30.6, yb + 30.95);
        decal(
          "in" + (((mk.x + mk.y) | 0) % INSCR.length),
          pt,
          -16,
          16,
          v,
          yb + 31.6,
          yb + 37,
          v < 0 ? -1 : 1,
        );
      }
      for (const v of [-6.4, 6.4])
        for (const u of [-16.3, -7.8, 7.8, 16.3]) {
          box(
            "blockStone",
            pt,
            u - 1.3,
            u + 1.3,
            v - 1.3,
            v + 1.3,
            yb,
            yb + 5,
            "travRoof",
          );
          box(
            "marble",
            pt,
            u - 1.5,
            u + 1.5,
            v - 1.5,
            v + 1.5,
            yb + 4.6,
            yb + 5.1,
            "travRoof",
          );
          column(pt, u, v, yb + 5.1, yb + 29.4, 0.85);
          box(
            "marble",
            pt,
            u - 1.4,
            u + 1.4,
            v - 1.4,
            v + 1.4,
            yb + 29.2,
            yb + 30.6,
            "travRoof",
          );
        }
      for (const v of [-5.25, 5.25])
        for (const s2 of [-1, 1]) {
          // a relief panel over each side passage: a darker field, a framed edge, two bronze figures
          box(
            "ashlar",
            pt,
            s2 * 9.6 - 2.6,
            s2 * 9.6 + 2.6,
            v - 0.12,
            v + 0.12,
            yb + 11.5,
            yb + 19.5,
            "travRoof",
          );
          for (const [p0, p1, y0, y1] of [
            [-2.9, 2.9, 11.2, 11.6],
            [-2.9, 2.9, 19.4, 19.8],
            [-2.9, -2.5, 11.2, 19.8],
            [2.5, 2.9, 11.2, 19.8],
          ])
            box(
              "marble",
              pt,
              s2 * 9.6 + p0,
              s2 * 9.6 + p1,
              v - 0.2,
              v + 0.2,
              yb + y0,
              yb + y1,
              "travRoof",
            );
          for (const du of [-1.1, 1.1])
            statue(
              pt,
              s2 * 9.6 + du,
              v + Math.sign(v) * 0.25,
              yb + 12,
              0.85,
              "bronzeP",
            );
        }
      // the vault of the main passage: coffers in dark and light bands; the keystone with a figure
      for (let k = 0; k < 14; k++) {
        const a0 = (k / 14) * Math.PI,
          a1 = ((k + 1) / 14) * Math.PI,
          P = (a, v) =>
            P3(pt(Math.cos(a) * 5.95, v), yb + 14 + Math.sin(a) * 5.95);
        quad(
          "W:" + (k % 2 ? "loggiaDark" : "ashlar"),
          P(a0, -4.98),
          P(a1, -4.98),
          P(a1, 4.98),
          P(a0, 4.98),
          Z2,
          Z2,
          Z2,
          Z2,
        );
        quad(
          "W:" + (k % 2 ? "loggiaDark" : "ashlar"),
          P(a1, -4.98),
          P(a0, -4.98),
          P(a0, 4.98),
          P(a1, 4.98),
          Z2,
          Z2,
          Z2,
          Z2,
        );
      }
      for (const u of [-5.95, 5.95]) {
        wall("loggiaDark", pt(u, -4.98), pt(u, 4.98), yb, yb + 15, yb);
        wall("loggiaDark", pt(u, 4.98), pt(u, -4.98), yb, yb + 15, yb);
      }
      for (const v of [-5.35, 5.35]) {
        box(
          "marble",
          pt,
          -1,
          1,
          v - 0.35,
          v + 0.35,
          yb + 19.4,
          yb + 22.2,
          "travRoof",
        );
        statue(pt, 0, v + Math.sign(v) * 0.5, yb + 22.2, 0.6, "goldR");
      }
      for (const v of [-5.3, 5.3])
        for (const [p0, p1, y0, y1] of [
          [-17, 17, 31.1, 31.5],
          [-17, 17, 37.1, 37.5],
          [-17, -16.6, 31.1, 37.5],
          [16.6, 17, 31.1, 37.5],
        ])
          box(
            "marble",
            pt,
            p0,
            p1,
            v - 0.25,
            v + 0.25,
            yb + y0,
            yb + y1,
            "travRoof",
          );
      // the quadriga: a chariot with a gilded driver and four bronze horses
      box("bronzeP", pt, -2, 2, -1.6, 1.6, yb + 38, yb + 40.2, "bronzeR");
      statue(pt, 0, 0.3, yb + 40.2, 1.1, "goldR");
      for (const u of [-3.6, -1.2, 1.2, 3.6]) {
        box(
          "bronzeP",
          pt,
          u - 0.55,
          u + 0.55,
          -5,
          -2,
          yb + 39.4,
          yb + 40.6,
          "bronzeR",
        );
        box(
          "bronzeP",
          pt,
          u - 0.3,
          u + 0.3,
          -5.6,
          -4.6,
          yb + 40.2,
          yb + 41.8,
          "bronzeR",
        );
        for (const [du, dv] of [
          [-0.4, -4.6],
          [0.4, -4.6],
          [-0.4, -2.4],
          [0.4, -2.4],
        ])
          box(
            "bronzeP",
            pt,
            u + du - 0.12,
            u + du + 0.12,
            dv - 0.12,
            dv + 0.12,
            yb + 38,
            yb + 39.5,
            "bronzeR",
          );
      }
    } else if (mk.t === "colossus") {
      // a bronze giant on a pedestal: radiate crown, a raised torch that burns cyan, the standard in the other hand
      const yb = g - 1,
        yP = yb + 13,
        S5 = 8;
      solid(box("travArch", pt, -7, 7, -7, 7, yb, yP, "travRoof"), yb, yP);
      for (const [y0, y1, d] of [
        [yb, yb + 1.4, 1.0],
        [yP - 1.2, yP, 0.7],
      ])
        box("marble", pt, -7 - d, 7 + d, -7 - d, 7 + d, y0, y1, "travRoof");
      for (const v of [-7.06, 7.06]) {
        decal(
          "in" + (((mk.x + mk.y) | 0) % INSCR.length),
          pt,
          -6,
          6,
          v,
          yb + 7,
          yb + 10,
          v < 0 ? -1 : 1,
        );
        neonQuad(
          "neonC",
          pt(-7, v * 1.01),
          pt(7, v * 1.01),
          yb + 5.5,
          yb + 5.85,
        );
      }
      for (const u of [-7.06, 7.06])
        neonQuad(
          "neonC",
          pt(u * 1.01, -7),
          pt(u * 1.01, 7),
          yb + 5.5,
          yb + 5.85,
        );
      statue(pt, 0, 0, yP, S5, "bronzeP");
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
        quad("W:goldR", A, B, T, T, Z2, Z2, Z2, Z2);
        quad("W:goldR", B, A, T, T, Z2, Z2, Z2, Z2);
      }
      const tu = 0.69 * S5,
        ty = yP + 4.25 * S5 + 0.3;
      box(
        "goldR",
        pt,
        tu - 0.5,
        tu + 0.5,
        -0.5,
        0.5,
        ty - 1.2,
        ty,
        "glazedGold",
      );
      loft(
        [
          ring(pt, tu, 0, 1.3, 10, ty),
          ring(pt, tu, 0, 0.9, 10, ty + 2.2),
          ring(pt, tu, 0, 0.05, 10, ty + 4.2),
        ],
        "neonC",
        "travRoof",
        ty,
        false,
      );
      for (const [u, v] of [
        [-10, -10],
        [10, -10],
        [-10, 10],
        [10, 10],
      ])
        brazier(pt, u, v, g);
    } else if (mk.t === "capitol") {
      // the temple of Jupiter: a high podium, a stair the full width of the porch, columns all round, a gilded roof, an eagle on the gable
      const yb = g - 1,
        yP = yb + 8,
        yC = yP + 17,
        yE = yC + 2.6,
        U = 17.5,
        V0 = -18.5,
        V1 = 23.5;
      solid(box("travArch", pt, -22, 22, -20, 26, yb, yP, "travRoof"), yb, yP);
      box("marble", pt, -22.6, 22.6, -20.6, 26.6, yP - 0.9, yP, "travRoof");
      neonQuad("neonV", pt(-22.7, -20.7), pt(22.7, -20.7), yP - 0.7, yP - 0.4);
      const n = Math.ceil((yP - g) / 0.3),
        run = 14 / n;
      for (let j = 0; j < n; j++) {
        const y1s = g + ((j + 1) * (yP - g)) / n,
          va = -20 - 14 + j * run;
        solid(
          box("marble", pt, -14, 14, va, va + run + 0.02, yb, y1s, "travRoof"),
          yb,
          y1s,
        );
      }
      for (const u of [-14.6, 14.6]) {
        box("marble", pt, u - 0.6, u + 0.6, -34, -20, yb, yP - 1, "travRoof");
        brazier(pt, u, -20.8, yP);
      }
      for (let c = 0; c < 6; c++) {
        const u = -15 + c * 6;
        column(pt, u, -17, yP, yC, 1.0);
        column(pt, u, -11, yP, yC, 1.0);
      }
      for (let v = -5; v <= 22; v += 6)
        for (const u of [-15, 15]) column(pt, u, v, yP, yC, 1.0);
      for (let c = 0; c < 6; c++) column(pt, -15 + c * 6, 22, yP, yC, 1.0);
      solid(box("travR", pt, -11, 11, -7, 20, yP, yC, "travRoof"), yP, yC);
      {
        const o0 = pt(0, 0),
          o1 = pt(0, -1);
        door(
          pt(-11, -7.06),
          pt(11, -7.06),
          [o1[0] - o0[0], o1[1] - o0[1]],
          yP,
          6,
          11,
          "arcDoor",
          0,
        );
      }
      box("marble", pt, -U, U, V0, V1, yC, yE, "travRoof");
      decal(
        "in" + (((mk.x * 5 + mk.y) | 0) % INSCR.length),
        pt,
        -15,
        15,
        V0 - 0.06,
        yC + 0.3,
        yE - 0.3,
        -1,
      );
      neonQuad(
        "neonC",
        pt(-U, V0 - 0.1),
        pt(U, V0 - 0.1),
        yE - 0.25,
        yE - 0.05,
      );
      const sh = new THREE.Shape();
      sh.moveTo(-U, 0);
      sh.lineTo(U, 0);
      sh.lineTo(0, 6.4);
      sh.lineTo(-U, 0);
      extrudeV(sh, V1 - V0, (u, v) => pt(u, v), V0, yE, "marble");
      for (const sg of [-1, 1]) {
        const A = P3(pt(sg * (U + 0.6), V0 - 0.6), yE - 0.2),
          B = P3(pt(sg * (U + 0.6), V1 + 0.6), yE - 0.2),
          C2 = P3(pt(0, V1 + 0.6), yE + 6.6),
          D2 = P3(pt(0, V0 - 0.6), yE + 6.6);
        quad("W:goldR", A, B, C2, D2, Z2, Z2, Z2, Z2);
        quad("W:goldR", B, A, D2, C2, Z2, Z2, Z2, Z2);
      }
      eagle(pt, 0, V0, yE + 6.4, 2.2);
      for (const u of [-U, U]) statue(pt, u, V0 + 0.5, yE, 1.2, "goldR");
      for (const u of [-9, 9]) statue(pt, u, -24, g, 1.3, "holoC");
    } else if (mk.t === "hcol") {
      // an honorific column: a pedestal with an inscription, a spiral band of neon winding up the shaft, a gilded figure on top
      const yb = g - 1,
        y0 = yb + 6,
        H = 34,
        R = 2.0;
      solid(
        box("travArch", pt, -4.2, 4.2, -4.2, 4.2, yb, y0, "travRoof"),
        yb,
        y0,
      );
      box("marble", pt, -4.7, 4.7, -4.7, 4.7, y0 - 0.8, y0, "travRoof");
      for (const v of [-4.26, 4.26])
        decal(
          "in" + (((mk.x + mk.y * 3) | 0) % INSCR.length),
          pt,
          -3.6,
          3.6,
          v,
          yb + 2,
          yb + 4.5,
          v < 0 ? -1 : 1,
        );
      loft(
        [
          ring(pt, 0, 0, R * 1.15, 24, y0),
          ring(pt, 0, 0, R, 24, y0 + 1.2),
          ring(pt, 0, 0, R * 0.92, 24, y0 + H),
        ],
        "marble",
        "travRoof",
        y0,
        false,
      );
      solid(
        ring(pt, 0, 0, R, 12, 0).map((q) => [q[0], q[2]]),
        y0,
        y0 + H,
      );
      const turns = 9,
        N = 260;
      let prev = null;
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          a = t * turns * 2 * Math.PI,
          r = R * (1 - 0.08 * t) + 0.06,
          q = pt(Math.cos(a) * r, Math.sin(a) * r),
          y = y0 + 1.6 + t * (H - 3);
        if (prev) {
          quad(
            "W:neonC",
            P3(prev[0], prev[1]),
            P3(q, y),
            P3(q, y + 0.32),
            P3(prev[0], prev[1] + 0.32),
            Z2,
            Z2,
            Z2,
            Z2,
          );
          quad(
            "W:neonC",
            P3(q, y),
            P3(prev[0], prev[1]),
            P3(prev[0], prev[1] + 0.32),
            P3(q, y + 0.32),
            Z2,
            Z2,
            Z2,
            Z2,
          );
        }
        prev = [q, y];
      }
      box("marble", pt, -2.9, 2.9, -2.9, 2.9, y0 + H, y0 + H + 1.4, "travRoof");
      loft(
        [
          ring(pt, 0, 0, 1.4, 16, y0 + H + 1.4),
          ring(pt, 0, 0, 1.2, 16, y0 + H + 3.2),
        ],
        "marble",
        "travRoof",
        y0 + H + 1.4,
        true,
      );
      statue(pt, 0, 0, y0 + H + 3.2, 1.5, "goldR");
      for (const [u, v] of [
        [-7, -7],
        [7, -7],
        [-7, 7],
        [7, 7],
      ])
        brazier(pt, u, v, g);
    } else if (mk.t === "cavea") {
      /* Cavea steps: eighteen rows of stone seats in a half circle, a stage in front with a screen in the scaenae frons,
         a colonnade along the top. You can sit anywhere on it: every row is a step. */
      const yb = g - 1,
        NR = 18,
        R0 = 12,
        DR = 1.6,
        RH = 0.5,
        NA = 28,
        arc = (r) => {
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
          flat(
            k % 6 === 5 ? "travRoof" : "travRoof",
            [a0[i], a0[i + 1], a1[i + 1], a1[i]],
            yt,
          );
          wall("marble", a0[i + 1], a0[i], yt - RH - 0.02, yt, yb);
        }
        wall("travArch", a0[0], a1[0], yb, yt, yb);
        wall("travArch", a1[NA], a0[NA], yb, yt, yb);
        if (k === 0)
          for (let i = 0; i < NA; i++)
            neonQuad("neonC", a0[i + 1], a0[i], yt - 0.12, yt + 0.02);
      }
      const yTop = g + NR * RH,
        rT = R0 + NR * DR,
        aT = arc(rT);
      for (let i = 0; i < NA; i++)
        wall("arcR3", aT[i], aT[i + 1], yb, yTop, yb);
      for (let i = 0; i <= NA; i += 2) {
        const t = (i / NA) * Math.PI;
        column(
          pt,
          Math.cos(t) * (rT - 0.8),
          Math.sin(t) * (rT - 0.8),
          yTop,
          yTop + 6,
          0.45,
        );
      }
      for (let i = 0; i < NA; i++) {
        const t0 = (i / NA) * Math.PI,
          t1 = ((i + 1) / NA) * Math.PI,
          A0 = pt(Math.cos(t0) * (rT - 1.6), Math.sin(t0) * (rT - 1.6)),
          A1 = pt(Math.cos(t1) * (rT - 1.6), Math.sin(t1) * (rT - 1.6)),
          B0 = pt(Math.cos(t0) * (rT + 0.1), Math.sin(t0) * (rT + 0.1)),
          B1 = pt(Math.cos(t1) * (rT + 0.1), Math.sin(t1) * (rT + 0.1));
        flat("travRoof", [A0, A1, B1, B0], yTop + 6.8);
        wall("marble", B0, B1, yTop + 6, yTop + 6.8, yTop + 6);
        wall("marble", A1, A0, yTop + 6, yTop + 6.8, yTop + 6);
      }
      // the stage and the scaenae frons
      solid(
        box("travArch", pt, -16, 16, -12, -1, yb, g + 1.4, "travRoof"),
        yb,
        g + 1.4,
      );
      neonQuad("neonV", pt(16, -0.95), pt(-16, -0.95), g + 1.1, g + 1.35);
      solid(
        box("marble", pt, -19, 19, -14.5, -12, yb, g + 15, "travRoof"),
        yb,
        g + 15,
      );
      decal(
        "scr" + (((mk.x + mk.y) | 0) % 3),
        pt,
        -8,
        8,
        -11.94,
        g + 3.5,
        g + 11.5,
        1,
      );
      for (const u of [-16.5, -13, -10, 10, 13, 16.5])
        column(pt, u, -11.2, g + 1.4, g + 13, 0.55);
      box(
        "marble",
        pt,
        -19.5,
        19.5,
        -12.2,
        -10.4,
        g + 13,
        g + 14.2,
        "travRoof",
      );
      for (const u of [-14, 14])
        statue(pt, u, -6.5, g + 1.4, 1.3, u < 0 ? "holoC" : "holoV");
      for (const u of [-rT + 1, rT - 1]) brazier(pt, u, 1, yTop);
    } else if (mk.t === "harbour") {
      /* Harbour: a quay along the shore, two moles reaching into the water with a lighthouse on the west one,
         warehouses with arcades behind the quay, ships moored inside the moles. The front (-v) faces the sea. */
      const qy = WATER + 1.8,
        yd = Math.min(WATER - 3, g - 2);
      solid(box("travArch", pt, -55, 55, -12, 18, yd, qy, "travRoof"), yd, qy);
      neonQuad("neonC", pt(55, -12.06), pt(-55, -12.06), qy - 0.35, qy - 0.1);
      flat(
        "travRoof",
        [pt(-55, -12), pt(55, -12), pt(55, 18), pt(-55, 18)],
        qy + 0.01,
      );
      for (const sg of [-1, 1]) {
        const u0 = sg < 0 ? -55 : 48,
          u1 = sg < 0 ? -48 : 55;
        solid(
          box("travArch", pt, u0, u1, -50, -12, yd, qy, "travRoof"),
          yd,
          qy,
        );
        wall(
          "arcR3",
          sg < 0 ? pt(u1 + 0.05, -50) : pt(u0 - 0.05, -12),
          sg < 0 ? pt(u1 + 0.05, -12) : pt(u0 - 0.05, -50),
          WATER - 0.5,
          qy - 0.4,
          yd,
        );
        for (let v = -46; v < -12; v += 6) {
          const f = frame(...pt((u0 + u1) / 2, v), 0);
          box("bronzeP", f, -0.3, 0.3, -0.3, 0.3, qy, qy + 0.7, "bronzeR");
        }
      }
      for (let u = -50; u <= 50; u += 8)
        box(
          "bronzeP",
          pt,
          u - 0.3,
          u + 0.3,
          -11.2,
          -10.6,
          qy,
          qy + 0.7,
          "bronzeR",
        );
      // the lighthouse: a square tower, an octagonal stage, a round lantern with a beacon
      {
        const lu = -51.5,
          lv = -44,
          ya = qy + 16,
          yb2 = ya + 11,
          yc = yb2 + 7;
        solid(
          box(
            "travArch",
            pt,
            lu - 5,
            lu + 5,
            lv - 5,
            lv + 5,
            qy,
            ya,
            "travRoof",
          ),
          qy,
          ya,
        );
        box(
          "marble",
          pt,
          lu - 5.6,
          lu + 5.6,
          lv - 5.6,
          lv + 5.6,
          ya - 0.8,
          ya,
          "travRoof",
        );
        loft(
          [ring(pt, lu, lv, 4, 8, ya), ring(pt, lu, lv, 3.6, 8, yb2)],
          "travR",
          "travRoof",
          ya,
          true,
        );
        loft(
          [ring(pt, lu, lv, 4.4, 8, yb2), ring(pt, lu, lv, 4.4, 8, yb2 + 0.8)],
          "marble",
          "travRoof",
          yb2,
          true,
        );
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * 2 * Math.PI;
          column(
            pt,
            lu + Math.cos(a) * 2.6,
            lv + Math.sin(a) * 2.6,
            yb2 + 0.8,
            yc,
            0.3,
          );
        }
        loft(
          [
            ring(pt, lu, lv, 1.7, 12, yb2 + 0.8),
            ring(pt, lu, lv, 1.4, 12, yc - 0.5),
          ],
          "neonC",
          "travRoof",
          yb2 + 0.8,
          true,
        );
        domeAt(pt, lu, lv, 3.2, yc, "goldR", "glazedGold");
        statue(pt, lu, lv, yc + 3, 0.9, "goldR");
      }
      // warehouses
      solid(
        box("brickArch", pt, -46, 46, 19, 31, qy, qy + 12, "travRoof"),
        qy,
        qy + 12,
      );
      wall("arcR3", pt(-45, 18.94), pt(45, 18.94), qy, qy + 4.8, qy);
      box("marble", pt, -46.5, 46.5, 18.5, 31.5, qy + 11.3, qy + 12, "tile");
      for (const u of [-30, 0, 30])
        decal(
          "scr" + (((u + 30) / 30) | 0),
          pt,
          u - 6,
          u + 6,
          18.9,
          qy + 6,
          qy + 10.5,
          -1,
        );
      // ships: a hull, a deck, a mast with a sail and a lantern
      for (const [u, sail] of [
        [-28, "awnR"],
        [-6, "awnW"],
        [20, "awnB"],
      ]) {
        const L = 24,
          W = 6.5,
          sec = [],
          NS = 9,
          v0 = -40;
        for (let k = 0; k <= NS; k++) {
          const t = k / NS,
            w =
              (W / 2) *
              Math.pow(
                Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))),
                0.6,
              ),
            v = v0 + t * L,
            top = WATER + 1.6 + 1.4 * Math.pow(Math.abs(t - 0.5) * 2, 3),
            bot = WATER - 1.2;
          sec.push(
            [
              [-w, top],
              [w, top],
              [w * 0.45, bot],
              [-w * 0.45, bot],
            ].map(([du, y]) => P3(pt(u + du, v), y)),
          );
        }
        loft(sec, "porphyry", "travRoof", WATER - 1.2, true);
        const yd2 = WATER + 1.6;
        box(
          "bronzeP",
          pt,
          u - 0.2,
          u + 0.2,
          -29.2,
          -28.8,
          yd2,
          yd2 + 16,
          "bronzeR",
        );
        quad(
          "W:" + sail,
          P3(pt(u - 5, -29.4), yd2 + 15),
          P3(pt(u + 5, -29.4), yd2 + 15),
          P3(pt(u + 5.6, -29.8), yd2 + 4),
          P3(pt(u - 5.6, -29.8), yd2 + 4),
          Z2,
          Z2,
          Z2,
          Z2,
        );
        neonQuad(
          "neonV",
          pt(u - 5, -29.35),
          pt(u + 5, -29.35),
          yd2 + 14.6,
          yd2 + 15,
        );
      }
    } else if (mk.t === "sanct") {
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
              [40, -36],
            ].map(([u, v]) => hAt(...pt(u, v))),
          ) - 1,
        tops = [];
      for (let k = 0; k < NT; k++) {
        const gf = Math.max(
          ...[-30, 0, 30].map((u) => hAt(...pt(u, -36 + k * D + 2))),
        );
        tops.push(Math.max(k ? tops[k - 1] + TH : yb + TH, gf + TH));
      }
      const top = (k) => tops[k];
      for (let k = 0; k < NT; k++) {
        const u0 = -40 + k * 4,
          u1 = 40 - k * 4,
          v0 = -36 + k * D,
          v1 = 36,
          yt = top(k),
          key = k % 2 ? "travArch" : "ochreArch";
        solid(
          box(key, pt, u0, u1, v0, v1, k ? top(k - 1) : yb, yt, "travRoof"),
          k ? top(k - 1) : yb,
          yt,
        );
        // the arcade along the front, split by the stairway
        for (const [a, b] of [
          [u0 + 1, -7],
          [7, u1 - 1],
        ])
          wall(
            pick(["arcR1", "arcR3"], k * 0.37),
            pt(a, v0 - 0.06),
            pt(b, v0 - 0.06),
            yt - TH + 0.6,
            yt - 1.4,
            yt - TH,
          );
        box(
          "marble",
          pt,
          u0 - 0.5,
          u1 + 0.5,
          v0 - 0.5,
          v1 + 0.3,
          yt - 0.8,
          yt,
          "travRoof",
        );
        neonQuad(
          k % 2 ? "neonC" : "neonV",
          pt(u0 - 0.55, v0 - 0.56),
          pt(u1 + 0.55, v0 - 0.56),
          yt - 0.65,
          yt - 0.35,
        );
        // the garden on the terrace in front of the next level: lawn, a hedge along the edge, cypresses, statues, braziers
        const gv1 = k < NT - 1 ? v0 + D : v1 - 2;
        for (const [a, b] of [
          [u0 + 1.5, -7.5],
          [7.5, u1 - 1.5],
        ]) {
          flat(
            "garden",
            [pt(a, v0 + 1.2), pt(b, v0 + 1.2), pt(b, gv1 - 1), pt(a, gv1 - 1)],
            yt + 0.02,
          );
          box("hedge", pt, a, b, v0 + 0.3, v0 + 1.1, yt, yt + 1.1, "hedgeTop");
          for (let u = a + 3; u < b - 2; u += 7) {
            const f = frame(...pt(u, (v0 + gv1) / 2), 0);
            loft(
              [
                ring(f, 0, 0, 0.9, 8, yt),
                ring(f, 0, 0, 1.1, 8, yt + 4),
                ring(f, 0, 0, 0.05, 8, yt + 9 + ((u * 7) % 3)),
              ],
              "hedge",
              "hedgeTop",
              yt,
              false,
            );
          }
        }
        for (const u of [u0 + 1, u1 - 1]) {
          box(
            "marble",
            pt,
            u - 1,
            u + 1,
            v0 + 0.4,
            v0 + 2.4,
            yt,
            yt + 2.4,
            "travRoof",
          );
          statue(
            pt,
            u,
            v0 + 1.4,
            yt + 2.4,
            1,
            k === NT - 1 ? "goldR" : "bronzeP",
          );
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
          solid(
            box(
              "marble",
              pt,
              -6.5,
              6.5,
              va,
              va + run + 0.02,
              ys - 0.2,
              y1s,
              "travRoof",
            ),
            ys - 0.2,
            y1s,
          );
        }
        for (const sg of [-1, 1]) {
          const a = sg * 6.5,
            b = sg * 7.3;
          quad(
            "W:marble",
            P3(pt(a, sv0), ys + 1),
            P3(pt(a, v0), yt + 1),
            P3(pt(b, v0), yt + 1),
            P3(pt(b, sv0), ys + 1),
            Z2,
            Z2,
            Z2,
            Z2,
          );
        }
      }
      const yT = top(NT - 1);
      tholos(pt, 0, 16, 10, yT, true);
      for (const u of [-24, 24])
        for (const v of [14, 28]) {
          box(
            "marble",
            pt,
            u - 1.2,
            u + 1.2,
            v - 1.2,
            v + 1.2,
            yT,
            yT + 3,
            "travRoof",
          );
          statue(pt, u, v, yT + 3, 1.3, u > 0 === v > 20 ? "holoC" : "holoV");
        }
    } else if (mk.t === "mega") {
      /* The imperial megastructure: stacked rings of two-storey arcades, flaring at the foot like a cooling tower.
         Each tier's deck carries a ring of houses; behind the arches, galleries of lit shops; a temple on the summit. */
      const NT = 6,
        TH = 26,
        R0 = 218,
        RT = 92,
        rad = (k) => RT + (R0 - RT) * Math.pow(1 - k / NT, 2.4),
        cx = mk.x,
        cz = mk.y;
      const C = (r, y) => ring(frame(cx, cz, 0), 0, 0, r, 72, y),
        circ = (r) => {
          const q = [];
          for (let i = 0; i < 32; i++) {
            const a = (i / 32) * 2 * Math.PI;
            q.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
          }
          return q;
        };
      for (let k = 0; k < NT; k++) {
        const r = rad(k),
          rN = rad(k + 1),
          yb = g - 1 + k * TH,
          yd = yb + TH,
          n = Math.max(24, Math.round((2 * Math.PI * r) / 10.5));
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * 2 * Math.PI,
            a1 = ((i + 1) / n) * 2 * Math.PI,
            A = [cx + Math.cos(a0) * r, cz + Math.sin(a0) * r],
            B = [cx + Math.cos(a1) * r, cz + Math.sin(a1) * r];
          arcPanel(A, B, cx, cz, yb, 13, k % 2 ? "brickP" : "marble", k === 0);
          arcPanel(A, B, cx, cz, yb + 13, 13, "marble", false);
        }
        loft(
          [C(r - 6, yb), C(r - 6, yd)],
          pick(["arcR1", "arcR3", "arcR2"], hash2(k, cx)),
          "travRoof",
          yb,
          true,
        );
        ringFlat(cx, cz, r - 6.2, r, yb + 13, "loggiaDark");
        ringFlat(cx, cz, r - 6.2, r, yd - 0.15, "loggiaDark");
        ringFlat(cx, cz, Math.min(rN, r - 6.2), r + 0.6, yd, "travRoof");
        loft(
          [C(r + 0.7, yd - 0.9), C(r + 0.7, yd)],
          "marble",
          "travRoof",
          yd,
          true,
        );
        loft(
          [C(r + 0.75, yd - 1.6), C(r + 0.75, yd - 1.25)],
          k % 2 ? "neonV" : "neonG",
          "travRoof",
          yd,
          true,
        );
        loft(
          [C(r - 0.3, yd), C(r - 0.3, yd + 1.1)],
          "marble",
          "travRoof",
          yd,
          true,
        );
        solid(circ(r), yb, yd);
        // the town on this deck: wedge lots of tall houses with lanes between, a ring street between two rows on the wide decks,
        // a back street along the foot of the next tier, and the promenade on the arcade roof
        const back = rN + 6.2,
          front = r - 7,
          dep = front - back;
        const rows =
          k >= NT - 1
            ? []
            : dep > 28
              ? [
                  [back, back + (dep - 4.5) / 2, 1],
                  [front - (dep - 4.5) / 2, front, 0],
                ]
              : dep > 8
                ? [[back, front, 0]]
                : [];
        rows.forEach(([ri, ro, inner], rw) => {
          const n = Math.max(12, Math.round((2 * Math.PI * ro) / 12.5));
          for (let i = 0; i < n; i++) {
            const hh = hash2(i * 3.7 + k * 11 + rw * 5, cx * 0.1 + i);
            if (hh < 0.05) continue;
            const L0 = i % 3 === 0,
              L1 = (i + 1) % 3 === 0,
              gA = L0 ? 2.2 : 0.15,
              gB = L1 ? 2.2 : 0.15,
              a0 = (i / n) * 2 * Math.PI,
              a1 = ((i + 1) / n) * 2 * Math.PI;
            const P = (rr, an, off) => {
              const t = an + off / rr;
              return [cx + Math.cos(t) * rr, cz + Math.sin(t) * rr];
            };
            const base = inner ? 8 : k === 0 ? 5 : k === 1 ? 6 : 5,
              spread = inner ? 6 : 4,
              fl = base + ((hh * spread) | 0) + (hh > 0.88 ? 3 : 0),
              top = yd + 4.8 + (fl - 1) * 3.3 + hh * 0.5;
            const key = pick(
                [
                  "terraR",
                  "ochreR",
                  "travArch",
                  "brickArch",
                  "ochreArch",
                  "travR",
                ],
                hash2(hh, k + rw),
              ),
              arc = pick(["arcR1", "arcR3", "arcR2"], hh);
            // corners: outer-right, outer-left, inner-left, inner-right; street faces are the outer and inner ends, and the lane sides
            let poly = [
              P(ro, a0, gA),
              P(ri, a0, gA),
              P(ri, a1, -gB),
              P(ro, a1, -gB),
            ];
            const street = [false, true, false, true],
              lane = [L0, false, L1, false];
            const ar = polyArea(poly) > 0;
            const mid = [
              (poly[0][0] + poly[2][0]) / 2,
              (poly[0][1] + poly[2][1]) / 2,
            ];
            for (let j = 0; j < 4; j++) {
              const p = poly[j],
                q = poly[(j + 1) % 4],
                open = (j === 1 && inner) || j === 3 ? true : lane[j];
              // j=0 edge runs outer->inner on side a0; j=1 inner end; j=2 side a1; j=3 outer end
              const isStreet = j === 3 || j === 1 || lane[j];
              const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
              let nx = (q[1] - p[1]) / l,
                nz = -(q[0] - p[0]) / l;
              if (nx * (p[0] - mid[0]) + nz * (p[1] - mid[1]) < 0) {
                nx = -nx;
                nz = -nz;
              }
              wall(isStreet ? key : "party" + ((i + j) % 3), p, q, yd, top, yd);
              if (isStreet) {
                const pe = [p[0] + nx * 0.05, p[1] + nz * 0.05],
                  qe = [q[0] + nx * 0.05, q[1] + nz * 0.05];
                wall(arc, pe, qe, yd, yd + 4.8, yd);
                if (l > 4) door(pe, qe, [nx, nz], yd, 1.9, 3.2, "arcDoor", 0);
              }
            }
            flat(hh > 0.55 ? "garden" : "tile", poly, top);
            solid(poly, yd, top);
            if (hh > 0.7)
              for (const f of [0.3, 0.7]) {
                const pp = [
                  lerp(poly[3][0], poly[0][0], f),
                  lerp(poly[3][1], poly[0][1], f),
                ];
                box(
                  "pot",
                  frame(pp[0], pp[1], 0),
                  -0.3,
                  0.3,
                  -0.3,
                  0.3,
                  top,
                  top + 0.5,
                  "flowerR",
                );
              }
          }
        });
      }
      // grand stairs: two flights per tier hugging the face of the tier above, spiralling up from the street to the summit
      const flight = (R, aS, dir, y0, y1) => {
        const ri = R + 0.9,
          ro = R + 4.4,
          rm = (ri + ro) / 2,
          N = Math.ceil((y1 - y0) / 0.5),
          dy = (y1 - y0) / N,
          da = 0.9 / rm;
        const pc = (rr, an) => [cx + Math.cos(an) * rr, cz + Math.sin(an) * rr];
        for (let j = 0; j < N; j++) {
          const A0 = aS + dir * j * da,
            A1 = aS + dir * (j + 1) * da,
            yt = y0 + (j + 1) * dy,
            poly = [pc(ri, A0), pc(ro, A0), pc(ro, A1), pc(ri, A1)];
          flat("travRoof", poly, yt);
          wall("marble", poly[0], poly[1], yt - dy, yt, yt - dy);
          const ya = j >= 12 ? y0 + 4.8 : y0 - 0.3;
          if (yt - 0.8 > ya) wall("brickP", poly[1], poly[2], ya, yt - 0.8, ya);
          wall(
            "marble",
            poly[1],
            poly[2],
            Math.max(y0 - 0.3, yt - 0.8),
            yt + 1.05,
            yt,
          );
          solid(poly, y0 - 0.3, yt);
        }
        for (let j = 12; j < N; j += 6)
          wall(
            "arcR3",
            pc(ro, aS + dir * j * da),
            pc(ro, aS + dir * Math.min(N, j + 6) * da),
            y0 - 0.3,
            y0 + 4.8,
            y0,
          );
        const e0 = aS + dir * N * da;
        flat(
          "travRoof",
          [
            pc(R - 0.2, e0),
            pc(ro, e0),
            pc(ro, e0 + (dir * 2.2) / rm),
            pc(R - 0.2, e0 + (dir * 2.2) / rm),
          ],
          y1,
        );
        solid(
          [
            pc(R - 0.2, e0),
            pc(ro, e0),
            pc(ro, e0 + (dir * 2.2) / rm),
            pc(R - 0.2, e0 + (dir * 2.2) / rm),
          ],
          y1 - 1,
          y1,
        );
        for (const an of [aS, e0]) {
          const b = pc(ro - 0.4, an),
            q = frame(b[0], b[1], 0);
          box(
            "bronzeP",
            q,
            -0.35,
            0.35,
            -0.35,
            0.35,
            an === aS ? y0 : y1,
            (an === aS ? y0 : y1) + 2.6,
            "bronzeR",
          );
        }
      };
      for (let k = -1; k < NT - 1; k++) {
        const y0 = k < 0 ? g : g - 1 + (k + 1) * TH,
          y1 = g - 1 + (k + 2) * TH,
          R = rad(k + 1);
        for (const h of [0, Math.PI])
          flight(R, mk.a + (k + 1) * 1.15 + h, k & 1 ? 1 : -1, y0, y1);
      }
      // the summit: a porch temple of the empire, domed, on porphyry and gold
      const yTop = g - 1 + NT * TH;
      flat("travRoof", circ(RT), yTop);
      templeTower(
        "A",
        frame(cx, cz, mk.a),
        -17,
        17,
        -23,
        23,
        yTop,
        yTop - 1,
        75,
        0.3,
        0.9,
        false,
      );
      for (const ob of [
        [-30, -30],
        [30, -30],
        [-30, 30],
        [30, 30],
      ]) {
        const q = [cx + ob[0] * 1.6, cz + ob[1] * 1.6];
        if (Math.hypot(q[0] - cx, q[1] - cz) < RT - 6) {
          const pq = frame(q[0], q[1], 0);
          box("marble", pq, -2, 2, -2, 2, yTop, yTop + 1.5, "travRoof");
          loft(
            [
              [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ].map(([u, v]) => P3(pq(u, v), yTop + 1.5)),
              [
                [-0.6, -0.6],
                [0.6, -0.6],
                [0.6, 0.6],
                [-0.6, 0.6],
              ].map(([u, v]) => P3(pq(u, v), yTop + 22)),
            ],
            "granite",
            "goldR",
            yTop + 1.5,
            true,
          );
        }
      }
    } else if (mk.t === "amph") {
      /* The absorbed amphitheatre: two storeys of the old arena's arcades still stand; houses have grown into the ring
         above and behind them; the arena itself is an oval piazza with a fountain. */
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
        arcPanel(O0, O1, cx, cz, g - 1, 9.5, "marble", true, 1.2);
        arcPanel(O0, O1, cx, cz, g + 8.5, 9.5, "marble", false, 1.2);
        const Q0 = E(A - 2.6, B - 2.6, t0),
          Q1 = E(A - 2.6, B - 2.6, t1),
          I0 = E(Ai, Bi, t0),
          I1 = E(Ai, Bi, t1);
        flat("loggiaDark", [O0, O1, Q1, Q0], g + 8.5);
        flat("travRoof", [O0, O1, Q1, Q0], g + 18);
        if (i % 11 === 0) continue; // passages into the piazza
        const hh = hash2(i * 5.3, cx),
          fl = 5 + ((hh * 4) | 0),
          top = g + 4.8 + (fl - 1) * 3.3 + hh * 0.6,
          key = pick(
            ["ochreR", "terraR", "travArch", "ochreArch", "brickR"],
            hh,
          ),
          par = "party" + (i % 3);
        wall("loggiaDark", Q0, Q1, g - 1, g + 18, g);
        wall(key, Q0, Q1, g + 18, top, g + 18);
        wall(
          pick(["arcR1", "arcR3", "arcR2", "arcR3"], hash2(hh, 3)),
          I1,
          I0,
          g - 1,
          g + 4.8,
          g - 1,
        );
        wall(key, I1, I0, g + 4.8, top, g + 4.8);
        wall(par, Q1, I1, g - 1, top, g);
        wall(par, I0, Q0, g - 1, top, g);
        flat(hh > 0.7 ? "garden" : "tile", [Q0, Q1, I1, I0], top);
        solid([Q0, Q1, I1, I0], g - 1, top);
        if (hh > 0.55)
          box(
            "pot",
            frame(I0[0], I0[1], 0),
            -0.3,
            0.3,
            -0.3,
            0.3,
            top,
            top + 0.5,
            "flowerR",
          );
      }
      // neon rings round the old arcades: cyan along the top, purple between the storeys
      for (const [dd, y0n, y1n, nk] of [
        [0.25, g + 17.6, g + 18.05, "neonC"],
        [0.25, g + 8.6, g + 8.9, "neonV"],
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
          quad("W:" + nk, rA[i + 1], rA[i], rB[i], rB[i + 1], Z2, Z2, Z2, Z2);
          quad("W:" + nk, rA[i], rA[i + 1], rB[i + 1], rB[i], Z2, Z2, Z2, Z2);
        }
      }
      // a ring of holograms of the old games over the piazza
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * 2 * Math.PI + 0.26,
          q = E(Ai - 8, Bi - 8, t),
          f = frame(q[0], q[1], t + Math.PI / 2);
        loft(
          [ring(f, 0, 0, 1.6, 16, g), ring(f, 0, 0, 1.6, 16, g + 0.5)],
          "marble",
          "travRoof",
          g,
          true,
        );
        loft(
          [ring(f, 0, 0, 1.3, 16, g + 0.52), ring(f, 0, 0, 1.3, 16, g + 0.6)],
          k % 2 ? "neonV" : "neonC",
          "travRoof",
          g + 0.52,
          true,
        );
        statue(f, 0, 0, g + 0.6, 2.4, k % 2 ? "holoV" : "holoC");
      }
      // the piazza fountain
      const pq = frame(cx, cz, 0);
      box("marble", pq, -4, 4, -4, 4, g - 0.5, g + 0.7, "waterR");
      box("marble", pq, -0.6, 0.6, -0.6, 0.6, g + 0.7, g + 3.6, "travRoof");
      box("bronzeP", pq, -0.3, 0.3, -0.3, 0.3, g + 3.6, g + 5.4, "bronzeR");
    } else if (mk.t === "thermae") {
      /* Baths: a brick hall under a glass dome on a drum, apses with half-domes on the long sides, domed wings at each end,
         arched entrances along the front, steam from the vents */
      solid(
        box("brickArch", pt, -22, 22, -15, 15, g - 1.5, g + 20, "travRoof"),
        g - 1.5,
        g + 20,
      );
      box(
        "marble",
        pt,
        -22.6,
        22.6,
        -15.6,
        15.6,
        g + 19.2,
        g + 20.2,
        "travRoof",
      );
      wall("arcR3", pt(-21, -15.06), pt(21, -15.06), g, g + 4.8, g);
      wall("arcR3", pt(21, 15.06), pt(-21, 15.06), g, g + 4.8, g);
      for (const s of [-1, 1]) {
        solid(
          box(
            "brickR",
            pt,
            s > 0 ? 22 : -34,
            s > 0 ? 34 : -22,
            -12,
            12,
            g - 1.5,
            g + 12,
            "travRoof",
          ),
          g - 1.5,
          g + 12,
        );
        domeAt(pt, s * 28, 0, 6.5, g + 12, "brickP");
        box(
          "goldR",
          pt,
          s * 28 - 0.5,
          s * 28 + 0.5,
          -0.5,
          0.5,
          g + 18.3,
          g + 20,
          "glazedGold",
        );
        // apse: a half-dome on each long side
        const half = [0, 0.4, 0.8, 1.15, 1.45].map((a) => {
          const R = 9 * Math.cos(a) + 0.05,
            y = g + 20 + 9 * Math.sin(a),
            q = [];
          for (let j = 0; j <= 10; j++) {
            const t = (j / 10) * Math.PI,
              pp = pt(R * Math.cos(t), s * (15 + R * Math.sin(t)));
            q.push([pp[0], y, pp[1]]);
          }
          return q;
        });
        loft(half, "brickP", "travRoof", g + 20, true);
        for (let j = 0; j < 4; j++) {
          const vx = pt(s * 30, -8 + j * 5.3),
            wt = g + 12 + 1 + j * 0.2;
          for (let q = 0; q < 4; q++)
            puff(vx[0], wt + 2 + q * 3.2, vx[1], 1.2 + q * 0.7);
        }
      }
      loft(
        [ring(pt, 0, 0, 12.5, 24, g + 20), ring(pt, 0, 0, 12.5, 24, g + 26)],
        "glassRB",
        "travRoof",
        g + 20,
      );
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * 2 * Math.PI;
        column(
          pt,
          Math.cos(a) * 13.3,
          Math.sin(a) * 13.3,
          g + 20,
          g + 26,
          0.42,
        );
      }
      domeAt(pt, 0, 0, 13, g + 26.5, "glassR");
      for (const [r, y, k] of [
        [12.6, g + 20.2, "neonC"],
        [13.9, g + 26.65, "neonV"],
      ]) {
        const ra = ring(pt, 0, 0, r, 32, y),
          rb = ring(pt, 0, 0, r, 32, y + 0.35);
        for (let i = 0; i < 32; i++) {
          const j = (i + 1) % 32;
          quad("W:" + k, ra[i], ra[j], rb[j], rb[i], Z2, Z2, Z2, Z2);
          quad("W:" + k, ra[j], ra[i], rb[i], rb[j], Z2, Z2, Z2, Z2);
        }
      }
      box("marble", pt, -20, 20, -24.5, -16.5, g - 0.6, g + 0.5, "travRoof");
      flat(
        "aquaGlow",
        [pt(-19.2, -23.7), pt(19.2, -23.7), pt(19.2, -17.3), pt(-19.2, -17.3)],
        g + 0.55,
      );
      for (let u = -32; u <= 32; u += 4)
        if (Math.abs(u) > 21) column(pt, u, -23.5, g, g + 7, 0.4);
      for (const u of [-22, 22]) statue(pt, u, -20, g, 1.2, "marble");
      loft(
        [ring(pt, 0, 0, 13.8, 24, g + 26), ring(pt, 0, 0, 13.8, 24, g + 26.6)],
        "marble",
        "travRoof",
        g + 26,
        true,
      );
      loft(
        [ring(pt, 0, 0, 2, 12, g + 39), ring(pt, 0, 0, 2, 12, g + 43)],
        "goldR",
        "glazedGold",
        g + 39,
        true,
      );
      for (let q = 0; q < 5; q++) {
        const c = pt(0, 0);
        puff(c[0], g + 45 + q * 3.5, c[1], 1.4 + q * 0.8);
      }
      decal(
        "in" + (((mk.x * 3 + mk.y) | 0) % INSCR.length),
        pt,
        -16,
        16,
        -15.7,
        g + 16.5,
        g + 18.9,
      );
    } else if (mk.t === "obelisk") {
      for (let s = 0; s < 3; s++)
        box(
          "marble",
          pt,
          -4 + s,
          4 - s,
          -4 + s,
          4 - s,
          g - 1 + s * 0.8,
          g - 0.2 + s * 0.8,
          "travRoof",
        );
      solid(
        box("porphyry", pt, -1.8, 1.8, -1.8, 1.8, g + 1.4, g + 5.4, "travRoof"),
        g - 1,
        g + 5.4,
      );
      const sq = (k, y) =>
        [
          [-k, -k],
          [k, -k],
          [k, k],
          [-k, k],
        ].map(([u, v]) => P3(pt(u, v), y));
      loft(
        [sq(1.3, g + 5.4), sq(0.85, g + 34)],
        "granite",
        "goldR",
        g + 5.4,
        true,
      );
      loft(
        [sq(0.85, g + 34), sq(0.04, g + 36.2)],
        "goldR",
        "goldR",
        g + 34,
        true,
      );
      for (const [a, b] of [
        [
          [-1.85, -1.86],
          [1.85, -1.86],
        ],
        [
          [1.86, -1.85],
          [1.86, 1.85],
        ],
        [
          [1.85, 1.86],
          [-1.85, 1.86],
        ],
        [
          [-1.86, 1.85],
          [-1.86, -1.85],
        ],
      ])
        neonQuad("neonV", pt(...a), pt(...b), g + 5.0, g + 5.3);
    } else if (mk.t === "basilica") {
      /* A basilica hall raised onto the viaduct: the line runs up the nave between colonnades, the apse closes the far end.
         It turns to follow the nearest rail line and sits at that line's height. */
      const rl = railNear(mk.x, mk.y, 50)[0],
        o = rl && W3.profiles.find((q) => q.p === rl.p),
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
      const base = box("brickArch", Q, -HL, HL, -W, W, g - 1.5, yF, null);
      solid(base, g - 1.5, yF);
      flat("travRoof", base, yF);
      for (const sg of [-1, 1]) {
        // aisle walls, lean-to roofs, clerestory, the nave colonnades
        wall("travArch", Q(-HL, sg * W), Q(HL, sg * W), yF, yA, yF);
        solid(
          [
            Q(-HL, sg * W),
            Q(HL, sg * W),
            Q(HL, sg * (W - 0.8)),
            Q(-HL, sg * (W - 0.8)),
          ],
          yF,
          yA,
        );
        quad(
          "R:tile",
          P3(Q(-HL, sg * (W + 0.8)), yA),
          P3(Q(HL, sg * (W + 0.8)), yA),
          P3(Q(HL, sg * NW), yA + 4.5),
          P3(Q(-HL, sg * NW), yA + 4.5),
          Z2,
          Z2,
          Z2,
          Z2,
        );
        wall(
          "travArch",
          Q(-HL, sg * NW),
          Q(HL, sg * NW),
          yA + 4.5,
          yC,
          yA + 4.5,
        );
        neonQuad(
          "neonT",
          Q(-HL, sg * (W + 0.06)),
          Q(HL, sg * (W + 0.06)),
          yA - 0.7,
          yA - 0.4,
        );
        quad(
          "R:tile",
          P3(Q(-HL - 1, sg * (NW + 1)), yC),
          P3(Q(HL + 1, sg * (NW + 1)), yC),
          P3(Q(HL + 1, 0), yR),
          P3(Q(-HL - 1, 0), yR),
          Z2,
          Z2,
          Z2,
          Z2,
        );
        for (let u = -HL + 4; u <= HL - 3; u += 6.5)
          column(Q, u, sg * NW, yP, yA + 4.5, 0.6);
        box(
          "marble",
          Q,
          -HL,
          HL,
          sg > 0 ? NW - 0.7 : -NW - 0.7,
          sg > 0 ? NW + 0.7 : -NW + 0.7,
          yA + 4.5,
          yA + 5.6,
          "travRoof",
        );
        flat(
          "travRoof",
          [
            Q(-HL, sg * (NW + 0.7)),
            Q(HL, sg * (NW + 0.7)),
            Q(HL, sg * (W - 0.8)),
            Q(-HL, sg * (W - 0.8)),
          ],
          yP,
        );
        solid(
          [
            Q(-HL, sg * (NW + 0.7)),
            Q(HL, sg * (NW + 0.7)),
            Q(HL, sg * (W - 0.8)),
            Q(-HL, sg * (W - 0.8)),
          ],
          yF,
          yP,
        );
        for (let u = -HL + 6; u < HL - 4; u += 13)
          box(
            "neonG",
            Q,
            u - 0.3,
            u + 0.3,
            sg * (NW - 3) - 0.3,
            sg * (NW - 3) + 0.3,
            yA - 1,
            yA - 0.4,
            null,
          );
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
      extrudeV(sh, 1.6, E, -0.8, yF, "marble");
      quad(
        "W:marble",
        P3(Q(-HL - 0.9, -NW - 1), yC),
        P3(Q(-HL - 0.9, NW + 1), yC),
        P3(Q(-HL - 0.9, 0), yR),
        P3(Q(-HL - 0.9, 0), yR),
        Z2,
        Z2,
        Z2,
        Z2,
      );
      IMP = true;
      for (const v of [-NW + 1, -10.4, 10.4, NW - 1])
        column(Q, -HL - 1.6, v, yF + 0.2, yA + 4.5, 0.75);
      IMP = false;
      decal(
        "in" + (((mk.x + mk.y * 5) | 0) % INSCR.length),
        Q,
        -NW + 1,
        NW - 1,
        -HL - 1.7,
        yA + 6,
        yA + 8.8,
        -1,
      );
      if (true) {
        const k = bk("W:neonT");
        for (let j = 0; j < 14; j++) {
          const a0 = (j / 14) * Math.PI,
            a1 = ((j + 1) / 14) * Math.PI,
            P = (a, e) => {
              const q = Q(-HL - 0.85, Math.cos(a) * (8.5 + e));
              return [q[0], yF + 8 + Math.sin(a) * (8.5 + e), q[1]];
            };
          quad(
            "W:neonT",
            P(a0, 0.1),
            P(a1, 0.1),
            P(a1, 0.45),
            P(a0, 0.45),
            Z2,
            Z2,
            Z2,
            Z2,
          );
        }
      }
      // the far end: closed aisles and the apse with its half-dome, a colossal bronze figure and the golden milestone
      for (const sg of [-1, 1])
        wall("travArch", Q(HL, sg * NW), Q(HL, sg * W), yF, yA, yF);
      wall("marble", Q(HL, -NW), Q(HL, NW), yA + 4.5, yC, yA + 4.5);
      const ap = [];
      for (let j = 0; j <= 12; j++) {
        const t = -Math.PI / 2 + (j / 12) * Math.PI;
        ap.push(Q(HL + Math.cos(t) * NW, Math.sin(t) * NW));
      }
      for (let j = 0; j < 12; j++) {
        wall("travArch", ap[j], ap[j + 1], yF, yA + 4.5, yF);
        solid([ap[j], ap[j + 1], Q(HL, 0)], yF, yP - 0.6);
      }
      const half = [0, 0.4, 0.8, 1.15, 1.45].map((a) => {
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
      loft(half, "brickP", "travRoof", yA + 4.5, true);
      flat("travRoof", ap.concat([Q(HL, 0)]), yP - 0.6);
      box("marble", Q, HL + 4, HL + 8, -2.5, 2.5, yP - 0.6, yP + 3, "travRoof");
      box("bronzeP", Q, HL + 5, HL + 7, -1.4, 1.4, yP + 3, yP + 13, "bronzeR");
      box(
        "goldR",
        Q,
        HL + 5.6,
        HL + 6.4,
        -0.4,
        0.4,
        yP + 13,
        yP + 15,
        "glazedGold",
      );
      {
        const mq = Q(HL - 3, 0),
          mf = frame(mq[0], mq[1], 0);
        loft(
          [ring(mf, 0, 0, 0.9, 12, yP), ring(mf, 0, 0, 0.75, 12, yP + 3.2)],
          "goldR",
          "glazedGold",
          yP,
          true,
        );
      }
      box("neonG", Q, HL - 0.6, HL - 0.3, -6, 6, yA + 1, yA + 3.4, null);
    } else if (mk.t === "rotunda") {
      /* A domed drum the lines pass through: arched openings wherever a line crosses the wall, an oculus at the top */
      const lines = railNear(mk.x, mk.y, 40).map((r) => {
        const o = W3.profiles.find((q) => q.p === r.p);
        return { ang: r.ang, d: o ? o.pr.d[Math.min(r.i, o.pr.n - 1)] : g + 8 };
      });
      const RD = 26,
        hiD = lines.length ? Math.max(...lines.map((l) => l.d)) : g + 8,
        yTop = hiD + 16,
        cq = frame(mk.x, mk.y, 0),
        n = 48,
        op = Math.asin(7.5 / RD);
      const cut = (a) => {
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
          if (c0 > y) wall(y < g + 4 ? "travArch" : "travArch", A, B, y, c0, g);
          y = Math.max(y, c1);
        }
        wall("travArch", A, B, y, yTop, g);
        if (!cs.length || cs[0][0] > g + 5)
          solid(
            [
              A,
              B,
              cq(Math.cos(a1) * (RD - 1.2), Math.sin(a1) * (RD - 1.2)),
              cq(Math.cos(a0) * (RD - 1.2), Math.sin(a0) * (RD - 1.2)),
            ],
            g - 1,
            cs.length ? cs[0][0] : yTop,
          );
      }
      for (let j = 0; j < 16; j++) {
        const a = (j / 16) * 2 * Math.PI;
        if (!cut(a).length)
          column(
            cq,
            Math.cos(a) * (RD + 1.1),
            Math.sin(a) * (RD + 1.1),
            g - 0.5,
            Math.min(yTop - 1, g + 16),
            0.8,
          );
      }
      loft(
        [
          ring(cq, 0, 0, RD + 2.1, 40, g + 15.6),
          ring(cq, 0, 0, RD + 2.1, 40, g + 17),
        ],
        "marble",
        "travRoof",
        g + 15.6,
        true,
      );
      ringFlat(mk.x, mk.y, RD, RD + 2.1, g + 15.6, "loggiaDark");
      ringFlat(mk.x, mk.y, RD, RD + 2.1, g + 17, "tile");
      loft(
        [
          ring(cq, 0, 0, RD + 1.4, 40, yTop - 1.2),
          ring(cq, 0, 0, RD + 1.4, 40, yTop),
        ],
        "marble",
        "travRoof",
        yTop - 1.2,
        true,
      );
      loft(
        [
          ring(cq, 0, 0, RD + 1.45, 40, yTop - 2),
          ring(cq, 0, 0, RD + 1.45, 40, yTop - 1.6),
        ],
        "neonT",
        "travRoof",
        yTop - 2,
        true,
      );
      loft(
        [0, 0.3, 0.6, 0.9, 1.15, 1.32].map((a) =>
          ring(
            cq,
            0,
            0,
            RD * Math.cos(a) + 0.08,
            32,
            yTop + RD * 0.8 * Math.sin(a),
          ),
        ),
        "goldR",
        "glazedGold",
        yTop,
        true,
      );
      const yO = yTop + RD * 0.8 * Math.sin(1.32);
      loft(
        [
          ring(cq, 0, 0, RD * Math.cos(1.32) + 0.3, 24, yO),
          ring(cq, 0, 0, RD * Math.cos(1.32) + 0.3, 24, yO + 0.8),
        ],
        "neonC",
        "travRoof",
        yO,
        true,
      );
      decal(
        "in" + (((mk.x * 2 + mk.y) | 0) % INSCR.length),
        frame(mk.x, mk.y, (lines[0] ? lines[0].ang : 0) + Math.PI / 2),
        -14,
        14,
        -RD - 0.15,
        yTop - 6.5,
        yTop - 3.2,
        -1,
      );
      for (const a of [0.35, 0.35 + Math.PI]) {
        const b = (lines[0] ? lines[0].ang : 0) + a,
          p = cq(Math.cos(b) * RD, Math.sin(b) * RD),
          q = cq(Math.cos(b + 0.25) * RD, Math.sin(b + 0.25) * RD);
        door(
          p,
          q,
          [Math.cos(b + 0.12), Math.sin(b + 0.12)],
          g,
          3,
          4.2,
          "arcDoor",
          0,
        );
      }
    } else if (mk.t === "nymph") {
      /* Nymphaeum: a fountain wall with two rows of niches and statues, columns between, water falling into a long basin */
      solid(
        box("travR", pt, -20, 20, 2, 7, g - 1, g + 23, "travRoof"),
        g - 1,
        g + 23,
      );
      wall("loggiaDark", pt(-19, 1.98), pt(19, 1.98), g, g + 18, g);
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(40, 0);
      sh.lineTo(40, 23);
      sh.lineTo(0, 23);
      sh.lineTo(0, 0);
      for (const [yb, hN] of [
        [2.5, 7],
        [11, 6.5],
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
      extrudeV(sh, 1.0, (u, v) => pt(u - 20, v), 1, g - 1, "marble");
      for (const [yb, hN] of [
        [2.5, 7],
        [11, 6.5],
      ])
        for (let c = 0; c < 5; c++) {
          const uc = -20 + 2.4 + c * 7.4 + 2.1,
            y0 = g - 1 + yb;
          box(
            "marble",
            pt,
            uc - 0.8,
            uc + 0.8,
            1.2,
            2.0,
            y0,
            y0 + 0.9,
            "travRoof",
          );
          box(
            "bronzeP",
            pt,
            uc - 0.45,
            uc + 0.45,
            1.4,
            1.9,
            y0 + 0.9,
            y0 + 3.5,
            "bronzeR",
          );
          box(
            "bronzeP",
            pt,
            uc - 0.25,
            uc + 0.25,
            1.45,
            1.85,
            y0 + 3.5,
            y0 + 4.1,
            "bronzeR",
          );
          quad(
            "W:fall",
            P3(pt(uc - 0.7, 0.95), y0),
            P3(pt(uc + 0.7, 0.95), y0),
            P3(pt(uc + 0.7, 0.9), g + 0.6),
            P3(pt(uc - 0.7, 0.9), g + 0.6),
            Z2,
            Z2,
            Z2,
            Z2,
          );
        }
      for (let c = 0; c <= 5; c++) {
        const u = -20 + 1.2 + c * 7.4;
        column(pt, Math.min(18.8, u), 0.5, g - 1, g + 18.5, 0.45);
      }
      decal(
        "in" + (((mk.x + mk.y * 7) | 0) % INSCR.length),
        pt,
        -17,
        17,
        0.95,
        g + 19,
        g + 22,
      );
      for (const [a, b] of [
        [
          [-22, -8],
          [22, -8],
        ],
        [
          [22, -8],
          [22, 1],
        ],
        [
          [-22, 1],
          [-22, -8],
        ],
      ])
        wall("marble", pt(...a), pt(...b), g - 0.5, g + 0.9, g);
      flat(
        "travRoof",
        [pt(-22.4, -8.4), pt(22.4, -8.4), pt(22.4, -7.6), pt(-22.4, -7.6)],
        g + 0.9,
      );
      flat(
        "waterR",
        [pt(-22, -8), pt(22, -8), pt(22, 1.5), pt(-22, 1.5)],
        g + 0.6,
      );
      // the square in front: paving, colonnades down both sides, holograms on plinths, braziers, a neon line along the basin
      flat(
        "travRoof",
        [pt(-25, -31), pt(25, -31), pt(25, -8.5), pt(-25, -8.5)],
        g + 0.08,
      );
      for (const sg of [-1, 1]) {
        const u = sg * 23.5;
        for (let v = -30; v <= -10; v += 4) column(pt, u, v, g, g + 8, 0.45);
        box(
          "marble",
          pt,
          u - 1.2,
          u + 1.2,
          -30.8,
          -9.2,
          g + 8,
          g + 9,
          "travRoof",
        );
        loft(
          [
            ring(pt, sg * 12, -22, 1.4, 16, g),
            ring(pt, sg * 12, -22, 1.4, 16, g + 0.7),
          ],
          "marble",
          "travRoof",
          g,
          true,
        );
        statue(pt, sg * 12, -22, g + 0.7, 1.4, sg < 0 ? "holoC" : "holoV");
        brazier(pt, sg * 18, -10, g);
        brazier(pt, sg * 18, -29, g);
      }
      neonQuad("neonC", pt(22.4, -8.45), pt(-22.4, -8.45), g + 0.55, g + 0.85);
    } else if (mk.t === "mast") {
      // the imperial palace: terraced gardens, then a round tower ringed by colonnades, a bronze dome and a spire
      const T = [
        [46, 38],
        [40, 32],
        [33, 26],
      ];
      T.forEach(([a, b], k) => {
        const ya = k ? g + 6 * k : g - 2,
          yz = g + 6 * (k + 1);
        solid(
          box(k ? "travR" : "brickR", pt, -a, a, -b, b, ya, yz, "garden"),
          ya,
          yz,
        );
        box(
          "marble",
          pt,
          -a - 0.4,
          a + 0.4,
          -b - 0.4,
          b + 0.4,
          yz - 0.5,
          yz,
          "travRoof",
        );
        for (const s of [-1, 1]) {
          box(
            "hedge",
            pt,
            -a + 1,
            a - 1,
            s * (b - 1.6) - 0.5,
            s * (b - 1.6) + 0.5,
            yz,
            yz + 1,
            "hedge",
          );
          box(
            "hedge",
            pt,
            s * (a - 1.6) - 0.5,
            s * (a - 1.6) + 0.5,
            -b + 1,
            b - 1,
            yz,
            yz + 1,
            "hedge",
          );
        }
      });
      for (let s = 0; s < 8; s++)
        box(
          "marble",
          pt,
          -8,
          8,
          -38 - 12 + 1.5 * s,
          -38,
          g - 2,
          g + 0.75 * (s + 1),
          "travRoof",
        );
      door(
        pt(-46, -38),
        pt(46, -38),
        [pt(0, -1)[0] - mk.x, pt(0, -1)[1] - mk.y],
        g,
        4.5,
        5.5,
        "arcDoor",
        0,
      );
      const C = (R, y) => ring(pt, 0, 0, R, 24, y),
        yb = g + 18;
      const seg = (y0, y1, r0, r1, k) => {
        loft([C(r0, y0), C(r1, y1)], k, "travRoof", y0);
        loft(
          [C(r1 + 0.6, y1), C(r1 + 0.6, y1 + 0.9)],
          "neonV",
          "travRoof",
          y1,
          true,
        );
      };
      const loggia = (y0, h, rc, rcol, n) => {
        loft([C(rc, y0), C(rc, y0 + h)], "loggiaDark", "travRoof", y0);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * Math.PI;
          column(pt, Math.cos(a) * rcol, Math.sin(a) * rcol, y0, y0 + h, 0.8);
        }
        loft(
          [C(rcol + 1.6, y0 + h), C(rcol + 1.6, y0 + h + 2)],
          "marble",
          "travRoof",
          y0 + h,
        );
      };
      seg(yb, yb + 72, 24, 22, "travR");
      loggia(yb + 73, 12, 18, 21.5, 18);
      seg(yb + 87, yb + 172, 21, 18, "glassRB");
      loggia(yb + 173, 10, 15, 17.2, 14);
      seg(yb + 185, yb + 244, 17, 15, "goldGlass");
      const yd = yb + 245.5;
      loft(
        [C(16.4, yb + 244), C(16.4, yd)],
        "marble",
        "travRoof",
        yb + 244,
        true,
      );
      loft(
        [0, 0.35, 0.7, 1.05, 1.35, 1.52].map((a) =>
          C(15 * Math.cos(a) + 0.3, yd + 15 * Math.sin(a)),
        ),
        "bronzeP",
        "bronzeR",
        yd,
        true,
      );
      loft(
        [C(2.6, yd + 14.8), C(2.6, yd + 23)],
        "trimGold",
        "glazedGold",
        yd,
        true,
      );
      loft([C(0.5, yd + 23), C(0.06, yd + 62)], "metal", "dark", yd, true);
    }
  };
