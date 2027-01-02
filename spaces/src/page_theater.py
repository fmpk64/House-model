"""writes the theater's page: python src/page_theater.py <version>"""
import json, os, sys
v = sys.argv[1]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
S = [dict(name='Welcome', house=.55, cove=.9, sconce=1, floor=.8, screen=.8, rack=.7, glow=.9, stars=.8, show='menu'),
     dict(name='Feature film', house=0, cove=0, sconce=0, floor=.10, screen=1, rack=0, glow=.35, stars=.45, show='film'),
     dict(name='Intermission', house=.10, cove=.55, sconce=.9, floor=.8, screen=.35, rack=.5, glow=.8, stars=1, show='menu', tint=dict(cove=2100, floor=2100)),
     dict(name='After dark', house=0, cove=.8, sconce=.22, floor=.9, screen=.55, rack=.0, glow=1, stars=1, show='film', tint=dict(cove='#8a3dff', floor='#2f7bff')),
     dict(name='Sunset', house=0, cove=.95, sconce=.5, floor=.8, screen=.0, rack=.3, glow=.6, stars=.6, show='off', tint=dict(cove='#ff5a2a', floor='#ff3d8a')),
     dict(name='Stars', house=0, cove=.05, sconce=0, floor=.22, screen=0, rack=0, glow=.4, stars=1.5, show='off', tint=dict(cove='#2f5bff', floor='#3f78ff')),
     dict(name='Game day', house=.35, cove=1, sconce=.45, floor=1, screen=1, rack=.6, glow=1, stars=.2, show='menu', tint=dict(cove=5600, floor='#19a8ff')),
     dict(name='House lights', house=1.3, cove=.8, sconce=.9, floor=.4, screen=.0, rack=1, glow=.8, stars=0, show='off', tint=dict(cove=3400))]
c = dict(v=v, exposure=2.0, dark=.028, screenGain=2.2, beam=.32, bloom=.08, rackExp=1., w=dict(house=.42, cove=.32, sconce=.42, floor=.10, screen=.5, rack=.02, glow=.01), scenes=S,
         tour=[[0, 0, 2, 4], [2, 7, 6, 3], [-1, 4, 6, 3], [4, 5, 6, 4], [3, 2, 6, 4], [5, 1, 6, 5], [1, 1, 1, 7], [-1, 8, 6, 3], [7, 6, 6, 3], [-1, 3, 5, 4], [0, 9, 9, 5], [-1, 10, 3, 4], [-1, 11, 3, 4]])
open(f'{here}/theater/index.html', 'w').write(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Screening room</title><meta name="robots" content="noindex, nofollow"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#0c0c0e">
<link rel="stylesheet" href="../viewer.css?v={v}"><link rel="modulepreload" href="../vendor/three-kit.js"><style>
#panel{{width:min(312px,calc(100vw - 28px));max-height:calc(100dvh - 150px - env(safe-area-inset-top));overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding-bottom:18px}}#panel h2{{font-size:13px;font-weight:600;color:#ffffffb8;margin:16px 0 8px}}#panel{{z-index:6}}#panel h2:first-child{{margin-top:0}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:6px}}.grid button{{min-height:44px;border-radius:8px;background:#ffffff14;padding:0 6px}}.grid button[aria-pressed=true]{{background:#fff;color:#111}}
.sw{{display:flex;gap:4px;margin:2px 0 6px}}.sw button{{flex:1;height:30px;border-radius:6px;min-width:0;border:1px solid #ffffff38}}header>div{{display:flex;gap:8px}}#tour[aria-pressed=true]{{background:#fff;color:#111}}
@media(max-width:480px){{header .pill{{padding:0 11px}}header>a.pill{{max-width:112px;overflow:hidden;text-overflow:ellipsis;display:block;line-height:44px}}}}</style></head><body>
<canvas id="view" aria-label="3D view of a private cinema"></canvas>
<div id="load"><b>Screening room</b><div id="bar"><i></i></div><p id="msg">Loading the theater</p></div>
<header><a class="pill" href="../">All spaces</a><div><button class="pill" id="tour" aria-pressed="false">Play light show</button><button class="pill" id="lights" aria-expanded="false" aria-controls="panel">Lights</button></div></header>
<div id="panel"><h2>Scenes</h2><div id="scenes" class="grid"></div><h2>On the screen</h2><div id="screens" class="grid"></div><h2>Circuits</h2><div id="sliders"></div></div>
<div id="hint">Drag to look, tap the floor to walk</div><div id="stick" aria-hidden="true"><i></i></div><nav id="views" aria-label="Viewpoints"></nav>
<script type="module">
import {{ start }} from './viewer.js?v={v}';
start('./', {json.dumps(c)}).catch((e) => {{ console.error(e); document.getElementById('msg').textContent = 'The theater could not load. Check your connection, then reload the page.'; }});
</script></body></html>
''')
