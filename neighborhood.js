// The street and the houses around 22 Manhattan Pl (not exported with the model).
// Placed from Mike's aerial (Google Maps screenshot, north up, about 4 px per foot, our house's
// rear-west corner at pixel 512,600) and the drone photos. Plan feet: X east, Z south, Y up.
// Beyond the lot the ground follows public elevation data (terrain.js); near it, the survey.
import * as THREE from 'three';
import { namedTex } from './texstore.js';
import { TERRAIN } from './terrain.js';

const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;
const SIDING_TILE = 4.72, ROOF_TILE = 3.9, CONCRETE_TILE = 3.3, ASPHALT_TILE = 8, PAVER_TILE = 4, LAWN_TILE = 16;

/* ---- terrain ------------------------------------------------------- */
function gridAt(g, x, z) {
  const n = g.n;
  const cx = clamp((x - g.x0) / g.step, 0, n - 1.0001), cz = clamp((z - g.z0) / g.step, 0, n - 1.0001);
  const i = Math.floor(cx), j = Math.floor(cz), a = cx - i, b = cz - j, d = g.d, k = j * n + i;
  return d[k] * (1 - a) * (1 - b) + d[k + 1] * a * (1 - b) + d[k + n] * (1 - a) * b + d[k + n + 1] * a * b;
}
const IN = TERRAIN.inner, OUT = TERRAIN.outer, IN_LO = IN.x0, IN_HI = IN.x0 + IN.step * (IN.n - 1);
/** Elevation (ft) relative to the house centre, from the public terrain data. */
export function terrainAt(x, z) {
  const o = gridAt(OUT, x, z);
  const edge = Math.min(x - IN_LO, IN_HI - x, z - IN_LO, IN_HI - z);
  if (edge <= 0) return o;
  return o + (gridAt(IN, x, z) - o) * smooth(edge, 0, 100);
}
/** Ground height: the survey grading on and near the lot, the terrain data's relief beyond. */
export function makeGroundHeight(grade, LOT) {
  const B = 60;
  return (x, z) => {
    const xc = clamp(x, LOT.x0 - B, LOT.x1 + B), zc = clamp(z, LOT.z0 - B, LOT.z1 + B);
    const y = grade(xc, zc) - 0.03;
    return xc === x && zc === z ? y : y + terrainAt(x, z) - terrainAt(xc, zc);
  };
}

/* ---- streets -------------------------------------------------------- */
// Manhattan Pl: survey, 8' from the front lot line to the pavement, 17' of pavement, granite curbs.
// Vidoni Pl: tees in from the south ~110' west of us and bends away south-west (aerial).
// The street behind the north neighbours (their driveways run north to it) is a guess.
export const NEAR = { x0: -405, x1: 480 };          // the fine ground mesh: curbs, verges, sunken road
const MAN = { cl: 81.5, hw: 8.5, z0: 73, z1: 90 };
const VID = { pts: [[-107, 90], [-108, 140], [-124, 215], [-158, 300], [-196, 390]], hw: 12 };
const NORTH = { z0: -180, z1: -163 };
const REVEAL = 0.5, ROAD_DROP = 0.42;               // curb reveal; road edge below the lawn

function polyDist(pts, x, z) {
  let best = { d: Infinity, s: 0, side: 0 }, acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0, 1);
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, s: acc + t * L, side: Math.sign((x - ax) * dz - (z - az) * dx) };
    acc += L;
  }
  return best;
}
/** True where the fine ground mesh dips under a sunken street (the verges and curbs cover the edge). */
export function groundCut(x, z) {
  if (x >= NEAR.x0 - 3 && x <= NEAR.x1 + 3 && Math.abs(z - MAN.cl) < MAN.hw + 5.5) return true;
  return z > 84 && polyDist(VID.pts, x, z).d < VID.hw + 5.5;
}

/** 0..1: how deep into the woods across the street a point is (leaf litter instead of lawn). */
export function woodsMask(x, z) {
  const edge = Math.min(x + 250, 300 - x, z - 100, 340 - z);
  let m = smooth(edge, 0, 8);
  if (m <= 0) return 0;
  m *= smooth(polyDist(VID.pts, x, z).d, VID.hw + 13, VID.hw + 19);
  const inLot = Math.min(x + 72, 2 - x, z - 145, 228 - z);   // the house in the woods keeps a lawn
  return m * (1 - 0.7 * smooth(inLot, 0, 10));
}

