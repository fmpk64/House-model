// Snow cover: a shader patch on the outdoor materials that whitens every surface that faces the
// sky (ground, paving, roofs, deck, the tops of rails, branches and shrubs) in drifting patches
// that close up as the depth grows. Leaves and needles get it on the upper side of the crown.
// Indoors stays dry: inside the house's footprint below the eaves only sloped surfaces (the
// porch and garage roofs) take snow, never a flat floor, counter or stair tread.
//
// Depth is in inches: about 1" shows the first patches, 3-4" a full cover; past 1" the grass
// blades are buried.

const FOLIAGE = /leaves|needles|arborvitae|boxwood|conifer|hydrangea|flowers|twigs|foliagecore/;
const SKIP = /glass|lampglass|flame|firebox|christmas|wire|label|poolwater|mirror|sky|moon|sun_path|pool_sun_map/;

export function createSnow({ THREE, scene, plan, grass }) {
  const U = {
    uSnow: { value: 0 },          // ground / roofs, 0..1 (1 = full cover)
    uSnowFol: { value: 0 },       // leaves and needles
    uPlanInv: { value: new THREE.Matrix4() },
  };
  let patched = false;
  let depth = 0, onTrees = true;

  const glsl = `
    uniform float uSnow, uSnowFol;
    uniform mat4 uPlanInv;
    varying vec3 vSnowW;
    float snowHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float snowNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(snowHash(i), snowHash(i + vec2(1, 0)), f.x), mix(snowHash(i + vec2(0, 1)), snowHash(i + vec2(1, 1)), f.x), f.y);
    }`;

  function patch(m, foliage) {
    const prev = m.onBeforeCompile;
    const prevKey = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSnowW;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          {
            vec4 sw = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              sw = instanceMatrix * sw;
            #endif
            vSnowW = (modelMatrix * sw).xyz;
          }`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + glsl)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {
            float amt = ${foliage ? 'uSnowFol' : 'uSnow'};
            if (amt > 0.001) {
              vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
              float up = dot(normal, upV);
              vec3 pp = (uPlanInv * vec4(vSnowW, 1.0)).xyz;      // plan feet
              float n = snowNoise(vSnowW.xz * 0.6) * 0.6 + snowNoise(vSnowW.xz * 2.7) * 0.3 + snowNoise(vSnowW.xz * 11.0) * 0.1;
              ${foliage
                ? 'float cover = 0.25 + 0.75 * smoothstep(-0.15, 0.75, up);'
                : 'float cover = smoothstep(0.3, 0.72, up);'}
              // dry indoors: inside the footprint, under the eaves, flat surfaces get none
              bool inside = pp.x > -0.2 && pp.x < 47.9 && pp.z > -0.2 && pp.z < 35.2 && pp.y < 19.3;
              if (inside && up > 0.985) cover = 0.0;
              float s = cover * smoothstep(n - 0.1, n + 0.1, amt * 1.2 - 0.1);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), s);
              roughnessFactor = mix(roughnessFactor, 0.62, s);
              metalnessFactor = mix(metalnessFactor, 0.0, s);
            }
          }`);
    };
    m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|snow' + (foliage ? 'F' : 'G'); };
    m.needsUpdate = true;
  }

  function patchAll() {
    if (patched) return;
    patched = true;
    const done = new Set();
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m || done.has(m)) continue;
        done.add(m);
        if (!m.isMeshStandardMaterial || m.transmission > 0 || m.transparent && m.opacity < 0.99) continue;
        const name = m.name || '';
        if (SKIP.test(name) || (grass && o === grass) || /grassblades/.test(m.customProgramCacheKey ? m.customProgramCacheKey() : '')) continue;
        patch(m, FOLIAGE.test(name));
      }
    });
  }

  function apply() {
    const full = THREE.MathUtils.smoothstep(depth, 0, 4);        // 4" and more: a full cover
    U.uSnow.value = full;
    U.uSnowFol.value = onTrees ? full * 0.85 : 0;
    if (grass) grass.visible = depth < 1.0;
  }

  return {
    uniforms: U,
    /** depth in inches (0 = none) and whether leaves/needles carry it */
    set(d, trees = onTrees) {
      depth = Math.max(0, d || 0);
      onTrees = trees;
      if (depth > 0) patchAll();
      apply();
    },
    get depth() { return depth; },
    get onTrees() { return onTrees; },
    update() { U.uPlanInv.value.copy(plan.matrixWorld).invert(); },
  };
}
