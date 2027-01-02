"""python export_unreal.py shop|lobby outdir: one FBX per prop, the room as its own FBX, PNG textures, and layout.json
(placements, lights, materials) so the Unreal scene can be assembled by script. Metres, Z up; Unreal import scale 100, Y flipped.
Props are the full-detail versions (meant for Nanite) with the 2K maps from texhi/, which textures_hi.py paints. A material's "hi"
entry lists its maps and values; "grime", "blocks" and "warp" there are shader effects to rebuild in Unreal, not baked in."""
import sys, importlib, json, os, kit as k
from PIL import Image
k.HI = True; name, out = sys.argv[1:3]; out = f'{out}/{name}'; os.makedirs(out+'/fbx', exist_ok=True); tx = f'{out}/../textures'; os.makedirs(tx, exist_ok=True); m = importlib.import_module(name); k.reset(); m.build(); bpy = k.bpy; L = dict(props=[], lights=[], materials={})
for p in k.Prop.all.values():
    if not p.places: continue
    o = bpy.data.objects.new(p.name, p.build()); bpy.context.scene.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.export_scene.fbx(filepath=f'{out}/fbx/SM_{p.name}.fbx', use_selection=True, mesh_smooth_type='FACE', use_tspace=False, path_mode='STRIP', bake_anim=False, object_types={'MESH'}); bpy.data.objects.remove(o)
    L['props'].append(dict(mesh='SM_'+p.name, materials=p.slots, at=[dict(pos=[round(float(v), 4) for v in a], rot=[round(float(v), 4) for v in r], scale=s) for a, r, s in p.places]))
    for s in p.slots: L['materials'][s] = {**k.MATS.get(s, {}), **({'hi': k.HIM[s]} if s in k.HIM else {'hi': dict(tex=k.GFX[s])} if s in k.GFX else {})}
for g, o in k.LIGHTS: d = o.data; L['lights'].append(dict(group=g, kind=d.type, pos=[round(v, 3) for v in o.location], rot=[round(v, 4) for v in o.rotation_euler], watts=d.energy, color=[round(v, 3) for v in d.color], size=getattr(d, 'size', getattr(d, 'shadow_soft_size', 0)), size_y=getattr(d, 'size_y', 0), angle=getattr(d, 'spot_size', 0)))
json.dump(L, open(f'{out}/layout.json', 'w'), indent=1)
for d in L['materials'].values():
    for q in ('map', 'n', 'rm', 'day', 'night'):
        if q in d and not os.path.exists(f'{tx}/{d[q]}.png'): Image.open(f'{k.TEX}/{d[q]}.webp').save(f'{tx}/{d[q]}.png')
for d in L['materials'].values():
    t = d.get('hi', {}).get('tex')
    for q in ('', '_r', '_n', '_h') if t else ():
        f = f'{k.TEXHI}/{t}{q}.png'; g = f'{tx}/hi_{t}{q}.' + ('png' if q == '_n' else 'jpg')
        if os.path.exists(f) and not os.path.exists(g): i = Image.open(f); i.save(g) if q == '_n' else i.convert('RGB' if not q else 'L').save(g, quality=93)
print(name, len(L['props']), 'meshes', len(L['lights']), 'lights')
