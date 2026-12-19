#!/usr/bin/env python3
"""Fetch the latest observation + hourly forecast for Huntington Station, NY from the US National
Weather Service (api.weather.gov, free, no key) and write the weather.json the 3D house page reads
(project/weather.json in the artifact). Only town-level coordinates are sent.

usage: weather_update.py OUT.json
"""
import json, re, sys, time, urllib.request
from datetime import datetime, timedelta, timezone

LAT, LON = 40.86, -73.41   # town level
UA = 'house-3d-model-weather/1.0 (weather-for-3d-model)'
COMPASS = {d: i * 22.5 for i, d in enumerate('N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split())}


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/geo+json'})
    for attempt in range(3):
        try:
            return json.load(urllib.request.urlopen(req, timeout=40))
        except Exception:
            if attempt == 2:
                raise
            time.sleep(5)


def precip_from_text(t):
    """NWS wording -> (type, rate 0-3)."""
    s = (t or '').lower()
    if re.search(r'thunder|t-storm', s):
        typ = 'thunderstorm'
    elif re.search(r'freezing|sleet|ice pellet|wintry', s):
        typ = 'sleet'
    elif re.search(r'snow|flurr', s):
        typ = 'snow'
    elif 'drizzle' in s:
        typ = 'drizzle'
    elif re.search(r'rain|shower', s):
        typ = 'rain'
    else:
        return 'none', 0
    rate = 1 if re.search(r'light|chance|slight|flurr|isolated|scattered', s) else 3 if 'heavy' in s else 2
    return typ, rate


def expand(series, conv=lambda v: v):
    """NWS grid series ('2026-12-19T12:00:00+00:00/PT2H') -> {utc hour datetime: value}."""
    out = {}
    for v in series.get('values', []):
        start, dur = v['validTime'].split('/')
        t0 = datetime.fromisoformat(start).astimezone(timezone.utc)
        m = re.match(r'P(?:(\d+)D)?T?(?:(\d+)H)?', dur)
        hours = int(m.group(1) or 0) * 24 + int(m.group(2) or 0) or 1
        for h in range(hours):
            out[t0 + timedelta(hours=h)] = conv(v['value'])
    return out


SKY = {'CLR': 0, 'SKC': 0, 'FEW': 20, 'SCT': 45, 'BKN': 75, 'OVC': 100, 'VV': 100}


def main():
    out = sys.argv[1]
    pts = get(f'https://api.weather.gov/points/{LAT},{LON}')['properties']
    hourly = get(pts['forecastHourly'])['properties']['periods']
    grid = get(pts['forecastGridData'])['properties']
    sky = expand(grid.get('skyCover', {}))
    vis = expand(grid.get('visibility', {}), lambda m: None if m is None else m / 1609.34)
    gust = expand(grid.get('windGust', {}), lambda k: None if k is None else k * 0.621371)

    hours = []
    for p in hourly[:48]:
        t = datetime.fromisoformat(p['startTime'])
        tu = t.astimezone(timezone.utc).replace(minute=0, second=0, microsecond=0)
        typ, rate = precip_from_text(p.get('shortForecast'))
        pop = (p.get('probabilityOfPrecipitation') or {}).get('value') or 0
        if typ != 'none' and pop < 30:
            rate = 0           # "slight chance": dry this hour
        wm = re.match(r'(\d+)', p.get('windSpeed') or '')
        hours.append({
            'time': t.strftime('%Y-%m-%dT%H:00'), 'tempF': p.get('temperature'), 'condition': p.get('shortForecast', ''),
            'cloudPct': sky.get(tu), 'precipType': typ if rate else 'none', 'precipChancePct': pop, 'precipRate': rate,
            'windMph': int(wm.group(1)) if wm else None, 'windFromDeg': COMPASS.get(p.get('windDirection'), 270),
            'visibilityMi': round(vis[tu], 2) if vis.get(tu) is not None else 10,
        })

    # current: the nearest station's latest observation, if it is recent; otherwise this hour's forecast
    current, observed = None, None
    try:
        st = get(pts['observationStations'] + '?limit=1')['features'][0]['properties']['stationIdentifier']
        ob = get(f'https://api.weather.gov/stations/{st}/observations/latest')['properties']
        tob = datetime.fromisoformat(ob['timestamp'])
        if datetime.now(timezone.utc) - tob < timedelta(hours=2):
            val = lambda k: (ob.get(k) or {}).get('value')
            layers = [SKY.get(l.get('amount'), 0) for l in ob.get('cloudLayers') or []]
            typ, rate = precip_from_text(ob.get('textDescription'))
            tc = val('temperature')
            current = {
                'tempF': round(tc * 9 / 5 + 32) if tc is not None else hours[0]['tempF'],
                'condition': ob.get('textDescription') or hours[0]['condition'],
                'cloudPct': max(layers) if layers else hours[0]['cloudPct'],
                'precipType': typ, 'precipRate': rate,
                'windMph': round(val('windSpeed') * 0.621371) if val('windSpeed') is not None else hours[0]['windMph'],
                'gustMph': round(val('windGust') * 0.621371) if val('windGust') is not None else 0,
                'windFromDeg': val('windDirection') if val('windDirection') is not None else hours[0]['windFromDeg'],
                'visibilityMi': round(val('visibility') / 1609.34, 2) if val('visibility') is not None else 10,
            }
            observed = tob.astimezone(datetime.fromisoformat(hourly[0]['startTime']).tzinfo).strftime('%Y-%m-%dT%H:%M')
    except Exception as e:
        print('observation unavailable:', e)
    if current is None:
        h0 = hours[0]
        current = {k: h0[k] for k in ('tempF', 'condition', 'cloudPct', 'precipType', 'precipRate', 'windMph', 'windFromDeg', 'visibilityMi')}
        current['gustMph'] = round(gust.get(datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)) or 0)
        observed = h0['time'].replace(':00', ':00')

    doc = {
        'fetchedAt': int(time.time() * 1000),
        'data': {
            'observedAt': observed, 'current': current, 'hourly': hours,
            'sources': [{'title': 'National Weather Service hourly forecast', 'url': f'https://forecast.weather.gov/MapClick.php?lat={LAT}&lon={LON}&FcstType=graphical'}],
        },
    }
    json.dump(doc, open(out, 'w'), separators=(',', ':'))
    print('wrote', out, '|', current['condition'], current['tempF'], 'F |', len(hours), 'hours')


if __name__ == '__main__':
    main()
