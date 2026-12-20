/* ---------- walking ---------- */
/* inside an excavation: the floor, or the lid over it (glass deck, the street over a vault) if you are up there and not over a stairwell */
function pitAt(x, z, feet) {
  const l = W3.pitGrid && W3.pitGrid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
  if (!l) return null;
  let best = null;
  for (const e of l) {
    if (e.poly) {
      // a dug bowl with one floor height and a polygon for its outline (the sunken arena, 67-sunken-arena.js)
      if (pointInPoly(x, z, e.poly)) return e[5];
      continue;
    }
    const dx = e[2] - e[0],
      dz = e[3] - e[1],
      L2 = dx * dx + dz * dz || 1,
      t = ((x - e[0]) * dx + (z - e[1]) * dz) / L2;
    if (t < 0 || t > 1) continue;
    const px = e[0] + dx * t - x,
      pz = e[1] + dz * t - z;
    if (px * px + pz * pz >= e[4] * e[4]) continue;
    if (e[7] != null) {
      const lid = e[7] + (e[8] - e[7]) * t;
      if (feet >= lid - 1.2 && !(W3.pitHoles || []).some(h => pointInPoly(x, z, h))) return lid;
    }
    // pits can lie one over another (M2's halls under M1's): the highest floor under your feet, unless this pit
    // goes first (the stair between them, which runs through both)
    const fl = e[5] + (e[6] - e[5]) * t;
    if (e.first) return fl;
    if (best === null || (fl <= feet + 1.2 && (best > feet + 1.2 || fl > best)) || (best > feet + 1.2 && fl < best))
      best = fl;
  }
  return best;
}
function surfaceAt(x, z, feet) {
  let g = Math.max(hAt(x, z), WATER - 0.7);
  // in the open mouth of a metro stair (W3.wellHoles) no street or road deck covers the steps
  let well = false;
  {
    const pf = pitAt(x, z, feet);
    if (pf !== null) {
      g = pf;
      well = pf < hAt(x, z) - 0.5 && (W3.wellHoles || []).some(h => pointInPoly(x, z, h));
    }
  }
  // on a tread or landing of zigzag stairs the ramp and the ground under them are not walked on: the steps are
  // solids (01-map/zigzag-stairs.js)
  const zig = !well && zigOver(x, z);
  if (zig) g = WATER - 0.7;
  if (!well && !zig) {
    const lg = W3.levelGrid && W3.levelGrid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
    if (lg) {
      let best = null,
        bd = 1e9;
      for (const o of lg) {
        const dx = o.x - x,
          dz = o.z - z,
          d2 = dx * dx + dz * dz;
        if (d2 < o.r * o.r && d2 < bd && (feet > 1e5 || levelYOf(o, x, z) <= feet + 1.2)) {
          bd = d2;
          best = o;
        }
      }
      if (best) g = Math.max(levelYOf(best, x, z), WATER - 0.7);
    }
  }
  const cx = (x / 12) | 0,
    cz = (z / 12) | 0;
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      const l = !well && W3.deckGrid.get((cx + a) * 1024 + cz + b);
      if (!l) continue;
      for (const o of l) {
        if (o.y > g && o.y <= feet + 1.2) {
          const dx = o.x - x,
            dz = o.z - z,
            r = o.hw + 0.3;
          // a deck record with a length (hl) is a strip across the road, not a disc (a street's bridge, roads.js)
          if (
            o.hl
              ? Math.abs(dx * o.ux + dz * o.uz) < o.hl && Math.abs(dz * o.ux - dx * o.uz) < r
              : dx * dx + dz * dz < r * r
          )
            g = o.y;
        }
      }
    }
  // the highest surface within a step of your feet: stairs can stack above one another
  const l = W3.solidGrid.get(((x / 40) | 0) * 1024 + ((z / 40) | 0));
  if (l)
    for (const s of l) {
      if (s.y1 <= g || s.y1 > feet + 1.2 || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || !pointInPoly(x, z, s.outer))
        continue;
      let hole = false;
      for (const h of s.holes)
        if (pointInPoly(x, z, h)) {
          hole = true;
          break;
        }
      if (!hole) g = s.y1;
    }
  return g;
}
function wallAt(x, z, feet) {
  return solidAt(x, z, q => feet < q.y1 - 1.2 && feet + 1.7 > q.y0);
}
/* Your body: 0.34 m wide each way, so the camera never gets close enough to a wall to look through it. bodyHit: how
   many points round you would be in a wall at (x, z), and which way they lie. A step is allowed if it brings no more of
   them into a wall than there are now (so you can always walk out of a tight place); otherwise you slide along. */
