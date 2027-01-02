"""Shared kit for the demo spaces: modelling helpers, materials, lights, light baking and web export.
Units are metres, Z up. Every prop is a Prop: parts are added in local space, then placed any number of times."""
import bpy, bmesh, math, os, json, ctypes, subprocess, time
import numpy as np
from mathutils import Vector as V, Matrix as M, Euler
PI = math.pi
HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.path.join(HERE, '..', 'tex'); TEXHI = os.path.join(HERE, '..', 'texhi')
HI = False     # True: full-detail props and 2K materials, for stills and Unreal. False: the light web version
GEO = False    # True with HI off: props_hi keeps its fine parts but uses coarse segments; props_web.py then reduces them to a budget

# name: colour (sRGB hex), rough, metal, and optionally map / normal / rough map, m = metres per tile, glow = emission strength + light group
MATS = {
 'concrete':   dict(c='ffffff', r=1, map='concrete', rm='concrete_r', m=3.2, floor=1),
 'terrazzo':   dict(c='ffffff', r=1, map='terrazzo', rm='terrazzo_r', m=1.5, floor=1),
 'plaster':    dict(c='f4efe6', r=.9, map='plaster', n='plaster_n', m=2.4),
 'plasterdark':dict(c='4a4743', r=.9, map='plaster', n='plaster_n', m=2.4),
 'white':      dict(c='e9e6df', r=.85),
 'ceildark':   dict(c='2b2b2d', r=.9),
 'felt':       dict(c='0e0d0d', r=1),
 'limestone':  dict(c='fffaf2', r=.45, map='limestone', n='limestone_n', m=2.2),
 'darkstone':  dict(c='ffffff', r=.16, map='darkstone', m=1.5),
 'walnut':     dict(c='ffffff', r=.42, map='walnut', n='walnut_n', m=1.1),
 'oak':        dict(c='ffffff', r=.5, map='oak', n='oak_n', m=1.1),
 'cedar':      dict(c='e2a27c', r=.55, map='oak', n='oak_n', m=1.1),
 'blacksteel': dict(c='17171a', r=.42, metal=.6),
 'bronze':     dict(c='7d6149', r=.36, metal=1, n='brushed_n', m=.8),
 'darkbronze': dict(c='2c2521', r=.4, metal=.9),
 'brass':      dict(c='c99a52', r=.26, metal=1, n='brushed_n', m=.5),
 'alu':        dict(c='c9cacc', r=.33, metal=1, n='brushed_n', m=.35),
 'chrome':     dict(c='e6e6e8', r=.08, metal=1),
 'copper':     dict(c='c27a55', r=.25, metal=1),
 'blackgloss': dict(c='0b0b0c', r=.07),
 'blackmatte': dict(c='141415', r=.6),
 'rubber':     dict(c='101010', r=.8),
 'cone':       dict(c='1e1f22', r=.55),
 'conetan':    dict(c='b08a55', r=.5),
 'whitegloss': dict(c='eceae4', r=.14),
 'greengloss': dict(c='1f3a30', r=.14),
 'perf':       dict(c='3a3a3c', r=.5, metal=.7, map='perf', m=.08),
 'vinyl':      dict(c='0c0c0d', r=.22),
 'fabric':     dict(c='8b8f92', r=.95, map='fabric', n='fabric_n', m=.22),
 'fabricdark': dict(c='3c4146', r=.95, map='fabric', n='fabric_n', m=.22),
 'grille':     dict(c='2a2b2d', r=.95, map='fabric', n='fabric_n', m=.12),
 'leather':    dict(c='7a4526', r=.42, map='leather', n='leather_n', m=.7),
 'leatherblk': dict(c='1b1a1a', r=.4, map='leather', n='leather_n', m=.5),
 'rug':        dict(c='c9ccd2', r=1, map='rug', n='rug_n', m=2.6),
 'rugwarm':    dict(c='b98f76', r=1, map='rug', n='rug_n', m=2.2),
 'sleeves':    dict(c='ffffff', r=.38, map='sleeves', uv='own'),
 'paper':      dict(c='d8d2c4', r=.8),
 'leaf':       dict(c='ffffff', r=.42, map='leaf', uv='own', double=1),
 'bark':       dict(c='5b4a3b', r=.9),
 'soil':       dict(c='2a211b', r=1),
 'ceramic':    dict(c='cfc7ba', r=.35),
 'glass':      dict(c='dfe9e6', r=.03, glass=.06),
 'glassedge':  dict(c='4f8a78', r=.1, glass=.55),
 'tube':       dict(c='fff3e4', r=.03, glass=.10),
 'meshpanel':  dict(c='8a6a4c', r=.4, metal=.8, glass=.35),
 'bulb':       dict(c='ffe3b8', glow=(9, 'main')),
 'led':        dict(c='ffd9a6', glow=(7, 'accent')),
 'ledcool':    dict(c='fff1dc', glow=(8, 'main')),
 'filament':   dict(c='ff8a33', glow=(14, 'accent')),
 'halo':       dict(c='ffcf96', glow=(5, 'accent')),
 'screen':     dict(c='bcd4e6', glow=(1.2, 'main')),
 'indicator':  dict(c='8fd0ff', glow=(4, 'accent')),
 'street':     dict(c='ffffff', day='street_day', night='street_night', uv='own'),
 'tower':      dict(c='ffffff', day='tower_day', night='tower_night', uv='own'),
 'marble':     dict(c='e6e1d6', r=.6, map='limestone', n='limestone_n', m=4.5),
 'granite':    dict(c='b9b4aa', r=.7, map='limestone', n='limestone_n', m=3.5),
 'darkglass':  dict(c='1c262c', r=.12),
 'nightwin':   dict(c='e9c79a', glow=(.6, 'accent')),
 'masonry':    dict(c='ffffff', day='masonry_day', night='masonry_night', uv='own'),
 'lampglow':   dict(c='ffdca8', glow=(6, 'accent')),
 'greenpaint': dict(c='16251f', r=.5),
 'asphalt':    dict(c='4b4c4e', r=.9),
 'paving':     dict(c='8f8c86', r=.9),
}
# full-detail materials: m = metres per 2K tile, t = tint, rs = roughness scale, rb = roughness offset, n = normal strength, aniso, coat, sheen
HIM = {
 'walnut': dict(tex='walnut', m=.27, n=.7, coat=.10, rb=.05), 'oak': dict(tex='oak', m=.5, n=.7, coat=.12), 'cedar': dict(tex='oak', m=.5, n=.7, t='e2a27c'),
 'alu': dict(tex='brushed', m=.16, n=.55, t='dcdddf', metal=1, aniso=.6), 'brass': dict(tex='brushed', m=.16, n=.35, t='c6a472', metal=1, aniso=.5, rb=-.06), 'bronze': dict(tex='brushed', m=.2, n=.45, t='94816a', metal=1, aniso=.6, rb=.04), 'copper': dict(tex='micro', m=.14, n=1, t='c77f58', metal=1, rb=.16),
 'darkbronze': dict(tex='powder', m=.09, n=.5, t='2c2521', metal=.85, rb=-.08), 'chrome': dict(tex='micro', m=.16, n=.25, t='e8e8ea', metal=1), 'blacksteel': dict(tex='powder', m=.07, n=.8, t='17171a', metal=.3), 'greenpaint': dict(tex='powder', m=.2, n=.6, t='16251f', rb=-.1),
 'blackmatte': dict(tex='plastic', m=.055, n=.55, t='151516'), 'cup': dict(tex='plastic', m=.055, n=.35, t='151516'), 'rubber': dict(tex='plastic', m=.03, n=.5, t='0f0f10', rb=.22), 'blackgloss': dict(tex='micro', m=.22, n=.12, t='0a0a0b', rb=.01), 'whitegloss': dict(tex='micro', m=.25, n=.6, t='eceae4', rb=.06), 'greengloss': dict(tex='micro', m=.25, n=.6, t='1b382d', rb=.03, coat=.6),
 'cone': dict(tex='paper', m=.05, n=1.2, t='303237', rb=-.15), 'conetan': dict(tex='fabric', m=.05, n=.5, t='b98a4e', rb=-.5, coat=.35), 'leather': dict(tex='leather', m=.15, n=.7, t='8a4d2a'), 'leatherblk': dict(tex='leather', m=.10, n=.6, t='1e1c1c', rb=-.03),
 'fabric': dict(tex='fabric', m=.17, n=.7, t='a3a8ac', sheen=.35), 'fabricdark': dict(tex='fabric', m=.17, n=.7, t='444a50', sheen=.35), 'grille': dict(tex='fabric', m=.04, n=.9, t='2b2c2e'), 'darkstone': dict(tex='darkstone', m=.8, n=.5), 'ceramic': dict(tex='ceramic', m=.3, n=.8, t='efe8dc', coat=.35),
 'paper': dict(tex='paper', m=.12, n=.8, t='efe9dc'), 'marble': dict(tex='marble', m=2.2, n=.8), 'granite': dict(tex='marble', m=1.4, n=1.1, t='d6d1c8', rb=.08), 'bark': dict(tex='bark', m=.18, n=1.2), 'leaf': dict(tex='leaf', n=.8, sss=.12, rb=.10), 'vinyl': dict(tex='micro', m=.3, n=.3, t='060607', rb=.14, aniso=.8, radial=1),
}
GFX = dict(meter='meter', pos='pos', deskscreen='desk_screen', label='record_label')    # printed graphics, own UVs
MATS.update({
 'meter': dict(c='ffcf96', glow=(1.0, 'accent')), 'pos': dict(c='dfe6ee', glow=(1.5, 'main')), 'deskscreen': dict(c='d5dde8', glow=(1.5, 'main')), 'label': dict(c='c98a5a', r=.6), 'silver': dict(c='d8d9db', r=.22, metal=1), 'gold': dict(c='d9a441', r=.2, metal=1), 'seam': dict(c='060606', r=1), 'stitch': dict(c='d9c7a8', r=.8), 'redprint': dict(c='b3261e', r=.5), 'whiteprint': dict(c='dcdcd8', r=.6), 'blackprint': dict(c='1a1a1b', r=.6),
 'mica': dict(c='c9a877', r=.3), 'bulbglass': dict(c='fff4e2', r=.25, glass=.3), 'lens': dict(c='e9eef2', r=.03, glass=.12), 'sole': dict(c='1b1b1c', r=.85)})
