/* ================= boundaries of light (zoning item 57) =================
   A boundary is a line the player draws, open or closed; it is not a street and never cuts blocks. The world builds a
   low travertine kerb along it with a steady strip of red-orange light, and an arched gate where a street crosses it
   (07-buildings/81-drawn-lines.js). Kept apart from S.paths so no road code ever sees it: S.bounds holds
   { pts: [{ x, y, c }], closed } (c = a sharp corner), saved as meta.bounds = [{ c, p: [x, y, c, ...] }]. */
function packBounds() {
  return (S.bounds || []).map(b => ({
    c: b.closed ? 1 : 0,
    p: b.pts.flatMap(q => [Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10, q.c ? 1 : 0])
  }));
}
function unpackBounds(arr) {
  const out = [];
  for (const a of Array.isArray(arr) ? arr : []) {
    if (!a || !Array.isArray(a.p)) continue;
    const pts = [];
    for (let i = 0; i + 2 < a.p.length; i += 3)
      if (isFinite(a.p[i]) && isFinite(a.p[i + 1])) pts.push({ x: +a.p[i], y: +a.p[i + 1], c: a.p[i + 2] ? 1 : 0 });
    if (pts.length >= 2) out.push({ pts, closed: !!a.c && pts.length > 2 });
  }
  return out;
}
// the boundary's samples every 2 m (cached like a path's)
const boundSamples = b => samplePath(b);
const touchBound = b => {
  if (b._s) b._s = null;
};

ED.bdraft = null; // the boundary being drawn: { pts }
ED.bsel = null; // the selected boundary
ED.bselPt = -1;

