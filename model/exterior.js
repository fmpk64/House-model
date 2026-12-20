// Exterior: siding shell blocks, roofs, porch, doors, windows, corner boards, site details.
import * as THREE from 'three';
import { FDN, FF, H1, H2, M, PLATE1, PLATE2, block, box, gablePanel, grade, prismX, rakeBoard, root, slab } from './core.js';
import { OPENINGS, buildShell, casing, corner, downspout, eaveTrim, gableRoof, glazing, lantern, opening, shellBlock, win } from './exterior-parts.js';

/* ---- first floor -------------------------------------------------- */
// A: garage (front-west), family room (rear-west), laundry + powder room
// solid foundation blocks. Over the basement they are hidden while you walk (you'd be inside them);
// the basement's own concrete walls stand in their outer faces then.
block('foundation_garage', M.concrete, -0.08, 20.4, -7, FDN, 14.5, 35.08);
const overBasement = [
  block('foundation_family', M.concrete, -0.08, 20.4, -7, FDN, -0.08, 14.5),
  block('foundation_laundry_wing', M.concrete, 20.4, 26.5, -7, FDN, -0.08, 35.08),
  block('foundation_kitchen_foyer', M.concrete, 26.5, 35.1, -7, FDN, -0.08, 31.08),
  block('foundation_living_dining', M.concrete, 35.1, 47.78, -7, FDN, 1.92, 31.08),
];
shellBlock('wall_1f_garage_wing', 0, 26.5, FDN, PLATE1, 0, 35);
shellBlock('wall_1f_kitchen_foyer', 26.5, 35.1, FDN, PLATE1, 0, 31);
shellBlock('wall_1f_living_dining', 35.1, 47.7, FDN, PLATE1, 2, 31);

/* ---- second floor ------------------------------------------------- */
shellBlock('wall_2f_rear', 15, 47.7, PLATE1, PLATE2, 0, 15.1);          // bedroom, bath, bedroom
shellBlock('wall_2f_master_bath', 0, 15, PLATE1, PLATE2, 15.1, 29);     // over the garage
shellBlock('wall_2f_master', 15, 26, PLATE1, PLATE2, 15.1, 32.4);       // front bay, lower gable
shellBlock('wall_2f_hall', 26, 33.6, PLATE1, PLATE2, 15.1, 31);         // front bay, open stair hall
shellBlock('wall_2f_front_bedroom', 33.6, 47.7, PLATE1, PLATE2, 15.1, 29);
// cantilever over the dining room: 2' overhang at the rear
block('cantilever_soffit', M.soffit, 35.1, 47.7, PLATE1 - 0.12, PLATE1 + 0.02, -0.02, 2.0);