MATS.update({
 'plate': dict(c='55565a', r=.5, metal=.6), 'getter': dict(c='a79f94', r=.06, metal=1), 'getterfade': dict(c='5a4030', r=.08, metal=.8, glass=.35), 'heater': dict(c='ff7a2a', glow=(5, 'accent')), 'amberled': dict(c='ff9a3c', glow=(3, 'accent')), 'clearglass': dict(c='f4f8f6', r=.02, glass=.14), 'cup': dict(c='151516', r=.5),
 'tape': dict(c='3a2318', r=.28), 'coffee': dict(c='1a0d06', r=.06), 'glaze': dict(c='e9e4da', r=.12), 'rawclay': dict(c='b79a7c', r=.9), 'kraft': dict(c='e6ded0', r=.8), 'tissue': dict(c='f6f3ee', r=.9), 'cord': dict(c='2a2724', r=.9), 'pages': dict(c='e9e1cf', r=.9), 'goldfoil': dict(c='f0cf86', r=.3, metal=1), 'petal': dict(c='f7f3ec', r=.55), 'pollen': dict(c='d9a92f', r=.8), 'stem': dict(c='4c6b34', r=.5), 'water': dict(c='eef6f4', r=.02, glass=.10), 'reflector': dict(c='e4e4e6', r=.12, metal=1)})
