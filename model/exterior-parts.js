// Exterior building helpers: gutters and downspouts, gable roofs, windows, the siding shell.
import * as THREE from 'three';
import { sashMat } from './textures.js';
import { M, block, box, rakeBoard, root, slab, slopeFrame } from './core.js';

function eaveTrim(parent, name, lx0, lx1, uWall, uo, yo, out, gutter) {
  const L = lx1 - lx0, cx = (lx0 + lx1) / 2;
  box(name + '_fascia', M.trim, L, 0.7, 0.12, cx, yo - 0.26, uo + out * 0.02, parent);   // runs past the soffit, no shared face
  box(name + '_soffit', M.soffit, L, 0.08, Math.abs(uo - uWall), cx, yo - 0.5, (uo + uWall) / 2, parent);
  if (gutter) kGutter(parent, name + '_gutter', lx0, lx1, uo + out * 0.085, yo - 0.05, out);
}

/* ---- gutters + downspouts --------------------------------------------------------------------
 * 5" K-style seamless aluminum gutter: flat back on the fascia, flat bottom, ogee (crown-moulding)
 * front with a rolled top bead, formed from 0.027" sheet. Extruded along the eave from a real
 * profile, closed with stamped end caps, with hidden hangers across the top every 2'. */
// cross-section (d = out from the fascia, y = down from the top), outer skin, back -> front bead
const K_PROFILE = [
  [0, 0], [0, -0.33], [0.012, -0.345], [0.03, -0.35], [0.29, -0.35], [0.31, -0.345], [0.322, -0.33],
  [0.33, -0.26], [0.338, -0.235], [0.352, -0.222], [0.372, -0.212], [0.39, -0.2], [0.402, -0.18],
  [0.41, -0.15], [0.414, -0.11], [0.416, -0.07], [0.42, -0.045], [0.428, -0.025], [0.428, -0.008],
  [0.42, 0.0], [0.405, 0.0], [0.398, -0.01],
];
// closed outline of a sheet of thickness t along an open polyline (offset to its left side)
function sheetShape(pts, t, sx) {
  const off = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    return [p[0] - dy * t, p[1] + dx * t];
  });
  const loop = [...pts, ...off.reverse()];
  const sh = new THREE.Shape();
  loop.forEach(([d, y], i) => (i ? sh.lineTo(d * sx, y) : sh.moveTo(d * sx, y)));
  sh.closePath();
  return sh;
}
const gutterGeoCache = new Map();
function kGutter(parent, name, lx0, lx1, uBack, yTop, out) {
  const L = lx1 - lx0;
  const key = `${L.toFixed(3)}_${out}`;
  let geo = gutterGeoCache.get(key);
  if (!geo) {
    geo = new THREE.ExtrudeGeometry(sheetShape(K_PROFILE, 0.012, 1), { depth: L, bevelEnabled: false, curveSegments: 1 });
    gutterGeoCache.set(key, geo);
  }
  // local: shape x = d (outward), y = up; extrusion (z) -> -X after the turn, so start at lx1
  const g = new THREE.Group();
  g.name = name;
  g.position.set(0, yTop, uBack);
  if (out < 0) g.scale.z = -1;
  parent.add(g);
  const m = new THREE.Mesh(geo, M.gutter);
  m.name = name + '_trough';
  m.rotation.y = -Math.PI / 2;     // shape x -> +Z (outward after the group's flip), extrusion -> -X
  m.position.x = lx1;
  g.add(m);
  // end caps: the profile filled, inset a hair
  const cap = new THREE.Shape();
  [...K_PROFILE.slice(0, 19), [0.21, -0.004]].forEach(([d, y], i) => (i ? cap.lineTo(d, y) : cap.moveTo(d, y)));
  cap.closePath();
  const capGeo = new THREE.ShapeGeometry(cap);
  [lx0 + 0.006, lx1 - 0.006].forEach((x, i) => {
    const c = new THREE.Mesh(capGeo, M.gutter);
    c.name = `${name}_endcap_${i}`;
    c.rotation.y = -Math.PI / 2;
    c.position.x = x;
    g.add(c);
  });
  // a darker floor inside (shade + grime) reads as an open trough from above
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.03, 0.27), M.gutterIn);
  floor.name = name + '_inside';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((lx0 + lx1) / 2, -0.335, 0.16);
  g.add(floor);
  // hidden hangers: a strap from the back flange to the front bead every 2'
  const n = Math.max(2, Math.round(L / 2));
  for (let i = 0; i < n; i++) {
    const x = lx0 + (L * (i + 0.5)) / n;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.41), M.gutter);
    h.name = `${name}_hanger_${i}`;
    h.position.set(x, -0.018, 0.205);
    g.add(h);
  }
  return g;
}

