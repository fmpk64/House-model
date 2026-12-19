import * as THREE from 'three';
import { addNormal } from './normals.js';
import { createFoliage, makeGrass } from './foliage.js';
import { setupAtmosphere } from './atmosphere.js';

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

/* ---- procedural textures ------------------------------------------ */
function canvasTex(size, draw, { srgb = true, h } = {}) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = h || size;
  draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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

// beige vinyl lap siding, 8 courses per tile (~7" exposure)
const SIDING_TILE = 4.72;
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
});
const sidingBump = canvasTex(512, (ctx, w, h) => {
  const ch = h / 8;
  for (let i = 0; i < 8; i++) {
    const g = ctx.createLinearGradient(0, i * ch, 0, i * ch + ch);
    g.addColorStop(0, '#c8c8c8');
    g.addColorStop(1, '#3a3a3a');
    ctx.fillStyle = g;
    ctx.fillRect(0, i * ch, w, ch);
  }
}, { srgb: false });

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
});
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
});
const ridgeBump = canvasTex(128, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#8a8a8a');
  g.addColorStop(1, '#b4b4b4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#3c3c3c';
  ctx.fillRect(0, h - 5, w, 5);
  noise(ctx, w, h, 30);
}, { srgb: false });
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
}, { srgb: false });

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
});

// painted trim — faint grain
const trimMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(206,201,190,${0.08 + Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * w, 0, 1 + Math.random() * 2, h);
  }
  noise(ctx, w, h, 8);
});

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
}, { h: 512 });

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
}, { h: 512 });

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
}, { h: 576 });

// door sidelight: gridded glass over a panel
const sidelightMap = canvasTex(128, (ctx, w, h) => {
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, w, h);
  const x = 16, y = 16, lw = w - 32, lh = h * 0.68;
  ctx.clearRect(x, y, lw, lh);
  gridBars(ctx, x, y, lw, lh, 1, 5);
  raisedPanel(ctx, x, y + lh + 18, lw, h - (y + lh + 18) - 16, '#f7f5ef', 'rgba(110,102,88,0.35)');
}, { h: 576 });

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
}, { h: 600 });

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
  }, { h: 512 });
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
});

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
});
const floorTileMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#b9b5ac';
  ctx.fillRect(0, 0, w, h);
  const n = 4, sz = w / n, shades = ['#dcd9d2', '#d6d3cb', '#e0ddd6', '#d9d6ce'];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    ctx.fillStyle = shades[(i * 3 + j) % shades.length];
    ctx.fillRect(i * sz + 2, j * sz + 2, sz - 4, sz - 4);
  }
  noise(ctx, w, h, 8);
});
const carpetMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#cbbea6';
  ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 26);
});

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
}, { h: 486 });
// wall cabinet, 2'7" wide: a pair of tall shaker doors
const upperFrontMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#e9e7e1';
  ctx.fillRect(0, 0, w, h);
  shaker(ctx, 8, 8, w / 2 - 12, h - 16);
  shaker(ctx, w / 2 + 4, 8, w / 2 - 12, h - 16);
  knob(ctx, w / 2 - 26, h - 60); knob(ctx, w / 2 + 26, h - 60);
}, { h: 600 });
// two-panel interior door leaf, knob on the right
const leafMap = canvasTex(128, (ctx, w, h) => {
  ctx.fillStyle = '#f6f5f1';
  ctx.fillRect(0, 0, w, h);
  shaker(ctx, 16, 22, w - 32, 236, '#f6f5f1', '#efede7');
  shaker(ctx, 16, 282, w - 32, 146, '#f6f5f1', '#efede7');
  knob(ctx, w - 14, 262, 7, '#2b2b2b');
}, { h: 448 });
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
}, { h: 352 });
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
}, { h: 512 });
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
}, { h: 512 });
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
}, { h: 256 });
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
});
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
  // concrete splash block under the kick-out (not where it empties onto a lower roof)
  if (!/upper/.test(name)) {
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

/* ---- first floor -------------------------------------------------- */
// A: garage (front-west), family room (rear-west), laundry + powder room
block('foundation_garage_wing', M.concrete, -0.08, 26.5, -7, FDN, -0.08, 35.08);
block('foundation_kitchen_foyer', M.concrete, 26.5, 35.1, -7, FDN, -0.08, 31.08);
block('foundation_living_dining', M.concrete, 35.1, 47.78, -7, FDN, 1.92, 31.08);
shellBlock('wall_1f_garage_wing', 0, 26.5, FDN, PLATE1, 0, 35);
shellBlock('wall_1f_kitchen_foyer', 26.5, 35.1, FDN, PLATE1, 0, 31);
shellBlock('wall_1f_living_dining', 35.1, 47.7, FDN, PLATE1, 2, 31);

/* ---- second floor ------------------------------------------------- */
shellBlock('wall_2f_rear', 15, 47.7, PLATE1, PLATE2, 0, 15.1);          // bedroom, bath, bedroom
shellBlock('wall_2f_master_bath', 0, 15, PLATE1, PLATE2, 15.1, 29);     // over the garage
shellBlock('wall_2f_master', 15, 26, PLATE1, PLATE2, 15.1, 32.4);       // front bay, lower gable
shellBlock('wall_2f_hall', 26, 33.6, PLATE1, PLATE2, 15.1, 31);         // front bay, open stair hall
shellBlock('wall_2f_front_bedroom', 33.6, 47.7, PLATE1, PLATE2, 15.1, 29);
// cantilever over the dining room: 2' overhang at the rear
block('cantilever_soffit', M.soffit, 35.1, 47.7, PLATE1 - 0.12, PLATE1 + 0.02, -0.02, 2.0);

/* ---- roofs -------------------------------------------------------- */
// main side gable, ridge east-west, gable end on the east and a stepped gable on the west
const mainR = gableRoof('roof_main', {
  axis: 'x', uL: 0, yL: PLATE2, uH: 29, yH: PLATE2, pitchL: 8 / 12, oh: 1.0,
  rangeL: [14.5, 48.4], rangeH: [15.0, 48.4],
  rakes: { L: [true, true], H: [false, true] }, gutterL: true, gutterH: true,
  // over the front bay (x 15-33.6) the bay rooms run out past this eave line: stop the slope at
  // the wall and keep the fascia and gutter only along the front bedroom
  hStop: [15.0, 33.6], eaveH: [33.6, 48.4],
});
// west section: lower ridge; long catslide slope down over the one-storey family room
const westR = gableRoof('roof_west_catslide', {
  axis: 'x', uL: 0, yL: PLATE1, uH: 29, yH: PLATE2, pitchL: 8 / 12, oh: 1.0,
  range: [-0.7, 15.0], rakes: { L: [true, false], H: [true, false] }, gutterL: true, gutterH: true,
});
// front bay: tall 12/12 cross gable across the whole bay…
const bigR = gableRoof('roof_front_gable_upper', {
  axis: 'z', uL: 15, yL: PLATE2, uH: 33.6, yH: PLATE2, pitchL: 1, oh: 0.25,
  range: [15.0, 32.05], rakes: { L: [false, true], H: [false, true] }, hExt: true, rakeOH: 1.05,
  // west eave only in front of the master bath wall (z > 29); behind it the slope dies into the
  // catslide roof, and a fascia there hung down into the master bath. It runs on to the front of
  // the lower gable, whose west slope continues this one in the same plane (Mike: one surface).
  eaveL: [29.0, 33.45],
  // so the front rake on that side only shows above the lower gable's ridge
  rakeFrom: { L_b: 20.5 },
});
// …and a smaller gable stacked in front of it over the master bedroom
const smallR = gableRoof('roof_front_gable_lower', {
  // west slope in the upper gable's plane, starting where that one ends (no overlap, so no
  // shimmer, and one continuous shingle surface); its eave is the upper gable's, run on
  axis: 'z', uL: 15, yL: PLATE2, uH: 26, yH: PLATE2, pitchL: 1, oh: 0.25,
  // east side: no overhang or gutter; that slope sheds straight onto the upper pent roof, which
  // runs in under it, so the corner closes without a dangling eave
  ohH: 0, gutterH: false,
  rangeL: [32.05, 33.45], rangeH: [31.0, 33.45], eaveH: [32.05, 33.45], noEaveL: true,
  rakes: { L: [false, true], H: [false, true] }, hExt: true, rakeOH: 1.05,
});
// pent roofs across the foot of each front gable (photo + aerial): a short 5/12 strip of shingles
// with its own fascia, soffit and gutter, the gable's rakes dying onto it
function pentRoof(name, x0, x1, zWall, yEdge, depth) {
  const yo = yEdge, yWall = yEdge + depth * 5 / 12;
  slab(root, name, x0, x1, zWall + depth, yo, zWall, yWall);
  eaveTrim(root, name + '_eave', x0, x1, zWall, zWall + depth, yo, 1, true);
}
// edge height = where each gable's side eave ends (plate + heel - pitch x overhang), so the eave
// line runs unbroken round the corner; the upper pent starts clear of the lower gable's side gutter
// (0.03' lower than the gable eave so the fascias, soffits and gutters that meet at the corners
// never share a face)
pentRoof('roof_pent_front_upper', 26.06, 33.85, 31.0, PLATE2 + 0.35 - 0.25 - 0.03, 1.05);
pentRoof('roof_pent_front_lower', 14.75, 26.0, 32.4, PLATE2 + 0.35 - 0.25 - 0.03, 1.05);
// closure board where the lower pent stops against the east side of the small gable: covers the
// pent's cut end and the foot of the gable's east slope, flush with the bay's side wall
block('roof_pent_front_lower_end_board', M.trim, 26.0, 26.26, PLATE2 - 0.53, PLATE2 + 0.37, 32.4, 33.56);

// lower shed roof: one run across the garage front and the covered porch (4/12)
const shedY = (z) => 10.75 + (36 - z) / 3;
slab(root, 'roof_porch_garage', -0.7, 48.4, 36, shedY(36), 28.8, shedY(28.8));
eaveTrim(root, 'roof_porch_garage_eave', -0.7, 48.4, 34.9, 36, shedY(36), 1, true);
rakeBoard(root, 'roof_porch_garage_rake_w', -0.7, -1, 36, shedY(36), 29, shedY(29));
rakeBoard(root, 'roof_porch_garage_rake_e', 48.4, 1, 36, shedY(36), 29, shedY(29));
// close the space under the shed roof
prismX('shed_fill_garage', M.siding, [[29, PLATE1], [35, PLATE1], [35, shedY(35) - 0.36], [29, shedY(29) - 0.36]], 0, 26.5);
prismX('shed_fill_porch', M.siding, [[29, PLATE1], [31, PLATE1], [31, shedY(31) - 0.36], [29, shedY(29) - 0.36]], 26.5, 47.7);
prismX('porch_end_board', M.trim, [[31, 10.15], [36, 10.15], [36, shedY(36) - 0.12], [31, shedY(31) - 0.12]], 47.7, 47.95);

// gable-end walls above the plates
gablePanel('gable_main_east', 'x', 47.7, 1, [[0, PLATE2], [mainR.ur, mainR.yr - 0.4], [29, PLATE2]]);
gablePanel('gable_main_west', 'x', 15.0, -1, [[0, PLATE2], [mainR.ur, mainR.yr - 0.4], [29, PLATE2]]);
gablePanel('gable_west', 'x', 0, -1, [[0, PLATE1], [westR.ur, westR.yr - 0.4], [29, PLATE2], [15.1, PLATE2], [15.1, PLATE1]]);
gablePanel('gable_front_upper', 'z', 31.0, 1, [[15, PLATE2], [bigR.ur, bigR.yr - 0.45], [33.6, PLATE2]]);
gablePanel('gable_front_lower', 'z', 32.4, 1, [[15, PLATE2], [smallR.ur, smallR.yr - 0.45], [26, PLATE2]]);

/* ---- covered front porch ------------------------------------------ */
block('porch_floor', M.porch, 26.5, 47.75, 1.75, 2.0, 31, 35.1);
block('porch_skirt_front', M.trim, 26.5, 47.75, -1.2, 1.75, 34.85, 35.05);
block('porch_skirt_east', M.trim, 47.55, 47.75, -1.2, 1.75, 31, 34.85);
block('porch_ceiling', M.soffit, 26.5, 47.7, 10.15, 10.25, 31.0, 33.85);
block('porch_beam', M.trim, 26.5, 47.9, 9.35, 10.25, 33.85, 34.9);   // stops short of the end board
[34.0, 47.0].forEach((x, i) => {
  const n = 'porch_column_' + (i + 1);
  box(n + '_base', M.trim, 1.05, 0.45, 1.05, x, 2.225, 34.37);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 6.6, 28), M.trim);
  shaft.name = n + '_shaft';
  shaft.position.set(x, 2.45 + 3.3, 34.37);
  root.add(shaft);
  box(n + '_cap', M.trim, 1.0, 0.3, 1.0, x, 9.2, 34.37);
});
// three painted steps up to the porch, centred on the door
[1.4, 0.8, 0.2].forEach((top, i) => {
  block('front_step_' + (i + 1), M.trim, 27.4, 32.6, -1.5, top - 0.08, 35 + i, 36 + i);
  block('front_step_tread_' + (i + 1), M.porch, 27.3, 32.7, top - 0.08, top, 35 + i, 36.08 + i);
});

