/* What a walker can do, inside the page: window.WALK. Used by walk_server.py (no graphics card) and by tools/gpu. */
(() => {
  const road = (x, z) => { let b = null, bd = 1e9; for (const o of W3.profiles) { const m = o.pr.sm; for (let i = 0; i < m.n; i += 2) { const d = Math.hypot(m.x[i] - x, m.y[i] - z); if (d < bd) { bd = d; b = o.p; } } } return b && { road: b.kind, id: b.id, dist: +bd.toFixed(1) }; };
  const P = W3.player, tiles = () => { W3.tileSync = true; tilesUpdate(P.x, P.z, true); };
  const walk = m => { P.flying = false; W3.keys.clear(); W3.keys.add('w'); let done = 0, still = 0;
    for (let i = 0; i < m * 10 && done < m; i++) { const x = P.x, z = P.z; stepWalk(0.055); const d = Math.hypot(P.x - x, P.z - z); done += d; if (d < 0.02) { if (++still > 8) break; } else still = 0; }
    W3.keys.clear(); for (let i = 0; i < 60; i++) stepWalk(0.05); return { walked: +done.toFixed(1), blocked: done < m - 0.5 }; };
  const vehs = (kind, line) => kind === 'train' ? W3.trains : kind === 'tram' ? W3.trams || [] : kind === 'ferry' ? (W3.boats || []).filter(t => t.id === 900) : kind === 'boat' ? (W3.boats || []).filter(t => t.id !== 900) : (W3.metro || []).filter(t => !line || t.line === line);
  const tick = dt => { const v = W3.ride.kmh / 3.6; for (const t of W3.trains) stepTrain(t, dt, v); for (const m of W3.movers || []) m(dt); if (W3.ride.aboard) stepRide(0); };
  const rinfo = () => { const R = W3.ride, t = R.train; if (!t) return { aboard: false }; const g = t.cars[R.car]; return { aboard: R.aboard, kind: t.kind, line: t.line, car: R.car, at: [Math.round(g.position.x), Math.round(g.position.z), +g.position.y.toFixed(1)], v: +(t.speed ?? t.v ?? 0).toFixed(1), doors: +(t.doors || 0).toFixed(2) }; };
  window.WALK = {
    goto: (x, z, y) => { W3.ride.aboard = false; W3.ride.train = null; P.x = x; P.z = z; P.vy = 0; P.pitch = 0; tiles(); if (y == null) { P.flying = false; P.y = surfaceAt(x, z, Math.max(hAt(x, z), levelYAt(x, z) ?? -99) + 1); } else { P.y = y; P.flying = true; } },
    face: (x, z) => { P.yaw = Math.atan2(z - P.z, x - P.x); },
    yaw: v => { P.yaw = v; }, turn: v => { P.yaw += (v * Math.PI) / 180; }, pitch: v => { P.pitch = v; },
    hour: v => { S.sun = v; setSun(v); syncSun(); },
    walk: m => { tiles(); return walk(m); },
    walkto: (x, z) => { tiles(); P.yaw = Math.atan2(z - P.z, x - P.x); return walk(Math.hypot(x - P.x, z - P.z)); },
    pos: (x, z, y, yaw, pitch, h) => { W3.ride.aboard = false; W3.ride.train = null; P.x = x; P.z = z; P.y = y; P.yaw = yaw; P.pitch = pitch; P.vy = 0; P.flying = true; WALK.hour(h); },
    draft: () => { W3.sun.castShadow = false; for (const t of W3.tiles) { t.reach0 = t.reach0 || t.reach; t.reach = 150; if (t.group && tileDist(t, P.x, P.z) > 250) tileDrop(t); } },
    full: () => { W3.sun.castShadow = true; for (const t of W3.tiles) t.reach = t.reach0 || t.reach; },
    draw: () => { tiles(); if (W3.ride.aboard) stepRide(0); else stepWalk(0); crowdStep(0.033); W3.running = true; W3.last = performance.now(); frame(performance.now() + 33); W3.running = false; },
    // riding: catch kind [line] [x z r] waits (game time) for a vehicle standing with open doors, near x z if given,
    // and walks in at a door from the platform; ride s runs everything for s seconds; rlook yaw pitch looks round
    // inside (relative to the car); sit; alight waits for open doors and walks out
    catch: (kind, line, x, z, r) => { const R = W3.ride; R.aboard = false; R.train = null; let found = null, i = 0;
      for (; i < 9000 && !found; i++) { tick(0.1); found = vehs(kind, line).find(t => t.doors > 0.95 && t.wait > 3 && (x == null || t.cars.some(g => Math.hypot(g.position.x - x, g.position.z - z) < (r || 80)))); }
      if (!found) return { error: 'no ' + kind + ' with open doors in ' + i / 10 + ' s' };
      const t = found, k = Math.max(0, t.cars.findIndex(g => g.userData.tpl.doors.length)), g = t.cars[k], tp = g.userData.tpl, D = tp.D, sd = t.doorSide || 1, d = tp.doors[0];
      g.updateMatrixWorld(); const p = new THREE.Vector3(d, D.FY, sd * (D.OW + 1.2)); g.localToWorld(p); const q = new THREE.Vector3(d, D.FY, 0); g.localToWorld(q);
      P.x = p.x; P.z = p.z; P.y = surfaceAt(p.x, p.z, p.y + 0.3); P.flying = false; P.vy = 0; P.yaw = Math.atan2(q.z - p.z, q.x - p.x); P.pitch = 0;
      const feet = P.y; t.wait = Math.max(t.wait, 20); W3.keys.clear(); W3.keys.add('w');
      for (let j = 0; j < 60 && !R.aboard; j++) stepWalk(0.05);
      W3.keys.clear(); if (R.aboard) { for (let j = 0; j < 12; j++) stepRide(0.05); R.yaw = 0; R.pitch = 0; stepRide(0); }
      return { waited: i / 10, line: t.line || t.kind, vehicle: [Math.round(g.position.x), Math.round(g.position.z), +g.position.y.toFixed(1)], platformFeet: +feet.toFixed(2), doorFloor: +p.y.toFixed(2), aboard: R.aboard }; },
    ride: s => { for (let i = 0; i < s * 10; i++) tick(0.1); return rinfo(); },
    rlook: (yaw, pitch) => { const R = W3.ride; R.yaw = yaw; R.pitch = pitch || 0; R.seat = -1; stepRide(0); return rinfo(); },
    sit: () => { W3.keys.clear(); W3.keys.add('e'); W3.ride.eHeld = false; stepRide(0); W3.keys.clear(); stepRide(0); return rinfo(); },
    alight: () => { const R = W3.ride, t = R.train; if (!t || !R.aboard) return { error: 'not aboard' }; let i = 0;
      for (; i < 3000 && !(t.doors > 0.95 && t.wait > 2); i++) tick(0.1);
      const tp = t.cars[R.car].userData.tpl, ci = t.cars.findIndex(g => g.userData.tpl.doors.length); if (!tp.doors.length && ci >= 0) R.car = ci;
      const tq = t.cars[R.car].userData.tpl, sd = t.doorSide || 1; R.seat = -1; R.x = tq.doors[0]; R.z = 0; R.yaw = sd > 0 ? Math.PI / 2 : -Math.PI / 2; R.pitch = 0;
      t.wait = Math.max(t.wait, 10); W3.keys.clear(); W3.keys.add('w'); R.offTime = 0;
      for (let j = 0; j < 80 && R.aboard; j++) stepRide(0.05);
      W3.keys.clear(); const y0 = P.y; for (let j = 0; j < 40; j++) stepWalk(0.05);
      return { waited: i / 10, off: !R.aboard, drop: +(y0 - P.y).toFixed(2), feet: +P.y.toFixed(2) }; },
    js: src => ({ value: (0, eval)(src) }), // test runs only: evaluate an expression in the page
    state: () => ({ ride: W3.ride.aboard ? rinfo() : undefined, pos: [P.x.toFixed(1), P.z.toFixed(1), P.y.toFixed(1), P.yaw.toFixed(2), P.pitch.toFixed(2), S.sun].join(' '), inWall: !!wallAt(P.x, P.z, P.y), near: road(P.x, P.z) })
  };
})();
