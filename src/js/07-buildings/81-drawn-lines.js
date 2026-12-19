  /* ===== Two things the player draws (zoning items 75 and 57) =====
     75 Bridged alley: an alley drawn with bridged set (the Road tool's "Bridged alley"; Nicolas picked Alley alone, not
        Street or Avenue, after wave 3). The Roman street fronts along it (W3.ranch: insulae, stepped fronts, market ranges) are paired across the street, and each pair where
        both sides rise four floors or more gets the arched brick skybridges the Twin insulae had (skySpan,
        70-infra-bridges.js), one pair every 16 m or so.
     57 Boundary of light: S.bounds (03-editor/bounds-tool.js). A low travertine kerb follows the line with a thin
        steady strip of red-orange light on both faces (no blinking, no beams), and where a street crosses it a
        plain Roman arched gate with bronze, the strip of light running on across its attic. Each gate calls
        eagleAtGate(x, y, ang) twice when that exists (the eagle standards): one on each pavement just inside the
        opening, ang = the direction of the street through it (radians, map x/y).
     Counts in W3.drawnLog. */
  const drawnLog = (W3.drawnLog = W3.drawnLog && PART === 'blocks' ? W3.drawnLog : {});
  drawnLog.bridgedAlleys = drawnLog.bridgedAlleys || 0;
  if (ROME && PART !== 'rest') {
    const SPACING = 16, // metres along the street between skybridge pairs
      MINF = 3.6 * 4; // both fronts at least this tall above the street (four floors)
    let fronts = 0,
      pairs = 0,
      galleries = 0,
      spanLo = Infinity, // the shortest and longest skybridge, front to front (an alley is 6 m across)
      spanHi = 0;
    for (const p of S.paths) {
      if (!p.bridged || p.kind !== 'alley' || (p.level || 'ground') !== 'ground') continue;
      drawnLog.bridgedAlleys++;
      const sm = samplePath(p),
        half = totalWidth(p) / 2;
      if (sm.n < 2) continue;
      // fronts that face this street: their street line about half the street's width from its middle
      const G = new Map(),
        cell = 16,
        gk = (x, y) => Math.floor(x / cell) * 8192 + Math.floor(y / cell);
      for (let i = 0; i < sm.n; i++) {
        const k = gk(sm.x[i], sm.y[i]);
        let l = G.get(k);
        if (!l) G.set(k, (l = []));
        l.push(i);
      }
      const side = [[], []];
      for (const f of W3.ranch) {
        if (!(f.w >= 4)) continue;
        const cx = Math.floor(f.c[0] / cell),
          cy = Math.floor(f.c[1] / cell);
        let bi = -1,
          bd = 1e9;
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (const i of G.get((cx + dx) * 8192 + cy + dy) || []) {
              const d = Math.hypot(sm.x[i] - f.c[0], sm.y[i] - f.c[1]);
              if (d < bd) {
                bd = d;
                bi = i;
              }
            }
        if (bi < 0 || Math.abs(bd - half) > 2.5) continue;
        const qx = sm.x[bi] - f.c[0],
          qy = sm.y[bi] - f.c[1];
        if ((f.n[0] * qx + f.n[1] * qy) / bd < 0.8) continue;
        // which side: the front's position left or right of the street's direction
        const sd = sm.nx[bi] * -qx + sm.ny[bi] * -qy > 0 ? 0 : 1;
        side[sd].push({ f, s: sm.s[bi], i: bi });
        fronts++;
      }
      for (const L of side) L.sort((a, b) => a.s - b.s);
      // pair each front with the one most nearly opposite whose length overlaps it by a gallery's width
      const cand = [];
      for (const a of side[0])
        for (const b of side[1]) {
          if (Math.abs(b.s - a.s) > (a.f.w + b.f.w) / 2) continue;
          if (-(a.f.n[0] * b.f.n[0] + a.f.n[1] * b.f.n[1]) < 0.85) continue;
          const s0 = Math.max(a.s - a.f.w / 2, b.s - b.f.w / 2) + 0.6,
            s1 = Math.min(a.s + a.f.w / 2, b.s + b.f.w / 2) - 0.6;
          if (s1 - s0 < 4.2) continue;
          const yG = Math.max(a.f.yG, b.f.yG);
          if (Math.min(a.f.top, b.f.top) - yG < MINF) continue;
          cand.push({ a, b, s: (s0 + s1) / 2 });
        }
      cand.sort((x, y) => x.s - y.s);
      const used = new Set();
      let last = -1e9;
      for (const c of cand) {
        if (used.has(c.a) || used.has(c.b) || c.s - last < SPACING) continue;
        // where the gallery meets each front: its street line at the pair's middle
        // (the street's direction at sample i is (ny, -nx), its left normal (nx, ny))
        const at = (o, s) => [o.f.c[0] + (s - o.s) * sm.ny[o.i], o.f.c[1] - (s - o.s) * sm.nx[o.i]];
        const A = at(c.a, c.s),
          B = at(c.b, c.s),
          yG = Math.max(c.a.f.yG, c.b.f.yG),
          // from the third floor up to just under the lower roof
          y0 = yG + 2 * 3.6 + 0.4,
          y1 = Math.min(c.a.f.top, c.b.f.top) - 0.6;
        const n = skySpan({ c: A, y0, y1, yF: c.a.f.yF + 2 }, { c: B, y0, y1, yF: c.b.f.yF + 2 });
        if (!n) continue;
        const span = Math.hypot(B[0] - A[0], B[1] - A[1]);
        spanLo = Math.min(spanLo, span);
        spanHi = Math.max(spanHi, span);
        used.add(c.a);
        used.add(c.b);
        last = c.s;
        pairs++;
        galleries += n;
      }
    }
    drawnLog.fronts = (drawnLog.fronts || 0) + fronts;
    drawnLog.bridgePairs = (drawnLog.bridgePairs || 0) + pairs;
    drawnLog.skybridges = (drawnLog.skybridges || 0) + galleries;
    if (pairs) {
      drawnLog.spanLo = Math.min(drawnLog.spanLo || Infinity, Math.round(spanLo * 10) / 10);
      drawnLog.spanHi = Math.max(drawnLog.spanHi || 0, Math.round(spanHi * 10) / 10);
    }
  }
  if (REST && S.bounds && S.bounds.length) {
    const KERB = 0.95, // height of the kerb above the ground
      HW = 0.32, // half its thickness
      GATE_KINDS = new Set(['street', 'avenue', 'alley', 'triumph', 'trench', 'glassvia', 'crypto']);
    // the roads at ground level, as segments in a grid, for gaps in the kerb and for the gates
    const RG = new Map(),
      rc = 24,
      rk = (x, y) => Math.floor(x / rc) * 8192 + Math.floor(y / rc);
    for (const o of W3.profiles || []) {
      const pr = o.pr,
        sm = pr.sm,
        hw = totalWidth(o.p) / 2;
      for (let i = 0; i < sm.n - 1; i++) {
        if (pr.d[i] - pr.t[i] > 1.5 && pr.d[i + 1] - pr.t[i + 1] > 1.5) continue; // up on piers: the kerb runs under
        const e = { o, i, hw },
          x0 = Math.min(sm.x[i], sm.x[i + 1]) - hw,
          x1 = Math.max(sm.x[i], sm.x[i + 1]) + hw,
          y0 = Math.min(sm.y[i], sm.y[i + 1]) - hw,
          y1 = Math.max(sm.y[i], sm.y[i + 1]) + hw;
        for (let gx = Math.floor(x0 / rc); gx <= Math.floor(x1 / rc); gx++)
          for (let gy = Math.floor(y0 / rc); gy <= Math.floor(y1 / rc); gy++) {
            const k = gx * 8192 + gy;
            let l = RG.get(k);
            if (!l) RG.set(k, (l = []));
            l.push(e);
          }
      }
    }
    const onRoad = (x, y) => {
      for (const e of RG.get(rk(x, y)) || []) {
        const sm = e.o.pr.sm,
          i = e.i;
        if (distSeg(x, y, sm.x[i], sm.y[i], sm.x[i + 1], sm.y[i + 1]) < e.hw + 0.3) return true;
      }
      return false;
    };
    const gates = [], // { x, y (on the map), ux, uy (across the street), vx, vy (along it), hw, pw, d, h (the street's height) }
      inGate = (x, y) =>
        gates.some(g => {
          const dx = x - g.x,
            dy = y - g.y;
          return Math.abs(dx * g.ux + dy * g.uy) < g.hw + g.pw + 0.2 && Math.abs(dx * g.vx + dy * g.vy) < g.d / 2 + 0.3;
        });
    let wallM = 0,
      gaps = 0;
    const segX = (ax, ay, bx, by, cx, cy, dx, dy) => {
      const rx = bx - ax,
        ry = by - ay,
        sx = dx - cx,
        sy = dy - cy,
        den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-9) return null;
      const t = ((cx - ax) * sy - (cy - ay) * sx) / den,
        u = ((cx - ax) * ry - (cy - ay) * rx) / den;
      return t >= 0 && t < 1 && u >= 0 && u < 1 ? { t, u } : null;
    };
    for (const b of S.bounds) {
      const s = samplePath(b);
      if (s.n < 2) continue;
      const nseg = b.closed ? s.n : s.n - 1;
      // 1. the gates: where a ground-level street crosses the line at 30 degrees or more
      for (let j = 0; j < nseg; j++) {
        const j2 = (j + 1) % s.n,
          ax = s.x[j],
          ay = s.y[j],
          bx = s.x[j2],
          by = s.y[j2],
          seen = new Set();
        for (const e of RG.get(rk((ax + bx) / 2, (ay + by) / 2)) || []) {
          if (seen.has(e)) continue;
          seen.add(e);
          const o = e.o,
            sm = o.pr.sm,
            i = e.i;
          if (!GATE_KINDS.has(o.p.kind)) continue;
          const X = segX(ax, ay, bx, by, sm.x[i], sm.y[i], sm.x[i + 1], sm.y[i + 1]);
          if (!X) continue;
          const x = lerp(ax, bx, X.t),
            y = lerp(ay, by, X.t);
          if (hAt(x, y) < SHORE || gates.some(g => Math.hypot(g.x - x, g.y - y) < g.hw + 4)) continue;
          let vx = sm.x[i + 1] - sm.x[i],
            vy = sm.y[i + 1] - sm.y[i];
          const vl = Math.hypot(vx, vy) || 1;
          vx /= vl;
          vy /= vl;
          const bl = Math.hypot(bx - ax, by - ay) || 1,
            sin = Math.abs((vx * (by - ay) - vy * (bx - ax)) / bl);
          if (sin < 0.5) continue;
          const yd = lerp(o.pr.d[i], o.pr.d[i + 1], X.u);
          gates.push({ x, y, ux: -vy, uy: vx, vx, vy, hw: e.hw, pw: 2.4, d: 3.2, h: yd, kind: o.p.kind });
        }
      }
      // 2. the kerb, in runs between gaps (roads, gates, water)
      let run = [];
      const flush = () => {
        if (run.length >= 2) kerbRun(run);
        run = [];
      };
      const gapAt = j => {
        const j2 = (j + 1) % s.n,
          mx = (s.x[j] + s.x[j2]) / 2,
          my = (s.y[j] + s.y[j2]) / 2;
        return hAt(mx, my) < SHORE || onRoad(mx, my) || inGate(mx, my);
      };
      let wasGap = false;
      for (let j = 0; j <= nseg; j++) {
        run.push([s.x[j % s.n], s.y[j % s.n]]);
        const gap = j < nseg && gapAt(j);
        if (gap || j === nseg) flush();
        if (gap && !wasGap) gaps++;
        wasGap = gap;
      }
    }
    // a run of the kerb along points P (2 m apart): two faces, a travertine coping, the strip of light under its lip
    function kerbRun(P) {
      const n = P.length,
        N = [],
        G = P.map(q => hAt(q[0], q[1]));
      for (let k = 0; k < n; k++) {
        const a = P[Math.max(0, k - 1)],
          c = P[Math.min(n - 1, k + 1)],
          dx = c[0] - a[0],
          dy = c[1] - a[1],
          l = Math.hypot(dx, dy) || 1;
        N.push([-dy / l, dx / l]);
      }
      const off = (k, d) => [P[k][0] + N[k][0] * d, P[k][1] + N[k][1] * d];
      let s = 0;
      for (let k = 0; k < n - 1; k++) {
        const l = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]),
          ya = G[k],
          yb = G[k + 1];
        for (const sd of [-1, 1]) {
          const A = off(k, sd * HW),
            B = off(k + 1, sd * HW),
            [p, q, ga, gb] = sd > 0 ? [A, B, ya, yb] : [B, A, yb, ya],
            Ac = off(k, sd * (HW + 0.08)),
            Bc = off(k + 1, sd * (HW + 0.08)),
            [pc, qc] = sd > 0 ? [Ac, Bc] : [Bc, Ac];
          const s0 = sd > 0 ? s : s + l,
            s1 = sd > 0 ? s + l : s;
          // the face, from below the ground to under the coping
          quad(
            'W:marble',
            P3(p, ga - 0.4),
            P3(q, gb - 0.4),
            P3(q, gb + KERB - 0.16),
            P3(p, ga + KERB - 0.16),
            [s0, 0],
            [s1, 0],
            [s1, KERB + 0.24],
            [s0, KERB + 0.24]
          );
          // the strip of light, set just under the coping's lip
          quad(
            'W:neonT',
            P3(pc, ga + KERB - 0.24),
            P3(qc, gb + KERB - 0.24),
            P3(qc, gb + KERB - 0.16),
            P3(pc, ga + KERB - 0.16),
            Z2,
            Z2,
            Z2,
            Z2
          );
          // the coping's edge, standing out over the light
          quad(
            'W:marble',
            P3(pc, ga + KERB - 0.16),
            P3(qc, gb + KERB - 0.16),
            P3(qc, gb + KERB),
            P3(pc, ga + KERB),
            [s0, 0],
            [s1, 0],
            [s1, 0.16],
            [s0, 0.16]
          );
        }
        // the coping's top
        const A0 = off(k, -HW - 0.08),
          A1 = off(k, HW + 0.08),
          B0 = off(k + 1, -HW - 0.08),
          B1 = off(k + 1, HW + 0.08);
        quad('R:travRoof', P3(A0, ya + KERB), P3(A1, ya + KERB), P3(B1, yb + KERB), P3(B0, yb + KERB), Z2, Z2, Z2, Z2);
        s += l;
        wallM += l;
      }
      // end faces where the kerb stops (at a gap)
      for (const k of [0, n - 1]) {
        const t = k ? -1 : 1,
          A = off(k, -HW),
          B = off(k, HW),
          [p, q] = t > 0 ? [B, A] : [A, B];
        quad(
          'W:marble',
          P3(p, G[k] - 0.4),
          P3(q, G[k] - 0.4),
          P3(q, G[k] + KERB),
          P3(p, G[k] + KERB),
          [0, 0],
          [0.64, 0],
          [0.64, 1],
          [0, 1]
        );
      }
      // collision in pieces of about 8 m: a step you can climb onto
      let k0 = 0;
      for (let k = 1; k < n; k++) {
        if (k - k0 < 4 && k < n - 1) continue;
        const L = [],
          R = [];
        let top = -1e9;
        for (let m = k0; m <= k; m++) {
          L.push(off(m, -HW - 0.08));
          R.push(off(m, HW + 0.08));
          top = Math.max(top, G[m] + KERB);
        }
        solid(L.concat(R.reverse()), Math.min(...G.slice(k0, k + 1)) - 0.4, top);
        k0 = k;
      }
    }
    // the gates: a single round arch over the street between travertine piers, bronze trim, the light across the attic
    for (const g of gates) {
      const pt = (u, v) => [g.x + g.ux * u + g.vx * v, g.y + g.uy * u + g.vy * v],
        ow = 2 * g.hw, // the opening spans the street and its pavements
        U = g.hw + g.pw,
        D = g.d / 2,
        gl = Math.min(hAt(...pt(-U, 0)), hAt(...pt(U, 0)), g.h),
        yb = gl - 0.6,
        ys = g.h + Math.max(4.6, ow * 0.3), // the arch springs here
        yc = ys + g.hw, // its crown
        yt = yc + 1.2 + Math.min(3.2, ow * 0.12); // top of the attic
      const P = pt(-U, -D),
        Q = pt(U, -D);
      mkArchWall('marble', P, Q, yb, yt, ow, ys, null, [g.vx, g.vy], g.d, true);
      wall('marble', pt(-U, D), pt(-U, -D), yb, yt, yb);
      wall('marble', pt(U, -D), pt(U, D), yb, yt, yb);
      flat('travRoof', [pt(-U, -D), pt(U, -D), pt(U, D), pt(-U, D)], yt);
      // cornice at the springing and under the attic, plinths at the pier feet
      for (const s2 of [-1, 1]) {
        const u0 = s2 < 0 ? -U - 0.15 : g.hw,
          u1 = s2 < 0 ? -g.hw : U + 0.15;
        box('marble', pt, u0, u1, -D - 0.15, D + 0.15, ys - 0.35, ys, 'travRoof');
        box('bronzeP', pt, u0, u1, -D - 0.12, D + 0.12, g.h, g.h + 0.5, 'travRoof');
        solid([pt(u0, -D), pt(u1, -D), pt(u1, D), pt(u0, D)], yb, yt);
      }
      box('marble', pt, -U - 0.25, U + 0.25, -D - 0.25, D + 0.25, yc + 0.7, yc + 1.05, 'travRoof');
      box('bronzeP', pt, -U - 0.3, U + 0.3, -D - 0.3, D + 0.3, yt - 0.2, yt + 0.1, 'bronzeR');
      solid([pt(-U, -D), pt(U, -D), pt(U, D), pt(-U, D)], yc, yt);
      // a bronze keystone and a bronze plate on the attic, on both faces
      for (const sv of [-1, 1]) {
        const v = sv * (D + 0.04),
          k0 = pt(-0.45, v),
          k1 = pt(0.45, v);
        const face = (a, b, y0, y1, key) =>
          quad('W:' + key, P3(a, y0), P3(b, y0), P3(b, y1), P3(a, y1), Z2, Z2, Z2, Z2);
        face(k0, k1, yc - 0.5, yc + 0.6, 'bronzeP');
        const pw = Math.min(ow * 0.55, 9);
        if (yt - yc > 2.4) face(pt(-pw / 2, v), pt(pw / 2, v), yc + 1.35, yt - 0.55, 'bronzeP');
        // the boundary's light runs on across the gate, under the attic cornice
        const vl = sv * (D + 0.06);
        face(pt(-U, vl), pt(U, vl), yc + 0.58, yc + 0.66, 'neonT');
      }
      // a pair of standards on the pavements just inside the opening, before its -v face: never in the carriageway
      // (one stood on the via triumphalis' centre line; street walk of 17 Dec 2026)
      if (typeof eagleAtGate === 'function')
        for (const s2 of [-1, 1]) {
          const q = pt(s2 * (g.hw - 1), -D - 1.5);
          eagleAtGate(q[0], q[1], Math.atan2(g.vy, g.vx));
        }
    }
    drawnLog.bounds = S.bounds.length;
    drawnLog.kerbM = Math.round(wallM);
    drawnLog.gaps = gaps;
    drawnLog.gates = gates.length;
  }
