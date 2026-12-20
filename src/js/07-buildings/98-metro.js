  /* ================= the metro, line M1: tunnels, stations, portals and the gorge viaduct (plan: 01-map/metro.js) =================
     Under the ground everything is a pit with the ground as its lid (pitAt in walking.js): you walk on the pit's floor
     and on the solids inside it (platforms, stairs) and cannot leave it except by a stair, whose own pit has a hole in
     the lid. The station halls are faced in the baths' tiles, which glow at all hours, so they read lit underground;
     the tunnels are dark stone with a lamp every 24 m and a cyan line along each wall. Each stair comes up into a small
     bronze and glass kiosk with a verdigris roof and a red disc on a pole; the ground is opened over its top (the
     terrain's dig mask). At each portal a rusticated face is set into the cliff; between them the line crosses the
     gorge on a viaduct of its own: a ballasted deck between steel girders, iron parapets with lamps, stone piers on the
     dry ground only, none in the river or on the quays. Built once, in the rest pass. */
  if (ROME && REST && typeof metroLines === 'function' && metroLines().length) {
    W3.metroLog = { tunnel: 0, open: 0, stations: 0, elev: 0, stairs: 0, piers: 0 };
    W3.metroGates = []; // each street entrance: [x, z in front of it, x, z of its arch, street height] (for test views)
    W3.metroStairs = []; // the stairs built, for the test tools
    W3.metroIXs = [];
    /* The changes where one line's hall lies 12 m under another's, across it (the Forum: M2 under M1; M3 under M1 at
       Porta Septentrionalis and Circus, under M2 at Amphitheatrum). A stair climbs from a platform of the lower hall
       straight up along a platform of the upper one, through the lower hall's side wall and the ground between, and
       comes out through a railed opening in the upper platform. ixPlan(hi, lo, name): where it is, or null. It tries
       either platform of the upper hall, either way along it and either platform of the lower one, in that order, and
       takes the first that fits: the stair's foot on the lower platform (7.5 m out), its head inside the upper hall. */
    const ixPlan = (hiId, loId, name) => {
      const L1 = metroLines().find(l => l.id === hiId),
        L2 = metroLines().find(l => l.id === loId),
        a = L1 && L1.stations.find(t => t.name === name),
        b = L2 && L2.stations.find(t => t.name === name);
      if (!a || !b || a.elev || b.elev || Math.abs(a.y - b.y - 12) > 0.01) return null;
      const near2 = L2.pts.filter(p => Math.abs(p.s - b.s) < METRO.HALL + 20),
        v2At = q => {
          let best = near2[0];
          for (const p of near2)
            if ((p.x - q[0]) ** 2 + (p.y - q[1]) ** 2 < (best.x - q[0]) ** 2 + (best.y - q[1]) ** 2) best = p;
          return [(q[0] - best.x) * best.nx + (q[1] - best.y) * best.ny, best.s];
        };
      const rise = a.y - b.y,
        run = rise / 0.5,
        uOpen = (a.y - 0.3 - 0.3 - 3.2 - (b.y + 1.05)) / 0.5; // from here on, the stair is open into the upper hall
      for (const v1 of [-METRO.STAIR, METRO.STAIR])
        for (const dir of [-1, 1])
          for (const side of [1, -1]) {
            let sB = null,
              bd = 1e9;
            for (let s = a.s0; s <= a.s1; s += 0.25) {
              const d = Math.abs(v2At(metroAt(L1, s, v1))[0] - side * 7.5);
              if (d < bd) {
                bd = d;
                sB = s;
              }
            }
            const sT = sB + dir * run;
            if (bd > 1 || sT < a.s0 + 1 || sT > a.s1 - 1) continue;
            // where the stair's middle passes the lower hall's side wall (v = side * HW), in the lower line's s
            let sW = null;
            for (let u = 0; u < run; u += 0.1) {
              const [v, s2] = v2At(metroAt(L1, sB + dir * u, v1));
              if (v * side >= METRO.HW) {
                sW = s2;
                break;
              }
            }
            if (sW === null) continue;
            const hole = dir < 0 ? [sB - run - 0.2, sB - uOpen + 0.2] : [sB + uOpen - 0.2, sB + run + 0.2];
            return {
              L1,
              L2,
              hi: hiId,
              lo: loId,
              name,
              v1,
              dir,
              side,
              sB,
              sT,
              run,
              sW,
              uOpen,
              yB: b.y + 1.05,
              yT: a.y + 1.05,
              hole
            };
          }
      return null;
    };
    const IXS = [
      ixPlan('M1', 'M2', 'Forum'),
      ixPlan('M1', 'M3', 'Porta Septentrionalis'),
      ixPlan('M1', 'M3', 'Circus'),
      ixPlan('M2', 'M3', 'Amphitheatrum')
    ].filter(Boolean);
    W3.metroLog.changes = IXS.map(x => x.name + ' ' + x.hi + '/' + x.lo);
    for (const MP of metroLines()) {
      // Y: the top of the rails where the piece being built is (the track climbs between stations on M2)
      let Y = METRO.Y;
      const A = (s, v) => {
          const q = metroAt(MP, s, v);
          return [q[0], q[1]];
        },
        // a frame at s: u along the line (southwards), v to its east, as in A
        F = s => {
          const q = metroAt(MP, s, 0),
            fr = frame(q[0], q[1], Math.atan2(q[5], q[4]));
          return (u, v) => fr(u, -v);
        };
      const addPit = (a, b, hw, y0, y1, la, lb) => {
        const e = [a[0], a[1], b[0], b[1], hw, y0, y1, la, lb];
        for (let gx = ((Math.min(a[0], b[0]) - hw) / 12) | 0; (gx <= (Math.max(a[0], b[0]) + hw) / 12) | 0; gx++)
          for (let gz = ((Math.min(a[1], b[1]) - hw) / 12) | 0; (gz <= (Math.max(a[1], b[1]) + hw) / 12) | 0; gz++) {
            const key = gx * 1024 + gz;
            let l = W3.pitGrid.get(key);
            if (!l) W3.pitGrid.set(key, (l = []));
            l.push(e);
          }
        return e;
      };
      const dig = pts => {
        if (!W3.exCtx) return;
        const x = W3.exCtx,
          k = W3.exK;
        x.fillStyle = '#000';
        x.beginPath();
        x.moveTo(pts[0][0] * k, pts[0][1] * k);
        for (const q of pts.slice(1)) x.lineTo(q[0] * k, q[1] * k);
        x.closePath();
        x.fill();
        W3.exTex.needsUpdate = true;
      };
      const quadV = (key, p, q, ya, yb, yc, yd) =>
        quad(
          'W:' + key,
          [p[0], ya, p[1]],
          [q[0], yb, q[1]],
          [q[0], yd, q[1]],
          [p[0], yc, p[1]],
          [0, 0],
          [4, 0],
          [4, yd - yb],
          [0, yc - ya]
        );
      // a level strip from v0 to v1 between s0 and s1
      const strip = (key, s0, s1, v0, v1, y) => flat(key, [A(s0, v0), A(s1, v0), A(s1, v1), A(s0, v1)], y);
      // a sloped band between (v0, y0) and (v1, y1), the length of s0..s1
      const band = (key, s0, s1, v0, y0, v1, y1) => {
        const a = A(s0, v0),
          b = A(s1, v0),
          c = A(s1, v1),
          d = A(s0, v1);
        quad(
          'W:' + key,
          [a[0], y0, a[1]],
          [b[0], y0, b[1]],
          [c[0], y1, c[1]],
          [d[0], y1, d[1]],
          [0, 0],
          [4, 0],
          [4, 2],
          [0, 2]
        );
      };
      // a bronze lantern with a flame inside, in place of a lamp box: the same footprint and height
      const lantern = (f, u0, u1, v0, v1, y0, y1) => {
        const e = 0.04;
        box('flameW', f, u0 + e, u1 - e, v0 + e, v1 - e, y0 + e, y1 - e, 'flameW');
        box('bronzeP', f, u0 - e, u1 + e, v0 - e, v1 + e, y1 - e, y1 + 0.06, 'bronzeR');
        box('bronzeP', f, u0, u1, v0, v1, y0 - 0.05, y0 + e, 'bronzeR');
        for (const [u, v] of [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1]
        ])
          box('bronzeP', f, u - 0.02, u + 0.02, v - 0.02, v + 0.02, y0, y1, 'bronzeR');
      };
      /* a two-tier bronze ring chandelier hung from the vault (Nicolas chose these, 19 Dec 2026): the lower ring at y,
         the upper one 0.6 m higher, small flames standing round both, a rod up to the vault at yTop */
      const chandelier = (c, y, yTop, f) => {
        const ring = (R, yr, N) => {
          const L = 2 * R * Math.sin(Math.PI / N);
          for (let k = 0; k < N; k++) {
            const a = (2 * Math.PI * (k + 0.5)) / N,
              g = frame(c[0] + R * Math.cos(a), c[1] + R * Math.sin(a), a + Math.PI / 2);
            box('trimGold', g, -L / 2 - 0.02, L / 2 + 0.02, -0.035, 0.035, yr - 0.04, yr + 0.04, 'goldR');
            box('flameW', g, -0.035, 0.035, -0.035, 0.035, yr + 0.04, yr + 0.2, 'flameW');
          }
        };
        ring(1.3, y, 12);
        ring(0.8, y + 0.6, 8);
        const g = frame(c[0], c[1], 0);
        // hangers from the lower ring up to a three-armed spider under the rod
        for (const a of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
          box(
            'trimGold',
            frame(c[0] + 1.3 * Math.cos(a), c[1] + 1.3 * Math.sin(a), 0),
            -0.02,
            0.02,
            -0.02,
            0.02,
            y,
            y + 1.2,
            'goldR'
          );
          box(
            'trimGold',
            frame(c[0] + 0.65 * Math.cos(a), c[1] + 0.65 * Math.sin(a), a),
            -0.65,
            0.65,
            -0.02,
            0.02,
            y + 1.18,
            y + 1.22,
            'goldR'
          );
        }
        box('trimGold', g, -0.035, 0.035, -0.035, 0.035, y + 1.2, yTop, 'goldR');
        box('trimGold', g, -0.1, 0.1, -0.1, 0.1, y - 0.18, y + 0.04, 'goldR');
        // its glow, seen from along the platform and from across the hall
        for (const [du, dv] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ])
          sdGlow((u, v) => f(1.95 + du * -v + dv * u, c.v + dv * -v - du * u), 0, 0, y + 0.3, 2.4);
      };
      /* a station's name board (walkthrough of 19 Dec 2026, Nicolas chose it): gilded letters on a red mosaic field with a
         gold rim, and a roundel for each line that stops there (M1 red, M2 blue, M3 green); lit at night. One material
         per station, made at build time. Drawn as one picture quad from P to Q (left to right as you face it). */
      const nameMat = name => {
        const MW = W3.mats.wall,
          key = 'mName' + name.replace(/[^A-Za-z]/g, '');
        if (MW[key]) return key;
        const lines = metroLines()
            .filter(l => l.stations.some(t => t.name === name))
            .map(l => l.id),
          RGB = { M1: '#c8261e', M2: '#2453b8', M3: '#2f8f45' },
          title = name.toUpperCase().replace(/U/g, 'V'),
          paint = on => (g, w, h) => {
            g.fillStyle = on ? '#000' : '#7c1612';
            g.fillRect(0, 0, w, h);
            if (!on) {
              // mosaic: small tesserae in two reds, a border of gold ones
              for (let x = 0; x < w; x += 8)
                for (let y = 0; y < h; y += 8) {
                  g.fillStyle = hash2(x * 0.37 + 1, y * 0.71 + 3) > 0.5 ? '#86201a' : '#701410';
                  g.fillRect(x + 1, y + 1, 6, 6);
                }
              g.fillStyle = '#d8aa48';
              for (let x = 0; x < w; x += 8) {
                g.fillRect(x + 1, 3, 6, 6);
                g.fillRect(x + 1, h - 9, 6, 6);
              }
              for (let y = 0; y < h; y += 8) {
                g.fillRect(3, y + 1, 6, 6);
                g.fillRect(w - 9, y + 1, 6, 6);
              }
            }
            const rw = lines.length * 120 + 20;
            fitText(g, title, (w - rw) / 2 + 10, h / 2 + 4, w - rw - 60, 104, on ? '#ffb040' : '#f2cf72');
            lines.forEach((id, k) => {
              const cx = w - rw + 60 + k * 120;
              g.beginPath();
              g.arc(cx, h / 2, 48, 0, 7);
              g.fillStyle = on ? '#552222' : RGB[id];
              g.fill();
              g.lineWidth = 7;
              g.strokeStyle = on ? '#ffb040' : '#e8c060';
              g.stroke();
              g.font = '700 50px Georgia, serif';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillStyle = on ? '#ffe0a0' : '#fff';
              g.fillText(id, cx, h / 2 + 2);
            });
          };
        const mt = new THREE.MeshLambertMaterial({
          map: canvasTex(1024, 176, paint(false), 1, 1),
          emissiveMap: canvasTex(1024, 176, paint(true), 1, 1),
          emissive: 0xffffff,
          emissiveIntensity: 0
        });
        mt.userData.lit = 0.7;
        mt.emissiveIntensity = 0.7 * (W3.night || 0);
        MW[key] = mt;
        return key;
      };
      /* the entrance's lit board (gold METROPOLITANA on dark bronze-green) and its crest (a red disc, gold M; cut out
         round), made once */
      const gateMats = () => {
        const MW = W3.mats.wall;
        if (!MW.mGateBoard) {
          const board = on => g => {
            g.fillStyle = on ? '#000' : '#1d2a22';
            g.fillRect(0, 0, 1024, 128);
            if (!on) {
              g.strokeStyle = '#c89a48';
              g.lineWidth = 6;
              g.strokeRect(6, 6, 1012, 116);
            }
            fitText(g, 'METROPOLITANA', 512, 68, 940, 84, on ? '#ffc060' : '#e8c26a');
          };
          const crest = on => g => {
            g.clearRect(0, 0, 256, 256);
            g.beginPath();
            g.arc(128, 128, 118, 0, 7);
            g.fillStyle = on ? '#5a1010' : '#b81e18';
            g.fill();
            g.lineWidth = 12;
            g.strokeStyle = on ? '#ffc060' : '#e0b458';
            g.stroke();
            g.font = '700 150px Georgia, serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillStyle = on ? '#ffe2a8' : '#f6e2b0';
            g.fillText('M', 128, 136);
          };
          const mk = (w, h, paint, lit, cut) => {
            const mt = new THREE.MeshLambertMaterial({
              map: canvasTex(w, h, paint(false), 1, 1),
              emissiveMap: canvasTex(w, h, paint(true), 1, 1),
              emissive: 0xffffff,
              emissiveIntensity: lit * (W3.night || 0),
              alphaTest: cut ? 0.5 : 0
            });
            mt.userData.lit = lit;
            return mt;
          };
          MW.mGateBoard = mk(1024, 128, board, 0.8, false);
          MW.mGateCrest = mk(256, 256, crest, 0.6, true);
        }
        return { board: 'mGateBoard', crest: 'mGateCrest' };
      };
      // the pylon's panel: the roundels of the given lines one over the other, lit from inside at night
      const pylonMat = lines => {
        const MW = W3.mats.wall,
          key = 'mPylon' + lines.join('');
        if (MW[key]) return key;
        const RGB = { M1: '#c8261e', M2: '#2453b8', M3: '#2f8f45' },
          h = 128 * lines.length + 32,
          paint = on => g => {
            g.fillStyle = on ? '#000' : '#151515';
            g.fillRect(0, 0, 128, h);
            lines.forEach((id, k) => {
              const cy = h - 16 - 64 - k * 128;
              g.beginPath();
              g.arc(64, cy, 54, 0, 7);
              g.fillStyle = on ? RGB[id] : RGB[id];
              g.fill();
              g.lineWidth = 6;
              g.strokeStyle = on ? '#ffd080' : '#e0b458';
              g.stroke();
              g.font = '700 52px Georgia, serif';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillStyle = '#fff';
              g.fillText(id, 64, cy + 2);
            });
          };
        const mt = new THREE.MeshLambertMaterial({
          map: canvasTex(128, h, paint(false), 1, 1),
          emissiveMap: canvasTex(128, h, paint(true), 1, 1),
          emissive: 0xffffff,
          emissiveIntensity: 0
        });
        mt.userData.lit = 1.0;
        mt.emissiveIntensity = W3.night || 0;
        MW[key] = mt;
        return key;
      };
      const nameBoard = (name, P, Q, y0, y1) =>
        quad(
          'W:' + nameMat(name),
          [P[0], y0, P[1]],
          [Q[0], y0, Q[1]],
          [Q[0], y1, Q[1]],
          [P[0], y1, P[1]],
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        );
      const stationAt = s => MP.stations.find(t => s >= t.s0 - 1 && s <= t.s1 + 1);
      const rails = (s0, s1) => {
        const f = F(s0),
          L = s1 - s0;
        for (const t of [-METRO.TRACK, METRO.TRACK])
          for (const r of [-0.72, 0.72])
            box('iron', f, 0, L + 0.02, t + r - 0.04, t + r + 0.04, Y - 0.16, Y, 'megaSteel');
      };
      /* ---- a hall on the viaduct (Litus): the deck widened to side platforms, stone balustrades, a long verdigris
       canopy on bronze posts over each platform, lamps; the ends closed but for the stairs ---- */
      const elevHall = (s0, s1, f, L) => {
        const H = METRO.HW,
          PL = METRO.PLAT,
          yP = Y + 1.05;
        W3.metroLog.elev += s1 - s0;
        solid(box('blockStone', f, 0, L, -H, H, Y - 1.0, Y - 0.3, 'gravel'), Y - 1.0, Y - 0.3);
        box('iron', f, 0, L, -H, H, Y - 1.6, Y - 1.0, 'megaSteel');
        for (const sd of [-1, 1]) {
          const v0 = Math.min(sd * PL, sd * H),
            v1 = Math.max(sd * PL, sd * H);
          solid(box('nymStone', f, 0, L, v0, v1, Y - 0.3, yP, 'nymFloor'), Y - 0.3, yP);
          neonQuad('neonC', A(s0, sd * (PL + 0.01)), A(s1, sd * (PL + 0.01)), yP - 0.14, yP - 0.04);
          // the balustrade
          const w0 = Math.min(sd * (H - 0.3), sd * H),
            w1 = Math.max(sd * (H - 0.3), sd * H);
          solid(box('marble', f, 0, L, w0, w1, yP, yP + 1.1, 'travRoof'), yP, yP + 1.1);
          // the canopy over the platform, from the balustrade to the platform's edge
          const c0 = Math.min(sd * (PL - 0.4), sd * (H + 0.4)),
            c1 = Math.max(sd * (PL - 0.4), sd * (H + 0.4));
          box('patina', f, 0, L, c0, c1, yP + 4.2, yP + 4.45, 'patina');
          neonQuad('neonC', A(s0, sd * (PL - 0.41)), A(s1, sd * (PL - 0.41)), yP + 4.2, yP + 4.3);
        }
        if (Math.round(s0) % 8 < 2)
          for (const sd of [-1, 1]) {
            box('bronzeP', f, 0, 0.16, sd * (H - 0.6) - 0.08, sd * (H - 0.6) + 0.08, yP, yP + 4.2, 'bronzeR');
            lantern(f, -0.2, 0.36, sd * 7 - 0.3, sd * 7 + 0.3, yP + 3.9, yP + 4.2);
            if (Math.round(s0) % 24 < 2) {
              box('bandR', f, -1.6, 1.6, sd * 7 - 0.03, sd * 7 + 0.03, yP + 2.85, yP + 3.75, 'goldR');
              // the name on both faces, each read left to right
              const stn = stationAt(s0 + 1);
              if (stn)
                for (const fc of [-1, 1]) {
                  const v = sd * 7 + fc * 0.05,
                    P = f(-1.55, v),
                    Q = f(1.55, v);
                  fc > 0
                    ? nameBoard(stn.name, P, Q, yP + 2.9, yP + 3.7)
                    : nameBoard(stn.name, Q, P, yP + 2.9, yP + 3.7);
                }
            }
          }
        // a pier under the hall every 12 m: wider than the viaduct's
        if (Math.round(s0) % 12 < 2) {
          const q = A(s0, 0),
            gy = hAt(q[0], q[1]);
          if (gy < Y - 4) {
            W3.metroLog.piers++;
            solid(box('blockStone', f, -1.2, 1.2, -H + 1, H - 1, gy - 1, Y - 1.6, 'travRoof'), gy - 1, Y - 1.6);
          }
        }
      };
      // the stairs from a hall on the viaduct down to the street: stone steps on a brick wall, iron rails either side;
      // the hall's ends closed by a balustrade but for the stairs
      const elevStairs = st => {
        const H = METRO.HW,
          T = METRO.TW,
          yP = Y + 1.05,
          SW = 1.5,
          clearDown = t => {
            if (t.top < SHORE + 0.5 || t.run >= 59.5) return false; // not down into the water (nor where no ground is found)
            const q0 = metroAt(MP, t.sA + t.dir * t.d, t.side * METRO.STAIR),
              f = frame(q0[0], q0[1], Math.atan2(q0[5], q0[4]) + (t.dir < 0 ? Math.PI : 0));
            for (let u = 0; u <= t.run + 4; u += 1)
              for (const v of [-SW - 0.4, 0, SW + 0.4]) {
                const q = f(u, v);
                if (solidAt(q[0], q[1], o => o.y1 > hAt(q[0], q[1]) + 0.8 && o.y0 < yP)) return false;
              }
            return true;
          };
        const use = st.stairs.map((t, i) =>
          clearDown(t) ? t : st.alts[i].find(c => !c.onMark && c.d === 0 && clearDown(c)) || t
        );
        for (const t of use) W3.metroStairs.push(Object.assign({ name: st.name, line: MP.id }, t));
        // the hall: the 4 m pieces of the line that reach into it, so it meets the viaduct's own pieces end to end
        let h0 = Infinity,
          h1 = -Infinity;
        for (let i = 0; i + 2 < n; i += 2) {
          const a = pts[i].s,
            b = pts[i + 2].s;
          if (b <= st.s0 || a >= st.s1) continue;
          h0 = Math.min(h0, a);
          h1 = Math.max(h1, b);
          rails(a, b);
          elevHall(a, b, F(a), b - a + 0.02);
        }
        for (const sE of [st.s0, st.s1]) {
          const here = use.filter(t => t.sA === sE),
            sH = sE === st.s0 ? h0 : h1,
            fE = F(sH);
          for (const sd of [-1, 1]) {
            const open = here.some(t => t.side === sd),
              pieces = open
                ? [
                    [T, METRO.STAIR - SW],
                    [METRO.STAIR + SW, H]
                  ]
                : [[T, H]];
            for (const [v0, v1] of pieces) {
              const a = Math.min(sd * v0, sd * v1),
                b = Math.max(sd * v0, sd * v1);
              solid(box('marble', fE, -0.15, 0.15, a, b, yP, yP + 1.1, 'travRoof'), yP, yP + 1.1);
            }
          }
          for (const stair of here) {
            W3.metroLog.stairs++;
            const v = stair.side * METRO.STAIR,
              q0 = metroAt(MP, sH, v),
              f = frame(q0[0], q0[1], Math.atan2(q0[5], q0[4]) + (stair.dir < 0 ? Math.PI : 0)),
              N = Math.ceil(stair.run / 0.5),
              foot = stair.top;
            for (let k = 0; k < N; k++) {
              const y = Math.max(foot, yP - (k + 1) * 0.25),
                q = f(k * 0.5 + 0.25, 0),
                gy = Math.min(foot, hAt(q[0], q[1]));
              solid(box('nymStep', f, k * 0.5, (k + 1) * 0.5 + 0.02, -SW, SW, y - 0.3, y, 'nymStep'), gy - 0.5, y);
              box('brickR', f, k * 0.5, (k + 1) * 0.5 + 0.02, -SW, SW, gy - 0.5, y - 0.3, 'grey');
              for (const sd of [-1, 1]) {
                const w0 = Math.min(sd * SW, sd * (SW + 0.12)),
                  w1 = Math.max(sd * SW, sd * (SW + 0.12));
                solid(
                  box('iron', f, k * 0.5, (k + 1) * 0.5 + 0.02, w0, w1, y - 0.3, y + 1.0, 'megaSteel'),
                  y - 0.3,
                  y + 1.0
                );
              }
            }
            // a red disc on a pole at the foot
            box(
              'bronzeP',
              f,
              stair.run + 0.6,
              stair.run + 0.74,
              -SW - 0.5,
              -SW - 0.36,
              foot - 0.2,
              foot + 4.2,
              'bronzeR'
            );
            box(
              'porteRed',
              f,
              stair.run + 0.65,
              stair.run + 0.69,
              -SW - 0.88,
              -SW + 0.02,
              foot + 3.6,
              foot + 4.5,
              'goldR'
            );
          }
        }
      };
      const pts = MP.pts,
        n = pts.length;
      // ---- tunnels and station halls, piece by piece (4 m) ----
      for (let i = 0; i + 2 < n; i += 2) {
        const a = pts[i],
          b = pts[i + 2],
          s0 = a.s,
          s1 = b.s,
          mode = a.mode === b.mode ? a.mode : a.mode === 'open' || b.mode === 'open' ? 'edge' : 'station';
        if (mode === 'open' || mode === 'edge' || mode === 'elev') continue;
        Y = MP.yAt((s0 + s1) / 2);
        rails(s0, s1);
        // under a street's bridge over the line (metroHumps, roads.js) its great arch is the tunnel
        if (mode === 'tunnel' && underHump(...A((s0 + s1) / 2, 0))) {
          const T = METRO.TW;
          dig([A(s0 - 0.2, -T - 0.2), A(s1 + 0.2, -T - 0.2), A(s1 + 0.2, T + 0.2), A(s0 - 0.2, T + 0.2)]);
          strip('gravel', s0, s1, -T, T, Y - 0.3);
          continue;
        }
        if (mode === 'tunnel') {
          W3.metroLog.tunnel += s1 - s0;
          const T = METRO.TW;
          strip('gravel', s0, s1, -T, T, Y - 0.3);
          wall('blockStone', A(s0, -T), A(s1, -T), Y - 0.3, Y + 4.6, Y);
          wall('blockStone', A(s1, T), A(s0, T), Y - 0.3, Y + 4.6, Y);
          // the haunches, wound both ways (seen from below whichever way the line runs), and the roof facing down
          for (const v of [-T, T]) {
            band('blockStone', s0, s1, v, Y + 4.6, v - Math.sign(v) * 1.5, Y + 6.1);
            band('blockStone', s1, s0, v, Y + 4.6, v - Math.sign(v) * 1.5, Y + 6.1);
          }
          strip('bitumen', s0, s1, T - 1.5, -T + 1.5, Y + 6.1);
          // where the hill over the line is thinner than the vault (near portals, on a cross slope) the tunnel stands
          // out as a stone box: an outer skin to each side the ground falls away from, and a slab over the roof
          {
            const sm = (s0 + s1) / 2,
              gs = [-T - 0.5, 0, T + 0.5].map(v => hAt(...A(sm, v)));
            // (not under a street: its surface covers the roof, and a slab would stand in the way)
            if (Math.min(...gs) < Y + 6.5 && ![-T, 0, T].some(v => inRoadStrip(...A(sm, v)))) {
              const f = F(s0),
                L = s1 - s0 + 0.02;
              solid(box('blockStone', f, 0, L, -T - 0.45, T + 0.45, Y + 6.12, Y + 6.5, 'travRoof'), Y + 6.12, Y + 6.5);
              for (const [sd, g] of [
                [-1, gs[0]],
                [1, gs[2]]
              ])
                if (g < Y + 6.5) {
                  const y0 = Math.max(Y - 0.3, g - 0.6),
                    v0 = sd * (T + 0.05),
                    v1 = sd * (T + 0.45);
                  solid(box('blockStone', f, 0, L, Math.min(v0, v1), Math.max(v0, v1), y0, Y + 6.12), y0, Y + 6.12);
                }
            }
          }
          // where a hall's last piece reaches past its end wall, the tunnel begins with a wall of its own: the hall's
          // section closed round the tunnel's, so nothing shows over or beside the tunnel's roof
          for (const [q, pm] of [
            [a, i >= 2 ? pts[i - 2].mode : null],
            [b, i + 4 < n ? pts[i + 4].mode : null]
          ])
            if (pm === 'station' || (q === b && b.mode === 'station')) {
              const sq = q.s,
                cap = (p1, p2, yb, yt) => {
                  wall('nymWall', p1, p2, yb, yt, Y + 1.05);
                  wall('nymWall', p2, p1, yb, yt, Y + 1.05);
                };
              cap(A(sq, -T), A(sq, T), Y + 4.6, Y + 9);
              for (const sd of [-1, 1]) cap(A(sq, sd * T), A(sq, sd * METRO.HW), Y - 0.3, Y + 9);
            }
          for (const sd of [-1, 1]) neonQuad('neonC', A(s0, sd * (T - 0.02)), A(s1, sd * (T - 0.02)), Y + 0.9, Y + 1.0);
          if (Math.round(s0) % 24 < 4) {
            const sd = Math.round(s0 / 24) % 2 ? 1 : -1;
            lantern(F(s0), 1, 1.5, sd * (T - 0.35), sd * (T - 0.05), Y + 3.6, Y + 4.0);
          }
          addPit(A(s0, 0), A(s1, 0), T, Y - 0.3, Y - 0.3, a.g, b.g);
        } else {
          // a station hall: side platforms, tiled walls, a shallow vault in five facets, lamps on cords
          W3.metroLog.stations += s1 - s0;
          const H = METRO.HW,
            PL = METRO.PLAT,
            yP = Y + 1.05;
          strip('gravel', s0, s1, -PL, PL, Y - 0.3);
          const SWX = 1.6;
          for (const sd of [-1, 1]) {
            const v0 = Math.min(sd * PL, sd * H),
              v1 = Math.max(sd * PL, sd * H),
              IX = IXS.find(x => x.hi === MP.id && Math.sign(x.v1) === sd && s1 > x.hole[0] && s0 < x.hole[1]);
            neonQuad('neonC', A(s0, sd * (PL + 0.01)), A(s1, sd * (PL + 0.01)), yP - 0.14, yP - 0.04);
            if (IX) {
              // the opening for the change stair up from the hall below: the platform round it in pieces
              const hv0 = IX.v1 - SWX,
                hv1 = IX.v1 + SWX,
                pieces = [
                  [0, s1 - s0 + 0.02, hv1, v1],
                  [0, s1 - s0 + 0.02, v0, hv0]
                ],
                h0 = Math.max(s0, IX.hole[0]) - s0,
                h1 = Math.min(s1, IX.hole[1]) - s0;
              if (h0 > 0.01) pieces.push([0, h0, hv0, hv1]);
              if (h1 < s1 - s0 - 0.01) pieces.push([h1, s1 - s0 + 0.02, hv0, hv1]);
              for (const [u0, u1, a0, a1] of pieces)
                solid(box('nymStone', F(s0), u0, u1, a0, a1, Y - 0.3, yP, 'nymFloor'), Y - 0.3, yP);
              continue;
            }
            solid(box('nymStone', F(s0), 0, s1 - s0 + 0.02, v0, v1, Y - 0.3, yP, 'nymFloor'), Y - 0.3, yP);
          }
          for (const sd of [-1, 1]) {
            // each side wall faces the hall: drawn from s1 to s0 on the left (+v), s0 to s1 on the right
            const W = (sa, sb, ya, yb) =>
              sd > 0
                ? wall('nymWall', A(sb, H), A(sa, H), ya, yb, yP)
                : wall('nymWall', A(sa, -H), A(sb, -H), ya, yb, yP);
            const IX = IXS.find(x => x.lo === MP.id && x.side === sd && s1 > x.sW - 2.4 && s0 < x.sW + 2.4);
            if (IX) {
              // the doorway of the change stair up to the hall above, with the wall over it
              const w0 = IX.sW - 2.2,
                w1 = IX.sW + 2.2,
                yL = Math.min(Y + 6, yP + (IX.uW || 3.5) * 0.5 + 3.3);
              if (s0 < w0) W(s0, w0, yP, Y + 6);
              if (s1 > w1) W(w1, s1, yP, Y + 6);
              W(Math.max(s0, w0), Math.min(s1, w1), yL, Y + 6);
            } else W(s0, s1, yP, Y + 6);
          }
          const vy = [Y + 6, Y + 7.6, Y + 8.6, Y + 9.0],
            vv = [H, H * 0.72, H * 0.4, 0];
          for (let k = 0; k < 3; k++)
            for (const sd of [-1, 1]) band('nymCeil', s0, s1, sd * vv[k], vy[k], sd * vv[k + 1], vy[k + 1]);
          if (Math.round(s0) % 12 < 4) {
            for (const sd of [-1, 1]) {
              chandelier(Object.assign(F(s0)(1.95, sd * 7), { v: sd * 7 }), Y + 4.6, Y + 7.9, F(s0));
              // a name board on the wall: red with a gold rim, the station's name on it; none over a change stair's
              // doorway (it hung across the stair at head height)
              if (IXS.some(x => x.lo === MP.id && x.side === sd && s0 + 3.6 > x.sW - 2.6 && s0 + 0.4 < x.sW + 2.6))
                continue;
              box('bandR', F(s0), 0.4, 3.6, sd * (H - 0.06) - 0.03, sd * (H - 0.06) + 0.03, Y + 2.9, Y + 4.0, 'goldR');
              const stn = stationAt(s0 + 2),
                vb = sd * (H - 0.1);
              if (stn)
                sd > 0
                  ? nameBoard(stn.name, A(s0 + 0.4, vb), A(s0 + 3.6, vb), Y + 2.95, Y + 3.95)
                  : nameBoard(stn.name, A(s0 + 3.6, vb), A(s0 + 0.4, vb), Y + 2.95, Y + 3.95);
            }
          }
          addPit(A(s0, 0), A(s1, 0), H, Y - 0.3, Y - 0.3, a.g, b.g);
        }
      }
      // ---- station ends and stairs ----
      for (const st of MP.stations) {
        Y = st.y;
        if (st.elev) {
          elevStairs(st);
          continue;
        }
        const H = METRO.HW,
          T = METRO.TW,
          yP = Y + 1.05,
          SW = 1.5;
        // each platform's stair, or its other one where the first would come up under a building or a landmark
        // (looked at where the stair is built: along the line, after its level passage d)
        const clear = t => {
          for (let u = Math.max(0, t.run - 8); u <= t.run + 4; u += 1)
            for (const v of [-SW - 0.4, 0, SW + 0.4]) {
              const q = metroAt(MP, t.sA + t.dir * (t.d + u), t.side * METRO.STAIR + v);
              if (solidAt(q[0], q[1], o => o.y1 > t.top + 0.8 && o.y0 < t.top + 2.5)) return false;
              // nor into a sunken lane or a trench beside it (another pit, its floor 1.5 to 8 m under the ground; the tunnels lie deeper)
              const pf = pitAt(q[0], q[1], t.top - 2.5);
              if (pf !== null && pf < t.top - 1.5 && pf > t.top - 8) return false;
            }
          return true;
        };
        const use = st.stairs.map((t, i) => (clear(t) ? t : st.alts[i].find(c => !c.onMark && clear(c)) || t));
        for (const t of use) W3.metroStairs.push(Object.assign({ name: st.name, line: MP.id }, t));
        W3.metroLog.moved = (W3.metroLog.moved || 0) + use.filter((t, i) => t !== st.stairs[i]).length;
        W3.metroLog.blocked = (W3.metroLog.blocked || 0) + use.filter(t => !clear(t)).length;
        for (const sE of [st.s0, st.s1]) {
          const here = use.filter(t => t.sA === sE),
            // the end walls are seen from the hall and from the stairs and tunnel beyond: both faces
            endWall = (p, q, yb, yt) => {
              wall('nymWall', p, q, yb, yt, yP);
              wall('nymWall', q, p, yb, yt, yP);
            };
          // the end wall from the tunnel's sides out to the hall's, leaving the stairways open, and over the tunnel
          for (const sd of [-1, 1]) {
            const open = here.some(t => t.side === sd),
              pieces = open
                ? [
                    [T, METRO.STAIR - SW],
                    [METRO.STAIR + SW, H]
                  ]
                : [[T, H]];
            for (const [v0, v1] of pieces) endWall(A(sE, sd * v0), A(sE, sd * v1), Y - 0.3, Y + 9);
            if (open) endWall(A(sE, sd * (METRO.STAIR - SW)), A(sE, sd * (METRO.STAIR + SW)), yP + 3.2, Y + 9);
          }
          endWall(A(sE, -T), A(sE, T), Y + 4.6, Y + 9); // a lintel over the tunnel mouth, its haunches included
          // (the stairs follow)
          for (const stair of here) {
            W3.metroLog.stairs++;
            const v = stair.side * METRO.STAIR;
            // the level passage from the hall to the stair's foot, where there is one
            if (stair.d > 0) {
              const g0 = metroAt(MP, sE, v),
                g = frame(g0[0], g0[1], Math.atan2(g0[5], g0[4]) + (stair.dir < 0 ? Math.PI : 0)),
                D = stair.d;
              solid(box('nymStone', g, -0.5, D, -SW, SW, yP - 0.3, yP, 'nymFloor'), yP - 0.3, yP);
              for (const sd of [-1, 1]) {
                quadV('nymWall', g(0, sd * SW), g(D, sd * SW), yP, yP, yP + 3.2, yP + 3.2);
                solid([g(0, sd * SW), g(D, sd * SW), g(D, sd * (SW + 0.3)), g(0, sd * (SW + 0.3))], yP - 0.3, yP + 3.2);
              }
              box('nymCeil', g, 0, D, -SW, SW, yP + 3.2, yP + 3.35, 'nymCeil');
              for (let u = 3; u < D; u += 6) lantern(g, u, u + 0.6, -0.3, 0.3, yP + 3.0, yP + 3.2);
              const ga = g(-1, 0),
                gb = g(D, 0);
              addPit(ga, gb, SW, yP, yP, hAt(ga[0], ga[1]), hAt(gb[0], gb[1]));
            }
            /* the stairway follows the line (u along it, w across): drawn straight, a 45 m stair on the loop's 75 m curves
               cut into the tunnel beside it (Thermae, walkthrough of 19 Dec 2026) */
            const f = (u, w) => {
                const q = metroAt(MP, sE + stair.dir * (stair.d + u), v + (stair.dir > 0 ? -w : w));
                return [q[0], q[1]];
              },
              N = Math.ceil(stair.run / 0.5),
              top = stair.top;
            for (let k = 0; k < N; k++) {
              const y = Math.min(top, yP + (k + 1) * 0.25);
              solid(box('nymStep', f, k * 0.5, (k + 1) * 0.5 + 0.02, -SW, SW, yP - 0.3, y, 'nymStep'), yP - 0.3, y);
            }
            // the stairway's walls and its sloping ceiling, 3.2 m over the steps, until it would meet the ground
            let uOpen = stair.run;
            for (let u = 0; u < stair.run; u += 1) {
              const y0 = yP + u * 0.5,
                y1 = yP + (u + 1) * 0.5;
              for (const sd of [-1, 1]) {
                const p = f(u, sd * SW),
                  q = f(u + 1, sd * SW);
                quadV('nymWall', p, q, y0 - 0.3, y1 - 0.3, y0 + 3.2, y1 + 3.2);
                solid(
                  [f(u, sd * SW), f(u + 1, sd * SW), f(u + 1, sd * (SW + 0.3)), f(u, sd * (SW + 0.3))],
                  yP - 0.3,
                  y1 + 3.2 < top - 0.4 ? y1 + 3.2 : top + 3 // under the ground only up to the ceiling, so the street over it stays walkable
                );
              }
              if (y1 + 3.2 < top - 0.4) {
                const a = f(u, -SW),
                  b = f(u + 1, -SW),
                  c = f(u + 1, SW),
                  d = f(u, SW);
                quad(
                  'W:nymCeil',
                  [a[0], y0 + 3.2, a[1]],
                  [b[0], y1 + 3.2, b[1]],
                  [c[0], y1 + 3.2, c[1]],
                  [d[0], y0 + 3.2, d[1]],
                  [0, 0],
                  [1, 0],
                  [1, 3],
                  [0, 3]
                );
              } else if (uOpen === stair.run) uOpen = u;
            }
            // the pit: the stairway's floor, and a hole in the lid all along it so the steps decide where you stand
            for (let u = -1, n3 = Math.ceil((stair.run + 1.3) / 3); n3 > 0; n3--) {
              const u1 = Math.min(stair.run + 0.3, u + 3);
              addPit(f(u, 0), f(u1, 0), SW, yP, yP, top, top); // in pieces, along the curve
              u = u1;
            }
            W3.pitHoles.push([
              f(uOpen - 2.5, -SW),
              f(stair.run + 0.3, -SW),
              f(stair.run + 0.3, SW),
              f(uOpen - 2.5, SW)
            ]);
            const mouth = [
              f(uOpen - 0.2, -SW + 0.1),
              f(stair.run + 0.2, -SW + 0.1),
              f(stair.run + 0.2, SW - 0.1),
              f(uOpen - 0.2, SW - 0.1)
            ];
            dig(mouth);
            mouth.top = top; // (and no paving at street height drawn over it: 99-hand-landmarks)
            W3.wellHoles.push(mouth); // no street deck over the open stair (surfaceAt)
            /* the entrance (walkthrough of 19 Dec 2026, idea 2, Nicolas's choice; it replaced a glass kiosk with a
               verdigris roof): a bronze balustrade round the open mouth, and over the way in from the street a bronze
               arch with the METROPOLITANA board between its posts and the red M crest on its crown; beside it a pylon
               with the roundels of the lines that stop here, lit at night, seen down the street */
            const k0 = uOpen - 1.2,
              k1 = stair.run + 0.6,
              KW = SW + 0.35;
            for (const sd of [-1, 1]) {
              for (let u = k0; u <= k1 + 0.01; u += (k1 - k0) / Math.max(2, Math.round((k1 - k0) / 1.3)))
                box('bronzeP', f, u - 0.06, u + 0.06, sd * KW - 0.06, sd * KW + 0.06, top - 0.2, top + 1.05, 'bronzeR');
              box('iron', f, k0, k1, sd * KW - 0.02, sd * KW + 0.02, top + 0.1, top + 0.95, 'bronzeR');
              box(
                'bronzeP',
                f,
                k0 - 0.05,
                k1 + 0.05,
                sd * KW - 0.06,
                sd * KW + 0.06,
                top + 0.95,
                top + 1.05,
                'bronzeR'
              );
              solid(
                [f(k0, sd * KW - 0.1), f(k1, sd * KW - 0.1), f(k1, sd * KW + 0.1), f(k0, sd * KW + 0.1)],
                top - 0.5,
                top + 1.1
              );
            }
            // the balustrade across the deep end
            box('iron', f, k0 - 0.02, k0 + 0.02, -KW, KW, top + 0.1, top + 0.95, 'bronzeR');
            box('bronzeP', f, k0 - 0.06, k0 + 0.06, -KW - 0.06, KW + 0.06, top + 0.95, top + 1.05, 'bronzeR');
            solid([f(k0 - 0.1, -KW), f(k0 + 0.1, -KW), f(k0 + 0.1, KW), f(k0 - 0.1, KW)], top - 0.5, top + 1.1);
            // the arch: two posts, a half ring of bronze springing at yA
            const yA = top + 2.5,
              uA = k1;
            W3.metroGates.push([...f(k1 + 9, 1.5), ...f(k1, 0), top]);
            for (const sd of [-1, 1])
              solid(
                box('bronzeP', f, uA - 0.11, uA + 0.11, sd * KW - 0.11, sd * KW + 0.11, top - 0.2, yA, 'bronzeR'),
                top - 0.2,
                yA
              );
            const NR = 14,
              rP = (r, k, uu) => {
                const t = (Math.PI * k) / NR;
                return [...f(uu, r * Math.cos(t)), yA + r * Math.sin(t)];
              },
              Q3 = q => [q[0], q[2], q[1]];
            for (let k = 0; k < NR; k++)
              for (const [r0, r1, ua, ub] of [
                [KW + 0.1, KW + 0.1, uA - 0.09, uA + 0.09], // the outside
                [KW - 0.1, KW - 0.1, uA + 0.09, uA - 0.09], // the inside
                [KW - 0.1, KW + 0.1, uA + 0.09, uA + 0.09], // the street face
                [KW + 0.1, KW - 0.1, uA - 0.09, uA - 0.09] // the stair face
              ]) {
                const a = Q3(rP(r0, k, ua)),
                  b = Q3(rP(r1, k, ub)),
                  c = Q3(rP(r1, k + 1, ub)),
                  d = Q3(rP(r0, k + 1, ua));
                quad('W:bronzeP', a, b, c, d, Z2, Z2, Z2, Z2);
                quad('W:bronzeP', d, c, b, a, Z2, Z2, Z2, Z2);
              }
            // the board between the posts and the crest on the crown, reading the right way from either side
            const face = (key, u, w, ya, yb, uv) => {
              for (const sg of [1, -1]) {
                const A = f(u + sg * 0.1, sg * w),
                  B = f(u + sg * 0.1, -sg * w);
                quad(
                  'W:' + key,
                  P3(A, ya),
                  P3(B, ya),
                  P3(B, yb),
                  P3(A, yb),
                  [uv[0], uv[1]],
                  [uv[2], uv[1]],
                  [uv[2], uv[3]],
                  [uv[0], uv[3]]
                );
              }
            };
            const gm = gateMats();
            box('bronzeP', f, uA - 0.08, uA + 0.08, -KW + 0.1, KW - 0.1, yA - 0.42, yA + 0.12, 'bronzeR');
            face(gm.board, uA, KW - 0.12, yA - 0.38, yA + 0.08, [0, 0, 1, 1]);
            face(gm.crest, uA, 0.42, yA + KW + 0.02, yA + KW + 0.86, [0, 0, 1, 1]);
            lantern(f, uA - 0.6, uA - 0.3, -0.15, 0.15, yA - 0.1, yA + 0.25);
            // the pylon with the roundels, by the arch
            const lines = metroLines()
                .filter(l => l.stations.some(t => t.name === st.name))
                .map(l => l.id),
              pk = pylonMat(lines),
              hP = 0.8 * lines.length + 0.2;
            solid(
              box('bronzeP', f, k1 + 0.85, k1 + 1.05, -KW - 0.1, -KW + 0.1, top - 0.2, top + 3.4, 'bronzeR'),
              top - 0.2,
              top + 3.4
            );
            box('bronzeP', f, k1 + 0.88, k1 + 1.02, -KW - 0.46, -KW + 0.46, top + 3.4, top + 3.4 + hP, 'bronzeR');
            for (const sg of [1, -1]) {
              const u = k1 + 0.95 + sg * 0.08,
                A = f(u, -KW + sg * 0.42),
                B = f(u, -KW - sg * 0.42);
              quad(
                'W:' + pk,
                P3(A, top + 3.45),
                P3(B, top + 3.45),
                P3(B, top + 3.35 + hP),
                P3(A, top + 3.35 + hP),
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 1]
              );
            }
          }
        }
      }
      // ---- the changes (IXS), each built with its lower line ----
      for (const IX of IXS.filter(x => x.lo === MP.id)) {
        const L1 = IX.L1,
          q0 = metroAt(L1, IX.sB, IX.v1),
          f = frame(q0[0], q0[1], Math.atan2(q0[5], q0[4]) + (IX.dir < 0 ? Math.PI : 0)),
          SWX = 1.5,
          N = Math.ceil(IX.run / 0.5),
          yB = IX.yB,
          yT = IX.yT,
          uW = (() => {
            // how far up the stair the lower hall's side wall is
            const q = metroAt(L1, IX.sB, IX.v1);
            for (let u = 0; u < IX.run; u += 0.1) {
              const p = f(u, 0),
                c = metroAt(MP, IX.sW, 0);
              if (((p[0] - c[0]) * c[2] + (p[1] - c[1]) * c[3]) * IX.side >= METRO.HW) return u;
            }
            return 3.5 + 0 * q[0];
          })(),
          uOpen = IX.uOpen - 0.2;
        IX.uW = uW;
        // for the test tools: each change, and the Forum's as W3.metroIX
        const rec = {
          name: IX.name,
          hi: IX.hi,
          lo: IX.lo,
          sB: IX.sB,
          dir: IX.dir,
          run: IX.run,
          v1: IX.v1,
          yB,
          yT,
          uW,
          uOpen
        };
        (W3.metroIXs = W3.metroIXs || []).push(rec);
        if (IX.name === 'Forum') W3.metroIX = rec;
        W3.metroLog.change = (W3.metroLog.change || 0) + Math.round(IX.run);
        for (let k = 0; k < N; k++) {
          const y = Math.min(yT, yB + (k + 1) * 0.25);
          solid(box('nymStep', f, k * 0.5, (k + 1) * 0.5 + 0.02, -SWX, SWX, yB - 0.3, y, 'nymStep'), yB - 0.3, y);
        }
        for (let u = 0; u < IX.run; u += 1) {
          const y0 = yB + u * 0.5,
            y1 = yB + (u + 1) * 0.5,
            inM2 = u + 1 <= uW,
            inM1 = u >= uOpen - 0.5;
          for (const sd of [-1, 1]) {
            const p = f(u, sd * SWX),
              q = f(u + 1, sd * SWX),
              top = inM2 ? y1 + 1.0 : inM1 ? yT + 1.0 : y1 + 3.2;
            quadV('nymWall', p, q, y0 - 0.3, y1 - 0.3, inM2 ? y0 + 1.0 : top, top);
            solid([p, q, f(u + 1, sd * (SWX + 0.2)), f(u, sd * (SWX + 0.2))], yB - 0.3, top);
          }
          if (!inM2 && !inM1) {
            const a = f(u, -SWX),
              b = f(u + 1, -SWX),
              c = f(u + 1, SWX),
              d = f(u, SWX);
            quad(
              'W:nymCeil',
              [a[0], y0 + 3.2, a[1]],
              [b[0], y1 + 3.2, b[1]],
              [c[0], y1 + 3.2, c[1]],
              [d[0], y0 + 3.2, d[1]],
              [0, 0],
              [1, 0],
              [1, 3],
              [0, 3]
            );
          }
        }
        // the rail across the opening's low end, on M1's platform
        box('marble', f, uOpen - 0.7, uOpen - 0.5, -SWX - 0.2, SWX + 0.2, yT, yT + 1.0, 'travRoof');
        solid(
          [
            f(uOpen - 0.7, -SWX - 0.2),
            f(uOpen - 0.5, -SWX - 0.2),
            f(uOpen - 0.5, SWX + 0.2),
            f(uOpen - 0.7, SWX + 0.2)
          ],
          yT - 0.3,
          yT + 1.0
        );
        // its own pit, so the floors of the halls above and below do not decide where you stand on it
        addPit(f(-0.5, 0), f(IX.run, 0), SWX, yB - 0.3, yB - 0.3, hAt(...f(-0.5, 0)), hAt(...f(IX.run, 0))).first =
          true;
        // signs: a red board over the doorway in M2, one at the head of the stair in M1
        box('bandR', f, uW + 0.3, uW + 0.36, -1.4, 1.4, yB + uW * 0.5 + 2.6, yB + uW * 0.5 + 3.2, 'goldR');
      }
      // ---- portals: a rusticated face in the cliff ----
      for (const sp of MP.portals) {
        if (underHump(...A(sp, 0))) continue;
        Y = MP.yAt(sp);
        const T = METRO.TW,
          g = hAt(...A(sp, 0)),
          f = F(sp);
        box('rustic', f, -0.6, 0.6, -T - 3, -T, Y - 0.5, g + 1.5, 'travRoof');
        box('rustic', f, -0.6, 0.6, T, T + 3, Y - 0.5, g + 1.5, 'travRoof');
        box('rustic', f, -0.6, 0.6, -T, T, Y + 6.1, g + 1.5, 'travRoof');
        box('marble', f, -0.8, 0.8, -T - 3.2, T + 3.2, g + 1.5, g + 2.1, 'travRoof');
      }
      // ---- the cutting: wherever the ground along the open stretch stands over the deck's underside (near the portals,
      // and on the gorge's shoulders, where the terrain rises and falls again), it is opened and walled ----
      for (let i = 0; i + 1 < n; i++) {
        const a = pts[i];
        if (a.mode !== 'open' && pts[i + 1].mode !== 'open') continue;
        const T = METRO.TW,
          s0 = a.s,
          s1 = pts[i + 1].s,
          sm = (s0 + s1) / 2;
        Y = MP.yAt(sm);
        let hi = -1e9;
        const gs = {};
        for (const v of [-T - 1, -T * 0.5, 0, T * 0.5, T + 1]) hi = Math.max(hi, hAt(...A(sm, v)));
        for (const sd of [-1, 1]) gs[sd] = Math.max(hAt(...A(s0, sd * (T + 1))), hAt(...A(s1, sd * (T + 1))));
        if (hi < Y - 1.2) continue;
        dig([A(s0 - 0.2, -T - 0.2), A(s1 + 0.2, -T - 0.2), A(s1 + 0.2, T + 0.2), A(s0 - 0.2, T + 0.2)]);
        W3.metroLog.cut = (W3.metroLog.cut || 0) + (s1 - s0);
        for (const sd of [-1, 1])
          if (gs[sd] > Y - 1.2) wall('rustic', A(s0, sd * T), A(s1, sd * T), Y - 1.0, Math.max(Y + 1, gs[sd] + 0.3), Y);
      }
      // ---- the gorge viaduct ----
      const quays = S.paths.filter(p => p.kind === 'quay').map(p => samplePath(p));
      // the river's two embankments (boatPlan, 01-map/boats.js), not the harbour's or the seafront's quays
      const bp = typeof boatPlan === 'function' ? boatPlan() : null,
        riverQ = bp ? bp.quays.map(o => o.sm || samplePath(o.q)) : [],
        riverNear = (x, y) =>
          riverQ.some(sm => {
            for (let i = 0; i < sm.n; i += 2) if ((sm.x[i] - x) ** 2 + (sm.y[i] - y) ** 2 < 120 * 120) return true;
            return false;
          });
      const nearQuay = (x, y) =>
        quays.some(sm => {
          for (let i = 0; i < sm.n; i += 2) if ((sm.x[i] - x) ** 2 + (sm.y[i] - y) ** 2 < 20 * 20) return true;
          return false;
        });
      // nor on a street, an alley or a rail line that passes under the viaduct (M3 crosses the coast line)
      const streets = S.paths
        .filter(p => p.kind !== 'quay' && (p.level === 'ground' || p.kind === 'rail'))
        .map(p => [KINDS[p.kind], samplePath(p)]);
      const onStreet = (x, y) =>
        streets.some(([K, sm]) => {
          const r = ((K && K.road) || 6) / 2 + 4.5;
          for (let i = 0; i < sm.n; i++) if ((sm.x[i] - x) ** 2 + (sm.y[i] - y) ** 2 < r * r) return true;
          return false;
        });
      let lastPier = -1e9;
      const piers = [];
      for (let i = 0; i + 2 < n; i += 2) {
        const a = pts[i],
          b = pts[i + 2];
        const air = m => m === 'open' || m === 'elev';
        if (!air(a.mode) && !air(b.mode)) continue;
        // a hall on the viaduct builds its own pieces (elevStairs)
        if (MP.stations.some(st => st.elev && b.s > st.s0 && a.s < st.s1)) continue;
        const s0 = a.s,
          s1 = b.s,
          T = METRO.TW,
          f = F(s0),
          L = s1 - s0 + 0.02;
        Y = MP.yAt((s0 + s1) / 2);
        W3.metroLog.open += s1 - s0;
        rails(s0, s1);
        // (halls on the viaduct are built with their stairs)
        solid(box('blockStone', f, 0, L, -T, T, Y - 1.0, Y - 0.3, 'gravel'), Y - 1.0, Y - 0.3);
        for (const sd of [-1, 1]) {
          const v0 = Math.min(sd * (T - 0.15), sd * T),
            v1 = Math.max(sd * (T - 0.15), sd * T);
          solid(box('iron', f, 0, L, v0, v1, Y - 0.3, Y + 1.0, 'megaSteel'), Y - 0.3, Y + 1.0);
          box('iron', f, 0, L, sd * (T - 0.7) - 0.25, sd * (T - 0.7) + 0.25, Y - 2.8, Y - 1.0, 'megaSteel');
          // the tube along the deck's edge: cyan where the deck stands high over the street (idea 3), warm in a cutting
          const high = Y - hAt(...A((s0 + s1) / 2, sd * T)) > 4;
          neonQuad(high ? 'neonCy' : 'neonC', A(s0, sd * (T + 0.01)), A(s1, sd * (T + 0.01)), Y - 0.9, Y - 0.8);
          if (high) {
            // and a line of it under the deck, lighting the girders from below
            const a = A(s0, sd * (T - 0.35)),
              b = A(s1, sd * (T - 0.35)),
              c = A(s1, sd * (T - 0.45)),
              d = A(s0, sd * (T - 0.45));
            quad('W:neonCy', P3(a, Y - 1.02), P3(b, Y - 1.02), P3(c, Y - 1.02), P3(d, Y - 1.02), Z2, Z2, Z2, Z2);
          }
        }
        if (Math.round(s0) % 20 < 4)
          for (const sd of [-1, 1]) {
            box('bronzeP', f, 0, 0.12, sd * T - 0.06, sd * T + 0.06, Y + 1.0, Y + 4.2, 'bronzeR');
            lantern(f, -0.12, 0.24, sd * T - 0.18, sd * T + 0.18, Y + 4.2, Y + 4.6);
          }
        // a pier on dry ground every 32 m or so, never in the river or on a quay; M3's piers also stand in the sea
        // round the megastructure's island (seaPier: no river quay within 120 m)
        const q = A(s0, 0),
          gy = hAt(q[0], q[1]),
          seaPier = MP.id === 'M3' && gy <= SHORE + 0.6 && !riverNear(q[0], q[1]);
        if (
          s0 - lastPier > 30 &&
          (gy > SHORE + 0.6 || seaPier) &&
          gy < Y - 4 &&
          !nearQuay(q[0], q[1]) &&
          !onStreet(q[0], q[1])
        ) {
          piers.push([s0, gy]);
          lastPier = s0;
          W3.metroLog.piers++;
          solid(box('blockStone', f, -1.4, 1.4, -3.2, 3.2, gy - 1, Y - 2.8, 'travRoof'), gy - 1, Y - 2.8);
          box('marble', f, -1.7, 1.7, -3.5, 3.5, Y - 3.4, Y - 2.8, 'travRoof');
          // warm light washing up the pier from its foot, on its four faces (idea 3)
          const yU = gy + Math.min(10, Y - 3.4 - gy);
          for (const [u0, v0, u1, v1] of [
            [-1.42, -3.22, -1.42, 3.22],
            [1.42, 3.22, 1.42, -3.22],
            [-1.42, 3.22, 1.42, 3.22],
            [1.42, -3.22, -1.42, -3.22]
          ]) {
            const p = f(u0, v0),
              q = f(u1, v1);
            quad('W:upAmber', P3(p, gy), P3(q, gy), P3(q, yU), P3(p, yU), [0, 0], [1, 0], [1, 1], [0, 1]);
            quad('W:upAmber', P3(q, gy), P3(p, gy), P3(p, yU), P3(q, yU), [1, 0], [0, 0], [0, 1], [1, 1]);
          }
        }
      }
      /* over the river the piers are far apart: the widest gap gets a steel arch under the deck, two ribs springing from
       the piers either side, with struts up to the girders every 6 m */
      // each open stretch's widest gap (M2 has one stretch west of the hill and one over the gorge; M3 several)
      const openBetween = (sa, sb) => pts.every(p => p.s <= sa || p.s >= sb || p.mode === 'open');
      const stretchOf = s => MP.portals.filter(sp => sp <= s).length; // which stretch between portals
      const widest = new Map();
      for (let k = 0; k + 1 < piers.length; k++) {
        if (!openBetween(piers[k][0], piers[k + 1][0])) continue;
        const key = stretchOf(piers[k][0]),
          cur = widest.get(key);
        if (!cur || piers[k + 1][0] - piers[k][0] > cur[1][0] - cur[0][0]) widest.set(key, [piers[k], piers[k + 1]]);
      }
      // on M3 every long gap gets its arch (the bay crossings, the river), on M1 and M2 each stretch's widest
      const gaps =
        MP.id === 'M3'
          ? piers
              .slice(0, -1)
              .map((p, k) => [p, piers[k + 1]])
              .filter(([a, b]) => b[0] - a[0] > 60 && openBetween(a[0], b[0]))
          : [...widest.values()];
      for (const best of gaps) {
        if (best[1][0] - best[0][0] > 45) {
          const [[sa, ga], [sb, gb]] = best,
            span = sb - sa;
          Y = MP.yAt((sa + sb) / 2);
          /* a raised railway or road under the span (the coast line's viaduct under M3 by 725, 2080) keeps 5 m clear
             over its deck: the ribs spring higher, or the gap gets no arch if that leaves them no rise (walkthrough of
             19 Dec 2026) */
          const top = Y - 2.8;
          let yS = Math.max(ga, gb) + 4;
          for (const o of W3.profiles || []) {
            const qs = o.pr.sm;
            if (!qs || o.p.level === 'ground') continue;
            for (let k = 0; k < qs.n; k += 2) {
              if (o.pr.e[k] < 0.5) continue;
              for (let u = 0; u <= span; u += 2) {
                const m = A(sa + u, 0);
                if (Math.abs(m[0] - qs.x[k]) > METRO.TW + 3 || Math.abs(m[1] - qs.y[k]) > METRO.TW + 3) continue;
                if (Math.hypot(m[0] - qs.x[k], m[1] - qs.y[k]) > METRO.TW + 3) continue;
                const w = (2 * (u / span) - 1) ** 2,
                  clr = o.pr.d[k] + 5 + 0.9;
                if (w > 0.98) yS = Infinity;
                else yS = Math.max(yS, (clr - (top - 0.4) * (1 - w)) / w);
                break;
              }
            }
          }
          if (yS > top - 2.5) continue;
          const N = Math.ceil(span / 3),
            T = METRO.TW;
          W3.metroLog.arch = Math.max(W3.metroLog.arch || 0, Math.round(span));
          const ry = t => yS + (top - 0.4 - yS) * (1 - (2 * t - 1) ** 2);
          for (const sd of [-1, 1]) {
            const v = sd * (T - 0.7);
            for (let k = 0; k < N; k++) {
              const t0 = k / N,
                t1 = (k + 1) / N,
                p = A(sa + span * t0, v),
                q = A(sa + span * t1, v);
              for (const dv of [-0.3, 0.3]) {
                const P = A(sa + span * t0, v + dv),
                  Q = A(sa + span * t1, v + dv);
                quadV('iron', P, Q, ry(t0) - 0.9, ry(t1) - 0.9, ry(t0), ry(t1));
              }
              quad(
                'W:iron',
                [p[0], ry(t0) - 0.9, p[1]],
                [q[0], ry(t1) - 0.9, q[1]],
                [q[0], ry(t1) - 0.9, q[1]],
                [p[0], ry(t0) - 0.9, p[1]],
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 1]
              );
            }
            for (let u = 6; u < span - 3; u += 6) {
              const t = u / span;
              if (ry(t) > top - 0.6) continue;
              box('iron', F(sa + u), -0.12, 0.12, v - 0.12, v + 0.12, ry(t), top, 'megaSteel');
            }
          }
          // the ribs' feet on the piers' sides, and a brace across the crown
          for (const [s, g] of best) box('blockStone', F(s), -2, 2, -T, T, g - 1, yS + 0.2, 'travRoof');
        }
      }
    }
  }