const BODY = 0.34,
  BODY_DIRS = Array.from({ length: 12 }, (_, k) => [Math.cos((k * Math.PI) / 6), Math.sin((k * Math.PI) / 6)]);
function bodyHit(x, z, y) {
  if (wallAt(x, z, y)) return [99, 0, 0];
  let n = 0,
    a = 0,
    b = 0;
  for (const [c, s] of BODY_DIRS)
    if (wallAt(x + c * BODY, z + s * BODY, y)) {
      n++;
      a += c;
      b += s;
    }
  return [n, a, b];
}
function bodyMove(P, nx, nz) {
  const now = bodyHit(P.x, P.z, P.y)[0],
    h = bodyHit(nx, nz, P.y);
  if (h[0] <= now) return [nx, nz];
  const dx = nx - P.x,
    dz = nz - P.z,
    l = Math.hypot(h[1], h[2]);
  if (l > 0.01) {
    // take out the part of the step that goes into the wall, and a hair more
    const ux = h[1] / l,
      uz = h[2] / l,
      into = Math.max(0, dx * ux + dz * uz) * 1.02,
      sx = dx - ux * into,
      sz = dz - uz * into;
    for (const k of [1, 0.5])
      if (bodyHit(P.x + sx * k, P.z + sz * k, P.y)[0] <= now) return [P.x + sx * k, P.z + sz * k];
  }
  if (bodyHit(nx, P.z, P.y)[0] <= now) return [nx, P.z];
  if (bodyHit(P.x, nz, P.y)[0] <= now) return [P.x, nz];
  return [P.x, P.z];
}
function placePlayer() {
  const P = W3.player;
  P.x = clamp(S.spawn.x, 1, WORLD - 1);
  P.z = clamp(S.spawn.y, 1, WORLD - 1);
  P.yaw = S.spawn.a;
  P.pitch = 0;
  P.vy = 0;
  P.flying = false;
  P.y = surfaceAt(P.x, P.z, 1e6);
}
function stepWalk(dt) {
  const P = W3.player,
    K = W3.keys;
  let f = 0,
    s = 0;
  if (K.has('w') || K.has('arrowup')) f += 1;
  if (K.has('s') || K.has('arrowdown')) f -= 1;
  if (K.has('d')) s += 1;
  if (K.has('a')) s -= 1;
  if (K.has('arrowleft')) P.yaw -= 1.9 * dt;
  if (K.has('arrowright')) P.yaw += 1.9 * dt;
  const run = K.has('shift'),
    sp = (P.flying ? 14 : 5.5) * (run ? 3 : 1),
    cy = Math.cos(P.yaw),
    sy = Math.sin(P.yaw);
  let dx = cy * f - sy * s,
    dz = sy * f + cy * s;
  const l = Math.hypot(dx, dz);
  if (l > 0) {
    dx = (dx / l) * sp * dt;
    dz = (dz / l) * sp * dt;
    let nx = clamp(P.x + dx, 0.5, WORLD - 0.5),
      nz = clamp(P.z + dz, 0.5, WORLD - 0.5);
    // trains and trams: in at an open door, otherwise their sides are in the way
    if (!P.flying || P.y - surfaceAt(P.x, P.z, P.y) < 0.8) {
      const rc = rideCheck(nx, nz, P.y, P.yaw, P.pitch);
      if (rc === 'on') return stepRide(0);
      if (rc === 'block') {
        nx = P.x;
        nz = P.z;
      }
    }
    if (!P.flying && !wallAt(P.x, P.z, P.y)) [nx, nz] = bodyMove(P, nx, nz);
    else if (!wallAt(P.x, P.z, P.y)) {
      if (wallAt(nx, nz, P.y)) {
        if (!wallAt(nx, P.z, P.y)) nz = P.z;
        else if (!wallAt(P.x, nz, P.y)) nx = P.x;
        else {
          nx = P.x;
          nz = P.z;
        }
      }
    }
    P.x = nx;
    P.z = nz;
  }
  if (!P.flying) {
    const cx = (P.x / 8) | 0,
      cz = (P.z / 8) | 0;
    let hit = null;
    for (let a = -1; a <= 1 && !hit; a++)
      for (let b = -1; b <= 1 && !hit; b++) {
        const l = W3.moverGrid.get((cx + a) * 1024 + cz + b);
        if (l)
          for (const m of l)
            if ((m.x - P.x) ** 2 + (m.z - P.z) ** 2 < 3.4) {
              hit = m;
              break;
            }
      }
    if (hit) {
      P.x = clamp(P.x + hit.dx * 2.4 * dt, 0.5, WORLD - 0.5);
      P.z = clamp(P.z + hit.dz * 2.4 * dt, 0.5, WORLD - 0.5);
    }
  }
  const g = surfaceAt(P.x, P.z, P.y);
  if (K.has(' ')) {
    P.flying = true;
    P.vy = 0;
    P.y += (run ? 30 : 12) * dt;
  } else if (K.has('c')) {
    P.y -= (run ? 30 : 12) * dt;
  }
  if (K.has('f')) P.flying = false;
  if (P.y <= g) {
    P.y = g;
    P.vy = 0;
    P.flying = false;
  } else if (!P.flying) {
    if (P.y - g < 0.6 && P.vy === 0) P.y = g;
    else {
      P.vy -= 26 * dt;
      P.y += P.vy * dt;
      if (P.y <= g) {
        P.y = g;
        P.vy = 0;
      }
    }
  }
  P.y = Math.min(P.y, 900);
  const cam = W3.camera,
    cp = Math.cos(P.pitch);
  cam.position.set(P.x, P.y + 1.7, P.z);
  cam.lookAt(P.x + cy * cp, P.y + 1.7 + Math.sin(P.pitch), P.z + sy * cp);
}
/* Riding: you are inside a car of a train or a tram. W3.ride holds the vehicle, the car, your place in it (x along, z
   across, in the car's own coordinates), where you look (relative to the car) and the seat you sit on (-1 standing).
   Walk through the cars by their gangways; E sits on the nearest seat or stands up again. "Ride train" puts you in
   the leading car; on foot you get on by walking in at an open door (trains open on the platform side at stations,
   trams on both sides at their stops), and off the same way. */
