// Fewer draw calls: joins the still parts of a scene group that share a material into one mesh.
// The browser pays for every separate piece in every pass (shadows, ambient occlusion, the picture),
// so a fence or a kitchen that is one mesh costs what a single board did.
import * as THREE from 'three';

const MAPS = ['map', 'normalMap', 'bumpMap', 'roughnessMap'];
const m4 = new THREE.Matrix4(), v2 = new THREE.Vector2(), inv = new THREE.Matrix4();

/** Two materials that differ only in how often their texture repeats can share one mesh. */
function family(mat) {
  const t = MAPS.map((k) => mat[k]).filter(Boolean);
  if (!t.length || t.some((x) => x.rotation || !x.repeat.equals(t[0].repeat) || !x.offset.equals(t[0].offset))) return mat.uuid;
  if (t[0].wrapS !== THREE.RepeatWrapping || t[0].wrapT !== THREE.RepeatWrapping) return mat.uuid;
  return [mat.name, mat.color.getHex(), mat.roughness, mat.metalness, mat.side, mat.alphaTest, mat.transparent, mat.opacity, ...MAPS.map((k) => (mat[k] ? mat[k].source.uuid : ''))].join('|');
}

/**
 * parent: the group to tidy. keep(mesh): true for pieces that must stay on their own (they move, are
 * found by name, or are read one by one). Returns the merged meshes.
 */
export function mergeStatic(parent, keep = () => false) {
  parent.updateMatrixWorld(true);
  inv.copy(parent.matrixWorld).invert();
  const sets = new Map();
  (function visit(o) {
    if (o.userData.door || !o.visible) return;
    const g = o.geometry;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.children.length && !o.userData.foliage && g.attributes.uv && g.attributes.normal && !keep(o)) {
      const key = `${family(o.material)}#${o.castShadow}${o.receiveShadow}${!!o.userData.noAO}${!!o.userData.noCast}${o.renderOrder}`;
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(o);
    }
    o.children.forEach(visit);
  })(parent);
  const out = [];
  for (const list of sets.values()) if (list.length > 1) out.push(join(parent, list));
  return out;
}

function join(parent, list) {
  // the plain material (texture once per unit) when there is one, so every piece can be baked to it
  const rep = (o) => { const t = MAPS.map((k) => o.material[k]).find(Boolean); return t && t.repeat; };
  const one = list.find((o) => { const r = rep(o); return !r || (r.x === 1 && r.y === 1); });
  const mixed = list.some((o) => o.material !== list[0].material);
  let mat = (one || list[0]).material;
  if (mixed && !one) {
    mat = mat.clone();
    MAPS.forEach((k) => { if (mat[k]) { mat[k] = mat[k].clone(); mat[k].repeat.set(1, 1); mat[k].offset.set(0, 0); mat[k].needsUpdate = true; } });
  }
  let nv = 0, ni = 0;
  for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, i = 0;
  for (const o of list) {
    const g = o.geometry.clone().applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
    const n = g.attributes.position.count, flip = m4.determinant() < 0, u = g.attributes.uv;
    pos.set(g.attributes.position.array, v * 3);
    nrm.set(g.attributes.normal.array, v * 3);
    const t = mixed && MAPS.map((k) => o.material[k]).find(Boolean);
    if (t) t.updateMatrix();
    for (let k = 0; k < n; k++) {
      v2.set(u.getX(k), u.getY(k));
      if (t) v2.applyMatrix3(t.matrix);
      uv[(v + k) * 2] = v2.x; uv[(v + k) * 2 + 1] = v2.y;
    }
    const src = g.index, c = src ? src.count : n;
    for (let k = 0; k < c; k += 3) {
      const a = src ? src.getX(k) : k, b = src ? src.getX(k + 1) : k + 1, d = src ? src.getX(k + 2) : k + 2;
      idx[i++] = v + a; idx[i++] = v + (flip ? d : b); idx[i++] = v + (flip ? b : d);
    }
    v += n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const first = list[0], m = new THREE.Mesh(g, mat);
  m.name = `${parent.name}_all_${mat.name}`;
  m.castShadow = first.castShadow; m.receiveShadow = first.receiveShadow; m.renderOrder = first.renderOrder;
  m.userData = { fixed: true, merged: list.map((o) => o.name) };
  if (first.userData.noAO) m.userData.noAO = true;
  if (first.userData.noCast) m.userData.noCast = true;
  parent.add(m);
  list.forEach((o) => { o.removeFromParent(); o.geometry.dispose(); });
  return m;
}
