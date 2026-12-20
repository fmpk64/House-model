// Entry: loads every part of the model in order, then lighting, views and holiday lights.
import './model/textures.js';
import './model/core.js';
import './model/exterior-parts.js';
import './model/exterior.js';
import './model/interior-parts.js';
import './model/floor1.js';
import './model/floor1-furniture.js';
import './model/floor2.js';
import './model/floor2-furniture.js';
import './model/basement.js';
import './model/house-doors.js';
import './model/basement-furniture.js';
import './model/site.js';
import './model/planting.js';
import './model/props.js';
import * as THREE from 'three';
import { BAKE_MODE, textureSwitcher } from './texstore.js';
import { makeGrass } from './foliage.js';
import { setupAtmosphere } from './atmosphere.js';
import { FT, LOT, M, PLATE2, TILE, block, grade, house, int1, int2, plan, root, stage, tiled } from './model/core.js';
import { overBasement, shedY } from './model/exterior.js';
import { F1TOP, F2TOP } from './model/interior-parts.js';
import { int0 } from './model/basement.js';
import { interiorDoors } from './model/house-doors.js';
import { S, lawn, site } from './model/site.js';
import { FOL } from './model/planting.js';

/* ---- scale each textured surface to real-world tile size ----------- */
house.traverse((m) => {
  if (!m.isMesh || m.userData.fixed) return;
  const tile = TILE.get(m.material);
  if (!tile) return;
  m.geometry.computeBoundingBox();
  const s = m.geometry.boundingBox.getSize(new THREE.Vector3());
  let rx, ry;
  if (m.userData.uv === 'world') {
    rx = ry = 1 / tile;
  } else if (s.y < 1.0 && Math.max(s.x, s.z) > 3) {
    rx = s.x / tile; ry = s.z / tile;            // flat slabs
  } else {
    rx = Math.max(s.x, s.z) / tile; ry = Math.max(s.y, 0.4) / tile;
  }
  m.material = tiled(m.material, rx, ry);
});

/* center on origin, base at y = 0 */
const bb = new THREE.Box3().setFromObject(house);
const c = bb.getCenter(new THREE.Vector3());
house.position.set(-c.x, -bb.min.y, -c.z);

stage.setObject(house);

/* ---- lighting: true sun position + sky + image-based light + post (atmosphere.js) */
house.traverse((m) => {
  if (!m.isMesh) return;
  if (m.material === M.pane || m.material === M.glass || m.material === M.roomBack) m.castShadow = false;
  if (m.material === M.roomBack) m.receiveShadow = false;
  if (m.userData.noCast) m.castShadow = false;
});
const atmosphere = await setupAtmosphere({ stage, house, plan, root, site, lawn, grade, LOT, FT, M, S, FOL, makeGrass, interiorDoors });
window.houseScene = { stage, atmosphere, plan, THREE, interiorDoors };

/* ---- rooms seen from outside ---------------------------------------- *
 * In the exterior view the rooms are behind real glass: they get a ceiling, lose their labels,
 * and are drawn with darker copies of their materials (a room's ambient light is a fraction of
 * the open sky's). After dusk those copies glow warm, as if the lights were on (atmosphere.js). */
const extCeil = new THREE.Group();
extCeil.name = 'ceilings_seen_from_outside';
root.add(extCeil);
// (none over the foyer and the stair: they rise two storeys to the upstairs ceiling, as built)
// Each slab stops 0.1' short of an outside wall, but runs right up to a neighbouring slab: a gap
// at the seam showed as a dark line (and the siding above it) from inside the rooms.
function ceilingSlabs(prefix, rects, y0, y1) {
  const touches = (k, side) => rects.some((r, j) => {
    if (j === k) return false;
    const q = rects[k];
    if (side < 2) {   // x edges
      const x = q[side];
      return (r[0] === x || r[1] === x) && r[2] < q[3] && r[3] > q[2];
    }
    const z = q[side];
    return (r[2] === z || r[3] === z) && r[0] < q[1] && r[1] > q[0];
  });
  rects.forEach(([x0, x1, z0, z1], i) => {
    const d = (side) => (touches(i, side) ? 0 : 0.1);
    block(prefix + i, M.ceiling, x0 + d(0), x1 - d(1), y0, y1, z0 + d(2), z1 - d(3), extCeil);
  });
}
ceilingSlabs('ext_ceiling_1f_', [[0, 26.5, 0, 35], [26.5, 35.1, 0, 14.6], [26.5, 30.9, 14.6, 19.3], [35.1, 47.7, 2, 31]], F1TOP, F1TOP + 0.08);
ceilingSlabs('ext_ceiling_2f_', [[15, 47.7, 0, 15.1], [0, 15, 15.1, 29], [15, 26, 15.1, 32.4], [26, 33.6, 15.1, 31], [33.6, 47.7, 15.1, 29]], F2TOP - 0.06, F2TOP + 0.02);
const dimCopies = new Map();
const interiorGlow = [];
function dimmed(mat) {
  if (Array.isArray(mat)) return mat.map(dimmed);
  if (!mat || !mat.isMeshStandardMaterial || mat.transparent || mat.transmission > 0) return mat;
  if (mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.01) return mat;
  let c = dimCopies.get(mat);
  if (!c) {
    c = mat.clone();
    if (mat === M.ceiling || mat === M.structure) {
      // ceilings read white (Mike): indoors they'd otherwise pick up the lawn's green bounce
      c.emissive.setRGB(0.96, 0.95, 0.93); c.emissiveIntensity = 0.32; c.envMapIntensity = 0.2;
      dimCopies.set(mat, c);
      return c;
    }
    c.color.multiplyScalar(0.5);
    c.emissive.setRGB(1.0, 0.78, 0.52);
    if (mat.map) c.emissiveMap = mat.map;
    else c.emissive.multiply(mat.color);
    c.emissiveIntensity = 0;
    dimCopies.set(mat, c);
    interiorGlow.push(c);
  }
  return c;
}
function seenThroughWindows(on) {
  [int0, int1, int2, extCeil].forEach((g) => g.traverse((o) => {
    if (o.isSprite) { o.visible = !on; return; }
    if (!o.isMesh) return;
    if (o.userData.ownMaterial === undefined) o.userData.ownMaterial = o.material;
    o.material = on ? dimmed(o.userData.ownMaterial) : o.userData.ownMaterial;
  }));
}
/* ---- view switcher (buttons in the page) --------------------------- */
const VIEWS = {
  exterior: [true, true, true, false],      // the first and second floors show through the windows
  interior: [false, true, true, false],
  basement: [false, false, false, true],
  floor1: [false, true, false, false],
  floor2: [false, false, true, false],
};
const viewButtons = [...document.querySelectorAll('[data-view]')];
let curView = 'exterior';
const walking = () => !!(atmosphere.walk && atmosphere.walk.active);
function setView(v) {
  curView = v;
  const [ext, f1, f2, b] = VIEWS[v] || VIEWS.exterior;
  root.visible = ext;
  int0.visible = b || (ext && walking());   // walking: the basement is down the stair
  overBasement.forEach((m) => { m.visible = !(ext && walking()); });
  int1.visible = f1;
  int2.visible = f2;
  seenThroughWindows(ext);
  viewButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
}
viewButtons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
setView('exterior');
if (atmosphere.walk && atmosphere.walk.onToggle) atmosphere.walk.onToggle(() => setView(curView));
atmosphere.setInteriorGlow(interiorGlow);

