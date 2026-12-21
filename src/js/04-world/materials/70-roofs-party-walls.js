  // makeMaterials, part 7 of 9: Roman rooftops, party walls, the glass marks on window walls. The parts are pieces of one function, joined in src/js/ORDER.
  /* Roman rooftops and terraces (07-buildings/36-roofs.js): curved clay tiles (coppi), cotto paving and bitumen, their UVs
     in metres; the props are vertex coloured (m.relief.planter); washing and aerials are cut out of one alpha atlas */
  m.roof.coppi = new L({
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#6e321e';
        g.fillRect(0, 0, 128, 128);
        const tones = ['#b9603a', '#a9532f', '#c4704a', '#9b4a2b', '#b4683f', '#a35c3a'];
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 4; c++) {
            const x = c * 32 + (r % 2) * 16,
              y = r * 32,
              t = tones[(hash2(r * 7 + c, 3) * tones.length) | 0];
            for (const xx of [x, x - 128]) {
              const gr = g.createLinearGradient(xx, 0, xx + 32, 0);
              gr.addColorStop(0, '#5e2a18');
              gr.addColorStop(0.2, t);
              gr.addColorStop(0.5, '#d98a60');
              gr.addColorStop(0.8, t);
              gr.addColorStop(1, '#5e2a18');
              g.fillStyle = gr;
              g.fillRect(xx + 1, y, 30, 33);
            }
            g.fillStyle = 'rgba(40,20,10,.35)';
            g.fillRect(0, y + 29, 128, 3);
          }
        for (let i = 0; i < 9; i++) {
          g.fillStyle = 'rgba(80,86,52,.28)'; // lichen
          g.fillRect(hash2(i, 5) * 120, hash2(5, i) * 120, 10 + 14 * hash2(i, 6), 6);
        }
      },
      1 / 2,
      1 / 2.4
    )
  });
  m.roof.cotto = new L({
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#c9b49a';
        g.fillRect(0, 0, 128, 128);
        const t = ['#b86a45', '#c47a52', '#ad6040', '#c98a62', '#b5724c'];
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            g.fillStyle = t[(hash2(i, j) * t.length) | 0];
            g.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
          }
      },
      1 / 2.4,
      1 / 2.4
    )
  });
  m.roof.bitumen = new L({
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#80838a';
        g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 16; i++) {
          g.fillStyle = hash2(i, 2) > 0.5 ? 'rgba(40,40,45,.16)' : 'rgba(255,255,255,.07)';
          g.fillRect(hash2(i, 5) * 128, hash2(7, i) * 128, 10 + 30 * hash2(i, 9), 6 + 18 * hash2(9, i));
        }
        g.fillStyle = 'rgba(30,30,35,.22)';
        for (let i = 0; i < 4; i++) g.fillRect(0, i * 32, 128, 1);
      },
      1 / 8,
      1 / 8
    )
  });
  // party walls above a lower neighbour: old plaster with brick showing and iron tie plates (20 m a tile), a lighter ghost
  m.wall.plasterP = new L({
    map: canvasTex(
      512,
      512,
      g => {
        g.fillStyle = '#c4a47c';
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 90; i++) {
          g.fillStyle = hash2(i, 1) > 0.5 ? 'rgba(140,100,64,.2)' : 'rgba(255,240,210,.14)';
          g.beginPath();
          g.ellipse(hash2(i, 2) * 512, hash2(3, i) * 512, 14 + 50 * hash2(i, 4), 8 + 30 * hash2(4, i), 0, 0, 7);
          g.fill();
        }
        for (let i = 0; i < 18; i++) {
          // brick showing where the plaster fell
          const x = hash2(i, 6) * 480,
            y = hash2(6, i) * 480;
          for (let j = 0; j < 5; j++)
            for (let b = 0; b < 3; b++) {
              g.fillStyle = '#a1553a'; // the bricks themselves: roman-brick.js
              g.fillRect(x + b * 11 + (j % 2) * 5, y + j * 5, 11, 5);
            }
        }
        for (let i = 0; i < 26; i++) {
          g.fillStyle = 'rgba(70,60,50,.08)'; // rain streaks
          g.fillRect(hash2(i, 8) * 512, 0, 3 + 6 * hash2(8, i), 512);
        }
        g.fillStyle = '#2e2a26'; // tie plates (capochiave) on the floor lines, an X each
        for (let y = 42; y < 512; y += 169)
          for (const x of [64, 448]) {
            g.save();
            g.translate(x, y);
            g.rotate(Math.PI / 4);
            g.fillRect(-12, -2, 24, 4);
            g.fillRect(-2, -12, 4, 24);
            g.restore();
          }
      },
      1 / 20,
      1 / 20
    )
  });
  m.wall.plasterG = new L({ color: lin(0xd8c39e) });
  m.roofProps = new L({ vertexColors: true }); // its own: three r128 will not share a material between instanced meshes with and without instance colours
  m.roofAlpha = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(256, 256, g => {
      g.clearRect(0, 0, 256, 256);
      // rows 0..127: a washing line between two posts, the clothes pegged on it
      g.fillStyle = '#55585c';
      g.fillRect(0, 8, 4, 120);
      g.fillRect(252, 8, 4, 120);
      g.fillRect(0, 12, 256, 2);
      const cl = ['#f2efe8', '#e9e2d0', '#c9a24a', '#b5482e', '#8fa7b8', '#f2efe8', '#d97a3a', '#e8d9c0', '#6f7f5a'];
      for (let x = 10; x < 236;) {
        const w = 14 + 22 * hash2(x, 1),
          h = 20 + 40 * hash2(x, 2);
        if (hash2(x, 3) > 0.15) {
          g.fillStyle = cl[(hash2(x, 4) * cl.length) | 0];
          g.fillRect(x, 13, w, h);
          g.fillStyle = 'rgba(0,0,0,.12)';
          g.fillRect(x, 13 + h - 3, w, 3);
        }
        x += w + 4 + 8 * hash2(x, 5);
      }
      // rows 128..255: a television aerial, mast and three crossbars with their elements
      g.fillStyle = '#3e4246';
      g.fillRect(126, 128, 4, 128);
      for (let k = 0; k < 3; k++) {
        const y = 140 + k * 22,
          L = 100 - k * 22;
        g.fillRect(128 - L / 2, y, L, 3);
        for (let j = -2; j <= 2; j++) g.fillRect(127 + (j * L) / 5, y - 7, 2, 17);
      }
    })
  });
  // window walls mark their glass for the reflections (glassMaskHook, postfx.js)
  for (const k in m.wall) {
    const mt = m.wall[k];
    if (
      mt &&
      (mt.isMeshLambertMaterial || mt.isMeshStandardMaterial) &&
      !/^arcR/.test(k) && // the dark of an arcade is a way in, not a pane
      mt.map &&
      mt.emissiveMap &&
      !mt.transparent &&
      mt.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    )
      if (mt.userData.glassOf) {
        mt.onBeforeCompile = glassMaskFor(mt.userData.glassOf[0], mt.userData.glassOf[1]);
        mt.customProgramCacheKey = () => 'glassOf:' + k;
      } else mt.onBeforeCompile = glassMaskHook;
  }
  // window walls light their windows by floor state: lived in, fraying, forgotten (04-world/neglect-light.js)
  for (const k in m.wall) {
    const mt = m.wall[k];
    if (mt && mt.isMeshLambertMaterial && mt.emissiveMap && m.fh[k] && !/^arcR/.test(k)) neglectHook(mt, m.fh[k]);
  }
  neglectDetailMats(m); // dead green and scaffolding for neglect (neglect-mats.js)
