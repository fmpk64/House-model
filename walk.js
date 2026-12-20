// First-person walk: a 5.5' eye height over the ground, floors, steps and stairs, blocked by walls,
// fences, glass and the neighbours' houses; doors can be walked through.
// Keyboard: WASD / arrow keys to walk, Shift to run, drag to look, Esc to stop.
// Touch: the stick (bottom left) to walk, drag anywhere else to look.
// Works in plan feet (X east, Z south) and converts to the scene's metres through `plan`.
import * as THREE from 'three';

const EYE = 5.5;          // ft above the floor you stand on (Mike: 6 felt high; 5.5)
const STEP = 1.6;         // highest step you can walk up, ft
const RADIUS = 1.1;       // body radius for walls, ft
const WALK = 4.6, RUN = 13;   // ft/s
const DOOR_MATS = /^(frontdoor|frenchdoor|doorleaf|doorleaf_r|garagedoor|sidelight)$/;
const SKIP_MATS = /^(lawn|neighbourlawn|soil|leaves|leaves_\d|mapleleaves|smallleaves|needles|arborvitae|boxwood|conifer|redflowers|whiteflowers|hydrangea|flowers|twigs|grassblades|foliagecore|christmas_bulb|wire|aluminiumwire|mulch)$/;

export function createWalk({ stage, camera, controls, plan, groundAt, roots, hud, onChange }) {
  const FT = plan.scale.x;
  let active = false;
  let pos = new THREE.Vector3();      // feet position, plan ft
  let vy = 0, yaw = 0, pitch = 0;
  const keys = new Set();
  const stick = { x: 0, y: 0, id: null };
  let saved = null;

  /* ---- what you stand on and bump into ---- */
  let meshes = null;
  function collect() {
    meshes = [];
    for (const r of roots) r.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSprite || o.isPoints) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const name = (m && m.name) || '';
      if (SKIP_MATS.test(name) || /^(site_lawn|site_base|site_cut_edge|surrounding_ground|label|moon|sun_path|pool_sun_map|neighbour_shadow|verge_)/.test(o.name) || /^foundation_(family|laundry_wing|kitchen_foyer|living_dining)$/.test(o.name)) return;   // solid foundation blocks: the basement is inside them
      if (m && m.blending === THREE.AdditiveBlending) return;
      const door = DOOR_MATS.test(name) || (/door/.test(o.name) && /glass/.test(name));
      o.updateWorldMatrix(true, false);
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const sph = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);
      meshes.push({ o, door, c: plan.worldToLocal(sph.center.clone()), r: sph.radius / FT });
    });
  }
  // only what is near you is tested (refreshed each frame)
  let near = [];
  function gather() {
    near = meshes.filter((m) => Math.hypot(m.c.x - pos.x, m.c.z - pos.z) < m.r + 30 && Math.abs(m.c.y - pos.y) < m.r + 30);
  }
  const visible = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const ray = new THREE.Raycaster();
  const _o = new THREE.Vector3(), _d = new THREE.Vector3();
  const toWorld = (v) => plan.localToWorld(v.clone());
  let lastHit = null;
  function cast(originFt, dirPlan, farFt, walls) {
    _o.copy(toWorld(originFt));
    _d.copy(dirPlan).normalize();
    ray.set(_o, _d);
    ray.near = 0; ray.far = farFt * FT;
    let best = null;
    for (const { o, door } of near) {
      if (walls && door) continue;
      if (!visible(o)) continue;
      const hits = ray.intersectObject(o, false);
      if (hits.length && (!best || hits[0].distance < best.distance)) best = hits[0];
    }
    lastHit = best;
    return best ? best.distance / FT : null;
  }
  const inBasement = (o) => { for (let p = o; p; p = p.parent) if (p.name === 'basement') return true; return false; };
  // Outdoors and upstairs you never sink below the ground; the basement (and its stair) is the
  // one place under it, and there the ground is ignored.
  function supportAt(x, z, fromY) {
    const g = groundAt(x, z);
    const below = fromY < g - 0.5;
    const top = (below ? fromY : Math.max(fromY, g)) + STEP;
    const d = cast(new THREE.Vector3(x, top, z), new THREE.Vector3(0, -1, 0), top - (below ? fromY : g) + 14, false);
    if (d == null) return below ? fromY : g;
    return below || inBasement(lastHit.object) ? top - d : Math.max(g, top - d);
  }
  // where you land when dropped in at (x, z): the highest surface up to 3.5' above the ground, which
  // indoors is the first floor (not the soil under it, which put the eye 2' too low; not a counter)
  const landAt = (x, z, fromY) => supportAt(x, z, fromY ?? groundAt(x, z) + 1.9);
  function blocked(from, dx, dz) {
    const L = Math.hypot(dx, dz);
    if (L < 1e-6) return false;
    const dir = new THREE.Vector3(dx, 0, dz);
    for (const h of [STEP + 0.3, 3.2, 5.4]) {
      const d = cast(new THREE.Vector3(from.x, from.y + h, from.z), dir, L + RADIUS, true);
      if (d != null) return true;
    }
    return false;
  }

  /* ---- input ---- */
  const typing = (e) => /^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '');
  const onKey = (e) => {
    if (!active || typing(e)) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { exit(); return; }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      if (e.type === 'keydown') keys.add(k); else keys.delete(k);
      e.preventDefault();
    }
  };
  let drag = null;
  const onDown = (e) => {
    if (!active) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  };
  const onMove = (e) => {
    if (!active || !drag || e.pointerId !== drag.id) return;
    const k = e.pointerType === 'touch' ? 0.0055 : 0.0042;
    yaw -= (e.clientX - drag.x) * k;
    pitch = THREE.MathUtils.clamp(pitch - (e.clientY - drag.y) * k, -1.35, 1.35);
    drag.x = e.clientX; drag.y = e.clientY;
  };
  const onUp = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  stage.addEventListener('pointerdown', onDown);
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointercancel', onUp);
  window.addEventListener('blur', () => keys.clear());

  // on-screen stick
  if (hud.stick) {
    const base = hud.stick, knob = hud.knob;
    const R = () => base.clientWidth / 2;
    const set = (e) => {
      const r = base.getBoundingClientRect();
      let x = (e.clientX - (r.left + r.width / 2)) / R(), y = (e.clientY - (r.top + r.height / 2)) / R();
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      stick.x = x; stick.y = y;
      knob.style.transform = `translate(${x * R() * 0.6}px, ${y * R() * 0.6}px)`;
    };
    base.addEventListener('pointerdown', (e) => { stick.id = e.pointerId; base.setPointerCapture(e.pointerId); set(e); e.preventDefault(); });
    base.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) set(e); });
    const end = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
  }
  hud.exit && hud.exit.addEventListener('click', () => exit());

  /* ---- enter / exit ---- */
  const toggles = [];
  function enter(start) {
    if (active) return;
    if (!meshes) collect();
    saved = { pos: camera.position.clone(), target: controls.target.clone(), near: camera.near, fov: camera.fov };
    controls.enabled = false;
    // start where the orbit camera is looking (on the ground), facing the same way;
    // or in front of the house if that's off in the distance
    const t = plan.worldToLocal(controls.target.clone()), c = plan.worldToLocal(camera.position.clone());
    if (start) pos.copy(start);
    else if (Math.abs(t.x - 24) < 160 && Math.abs(t.z - 10) < 160) pos.set(t.x + (c.x - t.x) * 0.35, 0, t.z + (c.z - t.z) * 0.35);
    else pos.set(26, 0, 58);
    gather();
    pos.y = landAt(pos.x, pos.z);
    yaw = Math.atan2(-(t.x - pos.x), -(t.z - pos.z));
    if (start && start.yaw != null) yaw = start.yaw;
    pitch = -0.05;
    vy = 0;
    camera.near = 0.05;
    camera.fov = 70;
    camera.updateProjectionMatrix();
    active = true;
    hud.root && (hud.root.hidden = false);
    apply();
    toggles.forEach((f) => f(true));
    onChange && onChange(true);
  }
  function exit() {
    if (!active) return;
    active = false;
    keys.clear(); stick.x = stick.y = 0;
    camera.near = saved.near; camera.fov = saved.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(saved.pos);
    controls.target.copy(saved.target);
    controls.enabled = true;
    controls.update();
    hud.root && (hud.root.hidden = true);
    toggles.forEach((f) => f(false));
    onChange && onChange(false);
  }
  function apply() {
    const eye = toWorld(new THREE.Vector3(pos.x, pos.y + EYE, pos.z));
    camera.position.copy(eye);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  }

  /* ---- per frame ---- */
  function update(dt) {
    if (!active) return;
    dt = Math.min(dt, 0.05);
    gather();
    let f = 0, s = 0;
    if (keys.has('w') || keys.has('arrowup')) f += 1;
    if (keys.has('s') || keys.has('arrowdown')) f -= 1;
    if (keys.has('d') || keys.has('arrowright')) s += 1;
    if (keys.has('a') || keys.has('arrowleft')) s -= 1;
    f -= stick.y; s += stick.x;
    const mag = Math.min(1, Math.hypot(f, s));
    if (mag > 0.05) {
      const run = keys.has('shift') || Math.hypot(stick.x, stick.y) > 0.92;
      const sp = (run ? RUN : WALK) * dt * mag / Math.max(1, Math.hypot(f, s));
      // forward = -Z rotated by yaw
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const dx = (fx * f + rx * s) * sp, dz = (fz * f + rz * s) * sp;
      // move, sliding along whatever is in the way
      if (!blocked(pos, dx, dz)) { pos.x += dx; pos.z += dz; }
      else if (!blocked(pos, dx, 0)) pos.x += dx;
      else if (!blocked(pos, 0, dz)) pos.z += dz;
      pos.x = THREE.MathUtils.clamp(pos.x, -600, 700);
      pos.z = THREE.MathUtils.clamp(pos.z, -600, 600);
    }
    // stand on the highest surface within a step; fall to lower ones
    const ground = supportAt(pos.x, pos.z, pos.y);
    if (ground >= pos.y - 0.05) { pos.y = ground; vy = 0; }
    else { vy -= 32 * dt; pos.y = Math.max(ground, pos.y + vy * dt); if (pos.y === ground) vy = 0; }
    apply();
  }

  return {
    get active() { return active; }, enter, exit, onToggle: (f) => toggles.push(f), update, refresh: () => { meshes = null; if (active) collect(); },
    get state() { return { x: pos.x, y: pos.y, z: pos.z, yaw, pitch }; },
    set(x, z, yawDeg, pitchDeg = 0, fromY = null) { pos.set(x, 0, z); gather(); pos.y = landAt(x, z, fromY); yaw = yawDeg * Math.PI / 180; pitch = pitchDeg * Math.PI / 180; apply(); },
  };
}
