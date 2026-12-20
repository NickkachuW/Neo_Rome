  /* The courtyard of a block of lots: a paved walk behind a colonnade, a garden inside it, a fountain in the middle.
     Only where the court is a real room (at least 8 m across) and no inner ring was built into it; level ground only. */
  const peristyle = (b, pole, o) => {
    const rC = pole.r - o.depth;
    if (GROUND_OVR !== null || rC < 4 || rC > 16.5) return;
    const F = polyField(b.outer),
      bad = q =>
        !M.open[clamp((q[1] / ZC) | 0, 0, ZN - 1) * ZN + clamp((q[0] / ZC) | 0, 0, ZN - 1)] ||
        b.holes.some(h => pointInPoly(q[0], q[1], h)) ||
        keptOff(q[0], q[1]) ||
        (o.avoid || []).some(r => pointInPoly(q[0], q[1], r));
    for (const raw of fieldLoops(F, o.depth + 1.3, 40)) {
      const loop = simplifyClosed(raw, 0.9),
        m = loop.length;
      if (m < 3 || loop.some(bad)) continue;
      let lo = Infinity,
        hi = -Infinity,
        cx = 0,
        cy = 0;
      for (const q of loop) {
        const h = hAt(q[0], q[1]);
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
        cx += q[0] / m;
        cy += q[1] / m;
      }
      if (hi - lo > 1.2 || lo < SHORE + 0.4 || !pointInPoly(cx, cy, loop)) continue;
      if (W3.cornerLog) W3.cornerLog.push(['court', Math.round(cx), Math.round(cy), Math.round(hi)]);
      const y = hi + 0.07,
        yE = y + 3.5,
        I = (u, v) => [u, v];
      // the paving, as a fan round the middle (the court may bend)
      for (let j = 0; j < m; j++) flat('travRoof', [[cx, cy], loop[j], loop[(j + 1) % m]], y);
      for (let j = 0; j < m; j++) {
        const P = loop[j],
          Q = loop[(j + 1) % m],
          len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
        if (len < 2.4) continue;
        const nc = Math.max(1, Math.round(len / 3.3));
        for (let k = 0; k < nc; k++)
          column(I, P[0] + ((Q[0] - P[0]) * k) / nc, P[1] + ((Q[1] - P[1]) * k) / nc, y, yE, 0.24);
        wall('marble', P, Q, yE, yE + 0.55, 0);
        wall('marble', Q, P, yE, yE + 0.55, 0);
        const tx = ((Q[0] - P[0]) / len) * 0.3,
          ty = ((Q[1] - P[1]) / len) * 0.3,
          B4 = [
            [P[0] - ty, P[1] + tx],
            [Q[0] - ty, Q[1] + tx],
            [Q[0] + ty, Q[1] - tx],
            [P[0] + ty, P[1] - tx]
          ];
        flat('travRoof', B4, yE + 0.55);
      }
      // the garden: the same outline drawn in towards the middle, a hedge round it
      const k = clamp(1 - 2.8 / Math.max(3, rC - 1.3), 0.25, 0.8),
        gard = loop.map(q => [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]);
      for (let j = 0; j < m; j++) {
        const P = gard[j],
          Q = gard[(j + 1) % m];
        flat('garden', [[cx, cy], P, Q], y + 0.05);
        wall('hedge', P, Q, y, y + 0.7, y);
        wall('hedge', Q, P, y, y + 0.7, y);
      }
      if (rC > 5.5) {
        const rf = clamp(rC * 0.22, 1.2, 2.6);
        loft([ring(I, cx, cy, rf, 18, y), ring(I, cx, cy, rf, 18, y + 0.65)], 'marble', 'travRoof', y, true);
        flat(
          'waterR',
          ring(I, cx, cy, rf - 0.25, 18, 0).map(q => [q[0], q[2]]),
          y + 0.55
        );
        box('marble', I, cx - 0.4, cx + 0.4, cy - 0.4, cy + 0.4, y + 0.5, y + 2.2, 'travRoof');
        box('bronzeP', I, cx - 0.25, cx + 0.25, cy - 0.25, cy + 0.25, y + 2.2, y + 3.3, 'bronzeR');
        solid(
          ring(I, cx, cy, rf, 8, 0).map(q => [q[0], q[2]]),
          y - 1,
          y + 0.65
        );
      }
    }
  };
  const romeBlock = (b, yF, y0, pole) => {
    const age = AGE_OVR !== null ? AGE_OVR : ageAt(pole.x, pole.y),
      rb = 2 + Math.round(3 * age),
      // a market block the metro viaduct flies over is built as old lots, which keep off its strip (05-bound-keep.js);
      // the bazaar's roof domes would stand through the deck
      t = b.type === ZT.MARKET && metroOverBlock(b.outer) ? ZT.OLD : b.type;
    LIGHT.z = t; // the light rule: neon, cables and signs by shade (04-world/light-rule.js)
    // the block's district, for the window lights by floor (00-core/districts.js); each lot sets its own floor
    NG.d = blockDistrict(b.outer, pole);
    NG.y0 = null;
    NG.seed = hash2(pole.x * 0.53, pole.y * 0.29);
    if (W3.towerLog) {
      W3.logT = t;
      W3.logB = (W3.logB || 0) + 1; // which block, for W3.towerLog and W3.lotLog
    }
    /* Lots follow the paint (floorsAt / floorsUnder, blocks.js): each lot and tower takes the floors painted under it,
       the block's own floors where there are none (and inside the megastructure, whose blocks are not painted). */
    const live = GROUND_OVR === null,
      pAt = (x, z, r) => (live && floorsAt(x, z, t, r)) || b.floors,
      pUnder = poly => (live && floorsUnder(poly, t)) || b.floors,
      bf = Object.assign({}, b, { fl: pAt });
    let per = 0;
    for (let i = 0; i < b.outer.length; i++) {
      const q = b.outer[i],
        r2 = b.outer[(i + 1) % b.outer.length];
      per += Math.hypot(r2[0] - q[0], r2[1] - q[1]);
    }
    /* How deep the lots go. What is left in the middle after two lots of the usual depth decides it: under 8 m is no
       courtyard at all, so the lots grow until they meet (with a light well above the base once they are deep); from
       8 m there is a courtyard, which gets a peristyle garden; past about 30 m infill() builds an inner ring. */
    const meets = Dn => 2 * pole.r - 2 * Dn < 8,
      lotDepth = Dn => (meets(Dn) ? Math.min(Dn + 4, pole.r - 0.3) : Dn);
    const plain = (fl, key, roof) => {
      if (metroOverBlock(b.outer)) return; // one solid over the whole block would stand in the metro viaduct's way
      const yTop = yF + 4.8 + (fl - 1) * 3.3;
      addSolid(b.outer, b.holes, y0, yTop, key, roof, yF);
      edgeDoors(b.outer, yF, 8, 2.2, 3.3, 'arcDoor', 0);
      if (roof === 'garden') roofKitPoly(b.outer, yTop, b.seed);
    };
    if (t === ZT.PLAZA) return pavedSquare(b, pole); // 78-paved-squares.js
    if (t === ZT.PARK) {
      /* a formal garden: gravel walks on a grid, box-hedged parterres, cypresses where the walks cross, a fountain or a tholos in the middle.
         Gardens on a river bank, very small or very large ones stay as they are. */
      const area = Math.abs(polyArea(b.outer));
      if (area < 1800 || area > 90000 || pole.r < 12 || b.outer.some(q => hAt(q[0], q[1]) < SHORE + 1.2)) return;
      const ang = longestEdgeAngle(b.outer),
        G = frame(pole.x, pole.y, ang),
        cell = 16,
        half = Math.ceil(Math.sqrt(area) / cell) + 2;
      const inside = q =>
        pointInPoly(q[0], q[1], b.outer) &&
        distToPoly(q[0], q[1], b.outer) > 2.5 &&
        !b.holes.some(h => pointInPoly(q[0], q[1], h)) &&
        M.open[Math.min(ZN - 1, (q[1] / ZC) | 0) * ZN + Math.min(ZN - 1, (q[0] / ZC) | 0)];
      const cyp = new Set(),
        mark = q => {
          for (let dz = -8; dz <= 8; dz += 2)
            for (let dx = -8; dx <= 8; dx += 2) {
              const x = q[0] + dx,
                z = q[1] + dz;
              if (x > 0 && z > 0 && x < WORLD && z < WORLD) W3.formal[((z / ZC) | 0) * ZN + ((x / ZC) | 0)] = 1;
            }
        };
      let cells = 0;
      for (let i = -half; i <= half; i++)
        for (let j = -half; j <= half; j++) {
          const u0 = i * cell - cell / 2,
            v0 = j * cell - cell / 2,
            C = [G(u0, v0), G(u0 + cell, v0), G(u0 + cell, v0 + cell), G(u0, v0 + cell)];
          if (!C.every(inside) || Math.hypot(u0 + cell / 2, v0 + cell / 2) < 9) continue;
          cells++;
          const c = G(u0 + cell / 2, v0 + cell / 2),
            y = hAt(c[0], c[1]);
          mark(c);
          flat('gravel', C, y + 0.04);
          const a = 2.2,
            P = (u, v) => G(u, v),
            u1 = u0 + cell,
            v1 = v0 + cell;
          for (const [ua, ub, va, vb] of [
            [u0 + a, u1 - a, v0 + a, v0 + a + 0.7],
            [u0 + a, u1 - a, v1 - a - 0.7, v1 - a],
            [u0 + a, u0 + a + 0.7, v0 + a, v1 - a],
            [u1 - a - 0.7, u1 - a, v0 + a, v1 - a]
          ])
            box('hedge', P, ua, ub, va, vb, y, y + 0.85, 'hedgeTop');
          flat(
            'garden',
            [
              P(u0 + a + 0.7, v0 + a + 0.7),
              P(u1 - a - 0.7, v0 + a + 0.7),
              P(u1 - a - 0.7, v1 - a - 0.7),
              P(u0 + a + 0.7, v1 - a - 0.7)
            ],
            y + 0.08
          );
          if ((i + j) % 2 === 0)
            box(
              'pot',
              P,
              u0 + cell / 2 - 0.6,
              u0 + cell / 2 + 0.6,
              v0 + cell / 2 - 0.6,
              v0 + cell / 2 + 0.6,
              y,
              y + 0.7,
              hash2(i, j) > 0.5 ? 'flowerR' : 'flowerW'
            );
          for (const [cu, cv] of [
            [u0, v0],
            [u1, v0],
            [u1, v1],
            [u0, v1]
          ])
            cyp.add(cu + ',' + cv);
        }
      if (cells < 3) return;
      for (const key of cyp) {
        const [cu, cv] = key.split(',').map(Number),
          q = G(cu, cv);
        if (!inside(q) || Math.hypot(cu, cv) < 9) continue;
        const y = hAt(q[0], q[1]),
          R = (r, yy) => ring(G, cu, cv, r, 7, yy);
        loft(
          [R(0.85, y + 1.2), R(0.95, y + 3.2), R(0.6, y + 6.2), R(0.05, y + 8.4)],
          'hedge',
          'hedgeTop',
          y + 1.2,
          true
        );
        box('bronzeP', G, cu - 0.15, cu + 0.15, cv - 0.15, cv + 0.15, y, y + 1.2, null);
      }
      const y0g = hAt(pole.x, pole.y);
      mark([pole.x, pole.y]);
      flat('gravel', [G(-9, -9), G(9, -9), G(9, 9), G(-9, 9)], y0g + 0.04);
      if (pole.r > 28 && cells > 10) tholos(G, 0, 0, 5.2, y0g);
      else {
        loft([ring(G, 0, 0, 5, 20, y0g), ring(G, 0, 0, 5, 20, y0g + 0.7)], 'marble', 'travRoof', y0g, true);
        flat(
          'waterR',
          ring(G, 0, 0, 4.6, 20, 0).map(q => [q[0], q[2]]),
          y0g + 0.72
        );
        box('marble', G, -0.6, 0.6, -0.6, 0.6, y0g + 0.7, y0g + 3.4, 'travRoof');
        box('bronzeP', G, -0.35, 0.35, -0.35, 0.35, y0g + 3.4, y0g + 5, 'bronzeR');
      }
      return;
    }
    if (t === ZT.WORKS) {
      worksBlock(b, yF, y0, pole, lotDepth); // the Works shade (37-works.js): warehouses at 1-2 floors, workshops at 3-5
      return;
    }
    if (t === ZT.HOUSES) {
      /* the villa quarter (32-villa.js): walled estates at 1-2 floors, portico villas and small palazzi at 3-4,
         garden-house palazzi at 5-7 */
      const vb = villaBand(b.floors),
        vo = {
          depth: lotDepth(vb === 0 ? 20 : 16),
          well: 0,
          lotW: (vb === 0 ? 17 : vb === 1 ? 15 : 17) + 6 * b.seed,
          FH: 3.3,
          GF: vb === 0 ? 3.6 : 4.8,
          step: 3.5,
          rome: 'villa',
          romeBase: 2,
          gaps: pole.r > 30
        };
      vo.avoid = b.holes;
      if (
        pole.r >= 7 &&
        frontLots({ outer: b.outer, holes: [], floors: b.floors, seed: b.seed, fl: pAt }, yF, y0, vo)
      ) {
        infill(bf, pole, vo);
        peristyle(b, pole, vo);
        return;
      }
      addSolid(b.outer, b.holes, y0, yF + b.floors * 3.3 + 0.6, 'vOchU', 'cotto', yF);
      return;
    }
    if (t === ZT.MARKET) return marketBlock(b, yF, y0, pole); // the domed bazaar (64-market.js)
    /* ---- PLACEHOLDERS: Market quarter and Works ----
       Low plain brick blocks of the painted height until their real builders arrive (zoning plan, items 8 and 10).
       Replace this one branch to build them properly. */
    if (t === ZT.MARKET || t === ZT.WORKS) {
      plain(b.floors, 'brickR', t === ZT.MARKET ? 'tile' : 'grey');
      return;
    }
    if (t === ZT.SETBACK || t === ZT.OLD) {
      autoShrine(b); // item 40, 75-street-details.js
      // Stepped insulae from 15 floors: the terraced hill (38-stepped-hill.js); where a block cannot hold it, today's
      // stepped lots, but no taller than 14 floors (they turn into slabs above that)
      if (t === ZT.SETBACK && b.floors >= 15 && steppedHill(b, yF, y0, pole, rb)) return;
      const kind = t === ZT.SETBACK ? 'step' : 'stack',
        fl = kind === 'step' ? Math.min(b.floors, 14) : b.floors;
      const o = {
        depth: lotDepth(kind === 'step' ? 18 : 14),
        well: kind === 'step' && meets(18) ? 3 : 0,
        lotW: kind === 'step' ? 13 + 6 * b.seed : 11,
        FH: 3.3,
        GF: 4.8,
        step: 3.5,
        rome: kind,
        romeBase: rb,
        gaps: pole.r > 32
      };
      o.avoid = b.holes;
      const flAt = kind === 'step' ? (x, z, r) => Math.min(pAt(x, z, r), 14) : pAt; // tall stepped blocks are the hill's job
      if (pole.r >= 8 && frontLots({ outer: b.outer, holes: [], floors: fl, seed: b.seed, fl: flAt }, yF, y0, o)) {
        infill(Object.assign({}, bf, { floors: fl, fl: flAt }), pole, o);
        peristyle(b, pole, o);
        return;
      }
      plain(
        Math.min(fl, rb + 4),
        kind === 'step' ? 'brickR' : pick(['brickArch', 'ochreArch', 'travArch'], b.seed),
        'garden'
      );
      return;
    }
    if (t === ZT.SKY) {
      // stepped insulae along the streets; on every wide frontage a skyline tower. Past 36 floors (on any size of map,
      // item 16) the towers take broad deep plots, fewer to a block, and may stand up to nine times their plot's short
      // side, up to about 420 m: the tallest only on the largest plots, so no needles.
      const ST = HEIGHT_CAP === null && b.floors > 36,
        out = [],
        o = {
          depth: ST ? Math.min(34, pole.r - 2) : lotDepth(18),
          well: !ST && meets(18) ? 3 : 0,
          lotW: ST ? 30 + 6 * b.seed : 14 + 4 * b.seed,
          FH: 3.3,
          GF: 4.8,
          step: 3.5,
          rome: 'step',
          formal: true,
          romeBase: rb,
          gaps: pole.r > 32,
          out,
          skyline: true,
          tower: {
            n: clamp(Math.round(per / (ST ? 170 : 95)), 1, ST ? 4 : 6),
            floors: b.floors,
            fl: pUnder,
            supertall: ST
          }
        };
      const bw = {
        outer: b.outer,
        holes: [],
        floors: 8 + Math.round(4 * age),
        seed: b.seed
      };
      o.avoid = b.holes.slice();
      if (pole.r >= 8 && frontLots(bw, yF, y0, o)) {
        infill(
          bw,
          pole,
          Object.assign({}, o, {
            tower: null,
            out: null,
            skyline: false,
            avoid: out.concat(b.holes)
          })
        );
        peristyle(b, pole, Object.assign({}, o, { avoid: out.concat(b.holes) }));
        return;
      }
      plain(12, 'travArch', 'garden');
      return;
    }
    if (t === ZT.TOWERS) {
      // stepped insulae along the street, temple-corporations on the widest plots. The street wall rises with the
      // painted floors: about 8 floors at 15, 12 at 48 and 16 at 90, older ground a floor or two higher (item 11).
      const wallF = f => clamp(Math.round(7 + 2 * age + (8 * (f - 15)) / 75), 6, 18),
        Fw = wallF(b.floors),
        nT = clamp(Math.round(per / 150), 1, 4),
        peak = b.floors,
        pB = 0.35;
      const out = [],
        o = {
          depth: lotDepth(18),
          well: meets(18) ? 3 : 0,
          lotW: 14 + 4 * b.seed,
          FH: 3.3,
          GF: 4.8,
          step: 3.5,
          rome: 'step',
          formal: true,
          romeBase: rb,
          gaps: pole.r > 32,
          out,
          guild: true, // every temple tower here belongs to a guild (item 65, 51-guilds.js)
          tower: nT ? { n: nT, floors: peak, fl: pUnder, pB } : null
        };
      const bw = { outer: b.outer, holes: [], floors: Fw, seed: b.seed, fl: (x, z) => wallF(pAt(x, z)) };
      o.avoid = b.holes.slice();
      if (pole.r >= 8 && frontLots(bw, yF, y0, o)) {
        infill(
          bw,
          pole,
          Object.assign({}, o, {
            tower: null,
            out: null,
            avoid: out.concat(b.holes)
          })
        );
        peristyle(b, pole, Object.assign({}, o, { avoid: out.concat(b.holes) }));
        return;
      }
      plain(Math.min(Fw, rb + 4), 'brickR', 'garden');
      return;
    }
    if (t === ZT.ACADEMY) {
      // the academy plaza (academies, libraries, law courts): giant-order towers standing free on travertine paving
      let x0 = Infinity,
        x1 = -Infinity,
        z0 = Infinity,
        z1 = -Infinity;
      for (const q of b.outer) {
        if (q[0] < x0) x0 = q[0];
        if (q[0] > x1) x1 = q[0];
        if (q[1] < z0) z0 = q[1];
        if (q[1] > z1) z1 = q[1];
      }
      const cands = [];
      for (let y = z0 + 4; y < z1; y += 8)
        for (let x = x0 + 4; x < x1; x += 8) {
          if (!pointInPoly(x, y, b.outer)) continue;
          let r = distToPoly(x, y, b.outer) - 4,
            ok = true;
          for (const h of b.holes) {
            if (pointInPoly(x, y, h)) {
              ok = false;
              break;
            }
            r = Math.min(r, distToPoly(x, y, h));
          }
          if (ok && r >= 14) cands.push({ x, y, r });
        }
      cands.sort((p, q) => q.r - p.r);
      const chosen = [];
      for (const c of cands) {
        c.size = Math.min(c.r * 0.72, 16 + 8 * hash2(c.x * 1.9, c.y * 2.3));
        if (chosen.every(o => Math.hypot(c.x - o.x, c.y - o.y) > (o.size + c.size) * 1.5 + 18)) chosen.push(c);
        if (chosen.length >= 4) break;
      }
      const ang = longestEdgeAngle(b.outer);
      chosen.forEach((c, i) => {
        const a = c.size * 0.85,
          bb = c.size * 1.15,
          gy = hAt(c.x, c.y),
          hh = hash2(c.x * 1.3 + 5, c.y * 2.9),
          H = clamp(
            pAt(c.x, c.y, c.size) * 3.6 * (i ? TOWER_VAR0 + (1 - TOWER_VAR0) * hh : 1),
            45,
            2 * Math.min(a, bb) * 7.5
          );
        if (W3.towerLog) W3.towerLog.push([t, Math.round(H), Math.round(2 * a), Math.round(2 * bb), W3.logB]);
        templeTower(
          hh > 0.82 ? 'A' : 'B',
          frame(c.x, c.y, ang),
          -a,
          a,
          -bb,
          bb,
          gy,
          gy - 1.5,
          H,
          hash2(c.x * 3.1, c.y * 7.7),
          hash2(c.y * 1.7, c.x * 5.3)
        );
      });
      academyGround(b, pole, chosen, ang); // 79-academy-ground.js
    }
  };

  for (const b of blocks) {
    let gmin = Infinity,
      gs = 0;
    for (const q of b.outer) {
      const h = hAt(q[0], q[1]);
      if (h < gmin) gmin = h;
      gs += h;
    }
    const yF = gs / b.outer.length,
      y0 = gmin - 2,
      pole = polePoint(b.outer, b.holes),
      sd = b.seed;
    if (ROME) {
      romeBlock(b, yF, y0, pole);
      continue;
    }
    if (b.type === ZT.OLD) {
      const oo = {
        depth: Math.min(9, pole.r - 2),
        lotW: 9,
        FH: 3.2,
        GF: 3.4,
        step: 3,
        old: true,
        gaps: pole.r > 21
      };
      if (!b.holes.length && pole.r >= 6.5 && frontLots(b, yF, y0, oo)) {
        infill(b, pole, oo);
        continue;
      }
      addSolid(b.outer, b.holes, y0, yF + b.floors * 3.2 + 0.6, 'timber', 'glazed', yF);
      continue;
    }
    if (b.type === ZT.HOUSES) {
      const ho = {
        depth: Math.min(10, pole.r - 2),
        lotW: 7,
        FH: 3.1,
        GF: 3.1,
        step: 3,
        houses: true,
        gaps: pole.r > 28
      };
      if (!b.holes.length && pole.r >= 7 && frontLots(b, yF, y0, ho)) {
        infill(b, pole, ho);
        continue;
      }
      let holes = b.holes;
      if (pole.r > 15 && !holes.length) {
        const inner = insetOrShrink(b.outer, pole, 10);
        if (inner) holes = [inner];
      }
      addSolid(b.outer, holes, y0, yF + b.floors * 3.1 + 0.6, sd > 0.5 ? 'house' : 'housePale', 'tile', yF);
      edgeDoors(b.outer, yF, 6, 1.15, 2.35, 'door', 0);
    } else if (b.type === ZT.SETBACK) {
      const F = b.floors;
      const so = {
        depth: Math.min(15, pole.r - 2),
        lotW: 9 + Math.min(F, 12) * 1.1,
        FH: 3.3,
        GF: 3.6,
        step: 3.2,
        gaps: pole.r > 31
      };
      if (!b.holes.length && pole.r >= 8 && frontLots(b, yF, y0, so)) {
        infill(b, pole, so);
        continue;
      }
      const FH = 3.3,
        wallKey = pick(['stone', 'plaster', 'brick', 'sand'], sd),
        roof = sd > 0.6 ? 'light' : 'grey';
      let holes = b.holes;
      if (pole.r > 24 && !holes.length) {
        const court = insetOrShrink(b.outer, pole, 15);
        if (court) holes = [court];
      }
      const f1 = F <= 4 ? F : Math.max(3, Math.round(F * 0.6)),
        f2 = F <= 4 ? F : F >= 8 ? Math.round(F * 0.85) : F,
        tiers = [
          [0, f1],
          [f1, f2],
          [f2, F]
        ];
      let poly = b.outer;
      tiers.forEach((tr, k) => {
        if (tr[1] <= tr[0]) return;
        if (k > 0) {
          const tp = insetOrShrink(b.outer, pole, 3.2 * k);
          if (tp && holes.every(h => h.every(q => pointInPoly(q[0], q[1], tp)))) poly = tp;
        }
        addSolid(
          poly,
          holes,
          k === 0 ? y0 : yF + tr[0] * FH,
          yF + tr[1] * FH + (tr[1] === F ? 0.8 : 0),
          k === 0 ? wallKey : 'pale',
          roof,
          yF
        );
      });
      edgeDoors(b.outer, yF, 8, 2.6, 3.0, 'entrance', 0.9);
    } else {
      // Skyscrapers: shops along the street where the block is deep enough, towers on the ground behind them.
      // Plaza towers: no street buildings at all; fewer, broader towers standing free on open paving.
      const FH = 3.8,
        deck = b.type === ZT.ACADEMY,
        slender = deck ? 4.6 : 7.5;
      const glass = deck
        ? ['glassA', 'glassB', 'slab', 'glassA', 'ribs', 'stoneGrid', 'glassC', 'bronze', 'slab', 'glassB']
        : [
            'glassA',
            'glassB',
            'glassC',
            'slab',
            'goldGlass',
            'greenGlass',
            'bronze',
            'stoneGrid',
            'masonry',
            'ribs',
            'stoneGrid',
            'goldGlass'
          ];
      if (pole.r < 9) {
        if (deck) continue;
        addSolid(b.outer, b.holes, y0, yF + Math.min(b.floors * FH * 0.7, 2 * pole.r * 6), pick(glass, sd), 'dark', yF);
        edgeDoors(b.outer, yF, 8, 3.2, 3.6, 'entrance', 1.2);
        continue;
      }
      if (!deck && !b.holes.length && pole.r >= 11) {
        // street buildings all round; towers take the widest plots, corners first; a tower in the court only where the block is very deep
        let per = 0;
        for (let i = 0; i < b.outer.length; i++) {
          const q = b.outer[i],
            r2 = b.outer[(i + 1) % b.outer.length];
          per += Math.hypot(r2[0] - q[0], r2[1] - q[1]);
        }
        const out = [],
          sdT = hash2(b.seed * 31, 7);
        if (
          frontLots({ outer: b.outer, holes: [], floors: 5, seed: b.seed }, yF, y0, {
            depth: Math.min(12, pole.r - 2),
            lotW: 13 + sdT * 8,
            FH: 3.3,
            GF: 3.6,
            step: 3.2,
            shops: true,
            gaps: true,
            out,
            tower: {
              n: clamp(Math.round(per / 130), 1, 4),
              floors: b.floors,
              keys: glass
            }
          })
        ) {
          if (pole.r >= 46 && !out.some(r => pointInPoly(pole.x, pole.y, r) || distToPoly(pole.x, pole.y, r) < 28)) {
            const sz = Math.min((pole.r - 18) * 0.7, 20),
              gy = hAt(pole.x, pole.y),
              ang = longestEdgeAngle(b.outer),
              hsC = hash2(pole.x * 3.1, pole.y * 7.7),
              ux = Math.cos(ang),
              uy = Math.sin(ang);
            tower(
              pole,
              ang,
              sz * 1.3,
              sz * 0.8,
              gy - 1.5,
              gy + Math.min(b.floors * 0.6 * FH, 2 * sz * 0.8 * slender),
              gy,
              pick(glass, hsC),
              hsC,
              hash2(pole.y, pole.x)
            );
            door(
              [pole.x - ux * sz * 0.6 + uy * (sz * 0.8 + 0.05), pole.y - uy * sz * 0.6 - ux * (sz * 0.8 + 0.05)],
              [pole.x + ux * sz * 0.6 + uy * (sz * 0.8 + 0.05), pole.y + uy * sz * 0.6 - ux * (sz * 0.8 + 0.05)],
              [uy, -ux],
              gy,
              2.6,
              3.0,
              'entrance',
              0.9
            );
          }
          continue;
        }
      }
      const ringD = 0,
        sd2 = hash2(b.seed * 31, 7);
      const ring =
        !b.holes.length &&
        ringD > 0 &&
        frontLots(
          {
            outer: b.outer,
            holes: [],
            floors: 3 + Math.round(sd2 * 3),
            seed: b.seed
          },
          yF,
          y0,
          {
            depth: ringD,
            lotW: 13 + sd2 * 8,
            FH: 3.3,
            GF: 3.6,
            step: 3.2,
            shops: true,
            gaps: true
          }
        );
      const margin = ring ? ringD + 3 : deck ? 3 : 1.5,
        inner = ring ? fieldLoops(polyField(b.outer), ringD + 1.5, 60)[0] || b.outer : b.outer;
      let x0 = Infinity,
        x1 = -Infinity,
        z0 = Infinity,
        z1 = -Infinity;
      for (const q of b.outer) {
        if (q[0] < x0) x0 = q[0];
        if (q[0] > x1) x1 = q[0];
        if (q[1] < z0) z0 = q[1];
        if (q[1] > z1) z1 = q[1];
      }
      const cands = [];
      for (let y = z0 + 3.5; y < z1; y += 7)
        for (let x = x0 + 3.5; x < x1; x += 7) {
          if (!pointInPoly(x, y, b.outer)) continue;
          let r = distToPoly(x, y, b.outer) - margin,
            ok = true;
          for (const h of b.holes) {
            if (pointInPoly(x, y, h)) {
              ok = false;
              break;
            }
            r = Math.min(r, distToPoly(x, y, h));
          }
          if (ok && r >= 8.5) cands.push({ x, y, r });
        }
      cands.sort((p, q) => q.r - p.r);
      const chosen = [],
        maxN = deck ? 5 : 8;
      for (const c of cands) {
        const hq = hash2(c.x * 1.9, c.y * 2.3);
        c.size = deck ? Math.min(c.r * 0.8, 16 + 10 * hq) : Math.min(c.r * 0.8, 14 + 12 * hq);
        if (
          chosen.every(
            o => Math.hypot(c.x - o.x, c.y - o.y) > (o.size + c.size) * (deck ? 1.45 : 1.3) + (deck ? 18 : 9)
          )
        )
          chosen.push(c);
        if (chosen.length >= maxN) break;
      }
      if (!chosen.length)
        chosen.push({
          x: pole.x,
          y: pole.y,
          r: pole.r - margin,
          size: Math.min((pole.r - margin) * 0.78, 24)
        });
      const ang = longestEdgeAngle(b.outer);
      chosen.forEach((c, i) => {
        let hs = hash2(c.x * 3.1, c.y * 7.7);
        const hs2 = hash2(c.y * 1.7, c.x * 5.3),
          hh = hash2(c.x * 1.3 + 5, c.y * 2.9);
        const F = b.floors * (i === 0 ? 1 : deck ? 0.5 + 0.45 * hh : hh > 0.92 ? 1.15 : 0.34 + 0.52 * hh * hh);
        let a = c.size,
          bb = c.size;
        for (const f of deck ? [1.6, 1.35, 1.15] : [1.5, 1.25])
          if (rectInside(c.x, c.y, ang, c.size * f, c.size * 0.8, inner, b.holes)) {
            a = c.size * f;
            bb = c.size * 0.8;
            break;
          }
        const H = Math.min(Math.max(deck ? 24 : 40, F * FH), 2 * Math.min(a, bb) * slender); // never taller than its width can carry
        if (deck) hs = pick([0.4, 0.45, 0.25, 0.84, 0.5, 0.9, 0.4, 0.97, 0.77, 0.36], hs); // plain boxes, drums and stacks rather than spires
        const gy = hAt(c.x, c.y),
          ux = Math.cos(ang),
          uy = Math.sin(ang),
          pt = (u, v) => [c.x + ux * u - uy * v, c.y + uy * u + ux * v];
        tower(c, ang, a, bb, gy - 1.5, gy + H, gy, pick(glass, hs2), hs, hs2);
        // lobby: a glazed base a little wider than the shaft, under a canopy, with doors on the long sides
        const la = a * 1.12,
          lb = bb * 1.12,
          lh = hs2 > 0.4 || deck ? 7.2 : 3.6;
        if (rectInside(c.x, c.y, ang, la + 1.2, lb + 1.2, inner, b.holes)) {
          const cs = box(hs2 > 0.5 ? 'shopA' : 'shopB', pt, -la, la, -lb, lb, gy, gy + lh, null);
          wall('plinth', cs[0], cs[1], gy - 2, gy, gy);
          wall('plinth', cs[1], cs[2], gy - 2, gy, gy);
          wall('plinth', cs[2], cs[3], gy - 2, gy, gy);
          wall('plinth', cs[3], cs[0], gy - 2, gy, gy);
          box('trim', pt, -la - 1.2, la + 1.2, -lb - 1.2, lb + 1.2, gy + lh, gy + lh + 0.45, 'light');
          flat(
            'trim',
            [pt(-la - 1.2, -lb - 1.2), pt(la + 1.2, -lb - 1.2), pt(la + 1.2, lb + 1.2), pt(-la - 1.2, lb + 1.2)],
            gy + lh
          );
          solid(cs, gy - 2, gy + lh);
          door(cs[0], cs[1], [uy, -ux], gy, 2.6, 3.0, 'entrance', 0);
          door(cs[2], cs[3], [-uy, ux], gy, 2.6, 3.0, 'entrance', 0);
        } else {
          door(pt(-a * 0.5, -bb - 0.05), pt(a * 0.5, -bb - 0.05), [uy, -ux], gy, 2.6, 3.0, 'entrance', 0.9);
          door(pt(a * 0.5, bb + 0.05), pt(-a * 0.5, bb + 0.05), [-uy, ux], gy, 2.6, 3.0, 'entrance', 0.9);
        }
      });
    }
  }
  NG.d = 0; // what follows the blocks belongs to no district
  NG.y0 = null;
  if (ROME && PART !== 'rest') {
    skybridges();
    hillRooms(); // the small buildings and the pipes along the hill stairs (71-hill-rooms.js)
    infra();
    marketLights(); // the Market quarter's lantern lines, and all its lanterns and cords (64-market.js)
  }
