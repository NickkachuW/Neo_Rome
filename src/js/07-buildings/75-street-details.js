  /* ================= street details: the crossroads shrine (zoning item 40) and the household niche (item 67) =================
     Both are small: a glow you pass, not a building you stop for. Their figures are the game's solid-light statues at a
     tiny scale (the coarse 'lo' bodies, statues.js), their light a lamp and a soft glow on the wall behind it at night
     (SD.glow, drawn instanced by streetFlush at the end of buildBuildings). No screen, no lettering, no neon. */
  streetMats(W3.mats);
  const SD = { glow: [], shrines: [], n: { shrine: 0, shrineHand: 0, niche: 0, gateNiche: 0, hall: 0 } };
  W3.sdLog = SD.n;
  W3.sdShrines = SD.shrines;
  // a soft round glow of radius r on a wall at (u, v), facing -v
  const sdGlow = (pt, u, v, y, r) => {
    const c = pt(u, v),
      b = pt(u, v - 1);
    SD.glow.push([c[0], y, c[1], Math.atan2(b[0] - c[0], b[1] - c[1]), r]);
  };
  // an upright panel at depth v: a rectangle from y0 to ys, then a half circle on it (an arched opening)
  const archPanel = (key, pt, u0, u1, v, y0, ys) => {
    const r = (u1 - u0) / 2,
      uc = (u0 + u1) / 2,
      k = bk('W:' + key),
      P = (u, y) => P3(pt(u, v), y);
    quad('W:' + key, P(u0, y0), P(u1, y0), P(u1, ys), P(u0, ys), Z2, Z2, Z2, Z2);
    for (let i = 0; i < 8; i++) {
      const a0 = (Math.PI * i) / 8,
        a1 = (Math.PI * (i + 1)) / 8;
      tri3(
        k,
        P(uc, ys),
        P(uc + Math.cos(a0) * r, ys + Math.sin(a0) * r),
        P(uc + Math.cos(a1) * r, ys + Math.sin(a1) * r),
        Z2,
        Z2,
        Z2
      );
    }
  };

  /* The crossroads shrine, about 3.1 m tall: a brick pier with a painted panel (two serpents coming to an altar), a
     marble altar before it with fruit, a cup and a lamp, and on the pier a small temple front (two columns and a
     pediment) holding three small figures of solid light. (x, y): the middle of its back; ang: the way its front faces. */
  const crossShrine = (x, y, ang, g) => {
    const pt = frame(x, y, ang + Math.PI / 2),
      B = (key, u0, u1, v0, v1, y0, y1, rk) => box(key, pt, u0, u1, v0, v1, g + y0, g + y1, rk || null);
    B('marble', -0.75, 0.75, -1.15, 0, -0.6, 0.15, 'travRoof'); // the step it stands on
    B('bathBrick', -0.68, 0.68, -0.38, 0, 0.15, 2.0);
    // the altar: a moulded foot and top, a garland across its front, the offerings and the lamp on it
    B('marble', -0.48, 0.48, -1.0, -0.38, 0.15, 0.27, 'travRoof');
    B('marble', -0.42, 0.42, -0.95, -0.38, 0.27, 1.0);
    B('marble', -0.5, 0.5, -1.03, -0.38, 1.0, 1.1, 'travRoof');
    const sw = [];
    for (let i = 0; i <= 6; i++) {
      const u = -0.32 + (0.64 * i) / 6;
      sw.push([u, 0.86 - 0.17 * Math.sin((Math.PI * i) / 6)]);
    }
    for (let i = 0; i < 6; i++) {
      const [ua, ya] = sw[i],
        [ub, yb] = sw[i + 1],
        A = pt(ua, -0.958),
        C = pt(ub, -0.958);
      quad(
        'W:hedge',
        P3(A, g + ya - 0.035),
        P3(C, g + yb - 0.035),
        P3(C, g + yb + 0.035),
        P3(A, g + ya + 0.035),
        Z2,
        Z2,
        Z2,
        Z2
      );
    }
    B('sdFruit', -0.32, -0.22, -0.8, -0.7, 1.1, 1.19);
    B('sdFruit', -0.19, -0.11, -0.66, -0.58, 1.1, 1.17);
    B('goldR', 0.2, 0.28, -0.66, -0.58, 1.1, 1.23);
    B('bronzeP', -0.05, 0.11, -0.84, -0.76, 1.1, 1.15);
    B('sdFlame', 0.08, 0.11, -0.82, -0.78, 1.15, 1.24);
    // the painted panel on the pier, over the altar
    const A0 = pt(-0.56, -0.385),
      A1 = pt(0.56, -0.385);
    quad(
      'W:sdPanel',
      P3(A0, g + 1.12),
      P3(A1, g + 1.12),
      P3(A1, g + 1.92),
      P3(A0, g + 1.92),
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    );
    // the temple front: a ledge, a dark back, side walls, two columns, the entablature and a pediment
    B('marble', -0.72, 0.72, -0.62, 0.02, 2.0, 2.1, 'travRoof');
    B('marble', -0.6, 0.6, -0.12, 0.0, 2.1, 2.75);
    quad(
      'W:loggiaDark',
      P3(pt(-0.5, -0.125), g + 2.1),
      P3(pt(0.5, -0.125), g + 2.1),
      P3(pt(0.5, -0.125), g + 2.75),
      P3(pt(-0.5, -0.125), g + 2.75),
      Z2,
      Z2,
      Z2,
      Z2
    );
    for (const s of [-1, 1]) {
      B('marble', s * 0.52, s * 0.6, -0.5, -0.12, 2.1, 2.75);
      column(pt, s * 0.43, -0.5, g + 2.1, g + 2.75, 0.05);
    }
    B('marble', -0.64, 0.64, -0.62, 0.02, 2.75, 2.87, 'travRoof');
    const yP = g + 2.87,
      hp = 0.26,
      out = dirOf(pt, 0, -1);
    for (const v of [-0.62, 0.02])
      oquad('W:marble', P3(pt(-0.64, v), yP), P3(pt(0.64, v), yP), P3(pt(0, v), yP + hp), null, out);
    for (const s of [-1, 1])
      oquad(
        'R:tile',
        P3(pt(s * 0.7, -0.67), yP - 0.02),
        P3(pt(0, -0.67), yP + hp + 0.03),
        P3(pt(0, 0.07), yP + hp + 0.03),
        P3(pt(s * 0.7, 0.07), yP - 0.02),
        [0, 1, 0]
      );
    B('goldR', -0.05, 0.05, -0.64, -0.6, 2.93, 3.03); // a gilt disc in the pediment
    // the figures of light: two at the sides, a taller one in the middle
    statue(pt, -0.25, -0.36, g + 2.1, 0.13, 'holoC', { lo: true, kind: 'neptune' });
    statue(pt, 0, -0.33, g + 2.1, 0.15, 'holoC', { lo: true, kind: 'augustus' });
    statue(pt, 0.25, -0.36, g + 2.1, 0.13, 'holoC', { lo: true, kind: 'neptune' });
    sdGlow(pt, 0.05, -0.4, g + 1.4, 1.7);
    sdGlow(pt, 0, -0.14, g + 2.42, 0.9);
    solid([pt(-0.75, -1.15), pt(0.75, -1.15), pt(0.75, 0), pt(-0.75, 0)], g - 0.6, g + 3.1);
    SD.shrines.push([x, y, ang, g]);
  };
  const shrineFree = (x, y, pad) => {
    if (SD.shrines.some(s => Math.hypot(s[0] - x, s[1] - y) < 45)) return false;
    for (const m of S.marks) if (Math.hypot(x - m.x, y - m.y) < (MARKS[m.t] || MARKS.gate).r + pad) return false;
    return true;
  };
  /* Shrines that appear by themselves: in Stepped and Stacked insulae, about one block in seven puts one at one of its
     corners (where two streets meet), either on the corner building's front just beside the corner (on the corner pier),
     or free-standing on the corner itself, its front to the crossroads. None within 45 m of another or near a landmark. */
  const SHRINE_SHARE = 0.19;
  const autoShrine = b => {
    if (!ROME || GROUND_OVR !== null) return;
    const s = cleanCorners(b.outer, 3.5),
      n = s.length;
    if (n < 3) return;
    const pole = polePoint(b.outer, b.holes),
      h = hash2(pole.x * 0.37 + 5.1, pole.y * 0.53 + 2.7);
    if (h > SHRINE_SHARE) return;
    const sg = polyArea(s) > 0 ? 1 : -1,
      nrm = (p, q) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return [((q[1] - p[1]) / l) * sg, (-(q[0] - p[0]) / l) * sg, l];
      },
      cands = [];
    for (let i = 0; i < n; i++) {
      const P = s[(i + n - 1) % n],
        C = s[i],
        Q = s[(i + 1) % n],
        n0 = nrm(P, C),
        n1 = nrm(C, Q),
        turn = Math.acos(clamp(n0[0] * n1[0] + n0[1] * n1[1], -1, 1)),
        convex = (n0[0] * n1[1] - n0[1] * n1[0]) * -sg < 0;
      if (n0[2] < 7 || n1[2] < 7 || turn < 0.9 || turn > 2.1 || !convex) continue;
      cands.push([P, C, Q, n0, n1]);
    }
    if (!cands.length) return;
    const k = Math.min(cands.length - 1, Math.floor(hash2(h * 31.7, pole.x * 0.11) * cands.length)),
      [P, C, Q, n0, n1] = cands[k],
      way = hash2(C[0] * 0.9, C[1] * 1.7);
    let x, y, ang;
    if (way < 0.6) {
      // on the front of the corner building, 1.1 m from the corner, clear of the arcade's pilasters
      const [E, nn] = way < 0.3 ? [Q, n1] : [P, n0],
        l = Math.hypot(E[0] - C[0], E[1] - C[1]);
      x = C[0] + ((E[0] - C[0]) / l) * 1.1 + nn[0] * 0.47;
      y = C[1] + ((E[1] - C[1]) / l) * 1.1 + nn[1] * 0.47;
      ang = Math.atan2(nn[1], nn[0]);
    } else {
      // free-standing on the corner, turned to the crossroads
      const bx = n0[0] + n1[0],
        by = n0[1] + n1[1],
        bl = Math.hypot(bx, by);
      x = C[0] + (bx / bl) * 1.0;
      y = C[1] + (by / bl) * 1.0;
      ang = Math.atan2(by, bx);
    }
    if (!shrineFree(x, y, 8)) return;
    // not in a carriageway: on alleys the corner and the step before the shrine stood in the road (street check, 20 Dec 2026)
    for (const d of [0, 0.6, 1.25]) if (inRoadStrip(x + Math.cos(ang) * d, y + Math.sin(ang) * d)) return;
    crossShrine(x, y, ang, Math.max(hAt(x, y), SHORE));
    SD.n.shrine++;
  };

  /* The household niche: a small arched recess with a shelf, a lamp and two tiny figures of light, beside a street
     door. sc 1 is the insula's (about 0.6 by 0.9 m, its shelf at 1.3 m), smaller in a villa's gate pier. vBack: the
     wall it is set on; vFront: its face (toward -v); y: the floor at the door. */
  const doorNiche = (pt, uc, vBack, vFront, y, sc) => {
    const B = (key, u0, u1, v0, v1, y0, y1, rk) =>
      box(key, pt, uc + u0 * sc, uc + u1 * sc, v0, v1, y + y0 * sc, y + y1 * sc, rk || null);
    B('marble', -0.3, 0.3, vFront, vBack, 0, 0.86, 'travRoof');
    B('marble', -0.34, 0.34, vFront - 0.04 * sc, vBack, 0.86, 0.92, 'travRoof');
    archPanel('loggiaDark', pt, uc - 0.19 * sc, uc + 0.19 * sc, vFront - 0.005, y + 0.12 * sc, y + 0.52 * sc);
    B('marble', -0.25, 0.25, vFront - 0.13 * sc, vFront, 0.1, 0.15, 'travRoof'); // the shelf
    B('bronzeP', -0.03, 0.05, vFront - 0.1 * sc, vFront - 0.05 * sc, 0.15, 0.185);
    B('sdFlame', 0.035, 0.055, vFront - 0.085 * sc, vFront - 0.065 * sc, 0.185, 0.235);
    for (const s of [-1, 1])
      statue(pt, uc + s * 0.115 * sc, vFront - 0.07 * sc, y + 0.15 * sc, 0.075 * sc, 'holoC', {
        lo: true,
        kind: 'neptune'
      });
    sdGlow(pt, uc, vFront - 0.012, y + 0.32 * sc, 0.95 * sc);
  };
  const NICHE_SHARE = 0.25;
  /* beside the door of a lot in the Stepped and Stacked insulae (30-rome-lot): the door stands in the middle arch of
     nA; the niche goes on the pier beside it, about one door in four */
  const lotNiche = (pt, u0, len, nA, y) => {
    if (nA < 2) return;
    const c = pt(u0 + len / 2, 0),
      h = hash2(c[0] * 0.71 + 3.3, c[1] * 1.13 + 7.9);
    if (h > NICHE_SHARE) return;
    const bw = len / nA,
      id = nA % 2 ? (nA - 1) / 2 : nA / 2,
      cand = [];
    if (id >= 1) cand.push(u0 + id * bw);
    if (id + 1 <= nA - 1) cand.push(u0 + (id + 1) * bw);
    if (!cand.length) return;
    const un = cand[h < NICHE_SHARE / 2 ? 0 : cand.length - 1];
    // it stands 0.5 m out from the pier: none where that is in a carriageway (alleys and walkways, street check 20 Dec 2026)
    if (inRoadStrip(...pt(un, -0.55)) || narrowFront(...pt(un, -0.55))) return;
    doorNiche(pt, un, 0, -0.5, y + 1.15, 1);
    SD.n.niche++;
  };
  // in the gate pier of a villa (32-villa, the walled garden court), smaller: about one gate in two
  const gateNiche = (pt, um, yF) => {
    const c = pt(um, 0),
      h = hash2(c[0] * 1.31 + 0.7, c[1] * 0.67 + 4.1);
    if (h > 0.5) return;
    doorNiche(pt, um + (h < 0.25 ? -1.74 : 1.74), -0.1, -0.16, yF + 1.0, 0.55);
    SD.n.gateNiche++;
  };
  // a crossroads shrine or a stable hall placed by hand (99-hand-landmarks)
  const streetMark = mk => {
    if (mk.t === 'shrine') {
      // the mark stands on the building corner it snapped to; the shrine 1 m out from it, its front to the junction
      const x = mk.x + Math.cos(mk.a) * 1.0,
        y = mk.y + Math.sin(mk.a) * 1.0;
      crossShrine(x, y, mk.a, Math.max(hAt(x, y), SHORE));
      SD.n.shrineHand++;
    } else automataHall(mk.x, mk.y, mk.a, Math.max(hAt(mk.x, mk.y), SHORE), {});
  };
  // the glows, in one instanced mesh
  const streetFlush = () => {
    if (!SD.glow.length) return;
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), W3.mats.sdGlow, SD.glow.length),
      mx = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0);
    SD.glow.forEach((e, i) => {
      q.setFromAxisAngle(up, e[3]);
      mx.compose(new THREE.Vector3(e[0], e[1], e[2]), q, new THREE.Vector3(e[4] * 2, e[4] * 2, 1));
      im.setMatrixAt(i, mx);
    });
    im.renderOrder = 5;
    im.frustumCulled = false;
    city.add(im);
    SD.glow.length = 0;
  };
