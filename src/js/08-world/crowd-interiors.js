/* ================= people inside the walk-in buildings =================
   The market hall (65-market-hall.js), the forum's basilica and colonnades (66-forum.js), the baths (62-baths.js) and
   the pool hall (63-pool-hall.js) each call a planner here at the end of their build with their own frame pt(u, v) and
   measures. A planner lays a small graph in the building's frame: nodes (u, v, floor height) and the straight walks
   between them (along the nave, the aisles and galleries, up the stairs, across between the columns), the walks out
   through the doors, and spots where people stand (at the hall's stalls and shops, round the statue in the apse, at
   the baths' pools). Nothing is taken on trust: once the crowd exists (crowdLater), every walk is tried against the
   building's own solids every 0.4 m, along its middle and both its edges: the floor under it must be where the plan
   says (within 0.2 m; on a stair within half a step) and no solid may stand in the way (wallAt, as for the player). A
   walk that fails is left out (W3.lifeLog lists them), and only walks a door reaches are kept, so nobody is shut in.
   The doors' walks run down the steps outside to the ground and on to the nearest pavement or square lane (split
   there); where none is in reach the door is a doorway in the crowd's sense (figures step out of it and go in).
   Every lane and spot is tagged with the tile that built it ('tile:' + id), and leaves with it (placesDrop).

   Densities, people / automata per 100 m of walk (the plan gives none for interiors; the market hall is the Market
   quarter's busiest place): market hall floor 60/6, its galleries 35/3, the forum's basilica 30/4, its colonnades
   25/3, the baths 22/3, the pool hall 18/2. Spots fill within 120 m of the camera. Dress follows the shade: Market
   in the hall, Paving (togas and stolae) at the forum, the shade painted under the baths. */
const LIFE = { log: null, n: 0 };
function lifeReset() {
  LIFE.log = W3.lifeLog = { buildings: [] };
  W3.forums = [];
}

/* a plan: nodes and walks in a building's frame */
function lifePlan(kind, pt, shade, at) {
  const G = {
    kind,
    pt,
    shade,
    tag: W3.tileId ? 'tile:' + W3.tileId : 'rest',
    nodes: [],
    keys: new Map(),
    edges: [],
    doors: [],
    spots: [],
    id: ++LIFE.n,
    rec: { id: LIFE.n, kind, x: +at[0].toFixed(1), z: +at[1].toFixed(1), edges: 0, kept: 0, dropped: [], unreached: 0 }
  };
  // a node; the same place twice is the same node
  G.node = (u, v, y) => {
    const k = Math.round(u * 20) + ',' + Math.round(v * 20) + ',' + Math.round(y * 10);
    let i = G.keys.get(k);
    if (i == null) {
      i = G.nodes.push([u, v, y]) - 1;
      G.keys.set(k, i);
    }
    return i;
  };
  // a walk between two nodes; o: type ('interior', 'stair', 'square'), width, people, automata
  G.edge = (a, b, o) => {
    if (a !== b) G.edges.push(Object.assign({ a, b, type: 'interior', width: 2 }, o));
  };
  // a straight line through points [u, v] at height y, cut at every node on it: a chain of walks
  G.line = (pts, y, o) => {
    let p = null;
    for (const q of pts) {
      const n = G.node(q[0], q[1], y);
      if (p != null) G.edge(p, n, o);
      p = n;
    }
  };
  // a door: from node n out through (u, v) along (du, dv) and down any steps to the ground
  G.door = (n, u, v, du, dv, o) => G.doors.push(Object.assign({ n, u, v, du, dv, width: 2 }, o));
  // a spot (crowdAddSpot): dir [du, dv] a stall's heading in the frame, face [u, v] what a ring looks at
  G.spot = (kind, u, v, y, o) => G.spots.push(Object.assign({ kind, u, v, y }, o));
  return G;
}
function lifeCommit(G, dens) {
  G.dens = dens;
  LIFE.log.buildings.push(G.rec);
  crowdLater(() => lifeRun(G), G.tag);
}

/* can a figure walk straight from A to B ([x, y, z])? The floor along the middle and both edges (half the width less
   0.1) within tol of the line from A to B and nothing in the way. off: how far the floor stands above the line on
   average (a stair's steps) */
function lifeCheck(A, B, width, tol) {
  const dx = B[0] - A[0],
    dz = B[2] - A[2],
    len = Math.hypot(dx, dz);
  if (len < 0.2) return { ok: true, off: 0 };
  const nx = -dz / len,
    nz = dx / len,
    hw = Math.max(0, width / 2 - 0.35) + 0.25,
    n = Math.ceil(len / 0.4);
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = A[0] + dx * t,
      z = A[2] + dz * t,
      y = A[1] + (B[1] - A[1]) * t;
    for (const l of [0, -hw, hw, -hw / 2, hw / 2]) {
      const px = x + nx * l,
        pz = z + nz * l,
        s = surfaceAt(px, pz, y + tol);
      if (Math.abs(s - y) > tol + 1e-3)
        return { ok: false, why: ['floor', +(t * len).toFixed(1), l ? Math.sign(l) : 0, +(s - y).toFixed(2)] };
      const wl = wallAt(px, pz, s);
      if (wl)
        return {
          ok: false,
          why: ['wall', +(t * len).toFixed(1), l ? Math.sign(l) : 0, +(wl.y0 - s).toFixed(2), +(wl.y1 - s).toFixed(2)]
        };
      if (!l) sum += s - y;
    }
  }
  return { ok: true, off: sum / (n + 1) };
}
// is the floor at (x, z) at height y (within tol), with nothing standing there?
function lifeFree(x, y, z, tol) {
  const s = surfaceAt(x, z, y + tol);
  return Math.abs(s - y) <= tol && !wallAt(x, z, s);
}

/* from a door's threshold out along (du, dv) in the frame, down the steps to the ground: [x, y, z] a metre beyond the
   last step, or null */
