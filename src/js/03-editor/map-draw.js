function setHint(text, ms) {
  $('hint').textContent = text;
  clearTimeout(hintTimer);
  if (ms)
    hintTimer = setTimeout(() => {
      $('hint').textContent = HINTS[ED.tool] || '';
    }, ms);
}

/* ================= map layers ================= */
const tLayer = document.createElement('canvas'),
  zLayer = document.createElement('canvas');
tLayer.width = tLayer.height = zLayer.width = zLayer.height = ZN;
const tCtx = tLayer.getContext('2d'),
  zCtx = zLayer.getContext('2d');
const TLUT = (() => {
  const stops = [
    [0, [228, 232, 212]],
    [8, [214, 225, 196]],
    [25, [227, 219, 182]],
    [55, [213, 193, 158]],
    [95, [197, 181, 168]],
    [150, [242, 242, 240]]
  ];
  const n = 172 * 4,
    lut = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const h = i / 4 - 12;
    let c;
    if (h < 0) {
      const t = clamp(-h / 8, 0, 1);
      c = [lerp(172, 98, t), lerp(212, 160, t), lerp(236, 210, t)];
    } else {
      let a = stops[0],
        b = stops[stops.length - 1];
      for (let k = 0; k < stops.length - 1; k++)
        if (h >= stops[k][0] && h <= stops[k + 1][0]) {
          a = stops[k];
          b = stops[k + 1];
        }
      const t = clamp((h - a[0]) / (b[0] - a[0] || 1), 0, 1);
      c = [lerp(a[1][0], b[1][0], t), lerp(a[1][1], b[1][1], t), lerp(a[1][2], b[1][2], t)];
    }
    lut[i * 3] = c[0];
    lut[i * 3 + 1] = c[1];
    lut[i * 3 + 2] = c[2];
  }
  return lut;
})();
function renderTerrainLayer() {
  ensureMasks();
  const img = tCtx.createImageData(ZN, ZN),
    d = new Uint32Array(img.data.buffer),
    H = M.h,
    nl = 172 * 4 - 1;
  for (let j = 0, k = 0; j < ZN; j++)
    for (let i = 0; i < ZN; i++, k++) {
      const h = H[k],
        hr = H[i < ZN - 1 ? k + 1 : k],
        hd = H[j < ZN - 1 ? k + ZN : k];
      const li = clamp(Math.round((h + 12) * 4), 0, nl) * 3;
      let r = TLUT[li],
        g = TLUT[li + 1],
        b = TLUT[li + 2];
      if (h < 0 !== hr < 0 || h < 0 !== hd < 0) {
        r = 62;
        g = 104;
        b = 156;
      } else {
        let sh = 1 + clamp((hr - h + (hd - h)) * 0.22, -0.2, 0.14);
        if (h >= 0) {
          const c = Math.floor(h / 5),
            c1 = Math.floor(hr / 5),
            c2 = Math.floor(hd / 5);
          if (c !== c1 || c !== c2) sh *= Math.max(c, c1, c2) % 5 === 0 ? 0.72 : 0.87;
        }
        r = Math.min(255, r * sh);
        g = Math.min(255, g * sh);
        b = Math.min(255, b * sh);
      }
      d[k] = 0xff000000 | (b << 16) | (g << 8) | r;
    }
  tCtx.putImageData(img, 0, 0);
  dirty.terrainLayer = false;
}
function renderZoneLayer() {
  ensureMasks();
  const lut = new Uint32Array(256);
  for (let z = 1; z < 256; z++) {
    const c = zoneColor(z);
    lut[z] = 0xff000000 | ((c[2] | 0) << 16) | ((c[1] | 0) << 8) | (c[0] | 0);
  }
  const img = zCtx.createImageData(ZN, ZN),
    d = new Uint32Array(img.data.buffer);
  for (let k = 0; k < ZN * ZN; k++) {
    const z = S.zone[k];
    d[k] = z && M.h[k] > 0.1 ? lut[z] : 0;
  }
  zCtx.putImageData(img, 0, 0);
  dirty.zoneLayer = false;
}

