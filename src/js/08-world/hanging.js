/* ---------- the hanging funiculars' cars (plans in 01-map/hanging.js, girders, arches and station houses in
   07-buildings/98-hanging.js) ----------
   Two cars on each line, one on each girder: an oxblood cabin with cream bands and glass at both ends, hanging from two
   bogies by hangers of different length, so it stays level however steep the line (the rails are raised on steep
   stretches for that: 01-map/hanging.js). Each shuttles from one end of its line to
   the other and back, stopping at every station for 14 s with its doors open on its station houses' side (the left
   girder's car on the left, the right one's on the right). They are in W3.hang, which walking.js counts among the
   vehicles you can walk into. */
const HANG_DIMS = {
  fam: 'tram',
  hang: true,
  L: 5.3,
  FY: 0.55,
  HW: 1.12,
  OW: 1.24,
  CE: 2.75,
  body: 'hangBody',
  roof: 'mRoof',
  stripe: 'hangBand'
};
function buildHanging(city) {
  W3.hang = [];
  const lines = typeof hangLines === 'function' ? hangLines() : [];
  if (!lines.length) return;
  const M3 = W3.mats;
  if (!M3.hangBody) {
    M3.hangBody = new THREE.MeshLambertMaterial({ color: lin(0x6e1a17) });
    M3.hangBand = new THREE.MeshLambertMaterial({ color: lin(0xe6d6b0) });
  }
  const tpl = trainCarTpl('tram', ['glass', 'glass'], 0, HANG_DIMS),
    D = HANG_DIMS;
  // the bogies and the hangers over the roof: a dark steel beam on the roof, and at each end a hanger up to a bogie
  // that runs inside its girder. The cabin hangs level, so on a slope the uphill hanger is the longer; place() sets
  // their lengths each frame.
  const bogie = () => {
    const g = new THREE.Group(),
      m = M3.wall.hangSteel || M3.mDark,
      add = (w, h, d, x, y, z) => {
        const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        me.position.set(x, y, z);
        me.castShadow = true;
        g.add(me);
        return me;
      };
    add(2 * D.L - 1.2, 0.18, 0.5, 0, D.CE + 0.09, 0); // the roof beam
    g.userData.ends = [-D.L + 1.4, D.L - 1.4].map(x => ({
      x,
      hanger: add(0.22, 1, 0.22, x, 0, 0),
      truck: add(1.6, 0.35, 0.6, x, 0, 0) // the bogie, its wheels inside the girder
    }));
    return g;
  };
  let id = 990;
  for (const L of lines) {
    const stops = L.stations.map(st => st.s);
    for (const sd of [1, -1]) {
      const g = trainCarGroup(tpl),
        bg = bogie();
      g.add(bg);
      city.add(g);
      const t = {
        kind: 'hang',
        line: L.name,
        cars: [g],
        v: sd * HANG.GIRD,
        // the left car starts at the line's start, the right at its end
        s: sd > 0 ? stops[0] : stops[stops.length - 1],
        dir: sd > 0 ? 1 : -1,
        next: sd > 0 ? 1 : stops.length - 2,
        speed: 0,
        wait: 8 + (sd > 0 ? 0 : 5),
        doors: 0,
        // the car faces along the line; its +z is the line's left (hangAt's +v)
        doorSide: sd > 0 ? 1 : -1,
        id: id++
      };
      W3.hang.push(t);
      const place = () => {
        const a = hangAt(L, t.s, t.v);
        const y0 = hangCarY(L, t.s);
        g.position.set(a[0], y0, a[1]);
        // each hanger from the roof beam up to the girder's underside over it (local +x is along the line)
        for (const e of bg.userData.ends) {
          const top = hangRail(L, clamp(t.s + e.x, 0, L.len)) - 1.15 - y0,
            bot = D.CE + 0.18,
            h = Math.max(0.05, top - bot);
          e.hanger.scale.y = h;
          e.hanger.position.y = bot + h / 2;
          e.truck.position.y = top + 0.1;
        }
        g.rotation.set(0, -Math.atan2(L.ay, L.ax), 0);
        const cp = W3.camera.position,
          d2 = (a[0] - cp.x) ** 2 + (a[1] - cp.z) ** 2;
        g.userData.inner.visible = d2 < 40000;
        g.visible = d2 < 900 * 900;
      };
      const step = dt => {
        let want = false;
        if (t.wait > 0) {
          t.wait -= dt;
          want = t.wait > 2.2;
        } else if (t.doors > 0.01) want = false;
        else {
          const target = stops[t.next],
            left = Math.abs(target - t.s),
            vlim = Math.min(HANG.SPEED, Math.sqrt(2 * 0.6 * left) + 0.15);
          t.speed = t.speed < vlim ? Math.min(vlim, t.speed + 0.6 * dt) : Math.max(vlim, t.speed - 1.2 * dt);
          t.s += t.dir * t.speed * dt;
          if (left - t.speed * dt <= 0.05) {
            t.s = target;
            t.speed = 0;
            t.wait = 14;
            if (t.next === stops.length - 1 || t.next === 0) t.dir = -t.dir;
            t.next += t.dir;
          }
        }
        trainDoorsStep(t, dt, want);
        place();
      };
      step(0);
      W3.movers.push(step);
    }
  }
  W3.hangLog = Object.assign(W3.hangLog || {}, { cars: W3.hang.length });
}
