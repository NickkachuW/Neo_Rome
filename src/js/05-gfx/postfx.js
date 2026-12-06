function gfxScenePass(scene, camera, o) {
  // the class is made here, not at load, so a missing three.js cannot break the page
  class GfxScenePass extends THREE.Pass {
    constructor(scene, camera, o) {
      super();
      this.sceneRef = scene;
      this.cam = camera;
      this.o = o;
      this.needsSwap = true;
      this.ao = !!o.depth;
      const p = {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: o.type,
        depthBuffer: true,
        stencilBuffer: false,
      };
      this.rt = o.samples
        ? new THREE.WebGLMultisampleRenderTarget(1, 1, p)
        : new THREE.WebGLRenderTarget(1, 1, p);
      if (o.samples) this.rt.samples = o.samples;
      if (this.ao) {
        const d = (this.rt.depthTexture = new THREE.DepthTexture(1, 1));
        d.format = THREE.DepthFormat;
        d.type = THREE.UnsignedIntType;
      }
      const q = {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false,
      };
      this.aoA = new THREE.WebGLRenderTarget(1, 1, q);
      this.aoB = new THREE.WebGLRenderTarget(1, 1, q);
      const dep = () => ({
        tDepth: { value: this.ao ? this.rt.depthTexture : null },
        cNear: { value: 0.3 },
        cFar: { value: 14000 },
        pTan: { value: new THREE.Vector2(1, 1) },
      });
      this.aoMat = new THREE.ShaderMaterial({
        uniforms: Object.assign(dep(), {
          texel: { value: new THREE.Vector2() },
          radius: { value: 1.5 },
          intensity: { value: 1 },
          bias: { value: 0.02 },
          maxPx: { value: 64 },
          pxPerM: { value: 500 },
          fadeFar: { value: 500 },
          fogNear: { value: 1e5 },
          fogFar: { value: 2e5 },
        }),
        vertexShader: GFX_VS,
        depthTest: false,
        depthWrite: false,
        fragmentShader: `#include <packing>
        ${GFX_DEPTH}
        uniform vec2 texel; uniform float radius, intensity, bias, maxPx, pxPerM, fadeFar, fogNear, fogFar; varying vec2 vUv;
        #define NS 14
        void main() {
          vec2 uv0 = (floor(vUv / texel) + 0.5) * texel;            // the centre of one full-size depth texel, so the neighbours below are real neighbours
          float d0 = texture2D(tDepth, uv0).x; if (d0 >= 0.99999) { gl_FragColor = vec4(1.0); return; }
          vec3 P = vpos(uv0); float dist = -P.z;
          float rPx = min(radius * pxPerM / dist, maxPx);
          float fade = smoothstep(fadeFar, fadeFar * 0.6, dist) * (1.0 - smoothstep(fogNear, fogFar, dist) * 0.85);
          if (rPx < 1.0 || fade <= 0.0) { gl_FragColor = vec4(1.0); return; }
          // normal from the depth: on each axis take the neighbour on the same surface
          vec3 Pr = vpos(uv0 + vec2(texel.x, 0.0)), Pl = vpos(uv0 - vec2(texel.x, 0.0)), Pu = vpos(uv0 + vec2(0.0, texel.y)), Pd = vpos(uv0 - vec2(0.0, texel.y));
          vec3 dx = abs(Pr.z - P.z) < abs(P.z - Pl.z) ? Pr - P : P - Pl;
          vec3 dy = abs(Pu.z - P.z) < abs(P.z - Pd.z) ? Pu - P : P - Pd;
          vec3 N = normalize(cross(dx, dy));
          float r = min(radius, maxPx * dist / pxPerM);             // when the disc is capped on screen, shrink the world radius to match
          float r2 = r * r, occ = 0.0;
          float ang = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          for (int i = 0; i < NS; i++) {
            float fi = (float(i) + 0.5) / float(NS), a = ang + float(i) * 2.3999632;
            vec2 uv = uv0 + vec2(cos(a), sin(a)) * (rPx * fi) * texel;
            vec3 v = vpos(clamp(uv, texel, 1.0 - texel)) - P;
            float vv = dot(v, v), vn = dot(v, N);
            float f = max(r2 - vv, 0.0);
            occ += f * f * f * max((vn - bias * (1.0 + dist * 0.01)) / (0.01 * r2 + vv), 0.0);
          }
          float ao = max(0.0, 1.0 - occ * intensity * 5.0 / (r2 * r2 * r2 * float(NS)));
          #if __VERSION__ >= 300
          if (isnan(ao) || isinf(ao)) ao = 1.0;      // a degenerate normal must not blacken the pixel and its blurred neighbours
          #endif
          gl_FragColor = vec4(vec3(mix(1.0, ao, fade)), 1.0);
        }`,
      });
      this.blurMat = new THREE.ShaderMaterial({
        uniforms: Object.assign(dep(), {
          tAO: { value: null },
          dir: { value: new THREE.Vector2() },
        }),
        vertexShader: GFX_VS,
        depthTest: false,
        depthWrite: false,
        fragmentShader: `#include <packing>
        ${GFX_DEPTH}
        uniform sampler2D tAO; uniform vec2 dir; varying vec2 vUv;
        void main() {
          float z0 = vz(vUv), s = 0.0, w = 0.0;
          for (int i = -4; i <= 4; i++) {
            vec2 uv = vUv + dir * float(i);
            float k = exp(-float(i * i) / 9.0) * max(0.0, 1.0 - abs(vz(uv) - z0) / (0.03 * abs(z0) + 0.15));
            s += texture2D(tAO, uv).r * k; w += k;
          }
          gl_FragColor = vec4(vec3(w > 0.0 ? s / w : 1.0), 1.0);
        }`,
      });
      // light shafts: from each pixel, march towards the sun on screen and count how much open sky lies along the way;
      // worked out at half size into the spare AO target, and weighted by how much air lies in front of the pixel
      this.shaftMat = new THREE.ShaderMaterial({
        uniforms: Object.assign(dep(), {
          sunUV: { value: new THREE.Vector2() },
          aspect: { value: 1 },
          reach: { value: 0.85 },
          spread: { value: 0.3 },
          airLen: { value: 250 },
        }),
        vertexShader: GFX_VS,
        depthTest: false,
        depthWrite: false,
        fragmentShader: `#include <packing>
        ${GFX_DEPTH}
        uniform vec2 sunUV; uniform float aspect, reach, spread, airLen; varying vec2 vUv;
        #define NS 36
        void main() {
          vec2 d = (sunUV - vUv) * reach; float acc = 0.0;
          float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          for (int i = 0; i < NS; i++) {
            vec2 uv = vUv + d * ((float(i) + j) / float(NS));
            if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) continue;
            vec2 q = (uv - sunUV) * vec2(aspect, 1.0);
            float sky = step(0.99999, texture2D(tDepth, uv).x);
            acc += sky * exp(-dot(q, q) / (spread * spread)) * (1.0 - float(i) / float(NS) * 0.6);
          }
          float z = texture2D(tDepth, vUv).x >= 0.99999 ? 1e4 : -vz(vUv);
          gl_FragColor = vec4(vec3(acc / float(NS) * (1.0 - exp(-z / airLen))), 1.0);
        }`,
      });
      this.compMat = new THREE.ShaderMaterial({
        uniforms: {
          tColor: { value: this.rt.texture },
          tAO: { value: null },
          tDepth: { value: this.ao ? this.rt.depthTexture : null },
          strength: { value: 0.8 },
          useAO: { value: this.ao ? 1 : 0 },
          showAO: { value: 0 },
          tShaft: { value: null },
          shaftCol: { value: new THREE.Vector3() },
          useShaft: { value: 0 },
          cNear: { value: 0.3 },
          cFar: { value: 14000 },
          pTan: { value: new THREE.Vector2(1, 1) },
          camRot: { value: new THREE.Matrix3() },
          camY: { value: 0 },
          fogNear: { value: 1e5 },
          fogFar: { value: 2e5 },
          fogColor: { value: new THREE.Color() },
          fogVol: { value: W3.fogVol },
          fogTint: { value: W3.fogTint },
          fogSunCol: { value: W3.fogSunCol },
          fogSunDir: { value: W3.fogSunDir },
        },
        vertexShader: GFX_VS,
        depthTest: false,
        depthWrite: false,
        fragmentShader: `#include <packing>
        uniform sampler2D tColor, tAO, tDepth, tShaft; uniform float strength, useAO, showAO, useShaft, cNear, cFar, camY, fogNear, fogFar; uniform vec2 pTan; uniform mat3 camRot; uniform vec3 shaftCol, fogColor;
        uniform vec4 fogVol, fogTint, fogSunCol, fogSunDir; varying vec2 vUv;
        ${FOG_GLSL}
        void main() {
          vec4 c = texture2D(tColor, vUv);
          // a NaN or infinite pixel from the scene would be smeared by the bloom blur into a black square: drop it here
          #if __VERSION__ >= 300
          if (any(isnan(c.rgb)) || any(isinf(c.rgb))) c.rgb = vec3(0.0);
          #endif
          c.rgb = clamp(c.rgb, 0.0, 64.0); vec3 c0 = c.rgb;
          float d0 = texture2D(tDepth, vUv).x;
          if (useAO > 0.5 && d0 < 0.99999) {
            float ao = texture2D(tAO, vUv).r, l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
            ao = mix(ao, 1.0, smoothstep(0.7, 1.8, l));      // lights and neon keep their full brightness
            // the occlusion belongs to the surface, not to the mist in front of it: fade it by the same fog the material had
            float z = perspectiveDepthToViewZ(d0, cNear, cFar); vec3 rel = camRot * vec3((vUv * 2.0 - 1.0) * pTan * -z, z);
            ao = mix(ao, 1.0, fogVolFactor(rel, camY, smoothstep(fogNear, fogFar, -z)));
            c.rgb *= mix(1.0, ao, strength);
          }
          if (useShaft > 0.5) c.rgb += shaftCol * texture2D(tShaft, vUv).r;
          if (showAO > 0.5) c.rgb = vec3(texture2D(tAO, vUv).r);   // debugging: GFX.cfg.aoShow = 1 shows the occlusion alone
          #if __VERSION__ >= 300
          if (any(isnan(c.rgb)) || any(isinf(c.rgb))) c.rgb = c0;
          #endif
          gl_FragColor = vec4(clamp(c.rgb, 0.0, 64.0), 1.0);
        }`,
      });
      this.fsq = new THREE.FullScreenQuad(null);
    }
    setSize(w, h) {
      this.rt.setSize(w, h);
      const hw = Math.max(1, Math.round(w / 2)),
        hh = Math.max(1, Math.round(h / 2));
      this.aoA.setSize(hw, hh);
      this.aoB.setSize(hw, hh);
      this.w = w;
      this.h = h;
      this.aoMat.uniforms.texel.value.set(1 / w, 1 / h);
    }
    render(renderer, writeBuffer) {
      const cam = this.cam,
        c = this.o.cfg;
      renderer.setRenderTarget(this.rt);
      renderer.clear();
      renderer.render(this.sceneRef, cam);
      if (this.ao && c.aoStrength > 0) {
        for (const m of [this.aoMat, this.blurMat]) {
          const u = m.uniforms;
          u.cNear.value = cam.near;
          u.cFar.value = cam.far;
          u.pTan.value.set(
            1 / cam.projectionMatrix.elements[0],
            1 / cam.projectionMatrix.elements[5],
          );
        }
        const u = this.aoMat.uniforms,
          fog = this.sceneRef.fog;
        u.radius.value = c.aoRadius;
        u.intensity.value = c.aoIntensity;
        u.bias.value = c.aoBias;
        u.maxPx.value = (c.aoMaxPx * this.h) / 1080;
        u.fadeFar.value = c.aoFadeFar;
        u.pxPerM.value = (cam.projectionMatrix.elements[5] * this.h) / 2;
        u.fogNear.value = fog ? fog.near : 1e5;
        u.fogFar.value = fog ? Math.max(fog.far, fog.near + 1) : 2e5;
        this.fsq.material = this.aoMat;
        renderer.setRenderTarget(this.aoA);
        this.fsq.render(renderer);
        const b = this.blurMat.uniforms;
        b.tAO.value = this.aoA.texture;
        b.dir.value.set(2 / this.w, 0);
        this.fsq.material = this.blurMat;
        renderer.setRenderTarget(this.aoB);
        this.fsq.render(renderer);
        b.tAO.value = this.aoB.texture;
        b.dir.value.set(0, 2 / this.h);
        renderer.setRenderTarget(this.aoA);
        this.fsq.render(renderer);
        const k = this.compMat.uniforms;
        k.useAO.value = 1;
        k.strength.value = lerp(c.aoStrength, c.aoNight, W3.night || 0);
        k.cNear.value = cam.near;
        k.cFar.value = cam.far;
        k.pTan.value.copy(u.pTan.value || this.aoMat.uniforms.pTan.value);
        k.camRot.value.setFromMatrix4(cam.matrixWorld);
        k.camY.value = cam.position.y;
        k.fogNear.value = u.fogNear.value;
        k.fogFar.value = u.fogFar.value;
        if (fog) k.fogColor.value.copy(fog.color);
      } else this.compMat.uniforms.useAO.value = 0;
      // light shafts, only by day, in haze, with the sun ahead
      const sh = GFX.shaft;
      this.compMat.uniforms.useShaft.value = 0;
      if (this.ao && sh && sh.k > 0.002) {
        const m = this.shaftMat.uniforms;
        m.cNear.value = cam.near;
        m.cFar.value = cam.far;
        m.pTan.value.set(
          1 / cam.projectionMatrix.elements[0],
          1 / cam.projectionMatrix.elements[5],
        );
        m.sunUV.value.copy(sh.uv);
        m.aspect.value = this.w / Math.max(1, this.h);
        m.reach.value = c.shaftReach;
        m.spread.value = c.shaftSpread;
        m.airLen.value = c.shaftAir;
        this.fsq.material = this.shaftMat;
        renderer.setRenderTarget(this.aoB);
        this.fsq.render(renderer);
        const k = this.compMat.uniforms;
        k.useShaft.value = 1;
        k.tShaft.value = this.aoB.texture;
        k.shaftCol.value.set(sh.col.r * sh.k, sh.col.g * sh.k, sh.col.b * sh.k);
      }
      this.compMat.uniforms.tAO.value = this.aoA.texture;
      this.compMat.uniforms.showAO.value = c.aoShow ? 1 : 0;
      this.fsq.material = this.compMat;
      renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
      this.fsq.render(renderer);
    }
    dispose() {
      for (const t of [this.rt, this.aoA, this.aoB]) t.dispose();
      if (this.rt.depthTexture) this.rt.depthTexture.dispose();
      for (const m of [this.aoMat, this.blurMat, this.shaftMat, this.compMat])
        m.dispose();
    }
  }
  return new GfxScenePass(scene, camera, o);
}
/* the last pass: exposure, a warm or cool grade, ACES filmic, vignette, sRGB and a touch of dither against banding */
const GfxGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    exposure: { value: 1 },
    warm: { value: 0 },
    night: { value: 0 },
    vignette: { value: 0.25 },
    aspect: { value: 1 },
    hueKeep: { value: 0.6 },
  },
  vertexShader: GFX_VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure, warm, night, vignette, aspect, hueKeep; varying vec2 vUv;
    vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
    vec3 aces(vec3 c) {
      const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
      const mat3 O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
      return clamp(O * RRTAndODTFit(I * (c * exposure / 0.6)), 0.0, 1.0);
    }
    vec3 toSRGB(vec3 c) { return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
    void main() {
      vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0);
      #if __VERSION__ >= 300
      if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
      #endif
      c = min(c, vec3(64.0));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= mix(vec3(1.0), vec3(1.07, 1.0, 0.88), warm);                                  // golden hour: warmer
      vec3 cool = mix(vec3(0.82, 0.92, 1.18), vec3(1.0), smoothstep(0.05, 0.8, l));       // night: shadows go a deeper blue, lights stay their colour
      c *= mix(vec3(1.0), cool, night);
      // ACES, but keep most of the hue of bright lights: plain ACES turns amber windows and neon nearly white
      vec3 t = aces(c); float lt = dot(aces(vec3(l)), vec3(0.3333));
      vec3 h = l > 1e-5 ? c * (lt / l) : t;
      c = mix(t, h / max(1.0, max(h.r, max(h.g, h.b))), hueKeep * smoothstep(0.15, 1.0, lt));
      vec2 q = (vUv - 0.5) * vec2(aspect, 1.0); c *= 1.0 - vignette * smoothstep(0.35, 1.05, length(q) * 1.15);
      c = toSRGB(c);
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0);
    }`,
};
/* FXAA, only used where the GPU has no multisampled render targets (WebGL 1) */
const GfxFxaaShader = {
  uniforms: { tDiffuse: { value: null }, texel: { value: null } },
  vertexShader: GFX_VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 texel; varying vec2 vUv;
    float lu(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    vec3 t(vec2 o) { return texture2D(tDiffuse, vUv + o * texel).rgb; }
    void main() {
      vec3 m = t(vec2(0.0)); float lNW = lu(t(vec2(-1.0, -1.0))), lNE = lu(t(vec2(1.0, -1.0))), lSW = lu(t(vec2(-1.0, 1.0))), lSE = lu(t(vec2(1.0, 1.0))), lM = lu(m);
      float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
      vec2 d = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
      float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0), rcp = 1.0 / (min(abs(d.x), abs(d.y)) + red);
      d = clamp(d * rcp, vec2(-8.0), vec2(8.0));
      vec3 a = 0.5 * (t(d * (1.0 / 3.0 - 0.5)) + t(d * (2.0 / 3.0 - 0.5)));
      vec3 b = a * 0.5 + 0.25 * (t(d * -0.5) + t(d * 0.5));
      float lb = lu(b); gl_FragColor = vec4((lb < lMin || lb > lMax) ? a : b, 1.0);
    }`,
};
function gfxBuild() {
  if (GFX.comp) return true;
  if (GFX.failed) return false;
  try {
    const r = W3.renderer,
      gl = r.getContext(),
      cap = r.capabilities,
      ex = r.extensions;
    const half = cap.isWebGL2
      ? ex.has("EXT_color_buffer_float") ||
        ex.has("EXT_color_buffer_half_float")
      : ex.has("OES_texture_half_float") &&
        ex.has("EXT_color_buffer_half_float");
    const type = half ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const depth = cap.isWebGL2 || ex.has("WEBGL_depth_texture"),
      samples = cap.isWebGL2 ? Math.min(4, cap.maxSamples || 0) : 0;
    THREE.UnrealBloomPassType = type;
    const size = r.getDrawingBufferSize(new THREE.Vector2()); // whole device pixels: a fractional size would blur every pass by half a pixel
    const base = new THREE.WebGLRenderTarget(
      Math.max(1, size.x),
      Math.max(1, size.y),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type,
        depthBuffer: false,
        stencilBuffer: false,
      },
    );
    const comp = new THREE.EffectComposer(r, base);
    GFX.scene = gfxScenePass(W3.scene, W3.camera, {
      type,
      depth,
      samples,
      cfg: GFX.cfg,
    });
    comp.addPass(GFX.scene);
    GFX.bloom = new THREE.UnrealBloomPass(size.clone(), 0.3, 0.4, 1.0);
    comp.addPass(GFX.bloom);
    GFX.grade = new THREE.ShaderPass(GfxGradeShader);
    comp.addPass(GFX.grade);
    if (!samples) {
      GFX.fxaa = new THREE.ShaderPass(GfxFxaaShader);
      GFX.fxaa.uniforms.texel.value = new THREE.Vector2();
      comp.addPass(GFX.fxaa);
    }
    GFX.comp = comp;
    GFX.info = { half, depth, samples, webgl2: cap.isWebGL2 };
    void gl;
    return true;
  } catch (e) {
    console.warn("High graphics could not start; using Low.", e);
    GFX.failed = true;
    gfxDispose();
    return false;
  }
}
function gfxDispose() {
  if (GFX.scene) GFX.scene.dispose();
  if (GFX.bloom) GFX.bloom.dispose();
  if (GFX.comp) {
    GFX.comp.renderTarget1.dispose();
    GFX.comp.renderTarget2.dispose();
  }
  GFX.comp = GFX.scene = GFX.bloom = GFX.grade = GFX.fxaa = null;
}
function setGfx(v) {
  GFX.level = v = v === "low" ? "low" : "high";
  const el = $("in-gfx");
  if (el) el.value = v;
  if (!W3.renderer || !W3.sun) return;
  const hi = (W3.gfxHigh = v === "high" && gfxBuild());
  if (!hi) gfxDispose();
  const c = GFX.cfg,
    sz = hi ? c.shadowSize : 2048,
    half = hi ? c.shadowHalf : 280,
    sh = W3.sun.shadow;
  if (sh.mapSize.x !== sz) {
    sh.mapSize.set(sz, sz);
    if (sh.map) {
      sh.map.dispose();
      sh.map = null;
    }
  }
  sh.camera.left = sh.camera.bottom = -half;
  sh.camera.right = sh.camera.top = half;
  sh.camera.updateProjectionMatrix();
  sh.normalBias = hi ? c.normalBias : 0.5;
  W3.sky.material.uniforms.linOut.value = hi ? 1 : 0;
  gfxResize();
  gfxSun();
}
function gfxResize() {
  if (!GFX.comp) return;
  const s = W3.renderer.getDrawingBufferSize(new THREE.Vector2()); // the canvas's own pixels (CSS size x pixel ratio, rounded)
  GFX.comp.setPixelRatio(1);
  GFX.comp.setSize(Math.max(1, s.x), Math.max(1, s.y));
  GFX.grade.uniforms.aspect.value = s.x / Math.max(1, s.y);
  if (GFX.fxaa)
    GFX.fxaa.uniforms.texel.value.set(
      1 / Math.max(1, s.x),
      1 / Math.max(1, s.y),
    );
}
/* bloom and grade follow the time of day and the haze: barely any bloom at noon, a lot at night and in mist */
function gfxSun() {
  if (!GFX.comp) return;
  const c = GFX.cfg,
    nf = W3.night || 0,
    hz = (W3.haze || 0) / 100;
  // in mist, lights get wider, softer halos: mostly at night, so noon does not glow all over
  GFX.bloom.strength =
    lerp(c.bloomDay, c.bloomNight, nf) *
    (1 + lerp(c.bloomHaze, c.bloomHazeNight, nf) * hz);
  GFX.bloom.threshold =
    Math.exp(lerp(Math.log(c.thrDay), Math.log(c.thrNight), nf)) *
    (1 - c.thrHaze * hz * nf);
  GFX.bloom.radius = Math.min(
    1,
    lerp(c.radDay, c.radNight, nf) + c.radHaze * hz,
  );
  const u = GFX.grade.uniforms;
  u.exposure.value = lerp(c.expDay, c.expNight, nf);
  u.warm.value = c.warm * (W3.warm || 0) * (1 - nf);
  u.night.value = c.cool * nf;
  u.vignette.value = c.vignette;
  u.hueKeep.value = c.hueKeep;
}
/* where the sun is on screen, and how strong its shafts are: none at night, none below about 20 haze, none with the sun behind */
function gfxShaft() {
  const c = GFX.cfg,
    cam = W3.camera,
    sh =
      GFX.shaft ||
      (GFX.shaft = {
        uv: new THREE.Vector2(),
        col: new THREE.Color(),
        k: 0,
        v: new THREE.Vector3(),
        f: new THREE.Vector3(),
      });
  const nf = W3.night || 0,
    hz = (W3.haze || 0) / 100;
  sh.k = 0;
  const amt = c.shaft * smooth01((hz - 0.2) / 0.35) * Math.pow(1 - nf, 2);
  if (amt <= 0 || !W3.sunDir) return;
  cam.getWorldDirection(sh.f);
  const ahead = sh.f.dot(W3.sunDir);
  if (ahead <= 0.05) return;
  sh.v.copy(W3.sunDir).multiplyScalar(1000).add(cam.position).project(cam);
  sh.uv.set(sh.v.x * 0.5 + 0.5, sh.v.y * 0.5 + 0.5);
  const off = Math.max(0, Math.max(Math.abs(sh.v.x), Math.abs(sh.v.y)) - 1); // fade as the sun leaves the screen
  sh.k =
    amt *
    smooth01((ahead - 0.05) / 0.35) *
    (1 - smooth01(off / 0.6)) *
    lerp(1, 1.5, W3.warm || 0);
  sh.col.copy(W3.sun.color);
}
function renderView() {
  W3.fogSunCol.w = W3.camera.position.y;
  if (W3.gfxHigh && GFX.comp) {
    gfxShaft();
    GFX.comp.render();
  } else W3.renderer.render(W3.scene, W3.camera);
}