/* ---- doors -------------------------------------------------------- */
// entry: six-panel door with two gridded sidelights
const entry = opening('front_entry', { face: 'S', plane: 31.0, at: 30.0, y: FF + 3.4 });
box('front_door', M.door, 3.0, 6.8, 0.15, 0, 0, 0.0, entry);
box('front_door_post_l', M.trim, 0.2, 6.8, 0.14, -1.6, 0, 0.02, entry);
box('front_door_post_r', M.trim, 0.2, 6.8, 0.14, 1.6, 0, 0.02, entry);
glazing(entry, 'front_door_sidelight_l', 1.05, 6.8, -2.225, 0, 0, M.sidelight);
OPENINGS.push({ face: 'S', plane: 31.0, at: 30.0, y: FF + 3.4, w: 3.0, h: 6.8 },   // the door opens, so the shell needs its hole
  { face: 'S', plane: 31.0, at: 30.0 - 2.225, y: FF + 3.4, w: 1.05, h: 6.8 },
  { face: 'S', plane: 31.0, at: 30.0 + 2.225, y: FF + 3.4, w: 1.05, h: 6.8 });
glazing(entry, 'front_door_sidelight_r', 1.05, 6.8, 2.225, 0, 0, M.sidelight);
casing(entry, 'front_entry', 5.5, 6.8, 0.45, false);
box('front_entry_threshold', M.trim, 5.6, 0.1, 0.5, 0, -3.45, 0.2, entry);
lantern('lantern_entry', 33.7, 7.9, 31.0);

// 16' x 8' garage door
const gd = opening('garage', { face: 'S', plane: 35.0, at: 10.6, y: 4.15 });
box('garage_door', M.garage, 16.0, 8.0, 0.2, 0, 0, 0.06, gd);
casing(gd, 'garage_door', 16.0, 8.0, 0.45, false);
lantern('lantern_garage', 10.6, 9.2, 35.0);

// rear: double French door to the patio
const fd = opening('rear_french_door', { face: 'N', plane: 0, at: 19.5, y: FF + 3.5 });
glazing(fd, 'rear_french_door', 6.0, 7.0, 0, 0, 0, M.french);
OPENINGS.push({ face: 'N', plane: 0, at: 19.5, y: FF + 3.5, w: 6.0, h: 7.0 });
casing(fd, 'rear_french_door', 6.0, 7.0, 0.4, false);
box('rear_french_door_sill', M.trim, 6.9, 0.12, 0.5, 0, -3.56, 0.18, fd);
block('rear_stoop_landing', M.concrete, 15.8, 23.2, -1, 1.75, -3.2, 0);
block('rear_stoop_step_1', M.concrete, 15.8, 23.2, -1, 1.15, -4.3, -3.2);
block('rear_stoop_step_2', M.concrete, 15.8, 23.2, -1, 0.55, -5.4, -4.3);

/* ---- windows ------------------------------------------------------ */
// front (south): shutters on every front window, as built
win('win_front_master_bath', { face: 'S', plane: 29, at: 8.9, y: H2 - 2.2, w: 2.6, h: 4.4, shutters: true });
win('win_front_master', { face: 'S', plane: 32.4, at: 20.5, y: H2 - 2.3, w: 5.2, h: 4.6, units: 2, shutters: true });
win('win_front_hall', { face: 'S', plane: 31, at: 29.6, y: H2 - 2.3, w: 4.2, h: 4.6, units: 2, shutters: true, sw: 0.95 });
win('win_front_bedroom', { face: 'S', plane: 29, at: 40.6, y: H2 - 2.3, w: 5.2, h: 4.6, units: 2, shutters: true });
win('win_front_powder', { face: 'S', plane: 35, at: 23.3, y: H1 - 1.5, w: 2.3, h: 3.0, shutters: true, sw: 1.0 });
win('win_front_living', { face: 'S', plane: 31, at: 41.0, y: H1 - 2.3, w: 5.4, h: 4.6, units: 2, shutters: true });
// rear (north)
win('win_rear_bedroom_ne', { face: 'N', plane: 0, at: 42.0, y: H2 - 2.3, w: 5.0, h: 4.6, units: 2 });
win('win_rear_bath', { face: 'N', plane: 0, at: 32.2, y: H2 - 1.3, w: 2.0, h: 2.6, cols: 2, rows: 1 });
win('win_rear_bedroom_nw', { face: 'N', plane: 0, at: 21.5, y: H2 - 2.3, w: 5.2, h: 4.6, units: 2 });
win('win_rear_kitchen', { face: 'N', plane: 0, at: 29.8, y: H1 - 1.6, w: 2.4, h: 3.2 });
win('win_rear_dining', { face: 'N', plane: 2, at: 41.3, y: H1 - 2.3, w: 5.0, h: 4.6, units: 2 });
win('win_rear_family', { face: 'N', plane: 0, at: 7.2, y: H1 - 2.4, w: 5.6, h: 4.8, units: 2 });
// east gable wall: one bedroom window; west: master-bath toilet room
win('win_east_bedroom', { face: 'E', plane: 47.7, at: 20.5, y: H2 - 2.0, w: 2.5, h: 4.0 });
win('win_west_bath', { face: 'W', plane: 0, at: 17.0, y: H2 - 1.2, w: 1.8, h: 2.4, cols: 1, rows: 2 });

buildShell();

/* ---- corner boards, gutters, downspouts ---------------------------- */
corner('corner_1f_sw', 0, 35, -1, 1, FDN, PLATE1);
corner('corner_1f_nw', 0, 0, -1, -1, FDN, PLATE1);
corner('corner_1f_garage_e', 26.5, 35, 1, 1, FDN, PLATE1);
corner('corner_1f_kitchen_ne', 35.1, 0, 1, -1, FDN, PLATE1);
corner('corner_1f_dining_ne', 47.7, 2, 1, -1, FDN, PLATE1);
corner('corner_1f_living_se', 47.7, 31, 1, 1, FDN, PLATE1);
corner('corner_2f_ne', 47.7, 0, 1, -1, PLATE1, PLATE2);
corner('corner_2f_nw', 15, 0, -1, -1, PLATE1, PLATE2);
corner('corner_2f_se', 47.7, 29, 1, 1, 12.8, PLATE2);
corner('corner_2f_sw', 0, 29, -1, 1, 12.8, PLATE2);
corner('corner_2f_master_sw', 15, 32.4, -1, 1, 12.0, PLATE2);
corner('corner_2f_master_se', 26, 32.4, 1, 1, 12.0, PLATE2);
corner('corner_2f_hall_se', 33.6, 31, 1, 1, 12.5, PLATE2);