HIM.update({'glaze': dict(tex='micro', m=.10, n=1.2, t='ece7dd', rb=.06, coat=.8), 'kraft': dict(tex='paper', m=.10, n=.9, t='efe9dd'), 'tissue': dict(tex='paper', m=.08, n=.8, t='fbf9f5'), 'pages': dict(tex='paper', m=.10, n=.4, t='efe6d2'), 'rawclay': dict(tex='paper', m=.05, n=1, t='b79a7c'), 'soil': dict(tex='bark', m=.10, n=1.6, t='6a5444')})
MATS.update({'frost': dict(c='fff1da', r=.07, glass=.42), 'frost2': dict(c='dcdcd8', r=.4), 'plastic_lt': dict(c='d9dadb', r=.5), 'pebA': dict(c='8d877d', r=.45), 'pebB': dict(c='55524e', r=.4)}); HIM.update({'plastic_lt': dict(tex='plastic', m=.055, n=.4, t='dcdddd'), 'petal': dict(tex='paper', m=.05, n=.5, t='fdf9f4', sss=.25)})
GFX['sleeves'] = 'sleeves'
MATS.update({'kraftcord': dict(c='d9cfbd', r=.85), 'conecap': dict(c='7d6038', r=.5)}); HIM.update({'kraftcord': dict(tex='paper', m=.04, n=1.3, t='dccfb8'), 'conecap': dict(tex='fabric', m=.05, n=.45, t='8a6637', rb=-.45, coat=.35)})
MATS.update({'plastic_dk': dict(c='26272a', r=.5), 'sticky': dict(c='f2d65c', r=.9), 'inkblue': dict(c='23366f', r=.6), 'ledblue': dict(c='2f62c9', r=.4), 'cablejk': dict(c='1a1a1c', r=.5), 'cablegr': dict(c='b9bcc0', r=.5), 'keydark': dict(c='55595f', r=.5), 'keyacc': dict(c='d2603a', r=.5), 'deskpad': dict(c='2c2f33', r=.9), 'stitchgr': dict(c='6b7076', r=.9),
 'bronzepol': dict(c='a98a63', r=.16, metal=1), 'etched': dict(c='8d7350', r=.55, metal=.8), 'lanternon': dict(c='ffe0b0', glow=(2.6, 'accent')), 'lampblack': dict(c='121314', r=.4), 'signbrown': dict(c='5a3320', r=.4), 'signwhite': dict(c='eef0ee', r=.4), 'galv': dict(c='a9adb0', r=.4, metal=1),
 'bronzedirt': dict(c='7d6149', r=.5, metal=1), 'dkbronzedirt': dict(c='2c2521', r=.5, metal=.9), 'steeldirt': dict(c='9a9a98', r=.4, metal=1), 'grit': dict(c='4a443c', r=1), 'stickerA': dict(c='cfc9bb', r=.7), 'stickerB': dict(c='a8432f', r=.7)})
HIM.update({'plastic_dk': dict(tex='plastic', m=.055, n=.6, t='26272a', rb=.03), 'sticky': dict(tex='paper', m=.1, n=.5, t='ffe169'), 'cablejk': dict(tex='plastic', m=.03, n=.3, t='18181a', rb=-.05), 'keydark': dict(tex='plastic', m=.055, n=.35, t='4d5157'), 'keyacc': dict(tex='plastic', m=.055, n=.35, t='cf5b36'), 'deskpad': dict(tex='fabric', m=.05, n=.5, t='4c5157'),
 'bronzepol': dict(tex='brushed', m=.2, n=.16, t='b3946c', metal=1, aniso=.5, rb=-.13), 'lampblack': dict(tex='powder', m=.16, n=.9, t='131415', rb=-.10, grime=dict(c='5d574c', amt=.50, z=(.0, .9), run=.35)), 'signbrown': dict(tex='micro', m=.4, n=.4, t='5b3220', rb=.25, grime=dict(c='6f675a', amt=.25, z=(-9, -8), run=.5)), 'galv': dict(tex='micro', m=.2, n=.6, t='a9adb0', metal=1, rb=.28),
 'bronzedirt': dict(tex='brushed', m=.2, n=.45, t='94816a', metal=1, aniso=.4, rb=.10, grime=dict(c='4b4338', amt=.95, z=(.0, .10), run=.5)), 'dkbronzedirt': dict(tex='powder', m=.09, n=.6, t='33291f', metal=.7, rb=-.06, grime=dict(c='8a8070', amt=.85, z=(.0, .42), run=.9, wear='8f6f48')), 'steeldirt': dict(tex='micro', m=.1, n=1, t='a5a4a0', metal=1, rb=.25, grime=dict(c='6b3f22', amt=.8, z=(-9, -8), run=1.))})
_G = dict(c='5f594f', amt=.62, z=(-.2, 2.6), run=.75, s=20., ao=.030)
MATS.update({'marblec': MATS['marble'], 'marblew': MATS['marble'], 'granitew': MATS['granite'], 'granitec': MATS['granite'], 'winglass': MATS['darkglass'], 'castblack': dict(c='15171a', r=.5), 'leadcoat': dict(c='b9b8b2', r=.6)})
HIM.update({'marblec': dict(tex='marble', m=5.0, n=.7, t='f6f1e6', grime=_G), 'marblew': dict(tex='marble', m=6.5, n=.6, t='f6f1e6', blocks=(1.9, .78, .012), grime=_G), 'granitew': dict(tex='marble', m=2.4, n=1.1, t='cfc9be', rb=.08, blocks=(1.5, .62, .030), grime={**_G, 'amt': .72}), 'granitec': dict(tex='marble', m=2.4, n=1.1, t='d3cdc2', rb=.08, grime={**_G, 'amt': .72}),
 'winglass': dict(tex='none', t='0c1215', r=.025, warp=1), 'castblack': dict(tex='powder', m=.3, n=.5, t='15171a'), 'leadcoat': dict(tex='paper', m=.6, n=.8, t='c9c8c1', rb=-.25, grime={**_G, 'amt': .85, 's': 9., 'z': (-9, -8)})})
HIM['lampblack'].update(t='0b0c0d', grime=dict(c='57524a', amt=.38, z=(.0, .7), run=.35, top=.25))
MATS.update({'crackle': MATS['blackmatte'], 'blacksatin': dict(c='141416', r=.3), 'lampface': dict(c='fff1dc', glow=(10, 'main')), 'leaflt': dict(c='d9f0b8', r=.42, map='leaf', uv='own', double=1), 'weave': dict(c='4a5057', r=.95, map='fabric', n='fabric_n', m=.16), 'brassworn': MATS['brass'], 'bronzeflute': MATS['bronze'], 'globeclear': dict(c='fff4e2', r=.06, glass=.20), 'globe': dict(c='ffdca6', glow=(3.6, 'main')), 'webbing': dict(c='4b3a2b', r=.9)})
HIM.update({'crackle': dict(tex='crackle', m=.11, n=2.2, t='1d1d20'), 'blacksatin': dict(tex='plastic', m=.06, n=.12, t='17171a', rb=-.24), 'leaflt': dict(tex='leaf', n=.8, sss=.15, rb=.06, t='d4ecae'), 'weave': dict(tex='fabric', m=.26, n=2.4, t='7b848d', sheen=.06), 'brassworn': dict(tex='brushed', m=.16, n=.45, t='c6a472', metal=1, aniso=.4, rb=.02, grime=dict(c='4a3318', amt=.62, z=(-9, -8), run=.55, top=.45, s=.28, ao=.05)),
 'bronzeflute': dict(tex='brushed', m=.2, n=.45, t='94816a', metal=1, aniso=.5, rb=.05, grime=dict(c='3a2c1f', amt=.50, z=(.06, .30), run=.9, top=.1, s=5.)), 'webbing': dict(tex='fabric', m=.05, n=1, t='6b523a')})
