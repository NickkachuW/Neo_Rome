  // makeMaterials, part 3 of 9: the megastructure, vines, street paving. The parts are pieces of one function, joined in src/js/ORDER.
  // the imperial megastructure: brick of its four building campaigns, steel decks with lamps under them, the red
  // marble dome that holds the electrical equipment, a patinated temple dome, and the sunset neon of the core
  const megaBrick = (base, dark, seed) =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = base;
        g.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 32; r++) {
          const y = r * 8;
          for (let x = (r % 2) * 12 - 12; x < 256; x += 24) {
            g.fillStyle = 'rgba(' + dark + ',' + (0.06 + 0.18 * hash2(x + seed, r * 3 + seed)).toFixed(3) + ')';
            g.fillRect(x + 1, y + 1, 22, 6);
          }
          g.fillStyle = 'rgba(232,218,192,.32)';
          g.fillRect(0, y + 7, 256, 1);
        }
        speckle(g, 256, 256, 900, 0.08);
      },
      1 / 6,
      1 / 6
    );
  [
    ['#9a5636', '70,30,16'],
    ['#c47c4c', '96,44,20'],
    ['#d8b07a', '120,80,40'],
    ['#bfa685', '96,76,52']
  ].forEach(([c, d], i) => {
    m.wall['megaB' + (i + 1)] = m.roof['megaB' + (i + 1)] = new L({ map: megaBrick(c, d, i * 11 + 3) });
  });
  m.wall.megaSteel = m.roof.megaSteel = new L({ color: lin(0x4c535a) });
  m.roof.megaDeck = new L({ color: lin(0xb3a58b) });
  // lamps hung under the decks
  m.wall.megaLamp = m.roof.megaLamp = new L({ color: lin(0xfff0d0), emissive: 0xffc070, emissiveIntensity: 0 });
  m.wall.megaLamp.userData.lit = 1.6;
  // the travertine band on top of every level, lit from below at night: rings of light round the megastructure
  m.wall.megaBand = new L({ color: lin(0xd9cdb3), emissive: 0xffa060, emissiveIntensity: 0 });
  m.wall.megaBand.userData.lit = 0.55;
  m.roof.megaRoad = new L({ color: lin(0x5f5b55) });
  {
    const paint = lamp => g => {
      g.fillStyle = lamp ? '#000' : '#3a3f45';
      g.fillRect(0, 0, 64, 64);
      if (!lamp) {
        g.fillStyle = '#2a2e33';
        g.fillRect(0, 30, 64, 4);
        g.fillRect(30, 0, 4, 64);
      }
      g.fillStyle = lamp ? '#ffd6a0' : '#8a8478';
      g.fillRect(12, 12, 10, 10);
      g.fillRect(42, 42, 10, 10);
    };
    m.wall.megaCeil = new L({
      map: canvasTex(64, 64, paint(false), 1 / 16, 1 / 16),
      emissive: 0xffc890,
      emissiveMap: canvasTex(64, 64, paint(true), 1 / 16, 1 / 16),
      emissiveIntensity: 0
    });
    m.wall.megaCeil.userData.lit = 1.1;
  }
  m.wall.redMarble = m.roof.redMarble = new L({
    map: canvasTex(
      512,
      512,
      g => {
        g.fillStyle = '#8a2a28';
        g.fillRect(0, 0, 512, 512);
        speckle(g, 512, 512, 3000, 0.12);
        for (let k = 0; k < 26; k++) {
          let x = hash2(k, 1) * 512,
            y = hash2(k, 2) * 512;
          g.strokeStyle =
            'rgba(' + (k % 3 ? '236,196,180' : '60,14,14') + ',' + (0.12 + 0.2 * hash2(k, 3)).toFixed(2) + ')';
          g.lineWidth = 0.6 + 2.2 * hash2(k, 4);
          g.beginPath();
          g.moveTo(x, y);
          for (let j = 0; j < 9; j++) {
            x += (hash2(k, j + 5) - 0.3) * 70;
            y += (hash2(j, k + 9) - 0.5) * 60;
            g.lineTo(x, y);
          }
          g.stroke();
        }
      },
      1 / 30,
      1 / 30
    )
  });
  m.wall.redMarble.emissive = new THREE.Color(0xff6a30);
  m.wall.redMarble.emissiveIntensity = 0;
  m.wall.redMarble.userData.lit = 0.22; // lit from below by the neon it holds
  m.wall.patina = m.roof.patina = new L({ color: lin(0x77806a), emissive: 0xffc890, emissiveIntensity: 0 });
  m.wall.patina.userData.lit = 0.12;
  m.wall.neonCore = m.roof.neonCore = new THREE.MeshBasicMaterial({ color: 0xff6428 });
  // the small flames of the metro's chandeliers and lanterns (98-metro.js): always alight, underground
  m.wall.flameW = m.roof.flameW = new THREE.MeshBasicMaterial({ color: 0xffd98c });
  m.wall.neonCore.userData.neon = new THREE.Color(0xff6428);
  m.megaGlow = new THREE.MeshBasicMaterial({
    color: 0xff6428,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  m.megaArc = new THREE.MeshBasicMaterial({ color: 0xe8f2ff, side: THREE.DoubleSide });
  // the summit: the copper coil, wound turn by turn, and the warm glass of the drum's lantern
  m.wall.copperCoil = m.roof.copperCoil = new L({
    map: canvasTex(
      64,
      64,
      g => {
        g.fillStyle = '#b8683a';
        g.fillRect(0, 0, 64, 64);
        for (let i = 0; i < 4; i++) {
          g.fillStyle = 'rgba(70,30,10,.55)';
          g.fillRect(i * 16, 0, 3, 64);
          g.fillStyle = 'rgba(255,200,150,.35)';
          g.fillRect(i * 16 + 7, 0, 3, 64);
        }
      },
      1 / 6,
      1 / 6
    ),
    emissive: 0xff7030,
    emissiveIntensity: 0
  });
  m.wall.copperCoil.userData.lit = 0.14; // lit from below by the lantern
  m.wall.lanternGlass = m.roof.lanternGlass = new L({ color: lin(0xe6c79a), emissive: 0xffb060, emissiveIntensity: 0 });
  m.wall.lanternGlass.userData.lit = 1.3;
  for (const [k, c] of [
    ['flowerR', 0xc8324a],
    ['flowerP', 0xe8789a],
    ['flowerW', 0xf4efe2]
  ])
    m.roof[k] = new L({ color: lin(c) });
  // vines: ivy and vine leaves hanging in a ragged curtain, with white jasmine stars that glow a little at night
  const vinePaint = (g, emit) => {
    g.clearRect(0, 0, 128, 128);
    if (emit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 128, 128);
    }
    for (let i = 0; i < 260; i++) {
      const x = hash2(i, 41) * 128,
        depth = Math.pow(hash2(i, 42), 1.6) * (40 + 88 * hash2((x / 9) | 0, 7)),
        y = depth,
        r = 3 + 4 * hash2(i, 43);
      if (!emit) {
        g.fillStyle =
          'hsl(' + (96 + 30 * hash2(i, 44)) + ',' + (38 + 20 * hash2(i, 45)) + '%,' + (18 + 16 * hash2(i, 46)) + '%)';
        g.beginPath();
        g.ellipse(x, y, r, r * 0.75, hash2(i, 47) * 3, 0, 7);
        g.fill();
      }
    }
    for (let i = 0; i < 34; i++) {
      const x = hash2(i, 51) * 128,
        y = Math.pow(hash2(i, 52), 1.4) * 90;
      g.fillStyle = emit ? '#fff3dc' : '#fbf6ea';
      g.beginPath();
      g.arc(x, y, 1.8, 0, 7);
      g.fill();
    }
  };
  m.wall.vine = new L({
    map: canvasTex(128, 128, g => vinePaint(g, false), 1 / 2.5, 1 / 3.3),
    emissiveMap: canvasTex(128, 128, g => vinePaint(g, true), 1 / 2.5, 1 / 3.3),
    emissive: 0xffffff,
    emissiveIntensity: 0,
    alphaTest: 0.45,
    transparent: false
  });
  m.wall.vine.userData.lit = 0.45;
  // paving: basalt polygons for the vias, sampietrini fans for streets, small basalt for alleys, travertine slabs for pavements
  const basalt = (n, tones, joint, rx, ry) =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = joint;
        g.fillRect(0, 0, 256, 256);
        const s = 256 / n,
          P = (i, j) => [
            i * s + (hash2(i % n, j % n) - 0.5) * s * 0.55,
            j * s + (hash2((j % n) + 50, i % n) - 0.5) * s * 0.55
          ];
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const a = P(i, j),
              b = P(i + 1, j),
              c = P(i + 1, j + 1),
              d = P(i, j + 1);
            for (const ox of [-256, 0, 256])
              for (const oy of [-256, 0, 256]) {
                g.fillStyle = tones[(hash2(i * 7 + j, j * 3 + 1) * tones.length) | 0];
                g.beginPath();
                g.moveTo(a[0] + ox, a[1] + oy);
                g.lineTo(b[0] + ox, b[1] + oy);
                g.lineTo(c[0] + ox, c[1] + oy);
                g.lineTo(d[0] + ox, d[1] + oy);
                g.closePath();
                g.fill();
                g.strokeStyle = joint;
                g.lineWidth = 3;
                g.stroke();
              }
          }
        speckle(g, 256, 256, 900, 0.12);
      },
      rx,
      ry
    );
  m.avenueR = new L({
    side: THREE.DoubleSide,
    map: basalt(5, ['#47484b', '#4f5053', '#424346', '#56575a'], '#2a2b2d', 14 / 5, 8 / 5)
  });
  m.alleyR = new L({
    side: THREE.DoubleSide,
    map: basalt(6, ['#55524d', '#5d5a54', '#4e4b47'], '#34322f', 1, 2)
  });
  m.streetR = new L({
    side: THREE.DoubleSide,
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#3e3d3b';
        g.fillRect(0, 0, 256, 256);
        for (let row = -1, cy = -16; cy < 300; cy += 48, row++)
          for (let cx = (row % 2) * 32 - 32; cx < 300; cx += 64)
            for (let rr = 6; rr < 48; rr += 7)
              for (let a = Math.PI + 0.15; a < 2 * Math.PI - 0.1; a += 6.5 / rr) {
                const x = cx + Math.cos(a) * rr,
                  y = cy + 48 + Math.sin(a) * rr;
                g.fillStyle = ['#6f6d69', '#76746f', '#67655f', '#7c7a74'][(hash2(x | 0, y | 0) * 4) | 0];
                g.fillRect(x - 2.6, y - 2.6, 5.2, 5.2);
              }
      },
      7 / 4,
      8 / 4
    )
  });
  m.walkR = new L({
    side: THREE.DoubleSide,
    map: canvasTex(128, 128, g => {
      g.fillStyle = '#d6c9ad';
      g.fillRect(0, 0, 128, 128);
      speckle(g, 128, 128, 300, 0.1);
      g.fillStyle = 'rgba(80,60,40,.22)';
      g.fillRect(0, 0, 128, 2);
      g.fillRect(0, 64, 128, 2);
      g.fillRect(0, 0, 2, 64);
      g.fillRect(64, 64, 2, 64);
    })
  });
