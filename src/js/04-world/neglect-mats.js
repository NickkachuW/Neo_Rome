/* ---------- street level by floor state (docs/DISTRICTS.md, "Street level") ----------
   Two versions of every Roman ground floor (the shop arches arcR1..3 and their old versions, the taberna and
   thermopolium fronts tabG and thermG), painted from the ground floor's own two textures: where its glow map lights
   the shop (the openings), the day picture is painted over.
   - key + '_S' (and '_S1', '_S2', other tags), shut: rolled-down steel shutters, rust and dirt, graffiti over shutters and piers; no glow. A forgotten
     ground floor (Arx under its line, dead floors in the gorge and Suburra), half the fraying ones.
   - key + '_B', walled up: the openings bricked in with later, rougher brick, a high-water line about 2.6 m up with a
     tide stain under it and algae at the foot; no glow. A flooded ground floor (Ima under its flood line).
   romeLot and the stepped hill pick them by the floor state of floor 0 (ngFloorState, 00-core/districts.js). */
function neglectGroundMats(m) {
  const KEYS = [
    ['arcR1', 3.6, 4.8],
    ['arcR2', 3.6, 4.8],
    ['arcR3', 3.6, 4.8],
    ['arcR1O', 3.6, 4.8],
    ['arcR2O', 3.6, 4.8],
    ['arcR3O', 3.6, 4.8],
    ['tabG', 7.2, 4.8],
    ['thermG', 7.2, 4.8]
  ];
  const TAG = ['#d8cf4a', '#e0558f', '#4cb8d8', '#ecebe4', '#e06a34', '#76c85a', '#9a72d8', '#202022'];
  for (const [key, tw, th] of KEYS) {
    const src = m.wall[key];
    if (!src || !src.map || !src.emissiveMap) continue;
    const day = src.map.image,
      glow = src.emissiveMap.image,
      W = day.width,
      H = day.height,
      px = W / tw, // pixels per metre across
      py = H / th, // and up
      seed0 = KEYS.findIndex(k => k[0] === key) * 37 + 11;
    let seed = seed0;
    const R = (a, b) => hash2(a * 1.31 + seed, b * 0.77 + seed * 3);
    // the openings: where the shop glows
    const gd = glow.getContext('2d').getImageData(0, 0, W, H).data,
      mask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) mask[i] = Math.max(gd[i * 4], gd[i * 4 + 1], gd[i * 4 + 2]) > 30 ? 1 : 0;
    // paint a full sheet of the infill, then keep it only inside the openings
    const variant = (fill, after) => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      g.drawImage(day, 0, 0);
      const s = document.createElement('canvas');
      s.width = W;
      s.height = H;
      fill(s.getContext('2d'));
      const base = g.getImageData(0, 0, W, H),
        sh = s.getContext('2d').getImageData(0, 0, W, H);
      for (let i = 0; i < W * H; i++)
        if (mask[i]) for (let k = 0; k < 4; k++) base.data[i * 4 + k] = sh.data[i * 4 + k];
      g.putImageData(base, 0, 0);
      after(g);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = src.map.anisotropy;
      t.repeat.copy(src.map.repeat);
      return new THREE.MeshLambertMaterial({ map: t });
    };
    // rolled steel shutters: ribs every 8 cm, a slat box at the top of each opening is the arch itself
    const shutter = g => {
      const rib = Math.max(3, 0.08 * py);
      for (let y = 0; y < H; y += rib) {
        const k = R(y, 1);
        g.fillStyle = `rgb(${150 + k * 18},${154 + k * 16},${150 + k * 14})`;
        g.fillRect(0, y, W, rib * 0.55);
        g.fillStyle = `rgb(${98 + k * 14},${102 + k * 12},${100 + k * 10})`;
        g.fillRect(0, y + rib * 0.55, W, rib * 0.45);
      }
      // rust running down from the ribs, dirt splashed up from the pavement
      for (let i = 0; i < 40; i++) {
        const x = R(i, 2) * W,
          y = R(i, 3) * H * 0.7,
          l = (0.3 + R(i, 4)) * py,
          gr = g.createLinearGradient(0, y, 0, y + l);
        gr.addColorStop(0, 'rgba(120,62,28,0.55)');
        gr.addColorStop(1, 'rgba(120,62,28,0)');
        g.fillStyle = gr;
        g.fillRect(x, y, 1.5 + R(i, 5) * 3, l);
      }
      const gd2 = g.createLinearGradient(0, H, 0, H - 0.9 * py);
      gd2.addColorStop(0, 'rgba(40,36,30,0.55)');
      gd2.addColorStop(1, 'rgba(40,36,30,0)');
      g.fillStyle = gd2;
      g.fillRect(0, H - 0.9 * py, W, 0.9 * py);
      // the bottom rail and its padlocks
      g.fillStyle = '#3a3c3a';
      g.fillRect(0, H - 0.12 * py, W, 0.08 * py);
    };
    // tags: scribbled letters with a dark outline, low on the front where a hand reaches, over shutters and piers;
    // now and then a throw-up (fat round letters) and paint running down
    const graffiti = g => {
      const n = Math.round(tw * 2.2);
      g.lineCap = g.lineJoin = 'round';
      for (let i = 0; i < n; i++) {
        const x0 = R(i, 11) * W,
          y0 = H - (0.6 + R(i, 12) * 1.5) * py,
          w = (0.4 + R(i, 13) * 1.0) * px,
          h = (0.12 + R(i, 14) * 0.25) * py,
          col = TAG[(R(i, 15) * TAG.length) | 0],
          lw = Math.max(1.5, (0.015 + R(i, 16) * 0.025) * px);
        g.globalAlpha = 0.7 + 0.25 * R(i, 19);
        if (R(i, 18) < 0.16) {
          // a throw-up: three fat letters side by side, outlined, with a highlight
          const nl = 3,
            lwid = w / nl;
          for (let k = 0; k < nl; k++) {
            const cx = x0 + k * lwid * 0.86,
              cy = y0 + (R(i, k + 60) - 0.5) * h * 0.6,
              rw = lwid * 0.55,
              rh = h * 1.5;
            g.fillStyle = '#18181a';
            g.beginPath();
            g.ellipse(cx, cy, rw + lw, rh + lw, (R(i, k + 70) - 0.5) * 0.5, 0, 7);
            g.fill();
            g.fillStyle = col;
            g.beginPath();
            g.ellipse(cx, cy, rw, rh, (R(i, k + 70) - 0.5) * 0.5, 0, 7);
            g.fill();
            g.fillStyle = 'rgba(255,255,255,0.35)';
            g.fillRect(cx - rw * 0.4, cy - rh * 0.6, rw * 0.25, rh * 0.5);
          }
          continue;
        }
        const pts = [],
          steps = 4 + ((R(i, 17) * 5) | 0);
        for (let k = 0; k <= steps; k++)
          pts.push([x0 + (w * k) / steps + (R(i, k + 20) - 0.5) * w * 0.2, y0 + (R(i, k + 40) - 0.5) * h * 2]);
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) {
          const a = pts[k - 1],
            b = pts[k];
          g.quadraticCurveTo(a[0] + (b[0] - a[0]) * 0.5, a[1] - h * (k % 2 ? 1 : -1), b[0], b[1]);
        }
        g.strokeStyle = col;
        g.lineWidth = lw;
        g.stroke();
        // a drip or two
        g.fillStyle = col;
        for (let k = 0; k < 2; k++)
          if (R(i, k + 80) < 0.5) {
            const p = pts[(R(i, k + 90) * pts.length) | 0];
            g.fillRect(p[0], p[1], lw * 0.7, (0.05 + R(i, k + 95) * 0.2) * py);
          }
      }
      g.globalAlpha = 1;
    };
    // later brick, rougher and darker than the old, laid in the openings
    const brick = g => {
      const bh = Math.max(3, 0.075 * py),
        bl = Math.max(8, 0.23 * px);
      g.fillStyle = '#5a4a3c';
      g.fillRect(0, 0, W, H);
      for (let r = 0, y = 0; y < H; r++, y += bh) {
        const off = r % 2 ? bl / 2 : 0;
        for (let x = -off; x < W; x += bl) {
          const k = R(x + r * 13, r);
          g.fillStyle = `rgb(${118 + k * 40},${70 + k * 24},${52 + k * 16})`;
          g.fillRect(x + 1, y + 1, bl - 2, bh - 1.5);
        }
      }
    };
    // the high-water line about 2.6 m up, a tide stain under it, algae at the foot
    const flood = g => {
      const yl = H - 2.6 * py,
        wav = x => yl + Math.sin(x * 0.05 + seed) * 0.03 * py + (R(x | 0, 30) - 0.5) * 0.02 * py;
      // the tide stain: darkest just under the line, fading down, blotchy
      const gs = g.createLinearGradient(0, yl, 0, H);
      gs.addColorStop(0, 'rgba(58,56,40,0.42)');
      gs.addColorStop(0.25, 'rgba(70,68,48,0.16)');
      gs.addColorStop(0.7, 'rgba(70,68,48,0.1)');
      gs.addColorStop(1, 'rgba(60,70,40,0.3)');
      g.fillStyle = gs;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) g.lineTo(x, wav(x));
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      for (let i = 0; i < 60; i++) {
        const x = R(i, 34) * W,
          y = yl + R(i, 35) * (H - yl),
          r = (0.08 + R(i, 36) * 0.3) * px,
          gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(${50 + R(i, 37) * 30},${54 + R(i, 37) * 30},36,0.22)`);
        gr.addColorStop(1, 'rgba(60,60,40,0)');
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      // the line itself, a crust of silt, and drips from it
      g.strokeStyle = 'rgba(40,36,26,0.75)';
      g.lineWidth = Math.max(2, 0.025 * py);
      g.beginPath();
      for (let x = 0; x <= W; x += 4) x ? g.lineTo(x, wav(x)) : g.moveTo(x, wav(x));
      g.stroke();
      for (let i = 0; i < 30; i++) {
        const x = R(i, 31) * W,
          l = (0.1 + R(i, 32) * 0.5) * py,
          y = wav(x),
          gr = g.createLinearGradient(0, y, 0, y + l);
        gr.addColorStop(0, 'rgba(38,34,26,0.45)');
        gr.addColorStop(1, 'rgba(38,34,26,0)');
        g.fillStyle = gr;
        g.fillRect(x, y, 2 + R(i, 33) * 4, l);
      }
      // algae at the foot
      const ga = g.createLinearGradient(0, H, 0, H - 0.7 * py);
      ga.addColorStop(0, 'rgba(48,82,40,0.75)');
      ga.addColorStop(1, 'rgba(48,82,40,0)');
      g.fillStyle = ga;
      g.fillRect(0, H - 0.7 * py, W, 0.7 * py);
    };
    // three shut versions, so the same tags do not come back on every arch
    for (let v = 0; v < 3; v++) {
      seed = seed0 + v * 101;
      m.wall[key + '_S' + (v || '')] = variant(shutter, graffiti);
      m.bay[key + '_S' + (v || '')] = m.bay[key];
    }
    seed = seed0;
    m.wall[key + '_B'] = variant(brick, flood);
    m.bay[key + '_B'] = m.bay[key];
  }
}
/* Close up (same brief, "Signature per building type"): the dead green of fraying terraces (hedge, lawn, flowers,
   vines gone brown: key + 'D'), and the scaffolding hung across fraying floors: galvanised tubes, planks and a green
   debris net. */
function neglectDetailMats(m) {
  const L = THREE.MeshLambertMaterial,
    brown = new THREE.Color(0x8a6a3e).convertSRGBToLinear(),
    dead = mt => {
      const d = mt.clone();
      if (d.map) d.color.copy(brown).multiplyScalar(1.25);
      else d.color.copy(brown).multiplyScalar(0.9 + 0.2 * hash2(d.id, 3));
      d.emissiveIntensity = 0;
      d.userData = {};
      return d;
    };
  if (m.wall.hedge) m.wall.hedgeD = dead(m.wall.hedge);
  if (m.wall.vine) m.wall.vineD = dead(m.wall.vine);
  for (const k of ['hedge', 'hedgeTop', 'garden', 'flowerR', 'flowerP', 'flowerW'])
    if (m.roof[k]) m.roof[k + 'D'] = dead(m.roof[k]);
  m.wall.scafTube = m.roof.scafTube = new L({ color: new THREE.Color(0xa7adb0).convertSRGBToLinear() });
  m.wall.scafPlank = m.roof.scafPlank = new L({ color: new THREE.Color(0x8a6c48).convertSRGBToLinear() });
  // a balcony boxed in with panels: corrugated sheet, a small window
  m.wall.boxPanel = new L({
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#b9b4a6';
        g.fillRect(0, 0, 128, 128);
        for (let x = 0; x < 128; x += 8) {
          g.fillStyle = 'rgba(0,0,0,0.12)';
          g.fillRect(x, 0, 3, 128);
        }
        g.fillStyle = '#3a4450';
        g.fillRect(44, 22, 40, 34);
        g.fillStyle = 'rgba(110,70,40,0.35)';
        g.fillRect(0, 100, 128, 28);
      },
      1 / 2.4,
      1 / 2.6
    )
  });
  m.wall.scafNet = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.4,
    map: canvasTex(
      64,
      64,
      g => {
        g.clearRect(0, 0, 64, 64);
        g.fillStyle = 'rgba(46,92,62,0.95)';
        for (let y = 0; y < 64; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 64; x += 4) g.fillRect(x, y, 3, 3);
        g.fillStyle = 'rgba(30,60,40,1)';
        g.fillRect(0, 0, 64, 2);
      },
      1 / 1.2,
      1 / 1.2
    )
  });
  // broken cornices (reliefCrown): the raw core, rusty bars, a fallen slab, yellow straps, dirt run down the wall
  const C = hex => new THREE.Color(hex).convertSRGBToLinear();
  m.wall.ngCore = m.roof.ngCore = new L({ color: C(0x8f8a82) });
  m.wall.ngRebar = new L({ color: C(0x6e3b20) });
  m.wall.ngStrap = new L({ color: C(0xd6a62a) });
  m.wall.ngSlab = new L({ color: C(0xe2dccb), side: THREE.DoubleSide });
  m.wall.ngStreak = new L({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    color: C(0x4a4036), // a tile 2 m wide and 6 m tall, its top at the card's top (crownBroken)
    map: canvasTex(
      128,
      128,
      g => {
        g.clearRect(0, 0, 128, 128);
        for (let i = 0; i < 26; i++) {
          const x = 128 * hash2(i, 0.3),
            w = 3 + 9 * hash2(i, 1.1),
            l = 128 * (0.25 + 0.75 * hash2(i, 2.7)),
            gr = g.createLinearGradient(0, 0, 0, l);
          gr.addColorStop(0, 'rgba(255,255,255,0.55)');
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr;
          g.fillRect(x, 0, w, l);
        }
      },
      1 / 2,
      1 / 6
    )
  });
  // growth (30-rome-lot.js): a bush of leaf cards on ledges and roofs, weeds at the foot of a wall, moss on the pavement
  const leafy = (g, w, h, n, seed, shape) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const [x, y, s] = shape(i),
        a = hash2(i, seed + 3) * Math.PI,
        t = hash2(i, seed + 4);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = `rgb(${(22 + 40 * t) | 0},${(52 + 60 * t) | 0},${(16 + 22 * t) | 0})`;
      g.beginPath();
      g.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,230,0.12)';
      g.beginPath();
      g.ellipse(-s * 0.2, -s * 0.1, s * 0.5, s * 0.25, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  };
  m.wall.ngLeaf = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(
      256,
      256,
      g => {
        g.clearRect(0, 0, 256, 256);
        g.strokeStyle = '#4a3a26';
        g.lineWidth = 3;
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          g.moveTo(128, 256);
          g.quadraticCurveTo(
            128 + 120 * (hash2(i, 1) - 0.5),
            150,
            128 + 220 * (hash2(i, 2) - 0.5),
            60 + 80 * hash2(i, 3)
          );
          g.stroke();
        }
        leafy(g, 256, 256, 900, 11, i => {
          const a = hash2(i, 5) * Math.PI,
            r = 118 * Math.sqrt(hash2(i, 6));
          return [128 + Math.cos(a) * r * 1.05, 236 - Math.sin(a) * r * 1.6, 6 + 7 * hash2(i, 7)];
        });
      },
      1 / 1.6,
      1 / 1.6
    )
  });
  m.wall.ngWeed = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(
      128,
      64,
      g => {
        g.clearRect(0, 0, 128, 64);
        for (let i = 0; i < 70; i++) {
          const x = 128 * hash2(i, 1),
            h = 14 + 48 * hash2(i, 2) * hash2(i, 9),
            b = (hash2(i, 3) - 0.5) * 16,
            t = hash2(i, 4);
          g.strokeStyle = `rgb(${(50 + 60 * t) | 0},${(80 + 60 * t) | 0},${(25 + 20 * t) | 0})`;
          g.lineWidth = 1.5 + 1.5 * hash2(i, 5);
          g.beginPath();
          g.moveTo(x, 64);
          g.quadraticCurveTo(x + b * 0.3, 64 - h * 0.6, x + b, 64 - h);
          g.stroke();
        }
      },
      1 / 1.2,
      1 / 0.6
    )
  });
  m.roof.ngMoss = new L({
    alphaTest: 0.3,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    map: canvasTex(
      256,
      256,
      g => {
        g.clearRect(0, 0, 256, 256);
        // moss in clumps and in the joints, bare stone between
        for (let i = 0; i < 700; i++) {
          const c = (i % 7) | 0,
            cx = 256 * hash2(c, 11),
            cy = 256 * hash2(c, 12),
            r = 50 * Math.sqrt(hash2(i, 6)),
            a = hash2(i, 7) * 6.283,
            x = (cx + Math.cos(a) * r + 256) % 256,
            y = (cy + Math.sin(a) * r * 0.8 + 256) % 256,
            s = 6 + 14 * hash2(i, 3) ** 2,
            t = hash2(i, 4);
          g.fillStyle = `rgba(${(40 + 40 * t) | 0},${(70 + 50 * t) | 0},${(25 + 15 * t) | 0},${0.7 + 0.3 * hash2(i, 5)})`;
          g.beginPath();
          g.ellipse(x, y, s, s * 0.7, t * 3, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = 'rgba(60,95,35,0.5)';
        g.lineWidth = 2;
        for (let k = 0; k < 256; k += 32) {
          g.beginPath();
          g.moveTo(0, k + 3);
          g.lineTo(256, k + 3);
          g.stroke();
        }
      },
      1 / 4,
      1 / 4
    )
  });
  m.wall.ngBark = m.roof.ngBark = new L({ color: new THREE.Color(0x4a3c2c).convertSRGBToLinear() });
  // hidden life (30-rome-lot.js, hiddenLife): ropes and crates, laundry, stove pipes, a lit side door, the rebels' mark
  m.wall.ngRope = new L({ color: C(0x6b5a3e) });
  m.wall.ngPipe = m.roof.ngPipe = new L({ color: C(0x3b3835) });
  m.wall.ngTarpB = m.roof.ngTarpB = new L({ color: C(0x2f5f8f), side: THREE.DoubleSide });
  m.wall.ngGlow = m.roof.ngGlow = new L({ color: C(0xe8c48a), emissive: 0xffa040, emissiveIntensity: 0 });
  m.wall.ngGlow.userData.lit = 1.6;
  m.wall.ngCloth = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(
      256,
      64,
      g => {
        g.clearRect(0, 0, 256, 64);
        const cols = ['#c8c2b0', '#8a3a2a', '#3f5f8a', '#d8d4c8', '#6a7a3a', '#b8902a', '#5a4a6a'];
        for (let x = 4, i = 0; x < 250; i++) {
          const w = 18 + 22 * hash2(i, 1),
            h = 22 + 34 * hash2(i, 2);
          g.fillStyle = cols[(hash2(i, 3) * cols.length) | 0];
          g.fillRect(x, 2, w, h);
          g.fillStyle = 'rgba(0,0,0,0.15)';
          g.fillRect(x, 2, w, 3);
          x += w + 4 + 10 * hash2(i, 4);
        }
      },
      1 / 4,
      1 / 1
    )
  });
  m.wall.ngEye = new L({
    // thick strokes: thin ones fall under the alpha cut once the texture is minified and the mark vanishes
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(
      128,
      128,
      g => {
        g.clearRect(0, 0, 128, 128);
        g.strokeStyle = g.fillStyle = '#e0602a';
        g.lineWidth = 14;
        g.lineCap = 'round';
        g.beginPath();
        g.ellipse(64, 64, 46, 24, 0, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.arc(64, 64, 13, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.moveTo(16, 112);
        g.lineTo(112, 16);
        g.stroke();
      },
      1 / 1.4,
      1 / 1.4
    )
  });
}
