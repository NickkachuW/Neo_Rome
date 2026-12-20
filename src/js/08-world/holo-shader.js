/* ---------- hologram looks ----------
   Three ways to draw a hologram, from the research in tools/holo (Dec 2026); holoStyle picks one for the city.
   All three are light added to the scene (black is see-through), lit by a fixed "capture" light baked into the
   figure (so it has form, not frosted glass), hot near-white where bright and saturated amber where dim, brightest at
   the emitter (the feet) and fading toward the head, steady with a faint shimmer and a rare glitch: a few horizontal
   slices jump sideways for a fraction of a second, at a time and place set by the statue's position (deterministic).
   'field'  projected light-field: fine interlace lines in world height, low contrast, gone when too small to see
   'cine'   cinematic (Blade Runner): screen-like blend, strong shading, an amber/red fringe at the edges, interlace
            only on the giant ones
   'voxel'  solid light (Ghost in the Shell): the figure is made of small cells of light with dark seams; cells drop
            out toward the head and the edges, and during a glitch
   Each style has a back pass (the far side of the figure at low strength, so it reads as a volume), a depth pass
   and a front pass. */
const HOLO_STYLES = ['field', 'cine', 'voxel'];
const HOLO_SU = { uTime: { value: 0 }, uNight: { value: 0 }, uFogK: { value: 0 }, uBeam: { value: 0 } };
function holoStyleMat(style, color, pass, still) {
  const S = HOLO_STYLES.indexOf(style),
    m = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      fog: false, // added light: the haze takes it away with distance (uFogK), it does not paint haze over it
      side: pass === 'back' ? THREE.BackSide : THREE.FrontSide
    });
  /* light added to the scene, and by day it also dims what lies behind it a little (alpha), so the amber still reads
     against a sunlit wall instead of washing out to white; at night it is purely added light (the cinematic look
     keeps a touch of cover, like a screen blend) */
  m.blending = THREE.CustomBlending;
  m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = HOLO_SU.uTime;
    sh.uniforms.uNight = HOLO_SU.uNight;
    sh.uniforms.uFogK = HOLO_SU.uFogK;
    sh.defines = Object.assign(sh.defines || {}, { HSTYLE: S, HBACK: pass === 'back' ? 1 : 0, HSTILL: still ? 1 : 0 });
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec3 vHN; varying vec3 vHV; varying vec3 vHW; varying float vLy; varying float vSeed; varying float vScale; varying float vGl;
        float hh1(float n) { return fract(sin(n) * 43758.5453); }`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 iPos = vec3(0.0); float iScl = 1.0;
        #ifdef USE_INSTANCING
          iPos = instanceMatrix[3].xyz; iScl = length(instanceMatrix[0].xyz);
        #endif
        vSeed = hh1(dot(iPos.xz, vec2(0.0137, 0.0291)) * 91.7);
        vScale = iScl;
        vLy = position.y / 3.75;
        // the glitch: every 20-50 s, for 0.25 s, a few slices of the figure jump sideways
        float per = 20.0 + 30.0 * vSeed, ph = mod(uTime + vSeed * 97.0, per);
        float g = HSTILL == 1 ? 0.0 : step(ph, 0.25); // a still figure (the emperor of light) never glitches
        float slice = floor(position.y * 2.2 + floor(uTime * 12.0));
        float pick = step(0.72, hh1(slice * 7.13 + vSeed * 13.0));
        vGl = g;
        transformed.x += g * pick * (hh1(slice + floor(uTime * 24.0)) - 0.5) * 0.35;`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 hn = normal; vec4 hw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          hn = mat3(instanceMatrix) * hn; hw = instanceMatrix * hw;
        #endif
        hw = modelMatrix * hw;
        vHW = hw.xyz;
        // in view space (r128 does not give cameraPosition to Basic materials)
        vHN = normalize(normalMatrix * hn);
        vHV = -mvPosition.xyz;`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime; uniform float uNight; uniform float uFogK;
        varying vec3 vHN; varying vec3 vHV; varying vec3 vHW; varying float vLy; varying float vSeed; varying float vScale; varying float vGl;
        float hh3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`
      )
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `vec3 N = normalize(vHN), V = normalize(vHV);
        float dist = length(vHV);
        float nv = abs(dot(N, V));
        // the capture light: from the front, above and to one side, fixed to the world
        vec3 Lv = normalize((viewMatrix * vec4(normalize(vec3(0.45, 0.75, 0.5)), 0.0)).xyz);
        float cap = mix(0.22, 1.0, clamp(dot(N, Lv) * 0.6 + 0.4, 0.0, 1.0));
        float fres = pow(1.0 - nv, 2.5);
        float I = cap * (HSTYLE == 1 ? 1.0 : 0.85) + fres * (HSTYLE == 1 ? 0.25 : 0.35);
        // brightest at the emitter, fading toward the head
        I *= mix(1.0, 0.72, clamp(vLy, 0.0, 1.2));
        // a faint shimmer, never a flicker
        if (HSTILL == 0) I *= 0.97 + 0.03 * sin(uTime * 53.0 + vSeed * 40.0) * sin(uTime * 7.3 + vSeed * 9.0);
        float keep = 1.0;
        if (HSTYLE == 0 || (HSTYLE == 1 && vScale > 3.0)) {
          // interlace: fine lines in world height, low contrast, faded out once a line is under about 2 px
          float pitch = HSTYLE == 0 ? 0.07 : 0.11;
          float l = fract(vHW.y / pitch - (HSTILL == 1 ? 0.0 : uTime * 0.35));
          float line = smoothstep(0.0, 0.18, l) * (1.0 - smoothstep(0.62, 0.8, l));
          float vis = 1.0 - smoothstep(pitch * 260.0, pitch * 520.0, dist);
          I *= 1.0 - (HSTYLE == 0 ? 0.28 : 0.2) * vis * (1.0 - line);
        }
        if (HSTYLE == 2) {
          // cells of light 9 cm across with dark seams; some drop out, more toward the head, the edges, and in a glitch
          // (figures under scale 1, the tiny ones in shrines and door niches, keep their cells in proportion)
          float cs = 0.14 * (vScale < 1.0 ? max(vScale, 0.05) * 0.8 : clamp(vScale / 2.0, 0.8, 2.0));
          vec3 c = vHW / cs, f = fract(c) - 0.5, id = floor(c);
          float seam = 0.55 + 0.45 * smoothstep(0.5, 0.4, max(max(abs(f.x), abs(f.y)), abs(f.z)));
          float drop = 0.02 + 0.3 * clamp(vLy - 0.55, 0.0, 1.0) + 0.12 * fres + 0.45 * vGl;
          keep = step(drop, hh3(id + floor(uTime * 0.5) * 0.0));
          float fade = 1.0 - smoothstep(cs * 300.0, cs * 600.0, dist);
          I *= mix(1.0, seam * keep, fade);
        }
        if (HBACK == 1) I *= 0.16;
        // haze swallows the light with distance (the ordinary fog would add haze colour instead: wrong for added light)
        I *= exp(-uFogK * dist * 0.85);
        // colour: deep amber where dim, toward white-gold where bright
        vec3 deep = diffuse * vec3(1.0, 0.42, 0.12), hot = mix(diffuse, vec3(1.0, 0.9, 0.72), 0.55);
        vec3 col = mix(deep, hot, pow(clamp(I, 0.0, 1.0), 1.5)) * I;
        if (HSTYLE == 1) {
          // a warm chromatic fringe at the silhouette: red on one side, pale gold on the other
          vec3 vn = N;
          col += fres * vec3(0.6, 0.1, 0.02) * max(vn.x, 0.0) + fres * vec3(0.55, 0.5, 0.3) * max(-vn.x, 0.0);
        }
        col *= 1.0 + 0.6 * vGl;
        /* at night it is light added to the dark (no cover). By day added light would wash out to white against a
           sunlit wall, so there it also covers what lies behind it and carries a deeper amber */
        float lit = step(0.02, I);
        vec3 dayCol = diffuse * vec3(1.0, 0.62, 0.3) * (0.4 + 0.6 * clamp(I, 0.0, 1.0)) * lit;
        float dayCover = (0.3 + 0.55 * clamp(I, 0.0, 1.0)) * lit * (HBACK == 1 ? 0.0 : 1.0);
        float nightCover = HSTYLE == 1 ? 0.18 * clamp(I, 0.0, 1.0) : 0.0;
        if (HBACK == 1) dayCol *= 0.0;
        float cover = mix(dayCover, nightCover, uNight);
        col = mix(dayCol, col * 1.05, uNight);
        vec4 diffuseColor = vec4(col, cover);`
      );
  };
  m.customProgramCacheKey = () => 'holoS' + S + pass + (still ? 'still' : '');
  return m;
}
// the three passes for one style and colour, made once
// still: no glitch, no shimmer, no drifting lines (zoning item 66: the state's eyes do not move)
function holoStyleSet(style, color, still) {
  const M3 = W3.mats;
  M3.holoS = M3.holoS || {};
  const k = style + color + (still ? 's' : '');
  if (!M3.holoS[k]) {
    const front = holoStyleMat(style, color, 'front', still),
      back = holoStyleMat(style, color, 'back', still);
    M3.holoS[k] = { front, back };
  }
  return M3.holoS[k];
}
/* every frame: the time, and how much the haze takes per metre where the camera is (the mist at that height plus the
   plain distance fog, as one rate) */
function holoFrame(ts) {
  HOLO_SU.uTime.value = W3.tileSync ? 3 : (ts / 1000) % 1000;
  const fv = W3.fogVol,
    fog = W3.scene && W3.scene.fog,
    y = W3.camera ? Math.max(0, W3.camera.position.y) : 0;
  // plus the fog banks round the camera (fog-banks.js): the river fog below its top, the cloud inside its layer
  const L = W3.fogLake,
    C = W3.fogCloud,
    bank =
      (L && y < L.y + 4 ? L.x * 0.6 * fogMaskAt(W3.camera.position.x, W3.camera.position.z) : 0) +
      (C && y > C.y && y < C.z ? C.x * 0.6 : 0);
  HOLO_SU.uFogK.value = (fv ? fv.x * Math.exp(-y * fv.y) : 0) + (fog ? 1.2 / Math.max(fog.far, 1) : 0) + bank;
}
