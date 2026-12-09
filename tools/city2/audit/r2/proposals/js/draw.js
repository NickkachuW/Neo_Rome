// Facade texture proposals for Neo Rome, round 2. Painted the way the game paints walls: 512 px = 8 bays x 8 floors.
const B = 64, FL = 64;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = c => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function mottle(g, x, y, w, h, col, r, n = 60, a = 0.08, s = 40) {
  g.fillStyle = col; g.fillRect(x, y, w, h);
  for (let i = 0; i < n; i++) {
    const cx = x + r() * w, cy = y + r() * h, rad = s * (0.4 + r()), c = r() < 0.5 ? '255,255,255' : '0,0,0', al = a * r();
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad); rg.addColorStop(0, `rgba(${c},${al})`); rg.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = rg; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  speck(g, x, y, w, h, r, (w * h) / 60, 0.12);
}
function speck(g, x, y, w, h, r, n, a) {
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 1.5, 1 + r() * 1.5); }
}
function bricks(g, x, y, w, h, col, mortar, r, bw = 13, bh = 5) {
  g.fillStyle = mortar; g.fillRect(x, y, w, h);
  for (let j = 0, yy = y; yy < y + h; j++, yy += bh) {
    for (let xx = x - (j % 2 ? bw / 2 : 0); xx < x + w; xx += bw) {
      const k = (r() - 0.5) * 0.22; g.fillStyle = shade(col, k); g.fillRect(xx + 0.5, yy + 0.5, bw - 1, bh - 1);
    }
  }
}
function glass(g, x, y, w, h, r, o = {}) {
  const gr = g.createLinearGradient(x, y, x, y + h);
  gr.addColorStop(0, o.top || '#66727d'); gr.addColorStop(0.45, o.mid || '#353c45'); gr.addColorStop(1, o.bot || '#22262c');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  if (o.lit && r() < o.lit) { g.fillStyle = `rgba(255,196,120,${0.35 + r() * 0.3})`; g.fillRect(x, y + h * 0.3, w, h * 0.7); }
  g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(x, y + h * 0.65); g.lineTo(x + w * 0.6, y); g.lineTo(x + w * 0.85, y); g.lineTo(x, y + h * 0.95); g.fill();
  if (o.mull !== false) { g.fillStyle = o.frame || '#e9e0cc'; g.fillRect(x + w / 2 - 1, y, 2, h); if (h > 30) g.fillRect(x, y + h * 0.33, w, 2); }
  if (o.border !== false) { g.strokeStyle = o.frame || '#e9e0cc'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); }
}
function archPath(g, x, y, w, h) { const rr = w / 2; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + rr); g.arc(x + rr, y + rr, rr, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); }
function archGlass(g, x, y, w, h, r, o = {}) {
  g.save(); archPath(g, x, y, w, h); g.clip(); glass(g, x, y, w, h, r, Object.assign({ border: false }, o)); g.restore();
  g.strokeStyle = o.frame || '#e9e0cc'; g.lineWidth = 2; archPath(g, x + 1, y + 1, w - 2, h - 1); g.stroke();
}
function shutters(g, x, y, w, h, col, r, state) { // state: open, closed, half
  const lou = (sx, sw) => { g.fillStyle = col; g.fillRect(sx, y, sw, h); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let yy = y + 3; yy < y + h - 2; yy += 3) g.fillRect(sx + 1, yy, sw - 2, 1); g.strokeStyle = shade(col.startsWith('#') ? col : '#556644', -0.3); g.lineWidth = 1; g.strokeRect(sx + 0.5, y + 0.5, sw - 1, h - 1); };
  if (state === 'open') { lou(x - w / 2 - 1, w / 2 - 1); lou(x + w + 2, w / 2 - 1); }
  else if (state === 'closed') { lou(x, w / 2); lou(x + w / 2, w / 2); }
  else { lou(x, w / 2); lou(x + w + 2, w / 2 - 1); }
}
function sill(g, x, y, w, col) { g.fillStyle = col; g.fillRect(x - 3, y, w + 6, 3); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 3, y + 3, w + 6, 1.5); }
function streaks(g, x, y, w, h, r, n = 6, a = 0.12) {
  for (let i = 0; i < n; i++) { const sx = x + r() * w, sw = 1 + r() * 2.5, sh = h * (0.3 + r() * 0.7); const gr = g.createLinearGradient(0, y, 0, y + sh); gr.addColorStop(0, `rgba(40,32,24,${a})`); gr.addColorStop(1, 'rgba(40,32,24,0)'); g.fillStyle = gr; g.fillRect(sx, y, sw, sh); }
}
function plant(g, x, y, w, r) {
  g.fillStyle = '#8a4a2c'; g.fillRect(x, y - 5, w, 5);
  for (let i = 0; i < w / 2; i++) { g.fillStyle = ['#4f6b33', '#3d5a2a', '#6a8a3e', '#c0423a'][(r() * (r() < 0.15 ? 4 : 3)) | 0]; g.beginPath(); g.arc(x + r() * w, y - 5 - r() * 7, 1.5 + r() * 2, 0, 7); g.fill(); }
}
function railing(g, x, y, w, h, col = '#2a2522') {
  g.fillStyle = col; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 1, w, 1.5);
  for (let xx = x + 2; xx < x + w; xx += 3) g.fillRect(xx, y, 1, h);
  g.strokeStyle = col; g.lineWidth = 0.8; for (let xx = x + 6; xx < x + w - 4; xx += 12) { g.beginPath(); g.arc(xx, y + h / 2, h / 4, 0, 7); g.stroke(); }
}
function text(g, s, x, y, size, col, font = 'Georgia, serif', align = 'center', maxW) {
  g.font = `bold ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col;
  if (maxW) { const w = g.measureText(s).width; if (w > maxW) { g.save(); g.translate(x, y); g.scale(maxW / w, 1); g.fillText(s, 0, 0); g.restore(); return; } }
  g.fillText(s, x, y);
}
function neonLine(g, pts, col, w = 2.5) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [lw, a] of [[w * 5, 0.12], [w * 2.5, 0.25], [w, 1]]) { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }
  g.globalAlpha = 1; g.strokeStyle = '#fff3e0'; g.lineWidth = w * 0.4; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore();
}
function neonText(g, s, x, y, size, col) {
  g.save(); g.font = `italic bold ${size}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = col; g.shadowBlur = 14; g.fillStyle = col; g.fillText(s, x, y); g.shadowBlur = 6; g.fillText(s, x, y); g.shadowBlur = 0; g.fillStyle = '#fff1dc'; g.globalAlpha = 0.6; g.fillText(s, x, y); g.restore();
}

function ragged(g, cx, cy, rad, r) { g.beginPath(); const n = 18; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = rad * (0.6 + r() * 0.5); i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7); } g.closePath(); }
const P = {};
/* ---------------- BASE WALLS (new layouts) ---------------- */
P.B1 = { name: 'Rusticated palazzo', group: 'base', note: 'Grooved stone, pediments alternate triangle / curve, brackets under the sills.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#dccdaf', r, 50, 0.06);
    for (let y = 0; y < 512; y += 16) { g.fillStyle = 'rgba(90,70,45,0.28)'; g.fillRect(0, y, 512, 1.5); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, y + 1.5, 512, 1); }
    for (let f = 0; f < 8; f++) {
      const y0 = f * FL; g.fillStyle = '#eadfc8'; g.fillRect(0, y0 + FL - 6, 512, 5); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, y0 + FL - 1, 512, 1);
      for (let b = 0; b < 8; b++) {
        const x = b * B + 21, y = y0 + 16, w = 22, h = 34;
        g.fillStyle = '#efe6d2'; g.fillRect(x - 5, y - 3, w + 10, h + 6);
        glass(g, x, y, w, h, r, { lit: 0.1 }); sill(g, x - 2, y + h + 1, w + 4, '#f2eadb');
        g.fillStyle = '#d6c8aa'; g.fillRect(x + 2, y + h + 5, 3, 4); g.fillRect(x + w - 5, y + h + 5, 3, 4);
        g.fillStyle = '#f2eadb'; g.strokeStyle = 'rgba(80,60,40,0.4)';
        if ((b + f) % 2) { g.beginPath(); g.moveTo(x - 7, y - 4); g.lineTo(x + w / 2, y - 13); g.lineTo(x + w + 7, y - 4); g.closePath(); g.fill(); g.stroke(); }
        else { g.beginPath(); g.moveTo(x - 7, y - 4); g.quadraticCurveTo(x + w / 2, y - 16, x + w + 7, y - 4); g.closePath(); g.fill(); g.stroke(); }
      }
    }
    streaks(g, 0, 0, 512, 512, r, 30, 0.07);
  } };
