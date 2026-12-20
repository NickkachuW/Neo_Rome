  /* ================= the working water edge (street walk of 17 Dec 2026, item 4d; drawings approved by Nicolas 18 Dec) =================
     The parts the embankment (91-level-roads-processional.js, kind 'quay') puts along a river quay or the sea wall:
     brick vaults in the quay wall with a tenant each (pump room, eel smoker, boat store, ferry office, shrine), a bronze
     hand crane with cargo at its foot, fish stalls under old sailcloth, moored barges and skiffs, bollards, amber fire
     bowls; on the sea, boat sheds and net lofts along the back of the quay, a pocket beach with a slipway and a Roman
     mole. Every piece is placed in a frame G(u, v) whose u runs along the quay and whose +v points out over the water
     (v = 0 is the quay wall's line, the wall face is at v = 0.3, the lower walk runs to v = 6). Variety from hash2 of
     positions only. Counts in W3.edgeLog. */
  // built with the rest of the city (the quays are not blocks); a tile's build keeps the counts
  const WE = {
    n:
      REST || !W3.edgeLog ? { vault: 0, crane: 0, stall: 0, barge: 0, lamp: 0, shed: 0, mole: 0, beach: 0 } : W3.edgeLog
  };
  W3.edgeLog = WE.n;
  if (REST || !W3.edgeAt) W3.edgeAt = []; // [what, x, z, x2, z2]: each piece and a point 1 m out over the water from it (for the test tools)
  const weAt = (what, G, u, v) => {
    const a = G(u, v),
      b = G(u, v + 1);
    W3.edgeAt.push([what, a[0], a[1], b[0], b[1]]);
  };
  const weH = (q, k) => hash2(Math.round(q[0] * 3) + k * 7919, Math.round(q[1] * 3) - k * 104729);
  // a square beam of side t between two 3D points (crane jibs, stays, ropes)
  const weBeam = (key, a, b, t) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      L = Math.hypot(...d) || 1,
      up = Math.abs(d[1]) / L > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
    const sl = Math.hypot(...s);
    s = s.map(c => (c / sl) * (t / 2));
    let r = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
    const rl = Math.hypot(...r);
    r = r.map(c => (c / rl) * (t / 2));
    const C = [
      [s[0] + r[0], s[1] + r[1], s[2] + r[2]],
      [-s[0] + r[0], -s[1] + r[1], -s[2] + r[2]],
      [-s[0] - r[0], -s[1] - r[1], -s[2] - r[2]],
      [s[0] - r[0], s[1] - r[1], s[2] - r[2]]
    ];
    for (let k = 0; k < 4; k++) {
      const c0 = C[k],
        c1 = C[(k + 1) % 4],
        A = (p, c) => [p[0] + c[0], p[1] + c[1], p[2] + c[2]];
      quad('W:' + key, A(a, c0), A(a, c1), A(b, c1), A(b, c0), [0, 0], [t, 0], [t, L], [0, L]);
    }
  };
  const G3 = (G, u, v, y) => {
    const q = G(u, v);
    return [q[0], y, q[1]];
  };
  // an amber fire bowl on a bronze post, standing at (u, v), foot at y
  const weFireBowl = (G, u, v, y) => {
    box('bronzeP', G, u - 0.08, u + 0.08, v - 0.08, v + 0.08, y, y + 2.9, null);
    box('bronzeP', G, u - 0.2, u + 0.2, v - 0.2, v + 0.2, y + 2.75, y + 2.9, 'bronzeR');
    box('bronzeP', G, u - 0.36, u + 0.36, v - 0.36, v + 0.36, y + 2.9, y + 3.08, null);
    box('neonT', G, u - 0.26, u + 0.26, v - 0.26, v + 0.26, y + 3.0, y + 3.14, null);
    box('sdFlame', G, u - 0.13, u + 0.13, v - 0.13, v + 0.13, y + 3.14, y + 3.4, null);
    solid([G(u - 0.1, v - 0.1), G(u + 0.1, v - 0.1), G(u + 0.1, v + 0.1), G(u - 0.1, v + 0.1)], y, y + 2.9);
    // its light on the walk: a glow facing up the quay wall (toward -v), seen from the water and the lower walk
    sdGlow((a, b) => G(a, -b), u, -v + 0.4, y + 2.6, 2.2);
    WE.n.lamp++;
  };
  const weBollard = (G, u, v, y) => {
    box('trim', G, u - 0.16, u + 0.16, v - 0.16, v + 0.16, y, y + 0.55, 'dark');
    box('trim', G, u - 0.22, u + 0.22, v - 0.22, v + 0.22, y + 0.55, y + 0.65, 'dark');
  };
  /* A vault in the quay wall, centred at u = 0 of G, 4 m of wall: an opening 3 m wide with a flat segmental arch,
     1.6 m piers of the wall's brick either side, a room 3 m deep under the quay's paving. yW: the lower walk, yT: the
     quay top. kind: 0 pump room, 1 eel smoker, 2 boat store, 3 ferry office, 4 shrine. The caller leaves out its own
     wall face and the solid under the paving over these 4 m; the vault puts back the solids round the room. */
  const WE_VD = 3.0;
  const weVault = (G, yW, yT, kind) => {
    const o = 1.5,
      crown = Math.min(yT - 0.45, yW + 3.0),
      ys = crown - 0.35,
      vf = 0.3,
      vb = vf - WE_VD,
      N = 6;
    // the face: piers, and the spandrel over the arch in slices
    for (const [a, b] of [
      [-2, -o],
      [o, 2]
    ]) {
      wall('brickP', G(a, vf), G(b, vf), yW, yT, yW);
      wall('brickP', G(b, vf), G(a, vf), yW, yT, yW);
    }
    const yA = u => ys + (crown - ys) * Math.sqrt(Math.max(0, 1 - (u / o) ** 2));
    for (let i = 0; i < N; i++) {
      const u0 = -o + (2 * o * i) / N,
        u1 = -o + (2 * o * (i + 1)) / N,
        P = (u, y) => G3(G, u, vf, y);
      quad('W:brickP', P(u0, yA(u0)), P(u1, yA(u1)), P(u1, yT), P(u0, yT), [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
      quad('W:brickP', P(u1, yA(u1)), P(u0, yA(u0)), P(u0, yT), P(u1, yT), [u1, 0], [u0, 0], [u0, 1], [u1, 1]);
      // the soffit of the arch, back to the room's ceiling
      quad(
        'W:weBrickD',
        P(u0, yA(u0)),
        G3(G, u0, vf - 0.45, yA(u0)),
        G3(G, u1, vf - 0.45, yA(u1)),
        P(u1, yA(u1)),
        Z2,
        Z2,
        Z2,
        Z2
      );
    }
    // a travertine keystone and springers
    box('marble', G, -0.18, 0.18, vf, vf + 0.06, crown - 0.05, Math.min(yT - 0.05, crown + 0.4), null);
    for (const s of [-1, 1]) box('marble', G, s * o - 0.2, s * o + 0.2, vf, vf + 0.06, ys - 0.25, ys, null);
    // the room
    wall('weBrickD', G(-o, vb), G(-o, vf), yW, crown, yW);
    wall('weBrickD', G(o, vf), G(o, vb), yW, crown, yW);
    flat('travRoof', [G(-o, vb), G(o, vb), G(o, vf), G(-o, vf)], yW + 0.01);
    flat('loggiaDark', [G(-o, vb), G(o, vb), G(o, vf), G(-o, vf)], crown);
    // collision: the piers and the earth round the room, the paving over it; a floor that holds against the bank
    for (const [a, b] of [
      [-2.05, -o],
      [o, 2.05]
    ])
      solid([G(a, vb - 0.2), G(b, vb - 0.2), G(b, vf), G(a, vf)], yW - 3, yT);
    solid([G(-2.05, -QUAY_CAP), G(2.05, -QUAY_CAP), G(2.05, vb), G(-2.05, vb)], yT - 3, yT);
    solid([G(-o, vb), G(o, vb), G(o, vf), G(-o, vf)], crown, yT);
    {
      const a = G(0, 1.2),
        b = G(0, vb + 1.2),
        e = [a[0], a[1], b[0], b[1], o - 0.05, yW, yW, null, null];
      for (let gx = ((Math.min(a[0], b[0]) - o) / 12) | 0; (gx <= (Math.max(a[0], b[0]) + o) / 12) | 0; gx++)
        for (let gz = ((Math.min(a[1], b[1]) - o) / 12) | 0; (gz <= (Math.max(a[1], b[1]) + o) / 12) | 0; gz++) {
          const key = gx * 1024 + gz;
          let l = W3.pitGrid.get(key);
          if (!l) W3.pitGrid.set(key, (l = []));
          l.push(e);
        }
    }
    // open the ground over the room (the terrain's dig mask), so the bank does not show through the floor
    if (W3.exCtx) {
      const x = W3.exCtx,
        k = W3.exK,
        q = [G(-o + 0.1, vb + 0.1), G(o - 0.1, vb + 0.1), G(o - 0.1, vf), G(-o + 0.1, vf)];
      x.fillStyle = '#000';
      x.beginPath();
      x.moveTo(q[0][0] * k, q[0][1] * k);
      for (const r of q.slice(1)) x.lineTo(r[0] * k, r[1] * k);
      x.closePath();
      x.fill();
      W3.exTex.needsUpdate = true;
    }
    // the back wall faces the water; its glow (night) in a frame whose -v is the water side
    const Gm = (a, b) => G(a, -b);
    if (kind === 0) {
      // pump room: a bronze pump, its main up through the paving with a vent cap, a suction pipe out to the water
      wall('weLit', G(o, vb), G(-o, vb), yW, crown, yW);
      box('bronzeP', G, -0.9, 0.1, vb + 0.1, vb + 1.0, yW, yW + 1.2, 'bronzeR');
      box('bronzeP', G, -0.55, -0.25, vb + 0.4, vb + 0.7, yW + 1.2, yT + 2.6, null);
      box('bronzeP', G, -0.7, -0.1, vb + 0.25, vb + 0.85, yT + 2.6, yT + 2.8, 'bronzeR');
      // the suction main runs under an iron grating across the walk and down its face into the water
      flat('dark', [G(0.55, vf), G(0.9, vf), G(0.9, 5.95), G(0.55, 5.95)], yW + 0.015);
      box('bronzeP', G, 0.6, 0.85, 6.0, 6.25, WATER - 1.2, yW - 0.05, null);
      box('bronzeP', G, 0.5, 0.95, 6.0, 6.35, yW - 0.35, yW - 0.2, null);
      box('neonT', G, 0.3, 1.2, vb + 0.02, vb + 0.08, yW + 1.4, yW + 1.55, null);
      sdGlow(Gm, -0.4, -vb - 0.05, yW + 1.6, 1.6);
      solid([G(-0.95, vb), G(0.15, vb), G(0.15, vb + 1.05), G(-0.95, vb + 1.05)], yW, yW + 1.2);
    } else if (kind === 1) {
      // eel smoker: the racks over a bed of embers, a stovepipe through the paving, a red-orange line over the door
      wall('weLit', G(o, vb), G(-o, vb), yW, crown, yW);
      box('weBrickD', G, -1.2, 1.2, vb + 0.05, vb + 0.95, yW, yW + 0.6, 'weBrickD');
      box('sdFlame', G, -1.0, 1.0, vb + 0.25, vb + 0.75, yW + 0.6, yW + 0.66, null);
      for (let r = 0; r < 3; r++)
        box('weWood', G, -1.2, 1.2, vb + 0.1 + r * 0.3, vb + 0.16 + r * 0.3, yW + 1.5, yW + 1.56, null);
      box('metal', G, 0.9, 1.15, vb + 0.4, vb + 0.65, yW + 0.6, yT + 2.2, null);
      box('neonP', G, -1.2, 1.2, vf + 0.02, vf + 0.06, crown + 0.05, crown + 0.14, null);
      sdGlow(Gm, 0, -vb - 0.05, yW + 0.9, 1.8);
      solid([G(-1.25, vb), G(1.25, vb), G(1.25, vb + 1.0), G(-1.25, vb + 1.0)], yW, yW + 0.6);
    } else if (kind === 2) {
      // boat store: a skiff upside down on trestles, oars against the wall
      wall('weLit', G(o, vb), G(-o, vb), yW, crown, yW);
      for (const s of [-0.9, 0.9]) box('weWood', G, s - 0.05, s + 0.05, vb + 0.4, vb + 1.6, yW, yW + 0.8, null);
      box('weHullR', G, -1.35, 1.35, vb + 0.45, vb + 1.55, yW + 0.8, yW + 1.2, 'weHull');
      for (const s of [-0.5, -0.3, 0.3])
        weBeam('weWood', G3(G, s, vb + 0.1, yW), G3(G, s + 0.15, vb + 0.15, yW + 2.0), 0.06);
      sdGlow(Gm, 0, -vb - 0.05, yW + 1.7, 1.3);
      solid([G(-1.4, vb + 0.4), G(1.4, vb + 0.4), G(1.4, vb + 1.6), G(-1.4, vb + 1.6)], yW, yW + 1.2);
    } else if (kind === 3) {
      // ferry office: a counter across the back, a fare board, a red-orange line over the arch
      wall('plasterP', G(o, vb), G(-o, vb), yW, crown, yW);
      box('weWood', G, -1.3, 1.3, vb + 0.6, vb + 1.0, yW, yW + 1.05, 'weWood');
      box('trim', G, -0.8, 0.8, vb + 0.03, vb + 0.06, yW + 1.3, yW + 2.0, null);
      box('neonT', G, -1.3, 1.3, vf + 0.02, vf + 0.06, crown + 0.05, crown + 0.14, null);
      sdGlow(Gm, 0, -vb - 0.05, yW + 1.7, 1.7);
      solid([G(-1.35, vb + 0.6), G(1.35, vb + 0.6), G(1.35, vb + 1.05), G(-1.35, vb + 1.05)], yW, yW + 1.05);
    } else {
      // shrine: a small figure in a lit niche, a lamp before it
      wall('frescoPl', G(o, vb), G(-o, vb), yW, crown, yW);
      box('marble', G, -0.5, 0.5, vb, vb + 0.6, yW, yW + 1.0, 'travRoof');
      box('sdFlame', G, -0.06, 0.06, vb + 0.25, vb + 0.37, yW + 1.0, yW + 1.12, null);
      sdGlow(Gm, 0, -vb - 0.05, yW + 1.5, 1.4);
      solid([G(-0.5, vb), G(0.5, vb), G(0.5, vb + 0.6), G(-0.5, vb + 0.6)], yW, yW + 1.0);
    }
    weAt('vault', G, 0, 0.3);
    WE.n.vault++;
  };
  /* A bronze hand crane on the quay's edge at u = 0: a stone footing, a mast with a slewing ring, a jib out over the
     water with a stay, a rope and a crate on the hook; crates, amphorae and a net rack at its foot (on the land side). */
  const weCrane = (G, yT, yW, r) => {
    const vm = -1.2,
      top = yT + 6.2,
      reach = 6.8 + r * 1.5,
      ang = (r - 0.5) * 0.6; // the jib turned a little along the quay
    box('ashlar', G, -0.7, 0.7, vm - 0.7, vm + 0.7, yT, yT + 0.5, 'stone');
    box('bronzeP', G, -0.22, 0.22, vm - 0.22, vm + 0.22, yT + 0.5, top, 'bronzeR');
    box('bronzeP', G, -0.4, 0.4, vm - 0.4, vm + 0.4, yT + 1.3, yT + 1.45, 'bronzeR');
    solid([G(-0.7, vm - 0.7), G(0.7, vm - 0.7), G(0.7, vm + 0.7), G(-0.7, vm + 0.7)], yT, top);
    const tip = [Math.sin(ang) * reach, vm + Math.cos(ang) * reach],
      J0 = G3(G, 0, vm, top - 0.3),
      J1 = G3(G, tip[0], tip[1], top - 1.4),
      S0 = G3(G, 0, vm, yT + 3.6),
      S1 = G3(G, tip[0] * 0.6, vm + (tip[1] - vm) * 0.6, top - 0.95);
    weBeam('bronzeP', J0, J1, 0.3);
    weBeam('bronzeP', S0, S1, 0.16);
    weBeam('bronzeP', G3(G, 0, vm, top), G3(G, -Math.sin(ang) * 1.8, vm - Math.cos(ang) * 1.8, top - 0.6), 0.2);
    box(
      'weWood',
      G,
      -Math.sin(ang) * 1.8 - 0.4,
      -Math.sin(ang) * 1.8 + 0.4,
      vm - Math.cos(ang) * 1.8 - 0.4,
      vm - Math.cos(ang) * 1.8 + 0.4,
      top - 1.4,
      top - 0.6,
      'weWood'
    );
    const hookY = yW + 2.2 + r * 2;
    weBeam('trim', J1, G3(G, tip[0], tip[1], hookY + 0.9), 0.04);
    box('weWood', G, tip[0] - 0.5, tip[0] + 0.5, tip[1] - 0.4, tip[1] + 0.4, hookY, hookY + 0.9, 'weWood');
    // the crane's winch wheel
    box('trim', G, 0.25, 0.32, vm - 0.5, vm + 0.5, yT + 0.7, yT + 1.7, null);
    // cargo on the land side
    const n = 3 + ((r * 4) | 0);
    for (let k = 0; k < n; k++) {
      const u = -3.2 + (k % 3) * 1.05,
        v = vm - 1.6 - Math.floor(k / 3) * 1.05,
        h = 0.9;
      box('weWood', G, u, u + 0.95, v - 0.95, v, yT, yT + h, 'weWood');
      if (k % 2 === 0) box('weWood', G, u + 0.1, u + 0.85, v - 0.85, v - 0.1, yT + h, yT + h + 0.75, 'weWood');
    }
    solid([G(-3.2, vm - 1.6 - 2.1), G(-0.05, vm - 1.6 - 2.1), G(-0.05, vm - 1.6), G(-3.2, vm - 1.6)], yT, yT + 1.6);
    for (let k = 0; k < 5; k++) {
      const u = 1.3 + (k % 3) * 0.55,
        v = vm - 1.8 - Math.floor(k / 3) * 0.55;
      box('pot', G, u - 0.2, u + 0.2, v - 0.2, v + 0.2, yT, yT + 0.85, 'tile');
    }
    weAt('crane', G, 0, 0);
    WE.n.crane++;
  };
  /* A fish stall at u = 0, its counter facing -v (the walk along the houses): a reused marble block, four posts, a
     sagging sailcloth roof, a red-orange line under its front edge, the catch laid out in rows. */
  const weStall = (G, y, r) => {
    const w = 1.2 + r * 0.5,
      v0 = -0.6,
      v1 = 0.6;
    box('marble', G, -w, w, v0, v0 + 0.8, y, y + 0.95, 'travRoof');
    solid([G(-w, v0), G(w, v0), G(w, v0 + 0.8), G(-w, v0 + 0.8)], y, y + 0.95);
    for (let k = 0; k < 6; k++)
      box(
        'metal',
        G,
        -w + 0.2 + k * ((2 * w - 0.4) / 6),
        -w + 0.2 + (k + 0.6) * ((2 * w - 0.4) / 6),
        v0 + 0.15,
        v0 + 0.65,
        y + 0.95,
        y + 1.02,
        null
      );
    for (const [u, v, h] of [
      [-w - 0.1, v0 - 0.4, 2.6],
      [w + 0.1, v0 - 0.4, 2.6],
      [-w - 0.1, v1 + 0.3, 2.2],
      [w + 0.1, v1 + 0.3, 2.2]
    ])
      box('weWood', G, u - 0.05, u + 0.05, v - 0.05, v + 0.05, y, y + h, null);
    // the cloth: two strips sagging to the middle
    const P = (u, v, h) => G3(G, u, v, y + h);
    for (const [a, b] of [
      [-w - 0.3, 0],
      [0, w + 0.3]
    ]) {
      const ha = a === 0 ? -0.25 : 0,
        hb = b === 0 ? -0.25 : 0;
      quad(
        'W:weSail',
        P(a, v0 - 0.6, 2.65 + ha),
        P(b, v0 - 0.6, 2.65 + hb),
        P(b, v1 + 0.4, 2.2 + hb),
        P(a, v1 + 0.4, 2.2 + ha),
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1]
      );
    }
    box('neonP', G, -w + 0.1, w - 0.1, v0 - 0.62, v0 - 0.58, y + 2.38, y + 2.46, null);
    weAt('stall', G, 0, 0);
    WE.n.stall++;
  };
  /* A moored barge or skiff alongside the lower walk: hull from u = 0 to len, inner side at v = 0 (toward the wall).
     big: a cargo barge with a cabin and a lit window; else a skiff. */
  const weBarge = (G, len, big, r) => {
    const B = big ? 3.4 : 1.6,
      y0 = WATER - 0.4,
      y1 = WATER + (big ? 0.85 : 0.5),
      bow = big ? 2.2 : 1.4,
      H = [
        [0, 0.15 * B],
        [len - bow, 0],
        [len, B / 2],
        [len - bow, B],
        [0, 0.85 * B]
      ].map(([u, v]) => G(u, v + 0.25)),
      key = big ? 'weHull' : r < 0.5 ? 'weHullR' : 'weHull';
    for (let i = 0; i < H.length; i++) {
      wall(key, H[i], H[(i + 1) % H.length], y0, y1, y0);
      wall(key, H[(i + 1) % H.length], H[i], y0, y1, y0);
    }
    flat('weWood', H, y1 - 0.15);
    if (big) {
      const c0 = len - bow - 3.2 - r * 2;
      box('weWood', G, 1.2, 1.2 + 2.6, 0.7, B - 0.2, y1 - 0.15, y1 + 0.9, 'weSail');
      box('weWood', G, 4.4, 4.4 + 1.8, 0.8, B - 0.3, y1 - 0.15, y1 + 0.6, 'weWood');
      box('plasterP', G, c0, c0 + 2.4, 0.6, B - 0.1, y1 - 0.15, y1 + 1.9, 'weHull');
      box('sdFlame', G, c0 + 0.6, c0 + 1.3, 0.56, 0.6, y1 + 0.9, y1 + 1.4, null);
      box('metal', G, c0 + 1.8, c0 + 2.0, B / 2, B / 2 + 0.2, y1 + 1.9, y1 + 2.9, null);
    } else {
      box('weWood', G, len * 0.45, len * 0.45 + 0.3, 0.35, B + 0.15, y1 - 0.15, y1, null);
      if (r > 0.6) weBeam('weWood', G3(G, len * 0.6, B / 2 + 0.25, y1), G3(G, len * 0.6, B / 2 + 0.25, y1 + 4.2), 0.1);
    }
    weAt('barge', G, len / 2, 0);
    WE.n.barge++;
  };
  /* Sea only: a row of boat sheds, fry stalls and net lofts along the back of the quay, their fronts facing the water
     (+v), between u0 and u1, standing on y with their backs at v = vBack. */
  const weSheds = (G, u0, u1, y, vBack) => {
    let u = u0;
    while (u < u1 - 4) {
      const c = G(u, vBack),
        r = weH(c, 11),
        w = Math.min(u1 - u, 6 + Math.round(r * 6)),
        d = 6 + (r > 0.5 ? 1 : 0),
        h = 3.2 + ((r * 7) % 1) * 2.2,
        v0 = vBack,
        v1 = vBack + d,
        kind = (r * 3) | 0;
      const P = (a, b) => G(a, b);
      const key = ['brickP', 'plasterP', 'weWood'][((r * 13) % 3) | 0];
      // no tree of the park strip grows through its roof (buildTrees keeps out of W3.clearings)
      for (let a2 = u + 2; a2 < u + w; a2 += 3.5) {
        const q = G(a2, (v0 + v1) / 2);
        if (W3.clearings) W3.clearings.push([q[0], q[1], d / 2 + 2.5]);
      }
      wall(key, P(u, v0), P(u + w, v0), y, y + h, y);
      wall(key, P(u + w, v0), P(u + w, v1), y, y + h, y);
      wall(key, P(u, v1), P(u, v0), y, y + h, y);
      // the front: a wide door (boat shed), a counter under an awning (fry stall) or a loft over an open bay (nets)
      if (kind === 0) {
        wall(key, P(u, v1), P(u + 0.6, v1), y, y + h, y);
        wall(key, P(u + w - 0.6, v1), P(u + w, v1), y, y + h, y);
        wall(key, P(u + 0.6, v1), P(u + w - 0.6, v1), y + 2.8, y + h, y);
        wall('weWood', P(u + 0.6, v1 - 0.4), P(u + w - 0.6, v1 - 0.4), y, y + 2.8, y);
      } else if (kind === 1) {
        wall(key, P(u, v1), P(u + w, v1), y + 2.4, y + h, y);
        wall('weLit', P(u, v1 - 0.6), P(u + w, v1 - 0.6), y, y + 2.4, y);
        box('weWood', P, u + 0.4, u + w - 0.4, v1 - 0.6, v1, y, y + 1.0, 'weWood');
        quad(
          'W:awnR',
          G3(G, u, v1, y + 2.6),
          G3(G, u + w, v1, y + 2.6),
          G3(G, u + w, v1 + 1.6, y + 2.2),
          G3(G, u, v1 + 1.6, y + 2.2),
          [0, 0],
          [w, 0],
          [w, 1],
          [0, 1]
        );
        box('neonP', P, u + 0.3, u + w - 0.3, v1 + 0.01, v1 + 0.05, y + 2.45, y + 2.53, null);
        sdGlow((a, b) => G(a, -b), u + w / 2, -(v1 - 0.65), y + 1.8, 1.6);
      } else {
        wall(key, P(u, v1), P(u + w, v1), y + 2.6, y + h, y);
        wall(r > 0.8 ? 'weLit' : 'loggiaDark', P(u, v1 - 1.2), P(u + w, v1 - 1.2), y, y + 2.6, y);
        for (let k = 0; k < 3; k++)
          quad(
            'W:weNet',
            G3(G, u + 0.4 + k * ((w - 0.8) / 3), v1 + 0.6, y + 2.5),
            G3(G, u + 0.4 + (k + 1) * ((w - 0.8) / 3) - 0.2, v1 + 0.6, y + 2.5),
            G3(G, u + 0.4 + (k + 1) * ((w - 0.8) / 3) - 0.2, v1 + 0.6, y + 0.3),
            G3(G, u + 0.4 + k * ((w - 0.8) / 3), v1 + 0.6, y + 0.3),
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1]
          );
        weBeam('weWood', G3(G, u + 0.3, v1 + 0.6, y + 2.55), G3(G, u + w - 0.3, v1 + 0.6, y + 2.55), 0.1);
      }
      // a mono-pitch roof falling to the water
      quad(
        'R:tile',
        G3(G, u - 0.2, v0 - 0.2, y + h + 0.6),
        G3(G, u + w + 0.2, v0 - 0.2, y + h + 0.6),
        G3(G, u + w + 0.2, v1 + 0.4, y + h),
        G3(G, u - 0.2, v1 + 0.4, y + h),
        [0, 0],
        [w, 0],
        [w, d],
        [0, d]
      );
      wall(key, P(u, v0), P(u, v1), y + h, y + h + 0.6, y);
      solid(
        [
          P(u, v0),
          P(u + w, v0),
          P(u + w, v1 - (kind === 0 ? 0.4 : kind === 1 ? 0 : 1.2)),
          P(u, v1 - (kind === 0 ? 0.4 : kind === 1 ? 0 : 1.2))
        ],
        y,
        y + h
      );
      WE.n.shed++;
      u += w + (r > 0.75 ? 2.5 : 0.3);
    }
  };
  /* Sea only: a Roman mole of grey concrete reaching out from the lower walk at u = 0, 9 m wide, with the stumps of its
     old colonnade, a tide wheel turning in a slot on one side and brine pipes running back to the quay. */
  const weMole = (G, yW, len, r) => {
    const yM = yW + 0.4;
    box('ashlar', G, -4.5, 4.5, 6, 6 + len, WATER - 4, yM, 'stone');
    solid([G(-4.5, 6), G(4.5, 6), G(4.5, 6 + len), G(-4.5, 6 + len)], WATER - 4, yM);
    for (let k = 0; k < Math.floor(len / 6); k++)
      for (const s of [-1, 1]) {
        const v = 9 + k * 6,
          h = 0.6 + ((k * 7 + (s > 0 ? 3 : 0) + r * 10) % 5) * 0.55;
        box('marble', G, s * 3.3 - 0.45, s * 3.3 + 0.45, v - 0.45, v + 0.45, yM, yM + h, 'travRoof');
        solid(
          [
            G(s * 3.3 - 0.45, v - 0.45),
            G(s * 3.3 + 0.45, v - 0.45),
            G(s * 3.3 + 0.45, v + 0.45),
            G(s * 3.3 - 0.45, v + 0.45)
          ],
          yM,
          yM + h
        );
      }
    // the tide wheel: a ring of paddles on a frame beside the mole's end
    const vc = 6 + len - 5,
      R = 2.6;
    box('weWood', G, 4.5, 4.8, vc - 1.6, vc + 1.6, yM, yM + 3.2, null);
    box('weWood', G, 7.0, 7.3, vc - 1.6, vc + 1.6, WATER - 0.5, yM + 3.2, null);
    weBeam('bronzeP', G3(G, 4.6, vc, yM + 2.0), G3(G, 7.2, vc, yM + 2.0), 0.3);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + r,
        dv = Math.cos(a) * R,
        dy = Math.sin(a) * R;
      weBeam('weWood', G3(G, 5.9, vc, yM + 2.0), G3(G, 5.9, vc + dv, yM + 2.0 + dy), 0.12);
      box('weWood', G, 5.0, 6.8, vc + dv - 0.15, vc + dv + 0.15, yM + 2.0 + dy - 0.4, yM + 2.0 + dy + 0.4, null);
    }
    // brine pipes back along the mole
    for (const off of [3.9, 4.15]) box('bronzeP', G, off - 0.1, off + 0.1, 6, vc, yM, yM + 0.2, null);
    weFireBowl(G, -3.3, 6 + len - 1.2, yM);
    weAt('mole', G, 0, 6);
    WE.n.mole++;
  };
  /* Sea only: where a seafront quay stops (a pocket beach, the old shore), its end: the cap's end wall with a parapet and
     a stair down to the sand (+u is out past the end), the lower walk's end wall. */
  const weEnd = (G, yT, yW) => {
    const g = Math.max(WATER + 0.2, hAt(...G(3, -7.5))),
      n = Math.max(1, Math.ceil((yT - g) / 0.25)),
      run = 0.4;
    for (const [a, b] of [
      [-(QUAY_CAP + 2), -9],
      [-6, 0.3]
    ]) {
      wall('ashlar', G(0, a), G(0, b), g - 1, yT, g - 1);
      wall('marble', G(0.02, a), G(0.02, b), yT, yT + 1.0, yT);
      wall('marble', G(0.22, b), G(0.22, a), yT, yT + 1.0, yT);
      flat('travRoof', [G(0.02, a), G(0.02, b), G(0.22, b), G(0.22, a)], yT + 1.0);
      solid([G(0, a), G(0.25, a), G(0.25, b), G(0, b)], g - 1, yT + 1.0);
    }
    wall('ashlar', G(0, -9), G(0, -6), g - 1, g, g - 1);
    for (let k = 0; k < n; k++) {
      const y1 = yT - (k * (yT - g)) / n;
      solid(box('marble', G, k * run, (k + 1) * run + 0.02, -9, -6, g - 0.5, y1, 'travRoof'), g - 0.5, y1);
    }
    wall('ashlar', G(0, 0.3), G(0, 6), WATER - 1.5, yW + 1.0, WATER - 1.5);
    solid([G(0, 0.3), G(0.3, 0.3), G(0.3, 6), G(0, 6)], WATER - 1.5, yW + 1.0);
  };
  /* Sea only: a pocket beach of gap metres past a quay's end (+u): a stone slipway into the water, boats hauled up on the
     sand, a net rack, a fire bowl. */
  const weBeach = (G, gap) => {
    const um = gap / 2,
      gS = u => Math.max(WATER - 1.2, hAt(...G(u, -3)));
    // the slipway: 4 m wide, from the sand 6 m in from the waterline down into the water
    const y0 = gS(um),
      y1 = WATER - 1.0;
    quad(
      'R:travRoof',
      G3(G, um - 2, -6, y0 + 0.05),
      G3(G, um + 2, -6, y0 + 0.05),
      G3(G, um + 2, 12, y1),
      G3(G, um - 2, 12, y1),
      [0, 0],
      [4, 0],
      [4, 18],
      [0, 18]
    );
    for (const s of [-1, 1]) {
      const P = (v, y) => G3(G, um + s * 2, v, y);
      quad('W:ashlar', P(-6, y0 + 0.05), P(12, y1), P(12, y1 - 0.6), P(-6, y0 - 0.6), Z2, Z2, Z2, Z2);
    }
    // boats drawn up on the sand, bows to the sea
    const k0 = weH(G(um, 0), 21);
    for (let k = 0; k < 4; k++) {
      const u = 4 + k * ((gap - 8) / 4) + (k >= 2 ? 3 : -3) * 0.4;
      if (Math.abs(u - um) < 3) continue;
      const len = 5 + ((k0 * 7 + k) % 3),
        y = gS(u) - 0.05,
        B = 1.6,
        H = [
          [-0.7 * B, -len / 2],
          [0.7 * B, -len / 2],
          [B, len / 2 - 1.4],
          [0, len / 2],
          [-B, len / 2 - 1.4]
        ].map(([a, b]) => G(u + a * 0.5, b - 1)),
        key = (k0 * 5 + k) % 2 ? 'weHullR' : 'weHull';
      for (let i = 0; i < H.length; i++) {
        wall(key, H[i], H[(i + 1) % H.length], y, y + 0.6, y);
        wall(key, H[(i + 1) % H.length], H[i], y, y + 0.6, y);
      }
      flat('weWood', H, y + 0.45);
      solid(H, y, y + 0.6);
    }
    // a net rack and a fire bowl at the back of the beach
    const yr = gS(um + 6);
    for (const u of [um + 4, um + 8]) box('weWood', G, u - 0.06, u + 0.06, -7.06, -6.94, yr - 0.3, yr + 2.2, null);
    weBeam('weWood', G3(G, um + 4, -7, yr + 2.15), G3(G, um + 8, -7, yr + 2.15), 0.08);
    quad(
      'W:weNet',
      G3(G, um + 4.1, -7, yr + 2.1),
      G3(G, um + 7.9, -7, yr + 2.1),
      G3(G, um + 7.9, -7, yr + 0.3),
      G3(G, um + 4.1, -7, yr + 0.3),
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    );
    weFireBowl(G, um - 4, -7, gS(um - 4));
    WE.n.beach++;
    weAt('beach', G, um, 0);
  };
