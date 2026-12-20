// Photo mode: a path-traced still of the current view (three-gpu-pathtracer). Light bounces for
// real: soft sky shadows, colour bleeding off the lawn and siding, true reflections and glass.
// It renders progressively and is saved as a JPEG; it is loaded only when you press the button.
import * as THREE from 'three';

const SKIP_NAME = /^(sun_path|window_spill|neighbour_shadow|pool_sun_map|stars|sky|moon|label|fire)/i;

function worldVisible(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function convertMaterial(m, cache) {
  if (cache.has(m)) return cache.get(m);
  let out;
  if (m.name === 'glass' || m.name === 'glass_rear') {
    out = new THREE.MeshPhysicalMaterial({ name: m.name, color: 0xffffff, roughness: 0.02, metalness: 0, transmission: 1, ior: 1.5, thickness: 0, side: THREE.DoubleSide });
  } else if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
    out = m;                                   // the path tracer reads these directly (shader hooks are ignored)
  } else if (m.isMeshBasicMaterial) {
    // unlit in the live view = it shows its own colour: in the path tracer that is emission
    out = new THREE.MeshStandardMaterial({
      name: m.name, color: 0x000000, emissive: m.color, emissiveMap: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest,
      map: m.map, transparent: m.transparent, opacity: m.opacity, side: m.side, roughness: 1, metalness: 0,
    });
  } else if (m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
    out = new THREE.MeshStandardMaterial({
      name: m.name, color: m.color, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest,
      transparent: m.transparent, opacity: m.opacity, side: m.side, roughness: 0.8, metalness: 0,
      emissive: m.emissive || 0x000000, emissiveMap: m.emissiveMap || null, emissiveIntensity: m.emissiveIntensity ?? 1,
    });
  } else out = null;                           // shader materials (sky, decals, moon) are left out
  cache.set(m, out);
  return out;
}