function lifeOut(G, d) {
  const l = Math.hypot(d.du, d.dv) || 1,
    du = d.du / l,
    dv = d.dv / l;
  let y = G.nodes[d.n][2];
  const pts = [];
  for (let k = 0; k <= 30; k++) {
    const s = k * 0.6,
      q = G.pt(d.u + du * s, d.v + dv * s),
      f = surfaceAt(q[0], q[1], y + 0.2),
      g = Math.max(hAt(q[0], q[1]), WATER - 0.7);
    if (f < y - 0.6) return null; // a drop, not a step
    y = f;
    pts.push([q[0], f, q[1]]);
    if (s >= 1.2 && f - g < 0.12) {
      const r = G.pt(d.u + du * (s + 1), d.v + dv * (s + 1));
      pts.push([r[0], surfaceAt(r[0], r[1], y + 0.2), r[1]]);
      return pts;
    }
  }
  return null;
}

/* outdoors, from P to Q ([x, y, z]): the ground under a walk from P to Q, or null where a solid stands in the way or
   the ground jumps more than a step (a wall's foot, a drop) */
function lifeGround(P, Q) {
  const d = Math.hypot(Q[0] - P[0], Q[2] - P[2]),
    n = Math.max(1, Math.ceil(d / 0.4)),
    out = [];
  let y = P[1];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = lerp(P[0], Q[0], t),
      z = lerp(P[2], Q[2], t),
      s = surfaceAt(x, z, Math.max(y, lerp(P[1], Q[1], t)) + 0.5);
    if (Math.abs(s - y) > 0.6 || wallAt(x, z, s)) return null;
    for (const l of [-0.45, 0.45]) {
      const px = x - ((Q[2] - P[2]) / (d || 1)) * l,
        pz = z + ((Q[0] - P[0]) / (d || 1)) * l;
      if (wallAt(px, pz, surfaceAt(px, pz, s + 0.5))) return null;
    }
    out.push(s);
    y = s;
  }
  return Math.abs(y - Q[1]) < 0.7 ? out : null;
}
// outdoors round what stands between P and Q: a 0.5 m grid search, pulled straight; [[x, y, z], ...] or null
function lifeGroundRoute(P, Q, pad) {
  const h = 0.5,
    mx = Math.min(P[0], Q[0]) - pad,
    mz = Math.min(P[2], Q[2]) - pad,
    nx = Math.ceil((Math.max(P[0], Q[0]) + pad - mx) / h) + 1,
    nz = Math.ceil((Math.max(P[2], Q[2]) + pad - mz) / h) + 1;
  if (nx * nz > 60000) return null;
  const ys = new Float32Array(nx * nz),
    st = new Int8Array(nx * nz),
    ref = Math.max(P[1], Q[1]) + 1,
    X = i => mx + i * h,
    Z = j => mz + j * h,
    free = k => {
      if (!st[k]) {
        const x = X(k % nx),
          z = Z((k / nx) | 0),
          y = surfaceAt(x, z, ref);
        ys[k] = y;
        st[k] =
          !wallAt(x, z, y) &&
          [
            [0.45, 0],
            [-0.45, 0],
            [0, 0.45],
            [0, -0.45]
          ].every(o => !wallAt(x + o[0], z + o[1], surfaceAt(x + o[0], z + o[1], y + 0.5)))
            ? 1
            : 2;
      }
      return st[k] === 1;
    },
    cell = (x, z) => clamp(Math.round((z - mz) / h), 0, nz - 1) * nx + clamp(Math.round((x - mx) / h), 0, nx - 1),
    k0 = cell(P[0], P[2]),
    k1 = cell(Q[0], Q[2]);
  if (!free(k0) || !free(k1)) return null;
  const prev = new Int32Array(nx * nz).fill(-1),
    q = [k0];
  prev[k0] = k0;
  for (let qi = 0; qi < q.length && prev[k1] < 0; qi++) {
    const k = q[qi],
      i = k % nx,
      j = (k / nx) | 0;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const a = i + di,
        b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const k2 = b * nx + a;
      if (prev[k2] >= 0 || !free(k2) || Math.abs(ys[k2] - ys[k]) > 0.45) continue;
      prev[k2] = k;
      q.push(k2);
    }
  }
  if (prev[k1] < 0) return null;
  const path = [];
  for (let k = k1; ; k = prev[k]) {
    path.push([X(k % nx), ys[k], Z((k / nx) | 0)]);
    if (k === k0) break;
  }
  path.reverse();
  path[0] = P;
  path[path.length - 1] = Q;
  const out = [P];
  for (let i = 0; i < path.length - 1;) {
    let j = path.length - 1;
    while (j > i + 1 && !lifeGround(path[i], path[j])) j--;
    out.push(path[j]);
    i = j;
  }
  return out;
}

/* the walk on from a door's foot P to a near pavement, walkway or square lane (within 35 m, straight or round what
   is in the way); returns { pts, M, s } (the lane met and where), or why not */
function lifeLinkOut(P) {
  const cand = [];
  for (const M of CROWD.lanes) {
    if (M.dead || M.life || !(M.type === 'pave' || M.type === 'walk' || M.type === 'square')) continue;
    let best = null;
    for (let k = 0; k < M.n - 1; k++) {
      const ax = M.xyz[k * 3],
        az = M.xyz[k * 3 + 2],
        bx = M.xyz[k * 3 + 3],
        bz = M.xyz[k * 3 + 5];
      if (Math.min(ax, bx) > P[0] + 35 || Math.max(ax, bx) < P[0] - 35) continue;
      if (Math.min(az, bz) > P[2] + 35 || Math.max(az, bz) < P[2] - 35) continue;
      const dx = bx - ax,
        dz = bz - az,
        l2 = dx * dx + dz * dz || 1,
        t = clamp(((P[0] - ax) * dx + (P[2] - az) * dz) / l2, 0, 1),
        x = ax + dx * t,
        z = az + dz * t,
        y = lerp(M.xyz[k * 3 + 1], M.xyz[k * 3 + 4], t) - 0.1, // a pavement lane runs 0.1 over its surface
        d = Math.hypot(x - P[0], z - P[2]);
      if (d < 35 && Math.abs(y - P[1]) < 4 && (!best || d < best.d))
        best = { d, M, s: M.cum[k] + Math.sqrt(l2) * t, Q: [x, y, z] };
    }
    if (best) cand.push(best);
  }
  if (!cand.length) return 'none near';
  cand.sort((a, b) => a.d - b.d);
  for (const c of cand.slice(0, 4)) if (lifeGround(P, c.Q)) return { pts: [P, c.Q], M: c.M, s: c.s };
  for (const c of cand.slice(0, 3)) {
    const pts = lifeGroundRoute(P, c.Q, 6);
    if (pts) return { pts, M: c.M, s: c.s, routed: true };
  }
  return 'blocked';
}

