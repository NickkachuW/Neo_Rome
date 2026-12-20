function applyTerrain(x, y, dt) {
  const R = ED.terr.size / 2,
    st = ED.terr.strength,
    mode = ED.terr.mode,
    hm = S.hm;
  const i0 = clamp(Math.floor((x - R) / HC), 0, HN),
    i1 = clamp(Math.ceil((x + R) / HC), 0, HN);
  const j0 = clamp(Math.floor((y - R) / HC), 0, HN),
    j1 = clamp(Math.ceil((y + R) / HC), 0, HN);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i * HC - x, j * HC - y);
      if (d >= R) continue;
      const w = 0.5 + 0.5 * Math.cos((Math.PI * d) / R),
        k = j * HV + i,
        rate = clamp(st * 0.35 * dt * w, 0, 1);
      if (mode === 'raise') hm[k] += st * dt * w;
      else if (mode === 'lower') hm[k] -= st * dt * w;
      else if (mode === 'level') hm[k] += (ED.terr.target - hm[k]) * rate;
      else if (mode === 'water') hm[k] += (-3.5 - hm[k]) * rate;
      else if (mode === 'terrace') hm[k] += (Math.round(hm[k] / 8) * 8 - hm[k]) * clamp(rate * 2, 0, 1);
      else if (mode === 'smooth') {
        const a = hm[k - (i > 0 ? 1 : 0)],
          b = hm[k + (i < HN ? 1 : 0)],
          c = hm[k - (j > 0 ? HV : 0)],
          e = hm[k + (j < HN ? HV : 0)];
        hm[k] += ((a + b + c + e) / 4 - hm[k]) * clamp(rate * 3, 0, 1);
      }
      hm[k] = clamp(hm[k], -12, 150);
    }
  dirty.heights = dirty.terrainLayer = dirty.zoneLayer = true;
}
function brushTick(ts) {
  const d = ED.drag;
  if (!d || d.type !== 'terrain') return;
  const dt = Math.min(0.05, (ts - d.last) / 1000);
  d.last = ts;
  if (ED.cursor && dt > 0) {
    applyTerrain(ED.cursor.x, ED.cursor.y, dt);
    d.changed = true;
    requestDraw();
  }
  requestAnimationFrame(brushTick);
}

