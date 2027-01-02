"""python shot.py shop|lobby view samples scale out  -- Cycles look check, all light groups on"""
import sys, importlib, kit as k, time
m = importlib.import_module(sys.argv[1]); k.reset(); m.build(); o = k.assemble(); 
for n, x in o.items(): print(n, 'tris', sum(len(f.vertices)-2 for f in x.data.polygons), 'mats', len([1 for s in set(p.material_index for p in x.data.polygons)]))
if '-n' in sys.argv: sys.exit()
if '-t' in sys.argv: [print(n*c, c, q) for n, c, q in sorted(((sum(len(f.vertices)-2 for f in p.build().polygons), len(p.places), p.name) for p in k.Prop.all.values() if p.places), key=lambda t: -t[0]*t[1])[:32]]; sys.exit()
v = m.VIEWS[int(sys.argv[2])] if ',' not in sys.argv[2] else (lambda q: dict(at=q[:3], aim=q[3:]))([float(x) for x in sys.argv[2].split(',')]); k.camera(v['at'], v['aim'], 17); g = dict(sky=m.SKY); k.set_group('main', g); S = k.bpy.context.scene
for a, b in k.LIGHTS: b.hide_render = False
for n, d in k.MATS.items():
    q = k.bpy.data.materials.get(n)
    if q and ('glow' in d or 'day' in d): q.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = d['glow'][0] if 'glow' in d else m.SKY[3]
S.world.node_tree.nodes['Background'].inputs[1].default_value = m.SKY[3]
sc = float(sys.argv[4]); S.render.resolution_x = int(1280*sc); S.render.resolution_y = int(800*sc); S.cycles.samples = int(sys.argv[3]); S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.view_settings.exposure = float(getattr(m, 'EXPOSE', 0)); S.render.filepath = sys.argv[5]; k.bpy.ops.render.render(write_still=True)
