  // makeMaterials, part 2 of 9: Rome's arcaded shopfronts and sunset neon, travertine paving, foundation walls. The parts are pieces of one function, joined in src/js/ORDER.
  /* Rome: arcaded shopfronts with neon, bronze doors, travertine and bronze trim, glowing tubes */
  const arcR = (neon, old) =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#ddcfb0';
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = 'rgba(0,0,0,.07)';
        for (let y = 22; y < 256; y += 22) g.fillRect(0, y, 256, 2);
        g.fillStyle = '#efe5cf';
        g.fillRect(0, 0, 20, 256);
        g.fillRect(236, 0, 20, 256);
        g.fillRect(0, 0, 256, 14);
        g.beginPath();
        g.moveTo(34, 256);
        g.lineTo(34, 118);
        g.arc(128, 118, 94, Math.PI, 0);
        g.lineTo(222, 256);
        g.closePath();
        g.fill();
        const gr = g.createLinearGradient(0, 30, 0, 256);
        gr.addColorStop(0, '#ffd892');
        gr.addColorStop(0.55, '#c98a4a');
        gr.addColorStop(1, '#4d3220');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(46, 256);
        g.lineTo(46, 118);
        g.arc(128, 118, 82, Math.PI, 0);
        g.lineTo(210, 256);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(40,24,14,.55)';
        for (let y = 150; y < 240; y += 30) g.fillRect(58, y, 140, 5);
        g.fillRect(126, 40, 4, 216);
        if (neon) {
          g.strokeStyle = neon;
          g.lineWidth = 7;
          g.beginPath();
          g.arc(128, 118, 74, Math.PI * 1.04, -0.04 * Math.PI);
          g.stroke();
          g.fillStyle = neon;
          g.fillRect(86, 112, 84, 10);
        } else {
          g.fillStyle = '#ffe3a0';
          g.beginPath();
          g.arc(128, 70, 9, 0, 7);
          g.fill();
        }
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(0, 244, 256, 12);
        if (old) {
          const R = (a, b) => hash2(a * 3.7 + old * 11, b * 5.3 + old);
          // the stone: blotches, chipped joints, streaks off the arch and the cornice
          for (let k = 0; k < 40; k++) {
            const x = R(k, 2) * 256,
              y = R(k, 3) * 256,
              r = 8 + R(k, 4) * 26,
              gr = g.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, `rgba(45,35,25,${0.08 + 0.12 * R(k, 1)})`);
            gr.addColorStop(1, 'rgba(45,35,25,0)');
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, 2 * r, 2 * r);
          }
          for (const [x0, x1] of [
            [0, 34],
            [222, 256]
          ])
            for (let y = 22; y < 256; y += 22) {
              g.fillStyle = 'rgba(60,45,30,0.35)';
              g.fillRect(x0 + R(x0, y) * (x1 - x0 - 6), y - 1, 4 + R(y, x0) * 5, 4);
            }
          for (const [x, y0, l] of [
            [128, 24, 30],
            [16, 14, 120],
            [240, 14, 140],
            [40, 120, 90],
            [216, 120, 90]
          ])
            for (let k = 0; k < 3; k++) {
              const xx = x + (R(x, k) - 0.5) * 14,
                gr = g.createLinearGradient(0, y0, 0, y0 + l * (0.6 + 0.4 * R(k, x)));
              gr.addColorStop(0, 'rgba(35,28,20,0.32)');
              gr.addColorStop(1, 'rgba(35,28,20,0)');
              g.fillStyle = gr;
              g.fillRect(xx - 2, y0, 3 + R(k, y0) * 4, l);
            }
          // rising damp and moss at the foot of the piers
          const gd = g.createLinearGradient(0, 256, 0, 170);
          gd.addColorStop(0, 'rgba(45,50,30,0.6)');
          gd.addColorStop(0.5, 'rgba(60,60,38,0.25)');
          gd.addColorStop(1, 'rgba(60,60,38,0)');
          g.fillStyle = gd;
          g.fillRect(0, 170, 46, 86);
          g.fillRect(210, 170, 46, 86);
          for (let k = 0; k < 50; k++) {
            const x = R(k, 7) < 0.5 ? R(k, 8) * 44 : 212 + R(k, 8) * 44;
            g.fillStyle = `rgba(${80 + R(k, 9) * 30},${100 + R(k, 10) * 30},50,${0.25 + 0.35 * R(k, 11)})`;
            g.beginPath();
            g.arc(x, 256 - Math.pow(R(k, 12), 2) * 70, 1.5 + R(k, 13) * 4, 0, 7);
            g.fill();
          }
        }
      },
      1 / 3.6,
      1 / 4.8
    );
  const arcGlow = neon =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 256, 256);
        // the shop behind the arch glows; its head (the infill over the opening) only faintly: at full glow the whole
        // arch shone like a lamp (stair walk, 18 Dec 2026)
        const gr = g.createLinearGradient(0, 30, 0, 256);
        gr.addColorStop(0, '#6a4626');
        gr.addColorStop(0.42, '#8a5a30');
        gr.addColorStop(0.5, '#d89a58');
        gr.addColorStop(1, '#8a4622');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(46, 256);
        g.lineTo(46, 118);
        g.arc(128, 118, 82, Math.PI, 0);
        g.lineTo(210, 256);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(0,0,0,.6)';
        for (let y = 150; y < 240; y += 30) g.fillRect(58, y, 140, 5);
        if (neon) {
          g.strokeStyle = neon;
          g.lineWidth = 9;
          g.beginPath();
          g.arc(128, 118, 74, Math.PI * 1.04, -0.04 * Math.PI);
          g.stroke();
          g.fillStyle = neon;
          g.fillRect(86, 112, 84, 10);
        } else {
          g.fillStyle = '#fff0c0';
          g.beginPath();
          g.arc(128, 70, 14, 0, 7);
          g.fill();
        }
      },
      1 / 3.6,
      1 / 4.8
    );
  m.wall.arcR1 = glowing(arcR('#ff3a1e'), arcGlow('#ff3a1e'), 0.9);
  m.wall.arcR2 = glowing(arcR('#ff7a1a'), arcGlow('#ff7a1a'), 0.9);
  m.wall.arcR3 = glowing(arcR(null), arcGlow(null), 0.85);
  m.wall.arcR1O = glowing(arcR('#ff3a1e', 1), arcGlow('#ff3a1e'), 0.9);
  m.wall.arcR2O = glowing(arcR('#ff7a1a', 2), arcGlow('#ff7a1a'), 0.9);
  m.wall.arcR3O = glowing(arcR(null, 3), arcGlow(null), 0.85);
  m.bay.arcR1 = m.bay.arcR2 = m.bay.arcR3 = m.bay.arcR1O = m.bay.arcR2O = m.bay.arcR3O = 3.6;
  facadesR2(m); // round 2 facades, ground floors and their glow (facades-r2.js)
  villaMats(m); // the villa quarter's finishes, fresco, lit glass and verdigris (villa-mats.js)
  neglectGroundMats(m); // shut and walled-up ground floors for neglect (neglect-mats.js)
  hillMats(m); // the small buildings and pipes along the hill stairs: one painted sheet (hill-mats.js)
  worksMats(m); // the Works shade's brick, vaults, glass, fan windows, hall numbers, fire, automata (works-mats.js)
  guildMats(m); // the Temple quarter guilds: marks, banners, vows, the guards' bronze (guild-mats.js)
  m.wall.arcDoor = glowing(
    canvasTex(64, 128, g => {
      g.fillStyle = '#e4d7bb';
      g.fillRect(0, 0, 64, 128);
      g.fillStyle = '#f2e9d6';
      g.beginPath();
      g.moveTo(2, 128);
      g.lineTo(2, 34);
      g.arc(32, 34, 30, Math.PI, 0);
      g.lineTo(62, 128);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffd38a';
      g.beginPath();
      g.moveTo(8, 46);
      g.arc(32, 36, 24, Math.PI, 0);
      g.lineTo(56, 46);
      g.closePath();
      g.fill();
      g.fillStyle = '#5a3c22';
      g.fillRect(8, 46, 48, 82);
      g.fillStyle = 'rgba(0,0,0,.3)';
      g.fillRect(31, 46, 2, 82);
      for (let y = 56; y < 124; y += 16) {
        g.fillRect(12, y, 16, 10);
        g.fillRect(36, y, 16, 10);
      }
      g.fillStyle = '#d9b25a';
      g.fillRect(26, 86, 3, 6);
      g.fillRect(35, 86, 3, 6);
    }),
    canvasTex(64, 128, g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 64, 128);
      g.fillStyle = '#ffcf80';
      g.beginPath();
      g.moveTo(8, 46);
      g.arc(32, 36, 24, Math.PI, 0);
      g.lineTo(56, 46);
      g.closePath();
      g.fill();
    }),
    1
  );
  // the neon is the colours of an Italian sunset: red, orange, amber; neonC (once cyan) is a warm white-gold,
  // neonV (once violet) a deep red, neonK (once pink) apricot
  for (const [k, c] of [
    ['neonP', 0xff3a1e],
    ['neonT', 0xff7a1a],
    ['neonG', 0xffb43c],
    ['neonC', 0xffdc9a],
    ['neonV', 0xd0200f],
    ['neonK', 0xffa060]
  ]) {
    m.wall[k] = new THREE.MeshBasicMaterial({ color: c });
    m.wall[k].userData.neon = new THREE.Color(c);
  }
  /* the pools of coloured light that a neon shop board throws on the pavement (30-rome-lot.js): a soft-edged patch,
     added to what lies under it, brightest by the wall; dark by day (userData.spill: its strength at full night) */
  const spillTex = canvasTex(128, 128, g => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.globalCompositeOperation = 'destination-in';
    const gx = g.createLinearGradient(0, 0, 128, 0);
    gx.addColorStop(0, 'rgba(0,0,0,0)');
    gx.addColorStop(0.25, 'rgba(0,0,0,1)');
    gx.addColorStop(0.75, 'rgba(0,0,0,1)');
    gx.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gx;
    g.fillRect(0, 0, 128, 128);
  });
  for (const [k, c] of [
    ['spillM', 0xff3cc8],
    ['spillC', 0x34e8ff],
    ['spillG', 0x8cff3c]
  ]) {
    m.roof[k] = new THREE.MeshBasicMaterial({
      color: c,
      map: spillTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    m.roof[k].userData.spill = 0.5;
  }
  /* the lit bridges and viaducts at night (walkthrough of 19 Dec 2026, idea 3): a cyan tube along the metro viaducts'
     decks, and warm uplights washing up the piers from their feet (a glow brightest at the foot, dark by day) */
  m.wall.neonCy = new THREE.MeshBasicMaterial({ color: 0x34e8ff, side: THREE.DoubleSide });
  m.wall.neonCy.userData.neon = new THREE.Color(0x34e8ff);
  const upTex = canvasTex(64, 128, g => {
    const gr = g.createLinearGradient(0, 128, 0, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.3, 'rgba(255,255,255,0.4)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 128);
    g.globalCompositeOperation = 'destination-in';
    const gx = g.createLinearGradient(0, 0, 64, 0);
    gx.addColorStop(0, 'rgba(0,0,0,0.2)');
    gx.addColorStop(0.5, 'rgba(0,0,0,1)');
    gx.addColorStop(1, 'rgba(0,0,0,0.2)');
    g.fillStyle = gx;
    g.fillRect(0, 0, 64, 128);
  });
  m.wall.upAmber = new THREE.MeshBasicMaterial({
    color: 0xffb060,
    map: upTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  m.wall.upAmber.userData.spill = 0.55;
  // the power beams from the imperial buildings (99-hand-landmarks.js): red, brightest along the middle, fading upward
  m.wall.laserR = new THREE.MeshBasicMaterial({
    color: 0xff2414,
    map: canvasTex(64, 256, g => {
      const gx = g.createLinearGradient(0, 0, 64, 0);
      gx.addColorStop(0, 'rgba(255,255,255,0)');
      gx.addColorStop(0.42, 'rgba(255,255,255,0.35)');
      gx.addColorStop(0.5, 'rgba(255,255,255,1)');
      gx.addColorStop(0.58, 'rgba(255,255,255,0.35)');
      gx.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gx;
      g.fillRect(0, 0, 64, 256);
      g.globalCompositeOperation = 'destination-in';
      const gy = g.createLinearGradient(0, 256, 0, 0);
      gy.addColorStop(0, 'rgba(0,0,0,1)');
      gy.addColorStop(0.6, 'rgba(0,0,0,0.7)');
      gy.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gy;
      g.fillRect(0, 0, 64, 256);
    }),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false
  });
  m.wall.laserR.map.wrapS = m.wall.laserR.map.wrapT = THREE.ClampToEdgeWrapping;
  m.wall.laserR.userData.spill = 1;
  for (const [k, c] of [
    ['marble', 0xebe4d4],
    ['bronzeP', 0x7a5a36],
    ['brickP', 0x9c5236],
    ['tileC', 0xb0553a]
  ])
    m.wall[k] = new L({ color: lin(c) });
  for (const [k, c] of [
    ['garden', 0x6a9a4c],
    ['bronzeR', 0x7d5a32]
  ])
    m.roof[k] = new L({ color: lin(c) });
  /* travertine paving and flat roofs: slabs 1.5 m square in courses that break joint, each a shade of its own, 6 m to a
     tile. Level pieces are laid in the map's metres when the buckets are made into meshes (99-hand-landmarks.js). The
     joints keep clear of the tile's corner, so a sloping piece without texture coordinates stays one plain colour. */
  m.roof.travRoof = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#d9cdb3';
        g.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 4; r++)
          for (let c = -1; c < 4; c++) {
            const x = c * 64 + (r % 2 ? 32 : 0) + 16,
              y = r * 64 + 16,
              h = hash2(c * 3.1 + 7, r * 5.3 + 2);
            for (const dx of [0, 256])
              for (const dy of [0, -256]) {
                g.fillStyle =
                  h < 0.5
                    ? 'rgba(255,250,235,' + (0.1 * h).toFixed(3) + ')'
                    : 'rgba(90,70,45,' + (0.09 * (h - 0.5)).toFixed(3) + ')';
                g.fillRect(x + dx, y + dy, 64, 64);
                g.fillStyle = 'rgba(96,80,58,.34)';
                g.fillRect(x + dx, y + dy, 64, 1.2);
                g.fillRect(x + dx, y + dy, 1.2, 64);
              }
          }
        speckle(g, 256, 256, 1400, 0.07);
      },
      1 / 6,
      1 / 6
    )
  });
  /* the foundation wall under a level building on a slope: rusticated blocks 1.2 m long in courses 0.6 m high, drafted
     joints, a shade darker than the walls above. Courses hang from the floor line (the wall's yRef). */
  m.wall.plinth = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#b3a892';
        g.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 4; r++)
          for (let c = -1; c < 4; c++) {
            const x = c * 64 + (r % 2 ? 32 : 0),
              y = r * 64,
              h = hash2(c * 2.7 + 3, r * 4.1 + 9);
            for (const dx of [0, 256]) {
              g.fillStyle =
                h < 0.5
                  ? 'rgba(255,248,230,' + (0.12 * h).toFixed(3) + ')'
                  : 'rgba(60,48,34,' + (0.14 * (h - 0.5)).toFixed(3) + ')';
              g.fillRect(x + dx + 4, y + 4, 56, 56);
              g.fillStyle = 'rgba(52,44,34,.5)'; // the drafted joint: shadow under and left of each block
              g.fillRect(x + dx, y, 64, 3);
              g.fillRect(x + dx, y, 3, 64);
              g.fillStyle = 'rgba(255,250,236,.22)'; // light on the upper edge of its face
              g.fillRect(x + dx + 4, y + 59, 56, 2);
            }
          }
        speckle(g, 256, 256, 1800, 0.1);
      },
      1 / 4.8,
      1 / 2.4
    )
  });
  m.wall.porphyry = new L({ color: lin(0x7a2422) });
  m.wall.loggiaDark = new L({ color: lin(0x2a2320) });
  m.wall.bandR = new L({
    color: lin(0x8a5f30),
    emissive: 0xff8a3a,
    emissiveIntensity: 0
  });
  m.wall.bandR.userData.lit = 0.55;
  m.wall.goldR = new L({
    color: lin(0xd2a242),
    emissive: 0xffb43c,
    emissiveIntensity: 0
  });
  m.wall.goldR.userData.lit = 0.35;
  m.roof.loggiaDark = new L({ color: lin(0x2a2320) });
