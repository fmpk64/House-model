/*
 * Solar position for a place and instant — NOAA's solar calculator algorithm
 * (Meeus, "Astronomical Algorithms"), good to about 0.01° for years 1800–2100,
 * with NOAA's atmospheric refraction correction near the horizon.
 *
 * Also: wall-clock time in an IANA time zone <-> UTC, so the page can take the
 * date and time as they read on a clock at the house (EST / EDT).
 */

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const mod = (a, n) => ((a % n) + n) % n;

/** Sun position at a UTC instant (ms since epoch).
 *  Returns degrees: azimuth clockwise from true north, apparent elevation above
 *  the horizon (refraction included), declination, equation of time (minutes). */
export function solarPosition(utcMs, lat, lon) {
  const jd = utcMs / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525;

  const L0 = mod(280.46646 + T * (36000.76983 + T * 0.0003032), 360);
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const Mr = M * RAD;
  const C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T))
    + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T)
    + Math.sin(3 * Mr) * 0.000289;
  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * RAD);

  const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD));
  const y = Math.tan((eps * RAD) / 2) ** 2;
  const L0r = L0 * RAD;
  const eqTime = 4 * DEG * (y * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr)
    + 4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r)
    - 0.5 * y * y * Math.sin(4 * L0r) - 1.25 * e * e * Math.sin(2 * Mr));

  const minutesUTC = mod(utcMs / 60000, 1440);
  const tst = mod(minutesUTC + eqTime + 4 * lon, 1440);    // true solar time, minutes
  let ha = tst / 4 - 180;                                     // hour angle, degrees
  if (ha < -180) ha += 360;

  const latr = lat * RAD, har = ha * RAD;
  const cosZ = Math.min(1, Math.max(-1,
    Math.sin(latr) * Math.sin(decl) + Math.cos(latr) * Math.cos(decl) * Math.cos(har)));
  const zen = Math.acos(cosZ);
  const elevGeo = 90 - zen * DEG;

  let az;
  const sz = Math.sin(zen);
  if (Math.abs(sz) < 1e-9) {
    az = 180;
  } else {
    const azDen = Math.cos(latr) * sz;
    let a = ((Math.sin(latr) * cosZ) - Math.sin(decl)) / azDen;
    a = Math.min(1, Math.max(-1, a));
    az = ha > 0 ? mod(Math.acos(a) * DEG + 180, 360) : mod(540 - Math.acos(a) * DEG, 360);
  }

  // atmospheric refraction (NOAA), in degrees
  let refr = 0;
  if (elevGeo <= 85) {
    const te = Math.tan(elevGeo * RAD);
    if (elevGeo > 5) refr = 58.1 / te - 0.07 / te ** 3 + 0.000086 / te ** 5;
    else if (elevGeo > -0.575) refr = 1735 + elevGeo * (-518.2 + elevGeo * (103.4 + elevGeo * (-12.79 + elevGeo * 0.711)));
    else refr = -20.772 / te;
    refr /= 3600;
  }

  return { azimuth: az, elevation: elevGeo + refr, geometricElevation: elevGeo, declination: decl * DEG, eqTime };
}

/* ---- time zones ------------------------------------------------------ */
const fmtCache = new Map();
function partsIn(tz, utcMs) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    fmtCache.set(tz, f);
  }
  const p = {};
  for (const { type, value } of f.formatToParts(new Date(utcMs))) p[type] = value;
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second };
}
/** Offset of the zone from UTC at an instant, in minutes (EST = -300). */
export function zoneOffsetMinutes(tz, utcMs) {
  const p = partsIn(tz, utcMs);
  const asUTC = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
  return Math.round((asUTC - Math.floor(utcMs / 1000) * 1000) / 60000);
}
/** Wall-clock date + minutes-after-midnight in the zone -> UTC ms. */
export function zonedToUTC(tz, y, mo, d, minutes) {
  const guess = Date.UTC(y, mo - 1, d, 0, 0) + minutes * 60000;
  let off = zoneOffsetMinutes(tz, guess - 0);
  let utc = guess - off * 60000;
  const off2 = zoneOffsetMinutes(tz, utc);
  if (off2 !== off) utc = guess - off2 * 60000;
  return utc;
}
/** UTC ms -> wall-clock { y, mo, d, minutes } in the zone. */
export function utcToZoned(tz, utcMs) {
  const p = partsIn(tz, utcMs);
  return { y: p.y, mo: p.mo, d: p.d, minutes: p.h * 60 + p.mi };
}
export function zoneAbbrev(tz, utcMs) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' });
  const part = f.formatToParts(new Date(utcMs)).find((p) => p.type === 'timeZoneName');
  return part ? part.value : '';
}

/** Sunrise / solar noon / sunset (wall-clock minutes in the zone) for a local date.
 *  Sunrise and sunset are when the sun's upper limb crosses the horizon
 *  (apparent elevation -0.833°, the standard definition). */
export function sunTimes(tz, y, mo, d, lat, lon) {
  const elev = (m) => solarPosition(zonedToUTC(tz, y, mo, d, m), lat, lon).geometricElevation + 0.833;
  const find = (a, b) => {           // bisection on a bracketed sign change
    let fa = elev(a);
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2, fm = elev(m);
      if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m;
    }
    return (a + b) / 2;
  };
  let rise = null, set = null, noon = 0, best = -999;
  let prev = elev(0);
  for (let m = 10; m <= 1440; m += 10) {
    const v = elev(m);
    if (prev <= 0 && v > 0 && rise === null) rise = find(m - 10, m);
    if (prev > 0 && v <= 0) set = find(m - 10, m);
    if (v > best) { best = v; noon = m; }
    prev = v;
  }
  // refine solar noon
  let a = noon - 10, b = noon + 10;
  for (let i = 0; i < 30; i++) {
    const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3;
    if (elev(m1) < elev(m2)) a = m1; else b = m2;
  }
  return { sunrise: rise, sunset: set, noon: (a + b) / 2, noonElevation: best - 0.833 };
}

export function compassPoint(az) {
  const pts = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return pts[Math.round(mod(az, 360) / 22.5) % 16];
}
