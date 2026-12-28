// Procedural canvas textures and texture-based materials (windows, glass, panels).
import * as THREE from 'three';
import { namedTex } from '../../texstore.js';

/* ---- procedural textures ------------------------------------------ */
// name: the texture's file name under textures/ (baked PNG + KTX2); the painting runs only when
// there is no baked file (or with ?texbake)
function canvasTex(size, draw, { srgb = true, h, name } = {}) {
  if (!name) throw new Error('canvasTex needs a name');
  return namedTex(name, size, h || size, (c) => draw(c.getContext('2d'), c.width, c.height), srgb, (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  });
}
function noise(ctx, w, h, amount) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}
const WHITE = '#f3f1ea';
function glassFill(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#a3b8bf');
  g.addColorStop(0.5, '#5f7882');
  g.addColorStop(1, '#3a4f58');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}
function gridBars(ctx, x, y, w, h, cols, rows, t = 6) {
  ctx.fillStyle = WHITE;
  for (let i = 1; i < cols; i++) ctx.fillRect(x + (w * i) / cols - t / 2, y, t, h);
  for (let j = 1; j < rows; j++) ctx.fillRect(x, y + (h * j) / rows - t / 2, w, t);
}
function raisedPanel(ctx, x, y, w, h, face, dark = 'rgba(0,0,0,0.28)', light = 'rgba(255,255,255,0.35)') {
  ctx.fillStyle = face;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = light;
  ctx.fillRect(x, y, w, 3);
  ctx.fillRect(x, y, 3, h);
  ctx.fillStyle = dark;
  ctx.fillRect(x, y + h - 3, w, 3);
  ctx.fillRect(x + w - 3, y, 3, h);
}

// beige vinyl lap siding, 8 courses per tile (6" exposure, as built)
const SIDING_TILE = 4;
const sidingMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#d7ccb0';
  ctx.fillRect(0, 0, w, h);
  const ch = h / 8;
  for (let i = 0; i < 8; i++) {
    const y = i * ch;
    const g = ctx.createLinearGradient(0, y, 0, y + ch);
    g.addColorStop(0, 'rgba(255,253,246,0.30)');
    g.addColorStop(0.62, 'rgba(215,204,176,0)');
    g.addColorStop(1, 'rgba(120,110,90,0.30)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, w, ch);
    ctx.fillStyle = 'rgba(96,88,72,0.45)';
    ctx.fillRect(0, y + ch - 2, w, 2);
  }
  noise(ctx, w, h, 10);
}, { name: 'siding_map' });
const sidingBump = canvasTex(512, (ctx, w, h) => {
  const ch = h / 8;
  for (let i = 0; i < 8; i++) {
    const g = ctx.createLinearGradient(0, i * ch, 0, i * ch + ch);
    g.addColorStop(0, '#c8c8c8');
    g.addColorStop(1, '#3a3a3a');
    ctx.fillStyle = g;
    ctx.fillRect(0, i * ch, w, ch);
  }
}, { name: 'siding_bump', srgb: false });

// weathered grey architectural shingle, staggered tabs, 8 courses per tile
const ROOF_TILE = 3.9;
const roofMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#7d8180';
  ctx.fillRect(0, 0, w, h);
  const rows = 8, cols = 4, rh = h / rows, cw = w / cols;
  const tones = ['#7b7f7e', '#848886', '#767a79', '#8a8d8b', '#7e8281', '#717574'];
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off, y = r * rh;
      ctx.fillStyle = tones[(r * 3 + c * 5 + 12) % tones.length];
      ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      ctx.fillStyle = 'rgba(46,50,50,0.32)';
      ctx.fillRect(x, y + rh - 3, cw, 3);
      ctx.fillStyle = 'rgba(46,50,50,0.18)';
      ctx.fillRect(x, y, 2, rh);
    }
  }
  noise(ctx, w, h, 18);
}, { name: 'roof_map' });
// ridge-vent cap shingles: one 12" piece per texture repeat along the ridge (v), each lapping the
// next with a shadow line at its leading edge; same granule colours as the field shingles
const ridgeMap = canvasTex(128, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#73777a'.replace('7a', '76'));
  g.addColorStop(0.75, '#7f8382');
  g.addColorStop(1, '#868988');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(40,44,44,0.45)';
  ctx.fillRect(0, h - 5, w, 5);                 // butt edge of the next cap
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, h - 9, w, 4);
  ctx.fillStyle = 'rgba(40,44,44,0.12)';
  ctx.fillRect(w / 2 - 1, 0, 2, h);             // the fold over the crown
  noise(ctx, w, h, 22);
}, { name: 'ridge_map' });
const ridgeBump = canvasTex(128, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#8a8a8a');
  g.addColorStop(1, '#b4b4b4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#3c3c3c';
  ctx.fillRect(0, h - 5, w, 5);
  noise(ctx, w, h, 30);
}, { name: 'ridge_bump', srgb: false });
const roofBump = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, w, h);
  const rows = 8, cols = 4, rh = h / rows, cw = w / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = '#303030';
      ctx.fillRect(c * cw + off, r * rh + rh - 4, cw, 4);
    }
  }
  noise(ctx, w, h, 60);
}, { name: 'roof_bump', srgb: false });