downspout('downspout_rear_ne', 47.88, 2.3, -1.3, grade(47.88, 2.3) + 0.15, 18.0, 18.58);
downspout('downspout_rear_nw', 0.6, -0.2, -1.3, grade(0.6, -0.2) + 0.15, 9.2, 9.78);
downspout('downspout_front_sw', 0.6, 35.2, 36.3, grade(0.6, 35.2) + 0.3, 9.85, 10.45);
downspout('downspout_front_se', 47.9, 35.15, 36.3, grade(47.9, 35.15) + 0.15, 9.85, 10.45);
downspout('downspout_upper_se', 47.4, 29.2, 30.3, shedY(29.2) + 0.05, 18.0, 18.58);
downspout('downspout_upper_sw', 0.4, 29.2, 30.3, shedY(29.2) + 0.05, 18.0, 18.58);

/* ---- site details -------------------------------------------------- */
// two a/c condensers on the west side near the rear corner (survey)
block('ac_pad', M.concrete, -2.2, -0.3, -0.6, 0.25, 1.4, 7.2);
[2.8, 5.8].forEach((z, i) => {
  box('ac_unit_' + (i + 1), M.metal, 2.0, 2.4, 2.4, -1.25, 0.25 + 1.2, z);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 24), M.dark);
  fan.name = 'ac_unit_' + (i + 1) + '_fan';
  fan.position.set(-1.25, 2.68, z);
  root.add(fan);
});
// foundation vents on the east side
[8, 20].forEach((z, i) => box('foundation_vent_e' + (i + 1), M.dark, 0.06, 0.5, 1.3, 47.81, 0.75, z));
// plumbing vents on the rear slopes
[
  ['vent_pipe_1', 23, 6, 19.55 + (2 / 3) * 6],
  ['vent_pipe_2', 31, 9, 19.55 + (2 / 3) * 9],
  ['vent_pipe_3', 6, 9, 10.75 + (2 / 3) * 9],
].forEach(([n, x, z, y]) => {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.6, 16), M.metal);
  p.name = n;
  p.position.set(x, y + 0.5, z);
  root.add(p);
});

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
function stair(parent, name, x0, x1, zBottom, zTop, y0, y1, n) {
  const run = (zBottom - zTop) / n, rise = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const top = y0 + (i + 1) * rise, za = zBottom - (i + 1) * run, zb = zBottom - i * run;
    block(`${name}_${i + 1}`, M.itrim, x0, x1, y0, top - 0.09, za, zb, parent);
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
  sp.name = 'label_' + name;
  sp.scale.set(7.6 * s, 2.5 * s, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
}

/* ---- first floor -------------------------------------------------- */
// base + finished floors (garage slab sits 2' lower, at grade); dark walnut hardwood throughout
[[0, 20.4, 0, 14.5], [20.4, 26.5, 0, 35], [26.5, 35.1, 0, 31], [35.1, 47.7, 2, 31]].forEach(([x0, x1, z0, z1], i) =>
  block('f1_base_' + (i + 1), M.concrete, x0, x1, -7, F1 - 0.1, z0, z1, int1));
block('f1_garage_slab', M.concrete, 0, 20.4, -7, 0.2, 14.5, 35, int1);
floors(int1, 'f1_floor_wood', [
  [0, 20.4, 0, 14.5],        // family room
  [20.4, 35.1, 0, 12.5],     // kitchen
  [20.4, 26.5, 12.5, 17.6],  // refrigerator wall + closet
  [20.4, 26.5, 27, 29.6],    // coat closet + vestibule
  [26.5, 35.1, 12.5, 31],    // foyer + stair hall
  [35.1, 47.7, 2, 31],       // dining + living
], M.wood, F1);
floors(int1, 'f1_floor_tile', [[20.4, 26.5, 17.6, 27], [20.4, 26.5, 29.6, 35]], M.floorTile, F1); // laundry, powder

const W1 = (n, axis, c0, c1, s0, s1, holes, opt) => wall(int1, 'f1_wall_' + n, axis, c0, c1, s0, s1, opt && opt.y0 !== undefined ? opt.y0 : F1, F1TOP, holes, opt);
const HOUSE_IN = (side) => ({ base: [{ y: F1, side }] });
// outside walls, inside face, with the shell's windows and doors
W1('rear', 'x', 0, 0.45, 0, 34.7, [[4.4, 10.0, 4.2, 9.0, true], [16.5, 22.5, F1, 9.2], [28.6, 31.0, 5.8, 9.0, true]], HOUSE_IN(1));   // French doors: their leaves hang in the outer face
W1('dining_rear', 'x', 2, 2.45, 35.1, 47.7, [[38.8, 43.8, 4.4, 9.0, true]], HOUSE_IN(1));
W1('east', 'z', 47.25, 47.7, 2.45, 31, [], HOUSE_IN(-1));
W1('front_living', 'x', 30.55, 31, 26.5, 47.25, [[27.25, 32.75, F1, 9.0, 'raw'], [38.3, 43.7, 4.4, 9.0, true]], HOUSE_IN(-1));
W1('front_garage', 'x', 34.55, 35, 0, 26.5, [[2.6, 18.6, 0.2, 8.2, 'raw'], [22.15, 24.45, 6.0, 9.0, true]], { y0: 0.2, base: [] });
W1('powder_porch', 'z', 26.05, 26.5, 29.6, 34.55, [], HOUSE_IN(-1));
W1('west_family', 'z', 0, 0.45, 0.45, 14.3, [], HOUSE_IN(1));
W1('west_garage', 'z', 0, 0.45, 14.3, 34.55, [], { y0: 0.2, base: [] });
// partitions
W1('kitchen_dining', 'z', 34.7, 35.1, 0.45, 11.1, []);
W1('garage_rear', 'x', 14.3, 14.7, 0.45, 26.3, [], { y0: 0.2, base: [{ y: F1, side: -1 }] });
W1('garage_side', 'z', 20.2, 20.6, 14.7, 34.55, [[18.8, 21.4, F1, 9.0]], { y0: 0.2, base: [{ y: F1, side: 1 }] });
W1('family_closet_front', 'x', 11.6, 12.0, 14.0, 20.2, [[15.4, 19.2, F1, 9.0, 'closet']]);
W1('family_closet_side', 'z', 14.0, 14.4, 12.0, 14.3, []);
W1('closet_laundry', 'x', 17.4, 17.8, 20.6, 26.3, [[21.6, 25.4, F1, 9.0, 'closet']]);
W1('laundry_foyer', 'z', 26.3, 26.7, 14.7, 27.2, [[19.0, 21.8, F1, 9.0]]);
W1('laundry_front', 'x', 26.8, 27.2, 20.6, 26.3, []);
W1('coat_closet', 'z', 22.6, 23.0, 27.2, 29.4, [[27.6, 29.2, F1, 9.0, 'closet']]);
W1('powder_rear', 'x', 29.4, 29.8, 20.6, 26.05, [[23.4, 25.6, F1, 9.0]]);
W1('stair_hall', 'z', 30.7, 31.1, 14.6, 19.3, []);     // under the upstairs hall
W1('stair_living', 'z', 34.7, 35.1, 14.6, 22.0, []);
W1('living_dining_w', 'x', 16.2, 16.6, 35.1, 36.9, []);
W1('living_dining_e', 'x', 16.2, 16.6, 45.9, 47.25, []);
W1('foyer_stub', 'z', 34.7, 35.1, 29.3, 30.55, []);
// cased openings: living/dining, foyer/living (at the foot of the stair), dining/back hall
casedOpening(int1, 'f1_opening_living_dining', 'x', 16.2, 16.6, 36.9, 45.9, F1, 9.4, F1TOP);
casedOpening(int1, 'f1_opening_foyer_living', 'z', 34.7, 35.1, 22.0, 29.3, F1, 9.4, F1TOP);
casedOpening(int1, 'f1_opening_dining_hall', 'z', 34.7, 35.1, 11.1, 14.6, F1, 9.0, F1TOP);

// picture-frame wainscot: dining room (chair rail at the window stools) and the foyer
const WS = 3.2;
skin(int1, 'f1_wainscot_dining_rear', M.wainscot, WS, 'x', 2.45, 1, 35.1, 47.25, F1, 4.4);
skin(int1, 'f1_wainscot_dining_east', M.wainscot, WS, 'z', 47.25, -1, 2.45, 16.2, F1, 4.4);
skin(int1, 'f1_wainscot_dining_west', M.wainscot, WS, 'z', 35.1, 1, 2.45, 11.1, F1, 4.4);
skin(int1, 'f1_wainscot_dining_front_w', M.wainscot, WS, 'x', 16.2, -1, 35.1, 36.9, F1, 4.4);
skin(int1, 'f1_wainscot_dining_front_e', M.wainscot, WS, 'x', 16.2, -1, 45.9, 47.25, F1, 4.4);
skin(int1, 'f1_wainscot_foyer_1', M.wainscot, WS, 'z', 26.7, 1, 14.7, 18.65, F1, 5.2);
skin(int1, 'f1_wainscot_foyer_2', M.wainscot, WS, 'z', 26.7, 1, 22.15, 27.2, F1, 5.2);
skin(int1, 'f1_wainscot_foyer_3', M.wainscot, WS, 'x', 30.55, -1, 26.5, 26.9, F1, 5.2);
// powder room beadboard
const BB = 1.0, BBTOP = F1 + 3.6;
skin(int1, 'f1_beadboard_powder_rear_w', M.beadboard, BB, 'x', 29.8, 1, 20.6, 23.05, F1, BBTOP);
skin(int1, 'f1_beadboard_powder_rear_e', M.beadboard, BB, 'x', 29.8, 1, 25.95, 26.05, F1, BBTOP);
skin(int1, 'f1_beadboard_powder_east', M.beadboard, BB, 'z', 26.05, -1, 29.8, 34.55, F1, BBTOP);
skin(int1, 'f1_beadboard_powder_front', M.beadboard, BB, 'x', 34.55, -1, 20.6, 26.05, F1, BBTOP);
skin(int1, 'f1_beadboard_powder_west', M.beadboard, BB, 'z', 20.6, 1, 29.8, 34.55, F1, BBTOP);

// entry door (teal both sides) + sidelights, garage door from inside
block('f1_entry_door', M.door, 28.5, 31.5, F1, 9.0, 30.7, 30.85, int1);
block('f1_entry_sidelight_w', M.sidelight, 27.25, 28.5, F1, 9.0, 30.75, 30.8, int1);
block('f1_entry_sidelight_e', M.sidelight, 31.5, 32.75, F1, 9.0, 30.75, 30.8, int1);
block('f1_entry_casing_w', M.itrim, 26.85, 27.25, F1, 9.0, 30.48, 31.0, int1);
block('f1_entry_casing_e', M.itrim, 32.75, 33.15, F1, 9.0, 30.48, 31.0, int1);
block('f1_entry_casing_head', M.itrim, 26.85, 33.15, 9.0, 9.45, 30.48, 31.0, int1);
block('f1_garage_door_panel', M.garage, 2.6, 18.6, 0.2, 8.2, 34.6, 34.8, int1);
block('f1_garage_step_1', M.concrete, 18.6, 20.2, 0.2, 1.55, 18.8, 21.4, int1);
block('f1_garage_step_2', M.concrete, 17.6, 18.6, 0.2, 0.9, 18.8, 21.4, int1);

// kitchen: white shaker L with quartz tops, sink under the window, range + microwave on the side wall,
// subway/mosaic backsplash, island with a seating overhang, side-by-side refrigerator
const KT = F1 + 3.0;
baseCab(int1, 'f1_kitchen_base_rear', 23.6, 34.7, 0.45, 2.75, F1);
baseCab(int1, 'f1_kitchen_base_side', 32.4, 34.7, 2.75, 10.4, F1);
baseCab(int1, 'f1_kitchen_island', 23.5, 29.2, 5.7, 8.7, F1, [23.3, 29.4, 5.5, 9.7]);
block('f1_kitchen_sink', M.steel, 28.9, 30.7, KT - 0.02, KT + 0.01, 0.9, 2.3, int1);
box('f1_kitchen_faucet', M.chrome, 0.14, 1.1, 0.14, 29.8, KT + 0.55, 0.75, int1);
box('f1_kitchen_faucet_spout', M.chrome, 0.12, 0.12, 0.7, 29.8, KT + 1.05, 1.05, int1);
block('f1_dishwasher', M.steel, 31.0, 33.0, F1 + 0.35, F1 + 2.8, 2.75, 2.82, int1);
block('f1_range', M.steel, 32.33, 34.7, F1, KT + 0.04, 5.3, 7.8, int1);
block('f1_range_cooktop', M.firebox, 32.5, 34.6, KT + 0.04, KT + 0.1, 5.4, 7.7, int1);
block('f1_range_oven_window', M.screen, 32.3, 32.33, F1 + 0.8, F1 + 2.2, 5.6, 7.5, int1);
block('f1_microwave', M.steel, 33.15, 34.7, F1 + 5.0, F1 + 6.4, 5.35, 7.75, int1);
block('f1_microwave_window', M.screen, 33.12, 33.15, F1 + 5.2, F1 + 6.2, 5.55, 7.0, int1);
upperCab(int1, 'f1_kitchen_upper_rear_w', 23.6, 28.3, 0.45, 1.6, F1 + 4.5, F1 + 7.6);
upperCab(int1, 'f1_kitchen_upper_rear_e', 31.3, 33.55, 0.45, 1.6, F1 + 4.5, F1 + 7.6);
upperCab(int1, 'f1_kitchen_upper_side_1', 33.55, 34.7, 0.45, 5.3, F1 + 4.5, F1 + 7.6);
upperCab(int1, 'f1_kitchen_upper_side_2', 33.55, 34.7, 5.3, 7.8, F1 + 6.4, F1 + 7.6);
upperCab(int1, 'f1_kitchen_upper_side_3', 33.55, 34.7, 7.8, 10.4, F1 + 4.5, F1 + 7.6);
skin(int1, 'f1_backsplash_rear_w', M.backsplash, 3, 'x', 0.45, 1, 23.6, 28.6, KT, F1 + 4.5);
skin(int1, 'f1_backsplash_rear_sill', M.backsplash, 3, 'x', 0.45, 1, 28.6, 31.0, KT, 5.7);
skin(int1, 'f1_backsplash_rear_e', M.backsplash, 3, 'x', 0.45, 1, 31.0, 34.7, KT, F1 + 4.5);
skin(int1, 'f1_backsplash_side', M.backsplash, 3, 'z', 34.7, -1, 0.45, 10.4, KT, F1 + 4.5);
block('f1_refrigerator', M.steel, 20.8, 23.0, F1, F1 + 5.9, 12.0, 14.3, int1);
block('f1_refrigerator_split', M.screen, 21.88, 21.92, F1 + 0.2, F1 + 5.8, 11.97, 12.0, int1);
block('f1_refrigerator_dispenser', M.screen, 21.05, 21.65, F1 + 3.4, F1 + 4.4, 11.97, 12.0, int1);
baseCab(int1, 'f1_kitchen_base_fridge_wall', 23.0, 26.1, 12.5, 14.3, F1);
upperCab(int1, 'f1_kitchen_upper_fridge_wall', 23.0, 26.1, 13.2, 14.3, F1 + 4.5, F1 + 7.6);
upperCab(int1, 'f1_kitchen_upper_over_fridge', 20.8, 23.0, 12.8, 14.3, F1 + 6.1, F1 + 7.6);

// family room: gas fireplace in a black surround with a white mantel, paneled chimney breast
// with the TV niche, flanking built-ins (cabinets below, open shelves above)
block('f1_family_chimney_breast', M.itrim, 0.45, 2.1, F1, F1TOP, 4.3, 9.2, int1);
block('f1_fireplace_surround', M.firebox, 2.1, 2.15, F1, F1 + 3.7, 5.1, 8.4, int1);
block('f1_fireplace_glass', M.screen, 2.15, 2.17, F1 + 0.5, F1 + 3.0, 5.6, 7.9, int1);
block('f1_fireplace_flame', M.flame, 2.17, 2.18, F1 + 0.65, F1 + 1.45, 6.0, 7.5, int1);
block('f1_fireplace_mantel_w', M.itrim, 2.1, 2.3, F1, F1 + 3.9, 4.75, 5.1, int1);
block('f1_fireplace_mantel_e', M.itrim, 2.1, 2.3, F1, F1 + 3.9, 8.4, 8.75, int1);
block('f1_fireplace_mantel_head', M.itrim, 2.1, 2.3, F1 + 3.7, F1 + 4.2, 4.75, 8.75, int1);
block('f1_fireplace_mantel_shelf', M.itrim, 2.1, 2.45, F1 + 4.2, F1 + 4.35, 4.6, 8.9, int1);
block('f1_fireplace_hearth', M.firebox, 2.1, 3.4, F1, F1 + 0.04, 4.9, 8.6, int1);
block('f1_family_tv', M.screen, 2.1, 2.17, F1 + 5.2, F1 + 7.2, 5.0, 8.5, int1);
block('f1_family_soundbar', M.firebox, 2.1, 2.35, F1 + 7.45, F1 + 7.75, 5.9, 7.6, int1);
[['w', 1.0, 4.3], ['e', 9.2, 12.5]].forEach(([s, z0, z1]) => {
  const n = 'f1_family_builtin_' + s;
  baseCab(int1, n + '_cabinet', 0.45, 1.75, z0, z1, F1, [0.45, 1.85, z0, z1], M.itrim);
  [F1 + 4.3, F1 + 5.5, F1 + 6.7].forEach((y, i) => block(`${n}_shelf_${i + 1}`, M.itrim, 0.45, 1.6, y, y + 0.1, z0, z1, int1));
  block(n + '_stile_a', M.itrim, 0.45, 1.7, KT, F1 + 7.8, z0, z0 + 0.15, int1);
  block(n + '_stile_b', M.itrim, 0.45, 1.7, KT, F1 + 7.8, z1 - 0.15, z1, int1);
  block(n + '_crown', M.itrim, 0.45, 1.8, F1 + 7.8, F1 + 8.2, z0, z1, int1);
});

// laundry: front-load washer + dryer; powder room
[['washer', 20.9, 23.3], ['dryer', 23.6, 26.0]].forEach(([n, x0, x1]) => {
  block('f1_laundry_' + n, M.porcelain, x0, x1, F1, F1 + 3.2, 24.2, 26.8, int1);
  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 28), M.screen);
  door.name = 'f1_laundry_' + n + '_door';
  door.rotation.x = Math.PI / 2;
  door.position.set((x0 + x1) / 2, F1 + 1.55, 24.17);
  int1.add(door);
});
toilet(int1, 'f1_powder_toilet', 20.6, 33.4, 1, F1);
vanity(int1, 'f1_powder_vanity', 20.6, 22.3, 29.9, 31.6, F1, { mirror: true });

