  /* ================= The Works shade (zoning items 9 and 10) =================
     One shade in two bands of height, split the way the villa quarter is (villaBand):
       low (1-2 floors)   warehouses: rows of barrel-vaulted halls end-on to the street, a glazed fan window in each
                          end, a loading door, the hall's number in red-orange; granary blocks with buttresses and
                          slit windows. Nearly dark at night.
       high (3-5)         workshops (option A of docs/zoning/round2/works-options.png, "Tall vault rows"): the same
                          halls grown to about 18 m, their glass ridges lit by the furnaces; a casting hall with a
                          temple front and a furnace arch; behind the street front a yard of round brick kilns with
                          glowing stoke holes, chimneys to about 35 m with a glow at the mouth, a short pipe bridge,
                          and rows of worn bronze automata (the statue bodies, material wkAuto). No sawtooth roofs.
     Light rule (item 63): neon 1 (one thin line on a casting hall, on some granary cornices), cables and pipes 3 (pipe
     runs along every hall's back, the pipe bridge), signs 1 (the hall numbers only).
     Lots come through frontLots like the insulae (o.rome === 'works'): worksAttr from romeAttr, worksLot from lot(),
     worksCorner for the corner houses, worksStreetWall where no lot reaches the street line (a works yard wall, with
     an iron gate across a passage between lots). The court behind the lots is the yard (worksYard). Materials: works-mats.js.
     Test hook: W3.worksLog = {} before a build counts what was built (halls, kilns, chimneys, automata, ...). */
  const worksBand = F => (F <= 2 ? 0 : 1);
  /* HOOK for the automata stable hall (zoning item 35), written elsewhere. A later file may set
       worksHooks.stableHall = (pt, u0, u1, v0, v1, y, band) => true | false
     It is offered one free rectangle of a works yard (pt(u, v) a frame, the rectangle about 18 by 26 m, its front at
     v0 facing -v, y the yard level, band 0 warehouses or 1 workshops) in about one yard in three; it returns true if
     it built there, and the yard then keeps clear of that rectangle. Nothing is built for it here. */
  const worksHooks = { stableHall: null };
  const wkLog = (k, n) => {
    if (W3.worksLog) W3.worksLog[k] = (W3.worksLog[k] || 0) + (n === undefined ? 1 : n);
  };
  const worksAttr = (h, corner, h2, h3, F, seed) => {
    const band = worksBand(F);
    return {
      floors: band ? clamp(F, 3, 5) : clamp(F, 1, 2),
      jit: 0,
      base: 2,
      door: 'wkDoor',
      wall: 'wkBrick',
      ground: 'wkBrick',
      party: 'wkBrick',
      tier: 'wkBrick',
      top: 'wkBrick',
      neon: null,
      band: null,
      w: { band, h2, h3, seed }
    };
  };
  // a pipe or a cable: an n-sided tube from A to B (world [x, y, z])
  const wkTube = (key, A, B, r, n) => {
    n = n || 6;
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      L = Math.hypot(d[0], d[1], d[2]);
    if (L < 0.05) return;
    const t = d.map(x => x / L),
      cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
      a = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let e1 = cr(a, t);
    const l1 = Math.hypot(e1[0], e1[1], e1[2]);
    e1 = e1.map(x => x / l1);
    const e2 = cr(t, e1),
      P = (C, k) => {
        const an = (k / n) * 2 * Math.PI,
          c = Math.cos(an) * r,
          s = Math.sin(an) * r;
        return [C[0] + e1[0] * c + e2[0] * s, C[1] + e1[1] * c + e2[1] * s, C[2] + e1[2] * c + e2[2] * s];
      };
    for (let k = 0; k < n; k++) quad('W:' + key, P(A, k), P(A, k + 1), P(B, k + 1), P(B, k), Z2, Z2, Z2, Z2);
  };
  // the outward normal of the face at v = const looking toward -v, in world (x, z)
  const wkOut = pt => {
    const a = pt(0, 0),
      b = pt(0, -1),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  /* a hall number plate, centred on c (world), facing out; laid out by the viewer's left and right so the numerals
     never come out mirrored, whichever way the frame turns */
  const wkPlate = (c, out, y0, y1, hw, idx) => {
    const rt = [out[1], -out[0]],
      Lp = [c[0] - rt[0] * hw + out[0] * 0.08, c[1] - rt[1] * hw + out[1] * 0.08],
      Rp = [c[0] + rt[0] * hw + out[0] * 0.08, c[1] + rt[1] * hw + out[1] * 0.08],
      i = ((idx % 12) + 12) % 12,
      u0 = (i % 4) / 4,
      u1 = u0 + 0.25,
      vt = 1 - ((i / 4) | 0) / 3,
      vb = vt - 1 / 3;
    quad('W:wkNum', P3(Lp, y0), P3(Rp, y0), P3(Rp, y1), P3(Lp, y1), [u0, vb], [u1, vb], [u1, vt], [u0, vt]);
  };
  /* One barrel-vaulted hall over a0..a1 (u) by v0..v1 (v) of frame pt, its front at v0. Walls to the springing yE,
     then a vault of rise `rise` in sheathing with a glass ridge along its crown; in the front a fan window behind a
     brick arch, a loading door, the hall's number; brick in the back end. op: sideL / sideR (draw that side wall),
     fan (the fan window's material), num (hall number or -1), pipes (a pipe run along the back, 1 or 2 pipes). */
  const wkHall = (pt, a0, a1, v0, v1, yF, yE, rise, hi, op) => {
    const w = a1 - a0,
      uc = (a0 + a1) / 2,
      r = w / 2,
      NS = hi ? 10 : 8,
      prof = [],
      sideK = hi ? 'wkHallL' : 'wkHallD',
      ridgeK = hi ? 'wkRidgeL' : 'wkRidgeD',
      out = wkOut(pt);
    for (let k = 0; k <= NS; k++) {
      const a = (k / NS) * Math.PI;
      prof.push([uc - r * Math.cos(a), yE + rise * Math.sin(a)]);
    }
    let s = 0;
    for (let k = 0; k < NS; k++) {
      const [ua, ya] = prof[k],
        [ub, yb] = prof[k + 1],
        ds = Math.hypot(ub - ua, yb - ya),
        key = k === NS / 2 - 1 || k === NS / 2 ? ridgeK : 'wkVault';
      quad(
        'W:' + key,
        P3(pt(ua, v0), ya),
        P3(pt(ub, v0), yb),
        P3(pt(ub, v1), yb),
        P3(pt(ua, v1), ya),
        [s, v0],
        [s + ds, v0],
        [s + ds, v1],
        [s, v1]
      );
      s += ds;
    }
    // the glazing bars over the ridge: a thin iron rib every 4 m
    for (let v = v0 + 2; v < v1 - 1; v += 4) {
      const kA = NS / 2 - 1,
        kB = NS / 2 + 1;
      for (let k = kA; k < kB; k++)
        wkTube(
          'wkIron',
          P3(pt(prof[k][0], v), prof[k][1] + 0.05),
          P3(pt(prof[k + 1][0], v), prof[k + 1][1] + 0.05),
          0.06,
          3
        );
    }
    if (op.sideL) wall(sideK, pt(a0, v1), pt(a0, v0), yF, yE, yF);
    if (op.sideR) wall(sideK, pt(a1, v0), pt(a1, v1), yF, yE, yF);
    // the ends: walls to the springing; the back closed in brick, the front with the fan window behind a brick arch
    wall('wkBrick', pt(a0, v0), pt(a1, v0), yF, yE, yF);
    wall('wkBrick', pt(a1, v1), pt(a0, v1), yF, yE, yF);
    {
      const kb = bk('W:wkBrick'),
        C = P3(pt(uc, v1), yE);
      for (let k = 0; k < NS; k++)
        tri3(kb, C, P3(pt(prof[k][0], v1), prof[k][1]), P3(pt(prof[k + 1][0], v1), prof[k + 1][1]), Z2, Z2, Z2);
      const kf = bk('W:' + op.fan),
        vf = v0 + 0.3,
        Cf = P3(pt(uc, vf), yE);
      for (let k = 0; k < NS; k++) {
        const [ua, ya] = prof[k],
          [ub, yb] = prof[k + 1];
        tri3(
          kf,
          Cf,
          P3(pt(ua, vf), ya),
          P3(pt(ub, vf), yb),
          [0.5, 0],
          [(ua - a0) / w, (ya - yE) / rise],
          [(ub - a0) / w, (yb - yE) / rise]
        );
      }
      // the arch: a ring of brick round the fan, flush with the front
      const ri = Math.max(0.4, r - 0.5),
        kr = rise * (ri / r);
      for (let k = 0; k < NS; k++) {
        const a = (k / NS) * Math.PI,
          b2 = ((k + 1) / NS) * Math.PI;
        quad(
          'W:wkBrick',
          P3(pt(uc - r * Math.cos(a), v0), yE + rise * Math.sin(a)),
          P3(pt(uc - r * Math.cos(b2), v0), yE + rise * Math.sin(b2)),
          P3(pt(uc - ri * Math.cos(b2), v0), yE + kr * Math.sin(b2)),
          P3(pt(uc - ri * Math.cos(a), v0), yE + kr * Math.sin(a)),
          Z2,
          Z2,
          Z2,
          Z2
        );
      }
    }
    // a stone band at the springing, the loading door, the number
    box('marble', pt, a0, a1, v0 - 0.25, v0, yE - 0.3, yE, 'travRoof');
    const dh = Math.min(yE - yF - 0.7, hi ? 6 : 3.8),
      dw = Math.min(w * 0.42, hi ? 4.6 : 3.4);
    door(pt(a0, v0), pt(a1, v0), out, yF, dw, dh, 'wkDoor', 0);
    if (op.num >= 0) {
      const ph = hi ? 1.25 : 0.85;
      wkPlate(pt(uc, v0 + 0.3), out, yE + 0.25, yE + 0.25 + ph, ph * 0.8, op.num);
    }
    // the pipe run along the back (cables and pipes: 3), on brackets
    if (op.pipes) {
      const yP = yE - 0.9;
      for (let j = 0; j < op.pipes; j++) {
        const yy = yP - j * 0.55,
          vv = v1 + 0.35 + j * 0.15;
        wkTube('wkPipe', P3(pt(a0, vv), yy), P3(pt(a1, vv), yy), hi ? 0.2 - j * 0.06 : 0.12, 6);
      }
      for (let u = a0 + 1; u < a1; u += 3.5)
        box('wkIron', pt, u - 0.05, u + 0.05, v1, v1 + 0.7, yP - 0.75, yP - 0.6, null);
    }
    wkLog(hi ? 'hallsHigh' : 'hallsLow');
  };
  // a granary block over a0..a1 by v0..v1, front at v0: buttressed brick, slit windows, a hoist over a loading door,
  // a hipped roof of coppi
  const wkGranary = (pt, a0, a1, v0, v1, yF, fl, sideW, neon) => {
    const len = a1 - a0,
      am = (a0 + a1) / 2,
      yT = yF + 4.2 + (fl - 1) * 3.6,
      c = [pt(a0, v0), pt(a1, v0), pt(a1, v1), pt(a0, v1)],
      out = wkOut(pt);
    wall('wkGran', c[0], c[1], yF, yT, yF);
    wall('wkGran', c[2], c[3], yF, yT, yF);
    wall(sideW[1] ? 'wkGran' : 'wkBrick', c[1], c[2], yF, yT, yF);
    wall(sideW[0] ? 'wkGran' : 'wkBrick', c[3], c[0], yF, yT, yF);
    const nbt = Math.max(2, Math.round(len / 4.2));
    for (let k = 0; k <= nbt; k++) {
      const u = clamp(a0 + (len * k) / nbt, a0 + 0.35, a1 - 0.35);
      box('wkBrick', pt, u - 0.35, u + 0.35, v0 - 0.75, v0, yF, yT - 1.0, 'wkBrick');
      box('marble', pt, u - 0.42, u + 0.42, v0 - 0.85, v0, yT - 1.0, yT - 0.8, 'travRoof');
    }
    box('marble', pt, a0, a1, v0 - 0.45, v0, yT - 0.35, yT, 'travRoof');
    flat('grey', c, yT);
    hipRoof(pt, a0 - 0.3, a1 + 0.3, v0 - 0.5, v1 + 0.3, yT, 0.38);
    door(c[0], c[1], out, yF, Math.min(3, len * 0.3), 3.6, 'wkDoor', 0);
    if (fl >= 2) {
      door(c[0], c[1], out, yT - 3.4, 1.5, 2.3, 'wkDoor', 0);
      box('bronzeP', pt, am - 0.14, am + 0.14, v0 - 2.0, v0, yT - 0.75, yT - 0.45, null);
      box('wkIron', pt, am - 0.03, am + 0.03, v0 - 1.85, v0 - 1.79, yT - 3.6, yT - 0.75, null);
    }
    if (neon) neonQuad('neonP', pt(a0 + 0.3, v0 - 0.48), pt(a1 - 0.3, v0 - 0.48), yT - 0.5, yT - 0.42);
    solid(c, yF - 0.5, yT);
    wkLog('granaries');
    return yT;
  };
  // a round brick bottle kiln: a plinth, a bellied body under iron bands, a neck; four glowing stoke holes
  const wkKiln = (pt, u, v, y, r, hs) => {
    const C = (rr, yy) => ring(pt, u, v, rr, 12, yy),
      yN = y + 8.6 + 1.4 * hs;
    loft([C(r + 0.3, y - 1.2), C(r + 0.3, y + 0.6)], 'wkBrick', 'wkBrick', y - 1.2, true);
    loft(
      [C(r, y + 0.6), C(r * 1.06, y + 2.8), C(r * 0.86, y + 5.4), C(r * 0.42, yN - 1.4), C(r * 0.38, yN)],
      'wkSoot',
      'wkIron',
      y + 0.6,
      true
    );
    for (const yy of [y + 2.2, y + 3.6]) loft([C(r * 1.08, yy), C(r * 1.08, yy + 0.22)], 'wkIron', 'wkIron', yy, true);
    for (const [du, dv] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const cu = u + du * (r - 0.05),
        cv = v + dv * (r - 0.05),
        hu = du ? 0.2 : 0.45,
        hv = dv ? 0.2 : 0.45;
      box('wkFire', pt, cu - hu, cu + hu, cv - hv, cv + hv, y + 0.6, y + 1.5, null);
      box('wkBrick', pt, cu - hu - 0.1, cu + hu + 0.1, cv - hv - 0.1, cv + hv + 0.1, y + 1.5, y + 1.85, 'wkBrick');
    }
    solid(
      ring(pt, u, v, r + 0.3, 8, 0).map(q => [q[0], q[2]]),
      y - 1.2,
      yN
    );
    wkLog('kilns');
  };
  // a chimney: a square brick base, a round tapering shaft with stone bands, a corbelled cap and a glow at the mouth
  const wkChimney = (pt, u, v, y, H) => {
    const C = (r, yy) => ring(pt, u, v, r, 10, yy),
      y5 = y + 5,
      yC = y + H - 1.2,
      rAt = yy => 1.55 + (0.95 - 1.55) * ((yy - y5) / (yC - y5));
    const c = box('wkBrick', pt, u - 1.8, u + 1.8, v - 1.8, v + 1.8, y - 1, y + 4.5, null);
    box('marble', pt, u - 2, u + 2, v - 2, v + 2, y + 4.5, y5, 'travRoof');
    loft([C(1.55, y5), C(rAt(y + H * 0.55), y + H * 0.55), C(0.95, yC)], 'wkSoot', 'wkIron', y5, true);
    for (const f of [0.33, 0.66]) {
      const yy = y5 + (yC - y5) * f;
      loft([C(rAt(yy) + 0.12, yy), C(rAt(yy) + 0.12, yy + 0.4)], 'marble', 'travRoof', yy, true);
    }
    loft([C(1.22, yC), C(1.22, yC + 0.6)], 'wkSoot', 'wkIron', yC, true);
    loft([C(1.02, yC + 0.6), C(1.02, y + H)], 'wkFire', 'wkFire', yC + 0.6, true);
    solid(c, y - 1, y + H);
    wkLog('chimneys');
  };
  /* the casting hall on a street lot u0..u1 by 0..D: a portico of columns on a low podium, a pediment over it, behind
     the columns a sooty brick front with the furnace arch glowing in it; lit hall windows down the sides */
  const wkCasting = (pt, u0, u1, D, yF) => {
    const pv = 3.6,
      a0 = u0 + 0.4,
      a1 = u1 - 0.4,
      wd = a1 - a0,
      um = (u0 + u1) / 2,
      yP = yF + 0.6,
      yE = yF + 12.5;
    solid(box('marble', pt, a0 - 0.4, a1 + 0.4, -0.3, pv, yF - 0.6, yP, 'travRoof'), yF - 0.6, yP);
    wall('wkSoot', pt(a0, pv), pt(a1, pv), yF, yE, yF);
    wall('wkHallL', pt(a1, pv), pt(a1, D), yF, yE, yF);
    wall('wkHallL', pt(a0, D), pt(a0, pv), yF, yE, yF);
    wall('wkBrick', pt(a1, D), pt(a0, D), yF, yE, yF);
    const nc = Math.max(4, Math.round(wd / 3.4));
    for (let k = 0; k < nc; k++) column(pt, a0 + 0.55 + ((wd - 1.1) * k) / (nc - 1), 0.6, yP, yE - 0.9, 0.42);
    box('marble', pt, a0 - 0.2, a1 + 0.2, 0, pv + 0.2, yE - 0.9, yE, null);
    flat('travRoof', [pt(a0, 0), pt(a1, 0), pt(a1, pv), pt(a0, pv)], yE - 0.9);
    pediment(pt, a0 - 0.2, a1 + 0.2, 0, D, yE, Math.min(4.2, wd * 0.17), 'coppi', { group: false });
    neonQuad('neonP', pt(a0 - 0.2, -0.04), pt(a1 + 0.2, -0.04), yE - 0.62, yE - 0.52);
    // the furnace arch
    const aw = Math.min(6, wd * 0.45),
      ar = aw / 2,
      ya = yF + 5,
      vF = pv - 0.06,
      kf = bk('W:wkFire'),
      C = P3(pt(um, vF), ya);
    quad(
      'W:wkFire',
      P3(pt(um - ar, vF), yF),
      P3(pt(um + ar, vF), yF),
      P3(pt(um + ar, vF), ya),
      P3(pt(um - ar, vF), ya),
      Z2,
      Z2,
      Z2,
      Z2
    );
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI,
        b2 = ((k + 1) / 10) * Math.PI;
      tri3(
        kf,
        C,
        P3(pt(um - ar * Math.cos(a), vF), ya + ar * Math.sin(a)),
        P3(pt(um - ar * Math.cos(b2), vF), ya + ar * Math.sin(b2)),
        Z2,
        Z2,
        Z2
      );
      quad(
        'W:marble',
        P3(pt(um - (ar + 0.7) * Math.cos(a), vF - 0.08), ya + (ar + 0.7) * Math.sin(a)),
        P3(pt(um - (ar + 0.7) * Math.cos(b2), vF - 0.08), ya + (ar + 0.7) * Math.sin(b2)),
        P3(pt(um - ar * Math.cos(b2), vF - 0.08), ya + ar * Math.sin(b2)),
        P3(pt(um - ar * Math.cos(a), vF - 0.08), ya + ar * Math.sin(a)),
        Z2,
        Z2,
        Z2,
        Z2
      );
    }
    solid([pt(a0, pv), pt(a1, pv), pt(a1, D), pt(a0, D)], yF - 0.5, yE);
    wkLog('casting');
  };
  /* One works lot on the street (frontLots, o.rome === 'works'). pt(u, v): u along the street, v into the block. A
     row of vaulted halls end-on to the street (most lots), a granary, or in the workshop band once a block the casting
     hall. Every lot is a level platform at street height, its brick showing where the ground falls away. */
  const worksLot = (pt, u0, u1, at, trim0, trim1, open0, open1, D, yF, y0, o) => {
    const band = at.w.band,
      hi = band === 1,
      W = o.wk,
      len = u1 - u0,
      F0 = pt(u0, 0),
      F1 = pt(u1, 0),
      K0 = pt(u0, D),
      K1 = pt(u1, D),
      sd = F0[0] * 0.173 + F0[1] * 0.311,
      hk = hash2(sd * 3.1, 5.7),
      hk2 = hash2(sd * 7.7, 2.3);
    {
      const base = [F0, F1, K1, K0];
      for (let j = 0; j < 4; j++) wall(yF - y0 > 4.6 ? 'wkBrick' : 'plinth', base[j], base[(j + 1) % 4], y0, yF, yF);
      solid(base, y0, yF - 0.05);
    }
    W.lots++;
    if (hi && !W.cast && len >= 15 && D >= 15 && (hk < 0.45 || W.lots >= 4)) {
      W.cast = 1;
      wkCasting(pt, u0, u1, D, yF);
      if (D >= 12) W.chimSpot = [pt, (u0 + u1) / 2, D - 2.4, yF];
      return;
    }
    if (len >= 9 && D >= 9 && hk2 < (hi ? 0.16 : 0.24)) {
      wkGranary(pt, u0, u1, 0, D, yF, hi ? at.floors : 2, [open0, open1], hi && hk < 0.35);
      return;
    }
    const nb = Math.max(1, Math.round(len / (hi ? 13.5 : 10))),
      w = len / nb,
      yE = yF + (hi ? 10.8 + 0.5 * (at.floors - 3) : at.floors <= 1 ? 4.4 : 6.2),
      rise = Math.min(w * 0.5, hi ? 7.2 : 5) * (hi ? 0.95 : 0.9);
    for (let k = 0; k < nb; k++) {
      const hf = hash2(sd * 1.3 + k * 7.1, 3.9);
      wkHall(pt, u0 + k * w, u0 + (k + 1) * w, 0, D, yF, yE, rise, hi, {
        sideL: k === 0,
        sideR: k === nb - 1,
        fan: hi ? (hf < 0.85 ? 'wkFanL' : 'wkFanD') : hf < 0.4 ? 'wkFanD' : 'wkFanO',
        num: W.n++,
        pipes: hi ? 2 : 1
      });
    }
    solid([F0, F1, K1, K0], yF - 0.5, yE + rise * 0.8);
    if (hi && !W.chimSpot && D >= 12 && w >= 5) W.chimSpot = [pt, u0 + 2.4, D - 2.4, yF];
  };
  /* a corner house of the works (frontLots' sharp prow and wide hinge corners): a granary-like block of brick with
     slit windows, a stone coping and a flat roof; on a prow corner a round brick tower under a copper cone at the
     nose, on a hinge corner a squat brick drum */
  const worksCorner = (poly, nFront, at, drum, big, sg) => {
    let cx = 0,
      cy = 0,
      lo = Infinity;
    for (const q of poly) {
      cx += q[0] / poly.length;
      cy += q[1] / poly.length;
      lo = Math.min(lo, hAt(q[0], q[1]));
    }
    const hi = at.w.band === 1,
      yf = Math.max(hAt(cx, cy), SHORE),
      yb0 = Math.min(yf, lo) - 1.5,
      fl = hi ? clamp(at.floors, 3, 5) : 2,
      yT = yf + 4.2 + (fl - 1) * 3.6,
      m = poly.length;
    let best = 0,
      bl = 0;
    for (let j = 0; j < m; j++) {
      const P = poly[j],
        Q = poly[(j + 1) % m],
        len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      if (len < 0.3) continue;
      wall('plinth', P, Q, yb0, yf, yf);
      wall(j < nFront ? 'wkGran' : 'wkBrick', P, Q, yf, yT, yf);
      if (j < nFront) {
        const tx = (Q[0] - P[0]) / len,
          ty = (Q[1] - P[1]) / len,
          nO = [ty * sg, -tx * sg],
          C0 = [P[0] + nO[0] * 0.4, P[1] + nO[1] * 0.4],
          C1 = [Q[0] + nO[0] * 0.4, Q[1] + nO[1] * 0.4];
        wall('marble', C0, C1, yT - 0.35, yT, 0);
        flat('travRoof', [P, Q, C1, C0], yT);
        if (len > bl) {
          bl = len;
          best = j;
        }
      }
    }
    {
      const P = poly[best],
        Q = poly[(best + 1) % m],
        len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      door(P, Q, [((Q[1] - P[1]) / len) * sg, (-(Q[0] - P[0]) / len) * sg], yf, 3.0, 3.6, 'wkDoor', 0);
    }
    flatUV('bitumen', poly, yT);
    solid(poly, yb0, yT);
    const I = (u, v) => [u, v],
      R = drum.r,
      C = (r, y) => ring(I, drum.x, drum.y, r, 14, y),
      yD = yT + (big ? 4.5 : 1.8);
    loft([C(R, yb0), C(R, yD)], 'wkBrick', 'wkIron', yb0);
    loft([C(R + 0.3, yD), C(R + 0.3, yD + 0.45)], 'marble', 'travRoof', yD, true);
    if (big) loft([C(R + 0.35, yD + 0.45), C(0.1, yD + 0.45 + R * 0.9)], 'vVerd', 'vVerd', yD + 0.45, true);
    wkLog('corners');
  };
  /* a works yard wall along the street from P to Q where no lot reaches the line: brick with a stone coping and
     piers, following the ground in short runs; across a short gap (a passage into the yard) an iron gate instead */
  const worksStreetWall = (P, Q, nIn, mid) => {
    const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    if (L < 0.8) return;
    const gate = mid && L > 3 && L < 7.5,
      n = Math.max(1, Math.round(L / 6)),
      at = k => [P[0] + ((Q[0] - P[0]) * k) / n, P[1] + ((Q[1] - P[1]) * k) / n],
      I = (u, v) => [u, v];
    for (let k = 0; k < n; k++) {
      const A = at(k),
        B2 = at(k + 1),
        A2 = [A[0] + nIn[0] * 0.4, A[1] + nIn[1] * 0.4],
        B3 = [B2[0] + nIn[0] * 0.4, B2[1] + nIn[1] * 0.4],
        ha = hAt(A[0], A[1]),
        hb = hAt(B2[0], B2[1]),
        yb = Math.max(ha, hb, SHORE),
        ylo = Math.min(ha, hb, yb) - 1.2,
        yt = yb + 3.2;
      wall('plinth', A, B2, ylo, yb, yb);
      if (gate) {
        const M2 = [(A[0] + A2[0]) / 2, (A[1] + A2[1]) / 2],
          N2 = [(B2[0] + B3[0]) / 2, (B2[1] + B3[1]) / 2];
        wall('wkGate', M2, N2, yb, yt - 0.2, yb);
        solid([A, B2, B3, A2], ylo, yt - 0.2);
      } else {
        wall('wkBrick', A, B2, yb, yt, yb);
        wall('wkBrick', B3, A2, ylo, yt, yb);
        wall('marble', A, B2, yt, yt + 0.2, 0);
        wall('marble', B3, A2, yt, yt + 0.2, 0);
        flat('travRoof', [A, B2, B3, A2], yt + 0.2);
        solid([A, B2, B3, A2], ylo, yt + 0.2);
      }
      // a pier at the start of every run (and at the end of the last)
      for (const E of k === n - 1 ? [A, B2] : [A]) {
        const cx = E[0] + nIn[0] * 0.2,
          cy = E[1] + nIn[1] * 0.2,
          y = Math.max(hAt(E[0], E[1]), SHORE);
        box('wkBrick', I, cx - 0.4, cx + 0.4, cy - 0.4, cy + 0.4, y - 1.2, y + 3.6, null);
        box('marble', I, cx - 0.48, cx + 0.48, cy - 0.48, cy + 0.48, y + 3.6, y + 3.85, 'travRoof');
      }
    }
    wkLog(gate ? 'gates' : 'yardWalls');
  };
  /* A sharp street corner of a Works block (Nicolas, 12 Dec 2026): no corner house but a yard wall with a gate. The
     wall follows both streets from the corner out to P1 and P2 (where the prow house would have ended) and closes the
     nose with a short cut-off wall C1 to C2; the gate stands in the cut-off where it is long enough, else in the longer
     street wall. A square gate: two brick piers with stone caps, a brick lintel with a stone keystone, two bronze leaves
     with iron straps. The point outside is paved, the little yard inside paved where level. Dark (light rule 1/3/1). */
  const wkGate = (A, B, nIn, w) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
      tx = (B[0] - A[0]) / L,
      ty = (B[1] - A[1]) / L,
      m = (L - w) / 2,
      G0 = [A[0] + tx * m, A[1] + ty * m],
      G1 = [B[0] - tx * m, B[1] - ty * m];
    if (m > 0.8) {
      worksStreetWall(A, [G0[0] - tx * 0.45, G0[1] - ty * 0.45], nIn, false);
      worksStreetWall([G1[0] + tx * 0.45, G1[1] + ty * 0.45], B, nIn, false);
    }
    const c = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
      g = (u, v) => [c[0] + tx * u + nIn[0] * v, c[1] + ty * u + nIn[1] * v],
      y = Math.max(hAt(G0[0], G0[1]), hAt(G1[0], G1[1]), SHORE),
      h = 3.4,
      hw = w / 2;
    for (const e of [-1, 1]) {
      const u0 = e * hw,
        u1 = e * (hw + 0.9);
      box('wkBrick', g, Math.min(u0, u1), Math.max(u0, u1), -0.25, 0.65, y - 1.2, y + h + 1.3, null);
      box(
        'marble',
        g,
        Math.min(u0, u1) - 0.08,
        Math.max(u0, u1) + 0.08,
        -0.33,
        0.73,
        y + h + 1.3,
        y + h + 1.55,
        'travRoof'
      );
      solid([g(u0, -0.25), g(u1, -0.25), g(u1, 0.65), g(u0, 0.65)], y - 1.2, y + h + 1.55);
    }
    // the lintel: brick over the opening, a stone keystone in the middle
    box('wkBrick', g, -hw, hw, -0.15, 0.55, y + h, y + h + 0.95, null);
    box('marble', g, -0.3, 0.3, -0.2, 0.6, y + h - 0.05, y + h + 0.95, 'travRoof');
    box('marble', g, -hw - 0.05, hw + 0.05, -0.22, 0.62, y + h + 0.95, y + h + 1.1, 'travRoof');
    solid([g(-hw, -0.15), g(hw, -0.15), g(hw, 0.55), g(-hw, 0.55)], y + h, y + h + 1.1);
    // the bronze leaves, shut, with iron straps and a dark seam
    box('bronzeP', g, -hw, hw, 0.12, 0.22, y, y + h, 'bronzeR');
    box('loggiaDark', g, -0.03, 0.03, 0.08, 0.12, y, y + h);
    for (const yy of [y + 0.5, y + h * 0.5, y + h - 0.5])
      box('wkIron', g, -hw + 0.1, hw - 0.1, 0.06, 0.12, yy - 0.07, yy + 0.07);
    for (const d of [-0.3, 0.3]) box('wkIron', g, d - 0.08, d + 0.08, 0.04, 0.12, y + 1.45, y + 1.65);
    solid([g(-hw, 0.12), g(hw, 0.12), g(hw, 0.22), g(-hw, 0.22)], y, y + h);
    wkLog('cornerGates');
  };
  const worksCornerYard = (V, C1, C2, P1, P2, ep, en, bis, poly) => {
    const chord = Math.hypot(C2[0] - C1[0], C2[1] - C1[1]),
      la = Math.hypot(C1[0] - P1[0], C1[1] - P1[1]),
      lb = Math.hypot(P2[0] - C2[0], P2[1] - C2[1]),
      gw = clamp(chord - 2.6, 2.6, 3.6);
    if (chord >= 2.6 + 2.6) {
      worksStreetWall(P1, C1, ep.nIn, false);
      worksStreetWall(C2, P2, en.nIn, false);
      wkGate(C1, C2, bis, gw);
    } else {
      worksStreetWall(C1, C2, bis, false);
      if (la >= lb) {
        wkGate(P1, C1, ep.nIn, Math.min(3.6, la - 2.6));
        worksStreetWall(C2, P2, en.nIn, false);
      } else {
        worksStreetWall(P1, C1, ep.nIn, false);
        wkGate(C2, P2, en.nIn, Math.min(3.6, lb - 2.6));
      }
    }
    // the point outside the gate, paved; the little yard inside, paved where it is level
    const tip = [V, C1, C2],
      yt = Math.max(hAt(C1[0], C1[1]), hAt(C2[0], C2[1]), SHORE) + 0.06;
    flat('travRoof', tip, yt);
    const hs = poly.map(q => hAt(q[0], q[1]));
    if (GROUND_OVR === null && Math.max(...hs) - Math.min(...hs) < 0.8)
      flatUV('wkYard', poly, Math.max(...hs, SHORE) + 0.06);
    wkLog('cornerYards');
  };
  /* The yard: the court left behind the street lots. Paved where it is level; then, in a frame along its longest
     side, one thing after another is fitted into free rectangles: the stable-hall hook's offer, a row of vaulted
     halls (big yards), chimneys, kilns in rows, the pipe bridge, rows of automata (workshops); stacks of crates
     (warehouses). */
  const worksYard = (b, pole, o) => {
    const band = o.wk.band,
      hi = band === 1,
      F = polyField(b.outer),
      openAt = q => M.open[clamp((q[1] / ZC) | 0, 0, ZN - 1) * ZN + clamp((q[0] / ZC) | 0, 0, ZN - 1)];
    for (const raw of fieldLoops(F, o.depth + 0.6, 60)) {
      const loop = simplifyClosed(raw, 0.9),
        m = loop.length;
      if (m < 3) continue;
      const area = Math.abs(polyArea(loop));
      if (area < 80) continue;
      let cx = 0,
        cy = 0,
        lo = Infinity,
        hiH = -Infinity;
      for (const q of loop) {
        const h = hAt(q[0], q[1]);
        lo = Math.min(lo, h);
        hiH = Math.max(hiH, h);
        cx += q[0] / m;
        cy += q[1] / m;
      }
      const level = GROUND_OVR === null && hiH - lo < 1.2 && lo > SHORE + 0.4,
        yY = hiH + 0.06,
        gy = q => (level ? yY : Math.max(hAt(q[0], q[1]), SHORE));
      if (level) {
        const tris = THREE.ShapeUtils.triangulateShape(
          loop.map(q => new THREE.Vector2(q[0], q[1])),
          []
        );
        for (const t of tris) flatUV('wkYard', [loop[t[0]], loop[t[1]], loop[t[2]]], yY);
      }
      wkLog('yards');
      const ang = longestEdgeAngle(loop),
        G = frame(cx, cy, ang),
        ca = Math.cos(ang),
        sa = Math.sin(ang),
        toUV = q => [(q[0] - cx) * ca + (q[1] - cy) * sa, -(q[0] - cx) * sa + (q[1] - cy) * ca];
      let umin = Infinity,
        umax = -Infinity,
        vmin = Infinity,
        vmax = -Infinity;
      for (const q of loop) {
        const [u, v] = toUV(q);
        umin = Math.min(umin, u);
        umax = Math.max(umax, u);
        vmin = Math.min(vmin, v);
        vmax = Math.max(vmax, v);
      }
      const taken = [],
        okPt = (u, v, mg) => {
          const q = G(u, v);
          return (
            pointInPoly(q[0], q[1], loop) &&
            distToPoly(q[0], q[1], loop) >= mg &&
            openAt(q) &&
            !keptOff(q[0], q[1]) &&
            !b.holes.some(h => pointInPoly(q[0], q[1], h))
          );
        },
        fits = (u0, u1, v0, v1, mg) => {
          if (taken.some(r => u0 < r[1] + 1.5 && u1 > r[0] - 1.5 && v0 < r[3] + 1.5 && v1 > r[2] - 1.5)) return false;
          const nu = Math.max(1, Math.ceil((u1 - u0) / 3)),
            nv = Math.max(1, Math.ceil((v1 - v0) / 3));
          for (let i = 0; i <= nu; i++)
            for (let j = 0; j <= nv; j++)
              if (!okPt(u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv, mg)) return false;
          return true;
        },
        claim = (wu, wv, mg) => {
          for (let v = vmin; v + wv <= vmax; v += 2.5)
            for (let u = umin; u + wu <= umax; u += 2.5)
              if (fits(u, u + wu, v, v + wv, mg)) {
                const r = [u, u + wu, v, v + wv];
                taken.push(r);
                return r;
              }
          return null;
        },
        hs = hash2(cx * 0.37, cy * 0.91);
      // the automata stable hall (item 35), if its builder is loaded: offered one rectangle in about one yard in three
      if (worksHooks.stableHall && hs < 0.34 && area > 900) {
        const r = claim(33, 13, 1.5); // the hall is about 31 by 11 m
        if (r && !worksHooks.stableHall(G, r[0], r[1], r[2], r[3], gy(G((r[0] + r[1]) / 2, (r[2] + r[3]) / 2)), band))
          taken.pop();
      }
      // bays where the cargo haulers lower and lift their containers (12-craft-spots.js), in a flat yard with room
      if (level && area > 700) yardBays(G, claim, yY, cx * 0.13 + cy * 0.07);
      // a row of vaulted halls standing free in a big yard (one, two in the biggest)
      const bw = hi ? 13.5 : 10,
        hd = hi ? 26 : 20;
      for (let row = 0; row < (area > 7000 ? 2 : area > 1500 ? 1 : 0); row++)
        for (const nb of [4, 3, 2, 1]) {
          const r = claim(nb * bw, hd, 1.2);
          if (!r) continue;
          const cs = [G(r[0], r[2]), G(r[1], r[2]), G(r[1], r[3]), G(r[0], r[3])],
            hc = cs.map(q => hAt(q[0], q[1])),
            yH = level ? yY : Math.max(...hc, SHORE),
            yE = yH + (hi ? 10.8 + 0.5 * (o.wk.fl - 3) : o.wk.fl <= 1 ? 4.4 : 6.2),
            rise = bw * 0.5 * (hi ? 0.95 : 0.9);
          for (let j = 0; j < 4; j++) wall('plinth', cs[j], cs[(j + 1) % 4], Math.min(...hc) - 1, yH, yH);
          for (let k = 0; k < nb; k++) {
            const hf = hash2(r[0] * 1.3 + k * 7.1, r[2] + 3.9);
            wkHall(G, r[0] + k * bw, r[0] + (k + 1) * bw, r[2], r[3], yH, yE, rise, hi, {
              sideL: k === 0,
              sideR: k === nb - 1,
              fan: hi ? (hf < 0.85 ? 'wkFanL' : 'wkFanD') : hf < 0.4 ? 'wkFanD' : 'wkFanO',
              num: o.wk.n++,
              pipes: hi ? 2 : 1
            });
          }
          solid(cs, Math.min(...hc) - 1, yE + rise * 0.8);
          break;
        }
      if (!hi) {
        // the warehouse yard: stacks of crates, a hand cart's worth here and there
        for (let k = 0; k < (area > 600 ? 3 : 1); k++) {
          const r = claim(4.2, 3, 0.8);
          if (!r) break;
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 2; j++) {
              const u = r[0] + 0.3 + i * 1.3,
                v = r[2] + 0.3 + j * 1.3,
                q = G(u + 0.6, v + 0.6),
                y = gy(q),
                tall = hash2(u * 3.1 + k, v * 1.7) < 0.5 ? 2 : 1;
              for (let s = 0; s < tall; s++)
                box('wkCrate', G, u, u + 1.15, v, v + 1.15, y + s * 1.15, y + (s + 1) * 1.15, 'wkCrate');
              solid([G(u, v), G(u + 1.15, v), G(u + 1.15, v + 1.15), G(u, v + 1.15)], y - 0.5, y + tall * 1.15);
            }
          wkLog('crates');
        }
        continue;
      }
      // the workshop yard: chimneys, kilns in rows, the pipe bridge, automata in rows
      const chims = [];
      for (let k = 0; k < (area > 2500 ? 2 : 1); k++) {
        const r = claim(4, 4, 1);
        if (!r) break;
        const u = r[0] + 2,
          v = r[2] + 2,
          y = gy(G(u, v)),
          H = 33 + 4 * hash2(u * 1.7 + cx, v * 2.3 + cy);
        wkChimney(G, u, v, y, H);
        chims.push([u, v, y]);
        o.wk.chim++;
      }
      const kilns = [];
      for (let c = 0; c < 2; c++) {
        let done = false;
        for (const n of [4, 3, 2, 1]) {
          const r = claim(n * 8, 8, 1);
          if (!r) continue;
          for (let k = 0; k < n; k++) {
            const u = r[0] + 4 + k * 8,
              v = r[2] + 4,
              y = gy(G(u, v)),
              hk = hash2(u * 2.9 + cy, v * 1.1 + cx);
            wkKiln(G, u, v, y, 2.9 + 0.5 * hk, hk);
            kilns.push([u, v, y]);
          }
          done = true;
          break;
        }
        if (!done) break;
      }
      // the pipe bridge: from the first chimney to the nearest kiln, two pipes and a cable on trestles at 7.5 m
      if (chims.length && kilns.length) {
        const [cu, cv, cy0] = chims[0];
        let best = null,
          bd = Infinity;
        for (const kq of kilns) {
          const d = Math.hypot(kq[0] - cu, kq[1] - cv);
          if (d < bd) {
            bd = d;
            best = kq;
          }
        }
        if (bd > 6 && bd < 40) {
          const [ku, kv, ky] = best,
            du = (ku - cu) / bd,
            dv = (kv - cv) / bd,
            yb = Math.max(cy0, ky) + 7.5,
            a = [cu + du * 1.9, cv + dv * 1.9],
            e = [ku - du * 2.2, kv - dv * 2.2],
            span = Math.hypot(e[0] - a[0], e[1] - a[1]);
          for (const [j, rr] of [
            [-0.35, 0.28],
            [0.35, 0.2]
          ]) {
            const A = P3(G(a[0] - dv * j, a[1] + du * j), yb),
              B2 = P3(G(e[0] - dv * j, e[1] + du * j), yb);
            wkTube('wkPipe', A, B2, rr, 6);
            wkTube('wkPipe', B2, P3(G(e[0] - dv * j, e[1] + du * j), ky + 2), rr, 6);
          }
          wkTube('wkIron', P3(G(a[0], a[1]), yb + 0.7), P3(G(e[0], e[1]), yb + 0.7), 0.04, 3);
          const nt = Math.max(1, Math.round(span / 9));
          for (let k = 1; k < nt; k++) {
            const tu = a[0] + ((e[0] - a[0]) * k) / nt,
              tv = a[1] + ((e[1] - a[1]) * k) / nt,
              ty = gy(G(tu, tv));
            for (const j of [-0.6, 0.6])
              box(
                'wkIron',
                G,
                tu - dv * j - 0.1,
                tu - dv * j + 0.1,
                tv + du * j - 0.1,
                tv + du * j + 0.1,
                ty,
                yb - 0.3,
                null
              );
            box('wkIron', G, tu - 0.75, tu + 0.75, tv - 0.75, tv + 0.75, yb - 0.35, yb - 0.25, null);
          }
          wkLog('pipeBridges');
        }
      }
      // rows of automata, standing still facing the yard's front, worn bronze with seams of light
      // (each figure is about 6,400 triangles, instanced: one group of eight in about half the yards, a second in the
      // largest)
      for (let g = 0; g < (hs > 0.5 ? 0 : area > 4000 ? 2 : 1); g++) {
        let done = false;
        for (const nu of [4, 3]) {
          const nv = 2,
            r = claim(nu * 1.6 + 0.6, nv * 2.4 + 0.6, 1);
          if (!r) continue;
          for (let i = 0; i < nu; i++)
            for (let j = 0; j < nv; j++) {
              const u = r[0] + 1.1 + i * 1.6,
                v = r[2] + 1.5 + j * 2.4;
              statue(G, u, v, gy(G(u, v)), 0.46, 'wkAuto');
            }
          wkLog('automata', nu * nv);
          done = true;
          break;
        }
        if (!done) break;
      }
    }
  };
  // a block of the Works shade (called from romeBlock)
  const worksBlock = (b, yF, y0, pole, lotDepth) => {
    const band = worksBand(b.floors),
      hi = band === 1,
      o = {
        depth: lotDepth(hi ? 16 : 18),
        well: 0,
        lotW: (hi ? 14 : 11) + 5 * b.seed,
        FH: 3.6,
        GF: 4.2,
        step: 3.5,
        rome: 'works',
        romeBase: 2,
        gaps: pole.r > 30,
        avoid: b.holes,
        wk: {
          band,
          fl: hi ? clamp(b.floors, 3, 5) : clamp(b.floors, 1, 2),
          n: (b.seed * 12) | 0,
          lots: 0,
          cast: 0,
          chim: 0
        }
      };
    wkLog('blocks');
    if (pole.r >= 7 && frontLots({ outer: b.outer, holes: [], floors: b.floors, seed: b.seed }, yF, y0, o)) {
      worksYard(b, pole, o);
      // a workshop block whose yard held no chimney (or that has no yard) still gets one, rising out of the back of
      // its casting hall or of a hall
      const cs = o.wk.chimSpot;
      if (hi && !o.wk.chim && cs) wkChimney(cs[0], cs[1], cs[2], cs[3], 31 + 4 * hash2(b.seed * 17, 3.3));
      return;
    }
    addSolid(b.outer, b.holes, y0, yF + (hi ? 12 : 5), 'wkBrick', 'bitumen', yF);
    wkLog('plain');
  };
