"""python preview.py <module> <fn> [...]: quick studio render of props, to /tmp/prev.png"""
import sys, importlib, kit as k
from mathutils import Vector as V
k.reset(); m = importlib.import_module(sys.argv[1]); x = 0; h = 0; names = sys.argv[2].split(',')
for c in names: 
    if '(' in c: eval('m.'+c.replace(';', ',')) 
    else: getattr(m, c)()
for p in list(k.Prop.all.values()):
    me = p.build(); b = [V(v.co) for v in me.vertices]; lo = min(v.x for v in b); hi = max(v.x for v in b); x += .05-lo; p.put((x, 0, 0), 0); x += hi; h = max(h, max(v.z for v in b)); print(p.name, len(me.polygons), sum(len(f.vertices)-2 for f in me.polygons))
bpy = k.bpy; ob = k.assemble(); f = k.Prop('f'); me = bpy.data.meshes.new('f'); me.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); me.materials.append(k.mat('white')); bpy.context.scene.collection.objects.link(bpy.data.objects.new('f', me))
s = max(x, h*1.6); k.light('m', 'AREA', (x/2-s, -s*1.2, s*1.5), 60*s*s, 4500, (x/2, 0, h/2), size=s*.6); k.light('m', 'AREA', (x/2+s, s*.4, s), 35*s*s, 3200, (x/2, 0, h/2), size=s*.3)
w = bpy.context.scene.world.node_tree.nodes['Background']; w.inputs[0].default_value = (.5, .55, .6, 1); w.inputs[1].default_value = .25
c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); c.lens = 50; d = V((-.28, -1, .5)).normalized()*s*1.75; o.location = V((x/2, 0, h*.45))+d; o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); S = bpy.context.scene; S.camera = o
S.render.resolution_x = 1400; S.render.resolution_y = 800; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.filepath = sys.argv[3] if len(sys.argv) > 3 else '/tmp/prev.png'; bpy.ops.render.render(write_still=True)
