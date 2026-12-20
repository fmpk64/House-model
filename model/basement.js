// Basement structure: slab, floors, foundation walls, partitions, stair, ceiling, labels, windows.
import * as THREE from 'three';
import { sashMat } from './textures.js';
import { M, block, plan } from './core.js';
import { casing, glazing, opening } from './exterior-parts.js';
import { F1, floors, label, stair, wall } from './interior-parts.js';

/* ======================================================================
 * BASEMENT — finished basement from the owner's SketchUp mock-up: utility
 * room under the family room, carpeted den (Mike: carpet throughout), storage room under the laundry/powder room.
 * No basement under the garage. Same plan grid (feet).
 * ==================================================================== */
const int0 = new THREE.Group();
int0.name = 'basement';
plan.add(int0);
const BF = -6.8;           // basement finished floor (8' ceilings under the first floor deck)
const BTOP = 1.3;          // top of foundation wall
const BASEMENT = [[0, 20.4, 0, 14.5], [20.4, 26.5, 0, 35], [26.5, 35.1, 0, 31], [35.1, 47.7, 2, 31]];
const inBasement = (x, z) => BASEMENT.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
// basement windows (in wells): north wall of the utility room, two on the east wall (survey)
const BWIN = [
  { face: 'N', at: 5.2 }, { face: 'E', at: 8.0 }, { face: 'E', at: 26.0 },
];
const BW = 2.5, BLO = -0.6, BHI = 0.9;

BASEMENT.forEach(([x0, x1, z0, z1], i) => block('b_slab_' + (i + 1), M.concrete, x0, x1, -7, BF - 0.1, z0, z1, int0));
floors(int0, 'b_floor_concrete', [[0.5, 9.5, 0.5, 14.0]], M.concrete, BF);
floors(int0, 'b_floor_carpet', [[9.5, 34.7, 0.5, 14.3], [34.7, 47.2, 2.5, 14.5], [34.7, 47.2, 14.5, 30.5], [31.1, 34.7, 25, 30.5]], M.carpet, BF);
floors(int0, 'b_floor_tile', [[20.9, 30.7, 14.7, 30.5], [20.9, 26.0, 30.5, 34.5]], M.floorTile, BF);

// foundation walls: 6" concrete outside, with a finished drywall layer inside wherever the den is
function perim(name, axis, edge, dir, s0, s1, holes = [], fin = null) {
  const c = dir > 0 ? [edge, edge + 0.5] : [edge - 0.5, edge];
  wall(int0, 'b_' + name, axis, c[0], c[1], s0, s1, BF, BTOP, holes, { mat: M.concrete, base: [] });
  if (!fin) return;
  const d = dir > 0 ? [edge + 0.5, edge + 0.8] : [edge - 0.8, edge - 0.5];
  const fh = holes.filter(([a, b]) => b > fin[0] && a < fin[1]).map(([a, b, lo, hi]) => [a, b, lo, hi, 'raw']);
  wall(int0, 'b_' + name + '_finish', axis, d[0], d[1], fin[0], fin[1], BF, BTOP, fh, { base: [{ y: BF, side: dir > 0 ? 1 : -1 }] });
}
const bh = (face) => BWIN.filter((w) => w.face === face).map((w) => [w.at - BW / 2, w.at + BW / 2, BLO, BHI, true]);
perim('rear', 'x', 0, 1, 0, 35.1, bh('N'), [12.7, 34.6]);
perim('rear_jog', 'z', 35.1, -1, 0, 2.5);
perim('rear_dining', 'x', 2, 1, 34.6, 47.7, [], [35.1, 46.9]);
perim('east', 'z', 47.7, -1, 2, 31, bh('E'), [2.8, 30.2]);
perim('front', 'x', 31, -1, 26.5, 47.7, [], [31.1, 46.9]);
perim('front_jog', 'z', 26.5, -1, 31, 35);
perim('front_powder', 'x', 35, -1, 20.4, 26.5);
perim('garage_side', 'z', 20.4, 1, 14.5, 35);
perim('garage_rear', 'x', 14.5, -1, 0, 20.4, [], [12.7, 20.4]);
perim('west', 'z', 0, 1, 0, 14.5);

// partitions
const WB = (n, axis, c0, c1, s0, s1, holes) => wall(int0, 'b_wall_' + n, axis, c0, c1, s0, s1, BF, BTOP, holes);
const DB = (a, b) => [a, b, BF, BF + 6.8];
WB('utility_hall', 'z', 9.3, 9.7, 0.5, 14.0, [DB(10.2, 12.8)]);
WB('storage_den', 'x', 14.3, 14.7, 20.9, 31.1, [DB(27.6, 30.2)]);
WB('storage_stair', 'z', 30.7, 31.1, 14.7, 30.5, [DB(26.4, 29.0)]);   // door at the foot of the stair
WB('stair_den', 'z', 34.7, 35.1, 14.7, 25, []);
WB('stair_head', 'x', 14.3, 14.7, 31.1, 34.7, []);
// stair up to the first-floor hall (rises north, under the main stair)
stair(int0, 'b_stair', 31.1, 34.7, 25, 14.7, BF, F1, 14);
block('b_stairwell_w', M.paint, 30.7, 31.1, BTOP, F1 - 0.1, 14.3, 25, int0);
block('b_stairwell_e', M.paint, 34.7, 35.1, BTOP, F1 - 0.1, 14.3, 25, int0);
block('b_stairwell_head', M.paint, 31.1, 34.7, BTOP, F1 - 0.1, 14.3, 14.7, int0);
// white ceiling for walking down there; it faces down only, so the cut-away view from above sees in
[[0, 20.4, 0, 14.5], [20.4, 26.5, 0, 35], [26.5, 30.7, 0, 31], [31.1, 34.7, 25, 31], [35.1, 47.7, 2, 31], [30.7, 35.1, 0, 14.3], [34.7, 35.1, 14.3, 31], [30.7, 31.1, 25, 31]]
  .forEach(([x0, x1, z0, z1], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), M.ceiling);
    m.name = 'b_ceiling_' + (i + 1);
    m.rotation.x = Math.PI / 2;
    m.position.set((x0 + x1) / 2, BTOP - 0.05, (z0 + z1) / 2);
    m.receiveShadow = true;
    int0.add(m);
  });



const LB = BF + 6.8;
label(int0, 'b_utility', 'Utility Room', '', 4.8, LB, 5.0, 0.8);
label(int0, 'b_den', 'Den', '', 24.0, LB, 7.5);
label(int0, 'b_den_carpet', 'Den', '', 41.0, LB, 22.0);
label(int0, 'b_storage', 'Storage', '', 26.0, LB, 22.5, 0.85);
// the same windows seen from outside, low in the foundation
BWIN.forEach((w, i) => {
  const g = opening('basement_window_' + (i + 1), {
    face: w.face, plane: w.face === 'N' ? -0.08 : 47.78, at: w.at, y: (BLO + BHI) / 2,
  });
  glazing(g, 'basement_window_' + (i + 1), BW, BHI - BLO, 0, 0, 0, sashMat(2, 1, false, 1), true);
  casing(g, 'basement_window_' + (i + 1), BW, BHI - BLO, 0.25, false);
});


export { BF, BWIN, inBasement, int0 };
