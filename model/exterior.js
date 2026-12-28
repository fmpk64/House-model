// Exterior: the shell as built (shell.js), shutters, entry, garage door, rear slider, lanterns, a/c units.
import * as THREE from 'three';
import { FF, M, block, box, root } from './core.js';
import { lantern, opening, plane } from './exterior-parts.js';
import { SHUTTERS, addShell, barMesh } from './shell.js';

addShell('ext', root);
SHUTTERS.forEach(([x0, y0, z0, x1, y1, z1], i) => block('shutter_' + i, M.shutter, x0, x1, y0, y1, z0, z1));
// the porch and garage shed roof: height at a given z
const shedY = (z) => 10.75 + (36 - z) / 3;

/* ---- entry: door hinged on the east, a clear sidelight each side ---- */
const ENTRY_X = 30.75;
const entry = opening('front_entry', { face: 'S', plane: 31.0, at: ENTRY_X, y: FF + 3.4 });
box('front_door', M.door, 3.0, 6.8, 0.075, 0, 0, -0.16, entry);
[-2.125, 2.125].forEach((x, i) => { plane('front_door_sidelight_glass_' + i, M.glass, 0.67, 3.34, x, 1.25, -0.085, entry).userData.noAO = true; });
lantern('lantern_entry', 34.45, 8.1, 31.0);

/* ---- garage door: 16' wide, down to the lowered floor --------------- */
const GARAGE_FLOOR = -0.476;
block('garage_door', M.garage, 2.6, 18.6, GARAGE_FLOOR, 8.2, 34.8, 34.9);
lantern('lantern_garage', 10.6, 9.35, 35.05);

/* ---- rear slider: west sash fixed, east sash slides west behind it, 3 x 6 grilles ------------- */
const fd = new THREE.Group();
fd.name = 'rear_slider';
root.add(fd);
function sliderPanel(name, x0, x1, z) {
  const g = new THREE.Group();
  g.name = name;
  fd.add(g);
  const F = 0.24, T = 0.06, y0 = FF, y1 = FF + 7, list = [];
  const put = (a, b, ya, yb, d = 0.055) => list.push([a, b, ya, yb, z - d, z + d, [0, 1]]);
  put(x0, x0 + F, y0, y1); put(x1 - F, x1, y0, y1); put(x0, x1, y0, y0 + 0.36); put(x0, x1, y1 - F, y1);
  for (let i = 1; i < 3; i++) { const c = x0 + F + ((x1 - x0 - 2 * F) * i) / 3; put(c - T / 2, c + T / 2, y0 + 0.36, y1 - F, 0.02); }
  for (let j = 1; j < 6; j++) { const c = y0 + 0.36 + ((6.4) * j) / 6; put(x0 + F, x1 - F, c - T / 2, c + T / 2, 0.021); }
  const frame = barMesh(list, name + '_frame', M.sliderVinyl, g, 'out');
  const inner = barMesh(list, name + '_frame_room_side', M.sliderVinylIn, g, 'in');
  const gl = plane(name + '_glass', M.glass, x1 - x0 - 0.3, 6.7, (x0 + x1) / 2, FF + 3.5, z, g);
  gl.rotation.y = Math.PI;
  gl.userData.noAO = true;
  return { g, frame, inner, gl };
}
M.sliderVinyl = M.vinyl.clone();
M.sliderVinyl.name = 'frenchdoor';                 // walk.js lets you through this one
M.sliderVinylIn = M.vinylIn.clone();
M.sliderVinylIn.name = 'frenchdoor';
sliderPanel('rear_slider_fixed', 15.571, 18.621, -0.02);
const run = sliderPanel('rear_slider_panel', 18.57, 21.62, 0.12);
block('rear_slider_handle', M.vinyl, 21.4, 21.48, FF + 3.0, FF + 3.9, -0.02, 0.26, run.g);

block('rear_stoop_landing', M.concrete, 14.8, 22.2, -1, 1.75, -3.2, -0.02);
block('rear_stoop_step_1', M.concrete, 14.8, 22.2, -1, 1.15, -4.3, -3.2);
block('rear_stoop_step_2', M.concrete, 14.8, 22.2, -1, 0.55, -5.4, -4.3);

/* ---- egress well: 48" deep concrete box with a bluestone cap -------- */
{
  const x0 = 47.72, x1 = 51.72, z0 = 5.5, z1 = 10.5, w = 1.0, bot = -4.3, top = 0.215;
  block('egress_well_n', M.concrete, x0, x1, bot, top, z0, z0 + w);
  block('egress_well_s', M.concrete, x0, x1, bot, top, z1 - w, z1);
  block('egress_well_e', M.concrete, x1 - w, x1, bot, top, z0 + w, z1 - w);
  block('egress_well_floor', M.concrete, x0, x1 - w, bot, -3.69, z0 + w, z1 - w);
  M.bluestone = new THREE.MeshStandardMaterial({ name: 'bluestone', color: 0x7d868a, roughness: 0.85 });
  const o = 2 / 12, n = 1 / 12, t = top + 2.5 / 12;
  block('egress_cap_n', M.bluestone, x0, x1 + o, top, t, z0 - o, z0 + w + n);
  block('egress_cap_s', M.bluestone, x0, x1 + o, top, t, z1 - w - n, z1 + o);
  block('egress_cap_e', M.bluestone, x1 - w - n, x1 + o, top, t, z0 + w + n, z1 - w - n);
}

/* ---- two a/c condensers on the west side near the rear corner (survey) ------------------------ */
block('ac_pad', M.concrete, -2.2, -0.3, -0.6, 0.25, 1.4, 7.2);
[2.8, 5.8].forEach((z, i) => {
  box('ac_unit_' + (i + 1), M.metal, 2.0, 2.4, 2.4, -1.25, 0.25 + 1.2, z);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 24), M.dark);
  fan.name = 'ac_unit_' + (i + 1) + '_fan';
  fan.position.set(-1.25, 2.68, z);
  root.add(fan);
});

const overBasement = [];   // the shell's foundation is a skin, so nothing has to hide while you walk
export { ENTRY_X, GARAGE_FLOOR, entry, fd, overBasement, run, shedY };