P.B2 = { name: 'Paired windows, green shutters', group: 'base', note: 'Windows in pairs inside a pale plaster frame; shutters open, shut or half per window.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#d49a74', r, 80, 0.07);
    for (let f = 0; f < 8; f++) {
      const y0 = f * FL; g.fillStyle = '#e8cdb0'; g.fillRect(0, y0 + FL - 5, 512, 4);
      for (let p = 0; p < 4; p++) {
        const cx = p * 128 + 64; g.fillStyle = 'rgba(245,225,200,0.55)'; g.fillRect(cx - 40, y0 + 8, 80, 48);
        g.strokeStyle = 'rgba(255,240,220,0.8)'; g.lineWidth = 2; g.strokeRect(cx - 40, y0 + 8, 80, 48);
        for (const dx of [-26, 6]) {
          const x = cx + dx, y = y0 + 13, w = 20, h = 36; glass(g, x, y, w, h, r, { lit: 0.12, frame: '#f1e2cc' });
          const st = r(); shutters(g, x, y, w, h, '#4d6b4a', r, st < 0.45 ? 'open' : st < 0.75 ? 'closed' : 'half');
        }
        sill(g, cx - 30, y0 + 50, 60, '#f0dcc2'); if (r() < 0.35) plant(g, cx - 24 + r() * 20, y0 + 50, 14, r);
      }
    }
    streaks(g, 0, 0, 512, 512, r, 24, 0.08);
  } };
P.B3 = { name: 'Brick with travertine bands', group: 'base', note: 'Two-floor rhythm: big arched windows, then small square ones; stone band every two floors.',
  draw(g, r) {
    bricks(g, 0, 0, 512, 512, '#a6573a', '#c9a88a', r);
    for (let f = 0; f < 8; f++) {
      const y0 = f * FL;
      if (f % 2 === 0) {
        g.fillStyle = '#e4d7bb'; g.fillRect(0, y0 + FL - 8, 512, 8); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y0 + FL, 512, 1.5);
        for (let b = 0; b < 4; b++) { const x = b * 128 + 44, y = y0 + 8, w = 40, h = 46;
          g.fillStyle = '#e4d7bb'; archPath(g, x - 6, y - 6, w + 12, h + 6); g.fill();
          for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; g.strokeStyle = 'rgba(110,80,50,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w / 2 + Math.cos(a) * (w / 2), y + w / 2 + Math.sin(a) * (w / 2)); g.lineTo(x + w / 2 + Math.cos(a) * (w / 2 + 6), y + w / 2 + Math.sin(a) * (w / 2 + 6)); g.stroke(); }
          archGlass(g, x, y, w, h, r, { lit: 0.15, frame: '#efe5d0' }); }
      } else {
        for (let b = 0; b < 8; b++) { const x = b * B + 22, y = y0 + 18, w = 20, h = 26;
          g.fillStyle = '#e4d7bb'; g.fillRect(x - 4, y - 6, w + 8, 5); glass(g, x, y, w, h, r, { lit: 0.12, frame: '#efe5d0' }); sill(g, x, y + h, w, '#e4d7bb'); }
      }
    }
    streaks(g, 0, 0, 512, 512, r, 20, 0.08);
  } };
P.B4 = { name: 'Balcony insula', group: 'base', note: 'Tall French doors on every bay, iron balconies on every other one, plants and washing.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#e2b79b', r, 70, 0.07);
    for (let f = 0; f < 8; f++) {
      const y0 = f * FL; g.fillStyle = '#f1dccb'; g.fillRect(0, y0 + 2, 512, 3);
      for (let b = 0; b < 8; b++) {
        const x = b * B + 21, y = y0 + 9, w = 22, h = 48;
        glass(g, x, y, w, h, r, { lit: 0.15, frame: '#f6ead8' });
        shutters(g, x, y, w, h, '#7a4b2e', r, r() < 0.6 ? 'open' : 'half');
        if ((b + f) % 2 === 0) {
          g.fillStyle = '#efe2d0'; g.fillRect(x - 12, y + h - 2, w + 24, 4); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 12, y + h + 2, w + 24, 3);
          railing(g, x - 11, y + h - 16, w + 22, 14);
          if (r() < 0.6) plant(g, x - 10 + r() * 6, y + h - 2, 9, r);
          if (r() < 0.25) { g.strokeStyle = '#555'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - 11, y + h - 20); g.lineTo(x + w + 11, y + h - 20); g.stroke();
            for (let k = 0; k < 4; k++) { g.fillStyle = ['#f4f1ea', '#c8463a', '#4a6a8a', '#e8c25a'][k]; g.fillRect(x - 8 + k * 10, y + h - 20, 7, 9 + r() * 4); } }
        } else sill(g, x, y + h, w, '#f1dccb');
      }
    }
    streaks(g, 0, 0, 512, 512, r, 20, 0.07);
  } };
P.B5 = { name: 'Loggia house', group: 'base', note: 'Uneven bays: a deep loggia with two columns, then two windows and a pier. Breaks the even grid.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#cbbf9f', r, 60, 0.07);
    for (let f = 0; f < 8; f++) {
      const y0 = f * FL; g.fillStyle = '#e2d8c0'; g.fillRect(0, y0 + FL - 6, 512, 6); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y0 + FL, 512, 1.5);
      for (const ox of [0, 256]) {
        const lx = ox + 8, lw = 104, ly = y0 + 6, lh = 52; // loggia
        const lit = r() < 0.35; const gr = g.createLinearGradient(0, ly, 0, ly + lh); gr.addColorStop(0, '#1f1b18'); gr.addColorStop(1, lit ? '#6b4426' : '#3a312a'); g.fillStyle = gr; g.fillRect(lx, ly, lw, lh);
        if (lit) { g.fillStyle = 'rgba(255,190,110,0.8)'; g.beginPath(); g.arc(lx + lw / 2, ly + 8, 3, 0, 7); g.fill(); }
        glass(g, lx + 20, ly + 14, 22, lh - 14, r, { lit: 0.3, frame: '#5a4a3c' }); glass(g, lx + 62, ly + 14, 22, lh - 14, r, { lit: 0.3, frame: '#5a4a3c' });
        for (const cx of [lx + lw / 3, lx + (2 * lw) / 3]) { const cg = g.createLinearGradient(cx - 4, 0, cx + 4, 0); cg.addColorStop(0, '#bfb193'); cg.addColorStop(0.5, '#f2ead6'); cg.addColorStop(1, '#a99c7f'); g.fillStyle = cg; g.fillRect(cx - 4, ly + 4, 8, lh - 4); g.fillStyle = '#efe6d0'; g.fillRect(cx - 6, ly + 2, 12, 4); }
        g.fillStyle = '#efe6d0'; g.fillRect(lx, ly, lw, 4); railing(g, lx, ly + lh - 14, lw, 13, '#3a3430');
        if (r() < 0.5) plant(g, lx + 4, ly + lh - 1, 14, r);
        for (const wx of [ox + 132, ox + 180]) { const y = y0 + 14; glass(g, wx, y, 22, 36, r, { lit: 0.12 }); g.fillStyle = '#e8dec8'; g.fillRect(wx - 4, y - 4, 30, 3); sill(g, wx, y + 36, 22, '#e8dec8'); }
      }
    }
    streaks(g, 0, 0, 512, 512, r, 22, 0.08);
  } };