/* ---- roofs -------------------------------------------------------- */
// main side gable, ridge east-west, gable end on the east and a stepped gable on the west
const mainR = gableRoof('roof_main', {
  axis: 'x', uL: 0, yL: PLATE2, uH: 29, yH: PLATE2, pitchL: 8 / 12, oh: 1.0,
  rangeL: [14.5, 48.4], rangeH: [15.0, 48.4],
  rakes: { L: [true, true], H: [false, true] }, gutterL: true, gutterH: true,
  // over the front bay (x 15-33.6) the bay rooms run out past this eave line: stop the slope at
  // the wall and keep the fascia and gutter only along the front bedroom
  hStop: [15.0, 33.6], eaveH: [33.6, 48.4],
});
// west section: lower ridge; long catslide slope down over the one-storey family room
const westR = gableRoof('roof_west_catslide', {
  axis: 'x', uL: 0, yL: PLATE1, uH: 29, yH: PLATE2, pitchL: 8 / 12, oh: 1.0,
  range: [-0.7, 15.0], rakes: { L: [true, false], H: [true, false] }, gutterL: true, gutterH: true,
});
// front bay: tall 12/12 cross gable across the whole bay…
const bigR = gableRoof('roof_front_gable_upper', {
  axis: 'z', uL: 15, yL: PLATE2, uH: 33.6, yH: PLATE2, pitchL: 1, oh: 0.25,
  range: [15.0, 32.05], rakes: { L: [false, true], H: [false, true] }, hExt: true, rakeOH: 1.05,
  // west eave only in front of the master bath wall (z > 29); behind it the slope dies into the
  // catslide roof, and a fascia there hung down into the master bath. It runs on to the front of
  // the lower gable, whose west slope continues this one in the same plane (Mike: one surface).
  eaveL: [29.0, 33.45],
  // so the front rake on that side only shows above the lower gable's ridge
  rakeFrom: { L_b: 20.5 },
});
// …and a smaller gable stacked in front of it over the master bedroom
const smallR = gableRoof('roof_front_gable_lower', {
  // west slope in the upper gable's plane, starting where that one ends (no overlap, so no
  // shimmer, and one continuous shingle surface); its eave is the upper gable's, run on
  axis: 'z', uL: 15, yL: PLATE2, uH: 26, yH: PLATE2, pitchL: 1, oh: 0.25,
  // east side: no overhang or gutter; that slope sheds straight onto the upper pent roof, which
  // runs in under it, so the corner closes without a dangling eave
  ohH: 0, gutterH: false,
  rangeL: [32.05, 33.45], rangeH: [31.0, 33.45], eaveH: [32.05, 33.45], noEaveL: true,
  rakes: { L: [false, true], H: [false, true] }, hExt: true, rakeOH: 1.05,
});
// pent roofs across the foot of each front gable (photo + aerial): a short 5/12 strip of shingles
// with its own fascia, soffit and gutter, the gable's rakes dying onto it
function pentRoof(name, x0, x1, zWall, yEdge, depth) {
  const yo = yEdge, yWall = yEdge + depth * 5 / 12;
  slab(root, name, x0, x1, zWall + depth, yo, zWall, yWall);
  eaveTrim(root, name + '_eave', x0, x1, zWall, zWall + depth, yo, 1, true);
}
// edge height = where each gable's side eave ends (plate + heel - pitch x overhang), so the eave
// line runs unbroken round the corner; the upper pent starts clear of the lower gable's side gutter
// (0.03' lower than the gable eave so the fascias, soffits and gutters that meet at the corners
// never share a face)
pentRoof('roof_pent_front_upper', 26.06, 33.85, 31.0, PLATE2 + 0.35 - 0.25 - 0.03, 1.05);
pentRoof('roof_pent_front_lower', 14.75, 26.0, 32.4, PLATE2 + 0.35 - 0.25 - 0.03, 1.05);
// closure board where the lower pent stops against the east side of the small gable: covers the
// pent's cut end and the foot of the gable's east slope, flush with the bay's side wall
block('roof_pent_front_lower_end_board', M.trim, 26.0, 26.26, PLATE2 - 0.53, PLATE2 + 0.37, 32.4, 33.56);

// lower shed roof: one run across the garage front and the covered porch (4/12)
const shedY = (z) => 10.75 + (36 - z) / 3;
slab(root, 'roof_porch_garage', -0.7, 48.4, 36, shedY(36), 28.8, shedY(28.8));
eaveTrim(root, 'roof_porch_garage_eave', -0.7, 48.4, 34.9, 36, shedY(36), 1, true);
rakeBoard(root, 'roof_porch_garage_rake_w', -0.7, -1, 36, shedY(36), 29, shedY(29));
rakeBoard(root, 'roof_porch_garage_rake_e', 48.4, 1, 36, shedY(36), 29, shedY(29));
// close the space under the shed roof
prismX('shed_fill_garage', M.siding, [[29, PLATE1], [35, PLATE1], [35, shedY(35) - 0.36], [29, shedY(29) - 0.36]], 0, 26.5);
prismX('shed_fill_porch', M.siding, [[29, PLATE1], [31, PLATE1], [31, shedY(31) - 0.36], [29, shedY(29) - 0.36]], 26.5, 47.7);
prismX('porch_end_board', M.trim, [[31, 10.15], [36, 10.15], [36, shedY(36) - 0.12], [31, shedY(31) - 0.12]], 47.7, 47.95);

