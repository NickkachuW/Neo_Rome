/* ---------- window lights and glass by floor state (docs/DISTRICTS.md, "How the patterns look") ----------
   Seen at dusk or night, which windows are lit does most of the work of showing neglect. Every window wall (a wall
   material with painted floors, m.fh, and a glow map) carries per vertex ngA = [floor number of the wall piece's
   bottom texture row, district id, building seed 0..1] (07-buildings/00-kit.js, quad). The shader works out each
   window's floor from there and the district's pattern (districtParams, 00-core/districts.js), then:
   - lived in: the painted lights as they are;
   - fraying (the 3 floors on the living side of a line, and some floors in "rots everywhere"): half the windows dark;
   - forgotten: dark, except one building in four (HIDDEN_LIFE) where a few windows show a dim, warm sliver;
   - flooded (Ima under its flood line): dark;
   - maintained and empty (Horti): about one window in eight, dimmed, the automata's night lights.
   By day (ngSurface) the same states show on the glass: closed shutters on fraying floors; grime, boards, broken and
   dusty panes on forgotten and flooded ones (missing panels on curtain walls).
   Intact districts, the vertical slum (nothing forgotten), the megastructure (its own levels, not built yet) and
   anything outside a district stay as they were. NG_U.on = 0 switches it all off (test renders, comparisons). */
