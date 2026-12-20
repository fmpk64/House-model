// From the local site's browser console: await import('./scripts/test-photo-materials.js')
import * as THREE from 'three';
import { PathTracingSceneGenerator } from 'three-gpu-pathtracer';
import { buildPhotoScene } from '../photo.js';

const [edge, front, back, ground] = ['edge', 'front', 'back', 'ground'].map(
  (name) => new THREE.MeshStandardMaterial({ name })
);

for (const indexed of [true, false]) {
  const box = new THREE.BoxGeometry();
  const door = new THREE.Mesh(indexed ? box : box.toNonIndexed(), [edge, edge, edge, edge, front, back]);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(), ground);
  plane.position.x = 3;
  const { scene, tris } = buildPhotoScene({ roots: [door, plane], lights: [] });
  const generator = new PathTracingSceneGenerator(scene);
  generator.generateBVH = false;
  const { geometry, materials } = generator.generate();
  const { position, normal, materialIndex } = geometry.attributes;
  if (tris !== 14 || geometry.index.count !== 42) throw new Error('Expected a complete door and ground plane');

  // Identify triangles by geometry, independent of the tracer's random UUID ordering.
  for (const i of geometry.index.array) {
    const z = normal.getZ(i);
    const expected = position.getX(i) > 2 ? ground : z > 0 ? front : z < 0 ? back : edge;
    const actual = materials[materialIndex.getX(i)];
    if (actual !== expected) throw new Error(`Expected ${expected.name}, got ${actual?.name}`);
  }
}