/* a way round what stands between two nodes on one level (columns, pools, counters): a search over a 0.5 m grid in
   the frame round the two, each cell free for a figure of the walk's width, then pulled straight wherever lifeCheck
   allows. Returns the points in the frame [[u, v], ...] from a to b, or null */
function lifeRoute(G, a, b, width, tol, pad) {
  const [u0, v0, y] = G.nodes[a],
    [u1, v1] = G.nodes[b],
    h = 0.5,
    mu = Math.min(u0, u1) - pad,
    mv = Math.min(v0, v1) - pad,
    nu = Math.ceil((Math.max(u0, u1) + pad - mu) / h) + 1,
    nv = Math.ceil((Math.max(v0, v1) + pad - mv) / h) + 1;
  if (nu * nv > 40000) return null;
  const r = Math.max(0, width / 2 - 0.35) + 0.25,
    st = new Int8Array(nu * nv), // 0 not known, 1 free, 2 not
    U = i => mu + i * h,
    V = j => mv + j * h,
    ok = (u, v) => {
      const q = G.pt(u, v);
      return lifeFree(q[0], y, q[1], tol);
    },
    free = k => {
      if (!st[k]) {
        const u = U(k % nu),
          v = V((k / nu) | 0);
        st[k] = ok(u, v) && ok(u + r, v) && ok(u - r, v) && ok(u, v + r) && ok(u, v - r) ? 1 : 2;
      }
      return st[k] === 1;
    },
    cell = (u, v) => clamp(Math.round((v - mv) / h), 0, nv - 1) * nu + clamp(Math.round((u - mu) / h), 0, nu - 1),
    k0 = cell(u0, v0),
    k1 = cell(u1, v1);
  if (!free(k0) || !free(k1)) return null;
  const prev = new Int32Array(nu * nv).fill(-1),
    q = [k0];
  prev[k0] = k0;
  for (let qi = 0; qi < q.length && prev[k1] < 0; qi++) {
    const k = q[qi],
      i = k % nu,
      j = (k / nu) | 0;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1]
    ]) {
      const a2 = i + di,
        b2 = j + dj;
      if (a2 < 0 || b2 < 0 || a2 >= nu || b2 >= nv) continue;
      const k2 = b2 * nu + a2;
      if (prev[k2] >= 0 || !free(k2)) continue;
      // no corner cutting on the diagonals
      if (di && dj && (!free(j * nu + a2) || !free(b2 * nu + i))) continue;
      prev[k2] = k;
      q.push(k2);
    }
  }
  if (prev[k1] < 0) return null;
  const path = [];
  for (let k = k1; ; k = prev[k]) {
    path.push([U(k % nu), V((k / nu) | 0)]);
    if (k === k0) break;
  }
  path.reverse();
  path[0] = [u0, v0];
  path[path.length - 1] = [u1, v1];
  // pulled straight
  const W = p => {
      const w = G.pt(p[0], p[1]);
      return [w[0], y, w[1]];
    },
    out = [path[0]];
  for (let i = 0; i < path.length - 1;) {
    let j = path.length - 1;
    while (j > i + 1 && !lifeCheck(W(path[i]), W(path[j]), width, tol).ok) j--;
    out.push(path[j]);
    i = j;
  }
  for (let i = 0; i + 1 < out.length; i++) if (!lifeCheck(W(out[i]), W(out[i + 1]), width, tol).ok) return null;
  return out;
}

