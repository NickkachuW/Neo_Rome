  /* ================= the hanging funiculars: girders, steel arches, river arches, station houses (plan: 01-map/hanging.js) =================
     Riveted steel throughout (Nicolas, 19 Dec 2026). Two plate girders run along each line, one either side of the
     street's middle, HANG.CL over the street. Every HANG.ARCH metres a steel arch spans the street from house front to
     house front, on two steel posts standing against the fronts, and the girders hang from it. Over the river two
     steel ribs spring from the quays and carry cross beams the girders hang from. These are built once, in the rest
     pass. Each station is carved out of the houses already standing either side of the street (Nicolas, 19 Dec 2026:
     no new buildings): in the pass that builds the block a station lies in, the house front is found, and a hall at
     the cars' floor height, a stair at its back and a passage from a street door are cut out of everything that pass
     built (triangles clipped, solids split, relief and roof props dropped), then lined in stone with a steel loggia
     to the street and a gallery out to the car. Where no house stands there, a plain house is put up first and
     carved the same way. The cars themselves are in 08-world/hanging.js. */
  if (ROME && typeof hangLines === 'function' && hangLines().length) {
    const MW = W3.mats.wall,
      MR = W3.mats.roof;
    if (!MW.hangSteel) {
      const tex = canvasTex(128, 128, (g, w, h) => {
        g.fillStyle = '#4f5d5a';
        g.fillRect(0, 0, w, h);
        speckle(g, w, h, 900, 0.12);
        g.fillStyle = 'rgba(20,26,26,0.45)';
        g.fillRect(0, 0, w, 6);
        g.fillRect(0, h - 6, w, 6);
        g.fillRect(0, 0, 6, h);
        g.fillStyle = 'rgba(170,185,180,0.5)';
        for (let x = 10; x < w; x += 14) {
          g.fillRect(x, 2, 3, 3);
          g.fillRect(x, h - 5, 3, 3);
        }
        for (let y = 10; y < h; y += 14) g.fillRect(2, y, 3, 3);
        g.fillStyle = 'rgba(120,70,40,0.18)';
        for (let i = 0; i < 14; i++) g.fillRect(hash2(i, 4) * w, hash2(i, 9) * h, 6 + 10 * hash2(i, 2), 3);
      });
      MW.hangSteel = MR.hangSteel = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
    }
    if (REST) W3.hangLog = { lines: 0, arches: 0, ribs: 0, carved: 0, built: 0, steps: 0 };
    const HL = W3.hangLog || (W3.hangLog = { lines: 0, arches: 0, ribs: 0, carved: 0, built: 0, steps: 0 });
    // an upright quad strip piece of steel: a box between two map points p, q (its width w across p..q), y0..y1 at p
    // and y2..y3 at q
    const beam = (p, q, w, ya0, ya1, yb0, yb1) => {
      const dx = q[0] - p[0],
        dz = q[1] - p[1],
        l = Math.hypot(dx, dz) || 1,
        nx = (-dz / l) * (w / 2),
        nz = (dx / l) * (w / 2),
        A = [p[0] + nx, p[1] + nz],
        B = [q[0] + nx, q[1] + nz],
        C = [q[0] - nx, q[1] - nz],
        D = [p[0] - nx, p[1] - nz],
        U = l,
        side = (a, b, y0a, y1a, y0b, y1b) =>
          quad(
            'W:hangSteel',
            [a[0], y0a, a[1]],
            [b[0], y0b, b[1]],
            [b[0], y1b, b[1]],
            [a[0], y1a, a[1]],
            [0, y0a],
            [U, y0b],
            [U, y1b],
            [0, y1a]
          );
      side(A, B, ya0, ya1, yb0, yb1);
      side(C, D, yb0, yb1, ya0, ya1);
      side(B, C, yb0, yb1, yb0, yb1);
      side(D, A, ya0, ya1, ya0, ya1);
      quad('R:hangSteel', [A[0], ya1, A[1]], [D[0], ya1, D[1]], [C[0], yb1, C[1]], [B[0], yb1, B[1]], Z2, Z2, Z2, Z2);
      quad('R:hangSteel', [A[0], ya0, A[1]], [B[0], yb0, B[1]], [C[0], yb0, C[1]], [D[0], ya0, D[1]], Z2, Z2, Z2, Z2);
    };
    // a level slab you can stand on: top, underside and edges, and its solid
    const slab = (poly, y0, y1, key, edgeKey) => {
      flat(key, poly, y1);
      flat(key, poly.slice().reverse(), y0);
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i],
          b = poly[(i + 1) % poly.length];
        quad(
          'W:' + (edgeKey || 'blockStone'),
          [a[0], y0, a[1]],
          [b[0], y0, b[1]],
          [b[0], y1, b[1]],
          [a[0], y1, a[1]],
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        );
      }
      solid(poly, y0, y1);
    };
    for (const L of REST ? hangLines() : []) {
      HL.lines++;
      const st0 = L.stations[0].s - 8,
        st1 = L.stations[L.stations.length - 1].s + 8,
        A = (s, v) => hangAt(L, s, v),
        R = s => hangRail(L, s),
        G = s => hangStreet(L, s),
        wet = s => L.water && s > L.water[0] - 1 && s < L.water[1] + 1;
      // the girders, in 2 m pieces
      for (let s = st0; s < st1; s += 2) {
        const s2 = Math.min(st1, s + 2);
        for (const sd of [-1, 1])
          beam(A(s, sd * HANG.GIRD), A(s2, sd * HANG.GIRD), 0.45, R(s) - 1.2, R(s), R(s2) - 1.2, R(s2));
      }
      // the arches over the street, on posts against the house fronts
      const h = L.half - 0.3;
      for (let s = st0 + 2; s <= st1 - 1; s += HANG.ARCH) {
        if (wet(s) || (L.water && Math.abs(s - L.water[0]) < 4) || (L.water && Math.abs(s - L.water[1]) < 4)) continue;
        HL.arches++;
        const r = R(s),
          yS = r - 1.4,
          yC = r + 1.9,
          N = 12,
          // a circular arc through (±h, yS) and (0, yC)
          rad = (h * h + (yC - yS) ** 2) / (2 * (yC - yS)),
          yc0 = yC - rad,
          arcY = v => yc0 + Math.sqrt(Math.max(0, rad * rad - v * v));
        for (let k = 0; k < N; k++) {
          const v0 = -h + (2 * h * k) / N,
            v1 = -h + (2 * h * (k + 1)) / N;
          beam(A(s, v0), A(s, v1), 0.4, arcY(v0) - 0.55, arcY(v0), arcY(v1) - 0.55, arcY(v1));
        }
        for (const sd of [-1, 1]) {
          const gy = G(s) - 0.3;
          // the post, square, with a wider foot and a capital where the arch springs
          beam(A(s - 0.25, sd * h), A(s + 0.25, sd * h), 0.5, gy, yS, gy, yS);
          beam(A(s - 0.4, sd * h), A(s + 0.4, sd * h), 0.75, gy, gy + 0.9, gy, gy + 0.9);
          beam(A(s - 0.35, sd * h), A(s + 0.35, sd * h), 0.7, yS - 0.3, yS + 0.1, yS - 0.3, yS + 0.1);
          // the hanger from the arch down to the girder
          const v = sd * HANG.GIRD;
          beam(A(s - 0.08, v), A(s + 0.08, v), 0.16, r - 0.1, arcY(v) - 0.5, r - 0.1, arcY(v) - 0.5);
        }
      }
      // over the river: two ribs from quay to quay, cross beams every 4 m, the girders hung from them
      if (L.water) {
        const sa = L.water[0] - 1,
          sb = L.water[1] + 1,
          span = sb - sa,
          yQ = L.quayY,
          top = R((sa + sb) / 2) + 5,
          ry = t => yQ + (top - yQ) * (1 - (2 * t - 1) ** 2),
          N = Math.ceil(span / 2.5);
        HL.ribs += 2;
        for (const sd of [-1, 1]) {
          const v = sd * 3.5;
          for (let k = 0; k < N; k++) {
            const t0 = k / N,
              t1 = (k + 1) / N;
            beam(A(sa + span * t0, v), A(sa + span * t1, v), 0.6, ry(t0) - 1.1, ry(t0), ry(t1) - 1.1, ry(t1));
          }
          // the ribs' feet: stone blocks on the quays
          const f0 = A(sa - 1.5, v),
            f1 = A(sa + 1, v),
            f2 = A(sb - 1, v),
            f3 = A(sb + 1.5, v);
          beam(f0, f1, 1.6, yQ - 1, yQ + 0.8, yQ - 1, yQ + 0.8);
          beam(f2, f3, 1.6, yQ - 1, yQ + 0.8, yQ - 1, yQ + 0.8);
        }
        for (let u = 4; u < span - 3; u += 4) {
          const s = sa + u,
            t = u / span,
            y = ry(t),
            r = R(s);
          beam(A(s, -3.5), A(s, 3.5), 0.3, r, r + 0.35, r, r + 0.35);
          // up from the cross beam to the rib, or down to it where the rib runs below the rails
          for (const sd of [-1, 1]) {
            const v = sd * 3.5;
            if (y - 1.1 > r + 0.35) beam(A(s - 0.1, v), A(s + 0.1, v), 0.3, r + 0.35, y - 1.1, r + 0.35, y - 1.1);
            else if (y < r) beam(A(s - 0.12, v), A(s + 0.12, v), 0.35, y, r, y, r);
          }
        }
      }
    }

    /* ----- the stations, carved out of the houses ----- */
    // a station side: its line L, station st, side sd (+1 left of the line, -1 right); u along the line from the
    // station's middle, w out from the line's middle on that side
    const H = HANG.HOUSE,
      DEEP = HANG.DEEP,
      GV = HANG.GIRD + 1.24 + 0.06; // where the gallery starts, beside the car's doorstep
    const frameOf = (L, st, sd) => {
      const o = L.pts[0];
      return {
        P: (u, w) => hangAt(L, st.s + u, sd * w),
        loc: (x, z) => {
          const dx = x - o.x,
            dz = z - o.y;
          return [dx * L.ax + dz * L.ay - st.s, sd * (dx * L.nx + dz * L.ny)];
        },
        // the way the street rises along u
        up: hangStreet(L, st.s + H) >= hangStreet(L, st.s - H) ? 1 : -1,
        G: u => hangStreet(L, st.s + u)
      };
    };
    // a level rectangle in the frame, wound counter-clockwise on the map whichever side
    const rectOf = (fr, sd) => (ua, ub, wa, wb) => {
      const q = [fr.P(ua, wa), fr.P(ub, wa), fr.P(ub, wb), fr.P(ua, wb)];
      return sd > 0 ? q : q.reverse();
    };
    // the house front beside a station: the w where most upright wall faces the street at the platform's height,
    // and the material most of that wall is in; null where no house front stands there
    const findFront = (L, fr, F) => {
      const bins = new Map(),
        keys = new Map();
      let total = 0;
      const yS = Math.min(fr.G(-H), fr.G(H)) + 1,
        band = boxPlanes({ u0: -H + 1, u1: H - 1, w0: L.half - 4, w1: L.half + 5, y0: yS, y1: F + 5 }),
        cs = [fr.P(-H, L.half - 4), fr.P(H, L.half - 4), fr.P(H, L.half + 5), fr.P(-H, L.half + 5)],
        X0 = Math.min(...cs.map(c => c[0])),
        X1 = Math.max(...cs.map(c => c[0])),
        Z0 = Math.min(...cs.map(c => c[1])),
        Z1 = Math.max(...cs.map(c => c[1]));
      for (const key in B) {
        if (key[0] !== 'W' || /^W:(hedge|iron|vine|pot|trades|cable|rail|fence)/.test(key)) continue;
        const P = B[key].pos,
          N = B[key].nor;
        for (let j = 0; j < P.length; j += 9) {
          if (Math.abs(N[j + 1]) > 0.3) continue;
          const x0 = Math.min(P[j], P[j + 3], P[j + 6]),
            x1 = Math.max(P[j], P[j + 3], P[j + 6]),
            z0 = Math.min(P[j + 2], P[j + 5], P[j + 8]),
            z1 = Math.max(P[j + 2], P[j + 5], P[j + 8]);
          if (x1 < X0 || x0 > X1 || z1 < Z0 || z0 > Z1) continue;
          if (Math.max(P[j + 1], P[j + 4], P[j + 7]) < F - 1 || Math.min(P[j + 1], P[j + 4], P[j + 7]) > F + 5)
            continue;
          // running along the street (the walls are double-sided, so which way they face says nothing)
          const [, w0] = fr.loc(P[j], P[j + 2]),
            [, wn] = fr.loc(P[j] + N[j], P[j + 2] + N[j + 2]);
          if (Math.abs(w0 - wn) < 0.6) continue;
          // the part of it inside the band at the platform's height, in front of the station
          let poly = [0, 1, 2].map(k => {
            const l = fr.loc(P[j + k * 3], P[j + k * 3 + 2]);
            return [P[j + k * 3], P[j + k * 3 + 1], P[j + k * 3 + 2], 0, 0, l[0], l[1]];
          });
          for (const f of band) if (poly.length >= 3) poly = clipPoly(poly, f, false);
          if (poly.length < 3) continue;
          let ax = 0,
            ay = 0,
            az = 0,
            wm = 0;
          for (let k = 1; k < poly.length - 1; k++) {
            const a = poly[0],
              b = poly[k],
              c = poly[k + 1],
              ux = b[0] - a[0],
              uy = b[1] - a[1],
              uz = b[2] - a[2],
              vx = c[0] - a[0],
              vy = c[1] - a[1],
              vz = c[2] - a[2];
            ax += (uy * vz - uz * vy) / 2;
            ay += (uz * vx - ux * vz) / 2;
            az += (ux * vy - uy * vx) / 2;
          }
          for (const p of poly) wm += p[6] / poly.length;
          const area = Math.hypot(ax, ay, az),
            b = Math.round(wm * 4);
          bins.set(b, (bins.get(b) || 0) + area);
          keys.set(key + '|' + b, (keys.get(key + '|' + b) || 0) + area);
          total += area;
        }
      }
      if (total < 10) return null;
      // the nearest 1.5 m deep band of wall to the street with enough of it: the house front
      let best = 0,
        bw = 0;
      for (const b of [...bins.keys()].sort((a, c) => a - c)) {
        let a = 0;
        for (let d = 0; d <= 6; d++) a += bins.get(b + d) || 0;
        if (a >= 8) {
          [best, bw] = [a, b + 3];
          break;
        }
      }
      if (best < 8) return null;
      let sa = 0,
        sw = 0;
      for (let d = -3; d <= 3; d++) {
        const a = bins.get(bw + d) || 0;
        sa += a;
        sw += a * (bw + d);
      }
      bw = Math.round((sw / sa) * 4) / 4;
      let kb = 0,
        key = 'W:brickR';
      for (const [k, a] of keys) {
        const [kk, b] = k.split('|');
        if (
          Math.abs(+b - bw) <= 3 &&
          a > kb &&
          !/^W:(marble|trades|pot|iron|vine|fresco|myth|arc|hedge|plinth|tab)/.test(kk)
        )
          [kb, key] = [a, kk];
      }
      // how high the house goes: the top of the wall facing the street along the station
      const wf = bw / 4;
      let top = -Infinity;
      for (const k in B) {
        if (k[0] !== 'W') continue;
        const P = B[k].pos,
          N = B[k].nor;
        for (let j = 0; j < P.length; j += 9) {
          if (Math.abs(N[j + 1]) > 0.3) continue;
          for (let q = 0; q < 3; q++) {
            const y = P[j + q * 3 + 1];
            if (y <= top) continue;
            const [u, w] = fr.loc(P[j + q * 3], P[j + q * 3 + 2]);
            if (Math.abs(u) < H + 2 && Math.abs(w - wf) < 1.2) top = y;
          }
        }
      }
      return { w: wf, key: key.slice(2), area: best, top };
    };
    // cut a box (u0..u1, w0..w1, y0..y1 in the frame) out of the triangles in B (from index since[key] on) and out of
    // the solids in the list
    const clipPoly = (poly, f, keepOut) => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i],
          b = poly[(i + 1) % poly.length],
          fa = keepOut ? -f(a) : f(a),
          fb = keepOut ? -f(b) : f(b);
        if (fa <= 0) out.push(a);
        if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) {
          const t = fa / (fa - fb);
          out.push(a.map((x, k) => x + (b[k] - x) * t));
        }
      }
      return out;
    };
    const boxPlanes = bx => [
      p => bx.u0 - p[5],
      p => p[5] - bx.u1,
      p => bx.w0 - p[6],
      p => p[6] - bx.w1,
      p => bx.y0 - p[1],
      p => p[1] - bx.y1
    ];
    const carveTris = (fr, bx, since) => {
      const pl = boxPlanes(bx),
        cs = [fr.P(bx.u0, bx.w0), fr.P(bx.u1, bx.w0), fr.P(bx.u1, bx.w1), fr.P(bx.u0, bx.w1)],
        X0 = Math.min(...cs.map(c => c[0])) - 0.01,
        X1 = Math.max(...cs.map(c => c[0])) + 0.01,
        Z0 = Math.min(...cs.map(c => c[1])) - 0.01,
        Z1 = Math.max(...cs.map(c => c[1])) + 0.01;
      let cut = 0;
      for (const key in B) {
        const b = B[key],
          P = b.pos,
          N = b.nor,
          U = b.uv,
          j0 = since ? (since[key] || 0) * 9 : 0;
        let hit = false;
        for (let j = j0; j < P.length && !hit; j += 9) {
          const x0 = Math.min(P[j], P[j + 3], P[j + 6]),
            x1 = Math.max(P[j], P[j + 3], P[j + 6]),
            z0 = Math.min(P[j + 2], P[j + 5], P[j + 8]),
            z1 = Math.max(P[j + 2], P[j + 5], P[j + 8]),
            y0 = Math.min(P[j + 1], P[j + 4], P[j + 7]),
            y1 = Math.max(P[j + 1], P[j + 4], P[j + 7]);
          if (x1 > X0 && x0 < X1 && z1 > Z0 && z0 < Z1 && y1 > bx.y0 && y0 < bx.y1) hit = true;
        }
        if (!hit) continue;
        const np = Array.from(P.slice(0, j0)),
          nn = Array.from(N.slice(0, j0)),
          nu = Array.from(U.slice(0, (j0 / 9) * 6)),
          G = b.ng,
          ng = G ? Array.from(G.slice(0, j0)) : null;
        for (let j = j0, i = (j0 / 9) * 6; j < P.length; j += 9, i += 6) {
          const tri = [0, 1, 2].map(k => {
            const x = P[j + k * 3],
              y = P[j + k * 3 + 1],
              z = P[j + k * 3 + 2],
              l = fr.loc(x, z);
            return [x, y, z, U[i + k * 2], U[i + k * 2 + 1], l[0], l[1]];
          });
          let outside = false;
          for (const f of pl) if (tri.every(p => f(p) >= -1e-6)) outside = true;
          const keep = [];
          if (outside) keep.push(tri);
          else {
            cut++;
            let rem = tri;
            for (const f of pl) {
              const o = clipPoly(rem, f, true);
              if (o.length >= 3) keep.push(o);
              rem = clipPoly(rem, f, false);
              if (rem.length < 3) break;
            }
          }
          for (const poly of keep)
            for (let k = 1; k < poly.length - 1; k++)
              for (const p of [poly[0], poly[k], poly[k + 1]]) {
                np.push(p[0], p[1], p[2]);
                nn.push(N[j], N[j + 1], N[j + 2]);
                nu.push(p[3], p[4]);
                if (ng) ng.push(G[j], G[j + 1], G[j + 2]);
              }
        }
        b.pos = np;
        b.nor = nn;
        b.uv = nu;
        b.ng = ng;
      }
      return cut;
    };
    // the solids: each one that reaches into the box is taken out of the grid and put back as the pieces outside it
    const solidCells = s => {
      const o = [];
      for (let gx = (s.x0 / 40) | 0; gx <= ((s.x1 / 40) | 0); gx++)
        for (let gz = (s.z0 / 40) | 0; gz <= ((s.z1 / 40) | 0); gz++) o.push(gx * 1024 + gz);
      return o;
    };
    const carveSolids = (fr, bx, list) => {
      const pl2 = [p => bx.u0 - p[2], p => p[2] - bx.u1, p => bx.w0 - p[3], p => p[3] - bx.w1];
      for (const s of list) {
        if (!s || s.gone || s.y1 <= bx.y0 || s.y0 >= bx.y1) continue;
        const loc = s.outer.map(q => {
          const l = fr.loc(q[0], q[1]);
          return [q[0], q[1], l[0], l[1]];
        });
        let outside = false;
        for (const f of pl2) if (loc.every(p => f(p) >= -1e-6)) outside = true;
        if (outside) continue;
        s.gone = true;
        for (const k of solidCells(s)) {
          const l = W3.solidGrid.get(k);
          if (l) {
            const i = l.indexOf(s);
            if (i >= 0) l.splice(i, 1);
          }
        }
        const i = W3.solids.indexOf(s);
        if (i >= 0) W3.solids.splice(i, 1);
        if (s.y0 < bx.y0) solid(s.outer, s.y0, bx.y0, s.holes);
        if (s.y1 > bx.y1) solid(s.outer, bx.y1, s.y1, s.holes);
        const m0 = Math.max(s.y0, bx.y0),
          m1 = Math.min(s.y1, bx.y1);
        let rem = loc;
        for (const f of pl2) {
          const o = clipPoly(rem, f, true);
          if (o.length >= 3)
            solid(
              o.map(p => [p[0], p[1]]),
              m0,
              m1,
              s.holes
            );
          rem = clipPoly(rem, f, false);
          if (rem.length < 3) break;
        }
      }
    };
    // the solids this pass made near a point
    const solidsNear = (x, z, r) => {
      const o = new Set(),
        t = W3.tileId || 0;
      for (let gx = ((x - r) / 40) | 0; gx <= (((x + r) / 40) | 0); gx++)
        for (let gz = ((z - r) / 40) | 0; gz <= (((z + r) / 40) | 0); gz++)
          for (const s of W3.solidGrid.get(gx * 1024 + gz) || []) if (s.t === t) o.add(s);
      return [...o];
    };
    // relief and roof props whose middle falls in the box
    const dropProps = (fr, bx) => {
      for (const T of [typeof RF === 'object' ? RF : null, typeof RO === 'object' ? RO : null])
        if (T)
          for (const k in T) {
            const l = T[k];
            let n = 0;
            for (const e of l) {
              const [u, w] = fr.loc(e[0], e[2]);
              if (
                u > bx.u0 - 0.3 &&
                u < bx.u1 + 0.3 &&
                w > bx.w0 - 0.3 &&
                w < bx.w1 + 0.3 &&
                e[1] > bx.y0 - 0.5 &&
                e[1] < bx.y1 + 0.3
              )
                continue;
              l[n++] = e;
            }
            l.length = n;
          }
    };

    // one station side: find the front (or put up a plain house), cut the station out, line it
    const station = (L, st, sd, rest) => {
      const fr = frameOf(L, st, sd),
        P = fr.P,
        R4 = rectOf(fr, sd),
        F = st.F,
        yL = F + 4.4,
        up = fr.up;
      let front = rest ? null : findFront(L, fr, F); // the rest pass builds no houses of its own to carve
      const sinceB = {},
        solidMark = W3.solids.length;
      if (rest) for (const k in B) sinceB[k] = B[k].pos.length / 9;
      const wF = front ? front.w : L.half,
        wB = wF + DEEP,
        ws0 = wB - 2.6,
        ws1 = wB - 0.3,
        uC = up * (H - 1.5), // the passage from the street door, at the uphill end where the street is higher
        uE = uC - up * 0.9, // the stair's foot, beside the passage
        uF = uC + up * 0.9,
        yDoor = fr.G(uC),
        nSt = Math.max(2, Math.ceil((F - yDoor) / 0.19)),
        rise = (F - yDoor) / nSt,
        run = Math.min(0.28, (2 * H - 4.4) / nSt),
        uTop = uE - up * nSt * run,
        sLo = Math.min(uTop, uE),
        sHi = Math.max(uTop, uE),
        cLo = Math.min(uE, uF),
        cHi = Math.max(uE, uF),
        yHead = Math.min(yDoor + 2.6, F - 0.6);
      if (!front) {
        // no house front here: a plain house, its walls and roof, carved like any other below
        HL.built++;
        front = { w: wF, key: 'brickR' };
        const yB = Math.min(fr.G(-H), fr.G(H)) - 1.5,
          yT = Math.max(F + 9, Math.max(fr.G(-H), fr.G(H)) + 8),
          side = (ua, wa, ub, wb, inU, inW) => {
            const a = P(ua, wa),
              b = P(ub, wb);
            if (yT > F) wall('brickR', a, b, Math.max(yB, F - 0.4), yT, F, P(inU, inW));
            wall('blockStone', a, b, yB, F - 0.4, F, P(inU, inW));
          };
        side(-H, wF, H, wF, 0, wF + 1);
        side(-H, wB, H, wB, 0, wB - 1);
        side(-H, wF, -H, wB, -H + 1, wF + 1);
        side(H, wF, H, wB, H - 1, wF + 1);
        flat('travRoof', R4(-H, H, wF, wB), yT);
        beam(P(-H, wF - 0.15), P(H, wF - 0.15), 0.4, yT - 0.5, yT, yT - 0.5, yT);
        solid(R4(-H, H, wF, wB), yB, yT);
      } else {
        HL.carved++;
        if (front.top < yL + 0.6) {
          // the house is lower than the hall: it gets a storey on top, in its own wall, for the hall to be cut into
          HL.raised = (HL.raised || 0) + 1;
          const y0 = Math.min(front.top, F - 0.4) - 0.3,
            yT = yL + 0.7,
            up4 = (ua, wa, ub, wb, inU, inW, k) => wall(k, P(ua, wa), P(ub, wb), y0, yT, F, P(inU, inW));
          up4(-H, wF, H, wF, 0, wF + 1, front.key);
          up4(-H, wB, H, wB, 0, wB - 1, front.key);
          up4(-H, wF, -H, wB, -H + 1, wF + 1, front.key);
          up4(H, wF, H, wB, H - 1, wF + 1, front.key);
          flat('travRoof', R4(-H, H, wF, wB), yT);
          beam(P(-H, wF - 0.15), P(H, wF - 0.15), 0.4, yT - 0.4, yT, yT - 0.4, yT);
          solid(R4(-H, H, wF, wB), y0, yT);
        }
      }
      // the three voids: the hall (with the room over the street out to the gallery), the stairwell and passage
      const boxes = [
        { u0: -H, u1: H, w0: GV, w1: wB + 0.05, y0: F - 0.4, y1: yL + 0.05 },
        {
          u0: Math.min(sLo, cLo) - 0.05,
          u1: Math.max(sHi, cHi) + 0.05,
          w0: ws0 - 0.05,
          w1: wB + 0.05,
          y0: yDoor - 0.3,
          y1: F - 0.3
        },
        { u0: cLo - 0.05, u1: cHi + 0.05, w0: wF - 0.8, w1: ws0 + 0.05, y0: yDoor - 0.3, y1: yHead + 0.05 }
      ];
      const mid = P(0, wF + DEEP / 2);
      for (const bx of boxes) {
        carveTris(fr, bx, rest ? sinceB : null);
        carveSolids(fr, bx, rest ? W3.solids.slice(solidMark) : solidsNear(mid[0], mid[1], 30));
        if (!rest) dropProps(fr, bx);
      }
      // where the way in runs, for tests: the street door, the stair's foot and the hall floor past its top
      (W3.hangWay = W3.hangWay || {})[st.name + (sd > 0 ? ' L' : ' R')] = {
        door: P(uC, wF - 1.5),
        foot: P(uC, (ws0 + ws1) / 2),
        top: P(uTop - up * 1.2, (ws0 + ws1) / 2),
        hall: P(0, wF + 1.5),
        F,
        yDoor
      };
      // ---- the lining ----
      // an upright face from (ua, wa) to (ub, wb), y0..y1, facing away from the point (bu, bw) behind it
      const face = (k, ua, wa, ub, wb, y0, y1, bu, bw) => {
        if (y1 - y0 > 0.02) wall(k, P(ua, wa), P(ub, wb), y0, y1, F, P(bu, bw));
      };
      const thin = (ua, ub, wa, wb, y0, y1) =>
        solid(R4(Math.min(ua, ub), Math.max(ua, ub), Math.min(wa, wb), Math.max(wa, wb)), y0, y1);
      const S = 'blockStone';
      // the hall: floor round the stairwell, ceiling, back and end walls (inside and, where the house is shallow, out)
      slab(R4(-H + 0.3, H - 0.3, wF + 0.3, ws0), F - 0.35, F, 'travRoof');
      if (sLo > -H + 0.3) slab(R4(-H + 0.3, sLo, ws0, ws1), F - 0.35, F, 'travRoof');
      if (sHi < H - 0.3) slab(R4(sHi, H - 0.3, ws0, ws1), F - 0.35, F, 'travRoof');
      flat('travRoof', R4(-H, H, wF, wB).slice().reverse(), yL);
      flat('travRoof', R4(-H, H, wF, wB), yL + 0.05);
      face(S, -H + 0.3, ws1, H - 0.3, ws1, yDoor - 0.3, yL, 0, wB);
      face(front.key, -H, wB, H, wB, yDoor - 0.3, yL + 0.05, 0, ws1);
      thin(-H, H, ws1, wB, yDoor - 0.3, yL);
      for (const e of [-1, 1]) {
        face(S, e * (H - 0.3), wF + 0.3, e * (H - 0.3), ws1, F - 0.4, yL, e * H, wF + 1);
        face(front.key, e * H, wF, e * H, wB, F - 0.4, yL + 0.05, 0, wF + 1);
        thin(e * (H - 0.3), e * H, wF, wB, F - 0.4, yL);
        // the front either side of the loggia: the house's own wall outside, stone inside, a reveal at the opening
        face(front.key, e * H, wF, e * 6.2, wF, F - 0.4, yL + 0.05, e * 9, wF + 1);
        face(S, e * (H - 0.3), wF + 0.3, e * 6.2, wF + 0.3, F, yL, e * 9, wF);
        face(S, e * 6.2, wF, e * 6.2, wF + 0.3, F - 0.4, yL, e * 7, wF + 0.15);
        thin(e * 6.2, e * H, wF - 0.05, wF + 0.3, F - 0.4, yL);
      }
      // the loggia: a steel lintel and sill, two steel posts
      beam(P(-6.4, wF + 0.1), P(6.4, wF + 0.1), 0.45, yL - 0.6, yL + 0.06, yL - 0.6, yL + 0.06);
      beam(P(-6.4, wF + 0.1), P(6.4, wF + 0.1), 0.45, F - 0.45, F, F - 0.45, F);
      for (const u of [-2.1, 2.1]) {
        beam(P(u - 0.2, wF + 0.1), P(u + 0.2, wF + 0.1), 0.4, F, yL - 0.6, F, yL - 0.6);
        thin(u - 0.2, u + 0.2, wF - 0.1, wF + 0.3, F, yL);
      }
      // the gallery out to the car, with steel rails at its ends
      slab(R4(-6.2, 6.2, GV, wF + 0.3), F - 0.35, F, 'travRoof', 'hangSteel');
      for (const u of [-6.2, 6.2]) {
        beam(P(u, GV + 0.2), P(u, wF), 0.08, F, F + 1.05, F, F + 1.05);
        thin(u - 0.05, u + 0.05, GV + 0.2, wF, F, F + 1.05);
      }
      // the stair: up from the passage along the back wall to the hall floor
      for (let k = 0; k < nSt; k++) {
        const ua = uE - up * k * run,
          ub = uE - up * (k + 1) * run,
          y1 = yDoor + rise * (k + 1),
          pg = R4(Math.min(ua, ub), Math.max(ua, ub), ws0, ws1);
        flat('stepTread', pg, y1);
        face('stepRiser', ua, ws0, ua, ws1, y1 - rise, y1, ua + up, (ws0 + ws1) / 2);
        solid(pg, yDoor - 0.3, y1);
        HL.steps++;
      }
      // the stairwell's walls: its front (to the hall floor's underside), its top end
      face(S, uTop, ws0, uE, ws0, yDoor - 0.3, F - 0.35, (uTop + uE) / 2, ws0 - 1);
      face(S, uTop, ws0, uTop, ws1, yDoor - 0.3, F - 0.35, uTop - up, (ws0 + ws1) / 2);
      thin(sLo, sHi, ws0 - 0.3, ws0, yDoor - 0.3, F - 0.35);
      // a rail along the stairwell's open edge (left open at the top for the way down) and across its foot end
      const rA = uTop + up * 1.4;
      beam(P(rA, ws0 + 0.05), P(uE, ws0 + 0.05), 0.08, F, F + 1.0, F, F + 1.0);
      beam(P(uE, ws0), P(uE, ws1), 0.08, F, F + 1.0, F, F + 1.0);
      thin(rA, uE, ws0, ws0 + 0.1, F, F + 1.0);
      thin(uE - 0.05, uE + 0.05, ws0, ws1, F, F + 1.0);
      // the passage: floor, ceiling, side walls, the wall over it into the stairwell, a steel door frame
      slab(R4(cLo, cHi, wF - 0.8, ws1), yDoor - 0.3, yDoor + 0.02, 'travRoof');
      flat('travRoof', R4(cLo, cHi, wF, ws0).slice().reverse(), yHead);
      face(S, uE, wF, uE, ws0, yDoor - 0.3, yHead, uE - up, (wF + ws0) / 2);
      face(S, uF, wF, uF, ws0, yDoor - 0.3, yHead, uF + up, (wF + ws0) / 2);
      face(S, uF, ws0, uF, ws1, yDoor - 0.3, F - 0.35, uF + up, (ws0 + ws1) / 2);
      face(S, uE, ws0, uF, ws0, yHead, F - 0.35, (uE + uF) / 2, ws0 - 1);
      thin(uE - 0.05 * up, uE, wF, ws0, yDoor, yHead);
      thin(uF, uF + 0.05 * up, wF, ws1, yDoor, F - 0.35);
      for (const u of [uE, uF])
        beam(P(u - 0.12, wF - 0.1), P(u + 0.12, wF - 0.1), 0.3, yDoor, yHead + 0.3, yDoor, yHead + 0.3);
      beam(P(cLo - 0.2, wF - 0.1), P(cHi + 0.2, wF - 0.1), 0.3, yHead, yHead + 0.35, yHead, yHead + 0.35);
    };
    /* ----- the cars' way: nothing the city built may stand in it (Nicolas, 20 Dec 2026) -----
       Along each line, in 2 m pieces, a box from just under the cars' floors to just under the girders and
       CAR_W either side of the line's middle (both cars, with a few centimetres to spare) is cut out of what this pass
       built: signs, balconies, relief, pipes, lamps, and where a straight line runs through a house, the house too.
       There the cut is lined (stone sides, a floor and a soffit), so the cars pass through it as through an arch. */
    const CAR_W = HANG.GIRD + 1.24 + 0.03;
    const clearWay = (L, rest) => {
      const fr = frameOf(L, { s: 0 }, 1),
        R4 = rectOf(fr, 1),
        s0 = Math.max(0, L.stations[0].s - HANG.CARL - 1),
        s1 = Math.min(L.len, L.stations[L.stations.length - 1].s + HANG.CARL + 1),
        n = Math.ceil((s1 - s0) / 2),
        boxes = [];
      for (let k = 0; k < n; k++) {
        const a = s0 + 2 * k,
          b = Math.min(s1, a + 2);
        // over the water the rails hang from cross beams: nothing to clear there but the beams' own posts
        if (L.water && b > L.water[0] - 1 && a < L.water[1] + 1) continue;
        boxes.push({
          u0: a,
          u1: b,
          w0: -CAR_W,
          w1: CAR_W,
          y0: Math.min(hangCarY(L, a), hangCarY(L, b)) - 0.25,
          y1: Math.min(hangRail(L, a), hangRail(L, b)) - 1.22
        });
      }
      if (!boxes.length) return;
      // which pieces run through a house: a solid of this pass under the line's middle at the cars' height
      const t = W3.tileId || 0,
        inHouse = boxes.map(bx => {
          const m = fr.P((bx.u0 + bx.u1) / 2, 0),
            y = (bx.y0 + bx.y1) / 2;
          for (const s of solidsNear(m[0], m[1], 3))
            if (s.t === t && s.y0 < y && s.y1 > y && s.y1 - s.y0 > 4 && pointInPoly(m[0], m[1], s.outer)) return true;
          return false;
        });
      // the triangles: one pass over everything, each piece of each triangle tested against the boxes it reaches
      const cs = boxes.flatMap(bx => [fr.P(bx.u0, -CAR_W), fr.P(bx.u1, CAR_W)]),
        X0 = Math.min(...cs.map(c => c[0])) - 3,
        X1 = Math.max(...cs.map(c => c[0])) + 3,
        Z0 = Math.min(...cs.map(c => c[1])) - 3,
        Z1 = Math.max(...cs.map(c => c[1])) + 3;
      let cut = 0;
      for (const key in B) {
        if (key === 'W:hangSteel' || key === 'R:hangSteel') continue;
        const bb = B[key],
          P = bb.pos,
          N = bb.nor,
          U = bb.uv;
        let any = false;
        const flags = new Uint8Array(P.length / 9);
        for (let j = 0, q = 0; j < P.length; j += 9, q++) {
          const x0 = Math.min(P[j], P[j + 3], P[j + 6]),
            x1 = Math.max(P[j], P[j + 3], P[j + 6]),
            z0 = Math.min(P[j + 2], P[j + 5], P[j + 8]),
            z1 = Math.max(P[j + 2], P[j + 5], P[j + 8]);
          if (x1 < X0 || x0 > X1 || z1 < Z0 || z0 > Z1) continue;
          let vmin = Infinity,
            vmax = -Infinity;
          for (let k = 0; k < 3; k++) {
            const w = fr.loc(P[j + k * 3], P[j + k * 3 + 2])[1];
            vmin = Math.min(vmin, w);
            vmax = Math.max(vmax, w);
          }
          if (vmin < CAR_W && vmax > -CAR_W) {
            flags[q] = 1;
            any = true;
          }
        }
        if (!any) continue;
        const np = [],
          nn = [],
          nu = [],
          G = bb.ng,
          ng = G ? [] : null;
        for (let j = 0, i = 0, q = 0; j < P.length; j += 9, i += 6, q++) {
          let polys = [
            [0, 1, 2].map(k => {
              const x = P[j + k * 3],
                y = P[j + k * 3 + 1],
                z = P[j + k * 3 + 2],
                l = fr.loc(x, z);
              return [x, y, z, U[i + k * 2], U[i + k * 2 + 1], l[0], l[1]];
            })
          ];
          if (flags[q]) {
            const tri = polys[0],
              umin = Math.min(...tri.map(p => p[5])),
              umax = Math.max(...tri.map(p => p[5])),
              ymin = Math.min(...tri.map(p => p[1])),
              ymax = Math.max(...tri.map(p => p[1]));
            for (const bx of boxes) {
              if (bx.u1 <= umin || bx.u0 >= umax || bx.y1 <= ymin || bx.y0 >= ymax) continue;
              const pl = boxPlanes(bx),
                next = [];
              for (const poly of polys) {
                let outside = false;
                for (const f of pl) if (poly.every(p => f(p) >= -1e-6)) outside = true;
                if (outside) {
                  next.push(poly);
                  continue;
                }
                cut++;
                let rem = poly;
                for (const f of pl) {
                  const o = clipPoly(rem, f, true);
                  if (o.length >= 3) next.push(o);
                  rem = clipPoly(rem, f, false);
                  if (rem.length < 3) break;
                }
              }
              polys = next;
              if (!polys.length) break;
            }
          }
          for (const poly of polys)
            for (let k = 1; k < poly.length - 1; k++)
              for (const p of [poly[0], poly[k], poly[k + 1]]) {
                np.push(p[0], p[1], p[2]);
                nn.push(N[j], N[j + 1], N[j + 2]);
                nu.push(p[3], p[4]);
                if (ng) ng.push(G[j], G[j + 1], G[j + 2]);
              }
        }
        bb.pos = np;
        bb.ng = ng;
        bb.nor = nn;
        bb.uv = nu;
      }
      // the solids, relief and roof props in the way
      boxes.forEach(bx => {
        const m = fr.P((bx.u0 + bx.u1) / 2, 0);
        carveSolids(fr, bx, solidsNear(m[0], m[1], 6));
      });
      // relief and roof props: each is [x, y (its foot), z, turn, length, height, depth]; dropped if any of it, taken
      // as length either way along the line and height up from its foot, reaches into a box
      if (!rest)
        for (const T of [typeof RF === 'object' ? RF : null, typeof RO === 'object' ? RO : null])
          if (T)
            for (const k in T) {
              const l = T[k];
              let n = 0;
              for (const e of l) {
                const [u, w] = fr.loc(e[0], e[2]),
                  hl = Math.abs(e[4] || 1) / 2 + 0.2,
                  h = Math.abs(e[5] || 1);
                let hit = false;
                if (Math.abs(w) < CAR_W + 0.35 && u + hl > s0 && u - hl < s1)
                  for (const bx of boxes)
                    if (u + hl > bx.u0 && u - hl < bx.u1 && e[1] - 0.3 < bx.y1 && e[1] + h > bx.y0) {
                      hit = true;
                      break;
                    }
                if (!hit) l[n++] = e;
              }
              l.length = n;
            }
      // through a house: stone sides, a floor and a soffit
      boxes.forEach((bx, k) => {
        if (!inHouse[k]) return;
        for (const e of [-1, 1])
          wall(
            'blockStone',
            fr.P(bx.u0, e * CAR_W),
            fr.P(bx.u1, e * CAR_W),
            bx.y0,
            bx.y1,
            bx.y0,
            fr.P((bx.u0 + bx.u1) / 2, e * (CAR_W + 1))
          );
        flat('travRoof', R4(bx.u0, bx.u1, -CAR_W, CAR_W), bx.y0);
        flat('travRoof', R4(bx.u0, bx.u1, -CAR_W, CAR_W).slice().reverse(), bx.y1);
      });
      HL.wayCuts = (HL.wayCuts || 0) + cut;
      HL.wayHouse = (HL.wayHouse || 0) + inHouse.filter(Boolean).length;
    };
    for (const L of hangLines()) clearWay(L, REST);
    // a station is built in the pass that builds the block its middle stands in; where it stands in no block at all,
    // in the rest pass, with a plain house
    if (REST && PART === 'rest') {
      const blk = typeof extractBlocks === 'function' ? extractBlocks() : [];
      for (const L of hangLines())
        for (const st of L.stations)
          for (const sd of [-1, 1]) {
            const fr = frameOf(L, st, sd),
              c = fr.P(0, L.half + DEEP / 2);
            if (blk.some(b => pointInPoly(c[0], c[1], b.outer))) continue;
            // the plain house would stand across another street (an alley meeting this one): no station on this side
            // (it blocked three alleys: street check, 20 Dec 2026)
            let onRoad = false;
            for (let u = -H; u <= H + 0.01 && !onRoad; u += 1.5)
              for (let w = L.half + 0.5; w <= L.half + DEEP + 0.01 && !onRoad; w += 1.5)
                if (inRoadStrip(...fr.P(u, w))) onRoad = true;
            if (onRoad) {
              HL.skipped = (HL.skipped || 0) + 1;
              continue;
            }
            station(L, st, sd, true);
          }
    }
    if (PART === 'blocks' && blocks && blocks.length)
      for (const L of hangLines())
        for (const st of L.stations)
          for (const sd of [-1, 1]) {
            const c = frameOf(L, st, sd).P(0, L.half + DEEP / 2);
            if (blocks.some(b => pointInPoly(c[0], c[1], b.outer))) station(L, st, sd, false);
          }
  }
