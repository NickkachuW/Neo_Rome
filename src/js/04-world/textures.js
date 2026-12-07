const W3 = {
  ready: false,
  failed: false,
  renderer: null,
  scene: null,
  camera: null,
  city: null,
  builtVersion: -1,
  running: false,
  keys: new Set(),
  locked: false,
  looking: false,
  last: 0,
  player: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vy: 0, flying: false },
  solids: [],
  solidGrid: new Map(),
  deckGrid: new Map(),
  moverGrid: new Map(),
  stationSpans: [],
  profiles: [],
  trains: [],
  ride: { line: 0, yaw: 0, pitch: 0, kmh: 70 },
  sun: null,
  hemi: null,
  sky: null,
  mats: null,
  sunDir: null
};
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();

function canvasTex(w, h, paint, rx, ry) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = W3.renderer.capabilities.getMaxAnisotropy();
  if (rx) t.repeat.set(rx, ry);
  return t;
}
function speckle(g, w, h, n, a) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = 'rgba(' + (hash2(i, 7) > 0.5 ? '255,255,255' : '0,0,0') + ',' + (a * hash2(i, 3)).toFixed(3) + ')';
    g.fillRect(hash2(i, 1) * w, hash2(i, 2) * h, 2, 2);
  }
}
/* Walls are painted 8 bays by 8 floors to a tile, so the windows that light up at night fall irregularly.
   The second texture is the glow: black wall, lit windows in a few warm and cool tones. */
const LIT = ['#ffd38f', '#ffe6bd', '#ffc477', '#d9e8ff', '#fff1d6', '#ffb35c'];

