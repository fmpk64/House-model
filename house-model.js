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
import { FT, LOT, M, TILE, grade, house, int1, int2, plan, root, stage, tiled } from './model/core.js';
import { overBasement, shedY } from './model/exterior.js';
import { addShell, insideOnly } from './model/shell.js';
import { int0 } from './model/basement.js';
import { interiorDoors } from './model/house-doors.js';
import { mergeStatic } from './merge.js';
import { S, lawn, site } from './model/site.js';
import { FOL } from './model/planting.js';
import { STYLES, createStyles } from './model/exterior-styles.js';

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
/* ---- join what never moves (merge.js) ------------------------------ *
 * Windows and lanterns stay separate (they're lit and reflect one by one), as does the ground. */
[root, int0, int1, int2, site].forEach((g) => mergeStatic(g, (m) => m.material === M.glass || m.material === M.lampGlass || insideOnly.includes(m)
  || /^(site_lawn|site_base|site_cut_edge|label)/.test(m.name)));
const atmosphere = await setupAtmosphere({ stage, house, plan, root, site, lawn, grade, LOT, FT, M, S, FOL, makeGrass, interiorDoors });
window.houseScene = { stage, atmosphere, plan, THREE, interiorDoors };

/* ---- rooms seen from outside ---------------------------------------- *
 * In the exterior view the rooms are behind real glass: they get a ceiling, lose their labels,
 * and are drawn with darker copies of their materials (a room's ambient light is a fraction of
 * the open sky's). After dusk those copies glow warm, as if the lights were on (atmosphere.js). */
const extCeil = new THREE.Group();
extCeil.name = 'ceilings_seen_from_outside';
root.add(extCeil);
addShell('ceil1', extCeil);
addShell('ceil2', extCeil);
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
  insideOnly.forEach((m) => { m.visible = !ext; });   // outside, the shell has its own sashes
  seenThroughWindows(ext);
  viewButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  document.body.classList.toggle('view-exterior', ext);
}
viewButtons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
setView('exterior');
// walking tests rays against the walls every frame: big merged meshes get a search tree the first time
let treesBuilt = false;
async function buildRayTrees() {
  if (treesBuilt) return;
  treesBuilt = true;
  const { MeshBVH, acceleratedRaycast } = await import('three-mesh-bvh');
  house.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || !(m.userData.shell || m.userData.merged)) return;
    m.geometry.boundsTree = new MeshBVH(m.geometry);
    m.raycast = acceleratedRaycast;
  });
}
if (atmosphere.walk && atmosphere.walk.onToggle) atmosphere.walk.onToggle(() => { setView(curView); buildRayTrees(); });
atmosphere.setInteriorGlow(interiorGlow);

/* ---- exterior styles (buttons over the picture and in the View tab) ---- *
 * Set up after the first view, so the darker copies of the materials are included. */
const styles = createStyles([root, int1, int2, site], atmosphere.weather.fx);
const styleGroups = [...document.querySelectorAll('[data-styles]')];
function setStyle(id) {
  const s = styles.apply(id);
  styleGroups.forEach((g) => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === s.id))));
  document.querySelectorAll('[data-style-note]').forEach((p) => { p.textContent = s.note; });
  atmosphere.texturesChanged();
}
styleGroups.forEach((g) => STYLES.forEach((s) => {
  const b = document.createElement('button'), dots = document.createElement('span');
  b.type = 'button';
  b.dataset.style = s.id;
  b.title = s.note;
  dots.className = 'dots';
  dots.setAttribute('aria-hidden', 'true');
  s.dots.forEach((c) => { const i = document.createElement('i'); i.style.background = c; dots.append(i); });
  b.append(dots, s.label);
  b.addEventListener('click', () => setStyle(s.id));
  g.append(b);
}));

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
      styles.texturesSwitched(useB);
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

// ?style=mid or ?style=high opens the tour in that style. After the texture switcher above, which
// has to see the painted front door, not a style's wood one.
setStyle(new URLSearchParams(location.search).get('style'));

/* ---- Christmas lights (December nights): strings clipped to the front gutter lips, wrapped
 * round the porch columns, and outlining the front door and garage door casings ------------ */
{
  const lip = (zEdge) => zEdge + 0.085 + 0.43;                 // K-gutter front bead
  const eave = 19.38;                                          // every upstairs front gutter sits at one height
  const gut = (x0, x1, zEdge, yEdge) => ({ pts: [[x0 + 0.1, yEdge - 0.06, lip(zEdge)], [x1 - 0.1, yEdge - 0.06, lip(zEdge)]], sag: 0.07 });
  atmosphere.addHolidayLights([
    gut(-0.7, 48.4, 36, shedY(36)),                  // porch + garage roof
    gut(-0.7, 13.8, 30, eave),                       // upper front eave, west
    gut(36.3, 48.4, 30, eave),                       // upper front eave, east
    gut(13.8, 27.7, 33.4, eave),                     // small gable's pent
    gut(27.7, 36.3, 32.0, eave),                     // tall gable's pent
    { spiral: { x: 34.0, z: 34.37, r: 0.47, y0: 2.55, y1: 9.0, turns: 7 } },
    { spiral: { x: 47.0, z: 34.37, r: 0.47, y0: 2.55, y1: 9.0, turns: 7 } },
    { pts: [[27.5, 2.1, 31.22], [27.5, 9.5, 31.22], [34.0, 9.5, 31.22], [34.0, 2.1, 31.22]] },   // front door
    { pts: [[2.1, -0.4, 35.25], [2.1, 8.65, 35.25], [19.1, 8.65, 35.25], [19.1, -0.4, 35.25]] },       // garage door
  ]);
}