// 2x3 corrugated rectangular downspout: rounded-rectangle section extruded along a path of
// straight runs, crimped collars at the joints, wall straps, and a splash block at the foot.
const DS_W = 0.25, DS_D = 0.17;
const dsShape = (() => {
  const w = DS_W / 2, d = DS_D / 2, r = 0.03;
  const sh = new THREE.Shape();
  sh.moveTo(-w + r, -d);
  sh.lineTo(w - r, -d); sh.quadraticCurveTo(w, -d, w, -d + r);
  sh.lineTo(w, d - r); sh.quadraticCurveTo(w, d, w - r, d);
  sh.lineTo(-w + r, d); sh.quadraticCurveTo(-w, d, -w, d - r);
  sh.lineTo(-w, -d + r); sh.quadraticCurveTo(-w, -d, -w + r, -d);
  return sh;
})();
const _zAxis = new THREE.Vector3(0, 0, 1);
function pipeRun(parent, name, a, b, scale = 1) {
  const dir = b.clone().sub(a);
  const L = dir.length();
  const geo = new THREE.ExtrudeGeometry(dsShape, { depth: L, bevelEnabled: false, curveSegments: 3 });
  const m = new THREE.Mesh(geo, M.gutter);
  m.name = name;
  m.scale.set(scale, scale, 1);
  m.quaternion.setFromUnitVectors(_zAxis, dir.normalize());
  m.position.copy(a);
  parent.add(m);
  return m;
}
function downspout(name, x, zWall, zGut, y0, y1, yGut) {
  const out = Math.sign(zGut - zWall);
  const g = new THREE.Group();
  g.name = name;
  root.add(g);
  const V = (y, z) => new THREE.Vector3(x, y, z);
  const zW = zWall;                                    // pipe centre (stands just off the wall)
  const run = Math.abs(zGut - zW);
  // outlet drop, then an offset (two 75° elbows) back to the wall, then straight down
  const pts = [V(yGut - 0.06, zGut), V(yGut - 0.75, zGut)];   // from inside the trough
  const slant = Math.max(0.35, run * 0.55);
  pts.push(V(yGut - 0.75 - slant, zW));
  const foot = y0 + 0.75;
  pts.push(V(foot, zW));
  // bottom elbow + short kick-out away from the house
  pts.push(V(y0 + 0.28, zW + out * 0.5));
  pts.push(V(y0 + 0.2, zW + out * 1.05));
  for (let i = 0; i < pts.length - 1; i++) pipeRun(g, `${name}_run_${i}`, pts[i], pts[i + 1]);
  // crimped collars where the pieces join (slightly oversized, short)
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pts[i + 1].clone().sub(pts[i]).normalize();
    pipeRun(g, `${name}_collar_${i}`, pts[i].clone().addScaledVector(d, -0.02), pts[i].clone().addScaledVector(d, 0.1), 1.08);
  }
  // gutter outlet flange
  const fl = new THREE.Mesh(new THREE.BoxGeometry(DS_W + 0.08, 0.02, DS_D + 0.08), M.gutter);
  fl.name = name + '_outlet';
  fl.position.copy(V(yGut - 0.11, zGut));
  g.add(fl);
  // wall straps every ~6' on the vertical run
  const top = yGut - 0.75 - slant, n = Math.max(1, Math.round((top - foot) / 6));
  for (let i = 0; i < n; i++) {
    const y = foot + ((top - foot) * (i + 0.5)) / n;
    const s = new THREE.Mesh(new THREE.BoxGeometry(DS_W + 0.04, 0.07, DS_D + 0.04), M.gutter);
    s.name = `${name}_strap_${i}`;
    s.position.set(x, y, zW);
    g.add(s);
  }
  // concrete splash block under the kick-out (not where it empties onto a lower roof, and Mike
  // had the rear NW one removed)
  if (!/upper|rear_nw/.test(name)) {
    const sb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 2.0), M.concrete);
    sb.name = name + '_splash_block';
    sb.position.set(x, y0 - 0.1, zW + out * 1.35);
    sb.rotation.x = out * 0.04;
    g.add(sb);
  }
  return g;
}
/*
 * Shingle-over ridge vent: a low, smooth inverted-V cap that follows both roof pitches, standing
 * about 1.5" proud at the crown and feathering down to the shingles 6" each side. Built in the
 * roof's local frame (x along the ridge, u across it), extruded from its true section.
 */