/* ================= pointer handling ================= */
function updateReadout(w) {
  if (!w || w.x < 0 || w.y < 0 || w.x > WORLD || w.y > WORLD) {
    $('readout').textContent = 'Outside the map';
    return;
  }
  const h = hAt(w.x, w.y),
    zb = S.zone[clamp(Math.floor(w.y / ZC), 0, ZN - 1) * ZN + clamp(Math.floor(w.x / ZC), 0, ZN - 1)];
  let t =
    'x ' +
    Math.round(w.x) +
    ' m   y ' +
    Math.round(w.y) +
    ' m   ' +
    (h < 0 ? 'water ' + (-h).toFixed(1) + ' m deep' : 'ground ' + h.toFixed(1) + ' m');
  if (zb && h >= 0) {
    const z = ZONES[zoneType(zb)];
    t += '   ' + z.label + (z.mult ? ', ' + zoneFloors(zb) + ' floors' : '');
  }
  $('readout').textContent = t;
}
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.focus();
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (_) {}
  const w = toWorld(e);
  ED.cursor = w;
  if (e.button === 1 || e.button === 2 || ED.space) {
    ED.drag = { type: 'pan', sx: w.sx, sy: w.sy, moved: 0, button: e.button };
    return;
  }
  if (e.button !== 0) return;
  const px = 1 / ED.view.z;
  if (ED.tool === 'select') {
    if (ED.sel) {
      const i = ED.sel.pts.findIndex(q => Math.hypot(q.x - w.x, q.y - w.y) < 9 * px);
      if (i >= 0) {
        ED.selPt = i;
        ED.drag = { type: 'pt', moved: false };
        requestDraw();
        return;
      }
    }
    const hit = nearestOnPaths(w.x, w.y, p => Math.max(totalWidth(p) / 2, 7 * px), null);
    if (hit) {
      ED.sel = hit.path;
      ED.selPt = -1;
      syncUI();
      requestDraw();
      return;
    }
    if (ED.sel) {
      ED.sel = null;
      ED.selPt = -1;
      syncUI();
    }
    ED.drag = { type: 'pan', sx: w.sx, sy: w.sy, moved: 0, button: 0 };
    requestDraw();
  } else if (ED.tool === 'road' || ED.tool === 'rail') {
    draftClick(w, e);
  } else if (ED.tool === 'bound') {
    boundDown(w, e);
  } else if (ED.tool === 'district') {
    districtDown(w);
  } else if (ED.tool === 'zone') {
    const hill = hillOn(),
      zb = hill ? zoneByte(ED.zone.type, hillLow()) : zoneByte(ED.zone.type, ED.zone.floors[ED.zone.type] || 0);
    if (ED.zone.mode === 'poly') {
      // click to place corners; click the first corner again (or Enter, or double-click) to shade the polygon
      const pp = ED.zpoly || (ED.zpoly = []),
        sx = ED.snap ? Math.round(w.x / 10) * 10 : w.x,
        sy = ED.snap ? Math.round(w.y / 10) * 10 : w.y;
      if (pp.length >= 3 && Math.hypot(pp[0].x - w.x, pp[0].y - w.y) < 10 * px) finishZonePoly();
      else pp.push({ x: clamp(sx, 0, WORLD), y: clamp(sy, 0, WORLD) });
      requestDraw();
      return;
    }
    if (ED.zone.mode === 'fill') {
      if (w.x < 0 || w.y < 0 || w.x > WORLD || w.y > WORLD) return;
      let n;
      if (hill) {
        const H = hillMask();
        n = hillFill(H, w.x, w.y) ? hillApply(H, ED.zone.type, hillLow(), ED.zone.floors[ED.zone.type]) : -1;
      } else n = fillBlock(w.x, w.y, zb);
      if (n < 0) setHint('That spot is a road or water. Click inside a block.', 2500);
      else if (n > 0) {
        dirty.zoneLayer = true;
        commit({ zone: 1 });
        requestDraw();
        if (n > ZN * ZN * 0.2)
          setHint(
            'This area is not closed off by roads, so the shade spread across the open land. Undo if you wanted less.',
            6000
          );
      }
    } else {
      // a hill stroke shows the edge shade while you paint and turns into the hill when you let go
      paintZone(w.x, w.y, ED.zone.size / 2, zb);
      const H = hill ? hillMask() : null;
      if (H) hillCircle(H, w.x, w.y, ED.zone.size / 2);
      dirty.zoneLayer = true;
      ED.drag = { type: 'zone', zb, lx: w.x, ly: w.y, hill: H, zt: ED.zone.type };
      requestDraw();
    }
  } else if (ED.tool === 'terrain') {
    ED.terr.target = hAt(clamp(w.x, 0, WORLD), clamp(w.y, 0, WORLD));
    ED.drag = { type: 'terrain', last: performance.now(), changed: false };
    requestAnimationFrame(brushTick);
  } else if (ED.tool === 'station') {
    const at = S.stations.findIndex(st => {
      const sp = stationSpan(st);
      return Math.hypot((sp ? sp.cx : st.x) - w.x, (sp ? sp.cy : st.y) - w.y) < Math.max(12 * px, 12);
    });
    if (at >= 0) {
      S.stations.splice(at, 1);
      setHint('Station removed.', 2500);
    } else {
      const hit = nearestOnPaths(w.x, w.y, p => (p.kind === 'rail' ? Math.max(14 * px, 8) : -1), null);
      if (!hit) {
        setHint('Stations sit on rail lines. Click on a rail line, or draw one first with the Rail tool.', 4000);
        return;
      }
      S.stations.push({ x: hit.x, y: hit.y, cover: ED.stationCover ? 1 : 0 });
      setHint(
        ED.stationCover
          ? 'Station added inside a tower. Trains run through it.'
          : 'Station added. Trains now stop here.',
        3000
      );
    }
    dirty.roads = true;
    commit({ paths: 1 });
    requestDraw();
  } else if (ED.tool === 'mark') {
    const at = S.marks.findIndex(m => Math.hypot(m.x - w.x, m.y - w.y) < Math.max(12 * px, 9));
    if (at >= 0 && (MARK_FLOORS[S.marks[at].t] || MARK_SIZES[S.marks[at].t])) {
      // a temple tower or temple (or a forum): select it, so the height slider (size buttons) change it; Delete or
      // Backspace removes it
      ED.selMark = S.marks[at];
      ED.markType = ED.selMark.t;
      setHint(
        MARK_SIZES[ED.selMark.t]
          ? 'Selected. The size buttons now change this one; Delete or Backspace removes it, Esc lets go.'
          : 'Selected. The height slider now changes this one; Delete or Backspace removes it, Esc lets go.',
        4000
      );
      syncUI();
    } else if (at >= 0) {
      S.marks.splice(at, 1);
      setHint('Landmark removed.', 2500);
      dirty.roads = true;
      commit({ paths: 1 });
    } else if (w.x >= 0 && w.y >= 0 && w.x <= WORLD && w.y <= WORLD) {
      const m = { x: w.x, y: w.y, t: ED.markType, a: 0 };
      if (m.t === 'mega') m.n = ED.megaLevels;
      else if (MARK_FLOORS[m.t]) m.n = ED.markFloors[m.t];
      else if (ED.markSize && ED.markSize[m.t]) m.n = ED.markSize[m.t];
      if (m.t === 'shrine') shrineSnap(m);
      // the footprint must be clear (Nicolas, 16 Dec 2026): a landmark that would stand on a road, a rail line or
      // another landmark is not placed. Shrines snap to a road on purpose and are exempt.
      if (m.t !== 'shrine' && markFootprint(m, px).hit) {
        setHint('Not placed: the footprint overlaps a road or landmark. Move it until it shows green.', 3500);
        requestDraw();
        return;
      }
      if (MARK_FLOORS[m.t]) {
        m.n = ED.markFloors[m.t];
        ED.selMark = m;
      } else if (MARK_SIZES[m.t]) {
        m.n = ED.markSize[m.t] || MARK_SIZES[m.t].def;
        ED.selMark = m;
      } else ED.selMark = null;
      S.marks.push(m);
      dirty.roads = true;
      ED.drag = { type: 'mark', m };
    }
    requestDraw();
  } else if (ED.tool === 'spawn') {
    S.spawn.x = clamp(w.x, 0, WORLD);
    S.spawn.y = clamp(w.y, 0, WORLD);
    ED.drag = { type: 'spawn' };
    requestDraw();
  }
});
cv.addEventListener('pointermove', e => {
  const w = toWorld(e),
    d = ED.drag;
  ED.cursor = w;
  updateReadout(w);
  if (d && d.type === 'pan') {
    const dx = w.sx - d.sx,
      dy = w.sy - d.sy;
    d.moved += Math.abs(dx) + Math.abs(dy);
    d.sx = w.sx;
    d.sy = w.sy;
    ED.view.cx -= dx / ED.view.z;
    ED.view.cy -= dy / ED.view.z;
    requestDraw();
    return;
  }
  if (d && d.type === 'pt' && ED.sel) {
    const sp = snapPoint(w.x, w.y, ED.sel, e.altKey),
      q = ED.sel.pts[ED.selPt];
    if (q) {
      q.x = sp.x;
      q.y = sp.y;
      d.moved = true;
      touchPath(ED.sel);
      requestDraw();
    }
    return;
  }
  if (boundMove(w, e)) return;
  if (d && d.type === 'zone') {
    const dist = Math.hypot(w.x - d.lx, w.y - d.ly),
      n = Math.max(1, Math.ceil(dist / (ED.zone.size / 4)));
    for (let i = 1; i <= n; i++) {
      const x = lerp(d.lx, w.x, i / n),
        y = lerp(d.ly, w.y, i / n);
      paintZone(x, y, ED.zone.size / 2, d.zb);
      if (d.hill) hillCircle(d.hill, x, y, ED.zone.size / 2);
    }
    d.lx = w.x;
    d.ly = w.y;
    dirty.zoneLayer = true;
    requestDraw();
    return;
  }
  if (d && d.type === 'mark') {
    if (Math.hypot(w.x - d.m.x, w.y - d.m.y) > 6 / ED.view.z) d.m.a = Math.atan2(w.y - d.m.y, w.x - d.m.x);
    requestDraw();
    return;
  }
  if (d && d.type === 'spawn') {
    if (Math.hypot(w.x - S.spawn.x, w.y - S.spawn.y) > 6 / ED.view.z)
      S.spawn.a = Math.atan2(w.y - S.spawn.y, w.x - S.spawn.x);
    requestDraw();
    return;
  }
  if (ED.tool === 'road' || ED.tool === 'rail') ED.hover = snapPoint(w.x, w.y, null, e.altKey);
  // the landmark tool shows the footprint of what a click would place (drawMarks)
  ED.markHover = ED.tool === 'mark' ? { x: w.x, y: w.y } : null;
  requestDraw();
});
function endDrag(e) {
  const d = ED.drag;
  ED.drag = null;
  if (!d) return;
  if (d.type === 'pan' && d.button === 2 && d.moved < 5 && ED.draft) finishDraft(false);
  if (d.type === 'pt' && d.moved) commit({ paths: 1 });
  if (d.type === 'bpt' && d.moved) commit({ paths: 1 });
  if (d.type === 'zone') {
    if (d.hill) {
      hillApply(d.hill, d.zt, hillLow(d.zt), ED.zone.floors[d.zt]);
      dirty.zoneLayer = true;
      requestDraw();
    }
    commit({ zone: 1 });
  }
  if (d.type === 'terrain' && d.changed) commit({ hm: 1 });
  if (d.type === 'spawn') commit({});
  if (d.type === 'mark') commit({ paths: 1 });
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('pointerleave', () => {
  if (!ED.drag) {
    ED.cursor = null;
    ED.hover = null;
    requestDraw();
  }
});
cv.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    const w = toWorld(e);
    zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0016)), w.sx, w.sy);
  },
  { passive: false }
);
function finishZonePoly() {
  const pp = ED.zpoly;
  ED.zpoly = null;
  if (!pp || pp.length < 3) {
    requestDraw();
    return;
  }
  let n;
  if (hillOn()) {
    const H = hillMask();
    hillPoly(H, pp);
    n = hillApply(H, ED.zone.type, hillLow(), ED.zone.floors[ED.zone.type]);
  } else n = paintZonePoly(pp, zoneByte(ED.zone.type, ED.zone.floors[ED.zone.type] || 0));
  if (n) {
    dirty.zoneLayer = true;
    commit({ zone: 1 });
  } else setHint('That polygon is too small to cover any ground.', 2500);
  requestDraw();
}
cv.addEventListener('dblclick', e => {
  if (ED.tool === 'zone' && ED.zone.mode === 'poly') {
    // the double-click's first click already placed a corner on top of the last one
    if (ED.zpoly && ED.zpoly.length > 3) ED.zpoly.pop();
    finishZonePoly();
    return;
  }
  if (ED.tool === 'bound') return boundDblClick(toWorld(e));
  if (ED.tool !== 'select' || !ED.sel) return;
  const w = toWorld(e),
    px = 1 / ED.view.z,
    p = ED.sel;
  const i = p.pts.findIndex(q => Math.hypot(q.x - w.x, q.y - w.y) < 9 * px);
  if (i >= 0) {
    p.pts[i].c = p.pts[i].c ? 0 : 1;
    touchPath(p);
    commit({ paths: 1 });
    requestDraw();
    return;
  }
  const hit = nearestOnPaths(w.x, w.y, q => (q === p ? Math.max(totalWidth(p) / 2, 8 * px) : -1), null);
  if (hit && hit.path === p) {
    const s = samplePath(p),
      at = clamp(s.seg[hit.i] + 1, 1, p.pts.length);
    p.pts.splice(at, 0, { x: hit.x, y: hit.y, c: 0 });
    ED.selPt = at;
    touchPath(p);
    commit({ paths: 1 });
    requestDraw();
  }
});

