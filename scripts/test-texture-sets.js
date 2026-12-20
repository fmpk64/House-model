// From the local site's browser console: await import('./scripts/test-texture-sets.js')
import * as THREE from 'three';
import { bakedTex, textureSwitcher } from '../texstore.js';

// Use a separate scene so running the test never changes the viewer's selection.
const scene = new THREE.Scene();
const manifest = await (await fetch(new URL('../textures/manifest.json', import.meta.url))).json();
const originals = new Map();
for (const [name, entry] of Object.entries(manifest.textures)) {
  if (entry.sourceOnly) continue;
  const map = bakedTex(name);
  if (!map) throw new Error('Failed to load Set A ' + name);
  const mat = new THREE.MeshStandardMaterial();
  const key = entry.srgb ? 'map' : 'normalMap';
  mat[key] = map;
  originals.set(mat, { key, map });
}
const materials = [...originals.keys()];
const mesh = new THREE.Mesh(new THREE.BoxGeometry(), materials);
scene.add(mesh);
const original = materials.find(m => m.map).map;
const mirrored = original.clone();
mirrored.repeat.set(-2, 3);
mirrored.offset.x = 1;
mirrored.wrapS = THREE.RepeatWrapping;
mesh.userData.ownMaterial = new THREE.MeshStandardMaterial({ map: mirrored, emissiveMap: mirrored });
const hidden = mesh.userData.ownMaterial;
const uniform = { value: original };
scene.add(new THREE.Mesh(mesh.geometry, new THREE.ShaderMaterial({ uniforms: { map: uniform } })));

const select = textureSwitcher(scene);
await select(true);
for (const [mat, { key, map }] of originals) {
  const b = mat[key];
  if (b.source === map.source || b.userData.texName !== map.userData.texName || b.colorSpace !== map.colorSpace) {
    throw new Error('Wrong Set B replacement for ' + map.userData.texName);
  }
}
const alternate = hidden.map;
if (alternate === mirrored || alternate === uniform.value || alternate.source !== uniform.value.source ||
    alternate !== hidden.emissiveMap || !alternate.repeat.equals(mirrored.repeat) ||
    !alternate.offset.equals(mirrored.offset) || alternate.wrapS !== mirrored.wrapS) {
  throw new Error('Lost a mirrored or shared texture');
}
await select(false);
for (const [mat, { key, map }] of originals) {
  if (mat[key] !== map) throw new Error('Failed to restore ' + map.userData.texName);
}
if (hidden.map !== mirrored || uniform.value !== original) throw new Error('Failed to restore hidden or shader textures');
await select(true);
if (hidden.map !== alternate) throw new Error('Did not reuse Set B');