W_ = lambda c: dict(c=c, amt=0., z=(-9, -8), run=0, top=0, wear=c, wm=0)
MATS.update({'bookcloth': MATS['fabricdark'], 'bookpaper': MATS['tissue'], 'bookleather': MATS['leather'], 'darkstone2': MATS['darkstone']})
HIM.update({'bookcloth': {**HIM['fabricdark'], 'grime': W_('8d8f8e')}, 'bookpaper': {**HIM['tissue'], 'grime': W_('b9ab92')}, 'bookleather': {**HIM['leather'], 'grime': W_('b98a62')}, 'darkstone2': {**HIM['darkstone'], 'm': 1.15}})
HIM['walnut'].update(tex='walnutfine', m=.36, n=.16, coat=.14, rb=.06)
def lin(h): a = np.array([int(h[i:i+2], 16) for i in (0, 2, 4)])/255; return tuple(np.where(a <= .04045, a/12.92, ((a+.055)/1.055)**2.4))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.view_settings.view_transform = 'AgX'
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    Prop.all.clear(); LIGHTS.clear(); SOLID.clear()
def img(name, data=False):
    i = bpy.data.images.load(os.path.abspath(f'{TEX}/{name}.webp'), check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i
def mat(name):
    m = bpy.data.materials.get(name)
    if m: return m
    if HI and name in HIM: return mat_hi(name)
    d = MATS[name]; m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links.new
    col = (*lin(d['c']), 1); b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = d.get('r', .5); b.inputs['Metallic'].default_value = d.get('metal', 0)
    def t(n, data=False): x = nt.nodes.new('ShaderNodeTexImage'); x.image = img(n, data); return x
    if 'map' in d:
        x = t(d['map']); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
        L(x.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = col; L(mx.outputs[2], b.inputs['Base Color'])
    if 'rm' in d: x = t(d['rm'], True); s = nt.nodes.new('ShaderNodeSeparateColor'); L(x.outputs[0], s.inputs[0]); L(s.outputs[1], b.inputs['Roughness'])
    if 'n' in d: x = t(d['n'], True); n = nt.nodes.new('ShaderNodeNormalMap'); L(x.outputs[0], n.inputs['Color']); L(n.outputs[0], b.inputs['Normal'])
    if name in GFX:
        x = nt.nodes.new('ShaderNodeTexImage'); x.image = himg(GFX[name], False); L(x.outputs[0], b.inputs['Emission Color' if 'glow' in d else 'Base Color'])
    if HI and name in ('pos', 'deskscreen'): b.inputs['Roughness'].default_value = .04; b.inputs['Coat Weight'].default_value = .8; b.inputs['Coat Roughness'].default_value = .03
    if 'glow' in d and 'map' in d and name not in GFX: L(mx.outputs[2], b.inputs['Emission Color'])
    if 'glow' in d: b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (1, 1, 1, 1) if name in GFX else col; b.inputs['Emission Strength'].default_value = d['glow'][0]
    if HI and name == 'nightwin':      # rooms of differing brightness behind the glass
        g = nt.nodes.new('ShaderNodeNewGeometry'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .75; rg = nt.nodes.new('ShaderNodeMapRange'); rg.inputs[1].default_value = .35; rg.inputs[2].default_value = .65; rg.inputs[3].default_value = .08; rg.inputs[4].default_value = 1.1; L(g.outputs['Position'], nz.inputs['Vector']); L(nz.outputs[0], rg.inputs[0]); L(rg.outputs[0], b.inputs['Emission Strength'])
    if 'day' in d: b.inputs['Base Color'].default_value = (0, 0, 0, 1); x = t(d['day']); L(x.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
    if 'glass' in d:       # thin glass: mostly passes straight through, so light bakes stay clean
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = d['glass']; c = np.array(lin(d['c'])); tr.inputs[0].default_value = (*(c**.15), 1)
        if HI and d['glass'] < .2:      # stills: clear glass shows only its Fresnel reflection, no milky body
            b.inputs['Base Color'].default_value = (.95, .97, .97, 1); b.inputs['Metallic'].default_value = 1; fr = nt.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.5; L(fr.outputs[0], mx.inputs[0])
        L(tr.outputs[0], mx.inputs[1]); L(b.outputs[0], mx.inputs[2]); L(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m

def himg(f, data=True):
    i = bpy.data.images.load(os.path.abspath(f'{TEXHI}/{f}.png'), check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i
def grime(nt, b, g):
    """street dirt over a finished material: splash zone near the ground, dust on upward faces, packed corners, rain runs; optional rubbed edges"""
    N = nt.nodes.new; L = nt.links.new; S = g.get('s', 1.)
    def mth(op, a, c=None, cl=False):
        x = N('ShaderNodeMath'); x.operation = op; x.use_clamp = cl
        for i, q in enumerate((a, c)):
            if q is None: continue
            if isinstance(q, (int, float)): x.inputs[i].default_value = q
            else: L(q, x.inputs[i])
        return x.outputs[0]
    def rng(a, lo, hi, o0=0, o1=1): x = N('ShaderNodeMapRange'); x.interpolation_type = 'SMOOTHSTEP'; L(a, x.inputs[0]); [setattr(x.inputs[i+1], 'default_value', q) for i, q in enumerate((lo, hi, o0, o1))]; return x.outputs[0]
    geo = N('ShaderNodeNewGeometry'); pos = geo.outputs['Position']; sp = N('ShaderNodeSeparateXYZ'); L(pos, sp.inputs[0]); sn = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], sn.inputs[0])
    def nz(scale, sc=(1, 1, 1), det=6, ro=.6): mp = N('ShaderNodeMapping'); L(pos, mp.inputs[0]); mp.inputs['Scale'].default_value = tuple(q*scale/S for q in sc); t = N('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = ro; L(mp.outputs[0], t.inputs['Vector']); return t.outputs[0]
    blot = nz(9); fine = nz(70, det=8, ro=.7); runs = nz(26, (1, 1, .05), 5)
    low = rng(mth('ADD', sp.outputs[2], mth('MULTIPLY', mth('SUBTRACT', blot, .5), (g['z'][1]-g['z'][0])*1.6)), g['z'][0], g['z'][1], 1, 0); top = mth('MULTIPLY', rng(sn.outputs[2], .55, .95), g.get('top', .55))
    ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 6; ao.inputs['Distance'].default_value = g.get('ao', .035)*S; cav = rng(ao.outputs['AO'], .45, .85, .9, 0)
    run = mth('MULTIPLY', rng(runs, .54, .72), mth('MULTIPLY', rng(blot, .35, .62), g.get('run', .5))); f = mth('MAXIMUM', mth('MAXIMUM', low, top), mth('MAXIMUM', cav, run)); f = mth('MULTIPLY', mth('MULTIPLY', f, rng(fine, .30, .62, .35, 1)), g['amt'], True)
    def over(sock, val, fac, colr=False):
        m = N('ShaderNodeMix'); m.data_type = 'RGBA' if colr else 'FLOAT'; i, o = ((6, 7), 2) if colr else ((2, 3), 0); L(fac, m.inputs[0]); s = b.inputs[sock]
        if s.is_linked: l = s.links[0]; L(l.from_socket, m.inputs[i[0]])
        else: m.inputs[i[0]].default_value = s.default_value
        m.inputs[i[1]].default_value = val; L(m.outputs[o], s)
    if g.get('wear'):      # rubbed through on edges and a few scuffs
        bv = N('ShaderNodeBevel'); bv.samples = 4; bv.inputs['Radius'].default_value = .0025; dt = N('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; L(bv.outputs[0], dt.inputs[0]); L(geo.outputs['Normal'], dt.inputs[1]); edge = rng(dt.outputs['Value'], .90, .99, 1, 0); sc = mth('MULTIPLY', rng(nz(38, (.25, .25, 3.2), 3), .66, .70), rng(nz(6), .50, .62)); w = mth('MULTIPLY', mth('MAXIMUM', edge, sc), rng(fine, .3, .5), True); over('Base Color', (*lin(g['wear']), 1), w, True); over('Metallic', g.get('wm', 1), w); over('Roughness', .32 if g.get('wm', 1) else .85, w)
    over('Base Color', (*lin(g['c']), 1), f, True); over('Metallic', 0, f); over('Roughness', .93, f)
def mat_hi(name):
    d = HIM[name]; base = MATS.get(name, {}); m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes.new; L = nt.links.new; b = nt.nodes['Principled BSDF']; t = d['tex']; I = b.inputs; ex = lambda s: os.path.exists(f'{TEXHI}/{t}{s}.png')
    def T(s, data=True): x = N('ShaderNodeTexImage'); x.image = himg(t+s, data); x.interpolation = 'Cubic'; return x
    col = (*lin(d.get('t', 'ffffff')), 1); I['Base Color'].default_value = col; I['Metallic'].default_value = d.get('metal', 0)
    if ex(''):
        x = T('', False); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L(x.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = col; L(mx.outputs[2], I['Base Color'])
    if ex('_r'): x = T('_r'); a = N('ShaderNodeMath'); a.operation = 'ADD'; a.use_clamp = True; a.inputs[1].default_value = d.get('rb', 0); L(x.outputs[0], a.inputs[0]); L(a.outputs[0], I['Roughness'])
    else: I['Roughness'].default_value = d.get('r', .95)
    if ex('_n'): x = T('_n'); n = N('ShaderNodeNormalMap'); n.inputs['Strength'].default_value = d.get('n', 1); n.uv_map = 'UV0'; L(x.outputs[0], n.inputs['Color']); L(n.outputs[0], I['Normal'])
    if d.get('aniso'):
        I['Anisotropic'].default_value = d['aniso']; g = N('ShaderNodeTangent')
        if d.get('radial'): g.direction_type = 'RADIAL'; g.axis = 'Z'
        else: g.direction_type = 'UV_MAP'; g.uv_map = 'UV0'
        I['Anisotropic Rotation'].default_value = .25 if t == 'brushed' else 0; L(g.outputs[0], I['Tangent'])
    if d.get('blocks') or d.get('warp'):      # coursed masonry with tone changes block to block, or slightly wavy old glass
        geo = N('ShaderNodeNewGeometry'); sp = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'], sp.inputs[0]); bu = N('ShaderNodeBump')
        if d.get('blocks'):
            ad = N('ShaderNodeMath'); L(sp.outputs[0], ad.inputs[0]); L(sp.outputs[1], ad.inputs[1]); cb = N('ShaderNodeCombineXYZ'); L(ad.outputs[0], cb.inputs[0]); L(sp.outputs[2], cb.inputs[1]); br = N('ShaderNodeTexBrick'); L(cb.outputs[0], br.inputs['Vector']); bw, bh, gp = d['blocks']
            for a, v in (('Color1', (1, 1, 1, 1)), ('Color2', (.74, .72, .68, 1)), ('Mortar', (.34, .32, .29, 1)), ('Scale', 1), ('Mortar Size', gp), ('Mortar Smooth', .3), ('Brick Width', bw), ('Row Height', bh)): br.inputs[a].default_value = v
            mu = N('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; L(I['Base Color'].links[0].from_socket, mu.inputs[6]); L(br.outputs['Color'], mu.inputs[7]); L(mu.outputs[2], I['Base Color']); bu.invert = True; bu.inputs['Distance'].default_value = .03; bu.inputs['Strength'].default_value = .8; L(br.outputs['Fac'], bu.inputs['Height'])
        else: nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .55; nz.inputs['Detail'].default_value = 2; L(geo.outputs['Position'], nz.inputs['Vector']); L(nz.outputs[0], bu.inputs['Height']); bu.inputs['Distance'].default_value = .10; bu.inputs['Strength'].default_value = .35
        if I['Normal'].is_linked: L(I['Normal'].links[0].from_socket, bu.inputs['Normal'])
        L(bu.outputs[0], I['Normal'])
    if d.get('grime'): grime(nt, b, d['grime'])
    if name == 'leaf': I['Specular IOR Level'].default_value = .22
    if d.get('coat'): I['Coat Weight'].default_value = d['coat']; I['Coat Roughness'].default_value = .12
    if d.get('sheen'): I['Sheen Weight'].default_value = d['sheen']; I['Sheen Roughness'].default_value = .5
    if d.get('sss'): I['Subsurface Weight'].default_value = d['sss']; I['Subsurface Scale'].default_value = .004
    return m

LIGHTS = []; SOLID = []
def seg(n): return max(n, int(n*2.2)) if HI and n >= 10 else n
def soften(pr, r=.0006, steps=3):
    """rounds the corners of a lathe profile so edges catch light"""
    out = [pr[0]]
    for a, b, c in zip(pr, pr[1:], pr[2:]):
        A, B, C = V((*a, 0)), V((*b, 0)), V((*c, 0)); u, w = A-B, C-B
        if u.length < 1e-6 or w.length < 1e-6 or b[0] < 1e-6 or math.pi-u.angle(w) < .45: out.append(b); continue
        q = min(r, u.length*.4, w.length*.4); p0, p1 = B+u.normalized()*q, B+w.normalized()*q; out += [tuple((p0*(1-t)**2+B*2*t*(1-t)+p1*t*t)[:2]) for t in [i/steps for i in range(steps+1)]]
    return out+[pr[-1]]
class Prop:
    all = {}
    def __init__(s, name, bake='vertex'): s.name = name; s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new('UV0'); s.slots = []; s.bake = bake; s.mesh = None; s.places = []; Prop.all[name] = s
    def _slot(s, m):
        if m not in s.slots: s.slots.append(m)
        return s.slots.index(m)
    def add(s, bm, m, at=(0, 0, 0), rot=(0, 0, 0), grain='z', uvs=None, smooth=True, fix=True):
        """merge a temp bmesh in. Box-projects UVs in metres with the grain (V axis) along the given local axis"""
        if m == 'walnut' and not HI and s.bake != 'atlas': m = 'walnutfine'      # furniture gets the fine grain, wall panels the broad one
        pal = None
        if m[:3] == 'pal' and m[3:].isdigit(): pal = V(((int(m[3:]) % 8+.5)/8, 1-(int(m[3:])//8+.5)/8)); m = 'palette'      # one texture of 64 colours, so clothes, books and boxes share a draw
        if fix: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        k = HIM[m].get('m', 1) if HI and m in HIM else MATS[m].get('m', 1); i = s._slot(m); K = k if HI else max(k, max([max(abs(q) for q in v.co) for v in bm.verts]+[0])/4.5)   # web UVs must stay within 8 tiles of 0
        T = M.Translation(V(at)) @ Euler(rot).to_matrix().to_4x4()
        off = V((math.sin(len(s.bm.faces)*1.7)*3.1, math.cos(len(s.bm.faces)*2.3)*2.7)) if grain != 'fix' else V((0, 0))
        src = bm.loops.layers.uv.get('own'); vm = {v: s.bm.verts.new(T @ v.co) for v in bm.verts}
        ax = {'x': 0, 'y': 1, 'z': 2, 'fix': 1}[grain]
        if GEO and not HI and max((max(v.co[a] for v in bm.verts)-min(v.co[a] for v in bm.verts)) for a in range(3)) < .0032: return s
        for f in bm.faces:
            try: nf = s.bm.faces.new([vm[v] for v in f.verts])
            except ValueError: continue
            nf.material_index = i; nf.smooth = smooth; n = f.normal; a = max(range(3), key=lambda q: abs(n[q]))
            o = [q for q in range(3) if q != a]; v_ = ax if ax in o else (o[0] if HI and ax == 0 else o[1]); u_ = o[0] if o[1] == v_ else o[1]
            for l, nl in zip(f.loops, nf.loops): nl[s.uv].uv = pal if pal else l[src].uv if src else V((l.vert.co[u_]/K, l.vert.co[v_]/K))+off
        bm.free(); return s
    def box(s, m, size, at, bevel=.003, seg=1, rot=(0, 0, 0), grain='z', taper=None, sub=0):
        """size x,y,z centred on at"""
        if HI: seg = max(seg, 3)
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = V((v.co.x*size[0], v.co.y*size[1], v.co.z*size[2]))
            if taper and v.co.z < 0: v.co.x *= taper; v.co.y *= taper
        if sub:
            for a in range(3):
                n = int(size[a]/sub)
                for j in range(1, n): bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=V([(-size[a]/2+size[a]*j/n) if q == a else 0 for q in range(3)]), plane_no=V([1 if q == a else 0 for q in range(3)]))
        if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .5], offset=min(bevel, min(size)*.45), segments=seg, affect='EDGES', profile=.5)
        return s.add(bm, m, at, rot, grain)
    def b2(s, m, lo, hi, **k): return s.box(m, [hi[i]-lo[i] for i in range(3)], [(hi[i]+lo[i])/2 for i in range(3)], **k)
    def lathe(s, m, prof, at=(0, 0, 0), rot=(0, 0, 0), n=24, grain='z', cap=True):
        """prof: list of (radius, z)"""
        if HI: prof = soften(list(prof)); n = seg(n)
        bm = bmesh.new(); rings = []
        for r, z in prof: rings.append([bm.verts.new((0, 0, z))] if r < 1e-6 else [bm.verts.new((r*math.cos(2*PI*i/n), r*math.sin(2*PI*i/n), z)) for i in range(n)])
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                j = (i+1) % n
                q = [a[0], b[i], b[j]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]]
                if len(a)+len(b) > 2: bm.faces.new(q)
        if cap:
            for r in (rings[0], rings[-1]):
                if len(r) > 2: bm.faces.new(r)
        return s.add(bm, m, at, rot, grain)
    def cyl(s, m, r, h, at, rot=(0, 0, 0), n=24, bevel=.0015, r2=None, grain='z'):
        """base at `at`, going up h"""
        r2 = r if r2 is None else r2; b = min(bevel, r*.4, h*.4) if bevel else 0
        return s.lathe(m, [(r-b, 0), (r, b), (r2, h-b), (r2-b, h)] if b else [(r, 0), (r2, h)], at, rot, n, grain)
    def tube(s, m, pts, r, n=10, at=(0, 0, 0), rot=(0, 0, 0), closed=False, cap=True):
        if HI: n = max(n, min(28, int(n*1.8)))
        elif GEO:      # hairlines and stitches are too fine to see on a phone
            big = max(r) if isinstance(r, (list, tuple)) else r
            if big < .0006: return s
            n = min(n, 5 if big < .003 else 7 if big < .008 else 10)
        bm = bmesh.new(); pts = [V(p) for p in pts]; rings = []; N = len(pts); up = None
        for i, p in enumerate(pts):
            t = ((pts[(i+1) % N] if closed or i < N-1 else p)-(pts[i-1] if closed or i > 0 else p)).normalized()
            if up is None: up = t.orthogonal().normalized()
            up = (up-t*up.dot(t)).normalized(); sd = t.cross(up); rr = r[i] if isinstance(r, (list, tuple)) else r
            rings.append([bm.verts.new(p+(up*math.cos(2*PI*j/n)+sd*math.sin(2*PI*j/n))*rr) for j in range(n)])
        for a, b in list(zip(rings, rings[1:]))+([(rings[-1], rings[0])] if closed else []):
            for j in range(n): bm.faces.new([a[j], a[(j+1) % n], b[(j+1) % n], b[j]])
        if cap and not closed: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        return s.add(bm, m, at, rot)
    def torus(s, m, R, r, at, rot=(0, 0, 0), n=28, k=8, sq=1): n = seg(n); return s.tube(m, [(R*math.cos(2*PI*i/n), R*sq*math.sin(2*PI*i/n), 0) for i in range(n)], r, k, at, rot, closed=True)
    def cushion(s, m, size, at, rot=(0, 0, 0), puff=.03, edge=.045, n=10, piping=None):
        """soft box: rounded edges with crowned faces"""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n, use_grid_fill=True); h = V(size)/2; e = min(edge, min(h)*.98)
        for v in bm.verts:
            u = v.co*2; w = V([math.copysign(abs(q)**.8, q) for q in u]); p = V((w.x*h.x, w.y*h.y, w.z*h.z)); c = V([max(-(h[i]-e), min(h[i]-e, p[i])) for i in range(3)]); d = p-c
            if d.length > 1e-9: p = c+d.normalized()*min(e, max(abs(d.x), abs(d.y), abs(d.z)))
            a = max(range(3), key=lambda q: abs(u[q])); o = [q for q in range(3) if q != a]; p[a] += math.copysign(puff*(1-u[o[0]]**2)*(1-u[o[1]]**2), u[a]); v.co = p
        s.add(bm, m, at, rot)
        if piping:
            r = .005; z = h.z-e*.35; q = []; 
            for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
                for j in range(5): a = math.radians(a0+j*22.5); q.append((cx*(h.x-e)+math.cos(a)*e*.96, cy*(h.y-e)+math.sin(a)*e*.96, z))
            s.tube(piping, q, r, 6, at, rot, closed=True)
        return s
    def quad(s, m, p, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
        """4 corners counter-clockwise seen from the front, own UVs"""
        bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); f = bm.faces.new([bm.verts.new(q) for q in p])
        for a, b in zip(f.loops, uv): a[l].uv = b
        return s.add(bm, m, smooth=False, fix=False)
    def put(s, at=(0, 0, 0), rz=0, scale=1, rot=None): s.places.append((tuple(at), rot or (0, 0, rz), scale)); return s
    def build(s):
        if s.mesh: return s.mesh
        me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me); s.bm.free()
        for m in s.slots: me.materials.append(mat(m if HI else ALIAS.get(m, m)))
        o = bpy.data.objects.new(s.name+'_src', me); bpy.context.scene.collection.objects.link(o)
        me.set_sharp_from_angle(angle=math.radians(50)); w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
        dg = bpy.context.evaluated_depsgraph_get(); s.mesh = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); s.mesh.name = s.name
        bpy.data.objects.remove(o); return s.mesh
# web only: looks that read the same on a phone share one material, so there are fewer draw calls
ALIAS = dict(x.split('>') for x in '''felt>seam sole>rubber blackprint>rubber coffee>blackgloss cup>blackmatte cablejk>blackmatte castblack>blackmatte crackle>blackmatte plastic_dk>blackmatte deskpad>blackmatte bookpaper>tissue kraft>pages kraftcord>pages paper>pages getter>silver
 reflector>chrome steeldirt>galv getterfade>clearglass lens>clearglass frost2>plastic_lt whiteprint>plastic_lt cablegr>plastic_lt webbing>bark grit>bark gold>brass keydark>plate amberled>filament lampface>ledcool marblew>marblec granitew>granite granitec>granite winglass>darkglass darkstone2>darkstone
 bookleather>leather bookcloth>fabricdark brassworn>brass bronzeflute>bronze bronzedirt>bronze dkbronzedirt>darkbronze etched>bronze keyacc>redprint stickerB>redprint'''.split())
MATS.update({'walnutfine': dict(c='ffffff', r=.4, map='walnutfine', m=.5)}); MATS['weave'] = {**MATS['weave'], 'c': '5a626a', 'm': .2}; MATS['seam'] = MATS['felt']
for _m in ('pos', 'deskscreen', 'meter', 'label'): MATS[_m] = {**MATS[_m], 'map': _m, 'uv': 'own'}
MATS['label']['c'] = 'ffffff'
KEEP = ('print', 'goldfoil', 'leaf', 'petal', 'pollen', 'sign', 'screen', 'pos', 'label', 'meter'); WHOLE = ('kraft',)
def orient(p, seed=3):
    """open shells (speaker cones, bowls, plates) face the side with more free space, so nothing is culled or baked black"""
    from mathutils.bvhtree import BVHTree; import random; rr = random.Random(seed); b = p.bm; b.normal_update(); b.faces.ensure_lookup_table(); T = BVHTree.FromBMesh(b); seen = set(); nf = 0
    R_ = max([max(abs(q) for q in v.co) for v in b.verts]+[.01])
    for f0 in b.faces:
        if f0 in seen: continue
        st = [f0]; seen.add(f0); isle = []; opn = False
        while st:
            f = st.pop(); isle.append(f)
            for e in f.edges:
                if len(e.link_faces) == 1: opn = True
                for g in e.link_faces:
                    if g not in seen: seen.add(g); st.append(g)
        if not opn or MATS[p.slots[f0.material_index]].get('double') or 'print' in p.slots[f0.material_index]: continue
        score = 0
        for f in rr.sample(isle, min(len(isle), 16)):
            c = f.calc_center_median(); n = f.normal
            for s in (1, -1):
                for _ in range(5):
                    d = (n*s+V((rr.gauss(0, .5), rr.gauss(0, .5), rr.gauss(0, .5)))).normalized()
                    if d.dot(n*s) < .1: continue
                    h = T.ray_cast(c+n*s*R_*2e-4, d); score += s*min(1, (h[3] if h[0] else R_*2)/R_)
        if score < 0: nf += 1; bmesh.ops.reverse_faces(b, faces=isle)
    return nf
def budget(p, n):
    """collapse a prop's mesh to about n triangles; lettering, leaves and printed faces stay as they are"""
    safe = [any(q in m for q in KEEP) or m in WHOLE for m in p.slots]; cnt = lambda b: sum(len(f.verts)-2 for f in b.faces); a = p.bm; kept = sum(len(f.verts)-2 for f in a.faces if safe[f.material_index]); rest = cnt(a)-kept
    if rest+kept <= n: return p
    b = a.copy(); bmesh.ops.delete(a, geom=[f for f in a.faces if not safe[f.material_index]], context='FACES'); bmesh.ops.delete(b, geom=[f for f in b.faces if safe[f.material_index]], context='FACES'); bmesh.ops.remove_doubles(b, verts=b.verts, dist=2e-5); bmesh.ops.triangulate(b, faces=b.faces)
    me = bpy.data.meshes.new('d'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = max(.02, (n-kept)/rest); m.use_collapse_triangulate = True
    me2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); a.from_mesh(me2); return p
def solid(x0, y0, x1, y1): SOLID.append([round(v, 3) for v in (min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))])
def kelvin(t):
    t = t*1.25/100; r = 1   # x1.25: the camera is white-balanced for warm interiors
    r = 1 if t <= 66 else 1.29294*(t-60)**-.1332; g = (.39008*math.log(t)-.63184) if t <= 66 else 1.12989*(t-60)**-.0755; b = 1 if t >= 66 else 0 if t <= 19 else .54321*math.log(t-10)-1.19625
    return tuple(max(0, min(1, v))**2.2 for v in (r, g, b))
def light(group, kind, at, power, k=3000, aim=None, size=.05, size2=None, angle=40, blend=.5, rot=None):
    d = bpy.data.lights.new('L', kind); d.energy = power; d.color = kelvin(k); o = bpy.data.objects.new('L', d); o.location = at
    if kind == 'AREA':
        d.size = size
        if size2: d.shape = 'RECTANGLE'; d.size_y = size2
    elif kind == 'SPOT': d.spot_size = math.radians(angle); d.spot_blend = blend; d.shadow_soft_size = size
    elif kind == 'POINT': d.shadow_soft_size = size
    if aim is not None: o.rotation_euler = (V(aim)-V(at)).to_track_quat('-Z', 'Y').to_euler()
    if rot: o.rotation_euler = rot
    o.visible_camera = False; o.visible_glossy = kind == 'AREA'
    bpy.context.scene.collection.objects.link(o); LIGHTS.append((group, o)); return o

# ---------- assemble, bake, export ----------
def assemble():
    """returns merged objects: one per (bake kind), placements baked in"""
    groups = {}
    for p in Prop.all.values():
        if not p.places: continue
        me = p.build()
        for at, r, sc in p.places:
            o = bpy.data.objects.new(p.name, me); o.matrix_world = M.Translation(V(at)) @ Euler(r).to_matrix().to_4x4() @ M.Scale(sc, 4); bpy.context.scene.collection.objects.link(o); groups.setdefault(p.bake if p.bake != 'mallv' or at[2] > -3 else 'mallvl', []).append(o)      # things on the lower floor never show in the upper floor's reflection
    out = {}
    for k, obs in groups.items():
        for o in obs: o.data = o.data.copy()
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); j = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(); j.name = k; out[k] = j
        if k == 'sky': j.visible_shadow = j.visible_diffuse = False      # a picture only: daylight itself comes from the world colour and the sun
    return out
def set_group(g, groups):
    """light only one group: lamps, glowing materials, sky"""
    for a, o in LIGHTS: o.hide_render = a != g
    for n, d in MATS.items():
        m = bpy.data.materials.get(n)
        if not m: continue
        b = m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
        if 'glow' in d: b.default_value = d['glow'][0]*(1 if d['glow'][1] == g else 0)
        if 'day' in d: b.default_value = groups['sky'][3] if g == 'day' else 0
    sky = groups['sky']; bg = bpy.context.scene.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (*sky[:3], 1); bg.inputs[1].default_value = sky[3] if g == 'day' else 0
_oidn = None
def denoise(a, hdr=True):
    global _oidn
    if _oidn is None:
        import glob, sysconfig; d = sysconfig.get_paths()['platlib']+'/bpy/lib'; _oidn = L = ctypes.CDLL(glob.glob(d+'/libOpenImageDenoise.so*')[0]); P = ctypes.c_void_p; Z = ctypes.c_size_t
        L.oidnNewDevice.restype = P; L.oidnNewDevice.argtypes = [ctypes.c_int]; L.oidnCommitDevice.argtypes = [P]; L.oidnNewFilter.restype = P; L.oidnNewFilter.argtypes = [P, ctypes.c_char_p]
        L.oidnSetSharedFilterImage.argtypes = [P, ctypes.c_char_p, P, ctypes.c_int, Z, Z, Z, Z, Z]; L.oidnSetFilterBool.argtypes = [P, ctypes.c_char_p, ctypes.c_bool]; L.oidnCommitFilter.argtypes = L.oidnExecuteFilter.argtypes = [P]; L.oidnGetDeviceError.argtypes = [P, ctypes.POINTER(ctypes.c_char_p)]
        L.dev = L.oidnNewDevice(1); L.oidnCommitDevice(L.dev)
    L = _oidn; a = np.ascontiguousarray(a[..., :3], dtype=np.float32); o = np.zeros_like(a); h, w, _ = a.shape; f = L.oidnNewFilter(L.dev, b'RT')
    L.oidnSetSharedFilterImage(f, b'color', a.ctypes.data, 3, w, h, 0, 0, 0); L.oidnSetSharedFilterImage(f, b'output', o.ctypes.data, 3, w, h, 0, 0, 0); L.oidnSetFilterBool(f, b'hdr', hdr); L.oidnCommitFilter(f); L.oidnExecuteFilter(f)
    e = ctypes.c_char_p(); 
    if L.oidnGetDeviceError(L.dev, ctypes.byref(e)): raise RuntimeError(e.value)
    return o
def s_enc(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x*12.92, 1.055*x**(1/2.4)-.055)
def unwrap(o, size, margin=3):
    me = o.data; me.uv_layers.new(name='LM'); me.uv_layers.active = me.uv_layers['LM']; bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=margin/size, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
def text(p, m, s, size, at, rot=(0, 0, 0), depth=.02, font='/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf', space=1.0):
    if GEO and size < .0075: return
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.extrude = 0 if GEO and depth < .001 else depth/2; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = space; c.resolution_u = 1 if GEO else 3; c.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    for l in list(bm.loops.layers.uv): bm.loops.layers.uv.remove(l)
    p.add(bm, m, at, rot)
def camera(at, aim, lens=18):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); o.location = at; o.rotation_euler = (V(aim)-V(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; return o
