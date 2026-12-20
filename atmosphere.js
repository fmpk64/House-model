import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { solarPosition, sunTimes, zonedToUTC, utcToZoned, zoneAbbrev, compassPoint } from './sun.js';
import { U } from './foliage.js';
import { createSnow } from './snow.js';
import { createWeatherFX, loadCached, isFresh, fetchForecast, fetchFile, saveCache, conditionsAt, describe as describeWeather } from './weather.js';
import { createFire } from './fire.js';
import { createSunMap, RAMP_CSS } from './sunmap.js';
import { buildNeighborhood, makeGroundHeight, groundCut, woodsMask } from './neighborhood.js';
import { moonPosition, phaseName, moonTimes, createMoon, createSunPath } from './moon.js';
import { drawSkyChart, moonIcon } from './skychart.js';
import { createWalk } from './walk.js';
import { createDoorControls } from './doors.js';
import { setupUI } from './atmosphere-ui.js';
import { createLivePathTracer } from './rtx.js';
import { DepthRenderPass, createShadowFit, createProbes, createGodRays, createNightLights, createWindowSpill } from './lighting.js';
const NORTH_ROAD = [-180, -163];

/*
 * Site, sun and sky.
 *   - The house sits at 40.86352 N, 73.41005 W (Huntington Station, NY), clock time America/New_York.
 *   - Survey: the side lot lines run N 08°41'00" E, so the plan's "north" (rear, -Z) points to a true
 *     bearing of 8.683°; the sun is placed in plan space by subtracting that from its true azimuth.
 *   - Sun: NOAA solar position (sun.js). Its light is reddened and dimmed by the air mass it crosses;
 *     the sky (Preetham scattering) and the image-based light are regenerated from the same sun.
 *   - Renders through a post chain: MSAA HDR buffer -> ground-truth ambient occlusion -> bloom -> ACES.
 */
export const SITE = {
  lat: 40.86351676888061,
  lon: -73.41004714409137,
  tz: 'America/New_York',
  planNorth: 8 + 41 / 60,        // true bearing of the plan's -Z axis (survey: N 08°41' E)
};
const RAD = Math.PI / 180;