/* lay a plan out as lanes and spots (once the crowd exists) */
function lifeRun(G) {
  const rec = G.rec,
    D = G.dens,
    W = n => {
      const q = G.pt(n[0], n[1]);
      return [q[0], n[2], q[1]];
    },
    P = G.nodes.map(W),
    r1 = v => +v.toFixed(1);
  // nodes that may move: to the nearest free floor within 3 m (in the pool hall, out of the water)
  if (G.snap)
    G.nodes.forEach((n, i) => {
      if (!G.snap.has(i)) return;
      const roomy = (u, v) =>
        [
          [0, 0],
          [0.8, 0],
          [-0.8, 0],
          [0, 0.8],
          [0, -0.8]
        ].every(o => {
          const q = G.pt(u + o[0], v + o[1]);
          return lifeFree(q[0], n[2], q[1], 0.2);
        });
      if (roomy(n[0], n[1])) return;
      for (let rr = 0.5; rr <= 4; rr += 0.5)
        for (let k = 0; k < 16; k++) {
          const u = n[0] + Math.cos((k / 16) * 6.283) * rr,
            v = n[1] + Math.sin((k / 16) * 6.283) * rr,
            q = G.pt(u, v);
          if (roomy(u, v)) {
            n[0] = u;
            n[1] = v;
            P[i] = [q[0], n[2], q[1]];
            return;
          }
        }
    });
  rec.routed = 0;
  for (const e of G.edges) {
    const stair = e.type === 'stair',
      tol = e.tol || (stair ? 0.5 : 0.2),
      r = lifeCheck(P[e.a], P[e.b], e.width, tol);
    e.ok = r.ok;
    e.off = r.off || 0;
    if (!r.ok && !stair && G.nodes[e.a][2] === G.nodes[e.b][2]) {
      // round whatever is in the way
      const way = lifeRoute(G, e.a, e.b, e.width, tol, e.pad || 3);
      if (way) {
        e.ok = true;
        e.way = way;
        rec.routed++;
      }
    }
    if (!e.ok)
      rec.dropped.push(
        [...G.nodes[e.a].slice(0, 2), ...G.nodes[e.b].slice(0, 2)]
          .map(r1)
          .concat(r.why, e.type, r1(G.nodes[e.a][2] - G.nodes[e.b][2]))
      );
  }
  rec.edges = G.edges.length;
  rec.doors = G.doors.length;
  rec.doorsOk = 0;
  rec.doorsLinked = 0;
  for (const d of G.doors) {
    // to the threshold on the floor, then down the steps outside, a point on each
    const out = lifeOut(G, d);
    let r = out ? lifeCheck(P[d.n], out[0], d.width, 0.45) : { ok: false }; // a sill or the first step at the door
    if (r.ok)
      for (let i = 0; i + 1 < out.length && r.ok; i++)
        if (!lifeGround(out[i], out[i + 1])) r = { ok: false, why: ['steps', i] };
    d.ok = r.ok;
    d.way = out;
    d.P = out && out[out.length - 1];
    if (d.ok) rec.doorsOk++;
    else rec.dropped.push(['door', r1(d.u), r1(d.v), out ? r.why : 'no way down']);
  }
  // keep what a door reaches
  const adj = G.nodes.map(() => []);
  for (const e of G.edges)
    if (e.ok) {
      adj[e.a].push(e.b);
      adj[e.b].push(e.a);
    }
  const seen = new Uint8Array(G.nodes.length),
    st = [];
  for (const d of G.doors)
    if (d.ok && !seen[d.n]) {
      seen[d.n] = 1;
      st.push(d.n);
    }
  while (st.length) for (const b of adj[st.pop()]) if (!seen[b]) (st.push(b), (seen[b] = 1));
  const ends = G.nodes.map(() => []);
  // a lane from A to B; on steps the line is raised to the steps' middle away from its ends
  const lane = (type, A, B, width, off, dens, way) => {
    const len = Math.hypot(B[0] - A[0], B[2] - A[2]),
      pts = [[A[0], A[1] + 0.01, A[2]]];
    if (way)
      for (const p of way.slice(1, -1)) {
        const q = G.pt(p[0], p[1]);
        pts.push([q[0], A[1] + 0.01, q[1]]);
      }
    else if (off > 0.03 && len > 2) {
      for (const t of [0.6 / len, 1 - 0.6 / len])
        pts.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t) + off + 0.01, lerp(A[2], B[2], t)]);
    }
    pts.push([B[0], B[1] + 0.01, B[2]]);
    const L = crowdAddLane(type, pts, {
      width,
      shade: G.shade,
      people: dens[0],
      automata: dens[1],
      connect: false,
      tag: G.tag
    });
    if (L) {
      L.life = G.kind;
      L.lifeId = G.id;
      rec.laneM = (rec.laneM || 0) + L.len;
      rec.lanes = (rec.lanes || 0) + 1;
    }
    return L;
  };
  for (const e of G.edges) {
    if (!e.ok) continue;
    if (!seen[e.a]) {
      rec.unreached++;
      if (rec.unreached < 8)
        rec.dropped.push(['unreached', ...G.nodes[e.a], ...G.nodes[e.b]].map(v => (typeof v === 'number' ? r1(v) : v)));
      continue;
    }
    const L = lane(e.type, P[e.a], P[e.b], e.width, e.off, e.dens || D[e.type] || D.interior, e.way);
    if (!L) continue;
    rec.kept++;
    ends[e.a].push([L, 0]);
    ends[e.b].push([L, 1]);
  }
  for (const d of G.doors) {
    if (!d.ok) continue;
    const L = crowdAddLane(
      'door',
      [P[d.n], ...d.way].map(q => [q[0], q[1] + 0.01, q[2]]),
      {
        width: d.width,
        shade: G.shade,
        people: (D.door || D.interior)[0],
        automata: (D.door || D.interior)[1],
        connect: false,
        tag: G.tag
      }
    );
    if (!L) continue;
    L.life = G.kind;
    L.lifeId = G.id;
    ends[d.n].push([L, 0]);
    // and on to the street, or a doorway where no lane is near
    const o = lifeLinkOut(d.P);
    if (typeof o === 'string')
      ((rec.doorWhy = rec.doorWhy || []).push(o), (rec.doorAt = rec.doorAt || []).push(d.P.map(r1)));
    if (o && typeof o !== 'string') {
      const M = crowdAddLane(
        'door',
        o.pts.map(q => [q[0], q[1] + 0.05, q[2]]),
        {
          width: 1.2,
          shade: G.shade,
          people: (D.door || D.interior)[0],
          automata: (D.door || D.interior)[1],
          connect: false,
          tag: G.tag
        }
      );
      if (M) {
        crowdLink(L, 1, M, 0, false);
        const node = crowdSplit(o.M, o.s);
        if (node) for (const [N, f] of node) crowdLink(M, 1, N, f, false);
        M.life = G.kind;
        M.lifeId = G.id;
        rec.doorsLinked++;
        if (o.routed) rec.doorsRouted = (rec.doorsRouted || 0) + 1;
      }
    } else L.sink[1] = true;
  }
  for (const l of ends)
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length; j++) crowdLink(l[i][0], l[i][1], l[j][0], l[j][1], false);
  // spots: only where every place a figure may take is free floor
  rec.spots = 0;
  rec.spotFigures = 0;
  rec.spotsDropped = 0;
  for (const s of G.spots) {
    const p = W([s.u, s.v, s.y]),
      opts = { n: s.n, r: s.r, shade: G.shade, tag: G.tag, rOn: 120 },
      tests = [];
    if (s.kind === 'stall') {
      const q = G.pt(s.u + s.dir[0], s.v + s.dir[1]),
        dx = q[0] - p[0],
        dz = q[1] - p[2],
        a = Math.atan2(dz, dx),
        cx = p[0] + Math.cos(a) * 1.2,
        cz = p[2] + Math.sin(a) * 1.2;
      opts.dir = a;
      for (let k = -3; k <= 3; k++)
        for (const rr of [0.85, 1.15])
          tests.push([cx + Math.cos(a + k * 0.35) * s.r * rr, cz + Math.sin(a + k * 0.35) * s.r * rr]);
    } else {
      const r = s.r || (s.kind === 'stand' ? 1.2 : 3);
      if (s.face) {
        const f = G.pt(s.face[0], s.face[1]);
        opts.face = f;
      }
      for (let k = 0; k < 10; k++)
        for (const rr of [0.85, 1.15])
          tests.push([p[0] + Math.cos((k / 10) * 6.283) * r * rr, p[2] + Math.sin((k / 10) * 6.283) * r * rr]);
    }
    if (!tests.every(t => lifeFree(t[0], p[1], t[1], 0.2))) {
      rec.spotsDropped++;
      continue;
    }
    const S2 = crowdAddSpot(s.kind, p[0], p[1] + 0.01, p[2], opts);
    if (S2) {
      S2.life = G.kind;
      S2.lifeId = G.id;
      rec.spots++;
      rec.spotFigures += s.n;
    }
  }
  rec.laneM = Math.round(rec.laneM || 0);
}