P.B6 = { name: 'Opus reticulatum', group: 'base', note: 'Old Roman diamond-net tufa with brick bands and corners, narrow arched windows. For the old town.',
  draw(g, r) {
    g.fillStyle = '#9d927c'; g.fillRect(0, 0, 512, 512);
    const s = 9; for (let j = -2; j < 512 / s + 2; j++) for (let i = -2; i < 512 / s + 2; i++) { const cx = i * s * 2 + (j % 2 ? s : 0), cy = j * s; const k = (r() - 0.5) * 0.25; g.fillStyle = shade(r() < 0.15 ? '#a89a7a' : '#c4b896', k); g.beginPath(); g.moveTo(cx, cy - s + 1); g.lineTo(cx + s - 1, cy); g.lineTo(cx, cy + s - 1); g.lineTo(cx - s + 1, cy); g.fill(); }
    for (let f = 0; f < 8; f += 2) bricks(g, 0, f * FL + FL - 12, 512, 12, '#a65a3a', '#c4ad90', r, 13, 4);
    for (let f = 0; f < 8; f++) for (let b = 0; b < 8; b++) {
      const x = b * B + 25, y = f * FL + 12, w = 14, h = 34;
      bricks(g, x - 6, y - 6, w + 12, h + 8, '#a65a3a', '#c4ad90', r, 7, 4);
      g.fillStyle = '#a65a3a'; archPath(g, x - 4, y - 4, w + 8, h + 4); g.fill();
      archGlass(g, x, y, w, h, r, { lit: 0.1, frame: '#3a2e26', mull: false });
    }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(70,80,40,0.25)'; g.beginPath(); g.ellipse(r() * 512, 470 + r() * 40, 30 + r() * 30, 12, 0, 0, 7); g.fill(); }
    streaks(g, 0, 0, 512, 512, r, 40, 0.1);
  } };
/* ---------------- UPPER TIERS (replacing plain concrete) ---------------- */
P.T1 = { name: 'Terracotta fins', group: 'tier', note: 'Vertical terracotta rods over dark glass, travertine slab at every floor. Modern but warm.',
  draw(g, r) {
    for (let f = 0; f < 8; f++) { const y0 = f * FL; glass(g, 0, y0, 512, FL, r, { mull: false, border: false, top: '#5c5a58', mid: '#2e2c2b', bot: '#1e1c1b' });
      for (let x = 0; x < 512; x += 16) if (r() < 0.25) { g.fillStyle = `rgba(255,190,120,${0.25 + r() * 0.3})`; g.fillRect(x, y0 + 14, 16, 44); } }
    for (let x = 2; x < 512; x += (x % 64 < 32 ? 9 : 14)) { const cg = g.createLinearGradient(x, 0, x + 5, 0); cg.addColorStop(0, '#9b4f33'); cg.addColorStop(0.45, '#d58a63'); cg.addColorStop(1, '#8a4329'); g.fillStyle = cg; g.fillRect(x, 0, 5, 512); }
    for (let f = 0; f < 8; f++) { const y0 = f * FL; g.fillStyle = '#e6dcc6'; g.fillRect(0, y0, 512, 7); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y0 + 7, 512, 3); }
  } };
P.T2 = { name: 'Square arcade (EUR style)', group: 'tier', note: 'Every bay a deep travertine arch, glass set far back in shadow. Roman, but 20th-century.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#eee8da', r, 40, 0.05);
    for (let f = 0; f < 8; f++) for (let b = 0; b < 8; b++) {
      const x = b * B + 9, y = f * FL + 6, w = 46, h = 56;
      g.fillStyle = '#5b5248'; archPath(g, x, y, w, h); g.fill();
      g.save(); archPath(g, x, y, w, h); g.clip();
      glass(g, x + 7, y + 14, w - 14, h - 14, r, { lit: 0.22, frame: '#3a3530' });
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y, 7, h); g.beginPath(); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + 12); g.lineTo(x, y + 12); g.fill(); g.restore();
      g.strokeStyle = 'rgba(120,105,85,0.6)'; g.lineWidth = 1.5; archPath(g, x, y, w, h); g.stroke();
      g.fillStyle = '#ddd5c2'; g.fillRect(x, y + h - 3, w, 3);
    }
    streaks(g, 0, 0, 512, 512, r, 16, 0.05);
  } };
P.T3 = { name: 'Brick razionalismo', group: 'tier', note: 'Long ribbon windows in brick with stone sill bands, a glass-block stair shaft every 12 m.',
  draw(g, r) {
    bricks(g, 0, 0, 512, 512, '#b0603f', '#d0b195', r);
    for (const sx of [96, 352]) { for (let y = 0; y < 512; y += 8) for (let x = sx; x < sx + 32; x += 8) { g.fillStyle = shade('#a9bcc0', (r() - 0.5) * 0.2); g.fillRect(x + 0.5, y + 0.5, 7, 7); if (r() < 0.2) { g.fillStyle = 'rgba(255,210,150,0.35)'; g.fillRect(x, y, 8, 8); } } g.fillStyle = '#e6dcc6'; g.fillRect(sx - 4, 0, 4, 512); g.fillRect(sx + 32, 0, 4, 512); }
    for (let f = 0; f < 8; f++) { const y0 = f * FL + 20;
      for (const [a, b2] of [[8, 88], [136, 344], [392, 504]]) { glass(g, a, y0, b2 - a, 24, r, { mull: false, border: false });
        for (let x = a; x < b2; x += 16) { g.fillStyle = '#e8e0cc'; g.fillRect(x, y0, 2, 24); if (r() < 0.15) { g.fillStyle = 'rgba(255,200,130,0.4)'; g.fillRect(x + 2, y0 + 4, 14, 20); } }
        g.fillStyle = '#e8e0cc'; g.fillRect(a, y0 - 2, b2 - a, 2); }
      g.fillStyle = '#e6dcc6'; g.fillRect(0, y0 + 24, 512, 6); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y0 + 30, 512, 2); }
  } };
P.T4 = { name: 'Neon cornice stucco', group: 'tier', note: 'Dark red stucco, slender paired windows, a sunset neon tube under every cornice. Built for night.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#7f3a2a', r, 60, 0.08);
    for (let f = 0; f < 8; f++) { const y0 = f * FL;
      g.fillStyle = '#c99a78'; g.fillRect(0, y0, 512, 5); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, y0 + 5, 512, 3);
      neonLine(g, [[0, y0 + 10], [512, y0 + 10]], f % 3 === 1 ? '#ff7a1a' : '#ff3a1e', 1.6);
      for (let b = 0; b < 8; b++) { const x = b * B + 18; for (const dx of [0, 16]) glass(g, x + dx, y0 + 18, 11, 40, r, { lit: 0.2, frame: '#c99a78', mull: false }); }
      if (r() < 0.6) { const ax = ((r() * 8) | 0) * B + 46, ay = y0 + 46; g.fillStyle = '#b9b6ae'; g.fillRect(ax, ay, 16, 11); g.strokeStyle = '#6d6a64'; g.lineWidth = 1; g.beginPath(); g.arc(ax + 8, ay + 5.5, 4, 0, 7); g.stroke(); g.fillStyle = 'rgba(40,30,25,0.3)'; g.fillRect(ax + 6, ay + 11, 2, 14); }
    }
    streaks(g, 0, 0, 512, 512, r, 24, 0.1);
  } };
P.T5 = { name: 'Steel frame and brick factory', group: 'tier', note: 'Riveted steel grid, brick infill, big many-paned windows, some panes lit or broken. Lower megastructure levels.',
  draw(g, r) {
    bricks(g, 0, 0, 512, 512, '#8d4a33', '#a88d76', r);
    for (let f = 0; f < 8; f++) for (let p = 0; p < 4; p++) { const x = p * 128 + 14, y = f * FL + 10, w = 100, h = 44;
      g.fillStyle = '#2c2f31'; g.fillRect(x, y, w, h);
      for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) { const px = x + 2 + i * 9.8, py = y + 2 + j * 8.4; const q = r(); g.fillStyle = q < 0.12 ? '#e9a95c' : q < 0.17 ? '#121314' : shade('#5d6a70', (r() - 0.5) * 0.4); g.fillRect(px, py, 8, 6.6); }
    }
    for (let p = 0; p <= 4; p++) { const x = p * 128 - 5; g.fillStyle = '#3d4246'; g.fillRect(x, 0, 10, 512); g.fillStyle = '#545a5e'; g.fillRect(x + 3, 0, 3, 512); }
    for (let f = 0; f < 8; f++) { const y = f * FL; g.fillStyle = '#3d4246'; g.fillRect(0, y, 512, 7); g.fillStyle = '#5a6064'; g.fillRect(0, y + 1, 512, 2); for (let x = 3; x < 512; x += 9) { g.fillStyle = '#25282a'; g.fillRect(x, y + 4.5, 1.6, 1.6); } }
    streaks(g, 0, 0, 512, 512, r, 30, 0.12);
  } };