// gable-end walls above the plates
gablePanel('gable_main_east', 'x', 47.7, 1, [[0, PLATE2], [mainR.ur, mainR.yr - 0.4], [29, PLATE2]]);
gablePanel('gable_main_west', 'x', 15.0, -1, [[0, PLATE2], [mainR.ur, mainR.yr - 0.4], [29, PLATE2]]);
gablePanel('gable_west', 'x', 0, -1, [[0, PLATE1], [westR.ur, westR.yr - 0.4], [29, PLATE2], [15.1, PLATE2], [15.1, PLATE1]]);
gablePanel('gable_front_upper', 'z', 31.0, 1, [[15, PLATE2], [bigR.ur, bigR.yr - 0.45], [33.6, PLATE2]]);
gablePanel('gable_front_lower', 'z', 32.4, 1, [[15, PLATE2], [smallR.ur, smallR.yr - 0.45], [26, PLATE2]]);

/* ---- covered front porch ------------------------------------------ */
block('porch_floor', M.porch, 26.5, 47.75, 1.75, 2.0, 31, 35.1);
block('porch_skirt_front', M.trim, 26.5, 47.75, -1.2, 1.75, 34.85, 35.05);
block('porch_skirt_east', M.trim, 47.55, 47.75, -1.2, 1.75, 31, 34.85);
block('porch_ceiling', M.soffit, 26.5, 47.7, 10.15, 10.25, 31.0, 33.85);
block('porch_beam', M.trim, 26.5, 47.9, 9.35, 10.25, 33.85, 34.9);   // stops short of the end board
[34.0, 47.0].forEach((x, i) => {
  const n = 'porch_column_' + (i + 1);
  box(n + '_base', M.trim, 1.05, 0.45, 1.05, x, 2.225, 34.37);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 6.6, 28), M.trim);
  shaft.name = n + '_shaft';
  shaft.position.set(x, 2.45 + 3.3, 34.37);
  root.add(shaft);
  box(n + '_cap', M.trim, 1.0, 0.3, 1.0, x, 9.2, 34.37);
});
// three painted steps up to the porch, centred on the door
[1.4, 0.8, 0.2].forEach((top, i) => {
  block('front_step_' + (i + 1), M.trim, 27.4, 32.6, -1.5, top - 0.08, 35 + i, 36 + i);
  block('front_step_tread_' + (i + 1), M.porch, 27.3, 32.7, top - 0.08, top, 35 + i, 36.08 + i);
});

/* ---- doors -------------------------------------------------------- */
// entry: six-panel door with two gridded sidelights
const entry = opening('front_entry', { face: 'S', plane: 31.0, at: 30.0, y: FF + 3.4 });
box('front_door', M.door, 3.0, 6.8, 0.15, 0, 0, 0.0, entry);
box('front_door_post_l', M.trim, 0.2, 6.8, 0.14, -1.6, 0, 0.02, entry);
box('front_door_post_r', M.trim, 0.2, 6.8, 0.14, 1.6, 0, 0.02, entry);
glazing(entry, 'front_door_sidelight_l', 1.05, 6.8, -2.225, 0, 0, M.sidelight);
OPENINGS.push({ face: 'S', plane: 31.0, at: 30.0, y: FF + 3.4, w: 3.0, h: 6.8 },   // the door opens, so the shell needs its hole
  { face: 'S', plane: 31.0, at: 30.0 - 2.225, y: FF + 3.4, w: 1.05, h: 6.8 },
  { face: 'S', plane: 31.0, at: 30.0 + 2.225, y: FF + 3.4, w: 1.05, h: 6.8 });