function ridgeVent(parent, name, x0, x1, ur, yr, pL, pH) {
  const W = 0.55, lift = 0.13, edge = 0.025;   // half-width, crown height, edge thickness (feet)
  const top = [], N = 14;
  for (let i = 0; i <= N; i++) {
    const t = -1 + (2 * i) / N;                // -1 (L edge) .. 1 (H edge)
    const du = t * W, p = t < 0 ? pL : pH;
    const roof = yr - p * Math.abs(du);
    // height above the roof: a soft dome over the crown easing to a thin feathered edge
    const k = 1 - Math.abs(t);
    const h = edge + (lift - edge) * Math.pow(k, 1.6) * (1.6 - 0.6 * k);
    top.push([ur + du, roof + h + 0.005]);
  }
  const bot = [[ur + W, yr - pH * W + 0.006], [ur, yr + 0.012], [ur - W, yr - pL * W + 0.006]];
  const sh = new THREE.Shape();
  [...top, ...bot].forEach(([u, y], i) => (i ? sh.lineTo(u, y) : sh.moveTo(u, y)));
  sh.closePath();
  const L = x1 - x0;
  const geo = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 1 });
  // UVs: u across the cap (one texture width over its 1.1' span), v = feet along the ridge
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - ur + W) / (2 * W), pos.getZ(i));
  // smooth shading across the section: average the side-wall normals of vertices that share a
  // profile point (the extrusion gives flat facets)
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal, acc = new Map();
  const key = (i) => `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)}`;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(nrm.getZ(i)) > 0.5) continue;
    const k = key(i), v = acc.get(k) || [0, 0];
    v[0] += nrm.getX(i); v[1] += nrm.getY(i);
    acc.set(k, v);
  }
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(nrm.getZ(i)) > 0.5) continue;
    const [nx, ny] = acc.get(key(i));
    const l = Math.hypot(nx, ny) || 1;
    nrm.setXYZ(i, nx / l, ny / l, 0);
  }
  const m = new THREE.Mesh(geo, M.ridge);
  m.name = name;
  m.userData.fixed = true;
  m.rotation.y = -Math.PI / 2;                 // shape x (u) -> local z, extrusion -> -x
  m.position.x = x1;
  parent.add(m);
  return m;
}

/*
 * Gable roof between two wall lines uL < uH (wall tops yL, yH, pitches pL, pH),
 * ridge where the planes meet. axis 'x' = ridge runs east-west (u = Z),
 * axis 'z' = ridge runs north-south (u = X). Ranges are world coordinates along the ridge.
 */
