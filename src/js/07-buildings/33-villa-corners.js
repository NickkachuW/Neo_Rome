  /* ================= Round corner houses on tall villa blocks (zoning item 30) =================
     In the Villas shade at 3 to 7 floors every sharp corner of a block (under about 70 degrees) gets a round corner
     house: the prow house of frontLots (10-lots.js) with its drum at the nose. Where the full prow does not fit, a
     shallower one is tried, then a slimmer round tower; only where even that cannot stand does the walled garden point
     stay. The crown varies by position: the verdigris dome, a flat round terrace under a pergola, a glazed rotunda.
     The low band (1 to 2 floors) keeps its walled garden points. */

  // the footprint, drum and paved tip of a round corner house at the convex corner V, or null where none fits.
  // ok(poly) tells whether a footprint is free ground; th is the corner's angle, bis the bisector into the block.
  const vSharpCorner = (V, th, bis, ep, en, on, Dmin, ok) => {
    if (th <= 0.2 || th >= 1.22) return null;
    const sh = Math.sin(th / 2),
      ch = Math.cos(th / 2),
      tn = Math.tan(th / 2),
      hc = hash2(V[0] * 1.37 + 5.1, V[1] * 2.91 + 0.7),
      tries = [],
      sDeep = Dmin / tn;
    // [cc: how far along each street the drum's front reaches, s1: how far the house runs along each street, room]
    if (th >= 0.5) {
      const cc = Math.min(4.5 / sh, 14);
      tries.push([cc, sDeep, 5, false]); // the plain prow house
      for (let s = sDeep - 2; s >= cc + 4; s -= 2) tries.push([cc, s, 2, false]); // shallower
    }
    {
      const cc = Math.min(2.8 / sh, 22); // a slimmer round tower
      for (let s = Math.max(sDeep, cc + 4); s >= cc + 3; s -= 2) tries.push([cc, s, 1.5, true]);
    }
    for (const [cc, s1, room, slim] of tries) {
      if (s1 - cc < 3 || ep.L < s1 + room || en.L < s1 + room) continue;
      const C1 = on(ep, -1, cc),
        C2 = on(en, 1, cc),
        hb = s1 / ch,
        rr = Math.hypot(C2[0] - C1[0], C2[1] - C1[1]) * 0.5,
        dc = cc * ch + rr * 0.45,
        poly = [on(ep, -1, s1), C1, C2, on(en, 1, s1), [V[0] + bis[0] * hb, V[1] + bis[1] * hb]];
      if (!ok(poly, 1.5)) continue;
      // slim towers are too narrow for a terrace: a dome or a glazed lantern
      const crown = slim ? (hc < 0.55 ? 'dome' : 'rotunda') : hc < 0.6 ? 'dome' : hc < 0.8 ? 'terrace' : 'rotunda';
      return {
        poly,
        nFront: 3,
        drum: { x: V[0] + bis[0] * dc, y: V[1] + bis[1] * dc, r: rr * 0.98, crown, slim },
        tip: [V, C1, C2]
      };
    }
    return null;
  };

  // the crown of a villa corner drum, standing on its cornice (radius R + 0.4, top at y)
  const vCornerCrown = (drum, y) => {
    const I = (u, v) => [u, v],
      R = drum.r,
      x = drum.x,
      z = drum.y,
      C = (r, yy, k) => ring(I, x, z, r, k || 20, yy),
      // a frame turned to face outward at angle a: u along the radius, v along the tangent
      rot = a => (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v],
      top = (r, h) => {
        loft([C(r, h - 0.4), C(r, h), C(r * 0.4, h + 0.3)], 'marble', 'travRoof', h - 0.4);
        box('bronzeP', I, x - 0.12, x + 0.12, z - 0.12, z + 0.12, h + 0.2, h + 1.3, 'bronzeR');
      };
    if (drum.crown === 'dome') {
      const dm = [];
      for (const a of [0, 0.5, 0.95, 1.3, 1.52])
        dm.push(C(Math.max(0.08, (R + 0.1) * Math.cos(a)), y + R * 0.85 * Math.sin(a)));
      loft(dm, 'vVerd', 'vVerd', y);
      box('goldR', I, x - 0.15, x + 0.15, z - 0.15, z + 0.15, y - 0.1 + R * 0.85, y + 1.1 + R * 0.85, 'glazedGold');
      solid(
        C(R, 0, 10).map(q => [q[0], q[2]]),
        y - 1,
        y + R * 0.85
      );
      return y + R * 0.85;
    }
    if (drum.crown === 'terrace') {
      // a flat round terrace: cotto inside a stone parapet, a ring pergola of bronze round a clipped tree
      flatUV(
        'cotto',
        C(R + 0.3, 0, 20).map(q => [q[0], q[2]]),
        y + 0.02
      );
      const P = C(R + 0.3, 0, 20).map(q => [q[0], q[2]]);
      for (let j = 0; j < P.length; j++) {
        const p = P[j],
          q = P[(j + 1) % P.length];
        wall('marble', p, q, y, y + 1.05, y);
        wall('marble', q, p, y, y + 1.05, y);
      }
      loft([C(R + 0.42, y + 1.05), C(R + 0.42, y + 1.2)], 'marble', 'travRoof', y + 1.05, true);
      const rp = Math.max(1.4, R * 0.7),
        n = Math.max(6, Math.round((2 * Math.PI * rp) / 2)),
        yb = y + 2.6;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 2 * Math.PI,
          f = rot(a),
          half = (Math.PI * rp) / n + 0.08;
        box('bronzeP', f, rp - 0.08, rp + 0.08, -0.08, 0.08, y, yb, null);
        box('bronzeP', f, rp - 0.06, rp + 0.06, -half, half, yb, yb + 0.12, 'bronzeR'); // the ring beam, post to post
        box('bronzeP', f, 0.35, rp + 0.35, -0.045, 0.045, yb + 0.12, yb + 0.22, 'bronzeR'); // a rafter to the middle
      }
      loft([C(rp + 0.2, y + 0.05), C(rp + 0.2, y + 0.5)], 'hedge', 'hedgeTop', y + 0.05, true); // a low box hedge under the pergola
      if (R >= 2.6) vTree(I, x, z, y + 0.5, Math.min(0.7, R * 0.16));
      solid(
        C(R + 0.3, 0, 10).map(q => [q[0], q[2]]),
        y - 1,
        y + 1.2
      );
      return yb + 0.22;
    }
    // a glazed rotunda: a lit glass drum in a bronze frame on the terrace, a shallow glass dome, a stone lantern
    const rg = Math.max(1.2, R * 0.74),
      hg = clamp(R * 0.9, 2.6, 3.6),
      y1 = y + hg,
      n = Math.max(6, Math.round((2 * Math.PI * rg) / 1.6));
    loft([C(rg, y), C(rg, y1)], 'vGlassW', 'vGlassRoof', y, true);
    for (let k = 0; k < n; k++)
      box('bronzeP', rot((k / n) * 2 * Math.PI), rg - 0.1, rg + 0.1, -0.08, 0.08, y, y1, null);
    loft([C(rg + 0.3, y1), C(rg + 0.3, y1 + 0.4)], 'marble', 'travRoof', y1, true);
    const dm = [];
    for (const a of [0, 0.45, 0.85, 1.2])
      dm.push(C(Math.max(0.3, (rg + 0.05) * Math.cos(a)), y1 + 0.4 + rg * 0.5 * Math.sin(a)));
    loft(dm, 'vGlassW', 'vGlassRoof', y1 + 0.4, true);
    top(Math.max(0.35, rg * 0.18), y1 + 0.4 + rg * 0.5 * Math.sin(1.2) + 0.4);
    solid(
      C(rg, 0, 10).map(q => [q[0], q[2]]),
      y - 1,
      y1 + 0.4 + rg * 0.5
    );
    return y1 + 0.4 + rg * 0.5;
  };

  /* The tip in front of a villa corner house (Nicolas, 12 Dec 2026: paved, with a fountain; not a garden). The tip is
     the triangle V, C1, C2 at the nose; the drum stands over its back. A small round fountain in the manner of the
     paved squares' (78-paved-squares.js, paveFountain): a travertine basin with a marble rim, a pedestal with a bowl,
     a bronze figure on the larger ones and a bronze pine cone on the small ones. It sits on the bisector, clear of
     both streets and a step clear of the drum. Returns the basin radius, or 0 where even a 0.45 m basin cannot stand. */
  W3.vTipLog = W3.vTipLog || null;
  const vCornerTip = (tip, drum, th, bis) => {
    const V = tip[0],
      yt = Math.max(hAt(tip[1][0], tip[1][1]), hAt(tip[2][0], tip[2][1]), SHORE) + 0.06;
    flat('travRoof', tip, yt);
    const sh = Math.sin(th / 2),
      dF = Math.hypot(drum.x - V[0], drum.y - V[1]) - drum.r, // from the nose to the drum's front
      r = Math.min(1.9, ((dF - 1) * sh - 0.35) / (1 + sh));
    const log = k => W3.vTipLog && W3.vTipLog.push(k + ' ' + Math.round(r * 100) / 100);
    if (r < 0.45) {
      // too narrow for a round basin: a drinking fountain, a marble pillar with a bronze spout over a small trough,
      // its back to the drum and facing the nose
      const d = dF - 0.8,
        hw = d * Math.tan(th / 2) - 0.25;
      if (hw < 0.32) return (log('none'), 0);
      log('spout');
      const g = frame(V[0] + bis[0] * d, V[1] + bis[1] * d, Math.atan2(bis[1], bis[0])),
        w = Math.min(0.3, hw - 0.02),
        yc = yt;
      solid(box('marble', g, -0.4, 0, -w, w, yc - 0.2, yc + 1.15, 'travRoof'), yc - 0.2, yc + 1.15);
      box('marble', g, -0.46, 0.06, -w - 0.04, w + 0.04, yc + 1.15, yc + 1.27, 'travRoof');
      box('bronzeP', g, -0.62, -0.4, -0.04, 0.04, yc + 0.78, yc + 0.84, 'bronzeR');
      const db = d - 1.15 > 0.2 ? 0.75 : 0.45,
        tw = Math.min(w, (d - 0.4 - db) * Math.tan(th / 2) - 0.12);
      if (tw > 0.15) {
        box('marble', g, -0.4 - db, -0.4, -tw, tw, yc - 0.2, yc + 0.45, 'travRoof');
        flat(
          'waterR',
          [g(-0.34 - db, -tw + 0.06), g(-0.46, -tw + 0.06), g(-0.46, tw - 0.06), g(-0.34 - db, tw - 0.06)],
          yc + 0.47
        );
      }
      return 0.3;
    }
    log('basin');
    const d = dF - 1 - r,
      x = V[0] + bis[0] * d,
      z = V[1] + bis[1] * d,
      f = frame(x, z, 0),
      C = (rr, yy) => ring(f, 0, 0, rr, r > 1 ? 20 : 14, yy),
      y = yt,
      hb = 0.5, // basin wall
      ri = r - Math.max(0.14, r * 0.1);
    loft([C(r, y - 0.2), C(r, y + hb), C(ri, y + hb), C(ri, y + hb - 0.2)], 'marble', 'travRoof', y - 0.2, false);
    flat(
      'waterR',
      C(ri, 0).map(q => [q[0], q[2]]),
      y + hb - 0.15
    );
    solid(
      C(r, 0).map(q => [q[0], q[2]]),
      y - 0.2,
      y + hb
    );
    // pedestal and bowl, scaled to the basin
    const s = clamp(r / 1.9, 0.35, 1),
      yb = y + hb - 0.2 + 1.3 * s,
      rb = Math.max(0.3, ri * 0.48);
    loft(
      [C(0.32 * s + 0.08, y + hb - 0.2), C(0.24 * s + 0.06, yb - 0.25), C(rb, yb), C(rb + 0.06, yb + 0.18)],
      'marble',
      'travRoof',
      y + hb - 0.2,
      false
    );
    flat(
      'waterR',
      C(rb - 0.05, 0).map(q => [q[0], q[2]]),
      yb + 0.1
    );
    if (r >= 1.3) {
      loft([C(0.22, yb + 0.05), C(0.17, yb + 0.75), C(0.3, yb + 0.88)], 'marble', 'travRoof', yb + 0.05, true);
      statue(f, 0, 0, yb + 0.88, 0.5 * s + 0.1, 'bronzeP');
    } else {
      const e = 0.07 + 0.08 * s;
      box('bronzeP', f, -e, e, -e, e, yb + 0.05, yb + 0.35 + 0.4 * s, 'bronzeR');
      loft(
        [C(e * 1.6, yb + 0.35 + 0.4 * s), C(e * 1.9, yb + 0.5 + 0.5 * s), C(0.02, yb + 0.75 + 0.7 * s)],
        'bronzeP',
        'bronzeR',
        yb + 0.35 + 0.4 * s,
        true
      ); // a bronze pine cone
    }
    return r;
  };
