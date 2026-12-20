/*
 * fire.js — a wood fire for the patio fire pit: charred logs on a glowing ember bed, billboard
 * flame particles (additive, HDR so they read in daylight and bloom at night), rising sparks,
 * a thin smoke plume, and a flickering warm point light. Everything animates on the GPU from
 * one time uniform. Coordinates are plan feet; the parent group carries the feet -> metres scale.
 */
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const quad = () => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};

function particles(name, n, seed, uniforms, vertexBody, fragmentBody, blending) {
  const g = quad();
  const R = rng(seed);
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) a[i] = R();
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    name,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime, uScale;
      varying vec2 vUv;
      varying float vLife;
      varying vec4 vSeed;
      void main() {
        vUv = uv;
        vSeed = aSeed;
        vec3 p; float size; float life;
        ${vertexBody}
        vLife = life;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        mv.xy += vec2(position.x, position.y - 0.35) * size * uScale;   // camera-facing, rooted low
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime, uGain;
      uniform vec3 uSmoke;
      varying vec2 vUv;
      varying float vLife;
      varying vec4 vSeed;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        ${fragmentBody}
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.userData.noAO = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export function createFire(parent, { x, y, z, scale }) {
  const group = new THREE.Group();
  group.name = 'firepit_fire';
  group.position.set(x, y, z);
  parent.add(group);

  const U = { uTime: { value: 0 }, uScale: { value: scale }, uGain: { value: 1 }, uSmoke: { value: new THREE.Color(0.5, 0.5, 0.5) } };

  /* ---- logs: charred, glowing in the cracks --------------------------- */
  const charMap = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 128, 64);
    const R = rng(5);
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = `rgba(255,${120 + R() * 80 | 0},40,${0.25 + R() * 0.6})`;
      ctx.lineWidth = 0.6 + R() * 1.6;
      ctx.beginPath();
      const px = R() * 128, py = R() * 64;
      ctx.moveTo(px, py); ctx.lineTo(px + (R() - 0.5) * 22, py + (R() - 0.5) * 8);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.userData.texName = 'firelog';
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const logMat = new THREE.MeshStandardMaterial({
    name: 'firelog', color: 0x2a211b, roughness: 0.95, emissive: 0xff7a2a, emissiveMap: charMap, emissiveIntensity: 2.5,
  });
  const ends = new THREE.MeshStandardMaterial({ name: 'firelog_end', color: 0x6b5139, roughness: 0.9 });
  const R = rng(9);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + R() * 0.3;
    const L = 2.2 + R() * 0.5;
    // teepee: lower ends out on the ember bed, upper ends leaning together over the middle
    const base = new THREE.Vector3(Math.cos(a) * 1.15, 0.62, Math.sin(a) * 1.15);
    const top = new THREE.Vector3(Math.cos(a + 2.6) * 0.12, 0.62 + L * 0.72, Math.sin(a + 2.6) * 0.12);
    const dir = top.clone().sub(base);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, dir.length(), 10), [logMat, ends, ends]);
    log.name = 'firelog_' + i;
    log.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    log.position.copy(base).add(top).multiplyScalar(0.5);
    log.castShadow = true;
    group.add(log);
  }
  for (let i = 0; i < 2; i++) {          // two split logs lying across the bed
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.9, 10), [logMat, ends, ends]);
    log.name = 'firelog_flat_' + i;
    log.rotation.z = Math.PI / 2;
    log.rotation.y = i ? 0.9 : -0.7;
    log.position.set(0, 0.78 + i * 0.3, 0);
    group.add(log);
  }

  /* ---- ember bed ------------------------------------------------------ */
  const bedMat = new THREE.ShaderMaterial({
    name: 'fire_ember_bed',
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uGain;
      varying vec2 vUv;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        float n = vn(vUv * 14.0 + vec2(0.0, uTime * 0.3)) * 0.6 + vn(vUv * 33.0 - uTime * 0.5) * 0.4;
        float heat = smoothstep(1.0, 0.1, r) * smoothstep(0.35, 0.8, n);
        vec3 col = mix(vec3(0.9, 0.12, 0.01), vec3(1.0, 0.55, 0.12), heat);
        gl_FragColor = vec4(col * heat * 3.2 * uGain, 1.0);
      }`,
  });
  const bedMesh = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), bedMat);
  bedMesh.name = 'fire_ember_bed';
  bedMesh.rotation.x = -Math.PI / 2;
  bedMesh.position.y = 0.53;
  bedMesh.userData.noAO = true;
  group.add(bedMesh);

  /* ---- flames ----------------------------------------------------------- */
  const flames = particles('fire_flames', 70, 21, U, `
      float rate = 0.9 + aSeed.y * 0.7;
      life = fract(uTime * rate + aSeed.x);
      float ang = aSeed.z * 6.2831;
      float rad = (0.15 + 0.7 * aSeed.w) * (1.0 - life * 0.75);
      float hgt = 1.6 + aSeed.w * 1.4 + aSeed.y * 0.8;
      p = vec3(cos(ang) * rad, 0.7 + pow(life, 0.85) * hgt, sin(ang) * rad);
      p.x += sin(uTime * 3.1 + aSeed.x * 20.0) * 0.12 * life;
      p.z += cos(uTime * 2.7 + aSeed.y * 20.0) * 0.12 * life;
      size = mix(1.25, 0.35, life) * (0.75 + aSeed.y * 0.5);`, `
      vec2 c = vUv - vec2(0.5, 0.35);
      c.x *= 1.0 + vLife * 0.8;                       // narrower toward the tips
      float n = vn(vUv * vec2(3.0, 2.0) + vec2(vSeed.x * 9.0, -uTime * 2.4)) * 0.55 + 0.45;
      float d = length(c * vec2(2.2, 1.3)) / n;
      float a = smoothstep(1.0, 0.15, d);
      float fade = smoothstep(0.0, 0.08, vLife) * pow(1.0 - vLife, 1.4);
      vec3 hot = vec3(1.0, 0.82, 0.48), mid = vec3(1.0, 0.42, 0.08), cool = vec3(0.7, 0.1, 0.02);
      vec3 col = vLife < 0.35 ? mix(hot, mid, vLife / 0.35) : mix(mid, cool, (vLife - 0.35) / 0.65);
      float k = a * fade * 1.15 * uGain;
      if (k < 0.002) discard;
      gl_FragColor = vec4(col * k, 1.0);`, THREE.AdditiveBlending);
  group.add(flames);

  /* ---- sparks ------------------------------------------------------------ */
  const sparks = particles('fire_sparks', 36, 33, U, `
      float rate = 0.22 + aSeed.y * 0.25;
      life = fract(uTime * rate + aSeed.x);
      float ang = aSeed.z * 6.2831 + life * 3.0;
      float rad = 0.2 + life * (0.6 + aSeed.w * 1.2);
      p = vec3(cos(ang) * rad, 1.0 + life * (4.0 + aSeed.w * 5.0), sin(ang) * rad);
      size = 0.07 + aSeed.w * 0.05;`, `
      float d = length(vUv - vec2(0.5, 0.35)) * 2.0;
      float tw = 0.6 + 0.4 * sin(uTime * 23.0 + vSeed.x * 40.0);
      float k = smoothstep(1.0, 0.0, d) * pow(1.0 - vLife, 2.0) * tw * 6.0 * uGain;
      if (k < 0.002) discard;
      gl_FragColor = vec4(vec3(1.0, 0.5, 0.12) * k, 1.0);`, THREE.AdditiveBlending);
  group.add(sparks);

  /* ---- smoke ------------------------------------------------------------- */
  const smoke = particles('fire_smoke', 22, 45, U, `
      float rate = 0.12 + aSeed.y * 0.06;
      life = fract(uTime * rate + aSeed.x);
      p = vec3((aSeed.z - 0.5) * 0.8, 2.6 + life * 9.0, (aSeed.w - 0.5) * 0.8);
      p.x += life * life * 3.0 + sin(uTime * 0.7 + aSeed.x * 9.0) * 0.6 * life;   // drifts off downwind
      size = mix(1.2, 4.5, life);`, `
      vec2 c = vUv - vec2(0.5, 0.35);
      float n = vn(vUv * 3.0 + vSeed.xy * 10.0 + uTime * 0.15);
      float a = smoothstep(0.5, 0.1, length(c)) * (0.55 + 0.45 * n);
      a *= smoothstep(0.0, 0.2, vLife) * (1.0 - vLife) * 0.16;
      if (a < 0.003) discard;
      gl_FragColor = vec4(uSmoke, a);`, THREE.NormalBlending);
  smoke.renderOrder = 2;
  group.add(smoke);

  /* ---- light ----------------------------------------------------------- */
  const light = new THREE.PointLight(0xff8a3c, 0, 9, 2);
  light.name = 'fire_light';
  light.position.set(0, 2.0, 0);
  group.add(light);

  let lampsOn = 0;
  return {
    group,
    /** t: seconds; dark: 0 by day .. 1 at night; skyLum: scene brightness for the smoke colour */
    update(t, dark = lampsOn, skyLum = 1) {
      lampsOn = dark;
      U.uTime.value = t;
      const flick = 0.82 + 0.1 * Math.sin(t * 9.3) + 0.06 * Math.sin(t * 23.7 + 1.3) + 0.04 * Math.sin(t * 4.1 + 0.4);
      light.intensity = (2 + 10 * dark) * flick;
      logMat.emissiveIntensity = 2.0 * flick;
      U.uGain.value = 1.0 + 0.6 * (1 - dark);         // a touch hotter in daylight so it still reads
      U.uSmoke.value.setScalar(0.04 + 0.55 * skyLum);
    },
  };
}
