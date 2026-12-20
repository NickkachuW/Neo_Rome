function buildBuildings(city, blocks) {
  /* A large city is built in pieces (see tiles.js): the blocks of one tile with what grows from them, or the rest
     (stations, excavated and level roads, street life, stoas, the landmarks), once. A small city is built whole. */
  const PART = W3.buildPart || 'all',
    REST = PART !== 'blocks',
    markOk = W3.markOk || (() => true);
  if (REST) {
    // set afresh here, before the landmarks plant theirs (60-landmarks.js) and the dead ends theirs (82-dead-ends.js)
    W3.clearings = []; // [x, z, r]: no forest tree is planted here (buildTrees)
    W3.restTrees = []; // trees planted by this pass, drawn by the tile they stand in (buildTrees)
  }
  // outside a block nothing decays (the window lights by floor, 00-core/districts.js); romeBlock sets each block's
  NG.d = 0;
  NG.y0 = null;
  NG.seed = 0;
  const markShapes = new Map();
  for (const m of S.marks) markShapes.set(m, markShape(m));
  W3.rbr = [];
  W3.ranch = [];
  W3.mkLamps = { lamps: [], cords: [] }; // the Market quarter's lanterns and their cords, drawn once the blocks are built (64-market.js)
  // what the market's lantern cords keep clear of: blade signs ([A, B, y0, y1], the plate seen from above) and pipes ([A, B, r])
  W3.mkAvoid = { boxes: [], pipes: [] };
  const avoidBlade = (A, B, y0, y1) => W3.mkAvoid.boxes.push([A, B, y0, y1]);
  const ROME = isRome();
  const B = {},
    BAY = W3.mats.bay,
    Z2 = [0, 0],
    // a window wall's bucket also carries ngA, the floor states' attribute (04-world/neglect-light.js)
    NGFH = {},
    ngFh = key => {
      if (key in NGFH) return NGFH[key];
      const mt = key[0] === 'W' && W3.mats.wall[key.slice(2)];
      return (NGFH[key] = (mt && mt.userData.ngFh) || 0);
    },
    bk = key => B[key] || (B[key] = { pos: [], nor: [], uv: [], ng: ngFh(key) ? [] : null }),
    NGV = [0, 0, 0];
  const pick = (arr, r) => arr[Math.min(arr.length - 1, (r * arr.length) | 0)];
  const lerp2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const tri3 = (k, a, b, c, ua, ub, uc) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    nx /= l;
    ny /= l;
    nz /= l;
    k.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    k.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    k.uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    if (k.ng) k.ng.push(NGV[0], NGV[1], NGV[2], NGV[0], NGV[1], NGV[2], NGV[0], NGV[1], NGV[2]);
  };
  const quad = (key, a, b, c, d, ua, ub, uc, ud) => {
    const k = bk(key);
    if (k.ng) {
      /* the floor number of the piece's v = 0 (its texture rows are floors, v in metres from yRef): counted from the
         building's floor (NG.y0) or else the ground under the piece */
      const fh = NGFH[key],
        yRef = a[1] - ua[1],
        g = NG.y0 !== null ? NG.y0 : hAt((a[0] + c[0]) / 2, (a[2] + c[2]) / 2);
      NGV[0] = Math.round((yRef - g) / fh);
      NGV[1] = NG.d;
      NGV[2] = NG.seed;
    }
    tri3(k, a, b, c, ua, ub, uc);
    tri3(k, a, c, d, ua, uc, ud);
  };
  // after vertices were pushed straight into a bucket: its floor states are those of the building, counted from 0
  const ngFill = k => {
    if (k.ng) while (k.ng.length < k.pos.length) k.ng.push(0, NG.d, NG.seed);
  };
  const ARC_KEYS = new Set(['arcR1', 'arcR2', 'arcR3', 'arcR1O', 'arcR2O', 'arcR3O']);
  // a vertical wall between two map points; window bays are fitted to its length
  // inside: a point inside the building the wall belongs to; the wall is then turned to face away from it, so that
  // pictures and lettering on side walls read the right way round from outside
  const wall = (key, p, q, yb, yt, yRef, inside) => {
    if (inside && (p[1] - q[1]) * (inside[0] - p[0]) + (q[0] - p[0]) * (inside[1] - p[1]) > 0) [p, q] = [q, p];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (yt - yb < 0.05 || len < 0.05) return;
    if (key.startsWith('myth')) return frescoWall(+key.slice(4), p, q, yb, yt, yRef, len);
    if (key.startsWith('party') && WALLART.FIT.includes(+key.slice(5)))
      return fitWall(+key.slice(5), p, q, yb, yt, yRef, len);
    // the tiled side and ad walls: square tiles sized so that a whole number fits the wall's width (20 m, or less on a
    // narrow wall, never under 8 m), so posters and lettering are not cut at the corners
    const sk = /^party\d$/.test(key) ? 20 / Math.max(8, len / Math.max(1, Math.round(len / 20))) : 1;
    const bay = BAY[key] || 0,
      u1 = bay ? Math.max(1, Math.round(len / bay)) * bay : len * sk;
    // the painted shop arches get a stone frame built out from the wall (35-facade-relief), wherever they are drawn
    const aKey = key.replace(/_[SB]\d?$/, ''); // a shut or walled-up arch keeps its stone frame (neglect-mats.js)
    if (ARC_KEYS.has(aKey)) arcFrame(aKey, p, q, len, Math.round(u1 / bay), yb, yt, yRef);
    quad(
      'W:' + key,
      [p[0], yb, p[1]],
      [q[0], yb, q[1]],
      [q[0], yt, q[1]],
      [p[0], yt, p[1]],
      [0, (yb - yRef) * sk],
      [u1, (yb - yRef) * sk],
      [u1, (yt - yRef) * sk],
      [0, (yt - yRef) * sk]
    );
  };
  /* a myth wall: the scenes are placed by the wall's own size, never cut at a corner. Low walls get one fitted fresco (two or three
     side by side on long walls), taller walls stacked registers with marble bands between, the tallest blank walls one giant neon mural. */
  const MYNEON = ['neonC', 'neonG', 'neonT', 'neonP'];
  // a piece of the wall p..q from s0 to s1 along it, y0 to y1 high: tiled in metres, or one picture fitted to it
  const wallPart = (p, q, yRef, len) => (key, s0, s1, y0, y1, fit) => {
    if (s1 - s0 < 0.02 || y1 - y0 < 0.02) return;
    const A = lerp2(p, q, s0 / len),
      C = lerp2(p, q, s1 / len);
    quad(
      'W:' + key,
      [A[0], y0, A[1]],
      [C[0], y0, C[1]],
      [C[0], y1, C[1]],
      [A[0], y1, A[1]],
      fit ? [0, 0] : [s0, y0 - yRef],
      fit ? [1, 0] : [s1, y0 - yRef],
      fit ? [1, 1] : [s1, y1 - yRef],
      fit ? [0, 1] : [s0, y1 - yRef]
    );
  };
  // fill [S0,S1] x [Y0,Y1] with the ground key, leaving panels at the columns x rows, each panel drawn with key(i, j)
  const wallGrid = part => (fill, S0, S1, Y0, Y1, cols, rows, key) => {
    let s = S0;
    for (const [a, b] of cols) {
      part(fill, s, a, Y0, Y1);
      s = b;
    }
    part(fill, s, S1, Y0, Y1);
    cols.forEach(([a, b], i) => {
      let y = Y0;
      rows.forEach(([c, d], j) => {
        part(fill, a, b, y, c);
        part(key(i, j), a, b, c, d, true);
        y = d;
      });
      part(fill, a, b, y, Y1);
    });
  };
  /* a wall with the big painted adverts and murals (S4 S5 S6 A2 A3): each picture fitted whole, as large as the wall allows
     up to 18 m, hung from the top where it shows above lower neighbours; two side by side or up to three stacked on big walls,
     each a different one; old plaster around them */
  const fitWall = (k, p, q, yb, yt, yRef, len) => {
    const part = wallPart(p, q, yRef, len),
      grid = wallGrid(part),
      FIT = calmWalls() ? WALLART.FIT.filter(i => !AD_WALLS.includes(i)) : WALLART.FIT, // calm shades: no adverts
      top = yt - 0.6,
      base = Math.max(yb, yRef) + 0.6,
      Hv = top - base,
      side = Math.min(Hv, len - 1.2, 18);
    if (side < 3) {
      part('plasterP', 0, len, yb, yt);
      return;
    }
    const nc = len - 1.2 > 2 * side + 2 ? 2 : 1,
      nr = Math.max(1, Math.min(3, Math.floor((Hv + 1.5) / (side + 1.5)))),
      gap = (len - nc * side) / (nc + 1),
      cols = [],
      rows = [];
    for (let i = 0; i < nc; i++) cols.push([gap + i * (side + gap), gap + i * (side + gap) + side]);
    for (let j = nr - 1; j >= 0; j--) rows.push([top - side - j * (side + 1.5), top - j * (side + 1.5)]);
    const i0 = Math.max(0, FIT.indexOf(k));
    grid('plasterP', 0, len, yb, yt, cols, rows, (i, j) => 'party' + FIT[(i0 + i + 2 * (nr - 1 - j)) % FIT.length]);
  };
  const frescoWall = (k, p, q, yb, yt, yRef, len) => {
    const part = wallPart(p, q, yRef, len),
      grid = wallGrid(part);
    const hs = hash2(p[0] * 0.37 + q[1] * 0.11, p[1] * 0.23 + q[0] * 0.07),
      base = Math.max(yb, yRef) + 1.2,
      top = yt - 0.8,
      Hv = top - base;
    if (Hv < 3.2 || len < 4.5) {
      part('frescoPl', 0, len, yb, yt);
      return;
    }
    const yk = Math.floor(Math.max(0, yb) / 6.5),
      myth = (i, j) => (k + i * 5 + j * 7 + yk) % WALLART.MYTHS; // stacked tiers of one block change scene
    if (Hv > 32 && len > 14 && hs < 0.55) {
      // the giant mural on a dark ground, ringed in neon
      const S0 = 1.2,
        S1 = len - 1.2,
        Y0 = base + 1.5,
        Y1 = top - 0.6,
        b = 0.3,
        nk = MYNEON[k % MYNEON.length];
      part('frescoPl', 0, len, yb, Y0);
      part('frescoPl', 0, len, Y1, yt);
      part('frescoPl', 0, S0, Y0, Y1);
      part('frescoPl', S1, len, Y0, Y1);
      part(nk, S0, S1, Y0, Y0 + b);
      part(nk, S0, S1, Y1 - b, Y1);
      part(nk, S0, S0 + b, Y0 + b, Y1 - b);
      part(nk, S1 - b, S1, Y0 + b, Y1 - b);
      const s0 = S0 + b,
        s1 = S1 - b,
        y0 = Y0 + b,
        y1 = Y1 - b,
        W = s1 - s0,
        H = y1 - y0,
        side = Math.min(W * 0.94, H * 0.94),
        n = Math.max(1, Math.min(3, Math.floor(H / (side * 1.1)))),
        sd = Math.min(side, (H / n) * 0.92);
      const rows = [];
      for (let j = 0; j < n; j++) {
        const c = y0 + (H * (j + 0.5)) / n - sd / 2;
        rows.push([c, c + sd]);
      }
      grid('muralDk', s0, s1, y0, y1, [[s0 + (W - sd) / 2, s0 + (W + sd) / 2]], rows, (i, j) => 'mural' + myth(0, j));
      return;
    }
    const AR = 1.28,
      n = Hv > 13 ? Math.max(2, Math.round(Hv / 11)) : 1,
      slot = Hv / n;
    const h = Math.min(n > 1 ? slot - 1.8 : Hv - 0.4, (len - 2) / AR, 11),
      w = h * AR;
    if (h < 2.4) {
      part('frescoPl', 0, len, yb, yt);
      return;
    }
    const nc = Math.max(1, Math.min(3, Math.floor((len - 1) / (w + 3)))),
      gap = (len - nc * w) / (nc + 1),
      cols = [];
    for (let i = 0; i < nc; i++) {
      const a = gap + i * (w + gap);
      cols.push([a, a + w]);
    }
    const rows = [];
    for (let j = 0; j < n; j++) {
      const c = base + slot * (j + 0.5) - h / 2;
      rows.push([c, c + h]);
    }
    if (n === 1) {
      grid('frescoPl', 0, len, yb, yt, cols, rows, (i, j) => 'fresco' + myth(i, j));
      return;
    }
    // registers: each its own stripe, a marble band at every boundary between them
    let y = yb;
    for (let j = 0; j < n; j++) {
      const yTop = j === n - 1 ? yt : base + slot * (j + 1) - 0.25;
      grid('frescoPl', 0, len, y, yTop, cols, [rows[j]], i => 'fresco' + myth(i, j));
      if (j < n - 1) {
        part('marble', 0, len, yTop, yTop + 0.5);
        y = yTop + 0.5;
      }
    }
  };
  /* The pavement of the level street a front stands on (levelRoad), or -Infinity where there is none. A street on a
     slope is level across its width, at the height of the ground under its middle, so on its downhill side the ground
     at the building line lies lower than the pavement: a lot that took its floor from that ground had its doors and
     shop fronts buried by up to 2 m. Such a lot takes its floor from the pavement instead. */
  const streetY = (x, z) => {
    if (GROUND_OVR !== null || !W3.levelGrid) return -Infinity;
    const l = W3.levelGrid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
    let y = -Infinity,
      bd = Infinity;
    if (l)
      for (const o of l) {
        const d2 = (o.x - x) ** 2 + (o.z - z) ** 2;
        if (d2 < (o.r + 0.8) ** 2 && d2 < bd) {
          bd = d2;
          y = o.y + 0.07;
        }
      }
    return y;
  };
  /* The floor of a house whose front is at (x, z): the pavement where its level street was dug into the bank beside it
     (digAt, trains-movers.js: the shops open on the street and the back rooms lie in the hill), else the ground or the
     level street in front, whichever is higher. */
  const floorAt = (x, z) => {
    const d = GROUND_OVR === null ? digAt(x, z) : null;
    return d !== null ? Math.max(SHORE, d + 0.07) : Math.max(hAt(x, z), SHORE, streetY(x, z));
  };
  /* House fronts on the hill stairs (stair walk, 18 Dec 2026; Nicolas: step the house fronts up with the stairs). A lot
     took its floor from the street at the middle of its front, so on a 25 to 45 % flight its uphill doors and shop
     fronts were buried by up to 2 m. stairFrontAt(pt, u0, u1): where the front from u0 to u1 (pt a lot frame, v into
     the lot) faces a flight (stairBayAt in 01-map/hill-stairs.js), { top, low, uLow }: the highest and lowest step
     in front of it and where the lowest is; else null. The lot then stands on its top step, and the base under its
     front (stone, the stairs' own riser stone) grows downhill along the treads. stairRunW(P, a, e): the widest a lot
     may be along that stretch of a street front so its base stays under about 2.4 m (6.5 to 8 m), or Infinity
     off the stairs. stairCellar(pt, yF): where that base is taller than 2.4 m, a cellar door at the lowest step. */
  let stairFront = null;
  const stairFrontAt = (pt, u0, u1) => {
    if (GROUND_OVR !== null || !isRome()) return null;
    let top = -Infinity,
      low = Infinity,
      uLow = u0,
      nF = 0,
      n = 0;
    for (let u = u0 + 0.3; u <= u1 - 0.3 + 1e-6; u += 0.75) {
      n++;
      const q = pt(u, -0.6),
        b = stairBayAt(q[0], q[1], 1.2);
      if (!b) continue;
      if (b.k === 2) nF++;
      if (b.y > top) top = b.y;
      if (b.y < low) {
        low = b.y;
        uLow = u;
      }
    }
    if (nF < 2 || nF < n * 0.3 || top - low < 0.3) return null;
    return { top: top + 0.02, low, uLow };
  };
  const stairRunW = (P, a, e) => {
    if (GROUND_OVR !== null || !isRome() || e - a < 6) return Infinity;
    let nF = 0,
      n = 0,
      yA = null,
      yB = null,
      sA = 0,
      sB = 0;
    for (let u = a + 0.5; u <= e - 0.5; u += 1.5) {
      n++;
      const q = P(u, -0.6),
        b = stairBayAt(q[0], q[1], 1.2);
      if (!b || b.k !== 2) continue;
      nF++;
      if (yA === null) {
        yA = b.y;
        sA = u;
      }
      yB = b.y;
      sB = u;
    }
    if (nF < 3 || nF < n * 0.4 || sB - sA < 3) return Infinity;
    const g = Math.abs(yB - yA) / (sB - sA);
    return g < 0.15 ? Infinity : clamp(2.4 / g, 6.5, 8);
  };
  const stairCellar = (pt, yF) => {
    const f = stairFront;
    if (!f || yF - f.low < 2.4) return;
    const o0 = pt(0, 0),
      o1 = pt(0, -1),
      nOut = [o1[0] - o0[0], o1[1] - o0[1]],
      b = stairBayAt(...pt(f.uLow, -0.6), 1.2),
      yC = b ? b.y : f.low,
      h = Math.min(2.2, yF - yC - 0.3);
    if (h < 1.8) return;
    door(pt(f.uLow - 0.9, 0), pt(f.uLow + 0.9, 0), nOut, yC, 0.95, h, 'door', 0);
  };
  const flat = (key, pts, y) => {
    const k = bk('R:' + key);
    for (let i = 1; i < pts.length - 1; i++)
      tri3(k, [pts[0][0], y, pts[0][1]], [pts[i][0], y, pts[i][1]], [pts[i + 1][0], y, pts[i + 1][1]], Z2, Z2, Z2);
  };
  const solid = (outer, y0, y1, holes) => {
    const s = {
      outer,
      holes: holes || [],
      y0,
      y1,
      x0: Infinity,
      x1: -Infinity,
      z0: Infinity,
      z1: -Infinity,
      t: W3.tileId || 0
    };
    for (const q of outer) {
      if (q[0] < s.x0) s.x0 = q[0];
      if (q[0] > s.x1) s.x1 = q[0];
      if (q[1] < s.z0) s.z0 = q[1];
      if (q[1] > s.z1) s.z1 = q[1];
    }
    if (!s.t) W3.solids.push(s); // a tile's solids live only in the grid, and leave with the tile
    for (let gx = (s.x0 / 40) | 0; gx <= ((s.x1 / 40) | 0); gx++)
      for (let gz = (s.z0 / 40) | 0; gz <= ((s.z1 / 40) | 0); gz++) {
        const key = gx * 1024 + gz;
        let l = W3.solidGrid.get(key);
        if (!l) W3.solidGrid.set(key, (l = []));
        l.push(s);
        if (W3.tileKeys) W3.tileKeys.add(key);
      }
  };
  // a door set just proud of a wall, with an optional canopy
  const door = (p, q, n, yF, w, h, key, canopy) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < w + 0.8) return;
    const tx = (q[0] - p[0]) / len,
      ty = (q[1] - p[1]) / len,
      mx = (p[0] + q[0]) / 2 + n[0] * 0.07,
      my = (p[1] + q[1]) / 2 + n[1] * 0.07;
    const a = [mx - (tx * w) / 2, my - (ty * w) / 2],
      b = [mx + (tx * w) / 2, my + (ty * w) / 2];
    placesDoor(mx, my, yF, n[0], n[1], w); // a doorway for the crowd (crowd-places.js)
    quad(
      'W:' + key,
      [a[0], yF, a[1]],
      [b[0], yF, b[1]],
      [b[0], yF + h, b[1]],
      [a[0], yF + h, a[1]],
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    );
    if (canopy) {
      const e = 0.5,
        a0 = [a[0] - tx * e, a[1] - ty * e],
        b0 = [b[0] + tx * e, b[1] + ty * e],
        a1 = [a0[0] + n[0] * canopy, a0[1] + n[1] * canopy],
        b1 = [b0[0] + n[0] * canopy, b0[1] + n[1] * canopy];
      flat('trim', [a0, b0, b1, a1], yF + h + 0.12);
      flat('trim', [a0, b0, b1, a1], yF + h + 0.32);
      wall('trim', a1, b1, yF + h + 0.12, yF + h + 0.32, 0);
    }
  };
  // extruded outline, used for podiums and for blocks that cannot be cut into lots
  /* a finished roof on any flat-topped block: a projecting cornice, a balustrade, and a pavilion or a pergola with vines */
  const roofKitPoly = (outer0, y1, seed) => {
    const outer = simplifyClosed(outer0, 1.6),
      n = outer.length;
    if (n < 3) return;
    let cx = 0,
      cz = 0;
    for (const q of outer) {
      cx += q[0];
      cz += q[1];
    }
    cx /= n;
    cz /= n;
    let longest = 0,
      ang = 0;
    for (let i = 0; i < n; i++) {
      const P = outer[i],
        Q = outer[(i + 1) % n],
        dx = Q[0] - P[0],
        dz = Q[1] - P[1],
        L = Math.hypot(dx, dz);
      if (L < 1.5) continue;
      if (L > longest) {
        longest = L;
        ang = Math.atan2(dz, dx);
      }
      let nx = dz / L,
        nz = -dx / L;
      if (nx * ((P[0] + Q[0]) / 2 - cx) + nz * ((P[1] + Q[1]) / 2 - cz) < 0) {
        nx = -nx;
        nz = -nz;
      }
      const o = (R, d) => [R[0] + nx * d, R[1] + nz * d];
      wall('marble', o(P, 0.35), o(Q, 0.35), y1 - 0.05, y1 + 0.6, y1 - 0.05);
      wall('marble', o(Q, 0.35), o(P, 0.35), y1 - 0.05, y1 + 0.6, y1 - 0.05);
      wall('marble', o(P, 0.02), o(Q, 0.02), y1 - 0.05, y1 + 0.6, y1);
      flat('travRoof', [P, Q, o(Q, 0.35), o(P, 0.35)], y1 + 0.6);
      wall('marble', o(P, -0.25), o(Q, -0.25), y1, y1 + 1.4, y1);
      wall('marble', o(Q, -0.25), o(P, -0.25), y1, y1 + 1.4, y1);
    }
    const f0 = frame(cx, cz, ang),
      inside = (f, u0, u1, v0, v1) =>
        [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1]
        ].every(([u, v]) => pointInPoly(...f(u, v), outer) && distToPoly(...f(u, v), outer) > 1.2);
    const span = Math.max(8, longest - 6),
      nF = Math.max(1, Math.round(span / 17));
    for (let j = 0; j < nF; j++) {
      const uc = nF === 1 ? 0 : -span / 2 + (span * (j + 0.5)) / nF,
        f = (u, v) => f0(uc + u, v),
        hk = hash2(cx * 0.37 + seed * 11 + j * 3.1, cz * 0.53 + j),
        kind = (Math.floor(hk * 4) + j) % 4;
      if (nF >= 2 && j % 2 === 0) {
        // an attic storey or two on this stretch, so a long roofline steps up and down
        let d = 0;
        for (const dd of [7, 5.5, 4, 3])
          if (inside(f, -7, 7, -dd, dd)) {
            d = dd;
            break;
          }
        if (d) {
          const h = 3.3 * (1 + (hk > 0.55 ? 1 : 0)),
            ya = y1 + 0.6;
          solid(
            box(pick(['travArch', 'ochreArch', 'brickArch'], hk * 5), f, -7, 7, -d, d, ya, ya + h, 'garden'),
            ya,
            ya + h
          );
          box('marble', f, -7.3, 7.3, -d - 0.3, d + 0.3, ya + h, ya + h + 0.5, 'garden');
          flat('garden', [f(-7, -d), f(7, -d), f(7, d), f(-7, d)], ya + h + 0.52);
          continue;
        }
      }
      if (kind === 0 && inside(f, -3, 3, -2.2, 2.2)) {
        box(pick(['ochreR', 'terraR', 'travR'], hk * 7), f, -2.6, 2.6, -1.9, 1.9, y1, y1 + 3.1, 'tile');
        box('tile', f, -2.9, 2.9, -2.2, 2.2, y1 + 3.1, y1 + 3.35, 'tile');
      } else if (kind === 1 && inside(f, -3.4, 3.4, -2, 2)) {
        for (const [u, v] of [
          [-3, -1.7],
          [3, -1.7],
          [-3, 1.7],
          [3, 1.7]
        ])
          box('bronzeP', f, u - 0.1, u + 0.1, v - 0.1, v + 0.1, y1, y1 + 2.6, 'bronzeR');
        for (let u = -3; u <= 3.01; u += 1.2)
          box('bronzeP', f, u - 0.05, u + 0.05, -1.9, 1.9, y1 + 2.6, y1 + 2.72, 'hedgeTop');
        wall('vine', f(-3, 1.7), f(3, 1.7), y1 + 0.2, y1 + 2.6, y1 + 0.2);
        box('marble', f, -2.4, 2.4, 1.0, 1.5, y1, y1 + 0.45, 'travRoof');
      } else if (kind === 2 && inside(f, -4, 4, -1.5, 1.5)) {
        for (let u = -3.5; u <= 3.5; u += 1.75)
          box('pot', f, u - 0.4, u + 0.4, -0.4, 0.4, y1, y1 + 0.55, pick(['flowerR', 'flowerP', 'flowerW'], u + hk));
        for (const u of [-3.5, 3.5]) {
          const g2 = (uu, vv) => f(u + uu, vv);
          loft(
            [ring(g2, 0, 0, 0.6, 8, y1 + 0.55), ring(g2, 0, 0, 0.9, 8, y1 + 2), ring(g2, 0, 0, 0.05, 8, y1 + 5)],
            'hedge',
            'hedgeTop',
            y1,
            false
          );
        }
      } else if (inside(f, -1.5, 1.5, -1.5, 1.5)) {
        // a water cistern on legs and a pair of chimneys
        loft(
          [ring(f, 0, 0, 1.3, 12, y1 + 1.6), ring(f, 0, 0, 1.3, 12, y1 + 3.6)],
          'bronzeP',
          'bronzeR',
          y1 + 1.6,
          true
        );
        for (const [u, v] of [
          [-0.9, -0.9],
          [0.9, -0.9],
          [-0.9, 0.9],
          [0.9, 0.9]
        ])
          box('bronzeP', f, u - 0.08, u + 0.08, v - 0.08, v + 0.08, y1, y1 + 1.6, 'bronzeR');
        for (const u of [-3, 3])
          if (inside(f, u - 0.5, u + 0.5, -0.5, 0.5))
            box('brickR', f, u - 0.4, u + 0.4, -0.4, 0.4, y1, y1 + 2.2, 'grey');
      }
    }
  };
  const addSolid = (outer, holes, y0, y1, wallKey, roofKey, yF) => {
    if (y1 - y0 < 0.5 || outer.length < 3) return;
    const shape = new THREE.Shape(outer.map(q => new THREE.Vector2(q[0], -q[1])));
    if (holes) for (const h of holes) shape.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(q[0], -q[1]))));
    let geo;
    try {
      geo = new THREE.ExtrudeGeometry(shape, {
        depth: y1 - y0,
        bevelEnabled: false,
        steps: 1,
        curveSegments: 1,
        UVGenerator: uvGen(y0 - yF)
      });
    } catch (e) {
      return;
    }
    const pa = geo.attributes.position.array,
      na = geo.attributes.normal.array,
      ua = geo.attributes.uv.array;
    for (const gr of geo.groups) {
      const b = bk(gr.materialIndex === 0 ? 'R:' + roofKey : 'W:' + wallKey);
      for (let i = gr.start; i < gr.start + gr.count; i++) {
        b.pos.push(pa[i * 3], pa[i * 3 + 2] + y0, -pa[i * 3 + 1]);
        b.nor.push(na[i * 3], na[i * 3 + 2], -na[i * 3 + 1]);
        b.uv.push(ua[i * 2], ua[i * 2 + 1]);
      }
      ngFill(b);
    }
    geo.dispose();
    solid(outer, y0, y1, holes);
  };
  const edgeDoors = (outer, yF, minLen, w, h, key, canopy) => {
    const s = cleanCorners(outer, 3.5),
      sg = polyArea(s) > 0 ? 1 : -1;
    for (let i = 0; i < s.length; i++) {
      const p = s[i],
        q = s[(i + 1) % s.length],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < minLen) continue;
      door(p, q, [((q[1] - p[1]) / l) * sg, (-(q[0] - p[0]) / l) * sg], yF, w, h, key, canopy);
    }
  };

  const frame = (cx, cy, a) => {
    const ca = Math.cos(a),
      sa = Math.sin(a);
    return (u, v) => [cx + ca * u - sa * v, cy + sa * u + ca * v];
  };
  const box = (key, pt, u0, u1, v0, v1, yb, yt, roofKey) => {
    const a = pt(u0, v0),
      b2 = pt(u1, v0),
      c = pt(u1, v1),
      d = pt(u0, v1);
    wall(key, a, b2, yb, yt, yb);
    wall(key, b2, c, yb, yt, yb);
    wall(key, c, d, yb, yt, yb);
    wall(key, d, a, yb, yt, yb);
    if (roofKey) flat(roofKey, [a, b2, c, d], yt);
    return [a, b2, c, d];
  };
  // a tiled roof that sags toward the eaves and lifts at the corners
  const curvedRoof = (pt, U0, U1, V0, V1, yE, rise, over, key, gable) => {
    const NU = 4,
      NW = 8,
      g = [],
      prof = w => rise * Math.pow(1 - Math.abs(w), 1.6);
    for (let i = 0; i <= NU; i++) {
      g.push([]);
      for (let j = 0; j <= NW; j++) {
        const fu = i / NU,
          w = (j / NW) * 2 - 1,
          edge = Math.pow(Math.abs(fu * 2 - 1), 3),
          q = pt(lerp(U0 - over, U1 + over, fu), lerp(V0 - over, V1 + over, j / NW));
        g[i].push([q[0], yE - 0.25 + prof(w) + (0.3 + 0.8 * w * w) * edge, q[1]]);
      }
    }
    for (let i = 0; i < NU; i++)
      for (let j = 0; j < NW; j++) quad('R:' + key, g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1], Z2, Z2, Z2, Z2);
    if (gable)
      for (const U of [U0, U1])
        for (let j = 0; j < NW; j++) {
          const a = pt(U, lerp(V0, V1, j / NW)),
            c = pt(U, lerp(V0, V1, (j + 1) / NW)),
            wa = (j / NW) * 2 - 1,
            wb = ((j + 1) / NW) * 2 - 1;
          quad(
            'W:' + gable,
            [a[0], yE, a[1]],
            [c[0], yE, c[1]],
            [c[0], yE + prof(wb), c[1]],
            [a[0], yE + prof(wa), a[1]],
            Z2,
            Z2,
            Z2,
            Z2
          );
        }
  };