function gableRoof(name, o) {
  const g = new THREE.Group();
  g.name = name;
  (o.parent || root).add(g);
  const heel = o.heel ?? 0.35, oh = o.oh ?? 1.0;
  const pL = o.pitchL, pH = o.pitchH ?? o.pitchL;
  const yl = o.yL + heel, yh = o.yH + heel;
  const ur = (yh - yl + pH * o.uH + pL * o.uL) / (pL + pH);
  const yr = yl + pL * (ur - o.uL);
  const uoL = o.uL - oh, yoL = yl - pL * oh;
  const ohH = o.ohH ?? oh;
  const uoH = o.uH + ohH, yoH = yh - pH * ohH;
  const flip = o.axis === 'z';
  if (flip) g.rotation.y = Math.PI / 2;   // local x -> world -Z, local z -> world X
  const loc = ([a, b]) => (flip ? [-b, -a] : [a, b]);
  const rl = loc(o.rangeL || o.range), rh = loc(o.rangeH || o.range);
  slab(g, name + '_slope_L', rl[0], rl[1], uoL, yoL, ur, yr);
  // the H slope runs 0.03' past the L slope at both ends: where the two slabs cross under the
  // ridge their end faces never share a plane
  const rk0 = o.rakes || { L: [true, true], H: [true, true] };
  // only at rake ends (elsewhere the slab may abut another roof in the same plane), or everywhere
  // when the roof says so (the front gables, whose back ends die into the main roof)
  const e0 = (o.hExt || (flip ? rk0.H[1] : rk0.H[0])) ? 0.03 : 0, e1 = (o.hExt || (flip ? rk0.H[0] : rk0.H[1])) ? 0.03 : 0;
  // o.hStop: [a, b] where the H slope stops at its wall line instead of running out to the eave
  // (the front bay pushes past the main roof's eave there, so an overhang would hang into the rooms)
  if (o.hStop && !flip) {
    const [s0, s1] = o.hStop;
    if (s0 > rh[0] - e0) slab(g, name + '_slope_H', rh[0] - e0, s0, uoH, yoH, ur, yr);
    slab(g, name + '_slope_H_bay', s0, s1, o.uH, yh, ur, yr);
    if (rh[1] + e1 > s1) slab(g, name + '_slope_H_e', s1, rh[1] + e1, uoH, yoH, ur, yr);
  } else slab(g, name + '_slope_H', rh[0] - e0, rh[1] + e1, uoH, yoH, ur, yr);
  const c0 = Math.max(rl[0], rh[0]), c1 = Math.min(rl[1], rh[1]);
  ridgeVent(g, name + '_ridgevent', c0 + 0.03, c1 - 0.03, ur, yr, pL, pH);
  const el = loc(o.eaveL || o.rangeL || o.range), eh = loc(o.eaveH || o.rangeH || o.range);
  if (!o.noEaveL) eaveTrim(g, name + '_eave_L', el[0], el[1], o.uL, uoL, yoL, -1, o.gutterL);
  if (ohH > 0) eaveTrim(g, name + '_eave_H', eh[0], eh[1], o.uH, uoH, yoH, 1, o.gutterH);   // no overhang: no fascia
  const rk = o.rakes || { L: [true, true], H: [true, true] };
  // rakes: a fascia board at the gable end and, behind it, a boxed soffit under the overhang back
  // to the gable wall (the underside of the roof deck showed there before, dark, with the boards
  // standing alone like loose vertical slabs). o.rakeFrom['L_b'] = u starts that rake part-way up
  // (where a lower gable carries on in the same plane); o.rakeOH = overhang past the gable wall.
  const rOH = o.rakeOH ?? 0.7;
  [['L', rl, uoL, yoL, o.uL, yl, pL], ['H', rh, uoH, yoH, o.uH, yh, pH]].forEach(([s, r, uo0, yo0, uW, yW, p]) => {
    const [atStart, atEnd] = rk[s];
    const side = s === 'H' ? 1 : 0;
    [['a', atStart, flip ? r[1] : r[0], flip ? 1 : -1], ['b', atEnd, flip ? r[0] : r[1], flip ? -1 : 1]].forEach(([e, on, lx, out]) => {
      if (!on) return;
      const from = o.rakeFrom && o.rakeFrom[`${s}_${e}`];
      const uo = from != null ? from : uo0;
      const yo = from != null ? yW + p * Math.abs(from - uW) : yo0;
      rakeBoard(g, `${name}_rake_${s}_${e}`, lx, out, uo, yo, ur, yr, side);
      // the soffit: wall plane -> just inside the board, 0.6' under the shingles, eave -> ridge
      // (the H side's soffit sits 0.006' further in, so the two never share an end face at the ridge)
      const k = side * 0.006, a = lx - out * (rOH + 0.02 - k), b = lx - out * (0.03 + k);   // starts just inside the wall skin
      const sf = slopeFrame(uo, yo, ur, yr), drop = 0.6;
      const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(b - a), 0.04, sf.S), M.soffit);
      m.name = `${name}_rake_${s}_${e}_soffit`;
      m.rotation.x = sf.theta;
      m.position.set((a + b) / 2, (yo + yr) / 2 - sf.ny * drop, (uo + ur) / 2 - sf.nz * drop);
      g.add(m);
    });
  });
  return { ur, yr };
}

