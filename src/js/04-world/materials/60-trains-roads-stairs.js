  // makeMaterials, part 6 of 9: train interiors, roads, steel bridges, street paving, hill stairs, facade relief. The parts are pieces of one function, joined in src/js/ORDER.
  /* the train interior (08-world/trains-movers.js): warm wood, red benches, bronze, a glowing ceiling at night */
  const tl = (hex, em, k) => {
    const mt = new L({ color: lin(hex), emissive: em, emissiveIntensity: 0 });
    mt.userData.lit = k;
    return mt;
  };
  m.trainLining = tl(0x3a2a20, 0xffb070, 0.1);
  m.trainFloor = tl(0x5a4a3c, 0xffb070, 0.08);
  m.trainCeil = tl(0x4a382c, 0xffc890, 0.4);
  m.trainSeatA = tl(0xa8442a, 0xff8050, 0.12);
  m.trainSeatC = tl(0xc8a46a, 0xffa060, 0.1);
  m.trainBronze = tl(0xd9a24a, 0xffc070, 0.2);
  m.trainDoor = tl(0x4a3022, 0xffa060, 0.05);
  m.trainLight = new THREE.MeshBasicMaterial({ color: 0xffd59a });
  m.trainLit = [m.trainLining, m.trainFloor, m.trainCeil, m.trainSeatA, m.trainSeatC, m.trainBronze, m.trainDoor];
  for (const k in m.wall) m.wall[k].side = THREE.DoubleSide;
  for (const k in m.roof) m.roof[k].side = THREE.DoubleSide;
  const road = lines =>
    new L({
      side: THREE.DoubleSide,
      map: canvasTex(128, 256, (g, w, h) => {
        g.fillStyle = '#3c3e44';
        g.fillRect(0, 0, w, h);
        speckle(g, w, h, 700, 0.1);
        lines(g);
      })
    });
  m.street = road(g => {
    g.fillStyle = '#e8e6dc';
    g.fillRect(62, 0, 4, 128);
  });
  m.avenue = road(g => {
    g.fillStyle = '#e8e6dc';
    g.fillRect(60, 0, 3, 256);
    g.fillRect(66, 0, 3, 256);
    g.fillRect(31, 0, 3, 128);
    g.fillRect(95, 0, 3, 128);
    g.fillRect(3, 0, 2, 256);
    g.fillRect(123, 0, 2, 256);
  });
  m.alley = new L({
    side: THREE.DoubleSide,
    map: canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#6b665f';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 260, 0.14);
      g.strokeStyle = 'rgba(0,0,0,.18)';
      for (let i = 0; i <= 64; i += 16) {
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(64, i);
        g.moveTo(i, 0);
        g.lineTo(i, 64);
        g.stroke();
      }
    })
  });
  m.walk = new L({
    side: THREE.DoubleSide,
    map: canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#b6b3aa';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 200, 0.08);
      g.strokeStyle = 'rgba(0,0,0,.16)';
      for (let i = 0; i <= 64; i += 16) {
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(64, i);
        g.moveTo(i, 0);
        g.lineTo(i, 64);
        g.stroke();
      }
    })
  });
  m.rail = new L({
    side: THREE.DoubleSide,
    map: canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#6d675d';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 500, 0.2);
      // two tracks, 4 m apart on a 10 m bed (12.8 px a metre): sleepers 2.6 m long, rails 1.435 m apart
      for (const c of [38.4, 89.6]) {
        g.fillStyle = '#463d35';
        g.fillRect(c - 16.6, 6, 33.2, 11);
        g.fillRect(c - 16.6, 38, 33.2, 11);
        for (const r of [-9.2, 9.2]) {
          g.fillStyle = '#2b2d31';
          g.fillRect(c + r - 1.5, 0, 3, 64);
          g.fillStyle = '#c3c7cc';
          g.fillRect(c + r - 1, 0, 1.4, 64);
        }
      }
    })
  });
  m.conc = new L({ color: lin(0xb4b2ab), side: THREE.DoubleSide });
  m.railing = new L({
    color: lin(0x2f3540),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55
  });
  m.pier = new L({ color: lin(0xa9a79f) });
  /* steel bridges where a raised road cannot stand on arches (06-build/roads.js bridgeSpan): riveted plate girders
     (one tile = 3.2 m by the girder's depth, stiffeners at 0 and 1.6 m), rusticated abutments (1.8 by 0.9 m blocks),
     a cast-iron balustrade (one tile = 2.4 m, alpha-tested) */
  m.girder = new L({
    map: canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#5c3b30';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 700, 0.1);
      g.fillStyle = 'rgba(25,14,10,0.35)';
      g.fillRect(0, 0, w, 10);
      g.fillRect(0, h - 10, w, 10);
      g.fillStyle = 'rgba(190,150,120,0.55)';
      for (let x = 4; x < w; x += 8) {
        g.fillRect(x, 4, 3, 3);
        g.fillRect(x, h - 7, 3, 3);
      }
      for (const x0 of [0, 128])
        for (let y = 14; y < h - 12; y += 9) {
          g.fillRect(x0 + 5, y, 3, 3);
          g.fillRect((x0 + w - 8) % w, y, 3, 3);
        }
      for (let i = 0; i < 6; i++) {
        const x = hash2(i, 41) * w,
          gr = g.createLinearGradient(0, 10, 0, h);
        gr.addColorStop(0, 'rgba(140,70,35,0.5)');
        gr.addColorStop(1, 'rgba(140,70,35,0)');
        g.fillStyle = gr;
        g.fillRect(x, 10, 5 + 6 * hash2(i, 43), h - 20);
      }
    })
  });
  m.abut = new L({
    map: canvasTex(256, 128, (g, w, h) => {
      for (let r = 0; r < 2; r++)
        for (let c = -1; c < 2; c++) {
          const x = c * 128 + (r ? 64 : 0),
            t = hash2(c + 3, r + 7);
          g.fillStyle = 'rgb(118,106,88)';
          g.fillRect(x, r * 64, 128, 64);
          g.fillStyle = `rgb(${(196 + 20 * t) | 0},${(184 + 18 * t) | 0},${(160 + 14 * t) | 0})`;
          g.fillRect(x + 5, r * 64 + 5, 118, 54);
          g.fillStyle = 'rgba(255,255,255,0.12)';
          g.fillRect(x + 5, r * 64 + 5, 118, 4);
        }
      speckle(g, w, h, 1400, 0.16);
    })
  });
  m.balus = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#26282a';
      g.fillRect(0, 0, w, 10);
      g.fillRect(0, h - 12, w, 12);
      for (let x = 0; x < w; x += 16) g.fillRect(x + 6, 0, 4, h);
      g.fillRect(0, 0, 9, h);
      for (let x = 0; x < w; x += 16) {
        g.beginPath();
        g.arc(x + 8, 62, 5, 0, 2 * Math.PI);
        g.fill();
      }
    })
  });
  /* the travertine balustrade on raised road decks (20 Dec 2026, in place of the smoked-glass panel): one tile = 2 m by
     the rail's height; a plinth, turned balusters, a moulded top rail, a pier at the start of each tile (alpha-tested) */
  m.balusStone = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(256, 128, (g, w, h) => {
      const st = '#cbb994';
      g.fillStyle = st;
      g.fillRect(0, 0, w, 18); // the top rail (top of the canvas is the top of the rail)
      g.fillRect(0, h - 22, w, 22); // the plinth
      g.fillRect(0, 0, 22, h); // the pier
      g.fillStyle = '#b5a88e';
      g.fillRect(0, 18, w, 3);
      g.fillRect(0, h - 22, w, 3);
      g.fillRect(22, 0, 2, h);
      for (let x = 22 + 19; x < w - 6; x += 39) {
        // a baluster: a vase on a square foot, under a square cap
        g.fillStyle = st;
        g.fillRect(x - 7, 21, 14, 7);
        g.fillRect(x - 7, h - 30, 14, 8);
        g.beginPath();
        g.moveTo(x - 4, 28);
        g.quadraticCurveTo(x - 5, 52, x - 11, 70);
        g.quadraticCurveTo(x - 12, 90, x - 5, h - 30);
        g.lineTo(x + 5, h - 30);
        g.quadraticCurveTo(x + 12, 90, x + 11, 70);
        g.quadraticCurveTo(x + 5, 52, x + 4, 28);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(120,105,80,.35)';
        g.fillRect(x + 4, 40, 3, 50);
      }
    })
  });
  m.shell = new L({
    color: lin(0xdcecf2),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  m.rib = new L({ color: lin(0xf3f1ea), side: THREE.DoubleSide });
  m.arcade = new L({ color: lin(0xe6e2d8), side: THREE.DoubleSide });
  m.apron = new L({ color: lin(0xb9ad88), side: THREE.DoubleSide });
  m.water = new THREE.MeshPhongMaterial({
    color: lin(0x3d7ea8),
    transparent: true,
    opacity: 0.8,
    shininess: 140,
    specular: lin(0x5a6a7a),
    depthWrite: false
  });
  m.trunk = new L({ color: lin(0x5b4636) });
  m.crown = new L({ color: 0xffffff });
  m.lamp = new L({ color: lin(0x3a3f47) });
  m.lampHead = new THREE.MeshBasicMaterial({ color: 0xfff1c9 });
  m.trainWin = new L({
    color: lin(0x23272e),
    emissive: 0xffe2b0,
    emissiveIntensity: 0
  });
  m.trainWin.userData.lit = 0.8;
  // the paving of the streets, faintly lit by the city at night (setSun)
  m.paving = [];
  for (const [k, v] of [
    ['streetR', 0.2],
    ['avenueR', 0.2],
    ['alleyR', 0.2],
    ['walkR', 0.05]
  ]) {
    const mt = m[k];
    mt.emissive = lin(0xe6ccb0);
    mt.emissiveMap = mt.map;
    mt.emissiveIntensity = 0;
    mt.userData.paving = v;
    m.paving.push(mt);
  }
  /* The hill stairs (91-level-roads-processional.js): their own travertine treads and stone risers, faintly lit by the
     city at night like the paving. With the roof travertine and wall stone they were unlit, and at night every riser
     showed as a dark blue line between lamps (stair walk, 18 Dec 2026). */
  for (const [mt, v] of [
    [(m.roof.stepTread = m.roof.travRoof.clone()), 0.16],
    [(m.wall.stepRiser = m.wall.blockStone.clone()), 0.2]
  ]) {
    mt.emissive = lin(0xe6ccb0);
    mt.emissiveMap = mt.map;
    mt.emissiveIntensity = 0;
    mt.userData = { paving: v };
    m.paving.push(mt);
  }
  m.lampPool = new THREE.MeshBasicMaterial({
    map: (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d'),
        r = g.createRadialGradient(32, 32, 0, 32, 32, 31);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.35, 'rgba(255,255,255,.55)');
      r.addColorStop(0.7, 'rgba(255,255,255,.14)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })(),
    color: 0xffb860,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  m.strings = new THREE.PointsMaterial({
    color: 0xffc27a,
    size: 0.42,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d'),
        r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.35, 'rgba(255,230,190,.85)');
      r.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    })()
  });
  // the same bulbs, each its own colour (the strings across the streets, 70-infra-bridges.js)
  m.stringsC = m.strings.clone();
  m.stringsC.color.setHex(0xffffff);
  m.stringsC.vertexColors = true;
  // the red lamps on the tall towers' corners (50-skyline.js)
  m.avLamp = m.strings.clone();
  m.avLamp.color.setHex(0xff2a1a);
  m.avLamp.size = 2.6;
  m.cable = new THREE.LineBasicMaterial({ color: 0x15171b });
  m.pipeCu = new L({ color: lin(0xa8673a) });
  m.pipeSt = new L({ color: lin(0x8b9196) });
  m.pipeRu = new L({ color: lin(0x6e4a34) });
  m.pipeIron = new L({ color: lin(0x3a3936) }); // brackets, clamps and valve bodies on the pipes
  m.pipeWheel = new L({ color: lin(0x8a2a22) }); // valve hand wheels
  m.trainBody = new L({ color: lin(0xece6d6) });
  m.trainStripe = new L({ color: lin(0x2443a8) });
  m.trainDark = new L({ color: lin(0x23272e) });
  m.trainRoof = new L({ color: lin(0x9a9da3) });
  // facade relief on the Roman fronts (07-buildings/35-facade-relief.js); tinted per instance
  m.relief = {
    stone: new L({ color: lin(0xefe6d2) }),
    planter: new L({ vertexColors: true }),
    bloom: new L({ color: 0xffffff }),
    shutter: new L({
      map: canvasTex(32, 64, g => {
        g.fillStyle = '#e8e8e8';
        g.fillRect(0, 0, 32, 64);
        g.fillStyle = '#8a8a8a';
        for (let y = 5; y < 60; y += 4) g.fillRect(3, y, 26, 2);
        g.fillStyle = '#b0b0b0';
        g.fillRect(0, 0, 3, 64);
        g.fillRect(29, 0, 3, 64);
        g.fillRect(0, 30, 32, 3);
      })
    })
  };
