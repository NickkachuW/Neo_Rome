  /* ================= life in the excavated via (Nicolas, 20 Dec 2026; sketches docs/sunken-road/) =================
     Materials made at build time for 90's trench: the band of the dig over the shops (tufa, net-pattern stone, brick
     courses, column drums end on), an inscription slab, the windows into the old city (a lit case of amphorae, the dark
     earth behind a half-buried column, a Pompeian fresco), the inlaid front of a street counter and its hologram menu.
     Colours keep to the city's light rule (warm: no cyan). trenchPuff collects the steam over the counters' jars into
     one mesh (trenchPuffsDone, at the end of 90's trench block). */
  const trenchMats = () => {
    const MW = W3.mats.wall,
      MR = W3.mats.roof;
    if (MW.trStrata) return;
    const nf = W3.night || 0;
    const lam = (map, lit, emissiveMap) => {
      const mt = new THREE.MeshLambertMaterial({
        map,
        emissiveMap: emissiveMap || null,
        emissive: emissiveMap ? 0xffffff : 0xff8a3c,
        emissiveIntensity: 0
      });
      mt.side = THREE.DoubleSide;
      mt.userData.lit = lit;
      mt.emissiveIntensity = lit * nf;
      return mt;
    };
    // 4 m by 1.7 m: tufa blocks (lower 0.5 m), opus reticulatum (0.7 m), brick courses (0.5 m)
    const strata = (g, w, h, drums) => {
      const y1 = h * (1 - 0.5 / 1.7),
        y2 = h * (1 - 1.2 / 1.7);
      g.fillStyle = '#b4945a';
      g.fillRect(0, y1, w, h - y1);
      g.strokeStyle = 'rgba(80,60,30,.55)';
      g.lineWidth = 2;
      for (let x = 0; x < w; x += 64) {
        g.strokeRect(x + (((x / 64) | 0) % 2) * 12, y1 + 3, 58, h - y1 - 6);
      }
      g.fillStyle = '#93826e';
      g.fillRect(0, y2, w, y1 - y2);
      g.strokeStyle = 'rgba(60,48,38,.7)';
      g.lineWidth = 1.5;
      for (let y = y2 - 10; y < y1 + 10; y += 10)
        for (let x = -10; x < w + 10; x += 20) {
          const cx = x + ((((y - y2) / 10) | 0) % 2) * 10;
          g.beginPath();
          g.moveTo(cx, y - 10);
          g.lineTo(cx + 10, y);
          g.lineTo(cx, y + 10);
          g.lineTo(cx - 10, y);
          g.closePath();
          g.stroke();
        }
      g.fillStyle = '#9c4a30';
      g.fillRect(0, 0, w, y2);
      g.strokeStyle = 'rgba(70,30,20,.8)';
      for (let y = 6; y < y2; y += 9) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
        for (let x = (y % 18) * 2; x < w; x += 36) {
          g.beginPath();
          g.moveTo(x, y - 9);
          g.lineTo(x, y);
          g.stroke();
        }
      }
      speckle(g, w, h, 2600, 0.12);
      // column drums lying in the tufa, seen end on
      for (const x of drums) {
        const r = 0.17 * (h / 1.7),
          cy = y1 + (h - y1) * 0.5;
        g.fillStyle = 'rgba(40,30,20,.5)';
        g.beginPath();
        g.arc(x + 3, cy + 3, r, 0, 7);
        g.fill();
        g.fillStyle = '#e4dccb';
        g.beginPath();
        g.arc(x, cy, r, 0, 7);
        g.fill();
        g.strokeStyle = 'rgba(120,110,90,.8)';
        g.lineWidth = 1;
        for (let k = 1; k < 4; k++) {
          g.beginPath();
          g.arc(x, cy, (r * k) / 4, 0, 7);
          g.stroke();
        }
      }
    };
    MW.trStrata = lam(
      canvasTex(512, 218, (g, w, h) => strata(g, w, h, [70, 330]), 1, 1),
      0.12
    );
    MW.trInscr = lam(
      canvasTex(512, 96, (g, w, h) => {
        g.fillStyle = '#e6dfcf';
        g.fillRect(0, 0, w, h);
        speckle(g, w, h, 900, 0.08);
        g.strokeStyle = '#b8ad96';
        g.lineWidth = 6;
        g.strokeRect(5, 5, w - 10, h - 10);
        g.fillStyle = '#5a3a26';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 30px serif';
        g.fillText('IMP·CAESAR·DIVI·F·AVGVSTVS', w / 2, h * 0.36);
        g.font = 'bold 22px serif';
        g.fillText('VIAM·VETEREM·RESTITVIT', w / 2, h * 0.72);
      }),
      0.1
    );
    // the windows: an arched opening (2.6 by 4.2 m) in a travertine frame
    const arch = (g, w, h) => {
      g.beginPath();
      g.moveTo(w * 0.08, h);
      g.lineTo(w * 0.08, h * 0.3);
      g.arc(w / 2, h * 0.3, w * 0.42, Math.PI, 0);
      g.lineTo(w * 0.92, h);
      g.closePath();
    };
    const win = (paint, lit, glowPaint) => {
      // outside the arch the picture is clear (alphaTest), so the shop's own frame shows round it
      const draw = (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.save();
        arch(g, w, h);
        g.clip();
        paint(g, w, h);
        g.restore();
        g.strokeStyle = '#a99d86';
        g.lineWidth = 6;
        arch(g, w, h);
        g.stroke();
      };
      const em = glowPaint
        ? canvasTex(128, 208, (g, w, h) => {
            g.fillStyle = '#000';
            g.fillRect(0, 0, w, h);
            g.save();
            arch(g, w, h);
            g.clip();
            glowPaint(g, w, h);
            g.restore();
          })
        : null;
      const mt = lam(canvasTex(128, 208, draw), lit, em);
      mt.alphaTest = 0.5;
      return mt;
    };
    const amph = (g, x, y, s) => {
      g.fillStyle = '#a8552e';
      g.beginPath();
      g.ellipse(x, y, 9 * s, 22 * s, 0, 0, 7);
      g.fill();
      g.fillRect(x - 2.5 * s, y - 36 * s, 5 * s, 16 * s);
      g.strokeStyle = '#a8552e';
      g.lineWidth = 2.5 * s;
      g.beginPath();
      g.arc(x - 6 * s, y - 26 * s, 5 * s, Math.PI * 0.5, Math.PI * 1.5);
      g.arc(x + 6 * s, y - 26 * s, 5 * s, Math.PI * 1.5, Math.PI * 0.5);
      g.stroke();
      g.beginPath();
      g.moveTo(x - 3 * s, y + 20 * s);
      g.lineTo(x, y + 30 * s);
      g.lineTo(x + 3 * s, y + 20 * s);
      g.fill();
    };
    const vitPaint = (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#fff1d0');
      gr.addColorStop(1, '#e2b878');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#7a5a3a';
      g.fillRect(0, h * 0.78, w, 4);
      g.fillRect(0, h * 0.5, w, 3);
      for (const [x, y, s] of [
        [32, 150, 1],
        [64, 146, 1.15],
        [96, 150, 1],
        [44, 88, 0.7],
        [84, 88, 0.7]
      ])
        amph(g, x, y, s);
      g.fillStyle = '#3a2a1a';
      g.font = 'bold 13px serif';
      g.textAlign = 'center';
      g.fillText('MVSEVM', w / 2, h * 0.92);
    };
    // the case glows as its own picture, dimmed, so the amphorae still read against the light under bloom
    MW.trVit = win(vitPaint, 0.55, (g, w, h) => {
      vitPaint(g, w, h);
      g.fillStyle = 'rgba(0,0,0,.45)';
      g.fillRect(0, 0, w, h);
    });
    MW.trDig = win(
      (g, w, h) => {
        g.fillStyle = '#2a211c';
        g.fillRect(0, 0, w, h);
        // layers of earth behind, a heap of rubble at the foot, a lamp
        g.fillStyle = '#4a3a2c';
        g.fillRect(0, h * 0.55, w, h * 0.12);
        g.fillStyle = '#5c4a36';
        g.beginPath();
        g.moveTo(0, h);
        g.lineTo(0, h * 0.78);
        g.quadraticCurveTo(w * 0.5, h * 0.66, w, h * 0.74);
        g.lineTo(w, h);
        g.fill();
        speckle(g, w, h, 500, 0.2);
      },
      0.3,
      (g, w, h) => {
        const gr = g.createRadialGradient(w * 0.5, h * 0.95, 2, w * 0.5, h * 0.95, w * 0.6);
        gr.addColorStop(0, '#ffb060');
        gr.addColorStop(1, '#000');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }
    );
    MW.trFres = win((g, w, h) => {
      g.fillStyle = '#9a2a20';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1e1a18';
      g.fillRect(0, h * 0.82, w, h * 0.18);
      g.strokeStyle = '#d9b25a';
      g.lineWidth = 3;
      g.strokeRect(18, h * 0.3, w - 36, h * 0.48);
      g.fillStyle = '#c98f4a';
      g.fillRect(30, h * 0.36, w - 60, h * 0.36);
      // a dancing figure, blocked in as a fresco painter would
      g.fillStyle = '#7a3a2a';
      g.beginPath();
      g.arc(w / 2, h * 0.42, 7, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(w / 2 - 12, h * 0.7);
      g.quadraticCurveTo(w / 2, h * 0.45, w / 2 + 14, h * 0.7);
      g.fill();
      g.strokeStyle = '#e8d8b0';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(w / 2 - 20, h * 0.5);
      g.quadraticCurveTo(w / 2, h * 0.44, w / 2 + 22, h * 0.56);
      g.stroke();
      speckle(g, w, h, 700, 0.12);
    }, 0.25);
    // a counter's front: four panels of coloured marble in a white frame (2.8 by 1 m)
    MW.trInlay = lam(
      canvasTex(256, 92, (g, w, h) => {
        g.fillStyle = '#e4dccb';
        g.fillRect(0, 0, w, h);
        ['#9a3a2e', '#4f6e58', '#c9a24e', '#5a4e78'].forEach((c, k) => {
          g.fillStyle = c;
          g.fillRect(10 + k * 61, 16, 50, h - 32);
          g.strokeStyle = 'rgba(255,255,255,.25)';
          g.beginPath();
          g.moveTo(14 + k * 61, 24);
          g.quadraticCurveTo(34 + k * 61, h / 2, 54 + k * 61, h - 24);
          g.stroke();
        });
        speckle(g, w, h, 600, 0.08);
      }),
      0.15
    );
    MR.trJar = new THREE.MeshLambertMaterial({ color: lin(0x3a2414) });
    MR.trJar.side = THREE.DoubleSide;
    // the hologram menu over a counter: amber light, see-through
    const menu = new THREE.MeshBasicMaterial({
      map: canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = 'rgba(255,170,70,.16)';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(255,200,120,.9)';
        g.lineWidth = 3;
        g.strokeRect(4, 4, w - 8, h - 8);
        g.fillStyle = '#ffe2b0';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 30px serif';
        g.fillText('THERMOPOLIVM', w / 2, h * 0.36);
        g.fillStyle = '#ffb060';
        g.font = 'bold 19px sans-serif';
        g.fillText('GARVM · PANIS · VINVM', w / 2, h * 0.72);
      }),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    MW.trMenu = menu;
  };
  const trenchPuffs = [];
  const trenchPuff = (x, y, z, r) => trenchPuffs.push(x, y, z, r);
  const trenchPuffsDone = () => {
    if (!trenchPuffs.length) return;
    const pos = [];
    const sp = new THREE.SphereGeometry(1, 8, 6).toNonIndexed(),
      a = sp.attributes.position.array;
    for (let k = 0; k < trenchPuffs.length; k += 4) {
      const [x, y, z, r] = trenchPuffs.slice(k, k + 4);
      for (let i = 0; i < a.length; i += 3) pos.push(x + a[i] * r, y + a[i + 1] * r, z + a[i + 2] * r);
    }
    sp.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, W3.mats.steam);
    m.renderOrder = 6;
    city.add(m);
  };