/* openings: a group whose local +z faces out of the wall, local origin on the wall plane */
function opening(name, o) {
  const g = new THREE.Group();
  g.name = name;
  g.rotation.y = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 }[o.face];
  if (o.face === 'S' || o.face === 'N') g.position.set(o.at, o.y, o.plane);
  else g.position.set(o.plane, o.y, o.at);
  root.add(g);
  return g;
}
function plane(name, mat, w, h, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.name = name;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
// glazed opening, back to front: dim room, glass (transmission), alpha-cut sash. Each layer sits
// at its own depth in front of the wall face, so none of them share a plane.
// Above grade the wall behind is open and the modeled rooms show through the glass; the basement
// windows (in wells, in the solid foundation) keep a painted room behind them.
function glazing(g, name, w, h, x, y, z0, frameMat, backing = false) {
  if (backing) plane(name + '_room', M.roomBack, w, h, x, y, z0 + 0.03, g);
  plane(name + '_glass', M.glass, w, h, x, y, z0 + 0.075, g).userData.noAO = true;
  plane(name + '_sash', frameMat, w, h, x, y, z0 + 0.095, g);
}
// wall openings in the siding shell (filled in by buildShell)
const OPENINGS = [];
function casing(g, name, w, h, C = 0.36, sill = true) {
  box(name + '_head', M.trim, w + 2 * C, C + 0.06, 0.15, 0, h / 2 + C / 2 + 0.03, 0.08, g);
  box(name + '_cap', M.trim, w + 2 * C + 0.25, 0.1, 0.24, 0, h / 2 + C + 0.11, 0.1, g);
  box(name + '_jamb_l', M.trim, C, h, 0.13, -(w + C) / 2, 0, 0.07, g);
  box(name + '_jamb_r', M.trim, C, h, 0.13, (w + C) / 2, 0, 0.07, g);
  if (sill) box(name + '_sill', M.trim, w + 2 * C + 0.25, 0.16, 0.42, 0, -h / 2 - 0.08, 0.14, g);
}
// double-hung window (units = mulled sashes side by side), optional louvered shutters
function win(name, o) {
  const units = o.units || 1, uw = o.w / units;
  const g = opening(name, o);
  OPENINGS.push({ face: o.face, plane: o.plane, at: o.at, y: o.y, w: o.w, h: o.h });
  const cols = o.cols || (uw > 2.55 ? 3 : 2), rows = o.rows || 2;
  glazing(g, name, o.w, o.h, 0, 0, 0, sashMat(cols, rows, o.dh !== false, units));
  casing(g, name, o.w, o.h);
  if (o.shutters) {
    const sw = o.sw || (units > 1 ? 1.35 : Math.max(1.0, o.w * 0.46));
    const sx = o.w / 2 + 0.42 + sw / 2;
    box(name + '_shutter_l', M.shutter, sw, o.h + 0.55, 0.1, -sx, 0, 0.07, g);
    box(name + '_shutter_r', M.shutter, sw, o.h + 0.55, 0.1, sx, 0, 0.07, g);
  }
  return g;
}
function lantern(name, x, y, z) {
  box(name + '_back', M.dark, 0.35, 0.7, 0.08, x, y, z + 0.04);
  box(name + '_glass', M.lampGlass, 0.42, 0.62, 0.42, x, y - 0.05, z + 0.32);
  box(name + '_top', M.dark, 0.56, 0.12, 0.56, x, y + 0.32, z + 0.32);
}
// outside corner board; sx, sz = which way the corner faces
// Corner board: two boards forming an L round the outside corner, 0.55' wide on each face and
// 0.075' proud of the siding. They reach only 0.05' into the wall (a solid post here poked 0.475'
// into the upstairs rooms and showed as a white strip in the room corners).
function corner(name, x, z, sx, sz, y0, y1) {
  const ym = (y0 + y1) / 2, h = y1 - y0;
  const [xa, xb] = [x - sx * 0.05, x + sx * 0.075].sort((u, v) => u - v);
  const [za, zb] = [z - sz * 0.475, z + sz * 0.07].sort((u, v) => u - v);
  box(name, M.trim, xb - xa, h, zb - za, (xa + xb) / 2, ym, (za + zb) / 2);
  // each leg stops 0.005' short of the other's outer face, so no two faces share a plane
  const [xc, xd] = [x - sx * 0.475, x + sx * 0.07].sort((u, v) => u - v);
  const [zc, zd] = [z - sz * 0.05, z + sz * 0.075].sort((u, v) => u - v);
  box(name + '_b', M.trim, xd - xc, h, zd - zc, (xc + xd) / 2, ym, (zc + zd) / 2);
}

/* ---- siding shell ------------------------------------------------- *
 * Each wall block is a hollow box: thin sided skins on its outside faces only (faces that touch
 * another block are left open), with real holes where the windows and glass doors are, so the
 * rooms modeled inside are what you see through the glass. Built once all openings are known. */
const SHELL = [];
function shellBlock(name, x0, x1, y0, y1, z0, z1) { SHELL.push({ name, x0, x1, y0, y1, z0, z1 }); }
// box whose UVs are world feet (siding laps line up across every skin piece and the gables)
function worldBox(name, mat, x0, x1, y0, y1, z0, z1, parent = root) {
  const m = block(name, mat, x0, x1, y0, y1, z0, z1, parent);
  const pos = m.geometry.attributes.position, nrm = m.geometry.attributes.normal, uv = m.geometry.attributes.uv;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, y = pos.getY(i) + cy, z = pos.getZ(i) + cz;
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
    if (ny > 0.5) uv.setXY(i, x, z);
    else if (nx > 0.5) uv.setXY(i, z, y);
    else uv.setXY(i, x, y);
  }
  m.userData.uv = 'world';
  return m;
}
function buildShell() {
  const T = 0.04;   // skin thickness, outward from the wall plane
  let k = 0;
  const minus = (ivs, a, b) => ivs.flatMap(([p, q]) => (b <= p || a >= q) ? [[p, q]] : [[p, Math.min(q, a)], [Math.max(p, b), q]].filter(([u, v]) => v - u > 0.02));
  for (const B of SHELL) {
    const faces = [
      { face: 'N', p: B.z0, dir: -1, s0: B.x0, s1: B.x1 },
      { face: 'S', p: B.z1, dir: 1, s0: B.x0, s1: B.x1 },
      { face: 'W', p: B.x0, dir: -1, s0: B.z0, s1: B.z1 },
      { face: 'E', p: B.x1, dir: 1, s0: B.z0, s1: B.z1 },
    ];
    for (const f of faces) {
      const ns = f.face === 'N' || f.face === 'S';
      const q = f.p + f.dir * 0.01;
      let ivs = [[f.s0, f.s1]];
      for (const A of SHELL) {
        if (A === B || A.y0 >= B.y1 - 0.01 || A.y1 <= B.y0 + 0.01) continue;
        if (ns && A.z0 < q && q < A.z1) ivs = minus(ivs, A.x0, A.x1);
        if (!ns && A.x0 < q && q < A.x1) ivs = minus(ivs, A.z0, A.z1);
      }
      // the skin starts 0.005' outside the wall plane, so its inner face never shares a plane with
      // interior wall paint at the bay jogs (no siding showing through inside the rooms). A polygon
      // offset did that job before, but from far off it pushed whole siding walls behind the rooms.
      const d0 = f.dir < 0 ? f.p - T : f.p + 0.005, d1 = f.dir < 0 ? f.p - 0.005 : f.p + T;
      const piece = (a, b, ya, yb) => {
        if (b - a < 0.02 || yb - ya < 0.02) return;
        const n = `${B.name}_${f.face}_${k++}`;
        if (ns) worldBox(n, M.siding, a, b, ya, yb, d0, d1);
        else worldBox(n, M.siding, d0, d1, ya, yb, a, b);
      };
      for (const [a, b] of ivs) {
        const holes = OPENINGS
          .filter((o) => o.face === f.face && Math.abs(o.plane - f.p) < 0.05 && o.at - o.w / 2 > a - 0.01 && o.at + o.w / 2 < b + 0.01)
          .map((o) => [o.at - o.w / 2, o.at + o.w / 2, Math.max(B.y0, o.y - o.h / 2), Math.min(B.y1, o.y + o.h / 2)])
          .filter(([, , lo, hi]) => hi > lo)
          .sort((u, v) => u[0] - v[0]);
        let cur = a;
        for (const [ha, hb, lo, hi] of holes) {
          piece(cur, ha, B.y0, B.y1);
          piece(ha, hb, B.y0, lo);
          piece(ha, hb, hi, B.y1);
          cur = hb;
        }
        piece(cur, b, B.y0, B.y1);
      }
    }
  }
}


export { OPENINGS, buildShell, casing, corner, downspout, eaveTrim, gableRoof, glazing, lantern, opening, plane, shellBlock, win };
