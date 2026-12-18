  /* ----- the forum (zoning item 52, docs/zoning/item-52-forum-complex.jpg): a landmark placed by hand, small or large ----
     One piece that lays its own paving and brings its own buildings. pt(u, v): u along the square (the temple at -u,
     the gate at +u), v from the street front (-v, the way you drag) to the basilica at the back (+v).
     - the square, paved in porphyry-banded plots, on one level that clears the highest ground under the forum;
     - a two-storey colonnade (porticus): open on both sides along the street front, against a wall at the two ends;
     - a temple on a high podium at the -u end, facing down the square; the speakers' platform before it;
     - a gate with three arches in the +u colonnade; a rider of solid light in the square;
     - the basilica along the back, walkable: open arches from the square into the near aisle, a tall nave between two
       rows of columns with clerestory windows over the aisle roofs, a coffered ceiling under timber beams, and an apse
       at the +u end with a raised floor, a coffered half-dome and a large still figure of solid light.
     Light (civic, after the Temple quarter's 1/0/1): bronze lamp posts round the square, lamps on the nave columns, and
     one inscription band of light along the basilica's attic. No cables, no signs. */
  // the counts (stairs, balustrade pieces you cannot step over, lit window panes): kept from the rest of the city when
  // a large city's tiles are built
  const FC = REST || !W3.forumLog ? { stairs: 0, rails: 0, panes: 0 } : W3.forumLog;
  W3.forumLog = FC;
  /* the basilica's window glass: small leaded panes in bronze cames, dark by day, lit warm from the lamps inside at
     night (userData.lit: on with the night, steady, no glass reflections). One texture is 4 m square, as extrudeV()
     maps it; a pane is 0.5 m, its warmth seeded per pane. */
  const forumMats = () => {
    const MW = W3.mats.wall;
    if (MW.forumWin) return;
    const paint = night => g => {
      g.fillStyle = night ? '#000' : '#231d18';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          const h = hash2(i * 1.7 + 0.3, j * 2.9 + 0.6),
            x = i * 32,
            y = j * 32;
          if (night) {
            const gr = g.createLinearGradient(0, y, 0, y + 32),
              k = 0.72 + 0.28 * h;
            gr.addColorStop(0, `rgb(${Math.round(255 * k)},${Math.round(176 * k)},${Math.round(92 * k)})`);
            gr.addColorStop(1, `rgb(${Math.round(240 * k)},${Math.round(150 * k)},${Math.round(70 * k)})`);
            g.fillStyle = gr;
          } else g.fillStyle = `rgb(${Math.round(44 + 22 * h)},${Math.round(40 + 16 * h)},${Math.round(34 + 10 * h)})`;
          g.fillRect(x + 2, y + 2, 28, 28);
        }
      // the cames
      g.fillStyle = night ? '#000' : '#5a4630';
      for (let k = 0; k <= 8; k++) {
        g.fillRect(k * 32 - 2, 0, 4, 256);
        g.fillRect(0, k * 32 - 2, 256, 4);
      }
    };
    const mt = new THREE.MeshLambertMaterial({
      map: canvasTex(256, 256, paint(false)),
      emissiveMap: canvasTex(256, 256, paint(true)),
      emissive: 0xffffff,
      emissiveIntensity: 0
    });
    mt.side = THREE.DoubleSide;
    mt.userData.lit = 0.85;
    mt.emissiveIntensity = 0.85 * (W3.night || 0); // made during a build: lit at once if it is night already
    MW.forumWin = mt;
  };
  // a pane of that glass in an arched window: c its middle, w its width, from y0 up to the springing ys (frame pt)
  const forumPane = (pt, v, yb, c, w, y0, ys) => {
    const p = new THREE.Shape();
    p.moveTo(c - w / 2, y0);
    p.lineTo(c + w / 2, y0);
    p.lineTo(c + w / 2, ys);
    p.absarc(c, ys, w / 2, 0, Math.PI, false);
    p.lineTo(c - w / 2, y0);
    extrudeV(p, 0.04, pt, v - 0.02, yb, 'forumWin');
  };
  const forum = (mk, g, pt) => {
    forumMats();
    const big = mk.n !== 1,
      { U, V } = forumDims(mk),
      T = 0.8, // wall thickness
      h = T / 2,
      pw = big ? 6 : 5, // depth of the colonnades
      Vb = V - (big ? 30 : 22), // the basilica's front wall (its face toward the square)
      sq = { u0: -U + pw, u1: U - pw, v0: -V + pw, v1: Vb },
      vT = (sq.v0 + sq.v1) / 2, // the square's long axis
      UP = [0, 1, 0],
      DN = [0, -1, 0];
    // the level: clears the highest ground under the forum; the footing reaches below the lowest
    let gHi = g,
      gLo = g;
    for (let u = -U; u <= U + 0.01; u += U / 6)
      for (let v = -V; v <= V + 0.01; v += V / 4) {
        const q = pt(u, v),
          y = Math.max(hAt(q[0], q[1]), SHORE);
        gHi = Math.max(gHi, y);
        gLo = Math.min(gLo, y);
      }
    const yF = gHi + 0.45,
      yB = gLo - 3,
      yL = yF + (big ? 6.6 : 5.4), // the colonnade's upper floor
      yU = yL + 0.5 + (big ? 4.8 : 4.0), // the colonnade's roof slab
      yA = yU, // the basilica's aisles are as tall as the two storeys of the colonnade
      yC = yF + (big ? 25 : 19), // the nave's ceiling
      Rn = big ? 7 : 5, // half the nave's width, and the apse's radius
      vc = (Vb + V) / 2, // the nave's axis
      uA = U - 2 * T - Rn - 0.2, // where the apse opens
      cs = big ? 6 : 5; // column spacing in the basilica, and the bays of its front
    const R4 = (u0, u1, v0, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)],
      R4f = (pf, s0, s1, d0, d1) => [pf(s0, d0), pf(s1, d0), pf(s1, d1), pf(s0, d1)],
      P3f = (pf, s, d, y) => {
        const q = pf(s, d);
        return [q[0], y, q[1]];
      };
    // a level rectangle in frame pf, its texture in metres, seen from above (or from below: down)
    const tileF = (pf, key, s0, s1, d0, d1, y, down, sc) => {
      const k = sc || 1;
      oquad(
        'R:' + key,
        P3f(pf, s0, d0, y),
        P3f(pf, s1, d0, y),
        P3f(pf, s1, d1, y),
        P3f(pf, s0, d1, y),
        down ? DN : UP,
        [
          [s0 * k, d0 * k],
          [s1 * k, d0 * k],
          [s1 * k, d1 * k],
          [s0 * k, d1 * k]
        ]
      );
    };
    // a straight wall of thickness T along u (ax 0, at v = c) or along v (ax 1, at u = c), from a0 to a1, with doors
    // [from, to, height]; kA is the face toward lower v (or u), kB the other (as the baths' walls, 62-baths.js)
    const run = (ax, a0, a1, c, yb, yt, doors, kA, kB) => {
      const Q = (s, d) => (ax ? pt(c + d, s) : pt(s, c + d));
      const piece = (s0, s1, y0, y1) => {
        if (s1 - s0 < 0.05 || y1 - y0 < 0.05) return;
        const fa = ax ? [Q(s0, -h), Q(s1, -h)] : [Q(s1, -h), Q(s0, -h)],
          fb = ax ? [Q(s1, h), Q(s0, h)] : [Q(s0, h), Q(s1, h)];
        wall(kA, fa[0], fa[1], y0, y1, yF);
        wall(kB, fb[0], fb[1], y0, y1, yF);
        wall('marble', fa[1], fb[0], y0, y1, yF);
        wall('marble', fb[1], fa[0], y0, y1, yF);
        const r = ax ? R4(c - h, c + h, s0, s1) : R4(s0, s1, c - h, c + h);
        flat('travRoof', r, y1);
        if (y0 > yb) flat('travRoof', r.slice().reverse(), y0);
        solid(r, y0, y1);
      };
      let s = a0;
      for (const [d0, d1, dh] of (doors || []).slice().sort((p, q) => p[0] - q[0])) {
        piece(s, d0, yb, yt);
        piece(d0, d1, yb + dh, yt);
        s = d1;
      }
      piece(s, a1, yb, yt);
    };
    // steps down from the level to the ground: along s from a0 to a1, starting at d = d0 and going toward sg
    const steps = (pf, a0, a1, d0, sg) => {
      for (let k = 0; k < 14; k++) {
        const da = d0 + sg * k * 0.42,
          db = d0 + sg * (k + 1) * 0.42,
          y = yF - 0.16 * (k + 1);
        solid(box('marble', pf, a0, a1, Math.min(da, db), Math.max(da, db), yB, y, 'travRoof'), yB, y);
        let gm = -Infinity;
        for (let i = 0; i <= 4; i++) {
          const q = pf(a0 + ((a1 - a0) * i) / 4, db);
          gm = Math.max(gm, Math.max(hAt(q[0], q[1]), SHORE));
        }
        if (y <= gm + 0.05) break;
      }
    };
    // a bronze lamp post with a lantern (lit at night)
    const lampPost = (u, v) => {
      const H = big ? 4.4 : 3.8;
      box('marble', pt, u - 0.35, u + 0.35, v - 0.35, v + 0.35, yF, yF + 0.6, 'travRoof');
      box('bronzeP', pt, u - 0.09, u + 0.09, v - 0.09, v + 0.09, yF + 0.6, yF + H, null);
      box('megaLamp', pt, u - 0.26, u + 0.26, v - 0.26, v + 0.26, yF + H, yF + H + 0.62, null);
      box('bronzeP', pt, u - 0.36, u + 0.36, v - 0.36, v + 0.36, yF + H + 0.62, yF + H + 0.74, 'bronzeR');
      solid(R4(u - 0.35, u + 0.35, v - 0.35, v + 0.35), yF, yF + H);
    };

    /* --- the footing under everything, and the steps up from the street front and through the gate --- */
    solid(box('blockStone', pt, -U, U, -V, V, yB, yF, null), yB, yF);
    steps(pt, -U, U, -V, -1);
    const gw = big ? 12 : 9, // half the gate's width
      gpt = (s, d) => pt(d, s); // u and v swapped: s along v, d along u (a mirror; every material is two-sided)
    steps(gpt, vT - gw, vT + gw, U, 1);

    /* --- the square: porphyry bands round plots of three patterns (the Paving shade's textures, 78-paved-squares) --- */
    paveMats();
    {
      const B = 1.4,
        nU = Math.max(2, Math.round((sq.u1 - sq.u0 - B) / 24)),
        nV = Math.max(1, Math.round((sq.v1 - sq.v0 - B) / 22)),
        wu = (sq.u1 - sq.u0 - B) / nU,
        wv = (sq.v1 - sq.v0 - B) / nV,
        pats = [
          ['W:pavLoz', 3.0],
          ['W:pavCheq', 2.4],
          ['W:pavHerr', 2.4]
        ];
      gFill(
        'W:pavBand',
        [
          [sq.u0, sq.v0],
          [sq.u1, sq.v0],
          [sq.u1, sq.v1],
          [sq.u0, sq.v1]
        ],
        yF,
        pt,
        q => [q[0] / 4, q[1] / 4]
      );
      for (let i = 0; i < nU; i++)
        for (let j = 0; j < nV; j++) {
          const u0 = sq.u0 + B + i * wu,
            u1 = u0 + wu - B,
            v0 = sq.v0 + B + j * wv,
            v1 = v0 + wv - B,
            [key, sz] = pats[Math.floor(hash2(mk.x + i * 7.3, mk.y + j * 3.1) * 2.999) % 3];
          gFill(
            key,
            [
              [u0, v0],
              [u1, v0],
              [u1, v1],
              [u0, v1]
            ],
            yF,
            pt,
            q => [q[0] / sz, q[1] / sz]
          );
        }
    }

    // a balustrade on the upper floor: 0.95 m of marble, and a solid a little taller, so you cannot step over it
    const rail = (pf, s0, s1, e0, e1) => {
      box('marble', pf, s0, s1, e0, e1, yL + 0.5, yL + 1.45, 'travRoof');
      solid(R4f(pf, s0, s1, e0, e1), yL + 0.5, yL + 1.85);
      FC.rails++;
    };
    // a rectangle less the openings in it, as strips along s
    const rectsMinus = (a0, a1, d0, d1, holes) => {
      const cs = [a0, a1];
      for (const q of holes) cs.push(clamp(q[0], a0, a1), clamp(q[1], a0, a1));
      cs.sort((p, q) => p - q);
      const out = [];
      for (let i = 0; i + 1 < cs.length; i++) {
        const s0 = cs[i],
          s1 = cs[i + 1];
        if (s1 - s0 < 0.01) continue;
        const m = (s0 + s1) / 2,
          cut = holes.filter(q => q[0] < m && q[1] > m).map(q => [Math.max(d0, q[2]), Math.min(d1, q[3])]);
        cut.sort((p, q) => p[0] - q[0]);
        let e = d0;
        for (const [c0, c1] of cut) {
          if (c0 - e > 0.01) out.push([s0, s1, e, c0]);
          e = Math.max(e, c1);
        }
        if (d1 - e > 0.01) out.push([s0, s1, e, d1]);
      }
      return out;
    };
    /* a stair up to the colonnade's upper floor, in two flights round a landing, inside the end colonnade at the
       corner s = c, running toward sgn along s; dOut is the back wall (frame pf: s along the colonnade, d across).
       The first flight climbs on the square's side toward the corner, the landing fills the corner, the second flight
       climbs back along the wall and comes out through an opening in the upper floor; a wall between the flights,
       and balustrades round the opening upstairs. Returns the opening, for colonnade()'s wells. */
    const SR = 0.28, // the run of a step
      sgO = big ? 0.55 : 0.45, // the lower columns' radius
      bw = (pw - 0.7 - sgO - 0.15 - T - 0.25) / 2, // the width of a flight
      Lw = big ? 1.8 : 1.4, // the depth of the landing
      nF = Math.ceil((yL + 0.5 - yF) / (2 * 0.29)), // steps in a flight
      rz = (yL + 0.5 - yF) / (2 * nF);
    const stair = (pf, c, sgn, dOut, sgd) => {
      // e: distance in from the back wall; t: distance along s from the corner
      const D = e => dOut - sgd * e,
        S = t => c + sgn * t,
        blk = (t0, t1, e0, e1, y0, y1, key) => {
          const s0 = Math.min(S(t0), S(t1)),
            s1 = Math.max(S(t0), S(t1)),
            q0 = Math.min(D(e0), D(e1)),
            q1 = Math.max(D(e0), D(e1));
          box(key || 'marble', pf, s0, s1, q0, q1, y0, y1, 'travRoof');
          return [s0, s1, q0, q1];
        },
        B1 = [T, T + bw], // the flight along the wall
        B2 = [T + bw + 0.25, T + 2 * bw + 0.25], // the flight on the square's side
        tTop = Lw + (nF - 1) * SR;
      // the first flight, toward the corner
      for (let k = 1; k < nF; k++) {
        const r = blk(Lw + (nF - 1 - k) * SR, Lw + (nF - k) * SR, B2[0], B2[1], yF, yF + k * rz);
        solid(R4f(pf, ...r), yF, yF + k * rz);
      }
      // the landing
      {
        const r = blk(0, Lw, T, B2[1], yF, yF + nF * rz);
        solid(R4f(pf, ...r), yF, yF + nF * rz);
      }
      // the second flight, away from the corner, up to the floor
      for (let j = 1; j <= nF; j++) {
        const y = yF + (nF + j) * rz,
          r = blk(Lw + (j - 1) * SR, Lw + j * SR, B1[0], B1[1], yF, y);
        solid(R4f(pf, ...r), yF, y);
      }
      // the wall between the flights, rising as a balustrade beside the opening upstairs
      {
        const r = blk(Lw, tTop, B1[1], B2[0], yF, yL + 1.45);
        solid(R4f(pf, ...r), yF, yL + 1.85);
      }
      // a balustrade across the corner end of the opening, on the edge of the floor over the landing
      {
        const s0 = Math.min(S(Lw - 0.28), S(Lw)),
          s1 = Math.max(S(Lw - 0.28), S(Lw));
        rail(pf, s0, s1, Math.min(D(B1[0]), D(B1[1])), Math.max(D(B1[0]), D(B1[1])));
      }
      FC.stairs++;
      return [
        Math.min(S(Lw), S(tTop)),
        Math.max(S(Lw), S(tTop)),
        Math.min(D(B1[0]), D(B1[1])),
        Math.max(D(B1[0]), D(B1[1]))
      ];
    };

    /* --- the colonnades: two storeys of columns, an upper floor, a tiled roof. In frame pf: s along the colonnade
       from a0 to a1, d across it from dIn (the square) to dOut (the street, or the back wall when not open2) --- */
    /* o (optional): rail [s0, s1] how far the balustrade on the square's side runs upstairs (to meet the next
       colonnade's at a corner; default a0 to a1), ends: a balustrade across both ends upstairs, wells: openings in
       the upper floor over stairs, [s0, s1, d0, d1] */
    const colonnade = (pf, a0, a1, dIn, dOut, open2, o) => {
      o = o || {};
      const sg = Math.sign(dOut - dIn),
        d0 = Math.min(dIn, dOut),
        d1 = Math.max(dIn, dOut),
        n = Math.max(1, Math.round((a1 - a0) / (big ? 5.2 : 4.6))),
        sp = (a1 - a0) / n,
        r = big ? 0.55 : 0.45,
        lines = open2 ? [dIn + sg * 0.7, dOut - sg * 0.7] : [dIn + sg * 0.7],
        yR0 = yU + 0.35;
      tileF(pf, 'bathFloor', a0, a1, d0, d1, yF);
      for (const dl of lines) {
        for (let k = 0; k < n; k++) {
          const s = a0 + sp * (k + 0.5);
          column(pf, s, dl, yF, yL - 0.9, r);
          column(pf, s, dl, yL + 0.5, yU - 0.7, 0.34); // a lighter order upstairs (the thin column shape)
        }
        box('marble', pf, a0, a1, dl - 0.55, dl + 0.55, yL - 0.9, yL, null);
        box('marble', pf, a0, a1, dl - 0.45, dl + 0.45, yU - 0.7, yU, null);
        // the balustrade of the upper storey, which you cannot climb over
        const [r0, r1] = dl === lines[0] && o.rail ? o.rail : [a0, a1];
        rail(pf, r0, r1, dl - 0.14, dl + 0.14);
      }
      if (o.ends) for (const s of [a0 + 0.14, a1 - 0.14]) rail(pf, s - 0.14, s + 0.14, d0, d1);
      // the upper floor (open over the stairs) and the roof slab, coffered underneath
      for (const [s0, s1, e0, e1] of rectsMinus(a0, a1, d0, d1, o.wells || [])) {
        solid(box('marble', pf, s0, s1, e0, e1, yL, yL + 0.5, 'travRoof'), yL, yL + 0.5);
        tileF(pf, 'bathCeil', s0, s1, e0, e1, yL - 0.01, true);
      }
      solid(box('marble', pf, a0, a1, d0, d1, yU, yR0, null), yU, yR0);
      tileF(pf, 'bathCeil', a0, a1, d0, d1, yU - 0.01, true);
      const tq = (A, B, C, D) =>
        oquad(
          'R:tile',
          ...[A, B, C, D].map(q => P3f(pf, q[0], q[1], q[2])),
          UP,
          [A, B, C, D].map(q => [q[0], q[1] + q[2]])
        );
      const tri = (A, B, C, out) => oquad('W:marble', ...[A, B, C].map(q => P3f(pf, q[0], q[1], q[2])), null, out);
      const outS = (s0, s1) => {
        const p = pf(s0, 0),
          q = pf(s1, 0);
        return [q[0] - p[0], 0, q[1] - p[1]];
      };
      if (open2) {
        // a gable over both colonnades, a pediment-shaped end at each end
        const dm = (dIn + dOut) / 2,
          yR = yR0 + 0.22 * pw;
        for (const de of [dIn - sg * 0.5, dOut + sg * 0.5])
          tq([a0, de, yR0], [a1, de, yR0], [a1, dm, yR], [a0, dm, yR]);
        for (const [s, o] of [
          [a0, outS(1, 0)],
          [a1, outS(0, 1)]
        ])
          tri([s, dIn, yR0], [s, dOut, yR0], [s, dm, yR], o);
      } else {
        // a lean-to rising to the back wall
        const yR = yR0 + 0.25 * pw;
        tq([a0, dIn - sg * 0.5, yR0], [a1, dIn - sg * 0.5, yR0], [a1, dOut, yR], [a0, dOut, yR]);
        for (const [s, o] of [
          [a0, outS(1, 0)],
          [a1, outS(0, 1)]
        ])
          tri([s, dIn, yR0], [s, dOut, yR0], [s, dOut, yR], o);
      }
    };
    const yBack = yU + 0.35 + 0.25 * pw; // the back walls of the end colonnades rise to their lean-to roofs
    // the street front: open both sides; its balustrade on the square's side meets the end colonnades' at the corners,
    // and a balustrade closes each end upstairs
    colonnade(pt, -U, U, sq.v0, -V, true, { rail: [sq.u0 - 0.84, sq.u1 + 0.84], ends: true });
    // the -u end, behind the temple: a stair in each corner
    colonnade(gpt, sq.v0, Vb, sq.u0, -U, false, {
      rail: [sq.v0 - 0.84, Vb],
      wells: [stair(gpt, sq.v0, 1, -U, -1), stair(gpt, Vb, -1, -U, -1)]
    });
    run(1, sq.v0, Vb, -U + h, yF, yBack, null, 'brickArch', 'bathWall');
    // the +u end, either side of the gate: a stair in the corner of each
    colonnade(gpt, sq.v0, vT - gw, sq.u1, U, false, {
      rail: [sq.v0 - 0.84, vT - gw],
      wells: [stair(gpt, sq.v0, 1, U, 1)]
    });
    colonnade(gpt, vT + gw, Vb, sq.u1, U, false, { wells: [stair(gpt, Vb, -1, U, 1)] });
    run(1, sq.v0, vT - gw, U - h, yF, yBack, null, 'bathWall', 'brickArch');
    run(1, vT + gw, Vb, U - h, yF, yBack, null, 'bathWall', 'brickArch');
    // lamp posts along the square's edges, before every third column
    {
      const n = Math.round((sq.u1 - sq.u0) / 14);
      for (let k = 0; k <= n; k++) {
        const u = sq.u0 + 2 + ((sq.u1 - sq.u0 - 4) * k) / n;
        lampPost(u, sq.v0 + 2);
        lampPost(u, sq.v1 - 2.2);
      }
    }

    /* --- the gate: three arches through the +u colonnade, an attic, a bronze figure on top --- */
    {
      const gh = big ? 17 : 13,
        hc = big ? 4 : 3, // the middle opening's half-width
        yc = big ? 9 : 6.8, // where its arch springs
        cS = gw * 0.62, // the side openings' centres
        hs = big ? 1.8 : 1.5,
        ys = big ? 5.5 : 4.5,
        G = (s, t) => pt(U - pw - 1 + t, vT - s), // s across the gate (along -v), t through it (along +u)
        sh = new THREE.Shape();
      sh.moveTo(-gw, 0);
      sh.lineTo(gw, 0);
      sh.lineTo(gw, gh);
      sh.lineTo(-gw, gh);
      sh.lineTo(-gw, 0);
      const hole = (c, hw, yy) => {
        const p = new THREE.Path();
        p.moveTo(c - hw, 0);
        p.lineTo(c + hw, 0);
        p.lineTo(c + hw, yy);
        p.absarc(c, yy, hw, 0, Math.PI, false);
        p.lineTo(c - hw, 0);
        sh.holes.push(p);
      };
      hole(0, hc, yc);
      hole(-cS, hs, ys);
      hole(cS, hs, ys);
      extrudeV(sh, pw + 1, G, 0, yF, 'blockStone');
      const D = [G(-gw, 0), G(gw, 0), G(gw, pw + 1), G(-gw, pw + 1)];
      flat('travRoof', D, yF + gh);
      for (const [a, b] of [
        [-gw, -cS - hs],
        [-cS + hs, -hc],
        [hc, cS - hs],
        [cS + hs, gw]
      ])
        solid([G(a, 0), G(b, 0), G(b, pw + 1), G(a, pw + 1)], yF, yF + gh);
      solid([G(-cS - hs, 0), G(-cS + hs, 0), G(-cS + hs, pw + 1), G(-cS - hs, pw + 1)], yF + ys + hs, yF + gh);
      solid([G(cS - hs, 0), G(cS + hs, 0), G(cS + hs, pw + 1), G(cS - hs, pw + 1)], yF + ys + hs, yF + gh);
      solid([G(-hc, 0), G(hc, 0), G(hc, pw + 1), G(-hc, pw + 1)], yF + yc + hc, yF + gh);
      tileF(gpt, 'bathFloor', vT - gw, vT + gw, U - pw - 1, U, yF);
      box('marble', G, -gw - 0.5, gw + 0.5, -0.5, pw + 1.5, yF + gh - 0.2, yF + gh + 0.7, 'travRoof');
      box('travR', G, -gw + 1, gw - 1, 0.6, pw + 0.4, yF + gh + 0.7, yF + gh + 4, 'travRoof');
      box('marble', G, -1.6, 1.6, 1.6, pw - 0.6, yF + gh + 4, yF + gh + 5.2, 'travRoof');
      statue(G, 0, (pw + 1) / 2, yF + gh + 5.2, big ? 1.3 : 1.0, 'bronzeP', { kind: 'victoria' });
    }

    /* --- the temple on its podium at the -u end, facing down the square (its front is toward -t) --- */
    const tS = big ? 13 : 9, // half its width
      tL = big ? 18 : 13, // half its length
      uT = sq.u0 + 1 + tL,
      Tp = (s, t) => pt(uT - t, vT + s);
    {
      const yP = yF + (big ? 5 : 4),
        yCt = yP + (big ? 12 : 9),
        cr = big ? 0.85 : 0.65,
        cw = big ? 4.2 : 3, // between columns
        S0 = 2.5 * cw, // the outer columns
        tf = -tL + 2, // the front row
        tb = tL - 2; // the back row
      solid(box('templeStone', Tp, -tS, tS, -tL, tL, yF, yP, 'travRoof'), yF, yP);
      box('marble', Tp, -tS - 0.5, tS + 0.5, -tL - 0.5, tL + 0.5, yP - 0.8, yP, 'travRoof');
      box('marble', Tp, -tS - 0.4, tS + 0.4, -tL - 0.4, tL + 0.4, yF, yF + 0.7, null);
      const n = Math.ceil((yP - yF) / 0.3),
        run2 = 0.42;
      for (let j = 0; j < n; j++) {
        const y1 = yF + ((j + 1) * (yP - yF)) / n,
          t0 = -tL - (n - j) * run2;
        solid(box('marble', Tp, -S0 - 1, S0 + 1, t0, t0 + run2 + 0.02, yF, y1, 'travRoof'), yF, y1);
      }
      for (const s of [-S0 - 1.5, S0 + 1.5])
        box('marble', Tp, s - 0.5, s + 0.5, -tL - n * run2, -tL, yF, yP - 0.6, 'travRoof');
      // columns: a porch two rows deep, then down both sides and across the back
      for (let c = 0; c < 6; c++) {
        column(Tp, -S0 + c * cw, tf, yP, yCt, cr);
        column(Tp, -S0 + c * cw, tf + cw, yP, yCt, cr);
        column(Tp, -S0 + c * cw, tb, yP, yCt, cr);
      }
      for (let t = tf + 2 * cw; t < tb - 0.5; t += cw) for (const s of [-S0, S0]) column(Tp, s, t, yP, yCt, cr);
      // the cella with its bronze door
      const sC = S0 - cw * 0.55,
        tC = tf + 2 * cw - 0.5;
      solid(box('travR', Tp, -sC, sC, tC, tb - cw * 0.5, yP, yCt, 'travRoof'), yP, yCt);
      bronzeDoor(Tp, -cw * 0.6, cw * 0.6, tC, yP, big ? 8 : 6, -1);
      // the entablature, the porch ceiling, the pediment with its gilded roof and group
      const sE = S0 + cr + 0.6,
        tE0 = tf - cr - 0.6,
        tE1 = tb + cr + 0.6,
        yE = yCt + (big ? 2 : 1.6);
      box('marble', Tp, -sE, sE, tE0, tE1, yCt, yE, null);
      under('bathCoffer', Tp, -sE, sE, tE0, tE1, yCt);
      pediment(Tp, -sE - 0.2, sE + 0.2, tE0 - 0.2, tE1 + 0.2, yE + 0.9, big ? 4.6 : 3.4, 'goldR');
    }

    /* --- the speakers' platform before the temple, bronze prows on its front, a stair at its back --- */
    {
      const ru = uT + tL + (big ? 14 : 11), // its back
        rl = big ? 9 : 7,
        rw = big ? 6 : 4.5,
        yR = yF + (big ? 2.6 : 2.2),
        nSt = Math.ceil((yR - yF) / 0.26);
      solid(box('templeStone', pt, ru, ru + rl, vT - rw, vT + rw, yF, yR, 'travRoof'), yF, yR);
      box('marble', pt, ru - 0.2, ru + rl + 0.2, vT - rw - 0.2, vT + rw + 0.2, yR - 0.4, yR, 'travRoof');
      box('marble', pt, ru + 0.2, ru + rl - 0.2, vT - rw + 0.1, vT - rw + 0.3, yR, yR + 1, null);
      box('marble', pt, ru + 0.2, ru + rl - 0.2, vT + rw - 0.3, vT + rw - 0.1, yR, yR + 1, null);
      box('marble', pt, ru + rl - 0.3, ru + rl - 0.1, vT - rw + 0.1, vT + rw - 0.1, yR, yR + 1, null);
      for (let k = 0; k < 4; k++) {
        const v = vT - rw + ((k + 0.5) * 2 * rw) / 4;
        box('bronzeP', pt, ru + rl, ru + rl + 1.1, v - 0.35, v + 0.35, yF + 0.9, yF + 1.6, 'bronzeR');
        box('bronzeP', pt, ru + rl + 1.1, ru + rl + 1.5, v - 0.15, v + 0.15, yF + 1.1, yF + 1.4, 'bronzeR');
      }
      for (let j = 0; j < nSt; j++) {
        const y1 = yF + ((j + 1) * (yR - yF)) / nSt,
          u0 = ru - (nSt - j) * 0.36;
        solid(box('marble', pt, u0, u0 + 0.38, vT - 2, vT + 2, yF, y1, 'travRoof'), yF, y1);
      }
    }

    /* --- the rider of solid light, on a pedestal in the square --- */
    {
      const uR = big ? 26 : 19,
        S5 = big ? 1.7 : 1.35,
        yS = yF + (big ? 2.6 : 2.2);
      solid(box('templeStone', pt, uR - 3, uR + 3, vT - 1.8, vT + 1.8, yF, yS, 'travRoof'), yF, yS);
      box('marble', pt, uR - 3.3, uR + 3.3, vT - 2.1, vT + 2.1, yF, yF + 0.5, 'travRoof');
      box('marble', pt, uR - 3.2, uR + 3.2, vT - 2, vT + 2, yS - 0.35, yS, 'travRoof');
      const Rp = (s, t) => pt(uR + s, vT + t); // faces -t: the street front
      statue(Rp, 0, 0, yS, S5, 'holoC', { kind: 'equestrian', wide: true });
      const rc = pt(uR, vT);
      placesGather(rc[0], rc[1], yF, 3.3); // crowd-places.js
    }

    /* --- the basilica --- */
    const Rv0 = vc - Rn, // the near column line (toward the square)
      Rv1 = vc + Rn,
      ui0 = -U + T; // inside of the -u end wall
    // floor; the outer walls: the arcaded front toward the square, the back and the two ends
    tileF(pt, 'bathFloor', ui0, U - T, Vb + T, V - T, yF);
    /* the porch on the middle of the back (street walk of 17 Dec 2026: the via triumphalis ended on this wall's blank
       back): three doorways into the back aisle, six columns, an entablature with the inscription and a line of light, a
       gable, steps down to the ground. pB turns the frame round so the porch's front is at -w, as on the Capitol */
    const pc = forumPorch(mk),
      pB = (u, w) => pt(-u, V - w),
      dw2 = big ? 1.8 : 1.5,
      dO = big ? 6 : 4.6,
      dh = big ? 6.2 : 5,
      pDoors = [
        [-dw2, dw2, dh],
        [-dO - dw2 * 0.75, -dO + dw2 * 0.75, dh - 1.2],
        [dO - dw2 * 0.75, dO + dw2 * 0.75, dh - 1.2]
      ];
    run(0, -U, U, V - h, yF, yA + 0.6, pDoors, 'bathWall', 'brickArch');
    {
      const yE = yA + 0.6, // the porch's columns stand as tall as the aisles' walls
        yT2 = yE + (big ? 2.2 : 1.8),
        cr = big ? 0.85 : 0.7;
      solid(box('blockStone', pB, -pc.w, pc.w, -pc.d, 0, yB, yF - 0.02, null), yB, yF - 0.02);
      tileF(pB, 'bathFloor', -pc.w, pc.w, -pc.d, 0, yF - 0.01);
      box('marble', pB, -pc.w - 0.2, pc.w + 0.2, -pc.d - 0.2, -pc.d + 0.3, yF - 0.3, yF, 'travRoof');
      steps(pB, -pc.w, pc.w, -pc.d, -1);
      for (let k = 0; k < 6; k++) column(pB, -pc.w + 1.2 + (k * (2 * pc.w - 2.4)) / 5, -pc.d + 1.3, yF, yE, cr);
      for (const u of [-pc.w + 1.2, pc.w - 1.2]) column(pB, u, -2, yF, yE, cr);
      // bronze frames round the doorways
      for (const [d0, d1, hd] of pDoors) {
        for (const e of [d0, d1]) box('bronzeP', pB, -e - 0.18, -e + 0.18, -0.25, 0.05, yF, yF + hd, null);
        box('goldR', pB, -d1 - 0.2, -d0 + 0.2, -0.3, 0.05, yF + hd, yF + hd + 0.25, null);
      }
      // the entablature: architrave, frieze with the inscription, cornice; a coffered soffit
      box('marble', pB, -pc.w, pc.w, -pc.d + 0.4, 0, yE, yE + 0.8, null);
      under('marble', pB, -pc.w, pc.w, -pc.d + 0.4, 0, yE);
      box('marble', pB, -pc.w - 0.1, pc.w + 0.1, -pc.d + 0.3, 0, yE + 0.8, yT2, null);
      decal(
        'in' + (((mk.x * 7 + mk.y * 3) | 0) % INSCR.length),
        pB,
        -pc.w + 2,
        pc.w - 2,
        -pc.d + 0.24,
        yE + 0.95,
        yT2 - 0.15,
        -1
      );
      neonQuad('neonT', pB(-pc.w + 1, -pc.d + 0.22), pB(pc.w - 1, -pc.d + 0.22), yE + 0.84, yE + 0.96);
      solid(R4f(pB, -pc.w, pc.w, -pc.d + 0.3, 0), yE, yT2);
      pediment(pB, -pc.w, pc.w, -pc.d + 0.3, 0, yT2 + 0.9, big ? 5 : 4, 'goldR');
      eagle(pB, 0, -pc.d + 0.3, yT2 + 0.9 + (big ? 4.6 : 3.6), big ? 1.8 : 1.4);
      const c0 = pB(0, -pc.d),
        c1 = pB(0, -pc.d - 1);
      placesDoor(c0[0], c0[1], yF, c1[0] - c0[0], c1[1] - c0[1], 2 * dw2, true); // crowd-places.js
    }
    run(1, Vb, V, -U + h, yF, yA + 0.6, null, 'brickArch', 'bathWall');
    run(1, Vb, V, U - h, yF, yA + 0.6, null, 'bathWall', 'brickArch');
    {
      // the front: two storeys of arches, open doorways below and windows above, from the square to the apse
      const sh = new THREE.Shape(),
        H = yA - yF,
        dw = cs - (big ? 1.6 : 1.4), // a doorway's width
        dS = big ? 4.2 : 3.4, // where its arch springs
        ww = big ? 3.2 : 2.6, // a window's width
        w0 = yL - yF + (big ? 1.6 : 1.3), // the windows' sills
        wS = H - (big ? 2.4 : 1.9),
        nB = Math.floor((uA - sq.u0) / cs),
        open = [];
      sh.moveTo(-U, 0);
      sh.lineTo(U, 0);
      sh.lineTo(U, H);
      sh.lineTo(-U, H);
      sh.lineTo(-U, 0);
      for (let k = 0; k < nB; k++) {
        const c = sq.u0 + (k + 0.5) * cs,
          p = new THREE.Path(),
          q = new THREE.Path();
        p.moveTo(c - dw / 2, 0);
        p.lineTo(c + dw / 2, 0);
        p.lineTo(c + dw / 2, dS);
        p.absarc(c, dS, dw / 2, 0, Math.PI, false);
        p.lineTo(c - dw / 2, 0);
        sh.holes.push(p);
        q.moveTo(c - ww / 2, w0);
        q.lineTo(c + ww / 2, w0);
        q.lineTo(c + ww / 2, wS - ww / 2);
        q.absarc(c, wS - ww / 2, ww / 2, 0, Math.PI, false);
        q.lineTo(c - ww / 2, w0);
        sh.holes.push(q);
        open.push([c - dw / 2, c + dw / 2]);
        forumPane(pt, Vb + h, yF, c, ww, w0, wS - ww / 2);
        FC.panes++;
      }
      extrudeV(sh, T, pt, Vb, yF, 'marble');
      flat('travRoof', R4(-U, U, Vb, Vb + T), yA);
      let s = -U;
      for (const [a, b] of open) {
        solid(R4(s, a, Vb, Vb + T), yF, yA);
        s = b;
      }
      solid(R4(s, U, Vb, Vb + T), yF, yA);
      solid(R4(-U, U, Vb, Vb + T), yF + dS + dw / 2, yA);
      // pilasters between the bays, a cornice between the storeys
      for (let k = 0; k <= nB; k++) {
        const c = sq.u0 + k * cs;
        box('marble', pt, c - 0.4, c + 0.4, Vb - 0.25, Vb, yF, yA, null);
      }
      box('marble', pt, sq.u0 - 0.4, sq.u0 + nB * cs + 0.4, Vb - 0.4, Vb, yL, yL + 0.5, 'travRoof');
      // the attic over the front, with the forum's inscription and the one band of light under it
      solid(box('marble', pt, -U, U, Vb - 0.3, Vb + T, yA, yA + (big ? 2.2 : 1.8), 'travRoof'), yA, yA + 2);
      decal(
        'in' + (((mk.x * 3 + mk.y * 7) | 0) % INSCR.length),
        pt,
        sq.u0 + 4,
        uA - 4,
        Vb - 0.32,
        yA + 0.4,
        yA + (big ? 2 : 1.6),
        -1
      );
      neonQuad('neonT', pt(sq.u0 + 2, Vb - 0.33), pt(uA - 2, Vb - 0.33), yA + 0.12, yA + 0.32);
    }
    // the aisles end at the apse: cross walls, and closed rooms in the corners beyond
    run(1, Vb + T, Rv0 - h, uA, yF, yA, null, 'bathWall', 'bathBrick');
    run(1, Rv1 + h, V - T, uA, yF, yA, null, 'bathWall', 'bathBrick');
    // the aisles' coffered ceilings and lean-to roofs, from the outer walls up to the clerestory
    const yRL = yA + (big ? 3.2 : 2.6);
    for (const [v0, v1, vo, vi] of [
      [Vb + T, Rv0 - h, Vb - 0.3, Rv0 - h],
      [Rv1 + h, V - T, V + 0.4, Rv1 + h]
    ]) {
      tileF(pt, 'bathCeil', ui0, uA - h, v0, v1, yA - 0.01, true);
      oquad(
        'R:tile',
        P3(pt(-U - 0.4, vo), yA + 0.5),
        P3(pt(uA, vo), yA + 0.5),
        P3(pt(uA, vi), yRL),
        P3(pt(-U - 0.4, vi), yRL),
        UP,
        [
          [-U, 0],
          [uA, 0],
          [uA, Math.abs(vi - vo)],
          [-U, Math.abs(vi - vo)]
        ]
      );
      for (const u of [-U - 0.4, uA])
        oquad(
          'W:bathBrick',
          P3(pt(u, vo), yA + 0.5),
          P3(pt(u, vi), yA + 0.5),
          P3(pt(u, vi), yRL),
          null,
          dirOf(pt, u < 0 ? -1 : 1, 0)
        );
    }
    // the roof over the corner rooms, round the apse
    {
      const N = 12,
        du = U - uA,
        dv = Rn + h,
        hit = t => {
          const c = Math.cos(t),
            s = Math.sin(t),
            k = Math.min(c > 1e-6 ? du / c : 1e9, Math.abs(s) > 1e-6 ? dv / Math.abs(s) : 1e9);
          return [c * k, s * k];
        };
      for (let j = 0; j < N; j++) {
        const t0 = -Math.PI / 2 + (j / N) * Math.PI,
          t1 = -Math.PI / 2 + ((j + 1) / N) * Math.PI,
          A = [Math.cos(t0) * (Rn + T), Math.sin(t0) * (Rn + T)],
          B2 = [Math.cos(t1) * (Rn + T), Math.sin(t1) * (Rn + T)],
          H0 = hit(t0),
          H1 = hit(t1);
        flat(
          'travRoof',
          [A, B2, H1, H0].map(q => pt(uA + q[0], vc + q[1])),
          yA + 0.6
        );
      }
      flat('travRoof', R4(uA, U, Vb, Rv0 - h), yA + 0.6);
      flat('travRoof', R4(uA, U, Rv1 + h, V), yA + 0.6);
    }
    // the nave: two rows of columns under an architrave, lamps on them, the clerestory walls above
    {
      const cr = big ? 0.7 : 0.55,
        yAr = yA - (big ? 1.4 : 1.1),
        cols = [];
      for (let c = sq.u0; c < uA - 1; c += cs) if (c > ui0 + 2) cols.push(c);
      for (const vl of [Rv0, Rv1]) {
        const sv = vl < vc ? 1 : -1; // toward the nave
        for (const c of cols) {
          column(pt, c, vl, yF, yAr, cr);
          box('bronzeP', pt, c - 0.08, c + 0.08, vl + sv * cr, vl + sv * (cr + 0.5), yF + 4, yF + 4.12, null);
          box(
            'megaLamp',
            pt,
            c - 0.2,
            c + 0.2,
            vl + sv * (cr + 0.3) - 0.2,
            vl + sv * (cr + 0.3) + 0.2,
            yF + 3.5,
            yF + 4,
            null
          );
        }
        box('marble', pt, ui0, uA, vl - 0.6, vl + 0.6, yAr, yA, null);
        // the clerestory: one arched window over each bay, above the aisle roof
        const sh = new THREE.Shape(),
          H = yC - yA,
          ww = big ? 2.6 : 2.0,
          wS = H - (big ? 2.8 : 2.2) - ww / 2,
          w0 = yRL - yA + 0.8;
        sh.moveTo(ui0, 0);
        sh.lineTo(uA, 0);
        sh.lineTo(uA, H);
        sh.lineTo(ui0, H);
        sh.lineTo(ui0, 0);
        for (let k = 0; k + 1 < cols.length; k++) {
          const c = (cols[k] + cols[k + 1]) / 2,
            p = new THREE.Path();
          p.moveTo(c - ww / 2, w0);
          p.lineTo(c + ww / 2, w0);
          p.lineTo(c + ww / 2, wS);
          p.absarc(c, wS, ww / 2, 0, Math.PI, false);
          p.lineTo(c - ww / 2, w0);
          sh.holes.push(p);
          forumPane(pt, vl, yA, c, ww, w0, wS);
          FC.panes++;
        }
        extrudeV(sh, T, pt, vl - h, yA, 'marble');
        solid(R4(ui0, uA, vl - h, vl + h), yA, yC);
      }
      // the coffered ceiling under timber beams, one over each column pair; the tiled roof; the gable at the -u end
      tileF(pt, 'bathCeil', ui0, uA, Rv0 + h, Rv1 - h, yC - 0.01, true);
      for (const c of cols) box('timberB', pt, c - 0.3, c + 0.3, Rv0 + h, Rv1 - h, yC - 0.7, yC, null);
      const rise = big ? 5 : 4,
        yRr = yC + rise;
      for (const ve of [Rv0 - h - 0.8, Rv1 + h + 0.8])
        oquad(
          'R:tile',
          P3(pt(-U - 0.4, ve), yC),
          P3(pt(uA + 0.4, ve), yC),
          P3(pt(uA + 0.4, vc), yRr),
          P3(pt(-U - 0.4, vc), yRr),
          UP,
          [
            [-U, 0],
            [uA, 0],
            [uA, Rn + 1.6],
            [-U, Rn + 1.6]
          ]
        );
      box('bathBrick', pt, -U, -U + T, Rv0 - h, Rv1 + h, yA + 0.6, yC, 'travRoof');
      solid(R4(-U, -U + T, Rv0 - h, Rv1 + h), yA, yC);
      for (const u of [-U, -U + T, uA - h, uA + h])
        oquad(
          'W:bathBrick',
          P3(pt(u, Rv0 - h), yC),
          P3(pt(u, Rv1 + h), yC),
          P3(pt(u, vc), yRr),
          null,
          dirOf(pt, u < 0 ? -1 : 1, 0)
        );
    }
    // the apse: a raised floor, a curved wall, the coffered half-dome; the wall above its arch carries the nave's end
    {
      const N = 12,
        A = (t, r) => pt(uA + Math.cos(t) * r, vc + Math.sin(t) * r),
        ang = j => -Math.PI / 2 + (j / N) * Math.PI,
        yD = yF + 0.45,
        dais = [];
      for (let j = 0; j <= N; j++) dais.push(A(ang(j), Rn));
      solid(dais, yF, yD);
      flat('bathFloor', dais, yD);
      for (let j = 0; j < N; j++) {
        const t0 = ang(j),
          t1 = ang(j + 1);
        wall('bathWall', A(t0, Rn), A(t1, Rn), yF, yA, yF);
        wall('bathBrick', A(t0, Rn + T), A(t1, Rn + T), yF, yA + 0.6, yF);
        flat('travRoof', [A(t0, Rn), A(t1, Rn), A(t1, Rn + T), A(t0, Rn + T)], yA + 0.6);
        solid([A(t0, Rn), A(t1, Rn), A(t1, Rn + T), A(t0, Rn + T)], yF, yA + 0.6);
      }
      wall('marble', pt(uA - 0.02, vc - Rn), pt(uA - 0.02, vc + Rn), yF, yD, yF);
      // the half-dome: coffers inside, tiles outside
      const K = 6,
        dRing = (i, r0) =>
          Array.from({ length: N + 1 }, (_, j) => {
            const a = (i / K) * (Math.PI / 2),
              r = r0 * Math.cos(a),
              q = A(ang(j), r);
            return [q[0], yA + r0 * Math.sin(a), q[1]];
          });
      for (const [r0, key, inward] of [
        [Rn, 'W:bathCoffer', true],
        [Rn + T, 'R:tile', false]
      ])
        for (let i = 0; i < K; i++) {
          const a = dRing(i, r0),
            b = dRing(i + 1, r0);
          for (let j = 0; j < N; j++) {
            const c = [(a[j][0] + b[j + 1][0]) / 2, (a[j][1] + b[j + 1][1]) / 2, (a[j][2] + b[j + 1][2]) / 2],
              o = pt(uA, vc),
              out = [c[0] - o[0], c[1] - yA, c[2] - o[1]];
            oquad(key, a[j], a[j + 1], b[j + 1], b[j], inward ? out.map(x => -x) : out, [
              [j, i],
              [j + 1, i],
              [j + 1, i + 1],
              [j, i + 1]
            ]);
          }
        }
      // the wall over the apse's arch, up to the nave's ceiling
      const X = (s, t) => pt(uA + t, vc - s),
        sh = new THREE.Shape(),
        H = yC - yA,
        hp = new THREE.Path();
      sh.moveTo(-Rn - h, 0);
      sh.lineTo(Rn + h, 0);
      sh.lineTo(Rn + h, H);
      sh.lineTo(-Rn - h, H);
      sh.lineTo(-Rn - h, 0);
      hp.moveTo(-Rn + 0.05, 0);
      hp.lineTo(Rn - 0.05, 0);
      hp.absarc(0, 0, Rn - 0.05, 0, Math.PI, false);
      sh.holes.push(hp);
      extrudeV(sh, T, X, -h, yA, 'marble');
      // the figure of solid light on its pedestal, looking down the nave
      const uS = uA + Rn * 0.42,
        yS = yD + (big ? 1.6 : 1.3),
        Sp = (s, t) => pt(uS + t, vc - s); // faces -t: toward -u, down the nave
      solid(box('marble', pt, uS - 1.6, uS + 1.6, vc - 1.6, vc + 1.6, yD, yS, 'travRoof'), yD, yS);
      statue(Sp, 0, 0, yS, big ? 2.2 : 1.7, 'holoC', { kind: 'augustus' });
    }
    // people in the basilica, the colonnades and on their upper floor (crowd-interiors.js)
    lifeForum({ pt, big, U, V, T, pw, Vb, sq, vT, gw, yF, yL, yA, Rn, vc, uA, cs, ui0, SR, Lw, bw, nF, rz });
    placesForum({ pt, sq, U, V, yF }); // the crowd's lanes across the square and out to the street (crowd-places.js)
  };
