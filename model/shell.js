// The house shell as built in the Unreal model: walls, trim, roof, gutters, stairs, porch and
// driveway, all at their real sizes. shell.bin holds one merged mesh per floor and material, so the
// whole structure is about 45 draw calls. Detail that only needs to read as a surface (siding laps,
// shutter louvers, floor boards, shingles) is a texture; window grids are a few flat bars.
//   shell.json  parts [{ group, mat, verts, tris, lo, size, p, n, i, big }], shutters, doors
//   shell.bin   per part: uint16 x4 position in its box, int8 x4 normal, uint16/32 index
import * as THREE from 'three';
import { SIDING_TILE } from './textures.js';
import { M, TILE, block, int1, int2, root } from './core.js';

const [info, data] = await Promise.all([
  fetch(new URL('../shell.json', import.meta.url)).then((r) => r.json()),
  fetch(new URL('../shell.bin', import.meta.url)).then((r) => r.arrayBuffer()),
]);
const { doors: DOORS, shutters: SHUTTERS } = info;

/* ---- paint colors by room and the porch boards ------ */
const paint = (name, color) => { const m = M.paint.clone(); m.name = name; m.color = new THREE.Color(color); return m; };
M.paintFoyer = paint('wallpaint_foyer', 0xcdccc3);       // foyer, halls, kitchen, family room
M.paintDining = paint('wallpaint_dining', 0xb4aa9d);     // dining, front room, hall bath
M.paintNE = paint('wallpaint_ne', 0xdccac5);
M.paintNEAccent = paint('wallpaint_ne_accent', 0xd5d3ce);
M.paintNW = paint('wallpaint_nw', 0x2a392f);
M.trimPlain = new THREE.MeshStandardMaterial({ name: 'trim', color: 0xf4f3ee, roughness: 0.55 });   // painted boards, no grain
M.deck = new THREE.MeshStandardMaterial({ name: 'porchboards', color: 0x8a6a55, roughness: 0.75 });

/* ---- texture coordinates: feet along the surface / tile size -------- */
const TILES = { siding: SIDING_TILE, trim: 4, asphalt: 8, pavers: 4 };
function surfaceUV(pos, nrm, n, tile) {
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const nx = nrm[i * 4] / 127, ny = nrm[i * 4 + 1] / 127, nz = nrm[i * 4 + 2] / 127, h = Math.hypot(nx, nz);
    let u, v;
    if (h < 0.05) { u = x; v = z; } else {
      // u runs level along the surface, v up its slope
      const hx = nx / h, hz = nz / h;
      u = x * hz - z * hx;
      v = y * h - (x * hx + z * hz) * ny;
    }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  return uv;
}
function geometry(p, tile) {
  const q = new Uint16Array(data, p.p, p.verts * 4), nrm = new Int8Array(data, p.n, p.verts * 4);
  const pos = new Float32Array(p.verts * 3);
  for (let i = 0; i < p.verts; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = p.lo[j] + (q[i * 4 + j] / 65535) * p.size[j];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(Array.from({ length: p.verts * 3 }, (_, i) => nrm[Math.floor(i / 3) * 4 + (i % 3)] / 127)), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(surfaceUV(pos, nrm, p.verts, tile), 2));
  g.setIndex(new THREE.BufferAttribute(new (p.big ? Uint32Array : Uint16Array)(data, p.i, p.tris * 3), 1));
  return g;
}
const MATS = { foundation: 'concrete', column: 'trimPlain', trim: 'trimPlain', downspout: 'gutter', spindle: 'itrim' };
/** Add every part of one group ('ext', 'int0', 'ceil1'...) to a scene group; mats overrides the material by name. */
export function addShell(group, parent, mats = {}) {
  const out = [];
  for (const p of info.parts) {
    if (p.group !== group) continue;
    const mat = mats[p.mat] || M[MATS[p.mat] || p.mat];
    if (!mat) { console.warn('shell: no material for', p.mat); continue; }
    const m = new THREE.Mesh(geometry(p, TILES[p.mat] || TILE.get(mat) || 4), mat);
    m.name = `shell_${group}_${p.mat}`;
    m.userData.fixed = true;                 // texture coordinates are already in real sizes
    m.userData.shell = true;
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    out.push(m);
  }
  return out;
}

