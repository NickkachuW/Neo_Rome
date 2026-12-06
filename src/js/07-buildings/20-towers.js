  /* ----- towers: a cross-section that changes on the way up ----- */
  const loft = (secs, key, roofKey, yF, ns) => {
    const M = secs[0].length,
      per = [0];
    for (let j = 0; j < M; j++) {
      const a = secs[0][j],
        b = secs[0][(j + 1) % M];
      per.push(per[j] + Math.hypot(b[0] - a[0], b[2] - a[2]));
    }
    const bay = BAY[key] || 3.2,
      sc = (Math.max(1, Math.round(per[M] / bay)) * bay) / (per[M] || 1);
    for (let k = 0; k < secs.length - 1; k++)
      for (let j = 0; j < M; j++) {
        const j2 = (j + 1) % M,
          a = secs[k][j],
          b = secs[k][j2],
          c = secs[k + 1][j2],
          d = secs[k + 1][j];
        quad(
          "W:" + key,
          a,
          b,
          c,
          d,
          [per[j] * sc, a[1] - yF],
          [per[j + 1] * sc, b[1] - yF],
          [per[j + 1] * sc, c[1] - yF],
          [per[j] * sc, d[1] - yF],
        );
      }
    const top = secs[secs.length - 1],
      ctr = [0, 0, 0];
    for (const q of top) {
      ctr[0] += q[0] / M;
      ctr[1] += q[1] / M;
      ctr[2] += q[2] / M;
    }
    const rk = bk("R:" + roofKey);
    for (let j = 0; j < M; j++)
      tri3(rk, ctr, top[j], top[(j + 1) % M], Z2, Z2, Z2);
    if (!ns)
      solid(
        secs[0].map((q) => [q[0], q[2]]),
        secs[0][0][1],
        ctr[1],
      );
  };
  const SHAPES = {
    skew: (h) => [
      [-1, -1 + 0.3 * h],
      [1 - 0.35 * (1 - h), -1],
      [1, 1 - 0.4 * h],
      [-1 + 0.25 * (1 - h), 1],
    ],
    wedge: (h) => [
      [-1, -0.55 - 0.3 * h],
      [0.7, -1],
      [1, 0.1 + 0.3 * h],
      [0.25, 1],
      [-0.85, 0.7],
    ],
    round: () => {
      const p = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 2 * Math.PI,
          c = Math.cos(a),
          s = Math.sin(a);
        p.push([
          Math.sign(c) * Math.pow(Math.abs(c), 0.62),
          Math.sign(s) * Math.pow(Math.abs(s), 0.62),
        ]);
      }
      return p;
    },
    oval: () => {
      const p = [];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 2 * Math.PI;
        p.push([Math.cos(a), Math.sin(a)]);
      }
      return p;
    },
    cham: [
      [-0.72, -1],
      [0.72, -1],
      [1, -0.72],
      [1, 0.72],
      [0.72, 1],
      [-0.72, 1],
      [-1, 0.72],
      [-1, -0.72],
    ],
    rect: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
  };
  /* several slim glass shafts around an open middle, held by white fins that splay out at the foot and rise past the roof */
  const strandTower = (cx, cy, ang, R, base, H, yF, wallKey, hs, hs2, legH) => {
    const nSh = hs2 > 0.45 ? 3 : 2;
    for (let s = 0; s < nSh; s++) {
      const th = ang + hs * 6 + (s / nSh) * 2 * Math.PI,
        Hs = H * [1, 0.76, 0.58][s],
        cr = Math.cos(th),
        sr = Math.sin(th),
        yb = base + legH,
        hh = Hs - legH;
      const P3 = (rad, tan, y) => [
        cx + cr * rad - sr * tan,
        y,
        cy + sr * rad + cr * tan,
      ];
      const ro = (t) => 0.5 * R * (1 - 0.32 * t),
        ra = (t) => 0.3 * R * (1 - 0.55 * t),
        rt = (t) => 0.58 * R * (1 - 0.6 * t * t);
      const sec = (t, k, y) => {
        const p = [];
        for (let i = 0; i < 16; i++) {
          const q = (i / 16) * 2 * Math.PI;
          p.push(
            P3(ro(t) + ra(t) * k * Math.cos(q), rt(t) * k * Math.sin(q), y),
          );
        }
        return p;
      };
      const body = [];
      for (let i = 0; i <= 10; i++)
        body.push(sec(i / 10, 1, yb + (hh * i) / 10));
      loft(body, wallKey, "dark", yF);
      for (let y = yb + 7.6; y < yb + hh * 0.97; y += 7.6) {
        const t = (y - yb) / hh;
        loft(
          [sec(t, 1.08, y), sec(t, 1.08, y + 0.45)],
          "trimW",
          "light",
          yF,
          true,
        );
      }
      if (legH > 0)
        loft(
          [sec(0, 1.08, yb - 0.7), sec(0, 1.08, yb)],
          "trimW",
          "light",
          yF,
          true,
        );
      for (const q of [-1.15, 0, 1.15]) {
        const tip = 1.1 + 0.24 * hash2(s * 7 + q * 10, cx + cy),
          on = Math.hypot(Math.cos(q), Math.sin(q) * 1.6),
          odr = Math.cos(q) / on,
          odt = (Math.sin(q) * 1.6) / on,
          fin = [];
        for (let i = 0; i <= 12; i++) {
          const u = i / 12,
            y = base + Hs * tip * u,
            tb = clamp((y - yb) / hh, 0, 1),
            fl = 0.55 * R * Math.pow(1 - u, 5);
          const rad = ro(tb) + ra(tb) * Math.cos(q) + odr * fl,
            tan = rt(tb) * Math.sin(q) + odt * fl,
            hl = lerp(0.17 * R, 0.012 * R, Math.pow(u, 0.8)),
            ht = lerp(0.04 * R, 0.006 * R, u);
          fin.push([
            P3(rad - odr * hl, tan - odt * hl, y),
            P3(rad - odt * ht, tan + odr * ht, y),
            P3(rad + odr * hl, tan + odt * hl, y),
            P3(rad + odt * ht, tan - odr * ht, y),
          ]);
        }
        loft(fin, "trimW", "light", yF, true);
      }
    }
  };
  const tower = (c, ang, a, bb, base, top, yF, wallKey, hs, hs2) => {
    const ux = Math.cos(ang),
      uy = Math.sin(ang),
      H = top - base,
      dir = hs2 > 0.5 ? 1 : -1;
    const S = (shape, t, o) =>
      shape.map((q) => {
        const pu = q[0] * a * o.sx,
          pv = q[1] * bb * o.sy,
          cr = Math.cos(o.rot || 0),
          sr = Math.sin(o.rot || 0),
          lu = pu * cr - pv * sr + (o.ox || 0) * a,
          lv = pu * sr + pv * cr + (o.oy || 0) * bb;
        return [
          c.x + ux * lu - uy * lv,
          base + H * t + (o.sl || 0) * H * (q[0] * 0.6 + q[1] * 0.4),
          c.y + uy * lu + ux * lv,
        ];
      });
    // sections along the height, with recessed shadow bands at the listed heights
    const rise = (shape, ts, fn, bands) => {
      const secs = [];
      for (const t of ts) {
        secs.push(S(shape, t, fn(t, 1)));
        if (bands.includes(t)) {
          secs.push(S(shape, t, fn(t, 0.92)));
          secs.push(S(shape, t + 0.012, fn(t + 0.012, 0.92)));
          secs.push(S(shape, t + 0.012, fn(t + 0.012, 1)));
        }
      }
      return secs;
    };
    const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
    const spire = (o) =>
      loft(
        [
          S(
            SHAPES.rect,
            1,
            Object.assign({}, o, { sx: 0.035, sy: (0.035 * a) / bb, sl: 0 }),
          ),
          S(
            SHAPES.rect,
            1.13,
            Object.assign({}, o, { sx: 0.008, sy: 0.008, sl: 0 }),
          ),
        ],
        "trimW",
        "dark",
        yF,
        true,
      );
    // something on top: 0 pyramid, 1 stepped, 2 ring of fins, 3 dome, 4 two prongs with a gap
    const crown = (shape, o, kind) => {
      const m = Math.min(a * o.sx, bb * o.sy),
        at = (sh, k, dy, extra) =>
          S(
            sh,
            1 + dy / H,
            Object.assign(
              {},
              o,
              { sx: o.sx * k, sy: o.sy * k, sl: 0 },
              extra || {},
            ),
          );
      if (kind === 0)
        loft(
          [at(shape, 0.97, 0), at(shape, 0.03, m * 1.5)],
          "metal",
          "dark",
          yF,
          true,
        );
      else if (kind === 1) {
        [0.8, 0.58, 0.36].forEach((k, i) =>
          loft(
            [at(shape, k, i * 4.5), at(shape, k, i * 4.5 + 4.5)],
            wallKey,
            "light",
            yF,
            true,
          ),
        );
        loft(
          [at(shape, 0.05, 13.5), at(shape, 0.01, 13.5 + m * 1.2)],
          "trimW",
          "dark",
          yF,
          true,
        );
      } else if (kind === 2) {
        const T = at(shape, 1, 0),
          U = at(shape, 1.03, 8),
          n = T.length,
          N = 28,
          along = (sec, f) => {
            const x = f * n,
              i = Math.floor(x) % n,
              j = (i + 1) % n,
              w = x - Math.floor(x);
            return [
              lerp(sec[i][0], sec[j][0], w),
              lerp(sec[i][1], sec[j][1], w),
              lerp(sec[i][2], sec[j][2], w),
            ];
          };
        for (let i = 0; i < N; i++)
          quad(
            "W:trimW",
            along(T, i / N),
            along(T, (i + 0.42) / N),
            along(U, (i + 0.42) / N),
            along(U, i / N),
            Z2,
            Z2,
            Z2,
            Z2,
          );
      } else if (kind === 3)
        loft(
          [0, 0.4, 0.8, 1.15, 1.45].map((q) =>
            at(shape, Math.cos(q) * 0.98 + 0.02, Math.sin(q) * m * 0.85),
          ),
          "metal",
          "dark",
          yF,
          true,
        );
      else if (kind === 4) {
        const ox = o.ox || 0;
        for (const sg of [-1, 1])
          loft(
            [
              at(SHAPES.rect, 1, 0, {
                sx: o.sx * 0.24,
                sy: o.sy * 0.92,
                ox: ox + sg * o.sx * 0.74,
              }),
              at(SHAPES.rect, 1, H * 0.1, {
                sx: o.sx * 0.15,
                sy: o.sy * 0.7,
                ox: ox + sg * o.sx * 0.8,
              }),
            ],
            wallKey,
            "dark",
            yF,
            true,
          );
        loft(
          [
            at(SHAPES.rect, 1, H * 0.1, { sx: o.sx * 0.96, sy: o.sy * 0.66 }),
            at(SHAPES.rect, 1, H * 0.1 + 3.2, {
              sx: o.sx * 0.96,
              sy: o.sy * 0.66,
            }),
          ],
          "metal",
          "dark",
          yF,
          true,
        );
      }
    };
    const cr = hash2(c.x * 9.1, c.y * 3.7),
      boxCrown =
        cr < 0.3 ? 0 : cr < 0.52 ? 1 : cr < 0.7 ? 2 : cr < 0.86 ? 4 : -1;
    if (hs < 0.2) {
      // tiers that narrow in stages
      const n = 6 + ((hs2 * 3) | 0);
      let t0 = 0,
        o = null;
      for (let k = 0; k < n; k++) {
        const t1 = k === n - 1 ? 1 : t0 + (1 - t0) * 0.26,
          sc = 1 - 0.09 * k;
        o = { sx: sc, sy: sc };
        loft(
          [S(SHAPES.cham, t0, o), S(SHAPES.cham, t1, o)],
          wallKey,
          "light",
          yF,
        );
        t0 = t1;
      }
      crown(SHAPES.cham, o, cr < 0.6 ? 0 : 1);
      if (cr < 0.6) spire({ oy: 0, ox: 0, sx: 1, sy: 1 });
    } else if (hs < 0.32) {
      // round tower
      const o = { sx: 0.94, sy: (0.94 * a) / bb };
      loft(
        rise(
          SHAPES.oval(),
          [0, 0.33, 0.66, 1],
          (t, k) => ({ sx: o.sx * k, sy: o.sy * k }),
          [0.33, 0.66],
        ),
        wallKey,
        "dark",
        yF,
      );
      crown(SHAPES.oval(), o, cr < 0.45 ? 3 : cr < 0.8 ? 2 : 0);
    } else if (hs < 0.54) {
      // upright tower with cut corners
      loft(
        rise(
          SHAPES.cham,
          [0, 0.5, 1],
          (t, k) => ({ sx: k, sy: k }),
          hs2 > 0.5 ? [0.5] : [],
        ),
        wallKey,
        "dark",
        yF,
      );
      if (boxCrown >= 0) crown(SHAPES.cham, { sx: 1, sy: 1 }, boxCrown);
    } else if (hs < 0.66)
      strandTower(
        c.x,
        c.y,
        ang,
        (a + bb) / 2,
        base,
        H,
        yF,
        pick(["glassA", "glassB", "greenGlass"], hs2),
        hs,
        hs2,
        0,
      );
    else if (hs < 0.74) {
      // leaning shard with a sliced top
      const f = (t, k) => ({
        sx: (1 - 0.45 * t) * k,
        sy: (1 - 0.35 * t) * k,
        ox: 0.22 * t * dir,
        oy: 0.12 * t,
        sl: t >= 1 ? 0.07 : 0,
      });
      loft(
        rise(SHAPES.skew(hs2), [0, 0.34, 0.67, 1], f, [0.34, 0.67]),
        wallKey,
        "dark",
        yF,
      );
      if (hs2 > 0.35) spire({ ox: 0.22 * dir, oy: 0.12 });
    } else if (hs < 0.8) {
      // twisting tower
      const f = (t, k) => ({
        sx: (1 - 0.2 * t) * k,
        sy: (1 - 0.2 * t) * k,
        rot: 0.75 * t * dir,
      });
      loft(rise(SHAPES.round(), steps(14), f, []), wallKey, "dark", yF);
      crown(
        SHAPES.round(),
        { sx: 0.8, sy: 0.8, rot: 0.75 * dir },
        cr < 0.5 ? 2 : 3,
      );
    } else if (hs < 0.88) {
      // stacked, shifted blocks
      const cuts = [0, 0.4, 0.7, 0.9, 1];
      for (let k = 0; k < 4; k++) {
        const o = {
          sx: 1 - 0.14 * k,
          sy: 1 - 0.1 * k,
          rot: (k % 2 ? 0.16 : -0.1) * dir,
          ox: (k % 2 ? 0.1 : -0.06) * dir,
          oy: 0.05 * k,
        };
        loft(
          [
            S(SHAPES.skew(hs2), cuts[k], o),
            S(SHAPES.skew(hs2), cuts[k + 1], o),
          ],
          k % 2 ? "slab" : wallKey,
          k === 3 ? "dark" : "green",
          yF,
        );
      }
    } else if (hs < 0.94) {
      // oval with a waist
      const f = (t, k) => ({
        sx: (1 - 0.22 * Math.sin(Math.PI * t) - 0.08 * t) * k,
        sy: (1 - 0.22 * Math.sin(Math.PI * t) - 0.08 * t) * k,
      });
      loft(rise(SHAPES.oval(), steps(12), f, []), wallKey, "dark", yF);
      crown(SHAPES.oval(), { sx: 0.92, sy: 0.92 }, cr < 0.5 ? 2 : 3);
    } else {
      // five-sided wedge narrowing to a blade
      const f = (t, k) => ({
        sx: (1 - 0.15 * t) * k,
        sy: (1 - 0.72 * t * t) * k,
        oy: 0.2 * t * t * dir,
        sl: t >= 1 ? 0.06 : 0,
      });
      loft(
        rise(SHAPES.wedge(hs2), [0, 0.3, 0.55, 0.78, 1], f, [0.3, 0.55]),
        wallKey,
        "dark",
        yF,
      );
      spire({ oy: 0.2 * dir });
    }
  };