// broom-finished concrete
const CONCRETE_TILE = 3.3;
const concreteMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#b8b4ab';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 220; i++) {
    ctx.strokeStyle = `rgba(150,146,138,${0.10 + Math.random() * 0.15})`;
    ctx.lineWidth = 1;
    const y = Math.random() * h;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + (Math.random() - 0.5) * 3); ctx.stroke();
  }
  noise(ctx, w, h, 22);
}, { name: 'concrete_map' });

// painted trim — faint grain
const trimMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(206,201,190,${0.08 + Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * w, 0, 1 + Math.random() * 2, h);
  }
  noise(ctx, w, h, 8);
}, { name: 'trim_map' });

// louvered shutter, dark green-teal, two louver panels
const louverMap = canvasTex(128, (ctx, w, h) => {
  ctx.fillStyle = '#2c4b45';
  ctx.fillRect(0, 0, w, h);
  const panel = (y0, y1) => {
    ctx.fillStyle = '#213c37';
    ctx.fillRect(14, y0, w - 28, y1 - y0);
    for (let y = y0 + 4; y < y1 - 6; y += 12) {
      ctx.fillStyle = '#3a5f58';
      ctx.fillRect(14, y, w - 28, 5);
      ctx.fillStyle = '#18302b';
      ctx.fillRect(14, y + 5, w - 28, 2);
    }
  };
  panel(16, h * 0.48);
  panel(h * 0.52, h - 16);
}, { name: 'louver_map', h: 512 });

// 16' x 8' sectional garage door: 4 sections, top row of 8 lites, raised short panels below
const garageMap = canvasTex(1024, (ctx, w, h) => {
  ctx.fillStyle = '#efece4';
  ctx.fillRect(0, 0, w, h);
  const rh = h / 4, cw = w / 8;
  for (let r = 0; r < 4; r++) {
    const y = r * rh;
    for (let c = 0; c < 8; c++) {
      const x = c * cw;
      if (r === 0) {
        const gx = x + 18, gy = y + 36, gw = cw - 36, gh = rh - 70;
        ctx.fillStyle = '#dcd7cb';
        ctx.fillRect(gx - 6, gy - 6, gw + 12, gh + 12);
        glassFill(ctx, gx, gy, gw, gh);
      } else {
        raisedPanel(ctx, x + 12, y + 16, cw - 24, rh - 34, '#f6f4ee', 'rgba(110,102,88,0.45)', 'rgba(255,255,255,0.9)');
      }
    }
    ctx.fillStyle = 'rgba(120,112,96,0.55)';
    ctx.fillRect(0, y + rh - 3, w, 3);
  }
  noise(ctx, w, h, 6);
}, { name: 'garage_map', h: 512 });

// teal six-panel entry door
const doorMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#2f5c5e';
  ctx.fillRect(0, 0, w, h);
  const m = 30, gap = 26, pw = (w - 2 * m - gap) / 2;
  [[40, 120], [190, 200], [420, 120]].forEach(([y, ph]) => {
    raisedPanel(ctx, m, y, pw, ph, '#356668', 'rgba(0,0,0,0.30)', 'rgba(255,255,255,0.14)');
    raisedPanel(ctx, m + pw + gap, y, pw, ph, '#356668', 'rgba(0,0,0,0.30)', 'rgba(255,255,255,0.14)');
  });
  ctx.fillStyle = '#c4a456';
  ctx.beginPath(); ctx.arc(w - 34, 322, 9, 0, Math.PI * 2); ctx.fill();
}, { name: 'door_map', h: 576 });

