/* ================= modern and Rome: two cities, each with its own rules and its own save ================= */
function syncModeUI() {
  const R = isRome();
  document.querySelectorAll('#mode-switch button').forEach(b => b.classList.toggle('on', b.dataset.mode === MODE.cur));
  document.documentElement.dataset.mode = MODE.cur;
  $('mi-example').hidden = R;
  $('mi-hill').hidden = R;
  $('mi-rome').hidden = !R;
  $('rail-tool-label').textContent = R ? 'Aqueduct' : 'Rail';
  document.querySelectorAll('.rome-only').forEach(b => {
    b.hidden = !R;
  });
  {
    const gm = $('g-mark');
    gm.textContent = '';
    for (const k in MARKS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.v = k;
      b.textContent = MARKS[k].label;
      b.title = MARKS[k].note || '';
      gm.append(b);
    }
    if (!MARKS[ED.markType]) ED.markType = 'pagoda';
  }
  $('mark-help').textContent = R
    ? 'Click the map to place a monument and drag to turn it. Click one to remove it; a Guild tower or Giant-order temple is selected instead, so you can change its height, and Delete or Backspace removes it. Blocks around it make room. A triumphal arch works best turned so a road runs through its middle opening.'
    : 'Click the map to place it and drag to turn it. Click a landmark to remove it. Buildings around it make room, so you can set one down in the middle of a block of towers.';
  ED.railO.h = R ? 22 : 9;
  buildZoneList();
}
async function switchMode(m) {
  if (m === MODE.cur) return;
  clearTimeout(Save.timer);
  while (Save.busy) await new Promise(r => setTimeout(r, 80));
  if (Save.edited) await saveNow();
  setView('map');
  closeMenu();
  ED.floorsByMode[MODE.cur] = ED.zone.floors;
  MODE.cur = m;
  try {
    localStorage.setItem(MODE_KEY, m);
  } catch (e) {}
  applyModeTables();
  ED.zone.floors = ED.floorsByMode[m] || ED.zone.floors;
  Save.edited = false;
  Save.dbComplete = false;
  Save.lastLocal = 0;
  Save.pending = { zone: false, hm: false };
  let local = null;
  try {
    const s = localStorage.getItem(lsKey());
    if (s) local = JSON.parse(s);
  } catch (e) {}
  if (local && applyCity(local)) Save.lastLocal = (local.meta && local.meta.savedAt) || 0;
  else {
    S.bounds = []; // the built-in cities draw no boundaries
    (isRome() ? romeCity : exampleCity)();
  }
  syncModeUI();
  refreshAfterLoad();
  fitView();
  setHint(
    isRome()
      ? 'Rome: its own city and its own save. Your modern city is kept as it was; switch back any time.'
      : 'Back to your modern city.',
    6000
  );
  if (Save.db) await loadFromDb(Save.db);
}
document
  .querySelectorAll('#mode-switch button')
  .forEach(b => b.addEventListener('click', () => switchMode(b.dataset.mode)));

/* ================= views ================= */
function setView(v) {
  if (v === APP.view) return;
  if (v === 'map') {
    if (REC.r) REC.r.stop(); // the video holds the 3D view only
    leaveWorld();
    APP.view = 'map';
    $('world-view').hidden = true;
    $('map-view').hidden = false;
    resizeMap();
    requestDraw();
    cv.focus();
  } else {
    if (ED.draft) finishDraft(false);
    enterWorld(v);
    $('gl').focus();
  }
  for (const k of ['map', 'walk', 'train']) $('view-' + k).classList.toggle('on', APP.view === k);
  updateUndoButtons();
}
$('view-map').addEventListener('click', () => setView('map'));
$('view-walk').addEventListener('click', () => setView('walk'));
$('view-train').addEventListener('click', () => setView('train'));

