// R2SIGNS, part 1 of 6: the header and the drawing helpers. The parts are pieces of one function, joined in src/js/ORDER.
/* Round 2 signs (9 Dec 2026): the approved drawings of tools/city2/audit/r2/proposals/js (trades.js, signs.js, anim.js
   and the helpers they use from draw.js and myth.js), ported line for line into their own scope.
   - trades: T1-T18 trade frescoes (512 x 256 each) in one atlas, replacing fr0..fr17
   - blades: K1-K18 blade signs (128 x 512) in one atlas, replacing sg0..sg17
   - bannerR2: X1 legion vexillum, X2 festival banner (with the SPQR `banner`)
   - scr3 / scr4 / scrTick: X3 news and X4 garum screens, animated by texture offset, and the news ticker strip
   - vsR2: X5 THERMAE, X6 CAVPONA vertical neon (with vs0..vs3)
   Placed by 30-rome-lot.js (decal with a UV cell, screenDecal), 50-skyline.js, 60-landmarks.js, 90-station-towers. */
const R2SIGNS = (() => {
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
  function speck(g, x, y, w, h, r, n, a) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`;
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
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
  function plaster(g, x, y, w, h, col, r, a = 0.09) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 70; i++) {
      const cx = x + r() * w,
        cy = y + r() * h,
        rad = 20 + r() * 60,
        c = r() < 0.5 ? '255,250,235' : '60,35,20',
        al = a * r();
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      rg.addColorStop(0, `rgba(${c},${al})`);
      rg.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = rg;
      g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '255,250,235' : '70,40,25'},${0.05 + r() * 0.06})`;
      g.lineWidth = 1 + r() * 2;
      const sx = x + r() * w,
        sy = y + r() * h;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (r() - 0.5) * 30, sy + (r() - 0.5) * 8);
      g.stroke();
    }
    speck(g, x, y, w, h, r, (w * h) / 40, 0.14);
  }
  function cracks(g, r, n, x0 = 0, y0 = 0, w = 512, h = 400) {
    g.strokeStyle = 'rgba(30,18,12,0.45)';
    g.lineWidth = 0.9;
    for (let i = 0; i < n; i++) {
      let x = x0 + r() * w,
        y = y0 + r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 7; k++) {
        x += (r() - 0.5) * 28;
        y += (r() - 0.3) * 18;
        g.lineTo(x, y);
        if (r() < 0.25) {
          g.moveTo(x, y);
          g.lineTo(x + (r() - 0.5) * 20, y + r() * 12);
          g.moveTo(x, y);
        }
      }
      g.stroke();
    }
  }
  // painted shading helpers: a soft body with a highlight and a shadow edge, as a fresco painter would block it in
  function body(g, path, base, r, lightDir = -1) {
    g.save();
    path();
    g.fillStyle = base;
    g.fill();
    g.clip();
    const b = g.getTransform();
    path(); // bounds unknown: shade with big gradients
    const gr = g.createLinearGradient(-300, -300, 300, 300);
    gr.addColorStop(0, 'rgba(255,240,210,0.28)');
    gr.addColorStop(0.5, 'rgba(255,240,210,0)');
    gr.addColorStop(0.5, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(20,10,5,0.35)');
    g.fillStyle = gr;
    g.fillRect(-600, -600, 1200, 1200);
    for (let i = 0; i < 120; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '255,235,200' : '30,15,8'},0.08)`;
      g.lineWidth = 1 + r() * 2;
      const sx = (r() - 0.5) * 300,
        sy = (r() - 0.5) * 300;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (r() - 0.5) * 16, sy + 6 + r() * 10);
      g.stroke();
    }
    g.restore();
    g.save();
    path();
    g.strokeStyle = 'rgba(40,20,10,0.55)';
    g.lineWidth = 1.6;
    g.stroke();
    g.restore();
  }
  function drawEagle(g, ink, ink2, gold) {
    const leaf = (x, y, ang, len, wid, col, edge) => {
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(0, -wid * 0.5);
      g.quadraticCurveTo(len * 0.6, -wid * 0.7, len, 0);
      g.quadraticCurveTo(len * 0.6, wid * 0.7, 0, wid * 0.5);
      g.closePath();
      g.fillStyle = col;
      g.fill();
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = 1.2;
        g.stroke();
        g.beginPath();
        g.moveTo(4, 0);
        g.lineTo(len * 0.85, 0);
        g.stroke();
      }
      g.restore();
    };
    const ed = 'rgba(255,215,130,0.5)';
    for (const sg of [1, -1]) {
      g.save();
      g.scale(sg, 1);
      for (let k = 0; k < 9; k++) {
        const t = k / 8;
        leaf(78, -62, -1.75 + t * 1.55, 118 + Math.sin(t * Math.PI) * 46, 17, ink, ed);
      }
      for (let k = 0; k < 6; k++) leaf(26 + k * 10, -38 - k * 4, 0.75 + k * 0.1, 70 - k * 4, 16, ink2, ed);
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(10, -30);
      g.quadraticCurveTo(40, -92, 96, -78);
      g.quadraticCurveTo(100, -50, 80, -34);
      g.quadraticCurveTo(50, -10, 14, 6);
      g.closePath();
      g.fill();
      g.strokeStyle = ed;
      g.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(22 + k * 6, -30 + k * 10);
        g.quadraticCurveTo(55, -70 + k * 12, 88, -62 + k * 10);
        g.stroke();
      }
      g.restore();
    }
    for (let k = 0; k < 7; k++) leaf(0, 62, Math.PI / 2 + (k - 3) * 0.16, 64, 15, k % 2 ? ink2 : ink, ed);
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(0, -44);
    g.bezierCurveTo(30, -36, 34, 20, 12, 66);
    g.lineTo(-12, 66);
    g.bezierCurveTo(-34, 20, -30, -36, 0, -44);
    g.fill();
    g.strokeStyle = ed;
    g.lineWidth = 1;
    for (let j = 0; j < 6; j++)
      for (let i = -2; i <= 2; i++) {
        const cx = i * 9 + (j % 2) * 4.5,
          cy = -20 + j * 12;
        if (Math.abs(cx) < 22 - j * 1.5) {
          g.beginPath();
          g.arc(cx, cy, 5, 0.2, Math.PI - 0.2);
          g.stroke();
        }
      }
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(-12, -38);
    g.quadraticCurveTo(-10, -62, 6, -74);
    g.quadraticCurveTo(24, -80, 30, -66);
    g.quadraticCurveTo(24, -52, 14, -40);
    g.closePath();
    g.fill();
    g.fillStyle = gold;
    g.beginPath();
    g.moveTo(26, -72);
    g.quadraticCurveTo(44, -72, 46, -58);
    g.quadraticCurveTo(44, -52, 39, -50);
    g.quadraticCurveTo(40, -56, 34, -58);
    g.lineTo(24, -60);
    g.closePath();
    g.fill();
    g.fillStyle = gold;
    g.beginPath();
    g.arc(17, -67, 3, 0, 7);
    g.fill();
    g.fillStyle = ink;
    g.beginPath();
    g.arc(17.6, -67, 1.4, 0, 7);
    g.fill();
    for (const sg of [1, -1]) {
      g.fillStyle = ink2;
      g.beginPath();
      g.ellipse(sg * 16, 46, 11, 18, sg * 0.3, 0, 7);
      g.fill();
      g.strokeStyle = gold;
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(sg * 20, 60);
      g.lineTo(sg * 24, 76);
      g.stroke();
      for (const d of [-6, 0, 6]) {
        g.beginPath();
        g.moveTo(sg * 24, 76);
        g.quadraticCurveTo(sg * (24 + d * 1.4), 82, sg * (22 + d * 1.6), 88);
        g.stroke();
      }
    }
    g.fillStyle = gold;
    g.beginPath();
    g.ellipse(0, 86, 46, 7, 0, 0, 7);
    g.fill();
    g.strokeStyle = gold;
    g.lineWidth = 3.5;
    for (const sg of [1, -1])
      for (const dy of [-12, 0, 12]) {
        g.beginPath();
        g.moveTo(sg * 44, 86);
        g.lineTo(sg * 64, 86 + dy * 0.6 - 6);
        g.lineTo(sg * 72, 86 + dy * 0.8 + 4);
        g.lineTo(sg * 92, 86 + dy * 1.6);
        g.stroke();
      }
  }
