// The Moon: position and phase for a place and instant, plus the moon in the 3D sky and the
// day's sun path drawn as an arc over the house.
//
// Position: Meeus' low-precision lunar theory (the main periodic terms of longitude, latitude
// and distance; ~0.2° in position), corrected for topocentric parallax (up to ~1° at the
// horizon) and atmospheric refraction. Phase: the Sun–Moon elongation seen from Earth, giving
// the illuminated fraction and whether it is waxing or waning. In 3D the moon sphere is lit
// from the true sun direction, so its terminator and bright limb come out right by themselves.
import * as THREE from 'three';

const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const E = 23.4397 * RAD;                          // obliquity of the ecliptic (J2000)
const mod = (a, n) => ((a % n) + n) % n;

function eclToEq(l, b) {
  return {
    ra: Math.atan2(Math.sin(l) * Math.cos(E) - Math.tan(b) * Math.sin(E), Math.cos(l)),
    dec: Math.asin(Math.sin(b) * Math.cos(E) + Math.cos(b) * Math.sin(E) * Math.sin(l)),
  };
}
function moonCoords(d) {                          // d: days since J2000.0
  const Lp = RAD * (218.316 + 13.176396 * d);     // mean longitude
  const Mp = RAD * (134.963 + 13.064993 * d);     // mean anomaly
  const F = RAD * (93.272 + 13.22935 * d);        // argument of latitude
  const D = RAD * (297.850 + 12.190749 * d);      // mean elongation
  const M = RAD * (357.529 + 0.98560028 * d);     // sun's mean anomaly
  const l = Lp + RAD * (6.289 * Math.sin(Mp) + 1.274 * Math.sin(2 * D - Mp) + 0.658 * Math.sin(2 * D)
    + 0.214 * Math.sin(2 * Mp) - 0.186 * Math.sin(M) - 0.114 * Math.sin(2 * F)
    + 0.059 * Math.sin(2 * D - 2 * Mp) + 0.057 * Math.sin(2 * D - M - Mp) + 0.053 * Math.sin(2 * D + Mp));
  const b = RAD * (5.128 * Math.sin(F) + 0.281 * Math.sin(Mp + F) + 0.278 * Math.sin(Mp - F) + 0.173 * Math.sin(2 * D - F));
  const dist = 385001 - 20905 * Math.cos(Mp) - 3699 * Math.cos(2 * D - Mp) - 2956 * Math.cos(2 * D) - 570 * Math.cos(2 * Mp);
  return { ...eclToEq(l, b), dist };
}
function sunCoords(d) {
  const M = RAD * (357.5291 + 0.98560028 * d);
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + RAD * 102.9372 + Math.PI;
  return { ...eclToEq(L, 0), dist: 149598000 };
}

/** Moon at a UTC instant. Degrees; azimuth clockwise from true north. */
export function moonPosition(utcMs, lat, lon) {
  const d = utcMs / 86400000 - 0.5 + 2440588 - 2451545;
  const c = moonCoords(d), s = sunCoords(d);
  const phi = lat * RAD;
  const H = RAD * (280.16 + 360.9856235 * d) + lon * RAD - c.ra;     // local hour angle
  let h = Math.asin(Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi));   // from south
  h -= Math.asin((6378.14 / c.dist) * Math.cos(h));                   // parallax: seen from the surface, not the centre
  let el = h * DEG;
  if (el > -1) el += 1.02 / Math.tan((el + 10.3 / (el + 5.11)) * RAD) / 60;   // refraction (Bennett)
  // phase
  const psi = Math.acos(Math.sin(s.dec) * Math.sin(c.dec) + Math.cos(s.dec) * Math.cos(c.dec) * Math.cos(s.ra - c.ra));
  const inc = Math.atan2(s.dist * Math.sin(psi), c.dist - s.dist * Math.cos(psi));
  const angle = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - c.ra),
    Math.sin(s.dec) * Math.cos(c.dec) - Math.cos(s.dec) * Math.sin(c.dec) * Math.cos(s.ra - c.ra));
  const fraction = (1 + Math.cos(inc)) / 2;
  const phase = 0.5 + (0.5 * inc * (angle < 0 ? -1 : 1)) / Math.PI;   // 0 new, 0.25 first quarter, 0.5 full, 0.75 last
  return { azimuth: mod(az * DEG + 180, 360), elevation: el, distance: c.dist, fraction, phase, waxing: phase < 0.5 };
}

