// Interior building helpers: walls, floors, cabinets, fixtures, stairs, railings, labels.
import * as THREE from 'three';
import { FF, M, block, box, tiled } from './core.js';

/* ======================================================================
 * INTERIOR — layout from the two floor plans, finishes from the listing
 * photos. Same plan grid (feet); outside openings line up with the shell.
 * ==================================================================== */
const F1 = FF, F1TOP = 10.2;   // first floor finish / wall tops
const F2 = 11.2, F2TOP = 19.0; // second floor finish / wall tops

// box spanning s (along the wall) x y x d (across it) for a wall running along X ('x') or Z ('z')
function wbox(parent, axis, n, mat, a, b, ya, yb, d0, d1) {
  return axis === 'x' ? block(n, mat, a, b, ya, yb, d0, d1, parent) : block(n, mat, d0, d1, ya, yb, a, b, parent);
}
function skin(parent, name, mat, tileW, axis, face, dir, s0, s1, y0, y1, t = 0.04) {
  const m = wbox(parent, axis, name, tiled(mat, (s1 - s0) / tileW, 1), s0, s1, y0, y1, dir > 0 ? face : face - t, dir > 0 ? face + t : face);
  m.userData.fixed = true;
  return m;
}
/*
 * Wall along X ('x', thickness band z c0..c1) or Z ('z', band x c0..c1), from s0 to s1.
 * holes = [a, b, bottom, head, kind]: kind true = double-hung window, 'slider' = glass door,
 * 'closet' = pair of two-panel doors, 'raw' = bare opening, anything else = cased doorway.
 * Baseboards on both faces at y0 unless opt.base lists [{ y, side }] (side -1 = c0 face, 1 = c1 face).
 */