/* ================= city menu ================= */
function closeMenu() {
  $('menu').hidden = true;
  $('btn-menu').setAttribute('aria-expanded', 'false');
}
$('btn-menu').addEventListener('click', e => {
  e.stopPropagation();
  const open = $('menu').hidden;
  $('menu').hidden = !open;
  $('btn-menu').setAttribute('aria-expanded', String(open));
});
document.addEventListener('click', e => {
  if (!e.target.closest('.menu-wrap')) closeMenu();
  const b = e.target.closest('button');
  if (b && e.detail > 0) b.blur();
});
function replaceCity(make, note) {
  closeMenu();
  setView('map');
  S.bounds = []; // the built-in cities draw no boundaries (blankCity and applyCity set their own)
  make();
  ED.sel = null;
  ED.selPt = -1;
  ED.draft = null;
  commit({ paths: 1, zone: 1, hm: 1 });
  syncUI();
  syncSun();
  syncViews();
  fitView();
  setHint(note + ' Undo brings the previous city back.', 5000);
}
$('mi-blank').addEventListener('click', () => replaceCity(blankCity, 'Blank map ready.'));
$('mi-example').addEventListener('click', () => replaceCity(exampleCity, 'Example city loaded.'));
$('mi-hill').addEventListener('click', () => replaceCity(hillCity, 'Hill city loaded. Open Walk to climb it.'));
$('mi-show').addEventListener('click', () =>
  replaceCity(showcaseCity, 'Showcase city loaded. Open Walk and pick a place from Viewpoints, top left.')
);
$('mi-mega').addEventListener('click', () =>
  replaceCity(megaCity, 'Megastructure city loaded. Open Walk and pick a place from Viewpoints, top left.')
);
$('mi-river').addEventListener('click', () =>
  replaceCity(riverCity, 'River city loaded, 3.2 km a side. Open Walk: the city builds in tiles around you as you go.')
);
$('mi-rome').addEventListener('click', () =>
  replaceCity(romeCity, 'Example city loaded. Open Walk, or Ride train to ride the aqueducts.')
);
$('mi-copy').addEventListener('click', async () => {
  closeMenu();
  try {
    await navigator.clipboard.writeText(JSON.stringify(packCity()));
    setHint('City copied. Paste it into a note or file to keep it.', 4000);
  } catch (e) {
    setHint('Copying was blocked by the browser.', 4000);
  }
});
$('mi-download').addEventListener('click', async () => {
  closeMenu();
  if (!Save.dl) return;
  try {
    await Save.dl.save({
      filename: 'city.json',
      data: JSON.stringify(packCity())
    });
    setHint('City file saved.', 3000);
  } catch (e) {
    if (!e || e.code !== 'declined') setHint('The file could not be saved here. Use Copy city as text instead.', 5000);
  }
});
function closeDialog() {
  $('dialog').hidden = true;
  $('in-paste').value = '';
  $('in-file').value = '';
  $('dialog-error').textContent = '';
}
$('mi-import').addEventListener('click', () => {
  closeMenu();
  $('dialog').hidden = false;
  $('in-paste').focus();
});
$('dialog-cancel').addEventListener('click', closeDialog);
$('dialog').addEventListener('click', e => {
  if (e.target === $('dialog')) closeDialog();
});
$('dialog-ok').addEventListener('click', async () => {
  let text = $('in-paste').value.trim();
  const f = $('in-file').files[0];
  try {
    if (f) text = await f.text();
    if (!text) {
      $('dialog-error').textContent = 'Choose a file or paste city text first.';
      return;
    }
    const city = JSON.parse(text);
    if (!city || city.format !== 'walkable-city') throw new Error('format');
    if (!(city.meta && city.meta.style === 'rome')) {
      $('dialog-error').textContent = 'That city was made in the modern designer. Neo Rome opens Rome cities only.';
      return;
    }
    const backup = packCity();
    if (!applyCity(city)) {
      applyCity(backup);
      throw new Error('content');
    }
    closeDialog();
    replaceCity(() => {}, 'City opened.');
  } catch (e) {
    $('dialog-error').textContent = 'That is not a city saved from this page. Check that you copied the whole text.';
  }
});