/* ---------- Rome round 2: trades, signs, inscriptions, murals, graffiti ---------- */
// trade, where it is common (s = Subura, m = stepped streets, f = forum and temple streets), and the picture on its fresco
const TRADES = [
  ['PISTOR', 'm', '#e9c48a'],
  ['SARTOR', 'm', '#e6d2a8'],
  ['FVLLONICA', 'm', '#d9cfb2'],
  ['TONSTRINA', 'ms', '#e2caa0'],
  ['MEDICVS', 'mf', '#e8d9b4'],
  ['THERMOPOLIVM', 'ms', '#e9c07e'],
  ['VINARIA', 'msf', '#e4c48c'],
  ['OLEARIVS', 'm', '#e0d0a0'],
  ['BALNEVM', 'ms', '#d6e0d8'],
  ['LVPANAR', 's', '#3a1a1c'],
  ['ALEA', 's', '#d8b880'],
  ['FABER', 'ms', '#d8c4a0'],
  ['LVCERNARIVS', 'ms', '#e8cf98'],
  ['LIBRARIA', 'f', '#ecdcb6'],
  ['ARGENTARIVS', 'f', '#ead6a2'],
  ['TELEGRAPHIVM', 'sf', '#d4d8d0'],
  ['AVTOMATA', 's', '#d6ccb8'],
  ['DOMVS DATORVM', 'sf', '#cfd6d4']
];
const TRADE_BY = { s: [], m: [], f: [] };
TRADES.forEach((t, i) => {
  for (const c of t[1]) TRADE_BY[c].push(i);
});
const NEONS = ['#ff3a1e', '#ff7a1a', '#ffb43c'];
function tradeIcon(g, i) {
  const C = (x, y, r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    },
    R = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
  const L = (pts, c, w) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](q[0], q[1]));
    g.stroke();
  };
  const n = TRADES[i][0];
  if (n === 'PISTOR') {
    g.fillStyle = '#7d4a2a';
    g.beginPath();
    g.arc(64, 100, 40, Math.PI, 0);
    g.fill();
    C(64, 92, 13, '#ff9a3a');
    for (const x of [34, 64, 94]) {
      g.fillStyle = '#c98a4a';
      g.beginPath();
      g.ellipse(x, 34, 13, 9, 0, 0, 7);
      g.fill();
    }
  } else if (n === 'SARTOR') {
    R(22, 24, 34, 80, '#8a2a26');
    R(62, 34, 34, 70, '#2c6a76');
    L(
      [
        [78, 52],
        [112, 96]
      ],
      '#4a4a48',
      5
    );
    L(
      [
        [112, 52],
        [78, 96]
      ],
      '#4a4a48',
      5
    );
  } else if (n === 'FVLLONICA') {
    R(26, 72, 76, 34, '#6e4a34');
    L(
      [
        [16, 24],
        [112, 24]
      ],
      '#5a3c22',
      3
    );
    R(26, 26, 22, 36, '#e8e0cc');
    R(56, 26, 22, 30, '#c06d4b');
    R(86, 26, 20, 38, '#2c6a76');
  } else if (n === 'TONSTRINA') {
    R(36, 64, 44, 10, '#7d5a32');
    R(52, 74, 10, 34, '#7d5a32');
    L(
      [
        [88, 30],
        [114, 58]
      ],
      '#8b9196',
      9
    );
  } else if (n === 'MEDICVS') {
    L(
      [
        [64, 16],
        [64, 112]
      ],
      '#5a3c22',
      6
    );
    g.strokeStyle = '#2f6a3a';
    g.lineWidth = 5;
    g.beginPath();
    for (let y = 24; y < 104; y += 2) g.lineTo(64 + 16 * Math.sin(y / 9), y);
    g.stroke();
  } else if (n === 'THERMOPOLIVM') {
    R(14, 70, 100, 40, '#b8866a');
    for (const x of [34, 64, 94]) C(x, 70, 13, '#6e4a34');
    L(
      [
        [20, 40],
        [40, 26],
        [60, 40]
      ],
      '#ff9a3a',
      3
    );
  } else if (n === 'VINARIA') {
    for (const [x, y] of [
      [34, 30],
      [46, 30],
      [40, 41],
      [28, 41],
      [52, 41],
      [34, 52],
      [46, 52],
      [40, 63]
    ])
      C(x, y, 7, '#5a2a5a');
    g.fillStyle = '#a65c40';
    g.beginPath();
    g.ellipse(90, 66, 16, 34, 0, 0, 7);
    g.fill();
    R(84, 26, 12, 12, '#a65c40');
  } else if (n === 'OLEARIVS') {
    g.fillStyle = '#6e7a3a';
    g.beginPath();
    g.ellipse(78, 70, 20, 34, 0, 0, 7);
    g.fill();
    L(
      [
        [20, 90],
        [60, 30]
      ],
      '#5a4a2a',
      3
    );
    for (let k = 0; k < 5; k++) {
      g.fillStyle = '#7a8a4a';
      g.beginPath();
      g.ellipse(26 + k * 8, 80 - k * 12, 7, 3, -0.9, 0, 7);
      g.fill();
    }
  } else if (n === 'BALNEVM') {
    g.fillStyle = '#5b9bd5';
    g.beginPath();
    g.moveTo(10, 90);
    for (let x = 10; x <= 118; x += 4) g.lineTo(x, 86 + 4 * Math.sin(x / 7));
    g.lineTo(118, 116);
    g.lineTo(10, 116);
    g.fill();
    C(64, 50, 10, '#c98a4a');
    R(56, 60, 16, 26, '#c98a4a');
    L(
      [
        [96, 64],
        [92, 48],
        [98, 34]
      ],
      '#f4eee0',
      3
    );
  } else if (n === 'LVPANAR') {
    g.fillStyle = '#7a2a2a';
    g.beginPath();
    g.moveTo(40, 116);
    g.lineTo(40, 64);
    g.arc(64, 64, 24, Math.PI, 0);
    g.lineTo(88, 116);
    g.fill();
    L(
      [
        [64, 10],
        [64, 24]
      ],
      '#9a6a34',
      3
    );
    g.fillStyle = '#ff3a1e';
    g.beginPath();
    g.moveTo(54, 24);
    g.lineTo(74, 24);
    g.lineTo(70, 46);
    g.lineTo(58, 46);
    g.fill();
  } else if (n === 'ALEA') {
    for (const [x, y] of [
      [22, 40],
      [66, 56]
    ]) {
      R(x, y, 40, 40, '#f4eee0');
      for (const [dx, dy] of [
        [10, 10],
        [30, 30],
        [20, 20]
      ])
        C(x + dx, y + dy, 4, '#2a2420');
    }
  } else if (n === 'FABER') {
    R(24, 74, 70, 16, '#4a4a48');
    R(44, 90, 30, 22, '#4a4a48');
    L(
      [
        [90, 24],
        [60, 64]
      ],
      '#6e4a34',
      6
    );
    R(78, 16, 30, 14, '#6a6a6a');
    C(40, 66, 5, '#ff9a3a');
  } else if (n === 'LVCERNARIVS') {
    g.fillStyle = '#a65c40';
    g.beginPath();
    g.ellipse(58, 84, 34, 14, 0, 0, 7);
    g.fill();
    R(84, 78, 26, 8, '#a65c40');
    g.fillStyle = '#ffb43c';
    g.beginPath();
    g.ellipse(106, 64, 6, 14, 0, 0, 7);
    g.fill();
  } else if (n === 'LIBRARIA') {
    for (const y of [28, 58, 88]) {
      R(24, y, 72, 18, '#e8dcb8');
      C(24, y + 9, 9, '#c9b88a');
      C(96, y + 9, 9, '#c9b88a');
    }
  } else if (n === 'ARGENTARIVS') {
    L(
      [
        [64, 20],
        [64, 70]
      ],
      '#6a5a3a',
      3
    );
    L(
      [
        [30, 34],
        [98, 34]
      ],
      '#6a5a3a',
      3
    );
    for (const x of [30, 98]) {
      L(
        [
          [x, 34],
          [x - 12, 60],
          [x + 12, 60],
          [x, 34]
        ],
        '#6a5a3a',
        2
      );
    }
    for (const [x, y] of [
      [40, 96],
      [62, 100],
      [84, 94],
      [52, 108],
      [74, 110]
    ])
      C(x, y, 9, '#d2a242');
  } else if (n === 'TELEGRAPHIVM') {
    L(
      [
        [64, 14],
        [44, 114]
      ],
      '#4a4a48',
      4
    );
    L(
      [
        [64, 14],
        [84, 114]
      ],
      '#4a4a48',
      4
    );
    L(
      [
        [40, 40],
        [88, 40]
      ],
      '#4a4a48',
      3
    );
    L(
      [
        [30, 70],
        [98, 70]
      ],
      '#4a4a48',
      3
    );
    L(
      [
        [100, 20],
        [88, 46],
        [104, 46],
        [90, 76]
      ],
      '#ff7a1a',
      4
    );
  } else if (n === 'AVTOMATA') {
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * 2 * Math.PI;
      R(64 + Math.cos(a) * 36 - 6, 64 + Math.sin(a) * 36 - 6, 12, 12, '#7d5a32');
    }
    C(64, 64, 34, '#9a6a34');
    C(64, 64, 12, '#4a3424');
  } else {
    R(22, 20, 84, 84, '#1a2a2c');
    for (let y = 30; y < 100; y += 12)
      for (let x = 30; x < 100; x += 12)
        if (hash2(x, y) > 0.4) R(x, y, 8, 8, hash2(y, x) > 0.5 ? '#ff7a1a' : '#ffb43c');
  }
}
function fitText(g, text, x, y, maxW, size, col, align) {
  g.font = size + 'px Georgia, "Times New Roman", serif';
  const w = g.measureText(text).width;
  if (w > maxW) {
    size = Math.floor((size * maxW) / w);
    g.font = size + 'px Georgia, "Times New Roman", serif';
  }
  g.textAlign = align || 'center';
  g.textBaseline = 'middle';
  g.fillStyle = col;
  g.fillText(text, x, y);
}
const INSCR = [
  'SENATVS · POPVLVSQVE · ROMANVS',
  'IMP · CAESAR · DIVI · F · AVGVSTVS',
  'COLLEGIVM · FABRVM · TIGNARIORVM',
  'SOCIETAS · AQVARIA · VRBIS',
  'TEMPLVM · FORTVNAE · PVBLICAE',
  'S · P · Q · R',
  'GENIO · POPVLI · ROMANI',
  'SOCIETAS · TELEGRAPHICA · ROMANA'
];
const ADS = [
  ['GARVM · OPTIMVM', '#8a2a26'],
  ['VINVM · FALERNVM', '#5a2a5a'],
  ['THERMAE · NOVAE', '#2c4f6a'],
  ['LVDI · CIRCENSES', '#7d5a32'],
  ['AQVA · MARCIA', '#2c6a76'],
  ['AVTOMATA · AVGVSTA', '#4a4a48']
];
const VOTES = [
  'C · IVLIVM · POLYBIVM · AED · O · V · F',
  'M · CASELLIVM · MARCELLVM · AED',
  'CN · HELVIVM · SABINVM · AED · D · R · P',
  'A · VETTIVM · FIRMVM · AED · O · V · F'
];
/* Weathering for the old Roman walls (o.age 0..1). Under the windows: the wall itself, mottled, brick courses where the
   wall is brick, patches of later repair. Over them: rain streaks from every sill, grime gathered under the cornice lines. */
