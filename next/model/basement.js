// Basement structure: slab, floors, foundation walls, partitions, stair, ceiling, labels, windows.
import * as THREE from 'three';
import { M, block, plan } from './core.js';
import { addShell } from './shell.js';
import { F1, label, stair } from './interior-parts.js';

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
// basement windows (in wells): north wall of the utility room, one on the east wall; the egress window has its own well (exterior.js)
const BWIN = [
  { face: 'N', at: 5.2 }, { face: 'E', at: 25.0 },
];

addShell('int0', int0, { concrete: M.porch });

// stair up to the first-floor hall (rises north, under the main stair)
stair(int0, 'b_stair', 31.1, 34.7, 25, 14.7, BF, F1, 14);
block('b_stairwell_w', M.paint, 30.7, 31.1, BTOP, F1 - 0.1, 14.3, 25, int0);
block('b_stairwell_e', M.paint, 34.7, 35.1, BTOP, F1 - 0.1, 14.3, 25, int0);
block('b_stairwell_head', M.paint, 31.1, 34.7, BTOP, F1 - 0.1, 14.3, 14.7, int0);
// the sloped underside of the main stair, over the basement stair (faces down only, so the
// cut-away view from above still sees in)
{
  const z0 = 14.44, y0 = 10.11, z1 = 24.66, y1 = 1.25, L = Math.hypot(z1 - z0, y1 - y0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, L), M.paint);
  m.name = 'b_stair_soffit';
  m.rotation.x = Math.PI / 2 + Math.atan2(y0 - y1, z1 - z0);
  m.position.set(32.9, (y0 + y1) / 2, (z0 + z1) / 2);
  m.receiveShadow = true;
  int0.add(m);
}

const LB = BF + 6.8;
label(int0, 'b_utility', 'Utility Room', '', 4.8, LB, 5.0, 0.8);
label(int0, 'b_den', 'Den', '', 24.0, LB, 7.5);
label(int0, 'b_den_carpet', 'Den', '', 41.0, LB, 22.0);
label(int0, 'b_storage', 'Storage', '', 26.0, LB, 22.5, 0.85);

export { BF, BWIN, inBasement, int0 };
