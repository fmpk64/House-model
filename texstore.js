// Baked textures. Every material texture used to be painted onto a canvas when the page opened.
// They are now baked into files under textures/:
//   textures/src/<name>.png   editable source images (swap or repaint these)
//   textures/<name>.webp      compact copies the page loads (the artifact host serves these)
//   textures/<name>.ktx2      GPU-compressed copies (4x less GPU memory) for hosts that serve
//                             .ktx2, like the GitHub Pages copy; used first when they're there
//   textures/manifest.json    which names are baked
// At start-up every baked texture is loaded before the model is built: KTX2, else WebP, else PNG,
// and if neither loads the original canvas painting runs. Add ?texbake to the page URL to skip
// the files and paint everything (the bake script uses that to export fresh PNGs).
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

const BASE = new URL('./textures/', import.meta.url);
const params = new URLSearchParams(location.search);
export const BAKE_MODE = params.has('texbake');
export const painted = new Map(); // name -> { canvas, srgb } (what got painted this session)

async function loadAll(base) {
  const textures = new Map();
  const r = await fetch(new URL('manifest.json', base));
  if (!r.ok) throw new Error(`Texture manifest unavailable (${r.status})`);
  const manifest = await r.json();
  const stage = document.querySelector('three-d-stage');
  if (stage && stage.ready) await stage.ready;
  const renderer = stage && stage._renderer;
  let ktx = null;
  if (renderer && !params.has('png')) {
    try {
      // the transcoder sits beside three's other example files (unpkg, or the local copy)
      const three = import.meta.resolve('three');
      ktx = new KTX2Loader().setTranscoderPath(three.replace(/build\/three\.module\.js$/, 'examples/jsm/libs/basis/')).detectSupport(renderer);
    } catch (e) { ktx = null; }
  }
  const img = new THREE.TextureLoader();
  // KTX2 only where the host serves it: probe one file before asking for all of them
  if (ktx) {
    const first = Object.values(manifest.textures || {}).find((t) => t.ktx2 && !t.sourceOnly);
    try { const r = first && await fetch(new URL(first.ktx2, base), { method: 'HEAD' }); if (!r || !r.ok) ktx = null; } catch (e) { ktx = null; }
  }
  await Promise.all(Object.entries(manifest.textures || {}).map(async ([name, t]) => {
    if (t.sourceOnly) return;   // only used to derive a baked normal map: painted if ever needed
    let tex = null;
    if (ktx && t.ktx2) {
      try { tex = await ktx.loadAsync(new URL(t.ktx2, base).href); } catch (e) { tex = null; }
    }
    if (!tex && t.webp && !params.has('png')) {
      try { tex = await img.loadAsync(new URL(t.webp, base).href); } catch (e) { tex = null; }
    }
    if (!tex && t.png) {
      try { tex = await img.loadAsync(new URL(t.png, base).href); } catch (e) { tex = null; }
    }
    if (!tex) return;
    tex.colorSpace = t.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.userData.texName = name;
    textures.set(name, tex);
  }));
  if (ktx) ktx.dispose();
  return textures;
}
const baked = BAKE_MODE ? new Map() : await loadAll(BASE).catch(() => new Map());

// Keep the exact procedural texture objects for switching back. Many materials
// share an image but have different UV transforms (including mirrored doors).
export function textureSwitcher(scene) {
  const slots = [];
  const materials = new Set();
  scene.traverse((o) => {
    // Include the bright room materials hidden behind their exterior copies.
    for (const m of [o.material, o.userData.ownMaterial].flat()) if (m) materials.add(m);
  });
  function record(owner, key) {
    const original = owner[key];
    if (original?.userData.texName) slots.push({ owner, key, original });
  }
  for (const mat of materials) {
    for (const key of ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) record(mat, key);
    if (mat.uniforms?.map) record(mat.uniforms.map, 'value');
  }

  let alternates;
  return async function switchTextures(diffusion) {
    if (diffusion && !alternates) {
      const images = await loadAll(new URL('set-b/', BASE));
      const copies = new Map();
      for (const { original } of slots) {
        if (copies.has(original)) continue;
        const name = original.userData.texName;
        const image = images.get(name);
        if (!image) throw new Error(`Missing Set B texture: ${name}`);
        const copy = image.clone();
        for (const key of ['wrapS', 'wrapT', 'anisotropy', 'rotation', 'channel', 'matrixAutoUpdate']) copy[key] = original[key];
        for (const key of ['repeat', 'offset', 'center', 'matrix']) copy[key].copy(original[key]);
        copies.set(original, copy);
      }
      alternates = copies;
    }
    // Swap only after every slot is ready, so a failed request cannot mix sets.
    for (const { owner, key, original } of slots) owner[key] = diffusion ? alternates.get(original) : original;
  };
}

/** A baked texture (a fresh copy sharing the GPU image, so repeat/offset stay per use), or null. */
export function bakedTex(name) {
  const t = baked.get(name);
  if (!t) return null;
  const c = t.clone();
  c.userData = { texName: name };
  return c;
}

/**
 * The one place textures come from: the baked file if there is one, otherwise the canvas painting
 * (and remember the canvas so it can be exported). `setup` applies wrapping and filtering either way.
 */
export function namedTex(name, w, h, paint, srgb, setup) {
  let t = bakedTex(name);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    paint(c);
    t = new THREE.CanvasTexture(c);
    t.userData.texName = name;
    painted.set(name, { canvas: c, srgb });
  }
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  setup && setup(t);
  return t;
}

if (typeof window !== 'undefined') window.__texstore = { painted, baked, BAKE_MODE };
