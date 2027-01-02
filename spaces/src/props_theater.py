"""Props and trim for the home theater. Metres, Z up; props face -Y unless noted. Lights are baked white and coloured live."""
import kit as K, random
from kit import *
import props_hi as P
from props_hi import screw, label, knurl, slab, driver, tweeter, rpath, sm01, spl, sweep, posts
K.GEO = True      # props_hi keeps its fine parts with phone-weight segments
DATA = os.path.join(HERE, 'data'); FD = os.path.join(HERE, 'fonts', '')
G = ('house', 'cove', 'sconce', 'floor', 'screen', 'rack', 'glow')
MATS.update({
 'wal': dict(c='ffffff', r=.4, map='th_walnut', n='th_walnut_n', rm='th_walnut_r', m=.62, ns=.5), 'linen': dict(c='a7a39a', r=.92, map='th_linen', n='th_linen_n', m=.42, ns=.9), 'linendk': dict(c='4f4f52', r=.95, map='th_linen', n='th_linen_n', m=.42),
 'carpet': dict(c='ffffff', r=1, map='th_carpet', n='th_carpet_n', m=1.15), 'velvet': dict(c='08080a', r=1, map='th_pile', m=.5), 'suede': dict(c='6b5f54', r=.95, map='th_suede', m=.9), 'suededk': dict(c='23262f', r=1, map='th_suede', m=.9), 'starcloth': dict(c='0a0e1a', r=1, map='th_suede', m=.9),
 'recl': dict(c='ffffff', r=.37, map='th_recliner', n='th_recliner_n', uv='own', grain=46), 'stoolhide': dict(c='ffffff', r=.37, map='th_stool', n='th_stool_n', uv='own', grain=20), 'padhide': dict(c='ffffff', r=.46, map='th_pads', n='th_pads_n', uv='own', grain=18), 'pillowcloth': dict(c='31435c', r=1, map='th_pillow', n='th_pillow_n', uv='own', grain=9, gn='th_linen_n'), 'hide': dict(c='6f4a33', r=.46, map='leather', n='leather_n', m=.35), 'hidedk': dict(c='51392c', r=.48, map='leather', n='leather_n', m=.35),
 'abrass': dict(c='b08a54', r=.27, metal=1, n='brushed_n', m=.3), 'abronze': dict(c='6d543d', r=.36, metal=1, n='brushed_n', m=.3), 'dbronze': dict(c='2b231c', r=.42, metal=.9), 'lacquer': dict(c='060607', r=.07, mirror=1), 'blacktop': dict(c='ffffff', r=.14, map='darkstone', m=1.3), 'ribglass': dict(c='f6e2bf', r=.25, glow=(3.4, 'sconce')), 'flameglass': dict(c='fff0d2', glow=(9, 'sconce')),
 'lens': dict(c='fff6e8', glow=(16, 'house')), 'ledcove': dict(c='ffffff', glow=(5, 'cove')), 'ledfloor': dict(c='ffffff', glow=(4, 'floor')), 'ledshelf': dict(c='fff3df', glow=(5, 'sconce')), 'ledwork': dict(c='ffffff', glow=(7, 'rack')), 'ledrack': dict(c='ffffff', glow=(2.0, 'glow')), 'film': dict(c='ffffff', glow=(1.0, 'screen'), film=1), 'poster': dict(c='ffffff', glow=(.9, 'sconce'), map='th_posters', uv='own'),
 'gear': dict(c='ffffff', glow=(1.3, 'glow'), map='th_gear', uv='own'), 'gearz1': dict(c='ffffff', glow=(1.0, 'sconce'), map='th_gear', uv='own'), 'ledg': dict(c='4dff9a', glow=(3, 'glow')), 'ledb': dict(c='3fa8ff', glow=(4, 'glow')), 'leda': dict(c='ffa53f', glow=(3, 'glow')), 'drawing': dict(c='ffffff', r=.3, map='th_drawing', uv='own'),
 'rubberfl': dict(c='ffffff', r=.62, map='th_rubber', m=.9), 'ghost': dict(c='a7a59e', r=.9), 'galvz': dict(c='b4b8bb', r=.38, metal=.9, n='brushed_n', m=.6), 'foil': dict(c='c9ccd0', r=.34, metal=.9, map='th_foil', n='th_foil_n', m=.5), 'wool': dict(c='c9b184', r=1, map='th_wool', n='th_wool_n', m=.5), 'stud': dict(c='d9b98a', r=.8, map='oak', n='oak_n', m=1.1), 'gyp': dict(c='c9c6bd', r=.95), 'mlv': dict(c='1a1b1d', r=.7), 'gearblk': dict(c='141518', r=.5, metal=.2), 'geargry': dict(c='5b5f65', r=.42, metal=.7), 'anod': dict(c='23252a', r=.34, metal=.8), 'catblue': dict(c='2557b5', r=.5), 'catyel': dict(c='d8a62a', r=.5), 'catgrn': dict(c='2f8a4f', r=.5), 'catwht': dict(c='d9d9d5', r=.5), 'catblk': dict(c='121214', r=.5), 'whisky': dict(c='6b3a0b', r=.05, glass=.68), 'crystal': dict(c='eef4f6', r=.02, glass=.17), 'niche': dict(c='dfe9e6', r=.02, glass=.05), 'popcorn': dict(c='f3e2b4', r=.9), 'redstripe': dict(c='9c2a22', r=.6), 'cream': dict(c='ece4d2', r=.7), 'throw': dict(c='d8cdb9', r=1, map='th_knit', n='th_knit_n', uv='own', ns=1.1), 'ledlip': dict(c='ffffff', glow=(1.3, 'cove')), 'baffle': dict(c='2c2d30', r=.34), 'foam': dict(c='1a1b1e', r=1), 'spruce': dict(c='c89b62', r=.6, map='oak', n='oak_n', m=.9)})
