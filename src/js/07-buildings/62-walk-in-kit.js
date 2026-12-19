  /* ----- the kit for buildings you walk into: the baths and the pool hall (bathKit, 62-baths.js), the forum's basilica
     (66-forum.js) and the market hall (65-market-hall.js). A level floor that clears the ground, textured floors and
     ceilings, slabs you can stand on, walls with doorways, steps down to the street. A new walk-in building should
     use these rather than write its own. ----- */
  // u (or v) from a to b in steps of d, b included; and n + 1 points spread evenly from a to b
  const walkRange = (a, b, d) => {
    const o = [];
    for (let s = a; s <= b; s += d) o.push(s);
    return o;
  };
  const walkSpread = (a, b, n) => {
    const o = [];
    for (let i = 0; i <= n; i++) o.push(a + ((b - a) * i) / n);
    return o;
  };
  // the highest and lowest ground (never below the sea) over a grid of points pt(u, v) of a building's footprint,
  // starting from g (or from nothing if g is not given)
  const walkGround = (pt, us, vs, g) => {
    let hi = g === undefined ? -Infinity : g,
      lo = g === undefined ? Infinity : g;
    for (const u of us)
      for (const v of vs) {
        const q = pt(u, v),
          h = Math.max(hAt(q[0], q[1]), SHORE);
        hi = Math.max(hi, h);
        lo = Math.min(lo, h);
      }
    return { hi, lo };
  };
  /* The pieces, for a building in frame pt with its ground floor at yF, its footing down to yB and walls T thick.
     M: the default materials { floor, ceil, wall, jamb, head }; every one may be left out if the caller always names
     its own. */
  const walkInKit = (pt, yF, yB, T, M) => {
    M = M || {};
    const R4 = (u0, u1, v0, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
    // a level rectangle with its texture laid out in the building's own metres; down: seen from below
    const tile = (key, u0, u1, v0, v1, y, down, sc) => {
      const k = sc || 1,
        P3 = (u, v) => [pt(u, v)[0], y, pt(u, v)[1]],
        c = [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1]
        ];
      if (!down) c.reverse(); // this order faces down
      quad('R:' + key, ...c.map(q => P3(q[0], q[1])), ...c.map(q => [q[0] * k, q[1] * k]));
    };
    // the same in any frame pf(s, d), with its normal given (straight up, or down)
    const tileIn = (pf, key, s0, s1, d0, d1, y, down, sc) => {
      const k = sc || 1,
        P3 = (s, d) => {
          const q = pf(s, d);
          return [q[0], y, q[1]];
        };
      oquad('R:' + key, P3(s0, d0), P3(s1, d0), P3(s1, d1), P3(s0, d1), down ? [0, -1, 0] : [0, 1, 0], [
        [s0 * k, d0 * k],
        [s1 * k, d0 * k],
        [s1 * k, d1 * k],
        [s0 * k, d1 * k]
      ]);
    };
    const ceil = (u0, u1, v0, v1, y) => tile(M.ceil, u0, u1, v0, v1, y, true);
    // a floor on its footing (a pool sunk into it is left out by the caller)
    const floor = (u0, u1, v0, v1, key) => {
      solid(box('marble', pt, u0, u1, v0, v1, yB, yF), yB, yF);
      tile(key || M.floor, u0, u1, v0, v1, yF);
    };
    // a slab you can stand on: an upper floor (marble on top) or a roof (key: its covering), coffered underneath
    const slab = (u0, u1, v0, v1, y, th, key) => {
      solid(box('marble', pt, u0, u1, v0, v1, y - th, y, key), y - th, y);
      if (!key) tile(M.floor, u0, u1, v0, v1, y);
      ceil(u0, u1, v0, v1, y - th);
    };
    // what a wall face is made of: one material, or bands [[up to this height, material], ...]
    const bands = (spec, y0, y1, each) => {
      if (typeof spec === 'string') return each(spec, y0, y1);
      let y = y0;
      for (const [top, key] of spec) {
        if (top > y) each(key, y, Math.min(top, y1));
        y = Math.max(y, top);
        if (y >= y1) break;
      }
    };
    // a straight wall along u (ax 0, at v = c) or along v (ax 1, at u = c), from a0 to a1. kA is the face toward
    // lower v (or lower u), kB the other one. doors: [from, to, height]; their jambs are marble (or M.jamb, with
    // M.head over the door).
    const run = (ax, a0, a1, c, yb, yt, doors, kA, kB) => {
      const Q = (s, d) => (ax ? pt(c + d, s) : pt(s, c + d)),
        h = T / 2;
      const piece = (s0, s1, y0, y1) => {
        if (s1 - s0 < 0.05 || y1 - y0 < 0.05) return;
        // a wall drawn from p to q faces the left of that direction (in u, v)
        const fa = ax ? [Q(s0, -h), Q(s1, -h)] : [Q(s1, -h), Q(s0, -h)],
          fb = ax ? [Q(s1, h), Q(s0, h)] : [Q(s0, h), Q(s1, h)];
        bands(kA || M.wall, y0, y1, (k, lo, hi) => wall(k, fa[0], fa[1], lo, hi, yF));
        bands(kB || M.wall, y0, y1, (k, lo, hi) => wall(k, fb[0], fb[1], lo, hi, yF));
        wall(M.jamb || 'marble', fa[1], fb[0], y0, y1, yF);
        wall(M.jamb || 'marble', fb[1], fa[0], y0, y1, yF);
        const r = ax ? [c - h, c + h, s0, s1] : [s0, s1, c - h, c + h];
        flat('travRoof', R4(r[0], r[1], r[2], r[3]), y1);
        if (y0 > yb) flat(M.head || 'travRoof', R4(r[0], r[1], r[2], r[3]).reverse(), y0);
        solid(R4(r[0], r[1], r[2], r[3]), y0, y1);
      };
      let s = a0;
      for (const [d0, d1, dh] of (doors || []).slice().sort((p, q) => p[0] - q[0])) {
        piece(s, d0, yb, yt);
        piece(d0, d1, yb + dh, yt);
        s = d1;
      }
      piece(s, a1, yb, yt);
    };
    /* steps down from the floor to the ground, as many as the slope needs: across a0..a1 (along s) in frame pf(s, d),
       starting at d = d0 and going toward dir (+1 or -1). o: tread and rise (0.6 and 0.37 m), clear (stop once a step
       is this close above the ground, 0.3 m), probes (0: test the ground at the middle of the step's front edge; n:
       at n + 1 points along it), foot (the bottom of the steps, yB). */
    const steps = (pf, a0, a1, d0, dir, o) => {
      o = o || {};
      const tread = o.tread || 0.6,
        rise = o.rise || 0.37,
        clear = o.clear === undefined ? 0.3 : o.clear,
        n = o.probes || 0,
        foot = o.foot === undefined ? yB : o.foot;
      for (let k = 0; k < 14; k++) {
        const a = d0 + dir * k * tread,
          b = d0 + dir * (k + 1) * tread,
          y = yF - rise * (k + 1);
        solid(box('marble', pf, a0, a1, Math.min(a, b), Math.max(a, b), foot, y, 'travRoof'), foot, y);
        let gm = -Infinity;
        if (!n) {
          const q = pf((a0 + a1) / 2, b);
          gm = Math.max(hAt(q[0], q[1]), SHORE);
        } else
          for (let i = 0; i <= n; i++) {
            const q = pf(a0 + ((a1 - a0) * i) / n, b);
            gm = Math.max(gm, Math.max(hAt(q[0], q[1]), SHORE));
          }
        if (y <= gm + clear) break;
      }
    };
    return { R4, tile, tileIn, ceil, floor, slab, bands, run, steps };
  };