export function phaseName(phase) {
  const p = mod(phase, 1);
  if (p < 0.02 || p > 0.98) return 'New moon';
  if (p < 0.235) return 'Waxing crescent';
  if (p < 0.265) return 'First quarter';
  if (p < 0.485) return 'Waxing gibbous';
  if (p < 0.515) return 'Full moon';
  if (p < 0.735) return 'Waning gibbous';
  if (p < 0.765) return 'Last quarter';
  return 'Waning crescent';
}

/** Moonrise / moonset on a local calendar day (minutes after local midnight, or null). */
export function moonTimes(toUTC, y, mo, d, lat, lon) {
  const h0 = 0.125;                                 // upper limb on the horizon, refraction included
  let rise = null, set = null;
  let prev = moonPosition(toUTC(y, mo, d, 0), lat, lon).elevation - h0;
  for (let m = 10; m <= 1440; m += 10) {
    const cur = moonPosition(toUTC(y, mo, d, m), lat, lon).elevation - h0;
    if (prev < 0 && cur >= 0 && rise == null) rise = m - 10 + (10 * -prev) / (cur - prev);
    if (prev >= 0 && cur < 0 && set == null) set = m - 10 + (10 * prev) / (prev - cur);
    prev = cur;
  }
  return { rise, set };
}

/** SVG path for the lit part of a phase icon of radius r centred on 0,0, lit on the right
 *  (waxing, as seen from the northern hemisphere); mirror it for a waning moon. */
export function phaseIconPath(fraction, r) {
  const k = Math.abs(1 - 2 * fraction) * r;
  const sweep = fraction > 0.5 ? 1 : 0;
  return `M0,${-r} A${r},${r} 0 0 1 0,${r} A${k.toFixed(2)},${r} 0 0 ${sweep} 0,${-r} Z`;
}

