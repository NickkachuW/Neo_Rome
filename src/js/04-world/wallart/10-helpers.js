// WALLART, part 1 of 8: the header and the drawing helpers. The parts are pieces of one function, joined in src/js/ORDER.
/* Round 2 wall art (9 Dec 2026), ported from the approved drawings in tools/city2/audit/r2/proposals/js:
   side and party walls S1..S6 (draw.js) and ad walls A1..A3 (ads.js), the twelve myth scenes M1..M12 (myth.js, with
   M4 M7 M11 from fix.js) and the graffiti F1..F12 (myth.js). Everything lives in this scope, so the drawings' short
   helper names cannot clash with the game's. Every drawing is seeded from its key, as in the proposal sheets.
   WALLART.materials(m, L) makes the materials; the picks are in 00-kit.js (wall, frescoWall, fitWall), 30-rome-lot.js
   (party walls, graffiti) and 36-roofs.js (fitted frescoes). */
const WALLART = (() => {
  const rrect = (g, x, y, w, h, rad) => (g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h));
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
  // the ground of a brick wall, a little uneven; the bricks are laid on by the shader (roman-brick.js)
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
  function archPath(g, x, y, w, h) {
    const rr = w / 2;
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + rr);
    g.arc(x + rr, y + rr, rr, Math.PI, 0);
    g.lineTo(x + w, y + h);
    g.closePath();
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
  function ragged(g, cx, cy, rad, r) {
    g.beginPath();
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        rr = rad * (0.6 + r() * 0.5);
      i
        ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7)
        : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7);
    }
    g.closePath();
  }
