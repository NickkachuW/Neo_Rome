  /* ----- classical parts ----- */
  const ring = (pt, u, v, r, n, y) => {
    const p = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI,
        q = pt(u + Math.cos(a) * r, v + Math.sin(a) * r);
      p.push([q[0], y, q[1]]);
    }
    return p;
  };
  let IMP = false;
  const column = (pt, u, v, yb, yt, r) => {
    const q = pt(u, v),
      e = pt(u + 1, v);
    // a front over a sunken road (a level road cut into the hill): the column stands on a stone pier down to its paving
    const g = W3.levelGrid ? levelYAt(q[0], q[1]) : null;
    let yp = yb;
    if (g !== null && yb - g > 0.35 && yb - g < 8) {
      yp = g;
      box('blockStone', pt, u - r * 1.35, u + r * 1.35, v - r * 1.35, v + r * 1.35, g - 0.1, yb, 'blockStone');
    }
    W3.rcols.push([q[0], q[1], yp, yt, r, IMP ? 1 : 0, Math.atan2(-(e[1] - q[1]), e[0] - q[0])]);
    solid(
      ring(pt, u, v, r * 1.1, 6, 0).map(q => [q[0], q[2]]),
      yp,
      yt
    );
  };
  // a quad (or triangle, d = null) whose front faces the world direction `out`, whatever order its corners come in;
  // uv: optional texture coordinates for a, b, c, d
  const oquad = (key, a, b, c, d, out, uv) => {
    const n0 = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      n1 = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      n2 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
      fw = n0 * out[0] + n1 * out[1] + n2 * out[2] >= 0,
      k = bk(key);
    const U = uv || [Z2, Z2, Z2, Z2];
    if (!d) return fw ? tri3(k, a, b, c, U[0], U[1], U[2]) : tri3(k, c, b, a, U[2], U[1], U[0]);
    if (fw) quad(key, a, b, c, d, U[0], U[1], U[2], U[3]);
    else quad(key, d, c, b, a, U[3], U[2], U[1], U[0]);
  };
  const dirOf = (pt, du, dv) => {
    const o = pt(0, 0),
      e = pt(du, dv);
    return [e[0] - o[0], 0, e[1] - o[1]];
  };
  // the underside of a box, seen from below
  const under = (key, pt, u0, u1, v0, v1, y) =>
    oquad('W:' + key, P3(pt(u0, v0), y), P3(pt(u1, v0), y), P3(pt(u1, v1), y), P3(pt(u0, v1), y), [0, -1, 0]);
  /* figures for pediments, in the blocky style of statue(): seated, and reclining (filling a corner); dir = which way
     the figure leans (+1 toward +u) */
  const seated = (pt, u, v, y, s, key, dir) => {
    const rk = key === 'goldR' ? 'glazedGold' : 'travRoof',
      B = (a, b, c, d, e, f) =>
        box(
          key,
          pt,
          u + Math.min(a, b) * s * dir,
          u + Math.max(a, b) * s * dir,
          v + c * s,
          v + d * s,
          y + e * s,
          y + f * s,
          rk
        );
    B(-0.5, 0.5, -0.1, 0.45, 0, 0.95);
    B(0.1, 1.0, -0.3, 0.3, 0.95, 1.3);
    B(0.75, 1.05, -0.28, 0.28, 0, 1.0);
    B(-0.45, 0.4, -0.3, 0.3, 1.25, 2.35);
    B(-0.2, 0.2, -0.22, 0.22, 2.4, 2.95);
    B(0.35, 0.95, -0.12, 0.12, 2.0, 2.25);
  };
  const reclined = (pt, u, v, y, s, key, dir) => {
    const rk = key === 'goldR' ? 'glazedGold' : 'travRoof',
      B = (a, b, c, d, e, f) =>
        box(
          key,
          pt,
          u + Math.min(a, b) * s * dir,
          u + Math.max(a, b) * s * dir,
          v + c * s,
          v + d * s,
          y + e * s,
          y + f * s,
          rk
        );
    B(-1.6, 0.4, -0.35, 0.35, 0, 0.6);
    B(0.2, 1.0, -0.35, 0.35, 0, 1.25);
    B(0.4, 0.8, -0.22, 0.22, 1.3, 1.8);
    B(-0.2, 0.3, -0.15, 0.15, 0, 0.95);
  };
  /* a gable roof whose ridge runs from the front (vf) to the back (vb), with a pediment at each end: a cornice of
     bed moulding, dentils and corona along the eaves and up both rakes, the tympanum set back behind them, and on the
     front a gilded group (a standing figure in the middle, seated ones, attendants, reclining ones in the corners).
     opts.group = false leaves the group out; opts.groupKey changes its material; opts.centre = false leaves out its
     middle figure (a guild's mark goes there, 51-guilds.js). */
  const pediment = (pt, ua, ub, vf, vb, y, hp, roofKey, opts) => {
    opts = opts || {};
    const um = (ua + ub) / 2,
      s = Math.max(0.45, Math.min(1.4, hp / 4.4)),
      Q = (u, v, yy) => P3(pt(u, v), yy),
      pr = 0.45 * s,
      rc = 0.5 * s,
      t = 0.42 * s,
      UP = [0, 1, 0],
      DN = [0, -1, 0];
    // the horizontal cornice: bed moulding, dentils on both ends, the corona and its soffit
    box('marble', pt, ua, ub, vf, vb, y - 0.9 * s, y - 0.55 * s, null);
    for (const [ve, sv] of [
      [vf, -1],
      [vb, 1]
    ])
      for (let u = ua + 0.12 * s; u < ub - 0.2 * s; u += 0.32 * s)
        box(
          'marble',
          pt,
          u,
          u + 0.18 * s,
          Math.min(ve, ve + sv * 0.24 * s),
          Math.max(ve, ve + sv * 0.24 * s),
          y - 0.55 * s,
          y - 0.3 * s,
          null
        );
    box('marble', pt, ua - pr, ub + pr, vf - pr, vb + pr, y - 0.3 * s, y, null);
    under('marble', pt, ua - pr, ub + pr, vf - pr, vb + pr, y - 0.3 * s);
    const ue = [ua - pr, ub + pr],
      yr = u => y + hp * (1 - Math.abs(u - um) / (um - ue[0])); // underside of the rake above u
    for (const [ve, sv] of [
      [vf, -1],
      [vb, 1]
    ]) {
      const out = dirOf(pt, 0, sv),
        vt = ve - sv * rc,
        vo = ve + sv * pr,
        vi = vt - sv * 0.05;
      // the tympanum, set back
      oquad('W:marble', Q(ue[0], vt, y), Q(ue[1], vt, y), Q(um, vt, y + hp), null, out);
      box('marble', pt, ua - pr, ub + pr, Math.min(vt, ve), Math.max(vt, ve), y, y + 0.05, null);
      // the raking cornices: a sloped corona from each eave up to the ridge, dentils under it
      for (const [i, side] of [
        [0, -1],
        [1, 1]
      ]) {
        const e = ue[i],
          A = (v, dy) => Q(e, v, y + dy),
          R = (v, dy) => Q(um, v, y + hp + dy);
        oquad('W:marble', A(vo, 0), R(vo, 0), R(vi, 0), A(vi, 0), DN);
        oquad('W:marble', A(vo, 0), R(vo, 0), R(vo, t), A(vo, t), out);
        oquad('W:marble', A(vo, t), R(vo, t), R(vi, t), A(vi, t), UP);
        oquad('W:marble', A(vo, 0), A(vi, 0), A(vi, t), A(vo, t), dirOf(pt, side, 0));
        for (let u = (i ? ub : ua) - side * 0.15 * s; Math.abs(u - um) > 0.4 * s; u -= side * 0.32 * s) {
          const yy = yr(u);
          box(
            'marble',
            pt,
            u - 0.09 * s,
            u + 0.09 * s,
            Math.min(vt, ve + sv * 0.2 * s),
            Math.max(vt, ve + sv * 0.2 * s),
            yy - 0.24 * s,
            yy,
            null
          );
        }
      }
      // the roof, resting on the rakes
      if (sv > 0) {
        for (const i of [0, 1])
          oquad(
            'R:' + roofKey,
            Q(ue[i], vf - pr, y + t * 0.85),
            Q(um, vf - pr, y + hp + t * 0.85),
            Q(um, vb + pr, y + hp + t * 0.85),
            Q(ue[i], vb + pr, y + t * 0.85),
            UP
          );
      }
      // the gilded group in the front tympanum
      if (sv < 0 && opts.group !== false && hp > 1.6) {
        const key = opts.groupKey || 'goldR',
          vg = vt + sv * 0.38 * s,
          W = um - ue[0],
          fit = (u, h) => Math.max(0, (yr(u) - y - 0.25 * s) / h);
        if (opts.centre !== false) statue(pt, um, vg, y, Math.min(fit(um + 0.8 * s, 4.3), fit(um - 0.8 * s, 4.3)), key);
        for (const d of [-1, 1]) {
          const u1 = um + d * W * 0.27,
            u2 = um + d * W * 0.5,
            u3 = um + d * W * 0.76;
          seated(pt, u1, vg, y, Math.min(fit(u1 + d * 1.1 * s, 3.0), 1.3 * s), key, -d);
          statue(pt, u2, vg, y, Math.min(fit(u2 + d * 0.8 * s, 4.3), 0.9 * s), key);
          reclined(pt, u3, vg, y, Math.min(fit(u3 + d * 1.2 * s, 1.85), 1.1 * s), key, -d);
        }
      }
    }
  };
  /* bronze doors in a marble frame, on a wall from p (u0) to (u1) at v, facing -v (sv = -1) or +v (sv = 1):
     an architrave surround, a cornice on consoles, two leaves of four panels with rows of gilt studs, ring handles */
  const bronzeDoor = (pt, u0, u1, v, yF, h, sv) => {
    const um = (u0 + u1) / 2,
      V = (a, b) => [Math.min(v + sv * a, v + sv * b), Math.max(v + sv * a, v + sv * b)],
      B = (key, a, b, va, vb, ya, yb, rk) => box(key, pt, a, b, ...V(va, vb), ya, yb, rk || null);
    {
      const p0 = pt(um, v),
        p1 = pt(um, v + sv);
      placesDoor(p0[0], p0[1], yF, p1[0] - p0[0], p1[1] - p0[1], u1 - u0, true); // crowd-places.js
    }
    B('marble', u0 - 0.6, u0, 0, 0.25, yF, yF + h + 0.6, 'travRoof');
    B('marble', u1, u1 + 0.6, 0, 0.25, yF, yF + h + 0.6, 'travRoof');
    B('marble', u0 - 0.6, u1 + 0.6, 0, 0.25, yF + h, yF + h + 0.6, 'travRoof');
    B('marble', u0 - 1.0, u1 + 1.0, 0, 0.55, yF + h + 0.9, yF + h + 1.2, 'travRoof');
    for (const e of [u0 - 0.75, u1 + 0.75])
      B('marble', e - 0.15, e + 0.15, 0, 0.45, yF + h + 0.1, yF + h + 0.9, 'travRoof');
    B('bronzeP', u0, u1, 0, 0.08, yF, yF + h);
    const ph = (h - 0.4) / 4;
    for (const [a0, a1] of [
      [u0 + 0.25, um - 0.15],
      [um + 0.15, u1 - 0.25]
    ])
      for (let k = 0; k < 4; k++) {
        const y0 = yF + 0.3 + k * ph,
          y1 = y0 + ph - 0.3;
        B('bronzeP', a0, a1, 0.08, 0.16, y0, y1);
        for (let x = a0 + 0.05; x < a1 - 0.02; x += Math.max(0.25, (a1 - a0) / 8))
          for (const yy of [y0 - 0.13, y1 + 0.06]) B('goldR', x, x + 0.07, 0.08, 0.15, yy, yy + 0.07);
      }
    B('loggiaDark', um - 0.04, um + 0.04, 0.08, 0.2, yF, yF + h);
    for (const d of [-0.45, 0.45])
      B('goldR', um + d - 0.18, um + d + 0.18, 0.16, 0.22, yF + h * 0.48, yF + h * 0.48 + 0.36);
    B('marble', u0 - 0.6, u1 + 0.6, -0.6, 0.9, yF, yF + 0.16, 'travRoof'); // the threshold
  };
  // a tower shaft in three setbacks, each with a travertine cornice, ending in a bronze pyramid and a spire
  /* a round temple like the tholos at Delphi: steps, a ring of columns, a low cone of tiles over them, a drum, a steeper cone */
  const tholos = (pt, uc, vc, R, y, gold, domeKey) => {
    const C = (r, yy, n) => ring(pt, uc, vc, r, n || 24, yy);
    for (let k = 0; k < 3; k++)
      loft(
        [C(R + 1.6 - k * 0.6, y + k * 0.4), C(R + 1.6 - k * 0.6, y + (k + 1) * 0.4)],
        'marble',
        'travRoof',
        y + k * 0.4,
        true
      );
    const y1 = y + 1.2,
      Hc = R * 0.95 + 1.5,
      nc = Math.max(10, Math.round((2 * Math.PI * R) / 3.2)),
      yE = y1 + Hc;
    for (let k = 0; k < nc; k++) {
      const a = (k / nc) * 2 * Math.PI;
      column(pt, uc + Math.cos(a) * R, vc + Math.sin(a) * R, y1, yE, Math.max(0.3, R * 0.065));
    }
    loft([C(R * 0.62, y1), C(R * 0.62, yE + R * 0.75)], 'marble', 'travRoof', y1);
    loft([C(R + 0.45, yE), C(R + 0.45, yE + 0.9)], 'marble', 'travRoof', yE, true);
    loft([C(R + 0.8, yE + 0.9), C(R * 0.6, yE + 0.9 + R * 0.3)], 'tileC', 'travRoof', yE + 0.9);
    const yD = yE + R * 0.75;
    loft([C(R * 0.68, yD), C(R * 0.68, yD + 0.5)], 'marble', 'travRoof', yD, true);
    loft(
      [C(R * 0.7, yD + 0.5), C(0.08, yD + 0.5 + R * 0.45)],
      gold ? 'goldR' : domeKey || 'tileC',
      gold ? 'glazedGold' : domeKey || 'travRoof',
      yD + 0.5
    );
    box('goldR', pt, uc - 0.2, uc + 0.2, vc - 0.2, vc + 0.2, yD + 0.4 + R * 0.45, yD + 1.6 + R * 0.45, 'glazedGold');
  };
  /* a gilded eagle, wings half open */
  const eagle = (pt, u, v, y, s) => {
    s = s || 1;
    box('goldR', pt, u - 0.35 * s, u + 0.35 * s, v - 0.5 * s, v + 0.5 * s, y, y + 1.5 * s, 'glazedGold');
    box('goldR', pt, u - 1.7 * s, u + 1.7 * s, v - 0.12 * s, v + 0.12 * s, y + 1.0 * s, y + 1.45 * s, 'glazedGold');
    box('goldR', pt, u - 0.22 * s, u + 0.22 * s, v - 0.75 * s, v - 0.35 * s, y + 1.5 * s, y + 1.95 * s, 'glazedGold');
  };
  // a two-sided triangle (thin gilded sheet)
  const tri2 = (key, a, b, c) => {
    const k = bk(key);
    tri3(k, a, b, c, Z2, Z2, Z2);
    tri3(k, a, c, b, Z2, Z2, Z2);
  };
  /* the gilded eagle of the standards and the hall (94-state-eyes.js) and of the tower crowns (towerCrown, 50-skyline.js),
     wings spread and raised, facing -v; s = 1 is about 1.1 m tall and 2 m across the wings, standing on a short thunderbolt */
  const WING = [
    [0.1, 0.3],
    [0.1, 0.62],
    [0.35, 0.86],
    [0.62, 1.02],
    [0.94, 1.14],
    [0.88, 0.94],
    [0.8, 0.74],
    [0.68, 0.78],
    [0.6, 0.58],
    [0.48, 0.62],
    [0.38, 0.44],
    [0.24, 0.42]
  ];
  const aquila = (pt, u, v, y, s) => {
    const B = (u0, u1, v0, v1, y0, y1) =>
      box('goldR', pt, u + u0 * s, u + u1 * s, v + v0 * s, v + v1 * s, y + y0 * s, y + y1 * s, 'glazedGold');
    B(-0.32, 0.32, -0.05, 0.05, 0, 0.07); // the thunderbolt it stands on
    for (const d of [-1, 1]) B(d * 0.1 - 0.03, d * 0.1 + 0.03, -0.06, 0.02, 0.06, 0.2); // legs
    B(-0.13, 0.13, -0.18, 0.2, 0.18, 0.64); // body
    B(-0.1, 0.1, -0.26, -0.12, 0.32, 0.62); // breast
    B(-0.08, 0.08, -0.3, -0.12, 0.64, 0.82); // head
    B(-0.035, 0.035, -0.38, -0.3, 0.68, 0.77); // beak
    B(-0.12, 0.12, 0.18, 0.36, 0.08, 0.22); // tail
    // the wings: two flat feathered sheets, the tips swept a little forward
    for (const d of [-1, 1]) {
      const P = q => P3(pt(u + d * q[0] * s, v - 0.14 * q[0] * s), y + q[1] * s),
        c = P([0.42, 0.68]);
      for (let i = 0; i < WING.length; i++) tri2('W:goldR', c, P(WING[i]), P(WING[(i + 1) % WING.length]));
    }
  };

  /* a standing figure in a cloak with a raised arm and a standard, about 4 m tall at s = 1 */
  // one of the fourteen figures of 08-world/statues.js, picked by place; opts.wide also allows the seated, mounted and
  // animal ones. Recorded here, drawn (instanced) by statueFlush at the end of buildBuildings.
  const statue = (pt, u, v, y, s, key, opts) => statueAdd(pt, u, v, y, s, key, opts);
  /* a market stall at (u, v) of frame pt, its counter along v, facing +u (sx 1) or -u (sx -1): counter, posts, a
     sloping striped awning, a small lamp; standing on the ground there */
  const marketStall = (pt, u, v, sx, k) => {
    const awn = ['awnR', 'awnB', 'awnG', 'awnY', 'awnW'],
      c = awn[(((k | 0) % 5) + 5) % 5],
      y = Math.max(hAt(...pt(u, v)), SHORE);
    solid(box('ochreR', pt, u - 0.6, u + 0.6, v - 1.5, v + 1.5, y, y + 1.0, 'travRoof'), y, y + 1.0);
    for (const dv of [-1.6, 1.6])
      box('bronzeP', pt, u - sx * 0.9 - 0.05, u - sx * 0.9 + 0.05, v + dv - 0.05, v + dv + 0.05, y, y + 2.6, 'bronzeR');
    quad(
      'W:' + c,
      P3(pt(u - sx * 1.1, v - 1.7), y + 2.6),
      P3(pt(u - sx * 1.1, v + 1.7), y + 2.6),
      P3(pt(u + sx * 1.6, v + 1.7), y + 2.0),
      P3(pt(u + sx * 1.6, v - 1.7), y + 2.0),
      Z2,
      Z2,
      Z2,
      Z2
    );
    box(
      k % 2 ? 'neonC' : 'neonV',
      pt,
      u + sx * 0.8 - 0.12,
      u + sx * 0.8 + 0.12,
      v - 0.12,
      v + 0.12,
      y + 1.7,
      y + 1.95,
      null
    );
  };
  /* a stone bench along v at (u, v) */
  const bench = (pt, u, v) => {
    const y = Math.max(hAt(...pt(u, v)), SHORE);
    solid(box('marble', pt, u - 0.3, u + 0.3, v - 1.1, v + 1.1, y, y + 0.45, 'travRoof'), y, y + 0.45);
  };
  /* a fire bowl on a bronze stand */
  const brazier = (pt, u, v, y) => {
    box('bronzeP', pt, u - 0.15, u + 0.15, v - 0.15, v + 0.15, y, y + 0.9, null);
    box('bronzeP', pt, u - 0.55, u + 0.55, v - 0.55, v + 0.55, y + 0.9, y + 1.25, 'bronzeR');
    box('neonT', pt, u - 0.35, u + 0.35, v - 0.35, v + 0.35, y + 1.25, y + 1.75, null);
  };
  /* A tower built over two thousand years: an ancient base of stacked arcades, Renaissance palazzo storeys, 1920s setbacks,
     a glass top. A thin dark glass seam with a neon line marks where each age was built on the last. Some skip ages.
     The glass top ends in a Roman crown (towerCrown) or, on one in five, a hologram statue. */
  const eraTower = (pt, u0, u1, v0, v1, yF, y0, H, hs, hs2) => {
    const VAR = [
        ['A', 'R', 'D', 'F'],
        ['A', 'R', 'D', 'F'],
        ['A', 'F'],
        ['R', 'D', 'F'],
        ['A', 'D', 'F']
      ],
      eras = VAR[Math.floor(hs * 50) % 5];
    let a0 = u0,
      a1 = u1,
      b0 = v0,
      b1 = v1,
      y = yF;
    const yEnd = yF + Math.max(H, 60);
    solid(box('blockStone', pt, a0, a1, b0, b1, y0, yF, 'travRoof'), y0, yF);
    const faces = d => [
      [pt(a0 - d, b0 - d), pt(a1 + d, b0 - d)],
      [pt(a1 + d, b0 - d), pt(a1 + d, b1 + d)],
      [pt(a1 + d, b1 + d), pt(a0 - d, b1 + d)],
      [pt(a0 - d, b1 + d), pt(a0 - d, b0 - d)]
    ];
    const band = (y1, y2, d, key) => {
      for (const [p0, p1, q0, q1] of [
        [a0 - d, a1 + d, b0 - d, b0 + 0.3],
        [a0 - d, a1 + d, b1 - 0.3, b1 + d],
        [a0 - d, a0 + 0.3, b0, b1],
        [a1 - 0.3, a1 + d, b0, b1]
      ])
        box(key || 'marble', pt, p0, p1, q0, q1, y1, y2, 'travRoof');
    };
    const seam = () => {
      box('glassRB', pt, a0 + 0.5, a1 - 0.5, b0 + 0.5, b1 - 0.5, y, y + 1.3, 'travRoof');
      for (const [p, q] of faces(-0.45)) neonQuad('neonC', p, q, y + 0.5, y + 0.75);
      y += 1.3;
    };
    const inset = d => {
      if (a1 - a0 - 2 * d > 8 && b1 - b0 - 2 * d > 8) {
        a0 += d;
        a1 -= d;
        b0 += d;
        b1 -= d;
      }
    };
    eras.forEach((e, ei) => {
      const last = ei === eras.length - 1;
      if (e === 'A') {
        // four ancient levels: three arcades in stacked orders and a low attic; stained, patched, ivy on the corners, a broken cornice corner
        const hA = 19.5;
        solid(box('blockStone', pt, a0, a1, b0, b1, y, y + hA, 'travRoof'), y, y + hA);
        for (let k = 0; k < 3; k++) {
          for (const [p, q] of faces(0.06))
            wall(k === 0 ? 'arcR3' : 'arcR1', p, q, y + k * 5.5, y + (k + 1) * 5.5 - 0.4, y + k * 5.5);
          band(y + (k + 1) * 5.5 - 0.45, y + (k + 1) * 5.5, 0.3);
        }
        decal('in' + (((u0 * 7 + v1) | 0) % INSCR.length), pt, a0 + 2, a1 - 2, b0 - 0.08, y + 17, y + 19.3);
        band(y + hA - 0.3, y + hA + 0.2, 0.45);
        wall('vine', pt(a0 - 0.1, b0 - 0.1), pt(a0 + 2.6, b0 - 0.1), y, y + 12, y);
        wall('vine', pt(a1 + 0.1, b1 - 2.6), pt(a1 + 0.1, b1 + 0.1), y, y + 9, y);
        box('brickR', pt, a1 - 6, a1 - 3, b0 - 0.12, b0, y + 7, y + 10, 'travRoof');
        y += hA + 0.2;
        if (!last) {
          seam();
          inset(1);
        }
      } else if (e === 'R') {
        // Renaissance palazzo storeys in ochre: a string course, a heavy projecting cornice
        const hR = 15;
        solid(box(pick(['ochreR', 'travR', 'terraR'], hs2), pt, a0, a1, b0, b1, y, y + hR, 'travRoof'), y, y + hR);
        band(y + 5.4, y + 5.8, 0.25);
        band(y + hR - 1.2, y + hR, 0.9);
        y += hR;
        if (!last) {
          seam();
          inset(1.2);
        }
      } else if (e === 'D') {
        // 1920s: setbacks with stone piers, dark windows between, gold strips at each step
        const hD = last ? yEnd - y : (yEnd - y) * 0.72,
          nT = hD > 70 ? 3 : 2;
        for (let t = 0; t < nT; t++) {
          const h = hD / nT,
            yt = y + h;
          solid(box('stoneGrid', pt, a0, a1, b0, b1, y, yt, 'travRoof'), y, yt);
          const np = Math.max(2, Math.round((a1 - a0) / 4));
          for (let j = 0; j <= np; j++) {
            const u = a0 + ((a1 - a0) * j) / np;
            for (const [q0, q1] of [
              [b0 - 0.35, b0],
              [b1, b1 + 0.35]
            ])
              box('ivoryW', pt, u - 0.3, u + 0.3, q0, q1, y, yt, 'travRoof');
          }
          band(yt - 0.5, yt, 0.2, 'goldR');
          y = yt;
          if (t < nT - 1) inset(2);
        }
        if (!last) {
          seam();
          inset(1);
        }
      } else {
        // the future: a glass top with neon lines, a cantilevered sky deck with a garden, a hologram crown
        const hF = Math.max(14, yEnd - y);
        solid(box('glassRB', pt, a0, a1, b0, b1, y, y + hF, 'travRoof'), y, y + hF);
        for (let yy = y + 6; yy < y + hF - 2; yy += 10)
          for (const [p, q] of faces(0.05)) neonQuad(hs2 > 0.5 ? 'neonV' : 'neonC', p, q, yy, yy + 0.25);
        const yd = y + hF * 0.45,
          dv = Math.min(4, b0 - v0 + 3.5);
        box('marble', pt, a0 + 1, a1 - 1, b0 - dv, b0, yd - 0.6, yd, 'travRoof');
        box('hedge', pt, a0 + 1.5, a1 - 1.5, b0 - dv + 0.2, b0 - dv + 1.2, yd, yd + 1, 'hedgeTop');
        neonQuad('neonC', pt(a0 + 1, b0 - dv - 0.02), pt(a1 - 1, b0 - dv - 0.02), yd - 0.5, yd - 0.25);
        y += hF;
        const cu = (a0 + a1) / 2,
          cv = (b0 + b1) / 2;
        // most get a Roman crown (towerCrown, 50-skyline.js); the rest keep the hologram on a marble ring
        if (towerCrown(pt, a0, a1, b0, b1, y)) return;
        loft(
          [
            ring(pt, cu, cv, Math.min(a1 - a0, b1 - b0) * 0.35, 16, y),
            ring(pt, cu, cv, Math.min(a1 - a0, b1 - b0) * 0.35, 16, y + 0.6)
          ],
          'marble',
          'travRoof',
          y,
          true
        );
        statue(pt, cu, cv, y + 0.6, clamp((a1 - a0) * 0.18, 2, 4), hs2 > 0.5 ? 'holoV' : 'holoC');
      }
    });
  };