/* ---------------- the market hall (65-market-hall.js) ----------------
   o: pt, yF (floor), yU (gallery floor), H (half the length), hw (half the width), nv (half the nave), aw (half a
   cross vault), arms (the cross vaults' middles), gaps (the stretches between them), vf (the front of the entrance),
   stairs [{ uB, uT, v }], stalls [[u, v]], bays [[u, v, inward u, inward v, floor]] */
function lifeMarketHall(o) {
  const { pt, yF, yU, H, nv, aw } = o,
    c = pt(0, 0),
    G = lifePlan(o.short ? 'mhallS' : 'mhall', pt, ZT.MARKET, c),
    vA = nv + 2.75, // the aisles, between the stair's parapet and the shop counters
    vG = nv + 2.7, // the galleries, clear of the stairwell's balustrade
    gal = [35, 3],
    hb = (u, v) => hash2(c[0] * 0.37 + u * 1.3, c[1] * 0.41 + v * 0.7);
  // where to cross from the nave to the aisles: through the arches, clear of the stalls and the piers
  const piers = [];
  for (const [g0, g1] of o.gaps) {
    const n = Math.max(1, Math.round((g1 - g0) / 4.5)),
      sp = (g1 - g0) / n;
    for (let i = 0; i < n; i++) piers.push(g0 + (i + 0.5) * sp);
  }
  const cand = piers.concat(o.arms).sort((p, q) => Math.abs(p) - Math.abs(q)),
    stallU = o.stalls.map(s => s[0]),
    cross = [0];
  for (const u of cand) {
    if (Math.abs(u) > H - 3 || stallU.some(s => Math.abs(s - u) < 2.3)) continue;
    if (o.stairs.some(s => u > Math.min(s.uB, s.uT) - 1.2 && u < Math.max(s.uB, s.uT) + 1.2)) continue;
    if (cross.every(x => Math.abs(x - u) >= 8)) cross.push(u);
  }
  cross.sort((p, q) => p - q);
  const u0 = -H + 1.6,
    u1 = H - 1.6,
    us = (extra, sv) =>
      [u0, ...cross, ...extra.filter(x => (sv == null ? true : x[1] === sv)).map(x => x[0]), u1]
        .filter((u, i, a) => a.indexOf(u) === i)
        .sort((p, q) => p - q);
  // the stairs: their feet beside the aisles, their heads onto the galleries
  const feet = [],
    heads = [];
  for (const s of o.stairs) {
    const d = Math.sign(s.uT - s.uB),
      sv = Math.sign(s.v);
    // the foot: straight across from the aisle; the head: on past the stairwell's end and across to the gallery
    const uf = s.uB - d * 0.4,
      uh = s.uT + d * 0.45;
    feet.push([uf, sv]);
    heads.push([uh, sv]);
    G.line(
      [
        [uf, sv * vA],
        [uf, s.v],
        [s.uB - d * 0.1, s.v] // just short of the first step
      ],
      yF,
      { width: 1.0, tol: 0.4 }
    );
    G.edge(G.node(s.uB - d * 0.1, s.v, yF), G.node(s.uT, s.v, yU), { type: 'stair', width: 1.2 });
    G.line(
      [
        [s.uT, s.v],
        [uh, s.v],
        [uh, sv * vG]
      ],
      yU,
      { width: 0.9, dens: gal, tol: 0.4 }
    );
  }
  // the nave, the aisles, the galleries
  G.line(
    us([]).map(u => [u, 0]),
    yF,
    { width: 3 }
  );
  for (const sv of [-1, 1]) {
    G.line(
      us(feet, sv).map(u => [u, sv * vA]),
      yF,
      { width: 1.4 }
    );
    G.line(
      [u0, ...heads.filter(x => x[1] === sv).map(x => x[0]), u1].sort((p, q) => p - q).map(u => [u, sv * vG]),
      yU,
      { width: 1.4, dens: gal }
    );
    for (const u of cross)
      G.line(
        [
          [u, 0],
          [u, sv * vA]
        ],
        yF,
        { width: 1.6 }
      );
  }
  // in at the front door and at the portals in both ends
  G.door(G.node(0, -vA, yF), 0, o.vf, 0, -1, { width: 2.4 });
  G.door(G.node(u0, 0, yF), -H, 0, -1, 0, { width: 2.4 });
  G.door(G.node(u1, 0, yF), H, 0, 1, 0, { width: 2.4 });
  G.line(
    [
      [0, -vA],
      [0, o.vf + 0.6]
    ],
    yF,
    { width: 2.4 }
  );
  G.doors[0].n = G.node(0, o.vf + 0.6, yF);
  // people at the stalls down the nave (facing them from the middle) and at about half the shops, upstairs too
  for (const [u, v] of o.stalls)
    G.spot('stall', u, v, yF, { dir: [0, -Math.sign(v)], n: hb(u, v) < 0.5 ? 2 : 3, r: 0.8 });
  for (const [u, v, iu, iv, y] of o.bays) {
    const h = hb(u + y, v);
    if (h < 0.55) G.spot('stall', u, v, y, { dir: [iu, iv], n: h < 0.2 ? 2 : 1, r: 0.8 });
  }
  lifeCommit(G, { interior: [60, 6], stair: [25, 2], door: [40, 4] });
}

