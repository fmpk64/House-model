// First floor furniture and fixtures: kitchen, family room fireplace and built-ins, laundry, powder room.
import * as THREE from 'three';
import { M, block, box, int1 } from './core.js';
import { F1, F1TOP, baseCab, skin, toilet, upperCab, vanity } from './interior-parts.js';

// kitchen: white shaker L with quartz tops, sink under the window, range + microwave on the side wall,
// subway/mosaic backsplash, island with a seating overhang, side-by-side refrigerator
const KT = F1 + 3.0;
baseCab(int1, 'f1_kitchen_base_rear', 24.03, 34.7, 0.45, 2.75, F1);
baseCab(int1, 'f1_kitchen_base_side', 32.4, 34.7, 2.75, 10.4, F1);
baseCab(int1, 'f1_kitchen_island', 24.03, 29.03, 5.9, 8.0, F1, [23.95, 29.12, 5.6, 8.52]);
block('f1_kitchen_sink', M.steel, 27.4, 29.25, KT - 0.02, KT + 0.01, 0.9, 2.3, int1);
box('f1_kitchen_faucet', M.chrome, 0.14, 1.1, 0.14, 28.325, KT + 0.55, 0.75, int1);
box('f1_kitchen_faucet_spout', M.chrome, 0.12, 0.12, 0.7, 28.325, KT + 1.05, 1.05, int1);
block('f1_dishwasher', M.steel, 30.2, 32.2, F1 + 0.35, F1 + 2.8, 2.75, 2.82, int1);
block('f1_range', M.steel, 32.33, 34.7, F1, KT + 0.04, 5.3, 7.8, int1);
block('f1_range_cooktop', M.firebox, 32.5, 34.6, KT + 0.04, KT + 0.1, 5.4, 7.7, int1);
block('f1_range_oven_window', M.screen, 32.3, 32.33, F1 + 0.8, F1 + 2.2, 5.6, 7.5, int1);
block('f1_microwave', M.steel, 33.15, 34.7, F1 + 5.0, F1 + 6.4, 5.35, 7.75, int1);
block('f1_microwave_window', M.screen, 33.12, 33.15, F1 + 5.2, F1 + 6.2, 5.55, 7.0, int1);
upperCab(int1, 'f1_kitchen_upper_rear_w', 24.03, 26.78, 0.45, 1.6, F1 + 4.5, F1 + 7.0);
upperCab(int1, 'f1_kitchen_upper_rear_e', 29.95, 33.55, 0.45, 1.6, F1 + 4.5, F1 + 7.0);
upperCab(int1, 'f1_kitchen_upper_side_1', 33.55, 34.7, 0.45, 5.3, F1 + 4.5, F1 + 7.0);
upperCab(int1, 'f1_kitchen_upper_side_2', 33.55, 34.7, 5.3, 7.8, F1 + 6.4, F1 + 7.0);
upperCab(int1, 'f1_kitchen_upper_side_3', 33.55, 34.7, 7.8, 10.4, F1 + 4.5, F1 + 7.0);
skin(int1, 'f1_backsplash_rear_w', M.backsplash, 3, 'x', 0.45, 1, 24.03, 26.78, KT, F1 + 4.5);
skin(int1, 'f1_backsplash_rear_sill', M.backsplash, 3, 'x', 0.45, 1, 26.78, 29.87, KT, 5.4);
skin(int1, 'f1_backsplash_rear_e', M.backsplash, 3, 'x', 0.45, 1, 29.87, 34.7, KT, F1 + 4.5);
skin(int1, 'f1_backsplash_side', M.backsplash, 3, 'z', 34.7, -1, 0.45, 10.4, KT, F1 + 4.5);
block('f1_refrigerator', M.steel, 20.8, 23.0, F1, F1 + 5.9, 12.0, 14.3, int1);
block('f1_refrigerator_split', M.screen, 21.88, 21.92, F1 + 0.2, F1 + 5.8, 11.97, 12.0, int1);
block('f1_refrigerator_dispenser', M.screen, 21.05, 21.65, F1 + 3.4, F1 + 4.4, 11.97, 12.0, int1);
baseCab(int1, 'f1_kitchen_base_fridge_wall', 23.0, 26.1, 12.5, 14.3, F1);
upperCab(int1, 'f1_kitchen_upper_fridge_wall', 23.0, 26.1, 13.2, 14.3, F1 + 4.5, F1 + 7.0);
upperCab(int1, 'f1_kitchen_upper_over_fridge', 20.8, 23.0, 12.8, 14.3, F1 + 6.1, F1 + 7.0);