/* ================= keyboard (map view) ================= */
function deleteSelection() {
  const p = ED.sel;
  if (!p) return;
  if (ED.selPt >= 0 && p.pts.length > 2) {
    p.pts.splice(ED.selPt, 1);
    ED.selPt = -1;
    touchPath(p);
  } else {
    S.paths.splice(S.paths.indexOf(p), 1);
    ED.sel = null;
    ED.selPt = -1;
    dirty.roads = true;
  }
  commit({ paths: 1 });
  syncUI();
  requestDraw();
}
function setTool(t) {
  if (ED.draft) finishDraft(false);
  ED.draft = null; // a road in progress that was refused (an avenue too steep) does not follow you to another tool
  if (ED.bdraft) finishBound(false);
  ED.zpoly = null;
  ED.tool = t;
  ED.hover = null;
  if (t !== 'select') {
    ED.sel = null;
    ED.selPt = -1;
  }
  setHint(HINTS[t] || '');
  syncUI();
  requestDraw();
}
function mapKeyDown(e) {
  const k = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'z') {
    e.preventDefault();
    e.shiftKey ? redo() : undo();
    return;
  }
  if (mod && k === 'y') {
    e.preventDefault();
    redo();
    return;
  }
  if (mod || e.altKey) return;
  if (k === ' ') {
    ED.space = true;
    e.preventDefault();
    return;
  }
  if (ED.tool === 'bound' && boundKey(k, e)) return;
  if (ED.zpoly && (k === 'escape' || k === 'enter' || k === 'backspace' || k === 'delete')) {
    e.preventDefault();
    if (k === 'enter') finishZonePoly();
    else if (k === 'escape') ED.zpoly = null;
    else if (!ED.zpoly.pop() || !ED.zpoly.length) ED.zpoly = null;
    requestDraw();
    return;
  }
  if (ED.tool === 'mark' && selMark() && (k === 'backspace' || k === 'delete')) {
    e.preventDefault();
    deleteSelMark();
    return;
  }
  if (ED.tool === 'mark' && selMark() && k === 'escape') {
    ED.selMark = null;
    syncUI();
    requestDraw();
    return;
  }
  if (k === 'escape') {
    if (ED.draft) {
      ED.draft = null;
      requestDraw();
    } else if (ED.sel) {
      ED.sel = null;
      ED.selPt = -1;
      syncUI();
      requestDraw();
    }
    return;
  }
  if (k === 'enter') {
    if (ED.draft) finishDraft(false);
    return;
  }
  if (k === 'backspace' || k === 'delete') {
    e.preventDefault();
    if (ED.draft) {
      ED.draft.pts.pop();
      if (!ED.draft.pts.length) ED.draft = null;
      requestDraw();
    } else deleteSelection();
    return;
  }
  if (k === 'c' && (ED.tool === 'road' || ED.tool === 'rail' || ED.tool === 'bound')) {
    ED.curved = !ED.curved;
    syncUI();
    requestDraw();
    return;
  }
  if (k === 'g') {
    ED.snap = !ED.snap;
    syncUI();
    requestDraw();
    return;
  }
  const tools = {
    v: 'select',
    r: 'road',
    t: 'rail',
    s: 'station',
    l: 'mark',
    z: 'zone',
    e: 'terrain',
    p: 'spawn',
    b: 'bound',
    d: 'district'
  };
  if (tools[k]) setTool(tools[k]);
}

