// Pool sun map: average hours of direct sun per day, June through September, over the north-east
// back yard. For every sample time the real sun shadow map is rendered (house, trees, fence,
// neighbours, the same as in the view), then a flat receiver over the yard reads it and adds up
// the lit time. Plan feet: X east, Z south (back yard is -Z).
import * as THREE from 'three';

const REGION = { x0: 36, x1: 87, z0: -45, z1: 35 };     // NE back yard + the east side yard down to the front of the house
const HOUSE = { x0: 0, x1: 47.9, z0: -0.2, z1: 35 };    // footprint (the map is cut out here)
const MAPLE = [77, -35];
const CELL = 0.5;                                          // ft per sample
const POOL = { w: 32, d: 16 };                             // a typical in-ground pool (guess)
const SETBACK = 5;                                         // from lot lines and the house (Mike)
const DAYS = [[6, 1], [6, 15], [7, 1], [7, 15], [8, 1], [8, 15], [9, 1], [9, 15], [9, 30]];

// perceptual ramp, least to most sun
const RAMP = [[0, [32, 18, 77]], [0.25, [94, 38, 128]], [0.5, [182, 54, 104]], [0.72, [235, 108, 48]], [0.88, [249, 172, 32]], [1, [252, 240, 120]]];
function ramp(t) {
  t = Math.min(1, Math.max(0, t));
  for (let i = 1; i < RAMP.length; i++) if (t <= RAMP[i][0]) {
    const [t0, a] = RAMP[i - 1], [t1, b] = RAMP[i], k = (t - t0) / (t1 - t0);
    return a.map((v, j) => Math.round(v + (b[j] - v) * k));
  }
  return RAMP[RAMP.length - 1][1];
}
export const RAMP_CSS = `linear-gradient(90deg, ${RAMP.map(([t, c]) => `rgb(${c}) ${t * 100}%`).join(', ')})`;

const inHouse = (x, z) => x > HOUSE.x0 && x < HOUSE.x1 && z > HOUSE.z0 && z < HOUSE.z1;

