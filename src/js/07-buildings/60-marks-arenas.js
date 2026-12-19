  /* romeMark1's landmarks, part of buildBuildings: the arenas and halls: cavea, amphitheatre, thermae, basilica. Each takes the mark, its ground height g, its frame pt, and two hashes of its place (hs, hs2). */
  const markCavea = (mk, g, pt, hs, hs2) => {
    /* Cavea steps: eighteen rows of stone seats in a half circle, a stage in front with a screen in the scaenae frons,
       a colonnade along the top. You can sit anywhere on it: every row is a step. */
    const yb = g - 1,
      NR = 18,
      R0 = 12,
      DR = 1.6,
      RH = 0.5,
      NA = 28,
      arc = r => {
        const o = [];
        for (let i = 0; i <= NA; i++) {
          const t = (i / NA) * Math.PI;
          o.push(pt(Math.cos(t) * r, Math.sin(t) * r));
        }
        return o;
      };
    for (let k = 0; k < NR; k++) {
      const r0 = R0 + k * DR,
        r1 = r0 + DR,
        yt = g + (k + 1) * RH,
        a0 = arc(r0),
        a1 = arc(r1),
        poly = a1.concat(a0.slice().reverse());
      solid(poly, yb, yt);
      for (let i = 0; i < NA; i++) {
        flat(k % 6 === 5 ? 'travRoof' : 'travRoof', [a0[i], a0[i + 1], a1[i + 1], a1[i]], yt);
        wall('marble', a0[i + 1], a0[i], yt - RH - 0.02, yt, yb);
      }
      wall('travArch', a0[0], a1[0], yb, yt, yb);
      wall('travArch', a1[NA], a0[NA], yb, yt, yb);
      if (k === 0) for (let i = 0; i < NA; i++) neonQuad('neonC', a0[i + 1], a0[i], yt - 0.12, yt + 0.02);
    }
    const yTop = g + NR * RH,
      rT = R0 + NR * DR,
      aT = arc(rT);
    for (let i = 0; i < NA; i++) wall('arcR3', aT[i], aT[i + 1], yb, yTop, yb);
    for (let i = 0; i <= NA; i += 2) {
      const t = (i / NA) * Math.PI;
      column(pt, Math.cos(t) * (rT - 0.8), Math.sin(t) * (rT - 0.8), yTop, yTop + 6, 0.45);
    }
    for (let i = 0; i < NA; i++) {
      const t0 = (i / NA) * Math.PI,
        t1 = ((i + 1) / NA) * Math.PI,
        A0 = pt(Math.cos(t0) * (rT - 1.6), Math.sin(t0) * (rT - 1.6)),
        A1 = pt(Math.cos(t1) * (rT - 1.6), Math.sin(t1) * (rT - 1.6)),
        B0 = pt(Math.cos(t0) * (rT + 0.1), Math.sin(t0) * (rT + 0.1)),
        B1 = pt(Math.cos(t1) * (rT + 0.1), Math.sin(t1) * (rT + 0.1));
      flat('travRoof', [A0, A1, B1, B0], yTop + 6.8);
      wall('marble', B0, B1, yTop + 6, yTop + 6.8, yTop + 6);
      wall('marble', A1, A0, yTop + 6, yTop + 6.8, yTop + 6);
    }
    // the stage and the scaenae frons
    solid(box('templeStone', pt, -16, 16, -12, -1, yb, g + 1.4, 'travRoof'), yb, g + 1.4);
    neonQuad('neonV', pt(16, -0.95), pt(-16, -0.95), g + 1.1, g + 1.35);
    solid(box('marble', pt, -19, 19, -14.5, -12, yb, g + 15, 'travRoof'), yb, g + 15);
    screenDecal(((mk.x + mk.y) | 0) % 5, pt, -8, 8, -11.94, g + 3.5, g + 11.5, 1);
    for (const u of [-16.5, -13, -10, 10, 13, 16.5]) column(pt, u, -11.2, g + 1.4, g + 13, 0.55);
    box('marble', pt, -19.5, 19.5, -12.2, -10.4, g + 13, g + 14.2, 'travRoof');
    for (const u of [-14, 14]) statue(pt, u, -6.5, g + 1.4, 1.3, u < 0 ? 'holoC' : 'holoV');
    for (const u of [-rT + 1, rT - 1]) brazier(pt, u, 1, yTop);
  };
  const markAmphitheatre = (mk, g, pt, hs, hs2) => {
    /* The absorbed amphitheatre: two storeys of the old arena's arcades still stand; houses have grown into the ring
       above and behind them; the arena itself is dug out again, a steep bowl of seats round a sand floor three
       storeys below the street (67-sunken-arena.js). */
    const A = 80,
      B = 66,
      Ai = 56,
      Bi = 42,
      N = 44,
      E = (a, b, t) => pt(a * Math.cos(t), b * Math.sin(t)),
      cx = mk.x,
      cz = mk.y;
    for (let i = 0; i < N; i++) {
      const t0 = (i / N) * 2 * Math.PI,
        t1 = ((i + 1) / N) * 2 * Math.PI,
        O0 = E(A, B, t0),
        O1 = E(A, B, t1);
      arcPanel(O0, O1, cx, cz, g - 1, 9.5, 'marble', true, 1.2);
      arcPanel(O0, O1, cx, cz, g + 8.5, 9.5, 'marble', false, 1.2);
      const Q0 = E(A - 2.6, B - 2.6, t0),
        Q1 = E(A - 2.6, B - 2.6, t1),
        I0 = E(Ai, Bi, t0),
        I1 = E(Ai, Bi, t1);
      flat('loggiaDark', [O0, O1, Q1, Q0], g + 8.5);
      flat('travRoof', [O0, O1, Q1, Q0], g + 18);
      if (i % 11 === 0) {
        // a passage into the piazza: its name carved over the arch with a line of light, a ticket booth and a food
        // seller beside it on the street, so the arena announces itself
        const Mx = (O0[0] + O1[0]) / 2,
          Mz = (O0[1] + O1[1]) / 2,
          l = Math.hypot(O1[0] - O0[0], O1[1] - O0[1]),
          ex = (O1[0] - O0[0]) / l,
          ez = (O1[1] - O0[1]) / l,
          sg = -ez * (Mx - cx) + ex * (Mz - cz) > 0 ? 1 : -1,
          nx = -ez * sg,
          nz = ex * sg,
          pF = (s2, d) => [Mx + ex * s2 + nx * d, Mz + ez * s2 + nz * d];
        decal('in' + ((i + (cx | 0)) % INSCR.length), pF, -3.6, 3.6, 0.35, g + 7.0, g + 8.2, 1);
        neonQuad('neonC', pF(-3.6, 0.37), pF(3.6, 0.37), g + 6.8, g + 6.95);
        for (const [s2, key2] of [
          [-7.5, 'awnR'],
          [7.5, 'awnY']
        ]) {
          const y0 = Math.max(hAt(...pF(s2, 2.5)), g - 0.5);
          solid(box('ochreR', pF, s2 - 0.9, s2 + 0.9, 1.6, 3.2, y0 - 0.3, y0 + 1.1, 'travRoof'), y0 - 0.3, y0 + 1.1);
          for (const [a2, b2] of [
            [-0.95, 1.55],
            [0.95, 1.55],
            [-0.95, 3.25],
            [0.95, 3.25]
          ])
            box('bronzeP', pF, s2 + a2 - 0.05, s2 + a2 + 0.05, b2 - 0.05, b2 + 0.05, y0, y0 + 2.5, 'bronzeR');
          box(key2, pF, s2 - 1.1, s2 + 1.1, 1.4, 3.4, y0 + 2.5, y0 + 2.65, key2);
          box(s2 < 0 ? 'neonC' : 'neonV', pF, s2 - 0.5, s2 + 0.5, 1.55, 1.6, y0 + 1.6, y0 + 2.0, null);
        }
        continue;
      }
      const hh = hash2(i * 5.3, cx),
        fl = 5 + ((hh * 4) | 0),
        top = g + 4.8 + (fl - 1) * 3.3 + hh * 0.6,
        key = pick(['ochreR', 'terraR', 'travArch', 'ochreArch', 'brickR'], hh),
        par = 'party' + (i % 3);
      /* behind the ground arches: taberna fronts, workshops and patched brick, each its own, a few left dark (they were
         all flat black; street walk of 17 Dec 2026); the upper loggia stays dark */
      const hf = hash2(i * 2.9 + 0.4, cz * 0.01 + 3.3);
      if (hf < 0.14) wall('loggiaDark', Q0, Q1, g - 1, g + 8.5, g);
      else {
        wall(pick(['arcR1', 'arcR3', 'shopB', 'arcR2', 'shopA', 'arcR3'], hf), Q0, Q1, g - 1, g + 4.8, g - 1);
        wall(hf > 0.6 ? 'brickR' : key, Q0, Q1, g + 4.8, g + 8.5, g + 4.8);
      }
      wall('loggiaDark', Q0, Q1, g + 8.5, g + 18, g);
      wall(key, Q0, Q1, g + 18, top, g + 18);
      wall(pick(['arcR1', 'arcR3', 'arcR2', 'arcR3'], hash2(hh, 3)), I1, I0, g - 1, g + 4.8, g - 1);
      wall(key, I1, I0, g + 4.8, top, g + 4.8);
      const inH = [(Q0[0] + Q1[0] + I0[0] + I1[0]) / 4, (Q0[1] + Q1[1] + I0[1] + I1[1]) / 4]; // the side walls face out of the house
      wall(par, Q1, I1, g - 1, top, g, inH);
      wall(par, I0, Q0, g - 1, top, g, inH);
      flat(hh > 0.7 ? 'garden' : 'tile', [Q0, Q1, I1, I0], top);
      solid([Q0, Q1, I1, I0], g - 1, top);
      if (hh > 0.55) box('pot', frame(I0[0], I0[1], 0), -0.3, 0.3, -0.3, 0.3, top, top + 0.5, 'flowerR');
    }
    // rings of light round the old arcades: warm white-gold along the top, deep red between the storeys
    for (const [dd, y0n, y1n, nk] of [
      [0.25, g + 17.6, g + 18.05, 'neonC'],
      [0.25, g + 8.6, g + 8.9, 'neonV']
    ]) {
      const rA = [],
        rB = [];
      for (let i = 0; i <= 88; i++) {
        const t = (i / 88) * 2 * Math.PI,
          q = E(A + dd, B + dd, t);
        rA.push([q[0], y0n, q[1]]);
        rB.push([q[0], y1n, q[1]]);
      }
      for (let i = 0; i < 88; i++) {
        quad('W:' + nk, rA[i + 1], rA[i], rB[i], rB[i + 1], Z2, Z2, Z2, Z2);
        quad('W:' + nk, rA[i], rA[i + 1], rB[i + 1], rB[i], Z2, Z2, Z2, Z2);
      }
    }
    if (W3.exCtx) sunkenArena(mk, g, pt, E, Ai, Bi, N);
    else {
      // (no dig mask to open the ground with: the old level piazza) a ring of holograms of the old games
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * 2 * Math.PI + 0.26,
          q = E(Ai - 8, Bi - 8, t),
          f = frame(q[0], q[1], t + Math.PI / 2);
        loft([ring(f, 0, 0, 1.6, 16, g), ring(f, 0, 0, 1.6, 16, g + 0.5)], 'marble', 'travRoof', g, true);
        loft(
          [ring(f, 0, 0, 1.3, 16, g + 0.52), ring(f, 0, 0, 1.3, 16, g + 0.6)],
          k % 2 ? 'neonV' : 'neonC',
          'travRoof',
          g + 0.52,
          true
        );
        statue(f, 0, 0, g + 0.6, 2.4, k % 2 ? 'holoV' : 'holoC', { wide: true });
      }
      // the piazza fountain
      const pq = frame(cx, cz, 0);
      box('marble', pq, -4, 4, -4, 4, g - 0.5, g + 0.7, 'waterR');
      box('marble', pq, -0.6, 0.6, -0.6, 0.6, g + 0.7, g + 3.6, 'travRoof');
      box('bronzeP', pq, -0.3, 0.3, -0.3, 0.3, g + 3.6, g + 5.4, 'bronzeR');
    }
  };
  const markThermae = (mk, g, pt, hs, hs2) => {
    baths(mk, g, pt); // 62-baths.js
    /* the forecourt was bare (street walk of 17 Dec 2026): stalls down both sides facing the middle, benches and
       a tree in a stone ring at each corner, the walk to the portico left free */
    for (let v = -59; v <= -47; v += 4)
      for (const sx of [-1, 1]) marketStall(pt, sx * 24, v, -sx, (v + 60) / 4 + (sx > 0 ? 2 : 0));
    for (const sx of [-1, 1]) {
      for (const v of [-56, -50]) bench(pt, sx * 15, v);
      for (const v of [-60, -46]) {
        const q = pt(sx * 19, v),
          y = Math.max(hAt(q[0], q[1]), SHORE);
        loft([ring(pt, sx * 19, v, 1.3, 16, y), ring(pt, sx * 19, v, 1.3, 16, y + 0.5)], 'marble', 'travRoof', y, true);
        (W3.restTrees = W3.restTrees || []).push({
          x: q[0],
          z: q[1],
          y: y + 0.5,
          conifer: false,
          wild: false,
          r: 0.3,
          zt: ZT.PLAZA,
          sp: 'plane'
        });
      }
    }
  };
  const markBasilica = (mk, g, pt, hs, hs2) => {
    /* A basilica hall raised onto the viaduct: the line runs up the nave between colonnades, the apse closes the far end.
       It turns to follow the nearest rail line and sits at that line's height. */
    const rl = railNear(mk.x, mk.y, 50)[0],
      o = rl && W3.profiles.find(q => q.p === rl.p),
      ang = rl ? rl.ang : mk.a;
    const yF = o ? o.pr.d[Math.min(rl.i, o.pr.n - 1)] - 1.3 : g + 6,
      yP = yF + 1.3 + STATION.plat,
      flip = rl && rl.endA < rl.endB ? -1 : 1;
    const Q = frame(mk.x, mk.y, ang + (flip < 0 ? Math.PI : 0)),
      HL = 45,
      NW = 13,
      W = 21,
      yA = yF + 13,
      yC = yF + 28,
      yR = yC + 7;
    const base = box('brickArch', Q, -HL, HL, -W, W, g - 1.5, yF, null);
    solid(base, g - 1.5, yF);
    flat('travRoof', base, yF);
    for (const sg of [-1, 1]) {
      // aisle walls, lean-to roofs, clerestory, the nave colonnades
      wall('travArch', Q(-HL, sg * W), Q(HL, sg * W), yF, yA, yF);
      solid([Q(-HL, sg * W), Q(HL, sg * W), Q(HL, sg * (W - 0.8)), Q(-HL, sg * (W - 0.8))], yF, yA);
      quad(
        'R:tile',
        P3(Q(-HL, sg * (W + 0.8)), yA),
        P3(Q(HL, sg * (W + 0.8)), yA),
        P3(Q(HL, sg * NW), yA + 4.5),
        P3(Q(-HL, sg * NW), yA + 4.5),
        Z2,
        Z2,
        Z2,
        Z2
      );
      wall('travArch', Q(-HL, sg * NW), Q(HL, sg * NW), yA + 4.5, yC, yA + 4.5);
      neonQuad('neonT', Q(-HL, sg * (W + 0.06)), Q(HL, sg * (W + 0.06)), yA - 0.7, yA - 0.4);
      quad(
        'R:tile',
        P3(Q(-HL - 1, sg * (NW + 1)), yC),
        P3(Q(HL + 1, sg * (NW + 1)), yC),
        P3(Q(HL + 1, 0), yR),
        P3(Q(-HL - 1, 0), yR),
        Z2,
        Z2,
        Z2,
        Z2
      );
      for (let u = -HL + 4; u <= HL - 3; u += 6.5) column(Q, u, sg * NW, yP, yA + 4.5, 0.6);
      box(
        'marble',
        Q,
        -HL,
        HL,
        sg > 0 ? NW - 0.7 : -NW - 0.7,
        sg > 0 ? NW + 0.7 : -NW + 0.7,
        yA + 4.5,
        yA + 5.6,
        'travRoof'
      );
      flat(
        'travRoof',
        [Q(-HL, sg * (NW + 0.7)), Q(HL, sg * (NW + 0.7)), Q(HL, sg * (W - 0.8)), Q(-HL, sg * (W - 0.8))],
        yP
      );
      solid([Q(-HL, sg * (NW + 0.7)), Q(HL, sg * (NW + 0.7)), Q(HL, sg * (W - 0.8)), Q(-HL, sg * (W - 0.8))], yF, yP);
      for (let u = -HL + 6; u < HL - 4; u += 13)
        box('neonG', Q, u - 0.3, u + 0.3, sg * (NW - 3) - 0.3, sg * (NW - 3) + 0.3, yA - 1, yA - 0.4, null);
    }
    // the entrance front: a pedimented facade with a great arch for the trains
    const E = (a, b) => Q(-HL + b, a),
      sh = new THREE.Shape();
    sh.moveTo(-W, 0);
    sh.lineTo(W, 0);
    sh.lineTo(W, yA - yF);
    sh.lineTo(NW, yA - yF);
    sh.lineTo(NW, yC - yF);
    sh.lineTo(-NW, yC - yF);
    sh.lineTo(-NW, yA - yF);
    sh.lineTo(-W, yA - yF);
    sh.lineTo(-W, 0);
    const hh = new THREE.Path();
    hh.moveTo(-8.5, 0);
    hh.lineTo(8.5, 0);
    hh.lineTo(8.5, 8);
    hh.absarc(0, 8, 8.5, 0, Math.PI, false);
    hh.lineTo(-8.5, 0);
    sh.holes.push(hh);
    for (const c of [-17, 17]) {
      const h2 = new THREE.Path();
      h2.moveTo(c - 1.6, 1.3);
      h2.lineTo(c + 1.6, 1.3);
      h2.lineTo(c + 1.6, 6);
      h2.absarc(c, 6, 1.6, 0, Math.PI, false);
      h2.lineTo(c - 1.6, 1.3);
      sh.holes.push(h2);
    }
    extrudeV(sh, 1.6, E, -0.8, yF, 'marble');
    quad(
      'W:marble',
      P3(Q(-HL - 0.9, -NW - 1), yC),
      P3(Q(-HL - 0.9, NW + 1), yC),
      P3(Q(-HL - 0.9, 0), yR),
      P3(Q(-HL - 0.9, 0), yR),
      Z2,
      Z2,
      Z2,
      Z2
    );
    IMP = true;
    for (const v of [-NW + 1, -10.4, 10.4, NW - 1]) column(Q, -HL - 1.6, v, yF + 0.2, yA + 4.5, 0.75);
    IMP = false;
    decal('in' + (((mk.x + mk.y * 5) | 0) % INSCR.length), Q, -NW + 1, NW - 1, -HL - 1.7, yA + 6, yA + 8.8, -1);
    if (true) {
      const k = bk('W:neonT');
      for (let j = 0; j < 14; j++) {
        const a0 = (j / 14) * Math.PI,
          a1 = ((j + 1) / 14) * Math.PI,
          P = (a, e) => {
            const q = Q(-HL - 0.85, Math.cos(a) * (8.5 + e));
            return [q[0], yF + 8 + Math.sin(a) * (8.5 + e), q[1]];
          };
        quad('W:neonT', P(a0, 0.1), P(a1, 0.1), P(a1, 0.45), P(a0, 0.45), Z2, Z2, Z2, Z2);
      }
    }
    // the far end: closed aisles and the apse with its half-dome, a colossal bronze figure and the golden milestone
    for (const sg of [-1, 1]) wall('travArch', Q(HL, sg * NW), Q(HL, sg * W), yF, yA, yF);
    wall('marble', Q(HL, -NW), Q(HL, NW), yA + 4.5, yC, yA + 4.5);
    const ap = [];
    for (let j = 0; j <= 12; j++) {
      const t = -Math.PI / 2 + (j / 12) * Math.PI;
      ap.push(Q(HL + Math.cos(t) * NW, Math.sin(t) * NW));
    }
    for (let j = 0; j < 12; j++) {
      wall('travArch', ap[j], ap[j + 1], yF, yA + 4.5, yF);
      solid([ap[j], ap[j + 1], Q(HL, 0)], yF, yP - 0.6);
    }
    const half = [0, 0.4, 0.8, 1.15, 1.45].map(a => {
      const Rr = NW * Math.cos(a) + 0.05,
        y = yA + 4.5 + NW * Math.sin(a),
        q = [];
      for (let j = 0; j <= 12; j++) {
        const t = -Math.PI / 2 + (j / 12) * Math.PI,
          pp = Q(HL + Rr * Math.cos(t), Rr * Math.sin(t));
        q.push([pp[0], y, pp[1]]);
      }
      return q;
    });
    loft(half, 'brickP', 'travRoof', yA + 4.5, true);
    flat('travRoof', ap.concat([Q(HL, 0)]), yP - 0.6);
    box('marble', Q, HL + 4, HL + 8, -2.5, 2.5, yP - 0.6, yP + 3, 'travRoof');
    box('bronzeP', Q, HL + 5, HL + 7, -1.4, 1.4, yP + 3, yP + 13, 'bronzeR');
    box('goldR', Q, HL + 5.6, HL + 6.4, -0.4, 0.4, yP + 13, yP + 15, 'glazedGold');
    {
      const mq = Q(HL - 3, 0),
        mf = frame(mq[0], mq[1], 0);
      loft([ring(mf, 0, 0, 0.9, 12, yP), ring(mf, 0, 0, 0.75, 12, yP + 3.2)], 'goldR', 'glazedGold', yP, true);
    }
    box('neonG', Q, HL - 0.6, HL - 0.3, -6, 6, yA + 1, yA + 3.4, null);
  };
