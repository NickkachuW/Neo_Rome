  /* ================= Facade relief: real depth on the Roman street fronts =================
     The windows, arches and pilasters of the Roman walls are painted (wallTex, arcR). On the street fronts of Roman lots
     the painted features get projecting stone on top: window surrounds, sills, lintels with keystones, open shutters,
     flower boxes, string courses and a cornice on the base; pilasters, archivolts and entablatures on the arched tiers;
     on every wall painted with the shop arches (arcR, at any height, wherever wall() draws it) a bold stone frame built
     out from the wall: pilasters, imposts, an archivolt with a keystone, a cornice. Everything is instanced: one geometry per piece type, the transforms
     are collected while the lots are built and drawn by reliefFlush at the end of buildBuildings.
     Piece geometry is modelled in metres for a nominal bay and floor and stretched along the wall to the real bay
     (the stretch is at most a few per cent, so the normals stay right). Local axes: x along the wall, y up, z into
     the block (the wall face at z = 0, so relief lies at z < 0); the back faces against the wall are left out.
     How the paint maps to the wall: wall() gives u in metres from the wall's start, stretched so a whole number of bays
     fits, v = height above yRef; a texture tile is 8 bays by 8 floors, canvas row 0 at the top of the tile, so the
     bottom floor of the tile starts at yRef. Window cells are 64 px: the punched window's glass x 17..47, y 12..50
     (from the cell's top), its sill y 50..53. */
  const RF = {
    kit: [],
    arch: [],
    arcP: [],
    arcV: [],
    pil: [],
    stone: [],
    shut: [],
    fbox: [],
    bloom: [],
    lite: [],
    crown: []
  };
  const RF_FH = 3.3; // the floor height painted on every Roman wall (walls[k].fh)
  /* Relief only up to RF_H above the lot's street; higher up the paint alone carries the facade (agreed: geometry on the
     lower floors, the texture higher up, to hold the triangle count). rfTop is set by reliefBase for the tiers above:
     a terrace tier gets relief whole if it starts under rfTop, a straight tier of the old town is cut at rfTop. */
  const RF_H = 24;
  let rfTop = Infinity;
  const rfOn = o => ROME && GROUND_OVR === null && !o.inner;
  // one instance: where the piece's origin goes (u along the wall at depth v, height y), its stretch, and a tint
  const rfPut = (list, pt, u, v, y, sx, sy, sz, col) => {
    const P = pt(u, v),
      o0 = pt(0, 0),
      o1 = pt(0, -1); // (in front of the street line: a mitred lot's frame is only scaled behind it)
    list.push([P[0], y, P[1], Math.atan2(o0[0] - o1[0], o0[1] - o1[1]), sx, sy, sz, col]);
  };
  // a stone band along the wall from u0 to u1: y0..y1 high, standing d proud of the face at v
  const rfBand = (pt, u0, u1, v, y0, y1, d, col) => rfPut(RF.stone, pt, (u0 + u1) / 2, v, y0, u1 - u0, y1 - y0, d, col);
  // stone tint: fresh travertine, or weathered on old ground
  const rfStone = (seed, old) => {
    const k = 0.97 + 0.06 * hash2(seed * 3.7, 11.3);
    return old ? [0.8 * k, 0.77 * k, 0.71 * k] : [k, k * 0.99, k * 0.97];
  };
  const SHUTTER = [
    [0.24, 0.42, 0.22],
    [0.2, 0.36, 0.2],
    [0.3, 0.45, 0.26],
    [0.36, 0.3, 0.2],
    [0.22, 0.38, 0.36]
  ];
  const BLOOM = [
    [0.85, 0.12, 0.16],
    [0.9, 0.3, 0.45],
    [0.95, 0.92, 0.86],
    [0.75, 0.15, 0.5],
    [0.95, 0.55, 0.12]
  ];
  /* Punched windows (brickR, travR, ochreR, terraR and their old versions) between y0 and y1 of a wall from u0 to u1
     at depth v, painted from yRef. skip(uc, y) leaves a window out (a sign hangs over it). String courses at the floor
     lines inside the stretch. */
  /* lite: the floors above the relief cap, only sills and lintels and shutters on fewer windows (no string courses,
     surrounds or flower boxes), to hold the triangle count on the tall tiers */
  const reliefPunched = (pt, key, u0, u1, v, yRef, y0, y1, seed, skip, lite) => {
    const len = u1 - u0,
      bay = BAY[key] || 3,
      nb = Math.max(1, Math.round(len / bay)),
      bw = len / nb,
      sx = bw / 3,
      old = key.endsWith('O'),
      st = rfStone(seed, old),
      hs = hash2(seed * 1.31, 7.7),
      shutP = hs < 0.2 ? 0 : 0.35 + 0.5 * hash2(seed * 5.3, 2.9), // some houses keep no shutters at all
      sc = SHUTTER[(hash2(seed * 9.1, 4.4) * SHUTTER.length) | 0],
      boxP = 0.1 + 0.25 * hash2(seed * 2.3, 8.1);
    const f0 = Math.ceil((y0 - yRef) / RF_FH - 1e-3),
      f1 = Math.floor((y1 - yRef) / RF_FH + 1e-3);
    for (let f = f0; f < f1; f++) {
      const y = yRef + f * RF_FH;
      if (f > f0 && !lite) rfBand(pt, u0, u1, v, y - 0.09, y + 0.09, 0.12, st);
      for (let i = 0; i < nb; i++) {
        const uc = u0 + (i + 0.5) * bw;
        if (skip && skip(uc, y)) continue;
        rfPut(lite ? RF.lite : RF.kit, pt, uc, v, y, sx, 1, 1, st);
        const h = hash2(uc * 1.7 + seed * 13.1, y * 0.91 + seed);
        if (h < (lite ? shutP * 0.45 : shutP)) {
          const k = 0.85 + 0.3 * hash2(h * 31, f);
          rfPut(RF.shut, pt, uc, v, y, sx, 1, 1, [sc[0] * k, sc[1] * k, sc[2] * k]);
        }
        if (!lite && hash2(h * 17.3, uc) < boxP) {
          rfPut(RF.fbox, pt, uc, v, y, sx, 1, 1, null);
          rfPut(RF.bloom, pt, uc, v, y, sx, 1, 1, BLOOM[(hash2(uc, h * 7) * BLOOM.length) | 0]);
        }
      }
    }
  };
  /* Arched tiers (travArch, brickArch, ochreArch): painted in units of two floors, a tall arched window in each bay,
     wall-coloured strips at the bays' edges. Pilasters on the strips, an entablature at every floor line (the one in the
     middle of a unit falls in the painted band between the lower window and the arch), and over each arch an archivolt
     with a keystone and imposts, jambs down the sides and a sill. skipF: a floor index to leave bare (a loggia). */
  const reliefArched = (pt, key, a0, a1, v, yb, yt, seed, skipF, topCornice, capped) => {
    const W = a1 - a0,
      nb = Math.max(1, Math.round(W / 3.4)),
      bw = W / nb,
      sx = bw / 3.4,
      st = rfStone(seed, false);
    let nf = Math.floor((yt - yb) / RF_FH + 1e-3);
    if (capped) {
      // stop at the top of a whole arch, finished by an entablature
      nf -= nf % 2;
      const y = yb + nf * RF_FH;
      rfBand(pt, a0, a1, v, y - 0.2, y + 0.12, 0.2, st);
      rfBand(pt, a0, a1, v, y + 0.04, y + 0.15, 0.3, st);
      topCornice = false;
    }
    for (let f = 0; f < nf; f++) {
      const y = yb + f * RF_FH;
      if (f > 0) {
        rfBand(pt, a0, a1, v, y - 0.2, y + 0.12, 0.2, st);
        rfBand(pt, a0, a1, v, y + 0.04, y + 0.15, 0.3, st);
      }
      if (f === skipF) continue;
      for (let j = 0; j <= nb; j++) {
        const u = clamp(a0 + j * bw, a0 + 0.38 * sx, a1 - 0.38 * sx);
        rfPut(RF.pil, pt, u, v, y + 0.15, sx, f === nf - 1 && topCornice ? 0.85 : 1, 1, st);
      }
      if (f % 2 === 1 && f - 1 !== skipF)
        for (let i = 0; i < nb; i++) rfPut(RF.arch, pt, a0 + (i + 0.5) * bw, v, y - RF_FH, sx, 1, 1, st);
    }
    if (!capped && nf * RF_FH < yt - yb - 0.6 && !topCornice) rfBand(pt, a0, a1, v, yt - 0.35, yt, 0.25, st);
  };
  /* A tier of a Roman lot: called from romeLot with the tier's front wall, so the wall kinds that carry relief get it */
  const reliefTier = (pt, key, a0, a1, v, yb, yt, seed, o, skipF, topCornice) => {
    // a terrace tier is done whole if it starts low enough; the tall straight tiers of the old town stop at rfTop
    const cap = o.rome === 'step' ? (yb < rfTop ? yt : yb) : Math.min(yt, rfTop);
    if (!rfOn(o) || a1 - a0 < 3 || (cap - yb < RF_FH - 0.1 && (o.rome === 'step' || cap >= yt))) return;
    const k = key.replace(/O$/, ''),
      full = cap - yb >= RF_FH - 0.1; // a straight tier starting right under the cap gets only the light kit
    if (k === 'travArch' || k === 'brickArch' || k === 'ochreArch') {
      if (full) reliefArched(pt, key, a0, a1, v, yb, cap, seed, skipF, topCornice, cap < yt);
      // above the cap: the entablature at every unit of two floors, nothing else
      const st = rfStone(seed, false);
      if (cap < yt)
        for (let y = yb + (Math.floor((cap - yb) / RF_FH / 2 + 1e-3) + 1) * 2 * RF_FH; y < yt - 1; y += 2 * RF_FH)
          rfBand(pt, a0, a1, v, y - 0.2, y + 0.12, 0.2, st);
    } else if (k === 'brickR' || k === 'travR' || k === 'ochreR' || k === 'terraR') {
      if (full) reliefPunched(pt, key, a0, a1, v, yb, yb, cap, seed, null);
      if (cap < yt) {
        // where the full relief stops: a heavier string course, as if a later age built on from here, then the light kit
        const y = yb + Math.floor((cap - yb) / RF_FH + 1e-3) * RF_FH,
          st = rfStone(seed, key.endsWith('O'));
        rfBand(pt, a0, a1, v, y - 0.2, y + 0.15, 0.3, st);
        rfBand(pt, a0, a1, v, y + 0.15, y + 0.25, 0.18, st);
        reliefPunched(pt, key, a0, a1, v, yb, y, yt, seed, null, true);
      }
    }
  };
  /* The base floors of an open (corner) side wall, painted from the street level yF: the full kit up to the cap above
     the ground floor, the light kit higher up. ps(a, w): a along the side wall, w into the block. */
  const reliefSide = (ps, key, len, yF, yTop, seed, o) => {
    if (!rfOn(o) || len < 3 || !/^(brick|trav|ochre|terra)R$/.test(key.replace(/O$/, ''))) return;
    const cap = Math.min(yTop, rfTop);
    if (cap > yF + 2 * RF_FH - 0.1) reliefPunched(ps, key, 0, len, 0, yF, yF + RF_FH, cap, seed, null);
    if (yTop > cap + RF_FH - 0.1) reliefPunched(ps, key, 0, len, 0, yF, cap, yTop, seed, null, true);
  };
  /* The crown of a straight tier: a cornice on corbels (modiglioni) along the front at its top yt, in bays of about 3 m */
  const reliefCrown = (pt, a0, a1, v, yt, seed, o, broken = 0) => {
    if (!rfOn(o) || a1 - a0 < 3) return;
    const nb = Math.max(1, Math.round((a1 - a0) / 3)),
      bw = (a1 - a0) / nb,
      st = rfStone(seed, false);
    if (!broken) {
      for (let i = 0; i < nb; i++) rfPut(RF.crown, pt, a0 + (i + 0.5) * bw, v, yt, bw / 3, 1, 1, st);
      return;
    }
    crownBroken(pt, a0, nb, bw, v, yt, seed, st, broken);
  };
  /* A broken cornice (neglect, docs/DISTRICTS.md; romeLot picks the kind by the top floor's state, crownKind):
     1 chipped: bites out of some bays, the raw core and bars showing, dirt run down the wall, a little rubble below;
     2 fallen: as 1, and a run of one to four bays gone, one slab of it hanging on its bars, a heap below;
     3 made safe: as 1, but some bites patched with planks and a green net strapped over a stretch, the rubble cleared */
  const crownBroken = (pt, a0, nb, bw, v, yt, seed, st, kind) => {
    const H = (i, k) => hash2(a0 * 0.37 + i * 1.73 + seed * 0.11, yt * 0.29 + k * 3.1),
      piece = (u0, u1) => u1 - u0 > 0.3 && rfPut(RF.crown, pt, (u0 + u1) / 2, v, yt, (u1 - u0) / 3, 1, 1, st),
      streak = (u0, u1, len) =>
        wall('ngStreak', pt(u0, v - 0.03), pt(u1, v - 0.03), yt - 0.6 - Math.min(len, 5.8), yt - 0.6, yt - 6.6),
      bars = (u0, u1, k, droop) => {
        for (let u = u0 + 0.2; u < u1 - 0.1; u += 0.7 + 0.6 * H(u, k)) {
          const y = yt - 0.4 + 0.45 * H(u, k + 1),
            l = 0.2 + 0.45 * H(u, k + 2);
          if (droop && H(u, k + 3) < 0.4)
            box('ngRebar', pt, u - 0.015, u + 0.015, v - 0.33, v - 0.3, y - l * 1.6, y, null);
          else box('ngRebar', pt, u - 0.015, u + 0.015, v - 0.3 - l, v - 0.3, y, y + 0.03, null);
        }
      },
      // the raw core where the stone came off: a ragged row of blocks set back from the face
      core = (u0, u1, k) => {
        for (let u = u0; u < u1 - 0.05;) {
          const w = u1 - u < 1.6 ? u1 - u : 0.8 + 0.6 * H(u, k);
          box(
            'ngCore',
            pt,
            u,
            u + w,
            v - 0.12 - 0.3 * H(u, k + 1),
            v,
            yt - 0.55 + 0.25 * H(u, k + 2),
            yt - 0.1 + 0.3 * H(u, k + 3),
            null
          );
          u += w;
        }
      },
      rubble = (u0, u1, n, k) => {
        for (let j = 0; j < n; j++) {
          const u = u0 + (u1 - u0) * H(j, k),
            w = -0.6 - 1.8 * H(j, k + 1),
            s = 0.12 + 0.3 * H(j, k + 2),
            q = pt(u, v + w),
            g = hAt(q[0], q[1]);
          if (inRoadStrip(...pt(u, v + w - s)) || inRoadStrip(...q)) continue; // none in the carriageway
          box(
            H(j, k + 3) < 0.6 ? 'ngCore' : 'ngSlab',
            pt,
            u - s,
            u + s * 0.8,
            v + w - s * 0.7,
            v + w + s * 0.7,
            g,
            g + s * 0.7,
            H(j, k + 3) < 0.6 ? 'ngCore' : null
          );
        }
      };
    if (W3.ngLog) W3.ngLog.push([...pt(a0, v), ...pt(a0 + nb * bw, v), yt - 6, 'crown' + kind]); // test hook (romeLot)
    // the fallen run (kind 2)
    let r0 = -1,
      r1 = -1;
    if (kind === 2) {
      const n = Math.min(nb, 1 + Math.floor(H(0, 9) * Math.min(4, nb)));
      r0 = Math.floor(H(1, 9) * (nb - n + 1));
      r1 = r0 + n;
      const u0 = a0 + r0 * bw,
        u1 = a0 + r1 * bw;
      core(u0, u1, 11);
      bars(u0, u1, 12, true);
      streak(u0 - 0.3, u1 + 0.3, 3.5 + 4 * H(2, 9));
      rubble(u0, u1, 3 + 2 * n, 13);
      // one slab hanging on its bars, swung down and out
      const hu = u0 + (u1 - u0) * (0.25 + 0.4 * H(3, 9)),
        L = Math.min(1.7, u1 - u0 - 0.2),
        a = 0.55 + 0.5 * H(4, 9),
        d = [-Math.sin(a), -Math.cos(a)], // down the slab, in (v, y)
        t = [Math.cos(a) * 0.26, -Math.sin(a) * 0.26], // through its thickness
        hv = v - 0.32,
        hy = yt - 0.12,
        P = (u, s, th) => {
          const q = pt(u, hv + d[0] * s + t[0] * th);
          return [q[0], hy + d[1] * s + t[1] * th, q[1]];
        },
        uv = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        ],
        f = (A, B, C, D) => quad('ngSlab', A, B, C, D, ...uv),
        x0 = hu - L / 2,
        x1 = hu + L / 2,
        S = 0.85;
      f(P(x0, 0.1, 0), P(x1, 0.1, 0), P(x1, S, 0), P(x0, S, 0));
      f(P(x0, 0.1, 1), P(x1, 0.1, 1), P(x1, S, 1), P(x0, S, 1));
      f(P(x0, S, 0), P(x1, S, 0), P(x1, S, 1), P(x0, S, 1));
      f(P(x0, 0.1, 0), P(x1, 0.1, 0), P(x1, 0.1, 1), P(x0, 0.1, 1));
      f(P(x0, 0.1, 0), P(x0, S, 0), P(x0, S, 1), P(x0, 0.1, 1));
      f(P(x1, 0.1, 0), P(x1, S, 0), P(x1, S, 1), P(x1, 0.1, 1));
      for (const u of [x0 + 0.25, x1 - 0.25]) {
        const A = P(u, 0.12, 0.5);
        box('ngRebar', pt, u - 0.015, u + 0.015, hv - 0.03, hv, A[1], hy, null);
      }
    }
    // the bays left: whole, or with a bite out (one in three when chipped or made safe, one in four beside a fallen run)
    const netAt = kind === 3 ? Math.floor(H(5, 9) * nb) : -1,
      netN = Math.min(nb - Math.max(0, netAt), 1 + Math.floor(H(6, 9) * 2));
    for (let i = 0; i < nb; i++) {
      if (i >= r0 && i < r1) continue;
      const ua = a0 + i * bw,
        ub = ua + bw;
      if (H(i, 1) < (kind === 2 ? 0.25 : 0.36) && bw > 1.8) {
        const g = 0.5 + 0.8 * H(i, 2),
          gs = ua + 0.2 + (bw - g - 0.4) * H(i, 3),
          ge = gs + g;
        piece(ua, gs);
        piece(ge, ub);
        if (kind === 3 && H(i, 4) < 0.5) box('scafPlank', pt, gs, ge, v - 0.7, v, yt - 0.5, yt + 0.2, 'scafPlank');
        else {
          core(gs, ge, 20 + i);
          bars(gs, ge, 30 + i, kind === 2);
          if (kind !== 3) rubble(gs, ge, H(i, 5) < 0.5 ? 1 : 0, 40 + i);
        }
        streak(gs - 0.15, ge + 0.15, 1.5 + 3 * H(i, 6) * (kind === 2 ? 1.6 : 1));
      } else piece(ua, ub);
    }
    if (netAt >= 0) {
      const u0 = a0 + netAt * bw + 0.1,
        u1 = a0 + (netAt + netN) * bw - 0.1;
      wall('scafNet', pt(u0, v - 0.95), pt(u1, v - 0.95), yt - 1.6, yt + 0.35, yt - 1.6);
      for (let u = u0 + 0.3; u < u1; u += 1.2)
        box('ngStrap', pt, u - 0.04, u + 0.04, v - 1.0, v - 0.9, yt - 1.65, yt + 0.4, null);
      box('ngStrap', pt, u0, u1, v - 1.0, v - 0.9, yt + 0.3, yt + 0.4, null);
    }
  };
  // arched terrace tiers with relief carry their own pilasters on the bays; romeLot leaves its plain ones out there
  const reliefHasPilasters = (key, o, yb) => rfOn(o) && yb < rfTop && /^(trav|brick|ochre)Arch$/.test(key);
  /* The window kits are fitted to the one punched layout (glass x 17..47 of a 64 px cell). The round 2 walls
     (facades-r2.js) paint other layouts, so they get no window relief: only the base cornice and the arcade-free
     ground. rfPunch: a wall with the punched layout. rfBays: on a round 2 tier or top, how many spans the terrace
     pilasters in romeLot get so that they stand on the painted piers (0: the old 4.6 m spacing). */
  const rfPunch = k => /^(brick|trav|ochre|terra)R$/.test(k.replace(/O$/, ''));
  const rfBays = (key, a0, a1) => {
    if (!/^(eurT|finT|cornT|latTop|gioTop)$/.test(key)) return 0;
    const n = Math.max(1, Math.round((a1 - a0) / BAY[key]));
    return BAY[key] > 5 || n % 2 ? n : n / 2; // a module each on the tops, every second bay on the tiers
  };
  /* The base of a Roman lot: the arcade (arcR1..3, a bay of 3.6 m, 4.8 m high, painted from yF) and the base floors
     (yG..yBase, painted from yG). The trade signs romeLot paints on the first base floor are left clear (the same hashes
     as romeLot). */
  const reliefBase = (pt, u0, u1, at, o, yF, yG, yBase, yA0 = yF, yA1 = yG) => {
    // yA0..yA1: the arcade, lower than the street on a sunk lot
    if (!rfOn(o)) return;
    rfTop = yF + RF_H;
    const len = u1 - u0,
      F0 = pt(u0, 0),
      seed = F0[0] * 0.173 + F0[1] * 0.311,
      old = at.wall.endsWith('O'),
      st = rfStone(seed, old);
    // the arcade's frame comes from wall() itself (arcFrame)
    const nbA = Math.max(1, Math.round(len / 3.6)),
      bwA = len / nbA;
    rfBand(pt, u0, u1, 0, yA1 - 0.45, yA1 - 0.3, 0.2, st);
    if (yBase - yG < RF_FH - 0.1) return;
    // the trade signs on the first base floor and the banners from the base cornice (as in romeLot)
    const dist = o.formal ? 'f' : o.rome === 'step' ? 'm' : 's',
      signs = [],
      banners = [];
    if (yBase - yG > 1.6)
      for (let k = 0; k < nbA; k++) {
        const hf = hash2(u0 * 7.3 + k * 1.9 + F0[0], F0[1] * 2.1 + k),
          uc = u0 + (k + 0.5) * bwA,
          hw = Math.min(bwA - 0.9, 2.7) / 2;
        if (hf < (dist === 's' ? 0.04 : 0.18) || hw < 0.6) continue;
        if (o.formal && hf > 0.62 && yBase - yG > 2.4)
          banners.push([uc, yBase - 0.3 - Math.min(4.5, yBase - yG - 0.6)]);
        else signs.push([uc - hw, uc + hw]);
      }
    const skip = (uc, y) =>
      (y < yG + 1 && signs.some(([a, b]) => uc + 1 > a && uc - 1 < b)) ||
      banners.some(([ub, yb]) => Math.abs(uc - ub) < 1.7 && y + 2.9 > yb);
    if (rfPunch(at.wall)) reliefPunched(pt, at.wall, u0, u1, 0, yG, yG, yBase, seed, skip);
    // a stepped cornice under the slab romeLot puts at the top of the base
    rfBand(pt, u0, u1, 0, yBase - 0.62, yBase - 0.3, 0.24, st);
    rfBand(pt, u0, u1, 0, yBase - 0.76, yBase - 0.62, 0.13, st);
  };

  /* The shop arches (arcR1..3 and their old versions; option A of the arch-depth sketch): a stone frame stands 0.35 m
     out from the wall on every bay of the paint, the door stays painted. Called by wall() for every arcR wall, so it
     reaches every floor, landmark and the megastructure. The paint: a bay of 3.6 m (fitted to the wall, nb bays), a tile
     4.8 m high repeated up the wall from yRef; in each tile the opening's springing at 2.5875 m, its half-width 1.153 m,
     its crown 4.125 m, the painted cornice band from 4.54 m. A tile gets the frame where the wall holds it to above the
     keystone; pilasters alone where only the jambs fit. A cornice runs over each framed tile and, on the top tile, down
     over the slice of the next tile the paint shows when the wall stops a little above 4.8 m.
     Collision stays at the wall, as for all the relief: the frame is drawn only, so nothing can catch the player. */
  const ARC_H = 4.8,
    ARC_TOP = 4.62; // the frame's highest point (the keystone) above the tile's foot
  const arcFrame = (key, p, q, len, nb, yb, yt, yRef) => {
    if (len < 2.5 || yt - yb < 2.8) return;
    const tx = (q[0] - p[0]) / len,
      tz = (q[1] - p[1]) / len,
      ang = Math.atan2(-tz, tx), // the piece's +z into the wall, so the frame stands on the wall's visible side
      bw = len / nb,
      sx = bw / 3.6,
      seed = p[0] * 0.173 + p[1] * 0.311 + q[0] * 0.07,
      st = rfStone(seed, key.endsWith('O'));
    const at = s => [p[0] + tx * s, p[1] + tz * s];
    const n0 = Math.ceil((yb - yRef) / ARC_H - 0.01);
    for (let n = n0; ; n++) {
      const t0 = yRef + n * ARC_H,
        h = yt - t0;
      if (h < 2.8) break;
      const whole = h >= ARC_TOP - 0.02;
      for (let i = 0; i < nb; i++) {
        const P = at((i + 0.5) * bw),
          e = [P[0], t0, P[1], ang, sx, 1, 1, st];
        RF.arcP.push(e);
        if (whole) RF.arcV.push(e);
      }
      if (!whole) break;
      // the cornice: to the next tile, or on the top tile over the bit of paint above it
      const next = yt - (t0 + ARC_H) >= ARC_TOP - 0.02,
        top = next ? t0 + ARC_H : yt - (t0 + ARC_H) < 0.7 ? yt : t0 + ARC_H,
        M = at(len / 2);
      if (top - t0 - 4.54 > 0.05) RF.stone.push([M[0], t0 + 4.54, M[1], ang, len, top - t0 - 4.54, 0.22, st]);
      if (!next) break;
    }
  };

  /* ---- the piece geometries ---- */
  const rfGeo = build => {
    const p = [],
      n = [],
      uv = [],
      cl = [];
    let col = null; // a vertex colour for what follows (the planters), or none
    // a quad a-b-c-d facing nrm
    const face = (a, b, c, d, nrm) => {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2],
        vx = c[0] - a[0],
        vy = c[1] - a[1],
        vz = c[2] - a[2];
      const dot = (uy * vz - uz * vy) * nrm[0] + (uz * vx - ux * vz) * nrm[1] + (ux * vy - uy * vx) * nrm[2];
      const q = dot >= 0 ? [a, b, c, d] : [a, d, c, b],
        t = dot >= 0 ? [0, 1, 2, 3] : [0, 3, 2, 1],
        UV = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        ];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        p.push(...q[i]);
        n.push(...nrm);
        uv.push(...UV[t[i]]);
        if (col) cl.push(...col);
      }
    };
    // a box standing out from the wall (no back face); skip names faces nobody sees: t(op), b(ottom), l(eft), r(ight)
    const bx = (x0, x1, y0, y1, z0, z1 = 0, skip = '') => {
      const A = [x0, y0, z0],
        B = [x1, y0, z0],
        C = [x1, y1, z0],
        D = [x0, y1, z0],
        A1 = [x0, y0, z1],
        B1 = [x1, y0, z1],
        C1 = [x1, y1, z1],
        D1 = [x0, y1, z1];
      face(A, B, C, D, [0, 0, -1]);
      if (!skip.includes('r')) face(B, B1, C1, C, [1, 0, 0]);
      if (!skip.includes('l')) face(A1, A, D, D1, [-1, 0, 0]);
      if (!skip.includes('t')) face(D, C, C1, D1, [0, 1, 0]);
      if (!skip.includes('b')) face(A1, B1, B, A, [0, -1, 0]);
    };
    // a pair mirrored about x = 0 (x0 < x1 on the right; 'i'/'o' skip the inner or outer side)
    const sym = (x0, x1, y0, y1, z0, z1 = 0, skip = '') => {
      const k = skip.replace('i', 'l').replace('o', 'r');
      bx(x0, x1, y0, y1, z0, z1, k);
      bx(
        -x1,
        -x0,
        y0,
        y1,
        z0,
        z1,
        k.replace(/[lr]/g, c => (c === 'l' ? 'r' : 'l'))
      );
    };
    // a half-elliptic band over an opening: centre (0, cy), inner radii ri, outer ro, z0 proud
    const band = (cy, rix, riy, rox, roy, z0, N) => {
      const at = (rx, ry, k, z) => {
        const a = (Math.PI * k) / N;
        return [Math.cos(a) * rx, cy + Math.sin(a) * ry, z];
      };
      const nr = (rx, ry, k, s) => {
        const a = (Math.PI * (k + 0.5)) / N,
          x = Math.cos(a) / rx,
          y = Math.sin(a) / ry,
          l = Math.hypot(x, y);
        return [(s * x) / l, (s * y) / l, 0];
      };
      for (let k = 0; k < N; k++) {
        face(at(rix, riy, k, z0), at(rox, roy, k, z0), at(rox, roy, k + 1, z0), at(rix, riy, k + 1, z0), [0, 0, -1]);
        // the back of the band over the crown faces the sky; seen from the street it is never there
        if (Math.sin((Math.PI * (k + 0.5)) / N) < 0.8)
          face(
            at(rox, roy, k, z0),
            at(rox, roy, k, 0),
            at(rox, roy, k + 1, 0),
            at(rox, roy, k + 1, z0),
            nr(rox, roy, k, 1)
          );
        face(
          at(rix, riy, k, 0),
          at(rix, riy, k, z0),
          at(rix, riy, k + 1, z0),
          at(rix, riy, k + 1, 0),
          nr(rix, riy, k, -1)
        );
      }
      for (const k of [0, N])
        face(at(rix, riy, k, z0), at(rox, roy, k, z0), at(rox, roy, k, 0), at(rix, riy, k, 0), [0, -1, 0]);
    };
    const tri = (a, b, c, nrm) => {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2],
        vx = c[0] - a[0],
        vy = c[1] - a[1],
        vz = c[2] - a[2];
      if ((uy * vz - uz * vy) * nrm[0] + (uz * vx - ux * vz) * nrm[1] + (ux * vy - uy * vx) * nrm[2] < 0)
        [b, c] = [c, b];
      for (const v of [a, b, c]) {
        p.push(...v);
        n.push(...nrm);
        uv.push(0, 0);
        if (col) cl.push(...col);
      }
    };
    // a free-standing box (all six sides but the bottom unless asked)
    const cb = (x0, x1, y0, y1, z0, z1, bottom) => {
      bx(x0, x1, y0, y1, z0, z1, bottom ? '' : 'b');
      face([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [0, 0, 1]);
    };
    // an upright prism (seg sides) from radius r0 at y0 to r1 at y1, closed on top
    const prism = (cx, cz, r0, r1, y0, y1, seg, top = true) => {
      const P = (r, y, k) => [
        cx + r * Math.cos((2 * Math.PI * k) / seg),
        y,
        cz + r * Math.sin((2 * Math.PI * k) / seg)
      ];
      for (let k = 0; k < seg; k++) {
        const a = (2 * Math.PI * (k + 0.5)) / seg,
          sl = (r0 - r1) / Math.max(1e-6, y1 - y0),
          l = Math.hypot(1, sl),
          nr = [Math.cos(a) / l, sl / l, Math.sin(a) / l];
        face(P(r0, y0, k), P(r0, y0, k + 1), P(r1, y1, k + 1), P(r1, y1, k), nr);
        if (top && r1 > 1e-3) tri(P(r1, y1, k + 1), P(r1, y1, k), [cx, y1, cz], [0, 1, 0]);
      }
    };
    // a flat quad (alpha pieces): corners a..d, uv rectangle [u0, v0, u1, v1]
    const card = (a, b, c, d, nrm, r) => {
      // drawn from both sides by its material, so no winding to fix
      for (const [v, t] of [
        [a, [r[0], r[1]]],
        [b, [r[2], r[1]]],
        [c, [r[2], r[3]]],
        [a, [r[0], r[1]]],
        [c, [r[2], r[3]]],
        [d, [r[0], r[3]]]
      ]) {
        p.push(...v);
        n.push(...nrm);
        uv.push(...t);
        if (col) cl.push(...col);
      }
    };
    build({ bx, sym, band, cb, prism, card, paint: c => (col = c) });
    const g = new THREE.BufferGeometry();
    if (cl.length) g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  const RF_GEO = {
    // a unit block: 1 m along the wall centred on the origin, 1 m up from it, 1 m proud
    stone: () => rfGeo(({ bx }) => bx(-0.5, 0.5, 0, 1, -1)),
    // a punched window, bay 3 m: jambs on the painted frame, sill, lintel and keystone
    kit: () =>
      rfGeo(({ bx, sym }) => {
        sym(0.703, 0.86, 0.74, 2.68, -0.1, 0, 'tb');
        bx(-0.95, 0.95, 2.68, 2.9, -0.15);
        bx(-0.12, 0.12, 2.6, 2.98, -0.19, 0, 't');
        bx(-0.93, 0.93, 0.6, 0.74, -0.21);
      }),
    shut: () => rfGeo(({ sym }) => sym(0.88, 1.44, 0.74, 2.68, -0.07, -0.02, 't')),
    // the light kit above the cap: sill and a plain lintel
    lite: () =>
      rfGeo(({ bx }) => {
        bx(-0.95, 0.95, 2.68, 2.88, -0.12);
        bx(-0.93, 0.93, 0.6, 0.74, -0.21);
      }),
    // a 3 m bay of the crowning cornice, hanging from the top of the tier: frieze, corbels, a projecting slab
    crown: () =>
      rfGeo(({ bx }) => {
        bx(-1.5, 1.5, -0.62, -0.32, -0.22, 0, 'lr');
        for (let k = 0; k < 4; k++) bx(-1.31 + k * 0.75, -1.11 + k * 0.75, -0.32, -0.04, -0.55, -0.22, 't');
        bx(-1.5, 1.5, -0.04, 0.24, -0.8, 0, 'lr');
      }),
    // a terracotta flower box on the sill with a bed of leaves; the flowers are their own piece, tinted per window
    fbox: () =>
      rfGeo(({ bx, paint }) => {
        paint([0.62, 0.3, 0.18]);
        bx(-0.62, 0.62, 0.74, 0.96, -0.4, -0.04);
        paint([0.2, 0.36, 0.14]);
        bx(-0.6, 0.6, 0.96, 1.06, -0.38, -0.06, 'b');
      }),
    bloom: () =>
      rfGeo(({ bx }) => {
        for (let k = 0; k < 5; k++) {
          const x = -0.55 + k * 0.23 + 0.04 * hash2(k, 1.7);
          bx(x, x + 0.15, 1.04, 1.13 + 0.09 * hash2(k, 3.3), -0.37 + 0.12 * (k % 2), -0.17 + 0.09 * (k % 2), 'b');
        }
      }),
    // an arched window of the tiers, bay 3.4 m, two floors of 3.3 m: archivolt, keystone, imposts, jambs, sill
    arch: () =>
      rfGeo(({ bx, sym, band }) => {
        band(5.156, 0.956, 0.928, 1.275, 1.238, -0.14, 7);
        bx(-0.14, 0.14, 6.03, 6.46, -0.22, 0, 't');
        sym(0.9, 1.32, 4.99, 5.156, -0.18, 0, 't');
        sym(0.956, 1.17, 0.54, 4.99, -0.07, 0, 'tbo');
        bx(-1.05, 1.05, 0.4, 0.54, -0.2);
      }),
    // a pilaster for one floor of an arched tier: base, shaft, capital (2.95 m)
    pil: () =>
      rfGeo(({ bx }) => {
        bx(-0.37, 0.37, 0, 0.22, -0.22, 0, 'b');
        bx(-0.28, 0.28, 0.22, 2.78, -0.15, 0, 'tb');
        bx(-0.38, 0.38, 2.78, 2.95, -0.24);
      }),
    // a shop arch, bay 3.6 m, tile 4.8 m: a pilaster 0.5 m wide and 0.35 m proud each side of the opening, on a plinth,
    // under an impost block
    arcP: () =>
      rfGeo(({ sym }) => {
        sym(1.1, 1.71, 0, 0.3, -0.42, 0, 'b');
        sym(1.153, 1.653, 0.3, 2.36, -0.35, 0, 'tb');
        sym(1.08, 1.73, 2.36, 2.5875, -0.43);
      }),
    // ... and the archivolt springing from the imposts round the painted opening, with its keystone
    arcV: () =>
      rfGeo(({ bx, band }) => {
        band(2.5875, 1.153, 1.5375, 1.653, 1.9375, -0.35, 8);
        bx(-0.2, 0.2, 3.98, ARC_TOP, -0.43);
      })
  };
  const reliefFlush = city => {
    roofFlush(city);
    const M3 = W3.mats.relief,
      mx = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      c = new THREE.Color();
    for (const k in RF) {
      const list = RF[k];
      if (!list.length) continue;
      const mat = k === 'shut' ? M3.shutter : k === 'fbox' ? M3.planter : k === 'bloom' ? M3.bloom : M3.stone,
        geo = RF_GEO[k]();
      // none in a hanging car's way (01-map/hanging.js): each piece's box, turned and scaled, tested at its corners
      if (ROME && typeof hangInWay === 'function') {
        geo.computeBoundingBox();
        const bb = geo.boundingBox,
          v3 = new THREE.Vector3();
        let n = 0;
        for (const e of list) {
          q.setFromAxisAngle(up, e[3]);
          mx.compose(new THREE.Vector3(e[0], e[1], e[2]), q, new THREE.Vector3(e[4], e[5], e[6]));
          let x0 = Infinity,
            x1 = -Infinity,
            y0 = Infinity,
            y1 = -Infinity,
            z0 = Infinity,
            z1 = -Infinity;
          for (let c = 0; c < 8; c++) {
            v3.set(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(
              mx
            );
            x0 = Math.min(x0, v3.x);
            x1 = Math.max(x1, v3.x);
            y0 = Math.min(y0, v3.y);
            y1 = Math.max(y1, v3.y);
            z0 = Math.min(z0, v3.z);
            z1 = Math.max(z1, v3.z);
          }
          let hit = false;
          const nx = Math.max(1, Math.ceil((x1 - x0) / 1.5)),
            nz = Math.max(1, Math.ceil((z1 - z0) / 1.5));
          for (let a = 0; a <= nx && !hit; a++)
            for (let b = 0; b <= nz && !hit; b++)
              hit = hangInWay(x0 + ((x1 - x0) * a) / nx, z0 + ((z1 - z0) * b) / nz, y0, y1, 0.1);
          if (!hit) list[n++] = e;
        }
        list.length = n;
        if (!n) continue;
      }
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((e, i) => {
        q.setFromAxisAngle(up, e[3]);
        mx.compose(new THREE.Vector3(e[0], e[1], e[2]), q, new THREE.Vector3(e[4], e[5], e[6]));
        im.setMatrixAt(i, mx);
        if (e[7]) im.setColorAt(i, c.setRGB(e[7][0], e[7][1], e[7][2]));
        else if (k !== 'fbox') im.setColorAt(i, c.setRGB(1, 1, 1));
      });
      im.castShadow = true;
      im.receiveShadow = true;
      city.add(im);
      list.length = 0;
    }
  };
