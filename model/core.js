// Shared core: the stage, groups (house / plan / exterior / interiors), materials, heights,
// site grade and the basic box/slab helpers. Everything is in FEET on the plan grid.
import * as THREE from 'three';
import { addNormal } from '../normals.js';
import { CARPET_TILE, CONCRETE_TILE, FLOORTILE_TILE, ROOF_TILE, SIDING_TILE, WOOD_TILE, backsplashMap, beadboardMap, cabFrontMap, carpetMap, concreteMap, doorMap, floorTileMap, frenchMap, garageMap, glassMaterial, leafMap, leafMapR, louverMap, plankTileMap, ridgeBump, ridgeMap, roofBump, roofMap, roomMap, showerTileMap, sidelightMap, sidingBump, sidingMap, trimMap, upperFrontMap, wainscotMap, woodMap } from './textures.js';


const stage = document.querySelector('three-d-stage');
await stage.ready;

/*
 * Two-storey colonial, rebuilt from the survey, both floor plans and the site photos.
 * Authored in FEET on the plan grid, then scaled to meters at the root:
 *   X = east from the west (garage) wall, Z = south from the rear wall, Y = up from grade.
 * The street front (south) faces +Z.
 *
 * Massing (survey + plans):
 *   first floor   garage / family room / powder 26.5' x 35', kitchen + foyer to 35.1',
 *                 living / dining to 47.7'; living front 4' behind the garage front,
 *                 dining rear 2' in (second floor cantilevers over it)
 *   second floor  full width over the front; the rear-west family room is one storey
 *                 under a long catslide roof; centre bay with a stacked double front gable
 *   lower roof    one continuous shed roof over the garage front and the covered porch
 */
const FT = 0.3048;