P.T6 = { name: 'Retrofitted concrete', group: 'tier', note: 'Precast panels with exposed pipes, cable bundles, air units and vents: the chaos you asked for.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#a8a399', r, 80, 0.08);
    for (let x = 0; x < 512; x += 128) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, 0, 1.5, 512); }
    for (let f = 0; f < 8; f++) { const y0 = f * FL; g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y0, 512, 1.5);
      for (let b = 0; b < 8; b++) { const x = b * B + 16, y = y0 + 14, w = 32, h = 32; glass(g, x, y, w, h, r, { lit: 0.15, frame: '#cfcac0' }); g.fillStyle = 'rgba(90,50,30,0.25)'; g.fillRect(x + 4, y + h, 3, 18 + r() * 20); } }
    const pipe = (x0, y0, x1, y1, w, col) => { g.strokeStyle = shade(col, -0.35); g.lineWidth = w + 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = w * 0.25; g.stroke(); };
    pipe(58, 0, 58, 512, 9, '#7a5a40'); pipe(70, 0, 70, 512, 5, '#6d7276'); pipe(318, 0, 318, 512, 7, '#8a8f8a');
    for (let f = 0; f < 8; f++) { const y = f * FL + 8; if (f % 2) pipe(58, y, 318, y, 4, '#7a5a40'); for (const x of [58, 318]) { g.fillStyle = '#4a4a48'; g.fillRect(x - 7, y + 20, 14, 4); } }
    g.strokeStyle = '#1d1d1d'; for (let k = 0; k < 7; k++) { g.lineWidth = 1 + r(); const y = 120 + k * 3 + r() * 60; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(256, y + 30 + r() * 20, 512, y + r() * 10); g.stroke(); }
    for (let i = 0; i < 9; i++) { const ax = r() * 480, ay = ((r() * 8) | 0) * FL + 48; g.fillStyle = '#c9c6be'; g.fillRect(ax, ay, 20, 13); g.strokeStyle = '#77736b'; g.lineWidth = 1; g.beginPath(); g.arc(ax + 10, ay + 6.5, 5, 0, 7); g.stroke(); for (let k = -4; k <= 4; k += 2) { g.beginPath(); g.moveTo(ax + 10 + k, ay + 2); g.lineTo(ax + 10 + k, ay + 11); g.stroke(); } }
    for (let i = 0; i < 4; i++) { const vx = r() * 480, vy = r() * 480; g.fillStyle = '#5d5f60'; g.fillRect(vx, vy, 12, 18); for (let k = 2; k < 18; k += 3) { g.fillStyle = '#2a2b2c'; g.fillRect(vx + 2, vy + k, 8, 1.5); } }
    g.fillStyle = '#e6b84a'; g.fillRect(400, 300, 16, 10); g.fillStyle = '#222'; text(g, 'XV', 408, 305, 8, '#222', 'Arial');
    streaks(g, 0, 0, 512, 512, r, 50, 0.12);
  } };
/* ---------------- GROUND FLOORS (512 x 256: two shops) ---------------- */
const TR = ['PISTOR', 'VINVM', 'TONSTRINA', 'SARTOR', 'MEDICVS', 'THERMOPOLIVM'];
P.G1 = { name: 'Taberna row', group: 'ground', w: 512, h: 256, note: 'Square shop openings with folding wooden shutters, a painted sign band with the trade in Latin, iron lamps.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 256, '#dccdb0', r, 40, 0.06);
    for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(90,70,45,0.25)'; g.fillRect(0, y, 512, 1.5); }
    for (const [i, x] of [[0, 20], [1, 276]]) {
      const w = 216, y = 70, h = 170;
      g.fillStyle = ['#8a2a26', '#2c4f6a'][i]; g.fillRect(x, 26, w, 34); g.strokeStyle = '#e8d6a8'; g.lineWidth = 2; g.strokeRect(x + 3, 29, w - 6, 28);
      text(g, TR[i + 2 * ((r() * 2) | 0)], x + w / 2, 44, 20, '#f2e2b8', 'Georgia, serif', 'center', w - 20);
      g.fillStyle = '#4b3324'; g.fillRect(x, y, w, h);
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#3a2a1c'); gr.addColorStop(1, '#c08850'); g.fillStyle = gr; g.fillRect(x + 50, y + 6, w - 100, h - 6);
      for (let s = 0; s < 4; s++) { g.fillStyle = shade('#6a4a30', (r() - 0.5) * 0.2); g.fillRect(x + 50 + s * 29 + 2, y + 30 + r() * 30, 24, 10); g.fillStyle = ['#c84a2a', '#e8c25a', '#7a9a4a', '#eee'][s]; g.fillRect(x + 54 + s * 29, y + 24 + r() * 30, 8, 6); }
      g.fillStyle = '#d8ccb4'; g.fillRect(x + 50, y + h - 46, w - 100, 46); g.fillStyle = 'rgba(0,0,0,0.15)'; for (let k = 0; k < 6; k++) g.fillRect(x + 50 + r() * (w - 110), y + h - 44 + r() * 40, 10, 4);
      for (const [sx, sw] of [[x + 4, 46], [x + w - 50, 46]]) { for (let k = 0; k < 3; k++) { g.fillStyle = shade('#7a4e2e', (k % 2 ? -0.12 : 0.05)); g.fillRect(sx + k * 15, y + 4, 14, h - 4); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(sx + k * 15 + 2, y + 20, 10, 1); g.fillRect(sx + k * 15 + 2, y + h / 2, 10, 1); } }
      g.fillStyle = '#e8dcc2'; g.fillRect(x - 6, y - 6, w + 12, 6); g.fillRect(x - 6, y, 6, h); g.fillRect(x + w, y, 6, h);
      g.strokeStyle = '#2a2522'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w + 8, 30); g.lineTo(x + w + 22, 30); g.lineTo(x + w + 22, 40); g.stroke(); g.fillStyle = '#ffcf85'; g.beginPath(); g.arc(x + w + 22, 45, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,120,0.18)'; g.beginPath(); g.arc(x + w + 22, 45, 16, 0, 7); g.fill();
    }
    g.fillStyle = '#bfb29a'; g.fillRect(0, 244, 512, 12);
  } };
P.G2 = { name: 'Rusticated arch, glass shopfront', group: 'ground', w: 512, h: 256, note: 'Heavy stone voussoirs, a lit glass shopfront set back in the arch, a neon word in sunset red.',
  draw(g, r) {
    g.fillStyle = '#cdbf9f'; g.fillRect(0, 0, 512, 256);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 9; i++) { const x = i * 64 + (j % 2 ? 32 : 0), y = j * 32; g.fillStyle = shade('#d5c7a8', (r() - 0.5) * 0.15); g.fillRect(x + 3, y + 3, 58, 26); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 3, y + 3, 58, 2); }
    for (const [i, cx] of [[0, 128], [1, 384]]) {
      const w = 180, x = cx - w / 2, y = 30, h = 226;
      for (let k = 0; k < 13; k++) { const a0 = Math.PI + (k / 13) * Math.PI, a1 = Math.PI + ((k + 1) / 13) * Math.PI, R0 = w / 2, R1 = w / 2 + 26 + (k % 2) * 8; g.fillStyle = shade('#e2d6bb', (r() - 0.5) * 0.12); g.beginPath(); g.arc(cx, y + w / 2, R1, a0 + 0.01, a1 - 0.01); g.arc(cx, y + w / 2, R0, a1 - 0.01, a0 + 0.01, true); g.fill(); }
      g.fillStyle = '#3a2f26'; archPath(g, x, y, w, h); g.fill();
      g.save(); archPath(g, x + 8, y + 8, w - 16, h - 8); g.clip();
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#5a3a22'); gr.addColorStop(1, '#f0b870'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      for (let s = 0; s < 6; s++) { g.fillStyle = 'rgba(60,35,20,0.6)'; g.fillRect(x + 20 + s * 25, y + 130 + r() * 40, 18, 60); }
      g.fillStyle = '#2a211b'; for (const mx of [x + 60, x + 120]) g.fillRect(mx, y, 3, h); g.fillRect(x, y + 92, w, 3);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(x, y + 200); g.lineTo(x + 120, y + 40); g.lineTo(x + 150, y + 40); g.lineTo(x + 20, y + 220); g.fill(); g.restore();
      neonText(g, ['VINVM', 'TABERNA'][i], cx, y + 62, 28, i ? '#ff7a1a' : '#ff3a1e');
      g.fillStyle = '#2a2522'; g.fillRect(x + 20, y + 200, w - 40, 3);
    }
  } };
