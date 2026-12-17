  /* ===== Landing platforms for the flying craft (08-world/sky-craft.js) =====
     Some tall towers of the Imperial skyline and the Temple quarter carry a landing platform cantilevered from their
     street front: a bronze deck on verdigris brackets with a porphyry fascia and a thin steady strip of warm
     white-gold light round its outer edges (no blinking). The deck stands out about 5.5 m over the pavement, on the
     lower body of the tower (a fifth to a third of its height, under the setbacks), on one side of the front's middle
     where the skybridges anchor, and at a height clear of the sky lanes over the street in front (skyPlanBands).
     Called from logT in towerPlot (10-lots.js) with the tower's height, its plot quad and its floor level. Every
     platform is listed in W3.pads with the tile that built it, so the craft only land on platforms that stand. */
  if (PART !== 'blocks') W3.pads = [];
  else if (W3.pads)
    W3.pads = W3.pads.filter(q => {
      if (q.t !== W3.tileId) return true;
      q.dead = true; // the tile is being built again: its old platforms go
      return false;
    });
  const skyPad = (H, poly, yF) => {
    if (!ROME || !W3.pads || !poly || poly.length !== 4 || H < 80) return;
    const [A, Bq, , D] = poly,
      w = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]),
      dep = Math.hypot(D[0] - A[0], D[1] - A[1]);
    if (w < 16 || dep < 16) return;
    const mx = (A[0] + Bq[0]) / 2,
      mz = (A[1] + Bq[1]) / 2,
      zt = zoneTypeAt(mx + (D[0] - A[0]) * 0.3, mz + (D[1] - A[1]) * 0.3);
    if (zt !== ZT.SKY && zt !== ZT.TOWERS) return;
    const hs = hash2(mx * 0.71 + 3.1, mz * 1.37 - 7.7);
    if (hs > (zt === ZT.SKY ? 0.45 : 0.35)) return;
    const tx = (Bq[0] - A[0]) / w,
      tz = (Bq[1] - A[1]) / w,
      nx = (D[0] - A[0]) / dep,
      nz = (D[1] - A[1]) / dep,
      pt = (u, v) => [A[0] + tx * u + nx * v, A[1] + tz * u + nz * v];
    // to one side of the front's middle (the skybridges anchor there), towards the side the hash picks
    const side = hash2(mz * 2.3, mx * 0.9) > 0.5 ? 1 : -1,
      PW = 5, // half the deck's width along the front
      uc = clamp(w / 2 + side * Math.max(0, w / 4 - 1), PW + 1, w - PW - 1),
      vOut = -5.5,
      vIn = Math.min(dep / 2, 7);
    // height: on the lower body, clear of the sky lanes over the street in front (and of the low lanes)
    const out = pt(uc, vOut - 2),
      bands = typeof skyPlanBands === 'function' ? skyPlanBands(out[0], out[1], 9) : [],
      lo = yF + Math.max(36, H * 0.2),
      hi = yF + Math.max(48, H * 0.36);
    let y = -1;
    for (let k = 0; k <= 24 && y < 0; k++) {
      const yy = lerp(lo, hi, (k * 0.618 + hs * 3) % 1);
      if (bands.every(b => yy + 6 < b[0] || yy - 4 > b[1])) y = yy;
    }
    if (y < 0) return;
    // the deck: bronze, a dark landing field, a porphyry fascia, verdigris brackets under it
    box('bronzeP', pt, uc - PW, uc + PW, vOut, vIn, y - 0.7, y, 'dark');
    box('porphyry', pt, uc - PW - 0.15, uc + PW + 0.15, vOut - 0.15, vOut + 0.6, y - 1.1, y - 0.55);
    flat(
      'bronzeR',
      [
        pt(uc - PW + 0.6, vOut + 0.6),
        pt(uc + PW - 0.6, vOut + 0.6),
        pt(uc + PW - 0.6, vIn - 0.6),
        pt(uc - PW + 0.6, vIn - 0.6)
      ],
      y + 0.02
    );
    flat(
      'dark',
      [
        pt(uc - PW + 1.4, vOut + 1.4),
        pt(uc + PW - 1.4, vOut + 1.4),
        pt(uc + PW - 1.4, vIn - 1.4),
        pt(uc - PW + 1.4, vIn - 1.4)
      ],
      y + 0.04
    );
    for (const du of [-PW + 0.5, PW - 0.9]) {
      // a bracket: a tapering plate from under the deck's outer edge back down to the facade
      const u = uc + du,
        a = pt(u, vOut + 0.4),
        b = pt(u, 0.4),
        a2 = pt(u + 0.4, vOut + 0.4),
        b2 = pt(u + 0.4, 0.4);
      quad(
        'W:vVerd',
        [a[0], y - 0.7, a[1]],
        [b[0], y - 0.7, b[1]],
        [b[0], y - 6.5, b[1]],
        [a[0], y - 1.4, a[1]],
        Z2,
        Z2,
        Z2,
        Z2
      );
      quad(
        'W:vVerd',
        [b2[0], y - 0.7, b2[1]],
        [a2[0], y - 0.7, a2[1]],
        [a2[0], y - 1.4, a2[1]],
        [b2[0], y - 6.5, b2[1]],
        Z2,
        Z2,
        Z2,
        Z2
      );
    }
    // a low bronze rail on the two short sides and a strip of warm white-gold light round the outer edges
    for (const [u0, v0, u1, v1] of [
      [uc - PW, vOut, uc + PW, vOut],
      [uc - PW, vIn, uc - PW, vOut],
      [uc + PW, vOut, uc + PW, vIn]
    ]) {
      const p = pt(u0, v0),
        q = pt(u1, v1);
      neonQuad('neonC', p, q, y - 0.32, y - 0.18);
    }
    box('bronzeP', pt, uc - PW, uc - PW + 0.12, vOut + 2.5, vIn, y, y + 1.0);
    box('bronzeP', pt, uc + PW - 0.12, uc + PW, vOut + 2.5, vIn, y, y + 1.0);
    solid([pt(uc - PW, vOut), pt(uc + PW, vOut), pt(uc + PW, vIn), pt(uc - PW, vIn)], y - 0.7, y);
    const c = pt(uc, vOut + 2.6),
      q = {
        type: 'tower',
        x: c[0],
        y,
        z: c[1],
        tx,
        tz,
        hx: tx, // a craft on it faces along the front
        hz: tz,
        ox: -nx, // out from the facade
        oz: -nz,
        zt,
        t: W3.tileId || 0,
        busy: null,
        dead: false
      };
    // the way in from the street in front (sky-craft.js): up or down the street to 10 m over the deck, across, down
    q.acc = padAccess(q);
    q.air = padAir(q, q.acc, y + 10);
    W3.pads.push(q);
  };
