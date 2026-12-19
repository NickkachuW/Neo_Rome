  /* ================= water-bus stops (boats, 18 Dec 2026; plan in 01-map/boats.js, sketch docs/transport/4-water-bus.png) =================
     A pontoon off each stop's stretch of the lower quay walk: a travertine deck on dark iron floats, 0.85 m over the
     water (level with a water bus's cabin floor), a verdigris canopy on bronze posts, lamps, a stop post with a red
     disc and a cyan line along its outer edge. It is a solid you stand on; a strip of it runs on 0.7 m under the boat's
     side deck, so you step out of a door onto it. Built once, with the quays (the rest pass). */
  if (ROME && REST && typeof boatStops === 'function') {
    const BY = BOAT.Y + 0.55; // the deck
    for (const st of boatStops()) {
      const sm = samplePath(st.q),
        w = st.w;
      let i = 0;
      while (i < sm.n - 1 && sm.s[i + 1] <= st.s0) i++;
      const f = frame(sm.x[i] + sm.ny[i] * (st.s0 - sm.s[i]), sm.y[i] - sm.nx[i] * (st.s0 - sm.s[i]), st.ang),
        L = st.s1 - st.s0,
        V = v => w * v,
        vb = (a, b) => [Math.min(V(a), V(b)), Math.max(V(a), V(b))];
      const [d0, d1] = vb(BOAT.PONT0, BOAT.PONT1);
      // floats, deck, the strip under the boat
      box('iron', f, 0.3, L - 0.3, ...vb(BOAT.PONT0 + 0.3, BOAT.PONT1 - 0.3), WATER - 0.6, BY - 0.25, 'bitumen');
      solid(box('timber', f, 0, L, d0, d1, BY - 0.25, BY, 'travRoof'), WATER - 3, BY);
      solid(box('iron', f, 0, L, ...vb(BOAT.PONT1, BOAT.PONT1 + 0.7), BY - 0.05, BY - 0.02, 'bitumen'), WATER - 3, BY);
      // the gap to the lower walk closed by a plate
      solid(box('iron', f, 1, L - 1, ...vb(5.9, BOAT.PONT0), BY - 0.06, BY, 'bitumen'), WATER - 3, BY);
      // canopy on bronze posts, clear of the boarding edge
      const c0 = BOAT.PONT0 + 0.6,
        c1 = BOAT.PONT1 - 0.9;
      for (let u = 3; u <= L - 3 + 0.01; u += (L - 6) / 3)
        for (const v of [c0, c1])
          box('bronzeP', f, u - 0.08, u + 0.08, ...vb(v - 0.08, v + 0.08), BY, BY + 2.9, 'bronzeR');
      box('patina', f, 2.4, L - 2.4, ...vb(c0 - 0.5, c1 + 0.5), BY + 2.9, BY + 3.1, 'patina');
      box('neonC', f, 2.4, L - 2.4, ...vb(c1 + 0.5, c1 + 0.53), BY + 2.92, BY + 3.0, 'neonCore');
      // lamps on the canopy's inner posts
      for (const u of [3, L - 3])
        box('aquaFall', f, u - 0.22, u + 0.22, ...vb(c0 - 0.22, c0 + 0.22), BY + 2.3, BY + 2.75, 'aquaGlow');
      // the stop post: a red disc on a bronze pole at the upstream end
      box('bronzeP', f, 1.0, 1.14, ...vb(c0 - 0.07, c0 + 0.07), BY, BY + 3.6, 'bronzeR');
      box('porteRed', f, 0.65, 1.49, ...vb(c0 - 0.03, c0 + 0.03), BY + 3.3, BY + 4.1, 'goldR');
      // cyan edge line along the boarding side
      neonQuad('neonC', f(0, V(BOAT.PONT1 + 0.02)), f(L, V(BOAT.PONT1 + 0.02)), BY - 0.2, BY - 0.08);
      neonQuad('neonC', f(L, V(BOAT.PONT1 + 0.02)), f(0, V(BOAT.PONT1 + 0.02)), BY - 0.2, BY - 0.08);
    }
  }

  /* the harbour ferry's two jetties (ferryPlan in 01-map/boats.js): travertine on stone piles, stepping down from the
     land in 2 m lengths to the ferry's floor height, bronze bollards, a lamp at the end, and a strip on the ferry's side
     that runs on under its side deck */
  if (ROME && REST && typeof ferryPlan === 'function' && ferryPlan()) {
    const FP = ferryPlan();
    for (const P of [FP.A, FP.B]) {
      const J = P.jetty,
        f = frame(J.x, J.y, J.ang),
        yAt = u => (u >= J.level ? J.yWater : lerp(J.yLand, J.yWater, u / J.level)),
        q = f(J.len / 2, 0),
        sv = (P.x - q[0]) * -Math.sin(J.ang) + (P.z - q[1]) * Math.cos(J.ang) > 0 ? 1 : -1;
      for (let u = 0; u < J.len - 0.01; u += 2) {
        const y = yAt(u + 1);
        solid(box('ashlar', f, u, u + 2, -J.hw, J.hw, WATER - 3, y, 'travRoof'), WATER - 3, y);
      }
      solid(
        box(
          'iron',
          f,
          J.level,
          J.len,
          ...[sv * J.hw, sv * (J.hw + 0.7)].sort((a, b) => a - b),
          J.yWater - 0.05,
          J.yWater - 0.02,
          'bitumen'
        ),
        WATER - 3,
        J.yWater - 0.02
      );
      for (let u = 4; u < J.len - 1; u += 8)
        box(
          'bronzeP',
          f,
          u - 0.2,
          u + 0.2,
          -sv * (J.hw - 0.4) - 0.2,
          -sv * (J.hw - 0.4) + 0.2,
          yAt(u),
          yAt(u) + 0.6,
          'bronzeR'
        );
      box(
        'bronzeP',
        f,
        J.len - 1.2,
        J.len - 1.04,
        -sv * (J.hw - 0.3) - 0.08,
        -sv * (J.hw - 0.3) + 0.08,
        J.yWater,
        J.yWater + 3.8,
        'bronzeR'
      );
      box(
        'aquaFall',
        f,
        J.len - 1.34,
        J.len - 0.9,
        -sv * (J.hw - 0.3) - 0.22,
        -sv * (J.hw - 0.3) + 0.22,
        J.yWater + 3.8,
        J.yWater + 4.25,
        'aquaGlow'
      );
      box(
        'porteRed',
        f,
        J.len - 1.5,
        J.len - 0.74,
        -sv * (J.hw - 0.3) - 0.03,
        -sv * (J.hw - 0.3) + 0.03,
        J.yWater + 2.6,
        J.yWater + 3.4,
        'goldR'
      );
      neonQuad('neonC', f(J.level, sv * (J.hw + 0.02)), f(J.len, sv * (J.hw + 0.02)), J.yWater - 0.25, J.yWater - 0.12);
      neonQuad('neonC', f(J.len, sv * (J.hw + 0.02)), f(J.level, sv * (J.hw + 0.02)), J.yWater - 0.25, J.yWater - 0.12);
    }
  }
