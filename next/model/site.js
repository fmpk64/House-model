// Site: lot grading, ground, hardscape, fences.
import * as THREE from 'three';
import { addNormal } from '../../normals.js';
import { canvasTex, concreteMap, noise } from './textures.js';
import { LOT, M, block, box, grade, plan, tiled } from './core.js';
import { inBasement } from './basement.js';
import { addShell } from './shell.js';

/* ======================================================================
 * SITE — the lot out to the property lines (100' x 110'), graded from the
 * survey spot elevations; hardscape, fences and planting from the photos.
 * ==================================================================== */
const site = new THREE.Group();
site.name = 'site';
plan.add(site);

// seeded random + value noise (foliage shapes)
let rs = 1;
const rand = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
function hash3(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440670441);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const sm = (t) => t * t * (3 - 2 * t);
  const u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

/* ---- site textures + materials ------------------------------------ */
const GRASS_TILE = 16, ASPHALT_TILE = 8, PAVER_TILE = 4, MULCH_TILE = 4, SOIL_TILE = 4;
const grassMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#5b8a3a';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(235,245,200,0.10)';   // mowing stripes, 8' wide
  ctx.fillRect(0, 0, w / 2, h);
  for (let i = 0; i < 14000; i++) {
    const g = 60 + Math.random() * 90;
    ctx.fillStyle = `rgba(${(g * 0.55) | 0},${g | 0},${(g * 0.3) | 0},0.55)`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 4);
  }
  noise(ctx, w, h, 16);
}, { name: 'grass_map' });
const grassBump = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 120);
}, { name: 'grass_bump', srgb: false });
const asphaltMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#47484b';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(150,150,150,0.35)' : 'rgba(20,20,22,0.4)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  noise(ctx, w, h, 18);
}, { name: 'asphalt_map' });
const paverMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#8c8170';
  ctx.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows, bw = rh * 1.5;
  const tones = ['#b9ab93', '#a99b84', '#c4b69e', '#9f927d', '#b3a48b', '#aa9c88'];
  for (let r = 0; r < rows; r++) {
    for (let x = -((r % 2) * bw) / 2; x < w; x += bw) {
      ctx.fillStyle = tones[Math.floor(Math.random() * tones.length)];
      ctx.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4);
    }
  }
  noise(ctx, w, h, 14);
}, { name: 'paver_map' });
const mulchMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#4a3121';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(120,80,50,0.6)' : 'rgba(30,18,10,0.6)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 2);
  }
}, { name: 'mulch_map' });
const soilMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#6a5440';
  ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 30);
}, { name: 'soil_map' });
// weathered board-on-board privacy fence, 4' tile
const fenceMap = canvasTex(512, (ctx, w, h) => {
  const n = 9, bw = w / n, tones = ['#8a7158', '#7d664f', '#957b61', '#836a52'];
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(i * bw, 0, bw, h);
    ctx.fillStyle = 'rgba(40,28,18,0.6)';
    ctx.fillRect(i * bw, 0, 3, h);
    for (let k = 0; k < 14; k++) {
      ctx.fillStyle = `rgba(60,45,30,${0.08 + Math.random() * 0.1})`;
      ctx.fillRect(i * bw + 4 + Math.random() * (bw - 8), 0, 1, h);
    }
  }
  noise(ctx, w, h, 14);
}, { name: 'fence_map', h: 768 });
// black aluminium picket panel (alpha-cut), 4' tile
const picketMap = canvasTex(256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  for (let x = 0; x < w; x += w / 12) ctx.fillRect(x + 8, 0, 6, h);
}, { name: 'picket_map' });
// leafy foliage, neutral so each material tints it
const foliageMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#b8b8b8';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const v = 90 + Math.random() * 160;
    ctx.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
    ctx.beginPath();
    ctx.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 1 + Math.random() * 2.5, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}, { name: 'foliage_map' });