// door sidelight: gridded glass over a panel
const sidelightMap = canvasTex(128, (ctx, w, h) => {
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, w, h);
  const x = 16, y = 16, lw = w - 32, lh = h * 0.68;
  ctx.clearRect(x, y, lw, lh);
  gridBars(ctx, x, y, lw, lh, 1, 5);
  raisedPanel(ctx, x, y + lh + 18, lw, h - (y + lh + 18) - 16, '#f7f5ef', 'rgba(110,102,88,0.35)');
}, { name: 'sidelight_map', h: 576 });

// rear double French door, 15 lites per leaf
const frenchMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, w, h);
  for (const x0 of [0, w / 2]) {
    const x = x0 + 26, y = 26, lw = w / 2 - 52, lh = h - 92;
    ctx.clearRect(x, y, lw, lh);
    gridBars(ctx, x, y, lw, lh, 3, 5);
  }
  ctx.fillStyle = '#e2dfd6';
  ctx.fillRect(w / 2 - 2, 0, 4, h);
  ctx.fillStyle = '#a9a496';
  ctx.fillRect(w / 2 - 20, h * 0.5, 6, 44);
}, { name: 'french_map', h: 600 });

// window sash: white frame, meeting rail and colonial grids; the glass areas are cut out (alpha)
const sashMats = new Map();
function sashMat(cols, rows, dh, units) {
  const key = `${cols}x${rows}${dh ? 'dh' : 'fx'}_u${units}`;
  if (sashMats.has(key)) return sashMats.get(key);
  const map = canvasTex(256, (ctx, w, h) => {
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, w, h);
    const f = 16;
    const lites = dh
      ? [[f, f, w - 2 * f, h / 2 - f - 8], [f, h / 2 + 8, w - 2 * f, h / 2 - f - 16]]
      : [[f, f, w - 2 * f, h - 2 * f]];
    for (const [x, y, lw, lh] of lites) {
      ctx.clearRect(x, y, lw, lh);
      gridBars(ctx, x, y, lw, lh, cols, rows);
    }
  }, { h: 512, name: `sash_${cols}x${rows}${dh ? 'dh' : 'fx'}` });   // one image per grid; units only sets the repeat
  map.repeat.set(units, 1);
  const mat = new THREE.MeshStandardMaterial({ name: 'sash_' + key, color: 0xffffff, map, alphaTest: 0.5, roughness: 0.45 });
  sashMats.set(key, mat);
  return mat;
}
// what you see through the glass: a dim room, darker toward the ceiling
const roomMap = canvasTex(256, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1d1b19');
  g.addColorStop(0.55, '#3a3632');
  g.addColorStop(1, '#4a443e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const r = ctx.createRadialGradient(w * 0.6, h * 0.55, 4, w * 0.6, h * 0.55, w * 0.6);
  r.addColorStop(0, 'rgba(255,240,215,0.16)');
  r.addColorStop(1, 'rgba(255,240,215,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 6);
}, { name: 'room_map' });

// interior finishes
const WOOD_TILE = 6, FLOORTILE_TILE = 4, CARPET_TILE = 4;
const woodMap = canvasTex(512, (ctx, w, h) => {
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const rows = 12, rh = h / rows;
  const tones = ['#5e3c25', '#6a4429', '#553521', '#704a2d', '#61402a', '#4f3220'];
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 220;
    while (x < w) {
      const len = 150 + rnd() * 200;
      ctx.fillStyle = tones[Math.floor(rnd() * tones.length)];
      ctx.fillRect(x, r * rh, len, rh);
      ctx.fillStyle = 'rgba(60,40,20,0.35)';
      ctx.fillRect(x, r * rh, 2, rh);
      x += len;
    }
    ctx.fillStyle = 'rgba(60,40,20,0.4)';
    ctx.fillRect(0, r * rh + rh - 2, w, 2);
  }
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(30,18,10,${0.06 + rnd() * 0.1})`;
    ctx.fillRect(rnd() * w, rnd() * h, 30 + rnd() * 80, 1);
  }
}, { name: 'wood_map' });
const floorTileMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#b9b5ac';
  ctx.fillRect(0, 0, w, h);
  const n = 4, sz = w / n, shades = ['#dcd9d2', '#d6d3cb', '#e0ddd6', '#d9d6ce'];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    ctx.fillStyle = shades[(i * 3 + j) % shades.length];
    ctx.fillRect(i * sz + 2, j * sz + 2, sz - 4, sz - 4);
  }
  noise(ctx, w, h, 8);
}, { name: 'floor_tile_map' });
const carpetMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#cbbea6';
  ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 26);
}, { name: 'carpet_map' });

// interior finish textures from the listing photos
function shaker(ctx, x, y, pw, ph, face = '#f7f6f1', inset = '#eeece6') {
  ctx.fillStyle = face;
  ctx.fillRect(x, y, pw, ph);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillRect(x, y, pw, 3); ctx.fillRect(x, y, 3, ph);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x, y + ph - 3, pw, 3); ctx.fillRect(x + pw - 3, y, 3, ph);
  const m = Math.min(30, ph * 0.22, pw * 0.22);
  ctx.fillStyle = inset;
  ctx.fillRect(x + m, y + m, pw - 2 * m, ph - 2 * m);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x + m, y + m, pw - 2 * m, 3); ctx.fillRect(x + m, y + m, 3, ph - 2 * m);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(x + m, y + ph - m - 3, pw - 2 * m, 3); ctx.fillRect(x + pw - m - 3, y + m, 3, ph - 2 * m);
}
function knob(ctx, x, y, r = 6, c = '#5a5a58') {
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
// base cabinet, 3' wide: drawer over a pair of shaker doors, dark toe kick
const cabFrontMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#e9e7e1';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2e2c29';
  ctx.fillRect(0, h - 28, w, 28);
  shaker(ctx, 8, 8, w - 16, 92);
  shaker(ctx, 8, 108, w / 2 - 12, h - 28 - 116);
  shaker(ctx, w / 2 + 4, 108, w / 2 - 12, h - 28 - 116);
  ctx.fillStyle = '#6b6b68';
  ctx.fillRect(w / 2 - 40, 50, 80, 7);
  knob(ctx, w / 2 - 26, 140); knob(ctx, w / 2 + 26, 140);
}, { name: 'cab_front_map', h: 486 });
// wall cabinet, 2'7" wide: a pair of tall shaker doors
const upperFrontMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#e9e7e1';
  ctx.fillRect(0, 0, w, h);
  shaker(ctx, 8, 8, w / 2 - 12, h - 16);
  shaker(ctx, w / 2 + 4, 8, w / 2 - 12, h - 16);
  knob(ctx, w / 2 - 26, h - 60); knob(ctx, w / 2 + 26, h - 60);
}, { name: 'upper_front_map', h: 600 });
// two-panel interior door leaf, knob on the right
const leafMap = canvasTex(128, (ctx, w, h) => {
  ctx.fillStyle = '#f6f5f1';
  ctx.fillRect(0, 0, w, h);
  shaker(ctx, 16, 22, w - 32, 236, '#f6f5f1', '#efede7');
  shaker(ctx, 16, 282, w - 32, 146, '#f6f5f1', '#efede7');
  knob(ctx, w - 14, 262, 7, '#2b2b2b');
}, { name: 'leaf_map', h: 448 });
// picture-frame wainscot with chair rail (3'2" wide)
const wainscotMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#f6f5f1';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fbfaf7';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 26, w, 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 5;
  ctx.strokeRect(38, 64, w - 76, h - 104);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3;
  ctx.strokeRect(45, 71, w - 90, h - 118);
}, { name: 'wainscot_map', h: 352 });
// v-groove beadboard, four boards per foot, with a cap rail
const beadboardMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#f4f3ef';
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(x, 0, 3, h);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x + 3, 0, 2, h);
  }
  ctx.fillStyle = '#fbfaf7';
  ctx.fillRect(0, 0, w, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 22, w, 4);
}, { name: 'beadboard_map', h: 512 });
// large-format streaked grey shower tile
const showerTileMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#c9c7c2';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '120,116,110' : '235,233,228'},${0.15 + Math.random() * 0.25})`;
    ctx.fillRect(0, Math.random() * h, w, 1 + Math.random() * 2);
  }
  ctx.fillStyle = 'rgba(90,88,84,0.5)';
  for (let y = 0; y < h; y += h / 4) ctx.fillRect(0, y, w, 2);
  ctx.fillRect(0, 0, 2, h);
}, { name: 'shower_tile_map', h: 512 });
// white subway backsplash with a glass-mosaic accent band (3' x 1'6")
const backsplashMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#d9d7d2';
  ctx.fillRect(0, 0, w, h);
  const rows = 6, rh = h / rows, bw = w / 6;
  for (let r = 0; r < rows; r++) {
    if (r === 2) {
      const cols = ['#9aa59a', '#b8b2a2', '#8f9a95', '#c8c2b2', '#a7a89c', '#7f8a86'];
      for (let x = 0; x < w; x += 14) for (let y = r * rh + 4; y < (r + 1) * rh - 4; y += 14) {
        ctx.fillStyle = cols[Math.floor(Math.random() * cols.length)];
        ctx.fillRect(x + 1, y + 1, 12, 12);
      }
      continue;
    }
    const off = (r % 2) * bw * 0.5;
    for (let c = -1; c < 7; c++) {
      ctx.fillStyle = '#f4f3f0';
      ctx.fillRect(c * bw + off + 2, r * rh + 2, bw - 4, rh - 4);
    }
  }
}, { name: 'backsplash_map', h: 256 });
// grey wood-look plank tile (bath floors)
const plankTileMap = canvasTex(512, (ctx, w, h) => {
  const tones = ['#a19c94', '#9a958c', '#aaa59c', '#938e86', '#a6a198'];
  const rows = 8, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 173) % 300);
    while (x < w) {
      const len = 300;
      ctx.fillStyle = tones[(r + Math.floor((x + 600) / 300)) % tones.length];
      ctx.fillRect(x, r * rh, len, rh);
      ctx.fillStyle = 'rgba(60,58,54,0.5)';
      ctx.fillRect(x, r * rh, 2, rh);
      x += len;
    }
    ctx.fillStyle = 'rgba(60,58,54,0.5)';
    ctx.fillRect(0, r * rh + rh - 2, w, 2);
  }
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = `rgba(70,66,60,${0.05 + Math.random() * 0.08})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 90, 1);
  }
}, { name: 'plank_tile_map' });
const leafMapR = leafMap.clone();
leafMapR.repeat.set(-1, 1);
leafMapR.offset.set(1, 0);
leafMapR.needsUpdate = true;

// window glass: truly see-through. Black base (no milky diffuse) so only the reflection shows;
// alpha = Fresnel reflectance, blended "premultiplied" (reflection + (1 - R) x what's behind),
// so the rooms behind show through head-on and the glass mirrors the sky at grazing angles.
function glassMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    name: 'glass', color: 0x000000, metalness: 0, roughness: 0.02, ior: 1.52, specularIntensity: 1,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  m.blending = THREE.CustomBlending;
  m.blendSrc = THREE.OneFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      {
        float nv = abs(dot(normalize(vViewPosition), normalize(vNormal)));
        diffuseColor.a = clamp(0.06 + 0.94 * pow(1.0 - nv, 5.0), 0.0, 1.0);
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fresnelglass';
  return m;
}


export { CARPET_TILE, CONCRETE_TILE, FLOORTILE_TILE, ROOF_TILE, SIDING_TILE, WOOD_TILE, backsplashMap, beadboardMap, cabFrontMap, canvasTex, carpetMap, concreteMap, doorMap, floorTileMap, frenchMap, garageMap, glassMaterial, leafMap, leafMapR, louverMap, noise, plankTileMap, ridgeBump, ridgeMap, roofBump, roofMap, roomMap, sashMat, showerTileMap, sidelightMap, sidingBump, sidingMap, trimMap, upperFrontMap, wainscotMap, woodMap };