const IDENT = new THREE.Matrix4();
/** One plain geometry holding every instance of an InstancedMesh, in world space (fast typed-array copy). */
function bakeInstances(o, im, mw, keep = 1) {
  const step = Math.max(1, Math.round(1 / keep));
  const grow = Math.min(1.6, Math.sqrt(step));  // fewer, somewhat bigger cards keep coverage far away
  const S = new THREE.Matrix4().makeScale(grow, grow, grow);
  const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv;
  const nv = P.count, n = Math.ceil(o.count / step);
  const pos = new Float32Array(nv * n * 3), nor = N ? new Float32Array(nv * n * 3) : null, uv = T ? new Float32Array(nv * n * 2) : null;
  const idx = g.index ? g.index.array : null;
  const ni = idx ? idx.length : nv;
  const total = nv * n;
  const index = total > 65535 ? new Uint32Array(ni * n) : new Uint16Array(ni * n);
  const nm = new THREE.Matrix3();
  for (let i = 0; i < n; i++) {
    o.getMatrixAt(i * step, im);
    if (step > 1) im.multiply(S);
    mw.multiplyMatrices(o.matrixWorld, im);
    const e = mw.elements;
    nm.getNormalMatrix(mw);
    const q = nm.elements;
    const vo = i * nv;
    for (let v = 0; v < nv; v++) {
      const x = P.getX(v), y = P.getY(v), z = P.getZ(v), k = (vo + v) * 3;
      pos[k] = e[0] * x + e[4] * y + e[8] * z + e[12];
      pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (nor) {
        const a = N.getX(v), b = N.getY(v), c = N.getZ(v);
        let nx = q[0] * a + q[3] * b + q[6] * c, ny = q[1] * a + q[4] * b + q[7] * c, nz = q[2] * a + q[5] * b + q[8] * c;
        const l = Math.hypot(nx, ny, nz) || 1;
        nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
      }
      if (uv) { uv[(vo + v) * 2] = T.getX(v); uv[(vo + v) * 2 + 1] = T.getY(v); }
    }
    const io = i * ni;
    if (idx) for (let j = 0; j < ni; j++) index[io + j] = idx[j] + vo;
    else for (let j = 0; j < ni; j++) index[io + j] = j + vo;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (nor) out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

// three-gpu-pathtracer 0.0.24 merges one group per mesh but flattens material
// arrays. A six-sided door would shift every later mesh's material by five.
// Share the source attributes and give each material only its own triangles.
function addMaterialGroups(geo, materials, matrix, add) {
  const byMaterial = new Map();
  const limit = geo.index ? geo.index.count : geo.attributes.position.count;
  for (const { start, count, materialIndex } of geo.groups) {
    const mat = materials[materialIndex];
    const first = Math.max(start, geo.drawRange.start);
    const end = Math.min(start + count, geo.drawRange.start + geo.drawRange.count, limit);
    if (!mat || first >= end) continue;
    if (!byMaterial.has(mat)) byMaterial.set(mat, []);
    const indices = byMaterial.get(mat);
    for (let i = first; i < end; i++) indices.push(geo.index ? geo.index.getX(i) : i);
  }
  for (const [mat, indices] of byMaterial) {
    const part = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(geo.attributes)) part.setAttribute(name, attr);
    part.setIndex(indices);
    add(part, mat, matrix);
  }
}

/** Collect the visible scene into a static copy the path tracer can take. */
export function buildPhotoScene({ roots, skip = [], lights, eye = null, detailRadius = 1e9, budget = Infinity }) {
  const sph = new THREE.Sphere();
  const scene = new THREE.Scene();
  const cache = new Map();
  let tris = 0;
  const add = (geo, mat, matrix) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(matrix);
    mesh.matrixWorld.copy(matrix);
    scene.add(mesh);
    const t = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    tris += t;
    const k = curName.replace(/[_\d]+$/, '');
    byName[k] = (byName[k] || 0) + t;
  };
  const byName = {};
  let curName = '';
  const im = new THREE.Matrix4(), mw = new THREE.Matrix4();
  // pass 1: what's visible, and how far each instanced (leaf/needle) mesh is from the camera
  const items = [];
  let fixed = 0;
  for (const r of roots) {
    r.updateMatrixWorld(true);
    r.traverse((o) => {
      if (!o.isMesh || skip.includes(o) || SKIP_NAME.test(o.name) || !worldVisible(o)) return;
      if (o.isSkinnedMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some((m) => !m || m.blending === THREE.AdditiveBlending || m.visible === false)) return;
      const conv = mats.map((m) => convertMaterial(m, cache));
      if (conv.some((m) => !m)) return;
      const mat = Array.isArray(o.material) ? conv : conv[0];
      const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (o.isInstancedMesh) {
        if (!o.count || Array.isArray(mat)) return;
        let d = 1;
        if (eye) {
          if (!g.boundingSphere) g.computeBoundingSphere();
          o.computeBoundingSphere && o.computeBoundingSphere();
          sph.copy(o.boundingSphere || g.boundingSphere).applyMatrix4(o.matrixWorld);
          d = Math.max(1, sph.center.distanceTo(eye) - sph.radius);
        }
        items.push({ o, mat, t: t * o.count, d });
      } else {
        // trunks and branches of far-off trees are left out on phones (they're a few pixels wide)
        if (eye && budget < 3e6 && /_(wood|bark)$/.test(o.name)) {
          if (!g.boundingSphere) g.computeBoundingSphere();
          sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
          if (sph.center.distanceTo(eye) > 140) return;
        }
        items.push({ o, mat, t, d: 0 }); fixed += t;
      }
    });
  }
  // pass 2: full detail near the camera, thinned with distance, shrinking the detail radius until the
  // whole scene fits the triangle budget (phones run out of memory well before they run out of GPU)
  const keepFor = (d, R) => Math.min(1, Math.max(0.01, (R / d) ** 2));
  let R = detailRadius;
  for (let k = 0; k < 40; k++) {
    let total = fixed;
    for (const it of items) if (it.o.isInstancedMesh) total += it.t * keepFor(it.d, R);
    if (total <= budget) break;
    R *= 0.85;
  }
  for (const it of items) {
    curName = it.o.name;
    if (it.o.isInstancedMesh) {
      const keep = eye ? keepFor(it.d, R) : 1;
      if (keep * it.o.count < 1) continue;
      add(bakeInstances(it.o, im, mw, keep), it.mat, IDENT);
    } else if (Array.isArray(it.mat)) {
      addMaterialGroups(it.o.geometry, it.mat, it.o.matrixWorld, add);
    } else add(it.o.geometry, it.mat, it.o.matrixWorld);
  }
  for (const L of lights) {
    if (!L.visible || L.intensity <= 0) continue;
    let c;
    if (L.isDirectionalLight) {
      c = new THREE.DirectionalLight(L.color, L.intensity);
      c.position.copy(L.position).sub(L.target.position).normalize();
      c.target.position.set(0, 0, 0);
      scene.add(c.target);
    } else if (L.isSpotLight) {
      c = new THREE.SpotLight(L.color, L.intensity, L.distance, L.angle, L.penumbra, L.decay);
      c.position.setFromMatrixPosition(L.matrixWorld);
      c.target.position.setFromMatrixPosition(L.target.matrixWorld);
      scene.add(c.target);
    } else if (L.isPointLight) {
      c = new THREE.PointLight(L.color, L.intensity, L.distance, L.decay);
      c.position.setFromMatrixPosition(L.matrixWorld);
    } else continue;
    scene.add(c);
  }
  console.info('photo: biggest', Object.entries(byName).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ' ' + Math.round(v)).join(', '));
  return { scene, tris };
}

