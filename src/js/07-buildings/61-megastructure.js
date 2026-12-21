  /* ----- the imperial megastructure -----
     Open levels of 80 m Roman brick arches around a hollow core. The arches only carry the ring; each level's floor is a
     steel deck spanning to the core, held up by steel columns on the spokes, with a town on it under the deck above.
     How thick the old levels are follows from how many stand on top of them (megaGrowth): rings of newer brick set inside
     the arches, buttresses, and at last a brick skirt over the lowest levels with deep tunnel arches through it.
     The top level is open to the sky and left empty. Over it stands the summit (after Erik's drawing): lattice struts
     from the rim piers to a platform carrying the drum, the copper coil and the mast of the red beam, with an open
     lattice bowl holding the red marble equipment beneath; the neon core, the megastructure's lantern, hangs from the
     bowl's collar the full height of the core. */
  /* a power beam (Nicolas, 19 Dec 2026): a bronze emitter with a red ring on top of a landmark at height top, and a red
     beam 3 km into the sky, leaning 10-25 degrees its own way if lean; the beams are drawn as one mesh when the buckets
     are flushed (99-hand-landmarks.js) */
  if (REST) {
    W3.laserLog = [];
    W3.beamSet = new Map(); // key -> the beam's planes: kept for the whole city, whichever tile built them
    if (W3.beamMesh) {
      W3.beamMesh.geometry.dispose();
      W3.scene.remove(W3.beamMesh);
      W3.beamMesh = null;
    }
  }
  let beamPlanes = null;
  const powerBeam = (t, x, z, top, lean) => {
    const y0 = top + 1.2,
      tilt = lean ? ((10 + 15 * hash2(x * 0.7, z * 0.3)) * Math.PI) / 180 : 0,
      az = hash2(z * 0.41 + 1, x * 0.17 + 9) * Math.PI * 2,
      dir = [Math.sin(tilt) * Math.cos(az), Math.cos(tilt), Math.sin(tilt) * Math.sin(az)],
      Lb = 3000,
      e = [x + dir[0] * Lb, y0 + dir[1] * Lb, z + dir[2] * Lb];
    const bkey = t + Math.round(x) + ',' + Math.round(z),
      fresh = !W3.beamSet.has(bkey);
    if (fresh) W3.laserLog.push([t, Math.round(x), Math.round(z), Math.round(y0), Math.round((tilt * 180) / Math.PI)]);
    beamPlanes = [];
    if (fresh) W3.beamSet.set(bkey, beamPlanes);
    // the emitter: a bronze drum on the top, a red ring round its mouth
    box('bronzeP', (u, v) => [x + u, z + v], -1.4, 1.4, -1.4, 1.4, top - 0.6, y0, 'bronzeR');
    for (const [u0, v0, u1, v1] of [
      [-1.45, -1.45, 1.45, -1.45],
      [1.45, -1.45, 1.45, 1.45],
      [1.45, 1.45, -1.45, 1.45],
      [-1.45, 1.45, -1.45, -1.45]
    ])
      quad(
        'W:neonV',
        [x + u0, y0 - 0.35, z + v0],
        [x + u1, y0 - 0.35, z + v1],
        [x + u1, y0 - 0.1, z + v1],
        [x + u0, y0 - 0.1, z + v0],
        Z2,
        Z2,
        Z2,
        Z2
      );
    // the beam: three planes round its axis, so it shows a width from every side; brightest along its middle
    const s0 = Math.abs(dir[1]) > 0.99 ? [1, 0, 0] : [dir[2], 0, -dir[0]],
      n0 = Math.hypot(...s0),
      side0 = s0.map(c => c / n0),
      cr = [
        dir[1] * side0[2] - dir[2] * side0[1],
        dir[2] * side0[0] - dir[0] * side0[2],
        dir[0] * side0[1] - dir[1] * side0[0]
      ],
      hw = 4;
    for (let a = 0; a < 3; a++) {
      const c = Math.cos((a * Math.PI) / 3),
        sn = Math.sin((a * Math.PI) / 3),
        w = [0, 1, 2].map(i => side0[i] * c + cr[i] * sn);
      beamPlanes.push(
        [x - w[0] * hw, y0 - w[1] * hw, z - w[2] * hw, 0, 0],
        [x + w[0] * hw, y0 + w[1] * hw, z + w[2] * hw, 1, 0],
        [e[0] + w[0] * hw * 4, e[1] + w[1] * hw * 4, e[2] + w[2] * hw * 4, 1, 1],
        [e[0] - w[0] * hw * 4, e[1] - w[1] * hw * 4, e[2] - w[2] * hw * 4, 0, 1]
      );
    }
  };
  const megaStructure = (mk, g) => {
    const G = megaGrowth(mk.n),
      n = G.n,
      LH = MEGA_LH,
      NBAY = 24,
      BA = (2 * Math.PI) / NBAY,
      T = 15,
      RC = 25,
      cx = mk.x,
      cz = mk.y,
      a0 = mk.a || 0,
      yb = g - 1,
      BRK = ['megaB1', 'megaB2', 'megaB3', 'megaB4'],
      S = y => (G.skirt ? G.skirt(y) : 0);
    const P = (th, r, y) => [cx + Math.cos(th) * r, y, cz + Math.sin(th) * r],
      P2 = (th, r) => [cx + Math.cos(th) * r, cz + Math.sin(th) * r];
    const tri = (key, A, B, C, ua, ub, uc) => tri3(bk('W:' + key), A, B, C, ua, ub, uc);
    // an arch outline in (u along the face, v up), from the left foot over the crown to the right foot
    const archPts = (a, spring, v0) => {
      const o = [];
      for (let v = v0; v < spring; v += 8) o.push([-a, v]);
      for (let j = 0; j <= 14; j++) {
        const t = Math.PI - (j / 14) * Math.PI;
        o.push([a * Math.cos(t), spring + a * Math.sin(t)]);
      }
      for (let v = spring - 8; v > v0; v -= 8) o.push([a, v]);
      o.push([a, v0]);
      return o;
    };
    const fill = (key, poly2, map) => {
      const tr = THREE.ShapeUtils.triangulateShape(
        poly2.map(([u, v]) => new THREE.Vector2(u, v)),
        []
      );
      for (const [i, j, k] of tr) tri(key, map(poly2[i]), map(poly2[j]), map(poly2[k]), poly2[i], poly2[j], poly2[k]);
    };

    /* ----- the plan of every level -----
       Streets run straight from crossing to crossing on a grid whose crossings are nudged, so they meet at varied angles
       and bend a little at every crossing: no view runs straight through a level, and no street ends blind (a perimeter
       street along the arches and a plaza round the core close them all). Each level's grid is turned a little against
       the one below. The gaps in a deck are a second copy of the same pattern, turned again: where one of its stretches
       crosses a block it cuts the block in two, with a walkway along each side; streets cross on solid deck. The blocks
       are filled by the city's own Roman block builder, one zone per level, the imperial skyline always on top. */
    const PITCH = 58,
      JIT = 15,
      SW = 6,
      // the eleven-level cycle from before the zoning plan, Stacked insulae standing where Twin insulae was
      ZLEV = [ZT.OLD, ZT.OLD, ZT.SETBACK, ZT.TOWERS, ZT.OLD, ZT.OLD, ZT.SETBACK, ZT.OLD, ZT.TOWERS, ZT.OLD, ZT.SETBACK];
    const legsAt = [0, 1, 2, 3].map(j => P2(a0 + Math.PI / 4 + (j * Math.PI) / 2, 84));
    /* the gate: the arch at a0 - BA/2 (turn the landmark so it faces the avenue that arrives) carries one straight
       street on level 0 from the outer face, through the arch and over the perimeter street, to the core's plaza; it
       cuts the blocks it crosses, and no column stands on it */
    const AX = a0 - BA / 2,
      axP = P2(AX, RC + 4),
      axQ = P2(AX, G.lv[0].r - 3),
      AXW = 6.5; // half its width with the walks, and a little room
    const offAxis = (p, d) => {
      const ux = Math.cos(AX),
        uz = Math.sin(AX),
        dx = p[0] - cx,
        dz = p[1] - cz;
      return Math.abs(-uz * dx + ux * dz) > d || ux * dx + uz * dz < 0;
    };
    // keep the side of a convex polygon where A*x + B*y + C >= 0
    const halfPlane = (poly, A, B, C) => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i],
          q = poly[(i + 1) % poly.length],
          dp = A * p[0] + B * p[1] + C,
          dq = A * q[0] + B * q[1] + C;
        if (dp >= 0) out.push(p);
        if (dp >= 0 !== dq >= 0) {
          const t = dp / (dp - dq);
          out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
      }
      return out;
    };
    // the line through p and q as A*x + B*y + C (unit normal), positive on the side of point o
    const lineOf = (p, q, o) => {
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        l = Math.hypot(dx, dy) || 1;
      let A = -dy / l,
        B = dx / l,
        C = -(A * p[0] + B * p[1]);
      if (o && A * o[0] + B * o[1] + C < 0) {
        A = -A;
        B = -B;
        C = -C;
      }
      return [A, B, C];
    };
    const segHitsPoly = (p, q, poly) => {
      if (pointInPoly(p[0], p[1], poly) || pointInPoly(q[0], q[1], poly)) return true;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i],
          b = poly[(i + 1) % poly.length],
          d = (q[0] - p[0]) * (b[1] - a[1]) - (q[1] - p[1]) * (b[0] - a[0]);
        if (Math.abs(d) < 1e-9) continue;
        const t = ((a[0] - p[0]) * (b[1] - a[1]) - (a[1] - p[1]) * (b[0] - a[0])) / d,
          u = ((a[0] - p[0]) * (q[1] - p[1]) - (a[1] - p[1]) * (q[0] - p[0])) / d;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
      }
      return false;
    };
    const grid = (sd, rot, pitch = PITCH) => {
      const ca = Math.cos(rot),
        sa = Math.sin(rot),
        nn = Math.ceil(240 / pitch) + 1,
        N = new Map();
      for (let i = -nn; i <= nn + 1; i++)
        for (let j = -nn; j <= nn + 1; j++) {
          const u = i * pitch + (i || j ? (hash2(i * 3 + sd, j) - 0.5) * 2 * JIT : 0),
            v = j * pitch + (i || j ? (hash2(i, j * 3 + sd) - 0.5) * 2 * JIT : 0);
          N.set(i + ',' + j, [cx + u * ca - v * sa, cz + u * sa + v * ca]);
        }
      return { nn, N, at: (i, j) => N.get(i + ',' + j) };
    };
    const rOf = p => Math.hypot(p[0] - cx, p[1] - cz);
    const toCircle = (a, b, R) => {
      // the point where the segment from a (inside) to b (outside) crosses the circle of radius R
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        fx = a[0] - cx,
        fy = a[1] - cz,
        A = dx * dx + dy * dy,
        B = 2 * (fx * dx + fy * dy),
        Cc = fx * fx + fy * fy - R * R,
        t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A * Cc))) / (2 * A);
      return [a[0] + dx * t, a[1] + dy * t];
    };
    const plans = [];
    const megaLampSpots = [],
      megaLanterns = [];
    for (let k = 0; k < n; k++) {
      const L = G.lv[k],
        ri = L.r - T,
        rS = ri - 8,
        top = k === n - 1,
        rot = a0 + 0.3 + k * 0.23 + hash2(k, cx) * 0.12,
        sd = k * 31 + 7 + ((cx * 0.37) | 0),
        S1 = grid(sd, rot, top ? 78 : PITCH),
        streets = [],
        nodes = [];
      for (let i = -S1.nn; i <= S1.nn; i++)
        for (let j = -S1.nn; j <= S1.nn; j++) {
          const p0 = S1.at(i, j);
          if (rOf(p0) < rS - 10 && (i || j)) nodes.push({ p: p0, i, j });
          for (const [di, dj] of [
            [1, 0],
            [0, 1]
          ]) {
            if ((!i && !j) || (i + di === 0 && j + dj === 0)) continue;
            let p = p0,
              q = S1.at(i + di, j + dj);
            const rp = rOf(p),
              rq = rOf(q);
            if (rp > rS && rq > rS) continue;
            if (rp > rS) p = toCircle(q, p, rS);
            if (rq > rS) q = toCircle(p, q, rS);
            streets.push([p, q]);
          }
        }
      const peri = [];
      for (let m = 0; m < 48; m++) peri.push(P2(a0 + (m / 48) * 2 * Math.PI, rS));
      for (let m = 0; m < 48; m++) streets.push([peri[m], peri[(m + 1) % 48], true]);
      // the gaps: the same pattern turned again; only some stretches open, kept off the core and the perimeter
      const gaps = [];
      if (k > 0) {
        const S2 = grid(sd + 500, rot + 0.62);
        for (let i = -S2.nn; i <= S2.nn; i++)
          for (let j = -S2.nn; j <= S2.nn; j++)
            for (const [di, dj] of [
              [1, 0],
              [0, 1]
            ]) {
              if (hash2(i * 7 + di + sd, j * 5 + dj) > (top ? 0.22 : 0.42)) continue;
              const p = S2.at(i, j),
                q = S2.at(i + di, j + dj);
              if (Math.min(rOf(p), rOf(q)) < 56 || Math.max(rOf(p), rOf(q)) > ri - 24) continue;
              gaps.push({ p, q, w: 7 + 3 * hash2(i + sd, j) });
            }
      }
      // the disc the blocks must stay inside: within the perimeter street
      const discC = [];
      for (let m = 0; m < 64; m++) discC.push(P2(a0 + (m / 64) * 2 * Math.PI, rS - SW));
      const blocks = [],
        holes = [];
      for (let i = -S1.nn; i < S1.nn; i++)
        for (let j = -S1.nn; j < S1.nn; j++) {
          if ((i === -1 || i === 0) && (j === -1 || j === 0)) continue; // the plaza round the core
          const C = [S1.at(i, j), S1.at(i + 1, j), S1.at(i + 1, j + 1), S1.at(i, j + 1)],
            mid = [(C[0][0] + C[2][0]) / 2, (C[0][1] + C[2][1]) / 2];
          if (rOf(mid) > ri + 30) continue;
          let poly = C.slice();
          for (let e = 0; e < 4 && poly.length >= 3; e++) {
            const [A, B, Cc] = lineOf(C[e], C[(e + 1) % 4], mid);
            poly = halfPlane(poly, A, B, Cc - SW);
          }
          for (let m = 0; m < 64 && poly.length >= 3; m++) {
            const [A, B, Cc] = lineOf(discC[m], discC[(m + 1) % 64], [cx, cz]);
            poly = halfPlane(poly, A, B, Cc);
          }
          if (poly.length < 3 || Math.abs(polyArea(poly)) < 300) continue;
          let pieces = [poly];
          for (const gp of gaps) {
            const next = [];
            for (const pc of pieces) {
              if (!segHitsPoly(gp.p, gp.q, pc)) {
                next.push(pc);
                continue;
              }
              const [A, B, Cc] = lineOf(gp.p, gp.q),
                hw = gp.w / 2,
                ww = hw + 2.5;
              const a = halfPlane(pc, A, B, Cc - ww),
                b = halfPlane(pc, -A, -B, -Cc - ww),
                hole = halfPlane(halfPlane(pc, A, B, Cc + hw), -A, -B, -Cc + hw);
              if (a.length >= 3) next.push(a);
              if (b.length >= 3) next.push(b);
              if (hole.length >= 3 && Math.abs(polyArea(hole)) > 12) holes.push(hole);
            }
            pieces = next;
          }
          if (k === 0) {
            const next = [];
            for (const pc of pieces) {
              if (!segHitsPoly(axP, axQ, pc)) {
                next.push(pc);
                continue;
              }
              const [A, B, Cc] = lineOf(axP, axQ);
              for (const h of [halfPlane(pc, A, B, Cc - AXW), halfPlane(pc, -A, -B, -Cc - AXW)])
                if (h.length >= 3) next.push(h);
            }
            pieces = next;
          }
          for (const pc of pieces) {
            if (Math.abs(polyArea(pc)) < 350) continue;
            if (
              top &&
              legsAt.some(l => pointInPoly(l[0], l[1], pc) || pc.some(q => Math.hypot(q[0] - l[0], q[1] - l[1]) < 16))
            )
              continue;
            const pole = polePoint(pc, []);
            if (pole.r < 7) continue;
            blocks.push({ outer: pc, pole, seed: hash2(i * 13 + k, j * 7 + sd) });
          }
        }
      if (k === 0) streets.push([axP, axQ, false, 'axis']);
      plans.push({ streets, nodes, gaps, holes, blocks, ri, rS, rot, zone: top ? ZT.SKY : ZLEV[k % ZLEV.length] });
    }
    W3.megaPlans = plans;
    const beam = (p, q, wd, key) => {
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
        l = Math.hypot(d[0], d[1], d[2]);
      if (l < 0.01) return;
      const t = d.map(x => x / l);
      let up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        nrm = a => {
          const m = Math.hypot(a[0], a[1], a[2]);
          return a.map(x => x / m);
        };
      const e1 = nrm(cr(t, up)),
        e2 = nrm(cr(e1, t)),
        h = wd / 2,
        off = (o, s1, s2) => [
          o[0] + (e1[0] * s1 + e2[0] * s2) * h,
          o[1] + (e1[1] * s1 + e2[1] * s2) * h,
          o[2] + (e1[2] * s1 + e2[2] * s2) * h
        ];
      const cs = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1]
      ];
      for (let j = 0; j < 4; j++) {
        const [a1, a2] = cs[j],
          [b1, b2] = cs[(j + 1) % 4];
        quad(
          'W:' + key,
          off(p, a1, a2),
          off(p, b1, b2),
          off(q, b1, b2),
          off(q, a1, a2),
          [0, 0],
          [wd, 0],
          [wd, l],
          [0, l]
        );
      }
    };
    // a street the way the city builds its regular streets: a 7 m road between 2.5 m walks
    const street = (p, q, y, e0, e1) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 0.5) return;
      const ux = (q[0] - p[0]) / L,
        uy = (q[1] - p[1]) / L,
        nx = -uy,
        ny = ux,
        at = (s, o, yy) => [p[0] + ux * s + nx * o, yy, p[1] + uy * s + ny * o];
      quad(
        'R:streetRV',
        at(0, -3.5, y),
        at(L, -3.5, y),
        at(L, 3.5, y),
        at(0, 3.5, y),
        [0, 0],
        [0, L / 8],
        [1, L / 8],
        [1, 0]
      );
      // the walks stop short of the crossings, where the road runs through
      const s0 = e0 ? 6 : 0,
        s1 = L - (e1 ? 6 : 0);
      if (s1 - s0 > 0.5)
        for (const sg of [-1, 1]) {
          const o0 = sg * 3.5,
            o1 = sg * 6;
          quad(
            'R:walkRV',
            at(s0, o0, y + 0.12),
            at(s1, o0, y + 0.12),
            at(s1, o1, y + 0.12),
            at(s0, o1, y + 0.12),
            [0, s0 / 2],
            [0, s1 / 2],
            [1.25, s1 / 2],
            [1.25, s0 / 2]
          );
          quad(
            'W:marble',
            at(s0, o0, y),
            at(s1, o0, y),
            at(s1, o0, y + 0.12),
            at(s0, o0, y + 0.12),
            [s0, 0],
            [s1, 0],
            [s1, 0.12],
            [s0, 0.12]
          );
        }
    };

    for (let k = 0; k < n; k++) {
      const L = G.lv[k],
        r = L.r,
        ri = r - T,
        Y0 = yb + k * LH,
        Y1 = Y0 + LH,
        top = k === n - 1,
        skirted = k < G.nsk,
        rOut = y => Math.max(r, S(y - yb)),
        buried = S(Y1 - yb) > r + 0.2,
        band = buried ? 1.5 : 4,
        Ht = LH - band,
        w = BA * r,
        f0 = L.fr[0],
        crown0 = LH - band - 3,
        arch = f => {
          const a = (f * w) / 2,
            crown = crown0 - ((f0 - f) * w) / 2;
          return [a, crown - a];
        };
      const fin = skirted
        ? [(L.fs * w) / 2, LH - 12 - ((0.74 - L.fs) * w) / 3 - (L.fs * w) / 2]
        : arch(L.fr[L.fr.length - 1]);
      const baseKey = skirted ? 'megaB4' : BRK[L.cols[0]];
      for (let i = 0; i < NBAY; i++) {
        const thc = a0 + (i + 0.5) * BA,
          map =
            rad =>
            ([u, v]) =>
              P(thc + u / r, typeof rad === 'function' ? rad(Y0 + v) : rad, Y0 + v),
          outer = map(rOut),
          inner = map(ri);
        const wallPoly = a => {
          const o = [[-w / 2, 0]];
          for (const q of archPts(a[0], a[1], 0)) o.push(q);
          o.push([w / 2, 0]);
          for (let v = 10; v < Ht; v += 10) o.push([w / 2, v]);
          o.push([w / 2, Ht], [-w / 2, Ht]);
          for (let v = Ht - 10; v > 0; v -= 10) o.push([-w / 2, v]);
          return o;
        };
        if (skirted) fill(baseKey, wallPoly(fin), outer);
        else {
          fill(baseKey, wallPoly(arch(f0)), outer);
          // rings of later brick set inside the old arch, each narrowing it further
          for (let j = 1; j < L.fr.length; j++) {
            const A = archPts(...arch(L.fr[j - 1]), 0),
              B = archPts(...arch(L.fr[j]), 0).reverse();
            fill(BRK[L.cols[j]], A.concat(B), outer);
          }
        }
        /* the gate (the arch on the bridge avenue's axis, i = NBAY - 1 so thc = AX): a bronze band with gilt letters
           across the street in front of the opening, on two bronze posts (18 Dec 2026 sketch, B1 item 4) */
        if (k === 0 && i === NBAY - 1) {
          const Rg = rOut(Y0) + 2,
            gp = P(thc, Rg, 0),
            gf = frame(gp[0], gp[2], thc + Math.PI / 2), // u along the face, v out from the centre (-v) or in (+v)
            yG = g;
          for (const u of [-8.6, 8.6])
            solid(box('bronzeP', gf, u - 0.35, u + 0.35, -0.35, 0.35, yG, yG + 13.2, 'bronzeR'), yG, yG + 13.2);
          box('bronzeP', gf, -9.2, 9.2, -0.3, 0.3, yG + 10.4, yG + 13.2, 'bronzeR');
          box('goldR', gf, -9.4, 9.4, -0.4, 0.4, yG + 13.2, yG + 13.5, 'goldR');
          for (const sd of [-1, 1]) {
            const A = gf(-8.2 * sd, 0.32 * sd),
              B = gf(8.2 * sd, 0.32 * sd);
            quad(
              'W:megaGateInscr',
              [A[0], yG + 10.7, A[1]],
              [B[0], yG + 10.7, B[1]],
              [B[0], yG + 12.9, B[1]],
              [A[0], yG + 12.9, A[1]],
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 1]
            );
          }
        }
        // the inner face, and the reveal of the opening through the wall (deep tunnels through the skirt)
        fill(baseKey, wallPoly(fin), inner);
        const c = archPts(fin[0], fin[1], 0);
        let run = 0;
        for (let j = 0; j < c.length - 1; j++) {
          const p = c[j],
            q = c[j + 1],
            l = Math.hypot(q[0] - p[0], q[1] - p[1]),
            dp = rOut(Y0 + p[1]) - ri,
            dq = rOut(Y0 + q[1]) - ri;
          quad(
            'W:' + baseKey,
            outer(p),
            outer(q),
            inner(q),
            inner(p),
            [run, dp],
            [run + l, dq],
            [run + l, 0],
            [run, 0]
          );
          run += l;
        }
        // the band on top of the level: a travertine ring beam, or a thin string course where the skirt buried it
        const rb = rOut(Y1) + (buried ? 0.15 : 0.6),
          t0 = thc - BA / 2,
          t1 = thc + BA / 2;
        quad(
          'W:megaBand',
          P(t0, rb, Y1 - band),
          P(t1, rb, Y1 - band),
          P(t1, rb, Y1),
          P(t0, rb, Y1),
          [0, 0],
          [w, 0],
          [w, band],
          [0, band]
        );
        // collision: the piers, and the wall over the opening
        const pa = fin[0] / r;
        solid([P2(t0, ri), P2(t0, rOut(Y0)), P2(thc - pa, rOut(Y0)), P2(thc - pa, ri)], Y0, Y1);
        solid([P2(thc + pa, ri), P2(thc + pa, rOut(Y0)), P2(t1, rOut(Y0)), P2(t1, ri)], Y0, Y1);
        solid(
          [P2(thc - pa, ri), P2(thc - pa, rOut(Y0)), P2(thc + pa, rOut(Y0)), P2(thc + pa, ri)],
          Y0 + fin[1] + fin[0] * 0.7,
          Y1
        );
        // buttresses in front of the piers; below the skirt only their heads still show
        if (L.but) {
          const th = t1,
            bw = 6 + L.but * 0.35,
            Yb2 = Y0 + LH * (k + 1 < n ? 1.35 : 0.9);
          for (const [ya, yt, pj] of [
            [Y0, Y0 + (Yb2 - Y0) * 0.62, L.but],
            [Y0 + (Yb2 - Y0) * 0.62, Yb2, L.but * 0.55]
          ]) {
            const ro = r + pj;
            let y = ya;
            while (y < yt && S(y - yb) >= ro - 0.3) y += 2;
            if (y >= yt - 2) continue;
            const d = bw / 2 / ro,
              ds = bw / 2 / r,
              bkey = BRK[Math.min(3, L.camp + 2)];
            const f = [P2(th - ds, r), P2(th - d, ro), P2(th + d, ro), P2(th + ds, r)];
            wall(bkey, f[1], f[2], y, yt, Y0);
            wall(bkey, f[0], f[1], y, yt, Y0);
            wall(bkey, f[2], f[3], y, yt, Y0);
            quad(
              'R:travRoof',
              P(th - d, ro, yt),
              P(th + d, ro, yt),
              P(th + ds, r, yt + pj * 0.9),
              P(th - ds, r, yt + pj * 0.9),
              Z2,
              Z2,
              Z2,
              Z2
            );
            solid(f, y, yt);
          }
        }
      }
      // the ledge where the next level steps back, or the open top of the wall
      const rNext = top ? ri : Math.max(ri, G.lv[k + 1].r);
      if (!buried && rNext < r + 0.6)
        for (let m = 0; m < 96; m++) {
          const t0 = a0 + (m / 96) * 2 * Math.PI,
            t1 = a0 + ((m + 1) / 96) * 2 * Math.PI;
          flat('travRoof', [P2(t1, rNext), P2(t1, r + 0.6), P2(t0, r + 0.6), P2(t0, rNext)], Y1);
        }
      /* ----- the deck that is the next level's floor: the next level's gaps cut out of it, the core open ----- */
      const plan = plans[k],
        floorY = k === 0 ? g : Y0,
        ceilY = top ? Infinity : Y1 - 5;
      if (!top) {
        const yd = Y1 - 5,
          nxt = plans[k + 1],
          outer = [],
          core = [];
        for (let m = 0; m < 96; m++) outer.push(P2(a0 + (m / 96) * 2 * Math.PI, ri));
        for (let m = 0; m < 24; m++) core.push(P2(a0 + (m / 24) * 2 * Math.PI, RC));
        const hl = [core].concat(nxt.holes),
          V = a => new THREE.Vector2(a[0], a[1]),
          all = outer.concat(...hl),
          tris = THREE.ShapeUtils.triangulateShape(
            outer.map(V),
            hl.map(h => h.map(V))
          );
        for (const [i0, i1, i2] of tris) {
          const A = all[i0],
            B = all[i1],
            C = all[i2];
          tri3(bk('R:megaDeck'), [A[0], Y1, A[1]], [B[0], Y1, B[1]], [C[0], Y1, C[1]], Z2, Z2, Z2);
          tri3(bk('W:megaCeil'), [A[0], yd, A[1]], [B[0], yd, B[1]], [C[0], yd, C[1]], A, B, C);
        }
        solid(outer, yd, Y1, hl);
        for (let m = 0; m < 24; m++) wall('megaSteel', core[m], core[(m + 1) % 24], yd, Y1, yd);
        // the edges of the gaps: steel faces, a railing above, a strip of sunset neon and plants spilling over below
        nxt.holes.forEach((h, hi) => {
          for (let e = 0; e < h.length; e++) {
            const p = h[e],
              q = h[(e + 1) % h.length],
              L = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (L < 0.3) continue;
            wall('megaSteel', p, q, yd, Y1, yd);
            wall('marble', p, q, Y1, Y1 + 1.1, Y1);
            const nx = -(q[1] - p[1]) / L,
              ny = (q[0] - p[0]) / L,
              sg = pointInPoly(p[0] + (q[0] - p[0]) / 2 + nx * 0.5, p[1] + (q[1] - p[1]) / 2 + ny * 0.5, h) ? -1 : 1,
              o = (a, d) => [a[0] + nx * sg * d, a[1] + ny * sg * d];
            solid([p, q, o(q, 0.3), o(p, 0.3)], Y1, Y1 + 1.1);
            wall('neonCore', o(p, 0.25), o(q, 0.25), yd - 0.6, yd - 0.1, yd);
            if (L > 6 && hash2(hi * 7 + e, k) > (k < 3 ? 0.75 : 0.35))
              for (let s = 1; s < L - 1; s += 2.2) {
                const a = [p[0] + ((q[0] - p[0]) * s) / L, p[1] + ((q[1] - p[1]) * s) / L],
                  b = [
                    p[0] + ((q[0] - p[0]) * Math.min(L, s + 1.6)) / L,
                    p[1] + ((q[1] - p[1]) * Math.min(L, s + 1.6)) / L
                  ],
                  len = 1.5 + 5 * hash2(s * 3.1 + hi, e);
                wall('hedge', o(a, 0.6), o(b, 0.6), yd - len, yd, yd - len);
              }
          }
        });
      } else {
        // the top of the ring wall, open to the sky
        for (let m = 0; m < 96; m++) {
          const t0 = a0 + (m / 96) * 2 * Math.PI,
            t1 = a0 + ((m + 1) / 96) * 2 * Math.PI;
          flat('travRoof', [P2(t1, ri), P2(t1, r + 0.6), P2(t0, r + 0.6), P2(t0, ri)], Y1);
        }
      }
      if (k === 0)
        for (let m = 0; m < 96; m++) {
          const t0 = a0 + (m / 96) * 2 * Math.PI,
            t1 = a0 + ((m + 1) / 96) * 2 * Math.PI;
          flat('megaDeck', [P2(t1, RC), P2(t1, ri), P2(t0, ri), P2(t0, RC)], g + 0.05);
        }

      /* ----- the streets of this level, and the town: the city's own Roman blocks, this level's zone ----- */
      const yR = floorY + 0.08;
      plan.streets.forEach(([p, q, per], si) =>
        street(p, q, yR + (si % 3) * 0.004, !per && rOf(p) < plan.rS - 1, !per && rOf(q) < plan.rS - 1)
      );
      /* light in the streets at night (20 Dec 2026, Nicolas chose the sketch): the city's lamp post every 12 m on
         alternate walks, and under a deck a bronze ring lantern hung on chains from the girders, 9 m over the street,
         one per street between crossings; both throw a pool of light on the paving (instanced after the levels) */
      plan.streets.forEach(([p, q, per], si) => {
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (L < 14) return;
        const ux = (q[0] - p[0]) / L,
          uy = (q[1] - p[1]) / L,
          e0 = !per && rOf(p) < plan.rS - 1,
          e1 = !per && rOf(q) < plan.rS - 1;
        let side = si % 2 ? 1 : -1;
        for (let s = e0 ? 9 : 4; s < L - (e1 ? 9 : 4); s += 12) {
          const o = side * (per ? -5.2 : 5.2),
            x = p[0] + ux * s - uy * o,
            z = p[1] + uy * s + ux * o;
          // none on the gate's street at level 0 where it runs through the skirt's tunnel, nor in M3's way
          if (k !== 0 || !metroOff(x, z)) megaLampSpots.push([x, yR + 0.12, z, uy * Math.sign(o), -ux * Math.sign(o)]);
          side = -side;
        }
        if (!top && !per && L > 24) {
          const x = p[0] + ux * (L / 2),
            z = p[1] + uy * (L / 2);
          megaLanterns.push([x, yR, z, ceilY - 2.8, Math.atan2(uy, ux)]);
        }
      });
      for (const nd of plan.nodes) {
        const oc = [];
        for (let m = 0; m < 8; m++)
          oc.push([nd.p[0] + Math.cos((m / 8) * 2 * Math.PI) * 6.5, nd.p[1] + Math.sin((m / 8) * 2 * Math.PI) * 6.5]);
        flat('streetRV', oc, yR - 0.01);
      }
      // the crowd walks these streets too (crowd-places.js, plMega): the walks' tops, the crossings, the plaza on level 0
      placesMega({
        streets: plan.streets.map(([p, q, per, ax]) => [
          p,
          q,
          per,
          !per && rOf(p) < plan.rS - 1,
          !per && rOf(q) < plan.rS - 1,
          ax === 'axis'
        ]),
        nodes: plan.nodes,
        y: yR + 0.12,
        zone: plan.zone,
        cx,
        cz,
        a0,
        rS: plan.rS,
        core: k === 0
      });
      /* Heights vary the way they do in the city: each level has two to four dense quarters, where the blocks are older
         (thicker Roman bases), taller, and grow towers; between them the street wall drops to five or six floors.
         Nothing rises higher than a few metres under the deck above; the top level is open to the sky. */
      const zone = plan.zone,
        nq = 2 + Math.floor(hash2(k * 5.3, cx) * 3),
        quarters = [];
      for (let q = 0; q < nq; q++)
        quarters.push(P2(a0 + ((q + hash2(k, q * 3.7)) / nq) * 2 * Math.PI, 55 + (ri - 120) * hash2(q * 2.9, k + 1)));
      const dense = p =>
        Math.min(
          1,
          quarters.reduce((m, c) => Math.max(m, Math.exp(-((Math.hypot(p[0] - c[0], p[1] - c[1]) / 95) ** 2))), 0) *
            1.15
        );
      // on the lowest level the blocks keep off the metro (M3 crosses it on a viaduct, its station's stairs come down
      // here); asked before GROUND_OVR is set, which switches the keep-out off
      const blocks = plan.blocks.filter(bl => k !== 0 || !metroOverBlock(bl.outer));
      GROUND_OVR = floorY;
      HEIGHT_CAP = top ? null : ceilY - floorY - 12;
      try {
        for (const bl of blocks) {
          const d = clamp(dense([bl.pole.x, bl.pole.y]) + (hash2(bl.seed * 31, k) - 0.5) * 0.3, 0, 1);
          let t = zone,
            floors;
          // the top level is left open: no buildings under the summit's struts and bowl (Nicolas, 19 Dec 2026)
          if (top) continue;
          {
            floors = Math.round(8 + 11 * d);
            // the heart of a dense quarter carries towers whatever the level's zone
            if (d > 0.5 && (t === ZT.OLD || t === ZT.SETBACK)) t = ZT.TOWERS;
            if (t === ZT.TOWERS) floors = Math.round(10 + 10 * d);
          }
          // in the heart of a quarter some blocks build right up into the deck, their towers taken as extra props for it;
          // the 5 m deck swallows whatever roof they carry
          const prop = !top && d > 0.75 && hash2(bl.seed * 17, k + 5) < 0.45;
          if (!top) HEIGHT_CAP = prop ? ceilY - floorY - 1.5 : ceilY - floorY - 12;
          if (prop) floors = 26;
          AGE_OVR = clamp(0.15 + 0.85 * d, 0, 1);
          romeBlock(
            { outer: bl.outer, holes: [], type: t, floors, seed: bl.seed, zb: zoneByte(t, Math.min(floors, 60)) },
            floorY,
            floorY - 2,
            bl.pole
          );
        }
      } finally {
        GROUND_OVR = null;
        HEIGHT_CAP = null;
        AGE_OVR = null;
      }

      /* ----- under the deck above: columns at the crossings, girders over the streets, pipes, cables, lamps ----- */
      if (!top) {
        const low = k < 3;
        for (const nd of plan.nodes) {
          if (rOf(nd.p) < 52) continue;
          const d = 10,
            q = [nd.p[0] + Math.cos(plan.rot + Math.PI / 4) * d, nd.p[1] + Math.sin(plan.rot + Math.PI / 4) * d];
          if (k === 0 && !offAxis(q, AXW + 2)) continue; // none on the gate's street
          if (k === 0 && metroOff(q[0], q[1])) continue; // nor in M3's way (its viaduct and station cross level 0)
          solid(
            box('megaSteel', frame(q[0], q[1], plan.rot), -1.5, 1.5, -1.5, 1.5, floorY, ceilY, null),
            floorY,
            ceilY
          );
        }
        plan.streets.forEach(([p, q, per], si) => {
          if (per) return;
          const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (L < 8) return;
          const ux = (q[0] - p[0]) / L,
            uy = (q[1] - p[1]) / L,
            nx = -uy,
            ny = ux,
            at = (s, o, y) => [p[0] + ux * s + nx * o, y, p[1] + uy * s + ny * o];
          beam(at(0, 0, ceilY - 1.6), at(L, 0, ceilY - 1.6), 2.6, 'megaSteel');
          const hp = hash2(si * 1.7, k + 3);
          if (hp < (low ? 0.8 : 0.45)) {
            beam(at(0, 2.6, ceilY - 2.2), at(L, 2.6, ceilY - 2.2), 1.0, 'bronzeP');
            beam(at(0, 4.4, ceilY - 2.4), at(L, 4.4, ceilY - 2.4), 1.4, 'marble');
            if (low) beam(at(0, -2.4, ceilY - 2), at(L, -2.4, ceilY - 2), 0.6, 'megaSteel');
          }
          if (hash2(si * 2.3, k + 7) < 0.35) {
            let prev = at(0, -4, ceilY - 2.8);
            for (let s = 1; s <= 8; s++) {
              const f = s / 8,
                cur = at(L * f, -4, ceilY - 2.8 - 6 * Math.sin(Math.PI * f));
              beam(prev, cur, 0.5, 'loggiaDark');
              prev = cur;
            }
          }
          for (let s = 12; s < L - 6; s += low ? 34 : 22) {
            const c = at(s, 0, ceilY - 3.4);
            box('megaLamp', frame(c[0], c[2], 0), -0.5, 0.5, -0.5, 0.5, c[1] - 0.7, c[1], 'megaLamp');
          }
          if (!low && hash2(si * 3.7, k) < 0.12) {
            const c = at(L / 2, 6.5, ceilY - 1.6);
            box('banner', frame(c[0], c[2], Math.atan2(uy, ux)), -2.2, 2.2, -0.05, 0.05, c[1] - 14, c[1], null);
          }
        });
      }
    }

    /* ----- the street lamps and hanging lanterns of every level, instanced like the city's lamps ----- */
    if (megaLampSpots.length) {
      const mx = new THREE.Matrix4(),
        qI = new THREE.Quaternion(),
        flat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)),
        one = new THREE.Vector3(1, 1, 1),
        nL = megaLampSpots.length,
        poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 6.5, 5), W3.mats.lamp, nL),
        heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), W3.mats.lampHead, nL),
        pools = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), W3.mats.lampPool, nL + megaLanterns.length),
        cones = [];
      megaLampSpots.forEach(([x, y, z, hx, hz], i) => {
        mx.compose(new THREE.Vector3(x, y + 3.25, z), qI, one);
        poles.setMatrixAt(i, mx);
        mx.compose(new THREE.Vector3(x + hx * 0.5, y + 6.5, z + hz * 0.5), qI, one);
        heads.setMatrixAt(i, mx);
        mx.compose(new THREE.Vector3(x + hx * 1.2, y + 0.3, z + hz * 1.2), flat, new THREE.Vector3(8.5, 8.5, 1));
        pools.setMatrixAt(i, mx);
        cones.push([x + hx * 0.5, y + 6.4, z + hz * 0.5, x + hx * 1.2, y + 0.1, z + hz * 1.2, 4.2]);
      });
      megaLanterns.forEach(([x, y, z, yTop, ang], j) => {
        const yl = y + 9,
          rr = 1.1;
        // two chains up to the girder, a bronze ring, the glowing lamp inside it
        for (const sg of [-1, 1]) {
          const cx2 = x + Math.cos(ang) * sg * 0.8,
            cz2 = z + Math.sin(ang) * sg * 0.8;
          beam(
            [cx2, yl + 0.6, cz2],
            [x + Math.cos(ang) * sg * 2.5, yTop, z + Math.sin(ang) * sg * 2.5],
            0.08,
            'loggiaDark'
          );
        }
        for (let m = 0; m < 8; m++) {
          const t0 = (m / 8) * 2 * Math.PI,
            t1 = ((m + 1) / 8) * 2 * Math.PI;
          beam(
            [x + Math.cos(t0) * rr, yl, z + Math.sin(t0) * rr],
            [x + Math.cos(t1) * rr, yl, z + Math.sin(t1) * rr],
            0.16,
            'bronzeP'
          );
        }
        box('megaLamp', frame(x, z, ang), -0.55, 0.55, -0.55, 0.55, yl - 0.5, yl + 0.6, 'megaLamp');
        mx.compose(new THREE.Vector3(x, y + 0.25, z), flat, new THREE.Vector3(7, 7, 1));
        pools.setMatrixAt(nL + j, mx);
        cones.push([x, yl - 0.5, z, x, y + 0.1, z, 5.5]);
      });
      pools.renderOrder = 4;
      city.add(poles, heads, pools);
      lightCones(city, cones);
      W3.megaLampLog = [nL, megaLanterns.length];
    }

    /* ----- the core: the neon hangs from the summit's bronze collar down to a bronze socket on the ground -----
       It is the megastructure's lantern: 16 m across, and at night it lights every level from the inside out to the
       arcades (the wash on the inner face of each level), so the arches glow and the piers stay dark. */
    const Yf = yb + (n - 1) * LH,
      Yr = yb + n * LH,
      // the summit (after Erik's drawing): raking struts from the rim piers at 40 degrees up to a platform over the core
      RS = G.lv[n - 1].r - T / 2,
      RD = 50,
      Yp = Yr + (RS - RD - 2) * Math.tan((40 * Math.PI) / 180),
      BOWL = 58,
      yC = Yr + 23, // the bronze collar the ribs gather in
      yBot = yC - 10,
      RCORE = 8,
      cpt = frame(cx, cz, a0),
      C = (rr, y, nn) => ring(cpt, 0, 0, rr, nn || 24, y);
    loft([C(14, g), C(14, g + 1.4), C(RCORE + 1.5, g + 2.4)], 'bronzeP', 'bronzeR', g, true);
    {
      const len = yBot - (g + 2.4),
        mid = (yBot + g + 2.4) / 2;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(RCORE, RCORE, len, 24, 1, true), W3.mats.wall.neonCore);
      core.position.set(cx, mid, cz);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, len, 24, 1, true), W3.mats.megaGlow);
      glow.position.set(cx, mid, cz);
      glow.renderOrder = 7;
      city.add(core, glow);
      // the arcs: a crackle between the collar and the tube, now and then
      const pos = [];
      for (let q = 0; q < 4; q++) {
        const a = a0 + q * 1.7;
        let x = Math.cos(a) * RCORE,
          y = yBot - 1,
          z = Math.sin(a) * RCORE;
        for (let j = 0; j < 7; j++) {
          const x2 = Math.cos(a) * (RCORE + 0.5 + j * 1.4) + (hash2(q, j) - 0.5) * 1.6,
            z2 = Math.sin(a) * (RCORE + 0.5 + j * 1.4) + (hash2(j, q) - 0.5) * 1.6,
            y2 = y - 1.2 - hash2(q + j, 4) * 1.5;
          for (const [ax, ay, az, bx, by, bz] of [[x, y, z, x2, y2, z2]]) {
            pos.push(cx + ax, ay, cz + az, cx + bx, by, cz + bz, cx + bx, by + 0.35, cz + bz);
            pos.push(cx + ax, ay, cz + az, cx + bx, by + 0.35, cz + bz, cx + ax, ay + 0.35, cz + az);
          }
          x = x2;
          y = y2;
          z = z2;
        }
      }
      const ag = new THREE.BufferGeometry();
      ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const arcs = new THREE.Mesh(ag, W3.mats.megaArc);
      arcs.visible = false;
      city.add(arcs);
      W3.megaArcs.push(arcs);
    }

    /* ----- the summit, after Erik's drawing (19 Dec 2026) -----
       Eight lattice struts rise at 40 degrees from piers of the top arcade to a steel platform over the core; four steep
       legs come up to it from the top floor. On the platform stands a drum of columns round a lantern of warm glass
       (the temple of the god of lightning), crowned by the great copper coil, wound turn by turn, and a mast carrying
       the red power beam. Under the platform hangs an open gilded lattice bowl holding the red marble equipment; curved
       ribs round it gather into a bronze collar, and from the collar the neon runs down the core. */
    const Yd = Yp + 42,
      RT = 62,
      RTT = 18,
      Yt = Yd + 2 + RTT,
      yMast = Yt + RTT + 70;
    // a lattice member: four chords and zigzag webs on every face, its section square to the member
    const lattice = (A, B, hw, chord, web) => {
      const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
        l = Math.hypot(d[0], d[1], d[2]),
        t = d.map(x => x / l),
        up = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0],
        cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        nr = a => {
          const m = Math.hypot(a[0], a[1], a[2]);
          return a.map(x => x / m);
        },
        e1 = nr(cr(t, up)),
        e2 = nr(cr(e1, t)),
        cs = [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1]
        ],
        at = ([s1, s2], f) => [0, 1, 2].map(i => A[i] + d[i] * f + (e1[i] * s1 + e2[i] * s2) * hw),
        N = Math.max(4, Math.round(l / (hw * 2.2)));
      for (const q of cs) beam(at(q, 0), at(q, 1), chord, 'megaSteel');
      for (let f = 0; f < 4; f++)
        for (let z = 0; z < N; z++) beam(at(cs[f], z / N), at(cs[(f + 1) % 4], (z + 1) / N), web, 'megaSteel');
    };
    // the raking struts, each on a pier of the top arcade, a bronze shoe under its foot
    for (let j = 0; j < 8; j++) {
      const th = a0 + (1 + 3 * j) * BA,
        A = P(th, RS, Yr + 1.5),
        B = P(th, RD + 3, Yp - 2.5);
      lattice(A, B, 2.6, 1.1, 0.5);
      box('bronzeP', frame(A[0], A[2], th), -5, 5, -4, 4, Yr, Yr + 2.5, 'bronzeR');
    }
    // the steep legs, from plinths on the top floor
    for (let j = 0; j < 4; j++) {
      const th = a0 + Math.PI / 4 + (j * Math.PI) / 2,
        A = P(th, 110, Yf + 3),
        B = P(th, RD, Yp - 2.5);
      lattice(A, B, 2.2, 1, 0.45);
      const fp = box('bronzeP', frame(A[0], A[2], th), -4, 4, -4, 4, Yf, Yf + 3, 'bronzeR');
      solid(
        fp.map(q => [q[0], q[1]]),
        Yf,
        Yf + 8
      );
    }
    // the platform: a steel ring plate, a lit travertine band round its edge
    loft([C(RD + 5, Yp - 5, 48), C(RD + 5, Yp, 48)], 'megaSteel', 'megaSteel', Yp - 5, true);
    loft([C(RD + 5.3, Yp - 1.4, 48), C(RD + 5.3, Yp, 48)], 'megaBand', 'megaSteel', Yp - 1.4, true);
    /* something to stand on at the summit: the platform, the drum's marble step and its glass wall are solid, and a
       bronze rail with a parapet 1.3 m high runs round the platform's edge (a solid under 1.2 m would only be a step) */
    solid(
      C(RD + 5, 0, 48).map(q => [q[0], q[2]]),
      Yp - 5,
      Yp
    );
    solid(
      C(RD + 1.2, 0, 48).map(q => [q[0], q[2]]),
      Yp,
      Yp + 1.2
    );
    solid(
      C(RD - 4, 0, 48).map(q => [q[0], q[2]]),
      Yp + 1.2,
      Yd
    );
    {
      const NR = 48,
        rr = RD + 4.6;
      for (let q = 0; q < NR; q++) {
        const t0 = a0 + (q / NR) * 2 * Math.PI,
          t1 = a0 + ((q + 1) / NR) * 2 * Math.PI,
          A = P(t0, rr, Yp),
          B = P(t1, rr, Yp);
        beam(P(t0, rr, Yp + 1.3), P(t1, rr, Yp + 1.3), 0.14, 'bronzeP');
        beam(P(t0, rr, Yp + 0.65), P(t1, rr, Yp + 0.65), 0.06, 'bronzeP');
        beam(A, P(t0, rr, Yp + 1.3), 0.1, 'bronzeP');
        const ux = B[0] - A[0],
          uz = B[2] - A[2],
          L = Math.hypot(ux, uz),
          nx = (-uz / L) * 0.15,
          nz = (ux / L) * 0.15;
        solid(
          [
            [A[0] - nx, A[2] - nz],
            [B[0] - nx, B[2] - nz],
            [B[0] + nx, B[2] + nz],
            [A[0] + nx, A[2] + nz]
          ],
          Yp,
          Yp + 1.3
        );
      }
    }
    // the bowl: an open lattice of gilded ribs and rings, the red marble equipment inside it
    const bR = t => RD * Math.cos((t * Math.PI) / 2) + 6 * t,
      bY = t => Yp - 5 - BOWL * Math.sin((t * Math.PI) / 2);
    for (let q = 0; q < 16; q++) {
      const th = a0 + (q / 16) * 2 * Math.PI;
      for (let j = 0; j < 10; j++)
        beam(P(th, bR(j / 10), bY(j / 10)), P(th, bR((j + 1) / 10), bY((j + 1) / 10)), 0.7, 'goldR');
    }
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const NS = Math.max(12, Math.round(bR(t) / 2));
      for (let q = 0; q < NS; q++)
        beam(
          P(a0 + (q / NS) * 2 * Math.PI, bR(t), bY(t)),
          P(a0 + ((q + 1) / NS) * 2 * Math.PI, bR(t), bY(t)),
          0.6,
          'goldR'
        );
    }
    {
      const eq = [];
      for (let j = 0; j <= 10; j++) {
        const t = (j / 10) * (Math.PI / 2);
        eq.push(C(Math.max(0.3, 30 * Math.cos(t)), Yp - 6 - 40 * Math.sin(t), 36));
      }
      loft(eq, 'redMarble', 'redMarble', Yp - 46, true);
    }
    // the ribs: out round the bowl and in again, gathered into the bronze collar the neon hangs from
    for (let q = 0; q < 8; q++) {
      const th = a0 + (q / 8) * 2 * Math.PI + Math.PI / 16;
      let prev = null;
      for (let j = 0; j <= 16; j++) {
        const f = j / 16,
          r = Math.max(4, (RD + 3) * (1 - f) * (1 + 0.35 * Math.sin(f * Math.PI))),
          p = P(th, r, Yp - 2 - (Yp - 2 - yC) * Math.pow(f, 0.9));
        if (prev) beam(prev, p, 2.2, 'megaSteel');
        prev = p;
      }
    }
    loft([C(12, yC + 2), C(12, yC - 8), C(RCORE + 1, yBot)], 'bronzeP', 'bronzeR', yBot, true);
    // the drum: a ring of columns round a lantern of warm glass, a lit entablature, the coil above
    loft([C(RD + 1.2, Yp, 48), C(RD + 1.2, Yp + 1.2, 48)], 'marble', 'travRoof', Yp, true);
    loft([C(RD - 4, Yp + 1.2, 48), C(RD - 4, Yd - 4, 48)], 'lanternGlass', 'travRoof', Yp + 1.2, true);
    for (let q = 0; q < 40; q++) {
      const th = (q / 40) * 2 * Math.PI;
      column(cpt, Math.cos(th) * (RD - 0.5), Math.sin(th) * (RD - 0.5), Yp + 1.2, Yd - 4, 1.3);
    }
    loft([C(RD + 1.5, Yd - 4, 48), C(RD + 1.5, Yd, 48)], 'megaBand', 'travRoof', Yd - 4, true);
    // the copper coil: a ring 160 m across, wound with copper (the turns are in its texture), on short posts
    {
      const secs = [];
      for (let b = -90; b <= 270; b += 15) {
        const ph = (b * Math.PI) / 180;
        secs.push(C(RT + RTT * Math.cos(ph), Yt + RTT * Math.sin(ph), 96));
      }
      loft(secs, 'copperCoil', 'megaSteel', Yt - RTT, true, true); // open: no flat cap across the hole
      for (let q = 0; q < 16; q++) {
        const th = a0 + (q / 16) * 2 * Math.PI;
        beam(P(th, RT - 8, Yd), P(th, RT - 8, Yt - RTT + 2), 1.4, 'bronzeP');
      }
    }
    // the mast through the coil, held by stays from the top of the coil; the red beam leaves from its tip
    lattice([cx, Yd, cz], [cx, yMast - 1, cz], 1.4, 0.8, 0.35);
    for (let q = 0; q < 8; q++)
      beam(P(a0 + (q / 8) * 2 * Math.PI, RT, Yt + RTT), [cx, yMast - 30, cz], 0.6, 'megaSteel');
    /* the lantern's light: warm lights on the core's axis, one for every two levels, alight only at night. They light
       the inside of the levels and the inner faces of the arcades; the outer faces turn away from them and stay dark.
       They live in the scene, not the tile, so the shaders are not rebuilt as the tile comes and goes. */
    const at = Math.round(cx) + ',' + Math.round(cz);
    W3.megaLights = W3.megaLights || [];
    if (!W3.megaLights.some(l => l.userData.at === at))
      for (let k = 1; k < n; k += 2) {
        const l = new THREE.PointLight(0xff8a4a, 0, G.r0 + 40, 0.5);
        l.position.set(cx, yb + k * LH + LH / 2, cz);
        l.userData.at = at;
        W3.scene.add(l);
        W3.megaLights.push(l);
      }
    W3.megaCores.push({ x: cx, z: cz });
    powerBeam('mega', cx, cz, yMast, false); // from the mast's tip, straight up
    // its floors, for the crowd's height above the ground (crowds.js, crowdGround)
    W3.megaFloors = (W3.megaFloors || []).filter(f => f.x !== cx || f.z !== cz);
    W3.megaFloors.push({ x: cx, z: cz, lv: plans.map((pl, k) => [pl.ri, k ? yb + k * LH : g]) });
  };
