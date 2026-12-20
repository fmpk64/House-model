import * as THREE from 'three';
import { normalFor } from './normals.js';
import { namedTex } from './texstore.js';

/*
 * High-detail planting, authored in FEET like the rest of the plan:
 *   - trees: recursively grown, tapered bark limbs down to fine twigs, and
 *     thousands of alpha-cut leaf cards (instanced) filling a lumpy canopy
 *   - shrubs: a dense core plus leaf / needle / flower cards on its surface
 *   - lawn: instanced clumps of curved grass blades over the open lawn
 * Leaves light with "canopy normals" (pointing out from the crown), are darkened
 * toward the crown's centre (self-occlusion) and move in a light breeze.
 * Deciduous plants follow the season of the chosen date.
 */

export const U = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uAutumn: { value: 0 },     // 0 summer green -> 1 full fall colour
  uSpring: { value: 0 },     // fresh light-green flush
  uDormant: { value: 0 },    // lawn dormancy (winter tan)
};

const DS = THREE.DoubleSide;
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash3(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440670441);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const sm = (t) => t * t * (3 - 2 * t);
  const u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

/* ---- card textures (alpha-cut, near-neutral so instances carry the colour) ---- */
function tex(name, w, h, draw, srgb = true) {
  return namedTex('foliage_' + name, w, h, (c) => draw(c.getContext('2d'), w, h), srgb, (t) => {
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
  });
}
function leafShape(ctx, len, wid, tip = 0.5) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(wid, -len * 0.25, wid * 0.9, -len * (0.75 - tip * 0.2), 0, -len);
  ctx.bezierCurveTo(-wid * 0.9, -len * (0.75 - tip * 0.2), -wid, -len * 0.25, 0, 0);
  ctx.closePath();
}
function drawLeaf(ctx, x, y, ang, len, wid, R, light = 0.9) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  leafShape(ctx, len, wid);
  const g = ctx.createLinearGradient(-wid, 0, wid, 0);
  const v = (light * (0.78 + R() * 0.22) * 255) | 0;
  g.addColorStop(0, `rgb(${v * 0.86 | 0},${v | 0},${v * 0.8 | 0})`);
  g.addColorStop(0.5, `rgb(${v * 0.97 | 0},${Math.min(255, v * 1.06) | 0},${v * 0.9 | 0})`);
  g.addColorStop(1, `rgb(${v * 0.78 | 0},${v * 0.9 | 0},${v * 0.74 | 0})`);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,240,0.35)';           // midrib + veins
  ctx.lineWidth = Math.max(1, wid * 0.06);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * 0.96); ctx.stroke();
  ctx.lineWidth = Math.max(0.6, wid * 0.03);
  for (let k = 1; k < 6; k++) {
    const yy = -len * k / 6.5;
    ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(wid * 0.65, yy - len * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(-wid * 0.65, yy - len * 0.1); ctx.stroke();
  }
  ctx.restore();
}
const TEX = {};
function textures() {
  if (TEX.broad) return TEX;
  // broadleaf twig: 9 leaves on a stem
  TEX.broad = tex('broad', 512, 512, (ctx, w, h) => {
    const R = rng(7);
    ctx.strokeStyle = '#6b5a44'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.98); ctx.quadraticCurveTo(w * 0.47, h * 0.55, w * 0.52, h * 0.12); ctx.stroke();
    const spots = [[0.5, 0.16, 0], [0.4, 0.3, -0.9], [0.6, 0.32, 0.9], [0.38, 0.5, -1.2], [0.62, 0.5, 1.1],
      [0.4, 0.7, -1.5], [0.6, 0.68, 1.4], [0.45, 0.86, -2.0], [0.56, 0.86, 2.0]];
    for (const [x, y, a] of spots) drawLeaf(ctx, x * w, y * h + 40, a + (R() - 0.5) * 0.4, 150 + R() * 40, 52 + R() * 14, R);
  });
  // Japanese maple: sprays of small palmate (star) leaves, 5–7 slender lobes, on thin red stems
  TEX.palm = tex('palm', 512, 512, (ctx, w, h) => {
    const R = rng(13);
    const star = (x, y, ang, size) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      const lobes = R() < 0.5 ? 7 : 5;
      const v = (0.8 + R() * 0.2) * 255 | 0;
      ctx.fillStyle = `rgb(${v},${v * 0.93 | 0},${v * 0.9 | 0})`;
      for (let k = 0; k < lobes; k++) {
        const a = (k - (lobes - 1) / 2) * (Math.PI * 1.45 / (lobes - 1));
        const L = size * (1 - Math.abs(a) * 0.32);
        ctx.save();
        ctx.rotate(a);
        leafShape(ctx, L, L * 0.26);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,240,230,0.3)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -L * 0.9); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    };
    ctx.strokeStyle = '#a5847a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.99); ctx.quadraticCurveTo(w * 0.46, h * 0.55, w * 0.5, h * 0.18); ctx.stroke();
    const spots = [[0.5, 0.2, 0], [0.3, 0.32, -0.8], [0.7, 0.34, 0.8], [0.26, 0.56, -1.1], [0.74, 0.56, 1.1],
      [0.36, 0.78, -1.4], [0.64, 0.78, 1.4], [0.5, 0.48, 0.1]];
    for (const [x, y, a] of spots) {
      ctx.strokeStyle = '#a5847a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w * 0.49, y * h + 30); ctx.lineTo(x * w, y * h); ctx.stroke();
      star(x * w, y * h, a + (R() - 0.5) * 0.5, 72 + R() * 22);
    }
  });
  // small oval leaves (boxwood, privet, azalea)
  TEX.small = tex('small', 256, 256, (ctx, w, h) => {
    const R = rng(11);
    for (let i = 0; i < 60; i++) {
      const x = 20 + R() * (w - 40), y = 30 + R() * (h - 40);
      drawLeaf(ctx, x, y, (R() - 0.5) * 6.2, 26 + R() * 10, 12 + R() * 4, R, 0.8);
    }
  });
  // spruce sprig: stem with dense short needles all round
  TEX.needle = tex('needle', 256, 512, (ctx, w, h) => {
    const R = rng(23);
    const stem = (x0, y0, x1, y1, n, L) => {
      ctx.strokeStyle = '#5b4a36'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      for (let i = 0; i < n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        const a = Math.atan2(y1 - y0, x1 - x0) + (R() < 0.5 ? 1 : -1) * (0.5 + R() * 0.7);
        const l = L * (0.6 + R() * 0.5) * (1 - t * 0.4);
        const v = 150 + R() * 90 | 0;
        ctx.strokeStyle = `rgb(${v * 0.85 | 0},${v | 0},${v * 0.88 | 0})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
      }
    };
    stem(w * 0.5, h * 0.98, w * 0.5, h * 0.04, 200, 46);
    for (let k = 0; k < 6; k++) {
      const y = h * (0.25 + k * 0.12), s = k % 2 ? 1 : -1;
      stem(w * 0.5, y, w * 0.5 + s * w * 0.36, y - h * 0.12, 60, 28);
    }
  });
  // arborvitae: flat fans of scale-leaf sprays
  TEX.scale = tex('scale', 256, 512, (ctx, w, h) => {
    const R = rng(31);
    const spray = (x, y, a, L, d) => {
      const x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L;
      const v = 150 + R() * 80 | 0;
      ctx.strokeStyle = `rgb(${v * 0.82 | 0},${v | 0},${v * 0.7 | 0})`;
      ctx.lineWidth = Math.max(2.5, 9 - d * 2.2);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.stroke();
      if (d < 4) for (let i = 1; i <= 3; i++) {
        const t = i / 3.5, px = x + (x1 - x) * t, py = y + (y1 - y) * t;
        spray(px, py, a + (i % 2 ? 0.7 : -0.7) + (R() - 0.5) * 0.3, L * 0.48, d + 1);
      }
    };
    spray(w * 0.5, h * 0.99, -Math.PI / 2, h * 0.62, 0);
    spray(w * 0.5, h * 0.7, -Math.PI / 2 - 0.55, h * 0.4, 1);
    spray(w * 0.5, h * 0.62, -Math.PI / 2 + 0.55, h * 0.4, 1);
  });
  // hydrangea mophead: dome of four-petal florets
  TEX.bloom = tex('bloom', 256, 256, (ctx, w, h) => {
    const R = rng(41);
    for (let i = 0; i < 160; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * w * 0.42;
      const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r;
      const v = 215 + R() * 40 | 0, s = 9 + R() * 5;
      ctx.fillStyle = `rgb(${v},${v},${Math.min(255, v + 4)})`;
      for (let p = 0; p < 4; p++) {
        const pa = p * Math.PI / 2 + R();
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(pa) * s * 0.5, y + Math.sin(pa) * s * 0.5, s * 0.55, s * 0.36, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(200,190,120,0.8)';
      ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  });
  // bedding flowers: leaves with small coloured blossoms (coloured by the instances)
  TEX.flower = tex('flower', 256, 256, (ctx, w, h) => {
    const R = rng(53);
    for (let i = 0; i < 40; i++) {
      const x = 20 + R() * (w - 40), y = 20 + R() * (h - 30);
      const a = R() * 6.28, s = 10 + R() * 6;
      ctx.fillStyle = 'rgb(255,255,255)';
      for (let p = 0; p < 5; p++) {
        const pa = a + p * 1.2566;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(pa) * s * 0.55, y + Math.sin(pa) * s * 0.55, s * 0.55, s * 0.35, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgb(250,225,120)';
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  });
  // bare twigs: fine forking sprays, the brushy outline of a winter crown
  TEX.twig = tex('twig', 256, 512, (ctx, w, h) => {
    const R = rng(71);
    const br = (x, y, a, L, wd, d) => {
      const x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L;
      const v = 95 + R() * 40 | 0;
      ctx.strokeStyle = `rgb(${v},${v * 0.9 | 0},${v * 0.8 | 0})`;
      ctx.lineWidth = wd; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x + x1) / 2 + (R() - 0.5) * L * 0.2, (y + y1) / 2, x1, y1); ctx.stroke();
      if (d < 5) {
        br(x1, y1, a + 0.25 + R() * 0.35, L * (0.62 + R() * 0.15), wd * 0.68, d + 1);
        br(x1, y1, a - 0.25 - R() * 0.35, L * (0.62 + R() * 0.15), wd * 0.68, d + 1);
        if (R() < 0.35) br((x + x1) / 2, (y + y1) / 2, a + (R() < 0.5 ? 0.7 : -0.7), L * 0.5, wd * 0.6, d + 2);
      }
    };
    br(w * 0.5, h, -Math.PI / 2, h * 0.3, 6, 0);
  });
  // bark: vertical furrows; normal map from the same height field
  TEX.bark = tex('bark', 256, 512, (ctx, w, h) => {
    const R = rng(61);
    ctx.fillStyle = '#7d6e61';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = R() * w, wd = 2 + R() * 7;
      ctx.fillStyle = `rgba(${40 + R() * 30 | 0},${32 + R() * 20 | 0},${26 + R() * 14 | 0},${0.35 + R() * 0.45})`;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) ctx.lineTo(x + Math.sin(y * 0.03 + i) * 6, y);
      ctx.lineTo(x + wd, h);
      for (let y = h; y >= 0; y -= 32) ctx.lineTo(x + wd + Math.sin(y * 0.03 + i) * 6, y);
      ctx.fill();
    }
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = R() < 0.5 ? 'rgba(160,150,135,0.25)' : 'rgba(30,24,18,0.25)';
      ctx.fillRect(R() * w, R() * h, 2, 3);
    }
  });
  TEX.bark.wrapS = TEX.bark.wrapT = THREE.RepeatWrapping;
  TEX.barkN = normalFor(TEX.bark, 3.5);
  return TEX;
}

/* ---- foliage material: canopy normals, self-occlusion, breeze, seasons ---- */
// per-instance attributes: aCenter (crown centre, mesh space), aInfo (random, occlusion, deciduous)
function foliageMaterial(name, map, { alphaTest = 0.42, roughness = 0.72, sphere = 0.7, flutter = 1, kind = 'leaf' } = {}) {
  const m = new THREE.MeshStandardMaterial({
    name, map, alphaTest, side: DS, roughness, metalness: 0, color: 0xffffff,
  });
  m.alphaToCoverage = true;
  m.userData.alphaCut = alphaTest;
  m.envMapIntensity = 0.7;                 // leaves are matte; keep the bright sky from silvering them
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aCenter;
        attribute vec3 aInfo;
        uniform float uTime, uWind, uAutumn, uSpring;
        varying vec3 vInfo;
        varying float vBack;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 fIp = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float fPh = uTime * 1.7 + dot(fIp, vec3(0.37, 0.21, 0.29)) + aInfo.x * 6.2831;
        float fTip = uv.y;
        transformed.z += (sin(fPh) * 0.07 + sin(fPh * 2.9) * 0.025) * uWind * ${flutter.toFixed(2)} * fTip;
        transformed.x += sin(fPh * 1.3 + 1.7) * 0.035 * uWind * ${flutter.toFixed(2)} * fTip;
        vInfo = aInfo;`)
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
        {
          vec3 sph = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz - aCenter;
          sph = dot(sph, sph) > 1e-6 ? normalize(sph) : vec3(0.0, 1.0, 0.0);
          vec3 card = normalize(mat3(instanceMatrix) * objectNormal);
          card *= (dot(card, sph) < 0.0 ? -1.0 : 1.0);
          transformedNormal = normalMatrix * normalize(mix(card, sph, ${sphere.toFixed(2)}));
        }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uAutumn, uSpring;
        varying vec3 vInfo;
        vec3 fallColour(float r) {
          vec3 a = vec3(0.80, 0.55, 0.10), b = vec3(0.78, 0.25, 0.07), c = vec3(0.62, 0.62, 0.12), d = vec3(0.45, 0.28, 0.12);
          return r < 0.3 ? mix(a, c, r / 0.3) : r < 0.65 ? mix(a, b, (r - 0.3) / 0.35) : mix(b, d, (r - 0.65) / 0.35);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float dec = vInfo.z;          // 1 = deciduous
          vec3 fall = fallColour(fract(vInfo.x * 7.13)) * vInfo.y;
          float turn = clamp(uAutumn * 1.25 - fract(vInfo.x * 3.7) * 0.25, 0.0, 1.0) * dec;
          diffuseColor.rgb = mix(diffuseColor.rgb, fall, turn);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.3, 0.78), uSpring * dec);
        }`)
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
        {
          // keep leaf coverage at a distance (alpha mips average away) and crisp edges up close
          vec2 tsz = vec2(textureSize(map, 0));
          vec2 dx = dFdx(vMapUv * tsz), dy = dFdy(vMapUv * tsz);
          float lod = 0.5 * log2(max(dot(dx, dx), dot(dy, dy)));
          diffuseColor.a *= 1.0 + max(0.0, lod) * 0.3;
          diffuseColor.a = clamp((diffuseColor.a - ${alphaTest.toFixed(2)}) / max(fwidth(diffuseColor.a), 0.0001) + 0.5, 0.0, 1.0);
        }`)
      .replace('#include <normal_fragment_begin>', `
        float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
        vec3 normal = normalize(vNormal);
        vec3 nonPerturbedNormal = normal;`);
  };
  m.customProgramCacheKey = () => 'foliage_' + sphere + '_' + flutter + kind;
  return m;
}

