  /* ===== Landing spots on the roofs of the insulae (option C of docs/flying/landing-spots.png) =====
     Stepped and Stacked insulae, where most people live, get somewhere for the flying craft to set down:
     - a roof deck: a bronze deck about 12 by 12 m (9.5 m at least) standing on low brick piers 2.4 m over the roof, a
       dark landing field with a bronze ring, a porphyry fascia and a thin steady strip of warm white-gold light round
       its edges, a short flight of steps up from the roof. Taxis and skiffs.
     - a skiff perch: a small bronze deck (5 by 5 m) on four legs, 1.2 m over a roof too small for a deck. Skiffs only.
     Offered by romeLot (the top of a stacked lot, the last tier of a stepped lot) and by steppedHill (its top); each says
     whether it built, and the roof then leaves out its own pavilion, pergola or shacks. A spot needs a low lane within
     75 m to be reached from (padAccess); it is listed in W3.pads with the tile that built it, with its way in (padAir),
     so the skybridges built after it keep clear. */
  // pt: the lot's frame (u along the street, v into the block); the roof is u0..u1, v0..v1 at height y; bare: the roof
  // has no surface of its own yet (a stacked lot), so the deck lays one
  const craftRoof = (pt, u0, u1, v0, v1, y, seed, bare) => {
    if (!ROME || !W3.pads || !W3.skyPlan) return false;
    const W = u1 - u0,
      Dd = v1 - v0,
      cu = (u0 + u1) / 2,
      cv = (v0 + v1) / 2,
      c = pt(cu, cv),
      zt = zoneTypeAt(c[0], c[1]);
    if (zt !== ZT.OLD && zt !== ZT.SETBACK) return false;
    const h = hash2(c[0] * 0.73 + seed, c[1] * 1.31 - seed),
      deck = W >= 10.5 && Dd >= 10.5,
      perch = !deck && W >= 6.5 && Dd >= 6.5;
    if (deck ? h > (zt === ZT.OLD ? 0.2 : 0.26) : perch ? h > 0.08 : true) return false;
    // facing along the street, the long way
    const ex = pt(cu + 1, cv),
      hx = ex[0] - c[0],
      hz = ex[1] - c[1],
      q = { type: deck ? 'roof' : 'perch', x: c[0], z: c[1], hx, hz, zt, t: W3.tileId || 0, busy: null, dead: false };
    q.acc = padAccess(q);
    if (!q.acc) return false;
    if (bare)
      flat('grey', [pt(u0 - 0.5, v0 - 0.5), pt(u1 + 0.5, v0 - 0.5), pt(u1 + 0.5, v1 + 0.5), pt(u0 - 0.5, v1 + 0.5)], y);
    if (deck) {
      const hw = Math.min(6, W / 2 - 0.5),
        hd = Math.min(6, Dd / 2 - 0.5),
        yD = y + 2.4,
        a0 = cu - hw,
        a1 = cu + hw,
        b0 = cv - hd,
        b1 = cv + hd;
      // brick piers in a ring, a brick lintel between them: low arches
      const nu = Math.max(2, Math.round((2 * hw) / 4)),
        nv = Math.max(2, Math.round((2 * hd) / 4));
      for (let i = 0; i <= nu; i++)
        for (const vv of [b0, b1 - 0.8]) {
          const u = lerp(a0, a1 - 0.8, i / nu);
          box('brickR', pt, u, u + 0.8, vv, vv + 0.8, y, yD - 0.5, null);
        }
      for (let j = 1; j < nv; j++)
        for (const u of [a0, a1 - 0.8]) {
          const vv = lerp(b0, b1 - 0.8, j / nv);
          box('brickR', pt, u, u + 0.8, vv, vv + 0.8, y, yD - 0.5, null);
        }
      box('brickR', pt, a0, a1, b0, b1, yD - 1.05, yD - 0.5, 'dark');
      // the deck, its field, the ring
      box('bronzeP', pt, a0 - 0.15, a1 + 0.15, b0 - 0.15, b1 + 0.15, yD - 0.5, yD, 'dark');
      box('porphyry', pt, a0 - 0.3, a1 + 0.3, b0 - 0.3, b1 + 0.3, yD - 0.85, yD - 0.45, null);
      flat(
        'bronzeR',
        [pt(a0 + 0.5, b0 + 0.5), pt(a1 - 0.5, b0 + 0.5), pt(a1 - 0.5, b1 - 0.5), pt(a0 + 0.5, b1 - 0.5)],
        yD + 0.02
      );
      flat(
        'dark',
        [pt(a0 + 1.1, b0 + 1.1), pt(a1 - 1.1, b0 + 1.1), pt(a1 - 1.1, b1 - 1.1), pt(a0 + 1.1, b1 - 1.1)],
        yD + 0.04
      );
      const rr = Math.min(hw, hd) - 2.2;
      for (let k = 0; k < 24; k++) {
        const t0 = (k / 24) * 2 * Math.PI,
          t1 = ((k + 1) / 24) * 2 * Math.PI;
        flat(
          'bronzeR',
          [
            pt(cu + rr * Math.cos(t0), cv + rr * Math.sin(t0)),
            pt(cu + rr * Math.cos(t1), cv + rr * Math.sin(t1)),
            pt(cu + (rr - 0.35) * Math.cos(t1), cv + (rr - 0.35) * Math.sin(t1)),
            pt(cu + (rr - 0.35) * Math.cos(t0), cv + (rr - 0.35) * Math.sin(t0))
          ],
          yD + 0.06
        );
      }
      // the light round the edges, a low bronze rail along the back
      for (const [p0, p1] of [
        [pt(a0 - 0.3, b0 - 0.3), pt(a1 + 0.3, b0 - 0.3)],
        [pt(a1 + 0.3, b0 - 0.3), pt(a1 + 0.3, b1 + 0.3)],
        [pt(a1 + 0.3, b1 + 0.3), pt(a0 - 0.3, b1 + 0.3)],
        [pt(a0 - 0.3, b1 + 0.3), pt(a0 - 0.3, b0 - 0.3)]
      ])
        neonQuad('neonC', p0, p1, yD - 0.36, yD - 0.22);
      box('bronzeP', pt, a0 + 2.6, a1, b1 - 0.12, b1, yD, yD + 1.0, null);
      // steps up from the roof at the front corner
      for (let i = 0; i < 6; i++)
        box(
          'marble',
          pt,
          a0 - 1.5,
          a0 + 0.4,
          b0 + i * 0.35,
          b0 + 0.6 + i * 0.35,
          y,
          y + ((i + 1) * 2.4) / 6,
          'travRoof'
        );
      solid([pt(a0, b0), pt(a1, b0), pt(a1, b1), pt(a0, b1)], yD - 0.5, yD);
      q.y = yD;
    } else {
      const hp = 2.5,
        yD = y + 1.2;
      for (const [u, vv] of [
        [cu - hp + 0.3, cv - hp + 0.3],
        [cu + hp - 0.3, cv - hp + 0.3],
        [cu - hp + 0.3, cv + hp - 0.3],
        [cu + hp - 0.3, cv + hp - 0.3]
      ])
        box('bronzeP', pt, u - 0.12, u + 0.12, vv - 0.12, vv + 0.12, y, yD - 0.3, null);
      box('bronzeP', pt, cu - hp, cu + hp, cv - hp, cv + hp, yD - 0.3, yD, 'dark');
      flat(
        'bronzeR',
        [
          pt(cu - hp + 0.4, cv - hp + 0.4),
          pt(cu + hp - 0.4, cv - hp + 0.4),
          pt(cu + hp - 0.4, cv + hp - 0.4),
          pt(cu - hp + 0.4, cv + hp - 0.4)
        ],
        yD + 0.02
      );
      for (const [p0, p1] of [
        [pt(cu - hp, cv - hp), pt(cu + hp, cv - hp)],
        [pt(cu + hp, cv - hp), pt(cu + hp, cv + hp)],
        [pt(cu + hp, cv + hp), pt(cu - hp, cv + hp)],
        [pt(cu - hp, cv + hp), pt(cu - hp, cv - hp)]
      ])
        neonQuad('neonC', p0, p1, yD - 0.22, yD - 0.1);
      solid([pt(cu - hp, cv - hp), pt(cu + hp, cv - hp), pt(cu + hp, cv + hp), pt(cu - hp, cv + hp)], yD - 0.3, yD);
      q.y = yD;
    }
    q.air = padAir(q, q.acc, q.y + 10);
    W3.pads.push(q);
    if (W3.spotLog) W3.spotLog[q.type] = (W3.spotLog[q.type] || 0) + 1;
    return true;
  };
  // does a stretch of street front (u0..u1 on the front line v = 0 of frame pt) stand by a kerb bay? Then no portico
  // over the pavement there: the craft set down where it would stand (kerbBayAt, sky-craft.js)
  const bayFront = (pt, u0, u1) => {
    for (let u = u0; u <= u1 + 0.01; u += 2) {
      const q = pt(Math.min(u, u1), -1.2);
      if (kerbBayAt(q[0], q[1], 2)) return true;
    }
    return false;
  };
  /* ===== the bays of a works yard (option D): where haulers lower and lift containers =====
     Up to three bays of 13 by 7 m in a row on the flat ground of a yard, each edged with a bronze inlay and a thin warm
     strip of light, numbered in Roman numerals on the ground. Called from worksYard with its claim; a bay starts
     with a container on it about half the time (the containers are drawn by the craft, sky-craft.js). */
  const ROMAN = ['I', 'II', 'III'];
  const yardBays = (G, claim, y, seed) => {
    if (!ROME || !W3.pads || !W3.skyPlan) return 0;
    let r = null,
      n = 0;
    for (const k of [3, 2, 1]) {
      r = claim(k * 13 + (k - 1) * 2 + 3, 10, 1.5);
      if (r) {
        n = k;
        break;
      }
    }
    if (!r) return 0;
    let made = 0;
    for (let k = 0; k < n; k++) {
      const u0 = r[0] + 1.5 + k * 15,
        u1 = u0 + 13,
        v0 = r[2] + 1.5,
        v1 = v0 + 7,
        c = G((u0 + u1) / 2, (v0 + v1) / 2),
        e = G((u0 + u1) / 2 + 1, (v0 + v1) / 2),
        q = {
          type: 'yard',
          x: c[0],
          y,
          z: c[1],
          hx: e[0] - c[0],
          hz: e[1] - c[1],
          full: hash2(c[0] * 0.37 + seed, c[1] * 0.71) < 0.5,
          t: W3.tileId || 0,
          busy: null,
          dead: false
        };
      q.acc = padAccess(q);
      flat('dark', [G(u0, v0), G(u1, v0), G(u1, v1), G(u0, v1)], y + 0.03);
      for (const [a, b] of [
        [G(u0, v0), G(u1, v0)],
        [G(u1, v0), G(u1, v1)],
        [G(u1, v1), G(u0, v1)],
        [G(u0, v1), G(u0, v0)]
      ]) {
        // a bronze inlay and the strip of light on its outer edge
        const dx = b[0] - a[0],
          dz = b[1] - a[1],
          l = Math.hypot(dx, dz),
          nx = -dz / l,
          nz = dx / l;
        flat('bronzeR', [a, b, [b[0] + nx * 0.35, b[1] + nz * 0.35], [a[0] + nx * 0.35, a[1] + nz * 0.35]], y + 0.05);
        neonQuad('neonC', a, b, y + 0.05, y + 0.14);
      }
      // the bay's number, in bronze on the ground by its front
      romanGround(G, ROMAN[k], u0 + 0.9, v0 + 0.9, y + 0.06);
      if (!q.acc) continue;
      q.air = padAir(q, q.acc, y + 38);
      W3.pads.push(q);
      made++;
      if (W3.spotLog) W3.spotLog.yard = (W3.spotLog.yard || 0) + 1;
    }
    return made;
  };
  // Roman numerals lying on the ground, 1.6 m tall, from u, v along u (strokes: I, V, X as bronze strips)
  const romanGround = (G, s, u, v, y) => {
    const H = 1.6,
      w = 0.22;
    let x = u;
    const bar = (ua, va, ub, vb) => {
      const a = G(ua, va),
        b = G(ub, vb),
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz) || 1,
        nx = (-dz / l) * (w / 2),
        nz = (dx / l) * (w / 2);
      flat(
        'bronzeR',
        [
          [a[0] - nx, a[1] - nz],
          [b[0] - nx, b[1] - nz],
          [b[0] + nx, b[1] + nz],
          [a[0] + nx, a[1] + nz]
        ],
        y
      );
    };
    for (const ch of s) {
      if (ch === 'I') {
        bar(x, v, x, v + H);
        x += 0.55;
      }
    }
    bar(u - 0.2, v, x - 0.35, v);
    bar(u - 0.2, v + H, x - 0.35, v + H);
  };
