  /* ================= people living in the big masonry (street walk of 17 Dec 2026, item 4b; sketches approved 18 Dec) =================
     The viaducts: about one lower arch in three (hash2 of the arch) is lived in, the great arches and the upper tier stay
     open (roads.js records each lower arch of a bay in W3.archHomes):
       land   brick and plaster rooms built up to the arch's spring, a storey every 3 m, mismatched patches, windows (lit
              at night), a door at the foot of each face with a crowd doorway, a timber lunette in the arch head, a stovepipe
              up the pier, now and then a timber gallery and washing;
       water  rooms hung in the upper part of the arch on a timber gallery, a rope and a crate down to the water; in other
              arches a waterwheel turning in the stream between the piers (still), or an open arch with a hoist to a skiff.
     The retaining walls: wallRooms() is called by 91-level-roads-processional.js for each run of tall wall beside a
     level road; it cuts a vault into it now and then (the quay vault of 89-water-edge.js, weVault) with a tenant: a bar,
     a repair shop, a shrine, or a cook shop; a ladder up to the top of the wall or a crate hoist beside some, a stovepipe
     beside others. All pieces are painted from the hill sheet (wall.hrA, 04-world/hill-mats.js) and the water edge's
     materials. Counts in W3.archLog. */
  const AH = (W3.archLog = REST || !W3.archLog ? { land: 0, water: 0, wheel: 0, hoist: 0, wallRooms: 0 } : W3.archLog);
  if (REST || !W3.archAt) W3.archAt = []; // [what, x, z, y, x2, z2]: each piece and a point 6 m in front of it (test tools)
  const ahFace = (cell, a, b, c, d) => {
    const q = W3.mats.hrCells[cell];
    if (!q) return;
    quad('W:hrA', a, b, c, d, [q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]);
  };
  // a rectangle on the plane v = vf of frame G (u along, y up), seen from the side its normal points to (sg: +1 or -1)
  const ahRect = (cell, G, vf, sg, u0, u1, y0, y1) => {
    const P = (u, y) => {
      const q = G(u, vf);
      return [q[0], y, q[1]];
    };
    if (sg > 0) ahFace(cell, P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1));
    else ahFace(cell, P(u1, y0), P(u0, y0), P(u0, y1), P(u1, y1));
  };
  const ahH = (x, z, k) => hash2(Math.round(x * 2) * 0.37 + k * 1.7, Math.round(z * 2) * 0.29 - k * 3.1);

  /* ---- the viaducts ---- */
  const archHome = a => {
    const G = (u, v) => [a.x + a.ex * u - a.ez * v, a.z + a.ez * u + a.ex * v],
      hw = a.w / 2,
      h = ahH(a.x, a.z, 1),
      wet = a.g < WATER + 0.4,
      fd = a.dep / 2 - 0.5, // the faces of the infill, set back from the viaduct's faces
      crown = a.ys + a.r;
    // a front: storeys of plaster and brick from y0 to y1 on both faces, windows, a door on the lowest when it is ground
    const front = (y0, y1, ground) => {
      const n = Math.max(1, Math.round((y1 - y0) / 3)),
        sh = (y1 - y0) / n;
      for (const sg of [-1, 1]) {
        const vf = sg * fd;
        for (let s = 0; s < n; s++) {
          const ya = y0 + s * sh,
            k = (ahH(a.x + s, a.z + sg, 2) * 5) | 0;
          ahRect('wall' + k, G, vf, sg, -hw, hw, ya, ya + sh);
          const nw = Math.max(1, Math.floor(a.w / 2.4));
          for (let i = 0; i < nw; i++) {
            const u = -hw + ((i + 0.5) * a.w) / nw + (ahH(a.x + i, a.z + s, 3) - 0.5) * 0.5,
              hh = ahH(a.x + i * 3, a.z + s * 5 + sg, 4);
            if (s === 0 && ground && Math.abs(u) < 1.4) continue; // the door's place
            if (hh < 0.22) continue;
            const ww = 0.7 + hh * 0.4,
              wh = 1.1 + hh * 0.4;
            ahRect('window', G, vf + sg * 0.03, sg, u - ww / 2, u + ww / 2, ya + 0.9, ya + 0.9 + wh);
          }
        }
        if (ground) {
          const k = (ahH(a.x, a.z + sg, 5) * 3) | 0;
          ahRect('door' + k, G, vf + sg * 0.03, sg, -0.6, 0.6, y0, y0 + 2.2);
          const d = G(0, vf + sg * 0.05);
          placesDoor(d[0], d[1], y0, -a.ez * sg, a.ex * sg, 1.2);
        }
      }
    };
    // the arch head over the spring: timber boarding in a fan, a round window in the middle
    const lunette = () => {
      for (const sg of [-1, 1]) {
        const vf = sg * fd,
          q = W3.mats.hrCells.wood,
          k = bk('W:hrA'),
          P = (u, y) => {
            const g = G(u, vf);
            return [g[0], y, g[1]];
          },
          uvAt = (u, y) => [lerp(q[0], q[2], (u + hw) / a.w), lerp(q[1], q[3], (y - a.ys) / a.r)];
        for (let i = 0; i < 10; i++) {
          const t0 = (Math.PI * i) / 10,
            t1 = (Math.PI * (i + 1)) / 10,
            A = [0, a.ys],
            B = [Math.cos(t0) * a.r, a.ys + Math.sin(t0) * a.r],
            C = [Math.cos(t1) * a.r, a.ys + Math.sin(t1) * a.r],
            [p, q2] = sg > 0 ? [B, C] : [C, B];
          tri3(k, P(...A), P(...p), P(...q2), uvAt(...A), uvAt(...p), uvAt(...q2));
        }
        const rw = Math.min(0.7, a.r * 0.25);
        ahRect('window', G, vf + sg * 0.03, sg, -rw, rw, a.ys + a.r * 0.35, a.ys + a.r * 0.35 + rw * 1.6);
      }
    };
    // a stovepipe up the face of the pier beside the arch, a cap over the crown
    const stovepipe = sg => {
      const u = hw + 0.45,
        v = sg * (a.dep / 2 + 0.15),
        f = (uu, vv) => G(uu, vv),
        y0 = wet ? a.ys - 4 : a.y0 + 2.5;
      box('metal', (uu, vv) => f(u + uu, v + vv), -0.11, 0.11, -0.11, 0.11, y0, crown + 1.6, null);
      box('metal', (uu, vv) => f(u + uu, v + vv), -0.24, 0.24, -0.24, 0.24, crown + 1.6, crown + 1.75, 'dark');
    };
    if (!wet) {
      if (h >= 0.36 || a.ys - a.y0 < 3) return;
      // only where a street or a quay runs along a face (elsewhere the houses are built up against the viaduct)
      const roadAt = q =>
        q[0] > 0 &&
        q[1] > 0 &&
        q[0] < WORLD &&
        q[1] < WORLD &&
        M.roadA[Math.min(ZN - 1, (q[1] / ZC) | 0) * ZN + Math.min(ZN - 1, (q[0] / ZC) | 0)] > 128;
      if (![-1, 1].some(sg => [3, 6, 9].some(d => roadAt(G(0, sg * (a.dep / 2 + d)))))) return;
      front(a.y0, a.ys, true);
      lunette();
      solid([G(-hw, -fd), G(hw, -fd), G(hw, fd), G(-hw, fd)], a.y0 - 0.5, crown);
      flat('weBrickD', [G(-hw, -fd), G(hw, -fd), G(hw, fd), G(-hw, fd)], a.y0 - 0.02);
      stovepipe(h < 0.18 ? 1 : -1);
      // a timber gallery along the top storey of one face, and washing on a line
      if (a.ys - a.y0 > 6.5 && ahH(a.x, a.z, 6) < 0.5) {
        // on the floor of the top storey
        const sg = ahH(a.x, a.z, 7) < 0.5 ? 1 : -1,
          ns = Math.max(1, Math.round((a.ys - a.y0) / 3)),
          ygal = a.ys - (a.ys - a.y0) / ns;
        box('weWood', (u, v) => G(u, sg * fd + v * sg), -hw, hw, 0, 0.9, ygal - 0.15, ygal, 'weWood');
        box('weWood', (u, v) => G(u, sg * fd + v * sg), -hw, hw, 0.84, 0.9, ygal, ygal + 1.0, null);
        for (let i = 0; i < 4; i++) {
          const u = -hw + 0.6 + i * ((a.w - 1.2) / 3);
          ahRect('cloth' + (i % 4), G, sg * (fd + 0.7), sg, u - 0.3, u + 0.3, ygal + 1.4, ygal + 2.1);
        }
      }
      {
        const f = G(0, a.dep / 2 + 14);
        W3.archAt.push(['land', a.x, a.z, a.y0, f[0], f[1]]);
      }
      AH.land++;
      return;
    }
    // over the water
    if (h < 0.24 && crown - a.ys > 1.5 && a.ys - WATER > 6) {
      const yb = a.ys - 5.2;
      front(yb, a.ys, false);
      lunette();
      // the gallery under the rooms, out over each face, with a rail; a door onto it on each face
      for (const sg of [-1, 1]) {
        const F = (u, v) => G(u, sg * (fd + v));
        box('weWood', F, -hw, hw, -fd * 2 - 0.02, 1.0, yb - 0.25, yb, 'weWood');
        box('weWood', F, -hw, hw, 0.94, 1.0, yb, yb + 1.0, null);
        ahRect('door' + ((ahH(a.x, a.z + sg, 8) * 3) | 0), G, sg * (fd + 0.03), sg, -0.55, 0.55, yb, yb + 2.1);
      }
      solid([G(-hw, -fd), G(hw, -fd), G(hw, fd), G(-hw, fd)], yb - 0.25, crown);
      // a rope and a crate from the gallery down toward the water
      const sg = ahH(a.x, a.z, 9) < 0.5 ? 1 : -1,
        F = (u, v) => G(u, sg * (fd + 0.6) + v);
      box('metal', F, hw * 0.5 - 0.03, hw * 0.5 + 0.03, -0.03, 0.03, WATER + 2.2, yb - 0.25, null);
      box('weWood', F, hw * 0.5 - 0.35, hw * 0.5 + 0.35, -0.35, 0.35, WATER + 1.5, WATER + 2.2, 'weWood');
      stovepipe(sg);
      {
        const f = G(0, a.dep / 2 + 14);
        W3.archAt.push(['water', a.x, a.z, a.y0, f[0], f[1]]);
      }
      AH.water++;
    } else if (h < 0.36 && a.w > 5) {
      // a waterwheel turning in the stream between the piers: axle along the arch, paddles dipping in the water
      const R = Math.min(3.2, hw - 0.6),
        yc = WATER + R * 0.55,
        n = 12;
      for (const uo of [-0.9, 0.9]) {
        const rim = [];
        for (let i = 0; i <= n; i++) {
          const t = (i / n) * 2 * Math.PI,
            q = G(uo, Math.cos(t) * R);
          rim.push([q[0], yc + Math.sin(t) * R, q[1]]);
        }
        for (let i = 0; i < n; i++) weBeam('weWood', rim[i], rim[i + 1], 0.18);
        const hub = G(uo, 0);
        for (let i = 0; i < n; i += 2) weBeam('weWood', [hub[0], yc, hub[1]], rim[i], 0.12);
      }
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 2 * Math.PI,
          a1 = G(-0.95, Math.cos(t) * R),
          a2 = G(0.95, Math.cos(t) * R),
          b1 = G(-0.95, Math.cos(t) * (R - 0.8)),
          y1 = yc + Math.sin(t) * R,
          y2 = yc + Math.sin(t) * (R - 0.8);
        quad(
          'W:weWood',
          [a1[0], y1, a1[1]],
          [a2[0], y1, a2[1]],
          [a2[0] + b1[0] - a1[0], y2, a2[1] + b1[1] - a1[1]],
          [b1[0], y2, b1[1]],
          Z2,
          Z2,
          Z2,
          Z2
        );
      }
      // the axle into both piers, and a bronze main from it up the pier's face to the deck
      const A1 = G(-hw - 0.3, 0),
        A2 = G(hw + 0.3, 0);
      weBeam('bronzeP', [A1[0], yc, A1[1]], [A2[0], yc, A2[1]], 0.3);
      const pm = (u, v) => G(hw + 0.6 + u, a.dep / 2 + 0.2 + v);
      box('bronzeP', pm, -0.14, 0.14, -0.14, 0.14, yc, crown + 2, null);
      box('bronzeP', pm, -0.2, 0.2, -0.2, 0.2, yc + 1.2, yc + 1.5, 'bronzeR');
      {
        const f = G(0, a.dep / 2 + 14);
        W3.archAt.push(['wheel', a.x, a.z, a.y0, f[0], f[1]]);
      }
      AH.wheel++;
    } else if (h < 0.44) {
      // an open arch with a hoist from the crown to a skiff moored under it
      const F = (u, v) => G(u, v);
      box('metal', F, -0.03, 0.03, -0.03, 0.03, WATER + 1.4, crown - 0.3, null);
      box('bronzeP', F, -0.35, 0.35, -0.2, 0.2, crown - 0.5, crown - 0.3, null);
      box('weWood', F, -0.4, 0.4, -0.4, 0.4, WATER + 0.7, WATER + 1.4, 'weWood');
      box('weHullR', F, -0.8, 0.8, -2.3, 2.3, WATER - 0.15, WATER + 0.45, 'weWood');
      {
        const f = G(0, a.dep / 2 + 14);
        W3.archAt.push(['hoist', a.x, a.z, a.y0, f[0], f[1]]);
      }
      AH.hoist++;
    }
  };
  if (ROME && REST) for (const a of W3.archHomes || []) archHome(a);

  /* ---- the retaining walls ----
     A run of wall at least 4.6 m long, its foot on a level stretch of road, standing 3.4 to 9 m: segments [a, b, ya, yb,
     ta, tb] (foot and top heights at each end), in order along the wall, the earth on the left of a to b seen from
     (n: the unit normal out of the wall toward the road). Returns the stretches [s0, s1] (metres along the run)
     where the wall must leave its face open for a vault, and builds the vaults. */
  const wallRooms = (run, n) => {
    const cuts = [];
    let L = 0;
    const cum = [0];
    for (const g of run) cum.push((L += Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1])));
    if (L < 4.6) return cuts;
    const at = s => {
      let i = 0;
      while (i < run.length - 1 && cum[i + 1] < s) i++;
      const g = run[i],
        t = clamp((s - cum[i]) / (cum[i + 1] - cum[i] || 1), 0, 1);
      return {
        p: [lerp(g[0][0], g[1][0], t), lerp(g[0][1], g[1][1], t)],
        y: lerp(g[2], g[3], t),
        top: lerp(g[4], g[5], t)
      };
    };
    // the first vault a few metres in, then every 9 to 30 m
    let s = 2.3 + 6 * ahH(run[0][0][0], run[0][0][1], 11);
    while (s + 2.3 <= L) {
      const A = at(s - 2.05),
        B = at(s + 2.05),
        C = at(s),
        ex = B.p[0] - A.p[0],
        ez = B.p[1] - A.p[1],
        len = Math.hypot(ex, ez),
        yW = Math.max(A.y, B.y, C.y),
        yT = Math.min(A.top, B.top, C.top);
      // straight, level and tall enough here
      if (len > 3.9 && Math.abs(A.y - B.y) < 0.2 && yT - yW >= 3.4 && yT - yW < 9) {
        const ux = ex / len,
          uz = ez / len,
          // +v toward the road (the frame's v = 0.3 is the vault's face): the face on the wall's line
          G = (u, v) => [C.p[0] + ux * u + n[0] * (v - 0.3), C.p[1] + uz * u + n[1] * (v - 0.3)],
          // which side of u the road lies (ahRect reads +v as the left of u)
          hs = ux * n[1] - uz * n[0] > 0 ? 1 : -1,
          h = ahH(C.p[0], C.p[1], 12),
          kind = h < 0.34 ? 1 : h < 0.6 ? 3 : h < 0.8 ? 4 : 1;
        weVault(G, yW, yT, kind);
        WE.n.vault--; // counted here, not as a quay vault
        if (W3.edgeAt.length) W3.edgeAt.pop();
        // the tenant's sign or extras
        if (kind === 3) {
          // a repair shop: a mender's bench and a bronze arm on the counter, a painted name over the arch
          box('bronzeP', G, -0.5, -0.2, -2.0, -1.8, yW + 1.05, yW + 1.75, 'bronzeR');
          ahRect(
            'name' + (((h * 40) | 0) % 4),
            G,
            0.34,
            hs,
            -1.3,
            1.3,
            Math.min(yT - 0.5, yW + 3.35),
            Math.min(yT - 0.5, yW + 3.35) + 0.5
          );
        } else if (kind === 1) {
          // a bar: the eel smoker's embers become a cook's fire; a lantern and a painted name over the arch
          ahRect(
            'name' + (((h * 70) | 0) % 4),
            G,
            0.34,
            hs,
            -1.3,
            1.3,
            Math.min(yT - 0.5, yW + 3.35),
            Math.min(yT - 0.5, yW + 3.35) + 0.5
          );
          ahRect('lantern', G, 0.36, hs, 1.75, 2.15, yW + 2.4, yW + 2.95);
        }
        const d = G(0, 0.4);
        placesDoor(d[0], d[1], yW, n[0], n[1], 2.4);
        // beside it: a ladder up to the top of the wall, or a crate hoist, or a stovepipe
        const e = ahH(C.p[0], C.p[1], 13);
        if (e < 0.3) {
          for (const u of [2.5, 3.1]) box('weWood', G, u - 0.04, u + 0.04, 0.32, 0.4, yW, yT + 0.9, null);
          for (let y = yW + 0.3; y < yT + 0.8; y += 0.3) box('weWood', G, 2.5, 3.1, 0.34, 0.38, y, y + 0.04, null);
        } else if (e < 0.5) {
          box('weWood', G, -2.6, -2.4, -0.3, 1.2, yT + 0.1, yT + 0.3, null);
          box('metal', G, -2.53, -2.47, 1.1, 1.16, yW + 1.3, yT + 0.1, null);
          box('weWood', G, -2.85, -2.15, 0.78, 1.48, yW + 0.6, yW + 1.3, 'weWood');
        } else if (e < 0.75) box('metal', G, 2.3, 2.5, 0.32, 0.52, yW + 2.2, yT + 1.8, null);
        const f6 = G(0, 6.3);
        W3.archAt.push(['wall' + kind, C.p[0], C.p[1], yW, f6[0], f6[1]]);
        cuts.push([s - 2, s + 2, yT]);
        AH.wallRooms++;
        s += 4.1 + 9 + 21 * ahH(C.p[0], C.p[1], 14);
      } else s += 2;
    }
    return cuts;
  };
