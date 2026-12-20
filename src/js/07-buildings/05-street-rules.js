  /* ===== Street rules: the one place that says what a building may do to its street =====
     Anything a building puts in front of its own wall line (a portico, a gallery, an arcade, whatever comes next) asks
     here first, so a rule is made once and holds for every shade and every part:
       narrowFront(x, z)              is this place on an alley or a walkway?
       mayBuildOut(pt, u0, u1, reach) may this front be built out `reach` metres over the pavement?
                                      (not on an alley, not into a carriageway, not at a kerb bay of the flying craft, not where a hill stair has its small buildings)
       pavementY(pt, u, v, yF)        the height to stand something on the pavement at (u, v), never above the floor yF
     Nicolas's rule: no columns or piers in alleys. A portico each side would leave a 4 m alley 1.4 m wide.
     `npm run streets` walks the whole city and lists every place where something stands in the road all the same. */
  let frontGrid = null;
  const roadSamples = (x, z, test) => {
    if (!frontGrid) {
      frontGrid = new Map();
      for (const q of W3.profiles || []) {
        const half = q.p.kind === 'rail' ? 0 : KINDS[q.p.kind].road / 2;
        if (!half || (q.p.level || 'ground') !== 'ground') continue;
        const sm = q.pr.sm,
          thin = q.p.kind === 'alley' || q.p.kind === 'foot';
        for (let i = 0; i < sm.n; i++) {
          const k = ((sm.x[i] / 8) | 0) * 4096 + ((sm.y[i] / 8) | 0);
          let l = frontGrid.get(k);
          if (!l) frontGrid.set(k, (l = []));
          l.push([sm.x[i], sm.y[i], half, thin]);
        }
      }
    }
    const cx = (x / 8) | 0,
      cz = (z / 8) | 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const l = frontGrid.get((cx + a) * 4096 + cz + b);
        if (l) for (const s of l) if (test((s[0] - x) ** 2 + (s[1] - z) ** 2, s)) return true;
      }
    return false;
  };
  // inside the megastructure (GROUND_OVR) the streets are the deck's own: no rule there
  const narrowFront = (x, z) => GROUND_OVR === null && roadSamples(x, z, (d2, s) => s[3] && d2 < 4.5 * 4.5);
  const inCarriageway = (x, z) => GROUND_OVR === null && roadSamples(x, z, (d2, s) => d2 < (s[2] - 0.5) ** 2);
  // within the carriageway as the street check sees it (0.3 m inside the kerb)
  const inRoadStrip = (x, z) => GROUND_OVR === null && roadSamples(x, z, (d2, s) => d2 < (s[2] - 0.3) ** 2);
  const mayBuildOut = (pt, u0, u1, reach) => {
    if (GROUND_OVR !== null) return true;
    for (const t of [0.5, 0.25, 0.75]) if (narrowFront(...pt(u0 + (u1 - u0) * t, -1))) return false;
    // small buildings stand there (71-hill-rooms.js); looked for every 1.5 m, at the wall and where the columns would stand
    // (three looks along a long front missed a room, and a portico column stood in a home's doorway: stair walk, 18 Dec 2026)
    for (let i = 0, n = Math.max(2, Math.ceil((u1 - u0) / 1.5)); i <= n; i++)
      for (const v of [-1, -reach + 0.4]) {
        const q = pt(u0 + ((u1 - u0) * i) / n, v);
        if (hillStripAt(...q, 0.6) || zigIn(...q)) return false; // nor on zigzag stairs (01-map/zigzag-stairs.js)
      }
    if (bayFront(pt, u0, u1)) return false; // the flying craft set down there (12-craft-spots.js)
    const n = Math.max(2, Math.ceil((u1 - u0) / 3));
    for (let i = 0; i <= n; i++) if (inCarriageway(...pt(u0 + ((u1 - u0) * i) / n, -reach))) return false;
    return true;
  };
  const pavementY = (pt, u, v, yF) => {
    if (GROUND_OVR !== null) return yF;
    const q = pt(u, v),
      l = levelYAt(q[0], q[1]),
      y = l === null ? hAt(q[0], q[1]) : l;
    return Math.min(yF, Math.max(y, yF - 6));
  };