/* ---- windows: vinyl sashes as flat bars (upper sash gridded, lower one clear) ------------- */
const bars = { ext: [], int1: [], int2: [] };
const quadBox = (list, x0, x1, y0, y1, z0, z1) => list.push([x0, x1, y0, y1, z0, z1]);
// one opening; face = which way it looks, plane = the wall's outside face, a0..a1 along the wall
function windowUnit(o) {
  const { face, plane, a0, a1, y0, y1, units = 1, cols = 0, rows = 0, single = false, floor } = o;
  const out = face === 'N' || face === 'W' ? -1 : 1, ns = face === 'N' || face === 'S';
  const indoors = ns ? [0, -out] : [-out, 0];   // the way the room side of each bar faces (x, z)
  const put = (a, b, ya, yb, d0, d1) => {     // d = depth behind the wall face
    const p = [plane - out * d0, plane - out * d1].sort((u, v) => u - v);
    const r = ns ? [a, b, ya, yb, p[0], p[1]] : [p[0], p[1], ya, yb, a, b];
    r.push(indoors);
    bars.ext.push(r);
    if (floor) bars[floor].push(r);
  };
  const F = 0.13, T = 0.055, w = (a1 - a0) / units, ym = (y0 + y1) / 2;
  for (let k = 0; k < units; k++) {
    const a = a0 + k * w, b = a + w;
    const sash = (ya, yb, d, grid) => {
      put(a, a + F, ya, yb, d, d + 0.1); put(b - F, b, ya, yb, d, d + 0.1);
      put(a, b, ya, ya + F, d, d + 0.1); put(a, b, yb - F, yb, d, d + 0.1);
      if (!grid) return;
      for (let i = 1; i < cols; i++) { const c = a + F + ((w - 2 * F) * i) / cols; put(c - T / 2, c + T / 2, ya + F, yb - F, d + 0.02, d + 0.075); }
      for (let j = 1; j < rows; j++) { const c = ya + F + ((yb - ya - 2 * F) * j) / rows; put(a + F, b - F, c - T / 2, c + T / 2, d + 0.021, d + 0.074); }
    };
    if (single) sash(y0, y1, 0.02, cols > 0);
    else { sash(ym - F / 2, y1, 0.02, true); sash(y0, ym + F / 2, 0.13, false); }
  }
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, y1 - y0), M.glass);
  gl.name = o.name + '_glass';
  gl.userData.noAO = true;
  gl.rotation.y = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 }[face];
  const p = plane - out * 0.1, c = (a0 + a1) / 2;
  gl.position.set(ns ? c : p, ym, ns ? p : c);
  root.add(gl);
  if (o.backing) {
    const r = gl.clone(); r.material = M.roomBack; r.name = o.name + '_room'; r.userData = {};
    if (ns) r.position.z = plane - out * 0.2; else r.position.x = plane - out * 0.2;
    root.add(r);
  }
}
const W = (name, face, plane, a0, a1, y0, y1, rest) => windowUnit({ name, face, plane, a0, a1, y0, y1, ...rest });
W('win_front_master_bath', 'S', 29, 7.6, 10.2, 13.346, 17.946, { cols: 3, rows: 2, floor: 'int2' });
W('win_front_master', 'S', 32.4, 18.15, 23.35, 13.346, 17.93, { units: 2, cols: 3, rows: 2, floor: 'int2' });
W('win_front_hall', 'S', 31, 28.65, 32.85, 13.346, 17.93, { units: 2, cols: 3, rows: 2, floor: 'int2' });
W('win_front_bedroom', 'S', 29, 38.0, 43.2, 13.346, 17.93, { units: 2, cols: 3, rows: 2, floor: 'int2' });
W('win_front_living', 'S', 31, 38.3, 43.7, 4.41, 9.0, { units: 2, cols: 3, rows: 2, floor: 'int1' });
W('win_front_powder', 'S', 35, 22.15, 24.45, 6.01, 9.0, { cols: 2, rows: 2, floor: 'int1' });
W('win_rear_bedroom_nw', 'N', 0, 18.9, 24.1, 13.51, 18.1, { units: 2, cols: 3, rows: 2, floor: 'int2' });
W('win_rear_bath', 'N', 0, 30.15, 31.85, 15.51, 18.1, { cols: 2, rows: 1, floor: 'int2' });
W('win_rear_bedroom_ne', 'N', 0, 39.5, 44.5, 13.51, 18.1, { units: 2, cols: 2, rows: 2, floor: 'int2' });
W('win_rear_family', 'N', 0, 4.4, 10.0, 4.21, 9.0, { units: 2, cols: 3, rows: 2, floor: 'int1' });
W('win_rear_kitchen', 'N', 0, 27.075, 29.575, 5.81, 9.0, { cols: 2, rows: 2, floor: 'int1' });
W('win_rear_dining', 'N', 2, 38.8, 43.8, 4.41, 9.0, { units: 2, cols: 2, rows: 2, floor: 'int1' });
W('win_east_bedroom', 'E', 47.7, 19.25, 21.75, 14.11, 18.1, { cols: 2, rows: 2, floor: 'int2' });
W('win_west_bath', 'W', 0, 16.15, 17.4, 15.71, 18.1, { cols: 1, rows: 2, floor: 'int2' });
// basement: two sliders (one divider where the panels meet) and the clear egress window
W('basement_window_1', 'N', 0, 3.95, 6.45, -0.6, 0.9, { single: true, cols: 2, backing: true });
W('basement_window_2', 'E', 47.7, 23.75, 26.25, -0.6, 0.9, { single: true, cols: 2, backing: true });
W('egress_window', 'E', 47.7, 6.5, 9.5, -3.3, 0.9, { single: true, backing: true });

// each bar: x0, x1, y0, y1, z0, z1, [x, z] toward the room. side 'in' keeps only the room-side faces,
// 'out' all the others, so the two sides can be different colors
function barMesh(list, name, mat, parent, side) {
  const pos = [], nrm = [], uv = [], idx = [];
  for (const [x0, x1, y0, y1, z0, z1, indoors] of list) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const o = pos.length / 3;
    pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    const n = g.attributes.normal;
    g.index.array.forEach((i) => {
      if (side && (n.getX(i) * indoors[0] + n.getZ(i) * indoors[1] > 0.5) !== (side === 'in')) return;
      idx.push(i + o);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.userData.fixed = true; m.userData.shell = true;
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
M.vinyl = new THREE.MeshStandardMaterial({ name: 'sash_vinyl', color: 0xf3f1ea, roughness: 0.45 });
M.vinylIn = M.vinyl.clone();                       // the room side, which keeps its white in every exterior style
M.vinylIn.userData.indoors = true;
barMesh(bars.ext, 'window_sashes', M.vinyl, root, 'out');
barMesh(bars.ext, 'window_sashes_room_side', M.vinylIn, root, 'in');
// the same sashes for the cut-away floor views, where the outside of the house is hidden
export const insideOnly = [barMesh(bars.int1, 'window_sashes_1f', M.vinylIn, int1), barMesh(bars.int2, 'window_sashes_2f', M.vinylIn, int2)];

export { DOORS, SHUTTERS, barMesh };