// main stair: rises north from the foyer, open balusters on the hall side,
// short rail + newel on the living-room side at the bottom
stair(int1, 'f1_stair', 31.1, 34.7, 25, 14.6, F1, F2, 14);
stairRail(int1, 'f1_stair_rail_w', 31.25, 25, 14.6, F1, F2, 14, 0, 7);
stairRail(int1, 'f1_stair_rail_e', 34.55, 25, 14.6, F1, F2, 14, 0, 3);

const L1 = F1 + 6.8;
label(int1, 'family_room', 'Family Room', '20\'6" × 14\'', 9.5, L1, 7.0);
label(int1, 'kitchen', 'Kitchen', '14\' × 14\'', 27.5, L1, 10.6);
label(int1, 'dining_room', 'Dining Room', '12\'4" × 13\'3"', 41.4, L1, 9.0);
label(int1, 'living_room', 'Living Room', '12\'8" × 14\'8"', 41.4, L1, 23.5);
label(int1, 'foyer', 'Foyer', '8\' × 16\'', 28.7, L1, 22.0, 0.75);
label(int1, 'laundry', 'Laundry', '5\'4" × 9\'', 23.4, L1, 21.5, 0.7);
label(int1, 'powder_room', 'Powder Room', '5\'4" × 4\'7"', 23.5, L1, 32.4, 0.7);
label(int1, 'garage', 'Garage', 'Two-car', 10.2, 0.2 + 6.8, 25.0);