/** Unit vector toward the sun in plan/world axes (X east-ish, Y up, -Z rear/north-ish). */
export function sunVector(azimuth, elevation, out = new THREE.Vector3()) {
  const a = (azimuth - SITE.planNorth) * RAD, e = elevation * RAD;
  return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

/** Direct sunlight after the atmosphere: colour (linear) and relative strength. */
function sunlightColor(elev, out) {
  if (elev < -1.2) return { color: out.setRGB(0, 0, 0), strength: 0 };
  const h = Math.max(elev, -0.5);
  const m = 1 / (Math.sin(Math.max(h, 0) * RAD) + 0.50572 * Math.pow(h + 6.07995, -1.6364));   // Kasten–Young air mass
  const k = [0.085, 0.15, 0.31];                     // Rayleigh + aerosol optical depth per channel (R, G, B)
  const t = k.map((kk) => Math.exp(-kk * m));
  const mx = Math.max(...t);
  const fade = THREE.MathUtils.smoothstep(elev, -1.2, 1.5);   // disc sinking below the horizon
  return { color: out.setRGB(t[0] / mx, t[1] / mx, t[2] / mx), strength: mx * fade };
}

export async function setupAtmosphere(ctx) {
  const live = {};   // state shared with atmosphere-ui.js
  live.rev = { light: 0, geom: 0 };   // bumped when the sun/lights or door positions change (rtx.js)
  let rtx = null;
  const ui = {};     // what atmosphere-ui.js builds (panel elements, walk, doors, photo...)
  const { stage, house, plan, root, site, grade, LOT, FT, M, S, FOL, makeGrass, lawn, interiorDoors = [] } = ctx;
  const C3 = stage.context;
  const { renderer, scene, camera, controls, key, fill, hemi, ground } = C3;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.55;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (ground) ground.visible = false;

  /* ---- surroundings: graded ground, the street, neighbourhood trees (not exported) ---- */
  const fx = new THREE.Group();
  fx.name = 'surroundings';
  fx.position.copy(house.position);
  fx.scale.setScalar(FT);
  scene.add(fx);
  // ground beyond the lot follows the survey near it and public terrain data further out
  const yAt = makeGroundHeight(grade, LOT);
  const lawnMat = neighbourLawn(S);
  buildGround(fx, { yAt, LOT, groundMat: lawnMat });
  // the street, curbs, our mailbox, the poles, the houses and trees around us (neighborhood.js)
  const hood = buildNeighborhood(fx, { grade, LOT, M, S, FOL, root, yAt, lawnMat });
  // a wood fire in the patio fire pit (house-model.js: pit at 10.7, -19.8)
  const fire = createFire(fx, { x: 10.7, y: grade(10.7, -19.8) + 0.13, z: -19.8, scale: FT });
  const fireState = { dark: 0, sky: 1 };
  let interiorGlow = [];
  let holiday = null;      // Christmas lights (December nights), built by addHolidayLights
  const farTrees = [];
  // a distant tree line closing the horizon (hidden on Medium quality)
  {
    const R = mulberry(77);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + R() * 0.12, d = 330 + R() * 420;
      const x = 37 + Math.cos(a) * d, z = 10 + Math.sin(a) * d;
      if (z > LOT.z1 + 3 && z < LOT.z1 + 30) continue;
      if (z > NORTH_ROAD[0] - 6 && z < NORTH_ROAD[1] + 6) continue;
      const conifer = R() < 0.25;
      const t = FOL.tree(`far_tree_${i}`, x, z, conifer ? 45 + R() * 20 : 45 + R() * 30, conifer ? 10 + R() * 4 : 20 + R() * 12,
        1200 + i * 7, conifer ? 'conifer' : 'broad', { density: 0.4 });
      t.position.y = yAt(x, z);
      farTrees.push(t);
    }
    farTrees.forEach((t) => fx.add(t));
  }

  /* ---- sky ---------------------------------------------------------- */
  const sky = new Sky();
  sky.name = 'sky';
  sky.scale.setScalar(2000);
  sky.frustumCulled = false;
  sky.userData.noAO = true;
  const SU = sky.material.uniforms;
  SU.turbidity.value = 2.6;
  SU.rayleigh.value = 1.35;
  SU.mieCoefficient.value = 0.004;
  SU.mieDirectionalG.value = 0.82;
  SU.cloudCoverage.value = 0.25;
  SU.cloudDensity.value = 0.55;
  SU.cloudScale.value = 0.00018;
  SU.cloudElevation.value = 0.55;
  scene.add(sky);
  sky.onBeforeRender = (r, s, cam) => sky.position.copy(cam.position);

  // stars, faded in after dusk
  const starGeo = new THREE.BufferGeometry();
  {
    const R = mulberry(3), pos = [];
    for (let i = 0; i < 2600; i++) {
      const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      if (u < 0.02) continue;
      pos.push(Math.cos(a) * s * 1800, u * 1800, Math.sin(a) * s * 1800);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  }
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false,
  }));
  stars.name = 'stars';
  stars.frustumCulled = false;
  stars.renderOrder = 1;
  stars.onBeforeRender = (r, s, cam) => stars.position.copy(cam.position);
  scene.add(stars);

  // image-based light: a calibrated sky/ground dome driven by the same sun. (The Preetham model is
  // kept for the visible sky; its zenith is too saturated to use as skylight, which tints shade blue.)
  const envScene = new THREE.Scene();
  const envMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, groundCol: { value: new THREE.Color() },
      sunCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
      probe: { value: null }, probeMix: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 zenith, horizon, groundCol, sunCol, sunDir; uniform samplerCube probe; uniform float probeMix; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float s = max(dot(d, normalize(sunDir)), 0.0);
        vec3 c = d.y >= 0.0
          ? mix(horizon, zenith, pow(d.y, 0.55)) + sunCol * (pow(s, 6.0) * 0.6 + pow(s, 48.0) * 1.5)
          : mix(horizon * 0.5 + groundCol * 0.5, groundCol, smoothstep(0.0, 0.15, -d.y));
        // bounce: below the horizon, the light actually coming off the lawn, paths and walls (light probe)
        if (d.y < 0.0 && probeMix > 0.0) c = mix(c, textureCube(probe, d).rgb, probeMix * smoothstep(0.0, 0.12, -d.y));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), envMat));
  const EV = envMat.uniforms;
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;
  function rebuildEnv() {
    const rt = pmrem.fromScene(envScene, 0, 0.1, 1000);
    scene.environment = rt.texture;
    if (envRT) envRT.dispose();
    envRT = rt;
  }

  /* ---- lights ------------------------------------------------------- */
  const center = new THREE.Vector3();
  {
    // centre shadows on the lot
    const a = new THREE.Vector3(LOT.x0, 0, LOT.z0), b = new THREE.Vector3(LOT.x1, 0, LOT.z1);
    plan.localToWorld(a); plan.localToWorld(b);
    center.addVectors(a, b).multiplyScalar(0.5);
    center.y = 2;
  }
  key.castShadow = true;
  key.target.position.copy(center);
  if (!key.target.parent) scene.add(key.target);
  const sc = key.shadow.camera;
  sc.left = -27; sc.right = 27; sc.top = 27; sc.bottom = -27; sc.near = 1; sc.far = 320;
  sc.updateProjectionMatrix();
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 2.2;
  fill.castShadow = false;
  fill.intensity = 0;
  hemi.intensity = 0;

  // exterior fixtures glow at night: porch + garage lanterns, the patio pillar lanterns
  const lampLights = [];
  house.updateMatrixWorld(true);
  house.traverse((m) => {
    if (!m.isMesh || m.material !== M.lampGlass) return;
    m.geometry.computeBoundingBox();
    const c = m.geometry.boundingBox.getCenter(new THREE.Vector3());
    m.localToWorld(c);
    const L = new THREE.PointLight(0xffc27a, 0, 9, 2);
    L.position.copy(c);
    L.position.y -= 0.12;
    scene.add(L);
    lampLights.push(L);
  });
  M.lampGlass.emissive.set(0xffc27a);
  M.roomBack.emissive = new THREE.Color(0xffd29a);
  M.roomBack.emissiveMap = M.roomBack.map;

  /* ---- lawn: grass blades wherever the lawn is open, from a top-down coverage render ---- */
  const isLawn = lawnMask(renderer, house, plan, lawn, LOT, FT);
  // the blades run on past the front lot line across the verge to the curb (Mike), skipping our driveway apron
  const VERGE_Z1 = 72.3;
  const lawnOrVerge = (x, z) => (z > LOT.z1 ? z < VERGE_Z1 && !(x > -1.5 && x < 21.5) : isLawn(x, z));
  const grass = makeGrass({ x0: LOT.x0, x1: LOT.x1, z0: LOT.z0, z1: VERGE_Z1, isLawn: lawnOrVerge, y: (x, z) => (z > LOT.z1 ? yAt(x, z) + 0.05 : grade(x, z)), perSqFt: 7.5 });
  fx.add(grass);
  S.grass.color.set(0xb4b8a4);          // the lawn surface reads as thatch/soil between blades

  /* ---- post-processing -------------------------------------------- */
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });   // (MSAA happens in the scene pass)
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new DepthRenderPass(scene, camera);
  composer.addPass(renderPass);
  const gtao = new GTAOPass(scene, camera, size.x, size.y);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.9;
  gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  // pool sun map overlay (created before the AO pass gathers what to skip)
  const sunMap = createSunMap({
    renderer, scene, key, center, fx, grade, LOT, FOL, dayOfYear: (y, mo, d) => dayOfYear(y, mo, d), year: () => state.y,
    sunAt: (y, mo, d, minutes) => {
      const sp = solarPosition(zonedToUTC(SITE.tz, y, mo, d, minutes), SITE.lat, SITE.lon);
      return { elevation: sp.elevation, dir: sunVector(sp.azimuth, sp.elevation) };
    },
  });
  // the moon (lit by the sun, so it shows its phase) and the day's sun path over the yard
  const moon = createMoon(scene);
  const sunPath = createSunPath(fx, { x: 37, y: grade(37, 10), z: 10 }, 140);
  sunPath.group.userData.noAO = true;
  // realism extras (lighting.js): view-following shadows, light probes, lantern cones, window light
  const shadowFit = createShadowFit(key);
  const shadowLightDir = new THREE.Vector3(0, 1, 0);
  const P2W = (x, y, z) => plan.localToWorld(new THREE.Vector3(x, y, z));
  const probes = createProbes({
    renderer, scene,
    points: [P2W(24, grade(24, 52) + 5, 52), P2W(32, grade(32, -24) + 5, -24)],   // front yard, back yard
    // glass would sample the probe it's being drawn into; the visible sky's sun disc overflows half floats,
    // so the probes see the (bounded) lighting dome as their sky instead
    hide: () => [grass, sunPath.group, moon.mesh, sky, stars, ...glassMeshes],
    before: () => { probeBg = scene.background; scene.background = envRT ? envRT.texture : null; },
    after: () => { scene.background = probeBg; },
  });
  // windows reflect the yard they face: front-facing glass the front probe, the rest the back probe
  const glassMats = [M.glass];
  const glassMeshes = [];
  let probeBg = null;
  {
    const rear = M.glass.clone();
    rear.onBeforeCompile = M.glass.onBeforeCompile;
    rear.customProgramCacheKey = M.glass.customProgramCacheKey;
    rear.name = 'glass_rear';
    M.glass.userData.probe = probes.probes[0];
    rear.userData.probe = probes.probes[1];
    glassMats.push(rear);
    const bx = new THREE.Box3();
    house.traverse((m) => {
      if (!m.isMesh || m.material !== M.glass) return;
      bx.setFromObject(m);
      const c = plan.worldToLocal(bx.getCenter(new THREE.Vector3()));
      glassMeshes.push(m);
      if (c.z < 20) m.material = rear;
    });
  }
  const nightLights = createNightLights({ scene, lampLights });
  const spill = createWindowSpill({ house, plan, fx, glassMat: M.glass, grade, houseCentre: { x: 24, z: 17.5 }, FT, extra: glassMats });
  // live weather (weather.js): rain / snow round the camera, wet paving, fog, wind, lightning
  const wxfx = createWeatherFX({
    THREE, scene, roots: [root, fx],
    counts: { light: { rain: 4000, snow: 5000 }, heavy: { rain: 9000, snow: 12000 }, desktop: { rain: 16000, snow: 20000 } },
    azToWorld: (az, out) => sunVector(az, 0, out),
  });
  live.liveCache = loadCached();
  const snow = createSnow({ THREE, scene, plan, grass });
  snow.update();
  // hand-set weather (Weather tab): rain and snow make conditions like the forecast's
  const MANUAL = {
    rain: { cloud: 1, type: 'rain', rate: 2, windMph: 10, windFrom: 300, visMi: 3, condition: 'Rain', kind: 'manual' },
    snow: { cloud: 1, type: 'snow', rate: 2, windMph: 6, windFrom: 330, visMi: 1.2, condition: 'Snow', kind: 'manual' },
    // blizzard: heavy snow driven on a 35 mph north-easter, visibility down to about 300 ft
    blizzard: { cloud: 1, type: 'snow', rate: 3, windMph: 35, gustMph: 50, windFrom: 40, visMi: 0.06, condition: 'Blizzard', kind: 'manual' },
  };
  live.applySunReady = false;
  {
    // leaves/grass are alpha-cut cards: keep them out of the AO depth/normal pass
    const noAO = [];
    scene.traverse((o) => { if (o.userData.noAO) noAO.push(o); });
    const base = gtao._overrideVisibility.bind(gtao);
    gtao._overrideVisibility = function () {
      base();
      for (const o of noAO) if (o.visible) { o.visible = false; this._visibilityCache.push(o); }
    };
  }
  composer.addPass(gtao);
  const godRays = createGodRays(40);
  composer.addPass(godRays);
  {
    const draw = godRays.render.bind(godRays);
    godRays.render = (...args) => { godRays.uniforms.tDepth.value = renderPass.lastDepth; draw(...args); };
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.12, 0.5, 6.0);
  composer.addPass(bloom);
  // camera white balance: daylight-balanced like a photo, so blue skylight doesn't tint the siding;
  // relaxes at golden hour / dusk so warm light stays warm
  const wbPass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, wb: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: 0 }, aspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // plus a lens's gentle vignette (camera realism; off on the light preset)
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 wb; uniform float vig, aspect; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        vec2 q = (vUv - 0.5) * vec2(aspect, 1.0) / max(aspect, 1.0);
        float v = 1.0 - vig * smoothstep(0.25, 0.75, dot(q, q) * 2.0);
        gl_FragColor = vec4(c.rgb * wb * v, c.a);
      }`,
  });
  composer.addPass(wbPass);
  composer.addPass(new OutputPass());

  // three presets: a light one for any phone, a heavy one for a flagship phone/iPad, and desktop
  const QUALITY = {
    light: { pr: 1, shadow: 2048, ao: false, grass: 0.3, radius: 1.5, far: false, probe: 0, rays: false, lampShadows: false, vig: 0, probeGap: 0 },
    heavy: { pr: 2, shadow: 4096, ao: true, grass: 0.6, radius: 2.2, far: true, probe: 128, rays: true, lampShadows: true, vig: 0.22, probeGap: 2500 },
    desktop: { pr: 2, shadow: 4096, ao: true, grass: 1, radius: 2.6, far: true, probe: 256, rays: true, lampShadows: true, vig: 0.22, probeGap: 900 },
    // Desktop RTX (Mike, for an RTX 4090): everything maxed, and live path tracing once the camera stops (rtx.js)
    rtx: { pr: 2, shadow: 8192, ao: true, aoSamples: 32, grass: 1, radius: 3.0, far: true, probe: 512, rays: true, lampShadows: true, vig: 0.22, probeGap: 600, pathTrace: true },
  };
  const OLD_Q = { medium: 'light', high: 'heavy', ultra: 'desktop' };
  live.quality = 'heavy';
  function applyQuality(q) {
    q = OLD_Q[q] || q;
    live.quality = QUALITY[q] ? q : 'heavy';
    try { localStorage.setItem('houseQuality', live.quality); } catch (e) { /* private mode */ }
    const Q = QUALITY[live.quality];
    if (ui.el && ui.el.quality && ui.el.quality.value !== live.quality) ui.el.quality.value = live.quality;
    const pr = Math.min(window.devicePixelRatio || 1, Q.pr);
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    resize();
    gtao.enabled = Q.ao;
    if (key.shadow.mapSize.x !== Q.shadow) {
      key.shadow.mapSize.set(Q.shadow, Q.shadow);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    }
    key.shadow.radius = Q.radius;
    grass.count = Math.round(grass.userData.full * Q.grass);
    farTrees.forEach((t) => { t.visible = Q.far; });
    gtao.updateGtaoMaterial({ samples: Q.aoSamples || (live.quality === 'desktop' ? 24 : 16) });
    godRays.userData = { on: Q.rays };
    wbPass.uniforms.vig.value = Q.vig;
    probes.setQuality(Q.probe > 0, Q.probe || 128);
    EV.probeMix.value = Q.probe > 0 ? 0.85 : 0;
    EV.probe.value = Q.probe > 0 ? probes.probes[1].rt.texture : null;
    glassMats.forEach((m) => { m.envMap = Q.probe > 0 ? m.userData.probe.rt.texture : null; m.needsUpdate = true; });
    nightLights.setShadows(Q.lampShadows);
    wxfx.setQuality(live.quality === 'rtx' ? 'desktop' : live.quality);
    if (rtx) rtx.setEnabled(!!Q.pathTrace);
    if (live.applySunReady) applySun(true);
  }
  function resize() {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    composer.setSize(w, h);
  }
  new ResizeObserver(resize).observe(stage);

  /* ---- camera framing --------------------------------------------- */
  {
    const hb = new THREE.Box3().setFromObject(root);
    const hc = hb.getCenter(new THREE.Vector3());
    controls.target.copy(hc);
    // portrait screens (phones) need to stand further back to fit the house's width
    const asp = (stage.clientWidth || 1) / (stage.clientHeight || 1);
    // (from higher up on a phone, so standing back doesn't put the camera in the woods across the street)
    const back = Math.max(1, Math.min(2.2, 1.15 / asp));
    camera.position.copy(hc).add((asp < 0.9 ? new THREE.Vector3(10, 17, 15) : new THREE.Vector3(14, 6.5, 22)).multiplyScalar(back));
    camera.near = 0.3;
    camera.far = 3000;
    camera.updateProjectionMatrix();
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.maxDistance = 220;
    controls.update();
  }

  /* ---- sun state ---------------------------------------------------- */
  const state = { y: 0, mo: 0, d: 0, minutes: 840, clouds: 0.25, seasonal: true, wind: true, live: false, follow: false, userClouds: 0.25, preset: null, snowSetByHand: false };
  const localToUTC = (y, mo, d, m) => zonedToUTC(SITE.tz, y, mo, d, m);
  const wxEl = { toggle: document.getElementById('live-weather'), refresh: document.getElementById('wx-refresh'), status: document.getElementById('wx-status'), src: document.getElementById('wx-sources') };
  live.sampleFn = null; live.wxBusy = false; live.wxError = ''; live.wxAvail = 'checking'; live.wxUiReady = false;
  const sunDir = new THREE.Vector3();
  const tmpCol = new THREE.Color(), tmpWo = new THREE.Color();
  let lastEnvDir = new THREE.Vector3(9, 9, 9), lastEnvClouds = -1;
  live.envDue = 0;
  live.info = null;
  const moonDir = new THREE.Vector3();
  let moonGain = 0, dayKey = '';
  live.dayPath = [];
  live.moonDay = { rise: null, set: null };
  const dayOfYear = (y, mo, d) => Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;

  function applySun(force = false) {
    live.rev.light++;                    // the path tracer (rtx.js) relights on its next still frame
    const utc = zonedToUTC(SITE.tz, state.y, state.mo, state.d, state.minutes);
    const sp = solarPosition(utc, SITE.lat, SITE.lon);
    sunVector(sp.azimuth, sp.elevation, sunDir);
    SU.sunPosition.value.copy(sunDir);
    // live weather: the forecast for this moment drives the cloud cover (the slider follows it)
    wxfx.set(state.live ? conditionsAt(live.liveCache, utc, localToUTC) : MANUAL[state.preset] || null);
    {
      // falling snow lays a cover if there is none yet (live: 2" per step of intensity; by hand: 4")
      const w = wxfx.conditions;
      if (w && w.type === 'snow' && snow.depth === 0 && !state.snowSetByHand) ui.setSnowDepth(w.kind === 'manual' ? 4 : Math.min(8, 2 * w.rate), false);
    }
    {
      const wc = wxfx.clouds();
      if (wc != null) state.clouds = wc;
      else if (state.live) state.clouds = state.userClouds;
    }
    SU.cloudCoverage.value = state.clouds;
    SU.cloudDensity.value = 0.35 + state.clouds * 0.5;

    const { color, strength } = sunlightColor(sp.elevation, tmpCol);
    const overcast = THREE.MathUtils.smoothstep(state.clouds, 0.35, 1.0);
    key.color.copy(color);
    key.intensity = 4.2 * strength * (1 - overcast * (0.75 + 0.2 * THREE.MathUtils.smoothstep(state.clouds, 0.85, 1.0)));   // full overcast: hardly any direct sun
    key.position.copy(center).addScaledVector(sunDir.y > 0 ? sunDir : sunDir.clone().setY(0.05).normalize(), 150);
    key.visible = key.intensity > 0.002;

    // twilight -> night: 0 with the sun 0° up, 1 by nautical dusk (-12°)
    const night = THREE.MathUtils.smoothstep(-sp.elevation, -1, 12);
    const dusk = THREE.MathUtils.smoothstep(-sp.elevation, -4, 4);
    const lampsOn = THREE.MathUtils.smoothstep(-sp.elevation, -1, 5);
    scene.environmentIntensity = 0.9 + overcast * 0.6;
    hemi.color.set(0x7d93c8);
    hemi.groundColor.set(0x1a1d24);
    hemi.intensity = 0.16 * night;             // moon / sky-glow ambient
    // the moon: real position and phase; it lights the yard (and casts shadows) once the sun is down
    const mp = moonPosition(utc, SITE.lat, SITE.lon);
    sunVector(mp.azimuth, mp.elevation, moonDir);
    const moonUp = THREE.MathUtils.smoothstep(mp.elevation, 0, 8);
    const moonLight = 0.32 * Math.pow(mp.fraction, 1.5) * night * moonUp * (1 - overcast * 0.85);
    if (moonLight > key.intensity) {
      key.color.setRGB(0.72, 0.8, 1.0);
      key.intensity = moonLight;
      key.position.copy(center).addScaledVector(moonDir, 150);
      key.visible = true;
      shadowLightDir.copy(moonDir);
    } else shadowLightDir.copy(sunDir);
    fill.color.set(0xa9bce8);
    fill.intensity = (0.08 + 0.2 * mp.fraction * moonUp) * night;   // sky glow plus scattered moonlight
    fill.position.copy(center).addScaledVector(moonDir.y > 0.05 ? moonDir : new THREE.Vector3(0.2, 0.9, 0.4).normalize(), 40);
    moonGain = (0.35 + 2 * night) * (1 - overcast * 0.9);
    stars.material.opacity = 0.9 * night * (1 - state.clouds * 0.9);
    // auto-exposure, like a camera: opens up as the sun gets low and after dark
    const low = 1 - THREE.MathUtils.smoothstep(sp.elevation, 0, 25);
    renderer.toneMappingExposure = 0.55 * (1 + 0.9 * low * (1 - night) + night * 1.6);
    for (const L of lampLights) L.intensity = 2.2 * lampsOn;     // glow around the lantern; the cone does the rest
    nightLights.update(lampsOn);
    spill.update(lampsOn);
    M.lampGlass.emissiveIntensity = 0.4 + 7 * lampsOn;
    M.roomBack.emissiveIntensity = 0.9 * lampsOn;
    for (const m of interiorGlow) m.emissiveIntensity = 0.09 * lampsOn;   // room lights on after dusk
    fireState.dark = lampsOn;
    if (holiday) {
      const on = state.mo === 12 ? lampsOn : 0;
      holiday.group.visible = on > 0.02;
      holiday.bulbMat.color.setScalar(7 * on);
      holiday.lights.forEach((L) => { L.intensity = 1.6 * on; });
    }
    fireState.sky = Math.min(1, strength * 1.2 + 0.04);
    bloom.enabled = lampsOn > 0.02;            // lamps after sunset; off in daylight (no halo off the sky)
    bloom.strength = 0.35 * lampsOn;
    bloom.threshold = 1.5;

    {
      const day = THREE.MathUtils.smoothstep(sp.elevation, 4, 22);
      wbPass.uniforms.wb.value.set(1.0 + 0.015 * day, 1.0, 1.0 - 0.06 * day);
    }
    // haze: aerial perspective on distant trees, tinted by the sky
    const dayHaze = new THREE.Color(0xc4d2e0).lerp(new THREE.Color(0xd9b38f), THREE.MathUtils.smoothstep(12 - sp.elevation, 0, 12) * (1 - night));
    const haze = dayHaze.multiplyScalar(0.12 + 0.88 * Math.min(1, strength * strength * 1.3)).lerp(new THREE.Color(0x0b111c), night);
    if (!scene.fog || !scene.fog.isFogExp2) scene.fog = new THREE.FogExp2(haze, 0.0055);
    scene.fog.color.copy(haze);
    scene.fog.density = wxfx.fogDensity(0.0055);
    {
      // a whiteout: the fog goes to lit snow-grey instead of the sky's haze
      const wo = wxfx.whiteout();
      if (wo > 0) scene.fog.color.lerp(tmpWo.setRGB(0.8, 0.82, 0.85).multiplyScalar(0.15 + 0.85 * Math.min(1, strength * 1.3 + 0.05)), wo * 0.85);
    }

    // skylight dome: blue overhead, pale at the horizon, warm toward a low sun; then the lit ground below
    {
      const e = sp.elevation;
      const day = THREE.MathUtils.smoothstep(e, -7, 12);
      const high = THREE.MathUtils.smoothstep(e, 2, 25);
      const k = 0.03 + 0.97 * day;
      const C = (r, g, b) => new THREE.Color(r, g, b);
      const zen = C(0.07, 0.1, 0.2).lerp(C(0.3, 0.43, 0.68), high).multiplyScalar(k);
      const hor = C(1.0, 0.62, 0.4).lerp(C(0.8, 0.84, 0.88), high).multiplyScalar(k * (0.75 + 0.25 * high));
      const grey = (c) => { const l = (c.r + c.g + c.b) / 3; return c.lerp(C(l, l, l), overcast * 0.8); };
      EV.zenith.value.copy(grey(zen));
      EV.horizon.value.copy(grey(hor));
      EV.sunCol.value.copy(color).multiplyScalar(strength * (1 - overcast));
      EV.sunDir.value.copy(sunDir);
      const skyIrr = (zen.r + zen.g + zen.b + hor.r + hor.g + hor.b) / 6;
      const lit = key.intensity * Math.max(sunDir.y, 0) / Math.PI + skyIrr * 0.8;
      EV.groundCol.value.setRGB(0.17 * lit, 0.18 * lit, 0.13 * lit).lerp(C(0.004, 0.005, 0.008), night);
      hood.update({ sunDir, shade: THREE.MathUtils.clamp((skyIrr * 0.8) / Math.max(lit, 1e-4), 0.25, 1), lampsOn, shadowMatrix: key.shadow.matrix });
    }
    // the ambient light tracks the sky; rebuild it when the sun has moved enough
    if (force || sunDir.angleTo(lastEnvDir) > 0.6 * RAD || Math.abs(lastEnvClouds - state.clouds) > 0.02) {
      live.envDue = performance.now();
      probes.request();
      lastEnvDir.copy(sunDir);
      lastEnvClouds = state.clouds;
    }

    // seasons follow the date
    const doy = dayOfYear(state.y, state.mo, state.d);
    const season = FOL.setSeason(doy, state.seasonal);
    const dorm = U.uDormant.value;
    S.grass.color.set(0xb4b8a4).lerp(new THREE.Color(0xc9b48c), dorm * 0.8);

    const times = sunTimes(SITE.tz, state.y, state.mo, state.d, SITE.lat, SITE.lon);
    // the day's sun path (every 10 min) and moon rise/set, cached per date
    const dk = `${state.y}-${state.mo}-${state.d}`;
    if (dk !== dayKey) {
      dayKey = dk;
      live.dayPath = [];
      for (let m = 0; m <= 1440; m += 10) {
        const p = solarPosition(zonedToUTC(SITE.tz, state.y, state.mo, state.d, m), SITE.lat, SITE.lon);
        live.dayPath.push({ minutes: m, azimuth: p.azimuth, elevation: p.elevation, dir: sunVector(p.azimuth, p.elevation) });
      }
      sunPath.setPath(live.dayPath);
      live.moonDay = moonTimes((y, mo, d, m) => zonedToUTC(SITE.tz, y, mo, d, m), state.y, state.mo, state.d, SITE.lat, SITE.lon);
    }
    sunPath.setNow(sunDir);
    live.info = { sp, times, utc, tzName: zoneAbbrev(SITE.tz, utc), season, mp };
    ui.renderUI();
    ui.renderWeather();
  }

  /* ---- panel UI (atmosphere-ui.js) ------------------------------------ */
  // Desktop RTX: path tracing takes over whenever the camera is still (rtx.js)
  rtx = createLivePathTracer({
    renderer, camera, scene, roots: [house, fx], skip: [grass], envScene, sky,
    lightFilter: (L) => L !== fill,
    getEnvIntensity: () => scene.environmentIntensity,
    getRev: () => live.rev,
    getPause: () => {
      const w = wxfx.conditions;
      if (w && w.type && w.type !== 'none') return 'Ray tracing pauses while it rains or snows';
      if (snow.depth > 0) return 'Ray tracing pauses while there is snow on the ground';
      return '';
    },
  });
  setupUI({ LOT, QUALITY, SITE, applyQuality, applySun, camera, controls, envScene, fill, fx, grass, house, interiorDoors, live, plan, rebuildEnv, renderer, scene, sky, snow, stage, state, sunMap, sunPath, wxEl, wxfx, yAt, ui, get_loop: () => loop });
  /* ---- render loop -------------------------------------------------- */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let last = performance.now();
  let t = 0;
  const fwd = new THREE.Vector3();
  const shadowFocus = new THREE.Vector3();
  const wxTmp = new THREE.Vector3();
  const loop = () => {
    if (sunMap.busy) return;            // the sun map is borrowing the renderer
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const still = reduce.matches;
    if (!still) t += dt;
    U.uTime.value = t;
    U.uWind.value = state.wind && !still ? wxfx.wind() : 0;
    SU.time.value = t * 40;
    fire.update(t, fireState.dark, fireState.sky);
    if (live.playing) {
      state.minutes = (state.minutes + dt * 24) % 1440;     // a day in a minute
      applySun();
    }
    if (live.envDue && performance.now() - live.envDue > 90) { live.envDue = 0; rebuildEnv(); }
    if (probes.tick(QUALITY[live.quality].probeGap)) rebuildEnv();     // fresh bounce light + window reflections
    if (ui.doorCtl.update(dt)) live.rev.geom++;
    {
      // precipitation round the camera; none when you walk indoors
      let indoors = false;
      if (ui.walk.active) {
        const p = plan.worldToLocal(wxTmp.copy(camera.position));
        indoors = p.x > -0.3 && p.x < 48 && p.z > -0.3 && p.z < 35.3 && p.y < 30;
      }
      const px = renderer.domElement.height / (2 * Math.tan(camera.fov * RAD / 2));
      wxfx.update(dt, t, camera, { indoors, still, light: 0.12 + 0.88 * Math.min(1, fireState.sky), px, fogColor: scene.fog && scene.fog.color });
    }
    if (ui.walk.active) ui.walk.update(dt);
    else controls.update();
    // the sun's shadow map follows what you're looking at
    if (ui.walk.active) {
      camera.getWorldDirection(fwd);
      fwd.y = 0; fwd.normalize();
      shadowFocus.copy(camera.position).addScaledVector(fwd, 12);
      shadowFocus.y -= 1.5;
      shadowFit.fit(shadowFocus, 30, shadowLightDir);
    } else {
      const dist = camera.position.distanceTo(controls.target);
      shadowFit.fit(controls.target, THREE.MathUtils.clamp(dist * 0.85, 22, 60), shadowLightDir);
    }
    {
      // god rays + haze: strongest with a low sun, gone under cloud or once the sun is down
      const e = live.info ? live.info.sp.elevation : 30;
      const low = 1 - THREE.MathUtils.smoothstep(e, 4, 35);
      const clear = 1 - THREE.MathUtils.smoothstep(state.clouds, 0.3, 0.9);
      const up = THREE.MathUtils.smoothstep(e, -1.5, 2);
      const on = godRays.userData && godRays.userData.on;
      godRays.updateFrom(camera, renderPass.lastDepth, sunDir, key.color, on ? 0.55 * low * clear * up : 0, on ? (0.05 + 0.25 * low) * clear * up : 0);
      wbPass.uniforms.aspect.value = camera.aspect;
    }
    moon.update(camera, moonDir, sunDir, moonGain);
    // compass: true north relative to the view
    camera.getWorldDirection(fwd);
    const viewBearing = Math.atan2(fwd.x, -fwd.z) / RAD + SITE.planNorth;
    if (ui.el.needle) ui.el.needle.setAttribute('transform', `rotate(${(-viewBearing).toFixed(1)} 30 30)`);
    if (rtx) rtx.frame(() => composer.render(dt));
    else composer.render(dt);
  };
  stage._loop = loop;
  renderer.setAnimationLoop(loop);

  const setInteriorGlow = (mats) => { interiorGlow = mats; applySun(true); };
  /* ---- Christmas lights -------------------------------------------------------------------
   * runs: [{ pts: [[x,y,z],...], sag }] for strings along gutters/door casings, and
   * [{ spiral: { x, z, r, y0, y1, turns } }] for wraps round the porch columns (plan feet).
   * C9-style bulbs in five colours on a dark green wire, every 8"; strings along gutters droop
   * a little between clips. Shown only in December, after dusk. */
  function addHolidayLights(runs) {
    const group = new THREE.Group();
    group.name = 'christmas_lights';
    fx.add(group);
    const bulbs = [], wire = [];
    const SP = 0.67, CLIP = 1.34;
    for (const run of runs) {
      const line = [];
      if (run.spiral) {
        const { x, z, r, y0, y1, turns } = run.spiral;
        const len = Math.hypot(2 * Math.PI * r * turns, y1 - y0);
        const n = Math.ceil(len / 0.05);
        for (let i = 0; i <= n; i++) {
          const t = i / n, a = t * turns * Math.PI * 2;
          line.push(new THREE.Vector3(x + Math.cos(a) * r, y0 + t * (y1 - y0), z + Math.sin(a) * r));
        }
      } else {
        for (let k = 0; k < run.pts.length - 1; k++) {
          const a = new THREE.Vector3(...run.pts[k]), b = new THREE.Vector3(...run.pts[k + 1]);
          const L = a.distanceTo(b), n = Math.max(1, Math.ceil(L / 0.1));
          for (let i = k ? 1 : 0; i <= n; i++) {
            const p = a.clone().lerp(b, i / n);
            if (run.sag) {                      // droop between clips
              const d = (i / n) * L, f = (d % CLIP) / CLIP;
              p.y -= run.sag * Math.sin(Math.PI * f);
            }
            line.push(p);
          }
        }
      }
      // bulbs every SP along the polyline
      let acc = SP / 2;
      for (let i = 1; i < line.length; i++) {
        const seg = line[i].distanceTo(line[i - 1]);
        wire.push(line[i - 1], line[i]);
        acc += seg;
        while (acc >= SP) { acc -= SP; bulbs.push(line[i].clone()); }
      }
    }
    const geo = new THREE.SphereGeometry(0.055, 10, 8);
    geo.scale(1, 1.45, 1);
    geo.translate(0, -0.07, 0);               // hangs just below the wire
    const bulbMat = new THREE.MeshBasicMaterial({ name: 'christmas_bulb', color: 0xffffff, fog: false });
    const mesh = new THREE.InstancedMesh(geo, bulbMat, bulbs.length);
    mesh.name = 'christmas_bulbs';
    const cols = [0xff2a1a, 0x18d038, 0x2a5cff, 0xffa416, 0xff3fb0].map((c) => new THREE.Color(c));
    const mm = new THREE.Matrix4();
    bulbs.forEach((p, i) => { mm.makeTranslation(p.x, p.y, p.z); mesh.setMatrixAt(i, mm); mesh.setColorAt(i, cols[i % cols.length]); });
    mesh.userData.noAO = true;
    mesh.castShadow = false;
    group.add(mesh);
    const wg = new THREE.BufferGeometry().setFromPoints(wire);
    const w = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x10261a }));
    w.name = 'christmas_wire';
    w.userData.noAO = true;
    group.add(w);
    // a soft multicoloured wash on the façade
    const lights = [[38, 7, 37, 0xffb38a], [10.6, 8.5, 37.5, 0xd9a6ff], [24, 18, 35.5, 0xffc89a]].map(([x, y, z, c]) => {
      const L = new THREE.PointLight(c, 0, 7, 2);
      L.position.set(x, y, z);
      group.add(L);
      return L;
    });
    holiday = { group, bulbMat, lights };
    applySun(true);
  }
  return { applySun, state, composer, sky, setNow: ui.setNow, setDateString: ui.setDateString, setPlaying: ui.setPlaying, applyQuality, grass, fire, setInteriorGlow, addHolidayLights, sunMap, runSunMap: ui.runSunMap, moon, walk: ui.walk, sunPath, takePhoto: ui.takePhoto, probes, godRays, photoPresets: ui.PHOTO, doors: ui.doorCtl,
    texturesChanged() {
      probes.request();
      live.rev.geom++; // rebuild the static RTX scene, including its copied materials
    },
    weather: { fx: wxfx, get cache() { return live.liveCache; }, setCache(c) { live.liveCache = c; applySun(true); }, setLive: ui.setLive, refresh: ui.refreshWeather } };
}

/* ---- helpers ---------------------------------------------------------- */
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ground beyond the lot (continuing the survey grading) and the street in front. Feet. */
function neighbourLawn(S) {
  // like the lawn but unmown-looking: no stripes, broad patches of colour
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#55803a';
  ctx.fillRect(0, 0, 512, 512);
  const R = mulberry(19);
  for (let i = 0; i < 60; i++) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    const x = R() * 512, y = R() * 512, r = 40 + R() * 120;
    const sy = 0.6 + R() * 0.8;
    g.addColorStop(0, R() < 0.5 ? 'rgba(120,130,60,0.22)' : 'rgba(40,80,30,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {   // wrap so the tile is seamless
      ctx.save(); ctx.translate(x + ox, y + oy); ctx.scale(r, r * sy);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  for (let i = 0; i < 16000; i++) {
    const g = 60 + R() * 90;
    ctx.fillStyle = `rgba(${(g * 0.6) | 0},${g | 0},${(g * 0.32) | 0},0.5)`;
    ctx.fillRect(R() * 512, R() * 512, 1, 2 + R() * 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.userData.texName = 'neighbourlawn';
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = S.grass.clone();
  m.name = 'neighbourlawn';
  m.map = t;
  m.color = S.grass.color;     // shares the seasonal tint
  return m;
}

function buildGround(parent, { yAt, LOT, groundMat }) {
  const step = 5, X0 = LOT.x0 - 400, X1 = LOT.x1 + 400, Z0 = LOT.z0 - 400, Z1 = LOT.z1 + 400;
  const nx = Math.round((X1 - X0) / step), nz = Math.round((Z1 - Z0) / step);
  // the fine mesh dips under the sunken streets; their verges and curbs cover the edge
  const yG = (x, z) => yAt(x, z) - (groundCut(x, z) ? 1.2 : 0);
  const pos = [], uv = [], idx = [], col = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + i * step, z = Z0 + j * step;
    pos.push(x, yG(x, z), z);
    uv.push(x / 16, -z / 16);
    // shaded leaf litter under the woods across the street
    const w = woodsMask(x, z) * 0.85;
    col.push(1 + 0.05 * w, 1 - 0.42 * w, 1 - 0.6 * w);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const xa = X0 + i * step, za = Z0 + j * step;
    if (xa >= LOT.x0 && xa + step <= LOT.x1 && za >= LOT.z0 && za + step <= LOT.z1) continue;
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const fineMat = groundMat.clone();
  fineMat.vertexColors = true;
  fineMat.color = groundMat.color;       // keeps the shared seasonal tint
  const ground = new THREE.Mesh(g, fineMat);
  ground.name = 'surrounding_ground';
  ground.receiveShadow = true;
  parent.add(ground);

  // a coarse outer ring out to the haze
  {
    const st = 50, OX0 = X0 - 1600, OX1 = X1 + 1600, OZ0 = Z0 - 1600, OZ1 = Z1 + 1600;
    const mx = Math.round((OX1 - OX0) / st), mz = Math.round((OZ1 - OZ0) / st);
    const p = [], u = [], ix = [];
    for (let j = 0; j <= mz; j++) for (let i = 0; i <= mx; i++) {
      const x = OX0 + i * st, z = OZ0 + j * st;
      p.push(x, yAt(x, z) - 0.05, z);
      u.push(x / 16, -z / 16);
    }
    for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) {
      const xa = OX0 + i * st, za = OZ0 + j * st;
      if (xa >= X0 && xa + st <= X1 && za >= Z0 && za + st <= Z1) continue;
      const a = j * (mx + 1) + i, b = a + 1, c = a + mx + 1, d = c + 1;
      ix.push(a, c, b, b, c, d);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    gg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    gg.setIndex(ix);
    gg.computeVertexNormals();
    const outer = new THREE.Mesh(gg, groundMat);
    outer.name = 'surrounding_ground_far';
    outer.receiveShadow = false;
    parent.add(outer);
  }
  return ground;
}

/** Top-down coverage render: true where the lawn is the uppermost surface. */
function lawnMask(renderer, house, plan, lawn, LOT, FT) {
  const a = new THREE.Vector3(LOT.x0, 0, LOT.z0), b = new THREE.Vector3(LOT.x1, 0, LOT.z1);
  house.updateMatrixWorld(true);
  plan.localToWorld(a); plan.localToWorld(b);
  const W = Math.abs(b.x - a.x), H = Math.abs(b.z - a.z);
  const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
  const RW = 1024, RH = Math.round((1024 * H) / W);
  const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 400);
  cam.position.set(cx, 200, cz);
  cam.up.set(0, 0, -1);
  cam.lookAt(cx, 0, cz);
  cam.updateMatrixWorld(true);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  const saved = [];
  house.traverse((o) => {
    if (!o.isMesh) return;
    saved.push([o, o.material, o.visible]);
    if (o.userData.foliage) o.visible = false;
    o.material = o === lawn ? white : black;
  });
  const parent = house.parent;
  const tmp = new THREE.Scene();
  tmp.add(house);
  const rt = new THREE.WebGLRenderTarget(RW, RH);
  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(tmp, cam);
  const buf = new Uint8Array(RW * RH * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, RW, RH, buf);
  renderer.setRenderTarget(prevTarget);
  renderer.setClearColor(prevClear, prevAlpha);
  rt.dispose();
  parent.add(house);
  for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
  white.dispose(); black.dispose();
  const ox = house.position.x, oz = house.position.z;
  const v = new THREE.Vector3();
  return (x, z) => {
    v.set(ox + x * FT, 0, oz + z * FT).project(cam);
    const px = Math.floor((v.x * 0.5 + 0.5) * RW), py = Math.floor((v.y * 0.5 + 0.5) * RH);
    if (px < 0 || py < 0 || px >= RW || py >= RH) return false;
    return buf[(py * RW + px) * 4] > 128;
  };
}
