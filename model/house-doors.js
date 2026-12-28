// Interior doors (all floors), the front door and the rear slider.
import * as THREE from 'three';
import { addNormal } from '../normals.js';
import { canvasTex } from './textures.js';
import { M, int1, int2, root } from './core.js';
import { ENTRY_X, entry, run } from './exterior.js';
import { int0 } from './basement.js';
import { DOORS } from './shell.js';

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
const idoorTex = interiorDoorTex(false);
M.idoor = new THREE.MeshStandardMaterial({ name: 'interiordoor', color: 0xffffff, map: idoorTex, roughness: 0.45 });
addNormal(M.idoor, idoorTex, 2.5);
const interiorDoors = [];
// One mesh and one material per leaf: the knob side is painted on both faces, the edges sample a
// plain white spot of the same texture.
function leafGeometry(w, h, t) {
  const g = new THREE.BoxGeometry(w, h, t);
  g.translate(w / 2, h / 2, 0);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, p.getX(i) / w, p.getY(i) / h);
    else uv.setXY(i, 0.5, 0.39);
  }
  return g;
}
/* Every leaf as built (shell.json): name, floor, wall axis, hinge x / floor y / hinge z, which way the
 * leaf runs along the wall, its width, which side it opens to, and how far. */
const FLOORS = [int0, int1, int2];
const LEAF_H = 6.76;
const byName = new Map();
for (const [label, floor, axis, x, y, z, along, width, swing, deg] of DOORS) {
  const pair = / [AB]$/.test(label) && DOORS.find((d) => d[0] !== label && d[0].slice(0, -1) === label.slice(0, -1));
  const w = pair ? Math.abs((axis === 'x' ? pair[3] - x : pair[5] - z)) / 2 - 0.01 : label === 'F1 Door Garage' ? 2.6 : width;
  const name = label.toLowerCase().replace(/ /g, '_');
  const leaf = new THREE.Mesh(leafGeometry(w, LEAF_H, 0.12), M.idoor);
  leaf.name = name + '_leaf';
  leaf.userData.fixed = true;
  leaf.castShadow = leaf.receiveShadow = true;
  const pivot = new THREE.Group();
  pivot.name = name + '_pivot';
  pivot.position.set(x, y, z);
  const yaw = axis === 'x' ? (along > 0 ? 0 : Math.PI) : (along > 0 ? -Math.PI / 2 : Math.PI / 2);
  pivot.rotation.y = yaw;
  pivot.add(leaf);
  FLOORS[floor].add(pivot);
  // the sign of the turn that takes the leaf toward the side it opens to
  const ang = yaw + Math.PI / 2, toward = (axis === 'x' ? -Math.sin(ang) : Math.cos(ang)) * swing > 0;
  const door = { name, pivot, leaf, closedYaw: yaw, openYaw: yaw + (toward ? 1 : -1) * THREE.MathUtils.degToRad(deg), t: 0, target: 0 };
  pivot.userData.door = leaf.userData.door = door;
  interiorDoors.push(door);
  byName.set(label, door);
  if (pair && byName.has(pair[0])) { door.partner = byName.get(pair[0]); door.partner.partner = door; }   // double doors open together
}

// front door: hinged on the east (knob on the west), swings in. The outside (in the shell) and the
// inside face (in the first-floor rooms) turn together about the same hinge line.
{
  root.updateMatrixWorld(true);
  const outer = root.getObjectByName('front_door'), inner = int1.getObjectByName('f1_entry_door');
  const uv = outer.geometry.attributes.uv, n = outer.geometry.attributes.normal;
  for (let i = 0; i < uv.count; i++) if (n.getZ(i) > 0.5) uv.setX(i, 1 - uv.getX(i));
  const pOut = new THREE.Group(); pOut.name = 'front_door_pivot';
  pOut.position.set(1.5, 0, -0.2);
  entry.add(pOut); pOut.updateMatrixWorld(true); pOut.attach(outer);
  const pIn = new THREE.Group(); pIn.name = 'f1_entry_door_pivot';
  pIn.position.set(ENTRY_X + 1.5, 0, 30.8);
  int1.add(pIn); pIn.updateMatrixWorld(true); pIn.attach(inner);
  const d = { name: 'front_door', pivot: pOut, pivots: [pOut, pIn], leaf: outer, leaves: [outer, inner], closedYaw: 0, openYaw: -THREE.MathUtils.degToRad(95), t: 0, target: 0 };
  outer.userData.door = inner.userData.door = d;
  interiorDoors.push(d);
}
// rear slider: the east sash runs west behind the fixed one
{
  const d = { name: 'rear_slider', slide: true, pivot: run.g, leaf: run.frame, leaves: [run.frame, run.inner, run.gl], closedX: 0, openX: -2.9, t: 0, target: 0 };
  run.g.userData.door = run.frame.userData.door = run.inner.userData.door = run.gl.userData.door = d;
  interiorDoors.push(d);
}

export { interiorDoors };
