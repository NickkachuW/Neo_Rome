  /* ================= Stepped insulae, 15 to 20 floors: the terraced hill (zoning items 17 and 74) =================
     Option A of docs/zoning/round2/stepped-insulae-options.png. From 15 painted floors a Stepped insulae block is no
     longer a row of lots each terracing back into its own depth (that turns into slabs and needles when tall); the
     whole block is one broad building that steps back on all four sides: an arcaded base on the street line with the
     portico of today's stepped insula, then a tier every three floors, each set back by one terrace (4.5 to 7.5 m deep)
     with a balustrade, a box hedge, small trees and vines hanging over the floor below. Same walls as today's stepped
     lots (base, tier and top families of romeAttr), same facade relief while low enough, same neon band, trade and
     blade signs, and the same cable and pipe density (W3.ranch kind 'step'): neon 2, cables 1, signs 2.
     The tiers take three floors each; what is left (up to 8 floors) goes to the base, so a block with room for only
     two terraces stops at 14 floors and one with three at 17 rather than rising as a sheer slab.
     The middle of the block is solid (dark); no light court. steppedHill returns false where the block cannot hold
     at least two terraces (too narrow, a hole in it, inside the megastructure); romeBlock then builds today's
     stepped lots, capped at 14 floors. W3.hillLog = [] before a build collects one entry per block tried. */
  const HILL = { T0: 4.5, T1: 7.5, core: 8, per: 3, baseMax: 8, seg: 16 };
  /* ---- sections up the slope (round 3, docs/zoning/round3/stepped-hill-uphill.png, top panel): on a slope the block
     is cut across into bands perpendicular to the fall of the ground, each standing on its own floor level, the whole
     stepped mass of a band raised by sh[j]. Hs = null: one level (flat ground, exactly as before). ---- */
  const HSEC = { flat: 1.5, step: 3.0, minW: 9 };
  const hillSections = (P0, yF) => {
    if (W3.hillNoSections) return null;
    const sm = [];
    for (const e of hillEdges(P0)) {
      const n = Math.max(1, Math.ceil(e.L));
      for (let i = 0; i < n; i++) {
        const q = e.pt((e.L * i) / n, 0);
        sm.push([q[0], q[1], hAt(q[0], q[1])]);
      }
    }
    let lo = Infinity,
      hi = -Infinity,
      mx = 0,
      mz = 0,
      mh = 0;
    for (const q of sm) {
      lo = Math.min(lo, q[2]);
      hi = Math.max(hi, q[2]);
      mx += q[0];
      mz += q[1];
      mh += q[2];
    }
    if (hi - lo < HSEC.flat) return null;
    mx /= sm.length;
    mz /= sm.length;
    mh /= sm.length;
    // the fall of the ground: a plane fitted to the outline (least squares)
    let a = 0,
      bb = 0,
      c = 0,
      r1 = 0,
      r2 = 0;
    for (const q of sm) {
      const x = q[0] - mx,
        z = q[1] - mz,
        h = q[2] - mh;
      a += x * x;
      bb += x * z;
      c += z * z;
      r1 += x * h;
      r2 += z * h;
    }
    const det = a * c - bb * bb;
    let gx = det ? (r1 * c - r2 * bb) / det : 0,
      gz = det ? (r2 * a - r1 * bb) / det : 0;
    const gl = Math.hypot(gx, gz);
    if (gl < 1e-4) return null;
    /* the cuts: straight across the block, square to the fall of the ground (the fitted plane, turned by up to 30
       degrees where that suits the ground better); swept up the slope, a band is cut off once the ground along its
       street front has risen HSEC.step, never narrower than HSEC.minW */
    const plan = ang => {
      const d = [Math.cos(ang), Math.sin(ang)],
        ss = sm.map(q => [q[0] * d[0] + q[1] * d[1], q[2]]).sort((x, y) => x[0] - y[0]),
        smin = ss[0][0],
        smax = ss[ss.length - 1][0],
        cuts = [];
      let st = smin,
        l = Infinity,
        h = -Infinity,
        prev = smin;
      for (const [s, g] of ss) {
        if (s - st >= HSEC.minW && Math.max(h, g) - Math.min(l, g) > HSEC.step && smax - s >= HSEC.minW * 0.5) {
          st = (prev + s) / 2;
          cuts.push(st);
          l = h = g;
        } else {
          l = Math.min(l, g);
          h = Math.max(h, g);
        }
        prev = s;
      }
      if (cuts.length && smax - cuts[cuts.length - 1] < HSEC.minW) cuts.pop();
      const n = cuts.length + 1,
        bl = new Array(n).fill(Infinity),
        bh = new Array(n).fill(-Infinity);
      for (const [s, g] of ss) {
        let j = 0;
        while (j < cuts.length && s >= cuts[j]) j++;
        bl[j] = Math.min(bl[j], g);
        bh[j] = Math.max(bh[j], g);
      }
      let worst = 0;
      for (let j = 0; j < n; j++) worst = Math.max(worst, bh[j] - bl[j]);
      return { d, cuts, n, bl, bh, worst };
    };
    const a0 = Math.atan2(gz, gx);
    let best = null;
    for (let k = 0; k <= 10; k++) {
      const ang = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.105,
        pl = plan(ang);
      if (!best || pl.worst < best.worst - 0.25 || (pl.worst < best.worst + 0.25 && pl.n < best.n)) best = pl;
    }
    const { d, cuts, n } = best,
      sOf = (x, z) => x * d[0] + z * d[1],
      // each band on the middle of the ground along its own street front: at most half its rise exposed or buried
      sh = best.bl.map((l, j) => (l + best.bh[j]) / 2 - yF);
    // a cut must not graze a corner of the outline
    for (let k = 0; k < cuts.length; k++)
      while (P0.some(q => Math.abs(sOf(q[0], q[1]) - cuts[k]) < 1e-4)) cuts[k] += 3e-4;
    const band = (x, z) => {
      const s = sOf(x, z);
      let j = 0;
      while (j < cuts.length && s >= cuts[j]) j++;
      return j;
    };
    return { n, d, pp: [-d[1], d[0]], sOf, cuts, sh, band, drop: hi - lo, worst: best.worst };
  };
  const hSh = (Hs, x, z) => (Hs ? Hs.sh[Hs.band(x, z)] : 0);
  // the pieces of an edge e (of hillEdges) in each band: [{ua, ub, sh}]
  const hillSubs = (Hs, e) => {
    if (!Hs) return [{ ua: 0, ub: e.L, sh: 0 }];
    const sP = Hs.sOf(e.P[0], e.P[1]),
      sQ = Hs.sOf(e.Q[0], e.Q[1]),
      us = [0];
    const cs = Hs.cuts.filter(c => (c - sP) * (c - sQ) < 0).map(c => (e.L * (c - sP)) / (sQ - sP));
    cs.sort((x, y) => x - y);
    us.push(...cs, e.L);
    const out = [];
    for (let i = 0; i + 1 < us.length; i++) {
      if (us[i + 1] - us[i] < 1e-3) continue;
      const m = e.pt((us[i] + us[i + 1]) / 2, 0);
      out.push({ ua: us[i], ub: us[i + 1], sh: hSh(Hs, m[0], m[1]) });
    }
    return out;
  };
  // where a cut line (s = c) runs inside an outline: intervals [t0, t1] along the line (t: along Hs.pp)
  const hillCutIv = (Hs, p, c) => {
    if (!p) return [];
    const ts = [];
    for (let i = 0; i < p.length; i++) {
      const A = p[i],
        B = p[(i + 1) % p.length],
        fa = Hs.sOf(A[0], A[1]) - c,
        fb = Hs.sOf(B[0], B[1]) - c;
      if (fa < 0 === fb < 0) continue;
      const t = fa / (fa - fb),
        x = A[0] + (B[0] - A[0]) * t,
        z = A[1] + (B[1] - A[1]) * t;
      ts.push(x * Hs.pp[0] + z * Hs.pp[1]);
    }
    ts.sort((x, y) => x - y);
    const iv = [];
    for (let i = 0; i + 1 < ts.length; i += 2) iv.push([ts[i], ts[i + 1]]);
    return iv;
  };
  // intervals a minus intervals b
  const hillIvSub = (a, b) => {
    let cur = a.slice();
    for (const [b0, b1] of b) {
      const nx = [];
      for (const [a0, a1] of cur) {
        if (b1 <= a0 || b0 >= a1) nx.push([a0, a1]);
        else {
          if (b0 > a0) nx.push([a0, b0]);
          if (b1 < a1) nx.push([b1, a1]);
        }
      }
      cur = nx;
    }
    return cur.filter(([x, y]) => y - x > 0.3);
  };
  const hillCutPt = (Hs, c, t) => [Hs.d[0] * c + Hs.pp[0] * t, Hs.d[1] * c + Hs.pp[1] * t];
  /* every stretch of the cut lines inside `p` and outside `q`, on the side of the higher band: cb(A, B, pt, shHi, dSh)
     with A, B on the cut line, pt a frame along it whose v points into the higher band, dSh the height of the step */
  const hillCutRuns = (Hs, p, q, cb) => {
    if (!Hs) return;
    Hs.cuts.forEach((c, k) => {
      const dSh = Hs.sh[k + 1] - Hs.sh[k];
      if (Math.abs(dSh) < 0.05) return;
      const up = dSh > 0, // the band past the cut (larger s) is the higher one
        shHi = up ? Hs.sh[k + 1] : Hs.sh[k];
      for (const [t0, t1] of hillIvSub(hillCutIv(Hs, p, c), hillCutIv(Hs, q, c))) {
        let A = hillCutPt(Hs, c, t0),
          B = hillCutPt(Hs, c, t1);
        let pt = frame(A[0], A[1], Math.atan2(B[1] - A[1], B[0] - A[0]));
        const v1 = pt(0, 1),
          intoHi = Hs.sOf(v1[0], v1[1]) - c > 0 === up;
        if (!intoHi) {
          [A, B] = [B, A];
          pt = frame(A[0], A[1], Math.atan2(B[1] - A[1], B[0] - A[0]));
        }
        cb(A, B, pt, shHi, Math.abs(dSh), Math.hypot(B[0] - A[0], B[1] - A[1]));
      }
    });
  };
  // the part of a convex polygon where sign * (s - c) >= 0
  const hillClipC = (Hs, poly, c, sign) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i],
        B = poly[(i + 1) % poly.length],
        fa = sign * (Hs.sOf(A[0], A[1]) - c),
        fb = sign * (Hs.sOf(B[0], B[1]) - c);
      if (fa >= 0) out.push(A);
      if (fa >= 0 !== fb >= 0) {
        const t = fa / (fa - fb);
        out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
      }
    }
    return out;
  };
  /* the pieces of a simple polygon (counter-clockwise) where sign * (s - c) >= 0: the crossings of the cut line are
     paired along it, each exit joined to the entry it faces */
  const hillSplit = (Hs, poly, c, sign) => {
    const f = poly.map(q => sign * (Hs.sOf(q[0], q[1]) - c));
    if (f.every(v => v >= 0)) return [poly];
    if (f.every(v => v < 0)) return [];
    const nodes = [],
      xs = [];
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length,
        A = poly[i],
        B = poly[j];
      if (f[i] >= 0) nodes.push({ p: A });
      if (f[i] >= 0 !== f[j] >= 0) {
        const t = f[i] / (f[i] - f[j]),
          p = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t],
          nd = { p, x: f[i] >= 0 ? 'exit' : 'entry', t: p[0] * Hs.pp[0] + p[1] * Hs.pp[1], i: nodes.length };
        nodes.push(nd);
        xs.push(nd);
      }
    }
    xs.sort((a, b) => a.t - b.t);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      if (xs[i].x === xs[i + 1].x) return [hillClipC(Hs, poly, c, sign)]; // degenerate: fall back to a plain clip
      xs[i].mate = xs[i + 1];
      xs[i + 1].mate = xs[i];
    }
    const seen = new Set(),
      pieces = [];
    for (const st of xs) {
      if (st.x !== 'entry' || seen.has(st)) continue;
      const pc = [];
      let i = st.i,
        guard = 0;
      while (guard++ < nodes.length * 2) {
        const nd = nodes[i];
        if (nd.x === 'entry') {
          if (seen.has(nd)) break;
          seen.add(nd);
        }
        pc.push(nd.p);
        if (nd.x === 'exit') {
          if (!nd.mate) break;
          i = nd.mate.i;
          continue;
        }
        i = (i + 1) % nodes.length;
      }
      if (pc.length >= 3) pieces.push(pc);
    }
    return pieces;
  };
  // a polygon cut into the bands: [{p, sh}]
  const hillBands = (Hs, poly) => {
    if (!Hs) return [{ p: poly, sh: 0 }];
    const out = [];
    let rest = [poly];
    for (let k = 0; k <= Hs.cuts.length; k++) {
      let here = rest;
      if (k < Hs.cuts.length) {
        here = [].concat(...rest.map(q => hillSplit(Hs, q, Hs.cuts[k], -1)));
        rest = [].concat(...rest.map(q => hillSplit(Hs, q, Hs.cuts[k], 1)));
      }
      for (const q of here) if (Math.abs(polyArea(q)) > 0.5) out.push({ p: q, sh: Hs.sh[k] });
    }
    return out;
  };
  // a level surface between an outline and an optional hole inside it, facing up (on a slope: each band at its level)
  const hillFlat = (key, outer, inner, y, Hs) => {
    const c = outer.map(q => new THREE.Vector2(q[0], q[1])),
      h = inner ? [inner.map(q => new THREE.Vector2(q[0], q[1]))] : [];
    let tris;
    try {
      tris = THREE.ShapeUtils.triangulateShape(c, h);
    } catch (e) {
      return;
    }
    const all = c.concat(...h),
      k = bk('R:' + key);
    const up = (a, b, d, yy) => {
      if ((b.y - a.y) * (d.x - a.x) - (b.x - a.x) * (d.y - a.y) < 0) [b, d] = [d, b];
      tri3(k, [a.x, yy, a.y], [b.x, yy, b.y], [d.x, yy, d.y], Z2, Z2, Z2);
    };
    for (const [i, j, l] of tris) {
      const a = all[i],
        b = all[j],
        d = all[l];
      if (!Hs) {
        up(a, b, d, y);
        continue;
      }
      for (let n = 0; n <= Hs.cuts.length; n++) {
        let pc = [
          [a.x, a.y],
          [b.x, b.y],
          [d.x, d.y]
        ];
        if (n > 0) pc = hillClipC(Hs, pc, Hs.cuts[n - 1], 1);
        if (n < Hs.cuts.length && pc.length >= 3) pc = hillClipC(Hs, pc, Hs.cuts[n], -1);
        if (pc.length < 3) continue;
        const v = pc.map(q => new THREE.Vector2(q[0], q[1]));
        for (let m = 1; m + 1 < v.length; m++) up(v[0], v[m], v[m + 1], y + Hs.sh[n]);
      }
    }
  };
  const hillCCW = p => (p && polyArea(p) < 0 ? p.slice().reverse() : p);
  // q lies inside p with at least dmin between them, and no corner of p pokes into q
  const hillNested = (q, p, dmin) =>
    q.every(r => pointInPoly(r[0], r[1], p) && distToPoly(r[0], r[1], p) >= dmin) &&
    !p.some(r => pointInPoly(r[0], r[1], q));
  // each edge of an outline (counter-clockwise) with a frame: u along it, v into the outline
  const hillEdges = p =>
    p.map((P, i) => {
      const Q = p[(i + 1) % p.length],
        L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      return { P, Q, L, pt: frame(P[0], P[1], Math.atan2(Q[1] - P[1], Q[0] - P[0])), i };
    });
  // the turn at the start of edge e: true where the corner is re-entrant (the outline bends inward)
  const hillReflex = (p, i) => {
    const n = p.length,
      A = p[(i + n - 1) % n],
      B = p[i],
      C = p[(i + 1) % n];
    return (B[0] - A[0]) * (C[1] - B[1]) - (B[1] - A[1]) * (C[0] - B[0]) < 0;
  };
  /* the dressing of one terrace: the outline `out` at height y, the next tier standing on `inn`. A balustrade on the
     edge, a box hedge behind it, small trees (cypress or clipped bay) down the middle, pots, vines over the edge and
     now and then a pergola against the tier behind. */
  const hillTerrace = (out, inn, y, T, sd, Hs) => {
    hillFlat('garden', out, inn, y + 0.05, Hs);
    // on a slope: nothing that would straddle a step between two bands
    const clear = (q, r) => !Hs || Hs.cuts.every(c => Math.abs(Hs.sOf(q[0], q[1]) - c) > r);
    for (const e of hillEdges(out)) {
      const { pt, L } = e;
      if (L < 1.2) continue;
      const h = hash2(e.P[0] * 0.71 + sd, e.P[1] * 1.13 + y);
      for (const { ua, ub, sh } of hillSubs(Hs, e)) {
        const yy = y + sh,
          ha = ua === 0 ? 0.6 : ua,
          hb = ub === L ? L - 0.6 : ub,
          va = ua === 0 ? 0.4 : ua,
          vb = ub === L ? L - 0.4 : ub;
        box('marble', pt, ua, ub, 0.05, 0.3, yy, yy + 0.95, 'travRoof');
        if (L > 3 && hb - ha > 0.3) box('hedge', pt, ha, hb, 0.4, 1.0, yy, yy + 0.85, 'hedgeTop');
        if (L > 3 && h < 0.55 && vb - va > 0.3)
          wall('vine', pt(va, -0.06), pt(vb, -0.06), yy + 0.9 - 3.3, yy + 0.9, yy + 0.9 - 3.3);
      }
      if (!inn) continue;
      const vm = 1.0 + (T - 1.0) * 0.45,
        ok = (u, v, r) => {
          const q = pt(u, v);
          return (
            pointInPoly(q[0], q[1], out) &&
            !pointInPoly(q[0], q[1], inn) &&
            distToPoly(q[0], q[1], inn) > r &&
            clear(q, r + 0.4)
          );
        },
        yAt = (u, v) => {
          const q = pt(u, v);
          return y + hSh(Hs, q[0], q[1]);
        };
      const nt = Math.floor((L - 4) / 7);
      for (let k = 0; k <= nt; k++) {
        const u = nt ? 2 + ((L - 4) * k) / nt : L / 2,
          ht = hash2(u * 1.7 + e.P[0], e.P[1] * 0.9 + k);
        if (L < 4 || ht > 0.7 || !ok(u, vm, 1.4)) continue;
        if (ht < 0.42) vCypress(pt, u, vm, yAt(u, vm) + 0.05, 0.55 + 0.2 * hash2(ht, 3.3));
        else vTree(pt, u, vm, yAt(u, vm) + 0.05, 0.6);
      }
      for (let u = 1.5; u < L - 1; u += 3.1)
        if (hash2(u * 1.3 + e.P[1], h * 17) < 0.35 && ok(u, T - 0.7, 0.3))
          rfPut(RO.pot, pt, u, T - 0.7, yAt(u, T - 0.7), 1, 0.9 + 0.3 * hash2(u, sd), 1, null);
      if (
        L > 12 &&
        T >= 5.4 &&
        h > 0.86 &&
        ok(L / 2 - 3, T - 0.5, 0.2) &&
        ok(L / 2 + 3, T - 0.5, 0.2) &&
        clear(pt(L / 2, T - 0.5), 3.5)
      )
        vPergola(pt, L / 2 - 3, L / 2 + 3, T - 3, T - 0.5, yAt(L / 2, T - 0.5));
    }
    // where the higher band's terrace ends over the lower one: the balustrade, the hedge and vines down the step
    hillCutRuns(Hs, out, inn, (A, B, pt, shHi, dSh, len) => {
      const yy = y + shHi,
        hv = hash2(A[0] * 0.53 + sd, A[1] * 0.71 + y);
      box('marble', pt, 0, len, 0.05, 0.3, yy, yy + 0.95, 'travRoof');
      if (len > 1.5) box('hedge', pt, 0.3, len - 0.3, 0.4, 1.0, yy, yy + 0.85, 'hedgeTop');
      if (hv < 0.55 && len > 1)
        wall(
          'vine',
          pt(0.2, -0.06),
          pt(len - 0.2, -0.06),
          yy + 0.9 - Math.min(3.3, dSh + 0.9),
          yy + 0.9,
          yy + 0.9 - 3.3
        );
    });
  };
  const steppedHill = (b, yF, y0, pole, rb) => {
    const log = W3.hillLog,
      F = b.floors,
      fail = why => {
        if (log) log.push({ floors: F, built: 0, why, r: +pole.r.toFixed(1) });
        return false;
      };
    if (GROUND_OVR !== null || HEIGHT_CAP !== null) return fail('mega');
    if (b.holes.length) return fail('hole');
    const P0 = hillCCW(simplifyClosed(b.outer, 1.0));
    if (P0.length < 3) return fail('shape');
    let nT = Math.min(Math.floor((F - 3) / HILL.per), Math.floor((pole.r - HILL.core) / HILL.T0));
    if (nT < 2) return fail('narrow');
    /* the tiers: each one the tier below moved in by one terrace (mitred; traced from the distance field where the
       mitre fails on an awkward shape or comes out narrower than 85% of the terrace anywhere along the edge below).
       The terrace depth is as broad as the block allows, up to 7.5 m. */
    const narrowest = (p, q) => {
      let m = Infinity;
      for (const e of hillEdges(p))
        for (let u = 0; u <= e.L + 0.01; u += Math.max(0.5, e.L / Math.ceil(e.L))) {
          const r = e.pt(u, 0);
          m = Math.min(m, distToPoly(r[0], r[1], q));
        }
      return m;
    };
    const tiersFor = T => {
      const ps = [P0],
        dT = [];
      for (let k = 1; k <= nT; k++) {
        const prev = ps[k - 1],
          good = q =>
            q && Math.abs(polyArea(q)) >= 40 && hillNested(q, prev, T * 0.6) && narrowest(prev, q) >= T * 0.85;
        let q = hillCCW(insetPoly(prev, T));
        if (!good(q)) {
          const lp = fieldLoops(polyField(prev), T + 0.7, 30)[0]; // a little further: the 2 m grid rounds inward
          q = lp ? hillCCW(simplifyClosed(lp, 0.6)) : null;
          if (!good(q)) break;
        }
        ps.push(q);
        dT.push(narrowest(prev, q));
      }
      ps.dT = dT;
      return ps;
    };
    const Tw = clamp((pole.r - HILL.core) / nT, HILL.T0, HILL.T1);
    let T = Tw,
      polys = tiersFor(T);
    if (polys.length < nT + 1 && Tw > HILL.T0) {
      const p2 = tiersFor(HILL.T0);
      if (p2.length > polys.length) {
        polys = p2;
        T = HILL.T0;
      }
    }
    nT = polys.length - 1;
    if (nT < 2) return fail('inset');
    const base = Math.min(HILL.baseMax, F - HILL.per * nT),
      Fb = base + HILL.per * nT,
      FH = 3.3,
      GF = 4.8,
      yG = yF + GF,
      yBase = yG + (base - 1) * FH,
      seed = (b.seed * 9973) | 0,
      o = { rome: 'step', romeBase: rb, FH, GF, step: 3.5 },
      pos = [pole.x, pole.y];
    // the walls of the tiers and the top: one family across the block (the same drift over the map as the lots)
    const h0 = hash2(pole.x * 0.37, pole.y * 0.53 + seed),
      atB = romeAttr(h0, false, hash2(h0 * 7919, seed + 3), hash2(h0 * 104729, seed + 11), Fb, seed, o, pos),
      atB2 = romeAttr(hash2(h0, 5.5), false, hash2(h0, 6.6), hash2(h0, 7.7), Fb, seed, o, pos),
      tierKey = k => (k === nT ? atB.top : k % 2 ? atB.tier : atB2.tier),
      Hs = hillSections(P0, yF),
      Y0 = { yF, yG, yBase };
    /* ---- the base: an arcade on the street line, the base floors over it, cut into shop fronts of about 16 m, each
       with its own wall, arcade paint, neon band and signs, as the lots of today's stepped insula ---- */
    const pool = TRADE_BY.m;
    for (const { p, sh } of hillBands(Hs, P0)) solid(p, y0, yBase + sh);
    for (const e of hillEdges(P0)) {
      const { pt, L } = e;
      for (const sb of hillSubs(Hs, e)) {
        // the whole base of a band stands on its own level: Y0 raised by sb.sh
        const yF = Y0.yF + sb.sh,
          yG = Y0.yG + sb.sh,
          yBase = Y0.yBase + sb.sh,
          A0 = sb.ua === 0 ? e.P : pt(sb.ua, 0),
          A1 = sb.ub === L ? e.Q : pt(sb.ub, 0);
        if (L < 4) {
          wall('plinth', A0, A1, y0, yF, yF);
          wall(atB.wall, A0, A1, yF, yBase, yF);
          continue;
        }
        const o0 = pt(0, 0),
          o1 = pt(0, -1),
          t1 = pt(1, 0),
          nOut = [o1[0] - o0[0], o1[1] - o0[1]],
          tU = [t1[0] - o0[0], t1[1] - o0[1]],
          rx0 = hillReflex(P0, e.i),
          rx1 = hillReflex(P0, (e.i + 1) % P0.length),
          sL = sb.ub - sb.ua,
          nS = Math.max(1, Math.round(sL / HILL.seg));
        for (let s = 0; s < nS; s++) {
          const u0 = sb.ua + (sL * s) / nS,
            u1 = sb.ua + (sL * (s + 1)) / nS,
            len = u1 - u0,
            F0 = pt(u0, 0),
            F1 = pt(u1, 0),
            M = pt((u0 + u1) / 2, 0),
            h = hash2(M[0] * 0.913 + seed, M[1] * 0.577),
            at = romeAttr(h, false, hash2(h * 7919, seed + 3), hash2(h * 104729, seed + 11), Fb, seed, o, M),
            gKey0 = at.ground === 'thermG' && len < 6 ? 'tabG' : at.ground;
          ngLot(M, yF); // its floors and its ground floor's state (00-core/districts.js)
          const gKey = ngGroundKey(gKey0, M[0] * 0.37 + M[1] * 0.11) || gKey0;
          wall('plinth', F0, F1, y0, yF, yF);
          wall(gKey, F0, F1, yF, yG, yF);
          wall(at.wall, F0, F1, yG, yBase, yG);
          const nb = Math.max(1, Math.round(len / 3.6)),
            bw = len / nb;
          door(nb % 2 ? F0 : pt(u0 + bw, 0), F1, nOut, yF, 2.2, 3.3, 'arcDoor', 0);
          for (const [y, d] of [
            [yG, 0.35],
            [yBase, 0.5]
          ]) {
            const C0 = pt(u0, -d),
              C1 = pt(u1, -d);
            wall('marble', C0, C1, y - 0.3, y + 0.3, 0);
            flat('travRoof', [F0, F1, C1, C0], y + 0.3);
            flat('travRoof', [F0, F1, C1, C0], y - 0.3);
          }
          reliefBase(pt, u0, u1, at, o, yF, yG, yBase);
          const nP = gKey === 'thermG' ? Math.max(1, Math.round(len / BAY.thermG)) : nb;
          for (let k = 1; k < nP; k++) {
            const u = u0 + (k * len) / nP;
            box('marble', pt, u - 0.34, u + 0.34, -0.32, 0, yF + 0.25, (rfOn(o) ? yG : yBase) - 0.3, 'travRoof');
          }
          // trade signs on the first base floor (as romeLot)
          for (let k = 0; k < nb; k++) {
            const hf = hash2(u0 * 7.3 + k * 1.9 + F0[0], F0[1] * 2.1 + k),
              uc = u0 + (k + 0.5) * bw,
              hw = Math.min(bw - 0.9, 2.7) / 2;
            if (hf < 0.18 || hw < 0.6 || yBase - yG < 1.6) continue;
            decal(
              'trades',
              pt,
              uc - hw,
              uc + hw,
              -0.06,
              yG + 0.5,
              yG + 0.5 + hw,
              0,
              R2SIGNS.cell('trades', pool[(hf * pool.length) | 0])
            );
          }
          // the portico over the pavement, short of a re-entrant corner so two porticos do not cross
          const pv = -2.3,
            yb2 = yG - 0.55,
            p0 = s === 0 && sb.ua === 0 && rx0 ? u0 + 2.6 : u0,
            p1 = s === nS - 1 && sb.ub === L && rx1 ? u1 - 2.6 : u1,
            hv = hash2(F0[0] * 0.37 + u0, F0[1] * 0.91),
            builtOut = mayBuildOut(pt, p0, p1, 2.4); // 05-street-rules.js
          if (p1 - p0 > 4 && builtOut) {
            const nc = Math.max(1, Math.round((p1 - p0) / 3.6)),
              cw = (p1 - p0) / nc;
            for (let k = 0; k <= nc; k++) {
              const u = clamp(p0 + k * cw, p0 + 0.45, p1 - 0.45);
              column(pt, u, pv + 0.4, pavementY(pt, u, pv + 0.4, yF), yb2, 0.27);
            }
            wall('marble', pt(p0, pv), pt(p1, pv), yb2, yG + 0.3, 0);
            wall('marble', pt(p0, pv), pt(p0, 0), yb2, yG + 0.3, 0);
            wall('marble', pt(p1, 0), pt(p1, pv), yb2, yG + 0.3, 0);
            flat('loggiaDark', [pt(p0, pv), pt(p1, pv), pt(p1, 0), pt(p0, 0)], yb2);
            flat('tile', [pt(p0 - 0.1, pv - 0.25), pt(p1 + 0.1, pv - 0.25), pt(p1, 0), pt(p0, 0)], yG + 0.32);
            if (hv < 0.6)
              wall('vine', pt(p0 + 0.2, pv - 0.06), pt(p1 - 0.2, pv - 0.06), yG + 0.3 - 3.3, yG + 0.3, yG + 0.3 - 3.3);
            if (hv > 0.7)
              for (let k = 0; k < nc; k++) {
                const u = p0 + (k + 0.5) * cw;
                box(
                  'pot',
                  pt,
                  u - 0.3,
                  u + 0.3,
                  pv + 0.2,
                  pv + 0.8,
                  yG + 0.32,
                  yG + 0.82,
                  k % 2 ? 'flowerR' : 'flowerP'
                );
              }
          }
          // a blade sign standing out past the portico (the stepped share, as romeLot)
          if (len > 5 && hash2(u1 * 1.7 + F0[1], F0[0] * 0.3) < 0.45) {
            const ti = pool[(hash2(F0[0] * 9.1, u0 * 3.3) * pool.length) | 0],
              us = u0 + 0.7,
              sv0 = builtOut ? -2.7 : -0.3,
              sv1 = sv0 - 1.3,
              // 2.6 m clear over the street under its outer edge (on a steep street it can lie above the floor)
              ys0 = Math.max(yG + 1.4, pavementY(pt, us, sv1 - 0.3, yG + 12) + 2.6),
              ys1 = Math.min(ys0 + Math.min(5.2, yBase - yG - 0.5), yBase - 0.3),
              A = pt(us, sv0),
              B2 = pt(us, sv1),
              A2 = pt(us + 0.14, sv0),
              B3 = pt(us + 0.14, sv1),
              [c0, c1, c2, c3] = R2SIGNS.cell('blades', ti),
              bk2 = movingNeonKey('blades', hash2(us * 3.1, ys0 * 1.7));
            if (ys1 > ys0 + 2) {
              quad(bk2, P3(A, ys0), P3(B2, ys0), P3(B2, ys1), P3(A, ys1), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
              quad(bk2, P3(B3, ys0), P3(A2, ys0), P3(A2, ys1), P3(B3, ys1), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
              wall('metal', B2, B3, ys0, ys1, ys0);
              avoidBlade(A, B2, ys0, ys1);
              flat('grey', [A, B2, B3, A2], ys1);
              flat('grey', [A, B2, B3, A2], ys0);
              box('metal', pt, us - 0.06, us + 0.2, sv0 + 0.2, sv0 + 2.38, ys1 - 0.4, ys1 - 0.2, null);
            }
          }
          if (at.band) neonQuad(at.band, pt(u0 + 0.4, -0.37), pt(u1 - 0.4, -0.37), yG - 0.62, yG - 0.42);
          W3.ranch.push({ c: M, n: nOut, t: tU, w: len, yF, yG, top: yBase, kind: 'step' });
        }
      }
    }
    /* where a band stands higher than its neighbour: the side of its base between the two levels, a wall of the base
       family with its cornice, over the stretch of the cut that is not under the first tier */
    hillCutRuns(Hs, P0, polys[1], (A, B, pt, shHi, dSh, len) => {
      const yt = Y0.yBase + shHi,
        inside = pt(len / 2, 1);
      wall(atB.wall, A, B, yt - dSh, yt, Y0.yG + shHi, inside);
      const C0 = pt(0, -0.5),
        C1 = pt(len, -0.5);
      wall('marble', C0, C1, yt - 0.3, yt + 0.3, 0, inside);
      flat('travRoof', [A, B, C1, C0], yt + 0.3);
      flat('travRoof', [A, B, C1, C0], yt - 0.3);
    });
    /* ---- the tiers: three floors each, a cornice at the top, the relief of today's terraces while low enough ---- */
    for (let k = 1; k <= nT; k++) {
      const p = polys[k],
        yb0 = yBase + (k - 1) * HILL.per * FH,
        key = tierKey(k);
      for (const e of hillEdges(p)) {
        const { pt, L } = e;
        for (const { ua, ub, sh } of hillSubs(Hs, e)) {
          const yb = yb0 + sh,
            yt = yb + HILL.per * FH,
            A0 = ua === 0 ? e.P : pt(ua, 0),
            A1 = ub === L ? e.Q : pt(ub, 0);
          wall(key, A0, A1, yb, yt, yb);
          if (L < 2) continue;
          if (Hs) rfTop = Y0.yF + sh + RF_H; // the relief cap follows the band's own street level
          reliefTier(pt, key, ua, ub, 0, yb, yt, e.P[0] * 1.3 + e.P[1] * 0.7 + k, o, -1, ub - ua > 7);
          const C0 = pt(ua, -0.45),
            C1 = pt(ub, -0.45);
          wall('marble', C0, C1, yt - 0.55, yt, 0);
          flat('travRoof', [A0, A1, C1, C0], yt);
          flat('travRoof', [A0, A1, C1, C0], yt - 0.55);
        }
      }
      // the side of a higher band's tier over the lower band's next terrace (or roof): the tier's wall and cornice
      hillCutRuns(Hs, p, polys[k + 1], (A, B, pt, shHi, dSh, len) => {
        const yb = yb0 + shHi,
          yt = yb + HILL.per * FH,
          inside = pt(len / 2, 1);
        wall(key, A, B, yt - dSh, yt, yb, inside);
        const C0 = pt(0, -0.45),
          C1 = pt(len, -0.45);
        wall('marble', C0, C1, yt - 0.55, yt, 0, inside);
        flat('travRoof', [A, B, C1, C0], yt);
        flat('travRoof', [A, B, C1, C0], yt - 0.55);
      });
      for (const { p: q, sh } of hillBands(Hs, p)) solid(q, yb0 + sh, yb0 + sh + HILL.per * FH);
      hillTerrace(polys[k - 1], p, yb0, T, seed + k, Hs);
    }
    // the top: a garden behind the balustrade, a pavilion with a hipped roof or a pergola at its middle
    const top = polys[nT],
      yTop0 = yBase + nT * HILL.per * FH;
    hillTerrace(top, null, yTop0, T, seed + 99, Hs);
    // on a slope the pavilion stands on the broadest piece of the top, inside one band
    let tp = null,
      yTop = yTop0;
    if (!Hs) tp = polePoint(top, null);
    else
      for (const { p: q, sh } of hillBands(Hs, top)) {
        const pp = polePoint(q, null);
        if (!tp || pp.r > tp.r) {
          tp = pp;
          yTop = yTop0 + sh;
        }
      }
    const ht = hash2(tp.x * 0.31 + seed, tp.y * 0.47),
      ang = Math.atan2(top[1][1] - top[0][1], top[1][0] - top[0][0]),
      f = frame(tp.x, tp.y, ang);
    // a roof deck in the middle of the top, about one hill in two (12-craft-spots.js)
    const hd = tp.r > 7.5 && ht > 0.45 ? Math.min(7, tp.r - 1.2) : 0;
    if (hd && craftRoof(f, -hd, hd, -hd, hd, yTop, 5.3)) {
      // the deck takes the pavilion's place
    } else if (tp.r > 6) {
      if (ht < 0.55) {
        const w = Math.min(4, tp.r - 2.5),
          d = Math.min(3, tp.r - 3);
        box(pick(['ochreR', 'terraR', 'travR'], ht * 7), f, -w, w, -d, d, yTop, yTop + 3.1, 'tile');
        hipRoof(f, -w - 0.3, w + 0.3, -d - 0.3, d + 0.3, yTop + 3.1, 0.45);
        rfPut(RO.chim, f, w - 0.8, d - 0.8, yTop + 2.5, 1, 0.9, 1, null);
        door(f(-1, -d - 0.02), f(1, -d - 0.02), [f(0, -1)[0] - tp.x, f(0, -1)[1] - tp.y], yTop, 1.2, 2.2, 'arcDoor', 0);
        solid([f(-w, -d), f(w, -d), f(w, d), f(-w, d)], yTop, yTop + 3.1);
      } else vPergola(f, -3, 3, -1.8, 1.8, yTop);
    }
    if (log) {
      // the tallest blank plinth (floor level over the ground) and the deepest the arcade floor sinks under it
      let plinth = 0,
        sunk = 0,
        nU = 0,
        o15 = 0,
        o3 = 0;
      for (const e of hillEdges(P0))
        for (let u = 0; u <= e.L; u += 1) {
          const q = e.pt(u, 0),
            g = hAt(q[0], q[1]),
            lv = yF + hSh(Hs, q[0], q[1]);
          plinth = Math.max(plinth, lv - g);
          nU++;
          if (lv - g > 1.5) o15++;
          if (lv - g > 3) o3++;
          sunk = Math.max(sunk, g - lv);
        }
      log.push({
        sections: Hs ? Hs.n : 1,
        drop: Hs ? +Hs.drop.toFixed(2) : 0,
        plinth: +plinth.toFixed(2),
        sunk: +sunk.toFixed(2),
        outline: nU,
        over15: o15,
        over3: o3,
        worst: Hs ? +Hs.worst.toFixed(2) : 0,
        span: Hs
          ? +(Math.max(...P0.map(q => Hs.sOf(q[0], q[1]))) - Math.min(...P0.map(q => Hs.sOf(q[0], q[1])))).toFixed(1)
          : 0,
        x: +pole.x.toFixed(0),
        z: +pole.y.toFixed(0),
        floors: F,
        built: Fb,
        tiers: nT,
        base,
        T: +T.toFixed(2),
        minT: +Math.min(...polys.dT).toFixed(2),
        r: +pole.r.toFixed(1)
      });
    }
    return true;
  };