/* ---- 3D: the moon in the sky ------------------------------------------- */
export function createMoon(scene) {
  // a procedural near side: grey highlands, darker maria, a few bright rayed craters
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b9b6ae';
  ctx.fillRect(0, 0, 512, 256);
  let seed = 7;
  const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // maria on the near side (u 0.25..0.75 faces us); rough real layout
  const maria = [[0.42, 0.32, 0.07], [0.47, 0.42, 0.06], [0.52, 0.36, 0.05], [0.37, 0.45, 0.09], [0.44, 0.58, 0.06],
    [0.55, 0.52, 0.05], [0.6, 0.4, 0.035], [0.33, 0.6, 0.05], [0.5, 0.65, 0.04], [0.4, 0.3, 0.05]];
  for (const [u, v, r] of maria) for (let k = 0; k < 6; k++) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(70,70,74,0.55)'); g.addColorStop(1, 'rgba(70,70,74,0)');
    ctx.save(); ctx.translate((u + (R() - 0.5) * r) * 512, (v + (R() - 0.5) * r) * 256); ctx.scale(r * 512 * (0.6 + R() * 0.6), r * 256 * 2 * (0.6 + R() * 0.6));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  for (let i = 0; i < 260; i++) {
    const x = R() * 512, y = 20 + R() * 216, r = 1 + R() * R() * 7;
    ctx.fillStyle = `rgba(${R() < 0.5 ? '60,60,60' : '235,232,225'},${0.15 + R() * 0.3})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.userData.texName = 'moon';
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, gain: { value: 1 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sunDir; uniform float gain; varying vec2 vUv; varying vec3 vN;
      void main(){
        vec3 alb = texture2D(map, vUv).rgb;
        float lit = smoothstep(-0.04, 0.12, dot(normalize(vN), sunDir));   // lunar regolith: flat, sharp terminator
        float earthshine = 0.025;
        gl_FragColor = vec4(alb * (lit + earthshine) * gain, 1.0);
      }`,
    transparent: true, depthWrite: false, fog: false, toneMapped: true,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
  mesh.name = 'moon';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  mesh.userData.noAO = true;
  scene.add(mesh);
  const DIST = 900;                     // metres from the eye: inside the sky box, beyond the haze
  const SIZE = 2.0;                     // drawn at 2x its true 0.52° so the phase reads on a phone
  const tmp = new THREE.Vector3();
  return {
    mesh,
    /** dir: unit vector to the moon (world); sunDir: unit vector to the sun; gain: brightness */
    update(camera, dir, sunDir, gain) {
      mesh.visible = gain > 0.002 && dir.y > -0.02;
      camera.getWorldPosition(tmp);
      mesh.position.copy(tmp).addScaledVector(dir, DIST);
      mesh.scale.setScalar(DIST * Math.tan((0.2605 * SIZE) * RAD));
      mesh.lookAt(tmp);                 // near side toward us
      mat.uniforms.sunDir.value.copy(sunDir);
      mat.uniforms.gain.value = gain;
    },
  };
}

/* ---- 3D: the day's sun path as an arc over the house -------------------- */
export function createSunPath(parent, centre, radius) {
  const group = new THREE.Group();
  group.name = 'sun_path';
  group.visible = false;
  parent.add(group);
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.85, fog: false, toneMapped: false, depthWrite: false });
  const nowMat = new THREE.MeshBasicMaterial({ color: 0xfff1b0, fog: false, toneMapped: false });
  const now = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 12), nowMat);
  now.name = 'sun_path_now';
  group.add(now);
  let arc = null;
  const labels = [];
  const label = (text) => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    const x = c.getContext('2d');
    x.font = '600 34px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,0.55)'; x.strokeText(text, 64, 32);
    x.fillStyle = '#fff'; x.fillText(text, 64, 32);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, toneMapped: false, depthWrite: false, transparent: true }));
    s.scale.set(16, 8, 1);
    return s;
  };
  const at = (dir) => new THREE.Vector3(centre.x, centre.y, centre.z).addScaledVector(dir, radius);
  return {
    group,
    /** pts: [{ dir, minutes }] through the day (above the horizon only); nowDir or null */
    setPath(pts) {
      if (arc) { group.remove(arc); arc.geometry.dispose(); arc = null; }
      labels.forEach((l) => { group.remove(l); if (l.isSprite) { l.material.map.dispose(); l.material.dispose(); } else l.geometry.dispose(); });
      labels.length = 0;
      const up = pts.filter((p) => p.dir.y > -0.01);
      if (up.length < 2) return;
      const curve = new THREE.CatmullRomCurve3(up.map((p) => at(p.dir)));
      arc = new THREE.Mesh(new THREE.TubeGeometry(curve, up.length * 2, 0.45, 6, false), arcMat);
      arc.name = 'sun_path_arc';
      group.add(arc);
      for (const p of up) {
        if (p.minutes % 60 !== 0) continue;
        const h = p.minutes / 60;
        if (h % 2 !== 0 && up.length < 60) continue;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 6), arcMat);
        dot.position.copy(at(p.dir));
        const l = label(`${((h + 11) % 12) + 1} ${h < 12 ? 'AM' : 'PM'}`);
        l.position.copy(at(p.dir)).add(new THREE.Vector3(0, 6, 0));
        group.add(dot, l);
        labels.push(l, dot);
      }
    },
    setNow(dir) {
      now.visible = !!dir && dir.y > -0.01;
      if (now.visible) now.position.copy(at(dir));
    },
  };
}