P.G3 = { name: 'Thermopolium bar', group: 'ground', w: 512, h: 256, note: 'Inlaid marble counter, a roller shutter half down with tags, striped awning, painted menu.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 256, '#c98d64', r, 50, 0.08);
    const x = 30, w = 452, y = 70;
    g.fillStyle = '#2a201a'; g.fillRect(x, y, w, 186);
    const gr = g.createLinearGradient(0, y, 0, 256); gr.addColorStop(0, '#5a3a24'); gr.addColorStop(1, '#e8a860'); g.fillStyle = gr; g.fillRect(x + 6, y + 50, w - 12, 136);
    for (let k = 0; k < 5; k++) { g.fillStyle = '#d9c9a0'; g.fillRect(x + 30 + k * 85, y + 62, 40, 4); for (let b = 0; b < 4; b++) { g.fillStyle = ['#5a2a22', '#3a5a2a', '#7a5a1a', '#2a3a5a'][(b + k) % 4]; g.fillRect(x + 32 + b * 10 + k * 85, y + 50, 7, 12); } }
    g.fillStyle = '#9a9690'; g.fillRect(x + 6, y, w - 12, 50); for (let yy = y + 3; yy < y + 50; yy += 4) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 6, yy, w - 12, 1); }
    g.save(); g.font = 'bold 22px Impact, Arial'; g.fillStyle = '#d23a22'; g.fillText('SVBVRA', x + 40, y + 34); g.fillStyle = '#1a1a1a'; g.font = 'bold 16px Arial'; g.fillText('M·V·X', x + 300, y + 30); g.strokeStyle = '#e8b030'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 180, y + 40); g.bezierCurveTo(x + 200, y + 10, x + 230, y + 45, x + 255, y + 18); g.stroke(); g.restore();
    const cy = y + 120; g.fillStyle = '#ece6da'; g.fillRect(x + 6, cy, w - 12, 66);
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#8a2a26', '#3a5a4a', '#c8a050', '#2a2a2a', '#d0c8b8'][(r() * 5) | 0]; const px = x + 10 + r() * (w - 30), py = cy + 8 + r() * 50, s = 6 + r() * 12; g.save(); g.translate(px, py); g.rotate(r()); g.fillRect(-s / 2, -s / 2, s, s * 0.6); g.restore(); }
    g.fillStyle = '#bdb4a2'; g.fillRect(x + 2, cy - 4, w - 4, 6);
    for (let k = 0; k < 3; k++) { g.fillStyle = '#4a4038'; g.beginPath(); g.ellipse(x + 100 + k * 120, cy - 1, 16, 3, 0, 0, 7); g.fill(); }
    for (let s = 0; s < 18; s++) { g.fillStyle = s % 2 ? '#efe4cc' : '#b8382a'; g.beginPath(); g.moveTo(x + s * 25.1, 40); g.lineTo(x + (s + 1) * 25.1, 40); g.lineTo(x + (s + 1) * 25.1, 64); g.lineTo(x + s * 25.1, 64); g.fill(); }
    for (let s = 0; s < 18; s++) { g.fillStyle = s % 2 ? '#efe4cc' : '#b8382a'; g.beginPath(); g.moveTo(x + s * 25.1, 64); g.lineTo(x + (s + 1) * 25.1, 64); g.lineTo(x + (s + 0.5) * 25.1, 74); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 74, w, 6);
    g.fillStyle = '#1e1a16'; g.fillRect(x, 6, 150, 28); text(g, 'CALDA · VINVM · PANIS', x + 75, 20, 12, '#f0e2c0', 'Georgia, serif', 'center', 140);
  } };
/* ---------------- TOPS AND TOWERS ---------------- */
P.P1 = { name: 'Bronze arched lattice', group: 'top', note: 'Dark glass behind a bronze grid of stacked arches, two per bay; reads as Roman even from far away.',
  draw(g, r) {
    glass(g, 0, 0, 512, 512, r, { mull: false, border: false, top: '#5e6670', mid: '#2a2f36', bot: '#171a1e' });
    for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) if (r() < 0.22) { g.fillStyle = `rgba(255,190,110,${0.3 + r() * 0.35})`; g.fillRect(i * 32 + 3, j * 64 + 22, 26, 40); }
    g.fillStyle = 'rgba(255,255,255,0.07)'; for (let k = 0; k < 5; k++) { const x = r() * 512; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 140, 512); g.lineTo(x - 200, 512); g.fill(); }
    const bronze = (lw, c) => { g.strokeStyle = c; g.lineWidth = lw; for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, y + 64); g.lineTo(x, y + 18); g.arc(x + 16, y + 18, 16, Math.PI, 0); g.lineTo(x + 32, y + 64); g.stroke(); } };
    bronze(4.5, '#5a3a18'); bronze(3, '#b8843e'); bronze(1, 'rgba(255,225,160,0.55)');
    for (let y = 0; y < 512; y += 64) { const gg = g.createLinearGradient(0, y - 4, 0, y + 6); gg.addColorStop(0, '#e2b468'); gg.addColorStop(0.5, '#a87232'); gg.addColorStop(1, '#4a2e12'); g.fillStyle = gg; g.fillRect(0, y - 3, 512, 9); }
    for (let x = 0; x < 512; x += 128) { g.fillStyle = '#8a5e28'; g.fillRect(x - 3, 0, 6, 512); g.fillStyle = 'rgba(255,220,150,0.5)'; g.fillRect(x - 1, 0, 1.5, 512); }
  } };
P.P2 = { name: 'Giant-order arcade tower', group: 'top', note: 'Marble arches two floors tall, the floor slab visible through the glass behind.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#efe9dc', r, 30, 0.04);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 128 + 16, y = j * 128 + 8, w = 96, h = 118;
      g.save(); archPath(g, x, y, w, h); g.clip(); glass(g, x, y, w, h, r, { mull: false, border: false, lit: 0.0 });
      for (const fy of [y + 58, y + 118]) { g.fillStyle = '#b9b2a2'; g.fillRect(x, fy - 4, w, 5); }
      if (r() < 0.4) { g.fillStyle = 'rgba(255,195,120,0.45)'; g.fillRect(x, y + 64, w, 50); } if (r() < 0.3) { g.fillStyle = 'rgba(255,195,120,0.4)'; g.fillRect(x, y + 10, w, 44); }
      g.fillStyle = '#d8cfba'; for (let k = 1; k < 4; k++) g.fillRect(x + (k * w) / 4 - 1, y, 2, h); g.restore();
      g.strokeStyle = '#cfc5ae'; g.lineWidth = 3; archPath(g, x, y, w, h); g.stroke();
      g.fillStyle = '#e8dfca'; g.fillRect(x + w / 2 - 6, y - 2, 12, 10);
    }
    for (let i = 0; i <= 4; i++) { const x = i * 128; const cg = g.createLinearGradient(x - 9, 0, x + 9, 0); cg.addColorStop(0, '#cfc6b2'); cg.addColorStop(0.5, '#fbf7ee'); cg.addColorStop(1, '#bcb39e'); g.fillStyle = cg; g.fillRect(x - 9, 0, 18, 512); for (let k = -6; k <= 6; k += 4) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + k, 0, 1, 512); } }
  } };
