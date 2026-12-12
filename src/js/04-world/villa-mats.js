/* ---------- The villa quarter: wall finishes, the garden fresco, lit glass, verdigris ----------
   Four finishes (Pompeian red, marble with porphyry, basalt with bronze screens, ochre with pilasters), each painted
   three ways: G a ground floor (dado, panels, one small high window to a bay), W the same without windows (garden
   walls, party walls, attics) and U the upper floors (two to a tile). Bays are 3.2 m, four to a tile. The glow map
   lights a seeded share of the windows, as wallTex() does. Nothing here is random: rng() is seeded per texture. */
const villaMats = (() => {
  const BAYW = 3.2,
    GFH = 3.6,
    UFH = 3.3;
  const rng = seed => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const FIN = {
    Pomp: { field: '#9a2a22', dado: '#1d181a', line: '#d9b45a', frame: '#e9dcc0', glass: '#232a31' },
    Marb: { field: '#ece6da', dado: '#bdb5a6', line: '#d9b45a', frame: '#f6f1e6', glass: '#27303a', panel: '#5c1f2c' },
    Bas: { field: '#2d2d34', dado: '#202026', line: '#b08d57', frame: '#8a6c40', glass: '#3a2c1c', screen: true },
    Och: { field: '#d6a05c', dado: '#b98347', line: '#f1e6cf', frame: '#f4e8cf', glass: '#2a2d33', pil: true }
  };
  const mat = (map, emissiveMap, k) => {
    const mt = new THREE.MeshLambertMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0 });
    mt.userData.lit = k;
    return mt;
  };
  // the stone or stucco itself: a little mottling, veins on the marble, ashlar joints on the basalt
  const ground = (g, f, name, r, w, h) => {
    g.fillStyle = f.field;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '0,0,0') + ',' + (0.05 * r()).toFixed(3) + ')';
      g.fillRect(r() * w, r() * h, 3 + r() * 22, 2 + r() * 5);
    }
    if (name === 'Marb') {
      g.strokeStyle = 'rgba(150,140,125,0.35)';
      g.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        const y = r() * h;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + 30 * (r() - 0.5), w * 0.6, y + 40 * (r() - 0.5), w, y + 20 * (r() - 0.5));
        g.stroke();
      }
    }
    if (name === 'Bas') {
      g.strokeStyle = 'rgba(0,0,0,0.45)';
      g.lineWidth = 1.5;
      for (let y = 0, k = 0; y < h; y += h / 6, k++) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
        for (let x = (k % 2) * 32; x < w; x += 64) {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x, y + h / 6);
          g.stroke();
        }
      }
    }
  };
  // a bronze lattice screen over a window (the basalt houses)
  const lattice = (g, x, y, w, h, col) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.strokeStyle = col;
    g.lineWidth = 2;
    for (let d = -h; d < w + h; d += 9) {
      g.beginPath();
      g.moveTo(x + d, y);
      g.lineTo(x + d + h, y + h);
      g.moveTo(x + d + h, y);
      g.lineTo(x + d, y + h);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = col;
    g.lineWidth = 3;
    g.strokeRect(x, y, w, h);
  };
  /* the ground floor (512 x 256 for 12.8 x 3.6 m): dado, a framed panel to each bay, a cornice line; with win a small
     high window in each bay, returned so the glow map can light it */
  const paintG = (g, f, name, seed, win) => {
    const r = rng(seed),
      W = 512,
      H = 256,
      py = H / GFH,
      wins = [];
    ground(g, f, name, r, W, H);
    const dy = H - 0.85 * py;
    g.fillStyle = f.dado;
    g.fillRect(0, dy, W, H - dy);
    g.fillStyle = f.line;
    g.fillRect(0, dy - 2, W, 2.5);
    g.fillStyle = name === 'Bas' ? '#3a3a42' : f.frame;
    g.fillRect(0, 0, W, 7);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(0, 7, W, 2);
    for (let k = 0; k < 4; k++) {
      const x0 = k * 128;
      if (f.pil) {
        g.fillStyle = f.line;
        g.fillRect(x0 - 7, 9, 14, H - 9);
        g.fillRect(x0 + 121, 9, 14, H - 9);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(x0 + 7, 9, 2, H - 9);
      }
      if (f.panel) {
        g.fillStyle = f.panel;
        g.fillRect(x0 + 20, 26, 88, dy - 44);
      }
      g.strokeStyle = f.line;
      g.lineWidth = name === 'Marb' ? 2.5 : 1.5;
      g.strokeRect(x0 + 16, 22, 96, dy - 36);
      if (name === 'Pomp') {
        g.strokeRect(x0 + 22, 28, 84, dy - 48);
        g.beginPath();
        g.arc(x0 + 64, (22 + dy - 14) / 2 + 26, 7, 0, 7);
        g.stroke();
      }
      if (win) {
        const ww = f.screen ? 40 : 24,
          wh = f.screen ? 52 : 50,
          wx = x0 + 64 - ww / 2,
          wy = H - (2.25 + wh / py) * py;
        g.fillStyle = f.frame;
        g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        g.fillStyle = f.glass;
        g.fillRect(wx, wy, ww, wh);
        if (f.screen) lattice(g, wx, wy, ww, wh, f.line);
        else {
          g.fillStyle = f.frame;
          g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        }
        wins.push([wx, wy, ww, wh]);
      }
    }
    return wins;
  };
  /* the upper floors (512 x 256 for 12.8 x 6.4 m, two floors): a tall window to each bay with its surround; arched
     and between pilasters on the ochre, behind lattice screens on the basalt, in gold-lined panels on the red */
  const paintU = (g, f, name, seed) => {
    const r = rng(seed),
      W = 512,
      H = 256,
      wins = [];
    ground(g, f, name, r, W, H);
    for (let fl = 0; fl < 2; fl++) {
      const fy = fl * 128;
      g.fillStyle = name === 'Bas' ? '#3a3a42' : f.frame;
      g.fillRect(0, fy, W, 5);
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(0, fy + 5, W, 2);
      for (let k = 0; k < 4; k++) {
        const x0 = k * 128,
          wx = x0 + 42,
          wy = fy + 26,
          ww = 44,
          wh = 70;
        if (f.pil) {
          g.fillStyle = f.line;
          g.fillRect(x0 - 6, fy + 7, 12, 121);
          g.fillRect(x0 + 122, fy + 7, 12, 121);
        }
        if (name === 'Pomp') {
          g.strokeStyle = f.line;
          g.lineWidth = 1.5;
          g.strokeRect(x0 + 14, fy + 14, 100, 104);
        }
        if (f.panel) {
          g.fillStyle = f.panel;
          g.fillRect(x0 + 8, fy + 100, 112, 18);
          g.strokeStyle = f.line;
          g.lineWidth = 1.5;
          g.strokeRect(x0 + 8, fy + 100, 112, 18);
        }
        g.fillStyle = f.frame;
        if (f.pil) {
          g.beginPath();
          g.moveTo(wx - 5, wy + wh + 4);
          g.lineTo(wx - 5, wy + 18);
          g.arc(wx + ww / 2, wy + 18, ww / 2 + 5, Math.PI, 0);
          g.lineTo(wx + ww + 5, wy + wh + 4);
          g.fill();
          g.fillStyle = f.glass;
          g.beginPath();
          g.moveTo(wx, wy + wh);
          g.lineTo(wx, wy + 18);
          g.arc(wx + ww / 2, wy + 18, ww / 2, Math.PI, 0);
          g.lineTo(wx + ww, wy + wh);
          g.fill();
        } else {
          g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
          g.fillRect(wx - 9, wy - 10, ww + 18, 5);
          g.fillStyle = f.glass;
          g.fillRect(wx, wy, ww, wh);
        }
        if (f.screen) lattice(g, wx, wy, ww, wh, f.line);
        else {
          g.fillStyle = f.frame;
          g.fillRect(wx + ww / 2 - 1.5, wy + (f.pil ? 4 : 0), 3, wh - (f.pil ? 4 : 0));
          g.fillRect(wx, wy + 24, ww, 2);
        }
        g.fillStyle = f.frame;
        g.fillRect(wx - 9, wy + wh + 5, ww + 18, 4);
        wins.push([wx, wy + (f.pil ? 6 : 0), ww, wh - (f.pil ? 6 : 0)]);
      }
    }
    return wins;
  };
  // the glow: black, with a seeded share of the windows lit warm (the lattice still shows against the light)
  const glow = (g, wins, seed, share, f) => {
    const r = rng(seed + 77);
    g.fillStyle = '#000';
    g.fillRect(0, 0, 512, 256);
    for (const [x, y, w, h] of wins) {
      if (r() > share) continue;
      g.fillStyle = LIT[(r() * LIT.length) | 0];
      g.fillRect(x, y, w, h);
      if (f.screen) lattice(g, x, y, w, h, '#1a120a');
    }
  };
  // the garden fresco (512 x 256 for 12.8 x 3.4 m): fruit trees, birds and a low lattice fence against a blue-green sky
  const paintFresco = g => {
    const r = rng(5501);
    g.fillStyle = '#3f7f78';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#6fa8a2';
    g.fillRect(0, 0, 512, 70);
    for (let i = 0; i < 300; i++) {
      g.fillStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '0,40,30') + ',' + (0.06 * r()).toFixed(3) + ')';
      g.fillRect(r() * 512, r() * 256, 4 + r() * 20, 2 + r() * 6);
    }
    const greens = ['#1f5a3a', '#2a6b45', '#346f3f', '#1b4d33', '#3d7a4a'];
    for (let i = 0; i < 16; i++) {
      const x = (i + 0.5) * 32 + (r() - 0.5) * 14,
        ht = 70 + r() * 80,
        base = 196,
        rw = 14 + r() * 16;
      g.strokeStyle = '#4a3a22';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(x, base);
      g.lineTo(x + (r() - 0.5) * 6, base - ht * 0.6);
      g.stroke();
      for (let j = 0; j < 5; j++) {
        g.fillStyle = greens[(r() * greens.length) | 0];
        g.beginPath();
        g.ellipse(
          x + (r() - 0.5) * rw,
          base - ht * (0.55 + 0.45 * r()),
          rw * (0.5 + 0.4 * r()),
          10 + r() * 12,
          0,
          0,
          7
        );
        g.fill();
      }
      for (let j = 0; j < 4; j++) {
        g.fillStyle = r() < 0.6 ? '#ff9a3c' : '#f3d36a';
        g.beginPath();
        g.arc(x + (r() - 0.5) * rw * 1.4, base - ht * (0.5 + 0.45 * r()), 2.6, 0, 7);
        g.fill();
      }
      if (r() < 0.4) {
        g.fillStyle = '#f0e6cf';
        g.beginPath();
        g.ellipse(x + 10, base - ht - 4 - r() * 12, 5, 2.4, -0.3, 0, 7);
        g.fill();
      }
    }
    g.fillStyle = '#e8dcc0';
    g.fillRect(0, 196, 512, 46);
    g.strokeStyle = '#b9a47c';
    g.lineWidth = 1.5;
    for (let d = -46; d < 512 + 46; d += 12) {
      g.beginPath();
      g.moveTo(d, 196);
      g.lineTo(d + 46, 242);
      g.moveTo(d + 46, 196);
      g.lineTo(d, 242);
      g.stroke();
    }
    g.fillStyle = '#9a2a22';
    g.fillRect(0, 0, 512, 9);
    g.fillRect(0, 242, 512, 14);
    g.fillStyle = '#d9b45a';
    g.fillRect(0, 9, 512, 2);
    g.fillRect(0, 240, 512, 2);
  };
  // glazing in a bronze grid: grey-blue by day, lit warm from inside at night (one pane of 1.2 m to a tile)
  const paintGlass = lit => g => {
    g.fillStyle = lit ? '#ffd9a0' : '#93aeb6';
    g.fillRect(0, 0, 64, 64);
    if (!lit) {
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.beginPath();
      g.moveTo(8, 56);
      g.lineTo(30, 8);
      g.lineTo(40, 8);
      g.lineTo(18, 56);
      g.fill();
    }
    g.fillStyle = lit ? '#000' : '#5a4428';
    g.fillRect(0, 0, 64, 4);
    g.fillRect(0, 60, 64, 4);
    g.fillRect(0, 0, 4, 64);
    g.fillRect(60, 0, 4, 64);
  };
  // verdigris bronze in standing seams (UVs in metres, a seam every 0.6 m)
  const paintVerd = g => {
    const r = rng(5701);
    g.fillStyle = '#5f9c8a';
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = 'rgba(' + (r() > 0.5 ? '210,240,225' : '20,60,50') + ',' + (0.12 * r()).toFixed(3) + ')';
      g.fillRect(r() * 64, r() * 64, 3 + r() * 10, 6 + r() * 20);
    }
    g.fillStyle = '#3f7566';
    g.fillRect(0, 0, 3, 64);
    g.fillStyle = '#8fc4b2';
    g.fillRect(3, 0, 1.5, 64);
  };
  return m => {
    Object.keys(FIN).forEach((name, i) => {
      const f = FIN[name],
        seed = 5101 + i * 31,
        rx = 1 / (4 * BAYW);
      let wins = [];
      m.wall['v' + name + 'G'] = mat(
        canvasTex(512, 256, g => (wins = paintG(g, f, name, seed, true)), rx, 1 / GFH),
        canvasTex(512, 256, g => glow(g, wins, seed, 0.4, f), rx, 1 / GFH),
        0.9
      );
      m.wall['v' + name + 'W'] = new THREE.MeshLambertMaterial({
        map: canvasTex(512, 256, g => paintG(g, f, name, seed, false), rx, 1 / GFH)
      });
      let winsU = [];
      m.wall['v' + name + 'U'] = mat(
        canvasTex(512, 256, g => (winsU = paintU(g, f, name, seed + 7)), rx, 1 / (2 * UFH)),
        canvasTex(512, 256, g => glow(g, winsU, seed + 7, 0.5, f), rx, 1 / (2 * UFH)),
        0.9
      );
      for (const s of 'GWU') m.bay['v' + name + s] = BAYW;
      m.fh['v' + name + 'G'] = m.fh['v' + name + 'W'] = GFH;
      m.fh['v' + name + 'U'] = UFH;
    });
    m.wall.vFresco = new THREE.MeshLambertMaterial({ map: canvasTex(512, 256, paintFresco, 1 / 12.8, 1 / 3.4) });
    m.bay.vFresco = 3.2;
    m.wall.vGlassW = mat(
      canvasTex(64, 64, paintGlass(false), 1 / 1.2, 1 / 1.2),
      canvasTex(64, 64, paintGlass(true), 1 / 1.2, 1 / 1.2),
      1.0
    );
    m.bay.vGlassW = 1.2;
    m.roof.vGlassRoof = mat(
      canvasTex(64, 64, paintGlass(false), 1 / 1.2, 1 / 1.2),
      canvasTex(64, 64, paintGlass(true), 1 / 1.2, 1 / 1.2),
      0.8
    );
    m.wall.vVerd = m.roof.vVerd = new THREE.MeshLambertMaterial({
      map: canvasTex(64, 64, paintVerd, 1 / 0.6, 1 / 0.6)
    });
  };
})();
