// Basement furniture: den sectional and TV, treadmill, desk, utility equipment, storage racks.
import * as THREE from 'three';
import { M, block } from './core.js';
import { BF, int0 } from './basement.js';

// den: big brown U-shaped sectional facing the TV on the south wall (Mike), treadmill, shelving,
// L-desk, mini-split
const sofa = new THREE.MeshStandardMaterial({ name: 'sofafabric', color: 0x5b3f2c, roughness: 0.95 });
const deskWood = new THREE.MeshStandardMaterial({ name: 'deskwood', color: 0x8a7a4a, roughness: 0.6 });
block('b_den_tv', M.screen, 21.65, 26.35, BF + 3.0, BF + 5.65, 14.18, 14.3, int0);        // 65"
block('b_den_tv_console', M.espresso, 21.0, 27.0, BF, BF + 1.8, 12.9, 14.3, int0);
{
  // U open to the south: back run along the rear wall, two side runs; base, cushions, backs, arms
  const X0 = 18.5, X1 = 29.5, Z0 = 0.85, Z1 = 10.2, BK = 0.85, D = 2.9, SEAT = BF + 1.0, CUSH = BF + 1.5, TOP = BF + 2.8;
  const B = (n, x0, x1, y0, y1, z0, z1) => block('b_sectional_' + n, sofa, x0, x1, y0, y1, z0, z1, int0);
  B('back_n', X0, X1, BF, TOP, Z0, Z0 + BK);
  B('back_w', X0, X0 + BK, BF, TOP, Z0 + BK, Z1);
  B('back_e', X1 - BK, X1, BF, TOP, Z0 + BK, Z1);
  B('base_n', X0 + BK, X1 - BK, BF, SEAT, Z0 + BK, Z0 + BK + D);
  B('base_w', X0 + BK, X0 + BK + D, BF, SEAT, Z0 + BK + D, Z1);
  B('base_e', X1 - BK - D, X1 - BK, BF, SEAT, Z0 + BK + D, Z1);
  B('arm_w', X0, X0 + BK + D, BF, BF + 2.1, Z1, Z1 + 0.6);
  B('arm_e', X1 - BK - D, X1, BF, BF + 2.1, Z1, Z1 + 0.6);
  // seat cushions with small gaps
  const g = 0.05, n = 3, ra = X0 + BK, rb = X1 - BK, w = (rb - ra) / n;
  for (let i = 0; i < n; i++) B('cushion_n' + i, ra + i * w + g, ra + (i + 1) * w - g, SEAT, CUSH, Z0 + BK + g, Z0 + BK + D - g);
  const za = Z0 + BK + D, zw = (Z1 - za) / 2;
  for (let i = 0; i < 2; i++) {
    B('cushion_w' + i, X0 + BK + g, X0 + BK + D - g, SEAT, CUSH, za + i * zw + g, za + (i + 1) * zw - g);
    B('cushion_e' + i, X1 - BK - D + g, X1 - BK - g, SEAT, CUSH, za + i * zw + g, za + (i + 1) * zw - g);
  }
}
// treadmill, turned to run north-south, in the den's east end
block('b_treadmill_deck', M.screen, 30.6, 33.4, BF, BF + 0.75, 1.6, 7.8, int0);
block('b_treadmill_belt', M.counter, 31.1, 32.9, BF + 0.75, BF + 0.8, 2.4, 7.6, int0);
block('b_treadmill_upright_w', M.screen, 30.7, 31.0, BF + 0.75, BF + 4.2, 1.7, 2.0, int0);
block('b_treadmill_upright_e', M.screen, 33.0, 33.3, BF + 0.75, BF + 4.2, 1.7, 2.0, int0);
block('b_treadmill_console', M.screen, 30.6, 33.4, BF + 4.2, BF + 4.8, 1.6, 2.4, int0);
block('b_minisplit', M.itrim, 29.5, 32.5, BF + 6.4, BF + 7.2, 0.8, 1.5, int0);
block('b_bookshelf', M.tread, 35.6, 37.8, BF, BF + 6.0, 2.85, 4.2, int0);
block('b_drawers', M.tread, 38.3, 40.7, BF, BF + 3.0, 2.85, 4.4, int0);
block('b_desk_top_a', deskWood, 42.6, 46.85, BF + 2.4, BF + 2.55, 2.85, 5.0, int0);
block('b_desk_top_b', deskWood, 44.8, 46.85, BF + 2.4, BF + 2.55, 5.0, 9.2, int0);
block('b_desk_panel_w', deskWood, 42.6, 42.75, BF, BF + 2.4, 2.85, 5.0, int0);
block('b_desk_panel_s', deskWood, 44.8, 46.85, BF, BF + 2.4, 9.05, 9.2, int0);
block('b_desk_return', deskWood, 44.8, 46.85, BF, BF + 2.4, 2.85, 5.0, int0);
// utility room: furnace, water heater, electrical panel
block('b_furnace', M.metal, 1.0, 3.6, BF, BF + 5.2, 7.0, 9.6, int0);
const wh = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 5.0, 28), M.porcelain);
wh.name = 'b_water_heater'; wh.position.set(2.3, BF + 2.5, 12.0); int0.add(wh);
block('b_electric_panel', M.metal, 0.5, 0.65, BF + 3.5, BF + 6.0, 3.0, 4.5, int0);
// storage room: two steel shelving racks
[[16.0, 22.0], [24.0, 29.5]].forEach(([z0, z1], r) => {
  [[z0, z0 + 0.12], [z1 - 0.12, z1]].forEach(([a, b], k) => {
    block(`b_rack_${r}_post_a${k}`, M.steel, 21.0, 21.12, BF, BF + 6, a, b, int0);
    block(`b_rack_${r}_post_b${k}`, M.steel, 22.48, 22.6, BF, BF + 6, a, b, int0);
  });
  [0.4, 2.2, 4.0, 5.8].forEach((y, k) => block(`b_rack_${r}_shelf_${k}`, M.steel, 21.0, 22.6, BF + y, BF + y + 0.08, z0, z1, int0));
});