function nearestBound(wx, wy, tol) {
  let best = null;
  for (const b of S.bounds) {
    const s = boundSamples(b);
    for (let i = 0; i < s.n - 1; i++) {
      const ax = s.x[i],
        ay = s.y[i],
        dx = s.x[i + 1] - ax,
        dy = s.y[i + 1] - ay,
        l2 = dx * dx + dy * dy,
        t = l2 ? clamp(((wx - ax) * dx + (wy - ay) * dy) / l2, 0, 1) : 0,
        d = Math.hypot(wx - ax - dx * t, wy - ay - dy * t);
      if (d <= tol && (!best || d < best.d)) best = { b, d, i, x: ax + dx * t, y: ay + dy * t };
    }
  }
  return best;
}
// where a click lands: on a boundary's point, the draft's first point, the 10 m grid, or free (Alt)
function boundSnap(w, free) {
  const px = 1 / ED.view.z;
  let x = clamp(w.x, 0, WORLD),
    y = clamp(w.y, 0, WORLD);
  if (free) return { x, y, type: null };
  const d = ED.bdraft;
  if (d && d.pts.length >= 3 && Math.hypot(d.pts[0].x - x, d.pts[0].y - y) < 10 * px)
    return { x: d.pts[0].x, y: d.pts[0].y, type: 'first' };
  for (const b of S.bounds)
    for (const q of b.pts) if (Math.hypot(q.x - x, q.y - y) < 10 * px) return { x: q.x, y: q.y, type: 'point' };
  if (ED.snap) return { x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10, type: 'grid' };
  return { x, y, type: null };
}
function finishBound(closed) {
  const d = ED.bdraft;
  ED.bdraft = null;
  if (d && d.pts.length >= 2) {
    const b = { pts: d.pts, closed: !!closed && d.pts.length > 2 };
    S.bounds.push(b);
    ED.bsel = b;
    ED.bselPt = -1;
    commit({ paths: 1 });
    setHint(
      'Boundary added. Streets that cross it get a gate. Click it to select it, drag its points to reshape it.',
      4000
    );
  }
  syncUI();
  requestDraw();
}
function boundDown(w, e) {
  const px = 1 / ED.view.z;
  if (ED.bdraft) {
    const sp = boundSnap(w, e.altKey),
      pts = ED.bdraft.pts,
      last = pts[pts.length - 1];
    if (sp.type === 'first') return finishBound(true);
    if (last && Math.hypot(sp.x - last.x, sp.y - last.y) < 6 * px) return finishBound(false);
    pts.push({ x: sp.x, y: sp.y, c: ED.curved ? 0 : 1 });
    requestDraw();
    return;
  }
  const b = ED.bsel && S.bounds.includes(ED.bsel) ? ED.bsel : null;
  if (b) {
    const i = b.pts.findIndex(q => Math.hypot(q.x - w.x, q.y - w.y) < 9 * px);
    if (i >= 0) {
      ED.bselPt = i;
      ED.drag = { type: 'bpt', moved: false };
      requestDraw();
      return;
    }
  }
  const hit = nearestBound(w.x, w.y, 7 * px);
  if (hit) {
    ED.bsel = hit.b;
    ED.bselPt = -1;
    syncUI();
    requestDraw();
    return;
  }
  if (b) {
    // a click on empty map lets go of the selection; the next one starts a new boundary
    ED.bsel = null;
    ED.bselPt = -1;
    syncUI();
    requestDraw();
    return;
  }
  const sp = boundSnap(w, e.altKey);
  ED.bdraft = { pts: [{ x: sp.x, y: sp.y, c: ED.curved ? 0 : 1 }] };
  requestDraw();
}
function boundMove(w, e) {
  const d = ED.drag;
  if (d && d.type === 'bpt' && ED.bsel) {
    const q = ED.bsel.pts[ED.bselPt];
    if (q) {
      q.x = clamp(e.altKey || !ED.snap ? w.x : Math.round(w.x / 10) * 10, 0, WORLD);
      q.y = clamp(e.altKey || !ED.snap ? w.y : Math.round(w.y / 10) * 10, 0, WORLD);
      d.moved = true;
      touchBound(ED.bsel);
    }
    requestDraw();
    return true;
  }
  if (ED.tool === 'bound') ED.hover = boundSnap(w, e.altKey);
  return false;
}
function boundDblClick(w) {
  if (ED.bdraft) {
    // the double-click's first click already placed a point on top of the last one
    const pts = ED.bdraft.pts;
    if (pts.length > 2) pts.pop();
    finishBound(false);
    return;
  }
  const b = ED.bsel && S.bounds.includes(ED.bsel) ? ED.bsel : null;
  if (!b) return;
  const px = 1 / ED.view.z,
    i = b.pts.findIndex(q => Math.hypot(q.x - w.x, q.y - w.y) < 9 * px);
  if (i >= 0) {
    b.pts[i].c = b.pts[i].c ? 0 : 1;
  } else {
    const hit = nearestBound(w.x, w.y, 8 * px);
    if (!hit || hit.b !== b) return;
    const at = clamp(boundSamples(b).seg[hit.i] + 1, 1, b.pts.length);
    b.pts.splice(at, 0, { x: hit.x, y: hit.y, c: 0 });
    ED.bselPt = at;
  }
  touchBound(b);
  commit({ paths: 1 });
  requestDraw();
}
function deleteBound() {
  const b = ED.bsel && S.bounds.includes(ED.bsel) ? ED.bsel : null;
  if (!b) return;
  if (ED.bselPt >= 0 && b.pts.length > 2) {
    b.pts.splice(ED.bselPt, 1);
    if (b.pts.length < 3) b.closed = false;
    touchBound(b);
  } else {
    S.bounds.splice(S.bounds.indexOf(b), 1);
    ED.bsel = null;
  }
  ED.bselPt = -1;
  commit({ paths: 1 });
  syncUI();
  requestDraw();
}
// keys while the Boundary tool is on; true when the key was used
function boundKey(k, e) {
  if (k === 'enter' && ED.bdraft) {
    finishBound(false);
    return true;
  }
  if (k === 'escape') {
    if (ED.bdraft) ED.bdraft = null;
    else if (ED.bsel) {
      ED.bsel = null;
      ED.bselPt = -1;
      syncUI();
    } else return false;
    requestDraw();
    return true;
  }
  if (k === 'backspace' || k === 'delete') {
    e.preventDefault();
    if (ED.bdraft) {
      ED.bdraft.pts.pop();
      if (!ED.bdraft.pts.length) ED.bdraft = null;
      requestDraw();
    } else deleteBound();
    return true;
  }
  return false;
}
// on the map: a dark line with the warm light down its middle; the draft and the selection with their points
function drawBoundLine(s, px, closedPts) {
  if (s.n < 2) return;
  strokeSamples(s, Math.max(2.2, 3.2 * px), '#5a2a1c', 'round');
  strokeSamples(s, Math.max(0.8, 1.4 * px), '#ff7a1a', 'round');
}
function drawBounds(px) {
  const sel = ED.tool === 'bound' && ED.bsel && S.bounds.includes(ED.bsel) ? ED.bsel : null;
  if (sel) strokeSamples(boundSamples(sel), 12 * px, 'rgba(212,71,42,.35)', 'round');
  for (const b of S.bounds) drawBoundLine(boundSamples(b), px);
  if (sel) {
    const keep = ED.selPt;
    ED.selPt = ED.bselPt;
    drawHandles(sel, px, true);
    ED.selPt = keep;
  }
  if (ED.tool === 'bound' && ED.bdraft) {
    const pts = ED.bdraft.pts.slice();
    if (ED.hover) pts.push({ x: ED.hover.x, y: ED.hover.y, c: ED.curved ? 0 : 1 });
    if (pts.length > 1) drawBoundLine(buildSamples(pts, false, 3), px);
    drawHandles(ED.bdraft, px, false);
    if (ED.hover && ED.hover.type) {
      ctx.beginPath();
      ctx.arc(ED.hover.x, ED.hover.y, 8 * px, 0, 7);
      ctx.lineWidth = 2 * px;
      ctx.strokeStyle = '#d4472a';
      ctx.setLineDash([]);
      ctx.stroke();
    }
  }
}
// the Boundary panel
function syncBoundUI() {
  const b = ED.bsel && S.bounds.includes(ED.bsel) ? ED.bsel : null;
  $('panel-bound').hidden = ED.tool !== 'bound';
  $('bound-actions').hidden = !b;
  $('bound-title').textContent = b ? 'Selected boundary' : 'Boundary of light';
  if (b) $('btn-bound-loop').textContent = b.closed ? 'Open the loop' : 'Close into a loop';
  $('in-bsnap').checked = ED.snap;
}
$('btn-bound-loop').addEventListener('click', () => {
  const b = ED.bsel;
  if (b && S.bounds.includes(b) && b.pts.length > 2) {
    b.closed = !b.closed;
    touchBound(b);
    commit({ paths: 1 });
    syncUI();
    requestDraw();
  }
});
$('btn-bound-delete').addEventListener('click', () => {
  ED.bselPt = -1;
  deleteBound();
});
$('in-bsnap').addEventListener('change', e => {
  ED.snap = e.target.checked;
  requestDraw();
});
bindSeg(
  'g-bline',
  () => (ED.curved ? 'curved' : 'straight'),
  v => {
    ED.curved = v === 'curved';
  }
);
