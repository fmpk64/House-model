// Viewer for the home theater. Light is baked in Blender in white, one layer per lighting circuit, so every circuit can be
// dimmed and coloured live and the sums stay physically right. The picture on the screen lights the room through its own layer.
import * as T from '../vendor/three-kit.js';
const $ = (s) => document.querySelector(s), Q = new URLSearchParams(location.search), V3 = (a) => new T.Vector3(...a), touch = matchMedia('(pointer:coarse)').matches, lite = Q.has('lite') || (navigator.deviceMemory && navigator.deviceMemory <= 3), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const K = (t) => { t /= 100; const c = [t <= 66 ? 1 : 1.29294 * (t - 60) ** -.1332, t <= 66 ? .39008 * Math.log(t) - .63184 : 1.12989 * (t - 60) ** -.0755, t >= 66 ? 1 : t <= 19 ? 0 : .54321 * Math.log(t - 10) - 1.19625].map((v) => Math.max(0, Math.min(1, v)) ** 2.2), l = c[0] * .2126 + c[1] * .7152 + c[2] * .0722; return c.map((v, i) => v / l / WB[i]); };
const WB = [1.42, .93, .46]; /* the camera's white balance, about 3300 K, so warm light reads warm rather than orange */
const HEX = (h) => { const c = new T.Color(h), l = Math.max(.12, c.r * .2126 + c.g * .7152 + c.b * .0722); return [c.r / l, c.g / l, c.b / l].map((v) => Math.min(v, 4.5)); };