function weather(g, S, P, N, o, seed) {
  const R = (a, b) => hash2(a * 12.9898 + seed * 3.1, b * 78.233 + seed);
  g.fillStyle = o.wall;
  g.fillRect(0, 0, S, S);
  // big soft blotches of darker and lighter wall
  for (let k = 0; k < 90; k++) {
    const x = R(k, 1) * S,
      y = R(k, 2) * S,
      r = 12 + R(k, 3) * 46,
      dark = R(k, 4) < 0.6;
    const c = dark ? `40,30,20,${0.05 + 0.1 * o.age * R(k, 5)}` : `255,245,225,${0.07 * R(k, 5)}`,
      gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${c})`);
    gr.addColorStop(1, `rgba(${c.replace(/[^,]+$/, '0')})`);
    g.fillStyle = gr;
    g.save();
    g.translate(x, y);
    g.rotate(R(k, 7) * 3);
    g.scale(1, 0.5 + R(k, 6) * 0.5);
    g.translate(-x, -y);
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.restore();
  }
  if (o.brick)
    // brick courses: a darker mortar line every 4 pixels, single bricks a shade off
    for (let y = 0; y < S; y += 4) {
      g.fillStyle = 'rgba(70,40,25,0.10)';
      g.fillRect(0, y, S, 1);
      for (let x = ((y / 4) % 2) * 5; x < S; x += 10)
        if (R(x, y) < 0.3) {
          g.fillStyle = R(y, x) < 0.5 ? 'rgba(60,25,10,0.12)' : 'rgba(255,200,150,0.10)';
          g.fillRect(x, y + 1, 9, 3);
        }
    }
  // patches of later repair: a rectangle of fresher, paler wall
  for (let k = 0; k < Math.round(6 * o.age); k++) {
    const x = R(k, 11) * S,
      y = R(k, 12) * S,
      w = 20 + R(k, 13) * 60,
      h = 14 + R(k, 14) * 40;
    g.fillStyle = 'rgba(255,235,205,0.16)';
    g.fillRect(x, y, w, h);
    if (o.brick) {
      g.fillStyle = 'rgba(70,40,25,0.10)';
      for (let yy = y; yy < y + h; yy += 3) g.fillRect(x, yy, w, 1);
    }
  }
}
function weatherOver(g, S, P, N, o, seed) {
  const R = (a, b) => hash2(a * 7.31 + seed * 5.7, b * 3.77 + seed * 2.3);
  for (let fy = 0; fy < N; fy++)
    for (let fx = 0; fx < N; fx++) {
      // rain water off the sill: a few dark streaks fading down the wall
      const x = fx * P + 32,
        y = fy * P + 53,
        a = (0.1 + 0.25 * R(fx, fy)) * o.age;
      for (let k = 0; k < 4; k++) {
        const xx = x + (R(fx * 5 + k, fy) - 0.5) * 30,
          w = 2 + R(fx, fy * 5 + k) * 5,
          l = 10 + R(fx + k, fy + k) * 40 * o.age;
        const gr = g.createLinearGradient(0, y, 0, y + l);
        gr.addColorStop(0, `rgba(35,28,20,${a})`);
        gr.addColorStop(1, 'rgba(35,28,20,0)');
        g.fillStyle = gr;
        g.fillRect(xx - w / 2, y, w, l);
      }
    }
  // dirt gathered under each floor line
  for (let fy = 0; fy < N; fy++) {
    const gr = g.createLinearGradient(0, fy * P, 0, fy * P + 14);
    gr.addColorStop(0, `rgba(30,24,18,${0.18 * o.age})`);
    gr.addColorStop(1, 'rgba(30,24,18,0)');
    g.fillStyle = gr;
    g.fillRect(0, fy * P, S, 14);
  }
}
function wallTex(o, seed) {
  const N = 8,
    P = 64,
    S = N * P,
    lit = (fx, fy) => hash2(fx * 7 + seed * 31, fy * 13 + seed * 17) < (o.lit || 0.42);
  const tone = (fx, fy) => LIT[(hash2(fx + seed, fy * 3 + 5) * LIT.length) | 0];
  const paint = (g, emit) => {
    if (emit || !o.age) {
      g.fillStyle = emit ? '#000' : o.wall;
      g.fillRect(0, 0, S, S);
    }
    for (let fy = 0; fy < N; fy++) {
      const y = fy * P;
      if (o.style === 'arched') {
        if (fy % 2) continue;
        for (let fx = 0; fx < N; fx++) {
          const x = fx * P,
            w0 = x + 14,
            w1 = x + 50,
            ar = 18,
            top = y + 10;
          if (emit) {
            for (const [ya, yb2] of [
              [top + ar, top + ar + 34],
              [y + P + 12, y + P + 50]
            ])
              if (lit(fx, fy + (ya > y + P ? 1 : 0))) {
                g.fillStyle = tone(fx, fy);
                g.fillRect(w0 + 3, ya, w1 - w0 - 6, yb2 - ya);
              }
            continue;
          }
          g.fillStyle = o.frame;
          g.fillRect(x, y, 6, 2 * P);
          g.fillRect(x + P - 6, y, 6, 2 * P);
          g.beginPath();
          g.moveTo(w0 - 4, y + 2 * P - 6);
          g.lineTo(w0 - 4, top + ar);
          g.arc(x + 32, top + ar, ar + 4, Math.PI, 0);
          g.lineTo(w1 + 4, y + 2 * P - 6);
          g.closePath();
          g.fill();
          const gr = g.createLinearGradient(0, top, 0, y + 2 * P);
          gr.addColorStop(0, o.glassTop);
          gr.addColorStop(1, o.glass);
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(w0, y + 2 * P - 10);
          g.lineTo(w0, top + ar);
          g.arc(x + 32, top + ar, ar, Math.PI, 0);
          g.lineTo(w1, y + 2 * P - 10);
          g.closePath();
          g.fill();
          g.fillStyle = o.wall;
          g.fillRect(w0, y + P - 4, w1 - w0, 14);
          g.fillStyle = o.frame;
          g.fillRect(w0, y + P + 8, w1 - w0, 3);
          g.fillRect(x + 31, top + ar - 8, 2, 2 * P - ar - 10);
        }
        if (!emit) {
          g.fillStyle = 'rgba(0,0,0,.10)';
          g.fillRect(0, y + 2 * P - 3, S, 3);
        }
      } else if (o.style === 'punched') {
        for (let fx = 0; fx < N; fx++) {
          const x = fx * P;
          if (emit) {
            if (lit(fx, fy)) {
              g.fillStyle = tone(fx, fy);
              g.fillRect(x + 17, y + 12, 30, 38);
            }
            continue;
          }
          const gr = g.createLinearGradient(0, y + 12, 0, y + 50);
          gr.addColorStop(0, o.glassTop);
          gr.addColorStop(1, o.glass);
          g.fillStyle = gr;
          g.fillRect(x + 17, y + 12, 30, 38);
          if (hash2(fx + seed, fy) > 0.6) {
            g.fillStyle = 'rgba(255,232,170,.22)';
            g.fillRect(x + 17, y + 12, 30, 38);
          }
          g.fillStyle = o.frame;
          g.fillRect(x + 31, y + 12, 2, 38);
          g.fillRect(x + 15, y + 50, 34, 3);
        }
        if (!emit) {
          g.fillStyle = 'rgba(0,0,0,.10)';
          g.fillRect(0, y + 61, S, 3);
        }
      } else if (o.style === 'ribs') {
        if (emit) {
          for (let fx = 0; fx < N; fx++)
            if (lit(fx, fy)) {
              g.fillStyle = tone(fx, fy);
              g.fillRect(fx * P, y, P, 58);
            }
          g.fillStyle = '#000';
          for (let x = 0; x < S; x += 32) g.fillRect(x, y, 10, 64);
          continue;
        }
        const gr = g.createLinearGradient(0, y, 0, y + 58);
        gr.addColorStop(0, o.glassTop);
        gr.addColorStop(1, o.glass);
        g.fillStyle = gr;
        g.fillRect(0, y, S, 58);
        g.fillStyle = o.wall;
        g.fillRect(0, y + 58, S, 6);
        g.fillStyle = o.frame;
        for (let x = 0; x < S; x += 32) g.fillRect(x, y, 10, 64);
      } else if (o.style === 'curtain') {
        if (emit) {
          for (let x = 0; x < S; x += 32)
            if (lit(x / 32, fy)) {
              g.fillStyle = tone(x / 32, fy);
              g.fillRect(x, y, 32, 52);
            }
          continue;
        }
        const gr = g.createLinearGradient(0, y, 0, y + 52);
        gr.addColorStop(0, o.glassTop);
        gr.addColorStop(1, o.glass);
        g.fillStyle = gr;
        g.fillRect(0, y, S, 52);
        for (let x = 0; x < S; x += 32) {
          if (hash2(x + seed, fy) > 0.55) {
            g.fillStyle = 'rgba(255,255,255,.10)';
            g.fillRect(x, y, 32, 52);
          }
          g.fillStyle = o.frame;
          g.fillRect(x, y, 2, 64);
        }
      } else {
        if (emit) {
          for (let x = 0; x < S; x += 48)
            if (lit(x / 48, fy)) {
              g.fillStyle = tone(x / 48, fy);
              g.fillRect(x, y + 14, 48, 30);
            }
          g.fillStyle = '#000';
          for (let x = 0; x < S; x += 16) g.fillRect(x, y + 14, 2, 30);
          continue;
        }
        g.fillStyle = o.glass;
        g.fillRect(0, y + 14, S, 30);
        g.fillStyle = o.frame;
        for (let x = 0; x < S; x += 16) g.fillRect(x, y + 14, 2, 30);
        g.fillStyle = 'rgba(0,0,0,.12)';
        g.fillRect(0, y + 61, S, 3);
      }
    }
  };
  const rx = 1 / (N * o.bay),
    ry = 1 / (N * o.fh);
  const day = g => {
    if (o.age) weather(g, S, P, N, o, seed);
    paint(g, false);
    if (o.age) weatherOver(g, S, P, N, o, seed);
  };
  return [canvasTex(S, S, day, rx, ry), canvasTex(S, S, g => paint(g, true), rx, ry)];
}