glazing(entry, 'front_door_sidelight_r', 1.05, 6.8, 2.225, 0, 0, M.sidelight);
casing(entry, 'front_entry', 5.5, 6.8, 0.45, false);
box('front_entry_threshold', M.trim, 5.6, 0.1, 0.5, 0, -3.45, 0.2, entry);
lantern('lantern_entry', 33.7, 7.9, 31.0);

// 16' x 8' garage door
const gd = opening('garage', { face: 'S', plane: 35.0, at: 10.6, y: 4.15 });
box('garage_door', M.garage, 16.0, 8.0, 0.2, 0, 0, 0.06, gd);
casing(gd, 'garage_door', 16.0, 8.0, 0.45, false);
lantern('lantern_garage', 10.6, 9.2, 35.0);

// rear: double French door to the patio
const fd = opening('rear_french_door', { face: 'N', plane: 0, at: 19.5, y: FF + 3.5 });
glazing(fd, 'rear_french_door', 6.0, 7.0, 0, 0, 0, M.french);
OPENINGS.push({ face: 'N', plane: 0, at: 19.5, y: FF + 3.5, w: 6.0, h: 7.0 });
casing(fd, 'rear_french_door', 6.0, 7.0, 0.4, false);
box('rear_french_door_sill', M.trim, 6.9, 0.12, 0.5, 0, -3.56, 0.18, fd);
block('rear_stoop_landing', M.concrete, 15.8, 23.2, -1, 1.75, -3.2, 0);
block('rear_stoop_step_1', M.concrete, 15.8, 23.2, -1, 1.15, -4.3, -3.2);
block('rear_stoop_step_2', M.concrete, 15.8, 23.2, -1, 0.55, -5.4, -4.3);

/* ---- windows ------------------------------------------------------ */
// front (south): shutters on every front window, as built
win('win_front_master_bath', { face: 'S', plane: 29, at: 8.9, y: H2 - 2.2, w: 2.6, h: 4.4, shutters: true });
win('win_front_master', { face: 'S', plane: 32.4, at: 20.5, y: H2 - 2.3, w: 5.2, h: 4.6, units: 2, shutters: true });
win('win_front_hall', { face: 'S', plane: 31, at: 29.6, y: H2 - 2.3, w: 4.2, h: 4.6, units: 2, shutters: true, sw: 0.95 });
win('win_front_bedroom', { face: 'S', plane: 29, at: 40.6, y: H2 - 2.3, w: 5.2, h: 4.6, units: 2, shutters: true });
win('win_front_powder', { face: 'S', plane: 35, at: 23.3, y: H1 - 1.5, w: 2.3, h: 3.0, shutters: true, sw: 1.0 });
win('win_front_living', { face: 'S', plane: 31, at: 41.0, y: H1 - 2.3, w: 5.4, h: 4.6, units: 2, shutters: true });
// rear (north)
win('win_rear_bedroom_ne', { face: 'N', plane: 0, at: 42.0, y: H2 - 2.3, w: 5.0, h: 4.6, units: 2 });
win('win_rear_bath', { face: 'N', plane: 0, at: 32.2, y: H2 - 1.3, w: 2.0, h: 2.6, cols: 2, rows: 1 });
win('win_rear_bedroom_nw', { face: 'N', plane: 0, at: 21.5, y: H2 - 2.3, w: 5.2, h: 4.6, units: 2 });
win('win_rear_kitchen', { face: 'N', plane: 0, at: 29.8, y: H1 - 1.6, w: 2.4, h: 3.2 });
win('win_rear_dining', { face: 'N', plane: 2, at: 41.3, y: H1 - 2.3, w: 5.0, h: 4.6, units: 2 });
win('win_rear_family', { face: 'N', plane: 0, at: 7.2, y: H1 - 2.4, w: 5.6, h: 4.8, units: 2 });
// east gable wall: one bedroom window; west: master-bath toilet room
win('win_east_bedroom', { face: 'E', plane: 47.7, at: 20.5, y: H2 - 2.0, w: 2.5, h: 4.0 });
win('win_west_bath', { face: 'W', plane: 0, at: 17.0, y: H2 - 1.2, w: 1.8, h: 2.4, cols: 1, rows: 2 });

