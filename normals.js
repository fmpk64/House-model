import * as THREE from 'three';
import { bakedTex, painted } from './texstore.js';

/*
 * Tangent-space normal maps derived from procedural canvases: the canvas'
 * luminance is read as a height field and differentiated (wrapping at the
 * edges, so tiling stays seamless). OpenGL convention (+Y = +V), as three.js expects.
 */
export function normalFromCanvas(src, strength = 2, { invert = false, blur = 0 } = {}) {
  const w = src.width, h = src.height;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  let H = new Float32Array(w * h);
  for (let i = 0, j = 0; i < H.length; i++, j += 4) {
    const l = (0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]) / 255;
    H[i] = invert ? 1 - l : l;
  }
  for (let pass = 0; pass < blur; pass++) {           // soften pixel noise into bumps
    const o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -1; k <= 1; k++) for (let l = -1; l <= 1; l++)
        s += H[((y + k + h) % h) * w + ((x + l + w) % w)];
      o[y * w + x] = s / 9;
    }
    H = o;
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const o = img.data;
  for (let y = 0; y < h; y++) {
    const yu = ((y - 1 + h) % h) * w, yd = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const xl = (x - 1 + w) % w, xr = (x + 1) % w;
      const dx = (H[y * w + xr] - H[y * w + xl]) * strength;
      const dy = (H[yd + x] - H[yu + x]) * strength;    // canvas rows run down = -V
      let nx = -dx, ny = dy, nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len; nz /= len;
      const k = (y * w + x) * 4;
      o[k] = (nx * 0.5 + 0.5) * 255;
      o[k + 1] = (ny * 0.5 + 0.5) * 255;
      o[k + 2] = (nz * 0.5 + 0.5) * 255;
      o[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Roughness map from luminance: darker texels (grooves, joints) read rougher. */
export function roughnessFromCanvas(src, base = 0.8, range = 0.2, invert = false) {
  const w = src.width, h = src.height;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let j = 0; j < d.length; j += 4) {
    let l = (0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]) / 255;
    if (invert) l = 1 - l;
    const r = Math.min(1, Math.max(0, base + (0.5 - l) * range * 2));
    img.data[j] = img.data[j + 1] = img.data[j + 2] = r * 255;
    img.data[j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Give a material a normal map (replacing any bump map) built from a canvas texture. */
// a drawable copy of a texture's image (canvas, image or bitmap), or null for compressed ones
function asCanvas(img) {
  if (!img) return null;
  if (img.getContext) return img;
  if (!img.width || img.data) return null;
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  return c;
}
/** A normal map baked or derived from a named texture; the name says how it was derived. */
export function normalFor(srcTex, strength = 2, opts = {}) {
  const base = (srcTex && srcTex.userData && srcTex.userData.texName) || null;
  const key = base && `${base}_normal_${String(strength).replace('.', 'p')}${opts.blur ? '_b' + opts.blur : ''}${opts.invert ? '_i' : ''}`;
  const b = key && bakedTex(key);
  if (b) { b.wrapS = b.wrapT = THREE.RepeatWrapping; b.anisotropy = 8; b.colorSpace = THREE.NoColorSpace; return b; }
  const src = asCanvas(srcTex && srcTex.image);
  if (!src) return null;
  const t = normalFromCanvas(src, strength, opts);
  if (key) { t.userData.texName = key; painted.set(key, { canvas: t.image, srgb: false }); }
  return t;
}

export function addNormal(mat, srcTex, strength, opts) {
  if (!mat || !srcTex) return;
  const n = normalFor(srcTex, strength, opts);
  if (!n) return;
  mat.normalMap = n;
  mat.normalScale = new THREE.Vector2(1, 1);
  if (mat.bumpMap) { mat.bumpMap = null; mat.bumpScale = 0; }
  mat.needsUpdate = true;
}