/* ---------------- the forum (66-forum.js): the basilica, the colonnades and their upper floor ----------------
   o: the forum's measures (see the hook at the end of forum()) */
function lifeForum(o) {
  const { pt, big, U, V, T, pw, Vb, sq, vT, gw, yF, yL, Rn, vc, uA, cs, ui0 } = o,
    c = pt(0, 0),
    G = lifePlan('forum', pt, ZT.PLAZA, c),
    gpt = (s, d) => [d, s], // the end colonnades' frame (s along v, d along u), in (u, v)
    yUp = yL + 0.5, // the colonnades' upper floor
    col = [25, 3],
    up = [15, 2];
  W3.forums.push({ x: c[0], z: c[1], big, floor: yF, upper: yUp });
  /* the basilica: an aisle each side of the nave, the nave up to the apse, crossings between the columns */
  const cr = big ? 0.7 : 0.55,
    Rv0 = vc - Rn,
    Rv1 = vc + Rn,
    vN = (Vb + T + Rv0 - cr) / 2, // the near aisle
    vF = (Rv1 + cr + V - T) / 2, // the far aisle
    cols = [];
  for (let x = sq.u0; x < uA - 1; x += cs) if (x > ui0 + 2) cols.push(x);
  const nB = Math.floor((uA - sq.u0) / cs),
    doors = [];
  for (let k = 0; k < nB; k++) doors.push(sq.u0 + (k + 0.5) * cs);
  const mids = [];
  for (let k = 0; k + 1 < cols.length; k++) mids.push((cols[k] + cols[k + 1]) / 2);
  const crossU = mids.filter((u, i) => i % 2 === 1),
    a0 = ui0 + 1.6,
    a1 = uA - 1.4,
    doorU = doors.filter((u, i) => i % 2 === 0),
    sorted = a => a.filter((u, i) => a.indexOf(u) === i).sort((p, q) => p - q);
  const bas = { width: 1.6 };
  G.line(
    sorted([a0, ...crossU, ...doorU, a1]).map(u => [u, vN]),
    yF,
    bas
  );
  G.line(
    sorted([a0, ...crossU, a1]).map(u => [u, vF]),
    yF,
    bas
  );
  G.line(
    sorted([a0, ...crossU, uA - 1]).map(u => [u, vc]),
    yF,
    { width: 3 }
  );
  for (const u of crossU)
    G.line(
      [
        [u, vN],
        [u, vc],
        [u, vF]
      ],
      yF,
      { width: 1.6 }
    );
  // a few gathered in the apse, on both sides of the figure of light, facing it
  const uS = uA + Rn * 0.42,
    yD = yF + 0.45;
  for (const sv of [-1, 1]) G.spot('stall', uS, vc + sv * 1.6, yD, { dir: [0, sv], n: 3, r: 0.9 });
  /* the square's back edge in front of the basilica, its doorways out onto it */
  const vE = Vb - 1.0, // clear of the lamp posts
    // between two of the street front's columns (they stand every sp along u)
    nC = Math.max(1, Math.round((2 * U) / (big ? 5.2 : 4.6))),
    sp = (2 * U) / nC,
    // the first gap between them in from the square's corners, clear of the end colonnades' columns
    uL = -U + sp * Math.ceil((sq.u0 + 1.3 + U) / sp),
    uR = -U + sp * Math.floor((sq.u1 - 1.3 + U) / sp),
    vS = (-V + sq.v0) / 2; // the middle of the street front's colonnade
  G.line(
    sorted([sq.u0 + 1.4, uL, ...doorU, uR, sq.u1 - 1.4]).map(u => [u, vE]),
    yF,
    { type: 'square', width: 1.4, dens: [35, 5] }
  );
  for (const u of doorU)
    G.line(
      [
        [u, vE],
        [u, vN]
      ],
      yF,
      { width: 2 }
    );
  // down the square's two sides from the street front to the basilica (with the stairs' ways out, below)
  const sideV = { '-1': [vS, sq.v0 + 1.2, vE], 1: [vS, sq.v0 + 1.2, vE] };
  /* the street front's colonnade: along its middle, out down the steps to the street every fourth bay */
  const fu = [-U + 1.4, U - 1.4, uL, uR];
  for (let k = 1; k < nC; k += 4) fu.push(-U + sp * k);
  G.line(
    sorted(fu).map(u => [u, vS]),
    yF,
    { width: 2, dens: col }
  );
  for (let k = 1; k < nC; k += 4) G.door(G.node(-U + sp * k, vS, yF), -U + sp * k, -V, 0, -1, { width: 2 });
  /* the four stairs in the corners of the end colonnades, up to the upper floor; the upper floor all round */
  const SR = o.SR,
    Lw = o.Lw,
    bw = o.bw,
    nF = o.nF,
    rz = o.rz,
    tTop = Lw + (nF - 1) * SR,
    yLand = yF + nF * rz,
    // the upper floor: the middle of the street front's, and of each end's between the rail and the back wall
    dUp = (U - (U - pw + 0.7 + 0.34) + T) / 2, // distance in from the end wall
    vUp = -V + pw / 2;
  const heads = { '-1': [], 1: [] };
  for (const [c0, sgn, side] of [
    [sq.v0, 1, -1],
    [Vb, -1, -1],
    [sq.v0, 1, 1],
    [Vb, -1, 1]
  ]) {
    // frame of the stair: s along v from the corner c0 toward sgn, e in from the end wall (u = side * U)
    const S = t => c0 + sgn * t,
      D = e => side * U - side * e,
      e1 = T + bw / 2, // the flight along the wall
      e2 = T + bw + 0.25 + bw / 2, // the flight on the square's side
      yTop = yF + 2 * nF * rz;
    // the first flight toward the corner, the landing, the second flight back along the wall
    G.line(
      [
        [D(e2), S(tTop + 0.9)],
        [D(e2), S(tTop + 0.1)]
      ],
      yF,
      { width: 1.2, dens: col, tol: 0.4 }
    );
    G.edge(G.node(D(e2), S(tTop + 0.1), yF), G.node(D(e2), S(Lw + 0.15), yLand - rz), { type: 'stair', width: 1.2 });
    G.line(
      [
        [D(e2), S(Lw + 0.15)],
        [D(e2), S(Lw / 2)]
      ],
      yLand - rz,
      { type: 'stair', width: 1.2 }
    );
    G.edge(G.node(D(e2), S(Lw / 2), yLand - rz), G.node(D(e1), S(Lw / 2), yLand), { type: 'stair', width: 1.2 });
    G.edge(G.node(D(e1), S(Lw / 2), yLand), G.node(D(e1), S(Lw + 0.15), yLand + rz), { type: 'stair', width: 1.2 });
    G.edge(G.node(D(e1), S(Lw + 0.15), yLand + rz), G.node(D(e1), S(tTop + SR), yTop), { type: 'stair', width: 1.2 });
    G.line(
      [
        [D(e1), S(tTop + SR)],
        [D(e1), S(tTop + 0.9)]
      ],
      yUp,
      { width: 1.2, dens: up, tol: 0.4 }
    );
    // the foot: out between the end colonnade's columns onto the square's side lane (routed round them)
    const gs = S(tTop + 2.4),
      uq = side < 0 ? uL : uR;
    G.line(
      [
        [D(e2), S(tTop + 0.9)],
        [uq, gs]
      ],
      yF,
      { width: 1.2, dens: col, pad: 4 }
    );
    sideV[side].push(gs);
    // the head: onto the upper floor's middle
    const uM = side * (U - dUp);
    G.line(
      [
        [D(e1), S(tTop + 0.9)],
        [uM, S(tTop + 0.9)]
      ],
      yUp,
      { width: 1.2, dens: up }
    );
    heads[side].push([S(tTop + 0.9), c0 === sq.v0]);
  }
  for (const side of [-1, 1])
    G.line(
      sorted(sideV[side]).map(v => [side < 0 ? uL : uR, v]),
      yF,
      { type: 'square', width: 1.2, dens: [35, 5], pad: 8 }
    );
  for (const side of [-1, 1]) {
    const uM = side * (U - dUp),
      hs = heads[side].map(h => h[0]);
    if (side < 0) G.line([[uM, vUp], ...sorted([...hs, Vb - 1.2]).map(v => [uM, v])], yUp, { width: 1.4, dens: up });
    else {
      // either side of the gate
      G.line([[uM, vUp], ...sorted([...hs.filter(v => v < vT), vT - gw - 1.2]).map(v => [uM, v])], yUp, {
        width: 1.4,
        dens: up
      });
      G.line(
        sorted([vT + gw + 1.2, ...hs.filter(v => v > vT), Vb - 1.2]).map(v => [uM, v]),
        yUp,
        { width: 1.4, dens: up }
      );
    }
  }
  G.line(
    [
      [-(U - dUp), vUp],
      [0, vUp],
      [U - dUp, vUp]
    ],
    yUp,
    { width: 1.8, dens: up }
  );
  lifeCommit(G, { interior: [30, 4], stair: [15, 2], door: [30, 4], square: [35, 5] });
}

