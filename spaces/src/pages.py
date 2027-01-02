"""writes the small page for each space and the index: python src/pages.py <version>"""
import json, os, sys, datetime
v = sys.argv[1]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P = dict(
 shop=('Side B Audio', 'Hi-fi shop', dict(exposure=1.55, w=[.22, .65, .35], bloom=.05, out=[1.0, .6], presets={'Daytime': dict(day=1.15, main=.55, accent=.8), 'Evening': dict(day=.04, main=1, accent=1), 'After hours': dict(day=.02, main=.05, accent=1)})),
 lobby=('Office lobby', 'Office lobby', dict(exposure=1.15, w=[.5, .4, .25], bloom=.05, pace=1.5, out=[1.5, .6], presets={'Daytime': dict(day=1, main=.8, accent=.9), 'Dusk': dict(day=.16, main=1, accent=1), 'Night': dict(day=.015, main=.9, accent=1)})))
for k, (t, kind, c) in P.items():
    c['v'] = v; os.makedirs(f'{here}/{k}', exist_ok=True)
    open(f'{here}/{k}/index.html', 'w').write(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title><meta name="robots" content="noindex, nofollow"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#0c0c0e">
<link rel="stylesheet" href="../viewer.css?v={v}"><link rel="modulepreload" href="../vendor/three-kit.js"></head><body>
<canvas id="view" aria-label="3D view of the {kind.lower()}"></canvas>
<div id="load"><b>{t}</b><div id="bar"><i></i></div><p id="msg">Loading the space</p></div>
<header><a class="pill" href="../">{t}</a><button class="pill" id="lights" aria-expanded="false" aria-controls="panel">Lights</button></header>
<div id="panel"><div id="presets"></div><label>Daylight<input type="range" id="s-day" min="0" max="1.5" step=".01"></label><label>Main lights<input type="range" id="s-main" min="0" max="1.5" step=".01"></label><label>Accent lights<input type="range" id="s-accent" min="0" max="1.5" step=".01"></label></div>
<div id="hint">Drag to look, tap the floor to walk</div><div id="stick" aria-hidden="true"><i></i></div><nav id="views" aria-label="Viewpoints"></nav>
<script type="module">
import {{ start }} from '../viewer.js?v={v}';
start('./', {json.dumps(c)}).catch((e) => {{ console.error(e); document.getElementById('msg').textContent = 'This space could not load. Check your connection, then reload the page.'; }});
</script></body></html>
''')