/* ---- materials ---------------------------------------------------- */
const M = {
  siding:    new THREE.MeshStandardMaterial({ name: 'siding', color: 0xffffff, map: sidingMap, bumpMap: sidingBump, bumpScale: 0.5, roughness: 0.82 }),
  trim:      new THREE.MeshStandardMaterial({ name: 'trim', color: 0xffffff, map: trimMap, roughness: 0.55 }),
  soffit:    new THREE.MeshStandardMaterial({ name: 'soffit', color: 0xefede6, roughness: 0.7 }),
  // baked-enamel aluminum: white with a soft sheen
  gutter:    new THREE.MeshStandardMaterial({ name: 'gutter', color: 0xf1f0ea, roughness: 0.32, metalness: 0.05, side: THREE.DoubleSide }),
  gutterIn:  new THREE.MeshStandardMaterial({ name: 'gutter_inside', color: 0x9a9890, roughness: 0.6, side: THREE.DoubleSide }),
  roof:      new THREE.MeshStandardMaterial({ name: 'shingle', color: 0xffffff, map: roofMap, bumpMap: roofBump, bumpScale: 0.6, roughness: 0.95 }),
  ridge:     new THREE.MeshStandardMaterial({ name: 'ridgecap', color: 0xffffff, map: ridgeMap, roughness: 0.93 }),
  shutter:   new THREE.MeshStandardMaterial({ name: 'shutter', color: 0xffffff, map: louverMap, roughness: 0.65 }),
  door:      new THREE.MeshStandardMaterial({ name: 'frontdoor', color: 0xffffff, map: doorMap, roughness: 0.5 }),
  sidelight: new THREE.MeshStandardMaterial({ name: 'sidelight', color: 0xffffff, map: sidelightMap, alphaTest: 0.5, roughness: 0.45 }),
  glass:     glassMaterial(),
  roomBack:  new THREE.MeshStandardMaterial({ name: 'roombehindglass', color: 0xffffff, map: roomMap, roughness: 1 }),
  french:    new THREE.MeshStandardMaterial({ name: 'frenchdoor', color: 0xffffff, map: frenchMap, alphaTest: 0.5, roughness: 0.45 }),
  garage:    new THREE.MeshStandardMaterial({ name: 'garagedoor', color: 0xffffff, map: garageMap, roughness: 0.6 }),
  concrete:  new THREE.MeshStandardMaterial({ name: 'concrete', color: 0xffffff, map: concreteMap, roughness: 0.97 }),
  porch:     new THREE.MeshStandardMaterial({ name: 'porchfloor', color: 0x9c9d99, roughness: 0.85 }),
  metal:     new THREE.MeshStandardMaterial({ name: 'metal', color: 0xa9aeae, roughness: 0.5, metalness: 0.35 }),
  dark:      new THREE.MeshStandardMaterial({ name: 'darkmetal', color: 0x2a2c2e, roughness: 0.55, metalness: 0.3 }),
  lantern:   new THREE.MeshStandardMaterial({ name: 'lanternmetal', color: 0x2a2c2e, roughness: 0.55, metalness: 0.3 }),
  lampGlass: new THREE.MeshStandardMaterial({ name: 'lampglass', color: 0xf1e2b8, emissive: 0x3a3020, roughness: 0.3 }),
  // interior
  paint:     new THREE.MeshStandardMaterial({ name: 'wallpaint', color: 0xdfdbd3, roughness: 0.9 }),
  ceiling:   new THREE.MeshStandardMaterial({ name: 'ceilingpaint', color: 0xf8f8f5, roughness: 0.95, emissive: 0xf4f3ef, emissiveIntensity: 0.32, envMapIntensity: 0.2 }),   // flat white (indoors it sees no lawn bounce)
  cap:       new THREE.MeshStandardMaterial({ name: 'wallcut', color: 0x4d4b47, roughness: 0.9 }),
  pane:      new THREE.MeshPhysicalMaterial({ name: 'windowpane', color: 0xf2f9fb, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.01, ior: 1.5, envMapIntensity: 1.2 }),
  wood:      new THREE.MeshStandardMaterial({ name: 'hardwood', color: 0xffffff, map: woodMap, roughness: 0.6 }),
  floorTile: new THREE.MeshStandardMaterial({ name: 'floortile', color: 0xffffff, map: floorTileMap, roughness: 0.5 }),
  carpet:    new THREE.MeshStandardMaterial({ name: 'carpet', color: 0xffffff, map: carpetMap, roughness: 1.0 }),
  structure: new THREE.MeshStandardMaterial({ name: 'floorstructure', color: 0xf2f0ea, roughness: 0.9 }),
  cabinet:   new THREE.MeshStandardMaterial({ name: 'cabinet', color: 0xf3f1eb, roughness: 0.6 }),
  counter:   new THREE.MeshStandardMaterial({ name: 'quartz', color: 0xeceae5, roughness: 0.3 }),
  itrim:     new THREE.MeshStandardMaterial({ name: 'interiortrim', color: 0xf6f5f1, roughness: 0.45 }),
  rail:      new THREE.MeshStandardMaterial({ name: 'walnutrail', color: 0x3e2718, roughness: 0.5 }),
  beigeTop:  new THREE.MeshStandardMaterial({ name: 'beigequartz', color: 0xc8b9a2, roughness: 0.35 }),
  granite:   new THREE.MeshStandardMaterial({ name: 'granite', color: 0xd8d2c8, roughness: 0.35 }),
  espresso:  new THREE.MeshStandardMaterial({ name: 'espressovanity', color: 0x3b2a20, roughness: 0.55 }),
  mirror:    new THREE.MeshStandardMaterial({ name: 'mirror', color: 0xcfd8db, roughness: 0.08, metalness: 0.3 }),
  screen:    new THREE.MeshStandardMaterial({ name: 'blackglass', color: 0x111214, roughness: 0.2 }),
  flame:     new THREE.MeshStandardMaterial({ name: 'flame', color: 0x3a1a08, emissive: 0xff7a2a, emissiveIntensity: 1.2 }),
  chrome:    new THREE.MeshStandardMaterial({ name: 'chrome', color: 0xd0d3d4, roughness: 0.25, metalness: 0.6 }),
  tubInner:  new THREE.MeshStandardMaterial({ name: 'tubinner', color: 0xeef0f0, roughness: 0.3 }),
  plankTile: new THREE.MeshStandardMaterial({ name: 'planktile', color: 0xffffff, map: plankTileMap, roughness: 0.5 }),
  wainscot:  new THREE.MeshStandardMaterial({ name: 'wainscot', color: 0xffffff, map: wainscotMap, roughness: 0.5 }),
  beadboard: new THREE.MeshStandardMaterial({ name: 'beadboard', color: 0xffffff, map: beadboardMap, roughness: 0.5 }),
  showerTile: new THREE.MeshStandardMaterial({ name: 'showertile', color: 0xffffff, map: showerTileMap, roughness: 0.3 }),
  backsplash: new THREE.MeshStandardMaterial({ name: 'backsplash', color: 0xffffff, map: backsplashMap, roughness: 0.3 }),
  cabFront:  new THREE.MeshStandardMaterial({ name: 'cabinetfront', color: 0xffffff, map: cabFrontMap, roughness: 0.55 }),
  upperFront: new THREE.MeshStandardMaterial({ name: 'wallcabinet', color: 0xffffff, map: upperFrontMap, roughness: 0.55 }),
  leafL:     new THREE.MeshStandardMaterial({ name: 'doorleaf', color: 0xffffff, map: leafMap, roughness: 0.5 }),
  leafR:     new THREE.MeshStandardMaterial({ name: 'doorleaf_r', color: 0xffffff, map: leafMapR, roughness: 0.5 }),
  steel:     new THREE.MeshStandardMaterial({ name: 'stainless', color: 0xc3c6c7, roughness: 0.35, metalness: 0.5 }),
  stone:     new THREE.MeshStandardMaterial({ name: 'fireplacestone', color: 0x9b958b, roughness: 0.9 }),
  firebox:   new THREE.MeshStandardMaterial({ name: 'firebox', color: 0x1d1d1d, roughness: 0.8 }),
  porcelain: new THREE.MeshStandardMaterial({ name: 'porcelain', color: 0xf8f8f6, roughness: 0.25 }),
  tread:     new THREE.MeshStandardMaterial({ name: 'stairwood', color: 0x8e5f3a, roughness: 0.6 }),
};
// tangent-space normal maps from the procedural height fields (replace the old bump maps)
addNormal(M.siding, sidingBump, 14);
addNormal(M.roof, roofBump, 3.5, { blur: 1 });
addNormal(M.ridge, ridgeBump, 3, { blur: 1 });
addNormal(M.concrete, concreteMap, 2.5, { blur: 1 });
addNormal(M.trim, trimMap, 0.8);
addNormal(M.shutter, louverMap, 4);
addNormal(M.garage, garageMap, 3);
addNormal(M.door, doorMap, 3);
addNormal(M.wood, woodMap, 1.2);
M.siding.roughness = 0.74;      // vinyl: soft, low sheen
M.trim.roughness = 0.55;
M.roof.roughness = 0.9;
const TILE = new Map([
  [M.siding, SIDING_TILE], [M.roof, ROOF_TILE], [M.concrete, CONCRETE_TILE],
  [M.wood, WOOD_TILE], [M.floorTile, FLOORTILE_TILE], [M.carpet, CARPET_TILE], [M.plankTile, 4],
]);