/* ---------------- the baths (62-baths.js): pt as there, the street toward -v ---------------- */
function lifeBaths(pt, yF, yG) {
  const c = pt(0, 0),
    G = lifePlan('baths', pt, zoneTypeAt(c[0], c[1]) || ZT.PLAZA, c),
    L = (pts, y, o) => G.line(pts, y, Object.assign({ width: 1.6 }, o));
  // the portico, the entrance hall, into the cold hall
  L(
    [
      [0, -36.5],
      [0, -29],
      [0, -19.5]
    ],
    yF,
    { width: 2.4 }
  );
  G.door(G.node(0, -36.5, yF), 0, -38.6, 0, -1, { width: 1.4 });
  // the changing rooms either side, and their doors into the cold hall
  for (const s of [-1, 1]) {
    L(
      [
        [0, -29],
        [s * 5, -28.8],
        [s * 11, -28.8],
        [s * 15.5, -28.8],
        [s * 15.5, -19.5]
      ],
      yF
    );
  }
  // round the atrium pool, outside its columns
  const ring = [
    [-18.5, -19.5],
    [-15.5, -19.5],
    [0, -19.5],
    [15.5, -19.5],
    [18.5, -19.5],
    [18.5, -9],
    [18.5, 0.75],
    [2.2, 0.75],
    [0, 0.75],
    [-2.2, 0.75],
    [-18.5, 0.75],
    [-18.5, -9],
    [-18.5, -19.5]
  ];
  L(ring, yF, { width: 2 });
  // out to the exercise court and the bar, through the side doors
  L(
    [
      [-18.5, -9],
      [-27, -9],
      [-36.25, -9],
      [-36.25, -20],
      [-36.6, -29.6]
    ],
    yF,
    { width: 1.4 }
  );
  G.door(G.node(-36.6, -29.6, yF), -36.9, -31, 0, -1, { width: 1.4 });
  L(
    [
      [18.5, -9],
      [27, -9],
      [38, -9],
      [38, -28.5]
    ],
    yF
  );
  G.door(G.node(38, -28.5, yF), 38, -31, 0, -1, { width: 2 });
  L(
    [
      [38, -9],
      [46, -2]
    ],
    yF
  );
  // the warm room, the sauna, the hot room
  L(
    [
      [0, 0.75],
      [0, 6.3],
      [-6.5, 6.3],
      [-6.5, 9.2],
      [-14, 9.2]
    ],
    yF
  );
  L(
    [
      [0, 6.3],
      [6.5, 6.3],
      [6.5, 11.4],
      [0, 11.4],
      [0, 16]
    ],
    yF
  );
  L(
    [
      [-6.5, 9.2],
      [-6.5, 11.4],
      [0, 11.4]
    ],
    yF,
    { width: 1.4 }
  );
  {
    const N = 12,
      R = 8,
      pts = [];
    for (let i = 0; i <= N; i++) {
      const a = -Math.PI / 2 + (i / N) * 2 * Math.PI;
      pts.push([+(Math.cos(a) * R).toFixed(3), +(24 + Math.sin(a) * R).toFixed(3)]);
    }
    L(pts, yF);
    G.spot('gather', 0, 24, yF, { n: 7, r: 6.2 });
  }
  // the stairs along the back wall, up to the gallery round the void, the lounge and the library
  for (const s of [-1, 1]) {
    L(
      [
        [s * 2.2, 0.75],
        [s * 2.2, 3.55],
        [s * 2.9, 3.55]
      ],
      yF,
      { width: 1.2, tol: 0.4 }
    );
    G.edge(G.node(s * 2.9, 3.55, yF), G.node(s * 13, 3.55, yG), { type: 'stair', width: 1.4 });
    L(
      [
        [s * 13, 3.55],
        [s * 13.6, 3.55],
        [s * 19, 3.55],
        [s * 19, 0.75]
      ],
      yG,
      { width: 1.4 }
    );
  }
  L(
    [
      [-19, 0.75],
      [-19, -9],
      [-19, -20],
      [0, -20],
      [19, -20],
      [19, -9],
      [19, 0.75],
      [-19, 0.75]
    ],
    yG,
    { width: 1.8 }
  );
  L(
    [
      [0, -20],
      [0, -27],
      [-14, -29]
    ],
    yG
  );
  L(
    [
      [0, -27],
      [14, -29]
    ],
    yG
  );
  L(
    [
      [19, -9],
      [28, -9],
      [40, -9]
    ],
    yG
  );
  // people standing about: in the court, at the bar, in the library, at the atrium pool
  G.spot('stand', -40, -2, yF, { n: 3 });
  G.spot('stand', -30, -20, yF, { n: 2 });
  G.spot('stand', 44, -20, yF, { n: 3 });
  G.spot('stand', 32, -2, yF, { n: 2 });
  G.spot('stand', 44, -2, yG, { n: 2 });
  G.spot('stand', -11.7, -9, yF, { n: 2 });
  lifeCommit(G, { interior: [22, 3], stair: [12, 1], door: [25, 3] });
}

