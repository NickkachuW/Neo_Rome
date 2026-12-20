  /* ===== The lived-in side of the hill stairs (Nicolas, 17 Dec 2026: "straight with a lived-in side ... those lived-in
     sides need doors, they could also be small food places, like a tiny street ramen bar in Tokyo") =====
     01-map/hill-stairs.js says where: a module of 9 m up the flight, 2 m wide. First 3 m of level terrace on brick, then a
     room 6 m long whose front looks down the hill over its terrace:
       bar     a street kitchen: open front, short curtain, a counter with hot jars let into it, three stools, a lantern
       home    a front door and a lit window, pots, a bench or the washing
       shop    a mender's bench under a raised shutter, a bronze arm on it
       shrine  the household gods of the stair with a public tap under them
       rest    the terrace alone, with a bench (also wherever a house behind has its own front door)
     Over them the pipe kit B (docs/pipe-kit): the bronze main everyone has tapped, a branch to every roof and across the
     stairs to the houses opposite, with a hand wheel, a meter and a caged lamp each, tanks, cables, washing.
     All of it is drawn from one painted sheet (04-world/hill-mats.js). Coordinates of a module: u uphill from the room's
     front, v from the strip's middle toward the houses, y from the terrace. */
  // the outlines of every block of a tiled city in 16 m cells (for 71's level-street pipes); null in an untiled city
  const blockGrid = () => {
    if (!W3.tiles) return null;
    if (W3.blockGrid && W3.blockGrid.for === W3.tiles) return W3.blockGrid.G;
    const G = new Map();
    for (const t of W3.tiles)
      for (const b of t.blocks) {
        let x0 = Infinity,
          z0 = Infinity,
          x1 = -Infinity,
          z1 = -Infinity;
        for (const q of b.outer) {
          x0 = Math.min(x0, q[0]);
          x1 = Math.max(x1, q[0]);
          z0 = Math.min(z0, q[1]);
          z1 = Math.max(z1, q[1]);
        }
        for (let gx = (x0 / 16) | 0; gx <= ((x1 / 16) | 0); gx++)
          for (let gz = (z0 / 16) | 0; gz <= ((z1 / 16) | 0); gz++) {
            const k = gx * 4096 + gz;
            if (!G.has(k)) G.set(k, []);
            G.get(k).push(b.outer);
          }
      }
    W3.blockGrid = { for: W3.tiles, G };
    return G;
  };
  const hillRooms = () => {
    const P = hillPlan(),
      C = W3.mats.hrCells,
      K = 'W:hrA',
      TC = W3.tileCell,
      inTile = q => !TC || (q[0] >= TC.x0 && q[0] < TC.x1 && q[1] >= TC.z0 && q[1] < TC.z1),
      cab = [],
      steam = [],
      log = (W3.hillRoomLog = W3.hillRoomLog || {});
    if (!P.mods.length && !P.pipes.length) return;
    /* ---- pieces in the world's own coordinates ---- */
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      unit = a => {
        const l = Math.hypot(a[0], a[1], a[2]) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
      },
      mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    // a rectangle a b c d (foot left, foot right, top right, top left) showing one cell, its front toward out
    const face = (cell, a, b, c, d, out) => {
      const q = C[cell];
      if (dot(crs(sub(b, a), sub(c, a)), out) < 0) [a, b, c, d] = [b, a, d, c];
      quad(K, a, b, c, d, [q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]);
    };
    const put = (p, n, u, v) => {
      const k = bk(K);
      k.pos.push(p[0], p[1], p[2]);
      k.nor.push(n[0], n[1], n[2]);
      k.uv.push(u, v);
      ngFill(k);
    };
    // a round surface: rings of m points with their normals, the cell wrapped round it
    const skin = (cell, rows) => {
      const q = C[cell],
        m = rows[0].length - 1;
      for (let i = 0; i < rows.length - 1; i++)
        for (let j = 0; j < m; j++)
          for (const [a, b] of [
            [0, 0],
            [0, 1],
            [1, 1],
            [0, 0],
            [1, 1],
            [1, 0]
          ]) {
            const r = rows[i + a][j + b];
            put(r[0], r[1], lerp(q[0], q[2], (j + b) / m), lerp(q[1], q[3], (i + a) / (rows.length - 1)));
          }
    };
    const axes = d => {
      const x = unit(Math.abs(d[1]) > 0.9 ? crs(d, [1, 0, 0]) : crs(d, [0, 1, 0]));
      return [x, crs(d, x)];
    };
    const tube = (cell, a, b, r, n, r2) => {
      const d = unit(sub(b, a)),
        [x, y] = axes(d),
        row = (c, R) => {
          const l = [];
          for (let k = 0; k <= n; k++) {
            const t = (k / n) * 2 * Math.PI,
              m = [0, 1, 2].map(i => x[i] * Math.cos(t) + y[i] * Math.sin(t));
            l.push([[c[0] + m[0] * R, c[1] + m[1] * R, c[2] + m[2] * R], m]);
          }
          return l;
        };
      skin(cell, [row(a, r), row(b, r2 === undefined ? r : r2)]);
    };
    const ball = (cell, c, r, sy) => {
      const rows = [];
      for (let i = 0; i <= 4; i++) {
        const t = (i / 4 - 0.5) * Math.PI,
          l = [];
        for (let k = 0; k <= 7; k++) {
          const p = -(k / 7) * 2 * Math.PI,
            m = [Math.cos(t) * Math.cos(p), Math.sin(t), Math.cos(t) * Math.sin(p)];
          l.push([[c[0] + m[0] * r, c[1] + m[1] * r * (sy || 1), c[2] + m[2] * r], m]);
        }
        rows.push(l);
      }
      skin(cell, rows);
    };
    const lid = (cell, c, r) => {
      const q = C[cell],
        p = (k, t) => [
          c[0] + Math.cos((k / 8) * 2 * Math.PI) * r * t,
          c[1],
          c[2] + Math.sin((k / 8) * 2 * Math.PI) * r * t
        ];
      for (let k = 0; k < 8; k++)
        for (const w of [c, p(k + 1, 1), p(k, 1)]) put(w, [0, 1, 0], (q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
    };
    // a hoop of radius r round the axis d: hand wheels, jar rims, lamp cages
    const hoop = (cell, c, r, t, d, n) => {
      const [x, y] = axes(d),
        rows = [];
      for (let i = 0; i <= 4; i++) {
        const a = (i / 4) * 2 * Math.PI,
          l = [];
        for (let k = 0; k <= n; k++) {
          const p = (k / n) * 2 * Math.PI,
            e = [0, 1, 2].map(j => x[j] * Math.cos(p) + y[j] * Math.sin(p)),
            m = [0, 1, 2].map(j => e[j] * Math.cos(a) + d[j] * Math.sin(a));
          l.push([[0, 1, 2].map(j => c[j] + e[j] * r + m[j] * t), m]);
        }
        rows.push(l);
      }
      skin(cell, rows);
    };
    const pipe = (cell, pts, r) => {
      for (let i = 1; i < pts.length; i++) {
        if (Math.hypot(...sub(pts[i], pts[i - 1])) > 0.02) tube(cell, pts[i - 1], pts[i], r, 7);
        if (i < pts.length - 1) ball(cell, pts[i], r * 1.3);
      }
    };
    const up = [0, 1, 0],
      hi = (p, h) => [p[0], p[1] + h, p[2]];
    // a bulb in a wire cage, hanging at p
    const lamp = p => {
      ball('bulb', p, 0.09);
      hoop('iron', p, 0.16, 0.014, [1, 0, 0], 8);
      hoop('iron', p, 0.16, 0.014, [0, 0, 1], 8);
      tube('iron', hi(p, 0.14), hi(p, 0.2), 0.09, 6, 0.03);
    };
    const glow = (p, dir, r) =>
      SD.glow.push([p[0] + dir[0] * 0.04, p[1], p[2] + dir[2] * 0.04, Math.atan2(dir[0], dir[2]), r]);
    const neon = (a, b, out) => {
      const h = [out[0] * 0.03, 0, out[2] * 0.03];
      for (const s of [1, -1])
        quad(
          'W:neonCore',
          ...[
            [a, 0],
            [b, 0],
            [b, 0.045],
            [a, 0.045]
          ].map(([p, y]) => [p[0] + h[0] * s, p[1] + y, p[2] + h[2] * s]),
          Z2,
          Z2,
          Z2,
          Z2
        );
    };
    const cable = (a, b, sag) => {
      // none across a hanging car's way (01-map/hanging.js)
      if (ROME)
        for (let k = 0; k <= 20; k++) {
          const q = mix(a, b, k / 20);
          q[1] -= (sag * k * (20 - k)) / 100;
          if (hangInWay(q[0], q[2], q[1] - 0.05, q[1] + 0.05, 0.05)) return;
        }
      let p = a;
      for (let k = 1; k <= 10; k++) {
        const q = mix(a, b, k / 10);
        q[1] -= (sag * 4 * k * (10 - k)) / 100;
        cab.push(...p, ...q);
        p = q;
      }
    };
    const cloth = (n, a, b, h) => {
      const o = unit(crs(sub(b, a), up));
      for (const s of [1, -1])
        face(
          'cloth' + (n % 5),
          hi(a, -h),
          hi(b, -h),
          b,
          a,
          o.map(v => v * s)
        );
    };

    /* ---- the pipes along each flight, first: they look for the house walls, before any room stands in front ---- */
    const H1 = 3.9,
      H0 = H1;
    P.runs.concat(P.pipes).forEach((R, ri) => {
      let sd = R.sd;
      const { o, dir, zt } = R,
        H0 = R.kit ? 5.6 : H1, // on a level street over the doors, signs and galleries
        works = R.kit === 'works', // the Works: mains and tanks, nobody taps them
        half = KINDS[o.p.kind].road / 2 + KINDS[o.p.kind].walk,
        len = Math.abs(R.b - R.a),
        hh = (a, b) => hash2(a * 1.37 + ri * 3.1, b * 2.11 + 7.7),
        at = (t, v, h) => {
          const q = hillAt(o, R.a + dir * t, v);
          return [q[0], profileY(o.pr, R.a + dir * t) + h, q[1]];
        },
        seen = new Map();
      if (
        !inTile(hillAt(o, (R.a + R.b) / 2, 0)) &&
        !inTile(hillAt(o, R.a, 0)) &&
        !inTile(hillAt(o, R.b, 0)) &&
        len < 120
      )
        return;
      // how far out the house wall stands at t on side sg (null: none)
      // the nearest thing standing at head height on side sg: a house wall, or the piers of a gallery or portico in front
      // (looked for 2 m either way: between the piers of an arcade there is nothing at head height)
      const front1 = (t, sg) => {
        for (let v = Math.max(1, half - 3); v < half + 3.6; v += 0.1) {
          const p = at(t, sg * v, 1.6);
          if (solidAt(p[0], p[2], b => b.y0 < p[1] && b.y1 > p[1] + 1)) return v;
        }
        return null;
      };
      const frontV = (t, sg) => {
        let m = null;
        for (let d = -2; d <= 2.01; d += 0.5) {
          const k = 'f' + (Math.round((t + d) * 2) / 2).toFixed(1) + sg;
          if (!seen.has(k)) seen.set(k, front1(Math.round((t + d) * 2) / 2, sg));
          const v = seen.get(k);
          if (v !== null && (m === null || v < m)) m = v;
        }
        return m;
      };
      /* the house front on side sg from the blocks' outlines, for a level street whose houses opposite belong to a tile
         not built yet (most of them: a street is where two tiles meet); null where no block is near */
      const blockV = (t, sg) => {
        const G = blockGrid(),
          ck = 'b' + t.toFixed(2) + sg;
        if (!G) return null;
        if (seen.has(ck)) return seen.get(ck);
        seen.set(ck, null);
        for (let v = half - 0.7; v < half + 3.6; v += 0.25) {
          const q = hillAt(o, R.a + dir * t, sg * v);
          for (const bo of G.get(((q[0] / 16) | 0) * 4096 + ((q[1] / 16) | 0)) || [])
            if (pointInPoly(q[0], q[1], bo)) {
              seen.set(ck, v + 0.8);
              return v + 0.8;
            }
        }
        return null;
      };
      const wallV = (t, sg) => {
        const k = t.toFixed(2) + sg;
        if (seen.has(k)) return seen.get(k);
        let w = null;
        // on a level street the wall is looked for over the doors, past any gallery or portico in front of it
        for (let v = half - 0.7; v < half + (R.kit ? 3.6 : 1.6); v += 0.1) {
          const p = at(t, sg * v, R.kit ? 5.2 : 1.6);
          if (solidAt(p[0], p[2], b => b.y0 < p[1] && b.y1 > p[1] + 2)) {
            w = v;
            break;
          }
        }
        seen.set(k, w);
        return w;
      };
      /* on a level street the main goes along whichever side has more house front (from the blocks' outlines, so that
         every tile the street crosses makes the same choice), and nowhere if neither has much */
      const wallB = (t, sg) => wallV(t, sg) || blockV(t, sg);
      if (R.kit) {
        const B = blockGrid() ? blockV : wallV;
        let nA = 0,
          nB = 0,
          n = 0;
        for (let t = 1.5; t < len; t += 6) {
          n++;
          if (B(t, sd)) nA++;
          if (B(t, -sd)) nB++;
        }
        if (nB > nA) [sd, nA] = [-sd, nB];
        if (!n || nA < n * 0.4) return;
      }
      // on a level street the main hangs on the house wall, or on the face of the gallery or portico in front of it
      const vM = (t, off) =>
          sd *
          ((R.kit
            ? Math.min(wallB(t, sd) || half, frontV(t, sd) || Infinity)
            : Math.min(wallV(t, sd) || half, half + 0.1)) -
            off),
        here = t => inTile(hillAt(o, R.a + dir * t, 0));
      // over a gallery or portico on a level street the main climbs 1.6 m, clear of its railing and of the people on it
      const lift = t => {
        if (!R.kit) return 0;
        const f = frontV(t, sd),
          w = wallV(t, sd);
        return f !== null && w !== null && w - f > 1 ? 1.6 : 0;
      };
      const main = (cell, h, r, off) => {
        for (let t = 0; t < len - 0.5; t += 3) {
          const t1 = Math.min(len, t + 3);
          if (!here((t + t1) / 2)) continue;
          // on a level street only along house walls (a park, a yard or a retaining wall gets none)
          if (R.kit && !(wallB(t, sd) && wallB(t1, sd))) continue;
          const a = at(t, vM(t, off), h + lift(t) + (hh(t, r) - 0.5) * 0.12),
            b = at(t1, vM(t1, off), h + lift(t1) + (hh(t1, r) - 0.5) * 0.12),
            d = unit(sub(b, a));
          tube(cell, a, b, r, 10);
          tube('old', mix(a, b, 0.975), mix(a, b, 1.02), r * 1.5, 10);
          // where it burst once, a sleeve of whatever was at hand
          const k = hh(t, h);
          if (k < 0.45) {
            const c = mix(a, b, 0.25 + k);
            tube(
              ['lead', 'copper', 'green'][((k * 17) | 0) % 3],
              c.map((v, i) => v - d[i] * 0.28),
              c.map((v, i) => v + d[i] * 0.28),
              r * 1.2,
              8
            );
          }
          const w = R.kit ? wallB(t1, sd) : wallV(t1, sd);
          if (w) tube('iron', b, at(t1, sd * (w + 0.1), h + lift(t1) + 0.04), 0.045, 5);
          else if (Math.round(t) % 9 === 0) {
            // a post up to it where no wall is near; never through a terrace or a room (stair walk, 18 Dec 2026: an
            // iron pole stood in the middle of a terrace, by its rail)
            // upright under the main (from the kerb up to the main it leaned across: stairs 1 and 7, 18 Dec 2026)
            const f = at(t, vM(t, off), -0.4);
            if (!hillStripAt(f[0], f[2], 0.4)) tube('iron', f, at(t, vM(t, off), h + lift(t)), 0.07, 6);
          }
        }
      };
      main('bronze', H0, 0.2, 0.45);
      if (R.level > 1) main(works ? 'lead' : 'copper', H0 + 0.75, works ? 0.16 : 0.12, 0.3);
      // what the houses opposite have tapped: over the stairs, down the wall, through a meter
      for (let t = 2 + hh(1, 2) * 2, n = 0; !works && t < len - 1; t += (R.level > 1 ? 5.4 : 10) + hh(t, 8), n++) {
        const w = wallV(t, -sd) || (R.kit ? blockV(t, -sd) : null);
        if (!here(t) || !w) continue;
        const cell = ['copper', 'lead', 'bronze', 'green'][(hh(t, 9) * 4) | 0],
          r = 0.045 + 0.035 * hh(t, 4),
          t1 = t + (hh(t, 2) - 0.5) * 1.4,
          a = at(t, vM(t, 0.45), H0 + lift(t)),
          b = hi(a, 0.55),
          vw = -sd * (w - 0.12),
          q = at(t1, vw, 0),
          out = unit(sub(at(t1, 0, 0), q)),
          e = at(t1, vw, 2.62 + hh(t, 5) * 0.3);
        out[1] = 0;
        pipe(cell, [a, b, at((t + t1) / 2, 0, H0 + 0.58 - 0.12 * hh(t, 6)), at(t1, vw, H0 + 0.35), e], r);
        tube('old', hi(a, 0.22), hi(a, 0.4), r * 2, 7);
        hoop('red', [a[0] + out[0] * -0.0, a[1] + 0.42, a[2]], 0.15, 0.022, up, 10);
        // the meter: a box with a dial
        const s = unit(crs(out, up)),
          bx4 = (g, y) => [
            [e[0] - s[0] * 0.17 + out[0] * g, e[1] + y, e[2] - s[2] * 0.17 + out[2] * g],
            [e[0] + s[0] * 0.17 + out[0] * g, e[1] + y, e[2] + s[2] * 0.17 + out[2] * g]
          ],
          [f0, f1] = bx4(0.17, -0.44),
          [f3, f2] = bx4(0.17, 0.02),
          [k0, k1] = bx4(-0.05, -0.44),
          [k3, k2] = bx4(-0.05, 0.02);
        face('old', f0, f1, f2, f3, out);
        face(
          'old',
          k0,
          f0,
          f3,
          k3,
          s.map(v => -v)
        );
        face('old', f1, k1, k2, f2, s);
        face('old', f3, f2, k2, k3, up);
        ball('dial', [e[0] + out[0] * 0.17, e[1] - 0.17, e[2] + out[2] * 0.17], 0.08);
        const l = at(t1 + 0.6, vw * 0.955, 2.8);
        lamp(l);
        tube('iron', hi(l, 0.18), at(t1 + 0.6, vw, 3.05), 0.018, 4);
        glow(at(t1 + 0.6, vw + sd * 0.06, 2.7), out, 1.7);
        if (n % 2 === 0 && hh(t, 13) < lightK('neon', zt)) {
          const n0 = at(t1 - 1.5, vw + sd * 0.04, 3.2),
            n1 = at(t1 - 0.35, vw + sd * 0.04, 0);
          n1[1] = n0[1];
          neon(n0, n1, out);
          glow(hi(mix(n0, n1, 0.5), 0), out, 1.3);
        }
      }
      // tanks on the wall opposite
      for (let t = 7; t < len - 2; t += R.level > 1 ? 14 : 26) {
        const w = wallV(t, -sd) || (R.kit ? blockV(t, -sd) : null);
        if (!here(t) || !w || hh(t, 3) > 0.8) continue;
        const a = at(t, -sd * (w - 0.55), 4.9 + hh(t, 6) * 0.7),
          cell = ['copper', 'lead', 'green'][(hh(t, 11) * 3) | 0];
        tube(cell, a, hi(a, 1.3), 0.45, 12);
        tube(cell, hi(a, 1.3), hi(a, 1.5), 0.45, 12, 0.06);
        tube(cell, hi(a, -0.12), a, 0.1, 12, 0.45);
        for (const y of [0.15, 0.65, 1.12]) tube('old', hi(a, y), hi(a, y + 0.07), 0.475, 12);
        for (const q of [-0.3, 0.3])
          tube(
            'iron',
            at(t + q, -sd * (w + 0.1), a[1] - 0.14 - at(t + q, 0, 0)[1]),
            at(t + q, -sd * (w - 1), a[1] - 0.14 - at(t + q, 0, 0)[1]),
            0.04,
            5
          );
        pipe('copper', [hi(a, -0.1), hi(a, -0.6), at(t + 0.5, -sd * (w - 0.1), 3.9)], 0.045);
      }
      // cables across, and the washing on them
      for (let t = 4; !works && t < len - 2; t += R.level > 1 ? 11 : 19) {
        const t1 = t + (hh(t, 21) - 0.5) * 4,
          w0 = wallV(t, sd),
          w1 = wallV(t1, -sd) || (R.kit ? blockV(t1, -sd) : null);
        if (!here(t) || !w0 || !w1) continue;
        const a = at(t, sd * w0, 5.5 + hh(t, 22) * 1.3),
          b = at(t1, -sd * w1, 0);
        b[1] = a[1] + (hh(t, 23) - 0.5) * 0.8;
        cable(a, b, 0.35);
        cable(hi(a, 0.14), hi(b, 0.25), 0.6);
        if (hh(t, 24) < 0.75)
          for (let k = 2; k < 9; k++) {
            if (hh(t + k, 25) < 0.2) continue;
            const q0 = mix(a, b, k / 11),
              q1 = mix(a, b, (k + 0.72) / 11);
            q0[1] = q1[1] = (q0[1] + q1[1]) / 2 - 0.35 * 4 * (k / 11) * (1 - k / 11);
            cloth((hh(t * 2, k) * 5) | 0, q0, q1, 0.6 + hh(t, k) * 0.4);
          }
      }
    });

    /* ---- the rooms ---- */
    const TH = 2.75,
      tag = W3.tileId ? 'tile:' + W3.tileId : null,
      doors = PLACES.pend.filter(d => d.kind === 'door' && d.tag === tag).map(d => d.data),
      tag3 = (k, v) => (log[k] = (log[k] || 0) + v);
    for (const md of P.mods) {
      const { o, s0, dir, sd, half, F, rise, h } = md,
        vc = sd * (half - HSTAIR.wide / 2),
        c0 = hillAt(o, s0 + dir * HSTAIR.terr, vc),
        c1 = hillAt(o, s0 + dir * HSTAIR.mod, vc);
      if (!inTile(c0)) continue;
      const l0 = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]),
        ux = (c1[0] - c0[0]) / l0,
        uz = (c1[1] - c0[1]) / l0,
        side = hillAt(o, s0 + dir * HSTAIR.terr, vc + sd),
        sg = (side[0] - c0[0]) * -uz + (side[1] - c0[1]) * ux > 0 ? 1 : -1,
        W = 0.98,
        G = (u, v, y) => [c0[0] + ux * u - uz * sg * v, F + y, c0[1] + uz * u + ux * sg * v],
        eu = [ux, 0, uz],
        ev = [-uz * sg, 0, ux * sg],
        neg = a => a.map(q => -q),
        j = (a, b) => hash2(h * 91 + a * 1.7, a * 3.3 + b * 5.9);
      // a house behind with its front door here keeps it free: a shorter room below the door, or only the terrace
      let L = Math.min(6, l0);
      for (const d of doors) {
        const x = d[0] - c0[0],
          z = d[1] - c0[1],
          u = x * ux + z * uz,
          v = (x * -uz + z * ux) * sg;
        if (u > -0.6 && u < 6.6 && v > 0.2 && v < 3.4) L = Math.min(L, u - d[5] / 2 - 0.25);
      }
      const barred = L < 2.3;
      const kind = barred ? 'rest' : md.kind;
      tag3('mods', 1);
      tag3(kind, 1);
      (log.list = log.list || new Map()).set(o.p.id + ':' + s0, { kind, L, m: md });
      if (barred) tag3('barred', 1);
      // a box; cells for its sides and its top; which faces to leave out: f front, b back, i toward the stairs, o toward the houses
      const bx = (cell, u0, u1, v0, v1, y0, y1, top, skip) => {
        const no = k => skip && skip.includes(k),
          q = (u, v, y) => G(u, v, y);
        if (!no('f')) face(cell, q(u0, v0, y0), q(u0, v1, y0), q(u0, v1, y1), q(u0, v0, y1), neg(eu));
        if (!no('b')) face(cell, q(u1, v0, y0), q(u1, v1, y0), q(u1, v1, y1), q(u1, v0, y1), eu);
        if (!no('i')) face(cell, q(u0, v0, y0), q(u1, v0, y0), q(u1, v0, y1), q(u0, v0, y1), neg(ev));
        if (!no('o')) face(cell, q(u0, v1, y0), q(u1, v1, y0), q(u1, v1, y1), q(u0, v1, y1), ev);
        if (!no('t')) face(top || cell, q(u0, v0, y1), q(u1, v0, y1), q(u1, v1, y1), q(u0, v1, y1), up);
        if (!no('u')) face(cell, q(u0, v0, y0), q(u1, v0, y0), q(u1, v1, y0), q(u0, v1, y0), [0, -1, 0]);
      };
      // a panel facing downhill at depth u
      const panel = (cell, u, v0, v1, y0, y1) =>
        face(cell, G(u, v0, y0), G(u, v1, y0), G(u, v1, y1), G(u, v0, y1), neg(eu));
      const pot = (u, v) => {
        const c = G(u, v, 0.05);
        tube('terra', c, hi(c, 0.3), 0.11, 8, 0.17);
        for (let k = 0; k < 5; k++)
          ball(
            'leaf',
            [c[0] + (j(k, u) - 0.5) * 0.28, c[1] + 0.4 + j(u, k) * 0.28, c[2] + (j(k, v + 5) - 0.5) * 0.28],
            0.13
          );
      };

      // the terrace: brick toward the stairs and down the hill, paved, a bronze rail where it stands high
      {
        const T = HSTAIR.terr,
          drop = F - profileY(o.pr, s0) + 0.35,
          A = (u, v) => [c0[0] + ux * u - uz * sg * v, c0[1] + uz * u + ux * sg * v],
          cen = A(L / 2, 0);
        wall('wkBrick', A(-T, -W), A(-T, W), F - drop, F + 0.02, F - drop, cen);
        wall('wkBrick', A(-T, -W), A(0.1, -W), F - drop, F + 0.02, F - drop, A(-T / 2, 0));
        flat(
          'travRoof',
          [A(-T - 0.05, -W - 0.05), A(0.1, -W - 0.05), A(0.1, W + 0.1), A(-T - 0.05, W + 0.1)],
          F + 0.05
        );
        bx('white', -T - 0.06, 0.1, -W - 0.06, -W, -0.1, 0.045, null, 'uo');
        bx('white', -T - 0.06, -T, -W, W, -0.1, 0.045, null, 'ubio');
        for (const [u, v] of [
          [-T + 0.06, -W + 0.06],
          [-T + 0.06, W - 0.1],
          [-1.3, -W + 0.06]
        ])
          tube('old', G(u, v, 0), G(u, v, 0.9), 0.028, 6);
        for (const y of [0.5, 0.9]) {
          tube('bronze', G(-T + 0.06, -W + 0.06, y), G(-T + 0.06, W - 0.1, y), 0.024, 6);
          tube('bronze', G(-T + 0.06, -W + 0.06, y), G(-1.3, -W + 0.06, y), 0.024, 6);
        }
        // a spout in the brick
        if (drop > 1.1)
          pipe('bronze', [G(-T + 0.1, 0.5, -0.45), G(-T - 0.16, 0.5, -0.45), G(-T - 0.2, 0.5, -0.55)], 0.04);
        // its paving can be stood on; the rail keeps you from walking into its side where it stands high
        solid([A(-T, -W), A(0, -W), A(0, W + 0.4), A(-T, W + 0.4)], F - drop, F + 0.05);
        solid([A(-T, -W), A(-1.3, -W), A(-1.3, -W + 0.1), A(-T, -W + 0.1)], F - drop, F + 1.6);
        solid([A(-T, -W), A(-T + 0.1, -W), A(-T + 0.1, W), A(-T, W)], F - drop, F + 1.6);
      }
      if (kind === 'rest') {
        bx('wood', -2.3, -1.0, 0.45, 0.85, 0.42, 0.49);
        for (const u of [-2.15, -1.2]) bx('white', u, u + 0.12, 0.5, 0.8, 0.05, 0.42, null, 'u');
        pot(-2.65, 0.7);
        pot(-0.6, 0.72);
        continue;
      }

      const wl = 'wall' + ((j(1, 1) * 5) | 0),
        brick = j(1, 2) < 0.25,
        roof = j(1, 3) < 0.55 ? 'terraR' : 'tin';
      // the shell: the wall toward the stairs in two lengths, the back, the roof falling toward the stairs
      {
        const A = (u, v) => {
            const q = G(u, v, 0);
            return [q[0], q[2]];
          },
          mid = A(L / 2, 0);
        if (brick) {
          wall('wkBrick', A(0, -W), A(L, -W), F, F + TH, F, mid);
          wall('wkBrick', A(L, -W), A(L, W), F, F + TH + 0.2, F, mid);
        } else {
          for (let k = 0; k < 2; k++)
            face(
              wl,
              G((L * k) / 2, -W, 0),
              G((L * (k + 1)) / 2, -W, 0),
              G((L * (k + 1)) / 2, -W, TH),
              G((L * k) / 2, -W, TH),
              neg(ev)
            );
          face(wl, G(L, -W, 0), G(L, W, 0), G(L, W, TH + 0.2), G(L, -W, TH), eu);
        }
        const y0 = TH + 0.02,
          y1 = TH + 0.34,
          V0 = -W - 0.16,
          V1 = W + 0.3,
          U0 = -0.42,
          U1 = L + 0.08,
          dk = (y, t) => [G(U0, V0, y0 + t), G(U1, V0, y0 + t), G(U1, V1, y1 + t), G(U0, V1, y1 + t)],
          t = dk(0, 0.09),
          b = dk(0, 0);
        for (let k = 0; k < 2; k++)
          face(
            roof,
            mix(t[0], t[1], k / 2),
            mix(t[0], t[1], (k + 1) / 2),
            mix(t[3], t[2], (k + 1) / 2),
            mix(t[3], t[2], k / 2),
            up
          );
        face('wood', b[0], b[1], b[2], b[3], [0, -1, 0]);
        face('wood', b[0], b[1], t[1], t[0], neg(ev));
        face('wood', b[0], b[3], t[3], t[0], neg(eu));
        face('wood', b[1], b[2], t[2], t[1], eu);
        panel(wl, -0.03, -W, W, TH - 0.02, TH + 0.2);
        solid([A(0, -W), A(L, -W), A(L, W + 0.4), A(0, W + 0.4)], F - 2, F + Math.max(TH, (rise * L) / 9 + 1.6));
        // its smoke, its own branch from the main, and a window where the wall still stands clear of the steps
        const cu = L - 0.7 - j(2, 1) * Math.max(0, L - 4),
          br = L - 0.45;
        tube('iron', G(cu, 0.2, TH), G(cu, 0.2, TH + 1.15), 0.085, 8);
        tube('iron', G(cu, 0.2, TH + 1.2), G(cu, 0.2, TH + 1.36), 0.17, 8, 0.02);
        const q = G(br, W - 0.42, 0);
        q[1] = profileY(o.pr, s0 + dir * (3 + br)) + H0;
        const r5 = G(br, 0.1, TH + 0.16);
        if (q[1] > r5[1] + 0.5) {
          pipe('copper', [q, [q[0], (q[1] + r5[1]) / 2 + 0.1, q[2]], hi(r5, 0.45), r5], 0.05);
          hoop('red', [q[0], (q[1] + r5[1]) / 2 + 0.35, q[2]], 0.14, 0.02, up, 10);
        }
        /* the back, where it stands clear over the steps behind (no room of the next module hides it): a window and its
           sill (stair walk, 18 Dec 2026: a blank back wall over the stairs) */
        {
          const yS = profileY(o.pr, s0 + dir * (HSTAIR.terr + L)) + 0.24 - F,
            hid = L > 5.9 && P.mods.some(m => m.o === o && Math.abs(m.s0 - (s0 + dir * HSTAIR.mod)) < 0.5),
            wb = Math.max(yS + 0.4, 1.15),
            wv = j(2, 4) < 0.5 ? -0.25 : 0.3;
          if (!hid && wb + 0.6 < TH - 0.15) {
            face(
              'window',
              G(L + 0.02, wv - 0.3, wb),
              G(L + 0.02, wv + 0.3, wb),
              G(L + 0.02, wv + 0.3, wb + 0.6),
              G(L + 0.02, wv - 0.3, wb + 0.6),
              eu
            );
            bx('wood', L, L + 0.12, wv - 0.34, wv + 0.34, wb - 0.07, wb - 0.01);
            glow(G(L + 0.05, wv, wb + 0.3), eu, 1.1);
            tag3('backWindow', 1);
          }
        }
        if (j(2, 2) < 0.8) {
          face(
            'window',
            G(0.75, -W - 0.02, 1.45),
            G(1.55, -W - 0.02, 1.45),
            G(1.55, -W - 0.02, 2.2),
            G(0.75, -W - 0.02, 2.2),
            neg(ev)
          );
          bx('wood', 0.7, 1.6, -W - 0.14, -W, 1.38, 1.44);
          glow(G(1.15, -W - 0.05, 1.8), neg(ev), 1.2);
        }
      }
      const name = (n, v0, v1) => panel('name' + n, -0.09, v0, v1, TH - 0.43, TH - 0.06);
      if (kind === 'bar') {
        const b = (j(3, 1) * 6) | 0,
          col = (j(3, 2) * 5) | 0;
        for (const v of [-1, 1]) bx(wl, -0.06, 0.1, v > 0 ? 0.84 : -W, v > 0 ? W : -0.84, 0, TH, null, 'ut');
        bx(wl, -0.06, 0.1, -0.84, 0.84, TH - 0.46, TH, null, 't');
        // inside: shelves and lamplight, the side walls, the ceiling
        panel('inside', 1.6, -0.86, 0.86, 0, TH - 0.1);
        for (const v of [-0.86, 0.86])
          face('ember', G(0.1, v, 0), G(1.6, v, 0), G(1.6, v, TH - 0.1), G(0.1, v, TH - 0.1), v < 0 ? ev : neg(ev));
        face(
          'ember',
          G(0.1, -0.86, TH - 0.46),
          G(1.6, -0.86, TH - 0.46),
          G(1.6, 0.86, TH - 0.46),
          G(0.1, 0.86, TH - 0.46),
          [0, -1, 0]
        );
        // the cook, behind the counter
        {
          const c = G(1.05, j(3, 3) * 0.6 - 0.3, 0);
          tube('cloth' + ((col + 2) % 5), hi(c, 0.7), hi(c, 1.42), 0.2, 8, 0.16);
          ball('terra', hi(c, 1.62), 0.12, 1.15);
          tube('white', hi(c, 1.68), hi(c, 1.75), 0.135, 8);
        }
        // the counter, as in the old thermopolia: masonry with a marble slab, hot jars let into it
        bx(brick ? 'white' : 'wall' + ((col + 1) % 5), -0.12, 0.32, -0.84, 0.84, 0.05, 0.96, null, 'uot');
        bx('white', -0.22, 0.4, -0.88, 0.86, 0.96, 1.02, null, 'o');
        for (let k = 0; k < 3; k++) {
          const c = G(0.14, -0.5 + k * 0.5, 1.025);
          hoop('terra', c, 0.14, 0.03, up, 12);
          lid('dark', hi(c, 0.012), 0.13);
          if (k) for (let i = 0; i < 3; i++) steam.push([c[0], c[1] + 0.05, c[2], i / 3 + j(k, i) * 0.3]);
        }
        for (let k = 0; k < 2; k++) {
          const c = G(-0.1, -0.26 + k * 0.5, 1.02);
          tube(k ? 'cloth1' : 'cloth0', c, hi(c, 0.075), 0.05, 8, 0.09);
          lid('white', hi(c, 0.06), 0.08);
        }
        // the short curtain
        for (let k = 0; k < 4; k++)
          for (const s of [1, -1])
            face(
              'cloth' + col,
              G(-0.13, -0.8 + k * 0.41, TH - 0.98 - 0.05 * j(k, 8)),
              G(-0.13, -0.42 + k * 0.41, TH - 0.98 - 0.05 * j(k, 9)),
              G(-0.13, -0.42 + k * 0.41, TH - 0.46),
              G(-0.13, -0.8 + k * 0.41, TH - 0.46),
              eu.map(q => -q * s)
            );
        for (let k = 0; k < 3; k++) {
          const c = G(-0.68, -0.58 + k * 0.56, 0.05);
          tube('iron', c, hi(c, 0.5), 0.032, 6);
          tube('red', hi(c, 0.5), hi(c, 0.58), 0.17, 10);
          lid('red', hi(c, 0.58), 0.17);
        }
        name(b, -0.8, 0.8);
        // the upright sign out over the stairs, and the lantern
        const B = 'blade' + ((j(3, 4) * 4) | 0);
        for (const s of [1, -1])
          face(
            B,
            G(-0.34 + 0.02 * s, -W - 0.34, 1.35),
            G(-0.34 + 0.02 * s, -W - 0.04, 1.35),
            G(-0.34 + 0.02 * s, -W - 0.04, 2.5),
            G(-0.34 + 0.02 * s, -W - 0.34, 2.5),
            eu.map(q => q * s)
          );
        tube('iron', G(-0.34, -W - 0.36, 2.53), G(-0.34, -W + 0.1, 2.53), 0.02, 5);
        tube('iron', G(-0.34, -W + 0.1, 2.53), G(0, -W + 0.1, 2.53), 0.02, 5);
        const lc = G(-0.36, 0.72, 2.0);
        ball('lantern', lc, 0.15, 1.35);
        tube('old', hi(lc, 0.19), hi(lc, 0.23), 0.07, 7);
        cab.push(...hi(lc, 0.23), ...hi(lc, 0.75));
        glow(G(-0.1, 0, 1.7), neg(eu), 2.2);
        const cp = G(0.95, 0, 0.05);
        crowdAddSpot('stall', cp[0], cp[1], cp[2], { dir: Math.atan2(-uz, -ux), n: j(3, 5) < 0.5 ? 3 : 2, r: 0.72 });
      } else if (kind === 'home') {
        // a front door of its own
        if (brick) bx('wall2', -0.02, 0.1, -W, W, 0, TH, null, 'ut');
        else bx(wl, -0.02, 0.1, -W, W, 0, TH, null, 'ut');
        const dv = j(4, 1) < 0.5 ? -0.28 : 0.28;
        panel('door' + ((j(4, 2) * 2) | 0), -0.06, dv - 0.42, dv + 0.42, 0.14, 2.14);
        bx('white', -0.13, 0, dv - 0.52, dv - 0.42, 0.05, 2.16, null, 'u');
        bx('white', -0.13, 0, dv + 0.42, dv + 0.52, 0.05, 2.16, null, 'u');
        bx('white', -0.17, 0, dv - 0.58, dv + 0.58, 2.14, 2.28);
        bx('white', -0.42, 0, dv - 0.55, dv + 0.55, 0.05, 0.14, null, 'u');
        const wv = dv < 0 ? 0.62 : -0.62;
        panel('window', -0.05, wv - 0.27, wv + 0.27, 1.2, 1.8);
        bx('wood', -0.16, -0.02, wv - 0.3, wv + 0.3, 1.14, 1.2);
        glow(G(-0.07, wv, 1.5), neg(eu), 1.1);
        lamp(G(-0.28, dv, 2.42));
        glow(G(-0.07, dv, 2.35), neg(eu), 1.5);
        pot(-0.36, wv - 0.12);
        pot(-0.36, wv + 0.24);
        if (j(4, 3) < 0.5) {
          // the washing line hangs from the rail's corner post, carried on up (a pole of its own stood loose on the terrace)
          const a = G(-HSTAIR.terr + 0.06, -W + 0.06, 1.95),
            b = G(0, -W + 0.06, 2.1);
          tube('old', G(-HSTAIR.terr + 0.06, -W + 0.06, 0.9), hi(a, 0.05), 0.028, 6);
          cable(a, b, 0.08);
          for (let k = 0; k < 5; k++)
            cloth(
              (j(4, k + 5) * 5) | 0,
              hi(mix(a, b, 0.1 + k * 0.17), -0.06),
              hi(mix(a, b, 0.23 + k * 0.17), -0.06),
              0.5 + 0.25 * j(k, 4)
            );
        } else {
          bx('wood', -2.4, -1.2, 0.5, 0.86, 0.42, 0.49);
          for (const u of [-2.3, -1.4]) bx('wood', u, u + 0.08, 0.52, 0.84, 0.05, 0.42, null, 'u');
        }
        // a doorway for the crowd only where the steps meet the terrace: these rooms keep to themselves
      } else if (kind === 'shop') {
        const sheet = brick ? 'wall' + ((j(5, 2) * 5) | 0) : wl;
        bx(sheet, -0.02, 0.1, 0.9, W, 0, TH, null, 'ut');
        bx(sheet, -0.02, 0.1, -W, -0.88, 0, TH, null, 'ut');
        bx(sheet, -0.02, 0.1, -0.88, 0.9, TH - 0.5, TH, null, 't');
        panel('door1', 0.02, 0.22, 0.9, 0.05, TH - 0.5);
        panel('inside', 1.1, -0.88, 0.22, 0.4, TH - 0.1);
        for (const v of [-0.88, 0.22])
          face('ember', G(0.1, v, 0), G(1.1, v, 0), G(1.1, v, TH - 0.1), G(0.1, v, TH - 0.1), v < 0 ? ev : neg(ev));
        bx(sheet, -0.06, 0.08, -0.88, 0.2, 0.05, 0.84, null, 'ut');
        bx('wood', -0.34, 0.12, -0.92, 0.22, 0.84, 0.91);
        // the shutter, propped up over the bench, and the arm on it
        for (const s of [1, -1])
          face('wood', G(-0.82, -0.9, 1.98), G(-0.82, 0.22, 1.98), G(0, 0.22, TH - 0.48), G(0, -0.9, TH - 0.48), [
            0,
            s,
            0
          ]);
        tube('iron', G(-0.8, 0.16, 1.98), G(-0.04, 0.16, 1.35), 0.018, 4);
        const a = G(-0.1, -0.74, 0.97),
          e = G(-0.12, -0.36, 1.2),
          w = G(-0.14, 0.0, 1.02);
        tube('bronze', a, e, 0.065, 7, 0.05);
        ball('old', e, 0.075);
        tube('bronze', e, w, 0.048, 7, 0.035);
        ball('bronze', a, 0.09);
        ball('copper', w, 0.055);
        for (let k = 0; k < 5; k++)
          tube('iron', G(1.04, -0.78 + k * 0.2, 1.95), G(1.04, -0.78 + k * 0.2, 1.5 + j(5, k) * 0.25), 0.022, 4);
        name(j(5, 1) < 0.6 ? 6 : 7, -0.82, 0.82);
        lamp(G(-0.42, -0.35, 2.0));
        glow(G(-0.08, -0.3, 1.5), neg(eu), 1.7);
        // what waits to be mended
        for (let k = 0; k < 3; k++) {
          const c = G(-1.1 - k * 0.5, 0.72, 0.05);
          tube(['copper', 'green', 'lead'][k], c, hi(c, 0.42 + 0.2 * j(5, k + 8)), 0.17, 9, 0.13);
        }
      } else {
        // the shrine: a niche with a lamp to either side, the public tap and its basin below
        bx(brick ? 'wall1' : wl, -0.02, 0.1, -W, W, 0, TH, null, 'ut');
        panel('red', -0.04, -0.5, 0.5, 1.08, 2.14);
        for (const v of [-0.6, 0.5]) bx('white', -0.2, -0.02, v, v + 0.1, 1.0, 2.16, null, 'u');
        bx('white', -0.26, -0.02, -0.68, 0.68, 2.16, 2.3);
        bx('white', -0.4, -0.02, -0.68, 0.68, 0.92, 1.0);
        for (const v of [-0.22, 0.22]) {
          const c = G(-0.2, v, 1.0);
          tube('bronze', c, hi(c, 0.5), 0.1, 8, 0.07);
          ball('bronze', hi(c, 0.6), 0.075, 1.15);
          tube('bronze', hi(c, 0.42), G(-0.24, v + (v < 0 ? -0.18 : 0.18), 1.68), 0.026, 5);
        }
        for (const v of [-0.44, 0.44, 0]) {
          const c = G(-0.32, v, 1.0);
          tube('white', c, hi(c, 0.11), 0.03, 6);
          ball('bulb', hi(c, 0.15), 0.028);
        }
        glow(G(-0.06, 0, 1.5), neg(eu), 1.5);
        bx('white', -0.95, -0.02, -0.62, 0.62, 0.05, 0.55, null, 'ut');
        bx('white', -0.95, -0.85, -0.62, 0.62, 0.55, 0.62, null, 'u');
        for (const v of [-0.62, 0.52]) bx('white', -0.95, -0.02, v, v + 0.1, 0.55, 0.62, null, 'u');
        face('water', G(-0.85, -0.52, 0.56), G(-0.02, -0.52, 0.56), G(-0.02, 0.52, 0.56), G(-0.85, 0.52, 0.56), up);
        pipe('bronze', [G(0, 0, 0.8), G(-0.4, 0, 0.8), G(-0.44, 0, 0.7)], 0.04);
        tube('water', G(-0.44, 0, 0.7), G(-0.44, 0, 0.55), 0.018, 5);
        pot(-0.35, 0.8);
        pot(-0.35, -0.8);
      }
    }

    if (cab.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(cab, 3));
      city.add(new THREE.LineSegments(g, W3.mats.cable));
    }
    if (steam.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(steam.map(q => q.slice(0, 3)).flat(), 3));
      g.setAttribute(
        'aS',
        new THREE.Float32BufferAttribute(
          steam.map(q => q[3]),
          1
        )
      );
      const pts = new THREE.Points(g, W3.mats.hrSteam),
        sz = new THREE.Vector2();
      pts.renderOrder = 6;
      pts.onBeforeRender = (r, s, cam) => {
        W3.mats.hrSteam.uniforms.uH.value = r.getDrawingBufferSize(sz).y * 0.5 * cam.projectionMatrix.elements[5];
      };
      city.add(pts);
    }
  };
