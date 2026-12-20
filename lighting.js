// Extra realism for the real-time view (atmosphere.js wires it in):
//  - shadows that follow the view (the sun's shadow map is re-centred and re-sized on what you look at)
//  - light probes: the yard rendered into cube maps, used for bounce light off the lawn and for the
//    reflections in the windows
//  - god rays and forward-scattering haze around a low sun, from the depth buffer
//  - night: downward cones from the wall lanterns (the scallop on the siding) and window light on the lawn
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/* ---- the scene pass, into its own target so its depth can be read later without a feedback loop ---- */
export class DepthRenderPass extends Pass {
  constructor(scene, camera) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.needsSwap = false;
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.target.depthTexture = new THREE.DepthTexture(1, 1);
    this.lastDepth = this.target.depthTexture;
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main() { gl_FragColor = texture2D(tDiffuse, vUv); }',
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    }));
  }
  setSize(w, h) { this.target.setSize(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const old = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    this.quad.material.uniforms.tDiffuse.value = this.target.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    this.quad.render(renderer);
    renderer.setRenderTarget(old);
  }
  dispose() { this.target.dispose(); this.quad.dispose(); }
}

/* ---- shadows that follow the view ---- */
export function createShadowFit(key) {
  const sc = key.shadow.camera;
  const u = new THREE.Vector3(), v = new THREE.Vector3(), L = new THREE.Vector3(), f = new THREE.Vector3();
  return {
    /** focus: world point to centre on; extent: half-width in metres; lightDir: unit vector to the light */
    fit(focus, extent, lightDir) {
      L.copy(lightDir);
      if (L.y < 0.05) L.setY(0.05).normalize();
      u.set(0, 1, 0).cross(L);
      if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
      u.normalize();
      v.crossVectors(L, u).normalize();
      // snap to whole shadow-map texels so edges don't crawl while you move
      const texel = (2 * extent) / key.shadow.mapSize.x;
      const fu = Math.round(focus.dot(u) / texel) * texel, fv = Math.round(focus.dot(v) / texel) * texel;
      f.copy(u).multiplyScalar(fu).addScaledVector(v, fv).addScaledVector(L, focus.dot(L));
      key.target.position.copy(f);
      key.target.updateMatrixWorld();
      key.position.copy(f).addScaledVector(L, 150);
      if (sc.right !== extent) {
        sc.left = -extent; sc.right = extent; sc.top = extent; sc.bottom = -extent;
        sc.updateProjectionMatrix();
        key.shadow.normalBias = 0.03 * Math.max(0.6, extent / 27);
      }
    },
  };
}

/* ---- light probes: bounce light + window reflections ---- */
export function createProbes({ renderer, scene, points, hide = () => [], before = () => {}, after = () => {} }) {
  const probes = points.map((p) => {
    const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: false });
    const cam = new THREE.CubeCamera(0.3, 2500, rt);
    cam.position.copy(p);
    scene.add(cam);
    return { rt, cam };
  });
  let size = 128, enabled = false, last = -1e9, due = false, wait = 3;
  function capture() {
    const hidden = hide().filter((o) => o.visible);
    hidden.forEach((o) => { o.visible = false; });
    before();
    const auto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;           // reuse this frame's shadow maps
    for (const p of probes) {
      p.cam.update(renderer, scene);
      p.rt.texture.needsPMREMUpdate = true;
    }
    renderer.shadowMap.autoUpdate = auto;
    after();
    hidden.forEach((o) => { o.visible = true; });
    last = performance.now();
    due = false;
  }
  return {
    probes,
    get enabled() { return enabled; },
    setQuality(on, s) {
      enabled = on;
      if (on && s !== size) { size = s; probes.forEach((p) => p.rt.setSize(s, s)); }
      due = on;
      wait = 3;                                    // let the shadow maps be (re)made first
    },
    request() { if (enabled) due = true; },
    /** call once a frame; captures at most every `minGap` ms */
    tick(minGap) {
      if (wait > 0) { wait--; return false; }
      if (!enabled || !due || performance.now() - last < minGap) return false;
      capture();
      return true;
    },
    capture,
  };
}

