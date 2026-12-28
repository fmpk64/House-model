// Exterior styles: the same house in three sets of siding, trim, window, shutter and door colors.
// "current" is the house as it stands and changes nothing. The other styles list a color per part;
// a part that a style leaves out keeps its own color, and shutter: null takes the shutters off.
// 'wood:' and 'garage:' repaint the texture instead of tinting it. To change a look, edit the hex values here.
import * as THREE from 'three';

export const STYLES = [
  { id: 'current', label: 'Beige & green', note: 'Beige siding, green shutters and a teal door, as the house is today', dots: ['#d5ccc2', '#32524f', '#2f5c5e'] },
  { id: 'mid', label: 'Slate blue', note: 'Mid-range: slate blue siding, white trim, charcoal shutters, stained wood door', dots: ['#66737f', '#f0eee7', '#7a4527'],
    parts: { siding: '#66737f', shutter: '#36393d', door: 'wood:#7a4527' } },
  // roof: the shingle texture darkened as much as the Unreal model's charcoal roof is
  { id: 'high', label: 'White & black', note: 'High-end: white siding, black windows and garage door, charcoal roof, natural wood door, no shutters', dots: ['#efeeea', '#1c1d1f', '#946a44'],
    parts: { siding: '#efeeea', window: '#1c1d1f', shutter: null, door: 'wood:#946a44', garage: 'garage:#232527', gutter: '#1f2022', roof: '#55585a', lantern: '#141415' } },
];

/* Which materials make up each part (by material name). */
const PART = {
  siding: 'siding', trim: 'trim', soffit: 'soffit', sash_vinyl: 'window', frenchdoor: 'window',
  shutter: 'shutter', frontdoor: 'door', garagedoor: 'garage', gutter: 'gutter', shingle: 'roof', ridgecap: 'roof', lanternmetal: 'lantern',
};
/* Average color of each painted texture (linear light), for texture sets A and B. The styles tint the
 * texture by wanted color / average, so siding laps and louvers keep their shading. */
const AVERAGE = {
  siding: [[0.669, 0.597, 0.438], [0.630, 0.576, 0.453]],
  trim: [[0.871, 0.857, 0.805], [0.841, 0.816, 0.757]],
  shutter: [[0.025, 0.070, 0.059], [0.024, 0.066, 0.059]],
  door: [[0.033, 0.120, 0.125], [0.031, 0.111, 0.120]],
  roof: [[0.207, 0.222, 0.216], [0.173, 0.186, 0.187]],
  garage: [[0.808, 0.796, 0.743], [0.801, 0.780, 0.717]],
};

/* A stained six-panel door laid out like the painted one (door_map), with vertical grain. */
const woodDoors = new Map();
function woodDoor(hex) {
  if (woodDoors.has(hex)) return woodDoors.get(hex);
  const w = 256, h = 576, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  let seed = 11;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const grain = (x, y, gw, gh, shade) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, gw, gh); ctx.clip();
    ctx.fillStyle = hex; ctx.fillRect(x, y, gw, gh);
    ctx.fillStyle = shade; ctx.fillRect(x, y, gw, gh);
    for (let i = 0; i < gw * 1.1; i++) {
      ctx.strokeStyle = rnd() < 0.6 ? `rgba(48,24,8,${0.05 + rnd() * 0.16})` : `rgba(255,214,160,${0.03 + rnd() * 0.09})`;
      ctx.lineWidth = 0.6 + rnd() * 1.6;
      const gx = x + rnd() * gw, y0 = y + rnd() * gh * 0.5 - gh * 0.25, bend = (rnd() - 0.5) * 6;
      ctx.beginPath(); ctx.moveTo(gx, y0); ctx.quadraticCurveTo(gx + bend, y0 + gh * 0.5, gx, y0 + gh * (0.6 + rnd())); ctx.stroke();
    }
    ctx.restore();
  };
  grain(0, 0, w, h, 'rgba(0,0,0,0)');
  const m = 30, gap = 26, pw = (w - 2 * m - gap) / 2;
  for (const [y, ph] of [[40, 120], [190, 200], [420, 120]]) for (const x of [m, m + pw + gap]) {
    grain(x, y, pw, ph, 'rgba(255,225,180,0.07)');
    ctx.fillStyle = 'rgba(255,230,190,0.28)'; ctx.fillRect(x, y, pw, 3); ctx.fillRect(x, y, 3, ph);
    ctx.fillStyle = 'rgba(25,10,2,0.5)'; ctx.fillRect(x, y + ph - 3, pw, 3); ctx.fillRect(x + pw - 3, y, 3, ph);
  }
  ctx.fillStyle = '#1d1c1b';
  ctx.beginPath(); ctx.arc(w - 34, 322, 9, 0, Math.PI * 2); ctx.fill();
  const t = colorTexture(c);
  woodDoors.set(hex, t);
  return t;
}
function colorTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
/* The garage door in a dark color, laid out like the painted one (garage_map). Tinting that one
 * would darken its row of windows too. */
