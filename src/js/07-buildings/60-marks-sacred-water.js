  /* romeMark1's landmarks, part of buildBuildings: the harbour, the sanctuary, the rotunda and the nymphaeum. Each takes the mark, its ground height g, its frame pt, and two hashes of its place (hs, hs2). */
  const markHarbour = (mk, g, pt, hs, hs2) => {
    /* Harbour: a quay along the shore, two moles reaching into the water with a lighthouse on the west one,
       warehouses with arcades behind the quay, ships moored inside the moles. The front (-v) faces the sea. */
    // the quay stands just over the highest ground under it, so no lawn shows through its paving (20 Dec 2026)
    let gMax = WATER + 1.65;
    for (let u = -55; u <= 55; u += 5) for (let v = -12; v <= 31; v += 4) gMax = Math.max(gMax, hAt(...pt(u, v)));
    const qy = gMax + 0.15,
      yd = Math.min(WATER - 3, g - 2);
    solid(box('blockStone', pt, -55, 55, -12, 18, yd, qy, 'travRoof'), yd, qy);
    neonQuad('neonC', pt(55, -12.06), pt(-55, -12.06), qy - 0.35, qy - 0.1);
    flat('travRoof', [pt(-55, -12), pt(55, -12), pt(55, 19.2), pt(-55, 19.2)], qy + 0.01);
    for (const sg of [-1, 1]) {
      const u0 = sg < 0 ? -55 : 48,
        u1 = sg < 0 ? -48 : 55;
      solid(box('blockStone', pt, u0, u1, -50, -12, yd, qy, 'travRoof'), yd, qy);
      wall(
        'arcR3',
        sg < 0 ? pt(u1 + 0.05, -50) : pt(u0 - 0.05, -12),
        sg < 0 ? pt(u1 + 0.05, -12) : pt(u0 - 0.05, -50),
        WATER - 0.5,
        qy - 0.4,
        yd
      );
      for (let v = -46; v < -12; v += 6) {
        const f = frame(...pt((u0 + u1) / 2, v), 0);
        box('bronzeP', f, -0.3, 0.3, -0.3, 0.3, qy, qy + 0.7, 'bronzeR');
      }
    }
    for (let u = -50; u <= 50; u += 8) box('bronzeP', pt, u - 0.3, u + 0.3, -11.2, -10.6, qy, qy + 0.7, 'bronzeR');
    // the lighthouse: a square tower, an octagonal stage, a round lantern with a beacon
    {
      const lu = -51.5,
        lv = -44,
        ya = qy + 16,
        yb2 = ya + 11,
        yc = yb2 + 7;
      solid(box('travArch', pt, lu - 5, lu + 5, lv - 5, lv + 5, qy, ya, 'travRoof'), qy, ya);
      box('marble', pt, lu - 5.6, lu + 5.6, lv - 5.6, lv + 5.6, ya - 0.8, ya, 'travRoof');
      loft([ring(pt, lu, lv, 4, 8, ya), ring(pt, lu, lv, 3.6, 8, yb2)], 'travR', 'travRoof', ya, true);
      loft([ring(pt, lu, lv, 4.4, 8, yb2), ring(pt, lu, lv, 4.4, 8, yb2 + 0.8)], 'marble', 'travRoof', yb2, true);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 2 * Math.PI;
        column(pt, lu + Math.cos(a) * 2.6, lv + Math.sin(a) * 2.6, yb2 + 0.8, yc, 0.3);
      }
      loft(
        [ring(pt, lu, lv, 1.7, 12, yb2 + 0.8), ring(pt, lu, lv, 1.4, 12, yc - 0.5)],
        'neonC',
        'travRoof',
        yb2 + 0.8,
        true
      );
      domeAt(pt, lu, lv, 3.2, yc, 'goldR', 'glazedGold');
      statue(pt, lu, lv, yc + 3, 0.9, 'goldR');
    }
    // warehouses
    solid(box('brickArch', pt, -46, 46, 19, 31, qy, qy + 12, 'travRoof'), qy, qy + 12);
    wall('arcR3', pt(-45, 18.94), pt(45, 18.94), qy, qy + 4.8, qy);
    box('marble', pt, -46.5, 46.5, 18.5, 31.5, qy + 11.3, qy + 12, 'tile');
    for (const u of [-30, 0, 30])
      screenDecal([4, 3, 2][((u + 30) / 30) | 0], pt, u - 6, u + 6, 18.9, qy + 6, qy + 10.5, -1);
    /* the working dock (20 Dec 2026, Nicolas chose the sketch): the river quays' kit (89-water-edge.js) along the
       harbour's own quay. Its frame Gq has u along the quay and +v out over the sea, v = 0 on the quay's edge (the
       landmark's v = -12), turned half round so that it keeps its handedness. Cranes with their cargo between the
       ships' bows, amber fire bowls every 12 m, two barges alongside, fish stalls under sailcloth before the warehouse
       arcade, and a dock tramway's two rails from mole to mole. */
    {
      const Gq = (u, v) => pt(-u, -12 - v),
        ships = [-28, -6, 20],
        clear = (u, d) => ships.every(s => Math.abs(u - s) > d);
      for (const u of [-39, -14, 9, 33]) weCrane((a, b) => Gq(a - u, b), qy, WATER + 0.6, hash2(u * 1.3, mk.x));
      for (let u = -46; u <= 46; u += 12)
        if (clear(u, 4.5) && ![-39, -14, 9, 33].some(c => Math.abs(u - c) < 3)) weFireBowl(Gq, -u, -2.2, qy);
      for (const [u0, len, big] of [
        [30, 13, true],
        [-46, 8, false]
      ])
        weBarge((a, b) => Gq(-(u0 + len) + a, b), len, big, hash2(u0, mk.y));
      for (const u of [-36, -22, -10, 4, 16, 30])
        weStall((a, b) => pt(u + a, 15.2 + b), qy, hash2(u * 0.7, mk.y * 0.3));
      for (const v of [4.3, 5.7]) box('metal', pt, -50, 50, v - 0.04, v + 0.04, qy, qy + 0.05, null);
    }
    // ships: a hull, a deck, a mast with a sail and a lantern
    for (const [u, sail] of [
      [-28, 'awnR'],
      [-6, 'awnW'],
      [20, 'awnB']
    ]) {
      const L = 24,
        W = 6.5,
        sec = [],
        NS = 9,
        v0 = -40;
      for (let k = 0; k <= NS; k++) {
        const t = k / NS,
          w = (W / 2) * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), 0.6),
          v = v0 + t * L,
          top = WATER + 1.6 + 1.4 * Math.pow(Math.abs(t - 0.5) * 2, 3),
          bot = WATER - 1.2;
        sec.push(
          [
            [-w, top],
            [w, top],
            [w * 0.45, bot],
            [-w * 0.45, bot]
          ].map(([du, y]) => P3(pt(u + du, v), y))
        );
      }
      loft(sec, 'porphyry', 'travRoof', WATER - 1.2, true);
      const yd2 = WATER + 1.6;
      box('bronzeP', pt, u - 0.2, u + 0.2, -29.2, -28.8, yd2, yd2 + 16, 'bronzeR');
      quad(
        'W:' + sail,
        P3(pt(u - 5, -29.4), yd2 + 15),
        P3(pt(u + 5, -29.4), yd2 + 15),
        P3(pt(u + 5.6, -29.8), yd2 + 4),
        P3(pt(u - 5.6, -29.8), yd2 + 4),
        Z2,
        Z2,
        Z2,
        Z2
      );
      neonQuad('neonV', pt(u - 5, -29.35), pt(u + 5, -29.35), yd2 + 14.6, yd2 + 15);
    }
  };
  const markSanctuary = (mk, g, pt, hs, hs2) => {
    /* Terraced sanctuary, after Praeneste: four terraces, each fronted by an arcade, gardens on every level,
       one broad stairway straight up the middle, statues and braziers on the edges, a gilded tholos on the top */
    const NT = 4,
      TH = 7,
      D = 15,
      yb =
        Math.min(
          g,
          ...[
            [-40, -36],
            [0, -36],
            [40, -36]
          ].map(([u, v]) => hAt(...pt(u, v)))
        ) - 1,
      tops = [];
    for (let k = 0; k < NT; k++) {
      const gf = Math.max(...[-30, 0, 30].map(u => hAt(...pt(u, -36 + k * D + 2))));
      tops.push(Math.max(k ? tops[k - 1] + TH : yb + TH, gf + TH));
    }
    const top = k => tops[k];
    for (let k = 0; k < NT; k++) {
      const u0 = -40 + k * 4,
        u1 = 40 - k * 4,
        v0 = -36 + k * D,
        v1 = 36,
        yt = top(k),
        key = k % 2 ? 'travArch' : 'ochreArch';
      solid(box(key, pt, u0, u1, v0, v1, k ? top(k - 1) : yb, yt, 'travRoof'), k ? top(k - 1) : yb, yt);
      // the arcade along the front, split by the stairway
      for (const [a, b] of [
        [u0 + 1, -7],
        [7, u1 - 1]
      ])
        wall(pick(['arcR1', 'arcR3'], k * 0.37), pt(a, v0 - 0.06), pt(b, v0 - 0.06), yt - TH + 0.6, yt - 1.4, yt - TH);
      box('marble', pt, u0 - 0.5, u1 + 0.5, v0 - 0.5, v1 + 0.3, yt - 0.8, yt, 'travRoof');
      neonQuad(k % 2 ? 'neonC' : 'neonV', pt(u0 - 0.55, v0 - 0.56), pt(u1 + 0.55, v0 - 0.56), yt - 0.65, yt - 0.35);
      // the garden on the terrace in front of the next level: lawn, a hedge along the edge, cypresses, statues, braziers
      const gv1 = k < NT - 1 ? v0 + D : v1 - 2;
      for (const [a, b] of [
        [u0 + 1.5, -7.5],
        [7.5, u1 - 1.5]
      ]) {
        flat('garden', [pt(a, v0 + 1.2), pt(b, v0 + 1.2), pt(b, gv1 - 1), pt(a, gv1 - 1)], yt + 0.02);
        box('hedge', pt, a, b, v0 + 0.3, v0 + 1.1, yt, yt + 1.1, 'hedgeTop');
        for (let u = a + 3; u < b - 2; u += 7) {
          const f = frame(...pt(u, (v0 + gv1) / 2), 0);
          loft(
            [ring(f, 0, 0, 0.9, 8, yt), ring(f, 0, 0, 1.1, 8, yt + 4), ring(f, 0, 0, 0.05, 8, yt + 9 + ((u * 7) % 3))],
            'hedge',
            'hedgeTop',
            yt,
            false
          );
        }
      }
      for (const u of [u0 + 1, u1 - 1]) {
        box('marble', pt, u - 1, u + 1, v0 + 0.4, v0 + 2.4, yt, yt + 2.4, 'travRoof');
        statue(pt, u, v0 + 1.4, yt + 2.4, 1, k === NT - 1 ? 'goldR' : 'bronzeP');
      }
      for (const u of [-8.5, 8.5]) brazier(pt, u, v0 + 1.2, yt);
      // the stairway: up the front of this terrace from the level below
      const ys = k ? top(k - 1) : yb + 1,
        n = Math.ceil((yt - ys) / 0.3),
        run = Math.min(0.62, (D - 3) / n),
        sv0 = v0 - n * run - 0.5;
      for (let j = 0; j < n; j++) {
        const y1s = ys + ((j + 1) * (yt - ys)) / n,
          va = sv0 + j * run;
        solid(box('marble', pt, -6.5, 6.5, va, va + run + 0.02, ys - 0.2, y1s, 'travRoof'), ys - 0.2, y1s);
        // the cheek walls: solid, stepping up with the stair a metre over each tread (they were bare ribbons)
        for (const sg of [-1, 1])
          solid(
            box(
              'marble',
              pt,
              sg > 0 ? 6.5 : -7.3,
              sg > 0 ? 7.3 : -6.5,
              va,
              va + run + 0.02,
              ys - 0.2,
              y1s + 1,
              'travRoof'
            ),
            ys - 0.2,
            y1s + 1
          );
      }
    }
    /* the forecourt: a paved stone apron from the avenue's end to the first arcade, level with the foot of the stair,
       clear of trees, so the stair starts from a square and not from the lawn (street walk, 18 Dec 2026) */
    {
      const yF = Math.max(yb + 1.05, hAt(...pt(0, -50)) + 0.12);
      solid(box('blockStone', pt, -24, 24, -51, -36.6, yb - 1.5, yF, 'travRoof'), yb - 1.5, yF);
      for (const u of [-16, 0, 16]) W3.clearings.push([...pt(u, -43), 13]);
      for (const u of [-12, 12]) W3.clearings.push([...pt(u, -53), 8]);
      for (const u of [-22, 22]) brazier(pt, u, -44.5, yF);
    }
    const yT = top(NT - 1);
    tholos(pt, 0, 16, 10, yT, true);
    for (const u of [-24, 24])
      for (const v of [14, 28]) {
        box('marble', pt, u - 1.2, u + 1.2, v - 1.2, v + 1.2, yT, yT + 3, 'travRoof');
        statue(pt, u, v, yT + 3, 1.3, u > 0 === v > 20 ? 'holoC' : 'holoV');
      }
  };
  const markRotunda = (mk, g, pt, hs, hs2) => {
    /* A domed drum the lines pass through: arched openings wherever a line crosses the wall, an oculus at the top */
    const lines = railNear(mk.x, mk.y, 40).map(r => {
      const o = W3.profiles.find(q => q.p === r.p);
      return { ang: r.ang, d: o ? o.pr.d[Math.min(r.i, o.pr.n - 1)] : g + 8 };
    });
    const RD = 26,
      hiD = lines.length ? Math.max(...lines.map(l => l.d)) : g + 8,
      yTop = hiD + 16,
      cq = frame(mk.x, mk.y, 0),
      n = 48,
      op = Math.asin(7.5 / RD);
    const cut = a => {
      const o = [];
      for (const l of lines)
        for (const b of [l.ang, l.ang + Math.PI]) {
          const d = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
          if (d < op) o.push([l.d - 1.6, l.d + 9]);
        }
      return o;
    };
    for (let j = 0; j < n; j++) {
      const a0 = (j / n) * 2 * Math.PI,
        a1 = ((j + 1) / n) * 2 * Math.PI,
        A = cq(Math.cos(a0) * RD, Math.sin(a0) * RD),
        B = cq(Math.cos(a1) * RD, Math.sin(a1) * RD),
        cs = cut((a0 + a1) / 2);
      let y = g - 1;
      for (const [c0, c1] of cs.sort((p, q) => p[0] - q[0])) {
        if (c0 > y) wall(y < g + 4 ? 'travArch' : 'travArch', A, B, y, c0, g);
        y = Math.max(y, c1);
      }
      wall('travArch', A, B, y, yTop, g);
      if (!cs.length || cs[0][0] > g + 5)
        solid(
          [
            A,
            B,
            cq(Math.cos(a1) * (RD - 1.2), Math.sin(a1) * (RD - 1.2)),
            cq(Math.cos(a0) * (RD - 1.2), Math.sin(a0) * (RD - 1.2))
          ],
          g - 1,
          cs.length ? cs[0][0] : yTop
        );
    }
    for (let j = 0; j < 16; j++) {
      const a = (j / 16) * 2 * Math.PI;
      if (!cut(a).length)
        column(cq, Math.cos(a) * (RD + 1.1), Math.sin(a) * (RD + 1.1), g - 0.5, Math.min(yTop - 1, g + 16), 0.8);
    }
    loft(
      [ring(cq, 0, 0, RD + 2.1, 40, g + 15.6), ring(cq, 0, 0, RD + 2.1, 40, g + 17)],
      'marble',
      'travRoof',
      g + 15.6,
      true
    );
    ringFlat(mk.x, mk.y, RD, RD + 2.1, g + 15.6, 'loggiaDark');
    ringFlat(mk.x, mk.y, RD, RD + 2.1, g + 17, 'tile');
    loft(
      [ring(cq, 0, 0, RD + 1.4, 40, yTop - 1.2), ring(cq, 0, 0, RD + 1.4, 40, yTop)],
      'marble',
      'travRoof',
      yTop - 1.2,
      true
    );
    loft(
      [ring(cq, 0, 0, RD + 1.45, 40, yTop - 2), ring(cq, 0, 0, RD + 1.45, 40, yTop - 1.6)],
      'neonT',
      'travRoof',
      yTop - 2,
      true
    );
    loft(
      [0, 0.3, 0.6, 0.9, 1.15, 1.32].map(a =>
        ring(cq, 0, 0, RD * Math.cos(a) + 0.08, 32, yTop + RD * 0.8 * Math.sin(a))
      ),
      'goldR',
      'glazedGold',
      yTop,
      true
    );
    const yO = yTop + RD * 0.8 * Math.sin(1.32);
    loft(
      [ring(cq, 0, 0, RD * Math.cos(1.32) + 0.3, 24, yO), ring(cq, 0, 0, RD * Math.cos(1.32) + 0.3, 24, yO + 0.8)],
      'neonC',
      'travRoof',
      yO,
      true
    );
    decal(
      'in' + (((mk.x * 2 + mk.y) | 0) % INSCR.length),
      frame(mk.x, mk.y, (lines[0] ? lines[0].ang : 0) + Math.PI / 2),
      -14,
      14,
      -RD - 0.15,
      yTop - 6.5,
      yTop - 3.2,
      -1
    );
    for (const a of [0.35, 0.35 + Math.PI]) {
      const b = (lines[0] ? lines[0].ang : 0) + a,
        p = cq(Math.cos(b) * RD, Math.sin(b) * RD),
        q = cq(Math.cos(b + 0.25) * RD, Math.sin(b + 0.25) * RD);
      door(p, q, [Math.cos(b + 0.12), Math.sin(b + 0.12)], g, 3, 4.2, 'arcDoor', 0);
    }
  };
  const markNymphaeum = (mk, g, pt, hs, hs2) => {
    /* Nymphaeum: a fountain wall with two rows of niches and statues, columns between, water falling into a long basin */
    solid(box('travR', pt, -20, 20, 2, 7, g - 1, g + 23, 'travRoof'), g - 1, g + 23);
    wall('loggiaDark', pt(-19, 1.98), pt(19, 1.98), g, g + 18, g);
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(40, 0);
    sh.lineTo(40, 23);
    sh.lineTo(0, 23);
    sh.lineTo(0, 0);
    for (const [yb, hN] of [
      [2.5, 7],
      [11, 6.5]
    ])
      for (let c = 0; c < 5; c++) {
        const x0 = 2.4 + c * 7.4,
          x1 = x0 + 4.2,
          r = 2.1,
          hp = new THREE.Path();
        hp.moveTo(x0, yb);
        hp.lineTo(x1, yb);
        hp.lineTo(x1, yb + hN - r);
        hp.absarc((x0 + x1) / 2, yb + hN - r, r, 0, Math.PI, false);
        hp.lineTo(x0, yb);
        sh.holes.push(hp);
      }
    extrudeV(sh, 1.0, (u, v) => pt(u - 20, v), 1, g - 1, 'marble');
    for (const [yb, hN] of [
      [2.5, 7],
      [11, 6.5]
    ])
      for (let c = 0; c < 5; c++) {
        const uc = -20 + 2.4 + c * 7.4 + 2.1,
          y0 = g - 1 + yb;
        box('marble', pt, uc - 0.8, uc + 0.8, 1.2, 2.0, y0, y0 + 0.9, 'travRoof');
        box('bronzeP', pt, uc - 0.45, uc + 0.45, 1.4, 1.9, y0 + 0.9, y0 + 3.5, 'bronzeR');
        box('bronzeP', pt, uc - 0.25, uc + 0.25, 1.45, 1.85, y0 + 3.5, y0 + 4.1, 'bronzeR');
        quad(
          'W:fall',
          P3(pt(uc - 0.7, 0.95), y0),
          P3(pt(uc + 0.7, 0.95), y0),
          P3(pt(uc + 0.7, 0.9), g + 0.6),
          P3(pt(uc - 0.7, 0.9), g + 0.6),
          Z2,
          Z2,
          Z2,
          Z2
        );
      }
    for (let c = 0; c <= 5; c++) {
      const u = -20 + 1.2 + c * 7.4;
      column(pt, Math.min(18.8, u), 0.5, g - 1, g + 18.5, 0.45);
    }
    decal('in' + (((mk.x + mk.y * 7) | 0) % INSCR.length), pt, -17, 17, 0.95, g + 19, g + 22);
    for (const [a, b] of [
      [
        [-22, -8],
        [22, -8]
      ],
      [
        [22, -8],
        [22, 1]
      ],
      [
        [-22, 1],
        [-22, -8]
      ]
    ])
      wall('marble', pt(...a), pt(...b), g - 0.5, g + 0.9, g);
    flat('travRoof', [pt(-22.4, -8.4), pt(22.4, -8.4), pt(22.4, -7.6), pt(-22.4, -7.6)], g + 0.9);
    flat('waterR', [pt(-22, -8), pt(22, -8), pt(22, 1.5), pt(-22, 1.5)], g + 0.6);
    // the square in front: paving, colonnades down both sides, holograms on plinths, braziers, a neon line along the basin
    flat('travRoof', [pt(-25, -31), pt(25, -31), pt(25, -8.5), pt(-25, -8.5)], g + 0.08);
    for (const sg of [-1, 1]) {
      const u = sg * 23.5;
      for (let v = -30; v <= -10; v += 4) column(pt, u, v, g, g + 8, 0.45);
      box('marble', pt, u - 1.2, u + 1.2, -30.8, -9.2, g + 8, g + 9, 'travRoof');
      loft(
        [ring(pt, sg * 12, -22, 1.4, 16, g), ring(pt, sg * 12, -22, 1.4, 16, g + 0.7)],
        'marble',
        'travRoof',
        g,
        true
      );
      statue(pt, sg * 12, -22, g + 0.7, 1.4, sg < 0 ? 'holoC' : 'holoV', { wide: true });
      brazier(pt, sg * 18, -10, g);
      brazier(pt, sg * 18, -29, g);
    }
    neonQuad('neonC', pt(22.4, -8.45), pt(-22.4, -8.45), g + 0.55, g + 0.85);
  };
