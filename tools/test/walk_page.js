/* What a walker can do, inside the page: window.WALK. Used by walk_server.py (no graphics card) and by tools/gpu. */
(() => {
  const road = (x, z) => { let b = null, bd = 1e9; for (const o of W3.profiles) { const m = o.pr.sm; for (let i = 0; i < m.n; i += 2) { const d = Math.hypot(m.x[i] - x, m.y[i] - z); if (d < bd) { bd = d; b = o.p; } } } return b && { road: b.kind, id: b.id, dist: +bd.toFixed(1) }; };
  const P = W3.player, tiles = () => { W3.tileSync = true; tilesUpdate(P.x, P.z, true); };
  const walk = m => { P.flying = false; W3.keys.clear(); W3.keys.add('w'); let done = 0, still = 0;
    for (let i = 0; i < m * 10 && done < m; i++) { const x = P.x, z = P.z; stepWalk(0.055); const d = Math.hypot(P.x - x, P.z - z); done += d; if (d < 0.02) { if (++still > 8) break; } else still = 0; }
    W3.keys.clear(); for (let i = 0; i < 60; i++) stepWalk(0.05); return { walked: +done.toFixed(1), blocked: done < m - 0.5 }; };
  window.WALK = {
    goto: (x, z, y) => { P.x = x; P.z = z; P.vy = 0; P.pitch = 0; tiles(); if (y == null) { P.flying = false; P.y = surfaceAt(x, z, Math.max(hAt(x, z), levelYAt(x, z) ?? -99) + 1); } else { P.y = y; P.flying = true; } },
    face: (x, z) => { P.yaw = Math.atan2(z - P.z, x - P.x); },
    yaw: v => { P.yaw = v; }, turn: v => { P.yaw += (v * Math.PI) / 180; }, pitch: v => { P.pitch = v; },
    hour: v => { S.sun = v; setSun(v); syncSun(); },
    walk: m => { tiles(); return walk(m); },
    walkto: (x, z) => { tiles(); P.yaw = Math.atan2(z - P.z, x - P.x); return walk(Math.hypot(x - P.x, z - P.z)); },
    pos: (x, z, y, yaw, pitch, h) => { P.x = x; P.z = z; P.y = y; P.yaw = yaw; P.pitch = pitch; P.vy = 0; P.flying = true; WALK.hour(h); },
    draft: () => { W3.sun.castShadow = false; for (const t of W3.tiles) { t.reach0 = t.reach0 || t.reach; t.reach = 150; if (t.group && tileDist(t, P.x, P.z) > 250) tileDrop(t); } },
    full: () => { W3.sun.castShadow = true; for (const t of W3.tiles) t.reach = t.reach0 || t.reach; },
    draw: () => { tiles(); stepWalk(0); crowdStep(0.033); W3.running = true; W3.last = performance.now(); frame(performance.now() + 33); W3.running = false; },
    state: () => ({ pos: [P.x.toFixed(1), P.z.toFixed(1), P.y.toFixed(1), P.yaw.toFixed(2), P.pitch.toFixed(2), S.sun].join(' '), inWall: !!wallAt(P.x, P.z, P.y), near: road(P.x, P.z) })
  };
})();