export function createSunMap({ renderer, scene, key, center, fx, grade, LOT, FOL, sunAt, dayOfYear, year }) {
  const W = REGION.x1 - REGION.x0, H = REGION.z1 - REGION.z0;
  const RW = Math.round(W / CELL), RH = Math.round(H / CELL);

  /* overlay shown in the view (created now so the AO pass knows to skip it) */
  const canvas = document.createElement('canvas');
  canvas.width = RW * 4; canvas.height = RH * 4;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const overlay = drape(REGION, 1, (x, z) => grade(x, z) + 0.55, true);
  overlay.material = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false, fog: false });
  overlay.name = 'pool_sun_map';
  overlay.userData.noAO = true;
  overlay.renderOrder = 3;
  overlay.visible = false;
  fx.add(overlay);

  let result = null;
  const api = { busy: false, overlay, get result() { return result; }, compute, show };

  function drape(r, step, yFn, uvs) {
    const nx = Math.ceil((r.x1 - r.x0) / step), nz = Math.ceil((r.z1 - r.z0) / step);
    const p = [], n = [], uv = [], ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = r.x0 + ((r.x1 - r.x0) * i) / nx, z = r.z0 + ((r.z1 - r.z0) * j) / nz;
      p.push(x, yFn(x, z), z); n.push(0, 1, 0);
      if (uvs) uv.push(i / nx, 1 - j / nz);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      ix.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    if (uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    return new THREE.Mesh(g);
  }

  async function compute({ days = DAYS, step = 15, onProgress } = {}) {
    if (api.busy) return result;
    api.busy = true;
    // sample list
    const samples = [];
    for (const [mo, d] of days) for (let m = 0; m < 1440; m += step) {
      const s = sunAt(year(), mo, d, m + step / 2);
      if (s.elevation > 1) samples.push({ mo, d, dir: s.dir, dt: step / 60 });
    }
    // receiver scene: a flat sheet 0.5' over the lawn, read from straight above
    fx.updateWorldMatrix(true, false);
    const s2 = new THREE.Scene();
    const frame = new THREE.Group();
    frame.matrixAutoUpdate = false;
    frame.matrix.copy(fx.matrixWorld);
    s2.add(frame);
    const recv = drape(REGION, 1, (x, z) => grade(x, z) + 0.5, false);
    const mat = new THREE.ShadowMaterial({ color: 0xffffff, opacity: 1, transparent: true, fog: false });
    mat.blending = THREE.CustomBlending;
    mat.blendEquation = THREE.AddEquation;
    mat.blendSrc = THREE.OneMinusSrcAlphaFactor;     // colour = dt, alpha = how shadowed => adds lit time
    mat.blendDst = THREE.OneFactor;
    mat.blendSrcAlpha = THREE.ZeroFactor;
    mat.blendDstAlpha = THREE.OneFactor;
    mat.depthTest = false; mat.depthWrite = false;
    recv.material = mat;
    recv.receiveShadow = true;
    frame.add(recv);
    // camera in world units (cameras ignore a parent's scale), straight down, north up
    const sx = new THREE.Vector3().setFromMatrixScale(fx.matrixWorld).x;
    const mid = new THREE.Vector3((REGION.x0 + REGION.x1) / 2, 0, (REGION.z0 + REGION.z1) / 2).applyMatrix4(fx.matrixWorld);
    const top = new THREE.OrthographicCamera((-W / 2) * sx, (W / 2) * sx, (H / 2) * sx, (-H / 2) * sx, 1, 400);
    top.position.set(mid.x, mid.y + 150, mid.z);
    top.up.set(0, 0, -1);
    top.lookAt(mid.x, mid.y, mid.z);
    s2.add(top);
    s2.updateMatrixWorld(true);
    // a camera that sees nothing: renders of the main scene only refresh the shadow map
    const blind = new THREE.OrthographicCamera(-0.01, 0.01, 0.01, -0.01, 0.1, 0.2);
    blind.position.set(0, -5000, 0);
    blind.lookAt(0, -6000, 0);
    blind.updateMatrixWorld(true);
    const dummy = new THREE.WebGLRenderTarget(1, 1);
    const acc = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.FloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: false });

    // widen the sun's shadow map to take in the neighbours' trees and houses
    const sc = key.shadow.camera;
    const saved = {
      l: sc.left, r: sc.right, t: sc.top, b: sc.bottom, map: key.shadow.mapSize.x, visible: key.visible,
      auto: renderer.shadowMap.autoUpdate, autoClear: renderer.autoClear, target: renderer.getRenderTarget(),
      clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(),
      parent: key.parent, tparent: key.target.parent, keyPos: key.position.clone(),
    };
    sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45;
    sc.updateProjectionMatrix();
    key.shadow.mapSize.set(4096, 4096);
    if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    key.visible = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(acc);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.autoClear = false;

    let lastDay = '';
    const t0 = performance.now();
    try {
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const dayKey = `${s.mo}-${s.d}`;
        if (dayKey !== lastDay) { FOL.setSeason(dayOfYear(year(), s.mo, s.d), true); lastDay = dayKey; }
        key.position.copy(center).addScaledVector(s.dir, 150);
        key.updateMatrixWorld(); key.target.updateMatrixWorld();
        // 1) the shadow map, from the full scene
        renderer.shadowMap.needsUpdate = true;
        renderer.setRenderTarget(dummy);
        renderer.render(scene, blind);
        // 2) the receiver reads it and adds this sample's lit time
        mat.color.setScalar(s.dt);
        s2.add(key, key.target);
        renderer.setRenderTarget(acc);
        renderer.render(s2, top);
        saved.parent.add(key); saved.tparent.add(key.target);
        if (performance.now() - t0 > 0 && i % 6 === 5) {
          onProgress && onProgress((i + 1) / samples.length);
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      const buf = new Float32Array(RW * RH * 4);
      renderer.readRenderTargetPixels(acc, 0, 0, RW, RH, buf);
      const hours = new Float32Array(RW * RH);           // row 0 = north edge
      for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) hours[j * RW + i] = buf[((RH - 1 - j) * RW + i) * 4] / days.length;
      result = analyse(smooth(hours));
      draw();
    } finally {
      if (key.parent !== saved.parent) saved.parent.add(key);
      if (key.target.parent !== saved.tparent) saved.tparent.add(key.target);
      sc.left = saved.l; sc.right = saved.r; sc.top = saved.t; sc.bottom = saved.b;
      sc.updateProjectionMatrix();
      key.shadow.mapSize.set(saved.map, saved.map);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
      key.position.copy(saved.keyPos);
      key.visible = saved.visible;
      renderer.shadowMap.autoUpdate = saved.auto;
      renderer.autoClear = saved.autoClear;
      renderer.setClearColor(saved.clear, saved.alpha);
      renderer.setRenderTarget(saved.target);
      dummy.dispose(); acc.dispose(); recv.geometry.dispose(); mat.dispose();
      api.busy = false;
    }
    onProgress && onProgress(1);
    return result;
  }

  // light 3x3 blur: evens out leaf-card speckle in the shadow map without moving real edges much
  function smooth(h) {
    const o = new Float32Array(h.length);
    for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) {
      let s = 0, n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const x = i + di, y = j + dj;
        if (x < 0 || y < 0 || x >= RW || y >= RH) continue;
        s += h[y * RW + x]; n++;
      }
      o[j * RW + i] = s / n;
    }
    return o;
  }
  function analyse(hours) {
    let min = Infinity, max = -Infinity;
    hours.forEach((h, k) => {
      if (inHouse(REGION.x0 + ((k % RW) + 0.5) * CELL, REGION.z0 + (Math.floor(k / RW) + 0.5) * CELL)) return;
      min = Math.min(min, h); max = Math.max(max, h);
    });
    // sunniest pool footprint, either way round, kept clear of the lot lines, the house, the patio
    // and the maple's trunk; summed-area table over the grid
    const sat = new Float64Array((RW + 1) * (RH + 1));
    for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) {
      sat[(j + 1) * (RW + 1) + i + 1] = hours[j * RW + i] + sat[j * (RW + 1) + i + 1] + sat[(j + 1) * (RW + 1) + i] - sat[j * (RW + 1) + i];
    }
    const sum = (i0, j0, i1, j1) => sat[j1 * (RW + 1) + i1] - sat[j0 * (RW + 1) + i1] - sat[j1 * (RW + 1) + i0] + sat[j0 * (RW + 1) + i0];
    let best = null;
    for (const [pw, pd] of [[POOL.w, POOL.d], [POOL.d, POOL.w]]) {
      const ni = Math.round(pw / CELL), nj = Math.round(pd / CELL);
      for (let j = 0; j + nj <= RH; j++) for (let i = 0; i + ni <= RW; i++) {
        const x0 = REGION.x0 + i * CELL, x1 = x0 + pw, z0 = REGION.z0 + j * CELL, z1 = z0 + pd;
        if (x0 < LOT.x0 + SETBACK || x1 > LOT.x1 - SETBACK || z0 < LOT.z0 + SETBACK || z1 > LOT.z1 - SETBACK) continue;
        if (x0 < HOUSE.x1 + SETBACK && x1 > HOUSE.x0 - SETBACK && z0 < HOUSE.z1 + SETBACK && z1 > HOUSE.z0 - SETBACK) continue;
        if (x0 < 36.8 + 3 && z1 > -20 - 3) continue;                         // patio
        if (MAPLE[0] > x0 - 3 && MAPLE[0] < x1 + 3 && MAPLE[1] > z0 - 3 && MAPLE[1] < z1 + 3) continue;   // maple trunk
        const avg = sum(i, j, i + ni, j + nj) / (ni * nj);
        if (!best || avg > best.avg + 1e-6) best = { x0, x1, z0, z1, avg };
      }
    }
    return { hours, min, max, best };
  }

  function draw() {
    const { hours, best } = result;
    // colour range: 3rd percentile to the max, so the strip under the house eaves doesn't flatten the yard
    const sorted = Float32Array.from(hours.filter((h, k) => !inHouse(REGION.x0 + ((k % RW) + 0.5) * CELL, REGION.z0 + (Math.floor(k / RW) + 0.5) * CELL))).sort();
    const lo = Math.floor(sorted[Math.floor(sorted.length * 0.03)] * 2) / 2, hi = Math.ceil(result.max * 2) / 2;
    result.lo = lo; result.hi = hi;
    const S = 4, cw = canvas.width, ch = canvas.height;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(cw, ch);
    const at = (fx2, fz2) => {             // bilinear in grid space
      const x = Math.min(RW - 1.001, Math.max(0, fx2)), z = Math.min(RH - 1.001, Math.max(0, fz2));
      const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j;
      return hours[j * RW + i] * (1 - a) * (1 - b) + hours[j * RW + i + 1] * a * (1 - b) + hours[(j + 1) * RW + i] * (1 - a) * b + hours[(j + 1) * RW + i + 1] * a * b;
    };
    const val = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) val[y * cw + x] = at((x + 0.5) / S - 0.5, (y + 0.5) / S - 0.5);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const v = val[y * cw + x], c = ramp((v - lo) / Math.max(0.5, hi - lo));
      // contour line at every whole hour
      const r = x + 1 < cw ? val[y * cw + x + 1] : v, d = y + 1 < ch ? val[(y + 1) * cw + x] : v;
      const line = Math.floor(v) !== Math.floor(r) || Math.floor(v) !== Math.floor(d);
      const k = (y * cw + x) * 4;
      img.data[k] = line ? c[0] * 0.45 : c[0];
      img.data[k + 1] = line ? c[1] * 0.45 : c[1];
      img.data[k + 2] = line ? c[2] * 0.45 : c[2];
      const gx = REGION.x0 + ((x + 0.5) / cw) * W, gz = REGION.z0 + ((y + 0.5) / ch) * H;
      img.data[k + 3] = inHouse(gx, gz) ? 0 : 255;
    }
    ctx.putImageData(img, 0, 0);
    if (best) {
      const px = (x) => ((x - REGION.x0) / W) * cw, pz = (z) => ((z - REGION.z0) / H) * ch;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeRect(px(best.x0), pz(best.z0), px(best.x1) - px(best.x0), pz(best.z1) - pz(best.z0));
      ctx.setLineDash([]);
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.textAlign = 'center';
      ctx.fillText(`${best.avg.toFixed(1)} h`, (px(best.x0) + px(best.x1)) / 2, (pz(best.z0) + pz(best.z1)) / 2 + 5);
    }
    tex.needsUpdate = true;
  }

  function show(on) { overlay.visible = !!on && !!result; }

  return api;
}

export const SUNMAP_INFO = { REGION, HOUSE, POOL, SETBACK, DAYS };
