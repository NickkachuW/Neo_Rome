  /* ----- Rome: kerb bays on the avenues (option A of docs/flying/landing-spots.png) -----
     Planned with the craft's lanes (kerbBays in sky-craft.js, W3.skyPlan.bays): a bay 19 m long and 3.2 m deep cut into
     the pavement along the kerb, a dark field edged with a bronze inlay, a thin steady strip of warm white-gold light
     round it, a bronze ring on each of its two slots, and three short travertine posts with a lamp on the pavement side
     (ends and middle). The avenue trees and eagle standards leave it clear (kerbBayAt). Taxis, skiffs and, in the rich
     quarters, litters set down here. A pair of people wait by about one bay in two. */
  if (ROME && REST && W3.skyPlan && W3.skyPlan.bays) {
    const half = KINDS.avenue.road / 2;
    for (const b of W3.skyPlan.bays) {
      const pr = W3.profiles[b.pi].pr,
        sm = pr.sm,
        q = { x: 0, y: 0, tx: 1, ty: 0 };
      // a point of the bay: dist along the avenue from its middle, out from the avenue's middle line
      const P = (u, off) => {
        pathAt(sm, b.s + u, q);
        return [q.x - q.ty * off * b.sd, q.y + q.tx * off * b.sd];
      };
      const y = b.gy,
        L = KERB_BAY.len / 2,
        o0 = half,
        o1 = half + KERB_BAY.dep;
      for (let u = -L; u < L - 0.01; u += 1) {
        const u2 = Math.min(L, u + 1);
        flat('dark', [P(u, o0), P(u2, o0), P(u2, o1), P(u, o1)], y);
        // the bronze inlay: inside the inner edge
        flat('bronzeR', [P(u, o1 - 0.32), P(u2, o1 - 0.32), P(u2, o1 - 0.05), P(u, o1 - 0.05)], y + 0.015);
      }
      for (const u of [-L, L - 0.32])
        flat('bronzeR', [P(u, o0 + 0.05), P(u + 0.32, o0 + 0.05), P(u + 0.32, o1 - 0.05), P(u, o1 - 0.05)], y + 0.015);
      // the light: along the kerb, the inner edge and the two ends
      for (let u = -L; u < L - 0.01; u += 2) {
        const u2 = Math.min(L, u + 2);
        neonQuad('neonC', P(u, o0 + 0.02), P(u2, o0 + 0.02), y, y + 0.08);
        neonQuad('neonC', P(u, o1), P(u2, o1), y, y + 0.08);
      }
      neonQuad('neonC', P(-L, o0), P(-L, o1), y, y + 0.08);
      neonQuad('neonC', P(L, o0), P(L, o1), y, y + 0.08);
      // the slots' rings
      for (const du of [-KERB_BAY.slot, KERB_BAY.slot]) {
        const c = P(du, (o0 + o1) / 2),
          ex = P(du + 1, (o0 + o1) / 2),
          ang = Math.atan2(ex[1] - c[1], ex[0] - c[0]),
          f = frame(c[0], c[1], ang);
        for (let k = 0; k < 20; k++) {
          const t0 = (k / 20) * 2 * Math.PI,
            t1 = ((k + 1) / 20) * 2 * Math.PI;
          flat(
            'bronzeR',
            [
              f(1.05 * Math.cos(t0), 1.05 * Math.sin(t0)),
              f(1.05 * Math.cos(t1), 1.05 * Math.sin(t1)),
              f(0.8 * Math.cos(t1), 0.8 * Math.sin(t1)),
              f(0.8 * Math.cos(t0), 0.8 * Math.sin(t0))
            ],
            y + 0.02
          );
        }
      }
      // posts with a lamp, on the pavement side of the bay
      for (const u of [-L - 0.6, 0, L + 0.6]) {
        const c = P(u, o1 + 0.45),
          ex = P(u + 1, o1 + 0.45),
          f = frame(c[0], c[1], Math.atan2(ex[1] - c[1], ex[0] - c[0]));
        box('marble', f, -0.32, 0.32, -0.32, 0.32, y - 0.1, y + 1.0, 'travRoof');
        box('bronzeP', f, -0.2, 0.2, -0.2, 0.2, y + 1.0, y + 1.12, null);
        for (const [a, c2] of [
          [f(-0.2, -0.2), f(0.2, -0.2)],
          [f(0.2, -0.2), f(0.2, 0.2)],
          [f(0.2, 0.2), f(-0.2, 0.2)],
          [f(-0.2, 0.2), f(-0.2, -0.2)]
        ])
          neonQuad('neonC', a, c2, y + 1.12, y + 1.3);
        box('bronzeP', f, -0.24, 0.24, -0.24, 0.24, y + 1.3, y + 1.38, 'bronzeR');
        solid([f(-0.32, -0.32), f(0.32, -0.32), f(0.32, 0.32), f(-0.32, 0.32)], y - 0.1, y + 1.38);
      }
      // someone waiting for a taxi
      if (hash2(b.s * 0.31, b.pi + b.sd) < 0.5 && typeof crowdAddSpot === 'function') {
        const c = P(hash2(b.s, 1.3) < 0.5 ? -3 : 3, o1 + 1.4);
        crowdAddSpot('stand', c[0], y, c[1], { n: 2, r: 1.2 });
      }
    }
  }
