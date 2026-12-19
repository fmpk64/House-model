// Opening and closing the interior doors: tap a door, or press E / Space to work the door you're
// facing (in walk mode: the nearest one in front of you). Doors swing over about half a second.
import * as THREE from 'three';

export function createDoorControls({ stage, camera, renderer, doors, isWalking }) {
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const leaves = doors.flatMap((d) => d.leaves || [d.leaf]);
  const visible = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

  function toggle(door) {
    door.target = door.target > 0.5 ? 0 : 1;
    if (door.partner) door.partner.target = door.target;
  }
  function pick(x, y) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    ray.far = 60;
    const hits = ray.intersectObjects(leaves.filter(visible), false);
    // something nearer than the door (a wall) blocks the tap
    if (!hits.length) return null;
    return hits[0].object.userData.door;
  }
  // a tap = pointer down and up close together, quickly (a drag orbits or looks around instead)
  let down = null;
  const el = stage;                    // the host gets the canvas's events (and any pointer capture)
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
  el.addEventListener('pointerup', (e) => {
    if (!down || down.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
    down = null;
    if (moved > 8 || dt > 450) return;
    const d = pick(e.clientX, e.clientY);
    if (d) toggle(d);
  });
  // E / Space: the door in the middle of the view, else the nearest one ahead within reach
  const tmp = new THREE.Vector3(), fwd = new THREE.Vector3(), eye = new THREE.Vector3();
  function nearest() {
    const r = renderer.domElement.getBoundingClientRect();
    const centre = pick(r.left + r.width / 2, r.top + r.height / 2);
    camera.getWorldPosition(eye);
    camera.getWorldDirection(fwd);
    if (centre) {
      centre.leaf.getWorldPosition(tmp);
      if (tmp.distanceTo(eye) < 4) return centre;
    }
    let best = null, bestD = 2.6;                   // metres (about 8.5 ft)
    for (const d of doors) {
      if (!visible(d.leaf)) continue;
      d.pivot.getWorldPosition(tmp);
      const v = tmp.sub(eye);
      v.y = 0;
      const dist = v.length();
      if (dist > bestD) continue;
      const f = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
      if (dist > 0.4 && v.normalize().dot(f) < 0.2) continue;
      best = d; bestD = dist;
    }
    return best;
  }
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.key !== 'e' && e.key !== 'E' && e.key !== ' ') return;
    if (e.key === ' ' && t && t.tagName === 'BUTTON') return;   // Space still presses buttons
    const d = nearest();
    if (!d) return;
    e.preventDefault();
    toggle(d);
  });

  return {
    toggle,
    nearest,
    /** animate toward each door's target; returns true while any door is moving */
    update(dt) {
      let moving = false;
      for (const d of doors) {
        if (d.t === d.target) continue;
        const step = dt / 0.55;
        d.t = d.target > d.t ? Math.min(d.target, d.t + step) : Math.max(d.target, d.t - step);
        const e = d.t * d.t * (3 - 2 * d.t);
        for (const p of d.pivots || [d.pivot]) {
          if (d.slide) p.position.x = d.closedX + (d.openX - d.closedX) * e;
          else p.rotation.y = d.closedYaw + (d.openYaw - d.closedYaw) * e;
          p.updateMatrixWorld(true);
        }
        moving = true;
      }
      return moving;
    },
    openAll(on = true) { doors.forEach((d) => { d.target = on ? 1 : 0; }); },
  };
}