function wall(parent, name, axis, c0, c1, s0, s1, y0, y1, holes = [], opt = {}) {
  let k = 0;
  const bx = (n, mat, a, b, ya, yb, d0, d1) => wbox(parent, axis, `${name}_${n}_${k++}`, mat, a, b, ya, yb, d0, d1);
  const bases = opt.base || [{ y: y0, side: 0 }];
  const seg = (a, b, ya, yb) => {
    if (b - a < 0.02 || yb - ya < 0.02) return;
    bx('wall', opt.mat || M.paint, a, b, ya, yb, c0, c1);
    if (Math.abs(ya - y0) > 0.01) return;
    bases.forEach(({ y, side }) => {
      if (side <= 0) bx('base', M.itrim, a, b, y, y + 0.55, c0 - 0.06, c0);
      if (side >= 0) bx('base', M.itrim, a, b, y, y + 0.55, c1, c1 + 0.06);
    });
  };
  let cur = s0;
  const m = (c0 + c1) / 2, e0 = c0 - 0.1, e1 = c1 + 0.1;   // casings stand proud of baseboards
  [...holes].sort((p, q) => p[0] - q[0]).forEach(([a, b, lo, hi, kind]) => {
    seg(cur, a, y0, y1);
    seg(a, b, y0, lo);
    seg(a, b, hi, y1);
    cur = b;
    if (kind === true || kind === 'slider') {
      bx('glass', M.pane, a, b, lo, hi, m - 0.03, m + 0.03);
      if (kind === true) {
        bx('meeting_rail', M.itrim, a, b, (lo + hi) / 2 - 0.07, (lo + hi) / 2 + 0.07, m - 0.08, m + 0.08);
        if (b - a > 4) bx('mullion', M.itrim, (a + b) / 2 - 0.12, (a + b) / 2 + 0.12, lo, hi, m - 0.08, m + 0.08);
      } else {
        bx('slider_stile', M.itrim, (a + b) / 2 - 0.1, (a + b) / 2 + 0.1, lo, hi, m - 0.1, m + 0.1);
      }
    }
    if (kind === 'closet') {
      const mid = (a + b) / 2;
      bx('leaf', M.leafL, a, mid, lo, hi, m - 0.08, m + 0.08);
      bx('leaf', M.leafR, mid, b, lo, hi, m - 0.08, m + 0.08);
    }
    if (kind === 'raw') return;
    // casing
    bx('casing', M.itrim, a - 0.35, a, kind === true ? lo : y0, hi, e0, e1);
    bx('casing', M.itrim, b, b + 0.35, kind === true ? lo : y0, hi, e0, e1);
    bx('casing', M.itrim, a - 0.35, b + 0.35, hi, hi + 0.4, e0, e1);
    if (kind === true) bx('stool', M.itrim, a - 0.45, b + 0.45, lo - 0.12, lo, c0 - 0.22, c1 + 0.22);
  });
  seg(cur, s1, y0, y1);
  wbox(parent, axis, name + '_cut', M.cap, s0, s1, y1, y1 + 0.04, c0, c1);
}
// wide cased opening between stub walls: header, square pilasters, head casing
function casedOpening(parent, name, axis, c0, c1, a, b, y0, head, top) {
  const e0 = c0 - 0.1, e1 = c1 + 0.1;
  wbox(parent, axis, name + '_header', M.paint, a, b, head, top, c0, c1);
  wbox(parent, axis, name + '_cut', M.cap, a, b, top, top + 0.04, c0, c1);
  wbox(parent, axis, name + '_pilaster_a', M.itrim, a, a + 0.55, y0, head, e0, e1);
  wbox(parent, axis, name + '_pilaster_b', M.itrim, b - 0.55, b, y0, head, e0, e1);
  wbox(parent, axis, name + '_capital_a', M.itrim, a - 0.05, a + 0.6, head - 0.35, head, e0 - 0.05, e1 + 0.05);
  wbox(parent, axis, name + '_capital_b', M.itrim, b - 0.6, b + 0.05, head - 0.35, head, e0 - 0.05, e1 + 0.05);
  wbox(parent, axis, name + '_head', M.itrim, a - 0.1, b + 0.1, head, head + 0.55, e0 - 0.03, e1 + 0.03);
}
function floors(parent, pre, rects, mat, y, structure) {
  rects.forEach(([x0, x1, z0, z1], i) => {
    if (structure) block(`${pre}_structure_${i + 1}`, M.structure, x0, x1, structure, y - 0.1, z0, z1, parent);
    block(`${pre}_${i + 1}`, mat, x0, x1, y - 0.1, y, z0, z1, parent);
  });
}
// white shaker base cabinets + quartz top (top may overhang)
function baseCab(parent, name, x0, x1, z0, z1, y0, top = [x0, x1, z0, z1], topMat = M.counter) {
  const L = Math.max(x1 - x0, z1 - z0);
  const c = block(name, tiled(M.cabFront, L / 3, 1), x0, x1, y0, y0 + 2.85, z0, z1, parent);
  c.userData.fixed = true;
  block(name + '_top', topMat, top[0], top[1], y0 + 2.85, y0 + 3.0, top[2], top[3], parent);
}
function upperCab(parent, name, x0, x1, z0, z1, ya, yb) {
  const L = Math.max(x1 - x0, z1 - z0);
  const c = block(name, tiled(M.upperFront, L / 2.6, 1), x0, x1, ya, yb, z0, z1, parent);
  c.userData.fixed = true;
  return c;
}
// toilet with its tank on a wall whose inner face is at x = xFace; bowl points +x (dir 1) or -x
function toilet(parent, name, xFace, z, dir, y0) {
  box(name + '_tank', M.porcelain, 0.65, 1.25, 1.6, xFace + dir * 0.35, y0 + 1.98, z, parent);
  box(name + '_bowl', M.porcelain, 1.9, 1.3, 1.25, xFace + dir * 1.3, y0 + 0.65, z, parent);
  box(name + '_seat', M.itrim, 1.6, 0.08, 1.15, xFace + dir * 1.4, y0 + 1.34, z, parent);
}
// vanity against a wall along Z (x0 at the wall), sinks spaced along it, mirror above
function vanity(parent, name, x0, x1, z0, z1, y0, o = {}) {
  const sinks = o.sinks || 1;
  block(name, o.cab || M.cabinet, x0, x1, y0, y0 + 2.7, z0, z1, parent);
  block(name + '_top', o.top || M.counter, x0, x1 + 0.08, y0 + 2.7, y0 + 2.85, z0, z1, parent);
  block(name + '_splash', o.top || M.counter, x0, x0 + 0.06, y0 + 2.85, y0 + 3.2, z0, z1, parent);
  for (let i = 0; i < sinks; i++) {
    const zc = z0 + ((z1 - z0) * (i + 0.5)) / sinks;
    box(`${name}_basin_${i + 1}`, M.porcelain, 1.1, 0.04, 1.4, (x0 + x1) / 2 + 0.1, y0 + 2.86, zc, parent);
    box(`${name}_faucet_${i + 1}`, M.chrome, 0.12, 0.7, 0.12, x0 + 0.3, y0 + 3.2, zc, parent);
  }
  if (o.mirror) block(name + '_mirror', M.mirror, x0, x0 + 0.05, y0 + 3.6, y0 + 7.0, z0 + 0.2, z1 - 0.2, parent);
}
// stair rising from zBottom to zTop: white risers and stringers, dark-stained treads
// thick: steps are slabs this deep (open underneath) instead of solid to the floor
function stair(parent, name, x0, x1, zBottom, zTop, y0, y1, n, thick = 0) {
  const run = (zBottom - zTop) / n, rise = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const top = y0 + (i + 1) * rise, za = zBottom - (i + 1) * run, zb = zBottom - i * run;
    block(`${name}_${i + 1}`, M.itrim, x0, x1, thick ? Math.max(y0, top - thick) : y0, top - 0.09, za, zb, parent);
    block(`${name}_${i + 1}_tread`, M.rail, x0 - 0.06, x1 + 0.06, top - 0.09, top, za, Math.min(zb + 0.12, zBottom + 0.12), parent);
  }
}
// sloped balustrade along a stair edge at x, over treads i0..i1, turned newel at the bottom
function stairRail(parent, name, x, zBottom, zTop, y0, y1, n, i0, i1) {
  const run = (zBottom - zTop) / n, rise = (y1 - y0) / n, H = 2.9;
  const zc = (i) => zBottom - (i + 0.5) * run, tt = (i) => y0 + (i + 1) * rise;
  const za = zc(i0), zb = zc(i1), ya = tt(i0) + H, yb = tt(i1) + H;
  const L = Math.hypot(zb - za, yb - ya);
  const hr = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, L), M.rail);
  hr.name = name + '_handrail';
  hr.rotation.x = Math.atan2(-(yb - ya), zb - za);
  hr.position.set(x, (ya + yb) / 2, (za + zb) / 2);
  parent.add(hr);
  const slope = (yb - ya) / (zb - za);
  for (let i = i0; i <= i1; i++) {
    [-0.25, 0.25].forEach((f, j) => {
      const z = zc(i) + f * run, top = ya + (z - za) * slope - 0.1, bot = tt(i);
      box(`${name}_baluster_${i}_${j}`, M.itrim, 0.11, top - bot, 0.11, x, (top + bot) / 2, z, parent);
    });
  }
  const nh = ya + 0.45 - y0;
  box(name + '_newel', M.rail, 0.42, nh, 0.42, x, y0 + nh / 2, za, parent);
  box(name + '_newel_cap', M.rail, 0.56, 0.18, 0.56, x, y0 + nh + 0.09, za, parent);
}
// level balustrade along X ('x', centred on z = line) or Z ('z', centred on x = line)
function railing(parent, name, axis, line, s0, s1, y0) {
  const H = 3.0;
  const bar = (n, mat, a, b, ya, yb, t) => wbox(parent, axis, n, mat, a, b, ya, yb, line - t / 2, line + t / 2);
  bar(name + '_handrail', M.rail, s0, s1, y0 + H - 0.2, y0 + H, 0.3);
  bar(name + '_shoe', M.itrim, s0, s1, y0, y0 + 0.2, 0.24);
  const n = Math.max(2, Math.round((s1 - s0) / 0.42));
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    const end = i === 0 || i === n;
    const t = end ? 0.42 : 0.11;
    bar(`${name}_${end ? 'newel' : 'baluster'}_${i}`, end ? M.rail : M.itrim, s - t / 2, s + t / 2,
      end ? y0 : y0 + 0.2, end ? y0 + H + 0.3 : y0 + H - 0.2, t);
  }
}
// room name card, from the plans
function label(parent, name, title, sub, x, y, z, s = 1) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 168;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(4, 4, 504, 160, 26); ctx.fill(); }
  else ctx.fillRect(4, 4, 504, 160);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  let size = 56;
  ctx.font = `600 ${size}px ${font}`;
  while (ctx.measureText(title).width > 470 && size > 30) { size -= 2; ctx.font = `600 ${size}px ${font}`; }
  ctx.fillStyle = '#1a1915';
  ctx.fillText(title, 256, sub ? 66 : 86);
  if (sub) {
    ctx.font = `400 40px ${font}`;
    ctx.fillStyle = '#55595c';
    ctx.fillText(sub, 256, 124);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ name: 'label_' + name, map, transparent: true, depthWrite: false }));
  sp.userData.noAO = true;               // the shading pass drew a dark band across the labels
  sp.name = 'label_' + name;
  sp.scale.set(7.6 * s, 2.5 * s, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
}


export { F1, F1TOP, F2, F2TOP, baseCab, casedOpening, floors, label, railing, skin, stair, stairRail, toilet, upperCab, vanity, wall };