/* ---- the neighbourhood ---------------------------------------------- */
export function buildNeighborhood(fx, ctx) {
  const { grade, LOT, M, S, FOL, root, yAt } = ctx;
  const group = new THREE.Group();
  group.name = 'neighbourhood';
  fx.add(group);
  const R = mulberry(4242);

  /* materials */
  const linBeige = new THREE.Color(0xd7ccb0);           // the siding texture's own colour
  const linRoof = new THREE.Color(0x7d8180);            // the shingle texture's own colour
  const tintFor = (hex, base) => { const c = new THREE.Color(hex); return [c.r / base.r, c.g / base.g, c.b / base.b]; };
  const vc = (m, extra = {}) => { const c = m.clone(); c.vertexColors = true; Object.assign(c, extra); return c; };
  const MAT = {
    siding: vc(M.siding),
    roof: vc(M.roof),
    trim: new THREE.MeshStandardMaterial({ name: 'nb_trim', color: 0xffffff, roughness: 0.55, vertexColors: true }),
    glass: new THREE.MeshStandardMaterial({ name: 'nb_glass', color: 0x1c2328, roughness: 0.06, metalness: 0.25, envMapIntensity: 1.5 }),
    glassLit: new THREE.MeshStandardMaterial({ name: 'nb_glass_lit', color: 0x1c2328, roughness: 0.06, metalness: 0.25, envMapIntensity: 1.5, emissive: 0xffc27a, emissiveIntensity: 0 }),
    door: new THREE.MeshStandardMaterial({ name: 'nb_door', color: 0xffffff, roughness: 0.5, vertexColors: true }),
    garage: M.garage.clone(),
    concrete: M.concrete.clone(),
    asphalt: S.asphalt,
    pavers: S.pavers,
    lawn: ctx.lawnMat,
    granite: graniteMaterial(),
    water: new THREE.MeshStandardMaterial({ name: 'poolwater', color: 0x2f9fc4, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.3 }),
    deck: new THREE.MeshStandardMaterial({ name: 'deckboards', color: 0xd9d6cf, roughness: 0.7 }),
    pole: poleMaterial(),
    wire: new THREE.MeshStandardMaterial({ name: 'wire', color: 0x1e1f20, roughness: 0.6 }),
    alwire: new THREE.MeshStandardMaterial({ name: 'aluminiumwire', color: 0x8d9295, roughness: 0.4, metalness: 0.6 }),
    porcelain: new THREE.MeshStandardMaterial({ name: 'insulator', color: 0x9aa59a, roughness: 0.3 }),
    steel: new THREE.MeshStandardMaterial({ name: 'galvanized', color: 0x9ea3a6, roughness: 0.45, metalness: 0.6 }),
    black: new THREE.MeshStandardMaterial({ name: 'mailboxblack', color: 0x161718, roughness: 0.45, metalness: 0.3 }),
    flag: new THREE.MeshStandardMaterial({ name: 'mailboxflag', color: 0xb01e1e, roughness: 0.5 }),
    lamp: new THREE.MeshStandardMaterial({ name: 'streetlamp', color: 0x30302c, emissive: 0xfff1d8, emissiveIntensity: 0, roughness: 0.4 }),
  };

  /* ---- geometry buckets: everything with the same material is one mesh ---- */
  const buckets = new Map();
  const bucket = (key) => { if (!buckets.has(key)) buckets.set(key, { p: [], n: [], uv: [], c: [] }); return buckets.get(key); };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
  // a quad (or triangle) a,b,c[,d]; winding fixed to face `hint`; uv [[u,v]...]; col [r,g,b]
  function poly(key, P, UV, col = [1, 1, 1], hint = null) {
    _a.set(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]);
    _b.set(P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]);
    _n.crossVectors(_a, _b).normalize();
    let order = P.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    if (hint && _n.x * hint[0] + _n.y * hint[1] + _n.z * hint[2] < 0) { _n.negate(); order = P.length === 4 ? [0, 2, 1, 0, 3, 2] : [0, 2, 1]; }
    const B = bucket(key);
    for (const i of order) {
      B.p.push(P[i][0], P[i][1], P[i][2]);
      B.n.push(_n.x, _n.y, _n.z);
      B.uv.push(UV ? UV[i][0] : 0, UV ? UV[i][1] : 0);
      B.c.push(col[0], col[1], col[2]);
    }
  }
  // axis box; uv: 'world' (feet / tile) or 'unit'
  function box(key, x0, x1, y0, y1, z0, z1, col, tile = 0, skipBottom = true) {
    const W = (u, v) => (tile ? [u / tile, v / tile] : null);
    const faces = [
      [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], (p) => W(-p[2], p[1])],
      [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], (p) => W(p[2], p[1])],
      [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], (p) => W(p[0], p[1])],
      [[[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], (p) => W(-p[0], p[1])],
      [[[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], (p) => W(p[0], -p[2])],
    ];
    if (!skipBottom) faces.push([[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], (p) => W(p[0], p[2])]);
    for (const [P, h, uvf] of faces) {
      const uv = tile ? P.map(uvf) : [[0, 0], [1, 0], [1, 1], [0, 1]];
      poly(key, P, uv, col, h);
    }
  }
  function finish(key, mat, name, { cast = true, receive = true } = {}) {
    const B = buckets.get(key);
    if (!B || !B.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
    if (mat.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = cast;
    m.receiveShadow = receive;
    group.add(m);
    buckets.delete(key);
    return m;
  }

  /* ---- surfaces that follow the ground ------------------------------ */
  // a grid surface over x0..x1, z0..z1 at yAt + lift(x, z)
  function surface(name, mat, x0, x1, z0, z1, sx, sz, lift, tile) {
    const nx = Math.max(1, Math.ceil((x1 - x0) / sx)), nz = Math.max(1, Math.ceil((z1 - z0) / sz));
    const p = [], uv = [], ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz;
      p.push(x, yAt(x, z) + lift(x, z), z);
      uv.push(x / tile, -z / tile);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      ix.push(a, c, b, b, c, d);
    }
    return meshFrom(name, mat, p, uv, ix);
  }
  // a ribbon along a polyline: offsets o0..o1 (positive = left of travel), along s0..s1
  function ribbon(name, mat, pts, o0, o1, s0, s1, step, nCross, lift, tile) {
    const path = walk(pts, step, s0, s1);
    const p = [], uv = [], ix = [];
    for (const q of path) for (let k = 0; k <= nCross; k++) {
      const o = o0 + ((o1 - o0) * k) / nCross;
      const x = q.x + q.nx * o, z = q.z + q.nz * o;
      p.push(x, yAt(x, z) + lift(x, z, o, q.s), z);
      uv.push(x / tile, -z / tile);
    }
    const W = nCross + 1;
    for (let j = 0; j < path.length - 1; j++) for (let k = 0; k < nCross; k++) {
      const a = j * W + k, b = a + 1, c = a + W, d = c + 1;
      ix.push(a, c, b, b, c, d);
    }
    return meshFrom(name, mat, p, uv, ix);
  }
  function meshFrom(name, mat, p, uv, ix) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) {           // keep every surface facing up
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
      g.setIndex(ix);
      g.computeVertexNormals();
    }
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.receiveShadow = true;
    group.add(m);
    return m;
  }

  /* ---- Manhattan Pl, Vidoni Pl and the street to the north ---------- */
  // driveway aprons on the north side of Manhattan Pl: ours, the twin's, the west neighbour's,
  // the far-west house's (x ranges)
  const APRONS = [[-0.5, 20.5], [95.5, 116.5], [-36, -24], [-128, -116]];
  const apronLift = (z) => 0.15 + (-ROAD_DROP + 0.12 - 0.15) * clamp((z - LOT.z1) / (MAN.z0 - 0.5 - LOT.z1), 0, 1);
  const nearApron = (x) => {                         // 0 on an apron, 1 clear of it
    let w = 1;
    for (const [a, b] of APRONS) w = Math.min(w, smooth(Math.max(a - x, x - b, 0), 0.25, 2.5));
    return w;
  };
  const crown = (o, hw) => 0.2 * (1 - (o / hw) ** 2);
  // how far the near road is sunk below the lawn (fades out past the fine ground mesh)
  const sink = (x) => 1 - smooth(Math.max(NEAR.x0 + 30 - x, x - (NEAR.x1 - 30), 0), 0, 30);
  const manPts = [[NEAR.x0, MAN.cl], [NEAR.x1, MAN.cl]];
  ribbon('street_manhattan_pl', MAT.asphalt, manPts, -MAN.hw, MAN.hw, 0, Infinity, 5, 8,
    (x, z, o) => { const k = sink(x); return k * (-ROAD_DROP + crown(o, MAN.hw)) + (1 - k) * 0.15; }, ASPHALT_TILE);
  surface('street_manhattan_pl_west', MAT.asphalt, -2400, NEAR.x0, MAN.z0, MAN.z1, 10, MAN.z1 - MAN.z0, () => 0.15, ASPHALT_TILE);
  surface('street_manhattan_pl_east', MAT.asphalt, NEAR.x1, 2500, MAN.z0, MAN.z1, 10, MAN.z1 - MAN.z0, () => 0.15, ASPHALT_TILE);
  // north verge (front lawns between the lot lines and the curb), broken at the aprons and blended
  // down into them; south verge, broken at Vidoni Pl
  {
    // pieces between the aprons, each sloping down into the apron beside it at its ends
    const cuts = APRONS.slice().sort((p, q) => p[0] - q[0]);
    let x = NEAR.x0;
    for (const [a, b2] of [...cuts, [NEAR.x1, NEAR.x1]]) {
      // our own frontage uses the yard's lawn material, so the lawn reads as one surface to the curb
      if (a > x) for (const [p0, p1, mat] of [[x, Math.min(a, LOT.x0), MAT.lawn], [Math.max(x, LOT.x0), Math.min(a, LOT.x1), ctx.S.grass], [Math.max(x, LOT.x1), a, MAT.lawn]]) {
        if (p1 > p0) surface('verge_manhattan_north', mat, p0, p1, LOT.z1, MAN.z0, 1, 0.5,
          (px, z) => { const w = nearApron(px); return w * 0.05 + (1 - w) * (apronLift(z) + 0.01); }, LAWN_TILE);
      }
      x = b2;
    }
  }
  const vidX0 = VID.pts[0][0] - VID.hw, vidX1 = VID.pts[0][0] + VID.hw;
  surface('verge_manhattan_south_w', MAT.lawn, NEAR.x0, vidX0, MAN.z1, 100, 2, 1, () => 0.05, LAWN_TILE);
  surface('verge_manhattan_south_e', MAT.lawn, vidX1, NEAR.x1, MAN.z1, 100, 2, 1, () => 0.05, LAWN_TILE);
  // aprons: each driveway runs down to the dropped curb
  for (const [a, b] of APRONS) {
    surface('driveway_apron', MAT.asphalt, a, b, LOT.z1, MAN.z0 - 0.5, 1, 0.5, (x, z) => apronLift(z), ASPHALT_TILE);
  }
  // Vidoni Pl
  const vidLift = (x, z, o, s) => -ROAD_DROP + crown(o, VID.hw) * smooth(s, 0, 20);
  ribbon('street_vidoni_pl', MAT.asphalt, VID.pts, -VID.hw, VID.hw, 0, Infinity, 5, 8, vidLift, ASPHALT_TILE);
  ribbon('verge_vidoni_e', MAT.lawn, VID.pts, VID.hw, VID.hw + 13, 0, Infinity, 4, 6, () => 0.05, LAWN_TILE);
  ribbon('verge_vidoni_w', MAT.lawn, VID.pts, -VID.hw - 13, -VID.hw, 0, Infinity, 4, 6, () => 0.05, LAWN_TILE);
  // the street the north neighbours face (guess: no curb, laid on the ground)
  surface('street_north', MAT.asphalt, NEAR.x0, NEAR.x1, NORTH.z0, NORTH.z1, 5, 4.25, () => 0.15, ASPHALT_TILE);

  /* ---- granite block curbs ------------------------------------------- */
  const curbs = [];      // [x, z, angle, top, len]
  function curbRun(pts, offset, s0, s1, topFn) {
    const path = walk(pts, 0.25, s0, s1);
    let acc = 0, start = path[0];
    let len = 0.9 + R() * 0.3;
    for (const q of path) {
      acc = q.s - start.s;
      if (acc < len) continue;
      const ms = (start.s + q.s) / 2;
      const m = path.find((r) => r.s >= ms) || q;
      const x = m.x + m.nx * offset, z = m.z + m.nz * offset;
      curbs.push([x, z, Math.atan2(-(q.z - start.z), q.x - start.x), topFn(x, z), len - 0.03]);
      start = q;
      len = 0.9 + R() * 0.3;
    }
  }
  const curbTop = (x, z) => yAt(x, z) + REVEAL - ROAD_DROP;
  const off = MAN.hw + 0.26;
  // north side: dropped at each apron
  curbRun(manPts, off, 25, NEAR.x1 - NEAR.x0 - 25, (x, z) => {
    const w = nearApron(x);
    return yAt(x, z) + w * (REVEAL - ROAD_DROP) + (1 - w) * (0.12 - ROAD_DROP);
  });
  curbRun(manPts, -off, 25, vidX0 - 0.3 - NEAR.x0, curbTop);
  curbRun(manPts, -off, vidX1 + 0.3 - NEAR.x0, NEAR.x1 - NEAR.x0 - 25, curbTop);
  curbRun(VID.pts, VID.hw + 0.26, 0.6, Infinity, curbTop);
  curbRun(VID.pts, -VID.hw - 0.26, 0.6, Infinity, curbTop);
  {
    const g = new THREE.BoxGeometry(1, 1.2, 0.5);
    g.translate(0, -0.6, 0);
    const im = new THREE.InstancedMesh(g, MAT.granite, curbs.length);
    im.name = 'curb_granite_blocks';
    const o = new THREE.Object3D(), c = new THREE.Color();
    curbs.forEach(([x, z, a, top, len], i) => {
      o.position.set(x, top + (R() - 0.5) * 0.02, z);
      o.rotation.set((R() - 0.5) * 0.01, a + (R() - 0.5) * 0.015, (R() - 0.5) * 0.01);
      o.scale.set(len, 1, 1);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      const t = 0.85 + R() * 0.25;
      im.setColorAt(i, c.setRGB(t, t * (0.98 + R() * 0.03), t * (0.96 + R() * 0.05)));
    });
    im.receiveShadow = true;
    im.castShadow = false;
    group.add(im);
  }

  /* ---- our driveway: grey Belgian block edging out to the street ---- */
  {
    const blocks = [];
    const topAt = (x, z) => (z <= LOT.z1 ? grade(x, z) + 0.12 : yAt(x, z) + apronLift(z)) + 0.03;
    for (const [xa, xb] of [[-0.5, 0.3], [19.7, 20.5]]) {
      for (let row = 0; row < 2; row++) {
        const xc = xa + 0.2 + row * 0.4;
        let z = 36.25 + (row ? 0.37 : 0);
        while (z < MAN.z0 - 0.55) {
          const L = Math.min(0.62 + R() * 0.2, MAN.z0 - 0.55 - z);
          if (L < 0.2) break;
          blocks.push([xc + (R() - 0.5) * 0.03, z + L / 2, topAt(xc, z + L / 2), L - 0.04]);
          z += L;
        }
      }
    }
    const g = new THREE.BoxGeometry(0.36, 0.7, 1);
    g.translate(0, -0.35, 0);
    const im = new THREE.InstancedMesh(g, MAT.granite, blocks.length);
    im.name = 'driveway_belgian_block_edging';
    const o = new THREE.Object3D(), c = new THREE.Color();
    blocks.forEach(([x, z, top, L], i) => {
      o.position.set(x, top + (R() - 0.5) * 0.015, z);
      o.rotation.set((R() - 0.5) * 0.03, (R() - 0.5) * 0.04, (R() - 0.5) * 0.03);
      o.scale.set(1, 1, L);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      const t = 0.78 + R() * 0.3;
      im.setColorAt(i, c.setRGB(t, t, t * (0.97 + R() * 0.05)));
    });
    im.receiveShadow = true;
    group.add(im);
  }

  /* ---- houses ---------------------------------------------------------- */
  const houses = [];      // { pts: [[x,y,z]...], base } for the projected shadows
  const lit = () => R() < 0.45;
  /**
   * A simple house: wall boxes with lap siding, gable roofs with fascia and soffits, windows,
   * a front door and a garage door. vols: [{ x0, x1, z0, z1, h (plate height), ridge: 'x'|'z',
   * pitch, oh }]; doors: [{ vol, face, u, w, h, kind: 'door'|'garage' }] (u along the face, from
   * its left end seen from outside).
   */
  function simpleHouse(name, spec) {
    const sid = tintFor(spec.siding, linBeige), roofT = tintFor(spec.roof, linRoof);
    const trimC = spec.trim ? tintFor(spec.trim, new THREE.Color(0xffffff)) : [1, 1, 1];
    let gMin = Infinity, gMax = -Infinity;
    for (const v of spec.vols) for (const [x, z] of [[v.x0, v.z0], [v.x1, v.z0], [v.x0, v.z1], [v.x1, v.z1]]) {
      const y = yAt(x, z); gMin = Math.min(gMin, y); gMax = Math.max(gMax, y);
    }
    const floor = gMax + (spec.found ?? 1.2);
    const shadowPts = [];
    spec.vols.forEach((v, vi) => {
      const yTop = floor + v.h;
      box('concrete', v.x0 - 0.06, v.x1 + 0.06, gMin - 1.5, floor, v.z0 - 0.06, v.z1 + 0.06, [1, 1, 1], CONCRETE_TILE);
      box('siding', v.x0, v.x1, floor, yTop, v.z0, v.z1, sid, SIDING_TILE);
      // corner boards
      for (const [cx, cz] of [[v.x0, v.z0], [v.x1, v.z0], [v.x0, v.z1], [v.x1, v.z1]]) {
        box('trim', cx - 0.3, cx + 0.3, floor, yTop, cz - 0.3, cz + 0.3, trimC);
      }
      gableRoof(v, yTop, sid, roofT, trimC, shadowPts);
      // windows on each face, avoiding doors
      const storeys = Math.max(1, Math.round(v.h / 9));
      const faces = faceList(v);
      for (const f of faces) {
        const doors = (spec.doors || []).filter((d) => d.vol === vi && d.face === f.id);
        for (const d of doors) {
          const u0 = d.u, u1 = d.u + d.w;
          if (d.kind === 'garage') {
            facePanel(f, u0, u1, gMin + 0.1, gMin + 0.1 + d.h, 'garage', [1, 1, 1], 0.05, true);
            facePanel(f, u0 - 0.4, u1 + 0.4, gMin + 0.1, gMin + 0.5 + d.h, 'trim', trimC, 0.03);
          } else {
            facePanel(f, u0, u1, floor, floor + 6.8, 'door', spec.door ? tintFor(spec.door, new THREE.Color(0xffffff)) : [0.15, 0.2, 0.3], 0.06);
            facePanel(f, u0 - 0.4, u1 + 0.4, floor, floor + 7.2, 'trim', trimC, 0.04);
          }
        }
        const n = Math.floor((f.L - 4) / (spec.spacing || 10));
        for (let s = 0; s < storeys; s++) {
          for (let k = 0; k < n; k++) {
            const uc = (f.L * (k + 0.5)) / n;
            if (doors.some((d) => uc > d.u - 2.6 && uc < d.u + d.w + 2.6 && (s === 0 || d.kind === 'garage' && s === 0))) continue;
            if ((spec.skip || []).some(([fid, u]) => fid === f.id && Math.abs(u - uc) < 2)) continue;
            const y0 = floor + s * 9 + 2.6, ww = spec.winW || 3, wh = spec.winH || 4.6;
            facePanel(f, uc - ww / 2 - 0.35, uc + ww / 2 + 0.35, y0 - 0.35, y0 + wh + 0.35, 'trim', trimC, 0.04);
            facePanel(f, uc - ww / 2, uc + ww / 2, y0, y0 + wh, lit() ? 'glassLit' : 'glass', [1, 1, 1], 0.07);
            facePanel(f, uc - 0.04, uc + 0.04, y0, y0 + wh, 'trim', trimC, 0.08);
            facePanel(f, uc - ww / 2, uc + ww / 2, y0 + wh / 2 - 0.05, y0 + wh / 2 + 0.05, 'trim', trimC, 0.08);
          }
        }
      }
    });
    for (const v of spec.vols) for (const [x, z] of [[v.x0, v.z0], [v.x1, v.z0], [v.x0, v.z1], [v.x1, v.z1]]) shadowPts.push([x, floor, z]);
    houses.push({ name, pts: shadowPts, base: gMin });
    return { floor, gMin };
  }
  // the four walls of a volume as frames: origin at the face's left end (seen from outside)
  function faceList(v) {
    return [
      { id: 'S', o: [v.x0, v.z1], u: [1, 0], n: [0, 1], L: v.x1 - v.x0 },
      { id: 'N', o: [v.x1, v.z0], u: [-1, 0], n: [0, -1], L: v.x1 - v.x0 },
      { id: 'E', o: [v.x1, v.z1], u: [0, -1], n: [1, 0], L: v.z1 - v.z0 },
      { id: 'W', o: [v.x0, v.z0], u: [0, 1], n: [-1, 0], L: v.z1 - v.z0 },
    ];
  }
  function facePanel(f, u0, u1, y0, y1, key, col, out, unitUV = false) {
    const P = (u, y) => [f.o[0] + f.u[0] * u + f.n[0] * out, y, f.o[1] + f.u[1] * u + f.n[1] * out];
    const uv = unitUV ? [[0, 0], [1, 0], [1, 1], [0, 1]] : null;
    poly(key, [P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1)], uv, col, [f.n[0], 0, f.n[1]]);
  }
  function gableRoof(v, yTop, sid, roofT, trimC, shadowPts) {
    const alongX = v.ridge === 'x';
    // local frame: a = along the ridge, b = across it
    const a0 = alongX ? v.x0 : v.z0, a1 = alongX ? v.x1 : v.z1, b0 = alongX ? v.z0 : v.x0, b1 = alongX ? v.z1 : v.x1;
    const P = (a, y, b) => (alongX ? [a, y, b] : [b, y, a]);
    const H = (ha, hy, hb) => (alongX ? [ha, hy, hb] : [hb, hy, ha]);
    const oh = v.oh ?? 1, pitch = v.pitch ?? 0.5, bc = (b0 + b1) / 2, hd = (b1 - b0) / 2;
    const yR = yTop + pitch * hd, yE = yTop - pitch * oh, A0 = a0 - oh, A1 = a1 + oh;
    const S = Math.hypot(hd + oh, yR - yE);
    for (const [bE, sgn] of [[b0 - oh, -1], [b1 + oh, 1]]) {
      const uvs = [[A0 / ROOF_TILE, 0], [A1 / ROOF_TILE, 0], [A1 / ROOF_TILE, S / ROOF_TILE], [A0 / ROOF_TILE, S / ROOF_TILE]];
      poly('roof', [P(A0, yE, bE), P(A1, yE, bE), P(A1, yR, bc), P(A0, yR, bc)], uvs, roofT, H(0, 1, sgn));
      // underside (soffit) and fascia
      poly('trim', [P(A0, yE - 0.35, bE), P(A1, yE - 0.35, bE), P(A1, yR - 0.35, bc), P(A0, yR - 0.35, bc)], null, trimC, H(0, -1, -sgn));
      poly('trim', [P(A0, yE - 0.55, bE + sgn * 0.02), P(A1, yE - 0.55, bE + sgn * 0.02), P(A1, yE + 0.02, bE + sgn * 0.02), P(A0, yE + 0.02, bE + sgn * 0.02)], null, trimC, H(0, 0, sgn));
      // rake boards
      for (const [aE, sa] of [[A0, -1], [A1, 1]]) {
        poly('trim', [P(aE + sa * 0.02, yE - 0.55, bE), P(aE + sa * 0.02, yE + 0.02, bE), P(aE + sa * 0.02, yR + 0.02, bc), P(aE + sa * 0.02, yR - 0.55, bc)], null, trimC, H(sa, 0, 0));
      }
    }
    // gable triangles in siding
    for (const [aW, sa] of [[a0, -1], [a1, 1]]) {
      const tri = [P(aW, yTop, b0), P(aW, yTop, b1), P(aW, yR, bc)];
      const uv = tri.map((p) => [(alongX ? p[2] * -sa : p[0] * sa) / SIDING_TILE, p[1] / SIDING_TILE]);
      poly('siding', tri, uv, sid, H(sa, 0, 0));
    }
    shadowPts.push(P(A0, yE, b0 - oh), P(A1, yE, b0 - oh), P(A0, yE, b1 + oh), P(A1, yE, b1 + oh), P(A0, yR, bc), P(A1, yR, bc));
  }
  const flat = (name, mat, x0, x1, z0, z1, lift, tile, s = 2) => surface(name, mat, x0, x1, z0, z1, s, s, () => lift, tile);

  /* the east neighbour: the same house as ours (aerial), light blue siding, no shutters */
  const TWIN = 96;
  {
    const twin = cloneSimplified(root, {
      siding: tintFor(0xaec4d6, linBeige), roof: tintFor(0x9ba1a3, linRoof), glass: MAT.glass,
    });
    twin.name = 'neighbour_east_twin';
    const dy = yAt(TWIN + 24, 17.5) + 0.03 - grade(24, 17.5);
    twin.position.set(TWIN, dy, 0);
    group.add(twin);
    const pts = [];
    twin.traverse((m) => {
      if (!m.isMesh || !/shingle|siding/.test(m.material.name)) return;
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 3) pts.push([p.getX(i) + TWIN, p.getY(i) + dy, p.getZ(i)]);
    });
    houses.push({ name: 'twin', pts, base: yAt(TWIN + 24, 17.5) });
    // its driveway, walk and garage apron (as ours); a white composite deck off the rear slider
    flat('neighbour_east_driveway', MAT.asphalt, TWIN - 0.5, TWIN + 20.5, 36.2, LOT.z1, 0.15, ASPHALT_TILE, 1);
    flat('neighbour_east_walk', MAT.pavers, TWIN + 20.5, TWIN + 32.7, 38, 42.5, 0.14, PAVER_TILE, 1);
    const fy = dy + 2.0;
    box('deck', TWIN + 12, TWIN + 32, fy - 0.25, fy, -13, -0.05, [1, 1, 1]);
    for (const x of [TWIN + 12.2, TWIN + 22, TWIN + 31.8]) box('deck', x - 0.25, x + 0.25, yAt(x, -12.8) - 0.3, fy - 0.25, -13, -12.5, [1, 1, 1]);
    // railing: posts and a top rail on three sides
    const railY = fy + 3;
    for (let x = TWIN + 12.1; x <= TWIN + 31.95; x += 3.3) box('trim', x - 0.15, x + 0.15, fy, railY, -12.95, -12.65, [1, 1, 1]);
    box('trim', TWIN + 12, TWIN + 32, railY - 0.15, railY, -13, -12.6, [1, 1, 1]);
    box('trim', TWIN + 12, TWIN + 12.4, railY - 0.15, railY, -13, -0.1, [1, 1, 1]);
    box('trim', TWIN + 31.6, TWIN + 32, railY - 0.15, railY, -13, -0.1, [1, 1, 1]);
    for (let s = 0; s < 4; s++) box('deck', TWIN + 15, TWIN + 19, fy - 0.45 * (s + 1) - 0.12, fy - 0.45 * (s + 1), -13 - 0.9 * (s + 1), -13 - 0.9 * s, [1, 1, 1]);
  }

  /* the west neighbour: a long brown-roofed ranch with a rear wing, a flat-roofed addition on our
     side, a brick front terrace, and a pool with a cabana out back (aerial) */
  {
    const { floor } = simpleHouse('neighbour_west', {
      siding: 0xe9e6dc, roof: 0x6d5546, trim: 0xffffff, door: 0x6b3a2a,
      vols: [
        { x0: -84, x1: -26, z0: 12, z1: 40, h: 9, ridge: 'x', pitch: 6 / 12, oh: 1.2 },
        { x0: -53, x1: -27, z0: 1.5, z1: 12, h: 9, ridge: 'z', pitch: 5 / 12, oh: 1 },
        { x0: -25.5, x1: -14.5, z0: 16, z1: 34, h: 9, ridge: 'z', pitch: 1.5 / 12, oh: 0.6 },
      ],
      doors: [{ vol: 0, face: 'S', u: 34, w: 3.2 }, { vol: 0, face: 'S', u: 48, w: 9, h: 7.5, kind: 'garage' }],
    });
    flat('neighbour_west_driveway', MAT.asphalt, -36, -24, 40, LOT.z1, 0.15, ASPHALT_TILE, 1);
    flat('neighbour_west_terrace', MAT.pavers, -72, -37, 40, 47.5, 0.14, PAVER_TILE, 1);
    flat('neighbour_west_pool_patio', MAT.pavers, -90, -27, -30, -0.5, 0.13, PAVER_TILE, 2);
    // kidney-ish pool: water set 0.5' down in a coping ring
    pool(-47, -14.5, 17, 11.5, floor);
    simpleHouse('neighbour_west_cabana', {
      siding: 0xeeeeea, roof: 0xd8d8d2, vols: [{ x0: -81, x1: -70, z0: -21, z1: -10, h: 8, ridge: 'x', pitch: 3 / 12, oh: 0.8 }],
      doors: [{ vol: 0, face: 'E', u: 3.5, w: 3.2 }], spacing: 8,
    });
  }
  /* further west: another ranch and its detached garage (partly off the aerial: guess) */
  simpleHouse('neighbour_far_west', {
    siding: 0xe6d9a8, roof: 0x6f5848, door: 0x2e4a3a,
    vols: [{ x0: -162, x1: -112, z0: 4, z1: 40, h: 9, ridge: 'x', pitch: 6 / 12, oh: 1.1 }],
    doors: [{ vol: 0, face: 'S', u: 22, w: 3.2 }, { vol: 0, face: 'S', u: 37, w: 12, h: 7.5, kind: 'garage' }],
  });
  flat('neighbour_far_west_driveway', MAT.asphalt, -128, -116, 40, LOT.z1, 0.15, ASPHALT_TILE, 1);
  simpleHouse('neighbour_far_west_garage', {
    siding: 0xe6d9a8, roof: 0x6f5848, vols: [{ x0: -108, x1: -89, z0: -14, z1: 9, h: 8.5, ridge: 'z', pitch: 6 / 12, oh: 0.8 }],
    doors: [{ vol: 0, face: 'S', u: 5, w: 9, h: 7.5, kind: 'garage' }], spacing: 12,
  });
  /* behind us: two colonials facing the street to the north (aerial: big west shadows => two storeys) */
  simpleHouse('neighbour_north_west', {
    siding: 0xc9ccc8, roof: 0x6a5446, door: 0x7a1f1f,
    vols: [{ x0: -80, x1: -38, z0: -120, z1: -88, h: 18, ridge: 'x', pitch: 8 / 12, oh: 1 }],
    doors: [{ vol: 0, face: 'N', u: 20, w: 3.2 }, { vol: 0, face: 'N', u: 31, w: 9, h: 7.5, kind: 'garage' }],
  });
  flat('neighbour_north_west_driveway', MAT.asphalt, -80, -68, NORTH.z1, -120, 0.17, ASPHALT_TILE, 2);
  simpleHouse('neighbour_north', {
    siding: 0xe4dcc0, roof: 0x6c5445, door: 0x1f2f4a,
    vols: [
      { x0: 36, x1: 72, z0: -112, z1: -83, h: 18, ridge: 'x', pitch: 8 / 12, oh: 1 },
      { x0: 72, x1: 100, z0: -86, z1: -64, h: 9.5, ridge: 'z', pitch: 6 / 12, oh: 1 },
    ],
    doors: [{ vol: 0, face: 'N', u: 16, w: 3.2 }, { vol: 1, face: 'N', u: 4, w: 16, h: 7.5, kind: 'garage' }],
  });
  flat('neighbour_north_driveway', MAT.asphalt, 80, 100, NORTH.z1, -86, 0.17, ASPHALT_TILE, 2);
  simpleHouse('neighbour_north_east', {
    siding: 0xf0efe9, roof: 0x8c9294, vols: [{ x0: 160, x1: 206, z0: -100, z1: -68, h: 9, ridge: 'x', pitch: 6 / 12, oh: 1 }],
    doors: [{ vol: 0, face: 'N', u: 18, w: 3.2 }],
  });
  /* across the street, set back in the woods off Vidoni Pl (aerial, grey roof) */
  simpleHouse('neighbour_south_vidoni', {
    siding: 0xd2d4d2, roof: 0x8e9496, vols: [{ x0: -54, x1: -18, z0: 160, z1: 212, h: 18, ridge: 'z', pitch: 7 / 12, oh: 1 }],
    doors: [{ vol: 0, face: 'W', u: 30, w: 3.2 }],
  });
  flat('neighbour_south_driveway', MAT.asphalt, -92, -54, 170, 181, 0.12, ASPHALT_TILE, 2);

  function pool(cx, cz, rx, rz, floor) {
    // rounded-rectangle water surface, coping ring
    const ring = [], N = 48;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const e = 3.2;   // squareness
      ring.push([cx + rx * Math.sign(c) * Math.abs(c) ** (2 / e), cz + rz * Math.sign(s) * Math.abs(s) ** (2 / e)]);
    }
    const yW = yAt(cx, cz) + 0.13 - 0.45, yC = yAt(cx, cz) + 0.2;
    for (let i = 0; i < N; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % N];
      poly('water', [[cx, yW, cz], [x0, yW, z0], [x1, yW, z1]], null, [1, 1, 1], [0, 1, 0]);
      // coping: 1' wide band, and the wall down to the water
      const o0 = [cx + (x0 - cx) * (1 + 1.1 / rx), cz + (z0 - cz) * (1 + 1.1 / rz)], o1 = [cx + (x1 - cx) * (1 + 1.1 / rx), cz + (z1 - cz) * (1 + 1.1 / rz)];
      poly('coping', [[x0, yC, z0], [o0[0], yC, o0[1]], [o1[0], yC, o1[1]], [x1, yC, z1]], null, [1, 1, 1], [0, 1, 0]);
      poly('coping', [[x0, yW - 0.1, z0], [x1, yW - 0.1, z1], [x1, yC, z1], [x0, yC, z0]], null, [0.75, 0.85, 0.9], [cx - x0, 0, cz - z0]);
    }
  }

  /* ---- telephone poles: the two at our front corners, and on along the street ---- */
  const poleXs = [];
  for (let k = -4; k <= 0; k++) poleXs.push(LOT.x0 + k * 100);
  for (let k = 0; k <= 4; k++) poleXs.push(LOT.x1 + k * 100);
  poleXs.sort((a, b) => a - b);
  const PZ = MAN.cl - MAN.hw - 0.26 - 0.25 - 1.0 - 0.5, POLE_H = 35;   // 1' behind the curb (Mike)
  const attach = [];      // per pole: { primary: [3 pts], neutral, secondary, cable, phone }
  const lampHeads = [];
  for (const x of poleXs) {
    const g0 = yAt(x, PZ), top = g0 + POLE_H;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.55, POLE_H + 6, 10, 1), MAT.pole);
    pole.name = 'utility_pole';
    pole.position.set(x, g0 + POLE_H / 2 - 3, PZ);
    pole.rotation.y = R() * Math.PI;
    pole.castShadow = true; pole.receiveShadow = true;
    group.add(pole);
    // crossarm across the street direction, three pin insulators, the neutral and the low lines
    box('crossarm', x - 0.22, x + 0.22, top - 1.9, top - 1.55, PZ - 4, PZ + 4, [1, 1, 1], 0, false);
    box('steel', x - 0.05, x + 0.05, top - 3.2, top - 1.6, PZ - 2.2, PZ - 2.1, [1, 1, 1]);
    box('steel', x - 0.05, x + 0.05, top - 3.2, top - 1.6, PZ + 2.1, PZ + 2.2, [1, 1, 1]);
    const prim = [PZ - 3.5, PZ, PZ + 3.5].map((z) => {
      box('porcelain', x - 0.13, x + 0.13, top - 1.55, top - 1.05, z - 0.13, z + 0.13, [1, 1, 1]);
      return [x, top - 1.0, z];
    });
    const z0 = PZ;
    box('steel', x - 0.3, x + 0.3, top - 6.4, top - 6.1, z0 - 0.75, z0 - 0.45, [1, 1, 1]);
    box('steel', x - 0.3, x + 0.3, top - 10.4, top - 10.1, z0 - 0.75, z0 - 0.45, [1, 1, 1]);
    box('steel', x - 0.3, x + 0.3, g0 + 19.2, g0 + 19.5, z0 - 0.75, z0 - 0.45, [1, 1, 1]);
    box('steel', x - 0.3, x + 0.3, g0 + 17.2, g0 + 17.5, z0 - 0.75, z0 - 0.45, [1, 1, 1]);
    attach.push({
      x, prim,
      neutral: [x, top - 6.3, z0 - 0.65], secondary: [x, top - 10.3, z0 - 0.65],
      cable: [x, g0 + 19.3, z0 - 0.65], phone: [x, g0 + 17.3, z0 - 0.65],
    });
    // step bolts and a pole tag
    for (let h = 8; h < POLE_H - 4; h += 1.5) box('steel', x - 0.04, x + 0.04, g0 + h, g0 + h + 0.06, PZ + (h % 3 < 1.5 ? 0.45 : -0.45) - 0.35, PZ + (h % 3 < 1.5 ? 0.45 : -0.45) + 0.35, [1, 1, 1]);
    // a pole-top transformer on the one at our south-east corner (guess)
    if (x === LOT.x1) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3.2, 16), MAT.steel);
      tr.name = 'pole_transformer';
      tr.position.set(x - 1.25, top - 8.2, PZ);
      tr.castShadow = true;
      group.add(tr);
      box('steel', x - 0.6, x - 0.35, top - 9, top - 7.4, PZ - 0.3, PZ + 0.3, [1, 1, 1]);
    }
    // a cobra-head street light on the one at our south-west corner, arm out over the road (guess)
    if (x === LOT.x0) {
      const y = g0 + 25;
      box('steel', x - 0.12, x + 0.12, y - 0.12, y + 0.12, PZ, PZ + 6, [1, 1, 1]);
      box('steel', x - 0.06, x + 0.06, y - 1.2, y, PZ + 0.3, PZ + 0.45, [1, 1, 1]);
      box('steel', x - 0.5, x + 0.5, y - 0.15, y + 0.35, PZ + 6, PZ + 8.2, [1, 1, 1]);
      lampHeads.push([x, y - 0.18, PZ + 7.3]);
    }
  }
  // wires: catenaries between neighbouring poles, plus a service drop to the house (guess: to the
  // garage's front corner from the south-west pole)
  {
    const al = [], dark = [];
    const span = (a, b, sag, out) => {
      const N = 14;
      for (let i = 0; i < N; i++) {
        const t0 = i / N, t1 = (i + 1) / N;
        const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
        out.push(P(t0), P(t1));
      }
    };
    for (let i = 0; i < attach.length - 1; i++) {
      const A = attach[i], B = attach[i + 1];
      for (let k = 0; k < 3; k++) span(A.prim[k], B.prim[k], 1.6, al);
      span(A.neutral, B.neutral, 2.0, al);
      span(A.secondary, B.secondary, 2.4, dark);
      span(A.cable, B.cable, 2.2, dark);
      span(A.phone, B.phone, 2.3, dark);
    }
    tubeSegs('wires_primary', al, 0.03, MAT.alwire);
    tubeSegs('wires_low', dark, 0.04, MAT.wire);
  }
  // street light: emissive head + a downward spot that comes on at dusk
  let streetLight = null;
  for (const [x, y, z] of lampHeads) {
    box('lamp', x - 0.42, x + 0.42, y - 0.12, y, z - 0.8, z + 0.8, [1, 1, 1]);
    streetLight = new THREE.SpotLight(0xffe7c4, 0, 45, 1.0, 0.6, 2);
    streetLight.name = 'street_light';
    streetLight.position.set(x, y - 0.3, z);
    streetLight.target.position.set(x, y - 20, z + 3);
    streetLight.castShadow = false;
    group.add(streetLight, streetLight.target);
  }

  /* ---- our mailbox: black, on a black post, east of the driveway at the curb (drone photo) ---- */
  {
    const x = 21.7, z = MAN.z0 - 1.6, g0 = yAt(x, z);
    const road = g0 - ROAD_DROP;
    box('black', x - 0.17, x + 0.17, g0 - 1.5, road + 3.65, z - 0.17, z + 0.17, [1, 1, 1]);
    box('black', x - 0.12, x + 0.12, road + 3.5, road + 3.65, z - 0.6, z + 0.9, [1, 1, 1]);
    // arched-top box, door to the street
    const sh = new THREE.Shape();
    const w = 0.27, hb = 0.45;
    sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(w, hb); sh.absarc(0, hb, w, 0, Math.PI, false); sh.lineTo(-w, 0);
    const mb = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 10 }), MAT.black);
    mb.name = 'mailbox';
    mb.position.set(x, road + 3.66, z - 0.55);
    mb.castShadow = true;
    group.add(mb);
    box('flag', x + 0.28, x + 0.31, road + 3.95, road + 4.5, z + 0.55, z + 0.67, [1, 1, 1]);
    box('flag', x + 0.28, x + 0.31, road + 4.3, road + 4.5, z + 0.35, z + 0.67, [1, 1, 1]);
  }

  /* ---- flush buckets into meshes ---- */
  const coping = new THREE.MeshStandardMaterial({ name: 'poolcoping', color: 0xd9d2c3, roughness: 0.8, vertexColors: true });
  finish('concrete', MAT.concrete, 'neighbour_foundations');
  finish('siding', MAT.siding, 'neighbour_walls');
  finish('roof', MAT.roof, 'neighbour_roofs');
  finish('trim', MAT.trim, 'neighbour_trim');
  finish('glass', MAT.glass, 'neighbour_windows', { cast: false });
  finish('glassLit', MAT.glassLit, 'neighbour_windows_lit', { cast: false });
  finish('door', MAT.door, 'neighbour_doors');
  finish('garage', MAT.garage, 'neighbour_garage_doors');
  finish('deck', MAT.deck, 'neighbour_deck');
  finish('water', MAT.water, 'neighbour_pool_water', { cast: false });
  finish('coping', coping, 'neighbour_pool_coping', { cast: false });
  finish('crossarm', MAT.pole, 'pole_crossarms');
  finish('steel', MAT.steel, 'pole_hardware');
  finish('porcelain', MAT.porcelain, 'pole_insulators');
  finish('black', MAT.black, 'mailbox_post');
  finish('flag', MAT.flag, 'mailbox_flag');
  finish('lamp', MAT.lamp, 'street_light_head', { cast: false });

  function tubeSegs(name, segs, r, mat) {
    // thin square tubes along line segments (cheap, reads as a wire at any distance)
    const p = [], n = [];
    const d = new THREE.Vector3(), s1 = new THREE.Vector3(), s2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < segs.length; i += 2) {
      const a = new THREE.Vector3(...segs[i]), b = new THREE.Vector3(...segs[i + 1]);
      d.subVectors(b, a).normalize();
      s1.crossVectors(d, up).normalize().multiplyScalar(r);
      s2.crossVectors(d, s1).normalize().multiplyScalar(r);
      const C = [s1.clone().add(s2), s1.clone().sub(s2), s1.clone().negate().sub(s2), s1.clone().negate().add(s2)];
      for (let k = 0; k < 4; k++) {
        const c0 = C[k], c1 = C[(k + 1) % 4];
        const q = [a.clone().add(c0), b.clone().add(c0), b.clone().add(c1), a.clone().add(c1)];
        const nn = c0.clone().add(c1).normalize();
        for (const j of [0, 2, 1, 0, 3, 2]) { p.push(q[j].x, q[j].y, q[j].z); n.push(nn.x, nn.y, nn.z); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = false;
    group.add(m);
  }

  /* ---- trees from the aerial ------------------------------------------ */
  // [x, z, height, crown radius, kind]
  const TREES = [
    [28, -130, 24, 11, 'maple'],                                     // the red-leaf tree behind the north house
    [-2, -130, 56, 18, 'broad'], [15, -112, 48, 15, 'broad'], [-22, -146, 58, 17, 'broad'],
    [-10, -78, 52, 15, 'broad'], [-50, -58, 50, 17, 'broad'], [42, -60, 60, 21, 'broad'],
    [98, -52, 62, 20, 'broad'], [116, -72, 55, 17, 'broad'], [142, -56, 58, 20, 'broad'], [162, -114, 55, 19, 'broad'],
    [126, -134, 52, 18, 'broad'], [-110, -132, 55, 20, 'broad'], [-120, -80, 52, 18, 'broad'], [-100, -46, 48, 15, 'broad'],
    [-18, -2, 46, 13, 'broad'],                                      // on the west line, over the neighbour's pool corner
    [-80, 58, 40, 16, 'broad'], [-97, 76, 34, 11, 'broad'],          // west neighbour's front yard
    [166, -26, 52, 18, 'broad'], [158, 50, 46, 15, 'broad'], [178, 76, 52, 11, 'conifer'],
    [-34, -150, 50, 10, 'conifer'], [62, -150, 48, 10, 'conifer'], [-150, -40, 50, 18, 'broad'], [-170, 60, 44, 16, 'broad'],
  ];
  const trees = [];
  TREES.forEach(([x, z, h, r, kind], i) => {
    const t = FOL.tree(`neighbour_tree_${i}`, x, z, h, r, 700 + i * 31, kind, { density: kind === 'maple' ? 0.8 : 0.55 });
    t.position.y = yAt(x, z);
    trees.push(t);
  });
  // the woods across the street (the aerial shows unbroken canopy south of Manhattan Pl)
  const woods = [];
  {
    const W = mulberry(919);
    const ok = (x, z) => {
      if (x > -72 && x < 2 && z > 145 && z < 228) return false;               // the house in the woods
      if (z > 84 && polyDist(VID.pts, x, z).d < VID.hw + 9) return false;      // Vidoni Pl
      if (x > -96 && x < -50 && z > 166 && z < 186) return false;              // its driveway
      return true;
    };
    for (let z = 108; z < 330; z += 31) for (let x = -250; x < 300; x += 31) {
      const px = x + (W() - 0.5) * 18, pz = z + (W() - 0.5) * 16;
      if (!ok(px, pz)) continue;
      const conifer = W() < 0.12;
      const h = conifer ? 44 + W() * 16 : 48 + W() * 22, r = conifer ? 9 + W() * 3 : 15 + W() * 7;
      const t = FOL.tree(`woods_tree_${woods.length}`, px, pz, h, r, 3000 + woods.length * 13, conifer ? 'conifer' : 'broad', { density: 0.4 });
      t.position.y = yAt(px, pz);
      woods.push(t);
      // understory: a young tree in most gaps, so the woods read as woods and not a park
      if (W() < 0.6) {
        const ux = px + (W() < 0.5 ? -1 : 1) * (12 + W() * 5), uz = pz + (W() - 0.5) * 18;
        if (ok(ux, uz)) {
          const u = FOL.tree(`woods_young_${woods.length}`, ux, uz, 16 + W() * 12, 6 + W() * 4, 5000 + woods.length * 7, W() < 0.2 ? 'conifer' : 'broad', { density: 0.45 });
          u.position.y = yAt(ux, uz);
          woods.push(u);
        }
      }
    }
  }
  [...trees, ...woods].forEach((t) => group.add(t));

  /* ---- shadows of the houses outside the sun's shadow map ------------- */
  // Our shadow map only covers the lot, so each house also lays a flat shadow (its outline
  // projected along the sun) wherever the shadow map does not reach; inside it, the real one.
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: { uShade: { value: 1 }, uShadowM: { value: new THREE.Matrix4() } },
    vertexShader: `varying vec4 vS; uniform mat4 uShadowM;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vS = uShadowM * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec4 vS; uniform float uShade;
      void main(){ vec3 s = vS.xyz / vS.w; if (all(greaterThan(s, vec3(0.01))) && all(lessThan(s, vec3(0.99)))) discard;
        gl_FragColor = vec4(vec3(uShade), 1.0); }`,
    transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  shadowMat.blending = THREE.CustomBlending;
  shadowMat.blendSrc = THREE.DstColorFactor;
  shadowMat.blendDst = THREE.ZeroFactor;
  const shadowMeshes = houses.map((h) => {
    const MAXV = 64;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXV * 3 * 3), 3));
    g.setDrawRange(0, 0);
    const m = new THREE.Mesh(g, shadowMat);
    m.name = 'neighbour_shadow_' + h.name;
    m.frustumCulled = false;
    m.userData.noAO = true;
    m.renderOrder = 2;
    group.add(m);
    return m;
  });
  function updateShadows(sunDir, shade, shadowMatrix) {
    shadowMat.uniforms.uShade.value = shade;
    if (shadowMatrix) shadowMat.uniforms.uShadowM.value = shadowMatrix;
    const on = sunDir.y > 0.03 && shade < 0.98;
    houses.forEach((h, i) => {
      const mesh = shadowMeshes[i];
      mesh.visible = on;
      if (!on) return;
      const proj = h.pts.map(([x, y, z]) => { const t = (y - h.base) / sunDir.y; return [x - sunDir.x * t, z - sunDir.z * t]; });
      const hull = convexHull(proj);
      const pos = mesh.geometry.attributes.position;
      let v = 0;
      const put = ([x, z]) => { pos.setXYZ(v++, x, yAt(x, z) + 0.12, z); };
      for (let k = 1; k < hull.length - 1 && v < pos.count - 3; k++) { put(hull[0]); put(hull[k + 1]); put(hull[k]); }
      pos.needsUpdate = true;
      mesh.geometry.setDrawRange(0, v);
    });
  }

  function update({ sunDir, shade, lampsOn, shadowMatrix }) {
    updateShadows(sunDir, shade, shadowMatrix);
    MAT.glassLit.emissiveIntensity = 0.55 * lampsOn;
    MAT.lamp.emissiveIntensity = 6 * lampsOn;
    if (streetLight) streetLight.intensity = 300 * lampsOn;
  }

  return { group, update, trees: [...trees, ...woods] };
}