/* ---- instanced cards ---------------------------------------------------- */
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const _v = new THREE.Vector3(), _s = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);
const _col = new THREE.Color();
function cardGeometry(pivotBottom) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 2);
  if (pivotBottom) g.translate(0, 0.5, 0);
  return g;
}
/** cards: [{ p: Vector3, n: Vector3 (facing), s, ao, col: Color }] */
function cardMesh(name, mat, cards, center, deciduous, R, pivotBottom = false) {
  // shuffle, so lowering .count thins evenly (leaf drop / leaf out)
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  const geo = cardGeometry(pivotBottom);
  const n = cards.length;
  const aC = new Float32Array(n * 3), aI = new Float32Array(n * 3);
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = name;
  cards.forEach((c, i) => {
    if (c.up) {                       // card's +Y along c.up, facing c.n
      const yv = c.up.clone().normalize();
      const zv = c.n.clone().addScaledVector(yv, -c.n.dot(yv)).normalize();
      const xv = new THREE.Vector3().crossVectors(yv, zv);
      _m.makeBasis(xv, yv, zv);
      _q.setFromRotationMatrix(_m);
    } else {
      _q.setFromUnitVectors(_z, c.n);
      _q2.setFromAxisAngle(c.n, R() * Math.PI * 2);
      _q.premultiply(_q2);
    }
    _s.set(c.s * (c.ax || 1), c.s, c.s);
    _m.compose(c.p, _q, _s);
    mesh.setMatrixAt(i, _m);
    mesh.setColorAt(i, _col.copy(c.col).multiplyScalar(c.ao));
    const cc = c.center || center;
    aC[i * 3] = cc.x; aC[i * 3 + 1] = cc.y; aC[i * 3 + 2] = cc.z;
    aI[i * 3] = R(); aI[i * 3 + 1] = c.ao; aI[i * 3 + 2] = deciduous ? 1 : 0;
  });
  geo.setAttribute('aCenter', new THREE.InstancedBufferAttribute(aC, 3));
  geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(aI, 3));
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.userData.fixed = true;
  mesh.userData.foliage = true;
  mesh.userData.noAO = true;
  mesh.userData.full = n;
  return mesh;
}