/* ================= screenshots: the current view as a PNG, stamped with where it was taken ================= */
/* the current view copied into a canvas, with a stamp in the corner saying where it was taken */
function shotCanvas() {
  const walk = APP.view !== 'map',
    src = walk ? $('gl') : cv,
    c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  if (walk) renderView(); // draw a fresh frame (post-processed on High) so the canvas still holds it when copied
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const cp = W3.camera.position,
    cd = W3.camera.getWorldDirection(new THREE.Vector3()),
    P = {
      x: cp.x,
      z: cp.z,
      y: cp.y - 1.7,
      yaw: Math.atan2(cd.z, cd.x),
      pitch: Math.asin(clamp(cd.y, -1, 1))
    },
    f1 = v => (Math.round(v * 10) / 10).toFixed(1),
    hh = Math.floor(S.sun),
    mm = Math.round((S.sun - hh) * 60);
  const time = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  const stamp = walk
    ? 'Neo Rome · x ' +
      f1(P.x) +
      '  z ' +
      f1(P.z) +
      '  y ' +
      f1(P.y) +
      ' · yaw ' +
      P.yaw.toFixed(2) +
      '  pitch ' +
      P.pitch.toFixed(2) +
      ' · ' +
      time
    : 'Neo Rome map · centre x ' + f1(ED.view.cx) + '  z ' + f1(ED.view.cy) + ' · zoom ' + ED.view.z.toFixed(2);
  const fs = Math.max(13, Math.round(c.width / 90));
  g.font = '600 ' + fs + 'px "IBM Plex Mono", monospace';
  const tw = g.measureText(stamp).width;
  g.fillStyle = 'rgba(16,20,32,.72)';
  g.fillRect(0, c.height - fs * 2, tw + fs * 1.4, fs * 2);
  g.fillStyle = '#ffffff';
  g.fillText(stamp, fs * 0.7, c.height - fs * 0.62);
  c.shotName = walk
    ? 'neorome_x' +
      Math.round(P.x) +
      '_z' +
      Math.round(P.z) +
      '_y' +
      Math.round(P.y) +
      '_yaw' +
      P.yaw.toFixed(2) +
      '_p' +
      P.pitch.toFixed(2) +
      '_t' +
      time.replace(':', '') +
      '.png'
    : 'neorome_map.png';
  return c;
}
async function takeShot() {
  if (!Save.dl) {
    setHint('Saving pictures is not available in this view.', 4000);
    return;
  }
  const c = shotCanvas(),
    blob = await new Promise(r => c.toBlob(r, 'image/png'));
  try {
    await Save.dl.save({ filename: c.shotName, data: blob });
    setHint('Picture saved. Its position is written in the corner, so it can be found again.', 4000);
  } catch (e) {
    if (!e || e.code !== 'declined') setHint('The picture could not be saved here.', 4000);
  }
}
/* a plain zip (stored, not compressed: PNGs are compressed already) */
function makeZip(files) {
  const crcT =
    makeZip.t ||
    (makeZip.t = (() => {
      const t = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
      }
      return t;
    })());
  const crc = d => {
    let c = 0xffffffff;
    for (let i = 0; i < d.length; i++) c = crcT[(c ^ d[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const parts = [],
    central = [];
  let off = 0;
  for (const f of files) {
    const name = new TextEncoder().encode(f.name),
      d = f.data,
      cr = crc(d),
      h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint32(14, cr, true);
    h.setUint32(18, d.length, true);
    h.setUint32(22, d.length, true);
    h.setUint16(26, name.length, true);
    parts.push(h.buffer, name, d);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint32(16, cr, true);
    c.setUint32(20, d.length, true);
    c.setUint32(24, d.length, true);
    c.setUint16(28, name.length, true);
    c.setUint32(42, off, true);
    central.push(c.buffer, name);
    off += 30 + name.length + d.length;
  }
  const csize = central.reduce((a, p) => a + (p.byteLength || p.length), 0),
    e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, csize, true);
  e.setUint32(16, off, true);
  return new Blob([...parts, ...central, e.buffer], {
    type: 'application/zip'
  });
}
/* visit each viewpoint of a pasted list and save all the pictures as one zip */
async function runShotList(text) {
  const shots = [];
  for (const line of text.split(/\n/)) {
    const t = line.trim();
    if (!t || t[0] === '#') continue;
    const w = t.split(/[\s,]+/);
    if (w.length < 7 || w.slice(1, 7).some(v => !isFinite(+v)))
      throw new Error('Each line needs a name and six numbers: ' + t.slice(0, 40));
    shots.push({
      name: w[0].replace(/[^\w.-]/g, '_'),
      x: +w[1],
      z: +w[2],
      y: +w[3],
      yaw: +w[4],
      pitch: +w[5],
      t: +w[6]
    });
  }
  if (!shots.length) throw new Error('Paste at least one line.');
  if (APP.view === 'map') setView('walk');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let k = 0; k < 600 && !(W3.running && W3.builtVersion === cityVersion); k++) await wait(200);
  const files = [],
    P = W3.player,
    sun0 = S.sun;
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    setHint('Taking picture ' + (i + 1) + ' of ' + shots.length, 60000);
    P.x = clamp(s.x, 0.5, WORLD - 0.5);
    P.z = clamp(s.z, 0.5, WORLD - 0.5);
    P.y = s.y;
    P.yaw = s.yaw;
    P.pitch = s.pitch;
    P.flying = true;
    P.vy = 0;
    S.sun = s.t;
    setSun(s.t);
    syncSun();
    await wait(120);
    const c = shotCanvas(),
      blob = await new Promise(r => c.toBlob(r, 'image/png'));
    files.push({
      name: String(i + 1).padStart(2, '0') + '_' + s.name + '.png',
      data: new Uint8Array(await blob.arrayBuffer())
    });
  }
  S.sun = sun0;
  setSun(sun0);
  syncSun();
  setHint('Pictures taken. Saving the zip.', 4000);
  await Save.dl.save({ filename: 'neorome_shots.zip', data: makeZip(files) });
  setHint(shots.length + ' pictures saved in neorome_shots.zip.', 5000);
}
$('mi-shots').addEventListener('click', () => {
  closeMenu();
  $('shots-dialog').hidden = false;
  $('in-shots').focus();
});
$('shots-cancel').addEventListener('click', () => {
  $('shots-dialog').hidden = true;
});
$('shots-ok').addEventListener('click', async () => {
  $('shots-error').textContent = '';
  const text = $('in-shots').value;
  $('shots-dialog').hidden = true;
  try {
    await runShotList(text);
  } catch (e) {
    if (e && e.code === 'declined') return;
    $('shots-dialog').hidden = false;
    $('shots-error').textContent = (e && e.message) || 'The pictures could not be saved.';
  }
});
$('btn-shot').addEventListener('click', takeShot);

