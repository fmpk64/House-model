// Interior doors (all floors), the front door and the rear slider.
import * as THREE from 'three';
import { addNormal } from '../normals.js';
import { canvasTex } from './textures.js';
import { M, box, int1, int2, root } from './core.js';
import { plane } from './exterior-parts.js';
import { entry, fd } from './exterior.js';
import { F1, F2 } from './interior-parts.js';
import { BF, int0 } from './basement.js';

/* ---- interior doors: two-panel white doors with black knobs and hinges (Mike's photo). The
 * panels are a painted texture with a normal map, not geometry. Each leaf hangs on a pivot at its
 * hinge; atmosphere.js opens and closes them (tap, or E / Space). Swings follow the floor plans where
 * they show an arc, otherwise into the room the door serves. ------------------------------------- */
function interiorDoorTex(knobOnLeft) {
  const tex = canvasTex(256, (ctx, w, h) => {
    if (!knobOnLeft) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.fillStyle = '#f4f4f1';
    ctx.fillRect(0, 0, w, h);
    // raised panel: a moulded frame (dark inner edge / light outer edge), a bevel, a flat field
    const panel = (x0, y0, x1, y1, f) => {
      const g = (c, x, y, ww, hh) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
      g('rgba(0,0,0,0.20)', x0, y0, x1 - x0, 3); g('rgba(0,0,0,0.20)', x0, y0, 3, y1 - y0);
      g('rgba(255,255,255,0.95)', x0, y1 - 3, x1 - x0, 3); g('rgba(255,255,255,0.95)', x1 - 3, y0, 3, y1 - y0);
      g('#ecece8', x0 + 3, y0 + 3, x1 - x0 - 6, y1 - y0 - 6);
      g('rgba(255,255,255,0.9)', x0 + 6, y0 + 6, x1 - x0 - 12, 2); g('rgba(255,255,255,0.9)', x0 + 6, y0 + 6, 2, y1 - y0 - 12);
      g('rgba(0,0,0,0.13)', x0 + 6, y1 - 8, x1 - x0 - 12, 2); g('rgba(0,0,0,0.13)', x1 - 8, y0 + 6, 2, y1 - y0 - 12);
      g('#f6f6f3', f[0], f[1], f[2] - f[0], f[3] - f[1]);
      g('rgba(0,0,0,0.10)', f[0], f[1], f[2] - f[0], 2); g('rgba(0,0,0,0.10)', f[0], f[1], 2, f[3] - f[1]);
    };
    panel(49, 44, 207, 365, [63, 60, 193, 351]);
    panel(64, 418, 199, 584, [77, 431, 186, 571]);
    // knob on a round rose, black (oil-rubbed bronze)
    ctx.fillStyle = '#26221f';
    ctx.beginPath(); ctx.arc(30, 393, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b3530';
    ctx.beginPath(); ctx.arc(30, 393, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(27, 389, 3, 0, Math.PI * 2); ctx.fill();
    // three black hinges along the hinge edge
    ctx.fillStyle = '#211e1b';
    [[60, 24], [352, 24], [556, 24]].forEach(([y, hh]) => ctx.fillRect(w - 6, y, 6, hh));
  }, { h: 640, name: knobOnLeft ? 'interior_door_knob_left' : 'interior_door_knob_right' });
  return tex;
}
const idoorTexL = interiorDoorTex(true), idoorTexR = interiorDoorTex(false);
M.idoorL = new THREE.MeshStandardMaterial({ name: 'interiordoor', color: 0xffffff, map: idoorTexL, roughness: 0.45 });
M.idoorR = new THREE.MeshStandardMaterial({ name: 'interiordoor', color: 0xffffff, map: idoorTexR, roughness: 0.45 });
addNormal(M.idoorL, idoorTexL, 2.5);
addNormal(M.idoorR, idoorTexR, 2.5);
M.idoorEdge = new THREE.MeshStandardMaterial({ name: 'interiordoor', color: 0xf1f1ee, roughness: 0.5 });
const interiorDoors = [];
/**
 * parent, name; axis/c0/c1 as in wall(); the opening runs a..b along the wall from lo to hi;
 * swing: +1 opens toward the c1 side, -1 toward c0; hinge: 'a' or 'b' end.
 */
function interiorDoor(parent, name, axis, c0, c1, a, b, lo, hi, swing, hinge) {
  const w = b - a - 0.06, h = hi - lo - 0.04, t = 0.12, m = (c0 + c1) / 2;
  // leaf extends along the pivot's +x; its +z face shows the knob on its right (the latch edge)
  const geo = new THREE.BoxGeometry(w, h, t);
  geo.translate(w / 2, h / 2, 0);
  const leaf = new THREE.Mesh(geo, [M.idoorEdge, M.idoorEdge, M.idoorEdge, M.idoorEdge, M.idoorR, M.idoorL]);
  leaf.name = name + '_leaf';
  leaf.castShadow = true; leaf.receiveShadow = true;
  const pivot = new THREE.Group();
  pivot.name = name + '_pivot';
  const s = hinge === 'a' ? a + 0.03 : b - 0.03;
  const yaw = axis === 'x' ? (hinge === 'a' ? 0 : Math.PI) : (hinge === 'a' ? -Math.PI / 2 : Math.PI / 2);
  if (axis === 'x') pivot.position.set(s, lo + 0.02, m); else pivot.position.set(m, lo + 0.02, s);
  pivot.rotation.y = yaw;
  pivot.add(leaf);
  parent.add(pivot);
  // which way is "open": the sign of the extra turn that moves the leaf toward the swing side
  const test = (sign) => {
    const ang = yaw + sign * Math.PI / 2;
    const dx = Math.cos(ang), dz = -Math.sin(ang);
    return (axis === 'x' ? dz : dx) * swing > 0;
  };
  const openSign = test(1) ? 1 : -1;
  const door = { name, pivot, leaf, closedYaw: yaw, openYaw: yaw + openSign * THREE.MathUtils.degToRad(95), t: 0, target: 0 };
  pivot.userData.door = door;
  leaf.userData.door = door;
  interiorDoors.push(door);
  return door;
}
// first floor (cased doorways in wall(): garage_side, laundry_foyer, powder_rear)
interiorDoor(int1, 'f1_door_garage', 'z', 20.2, 20.6, 18.8, 21.4, F1, 9.0, 1, 'a');
interiorDoor(int1, 'f1_door_laundry', 'z', 26.3, 26.7, 19.0, 21.8, F1, 9.0, -1, 'a');
interiorDoor(int1, 'f1_door_powder', 'x', 29.4, 29.8, 23.4, 25.6, F1, 9.0, -1, 'a');
interiorDoor(int1, 'f1_door_basement', 'x', 14.2, 14.6, 31.5, 34.3, F1, 9.0, 1, 'a');   // opens into the hall, not over the stair
// second floor (from the plan's arcs)
interiorDoor(int2, 'f2_door_rear_bedroom_w', 'z', 26.0, 26.45, 12.6, 14.9, F2, 18.0, -1, 'a');
interiorDoor(int2, 'f2_door_master', 'z', 26.0, 26.45, 16.8, 19.2, F2, 18.0, -1, 'b');
interiorDoor(int2, 'f2_door_hall_bath', 'x', 11.0, 11.4, 28.6, 31.0, F2, 18.0, -1, 'b');
interiorDoor(int2, 'f2_door_rear_bedroom_e', 'x', 11.7, 12.1, 35.4, 37.8, F2, 18.0, -1, 'a');
interiorDoor(int2, 'f2_door_front_bedroom', 'x', 16.3, 16.7, 35.4, 37.9, F2, 18.0, 1, 'a');
interiorDoor(int2, 'f2_door_master_closet', 'z', 12.0, 12.4, 17.8, 20.2, F2, 18.0, -1, 'a');
interiorDoor(int2, 'f2_door_master_bath', 'z', 12.0, 12.4, 23.5, 26.0, F2, 18.0, -1, 'a');
interiorDoor(int2, 'f2_door_toilet', 'x', 18.0, 18.4, 2.4, 4.6, F2, 18.0, -1, 'b');
// basement
interiorDoor(int0, 'b_door_utility', 'z', 9.3, 9.7, 10.2, 12.8, BF, BF + 6.8, -1, 'a');
interiorDoor(int0, 'b_door_storage', 'x', 14.3, 14.7, 27.6, 30.2, BF, BF + 6.8, -1, 'b');
interiorDoor(int0, 'b_door_storage_stair', 'z', 30.7, 31.1, 26.4, 29.0, BF, BF + 6.8, -1, 'b');   // swings into the storage room

// front door: hinged on the west (knob on the east), swings in. The outside (in the shell) and the
// inside face (in the first-floor rooms) turn together about the same hinge line.
{
  root.updateMatrixWorld(true);
  const outer = root.getObjectByName('front_door'), inner = int1.getObjectByName('f1_entry_door');
  if (outer && inner) {
    const pOut = new THREE.Group(); pOut.name = 'front_door_pivot';
    pOut.position.set(-1.5, 0, 0);
    entry.add(pOut); pOut.updateMatrixWorld(true); pOut.attach(outer);
    const pIn = new THREE.Group(); pIn.name = 'f1_entry_door_pivot';
    pIn.position.set(28.5, 0, 31.0);
    int1.add(pIn); pIn.updateMatrixWorld(true); pIn.attach(inner);
    const d = { name: 'front_door', pivot: pOut, pivots: [pOut, pIn], leaf: outer, leaves: [outer, inner], closedYaw: 0, openYaw: THREE.MathUtils.degToRad(95), t: 0, target: 0 };
    outer.userData.door = inner.userData.door = d;
    interiorDoors.push(d);
  }
}
// rear patio door: a two-panel slider (Mike). The east panel is fixed on the outer track; the west
// panel runs on the inner track and slides open behind it.
{
  ['rear_french_door_glass', 'rear_french_door_sash'].forEach((n) => { const o = fd.getObjectByName(n); if (o) fd.remove(o); });
  const sliderTex = (handle) => canvasTex(256, (ctx, w, h) => {
    ctx.fillStyle = '#f7f6f2';
    ctx.fillRect(0, 0, w, h);
    const f = 18;
    ctx.clearRect(f, f, w - 2 * f, h - 2 * f - 10);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(f - 3, f - 3, w - 2 * f + 6, 3); ctx.fillRect(f - 3, f - 3, 3, h - 2 * f - 4);
    if (handle) { ctx.fillStyle = '#2a2826'; ctx.fillRect(5, h * 0.47, 8, h * 0.11); }
  }, { h: 640, name: 'slider_door_' + (handle ? 'handle' : 'plain') });
  const mat = (handle) => new THREE.MeshStandardMaterial({ name: 'frenchdoor', color: 0xffffff, map: sliderTex(handle), alphaTest: 0.5, roughness: 0.45, side: THREE.DoubleSide });
  const panel = (name, x, z, m) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, 0, z);
    fd.add(g);
    plane(name + '_glass', M.glass, 2.95, 7.0, 0, 0, 0, g).userData.noAO = true;
    plane(name + '_frame', m, 3.05, 7.0, 0, 0, 0.02, g);
    return g;
  };
  // fd faces north: its local +x is west, local -z is indoors
  panel('rear_slider_fixed', -1.5, 0.075, mat(false));
  const run = panel('rear_slider_panel', 1.5, -0.06, mat(true));
  const glass = run.getObjectByName('rear_slider_panel_glass'), frame = run.getObjectByName('rear_slider_panel_frame');
  const d = { name: 'rear_slider', slide: true, pivot: run, leaf: frame, leaves: [frame, glass], closedX: 1.5, openX: -1.3, t: 0, target: 0 };
  frame.userData.door = glass.userData.door = d;
  interiorDoors.push(d);
  box('rear_slider_track', M.trim, 6.0, 0.08, 0.32, 0, -3.5, 0.0, fd);
}


export { interiorDoors };
