/* ---------- walking ---------- */
/* inside an excavation: the floor, or the lid over it (glass deck, the street over a vault) if you are up there and not over a stairwell */
function pitAt(x, z, feet) {
  const l =
    W3.pitGrid && W3.pitGrid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
  if (!l) return null;
  for (const e of l) {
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
      if (
        feet >= lid - 1.2 &&
        !(W3.pitHoles || []).some((h) => pointInPoly(x, z, h))
      )
        return lid;
    }
    return e[5] + (e[6] - e[5]) * t;
  }
  return null;
}
function surfaceAt(x, z, feet) {
  let g = Math.max(hAt(x, z), WATER - 0.7);
  {
    const pf = pitAt(x, z, feet);
    if (pf !== null) g = pf;
  }
  {
    const lg =
      W3.levelGrid && W3.levelGrid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
    if (lg) {
      let best = null,
        bd = 1e9;
      for (const o of lg) {
        const dx = o.x - x,
          dz = o.z - z,
          d2 = dx * dx + dz * dz;
        if (d2 < o.r * o.r && d2 < bd && (feet > 1e5 || o.y <= feet + 1.2)) {
          bd = d2;
          best = o;
        }
      }
      if (best) g = Math.max(best.y, WATER - 0.7);
    }
  }
  const cx = (x / 12) | 0,
    cz = (z / 12) | 0;
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      const l = W3.deckGrid.get((cx + a) * 1024 + cz + b);
      if (!l) continue;
      for (const o of l) {
        if (o.y > g && o.y <= feet + 1.2) {
          const dx = o.x - x,
            dz = o.z - z,
            r = o.hw + 0.3;
          if (dx * dx + dz * dz < r * r) g = o.y;
        }
      }
    }
  // the highest surface within a step of your feet: stairs can stack above one another
  const l = W3.solidGrid.get(((x / 40) | 0) * 1024 + ((z / 40) | 0));
  if (l)
    for (const s of l) {
      if (
        s.y1 <= g ||
        s.y1 > feet + 1.2 ||
        x < s.x0 ||
        x > s.x1 ||
        z < s.z0 ||
        z > s.z1 ||
        !pointInPoly(x, z, s.outer)
      )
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
  return solidAt(x, z, (q) => feet < q.y1 - 1.2 && feet + 1.7 > q.y0);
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
  if (K.has("w") || K.has("arrowup")) f += 1;
  if (K.has("s") || K.has("arrowdown")) f -= 1;
  if (K.has("d")) s += 1;
  if (K.has("a")) s -= 1;
  if (K.has("arrowleft")) P.yaw -= 1.9 * dt;
  if (K.has("arrowright")) P.yaw += 1.9 * dt;
  const run = K.has("shift"),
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
    if (!wallAt(P.x, P.z, P.y)) {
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
  if (K.has(" ")) {
    P.flying = true;
    P.vy = 0;
    P.y += (run ? 30 : 12) * dt;
  } else if (K.has("c")) {
    P.y -= (run ? 30 : 12) * dt;
  }
  if (K.has("f")) P.flying = false;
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
function stepRide() {
  const t = W3.trains[W3.ride.line % W3.trains.length],
    R = W3.ride,
    dir = t.closed ? 1 : t.dir;
  let s = t.pos + dir * (t.half + 0.6);
  if (t.closed) s = ((s % t.len) + t.len) % t.len;
  pathAt(t.sm, s, _pa);
  const y = profileY(t.pr, s) + 3.3,
    yaw = Math.atan2(_pa.ty * dir, _pa.tx * dir) + R.yaw,
    cp = Math.cos(R.pitch);
  W3.camera.position.set(_pa.x, y, _pa.y);
  W3.camera.lookAt(
    _pa.x + Math.cos(yaw) * cp,
    y + Math.sin(R.pitch),
    _pa.y + Math.sin(yaw) * cp,
  );
}
function look(dx, dy) {
  const o = APP.view === "train" ? W3.ride : W3.player;
  o.yaw += dx * 0.0023;
  o.pitch = clamp(o.pitch - dy * 0.0023, -1.45, 1.45);
}
function frame(ts) {
  if (!W3.running) return;
  const dt = Math.min(0.1, (ts - W3.last) / 1000 || 0);
  W3.last = ts;
  const v = W3.ride.kmh / 3.6;
  for (const t of W3.trains) stepTrain(t, dt, v);
  if (W3.movers) for (const m of W3.movers) m(dt);
  if (APP.view === "train" && W3.trains.length) stepRide();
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
  W3.sun.target.position.set(sx, fy, sz);
  W3.sun.position.set(
    sx + W3.sunDir.x * 800,
    fy + W3.sunDir.y * 800,
    sz + W3.sunDir.z * 800,
  );
  renderView();
  if (!(W3.posTick = (W3.posTick || 0) + 1) || W3.posTick % 8 === 0) {
    const p = posNow();
    $("pos-out").textContent =
      "x " +
      p.x.toFixed(1) +
      "  z " +
      p.z.toFixed(1) +
      "  y " +
      p.y.toFixed(1) +
      "  yaw " +
      p.yaw.toFixed(2) +
      "  pitch " +
      p.pitch.toFixed(2);
  }
  requestAnimationFrame(frame);
}
const _gfxDir = window.THREE ? new THREE.Vector3() : null;
function resizeWorld() {
  if (!W3.ready) return;
  const r = $("world-view").getBoundingClientRect();
  if (!r.width || !r.height) return;
  W3.renderer.setSize(r.width, r.height, false);
  W3.camera.aspect = r.width / r.height;
  W3.camera.updateProjectionMatrix();
  gfxResize();
}
function worldMsg(text) {
  const m = $("world-msg");
  m.textContent = text || "";
  m.hidden = !text;
}
function setHudHelp() {
  const h = $("hud-help");
  h.textContent = "";
  const add = (parts) =>
    parts.forEach((p) => {
      if (p[0] === "#") {
        const k = document.createElement("kbd");
        k.textContent = p.slice(1);
        h.append(k);
      } else h.append(p);
    });
  if (APP.view === "walk")
    add([
      "Click the view to look around. ",
      "#W",
      " ",
      "#A",
      " ",
      "#S",
      " ",
      "#D",
      " walk, ",
      "#Shift",
      " run, ",
      "#Space",
      " rise, ",
      "#C",
      " come down, ",
      "#F",
      " drop to the ground, ",
      "#Esc",
      " frees the mouse.",
    ]);
  else
    add([
      "Click or drag the view to look out of the train. ",
      "#Esc",
      " frees the mouse.",
    ]);
  $("row-speed").hidden = APP.view !== "train" || !W3.trains.length;
  $("btn-next-line").hidden = APP.view !== "train" || W3.trains.length < 2;
}
function enterWorld(mode) {
  const fromMap = APP.view === "map";
  APP.view = mode;
  $("map-view").hidden = true;
  $("world-view").hidden = false;
  if (!initWorld()) {
    worldMsg(
      "The 3D view could not start in this browser. The map still works, and the 3D view needs WebGL.",
    );
    return;
  }
  resizeWorld();
  worldMsg("Building the city");
  setTimeout(() => {
    try {
      const rebuilt = W3.builtVersion !== cityVersion;
      if (rebuilt) buildWorld();
      if (rebuilt || fromMap) placePlayer();
    } catch (e) {
      console.error(e);
      worldMsg(
        "Something in this map could not be built in 3D. Go back to the map and undo the last change.",
      );
      return;
    }
    W3.ride.yaw = W3.ride.pitch = 0;
    worldMsg(
      mode === "train" && !W3.trains.length
        ? "There is no rail line yet. Go back to the map and draw one with the Rail tool."
        : "",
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
  const gl = $("gl");
  gl.addEventListener("click", () => {
    gl.focus();
    if (!document.pointerLockElement && gl.requestPointerLock) {
      try {
        const p = gl.requestPointerLock();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {}
    }
  });
  document.addEventListener("pointerlockchange", () => {
    W3.locked = document.pointerLockElement === gl;
  });
  gl.addEventListener("pointerdown", (e) => {
    W3.looking = true;
    try {
      gl.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  gl.addEventListener("pointerup", () => {
    W3.looking = false;
  });
  gl.addEventListener("pointercancel", () => {
    W3.looking = false;
  });
  gl.addEventListener("pointermove", (e) => {
    if (W3.locked) look(e.movementX, e.movementY);
    else if (W3.looking) look(-e.movementX * 1.6, -e.movementY * 1.6);
  });
  $("in-sun").addEventListener("input", (e) => {
    S.sun = +e.target.value;
    setSun(S.sun);
    syncSun();
  });
  $("in-haze").addEventListener("input", (e) => {
    setHaze(e.target.value);
    try {
      localStorage.setItem("neo-rome-haze", String(W3.haze));
    } catch (err) {}
  });
  $("in-gfx").value = GFX.level;
  $("in-gfx").addEventListener("change", (e) => {
    setGfx(e.target.value);
    try {
      localStorage.setItem(GFX_KEY, GFX.level);
    } catch (err) {}
  });
  $("in-sun").addEventListener("change", () => onCityChanged({}));
  $("in-speed").addEventListener("input", (e) => {
    W3.ride.kmh = +e.target.value;
    $("out-speed").textContent = W3.ride.kmh + " km/h";
  });
  $("btn-next-line").addEventListener("click", () => {
    W3.ride.line = (W3.ride.line + 1) % Math.max(1, W3.trains.length);
  });
})();
function syncSun() {
  const t = S.sun,
    h = Math.floor(t) % 24,
    m = Math.round((t - Math.floor(t)) * 60);
  $("in-sun").value = t;
  $("out-sun").textContent =
    String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}