function tiled(base, rx, ry) {
  const mat = base.clone();
  mat.name = base.name;
  ['map', 'bumpMap', 'normalMap', 'roughnessMap'].forEach((k) => {
    if (!mat[k]) return;
    const t = mat[k].clone();
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    mat[k] = t;
  });
  return mat;
}

const house = new THREE.Group();
house.name = 'house';
const plan = new THREE.Group();
plan.name = 'house_plan_feet';
plan.scale.setScalar(FT);
house.add(plan);
const root = new THREE.Group();          // exterior shell
root.name = 'exterior';
plan.add(root);
const int1 = new THREE.Group();
int1.name = 'interior_first_floor';
plan.add(int1);
const int2 = new THREE.Group();
int2.name = 'interior_second_floor';
plan.add(int2);

/* ---- helpers (all in feet) ---------------------------------------- */
function box(name, mat, w, h, d, x, y, z, parent = root) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.name = name;
  m.userData.uv = 'box';
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function block(name, mat, x0, x1, y0, y1, z0, z1, parent = root) {
  return box(name, mat, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent);
}

// polygon (u, y) extruded through a wall plane. axis 'x': plane at X, u = Z. axis 'z': plane at Z, u = X.
function gablePanel(name, axis, plane, out, pts, mat = M.siding, thick = 0.3, parent = root) {
  const s = new THREE.Shape();
  pts.forEach(([u, y], i) => (i ? s.lineTo(u, y) : s.moveTo(u, y)));
  s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }), mat);
  m.name = name;
  m.userData.uv = 'world';
  if (axis === 'x') {
    m.rotation.y = -Math.PI / 2;           // shape u -> world Z, extrusion -> world -X
    m.position.x = out > 0 ? plane + 0.02 : plane - 0.02 + thick;
  } else {
    m.position.z = out > 0 ? plane + 0.02 - thick : plane - 0.02;
  }
  parent.add(m);
  return m;
}
// (Z, y) profile filled along X from x0 to x1
function prismX(name, mat, pts, x0, x1) {
  const s = new THREE.Shape();
  pts.forEach(([u, y], i) => (i ? s.lineTo(u, y) : s.moveTo(u, y)));
  s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }), mat);
  m.name = name;
  m.userData.uv = 'world';
  m.rotation.y = -Math.PI / 2;
  m.position.x = x1;
  root.add(m);
  return m;
}

