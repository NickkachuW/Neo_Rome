/* ---------- The state's eyes (zoning item 66): the emperor of light, eagle standards, the census hall ----------
   Their own materials (made once, the first time the buildings are built), the emperor's proportions (also used by the
   map and the land the mark keeps), and eagleAtGate, which other code may call to stand an eagle standard at a gate.
   The builders themselves are in 07-buildings/94-state-eyes.js. Nothing here moves or blinks. */

/* The emperor of light, from its height setting n (floors of 3.6 m, MARK_FLOORS.emperor): H the whole monument, hp the
   plinth, s the statue scale (the head stands 3.75 * s over its feet), w half the width of the porphyry die. */
function emperorDims(n) {
  const mf = MARK_FLOORS.emperor;
  n = clamp(Math.round(n || mf.def), mf.min, mf.max);
  const H = n * 3.6,
    hp = clamp(0.24 * H, 5.5, 13),
    s = (H - hp) / 3.75;
  return { n, H, hp, s, w: 1.2 * s + 0.6 };
}

/* eagleAtGate(x, y, ang[, yG, kind]): an eagle standard at a gate, its banner and eagle facing the map direction ang
   (radians), standing on the ground at (x, y) or at height yG; kind 'arch' counts it as one of the pair flanking a
   triumphal arch. In a Villa or Academy shade it has no lamp and its banner does not glow. Call it before or while the buildings are built (for
   instance from the code that builds a gate): during buildBuildings it is built at once, otherwise it waits in a queue
   for the next build, which uses it up. */
const GATE_EAGLES = [];
function eagleAtGate(x, y, ang, yG, kind) {
  if (W3.eagleNow) W3.eagleNow(x, y, ang, yG, kind);
  else GATE_EAGLES.push([x, y, ang, yG, kind]);
}

function stateMats(M3) {
  if (M3.wall.stCensus) return;
  // the registry wall: in every niche a small tablet lit warm from below, some brighter, a few dark; one niche is
  // 1.0 by 0.8 m (the texture repeats per niche block of 4 by 4, so its uv is in metres / 4 and / 3.2)
  const niches = night => g => {
    g.fillStyle = night ? '#000' : '#3a2c22';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const h = hash2(i * 3.1 + 0.7, j * 5.3 + 1.9),
          x = i * 64,
          y = j * 64,
          lvl = h < 0.12 ? 0.15 : h < 0.7 ? 0.75 : 1.0;
        // the recess, darker at the top, warm light pooled at the bottom
        const gr = g.createLinearGradient(0, y + 8, 0, y + 58);
        gr.addColorStop(0, `rgba(${Math.round(70 * lvl)},${Math.round(40 * lvl)},${Math.round(20 * lvl)},1)`);
        gr.addColorStop(1, `rgba(${Math.round(255 * lvl)},${Math.round(170 * lvl)},${Math.round(80 * lvl)},1)`);
        g.fillStyle = gr;
        g.fillRect(x + 6, y + 8, 52, 50);
        // the tablet in it, and its tiny lines of names
        g.fillStyle = night
          ? `rgba(255,${Math.round(200 * lvl)},${Math.round(130 * lvl)},${0.5 * lvl})`
          : `rgba(${Math.round(150 + 90 * lvl)},${Math.round(120 + 70 * lvl)},${Math.round(80 + 40 * lvl)},1)`;
        g.fillRect(x + 20, y + 24, 24, 28);
        g.fillStyle = 'rgba(60,35,15,.55)';
        for (let k = 0; k < 4; k++) g.fillRect(x + 23, y + 29 + k * 5, 18 - (k % 2) * 5, 1.5);
      }
  };
  const lit = (paint, emit, k, transp) => {
    const mt = new THREE.MeshLambertMaterial({
      map: canvasTex(paint[0], paint[1], paint[2]),
      emissiveMap: canvasTex(paint[0], paint[1], emit),
      emissive: 0xffffff,
      emissiveIntensity: 0,
      alphaTest: transp ? 0.4 : 0
    });
    mt.userData.lit = k;
    return mt;
  };
  // the niches glow the same at all hours (no userData.lit, so the day and night loop leaves the glow alone)
  const nm = new THREE.MeshLambertMaterial({
    map: canvasTex(256, 256, niches(false)),
    emissiveMap: canvasTex(256, 256, niches(true)),
    emissive: 0xffffff,
    emissiveIntensity: 0.55
  });
  M3.wall.stCensus = nm;
  // the SPQR banner without its glow, for the standards in the Villa and Academy shades (light rule 0/0/0)
  M3.wall.bannerD = new THREE.MeshLambertMaterial({ map: M3.wall.banner.map });
  // the frieze: carved and gilded, lit from below at night
  const frieze = txt => [
    1024,
    96,
    g => {
      g.fillStyle = '#e6dcc4';
      g.fillRect(0, 0, 1024, 96);
      speckle(g, 1024, 96, 600, 0.05);
      g.fillStyle = 'rgba(0,0,0,.12)';
      g.fillRect(0, 0, 1024, 4);
      g.fillRect(0, 92, 1024, 4);
      fitText(g, txt, 514, 52, 980, 64, 'rgba(60,40,20,.55)');
      fitText(g, txt, 512, 50, 980, 64, '#b88a2e');
    }
  ];
  const friezeE = txt => g => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 1024, 96);
    fitText(g, txt, 512, 50, 980, 64, '#ffcf70');
  };
  const T1 = 'TABVLARIVM · CENSVS · POPVLI · ROMANI';
  M3.wall.stFrieze = lit(frieze(T1), friezeE(T1), 0.45);
  // the megastructure's gate: gilt letters on a bronze band across the arch on the bridge avenue (18 Dec 2026 sketch)
  const T3 = 'IMP · CAES · AVG';
  M3.wall.megaGateInscr = lit(
    [
      1024,
      128,
      g => {
        g.fillStyle = '#7a5230';
        g.fillRect(0, 0, 1024, 128);
        speckle(g, 1024, 128, 900, 0.1);
        g.strokeStyle = '#b48a48';
        g.lineWidth = 8;
        g.strokeRect(8, 8, 1008, 112);
        fitText(g, T3, 515, 68, 900, 84, 'rgba(30,15,5,.6)');
        fitText(g, T3, 512, 65, 900, 84, '#f0c870');
      }
    ],
    g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 1024, 128);
      fitText(g, T3, 512, 65, 900, 84, '#ffcf70');
    },
    0.5
  );
  // the emperor's plinth: bronze letters set into porphyry, in a thin bronze frame
  const T2 = 'GENIO · IMPERATORIS · S · P · Q · R';
  M3.wall.stEmpInscr = lit(
    [
      1024,
      160,
      g => {
        g.fillStyle = '#6e2220';
        g.fillRect(0, 0, 1024, 160);
        speckle(g, 1024, 160, 1400, 0.12);
        g.strokeStyle = '#9a6a34';
        g.lineWidth = 6;
        g.strokeRect(10, 10, 1004, 140);
        fitText(g, T2, 514, 84, 940, 74, 'rgba(20,6,4,.6)');
        fitText(g, T2, 512, 82, 940, 74, '#c28a48');
      }
    ],
    g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 1024, 160);
      fitText(g, T2, 512, 82, 940, 74, '#ffb860');
    },
    0.35
  );
}
