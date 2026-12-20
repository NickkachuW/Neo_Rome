/* Graphics trial G1 (20 Dec 2026, docs/TODO.md "Graphics upgrade"): physical materials, light from the sky, surface
   relief. Off unless asked for (localStorage 'neo-rome-pbr' = '1' or ?pbr=1 in the address), so the game and every
   test baseline stay as they are. When on, every Lambert material is made a MeshStandardMaterial instead (same colour,
   pictures, glow and hooks), given a roughness and metalness by what it is, a little relief from its own picture, and
   the sky as its surroundings (an environment map made from the sky dome whenever the sun moves). */
const PBR_TRIAL = (() => {
  try {
    return localStorage.getItem('neo-rome-pbr') === '1' || /[?&]pbr=1/.test(location.search);
  } catch (e) {
    return false;
  }
})();
function PBR_DBG(k) {
  try {
    return (localStorage.getItem('neo-rome-pbr-dbg') || '').includes(k);
  } catch (e) {
    return false;
  }
}
if (PBR_TRIAL) {
  const Lam = THREE.MeshLambertMaterial,
    drop = { reflectivity: 1, refractionRatio: 1, combine: 1, specularMap: 1 };
  THREE.MeshLambertMaterial = function (p) {
    const q = {};
    if (p) for (const k in p) if (!drop[k]) q[k] = p[k];
    const m = new THREE.MeshStandardMaterial(q);
    m.roughness = 0.9;
    m.metalness = 0;
    m.envMapIntensity = 0.55;
    return m;
  };
  THREE.MeshLambertMaterial.prototype = Lam.prototype;
}
/* What a material is made of, from the name it has in W3.mats (its path, e.g. "wall.bronze"); first match wins.
   [pattern, roughness, metalness, relief] */
const PBR_KINDS = [
  [
    /neon|glow|holo|laser|light|lamp(?!Post)|beam|screen|scr\d|mosaic|sign|poster|fresco|mural|ad[A-Z]|decal/i,
    0.9,
    0,
    0
  ],
  [/water|sea|river|pool|basin|fount/i, 0.05, 0, 0],
  [/glass|pane|curtain|window/i, 0.12, 0.35, 0],
  [/gold|gilt|brass/i, 0.3, 1, 0.3],
  [/bronze|copper|verd|autoPol/i, 0.38, 0.85, 0.4],
  [/steel|iron|metal|chrome|rail|pipe|girder|rivet|autoWorn|cable/i, 0.45, 0.8, 0.3],
  [/marble|polish|porph|trav/i, 0.42, 0, 0.5],
  [/tile|terra|roof/i, 0.75, 0, 1],
  [/pav|road|street|cobble|asph|flag|step|stair|tread/i, 0.7, 0, 1],
  [/brick|tufa|stone|ashlar|rough|wall|plaster|stucco|concrete/i, 0.9, 0, 1]
];
/* shared by every trial material: how wet the paving is (follows the night) */
const PBR_U = { pbrWet: { value: 0 } };
const PBR_GLSL = `
  varying vec3 vPbrW;
  uniform float pbrWet;
  float pbrH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float pbrN(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(pbrH(i), pbrH(i + vec3(1, 0, 0)), f.x), mix(pbrH(i + vec3(0, 1, 0)), pbrH(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(pbrH(i + vec3(0, 0, 1)), pbrH(i + vec3(1, 0, 1)), f.x), mix(pbrH(i + vec3(0, 1, 1)), pbrH(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }`;
/* One hook per material, chained after its own: world-space detail (blotches and grain in the paint, rain streaks
   running down, roughness that varies), the panes of window walls made smooth mirrors, and paving that turns wet at
   night (darker, smoother, and marked for the screen reflections like glass). */