/* ---- second floor ------------------------------------------------- */
// floor deck, minus the stair opening and the two-storey space over the foyer.
// Hardwood in the bedrooms and hall, grey plank tile in the baths.
floors(int2, 'f2_floor_wood', [
  [15, 26, 0, 15.1],          // bedroom (rear, middle) + closet
  [34.6, 47.7, 0, 11.9],      // bedroom (rear, east)
  [41, 47.7, 11.9, 14.2],     // its closet
  [41, 47.7, 14.2, 16.5],     // front bedroom closet
  [34.9, 47.7, 16.5, 29],     // bedroom (front, east)
  [12.2, 26, 15.1, 29],       // master bedroom
  [15, 26, 29, 32.4],         // master bedroom bay
  [5.4, 12.2, 15.1, 22.3],    // walk-in closet
  [26, 34.6, 11.2, 14.6],     // hall
  [34.6, 38.5, 11.9, 14.6],
  [38.5, 41, 11.9, 16.5],     // linen
  [26, 30.9, 14.6, 19.3],     // landing beside the stair
  [34.9, 38.5, 14.6, 16.5],
], M.wood, F2, PLATE1);
floors(int2, 'f2_floor_tile', [
  [26, 34.6, 0, 11.2],        // hall bath + vanity
  [0, 5.4, 15.1, 22.3],       // master bath: toilet room + vanity
  [0, 12.2, 22.3, 29],        // master bath: tub + shower
], M.plankTile, F2, PLATE1);

const W2 = (n, axis, c0, c1, s0, s1, holes, opt) => wall(int2, 'f2_wall_' + n, axis, c0, c1, s0, s1, F2, F2TOP, holes, opt);
const G2 = (a, b, lo, hi) => [a, b, lo, hi, true];
const D2 = (a, b) => [a, b, F2, 18.0];
const C2 = (a, b) => [a, b, F2, 18.0, 'closet'];
const IN2 = (side) => ({ base: [{ y: F2, side }] });
// outside walls
W2('rear', 'x', 0, 0.45, 15, 47.7, [G2(18.9, 24.1, 13.5, 18.1), G2(31.2, 33.2, 15.5, 18.1), G2(39.5, 44.5, 13.5, 18.1)], IN2(1));
W2('rear_west', 'z', 15, 15.45, 0.45, 15.1, [], IN2(1));
W2('master_rear', 'x', 15.1, 15.55, 0, 26.0, []);
W2('west', 'z', 0, 0.45, 15.55, 29, [G2(16.1, 17.9, 15.7, 18.1)], IN2(1));
W2('front_master_bath', 'x', 28.55, 29, 0, 15.45, [G2(7.6, 10.2, 13.7, 18.1)], IN2(-1));
W2('bay_west', 'z', 15, 15.45, 29, 32.4, [], IN2(1));
W2('bay_front', 'x', 31.95, 32.4, 15.45, 26.0, [G2(17.9, 23.1, 13.5, 18.1)], IN2(-1));
W2('hall_front', 'x', 30.55, 31, 26.45, 33.6, [G2(27.5, 31.7, 13.5, 18.1)], IN2(-1));
W2('hall_front_east', 'z', 33.15, 33.6, 28.55, 30.55, [], IN2(-1));
W2('front_bedroom', 'x', 28.55, 29, 33.15, 47.7, [G2(38.0, 43.2, 13.5, 18.1)], IN2(-1));
W2('east', 'z', 47.25, 47.7, 0.45, 28.55, [G2(19.25, 21.75, 14.1, 18.1)], IN2(-1));
// partitions
W2('master_hall', 'z', 26.0, 26.45, 0.45, 31.0, [D2(12.6, 14.9), D2(16.8, 19.2)]);
// the master bay's east side: master side of x 26 only (the hall bay's front is at z 31)
W2('bay_east', 'z', 25.55, 26.0, 31.0, 31.95, []);
W2('bedroom_closet', 'x', 12.4, 12.8, 15.45, 23.8, [C2(17.0, 21.6)]);
W2('bedroom_closet_end', 'z', 23.6, 24.0, 12.8, 15.1, []);
W2('bath_bedroom', 'z', 34.6, 35.0, 0.45, 12.1, []);
W2('bath_split', 'x', 5.4, 5.8, 26.45, 28.6, []);
W2('linen_rear', 'x', 5.4, 5.8, 32.1, 34.6, []);
W2('linen_bath', 'z', 31.9, 32.3, 5.8, 11.0, [C2(7.6, 9.6)]);
W2('bath_hall', 'x', 11.0, 11.4, 26.45, 34.6, [D2(28.6, 31.0)]);
W2('rear_bedroom_front', 'x', 11.7, 12.1, 35.0, 47.25, [D2(35.4, 37.8), C2(42.3, 46.2)]);
W2('closets_split', 'x', 14.0, 14.4, 38.5, 47.25, []);
W2('linen_hall', 'z', 38.3, 38.7, 12.1, 16.3, [C2(13.0, 15.3)]);
W2('linen_side', 'z', 40.8, 41.2, 12.1, 16.3, []);
W2('front_bedroom_rear', 'x', 16.3, 16.7, 34.9, 47.25, [D2(35.4, 37.9), C2(42.3, 46.2)]);
W2('front_bedroom_stair', 'z', 34.9, 35.35, 16.7, 28.55, []);
W2('master_closet_bath', 'z', 12.0, 12.4, 15.55, 28.55, [D2(17.8, 20.2), D2(23.5, 26.0)]);
W2('closet_bath', 'x', 22.1, 22.5, 5.4, 12.0, []);
W2('closet_vanity', 'z', 5.2, 5.6, 15.55, 22.1, []);
W2('toilet_room', 'x', 18.0, 18.4, 0.45, 5.2, [D2(2.4, 4.6)]);
W2('shower_side', 'z', 4.6, 5.0, 25.4, 28.55, []);

// balustrades around the stair opening and the balcony over the foyer
railing(int2, 'f2_rail_balcony', 'x', 19.3, 26.45, 30.9, F2);
railing(int2, 'f2_rail_stair_w', 'z', 30.9, 14.6, 19.3, F2);
railing(int2, 'f2_rail_stair_e', 'z', 34.9, 14.6, 16.3, F2);

// hall bath: tub, toilet, white vanity with a beige quartz top and wide mirror
block('f2_bath_tub', M.porcelain, 32.3, 34.6, F2, F2 + 1.8, 0.45, 5.4, int2);
block('f2_bath_tub_basin', M.tubInner, 32.65, 34.25, F2 + 1.8, F2 + 1.82, 0.8, 5.05, int2);
skin(int2, 'f2_bath_tub_tile', M.showerTile, 2, 'x', 0.45, 1, 32.3, 34.6, F2, F2 + 7.0);
toilet(int2, 'f2_bath_toilet', 26.45, 2.2, 1, F2);
vanity(int2, 'f2_bath_vanity', 26.45, 28.3, 6.5, 10.5, F2, { top: M.beigeTop, mirror: true });

// master bath: toilet room, espresso double vanity with granite top and mirrors,
// tiled shower with sliding glass doors, freestanding tub at the window
toilet(int2, 'f2_master_toilet', 0.45, 16.6, 1, F2);
vanity(int2, 'f2_master_vanity', 0.45, 2.6, 18.5, 22.0, F2, { sinks: 2, cab: M.espresso, top: M.granite, mirror: true });
block('f2_master_shower_pan', M.porcelain, 0.45, 4.6, F2, F2 + 0.3, 25.4, 28.55, int2);
skin(int2, 'f2_master_shower_tile_w', M.showerTile, 2, 'z', 0.45, 1, 25.4, 28.55, F2, F2 + 7.2);
skin(int2, 'f2_master_shower_tile_s', M.showerTile, 2, 'x', 28.55, -1, 0.45, 4.6, F2, F2 + 7.2);
block('f2_master_shower_glass_a', M.pane, 0.45, 2.7, F2 + 0.3, F2 + 6.7, 25.36, 25.41, int2);
block('f2_master_shower_glass_b', M.pane, 2.35, 4.6, F2 + 0.3, F2 + 6.7, 25.43, 25.48, int2);
block('f2_master_shower_track', M.chrome, 0.45, 4.6, F2 + 6.7, F2 + 6.82, 25.34, 25.5, int2);
block('f2_master_shower_handle', M.chrome, 2.2, 2.3, F2 + 3.3, F2 + 4.6, 25.3, 25.34, int2);
const tubOuter = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.82, 1.9, 40), M.porcelain);
tubOuter.name = 'f2_master_tub';
tubOuter.scale.set(2.55, 1, 1.3);
tubOuter.position.set(8.8, F2 + 0.95, 26.95);
int2.add(tubOuter);
const tubIn = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.04, 40), M.tubInner);
tubIn.name = 'f2_master_tub_basin';
tubIn.scale.set(2.55, 1, 1.3);
tubIn.position.set(8.8, F2 + 1.91, 26.95);
int2.add(tubIn);

