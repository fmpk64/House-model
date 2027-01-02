"""Upholstery with real folds: every cushion is a cloth simulation (pressure inside, leather cut slightly too big, seams pinned),
then the folds are baked from the dense mesh onto a light one as a normal map plus a colour map with stitching and wear.
python leather.py sim <part>      one cushion, to /opt/th/sim/<part>.npz        (run several at once)
python leather.py bake <asset>    recliner | stool | pads: light mesh to ../data/<asset>.npz, maps to ../tex/th_<asset>*.webp"""
import bpy, bmesh, math, sys, os, time, numpy as np
from mathutils import Vector as V, Matrix as M, Euler
HERE = os.path.dirname(os.path.abspath(__file__)); SIM = '/opt/th/sim'; os.makedirs(SIM, exist_ok=True); PI = math.pi
# size w, d, h (top face = the side you touch). seams: (axis, position, from, to) on the top face, in metres.
PARTS = dict(
 seat=dict(size=(.60, .60, .17), edge=.050, seams=[(1, .13, -.3, .3), (0, -.195, -.3, .13), (0, .195, -.3, .13)], crown=.045, grow=.055, press=13, seed=1),
 foot=dict(size=(.60, .34, .10), edge=.040, seams=[(1, .0, -.3, .3)], crown=.026, grow=.045, press=12, seed=2),
 back=dict(size=(.62, .66, .17), edge=.055, seams=[(0, -.20, -.33, .33), (0, .20, -.33, .33), (1, -.13, -.2, .2), (1, .09, -.2, .2)], crown=.038, grow=.052, press=13, seed=3),
 head=dict(size=(.56, .23, .13), edge=.055, seams=[(0, -.17, -.12, .12), (0, .17, -.12, .12)], crown=.03, grow=.055, press=12, seed=4),
 arm=dict(size=(.17, .70, .10), edge=.048, seams=[(1, -.02, -.1, .1)], crown=.018, grow=.045, press=12, seed=5, res=.0062),
 side=dict(size=(.66, .34, .05), edge=.018, seams=[(0, -.02, -.2, .2)], crown=.008, grow=.035, press=5, seed=6),
 shell=dict(size=(.66, .74, .05), edge=.020, seams=[(0, x, -.37, .37) for x in (-.198, -.066, .066, .198)], crown=.014, grow=.024, press=9, seed=7),
 stoolseat=dict(size=(.44, .42, .11), edge=.045, seams=[(1, .0, -.22, .22)], crown=.035, grow=.055, press=12, seed=8, res=.0062),
 stoolback=dict(size=(.46, .26, .07), edge=.032, seams=[(0, x, -.13, .13) for x in (-.115, 0, .115)], crown=.016, grow=.04, press=11, seed=9, res=.0062),
 padA=dict(size=(.56, .56, .05), edge=.016, seams=[], crown=.022, grow=.03, press=7, seed=11),
 padB=dict(size=(.56, .56, .05), edge=.016, seams=[], crown=.022, grow=.03, press=7, seed=12),
 pillow=dict(size=(.46, .46, .13), edge=.060, seams=[], crown=.05, grow=.10, press=9, seed=13, soft=1),
)
def sim(name, frames=34):
    p = PARTS[name]; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; size = p['size']; h = V(size)/2; edge = p['edge']; res = p.get('res', .0072); rng = np.random.default_rng(p['seed'])
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); N = [max(2, 2*round(size[a]/res/2)) for a in range(3)]
    for a in range(3):
        for j in range(1, N[a]): bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=V([(-.5+j/N[a]) if q == a else 0 for q in range(3)]), plane_no=V([1 if q == a else 0 for q in range(3)]))
    # slide the grid so that seam lines fall exactly on a row of vertices
    bm.verts.ensure_lookup_table(); pin = []; seamv = []; cell = [size[a]/N[a] for a in range(3)]; snap = lambda a, s: round((s+h[a])/cell[a])*cell[a]-h[a]
    ph = rng.random((12, 4))
    for v in bm.verts:
        q = v.co.copy(); P = V([q[i]*size[i] for i in range(3)]); flat = P.copy(); c = V([max(-(h[i]-edge), min(h[i]-edge, P[i])) for i in range(3)]); d = P-c; k = sum(abs(abs(q[i])-.5) < 1e-4 for i in range(3)); top = q.z > .499
        if d.length > 1e-9: P = c+d.normalized()*min(edge, max(abs(x) for x in d))
        sunk = 0
        if top:
            P.z += p['crown']*(1-(2*q.x)**4)*(1-(2*q.y)**4)
            dm = 9
            for a, s, lo, hi in p['seams']:
                o = 1-a; dist = abs(flat[a]-snap(a, s)); out = max(lo-flat[o], flat[o]-hi, 0); dm = min(dm, math.hypot(dist, out))
            if dm < .03: P.z -= (p['crown']*.75+.008)*(1-dm/.03)**1.5
            if dm < 1e-4: sunk = 1
        # a little disorder, so the folds are not mirror images
        P += V([.0012*sum(math.sin(flat.x*60*ph[i, 0]+flat.y*60*ph[i, 1]+6.28*ph[i, 2]) for i in range(b, b+4))/2 for b in (0, 4, 8)])
        v.co = P; rim = top and k >= 2
        if P.z < -h.z*.35 or sunk or rim: pin.append(v.index)
        if sunk or rim: seamv.append(v.index)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); S.collection.objects.link(o); o.vertex_groups.new(name='pin').add(pin, 1, 'REPLACE')
    m = o.modifiers.new('c', 'CLOTH'); c = m.settings; c.quality = 6; c.mass = .35; c.tension_stiffness = c.compression_stiffness = 40; c.shear_stiffness = 15; c.bending_stiffness = .5 if p.get('soft') else 1.4; c.tension_damping = c.compression_damping = 15; c.air_damping = 3; c.vertex_group_mass = 'pin'; c.use_pressure = True; c.uniform_pressure_force = p['press']; c.shrink_min = -p['grow']; c.effector_weights.gravity = 0; m.collision_settings.use_collision = False; m.point_cache.frame_end = frames
    for f in range(1, frames+1): S.frame_set(f); o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); co = np.zeros(len(e.vertices)*3, 'f4'); e.vertices.foreach_get('co', co); q = np.array([list(f.vertices) for f in e.polygons if len(f.vertices) == 4], 'i4'); sv = np.zeros(len(e.vertices), 'f4'); sv[seamv] = 1
    np.savez(f'{SIM}/{name}.npz', co=co.reshape(-1, 3), q=q, seam=sv, size=np.array(size)); print(name, len(co)//3, np.abs(co).max())

def T(at, rot=(0, 0, 0), bend=None): return dict(m=M.Translation(V(at)) @ Euler(rot).to_matrix().to_4x4(), bend=bend)
D = math.radians
def lumbar(p): p = p.copy(); p[:, 2] += .030*np.exp(-((p[:, 1]+.14)/.13)**2)-.03*(p[:, 1]/.33)**2*(p[:, 1] > 0)+.030*(np.abs(p[:, 0])/.31)**2.5; return p
def fall(p): p = p.copy(); t = np.clip((-.12-p[:, 1])/.18, 0, 1); p[:, 2] -= .055*t**2; p[:, 2] += .018*(np.abs(p[:, 0])/.30)**3; return p
def round_back(p): p = p.copy(); p[:, 2] -= .055*(np.abs(p[:, 0])/.37)**2.4; return p
RA = D(104)      # back leans 14 degrees: part's top (z) faces the front (-y)
def backpart(y, z, off=0): return T((0, y, z), (RA, 0, 0))
ASSETS = dict(
 recliner=dict(tex=2048, tris=15000, parts=[('seat', T((0, -.10, .385), (D(-4), 0, 0), fall)), ('foot', T((0, -.445, .215), (D(82), 0, 0))), ('back', T((0, .285, .745), (D(76), 0, 0), lumbar)), ('head', T((0, .335, 1.115), (D(70), 0, 0), lambda p: p)),
   ('arm', T((-.395, .09, .600), (0, 0, 0))), ('arm', T((.395, .09, .600), (0, 0, PI), )), ('side', T((-.474, .02, .325), (D(90), 0, D(-90)))), ('side', T((.474, .02, .325), (D(90), 0, D(90)))), ('shell', T((0, .505, .80), (D(104), 0, PI), round_back))]),
 stool=dict(tex=1024, tris=5200, parts=[('stoolseat', T((0, 0, .715))), ('stoolback', T((0, .205, .93), (D(80), 0, 0), lambda p: np.stack([p[:, 0], p[:, 1], p[:, 2]+.10*(np.abs(p[:, 0])/.23)**2], 1)))]),
 pads=dict(tex=1024, tris=2600, parts=[('padA', T((0, 0, 0))), ('padB', T((1, 0, 0)))]),
 pillow=dict(tex=1024, tris=2600, parts=[('pillow', T((0, 0, 0)))]),
)
def bake(name):
    A = ASSETS[name]; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 12; S.cycles.device = 'CPU'; C = S.collection
    hi = []; tot = 0; loads = [(n, t, np.load(f'{SIM}/{n}.npz')) for n, t in A['parts']]; area = sum(z['size'][0]*z['size'][1] for _, _, z in loads); lows = []
    mL = bpy.data.materials.new('L'); mT = bpy.data.materials.new('T'); mP = bpy.data.materials.new('P')
    for n, t, z in loads:
        co = z['co'].astype('f8').copy(); q = z['q']
        if t['bend']: co = t['bend'](co)
        R = np.array(t['m']); co = co@R[:3, :3].T+R[:3, 3]; me = bpy.data.meshes.new(n); me.from_pydata(co.tolist(), [], q.tolist()); [setattr(f, 'use_smooth', True) for f in me.polygons]; me.materials.append(mL); o = bpy.data.objects.new(n, me); C.objects.link(o)
        # dense: one more subdivision, so folds are smooth in the normal map
        o2 = bpy.data.objects.new(n+'h', me.copy()); C.objects.link(o2); s = o2.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; hi.append(o2)
        # twin rows of stitches beside each seam, and a welt along the rim
        sv = z['seam'] > 0; bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.normal_update(); st = bmesh.new(); size = z['size']; ref = z['co']
        for e in bm.edges:
            a, b = e.verts
            if not (sv[a.index] and sv[b.index]): continue
            d = b.co-a.co; L_ = d.length
            if L_ < 1e-5: continue
            fs = [f for f in e.link_faces]
            for f in fs:
                if f.normal.length == 0: continue
                side = (f.calc_center_median()-(a.co+b.co)/2); side -= d*(side.dot(d)/d.length_squared)
                if side.length < 1e-6: continue
                side.normalize(); nn = f.normal; c = (a.co+b.co)/2+side*.0062+nn*.0009; u = d.normalized(); w = .00085; l = L_*.30
                vs = [st.verts.new(c+u*x*l+side*y*w+nn*zz*w*1.0) for zz in (-.5, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                for F in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): st.faces.new([vs[i] for i in F])
        bm.free(); sm = bpy.data.meshes.new(n+'st'); bmesh.ops.recalc_face_normals(st, faces=st.faces); st.to_mesh(sm); st.free(); sm.materials.append(mT); so = bpy.data.objects.new(n+'st', sm); C.objects.link(so); hi.append(so)
        k = max(300, int(A['tris']*size[0]*size[1]/area)); dm = o.modifiers.new('sm', 'SMOOTH'); dm.factor = .5; dm.iterations = 6; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, k/(2*len(q))); d.use_collapse_triangulate = True; lows.append(o)
        if name == 'pads':      # wall pads are only seen from the front: an even grid laid over the cushion, so nothing folds behind its board
            from mathutils.bvhtree import BVHTree
            o.modifiers.clear(); T_ = BVHTree.FromPolygons(co.tolist(), q.tolist()); lo_, hi_ = co.min(0)+.013, co.max(0)-.013; G_ = 20; t_ = [.5-.5*math.cos(math.pi*(i/G_*.8+.1))/math.cos(math.pi*.1) for i in range(G_+1)]; t_ = [0]+t_+[1]; G_ += 2; P_ = []
            for i_, a in enumerate(t_):
                for j_, b in enumerate(t_): x, y = lo_[0]+(hi_[0]-lo_[0])*a, lo_[1]+(hi_[1]-lo_[1])*b; h = T_.ray_cast((x, y, 1), (0, 0, -1))[0]; P_.append((x, y, -.001 if i_ in (0, G_) or j_ in (0, G_) else max(.004, h.z if h else 0)))
            gm = bpy.data.meshes.new('g'); gm.from_pydata(P_, [], [(i*(G_+1)+j, (i+1)*(G_+1)+j, (i+1)*(G_+1)+j+1, i*(G_+1)+j+1) for i in range(G_) for j in range(G_)]); [setattr(f, 'use_smooth', True) for f in gm.polygons]; gm.materials.append(mL); o.data = gm; t3 = o.modifiers.new('t', 'TRIANGULATE')
    dg = bpy.context.evaluated_depsgraph_get()
    for o in lows: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    # drop faces nobody can see (undersides inside the frame stay; they are few)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in lows]; bpy.context.view_layer.objects.active = lows[0]
    partid = np.concatenate([np.full(len(o.data.polygons), i) for i, o in enumerate(lows)]); bpy.ops.object.join(); lo = bpy.context.view_layer.objects.active; lo.name = 'low'; me = lo.data; [setattr(f, 'use_smooth', True) for f in me.polygons]; me.uv_layers.new(name='UV0'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=D(66), island_margin=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=5/A['tex'], shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    if name == 'pads':      # two clean squares side by side
        for pg in me.polygons:
            e_ = .8 if min(me.vertices[v_].co.z for v_ in pg.vertices) < 0 else 1      # the edge wraps in plain leather, without stretched stitches
            for l_ in pg.loop_indices: c_ = me.vertices[me.loops[l_].vertex_index].co; k_ = int(c_.x > .5); me.uv_layers['UV0'].data[l_].uv = (((c_.x-k_)*e_+.29)/.58*.48+.01+k_*.5, (c_.y*e_+.29)/.58*.98+.01)
    N = A['tex']; im = bpy.data.images.new('b', N, N, float_buffer=True); mb = bpy.data.materials.new('B'); mb.use_nodes = True; nt = mb.node_tree; x = nt.nodes.new('ShaderNodeTexImage'); x.image = im; nt.nodes.active = x; me.materials.clear(); me.materials.append(mb); [setattr(f, 'material_index', 0) for f in me.polygons]
    for m_, c in ((mL, 0), (mT, 1)): m_.use_nodes = True; b = m_.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (c, c, c, 1); b.inputs['Emission Strength'].default_value = 1
    geo = mL.node_tree.nodes.new('ShaderNodeNewGeometry')
    def go(kind, **k):
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in hi]; lo.select_set(True); bpy.context.view_layer.objects.active = lo; lo.hide_render = False
        bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=.012, max_ray_distance=.03, margin=8, use_clear=True, **k); return np.array(im.pixels[:], 'f4').reshape(N, N, 4)[..., :3].copy()
    t0 = time.time(); nm = go('NORMAL', normal_space='TANGENT'); print('normal', time.time()-t0); st = go('EMIT')[..., 0]; lo.hide_render = True; S.cycles.samples = 20
    S.world = bpy.data.worlds.new('w'); S.world.light_settings.distance = .10; ao = go('AO')[..., 0]; print('maps', time.time()-t0)
    # curvature from the normal map: folds catch wear, creases hold dirt
    from PIL import Image, ImageFilter
    n2 = nm*2-1; cv = (np.roll(n2[..., 0], -1, 1)-np.roll(n2[..., 0], 1, 1))+(np.roll(n2[..., 1], -1, 0)-np.roll(n2[..., 1], 1, 0)); g = lambda a, r: np.asarray(Image.fromarray(np.clip(a*127.5+127.5, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), 'f4')/127.5-1
    cv = g(np.clip(cv*2.5, -1, 1), N/1024*1.2); np.savez_compressed(f'{SIM}/{name}_maps.npz', nm=nm.astype('f2'), st=st.astype('f2'), ao=ao.astype('f2'), cv=cv.astype('f2'))
    os.makedirs(HERE+'/data', exist_ok=True); me.calc_loop_triangles(); co = np.zeros(len(me.vertices)*3, 'f4'); me.vertices.foreach_get('co', co); uv = np.zeros(len(me.loops)*2, 'f4'); me.uv_layers['UV0'].data.foreach_get('uv', uv); tri = np.array([list(t.loops) for t in me.loop_triangles], 'i4'); vi = np.zeros(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi)
    np.savez_compressed(f'{HERE}/data/{name}.npz', co=co.reshape(-1, 3), f=vi[tri].astype('i4'), uv=uv.reshape(-1, 2)[tri].astype('f4'), part=partid[[t.polygon_index for t in me.loop_triangles]].astype('i1')); maps(name); print(name, len(tri), 'tris')
def maps(name):
    """colour and normal maps: pigment that pools and wears, stitches, fine grain on top"""
    from PIL import Image
    z = np.load(f'{SIM}/{name}_maps.npz'); nm, st, ao, cv = (z[k].astype('f4') for k in ('nm', 'st', 'ao', 'cv')); N = len(st); fy = np.fft.fftfreq(N)[:, None]*N; fx = np.fft.fftfreq(N)[None]*N
    def noise(b, lo=0, seed=0): f = np.hypot(fx, fy); f[0, 0] = 1; a = f**(-b/2); a[f < lo] = 0; a[0, 0] = 0; q = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((N, N)))*a).real; return q/q.std()
    c = np.ones((N, N))*.86+.030*noise(2.4, seed=1)+.012*noise(.8, 30, seed=2); c += .34*np.clip(cv, 0, 1)+.30*np.clip(cv, -1, 0); c *= .42+.58*np.clip(ao, 0, 1)**.9; rgb = np.stack([c*1.0, c*(.985+.03*np.clip(cv, 0, 1)), c*(.97+.05*np.clip(cv, 0, 1))], -1)
    if name == 'pillow': rgb = np.stack([np.ones((N, N))*.9*(.5+.5*ao)]*3, -1)
    hx = lambda h: np.array([int(h[i:i+2], 16) for i in (0, 2, 4)])/255; toL = lambda a: np.where(a <= .04045, a/12.92, ((a+.055)/1.055)**2.4); toS = lambda a: np.where(a <= .0031308, a*12.92, 1.055*np.clip(a, 0, None)**(1/2.4)-.055)
    base, thread = dict(recliner=('5d3e2b', 'cdb08a'), stool=('5d3e2b', 'cdb08a'), pads=('493a32', 'a98c66'), pillow=('ffffff', 'ffffff'))[name]; w = np.clip(st*1.3, 0, 1)[..., None]
    rgb = toS(np.clip(rgb*toL(hx(base))*1.12*(1-w)+w*toL(hx(thread))*np.clip(.45+.55*ao, 0, 1)[..., None], 0, 1)); Image.fromarray((np.clip(rgb, 0, 1)*255+.5).astype('uint8')[::-1]).save(f'{HERE}/../tex/th_{name}.webp', quality=88, method=6)
    n2 = np.clip(nm, 0, 1); Image.fromarray((np.stack([n2[..., 0], n2[..., 1], n2[..., 2]], -1)*255+.5).astype('uint8')[::-1]).save(f'{HERE}/../tex/th_{name}_n.webp', quality=92, method=6)
if __name__ == '__main__': dict(sim=sim, bake=bake, maps=maps)[sys.argv[1]](*sys.argv[2:])
