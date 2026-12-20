('use strict');
/* ================= saving ================= */
const lsKey = () => 'neo-rome-city',
  dbPre = () => 'neorome/',
  MODE_KEY = 'neo-rome-mode',
  SAVE_VERSION = 3;
const Save = {
  db: null,
  dl: null,
  pending: { zone: false, hm: false },
  timer: 0,
  busy: false,
  again: false,
  edited: false,
  lastLocal: 0,
  dbComplete: false
};
function setSaveState(text, warn) {
  const el = $('save-state');
  el.textContent = text;
  el.classList.toggle('warn', !!warn);
}
function onCityChanged(what) {
  Save.edited = true;
  if (what.zone) Save.pending.zone = true;
  if (what.hm) Save.pending.hm = true;
  setSaveState('Saving');
  clearTimeout(Save.timer);
  Save.timer = setTimeout(saveNow, 1500);
}
async function saveNow() {
  if (Save.busy) {
    Save.again = true;
    return;
  }
  Save.busy = true;
  const p = Save.pending;
  Save.pending = { zone: false, hm: false };
  const city = packCity(),
    pre = dbPre();
  let localOK = false,
    dbOK = false;
  try {
    localStorage.setItem(lsKey(), JSON.stringify(city));
    localOK = true;
  } catch (e) {}
  if (Save.db) {
    try {
      if (p.hm || !Save.dbComplete) await Save.db.doc(pre + 'terrain').set(city.terrain);
      if (p.zone || !Save.dbComplete) {
        await Save.db.doc(pre + 'zones').set(city.zones);
        await Save.db.doc(pre + 'districts').set(city.districts); // districts are edited like zones
      }
      await Save.db.doc(pre + 'meta').set(city.meta);
      Save.dbComplete = true;
      dbOK = true;
    } catch (e) {
      Save.pending.zone = Save.pending.zone || p.zone;
      Save.pending.hm = Save.pending.hm || p.hm;
      if (e && e.code === 'invalid_argument') Save.db = null; // this viewer cannot write here
    }
  }
  Save.busy = false;
  if (dbOK) setSaveState('Saved');
  else if (localOK) setSaveState('Saved in this browser only', !!Save.db);
  else setSaveState('Could not save. Use City, then Copy city as text, to keep a copy.', true);
  if (Save.again) {
    Save.again = false;
    saveNow();
  }
}
function refreshAfterLoad() {
  histReset();
  ED.sel = null;
  ED.selPt = -1;
  ED.draft = null;
  syncUI();
  syncSun();
  requestDraw();
  if (APP.view !== 'map') enterWorld(APP.view);
}
async function connectStore() {
  if (!(window.claude && window.claude.use)) {
    setSaveState('Saves in this browser only');
    return;
  }
  setSaveState('Looking for your saved city');
  let db = null,
    dl = null;
  try {
    [db, dl] = await Promise.all([window.claude.use('db'), window.claude.use('downloads')]);
  } catch (e) {}
  if (dl) {
    Save.dl = dl;
    $('mi-download').hidden = false;
  }
  $('btn-shot').hidden = !dl;
  $('btn-rec').hidden = !dl || !recSupported();
  $('mi-shots').hidden = !dl;
  if (!db) {
    setSaveState('Saves in this browser only');
    return;
  }
  await loadFromDb(db);
}
async function loadFromDb(db) {
  const pre = dbPre(),
    mode = MODE.cur;
  try {
    const late = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000));
    const meta = await Promise.race([db.doc(pre + 'meta').get(), late]);
    Save.db = db;
    if (MODE.cur !== mode) return;
    if (meta.exists) {
      const m = meta.data();
      Save.dbComplete = (m.savedAt || 0) >= Save.lastLocal;
      if (!Save.edited && (m.savedAt || 0) > Save.lastLocal) {
        const [t, z, d] = await Promise.race([
          Promise.all([db.doc(pre + 'terrain').get(), db.doc(pre + 'zones').get(), db.doc(pre + 'districts').get()]),
          late
        ]);
        if (
          MODE.cur === mode &&
          t.exists &&
          z.exists &&
          !Save.edited &&
          applyCity({ meta: m, terrain: t.data(), zones: z.data(), districts: d && d.exists ? d.data() : undefined })
        )
          refreshAfterLoad();
      }
    }
    if (!Save.edited) setSaveState('Changes save automatically');
  } catch (e) {
    if (!Save.edited) setSaveState(Save.db ? 'Changes save automatically' : 'Saves in this browser only');
  }
}
