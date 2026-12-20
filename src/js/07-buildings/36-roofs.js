  /* ================= Roman rooftops =================
     The flat tops of the straight Roman tiers (old town, twin insulae) and the terrace steps get real roofs: a hipped
     roof of coppi with chimneys and an aerial, a utility roof of bitumen with water tanks, vents and AC units, or a cotto
     terrace with a pergola, washing, lemons in pots and a parasol. Roof surfaces are merged into the roof buckets (UVs in
     metres); the props are instanced like the facade relief (rfGeo pieces, rfPut transforms) and drawn by roofFlush.
     Washing lines and aerials are alpha-cut cards. Never inside the megastructure (GROUND_OVR). */
  const RO = { chim: [], tank: [], vent: [], ac: [], aerial: [], wash: [], pot: [], para: [] };
  const RO_GEO = {
    // a brick stack, a stone slab, two cheeks and a little tiled cap (comignolo); 2.7 m
    chim: () =>
      rfGeo(({ cb, paint }) => {
        paint([0.32, 0.08, 0.036]);
        cb(-0.35, 0.35, 0, 2.2, -0.3, 0.3);
        cb(-0.4, -0.24, 2.3, 2.62, -0.3, 0.3);
        cb(0.24, 0.4, 2.3, 2.62, -0.3, 0.3);
        paint([0.68, 0.6, 0.45]);
        cb(-0.45, 0.45, 2.2, 2.3, -0.4, 0.4, true);
        paint([0.4, 0.1, 0.04]);
        cb(-0.44, 0.44, 2.62, 2.72, -0.4, 0.4, true);
      }),
    // a water tank on a steel stand: legs, a platform, the drum and its lid (tinted: galvanised or rust)
    tank: () =>
      rfGeo(({ cb, prism, paint }) => {
        paint([0.05, 0.055, 0.06]);
        for (const [x, z] of [
          [-0.55, -0.55],
          [0.45, -0.55],
          [0.45, 0.45],
          [-0.55, 0.45]
        ])
          cb(x, x + 0.1, 0, 1.1, z, z + 0.1);
        cb(-0.8, 0.8, 1.05, 1.15, -0.8, 0.8, true);
        paint([0.95, 0.95, 0.95]);
        prism(0, 0, 0.78, 0.78, 1.15, 2.7, 10, false);
        prism(0, 0, 0.8, 0.18, 2.7, 2.9, 10);
      }),
    vent: () =>
      rfGeo(({ prism, paint }) => {
        paint([0.23, 0.26, 0.28]);
        prism(0, 0, 0.1, 0.1, 0, 1.3, 6, false);
        paint([0.15, 0.17, 0.19]);
        prism(0, 0, 0.24, 0.05, 1.3, 1.55, 6);
      }),
    ac: () =>
      rfGeo(({ cb, paint }) => {
        paint([0.7, 0.68, 0.63]);
        cb(-0.45, 0.45, 0, 0.65, -0.3, 0.3);
        paint([0.07, 0.08, 0.09]);
        cb(-0.25, 0.25, 0.12, 0.52, -0.34, -0.3);
      }),
    // the aerial: two crossed cards cut from the alpha atlas (rows 128..255)
    aerial: () =>
      rfGeo(({ card }) => {
        card([-0.9, 0, 0], [0.9, 0, 0], [0.9, 3.6, 0], [-0.9, 3.6, 0], [0, 0, 1], [0, 0, 1, 0.5]);
        card([0, 0, -0.9], [0, 0, 0.9], [0, 3.6, 0.9], [0, 3.6, -0.9], [1, 0, 0], [0, 0, 1, 0.5]);
      }),
    // a washing line between two posts, 1 m long (stretched along the line), 2.1 m high
    wash: () =>
      rfGeo(({ card }) => card([-0.5, 0, 0], [0.5, 0, 0], [0.5, 2.1, 0], [-0.5, 2.1, 0], [0, 0, 1], [0, 0.5, 1, 1])),
    // a lemon tree (or a clipped bay) in a terracotta pot
    pot: () =>
      rfGeo(({ cb, prism, paint }) => {
        paint([0.45, 0.12, 0.047]);
        prism(0, 0, 0.22, 0.3, 0, 0.45, 6);
        paint([0.1, 0.055, 0.03]);
        cb(-0.04, 0.04, 0.45, 0.95, -0.04, 0.04);
        paint([0.07, 0.17, 0.033]);
        prism(0, 0, 0.08, 0.52, 0.85, 1.35, 6, false);
        prism(0, 0, 0.52, 0.02, 1.35, 1.95, 6);
      }),
    // a parasol on a pole with its weighted foot (the canopy tinted)
    para: () =>
      rfGeo(({ cb, prism, paint }) => {
        paint([0.8, 0.77, 0.7]);
        cb(-0.03, 0.03, 0, 2.4, -0.03, 0.03);
        prism(0, 0, 0.3, 0.3, 0, 0.06, 6);
        paint([1, 1, 1]);
        prism(0, 0, 1.4, 0.03, 2.0, 2.45, 8);
      })
  };
  const roofFlush = city => {
    partyDress();
    const mx = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      c = new THREE.Color();
    for (const k in RO) {
      const list = RO[k];
      if (!list.length) continue;
      const alpha = k === 'wash' || k === 'aerial',
        im = new THREE.InstancedMesh(RO_GEO[k](), alpha ? W3.mats.roofAlpha : W3.mats.roofProps, list.length);
      list.forEach((e, i) => {
        q.setFromAxisAngle(up, e[3]);
        mx.compose(new THREE.Vector3(e[0], e[1], e[2]), q, new THREE.Vector3(e[4], e[5], e[6]));
        im.setMatrixAt(i, mx);
        if (!alpha) im.setColorAt(i, e[7] ? c.setRGB(e[7][0], e[7][1], e[7][2]) : c.setRGB(1, 1, 1));
      });
      im.castShadow = !alpha; // an alpha card would cast the shadow of its whole quad
      im.receiveShadow = true;
      city.add(im);
      list.length = 0;
    }
  };
  // a flat surface with its UVs in metres (cotto, bitumen)
  const flatUV = (key, pts, y) => {
    const k = bk('R:' + key);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[0];
      let b = pts[i],
        c = pts[i + 1];
      if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; // face up
      tri3(k, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [a[0], a[1]], [b[0], b[1]], [c[0], c[1]]);
    }
  };
  // a sloping roof triangle facing up, its UVs in metres along the eave e0->e1 and up the slope
  const slopeTri = (key, e0, e1, a, b, c) => {
    const ex = e1[0] - e0[0],
      ez = e1[2] - e0[2],
      L = Math.hypot(ex, ez),
      tx = ex / L,
      tz = ez / L,
      uvOf = p => {
        const dx = p[0] - e0[0],
          dz = p[2] - e0[2];
        return [dx * tx + dz * tz, Math.hypot(dx * tz - dz * tx, p[1] - e0[1])];
      };
    const ux = b[0] - a[0],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vz = c[2] - a[2];
    if (uz * vx - ux * vz < 0) [b, c] = [c, b]; // keep the normal pointing up
    tri3(bk('R:' + key), a, b, c, uvOf(a), uvOf(b), uvOf(c));
  };
  /* a hipped roof over the rectangle u U0..U1, v V0..V1 of frame pt, eaves at y, pitch p; returns the height at (u, v) */
  const hipRoof = (pt, U0, U1, V0, V1, y, p) => {
    const w = U1 - U0,
      d = V1 - V0,
      h = (Math.min(w, d) / 2) * p,
      E = (u, v) => P3(pt(u, v), y);
    let R0, R1;
    if (w >= d) {
      const vm = (V0 + V1) / 2;
      R0 = P3(pt(U0 + d / 2, vm), y + h);
      R1 = P3(pt(U1 - d / 2, vm), y + h);
      const a = E(U0, V0),
        b = E(U1, V0),
        c = E(U1, V1),
        e = E(U0, V1);
      slopeTri('coppi', a, b, a, b, R1);
      slopeTri('coppi', a, b, a, R1, R0);
      slopeTri('coppi', c, e, c, e, R0);
      slopeTri('coppi', c, e, c, R0, R1);
      slopeTri('coppi', e, a, e, a, R0);
      slopeTri('coppi', b, c, b, c, R1);
    } else {
      const um = (U0 + U1) / 2;
      R0 = P3(pt(um, V0 + w / 2), y + h);
      R1 = P3(pt(um, V1 - w / 2), y + h);
      const a = E(U0, V0),
        b = E(U1, V0),
        c = E(U1, V1),
        e = E(U0, V1);
      slopeTri('coppi', b, c, b, c, R1);
      slopeTri('coppi', b, c, b, R1, R0);
      slopeTri('coppi', e, a, e, a, R0);
      slopeTri('coppi', e, a, e, R0, R1);
      slopeTri('coppi', a, b, a, b, R0);
      slopeTri('coppi', c, e, c, e, R1);
    }
    return (u, v) => p * Math.max(0, Math.min(u - U0, U1 - u, v - V0, V1 - v));
  };
  // a lean-to of coppi: high edge along v = va at ya, low edge at vb, yb; the triangles under it closed in wallKey
  const pentRoof = (pt, ua, ub, va, vb, ya, yb, wallKey, yw) => {
    const A = P3(pt(ua, va), ya),
      B = P3(pt(ub, va), ya),
      C = P3(pt(ub, vb), yb),
      D = P3(pt(ua, vb), yb);
    slopeTri('coppi', D, C, D, C, B);
    slopeTri('coppi', D, C, D, B, A);
    for (const u of [ua + 0.3, ub - 0.3]) {
      const a = P3(pt(u, va + 0.3), yw),
        b = P3(pt(u, vb - 0.3), yw),
        c = P3(pt(u, va + 0.3), ya - 0.05);
      tri3(bk('W:' + wallKey), a, b, c, Z2, Z2, Z2);
      tri3(bk('W:' + wallKey), a, c, b, Z2, Z2, Z2);
    }
  };
  // a parapet round the rectangle with a stone coping
  const parapet = (pt, a0, a1, v0, D, y) => {
    for (const [p0, p1, q0, q1] of [
      [a0, a1, v0, v0 + 0.3],
      [a0, a1, D - 0.3, D],
      [a0, a0 + 0.3, v0 + 0.3, D - 0.3],
      [a1 - 0.3, a1, v0 + 0.3, D - 0.3]
    ])
      box('marble', pt, p0, p1, q0, q1, y, y + 0.95, 'travRoof');
  };
  // a stair hut onto the roof: rendered walls, a door, a lean-to of coppi
  const stairHut = (pt, hu, hv, y, key, nOut) => {
    const c = box(key, pt, hu, hu + 3, hv, hv + 3, y, y + 2.5, null);
    pentRoof(pt, hu - 0.3, hu + 3.3, hv - 0.35, hv + 3.3, y + 2.95, y + 2.5, key, y + 2.5);
    door(pt(hu + 0.95, hv - 0.02), pt(hu + 2.05, hv - 0.02), nOut, y, 1.1, 2.1, 'arcDoor', 0);
    solid(c, y, y + 2.9);
  };
  /* The roof of a straight Roman tier: Q its top [A, B, K1, K0] at height yt, the rectangle a0..a1 x v0..D inside it.
     Returns false where the old flat roof stays (inside the megastructure, small lots). */
  const roofTop = (pt, a0, a1, v0, D, yt, at, Q, nOut) => {
    const W = a1 - a0,
      Dd = D - v0;
    if (!ROME || GROUND_OVR !== null || W < 6 || Dd < 6) return false;
    const c0 = pt(a0, v0),
      h = hash2(c0[0] * 0.37 + 3.1, c0[1] * 0.53 + 1.7),
      h2 = hash2(c0[1] * 0.71, c0[0] * 0.29 + 5.3),
      age = ageAt(c0[0], c0[1]),
      conc = /^conc/.test(at.tier),
      kind = at.mGarden // a mitred block's roof garden (10-lots.js)
        ? 'terrace'
        : h < (conc ? 0.18 : 0.3 + 0.25 * age)
          ? 'hip'
          : h < (conc ? 0.72 : 0.62 + 0.1 * age)
            ? 'tank'
            : 'terrace';
    if (kind === 'hip') {
      flat('grey', Q, yt);
      const U0 = a0 - 0.25,
        U1 = a1 + 0.25,
        V0 = v0 - 0.45,
        V1 = D + 0.25,
        yE = yt + 0.25,
        hAt2 = hipRoof(pt, U0, U1, V0, V1, yE, 0.42);
      const hm = 0.42 * Math.min(U1 - U0, V1 - V0) * 0.5;
      solid(Q, yt, yE + hm * 0.5);
      // one or two chimneys, standing a metre clear of the tiles
      const nc = 1 + (h2 > 0.45 ? 1 : 0);
      for (let i = 0; i < nc; i++) {
        const u = a0 + 1.6 + (W - 3.2) * hash2(h2 * 13 + i, 2.1),
          v = v0 + 1.6 + (Dd - 3.2) * hash2(i * 7.3, h2 * 3),
          r = yE + hAt2(u, v);
        rfPut(RO.chim, pt, u, v, yt, 1, (r + 1.1 - yt) / 2.7, 1, null);
      }
      if (h2 < 0.55) {
        const u = a0 + W * 0.7,
          v = v0 + Dd * 0.35;
        rfPut(RO.aerial, pt, u, v, yE + hAt2(u, v) - 0.1, 1, 1, 1, null);
      }
      return true;
    }
    flatUV(kind === 'tank' ? 'bitumen' : 'cotto', Q, yt);
    parapet(pt, a0, a1, v0, D, yt);
    const hu = h2 < 0.5 ? a0 + 0.6 : a1 - 3.6,
      hv = D - 3.6,
      free0 = h2 < 0.5 ? a0 + 4 : a0 + 0.8, // the part of the back strip the hut leaves free
      free1 = h2 < 0.5 ? a1 - 0.8 : a1 - 4;
    stairHut(pt, hu, hv, yt, pick(['ochreR', 'terraR', 'travR', 'ochreR'], (h2 * 3) % 1), nOut);
    if (kind === 'tank') {
      const nt = Math.min(3, Math.floor((free1 - free0) / 2)),
        rust = hash2(h, 7) < 0.35;
      for (let i = 0; i < nt; i++)
        rfPut(
          RO.tank,
          pt,
          free0 + 1 + i * 2,
          D - 1.9,
          yt,
          1,
          1,
          1,
          rust && i === 1 ? [0.21, 0.055, 0.025] : [0.26, 0.28, 0.3]
        );
      for (let i = 0; i < 3; i++) {
        const u = a0 + 1.2 + (W - 2.4) * hash2(h * 31 + i, 4.4),
          v = v0 + 1.2 + (Dd - 5.5) * hash2(i * 3.1, h * 17);
        rfPut(RO.vent, pt, u, v, yt, 1, 0.8 + 0.5 * hash2(i, h), 1, null);
      }
      const na = 1 + (((h2 * 7) % 3) | 0);
      for (let i = 0; i < na; i++) rfPut(RO.ac, pt, a1 - 1.2 - i * 1.1, v0 + 1.0, yt, 1, 1, 1, null);
      if (hash2(h2, 9) < 0.5) {
        const um = a0 + W * 0.45,
          vm = v0 + Dd * 0.45;
        box('metal', pt, um - 0.1, um + 0.1, vm - 0.1, vm + 0.1, yt, yt + 7 + 6 * h2, 'dark');
      } else rfPut(RO.aerial, pt, a0 + W * 0.3, v0 + Dd * 0.4, yt, 1, 1, 1, null);
      return true;
    }
    // the terrace: a pergola with a cane mat and a vine, washing, pots along the front, perhaps a parasol
    const pw = Math.min(5, W * 0.4),
      pu = h2 < 0.5 ? a1 - 0.9 - pw : a0 + 0.9,
      pv0 = v0 + 1.1,
      pv1 = Math.min(hv - 0.8, pv0 + 3.6);
    if (pv1 - pv0 > 2) {
      for (const [u, v] of [
        [pu, pv0],
        [pu + pw, pv0],
        [pu, pv1],
        [pu + pw, pv1]
      ])
        box('bronzeP', pt, u - 0.08, u + 0.08, v - 0.08, v + 0.08, yt, yt + 2.5, null);
      for (let u = pu; u <= pu + pw + 0.01; u += pw / Math.max(1, Math.round(pw / 0.8)))
        box('bronzeP', pt, u - 0.05, u + 0.05, pv0 - 0.2, pv1 + 0.2, yt + 2.5, yt + 2.62, 'bronzeR');
      flat('lutece', [pt(pu, pv0), pt(pu + pw, pv0), pt(pu + pw, pv1), pt(pu, pv1)], yt + 2.64);
      wall('vine', pt(pu, pv1 + 0.05), pt(pu + pw, pv1 + 0.05), yt + 0.2, yt + 2.6, yt + 0.2);
    }
    const wl = Math.min(7, W - pw - 2.6);
    if (wl > 2.5) {
      const wu = h2 < 0.5 ? a0 + 0.8 + wl / 2 : a1 - 0.8 - wl / 2;
      rfPut(RO.wash, pt, wu, v0 + 2.2, yt, wl, 1, 1, null);
      if (Dd > 9) rfPut(RO.wash, pt, wu, v0 + 3.6, yt, wl * 0.8, 0.95, 1, null);
    }
    for (let u = a0 + 1; u < a1 - 0.8; u += 1.9)
      if (hash2(u * 1.3, h) < 0.6) rfPut(RO.pot, pt, u, v0 + 0.75, yt, 0.9, 0.85 + 0.3 * hash2(u, 2), 0.9, null);
    if (hash2(h, 11) < 0.6)
      rfPut(
        RO.para,
        pt,
        (a0 + a1) / 2,
        Math.min(hv - 1.6, v0 + Dd * 0.55),
        yt,
        1,
        1,
        1,
        hash2(h2, 4) < 0.6 ? [0.6, 0.1, 0.03] : [0.8, 0.72, 0.55]
      );
    return true;
  };
  /* Terrace steps of the stepped insulae: cotto behind a stone parapet, a planter trough, lemons in pots and now and
     then a parasol or a little pergola. About one step in four keeps its lawn, so the city stays green from the air.
     Returns false where the caller keeps the lawn and hedge. */
  const lawnHere = (q, s) => hash2(q[0] * 0.91 + s, q[1] * 1.37 + 2.3) < 0.25;
  const terraceStep = (pt, pa0, pa1, vp, v, a0, a1, yb) => {
    if (!ROME || GROUND_OVR !== null || pa1 - pa0 < 4) return false;
    const c0 = pt(pa0, vp);
    if (lawnHere(c0, vp)) return false;
    flatUV('cotto', [pt(pa0 + 0.2, vp + 0.2), pt(pa1 - 0.2, vp + 0.2), pt(a1, v), pt(a0, v)], yb + 0.05);
    box('marble', pt, pa0 + 0.2, pa1 - 0.2, vp + 0.05, vp + 0.3, yb, yb + 0.95, 'travRoof');
    box('pot', pt, pa0 + 0.5, pa1 - 0.5, vp + 0.3, vp + 0.8, yb, yb + 0.7, 'hedgeTop');
    const h = hash2(c0[0] * 0.53 + vp, c0[1] * 0.29 + 4.1),
      vm = (vp + 0.8 + v) / 2;
    for (let u = pa0 + 1.4; u < pa1 - 1; u += 3.7)
      if (hash2(u * 1.9, h) < 0.55) rfPut(RO.pot, pt, u, v - 0.6, yb, 1, 1, 1, null);
    if (h < 0.4 && v - vp > 2.8) {
      const u = pa0 + 2 + (pa1 - pa0 - 4) * hash2(h, 5.5);
      rfPut(RO.para, pt, u, vm, yb, 1, 1, 1, hash2(h, 6.1) < 0.6 ? [0.6, 0.1, 0.03] : [0.8, 0.72, 0.55]);
    } else if (h > 0.8 && pa1 - pa0 > 8 && v - vp > 3) {
      // a little pergola with a cane mat against the tier behind
      const pu = pa0 + 1 + (pa1 - pa0 - 6) * hash2(h, 7.7),
        q0 = vp + 1,
        q1 = v - 0.1;
      for (const u of [pu, pu + 4]) box('bronzeP', pt, u - 0.07, u + 0.07, q0 - 0.07, q0 + 0.07, yb, yb + 2.4, null);
      box('bronzeP', pt, pu - 0.1, pu + 4.1, q0 - 0.08, q0 + 0.08, yb + 2.4, yb + 2.55, 'bronzeR');
      flat('lutece', [pt(pu, q0), pt(pu + 4, q0), pt(pu + 4, q1), pt(pu, q1)], yb + 2.58);
    }
    return true;
  };
  /* Party walls standing above a lower neighbour: romeLot notes both sides of every lot (partyNote); at the end the sides
     are paired by their front corners and the taller lot's exposed part is dressed: weathered plaster with brick showing
     and the iron tie plates painted in, one fitted fresco, the ghost of the lost neighbour's pitched roof, brick flues to
     above the roof and a downpipe. Only straight lots are dressed (a stepped lot's sides step back). */
  const PARTY = [];
  const partyNote = (pt, u, s, D, yF, top, dress) => {
    if (!ROME || GROUND_OVR !== null || D < 4) return;
    PARTY.push({
      f: pt(u, 0),
      b: pt(u, D),
      n: [pt(u + s, 0)[0] - pt(u, 0)[0], pt(u + s, 0)[1] - pt(u, 0)[1]],
      s,
      D,
      yF,
      top,
      dress,
      z: LIGHT.z
    });
  };
  const partyDress = () => {
    const grid = new Map(),
      key = (x, z) => Math.round(x / 2) + ',' + Math.round(z / 2);
    for (const p of PARTY) {
      const k = key(p.f[0], p.f[1]);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(p);
    }
    for (const A of PARTY) {
      if (!A.dress) continue;
      let low = null;
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++)
          for (const B of grid.get(Math.round(A.f[0] / 2) + dx + ',' + (Math.round(A.f[1] / 2) + dz)) || []) {
            if (B === A || Math.hypot(B.f[0] - A.f[0], B.f[1] - A.f[1]) > 0.8) continue;
            if (B.n[0] * A.n[0] + B.n[1] * A.n[1] > -0.8) continue; // the neighbour's side faces back at this one
            if (!low || B.top > low.top) low = B;
          }
      if (!low || A.top - low.top < 3.5) continue;
      const y0 = Math.max(low.top, A.yF + 4.8),
        y1 = A.top;
      if (y1 - y0 < 3.5) continue;
      // a frame on the wall's face: a along the wall as it is painted, w out from it
      const n = A.n,
        P0 = [A.f[0] + n[0] * 0.04, A.f[1] + n[1] * 0.04],
        Q0 = [A.b[0] + n[0] * 0.04, A.b[1] + n[1] * 0.04],
        [P, Q] = A.s > 0 ? [P0, Q0] : [Q0, P0],
        len = A.D,
        e = [(Q[0] - P[0]) / len, (Q[1] - P[1]) / len],
        right = e[0] * n[1] - e[1] * n[0] > 0,
        fr = (a, w) => [P[0] + e[0] * a + n[0] * (right ? w : -w), P[1] + e[1] * a + n[1] * (right ? w : -w)],
        wo = right ? 1 : -1, // the sign of w that points out of the wall
        h = hash2(P[0] * 0.37 + y1, P[1] * 0.71 + 3.3);
      wall('plasterP', P, Q, y0, y1, 0);
      // one fitted fresco on the exposed wall, if there is room for it; or, on about one in five where the light rule
      // allows moving signs, a giant light mosaic over a news ticker (signs-anim.js; Nicolas, 19 Dec 2026)
      const H = y1 - y0,
        hg = hash2(P[1] * 0.53 + 7.1, P[0] * 0.29 + y0),
        gw = Math.min(len - 2, 2 * (H - 2.4), 18);
      if (lightAnim(A.z) && hg < 0.2 && gw >= 8) {
        const gh = gw / 2,
          hb = Math.max(0.5, gh * 0.11),
          a0 = (len - gw) / 2,
          yb = y0 + hb + 0.5 + (H - gh - hb - 1.3) * (0.5 + 0.3 * h),
          [w0, w1] = wo > 0 ? [0, 0.12] : [-0.12, 0],
          // left to right as seen from outside (the wall's own direction runs right to left on half of them)
          M0 = fr(right ? a0 : a0 + gw, 0.14 * wo),
          M1 = fr(right ? a0 + gw : a0, 0.14 * wo);
        box('bronzeP', fr, a0 - 0.2, a0 + gw + 0.2, w0, w1, yb - hb - 0.3, yb + gh + 0.2, 'bronzeR');
        quad(
          'W:' + SIGNANIM.key(hg / 0.2),
          [M0[0], yb, M0[1]],
          [M1[0], yb, M1[1]],
          [M1[0], yb + gh, M1[1]],
          [M0[0], yb + gh, M0[1]],
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        );
        const ut = gw / (32 * hb);
        quad(
          'W:mosTick',
          [M0[0], yb - hb - 0.1, M0[1]],
          [M1[0], yb - hb - 0.1, M1[1]],
          [M1[0], yb - 0.1, M1[1]],
          [M0[0], yb - 0.1, M0[1]],
          [0, 0],
          [ut, 0],
          [ut, 1],
          [0, 1]
        );
        (W3.mosLog = W3.mosLog || []).push([
          +M0[0].toFixed(1),
          +M0[1].toFixed(1),
          +M1[0].toFixed(1),
          +M1[1].toFixed(1),
          +yb.toFixed(1),
          +gh.toFixed(1)
        ]);
      } else if (H > 7 && len > 7) {
        const fh = Math.min(10, H * 0.5, (len - 3) / 1.28),
          fw = fh * 1.28,
          a0 = (len - fw) / 2,
          yb = y0 + (H - fh) * (0.45 + 0.2 * h),
          A0 = fr(a0, 0.03 * wo),
          A1 = fr(a0 + fw, 0.03 * wo);
        quad(
          'W:fresco' + (((h * 60) | 0) % WALLART.MYTHS),
          [A0[0], yb, A0[1]],
          [A1[0], yb, A1[1]],
          [A1[0], yb + fh, A1[1]],
          [A0[0], yb + fh, A0[1]],
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        );
      }
      // the ghost of the neighbour's old pitched roof
      if (h < 0.55 && H > 5) {
        const g0 = fr(0.3, 0.02 * wo),
          g1 = fr(len - 0.3, 0.02 * wo),
          gm = fr(len / 2, 0.02 * wo),
          yr = y0 + Math.min(4, len * 0.22);
        tri3(bk('W:plasterG'), [g0[0], y0, g0[1]], [g1[0], y0, g1[1]], [gm[0], yr, gm[1]], Z2, Z2, Z2);
        tri3(bk('W:plasterG'), [g0[0], y0, g0[1]], [gm[0], yr, gm[1]], [g1[0], y0, g1[1]], Z2, Z2, Z2);
      }
      // brick flues at the ends, above the roof with their pots, and a downpipe
      for (const a of h > 0.3 ? [0.9, len - 0.9] : [len - 0.9]) {
        const [w0, w1] = wo > 0 ? [0, 0.6] : [-0.6, 0];
        box('brickP', fr, a - 0.4, a + 0.4, w0, w1, y0, y1 + 1.4, 'travRoof');
        const [c0, c1] = wo > 0 ? [0.15, 0.45] : [-0.45, -0.15];
        box('pot', fr, a - 0.15, a + 0.15, c0, c1, y1 + 1.4, y1 + 1.9, 'tile');
      }
      const ad = len * (0.25 + 0.5 * h),
        [d0, d1] = wo > 0 ? [0.05, 0.17] : [-0.17, -0.05];
      box('metal', fr, ad - 0.06, ad + 0.06, d0, d1, y0, y1, null);
    }
    PARTY.length = 0;
  };
  /* Courts and alleys of the inner lots (o.inner, from infill): the light relief on their fronts, downpipes, AC units and
     pots at the doors, washing strung across the alley and now and then a brick buttress arch thrown over it to the
     building opposite; on some stacked lots a ringhiera gallery (an iron-railed walkway on stone corbels) on every floor
     of the tier in place of the balconies. o.alley: the alley's width in front of the lot. */
  const innerOn = o => ROME && GROUND_OVR === null && o.inner;
  const innerGallery = (pt, u0, u1, yb, rem, FH, o, F0) => {
    if (!innerOn(o) || o.rome !== 'stack' || u1 - u0 < 6 || rem < 2) return false;
    if (hash2(u0 * 2.9 + F0[0] * 0.3, F0[1] * 0.7 + 1.1) > 0.35) return false;
    const st = rfStone(u0, false);
    for (let f = 1; f < rem; f++) {
      const y = yb + f * FH;
      box('marble', pt, u0 + 0.15, u1 - 0.15, -1.15, 0, y - 0.18, y, 'travRoof');
      wall('iron', pt(u0 + 0.15, -1.15), pt(u1 - 0.15, -1.15), y, y + 1.05, y);
      wall('iron', pt(u1 - 0.15, -1.15), pt(u0 + 0.15, -1.15), y, y + 1.05, y);
      for (let u = u0 + 0.5; u < u1 - 0.3; u += 2) rfPut(RF.stone, pt, u, 0, y - 0.62, 0.22, 0.44, 0.95, st);
    }
    return true;
  };
  const innerCourt = (pt, u0, u1, D, yF, yG, yBase, top, at, o, F0) => {
    if (!innerOn(o) || u1 - u0 < 4) return;
    const len = u1 - u0,
      h = hash2(u0 * 1.31 + F0[0] * 0.17, F0[1] * 0.43 + 2.9),
      seed = u0 * 1.9 + F0[1],
      A = o.alley || 5.5;
    // the light relief on the base floors and on a punched tier (the tier starts at yBase)
    if (yBase - yG > 2 && rfPunch(at.wall)) reliefPunched(pt, at.wall, u0, u1, 0, yG, yG, yBase, seed, null, true);
    if (o.rome === 'stack' && /^(brick|trav|ochre|terra)R$/.test(at.tier) && top - yBase > 3)
      reliefPunched(pt, at.tier, u0, u1, 0, yBase, yBase, top, seed + 3, null, true);
    box('metal', pt, u1 - 0.42, u1 - 0.3, -0.17, -0.05, yF, top, null); // a downpipe
    if (h < 0.6)
      rfPut(RO.ac, pt, u0 + len * (0.3 + 0.4 * h), -0.3, yG + 3.3 * (1 + (((h * 7) % 3) | 0)) + 0.4, 1, 1, 1, null);
    if (h > 0.5) rfPut(RO.pot, pt, u0 + len * 0.5 + 1.6, -0.45, yF, 0.9, 0.9, 0.9, null);
    // washing across the alley, a little above the arcade, never higher than the lower floors
    if (A < 7 && h < 0.55) {
      const uc = u0 + len * (0.25 + 0.5 * hash2(h, 3.3)),
        pr = (a, w) => pt(uc - w, a);
      for (let j = 0; j < (h < 0.2 ? 2 : 1); j++) {
        const y = yG + 0.8 + 3.3 * j;
        if (y + 2.1 < Math.min(top, yG + 9)) rfPut(RO.wash, pr, -A / 2, 0.6 * j, y, A, 1, 1, null);
      }
    }
    // a brick buttress arch over the alley at the lot's edge
    if (A < 7 && hash2(h * 5.1, 7.7) < 0.22 && top - yF > 11) {
      const yA = yG + 2,
        sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(A, 0);
      sh.lineTo(A, 2.6);
      sh.lineTo(0, 2.6);
      sh.lineTo(0, 0);
      const hp = new THREE.Path();
      hp.moveTo(0, 0);
      hp.lineTo(A, 0);
      hp.lineTo(A, 0.4);
      hp.absarc(A / 2, 0.4, A / 2, 0, Math.PI, false);
      hp.lineTo(0, 0);
      sh.holes.push(hp);
      extrudeV(sh, 0.9, (x, d) => pt(u0 + 0.1 + d, -x), 0, yA, 'brickP');
      box('marble', pt, u0 + 0.05, u0 + 1.05, -A, 0, yA + 2.6, yA + 2.75, 'travRoof');
      solid([pt(u0 + 0.1, 0), pt(u0 + 1.0, 0), pt(u0 + 1.0, -A), pt(u0 + 0.1, -A)], yA + 0.4 + A / 2 - 0.2, yA + 2.75);
    }
  };
