  /* ================= the automata stable hall (zoning item 35) =================
     automataHall(x, y, ang, g, opts): a low brick hall about 31 by 11 m and 8 m to the ridge, centred on (x, y), its
     open front of seven arches facing the map direction ang (radians); g is the ground. In each arch a living statue
     rests on a plinth (the game's statue bodies in the automaton material, item 62: worn bronze with thin seams of
     light unless the shade under it is a rich one); one niche stands empty, its figure out at work. One bronze conduit
     runs along under the cornice with a drop to every plinth. A low vault with a glass ridge; dim lamps inside.
     opts.key: the statue material (default automatonMaterial(shade under the hall)); opts.empty: the empty arch (0..6).
     Returns the footprint. It is placed by hand (MARKS_R 'stable') and is meant to appear now and then in the Market
     quarter and Works: from a lot in a frame pt (front toward -v), call it with
     ang = Math.atan2(pt(0, -1)[1] - pt(0, 0)[1], pt(0, -1)[0] - pt(0, 0)[0]) and (x, y) = pt(0, 5.5) for a front on v = 0. */
  const AUTO_KINDS = ['augustus', 'orator', 'gladiator', 'hercules', 'mars'];
  // an upright shape (with holes) in the frame's (u, height), extruded along v from v0; UVs in metres
  const sdExtrude = (shape, depth, pt, v0, yb, key) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 }),
      pa = geo.attributes.position.array,
      na = geo.attributes.normal.array,
      ua = geo.attributes.uv.array,
      k = bk('W:' + key),
      o = pt(0, 0),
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
      k.uv.push(ua[(i / 3) * 2], ua[(i / 3) * 2 + 1]);
    }
    ngFill(k);
    geo.dispose();
  };
  const automataHall = (x, y, ang, g, opts) => {
    opts = opts || {};
    const pt = frame(x, y, ang + Math.PI / 2),
      L = 15.5,
      Dv = 5.5,
      yF = g + 0.3,
      yE = g + 6.0,
      NB = 7,
      bw = (2 * L) / NB,
      hw = 1.55,
      ySp = yF + 3.1,
      key = opts.key || automatonMaterial(zoneTypeAt(x, y)),
      hs = hash2(x * 0.43 + 1.7, y * 0.29 + 8.3),
      empty = opts.empty !== undefined ? opts.empty : Math.floor(hash2(hs * 17.3, 4.1) * NB) % NB,
      rect = (u0, u1, v0, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)],
      cs = [];
    for (let i = 0; i < NB; i++) cs.push(-L + (i + 0.5) * bw);
    // the stone course it stands on, which is also its floor
    box('blockStone', pt, -L - 0.1, L + 0.1, -Dv - 0.1, Dv, g - 1.2, yF, 'travRoof');
    solid(rect(-L - 0.1, L + 0.1, -Dv - 0.1, Dv), g - 1.2, yF);
    // the front: a brick wall with seven arches, keystones, impost bands on the piers
    const sh = new THREE.Shape();
    sh.moveTo(-L, 0);
    sh.lineTo(L, 0);
    sh.lineTo(L, yE - 0.3 - yF);
    sh.lineTo(-L, yE - 0.3 - yF);
    sh.lineTo(-L, 0);
    for (const c of cs) {
      const hp = new THREE.Path();
      hp.moveTo(c - hw, 0);
      hp.lineTo(c + hw, 0);
      hp.lineTo(c + hw, ySp - yF);
      hp.absarc(c, ySp - yF, hw, 0, Math.PI, false);
      hp.lineTo(c - hw, 0);
      sh.holes.push(hp);
    }
    sdExtrude(sh, 0.6, pt, -Dv, yF, 'bathBrick');
    for (let i = 0; i <= NB; i++) {
      const a = i ? cs[i - 1] + hw : -L,
        b = i < NB ? cs[i] - hw : L;
      solid(rect(a, b, -Dv, -Dv + 0.6), yF, yE);
      box('marble', pt, a, b, -Dv - 0.08, -Dv + 0.6, ySp - 0.12, ySp + 0.04, null);
    }
    for (const c of cs)
      box('marble', pt, c - 0.2, c + 0.2, -Dv - 0.1, -Dv + 0.05, ySp + hw - 0.3, ySp + hw + 0.12, null);
    solid(rect(-L, L, -Dv, -Dv + 0.6), ySp + hw - 0.2, yE);
    // the back and the two end walls, an arched door in one end
    box('bathBrick', pt, -L, L, Dv - 0.6, Dv, yF, yE - 0.3, null);
    solid(rect(-L, L, Dv - 0.6, Dv), yF, yE);
    for (const s of [-1, 1]) {
      box('bathBrick', pt, s > 0 ? L - 0.6 : -L, s > 0 ? L : -L + 0.6, -Dv + 0.6, Dv - 0.6, yF, yE - 0.3, null);
      solid(rect(s > 0 ? L - 0.6 : -L, s > 0 ? L : -L + 0.6, -Dv + 0.6, Dv - 0.6), yF, yE);
    }
    {
      const o = pt(0, 0),
        e = pt(1, 0);
      door(pt(L, 1.5), pt(L, -1.5), [e[0] - o[0], e[1] - o[1]], yF, 1.8, 2.8, 'arcDoor', 0);
    }
    // the cornice round the top
    for (const [u0, u1, v0, v1] of [
      [-L - 0.25, L + 0.25, -Dv - 0.28, -Dv + 0.6],
      [-L - 0.25, L + 0.25, Dv - 0.6, Dv + 0.25],
      [-L - 0.25, -L + 0.6, -Dv + 0.6, Dv - 0.6],
      [L - 0.6, L + 0.25, -Dv + 0.6, Dv - 0.6]
    ])
      box('marble', pt, u0, u1, v0, v1, yE - 0.3, yE, 'travRoof');
    // the vault: a low segment of a circle across the hall, verdigris copper with a band of warm glass along the ridge
    const rise = 2.0,
      R = (Dv * Dv + rise * rise) / (2 * rise),
      yc = yE + rise - R,
      vy = v => yc + Math.sqrt(R * R - v * v),
      VS = [-5.75, -4.6, -3.5, -2.4, -1.4, -0.7, 0, 0.7, 1.4, 2.4, 3.5, 4.6, 5.75],
      UE = L + 0.25;
    for (let j = 0; j < VS.length - 1; j++) {
      const a = VS[j],
        b = VS[j + 1],
        k = Math.abs(a + b) / 2 < 1.4 ? 'R:sdGlass' : 'R:patina';
      quad(k, P3(pt(-UE, a), vy(a)), P3(pt(UE, a), vy(a)), P3(pt(UE, b), vy(b)), P3(pt(-UE, b), vy(b)), Z2, Z2, Z2, Z2);
    }
    // bronze ribs over the vault at the piers, and the gable ends filled with brick
    for (let i = 0; i <= NB; i++) {
      const u = -L + i * bw;
      for (let j = 0; j < VS.length - 1; j++) {
        const a = VS[j],
          b = VS[j + 1];
        quad(
          'W:bronzeP',
          P3(pt(u - 0.07, a), vy(a) + 0.06),
          P3(pt(u + 0.07, a), vy(a) + 0.06),
          P3(pt(u + 0.07, b), vy(b) + 0.06),
          P3(pt(u - 0.07, b), vy(b) + 0.06),
          Z2,
          Z2,
          Z2,
          Z2
        );
      }
    }
    for (const u of [-L + 0.3, L - 0.3]) {
      const kb = bk('W:bathBrick');
      for (let j = 1; j < VS.length - 2; j++) {
        const a = Math.max(-Dv, VS[j]),
          b = Math.min(Dv, VS[j + 1]);
        tri3(kb, P3(pt(u, 0), yE), P3(pt(u, a), Math.max(yE, vy(a))), P3(pt(u, b), Math.max(yE, vy(b))), Z2, Z2, Z2);
      }
    }
    solid(rect(-L, L, -Dv, Dv), yE, yE + rise);
    // the bronze conduit under the cornice
    box('bronzeP', pt, -L + 0.1, L - 0.1, -Dv - 0.22, -Dv - 0.06, yF + 5.0, yF + 5.16, null);
    // in each arch: a plinth, a drop from the conduit down the pier to it, a dim glow behind; a figure on all but one
    cs.forEach((c, i) => {
      box('marble', pt, c - 0.45, c + 0.45, -Dv + 0.05, -Dv + 0.9, yF, yF + 0.85, 'travRoof');
      solid(rect(c - 0.45, c + 0.45, -Dv + 0.05, -Dv + 0.9), yF, yF + 0.85);
      box('bronzeP', pt, c + hw + 0.07, c + hw + 0.21, -Dv - 0.22, -Dv - 0.08, yF + 0.72, yF + 5.0, null);
      box('bronzeP', pt, c + 0.45, c + hw + 0.21, -Dv - 0.22, -Dv + 0.05, yF + 0.72, yF + 0.86, null);
      sdGlow(pt, c + 0.5, -Dv - 0.23, yF + 0.8, 0.4);
      sdGlow(pt, c, -Dv + 0.62, yF + 2.0, 1.4);
      // a lamp on the back wall of each bay
      box('bronzeP', pt, c - 0.08, c + 0.08, Dv - 0.75, Dv - 0.6, yF + 2.9, yF + 3.1, null);
      box('sdFlame', pt, c - 0.03, c + 0.03, Dv - 0.71, Dv - 0.65, yF + 3.1, yF + 3.22, null);
      sdGlow(pt, c, Dv - 0.62, yF + 3.1, 1.6);
      if (i === empty) return;
      statue(pt, c, -Dv + 0.47, yF + 0.85, 0.5, key, {
        kind: AUTO_KINDS[Math.floor(hash2(hs * 7.7 + i, i * 1.3) * AUTO_KINDS.length) % AUTO_KINDS.length]
      });
    });
    SD.n.hall++;
    return rect(-L - 0.25, L + 0.25, -Dv - 0.3, Dv + 0.25);
  };