P.P3 = { name: 'Porphyry and gold', group: 'top', note: 'Speckled dark red stone panels, gold window frames and a gold band at every floor. Imperial.',
  draw(g, r) {
    g.fillStyle = '#5e1f22'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.7 ? `rgba(230,190,170,${0.2 + r() * 0.4})` : 'rgba(20,5,5,0.5)'; g.fillRect(r() * 512, r() * 512, 1 + r() * 1.6, 1 + r() * 1.6); }
    for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, 0, 1, 512); }
    for (let f = 0; f < 8; f++) { const y0 = f * FL;
      const gg = g.createLinearGradient(0, y0, 0, y0 + 6); gg.addColorStop(0, '#f6d77a'); gg.addColorStop(0.5, '#b8862e'); gg.addColorStop(1, '#6e4a14'); g.fillStyle = gg; g.fillRect(0, y0, 512, 6);
      for (let b = 0; b < 8; b++) { const x = b * B + 14, y = y0 + 14, w = 36, h = 44; glass(g, x, y, w, h, r, { lit: 0.18, frame: '#d4a448' }); g.strokeStyle = '#c4943c'; g.lineWidth = 3; g.strokeRect(x - 2, y - 2, w + 4, h + 4); }
    }
  } };
/* ---------------- SIDE WALLS, POSTERS, FRESCOES ---------------- */
P.S1 = { name: 'Ghost of the old neighbour', group: 'side', note: 'Where a building was torn down: outline of its roof and floors, old room paint and tiles, a flue scar, tie plates, ivy.',
  draw(g, r) {
    bricks(g, 0, 0, 512, 512, '#9e5a40', '#bfa58c', r, 14, 5);
    const rooms = [[30, 300, 200, 150, '#7f9a9a'], [250, 300, 220, 150, '#c9a46a'], [30, 150, 200, 140, '#b88878'], [250, 150, 220, 140, '#8b9a72']];
    for (const [x, y, w, h, c] of rooms) { g.fillStyle = c; g.globalAlpha = 0.7; g.fillRect(x, y, w, h); g.globalAlpha = 1; for (let i = 0; i < 14; i++) { g.save(); ragged(g, x + r() * w, y + r() * h, 6 + r() * 14, r); g.clip(); bricks(g, x - 20, y - 20, w + 40, h + 40, '#9e5a40', '#bfa58c', r, 14, 5); g.restore(); } }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { g.fillStyle = (i + j) % 2 ? '#e8e2d6' : '#3a6a8a'; g.fillRect(260 + i * 12, 400 + j * 12, 11, 11); }
    g.strokeStyle = 'rgba(70,40,30,0.7)'; g.lineWidth = 7; g.beginPath(); g.moveTo(20, 140); g.lineTo(256, 30); g.lineTo(492, 140); g.stroke();
    for (const y of [145, 295, 455]) { g.fillStyle = 'rgba(60,35,25,0.65)'; g.fillRect(20, y, 472, 6); }
    g.strokeStyle = 'rgba(60,35,25,0.5)'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 6; k++) { g.moveTo(120 + k * 12, 445 - k * 25); g.lineTo(132 + k * 12, 445 - k * 25); g.lineTo(132 + k * 12, 420 - k * 25); } g.stroke();
    g.fillStyle = 'rgba(30,22,18,0.55)'; g.fillRect(240, 0, 22, 512);
    for (const [x, y] of [[90, 150], [420, 150], [90, 300], [420, 300]]) { g.fillStyle = '#3a2e28'; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 9, y); g.lineTo(x, y + 10); g.lineTo(x - 9, y); g.fill(); g.fillStyle = 'rgba(120,60,30,0.35)'; g.fillRect(x - 1, y + 10, 3, 30); }
    for (let i = 0; i < 900; i++) { const t = r(); const x = 380 + r() * 132 * (1 - t * 0.4), y = 512 - t * 300; g.fillStyle = ['#3c5a2a', '#4f7036', '#2c4420', '#6a8a3a'][(r() * 4) | 0]; g.beginPath(); g.arc(x, y, 2 + r() * 2.5, 0, 7); g.fill(); }
    streaks(g, 0, 0, 512, 512, r, 30, 0.12);
  } };
P.S2 = { name: 'Peeling poster palimpsest', group: 'side', note: 'Layers of torn posters over a faded painted ad; older paper shows through the tears.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#cfc1a6', r, 70, 0.1);
    g.globalAlpha = 0.35; g.fillStyle = '#5a2a5a'; g.fillRect(30, 40, 452, 150); text(g, 'VINVM · FALERNVM', 256, 115, 46, '#efe2c4', 'Georgia, serif', 'center', 420); g.globalAlpha = 1;
    const posters = [];
    for (let i = 0; i < 26; i++) posters.push([((i % 6) * 84) + (r() - 0.5) * 20, 200 + ((i / 6) | 0) * 80 + (r() - 0.5) * 20 - (i < 6 ? 0 : 0), 70 + r() * 20, 96 + r() * 20, r()]);
    for (const [x, y, w, h, k] of posters) {
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((r() - 0.5) * 0.06);
      const pal = [['#efe4c8', '#8a2a26'], ['#e8c25a', '#1e1a16'], ['#2c4f6a', '#efe4c8'], ['#d8d2c4', '#3a5a4a'], ['#8a2a26', '#f4e2b8']][(k * 5) | 0];
      g.fillStyle = pal[0]; g.beginPath(); g.moveTo(-w / 2, -h / 2);
      for (let t = 0; t <= 8; t++) g.lineTo(-w / 2 + (t / 8) * w, -h / 2 + (r() < 0.3 ? r() * 14 : 0));
      for (let t = 0; t <= 8; t++) g.lineTo(w / 2 - (r() < 0.4 ? r() * 16 : 0), -h / 2 + (t / 8) * h);
      g.lineTo(-w / 2 + r() * 20, h / 2 - r() * 30); g.closePath(); g.fill();
      g.fillStyle = pal[1]; g.fillRect(-w / 2 + 6, -h / 2 + 10, w - 12, 14); g.fillRect(-w / 2 + 6, -h / 2 + 30, (w - 12) * 0.7, 4); g.fillRect(-w / 2 + 6, -h / 2 + 38, (w - 12) * 0.55, 4);
      if (k < 0.5) { g.beginPath(); g.arc(0, h / 8, w / 5, 0, 7); g.fill(); } else { g.fillRect(-w / 4, 0, w / 2, h / 4); }
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-w / 2, -h / 2, w, 3); g.restore();
    }
    for (let i = 0; i < 6; i++) { g.save(); g.strokeStyle = ['#1a1a1a', '#d23a22', '#e8b030'][i % 3]; g.lineWidth = 3; g.beginPath(); const x = r() * 440, y = 200 + r() * 290; g.moveTo(x, y); g.bezierCurveTo(x + 20, y - 30, x + 40, y + 20, x + 70, y - 10); g.stroke(); g.restore(); }
    streaks(g, 0, 0, 512, 512, r, 40, 0.12);
  } };