/* ================= inspector ================= */
const segs = [];
function bindSeg(id, get, set) {
  const el = $(id);
  el.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    set(b.dataset.v);
    syncUI();
    requestDraw();
  });
  segs.push({ el, get });
}
function propTarget() {
  return ED.tool === 'select' ? ED.sel : ED.tool === 'road' ? ED.road : ED.tool === 'rail' ? ED.railO : null;
}
function setProp(key, val) {
  const t = propTarget();
  if (!t) return;
  t[key] = val;
  if (t === ED.sel) {
    touchPath(t);
    commit({ paths: 1 });
  } else if (ED.draft) ED.draft[key] = val;
}
bindSeg(
  'g-kind',
  () => {
    const t = propTarget();
    return t ? (t.kind === 'alley' && t.bridged ? 'bridged' : t.kind) : '';
  },
  v => {
    // a bridged alley (zoning item 75; Nicolas picked Alley) is an alley with skybridges across it: kind 'alley', bridged set
    const t = propTarget();
    if (t) t.bridged = v === 'bridged';
    if (t && t !== ED.sel && ED.draft) ED.draft.bridged = t.bridged;
    setProp('kind', v === 'bridged' ? 'alley' : v);
  }
);
bindSeg(
  'g-line',
  () => (ED.curved ? 'curved' : 'straight'),
  v => {
    ED.curved = v === 'curved';
  }
);
bindSeg(
  'g-level',
  () => {
    const t = propTarget();
    return t ? t.level : '';
  },
  v => setProp('level', v)
);
bindSeg(
  'g-zonemode',
  () => ED.zone.mode,
  v => {
    ED.zone.mode = v;
    ED.zpoly = null;
    setHint(
      v === 'poly'
        ? 'Click to place corners. Click the first corner, double-click or press Enter to shade. Backspace removes a corner, Esc cancels.'
        : ''
    );
  }
);
bindSeg(
  'g-zheight',
  () => (ED.zone.hill ? 'hill' : 'even'),
  v => {
    ED.zone.hill = v === 'hill';
  }
);
bindSeg(
  'g-terrain',
  () => ED.terr.mode,
  v => {
    ED.terr.mode = v;
  }
);
bindSeg(
  'g-mark',
  () => ED.markType,
  v => {
    ED.markType = v;
    if (ED.selMark && ED.selMark.t !== v) ED.selMark = null;
  }
);
// the size of a landmark that comes in sizes (the forum): the next one placed, and the selected one
bindSeg(
  'g-msize',
  () => String((selMark() && selMark().t === ED.markType ? selMark().n : ED.markSize[ED.markType]) || ''),
  v => {
    const sm = selMark();
    ED.markSize[ED.markType] = +v;
    if (sm && sm.t === ED.markType && sm.n !== +v) {
      sm.n = +v;
      dirty.roads = true;
      commit({ paths: 1 });
    }
  }
);
$('in-cover').addEventListener('change', e => {
  ED.stationCover = e.target.checked;
});
$('in-water').addEventListener('change', e => {
  setProp('water', e.target.checked);
  dirty.roads = true;
  requestDraw();
});
$('in-height').addEventListener('input', e => {
  const t = propTarget();
  if (t) {
    t.h = +e.target.value;
    if (t === ED.sel) touchPath(t);
    else if (ED.draft) ED.draft.h = t.h;
  }
  syncUI();
  requestDraw();
});
$('in-height').addEventListener('change', () => {
  if (propTarget() === ED.sel && ED.sel) commit({ paths: 1 });
});
$('in-snap').addEventListener('change', e => {
  ED.snap = e.target.checked;
  requestDraw();
});
$('in-mega').addEventListener('input', e => {
  ED.megaLevels = +e.target.value;
  for (const m of S.marks) if (m.t === 'mega') m.n = ED.megaLevels;
  dirty.roads = true;
  syncUI();
  requestDraw();
});
$('in-mega').addEventListener('change', () => commit({ paths: 1 }));
// hill brush: is it on for the chosen shade, and its floors at the edge (the shade's lowest until set)
const hillOn = () => ED.zone.hill && !!ZONES[ED.zone.type].mult;
function hillLow(zt) {
  if (zt === undefined) zt = ED.zone.type;
  const z = ZONES[zt];
  return clamp(ED.zone.low[zt] === undefined ? z.min : ED.zone.low[zt], z.min, z.max);
}
$('in-zlow').addEventListener('input', e => {
  ED.zone.low[ED.zone.type] = +e.target.value;
  syncUI();
});
// the selected temple tower or temple, if it is still on the map (undo replaces the marks, which lets go of it)
const selMark = () => (ED.selMark && S.marks.includes(ED.selMark) ? ED.selMark : null);
// its height in floors; a mark from an older save without one shows the height it is built at
function markFloors(m) {
  const mf = MARK_FLOORS[m.t];
  if (m.n) return m.n;
  if (m.t === 'emperor') return mf.def;
  const hs = hash2(m.x * 1.3, m.y * 2.1);
  return clamp(Math.round((m.t === 'pagoda' ? 150 + 70 * hs : 130 + 60 * hs) / 3.6), mf.min, mf.max);
}
let markHeightMoved = false;
$('in-mheight').addEventListener('input', e => {
  const t = ED.markType,
    sm = selMark();
  ED.markFloors[t] = +e.target.value;
  if (sm && sm.t === t) {
    sm.n = ED.markFloors[t];
    markHeightMoved = true;
  }
  syncUI();
});
$('in-mheight').addEventListener('change', () => {
  if (markHeightMoved && selMark()) commit({ paths: 1 });
  markHeightMoved = false;
});
function deleteSelMark() {
  const sm = selMark();
  ED.selMark = null;
  if (!sm) return false;
  S.marks.splice(S.marks.indexOf(sm), 1);
  setHint('Landmark removed.', 2500);
  dirty.roads = true;
  commit({ paths: 1 });
  syncUI();
  requestDraw();
  return true;
}
$('in-floors').addEventListener('input', e => {
  ED.zone.floors[ED.zone.type] = +e.target.value;
  syncUI();
});
$('in-zsize').addEventListener('input', e => {
  ED.zone.size = +e.target.value;
  syncUI();
  requestDraw();
});
$('in-tsize').addEventListener('input', e => {
  ED.terr.size = +e.target.value;
  syncUI();
  requestDraw();
});
$('in-tstrength').addEventListener('input', e => {
  ED.terr.strength = +e.target.value;
  syncUI();
});
$('btn-all-smooth').addEventListener('click', () => {
  if (ED.sel) {
    ED.sel.pts.forEach(q => (q.c = 0));
    touchPath(ED.sel);
    commit({ paths: 1 });
    requestDraw();
  }
});
$('btn-all-straight').addEventListener('click', () => {
  if (ED.sel) {
    ED.sel.pts.forEach(q => (q.c = 1));
    touchPath(ED.sel);
    commit({ paths: 1 });
    requestDraw();
  }
});
$('btn-close-loop').addEventListener('click', () => {
  if (ED.sel && ED.sel.pts.length > 2) {
    ED.sel.closed = !ED.sel.closed;
    touchPath(ED.sel);
    commit({ paths: 1 });
    syncUI();
    requestDraw();
  }
});
$('btn-delete-path').addEventListener('click', () => {
  ED.selPt = -1;
  deleteSelection();
});
document.querySelectorAll('.tool').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
$('btn-zoom-in').addEventListener('click', () => zoomAt(1.4, ED.w / 2, ED.h / 2));
$('btn-zoom-out').addEventListener('click', () => zoomAt(1 / 1.4, ED.w / 2, ED.h / 2));
$('btn-fit').addEventListener('click', fitView);
$('btn-undo').addEventListener('click', undo);
$('btn-redo').addEventListener('click', redo);

