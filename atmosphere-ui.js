// The panel UI of atmosphere.js: date and time controls, the Weather tab, the pool sun map, walk mode,
// doors and photo mode. setupAtmosphere() calls setupUI() with what it needs. Values that change on
// either side live on the shared `live` object; what the UI builds is published on `ui` as soon as
// it exists, because the render code calls back into it while the UI is still being set up.
import * as THREE from 'three';
import { solarPosition, utcToZoned, compassPoint } from './sun.js';
import { isFresh, fetchForecast, fetchFile, saveCache, describe as describeWeather } from './weather.js';
import { RAMP_CSS } from './sunmap.js';
import { phaseName } from './moon.js';
import { drawSkyChart, moonIcon } from './skychart.js';
import { createWalk } from './walk.js';
import { createDoorControls } from './doors.js';

export function setupUI(c) {
  const { LOT, QUALITY, SITE, applyQuality, applySun, camera, controls, envScene, fill, fx, grass, house, interiorDoors, live, plan, rebuildEnv, renderer, scene, sky, snow, stage, state, sunMap, sunPath, wxEl, wxfx, yAt, ui } = c;
  ui.renderUI = renderUI; ui.setDateString = setDateString; ui.setNow = setNow; ui.setSnowDepth = setSnowDepth; ui.renderWeather = renderWeather; ui.refreshWeather = refreshWeather; ui.setLive = setLive; ui.runSunMap = runSunMap; ui.takePhoto = takePhoto;
  /* ---- UI ----------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);
  const el = {
    date: $('sun-date'), time: $('sun-time'), timeOut: $('sun-time-out'), now: $('sun-now'), play: $('sun-play'),
    readout: $('sun-readout'), times: $('sun-times'), clouds: $('sky-clouds'), quality: $('quality'),
    seasonal: $('seasonal'), wind: $('wind'), chart: $('sky-chart'), moonIco: $('moon-icon'), moonOut: $('moon-readout'),
    moonTimes: $('moon-times'), walk: $('walk-toggle'), walkQuick: $('walk-quick'), sunPath3d: $('sunpath3d'), needle: $('compass-needle'), presets: [...document.querySelectorAll('[data-preset]')],
  }; ui.el = el;
  const fmt = (m) => {
    if (m == null) return '—';
    m = Math.round(m);
    const h = Math.floor(m / 60) % 24, mi = m % 60;
    return `${((h + 11) % 12) + 1}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  };
  const pad = (n) => String(n).padStart(2, '0');
  function renderUI() {
    if (!live.info) return;
    const { sp, times, tzName } = live.info;
    if (el.date) el.date.value = `${state.y}-${pad(state.mo)}-${pad(state.d)}`;
    if (el.time && document.activeElement !== el.time) el.time.value = String(Math.round(state.minutes));
    if (el.time) el.time.setAttribute('aria-valuetext', `${fmt(state.minutes)} ${tzName}`);
    if (el.timeOut) el.timeOut.textContent = `${fmt(state.minutes)} ${tzName}`;
    if (el.readout) {
      const up = sp.elevation >= -0.833;
      el.readout.textContent = up
        ? `Sun ${sp.azimuth.toFixed(1)}° ${compassPoint(sp.azimuth)}, ${sp.elevation.toFixed(1)}° above the horizon`
        : `Sun below the horizon (${sp.elevation.toFixed(1)}°), ${sp.elevation > -6 ? 'civil twilight' : sp.elevation > -12 ? 'nautical twilight' : sp.elevation > -18 ? 'astronomical twilight' : 'night'}`;
    }
    const sum = document.getElementById('sun-summary');
    if (sum) {
      const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][state.mo - 1];
      sum.textContent = `${mon} ${state.d} · ${fmt(state.minutes)}`;
    }
    if (el.times) el.times.textContent = `Sunrise ${fmt(times.sunrise)} · Solar noon ${fmt(times.noon)} (${times.noonElevation.toFixed(1)}°) · Sunset ${fmt(times.sunset)}`;
    const mp = live.info.mp;
    if (el.moonOut) {
      const pct = Math.round(mp.fraction * 100);
      el.moonOut.textContent = `${phaseName(mp.phase)}, ${pct}% lit · ` + (mp.elevation > -0.5
        ? `${mp.elevation.toFixed(0)}° up in the ${compassPoint(mp.azimuth)}`
        : 'below the horizon');
    }
    if (el.moonTimes) el.moonTimes.textContent = `Moonrise ${live.moonDay.rise == null ? 'none today' : fmt(live.moonDay.rise)} · Moonset ${live.moonDay.set == null ? 'none today' : fmt(live.moonDay.set)}`;
    if (el.moonIco) moonIcon(el.moonIco, mp);
    if (el.chart) drawSkyChart(el.chart, {
      path: live.dayPath, houseBearing: SITE.planNorth,
      sun: { azimuth: sp.azimuth, elevation: sp.elevation },
      moon: { azimuth: mp.azimuth, elevation: mp.elevation, fraction: mp.fraction, waxing: mp.waxing },
    });
  }
  function setDateString(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    if (!m) return;
    state.y = +m[1]; state.mo = +m[2]; state.d = +m[3];
    applySun(true);
  }
  function setNow() {
    const z = utcToZoned(SITE.tz, Date.now());
    state.y = z.y; state.mo = z.mo; state.d = z.d; state.minutes = z.minutes;
    applySun(true);
  }
  el.date && el.date.addEventListener('change', () => setDateString(el.date.value));
  el.time && el.time.addEventListener('input', () => { state.minutes = +el.time.value; applySun(); });
  el.now && el.now.addEventListener('click', setNow);
  live.playing = false;
  const setPlaying = (p) => { live.playing = p; if (el.play) { el.play.setAttribute('aria-pressed', String(p)); el.play.textContent = p ? 'Pause' : 'Play day'; } }; ui.setPlaying = setPlaying;
  el.play && el.play.addEventListener('click', () => setPlaying(!live.playing));
  el.presets.forEach((b) => b.addEventListener('click', () => {
    const [mo, d] = b.dataset.preset.split('-').map(Number);
    state.mo = mo; state.d = d;
    applySun(true);
  }));
  el.clouds && el.clouds.addEventListener('input', () => {
    state.clouds = state.userClouds = +el.clouds.value / 100;
    if (state.preset === 'sunny' || state.preset === 'cloudy') { state.preset = null; saveWx(); }
    applySun();
  });
  el.quality && el.quality.addEventListener('change', () => applyQuality(el.quality.value));
  el.seasonal && el.seasonal.addEventListener('change', () => { state.seasonal = el.seasonal.checked; applySun(); });
  el.wind && el.wind.addEventListener('change', () => { state.wind = el.wind.checked; });

  /* ---- hand-set weather and snow cover (Weather tab) ----------------- */
  const wxBtns = [...document.querySelectorAll('[data-wx]')];
  const snowEl = { depth: $('snow-depth'), out: $('snow-depth-out'), trees: $('snow-trees') };
  function saveWx() {
    try { localStorage.setItem('houseWeatherManual', JSON.stringify({ preset: state.preset, depth: snow.depth, trees: snow.onTrees, byHand: state.snowSetByHand })); } catch (e) { /* ignore */ }
  }
  function setSnowDepth(d, byHand) {
    snow.set(d, snowEl.trees ? snowEl.trees.checked : true);
    if (byHand != null) state.snowSetByHand = byHand;
    if (snowEl.depth && document.activeElement !== snowEl.depth) snowEl.depth.value = String(snow.depth);
    if (snowEl.out) snowEl.out.textContent = snow.depth > 0 ? `${snow.depth}"` : 'none';
    saveWx();
  }
  function setPreset(p) {
    if (state.live) setLive(false);
    state.preset = state.preset === p ? null : p;        // pressing the lit button again clears it
    if (state.preset === 'sunny') state.clouds = state.userClouds = 0.05;
    if (state.preset === 'cloudy') state.clouds = state.userClouds = 0.9;
    if (!state.preset) state.clouds = state.userClouds;
    if (el.clouds) el.clouds.value = String(Math.round(state.clouds * 100));
    if (state.preset === 'snow' && snow.depth === 0) setSnowDepth(4, false);
    if (state.preset === 'blizzard' && snow.depth < 8) setSnowDepth(8, false);
    saveWx();
    applySun(true);
  }
  wxBtns.forEach((b) => b.addEventListener('click', () => setPreset(b.dataset.wx)));
  snowEl.depth && snowEl.depth.addEventListener('input', () => setSnowDepth(+snowEl.depth.value, true));
  snowEl.trees && snowEl.trees.addEventListener('change', () => setSnowDepth(snow.depth, null));
  {
    let m = null;
    try { m = JSON.parse(localStorage.getItem('houseWeatherManual') || 'null'); } catch (e) { /* ignore */ }
    if (m) {
      if (snowEl.trees && m.trees === false) snowEl.trees.checked = false;
      state.snowSetByHand = !!m.byHand;
      if (m.depth > 0) setSnowDepth(m.depth, null);
      if (m.preset) {
        state.preset = m.preset;
        if (m.preset === 'sunny') state.clouds = state.userClouds = 0.05;
        if (m.preset === 'cloudy') state.clouds = state.userClouds = 0.9;
        applySun(true);
      }
    }
  }

  /* ---- live weather UI ---------------------------------------------- */
  live.wxUiReady = true;
  const clockText = (ms) => { const z = utcToZoned(SITE.tz, ms); return fmt(z.minutes); };
  function renderWeather() {
    if (!wxEl.status || !live.wxUiReady) return;
    wxBtns.forEach((b) => b.setAttribute('aria-pressed', String(!state.live && state.preset === b.dataset.wx)));
    if (el.clouds) {
      el.clouds.disabled = !!(state.live && wxfx.conditions);
      if (document.activeElement !== el.clouds) el.clouds.value = String(Math.round(state.clouds * 100));
    }
    if (wxEl.refresh) wxEl.refresh.hidden = !state.live || live.wxAvail !== 'yes';
    let msg = '';
    if (live.wxAvail === 'no' && !(state.live && live.liveCache)) msg = 'No live forecast is available yet.';
    else if (!state.live) msg = '';
    else if (live.wxBusy) msg = 'Getting the latest conditions and hourly forecast… this takes up to a minute.';
    else if (live.wxError) msg = live.wxError;
    else if (!live.liveCache) msg = 'No forecast yet.';
    else {
      const w = wxfx.conditions;
      const age = (Date.now() - live.liveCache.fetchedAt) / 3600e3;
      const upd = age > 20 ? `forecast from ${Math.round(age / 24) || 1} day(s) ago` : age > 3 ? `forecast is ${Math.round(age)} hours old` : `updated ${clockText(live.liveCache.fetchedAt)}`;
      if (w) msg = `${w.kind === 'now' ? 'Now' : `Forecast for ${clockText(w.at)}`}: ${describeWeather(w)}. (${upd})`;
      else msg = `This date and time is outside the forecast, so your own cloud setting is used. Press Now to see the live weather. (${upd})`;
    }
    wxEl.status.textContent = msg;
    if (wxEl.src) {
      wxEl.src.replaceChildren();
      const srcs = state.live && live.liveCache && Array.isArray(live.liveCache.data.sources) ? live.liveCache.data.sources : [];
      const ok = srcs.filter((x) => x && typeof x.url === 'string' && /^https:\/\//.test(x.url)).slice(0, 3);
      if (ok.length) {
        wxEl.src.append('Source: ');
        ok.forEach((x, i) => {
          const a = document.createElement('a');
          a.href = x.url; a.target = '_blank'; a.rel = 'noopener';
          a.textContent = String(x.title || new URL(x.url).hostname).slice(0, 60);
          if (i) wxEl.src.append(' · ');
          wxEl.src.append(a);
        });
      }
    }
  }
  async function refreshWeather(force) {
    if (live.wxBusy || !state.live) return;
    if (!force && isFresh(live.liveCache)) { applySun(true); return; }
    live.wxBusy = true; live.wxError = ''; renderWeather();
    try {
      // 1) the forecast file published beside the page (refreshed on a schedule)
      const f = await fetchFile();
      if (f && (Date.now() - f.fetchedAt < 3 * 3600e3 || !live.sampleFn)) { live.liveCache = f; saveCache(f); live.wxAvail = 'yes'; }
      // 2) otherwise ask Claude, where this viewer offers web search
      else if (live.sampleFn) {
        const z = utcToZoned(SITE.tz, Date.now());
        live.liveCache = await fetchForecast(live.sampleFn, `${z.y}-${pad(z.mo)}-${pad(z.d)} ${fmt(z.minutes)}`);
      } else if (!live.liveCache) throw new Error('no forecast has been published yet');
    } catch (e) {
      const code = e && e.code;
      live.wxError = code === 'not_granted' ? 'Live weather was not allowed to ask Claude. Turn it off and on to be asked again.'
        : code === 'rate_limited' ? 'Claude is busy or your usage limit was reached. Try Refresh in a while.'
        : `Could not get the forecast (${String((e && e.message) || e).slice(0, 120)}).`;
      if (live.liveCache) live.wxError += ' Showing the last forecast.';
    }
    live.wxBusy = false;
    applySun(true);
  }
  function setLive(on) {
    if (on === state.live) return;
    state.live = on;
    try { localStorage.setItem('houseLiveWeather', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (wxEl.toggle) wxEl.toggle.checked = on;
    if (on) {
      state.preset = null; saveWx();
      state.userClouds = state.clouds;
      state.follow = true;
      setPlaying(false);
      setNow();
      refreshWeather(false);
    } else {
      live.wxError = '';
      state.clouds = state.userClouds;
      if (el.clouds) el.clouds.value = String(Math.round(state.clouds * 100));
      applySun(true);
    }
  }
  wxEl.toggle && wxEl.toggle.addEventListener('change', () => setLive(wxEl.toggle.checked));
  wxEl.refresh && wxEl.refresh.addEventListener('click', () => refreshWeather(true));
  // moving the clock by hand stops it following real time; Now starts it again
  el.time && el.time.addEventListener('input', () => { state.follow = false; });
  el.date && el.date.addEventListener('change', () => { state.follow = false; });
  el.presets.forEach((b) => b.addEventListener('click', () => { state.follow = false; }));
  el.play && el.play.addEventListener('click', () => { state.follow = false; });
  el.now && el.now.addEventListener('click', () => { state.follow = true; if (state.live) refreshWeather(false); });
  setInterval(() => {
    if (!state.live || document.visibilityState !== 'visible') return;
    if (state.follow && !live.playing) setNow();
    if (!isFresh(live.liveCache)) refreshWeather(false);
  }, 60 * 1000);
  (async () => {
    const file = await fetchFile();
    if (file && (!live.liveCache || file.fetchedAt >= live.liveCache.fetchedAt)) { live.liveCache = file; saveCache(file); }
    try {
      const s = window.claude && window.claude.use ? await window.claude.use('sample') : null;
      const lim = s && s.limits ? await s.limits() : null;
      if (s && lim && lim.webSearch) live.sampleFn = s;
    } catch (e) { /* no Claude here */ }
    live.wxAvail = file || live.sampleFn ? 'yes' : 'no';
    if (wxEl.toggle) wxEl.toggle.disabled = live.wxAvail !== 'yes' && !live.liveCache;
    let saved = null;
    try { saved = localStorage.getItem('houseLiveWeather'); } catch (e) { /* ignore */ }
    if (saved === '1' && (live.wxAvail === 'yes' || live.liveCache)) setLive(true);
    else renderWeather();
  })();

  // start: today, at the current time if the sun is up, otherwise 2 PM
  {
    const z = utcToZoned(SITE.tz, Date.now());
    state.y = z.y; state.mo = z.mo; state.d = z.d; state.minutes = z.minutes;
    const sp = solarPosition(Date.now(), SITE.lat, SITE.lon);
    if (sp.elevation < 4) state.minutes = 14 * 60;
    if (el.clouds) state.clouds = state.userClouds = +el.clouds.value / 100;
  }
  const small = Math.min(screen.width || 1920, screen.height || 1080) < 700;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  let savedQ = null;
  try { savedQ = localStorage.getItem('houseQuality'); } catch (e) { /* private mode */ }
  const startQ = QUALITY[savedQ] ? savedQ : small ? 'light' : touch ? 'heavy' : 'desktop';
  if (el.quality) el.quality.value = startQ;
  applyQuality(startQ);
  applySun(true);
  live.applySunReady = true;
  rebuildEnv();
  live.envDue = 0;

  /* ---- pool sun map (sunmap.js): Jun-Sep hours of direct sun over the NE back yard ---- */
  const sm = { box: $('sunmap'), legend: $('sunmap-legend'), ramp: $('sunmap-ramp'), lo: $('sunmap-lo'), hi: $('sunmap-hi'), note: $('sunmap-note') };
  if (sm.ramp) sm.ramp.style.background = RAMP_CSS;
  async function runSunMap(opts = {}) {
    if (!sunMap.result) {
      if (sm.legend) sm.legend.hidden = false;
      if (sm.box) sm.box.disabled = true;
      const say = (f) => { if (sm.note) sm.note.textContent = `Simulating June–September sun and shadows… ${Math.round(f * 100)}%`; };
      say(0);
      try { await sunMap.compute({ ...opts, onProgress: say }); }
      finally { if (sm.box) sm.box.disabled = false; applySun(true); }
    }
    const r = sunMap.result;
    if (!r) return;
    sunMap.show(true);
    if (sm.legend) sm.legend.hidden = false;
    if (sm.lo) sm.lo.textContent = `${r.lo.toFixed(1)} h`;
    if (sm.hi) sm.hi.textContent = `${r.hi.toFixed(1)} h`;
    if (sm.note) {
      const b = r.best;
      sm.note.textContent = b
        ? `Dashed box: the sunniest 16×32 ft pool spot, ${b.avg.toFixed(1)} h of direct sun a day on average, ${Math.round(LOT.x1 - b.x1)} ft from the east line, ${Math.round(b.z0 - LOT.z0)} ft from the back line and ${Math.round(Math.max(b.x0 - 47.7, -b.z1, 0))} ft from the house (5 ft setbacks). Lines mark each whole hour.`
        : 'Lines mark each whole hour of direct sun.';
    }
    // look down on the corner
    const c = plan.localToWorld(new THREE.Vector3(30, 95, 55)), t = plan.localToWorld(new THREE.Vector3(64, 0, -6));
    camera.position.copy(c); controls.target.copy(t); controls.update();
  }
  if (sm.box) sm.box.addEventListener('change', () => {
    if (sm.box.checked) runSunMap();
    else { sunMap.show(false); if (sm.legend) sm.legend.hidden = true; }
  });

  /* ---- first-person walk (walk.js) -------------------------------- */
  const walk = createWalk({
    stage, camera, controls, plan, groundAt: yAt, roots: [house, fx],
    hud: { root: $('walk-hud'), stick: $('walk-stick'), knob: $('walk-knob'), exit: $('walk-exit') },
    onChange: (on) => {
      for (const b of [el.walk, el.walkQuick]) if (b) b.setAttribute('aria-pressed', String(on));
      if (el.walk) el.walk.textContent = on ? 'Stop walking' : 'Walk around (first person, 5.5 ft eye height)';
      if (el.walkQuick) el.walkQuick.textContent = on ? 'Orbit' : 'Walk';
      document.body.classList.toggle('walking', on);
      const hint = stage.shadowRoot && stage.shadowRoot.querySelector('.note');
      if (hint) hint.style.visibility = on ? 'hidden' : '';
      if (on && window.matchMedia('(max-width: 720px)').matches && window.setSunPanelOpen) window.setSunPanelOpen(false);
    },
  }); ui.walk = walk;
  for (const b of [el.walk, el.walkQuick]) b && b.addEventListener('click', () => (walk.active ? walk.exit() : walk.enter()));
  // interior doors: tap one, or E / Space for the one you're facing
  const doorCtl = createDoorControls({ stage, camera, renderer, doors: interiorDoors, isWalking: () => walk.active }); ui.doorCtl = doorCtl;
  // picking a saved view leaves walk mode first (capture: before the view moves the camera)
  document.addEventListener('click', (e) => { if (walk.active && e.target.closest && e.target.closest('[data-view]')) walk.exit(); }, true);
  el.sunPath3d && el.sunPath3d.addEventListener('change', () => { sunPath.group.visible = el.sunPath3d.checked; });

  /* ---- photo mode: a path-traced still (photo.js, loaded on demand) ---- */
  const PHOTO = {
    light: { samples: 48, pr: 1, bounces: 3, tiles: 4, textureSize: 256, detail: 16, budget: 1000000 },
    heavy: { samples: 128, pr: 1.25, bounces: 3, tiles: 4, textureSize: 512, detail: 26, budget: 1800000 },
    desktop: { samples: 400, pr: 2, bounces: 5, tiles: 2, textureSize: 1024, detail: 60, budget: 5000000 },
  }; ui.PHOTO = PHOTO;
  let photoJob = null;
  const ph = {
    ui: $('photo-ui'), status: $('photo-status'), fill: $('photo-bar-fill'), img: $('photo-img'),
    stop: $('photo-stop'), cancel: $('photo-cancel'), save: $('photo-save'), close: $('photo-close'),
  };
  function photoReset(busy) {
    ph.ui.hidden = false;
    ph.img.hidden = true; ph.save.hidden = true; ph.close.hidden = true;
    ph.stop.hidden = !busy; ph.cancel.hidden = !busy;
    ph.fill.style.width = '0%';
  }
  async function takePhoto() {
    if (photoJob || !ph.ui) return;
    const wasWalking = walk.active;
    photoReset(true);
    document.body.classList.add('photo-busy');
    const lights = [];
    scene.traverse((o) => { if ((o.isDirectionalLight || o.isSpotLight || o.isPointLight) && o !== fill && o.visible && o.intensity > 0) lights.push(o); });
    // phones never get the desktop photo; and if a photo didn't finish last time (the page was
    // killed, usually for memory), use the lightest settings
    let crashed = false;
    try { crashed = localStorage.getItem('photoRunning') === '1'; localStorage.setItem('photoRunning', '1'); } catch (e) { /* private mode */ }
    const phone = touch || small;
    const preset = (crashed || live.quality === 'light') && phone ? PHOTO.light : phone ? PHOTO.heavy : PHOTO[live.quality] || PHOTO.heavy;
    if (crashed && phone) ph.status.textContent = 'Using lighter photo settings, since the last photo did not finish…';
    const { startPhoto } = await import('./photo.js');
    photoJob = startPhoto({
      renderer, camera, roots: [house, fx], skip: [grass], lights, envScene, sky,
      environmentIntensity: scene.environmentIntensity, preset,
      ui: { onStatus: (t, f) => { ph.status.textContent = t; ph.fill.style.width = `${Math.round(f * 100)}%`; } },
      pause: () => { renderer.setAnimationLoop(null); controls.enabled = false; },
      resume: () => { controls.enabled = !wasWalking; renderer.setAnimationLoop(c.get_loop()); },
    });
    let url = null, err = null;
    try { url = await photoJob.done; } catch (e) { err = e; console.error(e); }
    photoJob = null;
    try { localStorage.removeItem('photoRunning'); } catch (e) { /* private mode */ }
    document.body.classList.remove('photo-busy');
    photoReset(false);
    ph.close.hidden = false;
    if (url) {
      const stamp = `${state.y}-${pad(state.mo)}-${pad(state.d)}-${pad(Math.floor(state.minutes / 60))}${pad(Math.round(state.minutes % 60))}`;
      ph.img.src = url; ph.img.hidden = false;
      ph.save.href = url; ph.save.download = `house-photo-${stamp}.jpg`; ph.save.hidden = false;
      ph.status.textContent = 'Done. Save it, or close to go back to the live view.';
      ph.fill.style.width = '100%';
    } else {
      ph.status.textContent = err ? `The photo couldn't be rendered on this device (${err.message || err}).` : 'Canceled.';
      if (!err) setTimeout(() => { if (!photoJob) ph.ui.hidden = true; }, 900);
    }
  }
  if (ph.ui) {
    ph.stop.addEventListener('click', () => photoJob && photoJob.stop(true));
    ph.cancel.addEventListener('click', () => photoJob && photoJob.stop(false));
    ph.close.addEventListener('click', () => { ph.ui.hidden = true; ph.img.removeAttribute('src'); });
    // the camera icon sits with the export menu (⋯), plus a menu entry
    const tb = stage.shadowRoot && stage.shadowRoot.querySelector('.toolbar');
    if (tb) {
      const cam = document.createElement('button');
      cam.type = 'button';
      cam.className = 'more';
      cam.title = 'Photo mode: path-traced still of this view';
      cam.setAttribute('aria-label', 'Photo mode: render a path-traced still of this view');
      cam.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M2.5 6.5h3l1.5-2h6l1.5 2h3v9h-15z"/><circle cx="10" cy="11" r="3.1" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
      cam.addEventListener('click', takePhoto);
      const more = tb.querySelector('.more');
      tb.insertBefore(cam, more);
      const menu = tb.querySelector('.menu');
      if (menu) {
        const mi = document.createElement('button');
        mi.type = 'button'; mi.setAttribute('role', 'menuitem');
        mi.textContent = 'Photo (path traced)';
        mi.addEventListener('click', () => { menu.classList.remove('open'); takePhoto(); });
        menu.appendChild(mi);
      }
    }
  }

}
