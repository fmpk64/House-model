// Desktop RTX mode: live path tracing for a fast desktop GPU (tuned for an RTX 4090).
// While the camera moves you see the normal renderer. Once it stops, a path tracer
// (three-gpu-pathtracer, on the GPU's shader cores) takes over and fades in: true soft shadows,
// reflections, glass and bounce light. A denoiser smooths the first samples and backs off as the
// image converges. Any change (camera, sun, doors, views) drops back to the live view and starts again.
import * as THREE from 'three';
import { buildPhotoScene, installTextureCopier } from './photo.js';

const SETTINGS = {
  bounces: 6,            // enough for light to reach rooms through windows and bounce round them
  texBytes: 768 * 2 ** 20,  // the path tracer packs every texture into ONE array texture; Chrome on
                            // Windows (D3D11) drops it above ~1-2 GB, and then every texture and leaf cut-out vanishes
  budget: 6000000,       // triangles: grass blades are left out, leaves are thinned far away
  detail: 80,            // full-detail foliage within this many metres of the camera
  maxSamples: 2048,      // samples per pixel before it stops refining
  idleMs: 280,           // camera must be still this long before tracing starts
  settleMs: 450,         // after a sun or door change, wait this long before tracing
};

function cubeOf(renderer, scene, size, rt) {
  rt = rt || new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
  const cam = new THREE.CubeCamera(0.1, 5000, rt);
  cam.update(renderer, scene);
  return rt;
}

