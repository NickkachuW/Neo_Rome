  /* ================= the state's eyes (zoning item 66) =================
     Large still emperors of light, eagle standards on poles, the census hall. Nothing moves, blinks, sweeps or scans.
     - emperorOfLight(mk): placed by hand (MARKS_R 'emperor', with a height setting): a giant figure of warm solid light
       (the augustus body of statues.js in the still 'holoE' look) on a travertine and porphyry plinth with a bronze
       inscription, four bronze lamps on the steps. emperorDims (04-world/state-mats.js) gives its proportions.
     - censusHall(mk): placed by hand (MARKS_R 'census'): a stern hall on a podium, a colonnade between two closed
       pavilions, behind it the registry wall of small lit niches (the state counting its people), bronze doors, the
       frieze, the state eagle over the entrance and on the attic. Closed.
     - eagleStandard(x, y, ang, yG): a tall bronze pole with a gilded eagle, wings spread, a crimson SPQR vexillum on a
       crossbar and a small lamp; it faces the map direction ang. Stood by themselves in pairs along the avenues and the
       via triumphalis (one pair every EAGLE_SPACING m, facing each other across the road), and at gates through
       eagleAtGate (state-mats.js), which the gate's own code calls.
     All the pieces go into the shared material buckets, so they add triangles but almost no draw calls. */
  stateMats(W3.mats);
  // the counts: a large city's tiles (blocks only) keep the ones the rest of the city built
  const STE = REST || !W3.eagleLog ? { street: 0, gate: 0, arch: 0, calm: 0, emperor: 0, census: 0 } : W3.eagleLog;
  W3.eagleLog = STE;
  const EAGLE_SPACING = 75; // m along an avenue between pairs (five avenue trees); the via triumphalis: 78 (six bays)
  const PI2 = Math.PI / 2;
  const sqr = (pt, u0, u1, v0, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
  // a stone or bronze box that you also bump into
  const sbox = (key, pt, u0, u1, v0, v1, y0, y1, rk) => {
    box(key, pt, u0, u1, v0, v1, y0, y1, rk === undefined ? 'travRoof' : rk);
    solid(sqr(pt, u0, u1, v0, v1), y0, y1);
  };
  // a two-sided triangle (thin gilded sheet)
  const tri2 = (key, a, b, c) => {
    const k = bk(key);
    tri3(k, a, b, c, Z2, Z2, Z2);
    tri3(k, a, c, b, Z2, Z2, Z2);
  };

  /* the gilded eagle of the standards and the hall, wings spread and raised, facing -v; s = 1 is about 1.1 m tall
     and 2 m across the wings, standing on a short thunderbolt */
  const WING = [
    [0.1, 0.3],
    [0.1, 0.62],
    [0.35, 0.86],
    [0.62, 1.02],
    [0.94, 1.14],
    [0.88, 0.94],
    [0.8, 0.74],
    [0.68, 0.78],
    [0.6, 0.58],
    [0.48, 0.62],
    [0.38, 0.44],
    [0.24, 0.42]
  ];
  const aquila = (pt, u, v, y, s) => {
    const B = (u0, u1, v0, v1, y0, y1) =>
      box('goldR', pt, u + u0 * s, u + u1 * s, v + v0 * s, v + v1 * s, y + y0 * s, y + y1 * s, 'glazedGold');
    B(-0.32, 0.32, -0.05, 0.05, 0, 0.07); // the thunderbolt it stands on
    for (const d of [-1, 1]) B(d * 0.1 - 0.03, d * 0.1 + 0.03, -0.06, 0.02, 0.06, 0.2); // legs
    B(-0.13, 0.13, -0.18, 0.2, 0.18, 0.64); // body
    B(-0.1, 0.1, -0.26, -0.12, 0.32, 0.62); // breast
    B(-0.08, 0.08, -0.3, -0.12, 0.64, 0.82); // head
    B(-0.035, 0.035, -0.38, -0.3, 0.68, 0.77); // beak
    B(-0.12, 0.12, 0.18, 0.36, 0.08, 0.22); // tail
    // the wings: two flat feathered sheets, the tips swept a little forward
    for (const d of [-1, 1]) {
      const P = q => P3(pt(u + d * q[0] * s, v - 0.14 * q[0] * s), y + q[1] * s),
        c = P([0.42, 0.68]);
      for (let i = 0; i < WING.length; i++) tri2('W:goldR', c, P(WING[i]), P(WING[(i + 1) % WING.length]));
    }
  };

  // a small bronze lamp: a stand, a bowl, a warm flame and its glow (night)
  const stateLamp = (pt, u, v, y, h) => {
    box('bronzeP', pt, u - 0.07, u + 0.07, v - 0.07, v + 0.07, y, y + h, null);
    box('bronzeP', pt, u - 0.3, u + 0.3, v - 0.3, v + 0.3, y + h, y + h + 0.22, 'bronzeR');
    box('sdFlame', pt, u - 0.13, u + 0.13, v - 0.13, v + 0.13, y + h + 0.22, y + h + 0.5, null);
    sdGlow(pt, u, v, y + h + 0.4, 1.5);
  };

  /* the calm shades (Villas, Academy: no light clutter, light rule 0/0/0): their standards have no lamp and a banner
     that does not glow. calmAt looks at the painted shade round (x, y), a few metres out (a standard stands on the
     pavement, where nothing is painted), and is true when most of what is painted there is calm. */
  const CALM = [ZT.HOUSES, ZT.ACADEMY];
  const calmAt = (x, y) => {
    let c = 0,
      o = 0;
    for (const r of [0, 5, 10])
      for (let k = 0; k < (r ? 8 : 1); k++) {
        const a = (k / 8) * 2 * Math.PI,
          px = x + Math.cos(a) * r,
          py = y + Math.sin(a) * r;
        if (px < 0 || py < 0 || px >= WORLD || py >= WORLD) continue;
        const z = S.zone[Math.min(ZN - 1, (py / ZC) | 0) * ZN + Math.min(ZN - 1, (px / ZC) | 0)];
        if (!z) continue;
        if (CALM.includes(zoneType(z))) c++;
        else o++;
      }
    return c > 0 && c >= o;
  };

  /* ----- the eagle standard: about 8.2 m to the eagle's wingtips; calm: no lamp, a banner without glow (by default
     from the shade round it) ----- */
  const eagleStandard = (x, y, ang, yG, calm) => {
    if (calm === undefined || calm === null) calm = calmAt(x, y);
    const f = frame(x, y, ang + PI2),
      g = yG !== undefined && yG !== null ? yG : Math.max(hAt(x, y), SHORE);
    box('marble', f, -0.55, 0.55, -0.55, 0.55, g - 0.3, g + 0.12, 'travRoof');
    box('porphyry', f, -0.3, 0.3, -0.3, 0.3, g + 0.12, g + 0.75, 'travRoof');
    solid(sqr(f, -0.55, 0.55, -0.55, 0.55), g - 0.3, g + 2);
    box('bronzeP', f, -0.07, 0.07, -0.07, 0.07, g + 0.75, g + 7.0, null);
    for (const yy of [0.75, 2.3, 6.3]) box('goldR', f, -0.1, 0.1, -0.1, 0.1, g + yy, g + yy + 0.12, null);
    // the crossbar with gilded finials, and the vexillum hanging from it in front of the pole, seen from both sides
    box('bronzeP', f, -0.72, 0.72, -0.15, -0.07, g + 6.05, g + 6.15, null);
    for (const u of [-0.76, 0.76]) box('goldR', f, u - 0.05, u + 0.05, -0.16, -0.06, g + 6.0, g + 6.2, null);
    const bn = calm ? 'bannerD' : 'banner';
    decal(bn, f, -0.6, 0.6, -0.17, g + 2.45, g + 6.05);
    decal(bn, f, -0.6, 0.6, -0.16, g + 2.45, g + 6.05, 1);
    // the eagle on a small gilded block
    box('goldR', f, -0.14, 0.14, -0.14, 0.14, g + 7.0, g + 7.12, 'glazedGold');
    aquila(f, 0, 0, g + 7.12, 0.8);
    if (calm) {
      STE.calm++;
      return;
    }
    // the lamp: a bracket out to one side under the banner, a small lantern with a warm flame
    box('bronzeP', f, 0.07, 0.62, -0.03, 0.03, g + 2.28, g + 2.34, null);
    box('bronzeP', f, 0.5, 0.7, -0.1, 0.1, g + 1.82, g + 1.88, null);
    box('bronzeP', f, 0.5, 0.7, -0.1, 0.1, g + 2.16, g + 2.24, 'bronzeR');
    box('sdFlame', f, 0.54, 0.66, -0.06, 0.06, g + 1.88, g + 2.16, null);
    sdGlow(f, 0.6, 0, g + 2.0, 0.9);
  };

  /* ----- the emperor of light ----- */
  const emperorOfLight = (mk, g) => {
    const D = emperorDims(mk.n),
      { hp, s, w } = D,
      pt = frame(mk.x, mk.y, mk.a + PI2),
      yb = g - 0.8,
      yD = g + 1.9,
      yC = g + hp - 1.4;
    // three travertine steps, a moulded base, the porphyry die with bronze bands, a cornice and the top slab
    [3.4, 2.5, 1.6].forEach((d, k) => sbox('marble', pt, -w - d, w + d, -w - d, w + d, yb, g + 0.35 * (k + 1)));
    sbox('marble', pt, -w - 0.7, w + 0.7, -w - 0.7, w + 0.7, g + 1.05, yD);
    sbox('porphyry', pt, -w, w, -w, w, yD, yC);
    for (const yy of [yD + 0.15, yC - 0.45])
      box('bronzeP', pt, -w - 0.06, w + 0.06, -w - 0.06, w + 0.06, yy, yy + 0.18, null);
    sbox('marble', pt, -w - 0.8, w + 0.8, -w - 0.8, w + 0.8, yC, yC + 0.9);
    sbox('marble', pt, -w - 0.4, w + 0.4, -w - 0.4, w + 0.4, yC + 0.9, g + hp);
    // the bronze inscription on the front and the back of the die
    const ym = (yD + yC) / 2,
      ih = Math.min(0.25 * w, (yC - yD) * 0.4);
    for (const v of [-w - 0.03, w + 0.03])
      decal('stEmpInscr', pt, -0.8 * w, 0.8 * w, v, ym - ih / 2, ym + ih / 2, v < 0 ? -1 : 1);
    // four bronze lamps at the corners of the lowest step
    for (const su of [-1, 1]) for (const sv of [-1, 1]) stateLamp(pt, su * (w + 2.95), sv * (w + 2.95), g + 0.35, 1.5);
    // the figure, still and warm, facing the front
    statue(pt, 0, 0, g + hp, s, 'holoE', { kind: 'augustus' });
    STE.emperor++;
  };

  /* ----- the census hall: 60 by 26 m on a 2.4 m podium, the front toward -v ----- */
  const censusHall = (mk, g) => {
    const pt = frame(mk.x, mk.y, mk.a + PI2),
      L = 30,
      Vf = -12,
      Vb = 14,
      yb = g - 1,
      yP = g + 2.4,
      yC = yP + 11,
      yT = yC + 3.2,
      yA = yT + 3.4,
      Vw = -6.8, // the registry wall, at the back of the portico
      Vc = -10.2; // the column row
    // the podium: base moulding, block, cornice
    sbox('templeStone', pt, -L, L, Vf, Vb, yb, yP);
    box('marble', pt, -L - 0.4, L + 0.4, Vf - 0.4, Vb + 0.4, yb, g + 0.5, 'travRoof');
    box('marble', pt, -L - 0.3, L + 0.3, Vf - 0.3, Vb + 0.3, yP - 0.45, yP, 'travRoof');
    // the steps up to the portico, with a cheek wall and a lamp on each side
    const NS = 8,
      run = 0.7;
    for (let j = 0; j < NS; j++)
      sbox('marble', pt, -21, 21, Vf - 0.3 - (NS - j) * run, Vf, yb, g + ((j + 1) * (yP - g)) / NS);
    for (const su of [-1, 1]) {
      sbox('marble', pt, su * 21 - 0.7, su * 21 + 0.7, Vf - 0.3 - NS * run, Vf, yb, yP - 0.2);
      stateLamp(pt, su * 21, Vf - 0.3 - NS * run + 0.8, yP - 0.2, 1.4);
    }
    // the main block and the two closed pavilions that hold the portico between them
    sbox('templeStone', pt, -L + 0.5, L - 0.5, Vw, Vb - 0.5, yP, yA);
    for (const su of [-1, 1]) {
      const u0 = su < 0 ? -L + 0.5 : 22.4,
        u1 = su < 0 ? -22.4 : L - 0.5,
        um = (u0 + u1) / 2;
      sbox('templeStone', pt, u0, u1, -11.5, Vw, yP, yA);
      // marble pilasters at the corners, and a bronze tabula with the letters of the state
      for (const u of [u0, u1 - 0.8]) box('marble', pt, u, u + 0.8, -11.75, -11.5, yP, yT - 0.8, null);
      box('bronzeP', pt, um - 2.0, um + 2.0, -11.62, -11.5, yP + 3, yP + 9.4, null);
      box('goldR', pt, um - 2.15, um + 2.15, -11.66, -11.5, yP + 9.4, yP + 9.6, null);
      box('goldR', pt, um - 2.15, um + 2.15, -11.66, -11.5, yP + 2.8, yP + 3.0, null);
      decal('in5', pt, um - 1.7, um + 1.7, -11.64, yP + 7.6, yP + 8.9);
      decal('in0', pt, um - 1.8, um + 1.8, -11.64, yP + 6.4, yP + 7.1);
    }
    // the colonnade: twelve columns, the entablature with the frieze, the cornice the full width, the attic
    for (let k = 0; k < 12; k++) column(pt, -21 + (42 * k) / 11, Vc, yP, yC, 0.62);
    box('marble', pt, -22.4, 22.4, -11.0, Vw, yC, yC + 1.0, null);
    box('marble', pt, -22.4, 22.4, -11.0, Vw, yC + 1.0, yT - 0.8, null);
    decal('stFrieze', pt, -20, 20, -11.03, yC + 1.1, yT - 0.9);
    box('marble', pt, -L + 0.2, L - 0.2, -11.9, Vw, yT - 0.8, yT, 'travRoof');
    {
      // the portico ceiling, seen from below
      const k = bk('R:travRoof'),
        a = P3(pt(-22.4, -11.0), yC),
        b = P3(pt(22.4, -11.0), yC),
        c = P3(pt(22.4, Vw), yC),
        d = P3(pt(-22.4, Vw), yC);
      for (const [p, q, r] of [
        [a, b, c],
        [a, c, d]
      ]) {
        tri3(k, p, q, r, Z2, Z2, Z2);
        tri3(k, p, r, q, Z2, Z2, Z2);
      }
    }
    box('templeStone', pt, -22.4, 22.4, -11.0, Vw, yT, yA, 'travRoof');
    box('marble', pt, -L + 0.2, L - 0.2, -11.8, Vb - 0.2, yA, yA + 0.5, 'travRoof');
    box('marble', pt, -L + 0.5, L - 0.5, Vw, Vb - 0.5, yP, yP + 0.5, null);
    solid(sqr(pt, -L + 0.5, L - 0.5, -11.5, Vb - 0.5), yP, yA + 0.5);
    // the registry wall: rows of small lit niches between marble mullions and bands (each niche 1.0 by 0.8 m),
    // left and right of the bronze doors and over them, round the state eagle above the doors
    const y0 = yP + 0.8,
      nr = Math.floor((yC - 0.6 - y0) / 0.8),
      y1 = y0 + nr * 0.8,
      yDoor = y0 + 12 * 0.8 > yP + 10.2 ? y0 + Math.ceil((yP + 10.2 - y0) / 0.8) * 0.8 : y0 + 12 * 0.8,
      kw = bk('W:stCensus');
    let nN = 0;
    const region = (u0, u1, ya, yz) => {
      if (yz - ya < 0.79) return;
      const A = P3(pt(u1, Vw - 0.02), ya),
        Bq = P3(pt(u0, Vw - 0.02), ya),
        C = P3(pt(u0, Vw - 0.02), yz),
        Dq = P3(pt(u1, Vw - 0.02), yz),
        uv = (u, yy) => [u / 4, (yy - y0) / 3.2];
      // facing -v: from +u to -u along the bottom (see wall())
      tri3(kw, A, Bq, C, uv(-u1, ya), uv(-u0, ya), uv(-u0, yz));
      tri3(kw, A, C, Dq, uv(-u1, ya), uv(-u0, yz), uv(-u1, yz));
      for (let u = u0; u <= u1 + 0.01; u += 1) box('marble', pt, u - 0.08, u + 0.08, Vw - 0.32, Vw, ya, yz, null);
      for (let yy = ya; yy <= yz + 0.01; yy += 0.8)
        box('marble', pt, u0 - 0.08, u1 + 0.08, Vw - 0.32, Vw, yy - 0.07, yy + 0.07, 'travRoof');
      // a heavier frame round the block
      box('marble', pt, u0 - 0.3, u1 + 0.3, Vw - 0.45, Vw, yz + 0.07, yz + 0.4, 'travRoof');
      box('marble', pt, u0 - 0.3, u1 + 0.3, Vw - 0.45, Vw, ya - 0.4, ya - 0.07, 'travRoof');
      nN += Math.round((u1 - u0) * Math.round((yz - ya) / 0.8));
    };
    region(-22, -4, y0, y1);
    region(4, 22, y0, y1);
    region(-4, 4, yDoor, y1);
    W3.censusNiches = nN;
    bronzeDoor(pt, -2.4, 2.4, Vw - 0.05, yP, 7.6, -1);
    // the state eagle over the doors, and a larger one on the attic over the entrance
    box('marble', pt, -1.2, 1.2, Vw - 0.6, Vw, yP + 8.5, yP + 8.75, 'travRoof');
    aquila(pt, 0, Vw - 0.35, yP + 8.75, 1.2);
    sbox('marble', pt, -2.2, 2.2, -11.0, -8.6, yA + 0.5, yA + 1.7);
    aquila(pt, 0, -9.8, yA + 1.7, 3.0);
    STE.census++;
  };

  // the placed ones (99-hand-landmarks hands them here)
  const stateMark = mk => {
    const g = Math.max(hAt(mk.x, mk.y), SHORE);
    if (mk.t === 'emperor') emperorOfLight(mk, g);
    else censusHall(mk, g);
  };

  // gates: what was queued before this build, and from here on at once (99-hand-landmarks stops it after the flush)
  W3.eagleNow = (x, y, ang, yG, kind) => {
    eagleStandard(x, y, ang, yG);
    if (kind === 'arch') STE.arch++;
    else STE.gate++;
  };
  if (REST) for (const e of GATE_EAGLES.splice(0)) W3.eagleNow(...e);

  /* ----- eagle standards along the avenues and the via triumphalis: a pair facing each other across the road ----- */
  if (ROME && REST && W3.profiles) {
    const car = q =>
      M.carA[Math.min(ZN - 1, Math.max(0, (q[1] / ZC) | 0)) * ZN + Math.min(ZN - 1, Math.max(0, (q[0] / ZC) | 0))] > 30;
    const nearMark = q => {
      for (const [m, sh] of markShapes)
        if (
          Math.hypot(q[0] - m.x, q[1] - m.y) < (MARKS[m.t] || MARKS.gate).r + 12 &&
          (pointInPoly(q[0], q[1], sh) || distToPoly(q[0], q[1], sh) < 6)
        )
          return true;
      return false;
    };
    const nearStation = q => S.stations.some(st => Math.hypot(q[0] - st.x, q[1] - st.y) < 30);
    for (const o of W3.profiles) {
      const p = o.p,
        pr = o.pr,
        sm = pr.sm;
      if ((p.kind !== 'avenue' && p.kind !== 'triumph') || p.level !== 'ground') continue;
      const K = KINDS[p.kind],
        // between the avenue trees (every 15 m from 8 m), between the via triumphalis' columns and statues (13 m from 8 m)
        sp = p.kind === 'avenue' ? EAGLE_SPACING : 78,
        s0 = p.kind === 'avenue' ? 15.5 : 14.5;
      let i = 0;
      for (let s = s0; s < sm.len - 10; s += sp) {
        while (i < sm.n - 1 && sm.s[i + 1] <= s) i++;
        // keep clear of crossings: no junction within about 10 m
        let jn = false;
        for (let j = Math.max(0, i - 5); j <= Math.min(sm.n - 1, i + 5); j++) if (pr.e[j] > 0.3) jn = true;
        if (jn) continue;
        // along the road: the tangent is (ny, -nx) (as in 91-level-roads-processional)
        const x = sm.x[i] + (s - sm.s[i]) * sm.ny[i],
          z = sm.y[i] - (s - sm.s[i]) * sm.nx[i];
        // a pair matches: calm (no lamp, no glow) when either side of the road is a calm shade
        const side = sg => [x + sm.nx[i] * sg * (K.road / 2 + 1.2), z + sm.ny[i] * sg * (K.road / 2 + 1.2)],
          calm = calmAt(...side(-1)) || calmAt(...side(1));
        for (const sg of [-1, 1]) {
          const off = sg * (K.road / 2 + 1.2), // on the pavement, clear of the carriageway's 2 m cells
            q = [x + sm.nx[i] * off, z + sm.ny[i] * off];
          if (q[0] < 0 || q[1] < 0 || q[0] > WORLD || q[1] > WORLD) continue;
          if (car(q) || nearMark(q) || nearStation(q) || kerbBayAt(q[0], q[1], 2.5) || keptOff(q[0], q[1])) continue;
          // facing the road: toward the other side
          eagleStandard(q[0], q[1], Math.atan2(-sm.ny[i] * sg, -sm.nx[i] * sg), pr.d[i] + 0.1, calm);
          STE.street++;
        }
      }
    }
  }
