/* ---------- metro trains on line M1 (plan in 01-map/metro.js, tunnels and stations in 07-buildings/98-metro.js) ----------
   One train on each track, three "Metro of the Empire" cars with a front window at both ends, shuttling between the
   line's end stations and stopping at every station for 16 s with its doors open on the platform's side. They go
   ahead one way and back the other, as the ferry does. They are in W3.metro, which walking.js counts among the
   vehicles you can walk into. */
function buildMetro(city) {
  W3.metro = [];
  const MP = typeof metroPlan === 'function' ? metroPlan() : null;
  if (!MP || MP.stations.length < 2) return;
  const D = TRAIN_DIMS,
    pitch = 2 * D.L + 0.6,
    stops = MP.stations.map(st => st.s).sort((a, b) => a - b);
  const make = () => [
    trainCarGroup(trainCarTpl('metro', ['glass', 'gang'], 0, D)),
    trainCarGroup(trainCarTpl('metro', ['gang', 'gang'], 0, D)),
    trainCarGroup(trainCarTpl('metro', ['gang', 'glass'], 0, D))
  ];
  const trains = [
    // the east track's train starts north, going south; the west track's starts south, going north
    { v: METRO.TRACK, s: stops[0], dir: 1, next: 1, doorSide: -1 },
    { v: -METRO.TRACK, s: stops[stops.length - 1], dir: -1, next: stops.length - 2, doorSide: 1 }
  ].map((o, k) => {
    const cars = make();
    cars.forEach(g => city.add(g));
    const t = Object.assign(o, { kind: 'metro', cars, speed: 0, wait: 10 + k * 6, doors: 1, id: 950 + k, pitch });
    W3.metro.push(t);
    return t;
  });
  const place = t => {
    t.cars.forEach((g, k) => {
      // car 0 is the southern one; the cars face south whichever way the train goes
      const s = t.s + (1 - k) * pitch,
        a = metroAt(MP, s, t.v),
        b = metroAt(MP, s + 1.5, t.v);
      g.position.set(a[0], METRO.Y, a[1]);
      g.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      const cp = W3.camera.position,
        d2 = (a[0] - cp.x) ** 2 + (a[1] - cp.z) ** 2;
      g.userData.inner.visible = d2 < 40000;
      g.visible = d2 < 800 * 800;
    });
  };
  const step = dt => {
    for (const t of trains) {
      let want = false;
      if (t.wait > 0) {
        t.wait -= dt;
        want = t.wait > 2.2;
      } else if (t.doors > 0.01) want = false;
      else {
        const target = stops[t.next],
          left = Math.abs(target - t.s),
          vlim = Math.min(16, Math.sqrt(2 * 0.9 * left) + 0.2);
        t.speed = t.speed < vlim ? Math.min(vlim, t.speed + 0.9 * dt) : Math.max(vlim, t.speed - 1.6 * dt);
        t.s += t.dir * t.speed * dt;
        if (left - t.speed * dt <= 0.05) {
          t.s = target;
          t.speed = 0;
          t.wait = 16;
          if (t.next === stops.length - 1 || t.next === 0) t.dir = -t.dir;
          t.next += t.dir;
        }
      }
      trainDoorsStep(t, dt, want);
      place(t);
    }
  };
  step(0);
  W3.movers.push(step);
  W3.metroLog = Object.assign(W3.metroLog || {}, { trains: trains.length });
}