/* ================= video: the 3D view recorded as it is drawn, saved as MP4 (WebM where MP4 can't be made) ================= */
const REC = { r: null, chunks: [], t0: 0, timer: 0, max: 300 };
const recType = () =>
  ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(
    t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)
  );
const recSupported = () => !!(window.MediaRecorder && $('gl').captureStream && recType());
function recToggle() {
  if (REC.r) {
    REC.r.stop();
    return;
  }
  if (APP.view === 'map') {
    setHint('Open Walk or Ride train first: the video records the 3D view.', 4000);
    return;
  }
  if (!Save.dl || !recSupported()) {
    setHint('Recording video is not available in this browser.', 4000);
    return;
  }
  const type = recType(),
    r = (REC.r = new MediaRecorder($('gl').captureStream(30), { mimeType: type, videoBitsPerSecond: 16e6 }));
  REC.chunks = [];
  r.ondataavailable = e => {
    if (e.data && e.data.size) REC.chunks.push(e.data);
  };
  r.onstop = async () => {
    clearInterval(REC.timer);
    REC.r = null;
    $('btn-rec').classList.remove('on');
    $('btn-rec').textContent = 'Record';
    const blob = new Blob(REC.chunks, { type: type.split(';')[0] }),
      d = new Date(),
      p2 = v => String(v).padStart(2, '0');
    REC.chunks = [];
    const name =
      'neorome_' +
      d.getFullYear() +
      p2(d.getMonth() + 1) +
      p2(d.getDate()) +
      '_' +
      p2(d.getHours()) +
      p2(d.getMinutes()) +
      (type.includes('mp4') ? '.mp4' : '.webm');
    try {
      await Save.dl.save({ filename: name, data: blob });
      setHint('Video saved (' + Math.round(blob.size / 1e6) + ' MB).', 4000);
    } catch (e) {
      if (!e || e.code !== 'declined') setHint('The video could not be saved here.', 4000);
    }
  };
  r.start(1000);
  REC.t0 = performance.now();
  $('btn-rec').classList.add('on');
  const tick = () => {
    const s = Math.floor((performance.now() - REC.t0) / 1000);
    $('btn-rec').textContent = 'Stop ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if (s >= REC.max && REC.r) REC.r.stop();
  };
  tick();
  REC.timer = setInterval(tick, 500);
  setHint('Recording. Press R or Stop to save the video. The panels are not in the video, only the city.', 4000);
}
$('btn-rec').addEventListener('click', recToggle);

