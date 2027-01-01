"""Daylight street set for the Stock Exchange still: sky, sun, paving and plain neighbours, shot with a shift lens from eye height."""
import math, os, bpy, bmesh
from mathutils import Vector as V
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; return m, nt, nt.nodes['Principled BSDF'], nt.nodes.new, nt.links.new
def grid(name, win, wall, w, h, gap, rough=.8, off=.0, tone=1.):
    """brick node used as a window grid (or as paving when the two colours are close)"""
    m, nt, b, N, L = nodes(name); g = N('ShaderNodeNewGeometry'); s = N('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], s.inputs[0]); c = N('ShaderNodeCombineXYZ'); br = N('ShaderNodeTexBrick'); br.offset = off
    if name.startswith('pav'): L(s.outputs[0], c.inputs[0]); L(s.outputs[1], c.inputs[1])
    else: a = N('ShaderNodeMath'); L(s.outputs[0], a.inputs[0]); L(s.outputs[1], a.inputs[1]); L(a.outputs[0], c.inputs[0]); L(s.outputs[2], c.inputs[1])
    L(c.outputs[0], br.inputs['Vector'])
    for k, v in (('Color1', (*win, 1)), ('Color2', (*[q*tone for q in win], 1)), ('Mortar', (*wall, 1)), ('Scale', 1), ('Mortar Size', gap), ('Mortar Smooth', 0), ('Brick Width', w), ('Row Height', h)): br.inputs[k].default_value = v
    nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .35; nz.inputs['Detail'].default_value = 9; nz.inputs['Roughness'].default_value = .65; L(g.outputs['Position'], nz.inputs['Vector']); mr = N('ShaderNodeMapRange'); mr.inputs[3].default_value = .55; mr.inputs[4].default_value = 1.35; L(nz.outputs[0], mr.inputs[0]); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L(br.outputs['Color'], mx.inputs[6]); L(mr.outputs[0], mx.inputs[7]); L(mx.outputs[2], b.inputs['Base Color'])
    if not name.startswith('pav'): r = N('ShaderNodeMapRange'); r.inputs[3].default_value = .06; r.inputs[4].default_value = rough; L(br.outputs['Fac'], r.inputs[0]); L(r.outputs[0], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = rough
    return m
def solidm(name, c):
    m, nt, b, N, L = nodes(name); g = N('ShaderNodeNewGeometry'); nz = N('ShaderNodeTexNoise'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 1.2, .12); L(g.outputs['Position'], mp.inputs[0]); L(mp.outputs[0], nz.inputs['Vector']); nz.inputs['Detail'].default_value = 9; nz.inputs['Scale'].default_value = 1; mr = N('ShaderNodeMapRange'); mr.inputs[3].default_value = .5; mr.inputs[4].default_value = 1.3; L(nz.outputs[0], mr.inputs[0]); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = (*c, 1); L(mr.outputs[0], mx.inputs[7]); L(mx.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9; return m
def box(lo, hi, m): 
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = V([(lo[i]+hi[i])/2+v.co[i]*(hi[i]-lo[i]) for i in range(3)])
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); me.materials.append(m); bpy.context.scene.collection.objects.link(bpy.data.objects.new('b', me))
def shoot(k, out, n, res, spp):
    S = bpy.context.scene; W = S.world.node_tree; bg = W.nodes['Background']; sky = W.nodes.new('ShaderNodeTexSky')
    try: sky.sky_type = 'MULTIPLE_SCATTERING'
    except TypeError: sky.sky_type = 'HOSEK_WILKIE'
    sky.sun_elevation = math.radians(46); sky.sun_rotation = math.radians(215)
    if hasattr(sky, 'sun_disc'): sky.sun_disc = False
    W.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = float(os.environ.get('SKY', .13))
    sd = bpy.data.lights.new('sun', 'SUN'); sd.energy = float(os.environ.get('SUN', 4.4)); sd.angle = math.radians(.6); sd.color = (1, .93, .82); so = bpy.data.objects.new('sun', sd); S.collection.objects.link(so); so.rotation_euler = V((.62, .74, -1.35)).to_track_quat('-Z', 'Y').to_euler()
    pav = grid('pav', (.20, .19, .18), (.07, .07, .065), .9, .6, .012, .75, .5, .82); walk = grid('pavwalk', (.34, .33, .31), (.13, .125, .12), 1.5, 1.5, .012, .85, 0, .88); tan = grid('tan', (.035, .045, .055), (.46, .41, .33), 2.3, 3.7, .62, .9); gry = grid('gry', (.03, .04, .05), (.38, .37, .35), 2.0, 3.9, .48, .85); brn = grid('brn', (.03, .035, .04), (.25, .17, .12), 2.1, 3.5, .60, .9)
    box((-200, -200, -.35), (200, 60, -.15), pav); box((-120, -4.5, -.3), (120, 2, 0), walk); box((-120, -60, -.3), (120, -24, 0), walk)
    box((-58, .5, 0), (-21.6, 40, 62), tan); box((21.6, .2, 0), (60, 40, 86), gry); box((-10, 48, 0), (40, 90, 120), brn); box((-90, -62, 0), (-30, -36.0, 70), gry); box((26, -62, 0), (90, -36, 64), tan); box((-22, -95, 0), (18, -62, 54), brn)
    for x0, x1, H_, m, st, fl, yf in ((-58, -21.6, 62, tan, 2.3, 3.7, .5), (21.6, 60, 86, gry, 2.0, 3.9, .2)):      # piers, sills and belt courses on the neighbours
        st_ = solidm('st%d' % x0, (.50, .45, .37) if x0 < 0 else (.42, .41, .39)); x = math.ceil(x0/st)*st
        while x < x1: box((x-.36, yf-.32, 0), (x+.36, yf+.1, H_), st_); x += st
        for q in range(1, int(H_/fl)): box((x0, yf-(.55 if q % 5 == 1 else .18), q*fl-.45), (x1, yf+.1, q*fl+.30), st_)
    b = bpy.data.materials.get('nightwin'); 
    if b: nd = b.node_tree.nodes['Principled BSDF']; [b.node_tree.links.remove(q) for q in list(nd.inputs['Emission Strength'].links)]; nd.inputs['Emission Strength'].default_value = .04; nd.inputs['Base Color'].default_value = (.16, .15, .13, 1); nd.inputs['Roughness'].default_value = .08
    S.view_settings.exposure = float(os.environ.get('EXP', .35)); S.view_settings.look = 'AgX - Medium High Contrast'; S.render.resolution_x, S.render.resolution_y = res, int(res*.8); S.cycles.samples = spp; S.cycles.use_denoising = True; S.cycles.max_bounces = 7; S.render.image_settings.file_format = 'PNG'
    c = k.camera((-11, -46, 1.75), (-11+46*.20, 0, 1.75), 23); c.data.shift_y = .335; c.data.clip_end = 900
    def go(i): S.render.filepath = f'{out}/{n}_{i}.png'; bpy.ops.render.render(write_still=True)
    go(1); c.data.shift_y = 0; c.location = (-15, -33, 1.75); c.data.lens = 52; c.rotation_euler = (V((-3.5, 0, 24.5))-c.location).to_track_quat('-Z', 'Y').to_euler(); go(2)
