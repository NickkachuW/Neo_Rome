/* ---------- the Market quarter's night lights (Nicolas, 20 Dec 2026: "the market area, and market buildings, need more
   cyberpunk. Adverts, posters, movement, light"; he chose items 1, 2, 4, 5, 8 and 10 of the sketches in
   /mnt/project-files/market-cyberpunk, docs/TODO.md) ----------
   The materials and their movement; the builders are in 07-buildings/64-market.js (and the hall courts' gateways in
   99-hand-landmarks.js).
   - mkLamp: paper lanterns on the lines across the market streets and the strings over the lanes, in amber, red,
     magenta, cyan and acid green (instance colours of one material). Each string swings in the wind with its cord, and each
     lantern a little on its hook (a vertex shader, so nothing is rebuilt while the game runs).
   - mkDome: the lit eyes of the market domes and a thin neon ring round each drum. Their colour drifts slowly
     through five colours, in a wave that crosses the roofs (the colour is worked out in the shader).
   - mkGold: the neon line round a market gateway's arch. mkLet: the letters M E R C A T V S over it, a tube each,
     lighting up one by one, holding, blinking off twice and starting again.
   - mkCable: the dark cord the lanterns hang from, swinging with them.
   All are brightest at night. Steady while the test tools hide everything that moves (every letter lit, the colours
   at their starting point), so their renders compare cleanly. */
