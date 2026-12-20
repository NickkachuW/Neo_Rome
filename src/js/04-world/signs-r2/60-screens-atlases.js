  // R2SIGNS, part 6 of 7: the animated screens' frames, the atlases and the materials. The parts are pieces of one function, joined in src/js/ORDER.
  /* ---------- animated screens: the frames of anim.js painted once into an atlas (no per-frame redraws) ---------- */
  const HEAD = [
    ['AQVAEDVCTVS · NOVVS', 'APERITVR · KAL · OCT'],
    ['LVDI · CIRCENSES · CRAS', 'XXIV · MISSVS · IN · CIRCO'],
    ['FRVMENTVM · ADVENIT', 'NAVES · OSTIAE · XII']
  ];
  const TICK =
    'LVDI · CIRCENSES · CRAS   ·   PRETIVM · FRVMENTI · IV · AS   ·   CAELVM · SERENVM   ·   VIA · APPIA · CLAVSA   ·   ';
  // X3 with headline hi and the blinking dot of the hour on or off; the ticker band is left blank (its own strip scrolls over it)
  function newsFrame(g, hi, dot) {
    g.fillStyle = '#2a2624';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#100c0a';
    g.fillRect(12, 12, 488, 232);
    const bg = g.createLinearGradient(0, 12, 0, 244);
    bg.addColorStop(0, '#2a0e08');
    bg.addColorStop(1, '#120604');
    g.fillStyle = bg;
    g.fillRect(16, 16, 480, 224);
    g.fillStyle = '#ff5a1e';
    g.fillRect(16, 16, 480, 38);
    text(g, 'NVNTIA · VRBIS', 140, 36, 22, '#1a0a06', 'Georgia, serif');
    text(g, 'HORA · XI' + (dot ? ' ·' : '  '), 440, 36, 18, '#1a0a06', 'Georgia, serif');
    g.fillStyle = '#ffb43c';
    g.beginPath();
    g.moveTo(60, 74);
    g.lineTo(86, 74);
    g.lineTo(70, 110);
    g.lineTo(88, 110);
    g.lineTo(50, 174);
    g.lineTo(62, 126);
    g.lineTo(44, 126);
    g.closePath();
    g.fill();
    text(g, HEAD[hi][0], 290, 86, 24, '#ffd8a0', 'Georgia, serif', 'center', 360);
    text(g, HEAD[hi][1], 290, 116, 18, '#ff9a5a', 'Georgia, serif', 'center', 360);
    const rr = rng(hi + 7);
    g.fillStyle = '#ff7a1a';
    for (let k = 0; k < 4; k++) g.fillRect(120, 140 + k * 14, 340 * (0.6 + rr() * 0.4), 5);
    g.fillStyle = '#ff5a1e';
    g.fillRect(16, 206, 480, 28);
    for (let y = 16; y < 240; y += 3) {
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(16, y, 480, 1);
    }
    const gl = g.createLinearGradient(16, 16, 300, 240);
    gl.addColorStop(0, 'rgba(255,255,255,0.10)');
    gl.addColorStop(0.4, 'rgba(255,255,255,0)');
    g.fillStyle = gl;
    g.fillRect(16, 16, 480, 224);
    for (const [x, y] of [
      [6, 6],
      [500, 6],
      [6, 244],
      [500, 244]
    ]) {
      g.fillStyle = '#6a6460';
      g.beginPath();
      g.arc(x + 3, y + 3, 3, 0, 7);
      g.fill();
    }
  }
  const SLIDES = [
    ['GARVM', 'AETERNVM', 'II · AS', '#9a4a26', '#3a0e1a'],
    ['VINVM', 'FALERNVM', 'IV · AS', '#5a2a5a', '#1e0a1e'],
    ['OLEVM', 'SABINVM', 'III · AS', '#b8902e', '#2a1a06']
  ];
  // X4 as slide si, the price on or off (the turning rays and the bobbing jar of anim.js stay still: no per-frame redraws)
  function adFrame(g, si, blink) {
    g.fillStyle = '#2a2624';
    g.fillRect(0, 0, 512, 256);
    const [w1, w2, pr, jar, top] = SLIDES[si];
    const bg = g.createLinearGradient(0, 16, 0, 240);
    bg.addColorStop(0, top);
    bg.addColorStop(0.55, '#c8401e');
    bg.addColorStop(1, '#f6b04a');
    g.fillStyle = bg;
    g.fillRect(14, 14, 484, 228);
    g.save();
    g.beginPath();
    g.rect(14, 14, 484, 228);
    g.clip();
    g.translate(140, 150);
    for (let k = 0; k < 18; k++) {
      g.rotate(Math.PI / 9);
      g.fillStyle = k % 2 ? 'rgba(255,230,170,0.16)' : 'rgba(0,0,0,0)';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-20, -300);
      g.lineTo(20, -300);
      g.fill();
    }
    g.restore();
    g.save();
    g.translate(140, 140);
    g.scale(0.9, 0.9);
    body(
      g,
      () => {
        g.beginPath();
        g.moveTo(-10, -100);
        g.lineTo(10, -100);
        g.lineTo(12, -80);
        g.bezierCurveTo(60, -60, 60, 40, 14, 80);
        g.lineTo(0, 108);
        g.lineTo(-14, 80);
        g.bezierCurveTo(-60, 40, -60, -60, -12, -80);
        g.closePath();
      },
      jar,
      rng(3)
    );
    g.strokeStyle = jar;
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(-11, -88);
    g.quadraticCurveTo(-44, -86, -36, -46);
    g.moveTo(11, -88);
    g.quadraticCurveTo(44, -86, 36, -46);
    g.stroke();
    g.fillStyle = '#e8c050';
    g.fillRect(-36, -10, 72, 18);
    text(g, w1, 0, -1, 13, '#3a1a0a', 'Georgia, serif');
    g.fillStyle = 'rgba(255,240,210,0.4)';
    g.beginPath();
    g.ellipse(-22, -20, 6, 40, 0.1, 0, 7);
    g.fill();
    g.restore();
    text(g, w1, 360, 84, 56, '#fff0d0', 'Georgia, serif');
    text(g, w2, 360, 128, 30, '#ffd8a0', 'Georgia, serif');
    g.fillStyle = '#1a0a06';
    g.beginPath();
    g.roundRect(300, 160, 120, 44, 8);
    g.fill();
    if (blink) text(g, pr, 360, 182, 24, '#ffb43c', 'Georgia, serif');
    for (let y = 14; y < 242; y += 3) {
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(14, y, 484, 1);
    }
    for (let k = 0; k < 3; k++) {
      g.fillStyle = k === si ? '#ffb43c' : 'rgba(255,255,255,0.3)';
      g.beginPath();
      g.arc(240 + k * 16, 228, 4, 0, 7);
      g.fill();
    }
  }

  /* ---------- atlases ---------- */
  const canvas = (w, h, paint) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'));
    return c;
  };
  const tex = c => {
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = W3.renderer.capabilities.getMaxAnisotropy();
    return t;
  };
  // a lit material as glow2() in materials/40-decals-stone-water.js makes them: emissive at night by userData.lit, alphaTest for cut-out signs
  const mat = (map, emis, k, transp) => {
    const mt = new THREE.MeshLambertMaterial({
      map,
      emissiveMap: emis,
      emissive: 0xffffff,
      emissiveIntensity: 0,
      alphaTest: transp ? 0.4 : 0
    });
    mt.userData.lit = k;
    return mt;
  };
  // cells of each atlas: columns, rows, cell size in px
  const GRID = {
    trades: [3, 6, 512, 256],
    blades: [9, 2, 128, 512],
    bannerR2: [2, 1, 128, 384],
    vsR2: [2, 1, 96, 512],
    fascN: [3, 12, 512, 96]
  };
  // the UV rectangle [u0, v0, u1, v1] of design i in an atlas (row 0 at the top of the canvas)
  const cell = (key, i) => {
    const [nc, nr] = GRID[key],
      c = i % nc,
      r = (i / nc) | 0;
    return [c / nc, 1 - (r + 1) / nr, (c + 1) / nc, 1 - r / nr];
  };
  // paint every design into its cell of a canvas of scale s (1, or 0.5 for a softer emissive map)
  const atlas = (key, n, s, paint) => {
    const [nc, nr, w, h] = GRID[key];
    return canvas(nc * w * s, nr * h * s, g => {
      for (let i = 0; i < n; i++) {
        g.save();
        g.scale(s, s);
        g.translate((i % nc) * w, ((i / nc) | 0) * h);
        g.beginPath();
        g.rect(0, 0, w, h);
        g.clip();
        paint(g, i, w, h);
        g.restore();
      }
    });
  };
  const NEON3 = ['#ff3a1e', '#ff7a1a', '#ffb43c'];
  /* the cold tubes of the night layer (walkthrough of 19 Dec 2026, idea 1, Nicolas's choice): magenta, cyan and acid
     green, a minority beside the warm ones, so night still reads Roman */
  const COLD3 = ['#ff3cc8', '#34e8ff', '#8cff3c'];
  // lit: how many letters glow (the moving neon of 55-moving-neon.js lights them one by one); all by default
  const bladeNeon = (g, i, name, lit = 99) => {
    const neon = i % 3 === 2 ? COLD3[((i / 3) | 0) % 3] : NEON3[i % 3],
      word = name.replace(' ', ''),
      n = Math.min(word.length, 12),
      step = 330 / n;
    g.save();
    g.font = `bold ${Math.min(40, step * 0.95)}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let k = 0; k < Math.min(n, lit); k++) {
      const y = 172 + step * (k + 0.5);
      g.shadowColor = neon;
      g.shadowBlur = 12;
      g.strokeStyle = neon;
      g.lineWidth = 3;
      g.strokeText(word[k], 64, y);
      g.shadowBlur = 0;
      g.strokeStyle = '#fff0dc';
      g.lineWidth = 1;
      g.strokeText(word[k], 64, y);
    }
    g.restore();
  };

  const FASC_WORDS = [
    'TABERNA',
    'CAVPONA',
    'THERMOPOLIVM',
    'TONSTRINA',
    'POPINA',
    'PISTRINVM',
    'VINARIA',
    'OFFICINA',
    'LIBRARIA',
    'MEDICVS',
    'GARVM · XII',
    'NOCTE · DIEQVE'
  ];
  // one neon board: i % 3 the colour, i / 3 the word; glow: the emissive map (black board, the tubes alone)
  // frac (0..1): the share of the word lit, from the left (the moving neon); all by default
  const fascPaint = (g, i, w, h, glow, frac = 1) => {
    const col = COLD3[i % 3],
      word = FASC_WORDS[(i / 3) | 0];
    g.fillStyle = glow ? '#000' : '#141018';
    g.fillRect(0, 0, w, h);
    if (!glow) {
      g.strokeStyle = '#3a3440';
      g.lineWidth = 4;
      g.strokeRect(4, 4, w - 8, h - 8);
    }
    g.save();
    const size = Math.min(62, (w - 40) / (word.length * 0.72));
    g.font = `bold ${size}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const tw = g.measureText(word).width,
      sx = Math.min(1, (w - 36) / tw);
    g.translate(w / 2, h / 2 + 2);
    g.scale(sx, 1);
    if (frac < 1) {
      g.beginPath();
      g.rect(-tw / 2 - 20, -h, (tw + 40) * frac, 2 * h);
      g.clip();
    }
    g.lineJoin = 'round';
    for (const [lw, a] of glow
      ? [
          [16, 0.16],
          [8, 0.35],
          [3.5, 1]
        ]
      : [[3.5, 0.75]]) {
      g.globalAlpha = a;
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.strokeText(word, 0, 0);
    }
    g.globalAlpha = 1;
    g.strokeStyle = glow ? '#ffffff' : shade(col, 0.5);
    g.lineWidth = 1.2;
    g.strokeText(word, 0, 0);
    g.restore();
  };
  // the glow of X5 THERMAE (i 0) or X6 CAVPONA (i 1): lit letters, and ph (0..5) the frame of the moving neon:
  // THERMAE's steam tubes rise, CAVPONA's arrow comes on with the last letters
  const vsGlow = (g, i, lit = 99, ph = 5) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 96, 512);
    if (!i) {
      neonLine(
        g,
        [
          [30, 92],
          [66, 92]
        ],
        '#ffb43c',
        2
      );
      for (let k = 0; k < 3; k++) {
        const s = (ph + k) % 2 ? -1 : 1,
          dy = ph < 5 ? ((ph + k) % 3) * 4 : 0;
        neonLine(
          g,
          [
            [34 + k * 14, 86 - dy],
            [34 + k * 14 - 4 * s, 70 - dy],
            [34 + k * 14 + 4 * s, 56 - dy],
            [34 + k * 14, 40 - dy]
          ],
          '#ffb43c',
          2
        );
      }
      'THERMAE'
        .split('')
        .forEach((ch, k) => k < lit && tubeLetter(g, ch, 48, 140 + k * 50, 40, k % 2 ? '#ff7a1a' : '#ff3a1e'));
    } else {
      neonLine(
        g,
        [
          [30, 40],
          [66, 40],
          [60, 76],
          [36, 76],
          [30, 40]
        ],
        '#ff7a1a',
        2
      );
      neonLine(
        g,
        [
          [48, 76],
          [48, 92]
        ],
        '#ff7a1a',
        2
      );
      neonLine(
        g,
        [
          [36, 94],
          [60, 94]
        ],
        '#ff7a1a',
        2
      );
      'CAVPONA'.split('').forEach((ch, k) => k !== 4 && k < lit && tubeLetter(g, ch, 48, 140 + k * 48, 38, '#ffb43c'));
      if (lit >= 6)
        neonLine(
          g,
          [
            [24, 488],
            [72, 488],
            [60, 476],
            [72, 488],
            [60, 500]
          ],
          '#ff3a1e',
          2.5
        );
    }
  };
  // the glow of blade sign i: the medallion rim and the neon letters (lit of them)
  const bladeE = (g, i, lit) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 128, 512);
    g.strokeStyle = '#d8a450';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(64, 108, 40, 0, 7);
    g.stroke();
    bladeNeon(g, i, TR18[i][0], lit);
  };
  function make(m) {
    // T1-T18: trade frescoes, one atlas; at night the icon vignette glows softly, the LVPANAR lamp strongly
    const fr = atlas('trades', 18, 1, (g, i) => TRADEF['T' + (i + 1)].draw(g, rng(1000 + i * 17)));
    const frE = atlas('trades', 18, 0.5, (g, i) => {
      g.drawImage(fr, (i % 3) * 512, ((i / 3) | 0) * 256, 512, 256, 0, 0, 512, 256);
      g.fillStyle = 'rgba(0,0,0,0.93)';
      g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#000';
      g.fillRect(36, 36, 184, 184);
      g.globalAlpha = TR18[i][0] === 'LVPANAR' ? 0.22 : 0.4;
      g.drawImage(fr, (i % 3) * 512 + 36, ((i / 3) | 0) * 256 + 36, 184, 184, 36, 36, 184, 184);
      g.globalAlpha = 1;
      if (TR18[i][0] === 'LVPANAR') {
        const x = 36 + 100 * 0.92,
          y = 36 + 92 * 0.92,
          gl = g.createRadialGradient(x, y, 2, x, y, 58);
        gl.addColorStop(0, 'rgba(255,120,80,1)');
        gl.addColorStop(0.3, 'rgba(255,70,40,0.75)');
        gl.addColorStop(1, 'rgba(255,50,20,0)');
        g.fillStyle = gl;
        g.fillRect(x - 60, y - 60, 120, 120);
        ball(g, x, y, 17, '#ff5a2e');
      }
    });
    m.wall.trades = mat(tex(fr), tex(frE), 1);
    // K1-K18: blade signs, one atlas; the neon letters and the medallion rim glow, the iron bracket stays dark
    const bl = atlas('blades', 18, 1, (g, i) => BLADE['K' + (i + 1)].draw(g, rng(2000 + i * 13)));
    const blE = atlas('blades', 18, 1, (g, i) => bladeE(g, i));
    m.wall.blades = mat(tex(bl), tex(blE), 1.3, true);
    // X1 legion vexillum and X2 festival banner: backlit cloth, the gold lettering brighter
    const bn = atlas('bannerR2', 2, 1, (g, i) => SIGNS['X' + (i + 1)].draw(g, rng(3001 + i)));
    const bnE = atlas('bannerR2', 2, 1, (g, i) => {
      g.drawImage(bn, i * 128, 0, 128, 384, 0, 0, 128, 384);
      g.fillStyle = i ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.8)';
      g.fillRect(0, 0, 128, 384);
      if (!i) {
        text(g, 'LEGIO', 64, 214, 22, '#ffcf70', 'Georgia, serif');
        text(g, 'X', 64, 252, 40, '#ffcf70', 'Georgia, serif');
        text(g, 'FRETENSIS', 64, 292, 13, '#ffcf70', 'Georgia, serif', 'center', 84);
      } else text(g, 'R', 64, 110, 28, '#ff5a3a', 'Georgia, serif');
    });
    m.wall.bannerR2 = mat(tex(bn), tex(bnE), 0.3, true);
    // X5 THERMAE and X6 CAVPONA: the dark box stays dark, the tubes glow (the dead O of CAVPONA too stays dark)
    const vs = atlas('vsR2', 2, 1, (g, i) => SIGNS['X' + (i + 5)].draw(g, rng(3005 + i)));
    const vsE = atlas('vsR2', 2, 1, (g, i) => vsGlow(g, i));
    m.wall.vsR2 = mat(tex(vs), tex(vsE), 1.0, true);
    /* neon shop boards: a Latin trade word bent in glass tube on a black board, in one of the cold colours (column
       = colour, row = word). By day the tubes show pale on the board; at night only they glow. 30-rome-lot.js hangs them
       under the ground floor's cornice. */
    const fn = atlas('fascN', FASC_WORDS.length * 3, 1, (g, i, w, h) => fascPaint(g, i, w, h, false));
    const fnE = atlas('fascN', FASC_WORDS.length * 3, 1, (g, i, w, h) => fascPaint(g, i, w, h, true));
    m.wall.fascN = mat(tex(fn), tex(fnE), 1.4);
    // X3 news and X4 garum screens: 2 x 3 frames each, picked by texture offset; the screen is its own light
    const frames = paint => {
      const t = tex(
        canvas(1024, 768, g => {
          for (let r = 0; r < 3; r++)
            for (let c = 0; c < 2; c++) {
              g.save();
              g.translate(c * 512, r * 256);
              paint(g, r, c);
              g.restore();
            }
        })
      );
      t.repeat.set(0.5, 1 / 3);
      return t;
    };
    const news = frames((g, r, c) => newsFrame(g, r, c)),
      ad = frames((g, r, c) => adFrame(g, r, c));
    m.wall.scr3 = mat(news, news, 0.9);
    m.wall.scr4 = mat(ad, ad, 0.9);
    // the news ticker: one loop of the text on a strip that wraps; its offset scrolls it (a loop in 6 s, as anim.js)
    let tw = 0;
    const tick = tex(
      canvas(2048, 64, g => {
        g.fillStyle = '#ff5a1e';
        g.fillRect(0, 0, 2048, 64);
        g.font = 'bold 28px Arial';
        g.textBaseline = 'middle';
        g.fillStyle = '#1a0a06';
        tw = g.measureText(TICK).width;
        g.save();
        g.scale(2048 / tw, 1);
        g.fillText(TICK, 0, 33);
        g.restore();
        for (let y = 0; y < 64; y += 6.86) {
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(0, y, 2048, 2);
        }
      })
    );
    tick.wrapS = THREE.RepeatWrapping;
    tick.repeat.set(480 / (tw / 2), 1);
    m.wall.scrTick = mat(tick, tick, 0.9);
    movingNeon(m);
    show(m.wall, 1, true);
  }

  /* ---------- screen animation, a mover stepped by the game's frame time (W3.movers) ----------
     Each screen kind shares one material, so all screens of a kind run in step; a kind runs only while the player is
     within 300 m of one of its screens (W3.scrPos, filled by screenDecal in 30-rome-lot.js) and holds still beyond.
     Steady (a fixed frame) while the test tools hide everything that moves, so their renders compare cleanly. */
  const fade = (ph, e) => (ph < e ? ph / e : ph > 1 - e ? (1 - ph) / e : 1);
  function show(w, t, still) {
    const nf = W3.night || 0;
    for (let k = 0; k < 5; k++) {
      const mt = w['scr' + k];
      if (!mt || (!still && !show.near[k])) continue;
      let fl = 1;
      if (k === 3) {
        const hi = Math.floor(t / 2) % 3;
        mt.map.offset.set((Math.floor(t) % 2) * 0.5, (2 - hi) / 3);
        if (!still) fl = (0.7 + 0.3 * fade((t % 2) / 2, 0.1)) * (Math.sin(t * 23) > 0.92 ? 0.85 : 1);
        if (w.scrTick) {
          w.scrTick.map.offset.x = (t / 6) % 1;
          w.scrTick.emissiveIntensity = w.scrTick.userData.lit * nf * fl;
        }
      } else if (k === 4) {
        const si = Math.floor(t / 2) % 3;
        mt.map.offset.set((t * 2) % 1 < 0.7 ? 0.5 : 0, (2 - si) / 3);
        if (!still) fl = 0.75 + 0.25 * fade((t % 2) / 2, 0.15);
      } else if (!still) {
        // the old screens: a gentle shimmer, now and then a short stutter
        fl = 1 - 0.06 * hash2(Math.floor(t * 9), k * 3.1);
        if (hash2(Math.floor(t * 0.7), k + 5) > 0.85 && hash2(Math.floor(t * 14), k) > 0.6) fl *= 0.7;
      }
      mt.emissiveIntensity = mt.userData.lit * nf * fl;
    }
  }
  show.near = [];
  function step(dt) {
    const w = W3.mats.wall;
    if (W3.moving && !W3.moving.visible) {
      neonStep(w, 0, true);
      return show(w, 1, true);
    }
    const t = (W3.scrT = (W3.scrT || 0) + dt),
      cp = W3.camera.position;
    show.near.fill(false);
    if (W3.scrPos)
      for (const [x, z, k] of W3.scrPos.values())
        if (!show.near[k] && Math.hypot(x - cp.x, z - cp.z) < 300) show.near[k] = true;
    show(w, t, false);
    neonStep(w, t, false);
  }