const L2 = F2 + 6.8;
label(int2, 'master_bedroom', 'Master Bedroom', '14\' × 17\'', 19.5, L2, 22.5);
label(int2, 'master_bath', 'Master Bath', '11\'7" × 10\'6"', 8.0, L2, 24.0, 0.85);
label(int2, 'walk_in_closet', 'Walk-in Closet', '6\' × 7\'', 8.8, L2, 18.8, 0.7);
label(int2, 'bedroom_rear', 'Bedroom', '11\'5" × 14\'', 20.5, L2, 6.5);
label(int2, 'hall_bath', 'Bath', '8\' × 5\'', 29.5, L2, 3.0, 0.7);
label(int2, 'bedroom_rear_east', 'Bedroom', '12\'3" × 11\'4"', 41.2, L2, 6.0);
label(int2, 'bedroom_front_east', 'Bedroom', '12\'4" × 12\'', 41.2, L2, 23.0);
label(int2, 'open_to_below', 'Open to foyer', '', 29.5, L2, 26.0, 0.75);
/* ======================================================================
 * BASEMENT — finished basement from the owner's SketchUp mock-up: utility
 * room under the family room, den (wood along the rear, carpet under the
 * living/dining rooms), storage room under the laundry/powder room.
 * No basement under the garage. Same plan grid (feet).
 * ==================================================================== */
const int0 = new THREE.Group();
int0.name = 'basement';
plan.add(int0);
const BF = -6.8;           // basement finished floor (8' ceilings under the first floor deck)
const BTOP = 1.3;          // top of foundation wall
const BASEMENT = [[0, 20.4, 0, 14.5], [20.4, 26.5, 0, 35], [26.5, 35.1, 0, 31], [35.1, 47.7, 2, 31]];
const inBasement = (x, z) => BASEMENT.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
// basement windows (in wells): north wall of the utility room, two on the east wall (survey)
const BWIN = [
  { face: 'N', at: 5.2 }, { face: 'E', at: 8.0 }, { face: 'E', at: 26.0 },
];
const BW = 2.5, BLO = -0.6, BHI = 0.9;

BASEMENT.forEach(([x0, x1, z0, z1], i) => block('b_slab_' + (i + 1), M.concrete, x0, x1, -7, BF - 0.1, z0, z1, int0));
floors(int0, 'b_floor_concrete', [[0.5, 9.5, 0.5, 14.0]], M.concrete, BF);
floors(int0, 'b_floor_wood', [[9.5, 34.7, 0.5, 14.3], [34.7, 47.2, 2.5, 14.5]], M.wood, BF);
floors(int0, 'b_floor_carpet', [[34.7, 47.2, 14.5, 30.5], [31.1, 34.7, 25, 30.5]], M.carpet, BF);
floors(int0, 'b_floor_tile', [[20.9, 30.7, 14.7, 30.5], [20.9, 26.0, 30.5, 34.5]], M.floorTile, BF);

// foundation walls: 6" concrete outside, with a finished drywall layer inside wherever the den is
function perim(name, axis, edge, dir, s0, s1, holes = [], fin = null) {
  const c = dir > 0 ? [edge, edge + 0.5] : [edge - 0.5, edge];
  wall(int0, 'b_' + name, axis, c[0], c[1], s0, s1, BF, BTOP, holes, { mat: M.concrete, base: [] });
  if (!fin) return;
  const d = dir > 0 ? [edge + 0.5, edge + 0.8] : [edge - 0.8, edge - 0.5];
  const fh = holes.filter(([a, b]) => b > fin[0] && a < fin[1]).map(([a, b, lo, hi]) => [a, b, lo, hi, 'raw']);
  wall(int0, 'b_' + name + '_finish', axis, d[0], d[1], fin[0], fin[1], BF, BTOP, fh, { base: [{ y: BF, side: dir > 0 ? 1 : -1 }] });
}
const bh = (face) => BWIN.filter((w) => w.face === face).map((w) => [w.at - BW / 2, w.at + BW / 2, BLO, BHI, true]);
perim('rear', 'x', 0, 1, 0, 35.1, bh('N'), [12.7, 34.6]);
perim('rear_jog', 'z', 35.1, -1, 0, 2.5);
perim('rear_dining', 'x', 2, 1, 34.6, 47.7, [], [35.1, 46.9]);
perim('east', 'z', 47.7, -1, 2, 31, bh('E'), [2.8, 30.2]);
perim('front', 'x', 31, -1, 26.5, 47.7, [], [31.1, 46.9]);
perim('front_jog', 'z', 26.5, -1, 31, 35);
perim('front_powder', 'x', 35, -1, 20.4, 26.5);
perim('garage_side', 'z', 20.4, 1, 14.5, 35);
perim('garage_rear', 'x', 14.5, -1, 0, 20.4, [], [12.7, 20.4]);
perim('west', 'z', 0, 1, 0, 14.5);

// partitions
const WB = (n, axis, c0, c1, s0, s1, holes) => wall(int0, 'b_wall_' + n, axis, c0, c1, s0, s1, BF, BTOP, holes);
const DB = (a, b) => [a, b, BF, BF + 6.8];
WB('utility_hall', 'z', 9.3, 9.7, 0.5, 14.0, [DB(10.2, 12.8)]);
WB('hall_den', 'z', 12.3, 12.7, 0.5, 14.0, [DB(10.2, 12.8)]);
WB('storage_den', 'x', 14.3, 14.7, 20.9, 31.1, [DB(27.6, 30.2)]);
WB('storage_stair', 'z', 30.7, 31.1, 14.7, 30.5, []);
WB('stair_den', 'z', 34.7, 35.1, 14.7, 25, []);
WB('stair_head', 'x', 14.3, 14.7, 31.1, 34.7, []);
// stair up to the first-floor hall (rises north, under the main stair)
stair(int0, 'b_stair', 31.1, 34.7, 25, 14.7, BF, F1, 14);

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
  }, { h: 640 });
  return tex;
}
const idoorTexL = interiorDoorTex(true), idoorTexR = interiorDoorTex(false);
M.idoorL = new THREE.MeshStandardMaterial({ name: 'interiordoor', color: 0xffffff, map: idoorTexL, roughness: 0.45 });
M.idoorR = new THREE.MeshStandardMaterial({ name: 'interiordoor', color: 0xffffff, map: idoorTexR, roughness: 0.45 });
addNormal(M.idoorL, idoorTexL, 2.5);
addNormal(M.idoorR, idoorTexR, 2.5);
M.idoorEdge = new THREE.MeshStandardMaterial({ name: 'interiordoor', color: 0xf1f1ee, roughness: 0.5 });
const interiorDoors = [];
/**
 * parent, name; axis/c0/c1 as in wall(); the opening runs a..b along the wall from lo to hi;
 * swing: +1 opens toward the c1 side, -1 toward c0; hinge: 'a' or 'b' end.
 */
function interiorDoor(parent, name, axis, c0, c1, a, b, lo, hi, swing, hinge) {
  const w = b - a - 0.06, h = hi - lo - 0.04, t = 0.12, m = (c0 + c1) / 2;
  // leaf extends along the pivot's +x; its +z face shows the knob on its right (the latch edge)
  const geo = new THREE.BoxGeometry(w, h, t);
  geo.translate(w / 2, h / 2, 0);
  const leaf = new THREE.Mesh(geo, [M.idoorEdge, M.idoorEdge, M.idoorEdge, M.idoorEdge, M.idoorR, M.idoorL]);
  leaf.name = name + '_leaf';
  leaf.castShadow = true; leaf.receiveShadow = true;
  const pivot = new THREE.Group();
  pivot.name = name + '_pivot';
  const s = hinge === 'a' ? a + 0.03 : b - 0.03;
  const yaw = axis === 'x' ? (hinge === 'a' ? 0 : Math.PI) : (hinge === 'a' ? -Math.PI / 2 : Math.PI / 2);
  if (axis === 'x') pivot.position.set(s, lo + 0.02, m); else pivot.position.set(m, lo + 0.02, s);
  pivot.rotation.y = yaw;
  pivot.add(leaf);
  parent.add(pivot);
  // which way is "open": the sign of the extra turn that moves the leaf toward the swing side
  const test = (sign) => {
    const ang = yaw + sign * Math.PI / 2;
    const dx = Math.cos(ang), dz = -Math.sin(ang);
    return (axis === 'x' ? dz : dx) * swing > 0;
  };
  const openSign = test(1) ? 1 : -1;
  const door = { name, pivot, leaf, closedYaw: yaw, openYaw: yaw + openSign * THREE.MathUtils.degToRad(95), t: 0, target: 0 };
  pivot.userData.door = door;
  leaf.userData.door = door;
  interiorDoors.push(door);
  return door;
}
// first floor (cased doorways in wall(): garage_side, laundry_foyer, powder_rear)
interiorDoor(int1, 'f1_door_garage', 'z', 20.2, 20.6, 18.8, 21.4, F1, 9.0, 1, 'a');
interiorDoor(int1, 'f1_door_laundry', 'z', 26.3, 26.7, 19.0, 21.8, F1, 9.0, -1, 'a');
interiorDoor(int1, 'f1_door_powder', 'x', 29.4, 29.8, 23.4, 25.6, F1, 9.0, -1, 'a');
// second floor (from the plan's arcs)
interiorDoor(int2, 'f2_door_rear_bedroom_w', 'z', 26.0, 26.45, 12.6, 14.9, F2, 18.0, -1, 'a');
interiorDoor(int2, 'f2_door_master', 'z', 26.0, 26.45, 16.8, 19.2, F2, 18.0, -1, 'b');
interiorDoor(int2, 'f2_door_hall_bath', 'x', 11.0, 11.4, 28.6, 31.0, F2, 18.0, -1, 'b');
interiorDoor(int2, 'f2_door_rear_bedroom_e', 'x', 11.7, 12.1, 35.4, 37.8, F2, 18.0, -1, 'a');
interiorDoor(int2, 'f2_door_front_bedroom', 'x', 16.3, 16.7, 35.4, 37.9, F2, 18.0, 1, 'a');
interiorDoor(int2, 'f2_door_master_closet', 'z', 12.0, 12.4, 17.8, 20.2, F2, 18.0, -1, 'a');
interiorDoor(int2, 'f2_door_master_bath', 'z', 12.0, 12.4, 23.5, 26.0, F2, 18.0, -1, 'a');
interiorDoor(int2, 'f2_door_toilet', 'x', 18.0, 18.4, 2.4, 4.6, F2, 18.0, -1, 'b');
// basement
interiorDoor(int0, 'b_door_utility', 'z', 9.3, 9.7, 10.2, 12.8, BF, BF + 6.8, -1, 'a');
interiorDoor(int0, 'b_door_den', 'z', 12.3, 12.7, 10.2, 12.8, BF, BF + 6.8, 1, 'a');
interiorDoor(int0, 'b_door_storage', 'x', 14.3, 14.7, 27.6, 30.2, BF, BF + 6.8, -1, 'b');