/* ---- tapered tubes (bark) --------------------------------------------- */
class Tubes {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.idx = []; }
  add(p0, p1, r0, r1, sides, v0 = 0) {
    const axis = _v.subVectors(p1, p0);
    const len = axis.length();
    if (len < 1e-4) return v0;
    axis.divideScalar(len);
    const a = (Math.abs(axis.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).cross(axis).normalize();
    const b = new THREE.Vector3().crossVectors(axis, a);
    const base = this.pos.length / 3;
    const uScale = Math.max(1, Math.round((Math.PI * 2 * r0) / 0.8));
    for (let k = 0; k < 2; k++) {
      const p = k ? p1 : p0, r = k ? r1 : r0;
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        const nx = a.x * c + b.x * s, ny = a.y * c + b.y * s, nz = a.z * c + b.z * s;
        this.pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
        this.nrm.push(nx, ny, nz);
        this.uv.push((i / sides) * uScale, v0 + (k ? len / 2.2 : 0));
      }
    }
    for (let i = 0; i < sides; i++) {
      const a0 = base + i, a1 = a0 + 1, b0 = a0 + sides + 1, b1 = b0 + 1;
      this.idx.push(a0, a1, b0, a1, b1, b0);
    }
    return v0 + len / 2.2;
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.userData.fixed = true;
    return m;
  }
}