class TP(Prop):
    """Prop with full-range texture coordinates (the theater's web file stores them as floats)"""
    def add(s, bm, m, at=(0, 0, 0), rot=(0, 0, 0), grain='z', uvs=None, smooth=True, fix=True):
        if fix: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        m = MAP.get(m, m); d = MATS[m]; k = d.get('m', 1); i = s._slot(m); T = M.Translation(V(at)) @ Euler(rot).to_matrix().to_4x4(); src = bm.loops.layers.uv.get('own'); vm = {v: s.bm.verts.new(T @ v.co) for v in bm.verts}; ax = {'x': 0, 'y': 1, 'z': 2, 'fix': 1}[grain]; w = grain == 'fix'
        off = V((0, 0)) if w or src or m in ('carpet',) else V((math.sin(len(s.bm.faces)*1.7)*3.1, math.cos(len(s.bm.faces)*2.3)*2.7))
        for f in bm.faces:
            try: nf = s.bm.faces.new([vm[v] for v in f.verts])
            except ValueError: continue
            nf.material_index = i; nf.smooth = smooth; n = f.normal; a = max(range(3), key=lambda q: abs(n[q])); o = [q for q in range(3) if q != a]; v_ = ax if ax in o else o[1]; u_ = o[0] if o[1] == v_ else o[1]
            for l, nl in zip(f.loops, nf.loops): c = (T @ l.vert.co) if m == 'carpet' else l.vert.co; nl[s.uv].uv = l[src].uv if src else V((c[u_]/k, c[v_]/k))+off
        bm.free(); return s
    def hides(s, name, m, at=(0, 0, 0), rot=(0, 0, 0), scale=1, part=None):
        """a baked upholstery mesh from data/, with its own texture layout"""
        z = np.load(f'{DATA}/{name}.npz'); f = z['f']; uv = z['uv']; co = z['co']; 
        if part is not None: q = z['part'] == part; f = f[q]; uv = uv[q]; w = co[np.unique(f)]; co = co-np.array([*((w.max(0)+w.min(0))/2)[:2], 0])
        bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); used = np.unique(f); vs = {i: bm.verts.new(V([float(c) for c in co[i]*np.array(scale)])) for i in used.tolist()}
        for t, u in zip(f.tolist(), uv.tolist()):
            try: F = bm.faces.new([vs[i] for i in t])
            except ValueError: continue
            for lp, q in zip(F.loops, u): lp[l].uv = q
        return s.add(bm, m, at, rot, fix=False)
    def mould(s, m, path, prof, n=(0, 0, 1), closed=False, flip=False, cap=True, inv=False):
        """sweeps a moulding profile [(out, up)] along a path with mitred corners. 'up' is n, 'out' is to the left of travel"""
        n = V(n).normalized(); pts = [V(p) for p in path]; N = len(pts); bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); k = MATS[MAP.get(m, m)].get('m', 1); rings = []; run = [0]
        for a, b in zip(pts, pts[1:]+[pts[0]]): run.append(run[-1]+(b-a).length)
        for i, p in enumerate(pts):
            t0 = (p-pts[i-1]).normalized() if closed or i else None; t1 = (pts[(i+1) % N]-p).normalized() if closed or i < N-1 else None; t0 = t0 or t1; t1 = t1 or t0; o0 = n.cross(t0); o1 = n.cross(t1); o = (o0+o1); o = o/max(.2, (1+o0.dot(o1))) 
            if flip: o = -o
            rings.append([bm.verts.new(p+o*a+n*b) for a, b in prof])
        arc = [0]; [arc.append(arc[-1]+math.hypot(q[0]-p[0], q[1]-p[1])) for p, q in zip(prof, prof[1:])]; of = math.sin(len(s.bm.faces)*1.3)*2; ccw = sum(p[0]*q[1]-q[0]*p[1] for p, q in zip(prof, prof[1:]+prof[:1])) > 0
        for i in range(N if closed else N-1):
            A, B = rings[i], rings[(i+1) % N]
            for j in range(len(prof)-1):
                q = [A[j], B[j], B[j+1], A[j+1]]; uv = [(arc[j], run[i]), (arc[j], run[i+1]), (arc[j+1], run[i+1]), (arc[j+1], run[i])]
                if (flip != ccw) != inv: q.reverse(); uv.reverse()
                try: f = bm.faces.new(q)
                except ValueError: continue
                for lp, u in zip(f.loops, uv): lp[l].uv = (u[0]/k+of, u[1]/k+of)
        if cap and not closed:
            for r in (rings[0], rings[-1]):
                try: f = bm.faces.new(r)
                except ValueError: continue
                for lp in f.loops: lp[l].uv = (of, of)
        return s.add(bm, m, fix=False)
