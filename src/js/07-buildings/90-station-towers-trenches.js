  /* ----- towers built over stations: the train runs through the middle floors ----- */
  for (const sp of REST ? W3.stationSpans : []) {
    if (!sp.cover) continue;
    const pr = sp.o.pr,
      sm = pr.sm,
      i = sp.ic,
      pt = (u, v) => [sm.x[i] + sm.ny[i] * u + sm.nx[i] * v, sm.y[i] - sm.nx[i] * u + sm.ny[i] * v];
    const HL = 32,
      HW = 12.4,
      d0 = pr.d[i],
      hall = d0 + 8.6,
      top = hall + 15 * 3.3,
      cs = [pt(-HL, -HW), pt(HL, -HW), pt(HL, HW), pt(-HL, HW)],
      g = Math.min(...cs.map(q => hAt(q[0], q[1])));
    if (d0 - g > 5) {
      box('podium', pt, -HL, HL, -HW, HW, g - 1.5, d0 - 1.3, null);
      solid(cs, g - 1.5, d0 - 1.3);
    }
    wall('slab', cs[0], cs[1], d0 - 1.3, hall, d0 + 1);
    wall('slab', cs[3], cs[2], d0 - 1.3, hall, d0 + 1);
    for (const u of [-HL, HL]) {
      wall('slab', pt(u, -HW), pt(u, -4.2), d0 - 1.3, hall, d0 + 1);
      wall('slab', pt(u, 4.2), pt(u, HW), d0 - 1.3, hall, d0 + 1);
      wall('slab', pt(u, -4.2), pt(u, 4.2), d0 + 6.8, hall, d0 + 1);
    }
    flat('light', cs, hall);
    box('render', pt, -HL, HL, -HW, HW, hall, top, 'grey');
    solid(cs, hall, top);
  }
  /* ----- Rome: excavated streets. The trench: the old street 6 m down with bars and shops in its walls, stairs, arched bridges
     and strings of lights. The glass deck: walk on glass over the ruins. The cryptoporticus: a frescoed vault under the street. ----- */
  if (ROME && REST) {
    const lightPts = [],
      cab = [];
    const addDeck = (x, z, y, hw) => {
      const key = ((x / 12) | 0) * 1024 + ((z / 12) | 0);
      let l = W3.deckGrid.get(key);
      if (!l) W3.deckGrid.set(key, (l = []));
      l.push({ x, z, y, hw });
    };
    const addPit = (ax, az, bx, bz, hw, ya, yb, la, lb) => {
      const e = [ax, az, bx, bz, hw, ya, yb, la, lb];
      for (let gx = ((Math.min(ax, bx) - hw) / 12) | 0; (gx <= (Math.max(ax, bx) + hw) / 12) | 0; gx++)
        for (let gz = ((Math.min(az, bz) - hw) / 12) | 0; (gz <= (Math.max(az, bz) + hw) / 12) | 0; gz++) {
          const key = gx * 1024 + gz;
          let l = W3.pitGrid.get(key);
          if (!l) W3.pitGrid.set(key, (l = []));
          l.push(e);
        }
    };
    /* ----- the garden avenue: an avenue dug three storeys deep in steps. Every step is an arcade of shops with a planter
       on its edge and ivy falling over the arches; a paved walkway at the bottom with a runnel of water; stairs between
       the levels, stone footbridges across at the two lower levels, and a bridge under every street that crosses. ----- */
    const gardenVia = o => {
      const p = o.p,
        pr = o.pr,
        sm = pr.sm,
        n = sm.n,
        E = EXC[p.kind],
        K = KINDS[p.kind],
        XS = [3, 7, 11], // |v| of the three risers
        LV = E.d / 3,
        tot = K.road / 2 + K.walk;
      if (n < 2) return;
      const F = i => (u, v) => [sm.x[i] + sm.ny[i] * u + sm.nx[i] * v, sm.y[i] - sm.nx[i] * u + sm.ny[i] * v];
      const PV = (i, v) => F(i)(0, v),
        dS = i => pr.d[i];
      const near = s => {
        let lo = 0,
          hi = n - 1;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (sm.s[m] <= s) lo = m;
          else hi = m;
        }
        return Math.abs(sm.s[lo] - s) <= Math.abs(sm.s[hi] - s) ? lo : hi;
      };
      const cross = excCross(p, sm),
        inCross = (s, pad = 0) => cross.some(([a, b]) => s > a - pad && s < b + pad);
      /* other garden avenues crossing this one: the two pits open into each other. Each takes the deeper of the two
         at every point, so this one's terraces and arcades stop where the other's lower steps begin, and the levels
         turn the four corners. gCut(v, thr): where along this avenue the point at offset v lies within thr of the
         other's middle line (and alongside its length); sub() takes those stretches out of [a, b]. */
      const gx = [];
      for (const q of W3.profiles) {
        if (q === o || !EXC[q.p.kind] || !EXC[q.p.kind].garden || q.p.level !== 'ground') continue;
        const qs = q.pr.sm;
        let bd = 25,
          bi = -1,
          bk = -1;
        for (let k = 0; k < qs.n; k++)
          for (let i = 0; i < n; i++) {
            const dd = (qs.x[k] - sm.x[i]) ** 2 + (qs.y[k] - sm.y[i]) ** 2;
            if (dd < bd) {
              bd = dd;
              bi = i;
              bk = k;
            }
          }
        if (bi < 0) continue;
        const tA = [sm.ny[bi], -sm.nx[bi]],
          nA = [sm.nx[bi], sm.ny[bi]],
          tB = [qs.ny[bk], -qs.nx[bk]],
          nB = [qs.nx[bk], qs.ny[bk]],
          dot = (a, b) => a[0] * b[0] + a[1] * b[1],
          d0 = [sm.x[bi] - qs.x[bk], sm.y[bi] - qs.y[bk]],
          k1 = dot(tA, nB);
        if (Math.abs(k1) < 0.3) continue;
        gx.push({
          sC: sm.s[bi],
          k1,
          k2: dot(nA, nB),
          off0: dot(d0, nB),
          j1: dot(tA, tB),
          j2: dot(nA, tB),
          wC: dot(d0, tB),
          w0: -qs.s[bk],
          w1: qs.len - qs.s[bk]
        });
      }
      const gCut = (v, thr) => {
        const out = [];
        for (const g of gx) {
          let a = g.sC + (-thr - g.off0 - v * g.k2) / g.k1,
            b = g.sC + (thr - g.off0 - v * g.k2) / g.k1;
          if (a > b) [a, b] = [b, a];
          // only alongside the other avenue's length (a T-junction leaves the far side whole)
          const w = s => g.wC + (s - g.sC) * g.j1 + v * g.j2;
          if (Math.abs(g.j1) > 1e-3) {
            let c = g.sC + (g.w0 - g.wC - v * g.j2) / g.j1,
              d = g.sC + (g.w1 - g.wC - v * g.j2) / g.j1;
            if (c > d) [c, d] = [d, c];
            a = Math.max(a, c);
            b = Math.min(b, d);
          } else if (w(g.sC) < g.w0 || w(g.sC) > g.w1) continue;
          if (b > a) out.push([a, b]);
        }
        return out;
      };
      const sub = (a, b, cuts) => {
        let segs = [[a, b]];
        for (const [c, d] of cuts) {
          const nx = [];
          for (const [p0, p1] of segs) {
            if (d <= p0 || c >= p1) nx.push([p0, p1]);
            else {
              if (c > p0) nx.push([p0, c]);
              if (d < p1) nx.push([d, p1]);
            }
          }
          segs = nx;
        }
        return segs.filter(([p0, p1]) => p1 - p0 > 0.05);
      };
      const nearG = (s, pad) => gx.some(g => Math.abs(s - g.sC) < pad + XS[2] + 3);
      const L0 = sm.s[0],
        L1 = sm.s[n - 1];
      // an end at the river's embankment opens onto the quay up a broad stair (its floor lies below the water)
      const atQuay = i =>
        W3.profiles.some(q => {
          if (q.p.kind !== 'quay') return false;
          const qs = q.pr.sm;
          for (let k = 0; k < qs.n; k++) if (Math.hypot(qs.x[k] - sm.x[i], qs.y[k] - sm.y[i]) < 30) return true;
          return false;
        });
      /* the quay stair: two flights up the middle of the walkway with a landing between. It arrives where the walkway
         across the river starts, at that bridge's deck height (or at street level if none starts here). */
      const SW = XS[0] - 0.1, // half width of the stair, just inside the lowest arcade
        SRUN = 0.3,
        SLAND = 3;
      const stairAt = i0 => {
        if (!atQuay(i0)) return null;
        const into = i0 === 0 ? 1 : -1;
        /* where the end runs under the embankment's paved top (QUAY_CAP on the land side of the quay wall), the stair comes
           up at the inner edge of that pavement instead, at its height */
        let i = i0,
          yTop = dS(i0),
          capped = false;
        for (const q of W3.profiles) {
          if (q.p.kind !== 'quay') continue;
          const qs = q.pr.sm;
          let k = -1,
            bd = 30;
          for (let j = 0; j < qs.n; j++) {
            const d = Math.hypot(qs.x[j] - sm.x[i0], qs.y[j] - sm.y[i0]);
            if (d < bd) {
              bd = d;
              k = j;
            }
          }
          if (k < 0) continue;
          const QF = (j, v) => [qs.x[j] + qs.nx[j] * v, qs.y[j] + qs.ny[j] * v];
          let mid = 0;
          while (mid < qs.n - 1 && qs.s[mid] < qs.len / 2) mid++;
          const w = hAt(...QF(mid, 12)) < hAt(...QF(mid, -12)) ? 1 : -1,
            lx = -w * qs.nx[k],
            lz = -w * qs.ny[k],
            dLand = (sm.x[i0] - qs.x[k]) * lx + (sm.y[i0] - qs.y[k]) * lz,
            cosA = into * (sm.ny[i0] * lx - sm.nx[i0] * lz);
          if (dLand > QUAY_CAP + 0.3 || cosA < 0.3) continue;
          i = near(sm.s[i0] + (into * (QUAY_CAP + 0.6 - dLand)) / cosA);
          let a = 0,
            c = 0;
          for (let j = Math.max(0, k - 3); j <= Math.min(qs.n - 1, k + 3); j++) {
            a += Math.max(WATER + 3.2, hAt(...QF(j, -w * 12)));
            c++;
          }
          yTop = Math.max(dS(i), a / c);
          capped = true;
        }
        if (!capped)
          for (const q of W3.profiles) {
            if (q.p.kind !== 'foot' || q.p.level === 'ground') continue;
            const qs = q.pr.sm;
            for (const k of [0, qs.n - 1])
              if (Math.hypot(qs.x[k] - sm.x[i], qs.y[k] - sm.y[i]) < 4) yTop = Math.max(yTop, q.pr.d[k]);
          }
        // the foot of the stair lies where the floor is, a flight's length in from the end (the floor slopes)
        let total = ((yTop - (dS(i) - E.d)) / 0.18) * SRUN + SLAND,
          yF = dS(i) - E.d,
          N = 1;
        for (let it = 0; it < 4; it++) {
          yF = dS(near(sm.s[i] + into * total)) - E.d;
          N = Math.ceil((yTop - yF) / 0.18);
          total = N * SRUN + SLAND;
        }
        let yBase = yF;
        for (let k = 0; k < n; k++) if (Math.abs(sm.s[k] - sm.s[i]) <= total + 1) yBase = Math.min(yBase, dS(k) - E.d);
        const shift = Math.abs(sm.s[i] - sm.s[i0]);
        return { ie: i, shift, yF, yBase: yBase - 0.3, yTop, N, dy: (yTop - yF) / N, half: Math.ceil(N / 2), total };
      };
      const qA = stairAt(0),
        qB = stairAt(n - 1),
        STAIR = Math.max(qA ? qA.total + qA.shift : 0, qB ? qB.total + qB.shift : 0) + 2; // what the stair takes at the end
      // a crossing that overlaps the stair at a quay end: no vault there, only decks either side of the stair
      const inStairZone = (a, b) => (qA && a < L0 + STAIR) || (qB && b > L1 - STAIR);
      // stairs: every ~38 m, the level and the side turning over; footbridges every ~70 m at the two lower levels
      const stairs = [],
        fbs = [];
      for (let s0 = L0 + 14, k = 0; s0 + 8 < L1 - 6; s0 += 38, k++)
        if (
          !inCross(s0, 6) &&
          !inCross(s0 + 8, 6) &&
          !nearG(s0, 2) &&
          !nearG(s0 + 8, 2) &&
          !(qA && s0 < L0 + STAIR + 4) &&
          !(qB && s0 + 8 > L1 - STAIR - 4)
        )
          stairs.push({ s0, L: k % 3, side: k % 2 ? -1 : 1 });
      for (let s0 = L0 + 33, k = 0; s0 < L1 - 12; s0 += 70, k++)
        if (!inCross(s0, 8) && !nearG(s0, 4) && !(qA && s0 < L0 + STAIR + 4) && !(qB && s0 > L1 - STAIR - 4))
          fbs.push({ s0, L: k % 2 ? 2 : 1 });
      const stairTopIn = (sa, sb, L, side) =>
        stairs.some(st => st.L === L && st.side === side && st.s0 < sb && st.s0 + 7.6 > sa);
      // the floor of the walkway and the paving of the terraces, sample by sample so it follows the slope
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1,
          ya = dS(i) - E.d,
          yb = dS(j) - E.d;
        // a band of paving from v0 to v1; thr: left out where the crossing garden avenue lies deeper
        const band = (key, v0, v1, dy, us, thr) => {
          const si = sm.s[i],
            sj = sm.s[j],
            segs = thr ? sub(si, sj, gCut((v0 + v1) / 2, thr)) : [[si, sj]];
          for (const [a, b] of segs) {
            const ta = (a - si) / (sj - si || 1),
              tb = (b - si) / (sj - si || 1),
              at = (v, t) => {
                const p0 = PV(i, v),
                  p1 = PV(j, v);
                return [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)];
              },
              y = t => lerp(ya, yb, t) + dy;
            quad(
              key,
              P3(at(v0, ta), y(ta)),
              P3(at(v0, tb), y(tb)),
              P3(at(v1, tb), y(tb)),
              P3(at(v1, ta), y(ta)),
              [v0 / us, a / us],
              [v0 / us, b / us],
              [v1 / us, b / us],
              [v1 / us, a / us]
            );
          }
        };
        band('R:streetRV', -XS[0], XS[0], 0.02, 8);
        band('R:waterR', -0.25, 0.25, 0.04, 2);
        for (const sg of [-1, 1]) {
          const a = sg < 0 ? -1 : 1;
          for (let L = 1; L <= 2; L++) {
            const va = a * XS[L - 1],
              vb = a * XS[L];
            band('R:walkRV', Math.min(va, vb), Math.max(va, vb), L * LV + 0.02, 2, XS[L - 1]);
          }
          // the street-level walk along the edge (not across a crossing garden avenue's pit)
          band('R:walkRV', Math.min(sg * XS[2], sg * tot), Math.max(sg * XS[2], sg * tot), E.d + 0.07, 2, XS[2]);
        }
        // walking: the floor is the walkway; the terraces, stairs and bridges are solids on it; under a crossing the street is a lid
        const mid = (sm.s[i] + sm.s[j]) / 2,
          lid = inCross(mid) && !inStairZone(mid, mid);
        addPit(
          sm.x[i],
          sm.y[i],
          sm.x[j],
          sm.y[j],
          XS[2] - 0.05,
          ya,
          yb,
          lid ? dS(i) + 0.02 : null,
          lid ? dS(j) + 0.02 : null
        );
      }
      // the arcades, in straight pieces of two bays
      const cuts = [0];
      for (let i = 1; i < n; i++) if (sm.s[i] - sm.s[cuts[cuts.length - 1]] >= 8.8 || i === n - 1) cuts.push(i);
      for (let c = 0; c < cuts.length - 1; c++) {
        const i0 = cuts[c],
          i1 = cuts[c + 1],
          Fc0 = F(i0),
          len0 = sm.s[i1] - sm.s[i0],
          sa0 = sm.s[i0],
          sb0 = sm.s[i1],
          yb = (dS(i0) + dS(i1)) / 2 - E.d,
          hh = hash2(i0 * 3.7 + sm.x[0], sm.y[0]);
        for (const sg of [-1, 1])
          for (let L = 0; L < 3; L++)
            // the riser stops where a crossing garden avenue's lower steps begin
            for (const [pa, pb] of sub(sa0, sb0, gCut(sg * XS[L], XS[L]))) {
              const x = XS[L],
                y0 = yb + L * LV,
                y1 = y0 + LV,
                Fc = (u, v) => Fc0(u + pa - sa0, v),
                len = pb - pa,
                sa = pa,
                sb = pb,
                nb = Math.max(1, Math.round(len / 4.4)),
                bw = len / nb;
              const sh = new THREE.Shape();
              sh.moveTo(0, 0);
              sh.lineTo(len, 0);
              sh.lineTo(len, LV);
              sh.lineTo(0, LV);
              sh.lineTo(0, 0);
              for (let k = 0; k < nb; k++) {
                const x0 = k * bw + 0.6,
                  x1 = (k + 1) * bw - 0.6,
                  r = (x1 - x0) / 2,
                  ys = LV - 0.55 - r;
                if (r < 0.5 || ys < 1.2) continue;
                const hp = new THREE.Path();
                hp.moveTo(x0, 0.05);
                hp.lineTo(x1, 0.05);
                hp.lineTo(x1, ys);
                hp.absarc((x0 + x1) / 2, ys, r, 0, Math.PI, false);
                hp.lineTo(x0, 0.05);
                sh.holes.push(hp);
              }
              const key = L === 1 ? 'ochreR' : pick(['brickP', 'brickR'], hash2(hh * 7 + L, sg));
              extrudeV(sh, 0.6, Fc, sg > 0 ? x : -x - 0.6, y0, key);
              // the gallery behind: its floor, the shopfronts at the back, the ceiling under the terrace above
              const gA = sg * (x + 0.6),
                gB = sg * (x + 2.6);
              flat('travRoof', [Fc(0, gA), Fc(len, gA), Fc(len, gB), Fc(0, gB)], y0 + 0.03);
              wall(pick(['arcR1', 'arcR2', 'arcR3'], hash2(hh + L, sg * 3)), Fc(0, gB), Fc(len, gB), y0, y1, y0);
              wall('loggiaDark', Fc(0, gA), Fc(len, gA), y1 - 0.35, y1 - 0.3, y1);
              // the cornice, the planter on the edge above and the ivy falling over the arches
              box('marble', Fc, 0, len, sg > 0 ? x - 0.25 : -x, sg > 0 ? x : -x + 0.25, y1 - 0.5, y1 - 0.2, 'travRoof');
              // no planter where the stairs come up, nor at street level where a bridge joins
              if (!stairTopIn(sa, sb, L, sg) && !(L === 2 && cross.some(([za, zb]) => za < sb && zb > sa))) {
                box('marble', Fc, 0, len, sg > 0 ? x : -x - 0.85, sg > 0 ? x + 0.85 : -x, y1, y1 + 0.55, 'hedge');
                wall('iron', Fc(0, sg * (x + 0.05)), Fc(len, sg * (x + 0.05)), y1 + 0.55, y1 + 1.1, y1 + 0.55);
                solid(
                  [Fc(0, sg * x), Fc(len, sg * x), Fc(len, sg * (x + 0.85)), Fc(0, sg * (x + 0.85))],
                  y1 - 0.5,
                  y1 + 1.1
                );
                if (hash2(c * 5 + L, sg + hh) > 0.12) {
                  const lv = 1.8 + 1.4 * hash2(c + L * 3, sg * 7);
                  wall(
                    'vine',
                    Fc(0.2, sg * (x - 0.1)),
                    Fc(len - 0.2, sg * (x - 0.1)),
                    y1 - 0.2 - lv,
                    y1 - 0.2,
                    y1 - 0.2 - lv
                  );
                }
              }
              if (L < 2 && hash2(c * 3 + L, sg * 11) > 0.55) {
                // a small tree in a big pot on the terrace
                const v = sg * (XS[L + 1] - 1.0);
                box('pot', Fc, len / 2 - 0.45, len / 2 + 0.45, v - 0.45, v + 0.45, y1, y1 + 0.8, 'hedge');
                box('hedge', Fc, len / 2 - 0.8, len / 2 + 0.8, v - 0.8, v + 0.8, y1 + 1.3, y1 + 2.6, 'hedge');
              }
            }
        // the stepped ground the terraces stand on (walkable), the gallery ceilings
        for (const sg of [-1, 1]) {
          for (let L = 1; L <= 2; L++) {
            const va = sg * XS[L - 1],
              vb = sg * XS[L];
            for (const [pa, pb] of sub(sa0, sb0, gCut((va + vb) / 2, XS[L - 1]))) {
              const u0 = pa - sa0,
                u1 = pb - sa0;
              solid([Fc0(u0, va), Fc0(u1, va), Fc0(u1, vb), Fc0(u0, vb)], yb - 0.5, yb + L * LV);
            }
          }
          // the edge of the cut: a planter and railing to lean on, but where a street crosses only the street's surface
          for (const [pa, pb] of sub(sa0, sb0, gCut(sg * (XS[2] + 0.3), XS[2]))) {
            const u0 = pa - sa0,
              u1 = pb - sa0;
            solid(
              [Fc0(u0, sg * XS[2]), Fc0(u1, sg * XS[2]), Fc0(u1, sg * (XS[2] + 0.6)), Fc0(u0, sg * (XS[2] + 0.6))],
              yb - 0.5,
              yb + E.d + (cross.some(([za, zb]) => za < pb && zb > pa) ? 0 : 1.1)
            );
          }
        }
      }
      /* a bridge for every street that crosses or meets the avenue, as wide as the street and turned with it: a stone
         vault from wall to wall, paved on top, a parapet along each edge, ivy hanging under; the garden runs on below */
      /* every street that crosses or ends at the avenue gets its own bridge, even where several fall in one stretch
         under the street level (one vault for the whole stretch left the others' road floating over the garden) */
      const sites = [];
      for (const [z0, z1] of cross) {
        const ia = near(z0),
          ib = near(z1);
        let x0 = Infinity,
          x1 = -Infinity,
          y0 = Infinity,
          y1 = -Infinity;
        for (let j = ia; j <= ib; j++) {
          x0 = Math.min(x0, sm.x[j]);
          x1 = Math.max(x1, sm.x[j]);
          y0 = Math.min(y0, sm.y[j]);
          y1 = Math.max(y1, sm.y[j]);
        }
        const found = [];
        for (const q of W3.profiles) {
          if (q === o || q.p.kind === 'rail' || q.p.level !== 'ground' || EXC[q.p.kind]) continue;
          const qs = q.pr.sm,
            Kq = KINDS[q.p.kind],
            lim = Kq.road / 2 + Kq.walk + 0.5;
          let bd = Infinity,
            bi = -1,
            bk = -1;
          for (let k = 0; k < qs.n; k++) {
            if (qs.x[k] < x0 - 40 || qs.x[k] > x1 + 40 || qs.y[k] < y0 - 40 || qs.y[k] > y1 + 40) continue;
            for (let j = ia; j <= ib; j++) {
              const dd = (qs.x[k] - sm.x[j]) ** 2 + (qs.y[k] - sm.y[j]) ** 2;
              if (dd < bd) {
                bd = dd;
                bi = j;
                bk = k;
              }
            }
          }
          if (bi < 0) continue;
          if (Math.sqrt(bd) < lim) {
            found.push([bi, q, bk]);
            continue;
          }
          // a street that ends short of the avenue, as excCross counts it
          for (const e of [0, qs.n - 1]) {
            let ed = Infinity,
              ej = -1;
            for (let j = ia; j <= ib; j++) {
              const dd = Math.hypot(qs.x[e] - sm.x[j], qs.y[e] - sm.y[j]);
              if (dd < ed) {
                ed = dd;
                ej = j;
              }
            }
            if (ed < tot + 12) {
              found.push([ej, q, e]);
              break;
            }
          }
        }
        if (!found.length) found.push([near((z0 + z1) / 2), null, 0]);
        for (const f of found) sites.push([z0, z1, ...f]);
      }
      // a bridge's band along the avenue: u from uL(v) to uR(v) about sample i, turned with its street
      const siteBand = ([z0, z1, i, bq, bk]) => {
        const cx = sm.x[i],
          cz = sm.y[i],
          ax = sm.ny[i],
          az = -sm.nx[i],
          nx = sm.nx[i],
          nz = sm.ny[i];
        let uL = () => z0 - sm.s[i],
          uR = () => z1 - sm.s[i];
        if (bq) {
          const qs = bq.pr.sm,
            k = bk,
            Kq = KINDS[bq.p.kind],
            // a metre beyond the street's walks: the level road's cut floor reaches that far and must not show from below
            hw = Kq.road / 2 + Kq.walk + 1.3,
            // across the street (its normal), in the avenue's frame
            apt = ax * qs.nx[k] + az * qs.ny[k],
            npt = nx * qs.nx[k] + nz * qs.ny[k],
            off = (cx - qs.x[k]) * qs.nx[k] + (cz - qs.y[k]) * qs.ny[k];
          if (Math.abs(apt) > 0.35) {
            const ua = v => (-hw - off - v * npt) / apt,
              ub = v => (hw - off - v * npt) / apt;
            // only if the street's line meets the avenue within the stretch it was found in (a street that ends short
            // of the avenue at a slant would otherwise put its bridge far along the garden)
            const mid = sm.s[i] + (Math.min(ua(0), ub(0)) + Math.max(ua(0), ub(0))) / 2;
            if (mid > z0 - 1 && mid < z1 + 1) {
              uL = v => Math.min(ua(v), ub(v));
              uR = v => Math.max(ua(v), ub(v));
            }
          }
        }
        return { uL, uR };
      };
      const spans = sites.map(st => {
        const b = siteBand(st);
        return [sm.s[st[2]] + b.uL(0), sm.s[st[2]] + b.uR(0)];
      });
      /* a parapet edge is built only where the cut lies open beside the bridge: not beyond the avenue's ends, nor on
         another bridge's deck (at a junction several streets cross at once) */
      const edgeOpen = (sE, me) =>
        sE > L0 + 0.3 && sE < L1 - 0.3 && !spans.some((sp, k) => k !== me && sE > sp[0] + 0.3 && sE < sp[1] - 0.3);
      sites.forEach((site, me) => {
        const [z0, z1, i] = site,
          Fz = F(i),
          yb = dS(i) - E.d,
          h = XS[2],
          Hb = E.d,
          ax = sm.ny[i],
          az = -sm.nx[i],
          { uL, uR } = siteBand(site);
        const y = dS(i) + 0.06;
        if (inStairZone(z0, z1)) {
          /* beside the quay stair: a stone deck on each side over the terraces, a parapet along the stair */
          for (const sg of [-1, 1]) {
            const va = sg * SW,
              vb = sg * h,
              c0 = Fz(uL(va), va),
              c1 = Fz(uR(va), va),
              c2 = Fz(uR(vb), vb),
              c3 = Fz(uL(vb), vb),
              ring = sg > 0 ? [c0, c1, c2, c3] : [c3, c2, c1, c0];
            const tuv = q => [q[0] / 8, q[1] / 8];
            quad('R:streetRV', P3(ring[0], y), P3(ring[1], y), P3(ring[2], y), P3(ring[3], y), ...ring.map(tuv));
            quad(
              'R:streetRV',
              P3(ring[3], y),
              P3(ring[2], y),
              P3(ring[1], y),
              P3(ring[0], y),
              ...[3, 2, 1, 0].map(k => tuv(ring[k]))
            );
            flat('travRoof', ring, dS(i) - 0.7);
            flat('travRoof', ring.slice().reverse(), dS(i) - 0.7);
            solid(ring, dS(i) - 0.7, dS(i));
            for (const [A, B] of [
              [c1, c0],
              [c0, c3],
              [c2, c1]
            ])
              for (const [P, Q] of [
                [A, B],
                [B, A]
              ])
                quad(
                  'W:blockStone',
                  P3(P, dS(i) - 0.7),
                  P3(Q, dS(i) - 0.7),
                  P3(Q, y),
                  P3(P, y),
                  [0, 0],
                  [Math.hypot(Q[0] - P[0], Q[1] - P[1]) / 4, 0],
                  [Math.hypot(Q[0] - P[0], Q[1] - P[1]) / 4, 0.19],
                  [0, 0.19]
                );
            // carried on the stair side by a stone wall from the floor, beside the stair's cheek
            const qz = qA && z0 < L0 + STAIR ? qA : qB,
              vw = sg * (SW + 0.6),
              w0 = Fz(uL(va), va),
              w1 = Fz(uR(va), va),
              w2 = Fz(uR(vw), vw),
              w3 = Fz(uL(vw), vw),
              yw = qz.yBase,
              L4 = Math.hypot(w1[0] - w0[0], w1[1] - w0[1]) / 4;
            for (const [P, Q] of [
              [w0, w1],
              [w2, w3],
              [w1, w2],
              [w3, w0]
            ]) {
              quad(
                'W:blockStone',
                P3(P, yw),
                P3(Q, yw),
                P3(Q, dS(i) - 0.7),
                P3(P, dS(i) - 0.7),
                [0, yw / 4],
                [L4, yw / 4],
                [L4, (dS(i) - 0.7) / 4],
                [0, (dS(i) - 0.7) / 4]
              );
              quad(
                'W:blockStone',
                P3(Q, yw),
                P3(P, yw),
                P3(P, dS(i) - 0.7),
                P3(Q, dS(i) - 0.7),
                [L4, yw / 4],
                [0, yw / 4],
                [0, (dS(i) - 0.7) / 4],
                [L4, (dS(i) - 0.7) / 4]
              );
            }
            solid([w0, w1, w2, w3], yw, dS(i));
            const Pa = c0,
              Pb = c1;
            wall('marble', sg > 0 ? Pa : Pb, sg > 0 ? Pb : Pa, dS(i), dS(i) + 1.0, dS(i));
            wall('marble', sg > 0 ? Pb : Pa, sg > 0 ? Pa : Pb, dS(i), dS(i) + 1.0, dS(i));
            solid(
              [Pa, Pb, Fz(uR(va + sg * 0.3), va + sg * 0.3), Fz(uL(va + sg * 0.3), va + sg * 0.3)],
              dS(i) - 1,
              dS(i) + 1.0
            );
            // the street's own edges, as on a whole bridge
            for (const [A, B, d] of [
              [c0, c3, -0.5],
              [c1, c2, 0.5]
            ]) {
              if (!edgeOpen(sm.s[i] + (d < 0 ? uL(0) : uR(0)) + d, me)) continue;
              const Ao = [A[0] + ax * d, A[1] + az * d],
                Bo = [B[0] + ax * d, B[1] + az * d];
              wall('marble', A, B, dS(i), dS(i) + 1.0, dS(i));
              wall('marble', Bo, Ao, dS(i), dS(i) + 1.0, dS(i));
              flat('travRoof', [A, B, Bo, Ao], dS(i) + 1.0);
              solid([A, B, Bo, Ao], dS(i) - 1, dS(i) + 1.0);
            }
          }
          return;
        }
        const len = uR(0) - uL(0);
        const sh = new THREE.Shape();
        sh.moveTo(-h, Hb - 4.2);
        sh.lineTo(-h, Hb);
        sh.lineTo(h, Hb);
        sh.lineTo(h, Hb - 4.2);
        sh.quadraticCurveTo(0, Hb + 1.0, -h, Hb - 4.2);
        extrudeV(sh, len, (xx, zz) => Fz(uL(xx) + zz, xx), 0, yb, 'blockStone');
        const c0 = Fz(uL(-h), -h),
          c1 = Fz(uR(-h), -h),
          c2 = Fz(uR(h), h),
          c3 = Fz(uL(h), h);
        quad(
          'R:streetRV',
          P3(c0, y),
          P3(c1, y),
          P3(c2, y),
          P3(c3, y),
          [0, 0],
          [len / 8, 0],
          [len / 8, (2 * h) / 8],
          [0, (2 * h) / 8]
        );
        // parapets on the two edges, 0.5 m thick, 1 m high
        for (const [A, B, d] of [
          [c0, c3, -0.5],
          [c1, c2, 0.5]
        ]) {
          if (!edgeOpen(sm.s[i] + (d < 0 ? uL(0) : uR(0)) + d, me)) continue;
          const Ao = [A[0] + ax * d, A[1] + az * d],
            Bo = [B[0] + ax * d, B[1] + az * d];
          wall('marble', A, B, dS(i), dS(i) + 1.0, dS(i));
          wall('marble', Bo, Ao, dS(i), dS(i) + 1.0, dS(i));
          flat('travRoof', [A, B, Bo, Ao], dS(i) + 1.0);
          solid([A, B, Bo, Ao], dS(i) - 1, dS(i) + 1.0);
          const Av = [A[0] + ax * d * 1.1, A[1] + az * d * 1.1],
            Bv = [B[0] + ax * d * 1.1, B[1] + az * d * 1.1];
          wall('vine', Av, Bv, dS(i) - 2.6, dS(i) - 0.1, dS(i) - 2.6);
        }
      });
      // the stairs: a flight against the riser, rising along the avenue
      for (const st of stairs) {
        const L = st.L,
          i = near(st.s0),
          Fs = F(i),
          y0 = dS(i) - E.d + L * LV,
          N = Math.ceil(LV / 0.18),
          dy = LV / N,
          vin = st.side * (XS[L] - 1.6),
          vout = st.side * (XS[L] - 0.02);
        for (let k = 0; k < N; k++) {
          const u0 = k * 0.3,
            yt = y0 + (k + 1) * dy,
            poly = [Fs(u0, vin), Fs(u0, vout), Fs(u0 + 0.3, vout), Fs(u0 + 0.3, vin)];
          flat('travRoof', poly, yt);
          wall('marble', poly[0], poly[1], yt - dy, yt, yt - dy);
          wall('marble', poly[3], poly[0], y0, yt, y0);
          solid(poly, y0 - 0.2, yt);
        }
        wall('iron', Fs(0, vin), Fs(N * 0.3, vin), y0 + 0.9, y0 + LV + 1.0, y0 + 0.9);
      }
      // stone footbridges at the lower levels, ivy hanging from them
      for (const fb of fbs) {
        const i = near(fb.s0),
          Fb = F(i),
          h = XS[fb.L - 1],
          yb = dS(i) - E.d,
          Hb = fb.L * LV + 0.25,
          ptX = (xx, zz) => Fb(zz - 1.5, xx);
        const sh = new THREE.Shape();
        sh.moveTo(-h - 0.4, Hb - 1.8);
        sh.lineTo(-h - 0.4, Hb);
        sh.lineTo(h + 0.4, Hb);
        sh.lineTo(h + 0.4, Hb - 1.8);
        sh.quadraticCurveTo(0, Hb + 0.1, -h - 0.4, Hb - 1.8);
        extrudeV(sh, 3, ptX, 0, yb, 'marble');
        for (const u of [-1.5, 1.5]) {
          wall('iron', Fb(u, -h), Fb(u, h), yb + Hb, yb + Hb + 1.05, yb + Hb);
          wall(
            'vine',
            Fb(u + (u < 0 ? -0.05 : 0.05), -h + 0.3),
            Fb(u + (u < 0 ? -0.05 : 0.05), h - 0.3),
            yb + Hb - 2.2,
            yb + Hb - 0.1,
            yb + Hb - 2.2
          );
        }
        quad(
          'R:walkRV',
          P3(Fb(-1.5, -h), yb + Hb + 0.01),
          P3(Fb(1.5, -h), yb + Hb + 0.01),
          P3(Fb(1.5, h), yb + Hb + 0.01),
          P3(Fb(-1.5, h), yb + Hb + 0.01),
          [0, 0],
          [1.5, 0],
          [1.5, h],
          [0, h]
        );
        solid([Fb(-1.5, -h - 0.4), Fb(1.5, -h - 0.4), Fb(1.5, h + 0.4), Fb(-1.5, h + 0.4)], yb + Hb - 0.6, yb + Hb);
        for (const u of [-1.55, 1.45])
          solid([Fb(u, -h), Fb(u + 0.1, -h), Fb(u + 0.1, h), Fb(u, h)], yb + Hb, yb + Hb + 1.05);
      }
      // the two ends: a wall across with a grand stair down the middle
      for (const [i, dir] of [
        [0, -1],
        [n - 1, 1]
      ]) {
        const A = PV(i, -XS[2]),
          B = PV(i, XS[2]),
          Ao = F(i)(dir * 0.6, -XS[2]),
          Bo = F(i)(dir * 0.6, XS[2]);
        // an end inside a crossing garden avenue's pit stays open into it
        if (gx.length && gCut(0, XS[2]).some(([a, b]) => sm.s[i] > a - 1 && sm.s[i] < b + 1)) continue;
        wall('brickP', A, B, dS(i) - E.d - 0.2, dS(i), dS(i) - E.d);
        if (!(i === 0 ? qA : qB)) {
          // under a street that crosses the end the wall stops at the street's surface: no parapet standing in the road
          const covered = inCross(sm.s[i]);
          solid([A, B, Bo, Ao], dS(i) - E.d - 0.5, covered ? dS(i) : dS(i) + 1.1);
          if (!covered) wall('marble', A, B, dS(i), dS(i) + 1, dS(i));
          continue;
        }
        /* the quay end: two flights up the middle of the walkway with a landing between, arriving where the walkway
           over the river starts. Each side: a stone cheek wall from the floor, a stone parapet on it and an iron rail. */
        const q = i === 0 ? qA : qB,
          ie = q.ie,
          Fs = F(ie),
          { yF, yBase, yTop, N, dy, half, total } = q,
          W = SW,
          T = 0.3, // the parapet's thickness, inside the stair's width
          u = k => -dir * total + dir * (k * SRUN + (k >= half ? SLAND : 0)),
          stoneQ = (P, Q, ya, yb, za, zb) => {
            // a stone face from P (ya at the foot, yb at the top) to Q (za, zb), both ways round, 4 m to a tile
            const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]) / 4;
            quad(
              'W:blockStone',
              P3(P, ya),
              P3(Q, za),
              P3(Q, zb),
              P3(P, yb),
              [0, ya / 4],
              [L, za / 4],
              [L, zb / 4],
              [0, yb / 4]
            );
            quad(
              'W:blockStone',
              P3(Q, za),
              P3(P, ya),
              P3(P, yb),
              P3(Q, zb),
              [L, za / 4],
              [0, ya / 4],
              [0, yb / 4],
              [L, zb / 4]
            );
          };
        for (let k = 0; k < N; k++) {
          const ua = u(k),
            ub = ua + dir * SRUN,
            yt = yF + (k + 1) * dy,
            poly = [Fs(ua, -W + T), Fs(ua, W - T), Fs(ub, W - T), Fs(ub, -W + T)];
          flat('travRoof', dir > 0 ? poly : poly.slice().reverse(), yt);
          wall('marble', dir > 0 ? poly[1] : poly[0], dir > 0 ? poly[0] : poly[1], yt - dy, yt, yt - dy);
          solid([Fs(ua, -W), Fs(ua, W), Fs(ub, W), Fs(ub, -W)], yBase, yt);
          for (const sg of [-1, 1])
            solid([Fs(ua, sg * (W - T)), Fs(ua, sg * W), Fs(ub, sg * W), Fs(ub, sg * (W - T))], yt, yt + 1.1);
          if (k === half - 1) {
            const lp = [Fs(ub, -W + T), Fs(ub, W - T), Fs(ub + dir * SLAND, W - T), Fs(ub + dir * SLAND, -W + T)];
            flat('travRoof', dir > 0 ? lp : lp.slice().reverse(), yt);
            solid([Fs(ub, -W), Fs(ub, W), Fs(ub + dir * SLAND, W), Fs(ub + dir * SLAND, -W)], yBase, yt);
            for (const sg of [-1, 1])
              solid(
                [
                  Fs(ub, sg * (W - T)),
                  Fs(ub, sg * W),
                  Fs(ub + dir * SLAND, sg * W),
                  Fs(ub + dir * SLAND, sg * (W - T))
                ],
                yt,
                yt + 1.1
              );
          }
        }
        // the stair's front at its foot
        stoneQ(Fs(u(0), -W), Fs(u(0), W), yBase, yBase, yF + 0.6, yF + 0.6);
        flat('travRoof', [Fs(u(0), -W), Fs(u(0), W), Fs(u(0) + dir * 0.02, W), Fs(u(0) + dir * 0.02, -W)], yF + 0.6);
        // the cheeks and parapets, flight by flight: the stone runs from the floor to 0.6 m over the steps, the rail above
        const yL = yF + half * dy,
          runs = [
            [u(0), u(half - 1) + dir * SRUN, yF, yL],
            [u(half - 1) + dir * SRUN, u(half), yL, yL],
            [u(half), u(N - 1) + dir * SRUN, yL, yTop]
          ];
        for (const sg of [-1, 1])
          for (const [a0, a1, ya, yb] of runs) {
            const Po = Fs(a0, sg * W),
              Qo = Fs(a1, sg * W),
              Pi = Fs(a0, sg * (W - T)),
              Qi = Fs(a1, sg * (W - T));
            stoneQ(Po, Qo, yBase, ya + 0.6, yBase, yb + 0.6); // the outer face, down to the floor
            stoneQ(Pi, Qi, ya, ya + 0.6, yb, yb + 0.6); // the inner face, over the treads
            quad('R:travRoof', P3(Po, ya + 0.6), P3(Qo, yb + 0.6), P3(Qi, yb + 0.6), P3(Pi, ya + 0.6), Z2, Z2, Z2, Z2);
            quad('R:travRoof', P3(Pi, ya + 0.6), P3(Qi, yb + 0.6), P3(Qo, yb + 0.6), P3(Po, ya + 0.6), Z2, Z2, Z2, Z2);
            const Pr = Fs(a0, sg * (W - T / 2)),
              Qr = Fs(a1, sg * (W - T / 2)),
              L = Math.hypot(Qr[0] - Pr[0], Qr[1] - Pr[1]);
            for (const [P, Q, l0, l1] of [
              [Pr, Qr, 0, L],
              [Qr, Pr, L, 0]
            ]) {
              const y1 = P === Pr ? ya : yb,
                y2 = P === Pr ? yb : ya;
              quad(
                'W:iron',
                P3(P, y1 + 0.6),
                P3(Q, y2 + 0.6),
                P3(Q, y2 + 1.1),
                P3(P, y1 + 1.1),
                [l0, 0],
                [l1, 0],
                [l1, 0.5],
                [l0, 0.5]
              );
            }
          }
        // where the stair comes up short of the end (under the embankment's pavement), a wall across behind it
        if (ie !== i) wall('brickP', PV(ie, -XS[2]), PV(ie, XS[2]), dS(ie) - E.d - 0.2, dS(ie), dS(ie) - E.d);
        // the end of the cut either side of the stair: the wall up to street level, a parapet on it
        for (const sg of [-1, 1]) {
          const P1 = PV(ie, sg * W),
            P2 = PV(ie, sg * XS[2]);
          wall('marble', sg < 0 ? P2 : P1, sg < 0 ? P1 : P2, dS(ie), dS(ie) + 1, dS(ie));
          solid([P1, P2, F(ie)(dir * 0.6, sg * XS[2]), F(ie)(dir * 0.6, sg * W)], dS(ie) - E.d - 0.5, dS(ie) + 1.1);
        }
        // where the stair arrives above the street (at the walkway's deck), its sides are closed in stone
        if (yTop > dS(ie) + 0.1)
          for (const sg of [-1, 1])
            stoneQ(PV(ie, sg * W), PV(ie, sg * (W + 0.6)), dS(ie), yTop + 0.6, dS(ie), yTop + 0.6);
      }
    };
    for (const o of W3.profiles) {
      const p = o.p,
        E = EXC[p.kind];
      if (!E) continue;
      if (E.garden) {
        gardenVia(o);
        continue;
      }
      const pr = o.pr,
        sm = pr.sm,
        K = KINDS[p.kind],
        H2 = E.w / 2,
        tot = K.road / 2 + K.walk,
        kind = p.kind;
      const F = i => (u, v) => [sm.x[i] + sm.ny[i] * u + sm.nx[i] * v, sm.y[i] - sm.nx[i] * u + sm.ny[i] * v];
      const PV = (i, v) => F(i)(0, v),
        dS = i => pr.d[i],
        yF = i => Math.max(pr.d[i] - E.d, WATER + 0.8);
      for (const run of excRuns(p, sm)) {
        const [a, b] = run,
          cov = i => excCovered(run, i),
          // the passages under crossing streets, as [s0, s1] along the street
          covS = (run.cover || []).map(([c0, c1]) => [sm.s[c0], sm.s[c1]]),
          inCov = (s, pad = 0) => covS.some(([c0, c1]) => s > c0 - pad && s < c1 + pad);
        const near = s => {
          let lo = a,
            hi = b;
          while (hi - lo > 1) {
            const m = (lo + hi) >> 1;
            if (sm.s[m] <= s) lo = m;
            else hi = m;
          }
          return Math.abs(sm.s[lo] - s) <= Math.abs(sm.s[hi] - s) ? lo : hi;
        };
        const at = (s, v) => {
          const i = near(s);
          return F(i)(s - sm.s[i], v);
        };
        if (kind === 'trench') trenchMats();
        // the shops' arches along each side, counted from the run's start: every third a window into the old city,
        // one in five (where no window) a street counter (88-trench-life.js; Nicolas, 20 Dec 2026)
        const archN = { '-1': 0, 1: 0 },
          counters = [];
        const stairs = kind === 'glassvia' ? [] : excStairs(p, sm, a, b, run),
          bridges = [];
        // footbridges every 46 m, none within 12 m of a crossing street (that street is the bridge there)
        if (kind === 'trench')
          for (let s0 = sm.s[a] + 31; s0 < sm.s[b] - 7; s0 += 46) if (!inCov(s0, 12)) bridges.push(s0);
        const inStair = (s, side, pad) =>
          stairs.some(st => (side === 0 || st.side === side) && s > st.s0 - pad && s < st.s0 + st.L + pad);
        const gapAt = (s, side) =>
          bridges.some(q => Math.abs(q - s) < 2.2) ||
          stairs.some(st => st.side === side && s > st.s0 + st.L - 3.2 && s < st.s0 + st.L + 1);
        // floor, pits and the street-level surfaces
        for (let i = a; i < b; i++) {
          const j = i + 1,
            fa = yF(i),
            fb = yF(j),
            A0 = PV(i, -H2),
            A1 = PV(i, H2),
            B0 = PV(j, -H2),
            B1 = PV(j, H2),
            sa = sm.s[i] / 4,
            sb = sm.s[j] / 4;
          const fkey = kind === 'glassvia' && ((sm.s[i] / 9) | 0) % 3 === 1 ? 'R:mosaic' : 'R:basaltV';
          quad(
            fkey,
            P3(A0, fa),
            P3(B0, fb),
            P3(B1, fb),
            P3(A1, fa),
            [-H2 / 4, sa],
            [-H2 / 4, sb],
            [H2 / 4, sb],
            [H2 / 4, sa]
          );
          addPit(
            sm.x[i],
            sm.y[i],
            sm.x[j],
            sm.y[j],
            kind === 'trench' ? H2 - 0.05 : H2 + 0.05,
            fa,
            fb,
            kind === 'trench' && !cov(i) ? null : dS(i) + 0.02,
            kind === 'trench' && !cov(i) ? null : dS(j) + 0.02
          );
          for (const sg of [-1, 1]) {
            const v0 = sg * H2,
              v1 = sg * tot,
              ya = dS(i) + 0.07,
              yb = dS(j) + 0.07;
            // under a crossing street its own paving lies on top
            if (kind === 'crypto' || cov(i)) continue;
            quad(
              'R:walkRV',
              P3(PV(i, v0), ya),
              P3(PV(j, v0), yb),
              P3(PV(j, v1), yb),
              P3(PV(i, v1), ya),
              [0, sm.s[i] / 2],
              [0, sm.s[j] / 2],
              [K.walk / 2, sm.s[j] / 2],
              [K.walk / 2, sm.s[i] / 2]
            );
          }
          if (kind === 'crypto') {
            // the street over the vault: paved right across, except where a stair goes down; walkable at the top
            const mid = (sm.s[i] + sm.s[j]) / 2,
              cut = stairs.find(st => mid > st.s0 && mid < st.s0 + st.L);
            const spans = cut
              ? cut.side > 0
                ? [
                    [-tot, H2 - 2.35],
                    [H2 - 0.1, tot]
                  ]
                : [
                    [-tot, -H2 + 0.1],
                    [-H2 + 2.35, tot]
                  ]
              : [[-tot, tot]];
            for (const [v0, v1] of spans)
              quad(
                'R:streetRV',
                P3(PV(i, v0), dS(i) + 0.07),
                P3(PV(j, v0), dS(j) + 0.07),
                P3(PV(j, v1), dS(j) + 0.07),
                P3(PV(i, v1), dS(i) + 0.07),
                [v0 / 8, sm.s[i] / 8],
                [v0 / 8, sm.s[j] / 8],
                [v1 / 8, sm.s[j] / 8],
                [v1 / 8, sm.s[i] / 8]
              );
          }
          if (kind === 'glassvia') {
            quad(
              'R:glassDeck',
              P3(A0, dS(i) + 0.04),
              P3(B0, dS(j) + 0.04),
              P3(B1, dS(j) + 0.04),
              P3(A1, dS(i) + 0.04),
              Z2,
              Z2,
              Z2,
              Z2
            );
          }
        }
        // walls in straight chunks of about 7 m
        const cuts = [a];
        for (let i = a + 1; i <= b; i++)
          if (sm.s[i] - sm.s[cuts[cuts.length - 1]] >= 7 || i === b || cov(i) !== cov(i - 1)) cuts.push(i);
        for (let c = 0; c < cuts.length - 1; c++) {
          const i0 = cuts[c],
            i1 = cuts[c + 1],
            fl = Math.min(yF(i0), yF(i1)),
            top = Math.max(dS(i0), dS(i1)),
            mid = (sm.s[i0] + sm.s[i1]) / 2,
            hh = hash2(i0 * 7 + 3, sm.x[a]);
          for (const sg of [-1, 1]) {
            const A = PV(i0, sg * H2),
              B = PV(i1, sg * H2),
              Ao = PV(i0, sg * (H2 + 0.6)),
              Bo = PV(i1, sg * (H2 + 0.6));
            if (kind === 'trench') {
              const shop = pick(['arcR1', 'arcR3', 'arcR2'], hash2(hh, sg));
              wall(shop, A, B, fl - 0.2, fl + 4.8, fl);
              if (cov(i0))
                // under a crossing street the brick only reaches the vault's springing
                wall('brickP', A, B, fl + 4.8, Math.max(yF(i0), yF(i1)) + 4.9, fl + 4.8);
              else {
                // in the open, the band over the shops shows the dig: tufa, net-pattern stone, brick courses
                const u0 = sm.s[i0] / 4,
                  u1 = sm.s[i1] / 4,
                  vt = (top - fl - 4.8) / 1.7;
                quad(
                  'W:trStrata',
                  P3(A, fl + 4.8),
                  P3(B, fl + 4.8),
                  P3(B, top),
                  P3(A, top),
                  [u0, 0],
                  [u1, 0],
                  [u1, vt],
                  [u0, vt]
                );
                // an inscription slab every ninth chunk, on alternate sides
                if (c % 9 === 4 && (c % 18 === 4) === sg > 0 && sm.s[i1] - sm.s[i0] > 5)
                  decal('trInscr', F(i0), 0.5, 4.5, sg * (H2 - 0.03), fl + 5.25, fl + 6.0, sg > 0 ? -1 : 1);
              }
              const len = Math.hypot(B[0] - A[0], B[1] - A[1]),
                nb = Math.max(1, Math.round(len / 3.6)),
                aw = len / nb;
              for (let k = 0; k < nb; k++) {
                const n = archN[sg]++,
                  uc = (k + 0.5) * aw,
                  sc = sm.s[i0] + uc;
                if (inStair(sc, sg, 1.5) || bridges.some(q => Math.abs(q - sc) < 2.5)) continue;
                if (n % 3 === 1) {
                  const kindW = ['trVit', 'trDig', 'trFres'][Math.floor(hash2(sc, sg * 3.1) * 3) % 3],
                    hw = (0.64 * aw) / 0.84 / 2;
                  decal(kindW, F(i0), uc - hw, uc + hw, sg * (H2 - 0.03), fl + 0.02, fl + 4.15, sg > 0 ? -1 : 1);
                  if (kindW === 'trDig') {
                    // the half-buried column: a rubble mound, three drums standing, its capital fallen beside it
                    const pt = (u, v) => F(i0)(u, v),
                      vc = sg * (H2 - 0.55);
                    box(
                      'blockStone',
                      pt,
                      uc - hw * 0.8,
                      uc + hw * 0.8,
                      vc - 0.35,
                      vc + 0.35,
                      fl,
                      fl + 0.5,
                      'blockStone'
                    );
                    column(pt, uc, vc, fl + 0.5, fl + 0.5 + 2.2 + hash2(sc, 7) * 0.8, 0.32);
                    box(
                      'marble',
                      pt,
                      uc + 0.5,
                      uc + 1.0,
                      vc - 0.3 * sg - 0.25,
                      vc - 0.3 * sg + 0.25,
                      fl,
                      fl + 0.45,
                      'travRoof'
                    );
                  }
                } else if (n % 5 === 3) {
                  // a street counter: inlaid marble front, three jars sunk in the top, steam, a hologram menu
                  const pt = (u, v) => F(i0)(u, v),
                    vi = sg * (H2 - 1.15),
                    vo = sg * (H2 - 0.05),
                    ua = uc - 1.4,
                    ub = uc + 1.4;
                  box('marble', pt, ua, ub, Math.min(vi, vo), Math.max(vi, vo), fl, fl + 1.0, 'travRoof');
                  decal('trInlay', pt, ua + 0.02, ub - 0.02, vi - sg * 0.01, fl + 0.06, fl + 0.94, sg > 0 ? -1 : 1);
                  solid([pt(ua, vi), pt(ub, vi), pt(ub, vo), pt(ua, vo)], fl - 0.2, fl + 1.0);
                  for (const du of [-0.9, 0, 0.9]) {
                    const r = ring(pt, uc + du, sg * (H2 - 0.6), 0.24, 10, fl + 1.012).map(q => [q[0], q[2]]);
                    flat('trJar', r, fl + 1.012);
                    if (hash2(sc + du, 11) > 0.35) {
                      const q = pt(uc + du, sg * (H2 - 0.6));
                      trenchPuff(q[0], fl + 1.35, q[1], 0.2);
                      trenchPuff(q[0] + 0.06, fl + 1.7, q[1] + 0.04, 0.26);
                    }
                  }
                  decal('trMenu', pt, uc - 1.1, uc + 1.1, sg * (H2 - 0.45), fl + 2.45, fl + 3.55, sg > 0 ? -1 : 1);
                  counters.push([sc, sg]);
                }
              }
              if (!inStair(mid, sg, 0)) {
                const ai = PV(i0, sg * (H2 - 0.06)),
                  bi = PV(i1, sg * (H2 - 0.06));
                neonQuad(hh > 0.5 ? 'neonT' : 'neonP', ai, bi, fl + 4.95, fl + 5.15);
              }
            } else if (kind === 'glassvia') {
              wall('ashlar', A, B, fl - 0.2, top, fl);
            } else {
              wall('marble', A, B, fl - 0.2, top, fl);
              if (!inStair(mid, sg, 1))
                decal(
                  'trades',
                  F(i0),
                  0.6,
                  sm.s[i1] - sm.s[i0] - 0.6,
                  sg * (H2 - 0.04),
                  fl + 0.9,
                  fl + 3.0,
                  sg > 0 ? -1 : 1,
                  R2SIGNS.cell('trades', ((i0 * 3 + (sg > 0 ? 1 : 0)) | 0) % TRADES.length)
                );
            }
            const par =
              kind === 'trench' && !gapAt(mid, sg) && !cov(i0)
                ? 1.0
                : kind === 'crypto' && stairs.some(st => st.side === sg && mid > st.s0 && mid < st.s0 + st.L)
                  ? 1.0
                  : 0;
            solid([A, B, Bo, Ao], fl - 0.5, top + (par ? 1.3 : 0));
            if (par) {
              const pA = PV(i0, sg * (H2 + 0.05)),
                pB = PV(i1, sg * (H2 + 0.05)),
                qA = PV(i0, sg * (H2 + 0.35)),
                qB = PV(i1, sg * (H2 + 0.35));
              wall('marble', pA, pB, top, top + 1, top);
              wall('marble', qA, qB, top, top + 1, top);
              flat('travRoof', [pA, pB, qB, qA], top + 1);
              if (hash2(i0, sg * 5) > 0.6)
                box(
                  'pot',
                  frame(...PV(i0, sg * (H2 + 0.2)), 0),
                  -0.25,
                  0.25,
                  -0.25,
                  0.25,
                  top + 1,
                  top + 1.45,
                  hash2(i0, 3) > 0.5 ? 'flowerR' : 'flowerP'
                );
            }
          }
        }
        // ends of the run
        for (const [i, dir] of [
          [a, -1],
          [b, 1]
        ]) {
          const A = PV(i, -H2),
            B = PV(i, H2),
            Ao = F(i)(dir * 0.6, -H2),
            Bo = F(i)(dir * 0.6, H2);
          wall(kind === 'crypto' ? 'marble' : 'brickP', A, B, yF(i) - 0.2, dS(i), yF(i));
          solid([A, B, Bo, Ao], yF(i) - 0.5, dS(i) + (kind === 'trench' ? 1.3 : 0));
          if (kind === 'trench') {
            wall('marble', A, B, dS(i), dS(i) + 1, dS(i));
            flat('travRoof', [A, B, Bo, Ao], dS(i) + 1);
          }
        }
        // stairs down from the street, against the wall
        for (const st of stairs) {
          const N = 13,
            iT = near(st.s0 + st.L),
            yTop = dS(iT),
            yBot = yF(near(st.s0)),
            dy = (yTop - yBot) / N,
            v0 = st.side * (H2 - 2.25),
            v1 = st.side * (H2 - 0.02);
          for (let j = 0; j < N; j++) {
            const sa = st.s0 + j * 0.9,
              sb = sa + 0.9,
              yt = yBot + (j + 1) * dy,
              poly = [at(sa, v0), at(sa, v1), at(sb, v1), at(sb, v0)];
            flat('travRoof', poly, yt);
            wall('marble', poly[0], poly[1], yt - dy, yt, yt - dy);
            wall('marble', poly[3], poly[0], yBot - 0.2, yt, yBot);
            solid(poly, yBot - 0.3, yt);
          }
          if (kind === 'crypto') {
            // the stairwell: a shaft through the vault, a balustrade round the opening
            W3.pitHoles.push([
              at(st.s0, v0),
              at(st.s0 + st.L, v0),
              at(st.s0 + st.L, st.side * (H2 + 0.2)),
              at(st.s0, st.side * (H2 + 0.2))
            ]);
            const ys = yBot + 3,
              ins = [at(st.s0, v0), at(st.s0 + st.L, v0)],
              outs = [at(st.s0, st.side * (H2 - 0.1)), at(st.s0 + st.L, st.side * (H2 - 0.1))];
            wall('marble', ins[0], ins[1], ys, yTop, ys);
            wall('marble', ins[0], outs[0], ys - 1, yTop, ys);
            for (const [P0, P1] of [
              [ins[0], ins[1]],
              [ins[0], outs[0]],
              [outs[0], outs[1]]
            ]) {
              wall('marble', P0, P1, yTop, yTop + 1, yTop);
              const l = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]),
                nx = ((P1[1] - P0[1]) / l) * 0.25,
                nz = (-(P1[0] - P0[0]) / l) * 0.25;
              const Q = [P0, P1, [P1[0] + nx, P1[1] + nz], [P0[0] + nx, P0[1] + nz]];
              flat('travRoof', Q, yTop + 1);
              solid(Q, yTop - 0.2, yTop + 1.3);
            }
            box(
              'neonG',
              frame(...at(st.s0 + st.L + 0.6, st.side * (H2 - 1.2)), 0),
              -0.2,
              0.2,
              -0.2,
              0.2,
              yTop + 2.2,
              yTop + 2.7,
              null
            );
            box(
              'bronzeP',
              frame(...at(st.s0 + st.L + 0.6, st.side * (H2 - 1.2)), 0),
              -0.07,
              0.07,
              -0.07,
              0.07,
              yTop,
              yTop + 2.2,
              null
            );
          }
        }
        if (kind === 'trench') {
          // the crowd: along the floor, up and down every stair, at the counters (crowd-places.js plTrench)
          const floorL = [];
          for (let s = sm.s[a] + 1; s <= sm.s[b] - 1; s += 2.5) {
            const q = at(s, 0);
            floorL.push([q[0], yF(near(s)) + 0.05, q[1]]);
          }
          const stairL = stairs.map(st => {
            const N = 13,
              iT = near(st.s0 + st.L),
              yTop = dS(iT),
              yBot = yF(near(st.s0)),
              dy = (yTop - yBot) / N,
              v = st.side * (H2 - 1.12),
              P = [[...at(st.s0 - 1.2, v), yBot + 0.05]];
            for (let j = 0; j < N; j++)
              for (const d of [0.2, 0.65]) P.push([...at(st.s0 + j * 0.9 + d, v), yBot + (j + 1) * dy + 0.07]);
            P.push([...at(st.s0 + st.L + 0.5, v), yTop + 0.07]);
            P.push([...at(st.s0 + st.L + 0.5, st.side * (H2 + 1.4)), yTop + 0.07]);
            return P.map(([x, z, y]) => [x, y, z]);
          });
          placesTrench({
            floor: floorL,
            stairs: stairL,
            counters: counters.map(([cs, sg]) => {
              const i = near(cs),
                // as placesFront: the spot behind the counter, the customers on an arc 1.5 m out toward the middle
                q = at(cs, sg * (H2 - 0.4)),
                o = at(cs, 0);
              return [q[0], q[1], yF(i) + 0.05, Math.atan2(o[1] - q[1], o[0] - q[0])];
            })
          });
          /* the passages under the crossing streets: a low segmental vault from the springing over the shop fronts,
             lamps hung from it on rods, bronze ribs every 3 m; an arched face at each end up to the street, with a
             parapet along the street's edge over the open cut */
          const spring = i => yF(i) + 4.8,
            crown = i => Math.max(spring(i) + 0.4, Math.min(spring(i) + 2.2, dS(i) - 0.5));
          const VQ = (ii, t) => {
            const q = PV(ii, Math.cos(t) * H2),
              y = spring(ii) + Math.sin(t) * (crown(ii) - spring(ii));
            return [q[0], y, q[1]];
          };
          const NV = 10;
          for (const [c0, c1] of run.cover || []) {
            for (let i = c0; i < c1; i++)
              for (let k = 0; k < NV; k++) {
                const t0 = (k / NV) * Math.PI,
                  t1 = ((k + 1) / NV) * Math.PI;
                quad('W:marble', VQ(i, t0), VQ(i + 1, t0), VQ(i + 1, t1), VQ(i, t1), Z2, Z2, Z2, Z2);
              }
            for (let s = sm.s[c0] + 1.5; s < sm.s[c1] - 1; s += 3) {
              const i = near(s);
              for (let k = 0; k < NV; k++) {
                const t0 = (k / NV) * Math.PI,
                  t1 = ((k + 1) / NV) * Math.PI,
                  A = VQ(i, t0),
                  B = VQ(i, t1),
                  d = 0.1;
                const off = (P, u, dy) => {
                  const q = F(i)(s - sm.s[i] + u, 0);
                  return [P[0] + (q[0] - sm.x[i]), P[1] + dy, P[2] + (q[1] - sm.y[i])];
                };
                quad(
                  'W:bronzeR',
                  off(A, -d, -0.12),
                  off(B, -d, -0.12),
                  off(B, d, -0.12),
                  off(A, d, -0.12),
                  Z2,
                  Z2,
                  Z2,
                  Z2
                );
              }
            }
            for (let s = sm.s[c0] + 3; s < sm.s[c1] - 2; s += 6) {
              const i = near(s),
                q = F(i)(s - sm.s[i], 0),
                f0 = yF(i);
              box('neonG', frame(q[0], q[1], 0), -0.25, 0.25, -0.25, 0.25, f0 + 3.9, f0 + 4.4, null);
              box('bronzeP', frame(q[0], q[1], 0), -0.03, 0.03, -0.03, 0.03, f0 + 4.4, crown(i), null);
            }
            // the two faces, each 0.6 m into the passage, the parapet on the open side
            for (const [ie, dir] of [
              [c0, 1],
              [c1, -1]
            ]) {
              const f0 = yF(ie),
                Hs = spring(ie) - f0,
                Hc = crown(ie) - f0,
                Ht = dS(ie) + 0.05 - f0;
              const sh = new THREE.Shape();
              sh.moveTo(-H2, Hs);
              sh.lineTo(-H2, Ht);
              sh.lineTo(H2, Ht);
              sh.lineTo(H2, Hs);
              sh.absellipse(0, Hs, H2, Hc - Hs, 0, Math.PI, false);
              extrudeV(sh, 0.6, (x, z) => F(ie)(dir > 0 ? z : -z, x), 0, f0, 'marble');
              const yT = dS(ie),
                pA = F(ie)(0, -H2 - 0.6),
                pB = F(ie)(0, H2 + 0.6),
                qA = F(ie)(0.3 * dir, -H2 - 0.6),
                qB = F(ie)(0.3 * dir, H2 + 0.6);
              wall('marble', pA, pB, yT, yT + 1, yT);
              wall('marble', qA, qB, yT, yT + 1, yT);
              flat('travRoof', [pA, pB, qB, qA], yT + 1);
              solid([pA, pB, qB, qA], yT - 0.5, yT + 1.3);
            }
          }
          // arched footbridges across at street level
          for (const s0 of bridges) {
            const i = near(s0),
              Fb = F(i),
              yT = dS(i) + 0.25,
              f0 = yF(i),
              Hb = yT - f0,
              ptX = (x, z) => Fb(z + (s0 - sm.s[i]) - 1.6, x);
            const sh = new THREE.Shape();
            sh.moveTo(-H2 - 0.4, Hb - 2.8);
            sh.lineTo(-H2 - 0.4, Hb);
            sh.lineTo(H2 + 0.4, Hb);
            sh.lineTo(H2 + 0.4, Hb - 2.8);
            sh.quadraticCurveTo(0, Hb + 0.2, -H2 - 0.4, Hb - 2.8);
            extrudeV(sh, 3.2, ptX, 0, f0, 'marble');
            for (const u of [-1.6, 1.6]) {
              const P0 = Fb(s0 - sm.s[i] + u, -H2 - 0.4),
                P1 = Fb(s0 - sm.s[i] + u, H2 + 0.4);
              wall('marble', P0, P1, yT, yT + 0.95, yT);
            }
            for (let v = -H2 - 0.5; v <= H2 + 0.5; v += 1.2) {
              const q = Fb(s0 - sm.s[i], v);
              addDeck(q[0], q[1], yT, 1.5);
            }
            neonQuad('neonT', Fb(s0 - sm.s[i] - 1.62, -H2), Fb(s0 - sm.s[i] - 1.62, H2), yT - 0.6, yT - 0.4);
          }
          /* cables strung across from parapet to parapet every 5 m in the open, sagging a metre, with red and amber
             lanterns and bulbs between; a bundle of cables along each wall top, slung between brackets every 4 m */
          for (let s = sm.s[a] + 2.5; s < sm.s[b] - 2; s += 5) {
            if (inCov(s, 1) || bridges.some(q => Math.abs(q - s) < 2.5)) continue;
            const i = near(s),
              u = s - sm.s[i],
              yT = dS(i) + 1.05,
              N = 12,
              cp = [];
            for (let k = 0; k <= N; k++) {
              const t = k / N,
                q = F(i)(u + 0.3 * Math.sin(t * 3 + s), -H2 - 0.2 + (2 * H2 + 0.4) * t);
              cp.push([q[0], yT - 1.0 * (1 - (2 * t - 1) ** 2), q[1]]);
            }
            for (let k = 0; k < N; k++) cab.push(...cp[k], ...cp[k + 1]);
            for (let k = 2; k < N - 1; k += 2) {
              const [x, y, z] = cp[k],
                lk = hash2(s + k, sm.x[a]) < 0.5 ? 'neonP' : 'neonT';
              cab.push(x, y, z, x, y - 0.18, z);
              box(lk, frame(x, z, 0), -0.13, 0.13, -0.13, 0.13, y - 0.5, y - 0.18, null);
              const [x2, y2, z2] = cp[k + 1];
              lightPts.push(x2, y2 - 0.05, z2);
            }
          }
          for (const sg of [-1, 1])
            for (let s = sm.s[a] + 1; s < sm.s[b] - 4; s += 4) {
              if (inCov(s, 0.5) || inCov(s + 4, 0.5)) continue;
              const pts = [0, 1, 2, 3, 4].map(k => {
                const i = near(s + k),
                  q = F(i)(s + k - sm.s[i], sg * (H2 - 0.12));
                return [q[0], dS(i) - 0.25 - 0.35 * Math.sin((k / 4) * Math.PI), q[1]];
              });
              for (let k = 0; k < 4; k++) cab.push(...pts[k], ...pts[k + 1]);
            }
          // café tables in front of the bars, and strings of lights across
          for (let s = sm.s[a] + 3; s < sm.s[b] - 3; s += 4.6)
            for (const sg of [-1, 1]) {
              if (
                inStair(s, sg, 1.2) ||
                hash2(s, sg) < 0.25 ||
                counters.some(([cs, cg]) => cg === sg && Math.abs(cs - s) < 2.4)
              )
                continue;
              const q = at(s, sg * (H2 - 1.5)),
                fq = frame(q[0], q[1], 0),
                f0 = yF(near(s));
              box('bronzeP', fq, -0.06, 0.06, -0.06, 0.06, f0, f0 + 0.72, null);
              box('bronzeP', fq, -0.4, 0.4, -0.4, 0.4, f0 + 0.72, f0 + 0.78, 'bronzeR');
              for (const d of [-0.75, 0.75])
                box('redPlain', fq, d - 0.2, d + 0.2, -0.2, 0.2, f0 + 0.42, f0 + 0.48, 'bronzeR');
            }
        } else if (kind === 'glassvia') {
          // the ruins under the glass: column stumps, broken walls, lights among them; a bronze grid in the glass
          for (let s = sm.s[a] + 4; s < sm.s[b] - 3; s += 6.5) {
            const i = near(s),
              f0 = yF(i),
              h = hash2(s * 3, sm.x[a]),
              v = (h > 0.5 ? 1 : -1) * (2.2 + h * 1.4);
            column(F(i), s - sm.s[i], v, f0, f0 + 0.8 + h * 2.4, 0.5);
            if (h > 0.4)
              box(
                'brickP',
                F(i),
                s - sm.s[i] - 1.8,
                s - sm.s[i] + 1.4,
                -v * 0.9 - 0.3,
                -v * 0.9 + 0.3,
                f0,
                f0 + 0.5 + h * 1.6,
                'brickP'
              );
            box('neonC', F(i), s - sm.s[i] + 0.8, s - sm.s[i] + 1.1, v - 0.15, v + 0.15, f0, f0 + 0.2, null);
          }
          for (let s = sm.s[a]; s <= sm.s[b]; s += 3) {
            const i = near(s),
              u = s - sm.s[i],
              y = dS(i) + 0.06;
            quad(
              'R:bronzeR',
              P3(F(i)(u - 0.06, -H2), y),
              P3(F(i)(u + 0.06, -H2), y),
              P3(F(i)(u + 0.06, H2), y),
              P3(F(i)(u - 0.06, H2), y),
              Z2,
              Z2,
              Z2,
              Z2
            );
          }
          for (let i = a; i < b; i++)
            for (const v of [-H2, 0, H2]) {
              const y0 = dS(i) + 0.06,
                y1 = dS(i + 1) + 0.06,
                A = PV(i, v - 0.07),
                B = PV(i + 1, v - 0.07),
                C2 = PV(i + 1, v + 0.07),
                D2 = PV(i, v + 0.07);
              quad('R:bronzeR', P3(A, y0), P3(B, y1), P3(C2, y1), P3(D2, y0), Z2, Z2, Z2, Z2);
            }
        } else {
          // the vault, lamps hung from the crown
          const NA = 10,
            ry = 2.2;
          for (let i = a; i < b; i++) {
            const mid = (sm.s[i] + sm.s[i + 1]) / 2,
              cut = stairs.find(st => mid > st.s0 - 0.2 && mid < st.s0 + st.L + 0.2);
            for (let k = 0; k < NA; k++) {
              const t0 = (k / NA) * Math.PI,
                t1 = ((k + 1) / NA) * Math.PI,
                vm = Math.cos((t0 + t1) / 2) * H2;
              if (cut && vm * cut.side > H2 - 2.6) continue;
              const Q = (ii, t) => {
                const q = PV(ii, Math.cos(t) * H2),
                  y = yF(ii) + 3 + Math.sin(t) * ry;
                return [q[0], y, q[1]];
              };
              quad('W:marble', Q(i, t0), Q(i + 1, t0), Q(i + 1, t1), Q(i, t1), Z2, Z2, Z2, Z2);
            }
          }
          for (let s = sm.s[a] + 3; s < sm.s[b] - 2; s += 6) {
            if (inStair(s, 0, 0.5)) continue;
            const i = near(s),
              q = F(i)(s - sm.s[i], 0),
              f0 = yF(i);
            box('neonG', frame(q[0], q[1], 0), -0.22, 0.22, -0.22, 0.22, f0 + 3.9, f0 + 4.4, null);
            box('bronzeP', frame(q[0], q[1], 0), -0.03, 0.03, -0.03, 0.03, f0 + 4.4, f0 + 5.15, null);
          }
        }
      }
    }
    trenchPuffsDone();
    if (cab.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(cab, 3));
      city.add(new THREE.LineSegments(g, W3.mats.cable));
    }
    if (lightPts.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lightPts, 3));
      const pts = new THREE.Points(g, W3.mats.strings);
      pts.renderOrder = 5;
      city.add(pts);
    }
  }
