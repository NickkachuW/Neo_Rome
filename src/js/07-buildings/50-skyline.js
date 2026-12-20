  /* ----- tower detail: piers, sky loggias, cornice lights. Faces are framed like pt: u along the face, v into the tower.
     Piers, fins, parapets, hedges and louvres are facade-relief stone pieces (RF.stone, instanced, tinted per piece). ----- */
  const STONE_KEYS = /^(stoneGrid|travR|ivoryW|concR|travArch)$/;
  const TOWER_BRONZE = [0.5, 0.36, 0.22],
    TOWER_STONE = [0.98, 0.96, 0.91],
    TOWER_HEDGE = [0.28, 0.42, 0.2];
  // the frame of a face from P to Q, its v pointing toward c (inside)
  const faceFrame = (P, Q, c) => {
    const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]),
      tx = (Q[0] - P[0]) / L,
      tz = (Q[1] - P[1]) / L,
      s = -tz * (c[0] - P[0]) + tx * (c[1] - P[1]) < 0 ? -1 : 1,
      nx = -tz * s,
      nz = tx * s;
    return { L, pt: (u, v) => [P[0] + tx * u + nx * v, P[1] + tz * u + nz * v] };
  };
  const polyFaces = pts => {
    const c = [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
    return pts.map((P, i) => faceFrame(P, pts[(i + 1) % pts.length], c));
  };
  // the four faces of a box() in the order box draws them, so each starts where its painted bays start
  const rectFaces = (pt, p0, p1, q0, q1) => polyFaces([pt(p0, q0), pt(p1, q0), pt(p1, q1), pt(p0, q1)]);
  const floorH = key => W3.mats.fh[key] || 3.6;
  /* Stone shafts: a travertine pier on every second painted bay with a capital block under the tier's cornice, a string
     course every four floors. Glass shafts keep their marble pilasters and get a marble spandrel band every four floors.
     ring: the faces belong to one loft(), whose bays are fitted round the whole perimeter rather than per face. */
  const piers = (key, faces, ya, yz, ring) => {
    const fh = floorH(key),
      stone = STONE_KEYS.test(key),
      w = 0.66;
    for (const f of faces)
      for (let y = ya + fh * 4; y < yz - fh * 1.5; y += fh * 4)
        rfBand(f.pt, 0, f.L, 0, y - (stone ? 0.3 : 0.45), y + 0.05, stone ? 0.32 : 0.4, TOWER_STONE);
    if (!stone) return;
    const pier = (f, u) => {
      u = clamp(u, w / 2, f.L - w / 2);
      rfPut(RF.stone, f.pt, u, 0, ya + 0.4, w, yz - ya - 1.6, 0.5, TOWER_STONE);
      rfPut(RF.stone, f.pt, u, 0, yz - 2.2, w + 0.3, 1.4, 0.62, TOWER_STONE);
    };
    const bay = BAY[key] || 3.2;
    if (ring) {
      // bay boundaries every per/n metres along the perimeter, from the first corner
      const per = faces.reduce((a, f) => a + f.L, 0),
        n = Math.max(2, Math.round(per / bay));
      let s0 = 0;
      for (const f of faces) {
        for (let j = Math.ceil((s0 * n) / per / 2) * 2; (j * per) / n < s0 + f.L - 0.2; j += 2)
          pier(f, (j * per) / n - s0);
        s0 += f.L;
      }
      return;
    }
    for (const f of faces) {
      const n = Math.max(1, Math.round(f.L / bay));
      for (let j = 0; j <= n; j += 2) pier(f, (j * f.L) / n);
      if (n % 2) pier(f, f.L);
    }
  };
  // a warm light line under a setback cornice, lit at night
  const corniceLight = (faces, y) => {
    for (const f of faces) {
      const A = f.pt(0, -0.42),
        B = f.pt(f.L, -0.42);
      quad('W:megaLamp', P3(A, y - 1.05), P3(B, y - 1.05), P3(B, y - 0.75), P3(A, y - 0.75), Z2, Z2, Z2, Z2);
    }
  };
  /* Sky loggias: on a tier taller than 44 m, every ~42 m two storeys are set back 1.8 m. Alternately a loggia (columns on
     stone, bronze fins on glass, a parapet with a box hedge, warm glass behind, a lamp line in the soffit) or a plant floor:
     a dark recess behind deep bronze louvres, planters along its sill, ivy hanging from every other bay. */
  const loggiaBands = (key, ya, yz) => {
    if (yz - ya < 44) return [];
    const fh = floorH(key),
      out = [];
    for (let y = ya + Math.round(30 / fh) * fh; y < yz - 22; y += Math.round(42 / fh) * fh) out.push([y, y + 2 * fh]);
    return out;
  };
  const loggia = (pt, p0, p1, q0, q1, y0, y1, open, key) => {
    const stone = STONE_KEYS.test(key),
      ins = open ? 1.8 : 2.4,
      yS = y1 - 1.1;
    solid(
      box(
        open ? (key === 'glassRB' ? 'goldGlass' : 'glassRB') : 'loggiaDark',
        pt,
        p0 + ins,
        p1 - ins,
        q0 + ins,
        q1 - ins,
        y0,
        y1,
        null
      ),
      y0,
      y1
    );
    flat('travRoof', [pt(p0, q0), pt(p1, q0), pt(p1, q1), pt(p0, q1)], y0);
    box('marble', pt, p0 - 0.3, p1 + 0.3, q0 - 0.3, q1 + 0.3, yS, y1, 'travRoof');
    // the soffit under the entablature, seen from below
    const kS = bk('W:marble'),
      [A, B, C, D] = [pt(p0, q0), pt(p1, q0), pt(p1, q1), pt(p0, q1)].map(q => P3(q, yS));
    // both windings: the lot frames are not all of one handedness
    for (const [p, q, r] of [
      [A, B, C],
      [A, C, D],
      [A, C, B],
      [A, D, C]
    ])
      tri3(kS, p, q, r, Z2, Z2, Z2);
    for (const f of rectFaces(pt, p0 + ins - 0.05, p1 - ins + 0.05, q0 + ins - 0.05, q1 - ins + 0.05)) {
      const a = f.pt(0, -0.02),
        b = f.pt(f.L, -0.02);
      quad('W:megaLamp', P3(a, yS - 0.35), P3(b, yS - 0.35), P3(b, yS - 0.1), P3(a, yS - 0.1), Z2, Z2, Z2, Z2);
    }
    for (const f of rectFaces(pt, p0, p1, q0, q1)) {
      if (open) {
        const n = Math.max(2, Math.round(f.L / 4.6));
        for (let j = 0; j <= n; j++) {
          const u = clamp((j * f.L) / n, 0.7, f.L - 0.7);
          if (stone) column(f.pt, u, 0.75, y0, yS, 0.42);
          else rfPut(RF.stone, f.pt, u, 0.4, y0, 0.3, yS - y0, 0.55, TOWER_BRONZE);
        }
        rfPut(RF.stone, f.pt, f.L / 2, 1.7, y0, f.L - 1.4, 1.0, 1.5, [0.9, 0.87, 0.8]);
        rfPut(RF.stone, f.pt, f.L / 2, 1.6, y0 + 1.0, f.L - 1.8, 0.55, 1.2, TOWER_HEDGE);
        continue;
      }
      // louvres in bays of six between bronze posts, a rail across the middle, a planter on the sill
      const nb = Math.max(1, Math.round(f.L / 4.6)),
        bw = f.L / nb;
      for (let b = 0; b < nb; b++) {
        const ub = b * bw;
        rfPut(RF.stone, f.pt, clamp(ub, 0.2, f.L - 0.2), 0.9, y0, 0.4, yS - y0, 0.9, TOWER_BRONZE);
        for (let k = 1; k < 6; k++)
          rfPut(RF.stone, f.pt, ub + (k * bw) / 6, 1.6, y0 + 0.9, 0.1, yS - y0 - 0.9, 1.1, TOWER_BRONZE);
        if (hash2(f.pt(ub, 0)[0] * 0.7, f.pt(ub, 0)[1] * 1.3) > 0.45)
          wall('vine', f.pt(ub + 0.3, 0.3), f.pt(ub + bw - 0.3, 0.3), yS - 2.2 - 1.6 * hash2(ub, y0), yS, yS - 6);
      }
      rfPut(RF.stone, f.pt, f.L - 0.2, 0.9, y0, 0.4, yS - y0, 0.9, TOWER_BRONZE);
      rfPut(RF.stone, f.pt, f.L / 2, 1.6, y0 + 3.2, f.L - 0.4, 0.14, 1.15, TOWER_BRONZE);
      rfPut(RF.stone, f.pt, f.L / 2, 0.9, y0, f.L - 0.4, 0.8, 0.9, [0.62, 0.32, 0.2]);
      rfPut(RF.stone, f.pt, f.L / 2, 0.85, y0 + 0.8, f.L - 0.6, 0.6, 0.8, TOWER_HEDGE);
    }
  };
  // a tier of a stone or glass tower: its box, cut round the loggia bands, piers on the parts between
  const tierBody = (key, pt, p0, p1, q0, q1, ya, yz) => {
    const seg = (a, b) => {
      solid(box(key, pt, p0, p1, q0, q1, a, b, null), a, b);
      piers(key, rectFaces(pt, p0, p1, q0, q1), a, b);
    };
    const bands = loggiaBands(key, ya, yz);
    let y = ya,
      k = (hash2(p0 + q0, p1 * 1.7 + q1) * 2) | 0;
    for (const [l0, l1] of bands) {
      seg(y, l0);
      loggia(pt, p0, p1, q0, q1, l0, l1, k++ % 2 === 0, key);
      y = l1;
    }
    seg(y, yz);
    flat('travRoof', [pt(p0, q0), pt(p1, q0), pt(p1, q1), pt(p0, q1)], yz);
    return bands;
  };
  const shaft = (pt, a0, a1, b0, b1, yb, yt, key, hs, opt) => {
    if (a1 - a0 < 6 || b1 - b0 < 6 || yt - yb < 8) return;
    opt = opt || {};
    const H = yt - yb,
      tiers = [
        [0, 0.6, 0],
        [0.6, 0.86, 2.4],
        [0.86, 1, 4.8]
      ];
    let last = null;
    for (const [f0, f1, ins] of tiers) {
      const i = Math.min(ins, (a1 - a0) / 2 - 2.5, (b1 - b0) / 2 - 2.5),
        ya = yb + H * f0,
        yz = yb + H * f1;
      if (f0 === 0 && opt.sky && H > 120 && a1 - a0 > 18) {
        // the sky arch: a travertine frame with an opening right through the tower, a garden on its floor
        const W = a1 - a0,
          ys = ya + (yz - ya) * 0.42,
          hA = Math.min(W * 0.62, (yz - ya) * 0.34),
          wH = W * 0.52,
          rH = wH / 2,
          sh = new THREE.Shape();
        sh.moveTo(0, 0);
        sh.lineTo(W, 0);
        sh.lineTo(W, hA);
        sh.lineTo(0, hA);
        sh.lineTo(0, 0);
        const hp = new THREE.Path(),
          x0 = (W - wH) / 2;
        hp.moveTo(x0, 1.2);
        hp.lineTo(x0 + wH, 1.2);
        hp.lineTo(x0 + wH, hA - 2.5 - rH);
        hp.absarc(W / 2, hA - 2.5 - rH, rH, 0, Math.PI, false);
        hp.lineTo(x0, 1.2);
        sh.holes.push(hp);
        solid(box(key, pt, a0, a1, b0, b1, ya, ys, 'garden'), ya, ys);
        extrudeV(sh, b1 - b0, (u, v) => pt(a0 + u, v), b0, ys, 'marble');
        for (const [s0, s1] of [
          [a0, a0 + x0],
          [a1 - x0, a1]
        ])
          solid([pt(s0, b0), pt(s1, b0), pt(s1, b1), pt(s0, b1)], ys, ys + hA);
        solid(box(key, pt, a0, a1, b0, b1, ys + hA, yz, 'travRoof'), ys + hA, yz);
        for (let t = 0; t < 3; t++)
          box(
            'hedge',
            pt,
            a0 + x0 + 1 + (t * (wH - 2)) / 3,
            a0 + x0 + ((t + 1) * (wH - 2)) / 3,
            b0 + 2,
            b1 - 2,
            ys + 1.2,
            ys + 1.9,
            'hedge'
          );
        box('marble', pt, a0 - 0.5, a1 + 0.5, b0 - 0.5, b1 + 0.5, yz - 0.8, yz, 'travRoof');
        last = [a0, a1, b0, b1];
        continue;
      }
      const bands = tierBody(key, pt, a0 + i, a1 - i, b0 + i, b1 - i, ya, yz);
      box('marble', pt, a0 + i - 0.5, a1 - i + 0.5, b0 + i - 0.5, b1 - i + 0.5, yz - 0.8, yz, 'travRoof');
      corniceLight(rectFaces(pt, a0 + i - 0.1, a1 - i + 0.1, b0 + i - 0.1, b1 - i + 0.1), yz + 0.25);
      if (f1 < 1 && !STONE_KEYS.test(key)) {
        const p0 = a0 + i,
          p1 = a1 - i,
          q0 = b0 + i,
          q1 = b1 - i,
          nu = Math.max(2, Math.round((p1 - p0) / 4.8)),
          nv = Math.max(2, Math.round((q1 - q0) / 4.8));
        // marble pilasters on the glass, stopping at the loggia bands
        const runs = [];
        let y = ya + 0.5;
        for (const [l0, l1] of bands) {
          runs.push([y, l0]);
          y = l1;
        }
        runs.push([y, yz - 0.8]);
        for (const [y0, y1] of runs) {
          for (let j = 1; j < nu; j++) {
            const u = p0 + (j * (p1 - p0)) / nu;
            box('marble', pt, u - 0.32, u + 0.32, q0 - 0.4, q0, y0, y1, null);
            box('marble', pt, u - 0.32, u + 0.32, q1, q1 + 0.4, y0, y1, null);
          }
          for (let j = 1; j < nv; j++) {
            const v = q0 + (j * (q1 - q0)) / nv;
            box('marble', pt, p0 - 0.4, p0, v - 0.32, v + 0.32, y0, y1, null);
            box('marble', pt, p1, p1 + 0.4, v - 0.32, v + 0.32, y0, y1, null);
          }
        }
        for (const [u, v] of [
          [p0, q0],
          [p1, q0],
          [p1, q1],
          [p0, q1]
        ]) {
          box('bronzeP', pt, u - 0.45, u + 0.45, v - 0.45, v + 0.45, yz, yz + 0.6, 'bronzeR');
          box('bronzeP', pt, u - 0.28, u + 0.28, v - 0.22, v + 0.22, yz + 0.6, yz + 2.7, 'bronzeR');
          box('bronzeP', pt, u - 0.16, u + 0.16, v - 0.16, v + 0.16, yz + 2.7, yz + 3.1, 'bronzeR');
        }
      }
      last = [a0 + i, a1 - i, b0 + i, b1 - i];
      if (f1 === 1 && opt.mark) opt.mark(pt, ...last, ya, yz); // a guild's mark high on the top tier (51-guilds.js)
      if (f0 === 0) {
        // a neon strip up the front, broken where a loggia band opens the face
        const uc = (a0 + a1) / 2,
          nk = opt.neon || (hs > 0.75 ? 'neonC' : hs > 0.5 ? 'neonV' : hs > 0.25 ? 'neonP' : 'neonT');
        let y = ya + 3;
        for (const [l0, l1] of bands.concat([[yz - 3, yz]])) {
          if (l0 - y > 2) neonQuad(nk, pt(uc - 0.6, b0 - 0.06), pt(uc + 0.6, b0 - 0.06), y, l0);
          y = l1 + 1.2;
        }
      }
    }
    const [p0, p1, q0, q1] = last,
      uc = (p0 + p1) / 2,
      vc = (q0 + q1) / 2,
      hp = Math.min(p1 - p0, q1 - q0) * 0.55;
    if (opt.eagles)
      for (const [u, v] of [
        [p0, q0],
        [p1, q0],
        [p1, q1],
        [p0, q1]
      ])
        eagle(pt, u + (u < uc ? 1.2 : -1.2), v + (v < vc ? 1.2 : -1.2), yt, 1.3);
    if (opt.tholos) {
      tholos(pt, uc, vc, (Math.min(p1 - p0, q1 - q0) / 2) * 0.72, yt, opt.goldTholos);
      return;
    }
    if (opt.dome) {
      // a drum ringed with columns, a ribbed bronze dome, a gold lantern
      const R = (Math.min(p1 - p0, q1 - q0) / 2) * 0.86,
        C = (r, y, n) => ring(pt, uc, vc, r, n || 20, y),
        hD = Math.max(5, R * 0.5);
      loft([C(R * 0.86, yt), C(R * 0.86, yt + hD)], 'loggiaDark', 'travRoof', yt);
      const nc = Math.max(10, Math.round(R * 2.2));
      for (let k = 0; k < nc; k++) {
        const a = (k / nc) * 2 * Math.PI;
        column(pt, uc + Math.cos(a) * R, vc + Math.sin(a) * R, yt, yt + hD, Math.max(0.35, R * 0.05));
      }
      loft([C(R + 0.6, yt + hD), C(R + 0.6, yt + hD + 1.2)], 'marble', 'travRoof', yt + hD, true);
      const yd = yt + hD + 1.2;
      loft(
        [0, 0.3, 0.62, 0.95, 1.25, 1.5].map(a => C(R * Math.cos(a) + 0.2, yd + R * 0.95 * Math.sin(a))),
        'bronzeP',
        'bronzeR',
        yd,
        true
      );
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 2 * Math.PI,
          sec = [0.05, 0.4, 0.8, 1.15, 1.45].map(t => {
            const rr = R * Math.cos(t) + 0.5,
              q = pt(uc + Math.cos(a) * rr, vc + Math.sin(a) * rr);
            return [q[0], yd + R * 0.95 * Math.sin(t) + 0.1, q[1]];
          });
        for (let s = 0; s < sec.length - 1; s++) {
          const a1 = sec[s],
            b1 = sec[s + 1];
          quad('W:goldR', a1, b1, [b1[0], b1[1] + 0.6, b1[2]], [a1[0], a1[1] + 0.6, a1[2]], Z2, Z2, Z2, Z2);
        }
      }
      loft([C(R * 0.16, yd + R * 0.9), C(R * 0.16, yd + R * 0.9 + R * 0.35)], 'goldR', 'glazedGold', yd, true);
      box(
        'metal',
        pt,
        uc - 0.2,
        uc + 0.2,
        vc - 0.2,
        vc + 0.2,
        yd + R * 1.2,
        yd + R * 1.2 + Math.min(18, H * 0.08),
        'dark'
      );
      return;
    }
    if (towerCrown(pt, p0, p1, q0, q1, yt)) return;
    const sq = (k, y) =>
      [
        [p0, q0],
        [p1, q0],
        [p1, q1],
        [p0, q1]
      ].map(([u, v]) => P3(pt(uc + (u - uc) * k, vc + (v - vc) * k), y));
    loft([sq(1, yt), sq(0.04, yt + hp)], 'bronzeP', 'bronzeR', yt, true);
    box(
      'metal',
      pt,
      uc - 0.25,
      uc + 0.25,
      vc - 0.25,
      vc + 0.25,
      yt + hp * 0.8,
      yt + hp + Math.min(24, H * 0.1),
      'dark'
    );
  };
  /* Roman crowns on the skyline (walkthrough of 19 Dec 2026, idea 5): the shafts that would end in the plain bronze
     pyramid get, picked by hash2 of where they stand, a small temple front, a round stepped mausoleum with a gilded cone,
     the standards' gilded eagle on a plinth, or a mast with a holographic SPQR and a steady red lamp; the tallest (over CROWN_TALL m
     above their ground) a victory group: a gilded Victoria on a bronze chariot between two horsemen. One in five keeps
     the pyramid (returns false). The top tier spans p0..p1 (u) by q0..q1 (v), its roof at yt; the front faces -v.
     W3.crownLog = [] before a build collects [kind, x, z, top, height above ground]. */
  const CROWN_TALL = 160;
  const towerCrown = (pt, p0, p1, q0, q1, yt) => {
    const uc = (p0 + p1) / 2,
      vc = (q0 + q1) / 2,
      c = pt(uc, vc),
      hg = yt - hAt(c[0], c[1]),
      h = hash2(c[0] * 1.31 + 7.7, c[1] * 0.83 + 2.9),
      w = Math.min(p1 - p0, q1 - q0),
      kind =
        hg > CROWN_TALL
          ? 'victory'
          : h < 0.2
            ? null
            : h < 0.42
              ? 'temple'
              : h < 0.62
                ? 'mausoleum'
                : h < 0.8
                  ? 'eagle'
                  : 'mast';
    if (!kind || w < (kind === 'temple' ? 12 : 6)) return false;
    if (W3.crownLog) W3.crownLog.push([kind, +c[0].toFixed(1), +c[1].toFixed(1), +yt.toFixed(1), +hg.toFixed(1)]);
    const C = (r, y, n) => ring(pt, uc, vc, r, n || 24, y);
    if (kind === 'temple') {
      // a temple standing on the roof, its pediment to the street: podium, columns all round, cella, gable roof
      // (inset clear of the corner eagles some shafts carry)
      const a0 = p0 + 2.6,
        a1 = p1 - 2.6,
        b0 = q0 + 2.6,
        b1 = q1 - 2.6,
        Wt = a1 - a0,
        Hc = clamp(Wt * 0.45, 5, 10),
        rc = Hc / 19,
        ci = rc * 1.6 + 0.4,
        y1 = yt + 1.4,
        yE = y1 + Hc;
      box('marble', pt, a0, a1, b0, b1, yt, y1, 'travRoof');
      const nf = Math.max(4, Math.round(Wt / 3.4) + 1),
        ns = Math.max(3, Math.round((b1 - b0) / 3.4));
      for (let i = 0; i < nf; i++) {
        const u = a0 + ci + (i * (Wt - 2 * ci)) / (nf - 1);
        column(pt, u, b0 + ci, y1, yE, rc);
        column(pt, u, b1 - ci, y1, yE, rc);
      }
      for (let j = 1; j < ns; j++) {
        const v = b0 + ci + (j * (b1 - b0 - 2 * ci)) / ns;
        column(pt, a0 + ci, v, y1, yE, rc);
        column(pt, a1 - ci, v, y1, yE, rc);
      }
      const ins = ci + rc * 2 + 0.8;
      box('travR', pt, a0 + ins, a1 - ins, b0 + ins, b1 - ins, y1, yE, null);
      box('marble', pt, a0, a1, b0, b1, yE, yE + 1.2, 'travRoof');
      pediment(pt, a0, a1, b0, b1, yE + 1.9, Math.min(Wt * 0.22, 5), 'tile', { group: false });
      for (const u of [a0 + 0.6, uc, a1 - 0.6]) {
        const y = yE + 1.9 + (u === uc ? Math.min(Wt * 0.22, 5) : 0);
        box('goldR', pt, u - 0.35, u + 0.35, b0 + 0.3, b0 + 1, y, y + 1.8, 'glazedGold');
      }
    } else if (kind === 'mausoleum') {
      // round and stepped like the mausoleum of Augustus: a travertine drum with a cornice, a ring of columns round a
      // second drum, a gilded cone with a finial
      const R = w * 0.46,
        h1 = clamp(w * 0.2, 3, 7),
        y1 = yt + h1,
        R2 = R * 0.7,
        h2 = clamp(w * 0.24, 3.5, 8),
        y2 = y1 + 0.8 + h2;
      loft([C(R, yt), C(R, y1)], 'travR', 'travRoof', yt);
      loft([C(R + 0.5, y1), C(R + 0.5, y1 + 0.8)], 'marble', 'travRoof', y1, true);
      loft([C(R2 * 0.78, y1 + 0.8), C(R2 * 0.78, y2)], 'loggiaDark', 'travRoof', y1 + 0.8);
      const nc = Math.max(10, Math.round((2 * Math.PI * R2) / 3));
      for (let k = 0; k < nc; k++) {
        const a = (k / nc) * 2 * Math.PI;
        column(pt, uc + Math.cos(a) * R2, vc + Math.sin(a) * R2, y1 + 0.8, y2, Math.max(0.3, h2 / 19));
      }
      loft([C(R2 + 0.5, y2), C(R2 + 0.5, y2 + 0.9)], 'marble', 'travRoof', y2, true);
      const hk = R2 * 1.1;
      loft([C(R2 * 0.95, y2 + 0.9), C(0.1, y2 + 0.9 + hk)], 'goldR', 'glazedGold', y2 + 0.9);
      box('goldR', pt, uc - 0.25, uc + 0.25, vc - 0.25, vc + 0.25, y2 + 0.6 + hk, y2 + 2.6 + hk, 'glazedGold');
    } else if (kind === 'eagle') {
      // the gilded eagle of the standards (aquila, 40-classical-parts.js), wings spread, on a stepped marble plinth with
      // a bronze band
      const s = clamp(w * 0.4, 4.5, 9),
        pw = Math.max(1.6, s * 0.3),
        yP = yt + 0.8 + s * 0.35;
      box('marble', pt, uc - pw * 1.6, uc + pw * 1.6, vc - pw * 1.6, vc + pw * 1.6, yt, yt + 0.8, 'travRoof');
      box('marble', pt, uc - pw, uc + pw, vc - pw, vc + pw, yt + 0.8, yP - 0.5, 'travRoof');
      box('bronzeP', pt, uc - pw - 0.1, uc + pw + 0.1, vc - pw - 0.1, vc + pw + 0.1, yP - 0.5, yP, 'bronzeR');
      aquila(pt, uc, vc, yP, s);
    } else if (kind === 'mast') {
      // a steel mast on a bronze base, the holographic SPQR on two crossed planes, a steady red lamp at the tip
      const hm = clamp(w * 1.6, 18, 36),
        hw = clamp(w * 0.32, 4, 7),
        yH = yt + hm * 0.55;
      box('bronzeP', pt, uc - 1.2, uc + 1.2, vc - 1.2, vc + 1.2, yt, yt + 1.6, 'bronzeR');
      box('metal', pt, uc - 0.3, uc + 0.3, vc - 0.3, vc + 0.3, yt + 1.6, yt + hm, 'dark');
      for (const [du, dv] of [
        [1, 0],
        [0, 1]
      ]) {
        const A = pt(uc - du * hw, vc - dv * hw),
          B = pt(uc + du * hw, vc + dv * hw);
        // one face each way, so the letters read the right way round from both sides
        for (const [L, R] of [
          [A, B],
          [B, A]
        ])
          quad('W:holoSPQR', P3(L, yH), P3(R, yH), P3(R, yH + hw), P3(L, yH + hw), [0, 0], [1, 0], [1, 1], [0, 1]);
      }
      avLamps.push(c[0], c[1], yt + hm + 0.3);
    } else {
      // the victory group: a long plinth, a bronze chariot with Victoria in gold, a bronze horseman each side
      const s = clamp(w * 0.13, 2, 3.6),
        L = Math.min(p1 - p0 - 2, s * 9),
        D = Math.min(q1 - q0 - 2, s * 4),
        yP = yt + 2.4;
      box('marble', pt, uc - L / 2, uc + L / 2, vc - D / 2, vc + D / 2, yt, yP - 0.5, 'travRoof');
      box(
        'bronzeP',
        pt,
        uc - L / 2 - 0.1,
        uc + L / 2 + 0.1,
        vc - D / 2 - 0.1,
        vc + D / 2 + 0.1,
        yP - 0.5,
        yP,
        'bronzeR'
      );
      box('bronzeP', pt, uc - s * 0.9, uc + s * 0.9, vc - s * 0.5, vc + s * 0.7, yP, yP + s * 0.9, 'bronzeR');
      statue(pt, uc, vc, yP + s * 0.9, s, 'goldR', { kind: 'victoria' });
      for (const sg of [-1, 1])
        statue(pt, uc + sg * L * 0.32, vc, yP, s * 0.9, 'bronzeP', { kind: 'equestrian', wide: true });
    }
    return true;
  };
  /* The podium of a skyline tower, 9.6 m: a portico two storeys high. The wall stands PORTICO_D back behind a row of
     columns on a stylobate with a step, antae at the ends, an entablature with the guild's inscription and a marble soffit,
     bronze lanterns hung between the columns. */
  const PORTICO_D = 3.6;
  // a hanging lantern: a rod from the soffit, a stepped bronze cap, a glass body (lit at night) between corner posts, a base
  const lantern = (pt, u, v, yTop) => {
    const B = (h, y0, y1, key, roof) => box(key, pt, u - h, u + h, v - h, v + h, y0, y1, roof);
    B(0.03, yTop - 1.1, yTop, 'bronzeP', null);
    B(0.14, yTop - 1.22, yTop - 1.1, 'bronzeP', 'bronzeR');
    B(0.3, yTop - 1.36, yTop - 1.22, 'bronzeP', 'bronzeR');
    B(0.22, yTop - 2.0, yTop - 1.36, 'megaLamp', null);
    for (const [du, dv] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ])
      box(
        'bronzeP',
        pt,
        u + du * 0.24 - 0.035,
        u + du * 0.24 + 0.035,
        v + dv * 0.24 - 0.035,
        v + dv * 0.24 + 0.035,
        yTop - 2.0,
        yTop - 1.36,
        null
      );
    B(0.27, yTop - 2.1, yTop - 2.0, 'bronzeP', 'bronzeR');
    B(0.06, yTop - 2.3, yTop - 2.1, 'bronzeP', null);
  };
  const portico = (pt, u0, u1, v0, v1, yF, y0, yP, nOut, hs) => {
    const yS = yF + 0.45,
      yE = yP - 1.7,
      vb = v0 + PORTICO_D;
    solid(box('travArch', pt, u0, u1, vb, v1, y0, yP, 'travRoof'), y0, yP);
    wall(pick(['arcR1', 'arcR3', 'arcR2'], hs), pt(u0, vb - 0.05), pt(u1, vb - 0.05), yS, yS + 4.8, yS);
    door(pt(u0, vb - 0.08), pt(u1, vb - 0.08), nOut, yS, 3, 4.2, 'arcDoor', 0);
    solid(box('marble', pt, u0, u1, v0, vb, y0, yS, 'travRoof'), y0, yS);
    box('marble', pt, u0 + 1.4, u1 - 1.4, v0 - 0.9, v0, y0, yF + 0.22, 'travRoof');
    for (const [a, b] of [
      [u0, u0 + 1.5],
      [u1 - 1.5, u1]
    ])
      solid(box('travArch', pt, a, b, v0, vb, yS, yE, null), yS, yE);
    box('marble', pt, u0 - 0.2, u1 + 0.2, v0 - 0.25, vb, yE, yP - 0.7, 'travRoof');
    const kS = bk('W:marble'),
      [A, B, C, D] = [pt(u0, v0), pt(u1, v0), pt(u1, vb), pt(u0, vb)].map(q => P3(q, yE));
    // both windings: the lot frames are not all of one handedness
    for (const [p, q, r] of [
      [A, B, C],
      [A, C, D],
      [A, C, B],
      [A, D, C]
    ])
      tri3(kS, p, q, r, Z2, Z2, Z2);
    decal('in' + (((hs * 97) | 0) % INSCR.length), pt, u0 + 1.2, u1 - 1.2, v0 - 0.32, yE + 0.15, yE + 0.85);
    const nc = Math.max(3, Math.round((u1 - u0 - 3) / 4.2)),
      sp = (u1 - u0 - 4.4) / nc;
    for (let j = 0; j <= nc; j++) {
      column(pt, u0 + 2.2 + j * sp, v0 + 0.9, yS, yE, 0.5);
      if (j < nc) lantern(pt, u0 + 2.2 + (j + 0.5) * sp, v0 + 1.8, yE);
    }
  };
  /* Imperial skyline towers, each on a two-storey Roman portico. pt(u, v) has its front at v0, facing toward smaller v.
     0: a fluted column with a capital and a gold dome or tholos; 1: a classical-Gothic setback tower with pinnacles and a gilded spire;
     2: an ivory slab with an arched top and a glass bay; 3: a smooth white sculptural tower, tapering and leaning. */
  /* a steady red lamp on top of each tall tower (walkthrough of 19 Dec 2026, idea 3: the skyline reads at night), on a
     mast from the middle of its roof (the shafts narrow in tiers, so the plot's corners lie out in the air; the leaning tower,
     kind 3, has its top elsewhere and gets none); drawn as one cloud of points when the buckets are flushed
     (99-hand-landmarks.js) */
  const avLamps = [];
  const skyTower = (kind, pt, u0, u1, v0, v1, yF, y0, H, hs, hs2) => {
    if (H > 90 && kind !== 3) {
      const uc = (u0 + u1) / 2,
        vc = (v0 + v1) / 2;
      box('metal', pt, uc - 0.12, uc + 0.12, vc - 0.12, vc + 0.12, yF + H - 6, yF + H + 9, null); // a mast for it
      avLamps.push(...pt(uc, vc), yF + H + 9.3);
    }
    const o0 = pt(0, 0),
      o1 = pt(0, -1),
      nOut = [o1[0] - o0[0], o1[1] - o0[1]],
      t1 = pt(1, 0),
      tan = [t1[0] - o0[0], t1[1] - o0[1]],
      yP = yF + 9.6,
      yT = yF + H;
    portico(pt, u0, u1, v0, v1, yF, y0, yP, nOut, hs);
    box('marble', pt, u0 - 0.4, u1 + 0.4, v0 - 0.4, v1 + 0.4, yP - 0.7, yP, 'travRoof');
    // the guild's screen on the recessed wall, between the arcade and the entablature
    const sh = Math.min(5, (u1 - u0) * 0.2, yP - 7.4 - yF);
    screenDecal(
      ((hs * 7) | 0) % 5,
      pt,
      (u0 + u1) / 2 - sh,
      (u0 + u1) / 2 + sh,
      v0 + PORTICO_D - 0.12,
      yF + 5.4,
      yF + 5.4 + sh
    );
    const a0 = u0 + 3,
      a1 = u1 - 3,
      b0 = v0 + 3,
      b1 = v1 - 3,
      cu = (a0 + a1) / 2,
      cv = (b0 + b1) / 2,
      W = (a1 - a0) / 2,
      Dd = (b1 - b0) / 2,
      R = Math.min(W, Dd);
    if (R < 5) return;
    const anchor = (y0a, y1a, vA) =>
      W3.rbr.push({
        c: pt(cu, vA === undefined ? b0 : vA),
        n: nOut,
        t: tan,
        y0: y0a,
        y1: y1a,
        yF: yF + 2,
        used: 0,
        long: true
      });
    // a vertical neon sign: vs0..vs3, or X5 THERMAE / X6 CAVPONA (kept near their drawn proportions, centred on the span)
    const vsign = (u, yb, h) => {
      const n = ((hs2 * 9) | 0) % 6,
        k = n < 4 ? 'W:vs' + n : 'W:vsR2',
        [c0, c1, c2, c3] = n < 4 ? [0, 0, 1, 1] : R2SIGNS.cell('vsR2', n - 4),
        A = pt(u, b0 - 0.3),
        B = pt(u, b0 - 2.6),
        A2 = pt(u + 0.14, b0 - 0.3),
        B2 = pt(u + 0.14, b0 - 2.6);
      if (n >= 4) {
        const h2 = Math.min(h, 18);
        yb += (h - h2) / 2;
        h = h2;
      }
      quad(k, P3(A, yb), P3(B, yb), P3(B, yb + h), P3(A, yb + h), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
      quad(k, P3(B2, yb), P3(A2, yb), P3(A2, yb + h), P3(B2, yb + h), [c2, c1], [c0, c1], [c0, c3], [c2, c3]);
    };
    if (kind === 0) {
      const key = pick(['stoneGrid', 'ivoryW', 'travR'], hs2),
        C8 = (rr, y) => ring(pt, cu, cv, rr, 8, y),
        C = (rr, y) => ring(pt, cu, cv, rr, 24, y);
      const tiers = [
        [0, 0.52, R],
        [0.52, 0.76, R * 0.8],
        [0.76, 0.9, R * 0.62]
      ];
      let top = 0,
        rTop = R;
      tiers.forEach(([f0, f1, r], ti) => {
        const ya = yP + (yT - yP) * f0,
          yz = yP + (yT - yP) * f1;
        loft([C8(r, ya), C8(r, yz)], key, 'travRoof', ya, true);
        piers(key, polyFaces(C8(r, 0).map(q => [q[0], q[2]])), ya, yz, true);
        solid(
          C8(r, 0).map(q => [q[0], q[2]]),
          ya,
          yz
        );
        loft([C8(r + 0.9, yz - 1.2), C8(r + 0.9, yz)], 'marble', 'travRoof', yz - 1.2, true);
        loft([C8(r + 0.85, yz - 1.6), C8(r + 0.85, yz - 1.2)], 'megaLamp', 'megaLamp', yz - 1.6, true);
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * 2 * Math.PI,
            t = 0.35;
          neonQuad(
            ti === 0 ? 'neonC' : 'neonV',
            pt(cu + Math.cos(a - 0.02) * (r + 0.12), cv + Math.sin(a - 0.02) * (r + 0.12)),
            pt(cu + Math.cos(a + 0.02) * (r + 0.12), cv + Math.sin(a + 0.02) * (r + 0.12)),
            ya + 2,
            yz - 1.4
          );
        }
        const rn = ti < 2 ? tiers[ti + 1][2] : 0;
        if (ti < 2 && r - rn > 2.4) {
          // a ring of columns on the setback terrace, carrying a cornice round the next tier
          const rc = (r + rn) / 2 + 0.3,
            n = Math.max(8, Math.round((2 * Math.PI * rc) / 4.5));
          for (let j = 0; j < n; j++) {
            const a = ((j + 0.5) / n) * 2 * Math.PI;
            column(pt, cu + Math.cos(a) * rc, cv + Math.sin(a) * rc, yz, yz + 10, 0.6);
          }
          loft([C(rc + 1, yz + 10), C(rc + 1, yz + 11.4)], 'marble', 'travRoof', yz + 10, true);
          for (let j = 0; j < 4; j++)
            brazier(
              pt,
              cu + Math.cos((j * Math.PI) / 2 + 0.4) * (r - 0.8),
              cv + Math.sin((j * Math.PI) / 2 + 0.4) * (r - 0.8),
              yz
            );
        }
        top = yz;
        rTop = r;
      });
      tholos(pt, cu, cv, rTop * 0.8, top, hs2 > 0.3);
      anchor(yP + 10, yP + (yT - yP) * 0.5 - 4, cv - R * 0.92);
    } else if (kind === 1) {
      const key = pick(['stoneGrid', 'travR', 'ivoryW', 'stoneGrid'], hs2),
        tiers = [
          [0, 0.5, 0],
          [0.5, 0.72, W * 0.16],
          [0.72, 0.88, W * 0.3],
          [0.88, 1, W * 0.42]
        ];
      let last = null;
      for (const [f0, f1, i] of tiers) {
        const ii = Math.min(i, W - 3, Dd - 3),
          ya = yP + (yT - yP) * f0,
          yz = yP + (yT - yP) * f1,
          p0 = a0 + ii,
          p1 = a1 - ii,
          q0 = b0 + ii,
          q1 = b1 - ii;
        tierBody(key, pt, p0, p1, q0, q1, ya, yz);
        box('marble', pt, p0 - 0.4, p1 + 0.4, q0 - 0.4, q1 + 0.4, yz - 0.7, yz, 'travRoof');
        corniceLight(rectFaces(pt, p0, p1, q0, q1), yz + 0.25);
        if (f1 < 1)
          for (const [u, v] of [
            [p0, q0],
            [p1, q0],
            [p1, q1],
            [p0, q1]
          ])
            loft(
              [
                [
                  [-0.9, -0.9],
                  [0.9, -0.9],
                  [0.9, 0.9],
                  [-0.9, 0.9]
                ].map(([du, dv]) => P3(pt(u + du, v + dv), yz)),
                [
                  [-0.05, -0.05],
                  [0.05, -0.05],
                  [0.05, 0.05],
                  [-0.05, 0.05]
                ].map(([du, dv]) => P3(pt(u + du, v + dv), yz + 7))
              ],
              'marble',
              'travRoof',
              yz,
              true
            );
        last = [p0, p1, q0, q1, yz];
      }
      const [p0, p1, q0, q1, yz] = last,
        sq = (k, y) =>
          [
            [p0, q0],
            [p1, q0],
            [p1, q1],
            [p0, q1]
          ].map(([u, v]) => P3(pt(cu + (u - cu) * k, cv + (v - cv) * k), y));
      // the crown: a slim gilded spire on a few, otherwise a hologram statue, a holographic fountain, or stacked neon crowns
      const rr = (Math.min(p1 - p0, q1 - q0) / 2) * 0.82,
        C = (r, y, n) => ring(pt, cu, cv, r, n || 24, y),
        crown = Math.floor((hs * 13.7 + hs2 * 5.3) * 10) % 4;
      if (crown === 0) {
        loft([sq(0.55, yz), sq(0.03, yz + Math.min(38, H * 0.14))], 'goldR', 'glazedGold', yz, true);
        for (const [u, v] of [
          [p0, q0],
          [p1, q0],
          [p1, q1],
          [p0, q1]
        ])
          eagle(pt, u, v, yz, 1.4);
      } else if (crown === 1) {
        // a giant hologram on a round plinth, a neon ring at its feet
        loft([C(rr * 0.6, yz), C(rr * 0.6, yz + 2.2)], 'marble', 'travRoof', yz, true);
        loft(
          [C(rr * 0.5, yz + 2.22), C(rr * 0.5, yz + 2.35)],
          hs2 > 0.5 ? 'neonV' : 'neonC',
          'travRoof',
          yz + 2.22,
          true
        );
        statue(pt, cu, cv, yz + 2.35, clamp(rr * 0.75, 2.4, 5.5), hs2 > 0.5 ? 'holoV' : 'holoC', { wide: true });
        for (const [u, v] of [
          [p0 + 1, q0 + 1],
          [p1 - 1, q1 - 1]
        ])
          brazier(pt, u, v, yz);
      } else if (crown === 2) {
        // a holographic fountain: a glowing pool, three bowls of light stacked on a stem, sheets of water falling between them
        loft(
          [C(rr, yz), C(rr, yz + 1.2), C(rr - 0.5, yz + 1.2), C(rr - 0.5, yz + 0.8)],
          'marble',
          'travRoof',
          yz,
          false
        );
        flat(
          'aquaGlow',
          C(rr - 0.5, 0).map(q => [q[0], q[2]]),
          yz + 0.9
        );
        let below = yz + 0.9,
          rb = rr - 0.5;
        for (let k = 0; k < 3; k++) {
          const r = rr * (0.62 - k * 0.17),
            y = yz + 5 + k * 5;
          loft([C(0.5, below), C(0.45, y - 1)], 'marble', 'travRoof', below, false);
          loft([C(r * 0.25, y - 1.2), C(r, y)], k % 2 ? 'holoV' : 'holoC', 'holoC', y - 1.2, false);
          const top = C(r, y, 16),
            bot = C(Math.min(rb, r * 1.25), below, 16);
          for (let i = 0; i < 16; i++) {
            const j2 = (i + 1) % 16;
            quad('W:aquaFall', top[i], top[j2], bot[j2], bot[i], Z2, Z2, Z2, Z2);
          }
          below = y - 0.3;
          rb = r;
        }
        loft([C(0.7, below), C(0.05, below + 9)], 'holoC', 'holoC', below, false);
      } else {
        // crowns of neon: rings stepping in and up, a gold finial
        for (let k = 0; k < 5; k++) {
          const r = rr * (0.9 - k * 0.16),
            y = yz + 1 + k * 3.2;
          loft([C(r, y), C(r, y + 0.5)], k % 2 ? 'neonV' : 'neonC', 'travRoof', y, false);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 2 * Math.PI;
            box(
              'marble',
              pt,
              cu + Math.cos(a) * r - 0.2,
              cu + Math.cos(a) * r + 0.2,
              cv + Math.sin(a) * r - 0.2,
              cv + Math.sin(a) * r + 0.2,
              y - 3.2 + (k ? 0 : 2.2),
              y,
              'travRoof'
            );
          }
        }
        box('goldR', pt, cu - 0.4, cu + 0.4, cv - 0.4, cv + 0.4, yz, yz + 22, 'glazedGold');
      }
      vsign(a0 + 1.5, yP + 6, Math.min(70, (yT - yP) * 0.45));
      anchor(yP + 10, yP + (yT - yP) * 0.5 - 4);
    } else if (kind === 2) {
      const Hs = Math.max(20, yT - yP - W),
        sh = new THREE.Shape();
      sh.moveTo(-W, 0);
      sh.lineTo(W, 0);
      sh.lineTo(W, Hs);
      sh.absarc(0, Hs, W, 0, Math.PI, false);
      sh.lineTo(-W, 0);
      extrudeV(sh, b1 - b0, (u, v) => pt(cu + u, v), b0, yP, 'marble');
      solid([pt(a0, b0), pt(a1, b0), pt(a1, b1), pt(a0, b1)], yP, yP + Hs + W * 0.6);
      // long sides: window bays between stone ribs, banded every few floors with a neon line; a sky garden part way up; a rose window in the arch
      for (const u of [a0 - 0.05, a1 + 0.05])
        wall(
          'stoneGrid',
          u < cu ? pt(u, b1 - 1) : pt(u, b0 + 1),
          u < cu ? pt(u, b0 + 1) : pt(u, b1 - 1),
          yP + 1,
          yP + Hs,
          yP
        );
      for (const [ua, ub] of [
        [cu - W + 0.7, cu - W * 0.4],
        [cu + W * 0.4, cu + W - 0.7]
      ])
        if (ub - ua > 2) {
          wall('stoneGrid', pt(ua, b0 - 0.06), pt(ub, b0 - 0.06), yP + 1, yP + Hs - 2, yP);
          wall('stoneGrid', pt(ub, b1 + 0.06), pt(ua, b1 + 0.06), yP + 1, yP + Hs - 2, yP);
        }
      for (const v of [b0 - 0.4, b1])
        for (const u of [cu - W * 0.4 - 0.5, cu + W * 0.4])
          box('ivoryW', pt, u, u + 0.5, v, v + 0.4, yP + 1, yP + Hs, 'travRoof');
      for (let y = yP + 18; y < yP + Hs - 6; y += 18)
        for (const v of [b0 - 0.62, b1 + 0.62])
          neonQuad(
            hs2 > 0.5 ? 'neonV' : 'neonC',
            v < cv ? pt(cu - W, v) : pt(cu + W, v),
            v < cv ? pt(cu + W, v) : pt(cu - W, v),
            y + 0.1,
            y + 0.35
          );
      const nr = Math.max(2, Math.round((b1 - b0) / 7));
      for (let k = 0; k <= nr; k++) {
        const v = b0 + 1 + ((b1 - b0 - 2) * k) / nr;
        for (const u of [a0 - 0.45, a1 + 0.05])
          box('ivoryW', pt, u, u + 0.4, v - 0.45, v + 0.45, yP + 1, yP + Hs, 'travRoof');
      }
      for (let y = yP + 18; y < yP + Hs - 6; y += 18) {
        box('marble', pt, a0 - 0.6, a1 + 0.6, b0 - 0.3, b1 + 0.3, y, y + 0.7, 'travRoof');
        for (const u of [a0 - 0.62, a1 + 0.62])
          neonQuad(
            hs2 > 0.5 ? 'neonV' : 'neonC',
            u < cu ? pt(u, b1) : pt(u, b0),
            u < cu ? pt(u, b0) : pt(u, b1),
            y + 0.1,
            y + 0.35
          );
      }
      {
        const yN = yP + Math.round((Hs * 0.55) / 18) * 18 + 1,
          uL = a0 - 0.12,
          uR = a1 + 0.12;
        for (const u of [uL, uR]) {
          const s2 = u < cu ? -1 : 1;
          box(
            'loggiaDark',
            pt,
            Math.min(u, u + s2 * 0.1),
            Math.max(u, u + s2 * 0.1),
            b0 + 2,
            b1 - 2,
            yN,
            yN + 6.5,
            'loggiaDark'
          );
          box(
            'marble',
            pt,
            Math.min(u, u + s2 * 1.6),
            Math.max(u, u + s2 * 1.6),
            b0 + 1.6,
            b1 - 1.6,
            yN - 0.3,
            yN,
            'travRoof'
          );
          box(
            'hedge',
            pt,
            Math.min(u + s2 * 0.9, u + s2 * 1.5),
            Math.max(u + s2 * 0.9, u + s2 * 1.5),
            b0 + 2,
            b1 - 2,
            yN,
            yN + 1.1,
            'hedgeTop'
          );
          wall(
            'iron',
            pt(u + s2 * 1.6, s2 < 0 ? b1 - 1.6 : b0 + 1.6),
            pt(u + s2 * 1.6, s2 < 0 ? b0 + 1.6 : b1 - 1.6),
            yN,
            yN + 1.1,
            yN
          );
        }
      }
      for (const [v, dir] of [
        [b0 - 0.1, -1],
        [b1 + 0.1, 1]
      ]) {
        const yc = yP + Hs + W * 0.1,
          r = W * 0.55,
          C = (a, rr) => P3(pt(cu + Math.cos(a) * rr, v), yc + Math.sin(a) * rr);
        for (let i = 0; i < 24; i++) {
          const a0r = (i / 24) * 2 * Math.PI,
            a1r = ((i + 1) / 24) * 2 * Math.PI;
          quad('W:loggiaDark', C(a0r, 0), C(a1r, 0), C(a1r, r), C(a0r, r), Z2, Z2, Z2, Z2);
          quad('W:loggiaDark', C(a1r, 0), C(a0r, 0), C(a0r, r), C(a1r, r), Z2, Z2, Z2, Z2);
          quad('W:neonC', C(a0r, r), C(a1r, r), C(a1r, r + 0.4), C(a0r, r + 0.4), Z2, Z2, Z2, Z2);
          quad('W:neonC', C(a1r, r), C(a0r, r), C(a0r, r + 0.4), C(a1r, r + 0.4), Z2, Z2, Z2, Z2);
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 2 * Math.PI,
            w2 = 0.12,
            A1 = P3(pt(cu - Math.sin(a) * w2, v + dir * 0.02), yc + Math.cos(a) * w2),
            A2 = P3(pt(cu + Math.sin(a) * w2, v + dir * 0.02), yc - Math.cos(a) * w2),
            B1 = P3(
              pt(cu + Math.cos(a) * r - Math.sin(a) * w2, v + dir * 0.02),
              yc + Math.sin(a) * r + Math.cos(a) * w2
            ),
            B2 = P3(
              pt(cu + Math.cos(a) * r + Math.sin(a) * w2, v + dir * 0.02),
              yc + Math.sin(a) * r - Math.cos(a) * w2
            );
          quad('W:neonC', A1, A2, B2, B1, Z2, Z2, Z2, Z2);
          quad('W:neonC', A2, A1, B1, B2, Z2, Z2, Z2, Z2);
        }
      }
      for (const v of [b0 - 0.05, b1 + 0.05]) {
        wall('glassRB', pt(cu - W * 0.36, v), pt(cu + W * 0.36, v), yP + 6, yP + Hs + W * 0.25, yP);
        neonQuad(
          'neonC',
          pt(cu - 0.18, v - (v < cv ? 0.04 : -0.04)),
          pt(cu + 0.18, v - (v < cv ? 0.04 : -0.04)),
          yP + 6,
          yP + Hs + W * 0.85
        );
      }
      box(
        'goldR',
        pt,
        cu - 0.5,
        cu + 0.5,
        cv - 0.5,
        cv + 0.5,
        yP + Hs + W,
        yP + Hs + W + Math.min(16, H * 0.07),
        'glazedGold'
      );
      anchor(yP + 10, yP + Hs - 4);
    } else {
      const N = 10,
        M2 = 28,
        secs = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N,
          y = yP + (yT - yP) * t,
          rr = R * (1 - 0.55 * Math.pow(t, 1.6)) * (1 + 0.06 * Math.sin(t * 7 + hs * 6)) + 0.4,
          ox = R * 0.28 * Math.sin(Math.PI * t * 0.9) * (hs2 > 0.5 ? 1 : -1),
          sec = [];
        for (let j = 0; j < M2; j++) {
          const a = (j / M2) * 2 * Math.PI;
          sec.push(P3(pt(cu + ox + Math.cos(a) * rr * 1.15, cv + Math.sin(a) * rr * 0.82), y));
        }
        secs.push(sec);
      }
      const top = secs[N];
      secs.push(
        top.map(q => [
          q[0] * 0.2 + (top.reduce((a, b) => a + b[0], 0) / M2) * 0.8,
          q[1] + R * 0.6,
          q[2] * 0.2 + (top.reduce((a, b) => a + b[2], 0) / M2) * 0.8
        ])
      );
      loft(secs, 'ivoryW', 'travRoof', yP, true);
      solid(
        secs[0].map(q => [q[0], q[2]]),
        yP,
        yP + (yT - yP) * 0.75
      );
      for (let k = 2; k < N; k += 3)
        loft(
          [secs[k].map(q => [q[0], q[1], q[2]]), secs[k].map(q => [q[0], q[1] + 0.5, q[2]])].map(sec => {
            const cx = sec.reduce((a, b) => a + b[0], 0) / M2,
              cz = sec.reduce((a, b) => a + b[2], 0) / M2;
            return sec.map(q => [cx + (q[0] - cx) * 1.02, q[1], cz + (q[2] - cz) * 1.02]);
          }),
          'neonV',
          'travRoof',
          0,
          true
        );
      anchor(yP + 10, yP + (yT - yP) * 0.3, cv - R * 0.82 * 0.9);
    }
  };
  /* Temple-corporations. pt(u, v) has its front at v0, facing toward smaller v.
     A: a temple porch at the front, the tower rising out of the cella behind it.
     B: giant order: columns run the full height of a glass body, and the pediment crowns it.
     gd: the guild it belongs to (item 65, 51-guilds.js), or none (the Academy plaza). */
  const templeTower = (kind, pt, u0, u1, v0, v1, yF, y0, H, hs, hs2, sky, gd) => {
    const W = (u1 - u0) / 2,
      uc = (u0 + u1) / 2,
      D = v1 - v0,
      yP = yF + 2.4,
      sv = Math.min(3, D * 0.1),
      o0 = pt(0, 0),
      o1 = pt(0, -1),
      nOut = [o1[0] - o0[0], o1[1] - o0[1]];
    const key =
      kind === 'B'
        ? pick(['glassRB', 'bronze', 'glassB', 'glassRB'], hs2)
        : pick(['glassR', 'glassRB', 'gioTop', 'goldGlass', 'travR', 'glassR', 'bronze', 'latTop'], hs2);
    solid(box('marble', pt, u0, u1, v0 + sv, v1, y0, yP, 'travRoof'), y0, yP);
    for (let s = 0; s < 4; s++)
      box('marble', pt, u0 + 1.2, u1 - 1.2, v0 + (sv * s) / 4, v0 + sv, y0, yF + (2.4 * (s + 1)) / 4, 'travRoof');
    if (kind === 'A') {
      const P = clamp(D * 0.28, 7, 12),
        vp0 = v0 + sv + 0.4,
        vp1 = vp0 + P,
        Hc = clamp(W * 0.75, 9, 18),
        rc = Hc / 19,
        nc = 2 * W > 30 ? 8 : 6;
      const cu0 = u0 + 1 + rc * 1.5,
        sp = (2 * W - 2 - rc * 3) / (nc - 1),
        yE = yP + Hc,
        hp = Math.min(W * 0.3, 7);
      for (const v of [vp0 + rc * 1.6, vp0 + P * 0.55])
        for (let i = 0; i < nc; i++) column(pt, cu0 + i * sp, v, yP, yE, rc);
      box('marble', pt, u0 + 0.4, u1 - 0.4, vp0, vp1, yE, yE + 2, 'travRoof');
      wall('loggiaDark', pt(u0 + 0.8, vp1 - 0.04), pt(u1 - 0.8, vp1 - 0.04), yP, yE, yP);
      flat('loggiaDark', [pt(u0 + 0.4, vp0), pt(u1 - 0.4, vp0), pt(u1 - 0.4, vp1), pt(u0 + 0.4, vp1)], yE - 0.02);
      pediment(pt, u0 + 0.4, u1 - 0.4, vp0, vp1, yE + 2.9, hp, 'tile', gd ? { centre: false } : null);
      if (gd) guildPediment(gd, pt, u0 + 0.4, u1 - 0.4, vp0, yE + 2.9, hp);
      for (const u of [u0 + 0.8, uc, u1 - 0.8]) {
        const y = yE + 2.9 + (u === uc ? hp : 0);
        box('bronzeP', pt, u - 0.35, u + 0.35, vp0 + 0.2, vp0 + 0.9, y, y + 2.2, 'bronzeR');
      }
      if (gd) guildVow(gd, pt, u0 + 0.9, u1 - 0.9, vp0 - 0.06, yE + 0.3, yE + 1.7);
      else decal('in' + (((hs * 97) | 0) % INSCR.length), pt, u0 + 0.9, u1 - 0.9, vp0 - 0.06, yE + 0.3, yE + 1.7);
      const yC = yE + 2 + hp;
      solid(box('travR', pt, u0 + 0.8, u1 - 0.8, vp1, v1, yP, yC, 'travRoof'), yP, yC);
      door(pt(u0 + 0.8, vp1), pt(u1 - 0.8, vp1), nOut, yP, 3.4, 6.5, 'arcDoor', 0);
      if (gd) {
        guildGuards(pt, uc, 2.8, vp1 - 1.3, yP);
        guildGod(gd, pt, uc, vp1 + 1, yC, clamp(W * 0.17, 1.4, 3.2));
      }
      for (const uu of [u0 + 3.2, u1 - 3.2]) {
        const yb0 = yE - 0.5 - Math.min(9, Hc - 2);
        if (gd) guildBanner(gd, pt, uu - 1.1, uu + 1.1, vp1 - 0.1, yb0, yE - 0.5);
        else bannerDecal(hash2(uu * 0.7 + hs, hs2 * 9.1), pt, uu - 1.1, uu + 1.1, vp1 - 0.1, yb0, yE - 0.5);
      }
      shaft(pt, u0 + 2.5, u1 - 2.5, vp1 + 2, v1 - 2, yC, Math.max(yC + 30, yF + H), key, hs, {
        dome: hs2 > 0.45 && hs2 < 0.78,
        tholos: hs2 >= 0.78,
        goldTholos: hs > 0.7,
        eagles: hs > 0.55,
        sky: sky && H > 150,
        neon: gd && gd.neon,
        mark: gd && guildShaft(gd)
      });
    } else {
      // B: a whole temple at real scale, columns all round; the tower rises from the back of its roof, behind the pediment
      const b0 = v0 + sv,
        D2 = v1 - b0,
        Hc = clamp(W * 0.72, 11, 18),
        rc = Hc / 19,
        ci = rc * 1.6 + 0.5,
        yE = yP + Hc;
      const nf = Math.max(6, Math.round((2 * W) / 4.4) + 1),
        ns = Math.max(3, Math.round(D2 / 4.4));
      for (let i = 0; i < nf; i++) {
        const u = u0 + ci + (i * (2 * W - 2 * ci)) / (nf - 1);
        column(pt, u, b0 + ci, yP, yE, rc);
        column(pt, u, v1 - ci, yP, yE, rc);
      }
      for (let j = 1; j < ns; j++) {
        const v = b0 + ci + (j * (D2 - 2 * ci)) / ns;
        column(pt, u0 + ci, v, yP, yE, rc);
        column(pt, u1 - ci, v, yP, yE, rc);
      }
      const ins = ci + rc * 2 + 1.4;
      solid(box('travR', pt, u0 + ins, u1 - ins, b0 + ins, v1 - ins, yP, yE, null), yP, yE);
      wall('loggiaDark', pt(u0 + ins, b0 + ins - 0.05), pt(u1 - ins, b0 + ins - 0.05), yP, yE, yP);
      door(
        pt(u0 + ins, b0 + ins - 0.1),
        pt(u1 - ins, b0 + ins - 0.1),
        nOut,
        yP,
        4,
        Math.min(8, Hc - 2.5),
        'arcDoor',
        0
      );
      for (const uu of [uc - W * 0.36, uc + W * 0.36])
        if (gd) guildBanner(gd, pt, uu - 1.3, uu + 1.3, b0 + ins - 0.12, yP + 2, yE - 1.5);
        else bannerDecal(hash2(uu * 0.7 + hs, hs2 * 9.1), pt, uu - 1.3, uu + 1.3, b0 + ins - 0.12, yP + 2, yE - 1.5);
      if (gd) guildGuards(pt, uc, 3.1, b0 + ci + rc + (ins - ci - rc) / 2, yP);
      box('marble', pt, u0 + 0.3, u1 - 0.3, b0 + 0.3, v1 - 0.3, yE, yE + 2.2, 'travRoof');
      neonQuad('neonV', pt(u0 + 0.5, b0 + 0.26), pt(u1 - 0.5, b0 + 0.26), yE + 0.1, yE + 0.35);
      if (gd) guildVow(gd, pt, u0 + 1, u1 - 1, b0 + 0.24, yE + 0.45, yE + 2.0);
      else decal('in' + (((hs2 * 97) | 0) % INSCR.length), pt, u0 + 1, u1 - 1, b0 + 0.24, yE + 0.45, yE + 2.0);
      const vm = b0 + clamp(D2 * 0.42, 10, 22),
        hp = Math.min(W * 0.3, 9);
      pediment(pt, u0 + 0.3, u1 - 0.3, b0 + 0.3, vm, yE + 3.1, hp, 'tile', gd ? { centre: false } : null);
      if (gd) guildPediment(gd, pt, u0 + 0.3, u1 - 0.3, b0 + 0.3, yE + 3.1, hp);
      for (const u of [u0 + 0.8, uc, u1 - 0.8]) {
        const y = yE + 3.1 + (u === uc ? hp : 0);
        box('bronzeP', pt, u - 0.35, u + 0.35, b0 + 0.6, b0 + 1.3, y, y + 2.4, 'bronzeR');
      }
      // the roof terrace behind the pediment: balustrade, braziers
      const yR = yE + 2.2;
      for (const [A2, B2] of [
        [
          [u0 + 0.4, vm],
          [u0 + 0.4, v1 - 0.4]
        ],
        [
          [u1 - 0.4, vm],
          [u1 - 0.4, v1 - 0.4]
        ],
        [
          [u0 + 0.4, v1 - 0.4],
          [u1 - 0.4, v1 - 0.4]
        ]
      ])
        wall('marble', pt(...A2), pt(...B2), yR, yR + 1.0, yR);
      const a0 = u0 + W * 0.3,
        a1 = u1 - W * 0.3;
      let tb0 = vm + 3,
        tb1 = v1 - ins + 1;
      if (tb1 - tb0 < 9) tb0 = tb1 - 9;
      for (const [u, v] of [
        [u0 + 1.6, vm + 1.4],
        [u1 - 1.6, vm + 1.4],
        [u0 + 1.6, v1 - 1.6],
        [u1 - 1.6, v1 - 1.6]
      ])
        brazier(pt, u, v, yR);
      if (gd) guildGod(gd, pt, uc, Math.max(vm + 1.2, Math.min(vm + 1.8, tb0 - 1.4)), yR, clamp(W * 0.15, 1.6, 3.2));
      shaft(
        pt,
        a0,
        a1,
        tb0,
        tb1,
        yR,
        Math.max(yR + 30, yF + H),
        pick(['travR', 'goldGlass', 'bronze', 'glassRB', 'travR', 'latTop'], hs2),
        hs,
        {
          dome: hs2 < 0.45,
          tholos: hs2 >= 0.45,
          goldTholos: hs > 0.5,
          eagles: true,
          sky: sky && H > 150,
          neon: gd && gd.neon,
          mark: gd && guildShaft(gd)
        }
      );
    }
  };
  // a vertical shape in the (u, height) plane, extruded through depth along v
  const extrudeV = (shape, depth, pt, v0, yb, key) => {
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: 12
      }),
      pa = geo.attributes.position.array,
      na = geo.attributes.normal.array,
      ua = geo.attributes.uv.array,
      k = bk('W:' + key);
    const o = pt(0, 0),
      eu = pt(1, 0),
      ev = pt(0, 1),
      ux = eu[0] - o[0],
      uz = eu[1] - o[1],
      vx = ev[0] - o[0],
      vz = ev[1] - o[1];
    for (let i = 0; i < pa.length; i += 3) {
      const q = pt(pa[i], v0 + pa[i + 2]);
      k.pos.push(q[0], yb + pa[i + 1], q[1]);
      k.nor.push(na[i] * ux + na[i + 2] * vx, na[i + 1], na[i] * uz + na[i + 2] * vz);
      k.uv.push(ua[(i / 3) * 2] * 0.25, ua[(i / 3) * 2 + 1] * 0.25);
    }
    ngFill(k);
    geo.dispose();
  };