function pbrHook(o, flags) {
  const prev = o.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? o.onBeforeCompile : null,
    oldKey =
      o.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey
        ? o.customProgramCacheKey.bind(o)
        : null;
  o.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.pbrWet = PBR_U.pbrWet;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPbrW;').replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
        {
          vec4 pbrWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            pbrWp = instanceMatrix * pbrWp;
          #endif
          vPbrW = (modelMatrix * pbrWp).xyz;
        }`
    );
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PBR_GLSL);
    if (flags.detail)
      f = f.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          float pnB = pbrN(vPbrW * 0.23) * 0.6 + pbrN(vPbrW * 1.1) * 0.25 + pbrN(vPbrW * 4.3) * 0.15;
          float pnS = pbrN(vec3((vPbrW.x + vPbrW.z) * 1.7, vPbrW.y * 0.07, 0.0));
          diffuseColor.rgb *= (0.88 + 0.22 * pnB) * (1.0 - ${flags.detail.toFixed(2)} * 0.16 * smoothstep(0.55, 0.95, pnS));
        }`
      );
    f = f.replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      {
        float pnR = pbrN(vPbrW * 0.7);
        roughnessFactor = clamp(roughnessFactor * (0.85 + 0.3 * pnR), 0.03, 1.0);
        ${
          flags.glass
            ? `float pgCool = smoothstep(1.15, 1.45, diffuseColor.b / max(diffuseColor.r, 0.004));
        float pgDark = 1.0 - smoothstep(0.22, 0.45, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)));
        float pg = pgCool * pgDark;
        roughnessFactor = mix(roughnessFactor, 0.05, pg);
        metalnessFactor = mix(metalnessFactor, 0.8, pg);`
            : ''
        }
        ${
          flags.wet
            ? `float pw = pbrWet * smoothstep(0.25, 0.6, pbrN(vPbrW * 0.35));   // puddles, not a mirror everywhere
        diffuseColor.rgb *= 1.0 - 0.35 * pbrWet;
        roughnessFactor = mix(roughnessFactor, 0.08, pw);`
            : ''
        }
      }`
    );
    if (flags.wet)
      f = f.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        gl_FragColor.a = min(gl_FragColor.a, 1.0 - 0.7 * pbrWet * smoothstep(0.25, 0.6, pbrN(vPbrW * 0.35)));`
      );
    sh.fragmentShader = f;
  };
  const key = 'pbr:' + JSON.stringify(flags) + (prev ? prev.toString() : '');
  o.customProgramCacheKey = () => key + (oldKey ? oldKey() : '');
  o.needsUpdate = true;
}
function pbrTune(mats) {
  if (!PBR_TRIAL) return;
  const seen = new Set();
  const visit = (o, path) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (o.isMeshStandardMaterial) {
      const k = PBR_KINDS.find(r => r[0].test(path));
      if (k) {
        o.roughness = k[1];
        o.metalness = k[2];
      }
      // a little relief from the material's own picture (its brightness as height): mortar joints, paving, carving
      const relief = k ? k[3] : 0.6;
      if (relief && !PBR_DBG('nobump') && o.map && !o.transparent && !o.alphaTest && !o.bumpMap) {
        o.bumpMap = o.map;
        o.bumpScale = 0.035 * relief;
      }
      if (!o.transparent && !o.userData.pbrHook) {
        o.userData.pbrHook = 1;
        const lit = k && k[1] < 0.5;
        pbrHook(o, {
          detail: PBR_DBG('nodetail') || (k && k[3] === 0) ? 0 : lit ? 0.4 : 1,
          glass: !!(o.emissiveMap && o.map),
          wet: !!(k && /pav|road|street|cobble|asph|flag/i.test(path) && !/step|stair|tread/i.test(path))
        });
      }
      return;
    }
    if (o.isMaterial || o.isTexture) return;
    for (const key in o) visit(o[key], path ? path + '.' + key : key);
  };
  visit(mats, '');
}
/* the sky as every material's surroundings: the dome is drawn into a cube once per sun change and filtered for rough
   surfaces (PMREM); at night it is near black, so only the lamps light things */
function pbrEnvUpdate() {
  if (!PBR_TRIAL || PBR_DBG('noenv') || !W3.renderer || !W3.sky) return;
  const r = W3.renderer;
  if (!W3.pbrPmrem) {
    W3.pbrPmrem = new THREE.PMREMGenerator(r);
    W3.pbrSkyScene = new THREE.Scene();
    // the dome's own shader writes plain colour; the filter's targets are RGBE, so the copy encodes its output
    const sm = W3.sky.material,
      fs = sm.fragmentShader.replace(
        'gl_FragColor = vec4(c, 1.0);',
        'gl_FragColor = linearToOutputTexel(vec4(c, 1.0));'
      );
    if (fs === sm.fragmentShader) console.warn('pbr: sky output not found');
    W3.pbrSkyMesh = new THREE.Mesh(
      W3.sky.geometry,
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: sm.uniforms,
        vertexShader: sm.vertexShader,
        fragmentShader: fs
      })
    );
    W3.pbrSkyScene.add(W3.pbrSkyMesh);
  }
  const u = W3.sky.material.uniforms,
    lin = u.linOut.value,
    fv = u.fogVol.value.x;
  u.linOut.value = 1;
  u.fogVol.value.x = 0; // no ground haze in the reflections: it would grey every window
  const rt = W3.pbrPmrem.fromScene(W3.pbrSkyScene, 0.02, 1, 20000);
  u.linOut.value = lin;
  u.fogVol.value.x = fv;
  if (W3.pbrEnvRT) W3.pbrEnvRT.dispose();
  W3.pbrEnvRT = rt;
  W3.scene.environment = rt.texture;
  // the sky's light now reaches every surface through the map, so the flat sky light is turned down to match
  if (W3.hemi) W3.hemi.intensity *= 0.55;
  PBR_U.pbrWet.value = PBR_DBG('nowet') ? 0 : W3.night || 0;
  if (GFX.cfg && !PBR_DBG('nossr')) GFX.cfg.ssr = 1; // the reflections trial, on for this look
}
