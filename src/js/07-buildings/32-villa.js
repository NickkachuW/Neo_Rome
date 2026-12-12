  /* ================= The villa quarter =================
     The Villas shade in three bands of height, each with its own buildings (docs/VILLAS.md):
       low (1-2 floors)   walled estates: the atrium house with a lit glass roof-light, the peristyle garden villa
                          behind a street wall, the small domus on narrow lots; on wide lots a walled side garden
       medium (3-4)       the portico villa between two lantern towers, and small palazzi
       high (5-7)         the garden-house palazzo: shop arcade, a glazed loggia floor behind columns, one cornice
                          line, a hanging garden on the roof
     and rarely, on low and medium lots, a glass pavilion standing on an old podium inside a broken shell.
     The quarter is the quiet one: no signs, washing or tanks; thin red-orange light lines, glass lit from inside.
     Every lot is a level platform at street height (its walls show as arches where the ground falls away), the ground
     under its gardens cut away (vDig), so gardens sit right on any slope. Lots come through frontLots like the
     insulae (o.rome === 'villa'), which also gives them the prow and hinge corner houses. */
  const VFIN = ['Pomp', 'Marb', 'Bas', 'Och'],
    VFIN_FAM = [
      ['Pomp', 'Pomp', 'Och', 'Marb'],
      ['Marb', 'Marb', 'Bas', 'Pomp'],
      ['Och', 'Pomp', 'Och', 'Marb'],
      ['Bas', 'Marb', 'Pomp', 'Bas']
    ];
  const villaBand = F => (F <= 2 ? 0 : F <= 4 ? 1 : 2);
  const villaAttr = (h, corner, h2, h3, F, seed, o, pos) => {
    const band = villaBand(F),
      fam = pos && hash2(h * 411, seed + 53) >= 0.25,
      fin = fam ? pick(VFIN_FAM[vband(pos[0], pos[1], 120, 7, 4)], h2) : pick(VFIN, h2),
      h4 = hash2(h * 313, seed + 17),
      stone = pick(['travR', 'ochreR', 'travR', 'terraR'], h2);
    // the high band keeps one cornice line where the paint is even: every lot has the floors painted under it
    const floors =
      band === 0
        ? clamp(F + (h3 > 0.8 ? 1 : 0) - (h3 < 0.2 ? 1 : 0), 1, 2)
        : band === 1
          ? clamp(F + (h3 > 0.85 ? 1 : 0) - (h3 < 0.15 ? 1 : 0), 3, 4)
          : F;
    return {
      floors,
      jit: 0,
      base: floors,
      door: 'arcDoor',
      wall: band === 0 ? 'v' + fin + 'U' : h4 < 0.6 ? stone : 'v' + fin + 'U',
      ground:
        band === 0
          ? 'v' + fin + 'G'
          : pick(['arcR1', 'arcR2', 'arcR3', 'arcR3', 'arcR1', 'tabG'], hash2(h3 * 19.7, seed + 47)),
      party: band === 0 ? 'v' + fin + 'W' : 'myth' + ((hash2(h2 * 13, seed) * WALLART.MYTHS) | 0),
      tier: stone,
      top: stone,
      neon: null,
      band: h3 < 0.5 ? (lightK('neon') ? 'neonP' : 'megaLamp') : null, // the light rule: no neon in the Villas
      v: { band, fin }
    };
  };
  // the ground cut away under a garden or court, so its level floor shows on a slope (the terrain's dig mask)
  const vDig = poly => {
    if (!W3.exCtx || GROUND_OVR !== null) return;
    const x = W3.exCtx,
      k = W3.exK;
    x.beginPath();
    x.moveTo(poly[0][0] * k, poly[0][1] * k);
    for (const q of poly.slice(1)) x.lineTo(q[0] * k, q[1] * k);
    x.closePath();
    x.fill();
    W3.exTex.needsUpdate = true;
  };
  const vRect = (pt, a0, a1, v0, v1) => [pt(a0, v0), pt(a1, v0), pt(a1, v1), pt(a0, v1)];
  const vCypress = (pt, u, v, y, s) => {
    const R = (r, yy) => ring(pt, u, v, r * s, 7, y + yy * s);
    loft([R(0.8, 1.1), R(0.95, 3.2), R(0.6, 6.2), R(0.05, 8.4)], 'hedge', 'hedgeTop', y + 1.1 * s, true);
    box('bronzeP', pt, u - 0.13, u + 0.13, v - 0.13, v + 0.13, y, y + 1.1 * s, null);
  };
  // a clipped round tree (a bay or a citrus)
  const vTree = (pt, u, v, y, s) => {
    const R = (r, yy) => ring(pt, u, v, r * s, 8, y + yy * s);
    loft([R(0.5, 1.9), R(1.5, 2.5), R(1.75, 3.4), R(1.3, 4.3), R(0.1, 4.9)], 'hedge', 'hedgeTop', y + 1.9 * s, true);
    box('bronzeP', pt, u - 0.14, u + 0.14, v - 0.14, v + 0.14, y, y + 2 * s, null);
  };
  const vFountain = (pt, u, v, y, r) => {
    loft([ring(pt, u, v, r, 16, y), ring(pt, u, v, r, 16, y + 0.6)], 'marble', 'travRoof', y, true);
    flat(
      'waterR',
      ring(pt, u, v, r - 0.22, 16, 0).map(q => [q[0], q[2]]),
      y + 0.62
    );
    box('marble', pt, u - 0.3, u + 0.3, v - 0.3, v + 0.3, y + 0.45, y + 1.7, 'travRoof');
    box('bronzeP', pt, u - 0.2, u + 0.2, v - 0.2, v + 0.2, y + 1.7, y + 2.6, 'bronzeR');
    solid(
      ring(pt, u, v, r, 8, 0).map(q => [q[0], q[2]]),
      y - 1,
      y + 0.6
    );
  };
  // a pergola: bronze posts and beams, a vine up two sides
  const vPergola = (pt, a0, a1, v0, v1, y) => {
    if (a1 - a0 < 2 || v1 - v0 < 1.6) return;
    for (const [u, v] of [
      [a0, v0],
      [a1, v0],
      [a0, v1],
      [a1, v1]
    ])
      box('bronzeP', pt, u - 0.09, u + 0.09, v - 0.09, v + 0.09, y, y + 2.6, null);
    const n = Math.max(2, Math.round((a1 - a0) / 0.9));
    for (let k = 0; k <= n; k++) {
      const u = a0 + ((a1 - a0) * k) / n;
      box('bronzeP', pt, u - 0.05, u + 0.05, v0 - 0.25, v1 + 0.25, y + 2.6, y + 2.72, 'bronzeR');
    }
    wall('vine', pt(a0, v1), pt(a1, v1), y + 0.2, y + 2.6, y + 0.2);
    wall('vine', pt(a0, v0), pt(a0, v1), y + 0.2, y + 2.6, y + 0.2);
  };
  // a garden wall with a stone coping, and what it stops
  const vWall = (pt, key, a0, a1, v0, v1, yb, yt) => {
    if (a1 - a0 < 0.2 || v1 - v0 < 0.2) return;
    const c = box(key, pt, a0, a1, v0, v1, yb, yt, null);
    box('marble', pt, a0 - 0.06, a1 + 0.06, v0 - 0.06, v1 + 0.06, yt, yt + 0.18, 'travRoof');
    solid(c, yb - 1, yt + 0.18);
  };
  // a sloping quad of roof between a low edge e0..e1 and a high edge h0..h1 (UVs in metres from the low edge)
  const vSlope = (key, e0, e1, h1, h0) => {
    slopeTri(key, e0, e1, e0, e1, h1);
    slopeTri(key, e0, e1, e0, h1, h0);
  };
  /* The hanging garden on a palazzo roof: cotto behind a parapet, a lawn with a hedge and a row of small cypresses
     toward the street, and behind them a round pavilion (wide roofs), a glasshouse or a pergola, lemons in pots. */
  const vRoofGarden = (pt, a0, a1, v0, v1, y, sd) => {
    const W = a1 - a0,
      Dd = v1 - v0,
      hg = hash2(sd * 2.9, 8.3);
    flatUV('cotto', vRect(pt, a0, a1, v0, v1), y);
    if (W < 5 || Dd < 5) return;
    parapet(pt, a0, a1, v0, v1, y);
    if (W < 7 || Dd < 8) {
      for (let u = a0 + 1.2; u < a1 - 1; u += 2.1) rfPut(RO.pot, pt, u, v0 + 0.9, y, 1, 1, 1, null);
      return;
    }
    const l0 = a0 + 1,
      l1 = a1 - 1,
      lv0 = v0 + 1.3,
      lv1 = v0 + 1.3 + Math.min(4.5, Dd * 0.32);
    flatUV('garden', vRect(pt, l0, l1, lv0, lv1), y + 0.1);
    box('hedge', pt, l0, l1, lv0 - 0.5, lv0, y, y + 0.8, 'hedgeTop');
    const nc = Math.max(1, Math.round((l1 - l0 - 2) / 4.4));
    for (let k = 0; k <= nc; k++)
      if (hash2(k * 1.7 + sd, hg * 9) < 0.75) vCypress(pt, l0 + 1 + ((l1 - l0 - 2) * k) / nc, lv0 + 1.4, y + 0.1, 0.6);
    const b0 = lv1 + 1,
      b1 = v1 - 1.2,
      um = (a0 + a1) / 2;
    if (b1 - b0 < 3.4) return;
    if (W > 12 && b1 - b0 > 7 && hg < 0.36) {
      tholos(pt, um, (b0 + b1) / 2, 2.1, y, false, 'vVerd');
      for (const u of [um - 5, um + 5]) if (u > a0 + 1.5 && u < a1 - 1.5) vTree(pt, u, (b0 + b1) / 2, y, 0.75);
    } else if (hg < 0.7) {
      // a glasshouse: lit glazing under a glass gable
      const g0 = hg < 0.5 ? a0 + 1.4 : Math.max(a0 + 1.4, a1 - 1.4 - Math.min(8.4, W - 4)),
        g1 = Math.min(a1 - 1.4, g0 + Math.min(8.4, W - 4)),
        w0 = b0,
        w1 = Math.min(b1, b0 + 4.2),
        yE = y + 2.6,
        wm = (w0 + w1) / 2,
        yR = yE + 1.1;
      box('vGlassW', pt, g0, g1, w0, w1, y, yE, null);
      vSlope('vGlassRoof', P3(pt(g0, w0), yE), P3(pt(g1, w0), yE), P3(pt(g1, wm), yR), P3(pt(g0, wm), yR));
      vSlope('vGlassRoof', P3(pt(g1, w1), yE), P3(pt(g0, w1), yE), P3(pt(g0, wm), yR), P3(pt(g1, wm), yR));
      for (const u of [g0, g1]) {
        const k = bk('W:vGlassW');
        tri3(k, P3(pt(u, w0), yE), P3(pt(u, w1), yE), P3(pt(u, wm), yR), [0, 0], [w1 - w0, 0], [(w1 - w0) / 2, 1.1]);
      }
      solid(vRect(pt, g0, g1, w0, w1), y, yR);
      const fu = g0 > um ? a0 + 2.4 : a1 - 2.4;
      if (Math.abs(fu - (g0 + g1) / 2) > (g1 - g0) / 2 + 1.6) vTree(pt, fu, (b0 + b1) / 2, y, 0.8);
    } else {
      vPergola(pt, a0 + 1.6, Math.min(a1 - 1.6, a0 + 7.5), b0, Math.min(b1, b0 + 3.6), y);
      if (W > 11) vTree(pt, a1 - 2.6, (b0 + b1) / 2, y, 0.8);
    }
    for (let u = a0 + 1.4; u < a1 - 1; u += 2.3)
      if (hash2(u * 1.3 + sd, 4.1) < 0.5) rfPut(RO.pot, pt, u, v1 - 0.8, y, 1, 0.9 + 0.3 * hash2(u, sd), 1, null);
  };
  /* One villa lot. pt(u, v): u along the street, v into the block; the lot runs u0..u1, D deep; yF is the street
     level at its front, y0 the foot of its platform. */
  const villaLot = (pt, u0, u1, at, trim0, trim1, open0, open1, D, yF, y0, o) => {
    const fin = at.v.fin,
      band = at.v.band,
      G = 'v' + fin + 'G',
      Wk = 'v' + fin + 'W',
      U = 'v' + fin + 'U',
      FH = o.FH,
      len = u1 - u0,
      um = (u0 + u1) / 2;
    const F0 = pt(u0, 0),
      F1 = pt(u1, 0),
      K0 = pt(u0, D),
      K1 = pt(u1, D),
      o0 = pt(0, 0),
      o1 = pt(0, -1),
      nOut = [o1[0] - o0[0], o1[1] - o0[1]],
      sd = F0[0] * 0.173 + F0[1] * 0.311,
      hk = hash2(sd * 3.1, 5.7),
      hk2 = hash2(sd * 7.7, 2.3),
      hk3 = hash2(sd * 1.9, 9.1);
    const hMax = Math.max(...[F0, F1, K1, K0].map(q => hAt(q[0], q[1]))),
      yW = Math.max(yF + 2.9, hMax + 0.8); // garden walls stand above the ground behind them
    // the platform: plain where it barely shows, arched where the ground falls away
    {
      const tall = yF - y0 > 4.6,
        pk = tall ? 'travArch' : 'plinth',
        yR = tall ? yF - 3.3 * Math.ceil((yF - y0) / 3.3) : yF,
        base = [F0, F1, K1, K0];
      for (let j = 0; j < 4; j++) wall(pk, base[j], base[(j + 1) % 4], y0, yF, yR);
      solid(base, y0, yF - 0.05);
      if (len > 1.2 && D > 1.2) vDig(vRect(pt, u0 + 0.3, u1 - 0.3, 0.3, D - 0.3));
    }
    let kind;
    if (o.inner) kind = 'inner';
    else if (band === 2) kind = 'palazzo';
    else if (band === 1)
      kind = len >= 16 && D >= 12 && hk < 0.5 ? 'portico' : hk2 < 0.1 && len >= 11 && D >= 11 ? 'glass' : 'palazzo';
    else
      kind =
        hk2 < 0.09 && len >= 11 && D >= 11
          ? 'glass'
          : len >= 13 && D >= 17 && hk < 0.45
            ? 'peristyle'
            : len >= 10 && D >= 12
              ? 'atrium'
              : 'domus';
    if (W3.cornerLog)
      W3.cornerLog.push(['v:' + kind, Math.round(F0[0]), Math.round(F0[1]), Math.round(yF), pt(um, 0), nOut, len]); // for the test tools
    // a slab cornice round a rectangle, standing d out
    const slab = (a0, a1, v0, v1, y, d, hh) => box('marble', pt, a0 - d, a1 + d, v0 - d, v1 + d, y - hh, y, 'travRoof');
    // the light rule gives Villas no neon (04-world/light-rule.js): the line is a warm lamp line instead
    const light = (a0, a1, v, y) => neonQuad(lightK('neon') ? 'neonP' : 'megaLamp', pt(a0, v), pt(a1, v), y, y + 0.12);
    // a plain block of rooms: gk and uk give the wall of each side (front, right, back, left), below and above
    const block = (a0, a1, v0, v1, GFl, fl, gk, uk) => {
      const yG = yF + GFl,
        yT = yG + (fl - 1) * FH,
        c = vRect(pt, a0, a1, v0, v1);
      for (let j = 0; j < 4; j++) {
        wall(gk[j], c[j], c[(j + 1) % 4], yF, yG, yF);
        if (fl > 1) wall(uk[j], c[j], c[(j + 1) % 4], yG, yT, yG);
      }
      solid(c, yF - 0.5, yT);
      return yT;
    };
    const sideG = [G, open1 ? G : Wk, Wk, open0 ? G : Wk],
      sideU = [U, U, U, U];
    // the garden behind or beside a house: lawn, a walk, the walls round it, cypresses, a fountain or a pergola
    const garden = (a0, a1, v0, v1, wallFront) => {
      const gw = a1 - a0,
        gd = v1 - v0;
      if (gw < 2 || gd < 2) return;
      flatUV('gravel', vRect(pt, a0, a1, v0, v1), yF + 0.03);
      if (gw > 4 && gd > 4) flatUV('garden', vRect(pt, a0 + 1.3, a1 - 1.3, v0 + 1.3, v1 - 1.3), yF + 0.07);
      if (wallFront) vWall(pt, Wk, a0, a1, v0, v0 + 0.35, yF, yF + 2.9);
      if (v1 > D - 0.5) vWall(pt, Wk, a0, a1, v1 - 0.35, v1, yF, yW);
      if (a0 < u0 + 0.5) vWall(pt, Wk, a0, a0 + 0.35, v0, v1, yF, yW);
      if (a1 > u1 - 0.5) vWall(pt, Wk, a1 - 0.35, a1, v0, v1, yF, yW);
      const cu = (a0 + a1) / 2,
        cv = (v0 + v1) / 2,
        hg = hash2(sd * 4.3 + a0, 6.6 + v0);
      for (const [u, v] of [
        [a0 + 1.5, v1 - 1.5],
        [a1 - 1.5, v1 - 1.5],
        [a0 + 1.5, v0 + 1.6],
        [a1 - 1.5, v0 + 1.6]
      ])
        if (gw > 5 && gd > 5 && hash2(u * 2.1 + sd, v * 1.3) < 0.8)
          vCypress(pt, u, v, yF, 0.85 + 0.3 * hash2(u, v + sd));
      if (gw > 7 && gd > 7) {
        if (hg < 0.6) vFountain(pt, cu, cv, yF + 0.07, clamp(Math.min(gw, gd) * 0.13, 1, 1.9));
        else vTree(pt, cu, cv, yF, 1.1);
        if (gw > 12) for (const s of [-1, 1]) vTree(pt, cu + s * Math.min(gw * 0.3, 6), cv, yF, 0.9);
      } else if (gw > 3.5 && gd > 3.5) vTree(pt, cu, cv, yF, 0.9);
      if (gd > 9 && gw > 8 && hg > 0.45) vPergola(pt, a0 + 1.2, a0 + Math.min(6, gw * 0.45), v1 - 4.6, v1 - 1.3, yF);
    };
    // an inward-sloping tile roof round a lit glass roof-light (the compluvium)
    const compluvium = (a0, a1, v0, v1, yT) => {
      const s = Math.min(4.2, (Math.min(a1 - a0, v1 - v0) - 2.6) / 2),
        yH = yT + 1.25,
        yL = yT + 0.3,
        O = vRect(pt, a0, a1, v0, v1),
        I = vRect(pt, a0 + s, a1 - s, v0 + s, v1 - s);
      for (let j = 0; j < 4; j++) {
        const j2 = (j + 1) % 4;
        wall(Wk, O[j], O[j2], yT, yH, yT - 1.1);
        vSlope('coppi', P3(I[j], yL), P3(I[j2], yL), P3(O[j2], yH), P3(O[j], yH));
      }
      box('vGlassW', pt, a0 + s, a1 - s, v0 + s, v1 - s, yL - 0.3, yL + 0.8, null);
      flatUV('vGlassRoof', I, yL + 0.8);
      box('bronzeP', pt, a0 + s - 0.1, a1 - s + 0.1, v0 + s - 0.1, v0 + s, yL + 0.8, yL + 0.92, 'bronzeR');
      box('bronzeP', pt, a0 + s - 0.1, a1 - s + 0.1, v1 - s, v1 - s + 0.1, yL + 0.8, yL + 0.92, 'bronzeR');
      return yH;
    };
    const tiled = (a0, a1, v0, v1, yT) => {
      hipRoof(pt, a0 - 0.35, a1 + 0.35, v0 - 0.4, v1 + 0.3, yT + 0.05, 0.4);
      flat('grey', vRect(pt, a0, a1, v0, v1), yT);
    };

    if (kind === 'inner') {
      // behind the street lots: a garden house under tiles (low band), or a plain palazzo wing with a roof garden
      if (band === 0) {
        const fl = Math.min(2, at.floors),
          hd = Math.min(D, 9),
          yT = block(u0, u1, 0, hd, 3.6, fl, [G, G, Wk, G], sideU);
        slab(u0, u1, 0, hd, yT, 0.3, 0.25);
        tiled(u0, u1, 0, hd, yT);
        door(F0, F1, nOut, yF, 1.3, 2.5, 'arcDoor', 0);
        garden(u0, u1, hd, D, false);
      } else {
        const fl = Math.max(2, at.floors - 1),
          yG = yF + o.GF,
          yT = yG + (fl - 1) * FH,
          base = [F0, F1, K1, K0];
        for (let j = 0; j < 4; j++) {
          wall(at.wall, base[j], base[(j + 1) % 4], yF, yT, yG - 2 * FH);
        }
        door(F0, F1, nOut, yF, 1.6, 2.7, 'arcDoor', 0);
        slab(u0, u1, 0, D, yT, 0.3, 0.3);
        solid(base, yF - 0.5, yT);
        vRoofGarden(pt, u0, u1, 0, D, yT, sd);
      }
      return;
    }

    if (kind === 'domus' || kind === 'atrium') {
      /* The house on the street: a blank finished front with small high windows, bronze doors in a marble frame, a
         light line under the eaves; the atrium house under an inward roof with a glass roof-light, the domus under
         a hipped one. A lot wider than a house keeps a walled garden beside it; the garden behind has the fresco. */
      const fl = at.floors,
        wide = len > 23,
        hw = wide ? clamp(len * 0.55, 13, 19) : len,
        left = hk3 < 0.5,
        a0 = wide && !left ? u1 - hw : u0,
        a1 = wide && left ? u0 + hw : u1,
        hd = kind === 'atrium' ? clamp(D - 7, 9, 14) : Math.min(D, clamp(D - 4, 7, 10)),
        gk = [G, a1 < u1 - 0.5 || open1 ? G : Wk, 'vFresco', a0 > u0 + 0.5 || open0 ? G : Wk],
        yT = block(a0, a1, 0, hd, 3.6, fl, gk, sideU),
        am = (a0 + a1) / 2;
      slab(a0, a1, 0, hd, yT, 0.32, 0.28);
      if (at.band) light(a0 + 0.2, a1 - 0.2, -0.34, yT - 0.46);
      if (kind === 'atrium' && Math.min(a1 - a0, hd) > 8.5) compluvium(a0, a1, 0, hd, yT);
      else tiled(a0, a1, 0, hd, yT);
      bronzeDoor(pt, am - 1.0, am + 1.0, 0, yF, 2.9, -1);
      garden(a0, a1, hd, D, false);
      if (wide) garden(left ? a1 : u0, left ? u1 : a0, 0, hd, true);
      return;
    }

    if (kind === 'peristyle') {
      /* Behind a street wall with a gate: a garden court with a colonnade on three sides, tiled walks along frescoed
         side walls, and the house across the back under a hipped roof. From the street: wall, columns, treetops. */
      const hd = 7.5,
        Dc = D - hd,
        yE = yF + 3.4,
        ySide = yE + 1.3,
        cin = 2.9;
      vWall(pt, Wk, u0, um - 1.9, 0, 0.4, yF, yF + 3.0);
      vWall(pt, Wk, um + 1.9, u1, 0, 0.4, yF, yF + 3.0);
      // the gate: a marble block with bronze doors, a light line over them
      box('marble', pt, um - 1.9, um + 1.9, -0.1, 0.5, yF, yF + 4.1, 'travRoof');
      box('marble', pt, um - 2.2, um + 2.2, -0.25, 0.65, yF + 4.1, yF + 4.4, 'travRoof');
      solid(vRect(pt, um - 1.9, um + 1.9, -0.1, 0.5), yF - 0.5, yF + 4.4);
      bronzeDoor(pt, um - 1.0, um + 1.0, -0.1, yF, 2.9, -1);
      gateNiche(pt, um, yF); // item 67, 75-street-details.js
      light(um - 1.7, um + 1.7, -0.13, yF + 3.75);
      // side walls with the garden fresco facing the court
      for (const [a, b] of [
        [u0, u0 + 0.35],
        [u1 - 0.35, u1]
      ]) {
        box('vFresco', pt, a, b, 0.4, Dc, yF, yF + 3.4, null);
        box(Wk, pt, a, b, 0.4, Dc, yF + 3.4, ySide, 'travRoof');
        solid(vRect(pt, a, b, 0.4, Dc), yF - 0.5, ySide);
      }
      flatUV('travRoof', vRect(pt, u0 + 0.35, u1 - 0.35, 0.4, Dc), yF + 0.04);
      // the colonnade: a row behind the street wall, a row down each side, beams over them, tiles over the side walks
      const cA = u0 + 0.35 + cin,
        cB = u1 - 0.35 - cin,
        cV = 0.4 + cin;
      const nF = Math.max(2, Math.round((cB - cA) / 3.1)),
        nS = Math.max(1, Math.round((Dc - cV) / 3.1));
      for (let k = 0; k <= nF; k++) column(pt, cA + ((cB - cA) * k) / nF, cV, yF + 0.04, yE, 0.25);
      for (let k = 1; k <= nS; k++)
        for (const u of [cA, cB]) column(pt, u, cV + ((Dc - cV - 0.4) * k) / nS, yF + 0.04, yE, 0.25);
      box('marble', pt, cA - 0.3, cB + 0.3, cV - 0.3, cV + 0.3, yE, yE + 0.5, 'travRoof');
      for (const [u, w] of [
        [cA, u0 + 0.35],
        [cB, u1 - 0.35]
      ]) {
        box('marble', pt, u - 0.3, u + 0.3, cV + 0.3, Dc, yE, yE + 0.5, 'travRoof');
        vSlope(
          'coppi',
          P3(pt(u, cV - 0.3), yE + 0.5),
          P3(pt(u, Dc), yE + 0.5),
          P3(pt(w, Dc), ySide - 0.1),
          P3(pt(w, cV - 0.3), ySide - 0.1)
        );
      }
      // the garden in the middle
      const g0 = cA + 1.1,
        g1 = cB - 1.1,
        gv0 = cV + 1.1,
        gv1 = Dc - 1.6;
      if (g1 - g0 > 2.5 && gv1 - gv0 > 2.5) {
        flatUV('garden', vRect(pt, g0, g1, gv0, gv1), yF + 0.09);
        for (const [a, b, c, d] of [
          [g0, g1, gv0 - 0.45, gv0],
          [g0, g1, gv1, gv1 + 0.45],
          [g0 - 0.45, g0, gv0, gv1],
          [g1, g1 + 0.45, gv0, gv1]
        ])
          box('hedge', pt, a, b, c, d, yF + 0.04, yF + 0.75, 'hedgeTop');
        const cu = (g0 + g1) / 2,
          cv = (gv0 + gv1) / 2;
        vFountain(pt, cu, cv, yF + 0.09, clamp(Math.min(g1 - g0, gv1 - gv0) * 0.16, 0.9, 1.8));
        if (g1 - g0 > 7)
          for (const s of [-1, 1]) {
            vCypress(pt, cu + s * ((g1 - g0) / 2 - 1.1), gv0 + 1.1, yF, 0.95);
            if (gv1 - gv0 > 7) vTree(pt, cu + s * ((g1 - g0) / 2 - 1.4), gv1 - 1.5, yF, 0.85);
          }
      }
      // the house across the back
      const fl = Math.max(2, at.floors),
        yT = block(u0, u1, Dc, D, 3.6, fl, [G, open1 ? G : Wk, Wk, open0 ? G : Wk], sideU);
      slab(u0, u1, Dc, D, yT, 0.32, 0.28);
      if (at.band) light(u0 + 0.2, u1 - 0.2, Dc - 0.34, yT - 0.46);
      tiled(u0, u1, Dc, D, yT);
      door(pt(u0, Dc), pt(u1, Dc), nOut, yF, 1.5, 2.6, 'arcDoor', 0);
      return;
    }

    if (kind === 'glass') {
      /* The rare one: an old podium of net-pattern stone, its broken shell still standing at two corners, and a glass
         pavilion in a bronze frame risen through it, lit from inside, a roof garden on its slab. */
      const pd = Math.min(D, 13),
        yP = yF + 3.4,
        nfl = band === 0 ? 1 : 2,
        yS = yP + 0.2 + nfl * 3.6,
        c = vRect(pt, u0, u1, 0, pd);
      for (let j = 0; j < 4; j++) wall('retiRO', c[j], c[(j + 1) % 4], yF, yP, yF);
      slab(u0, u1, 0, pd, yP + 0.2, 0.15, 0.2);
      door(F0, F1, nOut, yF, 1.8, 2.8, 'arcDoor', 0);
      // the shell: stepped fragments at the two front corners
      for (const [a, b, s] of [
        [u0, u0 + Math.min(3.2, len * 0.2), 1],
        [u1 - Math.min(2.4, len * 0.16), u1, 0.7]
      ]) {
        box('retiRO', pt, a, b, 0, 0.8, yP + 0.2, yP + 0.2 + 3.6 * s * nfl, 'brickP');
        box(
          'retiRO',
          pt,
          a === u0 ? a : b - 0.8,
          a === u0 ? a + 0.8 : b,
          0.8,
          Math.min(pd, 4.5),
          yP + 0.2,
          yP + 2.2 * s,
          'brickP'
        );
      }
      const i0 = u0 + 1.3,
        i1 = u1 - 1.3,
        w0 = 1.4,
        w1 = pd - 1.2;
      box('vGlassW', pt, i0, i1, w0, w1, yP + 0.2, yS, null);
      const nm = Math.max(1, Math.round((i1 - i0) / 3.6));
      for (let k = 0; k <= nm; k++) {
        const u = i0 + ((i1 - i0) * k) / nm;
        box('bronzeP', pt, u - 0.12, u + 0.12, w0 - 0.12, w0 + 0.12, yP + 0.2, yS, null);
        box('bronzeP', pt, u - 0.12, u + 0.12, w1 - 0.12, w1 + 0.12, yP + 0.2, yS, null);
      }
      if (nfl > 1) box('bronzeP', pt, i0 - 0.1, i1 + 0.1, w0 - 0.1, w1 + 0.1, yP + 3.7, yP + 3.9, null);
      box('loggiaDark', pt, i0 - 0.9, i1 + 0.9, w0 - 0.9, w1 + 0.9, yS, yS + 0.35, 'cotto');
      light(i0 - 0.9, i1 + 0.9, w0 - 0.93, yS - 0.02);
      solid(c, yF - 0.5, yS + 0.35);
      for (let u = i0 + 0.6; u < i1 - 0.4; u += 4.6) vTree(pt, u, (w0 + w1) / 2, yS + 0.35, 0.7);
      garden(u0, u1, pd, D, false);
      return;
    }

    if (kind === 'portico') {
      /* Between two towers with lit lanterns, a two-tier colonnade in front of the house: glazing behind the lower
         columns, an open loggia above, tiles over it; hipped roofs; a garden behind. */
      const fl = at.floors,
        GFl = 3.6,
        yG = yF + GFl,
        yT = yG + (fl - 1) * FH,
        tw = clamp(len * 0.2, 4.2, 5.4),
        bd = Math.min(D - 4, 12),
        b0 = u0 + tw,
        b1 = u1 - tw,
        rv = 2.2,
        y2 = yG + FH;
      // the body, set back behind the colonnade
      const bc = vRect(pt, b0, b1, rv, bd);
      wall('vGlassW', bc[0], bc[1], yF, yG - 0.4, yF);
      wall('marble', bc[0], bc[1], yG - 0.4, yG, 0);
      wall(U, bc[0], bc[1], yG, yT, yG);
      wall(Wk, bc[2], bc[3], yF, yG, yF);
      wall(U, bc[2], bc[3], yG, yT, yG);
      solid(vRect(pt, u0, u1, rv, bd), yF - 0.5, yT);
      slab(b0, b1, rv, bd, yT, 0.3, 0.28);
      tiled(b0, b1, rv, bd, yT);
      // the colonnade: lower tier, floor of the loggia, upper tier, a tiled lean-to over it
      const nC = Math.max(3, Math.round((b1 - b0) / 3.1)) | 1; // an odd number of bays: the door stands in the middle one
      flatUV('travRoof', vRect(pt, b0, b1, 0, rv), yF + 0.05);
      box('marble', pt, b0, b1, 0.1, 0.75, yG - 0.4, yG, 'travRoof');
      flat('travRoof', vRect(pt, b0, b1, 0.1, rv), yG);
      box('marble', pt, b0, b1, 0.1, 0.75, y2 - 0.4, y2, 'travRoof');
      box('marble', pt, b0, b1, 0.16, 0.3, yG, yG + 0.85, 'travRoof');
      for (let k = 0; k <= nC; k++) {
        const u = b0 + 0.35 + ((b1 - b0 - 0.7) * k) / nC;
        column(pt, u, 0.42, yF + 0.05, yG - 0.4, 0.28);
        column(pt, u, 0.42, yG, y2 - 0.4, 0.22);
      }
      pentRoof(pt, b0, b1, rv, 0, y2 + 0.75, y2, U, y2);
      if (at.band) light(b0, b1, 0.06, yG - 0.52);
      bronzeDoor(pt, um - 1.0, um + 1.0, rv, yF, 2.8, -1);
      // the towers
      for (const [a, b] of [
        [u0, b0],
        [b1, u1]
      ]) {
        const td = tw + 1.2,
          yTw = block(a, b, 0, td, GFl, fl + 1, [G, G, Wk, G], sideU),
          yL = yTw + 2.7;
        slab(a, b, 0, td, yTw, 0.3, 0.28);
        for (const [cu, cv] of [
          [a + 0.3, 0.3],
          [b - 0.3, 0.3],
          [a + 0.3, td - 0.3],
          [b - 0.3, td - 0.3]
        ])
          box('marble', pt, cu - 0.3, cu + 0.3, cv - 0.3, cv + 0.3, yTw, yL, null);
        box('vGlassW', pt, a + 0.5, b - 0.5, 0.5, td - 0.5, yTw, yL, null);
        slab(a, b, 0, td, yL + 0.3, 0.35, 0.3);
        const hf = hipRoof(pt, a - 0.4, b + 0.4, -0.4, td + 0.4, yL + 0.3, 0.55),
          cu = (a + b) / 2,
          cv = td / 2,
          yA = yL + 0.3 + hf(cu, cv);
        box('goldR', pt, cu - 0.12, cu + 0.12, cv - 0.12, cv + 0.12, yA - 0.2, yA + 1.4, 'glazedGold');
        light(a + 0.1, b - 0.1, -0.33, yTw - 0.46);
        solid(vRect(pt, a, b, 0, td), yTw, yL + 0.3);
      }
      garden(u0, u1, bd, D, false);
      return;
    }

    /* The garden-house palazzo: the shop arcade on the street, then a loggia floor (lit glazing set back behind a row
       of columns, a balustrade between them), the upper floors in stone with real window surrounds or in one of the
       villa finishes, a cornice with a light line under it, and the hanging garden on the roof. */
    {
      const fl = at.floors,
        GF = o.GF,
        yG = yF + GF,
        y2 = yG + FH,
        yT = yG + (fl - 1) * FH,
        wk = at.wall,
        logg = fl >= 3 && len > 6.5,
        inLot = pt(um, D / 2),
        rv = 1.25;
      wall(at.ground, F0, F1, yF, yG, yF);
      {
        const nA = Math.max(1, Math.round(len / 3.6));
        if (len > 5) door(nA % 2 ? F0 : pt(u0 + len / nA, 0), F1, nOut, yF, 2.2, 3.3, 'arcDoor', 0);
      }
      box('marble', pt, u0, u1, -0.35, 0, yG - 0.3, yG + 0.3, 'travRoof');
      if (logg) {
        wall('vGlassW', pt(u0 + 0.5, rv), pt(u1 - 0.5, rv), yG, y2 - 0.45, yG);
        box('marble', pt, u0, u0 + 0.5, 0, rv, yG, y2 - 0.45, null);
        box('marble', pt, u1 - 0.5, u1, 0, rv, yG, y2 - 0.45, null);
        flat('travRoof', vRect(pt, u0, u1, 0, rv), yG + 0.02);
        flat('loggiaDark', vRect(pt, u0, u1, 0, rv), y2 - 0.45);
        box('marble', pt, u0, u1, -0.12, 0.5, y2 - 0.45, y2, null);
        box('marble', pt, u0 + 0.5, u1 - 0.5, 0.08, 0.22, yG, yG + 0.85, 'travRoof');
        const nC = Math.max(1, Math.round((len - 1) / 3.2));
        for (let k = 1; k < nC; k++) column(pt, u0 + 0.5 + ((len - 1) * k) / nC, 0.32, yG, y2 - 0.45, 0.24);
        if (at.band) light(u0 + 0.1, u1 - 0.1, -0.15, y2 - 0.58);
      } else wall(wk, F0, F1, yG, y2, yG);
      if (yT > y2) wall(wk, F0, F1, y2, yT, yG);
      if (rfOn(o) && rfPunch(wk) && yT > y2) reliefPunched(pt, wk, u0, u1, 0, yG, logg ? y2 : yG, yT, sd, () => false);
      wall(wk, K1, K0, yF, yT, yG - 2 * FH);
      wall(open1 ? wk : at.party, F1, K1, yF, yT, open1 ? yG - 2 * FH : yF, !open1 && inLot);
      wall(open0 ? wk : at.party, K0, F0, yF, yT, open0 ? yG - 2 * FH : yF, !open0 && inLot);
      box('marble', pt, u0, u1, -0.5, 0, yT - 0.35, yT + 0.12, 'travRoof');
      box('marble', pt, u0, u1, -0.28, 0, yT - 0.6, yT - 0.35, null);
      if (at.band || band === 2) light(u0, u1, -0.3, yT - 0.76);
      solid([F0, F1, K1, K0], yF - 0.5, yT);
      vRoofGarden(pt, u0, u1, 0, D, yT + 0.12, sd);
    }
  };
  // a garden wall along the street from P to Q, where the villa quarter is not built up to it: it follows the ground
  // in short runs, with a stone coping, as thick as a wall should be (nIn points into the block)
  const vStreetWall = (P, Q, nIn, fin) => {
    const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    if (L < 0.8) return;
    const n = Math.max(1, Math.round(L / 6)),
      Wk = 'v' + fin + 'W',
      at = k => [P[0] + ((Q[0] - P[0]) * k) / n, P[1] + ((Q[1] - P[1]) * k) / n];
    for (let k = 0; k < n; k++) {
      const A = at(k),
        B = at(k + 1),
        A2 = [A[0] + nIn[0] * 0.32, A[1] + nIn[1] * 0.32],
        B2 = [B[0] + nIn[0] * 0.32, B[1] + nIn[1] * 0.32],
        ha = hAt(A[0], A[1]),
        hb = hAt(B[0], B[1]),
        yb = Math.max(ha, hb, SHORE),
        ylo = Math.min(ha, hb, yb) - 1.2,
        yt = yb + 2.9;
      wall('plinth', A, B, ylo, yb, yb);
      wall(Wk, A, B, yb, yt, yb);
      wall(Wk, B2, A2, ylo, yt, yb);
      wall('marble', A, B, yt, yt + 0.18, 0);
      wall('marble', B2, A2, yt, yt + 0.18, 0);
      flat('travRoof', [A, B, B2, A2], yt + 0.18);
      solid([A, B, B2, A2], ylo, yt + 0.18);
    }
  };