/* ======================================================================
 * The planting kit
 * ==================================================================== */
export function createFoliage({ grade }) {
  const T = textures();
  const barkMat = new THREE.MeshStandardMaterial({ name: 'bark', map: T.bark, normalMap: T.barkN, roughness: 0.92, color: 0xffffff });
  const MAT = {
    broad: foliageMaterial('leaves', T.broad, { sphere: 0.72, alphaTest: 0.3 }),
    palm: foliageMaterial('mapleleaves', T.palm, { sphere: 0.6, alphaTest: 0.3, flutter: 0.8, roughness: 0.68, kind: 'maple' }),
    small: foliageMaterial('smallleaves', T.small, { sphere: 0.8, flutter: 0.35 }),
    needle: foliageMaterial('needles', T.needle, { sphere: 0.6, flutter: 0.4, alphaTest: 0.25 }),
    scale: foliageMaterial('arborvitae', T.scale, { sphere: 0.8, flutter: 0.3, alphaTest: 0.4 }),
    bloom: foliageMaterial('hydrangea', T.bloom, { sphere: 0.6, flutter: 0.5, roughness: 0.8 }),
    flower: foliageMaterial('flowers', T.flower, { sphere: 0.5, flutter: 0.6, roughness: 0.8 }),
    twig: foliageMaterial('twigs', T.twig, { sphere: 0.25, flutter: 0.12, roughness: 0.9, alphaTest: 0.3 }),
  };
  const coreMat = (hex) => new THREE.MeshStandardMaterial({ name: 'foliagecore', color: hex, roughness: 0.95 });
  const seasonal = [];   // { mesh, kind }

  const leafTints = [0x5f8c3a, 0x6a9640, 0x557f34, 0x739b45, 0x4d7a2f];

  /* ---- trees -------------------------------------------------------- */
  function tree(name, x, z, h, r, seed, kind = 'broad', opts = {}) {
    const R = rng(seed * 7 + 3);
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, grade(x, z), z);
    const tubes = new Tubes();
    const cards = [];
    const density = opts.density ?? 1;

    if (kind === 'conifer') {
      // spruce: straight leader, whorls of drooping branches tapering to the top
      const baseR = Math.max(0.35, r * 0.07);
      const clear = h * 0.06;
      tubes.add(new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0, h, 0), baseR, 0.04, 10);
      const center = new THREE.Vector3(0, 0, 0);
      for (let y = clear; y < h - 0.6; y += 0.9 + R() * 0.3) {
        const t = (y - clear) / (h - clear);
        const L = r * Math.pow(1 - t, 0.95) * (0.85 + R() * 0.3) + 0.6;
        const nb = 5 + Math.floor(R() * 3);
        const ph = R() * Math.PI * 2;
        for (let b = 0; b < nb; b++) {
          const a = ph + (b / nb) * Math.PI * 2 + (R() - 0.5) * 0.4;
          const dir = new THREE.Vector3(Math.cos(a), 0.15 - 0.25 * (1 - t), Math.sin(a)).normalize();
          const p0 = new THREE.Vector3(0, y, 0);
          const mid = p0.clone().addScaledVector(dir, L * 0.55);
          const end = p0.clone().addScaledVector(dir, L);
          end.y += L * 0.12 - L * 0.22 * (1 - t);    // tips droop then lift
          tubes.add(p0, mid, 0.09 * (1 - t * 0.6), 0.05, 4);
          tubes.add(mid, end, 0.05, 0.015, 3);
          const nc = Math.round(L * 10 * density);
          for (let k = 0; k < nc; k++) {
            const s = 0.3 + R() * 0.65;
            const p = p0.clone().lerp(end, s);
            p.x += (R() - 0.5) * 0.7; p.y += (R() - 0.5) * 0.45; p.z += (R() - 0.5) * 0.7;
            const out = new THREE.Vector3(p.x, 0, p.z).normalize();
            const nrm = new THREE.Vector3(out.x * 0.8 + (R() - 0.5) * 1.4, 0.8 + R() * 0.6, out.z * 0.8 + (R() - 0.5) * 1.4).normalize();
            const ao = 0.45 + 0.55 * Math.min(1, s * 1.1) * (0.7 + 0.3 * t);
            cards.push({ p, n: nrm, s: (1.3 + R() * 0.8) / Math.sqrt(Math.min(1, density)), ao, col: _col.setHex(0x3d6b3a).offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.06).clone(),
              center: new THREE.Vector3(0, y - 1.2, 0) });
          }
        }
      }
      const bark = tubes.mesh(name + '_trunk', barkMat);
      g.add(bark);
      const lm = cardMesh(name + '_needles', MAT.needle, cards, center, false, R);
      g.add(lm);
      return g;
    }

    // broadleaf: trunk, scaffold limbs, branches and twigs grown toward a lumpy crown
    const weeping = kind === 'weeping';
    const maple = kind === 'maple';     // Japanese maple: short trunk, low wide layered crown
    const trunkH = h * (weeping ? 0.5 : maple ? 0.2 : 0.36);
    const ry = weeping ? h * 0.42 : maple ? h * 0.36 : (h - trunkH * 0.75) / 2;
    const C = new THREE.Vector3(0, weeping ? h * 0.62 : maple ? h - ry : (trunkH * 0.75 + h) / 2, 0);
    const rx = r;
    const lump = (p) => {
      const d = _v.copy(p).sub(C);
      return 1 + (vnoise(d.x / rx * 2.2 + seed, d.y / ry * 2.2, d.z / rx * 2.2 - seed) - 0.5) * 0.45;
    };
    const inside = (p, k = 1) => {
      const dx = (p.x - C.x) / rx, dy = (p.y - C.y) / ry, dz = (p.z - C.z) / rx;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) / lump(p) < k;
    };
    const ends = [];
    const r0 = Math.max(0.18, r * 0.055);
    const lean = new THREE.Vector3((R() - 0.5) * 0.06, 1, (R() - 0.5) * 0.06).normalize();
    let p = new THREE.Vector3(0, -0.4, 0), v = 0;
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const q = p.clone().addScaledVector(lean, (trunkH + 0.4) / steps);
      q.x += (R() - 0.5) * 0.25; q.z += (R() - 0.5) * 0.25;
      v = tubes.add(p, q, r0 * (1 - i * 0.12) * (i === 0 ? 1.25 : 1), r0 * (1 - (i + 1) * 0.12), 12, v);
      p = q;
    }
    const maxDepth = weeping ? 5 : 5;
    const grow = (from, dir, len, rad, depth) => {
      // two sub-segments with a little wander and light-seeking
      let a = from.clone(), d = dir.clone();
      let vv = 0;
      for (let sgm = 0; sgm < 2; sgm++) {
        d.x += (R() - 0.5) * 0.2; d.z += (R() - 0.5) * 0.2;
        d.y += weeping ? (depth >= 2 ? -0.35 - depth * 0.08 : 0.15) : 0.08;
        d.normalize();
        const b = a.clone().addScaledVector(d, len / 2);
        if (!inside(b, 1.02) && depth > 1) {      // reached the crown's edge: stop here
          ends.push({ p: a, d });
          return;
        }
        const rr = rad * (sgm ? 0.72 : 0.86);
        vv = tubes.add(a, b, sgm ? rad * 0.86 : rad, rr, depth < 2 ? 8 : depth < 4 ? 5 : 3, vv);
        a = b;
      }
      if (depth >= maxDepth || rad < 0.02) { ends.push({ p: a, d }); return; }
      const kids = depth === 0 ? 3 : 2 + (R() < 0.45 ? 1 : 0);
      for (let k = 0; k < kids; k++) {
        // fork: rotate away from the parent about an axis spread evenly round it
        const perp = new THREE.Vector3(1, 0, 0).cross(d);
        if (perp.lengthSq() < 1e-4) perp.set(0, 0, 1);
        perp.normalize().applyAxisAngle(d, (k / kids) * Math.PI * 2 + R() * 1.2);
        const ang = (depth === 0 ? 0.55 : 0.5) + R() * 0.35;
        const nd = d.clone().applyAxisAngle(perp, ang);
        // and lean outward from the trunk so the crown fills its width
        const outw = new THREE.Vector3(a.x - C.x, 0, a.z - C.z);
        if (outw.lengthSq() > 1e-4) nd.addScaledVector(outw.normalize(), 0.25);
        nd.normalize();
        const thick = k === 0 ? 0.72 : 0.58;           // one stronger continuing branch
        grow(a, nd, len * (0.7 + R() * 0.12), rad * thick, depth + 1);
      }
    };
    const limbs = weeping ? 5 : maple ? 6 : 4 + Math.floor(R() * 3);
    for (let i = 0; i < limbs; i++) {
      const a = (i / limbs) * Math.PI * 2 + R() * 0.6;
      const up = weeping ? 0.35 : maple ? 0.55 + R() * 0.35 : 0.9 + R() * 0.5;
      const d = new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize();
      const start = p.clone().addScaledVector(lean, -R() * trunkH * 0.18);
      grow(start, d, (weeping ? r * 0.6 : Math.max(ry, rx) * 0.5), r0 * 0.62, 0);
    }
    if (!weeping) grow(p, new THREE.Vector3(0, 1, 0), ry * 0.55, r0 * 0.55, 1);   // central leader

    // leaves: clustered round the twig ends, inside the lumpy crown, denser in the outer shell
    const shell = 4 * Math.PI * Math.pow((rx * rx * rx * ry) ** (1 / 4) , 2);
    const total = Math.min(40000, Math.round(shell * (weeping ? 6 : maple ? 9 : 5.2) * density));
    const clusterR = Math.max(1.4, r * 0.2);
    let tries = 0;
    const tint = leafTints[seed % leafTints.length];
    while (cards.length < total && tries < total * 8) {
      tries++;
      const e = ends[Math.floor(R() * ends.length)];
      const q = new THREE.Vector3((R() - 0.5) * 2, (R() - 0.5) * 2, (R() - 0.5) * 2);
      if (q.lengthSq() > 1) continue;
      const pp = e.p.clone().addScaledVector(q, clusterR);
      if (weeping) pp.y -= R() * 1.2;
      if (!inside(pp, 1.0)) continue;
      const dx = (pp.x - C.x) / rx, dy = (pp.y - C.y) / ry, dz = (pp.z - C.z) / rx;
      const rad = Math.sqrt(dx * dx + dy * dy + dz * dz) / lump(pp);
      if (rad < 0.45 && R() < 0.5) continue;                 // sparser interior
      const out = new THREE.Vector3(dx, dy, dz).normalize();
      const nrm = out.clone().multiplyScalar(0.6).add(new THREE.Vector3((R() - 0.5), (R() - 0.5) + 0.35, (R() - 0.5))).normalize();
      const hf = (pp.y - (C.y - ry)) / (2 * ry);
      const ao = Math.min(1, 0.28 + 0.72 * Math.pow(Math.min(1, rad), 1.6) * (0.65 + 0.35 * hf));
      // maple: deep burgundy-red, brighter crimson on the sunny outer shell
      const col = maple
        ? _col.setHex(rad > 0.8 && hf > 0.4 ? 0xa8242a : 0x7e1a22).offsetHSL((R() - 0.5) * 0.025, (R() - 0.5) * 0.1, (R() - 0.5) * 0.06).clone()
        : _col.setHex(tint).offsetHSL((R() - 0.5) * 0.04, (R() - 0.5) * 0.1, (R() - 0.5) * 0.08).clone();
      cards.push({ p: pp, n: nrm, s: (weeping ? 0.85 : maple ? 0.9 : 1.2) * (0.75 + R() * 0.5) / Math.sqrt(Math.min(1, density)), ao, col });
    }
    const bark = tubes.mesh(name + '_wood', barkMat);
    g.add(bark);
    // fine twigs at every branch end (what you see of the crown in winter)
    const twigs = [];
    for (const e of ends) {
      const nt = 3 + Math.floor(R() * 3);
      for (let k = 0; k < nt; k++) {
        const up = e.d.clone().add(new THREE.Vector3((R() - 0.5) * 1.2, (R() - 0.5) * 0.8 + (weeping ? -0.6 : 0.2), (R() - 0.5) * 1.2)).normalize();
        const nrm = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).cross(up).normalize();
        const dx = (e.p.x - C.x) / rx, dy = (e.p.y - C.y) / ry, dz = (e.p.z - C.z) / rx;
        const rr = Math.min(1, Math.sqrt(dx * dx + dy * dy + dz * dz));
        twigs.push({ p: e.p.clone(), n: nrm, up, s: Math.max(1.6, r * 0.2) * (0.7 + R() * 0.6), ax: 0.6,
          ao: 0.55 + 0.45 * rr, col: _col.setHex(0x8a7a6a).clone() });
      }
    }
    g.add(cardMesh(name + '_twigs', MAT.twig, twigs, C, false, R, true));
    // a red maple keeps its colour all season (no green -> autumn shift), but still leafs out and drops
    const lm = cardMesh(name + '_leaves', maple ? MAT.palm : MAT.broad, cards, C.clone().add(new THREE.Vector3(0, -ry * 0.25, 0)), !maple, R);
    g.add(lm);
    seasonal.push({ mesh: lm, kind: 'deciduous' });
    return g;
  }

  /* ---- shrubs: dense core + surface cards ------------------------------ */
  const KINDS = {
    boxwood:   { tex: 'small', size: 0.55, dens: 20, core: 0x24401c, tint: 0x4e7a34, season: 'evergreen' },
    arborvitae:{ tex: 'scale', size: 1.05, dens: 9, core: 0x1f3a19, tint: 0x557f38, season: 'evergreen' },
    broad:     { tex: 'small', size: 0.7, dens: 14, core: 0x2a4a20, tint: 0x5a8a3a, season: 'evergreen' },
    hydrangea: { tex: 'broad', size: 0.95, dens: 9, core: 0x2c4a22, tint: 0x5f9040, season: 'deciduous' },
    bloom:     { tex: 'bloom', size: 0.85, dens: 3.2, core: null, tint: 0xf1f1ec, season: 'bloom' },
    hosta:     { tex: 'broad', size: 0.9, dens: 10, core: 0x2f5225, tint: 0x6a9a48, season: 'perennial' },
    flowers:   { tex: 'flower', size: 0.42, dens: 26, core: 0x2e4a20, tint: 0xc23a30, season: 'annual' },
  };
  function shrub(name, kind, x, y, z, sx, sy, sz, seed) {
    const K = KINDS[kind] || KINDS.broad;
    const R = rng(seed * 13 + 5);
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    const nz = (v) => 1 + (vnoise(v.x * 1.6 + seed, v.y * 1.6 + seed * 0.7, v.z * 1.6 - seed) - 0.5) * 0.4
      + (vnoise(v.x * 4.5 - seed, v.y * 4.5 + seed, v.z * 4.5 + seed * 0.3) - 0.5) * 0.12;
    if (K.core != null) {
      const geo = new THREE.SphereGeometry(1, 22, 16);
      const ps = geo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < ps.count; i++) {
        v.fromBufferAttribute(ps, i);
        v.multiplyScalar(nz(v) * 0.84);
        ps.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
      }
      geo.computeVertexNormals();
      const core = new THREE.Mesh(geo, coreMat(K.core));
      core.name = name + '_core';
      core.userData.fixed = true;
      core.userData.foliage = true;
      g.add(core);
      if (K.season !== 'evergreen') seasonal.push({ mesh: core, kind: K.season === 'deciduous' ? 'core' : K.season });
    }
    const area = 4 * Math.PI * Math.pow(((sx * sy) ** 1.6 + (sx * sz) ** 1.6 + (sy * sz) ** 1.6) / 3, 1 / 1.6);
    const n = Math.max(12, Math.round(area * K.dens));
    const cards = [];
    const center = new THREE.Vector3(0, -sy * 0.3, 0);
    const u = new THREE.Vector3();
    while (cards.length < n) {
      u.set(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1);
      const l = u.length();
      if (l > 1 || l < 1e-3) continue;
      u.divideScalar(l);
      if (u.y < -0.55) continue;
      const rad = nz(u) * (0.8 + R() * 0.28);
      const p = new THREE.Vector3(u.x * sx * rad, u.y * sy * rad, u.z * sz * rad);
      const nrm = u.clone().multiplyScalar(0.7).add(new THREE.Vector3(R() - 0.5, R() - 0.3, R() - 0.5)).normalize();
      const ao = Math.min(1, 0.45 + 0.55 * (0.55 + 0.45 * (u.y * 0.5 + 0.5)) * Math.min(1, rad));
      const col = _col.setHex(K.tint).offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.08, (R() - 0.5) * 0.08).clone();
      if (kind === 'flowers' && R() < 0.35) col.setHex(0x4f7a32);    // leaves among the blossoms
      cards.push({ p, n: nrm, s: K.size * (0.75 + R() * 0.5), ao, col });
    }
    const mesh = cardMesh(name + '_cards', MAT[K.tex], cards, center, K.season === 'deciduous', R);
    g.add(mesh);
    if (K.season !== 'evergreen') seasonal.push({ mesh, kind: K.season });
    return g;
  }

  /* ---- seasons ------------------------------------------------------ */
  // Long Island phenology, by day of year: leaf-out late Apr–mid May, colour mid Oct,
  // leaf drop late Oct–late Nov; lawn dormant Dec–Mar.
  function setSeason(dayOfYear, enabled = true) {
    const d = dayOfYear;
    const ramp = (a, b) => Math.min(1, Math.max(0, (d - a) / (b - a)));
    let leaf = 1, autumn = 0, spring = 0, dormant = 0, bloom = 0, annual = 0, perennial = 1;
    if (enabled) {
      leaf = d < 180 ? ramp(110, 136) : 1 - ramp(298, 328);     // Apr 20 -> May 16 ; Oct 25 -> Nov 24
      autumn = d > 250 ? ramp(282, 305) : 0;                     // Oct 9 -> Nov 1
      spring = d < 180 ? 1 - ramp(130, 160) : 0;
      dormant = d < 180 ? 1 - ramp(75, 110) : ramp(320, 350);
      bloom = d < 250 ? ramp(160, 180) : 1 - ramp(260, 290);     // hydrangea Jun–Sep
      annual = d < 250 ? ramp(130, 145) : 1 - ramp(290, 305);    // bedding flowers May–Oct
      perennial = d < 180 ? ramp(105, 130) : 1 - ramp(290, 310); // hostas
    }
    U.uAutumn.value = autumn;
    U.uSpring.value = spring * leaf;
    U.uDormant.value = dormant;
    for (const { mesh, kind } of seasonal) {
      const f = kind === 'deciduous' ? leaf : kind === 'bloom' ? bloom : kind === 'annual' ? annual
        : kind === 'perennial' ? perennial : kind === 'core' ? leaf : 1;
      if (mesh.isInstancedMesh) {
        const keep = kind === 'deciduous' ? Math.max(f, 0) : f;
        mesh.count = Math.round(mesh.userData.full * keep);
        mesh.visible = mesh.count > 0;
      } else {
        mesh.visible = f > 0.35;
      }
    }
    return { leaf, autumn, dormant };
  }

  return { tree, shrub, setSeason, barkMat, MAT, KINDS };
}

