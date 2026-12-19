// Sky chart for the panel: a fisheye view of the whole sky (zenith in the middle, horizon at
// the rim, north up), with the day's sun path and hour marks, the sun now, the moon now (drawn
// with its phase), and the house's outline turned to its true bearing.
import { phaseIconPath } from './moon.js';

const NS = 'http://www.w3.org/2000/svg';
const RAD = Math.PI / 180;

export function drawSkyChart(svg, { path, sun, moon, houseBearing }) {
  const S = 200, C = S / 2, R = 84;
  const P = (az, el) => { const r = (R * (90 - Math.max(el, 0))) / 90; return [C + r * Math.sin(az * RAD), C - r * Math.cos(az * RAD)]; };
  const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const day = sun.elevation > 0;
  el('circle', { cx: C, cy: C, r: R, fill: day ? '#cfe2f3' : '#18243a', stroke: '#1a1915', 'stroke-opacity': 0.35 });
  for (const a of [30, 60]) el('circle', { cx: C, cy: C, r: (R * (90 - a)) / 90, fill: 'none', stroke: day ? '#1a1915' : '#c9d3e6', 'stroke-opacity': 0.18 });
  for (let az = 0; az < 360; az += 45) { const [x, y] = P(az, 0); el('line', { x1: C, y1: C, x2: x, y2: y, stroke: day ? '#1a1915' : '#c9d3e6', 'stroke-opacity': 0.1 }); }
  for (const [t, az] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) {
    const [x, y] = [C + (R + 9) * Math.sin(az * RAD), C - (R + 9) * Math.cos(az * RAD)];
    el('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 10, 'font-weight': 700, fill: '#1a1915' }).textContent = t;
  }
  // the house, rear wall toward its true bearing
  const g = el('g', { transform: `translate(${C} ${C}) rotate(${houseBearing})` });
  el('rect', { x: -9, y: -6.6, width: 18, height: 13.2, fill: '#efe7d2', stroke: '#1a1915', 'stroke-width': 0.8 }, g);
  el('rect', { x: -9, y: 5.2, width: 18, height: 1.6, fill: '#1a1915' }, g);   // front (street) side
  // sun path: segments above the horizon
  let d = '', pen = false;
  for (const p of path) {
    if (p.elevation <= 0) { pen = false; continue; }
    const [x, y] = P(p.azimuth, p.elevation);
    d += `${pen ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    pen = true;
  }
  if (d) el('path', { d, fill: 'none', stroke: '#e8920e', 'stroke-width': 2, 'stroke-linecap': 'round' });
  for (const p of path) {
    if (p.elevation <= 0 || p.minutes % 120 !== 0) continue;
    const [x, y] = P(p.azimuth, p.elevation);
    el('circle', { cx: x, cy: y, r: 1.8, fill: '#e8920e' });
    const h = p.minutes / 60;
    el('text', { x: x + 4, y: y - 4, 'font-size': 7.5, fill: day ? '#5a3d06' : '#f3d9a6' }).textContent = `${((h + 11) % 12) + 1}${h < 12 ? 'a' : 'p'}`;
  }
  // moon
  if (moon.elevation > 0) {
    const [x, y] = P(moon.azimuth, moon.elevation);
    const mg = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
    el('circle', { r: 6.5, fill: '#3b4252', stroke: '#9aa3b5', 'stroke-width': 0.6 }, mg);
    el('path', { d: phaseIconPath(moon.fraction, 6.5), fill: '#f4f1e6', transform: moon.waxing ? '' : 'scale(-1,1)' }, mg);
  }
  // sun now
  if (sun.elevation > -0.83) {
    const [x, y] = P(sun.azimuth, sun.elevation);
    el('circle', { cx: x, cy: y, r: 7, fill: '#ffd34d', stroke: '#c97a00', 'stroke-width': 1.5 });
  }
}

export function moonIcon(svg, moon) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('transform', 'translate(12 12)');
  const c = document.createElementNS(NS, 'circle');
  c.setAttribute('r', 10); c.setAttribute('fill', '#3b4252'); c.setAttribute('stroke', '#9aa3b5');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', phaseIconPath(moon.fraction, 10)); p.setAttribute('fill', '#f4f1e6');
  if (!moon.waxing) p.setAttribute('transform', 'scale(-1,1)');
  g.append(c, p);
  svg.appendChild(g);
}