export async function start(base, cfg) {
  const canvas = $('#view'), R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.toneMapping = T.AgXToneMapping; R.info.autoReset = false;
  const S = await (await fetch(base + 'scene.json?v=' + cfg.v)).json(), scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .05, 60), G = ['house', 'cove', 'sconce', 'floor', 'screen', 'rack', 'glow'];
  const lv = Object.fromEntries(G.map((g) => [g, 0])), want = { ...lv }, tint = Object.fromEntries(G.map((g) => [g, [1, 1, 1]])), twant = Object.fromEntries(G.map((g) => [g, [1, 1, 1]])); let starLv = 0, starWant = 1, filmAvg = [.2, .2, .25];
  let loaded = 0, total = 1, dirty = 3; const step = () => { loaded++; $('#bar i').style.width = Math.min(100, 100 * loaded / total) + '%'; };
  const man = new T.LoadingManager(), TL = new T.TextureLoader(man), cache = {};
  const tex = (url, srgb, rep) => { const k = url + !!srgb; if (!cache[k]) { total++; cache[k] = new Promise((ok, no) => TL.load(url + '?v=' + cfg.v, (t) => { t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = !rep; t.anisotropy = rep ? 8 : 2; step(); ok(t); }, undefined, no)); } return cache[k]; }, mapT = (n, srgb) => tex(base + '../tex/' + n + '.webp', srgb, true);

  /* ---- two zones: the theater and the rack room, each with its own light layers and reflection probe ---- */
  const Z = S.zones.map((z) => ({ ...z, U: { uC: { value: z.groups.map(() => new T.Vector3()) }, uT: { value: z.vtint.map(V3) }, uPr: { value: V3(z.probe) }, uB0: { value: V3(z.box[0]) }, uB1: { value: V3(z.box[1]) }, tRf: { value: null }, uRfM: { value: new T.Matrix4() }, uRf: { value: 0 }, ...Object.fromEntries(z.groups.map((g, i) => ['tL' + i, { value: null }])) }, mats: [], env: null }));
  const panos = await Promise.all(Z.map((z, zi) => Promise.all(z.groups.map((g) => tex(base + `probe${zi}_${g}.webp`, false))))); panos.flat().forEach((t) => { t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; });
  const pm = new T.PMREMGenerator(R), eq = new T.WebGLRenderTarget(512, 256, { type: T.HalfFloatType, depthBuffer: false }); eq.texture.mapping = T.EquirectangularReflectionMapping;
  const fs = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  Z.forEach((z, zi) => { const n = z.groups.length; z.lin = z.groups.map(() => new T.Vector3()); z.q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, toneMapped: false, uniforms: { l: { value: z.lin }, ...Object.fromEntries(panos[zi].map((t, i) => ['p' + i, { value: t }])) }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform vec3 l[${n}];${panos[zi].map((_, i) => `uniform sampler2D p${i};`).join('')}vec3 d(sampler2D t,vec2 q){return (exp2(texture2D(t,q).rgb*9.908093)-1.)/16.;}void main(){vec2 q=vec2(fract(u.x+.25),u.y);gl_FragColor=vec4(${panos[zi].map((_, i) => `d(p${i},q)*l[${i}]`).join('+')},1.);}` })); z.q.frustumCulled = false; });
  const colour = (g) => { const k = lv[g], t = tint[g]; return g === 'screen' ? filmAvg.map((v) => v * k * cfg.screenGain) : t.map((v) => v * k); };
  function push() { for (const z of Z) z.groups.forEach((g, i) => { const c = colour(g); z.lin[i].set(...c); z.U.uC.value[i].set(...c).multiplyScalar(z.range[i]); }); }
  let probeAt = -1, probeKey = ''; function probes(now, force) { const k = G.map((g) => colour(g).map((v) => v.toFixed(2))).join(); if (k === probeKey || (!force && now - probeAt < 240)) return k !== probeKey; probeKey = k; probeAt = now; const tm = R.toneMapping; R.toneMapping = T.NoToneMapping; for (const z of Z) { fs.clear(); fs.add(z.q); R.setRenderTarget(eq); R.render(fs, oc); R.setRenderTarget(null); z.env = pm.fromEquirectangular(eq.texture, z.env); z.mats.forEach((m) => { m.envMap = z.env.texture; }); } R.toneMapping = tm; return false; }

  /* ---- materials ---- */
  const lmaps = Z.flatMap((z, zi) => z.groups.map((g, i) => tex(base + `light${zi}_${g}${lite ? '_s' : ''}.webp`, true).then((t) => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.flipY = false; t.needsUpdate = true; z.U['tL' + i].value = t; })));
  function patch(m, atlas, d, zi) {
    const z = Z[zi], n = z.groups.length, at = Math.ceil(n / 3), sw = 'xyz', ids = z.groups.map((_, i) => i); z.mats.push(m);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, z.U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP,vWN;${atlas ? 'attribute vec2 uv1;varying vec2 vLm;' : `${ids.slice(0, at).map((i) => `attribute vec4 _l${i};`).join('')}uniform vec3 uC[${n}],uT[${n}];varying vec3 vLt;`}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=objectNormal;${atlas ? 'vLm=uv1;' : 'vLt=' + ids.map((i) => { const a = `_l${Math.floor(i / 3)}.${sw[i % 3]}`; return `${a}*${a}*uC[${i}]*uT[${i}]`; }).join('+') + ';'}`);
      const box = `vec3 boxP(vec3 d){vec3 p=clamp(vWP,uB0+.02,uB1-.02);vec3 q=max((uB1-p)/d,(uB0-p)/d);float t=min(min(q.x,q.y),q.z);return normalize(p+d*t-uPr);}`;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP,vWN;uniform vec3 uPr,uB0,uB1;${atlas ? `varying vec2 vLm;uniform vec3 uC[${n}];${ids.map((i) => `uniform sampler2D tL${i};`).join('')}` : 'varying vec3 vLt;'}${d.mirror ? 'uniform sampler2D tRf;uniform mat4 uRfM;uniform float uRf;' : ''}${d.grain ? 'uniform sampler2D tGr;' : ''}\n${box}`)
        .replace('#include <envmap_physical_pars_fragment>', T.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * boxP(reflectVec), roughness );'))
        .replace('#include <lights_fragment_maps>', `
          vec3 lmv=${atlas ? ids.map((i) => `texture2D(tL${i},vLm).rgb*uC[${i}]`).join('+') : 'vLt'};
          const vec3 LU=vec3(.2126,.7152,.0722); float lb=dot(lmv,LU); vec3 eg=getIBLIrradiance(nonPerturbedNormal); float eb=dot(eg,LU)/PI;
          #ifdef USE_NORMALMAP
            lmv*=clamp(dot(getIBLIrradiance(geometryNormal),LU)/max(dot(eg,LU),1e-4),.45,1.9);
          #endif
          irradiance+=lmv*PI;
          float occ=clamp(pow(lb/max(eb,1e-4),.6)*1.15,.08,1.3);occ=mix(occ,clamp(occ*1.5,.35,2.),metalnessFactor);
          vec3 sp=getIBLRadiance(geometryViewDir,geometryNormal,${d.glass ? (d.glass < .3 ? '.12)*1.1' : '.3)*.5') : 'material.roughness)*occ'};
          ${d.mirror ? `if(uRf>0.&&vWN.y>.9&&abs(vWP.y-.2)<.02){vec4 rc=uRfM*vec4(vWP,1.);vec2 ru=rc.xy/rc.w;sp=mix(sp,textureLod(tRf,ru,1.2).rgb,uRf);}` : ''}
          radiance+=sp;`);
      if (d.grain) { s.uniforms.tGr = { value: m.userData.grain }; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', `mapN.xy*=normalScale;mapN.xy+=(texture2D(tGr,vNormalMapUv*${d.grain.toFixed(1)}).xy*2.-1.)*.5;`)); }
      if (d.glass) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);vec3 gs=reflectedLight.indirectSpecular+${d.glass > .2 ? 'reflectedLight.indirectDiffuse*' + (d.glass * 1.1).toFixed(3) : 'vec3(0.)'};gl_FragColor=vec4(gs,clamp(${(d.glass > .2 ? d.glass * .9 : .03).toFixed(3)}+fr*${d.glass > .1 && d.glass < .3 ? '.55' : '.25'},0.,1.));`);
    }; m.customProgramCacheKey = () => [atlas, zi, d.glass, d.mirror, d.grain].join(); return m;
  }
  const glows = []; let filmMat;
  async function material(name, kind, zi) {
    const d = S.mats[name], col = new T.Color('#' + d.c);
    if (d.film) { filmMat = new T.MeshBasicMaterial({ name }); return filmMat; }
    if (d.glow) { const m = new T.MeshBasicMaterial({ name }), g = d.glow[1]; glows.push(() => { const t = tint[g], k = d.glow[0] * lv[g] / Math.max(1, Math.max(...t) * .62); m.color.setRGB(col.r * t[0], col.g * t[1], col.b * t[2]).multiplyScalar(k * (d.map ? .8 : 1)); if (d.map) m.color.setRGB(k, k, k); }); if (d.map) m.map = await mapT(d.map, true); return m; }
    const o = { name, color: col, roughness: d.r, metalness: d.metal || 0 }, j = []; let gr;
    if (d.map) j.push(mapT(d.map, true).then((t) => { o.map = t; })); if (d.n) j.push(mapT(d.n).then((t) => { o.normalMap = t; })); if (d.rm) j.push(mapT(d.rm).then((t) => { o.roughnessMap = t; o.roughness = 1; })); if (d.grain) j.push(mapT(d.gn || 'leather_n').then((t) => { gr = t; })); await Promise.all(j);
    const m = new T.MeshStandardMaterial(o); m.userData.grain = gr; const ns = d.ns ?? (d.n === 'brushed_n' ? .22 : 1); m.normalScale.set(ns, d.uv === 'own' ? ns : -ns); /* hides carry tangents; the rest use the derivative frame, whose v runs down */ m.side = d.double || d.glass ? T.DoubleSide : T.FrontSide;
    if (d.glass) { m.transparent = true; m.depthWrite = false; m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; }
    return patch(m, kind === 'atlas', d, zi);
  }

  /* ---- model ---- */
  const L = new T.GLTFLoader(man); L.setMeshoptDecoder(T.MeshoptDecoder); total += 4; const zip = await fetch(base + 'model.glb.gz?v=' + cfg.v); if (!zip.ok) throw new Error('model ' + zip.status);
  const gl = await L.parseAsync(await new Response(zip.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), base); loaded += 3; step(); const jobs = [], mc = {}, shiny = [];
  gl.scene.updateMatrixWorld(true); gl.scene.traverse((o) => { if (!o.isMesh) return; const kn = (o.userData.name || o.parent.userData.name || o.name).split(':')[0], nm = o.material.name, zi = S.zoneOf[kn] ?? 0, d = S.mats[nm], k = o.geometry.attributes.uv1 ? 'atlas' : 'vertex';
    if (k === 'vertex' && !o.geometry.attributes._l0 && !d.glow) { const n = o.geometry.attributes.position.count; for (let i = 0; i < 2; i++) o.geometry.setAttribute('_l' + i, new T.BufferAttribute(new Uint8Array(n * 4).fill(110), 4, true)); }
    const key = [nm, k, zi].join(); mc[key] ||= material(nm, k, zi); jobs.push(mc[key].then((m) => { o.material = m; })); if (d.mirror) shiny.push(o); if (d.glass) o.renderOrder = 2; o.matrixAutoUpdate = false; });
  await Promise.all([...jobs, ...lmaps]); scene.add(gl.scene); scene.background = new T.Color(0x000000);

  /* ---- fibre-optic stars ---- */
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(S.stars.flatMap((s) => [s[0], S.starz, -s[1]]), 3)); sg.setAttribute('a', new T.Float32BufferAttribute(S.stars.flatMap((s) => [s[2], s[3]]), 2));
  const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, h: { value: 800 }, e: { value: 1 } }, vertexShader: 'attribute vec2 a;uniform float t,h,k;varying float b;varying vec3 c;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float w=.5+.5*sin(t*(.5+a.y*1.7)+a.y*90.);b=a.x*(.55+.45*w*w)*k;float s=.0042*(1.+a.x)*h/-p.z;gl_PointSize=max(1.6,s);b*=min(1.,s/1.6*s/1.6+.25);c=mix(vec3(.72,.84,1.),vec3(1.,.9,.74),step(.72,fract(a.y*7.3)));}', fragmentShader: 'varying float b;varying vec3 c;uniform float e;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*b*e*(smoothstep(1.,.0,d)*1.1+smoothstep(.45,.0,d)*2.),1.);}' }); const stars = new T.Points(sg, sm); stars.frustumCulled = false; scene.add(stars);

  /* ---- the projector's beam: dust between the lens and the screen, integrated along each view ray ---- */
  const LENS = new T.Vector3(3.7, 2.86, -10.62), sw = S.screen, bm = new T.Mesh(new T.BoxGeometry(7.2, 3.4, 11), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.BackSide, blending: T.AdditiveBlending, uniforms: { o: { value: LENS }, c: { value: new T.Vector3() }, t: sm.uniforms.t, q: { value: new T.Vector4(sw.x0, sw.x1, sw.z0, sw.z1) }, sz: { value: -sw.y } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform vec3 o,c;uniform vec4 q;uniform float t,sz;
      float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
      void main(){vec3 d=normalize(w-cameraPosition),a=cameraPosition-o;float t0=0.,t1=1e3,L=sz-o.z;
        vec4 k=(q-vec4(o.xx,o.yy))/L; /* side planes: x-k*z on either side */
        vec4 A=vec4(a.x-k.x*a.z,-(a.x-k.y*a.z),a.y-k.z*a.z,-(a.y-k.w*a.z)),D=vec4(d.x-k.x*d.z,-(d.x-k.y*d.z),d.y-k.z*d.z,-(d.y-k.w*d.z));
        for(int i=0;i<4;i++){float s=-A[i]/D[i];if(D[i]>0.)t0=max(t0,s);else t1=min(t1,s);}
        float z0=(.35-a.z)/d.z,z1=(L-.02-a.z)/d.z;t0=max(t0,min(z0,z1));t1=min(t1,max(z0,z1));if(t1<=t0)discard;
        float e=0.,st=(t1-t0)/6.;for(int i=0;i<6;i++){vec3 p=a+d*(t0+st*(float(i)+.5));float r=p.z/L;e+=(.55+.9*n((p+vec3(t*.05,-t*.03,t*.02))*3.1))*min(1.,.10/(r*r+.03))*(.6+.4*step(.5,n(vec3(p.x/r*2.3,p.y/r*2.9,t*.6))));}
        gl_FragColor=vec4(c*e*st*(1.+1.6*pow(max(dot(d,vec3(0.,0.,1.)),0.),6.)),1.);}` })); bm.position.set(3.7, 1.9, -5.5); bm.frustumCulled = false; bm.renderOrder = 5; scene.add(bm);

  /* ---- what plays on the screen ---- */
  const still = {}, sc2 = document.createElement('canvas'); sc2.width = 12; sc2.height = 5; const c2 = sc2.getContext('2d', { willReadFrequently: true }); let mode = 'off', vid = null, vt = null; const gainOf = { menu: 1.5, chart: 1.25, film: 2.1, off: 0 };
  const average = (src) => { c2.drawImage(src, 0, 0, 12, 5); const p = c2.getImageData(0, 0, 12, 5).data, s = [0, 0, 0]; for (let i = 0; i < p.length; i += 4) for (let j = 0; j < 3; j++) s[j] += (p[i + j] / 255) ** 2.2; return s.map((v) => v / 60); };
  async function show(m) {
    if (m === mode) return; mode = m; document.querySelectorAll('#screens button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m)); if (vid && m !== 'film') vid.pause();
    if (m === 'film') { if (!vid) { vid = document.createElement('video'); Object.assign(vid, { muted: true, loop: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous' }); for (const [f, t] of [['film.mp4', 'video/mp4; codecs="avc1.4d401f"'], ['film.webm', 'video/webm; codecs="vp9"']]) { const s = document.createElement('source'); s.src = base + f + '?v=' + cfg.v; s.type = t; vid.append(s); } vt = new T.VideoTexture(vid); vt.colorSpace = T.SRGBColorSpace; vt.flipY = false; } try { await vid.play(); } catch (e) { addEventListener('pointerup', () => mode === 'film' && vid.play().catch(() => {}), { once: true }); } if (mode === 'film') { filmMat.map = vt; filmMat.needsUpdate = true; } }
    else if (m !== 'off') { const t = still[m] ||= await mapT('th_' + m, true); if (mode !== m) return; filmMat.map = t; filmMat.needsUpdate = true; t.anisotropy = 8; filmTarget = average(t.image); }
    dirty = 4;
  }
  let filmTarget = [0, 0, 0], sampled = 0;

  /* ---- mirror in the black lacquer stage ---- */
  const rf = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), rcam = new T.PerspectiveCamera(), pl = new T.Plane(), clip = new T.Vector4(), qv = new T.Vector4(), fr = new T.Frustum(), pv = new T.Matrix4(), stage = new T.Box3(new T.Vector3(.2, .15, -1.24), new T.Vector3(7.2, .22, -.1)), HY = .2; let reflect = !Q.has('noreflect'); Z[0].U.tRf.value = rf.texture;
  function mirror() {
    const U = Z[0].U; U.uRf.value = 0; if (!reflect || cam.position.x > 7.5 || cam.position.y < HY + .1) return; fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!fr.intersectsBox(stage)) return;
    rcam.position.set(cam.position.x, 2 * HY - cam.position.y, cam.position.z); const f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); f.y *= -1; rcam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); rcam.up.y *= -1; rcam.up.negate(); rcam.lookAt(f.add(rcam.position)); rcam.updateMatrixWorld(); rcam.projectionMatrix.copy(cam.projectionMatrix);
    U.uRfM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse); pl.setComponents(0, 1, 0, -HY - .002).applyMatrix4(rcam.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const p = rcam.projectionMatrix.elements; qv.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); clip.multiplyScalar(2 / clip.dot(qv)); p[2] = clip.x; p[6] = clip.y; p[10] = clip.z + 1; p[14] = clip.w;
    shiny.forEach((o) => { o.visible = false; }); stars.visible = bm.visible = false; const t = R.toneMapping; R.toneMapping = T.NoToneMapping; R.setRenderTarget(rf); R.clear(); R.render(scene, rcam); R.setRenderTarget(null); R.toneMapping = t; shiny.forEach((o) => { o.visible = true; }); stars.visible = true; bm.visible = mode !== 'off' && lv.screen > .02; U.uRf.value = .9;
  }

  /* ---- post ---- */
  const comp = new T.EffectComposer(R, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })), bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), cfg.bloom, .6, 1.2); comp.addPass(new T.RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new T.OutputPass());
  let dpr = Math.min(devicePixelRatio || 1, touch ? 2 : 1.75); if (Q.has('dpr')) dpr = +Q.get('dpr');
  function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(dpr); R.setSize(w, h, false); comp.setPixelRatio(dpr); comp.setSize(w, h); bloom.setSize(w * dpr / 2, h * dpr / 2); const k = Math.min(1, 900 / Math.max(w, h)); rf.setSize(Math.round(w * k * .8), Math.round(h * k * .8)); cam.aspect = w / h; cam.fov = w > h ? 60 : Math.min(80, 2 * Math.atan(Math.tan(.5) * 1.4) * 57.3); cam.updateProjectionMatrix(); sm.uniforms.h.value = h * dpr / (2 * Math.tan(cam.fov / 114.6)); dirty = 3; } addEventListener('resize', size); size();

  /* ---- camera ---- */
  let yaw = 0, pitch = 0, ty = 0, tp = 0, goal = null, fly = null; const eye = 1.6, pos = new T.Vector3(), keys = new Set(), stick = { x: 0, y: 0 }, vel = new T.Vector2();
  const ground = (x, z) => { let y = 0; for (const l of S.levels) if (x >= l[0] && x <= l[2] && z >= l[1] && z <= l[3]) y = l[4]; return y; };
  const hit = (x, z) => S.solid.some((s) => x > s[0] - .2 && x < s[2] + .2 && z > s[1] - .2 && z < s[3] + .2), look = (a, b) => { const d = V3(b).sub(V3(a)); return [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
  const wrap = (y, r) => { while (y - r > Math.PI) y -= 2 * Math.PI; while (y - r < -Math.PI) y += 2 * Math.PI; return y; };
  function goView(i, now, time) { const v = S.views[i], [y, p] = look(v.at, v.aim); goal = null; if (now) { pos.copy(V3(v.at)); yaw = ty = y; pitch = tp = p; } else { const a = pos.clone(), b = V3(v.at); fly = { t: 0, a, b, y0: yaw, y1: wrap(y, yaw), p0: pitch, p1: p, T: time || 1.1 + a.distanceTo(b) * .22 }; if ((a.x > 7.5) !== (b.x > 7.5)) fly.mid = new T.Vector3(7.45, 2.28, -9.5); } document.querySelectorAll('#views button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); dirty = 3; }
  let drag = null; const quiet = () => { $('#hint').classList.add('off'); stopTour(); };
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, m: 0, t: performance.now(), id: e.pointerId }; canvas.setPointerCapture(e.pointerId); quiet(); });
  canvas.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); if (fly) { fly = null; ty = yaw; tp = pitch; } const k = cam.fov / 57.3 / innerHeight * 1.15; ty += dx * k; tp = Math.max(-1.3, Math.min(1.3, tp + dy * k)); dirty = 3; });
  canvas.addEventListener('pointerup', (e) => { if (drag && drag.m < 8 && performance.now() - drag.t < 350) { const d = new T.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); if (d.y < -.08) { const f = ground(pos.x, pos.z), t = (cam.position.y - f) / -d.y; goal = t > 12 ? null : new T.Vector2(cam.position.x + d.x * t, cam.position.z + d.z * t); } } drag = null; }); canvas.addEventListener('pointercancel', () => { drag = null; });
  addEventListener('pointerdown', () => $('#hint').classList.add('off'));
  addEventListener('keydown', (e) => { if (e.target.matches('input')) return; keys.add(e.code); if (/Arrow/.test(e.code)) e.preventDefault(); quiet(); dirty = 3; }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const st = $('#stick'); let sid = null; const smv = (e) => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 38, y = (e.clientY - r.top - r.height / 2) / 38, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; st.firstElementChild.style.transform = `translate(${stick.x * 30}px,${stick.y * 30}px)`; };
  st.addEventListener('pointerdown', (e) => { sid = e.pointerId; st.setPointerCapture(sid); smv(e); dirty = 3; quiet(); }); st.addEventListener('pointermove', (e) => { if (e.pointerId === sid) smv(e); }); for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, () => { sid = null; stick.x = stick.y = 0; st.firstElementChild.style.transform = ''; });
  function move(dt) {
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.T); const k = fly.t * fly.t * fly.t * (fly.t * (6 * fly.t - 15) + 10); if (fly.mid) { const a = fly.a.clone().lerp(fly.mid, k), b = fly.mid.clone().lerp(fly.b, k); const u = 2 * k * (1 - k) * 2; pos.lerpVectors(a, b, k); pos.lerp(fly.mid, Math.max(0, u - .5) * 1.2); } else pos.lerpVectors(fly.a, fly.b, k); yaw = ty = fly.y0 + (fly.y1 - fly.y0) * k; pitch = tp = fly.p0 + (fly.p1 - fly.p0) * k; if (fly.t >= 1) fly = null; return true; }
    const q = Math.min(1, dt * 16), a = Math.abs(ty - yaw) + Math.abs(tp - pitch); yaw += (ty - yaw) * q; pitch += (tp - pitch) * q; const x = stick.x + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), y = stick.y + (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0), sp = keys.has('ShiftLeft') ? 3 : 1.5; let wx = 0, wz = 0;
    if (x || y) { goal = null; const l = Math.max(1, Math.hypot(x, y)), s = Math.sin(yaw), c = Math.cos(yaw); wx = (x * c + y * s) / l * sp; wz = (-x * s + y * c) / l * sp; } else if (goal) { const dx = goal.x - pos.x, dz = goal.y - pos.z, l = Math.hypot(dx, dz); if (l < .05) goal = null; else { const s = Math.min(2.2, l * 3); wx = dx / l * s; wz = dz / l * s; } }
    vel.x += (wx - vel.x) * Math.min(1, dt * 9); vel.y += (wz - vel.y) * Math.min(1, dt * 9); const mv = Math.hypot(vel.x, vel.y) > .004, h = ground(pos.x, pos.z) + eye; let lift = false;
    if (mv) { const nx = pos.x + vel.x * dt, nz = pos.z + vel.y * dt, inside = hit(pos.x, pos.z), ox = pos.x, oz = pos.z; if (inside || !hit(nx, pos.z)) pos.x = nx; if (inside || !hit(pos.x, nz)) pos.z = nz; walking = true; if (goal && Math.hypot(pos.x - ox, pos.z - oz) < .2 * dt) goal = null; }
    if (walking && Math.abs(h - pos.y) > .002) { pos.y += (h - pos.y) * Math.min(1, dt * 6.5); lift = true; } return mv || lift || a > 1e-4;
  } let walking = false;

  /* ---- lighting control ---- */
  const expo = () => cfg.exposure / Math.pow(cfg.dark + G.reduce((s, g) => s + cfg.w[g] * lv[g] * (g === 'screen' ? Math.min(1, (filmAvg[0] * .2126 + filmAvg[1] * .7152 + filmAvg[2] * .0722) * 3) : 1), 0), .5); let speed = 1.6, ex = 0;
  function relight(dt) {
    let c = false; const q = Math.min(1, dt * speed); for (const g of G) { const d = want[g] - lv[g]; if (Math.abs(d) > .0015) { lv[g] += d * q; c = true; } else lv[g] = want[g]; for (let i = 0; i < 3; i++) { const e = twant[g][i] - tint[g][i]; if (Math.abs(e) > .004) { tint[g][i] += e * q; c = true; } } }
    if (Math.abs(starWant - starLv) > .003) { starLv += (starWant - starLv) * q; c = true; } if (mode === 'film' && vid && !vid.paused && vid.readyState > 1) { const n = performance.now(); if (n - sampled > 70) { sampled = n; filmTarget = average(vid); } c = true; }
    const k = Math.min(1, dt * 14), ft = mode === 'off' ? [0, 0, 0] : filmTarget.map((v) => v * gainOf[mode]); for (let i = 0; i < 3; i++) if (Math.abs(ft[i] - filmAvg[i]) > .0008) { filmAvg[i] += (ft[i] - filmAvg[i]) * k; c = true; } const e = expo() * (pos.x > 7.55 ? cfg.rackExp : 1); if (Math.abs(e - ex) > .002 * e) { ex += (e - ex) * (ex ? Math.min(1, dt * 2.4) : 1); c = true; }
    if (!c && !late) return false; push(); glows.forEach((f) => f()); R.toneMappingExposure = ex; filmMat.color.setScalar(mode === 'off' ? .0006 : lv.screen * gainOf[mode] / Math.max(ex, .35)); sm.uniforms.k.value = starLv; sm.uniforms.e.value = .9 / Math.max(.5, ex) * 1.6; bm.visible = mode !== 'off' && lv.screen > .02 && pos.x < 7.5; bm.material.uniforms.c.value.set(...filmAvg).multiplyScalar(lv.screen * cfg.beam / Math.max(ex, .35)); late = probes(performance.now()); return true;
  } let late = true;
  const names = { house: 'Downlights', cove: 'Cove and wall slots', sconce: 'Sconces and bar', floor: 'Floor and steps', screen: 'Screen', rack: 'Rack room', stars: 'Stars' }, pal = [['Candle', K(2100)], ['Warm', K(2700)], ['White', K(4200)], ['Ice', HEX('#7fc4ff')], ['Blue', HEX('#2f5bff')], ['Violet', HEX('#8a3dff')], ['Magenta', HEX('#ff3d9a')], ['Red', HEX('#ff2a1c')], ['Amber', HEX('#ff9a2e')], ['Teal', HEX('#19d3b0')]];
  const rows = {}; for (const g of Object.keys(names)) { const l = document.createElement('label'); l.innerHTML = `<span>${names[g]}</span><input type="range" min="0" max="1.5" step=".01">`; rows[g] = l.lastElementChild; rows[g].addEventListener('input', (e) => { if (g === 'stars') starWant = +e.target.value; else want[g] = +e.target.value; mark(-1); speed = 9; dirty = 3; stopTour(); }); $('#sliders').append(l);
    if (g === 'cove' || g === 'floor') { const r = document.createElement('div'); r.className = 'sw'; pal.forEach(([n, c]) => { const b = document.createElement('button'); b.title = n; b.setAttribute('aria-label', names[g] + ': ' + n); const m = Math.max(...c); b.style.background = `rgb(${c.map((v) => Math.round(255 * (v / m) ** .4545)).join()})`; b.onclick = () => { twant[g] = [...c]; speed = 5; mark(-1); dirty = 3; stopTour(); }; r.append(b); }); $('#sliders').append(r); } }
  const sb = []; const mark = (i) => { sb.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); };
  const T0 = { house: K(3000), cove: K(2700), sconce: K(2500), floor: K(2500), screen: [1, 1, 1], rack: K(4600), glow: HEX('#58a8ff') }, tone = (t) => typeof t === 'string' ? HEX(t) : K(t);
  function setScene(i, sp) { const s = cfg.scenes[i]; for (const g of G) { want[g] = s[g] ?? 0; twant[g] = s.tint && s.tint[g] ? tone(s.tint[g]) : [...T0[g]]; if (rows[g]) rows[g].value = want[g]; } starWant = s.stars ?? 1; rows.stars.value = starWant; speed = sp || 1.5; show(s.show); mark(i); dirty = 3; }
  cfg.scenes.forEach((s, i) => { const b = document.createElement('button'); b.textContent = s.name; b.onclick = () => { stopTour(); setScene(i); }; sb.push(b); $('#scenes').append(b); });
  for (const [m, n] of [['menu', 'Film library'], ['film', 'Film'], ['chart', 'Test chart'], ['off', 'Off']]) { const b = document.createElement('button'); b.textContent = n; b.dataset.m = m; b.onclick = () => { show(m); if (m !== 'off' && want.screen < .3) { want.screen = 1; rows.screen.value = 1; } stopTour(); }; $('#screens').append(b); }
  S.views.forEach((v, i) => { const b = document.createElement('button'); b.textContent = v.name; b.onclick = () => { stopTour(); walking = false; goView(i); }; $('#views').append(b); });
  const pan = (o) => { const q = $('#panel').classList.toggle('open', o); $('#lights').setAttribute('aria-expanded', q); }; $('#lights').onclick = () => pan();
  /* the show: lights and camera run through the scenes on their own */
  let tour = null; function stopTour() { if (!tour) return; clearTimeout(tour.id); tour = null; $('#tour').textContent = 'Play light show'; $('#tour').setAttribute('aria-pressed', false); }
  $('#tour').onclick = () => { if (tour) return stopTour(); pan(false); $('#hint').classList.add('off'); tour = { i: 0 }; $('#tour').textContent = 'Stop light show'; $('#tour').setAttribute('aria-pressed', true); const next = () => { if (!tour) return; const s = cfg.tour[tour.i++ % cfg.tour.length]; if (s[0] >= 0) setScene(s[0], 1.1); walking = false; goView(s[1], false, calm ? .01 : s[2]); tour.id = setTimeout(next, (s[2] + s[3]) * 1000); }; next(); };

  /* ---- loop ---- */
  let last = performance.now(), slow = 0, n = 0, drawn = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; const a = move(dt), b = relight(dt); if (a || b) dirty = 2; const tw = !calm && starLv > .02 && now - drawn > 66 && cam.position.x < 7.5; if (dirty <= 0 && !tw) { slow = 0; return; } dirty--; drawn = now; sm.uniforms.t.value = now / 1000;
    cam.position.copy(pos); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); R.info.reset(); mirror(); comp.render(); n++;
    if (n > 20 && !Q.has('dpr') && (a || mode === 'film')) { if (raw > 30 && raw < 400) slow++; else slow = Math.max(0, slow - 1); if (slow > 30) { slow = 0; if (dpr > 1) { dpr = Math.max(1, dpr - .35); size(); } else if (reflect) { reflect = false; dirty = 3; } } }
  }
  const s0 = +(Q.get('scene') || 0); setScene(s0); for (const g of G) { lv[g] = want[g] + .002; tint[g] = [...twant[g]]; } starLv = starWant; probes(1e6, true); probeAt = 0; goView(+(Q.get('view') || 0), true); document.body.classList.add('ready'); requestAnimationFrame(frame);
  window.__v = { info: () => ({ ...R.info.render, tex: R.info.memory.textures, dpr }), goView, setScene, cam, pos, lv, want, show, cfg, n: () => n, walk: (x, z) => { goal = new T.Vector2(x, z); walking = true; }, jump: (a, b) => { S.views[0] = { at: a, aim: b }; goView(0, true); } };
}