/* ---- the twin: our own exterior, cloned and simplified --------------- */
// Leaves out gutters, downspouts, shutters, lanterns, the AC, vents and the room views; glass
// becomes plain dark glass. Meshes are merged by material (texture repeats baked into the UVs).
function cloneSimplified(root, { siding, roof, glass }) {
  const SKIPMAT = /^(gutter|gutter_inside|shutter|roombehindglass|wallpaint|lampglass|darkmetal|metal)$/;
  const SKIPNAME = /^(downspout|ac_|vent_pipe|foundation_vent|basement_window|lantern|ext_ceiling|label)/;
  root.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map();
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || !m.visible) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (SKIPMAT.test(mat.name) || SKIPNAME.test(m.name)) return;
    let g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    if (g.index) g = g.toNonIndexed();
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const uv = g.attributes.uv ? g.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2);
    const tex = mat.map || mat.bumpMap;
    if (tex) for (let i = 0; i < n; i++) {
      // bake the texture transform (repeat/offset) into the coordinates
      const v = new THREE.Vector2(uv.getX(i), uv.getY(i));
      tex.updateMatrix();
      v.applyMatrix3(tex.matrix);
      uv.setXY(i, v.x, v.y);
    }
    const key = mat.name === 'glass' ? 'glass' : mat.name;
    if (!groups.has(key)) groups.set(key, { mat, parts: [] });
    groups.get(key).parts.push({ p: g.attributes.position.array, n: g.attributes.normal.array, uv: uv.array });
  });
  const out = new THREE.Group();
  for (const [key, { mat, parts }] of groups) {
    let total = 0;
    parts.forEach((q) => { total += q.p.length; });
    const P = new Float32Array(total), N = new Float32Array(total), U = new Float32Array((total / 3) * 2);
    let o = 0, ou = 0;
    for (const q of parts) { P.set(q.p, o); N.set(q.n, o); U.set(q.uv, ou); o += q.p.length; ou += q.uv.length; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    let m2;
    if (key === 'glass') m2 = glass;
    else {
      m2 = mat.clone();
      ['map', 'bumpMap', 'normalMap', 'roughnessMap'].forEach((k) => {
        if (!m2[k]) return;
        const t = m2[k].clone();
        t.repeat.set(1, 1); t.offset.set(0, 0); t.rotation = 0;
        t.needsUpdate = true;
        m2[k] = t;
      });
      if (key === 'siding') m2.color.setRGB(...siding);
      if (key === 'shingle' || key === 'ridgecap') m2.color.setRGB(...roof);
      m2.emissive && m2.emissive.setRGB(0, 0, 0);
    }
    const mesh = new THREE.Mesh(g, m2);
    mesh.name = 'twin_' + key;
    mesh.castShadow = key !== 'glass';
    mesh.receiveShadow = true;
    out.add(mesh);
  }
  return out;
}

