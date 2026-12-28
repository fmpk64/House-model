// Second floor furniture and fixtures: hall bath, master bath.
import * as THREE from 'three';
import { M, block, int2 } from './core.js';
import { F2, skin, toilet, vanity } from './interior-parts.js';

// hall bath: tub, toilet, white vanity with a beige quartz top and wide mirror
block('f2_bath_tub', M.porcelain, 32.3, 34.6, F2, F2 + 1.8, 0.45, 5.4, int2);
block('f2_bath_tub_basin', M.tubInner, 32.65, 34.25, F2 + 1.8, F2 + 1.82, 0.8, 5.05, int2);
skin(int2, 'f2_bath_tub_tile', M.showerTile, 2, 'x', 0.45, 1, 32.3, 34.6, F2, F2 + 7.0);
toilet(int2, 'f2_bath_toilet', 26.45, 2.2, 1, F2);
vanity(int2, 'f2_bath_vanity', 26.45, 28.3, 6.5, 10.5, F2, { top: M.beigeTop, mirror: true });

// master bath: toilet room, espresso double vanity with granite top and mirrors,
// tiled shower with sliding glass doors, freestanding tub at the window
toilet(int2, 'f2_master_toilet', 0.45, 16.6, 1, F2);
vanity(int2, 'f2_master_vanity', 0.45, 2.6, 18.5, 22.0, F2, { sinks: 2, cab: M.espresso, top: M.granite, mirror: true });
block('f2_master_shower_pan', M.porcelain, 0.45, 4.6, F2, F2 + 0.3, 25.4, 28.55, int2);
skin(int2, 'f2_master_shower_tile_w', M.showerTile, 2, 'z', 0.45, 1, 25.4, 28.55, F2, F2 + 7.2);
skin(int2, 'f2_master_shower_tile_s', M.showerTile, 2, 'x', 28.55, -1, 0.45, 4.6, F2, F2 + 7.2);
block('f2_master_shower_glass_a', M.pane, 0.45, 2.7, F2 + 0.3, F2 + 6.7, 25.36, 25.41, int2);
block('f2_master_shower_glass_b', M.pane, 2.35, 4.6, F2 + 0.3, F2 + 6.7, 25.43, 25.48, int2);
block('f2_master_shower_track', M.chrome, 0.45, 4.6, F2 + 6.7, F2 + 6.82, 25.34, 25.5, int2);
block('f2_master_shower_handle', M.chrome, 2.2, 2.3, F2 + 3.3, F2 + 4.6, 25.3, 25.34, int2);
const tubOuter = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.82, 1.9, 40), M.porcelain);
tubOuter.name = 'f2_master_tub';
tubOuter.scale.set(2.55, 1, 1.3);
tubOuter.position.set(8.8, F2 + 0.95, 26.95);
int2.add(tubOuter);
const tubIn = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.04, 40), M.tubInner);
tubIn.name = 'f2_master_tub_basin';
tubIn.scale.set(2.55, 1, 1.3);
tubIn.position.set(8.8, F2 + 1.91, 26.95);
int2.add(tubIn);