function buildZoneList() {
  const list = $('zone-list');
  list.textContent = '';
  for (const z of (isRome() ? [5, 7, 8, 10, 11, 6, 9, 4, 3, 1, 2, 0] : [1, 2, 3, 4, 5, 8, 10, 6, 9, 7, 0]).map(
    i => ZONES[i]
  )) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zone-opt';
    b.dataset.z = z.id;
    b.setAttribute('role', 'radio');
    const sw = document.createElement('i'),
      nm = document.createElement('span'),
      nt = document.createElement('small');
    nm.textContent = z.label;
    nt.textContent = z.note;
    b.append(sw, nm, nt);
    b.addEventListener('click', () => {
      ED.zone.type = z.id;
      syncUI();
    });
    list.append(b);
  }
}
buildZoneList();
const rgb = c => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
function syncUI() {
  document.querySelectorAll('.tool').forEach(b => b.classList.toggle('on', b.dataset.tool === ED.tool));
  for (const s of segs) {
    const v = s.get();
    s.el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  }
  const t = propTarget(),
    drawing = ED.tool === 'road' || ED.tool === 'rail',
    selected = ED.tool === 'select' && !!ED.sel;
  $('panel-select').hidden = ED.tool !== 'select';
  $('panel-path').hidden = !(drawing || selected);
  $('panel-zone').hidden = ED.tool !== 'zone';
  $('panel-terrain').hidden = ED.tool !== 'terrain';
  $('panel-spawn').hidden = ED.tool !== 'spawn';
  $('panel-station').hidden = ED.tool !== 'station';
  $('panel-mark').hidden = ED.tool !== 'mark';
  syncBoundUI();
  syncDistrictUI();
  $('in-cover').checked = ED.stationCover;
  if (t) {
    $('path-title').textContent = selected
      ? 'Selected ' + (t.bridged && t.kind === 'alley' ? 'bridged alley' : KINDS[t.kind].label.toLowerCase())
      : ED.tool === 'rail'
        ? 'Draw rail'
        : 'Draw road';
    $('row-kind').hidden = t.kind === 'rail';
    $('row-line').hidden = !drawing;
    $('row-snap').hidden = !drawing;
    $('path-actions').hidden = !selected;
    $('row-water').hidden = t.kind !== 'rail';
    $('in-water').checked = !!t.water;
    $('row-height').hidden = t.level !== 'elev';
    $('in-height').value = t.h;
    $('out-height').textContent = t.h + ' m';
    $('in-snap').checked = ED.snap;
    if (selected) $('btn-close-loop').textContent = t.closed ? 'Open the loop' : 'Close into a loop';
    $('path-help').textContent = drawing
      ? 'Curved lines flow smoothly through the points you click; straight lines make sharp corners. You can mix both in one line. Points snap to nearby roads; hold Alt to place freely. Backspace removes the last point, and clicking the first point closes a loop.'
      : t.level === 'ground'
        ? 'On the ground a line follows the land and bridges any water it crosses.'
        : t.level === 'bridge'
          ? 'A bridge runs level between its two ends, on piers across any valley or road below.'
          : t.level === 'flat'
            ? 'A skywalk stays at the height of its higher end and runs out level over lower ground, on piers.'
            : 'An elevated line is carried on piers at the chosen height. Elevated roads ramp down at both ends.';
  }
  const zt = ED.zone.type,
    z = ZONES[zt];
  document.querySelectorAll('#zone-list .zone-opt').forEach(b => {
    const id = +b.dataset.z,
      on = id === zt,
      zz = ZONES[id];
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on);
    const sw = b.querySelector('i');
    sw.style.background = id
      ? rgb(zoneColor(zoneByte(id, ED.zone.floors[id] || 0)))
      : 'repeating-linear-gradient(45deg,#fff 0 4px,#c9d2dd 4px 8px)';
  });
  $('row-floors').hidden = !z.mult;
  if (z.mult) {
    const f = $('in-floors');
    f.min = z.min;
    f.max = z.max;
    f.step = z.mult;
    f.value = ED.zone.floors[zt];
    $('out-floors').textContent = zoneFloors(zoneByte(zt, ED.zone.floors[zt])) + ' floors';
    $('floor-ramp').style.background = 'linear-gradient(90deg,' + rgb(z.light) + ',' + rgb(z.dark) + ')';
  }
  const hill = hillOn();
  $('row-floors').querySelector('.label').textContent = hill
    ? 'Floors in the middle'
    : 'Floors (darker shade is taller)';
  $('row-zheight').hidden = !z.mult;
  $('row-zlow').hidden = !hill;
  if (hill) {
    const f = $('in-zlow');
    f.min = z.min;
    f.max = z.max;
    f.step = z.mult;
    f.value = hillLow();
    $('out-zlow').textContent = zoneFloors(zoneByte(zt, hillLow())) + ' floors';
  }
  if (!$('panel-zone').hidden) renderBands(zt, z.mult ? zoneFloors(zoneByte(zt, ED.zone.floors[zt])) : 0);
  const mf = MARK_FLOORS[ED.markType];
  $('row-mheight').hidden = !mf;
  if (mf) {
    const f = $('in-mheight');
    f.min = mf.min;
    f.max = mf.max;
    const sm = selMark(),
      v = sm && sm.t === ED.markType ? markFloors(sm) : ED.markFloors[ED.markType];
    f.value = v;
    $('out-mheight').textContent = v + ' floors';
    $('mheight-help').textContent = sm
      ? 'Floors of 3.6 m. Changes the selected one (ringed on the map) and the next one you place. Delete or Backspace removes it, Esc lets go.'
      : 'Floors of 3.6 m. Sets the next one you place. Click one on the map to select it and change its height.';
  }
  const ms = MARK_SIZES[ED.markType];
  $('row-msize').hidden = !ms;
  if (ms) {
    const gs = $('g-msize');
    if (gs.dataset.t !== ED.markType) {
      gs.dataset.t = ED.markType;
      gs.textContent = '';
      for (const [v, label] of ms.opts) {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.v = String(v);
        b.textContent = label;
        gs.append(b);
      }
    }
    const cur = String((selMark() && selMark().t === ED.markType ? selMark().n : ED.markSize[ED.markType]) || '');
    gs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === cur));
    $('msize-help').textContent = selMark()
      ? 'Changes the selected one (ringed on the map) and the next one you place. Delete or Backspace removes it, Esc lets go.'
      : 'Sets the next one you place. Click one on the map to select it and change its size.';
  }
  $('row-mega').hidden = ED.markType !== 'mega';
  $('in-mega').value = ED.megaLevels;
  $('out-mega').textContent = ED.megaLevels + (ED.megaLevels === 1 ? ' level' : ' levels');
  $('row-zsize').hidden = ED.zone.mode !== 'brush';
  $('in-zsize').value = ED.zone.size;
  $('out-zsize').textContent = ED.zone.size + ' m';
  $('in-tsize').value = ED.terr.size;
  $('out-tsize').textContent = ED.terr.size + ' m';
  $('in-tstrength').value = ED.terr.strength;
  $('out-tstrength').textContent = ED.terr.strength + ' m/s';
  cv.style.cursor = ED.tool === 'select' ? 'default' : 'crosshair';
}

('use strict');
/* ================= 3D world ================= */