const NG_U = { d: { value: null }, on: { value: 1 } };
// the shader's table of districts, from S.districts; called before each build of the world
function neglectRefresh() {
  if (!NG_U.d.value) NG_U.d.value = Array.from({ length: DISTRICT_MAX + 1 }, () => new THREE.Vector4());
  districtParams().forEach((p, i) => NG_U.d.value[i].set(p[0], p[1], p[2], p[3]));
}
const NG_GLSL = `
uniform vec4 ngD[${DISTRICT_MAX + 1}];
uniform float ngOn;
uniform float ngFh;
varying vec3 vNg;
varying float vNgV;
float ngHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
uniform float ngCurtain;
float ngWin; // this window's own value 0..1 (its bay, floor and building)
// the state of this fragment's floor: -1 untouched, 0 lived in, 1 fraying, 2 forgotten, 3 flooded, 4 kept but empty
float ngState() {
  if (ngOn < 0.5) return -1.0;
  vec4 d = ngD[int(vNg.y + 0.5)];
  int pat = int(d.x + 0.5);
  if (pat == 0 || pat == 6 || pat == 7) return -1.0;
  float fl = vNg.x + floor(vNgV / ngFh + 0.02);
  ngWin = ngHash(vec3(floor(vUv.x * 8.0) + 0.5, fl + 0.5, vNg.z * 113.0));
  if (pat == 5) return 4.0;
  float F = ${FRAY_FLOORS}.0;
  if (pat == 1) return fl < d.y ? 2.0 : fl < d.y + F ? 1.0 : 0.0;
  if (pat == 2) return fl >= d.y ? 2.0 : fl >= d.y - F ? 1.0 : 0.0;
  if (pat == 3) return fl < d.z ? 3.0 : fl >= d.y ? 2.0 : fl >= d.y - F ? 1.0 : 0.0;
  float h = ngHash(vec3(fl + 0.5, vNg.z * 71.0, 3.7));
  return h < d.z ? 2.0 : h < d.z + 0.15 ? 1.0 : 0.0;
}
float ngSt;
// by day: what the glass of a fraying or forgotten window shows, and grime on a forgotten wall
vec3 ngSurface(vec3 c) {
  ngSt = ngState();
  if (ngSt < 0.5 || ngSt > 3.5) return c;
  vec2 cell = fract(vUv * 8.0);
  float glass;
  if (ngCurtain > 0.5) glass = step(0.07, cell.x) * step(cell.x, 0.93) * step(0.12, cell.y) * step(cell.y, 0.9);
  else {
    float cool = smoothstep(1.15, 1.45, c.b / max(c.r, 0.004));
    float dark = 1.0 - smoothstep(0.25, 0.5, dot(c, vec3(0.3, 0.6, 0.1)));
    glass = cool * dark;
  }
  float w2 = fract(ngWin * 7.31);
  float rows = vNgV / ngFh;
  if (ngSt < 1.5) {
    // fraying: the dark half of the windows mostly behind closed shutters, green or brown slats
    if (ngWin < 0.5 || w2 > 0.75) return c;
    vec3 sh = w2 < 0.4 ? vec3(0.04, 0.09, 0.05) : vec3(0.11, 0.06, 0.03); // colours are linear: dark paint reads mid
    sh *= 0.55 + 0.6 * step(0.35, fract(rows * 14.0));
    return mix(c, ngCurtain > 0.5 ? c * 0.85 : sh, glass);
  }
  // forgotten (and flooded): grime streaks down the wall, boards, broken or missing panes, dusty glass
  float streak = ngHash(vec3(floor(vUv.x * 48.0) + 0.5, vNg.z * 31.0, 1.3));
  float run = 1.0 - fract(rows) * 0.6; // darker just under each sill, where the dirt runs off
  vec3 g = c * mix(0.85, 0.42, streak * streak * run) * vec3(0.95, 0.93, 0.86);
  vec3 pane;
  if (ngCurtain > 0.5) pane = w2 < 0.35 ? vec3(0.015) : g * vec3(0.8, 0.82, 0.8);
  else if (w2 < 0.38 || ngSt > 2.5) {
    // boards: planks with dark gaps and a diagonal batten
    float pl = step(0.12, fract(rows * 9.0 + 0.2 * w2));
    float bat = 1.0 - step(0.06, abs(fract(cell.x * 1.0 + 0.5) - fract(rows)));
    pane = mix(vec3(0.13, 0.085, 0.05) * mix(0.35, 1.0, pl) * (0.85 + 0.3 * fract(w2 * 13.0)), vec3(0.09, 0.06, 0.035), bat);
  }
  else if (w2 < 0.62) pane = vec3(0.025, 0.025, 0.03);
  else pane = mix(g, vec3(0.16, 0.16, 0.15), 0.6); // dusty
  return mix(g, pane, glass);
}
vec3 ngLight() {
  float st = ngSt;
  if (st < -0.5 || st < 0.5) return vec3(1.0);
  if (st > 3.5) return ngWin < 0.12 ? vec3(0.55) : vec3(0.0);
  if (st < 1.5) return ngWin < 0.5 ? vec3(1.0) : vec3(0.0);
  if (st > 2.5) return vec3(0.0);
  return vNg.z < ${HIDDEN_LIFE} && ngWin < 0.1 ? vec3(0.5, 0.3, 0.14) : vec3(0.0);
}
`;
// chain the floor states onto a window wall's own shader hook (the glass mask, postfx.js)
function neglectHook(mt, fh) {
  const prev = mt.onBeforeCompile,
    k0 = mt.customProgramCacheKey(); // the program key it had (by default its hook's source), taken before the hook changes
  mt.onBeforeCompile = (sh, r) => {
    if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, r);
    sh.uniforms.ngD = NG_U.d;
    sh.uniforms.ngOn = NG_U.on;
    sh.uniforms.ngFh = { value: fh };
    sh.uniforms.ngCurtain = { value: mt.userData.glassOf ? 1 : 0 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 ngA;\nvarying vec3 vNg;\nvarying float vNgV;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvNg = ngA;\nvNgV = uv.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <emissivemap_pars_fragment>', '#include <emissivemap_pars_fragment>\n' + NG_GLSL)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = ngSurface(diffuseColor.rgb);')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= ngLight();'
      );
  };
  mt.customProgramCacheKey = () => k0 + ':ng';
  mt.userData.ngFh = fh;
}
