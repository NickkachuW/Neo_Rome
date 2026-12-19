  // R2SIGNS, part 7 of 7: the moving neon, and the end of the R2SIGNS scope. The parts are pieces of one function, joined in src/js/ORDER.
  /* ---------- moving neon (Nicolas, 19 Dec 2026: "some of them animated and brightly lit, in a Roman cyberpunk way";
     item 2 of the sketches in /mnt/project-files/animated-signs, docs/TODO.md) ----------
     Some blade signs, shop boards and the THERMAE / CAVPONA verticals light their tubes letter by letter, hold the word,
     blink off twice and start again. Each has a second material (bladesA0, fascNA0, vsR2A0 ...) whose glow map holds
     NEON_F frames stacked one above the other; a uniform picks the frame in the shader, so the daylight picture stays the
     one atlas and nothing is redrawn while the game runs. A0 and A1 run half a cycle apart, so a street is not in step.
     Neon shows at night only, as before. This breaks the 12 Dec light rule's "nothing blinks" for these signs, by his ask;
     the builders put them only where the rule allows the most signs (lightAnim in light-rule.js). */
  const NEON_F = 6,
    // the frame for each fifth of a second: letters come on one by one, the word holds, blinks off twice, holds
    NEON_SEQ = [0, 1, 2, 3, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 0, 5, 0, 5, 5, 5, 5, 5],
    // how many of n letters glow in frame f (0: none, the last: all)
    neonLit = (f, n) => (f >= NEON_F - 1 ? n : Math.ceil((n * f) / (NEON_F - 1)));
  // frame f of a glow map painted by one(f), stacked: frame f at v from f / F to (f + 1) / F
  const stack = (F, one) => {
    const fr = [];
    for (let f = 0; f < F; f++) fr.push(one(f));
    const w = fr[0].width,
      h = fr[0].height;
    return canvas(w, h * F, g => fr.forEach((c, f) => g.drawImage(c, 0, (F - 1 - f) * h)));
  };
  // the material samples its glow map in frame userData.frame.value of F (the picture map is untouched)
  const frameGlow = (mt, F) => {
    const fr = (mt.userData.frame = { value: F - 1 });
    mt.onBeforeCompile = sh => {
      sh.uniforms.uFrame = fr;
      sh.fragmentShader =
        'uniform float uFrame;\n' +
        sh.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `vec4 emissiveColor = texture2D( emissiveMap, vec2( vUv.x, ( clamp( vUv.y, 0.002, 0.998 ) + uFrame ) / ${F}.0 ) );
  emissiveColor.rgb = emissiveMapTexelToLinear( emissiveColor ).rgb;
  totalEmissiveRadiance *= emissiveColor.rgb;`
        );
    };
    mt.customProgramCacheKey = () => 'frameGlow' + F;
    return mt;
  };
  const NEON_KEYS = ['bladesA', 'fascNA', 'vsR2A'];
  function movingNeon(m) {
    const w = m.wall,
      letters = i => Math.min(TR18[i][0].replace(' ', '').length, 12),
      // the glow maps at half size: they are soft light, and six frames of each fit a 4096 texture
      blE = tex(stack(NEON_F, f => atlas('blades', 18, 0.5, (g, i) => bladeE(g, i, neonLit(f, letters(i)))))),
      fnE = tex(
        stack(NEON_F, f =>
          atlas('fascN', FASC_WORDS.length * 3, 0.5, (g, i, cw, ch) => fascPaint(g, i, cw, ch, true, f / (NEON_F - 1)))
        )
      ),
      vsE = tex(stack(NEON_F, f => atlas('vsR2', 2, 1, (g, i) => vsGlow(g, i, neonLit(f, 7), f))));
    for (const v of [0, 1]) {
      w['bladesA' + v] = frameGlow(mat(w.blades.map, blE, 1.3, true), NEON_F);
      w['fascNA' + v] = frameGlow(mat(w.fascN.map, fnE, 1.4), NEON_F);
      w['vsR2A' + v] = frameGlow(mat(w.vsR2.map, vsE, 1.0, true), NEON_F);
    }
  }
  // the frame of each moving neon material at time t; still (the test tools' renders): every tube lit
  function neonStep(w, t, still) {
    const n = NEON_SEQ.length,
      tick = Math.floor(t * 5);
    for (const v of [0, 1]) {
      const f = still ? NEON_F - 1 : NEON_SEQ[(tick + v * (n >> 1)) % n];
      for (const k of NEON_KEYS) if (w[k + v]) w[k + v].userData.frame.value = f;
    }
  }
  return { make, step, cell, FASC_N: FASC_WORDS.length * 3 };
})();
