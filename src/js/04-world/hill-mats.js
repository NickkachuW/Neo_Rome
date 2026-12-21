/* ---------- The hill stairs' small buildings and pipes: one painted sheet for everything ----------
   Materials for 07-buildings/71-hill-rooms.js. Plaster, doors, roofs, worn metals, curtains, signs and the insides of the
   street bars are cells of one sheet 1024 px wide (wall.hrA) with a second sheet for what is lit at night, so a whole tile of
   hill costs one draw call, whatever stands in it. W3.mats.hrCells[name] = [u0, v0, u1, v1] of a cell.
   Steam over the pots: hrSteam, points that rise and thin out (the crowd's clock). Nothing here is random. */
function hillMats(m) {
  const SZ = 1024,
    HT = 1280,
    rng = seed => {
      let k = 0;
      return () => hash2(seed * 13.7 + ++k * 0.731, seed * 3.1 + k * 1.917);
    },
    todo = [],
    cells = {};
  // every cell: its name, size, and how it is painted (g the picture, e what shines at night; both start at 0, 0)
  const cell = (name, w, h, paint) => todo.push({ name, w, h, paint });
  const speck = (g, w, h, r, n, a, big) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? '255,240,215' : '25,14,8'},${(a * r()).toFixed(3)})`;
      g.fillRect(r() * w, r() * h, 1 + r() * big, 1 + r() * big);
    }
  };
  const PL = [
    ['#b98a5c', '#7a3a26'],
    ['#9c3a28', '#4f1c14'],
    ['#c9b48c', '#8a5a34'],
    ['#6d7f70', '#3f4c44'],
    ['#b8743e', '#5b2c1c']
  ];
  PL.forEach(([base, dado], i) =>
    cell('wall' + i, 256, 256, (g, e, w, h) => {
      const r = rng(i + 1);
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      speck(g, w, h, r, 900, 0.1, 5);
      g.fillStyle = dado;
      g.fillRect(0, h * 0.7, w, h * 0.3);
      g.fillStyle = 'rgba(240,220,180,0.55)';
      g.fillRect(0, h * 0.7 - 3, w, 2);
      speck(g, w, h, r, 500, 0.12, 4);
      // plaster gone to the brick
      for (let k = 0; k < 4; k++) {
        const x = r() * w,
          y = h * (0.35 + 0.6 * r()),
          R = 12 + r() * 22;
        g.save();
        g.beginPath();
        for (let a = 0; a < 9; a++) {
          const q = R * (0.6 + 0.6 * r());
          g.lineTo(x + Math.cos(a * 0.7) * q, y + Math.sin(a * 0.7) * q * 0.7);
        }
        g.closePath();
        g.fillStyle = '#4a2c20';
        g.fill();
        g.clip();
        for (let yy = y - R * 1.3, n = 0; yy < y + R * 1.3; yy += 5, n++)
          for (let xx = x - R * 1.4 - (n % 2) * 8; xx < x + R * 1.4; xx += 17) {
            g.fillStyle = `rgb(${130 + r() * 35},${66 + r() * 18},${46 + r() * 12})`;
            g.fillRect(xx, yy, 15.8, 3.4);
          }
        g.restore();
      }
      // soot and rain from the eaves
      for (let k = 0; k < 26; k++) {
        const x = r() * w,
          l = h * (0.15 + 0.5 * r()),
          q = g.createLinearGradient(0, 0, 0, l);
        q.addColorStop(0, `rgba(30,20,14,${(0.12 + 0.2 * r()).toFixed(2)})`);
        q.addColorStop(1, 'rgba(30,20,14,0)');
        g.fillStyle = q;
        g.fillRect(x, 0, 2 + r() * 9, l);
      }
    })
  );
  // inside a street bar: lamplit wall, two shelves of jars, ladles, a bronze kettle on a pipe
  cell('inside', 256, 256, (g, e, w, h) => {
    const r = rng(21),
      both = f => {
        f(g, 1);
        f(e, 0.82);
      };
    both((c, k) => {
      const q = c.createRadialGradient(w / 2, h * 0.3, 10, w / 2, h * 0.45, w * 0.75);
      q.addColorStop(0, `rgb(${250 * k},${176 * k},${92 * k})`);
      q.addColorStop(0.5, `rgb(${196 * k},${108 * k},${50 * k})`);
      q.addColorStop(1, `rgb(${92 * k},${42 * k},${20 * k})`);
      c.fillStyle = q;
      c.fillRect(0, 0, w, h);
    });
    const JC = ['#b4582f', '#8f4a24', '#4d7d6b', '#e0cfa8', '#7a5327', '#8f2a1c'];
    for (const y of [h * 0.3, h * 0.52]) {
      for (let x = 14; x < w - 22;) {
        const jw = 12 + r() * 12,
          jh = 18 + r() * 22,
          col = JC[(r() * 6) | 0];
        both((c, k) => {
          c.globalAlpha = k;
          c.fillStyle = col;
          c.beginPath();
          c.ellipse(x + jw / 2, y - jh * 0.4, jw / 2, jh * 0.42, 0, 0, 7);
          c.fill();
          c.fillRect(x + jw * 0.3, y - jh, jw * 0.4, jh * 0.35);
          c.fillStyle = 'rgba(255,225,170,0.5)';
          c.fillRect(x + jw * 0.22, y - jh * 0.6, 2, jh * 0.4);
          c.globalAlpha = 1;
        });
        x += jw + 3 + r() * 8;
      }
      both(c => {
        c.fillStyle = '#4a2a16';
        c.fillRect(6, y, w - 12, 6);
      });
    }
    both(c => {
      c.strokeStyle = '#5b3013';
      c.lineWidth = 3;
      for (let k = 0; k < 6; k++) {
        const x = 40 + k * 34;
        c.beginPath();
        c.moveTo(x, h * 0.55);
        c.lineTo(x, h * 0.63 + r() * 12);
        c.stroke();
        c.fillStyle = '#8a5a28';
        c.beginPath();
        c.arc(x, h * 0.68, 5 + r() * 4, 0, 7);
        c.fill();
      }
    });
  });
  cell('terraR', 256, 256, (g, e, w, h) => {
    const r = rng(31);
    g.fillStyle = '#3d1e14';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32)
      for (let x = 0; x < w; x += 16) {
        const t = r(),
          q = g.createLinearGradient(x, 0, x + 14, 0);
        q.addColorStop(0, `rgb(${110 + t * 30},${52 + t * 18},${34 + t * 10})`);
        q.addColorStop(0.45, `rgb(${178 + t * 34},${92 + t * 26},${60 + t * 16})`);
        q.addColorStop(1, `rgb(${96 + t * 24},${44 + t * 14},${30 + t * 8})`);
        g.fillStyle = q;
        g.fillRect(x, y, 14, 30);
      }
    speck(g, w, h, r, 260, 0.16, 6);
  });
  const metal = (name, w, h, base, hi, spots, ridge) =>
    cell(name, w, h, (g, e) => {
      const r = rng(name.length * 7 + w);
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      for (let k = 0; k < 14; k++) {
        g.fillStyle = k % 3 ? spots : hi;
        g.globalAlpha = 0.12 + 0.3 * r();
        g.beginPath();
        g.ellipse(r() * w, r() * h, 3 + r() * w * 0.2, 2 + r() * h * 0.12, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      speck(g, w, h, r, 90, 0.2, 3);
      if (ridge)
        for (let x = 0; x < w; x += 16) {
          g.fillStyle = 'rgba(15,12,10,0.45)';
          g.fillRect(x, 0, 5, h);
          g.fillStyle = 'rgba(255,240,220,0.18)';
          g.fillRect(x + 8, 0, 3, h);
        }
    });
  metal('tin', 256, 128, '#77706a', '#a59b90', '#8a4a2a', true);
  metal('bronze', 64, 64, '#80582a', '#c08a44', '#4d7d6b');
  metal('green', 64, 64, '#4d7d6b', '#7fb09a', '#6b4a24');
  metal('lead', 64, 64, '#6a6e73', '#93989d', '#4a4a48');
  metal('copper', 64, 64, '#a5582f', '#d88a54', '#4d7d6b');
  metal('iron', 64, 64, '#35312e', '#55504a', '#6a3a22');
  metal('old', 64, 64, '#5d3f22', '#8a6438', '#3c5a4c');
  const plain = (name, col, glow) =>
    cell(name, 32, 32, (g, e) => {
      g.fillStyle = col;
      g.fillRect(0, 0, 32, 32);
      if (glow) {
        e.fillStyle = glow;
        e.fillRect(0, 0, 32, 32);
      }
    });
  plain('red', '#8f2a1c');
  plain('dark', '#1c1714');
  plain('terra', '#b4582f');
  plain('white', '#e6ddca');
  plain('leaf', '#4f6f3a');
  plain('water', '#3f7f8c', '#12262b');
  plain('dial', '#f0dca8', '#ffb968');
  plain('bulb', '#fff1c9', '#ffd9a0');
  plain('ember', '#d98a3c', '#c8742c');
  // boarded doors with bronze straps and a small grille
  ['#6b4a30', '#3f5f52'].forEach((col, i) =>
    cell('door' + i, 128, 256, (g, e, w, h) => {
      const r = rng(51 + i);
      g.fillStyle = '#20150e';
      g.fillRect(0, 0, w, h);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = col;
        g.globalAlpha = 0.72 + 0.28 * r();
        g.fillRect(6 + k * 19.5, 6, 18, h - 10);
      }
      g.globalAlpha = 1;
      speck(g, w, h, r, 260, 0.18, 5);
      for (const y of [0.16, 0.5, 0.84]) {
        g.fillStyle = '#7a5327';
        g.fillRect(6, h * y, w - 12, 12);
        for (let x = 14; x < w - 8; x += 20) {
          g.fillStyle = '#d0a052';
          g.beginPath();
          g.arc(x, h * y + 6, 3, 0, 7);
          g.fill();
        }
      }
      for (const [c, a] of [
        [g, '#c98a40'],
        [e, '#e09040']
      ]) {
        c.fillStyle = a;
        c.fillRect(w / 2 - 17, h * 0.27, 34, 34);
        c.fillStyle = '#0d0805';
        for (const d of [0, 11, 22]) {
          c.fillRect(w / 2 - 17 + d + 4, h * 0.27, 4, 34);
          c.fillRect(w / 2 - 17, h * 0.27 + d + 4, 34, 4);
        }
      }
      g.strokeStyle = '#d0a052';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(w * 0.8, h * 0.56, 9, 0, 7);
      g.stroke();
    })
  );
  // a small window with open shutters, someone's lamp behind it
  cell('window', 128, 128, (g, e, w, h) => {
    g.fillStyle = '#3a2416';
    g.fillRect(0, 0, w, h);
    for (const x of [4, w - 30]) {
      g.fillStyle = '#4d6a5d';
      g.fillRect(x, 6, 26, h - 12);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (let y = 12; y < h - 10; y += 10) g.fillRect(x + 3, y, 20, 3);
    }
    for (const [c, k] of [
      [g, 0.75],
      [e, 1]
    ]) {
      const q = c.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, `rgb(${255 * k},${196 * k},${110 * k})`);
      q.addColorStop(1, `rgb(${190 * k},${104 * k},${46 * k})`);
      c.fillStyle = q;
      c.fillRect(34, 12, w - 68, h - 24);
      c.fillStyle = '#23140b';
      c.fillRect(w / 2 - 2, 12, 4, h - 24);
      c.fillRect(34, h * 0.45, w - 68, 4);
      c.fillRect(38, h * 0.72, 12, 18); // a jar on the sill
    }
  });
  cell('wood', 128, 128, (g, e, w, h) => {
    const r = rng(61);
    g.fillStyle = '#6b4a30';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = `rgba(${r() > 0.5 ? '160,118,76' : '34,20,10'},${(0.3 * r()).toFixed(2)})`;
      g.fillRect(0, y, w, 1 + r() * 2);
    }
    g.fillStyle = 'rgba(20,12,6,0.6)';
    for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2);
  });
  // a paper lantern
  cell('lantern', 128, 128, (g, e, w, h) => {
    for (const [c, k] of [
      [g, 1],
      [e, 1]
    ]) {
      const q = c.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#c2331a');
      q.addColorStop(0.5, k ? '#ff7a3a' : '#e0502a');
      q.addColorStop(1, '#b02a14');
      c.fillStyle = q;
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(70,10,4,0.5)';
      for (let y = 0; y < h; y += 14) c.fillRect(0, y, w, 2);
    }
  });
  ['#b5472e', '#d9a441', '#e9dcc3', '#4d6a63', '#8c3b3b'].forEach((col, i) =>
    cell('cloth' + i, 128, 128, (g, e, w, h) => {
      const r = rng(71 + i);
      g.fillStyle = col;
      g.fillRect(0, 0, w, h);
      for (let k = 0; k < 7; k++) {
        const x = r() * w,
          q = g.createLinearGradient(x, 0, x + 22, 0);
        q.addColorStop(0, 'rgba(20,10,6,0)');
        q.addColorStop(0.5, 'rgba(20,10,6,0.3)');
        q.addColorStop(1, 'rgba(255,240,210,0.12)');
        g.fillStyle = q;
        g.fillRect(x, 0, 22, h);
      }
      g.fillStyle = i === 2 ? '#8c3b3b' : '#e9dcc3';
      g.globalAlpha = 0.75;
      g.fillRect(0, h * 0.8, w, 6);
      g.globalAlpha = 1;
      speck(g, w, h, r, 80, 0.16, 5);
    })
  );
  // the names over the fronts, and the upright signs
  const letter = (c, t, w, h, up, bg, fg) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = fg;
    c.lineWidth = 3;
    c.strokeRect(5, 5, w - 10, h - 10);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (up) {
      const st = h / (t.length + 0.6);
      c.font = `bold ${Math.min(44, st * 0.86)}px Georgia, serif`;
      [...t].forEach((q, i) => c.fillText(q, w / 2, st * (i + 0.8)));
    } else {
      let f = 42;
      do c.font = `bold ${--f}px Georgia, serif`;
      while (c.measureText(t).width > w - 26);
      c.fillText(t, w / 2, h / 2 + 2);
    }
  };
  HSTAIR.names.forEach((t, i) =>
    cell('name' + i, 256, 64, (g, e, w, h) => {
      const bar = i < 6;
      letter(g, t, w, h, false, bar ? '#2a0f0a' : '#16241f', bar ? '#ffb45c' : '#e8c890');
      letter(e, t, w, h, false, '#100402', bar ? '#ff9a44' : '#7a6038');
    })
  );
  ['OLLA', 'IVS', 'PVLS', 'BIBE'].forEach((t, i) =>
    cell('blade' + i, 64, 256, (g, e, w, h) => {
      letter(g, t, w, h, true, '#8c1f12', '#ffe0a8');
      letter(e, t, w, h, true, '#5a1008', '#ffd08a');
    })
  );
  // lay the cells out in rows, tallest first
  const mk = () => {
      const c = document.createElement('canvas');
      c.width = SZ;
      c.height = HT;
      const g = c.getContext('2d');
      return [c, g];
    },
    [cm, gm] = mk(),
    [ce, ge] = mk();
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, SZ, HT);
  todo.sort((a, b) => b.h - a.h || b.w - a.w);
  let x = 0,
    y = 0,
    row = 0;
  for (const c of todo) {
    if (x + c.w > SZ) {
      x = 0;
      y += row;
      row = 0;
    }
    if (y + c.h > HT) console.warn('Neo Rome: the hill sheet is full at', c.name);
    row = Math.max(row, c.h);
    for (const g of [gm, ge]) {
      g.save();
      g.beginPath();
      g.rect(x, y, c.w, c.h);
      g.clip();
      g.translate(x, y);
    }
    c.paint(gm, ge, c.w, c.h);
    gm.restore();
    ge.restore();
    const p = c.w < 64 ? 8 : 2.5; // keep clear of the neighbours
    cells[c.name] = [(x + p) / SZ, 1 - (y + c.h - p) / HT, (x + c.w - p) / SZ, 1 - (y + p) / HT];
    x += c.w;
  }
  const tex = c => {
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = W3.renderer.capabilities.getMaxAnisotropy();
    return t;
  };
  m.hrCells = cells;
  m.wall.hrA = new THREE.MeshLambertMaterial({
    map: tex(cm),
    emissiveMap: tex(ce),
    emissive: 0xffffff,
    emissiveIntensity: 0
  });
  m.wall.hrA.userData.lit = 1.15;
  m.hrSteam = new THREE.ShaderMaterial({
    uniforms: { uTime: CROWD_U.uTime, uOn: CONE_U.uOn, uFogK: HOLO_SU.uFogK, uH: { value: 900 } },
    vertexShader: `attribute float aS; uniform float uTime; uniform float uH; varying float vA; varying float vD;
      void main() {
        float f = fract(uTime * 0.16 + aS);
        vec3 p = position + vec3(sin(f * 5.0 + aS * 40.0) * 0.12 * f, f * 1.3, cos(f * 4.0 + aS * 31.0) * 0.12 * f);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vD = length(mv.xyz); vA = sin(3.1416 * f) * smoothstep(70.0, 30.0, vD);
        gl_Position = projectionMatrix * mv; gl_PointSize = clamp((0.22 + 0.6 * f) * uH / vD, 1.0, 220.0);
      }`,
    fragmentShader: `uniform float uOn; uniform float uFogK; varying float vA; varying float vD;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 1.6) * 0.34 * vA * exp(-uFogK * vD);
        gl_FragColor = vec4(mix(vec3(0.93, 0.91, 0.87), vec3(0.62, 0.40, 0.26), uOn), a);
      }`,
    transparent: true,
    depthWrite: false
  });
}