// front door: hinged on the west (knob on the east), swings in. The outside (in the shell) and the
// inside face (in the first-floor rooms) turn together about the same hinge line.
{
  root.updateMatrixWorld(true);
  const outer = root.getObjectByName('front_door'), inner = int1.getObjectByName('f1_entry_door');
  if (outer && inner) {
    const pOut = new THREE.Group(); pOut.name = 'front_door_pivot';
    pOut.position.set(-1.5, 0, 0);
    entry.add(pOut); pOut.updateMatrixWorld(true); pOut.attach(outer);
    const pIn = new THREE.Group(); pIn.name = 'f1_entry_door_pivot';
    pIn.position.set(28.5, 0, 31.0);
    int1.add(pIn); pIn.updateMatrixWorld(true); pIn.attach(inner);
    const d = { name: 'front_door', pivot: pOut, pivots: [pOut, pIn], leaf: outer, leaves: [outer, inner], closedYaw: 0, openYaw: THREE.MathUtils.degToRad(95), t: 0, target: 0 };
    outer.userData.door = inner.userData.door = d;
    interiorDoors.push(d);
  }
}
// rear patio door: a two-panel slider (Mike). The east panel is fixed on the outer track; the west
// panel runs on the inner track and slides open behind it.
{
  ['rear_french_door_glass', 'rear_french_door_sash'].forEach((n) => { const o = fd.getObjectByName(n); if (o) fd.remove(o); });
  const sliderTex = (handle) => canvasTex(256, (ctx, w, h) => {
    ctx.fillStyle = '#f7f6f2';
    ctx.fillRect(0, 0, w, h);
    const f = 18;
    ctx.clearRect(f, f, w - 2 * f, h - 2 * f - 10);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(f - 3, f - 3, w - 2 * f + 6, 3); ctx.fillRect(f - 3, f - 3, 3, h - 2 * f - 4);
    if (handle) { ctx.fillStyle = '#2a2826'; ctx.fillRect(5, h * 0.47, 8, h * 0.11); }
  }, { h: 640 });
  const mat = (handle) => new THREE.MeshStandardMaterial({ name: 'frenchdoor', color: 0xffffff, map: sliderTex(handle), alphaTest: 0.5, roughness: 0.45, side: THREE.DoubleSide });
  const panel = (name, x, z, m) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, 0, z);
    fd.add(g);
    plane(name + '_glass', M.glass, 2.95, 7.0, 0, 0, 0, g).userData.noAO = true;
    plane(name + '_frame', m, 3.05, 7.0, 0, 0, 0.02, g);
    return g;
  };
  // fd faces north: its local +x is west, local -z is indoors
  panel('rear_slider_fixed', -1.5, 0.075, mat(false));
  const run = panel('rear_slider_panel', 1.5, -0.06, mat(true));
  const glass = run.getObjectByName('rear_slider_panel_glass'), frame = run.getObjectByName('rear_slider_panel_frame');
  const d = { name: 'rear_slider', slide: true, pivot: run, leaf: frame, leaves: [frame, glass], closedX: 1.5, openX: -1.3, t: 0, target: 0 };
  frame.userData.door = glass.userData.door = d;
  interiorDoors.push(d);
  box('rear_slider_track', M.trim, 6.0, 0.08, 0.32, 0, -3.5, 0.0, fd);
}

// den: TV wall, leather loveseat, sectional facing the TV, treadmill, shelving, L-desk, mini-split
const leather = new THREE.MeshStandardMaterial({ name: 'leather', color: 0x3b2a22, roughness: 0.55 });
const fabric = new THREE.MeshStandardMaterial({ name: 'sofafabric', color: 0xbfa98a, roughness: 0.95 });
const deskWood = new THREE.MeshStandardMaterial({ name: 'deskwood', color: 0x8a7a4a, roughness: 0.6 });
block('b_den_tv', M.screen, 12.7, 12.82, BF + 2.8, BF + 5.3, 3.5, 8.0, int0);
block('b_den_tv_console', M.espresso, 12.8, 14.0, BF, BF + 1.8, 3.5, 8.0, int0);
block('b_loveseat_seat', leather, 14.6, 18.4, BF, BF + 1.5, 1.6, 3.8, int0);
block('b_loveseat_back', leather, 14.0, 19.0, BF, BF + 2.8, 0.85, 1.6, int0);
block('b_loveseat_arm_w', leather, 14.0, 14.6, BF, BF + 2.1, 1.6, 3.8, int0);
block('b_loveseat_arm_e', leather, 18.4, 19.0, BF, BF + 2.1, 1.6, 3.8, int0);
block('b_sectional_seat', fabric, 21.8, 24.6, BF, BF + 1.4, 2.5, 9.5, int0);
block('b_sectional_back', fabric, 24.6, 25.4, BF, BF + 2.7, 2.5, 9.5, int0);
block('b_sectional_chaise', fabric, 19.0, 21.8, BF, BF + 1.4, 7.3, 9.5, int0);
block('b_sectional_arm', fabric, 21.8, 25.4, BF, BF + 2.0, 1.9, 2.5, int0);
block('b_treadmill_deck', M.screen, 26.2, 32.4, BF, BF + 0.75, 1.6, 4.4, int0);
block('b_treadmill_belt', M.counter, 26.9, 32.2, BF + 0.75, BF + 0.8, 2.1, 3.9, int0);
block('b_treadmill_upright_n', M.screen, 26.3, 26.6, BF + 0.75, BF + 4.2, 1.7, 2.0, int0);
block('b_treadmill_upright_s', M.screen, 26.3, 26.6, BF + 0.75, BF + 4.2, 4.0, 4.3, int0);
block('b_treadmill_console', M.screen, 26.2, 27.0, BF + 4.2, BF + 4.8, 1.6, 4.4, int0);
block('b_minisplit', M.itrim, 29.5, 32.5, BF + 6.4, BF + 7.2, 0.8, 1.5, int0);
block('b_bookshelf', M.tread, 35.6, 37.8, BF, BF + 6.0, 2.85, 4.2, int0);
block('b_drawers', M.tread, 38.3, 40.7, BF, BF + 3.0, 2.85, 4.4, int0);
block('b_desk_top_a', deskWood, 42.6, 46.85, BF + 2.4, BF + 2.55, 2.85, 5.0, int0);
block('b_desk_top_b', deskWood, 44.8, 46.85, BF + 2.4, BF + 2.55, 5.0, 9.2, int0);
block('b_desk_panel_w', deskWood, 42.6, 42.75, BF, BF + 2.4, 2.85, 5.0, int0);
block('b_desk_panel_s', deskWood, 44.8, 46.85, BF, BF + 2.4, 9.05, 9.2, int0);
block('b_desk_return', deskWood, 44.8, 46.85, BF, BF + 2.4, 2.85, 5.0, int0);
// utility room: furnace, water heater, electrical panel
block('b_furnace', M.metal, 1.0, 3.6, BF, BF + 5.2, 7.0, 9.6, int0);
const wh = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 5.0, 28), M.porcelain);
wh.name = 'b_water_heater'; wh.position.set(2.3, BF + 2.5, 12.0); int0.add(wh);
block('b_electric_panel', M.metal, 0.5, 0.65, BF + 3.5, BF + 6.0, 3.0, 4.5, int0);
// storage room: two steel shelving racks
[[16.0, 22.0], [24.0, 29.5]].forEach(([z0, z1], r) => {
  [[z0, z0 + 0.12], [z1 - 0.12, z1]].forEach(([a, b], k) => {
    block(`b_rack_${r}_post_a${k}`, M.steel, 21.0, 21.12, BF, BF + 6, a, b, int0);
    block(`b_rack_${r}_post_b${k}`, M.steel, 22.48, 22.6, BF, BF + 6, a, b, int0);
  });
  [0.4, 2.2, 4.0, 5.8].forEach((y, k) => block(`b_rack_${r}_shelf_${k}`, M.steel, 21.0, 22.6, BF + y, BF + y + 0.08, z0, z1, int0));
});