/* roofs: built in a local frame where x runs along the ridge and z (u) runs across it */
const RT = 0.32; // roof deck + shingle thickness
function slopeFrame(uo, yo, ur, yr) {
  const du = ur - uo, dy = yr - yo, S = Math.hypot(du, dy);
  const sg = du >= 0 ? 1 : -1;
  return { S, theta: Math.atan2(-dy, du), ny: Math.abs(du) / S, nz: (-sg * dy) / S };
}
function slab(parent, name, lx0, lx1, uo, yo, ur, yr) {
  const f = slopeFrame(uo, yo, ur, yr);
  const L = lx1 - lx0;
  // shingle UVs anchored to the roof plane (x along the eave, s up the slope from u = 0), so two
  // slabs that meet in one plane read as one continuous roof, with no jump in the courses
  const geo = new THREE.BoxGeometry(L, RT, f.S);
  {
    const P = geo.attributes.position, UV = geo.attributes.uv;
    const du = ur - uo, sg = du >= 0 ? 1 : -1;
    const sMid = ((uo + ur) / 2) / Math.max(f.ny, 1e-6);
    for (let i = 0; i < P.count; i++) {
      UV.setXY(i, ((lx0 + lx1) / 2 + P.getX(i)) / ROOF_TILE, (sMid + P.getZ(i) * sg) / ROOF_TILE);
    }
    UV.needsUpdate = true;
  }
  const m = new THREE.Mesh(geo, tiled(M.roof, 1, 1));
  m.name = name;
  m.userData.fixed = true;
  m.rotation.x = f.theta;
  m.position.set((lx0 + lx1) / 2, (yo + yr) / 2 - (f.ny * RT) / 2, (uo + ur) / 2 - (f.nz * RT) / 2);
  parent.add(m);
  return m;
}
// Rake board: its top sits 0.04' under the shingle surface (the shingles overhang it, and no face
// lies in the roof plane), and the two boards that cross at a peak stand 0.02' apart so their
// faces never share a plane (no z-fighting at the apex).
function rakeBoard(parent, name, lx, out, uo, yo, ur, yr, side = 0) {
  const f = slopeFrame(uo, yo, ur, yr);
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, f.S + 0.15), M.trim);
  m.name = name;
  m.rotation.x = f.theta;
  const drop = 0.3 + 0.04;
  m.position.set(lx + out * (0.04 + side * 0.02), (yo + yr) / 2 - f.ny * drop, (uo + ur) / 2 - f.nz * drop);
  parent.add(m);
}

/* ---- heights ------------------------------------------------------ */
const FDN = 1.3;    // exposed foundation (t.o.fd. ~1.3' above grade)
const FF = 2.2;     // first floor
const PLATE1 = 10.4; // first-floor wall top / second-floor deck
const PLATE2 = 19.2; // second-floor wall top
const H1 = 9.0;     // first-floor window heads
const H2 = 18.1;    // second-floor window heads

/* ---- site grading (survey) ---------------------------------------- */
// Model Y = survey elevation - 223.0 (first floor el. 225.2 -> 2.2'). Lot 100' x 110';
// house 13' off the west line, 30' back from the front line, 45' from the rear line.
const DATUM = 223.0;
const LOT = { x0: -13, x1: 87, z0: -45, z1: 65 };
const SURVEY = [
  [-13, -45, 221.4], [87, -45, 224.23],            // rear lot corners
  [-13, -2, 223.0], [0, -0.5, 223.0],              // west side by the a/c units
  [0, 35.6, 222.5], [10.6, 35.6, 222.6],           // garage front corner, garage floor 222.7
  [47.9, 31, 222.5], [47.9, 35.6, 222.5],          // front-east corner by the porch
  [47.9, -0.5, 223.0], [65, 15, 223.2],            // rear-east corner, east yard
  [87, 65, 220.8], [-13, 65, 219.8],               // front lot corners (t.h. 220.8)
];
function grade(x, z) {
  let num = 0, den = 0;
  for (const [px, pz, el] of SURVEY) {
    const d2 = (x - px) ** 2 + (z - pz) ** 2;
    if (d2 < 1e-6) return el - DATUM;
    const w = 1 / d2;
    num += w * el;
    den += w;
  }
  return num / den - DATUM;
}


export { FDN, FF, FT, H1, H2, LOT, M, PLATE1, PLATE2, TILE, block, box, gablePanel, grade, house, int1, int2, plan, prismX, rakeBoard, root, slab, slopeFrame, stage, tiled };