export function createLivePathTracer(o) {
  const { renderer, camera, roots, skip, envScene, sky, lightFilter, getEnvIntensity, getRev, getPause } = o;
  let copierCleanup = null;
  let enabled = false, mod = null, loading = null, pt = null, ptScene = null, den = null, quad = null;
  let envRT = null, bgRT = null, lightCopies = [];
  let builtSig = '', builtRev = -1, seenLight = -1, seenGeom = -1, lastMove = 0, lastChange = 0, spf = 1, lastFrame = 0, failed = false;
  const lastCam = new Float32Array(32);

  // a small status badge, bottom left
  const badge = document.createElement('div');
  badge.style.cssText = 'position:fixed;left:12px;bottom:34px;z-index:5;padding:4px 9px;border-radius:9px;font:12px/1.3 system-ui,sans-serif;color:#fff;background:rgba(20,24,30,.62);backdrop-filter:blur(6px);pointer-events:none;display:none';
  document.body.appendChild(badge);
  const say = (t) => { badge.textContent = t; badge.style.display = t ? 'block' : 'none'; };

  function camMoved() {
    camera.updateMatrixWorld();
    const a = camera.matrixWorld.elements, b = camera.projectionMatrix.elements;
    let moved = false;
    for (let i = 0; i < 16; i++) {
      if (Math.abs(a[i] - lastCam[i]) > 1e-6) { moved = true; lastCam[i] = a[i]; }
      if (Math.abs(b[i] - lastCam[16 + i]) > 1e-6) { moved = true; lastCam[16 + i] = b[i]; }
    }
    return moved;
  }
  // which groups are showing (the view buttons hide floors and rooms): a change needs a rebuild
  function visSig() {
    let s = '';
    for (const r of roots) r.traverse((c) => { s += c.visible ? "1" : "0"; });
    return s;
  }

  function copyLights() {
    lightCopies.forEach((c) => { ptScene.remove(c); if (c.target) ptScene.remove(c.target); });
    lightCopies = [];
    const src = [];
    o.scene.traverse((L) => { if ((L.isDirectionalLight || L.isSpotLight || L.isPointLight) && lightFilter(L)) src.push(L); });
    for (const L of src) {
      let vis = true;
      for (let p = L; p; p = p.parent) if (!p.visible) vis = false;
      if (!vis || L.intensity <= 0) continue;
      let c;
      if (L.isDirectionalLight) {
        c = new THREE.DirectionalLight(L.color, L.intensity);
        c.position.copy(L.position).sub(L.target.position).normalize();
        c.target.position.set(0, 0, 0);
      } else if (L.isSpotLight) {
        c = new THREE.SpotLight(L.color, L.intensity, L.distance, L.angle, L.penumbra, L.decay);
        c.position.setFromMatrixPosition(L.matrixWorld);
        c.target.position.setFromMatrixPosition(L.target.matrixWorld);
      } else {
        c = new THREE.PointLight(L.color, L.intensity, L.distance, L.decay);
        c.position.setFromMatrixPosition(L.matrixWorld);
      }
      ptScene.add(c);
      if (c.target) ptScene.add(c.target);
      lightCopies.push(c);
    }
  }
  function refreshEnv() {
    envRT = cubeOf(renderer, envScene, 256, envRT);
    ptScene.environment = envRT.texture;
    ptScene.environmentIntensity = getEnvIntensity();
    if (sky) {
      const parent = sky.parent, s = new THREE.Scene();
      s.add(sky);
      bgRT = cubeOf(renderer, s, 512, bgRT);
      if (parent) parent.add(sky);
      ptScene.background = bgRT.texture;
    }
  }

  async function load() {
    if (mod) return mod;
    if (!loading) loading = Promise.all([import('three-gpu-pathtracer'), import('three/examples/jsm/postprocessing/Pass.js')])
      .then(([a, b]) => { mod = { ...a, FullScreenQuad: b.FullScreenQuad }; return mod; });
    return loading;
  }

  function build() {
    const t0 = performance.now();
    // a fresh path tracer for every build: reusing one across scene rebuilds mixed up which
    // texture/material each surface got (curbs with tree textures, a green roof). The shader comes
    // from three's program cache, so this costs little.
    if (pt) { try { pt.dispose(); } catch (e) { /* ignore */ } pt = null; }
    {
      pt = new mod.WebGLPathTracer(renderer);
      if (copierCleanup) copierCleanup();
      copierCleanup = installTextureCopier(pt, mod.FullScreenQuad);
      pt.renderToCanvas = false;
      pt.rasterizeScene = false;
      pt.tiles.set(1, 1);
      pt.bounces = SETTINGS.bounces;
      pt.filterGlossyFactor = 0.5;
      pt.minSamples = 1;
      pt.renderDelay = 0;
      pt.fadeDuration = 0;
    }
    if (!den) {
      den = new mod.DenoiseMaterial({ map: null, blending: THREE.NormalBlending, transparent: true });
      den.uniforms.kSigma.value = 1.0;
      quad = new mod.FullScreenQuad(den);
    }
    const { scene, tris } = buildPhotoScene({ roots, skip, lights: [], eye: camera.getWorldPosition(new THREE.Vector3()), detailRadius: SETTINGS.detail, budget: SETTINGS.budget });
    ptScene = scene;
    // pick the biggest per-texture size whose array fits the byte budget
    const tex = new Set();
    scene.traverse((m) => {
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'aoMap', 'specularColorMap', 'transmissionMap', 'clearcoatMap', 'sheenColorMap', 'iridescenceMap']) if (mat[k]) tex.add(mat[k].source || mat[k]);
      }
    });
    let size = 2048;
    while (size > 256 && tex.size * size * size * 4 > SETTINGS.texBytes) size /= 2;
    pt.textureSize.set(size, size);
    console.info('rtx:', tex.size, 'textures at', size, 'px');
    lightCopies = [];
    copyLights();
    refreshEnv();
    pt.setScene(ptScene, camera);
    console.info('rtx: built', (tris / 1e6).toFixed(2) + 'M tris in', Math.round(performance.now() - t0), 'ms');
  }
  // the sun, the sky or the lamps changed: no new geometry, just lights, materials and sky
  function relight() {
    copyLights();
    refreshEnv();
    pt.updateLights();
    pt.updateMaterials();      // emissive windows after dusk
    pt.updateEnvironment();
  }

  function show(spp) {
    den.uniforms.map.value = pt.target.texture;
    den.uniforms.sigma.value = Math.max(0.35, 3.2 / Math.sqrt(Math.max(1, spp / 2)));
    den.uniforms.threshold.value = spp < 64 ? 0.08 : 0.04;
    den.uniforms.opacity.value = Math.min(1, spp / 6);
    renderer.setRenderTarget(null);
    quad.render(renderer);
  }

  /** Called from the render loop in place of the normal draw; raster() draws the live view. */
  function frame(raster) {
    const now = performance.now();
    const fdt = lastFrame ? now - lastFrame : 16;
    lastFrame = now;
    if (!enabled || failed) { raster(); return; }
    const pause = getPause();
    if (camMoved()) { lastMove = now; if (pt) pt.reset(); }
    const rev = getRev();
    if (rev.light !== seenLight || rev.geom !== seenGeom) { seenLight = rev.light; seenGeom = rev.geom; lastChange = now; }
    if (pause) { say(pause); raster(); return; }
    if (now - lastMove < SETTINGS.idleMs || now - lastChange < SETTINGS.settleMs) { say(''); raster(); return; }
    if (!mod) { say('Loading the ray tracer…'); load().catch((e) => { failed = true; console.error(e); say('Ray tracing could not start on this browser.'); }); raster(); return; }
    const sig = visSig() + '|' + rev.geom;
    try {
      if (!pt || sig !== builtSig) {
        if (builtSig !== 'pending') {
          // show the message for one frame, then build (the build blocks the page for a few seconds)
          say('Preparing ray tracing…');
          builtSig = 'pending';
          raster();
          return;
        }
        build();
        builtSig = sig; builtRev = rev.light;
        lastMove = performance.now() - SETTINGS.idleMs;   // don't count the build as camera motion
      } else if (rev.light !== builtRev) {
        relight();
        builtRev = rev.light;
      }
      if (pt.samples >= SETTINGS.maxSamples) { show(pt.samples); say(`Ray traced · ${SETTINGS.maxSamples} samples`); return; }
      // samples per frame: aim for a smooth ~40 fps while refining
      if (fdt < 22 && spf < 8) spf++;
      else if (fdt > 34 && spf > 1) spf--;
      for (let i = 0; i < spf; i++) pt.renderSample();
      if (pt.isCompiling) { say('Compiling the ray tracer…'); raster(); return; }
      const s = Math.floor(pt.samples);
      if (s < 6) raster();               // fade in over the live view
      show(s);
      say(`Ray tracing · ${s} samples`);
    } catch (e) {
      failed = true;
      console.error('rtx failed', e);
      say('Ray tracing stopped: ' + (e.message || e));
      raster();
    }
  }

  return {
    frame,
    get enabled() { return enabled; },
    setEnabled(on) {
      enabled = !!on;
      if (!enabled) say('');
      if (enabled) load().catch(() => { failed = true; });
      if (pt) pt.reset();
    },
    /** the path traced view has finished converging (the live loop can idle) */
    get converged() { return !!pt && pt.samples >= SETTINGS.maxSamples; },
    settings: SETTINGS,
  };
}