/* ---- god rays + haze toward the sun (post pass, needs scene depth) ---- */
export function createGodRays(samples = 48) {
  const pass = new ShaderPass({
    defines: { SAMPLES: samples },
    uniforms: {
      tDiffuse: { value: null }, tDepth: { value: null },
      sunUV: { value: new THREE.Vector2(0.5, 0.5) }, sunOn: { value: 0 }, aspect: { value: 1 },
      color: { value: new THREE.Color(1, 0.8, 0.6) }, rays: { value: 0 }, haze: { value: 0 },
      cameraNear: { value: 0.3 }, cameraFar: { value: 3000 }, frame: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse, tDepth; uniform vec2 sunUV; uniform float sunOn, aspect, rays, haze, cameraNear, cameraFar, frame;
      uniform vec3 color; varying vec2 vUv;
      float dist(float z) { float n = z * 2.0 - 1.0; return 2.0 * cameraNear * cameraFar / (cameraFar + cameraNear - n * (cameraFar - cameraNear)); }
      float isSky(vec2 uv) {
        if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
        float z = texture2D(tDepth, uv).x;
        return (z >= 0.99999 || dist(z) > 950.0) ? 1.0 : 0.0;
      }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + frame) * 43758.5453); }
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        vec2 dv = (vUv - sunUV) * vec2(aspect, 1.0);
        float r = length(dv);
        vec3 add = vec3(0.0);
        // haze: light scattered forward toward the eye, more through more air
        float z = texture2D(tDepth, vUv).x;
        float d = z >= 0.99999 ? 2000.0 : dist(z);
        float air = 1.0 - exp(-d * 0.0035);
        add += color * haze * sunOn * air * (0.55 * exp(-r * 3.0) + 0.12 * exp(-r * 0.8));
        // rays: march toward the sun counting open sky; trees and roofs cut the shafts
        if (rays > 0.0 && sunOn > 0.0) {
          vec2 stepUv = (sunUV - vUv) / float(SAMPLES);
          vec2 uv = vUv + stepUv * hash(vUv * 731.0);
          float acc = 0.0, w = 1.0, wsum = 0.0;
          for (int i = 0; i < SAMPLES; i++) {
            acc += isSky(uv) * w; wsum += w;
            w *= 0.965; uv += stepUv;
          }
          acc /= wsum;
          add += color * rays * sunOn * acc * exp(-r * 1.7) * (1.0 - 0.6 * isSky(vUv));
        }
        gl_FragColor = vec4(c.rgb + add, c.a);
      }`,
  });
  pass.material.depthTest = false;
  const ndc = new THREE.Vector3(), fwd = new THREE.Vector3();
  let frame = 0;
  /** sunDir: unit vector; strength: 0..1 overall; low: 0..1 how low the sun is */
  pass.updateFrom = (camera, depthTex, sunDir, col, rays, haze) => {
    const U = pass.uniforms;
    U.tDepth.value = depthTex;
    U.cameraNear.value = camera.near; U.cameraFar.value = camera.far;
    U.aspect.value = camera.aspect;
    U.frame.value = (frame++ % 64) * 0.13;
    camera.getWorldDirection(fwd);
    const facing = fwd.dot(sunDir);
    ndc.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
    U.sunUV.value.set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5);
    // fade as the sun leaves the frame (keep some haze just outside it)
    const off = Math.max(0, Math.max(Math.abs(ndc.x), Math.abs(ndc.y)) - 1);
    U.sunOn.value = facing > 0 ? THREE.MathUtils.clamp(1 - off * 0.8, 0, 1) * THREE.MathUtils.smoothstep(facing, 0, 0.3) : 0;
    U.color.value.copy(col);
    U.rays.value = rays; U.haze.value = haze;
    pass.enabled = !!depthTex && U.sunOn.value > 0.001 && (rays > 0.001 || haze > 0.001);
  };
  return pass;
}

/* ---- night: lantern cones and window light on the ground ---- */
export function createNightLights({ scene, lampLights }) {
  const spots = lampLights.map((P) => {
    const s = new THREE.SpotLight(0xffc27a, 0, 11, 1.22, 0.85, 2);
    s.position.copy(P.position);
    s.target.position.copy(P.position).add(new THREE.Vector3(0, -3, 0));
    s.shadow.mapSize.set(512, 512);
    s.shadow.bias = -0.0005;
    s.shadow.camera.near = 0.1;
    s.shadow.autoUpdate = false;
    scene.add(s, s.target);
    return s;
  });
  return {
    spots,
    setShadows(on) { spots.forEach((s) => { s.castShadow = on; s.shadow.needsUpdate = on; }); },   // render once so the map exists
    update(lampsOn) {
      spots.forEach((s) => {
        s.intensity = 9 * lampsOn;
        const live = lampsOn > 0.01 && s.castShadow;
        s.shadow.autoUpdate = live;
        if (live) s.shadow.needsUpdate = true;
      });
    },
  };
}

/** window light spilling out onto the ground in front of the ground-floor windows */
export function createWindowSpill({ house, plan, fx, glassMat, grade, houseCentre, FT, extra = [] }) {
  const mats = [glassMat, ...extra];
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  const img = x.createImageData(64, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) {
    const v = j / 127;                                  // 0 at the wall, 1 far out
    const u = (i / 63 - 0.5) * 2;
    const spread = 0.45 + 0.55 * v;                     // widens away from the wall
    const side = Math.max(0, 1 - Math.pow(Math.abs(u) / spread, 4));
    const a = side * Math.pow(1 - v, 1.6) * Math.min(1, v * 8 + 0.15);
    const k = (j * 64 + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
    img.data[k + 3] = Math.round(255 * a);
  }
  x.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.userData.texName = 'window_spill';
  const mat = new THREE.MeshBasicMaterial({
    map: tex, color: 0xffc98a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: true, fog: true,
  });
  const group = new THREE.Group();
  group.name = 'window_spill';
  group.userData.noAO = true;
  fx.add(group);
  house.updateMatrixWorld(true);
  const box = new THREE.Box3();
  house.traverse((m) => {
    if (!m.isMesh || !mats.includes(m.material)) return;
    box.setFromObject(m);
    const a = plan.worldToLocal(box.min.clone()), b = plan.worldToLocal(box.max.clone());
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z);
    const y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const g = grade(cx, cz);
    if (y0 - g > 8 || y1 - y0 < 1.5) return;          // ground floor windows and doors only
    const alongX = x1 - x0 > z1 - z0;
    const w = alongX ? x1 - x0 : z1 - z0;
    if (w < 1) return;
    const out = alongX ? Math.sign(cz - houseCentre.z) : Math.sign(cx - houseCentre.x);
    const len = Math.min(16, 4 + (y1 - g) * 1.1);
    const geo = new THREE.PlaneGeometry(w * 1.5, len);
    geo.rotateX(-Math.PI / 2);                          // lies on the ground, +v toward -z
    const q = new THREE.Mesh(geo, mat);
    q.name = 'window_spill_' + m.name;
    // texture v=1 (top) is at the plane's -z edge: turn it so the bright end touches the wall
    let yaw;
    if (alongX) yaw = out > 0 ? 0 : Math.PI;
    else yaw = out > 0 ? Math.PI / 2 : -Math.PI / 2;
    q.rotation.y = yaw;
    const dx = alongX ? 0 : out * (len / 2 + 0.3), dz = alongX ? out * (len / 2 + 0.3) : 0;
    const px = cx + dx, pz = cz + dz;
    q.position.set(px, Math.max(grade(px, pz), g) + 0.08, pz);
    q.userData.noAO = true;
    group.add(q);
  });
  return {
    group,
    update(on) { mat.opacity = 0.55 * on; group.visible = on > 0.01; },
  };
}