P.S3 = { name: 'Election wall (programmata)', group: 'side', note: 'Whitewash with painted red and black election notices in Pompeii style, small wheat-pasted bills, chalk tally marks.',
  draw(g, r) {
    mottle(g, 0, 0, 512, 512, '#ece6d8', r, 60, 0.06);
    const V = ['C · IVLIVM · POLYBIVM', 'AED · O · V · F', 'M · CASELLIVM · MARCELLVM', 'CN · HELVIVM · SABINVM', 'AED · D · R · P', 'A · VETTIVM · FIRMVM', 'II · VIR · I · D'];
    let y = 46; for (let i = 0; i < 7; i++) { const col = i % 3 === 2 ? '#1e1a16' : '#a82a1e'; g.save(); g.globalAlpha = 0.65 + r() * 0.3; text(g, V[i], 256 + (r() - 0.5) * 40, y, 28 + r() * 10, col, '"Trebuchet MS", Arial', 'center', 460); g.restore(); y += 44 + r() * 10; }
    for (let i = 0; i < 8; i++) { const x = 20 + (i % 4) * 125 + r() * 10, py = 360 + ((i / 4) | 0) * 72; g.fillStyle = ['#f4ecd8', '#e9d9a8', '#d8e0d4'][i % 3]; g.save(); g.translate(x, py); g.rotate((r() - 0.5) * 0.08); g.fillRect(0, 0, 100, 62); g.fillStyle = '#2a2420'; g.fillRect(8, 8, 84, 8); for (let k = 0; k < 4; k++) g.fillRect(8, 22 + k * 8, 40 + r() * 44, 3); if (r() < 0.5) { g.fillStyle = 'rgba(236,230,216,1)'; g.beginPath(); g.moveTo(60, 62); g.lineTo(100, 30); g.lineTo(100, 62); g.fill(); } g.restore(); }
    g.strokeStyle = 'rgba(40,40,40,0.6)'; g.lineWidth = 1.5; for (let k = 0; k < 12; k++) { const x = 400 + (k % 5) * 6 + ((k / 5) | 0) * 40; g.beginPath(); g.moveTo(x, 330); g.lineTo(x + 1, 348); g.stroke(); if (k % 5 === 4) { g.beginPath(); g.moveTo(x - 26, 345); g.lineTo(x + 4, 332); g.stroke(); } }
    for (let i = 0; i < 5; i++) { const cx = r() * 512, cy = r() * 512, rad = 25 + r() * 30, rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad); rg.addColorStop(0, 'rgba(150,130,100,0.35)'); rg.addColorStop(1, 'rgba(150,130,100,0)'); g.fillStyle = rg; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
    g.fillStyle = 'rgba(120,100,80,0.25)'; g.fillRect(0, 470, 512, 42); streaks(g, 0, 0, 512, 512, r, 30, 0.08);
  } };
P.S4 = { name: 'Faded painted advert', group: 'side', note: 'A huge hand-painted ad for garum, sun-faded, brick showing through the worn paint, a neon outline added later.',
  draw(g, r) {
    bricks(g, 0, 0, 512, 512, '#a65d40', '#c2a68a', r, 14, 5);
    const paint = (fn) => { g.save(); fn(); g.restore(); };
    paint(() => { g.globalAlpha = 0.8; g.fillStyle = '#e6d2a6'; g.fillRect(30, 40, 452, 432); g.fillStyle = '#8a2a26'; g.fillRect(44, 54, 424, 404); g.fillStyle = '#e6d2a6'; g.fillRect(56, 66, 400, 380); });
    text(g, 'GARVM', 256, 120, 74, '#8a2a26', 'Georgia, serif'); text(g, 'OPTIMVM · POMPEIANVM', 256, 175, 22, '#3a2a1c', 'Georgia, serif', 'center', 360);
    g.save(); g.translate(256, 320); g.fillStyle = '#b8683a'; g.beginPath(); g.moveTo(-14, -110); g.lineTo(14, -110); g.lineTo(16, -90); g.bezierCurveTo(70, -70, 70, 40, 20, 90); g.lineTo(0, 120); g.lineTo(-20, 90); g.bezierCurveTo(-70, 40, -70, -70, -16, -90); g.closePath(); g.fill();
    g.strokeStyle = '#b8683a'; g.lineWidth = 7; g.beginPath(); g.moveTo(-14, -92); g.quadraticCurveTo(-46, -90, -34, -50); g.moveTo(14, -92); g.quadraticCurveTo(46, -90, 34, -50); g.stroke();
    g.fillStyle = 'rgba(255,240,210,0.35)'; g.beginPath(); g.ellipse(-22, -10, 8, 50, 0.1, 0, 7); g.fill(); g.restore();
    text(g, 'A·VMBRICIVS·SCAVRVS', 256, 438, 16, '#3a2a1c', 'Georgia, serif', 'center', 360);
    for (let i = 0; i < 2200; i++) { const x = r() * 512, y = r() * 512; if (r() < 0.55) { g.fillStyle = 'rgba(166,93,64,0.75)'; g.fillRect(x, y, 2 + r() * 6, 1 + r() * 3); } }
    { const fg = g.createLinearGradient(0, 0, 0, 512); fg.addColorStop(0, 'rgba(255,248,230,0.28)'); fg.addColorStop(0.5, 'rgba(255,248,230,0.05)'); fg.addColorStop(1, 'rgba(255,248,230,0.18)'); g.fillStyle = fg; g.fillRect(0, 0, 512, 512); }
    neonLine(g, [[60, 70], [452, 70], [452, 442], [60, 442], [60, 70]], '#ff7a1a', 2.2);
    streaks(g, 0, 0, 512, 512, r, 50, 0.14);
  } };
P.S5 = { name: 'Pompeian fresco', group: 'side', note: 'Red panels on a black dado, painted columns and garlands, a small landscape in the middle; cracked, plaster lost in patches.',
  draw(g, r) {
    g.fillStyle = '#1c1816'; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#2a211c'; g.fillRect(0, 400, 512, 112); for (let i = 0; i < 6; i++) { g.strokeStyle = '#b89a5a'; g.lineWidth = 1; g.strokeRect(10 + i * 84, 412, 70, 86); g.fillStyle = 'rgba(190,150,80,0.4)'; g.beginPath(); g.arc(45 + i * 84, 455, 10, 0, 7); g.fill(); }
    for (const [x, w] of [[16, 140], [186, 140], [356, 140]]) { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#8e2a1e'); gr.addColorStop(0.5, '#a8361f'); gr.addColorStop(1, '#8a281c'); g.fillStyle = gr; g.fillRect(x, 40, w, 350); g.strokeStyle = '#e6c88a'; g.lineWidth = 2; g.strokeRect(x + 8, 48, w - 16, 334); g.strokeStyle = 'rgba(230,200,138,0.5)'; g.lineWidth = 1; g.strokeRect(x + 14, 54, w - 28, 322); }
    for (const x of [171, 341]) { const cg = g.createLinearGradient(x - 8, 0, x + 8, 0); cg.addColorStop(0, '#8a6a3a'); cg.addColorStop(0.5, '#e8c880'); cg.addColorStop(1, '#7a5a2a'); g.fillStyle = cg; g.fillRect(x - 6, 30, 12, 370); g.fillStyle = '#e8c880'; g.fillRect(x - 10, 26, 20, 8); g.fillRect(x - 10, 394, 20, 8); }
    g.fillStyle = '#2a211c'; g.fillRect(0, 0, 512, 30); g.fillStyle = '#d8b870'; for (let x = 4; x < 512; x += 16) g.fillRect(x, 22, 8, 6);
    g.strokeStyle = '#4a6a2a'; g.lineWidth = 5; for (const [a, b2] of [[16, 156], [186, 326], [356, 496]]) { g.beginPath(); g.moveTo(a + 10, 64); g.quadraticCurveTo((a + b2) / 2, 110, b2 - 10, 64); g.stroke(); for (let k = 0; k < 14; k++) { const t = k / 13; const xx = a + 10 + t * (b2 - a - 20), yy = 64 + 4 * 46 * t * (1 - t) / 1; g.fillStyle = ['#c84a3a', '#e8c25a', '#6a8a3a'][k % 3]; g.beginPath(); g.arc(xx, yy, 3, 0, 7); g.fill(); } }
    g.save(); g.beginPath(); g.rect(206, 150, 100, 110); g.clip(); const sk = g.createLinearGradient(0, 150, 0, 260); sk.addColorStop(0, '#d8e0d0'); sk.addColorStop(1, '#a8b890'); g.fillStyle = sk; g.fillRect(206, 150, 100, 110);
    g.fillStyle = '#7a8a5a'; g.beginPath(); g.moveTo(206, 240); g.quadraticCurveTo(250, 200, 306, 230); g.lineTo(306, 260); g.lineTo(206, 260); g.fill();
    g.fillStyle = '#efe6d0'; g.fillRect(242, 206, 30, 18); g.beginPath(); g.moveTo(238, 206); g.lineTo(257, 194); g.lineTo(276, 206); g.fill(); g.fillStyle = '#a08a6a'; for (let k = 0; k < 4; k++) g.fillRect(245 + k * 7, 209, 2, 15);
    g.fillStyle = '#3a5a2a'; for (const tx of [220, 292]) { g.beginPath(); g.ellipse(tx, 222, 6, 18, 0, 0, 7); g.fill(); } g.restore(); g.strokeStyle = '#e6c88a'; g.lineWidth = 3; g.strokeRect(206, 150, 100, 110);
    for (const cx of [86, 426]) { g.fillStyle = '#e6c88a'; g.beginPath(); g.moveTo(cx, 190); g.lineTo(cx + 12, 210); g.lineTo(cx, 230); g.lineTo(cx - 12, 210); g.fill(); }
    for (let i = 0; i < 7; i++) { const x = r() * 512, y = r() * 512, rw = 20 + r() * 50; g.save(); ragged(g, x, y, rw * 1.1, r); g.fillStyle = '#d8ccb4'; g.fill(); g.restore(); g.save(); ragged(g, x, y, rw * 0.8, r); g.clip(); bricks(g, x - rw, y - rw, rw * 2, rw * 2, '#9e5a40', '#c2a68a', r); g.restore(); }
    g.strokeStyle = 'rgba(20,12,10,0.55)'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 30; y += 8 + r() * 14; g.lineTo(x, y); } g.stroke(); }
    streaks(g, 0, 0, 512, 512, r, 40, 0.1);
  } };