// Register after the first view has built both the original and dimmed interiors.
const procedural = document.getElementById('textures-a');
const diffusion = document.getElementById('textures-b');
const textureStatus = document.getElementById('texture-status');
if (BAKE_MODE) {
  textureStatus.textContent = 'Baking procedural textures.';
} else {
  const switchTextures = textureSwitcher(stage.context.scene);
  async function chooseTextures(useB) {
    if (diffusion.getAttribute('aria-pressed') === String(useB)) return;
    procedural.disabled = diffusion.disabled = true;
    textureStatus.textContent = useB ? 'Loading Set B…' : '';
    try {
      await switchTextures(useB);
      atmosphere.texturesChanged();
      procedural.setAttribute('aria-pressed', String(!useB));
      diffusion.setAttribute('aria-pressed', String(useB));
      textureStatus.textContent = '';
      try { localStorage.setItem('houseTextures', useB ? 'B' : 'A'); } catch (e) { /* private mode */ }
    } catch (e) {
      console.error(e);
      textureStatus.textContent = 'Set B couldn’t load. Select Diffusion to retry.';
    } finally {
      procedural.disabled = diffusion.disabled = false;
    }
  }
  procedural.addEventListener('click', () => chooseTextures(false));
  diffusion.addEventListener('click', () => chooseTextures(true));
  procedural.disabled = diffusion.disabled = false;
  try { if (localStorage.getItem('houseTextures') === 'B') chooseTextures(true); } catch (e) { /* private mode */ }
}

/* ---- Christmas lights (December nights): strings clipped to the front gutter lips, wrapped
 * round the porch columns, and outlining the front door and garage door casings ------------ */
{
  const lip = (zEdge) => zEdge + 0.085 + 0.43;                 // K-gutter front bead
  const pentLow = PLATE2 - 0.25 + 0.35 - 0.25 - 0.03, pentUp = PLATE2 + 0.35 - 0.25 - 0.03;
  const mainEave = PLATE2 + 0.35 - 8 / 12;
  const gut = (x0, x1, zEdge, yEdge) => ({ pts: [[x0 + 0.1, yEdge - 0.06, lip(zEdge)], [x1 - 0.1, yEdge - 0.06, lip(zEdge)]], sag: 0.07 });
  atmosphere.addHolidayLights([
    gut(-0.7, 48.4, 36, shedY(36)),                  // porch + garage roof
    gut(-0.7, 15.0, 30, mainEave),                   // upper front eave, west
    gut(33.85, 48.4, 30, mainEave),                  // upper front eave, east
    gut(14.75, 26.0, 33.45, pentLow),                // small gable's pent
    gut(26.06, 33.85, 32.05, pentUp),                // tall gable's pent
    { spiral: { x: 34.0, z: 34.37, r: 0.47, y0: 2.55, y1: 9.0, turns: 7 } },
    { spiral: { x: 47.0, z: 34.37, r: 0.47, y0: 2.55, y1: 9.0, turns: 7 } },
    { pts: [[26.75, 2.1, 31.22], [26.75, 9.5, 31.22], [33.25, 9.5, 31.22], [33.25, 2.1, 31.22]] },   // front door
    { pts: [[2.1, 0.4, 35.25], [2.1, 8.65, 35.25], [19.1, 8.65, 35.25], [19.1, 0.4, 35.25]] },       // garage door
  ]);
}