buildShell();

/* ---- corner boards, gutters, downspouts ---------------------------- */
corner('corner_1f_sw', 0, 35, -1, 1, FDN, PLATE1);
corner('corner_1f_nw', 0, 0, -1, -1, FDN, PLATE1);
corner('corner_1f_garage_e', 26.5, 35, 1, 1, FDN, PLATE1);
corner('corner_1f_kitchen_ne', 35.1, 0, 1, -1, FDN, PLATE1);
corner('corner_1f_dining_ne', 47.7, 2, 1, -1, FDN, PLATE1);
corner('corner_1f_living_se', 47.7, 31, 1, 1, FDN, PLATE1);
corner('corner_2f_ne', 47.7, 0, 1, -1, PLATE1, PLATE2);
corner('corner_2f_nw', 15, 0, -1, -1, PLATE1, PLATE2);
corner('corner_2f_se', 47.7, 29, 1, 1, 12.8, PLATE2);
corner('corner_2f_sw', 0, 29, -1, 1, 12.8, PLATE2);
corner('corner_2f_master_sw', 15, 32.4, -1, 1, 12.0, PLATE2);
corner('corner_2f_master_se', 26, 32.4, 1, 1, 12.0, PLATE2);
corner('corner_2f_hall_se', 33.6, 31, 1, 1, 12.5, PLATE2);

downspout('downspout_rear_ne', 47.88, 2.3, -1.3, grade(47.88, 2.3) + 0.15, 18.0, 18.58);
downspout('downspout_rear_nw', 0.6, -0.2, -1.3, grade(0.6, -0.2) + 0.15, 9.2, 9.78);
downspout('downspout_front_sw', 0.6, 35.2, 36.3, grade(0.6, 35.2) + 0.3, 9.85, 10.45);
downspout('downspout_front_se', 47.9, 35.15, 36.3, grade(47.9, 35.15) + 0.15, 9.85, 10.45);
downspout('downspout_upper_se', 47.4, 29.2, 30.3, shedY(29.2) + 0.05, 18.0, 18.58);
downspout('downspout_upper_sw', 0.4, 29.2, 30.3, shedY(29.2) + 0.05, 18.0, 18.58);

/* ---- site details -------------------------------------------------- */
// two a/c condensers on the west side near the rear corner (survey)
block('ac_pad', M.concrete, -2.2, -0.3, -0.6, 0.25, 1.4, 7.2);
[2.8, 5.8].forEach((z, i) => {
  box('ac_unit_' + (i + 1), M.metal, 2.0, 2.4, 2.4, -1.25, 0.25 + 1.2, z);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 24), M.dark);
  fan.name = 'ac_unit_' + (i + 1) + '_fan';
  fan.position.set(-1.25, 2.68, z);
  root.add(fan);
});
// foundation vents on the east side
[8, 20].forEach((z, i) => box('foundation_vent_e' + (i + 1), M.dark, 0.06, 0.5, 1.3, 47.81, 0.75, z));
// plumbing vents on the rear slopes
[
  ['vent_pipe_1', 23, 6, 19.55 + (2 / 3) * 6],
  ['vent_pipe_2', 31, 9, 19.55 + (2 / 3) * 9],
  ['vent_pipe_3', 6, 9, 10.75 + (2 / 3) * 9],
].forEach(([n, x, z, y]) => {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.6, 16), M.metal);
  p.name = n;
  p.position.set(x, y + 0.5, z);
  root.add(p);
});


export { entry, fd, overBasement, shedY };
