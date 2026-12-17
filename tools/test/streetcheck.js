/* Street checks: rules about the streets, tested with the game's own collision and geometry, nothing drawn.
   Run by tools/test/streets.py inside the page after the world is built. Every fault is
   { rule, id, x, z, y, yaw, note }: x z y yaw is a place to stand and look at it.

   passable  every street, alley and walkway on the ground can be walked from one end to the other (a lift tower's
             stretch counts as climbed: its ramp is open)
   jolt      and without being thrown up more than 0.9 m at once
   straight  a stair (25 to 45 %, straight flights) can be climbed by simply holding W: some line along the road, a
             body wide, is free from one end of the piece to the other
   inroad    nothing built stands in the carriageway of an alley, walkway or street
   floating  no column starts in the air, or is buried to more than half its height
*/
window.streetChecks = opt => {
  const faults = [],
    STEP = 0.25,
    SEG = 24,
    KOK = { street: 1, alley: 1, foot: 1 },
    stats = { roads: 0, metres: 0, columns: 0 };
  const inBox = (x, z) => !opt.box || (x >= opt.box[0] && x < opt.box[2] && z >= opt.box[1] && z < opt.box[3]);
  const at = (o, s) => {
    const m = o.pr.sm;
    let i = 0;
    let lo = 0,
      hi = m.n - 1;
    while (hi - lo > 1) {
      const k = (lo + hi) >> 1;
      if (m.s[k] <= s) lo = k;
      else hi = k;
    }
    i = lo;
    const t = (s - m.s[i]) / (m.s[i + 1] - m.s[i] || 1);
    return {
      x: m.x[i] + (m.x[i + 1] - m.x[i]) * t,
      z: m.y[i] + (m.y[i + 1] - m.y[i]) * t,
      nx: m.nx[i],
      nz: m.ny[i],
      y: o.pr.d[i] + (o.pr.d[i + 1] - o.pr.d[i]) * t
    };
  };
  const roads = W3.profiles.filter(o => KOK[o.p.kind] && (o.p.level || 'ground') === 'ground' && o.pr.sm.len > 12);
  // the pieces of road, in order of the 400 m tile they lie in, so each tile is built once
  const segs = [];
  for (const o of roads) {
    stats.roads++;
    const L = o.pr.sm.len;
    for (let s = 2; s < L - 4; s += SEG) {
      const e = Math.min(L - 2, s + SEG + 8), // the pieces overlap, so a blockage at a joint is not missed
        a = at(o, (s + e) / 2);
      if (inBox(a.x, a.z)) segs.push({ o, s, e, t: ((a.x / 400) | 0) * 64 + ((a.z / 400) | 0), a });
    }
  }
  segs.sort((p, q) => p.t - q.t || p.a.z - q.a.z);
  const near = (x, z, r) => {
    for (const t of W3.tiles) {
      t.reach0 = t.reach0 || t.reach;
      if (t.group && tileDist(t, x, z) > 450) tileDrop(t);
      else if (!t.group && tileDist(t, x, z) < r) {
        tileBuild(t);
        tileCheck(t);
      }
    }
  };
  /* ---- things standing in the road: every corner of every tile mesh between ankle and head height ---- */
  const cell = new Map();
  for (const o of roads) {
    const m = o.pr.sm;
    for (let i = 0; i < m.n - 1; i++) {
      const k = ((m.x[i] / 8) | 0) * 1024 + ((m.y[i] / 8) | 0);
      let l = cell.get(k);
      if (!l) cell.set(k, (l = []));
      l.push([o, i]);
    }
  }
  // the height of the road whose strip (or the house front just behind it) this place lies in, or null
  const nearRoad = (x, z) => {
    let y = null,
      bd = Infinity;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const [o, i] of cell.get((((x / 8) | 0) + a) * 1024 + ((z / 8) | 0) + b) || []) {
          const K = KINDS[o.p.kind],
            d = Math.hypot(o.pr.sm.x[i] - x, o.pr.sm.y[i] - z);
          if (d < K.road / 2 + (K.walk || 0) + 0.6 && d < bd) {
            bd = d;
            y = o.pr.d[i];
          }
        }
    return y;
  };
  const hits = new Map();
  const colSeen = new Set(),
    meshSeen = new Set(),
    // what ends a dead end (82-dead-ends.js) stands in the road's last metres on purpose
    ends = deadEnds(true);
  const tileCheck = t => {
    if (meshSeen.has(t.id)) return;
    meshSeen.add(t.id);
    const matName = new Map();
    for (const g of ['wall', 'roof']) for (const k in W3.mats[g]) matName.set(W3.mats[g][k], k);
    t.group.traverse(me => {
      if (!me.isMesh || me.isInstancedMesh || !me.geometry.attributes.position) return;
      const p = me.geometry.attributes.position.array,
        name = matName.get(me.material) || '?';
      if (/^(lat|vs|trades|st\d|holo|vine|iron|neon)/.test(name)) return;
      for (let i = 0; i < p.length; i += 3) point(p[i], p[i + 1], p[i + 2], name);
    });
    for (const c of W3.rcols) {
      const ck = c[0].toFixed(1) + ',' + c[1].toFixed(1);
      if (colSeen.has(ck)) continue; // a tile built a second time
      colSeen.add(ck);
      stats.columns++;
      if (!inBox(c[0], c[1])) continue;
      const rd = nearRoad(c[0], c[1]);
      if (rd === null || c[2] > rd + 4 || c[2] < rd - 4) continue; // a roof's or a terrace's own column
      const g = surfaceAt(c[0] + c[4] * 1.6, c[1], c[2] + 0.4),
        g2 = surfaceAt(c[0] - c[4] * 1.6, c[1], c[2] + 0.4),
        gap = c[2] - Math.max(g, g2);
      if (gap > 0.35)
        faults.push({ rule: 'floating', id: '', x: c[0], z: c[1], y: Math.max(g, g2), note: `column starts ${gap.toFixed(1)} m up` });
    }
  };
  const point = (x, y, z, name) => {
    const cx = (x / 8) | 0,
      cz = (z / 8) | 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const l = cell.get((cx + a) * 1024 + cz + b);
        if (!l) continue;
        for (const [o, i] of l) {
          const m = o.pr.sm,
            dx = m.x[i + 1] - m.x[i],
            dz = m.y[i + 1] - m.y[i],
            L2 = dx * dx + dz * dz || 1,
            u = ((x - m.x[i]) * dx + (z - m.y[i]) * dz) / L2;
          if (u < 0 || u > 1) continue;
          const d = Math.abs((x - m.x[i]) * dz - (z - m.y[i]) * dx) / Math.sqrt(L2);
          if (d > KINDS[o.p.kind].road / 2 - 0.35) continue;
          const yr = o.pr.d[i] + (o.pr.d[i + 1] - o.pr.d[i]) * u;
          if (y < yr + 0.5 || y > yr + 2.2) continue;
          const s = m.s[i] + u * Math.sqrt(L2);
          if (s < 3 || s > m.len - 3) continue; // a junction's own corner
          if (hillStripAt(x, z, 0.5)) continue; // the small buildings beside a hill stair; 'straight' guards the rest
          if (ends.some(q => (q.x - x) ** 2 + (q.y - z) ** 2 < 256)) continue;
          const k = o.p.id + ':' + Math.round(s / 12);
          const h = hits.get(k) || { o, s, x, z, n: 0, names: {} };
          h.n++;
          h.names[name] = (h.names[name] || 0) + 1;
          hits.set(k, h);
        }
      }
  };
  /* ---- can it be walked: a flood fill over the strip from the low end of the piece to the high end ---- */
  const flood = (o, s, e, half, rise) => {
    const A = at(o, s),
      B = at(o, e),
      up = B.y >= A.y,
      S0 = up ? s : e,
      S1 = up ? e : s,
      seen = new Set(),
      q = [];
    const c = at(o, S0);
    for (let v = -half + 0.4; v <= half - 0.4; v += STEP) {
      const x = c.x + c.nx * v,
        z = c.z + c.nz * v,
        y = surfaceAt(x, z, c.y + 1);
      if (Math.abs(y - c.y) < 2.6 && !wallAt(x, z, y)) q.push([x, z, y]);
    }
    if (!q.length) return { ok: true, skip: true }; // starts inside something else (a junction, a landmark)
    const g = at(o, S1),
      back = at(o, up ? e - 1 : s + 1),
      gl = Math.hypot(g.x - back.x, g.z - back.z) || 1,
      dirx = (g.x - back.x) / gl,
      dirz = (g.z - back.z) / gl,
      mid = at(o, (s + e) / 2),
      lim = (e - s) / 2 + half + 3;
    let best = 1e9,
      bp = q[0];
    for (let h = 0; h < q.length && h < 40000; h++) {
      const [x, z, y] = q[h],
        d = Math.hypot(x - g.x, z - g.z);
      if (d < best) {
        best = d;
        bp = q[h];
      }
      // over the line across the road at the far end
      if (d < half + 1 && (x - g.x) * dirx + (z - g.z) * dirz > -0.3 && Math.abs(y - g.y) < 2.6) return { ok: true };
      for (const [a, b] of [
        [STEP, 0],
        [-STEP, 0],
        [0, STEP],
        [0, -STEP]
      ]) {
        const nx = x + a,
          nz = z + b,
          k = Math.round(nx / STEP) * 100003 + Math.round(nz / STEP);
        if (seen.has(k) || Math.hypot(nx - mid.x, nz - mid.z) > lim) continue;
        if (wallAt(nx, nz, y)) continue;
        const ny = surfaceAt(nx, nz, y);
        if (ny < y - 2.5 || ny > y + rise) continue;
        seen.add(k);
        q.push([nx, nz, ny]);
      }
    }
    return { ok: false, bp, left: best, g };
  };
  const stuck = new Map();
  for (const sg of segs) {
    near(sg.a.x, sg.a.z, 45);
    const K = KINDS[sg.o.p.kind],
      half = K.road / 2 + (K.walk || 0);
    stats.metres += sg.e - sg.s;
    {
      const pts = [];
      for (let s = sg.s; s < sg.e; s += STEP) {
        const g = Math.abs(at(sg.o, Math.min(sg.e, s + 2)).y - at(sg.o, Math.max(sg.s, s - 2)).y) / (Math.min(sg.e, s + 2) - Math.max(sg.s, s - 2));
        if (g >= 0.26 && g <= 0.44) pts.push(at(sg.o, s));
      }
      if (pts.length * STEP >= 9) {
        stats.stairs = (stats.stairs || 0) + Math.round(pts.length * STEP);
        let best = null;
        for (let v = 0; v <= half - 0.5 && (!best || best.n); v += 0.5)
          for (const q of v ? [v, -v] : [0]) {
            let n = 0,
              p0 = null;
            for (const p of pts) {
              const x = p.x + p.nx * q,
                z = p.z + p.nz * q;
              if (bodyHit(x, z, surfaceAt(x, z, p.y + 1))[0]) {
                n++;
                p0 = p0 || [x, z, p];
              }
            }
            if (!best || n < best.n) best = { n, p0 };
          }
        if (best.n)
          faults.push({ rule: 'straight', id: sg.o.p.id, x: best.p0[0], z: best.p0[1], y: best.p0[2].y, yaw: 0, note: `${sg.o.p.kind}, no straight way up at ${Math.round(sg.s)} m (${(best.n * STEP).toFixed(1)} m in the way)` });
      }
    }
    // the game lifts you to the ground however high it jumps; a rise of more than 0.9 m in a quarter of a metre is a jolt
    let r = flood(sg.o, sg.s, sg.e, half, 0.9);
    if (r.ok) continue;
    r.jolt = flood(sg.o, sg.s, sg.e, half, 1e9).ok;
    const k = sg.o.p.id;
    if (!stuck.has(k)) stuck.set(k, []);
    stuck.get(k).push({ ...r, sg });
  }
  for (const [id, l] of stuck) {
    const r = l.find(q => !q.jolt) || l[0],
      yaw = Math.atan2(r.g.z - r.bp[1], r.g.x - r.bp[0]),
      fx = r.bp[0] + Math.cos(yaw) * 0.5,
      fz = r.bp[1] + Math.sin(yaw) * 0.5,
      w = wallAt(fx, fz, r.bp[2]);
    faults.push({
      rule: r.jolt ? 'jolt' : 'passable',
      id,
      x: r.bp[0],
      z: r.bp[1],
      y: r.bp[2],
      yaw,
      note:
        `${r.sg.o.p.kind}, ${l.length} piece(s) ${r.jolt ? 'only walkable with a sudden jump' : 'cannot be walked up'}, grade ${Math.round((100 * Math.abs(at(r.sg.o, r.sg.e).y - at(r.sg.o, r.sg.s).y)) / (r.sg.e - r.sg.s))} %` +
        (w ? `, stopped by something ${(w.y1 - r.bp[2]).toFixed(1)} m high` : '')
    });
  }
  const byRoad = new Map();
  for (const h of hits.values()) if (h.n >= 4) byRoad.set(h.o.p.id, [...(byRoad.get(h.o.p.id) || []), h]);
  for (const [id, l] of byRoad) {
    l.sort((a, b) => b.n - a.n);
    const h = l[0],
      c = at(h.o, Math.max(0, h.s - 7)),
      top = Object.entries(h.names)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(a => a[0])
        .join(' ');
    if (inBox(h.x, h.z))
      faults.push({ rule: 'inroad', id, x: c.x, z: c.z, y: c.y, yaw: Math.atan2(h.z - c.z, h.x - c.x), mat: top, note: `${h.o.p.kind}, ${l.length} place(s), made of ${top}` });
  }
  return { faults, stats };
};
