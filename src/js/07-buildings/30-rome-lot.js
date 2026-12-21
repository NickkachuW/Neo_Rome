  /* ================= Rome: the city that never fell ================= */
  // how old a spot is: the paved forum is the oldest ground, so Roman bases are thickest there
  const AGE = (() => {
    if (!ROME) return { x: WORLD / 2, y: WORLD / 2 };
    let sx = 0,
      sy = 0,
      n = 0;
    for (let j = 0; j < ZN; j += 4)
      for (let i = 0; i < ZN; i += 4) {
        const t = zoneType(S.zone[j * ZN + i]);
        if (t === ZT.PLAZA) {
          sx += i;
          sy += j;
          n++;
        }
      }
    return n ? { x: (sx / n + 0.5) * ZC, y: (sy / n + 0.5) * ZC } : { x: WORLD / 2, y: WORLD / 2 };
  })();
  const ageAt = (x, y) => clamp(1 - Math.hypot(x - AGE.x, y - AGE.y) / 750, 0, 1);
  const P3 = (q, y) => [q[0], y, q[1]];
  /* Neighbours agree. The wall, the tier and the top of a lot each follow a slow drift over the map (vband), so one
     street is mostly brick and the next mostly travertine; one lot in five still goes its own way. Inside the
     megastructure the old free pick stays. */
  const WALL_ALL = [
      'brickR',
      'travR',
      'ochreR',
      'terraR',
      'brickR',
      'travR',
      'rustR',
      'brickBR',
      'loggR',
      'rustR',
      'brickBR',
      'loggR'
    ],
    WALL_FAM = [
      ['brickR', 'brickBR', 'brickR', 'rustR', 'brickBR'],
      ['travR', 'loggR', 'travR', 'travR', 'loggR'],
      ['ochreR', 'terraR', 'ochreR', 'loggR'],
      ['rustR', 'terraR', 'brickBR', 'rustR']
    ],
    TIER_ALL = ['travArch', 'eurT', 'brickArch', 'ochreArch', 'finT', 'travArch', 'razT', 'concR'],
    TIER_FAM = [
      ['travArch', 'brickArch', 'ochreArch', 'travArch'],
      ['eurT', 'finT', 'razT', 'eurT'],
      ['concR', 'travArch', 'finT', 'brickArch']
    ],
    TOP_ALL = ['glassR', 'glassRB', 'latTop', 'gioTop', 'concR', 'latTop', 'gioTop', 'glassR'],
    TOP_FAM = [
      ['glassR', 'glassRB', 'glassR'],
      ['latTop', 'gioTop', 'latTop'],
      ['gioTop', 'concR', 'glassRB']
    ];
  const romeAttr = (h, corner, h2, h3, F, seed, o, pos) => {
    if (o.rome === 'villa') return villaAttr(h, corner, h2, h3, F, seed, o, pos);
    if (o.rome === 'works') return worksAttr(h, corner, h2, h3, F, seed); // 37-works.js
    const h4 = hash2(h * 313, seed + 17),
      step = o.rome === 'step';
    // one stepped lot in fourteen stands well above its street, one in eight sits low
    const hO = hash2(h * 733, seed + 61),
      tall = !step || corner || GROUND_OVR !== null ? 1 : hO < 0.07 ? 1.55 : hO > 0.875 ? 0.72 : 1;
    const fam = pos && GROUND_OVR === null && hash2(h * 411, seed + 53) >= 0.2,
      wallList = fam ? WALL_FAM[vband(pos[0], pos[1], 110, 3, 4)] : WALL_ALL,
      tierList = fam ? TIER_FAM[vband(pos[0], pos[1], 150, 5, 3)] : TIER_ALL,
      topList = fam ? TOP_FAM[vband(pos[0], pos[1], 180, 9, 3)] : TOP_ALL;
    let floors = step
      ? clamp(
          Math.round(F * (0.82 + 0.36 * h) * tall) + (corner ? Math.max(1, Math.round(F * 0.12)) : 0),
          3,
          Math.round(F * 1.35 * Math.max(1, tall)) + 1
        )
      : clamp(Math.round(F * (0.65 + 0.7 * h)), 3, Math.round(F * 1.6) + 2);
    if (HEIGHT_CAP !== null) floors = Math.min(floors, Math.max(3, Math.floor((HEIGHT_CAP - o.GF) / o.FH) + 1));
    const base = clamp(o.romeBase + (h3 > 0.72 ? 1 : 0) - (h3 < 0.15 ? 1 : 0), 2, floors);
    /* An old base, weathered: likelier the older the ground (romeBase grows towards the forum), likeliest among the
       stacked insulae of the old town, rarer where the temple-corporations keep their frontages clean. */
    const pOld = clamp((o.romeBase - 2) / 3, 0, 1) * (o.rome === 'stack' ? 1.25 : o.formal ? 0.4 : 1),
      old = GROUND_OVR === null && hash2(h * 91.7, seed + 29) < pOld ? 'O' : ''; // no rain inside the megastructure
    /* Round 2 facades (facades-r2.js): the new base walls take about half the picks, opus reticulatum (retiR) on the
       oldest ground; the new tiers take most of the plain concrete's place (neon cornice stucco on lots with neon), the
       new tops share with the glass; taberna and thermopolium fronts beside the arcades on the newer ground. */
    const hR = hash2(h * 57.1, seed + 43),
      hT = hash2(h4 * 5.3, seed + 41),
      hG = hash2(h3 * 19.7, seed + 47),
      pRet = old ? 0.4 : clamp((o.romeBase - 2) / 3, 0, 1) * 0.25,
      ground = old
        ? pick(['arcR1', 'arcR2', 'arcR3', 'arcR3', 'arcR1', 'arcR3'], h3) + old
        : pick(
            ['arcR1', 'arcR2', 'arcR3', 'arcR3', 'arcR1', 'arcR3', 'tabG', 'tabG', o.formal ? 'tabG' : 'thermG'],
            hG
          );
    return {
      floors,
      jit: 0,
      base,
      door: 'arcDoor',
      wall: (hR < pRet ? 'retiR' : pick(wallList, h2)) + old,
      ground,
      tier: step
        ? pick(tierList, hT)
        : h4 < 0.4
          ? pick(['cornT', 'cornT', 'razT', 'concR2', 'finT'], hT)
          : pick(['razT', 'concR2', 'brickArch', 'eurT', 'terraR', 'finT', 'cornT', 'razT'], hT),
      // party walls: the nine side and ad walls (party0..8) or the twelve myth walls (myth0..11); no adverts in the
      // calm shades (sideWallKey, light-rule.js)
      party: sideWallKey((hash2(h2 * 13, seed) * (9 + WALLART.MYTHS)) | 0, LIGHT.z, hash2(h2 * 17, seed + 5)),
      top: pick(topList, hash2(h4 * 7, seed)),
      neon: h4 < 0.4 ? pick(['neonP', 'neonT', 'neonG', 'neonT', 'neonC', 'neonV'], h2) : null,
      band: h3 < 0.45 * lightK('neon') ? pick(['neonP', 'neonT', 'neonP', 'neonV'], h4) : null
    };
  };
  // a flat picture on a wall at depth v, facing toward -v (or +v when facing is 1), always reading left to right
  const decal = (key, pt, ua, ub, v, ya, yb, facing, uvr) => {
    const o = pt(0, 0),
      t = pt(1, 0),
      m = pt(0, -1), // (in front of the street line: a mitred lot's frame is only scaled behind it)
      n = [2 * o[0] - m[0], 2 * o[1] - m[1]],
      f = facing === 1 ? -1 : 1,
      dx = (n[0] - o[0]) * f,
      dz = (n[1] - o[1]) * f;
    const ok = (t[0] - o[0]) * -dz + (t[1] - o[1]) * dx >= 0,
      A = pt(ok ? ua : ub, v),
      B = pt(ok ? ub : ua, v);
    const [r0, r1, r2, r3] = uvr || [0, 0, 1, 1];
    quad('W:' + key, P3(A, ya), P3(B, ya), P3(B, yb), P3(A, yb), [r0, r1], [r2, r1], [r2, r3], [r0, r3]);
  };
  // a banner: the SPQR banner, the legion vexillum (X1) or the festival banner (X2), by h in 0..1
  const bannerDecal = (h, pt, ua, ub, v, ya, yb) =>
    h < 0.34
      ? decal('banner', pt, ua, ub, v, ya, yb)
      : decal('bannerR2', pt, ua, ub, v, ya, yb, 0, R2SIGNS.cell('bannerR2', h < 0.67 ? 0 : 1));
  /* a screen: scr0..scr2 (or a light mosaic in their place), the news screen scr3 (with its ticker strip just in front) or the garum screen scr4; noted in
     W3.scrPos so the animation runs only near the player (R2SIGNS.step) */
  const screenDecal = (k, pt, ua, ub, v, ya, yb, facing) => {
    // one in two of the old screens (scr0..scr2) is a light mosaic where the light rule allows moving signs
    // (signs-anim.js; Nicolas, 19 Dec 2026)
    const cm = pt((ua + ub) / 2, v),
      hm = hash2(cm[0] * 0.91 + ya, cm[1] * 1.37);
    if (k < 3 && lightAnim() && hm < 0.5) return decal(SIGNANIM.key(hm * 2), pt, ua, ub, v, ya, yb, facing);
    decal('scr' + k, pt, ua, ub, v, ya, yb, facing);
    if (k === 3) {
      const du = (ub - ua) / 32,
        dy = yb - ya;
      decal(
        'scrTick',
        pt,
        ua + du,
        ub - du,
        v + (facing === 1 ? 0.03 : -0.03),
        ya + (dy * 22) / 256,
        ya + (dy * 50) / 256,
        facing
      );
    }
    const c = pt((ua + ub) / 2, v);
    (W3.scrPos || (W3.scrPos = new Map())).set(((c[0] * 2) | 0) + ',' + ((c[1] * 2) | 0) + ',' + k, [c[0], c[1], k]);
  };
  /* the material of a neon sign: one in about two and a half (h, 0..1) lights its tubes letter by letter where the light
     rule allows moving signs (65-moving-neon.js); the two halves of those run half a cycle apart */
  const movingNeonKey = (key, h) => 'W:' + key + (lightAnim() && h < 0.4 ? 'A' + (h < 0.2 ? 0 : 1) : '');
  const neonQuad = (key, p, q, ya, yb) => quad('W:' + key, P3(p, ya), P3(q, ya), P3(q, yb), P3(p, yb), Z2, Z2, Z2, Z2);
  /* One Roman lot: an arcaded ground floor and a brick or travertine base, then whatever later ages put on top.
     pt(u, v): u along the street, v into the block. */
  const romeLot = (pt, u0, u1, at, trim0, trim1, open0, open1, D, yF, y0, o, maxT) => {
    // how far (up to d) neglect clutter may reach out from the front at v before it would stand in the carriageway
    const ngOut = (u, v, d) => {
      for (let e = 0.3; e <= d + 1e-6; e += 0.3) if (inRoadStrip(...pt(u, v - e))) return e - 0.3;
      return d;
    };
    const FH = o.FH,
      GF = o.GF,
      len = u1 - u0,
      builtOut = !o.inner && mayBuildOut(pt, u0, u1, 2.4); // a portico or gallery may stand on the pavement (05-street-rules.js)
    /* The sunk forum: on the oldest ground the street has risen about 1.4 m over the centuries. Some old lots there keep
       their ancient floor: the building stands back behind a light well with a railing, a stair runs down to it, and
       the arcade sits half below today's pavement, its top made up with later masonry. */
    const SK = 1.4,
      SV = 2.6,
      sunk =
        !o.inner &&
        !stairFront &&
        GROUND_OVR === null &&
        /O$/.test(at.wall) &&
        o.romeBase >= 4 &&
        len > 6 &&
        D > 12 &&
        hash2(u0 * 1.7 + pt(0, 0)[0] * 0.13, pt(0, 0)[1] * 0.29 + 5) < 0.7,
      yS = sunk ? yF - SK : yF;
    if (sunk) {
      const W0 = pt(u0, 0),
        W1 = pt(u1, 0),
        B0 = pt(u0, SV),
        B1 = pt(u1, SV),
        st = Math.min(2.2, len * 0.3); // the stair takes the last few metres of the well
      flat('travRoof', [W0, W1, B1, B0], yS);
      // open the ground over the well (the terrain's dig mask), a little inside its walls so no gap shows
      if (W3.exCtx) {
        const x = W3.exCtx,
          k = W3.exK,
          q = [pt(u0 + 0.35, 0.35), pt(u1 - 0.35, 0.35), pt(u1 - 0.35, SV - 0.35), pt(u0 + 0.35, SV - 0.35)];
        x.beginPath();
        x.moveTo(q[0][0] * k, q[0][1] * k);
        for (const r of q.slice(1)) x.lineTo(r[0] * k, r[1] * k);
        x.closePath();
        x.fill();
        W3.exTex.needsUpdate = true;
      }
      wall('blockStone', W1, W0, yS, yF, yS);
      wall('blockStone', W0, B0, yS, yF, yS);
      wall('blockStone', B1, W1, yS, yF, yS);
      wall('marble', W0, W1, yF - 0.02, yF + 0.12, yF);
      for (let i = 0; i < 7; i++) {
        const ua = u1 - st + (i * st) / 7;
        box('marble', pt, ua, u1, 0.05, SV - 0.05, yS, yS + ((7 - i) * SK) / 7, 'travRoof');
      }
      // the railing round the well, open where the stair comes up
      const rail = (A, B) => {
        wall('iron', A, B, yF, yF + 1.05, yF);
        wall('iron', B, A, yF, yF + 1.05, yF);
      };
      rail(W0, pt(u1 - st, 0));
      rail(B0, W0);
      rail(pt(u1 - st, 0), pt(u1 - st, SV * 0.4));
      solid([W0, pt(u1 - st, 0), pt(u1 - st, 0.3), pt(u0, 0.3)], yS, yF + 1.05);
      solid([W0, pt(u0 + 0.3, 0), pt(u0 + 0.3, SV), B0], yS, yF + 1.05);
      if (W3.sunkLots) W3.sunkLots.push([W0, W1, yF]);
      const p0 = pt;
      pt = (u, v) => p0(u, v + SV);
      D -= SV;
    }
    const F0 = pt(u0, 0),
      F1 = pt(u1, 0),
      K0 = pt(u0, D),
      K1 = pt(u1, D),
      o0 = pt(0, 0),
      o1 = pt(0, -1),
      nOut = [o1[0] - o0[0], o1[1] - o0[1]];
    const base = Math.min(at.base, at.floors),
      yG = yF + GF,
      yBase = yG + (base - 1) * FH;
    const e0 = trim0 ? 0.25 : 0,
      e1 = trim1 ? 0.25 : 0,
      inLot = pt((u0 + u1) / 2, D / 2); // party walls face away from it
    /* neglect up close (docs/DISTRICTS.md; 00-core/districts.js): the state of the floor at height y; green on a
       fraying terrace (or one forgotten for months) dies brown, green forgotten for years grows wild */
    const flSt = y => ngFloorState(y < yG - 0.1 ? 0 : Math.floor((y - yG) / FH + 0.05) + 1),
      ageD = (districtById(NG.d) || {}).age || 'years',
      green = (key, y) => {
        const st = flSt(y);
        return (st === 1 || ((st === 2 || st === 3) && ageD === 'months')) &&
          (W3.mats.wall[key + 'D'] || W3.mats.roof[key + 'D'])
          ? key + 'D'
          : key;
      },
      wild = y => {
        const st = flSt(y);
        return (st === 2 || st === 3) && ageD !== 'months';
      };
    /* a balcony at floor level y in front of the wall line v: bare steel stubs where the floor is forgotten, boxed in
       with panels on most fraying ones; true where it stays open (the caller adds its railing and pots) */
    const balcony = (pp, ua, ub, v, y, slab, slabTop, th) => {
      const st = flSt(y + 0.5);
      if (st === 2 || st === 3) {
        for (const uu of [ua + 0.25, (ua + ub) / 2, ub - 0.25])
          box('metal', pp, uu - 0.06, uu + 0.06, v - 0.85, v, y - th, y - th + 0.12, 'zincDark');
        return false;
      }
      box(slab, pp, ua, ub, v - 1.15, v, y - th, y, slabTop);
      if (st === 1 && hash2(ua * 1.31 + y, v * 2.7 + NG.seed * 17) < 0.6) {
        wall('boxPanel', pp(ua, v - 1.15), pp(ub, v - 1.15), y, y + 2.6, y);
        wall('boxPanel', pp(ua, v), pp(ua, v - 1.15), y, y + 2.6, y);
        wall('boxPanel', pp(ub, v - 1.15), pp(ub, v), y, y + 2.6, y);
        flat('zincTop', [pp(ua, v - 1.15), pp(ub, v - 1.15), pp(ub, v), pp(ua, v)], y + 2.6);
        return false;
      }
      return true;
    };
    const plK = stairFront ? 'stepRiser' : 'plinth'; // on the stairs the base is the steps' own stone
    wall(plK, F0, F1, y0, yS, yS);
    const gKey0 = at.ground === 'thermG' && len < 6 ? 'tabG' : at.ground, // the bar wants a wide front
      // neglect at street level: a forgotten ground floor is shut, a flooded one walled up (00-core/districts.js)
      gDead = o.inner ? '' : ngGroundKey(gKey0, u0 * 0.37 + F0[0] * 0.011),
      gKey = gDead || gKey0;
    // test hook: W3.ngLog = [] collects [x0, z0, x1, z1, floor height, key] for every shut or walled-up ground floor
    // (and 'scaf' / 'scafNet' with the height of the scaffold's first deck)
    if (gDead && W3.ngLog) W3.ngLog.push([F0[0], F0[1], F1[0], F1[1], yF, gDead]);
    if (sunk) {
      wall(gKey, F0, F1, yS, yS + GF, yS);
      wall('blockStone', F0, F1, yS + GF, yG, yS + GF);
    } else wall(gKey, F0, F1, yF, yG, yF);
    if (yBase > yG) wall(at.wall, F0, F1, yG, yBase, yG);
    wall('plinth', K1, K0, y0, yF, yF);
    wall(at.wall, K1, K0, yF, yBase, yF);
    wall(open1 ? at.wall : at.party, pt(u1 - e1, 0), pt(u1 - e1, D), open1 ? yF : y0, yBase, yF, !open1 && inLot);
    wall(open0 ? at.wall : at.party, pt(u0 + e0, D), pt(u0 + e0, 0), open0 ? yF : y0, yBase, yF, !open0 && inLot);
    if (open1) wall(plK, pt(u1, 0), pt(u1, D), y0, yF, yF);
    if (open0) wall(plK, pt(u0, D), pt(u0, 0), y0, yF, yF);
    // the door in the middle arch (with an even number of bays, the one right of the middle), clear of the stone frame
    if (len > 5) {
      const nA = Math.max(1, Math.round(len / 3.6));
      door(nA % 2 ? F0 : pt(u0 + len / nA, 0), F1, nOut, yS, 2.2, 3.3, 'arcDoor', 0);
      if (o.rome === 'step' || o.rome === 'stack') lotNiche(pt, u0, len, nA, yS); // item 67, 75-street-details.js
      /* on a flight of steps the house stands on its top step, so a door further down the front opened up to 2.4 m over
         the treads (stair walk, 18 Dec 2026): a stone ledge along the wall from the door up to where the steps reach
         its sill, with an iron rail on its open sides */
      if (stairFront) {
        const ud = nA % 2 ? (u0 + u1) / 2 : (u0 + len / nA + u1) / 2,
          bd = stairBayAt(...pt(ud, -0.6), 1.2);
        if (bd && yS - bd.y > 0.3) {
          const bU = stairBayAt(...pt(ud + 1.2, -0.6), 1.2),
            bD = stairBayAt(...pt(ud - 1.2, -0.6), 1.2),
            sg = (bU ? bU.y : -1e9) >= (bD ? bD.y : -1e9) ? 1 : -1;
          let ue = ud;
          for (let k = 0; k < 48; k++) {
            ue += sg * 0.25;
            const b = stairBayAt(...pt(ue, -0.6), 1.2);
            if (!b || b.y >= yS - 0.05) break;
          }
          const ua = ud - sg * 1.3,
            lo = Math.min(ua, ue),
            hi2 = Math.max(ua, ue),
            yLow = bd.y - 0.3,
            W = 0.95,
            // (only where it stays out of the way: one reaching into the street's strip or a zigzag's would block the flight)
            blocks = [0, 0.5, 1].some(t =>
              [-W - 0.4, -W].some(v => {
                const q = pt(lo + (hi2 - lo) * t, v);
                return inRoadStrip(...q) || zigIn(...q);
              })
            );
          if (!blocks) {
            solid(box('stepRiser', pt, lo, hi2, -W, 0, yLow, yS, 'stepTread'), yLow, yS);
            const rail = (p, q) => {
              wall('wkGate', p, q, yS, yS + 1.0, yS);
              wall('bronzeP', p, q, yS + 1.0, yS + 1.06, yS);
              solid([p, q, ...[q, p].map(r => [r[0] + nOut[0] * 0.02, r[1] + nOut[1] * 0.02])], yS, yS + 1.3);
            };
            const uR = ue - sg * 1.5; // the rail stops before the top, where you step off on to the treads
            if ((uR - ua) * sg > 0.3) rail(pt(ua, -W), pt(uR, -W));
            rail(pt(ua, 0), pt(ua, -W));
          }
        }
      }
    }
    const cor = (y, d) => {
      const C0 = pt(u0, -d),
        C1 = pt(u1, -d);
      wall('marble', C0, C1, y - 0.3, y + 0.3, 0);
      flat('travRoof', [F0, F1, C1, C0], y + 0.3);
      flat('travRoof', [F0, F1, C1, C0], y - 0.3);
    };
    cor(yG, 0.35);
    if (yBase > yG + 1) cor(yBase, 0.5);
    reliefBase(pt, u0, u1, at, o, yF, yG, yBase, yS, sunk ? yS + GF : yG);
    // corner sides: an open side faces a street too, so it gets the relief of the front (frames: a along the side wall)
    const sideFr = (u, s) => (s > 0 ? (a, w) => pt(u - w, a) : (a, w) => pt(u + w, D - a));
    if (open0) reliefSide(sideFr(u0 + e0, -1), at.wall, D, yF, yBase, u0 * 1.7 + F0[1], o);
    if (open1) reliefSide(sideFr(u1 - e1, 1), at.wall, D, yF, yBase, u1 * 1.7 + F0[1], o);
    const nb = Math.max(1, Math.round(len / 3.6)),
      bw = len / nb,
      hv = hash2(F0[0] * 0.37 + u0, F0[1] * 0.91);
    const nP = gKey === 'thermG' ? Math.max(1, Math.round(len / BAY.thermG)) : nb; // a bar is two bays wide
    for (let k = 1; k < nP; k++) {
      const u = u0 + (k * len) / nP;
      box('marble', pt, u - 0.34, u + 0.34, -0.32, 0, yS + 0.25, (rfOn(o) ? yG : yBase) - 0.3, 'travRoof');
      const hg = hash2(u * 3.1 + F0[0], F0[1] * 1.3 + k);
      // graffiti on the piers: most in the stacked old town (spray paint), scratched ones near the forum
      const gk = o.rome === 'stack' ? 'stack' : o.formal ? 'forum' : '';
      if (hg < (gk === 'stack' ? 0.34 : gk === 'forum' ? 0.26 : o.rome === 'step' ? 0.14 : 0.24)) {
        const gi = WALLART.grafPick(hash2(hg * 57.3, u * 0.7), gk);
        decal('gfA', pt, u - 0.32, u + 0.32, -0.35, yS + 1.0, yS + 1.64, 0, WALLART.grafUV(gi));
      }
    }
    const dist = o.formal ? 'f' : o.rome === 'step' ? 'm' : 's',
      pool = TRADE_BY[dist];
    if (!o.inner && yBase - yG > 1.6)
      for (let k = 0; k < nb; k++) {
        const hf = hash2(u0 * 7.3 + k * 1.9 + F0[0], F0[1] * 2.1 + k),
          ti = pool[(hf * pool.length) | 0],
          uc = u0 + (k + 0.5) * bw,
          hw = Math.min(bw - 0.9, 2.7) / 2;
        if (hf < (dist === 's' ? 0.04 : 0.18) || hw < 0.6) continue;
        if (o.formal && hf > 0.62 && yBase - yG > 2.4) {
          bannerDecal(
            hash2(uc * 1.3 + F0[1], F0[0] * 0.7),
            pt,
            uc - 0.75,
            uc + 0.75,
            -0.4,
            yBase - 0.3 - Math.min(4.5, yBase - yG - 0.6),
            yBase - 0.3
          );
          box('goldR', pt, uc - 0.95, uc + 0.95, -0.5, 0, yBase - 0.32, yBase - 0.2, null);
          continue;
        }
        // the light rule: trade signs at the Stacked insulae's rate (96 in 100) times the shade's level / 3
        if (hash2(uc * 2.3 + F0[1], F0[0] * 1.1 + k) >= (0.96 * lightK('signs')) / (dist === 's' ? 0.96 : 0.82))
          continue;
        const ya = yG + 0.5;
        decal('trades', pt, uc - hw, uc + hw, -0.06, ya, ya + hw, 0, R2SIGNS.cell('trades', ti));
      }
    if (!o.inner && !sunk && len > 5 && o.rome === 'step' && builtOut) {
      // portico: a colonnade over the pavement, tiled roof, ivy and jasmine hanging from the beam
      const pv = -2.3,
        yb2 = yG - 0.55;
      for (let k = 0; k <= nb; k++) {
        const u = clamp(u0 + k * bw, u0 + 0.45, u1 - 0.45);
        column(pt, u, pv + 0.4, pavementY(pt, u, pv + 0.4, yF), yb2, 0.27);
      }
      wall('marble', pt(u0, pv), pt(u1, pv), yb2, yG + 0.3, 0);
      wall('marble', pt(u0, pv), pt(u0, 0), yb2, yG + 0.3, 0);
      wall('marble', pt(u1, 0), pt(u1, pv), yb2, yG + 0.3, 0);
      flat('loggiaDark', [pt(u0, pv), pt(u1, pv), F1, F0], yb2);
      flat('tile', [pt(u0 - 0.1, pv - 0.25), pt(u1 + 0.1, pv - 0.25), F1, F0], yG + 0.32);
      if (hv < 0.6)
        wall('vine', pt(u0 + 0.2, pv - 0.06), pt(u1 - 0.2, pv - 0.06), yG + 0.3 - 3.3, yG + 0.3, yG + 0.3 - 3.3);
      if (hv > 0.7)
        for (let k = 0; k < nb; k++) {
          const u = u0 + (k + 0.5) * bw;
          box('pot', pt, u - 0.3, u + 0.3, pv + 0.2, pv + 0.8, yG + 0.32, yG + 0.82, k % 2 ? 'flowerR' : 'flowerP');
        }
    }
    if (!o.inner && !sunk && builtOut && len > 4 && (o.rome === 'stack' || o.rome === 'twin')) {
      // gallery arcade: brick arches at street level carrying a public walkway with an iron railing, vines and jasmine
      const gv = -2.4,
        ptL = (u, v) => pt(u0 + u, v),
        sh = new THREE.Shape();
      // the piers go down to the pavement, which falls away from the house floor on a slope
      let dn = 0;
      for (let k = 0; k <= nb; k++) dn = Math.min(dn, pavementY(pt, u0 + k * bw, gv, yF) - yF);
      sh.moveTo(0, dn);
      sh.lineTo(len, dn);
      sh.lineTo(len, GF + 0.3);
      sh.lineTo(0, GF + 0.3);
      sh.lineTo(0, dn);
      let pier = 0; // where the pier now being closed began
      for (let k = 0; k < nb; k++) {
        const x0 = k * bw + 0.45,
          x1 = (k + 1) * bw - 0.45,
          r = (x1 - x0) / 2,
          ys = GF - 0.7 - r;
        if (r < 0.6 || ys < 1.5) continue;
        solid([ptL(pier, gv), ptL(x0, gv), ptL(x0, gv + 0.55), ptL(pier, gv + 0.55)], yF + dn, yG);
        pier = x1;
        const hp = new THREE.Path();
        hp.moveTo(x0, dn);
        hp.lineTo(x1, dn);
        hp.lineTo(x1, ys);
        hp.absarc((x0 + x1) / 2, ys, r, 0, Math.PI, false);
        hp.lineTo(x0, dn);
        sh.holes.push(hp);
      }
      solid([ptL(pier, gv), ptL(len, gv), ptL(len, gv + 0.55), ptL(pier, gv + 0.55)], yF + dn, yG);
      extrudeV(sh, 0.55, ptL, gv, yF, 'brickP');
      flat('travRoof', [pt(u0, gv), pt(u1, gv), F1, F0], yG + 0.3);
      flat('loggiaDark', [pt(u0, gv), pt(u1, gv), F1, F0], yG + 0.28);
      wall('iron', pt(u0, gv), pt(u1, gv), yG + 0.3, yG + 1.35, yG + 0.3);
      if (hv < 0.65)
        wall('vine', pt(u0 + 0.2, gv - 0.06), pt(u1 - 0.2, gv - 0.06), yG + 1.2 - 3.3, yG + 1.2, yG + 1.2 - 3.3);
      if (hv > 0.5)
        for (let k = 0; k < nb; k += 2) {
          const u = u0 + (k + 0.5) * bw;
          box(
            'pot',
            pt,
            u - 0.3,
            u + 0.3,
            gv + 0.15,
            gv + 0.75,
            yG + 0.3,
            yG + 0.8,
            pick(['flowerR', 'flowerP', 'flowerW'], hash2(k, hv))
          );
        }
    }
    flat('travRoof', [F0, F1, K1, K0], yBase);
    solid([F0, F1, K1, K0], y0, yBase);
    // a light well: where lots meet back to back in the middle of a block, the floors above the base stop short of the back
    if (o.well && o.rome === 'step' && !o.inner && D > 13 && !at.mRoof) D -= o.well; // (not under a mitred block's one roof)
    let rem = at.floors - base,
      yb = yBase,
      top = yBase;
    const hz = hash2(u0 * 13.7 + F0[0], F0[1] * 3.1);
    if (o.rome === 'step') {
      // terraces: the remaining floors are shared out evenly over the steps, each step back leaves a garden
      const nT = rem > 0 ? Math.min(maxT + 1, Math.max(1, Math.ceil(rem / 2))) : 0;
      // some blocks turn their upper tiers to an older grid, the same angle across a neighbourhood
      let TURN = 0;
      if (len >= 8 && D >= 9 && hash2(u0 * 3.3 + F0[0], F0[1] * 1.7) < 0.42) {
        const o0 = pt(0, 0),
          o1 = pt(1, 0),
          lotA = Math.atan2(o1[1] - o0[1], o1[0] - o0[0]),
          psi = (hash2(Math.floor(F0[0] / 260), Math.floor(F0[1] / 260) + 7) * Math.PI) / 2;
        let rel = (((psi - lotA) % (Math.PI / 2)) + Math.PI * 2.5) % (Math.PI / 2);
        if (rel > Math.PI / 4) rel -= Math.PI / 2;
        if (Math.abs(rel) < 0.14) rel = (rel < 0 ? -1 : 1) * 0.26;
        TURN = clamp(rel, -0.44, 0.44);
      }
      let prevQ = null;
      for (let k = 1; k <= nT && rem > 0; k++) {
        const tf = Math.ceil(rem / (nT - k + 1)),
          v = Math.min(k, maxT) * o.step,
          vp = Math.min(k - 1, maxT) * o.step;
        const a0 = u0 + (trim0 ? v : 0),
          a1 = u1 - (trim1 ? v : 0);
        if (a1 - a0 < 3 || D - v < 4) break;
        const A = pt(a0, v),
          Bq = pt(a1, v),
          T0 = pt(a0, D),
          T1 = pt(a1, D),
          yt = yb + tf * FH,
          last = rem - tf <= 0,
          key = last && nT > 1 ? at.top : at.tier;
        if (TURN && k >= 2) {
          // a turned tier: the box rotated on the tier below, scaled to stay over it, its corners leaving wedge gardens
          const W = a1 - a0,
            Dd = D - v,
            c = Math.cos(TURN),
            sn = Math.abs(Math.sin(TURN)),
            sc = Math.min(1, (W + 3) / (W * c + Dd * sn), Dd / (W * sn + Dd * c));
          const cu = (a0 + a1) / 2,
            cv2 = (v + D) / 2,
            w2 = (W * sc) / 2,
            d2 = (Dd * sc) / 2,
            R = (x, y) =>
              pt(cu + x * Math.cos(TURN) - y * Math.sin(TURN), cv2 + x * Math.sin(TURN) + y * Math.cos(TURN));
          const P = [R(-w2, -d2), R(w2, -d2), R(w2, d2), R(-w2, d2)];
          if (prevQ) {
            flat('garden', prevQ, yb + 0.04);
            for (let j = 0; j < 4; j++)
              if (hash2(j * 3 + k, a0) > 0.4) {
                const q = prevQ[j],
                  f = frame(q[0], q[1], 0);
                box('pot', f, -0.4, 0.4, -0.4, 0.4, yb, yb + 0.6, pick(['flowerR', 'flowerP', 'hedgeTop'], j + k));
              }
          }
          for (let j = 0; j < 4; j++) wall(key, P[j], P[(j + 1) % 4], yb, yt, yb);
          flat(last ? 'garden' : 'travRoof', P, yt);
          solid(P, yb, yt);
          if (last) roofKitPoly(P, yt, a0 + k);
          else
            for (let j = 0; j < 4; j++) {
              const a = P[j],
                b2 = P[(j + 1) % 4];
              wall('marble', a, b2, yt - 0.5, yt + 0.1, yt - 0.5);
            }
          prevQ = P;
          rem -= tf;
          yb = yt;
          top = yt;
          continue;
        }
        prevQ = [A, Bq, T1, T0];
        wall(key, A, Bq, yb, yt, yb);
        wall(key, T1, T0, yb, yt, yb);
        wall(trim1 ? key : at.party, Bq, T1, yb, yt, yb, !trim1 && inLot);
        wall(trim0 ? key : at.party, T0, A, yb, yt, yb, !trim0 && inLot);
        if (trim1) reliefTier(sideFr(a1, 1), key, v, D, 0, yb, yt, a1 * 1.3 + k, o, -1, false);
        if (trim0) reliefTier(sideFr(a0, -1), key, 0, D - v, 0, yb, yt, a0 * 1.7 + k, o, -1, false);
        // an open loggia of arches across one storey of a taller tier
        const logF = tf >= 3 && hash2(a0 * 2.3 + k, F0[0] * 0.7) < 0.55 ? 1 + ((hash2(k, a1) * (tf - 2)) | 0) : -1;
        reliefTier(pt, key, a0, a1, v, yb, yt, a0 * 1.3 + F0[0], o, logF > 0 && a1 - a0 > 7 ? logF : -1, a1 - a0 > 7);
        if (logF > 0 && a1 - a0 > 7) {
          const yL = yb + logF * FH,
            wL = a1 - a0,
            nA = Math.max(2, Math.round(wL / 3.2)),
            aw = wL / nA,
            sh = new THREE.Shape();
          sh.moveTo(0, 0);
          sh.lineTo(wL, 0);
          sh.lineTo(wL, FH);
          sh.lineTo(0, FH);
          sh.lineTo(0, 0);
          for (let q = 0; q < nA; q++) {
            const x0 = q * aw + 0.45,
              x1 = (q + 1) * aw - 0.45,
              r = (x1 - x0) / 2,
              ys = FH - 0.45 - r;
            if (ys < 1) continue;
            const hp = new THREE.Path();
            hp.moveTo(x0, 0.5);
            hp.lineTo(x1, 0.5);
            hp.lineTo(x1, ys);
            hp.absarc((x0 + x1) / 2, ys, r, 0, Math.PI, false);
            hp.lineTo(x0, 0.5);
            sh.holes.push(hp);
          }
          extrudeV(sh, 0.45, (u, vv) => pt(a0 + u, vv), v - 0.5, yL, 'marble');
          wall('loggiaDark', pt(a0 + 0.2, v - 0.03), pt(a1 - 0.2, v - 0.03), yL, yL + FH, yL);
        }
        if (a1 - a0 > 7) {
          const glassy = key === 'glassR' || key === 'glassRB' || key === 'latTop',
            pk = glassy ? 'bronzeP' : 'marble',
            np = rfBays(key, a0, a1) || Math.max(1, Math.round((a1 - a0) / 4.6)),
            pw = (a1 - a0) / np,
            hb = hash2(a0 * 3.7 + F0[0], k * 11 + F0[1]);
          for (let j = 0; j <= np && !reliefHasPilasters(key, o, yb) && key !== 'razT'; j++) {
            const u = a0 + j * pw;
            box(pk, pt, Math.max(a0, u - 0.3), Math.min(a1, u + 0.3), v - 0.3, v, yb, yt - 0.5, 'travRoof');
          }
          if (!glassy && tf >= 2)
            for (let f = 1; f < tf; f++) {
              if (((f + k) % 2 && hb < 0.6) || f === logF || f === logF + 1) continue;
              const y = yb + f * FH - 0.05;
              for (let j = 0; j < np; j++) {
                if (hash2(j * 5 + f, hb * 91) < 0.35) continue;
                const ua = a0 + j * pw + 0.55,
                  ub = a0 + (j + 1) * pw - 0.55;
                if (ub - ua < 1.6) continue;
                if (!balcony(pt, ua, ub, v, y, 'marble', 'travRoof', 0.22)) continue;
                wall('iron', pt(ua, v - 1.15), pt(ub, v - 1.15), y, y + 1.05, y);
                wall('iron', pt(ua, v), pt(ua, v - 1.15), y, y + 1.05, y);
                wall('iron', pt(ub, v - 1.15), pt(ub, v), y, y + 1.05, y);
                const hf = hash2(j * 3 + f * 7, hb * 13 + k);
                if (hf > 0.45) {
                  box(
                    'pot',
                    pt,
                    ua + 0.15,
                    ua + 0.65,
                    v - 1.0,
                    v - 0.5,
                    y,
                    y + 0.42,
                    green(hf > 0.75 ? 'flowerR' : 'flowerP', y)
                  );
                  if (hf > 0.7)
                    box('pot', pt, ub - 0.65, ub - 0.15, v - 1.0, v - 0.5, y, y + 0.42, green('flowerW', y));
                }
                if (hf < 0.2)
                  wall(green('vine', y), pt(ua, v - 1.2), pt(ub, v - 1.2), y + 1.05 - 3.3, y + 1.05, y + 1.05 - 3.3);
              }
            }
          const C0 = pt(a0, v - 0.45),
            C1 = pt(a1, v - 0.45);
          wall('marble', C0, C1, yt - 0.55, yt, 0);
          flat('travRoof', [A, Bq, C1, C0], yt);
          flat('travRoof', [A, Bq, C1, C0], yt - 0.55);
        }
        if (v > vp + 0.5) {
          const pa0 = u0 + (trim0 ? vp : 0),
            pa1 = u1 - (trim1 ? vp : 0);
          if (!terraceStep(pt, pa0, pa1, vp, v, a0, a1, yb)) {
            const wl = wild(yb + 0.5); // a terrace forgotten for years: the hedge grows over its edge
            flat(
              green('garden', yb + 0.5),
              [pt(pa0 + 0.2, vp + 0.2), pt(pa1 - 0.2, vp + 0.2), pt(a1, v), pt(a0, v)],
              yb + 0.05
            );
            if (pa1 - pa0 > 3)
              box(
                green('hedge', yb + 0.5),
                pt,
                pa0 + 0.5,
                pa1 - 0.5,
                vp + (wl ? -0.1 : 0.3),
                vp + (wl ? 1.6 : 0.95),
                yb,
                yb + (wl ? 1.9 : 0.9),
                green('hedge', yb + 0.5)
              );
          }
          if (pa1 - pa0 > 3 && (wild(yb + 0.5) || hash2(pa0 * 1.7 + k, vp * 3.1 + F0[1]) < 0.6))
            wall(
              green('vine', yb + 0.5),
              pt(pa0 + 0.4, vp - 0.05),
              pt(pa1 - 0.4, vp - 0.05),
              yb + 0.9 - (wild(yb + 0.5) ? 6.6 : 3.3),
              yb + 0.9,
              yb + 0.9 - 3.3
            );
        }
        const paved = last && ROME && GROUND_OVR === null && !lawnHere(A, yt);
        if (paved) flatUV('cotto', [A, Bq, T1, T0], yt);
        else flat(last ? 'garden' : 'travRoof', [A, Bq, T1, T0], yt);
        solid([A, Bq, T1, T0], yb, yt);
        if (last && a1 - a0 > 5 && D - v > 5 && !at.mRoof) {
          const hk = hash2(a0 * 1.3 + F0[0], D * 2.1 + F0[1]),
            c = 0.35,
            pad = craftRoof(pt, a0 + 0.6, a1 - 0.6, v + 0.6, D - 0.6, yt, 3.7); // a roof deck or a perch (12-craft-spots.js)
          for (const [p0, p1, q0, q1] of [
            [a0 - c, a1 + c, v - c, v + 0.4],
            [a0 - c, a1 + c, D - 0.4, D + c],
            [a0 - c, a0 + 0.4, v, D],
            [a1 - 0.4, a1 + c, v, D]
          ])
            box('marble', pt, p0, p1, q0, q1, yt - 0.02, yt + 0.6, 'travRoof');
          for (const [P0, P1] of [
            [pt(a0 + 0.25, v + 0.25), pt(a1 - 0.25, v + 0.25)],
            [pt(a1 - 0.25, v + 0.25), pt(a1 - 0.25, D - 0.25)],
            [pt(a0 + 0.25, D - 0.25), pt(a0 + 0.25, v + 0.25)]
          ]) {
            wall('marble', P0, P1, yt + 0.12, yt + 1.0, yt);
            wall('marble', P1, P0, yt + 0.12, yt + 1.0, yt);
          }
          const W = a1 - a0,
            Dd = D - v;
          if (pad) {
            // the roof holds a landing deck or a skiff perch instead
          } else if (hk < 0.38) {
            // a little pavilion at the back: a room on the roof with a tiled top
            const w = Math.min(5.5, W * 0.4),
              d = Math.min(4.2, Dd * 0.45),
              pu = hk < 0.19 ? a1 - 1 - w : a0 + 1;
            box(pick(['ochreR', 'terraR', 'travR'], hk * 7), pt, pu, pu + w, D - 1 - d, D - 1, yt, yt + 3.1, 'tile');
            if (ROME && GROUND_OVR === null) {
              // a hipped roof of coppi and a chimney
              hipRoof(pt, pu - 0.3, pu + w + 0.3, D - 1.3 - d, D - 0.7, yt + 3.1, 0.45);
              rfPut(RO.chim, pt, pu + w - 0.8, D - 1.8, yt + 2.5, 1, 0.9, 1, null);
            } else box('tile', pt, pu - 0.3, pu + w + 0.3, D - 1.3 - d, D - 0.7, yt + 3.1, yt + 3.35, 'tile');
            door(
              pt(pu + w * 0.3, D - 1 - d - 0.02),
              pt(pu + w * 0.7, D - 1 - d - 0.02),
              [pt(0, -1)[0] - pt(0, 0)[0], pt(0, -1)[1] - pt(0, 0)[1]],
              yt,
              1.2,
              2.2,
              'arcDoor',
              0
            );
          } else if (hk < 0.75) {
            // a pergola with vines over a seat
            const w = Math.min(6, W * 0.5),
              d = Math.min(3.6, Dd * 0.45),
              pu = a0 + 1 + (W - w - 2) * hash2(hk, 3),
              pv = v + 1.4;
            for (const [u, vv] of [
              [pu, pv],
              [pu + w, pv],
              [pu, pv + d],
              [pu + w, pv + d]
            ])
              box('bronzeP', pt, u - 0.1, u + 0.1, vv - 0.1, vv + 0.1, yt, yt + 2.6, 'bronzeR');
            for (let u = pu; u <= pu + w + 0.01; u += 1.2)
              box('bronzeP', pt, u - 0.05, u + 0.05, pv - 0.2, pv + d + 0.2, yt + 2.6, yt + 2.72, 'hedgeTop');
            wall('vine', pt(pu, pv + d), pt(pu + w, pv + d), yt + 0.2, yt + 2.6, yt + 0.2);
            box('marble', pt, pu + 0.6, pu + w - 0.6, pv + d - 0.6, pv + d - 0.1, yt, yt + 0.45, 'travRoof');
          } else {
            // planters and a pair of small trees
            for (let u = a0 + 1.5; u < a1 - 1; u += 2.2)
              box(
                'pot',
                pt,
                u - 0.35,
                u + 0.35,
                v + 0.6,
                v + 1.2,
                yt,
                yt + 0.5,
                green(pick(['flowerR', 'flowerP', 'flowerW'], u * 0.37 + hk), yt + 0.5)
              );
            for (const u of [a0 + 2, a1 - 2]) {
              const f = (uu, vv) => pt(u + uu, (v + D) / 2 + vv);
              loft(
                [ring(f, 0, 0, 0.6, 8, yt), ring(f, 0, 0, 0.9, 8, yt + 1.5), ring(f, 0, 0, 0.05, 8, yt + 5)],
                green('hedge', yt + 0.5),
                green('hedgeTop', yt + 0.5),
                yt,
                false
              );
              box('pot', f, -0.6, 0.6, -0.6, 0.6, yt, yt + 0.6, 'hedgeTop');
            }
          }
        }
        rem -= tf;
        yb = yt;
        top = yt;
      }
      if (top > yBase + 6 && hz > 0.55 && !TURN && !at.mRoof) {
        const v = Math.min(maxT, Math.max(1, nT)) * o.step + 1.5,
          a0 = u0 + 1.5 + (trim0 ? v : 0),
          a1 = u1 - 1.5 - (trim1 ? v : 0);
        if (a1 - a0 > 4 && D - v > 5)
          box('glassR', pt, a0, a0 + Math.min(6, a1 - a0 - 1), v, Math.min(D - 1, v + 5), top, top + 3, 'tile');
      }
    } else if (rem > 0) {
      // stacked and twin insulae: straight up, balconies, AC boxes, shacks and masts on the roof
      const v0 = o.rome === 'twin' ? 0.6 : 0,
        yt = yb + rem * FH;
      top = yt;
      // its cornice broken by the top floor's state: chipped, made safe on a third of the fraying, fallen when forgotten for years
      const stT = flSt(yt - 1),
        crK =
          stT === 1
            ? hash2(F0[0] * 0.21 + 3.3, F0[1] * 0.17) < 0.33
              ? 3
              : 1
            : stT === 2 || stT === 3
              ? ageD === 'months'
                ? 1
                : 2
              : 0;
      const A = pt(u0 + (trim0 ? v0 : 0), v0),
        Bq = pt(u1 - (trim1 ? v0 : 0), v0);
      wall(at.tier, A, Bq, yb, yt, yb);
      reliefTier(pt, at.tier, u0 + (trim0 ? v0 : 0), u1 - (trim1 ? v0 : 0), v0, yb, yt, u0 * 1.3 + F0[0], o, -1, false);
      wall(at.tier, K1, K0, yb, yt, yb);
      wall(trim1 || open1 ? at.tier : at.party, Bq, K1, yb, yt, yb, !(trim1 || open1) && inLot);
      wall(trim0 || open0 ? at.tier : at.party, K0, A, yb, yt, yb, !(trim0 || open0) && inLot);
      if ((trim1 || open1) && !(trim1 && v0 > 0)) {
        reliefTier(sideFr(u1, 1), at.tier, v0, D, 0, yb, yt, u1 * 1.3 + F0[1], o, -1, false);
        reliefCrown(sideFr(u1, 1), v0, D, 0, yt, u1 * 1.3, o, crK);
      }
      if ((trim0 || open0) && !(trim0 && v0 > 0)) {
        reliefTier(sideFr(u0, -1), at.tier, 0, D - v0, 0, yb, yt, u0 * 1.7 + F0[1], o, -1, false);
        reliefCrown(sideFr(u0, -1), 0, D - v0, 0, yt, u0 * 1.7, o, crK);
      }
      solid([A, Bq, K1, K0], yb, yt);
      reliefCrown(pt, u0 + (trim0 ? v0 : 0), u1 - (trim1 ? v0 : 0), v0, yt, u0 * 1.3 + F0[0], o, crK);
      // a roof deck or a skiff perch (12-craft-spots.js), or else the roof's own dressing
      // (a mitred block's one roof of coppi goes on later, 10-lots.js mitreRoofs)
      const roofed =
        at.mRoof ||
        craftRoof(pt, u0 + (trim0 ? v0 : 0) + 0.5, u1 - (trim1 ? v0 : 0) - 0.5, v0 + 0.5, D - 0.5, yt, 1.9, true) ||
        roofTop(pt, u0 + (trim0 ? v0 : 0), u1 - (trim1 ? v0 : 0), v0, D, yt, at, [A, Bq, K1, K0], nOut);
      if (!roofed) flat('grey', [A, Bq, K1, K0], yt);
      const gallery = innerGallery(pt, u0, u1, yb, rem, FH, o, F0);
      for (let f = 1; f < rem && !gallery; f += 2) {
        const y = yb + f * FH,
          hb = hash2(f * 7 + u0, F0[0] + F0[1]);
        if (hb < 0.35) continue;
        const ua = u0 + 0.8 + hb * len * 0.3,
          ub = Math.min(u1 - 0.8, ua + 2.5 + hb * 4);
        if (ub - ua < 1.5) continue;
        if (!balcony(pt, ua, ub, v0 + 0.05, y, 'concR', 'grey', 0.25)) continue;
        wall('iron', pt(ua, v0 - 1.1), pt(ub, v0 - 1.1), y, y + 1, y);
        if (hb > 0.8 && ub + 1.2 < u1) box('metal', pt, ub + 0.3, ub + 1.1, v0 - 0.6, v0, y + 0.6, y + 1.3, 'grey');
      }
      if (!roofed) {
        const nr = 1 + ((hz * 3) | 0);
        for (let r = 0; r < nr; r++) {
          const hr = hash2(r * 31 + u0, F0[1] * 7 + r),
            w = 2.5 + hr * Math.min(5, len * 0.4),
            d = 2.5 + hash2(r, hr * 99) * Math.min(5, D * 0.4);
          const ua = u0 + 0.6 + (len - w - 1.2) * hash2(r * 5.1, hr),
            va = v0 + 0.6 + (D - v0 - d - 1.2) * hash2(hr, r * 3.3);
          if (ua < u0 || va < v0 || len - w < 1.2) continue;
          box(
            pick(['brickR', 'concR2', 'glassR', 'terraR'], hr),
            pt,
            ua,
            ua + w,
            va,
            va + d,
            yt,
            yt + 2.6 + hr * 2.5,
            pick(['tile', 'grey', 'garden'], hash2(hr, 5))
          );
        }
        if (hz > 0.4) {
          const um = (u0 + u1) / 2,
            vm = (v0 + D) / 2;
          box('metal', pt, um - 0.12, um + 0.12, vm - 0.12, vm + 0.12, yt, yt + 6 + hz * 8, 'dark');
        }
      }
      if (o.rome === 'twin') {
        const t1 = pt(1, 0);
        W3.rbr.push({
          c: pt((u0 + u1) / 2, v0),
          n: nOut,
          t: [t1[0] - o0[0], t1[1] - o0[1]],
          y0: yBase + FH,
          y1: yt - 3,
          yF: yG + 2,
          used: 0
        });
      }
    }
    /* scaffolding across the fraying floors of the front (about one run in three), hung from brackets above a
       portico, standing on the pavement otherwise; a green debris net over half of it on some */
    if (!o.inner && len > 4 && NG.d) {
      const flat0 = o.rome === 'stack' || o.rome === 'twin',
        nF = Math.round(((flat0 ? top : yBase) - yG) / FH);
      for (let f = 1; f <= nF; f++) {
        if (ngFloorState(f) !== 1) continue;
        let g = f;
        while (g + 1 <= nF && ngFloorState(g + 1) === 1) g++;
        const hs = hash2(u0 * 0.71 + f * 3.1 + F0[0] * 0.013, F0[1] * 0.017 + NG.seed * 9);
        if (hs < 0.36) {
          const ua = u0 + 0.3,
            ub = u1 - 0.3,
            ya = yG + (f - 1) * FH,
            yt2 = yG + g * FH + 1.1,
            yp = !builtOut && f <= 2 ? yS : ya - 0.6,
            n = Math.max(2, Math.round((ub - ua) / 2.4) + 1);
          if (W3.ngLog) W3.ngLog.push([...pt(ua, 0), ...pt(ub, 0), ya, 'scaf' + (hs < 0.16 ? 'Net' : '')]);
          for (let i = 0; i < n; i++) {
            const u = ua + ((ub - ua) * i) / (n - 1);
            for (const v of [-0.25, -1.25]) box('scafTube', pt, u - 0.03, u + 0.03, v - 0.03, v + 0.03, yp, yt2, null);
          }
          for (let y = ya; y <= yG + g * FH + 0.01; y += FH) {
            box('scafPlank', pt, ua, ub, -1.3, -0.2, y - 0.06, y, 'scafPlank');
            box('scafTube', pt, ua, ub, -1.28, -1.22, y + 1.0, y + 1.06, null);
            box('scafTube', pt, ua, ub, -1.28, -1.22, y + 0.5, y + 0.54, null);
          }
          if (hs < 0.16) {
            const um = ua + (ub - ua) * (0.3 + 0.4 * hash2(hs * 7, 3));
            wall('scafNet', pt(ua, -1.34), pt(um, -1.34), ya, yt2, ya);
          }
        }
        f = g;
      }
    }
    /* nature taking it back (the walls' ivy and moss are in the shader, neglect-light.js ngGrow): bushes on the ledges
       of floors the ivy has reached after years, weeds at the foot of the wall and moss on the pavement, trees on the
       roof of a house forgotten for decades */
    if (!o.inner && len > 4 && NG.d) {
      const flat0 = o.rome === 'stack' || o.rome === 'twin'; // straight fronts get ledge bushes and roof trees
      const v0 = o.rome === 'twin' ? 0.6 : 0,
        nF = Math.round((top - yG) / FH),
        bush = (u, v, y) => {
          if (W3.ngLog) W3.ngLog.push([...pt(u - 3.1, v), ...pt(u + 3.1, v), y, 'bush']);
          wall('ngLeaf', pt(u - 0.8, v), pt(u + 0.8, v), y - 0.1, y + 1.5, y - 0.1);
          wall('ngLeaf', pt(u, v - 1.2), pt(u, v + 0.4), y - 0.1, y + 1.5, y - 0.1);
        },
        g0 = ngGrowth(0);
      if (W3.ngLog && g0) W3.ngLog.push([...pt(u0, v0), ...pt(u1, v0), yS, 'weeds' + (builtOut ? 'X' : '')]);
      for (let f = 1; flat0 && f < nF; f++) {
        const gr = ngGrowth(f);
        if (!gr || gr[2] < 2 || (f - gr[1]) * FH > gr[0] * 0.8) continue;
        for (let u = u0 + 1.0; u < u1 - 1.0; u += 1.8) {
          const hb = hash2(u * 0.61 + F0[0] * 0.03 + f * 1.7, F0[1] * 0.05 + f * 0.37);
          if (hb < (gr[2] > 2.5 ? 0.8 : 0.45)) bush(u + (hb - 0.4) * 1.5, v0 - 0.32, yG + (f - 1) * FH + 0.05);
        }
      }
      if (g0) {
        // weeds along the foot of the front, moss over the pavement after years
        for (let u = u0 + 0.2; u < u1 - 0.2; u += 0.8)
          if (hash2(u * 1.3 + F0[0] * 0.07, F0[1] * 0.07) < (g0[2] > 1.5 ? 0.95 : 0.55))
            wall(
              'ngWeed',
              pt(u, v0 - 0.12 - 0.3 * hash2(u, 3)),
              pt(u + 1.1, v0 - 0.12 - 0.3 * hash2(u, 4)),
              yS,
              yS + (g0[2] > 2.5 ? 1.1 : g0[2] > 1.5 ? 0.75 : 0.45),
              yS
            );
        if (g0[2] > 2.5)
          for (let u = u0 + 0.8; u < u1 - 0.8; u += 2.6)
            if (hash2(u * 0.9, F0[1] * 0.3) < 0.5 && ngOut(u, v0, 1.9) >= 1.9) bush(u, v0 - 0.6, yS);
        // the moss stops short of the carriageway (the street check counts it as standing in the road)
        const mD = Math.min(ngOut(u0 + 0.3, v0, 3.6), ngOut((u0 + u1) / 2, v0, 3.6), ngOut(u1 - 0.3, v0, 3.6));
        if (g0[2] > 1.5 && mD > 0.5)
          flatUV('ngMoss', [pt(u0, v0 - 0.05), pt(u1, v0 - 0.05), pt(u1, v0 - mD), pt(u0, v0 - mD)], yS + 0.04);
      }
      const gT = ngGrowth(nF - 1);
      if (
        flat0 &&
        gT &&
        gT[2] > 1.5 &&
        top - yG > 3 &&
        D > 5 &&
        (gT[2] > 2.5 || hash2(F0[0] * 0.3, F0[1] * 0.7) < 0.45)
      ) {
        // a tree or two rooted in the roof
        const n = gT[2] > 2.5 ? Math.max(2, Math.min(4, Math.round((u1 - u0) / 5))) : 1;
        for (let i = 0; i < n; i++) {
          const u = u0 + (u1 - u0) * ((i + 0.3 + 0.4 * hash2(i, F0[0])) / n),
            v = v0 + 2 + (D - v0 - 4) * hash2(F0[1], i),
            h = (gT[2] > 2.5 ? 4.5 : 3) + 4 * hash2(u, v);
          box('ngBark', pt, u - 0.12, u + 0.12, v - 0.12, v + 0.12, top, top + h * 0.6, null);
          for (let k = 0; k < 7; k++) {
            const a = k * 2.4 + hash2(u, k) * 2,
              r = k ? h * (0.12 + 0.18 * hash2(k, v)) : 0;
            bush(u + Math.cos(a) * r, v + Math.sin(a) * r, top + h * (0.45 + 0.25 * hash2(v, k)) - (k ? 0.3 : 0));
          }
        }
      }
    }
    /* hidden life (docs/DISTRICTS.md): in one forgotten house in four (the ones whose windows show a sliver of light at
       night, HIDDEN_LIFE) someone moved in, and who depends on how long ago the state let go: scavengers after months
       (a rope and a crate down to a cart, a torch), people hiding after years (stove pipes, laundry; tarps in the
       shader), rebels after decades (a lit side door with their mark, a lookout's shelter on the roof) */
    if (!o.inner && len > 5 && NG.d && Math.fround(NG.seed) < HIDDEN_LIFE && !W3.ngOff) {
      const flatF = o.rome === 'stack' || o.rome === 'twin',
        v0 = o.rome === 'twin' ? 0.6 : 0,
        nF = Math.round(((flatF ? top : yBase) - yG) / FH),
        dead = [];
      for (let f = 0; f < nF; f++) if (flSt(yG + (f - 1) * FH + 0.5) >= 2) dead.push(f);
      const ag = ageD === 'months' ? 1 : ageD === 'decades' ? 3 : 2,
        hl = (k, j) => hash2(F0[0] * 0.17 + k * 1.3, F0[1] * 0.19 + j * 0.7),
        fy = f => (f ? yG + (f - 1) * FH : yS);
      if (dead.length && W3.ngLog) W3.ngLog.push([...pt(u0, v0), ...pt(u1, v0), fy(dead[0]), 'life' + ag]);
      if (dead.length && ag === 1) {
        const fT = dead[dead.length - 1],
          u = u0 + len * (0.25 + 0.5 * hl(1, 1)),
          yT = fy(fT) + 1.2;
        box('ngPipe', pt, u - 0.05, u + 0.05, v0 - 1.0, v0, yT + 0.6, yT + 0.7, null); // a beam out of the window
        box('ngRope', pt, u - 0.035, u + 0.035, v0 - 0.99, v0 - 0.92, yS, yT + 0.6, null);
        if (W3.ngLog) W3.ngLog.push([...pt(u - 3.1, v0), ...pt(u + 3.1, v0), yS, 'pRope']);
        const yc = yS + (yT - yS) * (0.3 + 0.4 * hl(2, 1));
        box('scafPlank', pt, u - 0.55, u + 0.55, v0 - 1.5, v0 - 0.45, yc - 0.8, yc, 'scafPlank'); // the crate on the rope
        if (!builtOut && ngOut(u + 0.6, v0, 2.7) >= 2.7 && ngOut(u + 2.8, v0, 2.7) >= 2.7) {
          box('scafPlank', pt, u + 0.6, u + 2.8, v0 - 2.6, v0 - 1.2, yS + 0.55, yS + 1.0, 'scafPlank'); // the cart
          box('ngCore', pt, u + 0.9, u + 2.3, v0 - 2.3, v0 - 1.5, yS + 1.0, yS + 1.6, null); // its load of scrap
          for (const [a, b] of [
            [u + 0.9, v0 - 2.65],
            [u + 0.9, v0 - 1.15],
            [u + 2.5, v0 - 2.65],
            [u + 2.5, v0 - 1.15]
          ])
            box('ngPipe', pt, a - 0.3, a + 0.3, b - 0.05, b + 0.05, yS, yS + 0.6, null);
        }
        const fw = dead[Math.floor(hl(3, 1) * dead.length)];
        if (fw)
          box(
            'ngGlow',
            pt,
            u0 + len * hl(4, 1) - 0.15,
            u0 + len * hl(4, 1) + 0.15,
            v0 - 0.3,
            v0 - 0.05,
            fy(fw) + 1.0,
            fy(fw) + 1.45,
            null
          );
      }
      if (dead.length && ag === 2) {
        for (let k = 0; k < 2; k++) {
          const f = dead[Math.floor(hl(5, k) * dead.length)];
          if (!f) continue;
          const u = u0 + 1 + (len - 2) * hl(6, k),
            y = fy(f) + 1.6;
          box('ngPipe', pt, u - 0.08, u + 0.08, v0 - 0.6, v0, y, y + 0.16, null);
          box('ngPipe', pt, u - 0.08, u + 0.08, v0 - 0.6, v0 - 0.44, y, y + 2.2, 'ngPipe');
          box('ngPipe', pt, u - 0.16, u + 0.16, v0 - 0.68, v0 - 0.36, y + 2.2, y + 2.3, 'ngPipe');
        }
        const f = dead[Math.floor(hl(7, 1) * dead.length)];
        if (f && len > 6) {
          const y = fy(f) + 2.3;
          box('ngRope', pt, u0 + 0.8, u1 - 0.8, v0 - 0.62, v0 - 0.6, y, y + 0.02, null);
          wall('ngCloth', pt(u0 + 0.8, v0 - 0.61), pt(u1 - 0.8, v0 - 0.61), y - 1.0, y, y - 1.0);
        }
      }
      if (ag === 3) {
        // the side door at the foot of the front, lit, the crossed-out eye beside it
        const u = u0 + 0.5;
        box('scafPlank', pt, u, u + 1.0, v0 - 0.46, v0 - 0.36, yS, yS + 2.1, null); // a plank door, out past the arch frames
        box('ngGlow', pt, u + 0.35, u + 0.65, v0 - 0.8, v0 - 0.46, yS + 2.2, yS + 2.5, null);
        wall('ngEye', pt(u + 1.15, v0 - 0.48), pt(u + 2.55, v0 - 0.48), yS + 0.9, yS + 2.3, yS + 0.9);
        if (W3.ngLog) W3.ngLog.push([...pt(u - 2, v0), ...pt(u + 4.2, v0), yS, 'pDoor']);
        if (flatF && D > 5) {
          // a lookout's shelter on the roof's front edge: four poles, a blue tarp, a lamp
          const a = u0 + len * (0.2 + 0.5 * hl(8, 1)),
            t = top;
          for (const [pu, pv] of [
            [a, v0 + 0.5],
            [a + 2.6, v0 + 0.5],
            [a, v0 + 3.1],
            [a + 2.6, v0 + 3.1]
          ])
            box('ngPipe', pt, pu - 0.06, pu + 0.06, pv - 0.06, pv + 0.06, t, t + (pv < v0 + 1 ? 2.4 : 2.0), null);
          box('ngTarpB', pt, a - 0.15, a + 2.75, v0 + 0.35, v0 + 3.25, t + 2.3, t + 2.36, 'ngTarpB');
          wall('ngTarpB', pt(a + 2.6, v0 + 3.12), pt(a, v0 + 3.12), t + 0.3, t + 2.0, t + 0.3); // a tarp at its back
          box('ngGlow', pt, a + 1.15, a + 1.45, v0 + 1.65, v0 + 1.95, t + 1.7, t + 2.0, null);
          if (W3.ngLog) W3.ngLog.push([...pt(a - 1.8, v0), ...pt(a + 4.4, v0), t, 'pLook']);
        }
      }
    }
    if (o.inner) innerCourt(pt, u0, u1, D, yF, yG, yBase, top, at, o, F0);
    // a blade sign standing out from the front, the trade's name in neon letters
    const signP = 0.85 * lightK('signs'); // the light rule (was 0.85 stacked, 0.45 stepped, 0.3 formal)
    if (!o.inner && !gDead && len > 5 && top - yG > 6 && hash2(u1 * 1.7 + F0[1], F0[0] * 0.3) < signP) {
      const ti = pool[(hash2(F0[0] * 9.1, u0 * 3.3) * pool.length) | 0],
        us = u0 + 0.7,
        sv0 = o.rome === 'step' && builtOut ? -2.7 : -0.45,
        sv1 = sv0 - 1.3,
        // 2.6 m clear over the street under its outer edge, which on a steep street can lie above the floor
        ys0 = Math.max(
          yG + 1.4,
          pavementY(pt, us, sv1 - 0.3, yG + 12) + 2.6,
          pavementY(pt, us + 0.14, sv1 - 0.3, yG + 12) + 2.6
        ),
        ys1 = Math.min(ys0 + Math.min(5.2, top - yG - 2), top - 0.6);
      if (ys1 > ys0 + 1.8) {
        const A = pt(us, sv0),
          B = pt(us, sv1),
          A2 = pt(us + 0.14, sv0),
          B2 = pt(us + 0.14, sv1);
        // the letters read the right way from both sides; a lot whose frame is turned the other way (v toward the left of
        // u: about one lot in twelve) had them mirrored (stair walk, 18 Dec 2026, the top of stair 4)
        const mir = (B[0] - A[0]) * (A2[1] - A[1]) - (B[1] - A[1]) * (A2[0] - A[0]) < 0,
          [cl, c1, cr, c3] = R2SIGNS.cell('blades', ti),
          c0 = mir ? cr : cl,
          c2 = mir ? cl : cr,
          bk2 = movingNeonKey('blades', hash2(F0[0] * 4.3 + u0, F0[1] * 2.9));
        quad(bk2, P3(A, ys0), P3(B, ys0), P3(B, ys1), P3(A, ys1), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
        quad(bk2, P3(B2, ys0), P3(A2, ys0), P3(A2, ys1), P3(B2, ys1), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
        avoidBlade(A, B, ys0, ys1);
        wall('metal', B, B2, ys0, ys1, ys0);
        flat('grey', [A, B, B2, A2], ys1);
        flat('grey', [A, B, B2, A2], ys0);
        box(
          'metal',
          pt,
          us - 0.06,
          us + 0.2,
          sv0 + 0.2,
          sv0 - 0.02 + (sv0 < -1 ? 2.4 : 0.4),
          ys1 - 0.4,
          ys1 - 0.2,
          null
        );
      }
    }
    if (at.band && !gDead) neonQuad(at.band, pt(u0 + 0.4, -0.37), pt(u1 - 0.4, -0.37), yG - 0.62, yG - 0.42);
    /* a neon shop board under the cornice: a Latin trade word in magenta, cyan or acid green tube, and a pool of the
       same colour on the pavement at night (walkthrough of 19 Dec 2026, idea 1). About 2 lots in 5 in the Stacked
       insulae, fewer where the light rule allows less neon, none in the Villas or the Academy. */
    const hN = hash2(u0 * 2.9 + F0[1] * 0.37, F0[0] * 0.71 + 13);
    if (!o.inner && !sunk && !builtOut && !gDead && len > 4.5 && GF > 3 && hN < 0.4 * lightK('neon')) {
      const ci = (hash2(F0[0] * 3.7, u1 * 1.3 + 2) * R2SIGNS.FASC_N) | 0,
        bw = Math.min(len - 2, 3.4 + hN * 6),
        uc = (u0 + u1) / 2 + 0.3,
        yb1 = yG - (at.band ? 0.72 : 0.42),
        yb0 = yb1 - Math.min(0.9, bw * 0.19);
      decal(
        movingNeonKey('fascN', (hN * 7.7) % 1).slice(2),
        pt,
        uc - bw / 2,
        uc + bw / 2,
        -0.75,
        yb0,
        yb1,
        0,
        R2SIGNS.cell('fascN', ci)
      );
      if (W3.fascLog) W3.fascLog.push([...pt(uc + 2, -7), ...pt(uc, 0), yS]);
      box('metal', pt, uc - bw / 2 - 0.04, uc + bw / 2 + 0.04, -0.79, -0.02, yb1, yb1 + 0.05, null); // its hood, out over the door's lamp
      const sp = ['spillM', 'spillC', 'spillG'][ci % 3];
      // the pool lies on the street, corner by corner: on a sloping alley a level pool at the door's height floated
      // up to 2 m over the road (street check, 20 Dec 2026)
      const ys = (u, v) => P3(pt(u, v), pavementY(pt, u, v, yS + 3) + 0.06);
      quad(
        'R:' + sp,
        ys(uc - bw / 2 - 1.2, -0.3),
        ys(uc + bw / 2 + 1.2, -0.3),
        ys(uc + bw / 2 + 1.2, -3.6),
        ys(uc - bw / 2 - 1.2, -3.6),
        [0, 0.98],
        [1, 0.98],
        [1, 0.02],
        [0, 0.02]
      );
    }
    {
      const t1 = pt(1, 0);
      // the party walls, for dressing where they stand above a lower neighbour (partyDress, 36-roofs.js)
      partyNote(pt, u0, -1, D, yF, top, o.rome !== 'step' && !open0 && !trim0);
      partyNote(pt, u1, 1, D, yF, top, o.rome !== 'step' && !open1 && !trim1);
      W3.ranch.push({
        c: pt((u0 + u1) / 2, 0),
        n: nOut,
        t: [t1[0] - o0[0], t1[1] - o0[1]],
        w: len,
        yF,
        yG,
        top,
        kind: o.rome,
        zt: LIGHT.z
      });
    }
  };
