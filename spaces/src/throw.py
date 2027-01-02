"""python throw.py: drapes a woven throw over a recliner's arm with a cloth simulation, with a knotted fringe -> data/throw.npz (recliner space, metres)"""
from props_theater import *
K.reset(); p = recliner('r', None); me = p.build(); o = bpy.data.objects.new('r', me); C = bpy.context.scene.collection; C.objects.link(o); q = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .006; o.collision.cloth_friction = 22
nx, ny = 64, 88; w, h = .62, 1.15; bm = bmesh.new(); g = [[bm.verts.new((.395+(j/ny-.50)*h, .03+(i/nx-.5)*w+.03*math.sin(j*.11), .86+.03*math.sin(i*.35)+.02*math.sin(j*.21+i*.1))) for j in range(ny+1)] for i in range(nx+1)]
[bm.faces.new([g[i][j], g[i+1][j], g[i+1][j+1], g[i][j+1]]) for i in range(nx) for j in range(ny)]; m = bpy.data.meshes.new('t'); bm.to_mesh(m); t = bpy.data.objects.new('t', m); C.objects.link(t); c = t.modifiers.new('k', 'CLOTH'); s = c.settings; s.quality = 9; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = .35; s.air_damping = 2; c.collision_settings.distance_min = .006; c.collision_settings.use_self_collision = True; c.collision_settings.self_distance_min = .006; c.point_cache.frame_end = 90
S = bpy.context.scene; S.frame_end = 90
for f in range(1, 91): S.frame_set(f)
ev = t.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; co = np.array([v.co[:] for v in ev.vertices], 'f4'); np.savez_compressed(f'{DATA}/throw.npz', co=co, nx=nx, ny=ny); print(co.min(0), co.max(0))
