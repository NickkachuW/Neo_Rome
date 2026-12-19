/* ---------- metro trains on lines M1, M2 and M3 (plans in 01-map/metro.js, tunnels and stations in 07-buildings/98-metro.js) ----------
   On M1 and M2 one train on each track, three "Metro of the Empire" cars with a front window at both ends, shuttling between the
   line's end stations and stopping at every station for 16 s with its doors open on the platform's side. They go
   ahead one way and back the other, as the ferry does. M3 is a loop: four trains, two going round each way, never turning. They are in W3.metro, which walking.js counts among the
   vehicles you can walk into. */
function buildMetro(city) {
  W3.metro = [];
  const lines = typeof metroLines === 'function' ? metroLines() : [];
  lines.forEach((MP, li) => metroTrains(city, MP, li));
  W3.metroLog = Object.assign(W3.metroLog || {}, { trains: W3.metro.length });
}
function metroTrains(city, MP, li) {
  if (MP.stations.length < 2) return;
  const D = TRAIN_DIMS,
    pitch = 2 * D.L + 0.6,
    stops = MP.stations.map(st => st.s).sort((a, b) => a - b);
  const make = () => [
    trainCarGroup(trainCarTpl('metro', ['glass', 'gang'], 0, D)),
    trainCarGroup(trainCarTpl('metro', ['gang', 'gang'], 0, D)),
    trainCarGroup(trainCarTpl('metro', ['gang', 'glass'], 0, D))
  ];
  const NS = stops.length,
    plan = MP.loop
      ? // a loop (M3): four trains, two each way round, spread half the loop apart; the left track runs on, the right back
        [0, 1, 2, 3].map(k => {
          const dir = k < 2 ? 1 : -1,
            at = (Math.round((k % 2) * (NS / 2)) + (dir < 0 ? Math.round(NS / 4) : 0)) % NS;
          return {
            v: dir > 0 ? METRO.TRACK : -METRO.TRACK,
            s: stops[at],
            dir,
            next: (at + dir + NS) % NS,
            doorSide: dir > 0 ? -1 : 1
          };
        })
      : [
          // the left track's train starts at the line's start, going on; the right track's starts at its end, coming back
          { v: METRO.TRACK, s: stops[0], dir: 1, next: 1, doorSide: -1 },
          { v: -METRO.TRACK, s: stops[NS - 1], dir: -1, next: NS - 2, doorSide: 1 }
        ];
  const trains = plan.map((o, k) => {
    const cars = make();
    cars.forEach(g => city.add(g));
    const t = Object.assign(o, {
      kind: 'metro',
      cars,
      speed: 0,
      wait: 10 + k * 6,
      doors: 1,
      id: 950 + li * 10 + k,
      line: MP.id,
      pitch
    });
    W3.metro.push(t);
    return t;
  });
  const place = t => {
    t.cars.forEach((g, k) => {
      // car 0 is the one furthest on; the cars face onwards whichever way the train goes, tilted with the track
      const s = t.s + (1 - k) * pitch,
        a = metroAt(MP, s, t.v),
        b = metroAt(MP, s + 1.5, t.v);
      g.position.set(a[0], MP.yAt(s), a[1]);
      g.rotation.set(0, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(MP.yAt(s + 3) - MP.yAt(s - 3), 6));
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
          // on a loop the way to the next stop may run on past the end (s = len is s = 0 again)
          left = MP.loop ? (((t.dir * (target - t.s)) % MP.len) + MP.len) % MP.len : Math.abs(target - t.s),
          vlim = Math.min(16, Math.sqrt(2 * 0.9 * left) + 0.2);
        t.speed = t.speed < vlim ? Math.min(vlim, t.speed + 0.9 * dt) : Math.max(vlim, t.speed - 1.6 * dt);
        t.s += t.dir * t.speed * dt;
        if (MP.loop) t.s = ((t.s % MP.len) + MP.len) % MP.len;
        if (left - t.speed * dt <= 0.05) {
          t.s = target;
          t.speed = 0;
          t.wait = 16;
          if (MP.loop) t.next = (t.next + t.dir + stops.length) % stops.length;
          else {
            if (t.next === stops.length - 1 || t.next === 0) t.dir = -t.dir;
            t.next += t.dir;
          }
        }
      }
      trainDoorsStep(t, dt, want);
      place(t);
    }
  };
  step(0);
  W3.movers.push(step);
}
