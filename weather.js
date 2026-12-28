// Live weather: current conditions + hourly forecast for the house's town, fetched by asking Claude
// (the page's `sample` capability, with web search: the artifact sandbox cannot fetch weather APIs
// itself), cached for an hour, and turned into the scene: cloud cover, rain / drizzle / snow / sleet
// falling round the camera, wind in the trees and the rain's slant, fog, wet paving and roofs, and
// lightning in a thunderstorm.
//
// Only the town and ZIP go into the request, never the house's coordinates.

const CACHE_KEY = 'houseWeatherCache';
const MAX_AGE = 60 * 60 * 1000;          // refetch after an hour
const PLACE = 'Huntington Station, New York 11746 (Long Island, Suffolk County)';

/* ---- fetching ------------------------------------------------------- */
export function loadCached() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (c && c.data && Array.isArray(c.data.hourly)) return c;
  } catch (e) { /* private mode / bad JSON */ }
  return null;
}
// a forecast read from the artifact's own weather.json is re-read every 15 minutes (it is cheap);
// one asked of Claude is kept for an hour
export const isFresh = (c) => !!c && Date.now() - (c.checkedAt || c.fetchedAt) < (c.source === 'file' ? 15 * 60e3 : MAX_AGE);
export function saveCache(c) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } }

/** The forecast file a scheduled job publishes beside the page (project/weather.json), or null. */
export async function fetchFile() {
  try {
    const r = await fetch(`weather.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const c = await r.json();
    if (!c || !c.data || !c.data.current || !Array.isArray(c.data.hourly) || !Number.isFinite(c.fetchedAt)) return null;
    return { ...c, source: 'file', checkedAt: Date.now() };
  } catch (e) { return null; }
}

export async function fetchForecast(sample, nowLocalText, signal) {
  const prompt = `You are a weather data service. Use web search to find the CURRENT observed conditions and the HOURLY forecast for the next 24 hours for ${PLACE}. Prefer the US National Weather Service (weather.gov / forecast.weather.gov) hourly forecast; otherwise a major weather site. The local time there is now ${nowLocalText} (America/New_York).

Reply with ONLY one JSON object, no prose, in exactly this shape:
{
  "observedAt": "YYYY-MM-DDTHH:MM local time of the current conditions",
  "current": { "tempF": number, "condition": "short text, e.g. Light rain", "cloudPct": 0-100, "precipType": "none|drizzle|rain|snow|sleet|thunderstorm", "precipRate": 0-3, "windMph": number, "gustMph": number, "windFromDeg": 0-359, "visibilityMi": number },
  "hourly": [ { "time": "YYYY-MM-DDTHH:00 local", "tempF": number, "condition": "short text", "cloudPct": 0-100, "precipType": "none|drizzle|rain|snow|sleet|thunderstorm", "precipChancePct": 0-100, "precipRate": 0-3, "windMph": number, "windFromDeg": 0-359 } ],
  "sources": [ { "title": "page title", "url": "https://..." } ]
}
precipRate: 0 none, 1 light, 2 moderate, 3 heavy. Give 24 hourly entries starting with the current hour. Convert compass wind directions to degrees (N 0, E 90, S 180, W 270). If a value is not published, estimate it from the forecast wording (e.g. "Mostly cloudy" = 80% cloud, "Chance Rain" = light rain).`;
  const data = await sample.json(prompt, { webSearch: true, modelTier: 'default', cache: false, signal });
  if (!data || typeof data !== 'object' || !data.current || !Array.isArray(data.hourly)) throw new Error('The weather answer was not in the expected form.');
  const c = { fetchedAt: Date.now(), source: 'claude', data };
  saveCache(c);
  return c;
}

/* ---- conditions at a moment ------------------------------------------ */
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const PRECIP = ['none', 'drizzle', 'rain', 'snow', 'sleet', 'thunderstorm'];
function norm(e, hourly) {
  let type = String(e.precipType || 'none').toLowerCase();
  if (!PRECIP.includes(type)) type = /thunder|storm/.test(type) ? 'thunderstorm' : /snow|flurr/.test(type) ? 'snow' : /sleet|ice|freez/.test(type) ? 'sleet' : /drizzle/.test(type) ? 'drizzle' : /rain|shower/.test(type) ? 'rain' : 'none';
  let rate = Math.max(0, Math.min(3, num(e.precipRate)));
  // an hourly "60% chance of showers" with no rate still means it is probably wet that hour
  if (hourly && type !== 'none' && rate === 0 && num(e.precipChancePct) >= 50) rate = 1;
  if (type !== 'none' && rate === 0) rate = 1;
  if (rate === 0) type = 'none';
  return {
    tempF: num(e.tempF, NaN), condition: String(e.condition || '').slice(0, 60),
    cloud: Math.max(0, Math.min(1, num(e.cloudPct, 30) / 100)),
    type, rate, windMph: Math.max(0, num(e.windMph, 5)), gustMph: num(e.gustMph, 0),
    windFrom: num(e.windFromDeg, 270), visMi: num(e.visibilityMi, 10), chance: num(e.precipChancePct, NaN),
  };
}
// localTimeToUTC: (y, mo, d, minutes) -> utc ms (America/New_York)
function parseLocal(s, localTimeToUTC) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})/.exec(String(s || ''));
  return m ? localTimeToUTC(+m[1], +m[2], +m[3], +m[4] * 60 + +m[5]) : NaN;
}
/** Weather at utc ms, or null when that moment is outside what the forecast covers. */
export function conditionsAt(cache, utc, localTimeToUTC) {
  if (!cache) return null;
  const D = cache.data;
  const now = Date.now();
  const obs = parseLocal(D.observedAt, localTimeToUTC);
  const hours = D.hourly.map((h) => ({ t: parseLocal(h.time, localTimeToUTC), w: norm(h, true) })).filter((h) => Number.isFinite(h.t)).sort((a, b) => a.t - b.t);
  // close to the real "now" (or the observation time): the observed conditions
  const ref = Number.isFinite(obs) && Math.abs(obs - now) < 3 * 3600e3 ? obs : now;
  if (Math.abs(utc - ref) <= 45 * 60e3 && Math.abs(utc - now) <= 90 * 60e3) return { ...norm(D.current, false), kind: 'now' };
  if (!hours.length || utc < hours[0].t - 30 * 60e3 || utc > hours[hours.length - 1].t + 60 * 60e3) return null;
  let i = 0;
  while (i < hours.length - 1 && hours[i + 1].t <= utc) i++;
  return { ...hours[i].w, kind: 'forecast', at: hours[i].t };
}
export function coverageText(cache, fmtTime) {
  if (!cache) return '';
  return `Forecast through ${fmtTime(cache.data.hourly[cache.data.hourly.length - 1]?.time)}`;
}

/* ---- the scene side --------------------------------------------------- */
const WET = /^(asphalt|pavers|concrete|siteconcrete|shingle|porchfloor|deckboards|granite_block|seatwall|poolcoping|ridgecap|fenceboards|pickets)$/;

export function createWeatherFX({ THREE, scene, roots, counts, azToWorld }) {
  const wv = new THREE.Vector3();
  const group = new THREE.Group();
  group.name = 'weather';
  group.frustumCulled = false;
  scene.add(group);

  /* rain: streaks recycled through a box round the camera (positions wrap with fract) */
  const BOX = new THREE.Vector3(32, 20, 32);     // m
  const makeSeeds = (n, pairs) => {
    const seed = new Float32Array(n * (pairs ? 2 : 1) * 3), end = new Float32Array(n * (pairs ? 2 : 1));
    for (let i = 0; i < n; i++) {
      const s = [Math.random(), Math.random(), Math.random()];
      for (let k = 0; k < (pairs ? 2 : 1); k++) {
        const j = i * (pairs ? 2 : 1) + k;
        seed.set(s, j * 3);
        end[j] = k;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(seed, 3));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return g;
  };
  const common = {
    uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uBox: { value: BOX },
    uVel: { value: new THREE.Vector3(0, -8, 0) }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0.85, 0.88, 0.92) },
    uLight: { value: 1 },
  };
  const wrapGLSL = `
    uniform float uTime; uniform vec3 uCenter, uBox, uVel;
    vec3 dropPos(vec3 seed) {
      vec3 p = fract(seed + (uVel * uTime) / uBox - (uCenter / uBox));
      return uCenter + (p - 0.5) * uBox;
    }`;
  const rainMat = new THREE.ShaderMaterial({
    uniforms: { ...common, uLen: { value: 0.045 } },
    vertexShader: `${wrapGLSL}
      uniform float uLen; attribute float aEnd; varying float vA;
      void main() {
        vec3 p = dropPos(position);
        p -= uVel * uLen * aEnd;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = length(mv.xyz);
        vA = (1.0 - aEnd * 0.7) * smoothstep(0.5, 2.0, d) * (1.0 - smoothstep(10.0, 16.0, d));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity, uLight; varying float vA;
      void main() { gl_FragColor = vec4(uColor * uLight, uOpacity * vA); }`,
    transparent: true, depthWrite: false, fog: false,
  });
  const snowMat = new THREE.ShaderMaterial({
    uniforms: { ...common, uSize: { value: 0.06 }, uPx: { value: 800 }, uSway: { value: 0.35 } },
    vertexShader: `${wrapGLSL}
      uniform float uSize, uPx, uSway; varying float vA;
      void main() {
        vec3 p = dropPos(position);
        float ph = position.x * 40.0 + position.z * 17.0;
        // flakes drift and tumble; harder in a strong wind
        float sw = uSway * (1.0 + 0.6 * sin(uTime * 0.37 + ph * 0.2));
        p.x += sin(uTime * 0.9 + ph) * sw; p.z += cos(uTime * 0.7 + ph * 1.3) * sw;
        p.y += sin(uTime * 1.9 + ph * 2.1) * 0.12 * sw;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        vA = smoothstep(0.4, 1.5, d) * (1.0 - smoothstep(10.0, 16.0, d));
        gl_PointSize = clamp(uSize * uPx / max(d, 0.1) * (0.75 + 0.5 * fract(ph * 0.618)), 1.0, 24.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity, uLight; varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5; float r = dot(c, c);
        if (r > 0.25) discard;
        gl_FragColor = vec4(uColor * uLight, uOpacity * vA * (1.0 - r * 3.2));
      }`,
    transparent: true, depthWrite: false, fog: false,
  });
  // snow-white flakes share the uniforms object with rain except colour
  snowMat.uniforms.uColor = { value: new THREE.Color(1, 1, 1) };
  let rain = null, snow = null;
  function build(q) {
    const n = counts[q] || counts.light;
    if (rain) { group.remove(rain); rain.geometry.dispose(); }
    if (snow) { group.remove(snow); snow.geometry.dispose(); }
    rain = new THREE.LineSegments(makeSeeds(n.rain, true), rainMat);
    snow = new THREE.Points(makeSeeds(n.snow, false), snowMat);
    for (const o of [rain, snow]) { o.frustumCulled = false; o.renderOrder = 5; o.visible = false; o.userData.noAO = true; group.add(o); }
  }
  build('light');

  /* whiteout veil: the sky isn't fogged, so in a blizzard a fog-coloured shell round the camera
     hides it (and anything past 400 m) */
  const veil = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), new THREE.MeshBasicMaterial({ color: 0xc8ccd2, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  veil.name = 'weather_veil';
  veil.frustumCulled = false;
  veil.renderOrder = -1;
  veil.visible = false;
  group.add(veil);

  /* lightning: a cold flash of ambient light, plus a brief brightening of the sky */
  const flash = new THREE.HemisphereLight(0xd8e2ff, 0x30343c, 0);
  group.add(flash);
  let flashT = 0, nextFlash = 4, wClock = 0;

  /* wet surfaces: darker and glossier */
  const wetMats = [];
  const seen = new Set();
  for (const r of roots) r && r.traverse((o) => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) if (m && !seen.has(m) && WET.test(m.name || '') && m.color && 'roughness' in m) {
      seen.add(m);
      wetMats.push({ m, r: m.roughness, c: m.color.clone(), e: m.envMapIntensity ?? 1 });
    }
  });
  let wet = 0, wetTarget = 0;
  function applyWet(k) {
    for (const w of wetMats) {
      w.m.roughness = w.r * (1 - 0.55 * k);
      w.m.color.copy(w.c).multiplyScalar(1 - 0.32 * k);
      w.m.envMapIntensity = w.e * (1 + 0.6 * k);
    }
  }

  let cur = null;          // normalised conditions, or null
  const fx = {
    group,
    setQuality: build,
    /** w: conditions from conditionsAt(), or null for none */
    set(w) {
      cur = w;
      wetTarget = w && w.type !== 'none' && w.type !== 'snow' ? Math.min(1, 0.45 + 0.2 * w.rate) : 0;
      if (!w) wetTarget = 0;
    },
    get conditions() { return cur; },
    /** cloud cover 0..1 for the sky, or null to leave the user's slider */
    clouds() {
      if (!cur) return null;
      const min = cur.type === 'none' ? 0 : cur.type === 'drizzle' ? 0.8 : 0.9;
      return Math.max(cur.cloud, min);
    },
    /** foliage sway factor */
    wind() { return cur ? THREE.MathUtils.clamp(0.3 + cur.windMph / 9, 0.3, 3.2) : 1; },
    /** 0..1: how far fog should turn snow-white (a blizzard's whiteout) */
    whiteout() { return cur && (cur.type === 'snow' || cur.type === 'sleet') ? Math.max(0, Math.min(1, (1.5 - cur.visMi) / 1.4)) : 0; },
    /** FogExp2 density (world m) for the visibility and the precipitation */
    fogDensity(base) {
      if (!cur) return base;
      const vis = Math.max(0.03, cur.visMi) * 1609;
      let d = Math.max(base, 1.7 / vis);
      if (cur.type !== 'none') d = Math.max(d, base * (1.15 + 0.35 * cur.rate));
      return Math.min(d, 0.035);
    },
    update(dt, t, camera, opts) {
      const { indoors, light, still } = opts;
      // precipitation keeps falling even with Reduce Motion on (it is the point of the weather);
      // only the lightning respects it
      wClock += dt;
      common.uTime.value = wClock;
      common.uCenter.value.copy(camera.position);
      common.uLight.value = light;
      const type = cur ? cur.type : 'none';
      const k = cur ? cur.rate / 3 : 0;
      // wind blows toward (from + 180°), turned into the scene's axes by the sun's azimuth mapping
      const wm = cur ? Math.min(cur.windMph, 40) * 0.447 * 0.55 : 0;      // m/s, a little damped near the ground
      if (cur) azToWorld((cur.windFrom + 180) % 360, wv); else wv.set(0, 0, 0);
      wv.y = 0; if (wv.lengthSq() > 0) wv.normalize();
      const wx = wv.x * wm, wz = wv.z * wm;
      const isRain = type === 'rain' || type === 'drizzle' || type === 'thunderstorm' || type === 'sleet';
      // a blizzard: on top of the flakes, fine snow driven nearly flat as short white streaks
      const driven = type === 'snow' && cur.windMph > 20;
      rain.visible = (isRain || driven) && !indoors;
      common.uColor.value.setRGB(...(driven ? [1, 1, 1] : [0.85, 0.88, 0.92]));
      veil.position.copy(camera.position);
      const wo = fx.whiteout();
      veil.visible = wo > 0.02;
      veil.material.opacity = Math.min(0.97, wo);
      if (opts.fogColor) veil.material.color.copy(opts.fogColor);
      snow.visible = (type === 'snow' || type === 'sleet') && !indoors;
      if (rain.visible && driven) {
        rainMat.uniforms.uOpacity.value = 0.38;
        rainMat.uniforms.uLen.value = 0.09;
        rain.geometry.setDrawRange(0, rain.geometry.attributes.position.count & ~1);
      } else if (rain.visible) {
        const drizzle = type === 'drizzle';
        rainMat.uniforms.uOpacity.value = drizzle ? 0.3 : 0.32 + 0.3 * k;
        rainMat.uniforms.uLen.value = drizzle ? 0.025 : 0.065;
        common.uVel.value.set(wx, drizzle ? -4.5 : -8.5, wz);
        rain.geometry.setDrawRange(0, Math.round(rain.geometry.attributes.position.count * (drizzle ? 0.45 : 0.35 + 0.65 * k)) & ~1);
      }
      if (snow.visible) {
        snowMat.uniforms.uOpacity.value = 0.9;
        if (!rain.visible || driven) common.uVel.value.set(wx * (cur.windMph > 20 ? 1.1 : 0.6), cur.windMph > 20 ? -1.6 : -1.1, wz * (cur.windMph > 20 ? 1.1 : 0.6));
        snowMat.uniforms.uSway.value = 0.35 + Math.min(cur.windMph, 40) * 0.03;
        snow.geometry.setDrawRange(0, Math.round(snow.geometry.attributes.position.count * (type === 'sleet' ? 0.3 : 0.3 + 0.7 * k)));
      }
      if (opts.px) snowMat.uniforms.uPx.value = opts.px;
      // surfaces get wet over a minute or so of rain, dry a little slower
      const target = wetTarget;
      wet += (target - wet) * Math.min(1, dt * (target > wet ? 0.6 : 0.3));
      if (Math.abs(wet - (fx._lastWet ?? -1)) > 0.01) { applyWet(wet); fx._lastWet = wet; }
      // lightning
      if (type === 'thunderstorm' && !still) {
        nextFlash -= dt;
        if (nextFlash <= 0) { flashT = 0.35; nextFlash = 5 + Math.random() * 14; }
      }
      if (flashT > 0) {
        flashT = Math.max(0, flashT - dt);
        const f = flashT / 0.35;
        flash.intensity = 6 * f * f * (0.6 + 0.4 * Math.sin(f * 40));
      } else flash.intensity = 0;
      return flash.intensity;
    },
    // the exterior styles recolor some of the surfaces that darken when wet: dryColor(m) is a material's
    // color without the rain, and recolored(m) takes the color it has just been given as the dry one
    dryColor(m) { const w = wetMats.find((x) => x.m === m); return w ? w.c : m.color; },
    recolored(m) { const w = wetMats.find((x) => x.m === m); if (w) { w.c.copy(m.color); applyWet(wet); } },
    setWetNow(k) { wet = k; applyWet(k); fx._lastWet = k; },
  };
  return fx;
}

/* ---- text ------------------------------------------------------------- */
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export function describe(w) {
  if (!w) return '';
  const parts = [];
  if (Number.isFinite(w.tempF)) parts.push(`${Math.round(w.tempF)}°F`);
  if (w.condition) parts.push(w.condition.toLowerCase());
  if (w.windMph >= 1) parts.push(`wind ${COMPASS[Math.round(((w.windFrom % 360) + 360) % 360 / 22.5) % 16]} ${Math.round(w.windMph)} mph`);
  else parts.push('calm');
  if (w.kind === 'forecast' && Number.isFinite(w.chance) && w.chance > 0) parts.push(`${Math.round(w.chance)}% chance of precipitation`);
  if (w.visMi < 3) parts.push(`visibility ${w.visMi < 1 ? w.visMi.toFixed(1) : Math.round(w.visMi)} mi`);
  return parts.join(', ');
}