/* ---- helpers --------------------------------------------------------- */
function walk(pts, step, s0 = 0, s1 = Infinity) {
  const out = [];
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
    // left normal (n = t rotated +90° seen from above, in X-east / Z-south axes)
    const nx = tz, nz = -tx;
    const first = Math.max(s0, acc), last = Math.min(s1, acc + L);
    if (last > first) {
      const k = Math.max(1, Math.ceil((last - first) / step));
      for (let j = out.length && first === acc ? 1 : 0; j <= k; j++) {
        const s = first + ((last - first) * j) / k, t = s - acc;
        out.push({ x: ax + tx * t, z: az + tz * t, nx, nz, s });
      }
    }
    acc += L;
  }
  return out;
}
function convexHull(P) {
  const pts = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  hi.pop(); lo.pop();
  return lo.concat(hi);
}
function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function canvasTexture(name, size, draw, srgb = true) {
  return namedTex(name, size, size, (c) => draw(c.getContext('2d'), size), srgb, (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  });
}
function graniteMaterial() {
  const R = mulberry(31);
  const map = canvasTexture('granite_block', 128, (ctx, s) => {
    ctx.fillStyle = '#a3a39e';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const v = R();
      ctx.fillStyle = v < 0.45 ? 'rgba(60,60,62,0.55)' : v < 0.8 ? 'rgba(230,228,222,0.5)' : 'rgba(150,120,110,0.4)';
      ctx.fillRect(R() * s, R() * s, 1 + R() * 2, 1 + R() * 2);
    }
  });
  return new THREE.MeshStandardMaterial({ name: 'granite_block', color: 0xffffff, map, roughness: 0.85 });
}
function poleMaterial() {
  const R = mulberry(57);
  const map = canvasTexture('pole_wood', 128, (ctx, s) => {
    ctx.fillStyle = '#6e5b48';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 220; i++) {
      const x = R() * s, w = 0.5 + R() * 1.5, a = 0.1 + R() * 0.25;
      ctx.fillStyle = R() < 0.5 ? `rgba(40,30,22,${a})` : `rgba(150,135,115,${a})`;
      ctx.fillRect(x, 0, w, s);
    }
  });
  map.repeat.set(2, 6);
  return new THREE.MeshStandardMaterial({ name: 'pole_wood', color: 0xffffff, map, roughness: 0.92 });
}
