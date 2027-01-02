// Web viewer for the demo spaces. All light and shadow is baked in Blender (see src/): three light groups
// (day, main, accent) are added together live, so each can be dimmed. No live lights or shadow maps.
import * as T from './vendor/three-kit.js';
const G = ['day', 'main', 'accent'], $ = (s) => document.querySelector(s), Q = new URLSearchParams(location.search);
const V3 = (a) => new T.Vector3(...a), touch = matchMedia('(pointer:coarse)').matches, lite = Q.has('lite') || (navigator.deviceMemory && navigator.deviceMemory <= 3);

export async function start(base, cfg) {
  const canvas = $('#view'), R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  R.toneMapping = T.AgXToneMapping; R.info.autoReset = false;
  const S = await (await fetch(base + 'scene.json?v=' + cfg.v)).json(), scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.05, 200);
  const lv = { day: 0, main: 0, accent: 0 }, want = { ...lv };
  let loaded = 0, total = 1, dirty = 3; const step = () => { loaded++; $('#bar i').style.width = Math.min(100, 100 * loaded / total) + '%'; };
  const man = new T.LoadingManager(), TL = new T.TextureLoader(man), cache = {};
  const tex = (url, srgb, rep) => { const k = url + !!srgb; if (!cache[k]) { total++; cache[k] = new Promise((ok, no) => TL.load(url + '?v=' + cfg.v, (t) => { t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = rep ? 8 : 2; step(); ok(t); }, undefined, no)); } return cache[k]; };
  const mapT = (n, srgb) => tex(base + '../tex/' + n + '.webp', srgb, true);

  /* ---- shared uniforms ---- */
  const TINT = cfg.tint || [[1, 1, 1], [.87, 1, 1.24], [.87, 1, 1.28]], uC = { value: G.map(() => new T.Vector3()) };   // lamp colour trims
  const U = { uC, uLv: { value: new T.Vector3() }, uPr: { value: V3(S.probe) }, uB0: { value: V3(S.box[0]) }, uB1: { value: V3(S.box[1]) }, tL0: { value: null }, tL1: { value: null }, tL2: { value: null }, tRf: { value: null }, uRfM: { value: new T.Matrix4() }, uRf: { value: 0 } };
  // a second zone (the mall outside the shop) has its own light maps, brightness range and reflection probe
  const Z2 = !!S.range2, uC2 = { value: G.map(() => new T.Vector3()) }, U2 = Z2 ? { ...U, uC: uC2, uPr: { value: V3(S.probe2) }, uB0: { value: V3(S.box2[0]) }, uB1: { value: V3(S.box2[1]) }, tL0: { value: null }, tL1: { value: null }, tL2: { value: null } } : null, mats2 = [];

  /* ---- reflection probe: three rendered panoramas, mixed by the light levels ---- */
  const panos = await Promise.all((Z2 ? ['', '2'] : ['']).map((z) => Promise.all(G.map((g) => tex(base + `probe${z}_${g}.webp`, false))))), pano = panos.flat(); pano.forEach((t) => { t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; });
  const pmrem = new T.PMREMGenerator(R), eq = new T.WebGLRenderTarget(512, 256, { type: T.HalfFloatType, depthBuffer: false }); eq.texture.mapping = T.EquirectangularReflectionMapping;
  const eqMat = new T.ShaderMaterial({ uniforms: { a: { value: pano[0] }, b: { value: pano[1] }, c: { value: pano[2] }, l: uC }, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'varying vec2 u;uniform sampler2D a,b,c;uniform vec3 l[3];vec3 d(sampler2D t,vec2 q){return (exp2(texture2D(t,q).rgb*9.908093)-1.)/16.;}void main(){vec2 q=vec2(fract(u.x+.25),u.y);gl_FragColor=vec4(d(a,q)*l[0]+d(b,q)*l[1]+d(c,q)*l[2],1.);}' });
  const fsq = new T.Mesh(new T.PlaneGeometry(2, 2), eqMat), fs = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsq.frustumCulled = false; fs.add(fsq); let env = null, env2 = null, envKey = '';
  function relightProbe() { const k = G.map((g) => lv[g].toFixed(2)).join(); if (k === envKey) return; envKey = k; uC.value.forEach((v, i) => v.fromArray(TINT[i]).multiplyScalar(lv[G[i]])); const t = R.toneMapping; R.toneMapping = T.NoToneMapping; R.setRenderTarget(eq); R.render(fs, oc); R.setRenderTarget(null); const e1 = pmrem.fromEquirectangular(eq.texture, env); if (Z2) { ['a', 'b', 'c'].forEach((k, i) => { eqMat.uniforms[k].value = panos[1][i]; }); R.setRenderTarget(eq); R.render(fs, oc); R.setRenderTarget(null); ['a', 'b', 'c'].forEach((k, i) => { eqMat.uniforms[k].value = panos[0][i]; }); env2 = pmrem.fromEquirectangular(eq.texture, env2); mats2.forEach((m) => { m.envMap = env2.texture; }); uC2.value.forEach((v, i) => v.copy(uC.value[i]).multiplyScalar(S.range2[G[i]])); } uC.value.forEach((v, i) => v.multiplyScalar(S.range[G[i]])); env = e1; R.toneMapping = t; scene.environment = env.texture; }

  /* ---- materials ---- */
  const lmaps = (Z2 ? [['', U], ['2', U2]] : [['', U]]).flatMap(([z, u]) => G.map((g, i) => tex(base + `light${z}_${g}${lite ? '_s' : ''}.webp`, true).then((t) => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.flipY = false; u['tL' + i].value = t; })));
  function patch(m, atlas, d, z2) {
    if (z2) { mats2.push(m); m.envMap = env2 && env2.texture; }
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, z2 ? U2 : U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;${atlas ? 'attribute vec2 uv1;varying vec2 vLm;' : 'attribute vec4 _l0,_l1,_l2;uniform vec3 uC[3];varying vec3 vLt;'}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;${atlas ? 'vLm=uv1;' : 'vLt=_l0.rgb*_l0.rgb*uC[0]+_l1.rgb*_l1.rgb*uC[1]+_l2.rgb*_l2.rgb*uC[2];'}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;uniform vec3 uPr,uB0,uB1;${atlas ? 'varying vec2 vLm;uniform sampler2D tL0,tL1,tL2;uniform vec3 uC[3];' : 'varying vec3 vLt;'}${d.floor ? 'uniform sampler2D tRf;uniform mat4 uRfM;uniform float uRf;' : ''}
        vec3 boxP(vec3 d){vec3 p=clamp(vWP,uB0+.02,uB1-.02);vec3 q=max((uB1-p)/d,(uB0-p)/d);float t=min(min(q.x,q.y),q.z);return normalize(p+d*t-uPr);}`)
        .replace('#include <envmap_physical_pars_fragment>', T.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * boxP(reflectVec), roughness );'))
        .replace('#include <lights_fragment_maps>', `
          vec3 lmv=${atlas ? 'texture2D(tL0,vLm).rgb*uC[0]+texture2D(tL1,vLm).rgb*uC[1]+texture2D(tL2,vLm).rgb*uC[2]' : 'vLt'};
          const vec3 LU=vec3(.2126,.7152,.0722); float lb=dot(lmv,LU);
          vec3 eg=getIBLIrradiance(nonPerturbedNormal); float eb=dot(eg,LU)/PI;
          #ifdef USE_NORMALMAP
            lmv*=clamp(dot(getIBLIrradiance(geometryNormal),LU)/max(dot(eg,LU),1e-4),.55,1.7);
          #endif
          irradiance+=lmv*PI;
          float occ=clamp(pow(lb/max(eb,1e-4),.6)*1.15,.12,1.25);occ=mix(occ,clamp(occ*1.5,.45,1.9),metalnessFactor);
          vec3 sp=getIBLRadiance(geometryViewDir,geometryNormal,${d.glass ? '.35)*.4' : 'material.roughness)*occ'};
          ${d.floor ? `if(uRf>0.){vec4 rc=uRfM*vec4(vWP,1.);vec2 ru=rc.xy/rc.w;ru+=(geometryNormal-nonPerturbedNormal).xy*.05;float L=material.roughness*material.roughness*26.;L=clamp(L,0.,6.);float o=exp2(L)*.0011;
            vec3 pr=textureLod(tRf,ru,L).rgb*.36+(textureLod(tRf,ru+vec2(o,o*.6),L).rgb+textureLod(tRf,ru+vec2(-o,-o*.6),L).rgb+textureLod(tRf,ru+vec2(o*.6,-o),L).rgb+textureLod(tRf,ru+vec2(-o*.6,o),L).rgb)*.16;sp=mix(sp,pr,uRf);}` : ''}
          radiance+=sp;`);
      if (d.glass) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);vec3 gs=reflectedLight.indirectSpecular+${d.glass > .2 ? 'reflectedLight.indirectDiffuse*' + (d.glass * .8).toFixed(3) : 'vec3(0.)'};gl_FragColor=vec4(gs,clamp(${(d.glass > .2 ? d.glass * .75 : .02).toFixed(3)}+fr*.22,0.,1.));`);
    };
    m.customProgramCacheKey = () => [atlas, !!d.floor, d.glass].join(); return m;
  }
  const glows = [];
  async function material(name, kind, z2) {
    const d = S.mats[name], col = new T.Color('#' + d.c);
    if (d.glow) { const m = new T.MeshBasicMaterial({ name }); glows.push(() => m.color.setRGB(...col.toArray().map((c, i) => c * TINT[G.indexOf(d.glow[1])][i])).multiplyScalar(d.glow[0] * lv[d.glow[1]])); if (d.map) m.map = await mapT(d.map, true); return m; }
    if (d.day) { const [a, b] = await Promise.all([mapT(d.day, true), mapT(d.night, true)]); const u = { a: { value: a }, b: { value: b }, l: U.uLv, k: { value: cfg.out || [1, 1.2] } }; return new T.ShaderMaterial({ name, uniforms: u, side: T.DoubleSide, vertexShader: 'varying vec2 u;void main(){u=uv*16.-8.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D a,b;uniform vec3 l;uniform vec2 k;void main(){gl_FragColor=vec4(texture2D(a,u).rgb*(l.x*k.x+.012)+texture2D(b,u).rgb*k.y*(1.-smoothstep(.1,.9,l.x)),1.);}' }); }
    const o = { name, color: col, roughness: d.r, metalness: d.metal || 0 }, j = [];
    if (d.map) j.push(mapT(d.map, true).then((t) => { o.map = t; })); if (d.n) j.push(mapT(d.n).then((t) => { o.normalMap = t; })); if (d.rm) j.push(mapT(d.rm).then((t) => { o.roughnessMap = t; })); await Promise.all(j);
    const m = new T.MeshStandardMaterial(o); if (d.n === 'brushed_n') m.normalScale.set(.25, .25); m.side = d.double || d.glass ? T.DoubleSide : T.FrontSide;
    if (d.glass) { m.transparent = true; m.depthWrite = false; m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; }
    return patch(m, kind === 'atlas', d, z2);
  }

  /* ---- model ---- */
  const L = new T.GLTFLoader(man); L.setMeshoptDecoder(T.MeshoptDecoder); total += 4;
  const zip = await fetch(base + 'model.glb.gz?v=' + cfg.v); if (!zip.ok) throw new Error('model ' + zip.status);
  const gl = await L.parseAsync(await new Response(zip.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), base); loaded += 3; step(); const floors = [], jobs = [];
  gl.scene.updateMatrixWorld(true);
  gl.scene.traverse((o) => { if (!o.isMesh) return; const kind = (o.userData.name || o.parent.userData.name || o.name).split(':')[0]; const nm = o.material.name, d = S.mats[nm]; const k = o.geometry.attributes.uv1 ? 'atlas' : 'vertex';
    if (k === 'vertex' && !o.geometry.attributes._l0 && !d.glow && !d.day) { const n = o.geometry.attributes.position.count; for (let i = 0; i < 3; i++) o.geometry.setAttribute('_l' + i, new T.BufferAttribute(new Uint8Array(n * 4).fill(90), 4, true)); }
    jobs.push(material(nm, k, Z2 && kind.startsWith('mall')).then((m) => { o.material = m; })); if (d.floor || kind === 'mallvl') floors.push(o); o.matrixAutoUpdate = false; });
  // texture coordinates were squeezed into 0-1 for compression: undo that in the texture transform
  await Promise.all([...jobs, ...lmaps]); for (const p of Object.values(cache)) { const t = await p; if (t.wrapS === T.RepeatWrapping && !pano.includes(t)) { t.repeat.set(16, 16); t.offset.set(-8, -8); t.flipY = false; t.needsUpdate = true; } }
  gl.scene.traverse((o) => { if (o.isMesh && o.material.isShaderMaterial) for (const k of 'ab') o.material.uniforms[k].value.needsUpdate = true; });
  scene.add(gl.scene); scene.background = new T.Color();

  /* ---- planar floor reflection ---- */
  const rf = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 0 }), rcam = new T.PerspectiveCamera(); U.tRf.value = rf.texture; let reflect = !Q.has('noreflect'); const pl = new T.Plane(), clip = new T.Vector4(), qv = new T.Vector4();
  function mirror() {
    U.uRf.value = reflect ? .92 : 0; if (!reflect) return;
    rcam.position.set(cam.position.x, -cam.position.y, cam.position.z); const f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); f.y *= -1; rcam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); rcam.up.y *= -1; rcam.up.negate(); rcam.lookAt(f.add(rcam.position)); rcam.updateMatrixWorld(); rcam.projectionMatrix.copy(cam.projectionMatrix);
    U.uRfM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse);
    pl.setComponents(0, 1, 0, -.004).applyMatrix4(rcam.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const p = rcam.projectionMatrix.elements; qv.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); clip.multiplyScalar(2 / clip.dot(qv)); p[2] = clip.x; p[6] = clip.y; p[10] = clip.z + 1; p[14] = clip.w;
    floors.forEach((o) => { o.visible = false; }); const t = R.toneMapping; R.toneMapping = T.NoToneMapping; R.setRenderTarget(rf); R.clear(); R.render(scene, rcam); R.setRenderTarget(null); R.toneMapping = t; floors.forEach((o) => { o.visible = true; });
  }

  /* ---- post ---- */
  const comp = new T.EffectComposer(R, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })), bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), cfg.bloom ?? .16, .55, 1.6); comp.addPass(new T.RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new T.OutputPass());
  let dpr = Math.min(devicePixelRatio || 1, touch ? 2 : 1.75); if (Q.has('dpr')) dpr = +Q.get('dpr');
  function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(dpr); R.setSize(w, h, false); comp.setPixelRatio(dpr); comp.setSize(w, h); bloom.setSize(w * dpr / 2, h * dpr / 2); const k = Math.min(1, 900 / Math.max(w, h)); rf.setSize(Math.round(w * k * .9), Math.round(h * k * .9)); cam.aspect = w / h; cam.fov = w > h ? 58 : Math.min(78, 2 * Math.atan(Math.tan(.5) * 1.35) * 57.3); cam.updateProjectionMatrix(); dirty = 3; }
  addEventListener('resize', size); size();

  /* ---- camera: drag to look, walk with keys or stick, tap the floor to go there ---- */
  let yaw = 0, pitch = 0, ty = 0, tp = 0, goal = null, fly = null; const eye = 1.6, pos = new T.Vector3(), keys = new Set(), stick = { x: 0, y: 0 }, vel = new T.Vector2();
  const hit = (x, z) => S.solid.some((s) => x > s[0] - .2 && x < s[2] + .2 && z > s[1] - .2 && z < s[3] + .2);
  const look = (a, b) => { const d = V3(b).sub(V3(a)); return [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
  function goView(i, now) { const v = S.views[i], [y, p] = look(v.at, v.aim); goal = null; if (now) { pos.copy(V3(v.at)); yaw = ty = y; pitch = tp = p; } else { let y1 = y; while (y1 - yaw > Math.PI) y1 -= 2 * Math.PI; while (y1 - yaw < -Math.PI) y1 += 2 * Math.PI; fly = { t: 0, a: pos.clone(), b: V3(v.at), y0: yaw, y1, p0: pitch, p1: p, T: 1.1 + pos.distanceTo(V3(v.at)) * .16 }; } document.querySelectorAll('#views button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); dirty = 3; }
  let drag = null; canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, m: 0, t: performance.now(), id: e.pointerId }; canvas.setPointerCapture(e.pointerId); $('#hint').classList.add('off'); });
  canvas.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); if (fly) { fly = null; ty = yaw; tp = pitch; } const k = cam.fov / 57.3 / innerHeight * 1.15; ty += dx * k; tp = Math.max(-1.3, Math.min(1.3, tp + dy * k)); dirty = 3; });
  canvas.addEventListener('pointerup', (e) => { if (drag && drag.m < 8 && performance.now() - drag.t < 350) { const d = new T.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); if (d.y < -.08) { const t = cam.position.y / -d.y, x = cam.position.x + d.x * t, z = cam.position.z + d.z * t; goal = new T.Vector2(x, z); if (t > 14) goal = null; } } drag = null; }); canvas.addEventListener('pointercancel', () => { drag = null; });
  addEventListener('keydown', (e) => { if (e.target.matches('input')) return; keys.add(e.code); if (/Arrow/.test(e.code)) e.preventDefault(); $('#hint').classList.add('off'); dirty = 3; }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const st = $('#stick'); let sid = null; const sm = (e) => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 38, y = (e.clientY - r.top - r.height / 2) / 38, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; st.firstElementChild.style.transform = `translate(${stick.x * 30}px,${stick.y * 30}px)`; };
  st.addEventListener('pointerdown', (e) => { sid = e.pointerId; st.setPointerCapture(sid); sm(e); dirty = 3; $('#hint').classList.add('off'); }); st.addEventListener('pointermove', (e) => { if (e.pointerId === sid) sm(e); }); for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, () => { sid = null; stick.x = stick.y = 0; st.firstElementChild.style.transform = ''; });
  function move(dt) {
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.T); const k = fly.t * fly.t * fly.t * (fly.t * (6 * fly.t - 15) + 10); pos.lerpVectors(fly.a, fly.b, k); yaw = ty = fly.y0 + (fly.y1 - fly.y0) * k; pitch = tp = fly.p0 + (fly.p1 - fly.p0) * k; if (fly.t >= 1) fly = null; return true; }
    const q = Math.min(1, dt * 16), a = Math.abs(ty - yaw) + Math.abs(tp - pitch); yaw += (ty - yaw) * q; pitch += (tp - pitch) * q;
    let x = stick.x + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), y = stick.y + (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0), wx = 0, wz = 0; const sp = (keys.has('ShiftLeft') ? 3 : 1.5) * (cfg.pace || 1);
    if (x || y) { goal = null; fly = null; const l = Math.max(1, Math.hypot(x, y)), s = Math.sin(yaw), c = Math.cos(yaw); wx = (x * c + y * s) / l * sp; wz = (-x * s + y * c) / l * sp; }
    else if (goal) { const dx = goal.x - pos.x, dz = goal.y - pos.z, l = Math.hypot(dx, dz); if (l < .05) goal = null; else { const s = Math.min(2.2, l * 3); wx = dx / l * s; wz = dz / l * s; } }
    vel.x += (wx - vel.x) * Math.min(1, dt * 9); vel.y += (wz - vel.y) * Math.min(1, dt * 9); const mv = Math.hypot(vel.x, vel.y) > .004;
    if (mv) { const nx = pos.x + vel.x * dt, nz = pos.z + vel.y * dt, inside = hit(pos.x, pos.z), ox = pos.x, oz = pos.z; if (inside || !hit(nx, pos.z)) pos.x = nx; if (inside || !hit(pos.x, nz)) pos.z = nz; pos.y += (eye - pos.y) * Math.min(1, dt * 4); if (goal && Math.hypot(pos.x - ox, pos.z - oz) < .2 * dt) goal = null; }
    return mv || a > 1e-4;
  }

  /* ---- light levels ---- */
  const expo = () => cfg.exposure / Math.pow(.25 + lv.day * cfg.w[0] + lv.main * cfg.w[1] + lv.accent * cfg.w[2], .55);
  function relight(dt) { let c = false; for (const g of G) { const d = want[g] - lv[g]; if (Math.abs(d) > .002) { lv[g] += d * Math.min(1, dt * 5); c = true; } else if (d) { lv[g] = want[g]; c = true; } } if (!c) return false; U.uLv.value.set(lv.day, lv.main, lv.accent); glows.forEach((f) => f()); R.toneMappingExposure = expo(); const s = S.sky; scene.background.setRGB(s[0], s[1], s[2]).multiplyScalar(s[3] * lv.day * .5 + .012); relightProbe(); return true; }
  const setL = (o) => { Object.assign(want, o); for (const g of G) $(`#s-${g}`).value = want[g]; dirty = 3; };
  for (const g of G) $(`#s-${g}`).addEventListener('input', (e) => { want[g] = +e.target.value; document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', false)); dirty = 3; });
  Object.entries(cfg.presets).forEach(([n, o], i) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { setL(o); document.querySelectorAll('#presets button').forEach((q) => q.setAttribute('aria-pressed', q === b)); }; b.setAttribute('aria-pressed', i === 0); $('#presets').append(b); });
  S.views.forEach((v, i) => { const b = document.createElement('button'); b.textContent = v.name; b.onclick = () => goView(i); $('#views').append(b); });
  $('#lights').onclick = () => { const o = $('#panel').classList.toggle('open'); $('#lights').setAttribute('aria-expanded', o); };

  /* ---- loop: draws only when something changes, and lowers resolution if the device can't keep up ---- */
  let last = performance.now(), slow = 0, fast = 0, n = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; const a = move(dt), b = relight(dt); if (a || b) dirty = 2; if (dirty <= 0) { slow = 0; return; } dirty--;
    cam.position.copy(pos); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); R.info.reset(); mirror(); comp.render(); n++;
    if (n > 20 && !Q.has('dpr')) { if (raw > 30 && raw < 400) slow++; else slow = Math.max(0, slow - 1); if (slow > 24) { slow = 0; if (dpr > 1) { dpr = Math.max(1, dpr - .35); size(); } else if (reflect && raw > 45) { reflect = false; dirty = 3; } } }
  }
  const first = Object.values(cfg.presets)[0]; setL(first); Object.assign(lv, { day: first.day + .01, main: first.main, accent: first.accent }); goView(+(Q.get('view') || 0), true); document.body.classList.add('ready'); requestAnimationFrame(frame);
  window.__v = { info: () => ({ ...R.info.render, tex: R.info.memory.textures, dpr }), goView, setL: (o) => { setL(o); }, cam, pos, lv, n: () => n, idle: () => dirty <= 0 };
}
