  /* ----- Rome: the paved squares (the Paving shade, item 73; option A of docs/zoning/round2/paving-options.png).
     Porphyry bands split each square into plots about 30 m across; each plot is paved in its own pattern, picked by
     hash2 of where it lies (nested squares, herringbone, a star round a roundel, a chequer, a fan of sampietrini,
     lozenges). The patterns are six textures painted once and mapped onto each plot, so a plot is a handful of
     triangles whatever its pattern. Drains run down the middle of the bands, three steps lead up from the street,
     a fountain stands where bands cross on the larger squares and stalls line some plots along the edge. No light.
     A square on sloping ground is cut into level plots (one level per plot), with a riser where neighbours differ.
     The helpers at the top (gClip, gFill, gUp) are shared with 79-academy-ground.js. ----- */
  const pavedSquares = true; // 92-street-life's scattered forum stalls give way to the stalls along these squares' edges
  // clip a polygon in (u, v) to the rectangle u0..u1, v0..v1 (Sutherland-Hodgman; the rectangle is convex, the polygon need not be)
  const gClip = (P, u0, u1, v0, v1) => {
    let out = P;
    for (const [ax, val, lo] of [
      [0, u0, true],
      [0, u1, false],
      [1, v0, true],
      [1, v1, false]
    ]) {
      if (out.length < 3) return [];
      const inp = out,
        ins = q => (lo ? q[ax] >= val : q[ax] <= val);
      out = [];
      for (let i = 0; i < inp.length; i++) {
        const p = inp[i],
          q = inp[(i + 1) % inp.length],
          pi = ins(p);
        if (pi) out.push(p);
        if (pi !== ins(q)) {
          const t = (val - p[ax]) / (q[ax] - p[ax]);
          out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
      }
    }
    const res = [];
    for (const q of out) {
      const l = res[res.length - 1];
      if (!l || Math.abs(l[0] - q[0]) + Math.abs(l[1] - q[1]) > 1e-3) res.push(q);
    }
    while (
      res.length > 2 &&
      Math.abs(res[0][0] - res[res.length - 1][0]) + Math.abs(res[0][1] - res[res.length - 1][1]) < 1e-3
    )
      res.pop();
    return res.length >= 3 && Math.abs(polyArea(res)) > 0.05 ? res : [];
  };
  // a triangle facing up whatever order its corners come in
  const gUp = (k, A, B, C, ta, tb, tc) => {
    if ((B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) < 0) {
      [B, C] = [C, B];
      [tb, tc] = [tc, tb];
    }
    tri3(k, A, B, C, ta, tb, tc);
  };
  // a level polygon (any shape, given in the (u, v) of frame F) at height y, facing up, with texture coordinates uvOf(q)
  const gFill = (key, P, y, F, uvOf) => {
    if (P.length < 3) return;
    const tris = THREE.ShapeUtils.triangulateShape(
        P.map(q => new THREE.Vector2(q[0], q[1])),
        []
      ),
      k = bk(key),
      W = P.map(q => {
        const p = F(q[0], q[1]);
        return [p[0], y, p[1]];
      }),
      T = P.map(uvOf || (() => Z2));
    for (const [a, b2, c] of tris) gUp(k, W[a], W[b2], W[c], T[a], T[b2], T[c]);
  };
  const gToUV = (cx, cy, ang) => {
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    return q => [(q[0] - cx) * ca + (q[1] - cy) * sa, -(q[0] - cx) * sa + (q[1] - cy) * ca];
  };
  // the outline moved in by d: mitred where that works, else traced from a distance field (any shape); field caches the field
  const gInset = (poly, pole, d, field) => {
    const p = insetOrShrink(poly, pole, d);
    if (p) return p;
    if (!field.f) field.f = polyField(poly);
    let best = null,
      ba = 0;
    for (const l of fieldLoops(field.f, d, 20)) {
      const a = Math.abs(polyArea(l));
      if (a > ba) {
        ba = a;
        best = l;
      }
    }
    return best && best.length >= 3 ? simplifyClosed(best, 0.3) : null;
  };
  // mark the zone cells under a polygon as laid out, so buildTrees plants no stray trees there
  const gFormal = poly => {
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const q of poly) {
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
      z0 = Math.min(z0, q[1]);
      z1 = Math.max(z1, q[1]);
    }
    for (let j = Math.max(0, (z0 / ZC) | 0); j <= Math.min(ZN - 1, (z1 / ZC) | 0); j++)
      for (let i = Math.max(0, (x0 / ZC) | 0); i <= Math.min(ZN - 1, (x1 / ZC) | 0); i++)
        if (pointInPoly((i + 0.5) * ZC, (j + 0.5) * ZC, poly)) W3.formal[j * ZN + i] = 1;
  };

  /* The six patterns, painted once per session. [key, metres a tile (0: fitted to the plot), canvas size, painter] */
  const PAVE = { cell: 30, band: 1.4, drain: 0.32, rise: 0.15, tread: 0.45 };
  const PAV_TRAV = '#d8ccb1',
    PAV_PORPH = '#7a2422',
    PAV_GREEN = '#3e5a47',
    PAV_GIALLO = '#cda55c',
    PAV_GREY = '#8e8c86';
  const pavJoints = (g, n, s, a) => {
    g.fillStyle = 'rgba(96,80,58,' + a + ')';
    for (let i = 0; i <= n; i++) {
      g.fillRect(((i * s) / n) | 0, 0, 2, s);
      g.fillRect(0, ((i * s) / n) | 0, s, 2);
    }
  };
  const PAV_PATTERNS = [
    // nested squares, fitted to the plot
    [
      'pavNest',
      0,
      1024,
      (g, s) => {
        g.fillStyle = PAV_TRAV;
        g.fillRect(0, 0, s, s);
        speckle(g, s, s, 9000, 0.08);
        pavJoints(g, 24, s, 0.28);
        for (const [f, c, w] of [
          [0.035, PAV_PORPH, 0.03],
          [0.11, PAV_GREY, 0.016],
          [0.18, PAV_PORPH, 0.02],
          [0.26, PAV_GREEN, 0.022],
          [0.33, PAV_PORPH, 0.018],
          [0.4, PAV_GIALLO, 0.05]
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w * s;
          g.strokeRect(f * s, f * s, (1 - 2 * f) * s, (1 - 2 * f) * s);
        }
        g.fillStyle = PAV_PORPH;
        g.beginPath();
        g.moveTo(s / 2, s * 0.44);
        g.lineTo(s * 0.56, s / 2);
        g.lineTo(s / 2, s * 0.56);
        g.lineTo(s * 0.44, s / 2);
        g.fill();
      }
    ],
    // herringbone of travertine pavers 0.3 by 0.15 m, 2.4 m a tile
    [
      'pavHerr',
      2.4,
      512,
      (g, s) => {
        g.fillStyle = '#6e5c44';
        g.fillRect(0, 0, s, s);
        const u = s / 16,
          tone = (x, y) => {
            const h = hash2(x * 7 + 3, y * 13 + 5);
            return 'rgb(' + [(206 + h * 22) | 0, (192 + h * 20) | 0, (162 + h * 18) | 0].join(',') + ')';
          };
        for (let k = -24; k < 24; k++)
          for (let m = -12; m < 12; m++) {
            const x = (((k + 2 * m) % 16) + 16) % 16,
              y = (((k - 2 * m) % 16) + 16) % 16;
            for (const ox of [-16, 0, 16])
              for (const oy of [-16, 0, 16]) {
                g.fillStyle = tone(x, y);
                g.fillRect((x + ox) * u + 1, (y + oy) * u + 1, 2 * u - 2, u - 2);
                g.fillStyle = tone(x + 31, y + 17);
                g.fillRect((x + ox) * u + 1, (y + 1 + oy) * u + 1, u - 2, 2 * u - 2);
              }
          }
        speckle(g, s, s, 4000, 0.07);
      }
    ],
    // a star round a porphyry roundel, fitted to the plot (kept round)
    [
      'pavStar',
      0,
      1024,
      (g, s) => {
        g.fillStyle = PAV_TRAV;
        g.fillRect(0, 0, s, s);
        speckle(g, s, s, 9000, 0.08);
        pavJoints(g, 24, s, 0.28);
        const c = s / 2,
          R = s * 0.46,
          n = 16;
        g.fillStyle = '#e3d8c0';
        g.beginPath();
        g.arc(c, c, R, 0, 7);
        g.fill();
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * 2 * Math.PI,
            a1 = ((i + 0.5) / n) * 2 * Math.PI,
            a2 = ((i + 1) / n) * 2 * Math.PI;
          g.fillStyle = i % 2 ? PAV_GIALLO : '#c9bda2';
          g.beginPath();
          g.moveTo(c + Math.cos(a0) * R * 0.16, c + Math.sin(a0) * R * 0.16);
          g.lineTo(c + Math.cos(a1) * R * 0.97, c + Math.sin(a1) * R * 0.97);
          g.lineTo(c + Math.cos(a2) * R * 0.16, c + Math.sin(a2) * R * 0.16);
          g.fill();
        }
        g.strokeStyle = 'rgba(96,80,58,.35)';
        g.lineWidth = 2;
        for (let r = 0.3; r < 1; r += 0.14) {
          g.beginPath();
          g.arc(c, c, R * r, 0, 7);
          g.stroke();
        }
        g.strokeStyle = PAV_PORPH;
        g.lineWidth = s * 0.018;
        g.beginPath();
        g.arc(c, c, R, 0, 7);
        g.stroke();
        for (const [r, col] of [
          [0.22, PAV_GREEN],
          [0.16, PAV_PORPH],
          [0.06, PAV_GIALLO]
        ]) {
          g.fillStyle = col;
          g.beginPath();
          g.arc(c, c, R * r, 0, 7);
          g.fill();
        }
      }
    ],
    // a chequer of travertine and grey marble, 0.6 m squares, 2.4 m a tile
    [
      'pavCheq',
      2.4,
      512,
      (g, s) => {
        const q = s / 4;
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++) {
            g.fillStyle = (i + j) % 2 ? PAV_GREY : PAV_TRAV;
            g.fillRect(i * q, j * q, q, q);
          }
        speckle(g, s, s, 5000, 0.1);
        pavJoints(g, 4, s, 0.4);
      }
    ],
    // a fan of dark sampietrini (coda di pavone), 2 m a tile
    [
      'pavFan',
      2.0,
      512,
      (g, s) => {
        g.fillStyle = '#4a4744';
        g.fillRect(0, 0, s, s);
        const R = s / 4;
        for (let row = -4; row <= 8; row++)
          for (let i = -2; i <= 4; i++) {
            const cx = i * 2 * R + (row % 2 ? R : 0),
              cy = row * R;
            for (let r = 2 * R, k = 0; r > 6; r -= 14, k++) {
              g.fillStyle = 'rgb(' + [88 + ((k * 13) % 22), 84 + ((k * 11) % 20), 78 + ((k * 7) % 18)].join(',') + ')';
              g.beginPath();
              g.arc(cx, cy, r, 0, Math.PI);
              g.fill();
              g.strokeStyle = 'rgba(30,28,26,.6)';
              g.lineWidth = 2;
              g.beginPath();
              g.arc(cx, cy, r, 0, Math.PI);
              g.stroke();
              const n = Math.max(3, Math.round((Math.PI * r) / 16));
              for (let j = 0; j <= n; j++) {
                const a = (j / n) * Math.PI + (k % 2) * (Math.PI / n / 2);
                g.beginPath();
                g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
                g.lineTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
                g.stroke();
              }
            }
          }
        speckle(g, s, s, 6000, 0.1);
      }
    ],
    // lozenges of travertine and giallo with porphyry squares at their points, 3 m a tile
    [
      'pavLoz',
      3.0,
      512,
      (g, s) => {
        g.fillStyle = PAV_TRAV;
        g.fillRect(0, 0, s, s);
        const w = s / 4,
          h = s / 8;
        for (let j = -1; j <= 9; j++)
          for (let i = -1; i <= 4; i++) {
            const cx = i * w + (j % 2 ? w / 2 : 0),
              cy = j * h;
            g.fillStyle = ((j % 4) + 4) % 4 < 2 ? '#e2d6bd' : PAV_GIALLO;
            g.beginPath();
            g.moveTo(cx, cy - h + 2);
            g.lineTo(cx + w / 2 - 2, cy);
            g.lineTo(cx, cy + h - 2);
            g.lineTo(cx - w / 2 + 2, cy);
            g.fill();
            g.fillStyle = PAV_PORPH;
            g.fillRect(cx + w / 2 - 7, cy - 7, 14, 14);
          }
        speckle(g, s, s, 5000, 0.08);
      }
    ]
  ];
  const paveMats = () => {
    const MW = W3.mats.wall;
    if (MW.pavBand) return;
    const L = THREE.MeshLambertMaterial,
      off = (mat, k) => {
        // drawn over the step slabs at the same height: pulled forward in depth instead of lifted
        mat.polygonOffset = true;
        mat.polygonOffsetFactor = -k;
        mat.polygonOffsetUnits = -k * 2;
        return mat;
      };
    for (const [key, T, size, paint] of PAV_PATTERNS) {
      const t = canvasTex(size, size, g => paint(g, size));
      if (!T) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      MW[key] = off(new L({ map: t }), 2);
    }
    MW.pavBand = off(
      new L({
        map: canvasTex(256, 256, g => {
          g.fillStyle = PAV_PORPH;
          g.fillRect(0, 0, 256, 256);
          speckle(g, 256, 256, 3000, 0.12);
          g.fillStyle = 'rgba(40,10,10,.5)';
          for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 2, 256);
        })
      }),
      1
    );
    MW.pavDrain = off(
      new L({
        map: canvasTex(64, 64, g => {
          g.fillStyle = '#2a221c';
          g.fillRect(0, 0, 64, 64);
          g.fillStyle = '#6a5236';
          for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 4, 64);
          g.fillRect(0, 0, 64, 5);
          g.fillRect(0, 59, 64, 5);
        })
      }),
      3
    );
  };

  // a round fountain: basin, a pedestal with a bowl, a bronze figure on top. Water is plain (no glow); the square stays dark.
  const paveFountain = (x, z, y) => {
    const f = frame(x, z, 0),
      C = (r, yy) => ring(f, 0, 0, r, 24, yy);
    loft([C(3.6, y - 0.2), C(3.6, y + 0.6), C(3.15, y + 0.6), C(3.15, y + 0.35)], 'marble', 'travRoof', y - 0.2, false);
    flat(
      'waterR',
      C(3.15, 0).map(q => [q[0], q[2]]),
      y + 0.4
    );
    solid(
      C(3.6, 0).map(q => [q[0], q[2]]),
      y - 0.2,
      y + 0.6
    );
    loft([C(0.7, y + 0.35), C(0.5, y + 1.6), C(1.5, y + 1.9), C(1.6, y + 2.15)], 'marble', 'travRoof', y + 0.35, false);
    flat(
      'waterR',
      C(1.45, 0).map(q => [q[0], q[2]]),
      y + 2.05
    );
    loft([C(0.45, y + 2.0), C(0.35, y + 3.2), C(0.6, y + 3.4)], 'marble', 'travRoof', y + 2.0, true);
    statue(f, 0, 0, y + 3.4, 0.9, 'bronzeP');
  };
  // a row of n market stalls along u in frame f (counters face -v), on ground y: counter, awning on bronze posts
  const paveStalls = (f, n, y) => {
    placesStalls(f, n, y); // customers at the counters (crowd-places.js)
    const awn = ['awnR', 'awnB', 'awnG', 'awnY', 'awnW'];
    for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * 3.4,
        h = hash2(...f(u, 0).map(c => c * 3)),
        c = awn[((h * 5) | 0) % 5];
      box('ochreR', f, u - 1.4, u + 1.4, -0.6, 0.6, y, y + 1.0, 'travRoof');
      box(awn[(k + 2) % 5], f, u - 1.3, u + 1.3, -0.5, 0.5, y + 1.0, y + 1.25, awn[(k + 3) % 5]);
      solid([f(u - 1.4, -0.6), f(u + 1.4, -0.6), f(u + 1.4, 0.6), f(u - 1.4, 0.6)], y - 0.5, y + 1.25);
      for (const [a, b2] of [
        [-1.45, -0.8],
        [1.45, -0.8],
        [-1.45, 0.9],
        [1.45, 0.9]
      ])
        box('bronzeP', f, u + a - 0.05, u + a + 0.05, b2 - 0.05, b2 + 0.05, y, y + (b2 > 0 ? 2.5 : 2.2), 'bronzeR');
      quad(
        'W:' + c,
        P3(f(u - 1.6, -1.4), y + 2.0),
        P3(f(u + 1.6, -1.4), y + 2.0),
        P3(f(u + 1.6, 1.0), y + 2.6),
        P3(f(u - 1.6, 1.0), y + 2.6),
        Z2,
        Z2,
        Z2,
        Z2
      );
    }
  };

  const pavedSquare = (b, pole) => {
    if (pole.r < 5 || Math.abs(polyArea(b.outer)) < 250) return;
    // a metro stair comes up in it: the square's raised steps would cap the stairwell, so it stays plain ground
    // (05-bound-keep.js; the M1 Forum stair after the merge of 19 Dec 2026)
    if (metroOverBlock(b.outer, true)) return;
    // the steps: the outline, then one tread (0.45 m) in, then two; the bands and plots start 1.4 m in
    const field = { f: null },
      S1 = gInset(b.outer, pole, PAVE.tread, field),
      S2 = S1 && gInset(b.outer, pole, 2 * PAVE.tread, field),
      body = S2 && gInset(b.outer, pole, 1.4, field);
    if (!body) {
      if (W3.paveLog) W3.paveLog.push(['no inset', Math.round(Math.abs(polyArea(b.outer)))]);
      return;
    }
    paveMats();
    const ang = longestEdgeAngle(b.outer),
      F = frame(pole.x, pole.y, ang),
      toUV = gToUV(pole.x, pole.y, ang),
      inner = gInset(b.outer, pole, 1.4 + PAVE.band, field) || body,
      R = [b.outer, S1, S2, body, inner].map(p => p.map(toUV));
    let U0 = Infinity,
      U1 = -Infinity,
      V0 = Infinity,
      V1 = -Infinity;
    for (const q of R[0]) {
      U0 = Math.min(U0, q[0]);
      U1 = Math.max(U1, q[0]);
      V0 = Math.min(V0, q[1]);
      V1 = Math.max(V1, q[1]);
    }
    // landmarks standing in or against the square, and holes in the block: plots under them are left out, and the
    // plots are made half the size so that less is lost round them
    const blockers = b.holes.map(h => h.map(toUV));
    for (const sh of markShapes.values())
      if (sh && sh.length > 2) {
        const su = sh.map(toUV);
        if (
          su.some(q => q[0] > U0 - 5 && q[0] < U1 + 5 && q[1] > V0 - 5 && q[1] < V1 + 5) ||
          R[0].some(q => pointInPoly(q[0], q[1], su) || distToPoly(q[0], q[1], su) < 5)
        )
          blockers.push(su);
      }
    // plots about 30 m across; where some are lost (to a landmark, a hole in the block or the shore) the square is cut
    // again into plots half the size, so that less is lost round them
    let cell = PAVE.cell,
      nU,
      nV,
      cells;
    const cu = i => (i <= 0 ? -1e5 : i >= nU ? 1e5 : U0 + ((U1 - U0) * i) / nU),
      cv = j => (j <= 0 ? -1e5 : j >= nV ? 1e5 : V0 + ((V1 - V0) * j) / nV);
    for (let pass = 0; pass < 2; pass++) {
      nU = Math.max(1, Math.round((U1 - U0) / cell));
      nV = Math.max(1, Math.round((V1 - V0) / cell));
      cells = [];
      let lost = 0;
      for (let i = 0; i < nU; i++)
        for (let j = 0; j < nV; j++) {
          const r = [cu(i), cu(i + 1), cv(j), cv(j + 1)],
            c0 = gClip(R[0], ...r);
          if (!c0.length) continue;
          let a0 = Infinity,
            a1 = -Infinity,
            b0 = Infinity,
            b1 = -Infinity;
          for (const q of c0) {
            a0 = Math.min(a0, q[0]);
            a1 = Math.max(a1, q[0]);
            b0 = Math.min(b0, q[1]);
            b1 = Math.max(b1, q[1]);
          }
          // the ground under the plot, and how much of it a landmark or a hole in the block covers; not on the shore
          let gmax = -Infinity,
            gmin = Infinity,
            nS = 0,
            nB = 0;
          const near = blockers.filter(h =>
              h.some(q => q[0] > a0 - 40 && q[0] < a1 + 40 && q[1] > b0 - 40 && q[1] < b1 + 40)
            ),
            probe = (q, count) => {
              const p = F(q[0], q[1]),
                h = hAt(p[0], p[1]);
              gmax = Math.max(gmax, h);
              gmin = Math.min(gmin, h);
              if (!count) return;
              nS++;
              if (near.some(sh => pointInPoly(q[0], q[1], sh) || distToPoly(q[0], q[1], sh) < 2)) nB++;
            };
          c0.forEach(q => probe(q, false));
          for (let v = b0 + 1.25; v < b1; v += 2.5)
            for (let u = a0 + 1.25; u < a1; u += 2.5) if (pointInPoly(u, v, c0)) probe([u, v], true);
          if (gmin < SHORE + 0.6 || nB > nS * 0.08) {
            lost++;
            continue;
          }
          cells.push({ i, j, r, c0, gmax, gmin, bb: [a0, a1, b0, b1] });
        }
      if (!lost || pass || (U1 - U0) * (V1 - V0) > 40000) break;
      cell = PAVE.cell / 2;
    }
    if (!cells.length) return;
    gFormal(b.outer);
    // one level for the whole square where the ground allows it, otherwise one level per plot
    let lo = Infinity,
      hi = -Infinity;
    for (const c of cells) {
      lo = Math.min(lo, c.gmax);
      hi = Math.max(hi, c.gmax);
    }
    for (const c of cells)
      c.y = hi - lo <= 0.6 ? hi + 3 * PAVE.rise : Math.ceil((c.gmax + 3 * PAVE.rise) / PAVE.rise - 1e-6) * PAVE.rise;
    const at = new Map(cells.map(c => [c.i * 4096 + c.j, c])),
      cellAt = (i, j) => at.get(i * 4096 + j);
    // the pattern of each plot: from hash2 of where it lies, never the same as the plot to its left or below
    const NP = PAV_PATTERNS.length;
    for (const c of cells) {
      const m = F((c.bb[0] + c.bb[1]) / 2, (c.bb[2] + c.bb[3]) / 2);
      let p = Math.floor(hash2(m[0] * 0.37 + 17, m[1] * 0.53 + 29) * NP) % NP;
      const L = cellAt(c.i - 1, c.j),
        D = cellAt(c.i, c.j - 1);
      for (let n = 0; n < NP && ((L && L.pat === p) || (D && D.pat === p)); n++) p = (p + 1) % NP;
      c.pat = p;
    }
    const onRect = (p, q, r) =>
      [0, 1].some(ax =>
        [r[ax * 2], r[ax * 2 + 1]].some(val => Math.abs(p[ax] - val) < 1e-4 && Math.abs(q[ax] - val) < 1e-4)
      );
    const W = q => F(q[0], q[1]);
    for (const c of cells) {
      const { r, y } = c,
        yTread = [y - 2 * PAVE.rise, y - PAVE.rise, y];
      // the steps: three level slabs one on another, a riser of block stone along the outline at each
      for (let k = 0; k < 3; k++) {
        const ck = k ? gClip(R[k], ...r) : c.c0;
        if (!ck.length) continue;
        gFill('R:travRoof', ck, yTread[k], F);
        solid(ck.map(W), c.gmin - 1, yTread[k]);
        for (let e = 0; e < ck.length; e++) {
          const p = ck[e],
            q = ck[(e + 1) % ck.length];
          if (onRect(p, q, r)) continue;
          const P = W(p),
            Q = W(q),
            yb = k ? yTread[k - 1] : Math.min(hAt(P[0], P[1]), hAt(Q[0], Q[1])) - 0.3;
          wall('blockStone', P, Q, yb, yTread[k], yb);
          wall('blockStone', Q, P, yb, yTread[k], yb);
        }
      }
      // a riser where the neighbouring plot is lower (squares on sloping ground)
      for (const [di, dj, side] of [
        [-1, 0, 0],
        [1, 0, 1],
        [0, -1, 2],
        [0, 1, 3]
      ]) {
        const n = cellAt(c.i + di, c.j + dj);
        if (!n || n.y >= y - 0.01) continue;
        for (let e = 0; e < c.c0.length; e++) {
          const p = c.c0[e],
            q = c.c0[(e + 1) % c.c0.length],
            ax = side < 2 ? 0 : 1,
            val = r[side];
          if (Math.abs(p[ax] - val) > 1e-4 || Math.abs(q[ax] - val) > 1e-4) continue;
          const P = W(p),
            Q = W(q);
          wall('blockStone', P, Q, n.y - 2 * PAVE.rise, y, n.y);
          wall('blockStone', Q, P, n.y - 2 * PAVE.rise, y, n.y);
        }
      }
      // the porphyry band under the whole plot, the patterned plot on it
      const band = gClip(R[3], ...r);
      gFill('W:pavBand', band, y, F, q => [q[0] / 4, q[1] / 4]);
      const hb = PAVE.band / 2,
        pr = [
          c.i ? r[0] + hb : r[0],
          c.i < nU - 1 ? r[1] - hb : r[1],
          c.j ? r[2] + hb : r[2],
          c.j < nV - 1 ? r[3] - hb : r[3]
        ],
        plot = gClip(R[4], ...pr);
      if (plot.length) {
        let a0 = Infinity,
          a1 = -Infinity,
          b0 = Infinity,
          b1 = -Infinity;
        for (const q of plot) {
          a0 = Math.min(a0, q[0]);
          a1 = Math.max(a1, q[0]);
          b0 = Math.min(b0, q[1]);
          b1 = Math.max(b1, q[1]);
        }
        const [key, T] = PAV_PATTERNS[c.pat],
          um = (a0 + a1) / 2,
          vm = (b0 + b1) / 2,
          S = Math.max(a1 - a0, b1 - b0, 1);
        const uvOf =
          T > 0
            ? q => [q[0] / T, q[1] / T]
            : key === 'pavStar'
              ? q => [(q[0] - um) / S + 0.5, (q[1] - vm) / S + 0.5]
              : q => [(q[0] - a0) / Math.max(1, a1 - a0), (q[1] - b0) / Math.max(1, b1 - b0)];
        gFill('W:' + key, plot, y, F, uvOf);
        c.plot = plot;
        c.pbb = [a0, a1, b0, b1];
      }
      // drains down the middle of the bands: each plot draws its own half
      const dw = PAVE.drain / 2;
      for (const [cond, rr] of [
        [c.i > 0, [r[0], r[0] + dw, r[2], r[3]]],
        [c.i < nU - 1, [r[1] - dw, r[1], r[2], r[3]]],
        [c.j > 0, [r[0], r[1], r[2], r[2] + dw]],
        [c.j < nV - 1, [r[0], r[1], r[3] - dw, r[3]]]
      ]) {
        if (!cond) continue;
        gFill('W:pavDrain', gClip(R[3], ...rr), y, F, q => [q[0] * 2.5, q[1] * 2.5]);
      }
    }
    const free = (x, z, y) => !solidAt(x, z, s => s.y1 > y + 0.3);
    // a fountain where bands cross on the larger squares: the crossing nearest the middle, and now and then another
    const area = Math.abs(polyArea(b.outer)),
      fount = [];
    if (area >= 2500)
      for (let i = 1; i < nU; i++)
        for (let j = 1; j < nV; j++) {
          const four = [cellAt(i - 1, j - 1), cellAt(i, j - 1), cellAt(i - 1, j), cellAt(i, j)];
          if (four.some(c => !c || !c.plot)) continue;
          const ys = four.map(c => c.y);
          if (Math.max(...ys) - Math.min(...ys) > 0.31) continue;
          const u = cu(i),
            v = cv(j);
          if (distToPoly(u, v, R[4]) < 5 || !pointInPoly(u, v, R[4])) continue;
          fount.push({ u, v, y: Math.max(...ys), d: Math.hypot(u, v), h: hash2(i * 17 + 3, j * 29 + 7) });
        }
    fount.sort((p, q) => p.d - q.d);
    const placed = [];
    fount.forEach((f, k) => {
      if (k && (f.h > 0.3 || placed.some(o => Math.hypot(o.u - f.u, o.v - f.v) < 100))) return;
      const p = W([f.u, f.v]);
      if (!free(p[0], p[1], f.y)) return;
      placed.push(f);
      paveFountain(p[0], p[1], f.y);
    });
    // stalls along the edge: some plots on the square's edge get a row of stalls just inside their outer side, facing in
    let stallRows = 0;
    for (const c of cells) {
      if (!c.plot) continue;
      const sides = [];
      if (c.i === 0) sides.push(0);
      if (c.i === nU - 1) sides.push(1);
      if (c.j === 0) sides.push(2);
      if (c.j === nV - 1) sides.push(3);
      if (!sides.length) continue;
      const m = W([(c.pbb[0] + c.pbb[1]) / 2, (c.pbb[2] + c.pbb[3]) / 2]);
      if (hash2(m[0] * 0.21 + 5, m[1] * 0.19 + 11) > (stallRows ? 0.35 : 0.6)) continue;
      const side = sides[Math.floor(hash2(m[1] * 0.3, m[0] * 0.3) * sides.length) % sides.length],
        [a0, a1, b0, b1] = c.pbb,
        alongU = side >= 2,
        len = (alongU ? a1 - a0 : b1 - b0) - 6,
        n = Math.min(6, Math.floor(len / 3.4));
      if (n < 2) continue;
      // the row's middle 2.6 m in from the plot's outer side; local u along the row, local v toward the square
      const off = 2.6,
        mid =
          side === 0
            ? [a0 + off, (b0 + b1) / 2]
            : side === 1
              ? [a1 - off, (b0 + b1) / 2]
              : side === 2
                ? [(a0 + a1) / 2, b0 + off]
                : [(a0 + a1) / 2, b1 - off],
        rot = [Math.PI / 2, -Math.PI / 2, Math.PI, 0][side],
        cw = W(mid),
        f = frame(cw[0], cw[1], ang + rot);
      const toP = toUV;
      let ok = true;
      for (const q of [f(-n * 1.7 - 0.3, -1.6), f(n * 1.7 + 0.3, -1.6), f(-n * 1.7 - 0.3, 1.2), f(n * 1.7 + 0.3, 1.2)])
        if (!pointInPoly(...toP(q), c.plot) || !free(q[0], q[1], c.y)) ok = false;
      if (!ok) continue;
      paveStalls(f, n, c.y);
      stallRows++;
    }
    // the crowd's lanes down the bands, rings at the fountains (crowd-places.js)
    placesSquare({ F, toUV, cu, cv, nU, nV, cellAt, outer: b.outer, placed, rise: PAVE.rise, tread: PAVE.tread });
    if (W3.paveLog)
      W3.paveLog.push([Math.round(area), cells.length, nU, nV, placed.length, stallRows, +(hi - lo).toFixed(2)]);
  };