/* ================= positions: read where you are, copy it, or paste one and go there ================= */
function posNow() {
  const cp = W3.camera.position,
    cd = W3.camera.getWorldDirection(new THREE.Vector3());
  return {
    x: cp.x,
    z: cp.z,
    y: cp.y - 1.7,
    yaw: Math.atan2(cd.z, cd.x),
    pitch: Math.asin(clamp(cd.y, -1, 1)),
    t: S.sun
  };
}
function posText(p) {
  return [p.x.toFixed(1), p.z.toFixed(1), p.y.toFixed(1), p.yaw.toFixed(2), p.pitch.toFixed(2), (+p.t).toFixed(2)].join(
    ' '
  );
}
/* accepts the plain numbers above (optionally after a name), or the stamp written on a screenshot */
function parsePos(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const lab = k => {
    const m = t.match(new RegExp('\\b' + k + '\\s*(-?\\d+(?:\\.\\d+)?)', 'i'));
    return m ? +m[1] : null;
  };
  if (lab('x') !== null && lab('z') !== null) {
    const tm = t.match(/(\d{1,2}):(\d{2})/);
    return {
      x: lab('x'),
      z: lab('z'),
      y: lab('y'),
      yaw: lab('yaw'),
      pitch: lab('pitch'),
      t: tm ? +tm[1] + +tm[2] / 60 : null
    };
  }
  const n = (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  if (n.length < 2) return null;
  return {
    x: n[0],
    z: n[1],
    y: n.length > 2 ? n[2] : null,
    yaw: n.length > 3 ? n[3] : null,
    pitch: n.length > 4 ? n[4] : null,
    t: n.length > 5 ? n[5] : null
  };
}
function goToPos(p) {
  const P = W3.player;
  if (!p || !isFinite(p.x) || !isFinite(p.z)) return false;
  P.x = clamp(p.x, 0.5, WORLD - 0.5);
  P.z = clamp(p.z, 0.5, WORLD - 0.5);
  // the surface under the saved height, so a view inside a building or under a deck stays there
  const hasY = p.y != null && isFinite(p.y),
    ground = surfaceAt(P.x, P.z, hasY ? p.y + 1 : 1e6);
  if (hasY && p.y > ground + 0.3) {
    P.y = p.y;
    P.flying = true;
  } else {
    P.y = ground;
    P.flying = false;
  }
  P.vy = 0;
  if (p.yaw != null && isFinite(p.yaw)) P.yaw = p.yaw;
  if (p.pitch != null && isFinite(p.pitch)) P.pitch = clamp(p.pitch, -1.5, 1.5);
  if (p.t != null && isFinite(p.t)) {
    S.sun = clamp(p.t, 0, 24);
    setSun(S.sun);
    syncSun();
  }
  return true;
}
$('pos-go').addEventListener('click', () => {
  const ok = goToPos(parsePos($('pos-in').value));
  $('pos-msg').textContent = ok ? '' : 'That doesn’t look like a position.';
  if (ok) {
    $('pos-in').value = '';
    $('gl').focus();
  }
});
function syncViews() {
  const sel = $('pos-views'),
    cur = sel.value;
  sel.textContent = '';
  const o0 = document.createElement('option');
  o0.value = '';
  o0.textContent = (S.views || []).length ? 'Viewpoints (' + S.views.length + ')' : 'Viewpoints';
  sel.appendChild(o0);
  (S.views || []).forEach((v, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = v.n;
    sel.appendChild(o);
  });
  sel.value = cur && S.views[+cur] ? cur : '';
  $('pos-del').hidden = sel.value === '';
}
$('pos-views').addEventListener('change', e => {
  const v = S.views[+e.target.value];
  $('pos-del').hidden = !v;
  if (v && e.target.value !== '') {
    goToPos(v);
    $('pos-msg').textContent = '';
    $('gl').focus();
  }
});
$('pos-save').addEventListener('click', () => {
  const p = posNow(),
    name = $('pos-in').value.trim() || 'View ' + ((S.views || []).length + 1);
  if (parsePos(name) && /^-?\d/.test(name)) {
    $('pos-msg').textContent = 'Type a name for the view, not numbers.';
    return;
  }
  (S.views = S.views || []).push({
    n: name.slice(0, 60),
    x: p.x,
    z: p.z,
    y: p.y,
    yaw: p.yaw,
    pitch: p.pitch,
    t: S.sun
  });
  $('pos-in').value = '';
  syncViews();
  $('pos-views').value = String(S.views.length - 1);
  $('pos-del').hidden = false;
  onCityChanged({});
  $('pos-msg').textContent = 'Saved.';
});
$('pos-del').addEventListener('click', () => {
  const i = +$('pos-views').value;
  if (!S.views[i]) return;
  S.views.splice(i, 1);
  $('pos-views').value = '';
  syncViews();
  onCityChanged({});
});
$('pos-in').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('pos-go').click();
  e.stopPropagation();
});
$('pos-copy').addEventListener('click', async () => {
  const txt = posText(posNow());
  try {
    await navigator.clipboard.writeText(txt);
    $('pos-msg').textContent = 'Copied';
  } catch (e) {
    $('pos-in').value = txt;
    $('pos-in').select();
    $('pos-msg').textContent = 'Press Ctrl+C to copy';
  }
  setTimeout(() => {
    $('pos-msg').textContent = '';
  }, 2500);
});

