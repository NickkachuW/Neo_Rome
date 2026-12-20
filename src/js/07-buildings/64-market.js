  /* ================= The Market quarter (zoning items 8 and 33) =================
     A domed bazaar of 2 to 4 floors (ZT.MARKET, called from romeBlock in 80-blocks.js). The block is cut by vaulted lanes
     with glass ridges into ranges of shops; every range is built to its street line on every side, with an arcade of lit
     shops and one line of red-orange neon on the street, a brick dome with a lit eye over each shop on its roof. Variety:
     each range picks its own dome size (and a few double domes), some rise a floor, some have a small court with a
     fountain, and a few corners (always the sharp ones) carry a taller building at the painted height. Very sharp noses
     are cut off as a small paved point. On deep blocks the great market hall (65-market-hall.js) stands on the longest
     street as the block's anchor, free on its other three sides, with open lanes round it.
     Light rule (item 63): neon 2 (one line per front), cables 1 (the Stepped insulae's density of pipes), signs 2 (blade
     signs on some fronts). Counts for the test tools in W3.marketLog when it is set to an object before a build. */
  const MKT = { lane: 6, gf: 4.8, fh: 3.3, cells: [5.6, 6.4, 7.2, 8.4] };
  const mkLog = (k, n) => {
    if (W3.marketLog) W3.marketLog[k] = (W3.marketLog[k] || 0) + (n === undefined ? 1 : n);
  };
  // the part of a polygon where nx * x + ny * y <= c
  const mkClip = (poly, nx, ny, c) => {
    const out = [],
      n = poly.length;
    for (let i = 0; i < n; i++) {
      const P = poly[i],
        Q = poly[(i + 1) % n],
        dp = nx * P[0] + ny * P[1] - c,
        dq = nx * Q[0] + ny * Q[1] - c;
      if (dp <= 0) out.push(P);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        const t = dp / (dp - dq);
        out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]);
      }
    }
    return out;
  };
  const mkRect = (poly, u0, u1, v0, v1) =>
    mkClean(mkClip(mkClip(mkClip(mkClip(poly, -1, 0, -u0), 1, 0, u1), 0, -1, -v0), 0, 1, v1));
  // drop repeated points and points on a straight line
  const mkClean = poly => {
    let p = poly.filter((q, i) => {
      const r = poly[(i + 1) % poly.length];
      return Math.hypot(r[0] - q[0], r[1] - q[1]) > 0.05;
    });
    for (let guard = 0; guard < 2 && p.length > 3; guard++)
      p = p.filter((q, i) => {
        const a = p[(i + p.length - 1) % p.length],
          c = p[(i + 1) % p.length],
          cr = (q[0] - a[0]) * (c[1] - q[1]) - (q[1] - a[1]) * (c[0] - q[0]);
        return Math.abs(cr) > 0.02 * Math.hypot(c[0] - a[0], c[1] - a[1]);
      });
    return p.length >= 3 ? p : [];
  };
  // a level polygon with holes, facing up, UVs in metres
  const mkFlat = (key, outer, holes, y) => {
    if (outer.length < 3) return;
    const hs = holes || [];
    let tris;
    try {
      tris = THREE.ShapeUtils.triangulateShape(
        outer.map(q => new THREE.Vector2(q[0], q[1])),
        hs.map(h => h.map(q => new THREE.Vector2(q[0], q[1])))
      );
    } catch (e) {
      return;
    }
    const all = outer.concat(...hs),
      k = bk('R:' + key);
    for (const [ia, ib, ic] of tris) {
      const a = all[ia];
      let b = all[ib],
        c = all[ic];
      if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b];
      tri3(k, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], a, b, c);
    }
  };
  /* A paved polygon laid on the ground, lift metres over it: cut along the terrain's own triangles (its 8 m squares,
     halved on the diagonal as hAt reads them), so each piece lies flat on one of them. A level sheet at the height of
     the ground under its middle lay under the ground on the uphill side of every slope and hung in the air downhill. */
  const mkDrape = (key, P, lift) => {
    if (P.length < 3) return;
    const half = (poly, a, b, c) => {
      // the part of poly where a x + b z <= c
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i],
          q = poly[(i + 1) % poly.length],
          dp = a * p[0] + b * p[1] - c,
          dq = a * q[0] + b * q[1] - c;
        if (dp <= 0) out.push(p);
        if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
          const t = dp / (dp - dq);
          out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
      }
      return out;
    };
    const gyL = q => Math.max(SHORE, hAt(q[0], q[1])) + lift,
      k = bk('R:' + key);
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const q of P) {
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
      z0 = Math.min(z0, q[1]);
      z1 = Math.max(z1, q[1]);
    }
    for (let j = Math.floor(z0 / HC); j <= Math.floor(z1 / HC); j++)
      for (let i = Math.floor(x0 / HC); i <= Math.floor(x1 / HC); i++) {
        let sq = half(P, -1, 0, -i * HC);
        sq = half(sq, 1, 0, (i + 1) * HC);
        sq = half(sq, 0, -1, -j * HC);
        sq = half(sq, 0, 1, (j + 1) * HC);
        if (sq.length < 3) continue;
        for (const sg of [1, -1]) {
          const pc = half(sq, sg, sg, sg * (i + j + 1) * HC);
          if (pc.length < 3 || Math.abs(polyArea(pc)) < 0.004) continue;
          let tris;
          try {
            tris = THREE.ShapeUtils.triangulateShape(
              pc.map(q => new THREE.Vector2(q[0], q[1])),
              []
            );
          } catch (e) {
            continue;
          }
          for (const [ia, ib, ic] of tris) {
            const a = pc[ia];
            let b = pc[ib],
              c = pc[ic];
            if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b];
            tri3(k, [a[0], gyL(a), a[1]], [b[0], gyL(b), b[1]], [c[0], gyL(c), c[1]], a, b, c);
          }
        }
      }
  };
  // a wall from P to Q turned to face the world direction out
  const mkWall = (key, P, Q, yb, yt, yRef, out) => {
    if ((P[1] - Q[1]) * out[0] + (Q[0] - P[0]) * out[1] < 0) wall(key, Q, P, yb, yt, yRef);
    else wall(key, P, Q, yb, yt, yRef);
  };
  /* A wall from P to Q, yb to yt, with a round-arched opening of width ow in its middle, springing at ys (crown ys + ow/2).
     dn: the unit direction behind the wall; with d > 0 the opening gets reveals that deep, and then either a glass fill
     (key fill) at the back of them, or, with back, the same wall again at the back (a gateway you walk through). */
  const mkArchWall = (key, P, Q, yb, yt, ow, ys, fill, dn, d, back) => {
    const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    if (len < 0.5) return;
    const tx = (Q[0] - P[0]) / len,
      tz = (Q[1] - P[1]) / len,
      r = Math.min(ow, len) / 2,
      sm = len / 2,
      s0 = sm - r,
      s1 = sm + r,
      N = Math.max(6, Math.round(r * 2.2)),
      A = (s, y, dd) => [P[0] + tx * s + dn[0] * dd, y, P[1] + tz * s + dn[1] * dd],
      U = (s, y) => [s, y - yb],
      Wk = 'W:' + key;
    const face = dd => {
      if (s0 > 0.01) {
        quad(Wk, A(0, yb, dd), A(s0, yb, dd), A(s0, yt, dd), A(0, yt, dd), U(0, yb), U(s0, yb), U(s0, yt), U(0, yt));
        quad(
          Wk,
          A(s1, yb, dd),
          A(len, yb, dd),
          A(len, yt, dd),
          A(s1, yt, dd),
          U(s1, yb),
          U(len, yb),
          U(len, yt),
          U(s1, yt)
        );
      }
      for (let k = 0; k < N; k++) {
        const a0 = Math.PI - (Math.PI * k) / N,
          a1 = Math.PI - (Math.PI * (k + 1)) / N,
          e0 = sm + r * Math.cos(a0),
          e1 = sm + r * Math.cos(a1),
          h0 = ys + r * Math.sin(a0),
          h1 = ys + r * Math.sin(a1);
        if (yt - Math.max(h0, h1) < 0.02) continue;
        quad(
          Wk,
          A(e0, h0, dd),
          A(e1, h1, dd),
          A(e1, yt, dd),
          A(e0, yt, dd),
          U(e0, h0),
          U(e1, h1),
          U(e1, yt),
          U(e0, yt)
        );
      }
    };
    face(0);
    if (back) face(d);
    if (!(d > 0)) return;
    // the reveals: the jambs and the underside of the arch
    quad(Wk, A(s0, yb, 0), A(s0, yb, d), A(s0, ys, d), A(s0, ys, 0), [0, 0], [d, 0], [d, ys - yb], [0, ys - yb]);
    quad(Wk, A(s1, yb, 0), A(s1, yb, d), A(s1, ys, d), A(s1, ys, 0), [0, 0], [d, 0], [d, ys - yb], [0, ys - yb]);
    for (let k = 0; k < N; k++) {
      const a0 = Math.PI - (Math.PI * k) / N,
        a1 = Math.PI - (Math.PI * (k + 1)) / N,
        e0 = sm + r * Math.cos(a0),
        e1 = sm + r * Math.cos(a1),
        h0 = ys + r * Math.sin(a0),
        h1 = ys + r * Math.sin(a1);
      quad(Wk, A(e0, h0, 0), A(e1, h1, 0), A(e1, h1, d), A(e0, h0, d), [0, 0], [r / N, 0], [r / N, d], [0, d]);
    }
    if (!fill) return;
    const Fk = 'W:' + fill,
      kf = bk(Fk);
    if (ys > yb)
      quad(Fk, A(s0, yb, d), A(s1, yb, d), A(s1, ys, d), A(s0, ys, d), U(s0, yb), U(s1, yb), U(s1, ys), U(s0, ys));
    const C = A(sm, ys, d);
    for (let k = 0; k < N; k++) {
      const a0 = (Math.PI * k) / N,
        a1 = (Math.PI * (k + 1)) / N;
      tri3(
        kf,
        C,
        A(sm + r * Math.cos(a0), ys + r * Math.sin(a0), d),
        A(sm + r * Math.cos(a1), ys + r * Math.sin(a1), d),
        U(sm, ys),
        U(sm + r * Math.cos(a0), ys + r * Math.sin(a0)),
        U(sm + r * Math.cos(a1), ys + r * Math.sin(a1))
      );
    }
  };
  /* A barrel vault: F(s, x) is the ground point s along its axis and x across it; radius r, springing at ys, from s0 to
     s1. Segment k of N (from one springing to the other) takes the roof material keyOf(k); UVs in metres. */
  const mkBarrel = (F, s0, s1, r, ys, N, keyOf) => {
    for (let k = 0; k < N; k++) {
      const a0 = (Math.PI * k) / N,
        a1 = (Math.PI * (k + 1)) / N,
        x0 = -r * Math.cos(a0),
        x1 = -r * Math.cos(a1),
        h0 = ys + r * Math.sin(a0),
        h1 = ys + r * Math.sin(a1),
        P0 = F(s0, x0),
        P1 = F(s1, x0),
        P2 = F(s1, x1),
        P4 = F(s0, x1);
      quad(
        'R:' + keyOf(k),
        [P0[0], h0, P0[1]],
        [P1[0], h0, P1[1]],
        [P2[0], h1, P2[1]],
        [P4[0], h1, P4[1]],
        [s0, r * a0],
        [s1, r * a0],
        [s1, r * a1],
        [s0, r * a1]
      );
    }
  };
  // bronze ribs over a barrel, one every `every` metres
  const mkRibs = (F, s0, s1, r, ys, N, every, w) => {
    const n = Math.max(1, Math.round((s1 - s0) / every));
    for (let i = 0; i <= n; i++) {
      const s = clamp(s0 + ((s1 - s0) * i) / n, s0 + w / 2, s1 - w / 2);
      mkBarrel(F, s - w / 2, s + w / 2, r + 0.09, ys - 0.05, N, () => 'bronzeR');
    }
  };
  /* The half disc closing a barrel's end at s (dirS: the way the axis runs on from there, into the vault): glass in key
     with two bronze mullions (a great three-part window), a stone ring round it; ringKey null for none */
  const mkLunette = (F, s, dirS, r, ys, N, key, ringKey, mull) => {
    const kf = bk('W:' + key),
      C = F(s, 0),
      c3 = [C[0], ys, C[1]],
      at = (x, y, dd) => {
        const q = F(s + dirS * (dd || 0), x);
        return [q[0], y, q[1]];
      };
    for (let j = 0; j < N; j++) {
      const a0 = (Math.PI * j) / N,
        a1 = (Math.PI * (j + 1)) / N;
      tri3(
        kf,
        c3,
        at(-r * Math.cos(a0), ys + r * Math.sin(a0)),
        at(-r * Math.cos(a1), ys + r * Math.sin(a1)),
        [0, 0],
        [-r * Math.cos(a0), r * Math.sin(a0)],
        [-r * Math.cos(a1), r * Math.sin(a1)]
      );
      if (ringKey) {
        const R2 = r + 0.55;
        quad(
          'W:' + ringKey,
          at(-r * Math.cos(a0), ys + r * Math.sin(a0), -0.12),
          at(-r * Math.cos(a1), ys + r * Math.sin(a1), -0.12),
          at(-R2 * Math.cos(a1), ys + R2 * Math.sin(a1), -0.12),
          at(-R2 * Math.cos(a0), ys + R2 * Math.sin(a0), -0.12),
          Z2,
          Z2,
          Z2,
          Z2
        );
      }
    }
    if (!mull) return;
    const G = (x, dd) => F(s + dirS * dd, x);
    for (const x of [-r / 3, r / 3]) {
      const yt = ys + Math.sqrt(r * r - x * x) - 0.05;
      box('bronzeP', G, x - 0.1, x + 0.1, -0.16, 0.02, ys - 0.05, yt, null);
    }
    box('bronzeP', G, -r, r, -0.16, 0.02, ys - 0.15, ys + 0.05, null);
  };
  // a brick dome with a lit eye, on a low drum, standing on a roof at y (k: rise against the radius)
  const mkDome = (X, y, r, key, segs, k) => {
    const I = (u, v) => [u, v],
      C = (rr, yy) => ring(I, X[0], X[1], rr, segs, yy),
      y1 = y + 0.5,
      secs = [C(r, y - 0.1), C(r, y1)];
    for (const a of [0.5, 0.95, 1.25]) secs.push(C(r * Math.cos(a), y1 + r * k * Math.sin(a)));
    loft(secs, key, 'megaLamp', y, true);
    mkLog('domes');
  };
  // a warm lamp hung from a vault on a bronze rod
  const mkLamp = (X, yTop, drop) => {
    const I = (u, v) => [u, v];
    box('bronzeP', I, X[0] - 0.04, X[0] + 0.04, X[1] - 0.04, X[1] + 0.04, yTop - drop, yTop, null);
    box('megaLamp', I, X[0] - 0.24, X[0] + 0.24, X[1] - 0.24, X[1] + 0.24, yTop - drop - 0.55, yTop - drop, 'megaLamp');
  };
  // a blade sign standing out from a street front at s along P..Q (signs 2)
  const mkBlade = (P, Q, out, s, yb, yTop) => {
    const pool = TRADE_BY.m,
      len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    if (!pool.length || len < 1) return;
    const tx = (Q[0] - P[0]) / len,
      tz = (Q[1] - P[1]) / len,
      ti = pool[(hash2(P[0] * 9.1 + s, P[1] * 3.3) * pool.length) | 0],
      bx = P[0] + tx * s,
      bz = P[1] + tz * s,
      A = [bx + out[0] * 0.45, bz + out[1] * 0.45],
      B = [bx + out[0] * 1.75, bz + out[1] * 1.75],
      A2 = [A[0] + tx * 0.14, A[1] + tz * 0.14],
      B2 = [B[0] + tx * 0.14, B[1] + tz * 0.14],
      tall = yTop - yb > 8,
      ys0 = yb + (tall ? 5.5 : 2.6),
      ys1 = ys0 + (tall ? Math.min(4.6, yTop - ys0 - 0.6) : 2.0);
    const [c0, c1, c2, c3] = R2SIGNS.cell('blades', ti),
      bk2 = movingNeonKey('blades', hash2(bx * 1.3, bz * 2.1));
    quad(bk2, P3(A, ys0), P3(B, ys0), P3(B, ys1), P3(A, ys1), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
    quad(bk2, P3(B2, ys0), P3(A2, ys0), P3(A2, ys1), P3(B2, ys1), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
    wall('metal', B, B2, ys0, ys1, ys0);
    flat('grey', [A, B, B2, A2], ys1);
    flat('grey', [A, B, B2, A2], ys0);
    mkLog('signs');
  };
  /* A shop front from P to Q facing out: the plinth, an arcade of lit shops (arcR3, with its stone frames from
     35-facade-relief), then the upper floors in upKey to yTop. kind 'street' adds the neon line, the stone coping, signs
     and the pipes' anchor (W3.ranch); 'lane' and 'court' are the inside fronts, under lamps and no neon. */
  const mkFront = (kind, P, Q, out, y0b, yb, yTop, upKey, neonK) => {
    const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    if (len < 0.05) return;
    placesFront(kind, P, Q, out, yb); // people at the shops (crowd-places.js)
    const yA = yb + MKT.gf;
    if (yb > y0b) mkWall('plinth', P, Q, y0b, yb, yb, out);
    if (len >= 3.0 && yTop >= yA) {
      mkWall('arcR3', P, Q, yb, yA, yb, out);
      mkLog('shops', Math.max(1, Math.round(len / 3.6)));
    } else mkWall('megaB1', P, Q, yb, Math.min(yA, yTop), yb, out);
    if (yTop > yA + 0.02) mkWall(yTop - yA >= 2.6 ? upKey : 'megaB1', P, Q, yA, yTop, yA, out);
    if (kind !== 'street') return;
    const o = d => [
      [P[0] + out[0] * d, P[1] + out[1] * d],
      [Q[0] + out[0] * d, Q[1] + out[1] * d]
    ];
    if (len >= 3.0 && neonK) {
      const [N0, N1] = o(0.37);
      neonQuad(neonK, N0, N1, yA - 0.62, yA - 0.42);
    }
    const [C0, C1] = o(0.14);
    mkWall('marble', C0, C1, yTop - 0.4, yTop + 0.05, yTop, out);
    flat('travRoof', [P, Q, C1, C0], yTop + 0.05);
    if (len >= 7) {
      const hs = hash2(P[0] * 0.71 + Q[1] * 0.13, P[1] * 0.37 + Q[0] * 0.29);
      if (hs < 0.42) mkBlade(P, Q, out, hs < 0.21 ? 1.1 : len - 1.25, yb, yTop);
      W3.ranch.push({
        c: [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2],
        n: out,
        t: [(Q[0] - P[0]) / len, (Q[1] - P[1]) / len],
        w: len,
        yF: yb,
        yG: yA,
        top: yTop,
        kind: 'market'
      });
    }
  };
  /* HOOK (zoning item 35): the automata stable hall, written by another job, may appear now and then in a market block.
     Every block offers it one candidate, its largest range of shops (cand: poly, the outline in world coordinates;
     local and pt, the same in the block's frame, u along the street, v into the block; yF its floor; hash, a number in
     0..1 for this block; block, the block). Build the stable hall there and return true, and the bazaar leaves that
     piece to it; return false to leave it to the bazaar. Until the stable hall is written nothing is built here. */
  let marketStableHall = cand => false; // set by 77-stable-wiring.js

  const marketBlock = (b, yF, y0, pole) => {
    const F = clamp(b.floors, 2, 4),
      fb = F - 1,
      w = MKT.lane,
      hb = hash2(b.seed * 977, 31),
      neonK = hb < 0.5 ? 'neonP' : 'neonT',
      baseH = fl => MKT.gf + (fl - 1) * MKT.fh + 0.6;
    mkLog('blocks');
    let src = cleanCorners(b.outer, 2.5);
    for (let i = 0; i < src.length; i++) {
      const p = src[i],
        q = src[(i + 1) % src.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 30 && distToPoly((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b.outer) > 3) {
        src = simplifyClosed(b.outer, 1.2);
        break;
      }
    }
    const plainBlock = () => {
      addSolid(b.outer, b.holes, y0, yF + baseH(fb), 'brickR', 'cotto', yF);
      edgeDoors(b.outer, yF, 8, 2.2, 3.3, 'arcDoor', 0);
    };
    if (src.length < 3 || Math.abs(polyArea(src)) < 60) return plainBlock();
    // the block's frame: on its longest edge, u along it, v into the block
    let ie = 0,
      best = 0;
    for (let i = 0; i < src.length; i++) {
      const q = src[(i + 1) % src.length],
        l = Math.hypot(q[0] - src[i][0], q[1] - src[i][1]);
      if (l > best) {
        best = l;
        ie = i;
      }
    }
    const O = src[ie],
      Q0 = src[(ie + 1) % src.length],
      t = [(Q0[0] - O[0]) / best, (Q0[1] - O[1]) / best];
    let nI = [-t[1], t[0]];
    if (!pointInPoly((O[0] + Q0[0]) / 2 + nI[0] * 0.6, (O[1] + Q0[1]) / 2 + nI[1] * 0.6, src)) nI = [t[1], -t[0]];
    const pt = (u, v) => [O[0] + t[0] * u + nI[0] * v, O[1] + t[1] * u + nI[1] * v],
      wv = d => [t[0] * d[0] + nI[0] * d[1], t[1] * d[0] + nI[1] * d[1]],
      loc = q => [(q[0] - O[0]) * t[0] + (q[1] - O[1]) * t[1], (q[0] - O[0]) * nI[0] + (q[1] - O[1]) * nI[1]],
      Wp = poly => poly.map(q => pt(q[0], q[1])),
      gy = q => Math.max(SHORE, hAt(q[0], q[1])),
      cen = poly => {
        let cx = 0,
          cy = 0;
        for (const q of poly) {
          cx += q[0] / poly.length;
          cy += q[1] / poly.length;
        }
        return [cx, cy];
      };
    let L = src.map(loc);
    const sgL = polyArea(L) > 0 ? 1 : -1;
    // very sharp noses are cut off square, 2.8 m across; the point left over is paved, with a bronze post
    for (let guard = 0; guard < 6; guard++) {
      const n = L.length;
      let cut = false;
      for (let i = 0; i < n && !cut; i++) {
        const A = L[(i + n - 1) % n],
          V = L[i],
          C = L[(i + 1) % n],
          la = Math.hypot(A[0] - V[0], A[1] - V[1]),
          lc = Math.hypot(C[0] - V[0], C[1] - V[1]);
        if (la < 1 || lc < 1) continue;
        const e1 = [(A[0] - V[0]) / la, (A[1] - V[1]) / la],
          e2 = [(C[0] - V[0]) / lc, (C[1] - V[1]) / lc],
          th = Math.acos(clamp(e1[0] * e2[0] + e1[1] * e2[1], -1, 1)),
          convex = ((V[0] - A[0]) * (C[1] - V[1]) - (V[1] - A[1]) * (C[0] - V[0])) * sgL > 0;
        if (!convex || th > 0.62) continue;
        const bl = Math.hypot(e1[0] + e2[0], e1[1] + e2[1]) || 1,
          bis = [(e1[0] + e2[0]) / bl, (e1[1] + e2[1]) / bl],
          d = 1.4 / Math.tan(th / 2),
          s = d / Math.cos(th / 2);
        if (s > Math.min(la, lc) - 2) continue;
        L = mkClean(mkClip(L, -bis[0], -bis[1], -(bis[0] * V[0] + bis[1] * V[1]) - d));
        const tip = Wp([V, [V[0] + e1[0] * s, V[1] + e1[1] * s], [V[0] + e2[0] * s, V[1] + e2[1] * s]]),
          yt = Math.max(...tip.map(gy)) + 0.05,
          X = pt(V[0] + bis[0] * d * 0.55, V[1] + bis[1] * d * 0.55),
          I = (u, v) => [u, v];
        mkFlat('mosaic', tip, [], yt);
        box('bronzeP', I, X[0] - 0.16, X[0] + 0.16, X[1] - 0.16, X[1] + 0.16, yt, yt + 1.1, 'bronzeR');
        cut = true;
      }
      if (!cut || L.length < 3) break;
    }
    if (L.length < 3) return plainBlock();
    let umin = Infinity,
      umax = -Infinity,
      vmax = -Infinity;
    for (const q of L) {
      umin = Math.min(umin, q[0]);
      umax = Math.max(umax, q[0]);
      vmax = Math.max(vmax, q[1]);
    }
    const inL = (u, v) => pointInPoly(u, v, L),
      rectIn = (u0, u1, v0, v1) => {
        const nu = Math.max(2, Math.ceil((u1 - u0) / 4)),
          nv = Math.max(2, Math.ceil((v1 - v0) / 4));
        for (let i = 0; i <= nu; i++)
          for (let j = 0; j <= nv; j++) if (!inL(u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv)) return false;
        return true;
      },
      holesL = b.holes.map(h => h.map(loc));
    /* the great market hall: on a deep block, on the longest street, if it fits with a lane and a range of shops behind */
    let hall = null;
    if (pole.r >= 21 && !b.holes.length)
      for (const size of ['full', 'short']) {
        const HL = size === 'full' ? MHALL.full : MHALL.short;
        for (const du of [0, 6, -6, 12, -12, 18, -18, 26, -26]) {
          const uc = best / 2 + du,
            h0 = uc - HL / 2,
            h1 = uc + HL / 2;
          if (h0 < 3 || h1 > best - 3 || !rectIn(h0 - 2, h1 + 2, 0.4, 1.5 + MHALL.W + w + 12)) continue;
          hall = { size, uc, h0, h1 };
          break;
        }
        if (hall) break;
      }
    /* the lanes: one along the block where it is deep enough for a range on each side (behind the hall where there is
       one), and lanes across it every 40 m or so, each running through to the street on one side or both */
    let a = null;
    if (hall) a = 1.5 + MHALL.W;
    else if (vmax >= 2 * 13 + w && Math.abs(polyArea(L)) > 1500)
      a = vmax / 2 - w / 2 + (hash2(b.seed * 37, 3) - 0.5) * 4;
    const lanes = [];
    const tryLane = (c, b0, b1, open) => {
      if (!b0 && !b1) return;
      for (const o of lanes) if (((o.b0 && b0) || (o.b1 && b1)) && Math.abs(o.c - c) < w + 10) return;
      lanes.push({ c, b0, b1, open });
    };
    if (hall) {
      tryLane(hall.h0 - w, true, false, true);
      tryLane(hall.h1, true, false, true);
    }
    if (pole.r >= 7) {
      const span = umax - umin,
        n = Math.max(0, Math.floor((span - 20) / 40));
      for (let i = 0; i < n; i++) {
        const c = umin + (span * (i + 1)) / (n + 1) - w / 2 + (hash2(b.seed * 131 + i * 17, 5) - 0.5) * 6;
        let b0 = a === null || hash2(i * 7.1, b.seed * 53) > 0.22,
          b1 = a !== null && hash2(i * 3.7, b.seed * 29 + 1) > 0.22;
        if (a !== null && !b0 && !b1) b0 = b1 = true;
        if (hall && c + w > hall.h0 - 14 && c < hall.h1 + 14) b0 = false;
        tryLane(c, b0, b1, false);
      }
    }
    lanes.sort((p, q) => p.c - q.c);
    const BIG = 1e4,
      bands =
        a === null
          ? [{ k: 'b0', v0: -BIG, v1: BIG }]
          : [
              { k: 'b0', v0: -BIG, v1: a },
              { k: 'b1', v0: a + w, v1: BIG }
            ];
    /* the pieces between the lanes: each a range of shops */
    const pieces = [];
    let hallPiece = null;
    for (const B of bands) {
      const ls = lanes.filter(o => o[B.k]);
      let g0 = -BIG;
      for (let i = 0; i <= ls.length; i++) {
        const g1 = i < ls.length ? ls[i].c : BIG,
          poly = mkRect(L, g0, g1, B.v0, B.v1);
        if (poly.length >= 3) {
          if (hall && B.k === 'b0' && Math.abs(g0 - hall.h0) < 0.01) hallPiece = poly;
          else pieces.push(poly);
        }
        if (i < ls.length) g0 = ls[i].c + w;
      }
    }
    /* the lane segments: rect, axis, the range along it, which ends meet a crossing */
    const segs = [],
      cross = a === null ? [] : lanes;
    if (a !== null) {
      let r0 = -BIG;
      for (let i = 0; i <= cross.length; i++) {
        const r1 = i < cross.length ? cross[i].c : BIG,
          open = !!hall && Math.abs(r0 - hall.h0) < 0.01;
        segs.push({ axis: 'u', x0: a, r0, r1, open, end0: r0 > -BIG, end1: r1 < BIG });
        if (i < cross.length) r0 = cross[i].c + w;
      }
    }
    for (const o of lanes)
      for (const B of bands)
        if (o[B.k])
          segs.push({
            axis: 'v',
            x0: o.c,
            r0: B.v0,
            r1: B.v1,
            open: o.open,
            end0: a !== null && B.k === 'b1',
            end1: a !== null && B.k === 'b0'
          });
    // the lines along each side of a segment cut by the block: where both are inside is where the vault can run
    const spans = (axis, val) => {
      const xs = [],
        n = L.length;
      for (let i = 0; i < n; i++) {
        const P = L[i],
          Q = L[(i + 1) % n],
          [pa, pb] = axis === 'u' ? [P[1], P[0]] : [P[0], P[1]],
          [qa, qb] = axis === 'u' ? [Q[1], Q[0]] : [Q[0], Q[1]];
        if (pa > val !== qa > val) xs.push(pb + ((val - pa) * (qb - pb)) / (qa - pa));
      }
      xs.sort((p, q) => p - q);
      const out = [];
      for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
      return out;
    };
    const longest = (ivs, r0, r1) => {
      let bst = null;
      for (const [p, q] of ivs) {
        const s0 = Math.max(p, r0),
          s1 = Math.min(q, r1);
        if (s1 - s0 > 0.5 && (!bst || s1 - s0 > bst[1] - bst[0])) bst = [s0, s1];
      }
      return bst;
    };
    for (const s of segs) {
      s.rect = s.axis === 'u' ? [s.r0, s.r1, s.x0, s.x0 + w] : [s.x0, s.x0 + w, s.r0, s.r1];
      s.floor = mkRect(L, ...s.rect);
      const A = longest(spans(s.axis, s.x0 + 0.05), s.r0, s.r1),
        B2 = longest(spans(s.axis, s.x0 + w - 0.05), s.r0, s.r1);
      s.vault =
        A && B2 && Math.min(A[1], B2[1]) - Math.max(A[0], B2[0]) > 2
          ? [Math.max(A[0], B2[0]), Math.min(A[1], B2[1])]
          : null;
      s.F = s.axis === 'u' ? (q, x) => pt(q, s.x0 + w / 2 + x) : (q, x) => pt(s.x0 + w / 2 + x, q);
      s.yf = s.floor.length >= 3 ? gy(pt(...cen(s.floor))) + 0.05 : yF;
    }
    // the vaults all spring at one height: the block's ranges at their base height over the highest lane floor
    let yLf = -Infinity;
    for (const s of segs) if (s.floor.length >= 3) yLf = Math.max(yLf, s.yf);
    const yL = segs.length ? yLf + baseH(fb) : -Infinity;
    /* corner buildings: always on the sharp corners, now and then on others; at most three to a block */
    const towers = [];
    {
      const n = L.length;
      for (let i = 0; i < n && towers.length < 3; i++) {
        const A = L[(i + n - 1) % n],
          V = L[i],
          C = L[(i + 1) % n],
          la = Math.hypot(A[0] - V[0], A[1] - V[1]),
          lc = Math.hypot(C[0] - V[0], C[1] - V[1]);
        if (la < 9 || lc < 9) continue;
        const tp = [(V[0] - A[0]) / la, (V[1] - A[1]) / la],
          tn = [(C[0] - V[0]) / lc, (C[1] - V[1]) / lc],
          th = Math.acos(clamp(-tp[0] * tn[0] - tp[1] * tn[1], -1, 1)),
          convex = ((V[0] - A[0]) * (C[1] - V[1]) - (V[1] - A[1]) * (C[0] - V[0])) * sgL > 0,
          hc = hash2(pt(...V)[0] * 0.31, pt(...V)[1] * 0.47 + b.seed);
        if (!convex || !(th < 1.25 || hc < 0.24)) continue;
        const s = th < 1.25 ? 11 : 9 + 3 * hash2(hc * 7, 3);
        const bl = Math.hypot(tn[0] - tp[0], tn[1] - tp[1]) || 1;
        towers.push({
          V,
          bis: [(tn[0] - tp[0]) / bl, (tn[1] - tp[1]) / bl],
          H: [
            [-tp[0], -tp[1], s - tp[0] * V[0] - tp[1] * V[1]],
            [tn[0], tn[1], s + tn[0] * V[0] + tn[1] * V[1]]
          ],
          h: hc
        });
      }
    }
    // pave the lanes and crossings, the hall's forecourt, and the pieces too small to build
    const pave = poly => mkDrape('mosaic', Wp(poly), 0.06); // on the ground as it lies, not a level sheet
    // no trees in the lanes (their vaults are low): the tree planting skips cells marked in W3.formal
    const noTrees = poly => {
      const P = Wp(poly);
      let x0 = Infinity,
        x1 = -Infinity,
        z0 = Infinity,
        z1 = -Infinity;
      for (const q of P) {
        x0 = Math.min(x0, q[0]);
        x1 = Math.max(x1, q[0]);
        z0 = Math.min(z0, q[1]);
        z1 = Math.max(z1, q[1]);
      }
      for (let j = Math.max(0, Math.floor(z0 / ZC) - 1); j <= Math.min(ZN - 1, Math.ceil(z1 / ZC) + 1); j++)
        for (let i = Math.max(0, Math.floor(x0 / ZC) - 1); i <= Math.min(ZN - 1, Math.ceil(x1 / ZC) + 1); i++) {
          const cx = (i + 0.5) * ZC,
            cz = (j + 0.5) * ZC;
          if (pointInPoly(cx, cz, P) || distToPoly(cx, cz, P) < ZC) W3.formal[j * ZN + i] = 1;
        }
    };
    for (const s of segs)
      if (s.floor.length >= 3) {
        pave(s.floor);
        if (W3.formal) noTrees(s.floor);
      }
    if (a !== null)
      for (const o of cross) {
        const sq = mkRect(L, o.c, o.c + w, a, a + w);
        if (sq.length >= 3) {
          pave(sq);
          if (W3.formal) noTrees(sq);
        }
      }
    if (hallPiece) pave(hallPiece);
    placesMarket({ segs, w, pt }); // the crowd's lanes down the vaulted lanes (crowd-places.js)
    /* the great market hall */
    if (hall) {
      const C = pt((hall.h0 + hall.h1) / 2, 1.5 + MHALL.W / 2);
      marketHall(C[0], C[1], Math.atan2(-nI[0], nI[1]), hall.size);
    }
    /* the stable hall's chance (hook above) */
    let stableIdx = -1;
    {
      let bA = 0;
      pieces.forEach((p, i) => {
        const A = Math.abs(polyArea(p));
        if (A > bA && A >= 1100) {
          bA = A;
          stableIdx = i;
        }
      });
      if (stableIdx >= 0) {
        const p = pieces[stableIdx];
        if (
          !marketStableHall({
            poly: Wp(p),
            local: p,
            pt,
            yF: gy(pt(...cen(p))),
            hash: hash2(b.seed * 71, 13),
            block: b
          })
        )
          stableIdx = -1;
      }
    }
    /* the ranges of shops */
    const outOf = (poly, P, Q) => {
      const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1;
      let n = [(Q[1] - P[1]) / len, -(Q[0] - P[0]) / len];
      const M = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
      if (pointInPoly(M[0] + n[0] * 0.05, M[1] + n[1] * 0.05, poly)) n = [-n[0], -n[1]];
      return n;
    };
    const isStreet = (P, Q) => distToPoly((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, L) < 0.08;
    let built = 0;
    pieces.forEach((pc, pi) => {
      const area = Math.abs(polyArea(pc)),
        pp = polePoint(pc, []),
        C = cen(pc),
        Cw = pt(...C);
      if (pi === stableIdx) return;
      if (
        area < 30 ||
        pp.r < 2.2 ||
        holesL.some(h => h.some(q => pointInPoly(q[0], q[1], pc)) || pc.some(q => pointInPoly(q[0], q[1], h)))
      ) {
        pave(pc, gy(Cw) + 0.05);
        return;
      }
      built++;
      mkLog('pieces');
      const hp = hash2(Cw[0] * 0.37 + b.seed, Cw[1] * 0.53),
        yb = gy(Cw),
        fbp = Math.min(F, fb + (hash2(hp * 13, 7) < 0.3 ? 1 : 0));
      let yW = yb + baseH(fbp),
        lanesHere = false;
      for (let i = 0; i < pc.length; i++) if (!isStreet(pc[i], pc[(i + 1) % pc.length])) lanesHere = true;
      if (lanesHere && segs.length) yW = Math.max(yW, yL);
      // corner buildings standing in this piece
      const tw = [];
      for (const T of towers) {
        const probe = [T.V[0] + T.bis[0] * 0.8, T.V[1] + T.bis[1] * 0.8];
        if (!pointInPoly(probe[0], probe[1], pc)) continue;
        const TL = mkClean(mkClip(mkClip(pc, ...T.H[0]), ...T.H[1])),
          yT = yb + baseH(F);
        if (TL.length < 3 || Math.abs(polyArea(TL)) < 45 || polePoint(TL, []).r < 2.8 || yT < yW + 2.5) continue;
        tw.push({ T, TL, yT });
      }
      // a small court with a fountain, in the larger pieces
      let court = null;
      if (pp.r >= 13.5 && hash2(hp * 5, 11) < 0.55) {
        const cs = clamp(pp.r - 8.5, 4, 7.5),
          R = [
            [pp.x - cs, pp.y - cs],
            [pp.x + cs, pp.y - cs],
            [pp.x + cs, pp.y + cs],
            [pp.x - cs, pp.y + cs]
          ];
        if (
          R.every(q => pointInPoly(q[0], q[1], pc) && distToPoly(q[0], q[1], pc) > 5.5) &&
          !tw.some(o => R.some(q => pointInPoly(q[0], q[1], o.TL)) || o.TL.some(q => pointInPoly(q[0], q[1], R)))
        )
          court = R;
      }
      const upKey = pick(['brickR', 'brickR', 'terraR', 'brickArch'], hash2(hp * 3, 1)),
        PW = Wp(pc);
      // the fronts, less the stretches the corner buildings take
      const lin = (H, X) => H[0] * X[0] + H[1] * X[1] - H[2];
      for (let i = 0; i < pc.length; i++) {
        const P = pc[i],
          Q = pc[(i + 1) % pc.length],
          street = isStreet(P, Q),
          out = wv(outOf(pc, P, Q));
        let parts = [[0, 1]];
        for (const o of tw) {
          let lo = 0,
            hi = 1;
          for (const H of o.T.H) {
            const f0 = lin(H, P),
              f1 = lin(H, Q);
            if (f0 > 1e-6 && f1 > 1e-6) {
              lo = 1;
              hi = 0;
            } else if (f0 > 1e-6) lo = Math.max(lo, f0 / (f0 - f1));
            else if (f1 > 1e-6) hi = Math.min(hi, f0 / (f0 - f1));
          }
          if (hi - lo < 1e-4) continue;
          parts = parts.flatMap(([p0, p1]) => {
            const r = [];
            if (Math.min(p1, lo) - p0 > 1e-4) r.push([p0, Math.min(p1, lo)]);
            if (p1 - Math.max(p0, hi) > 1e-4) r.push([Math.max(p0, hi), p1]);
            return r;
          });
        }
        for (const [p0, p1] of parts) {
          const A = pt(P[0] + (Q[0] - P[0]) * p0, P[1] + (Q[1] - P[1]) * p0),
            B2 = pt(P[0] + (Q[0] - P[0]) * p1, P[1] + (Q[1] - P[1]) * p1);
          mkFront(street ? 'street' : 'lane', A, B2, out, y0, yb, yW, street ? upKey : 'brickArch', neonK);
        }
      }
      // the court
      let courtW = null;
      if (court) {
        courtW = Wp(court);
        const Cc = pt(pp.x, pp.y),
          I = (u, v) => [u, v];
        for (let i = 0; i < 4; i++) {
          const A = courtW[i],
            B2 = courtW[(i + 1) % 4],
            M = [(A[0] + B2[0]) / 2, (A[1] + B2[1]) / 2],
            l = Math.hypot(Cc[0] - M[0], Cc[1] - M[1]) || 1;
          mkFront('court', A, B2, [(Cc[0] - M[0]) / l, (Cc[1] - M[1]) / l], y0, yb, yW, 'brickArch', null);
        }
        mkFlat('mosaic', courtW, [], yb + 0.05);
        if (hash2(hp * 17, 2) < 0.6) vFountain(I, Cc[0], Cc[1], yb + 0.05, 1.4);
        else vTree(I, Cc[0], Cc[1], yb + 0.05, 1.1);
        mkLog('courts');
      }
      mkFlat('cotto', PW, courtW ? [courtW] : [], yW);
      solid(PW, y0, yW, courtW ? [courtW] : []);
      // the domes, one over each shop on a grid of the piece's own size; a few double ones
      const cell = pick(MKT.cells, hp),
        r1 = cell * 0.42,
        dKey = hash2(hp * 29, 4) < 0.5 ? 'megaB1' : 'megaB2',
        rise = 0.75 + 0.25 * hash2(hp * 31, 6),
        ou = hash2(hp * 41, 8) * cell,
        ov = hash2(hp * 43, 9) * cell;
      let pu0 = Infinity,
        pu1 = -Infinity,
        pv0 = Infinity,
        pv1 = -Infinity;
      for (const q of pc) {
        pu0 = Math.min(pu0, q[0]);
        pu1 = Math.max(pu1, q[0]);
        pv0 = Math.min(pv0, q[1]);
        pv1 = Math.max(pv1, q[1]);
      }
      const free = (u, v, r) =>
        pointInPoly(u, v, pc) &&
        distToPoly(u, v, pc) >= r + 0.55 &&
        !(court && pointInPoly(u, v, court)) &&
        !(court && distToPoly(u, v, court) < r + 0.55) &&
        !tw.some(o => pointInPoly(u, v, o.TL) || distToPoly(u, v, o.TL) < r + 0.4);
      const used = new Set(),
        i0 = Math.floor((pu0 - ou) / cell) - 1,
        j0 = Math.floor((pv0 - ov) / cell) - 1,
        i1 = Math.ceil((pu1 - ou) / cell) + 1,
        j1 = Math.ceil((pv1 - ov) / cell) + 1;
      for (let i = i0; i <= i1; i += 2)
        for (let j = j0; j <= j1; j += 2) {
          if (hash2(i * 7.7 + hp * 100, j * 3.1) > 0.13) continue;
          const u = ou + (i + 1) * cell,
            v = ov + (j + 1) * cell;
          if (!free(u, v, r1 * 2.1)) continue;
          for (const [di, dj] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1]
          ])
            used.add(i + di + ',' + (j + dj));
          mkDome(pt(u, v), yW, r1 * 2.1, dKey, 16, rise * 0.9);
          mkLog('bigDomes');
        }
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          if (used.has(i + ',' + j)) continue;
          const u = ou + (i + 0.5) * cell,
            v = ov + (j + 0.5) * cell;
          if (!free(u, v, r1)) continue;
          const hd = hash2(u * 1.3 + Cw[0], v * 1.7 + Cw[1]);
          mkDome(pt(u, v), yW, r1 * (0.9 + 0.12 * hd), hd < 0.06 ? 'vVerd' : dKey, 10, rise);
        }
      // the corner buildings
      for (const o of tw) {
        const TL = o.TL,
          TW = Wp(TL),
          yT = o.yT,
          key = pick(['brickR', 'terraR', 'ochreR', 'brickR'], o.T.h * 3.3),
          onCut = (P, Q) => o.T.H.some(H => Math.abs(lin(H, P)) < 0.05 && Math.abs(lin(H, Q)) < 0.05);
        for (let i = 0; i < TL.length; i++) {
          const P = TL[i],
            Q = TL[(i + 1) % TL.length],
            out = wv(outOf(TL, P, Q)),
            A = pt(...P),
            B2 = pt(...Q);
          if (onCut(P, Q)) {
            mkWall(key, A, B2, yW - 0.05, yT, yb + MKT.gf, out);
            const C0 = [A[0] + out[0] * 0.14, A[1] + out[1] * 0.14],
              C1 = [B2[0] + out[0] * 0.14, B2[1] + out[1] * 0.14];
            mkWall('marble', C0, C1, yT - 0.4, yT + 0.05, yT, out);
            flat('travRoof', [A, B2, C1, C0], yT + 0.05);
          } else mkFront(isStreet(P, Q) ? 'street' : 'lane', A, B2, out, y0, yb, yT, key, neonK);
        }
        mkFlat('cotto', TW, [], yT);
        solid(TW, y0, yT);
        const tp = polePoint(TL, []),
          rD = Math.min(tp.r - 0.9, 4.2);
        if (rD >= 1.6) {
          const X = pt(tp.x, tp.y),
            I = (u, v) => [u, v];
          mkDome(X, yT, rD, o.T.h < 0.5 ? 'vVerd' : 'megaB1', 16, 1);
          box(
            'goldR',
            I,
            X[0] - 0.12,
            X[0] + 0.12,
            X[1] - 0.12,
            X[1] + 0.12,
            yT + 0.5 + rD,
            yT + 1.6 + rD,
            'glazedGold'
          );
        }
        mkLog('towers');
      }
    });
    if (!built && !hall) return plainBlock();
    /* the lanes' vaults: brick with a glass ridge and bronze ribs, lamps down the middle, a gateway where they meet the
       street, a lit glass lunette where they stop short of a crossing that has no lantern over it */
    const r = w / 2,
      yP = yL + r + 1.4,
      owP = w - 1.6,
      ysP = yP - 1.6 - owP / 2;
    const openAt = o =>
      o.open ||
      segs.some(s => s.open && s.axis === 'u' && (Math.abs(s.r0 - o.c - w) < 0.01 || Math.abs(s.r1 - o.c) < 0.01));
    for (const s of segs) {
      if (s.open || !s.vault) continue;
      const [v0, v1] = s.vault,
        Fv = s.F;
      mkLog('lanes');
      mkBarrel(Fv, v0, v1, r, yL, 8, k => (k === 3 || k === 4 ? 'vGlassRoof' : 'megaB2'));
      mkRibs(Fv, v0, v1, r, yL, 8, 4, 0.22);
      for (let q = v0 + 3; q < v1 - 2; q += 6.5) mkLamp(Fv(q, 0), yL + r - 0.05, 1.4);
      for (const [end, q, dir] of [
        [s.end0, v0, 1],
        [s.end1, v1, -1]
      ]) {
        const meets = end && Math.abs(q - (dir > 0 ? s.r0 : s.r1)) < 0.01;
        if (meets) {
          const o =
            s.axis === 'u'
              ? cross.find(c => Math.abs(c.c + (dir > 0 ? w : 0) - q) < 0.01)
              : cross.find(c => c.c === s.x0);
          if (o && !openAt(o)) continue; // a lantern stands there
          mkLunette(Fv, q, dir, r, yL, 8, 'vGlassW', null, false);
          continue;
        }
        // a gateway to the street: piers, a great arch, stone coping
        const P = Fv(q, -r),
          Q = Fv(q, r),
          dn = wv(s.axis === 'u' ? [dir, 0] : [0, dir]),
          G = (x, dd) => Fv(q + dir * dd, x),
          yb = s.yf - 1.5;
        mkArchWall('megaB2', P, Q, yb, yP, owP, ysP, null, dn, 0.9, true);
        for (const sx of [-1, 1]) {
          const Pa = G(sx * (r + 0.03), 0),
            Pb = G(sx * (r + 0.03), 0.9);
          wall('megaB2', Pa, Pb, yL - 0.5, yP, yL);
          const pier = [G(sx * r, 0), G(sx * (r - 0.8), 0), G(sx * (r - 0.8), 0.9), G(sx * r, 0.9)];
          solid(pier, yb, yP);
        }
        box('marble', G, -r - 0.25, r + 0.25, -0.25, 1.15, yP, yP + 0.45, 'travRoof');
        solid([G(-r, 0), G(r, 0), G(r, 0.9), G(-r, 0.9)], ysP + owP / 2, yP);
        mkLog('gateways');
      }
    }
    /* a lantern over each crossing of vaulted lanes: a brick drum with an arch to each lane, a glass pyramid, a lamp */
    if (a !== null)
      for (const o of cross) {
        if (openAt(o)) continue;
        const sq = [
            [o.c, a],
            [o.c + w, a],
            [o.c + w, a + w],
            [o.c, a + w]
          ],
          W4 = Wp(sq),
          yD = yL + r + 0.8,
          has = [
            segs.some(s => s.axis === 'v' && s.x0 === o.c && s.r1 === a && s.vault), // toward v0 (band 0)
            true,
            segs.some(s => s.axis === 'v' && s.x0 === o.c && s.r0 === a + w && s.vault),
            true
          ],
          Cc = pt(o.c + w / 2, a + w / 2);
        if (!inL(o.c + w / 2, a + w / 2)) continue;
        for (let i = 0; i < 4; i++) {
          const A = W4[i],
            B2 = W4[(i + 1) % 4],
            M = [(A[0] + B2[0]) / 2, (A[1] + B2[1]) / 2],
            l = Math.hypot(M[0] - Cc[0], M[1] - Cc[1]) || 1,
            dn = [(M[0] - Cc[0]) / l, (M[1] - Cc[1]) / l];
          if (has[i]) mkArchWall('megaB2', A, B2, yL, yD, w, yL, null, dn, 0, false);
          else {
            const e = 0.12;
            wall('megaB2', [A[0] - dn[0] * e, A[1] - dn[1] * e], [B2[0] - dn[0] * e, B2[1] - dn[1] * e], yL, yD, yL);
          }
        }
        const ap = [Cc[0], yD + 2.2, Cc[1]],
          kg = bk('R:vGlassRoof');
        for (let i = 0; i < 4; i++) {
          const A = W4[i],
            B2 = W4[(i + 1) % 4];
          tri3(kg, [A[0], yD, A[1]], [B2[0], yD, B2[1]], ap, [0, 0], [w, 0], [w / 2, 2.6]);
        }
        mkLamp(Cc, yD + 1.2, 1.6);
        mkLog('lanterns');
      }
  };
