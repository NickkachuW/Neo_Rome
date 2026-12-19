  // makeMaterials, part 5 of 9: streaks, moss, gravel, banners, inscriptions, plaques, screens, station names, wall art. The parts are pieces of one function, joined in src/js/ORDER.
  const softTex = (paint, rx, ry) => {
    const t = canvasTex(256, 256, paint, rx, ry);
    return { map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 };
  };
  // streaks: u along the wall (one tile = 8 m), v from the top (0) down (1); each streak fades toward its foot
  m.wall.streak = new L(
    softTex((g, w, h) => {
      for (let i = 0; i < 26; i++) {
        const x = hash2(i, 3) * w,
          sw = 4 + hash2(i, 5) * 14,
          len = (0.25 + 0.75 * hash2(i, 7)) * h,
          lime = hash2(i, 9) > 0.55,
          gr = g.createLinearGradient(0, 0, 0, len);
        const c = lime ? '232,224,204' : '96,70,52';
        gr.addColorStop(0, `rgba(${c},${lime ? 0.75 : 0.5})`);
        gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(x, 0, sw / 2, len, 0, 0, Math.PI);
        g.fill();
      }
    })
  );
  // moss: soft green blotches on a transparent ground
  m.roof.moss = new L(
    softTex(
      (g, w, h) => {
        for (let i = 0; i < 60; i++) {
          const x = hash2(i, 13) * w,
            y = hash2(i, 17) * h,
            r = 6 + hash2(i, 19) * 26,
            gr = g.createRadialGradient(x, y, 0, x, y, r),
            t = hash2(i, 23);
          gr.addColorStop(0, `rgba(${(70 + 30 * t) | 0},${(96 + 26 * t) | 0},${(44 + 10 * t) | 0},0.85)`);
          gr.addColorStop(1, 'rgba(70,96,44,0)');
          g.fillStyle = gr;
          g.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
      },
      1 / 4,
      1 / 4
    )
  );
  m.wall.moss = m.roof.moss;
  m.wall.fall = new L({
    color: lin(0x9fd2f0),
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    emissive: 0x7cc4ff,
    emissiveIntensity: 0
  });
  m.wall.fall.userData.lit = 0.7;
  m.roof.basaltV = m.avenueR;
  m.roof.walkRV = m.walkR;
  m.roof.streetRV = m.streetR;
  m.roof.brickP = m.wall.brickP;
  // raked gravel in yards and courts: fine stones, a few darker and lighter ones, 4 m to a tile (laid in the map's metres)
  m.roof.gravel = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#d9ceb2';
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 5200; i++) {
          const h = hash2(i * 1.7, 11),
            r = 0.6 + 1.3 * hash2(i, 5);
          g.fillStyle =
            h < 0.55
              ? 'rgba(70,58,42,' + (0.1 + 0.16 * hash2(i, 8)).toFixed(3) + ')'
              : 'rgba(255,250,236,' + (0.12 + 0.2 * hash2(i, 9)).toFixed(3) + ')';
          g.fillRect(hash2(i, 1) * 256, hash2(i, 2) * 256, r, r);
        }
      },
      1 / 4,
      1 / 4
    )
  });
  m.roof.hedgeTop = new L({ color: lin(0x3f6e34) });
  m.roof.goldR = m.wall.goldR;
  m.roof.glassDeck = new L({
    color: lin(0xbfe6ee),
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    emissive: 0x6fb8c8,
    emissiveIntensity: 0
  });
  m.roof.glassDeck.userData.lit = 0.08;
  m.roof.mosaic = new L({
    map: canvasTex(256, 256, g => {
      g.fillStyle = '#e8e0cc';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#1e1c1a';
      g.fillRect(0, 0, 256, 14);
      g.fillRect(0, 242, 256, 14);
      g.fillRect(0, 0, 14, 256);
      g.fillRect(242, 0, 14, 256);
      for (let k = 0; k < 8; k++)
        for (let j = 0; j < 8; j++)
          if ((k + j) % 2 === 0) {
            g.beginPath();
            g.arc(30 + k * 28, 30 + j * 28, 9, 0, 7);
            g.fill();
          }
      g.lineWidth = 4;
      g.strokeStyle = '#7a2a1e';
      g.strokeRect(22, 22, 212, 212);
      g.fillStyle = 'rgba(0,0,0,.08)';
      for (let y = 0; y < 256; y += 4) for (let x = ((y / 4) % 2) * 2; x < 256; x += 4) g.fillRect(x, y, 1, 1);
    })
  });
  m.roof.waterR = new L({
    color: lin(0x3d7ea8),
    emissive: 0x4fa8e0,
    emissiveIntensity: 0
  });
  m.roof.waterR.userData.lit = 0.45;
  m.steam = new THREE.MeshLambertMaterial({
    color: 0xf2f2ee,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  // red SPQR banners with a gold wreath and eagle
  m.wall.banner = glow2(
    [
      128,
      384,
      g => {
        g.fillStyle = '#7a1418';
        g.fillRect(0, 0, 128, 384);
        g.fillStyle = 'rgba(0,0,0,.18)';
        for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 6, 384);
        g.fillStyle = '#d2a242';
        g.fillRect(0, 0, 128, 10);
        g.fillRect(8, 18, 112, 3);
        g.fillRect(8, 340, 112, 3);
        g.strokeStyle = '#d2a242';
        g.lineWidth = 5;
        g.beginPath();
        g.arc(64, 120, 38, 0.3, Math.PI * 2 - 0.3);
        g.stroke();
        g.fillStyle = '#d2a242';
        g.beginPath();
        g.moveTo(64, 96);
        g.lineTo(30, 112);
        g.lineTo(52, 118);
        g.lineTo(64, 140);
        g.lineTo(76, 118);
        g.lineTo(98, 112);
        g.closePath();
        g.fill();
        g.beginPath();
        g.arc(64, 98, 6, 0, 7);
        g.fill();
        fitText(g, 'SPQR', 64, 230, 110, 40, '#e8c060');
        for (let x = 4; x < 128; x += 8) {
          g.fillStyle = '#d2a242';
          g.fillRect(x, 350, 4, 30);
        }
      }
    ],
    g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 128, 384);
      fitText(g, 'SPQR', 64, 230, 110, 40, '#6a4a10');
      g.fillStyle = '#3a0a0a';
      g.fillRect(0, 0, 128, 340);
      fitText(g, 'SPQR', 64, 230, 110, 40, '#ffcf70');
    },
    0.3
  );
  // carved, gilded inscriptions for friezes and attics
  INSCR.forEach((txt, i) => {
    m.wall['in' + i] = glow2(
      [
        1024,
        96,
        g => {
          g.fillStyle = '#e6dcc4';
          g.fillRect(0, 0, 1024, 96);
          speckle(g, 1024, 96, 600, 0.05);
          g.fillStyle = 'rgba(0,0,0,.12)';
          g.fillRect(0, 0, 1024, 4);
          g.fillRect(0, 92, 1024, 4);
          fitText(g, txt, 514, 52, 980, 64, 'rgba(60,40,20,.55)');
          fitText(g, txt, 512, 50, 980, 64, '#b88a2e');
        }
      ],
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 1024, 96);
        fitText(g, txt, 512, 50, 980, 64, '#ffcf70');
      },
      0.45
    );
  });
  // street name plaques: blue enamel, white letters, an amber neon frame that lights at night
  [
    'VIA · SACRA',
    'VIA · LATA',
    'VICVS · TVSCVS',
    'CLIVVS · CAPITOLINVS',
    'VIA · NOVA',
    'VICVS · PATRICIVS',
    'VIA · FLAMINIA',
    'ARGILETVM',
    'VIA · APPIA',
    'VICVS · LONGVS'
  ].forEach((txt, i) => {
    m.wall['lat' + i] = glow2(
      [
        512,
        160,
        g => {
          g.fillStyle = '#1d3f8a';
          g.fillRect(0, 0, 512, 160);
          g.strokeStyle = '#f2eee2';
          g.lineWidth = 8;
          g.strokeRect(14, 14, 484, 132);
          fitText(g, txt, 256, 82, 450, 64, '#f2eee2');
        }
      ],
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 512, 160);
        g.strokeStyle = '#ffb43c';
        g.lineWidth = 6;
        g.strokeRect(4, 4, 504, 152);
        fitText(g, txt, 256, 82, 450, 64, '#ffe6c0');
      },
      0.6
    );
  });
  // facade screens and tall vertical neon signs for the imperial skyline
  [
    ['ROMA · AETERNA', '#ffdc9a', '#22160e'],
    ['S · P · Q · R', '#d0200f', '#220c0c'],
    ['PANEM · ET · CIRCENSES', '#ff7a1a', '#2a120c']
  ].forEach(([txt, c, bg], i) => {
    m.wall['scr' + i] = glow2(
      [
        512,
        256,
        g => {
          g.fillStyle = bg;
          g.fillRect(0, 0, 512, 256);
          g.strokeStyle = c;
          g.lineWidth = 8;
          g.strokeRect(10, 10, 492, 236);
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(256, 40);
          g.lineTo(196, 80);
          g.lineTo(236, 84);
          g.lineTo(256, 120);
          g.lineTo(276, 84);
          g.lineTo(316, 80);
          g.closePath();
          g.fill();
          fitText(g, txt, 256, 180, 470, 54, c);
        }
      ],
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 512, 256);
        g.strokeStyle = c;
        g.lineWidth = 8;
        g.strokeRect(10, 10, 492, 236);
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(256, 40);
        g.lineTo(196, 80);
        g.lineTo(236, 84);
        g.lineTo(256, 120);
        g.lineTo(276, 84);
        g.lineTo(316, 80);
        g.closePath();
        g.fill();
        fitText(g, txt, 256, 180, 470, 54, c);
      },
      0.9
    );
  });
  ['ROMA AETERNA', 'SPQR', 'VIA LVCIS', 'AQVILA'].forEach((txt, i) => {
    const c = ['#ffdc9a', '#d0200f', '#ff7a1a', '#ffb43c'][i];
    const paint = (g, on) => {
      g.fillStyle = on ? '#000' : '#14121c';
      g.fillRect(0, 0, 64, 512);
      g.strokeStyle = c;
      g.lineWidth = 4;
      g.strokeRect(4, 4, 56, 504);
      g.fillStyle = c;
      g.font = '700 44px serif';
      g.textAlign = 'center';
      const L = txt.replace(/ /g, ''),
        step = 480 / L.length;
      for (let k = 0; k < L.length; k++) g.fillText(L[k], 32, 30 + step * (k + 0.7));
    };
    m.wall['vs' + i] = glow2([64, 512, g => paint(g, false)], g => paint(g, true), 1.0);
  });
  // station names: gilded letters on a dark bronze plate, glowing at night
  STATIONES.forEach((txt, i) => {
    m.wall['st' + i] = glow2(
      [
        1024,
        96,
        g => {
          g.fillStyle = '#3a2a1c';
          g.fillRect(0, 0, 1024, 96);
          g.fillStyle = '#d2a242';
          g.fillRect(0, 0, 1024, 5);
          g.fillRect(0, 91, 1024, 5);
          fitText(g, 'STATIO · ' + txt, 512, 50, 960, 62, '#e8c060');
        }
      ],
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 1024, 96);
        fitText(g, 'STATIO · ' + txt, 512, 50, 960, 62, '#ff8a3a');
      },
      0.6
    );
  });
  // party walls, ad walls, the twelve myth frescoes and neon murals, graffiti: wallart.js
  WALLART.materials(m, L);
  m.wall.frescoPl = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#c9b89a';
        g.fillRect(0, 0, 256, 256);
        speckle(g, 256, 256, 600, 0.08);
        for (let i = 0; i < 14; i++) {
          g.fillStyle = 'rgba(120,96,70,.08)';
          g.beginPath();
          g.ellipse(hash2(i, 41) * 256, hash2(43, i) * 256, 14 + 30 * hash2(i, 5), 8 + 18 * hash2(5, i), 0, 0, 7);
          g.fill();
        }
        g.fillStyle = 'rgba(60,40,24,.18)';
        g.fillRect(0, 250, 256, 6);
      },
      1 / 8,
      1 / 8
    )
  });
  m.wall.muralDk = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#17141c';
        g.fillRect(0, 0, 256, 256);
        speckle(g, 256, 256, 260, 0.06);
      },
      1 / 8,
      1 / 8
    )
  });
  m.aqueduct = new L({
    side: THREE.DoubleSide,
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#a65c40';
        g.fillRect(0, 0, 128, 128);
        speckle(g, 128, 128, 500, 0.12);
        g.fillStyle = 'rgba(232,214,186,.55)';
        for (let y = 0, r = 0; y < 128; y += 8, r++) {
          g.fillRect(0, y, 128, 1.5);
          for (let x = (r % 2) * 12; x < 128; x += 24) g.fillRect(x, y, 1.5, 8);
        }
        g.fillStyle = 'rgba(226,214,186,.9)';
        g.fillRect(0, 0, 128, 3);
      },
      1 / 3,
      1 / 3
    )
  });
  m.tramBody = new L({ color: lin(0xe9dcc0) });
  m.cyanB = new THREE.MeshBasicMaterial({ color: 0xffdc9a }); // warm white-gold (the name is historic)
  m.violetB = new THREE.MeshBasicMaterial({ color: 0xd0200f }); // deep red
  m.amberB = new THREE.MeshBasicMaterial({ color: 0xffb04a });
  m.redB = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  m.envelope = new L({ color: lin(0xd9cdb0) });
  m.envelopeB = new L({ color: lin(0x6a4a2e) });
  m.railM = new L({ color: lin(0x3a3633) });
  m.wireM = new THREE.LineBasicMaterial({ color: 0x1c1a18 });
  m.mBody = new L({ color: lin(0x2b2420) });
  m.mStripe = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
  m.mDark = new L({
    color: lin(0x111418),
    emissive: 0xffd9a8,
    emissiveIntensity: 0
  });
  m.mDark.userData.lit = 0.7;
  m.mRoof = new L({ color: lin(0x8a6a3a) });