/*
 * The path tracer keeps all textures in one array texture and fills it by rendering into each
 * layer. On Chrome/Windows (ANGLE, D3D11) that layer rendering is unreliable: surfaces got other
 * surfaces' textures (curbs with tree cards, a lawn-green roof). Instead, each texture is drawn into
 * a plain 2D target, read back, and the array is uploaded as data, which never renders into a layer.
 */
export function installTextureCopier(pt, FullScreenQuad) {
  const mat = pt._pathTracer.material;
  const rt2 = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: false, depthBuffer: false });
  const copy = new THREE.ShaderMaterial({
    uniforms: { map: { value: null } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = texture2D(map, vUv); }',
    depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false,
  });
  const quad = new FullScreenQuad(copy);
  let tex = null, key = '';
  function setTextures(renderer, textures, w, h) {
    const k = w + 'x' + h + ':' + textures.map((t) => t.uuid + ':' + t.version).join(',');
    if (k === key && tex) return;
    key = k;
    const depth = Math.max(1, textures.length), layer = w * h * 4;
    const data = new Uint8Array(layer * depth);
    const prevRT = renderer.getRenderTarget(), prevTM = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    rt2.setSize(w, h);
    for (let i = 0; i < textures.length; i++) {
      const t = textures[i];
      const auto = t.matrixAutoUpdate;
      copy.uniforms.map.value = t;
      renderer.setRenderTarget(rt2);
      quad.render(renderer);
      renderer.readRenderTargetPixels(rt2, 0, 0, w, h, data.subarray(i * layer, (i + 1) * layer));
      t.matrixAutoUpdate = auto;
    }
    renderer.setRenderTarget(prevRT);
    renderer.toneMapping = prevTM;
    const old = tex;
    tex = new THREE.DataArrayTexture(data, w, h, depth);
    tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    tex.setTextures = setTextures;
    mat.textures = tex;
    if (old) old.dispose();
  }
  mat.textures.setTextures = setTextures;
  return () => { rt2.dispose(); copy.dispose(); quad.dispose(); if (tex) tex.dispose(); };
}

/** Render a cube map of a scene (for the environment light / background). */
function cubeOf(renderer, scene, size, at = new THREE.Vector3()) {
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
  const cam = new THREE.CubeCamera(0.1, 5000, rt);
  cam.position.copy(at);
  cam.update(renderer, scene);
  return rt;
}

/**
 * Start a photo. opts: renderer, camera, roots, skip, lights, envScene (lighting dome), sky (visible sky
 * mesh), environmentIntensity, preset {samples, pr, bounces, tiles, textureSize}, ui {onStatus(text, frac)},
 * pause()/resume() for the live view. Returns { done: Promise<dataURL>, stop(save) }.
 */