/* ================= keyboard ================= */
window.addEventListener('keydown', e => {
  const t = e.target,
    typing = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type !== 'range' && t.type !== 'checkbox'));
  if (!$('dialog').hidden) {
    if (e.key === 'Escape') closeDialog();
    return;
  }
  if (typing) return;
  if (e.key === 'Escape') closeMenu();
  if (APP.view === 'map') {
    mapKeyDown(e);
    return;
  }
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'm') {
    setView('map');
    return;
  }
  if (k === 'k') {
    takeShot();
    return;
  }
  if (k === 'r') {
    recToggle();
    return;
  }
  W3.keys.add(k);
  if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  W3.keys.delete(k);
  if (k === ' ') ED.space = false;
});
window.addEventListener('blur', () => {
  W3.keys.clear();
  ED.space = false;
});

/* ================= start ================= */
(function boot() {
  let local = null;
  MODE.cur = 'rome';
  applyModeTables();
  ED.zone.floors = ED.floorsByMode.rome;
  try {
    const s = localStorage.getItem(lsKey());
    if (s) local = JSON.parse(s);
  } catch (e) {}
  if (local && applyCity(local)) Save.lastLocal = (local.meta && local.meta.savedAt) || 0;
  else (isRome() ? romeCity : exampleCity)();
  syncModeUI();
  histReset();
  syncUI();
  syncSun();
  resizeMap();
  fitView();
  setHint(
    local
      ? 'Your Neo Rome city is back where you left it.'
      : 'This is the Neo Rome example city. Draw on it, or open City and choose New blank map.',
    9000
  );
  if (window.ResizeObserver) {
    new ResizeObserver(resizeMap).observe($('stage'));
    new ResizeObserver(resizeWorld).observe($('world-view'));
  } else
    window.addEventListener('resize', () => {
      resizeMap();
      resizeWorld();
    });
  connectStore();
})();
