/* ---------- Rome round 2: the new facades (base walls, upper tiers, tops, ground floors) ----------
   Ported from the approved drawings (tools/city2/audit/r2/proposals/js/draw.js: B1 B3 B5 B6, T1 T2 T3 T4, P1 P2, G1 G3).
   The drawing code is kept as drawn, inside this scope so its short helper names cannot clash with the game's globals.
   Walls are painted 8 bays x 8 floors to a 512 px tile, like wallTex(); the ground floors (drawn 512 x 256, two shops)
   are a two-bay tile of 7.2 x 4.8 m: the drawing fills the lower 3.6 m at its own proportions, the wall goes on above.
   Night glow: while a design paints, the windows (glass()), warm lit fills, lamps and neon tubes it draws are recorded;
   the emissive map is then painted black with those lit, plus a share of the dark windows (seeded, never Math.random). */
const facadesR2 = (() => {
  let REC = null;
  const fresh = () => ({ glass: [], warm: [], dots: [], neon: [], arch: null, clip: null, lastArc: null });
  const WARM = /^rgba\(255, (1[89]\d|2[01]\d), (1[0-5]\d)/;
  // a 2D context that records what the drawing does, so the glow map can light the same windows
  const spy = g =>
    new Proxy(g, {
      get(t, k) {
        if (k === 'fillRect')
          return (x, y, w, h) => {
            if (WARM.test(String(t.fillStyle))) REC.warm.push([x, y, w, h, REC.clip]);
            t.fillRect(x, y, w, h);
          };
        if (k === 'beginPath')
          return () => {
            REC.lastArc = null;
            t.beginPath();
          };
        if (k === 'arc')
          return (...a) => {
            REC.lastArc = a;
            t.arc(...a);
          };
        if (k === 'fill')
          return (...a) => {
            const s = String(t.fillStyle);
            if (REC.lastArc && (WARM.test(s) || s === '#ffcf85')) REC.dots.push(REC.lastArc.slice(0, 3));
            t.fill(...a);
          };
        if (k === 'clip')
          return (...a) => {
            REC.clip = REC.arch;
            t.clip(...a);
          };
        if (k === 'restore')
          return () => {
            REC.clip = null;
            t.restore();
          };
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
      set(t, k, v) {
        t[k] = v;
        return true;
      }
    });
  const B = 64,
    FL = 64;
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shade(hex, k) {
    // k<0 darker, k>0 lighter
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16,
      g = (n >> 8) & 255,
      b = n & 255;
    const f = c => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }
  function mottle(g, x, y, w, h, col, r, n = 60, a = 0.08, s = 40) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < n; i++) {
      const cx = x + r() * w,
        cy = y + r() * h,
        rad = s * (0.4 + r()),
        c = r() < 0.5 ? '255,255,255' : '0,0,0',
        al = a * r();
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      rg.addColorStop(0, `rgba(${c},${al})`);
      rg.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = rg;
      g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    speck(g, x, y, w, h, r, (w * h) / 60, 0.12);
  }
  function speck(g, x, y, w, h, r, n, a) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`;
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
    }
  }
  // the ground of a brick wall, a little uneven; the bricks themselves are laid on by the shader (roman-brick.js)
  function bricks(g, x, y, w, h, col, mortar, r, bw = 13, bh = 5) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    for (let j = 0, yy = y; yy < y + h; j++, yy += bh) {
      for (let xx = x - (j % 2 ? bw / 2 : 0); xx < x + w; xx += bw) {
        const k = (r() - 0.5) * 0.07;
        g.fillStyle = shade(col, k);
        g.fillRect(xx, yy, bw, bh);
      }
    }
  }
  function glass(g, x, y, w, h, r, o = {}) {
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, o.top || '#66727d');
    gr.addColorStop(0.45, o.mid || '#353c45');
    gr.addColorStop(1, o.bot || '#22262c');
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    const lit = !!(o.lit && r() < o.lit);
    REC.glass.push([x, y, w, h, lit, o.mull !== false, REC.clip]);
    if (lit) {
      g.fillStyle = `rgba(255,196,120,${0.35 + r() * 0.3})`;
      g.fillRect(x, y + h * 0.3, w, h * 0.7);
    }
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.beginPath();
    g.moveTo(x, y + h * 0.65);
    g.lineTo(x + w * 0.6, y);
    g.lineTo(x + w * 0.85, y);
    g.lineTo(x, y + h * 0.95);
    g.fill();
    if (o.mull !== false) {
      g.fillStyle = o.frame || '#e9e0cc';
      g.fillRect(x + w / 2 - 1, y, 2, h);
      if (h > 30) g.fillRect(x, y + h * 0.33, w, 2);
    }
    if (o.border !== false) {
      g.strokeStyle = o.frame || '#e9e0cc';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
  function archPath(g, x, y, w, h) {
    REC.arch = [x, y, w, h];
    const rr = w / 2;
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + rr);
    g.arc(x + rr, y + rr, rr, Math.PI, 0);
    g.lineTo(x + w, y + h);
    g.closePath();
  }
  function archGlass(g, x, y, w, h, r, o = {}) {
    g.save();
    archPath(g, x, y, w, h);
    g.clip();
    glass(g, x, y, w, h, r, Object.assign({ border: false }, o));
    g.restore();
    g.strokeStyle = o.frame || '#e9e0cc';
    g.lineWidth = 2;
    archPath(g, x + 1, y + 1, w - 2, h - 1);
    g.stroke();
  }
  function sill(g, x, y, w, col) {
    g.fillStyle = col;
    g.fillRect(x - 3, y, w + 6, 3);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(x - 3, y + 3, w + 6, 1.5);
  }
  function streaks(g, x, y, w, h, r, n = 6, a = 0.12) {
    for (let i = 0; i < n; i++) {
      const sx = x + r() * w,
        sw = 1 + r() * 2.5,
        sh = h * (0.3 + r() * 0.7);
      const gr = g.createLinearGradient(0, y, 0, y + sh);
      gr.addColorStop(0, `rgba(40,32,24,${a})`);
      gr.addColorStop(1, 'rgba(40,32,24,0)');
      g.fillStyle = gr;
      g.fillRect(sx, y, sw, sh);
    }
  }
  function plant(g, x, y, w, r) {
    g.fillStyle = '#8a4a2c';
    g.fillRect(x, y - 5, w, 5);
    for (let i = 0; i < w / 2; i++) {
      g.fillStyle = ['#4f6b33', '#3d5a2a', '#6a8a3e', '#c0423a'][(r() * (r() < 0.15 ? 4 : 3)) | 0];
      g.beginPath();
      g.arc(x + r() * w, y - 5 - r() * 7, 1.5 + r() * 2, 0, 7);
      g.fill();
    }
  }
  function railing(g, x, y, w, h, col = '#2a2522') {
    g.fillStyle = col;
    g.fillRect(x, y, w, 2);
    g.fillRect(x, y + h - 1, w, 1.5);
    for (let xx = x + 2; xx < x + w; xx += 3) g.fillRect(xx, y, 1, h);
    g.strokeStyle = col;
    g.lineWidth = 0.8;
    for (let xx = x + 6; xx < x + w - 4; xx += 12) {
      g.beginPath();
      g.arc(xx, y + h / 2, h / 4, 0, 7);
      g.stroke();
    }
  }
  function text(g, s, x, y, size, col, font = 'Georgia, serif', align = 'center', maxW) {
    g.font = `bold ${size}px ${font}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = col;
    if (maxW) {
      const w = g.measureText(s).width;
      if (w > maxW) {
        g.save();
        g.translate(x, y);
        g.scale(maxW / w, 1);
        g.fillText(s, 0, 0);
        g.restore();
        return;
      }
    }
    g.fillText(s, x, y);
  }
  function neonLine(g, pts, col, w = 2.5) {
    REC.neon.push([pts, col, w]);
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const [lw, a] of [
      [w * 5, 0.12],
      [w * 2.5, 0.25],
      [w, 1]
    ]) {
      g.strokeStyle = col;
      g.globalAlpha = a;
      g.lineWidth = lw;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = '#fff3e0';
    g.lineWidth = w * 0.4;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  }
  const P = {};
  const TR = ['PISTOR', 'VINVM', 'TONSTRINA', 'SARTOR', 'MEDICVS', 'THERMOPOLIVM'];
  P.B1 = {
    name: 'Rusticated palazzo',
    group: 'base',
    note: 'Grooved stone, pediments alternate triangle / curve, brackets under the sills.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#dccdaf', r, 50, 0.06);
      for (let y = 0; y < 512; y += 16) {
        g.fillStyle = 'rgba(90,70,45,0.28)';
        g.fillRect(0, y, 512, 1.5);
        g.fillStyle = 'rgba(255,255,255,0.25)';
        g.fillRect(0, y + 1.5, 512, 1);
      }
      for (let f = 0; f < 8; f++) {
        const y0 = f * FL;
        g.fillStyle = '#eadfc8';
        g.fillRect(0, y0 + FL - 6, 512, 5);
        g.fillStyle = 'rgba(0,0,0,0.2)';
        g.fillRect(0, y0 + FL - 1, 512, 1);
        for (let b = 0; b < 8; b++) {
          const x = b * B + 21,
            y = y0 + 16,
            w = 22,
            h = 34;
          g.fillStyle = '#efe6d2';
          g.fillRect(x - 5, y - 3, w + 10, h + 6);
          glass(g, x, y, w, h, r, { lit: 0.1 });
          sill(g, x - 2, y + h + 1, w + 4, '#f2eadb');
          g.fillStyle = '#d6c8aa';
          g.fillRect(x + 2, y + h + 5, 3, 4);
          g.fillRect(x + w - 5, y + h + 5, 3, 4);
          g.fillStyle = '#f2eadb';
          g.strokeStyle = 'rgba(80,60,40,0.4)';
          if ((b + f) % 2) {
            g.beginPath();
            g.moveTo(x - 7, y - 4);
            g.lineTo(x + w / 2, y - 13);
            g.lineTo(x + w + 7, y - 4);
            g.closePath();
            g.fill();
            g.stroke();
          } else {
            g.beginPath();
            g.moveTo(x - 7, y - 4);
            g.quadraticCurveTo(x + w / 2, y - 16, x + w + 7, y - 4);
            g.closePath();
            g.fill();
            g.stroke();
          }
        }
      }
      streaks(g, 0, 0, 512, 512, r, 30, 0.07);
    }
  };
  P.B3 = {
    name: 'Brick with travertine bands',
    group: 'base',
    note: 'Two-floor rhythm: big arched windows, then small square ones; stone band every two floors.',
    draw(g, r) {
      bricks(g, 0, 0, 512, 512, '#a6573a', '#c9a88a', r);
      for (let f = 0; f < 8; f++) {
        const y0 = f * FL;
        if (f % 2 === 0) {
          g.fillStyle = '#e4d7bb';
          g.fillRect(0, y0 + FL - 8, 512, 8);
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(0, y0 + FL, 512, 1.5);
          for (let b = 0; b < 4; b++) {
            const x = b * 128 + 44,
              y = y0 + 8,
              w = 40,
              h = 46;
            g.fillStyle = '#e4d7bb';
            archPath(g, x - 6, y - 6, w + 12, h + 6);
            g.fill();
            for (let k = 0; k < 9; k++) {
              const a = Math.PI + (k / 8) * Math.PI;
              g.strokeStyle = 'rgba(110,80,50,0.45)';
              g.lineWidth = 1;
              g.beginPath();
              g.moveTo(x + w / 2 + Math.cos(a) * (w / 2), y + w / 2 + Math.sin(a) * (w / 2));
              g.lineTo(x + w / 2 + Math.cos(a) * (w / 2 + 6), y + w / 2 + Math.sin(a) * (w / 2 + 6));
              g.stroke();
            }
            archGlass(g, x, y, w, h, r, { lit: 0.15, frame: '#efe5d0' });
          }
        } else {
          for (let b = 0; b < 8; b++) {
            const x = b * B + 22,
              y = y0 + 18,
              w = 20,
              h = 26;
            g.fillStyle = '#e4d7bb';
            g.fillRect(x - 4, y - 6, w + 8, 5);
            glass(g, x, y, w, h, r, { lit: 0.12, frame: '#efe5d0' });
            sill(g, x, y + h, w, '#e4d7bb');
          }
        }
      }
      streaks(g, 0, 0, 512, 512, r, 20, 0.08);
    }
  };
  P.B5 = {
    name: 'Loggia house',
    group: 'base',
    note: 'Uneven bays: a deep loggia with two columns, then two windows and a pier. Breaks the even grid.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#cbbf9f', r, 60, 0.07);
      for (let f = 0; f < 8; f++) {
        const y0 = f * FL;
        g.fillStyle = '#e2d8c0';
        g.fillRect(0, y0 + FL - 6, 512, 6);
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(0, y0 + FL, 512, 1.5);
        for (const ox of [0, 256]) {
          const lx = ox + 8,
            lw = 104,
            ly = y0 + 6,
            lh = 52; // loggia
          const lit = r() < 0.35;
          const gr = g.createLinearGradient(0, ly, 0, ly + lh);
          gr.addColorStop(0, '#1f1b18');
          gr.addColorStop(1, lit ? '#6b4426' : '#3a312a');
          g.fillStyle = gr;
          g.fillRect(lx, ly, lw, lh);
          if (lit) {
            g.fillStyle = 'rgba(255,190,110,0.8)';
            g.beginPath();
            g.arc(lx + lw / 2, ly + 8, 3, 0, 7);
            g.fill();
          }
          glass(g, lx + 20, ly + 14, 22, lh - 14, r, { lit: 0.3, frame: '#5a4a3c' });
          glass(g, lx + 62, ly + 14, 22, lh - 14, r, { lit: 0.3, frame: '#5a4a3c' });
          for (const cx of [lx + lw / 3, lx + (2 * lw) / 3]) {
            const cg = g.createLinearGradient(cx - 4, 0, cx + 4, 0);
            cg.addColorStop(0, '#bfb193');
            cg.addColorStop(0.5, '#f2ead6');
            cg.addColorStop(1, '#a99c7f');
            g.fillStyle = cg;
            g.fillRect(cx - 4, ly + 4, 8, lh - 4);
            g.fillStyle = '#efe6d0';
            g.fillRect(cx - 6, ly + 2, 12, 4);
          }
          g.fillStyle = '#efe6d0';
          g.fillRect(lx, ly, lw, 4);
          railing(g, lx, ly + lh - 14, lw, 13, '#3a3430');
          if (r() < 0.5) plant(g, lx + 4, ly + lh - 1, 14, r);
          for (const wx of [ox + 132, ox + 180]) {
            const y = y0 + 14;
            glass(g, wx, y, 22, 36, r, { lit: 0.12 });
            g.fillStyle = '#e8dec8';
            g.fillRect(wx - 4, y - 4, 30, 3);
            sill(g, wx, y + 36, 22, '#e8dec8');
          }
        }
      }
      streaks(g, 0, 0, 512, 512, r, 22, 0.08);
    }
  };
  P.B6 = {
    name: 'Opus reticulatum',
    group: 'base',
    note: 'Old Roman diamond-net tufa with brick bands and corners, narrow arched windows. For the old town.',
    draw(g, r) {
      g.fillStyle = '#9d927c';
      g.fillRect(0, 0, 512, 512);
      const s = 9;
      for (let j = -2; j < 512 / s + 2; j++)
        for (let i = -2; i < 512 / s + 2; i++) {
          const cx = i * s * 2 + (j % 2 ? s : 0),
            cy = j * s;
          const k = (r() - 0.5) * 0.25;
          g.fillStyle = shade(r() < 0.15 ? '#a89a7a' : '#c4b896', k);
          g.beginPath();
          g.moveTo(cx, cy - s + 1);
          g.lineTo(cx + s - 1, cy);
          g.lineTo(cx, cy + s - 1);
          g.lineTo(cx - s + 1, cy);
          g.fill();
        }
      for (let f = 0; f < 8; f += 2) bricks(g, 0, f * FL + FL - 12, 512, 12, '#a65a3a', '#c4ad90', r, 13, 4);
      for (let f = 0; f < 8; f++)
        for (let b = 0; b < 8; b++) {
          const x = b * B + 25,
            y = f * FL + 12,
            w = 14,
            h = 34;
          bricks(g, x - 6, y - 6, w + 12, h + 8, '#a65a3a', '#c4ad90', r, 7, 4);
          g.fillStyle = '#a65a3a';
          archPath(g, x - 4, y - 4, w + 8, h + 4);
          g.fill();
          archGlass(g, x, y, w, h, r, { lit: 0.1, frame: '#3a2e26', mull: false });
        }
      for (let i = 0; i < 6; i++) {
        g.fillStyle = 'rgba(70,80,40,0.25)';
        g.beginPath();
        g.ellipse(r() * 512, 470 + r() * 40, 30 + r() * 30, 12, 0, 0, 7);
        g.fill();
      }
      streaks(g, 0, 0, 512, 512, r, 40, 0.1);
    }
  };
  P.T1 = {
    name: 'Terracotta fins',
    group: 'tier',
    note: 'Vertical terracotta rods over dark glass, travertine slab at every floor. Modern but warm.',
    draw(g, r) {
      for (let f = 0; f < 8; f++) {
        const y0 = f * FL;
        glass(g, 0, y0, 512, FL, r, { mull: false, border: false, top: '#5c5a58', mid: '#2e2c2b', bot: '#1e1c1b' });
        for (let x = 0; x < 512; x += 16)
          if (r() < 0.25) {
            g.fillStyle = `rgba(255,190,120,${0.25 + r() * 0.3})`;
            g.fillRect(x, y0 + 14, 16, 44);
          }
      }
      for (let x = 2; x < 512; x += x % 64 < 32 ? 9 : 14) {
        const cg = g.createLinearGradient(x, 0, x + 5, 0);
        cg.addColorStop(0, '#9b4f33');
        cg.addColorStop(0.45, '#d58a63');
        cg.addColorStop(1, '#8a4329');
        g.fillStyle = cg;
        g.fillRect(x, 0, 5, 512);
      }
      for (let f = 0; f < 8; f++) {
        const y0 = f * FL;
        g.fillStyle = '#e6dcc6';
        g.fillRect(0, y0, 512, 7);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(0, y0 + 7, 512, 3);
      }
    }
  };
  P.T2 = {
    name: 'Square arcade (EUR style)',
    group: 'tier',
    note: 'Every bay a deep travertine arch, glass set far back in shadow. Roman, but 20th-century.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#eee8da', r, 40, 0.05);
      for (let f = 0; f < 8; f++)
        for (let b = 0; b < 8; b++) {
          const x = b * B + 9,
            y = f * FL + 6,
            w = 46,
            h = 56;
          g.fillStyle = '#5b5248';
          archPath(g, x, y, w, h);
          g.fill();
          g.save();
          archPath(g, x, y, w, h);
          g.clip();
          glass(g, x + 7, y + 14, w - 14, h - 14, r, { lit: 0.22, frame: '#3a3530' });
          g.fillStyle = 'rgba(0,0,0,0.45)';
          g.fillRect(x, y, 7, h);
          g.beginPath();
          g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
          g.lineTo(x + w, y + 12);
          g.lineTo(x, y + 12);
          g.fill();
          g.restore();
          g.strokeStyle = 'rgba(120,105,85,0.6)';
          g.lineWidth = 1.5;
          archPath(g, x, y, w, h);
          g.stroke();
          g.fillStyle = '#ddd5c2';
          g.fillRect(x, y + h - 3, w, 3);
        }
      streaks(g, 0, 0, 512, 512, r, 16, 0.05);
    }
  };
  P.T3 = {
    name: 'Brick razionalismo',
    group: 'tier',
    note: 'Long ribbon windows in brick with stone sill bands, a glass-block stair shaft every 12 m.',
    draw(g, r) {
      bricks(g, 0, 0, 512, 512, '#b0603f', '#d0b195', r);
      for (const sx of [96, 352]) {
        for (let y = 0; y < 512; y += 8)
          for (let x = sx; x < sx + 32; x += 8) {
            g.fillStyle = shade('#a9bcc0', (r() - 0.5) * 0.2);
            g.fillRect(x + 0.5, y + 0.5, 7, 7);
            if (r() < 0.2) {
              g.fillStyle = 'rgba(255,210,150,0.35)';
              g.fillRect(x, y, 8, 8);
            }
          }
        g.fillStyle = '#e6dcc6';
        g.fillRect(sx - 4, 0, 4, 512);
        g.fillRect(sx + 32, 0, 4, 512);
      }
      for (let f = 0; f < 8; f++) {
        const y0 = f * FL + 20;
        for (const [a, b2] of [
          [8, 88],
          [136, 344],
          [392, 504]
        ]) {
          glass(g, a, y0, b2 - a, 24, r, { mull: false, border: false });
          for (let x = a; x < b2; x += 16) {
            g.fillStyle = '#e8e0cc';
            g.fillRect(x, y0, 2, 24);
            if (r() < 0.15) {
              g.fillStyle = 'rgba(255,200,130,0.4)';
              g.fillRect(x + 2, y0 + 4, 14, 20);
            }
          }
          g.fillStyle = '#e8e0cc';
          g.fillRect(a, y0 - 2, b2 - a, 2);
        }
        g.fillStyle = '#e6dcc6';
        g.fillRect(0, y0 + 24, 512, 6);
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.fillRect(0, y0 + 30, 512, 2);
      }
    }
  };
  P.T4 = {
    name: 'Neon cornice stucco',
    group: 'tier',
    note: 'Dark red stucco, slender paired windows, a sunset neon tube under every cornice. Built for night.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#7f3a2a', r, 60, 0.08);
      for (let f = 0; f < 8; f++) {
        const y0 = f * FL;
        g.fillStyle = '#c99a78';
        g.fillRect(0, y0, 512, 5);
        g.fillStyle = 'rgba(0,0,0,0.45)';
        g.fillRect(0, y0 + 5, 512, 3);
        neonLine(
          g,
          [
            [0, y0 + 10],
            [512, y0 + 10]
          ],
          f % 3 === 1 ? '#ff7a1a' : '#ff3a1e',
          1.6
        );
        for (let b = 0; b < 8; b++) {
          const x = b * B + 18;
          for (const dx of [0, 16]) glass(g, x + dx, y0 + 18, 11, 40, r, { lit: 0.2, frame: '#c99a78', mull: false });
        }
        if (r() < 0.6) {
          const ax = ((r() * 8) | 0) * B + 46,
            ay = y0 + 46;
          g.fillStyle = '#b9b6ae';
          g.fillRect(ax, ay, 16, 11);
          g.strokeStyle = '#6d6a64';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(ax + 8, ay + 5.5, 4, 0, 7);
          g.stroke();
          g.fillStyle = 'rgba(40,30,25,0.3)';
          g.fillRect(ax + 6, ay + 11, 2, 14);
        }
      }
      streaks(g, 0, 0, 512, 512, r, 24, 0.1);
    }
  };
  P.G1 = {
    name: 'Taberna row',
    group: 'ground',
    w: 512,
    h: 256,
    note: 'Square shop openings with folding wooden shutters, a painted sign band with the trade in Latin, iron lamps.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 256, '#dccdb0', r, 40, 0.06);
      for (let y = 0; y < 256; y += 32) {
        g.fillStyle = 'rgba(90,70,45,0.25)';
        g.fillRect(0, y, 512, 1.5);
      }
      for (const [i, x] of [
        [0, 20],
        [1, 276]
      ]) {
        const w = 216,
          y = 70,
          h = 170;
        g.fillStyle = ['#8a2a26', '#2c4f6a'][i];
        g.fillRect(x, 26, w, 34);
        g.strokeStyle = '#e8d6a8';
        g.lineWidth = 2;
        g.strokeRect(x + 3, 29, w - 6, 28);
        text(g, TR[i + 2 * ((r() * 2) | 0)], x + w / 2, 44, 20, '#f2e2b8', 'Georgia, serif', 'center', w - 20);
        g.fillStyle = '#4b3324';
        g.fillRect(x, y, w, h);
        const gr = g.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, '#3a2a1c');
        gr.addColorStop(1, '#c08850');
        g.fillStyle = gr;
        g.fillRect(x + 50, y + 6, w - 100, h - 6);
        for (let s = 0; s < 4; s++) {
          g.fillStyle = shade('#6a4a30', (r() - 0.5) * 0.2);
          g.fillRect(x + 50 + s * 29 + 2, y + 30 + r() * 30, 24, 10);
          g.fillStyle = ['#c84a2a', '#e8c25a', '#7a9a4a', '#eee'][s];
          g.fillRect(x + 54 + s * 29, y + 24 + r() * 30, 8, 6);
        }
        g.fillStyle = '#d8ccb4';
        g.fillRect(x + 50, y + h - 46, w - 100, 46);
        g.fillStyle = 'rgba(0,0,0,0.15)';
        for (let k = 0; k < 6; k++) g.fillRect(x + 50 + r() * (w - 110), y + h - 44 + r() * 40, 10, 4);
        for (const [sx, sw] of [
          [x + 4, 46],
          [x + w - 50, 46]
        ]) {
          for (let k = 0; k < 3; k++) {
            g.fillStyle = shade('#7a4e2e', k % 2 ? -0.12 : 0.05);
            g.fillRect(sx + k * 15, y + 4, 14, h - 4);
            g.fillStyle = 'rgba(0,0,0,0.25)';
            g.fillRect(sx + k * 15 + 2, y + 20, 10, 1);
            g.fillRect(sx + k * 15 + 2, y + h / 2, 10, 1);
          }
        }
        g.fillStyle = '#e8dcc2';
        g.fillRect(x - 6, y - 6, w + 12, 6);
        g.fillRect(x - 6, y, 6, h);
        g.fillRect(x + w, y, 6, h);
        g.strokeStyle = '#2a2522';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + w + 8, 30);
        g.lineTo(x + w + 22, 30);
        g.lineTo(x + w + 22, 40);
        g.stroke();
        g.fillStyle = '#ffcf85';
        g.beginPath();
        g.arc(x + w + 22, 45, 5, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,200,120,0.18)';
        g.beginPath();
        g.arc(x + w + 22, 45, 16, 0, 7);
        g.fill();
      }
      g.fillStyle = '#bfb29a';
      g.fillRect(0, 244, 512, 12);
    }
  };
  P.G3 = {
    name: 'Thermopolium bar',
    group: 'ground',
    w: 512,
    h: 256,
    note: 'Inlaid marble counter, a roller shutter half down with tags, striped awning, painted menu.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 256, '#c98d64', r, 50, 0.08);
      const x = 30,
        w = 452,
        y = 70;
      g.fillStyle = '#2a201a';
      g.fillRect(x, y, w, 186);
      const gr = g.createLinearGradient(0, y, 0, 256);
      gr.addColorStop(0, '#5a3a24');
      gr.addColorStop(1, '#e8a860');
      g.fillStyle = gr;
      g.fillRect(x + 6, y + 50, w - 12, 136);
      for (let k = 0; k < 5; k++) {
        g.fillStyle = '#d9c9a0';
        g.fillRect(x + 30 + k * 85, y + 62, 40, 4);
        for (let b = 0; b < 4; b++) {
          g.fillStyle = ['#5a2a22', '#3a5a2a', '#7a5a1a', '#2a3a5a'][(b + k) % 4];
          g.fillRect(x + 32 + b * 10 + k * 85, y + 50, 7, 12);
        }
      }
      g.fillStyle = '#9a9690';
      g.fillRect(x + 6, y, w - 12, 50);
      for (let yy = y + 3; yy < y + 50; yy += 4) {
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(x + 6, yy, w - 12, 1);
      }
      g.save();
      g.font = 'bold 22px Impact, Arial';
      g.fillStyle = '#d23a22';
      g.fillText('SVBVRA', x + 40, y + 34);
      g.fillStyle = '#1a1a1a';
      g.font = 'bold 16px Arial';
      g.fillText('M·V·X', x + 300, y + 30);
      g.strokeStyle = '#e8b030';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x + 180, y + 40);
      g.bezierCurveTo(x + 200, y + 10, x + 230, y + 45, x + 255, y + 18);
      g.stroke();
      g.restore();
      const cy = y + 120;
      g.fillStyle = '#ece6da';
      g.fillRect(x + 6, cy, w - 12, 66);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = ['#8a2a26', '#3a5a4a', '#c8a050', '#2a2a2a', '#d0c8b8'][(r() * 5) | 0];
        const px = x + 10 + r() * (w - 30),
          py = cy + 8 + r() * 50,
          s = 6 + r() * 12;
        g.save();
        g.translate(px, py);
        g.rotate(r());
        g.fillRect(-s / 2, -s / 2, s, s * 0.6);
        g.restore();
      }
      g.fillStyle = '#bdb4a2';
      g.fillRect(x + 2, cy - 4, w - 4, 6);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = '#4a4038';
        g.beginPath();
        g.ellipse(x + 100 + k * 120, cy - 1, 16, 3, 0, 0, 7);
        g.fill();
      }
      for (let s = 0; s < 18; s++) {
        g.fillStyle = s % 2 ? '#efe4cc' : '#b8382a';
        g.beginPath();
        g.moveTo(x + s * 25.1, 40);
        g.lineTo(x + (s + 1) * 25.1, 40);
        g.lineTo(x + (s + 1) * 25.1, 64);
        g.lineTo(x + s * 25.1, 64);
        g.fill();
      }
      for (let s = 0; s < 18; s++) {
        g.fillStyle = s % 2 ? '#efe4cc' : '#b8382a';
        g.beginPath();
        g.moveTo(x + s * 25.1, 64);
        g.lineTo(x + (s + 1) * 25.1, 64);
        g.lineTo(x + (s + 0.5) * 25.1, 74);
        g.fill();
      }
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x, 74, w, 6);
      g.fillStyle = '#1e1a16';
      g.fillRect(x, 6, 150, 28);
      text(g, 'CALDA · VINVM · PANIS', x + 75, 20, 12, '#f0e2c0', 'Georgia, serif', 'center', 140);
    }
  };
  P.P1 = {
    name: 'Bronze arched lattice',
    group: 'top',
    note: 'Dark glass behind a bronze grid of stacked arches, two per bay; reads as Roman even from far away.',
    draw(g, r) {
      glass(g, 0, 0, 512, 512, r, { mull: false, border: false, top: '#5e6670', mid: '#2a2f36', bot: '#171a1e' });
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 16; i++)
          if (r() < 0.22) {
            g.fillStyle = `rgba(255,190,110,${0.3 + r() * 0.35})`;
            g.fillRect(i * 32 + 3, j * 64 + 22, 26, 40);
          }
      g.fillStyle = 'rgba(255,255,255,0.07)';
      for (let k = 0; k < 5; k++) {
        const x = r() * 512;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + 60, 0);
        g.lineTo(x - 140, 512);
        g.lineTo(x - 200, 512);
        g.fill();
      }
      const bronze = (lw, c) => {
        g.strokeStyle = c;
        g.lineWidth = lw;
        for (let y = 0; y < 512; y += 64)
          for (let x = 0; x < 512; x += 32) {
            g.beginPath();
            g.moveTo(x, y + 64);
            g.lineTo(x, y + 18);
            g.arc(x + 16, y + 18, 16, Math.PI, 0);
            g.lineTo(x + 32, y + 64);
            g.stroke();
          }
      };
      bronze(4.5, '#5a3a18');
      bronze(3, '#b8843e');
      bronze(1, 'rgba(255,225,160,0.55)');
      for (let y = 0; y < 512; y += 64) {
        const gg = g.createLinearGradient(0, y - 4, 0, y + 6);
        gg.addColorStop(0, '#e2b468');
        gg.addColorStop(0.5, '#a87232');
        gg.addColorStop(1, '#4a2e12');
        g.fillStyle = gg;
        g.fillRect(0, y - 3, 512, 9);
      }
      for (let x = 0; x < 512; x += 128) {
        g.fillStyle = '#8a5e28';
        g.fillRect(x - 3, 0, 6, 512);
        g.fillStyle = 'rgba(255,220,150,0.5)';
        g.fillRect(x - 1, 0, 1.5, 512);
      }
    }
  };
  P.P2 = {
    name: 'Giant-order arcade tower',
    group: 'top',
    note: 'Marble arches two floors tall, the floor slab visible through the glass behind.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#efe9dc', r, 30, 0.04);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const x = i * 128 + 16,
            y = j * 128 + 8,
            w = 96,
            h = 118;
          g.save();
          archPath(g, x, y, w, h);
          g.clip();
          glass(g, x, y, w, h, r, { mull: false, border: false, lit: 0.0 });
          for (const fy of [y + 58, y + 118]) {
            g.fillStyle = '#b9b2a2';
            g.fillRect(x, fy - 4, w, 5);
          }
          if (r() < 0.4) {
            g.fillStyle = 'rgba(255,195,120,0.45)';
            g.fillRect(x, y + 64, w, 50);
          }
          if (r() < 0.3) {
            g.fillStyle = 'rgba(255,195,120,0.4)';
            g.fillRect(x, y + 10, w, 44);
          }
          g.fillStyle = '#d8cfba';
          for (let k = 1; k < 4; k++) g.fillRect(x + (k * w) / 4 - 1, y, 2, h);
          g.restore();
          g.strokeStyle = '#cfc5ae';
          g.lineWidth = 3;
          archPath(g, x, y, w, h);
          g.stroke();
          g.fillStyle = '#e8dfca';
          g.fillRect(x + w / 2 - 6, y - 2, 12, 10);
        }
      for (let i = 0; i <= 4; i++) {
        const x = i * 128;
        const cg = g.createLinearGradient(x - 9, 0, x + 9, 0);
        cg.addColorStop(0, '#cfc6b2');
        cg.addColorStop(0.5, '#fbf7ee');
        cg.addColorStop(1, '#bcb39e');
        g.fillStyle = cg;
        g.fillRect(x - 9, 0, 18, 512);
        for (let k = -6; k <= 6; k += 4) {
          g.fillStyle = 'rgba(0,0,0,0.12)';
          g.fillRect(x + k, 0, 1, 512);
        }
      }
    }
  };
  /* ---- glue: day maps, weathered versions, glow maps, materials ---- */
  const tone = (i, seed) => LIT[(hash2(i * 3.17 + 0.7, seed * 0.013 + 2.1) * LIT.length) | 0];
  // lit cells the design paints itself on big glass (fins, ribbons, lattice, giant arches): more of them at night
  const cell = (gE, x, y, w, h, i, seed, p) => {
    if (hash2(i * 1.91 + seed * 0.07, seed * 0.31 + i * 0.017) >= p) return;
    gE.fillStyle = tone(i, seed);
    gE.fillRect(x, y, w, h);
  };
  const EXTRA = {
    T1(gE, s) {
      for (let f = 0; f < 8; f++)
        for (let x = 0; x < 512; x += 16) cell(gE, x, f * FL + 14, 16, 44, f * 40 + x / 16, s, 0.26);
      gE.fillStyle = '#000';
      for (let x = 2; x < 512; x += x % 64 < 32 ? 9 : 14) gE.fillRect(x, 0, 5, 512);
      for (let f = 0; f < 8; f++) gE.fillRect(0, f * FL, 512, 10);
    },
    T3(gE, s) {
      for (let f = 0; f < 8; f++) {
        const y0 = f * FL + 20;
        for (const [a, b2] of [
          [8, 88],
          [136, 344],
          [392, 504]
        ]) {
          for (let x = a; x < b2; x += 16) cell(gE, x + 2, y0 + 1, Math.min(14, b2 - x - 2), 23, f * 50 + x, s, 0.26);
          gE.fillStyle = '#000';
          for (let x = a; x < b2; x += 16) gE.fillRect(x, y0, 2, 24);
        }
      }
      for (const sx of [96, 352])
        for (let y = 0; y < 512; y += 8)
          for (let x = sx; x < sx + 32; x += 8)
            if (hash2(x * 0.37 + s, y * 0.11) < 0.22) {
              gE.fillStyle = 'rgba(255,210,150,0.55)';
              gE.fillRect(x + 0.5, y + 0.5, 7, 7);
            }
    },
    P1(gE, s) {
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 16; i++) cell(gE, i * 32 + 3, j * 64 + 22, 26, 40, j * 16 + i, s, 0.24);
      gE.strokeStyle = '#000';
      gE.lineWidth = 4.5;
      for (let y = 0; y < 512; y += 64)
        for (let x = 0; x < 512; x += 32) {
          gE.beginPath();
          gE.moveTo(x, y + 64);
          gE.lineTo(x, y + 18);
          gE.arc(x + 16, y + 18, 16, Math.PI, 0);
          gE.lineTo(x + 32, y + 64);
          gE.stroke();
        }
      gE.fillStyle = '#000';
      for (let y = 0; y < 512; y += 64) gE.fillRect(0, y - 3, 512, 9);
      for (let x = 0; x < 512; x += 128) gE.fillRect(x - 3, 0, 6, 512);
    },
    P2(gE, s) {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const x = i * 128 + 16,
            y = j * 128 + 8,
            w = 96,
            h = 118;
          gE.save();
          archPath(gE, x, y, w, h);
          gE.clip();
          cell(gE, x, y + 64, w, 50, j * 8 + i * 2, s, 0.34);
          cell(gE, x, y + 10, w, 44, j * 8 + i * 2 + 1, s, 0.3);
          gE.fillStyle = '#000';
          for (const fy of [y + 58, y + 118]) gE.fillRect(x, fy - 4, w, 5);
          for (let k = 1; k < 4; k++) gE.fillRect(x + (k * w) / 4 - 1, y, 2, h);
          gE.restore();
        }
    },
    G1(gE) {
      for (const x of [20, 276]) {
        const y = 70,
          w = 216,
          h = 170,
          gr = gE.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, '#4a2a12');
        gr.addColorStop(1, '#ffb868');
        gE.fillStyle = gr;
        gE.fillRect(x + 50, y + 6, w - 100, h - 52);
      }
    },
    G3(gE) {
      const x = 30,
        w = 452,
        y = 70,
        gr = gE.createLinearGradient(0, y + 50, 0, y + 116);
      gr.addColorStop(0, '#5a3418');
      gr.addColorStop(1, '#ffb060');
      gE.fillStyle = gr;
      gE.fillRect(x + 6, y + 50, w - 12, 66);
    }
  };
  const glowPaint = (gE, rec, seed, extra) => {
    const keep = REC;
    REC = fresh(); // the glow painting must not record into the day record
    rec.glass.forEach(([x, y, w, h, lit, mull, clip], i) => {
      if (w > 60 || h > 60) return; // big glass: the design's own lit cells (EXTRA)
      if (!lit && hash2(i * 1.37 + seed * 0.11, seed * 0.7 + i * 0.013) >= 0.36) return;
      gE.save();
      if (clip) {
        archPath(gE, clip[0], clip[1], clip[2], clip[3]);
        gE.clip();
      }
      gE.fillStyle = tone(i, seed);
      gE.fillRect(x + 1, y + 1, w - 2, h - 2);
      if (mull) {
        gE.fillStyle = '#000';
        gE.fillRect(x + w / 2 - 1, y, 2, h);
        if (h > 30) gE.fillRect(x, y + h * 0.33, w, 2);
      }
      gE.restore();
    });
    rec.warm.forEach(([x, y, w, h, clip], i) => {
      gE.save();
      if (clip) {
        archPath(gE, clip[0], clip[1], clip[2], clip[3]);
        gE.clip();
      }
      gE.fillStyle = tone(i + 500, seed);
      gE.fillRect(x, y, w, h);
      gE.restore();
    });
    if (extra) extra(gE, seed);
    for (const [x, y, rad] of rec.dots) {
      const gr = gE.createRadialGradient(x, y, 0, x, y, rad * 2.2);
      gr.addColorStop(0, 'rgba(255,226,160,1)');
      gr.addColorStop(0.45, 'rgba(255,190,110,0.55)');
      gr.addColorStop(1, 'rgba(255,190,110,0)');
      gE.fillStyle = gr;
      gE.fillRect(x - rad * 2.2, y - rad * 2.2, rad * 4.4, rad * 4.4);
    }
    for (const [pts, col, w] of rec.neon) neonLine(gE, pts, col, w);
    REC = keep;
  };
  // the weathered version of an old base wall: the existing age system (weatherOver) over the drawing, and grime
  const ageOver = (g, seed) => {
    const R = (a, b) => hash2(a * 12.9898 + seed * 3.1, b * 78.233 + seed);
    for (let k = 0; k < 80; k++) {
      const x = R(k, 1) * 512,
        y = R(k, 2) * 512,
        rad = 12 + R(k, 3) * 46,
        c = `40,30,20,${0.06 + 0.12 * R(k, 5)}`,
        gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${c})`);
      gr.addColorStop(1, 'rgba(40,30,20,0)');
      g.fillStyle = gr;
      g.save();
      g.translate(x, y);
      g.rotate(R(k, 7) * 3);
      g.scale(1, 0.5 + R(k, 6) * 0.5);
      g.translate(-x, -y);
      g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
      g.restore();
    }
    weatherOver(g, 512, 64, 8, { age: 1 }, seed);
  };
  // the ground floors: the 512 x 256 drawing over the lower 3.6 m of a 4.8 m floor, the same wall carried on above it
  const GROUND = {
    G1: g => {
      const r = rng(7713);
      mottle(g, 0, -86, 512, 86, '#dccdb0', r, 16, 0.06);
      for (const y of [-64, -32]) {
        g.fillStyle = 'rgba(90,70,45,0.25)';
        g.fillRect(0, y, 512, 1.5);
      }
    },
    G3: g => mottle(g, 0, -86, 512, 86, '#c98d64', rng(7717), 18, 0.08)
  };
  // wall() runs u from right to left as seen from the street, so the ground floors are painted mirrored: the shop
  // signs read the right way round
  const groundXf = g => {
    g.translate(512, 128);
    g.scale(-1, 1.5);
  };
  /* key in the game, design, bay (m per 64 px), bays per module (walls are fitted to whole modules so a two-bay
     pattern is never cut at a corner), glow strength, weathered version */
  const WALLS = [
    ['rustR', 'B1', 3.0, 1, 0.9, true],
    ['brickBR', 'B3', 3.1, 2, 0.9, true],
    ['loggR', 'B5', 3.1, 2, 0.9, true],
    ['retiR', 'B6', 2.9, 1, 0.9, true],
    ['finT', 'T1', 3.2, 1, 0.9],
    ['eurT', 'T2', 3.3, 1, 0.9],
    ['razT', 'T3', 3.2, 1, 0.9],
    ['cornT', 'T4', 3.1, 1, 1.0],
    ['latTop', 'P1', 3.2, 2, 0.9],
    ['gioTop', 'P2', 3.3, 2, 0.9]
  ];
  const mat = (map, emissiveMap, k) => {
    const mt = new THREE.MeshLambertMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0 });
    mt.userData.lit = k;
    return mt;
  };
  return m => {
    const FH = 3.3;
    WALLS.forEach(([key, d, bay, mod, k, old], i) => {
      const seed = 9101 + i * 17,
        rx = 1 / (8 * bay),
        ry = 1 / (8 * FH);
      let rec = null;
      const draw = g => {
        REC = fresh();
        P[d].draw(spy(g), rng(seed));
        rec = REC;
      };
      const map = canvasTex(512, 512, draw, rx, ry),
        em = canvasTex(
          512,
          512,
          gE => {
            gE.fillStyle = '#000';
            gE.fillRect(0, 0, 512, 512);
            glowPaint(gE, rec, seed, EXTRA[d]);
          },
          rx,
          ry
        );
      m.wall[key] = mat(map, em, k);
      m.bay[key] = bay * mod;
      m.fh[key] = FH;
      if (old) {
        m.wall[key + 'O'] = mat(
          canvasTex(
            512,
            512,
            g => {
              draw(g);
              ageOver(g, seed);
            },
            rx,
            ry
          ),
          em,
          k
        );
        m.bay[key + 'O'] = bay * mod;
        m.fh[key + 'O'] = FH;
      }
    });
    [
      ['tabG', 'G1', 3.6],
      ['thermG', 'G3', 7.2]
    ].forEach(([key, d, bay], i) => {
      const seed = 9301 + i * 23;
      let rec = null;
      const map = canvasTex(
        512,
        512,
        g => {
          groundXf(g);
          GROUND[d](g);
          REC = fresh();
          P[d].draw(spy(g), rng(seed));
          rec = REC;
        },
        1 / 7.2,
        1 / 4.8
      );
      const em = canvasTex(
        512,
        512,
        gE => {
          gE.fillStyle = '#000';
          gE.fillRect(0, 0, 512, 512);
          groundXf(gE);
          glowPaint(gE, rec, seed, EXTRA[d]);
        },
        1 / 7.2,
        1 / 4.8
      );
      m.wall[key] = mat(map, em, 1.0);
      m.bay[key] = bay;
    });
  };
})();