export function startPhoto(opts) {
  const { renderer, camera, roots, skip, lights, envScene, sky, preset, ui } = opts;
  let stopRequested = false, saveOnStop = true, canceled = false;
  const done = (async () => {
    ui.onStatus('Loading the path tracer…', 0);
    const { WebGLPathTracer, DenoiseMaterial } = await import('three-gpu-pathtracer');
    const { FullScreenQuad } = await import('three/examples/jsm/postprocessing/Pass.js');
    opts.pause();
    await new Promise((r) => requestAnimationFrame(r));
    const oldPR = renderer.getPixelRatio();
    const cleanup = [];
    try {
      ui.onStatus('Collecting the scene…', 0);
      await new Promise((r) => setTimeout(r, 30));
      let tm = performance.now();
      const { scene, tris } = buildPhotoScene({ roots, skip, lights, eye: camera.getWorldPosition(new THREE.Vector3()), detailRadius: preset.detail, budget: preset.budget || Infinity });
      console.info('photo: scene', scene.children.length, 'objects', tris, 'tris', Math.round(performance.now() - tm), 'ms');
      // light from the sky dome, the visible sky as the backdrop
      const envRT = cubeOf(renderer, envScene, 256);
      cleanup.push(() => envRT.dispose());
      scene.environment = envRT.texture;
      scene.environmentIntensity = opts.environmentIntensity ?? 1;
      if (sky) {
        const skyScene = new THREE.Scene();
        const parent = sky.parent;
        skyScene.add(sky);
        const bgRT = cubeOf(renderer, skyScene, 512);
        if (parent) parent.add(sky);
        cleanup.push(() => bgRT.dispose());
        scene.background = bgRT.texture;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pr));
      const cam = camera.clone();
      cam.updateMatrixWorld();
      ui.onStatus(`Building the ray tracing structure (${(tris / 1e6).toFixed(1)}M triangles)…`, 0);
      await new Promise((r) => setTimeout(r, 30));
      const pt = new WebGLPathTracer(renderer);
      cleanup.push(() => pt.dispose && pt.dispose());
      cleanup.push(installTextureCopier(pt, FullScreenQuad));
      pt.renderToCanvas = false;
      pt.rasterizeScene = false;
      pt.tiles.set(preset.tiles, preset.tiles);
      pt.bounces = preset.bounces;
      pt.filterGlossyFactor = 0.5;
      pt.textureSize.set(preset.textureSize, preset.textureSize);
      pt.minSamples = 1;
      pt.renderDelay = 0;
      pt.fadeDuration = 0;
      tm = performance.now();
      pt.setScene(scene, cam);
      console.info('photo: setScene', Math.round(performance.now() - tm), 'ms');
      // show progress on the canvas: denoised, tone mapped like the live view
      const den = new DenoiseMaterial({ map: null, blending: THREE.NoBlending, transparent: false });
      den.uniforms.sigma.value = 2.5; den.uniforms.threshold.value = 0.08; den.uniforms.kSigma.value = 1.0;
      const quad = new FullScreenQuad(den);
      cleanup.push(() => { quad.dispose(); den.dispose(); });
      const show = () => {
        den.map = pt.target.texture;
        den.uniforms.map.value = pt.target.texture;
        renderer.setRenderTarget(null);
        quad.render(renderer);
      };
      const t0 = performance.now();
      while (pt.samples < preset.samples && !stopRequested) {
        pt.renderSample();
        if (pt.isCompiling) { ui.onStatus('Compiling the ray tracer…', 0); await new Promise((r) => setTimeout(r, 100)); continue; }
        show();
        const s = Math.floor(pt.samples);
        const el = (performance.now() - t0) / 1000;
        const done = pt.samples, eta = done > 1 ? Math.round((el / done) * (preset.samples - done)) : null;
        ui.onStatus(`Rendering: ${s} of ${preset.samples} samples${eta != null ? ` · about ${eta < 90 ? eta + ' s' : Math.round(eta / 60) + ' min'} left` : ''}`, s / preset.samples);
        await new Promise((r) => requestAnimationFrame(r));
      }
      if (canceled || (stopRequested && !saveOnStop)) return null;
      show();
      const url = renderer.domElement.toDataURL('image/jpeg', 0.94);    // same task as the draw
      return url;
    } finally {
      cleanup.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
      renderer.setPixelRatio(oldPR);
      opts.resume();
    }
  })();
  return {
    done,
    stop(save = true) { stopRequested = true; saveOnStop = save; if (!save) canceled = true; },
  };
}