// family room: gas fireplace in a black surround with a white mantel, paneled chimney breast
// with the TV niche, flanking built-ins (cabinets below, open shelves above)
block('f1_family_chimney_breast', M.itrim, 0.45, 2.1, F1, F1TOP, 4.3, 9.2, int1);
block('f1_fireplace_surround', M.firebox, 2.1, 2.15, F1, F1 + 3.7, 5.1, 8.4, int1);
block('f1_fireplace_glass', M.screen, 2.15, 2.17, F1 + 0.5, F1 + 3.0, 5.6, 7.9, int1);
block('f1_fireplace_flame', M.flame, 2.17, 2.18, F1 + 0.65, F1 + 1.45, 6.0, 7.5, int1);
block('f1_fireplace_mantel_w', M.itrim, 2.1, 2.3, F1, F1 + 3.9, 4.75, 5.1, int1);
block('f1_fireplace_mantel_e', M.itrim, 2.1, 2.3, F1, F1 + 3.9, 8.4, 8.75, int1);
block('f1_fireplace_mantel_head', M.itrim, 2.1, 2.3, F1 + 3.7, F1 + 4.2, 4.75, 8.75, int1);
block('f1_fireplace_mantel_shelf', M.itrim, 2.1, 2.45, F1 + 4.2, F1 + 4.35, 4.6, 8.9, int1);
block('f1_fireplace_hearth', M.firebox, 2.1, 3.4, F1, F1 + 0.04, 4.9, 8.6, int1);
block('f1_family_tv', M.screen, 2.1, 2.17, F1 + 5.2, F1 + 7.2, 5.0, 8.5, int1);
block('f1_family_soundbar', M.firebox, 2.1, 2.35, F1 + 7.45, F1 + 7.75, 5.9, 7.6, int1);
[['w', 1.0, 4.3], ['e', 9.2, 12.5]].forEach(([s, z0, z1]) => {
  const n = 'f1_family_builtin_' + s;
  baseCab(int1, n + '_cabinet', 0.45, 1.75, z0, z1, F1, [0.45, 1.85, z0, z1], M.itrim);
  [F1 + 4.3, F1 + 5.5, F1 + 6.7].forEach((y, i) => block(`${n}_shelf_${i + 1}`, M.itrim, 0.45, 1.6, y, y + 0.1, z0, z1, int1));
  block(n + '_stile_a', M.itrim, 0.45, 1.7, KT, F1 + 7.8, z0, z0 + 0.15, int1);
  block(n + '_stile_b', M.itrim, 0.45, 1.7, KT, F1 + 7.8, z1 - 0.15, z1, int1);
  block(n + '_crown', M.itrim, 0.45, 1.8, F1 + 7.8, F1 + 8.2, z0, z1, int1);
});

// laundry: front-load washer + dryer; powder room
[['washer', 20.9, 23.3], ['dryer', 23.6, 26.0]].forEach(([n, x0, x1]) => {
  block('f1_laundry_' + n, M.porcelain, x0, x1, F1, F1 + 3.2, 24.2, 26.8, int1);
  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 28), M.screen);
  door.name = 'f1_laundry_' + n + '_door';
  door.rotation.x = Math.PI / 2;
  door.position.set((x0 + x1) / 2, F1 + 1.55, 24.17);
  int1.add(door);
});
toilet(int1, 'f1_powder_toilet', 20.6, 33.4, 1, F1);
vanity(int1, 'f1_powder_vanity', 20.6, 22.3, 29.9, 31.6, F1, { mirror: true });

