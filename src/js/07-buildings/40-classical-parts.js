  /* ----- classical parts ----- */
  const ring = (pt, u, v, r, n, y) => {
    const p = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI,
        q = pt(u + Math.cos(a) * r, v + Math.sin(a) * r);
      p.push([q[0], y, q[1]]);
    }
    return p;
  };
  let IMP = false;
  const column = (pt, u, v, yb, yt, r) => {
    const q = pt(u, v),
      e = pt(u + 1, v);
    W3.rcols.push([
      q[0],
      q[1],
      yb,
      yt,
      r,
      IMP ? 1 : 0,
      Math.atan2(-(e[1] - q[1]), e[0] - q[0]),
    ]);
    solid(
      ring(pt, u, v, r * 1.1, 6, 0).map((q) => [q[0], q[2]]),
      yb,
      yt,
    );
  };
  // a gable roof whose ridge runs from the front (vf) to the back (vb), with a triangular pediment at each end
  const pediment = (pt, ua, ub, vf, vb, y, hp, roofKey) => {
    const um = (ua + ub) / 2,
      Q = (u, v, yy) => P3(pt(u, v), yy),
      kw = bk("W:marble");
    for (const v of [vf, vb])
      tri3(kw, Q(ua, v, y), Q(ub, v, y), Q(um, v, y + hp), Z2, Z2, Z2);
    quad(
      "R:" + roofKey,
      Q(ua - 0.5, vf - 0.5, y - 0.2),
      Q(um, vf - 0.5, y + hp),
      Q(um, vb + 0.5, y + hp),
      Q(ua - 0.5, vb + 0.5, y - 0.2),
      Z2,
      Z2,
      Z2,
      Z2,
    );
    quad(
      "R:" + roofKey,
      Q(ub + 0.5, vf - 0.5, y - 0.2),
      Q(ub + 0.5, vb + 0.5, y - 0.2),
      Q(um, vb + 0.5, y + hp),
      Q(um, vf - 0.5, y + hp),
      Z2,
      Z2,
      Z2,
      Z2,
    );
    box("marble", pt, ua, ub, vf, vb, y - 0.9, y, null);
  };
  // a tower shaft in three setbacks, each with a travertine cornice, ending in a bronze pyramid and a spire
  /* a round temple like the tholos at Delphi: steps, a ring of columns, a low cone of tiles over them, a drum, a steeper cone */
  const tholos = (pt, uc, vc, R, y, gold) => {
    const C = (r, yy, n) => ring(pt, uc, vc, r, n || 24, yy);
    for (let k = 0; k < 3; k++)
      loft(
        [
          C(R + 1.6 - k * 0.6, y + k * 0.4),
          C(R + 1.6 - k * 0.6, y + (k + 1) * 0.4),
        ],
        "marble",
        "travRoof",
        y + k * 0.4,
        true,
      );
    const y1 = y + 1.2,
      Hc = R * 0.95 + 1.5,
      nc = Math.max(10, Math.round((2 * Math.PI * R) / 3.2)),
      yE = y1 + Hc;
    for (let k = 0; k < nc; k++) {
      const a = (k / nc) * 2 * Math.PI;
      column(
        pt,
        uc + Math.cos(a) * R,
        vc + Math.sin(a) * R,
        y1,
        yE,
        Math.max(0.3, R * 0.065),
      );
    }
    loft(
      [C(R * 0.62, y1), C(R * 0.62, yE + R * 0.75)],
      "marble",
      "travRoof",
      y1,
    );
    loft(
      [C(R + 0.45, yE), C(R + 0.45, yE + 0.9)],
      "marble",
      "travRoof",
      yE,
      true,
    );
    loft(
      [C(R + 0.8, yE + 0.9), C(R * 0.6, yE + 0.9 + R * 0.3)],
      "tileC",
      "travRoof",
      yE + 0.9,
    );
    const yD = yE + R * 0.75;
    loft(
      [C(R * 0.68, yD), C(R * 0.68, yD + 0.5)],
      "marble",
      "travRoof",
      yD,
      true,
    );
    loft(
      [C(R * 0.7, yD + 0.5), C(0.08, yD + 0.5 + R * 0.45)],
      gold ? "goldR" : "tileC",
      gold ? "glazedGold" : "travRoof",
      yD + 0.5,
    );
    box(
      "goldR",
      pt,
      uc - 0.2,
      uc + 0.2,
      vc - 0.2,
      vc + 0.2,
      yD + 0.4 + R * 0.45,
      yD + 1.6 + R * 0.45,
      "glazedGold",
    );
  };
  /* a gilded eagle, wings half open */
  const eagle = (pt, u, v, y, s) => {
    s = s || 1;
    box(
      "goldR",
      pt,
      u - 0.35 * s,
      u + 0.35 * s,
      v - 0.5 * s,
      v + 0.5 * s,
      y,
      y + 1.5 * s,
      "glazedGold",
    );
    box(
      "goldR",
      pt,
      u - 1.7 * s,
      u + 1.7 * s,
      v - 0.12 * s,
      v + 0.12 * s,
      y + 1.0 * s,
      y + 1.45 * s,
      "glazedGold",
    );
    box(
      "goldR",
      pt,
      u - 0.22 * s,
      u + 0.22 * s,
      v - 0.75 * s,
      v - 0.35 * s,
      y + 1.5 * s,
      y + 1.95 * s,
      "glazedGold",
    );
  };
  /* a standing figure in a cloak with a raised arm and a standard, about 4 m tall at s = 1 */
  const statue = (pt, u, v, y, s, key) => {
    key = key || "bronzeP";
    const rk =
        key === "goldR"
          ? "glazedGold"
          : key === "marble"
            ? "travRoof"
            : key.startsWith("holo")
              ? key
              : "bronzeR",
      B = (a, b, c, d, e, f) =>
        box(
          key,
          pt,
          u + a * s,
          u + b * s,
          v + c * s,
          v + d * s,
          y + e * s,
          y + f * s,
          rk,
        );
    B(-0.42, -0.08, -0.25, 0.25, 0, 1.75);
    B(0.08, 0.42, -0.25, 0.25, 0, 1.75);
    B(-0.58, 0.58, -0.32, 0.32, 1.7, 3.1);
    B(-0.66, 0.66, 0.18, 0.42, 0.7, 3.05);
    B(-0.24, 0.24, -0.24, 0.24, 3.15, 3.75);
    B(0.58, 0.8, -0.14, 0.14, 2.6, 4.25);
    B(-0.82, -0.6, -0.16, 0.16, 1.9, 3.0);
    B(0.66, 0.72, -0.04, 0.04, 1.6, 5.4);
  };
  /* a fire bowl on a bronze stand */
  const brazier = (pt, u, v, y) => {
    box(
      "bronzeP",
      pt,
      u - 0.15,
      u + 0.15,
      v - 0.15,
      v + 0.15,
      y,
      y + 0.9,
      null,
    );
    box(
      "bronzeP",
      pt,
      u - 0.55,
      u + 0.55,
      v - 0.55,
      v + 0.55,
      y + 0.9,
      y + 1.25,
      "bronzeR",
    );
    box(
      "neonT",
      pt,
      u - 0.35,
      u + 0.35,
      v - 0.35,
      v + 0.35,
      y + 1.25,
      y + 1.75,
      null,
    );
  };
  /* A tower built over two thousand years: an ancient base of stacked arcades, Renaissance palazzo storeys, 1920s setbacks,
     a glass top. A thin dark glass seam with a neon line marks where each age was built on the last. Some skip ages. */
  const eraTower = (pt, u0, u1, v0, v1, yF, y0, H, hs, hs2) => {
    const VAR = [
        ["A", "R", "D", "F"],
        ["A", "R", "D", "F"],
        ["A", "F"],
        ["R", "D", "F"],
        ["A", "D", "F"],
      ],
      eras = VAR[Math.floor(hs * 50) % 5];
    let a0 = u0,
      a1 = u1,
      b0 = v0,
      b1 = v1,
      y = yF;
    const yEnd = yF + Math.max(H, 60);
    solid(box("blockStone", pt, a0, a1, b0, b1, y0, yF, "travRoof"), y0, yF);
    const faces = (d) => [
      [pt(a0 - d, b0 - d), pt(a1 + d, b0 - d)],
      [pt(a1 + d, b0 - d), pt(a1 + d, b1 + d)],
      [pt(a1 + d, b1 + d), pt(a0 - d, b1 + d)],
      [pt(a0 - d, b1 + d), pt(a0 - d, b0 - d)],
    ];
    const band = (y1, y2, d, key) => {
      for (const [p0, p1, q0, q1] of [
        [a0 - d, a1 + d, b0 - d, b0 + 0.3],
        [a0 - d, a1 + d, b1 - 0.3, b1 + d],
        [a0 - d, a0 + 0.3, b0, b1],
        [a1 - 0.3, a1 + d, b0, b1],
      ])
        box(key || "marble", pt, p0, p1, q0, q1, y1, y2, "travRoof");
    };
    const seam = () => {
      box(
        "glassRB",
        pt,
        a0 + 0.5,
        a1 - 0.5,
        b0 + 0.5,
        b1 - 0.5,
        y,
        y + 1.3,
        "travRoof",
      );
      for (const [p, q] of faces(-0.45))
        neonQuad("neonC", p, q, y + 0.5, y + 0.75);
      y += 1.3;
    };
    const inset = (d) => {
      if (a1 - a0 - 2 * d > 8 && b1 - b0 - 2 * d > 8) {
        a0 += d;
        a1 -= d;
        b0 += d;
        b1 -= d;
      }
    };
    eras.forEach((e, ei) => {
      const last = ei === eras.length - 1;
      if (e === "A") {
        // four ancient levels: three arcades in stacked orders and a low attic; stained, patched, ivy on the corners, a broken cornice corner
        const hA = 19.5;
        solid(
          box("blockStone", pt, a0, a1, b0, b1, y, y + hA, "travRoof"),
          y,
          y + hA,
        );
        for (let k = 0; k < 3; k++) {
          for (const [p, q] of faces(0.06))
            wall(
              k === 0 ? "arcR3" : "arcR1",
              p,
              q,
              y + k * 5.5,
              y + (k + 1) * 5.5 - 0.4,
              y + k * 5.5,
            );
          band(y + (k + 1) * 5.5 - 0.45, y + (k + 1) * 5.5, 0.3);
        }
        decal(
          "in" + (((u0 * 7 + v1) | 0) % INSCR.length),
          pt,
          a0 + 2,
          a1 - 2,
          b0 - 0.08,
          y + 17,
          y + 19.3,
        );
        band(y + hA - 0.3, y + hA + 0.2, 0.45);
        wall(
          "vine",
          pt(a0 - 0.1, b0 - 0.1),
          pt(a0 + 2.6, b0 - 0.1),
          y,
          y + 12,
          y,
        );
        wall(
          "vine",
          pt(a1 + 0.1, b1 - 2.6),
          pt(a1 + 0.1, b1 + 0.1),
          y,
          y + 9,
          y,
        );
        box(
          "brickR",
          pt,
          a1 - 6,
          a1 - 3,
          b0 - 0.12,
          b0,
          y + 7,
          y + 10,
          "travRoof",
        );
        y += hA + 0.2;
        if (!last) {
          seam();
          inset(1);
        }
      } else if (e === "R") {
        // Renaissance palazzo storeys in ochre: a string course, a heavy projecting cornice
        const hR = 15;
        solid(
          box(
            pick(["ochreR", "travR", "terraR"], hs2),
            pt,
            a0,
            a1,
            b0,
            b1,
            y,
            y + hR,
            "travRoof",
          ),
          y,
          y + hR,
        );
        band(y + 5.4, y + 5.8, 0.25);
        band(y + hR - 1.2, y + hR, 0.9);
        y += hR;
        if (!last) {
          seam();
          inset(1.2);
        }
      } else if (e === "D") {
        // 1920s: setbacks with stone piers, dark windows between, gold strips at each step
        const hD = last ? yEnd - y : (yEnd - y) * 0.72,
          nT = hD > 70 ? 3 : 2;
        for (let t = 0; t < nT; t++) {
          const h = hD / nT,
            yt = y + h;
          solid(box("stoneGrid", pt, a0, a1, b0, b1, y, yt, "travRoof"), y, yt);
          const np = Math.max(2, Math.round((a1 - a0) / 4));
          for (let j = 0; j <= np; j++) {
            const u = a0 + ((a1 - a0) * j) / np;
            for (const [q0, q1] of [
              [b0 - 0.35, b0],
              [b1, b1 + 0.35],
            ])
              box("ivoryW", pt, u - 0.3, u + 0.3, q0, q1, y, yt, "travRoof");
          }
          band(yt - 0.5, yt, 0.2, "goldR");
          y = yt;
          if (t < nT - 1) inset(2);
        }
        if (!last) {
          seam();
          inset(1);
        }
      } else {
        // the future: a glass top with neon lines, a cantilevered sky deck with a garden, a hologram crown
        const hF = Math.max(14, yEnd - y);
        solid(
          box("glassRB", pt, a0, a1, b0, b1, y, y + hF, "travRoof"),
          y,
          y + hF,
        );
        for (let yy = y + 6; yy < y + hF - 2; yy += 10)
          for (const [p, q] of faces(0.05))
            neonQuad(hs2 > 0.5 ? "neonV" : "neonC", p, q, yy, yy + 0.25);
        const yd = y + hF * 0.45,
          dv = Math.min(4, b0 - v0 + 3.5);
        box(
          "marble",
          pt,
          a0 + 1,
          a1 - 1,
          b0 - dv,
          b0,
          yd - 0.6,
          yd,
          "travRoof",
        );
        box(
          "hedge",
          pt,
          a0 + 1.5,
          a1 - 1.5,
          b0 - dv + 0.2,
          b0 - dv + 1.2,
          yd,
          yd + 1,
          "hedgeTop",
        );
        neonQuad(
          "neonC",
          pt(a0 + 1, b0 - dv - 0.02),
          pt(a1 - 1, b0 - dv - 0.02),
          yd - 0.5,
          yd - 0.25,
        );
        y += hF;
        const cu = (a0 + a1) / 2,
          cv = (b0 + b1) / 2;
        loft(
          [
            ring(pt, cu, cv, Math.min(a1 - a0, b1 - b0) * 0.35, 16, y),
            ring(pt, cu, cv, Math.min(a1 - a0, b1 - b0) * 0.35, 16, y + 0.6),
          ],
          "marble",
          "travRoof",
          y,
          true,
        );
        statue(
          pt,
          cu,
          cv,
          y + 0.6,
          clamp((a1 - a0) * 0.18, 2, 4),
          hs2 > 0.5 ? "holoV" : "holoC",
        );
      }
    });
  };