const garageDoors = new Map();
function garageDoor(hex) {
  if (garageDoors.has(hex)) return garageDoors.get(hex);
  const w = 1024, h = 512, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d'), rh = h / 4, cw = w / 8;
  ctx.fillStyle = hex; ctx.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) {
    const y = r * rh;
    for (let k = 0; k < 8; k++) {
      const x = k * cw;
      if (r === 0) {
        const g = ctx.createLinearGradient(0, y + 36, 0, y + rh - 34);
        g.addColorStop(0, '#a3b8bf'); g.addColorStop(0.5, '#5f7882'); g.addColorStop(1, '#3a4f58');
        ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x + 12, y + 30, cw - 24, rh - 58);
        ctx.fillStyle = g; ctx.fillRect(x + 18, y + 36, cw - 36, rh - 70);
      } else {
        const px = x + 12, py = y + 16, pw = cw - 24, ph = rh - 34;
        ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(px, py, pw, 3); ctx.fillRect(px, py, 3, ph);
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(px, py + ph - 3, pw, 3); ctx.fillRect(px + pw - 3, py, 3, ph);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, y + rh - 3, w, 3);
  }
  const t = colorTexture(c);
  garageDoors.set(hex, t);
  return t;
}
const REPAINT = { wood: woodDoor, garage: garageDoor };

/**
 * groups: the scene groups that hold our house and shed (not the neighbors, whose materials share
 * these names). weather: weather.js's effects, which darken wet surfaces. Call once every material exists. Returns { apply(id), texturesSwitched(useB) }.
 */
export function createStyles(groups, weather) {
  const mats = new Map(), shutters = [];
  for (const g of groups) g.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.name === 'shutter') shutters.push(o);
    // rooms seen from outside wear darker copies; their own material waits in userData
    for (const m of [o.material, o.userData.ownMaterial].flat()) {
      if (!m || mats.has(m) || !PART[m.name] || m.userData.indoors) continue;
      const own = o.userData.ownMaterial;
      mats.set(m, { part: PART[m.name], color: weather.dryColor(m).clone(), map: m.map, dim: own && own !== m && !Array.isArray(own) ? 0.5 : 1 });
    }
  });
  let current = STYLES[0], set = 0;
  function apply(id) {
    current = STYLES.find((s) => s.id === id) || STYLES[0];
    for (const [m, was] of mats) { paint(m, was); weather.recolored(m); }
    const bare = !!current.parts && current.parts.shutter === null;
    shutters.forEach((o) => { o.visible = !bare; });
    return current;
  }
  function paint(m, was) {
    const want = current.parts && current.parts[was.part];
    m.color.copy(was.color);
    m.map = was.map;
    if (!want) return;
    const [, kind, hex] = /^(?:(\w+):)?(.+)$/.exec(want);
    if (kind && was.map) { m.map = REPAINT[kind](hex); m.color.setScalar(was.dim); return; }
    m.color.set(hex);
    const avg = was.map && AVERAGE[was.part];
    if (avg) { const [r, g, b] = avg[set]; m.color.r /= r; m.color.g /= g; m.color.b /= b; }
    m.color.multiplyScalar(was.dim);
  }
  // the texture switcher (texstore.js) has just put its own maps back on every material
  function texturesSwitched(useB) {
    set = useB ? 1 : 0;
    for (const [m, was] of mats) if (was.map) was.map = m.map;
    apply(current.id);
  }
  return { apply, texturesSwitched };
}