/* ================= drawing ================= */
let drawQueued = false;
function requestDraw() {
  if (!drawQueued && APP.view === 'map') {
    drawQueued = true;
    requestAnimationFrame(draw);
  }
}
function tracePath(s) {
  ctx.beginPath();
  ctx.moveTo(s.x[0], s.y[0]);
  for (let i = 1; i < s.n; i++) ctx.lineTo(s.x[i], s.y[i]);
}
function strokeSamples(s, width, color, cap, dash) {
  if (s.n < 2) return;
  tracePath(s);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = cap || 'round';
  ctx.setLineDash(dash || []);
  ctx.stroke();
}
function drawOnePath(p, s, px, pass) {
  const K = KINDS[p.kind],
    tot = Math.max(totalWidth(p), 3 * px),
    up = p.level !== 'ground';
  if (p.kind === 'quay') {
    if (pass === 2) {
      strokeSamples(s, Math.max(3, 2.2 * px), '#8a7752', 'butt');
      strokeSamples(s, Math.max(1.2, 0.8 * px), '#2fb8d6', 'butt', [3, 3]);
    }
  } else if (p.kind === 'gstair') {
    if (pass === 0) strokeSamples(s, K.road + 2.6 * px, '#6a5a3a', 'butt');
    if (pass === 2) {
      strokeSamples(s, K.road, '#efe4c8', 'butt');
      strokeSamples(s, Math.max(2.4, 1.2 * px), '#2fb8d6', 'butt');
      strokeSamples(s, K.road * 0.92, '#b8a882', 'butt', [0.6, 1.4]);
    }
  } else if (p.kind === 'escal' || p.kind === 'foot') {
    const esc = p.kind === 'escal',
      w = Math.max(K.road, 2.4 * px);
    if (pass === 0)
      strokeSamples(s, w + 2.6 * px, esc ? '#0c5a46' : '#6a5a3a', 'butt', up && !esc ? [7 * px, 5 * px] : null);
    if (pass === 2) {
      strokeSamples(s, w, esc ? '#7fd3b8' : '#f3e3b0', 'butt');
      if (esc) strokeSamples(s, w * 0.9, '#0c5a46', 'butt', [0.5, 1.6]);
    }
  } else if (EXC[p.kind]) {
    if (pass === 0) strokeSamples(s, tot + 2.6 * px, '#33457e', 'butt');
    if (pass === 1) strokeSamples(s, tot, '#dfe3ec', 'butt');
    if (pass === 2) {
      const c = { trench: '#a0764e', glassvia: '#9fd6e2', crypto: '#ffffff' }[p.kind];
      strokeSamples(s, Math.max(EXC[p.kind].w, 1.6 * px), c, 'butt');
      if (p.kind === 'crypto') strokeSamples(s, Math.max(EXC[p.kind].w * 0.5, px), '#a0764e', 'butt', [4, 4]);
    }
  } else if (p.kind !== 'rail') {
    if (pass === 0)
      strokeSamples(s, tot + 2.6 * px, up ? '#15223a' : '#33457e', up ? 'butt' : 'round', up ? [7 * px, 5 * px] : null);
    if (pass === 1) strokeSamples(s, tot, '#dfe3ec', up ? 'butt' : 'round');
    if (pass === 2) strokeSamples(s, Math.max(K.road, 1.6 * px), up ? '#fff3da' : '#ffffff', up ? 'butt' : 'round');
    // a bridged alley: rungs across it, one every 8 m or so, for its skybridges
    if (pass === 2 && p.bridged && p.kind === 'alley') strokeSamples(s, tot, '#8a6a4a', 'butt', [1.4, 6.6]);
  } else if (pass === 3) {
    if (up) {
      strokeSamples(s, K.road + 2 + 2.6 * px, '#15223a', 'butt', [7 * px, 5 * px]);
      strokeSamples(s, K.road + 2, '#cfd3dc', 'butt');
    }
    const w = Math.max(1.8, 3 * px);
    strokeSamples(s, w, '#23262e', 'butt');
    strokeSamples(s, w * 0.5, '#ffffff', 'butt', [6 * px, 6 * px]);
  }
}
function drawStations(px, dots) {
  for (const st of S.stations) {
    const sp = stationSpan(st);
    if (sp && !dots) {
      ctx.beginPath();
      let on = false;
      for (let i = 0; i < sp.sm.n; i++) {
        if (sp.sm.s[i] < sp.sa || sp.sm.s[i] > sp.sb) continue;
        if (on) ctx.lineTo(sp.sm.x[i], sp.sm.y[i]);
        else {
          ctx.moveTo(sp.sm.x[i], sp.sm.y[i]);
          on = true;
        }
      }
      ctx.lineCap = 'butt';
      ctx.setLineDash([]);
      ctx.lineWidth = STATION.half * 2 + 2.6 * px;
      ctx.strokeStyle = '#15223a';
      ctx.stroke();
      ctx.lineWidth = STATION.half * 2;
      ctx.strokeStyle = st.cover ? '#c9a98a' : '#f4efe4';
      ctx.stroke();
    }
    if (dots) {
      const x = sp ? sp.cx : st.x,
        y = sp ? sp.cy : st.y;
      ctx.beginPath();
      ctx.arc(x, y, 6 * px, 0, 7);
      ctx.fillStyle = sp ? '#2443a8' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2 * px;
      ctx.strokeStyle = sp ? '#ffffff' : '#2443a8';
      ctx.setLineDash([]);
      ctx.stroke();
    }
  }
}
function drawMarks(px) {
  for (const m of S.marks) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.a);
    ctx.fillStyle = '#b3342b';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6 * px;
    ctx.setLineDash([]);
    ctx.beginPath();
    const k = Math.max(1, (5 * px) / 7);
    if (m.t === 'mega') {
      const G = megaGrowth(m.n);
      ctx.globalAlpha = 0.55;
      ctx.arc(0, 0, G.r0, 0, 7);
      ctx.moveTo(MEGA_RT - 15, 0);
      ctx.arc(0, 0, MEGA_RT - 15, 0, 7);
      ctx.moveTo(25, 0);
      ctx.arc(0, 0, 25, 0, 7);
    } else if (m.t === 'amph') {
      ctx.globalAlpha = 0.7;
      ctx.ellipse(0, 0, 80, 66, 0, 0, 7);
      ctx.moveTo(56, 0);
      ctx.ellipse(0, 0, 56, 42, 0, 0, 7);
    } else if (m.t === 'poolhall') {
      // 63-pool-hall.js: the hall, with a few of its pools
      ctx.rect(-52, -35, 104, 70);
      for (const [u, v, a, b] of [
        [-33, -14.5, 11, 7],
        [24, -13, 12.5, 7.6],
        [-14, 8, 10, 7],
        [16, 17, 9, 5.5]
      ]) {
        ctx.moveTo(u + a, v);
        ctx.ellipse(u, v, a, b, 0, 0, 7);
      }
    } else if (m.t === 'thermae') {
      // 62-baths.js: court, front block, cold hall, bar; the warm rooms and the round hot room behind
      ctx.rect(-52, -31, 28, 36);
      ctx.rect(-24, -35, 48, 40);
      ctx.rect(24, -31, 28, 36);
      ctx.rect(-24, 5, 48, 8);
      ctx.moveTo(12, 24);
      ctx.arc(0, 24, 12, 0, 7);
      ctx.rect(-12, -39, 24, 4);
    } else if (m.t === 'capitol') {
      ctx.rect(-22, -20, 44, 46);
      ctx.rect(-14, -34, 28, 14);
    } else if (m.t === 'cavea') {
      ctx.globalAlpha = 0.7;
      ctx.arc(0, 0, 41, 0, Math.PI);
      ctx.moveTo(12, 0);
      ctx.arc(0, 0, 12, 0, Math.PI);
      ctx.rect(-16, -12, 32, 10);
    } else if (m.t === 'harbour') {
      ctx.globalAlpha = 0.7;
      ctx.rect(-55, -12, 110, 42);
      ctx.rect(-55, -50, 7, 38);
      ctx.rect(48, -50, 7, 38);
    } else if (m.t === 'sanct') {
      ctx.globalAlpha = 0.7;
      for (let k = 0; k < 4; k++) ctx.rect(-40 + k * 4, -36 + k * 15, 80 - k * 8, 72 - k * 15);
    } else if (m.t === 'nymph') {
      ctx.rect(-20, 2, 40, 5);
      ctx.rect(-22, -8, 44, 3);
    } else if (m.t === 'obelisk') {
      ctx.rect(-2.5 * k, -2.5 * k, 5 * k, 5 * k);
    } else if (m.t === 'basilica') {
      const r = railNear(m.x, m.y, 50)[0];
      ctx.rotate((r ? r.ang : m.a) - m.a);
      ctx.rect(-45, -21, 90, 42);
      ctx.moveTo(45, -13);
      ctx.arc(45, 0, 13, -Math.PI / 2, Math.PI / 2);
    } else if (m.t === 'rotunda') {
      ctx.globalAlpha = 0.8;
      ctx.arc(0, 0, 26, 0, 7);
    } else if (m.t === 'forum') {
      // 66-forum.js: the colonnades and the basilica round the square (left open), the temple on it
      const d = forumDims(m),
        pw = d.U > 50 ? 6 : 5,
        vb = d.V - (d.U > 50 ? 30 : 22),
        tu = d.U > 50 ? [-59, -14] : [-39, -6],
        tv = d.U > 50 ? 13 : 9,
        vt = (-d.V + pw + vb) / 2;
      ctx.globalAlpha = 0.8;
      ctx.rect(-d.U, -d.V, 2 * d.U, 2 * d.V);
      ctx.rect(-d.U + pw, -d.V + pw, 2 * (d.U - pw), vb + d.V - pw);
      ctx.rect(tu[0], vt - tv, tu[1] - tu[0], 2 * tv);
    } else if (m.t === 'stable') ctx.rect(-5.5, -15.5, 11, 31);
    else if (m.t === 'emperor') {
      // 94-state-eyes: the plinth (it grows with the height) and the figure's circle on it
      const w = emperorDims(m.n).w;
      ctx.rect(-w, -w, 2 * w, 2 * w);
      ctx.moveTo(w * 0.45, 0);
      ctx.arc(0, 0, w * 0.45, 0, 7);
    } else if (m.t === 'census') {
      // 94-state-eyes: the hall on its podium, the steps in front (toward the drag)
      ctx.rect(-14, -30, 26, 60);
      ctx.rect(12, -20, 6, 40);
    } else if (m.t === 'island') {
      // 96-water-landmarks.js: the round wall, the ring of water, the island, the gate
      ctx.globalAlpha = 0.7;
      ctx.arc(0, 0, 27.5, 0, 7);
      ctx.moveTo(22.6, 0);
      ctx.arc(0, 0, 22.6, 0, 7);
      ctx.moveTo(13.6, 0);
      ctx.arc(0, 0, 13.6, 0, 7);
      ctx.rect(-2.5, -29, 5, 2);
    } else if (m.t === 'canal') {
      // the terrace, the pool, the exedra at the far end
      ctx.globalAlpha = 0.7;
      ctx.rect(-22.5, -45, 45, 90);
      ctx.rect(-8, -38, 16, 65);
      ctx.moveTo(9.2, 31.5);
      ctx.arc(0, 31.5, 9.2, 0, Math.PI);
    } else if (m.t === 'mhall' || m.t === 'mhallS') {
      // 65-market-hall.js: the hall, its entrance frontispiece and the crossings of its cross vaults
      const H = m.t === 'mhall' ? 31 : 17;
      ctx.rect(-H, -13, 2 * H, 26);
      ctx.rect(-6.5, -14.5, 13, 1.5);
      for (const u of m.t === 'mhall' ? [-20, 0, 20] : [0]) ctx.rect(u - 6, -8, 12, 16);
    } else if (m.t === 'temple') ctx.rect(-13 * k, -7 * k, 26 * k, 14 * k);
    else if (m.t === 'gate') ctx.rect(-8 * k, -1.6 * k, 16 * k, 3.2 * k);
    else if (m.t === 'strand') {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 2 * Math.PI;
        ctx.moveTo(Math.cos(a) * 9 * k + 6 * k, Math.sin(a) * 9 * k);
        ctx.arc(Math.cos(a) * 9 * k, Math.sin(a) * 9 * k, 6 * k, 0, 7);
      }
    } else if (m.t === 'mast') {
      ctx.arc(0, 0, 6 * k, 0, 7);
    } else
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * Math.PI + Math.PI / 8;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 7 * k, Math.sin(a) * 7 * k);
      }
    if (m.t !== 'strand' && m.t !== 'mast' && m.t !== 'mega' && m.t !== 'amph') ctx.closePath();
    ctx.fill('evenodd');
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.restore();
  }
  // the temple tower or temple the height slider changes
  const sm = ED.tool === 'mark' && ED.selMark && S.marks.includes(ED.selMark) ? ED.selMark : null;
  if (sm) {
    ctx.beginPath();
    const rr = sm.t === 'forum' ? Math.hypot(forumDims(sm).U, forumDims(sm).V) : MARKS[sm.t].r;
    ctx.arc(sm.x, sm.y, Math.max(rr + 4, 14 * px), 0, 7);
    ctx.strokeStyle = '#d4472a';
    ctx.lineWidth = 2.2 * px;
    ctx.setLineDash([6 * px, 4 * px]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  /* The footprint of the landmark a click would place, under the pointer (Nicolas, 15 Dec 2026: "we need to be able to
     see the building footprint before we place it, otherwise it will overlap roads"). Green where it is clear, red
     where it would stand on a road, a rail line or another landmark. Not shown over a landmark that is already there
     (a click there selects it). */
  const mh = ED.tool === 'mark' && ED.markHover;
  if (mh && mh.x >= 0 && mh.y >= 0 && mh.x <= WORLD && mh.y <= WORLD && MARKS[ED.markType]) {
    const g = { x: mh.x, y: mh.y, t: ED.markType, a: 0 };
    if (g.t === 'mega') g.n = ED.megaLevels;
    else if (MARK_FLOORS[g.t]) g.n = ED.markFloors[g.t];
    else if (ED.markSize[g.t]) g.n = ED.markSize[g.t];
    const { sh, rr, over, hit } = markFootprint(g, px);
    if (!over && sh.length >= 3) {
      ctx.beginPath();
      sh.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.closePath();
      ctx.fillStyle = hit ? 'rgba(212, 71, 42, 0.38)' : 'rgba(46, 125, 91, 0.3)';
      ctx.fill();
      ctx.strokeStyle = hit ? '#b3301a' : '#1f6b4a';
      ctx.lineWidth = 2 * px;
      ctx.setLineDash([6 * px, 4 * px]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `600 ${12 * px}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = hit ? '#8a2412' : '#14503a';
      ctx.fillText(hit ? 'Overlaps a road or landmark' : MARKS[g.t].label + ': clear', g.x, g.y - rr - 8 * px);
    }
  }
}
/* Where a landmark g would stand: its footprint, its reach, whether the point is on a landmark already (a click there
   selects it) and whether the footprint overlaps a road, rail line or another landmark (then it is refused). */
function markFootprint(g, px) {
  const sh = markShape(g);
  let rr = 0;
  for (const q of sh) rr = Math.max(rr, Math.hypot(q[0] - g.x, q[1] - g.y));
  const over = S.marks.some(
    m => Math.hypot(m.x - g.x, m.y - g.y) < Math.max(MARKS[m.t] ? MARKS[m.t].r * 0.6 : 8, 10 * px)
  );
  let hit = S.marks.some(m => MARKS[m.t] && Math.hypot(m.x - g.x, m.y - g.y) < rr + MARKS[m.t].r * 0.8);
  for (let pi = 0; pi < S.paths.length && !hit && sh.length >= 3; pi++) {
    const p = S.paths[pi],
      K = KINDS[p.kind],
      half = K.road / 2 + K.walk,
      sm2 = samplePath(p);
    for (let i = 0; i < sm2.n; i += 2) {
      if (Math.abs(sm2.x[i] - g.x) > rr + half || Math.abs(sm2.y[i] - g.y) > rr + half) continue;
      if (pointInPoly(sm2.x[i], sm2.y[i], sh) || distToPoly(sm2.x[i], sm2.y[i], sh) < half) {
        hit = true;
        break;
      }
    }
  }
  return { sh, rr, over, hit };
}
function drawHandles(p, px, active) {
  p.pts.forEach((q, i) => {
    const r = (active && i === ED.selPt ? 6.5 : 5) * px;
    ctx.beginPath();
    if (q.c) ctx.rect(q.x - r, q.y - r, 2 * r, 2 * r);
    else ctx.arc(q.x, q.y, r, 0, 7);
    ctx.fillStyle = active && i === ED.selPt ? '#d4472a' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2 * px;
    ctx.strokeStyle = '#d4472a';
    ctx.setLineDash([]);
    ctx.stroke();
  });
}
function draw() {
  drawQueued = false;
  if (APP.view !== 'map') return;
  if (dirty.terrainLayer || dirty.heights) renderTerrainLayer();
  if (dirty.zoneLayer) renderZoneLayer();
  const dpr = ED.dpr,
    v = ED.view,
    z = v.z * dpr,
    px = 1 / v.z;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#c9d2dd';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(z, 0, 0, z, cv.width / 2 - v.cx * z, cv.height / 2 - v.cy * z);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tLayer, 0, 0, WORLD, WORLD);
  ctx.globalAlpha = 0.84;
  ctx.drawImage(zLayer, 0, 0, WORLD, WORLD);
  ctx.globalAlpha = 1;
  drawDistricts(px); // only with the District tool (district-tool.js)
  // grid
  const fine = ED.snap && v.z > 1.2,
    step = fine ? 10 : 100;
  ctx.beginPath();
  for (let g = 0; g <= WORLD; g += step) {
    ctx.moveTo(g, 0);
    ctx.lineTo(g, WORLD);
    ctx.moveTo(0, g);
    ctx.lineTo(WORLD, g);
  }
  ctx.lineWidth = px;
  ctx.strokeStyle = fine ? 'rgba(21,34,58,.10)' : 'rgba(21,34,58,.13)';
  ctx.setLineDash([]);
  ctx.stroke();
  ctx.lineWidth = 2 * px;
  ctx.strokeStyle = '#15223a';
  ctx.strokeRect(0, 0, WORLD, WORLD);
  // paths
  ctx.lineJoin = 'round';
  if (ED.sel) {
    const s = samplePath(ED.sel);
    strokeSamples(s, Math.max(totalWidth(ED.sel), 3 * px) + 12 * px, 'rgba(212,71,42,.42)', 'round');
  }
  for (let pass = 0; pass < 3; pass++) for (const p of S.paths) drawOnePath(p, samplePath(p), px, pass);
  drawStations(px, false);
  for (const p of S.paths) drawOnePath(p, samplePath(p), px, 3);
  drawStations(px, true);
  drawMarks(px);
  drawBounds(px);
  // draft
  if (ED.draft) {
    const dp = ED.draft,
      pts = dp.pts.slice();
    if (ED.hover && pts.length) pts.push({ x: ED.hover.x, y: ED.hover.y, c: ED.curved ? 0 : 1 });
    if (pts.length > 1) {
      const s = buildSamples(pts, false, 3),
        fake = { kind: dp.kind, level: dp.level, bridged: dp.bridged };
      strokeSamples(s, Math.max(totalWidth(fake), 3 * px) + 8 * px, 'rgba(212,71,42,.35)', 'round');
      for (let pass = 0; pass < 4; pass++) drawOnePath(fake, s, px, pass);
      // an avenue shows red where it would be too steep (finishDraft refuses it while any of it is)
      const bad = steepStretches(dp.kind, dp.level, s);
      if (bad.length) {
        ctx.strokeStyle = '#d4472a';
        ctx.lineWidth = Math.max(totalWidth(fake), 5 * px);
        ctx.lineCap = 'butt';
        for (const [a, b] of bad) {
          ctx.beginPath();
          for (let i = a; i <= b; i++) i === a ? ctx.moveTo(s.x[i], s.y[i]) : ctx.lineTo(s.x[i], s.y[i]);
          ctx.stroke();
        }
        const m = bad[0][0];
        ctx.font = `600 ${12 * px}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#8a2412';
        ctx.fillText('Too steep for an avenue (over 8 %)', s.x[m], s.y[m] - 14 * px);
      }
    }
    drawHandles(dp, px, false);
  }
  if (ED.sel && ED.tool === 'select') drawHandles(ED.sel, px, true);
  // snap marker
  if (ED.hover && (ED.tool === 'road' || ED.tool === 'rail') && ED.hover.type) {
    ctx.beginPath();
    ctx.arc(ED.hover.x, ED.hover.y, 8 * px, 0, 7);
    ctx.lineWidth = 2 * px;
    ctx.strokeStyle = '#d4472a';
    ctx.setLineDash([]);
    ctx.stroke();
  }
  // the polygon being drawn for shading
  if (ED.zpoly && ED.zpoly.length && ED.tool === 'zone') {
    const pp = ED.zpoly.slice();
    if (ED.cursor) pp.push(ED.cursor);
    ctx.beginPath();
    pp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(212,71,42,.16)';
    ctx.fill();
    ctx.lineWidth = 2 * px;
    ctx.strokeStyle = '#d4472a';
    ctx.setLineDash([6 * px, 4 * px]);
    ctx.stroke();
    ctx.setLineDash([]);
    ED.zpoly.forEach((q, i) => {
      ctx.beginPath();
      ctx.arc(q.x, q.y, (i ? 4 : 6) * px, 0, 7);
      ctx.fillStyle = i ? '#ffffff' : '#d4472a';
      ctx.fill();
      ctx.lineWidth = 1.5 * px;
      ctx.strokeStyle = '#d4472a';
      ctx.stroke();
    });
  }
  // brush outline
  if (ED.cursor && (ED.tool === 'terrain' || (ED.tool === 'zone' && ED.zone.mode === 'brush'))) {
    const r = (ED.tool === 'terrain' ? ED.terr.size : ED.zone.size) / 2;
    ctx.beginPath();
    ctx.arc(ED.cursor.x, ED.cursor.y, r, 0, 7);
    ctx.lineWidth = 1.5 * px;
    ctx.strokeStyle = '#15223a';
    ctx.setLineDash([5 * px, 4 * px]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // start point
  const sp = S.spawn,
    r = 8 * px;
  ctx.beginPath();
  ctx.moveTo(sp.x + Math.cos(sp.a) * r * 2.6, sp.y + Math.sin(sp.a) * r * 2.6);
  ctx.lineTo(sp.x + Math.cos(sp.a + 2.2) * r * 1.2, sp.y + Math.sin(sp.a + 2.2) * r * 1.2);
  ctx.lineTo(sp.x + Math.cos(sp.a - 2.2) * r * 1.2, sp.y + Math.sin(sp.a - 2.2) * r * 1.2);
  ctx.closePath();
  ctx.fillStyle = '#d4472a';
  ctx.fill();
  ctx.lineWidth = 2 * px;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, r * 0.8, 0, 7);
  ctx.fillStyle = '#d4472a';
  ctx.fill();
  ctx.stroke();
  drawDistrictLabels(px);
  // scale bar
  let L = 1000;
  for (const c of [5, 10, 20, 50, 100, 200, 500, 1000])
    if (c * v.z >= 60) {
      L = c;
      break;
    }
  $('scale-line').style.width = L * v.z + 'px';
  $('scale-label').textContent = L >= 1000 ? L / 1000 + ' km' : L + ' m';
}
function resizeMap() {
  const r = $('stage').getBoundingClientRect();
  if (!r.width || !r.height) return;
  ED.dpr = Math.min(2, window.devicePixelRatio || 1);
  ED.w = r.width;
  ED.h = r.height;
  cv.width = Math.round(r.width * ED.dpr);
  cv.height = Math.round(r.height * ED.dpr);
  requestDraw();
}
function fitView() {
  ED.view.cx = ED.view.cy = WORLD / 2;
  ED.view.z = (Math.min(ED.w, ED.h) / WORLD) * 0.94 || 0.4;
  requestDraw();
}
function zoomAt(f, sx, sy) {
  const v = ED.view,
    wx = (sx - ED.w / 2) / v.z + v.cx,
    wy = (sy - ED.h / 2) / v.z + v.cy;
  v.z = clamp(v.z * f, 0.12, 14);
  v.cx = wx - (sx - ED.w / 2) / v.z;
  v.cy = wy - (sy - ED.h / 2) / v.z;
  requestDraw();
}
function toWorld(e) {
  const r = cv.getBoundingClientRect(),
    sx = e.clientX - r.left,
    sy = e.clientY - r.top,
    v = ED.view;
  return {
    sx,
    sy,
    x: (sx - ED.w / 2) / v.z + v.cx,
    y: (sy - ED.h / 2) / v.z + v.cy
  };
}

/* ================= picking and snapping ================= */
function nearestOnPaths(wx, wy, tolFn, exclude) {
  let best = null;
  for (let pi = S.paths.length - 1; pi >= 0; pi--) {
    const p = S.paths[pi];
    if (p === exclude) continue;
    const s = samplePath(p),
      tol = tolFn(p);
    for (let i = 0; i < s.n - 1; i++) {
      const ax = s.x[i],
        ay = s.y[i],
        dx = s.x[i + 1] - ax,
        dy = s.y[i + 1] - ay,
        l2 = dx * dx + dy * dy;
      const t = l2 ? clamp(((wx - ax) * dx + (wy - ay) * dy) / l2, 0, 1) : 0,
        qx = ax + dx * t,
        qy = ay + dy * t,
        d = Math.hypot(wx - qx, wy - qy);
      if (d <= tol && (!best || d < best.d)) best = { x: qx, y: qy, d, path: p, i };
    }
  }
  return best;
}
function snapPoint(wx, wy, exclude, free) {
  const px = 1 / ED.view.z;
  wx = clamp(wx, 0, WORLD);
  wy = clamp(wy, 0, WORLD);
  if (!free) {
    let best = null,
      bd = 10 * px;
    for (const p of S.paths) {
      if (p === exclude) continue;
      for (const q of p.pts) {
        const d = Math.hypot(q.x - wx, q.y - wy);
        if (d < bd) {
          bd = d;
          best = { x: q.x, y: q.y, type: 'point' };
        }
      }
    }
    if (ED.draft)
      ED.draft.pts.forEach((q, i) => {
        if (i === ED.draft.pts.length - 1) return;
        const d = Math.hypot(q.x - wx, q.y - wy);
        if (d < bd) {
          bd = d;
          best = { x: q.x, y: q.y, type: i === 0 ? 'first' : 'point' };
        }
      });
    if (best) return best;
    const near = nearestOnPaths(wx, wy, () => 8 * px, exclude);
    if (near) return { x: near.x, y: near.y, type: 'line' };
    if (ED.snap)
      return {
        x: Math.round(wx / 10) * 10,
        y: Math.round(wy / 10) * 10,
        type: 'grid'
      };
  }
  return { x: wx, y: wy, type: null };
}

/* ================= road and rail drafting ================= */
/* An avenue (or via triumphalis) on the ground may not climb more than 8 % over any 20 m (Nicolas, 16 Dec 2026): steep
   ground is taken in zigzags, or on a bridge or viaduct, which are exempt. Returns the too-steep stretches of a sampled
   line as [first sample, last sample] pairs. The land's own height is used; water under the line does not count. */
const AVENUE_MAX = 0.08;
function steepStretches(kind, level, s) {
  if ((kind !== 'avenue' && kind !== 'triumph') || level !== 'ground') return [];
  const bad = new Uint8Array(s.n),
    out = [];
  for (let i = 0, j = 0; i < s.n; i++) {
    while (j < s.n - 1 && s.s[j] - s.s[i] < 20) j++;
    const run = s.s[j] - s.s[i],
      a = hAt(s.x[i], s.y[i]),
      b = hAt(s.x[j], s.y[j]);
    if (run >= 12 && a > SHORE && b > SHORE && Math.abs(b - a) / run > AVENUE_MAX)
      for (let k = i; k <= j; k++) bad[k] = 1;
  }
  for (let i = 0; i < s.n; i++)
    if (bad[i]) {
      let j = i;
      while (j + 1 < s.n && bad[j + 1]) j++;
      out.push([i, j]);
      i = j;
    }
  return out;
}
function finishDraft(closed) {
  const d = ED.draft;
  if (
    d &&
    d.pts.length >= 2 &&
    steepStretches(d.kind, d.level, buildSamples(d.pts, !!closed && d.pts.length > 2, 3)).length
  ) {
    setHint(
      'Not added: this avenue is steeper than 8 % where it shows red. Take a longer route in zigzags (Backspace removes the last point), or make it a bridge or viaduct.',
      7000
    );
    requestDraw();
    return;
  }
  ED.draft = null;
  if (d && d.pts.length >= 2) {
    const p = {
      id: nextId++,
      kind: d.kind,
      level: d.level,
      h: d.h,
      bridged: !!d.bridged && d.kind === 'alley',
      closed: !!closed && d.pts.length > 2,
      pts: d.pts
    };
    S.paths.push(p);
    dirty.roads = true;
    commit({ paths: 1 });
    setHint(
      p.kind === 'rail'
        ? p.closed
          ? 'Rail loop added: trains run round it, one each way. Add stations with the Station tool.'
          : 'Rail line added. Open Ride train to travel along it. Clicking the first point again makes a loop.'
        : 'Road added. Shade the blocks beside it with the Shade tool.',
      3500
    );
  }
  requestDraw();
}
function draftClick(w, e) {
  const src = ED.tool === 'rail' ? ED.railO : ED.road;
  const sp = snapPoint(w.x, w.y, null, e.altKey),
    px = 1 / ED.view.z;
  if (!ED.draft)
    ED.draft = {
      kind: src.kind,
      level: src.level,
      h: src.h,
      water: !!src.water,
      bridged: !!src.bridged,
      pts: []
    };
  const pts = ED.draft.pts,
    last = pts[pts.length - 1];
  if (last && Math.hypot(sp.x - last.x, sp.y - last.y) < 6 * px) return finishDraft(false);
  if (pts.length >= 3 && sp.type === 'first') return finishDraft(true);
  pts.push({ x: sp.x, y: sp.y, c: ED.curved ? 0 : 1 });
  requestDraw();
}

/* ================= terrain brush ================= */