P.S6 = { name: 'Imperial mural', group: 'side', note: 'Modern state mural in sunset colours: a spread eagle in profile gripping the thunderbolt (the lightning god), rays, an SPQR band; weathered.',
  draw(g, r) {
    const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, '#3a1a2a'); sky.addColorStop(0.45, '#c2421e'); sky.addColorStop(0.8, '#f0a040'); sky.addColorStop(1, '#f6d27a'); g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
    g.save(); g.translate(256, 300); for (let k = 0; k < 24; k++) { g.rotate(Math.PI / 12); g.fillStyle = k % 2 ? 'rgba(255,220,150,0.18)' : 'rgba(120,30,20,0.12)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -400); g.lineTo(30, -400); g.fill(); } g.restore();
    g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(256, 300, 70, 0, 7); g.fill();
    g.save(); g.translate(256, 236); const ink = '#2a1410', ink2 = '#43231a', gold = '#ffcf5a';
    const leaf = (x, y, ang, len, wid, col, edge) => { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, -wid * 0.5); g.quadraticCurveTo(len * 0.6, -wid * 0.7, len, 0); g.quadraticCurveTo(len * 0.6, wid * 0.7, 0, wid * 0.5); g.closePath(); g.fillStyle = col; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.moveTo(4, 0); g.lineTo(len * 0.85, 0); g.stroke(); } g.restore(); };
    for (const sg of [1, -1]) { g.save(); g.scale(sg, 1);
      // tail-side to tip: long primaries fanning out from the wrist, raised wings
      for (let k = 0; k < 9; k++) { const t = k / 8; leaf(78, -62, -1.75 + t * 1.55, 118 + Math.sin(t * Math.PI) * 46, 17, ink, 'rgba(255,207,90,0.45)'); }
      // secondaries along the arm, hanging down
      for (let k = 0; k < 6; k++) leaf(26 + k * 10, -38 - k * 4, 0.75 + k * 0.1, 70 - k * 4, 16, ink2, 'rgba(255,207,90,0.35)');
      // covert mass: shoulder to wrist
      g.fillStyle = ink; g.beginPath(); g.moveTo(10, -30); g.quadraticCurveTo(40, -92, 96, -78); g.quadraticCurveTo(100, -50, 80, -34); g.quadraticCurveTo(50, -10, 14, 6); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,207,90,0.4)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(22 + k * 6, -30 + k * 10); g.quadraticCurveTo(55, -70 + k * 12, 88, -62 + k * 10); g.stroke(); }
      g.restore(); }
    // tail fan
    for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + (k - 3) * 0.16; leaf(0, 62, a, 64, 15, k % 2 ? ink2 : ink, 'rgba(255,207,90,0.4)'); }
    // body: chest tapering to the tail
    g.fillStyle = ink; g.beginPath(); g.moveTo(0, -44); g.bezierCurveTo(30, -36, 34, 20, 12, 66); g.lineTo(-12, 66); g.bezierCurveTo(-34, 20, -30, -36, 0, -44); g.fill();
    g.strokeStyle = 'rgba(255,207,90,0.35)'; g.lineWidth = 1; for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) { const cx = i * 9 + (j % 2) * 4.5, cy = -20 + j * 12; if (Math.abs(cx) < 22 - j * 1.5) { g.beginPath(); g.arc(cx, cy, 5, 0.2, Math.PI - 0.2); g.stroke(); } }
    // neck and head in profile, looking right
    g.fillStyle = ink; g.beginPath(); g.moveTo(-12, -38); g.quadraticCurveTo(-10, -62, 6, -74); g.quadraticCurveTo(24, -80, 30, -66); g.quadraticCurveTo(24, -52, 14, -40); g.closePath(); g.fill();
    g.fillStyle = gold; g.beginPath(); g.moveTo(26, -72); g.quadraticCurveTo(44, -72, 46, -58); g.quadraticCurveTo(44, -52, 39, -50); g.quadraticCurveTo(40, -56, 34, -58); g.lineTo(24, -60); g.closePath(); g.fill();
    g.fillStyle = ink; g.fillRect(26, -63, 12, 1.5);
    g.fillStyle = gold; g.beginPath(); g.arc(17, -67, 3, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(17.6, -67, 1.4, 0, 7); g.fill();
    g.fillStyle = ink; g.beginPath(); g.moveTo(8, -76); g.lineTo(-4, -84); g.lineTo(2, -72); g.fill();
    // feathered thighs and talons on the thunderbolt
    for (const sg of [1, -1]) { g.fillStyle = ink2; g.beginPath(); g.ellipse(sg * 16, 46, 11, 18, sg * 0.3, 0, 7); g.fill();
      g.strokeStyle = gold; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(sg * 20, 60); g.lineTo(sg * 24, 76); g.stroke();
      for (const d of [-6, 0, 6]) { g.beginPath(); g.moveTo(sg * 24, 76); g.quadraticCurveTo(sg * (24 + d * 1.4), 82, sg * (22 + d * 1.6), 88); g.stroke(); } }
    // thunderbolt: Jupiter's, held across the talons, zigzag bolts out of both ends
    g.fillStyle = gold; g.beginPath(); g.ellipse(0, 86, 46, 7, 0, 0, 7); g.fill(); g.fillStyle = '#b8862e'; for (const x of [-30, 0, 30]) g.fillRect(x - 3, 80, 6, 12);
    g.strokeStyle = gold; g.lineWidth = 3.5; g.lineJoin = 'miter';
    for (const sg of [1, -1]) for (const dy of [-12, 0, 12]) { g.beginPath(); g.moveTo(sg * 44, 86); g.lineTo(sg * 64, 86 + dy * 0.6 - 6); g.lineTo(sg * 72, 86 + dy * 0.8 + 4); g.lineTo(sg * 92, 86 + dy * 1.6); g.stroke(); }
    g.restore();
    g.fillStyle = '#2a1410'; g.fillRect(0, 430, 512, 56); g.fillStyle = '#c9963c'; g.fillRect(0, 434, 512, 3); g.fillRect(0, 479, 512, 3); text(g, 'S · P · Q · R', 256, 458, 32, '#f2d68a', 'Georgia, serif');
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '230,215,190' : '60,40,30'},${0.15 + r() * 0.3})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 4, 1 + r() * 2); }
    for (const [px, py] of [[40, 380], [470, 60], [70, 40], [420, 390], [140, 410]]) { g.save(); ragged(g, px, py, 8 + r() * 14, r); g.fillStyle = '#cfc4ae'; g.fill(); g.restore(); }
    g.strokeStyle = '#6d6a64'; g.lineWidth = 9; g.beginPath(); g.moveTo(470, 0); g.lineTo(470, 512); g.stroke(); g.strokeStyle = '#8c8a84'; g.lineWidth = 3; g.stroke();
    streaks(g, 0, 0, 512, 512, r, 50, 0.16);
  } };
window.PROPOSALS = P;