const LB = BF + 6.8;
label(int0, 'b_utility', 'Utility Room', '', 4.8, LB, 5.0, 0.8);
label(int0, 'b_den', 'Den', '', 24.0, LB, 7.5);
label(int0, 'b_den_carpet', 'Den', '', 41.0, LB, 22.0);
label(int0, 'b_storage', 'Storage', '', 26.0, LB, 22.5, 0.85);
// the same windows seen from outside, low in the foundation
BWIN.forEach((w, i) => {
  const g = opening('basement_window_' + (i + 1), {
    face: w.face, plane: w.face === 'N' ? -0.08 : 47.78, at: w.at, y: (BLO + BHI) / 2,
  });
  glazing(g, 'basement_window_' + (i + 1), BW, BHI - BLO, 0, 0, 0, sashMat(2, 1, false, 1), true);
  casing(g, 'basement_window_' + (i + 1), BW, BHI - BLO, 0.25, false);
});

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
});
const grassBump = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 120);
}, { srgb: false });
const asphaltMap = canvasTex(512, (ctx, w, h) => {
  ctx.fillStyle = '#47484b';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(150,150,150,0.35)' : 'rgba(20,20,22,0.4)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  noise(ctx, w, h, 18);
});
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
});
const mulchMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#4a3121';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(120,80,50,0.6)' : 'rgba(30,18,10,0.6)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 2);
  }
});
const soilMap = canvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#6a5440';
  ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 30);
});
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
}, { h: 768 });
// black aluminium picket panel (alpha-cut), 4' tile
const picketMap = canvasTex(256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  for (let x = 0; x < w; x += w / 12) ctx.fillRect(x + 8, 0, 6, h);
});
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
});
const barkMap = canvasTex(128, (ctx, w, h) => {
  ctx.fillStyle = '#6b5b4c';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(30,22,16,${0.2 + Math.random() * 0.4})`;
    ctx.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h);
  }
  noise(ctx, w, h, 20);
});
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
  return under ? Math.min(y, -1.2) : y;
}
const lawn = gridMesh('site_lawn', S.grass, LOT.x0, LOT.x1, LOT.z0, LOT.z1, 0.5, siteY, GRASS_TILE, inBasement);   // open over the basement
lawn.userData.noCast = true;
skirtMesh('site_cut_edge', S.soil, rectRing(LOT.x0, LOT.x1, LOT.z0, LOT.z1, 0.5), siteY, () => -7, SOIL_TILE).userData.noCast = true;
gridMesh('site_base', S.soil, LOT.x0, LOT.x1, LOT.z0, LOT.z1, 50, () => -7, SOIL_TILE).userData.noCast = true;

/* ---- hardscape ----------------------------------------------------- */
drapeRect('site_driveway', S.asphalt, ASPHALT_TILE, -0.5, 20.5, 36.2, LOT.z1, 0.12, 0.5);
block('site_garage_apron', M.concrete, 2.2, 19.0, -1.2, 0.1, 35.0, 36.2, site);
drapeRect('site_front_walk', S.pavers, PAVER_TILE, 20.5, 32.7, 38.0, 42.5, 0.12, 0.4);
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
drapeRect('site_bed_east', S.mulch, MULCH_TILE, 47.85, 51.0, 10, 33, 0.05, 0.15);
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

/* ---- planting ------------------------------------------------------ */
// high-detail planting: grown trees, card-leaf shrubs (see foliage.js)
const FOL = createFoliage({ grade });
function kindOf(mat, name) {
  if (mat === S.boxwood) return 'boxwood';
  if (mat === S.arbor || mat === S.conifer) return 'arborvitae';
  if (mat === S.red) return 'flowers';
  if (mat === S.white) return 'bloom';
  if (/hosta/.test(name)) return 'hosta';
  if (/hydrangea/.test(name)) return 'hydrangea';
  return 'broad';
}
function blob(name, mat, x, y, z, sx, sy, sz, seed, parent = site) {
  const g = FOL.shrub(name, kindOf(mat, name), x, y, z, sx, sy, sz, seed);
  parent.add(g);
  return g;
}
function shrub(name, mat, x, z, r, h, seed) {
  return blob(name, mat, x, grade(x, z) + h * 0.45, z, r, h / 2, r, seed);
}
function tree(name, x, z, h, r, seed, kind = 'broad') {
  const g = FOL.tree(name, x, z, h, r, seed, kind);
  site.add(g);
  return g;
}
// trees: a red Japanese maple in the northeast back yard, the weeping tree in the front bed
tree('site_japanese_maple', 77, -35, 15, 7.5, 23, 'maple');
tree('site_tree_weeping', 44.5, 36.8, 8.5, 3.2, 61, 'weeping');
// tall arborvitae hedge along the west side of the driveway
for (let z = 22, i = 0; z <= 63; z += 2.2, i++) {
  blob(`site_hedge_${i}`, S.arbor, -10.2 + Math.sin(i * 1.7) * 0.3, grade(-10.2, z) + 4.2, z, 2.3, 4.6, 2.3, 100 + i);
}
// foundation planting
[34.4, 37.0, 39.6, 42.2].forEach((x, i) => shrub(`site_boxwood_front_${i}`, S.boxwood, x, 37.0, 1.2, 2.2, 200 + i));
[[26.4, 36.5], [33.6, 36.6]].forEach(([x, z], i) => blob(`site_cone_steps_${i}`, S.arbor, x, grade(x, z) + 1.8, z, 1.0, 2.0, 1.0, 210 + i));
for (let x = 34, i = 0; x <= 47; x += 1.6, i++) shrub(`site_flowers_front_${i}`, S.red, x, 38.4, 0.6, 0.8, 220 + i);
[[22.0, 36.6], [24.4, 36.6]].forEach(([x, z], i) => shrub(`site_boxwood_walk_${i}`, S.boxwood, x, z, 1.0, 1.8, 240 + i));
shrub('site_hydrangea_corner', S.leaf[1], 49.6, 34.2, 1.6, 3.0, 250);
[12.5, 17.5, 21.5, 30.5].forEach((z, i) => shrub(`site_boxwood_east_${i}`, S.boxwood, 49.3, z, 1.3, 2.6, 260 + i));
[[2.0, -1.6, 1.2, 3.0], [8.6, -1.6, 1.2, 3.2], [12.6, -1.6, 1.2, 3.0], [25.4, -1.6, 1.3, 3.2], [29.5, -1.6, 1.3, 3.4],
 [38.5, -1.8, 1.6, 3.8], [42, -1.9, 1.5, 3.4], [45.5, -1.7, 1.6, 4.2], [40.0, -6.5, 1.5, 3.4], [44.5, -8.0, 1.6, 3.8]]
  .forEach(([x, z, r, h], i) => shrub(`site_shrub_rear_${i}`, S.leaf[i % 4], x, z, r, h, 270 + i));
shrub('site_shrub_garage_sw', S.boxwood, -1.2, 33, 0.9, 3.0, 291);
[18, 28, 39, 50].forEach((x, i) => blob(`site_arborvitae_rear_${i}`, S.arbor, x, grade(x, -42.6) + 5.2, -42.6, 2.3, 5.6, 2.3, 400 + i));
for (let z = -6, i = 0; z <= 18; z += 3.5, i++) shrub(`site_hosta_west_${i}`, S.leaf[1], -9.6, z, 1.0, 1.6, 420 + i);
[16, 22, 28].forEach((z, i) => {
  shrub(`site_hydrangea_east_${i}`, S.leaf[0], 84, z, 2.3, 5, 300 + i);
  shrub(`site_hydrangea_east_bloom_${i}`, S.white, 84, z + 0.3, 1.9, 4.2, 310 + i).position.y += 0.9;
});

// corrugated window wells at the basement windows, gravel in the bottom
BWIN.forEach((w, i) => {
  const north = w.face === 'N';
  const cx = north ? w.at : 47.78, cz = north ? -0.08 : w.at;
  const gy = grade(north ? cx : cx + 1, north ? cz - 1 : cz);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.65, 28, 1, true, north ? Math.PI / 2 : 0, Math.PI), M.steel.clone());
  ring.material.side = DS;
  ring.name = 'site_window_well_' + (i + 1);
  ring.position.set(cx, gy - 0.475, cz);
  site.add(ring);
  const gravel = new THREE.Mesh(new THREE.CircleGeometry(1.85, 24, north ? 0 : -Math.PI / 2, Math.PI), M.concrete);
  gravel.name = 'site_window_well_gravel_' + (i + 1);
  gravel.rotation.x = -Math.PI / 2;
  gravel.position.set(cx, gy + 0.04, cz);
  site.add(gravel);
});

/* ---- shed: 10' (E-W) x 8' (N-S), 2' in from the west and rear lot lines; doors face south,
 * sided like the house (beige vinyl, white corner boards and trim) ------------------------- */
{
  const x0 = LOT.x0 + 2, x1 = x0 + 10, z0 = LOT.z0 + 2, z1 = z0 + 8;
  const by = grade((x0 + x1) / 2, (z0 + z1) / 2) + 0.45, wy = by + 7.0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
  block('site_shed_blocks', M.concrete, x0 + 0.3, x1 - 0.3, by - 1.0, by, z0 + 0.3, z1 - 0.3, site);
  block('site_shed_walls', M.siding, x0, x1, by, wy, z0, z1, site);
  gableRoof('site_shed_roof', {
    parent: site, axis: 'x', uL: z0, yL: wy, uH: z1, yH: wy, pitchL: 6 / 12, oh: 0.6,
    range: [x0 - 0.5, x1 + 0.5], rakes: { L: [true, true], H: [true, true] },
  });
  gablePanel('site_shed_gable_w', 'x', x0, -1, [[z0, wy], [zc, wy + 2.0], [z1, wy]], M.siding, 0.3, site);
  gablePanel('site_shed_gable_e', 'x', x1, 1, [[z0, wy], [zc, wy + 2.0], [z1, wy]], M.siding, 0.3, site);
  [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z], i) =>
    block(`site_shed_corner_${i}`, M.trim, x - 0.22, x + 0.22, by, wy, z - 0.22, z + 0.22, site));
  block('site_shed_door_l', M.leafL, xc - 1.8, xc, by + 0.1, by + 6.3, z1 + 0.02, z1 + 0.12, site);
  block('site_shed_door_r', M.leafR, xc, xc + 1.8, by + 0.1, by + 6.3, z1 + 0.02, z1 + 0.12, site);
  block('site_shed_door_head', M.trim, xc - 2.15, xc + 2.15, by + 6.3, by + 6.75, z1 + 0.01, z1 + 0.16, site);
  block('site_shed_door_jamb_w', M.trim, xc - 2.15, xc - 1.8, by, by + 6.3, z1 + 0.01, z1 + 0.16, site);
  block('site_shed_door_jamb_e', M.trim, xc + 1.8, xc + 2.15, by, by + 6.3, z1 + 0.01, z1 + 0.16, site);
  drapeRect('site_shed_pad', S.slab, CONCRETE_TILE, x0 + 1, x1 - 1, z1, z1 + 2.5, 0.1, 0.4);
}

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
  [int1, int2, extCeil].forEach((g) => g.traverse((o) => {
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
function setView(v) {
  const [ext, f1, f2, b] = VIEWS[v] || VIEWS.exterior;
  root.visible = ext;
  int0.visible = b;
  int1.visible = f1;
  int2.visible = f2;
  seenThroughWindows(ext);
  viewButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
}
viewButtons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
setView('exterior');
atmosphere.setInteriorGlow(interiorGlow);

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
