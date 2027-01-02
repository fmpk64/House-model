"""python shot_theater.py <view index | x,y,z,ax,ay,az> <samples> <scale> <out> [house=1,cove=.5,...]  Cycles look check of the theater with chosen light levels"""
import sys, kit as k, theater as m, numpy as np
K0 = dict(house=(1, .80, .58), cove=(1, .74, .46), sconce=(1, .70, .40), floor=(1, .72, .42), screen=(1, 1, 1), rack=(1, .95, .9), glow=(.35, .6, 1))
v = m.VIEWS[int(sys.argv[1])] if ',' not in sys.argv[1] else (lambda q: dict(at=q[:3], aim=q[3:]))([float(x) for x in sys.argv[1].split(',')]); lv = {g: 1. for g in m.G}; lv.update({a: float(b) for a, b in (q.split('=') for q in (sys.argv[5] if len(sys.argv) > 5 else '').split(',') if q)}); ex = lv.pop('ex', 0)
k.reset(); m.build(); o = k.assemble(); S = k.bpy.context.scene
for n, x in o.items(): print(n, 'tris', sum(len(f.vertices)-2 for f in x.data.polygons), 'mats', len({p.material_index for p in x.data.polygons}))
if '-t' in sys.argv: [print(n*c, c, q) for n, c, q in sorted(((sum(len(f.vertices)-2 for f in p.build().polygons), len(p.places), p.name) for p in k.Prop.all.values() if p.places), key=lambda t: -t[0]*t[1])[:30]]
for g, l in k.LIGHTS: l.data.energy *= lv[g]; l.data.color = K0[g]
for n, d in k.MATS.items():
    q = k.bpy.data.materials.get(n)
    if q and 'glow' in d:
        b = q.node_tree.nodes['Principled BSDF']; b.inputs['Emission Strength'].default_value = d['glow'][0]*lv[d['glow'][1]]
        if 'map' not in d: b.inputs['Emission Color'].default_value = (*(np.array(k.lin(d['c']))*np.array(K0[d['glow'][1]])), 1)
    if n == 'film' and q: x = q.node_tree.nodes.new('ShaderNodeTexImage'); x.image = k.img('th_menu'); q.node_tree.links.new(x.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.6*lv['screen']
k.camera(v['at'], v['aim'], 18); sc = float(sys.argv[3]); S.render.resolution_x = int(1280*sc); S.render.resolution_y = int(800*sc); S.cycles.samples = int(sys.argv[2]); S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.view_settings.exposure = ex; S.render.filepath = sys.argv[4]; k.bpy.ops.render.render(write_still=True)
