  /* ----- Rome: level roads on slopes: retaining walls where the ground rises, terrace walls and balustrades where it falls ----- */
  let closeWedges = null; // set below, run once onOtherRoad exists
  if (ROME && REST) {
    const wallEnds = [];
    /* What lies just outside a level road: another level road (its height), or else the ground. A wall at the side of a
       cut goes from the road to that surface, so where two level roads meet at different heights the step between them
       is closed, and no wall stands up to the height of ground that a neighbouring road has dug away. */
    const surfOut = (q, p) => {
      const l = W3.levelGrid.get(((q[0] / 12) | 0) * 1024 + ((q[1] / 12) | 0));
      let best = null,
        bd = Infinity;
      if (l)
        for (const o of l) {
          if (o.p === p) continue;
          const d2 = (o.x - q[0]) ** 2 + (o.z - q[1]) ** 2;
          if (d2 < o.r * o.r && d2 < bd) {
            bd = d2;
            best = o;
          }
        }
      return best ? { y: best.y, road: true } : { y: hAt(q[0], q[1]), road: false };
    };
    const onRoad = (x, z) =>
      x < 0 ||
      z < 0 ||
      x >= WORLD ||
      z >= WORLD ||
      M.roadA[Math.min(ZN - 1, (z / ZC) | 0) * ZN + Math.min(ZN - 1, (x / ZC) | 0)] > 128;
    const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    // stone with courses: uv in metres / 2.6 gives blocks of about 0.8 by 0.33 m
    const stoneQuad = (A, B, ya0, yb0, ya1, yb1) => {
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2.6;
      for (const [P, Q, y0, y1, y2, y3, u0, u1] of [
        [A, B, ya0, yb0, yb1, ya1, 0, L],
        [B, A, yb0, ya0, ya1, yb1, L, 0]
      ])
        quad(
          'W:blockStone',
          P3(P, y0),
          P3(Q, y1),
          P3(Q, y2),
          P3(P, y3),
          [u0, y0 / 2.6],
          [u1, y1 / 2.6],
          [u1, y2 / 2.6],
          [u0, y3 / 2.6]
        );
    };
    if (W3.exCtx && W3.cutQuads.length) {
      const c = W3.exCtx,
        k = W3.exK,
        halves = [];
      /* Each half of a cut quad (centre line to one edge) is dug out only where the ground there rises above the road.
         Where the road runs on a fill the ground stays: the road lies on top of it and the wall at its side closes the
         bank. (Dug away under a fill, the mask's 0.8 m pixels left holes in the low ground at the foot of the bank,
         with the sky seen through them.) */
      for (const q of W3.cutQuads) {
        const m0 = lerpP(q[0], q[3], 0.5),
          m1 = lerpP(q[1], q[2], 0.5);
        for (const [e0, e1] of [
          [q[0], q[1]],
          [q[3], q[2]]
        ]) {
          let rise = -Infinity;
          for (const t of [0, 0.5, 1])
            for (const f of [0.25, 0.5, 0.75, 1]) {
              const P = lerpP(lerpP(m0, e0, f), lerpP(m1, e1, f), t);
              rise = Math.max(rise, hAt(P[0], P[1]) - lerp(q[8], q[9], t));
            }
          if (rise > 0.04) halves.push([m0, m1, e1, e0, q[4], q[5], q[6], q[7]]);
        }
      }
      // filled a few dozen at a time: one path of thousands of overlapping quads takes minutes to fill
      c.fillStyle = '#000';
      for (let i0 = 0; i0 < halves.length; i0 += 48) {
        c.beginPath();
        for (const h of halves.slice(i0, i0 + 48)) {
          c.moveTo(h[0][0] * k, h[0][1] * k);
          for (let j = 1; j < 4; j++) c.lineTo(h[j][0] * k, h[j][1] * k);
          c.closePath();
        }
        c.fill();
      }
      W3.exTex.needsUpdate = true;
      /* under every dug half, a floor just below the road: where the road's own surfaces leave a gap at the edge of the
         cut (the mask's edge is ragged at 0.8 m a pixel), the eye finds stone, not the sky through the ground. It reaches
         1 m past the cut only where the ground there is higher still, so it never lies over anything lower; its height
         is the quad's [4], [5], which roads.js (lowerCutFloors) lowers under any lower carriageway the cut crosses. */
      for (const h of halves) {
        const [m0, m1, e1, e0, y0, y1, tot] = h,
          wide = (q, y) => hAt(q[0], q[1]) > y + 0.1,
          ext = (tot + 1.2) / (tot + 0.2),
          o0 = lerpP(m0, e0, ext),
          o1 = lerpP(m1, e1, ext),
          w = wide(o0, y0) && wide(o1, y1),
          A = w ? o0 : e0,
          B = w ? o1 : e1;
        quad('R:travRoof', P3(m0, y0 - 0.12), P3(m1, y1 - 0.12), P3(B, y1 - 0.12), P3(A, y0 - 0.12), Z2, Z2, Z2, Z2);
        quad('R:travRoof', P3(A, y0 - 0.12), P3(B, y1 - 0.12), P3(m1, y1 - 0.12), P3(m0, y0 - 0.12), Z2, Z2, Z2, Z2);
      }
    }
    /* the sides (and open ends) of level roads: wherever the surface outside stands higher or lower than the road, a
       stone wall closes the step. Against the ground: a retaining wall with a coping where the ground rises, a terrace
       wall (with a balustrade when the drop is deep) where it falls. Against another level road: a plain step. */
    /* rooms in the tall retaining walls (89-arch-homes.js, wallRooms): runs of tall wall against the ground along one
       side of a road, the vaults placed on them, and the stretches each segment leaves open for a vault */
    const wallCuts = new Map();
    {
      const runs = new Map(),
        close = key => {
          const R = runs.get(key);
          runs.delete(key);
          if (!R || R.segs.length < 2) return;
          const r0 = R.rs[0],
            nl = Math.hypot(r0.a[0] - r0.oa[0], r0.a[1] - r0.oa[1]) || 1,
            n = [(r0.a[0] - r0.oa[0]) / nl, (r0.a[1] - r0.oa[1]) / nl];
          const cuts = wallRooms(R.segs, n);
          if (!cuts.length) return;
          let c0 = 0;
          R.rs.forEach((r, i) => {
            const g = R.segs[i],
              len = Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]) || 1;
            for (const [s0, s1, yT] of cuts) {
              const t0 = (s0 - c0) / len,
                t1 = (s1 - c0) / len;
              if (t1 <= 0 || t0 >= 1) continue;
              if (!wallCuts.has(r)) wallCuts.set(r, []);
              wallCuts.get(r).push([Math.max(0, t0), Math.min(1, t1), yT]);
            }
            c0 += len;
          });
        };
      for (const r of W3.retain) {
        if (r.end) continue;
        const key = r.p.id + ':' + r.sg,
          A = surfOut(r.oa, r.p),
          B = surfOut(r.ob, r.p),
          // against the ground, or against a higher road (the walls between the legs of a zigzag)
          ok =
            A.road === B.road &&
            (A.road || (!onRoad(...r.fa) && !onRoad(...r.fb))) &&
            A.y - r.ya >= 3.4 &&
            B.y - r.yb >= 3.4 &&
            A.y - r.ya < 9 &&
            B.y - r.yb < 9,
          R = runs.get(key),
          last = R && R.rs[R.rs.length - 1];
        if (R && (!ok || Math.hypot(last.b[0] - r.a[0], last.b[1] - r.a[1]) > 0.05)) close(key);
        if (!ok) continue;
        if (!runs.has(key)) runs.set(key, { rs: [], segs: [] });
        const Rn = runs.get(key);
        Rn.rs.push(r);
        Rn.segs.push([r.a, r.b, r.ya, r.yb, A.y, B.y]);
      }
      for (const key of [...runs.keys()]) close(key);
    }
    for (const r of W3.retain) {
      const A = surfOut(r.oa, r.p),
        B = surfOut(r.ob, r.p),
        ga = A.y,
        gb = B.y,
        road = A.road || B.road,
        // two level roads: their pavements lie 0.14 to 0.3 m over their heights, so a smaller step closes itself
        tol = road ? 0.12 : 0.06;
      if (Math.abs(ga - r.ya) < tol && Math.abs(gb - r.yb) < tol) continue;
      const up = (ga + gb) / 2 > (r.ya + r.yb) / 2,
        open = !road && !onRoad(...r.fa) && !onRoad(...r.fb),
        Ya0 = Math.min(r.ya, ga) - (up ? 0.05 : 0.6),
        Yb0 = Math.min(r.yb, gb) - (up ? 0.05 : 0.6),
        // against a higher road the step stops under its paving (at a grazing angle any more shows as a line on it)
        top = up ? (road ? 0.1 : 0.25) : 0.02,
        Ya1 = Math.max(r.ya, ga) + top,
        Yb1 = Math.max(r.yb, gb) + top;
      const cut = wallCuts.get(r);
      if (!cut) stoneQuad(r.a, r.b, Ya0, Yb0, Ya1, Yb1);
      else {
        // the wall round the vaults: the pieces between them, and over each vault from its top to the coping
        cut.sort((p, q) => p[0] - q[0]);
        const at = t => lerpP(r.a, r.b, t),
          y0 = t => lerp(Ya0, Yb0, t),
          y1 = t => lerp(Ya1, Yb1, t);
        let t = 0;
        for (const [t0, t1, yT] of cut) {
          if (t0 > t + 1e-3) stoneQuad(at(t), at(t0), y0(t), y0(t0), y1(t), y1(t0));
          if (y1(t0) > yT || y1(t1) > yT) stoneQuad(at(t0), at(t1), yT, yT, y1(t0), y1(t1));
          t = Math.max(t, t1);
        }
        if (t < 1 - 1e-3) stoneQuad(at(t), r.b, y0(t), Yb0, y1(t), Yb1);
      }
      if (up && !road) {
        wallEnds.push([r.a, Ya0, Ya1, r.p], [r.b, Yb0, Yb1, r.p]);
        // the coping: a band of travertine over the top of the wall and on over the ragged edge of the cut
        const t = 0.6 / Math.hypot(r.oa[0] - r.a[0], r.oa[1] - r.a[1]),
          Ao = lerpP(r.a, r.oa, t),
          Bo = lerpP(r.b, r.ob, t),
          Ai = lerpP(r.a, r.oa, -0.15 * t),
          Bi = lerpP(r.b, r.ob, -0.15 * t);
        quad('R:travRoof', P3(Ai, Ya1), P3(Bi, Yb1), P3(Bo, Yb1), P3(Ao, Ya1), Z2, Z2, Z2, Z2);
        quad('R:travRoof', P3(Ao, Ya1), P3(Bo, Yb1), P3(Bi, Yb1), P3(Ai, Ya1), Z2, Z2, Z2, Z2);
        stoneQuad(Ai, Bi, Ya1 - 0.12, Yb1 - 0.12, Ya1, Yb1);
      }
      if (!up && open && !r.end && Math.min(r.ya - ga, r.yb - gb) > 1.2) {
        quad('W:marble', P3(r.a, r.ya), P3(r.b, r.yb), P3(r.b, r.yb + 1.0), P3(r.a, r.ya + 1.0), Z2, Z2, Z2, Z2);
        quad('W:marble', P3(r.b, r.yb), P3(r.a, r.ya), P3(r.a, r.ya + 1.0), P3(r.b, r.yb + 1.0), Z2, Z2, Z2, Z2);
      }
    }
    /* Where two roads part uphill, the ground between them begins as a wedge, and each road's wall starts only where its
       side is clear of the other road: between the two starts the bank stood open, and the sky showed through under the
       ground (a blue V at the foot of the stairs near 2552, 2905). A stone face joins the two ends. */
    closeWedges = () => {
      const G = new Map(),
        key = (x, z) => ((x / 6) | 0) * 4096 + ((z / 6) | 0);
      for (const e of wallEnds) {
        const k = key(e[0][0], e[0][1]);
        if (!G.has(k)) G.set(k, []);
        G.get(k).push(e);
      }
      const around = e => {
        const l = [];
        for (let a = -6; a <= 6; a += 6)
          for (let b = -6; b <= 6; b += 6) l.push(...(G.get(key(e[0][0] + a, e[0][1] + b)) || []));
        return l.filter(q => q !== e).map(q => [Math.hypot(q[0][0] - e[0][0], q[0][1] - e[0][1]), q]);
      };
      // an end is free when no other wall of its own road carries on from it
      const free = new Set(wallEnds.filter(e => !around(e).some(([d, q]) => q[3] === e[3] && d < 0.4)));
      const mate = e => {
        let best = null,
          bd = 4.5;
        for (const [d, q] of around(e)) if (q[3] !== e[3] && free.has(q) && d < bd) [bd, best] = [d, q];
        return best;
      };
      let n = 0;
      for (const e of free) {
        const q = mate(e);
        if (!q || mate(q) !== e || !(wallEnds.indexOf(e) < wallEnds.indexOf(q))) continue;
        const m = [(e[0][0] + q[0][0]) / 2, (e[0][1] + q[0][1]) / 2],
          d = Math.hypot(e[0][0] - q[0][0], e[0][1] - q[0][1]);
        if (d < 0.15 || Math.max(e[2] - e[1], q[2] - q[1]) < 0.4 || onOtherRoad(m, -0.5, null)) continue;
        const low = Math.min(e[1], q[1]) - 1.6;
        stoneQuad(e[0], q[0], low, low, e[2], q[2]);
        n++;
      }
      W3.wedgeLog = [wallEnds.length, free.size, n];
    };
  }
  /* ----- Rome: processional ways, grand stairways, aqueducts that carry water ----- */
  /* True where the point q, or anything within r metres of it, lies in the strip of another road on the ground than
     `own` (a lift tower and its bridge keep out of the roads their own road meets). Every road's bounding box is made
     once, when the first lift asks. */
  let liftRoadBoxes = null;
  const onOtherRoad = (q, r, own) => {
    if (!liftRoadBoxes)
      liftRoadBoxes = W3.profiles.map(o2 => {
        const m = o2.pr.sm,
          K2 = KINDS[o2.p.kind],
          b = { o: o2, h: K2.road / 2 + (K2.walk || 0), x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
        for (let i = 0; i < m.n; i++) {
          b.x0 = Math.min(b.x0, m.x[i]);
          b.x1 = Math.max(b.x1, m.x[i]);
          b.z0 = Math.min(b.z0, m.y[i]);
          b.z1 = Math.max(b.z1, m.y[i]);
        }
        return b;
      });
    for (const b of liftRoadBoxes) {
      const lim = b.h + r;
      if (b.o === own || q[0] < b.x0 - lim || q[0] > b.x1 + lim || q[1] < b.z0 - lim || q[1] > b.z1 + lim) continue;
      const m = b.o.pr.sm,
        e = b.o.pr.e;
      // a deck more than 3 m up (a viaduct, the railway) is not in the way
      for (let i = 0; i < m.n - 1; i++)
        if (e[i] < 3 && distSeg(q[0], q[1], m.x[i], m.y[i], m.x[i + 1], m.y[i + 1]) < lim) return true;
    }
    return false;
  };
  if (closeWedges) closeWedges();
  if (ROME && REST)
    for (const o of W3.profiles) {
      o.stairs = null; // the treads laid on this road, for the crowd (crowdStairY in crowds.js)
      const p = o.p,
        pr = o.pr,
        sm = pr.sm,
        K = KINDS[p.kind],
        F = i => (u, v) => [sm.x[i] + sm.ny[i] * u + sm.nx[i] * v, sm.y[i] - sm.nx[i] * u + sm.ny[i] * v];
      const near = s => {
        let lo = 0,
          hi = sm.n - 1;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (sm.s[m] <= s) lo = m;
          else hi = m;
        }
        return Math.abs(sm.s[lo] - s) <= Math.abs(sm.s[hi] - s) ? lo : hi;
      };
      const car = q =>
        M.carA[Math.min(ZN - 1, Math.max(0, (q[1] / ZC) | 0)) * ZN + Math.min(ZN - 1, Math.max(0, (q[0] / ZC) | 0))] >
        30;
      const nearMark = q => {
        for (const [m, sh] of markShapes)
          if (
            Math.hypot(q[0] - m.x, q[1] - m.y) < (MARKS[m.t] || MARKS.gate).r + 12 &&
            (pointInPoly(q[0], q[1], sh) || distToPoly(q[0], q[1], sh) < 6)
          )
            return true;
        return false;
      };
      /* Steps on steep roads (Nicolas, 16 Dec 2026). A street, alley or walkway on the ground is stepped wherever it climbs
         between 12 % and 45 %: low, deep steps (1.5 m treads) across its full width, with a smooth strip left down the
         middle for carts. Each tread lies at the height of its uphill edge, over the road's own ramp. Level places at
         junctions have no slope, so they stay plain. From 25 to 45 % it is a straight flight of real steps (flight, below). Above 45 % the road is
         left a bare ramp and a lift tower takes people up (liftTower, below). */
      if ((p.kind === 'street' || p.kind === 'alley' || p.kind === 'foot') && p.level === 'ground') {
        const half = K.road / 2 + (K.walk || 0),
          run = 1.5,
          strip = 0.45,
          ST = (o.stairs = []); // { s, len, tops, strip }: tread k of n covers s + len * k / n to s + len * (k + 1) / n
        const tread = s => {
          const y0 = profileY(pr, s),
            y1 = profileY(pr, s + run),
            g = Math.abs(y1 - y0) / run;
          if (g < 0.12 || g > 0.45) return;
          const i = near(s),
            j = near(s + run),
            u0 = s - sm.s[i],
            u1 = s + run - sm.s[j],
            A = v => F(i)(u0, v),
            B = v => F(j)(u1, v),
            top = Math.max(y0, y1) + 0.04,
            low = Math.min(y0, y1),
            E = y1 >= y0 ? A : B; // the downhill edge, where the riser stands
          ST.push({ s, len: run, tops: [top], strip });
          for (const [v0, v1] of [
            [-half, -strip],
            [strip, half]
          ]) {
            flat('travRoof', [A(v0), B(v0), B(v1), A(v1)], top);
            wall('marble', E(v0), E(v1), low, top, low);
            wall('marble', E(v1), E(v0), low, top, low);
          }
        };
        /* Stairs, 25 to 45 % (and the short steeper stretches that get no lift): one straight flight over the whole width,
           steps 17 cm high. Until 17 Dec 2026 these bays zigzagged round solid terraces; from above it was plain that
           nobody could walk up (docs/pipe-kit/hill-stairs-from-above.jpg). What stands along one side on the poor
           hills: 01-map/hill-stairs.js and 71-hill-rooms.js. */
        const BAY = HSTAIR.bay,
          /* Where the flight ends in a bay (open0 at s, open1 at s + BAY) the road may be level for part of it, a
             junction's level place. Steps spread evenly over the bay put treads there that rose nowhere, slabs 0.24 m
             over the street's paving (stair walk, 18 Dec 2026, the top of stair 1). The risers now stand where the road
             climbs through each step's height (flightSteps, 01-map/hill-stairs.js): on a steady slope the same as before;
             a level part is one tread at its own height inside a flight, and at an open end the street's surface, paved as
             a landing (below). */
          flight = (s, open0, open1) => {
            const i = near(s),
              j = near(s + BAY),
              u0 = s - sm.s[i],
              u1 = s + BAY - sm.s[j],
              at = (v, t) => lerp2(F(i)(u0, v), F(j)(u1, v), t),
              fs = flightSteps(pr, s, BAY);
            if (!fs) return;
            const { n, up, L, t } = fs,
              T = q => (up ? q : 1 - q), // the steps' measure, from their foot, to the bay's
              slab = (q0, q1, y) => {
                if (Math.abs(q1 - q0) < 0.004) return;
                flat('stepTread', [at(-half, T(q0)), at(-half, T(q1)), at(half, T(q1)), at(half, T(q0))], y);
              };
            const mine = [];
            for (let k = 0; k < n; k++) {
              const yt = L[k + 1] + 0.24;
              slab(t[k], t[k + 1], yt);
              wall('stepRiser', at(-half, T(t[k])), at(half, T(t[k])), L[k] + 0.2, yt, yt, at(0, T(t[k + 1]))); // facing down the stairs
              // for the crowd: one record per tread, in order along the road
              const sa = s + BAY * T(t[k]),
                sb = s + BAY * T(t[k + 1]);
              if (Math.abs(sb - sa) > 0.004)
                mine.push({ s: Math.min(sa, sb), len: Math.abs(sb - sa), tops: [yt], strip: 0 });
            }
            mine.sort((p, q) => p.s - q.s);
            ST.push(...mine);
            const openD = up ? open0 : open1,
              openU = up ? open1 : open0;
            if (openD) landing(s + BAY * T(t[0]), up ? -1 : 1);
            else slab(0, t[0], L[0] + 0.24);
            if (openU) landing(s + BAY * T(t[n]), up ? 1 : -1);
            else slab(t[n], 1, L[n] + 0.24);
          };
        /* A landing: from the open end of a flight (sE) on out (dir, along the road) to the next road, at most a bay and a
           half, the street is paved in the steps' travertine. Left as it was, its dark carriageway showed as a band
           between the junction's paving and the first step (stair walk, 18 Dec 2026, stair 1). It lies 0.2 m over the
           profile: over an alley's paving (0.17 m) and its pavements, under a junction's own paving; its open edge has a
           stone face. */
        const landing = (sE, dir) => {
          const P = (q, v) => {
              const s2 = sE + dir * q,
                ii = near(s2);
              return F(ii)(s2 - sm.s[ii], v);
            },
            Y = q => profileY(pr, sE + dir * q) + 0.2;
          let Ln = 0;
          while (
            Ln < BAY * 1.5 &&
            sE + dir * (Ln + 0.5) >= 0 &&
            sE + dir * (Ln + 0.5) <= sm.len &&
            !onOtherRoad(P(Ln + 0.5, 0), 0.3, o)
          )
            Ln += 0.5;
          if (Ln < 0.5) return;
          for (let q = 0; q < Ln - 0.01; q += 0.5) {
            const q1 = Math.min(Ln, q + 0.5);
            for (const sg of [1, -1])
              quad(
                'R:stepTread',
                P3(P(q, -half * sg), Y(q)),
                P3(P(q1, -half * sg), Y(q1)),
                P3(P(q1, half * sg), Y(q1)),
                P3(P(q, half * sg), Y(q)),
                Z2,
                Z2,
                Z2,
                Z2
              );
          }
          wall('stepRiser', P(Ln, -half), P(Ln, half), Y(Ln) - 0.2, Y(Ln), Y(Ln) - 0.2);
          wall('stepRiser', P(Ln, half), P(Ln, -half), Y(Ln) - 0.2, Y(Ln), Y(Ln) - 0.2);
        };
        /* Lift towers, above 45 % (Nicolas, 16 Dec 2026). No steps can take such a slope, so every continuous stretch of
           bays steeper than 45 % gets a lift: a brick tower with arched openings and a bronze cage in it, at the foot
           of the stretch and as tall as the stretch climbs, and from its top a footbridge on brick arches to the place
           where the road has climbed to that height. Tower and bridge stand in the road's own strip, hard against one
           edge (on a street that is the pavement; an alley has houses on both edges and no other room, so there they
           take its side and leave the rest of the ramp open). One bay alone is too short for a lift. A single bay in
           the zigzag range between two too-steep ones does not end a stretch, and is left a ramp like its neighbours.
           A climb over LIFT_MAX is shared between towers, one after the other up the road. A lift is only built for
           a climb of LIFT_MIN (8 m) or more: a shorter steep stretch, and a single steep bay, gets zigzag steps like
           the 25 to 45 % range, with more and higher steps. The ramps by which alleys leave a junction
           (levelJunctions in roads.js, JUNC_STEPS) are kept just under the lift limit for the same reason.
           W3.liftLog = [] set before a build collects [x, z, foot height, climb, bridge length] of every tower. */
        const LIFT = HSTAIR.max,
          LIFT_MAX = 40,
          LIFT_MIN = 8, // no lift for a smaller climb than this: zigzag steps instead
          NB = Math.floor(sm.len / BAY),
          gB = [],
          lifts = [],
          plan = [],
          lifted = new Set();
        for (let k = 0; k < NB; k++) gB.push((profileY(pr, (k + 1) * BAY) - profileY(pr, k * BAY)) / BAY);
        for (let k = 0; k < NB;) {
          const sg = Math.sign(gB[k]);
          let e = k;
          while (e < NB && (gB[e] * sg > LIFT || (e > k && gB[e] * sg >= 0.25 && e + 1 < NB && gB[e + 1] * sg > LIFT)))
            e++;
          if (e - k >= 2) lifts.push([k, e, sg]);
          k = Math.max(e, k + 1);
        }
        for (const [k0, k1, sg] of lifts) {
          let sLo = (sg > 0 ? k0 : k1) * BAY,
            sHi = (sg > 0 ? k1 : k0) * BAY;
          /* Out of the roads this one meets. Its ramp often begins a metre inside the strip of the road it has just
             left, so the foot moves up the ramp until the tower stands clear of that road. The landing may lie on the
             edge of the upper road (that is where the bridge should land); it moves down only from deep inside one. */
          const cross = (s, r) => {
            const i = near(s);
            return onOtherRoad(F(i)(s - sm.s[i], 0), r, o);
          };
          for (let i = 0; i < 12 && (cross(sLo, 0) || cross(sLo + sg * 2.4, 0)); i++) sLo += sg;
          for (let i = 0; i < 12 && cross(sHi, -3); i++) sHi -= sg;
          const yLo = profileY(pr, sLo),
            yHi = profileY(pr, sHi);
          if (
            (sHi - sLo) * sg < 6 ||
            yHi - yLo < LIFT_MIN ||
            cross(sLo, 0) ||
            cross(sLo + sg * 2.4, 0) ||
            cross(sHi, -3)
          )
            continue;
          plan.push([sLo, sHi, yLo, yHi, sg]);
          for (let j = k0; j < k1; j++) lifted.add(j);
        }
        /* What each bay gets: a flight (2), the deep cart treads (1), or nothing (0) (stairKinds, 01-map/hill-stairs.js:
           a flight runs on through the cart-tread bays and the sloping part of a level bay at either end, so the steps go
           on to where the road levels out; stair walk, 18 Dec 2026). */
        const kindB = stairKinds(pr, lifted);
        for (let k = 0; k < NB; k++) {
          const s = k * BAY;
          if (kindB[k] === 2) flight(s, kindB[k - 1] !== 2, kindB[k + 1] !== 2);
          else if (kindB[k] !== 3 || Math.abs(gB[k]) > LIFT || Math.abs(gB[k]) < 0.25)
            for (let k2 = 0; k2 < 3; k2++) tread(s + k2 * run);
        }
        /* One lift: the tower at sLo (its foot), the bridge up the road (dir: +1 with the line, -1 against it) to where
           the road reaches yTop, at the latest sEnd. Returns where the bridge lands. */
        const liftTower = (sLo, yTop, dir, sEnd) => {
          const P = (s, v) => {
              const i = near(s);
              return F(i)(s - sm.s[i], v);
            },
            D = 2.4,
            W = half < 2.5 ? 1.9 : 2.4, // a walkway is only 3.6 m wide: a slimmer tower
            sC = sLo + (dir * D) / 2,
            iC = near(sC),
            hL = hAt(...P(sC, half)),
            hR = hAt(...P(sC, -half)),
            q0 = P(sLo, 0),
            // where the ground falls across the road the tower stands on the high side, into the hill; else either side
            side = Math.abs(hL - hR) > 0.5 ? (hL > hR ? 1 : -1) : hash2(q0[0] * 3 + 11, q0[1] * 3 + 7) < 0.5 ? 1 : -1,
            vF = side * (half - 0.1 - W / 2),
            c = P(sC, vF);
          if (nearMark(c) || hAt(c[0], c[1]) < SHORE) return sEnd;
          const ang = Math.atan2(-sm.nx[iC] * dir, sm.ny[iC] * dir),
            f = frame(c[0], c[1], ang), // u up the road, v across it
            uD = [Math.cos(ang), Math.sin(ang)],
            vD = [-uD[1], uD[0]],
            rs = -side * dir, // the sign of v on the tower's face to the road
            yF = profileY(pr, sLo),
            yBk = profileY(pr, sLo + dir * D),
            yD = yTop + 0.18, // the upper landing and the deck: one low step over the road the bridge lands on
            cn = [f(-D / 2, -W / 2), f(D / 2, -W / 2), f(D / 2, W / 2), f(-D / 2, W / 2)],
            yB = Math.min(yF, ...cn.map(q => hAt(q[0], q[1]))) - 0.6,
            nS = Math.max(1, Math.round((yD - yF) / 4.4)),
            hS = (yD - yF) / nS,
            yT = yD + 3.0, // the head of the shaft is the upper landing's own storey
            yM = yT + 0.3,
            front = [cn[0], cn[3], uD],
            back = [cn[1], cn[2], [-uD[0], -uD[1]]],
            sides = [
              [cn[0], cn[1], vD],
              [cn[3], cn[2], [-vD[0], -vD[1]]]
            ],
            road = sides[rs > 0 ? 1 : 0],
            outer = sides[rs > 0 ? 0 : 1];
          // one storey of one face, y0 to y1: brick, with a round-arched opening ow wide, its foot `sill` over y0
          const storey = (fc, y0, y1, ow, sill) => {
            const jamb = Math.min(1.7, y1 - y0 - sill - ow / 2 - 0.45);
            if (!ow || jamb < 0.6) return wall('wkBrick', fc[0], fc[1], y0, y1, yB);
            if (sill > 0) wall('wkBrick', fc[0], fc[1], y0, y0 + sill, yB);
            mkArchWall('wkBrick', fc[0], fc[1], y0 + sill, y1, ow, y0 + sill + jamb, null, fc[2], 0.3);
          };
          for (const fc of [front, back, road, outer]) wall('wkBrick', fc[0], fc[1], yB, yF, yB);
          for (let k = 0; k < nS; k++) {
            const y0 = yF + k * hS,
              y1 = y0 + hS;
            // the door at the foot faces down the road; a window in every storey over it and on the side to the road
            // (in the lowest storey its sill clears the ramp, which climbs along that side)
            storey(front, y0, y1, k ? 1.0 : 1.2, k ? 1.3 : 0);
            storey(road, y0, y1, 1.0, k ? 1.3 : Math.max(1.3, yBk - yF + 0.4));
            storey(back, y0, y1, 0, 0);
            storey(outer, y0, y1, 0, 0);
            // a travertine string course under every floor
            box('marble', f, -D / 2 - 0.06, D / 2 + 0.06, -W / 2 - 0.06, W / 2 + 0.06, y1 - 0.22, y1, null);
          }
          storey(back, yD, yT, 1.2, 0); // the door to the bridge
          storey(front, yD, yT, 1.0, 1.1);
          storey(road, yD, yT, 1.0, 1.1);
          storey(outer, yD, yT, 0, 0);
          box('marble', f, -D / 2 - 0.15, D / 2 + 0.15, -W / 2 - 0.15, W / 2 + 0.15, yT, yM, 'travRoof');
          solid(cn, yB, yM);
          // the two blind walls are lined dark inside, so the openings across from them read as openings into a shaft
          wall('wkIron', f(D / 2 - 0.04, -W / 2 + 0.04), f(D / 2 - 0.04, W / 2 - 0.04), yF, yD, yF);
          wall('wkIron', f(-D / 2 + 0.04, -rs * (W / 2 - 0.04)), f(D / 2 - 0.04, -rs * (W / 2 - 0.04)), yF, yT, yF);
          /* the winding house on the roof: four brick piers under a bronze cap, open, so the wheel shows. The wheel
             stands on edge along the road; one cable drops from it to the cage, the other to the counterweight. */
          const yR = yM + 1.68,
            yW = yM + 0.8,
            uW = 0.25,
            wp = (a, rad, v) => {
              const q = f(uW + Math.cos(a) * rad, v);
              return [q[0], yW + Math.sin(a) * rad, q[1]];
            };
          for (const su of [-1, 1])
            for (const sv of [-1, 1]) {
              const u = su * (D / 2 - 0.22),
                v = sv * (W / 2 - 0.22);
              box('wkBrick', f, u - 0.2, u + 0.2, v - 0.2, v + 0.2, yM, yM + 1.5, null);
            }
          box('bronzeP', f, -D / 2 - 0.05, D / 2 + 0.05, -W / 2 - 0.05, W / 2 + 0.05, yM + 1.5, yR, null);
          const ev = [
            f(-D / 2 - 0.25, -W / 2 - 0.25),
            f(D / 2 + 0.25, -W / 2 - 0.25),
            f(D / 2 + 0.25, W / 2 + 0.25),
            f(-D / 2 - 0.25, W / 2 + 0.25)
          ];
          flat('bronzeR', ev, yR);
          for (let i = 0; i < 4; i++)
            tri3(bk('R:bronzeR'), P3(ev[i], yR), P3(ev[(i + 1) % 4], yR), [c[0], yR + 0.95, c[1]], Z2, Z2, Z2);
          for (let i = 0; i < 12; i++) {
            const a0 = (i / 12) * 2 * Math.PI,
              a1 = ((i + 1) / 12) * 2 * Math.PI;
            for (const v of [-0.08, 0.08])
              quad('W:bronzeP', wp(a0, 0.4, v), wp(a0, 0.55, v), wp(a1, 0.55, v), wp(a1, 0.4, v), Z2, Z2, Z2, Z2);
            for (const rad of [0.4, 0.55])
              quad(
                'W:bronzeP',
                wp(a0, rad, -0.08),
                wp(a0, rad, 0.08),
                wp(a1, rad, 0.08),
                wp(a1, rad, -0.08),
                Z2,
                Z2,
                Z2,
                Z2
              );
          }
          box('bronzeP', f, uW - 0.5, uW + 0.5, -0.05, 0.05, yW - 0.04, yW + 0.04, 'bronzeR'); // its spokes
          box('bronzeP', f, uW - 0.04, uW + 0.04, -0.05, 0.05, yW - 0.5, yW + 0.5, null);
          box('bronzeP', f, uW - 0.07, uW + 0.07, -W / 2 + 0.3, W / 2 - 0.3, yW - 0.07, yW + 0.07, 'bronzeR'); // the axle
          // the lights: a lamp in the winding house, a lantern over each door, a red one on the tip of the cap
          const lv = rs * (W / 2 - 0.55);
          box('neonT', f, -0.75, -0.2, lv - 0.25, lv + 0.25, yM + 1.0, yM + 1.5, null);
          // a red-orange line round the head of the shaft and a tube up each corner of the front, so it reads at night
          box('neonT', f, -D / 2 - 0.19, D / 2 + 0.19, -W / 2 - 0.19, W / 2 + 0.19, yT - 0.1, yT - 0.02, null);
          for (const sv of [-1, 1]) {
            const v = sv * (W / 2 - 0.16);
            box('neonT', f, -D / 2 - 0.08, -D / 2 - 0.01, v - 0.04, v + 0.04, yF + 3.1, yT - 0.1, null);
          }
          box('bronzeP', f, -0.04, 0.04, -0.04, 0.04, yR + 0.85, yR + 1.3, null);
          box('neonP', f, -0.12, 0.12, -0.12, 0.12, yR + 1.3, yR + 1.54, null);
          for (const [su, y] of [
            [-1, yF],
            [1, yD]
          ]) {
            const u0 = su * (D / 2 + 0.2);
            box('bronzeP', f, u0 - 0.2, u0 + 0.2, -0.04, 0.04, y + 2.78, y + 2.85, null);
            box('neonT', f, u0 - 0.2, u0 + 0.2, -0.24, 0.24, y + 2.36, y + 2.78, null);
          }
          /* the cage: a bronze floor and roof, posts, bars between them, a lamp inside. It has stopped at one of the
             floors (which one differs from tower to tower), the counterweight hangs as far from the top as the cage is
             from the foot. Two guide rails run the height of the shaft. */
          const cu0 = -D / 2 + 0.25,
            cu1 = 0.35,
            cv = W / 2 - 0.4,
            yc = yF + Math.floor(hash2(c[0] * 5 + 3, c[1] * 5 + 9) * (nS + 1)) * hS + 0.1,
            ycw = yF + (yD + 0.1 - yc) + 0.4;
          box('bronzeP', f, cu0, cu1, -cv, cv, yc, yc + 0.12, 'bronzeR');
          box('bronzeP', f, cu0, cu1, -cv, cv, yc + 2.25, yc + 2.4, 'bronzeR');
          box('wkGate', f, cu0 + 0.03, cu1 - 0.03, -cv + 0.03, cv - 0.03, yc + 0.12, yc + 2.25, null);
          for (const u of [cu0, cu1 - 0.1])
            for (const v of [-cv, cv - 0.1]) box('bronzeP', f, u, u + 0.1, v, v + 0.1, yc + 0.12, yc + 2.25, null);
          box('neonT', f, -0.44, -0.16, -0.14, 0.14, yc + 2.0, yc + 2.25, null);
          box('wkIron', f, 0.7, 0.9, -cv, cv, ycw, ycw + 1.4, 'wkIron');
          box('wkIron', f, -0.32, -0.28, -0.02, 0.02, yc + 2.4, yW, null);
          box('wkIron', f, 0.78, 0.82, -0.02, 0.02, ycw + 1.4, yW, null);
          for (const sv of [-1, 1]) {
            const v = sv * (W / 2 - 0.16);
            box('wkIron', f, -0.35, -0.25, v - 0.05, v + 0.05, yF, yT, null);
          }
          /* The footbridge, from the door in the tower's back along the same edge of the road: a travertine deck on
             brick arches in tiers, like an aqueduct, the piers standing on the ramp. Where the ramp has come too near
             the deck for an arch the wall under it is solid. The rail to the road ends where the deck is a step above
             the ramp, so you walk on and off there. */
          let sLand = sLo + dir * D,
            sRail = sLand;
          while ((sEnd - sLand) * dir > 0 && profileY(pr, sLand) < yTop - 0.03) {
            sLand += dir * 0.25;
            if (profileY(pr, sLand) < yTop - 0.7) sRail = sLand;
          }
          const sA = sLo + dir * D,
            sB = clamp(sLand + dir * 0.4, 0, sm.len),
            Lb = Math.abs(sB - sA),
            n = Math.max(1, Math.round(Lb / 4.2)),
            wB = W - 0.5,
            yt = yD - 0.3,
            TIER = 7,
            E = j => {
              const s = sA + (dir * Lb * j) / n;
              return j
                ? [P(s, vF - (side * wB) / 2), P(s, vF + (side * wB) / 2), s]
                : [f(D / 2 - 0.02, (rs * wB) / 2), f(D / 2 - 0.02, (-rs * wB) / 2), s];
            },
            rail = (p, q, inw) => {
              const w = [inw[0] * 0.12, inw[1] * 0.12];
              wall('wkGate', p, q, yD, yD + 1.0, yD);
              wall('bronzeP', p, q, yD + 1.0, yD + 1.07, yD);
              solid([p, q, [q[0] + w[0], q[1] + w[1]], [p[0] + w[0], p[1] + w[1]]], yD, yD + 1.3);
            };
          for (let j = 0; j < n; j++) {
            const [Ai, Ao, s0] = E(j),
              [Bi, Bo, s1] = E(j + 1),
              span = Math.hypot(Bi[0] - Ai[0], Bi[1] - Ai[1]),
              wd = Math.hypot(Ao[0] - Ai[0], Ao[1] - Ai[1]) || 1,
              dn = [(Ao[0] - Ai[0]) / wd, (Ao[1] - Ai[1]) / wd],
              gLow = Math.min(profileY(pr, s0), profileY(pr, s1)),
              base = Math.min(gLow, ...[Ai, Ao, Bi, Bo].map(q => hAt(q[0], q[1]))) - 0.4,
              r = (span - 1.0) / 2, // piers a metre thick
              deck = [Ai, Bi, Bo, Ao];
            if (span < 0.1) continue;
            flat('travRoof', deck, yD);
            solid(deck, yt, yD);
            wall('marble', Ai, Bi, yt + 0.07, yD, yt);
            wall('neonT', Ai, Bi, yt, yt + 0.07, yt); // a line of light under the deck's edge to the road
            wall('marble', Bo, Ao, yt, yD, yt);
            if (yt - gLow < 2.4 || r < 0.8) {
              wall('wkBrick', Ai, Bi, base, yt, base);
              wall('wkBrick', Bo, Ao, base, yt, base);
              solid(deck, base, yt);
            } else {
              for (let y1 = yt; y1 > base;) {
                let y0 = y1 - TIER;
                if (y0 < gLow + 3) y0 = base;
                else flat('wkBrick', deck, y0); // the top of the tier below, seen through the arch
                const ow = 2 * Math.min(r, Math.max(0.8, y1 - y0 - 1.0));
                mkArchWall('wkBrick', Ai, Bi, y0, y1, ow, y1 - 0.55 - ow / 2, null, dn, wd, true);
                y1 = y0;
              }
              // the pier at the upper end of the span is one you cannot walk through
              if (j < n - 1)
                solid(
                  [
                    P(s1 - 0.5, vF - (side * wB) / 2),
                    P(s1 + 0.5, vF - (side * wB) / 2),
                    P(s1 + 0.5, vF + (side * wB) / 2),
                    P(s1 - 0.5, vF + (side * wB) / 2)
                  ],
                  base,
                  yt
                );
            }
            rail(Ao, Bo, [-dn[0], -dn[1]]);
            const tR = clamp(((sRail - s0) * dir) / (Math.abs(s1 - s0) || 1), 0, 1);
            if (tR > 0.05) rail(Ai, lerp2(Ai, Bi, tR), dn);
            if (j === n - 1) wall('marble', Bi, Bo, yt, yD, yt);
            else {
              // a lamp on a bronze post at every pier, on the side away from the road
              const q = lerp2(Bo, Bi, 0.1),
                at = (u, v) => [q[0] + u, q[1] + v];
              box('bronzeP', at, -0.04, 0.04, -0.04, 0.04, yD, yD + 2.3, null);
              box('neonT', at, -0.17, 0.17, -0.17, 0.17, yD + 2.3, yD + 2.66, null);
            }
          }
          if (W3.liftLog) W3.liftLog.push([c[0], c[1], yF, yD - yF, Lb].map(v => +v.toFixed(1)));
          return sLand;
        };
        for (const [s0, sHi, yLo, yHi, sg] of plan) {
          const nT = Math.ceil((yHi - yLo) / LIFT_MAX);
          let sLo = s0;
          for (let t = 1; t <= nT; t++) sLo = liftTower(sLo, yLo + ((yHi - yLo) * t) / nT, sg, sHi);
        }
      }
      if (p.kind === 'triumph') {
        // giant porphyry columns with gilded globes, and statues on pedestals between them, along both pavements
        let k = 0;
        for (let s = 8; s < sm.len - 8; s += 13, k++) {
          const i = near(s);
          if (pr.e[i] > 0.3) continue;
          for (const sg of [-1, 1]) {
            const v = sg * (K.road / 2 + K.walk * 0.45),
              q = F(i)(s - sm.s[i], v);
            if (car(q) || nearMark(q) || keptOff(q[0], q[1])) continue;
            const y = pr.d[i] + 0.1,
              f = frame(q[0], q[1], Math.atan2(sm.ny[i], sm.nx[i]));
            if (k % 2 === 0) {
              IMP = true;
              column(f, 0, 0, y, y + 22, 1.05);
              IMP = false;
              domeAt(f, 0, 0, 1.5, y + 22.4, 'goldR', 'glazedGold');
              loft(
                [ring(f, 0, 0, 1.5, 16, y + 22.4), ring(f, 0, 0, 1.5, 16, y + 22.45)],
                'goldR',
                'glazedGold',
                y + 22.4,
                true
              );
            } else {
              solid(box('marble', f, -1.3, 1.3, -1.3, 1.3, y, y + 3.4, 'travRoof'), y, y + 3.4);
              box('marble', f, -1.5, 1.5, -1.5, 1.5, y + 3.1, y + 3.5, 'travRoof');
              statue(f, 0, 0, y + 3.5, 1.15, (k >> 1) % 3 === 0 ? 'goldR' : 'bronzeP');
              brazier(f, 0, -2.2, y);
              brazier(f, 0, 2.2, y);
            }
          }
        }
      } else if (p.kind === 'gstair') {
        // broad steps up the slope, a glowing cascade down the middle, balustrades, braziers on the landings, a basin at the foot
        const half = K.road / 2,
          ch = 1.3,
          run = 0.75;
        let prev = pr.d[0] <= pr.d[sm.n - 1] ? profileY(pr, 0) : null,
          kk = 0;
        const lo = pr.d[0] <= pr.d[sm.n - 1] ? 0 : sm.n - 1;
        for (let s = 0; s + run <= sm.len; s += run, kk++) {
          const i = near(s),
            j = near(s + run),
            yS = profileY(pr, s),
            y = Math.max(yS, profileY(pr, s + run)), // a tread lies at its uphill edge, clear of the ramp under it
            u0 = s - sm.s[i],
            u1 = s + run - sm.s[j],
            A = (u, v) => F(i)(u0 + u, v),
            Bq = v => F(j)(u1, v);
          for (const [v0, v1] of [
            [-half, -ch - 0.3],
            [ch + 0.3, half]
          ]) {
            flat('travRoof', [A(0, v0), Bq(v0), Bq(v1), A(0, v1)], y + 0.05);
            if (prev !== null && Math.abs(y - prev) > 0.02)
              wall('marble', A(0, v0), A(0, v1), Math.min(prev, y) + 0.05, Math.max(prev, y) + 0.05, Math.min(prev, y));
          }
          const yN = profileY(pr, s + run);
          quad(
            'W:aquaFall',
            P3(A(0, -ch), yS + 0.15),
            P3(A(0, ch), yS + 0.15),
            P3(Bq(ch), yN + 0.15),
            P3(Bq(-ch), yN + 0.15),
            Z2,
            Z2,
            Z2,
            Z2
          );
          flat('aquaGlow', [A(0, -ch), A(0, ch), Bq(ch), Bq(-ch)], Math.min(yS, yN) - 0.05);
          for (const v of [-ch - 0.3, ch]) wall('marble', A(0, v), Bq(v), y + 0.05, y + 0.6, y);
          if (kk % 4 === 0)
            for (const v of [-half, half - 0.25]) {
              wall(
                'marble',
                A(0, v),
                F(near(s + run * 4))(s + run * 4 - sm.s[near(s + run * 4)], v),
                y + 0.05,
                y + 1.05,
                y
              );
            }
          if (kk % 14 === 7) for (const sg of [-1, 1]) brazier(F(i), u0, sg * (half - 0.9), y + 0.05);
          prev = y;
        }
        const iL = lo,
          yL = pr.d[iL],
          fL = F(iL),
          dirL = iL === 0 ? -1 : 1;
        loft(
          [ring(fL, dirL * 4.5, 0, 4.2, 20, yL - 0.4), ring(fL, dirL * 4.5, 0, 4.2, 20, yL + 0.5)],
          'marble',
          'travRoof',
          yL - 0.4,
          true
        );
        flat(
          'aquaGlow',
          ring(fL, dirL * 4.5, 0, 3.8, 20, 0).map(q => [q[0], q[2]]),
          yL + 0.52
        );
      } else if (p.kind === 'quay') {
        /* Embankment: the line is the top of the quay wall. The water side is found from the land; on the land side a paved cap
         at street level as wide as the road's corridor (QUAY_CAP), up to the house fronts, a stone parapet along the edge, the
         wall face down to a lower walk by the water, a stair down every 140 m. The working edge (89-water-edge.js, street
         walk item 4d, 18 Dec 2026): the lower walk sits 0.6 m over the water so the wall is tall enough for brick vaults
         with tenants, in groups; a crane with cargo every 60 m or so, fish stalls, moored barges and skiffs, bollards,
         amber fire bowls. On the sea (p.sea) also boat sheds along the back of the quay and now and then a Roman mole. */
        const mid = near(sm.len / 2),
          w = hAt(...F(mid)(0, 12)) < hAt(...F(mid)(0, -12)) ? 1 : -1,
          yW = WATER + 0.6;
        const yTa = [];
        for (let i = 0; i < sm.n; i++) yTa.push(Math.max(WATER + 3.2, hAt(...F(i)(0, -w * 12))));
        const yTs = yTa.map((_, i) => {
          let a = 0,
            c = 0;
          for (let k = Math.max(0, i - 3); k <= Math.min(sm.n - 1, i + 3); k++) {
            a += yTa[k];
            c++;
          }
          return a / c;
        });
        const stairs = [];
        for (let s2 = 60; s2 < sm.len - 40; s2 += 140) stairs.push(s2);
        const inStair = s2 => stairs.some(a => s2 > a - 2 && s2 < a + 26);
        const Q = P4 => (w > 0 ? P4 : P4.slice().reverse());
        // ---- the working edge's plan along this quay ----
        const G = (i, du) => (u, v) => F(i)(u + (du || 0), w * v),
          hq = (s2, k) => weH(F(near(s2))(0, 0), k),
          // stretches kept free for the water-bus stops of the boats (01-map/boats.js), when they exist
          stops = (typeof boatStops === 'function' ? boatStops() : [])
            .filter(b => b.q === p)
            .map(b => [b.s0 - 10, b.s1 + 10]),
          inStop = (a, b2) => stops.some(([x0, x1]) => b2 > x0 && a < x1),
          // turning of the line over a stretch (radians): the vaults, cranes and barges keep to the straighter parts
          turn = (a, b2) => {
            const i = near(Math.max(0, a)),
              j = near(Math.min(sm.len, b2));
            return Math.abs(
              Math.atan2(sm.nx[i] * sm.ny[j] - sm.ny[i] * sm.nx[j], sm.nx[i] * sm.nx[j] + sm.ny[i] * sm.ny[j])
            );
          },
          // nothing at the quay's ends, where it meets a bridge's arcade or runs under the coast avenue's arch
          clear = (a, b2) =>
            a > 12 &&
            b2 < sm.len - 12 &&
            !stairs.some(x => b2 > x - 4 && a < x + 28) &&
            !inStop(a, b2) &&
            !nearMark(F(near((a + b2) / 2))(0, -w * 4));
        const vaultAt = new Map(), // sample index of a vault's middle -> tenant
          vaultSeg = new Set(), // segments the vaults take (no wall face, no solid under the paving there)
          taken = []; // [s0, s1] stretches of the land-side band already used
        const moles = [];
        if (p.sea)
          for (let s2 = 100; s2 < sm.len - 50; s2 += 220) {
            const sc = s2 + ((hq(s2, 15) * 40) | 0);
            if (sc > sm.len - 40 || !clear(sc - 6, sc + 6) || turn(sc - 6, sc + 6) > 0.1) continue;
            moles.push(sc);
            taken.push([sc - 6, sc + 6]);
          }
        for (let g0 = 20; g0 < sm.len - 30; g0 += 40) {
          const h = hq(g0, 1);
          if (h > 0.7) continue;
          const n = 3 + ((hq(g0, 2) * 3) | 0),
            sA = g0 + ((hq(g0, 3) * 10) | 0),
            sB = sA + n * 6;
          if (!clear(sA - 2, sB) || turn(sA, sB) > 0.12 || taken.some(([x0, x1]) => sB > x0 && sA - 2 < x1)) continue;
          for (let k = 0; k < n; k++) {
            const c = near(sA + 2 + k * 6);
            if (c < 1 || c > sm.n - 3) continue;
            vaultAt.set(c, (hq(sm.s[c], 4) * 5) | 0);
            vaultSeg.add(c - 1);
            vaultSeg.add(c);
          }
          taken.push([sA - 2, sB]);
        }
        const isTaken = (a, b2) => taken.some(([x0, x1]) => b2 > x0 && a < x1);
        const cranes = [];
        for (let s2 = 36; s2 < sm.len - 20; s2 += 60) {
          const sc = (s2 + (hq(s2, 5) - 0.5) * 16) | 0;
          if (!clear(sc - 4, sc + 4) || isTaken(sc - 4, sc + 4) || turn(sc - 6, sc + 6) > 0.15) continue;
          cranes.push(sc);
          taken.push([sc - 4, sc + 4]);
        }
        for (let i = 0; i < sm.n - 1; i++) {
          const j = i + 1,
            Pp = (k, v) => F(k)(0, v),
            yT = (yTs[i] + yTs[j]) / 2,
            vlt = vaultSeg.has(i);
          // the paving runs 2 m on under the house fronts, so no strip of bare ground is left between (the 2 m zone cells
          // of the block behind end up to a cell short of the corridor's edge)
          flat('travRoof', Q([Pp(i, -w * (QUAY_CAP + 2)), Pp(j, -w * (QUAY_CAP + 2)), Pp(j, 0), Pp(i, 0)]), yT);
          if (!vlt) solid(Q([Pp(i, -w * QUAY_CAP), Pp(j, -w * QUAY_CAP), Pp(j, 0), Pp(i, 0)]), yT - 3, yT);
          if (!inStair(sm.s[i])) {
            wall('marble', Pp(i, w * 0.05), Pp(j, w * 0.05), yT, yT + 1.0, yT);
            wall('marble', Pp(j, w * 0.25), Pp(i, w * 0.25), yT, yT + 1.0, yT);
            flat('travRoof', Q([Pp(i, w * 0.05), Pp(j, w * 0.05), Pp(j, w * 0.25), Pp(i, w * 0.25)]), yT + 1.0);
          }
          if (!vlt)
            for (const [a, b] of [
              [Pp(i, w * 0.3), Pp(j, w * 0.3)],
              [Pp(j, w * 0.3), Pp(i, w * 0.3)]
            ])
              wall('ashlar', a, b, yW, yT, yW);
          flat('travRoof', Q([Pp(i, w * 0.3), Pp(j, w * 0.3), Pp(j, w * 6), Pp(i, w * 6)]), yW);
          solid(Q([Pp(i, w * 0.3), Pp(j, w * 0.3), Pp(j, w * 6), Pp(i, w * 6)]), WATER - 3, yW);
          for (const [a, b] of [
            [Pp(i, w * 6), Pp(j, w * 6)],
            [Pp(j, w * 6), Pp(i, w * 6)]
          ])
            wall('ashlar', a, b, WATER - 1.5, yW, WATER - 1.5);
          // a line of moss and wet stone at the waterline
          quad(
            'W:moss',
            P3(Pp(i, w * 6.03), WATER - 0.1),
            P3(Pp(j, w * 6.03), WATER - 0.1),
            P3(Pp(j, w * 6.03), WATER + 0.25),
            P3(Pp(i, w * 6.03), WATER + 0.25),
            Z2,
            Z2,
            Z2,
            Z2
          );
        }
        for (const [c, kind] of vaultAt) weVault(G(c), yW, yTs[c], kind);
        for (const sc of cranes) {
          const i = near(sc);
          weCrane(G(i, sc - sm.s[i]), yTs[i], yW, hq(sc, 6));
        }
        // fish stalls on the land-side band, between the vaults and cranes
        for (let s2 = 14; s2 < sm.len - 14; s2 += 22) {
          const su = s2 + ((hq(s2, 7) * 6) | 0);
          if (hq(s2, 8) < 0.35 || !clear(su - 3, su + 3) || isTaken(su - 3, su + 3)) continue;
          const i = near(su);
          weStall(G(i, su - sm.s[i]), yTs[i], hq(su, 9));
        }
        // fire bowls on the lower walk (they were cyan cubes), and the benches between
        for (let s2 = 12; s2 < sm.len - 6; s2 += 24) {
          if (inStair(s2)) continue;
          const i = near(s2),
            f = G(i, s2 - sm.s[i]);
          weFireBowl(f, 0, 1.1, yW);
          box('marble', f, 4, 6, 0.7, 1.3, yW, yW + 0.45, 'travRoof');
        }
        // bollards along the walk's edge, a moored boat beside many of them
        for (let s2 = 6; s2 < sm.len - 6; s2 += 8) {
          if (inStop(s2 - 1, s2 + 1)) continue;
          const i = near(s2);
          weBollard(G(i, s2 - sm.s[i]), 0, 5.55, yW);
        }
        for (let s2 = 10; s2 < sm.len - 20;) {
          const big = hq(s2, 10) < 0.55,
            len = big ? 12 + ((hq(s2, 11) * 5) | 0) : 5 + ((hq(s2, 11) * 3) | 0),
            i = near(s2),
            f = G(i, s2 - sm.s[i]),
            deep = hAt(...f(len / 2, 6.25 + (big ? 3.4 : 1.6) / 2)) < WATER - 0.8;
          if (hq(s2, 12) < 0.62 && deep && !inStop(s2, s2 + len) && turn(s2, s2 + len) < 0.08)
            weBarge((u, v) => f(u, v + 6.0), len, big, hq(s2, 13));
          s2 += len + 3 + ((hq(s2, 14) * 14) | 0);
        }
        if (p.sea) {
          /* the sea: boat sheds, fry stalls and net lofts along the back of the quay, a Roman mole now and then */
          const back = -(QUAY_CAP + 9);
          let r0 = 6;
          for (let s2 = 8; s2 <= sm.len - 6; s2 += 2) {
            const end = s2 > sm.len - 8 || s2 - r0 >= 30 || turn(r0, s2) > 0.06 || nearMark(F(near(s2))(0, -w * 15));
            if (!end) continue;
            if (s2 - r0 > 8 && !nearMark(F(near(r0))(0, -w * 15))) {
              const i = near(r0);
              weSheds(G(i, r0 - sm.s[i]), 0, s2 - r0, yTs[near((r0 + s2) / 2)], back);
            }
            r0 = s2 + (s2 - r0 >= 30 ? 0.5 : 4);
          }
          for (const sc of moles) {
            const i = near(sc);
            weMole(G(i, sc - sm.s[i]), yW, 26 + ((hq(sc, 16) * 16) | 0), hq(sc, 17));
          }
          // its ends: an end wall and a stair down to the sand at both, the pocket beach after it (p.beach)
          const i1 = sm.n - 1;
          weEnd((u, v) => F(0)(-u, w * v), yTs[0], yW);
          weEnd(G(i1), yTs[i1], yW);
          if (p.beach) weBeach(G(i1), p.beach);
        }
        for (const a of stairs) {
          const i = near(a),
            yT = yTs[i],
            f = frame(...F(i)(a - sm.s[i], 0), Math.atan2(-sm.nx[i], sm.ny[i])),
            n = Math.ceil((yT - yW) / 0.3),
            run = 0.6;
          for (let k = 0; k < n; k++) {
            const y1 = yT - (k * (yT - yW)) / n,
              v0 = Math.min(w * 0.35, w * 2.7),
              v1 = Math.max(w * 0.35, w * 2.7);
            solid(box('marble', f, k * run, (k + 1) * run + 0.02, v0, v1, yW - 0.2, y1, 'travRoof'), yW - 0.2, y1);
          }
          box('marble', f, -0.3, n * run, w > 0 ? 2.7 : -2.95, w > 0 ? 2.95 : -2.7, yW, yT + 1.0, 'travRoof');
        }
      } else if (p.kind === 'rail' && p.water) {
        /* The specus: a stone channel along each side of the deck, placed from the rail's half width so it follows the
           deck: a base slab on stepped corbels, ashlar walls with a coping, dark water with moss at the waterline,
           stretches covered with slabs, now and then a bronze sluice; lime and damp streaks run down the channel's
           outer face and the arcade below, where it has leaked for centuries. */
        const hw = K.road / 2,
          dwA = hw + 0.6,
          wi = hw + 1.7,
          wo = hw + 3.3,
          T = 0.35,
          kS = 'W:specus';
        for (let i = 0; i < sm.n - 1; i++) {
          if (pr.e[i] < 2 || pr.e[i + 1] < 2) continue;
          const j = i + 1,
            d0 = pr.d[i] - 0.5,
            d1 = pr.d[j] - 0.5,
            s0 = sm.s[i],
            s1 = sm.s[j],
            P = (k, v, y) => P3(F(k)(0, v), y),
            yi = (d0 + d1) / 2;
          for (const sg of [-1, 1]) {
            const W = v => sg * v,
              out = [sm.nx[i] * sg, 0, sm.ny[i] * sg],
              inn = [-out[0], 0, -out[2]],
              face = (key, v, ya, yb, dir, vs) =>
                oquad(key, P(i, W(v), d0 + ya), P(j, W(v), d1 + ya), P(j, W(v), d1 + yb), P(i, W(v), d0 + yb), dir, [
                  [s0 / (vs || 1), ya],
                  [s1 / (vs || 1), ya],
                  [s1 / (vs || 1), yb],
                  [s0 / (vs || 1), yb]
                ]),
              top = (key, v0, v1, y, dir) =>
                oquad(
                  key,
                  P(i, W(v0), d0 + y),
                  P(j, W(v0), d1 + y),
                  P(j, W(v1), d1 + y),
                  P(i, W(v1), d0 + y),
                  dir || [0, 1, 0],
                  [
                    [s0, v0],
                    [s1, v0],
                    [s1, v1],
                    [s0, v1]
                  ]
                );
            // base slab (y relative to the water line d - 0.5): -1.4 to -1.0, from the deck edge to the outer wall
            top(kS, dwA, wo + T, -1.4, [0, -1, 0]);
            face(kS, wo + T, -1.4, 0.7, out);
            // inner wall wi - T .. wi, top at +0.5; outer wall wo .. wo + T, top at +0.7; copings
            face(kS, wi - T, -1.0, 0.5, inn);
            face(kS, wi, -1.0, 0.5, out);
            face(kS, wo, -1.0, 0.7, inn);
            top(kS, wi - T - 0.06, wi + 0.06, 0.5);
            top(kS, wo - 0.06, wo + T + 0.06, 0.7);
            face(kS, wo + T + 0.06, 0.55, 0.7, out);
            // the water, and moss along the waterline on both walls
            top('R:aqWater', wi, wo, -0.15);
            face('W:moss', wi + 0.01, -0.15, 0.2, out);
            face('W:moss', wo - 0.01, -0.15, 0.25, inn);
            if (hash2(s0 * 0.7, sg * 3.1) > 0.55) top('R:moss', wo - 0.06, wo + T + 0.06, 0.71);
            // lime and damp streaks down the channel's outer face and the arcade face under it
            const st = (v, ya, yb, dir) =>
              oquad(
                'W:streak',
                P(i, W(v), d0 + ya),
                P(j, W(v), d1 + ya),
                P(j, W(v), d1 + yb),
                P(i, W(v), d0 + yb),
                dir,
                [
                  [s0 / 8, 0],
                  [s1 / 8, 0],
                  [s1 / 8, 1],
                  [s0 / 8, 1]
                ]
              );
            st(wo + T + 0.07, -1.4, 0.55, out);
            // cover slabs over six metres in every thirty
            if ((s0 + (sg > 0 ? 0 : 15)) % 30 < 6) {
              top(kS, wi - T, wo + T, 0.92);
              top(kS, wi - T, wo + T, 0.7, [0, -1, 0]);
              face(kS, wo + T + 0.02, 0.7, 0.92, out);
            }
          }
          // stepped stone corbels under the slab, every third metre or so
          if (i % 2 === 0)
            for (const sg of [-1, 1]) {
              const q = F(i)(0, sg * (dwA + wo + T) * 0.5),
                fq = frame(q[0], q[1], Math.atan2(sm.ny[i], sm.nx[i])),
                half = (wo + T - dwA) / 2;
              box('specus', fq, -half + 0.0, half, -0.35, 0.35, yi - 1.95, yi - 1.4, null);
              box(
                'specus',
                fq,
                -half + (sg > 0 ? 0 : 0.6),
                half - (sg > 0 ? 0.6 : 0),
                -0.3,
                0.3,
                yi - 2.55,
                yi - 1.95,
                null
              );
              box(
                'specus',
                fq,
                -half + (sg > 0 ? 0 : 1.2),
                half - (sg > 0 ? 1.2 : 0),
                -0.25,
                0.25,
                yi - 3.05,
                yi - 2.55,
                null
              );
            }
          // a bronze sluice across the channel every 150 m: two posts, a lintel, a gate, a hand wheel on a screw
          if (Math.floor(sm.s[i] / 150) !== Math.floor(sm.s[j] / 150))
            for (const sg of [-1, 1]) {
              const q = F(i)(0, sg * (wi + wo) * 0.5),
                fq = frame(q[0], q[1], Math.atan2(sm.ny[i], sm.nx[i])),
                hv = (wo - wi) / 2 + 0.15;
              for (const u of [-hv, hv]) box('bronzeP', fq, u - 0.1, u + 0.1, -0.1, 0.1, yi - 1.0, yi + 1.7, 'bronzeR');
              box('bronzeP', fq, -hv - 0.12, hv + 0.12, -0.12, 0.12, yi + 1.55, yi + 1.75, 'bronzeR');
              box('bronzeP', fq, -hv + 0.1, hv - 0.1, -0.04, 0.04, yi - 0.9, yi + 0.7, 'bronzeR');
              box('bronzeP', fq, -0.02, 0.02, -0.02, 0.02, yi + 1.75, yi + 2.15, null);
              box('redPlain', fq, -0.34, 0.34, -0.03, 0.03, yi + 2.1, yi + 2.18, null);
              box('redPlain', fq, -0.04, 0.04, -0.03, 0.03, yi + 1.8, yi + 2.48, null);
            }
        }
        // streaks down the arcade: on the spandrel over each arch and down the pier beside it, on both faces
        for (const a of W3.archFalls) {
          if (a.id !== p.id) continue;
          const yD = a.yc + 1.8,
            u0 = (a.x * 0.37 + a.z * 0.11) % 1;
          for (const sg of [-1, 1]) {
            const nx = -a.ez * sg,
              nz = a.ex * sg,
              off = (K.road / 2 + 0.6) * 0.92 + 0.04,
              Pf = (t, y) => [a.x + a.ex * t + nx * off, y, a.z + a.ez * t + nz * off],
              sq = (t0, t1, ya, yb, us) =>
                oquad(
                  'W:streak',
                  Pf(t0, ya),
                  Pf(t1, ya),
                  Pf(t1, yb),
                  Pf(t0, yb),
                  [nx, 0, nz],
                  [
                    [us, 0],
                    [us + (t1 - t0) / 8, 0],
                    [us + (t1 - t0) / 8, 1],
                    [us, 1]
                  ]
                );
            sq(-a.r * 0.9, a.r * 0.9, a.yc + 0.15, yD, u0);
            const pc = a.r * 1.25,
              yb = Math.max(a.g, yD - 11);
            sq(pc - 0.8, pc + 0.8, yb, yD, (u0 + 0.5) % 1);
          }
        }
        // a curtain of water through the arches: every arch over the river, every second one over land
        let k = 0;
        for (const a of W3.archFalls) {
          if (a.id !== p.id) continue;
          const wet = a.g < WATER;
          if (!wet && k++ % 2) continue;
          const ys = a.yc - a.r,
            hw = a.r * 0.62,
            top = ys + Math.sqrt(a.r * a.r - hw * hw) - 0.15,
            g0 = wet ? WATER - 0.1 : a.g + 0.05;
          for (const [off, sc] of [
            [0, 1],
            [0.35, 0.8],
            [-0.35, 0.8]
          ]) {
            const ox = -a.ez * off,
              oz = a.ex * off,
              L = [a.x - a.ex * hw * sc + ox, a.z - a.ez * hw * sc + oz],
              Rr = [a.x + a.ex * hw * sc + ox, a.z + a.ez * hw * sc + oz];
            quad('W:aqFall', P3(L, top), P3(Rr, top), P3(Rr, g0), P3(L, g0), Z2, Z2, Z2, Z2);
          }
          const fq = frame(a.x, a.z, Math.atan2(a.ez, a.ex));
          if (wet) box('aqFall', fq, -hw * 1.3, hw * 1.3, -2.2, 2.2, g0, g0 + 0.4, 'aqWater');
          else {
            box('marble', fq, -hw - 0.9, hw + 0.9, -2.6, 2.6, g0, g0 + 0.8, 'travRoof');
            flat('aqWater', [fq(-hw - 0.4, -2.1), fq(hw + 0.4, -2.1), fq(hw + 0.4, 2.1), fq(-hw - 0.4, 2.1)], g0 + 0.7);
          }
        }
      }
    }