/* ======================================================================
 * Lawn: instanced clumps of curved blades where the lawn is open ground
 * ==================================================================== */
export function grassClumpGeometry() {
  const pos = [], uv = [], nrm = [], idx = [];
  const R = rng(99);
  const blades = 4, seg = 4;
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI + R() * 0.6;
    const ox = (R() - 0.5) * 0.12, oz = (R() - 0.5) * 0.12;
    const hgt = 0.7 + R() * 0.45, wid = 0.022 + R() * 0.012;
    const lean = 0.18 + R() * 0.28;
    const ca = Math.cos(a), sa = Math.sin(a);
    const base = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const w = wid * (1 - t * 0.92);
      const bend = lean * t * t;
      const cx = ox + (-sa) * bend, cz = oz + ca * bend, cy = hgt * t;
      pos.push(cx - ca * w, cy, cz - sa * w, cx + ca * w, cy, cz + sa * w);
      uv.push(0, t, 1, t);
      const nx = -sa, nz = ca;
      nrm.push(nx, 0.3, nz, nx, 0.3, nz);
    }
    for (let i = 0; i < seg; i++) {
      const k = base + i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
export function grassMaterial() {
  const m = new THREE.MeshStandardMaterial({ name: 'grassblades', color: 0xffffff, side: DS, roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uWind;
        varying float vH;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 gIp = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float gPh = uTime * 1.3 + gIp.x * 0.23 + gIp.z * 0.17;
        float gGust = 0.5 + 0.5 * sin(uTime * 0.37 + gIp.x * 0.031 + gIp.z * 0.027);
        float gB = uv.y * uv.y * uWind * (0.05 + 0.1 * gGust);
        transformed.x += (sin(gPh) * 0.6 + 0.6) * gB;
        transformed.z += cos(gPh * 0.8) * 0.4 * gB;
        vH = uv.y;`)
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
        transformedNormal = normalMatrix * normalize(mix(normalize(mat3(instanceMatrix) * objectNormal), vec3(0.0, 1.0, 0.0), 0.72));`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uDormant;
        varying float vH;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(0.32, 1.08, smoothstep(0.0, 0.95, vH));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.55, 1.05, 0.62) * vec3(0.95), uDormant * 0.75);`)
      .replace('#include <normal_fragment_begin>', `
        float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
        vec3 normal = normalize(vNormal);
        vec3 nonPerturbedNormal = normal;`);
  };
  m.customProgramCacheKey = () => 'grassblades';
  return m;
}
/** Instanced lawn. `isLawn(x, z)` says whether a plan point is open lawn; `y(x, z)` its height. */
export function makeGrass({ x0, x1, z0, z1, isLawn, y, perSqFt, seed = 5 }) {
  const R = rng(seed);
  const area = (x1 - x0) * (z1 - z0);
  const want = Math.round(area * perSqFt);
  const mats = [];
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const tints = [0x6b9a45, 0x5f8f3c, 0x7aa24c, 0x86a352, 0x5a8638, 0x93a35a];
  const cols = [];
  for (let i = 0; i < want; i++) {
    const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
    if (!isLawn(x, z)) continue;
    p.set(x, y(x, z) - 0.02, z);
    q.setFromAxisAngle(up, R() * Math.PI * 2);
    const hh = 0.24 + R() * 0.16;
    s.set(1 + R() * 0.6, hh, 1 + R() * 0.6);
    mats.push(new THREE.Matrix4().compose(p, q, s));
    // patchy, sun-stressed lawn like the aerials: low-frequency colour patches
    const patch = vnoise(x * 0.08, 0, z * 0.08);
    const c = new THREE.Color(tints[Math.floor(R() * tints.length)]);
    if (patch > 0.62) c.lerp(new THREE.Color(0xa39a5c), (patch - 0.62) * 1.6);
    cols.push(c);
  }
  const geo = grassClumpGeometry();
  const mesh = new THREE.InstancedMesh(geo, grassMaterial(), mats.length);
  mats.forEach((m, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, cols[i]); });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.name = 'lawn_grass_blades';
  mesh.userData.noAO = true;
  mesh.userData.full = mats.length;
  return mesh;
}