const barkMap = canvasTex(128, (ctx, w, h) => {
  ctx.fillStyle = '#6b5b4c';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(30,22,16,${0.2 + Math.random() * 0.4})`;
    ctx.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h);
  }
  noise(ctx, w, h, 20);
}, { name: 'bark_map' });
const DS = THREE.DoubleSide;
const S = {
  grass:   new THREE.MeshStandardMaterial({ name: 'lawn', color: 0xffffff, map: grassMap, bumpMap: grassBump, bumpScale: 1.2, roughness: 1, side: DS }),
  soil:    new THREE.MeshStandardMaterial({ name: 'soil', color: 0xffffff, map: soilMap, roughness: 1, side: DS }),
  asphalt: new THREE.MeshStandardMaterial({ name: 'asphalt', color: 0xffffff, map: asphaltMap, roughness: 0.92, side: DS }),
  pavers:  new THREE.MeshStandardMaterial({ name: 'pavers', color: 0xffffff, map: paverMap, roughness: 0.85, side: DS }),
  mulch:   new THREE.MeshStandardMaterial({ name: 'mulch', color: 0xffffff, map: mulchMap, roughness: 1, side: DS }),
  slab:    new THREE.MeshStandardMaterial({ name: 'siteconcrete', color: 0xffffff, map: concreteMap, roughness: 0.95, side: DS }),
  fence:   new THREE.MeshStandardMaterial({ name: 'fenceboards', color: 0xffffff, map: fenceMap, roughness: 0.9 }),
  post:    new THREE.MeshStandardMaterial({ name: 'fencepost', color: 0x7a6450, roughness: 0.9 }),
  picket:  new THREE.MeshStandardMaterial({ name: 'pickets', color: 0x1d1f20, map: picketMap, alphaTest: 0.5, roughness: 0.45, metalness: 0.4, side: DS }),
  black:   new THREE.MeshStandardMaterial({ name: 'blackmetal', color: 0x1b1c1d, roughness: 0.45, metalness: 0.5 }),
  bark:    new THREE.MeshStandardMaterial({ name: 'bark', color: 0xffffff, map: barkMap, roughness: 0.95 }),
  wallStone: new THREE.MeshStandardMaterial({ name: 'seatwall', color: 0x9d9386, roughness: 0.9 }),
  leaf:    [0x4c7a30, 0x5a8a38, 0x3f6a2a, 0x66954a].map((c, i) => new THREE.MeshStandardMaterial({ name: 'leaves_' + i, color: c, map: foliageMap, roughness: 0.85 })),
  conifer: new THREE.MeshStandardMaterial({ name: 'conifer', color: 0x2c5024, map: foliageMap, roughness: 0.9 }),
  arbor:   new THREE.MeshStandardMaterial({ name: 'arborvitae', color: 0x355e29, map: foliageMap, roughness: 0.9 }),
  boxwood: new THREE.MeshStandardMaterial({ name: 'boxwood', color: 0x3e6a2c, map: foliageMap, roughness: 0.85 }),
  red:     new THREE.MeshStandardMaterial({ name: 'redflowers', color: 0xb2342e, map: foliageMap, roughness: 0.8 }),
  white:   new THREE.MeshStandardMaterial({ name: 'whiteflowers', color: 0xe9e6dc, map: foliageMap, roughness: 0.8 }),
};
addNormal(S.grass, grassBump, 1.6, { blur: 1 });
addNormal(S.asphalt, asphaltMap, 2.2);
addNormal(S.pavers, paverMap, 4.5);
addNormal(S.mulch, mulchMap, 3);
addNormal(S.soil, soilMap, 2, { blur: 1 });
addNormal(S.fence, fenceMap, 3);
addNormal(S.bark, barkMap, 3);
addNormal(S.slab, concreteMap, 2.5, { blur: 1 });
S.asphalt.roughness = 0.88;
S.pavers.roughness = 0.8;


/* ---- draped geometry helpers (explicit UVs in feet / tile) --------- */
function meshFrom(name, mat, pos, uv, idx, parent = site) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.userData.fixed = true;
  parent.add(m);
  return m;
}
function gridMesh(name, mat, x0, x1, z0, z1, st, yf, tile, skip) {
  const nx = Math.max(1, Math.ceil((x1 - x0) / st)), nz = Math.max(1, Math.ceil((z1 - z0) / st));
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz;
    pos.push(x, yf(x, z), z);
    uv.push(x / tile, -z / tile);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (skip) {
      const xa = x0 + ((x1 - x0) * i) / nx, xb = x0 + ((x1 - x0) * (i + 1)) / nx;
      const za = z0 + ((z1 - z0) * j) / nz, zb = z0 + ((z1 - z0) * (j + 1)) / nz;
      if (skip(xa, za) && skip(xb, za) && skip(xa, zb) && skip(xb, zb)) continue;
    }
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  return meshFrom(name, mat, pos, uv, idx);
}
function skirtMesh(name, mat, ring, topY, botY, tile) {
  const pos = [], uv = [], idx = [];
  let s = 0;
  ring.forEach(([x, z], i) => {
    if (i) s += Math.hypot(x - ring[i - 1][0], z - ring[i - 1][1]);
    const t = topY(x, z), b = botY(x, z);
    pos.push(x, t, z, x, b, z);
    uv.push(s / tile, t / tile, s / tile, b / tile);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  return meshFrom(name, mat, pos, uv, idx);
}
function rectRing(x0, x1, z0, z1, st) {
  const pts = [], edge = (ax, az, bx, bz) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / st));
    for (let i = 0; i < n; i++) pts.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]);
  };
  edge(x0, z0, x1, z0); edge(x1, z0, x1, z1); edge(x1, z1, x0, z1); edge(x0, z1, x0, z0);
  pts.push([x0, z0]);
  return pts;
}
// a slab laid on the graded ground, its edge running down below grade
function drapeRect(name, mat, tile, x0, x1, z0, z1, off = 0.12, depth = 0.4) {
  const top = (x, z) => grade(x, z) + off;
  gridMesh(name, mat, x0, x1, z0, z1, 1, top, tile);
  skirtMesh(name + '_edge', mat, rectRing(x0, x1, z0, z1, 1), top, (x, z) => grade(x, z) - depth, tile);
}
function drapeDisc(name, mat, tile, cx, cz, r, off = 0.12, depth = 0.4) {
  const seg = 56, rings = Math.max(2, Math.ceil(r));
  const top = (x, z) => grade(x, z) + off;
  const pos = [cx, top(cx, cz), cz], uv = [cx / tile, -cz / tile], idx = [];
  for (let k = 1; k <= rings; k++) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, rr = (r * k) / rings, x = cx + rr * Math.cos(a), z = cz + rr * Math.sin(a);
    pos.push(x, top(x, z), z);
    uv.push(x / tile, -z / tile);
  }
  const base = (k) => 1 + (k - 1) * seg;
  for (let i = 0; i < seg; i++) idx.push(0, base(1) + ((i + 1) % seg), base(1) + i);
  for (let k = 1; k < rings; k++) for (let i = 0; i < seg; i++) {
    const a = base(k) + i, b = base(k) + ((i + 1) % seg), c = base(k + 1) + i, d = base(k + 1) + ((i + 1) % seg);
    idx.push(a, b, d, a, d, c);
  }
  meshFrom(name, mat, pos, uv, idx);
  const ring = [];
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; ring.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
  skirtMesh(name + '_edge', mat, ring, top, (x, z) => grade(x, z) - depth, tile);
}

/* ---- ground: lawn graded from the survey, cut as a site model at the lot lines */
function siteY(x, z) {
  const y = grade(x, z);
  const under = x > 0.6 && x < 47.1 && z > 0.6 && z < 34.4;   // below the house slab
  const paved = (x > 0 && x < 20 && z > 33.9 && z < 64.4) || (x > 21 && x < 32.2 && z > 38.4 && z < 42.1);   // under the driveway and front walk
  return under ? Math.min(y, -1.2) : paved ? y - 0.4 : y;
}
const inEgressWell = (x, z) => x > 47.4 && x < 51.6 && z > 5.4 && z < 10.6;
const lawn = gridMesh('site_lawn', S.grass, LOT.x0, LOT.x1, LOT.z0, LOT.z1, 0.5, siteY, GRASS_TILE, (x, z) => inBasement(x, z) || inEgressWell(x, z));   // open over the basement and the egress well
lawn.userData.noCast = true;
skirtMesh('site_cut_edge', S.soil, rectRing(LOT.x0, LOT.x1, LOT.z0, LOT.z1, 0.5), siteY, () => -7, SOIL_TILE).userData.noCast = true;
gridMesh('site_base', S.soil, LOT.x0, LOT.x1, LOT.z0, LOT.z1, 50, () => -7, SOIL_TILE).userData.noCast = true;

/* ---- hardscape ----------------------------------------------------- */
// driveway (meeting the lowered garage floor) and front walk, as built
addShell('site', site, { asphalt: S.asphalt, pavers: S.pavers });
// back patio (owner's sketch): a rectangle off the steps, an 18' circle on the east,
// a 14' circle on the west around the fire pit; pavers continue west along the house,
// down the west side and into the driveway
drapeRect('site_patio', S.pavers, PAVER_TILE, 10.7, 36.8, -20, -3, 0.12, 0.4);
drapeDisc('site_patio_east_circle', S.pavers, PAVER_TILE, 39.5, -20, 9, 0.125, 0.4);
drapeDisc('site_patio_west_circle', S.pavers, PAVER_TILE, 10.7, -19.8, 7, 0.13, 0.4);
drapeRect('site_path_rear', S.pavers, PAVER_TILE, -6.3, 10.7, -5.4, -3, 0.121, 0.4);
drapeRect('site_path_west', S.pavers, PAVER_TILE, -6.3, -2.3, -5.4, 36.6, 0.122, 0.4);
drapeRect('site_path_to_driveway', S.pavers, PAVER_TILE, -6.3, -0.5, 36.6, 40.5, 0.123, 0.4);
{
  // seat wall between the circles, lantern pillars at its ends
  const y = grade(24.5, -19) + 0.12;
  block('site_seat_wall', S.wallStone, 17.8, 31.2, y - 0.3, y + 1.75, -19.6, -18.4, site);
  block('site_seat_wall_cap', M.concrete, 17.8, 31.2, y + 1.75, y + 1.95, -19.75, -18.25, site);
  [[16.0, 17.8], [31.2, 33.0]].forEach(([x0, x1], i) => {
    block(`site_seat_pillar_${i}`, S.wallStone, x0, x1, y - 0.3, y + 2.4, -19.9, -18.1, site);
    block(`site_seat_pillar_cap_${i}`, M.concrete, x0 - 0.1, x1 + 0.1, y + 2.4, y + 2.6, -20.0, -18.0, site);
    const cx = (x0 + x1) / 2;
    block(`site_seat_lantern_${i}`, M.lampGlass, cx - 0.3, cx + 0.3, y + 2.6, y + 3.4, -19.3, -18.7, site);
    block(`site_seat_lantern_top_${i}`, S.black, cx - 0.4, cx + 0.4, y + 3.4, y + 3.55, -19.4, -18.6, site);
  });
  // fire pit in the west circle
  const fx = 10.7, fz = -19.8, fy = grade(fx, fz) + 0.13;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 1.3, 32, 1, true), S.wallStone.clone());
  ring.material.side = DS; ring.name = 'site_firepit_ring';
  ring.position.set(fx, fy + 0.65, fz);
  site.add(ring);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.16, 8, 32), M.concrete);
  rim.name = 'site_firepit_cap'; rim.rotation.x = Math.PI / 2; rim.position.set(fx, fy + 1.32, fz);
  site.add(rim);
  const ash = new THREE.Mesh(new THREE.CircleGeometry(2.05, 32), M.firebox);
  ash.name = 'site_firepit_bowl'; ash.rotation.x = -Math.PI / 2; ash.position.set(fx, fy + 0.5, fz);
  site.add(ash);
  // outdoor dining set on the rectangle
  const ty = grade(23.75, -9.3) + 0.12;
  const wicker = new THREE.MeshStandardMaterial({ name: 'wicker', color: 0x2a2826, roughness: 0.8 });
  const cushion = new THREE.MeshStandardMaterial({ name: 'cushion', color: 0xd9cfbd, roughness: 0.95 });
  block('site_table_top', M.screen, 20.5, 27.0, ty + 2.4, ty + 2.55, -11.0, -7.6, site);
  [[20.8, -10.8], [26.5, -10.8], [20.8, -7.8], [26.5, -7.8]].forEach(([x, z], i) =>
    block(`site_table_leg_${i}`, M.screen, x - 0.12, x + 0.12, ty, ty + 2.4, z - 0.12, z + 0.12, site));
  const chair = (n, x, z, back) => {   // back: offset direction of the backrest [dx, dz]
    block(n, wicker, x - 0.9, x + 0.9, ty, ty + 1.5, z - 0.9, z + 0.9, site);
    block(n + '_cushion', cushion, x - 0.8, x + 0.8, ty + 1.5, ty + 1.7, z - 0.8, z + 0.8, site);
    const [dx, dz] = back;
    block(n + '_back', wicker, x - 0.9 + Math.max(dx, 0) * 1.5, x + 0.9 + Math.min(dx, 0) * 1.5 - (dx === 0 ? 0 : 0),
      ty + 1.5, ty + 3.0, z - 0.9 + Math.max(dz, 0) * 1.5, z + 0.9 + Math.min(dz, 0) * 1.5, site);
  };
  [21.6, 23.75, 25.9].forEach((x, i) => {
    chair(`site_chair_n_${i}`, x, -12.1, [0, -1]);
    chair(`site_chair_s_${i}`, x, -6.5, [0, 1]);
  });
  chair('site_chair_w', 19.2, -9.3, [-1, 0]);
  chair('site_chair_e', 28.3, -9.3, [1, 0]);
}
// planting beds (mulch sits below the paving so edges never coincide)
drapeRect('site_bed_front_e', S.mulch, MULCH_TILE, 33.0, 48.0, 35.15, 39.0, 0.05, 0.15);
drapeRect('site_bed_front_w', S.mulch, MULCH_TILE, 20.6, 27.2, 35.1, 37.95, 0.05, 0.15);
drapeDisc('site_bed_corner', S.mulch, MULCH_TILE, 47.6, 36.5, 4.2, 0.058, 0.15);
drapeRect('site_bed_east', S.mulch, MULCH_TILE, 47.85, 51.0, 10.75, 33, 0.05, 0.15);
drapeRect('site_bed_rear_w', S.mulch, MULCH_TILE, -0.2, 15.6, -3.0, -0.12, 0.05, 0.15);
drapeRect('site_bed_rear_mid', S.mulch, MULCH_TILE, 23.4, 35.0, -3.0, -0.12, 0.05, 0.15);
drapeRect('site_bed_rear_fence', S.mulch, MULCH_TILE, 12, 56, -44.4, -40.8, 0.05, 0.15);
drapeRect('site_bed_west_fence', S.mulch, MULCH_TILE, -12.4, -7.2, -8, 20, 0.05, 0.15);
drapeRect('site_bed_rear_e', S.mulch, MULCH_TILE, 36.9, 47.7, -10.6, 1.95, 0.05, 0.15);

/* ---- fences: board fence on the rear + west lines, black picket on the east line (perimeter only) */
function fenceRun(name, x0, z0, x1, z1, kind, gaps = []) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 8), seg = L / n;
  const dx = (x1 - x0) / L, dz = (z1 - z0) / L, rot = Math.atan2(-dz, dx);
  const H = kind === 'wood' ? 6 : 4.2;
  const built = (i) => i >= 0 && i < n && !gaps.some(([a, b]) => seg * (i + 1) > a && seg * i < b);
  for (let i = 0; i <= n; i++) {
    if (!built(i - 1) && !built(i)) continue;   // no free-standing posts where a gap leaves them alone
    const x = x0 + dx * seg * i, z = z0 + dz * seg * i, y = grade(x, z);
    if (kind === 'wood') box(`${name}_post_${i}`, S.post, 0.42, H + 0.9, 0.42, x, y + (H + 0.9) / 2 - 0.4, z, site);
    else box(`${name}_post_${i}`, S.black, 0.2, H + 0.7, 0.2, x, y + (H + 0.7) / 2 - 0.3, z, site);
  }
  for (let i = 0; i < n; i++) {
    const s0 = seg * i, s1 = seg * (i + 1);
    if (gaps.some(([a, b]) => s1 > a && s0 < b)) continue;
    const mx = x0 + dx * (s0 + s1) / 2, mz = z0 + dz * (s0 + s1) / 2;
    const yb = Math.min(grade(x0 + dx * s0, z0 + dz * s0), grade(x0 + dx * s1, z0 + dz * s1)) + 0.15;
    if (kind === 'wood') {
      const p = box(`${name}_panel_${i}`, tiled(S.fence, (seg - 0.42) / 4, 1), seg - 0.42, H, 0.14, mx, yb + H / 2, mz, site);
      p.rotation.y = rot; p.userData.fixed = true;
    } else {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(seg - 0.2, H - 0.3), tiled(S.picket, (seg - 0.2) / 4, 1));
      p.name = `${name}_pickets_${i}`; p.userData.fixed = true;
      p.rotation.y = rot; p.position.set(mx, yb + H / 2, mz);
      site.add(p);
      [0.35, H - 0.25].forEach((h, k) => {
        const r = box(`${name}_rail_${i}_${k}`, S.black, seg - 0.2, 0.12, 0.1, mx, yb + h, mz, site);
        r.rotation.y = rot;
      });
    }
  }
}
fenceRun('site_fence_rear', LOT.x0 + 0.3, LOT.z0 + 0.3, LOT.x1 - 0.3, LOT.z0 + 0.3, 'wood');
fenceRun('site_fence_west', LOT.x0 + 0.3, LOT.z0 + 0.3, LOT.x0 + 0.3, 22, 'wood');
fenceRun('site_fence_east', LOT.x1 - 0.3, LOT.z0 + 0.3, LOT.x1 - 0.3, 28, 'picket');


export { DS, S, drapeRect, lawn, site };
