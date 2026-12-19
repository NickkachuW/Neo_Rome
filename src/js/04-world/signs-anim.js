/* ---------- light mosaics and advertising columns (Nicolas, 19 Dec 2026: "some billboards, posters, mosaics animated and
   brightly lit, in a Roman cyberpunk way"; he chose items 1, 5 and 6 of the sketches in /mnt/project-files/animated-signs;
   item 2, the moving neon, is in signs-r2/65-moving-neon.js) ----------
   A light mosaic is a picture of glowing tesserae: a short looping scene drawn tessera by tessera (a mosaic is pixel art
   already), four frames painted once into one atlas and stepped like a flip book, a few a second, so it reads as tiles
   and not as video. Boards of the old screens become them (screenDecal, the walls of adverts at dead ends), and on some
   tall party walls a giant one hangs over a news ticker (partyDress). The advertising column (columna nuntiorum) at
   crossings carries a spiral band of lit tesserae that climbs slowly, as the frieze of Trajan's column winds.
   These glow by day as well (a screen), brighter at night. Nothing is redrawn while the game runs: the step only moves
   texture offsets. Steady (one fixed frame) while the test tools hide everything that moves. */
const SIGNANIM = (() => {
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
  /* ----- a tiny raster: scenes are drawn as pixels (one pixel, one tessera) ----- */
  const raster = (W, H, bg) => {
    const a = new Array(W * H).fill(bg);
    const set = (x, y, c) => {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && y >= 0 && x < W && y < H) a[y * W + x] = c;
    };
    const R = {
      W,
      H,
      a,
      set,
      rect: (x0, y0, x1, y1, c) => {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
      },
      line: (x0, y0, x1, y1, c, w = 1) => {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n,
            y = y0 + ((y1 - y0) * i) / n;
          set(x, y, c);
          if (w > 1) {
            set(x + 1, y, c);
            set(x, y + 1, c);
          }
        }
      },
      // a filled ellipse in the box x0..x1, y0..y1 (inclusive)
      disc: (x0, y0, x1, y1, c) => {
        const cx = (x0 + x1 + 1) / 2,
          cy = (y0 + y1 + 1) / 2,
          rx = (x1 - x0 + 1) / 2,
          ry = (y1 - y0 + 1) / 2;
        for (let y = Math.floor(y0); y <= y1; y++)
          for (let x = Math.floor(x0); x <= x1; x++)
            if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) set(x, y, c);
      },
      // a filled polygon, by rows through the pixel centres
      poly: (pts, c) => {
        const ys = pts.map(p => p[1]);
        for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
          const yc = y + 0.5,
            xs = [];
          for (let i = 0; i < pts.length; i++) {
            const [ax, ay] = pts[i],
              [bx, by] = pts[(i + 1) % pts.length];
            if (ay <= yc !== by <= yc) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
          }
          xs.sort((p, q) => p - q);
          for (let k = 0; k + 1 < xs.length; k += 2)
            for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) set(x, y, c);
        }
      }
    };
    return R;
  };
  // a 3 x 5 pixel font for the few letters the scenes need
  const FONT = {
    S: '111100111001111',
    P: '111101111100100',
    Q: '111101101111001',
    R: '111101110101101',
    A: '010101111101101',
    V: '101101101101010',
    E: '111100111100111',
    O: '111101101101111',
    M: '101111111101101',
    ' ': '000000000000000'
  };
  const word = (R, s, x, y, c, k = 1) => {
    for (const ch of s) {
      const f = FONT[ch] || FONT[' '];
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 3; i++)
          if (f[j * 3 + i] === '1') R.rect(x + i * k, y + j * k, x + i * k + k - 1, y + j * k + k - 1, c);
      x += 4 * k;
    }
  };
  const NAVY = [22, 40, 96],
    GOLD = [240, 190, 70],
    ORA = [255, 120, 40],
    RED = [220, 40, 40],
    WHITE = [255, 240, 220],
    CYAN = [40, 220, 255],
    MAG = [255, 60, 190],
    SAND = [150, 110, 60],
    SEA = [20, 70, 140];
  /* ----- the scenes: 48 x 24 tesserae, four frames each ----- */
  const SCENES = [
    // the chariot race: the horse gallops, the wheel turns, the track runs by
    f => {
      const R = raster(48, 24, NAVY);
      for (let k = -1; k < 7; k++) {
        const x = ((((k * 9 - f * 3) % 57) + 57) % 57) - 4;
        R.line(x, 20, x + 4, 20, [60, 70, 110]);
      }
      R.line(0, 21, 47, 21, [90, 60, 40]);
      const bx = 22;
      R.disc(bx + 6, 9, bx + 18, 15, WHITE);
      R.poly(
        [
          [bx + 17, 11],
          [bx + 21, 5],
          [bx + 24, 6],
          [bx + 20, 12]
        ],
        WHITE
      );
      R.set(bx + 23, 6, NAVY);
      R.line(bx + 18, 6, bx + 16, 10, ORA);
      const L = [
        [
          [-3, 4],
          [3, 3],
          [-2, 4],
          [2, 3]
        ],
        [
          [-1, 4],
          [1, 4],
          [0, 4],
          [1, 4]
        ],
        [
          [3, 3],
          [-3, 4],
          [2, 3],
          [-2, 4]
        ],
        [
          [1, 4],
          [-1, 4],
          [1, 4],
          [0, 4]
        ]
      ][f];
      L.forEach(([dx, dy], i) => {
        const x0 = bx + 7 + i * 3 + (i < 2 ? 0 : 3);
        R.line(x0, 14, x0 + dx, 16 + dy, WHITE);
      });
      R.line(bx + 6, 11, bx + 2, 13 + (f % 2), WHITE);
      R.line(bx + 6, 13, bx - 2, 13, GOLD);
      // the wheel: a ring with spokes that turn
      for (let k = 0; k < 16; k++) R.set(bx - 5 + 3.2 * Math.cos(k * 0.39), 15.5 + 3.2 * Math.sin(k * 0.39), GOLD);
      const a = (f * Math.PI) / 4;
      R.line(
        bx - 5 - 2.5 * Math.cos(a),
        15.5 - 2.5 * Math.sin(a),
        bx - 5 + 2.5 * Math.cos(a),
        15.5 + 2.5 * Math.sin(a),
        GOLD
      );
      R.line(
        bx - 5 + 2.5 * Math.sin(a),
        15.5 - 2.5 * Math.cos(a),
        bx - 5 - 2.5 * Math.sin(a),
        15.5 + 2.5 * Math.cos(a),
        GOLD
      );
      R.poly(
        [
          [bx - 9, 9],
          [bx - 1, 9],
          [bx - 2, 13],
          [bx - 9, 13]
        ],
        RED
      );
      R.rect(bx - 7, 4, bx - 5, 8, ORA);
      R.set(bx - 6, 3, WHITE);
      R.line(bx - 5, 6, bx + 18, 8, GOLD);
      for (let k = 0; k < 4; k++) R.set(bx - 12 - k * 3 - (f % 2), 19 - (k % 2), [140, 110, 80]);
      return R;
    },
    // the eagle of the legions beats its wings between S P and Q R
    f => {
      const R = raster(48, 24, [70, 10, 14]),
        up = [-6, -2, 3, -2][f],
        cx = 24;
      R.poly(
        [
          [cx, 8],
          [cx - 11, 8 + up],
          [cx - 8, 13 + (up >> 1)],
          [cx, 14]
        ],
        GOLD
      );
      R.poly(
        [
          [cx, 8],
          [cx + 11, 8 + up],
          [cx + 8, 13 + (up >> 1)],
          [cx, 14]
        ],
        GOLD
      );
      R.disc(cx - 2, 6, cx + 1, 17, GOLD);
      R.disc(cx - 2, 3, cx + 1, 6, GOLD);
      R.set(cx, 4, RED);
      R.set(cx + 2, 5, ORA);
      R.poly(
        [
          [cx - 3, 17],
          [cx + 2, 17],
          [cx + 1, 21],
          [cx - 2, 21]
        ],
        GOLD
      );
      R.line(cx - 6, 21, cx + 5, 21, ORA);
      word(R, 'SP', 2, 7, f % 2 ? WHITE : GOLD, 2);
      word(R, 'QR', 32, 7, f % 2 ? GOLD : WHITE, 2);
      return R;
    },
    // gladiators: the net-fighter thrusts his trident, the shield-fighter strikes
    f => {
      const R = raster(48, 24, [120, 28, 40]);
      R.rect(0, 21, 47, 23, SAND);
      const sh = [0, 2, 4, 2][f];
      // left: the retiarius
      R.disc(11, 4, 14, 7, WHITE);
      R.rect(11, 8, 14, 14, ORA);
      R.line(12, 15, 10 - (f % 2), 20, WHITE, 2);
      R.line(14, 15, 16, 20, WHITE, 2);
      R.line(15, 10, 19 + sh, 9, WHITE);
      R.line(19 + sh, 3, 19 + sh, 16, GOLD);
      R.line(17 + sh, 4, 21 + sh, 4, GOLD);
      R.line(17 + sh, 3, 17 + sh, 4, GOLD);
      R.line(21 + sh, 3, 21 + sh, 4, GOLD);
      // his net
      for (let k = 0; k < 4; k++) R.set(6 + k, 9 + ((k + f) % 2) * 2, CYAN);
      // right: the murmillo with his crested helmet, shield and sword
      R.disc(32, 3, 36, 8, GOLD);
      R.line(31, 2, 36, 2, RED);
      R.rect(32, 9, 35, 14, ORA);
      R.line(33, 15, 31, 20, WHITE, 2);
      R.line(35, 15, 37 + (f % 2), 20, WHITE, 2);
      const sx = 27 - (f === 2 ? 2 : 0);
      R.rect(sx, 7, sx + 3, 16, RED);
      R.line(sx + 1, 8, sx + 1, 15, GOLD);
      R.line(36, 10, 41 - sh, 6 + sh, WHITE);
      // the crowd's lamps along the top
      for (let x = 1; x < 48; x += 3) R.set(x, 0, (x + f) % 2 ? GOLD : ORA);
      return R;
    },
    // a ship comes into Ostia: oars sweep, waves roll, a dolphin leaps
    f => {
      const R = raster(48, 24, NAVY);
      R.rect(0, 16, 47, 23, SEA);
      for (let x = 0; x < 48; x++) if ((x + f * 2) % 6 < 2) R.set(x, 16 + ((x >> 2) % 2), CYAN);
      for (let x = 0; x < 48; x++) if ((x + f * 3) % 8 < 2) R.set(x, 20, [60, 140, 220]);
      // the hull, the sail with the eye of the sun, the oars
      R.poly(
        [
          [8, 13],
          [30, 13],
          [27, 16],
          [11, 16]
        ],
        ORA
      );
      R.line(30, 13, 32, 10, ORA);
      R.line(18, 2, 18, 13, GOLD);
      R.rect(13, 3, 23, 10, WHITE);
      R.disc(16, 5, 20, 8, RED);
      for (let k = 0; k < 5; k++) {
        const x = 12 + k * 3.5,
          d = f % 2 ? 2 : -1;
        R.line(x, 15, x + d, 18, GOLD);
      }
      // the dolphin on its arc
      const t = f / 3,
        dx = 36 + t * 8,
        dy = 17 - Math.sin(t * Math.PI) * 9;
      R.disc(dx - 2, dy - 1, dx + 2, dy + 1, MAG);
      R.set(dx + 3, dy - (f < 2 ? 1 : -1), MAG);
      R.set(dx - 3, dy + (f < 2 ? 1 : -1), MAG);
      // the lighthouse of the harbour
      R.rect(3, 6, 5, 15, WHITE);
      R.rect(2, 4, 6, 5, f % 2 ? GOLD : ORA);
      return R;
    }
  ];
  const NSC = SCENES.length;
  // frame f of a scene as tesserae, in a w x h cell of a canvas: a gold border, glazed tiles with a little play of colour
  const tesserae = (g, R, w, h, seed) => {
    const nx = R.W + 2,
      ny = R.H + 2,
      sx = w / nx,
      sy = h / ny,
      gap = Math.max(1, sx * 0.14);
    g.fillStyle = '#0c0a0a';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const inside = x > 0 && y > 0 && x <= R.W && y <= R.H,
          c = inside ? R.a[(y - 1) * R.W + x - 1] : (x + y) % 2 ? GOLD : [190, 140, 50],
          j = (hash2(x * 7.3 + seed, y * 3.1) - 0.5) * 26;
        g.fillStyle = `rgb(${c.map(v => Math.max(0, Math.min(255, (v + j) | 0))).join(',')})`;
        g.fillRect(x * sx + gap / 2, y * sy + gap / 2, sx - gap, sy - gap);
      }
  };
  const MOS_V = 2; // two materials of each scene, two frames apart, so neighbouring mosaics are not in step
  /* ----- the news ticker under a giant mosaic: one loop of text on a strip that wraps (64 px high: 32 m of strip per
     metre of height) ----- */
  const TICK =
    'MVNERA · GLADIATORVM · XX · PARIA   ·   LVDI · CIRCENSES · CRAS   ·   GARVM · OPTIMVM · POMPEIIS   ·   NAVES · OSTIAE · XII   ·   ';
  // the spiral band of an advertising column: one turn round the drum and one pitch up, seamless both ways
  const COL_PITCH = 2.4;
  const colBand = g => {
    const S = 512;
    g.fillStyle = '#1a1210';
    g.fillRect(0, 0, S, S);
    // small dark tesserae over all
    for (let y = 0; y < S; y += 16)
      for (let x = 0; x < S; x += 16) {
        const j = (hash2(x * 0.7, y * 1.3) * 30) | 0;
        g.fillStyle = `rgb(${34 + j},${24 + (j >> 1)},${20 + (j >> 2)})`;
        g.fillRect(x + 2, y + 2, 12, 12);
      }
    // two bands per pitch: gold with lettering, then cyan and magenta with tessera stars; drawn at every wrap offset
    const bands = [
      ['#f0be46', '#2a1206', 'LVDI · CIRCENSES · GARVM · OPTIMVM ·'],
      ['#22c8f0', '#ff3cc8', 'NAVES · OSTIAE · ADVENIVNT · S·P·Q·R ·']
    ];
    g.save();
    bands.forEach(([bg, fg, txt], b) => {
      for (const ox of [-S, 0, S])
        for (const oy of [-S, 0, S]) {
          g.save();
          g.translate(ox, oy + b * (S / 2));
          // the band rises one pitch (S px) over one turn (S px)
          g.transform(1, -1, 0, 1, 0, S);
          g.fillStyle = bg;
          g.fillRect(0, -70, S, 110);
          g.fillStyle = fg;
          g.font = 'bold 62px Georgia, serif';
          g.textBaseline = 'middle';
          const tw = g.measureText(txt).width;
          g.save();
          g.scale(S / tw, 1);
          g.fillText(txt, 0, -15);
          g.restore();
          // the tessera grid over the band
          g.fillStyle = 'rgba(0,0,0,0.28)';
          for (let x = 0; x < S; x += 14) g.fillRect(x, -70, 2, 110);
          for (let y = -70; y < 40; y += 14) g.fillRect(0, y, S, 2);
          g.restore();
        }
    });
    g.restore();
  };
  function make(m) {
    const w = m.wall;
    SCENES.forEach((scene, s) => {
      // four frames, 2 x 2 in a 1024 x 512 atlas
      const c = canvas(1024, 512, g => {
        for (let f = 0; f < 4; f++) {
          g.save();
          g.translate((f % 2) * 512, (f >> 1) * 256);
          tesserae(g, scene(f), 512, 256, s * 11);
          g.restore();
        }
      });
      for (let v = 0; v < MOS_V; v++) {
        const t = tex(c);
        t.repeat.set(0.5, 0.5);
        const mt = new THREE.MeshLambertMaterial({
          map: t,
          emissiveMap: t,
          emissive: 0xffffff,
          emissiveIntensity: 0.4,
          side: THREE.DoubleSide
        });
        mt.userData.anim = 1.1;
        w['mos' + s + '_' + v] = mt;
      }
    });
    const tick = canvas(2048, 64, g => {
      g.fillStyle = '#ff6a1e';
      g.fillRect(0, 0, 2048, 64);
      g.font = 'bold 30px Arial';
      g.textBaseline = 'middle';
      g.fillStyle = '#1a0a06';
      const tw = g.measureText(TICK).width;
      g.save();
      g.scale(2048 / tw, 1);
      g.fillText(TICK, 0, 33);
      g.restore();
      for (let y = 0; y < 64; y += 8) {
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(0, y, 2048, 2);
      }
    });
    const tt = tex(tick);
    tt.wrapS = THREE.RepeatWrapping;
    w.mosTick = new THREE.MeshLambertMaterial({
      map: tt,
      emissiveMap: tt,
      emissive: 0xffffff,
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide
    });
    w.mosTick.userData.anim = 1.0;
    const cb = tex(canvas(512, 512, colBand));
    cb.wrapS = cb.wrapT = THREE.RepeatWrapping;
    w.colBand = new THREE.MeshLambertMaterial({
      map: cb,
      emissiveMap: cb,
      emissive: 0xffffff,
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide
    });
    w.colBand.userData.anim = 1.0;
    show(w, 0, true);
  }
  // the frame of every mosaic, the ticker and the bands at time t; their glow: some by day, full at night
  function show(w, t, still) {
    const nf = W3.night || 0,
      tick = Math.floor(t * 4);
    for (let s = 0; s < NSC; s++)
      for (let v = 0; v < MOS_V; v++) {
        const mt = w['mos' + s + '_' + v];
        if (!mt) continue;
        const f = still ? 1 : (tick + v * 2) % 4;
        mt.map.offset.set((f % 2) * 0.5, f >> 1 ? 0 : 0.5);
        mt.emissiveIntensity = mt.userData.anim * (0.35 + 0.65 * nf);
      }
    if (w.mosTick) {
      w.mosTick.map.offset.x = still ? 0 : (t / 9) % 1;
      w.mosTick.emissiveIntensity = w.mosTick.userData.anim * (0.35 + 0.65 * nf);
    }
    if (w.colBand) {
      w.colBand.map.offset.y = still ? 0 : -((t * 0.1) % 1);
      w.colBand.emissiveIntensity = w.colBand.userData.anim * (0.3 + 0.7 * nf);
    }
  }
  function step(dt) {
    const w = W3.mats.wall;
    if (W3.moving && !W3.moving.visible) return show(w, 0, true);
    show(w, (W3.animT = (W3.animT || 0) + dt), false);
  }
  // the material key of a light mosaic: scene s (or one picked by h, 0..1) and a phase picked by h
  const key = (h, s) => 'mos' + ((s === undefined ? (h * NSC) | 0 : s) % NSC) + '_' + (((h * 37) | 0) % MOS_V);
  return { make, step, key, NSC, COL_PITCH };
})();
