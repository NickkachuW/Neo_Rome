// Animated screens, t in seconds over a 6 s loop. In the game: the ticker is a UV scroll on its own strip, headlines and
// ad slides are frames of one atlas texture switched by offset, flicker is the emissive intensity. No per-frame redraws.
const HEAD = [['AQVAEDVCTVS · NOVVS', 'APERITVR · KAL · OCT'], ['LVDI · CIRCENSES · CRAS', 'XXIV · MISSVS · IN · CIRCO'], ['FRVMENTVM · ADVENIT', 'NAVES · OSTIAE · XII']];
const TICK = 'LVDI · CIRCENSES · CRAS   ·   PRETIVM · FRVMENTI · IV · AS   ·   CAELVM · SERENVM   ·   VIA · APPIA · CLAVSA   ·   ';
function newsScreen(g, t, r) {
  g.fillStyle = '#2a2624'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#100c0a'; g.fillRect(12, 12, 488, 232);
  const bg = g.createLinearGradient(0, 12, 0, 244); bg.addColorStop(0, '#2a0e08'); bg.addColorStop(1, '#120604'); g.fillStyle = bg; g.fillRect(16, 16, 480, 224);
  g.fillStyle = '#ff5a1e'; g.fillRect(16, 16, 480, 38); text(g, 'NVNTIA · VRBIS', 140, 36, 22, '#1a0a06', 'Georgia, serif');
  const sec = Math.floor(t) % 60; text(g, 'HORA · XI' + (sec % 2 ? ' ·' : '  '), 440, 36, 18, '#1a0a06', 'Georgia, serif');
  const flick = (Math.sin(t * 23) > 0.92) ? 0.45 : 1; g.globalAlpha = flick;
  g.fillStyle = '#ffb43c'; g.beginPath(); g.moveTo(60, 74); g.lineTo(86, 74); g.lineTo(70, 110); g.lineTo(88, 110); g.lineTo(50, 174); g.lineTo(62, 126); g.lineTo(44, 126); g.closePath(); g.fill(); g.globalAlpha = 1;
  const hi = Math.floor(t / 2) % 3, ph = (t % 2) / 2, a = ph < 0.1 ? ph / 0.1 : ph > 0.9 ? (1 - ph) / 0.1 : 1; // headline every 2 s with a quick fade
  g.globalAlpha = a; text(g, HEAD[hi][0], 290, 86, 24, '#ffd8a0', 'Georgia, serif', 'center', 360); text(g, HEAD[hi][1], 290, 116, 18, '#ff9a5a', 'Georgia, serif', 'center', 360);
  const rr = rng(hi + 7); g.fillStyle = '#ff7a1a'; for (let k = 0; k < 4; k++) g.fillRect(120, 140 + k * 14, 340 * (0.6 + rr() * 0.4), 5); g.globalAlpha = 1;
  g.fillStyle = '#ff5a1e'; g.fillRect(16, 206, 480, 28);
  g.save(); g.beginPath(); g.rect(16, 206, 480, 28); g.clip(); g.font = 'bold 14px Arial'; g.textBaseline = 'middle'; g.fillStyle = '#1a0a06'; const tw = g.measureText(TICK).width; const off = (t / 6) * tw; g.fillText(TICK, 16 - off, 220); g.fillText(TICK, 16 - off + tw, 220); g.restore();
  for (let y = 16; y < 240; y += 3) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(16, y, 480, 1); }
  const sy = 16 + ((t * 60) % 224); g.fillStyle = 'rgba(255,200,150,0.06)'; g.fillRect(16, sy, 480, 10); // rolling scan band
  const gl = g.createLinearGradient(16, 16, 300, 240); gl.addColorStop(0, 'rgba(255,255,255,0.10)'); gl.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(16, 16, 480, 224);
}
const SLIDES = [['GARVM', 'AETERNVM', 'II · AS', '#9a4a26', '#3a0e1a'], ['VINVM', 'FALERNVM', 'IV · AS', '#5a2a5a', '#1e0a1e'], ['OLEVM', 'SABINVM', 'III · AS', '#b8902e', '#2a1a06']];
function adScreen(g, t, r) {
  g.fillStyle = '#2a2624'; g.fillRect(0, 0, 512, 256);
  const si = Math.floor(t / 2) % 3, ph = (t % 2) / 2, a = ph > 0.85 ? (1 - ph) / 0.15 : ph < 0.15 ? ph / 0.15 : 1;
  const [w1, w2, pr, jar, top] = SLIDES[si];
  const bg = g.createLinearGradient(0, 16, 0, 240); bg.addColorStop(0, top); bg.addColorStop(0.55, '#c8401e'); bg.addColorStop(1, '#f6b04a'); g.fillStyle = bg; g.fillRect(14, 14, 484, 228);
  g.save(); g.beginPath(); g.rect(14, 14, 484, 228); g.clip(); g.translate(140, 150); g.rotate(t * 0.25); for (let k = 0; k < 18; k++) { g.rotate(Math.PI / 9); g.fillStyle = k % 2 ? 'rgba(255,230,170,0.16)' : 'rgba(0,0,0,0)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-20, -300); g.lineTo(20, -300); g.fill(); } g.restore();
  g.globalAlpha = a; const bob = Math.sin(t * Math.PI) * 4;
  g.save(); g.translate(140, 140 + bob); g.scale(0.9, 0.9); body(g, () => { g.beginPath(); g.moveTo(-10, -100); g.lineTo(10, -100); g.lineTo(12, -80); g.bezierCurveTo(60, -60, 60, 40, 14, 80); g.lineTo(0, 108); g.lineTo(-14, 80); g.bezierCurveTo(-60, 40, -60, -60, -12, -80); g.closePath(); }, jar, rng(3));
  g.strokeStyle = jar; g.lineWidth = 9; g.beginPath(); g.moveTo(-11, -88); g.quadraticCurveTo(-44, -86, -36, -46); g.moveTo(11, -88); g.quadraticCurveTo(44, -86, 36, -46); g.stroke();
  g.fillStyle = '#e8c050'; g.fillRect(-36, -10, 72, 18); text(g, w1, 0, -1, 13, '#3a1a0a', 'Georgia, serif'); g.fillStyle = 'rgba(255,240,210,0.4)'; g.beginPath(); g.ellipse(-22, -20, 6, 40, 0.1, 0, 7); g.fill(); g.restore();
  text(g, w1, 360, 84, 56, '#fff0d0', 'Georgia, serif'); text(g, w2, 360, 128, 30, '#ffd8a0', 'Georgia, serif');
  g.globalAlpha = 1; const blink = (t * 2) % 1 < 0.7;
  g.fillStyle = '#1a0a06'; g.beginPath(); g.roundRect(300, 160, 120, 44, 8); g.fill(); if (blink) { g.globalAlpha = a; text(g, pr, 360, 182, 24, '#ffb43c', 'Georgia, serif'); g.globalAlpha = 1; }
  for (let y = 14; y < 242; y += 3) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(14, y, 484, 1); }
  for (let k = 0; k < 3; k++) { g.fillStyle = k === si ? '#ffb43c' : 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(240 + k * 16, 228, 4, 0, 7); g.fill(); }
}
window.ANIM = { newsScreen, adScreen };