/* ---------------- the pool hall (63-pool-hall.js): pt as there ----------------
   A grid of walks between the columns (the pools and tubs cut it where they lie), the stairs up to the four decks,
   people round the hot tubs and on the decks. */
function lifePoolHall(pt, yF, yD, POOLH) {
  const c = pt(0, 0),
    G = lifePlan('poolhall', pt, zoneTypeAt(c[0], c[1]) || ZT.PLAZA, c),
    // the middles of the bays between the columns (a node in the water moves out of it; walks go round the pools)
    US = [-45.5, -32.5, -19.5, -6.5, 6.5, 19.5, 32.5, 45.5],
    VS = [-29.2, -17.5, -5.8, 5.8, 17.5, 29.2];
  G.snap = new Set();
  for (const v of VS) for (const u of US) G.snap.add(G.node(u, v, yF));
  for (const v of VS)
    for (let i = 0; i + 1 < US.length; i++)
      G.edge(G.node(US[i], v, yF), G.node(US[i + 1], v, yF), { width: 1.2, pad: 8 });
  for (const u of US)
    for (let j = 0; j + 1 < VS.length; j++)
      G.edge(G.node(u, VS[j], yF), G.node(u, VS[j + 1], yF), { width: 1.2, pad: 8 });
  // in at the front: the middle of the front grid line
  G.line(
    [
      [-6.5, -29.2],
      [0, -29.2],
      [6.5, -29.2]
    ],
    yF,
    { width: 1.6 }
  );
  for (const u of [-6.5, 6.5]) G.edge(G.node(0, -33, yF), G.node(u, -29.2, yF), { width: 1.4, pad: 5 });
  G.door(G.node(0, -33, yF), 0, -35, 0, -1, { width: 2.4 });
  // the decks
  for (const D of POOLH.decks) {
    const [u0, u1, v0, v1] = D.r,
      [sx, sa, sd, c0, c1] = D.stair,
      cm = (c0 + c1) / 2,
      at = (a, cc) => (sx ? [cc, a] : [a, cc]),
      foot = at(sa - sd * 0.9, cm),
      low = at(sa - sd * 0.1, cm),
      top = at(sa + sd * 6.6, cm),
      [ge, g0, g1] = D.gap,
      g = (g0 + g1) / 2,
      entry = ge === 0 ? [g, v0 + 1.3] : ge === 1 ? [g, v1 - 1.3] : ge === 2 ? [u0 + 1.3, g] : [u1 - 1.3, g];
    const f = G.node(foot[0], foot[1], yF),
      t = G.node(top[0], top[1], yD);
    G.edge(f, G.node(low[0], low[1], yF), { width: 1.4, tol: 0.4 });
    G.edge(G.node(low[0], low[1], yF), t, { type: 'stair', width: 1.4 });
    G.edge(t, G.node(entry[0], entry[1], yD), { width: 0.9, tol: 0.4 });
    // the foot to the two nearest grid nodes
    const near = [];
    for (const u of US) for (const v of VS) near.push([Math.hypot(u - foot[0], v - foot[1]), u, v]);
    near.sort((p, q) => p[0] - q[0]);
    for (const [, u, v] of near.slice(0, 2)) G.edge(f, G.node(u, v, yF), { width: 1.4 });
    // across the deck to its corners
    const e = G.node(entry[0], entry[1], yD);
    for (const q of [
      [u0 + 1.5, v0 + 1.5],
      [u1 - 1.5, v0 + 1.5],
      [u1 - 1.5, v1 - 1.5],
      [u0 + 1.5, v1 - 1.5]
    ])
      G.edge(e, G.node(q[0], q[1], yD), { width: 1.4 });
    const m = [(u0 + u1) / 2, (v0 + v1) / 2];
    G.spot('stand', m[0] + (m[0] < 0 ? 3 : -3), m[1] + (m[1] < 0 ? 2.5 : -2.5), yD, { n: 2 });
  }
  // round the hot tubs
  POOLH.tubs.forEach((t, i) => {
    if (i % 2 === 0) G.spot('gather', t[0], t[1], yF, { n: 4, r: t[2] + 1.3 });
  });
  lifeCommit(G, { interior: [18, 2], stair: [10, 1], door: [25, 3] });
}