function rideBoard() {
  const R = W3.ride,
    t = W3.trains[R.line % W3.trains.length];
  if (!t) return;
  const n = t.cars.length,
    lead = t.dir > 0 ? n - 1 : 0,
    tp = t.cars[lead].userData.tpl;
  R.train = t;
  R.car = lead;
  // in an engine, stand in the cab behind the seats
  R.x = !tp.doors.length && tp.seats.length ? tp.seats[0].sx : -t.dir * 4.5;
  R.z = 0;
  R.seat = -1;
  R.yaw = t.dir > 0 ? 0 : Math.PI;
  R.pitch = 0;
  R.aboard = true;
}
// the vehicles you can get on
function rideVehicles() {
  return W3.trains.concat(W3.trams || [], W3.boats || [], W3.metro || [], W3.hang || []);
}
// is the door at x open on the side of z?
function rideDoorAt(t, tp, x, z) {
  if (t.doors < 0.85) return false;
  const sd = z > 0 ? 1 : -1;
  if (t.doorSide && t.doorSide !== sd) return false;
  for (const d of tp.doors) if (Math.abs(x - d) < tp.dw - 0.2) return true;
  return false;
}
function rideFree(t, car, x, z) {
  const tp = t.cars[car].userData.tpl,
    D = tp.D,
    r = 0.25;
  if (Math.abs(x) > D.L - 0.05 - r) {
    // only through a gangway, and only within the train
    if (Math.abs(z) > 0.45 - r) return false;
    if (tp.ends[x > 0 ? 1 : 0] !== 'gang') return false;
  }
  if (Math.abs(z) > D.HW - r && !rideDoorAt(t, tp, x, z)) return false;
  for (const b of tp.blocks) if (x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return false;
  return true;
}
// step out of the car at (x, z), on to the platform or the street
function rideAlight(R, t) {
  const g = t.cars[R.car],
    D = g.userData.tpl.D,
    p = new THREE.Vector3(R.x, D.FY, R.z),
    d = new THREE.Vector3(Math.cos(R.yaw), 0, Math.sin(R.yaw));
  g.updateMatrixWorld();
  g.localToWorld(p);
  d.transformDirection(g.matrixWorld);
  const P = W3.player;
  P.x = clamp(p.x, 0.5, WORLD - 0.5);
  P.z = clamp(p.z, 0.5, WORLD - 0.5);
  P.y = Math.max(surfaceAt(P.x, P.z, p.y + 0.3), p.y - 1.5);
  P.vy = 0;
  P.flying = false;
  P.yaw = Math.atan2(d.z, d.x);
  P.pitch = R.pitch;
  R.train = null;
  R.aboard = false;
  R.seat = -1;
  R.offTime = performance.now();
  if (APP.view === 'train') {
    APP.view = 'walk';
    for (const k of ['map', 'walk', 'train']) $('view-' + k).classList.toggle('on', APP.view === k);
    setHudHelp();
  }
  setHint(t.kind === 'boat' ? 'Off the boat.' : t.kind === 'tram' ? 'Off the tram.' : 'Off the train.', 1600);
}
/* on foot: walking into an open door gets you on; elsewhere a standing car is in your way. Returns true if you got on. */
const _vl = new THREE.Vector3(),
  _vd = new THREE.Vector3();
function rideCheck(x, z, feet, yaw, pitch) {
  const R = W3.ride;
  if (R.offTime && performance.now() - R.offTime < 700) return 'free';
  for (const t of rideVehicles()) {
    const g0 = t.cars[0];
    if ((g0.position.x - x) ** 2 + (g0.position.z - z) ** 2 > 140 * 140) continue;
    for (let k = 0; k < t.cars.length; k++) {
      const g = t.cars[k];
      if ((g.position.x - x) ** 2 + (g.position.z - z) ** 2 > 15 * 15) continue;
      const tp = g.userData.tpl,
        D = tp.D;
      g.updateMatrixWorld();
      _vl.set(x, feet + 0.4, z);
      g.worldToLocal(_vl);
      if (Math.abs(_vl.x) > D.L + 0.1 || Math.abs(_vl.z) > D.OW + 0.1 || _vl.y < D.FY - 1.3 || _vl.y > D.CE + 0.6)
        continue;
      if (rideDoorAt(t, tp, _vl.x, _vl.z) && Math.abs(_vl.y - 0.4 - D.FY) < 0.9) {
        if (Math.abs(_vl.z) > D.OW - 0.1) return 'free'; // in the doorway: one more step
        _vd.set(Math.cos(yaw), 0, Math.sin(yaw)).transformDirection(new THREE.Matrix4().copy(g.matrixWorld).invert());
        R.train = t;
        R.car = k;
        R.x = _vl.x;
        R.z = Math.sign(_vl.z) * Math.min(Math.abs(_vl.z), D.HW + 0.2);
        R.yaw = Math.atan2(_vd.z, _vd.x);
        R.pitch = pitch;
        R.seat = -1;
        R.aboard = true;
        setHint(
          t.kind === 'boat'
            ? 'On the boat. Walk out at an open door to get off.'
            : t.kind === 'tram'
              ? 'On the tram. Walk out at an open door to get off.'
              : 'On the train. Walk out at an open door to get off.',
          3000
        );
        return 'on';
      }
      return 'block';
    }
  }
  return 'free';
}
function stepRide(dt) {
  const R = W3.ride,
    K = W3.keys;
  if (APP.view === 'train' && (!R.train || !R.aboard)) rideBoard();
  const t = R.train;
  if (!t) {
    R.aboard = false;
    return;
  }
  const ePress = K.has('e') && !R.eHeld;
  R.eHeld = K.has('e');
  let tp = t.cars[R.car].userData.tpl;
  if (ePress) {
    if (R.seat >= 0) {
      const st = tp.seats[R.seat];
      R.x = st.sx;
      R.z = st.sz;
      R.seat = -1;
    } else {
      let best = -1,
        bd = 1.6 * 1.6;
      tp.seats.forEach((st, i) => {
        const d = (st.x - R.x) ** 2 + (st.z - R.z) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best >= 0) {
        R.seat = best;
        R.yaw = tp.seats[best].yaw;
        R.pitch = 0;
      }
    }
  }
  if (R.seat < 0) {
    let f = 0,
      s = 0;
    if (K.has('w') || K.has('arrowup')) f += 1;
    if (K.has('s') || K.has('arrowdown')) f -= 1;
    if (K.has('d')) s += 1;
    if (K.has('a')) s -= 1;
    if (K.has('arrowleft')) R.yaw -= 1.9 * dt;
    if (K.has('arrowright')) R.yaw += 1.9 * dt;
    const sp = K.has('shift') ? 3.2 : 1.6,
      cy = Math.cos(R.yaw),
      sy = Math.sin(R.yaw);
    let dx = cy * f - sy * s,
      dz = sy * f + cy * s;
    const l = Math.hypot(dx, dz);
    if (l > 0) {
      dx = (dx / l) * sp * dt;
      dz = (dz / l) * sp * dt;
      if (rideFree(t, R.car, R.x + dx, R.z + dz)) {
        R.x += dx;
        R.z += dz;
      } else if (rideFree(t, R.car, R.x + dx, R.z)) R.x += dx;
      else if (rideFree(t, R.car, R.x, R.z + dz)) R.z += dz;
      // out through an open door
      if (Math.abs(R.z) > tp.D.OW + 0.15) {
        rideAlight(R, t);
        return;
      }
      // through the gangway into the next car; t.carStep says which way the index runs along +x
      const half = t.pitch / 2,
        st = t.carStep || 1;
      if (R.x > half && R.car + st >= 0 && R.car + st < t.cars.length) {
        R.car += st;
        R.x -= t.pitch;
      } else if (R.x < -half && R.car - st >= 0 && R.car - st < t.cars.length) {
        R.car -= st;
        R.x += t.pitch;
      }
      tp = t.cars[R.car].userData.tpl;
    }
  }
  const g = t.cars[R.car],
    st = R.seat >= 0 ? tp.seats[R.seat] : null,
    eye = R._eye || (R._eye = new THREE.Vector3()),
    dir = R._dir || (R._dir = new THREE.Vector3()),
    cp = Math.cos(R.pitch);
  g.updateMatrixWorld();
  eye.set(st ? st.x : R.x, tp.D.FY + (st ? 1.2 : 1.62), st ? st.z : R.z);
  g.localToWorld(eye);
  dir.set(Math.cos(R.yaw) * cp, Math.sin(R.pitch), Math.sin(R.yaw) * cp).transformDirection(g.matrixWorld);
  W3.camera.position.copy(eye);
  W3.camera.lookAt(eye.x + dir.x, eye.y + dir.y, eye.z + dir.z);
  // keep the walking position with you, so leaving the view puts you where the car is
  const P = W3.player;
  P.x = clamp(eye.x, 0.5, WORLD - 0.5);
  P.z = clamp(eye.z, 0.5, WORLD - 0.5);
  P.y = eye.y - 1.7;
}
function look(dx, dy) {
  const o = APP.view === 'train' || W3.ride.aboard ? W3.ride : W3.player;
  o.yaw += dx * 0.0023;
  o.pitch = clamp(o.pitch - dy * 0.0023, -1.45, 1.45);
}
function frame(ts) {
  if (!W3.running) return;
  const dt = clamp((ts - W3.last) / 1000 || 0, 0, 0.1);
  W3.last = ts;
  holoFrame(ts);
  const v = W3.ride.kmh / 3.6;
  for (const t of W3.trains) stepTrain(t, dt, v);
  if (W3.movers) for (const m of W3.movers) m(dt);
  if ((APP.view === 'train' && W3.trains.length) || W3.ride.aboard) stepRide(dt);
  else stepWalk(dt);
  const cam = W3.camera;
  W3.sky.position.copy(cam.position);
  const fx = Math.round(cam.position.x / 8) * 8,
    fz = Math.round(cam.position.z / 8) * 8,
    fy = Math.max(0, hAt(clamp(fx, 0, WORLD), clamp(fz, 0, WORLD)));
  let sx = fx,
    sz = fz;
  if (W3.gfxHigh) {
    // High: the finer shadow box sits ahead of where you look, so more of what you see is covered
    const a = GFX.cfg.shadowHalf * GFX.cfg.shadowAhead,
      d = cam.getWorldDirection(_gfxDir),
      l = Math.hypot(d.x, d.z) || 1;
    sx = Math.round((cam.position.x + (d.x / l) * a) / 8) * 8;
    sz = Math.round((cam.position.z + (d.z / l) * a) / 8) * 8;
  }
  if (W3.tiles) tilesUpdate(cam.position.x, cam.position.z, W3.tileSync);
  W3.sun.target.position.set(sx, fy, sz);
  W3.sun.position.set(sx + W3.sunDir.x * 800, fy + W3.sunDir.y * 800, sz + W3.sunDir.z * 800);
  renderView();
  if (!(W3.posTick = (W3.posTick || 0) + 1) || W3.posTick % 8 === 0) {
    const p = posNow();
    $('pos-out').textContent =
      'x ' +
      p.x.toFixed(1) +
      '  z ' +
      p.z.toFixed(1) +
      '  y ' +
      p.y.toFixed(1) +
      '  yaw ' +
      p.yaw.toFixed(2) +
      '  pitch ' +
      p.pitch.toFixed(2);
  }
  requestAnimationFrame(frame);
}
const _gfxDir = window.THREE ? new THREE.Vector3() : null;
function resizeWorld() {
  if (!W3.ready) return;
  const r = $('world-view').getBoundingClientRect();
  if (!r.width || !r.height) return;
  W3.renderer.setSize(r.width, r.height, false);
  W3.camera.aspect = r.width / r.height;
  W3.camera.updateProjectionMatrix();
  gfxResize();
}
function worldMsg(text) {
  const m = $('world-msg');
  m.textContent = text || '';
  m.hidden = !text;
}
function setHudHelp() {
  const h = $('hud-help');
  h.textContent = '';
  const add = parts =>
    parts.forEach(p => {
      if (p[0] === '#') {
        const k = document.createElement('kbd');
        k.textContent = p.slice(1);
        h.append(k);
      } else h.append(p);
    });
  if (APP.view === 'walk')
    add([
      'Click the view to look around. ',
      '#W',
      ' ',
      '#A',
      ' ',
      '#S',
      ' ',
      '#D',
      ' walk, ',
      '#Shift',
      ' run, ',
      '#Space',
      ' rise, ',
      '#C',
      ' come down, ',
      '#F',
      ' drop to the ground, ',
      '#Esc',
      ' frees the mouse.'
    ]);
  else
    add([
      'Click the view to look around. ',
      '#W',
      ' ',
      '#A',
      ' ',
      '#S',
      ' ',
      '#D',
      ' walk through the train, ',
      '#E',
      ' sit down or stand up, ',
      '#Esc',
      ' frees the mouse.'
    ]);
  $('row-speed').hidden = APP.view !== 'train' || !W3.trains.length;
  $('btn-next-line').hidden = APP.view !== 'train' || W3.trains.length < 2;
}
function enterWorld(mode) {
  const fromMap = APP.view === 'map';
  APP.view = mode;
  $('map-view').hidden = true;
  $('world-view').hidden = false;
  if (!initWorld()) {
    worldMsg('The 3D view could not start in this browser. The map still works, and the 3D view needs WebGL.');
    return;
  }
  resizeWorld();
  worldMsg('Building the city');
  setTimeout(() => {
    try {
      const rebuilt = W3.builtVersion !== cityVersion;
      if (rebuilt) buildWorld();
      if (rebuilt || fromMap) placePlayer();
    } catch (e) {
      console.error(e);
      worldMsg('Something in this map could not be built in 3D. Go back to the map and undo the last change.');
      return;
    }
    W3.ride.train = null;
    W3.ride.aboard = false;
    worldMsg(
      mode === 'train' && !W3.trains.length
        ? 'There is no rail line yet. Go back to the map and draw one with the Rail tool.'
        : ''
    );
    setHudHelp();
    W3.last = performance.now();
    if (!W3.running) {
      W3.running = true;
      requestAnimationFrame(frame);
    }
  }, 40);
}
function leaveWorld() {
  W3.running = false;
  W3.keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
}
(function bindWorldInput() {
  const gl = $('gl');
  gl.addEventListener('click', () => {
    gl.focus();
    if (!document.pointerLockElement && gl.requestPointerLock) {
      try {
        const p = gl.requestPointerLock();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {}
    }
  });
  document.addEventListener('pointerlockchange', () => {
    W3.locked = document.pointerLockElement === gl;
  });
  gl.addEventListener('pointerdown', e => {
    W3.looking = true;
    try {
      gl.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  gl.addEventListener('pointerup', () => {
    W3.looking = false;
  });
  gl.addEventListener('pointercancel', () => {
    W3.looking = false;
  });
  gl.addEventListener('pointermove', e => {
    if (W3.locked) look(e.movementX, e.movementY);
    else if (W3.looking) look(-e.movementX * 1.6, -e.movementY * 1.6);
  });
  $('in-sun').addEventListener('input', e => {
    S.sun = +e.target.value;
    setSun(S.sun);
    syncSun();
  });
  $('in-haze').addEventListener('input', e => {
    setHaze(e.target.value);
    try {
      localStorage.setItem('neo-rome-haze', String(W3.haze));
    } catch (err) {}
  });
  // river fog and low cloud (fog-banks.js), remembered like the haze
  for (const [id, key] of [
    ['river-fog', 'neo-rome-river-fog'],
    ['low-cloud', 'neo-rome-low-cloud']
  ])
    $('in-' + id).addEventListener('input', e => {
      if (id === 'river-fog') setFogBanks(e.target.value, null);
      else setFogBanks(null, e.target.value);
      if (W3.sky) setSun(S.sun);
      try {
        localStorage.setItem(key, String(id === 'river-fog' ? W3.riverFog : W3.lowCloud));
      } catch (err) {}
    });
  setFogBanks(fogBankStored('neo-rome-river-fog'), fogBankStored('neo-rome-low-cloud'));
  $('in-gfx').value = GFX.level;
  $('in-gfx').addEventListener('change', e => {
    setGfx(e.target.value);
    try {
      localStorage.setItem(GFX_KEY, GFX.level);
    } catch (err) {}
  });
  {
    // glass reflections, a trial: off until the slider is moved; the choice is remembered
    const show = () => ($('out-ssr').textContent = GFX.cfg.ssr > 0 ? Math.round(GFX.cfg.ssr * 100) + '%' : 'Off');
    try {
      const v = parseFloat(localStorage.getItem('neo-rome-ssr'));
      if (v >= 0 && v <= 1.5) GFX.cfg.ssr = v;
    } catch (err) {}
    $('in-ssr').value = Math.round(GFX.cfg.ssr * 100);
    show();
    $('in-ssr').addEventListener('input', e => {
      GFX.cfg.ssr = +e.target.value / 100;
      show();
      try {
        localStorage.setItem('neo-rome-ssr', String(GFX.cfg.ssr));
      } catch (err) {}
    });
  }
  $('in-sun').addEventListener('change', () => onCityChanged({}));
  $('in-speed').addEventListener('input', e => {
    W3.ride.kmh = +e.target.value;
    $('out-speed').textContent = W3.ride.kmh + ' km/h';
  });
  $('btn-next-line').addEventListener('click', () => {
    W3.ride.line = (W3.ride.line + 1) % Math.max(1, W3.trains.length);
  });
})();
function syncSun() {
  const t = S.sun,
    h = Math.floor(t) % 24,
    m = Math.round((t - Math.floor(t)) * 60);
  $('in-sun').value = t;
  $('out-sun').textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
