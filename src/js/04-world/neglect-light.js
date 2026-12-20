/* ---------- window lights by floor state (docs/DISTRICTS.md, "How the patterns look") ----------
   Seen at dusk or night, which windows are lit does most of the work of showing neglect. Every window wall (a wall
   material with painted floors, m.fh, and a glow map) carries per vertex ngA = [floor number of the wall piece's
   bottom texture row, district id, building seed 0..1] (07-buildings/00-kit.js, quad). The shader works out each
   window's floor from there and the district's pattern (districtParams, 00-core/districts.js), then:
   - lived in: the painted lights as they are;
   - fraying (the 3 floors on the living side of a line, and some floors in "rots everywhere"): half the windows dark;
   - forgotten: dark, except one building in four (HIDDEN_LIFE) where a few windows show a dim, warm sliver;
   - flooded (Ima under its flood line): dark;
   - maintained and empty (Horti): about one window in eight, dimmed, the automata's night lights.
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
vec3 ngLight() {
  if (ngOn < 0.5) return vec3(1.0);
  vec4 d = ngD[int(vNg.y + 0.5)];
  int pat = int(d.x + 0.5);
  if (pat == 0 || pat == 6 || pat == 7) return vec3(1.0);
  float fl = vNg.x + floor(vNgV / ngFh + 0.02);
  // one value per window: its bay along the wall, its floor and the building
  float win = ngHash(vec3(floor(vUv.x * 8.0) + 0.5, fl + 0.5, vNg.z * 113.0));
  if (pat == 5) return win < 0.12 ? vec3(0.55) : vec3(0.0);
  float st = 0.0; // 0 lived in, 1 fraying, 2 forgotten, 3 flooded
  float F = ${FRAY_FLOORS}.0;
  if (pat == 1) st = fl < d.y ? 2.0 : fl < d.y + F ? 1.0 : 0.0;
  else if (pat == 2) st = fl >= d.y ? 2.0 : fl >= d.y - F ? 1.0 : 0.0;
  else if (pat == 3) st = fl < d.z ? 3.0 : fl >= d.y ? 2.0 : fl >= d.y - F ? 1.0 : 0.0;
  else if (pat == 4) {
    float h = ngHash(vec3(fl + 0.5, vNg.z * 71.0, 3.7));
    st = h < d.z ? 2.0 : h < d.z + 0.15 ? 1.0 : 0.0;
  }
  if (st < 0.5) return vec3(1.0);
  if (st < 1.5) return win < 0.5 ? vec3(1.0) : vec3(0.0);
  if (st > 2.5) return vec3(0.0);
  return vNg.z < ${HIDDEN_LIFE} && win < 0.1 ? vec3(0.5, 0.3, 0.14) : vec3(0.0);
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
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 ngA;\nvarying vec3 vNg;\nvarying float vNgV;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvNg = ngA;\nvNgV = uv.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <emissivemap_pars_fragment>', '#include <emissivemap_pars_fragment>\n' + NG_GLSL)
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= ngLight();'
      );
  };
  mt.customProgramCacheKey = () => k0 + ':ng';
  mt.userData.ngFh = fh;
}