const MKTLIGHT = (() => {
  const LAMP_COLS = [0xffb43c, 0xff3a1e, 0xff3cc8, 0x34e8ff, 0x8cff3c],
    DOME_COLS = [0x34e8ff, 0xff3cc8, 0xffb43c, 0x8cff3c, 0xff5a2a].map(c => new THREE.Color(c)),
    GOLD = new THREE.Color(0xffc95a),
    WORD = 'MERCATVS',
    // the frame for each quarter second: letters come on one by one, the word holds, blinks off twice, holds
    SEQ = [1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 0, 8, 0, 8, 8, 8, 8, 8, 8, 8],
    swayT = { value: 0 },
    domeT = { value: 0 },
    domeLvl = { value: 1 },
    letLit = { value: WORD.length },
    letOn = { value: 1 };
  /* A string swings across itself in the wind, most in its middle, its cord and lanterns together; each lantern also
     swings a little on its hook. Per instance (64-market.js): mkSw = where along the string its foot and head lie (0..1),
     its beat and its reach in metres; mkPd = the way it swings (level, across the string). The shift is added after the
     instance is placed, so it is in metres, in the world's own directions. */
  const sway = (mt, lamp) => {
    mt.onBeforeCompile = sh => {
      sh.uniforms.uSway = swayT;
      sh.vertexShader =
        'uniform float uSway;\nattribute vec4 mkSw;\nattribute vec2 mkPd;\n' +
        sh.vertexShader.replace(
          '#include <project_vertex>',
          `vec4 mvPosition = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  float mkT = mix( mkSw.x, mkSw.y, clamp( position.y + 0.5, 0.0, 1.0 ) );
  // (less its value at time 0, so a still frame shows every string at rest)
  float mkS = ( sin( uSway * 0.9 + mkSw.z ) - sin( mkSw.z ) ) * 0.6 * mkSw.w * 4.0 * mkT * ( 1.0 - mkT );
  mvPosition.xz += mkPd * mkS;
  ${lamp ? 'mvPosition.xz += mkPd * ( sin( uSway * 1.9 + mkSw.z * 3.0 + mkT * 17.0 ) - sin( mkSw.z * 3.0 + mkT * 17.0 ) ) * 0.15 * ( 0.16 - position.y );' : ''}
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`
        );
    };
    mt.customProgramCacheKey = () => 'mkSway' + (lamp ? 'L' : 'C');
    return mt;
  };
  function make(m) {
    // one material for every lantern, white: each lantern's colour is its instance colour
    m.wall.mkLamp = sway(new THREE.MeshBasicMaterial({ color: 0xffffff }), true);
    /* the domes' lights: one material whose colour, in the shader, runs through the five colours by time and by where
       the fragment lies, so a slow wave of colour crosses the roofs (one draw call however many colours show) */
    const dome = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const v3 = c => `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;
    dome.onBeforeCompile = sh => {
      sh.uniforms.uMkT = domeT;
      sh.uniforms.uMkLvl = domeLvl;
      sh.vertexShader =
        'varying vec2 vMkW;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n  vMkW = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;'
        );
      const C = DOME_COLS.map(v3);
      sh.fragmentShader =
        'uniform float uMkT;\nuniform float uMkLvl;\nvarying vec2 vMkW;\n' +
        sh.fragmentShader.replace(
          'vec4 diffuseColor = vec4( diffuse, opacity );',
          `float mkP = mod( uMkT / 12.0 + dot( vMkW, vec2( 0.11, 0.083 ) ), 5.0 );
  vec3 mkC = ${C[0]};
  mkC = mix( mkC, ${C[1]}, smoothstep( 0.0, 1.0, mkP ) );
  mkC = mix( mkC, ${C[2]}, smoothstep( 1.0, 2.0, mkP ) );
  mkC = mix( mkC, ${C[3]}, smoothstep( 2.0, 3.0, mkP ) );
  mkC = mix( mkC, ${C[4]}, smoothstep( 3.0, 4.0, mkP ) );
  mkC = mix( mkC, ${C[0]}, smoothstep( 4.0, 5.0, mkP ) );
  vec4 diffuseColor = vec4( mkC * uMkLvl, opacity );`
        );
    };
    dome.customProgramCacheKey = () => 'mkDome';
    m.wall.mkDome = m.roof.mkDome = dome;
    m.wall.mkGold = new THREE.MeshBasicMaterial({ color: GOLD, side: THREE.DoubleSide });
    // the letters: one cell each of a strip, a bright tube on a dark board; the material's colour lights or dims it
    const letters = canvasTex(1024, 128, g => {
      g.fillStyle = '#140c08';
      g.fillRect(0, 0, 1024, 128);
      g.font = 'bold 96px Georgia, "DejaVu Serif", serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      for (let i = 0; i < WORD.length; i++) {
        const x = i * 128 + 64;
        g.strokeStyle = '#6a4a20';
        g.lineWidth = 14;
        g.strokeText(WORD[i], x, 70);
        g.strokeStyle = '#fff4d0';
        g.lineWidth = 6;
        g.strokeText(WORD[i], x, 70);
      }
    });
    letters.wrapS = letters.wrapT = THREE.ClampToEdgeWrapping;
    // one material for the whole word: a letter (its eighth of the strip) is lit while its number is under uMkLit
    const let_ = new THREE.MeshBasicMaterial({ map: letters, color: GOLD, side: THREE.DoubleSide });
    let_.onBeforeCompile = sh => {
      sh.uniforms.uMkLit = letLit;
      sh.uniforms.uMkOn = letOn;
      sh.fragmentShader =
        'uniform float uMkLit;\nuniform float uMkOn;\n' +
        sh.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
  diffuseColor.rgb *= floor( vUv.x * ${WORD.length}.0 ) < uMkLit ? uMkOn : 0.32;`
        );
    };
    let_.customProgramCacheKey = () => 'mkLet';
    m.wall.mkLet = let_;
    m.wall.mkCable = sway(new THREE.MeshLambertMaterial({ color: 0x1c1714 }), false);
  }
  function show(w, t, still) {
    const nf = W3.night || 0,
      lvl = 0.45 + 1.15 * nf; // over 1 at night, so the bloom of High graphics catches them
    swayT.value = still ? 0 : t;
    if (w.mkLamp) w.mkLamp.color.setScalar(lvl);
    domeT.value = still ? 0 : t;
    domeLvl.value = 0.35 + 1.05 * nf;
    if (w.mkGold) w.mkGold.color.copy(GOLD).multiplyScalar(0.45 + 0.95 * nf);
    letLit.value = still ? WORD.length : SEQ[Math.floor(t * 4) % SEQ.length];
    letOn.value = 0.5 + 0.9 * nf;
  }
  function step(dt) {
    const w = W3.mats.wall;
    if (W3.moving && !W3.moving.visible) return show(w, 0, true);
    show(w, (W3.mkT = (W3.mkT || 0) + dt), false);
  }
  return { make, step, WORD, LAMP_COLS };
})();
