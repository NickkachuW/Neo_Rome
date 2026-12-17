window.KIT = (lvl) => {
  if (window.__kit) { W3.scene.remove(window.__kit); }
  const G = (window.__kit = new THREE.Group()); W3.scene.add(G);
  const o = W3.profiles.find(o => o.p.id === 1073), m = o.pr.sm, T = THREE, night = (W3.night || 0);
  const lin = h => new T.Color(h).convertSRGBToLinear();
  const L = (h, e) => { const q = new T.MeshLambertMaterial({ color: lin(h), side: T.DoubleSide }); if (e) { q.emissive = lin(e); q.emissiveIntensity = 0.25 + 0.75 * night; } return q; };
  const M = { bronze: L(0x7a5327), old: L(0x5d3f22), green: L(0x4d7d6b), lead: L(0x6a6e73), copper: L(0xa5582f), iron: L(0x33302e), wood: L(0x6b4a30), red: L(0x8f2a1c), dial: L(0xf0dca8, 0xffc070),
    neon: new T.MeshBasicMaterial({ color: new T.Color(0xff4a1a).multiplyScalar(1.0 + 0.6 * night) }), bulb: new T.MeshBasicMaterial({ color: night > .3 ? 0xffd9a0 : 0xfff1c9 }), window: new T.MeshBasicMaterial({ color: lin(night > .3 ? 0xffb050 : 0x8a6a3c) }), dark: L(0x1c1714), water: L(0x3f7f8c, 0x2a5a66), brick: W3.mats.wall.wkBrick, tin: L(0x77706a) };
  const CL = [0xb5472e, 0xd9a441, 0xe9dcc3, 0x4d6a63, 0x8c3b3b].map(h => L(h));
  const H = (a, b) => hash2(a * 1.37 + 3.1, b * 2.11 + 7.7);
  const P = (s, v, h) => { s = Math.max(0, Math.min(m.len - .1, s)); let i = 0; while (i < m.n - 2 && m.s[i + 1] < s) i++; const t = (s - m.s[i]) / (m.s[i + 1] - m.s[i] || 1); return new T.Vector3(m.x[i] + (m.x[i + 1] - m.x[i]) * t + m.nx[i] * v, profileY(o.pr, s) + h, m.y[i] + (m.y[i + 1] - m.y[i]) * t + m.ny[i] * v); };
  const wallV = (s, sg, h) => { for (let v = 2; v < 4.4; v += .05) { const p = P(s, v * sg, h || 1.6); if (wallAt(p.x, p.z, p.y)) return v; } return null; };
  const add = (g, mat, sh) => { const q = new T.Mesh(g, mat); q.castShadow = sh !== 0; q.receiveShadow = true; G.add(q); return q; };
  const up = new T.Vector3(0, 1, 0);
  const cyl = (a, b, r, mat, seg) => { const d = b.clone().sub(a), l = d.length(); if (l < .01) return; const q = add(new T.CylinderGeometry(r, r, l, seg || 10), mat); q.position.copy(a).addScaledVector(d, .5); q.quaternion.setFromUnitVectors(up, d.normalize()); return q; };
  const ball = (p, r, mat) => { const q = add(new T.SphereGeometry(r, 10, 8), mat); q.position.copy(p); return q; };
  const pipe = (pts, r, mat) => { for (let i = 1; i < pts.length; i++) { cyl(pts[i - 1], pts[i], r, mat); if (i < pts.length - 1) ball(pts[i], r * 1.25, mat); } };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const glow = (p, r, col, k) => { const q = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: k * (0.05 + 0.2 * night), blending: T.AdditiveBlending, depthWrite: false })); q.scale.set(r * .8, r * .8, 1); q.position.copy(p); G.add(q); };
  const steam = (p, r) => { for (let i = 0; i < 4; i++) { const q = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: night > .3 ? 0xc09070 : 0xffffff, transparent: true, opacity: (.3 - i * .05) * (1 - .6 * night), depthWrite: false })); q.scale.set(r * (1 + i * .5), r * (1 + i * .5), 1); q.position.copy(p).add(new T.Vector3(H(p.x, i) * .5 - .2, i * .55, H(p.z, i) * .5 - .2)); G.add(q); } };
  // a box in the street's own directions: ds along, dv across, dh up, at its middle
  const boxS = (s, v, h, ds, dv, dh, mat, uv) => { const g = new T.BoxGeometry(ds, dh, dv); if (uv) { const u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const ax = Math.abs(n.getX(i)) > .5 ? dv : ds, ay = Math.abs(n.getY(i)) > .5 ? dv : dh; u.setXY(i, u.getX(i) * ax, u.getY(i) * ay); } } const q = add(g, mat); q.position.copy(P(s, v, 0)); q.position.y += h; const a = P(s - .5, v, 0), b = P(s + .5, v, 0); q.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); return q; };
  const S0 = 284, S1 = 445, SIDE = KIT.side || -1;
  const h0 = 3.9;
  // ---- the main(s), in lengths with flanges, hung on brackets; sleeves where it has burst
  const main = (sg, h, r, mat, off) => { let prev = null; for (let s = S0; s < S1; s += 3) { const w = wallV(s, sg) || 3, p = P(s, sg * (Math.min(w, 3.2) - off), h + (H(s, r) - .5) * .12); if (prev) { cyl(prev, p, r, mat, 14); const d = p.clone().sub(prev).normalize(); cyl(p.clone().addScaledVector(d, -.07), p.clone().addScaledVector(d, .07), r * 1.5, M.old, 14); const k = H(s, h); if (lvl > 0 && k < .35 + .15 * lvl) { const c = prev.clone().lerp(p, .3 + k * .8); cyl(c.clone().addScaledVector(d, -.28), c.clone().addScaledVector(d, .28), r * 1.18, [M.lead, M.copper, M.green][Math.floor(k * 17) % 3], 10); if (lvl > 1 && k < .12) steam(c.clone().add(new T.Vector3(0, .3, 0)), .7); } } cyl(p, P(s, sg * w, h + .05), .05, M.iron, 6); prev = p; } };
  main(SIDE, h0, lvl ? .2 : .17, lvl > 1 ? M.green : M.bronze, .45);
  if (lvl > 0) main(SIDE, h0 + .75, .13, M.copper, .3);
  if (lvl > 1) { main(-SIDE, h0 + .5, .13, M.lead, .35); main(SIDE, h0 + 1.25, .09, M.iron, .28); }
  const lamp = (p, big) => { ball(p, .11, M.bulb); for (const k of [0, 1]) { const q = add(new T.TorusGeometry(.19, .014, 5, 14), M.iron); q.position.copy(p); q.rotation.y = k * 1.57; } glow(p, big ? 5 : 3.4, 0xff9a4a, .6); };
  // ---- a tap: valve on the main, meter, crooked branch to the door, lamp and a short line of neon where it goes in
  const tap = (s, sg, crossing, k) => { const w = wallV(s, sg); if (!w) return; const vM = sg * (Math.min(w, 3.2) - .45), a = P(s, crossing ? -vM : vM, h0), r = .05 + .035 * H(s, 4), mat = [M.copper, M.lead, M.bronze, M.green][Math.floor(H(s, 9) * 4)], ds = (H(s, 2) - .5) * 1.5, vw = sg * (w - .1);
    const pts = crossing ? [a, a.clone().add(new T.Vector3(0, .55, 0)), P(s + ds * .5, 0, h0 + .7 - .1), P(s + ds, vw * .93, h0 + .45), P(s + ds, vw * .95, 2.7)] : [a, P(s, vM, h0 - .45), P(s + ds * .5, vM * .98, h0 - .6), P(s + ds * .5, vw, 2.95 + H(s, 5) * .4), P(s + ds, vw, 2.5)];
    pipe(pts, r, mat); const wq = add(new T.TorusGeometry(.15, .03, 6, 14), M.red); wq.position.copy(pts[1]); wq.rotation.x = 1.57 * H(s, 1); cyl(pts[1].clone().add(new T.Vector3(0, .02, 0)), pts[1].clone().add(new T.Vector3(0, -.16, 0)), r * 2, M.old);
    const e = pts[pts.length - 1]; boxS(s + ds, vw - sg * .06, 2.3, .34, .22, .46, M.old).position.y = e.y - .2; const dial = ball(e.clone().add(P(s, -sg * .14, 0).sub(P(s, 0, 0))).add(new T.Vector3(0, -.15, 0)), .085, M.dial); lamp(P(s + ds + .55, sg * (w - .32), 2.75), k); cyl(e, P(s + ds + .55, sg * (w - .2), 2.9), .02, M.iron, 5);
    if (lvl > 0) { const n0 = P(s + ds + .3, sg * (w - .14), 3.15), n1 = P(s + ds + 1.5, sg * (w - .14), 3.15); n1.y = n0.y; cyl(n0, n1, .028, M.neon, 6); glow(n0.clone().lerp(n1, .5), 2.6, 0xff4a1a, .4); } };
  const gap = [10, 5.2, 3.4][lvl]; let i = 0;
  for (let s = S0 + 3; s < S1; s += gap, i++) { tap(s + H(s, 7), SIDE, false, i % 3 === 0); if (lvl > 0 ? i % 2 : i % 2 === 1) tap(s + 1.4 + H(s, 8), -SIDE, lvl < 2, false); }
  // ---- tanks on the walls
  if (lvl > 0) for (let s = S0 + 6; s < S1; s += lvl > 1 ? 7.5 : 15) { const sg = H(s, 3) < .5 ? -1 : 1, w = wallV(s, sg); if (!w) continue; const h = 4.6 + H(s, 6) * .8, a = P(s, sg * (w - .55), h), b = a.clone().add(new T.Vector3(0, 1.3, 0)), mt = [M.copper, M.tin, M.green][Math.floor(H(s, 11) * 3)]; cyl(a, b, .46, mt, 16); for (const t of [.15, .5, .85]) { const c = a.clone().lerp(b, t); cyl(c, c.clone().add(new T.Vector3(0, .07, 0)), .49, M.old, 16); } for (const q of [-.35, .35]) cyl(P(s + q, sg * w, h - .1), P(s + q, sg * (w - .95), h - .1), .045, M.iron, 5); pipe([a, a.clone().add(new T.Vector3(0, -.5, 0)), P(s + .4, sg * (w - .35), h0)], .05, M.copper); if (lvl > 1 && H(s, 12) < .5) steam(b.clone().add(new T.Vector3(0, .3, 0)), .8); }
  // ---- sagging cables and washing
  const line = (a, b, sag, mat, r) => { let p = a; for (let k = 1; k <= 10; k++) { const t = k / 10, q = a.clone().lerp(b, t); q.y -= sag * 4 * t * (1 - t); cyl(p, q, r, mat, 5); p = q; } };
  if (lvl > 0) for (let s = S0 + 2; s < S1; s += lvl > 1 ? 4 : 11) { const a = wallV(s, -1), s2 = s + (H(s, 21) - .5) * 4, b = wallV(s2, 1); if (!a || !b) continue; const h = 4.5 + H(s, 22) * 1.5, A = P(s, -a, h), B = P(s2, b, 0); B.y = A.y + (H(s, 23) - .5) * .8; const n = lvl > 1 ? 3 : 1; for (let k = 0; k < n; k++) line(A.clone().add(new T.Vector3(0, k * .12, 0)), B.clone().add(new T.Vector3(0, k * .2, 0)), .35 + k * .16, M.dark, .018);
    if (H(s, 24) < (lvl > 1 ? .55 : .75)) for (let k = 2; k < 9; k++) { const t = k / 11, q = A.clone().lerp(B, t); q.y -= .35 * 4 * t * (1 - t) + .45; const c = add(new T.PlaneGeometry(.42, .7 + H(s, k) * .35), CL[Math.floor(H(s * 2, k) * 5)]); c.position.copy(q); c.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x); } }
  // ---- the bare white blocks of the stair: brick, a tap and a basin; then a lit hatch, then a counter
  const BAY = 4.5, Z2M = window.ZIGMODE === 2; let nb = 0;
  for (let k = Math.ceil(S0 / BAY); k * BAY < S1; k++) { const s = k * BAY, y0 = profileY(o.pr, s), y1 = profileY(o.pr, s + BAY), hi = y1 - y0; if (hi < 1.05) continue; const a = P(s + .3, Z2M ? -2 : -1.5, 0), b = P(s + .3, Z2M ? 2 : 1.5, 0), ha = surfaceAt(a.x, a.z, y1 + .3), hb = surfaceAt(b.x, b.z, y1 + .3); if (Math.abs(ha - hb) < .7) continue; const sd = hb > ha ? 1 : -1, v = sd * (Z2M ? 2 : 1.5), cw = Z2M ? 1.96 : 2.96; nb++;
    boxS(s - .03, v, hi / 2, .1, cw, hi - .06, M.brick, 1); const side = boxS(s + BAY / 2, Z2M ? sd * 1.02 : 0, 0, BAY, .1, hi, M.brick, 1); side.position.y = y0 + hi / 2 - .03; boxS(s - .08, v, 0, .2, cw + .04, .14, W3.mats.roof.travRoof).position.y = y1 - .02;
    const c = P(s, v, 0), f = P(s - 1, v, 0).sub(P(s, v, 0)); f.y = 0; f.normalize(); const at = (dv, h, out) => { const q = P(s, v + dv, 0); q.y = y0 + h; return q.addScaledVector(f, out); };
    const u = Z2M ? (nb % 2 ? -.55 : .55) : nb % 2 ? -.85 : .85; pipe([at(u, hi - .1, .14), at(u, .95, .14), at(u, .9, .34)], .05, M.bronze); boxS(s - .38, v + u, .24, .5, .9, .48, W3.mats.wall.ashlar, 1).position.y = y0 + .24; const wa = boxS(s - .38, v + u, 0, .36, .74, .03, M.water, 0); wa.position.y = y0 + .47; cyl(at(u, .88, .36), at(u, .5, .36), .02, M.water, 5);
    if (lvl > 0 && hi > 1.3) { const q = boxS(s - .09, v - u * .7, 0, .04, Z2M ? .85 : 1.15, Math.min(.8, hi - .8), M.window); q.position.y = y0 + hi * .55; for (const z of [-1, 1]) boxS(s - .12, v - u * .7 + z * (Z2M ? .46 : .62), 0, .08, .1, 1, M.wood).position.y = y0 + hi * .55; boxS(s - .2, v - u * .7, 0, .34, Z2M ? 1 : 1.35, .07, M.wood).position.y = y0 + hi * .55 - .45; glow(at(-u * .7, hi * .55, .4), 3.2, 0xffa050, .5); for (let j = 0; j < (Z2M ? 3 : 4); j++) { const t = boxS(s - .26, v - u * .7 - (Z2M ? .28 : .45) + j * .28, 0, .14, .14, .16 + .1 * H(s, j), CL[(j + nb) % 5]); t.position.y = y0 + hi * .55 - .33; } }
    if (lvl > 1 || (lvl > 0 && nb % 3 === 0)) { // a stall or room on the terrace itself, against the house
      const w = wallV(s + 2, sd, hi * .4 + 1.6); if (w) { const yt = y1 + .04; for (const z of [.5, 3.4]) { const p = P(s + z, sd * (w - 1.5), 0); p.y = yt; cyl(p, p.clone().add(new T.Vector3(0, 2.2, 0)), .05, M.wood, 6); } const aw = add(new T.PlaneGeometry(3.4, 1.8), CL[nb % 3]); const p = P(s + 1.95, sd * (w - .8), 0); p.y = yt + 2.42; aw.position.copy(p); const q1 = P(s, 0, 0), q2 = P(s + 1, 0, 0); aw.rotation.set(0, 0, 0); aw.rotation.order = 'YXZ'; aw.rotation.y = -Math.atan2(q2.z - q1.z, q2.x - q1.x); aw.rotation.x = -1.57 + sd * .16 * (KIT.tilt || 1); boxS(s + 1.95, sd * (w - 1.15), 0, 2.6, .5, .85, M.wood).position.y = yt + .42; for (let j = 0; j < 6; j++) boxS(s + .9 + j * .42, sd * (w - 1.15), 0, .26, .3, .2, CL[(j * 2 + nb) % 5]).position.y = yt + .95; const lp = P(s + 1.9, sd * (w - 1.2), 0); lp.y = yt + 1.95; lamp(lp, 1); } } }

  // ==== the lived-in side: small buildings in a 2 m strip. A module of 9 m: 3 m of level terrace, then a room 6 m long
  // whose front (2 m wide, full height) faces down the hill, over its terrace
  if (window.ZIGMODE === 3) {
    const sd = 1, V0 = 1.02, V1 = 2.98, VC = 2, TH = 2.75;
    const signTex = (t, bg, fg, vert) => { const c = document.createElement('canvas'); c.width = vert ? 64 : 256; c.height = vert ? 256 : 64; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(4, 4, c.width - 8, c.height - 8); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; if (vert) { const st = c.height / (t.length + 1); g.font = 'bold ' + Math.min(40, st) + 'px Georgia'; [...t].forEach((q, i) => g.fillText(q, 32, st * (i + 1))); } else { g.font = 'bold ' + Math.min(40, 400 / t.length) + 'px Georgia'; g.fillText(t, 128, 34); } const x = new T.CanvasTexture(c); x.encoding = T.sRGBEncoding; return x; };
    const sign = (t, bg, fg, vert, lit) => new T.MeshBasicMaterial({ map: signTex(t, bg, fg, vert), color: new T.Color(1, 1, 1).multiplyScalar(lit ? .75 + .5 * night : .8 - .55 * night), side: T.DoubleSide });
    const plaster = [0xb98a5c, 0x9c3a28, 0xc9b48c, 0x5d6f63, 0xa8683c].map(h => L(h)), inside = new T.MeshBasicMaterial({ color: lin(0xd98a3c).multiplyScalar(.55 + .55 * night) }), insideD = new T.MeshBasicMaterial({ color: lin(0x8a4f22).multiplyScalar(.5 + .5 * night) }), lantern = new T.MeshBasicMaterial({ color: new T.Color(0xff5a2a).multiplyScalar(.85 + .5 * night) }), terra = L(0xb4582f), tile = W3.mats.roof.tile, marble = W3.mats.wall.marble, white = L(0xe6ddca);
    const KIN = ['bar', 'home', 'bar2', 'shop', 'bar', 'home2', 'shrine', 'bar2'], NAMES = ['IVS CALIDVM', 'THERMOPOLIVM', 'PVLS', 'GARVM BAR', 'VINVM'];
    let n = 0;
    for (let s = KIT.s0 || 303.2; s + 9 < S1; s += 9, n++) {
      const F = profileY(o.pr, s + 3) + .1, b0 = profileY(o.pr, s), rise = profileY(o.pr, s + 9) - b0; if (rise < 1.6) continue;
      const f = s + 3, kind = KIN[n % KIN.length], wallM = n % 3 === 1 ? M.brick : plaster[n % 5], pu = wallM === M.brick ? 1 : 0;
      const B = (ds, dv, y, ls, lv, lh, mat, uv) => { const q = boxS(f + ds, sd * (VC + dv), 0, ls, lv, lh, mat, uv); q.position.y = F + y; return q; }; // middle of a box, from the front's middle at floor height
      const at = (ds, dv, y) => { const q = P(f + ds, sd * (VC + dv), 0); q.y = F + y; return q; };
      const plane = (ds, dv, y, w, h, mat) => { const q = add(new T.PlaneGeometry(w, h), mat, 0); q.position.copy(at(ds, dv, y)); const a = P(f, 0, 0), b = P(f - 1, 0, 0); q.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); return q; };
      // terrace: brick front with a paved top
      const ch = F - b0 + .4; B(-1.5, 0, -ch / 2, 3, 1.96, ch, M.brick, 1); B(-1.5, 0, .02, 3.08, 2.04, .1, W3.mats.roof.travRoof);
      pipe([at(-3.06, -.6, -.1), at(-3.06, -.6, -.75), at(-3.2, -.6, -.8)], .045, M.bronze);
      // the room's shell: side wall to the stairs, roof, the front's frame
      B(3, -.93, TH / 2, 6, .1, TH, wallM, pu); B(5.95, 0, TH / 2, .1, 1.96, TH, wallM, pu);
      const roofM = n % 2 ? L(0x7d4630) : M.tin; { const q = B(2.85, 0, TH + .16, 6.5, 2.3, .1, roofM); } B(-.05, 0, TH + .03, .16, 2.1, .18, M.wood);
      cyl(at(3.5 + H(n, 2), .3, TH + .1), at(3.5 + H(n, 2), .3, TH + 1.3), .09, M.iron); cyl(at(3.5 + H(n, 2), .3, TH + 1.3), at(3.5 + H(n, 2), .3, TH + 1.4), .16, M.iron);
      const col = (dv, w) => B(0, dv, TH / 2, .14, w, TH, wallM, pu);
      if (kind === 'bar' || kind === 'bar2') {
        // a street kitchen: open front, short curtain, a masonry counter with hot jars set into it, stools on the terrace
        col(-.9, .16); col(.9, .16); B(0, 0, TH - .22, .14, 1.96, .44, wallM, pu);
        B(1.5, 0, TH / 2, .06, 1.8, TH - .1, inside); B(.75, .86, TH / 2, 1.5, .04, TH, insideD); B(.75, -.86, TH / 2, 1.5, .04, TH, insideD); B(.75, 0, TH - .46, 1.5, 1.8, .04, insideD);
        for (const y of [1.45, 1.8]) { B(1.38, 0, y, .2, 1.6, .04, M.wood); for (let j = 0; j < 7; j++) { const c = at(1.36, -.66 + j * .22, y + .02); cyl(c, c.clone().add(new T.Vector3(0, .13 + .09 * H(j, n + y), 0)), .05 + .03 * H(n, j), [terra, M.copper, M.green, white, CL[0]][Math.floor(H(j, y + n) * 5)], 8); } }
        B(.12, 0, .47, .42, 1.62, .94, n % 2 ? M.brick : white, 1); B(.08, 0, .97, .56, 1.7, .06, marble);
        for (const z of [-.5, 0, .5]) { const c = at(.14, z, 1.0); const t = add(new T.TorusGeometry(.14, .03, 6, 16), terra); t.position.copy(c); t.rotation.x = 1.57; cyl(c.clone().add(new T.Vector3(0, -.02, 0)), c, .13, M.dark, 14); } steam(at(.14, .5, 1.15), .38); steam(at(.14, 0, 1.15), .3);
        for (const z of [-.28, .28]) { const c = at(-.1, z, 1.0); cyl(c, c.clone().add(new T.Vector3(0, .07, 0)), .085, [CL[0], CL[1]][z > 0 ? 1 : 0], 10); }
        const cloth = CL[[0, 3, 4, 1][n % 4]]; for (let j = 0; j < 4; j++) plane(-.12, -.6 + j * .4, TH - .68, .37, .52, cloth); cyl(at(-.12, -.85, TH - .42), at(-.12, .85, TH - .42), .02, M.wood, 6);
        for (let j = 0; j < 3; j++) { const c = at(-.62, -.58 + j * .58, .07); cyl(c, c.clone().add(new T.Vector3(0, .5, 0)), .035, M.iron, 6); cyl(c.clone().add(new T.Vector3(0, .5, 0)), c.clone().add(new T.Vector3(0, .57, 0)), .17, M.red, 14); }
        plane(-.14, .06, TH - .2, 1.62, .36, sign(NAMES[n % 5], '#2a0f0a', '#ffb45c', 0, 1)); { const q = B(-.3, -1.12, 1.75, .04, .3, 1.15, sign(['OLLA', 'IVS', 'PVLS', 'BIBE'][n % 4], '#8c1f12', '#ffe0a8', 1, 1)); }
        { const c = at(-.42, .8, 1.95); const q = ball(c, .15, lantern); q.scale.set(1, 1.35, 1); cyl(c.clone().add(new T.Vector3(0, .22, 0)), c.clone().add(new T.Vector3(0, .5, 0)), .012, M.iron, 4); glow(c, 2.4, 0xff5a2a, 1); }
        glow(at(.5, 0, 1.6), 4.2, 0xffa050, 1.6); const cp = at(-1.05, 0, .07); KIT.spots = KIT.spots || []; if (!KIT.spotted) { const d = at(0, 0, 0).sub(at(-1, 0, 0)); crowdAddSpot('stall', cp.x, cp.y, cp.z, { dir: [d.x, d.z], n: kind === 'bar' ? 3 : 2, r: .75 }); }
      } else if (kind === 'home' || kind === 'home2') {
        col(-.72, .52); col(.72, .52); B(0, -.0, TH - .3, .14, .96, .6, wallM, pu); B(.03, 0, 1.05, .07, .92, 2.1, M.wood); for (const y of [.45, 1.1, 1.7]) B(-.02, 0, y, .03, .86, .09, M.old); ball(at(-.06, .32, 1.05), .045, M.bronze); B(-.02, 0, 2.2, .1, 1.06, .12, marble); B(-.22, 0, .12, .34, 1.0, .12, marble);
        B(-.08, .72, 1.5, .04, .3, .42, M.window); B(-.1, -.72, 1.75, .1, .26, .34, M.dark); ball(at(-.16, -.72, 1.68), .05, M.bulb); lamp(at(-.3, .46, 2.32)); glow(at(-.3, .72, 1.5), 1.8, 0xffa050, .7);
        for (const z of [-.72, .78]) { const c = at(-.4, z, .07); cyl(c, c.clone().add(new T.Vector3(0, .3, 0)), .16, terra, 10); for (let j = 0; j < 5; j++) ball(c.clone().add(new T.Vector3((H(j, n) - .5) * .26, .42 + H(n, j) * .25, (H(j, 5 + n) - .5) * .26)), .13, M.green); }
        if (kind === 'home2') { const a = at(-2.7, -.9, .07), b = at(-2.7, .9, .07); for (const q of [a, b]) cyl(q, q.clone().add(new T.Vector3(0, 1.9, 0)), .03, M.iron, 5); line(a.clone().add(new T.Vector3(0, 1.85, 0)), at(-.1, -.9, 2.2), .12, M.dark, .012); for (let j = 1; j < 5; j++) { const q = B(-2.6 + j * .5, -.9, 1.55, .4, .02, .6, CL[(j + n) % 5]); } }
        else { B(-2.2, .55, .3, 1.1, .4, .08, M.wood); B(-2.65, .55, .16, .08, .34, .26, M.wood); B(-1.75, .55, .16, .08, .34, .26, M.wood); }
      } else if (kind === 'shop') {
        // a mender's workshop: a door, a half shutter over a bench, a bronze arm under repair
        col(-.93, .1); B(.03, .62, 1.05, .07, .68, 2.1, M.green); col(.96, .06); B(0, 0, TH - .3, .14, 1.96, .6, wallM, pu); B(0, -.34, .42, .16, 1.1, .84, wallM, pu); B(-.12, -.34, .88, .42, 1.14, .07, M.wood); B(1.1, 0, 1.4, .06, 1.8, 2.2, inside); { const q = B(-.4, -.34, 2.12, .9, 1.14, .04, M.tin); q.rotation.order = 'YXZ'; q.rotation.z = .35; }
        cyl(at(-.1, -.75, .95), at(-.1, -.35, 1.2), .055, M.bronze); ball(at(-.1, -.35, 1.2), .08, M.bronze); cyl(at(-.1, -.35, 1.2), at(-.12, .02, 1.0), .045, M.bronze); for (let j = 0; j < 5; j++) cyl(at(1.02, -.8 + j * .22, 1.9), at(1.02, -.8 + j * .22, 1.5 + H(j, n) * .2), .025, M.iron, 5); plane(-.1, 0, TH - .2, 1.6, .34, sign('FABER AERARIVS', '#16241f', '#e8c890', 0)); lamp(at(-.45, -.3, 2.05), 1); glow(at(.4, -.3, 1.4), 3, 0xffa050, 1);
      } else {
        // a street shrine with a public tap
        B(0, 0, TH / 2, .14, 1.96, TH, wallM, pu); B(-.1, 0, 1.55, .12, 1.0, 1.1, M.dark); B(-.16, 0, 2.2, .2, 1.3, .12, marble); B(-.22, 0, .95, .4, 1.3, .1, marble); const g0 = at(-.2, 0, 1.0); cyl(g0, g0.clone().add(new T.Vector3(0, .62, 0)), .1, M.bronze, 8); ball(g0.clone().add(new T.Vector3(0, .74, 0)), .1, M.bronze); for (const z of [-.38, .38]) { const c = at(-.25, z, 1.0); cyl(c, c.clone().add(new T.Vector3(0, .14, 0)), .035, white, 6); ball(c.clone().add(new T.Vector3(0, .18, 0)), .03, M.bulb); glow(c.clone().add(new T.Vector3(0, .2, 0)), 1, 0xffa050, 1); } B(-.5, 0, .3, .7, 1.2, .5, W3.mats.wall.ashlar, 1); B(-.5, 0, .56, .56, 1.04, .03, M.water); pipe([at(-.1, 0, .8), at(-.4, 0, .8), at(-.42, 0, .72)], .035, M.bronze);
      }
      // the stairs' side: a small lit window where the wall stands clear of the steps, a pipe from the main over the roof
      B(1.1, -.99, 1.75, .6, .04, .55, M.window); pipe([at(4.6, .9, TH + 1.3), at(4.6, .5, TH + .5), at(4.6, .5, TH + .1)], .05, M.copper);
    }
    KIT.spotted = true;
  }
  // ---- level 3: tin rooms hung on the walls, pipes crossing the street, plants
  if (lvl > 1) { for (let s = S0 + 9; s < S1; s += 9) { const sg = H(s, 31) < .5 ? 1 : -1, w = wallV(s, sg); if (!w) continue; const h = 5.6 + H(s, 32) * .9, d = 1.5; const y = P(s, 0, h).y; const put = q => { q.position.y = y + (q.__dy || 0); return q; }; put(boxS(s, sg * (w - d / 2 + .1), 0, 3, d, 2.3, M.tin)); let q = boxS(s, sg * (w - d - .0), 0, 1.5, .06, .9, M.window); q.position.y = y + .15; q = boxS(s, sg * (w - d / 2), 0, 3.3, d + .4, .1, M.red); q.position.y = y + 1.2; for (const z of [-1.2, 1.2]) { const a = P(s + z, sg * w, 0), b = P(s + z, sg * (w - d + .1), 0); a.y = y - 2.3; b.y = y - 1.15; cyl(a, b, .06, M.wood, 6); } glow(P(s, sg * (w - d - .3), h + .1), 4.5, 0xffa050, .45); }
    for (let s = S0 + 5; s < S1; s += 9) { const a = wallV(s, -1), b = wallV(s, 1); if (!a || !b) continue; const A = P(s, -a, 5.0 + H(s, 41) * 1.2), B = P(s, b, 0); B.y = A.y; cyl(A, B, .17, [M.green, M.copper, M.lead][Math.floor(H(s, 42) * 3)], 12); } }
  return G.children.length;
};