def reed(p, m, a, b, out, hw, rise, k=4, seg=.45):
    """half-round strip from a to b standing on a surface: light enough to use by the hundred"""
    a, b, o = V(a), V(b), V(out); t = (b-a); L = t.length; t.normalize(); s_ = t.cross(o); n = max(1, math.ceil(L/seg)); bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); K_ = MATS[MAP.get(m, m)].get('m', 1); of = math.sin(len(p.bm.faces)*1.3)*2
    R_ = [[bm.verts.new(a+t*L*i/n+s_*hw*math.cos(PI*j/k)+o*rise*math.sin(PI*j/k)) for j in range(k+1)] for i in range(n+1)]
    for i in range(n):
        for j in range(k):
            f = bm.faces.new([R_[i][j], R_[i+1][j], R_[i+1][j+1], R_[i][j+1]])
            for lp, (u, v_) in zip(f.loops, ((j, i), (j, i+1), (j+1, i+1), (j+1, i))): lp[l].uv = (u*hw*.8/K_+of, v_*L/n/K_+of)
    bm.normal_update(); f = bm.faces[:][k//2]
    if f.normal.dot(o) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    return p.add(bm, m, fix=False)
def cut(size, at, cutters, m, p):
    """a flat board with real holes: cutters are ('c', x, y, r) or ('b', x0, y0, x1, y1)"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', V([v.co[i]*size[i]+at[i] for i in range(3)])) for v in bm.verts]; me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(o); bm = bmesh.new()
    for c in cutters:
        if c[0] == 'c': T = M.Translation((c[1], c[2], at[2])); bmesh.ops.create_cone(bm, cap_ends=True, segments=28, radius1=c[3], radius2=c[3], depth=size[2]*3, matrix=T)
        else: T = M.Translation(((c[1]+c[3])/2, (c[2]+c[4])/2, at[2])) @ M.Diagonal((c[3]-c[1], c[4]-c[2], size[2]*3, 1)); bmesh.ops.create_cube(bm, size=1, matrix=T)
    if cutters:
        mc = bpy.data.meshes.new('k'); bm.to_mesh(mc); oc = bpy.data.objects.new('k', mc); bpy.context.scene.collection.objects.link(oc); q = o.modifiers.new('b', 'BOOLEAN'); q.object = oc; q.operation = 'DIFFERENCE'; q.solver = 'EXACT'; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(oc)
    bm.free(); bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(me); [bm.loops.layers.uv.remove(l) for l in list(bm.loops.layers.uv)]; return p.add(bm, m)
MAP = dict(felt='velvet', seam='velvet', blackprint='rubber', silver='alu', gold='abrass', brass='abrass', bronze='abronze', blacksteel='gearblk', blackmatte='gearblk', sole='rubber')
Prop_ = K.Prop; P.Prop = TP      # props_hi pieces built from here share the same rules
def orient_all():
    for p in Prop.all.values():
        if p.mesh is None and p.places and getattr(p, 'open', 0): orient(p)
# ---- moulding profiles: (out from wall, up). Real joinery sections, finely broken curves ----
def arc(cx, cy, r, a0, a1, n=5): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)), cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def ogee(x0, y0, x1, y1, n=8): return [(x0+(x1-x0)*t, y0+(y1-y0)*(t-math.sin(2*PI*t)/(2*PI)*.95)) for t in [i/n for i in range(n+1)]]
CROWN = [(0, 0), (.014, 0), (.014, .012), (.022, .012)]+ogee(.024, .016, .078, .070)+[(.086, .070), (.086, .082)]+arc(.086, .104, .022, -90, 0, 4)+[(.120, .104), (.120, .132), (0, .132)]
BASE = [(0, 0), (.020, 0), (.020, .150)]+arc(.014, .150, .006, 0, 90, 2)+[(.014, .158)]+ogee(.014, .160, .004, .186, 6)+[(0, .190)]
RAIL = [(0, 0), (.008, .002)]+ogee(.010, .006, .030, .026, 6)+[(.034, .026), (.034, .030)]+arc(.034, .042, .012, -90, 90, 6)+[(.022, .056), (.018, .064), (0, .064)]
ARCHI = [(0, 0), (.022, 0), (.022, .034), (.030, .036), (.030, .068)]+ogee(.032, .070, .050, .090, 6)+[(.054, .090), (.054, .100), (0, .100)]
FRAME = [(0, 0), (0, .016), (.006, .020)]+arc(.016, .018, .008, 160, 20, 5)+[(.030, .016)]+ogee(.032, .015, .052, .004, 5)+[(.054, 0)]
BEAD = [(0, 0), (0, .004)]+arc(.004, .004, .004, 180, 0, 5)+[(.008, 0)]
# ---- seats ----
def recliner(name='recliner', tag='A1', cup='glass'):
    """walnut shell, brass reveal, simulated hides. Seat faces -Y"""
    p = TP(name); p.hides('recliner', 'recl')
    # moulded walnut back shell: curved board the quilted panel sits on
    bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); nx, nz = 14, 6; R = Euler((math.radians(104), 0, PI)).to_matrix(); g = {}
    for side in (0, 1):
        for i in range(nx+1):
            for j in range(nz+1): u = i/nx*2-1; v = j/nz*2-1; r_ = .03; hw = .415; hh = .435; x = u*hw; y = v*hh; z = -.075*abs(u)**2.6+(-.012 if side else -.046); g[side, i, j] = bm.verts.new(V((0, .505, .78))+R @ V((x, y, z)))
    def F(q, uv):
        f = bm.faces.new(q)
        for a, b in zip(f.loops, uv): a[l].uv = (b[0]/.62, b[1]/.62)
    for i in range(nx):
        for j in range(nz):
            uv = [(i*.06, j*.145), (i*.06+.06, j*.145), (i*.06+.06, j*.145+.145), (i*.06, j*.145+.145)]
            F([g[0, i, j], g[0, i+1, j], g[0, i+1, j+1], g[0, i, j+1]], uv); F([g[1, i, j], g[1, i, j+1], g[1, i+1, j+1], g[1, i+1, j]], [uv[0], uv[3], uv[2], uv[1]])
    for i in range(nx): [F([g[0, i, j], g[1, i, j], g[1, i+1, j], g[0, i+1, j]], [(0, i*.06), (.04, i*.06), (.04, i*.06+.06), (0, i*.06+.06)]) for j in (0, nz)]
    for j in range(nz): [F([g[0, i, j], g[0, i, j+1], g[1, i, j+1], g[1, i, j]], [(0, j*.145), (0, j*.145+.145), (.04, j*.145+.145), (.04, j*.145)]) for i in (0, nx)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ed = [e for e in bm.edges if e.calc_face_angle(0) > .7]; bmesh.ops.bevel(bm, geom=ed, offset=.006, segments=2, affect='EDGES', profile=.5); p.add(bm, 'wal', fix=False)
    for s in (-1, 1):
        p.box('wal', (.096, .80, .46), (s*.407, .04, .325), bevel=.010, seg=2, grain='z'); p.box('hide', (.05, .74, .07), (s*.395, .07, .545), bevel=.016, seg=3)
        # arm front: walnut block, brass band, cup holder and control strip
        p.box('wal', (.150, .125, .078), (s*.395, -.325, .594), bevel=.012, seg=3, grain='y'); p.box('abrass', (.152, .005, .080), (s*.395, -.259, .594), bevel=.001); p.lathe('abrass', [(.0395, .0005), (.0445, .0006), (.0452, .0030), (.0430, .0046), (.0395, .0040), (.0385, .0010), (.0380, -.055), (0, -.055)], (s*.395, -.325, .6332), n=28, cap=False); p.lathe('ledfloor', [(.0384, -.006), (.0384, -.0085)], (s*.395, -.325, .6332), n=24, cap=False)
        p.box('abrass', (.004, .76, .006), (s*.4565, .03, .094), bevel=.001)
    p.box('gearblk', (.022, .070, .004), (.395+.082, -.325, .600), bevel=.001, rot=(0, PI/2, 0)) ; [p.cyl('abrass', .0062, .0022, (.322, -.34+i*.022, .600), (0, -PI/2, 0), 14, .0006) for i in range(3)]
    p.box('gearblk', (.70, .78, .18), (0, .06, .18), bevel=.006); p.box('dbronze', (.80, .76, .055), (0, .05, .0275), bevel=.004); p.box('ledfloor', (.74, .006, .008), (0, -.335, .058), bevel=0)
    if tag: R_ = (math.radians(104-90), 0, 0); slab(p, 'abrass', .052, .030, .004, .002, (0, .600, 1.118), (math.radians(-76), 0, PI), ch=.0005); text(p, 'velvet', tag, .019, (0, .6025, 1.1185), (math.radians(104), 0, PI), .0006, FD+'josefin-sans-600.ttf')
    return p
def stool(name='stool'):
    p = TP(name); p.hides('stool', 'stoolhide'); p.box('wal', (.40, .38, .022), (0, 0, .652), bevel=.008, seg=2, grain='x')
    for x in (-1, 1):
        for y in (-1, 1): p.tube('wal', [(x*.155, y*.145, .645), (x*.185, y*.180, .32), (x*.208, y*.208, .012)], [.019, .016, .011], 10); p.lathe('abrass', [(.0118, 0), (.0135, .002), (.0140, .045), (.0125, .047)], (x*.207, y*.207, 0), (0, 0, 0), 14)
        p.tube('wal', [(x*.17, .165, .64), (x*.178, .205, .80), (x*.165, .245, 1.02)], [.015, .013, .010], 9)
    q = .190; p.tube('abrass', [(-q, -q, .245), (q, -q, .245), (q, q, .245), (-q, q, .245)], .0085, 8, closed=True); return p
# ---- loudspeakers ----
def horn(p, m, at, w, h, tw, d, n=36, rings=9):
    """wooden horn flare facing -Y: throat circle opening to a soft rectangle, with a rolled lip"""
    bm = bmesh.new(); R_ = []
    for i in range(rings+1):
        t = i/rings; e = t**2.1; hw = tw+(w/2-tw)*e; hh = tw+(h/2-tw)*(t**1.7); ex = 2+5*t; ring = []
        for k in range(n): a = 2*PI*k/n; c, s = math.cos(a), math.sin(a); ring.append(bm.verts.new((math.copysign(abs(c)**(2/ex), c)*hw, (1-t)*d, math.copysign(abs(s)**(2/ex), s)*hh)))
        R_.append(ring)
    for a, b in zip(R_, R_[1:]): [bm.faces.new([a[k], b[k], b[(k+1) % n], a[(k+1) % n]]) for k in range(n)]
    bm.normal_update(); f = R_[0][0].link_faces[0]; c = f.calc_center_median(); 
    if f.normal.dot(V((-c.x, 0, -c.z))) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    p.add(bm, m, at, grain='x', fix=False)
def statement_speaker(name='statement'):
    """twin 15-inch three-way with a carved walnut horn"""
    p = TP(name); w, d = .60, .50; H_ = .96; y = -d/2
    for s in (-1, 1): p.box('wal', (.045, d, H_), (s*(w/2-.0225), 0, .06+H_/2), bevel=.012, seg=3); p.box('abrass', (.004, d-.02, .004), (s*(w/2-.046), y+.25, .06+H_-.004), bevel=0)
    p.box('baffle', (w-.092, d-.05, H_-.004), (0, .01, .06+H_/2), bevel=.004); p.box('gearblk', (w+.06, d+.06, .040), (0, 0, .030), bevel=.006, seg=2); [p.lathe('abrass', [(.006, 0), (.020, .004), (.022, .010), (.022, .030), (.016, .034)], (x*(w/2+.005), yy*(d/2+.005), 0), n=18) for x in (-1, 1) for yy in (-1, 1)]
    for z in (.30, .745): driver(p, (0, y+.033, z), .196, 'cone', False, 56); p.torus('abrass', .2035, .0035, (0, y+.031, z), (PI/2, 0, 0), 56, 6)
    for z in (.085, .5225, .965): p.cyl('abrass', .006, .0022, (-.235, y+.034, z), (PI/2, 0, 0), 12); p.cyl('abrass', .006, .0022, (.235, y+.034, z), (PI/2, 0, 0), 12)
    z0 = .06+H_; p.box('wal', (w, d, .030), (0, 0, z0+.017), bevel=.008, seg=2, grain='x'); hz = z0+.032+.170
    ww, hh = .60, .32; pr = [(x, z) for x, z in rpath(ww, hh, .035, 4)]
    # horn body: solid walnut front ring around the flare, tapering back to the compression driver
    bm = bmesh.new(); A = [bm.verts.new((x, y-.02, z)) for x, z in pr]; n = len(A); ex = lambda a: (math.copysign(abs(math.cos(a))**(2/7), math.cos(a))*.262, math.copysign(abs(math.sin(a))**(2/7), math.sin(a))*.124); B = [bm.verts.new((*(lambda q: (q[0], y-.02, q[1]))(ex(math.atan2(v.co.z/.16, v.co.x/.30))),)) for v in A]; C = [bm.verts.new((v.co.x, y+.05, v.co.z)) for v in A]; D_ = [bm.verts.new((v.co.x*.42, y+.33, v.co.z*.62)) for v in A]
    for a, b in ((A, B), (C, A), (D_, C)): [bm.faces.new([a[i], a[(i+1) % n], b[(i+1) % n], b[i]]) for i in range(n)]
    bm.faces.new(D_); bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if A[0].link_faces[0].normal.y > .5: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bmesh.ops.bevel(bm, geom=[bm.edges.get((A[i], A[(i+1) % n])) for i in range(n)], offset=.006, segments=2, affect='EDGES', profile=.5); p.add(bm, 'wal', (0, 0, hz), grain='x', fix=False)
    horn(p, 'wal', (0, y-.02, hz), .524, .248, .024, .24); p.lathe('gearblk', [(.024, 0), (.012, -.004), (0, -.002)], (0, y+.215, hz), (PI/2, 0, 0), 20, cap=False); p.lathe('anod', [(.088, 0), (.092, .006), (.092, .09), (.080, .10), (0, .10)], (0, y+.325, hz), (-PI/2, 0, 0), 32, cap=False); [p.torus('alu', .0925, .0018, (0, y+.335+i*.012, hz), (PI/2, 0, 0), 32, 4) for i in range(7)]
    for s in (-1, 1): p.box('abrass', (.030, .20, .006), (s*.16, y+.12, z0+.034), bevel=.002); p.tube('abrass', [(s*.16, y+.06, z0+.035), (s*.16, y+.05, hz-.155)], .006, 8)
    # ring tweeter on top
    tz = hz+.178; p.lathe('abrass', [(.0, .0), (.052, .0), (.056, .004), (.056, .050), (.050, .0615), (.0496, .030)], (0, y+.10, tz+.045), (PI/2, 0, 0), 32, cap=False); p.lathe('gearblk', [(0, .020), (.0495, .020), (.0495, .0605), (.030, .036), (.016, .030), (.010, .040), (0, .052)], (0, y+.10, tz+.045), (PI/2, 0, 0), 32, cap=False); p.box('wal', (.06, .10, .012), (0, y+.08, tz-.014), bevel=.004)
    slab(p, 'abrass', .10, .018, .003, .0015, (0, y+.0335, .099), (PI/2, 0, 0), ch=.0004); text(p, 'velvet', 'MERIDIAN HORN', .0082, (0, y+.0316, .0990), (PI/2, 0, 0), .0004, FD+'josefin-sans-600.ttf', 1.15); return p
def sub_array(name='subs', n=4, pitch=1.06):
    """row of 18-inch woofers in a walnut case with brass guard rails; faces +Y in the room after a half turn"""
    p = TP(name); W_ = n*pitch+.10; H_ = .62; D_ = .44; y = -D_/2; p.b2('baffle', (-W_/2+.02, y+.03, .02), (W_/2-.02, D_/2, H_-.02), bevel=.004)
    path = [(-W_/2, 0, 0), (W_/2, 0, 0), (W_/2, 0, H_), (-W_/2, 0, H_)]; p.mould('wal', [(x, y+.03, z) for x, _, z in path], [(0, -.20), (0, .024), (.004, .028), (.026, .028), (.030, .024), (.034, .010), (.040, 0)], n=(0, -1, 0), closed=True, flip=False)
    for i in range(n):
        x = (i-(n-1)/2)*pitch; driver(p, (x, y+.030, H_/2), .236, 'cone', False, 56); p.torus('abrass', .2435, .0032, (x, y+.028, H_/2), (PI/2, 0, 0), 60, 6); [p.cyl('abrass', .0055, .002, (x+sx*.24, y+.030, H_/2+sz*.215), (PI/2, 0, 0), 10) for sx in (-1, 1) for sz in (-1, 1)]
        if i < n-1: p.box('wal', (.050, .020, H_-.09), (x+pitch/2, y+.022, H_/2), bevel=.005); [p.box('abrass', (.004, .003, H_-.10), (x+pitch/2+q*.012, y+.0115, H_/2), bevel=0) for q in (-1, 1)]
    for z in (.13, .31, .49): p.tube('abrass', [(-W_/2+.04, y-.012, z), (W_/2-.04, y-.012, z)], .0036, 6)
    return p
def ceiling_speaker(name='ceilspk', r=.115):
    p = TP(name); p.lathe('abronze', [(r+.018, 0), (r+.020, -.003), (r+.014, -.008), (r+.002, -.009), (r, -.006)], n=40, cap=False); P.uvdisc(p, 'perf', r, (0, 0, -.006), (PI, 0, 0), 40); return p
def downlight(name='downlight'):
    p = TP(name); p.lathe('abronze', [(.062, .0005), (.064, -.0020), (.058, -.0045), (.047, -.0040), (.0455, 0)], n=32, cap=False); p.lathe('gearblk', [(.0455, 0), (.041, .018), (.038, .040), (.036, .055)], n=28, cap=False); p.lathe('alu', [(.036, .055), (.030, .072)], n=24, cap=False); p.cyl('lens', .030, .002, (0, 0, .070), n=20, bevel=0); orient(p); return p
def slot_diffuser(name='slot', L=1.30):
    """linear bar supply grille with the black plenum throat behind it"""
    p = TP(name); W_ = .105; path = [(-W_/2, -L/2, 0), (W_/2, -L/2, 0), (W_/2, L/2, 0), (-W_/2, L/2, 0)]; p.mould('abronze', path, [(-.014, 0), (-.014, -.003), (-.010, -.006), (-.002, -.006), (0, -.004), (0, .030)], closed=True); p.b2('velvet', (-W_/2, -L/2, .028), (W_/2, L/2, .032), bevel=0)
    for i in range(7): x = -W_/2+W_*(i+.5)/7; p.box('abronze', (.0038, L-.004, .020), (x, 0, .006), bevel=.0008, rot=(0, .30, 0), grain='y')
    [p.box('abronze', (W_, .004, .014), (0, y*L/4, .014), bevel=0) for y in (-1, 0, 1)]; return p
def sconce(name='sconce'):
    """deco wall light: two stacked cages of ribbed glass on a bronze back plate. Sits on a wall facing -Y"""
    p = TP(name); slab(p, 'abrass', .105, .56, .012, .012, (0, 0, 0), (PI/2, 0, 0), ch=.003); slab(p, 'dbronze', .080, .50, .008, .006, (0, -.012, 0), (PI/2, 0, 0), ch=.002)
    for s in (-1, 1):
        c = s*.132; rs = 9
        for i in range(rs): a = PI*(i+.5)/rs; p.cyl('ribglass', .0098, .200, (.052*math.cos(a)*1.0, -.030-.060*math.sin(a), c-.100), n=8, bevel=0)
        p.cyl('flameglass', .016, .17, (0, -.045, c-.085), n=12)
        for z in (-.108, 0, .108):
            t = .008 if z else .005; bm_ = [(x*.066, 0) for x in (-1, 1)]; pts = [(.068*math.cos(a), -.020-.076*math.sin(a), c+z) for a in [PI*i/14 for i in range(15)]]; p.tube('abrass', pts, .0052 if z else .0036, 7)
            if z: bm = bmesh.new(); vs = [bm.verts.new((.066*math.cos(a), -.020-.074*math.sin(a), c+z+dz)) for dz in (-.003, .003) for a in [PI*i/14 for i in range(15)]]; bm.faces.new(vs[:15]); bm.faces.new(vs[15:]); [bm.faces.new([vs[i], vs[(i+1) % 15], vs[15+(i+1) % 15], vs[15+i]]) for i in range(15)]; p.add(bm, 'abrass')
    p.lathe('abrass', [(0, .018), (.010, .014), (.013, 0), (.010, -.014), (0, -.018)], (0, -.058, 0), n=14); [p.cyl('abrass', .006, .002, (0, -.018, z), (PI/2, 0, 0), 10) for z in (-.235, .235)]; return p
def step_light(name='steplight'):
    """louvred brass step light, faces -Y, throws light down"""
    p = TP(name); slab(p, 'abrass', .150, .072, .006, .004, (0, 0, 0), (PI/2, 0, 0), ch=.0012); p.b2('velvet', (-.062, -.0045, -.024), (.062, -.0035, .024), bevel=0); [p.box('abrass', (.124, .011, .0022), (0, -.0065, .019-i*.0125), bevel=.0005, rot=(-.65, 0, 0), grain='x') for i in range(4)]; p.box('ledfloor', (.118, .0012, .010), (0, -.0048, .0205), bevel=0); [screw(p, (x*.068, -.0040, 0), (PI/2, 0, 0), .0026) for x in (-1, 1)]; return p
def projector(name='projector'):
    p = TP(name); p.box('anod', (.62, .70, .22), (0, 0, .15), bevel=.030, seg=4); p.box('gearblk', (.56, .012, .15), (0, -.352, .15), bevel=.006); p.lathe('gearblk', [(.088, 0), (.092, .01), (.092, .08), (.084, .09)], (0, -.35, .15), (PI/2, 0, 0), 40, cap=False); [p.torus('rubber', .0925, .0022, (0, -.375-i*.008, .15), (PI/2, 0, 0), 40, 5) for i in range(6)]; p.lathe('abrass', [(.084, .090), (.078, .092), (.076, .086)], (0, -.35, .15), (PI/2, 0, 0), 40, cap=False); p.lathe('lacquer', [(.076, .060)]+[(.076*math.cos(a), .060+.026*math.sin(a)) for a in [PI/2*i/7 for i in range(8)]], (0, -.35, .15), (PI/2, 0, 0), 36, cap=False)
    for s in (-1, 1): [p.box('rubber', (.14, .004, .005), (s*.20, -.3585, .10+i*.014), bevel=0) for i in range(8)]
    [p.cyl('gearblk', .022, .04, (x*.24, y*.27, 0), n=16) for x in (-1, 1) for y in (-1, 1)]; p.box('ledshelf', (.05, .002, .003), (.2, -.3595, .224), bevel=0); return p
# ---- bar ----
def bottle(p, x, y, z, kind, s=1):
    a = {0: [(.036, 0), (.038, .004), (.038, .17), (.030, .205), (.014, .225), (.0135, .275), (.016, .277), (.016, .290), (.013, .292)], 1: [(.044, 0), (.046, .004), (.046, .11), (.040, .14), (.016, .165), (.015, .20), (.018, .202), (.018, .212), (.014, .214)], 2: [(.033, 0), (.035, .004), (.036, .20), (.016, .245), (.0145, .30), (.0155, .302), (.0155, .315), (.013, .317)]}[kind % 3]
    gl = ['whisky', 'greengloss', 'lacquer', 'whisky', 'crystal', 'whisky'][kind % 6]; p.lathe(gl, [(r*s, h*s) for r, h in a], (x, y, z), n=20, cap=False); t = a[-1]; p.cyl('abrass' if kind % 2 else 'gearblk', t[0]*1.05*s, .034*s, (x, y, z+t[1]*s-.012), n=14); lh = .062 if kind % 3 != 1 else .045; r0 = a[2][0]*s+.0004; bm = bmesh.new(); vs = [[bm.verts.new((r0*math.sin(q), -r0*math.cos(q), h)) for h in (.045*s, .045*s+lh)] for q in [-1.05+.21*i for i in range(11)]]; [bm.faces.new([A[0], B[0], B[1], A[1]]) for A, B in zip(vs, vs[1:])]; p.add(bm, 'cream', (x, y, z), fix=False); p.box('abrass', (r0*.9, .0005, .004), (x, y-r0-.0004, z+.045*s+lh*.66), bevel=0)
def tumbler(p, x, y, z, fill=.0):
    p.lathe('crystal', [(.0, .006), (.030, .006), (.036, .010), (.038, .088), (.0395, .088), (.0400, .004), (.036, 0), (0, 0)], (x, y, z), n=20, cap=False); [p.box('crystal', (.0015, .0015, .045), (x+.0405*math.cos(a), y+.0405*math.sin(a), z+.030), bevel=0, rot=(0, 0, a)) for a in [2*PI*i/12 for i in range(12)]]
    if fill: p.cyl('whisky', .0345, fill, (x, y, z+.009), n=20, bevel=.001); p.box('crystal', (.026, .026, .026), (x+.006, y-.004, z+.010+fill-.006), bevel=.003, rot=(.3, .2, .5))
def decanter(p, x, y, z): p.lathe('crystal', [(.052, 0), (.056, .006), (.060, .05), (.055, .095), (.022, .130), (.018, .165), (.024, .190)], (x, y, z), n=28, cap=False); p.lathe('whisky', [(0, .006), (.050, .006), (.0565, .05), (.0545, .078), (0, .078)], (x, y, z), n=28, cap=False); p.lathe('crystal', [(.014, .170), (.016, .195), (.026, .205), (.028, .228), (.016, .250), (0, .254)], (x, y, z), n=14, cap=False); [p.tube('crystal', [(x+.061*math.cos(a), y+.061*math.sin(a), z+.012), (x+.061*math.cos(a+.5), y+.061*math.sin(a+.5), z+.082)], .0016, 4) for a in [2*PI*i/12 for i in range(12)]]
def bar_set(name='barset'):
    p = TP(name); p.lathe('abrass', [(0, .004), (.160, .004), (.166, .012), (.170, .018), (.174, .016), (.168, .001), (.160, 0), (0, 0)], n=44, cap=False); decanter(p, -.04, .04, .0045); tumbler(p, .085, .03, .0045, .024); tumbler(p, .04, -.085, .0045, .020); tumbler(p, -.075, -.075, .0045)
    p.lathe('abrass', [(.062, 0), (.066, .004), (.076, .14), (.080, .145), (.078, .149), (.073, .145), (.062, .010), (0, .010)], (.33, .02, 0), n=32, cap=False); [p.box('crystal', (.030, .030, .030), (.33+.035*math.cos(i*2.4)*(i % 3)/2, .02+.035*math.sin(i*2.4)*(i % 3)/2, .115+.012*(i % 4)), bevel=.004, rot=(i*.7, i*1.1, i)) for i in range(9)]; p.tube('abrass', [(.33, -.05, .155), (.36, .03, .21), (.40, .09, .255)], .0035, 7); return p
def popcorn(name='popcorn'):
    """striped carton heaped with popcorn"""
    p = TP(name); R_ = random.Random(5); n = 16
    for i in range(n):
        bm = bmesh.new(); a0, a1 = 2*PI*i/n, 2*PI*(i+1)/n; f = lambda a, r, z: bm.verts.new((r*math.cos(a), r*math.sin(a), z)); bm.faces.new([f(a0, .055, 0), f(a1, .055, 0), f(a1, .078, .165), f((a0+a1)/2, .0785, .172), f(a0, .078, .165)]); p.add(bm, 'redstripe' if i % 2 else 'cream', fix=False)
    p.cyl('cream', .054, .002, (0, 0, .001), n=16)
    for i in range(70):
        r = .066*math.sqrt(R_.random()); a = R_.random()*6.28; z = .158+.030*(1-(r/.07)**2)+R_.random()*.006; c = (r*math.cos(a), r*math.sin(a), z)
        for _ in range(3): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=R_.uniform(.0055, .0085)); o = V((R_.gauss(0, .0045), R_.gauss(0, .0045), R_.gauss(0, .003))); p.add(bm, 'popcorn', V(c)+o, (R_.random()*3, R_.random()*3, 0))
    return p
def remote(name='remote'):
    p = TP(name); p.box('abronze', (.225, .160, .010), (0, 0, .005), bevel=.004, seg=3); p.box('lacquer', (.217, .152, .0016), (0, 0, .0104), bevel=.0006); p.quad('gearz1', [(-.1005, -.0745, .0114), (.1005, -.0745, .0114), (.1005, .0745, .0114), (-.1005, .0745, .0114)], [(0, 0), (.3335, 0), (.3335, .5), (0, .5)]); return p
def pillow(name='pillow'): p = TP(name); p.hides('pillow', 'pillowcloth'); return p
def throw(name='throw', step=2, t=.0035):
    """woven throw over the outer arm, from the cloth simulation, with a knotted fringe. Mirrored for the left-hand seat"""
    p = TP(name); z = np.load(f'{DATA}/throw.npz'); nx, ny = int(z['nx']), int(z['ny']); g = z['co'].reshape(nx+1, ny+1, 3)*np.array((-1, 1, 1))
    for _ in range(3): q = np.pad(g, ((1, 1), (1, 1), (0, 0)), 'edge'); g = g*.4+.15*(q[:-2, 1:-1]+q[2:, 1:-1]+q[1:-1, :-2]+q[1:-1, 2:])
    du = np.gradient(g, axis=0); dv = np.gradient(g, axis=1); n = -np.cross(du, dv); n /= np.linalg.norm(n, axis=2, keepdims=True); n *= np.sign(n[nx//2, ny//2, 2]); I, J = range(0, nx+1, step), range(0, ny+1, step); bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); A = [{(i, j): bm.verts.new(g[i, j]+n[i, j]*(q+.007)) for i in I for j in J} for q in (t*.5, -t*.5)]; k = .26
    def F(q, u):
        f = bm.faces.new(q)
        for lp, (a, b) in zip(f.loops, u): lp[l].uv = (a*.62/nx/k, b*1.15/ny/k)
    for i in I[:-1]:
        for j in J[:-1]: u = [(i, j), (i+step, j), (i+step, j+step), (i, j+step)]; F([A[0][q] for q in u], u); F([A[1][q] for q in u[::-1]], u[::-1])
    for j in J[:-1]: [F([A[0][i, j], A[0][i, j+step], A[1][i, j+step], A[1][i, j]], [(i, j), (i, j+step), (i+1, j+step), (i+1, j)]) for i in (0, nx)]
    for i in I[:-1]: [F([A[0][i, j], A[0][i+step, j], A[1][i+step, j], A[1][i, j]], [(i, j), (i+step, j), (i+step, j+1), (i, j+1)]) for j in (0, ny)]
    bm.normal_update(); f0 = A[0][I[len(I)//2], J[len(J)//2]].link_faces[0]
    if f0.normal.dot(V(n[nx//2, ny//2])) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    p.add(bm, 'throw', fix=False); R_ = random.Random(3)
    for j, s in ((0, -1), (ny, 1)):
        for i in range(0, nx+1, 2): a = V(g[i, j]); d = V(dv[i, j]*s).normalized(); d = (d+V((0, 0, -.8))).normalized(); q = a+d*.012; e = q+(d+V((R_.gauss(0, .07), R_.gauss(0, .07), -1.2))).normalized()*.055; p.tube('cream', [a, q, e], [.0022, .0034, .0012], 5)
    return p
# ---- rack gear. Faces -Y, origin at the bottom centre of a 19 inch bay; U = 44.45 mm ----
U = .04445; RW = .4826
def cellq(p, i, x0, x1, z0, z1, y): u, v = i % 4/4, 1-(i//4+1)/8; p.quad('gear', [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [(u+.003, v+.003), (u+.247, v+.003), (u+.247, v+.122), (u+.003, v+.122)])
def unit(p, u, n, m='gearblk', depth=.40, ear=True, face=.006):
    """rack unit body with ears and screws; returns z of its bottom"""
    z = u*U; p.b2('gearblk', (-.215, .012, z+.002), (.215, depth, z+n*U-.002), bevel=0); p.b2(m, (-RW/2, 0, z+.0012), (RW/2, face+.006, z+n*U-.0012), bevel=.0014)
    for x in (-1, 1): [p.lathe('alu', [(.0052, 0), (.0052, .0014), (.0040, .0026), (.0018, .0026), (.0016, .0010), (0, .0010)], (x*(RW/2-.008), 0, z+q), (PI/2, 0, 0), 10, cap=False) for q in ((n*U/2,) if n == 1 else (U/2, n*U-U/2))]
    return z
def vents(p, x0, x1, z0, z1, nx, nz, m='velvet'): w = (x1-x0)/nx; h = (z1-z0)/nz; [p.b2(m, (x0+i*w+w*.14, -.0006, z0+j*h+h*.2), (x0+(i+1)*w-w*.14, .0004, z0+(j+1)*h-h*.2), bevel=0) for i in range(nx) for j in range(nz)]
def rack(name, items, units=36):
    """welded steel frame with LED strips inside the posts, then the gear from the bottom up"""
    p = TP(name); H_ = units*U; B = .10
    for x in (-1, 1):
        for y in (.0, .58): p.b2('gearblk', (x*.305-.022, y-.02, 0), (x*.305+.022, y+.02, H_+B+.06), bevel=.003)
        p.b2('gearblk', (x*.2505-.012, -.004, B), (x*.2505+.012, .002, H_+B), bevel=0); [p.b2('velvet', (x*.2505-.0035, -.0046, B+u*U+q-.0035), (x*.2505+.0035, -.0039, B+u*U+q+.0035), bevel=0) for u in range(0, units, 1) for q in (U/2,)]; p.b2('ledrack', (x*.276-.003, -.0035, B+.02), (x*.276+.003, -.0015, H_+B-.02), bevel=0)
        p.b2('gearblk', (x*.318-.004, 0, B), (x*.318+.004, .58, H_+B), bevel=0)
    p.b2('gearblk', (-.327, -.02, 0), (.327, .60, .03), bevel=.003); p.b2('gearblk', (-.327, -.02, .07), (.327, .60, B), bevel=.003); p.b2('gearblk', (-.327, -.02, H_+B), (.327, .60, H_+B+.06), bevel=.004); [p.cyl('rubber', .03, .03, (x*.27, y, 0), n=14) for x in (-1, 1) for y in (.05, .53)]
    q = TP(name+'_u'); u = 0; R_ = random.Random(len(name)*7+units)
    for it in items:
        k, n = it[0], it[1]; z = u*U
        if k == 'blank': unit(q, u, n, 'gearblk', .02)
        elif k == 'vent': unit(q, u, n, 'gearblk', .02); vents(q, -.20, .20, z+.008, z+n*U-.008, 20, max(1, n*2))
        elif k == 'fan':
            unit(q, u, n, 'anod', .10); [(q.torus('abronze', .030*n/2*1.05, .0022, (x, -.002, z+n*U/2), (PI/2, 0, 0), 26, 5), q.cyl('velvet', .030*n/2, .0004, (x, 0, z+n*U/2), (PI/2, 0, 0), 24, 0), q.cyl('gearblk', .010*n/2, .003, (x, 0, z+n*U/2), (PI/2, 0, 0), 14), [q.box('gearblk', (.030*n/2*.8, .0012, .011*n/2), (x+.018*n/2*math.cos(a), -.0016, z+n*U/2+.018*n/2*math.sin(a)), bevel=0, rot=(.0, -a, 0)) for a in [i*2*PI/5 for i in range(5)]]) for x in (-.165, -.055, .055)]; cellq(q, 4, .11, .205, z+n*U/2-.012, z+n*U/2+.012, -.001)
        elif k == 'proc':
            unit(q, u, n, 'anod', .42); q.b2('lacquer', (-.10, -.0015, z+.022), (.115, .001, z+n*U-.022), bevel=.0005); cellq(q, {'rack1': 19, 'rack3': 18}.get(name, 0), -.092, .107, z+n*U/2-.025, z+n*U/2+.025, -.0022); knurl(q, 'alu', .027, .020, (.170, 0, z+n*U/2), cap_m=None); [q.cyl('alu', .0055, .004, (-.19+i*.02, 0, z+n*U/2), (PI/2, 0, 0), 12) for i in range(4)]; q.b2('abrass', (-.205, -.0008, z+.010), (.205, .0006, z+.0116), bevel=0)
        elif k == 'amp':
            unit(q, u, n, 'geargry' if it[2:] else 'anod', .46); [q.b2('gearblk', (-.20+i*.0155, -.010, z+.012), (-.20+i*.0155+.006, .001, z+n*U-.012), bevel=.001) for i in range(9)]; [q.b2('gearblk', (.06+i*.0155, -.010, z+.012), (.06+i*.0155+.006, .001, z+n*U-.012), bevel=.001) for i in range(9)]; cellq(q, 3, -.052, .045, z+n*U/2-.014, z+n*U/2+.012, -.0012); q.cyl('ledb', .003, .0012, (0, 0, z+.016), (PI/2, 0, 0), 10, 0); [q.tube('alu', [(x, 0, z+.014), (x, -.034, z+.020), (x, -.034, z+n*U-.020), (x, 0, z+n*U-.014)], .0048, 7) for x in (-.222, .222)] if n > 2 else None
        elif k == 'power': unit(q, u, n, 'gearblk', .30); cellq(q, 2, -.10, .10, z+.008, z+n*U-.008, -.001); [(q.b2('gearz' if 0 else 'velvet', (-.20+i*.018, -.0008, z+n*U/2-.006), (-.188+i*.018, .0004, z+n*U/2+.006), bevel=0), q.cyl('ledg', .0016, .0008, (-.194+i*.018, 0, z+n*U/2+.011), (PI/2, 0, 0), 8, 0)) for i in range(5)]; q.cyl('redprint', .010, .004, (.18, 0, z+n*U/2), (PI/2, 0, 0), 18)
        elif k == 'server':
            unit(q, u, n, 'gearblk', .48); c = 4; r = max(1, n); [(q.b2('anod', (-.205+i*.1035, -.006, z+.004+j*U), (-.205+i*.1035+.0995, .001, z+j*U+U-.004), bevel=.001), vents(q, -.20+i*.1035, -.135+i*.1035, z+.010+j*U, z+j*U+U-.010, 8, 2), q.b2('geargry', (-.205+i*.1035+.080, -.009, z+.010+j*U), (-.205+i*.1035+.092, -.005, z+j*U+U-.010), bevel=.001), q.cyl('ledb' if R_.random() < .7 else 'ledg', .0015, .0008, (-.205+i*.1035+.074, -.006, z+U*j+.012), (PI/2, 0, 0), 8, 0)) for i in range(c) for j in range(r)]
        elif k == 'player': unit(q, u, n, 'anod', .36); q.b2('lacquer', (-.205, -.001, z+.008), (.02, .001, z+n*U-.008), bevel=.0004); cellq(q, 22 if name == 'rack3' else 6, -.198, -.03, z+.010, z+n*U-.010, -.0016); q.b2('velvet', (.05, -.0008, z+n*U/2-.002), (.19, .0004, z+n*U/2+.002), bevel=0)
        elif k == 'matrix': unit(q, u, n, 'geargry', .30); cellq(q, 7, .05, .20, z+.008, z+n*U-.008, -.001); [(q.cyl('alu', .0045, .003, (-.20+i*.026, 0, z+n*U*.35), (PI/2, 0, 0), 10), q.cyl('ledg' if i % 3 else 'leda', .0016, .0008, (-.20+i*.026, 0, z+n*U*.72), (PI/2, 0, 0), 8, 0)) for i in range(8)]
        elif k in ('patch', 'switch'):
            unit(q, u, n, 'gearblk', .06 if k == 'patch' else .28); [(q.b2('geargry' if k == 'switch' else 'velvet', (-.208+i*.0172, -.0010, z+.012), (-.208+i*.0172+.0125, .0005, z+.026), bevel=0), (q.cyl('ledg' if R_.random() < .75 else 'leda', .0011, .0007, (-.205+i*.0172, 0, z+.031), (PI/2, 0, 0), 6, 0) if k == 'switch' else None)) for i in range(24)]
            if k == 'switch':      # patch leads up to the panel one unit above
                for i in range(24):
                    if i % 5 == 4: continue
                    x = -.2018+i*.0172; c = ('catblue', 'catblue', 'catwht', 'catyel', 'catgrn')[i % 5]; s_ = .030+.008*(i % 3); q.tube(c, spl([V((x, .001, z+.019)), V((x, -.016, z+.019)), V((x+.002, -s_, z+.033)), V((x-.001, -s_, z+.052)), V((x, -.016, z+U+.019)), V((x, .001, z+U+.019))], 3), .0024, 5); [q.b2('catwht' if c != 'catwht' else 'catblk', (x-.0045, -.014, zz-.004), (x+.0045, .001, zz+.004), bevel=.0008) for zz in (z+.019, z+U+.019)]
        elif k == 'dimmer': unit(q, u, n, 'geargry', .12); [(q.b2('anod', (-.19+i*.0485, -.008, z+.012), (-.19+i*.0485+.043, .001, z+n*U-.012), bevel=.0015), [q.cyl('leda' if j < 3 else 'ledg', .0016, .0008, (-.1685+i*.0485, -.008, z+n*U*(.25+.14*j)), (PI/2, 0, 0), 8, 0) for j in range(4)], q.b2('cream', (-.184+i*.0485, -.0086, z+n*U-.030), (-.153+i*.0485, -.0078, z+n*U-.020), bevel=0)) for i in range(8)]
        elif k == 'ups': unit(q, u, n, 'gearblk', .50); vents(q, -.20, .03, z+.012, z+n*U-.012, 12, n*2); cellq(q, 2, .06, .20, z+n*U/2-.018, z+n*U/2+.018, -.001)
        elif k == 'shelf': unit(q, u, n, 'gearblk', .30)
        elif k == 'drawer': unit(q, u, n, 'anod', .40); q.b2('alu', (-.06, -.012, z+n*U/2-.004), (.06, -.002, z+n*U/2+.004), bevel=.002); text(q, 'catwht', 'TOOLS', .010, (-.16, -.0008, z+n*U/2), (PI/2, 0, 0), .0003)
        u += n
    while u < units: unit(q, u, 1, 'gearblk', .02); u += 1
    # merge with the base offset
    T = M.Translation((0, 0, B)); q.bm.transform(T); me = bpy.data.meshes.new('t'); q.bm.to_mesh(me); base = {i: p._slot(s) for i, s in enumerate(q.slots)}; n0 = len(p.bm.faces); p.bm.from_mesh(me); p.bm.faces.ensure_lookup_table()
    for f in p.bm.faces[n0:]: f.material_index = base[f.material_index]
    del Prop.all[name+'_u']; return p
