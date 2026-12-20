// Planting: trees and shrubs placed on the lot (foliage.js grows them).
import * as THREE from 'three';
import { createFoliage } from '../foliage.js';
import { M, grade } from './core.js';
import { BWIN } from './basement.js';
import { DS, S, site } from './site.js';

/* ---- planting ------------------------------------------------------ */
// high-detail planting: grown trees, card-leaf shrubs (see foliage.js)
const FOL = createFoliage({ grade });
function kindOf(mat, name) {
  if (mat === S.boxwood) return 'boxwood';
  if (mat === S.arbor || mat === S.conifer) return 'arborvitae';
  if (mat === S.red) return 'flowers';
  if (mat === S.white) return 'bloom';
  if (/hosta/.test(name)) return 'hosta';
  if (/hydrangea/.test(name)) return 'hydrangea';
  return 'broad';
}
function blob(name, mat, x, y, z, sx, sy, sz, seed, parent = site) {
  const g = FOL.shrub(name, kindOf(mat, name), x, y, z, sx, sy, sz, seed);
  parent.add(g);
  return g;
}
function shrub(name, mat, x, z, r, h, seed) {
  return blob(name, mat, x, grade(x, z) + h * 0.45, z, r, h / 2, r, seed);
}
function tree(name, x, z, h, r, seed, kind = 'broad') {
  const g = FOL.tree(name, x, z, h, r, seed, kind);
  site.add(g);
  return g;
}
// trees: a red Japanese maple in the northeast back yard, the weeping tree in the front bed
tree('site_japanese_maple', 77, -35, 15, 7.5, 23, 'maple');
tree('site_tree_weeping', 44.5, 36.8, 8.5, 3.2, 61, 'weeping');
// tall arborvitae hedge along the west side of the driveway
for (let z = 22, i = 0; z <= 63; z += 2.2, i++) {
  blob(`site_hedge_${i}`, S.arbor, -10.2 + Math.sin(i * 1.7) * 0.3, grade(-10.2, z) + 4.2, z, 2.3, 4.6, 2.3, 100 + i);
}
// foundation planting
[34.4, 37.0, 39.6, 42.2].forEach((x, i) => shrub(`site_boxwood_front_${i}`, S.boxwood, x, 37.0, 1.2, 2.2, 200 + i));
[[26.4, 36.5], [33.6, 36.6]].forEach(([x, z], i) => blob(`site_cone_steps_${i}`, S.arbor, x, grade(x, z) + 1.8, z, 1.0, 2.0, 1.0, 210 + i));
for (let x = 34, i = 0; x <= 47; x += 1.6, i++) shrub(`site_flowers_front_${i}`, S.red, x, 38.4, 0.6, 0.8, 220 + i);
[[22.0, 36.6], [24.4, 36.6]].forEach(([x, z], i) => shrub(`site_boxwood_walk_${i}`, S.boxwood, x, z, 1.0, 1.8, 240 + i));
shrub('site_hydrangea_corner', S.leaf[1], 49.6, 34.2, 1.6, 3.0, 250);
[12.5, 17.5, 21.5, 30.5].forEach((z, i) => shrub(`site_boxwood_east_${i}`, S.boxwood, 49.3, z, 1.3, 2.6, 260 + i));
[[5.2, -0.95, 1.2, 3.0] /* in the window-well circle (Mike) */, [8.6, -1.6, 1.2, 3.2], [12.6, -1.6, 1.2, 3.0], [25.4, -1.6, 1.3, 3.2], [29.5, -1.6, 1.3, 3.4],
 [38.5, -1.8, 1.6, 3.8], [42, -1.9, 1.5, 3.4], [45.5, -1.7, 1.6, 4.2], [40.0, -6.5, 1.5, 3.4], [44.5, -8.0, 1.6, 3.8]]
  .forEach(([x, z, r, h], i) => shrub(`site_shrub_rear_${i}`, S.leaf[i % 4], x, z, r, h, 270 + i));
// two small shrubs filling out the beds along the patio (Mike, 2026-12-20)
[[14.9, -1.6, 0.9, 2.4], [33.3, -1.6, 1.0, 2.6]]
  .forEach(([x, z, r, h], i) => shrub(`site_shrub_patio_${i}`, S.leaf[(i + 1) % 4], x, z, r, h, 292 + i));
shrub('site_shrub_garage_sw', S.boxwood, -1.2, 33, 0.9, 3.0, 291);
[18, 28, 39, 50].forEach((x, i) => blob(`site_arborvitae_rear_${i}`, S.arbor, x, grade(x, -42.6) + 5.2, -42.6, 2.3, 5.6, 2.3, 400 + i));
for (let z = -6, i = 0; z <= 18; z += 3.5, i++) shrub(`site_hosta_west_${i}`, S.leaf[1], -9.6, z, 1.0, 1.6, 420 + i);
[16, 22, 28].forEach((z, i) => {
  shrub(`site_hydrangea_east_${i}`, S.leaf[0], 84, z, 2.3, 5, 300 + i);
  shrub(`site_hydrangea_east_bloom_${i}`, S.white, 84, z + 0.3, 1.9, 4.2, 310 + i).position.y += 0.9;
});

// corrugated window wells at the basement windows, gravel in the bottom
BWIN.forEach((w, i) => {
  const north = w.face === 'N';
  const cx = north ? w.at : 47.78, cz = north ? -0.08 : w.at;
  const gy = grade(north ? cx : cx + 1, north ? cz - 1 : cz);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.65, 28, 1, true, north ? Math.PI / 2 : 0, Math.PI), M.steel.clone());
  ring.material.side = DS;
  ring.name = 'site_window_well_' + (i + 1);
  ring.position.set(cx, gy - 0.475, cz);
  site.add(ring);
  const gravel = new THREE.Mesh(new THREE.CircleGeometry(1.85, 24, north ? 0 : -Math.PI / 2, Math.PI), M.concrete);
  gravel.name = 'site_window_well_gravel_' + (i + 1);
  gravel.rotation.x = -Math.PI / 2;
  gravel.position.set(cx, gy + 0.04, cz);
  site.add(gravel);
});


export { FOL };
