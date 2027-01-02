"""Full-detail props. Same names, sizes, origins and facing as props_shop / props_lobby, so either set can be placed.
Fine parts (screws, print, stitching, grooves) are only built when kit.HI is True."""
import kit as K
from kit import *
import random
import props_shop as S0, props_lobby as L0
R90 = (PI/2, 0, 0)      # lathe axis pointing to -Y
def H(): return K.HI or K.GEO
def screw(p, at, rot=(0, 0, 0), r=.0026, m='silver', kind='hex'):
    """countersunk cap screw; rot turns +Z to the outward direction"""
    if not H(): return
    a = V(at); T = Euler(rot).to_matrix(); p.lathe('seam', [(r*1.28, .00005), (r*1.02, .00006)], a, rot, 14, cap=False); p.lathe(m, [(r, 0), (r, .0006), (r*.86, .0010), (r*.52, .0010)], a, rot, 14, cap=False); p.lathe('seam', [(r*.52, .0010), (r*.48, -.0006), (0, -.0006)], a, rot, 6, cap=False)
def label(p, s, at, size, rot=R90, m='whiteprint', align='CENTER'):
    """silk-screened lettering lying on a surface"""
    if not H(): return
    text(p, m, s, size, at, rot, .00016, space=1.08)
def knurl(p, m, r, h, at, rot=R90, n=72, depth=.00045, cap_m=None, pointer='blackprint', ang=0.):
    """machined knob: knurled skirt, chamfer, dished spun cap and an engraved pointer"""
    if not H(): p.cyl(m, r, h, at, rot, 28, .002); return
    bm = bmesh.new(); k = n*2; rings = []
    for z, rr, kn in ((0, r*.985, 0), (.0008, r, 1), (h*.72, r, 1), (h*.74, r*.985, 0), (h*.76, r*.955, 0), (h*.80, r*.955, 0), (h*.95, r*.95, 0), (h, r*.91, 0), (h-.0004, r*.80, 0), (h-.0010, 0, 0)):
        rings.append([bm.verts.new((0, 0, z))] if rr == 0 else [bm.verts.new(((rr-(depth if kn and i % 2 else 0))*math.cos(2*PI*i/k), (rr-(depth if kn and i % 2 else 0))*math.sin(2*PI*i/k), z)) for i in range(k)])
    for a, b in zip(rings, rings[1:]):
        for i in range(k): j = (i+1) % k; bm.faces.new([a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]])
    p.add(bm, m, at, rot); T = Euler(rot).to_matrix(); c = V(at)+T @ V((0, 0, h-.0001)); d = T @ V((math.sin(ang), math.cos(ang), 0)); q = V(at)+T @ V((0, 0, h*.5)); p.tube(pointer, [c+d*r*.50, c+d*r*.90, c+d*r*.945-T @ V((0, 0, h*.22))], .0006, 6); p.lathe('seam', [(r*1.045, .0001), (r*.98, .0002)], at, rot, 30, cap=False)
def stitches(p, pts, m='stitch', L=.0042, gap=.0022, r=.00045, up=None, lift=.0003):
    if not H(): return
    pts = [V(q) for q in pts]; d = 0
    for a, b in zip(pts, pts[1:]):
        v = b-a; n = v.length
        if n < 1e-9: continue
        t = v/n
        while d < n: e = a+t*min(n, d+L); s = a+t*d; mid = (s+e)/2+(V(up) if up else V((0, 0, 1)))*lift; p.tube(m, [s, mid, e], [r*.5, r, r*.5], 5); d += L+gap
        d -= n
def uvdisc(p, m, r, at, rot=(0, 0, 0), n=64, r0=0):
    bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); n = seg(n); o = [bm.verts.new((r*math.cos(2*PI*i/n), r*math.sin(2*PI*i/n), 0)) for i in range(n)]; c = [bm.verts.new((r0*math.cos(2*PI*i/n), r0*math.sin(2*PI*i/n), 0)) for i in range(n)] if r0 else [bm.verts.new((0, 0, 0))]
    for i in range(n):
        j = (i+1) % n; f = bm.faces.new([c[i], o[i], o[j], c[j]] if r0 else [c[0], o[i], o[j]])
        for q in f.loops: q[l].uv = (q.vert.co.x/r/2+.5, q.vert.co.y/r/2+.5)
    p.add(bm, m, at, rot, fix=False)
def panel(p, m, w, h, at, tilt=0):      # picture facing -Y
    c, s = math.cos(tilt), math.sin(tilt); q = [(x*w/2, 0, z*h/2) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; p.quad(m, [V(at)+V((x, z*-s if 0 else z*s, z*c)) for x, y, z in q])
def puffbox(p, m, size, at, rot=(0, 0, 0), puff=.03, edge=.045, wr=.0035, seed=1, tuft=(), piping=None, st=True, n=11, crease=(), flat=False):
    """upholstered cushion: crowned faces, wandering edges, pulled wrinkles toward corners and tufts, piping and stitching"""
    if not H(): p.cushion(m, size, at, rot, puff, edge, n if n < 11 else 10, piping); return
    from mathutils import noise as nz
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=46, use_grid_fill=True); h = V(size)/2; e = min(edge, min(h)*.98); o = V((seed*3.1, seed*1.7, seed*.9)); mn = min(range(3), key=lambda q: size[q])
    for v in bm.verts:
        u = v.co*2; w = V([math.copysign(abs(q)**.85, q) for q in u]); P = V((w.x*h.x, w.y*h.y, w.z*h.z)); c = V([max(-(h[i]-e), min(h[i]-e, P[i])) for i in range(3)]); d = P-c
        if d.length > 1e-9: P = c+d.normalized()*min(e, max(abs(d.x), abs(d.y), abs(d.z)))
        a = max(range(3), key=lambda q: abs(u[q])); b = [q for q in range(3) if q != a]; s = math.copysign(1, u[a]); cr = (1-u[b[0]]**2)*(1-u[b[1]]**2); P[a] += s*puff*(1 if a == mn else .22)*cr*(1+.18*nz.noise(P*6+o))*(0 if flat and a == mn and s < 0 else 1)
        rim = max(abs(u[b[0]]), abs(u[b[1]])); corner = abs(u[b[0]]*u[b[1]]); L_ = nz.noise(V((P.x*9, P.y*9, P.z*9))+o)
        ang = math.atan2(u[b[1]]*size[b[1]], u[b[0]]*size[b[0]]); rad = nz.noise(V((ang*5.5, rim*1.3, seed*2.3)))+.5*nz.noise(V((ang*13, rim*2, seed*4.1)))      # folds running in from the edge
        if (a == mn or size[a] > size[mn]*1.2) and not (flat and a == mn and s < 0): P[a] += s*wr*(rad*sm01(rim, .35, .95)*1.3+L_*.7+.35*nz.noise(P*34+o)*(.3+corner))
        for tx, ty in tuft:
            if a == mn and s > 0: dd = math.hypot((u[b[0]]-tx)*h[b[0]], (u[b[1]]-ty)*h[b[1]]); P[a] -= .030*math.exp(-(dd/.038)**2)+.008*math.exp(-(dd/.10)**2)
        v.co = P
    bm.verts.index_update(); SURF = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); p.add(bm, m, at, rot)
    if piping or st:
        T = Euler(rot).to_matrix(); r_ = .0042; o3 = [q for q in range(3) if q != mn]; z = h[mn]-e*.30; ring = []
        for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for j in range(9): an = math.radians(a0+j*11.25); q = V((0, 0, 0)); q[o3[0]] = cx*(h[o3[0]]-e)+math.cos(an)*e*.985; q[o3[1]] = cy*(h[o3[1]]-e)+math.sin(an)*e*.985; q[mn] = z; ring.append(q)
        fine = [];
        for a, b in zip(ring, ring[1:]+ring[:1]): k = max(1, int((b-a).length/.02)); fine += [a.lerp(b, i/k) for i in range(k)]
        tree = __import__('mathutils.bvhtree', fromlist=['x']).BVHTree.FromPolygons(SURF[0], SURF[1]); nf_ = []
        for q in fine:      # seat the welt on the real surface
            c_ = V((0, 0, 0)); c_[mn] = q[mn]; dd = (q-c_).normalized(); hit = tree.ray_cast(q+dd*.1, -dd)[0]; nf_.append(hit-dd*.0006 if hit else q)
        fine = [(nf_[i-1]+nf_[i]*2+nf_[(i+1) % len(nf_)])/4 for i in range(len(nf_))]
        if piping: p.tube(piping, fine, r_, 9, at, rot, closed=True)
        if st: sc = []; [sc.append(V(at)+T @ (q*1.0-V([(0 if i == mn else q[i]*.055) for i in range(3)])+V([(e*.20 if i == mn else 0) for i in range(3)]))) for q in fine]; stitches(p, sc+sc[:1], 'seam' if m.startswith('fabric') else 'stitch', up=T @ V([1 if i == mn else 0 for i in range(3)]), lift=.0006)
    tree = __import__('mathutils.bvhtree', fromlist=['x']).BVHTree.FromPolygons(SURF[0], SURF[1]) if tuft else None
    for tx, ty in tuft: q = V((0, 0, 0)); q[o3[0]] = math.copysign(abs(tx)**.85, tx)*h[o3[0]]; q[o3[1]] = math.copysign(abs(ty)**.85, ty)*h[o3[1]]; q[mn] = h[mn]+.2; e_ = V((0, 0, 0)); e_[mn] = -1; hit = tree.ray_cast(q, e_)[0]; q = hit if hit else q; p.lathe(m, [(.0105, -.002), (.0115, .001), (.008, .0045), (0, .0055)], V(at)+T @ q, rot, 20, cap=False)
def spl(c, k=8): c = [c[0]]+c+[c[-1]]; return [.5*((2*c[i])+(c[i+1]-c[i-1])*t+(2*c[i-1]-5*c[i]+4*c[i+1]-c[i+2])*t*t+(3*c[i]-c[i-1]-3*c[i+1]+c[i+2])*t**3) for i in range(1, len(c)-2) for t in [j/k for j in range(k)]]+[c[-2]]
def pillow(p, m, w, hh, T_, at, rot=(0, 0, 0), seed=1, piping=None):
    """scatter cushion: two sewn panels, pinched corners, thin welted edge, soft pulls from the seam"""
    from mathutils import noise as nz; n = 56; bm = bmesh.new(); G = {}; o = V((seed*2.3, seed*1.1, 0)); rim = {}
    def co(u, v, s): pin = 1-.055*(1-u*u)*0-.06*(1-(abs(u))**2.2)*abs(v)**3; piv = 1-.06*(1-(abs(v))**2.2)*abs(u)**3; x, y = u*w/2*piv, v*hh/2*pin; e = ((1-abs(u)**3.2)*(1-abs(v)**3.2))**.46; fold = nz.noise(V((math.atan2(v, u)*4.2, max(abs(u), abs(v))*1.2, seed*1.7+s)))*sm01(max(abs(u), abs(v)), .45, .9)*(1-max(abs(u), abs(v))**8); return V((x, y, s*(T_/2*e*(1+.10*nz.noise(V((u*2, v*2, s))+o))+.007*fold)))
    for s in (1, -1):
        g = [[bm.verts.new(co(math.sin((i/n-.5)*PI), math.sin((j/n-.5)*PI), s)) for i in range(n+1)] for j in range(n+1)]
        for j in range(n):
            for i in range(n): bm.faces.new([g[j][i], g[j][i+1], g[j+1][i+1], g[j+1][i]] if s > 0 else [g[j][i], g[j+1][i], g[j+1][i+1], g[j][i+1]])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); p.add(bm, m, at, rot, fix=False); q = [-1+2*i/40 for i in range(40)]; sn = lambda t: math.sin(t*PI/2); ring = [co(sn(t), -1, 1) for t in q]+[co(1, sn(t), 1) for t in q]+[co(-sn(t), 1, 1) for t in q]+[co(-1, -sn(t), 1) for t in q]; p.tube(piping or m, ring, .0036, 8, at, rot, closed=True)
def sm01(x, a, b): t = max(0, min(1, (x-a)/(b-a))); return t*t*(3-2*t)
def rpath(w, h, r, n=6): return [((w/2-r)*cx+r*math.cos(math.radians(a0+j*90/n)), (h/2-r)*cy+r*math.sin(math.radians(a0+j*90/n))) for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for j in range(n+1)]
def slab(p, m, w, h, r, t, at, rot=(0, 0, 0), ch=.0012, n=8, hole=None):
    """rounded-corner plate, thickness t going up local Z, with soft edges"""
    bm = bmesh.new(); n = seg(n) if n >= 10 else n*(2 if H() else 1); rows = []
    for z, i in ((0, ch), (ch*.3, ch*.3), (ch, 0), (t-ch, 0), (t-ch*.3, ch*.3), (t, ch)): rows.append([bm.verts.new((x, y, z)) for x, y in rpath(w-2*i, h-2*i, max(r-i, .0003), n)])
    for a, b in zip(rows, rows[1:]):
        for i in range(len(a)): j = (i+1) % len(a); bm.faces.new([a[i], a[j], b[j], b[i]])
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); p.add(bm, m, at, rot, grain='x')
def foot(p, x, y, r=.022, h=.018):
    p.lathe('rubber', [(r*.80, 0), (r*.86, .002), (r*.86, .005)], (x, y, 0), n=28, cap=True); p.lathe('silver', [(r*.90, .005), (r, .0065), (r, h*.62), (r*.94, h*.66)], (x, y, 0), n=36, cap=False); p.lathe('blackmatte', [(r*.94, h*.66), (r*.94, h)], (x, y, 0), n=28, cap=False)

# ---------------------------------------------------------------- shop
def sweep(p, m, pts, a, b, side=(1, 0, 0), n=20, e=2.6, scale=None):
    """bar with a rounded section (half width a across `side`, half thickness b) following pts; grain runs along it"""
    bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); pts = [V(q) for q in pts]; N_ = len(pts); S_ = V(side); k = scale or (K.HIM[m].get('m', 1) if m in K.HIM else 1); g = lambda w, i: w[i] if isinstance(w, (list, tuple)) else w; rows = []; d = 0; off = (pts[0].x*3.7+pts[-1].y*1.9) % 1
    sg = lambda q: math.copysign(abs(q)**(2/e), q)
    for i, q in enumerate(pts):
        t = (pts[min(N_-1, i+1)]-pts[max(0, i-1)]).normalized(); u = (S_-t*S_.dot(t)).normalized(); w = t.cross(u); d += (q-pts[i-1]).length if i else 0; rows.append((d, [bm.verts.new(q+u*sg(math.cos(2*PI*j/n))*g(a, i)+w*sg(math.sin(2*PI*j/n))*g(b, i)) for j in range(n)], g(a, i)+g(b, i)))
    for (d0, A, r0), (d1, B, r1) in zip(rows, rows[1:]):
        for j in range(n):
            f = bm.faces.new([A[j], A[(j+1) % n], B[(j+1) % n], B[j]])
            for lp, (jj, dd) in zip(f.loops, ((j, d0), (j+1, d0), (j+1, d1), (j, d1))): lp[l].uv = (off+jj/n*3.2*max(r0, r1)/k, off+dd/k)
    for r in (rows[0][1], rows[-1][1]):
        c = sum((v.co for v in r), V((0, 0, 0)))/n; t2 = (c-sum((v.co for v in (rows[1][1] if r is rows[0][1] else rows[-2][1])), V((0, 0, 0)))/n).normalized(); q = [bm.verts.new(c+(v.co-c)*.90+t2*.0016) for v in r]
        for j in range(n): bm.faces.new([r[j], r[(j+1) % n], q[(j+1) % n], q[j]])
        bm.faces.new(q)
    p.add(bm, m)
def rope(p, m, pts, r, pitch=.012, strands=3):
    pts = [V(q) for q in pts]; d = 0; out = [[] for _ in range(strands)]; up = None
    for i, q in enumerate(pts):
        t = (pts[min(len(pts)-1, i+1)]-pts[max(0, i-1)]).normalized(); up = t.orthogonal().normalized() if up is None else (up-t*up.dot(t)).normalized(); s = t.cross(up); d += (q-pts[i-1]).length if i else 0
        for k in range(strands): a = 2*PI*(d/pitch+k/strands); out[k].append(q+(up*math.cos(a)+s*math.sin(a))*r*.52)
    [p.tube(m, o, r*.55, 7) for o in out]
def turntable(name='turntable', wood='walnut'):
    p = Prop(name); [foot(p, x*.178, y*.135, .026, .024) for x in (-1, 1) for y in (-1, 1)]; zt = .0755
    slab(p, wood, .450, .360, .012, .050, (0, 0, .024), ch=.0018); p.box('seam', (.436, .346, .0016), (0, 0, .0745), bevel=0); top = 'alu' if wood == 'walnut' else 'blackmatte'; slab(p, top, .446, .356, .011, .0052, (0, 0, .0752), ch=.0007); z = .0804; ink = 'blackprint' if top == 'alu' else 'whiteprint'
    for zz in (.0340, .0640): ring_ = [V((a_, b_, zz)) for a_, b_ in rpath(.4504, .3604, .0122, 8)]; p.tube('brass' if zz < .05 else 'seam', ring_, .0007 if zz < .05 else .0005, 6, closed=True)
    for x_ in (-.135, .135): slab(p, 'blackmatte', .046, .026, .003, .0085, (x_, .1850, .060), (-PI/2, 0, 0), ch=.0010); p.cyl('silver', .0042, .050, (x_-.025, .1905, .0745), (0, PI/2, 0), 20, .0006); p.box('blackmatte', (.030, .0045, .020), (x_, .1890, .0850), bevel=.0012)
    for i_ in range(3): p.lathe('gold', [(.0060, 0), (.0060, .004), (.0046, .005), (.0046, .012), (.0030, .0125)], (-.03+i_*.022, .180, .043), (-PI/2, 0, 0), 18, cap=False)
    c = (-.055, .0, z); p.lathe('seam', [(.1565, .00005), (.150, .0001)], c, n=64, cap=False); p.lathe('blackmatte', [(.1555, 0), (.1555, .0012), (.1535, .0015)], c, n=64, cap=False)
    p.lathe('silver', [(.136, .004), (.147, .0042), (.1512, .0060), (.1512, .0078), (.1500, .0082), (.1500, .0160), (.1512, .0164), (.1512, .0200), (.1495, .0215), (.1478, .0215)], c, n=80, cap=False)
    if H():
        for row, n in ((0, 180), (1, 163)): bm = bmesh.new(); [bm.faces.new([bm.verts.new(((.1503)*math.cos(a+da), (.1503)*math.sin(a+da), .0093+row*.0036+dz)) for da, dz in ((-.006, 0), (.006, 0), (.006, .0022), (-.006, .0022))]) for a in [2*PI*i/n for i in range(n)]]; p.add(bm, 'blackprint', c, smooth=False)
    mat_ = [(.1470, .0215), (.1470, .0236)]; r = .1450
    while H() and r > .058: mat_ += [(r, .0236), (r-.0006, .0231), (r-.0022, .0231), (r-.0028, .0236)]; r -= .0062
    p.lathe('rubber', mat_+[(.05, .0236), (.004, .0236)], c, n=64, cap=False)
    if K.HI:         # record: raised bead, lead-in, 5 tracks of real grooves with gaps, run-out
        g = [(.1496, .0240), (.1508, .0246), (.1508, .0254), (.1500, .0258), (.1480, .0256)]; r = .1462; gaps = (.1268, .1125, .0931, .0792)
        while r > .0640:
            if any(abs(r-q) < .0005 for q in gaps): g += [(r, .02553), (r-.0002, .02543), (r-.0005, .02543), (r-.0007, .02553)]; r -= .0008
            else: g += [(r, .02556), (r-.00022, .02536)]; r -= .00044
        bm = bmesh.new(); k = 160; prev = None
        for rr, zz in g+[(.0636-i*.00030, .02546-(i % 2)*.00034) for i in range(42)]:
            ring = [bm.verts.new((rr*math.cos(2*PI*i/k), rr*math.sin(2*PI*i/k), zz)) for i in range(k)]
            if prev: [bm.faces.new([prev[i], prev[(i+1) % k], ring[(i+1) % k], ring[i]]) for i in range(k)]
            prev = ring
        p.add(bm, 'vinyl', c); uvdisc(p, 'label', .0508, (c[0], c[1], c[2]+.0256)); p.lathe('seam', [(.0044, .02566), (.0034, .0257)], c, n=14, cap=False)
    else: p.lathe('vinyl', [(.1496, .024), (.1508, .0250), (.148, .0256), (.112, .0254), (.064, .0256), (.051, .0254)], c, n=56, cap=False); uvdisc(p, 'label', .0508, (c[0], c[1], c[2]+.0256), n=32)
    p.lathe('chrome', [(.0035, .0236), (.0035, .036), (.0026, .0385), (0, .0392)], c, n=16, cap=False)
    # tonearm base, gimbal, arm
    a = (.166, .118, z); p.lathe('silver', [(.0345, 0), (.0345, .0030), (.0325, .0045), (.0300, .0048), (.0300, .0120), (.0285, .0130), (.0215, .0132), (.0215, .0215), (.0200, .0228), (.006, .0228)], a, n=48, cap=False)
    if H(): [p.tube(ink, [(a[0]+.0312*math.cos(t), a[1]+.0312*math.sin(t), a[2]+.00478), (a[0]+.0337*math.cos(t), a[1]+.0337*math.sin(t), a[2]+.0036)], .00022, 4) for t in [PI*1.1+i*.13 for i in range(13)]]; [screw(p, (a[0]+.0258*math.cos(t), a[1]+.0258*math.sin(t), a[2]+.0130), r=.0018) for t in (.6, 2.7, 4.8)]
    zz = z+.0430; tip = V((.0585, -.0830, c[2]+.0395)); s = V((a[0], a[1], zz)); d = (s-tip); d.z = 0; d.normalize(); ry = math.atan2(d.y, d.x); rot = (0, 0, ry); sd = V((-d.y, d.x, 0))
    p.cyl('blackgloss', .0085, .012, (a[0], a[1], z+.0226), n=24); [p.box('silver', (.007, .0042, .030), s+sd*q*.0150+V((0, 0, -.001)), rot=rot, bevel=.0012) for q in (-1, 1)]; p.box('silver', (.007, .034, .0045), s+V((0, 0, -.0165)), rot=rot, bevel=.0012); p.torus('silver', .0118, .0016, s, rot=(PI/2, 0, ry), n=26, k=8); [p.cyl('gold', .0020, .0050, s+sd*q*.0152, rot=(0, PI/2, ry+PI/2*q), n=14, bevel=.0004) for q in (-1, 1)]
    p.box('blackgloss', (.022, .0130, .0130), s, rot=rot, bevel=.0022)
    hs = tip+d*.020; q = [hs.lerp(s-d*.010, t)+sd*(.0095*math.sin(t*2*PI)*(1-.2*t)) for t in [i/30 for i in range(31)]]; p.tube('silver', q, .0038, 12); p.cyl('silver', .0056, .010, q[1]+d*.0-d*.004, rot=(0, PI/2, ry), n=24, bevel=.0006); [p.torus('seam', .0056, .00018, q[1]-d*.004+d*k, rot=(0, PI/2, ry), n=20, k=5) for k in (.003, .006)] if H() else 0
    p.tube('chrome', [s+d*.008, s+d*.052], .0044, 12); w = s+d*.030; p.lathe('silver', [(.0160, 0), (.0172, .0010), (.0172, .0240), (.0160, .0250), (.0050, .0250)], w, (0, PI/2, ry), 48, cap=True); p.lathe('blackmatte', [(.0150, -.0050), (.0160, -.0045), (.0160, -.0005)], w, (0, PI/2, ry), 48)
    if H(): [p.tube('whiteprint', [w+Euler((0, PI/2, ry)).to_matrix() @ V((.01605*math.cos(t), .01605*math.sin(t), -.0042)), w+Euler((0, PI/2, ry)).to_matrix() @ V((.01605*math.cos(t), .01605*math.sin(t), -.0026 if i % 5 else -.0014))], .0002, 4) for i, t in enumerate([2*PI*i/40 for i in range(40)])]; [p.torus('seam', .01722, .00016, w+d*k, rot=(0, PI/2, ry), n=40, k=5) for k in (.006, .012, .018)]
    # headshell, cartridge, finger lift, leads
    e = tip; p.box('silver', (.034, .0165, .0026), e+V((0, 0, .0035)), rot=rot, bevel=.0009); [p.box('seam', (.0120, .0022, .0004), e+sd*k*.0042-d*.002+V((0, 0, .0048)), rot=rot, bevel=0) for k in (-1, 1)] if H() else 0; [screw(p, e+sd*k*.0042-d*.006+V((0, 0, .0048)), r=.0014) for k in (-1, 1)]
    p.box('blackmatte', (.0200, .0150, .0060), e-d*.004+V((0, 0, -.0008)), rot=rot, bevel=.0008); p.box('redprint', (.0165, .0130, .0062), e-d*.006+V((0, 0, -.0066)), rot=rot, bevel=.0012, taper=.82); p.tube('silver', [e-d*.010+V((0, 0, -.0096)), e-d*.0155+V((0, 0, -.0134))], .0004, 6); p.tube('chrome', [e+sd*.008+V((0, 0, .0036)), e+sd*.014+V((0, 0, .0050)), e+sd*.021-d*.004+V((0, 0, .0120))], .0009, 8)
    if H(): [p.tube(m, [e+d*.016+sd*k+V((0, 0, .001)), e+d*.011+sd*k*1.5+V((0, 0, -.0022)), e+d*.006+sd*k*1.1+V((0, 0, -.0008))], .00035, 6) for m, k in (('redprint', .0045), ('whiteprint', .0015), ('greengloss', -.0015), ('copper', -.0045))]
    # rest and cue lever, pitch slider, buttons, print
    b = V((a[0]-.010, a[1]-.062, z)); p.cyl('silver', .0042, .024, b, n=20); p.tube('blackmatte', [b+V((-.007, 0, .034)), b+V((-.0062, 0, .026)), b+V((0, 0, .0235)), b+V((.0062, 0, .026)), b+V((.007, 0, .034))], .0016, 8); p.cyl('silver', .0052, .016, (a[0]+.042, a[1]-.006, z), n=22); p.tube('chrome', [(a[0]+.042, a[1]-.006, z+.013), (a[0]+.046, a[1]-.022, z+.019), (a[0]+.047, a[1]-.034, z+.0195)], [.0015, .0015, .0023], 10)
    slab(p, 'blackgloss', .019, .090, .003, .0006, (.196, -.078, z-.0001), ch=.0002); p.box('seam', (.0032, .074, .0006), (.196, -.078, z+.0004), bevel=0); slab(p, 'silver', .0165, .0125, .0018, .0075, (.196, -.066, z+.0006), ch=.0008); p.box('redprint', (.0150, .0007, .0003), (.196, -.066, z+.0082), bevel=0)
    if H(): [p.box('whiteprint', (.0032 if i % 4 else .0050, .0003, .0001), (.1895, -.113+i*.00438, z+.00056), bevel=0) for i in range(17)]; label(p, '+8', (.1795, -.113, z+.0001), .0050, (0, 0, 0), ink); label(p, '0', (.1805, -.078, z+.0001), .0050, (0, 0, 0), ink); label(p, '-8', (.1795, -.043, z+.0001), .0050, (0, 0, 0), ink); label(p, 'PITCH', (.196, -.128, z+.0001), .0048, (0, 0, 0), ink)
    k = (-.190, -.148); p.lathe('seam', [(.0178, .0001), (.0165, .0001)], (*k, z), n=40, cap=False); p.lathe('silver', [(.0166, 0), (.0166, .0042), (.0156, .0050), (.0120, .0046), (0, .0043)], (*k, z), n=48, cap=False); label(p, 'START / STOP', (k[0]+.000, k[1]-.0225 if 0 else k[1]+.0245, z+.0001), .0060, (0, 0, 0), ink)
    for i, t in enumerate(('33', '45')): x = -.155+i*.022; slab(p, 'silver', .0170, .0100, .0018, .0032, (x, -.154, z), ch=.0006); label(p, t, (x, -.1445, z+.0001), .0050, (0, 0, 0), ink); p.cyl('indicator', .0010, .0005, (x+.0056, -.154, z+.0032), n=10, bevel=0) if not i else 0
    label(p, 'SIDE B', (.135, -.158, z+.0001), .0088, (0, 0, 0), ink); label(p, 'MODEL 2   DIRECT DRIVE', (.135, -.1680, z+.0001), .0052, (0, 0, 0), ink)
    return p
def tube(p, x, y, z0, s, small=False):
    """valve on a ceramic socket. Power valve: collared base, waisted glass. Small: straight noval glass with a tip-off and pins"""
    o = (x, y, z0); p.lathe('seam', [(.0226 if not small else .0146, .0002), (.010, .0002)], o, n=32, cap=False); R_ = .0205 if not small else .0132; p.lathe('glaze', [(R_*1.03, .0004), (R_*1.05, .0010), (R_*1.05, .0034), (R_*1.0, .0042), (R_*.80, .0042), (R_*.78, .0015)], o, n=40, cap=False)
    for q in (-1, 1): p.box('silver', (.0075, .0070, .0009), (x+q*R_*1.22, y, z0+.0009), bevel=.0003); screw(p, (x+q*R_*1.26, y, z0+.0013), r=.0015)
    if not small:
        p.lathe('blackgloss', [(.0160, .0020), (.0166, .0060), (.0166, .0235), (.0158, .0250)], o, n=36, cap=False); p.lathe('silver', [(.0169, .0190), (.0171, .0198), (.0171, .0240), (.0166, .0250)], o, n=36, cap=False); text(p, 'whiteprint', 'SB 34', .0042, (x, y-.01675, z0+.0115), R90, .0001)
        g = [(.0156, .0245), (.0163, .0300), (.0182, .0380), (.0196, .0470), (.0198, .0560), (.0198, .0800), (.0190, .0880), (.0160, .0965), (.0105, .1020), (.0050, .1043), (0, .1050)]; zt, zb, top = .0905, .0395, .0830
        pw, pd = .0190, .0125
    else:
        for i in range(9): a = 2*PI*i/10; p.tube('silver', [(x+.0060*math.cos(a), y+.0060*math.sin(a), z0+.002), (x+.0060*math.cos(a), y+.0060*math.sin(a), z0+.0095)], .0005, 6)
        g = [(.0060, .0075), (.0092, .0080), (.0103, .0100), (.0105, .0130), (.0105, .0480), (.0098, .0520), (.0070, .0550), (.0032, .0566), (.0016, .0585), (.0006, .0605), (0, .0608)]; zt, zb, top = .0455, .0165, .0440; pw, pd = .0095, .0062
    p.lathe('clearglass', g, o, n=40, cap=False); gi = [(r-.0009, z) for r, z in g if z > top and r > .0016]; lo_ = [(r, z) for r, z in gi if z < top+.0060]; r0 = [q for q in g if q[1] <= top][-1][0]-.0009
    p.lathe('getterfade', [(r0, top-.0020)]+[gi[0]], o, n=40, cap=False); p.lathe('getter', gi+[(0, gi[-1][1]+.0002)], o, n=40, cap=False)
    for z in (zb, zt): p.lathe('mica', [(pw*.78, z), (pw*.80, z+.0002), (pw*.80, z+.0007), (0, z+.0007)], o, n=24, cap=False)
    H_ = zt-zb-.004; zc = z0+(zt+zb)/2; p.box('plate', (pw, pd, H_), (x, y, zc), bevel=pd*.28)
    for q in (-1, 1): p.box('plate', (pw*.34, .0008, H_*.96), (x+q*pw*.62, y, zc), bevel=.0002); p.tube('silver', [(x+q*pw*.66, y, z0+zb-.008), (x+q*pw*.66, y, z0+zt+.003)], .00055, 6); p.box('seam', (.0004, pd*1.01, H_*.94), (x+q*pw*.28, y, zc), bevel=0)
    for i in range(5 if not small else 3): z = zc-H_*.36+i*H_*.72/(4 if not small else 2); p.box('seam', (pw*.34, pd*1.012, .0011), (x, y, z), bevel=0)
    p.lathe('heater', [(pw*.11, -.0001), (pw*.11, .0016), (0, .0018)], (x, y, z0+zt+.0006), n=12); p.lathe('heater', [(pw*.13, 0), (pw*.13, .0012)], (x, y, zc-H_/2-.0014), n=12); g_ = .5+.5*math.sin(x*97+y*31); p.b2('heater', (x-pw*.09, y-pd*.30, zc-H_/2-.0026), (x+pw*.09, y+pd*.30, zc-H_/2-.0004), bevel=.0003); p.box('heater', (pw*.05, pd*1.016, H_*(.05+.07*g_)), (x, y, zc+H_*.42), bevel=0)
    p.tube('silver', [(x+pw*.34*math.cos(a), y+pw*.34*math.sin(a), z0+top+.0052) for a in [i*2*PI/20 for i in range(21)]], .0005, 6); [p.tube('silver', [(x+q*pw*.2, y+w*pd*.2, z0+zb), (x+q*pw*.3, y+w*pd*.2, z0+zb-.010)], .0004, 5) for q in (-1, 1) for w in (-1, 1)]
def tube_amp(name='tube_amp'):
    p = Prop(name); [foot(p, x*.172, y*.115, .022, .018) for x in (-1, 1) for y in (-1, 1)]; slab(p, 'blackgloss', .400, .290, .010, .064, (0, 0, .018), ch=.0016); slab(p, 'blackgloss', .386, .276, .008, .0022, (0, 0, .0818), ch=.0005); z = .084
    p.box('seam', (.392, .0016, .060), (0, -.1455, .050), bevel=0); slab(p, 'alu', .404, .068, .004, .0068, (0, -.1462, .050), R90, ch=.0010); y = -.1530
    for x, r, t, an in ((-.130, .0205, 'VOLUME', -.9), (.130, .0205, 'INPUT', .7), (.0, .0150, 'BIAS', 0)):
        knurl(p, 'silver', r, .019, (x, y, .051), ang=an); label(p, t, (x, y-.0001, .0790 if r > .016 else .0735), .0042, m='blackprint')
        if H(): [p.tube('blackprint', [(x+(r+.0025)*math.sin(a), y-.0001, .051+(r+.0025)*math.cos(a)), (x+(r+.0050)*math.sin(a), y-.0001, .051+(r+.0050)*math.cos(a))], .00028, 4) for a in [math.radians(-135+i*27) for i in range(11)]]
    p.lathe('silver', [(.0058, 0), (.0062, .0012), (.0048, .0026), (.0036, .0020)], (.184, y, .051), R90, 24, cap=False); p.cyl('amberled', .0030, .0008, (.184, y, .051), R90, 16, .0002); p.cyl('silver', .0068, .0022, (-.184, y, .051), R90, 24, .0006); p.tube('chrome', [(-.184, y-.001, .051), (-.184, y-.014, .055)], [.0022, .0032], 12); label(p, 'POWER', (-.184, y-.0001, .0360), .0042, m='blackprint'); label(p, 'SIDE B', (.065, y-.0001, .0560), .0100, m='blackprint'); label(p, 'VALVE STEREO 34', (.065, y-.0001, .0460), .0044, m='blackprint'); [screw(p, (q*.194, y+.0002, .051+w*.026), R90, .0021) for q in (-1, 1) for w in (-1, 1)]
    for i, x in enumerate((-.125, 0, .125)):      # transformers: bell covers over laminated cores, through bolts, plate
        slab(p, 'crackle', .096, .088, .008, .030, (x, .083, z), ch=.0022)
        for q in range(36 if K.HI else 1): p.box('silver' if q % 2 == 0 and K.HI else 'plate', (.1060-(q % 3)*.0003, .0960, .00066 if K.HI else .026), (x, .083, z+.0303+q*.00072+(0 if K.HI else .013)), bevel=0)
        slab(p, 'crackle', .1080, .0980, .010, .0032, (x, .083, z+.0562), ch=.0010); slab(p, 'crackle', .0940, .0850, .016, .0440, (x, .083, z+.0590), ch=.0070)
        for a in (-1, 1):
            for b in (-1, 1): screw(p, (x+a*.0475, .083+b*.0430, z+.0594), r=.0032); p.cyl('silver', .0022, .028, (x+a*.0475, .083+b*.0430, z+.030), n=12)
        slab(p, 'alu', .052, .019, .0015, .0009, (x, .0407, z+.081), R90, ch=.0002); label(p, ('OUTPUT L', 'MAINS', 'OUTPUT R')[i], (x, .0397, z+.0815), .0062, m='blackprint')
    for x in (-.150, -.085, .085, .150): tube(p, x, -.045, z, 1.0)
    for x in (-.034, .0, .034): tube(p, x, -.078, z, .62, True)
    if H(): [screw(p, (x, yy, z), r=.0022) for x in (-.184, .184) for yy in (-.130, .0, .130)]; [p.box('seam', (.0016, .020, .0003), (-.030+i*.0060, .005, z+.0001), bevel=0) for i in range(11)]
    for i in range(6): p.lathe('gold' if i % 2 else 'silver', [(.0065, 0), (.0065, .006), (.0050, .007), (.0050, .016), (.0062, .017), (.0062, .022), (.003, .023)], (-.10+i*.040, .146, .050), (-PI/2, 0, 0), 20, cap=False)
    return p
def vu(p, x, y, z, w=.072, h=.042, ang=.25):
    """meter: bezel, printed dial, needle, glass"""
    slab(p, 'blackgloss', w+.008, h+.008, .004, .0030, (x, y, z), R90, ch=.0008); p.box('seam', (w+.001, .0004, h+.001), (x, y-.0031, z), bevel=0); panel(p, 'meter' if H() else 'halo', w, h, (x, y-.0035, z)); b = V((x, y-.0044, z-h*.50)); p.tube('redprint' if H() else 'blackmatte', [b, b+V((math.sin(ang)*h*.80, 0, math.cos(ang)*h*.80))], [.0005, .0002], 6)
    p.box('blackgloss', (w, .0020, h*.16), (x, y-.0045, z-h*.43), bevel=.0006)
    if H(): p.box('lens', (w+.002, .0008, h+.002), (x, y-.0060, z), bevel=.0002); [screw(p, (x+a*(w/2+.0020), y-.0030, z+b*(h/2+.0020)), R90, .0011) for a in (-1, 1) for b in (-1, 1)]
def integrated_amp(name='amp', face='alu'):
    p = Prop(name); [foot(p, x*.170, y*.130+.000, .021, .016) for x in (-1, 1) for y in (-1, 1)]; ink = 'blackprint' if face == 'alu' else 'whiteprint'; kn = 'silver'
    p.box('blackmatte', (.416, .334, .022), (0, .005, .027), bevel=.0010); p.box('seam', (.413, .331, .002), (0, .005, .0387), bevel=0); p.box('blacksteel', (.420, .338, .0745), (0, .005, .0770), bevel=.0022)
    for i in range(34 if H() else 13): w = (.30); [p.box('seam', (.090, .0030, .0006), (q*.104, -.105+i*(.0066 if H() else .0172), .1143), bevel=0) for q in (-1, 0, 1)]
    if H(): [screw(p, (q*.2237, yy, .064), (0, q*PI/2, 0), .0034, 'brass') for q in (-1, 1) for yy in (-.10, .11)]
    wd = 'walnut' if face == 'alu' else 'oak'
    for q in (-1, 1):      # wooden cheeks, a folded lid lip and a raised spine between the louvres
        p.box(wd, (.0130, .330, .0960), (q*.2172, .006, .0640), bevel=.0028, grain='y'); p.box('seam', (.0010, .326, .0900), (q*.2103, .006, .0640), bevel=0); p.box('blacksteel', (.0050, .330, .0040), (q*.2050, .005, .1160), bevel=.0014); p.box('blacksteel', (.0070, .262, .0030), (q*.052, .007, .1154), bevel=.0012); [screw(p, (q*.1960, yy_, .1143), r=.0026, m='blacksteel') for yy_ in (-.145, .155)]
    p.box('blacksteel', (.404, .0050, .0040), (0, .1695, .1160), bevel=.0014)
    p.box('seam', (.418, .0016, .100), (0, -.1650, .0640), bevel=0); slab(p, face, .434, .110, .0035, .0092, (0, -.1658, .0640), R90, ch=.0013); y = -.1751
    knurl(p, kn, .0290, .0240, (.150, y, .070), n=110, ang=-.7); label(p, 'VOLUME', (.150, y-.0001, .0270), .0056, m=ink)
    if H(): [p.tube(ink, [(.150+.0325*math.sin(a), y-.0001, .070+.0325*math.cos(a)), (.150+.0355*math.sin(a), y-.0001, .070+.0355*math.cos(a))], .0003 if i % 5 else .0005, 4) for i, a in enumerate([math.radians(-140+i*14) for i in range(21)])]
    vu(p, -.060, y, .075, ang=-.35); vu(p, .030, y, .075, ang=.12)
    for i, t in enumerate(('BASS', 'TREBLE', 'BALANCE')): x = -.098+i*.046; knurl(p, kn, .0085, .0130, (x, y, .030), n=44, depth=.0003, ang=(.3, -.2, 0)[i]); label(p, t, (x, y-.0001, .0136), .0038, m=ink)
    for i, t in enumerate(('PHONO', 'LINE', 'TAPE')): x = .030+i*.021; slab(p, kn, .0120, .0062, .0012, .0042, (x, y, .030), R90, ch=.0006); label(p, t, (x, y-.0001, .0205), .0032, m=ink); p.cyl('indicator' if i == 0 else 'seam', .0009, .0004, (x, y, .0375), R90, 10, 0)
    p.lathe('silver', [(.0125, 0), (.0125, .0012), (.0115, .0018), (.0098, .0018)], (-.182, y, .080), R90, 32, cap=False); p.lathe('blackmatte', [(.0095, .0010), (.0095, .0036), (.0080, .0042), (0, .0036)], (-.182, y, .080), R90, 32, cap=False); p.cyl('indicator', .0011, .0006, (-.182, y-.0036, .0855), R90, 10, 0); label(p, 'POWER', (-.182, y-.0001, .0605), .0042, m=ink)
    p.lathe('gold', [(.0060, 0), (.0062, .0010), (.0040, .0016), (.0032, -.0010)], (-.182, y, .033), R90, 24, cap=False); p.cyl('seam', .0032, .0003, (-.182, y, .033), R90, 16, 0); label(p, 'PHONES', (-.182, y-.0001, .0180), .0038, m=ink); label(p, 'SIDE B', (-.140, y-.0001, .1060), .0085, m=ink); label(p, 'INTEGRATED AMPLIFIER  A-60', (-.015, y-.0001, .1060), .0042, m=ink)
    return p
def headphones(name='headphones', cup='blackmatte', pad='leatherblk', ring='silver', stand='walnut'):
    p = Prop(name); p.lathe(stand, [(.0560, .0020), (.0600, .0035), (.0600, .0150), (.0570, .0185), (0, .0185)], n=48, grain='x'); p.lathe('sole', [(.0550, 0), (.0550, .0022)], n=40); p.lathe('silver', [(.0110, .0185), (.0110, .0210), (.0075, .0235), (.0062, .0240)], n=28, cap=False); p.cyl('alu', .0060, .252, (0, 0, .020), n=22); q = [(x, 0, .2765-.0035*(x/.032)**2) for x in [-.034+.0068*i for i in range(11)]]; p.tube('silver', q, [.0060]+[.0095]*9+[.0060], 14)
    Rx, Rz, cz, E = .1060, .0770, .2130, 1.92; A = [-1.50+3.0*i/56 for i in range(57)]; P = lambda a, o=0: V(((Rx+o)*math.sin(a), 0, cz+(Rz+o)*math.cos(a)))
    # spring-steel outer band, padded inner band with end caps and stitching
    sec = [-1+2*i/16 for i in range(17)]      # both bands are crowned across their width, and taper toward the ends
    def strap(m, o0, o1, w, a1, n=72, crown=.0026, pad_=False):
        bm = bmesh.new(); rows = []
        for i in range(n+1):
            a = -a1+2*a1*i/n; en = max(0, 1-(a/a1)**2); ww = w*(.50+.50*en**.5) if pad_ else w*(.60+.40*max(0, math.cos(a*.62))**1.5); th = max(.03, en)**.42 if pad_ else 1; f = lambda q: crown*(1-q*q)
            top = [(q, o0+f(q)) for q in sec]; bot = [(q, (o0-(o0-o1)*th*(max(0, 1-abs(q)**2.6))**.5+f(q)*.3) if pad_ else o0+f(q)-o1) for q in reversed(sec)]
            if pad_: bot = bot[1:-1]
            rows.append([bm.verts.new(P(a, o)+V((0, q*ww, 0))) for q, o in top+bot])
        k = len(rows[0])
        for a, b in zip(rows, rows[1:]): [bm.faces.new([a[j], a[(j+1) % k], b[(j+1) % k], b[j]]) for j in range(k)]
        bm.faces.new(rows[0]); bm.faces.new(rows[-1]); p.add(bm, m)
        return lambda a, q: P(a, o0-(o0-o1)*max(.03, 1-(a/a1)**2)**.42*(1-abs(q)**2.6)**.5+crown*(1-q*q)*.3)+V((0, q*w*(.50+.50*max(0, 1-(a/a1)**2)**.5), 0))
    strap(ring, .0016, .0013, .0170, E); inn = strap(pad, .0004, -.0135, .0200, 1.42, pad_=True)
    for s in (-1, 1): stitches(p, [inn(a, s*.80) for a in [-1.30+2.6*i/110 for i in range(111)]], L=.0026, gap=.0018, r=.0003, up=(0, 0, 0), lift=0)
    if H(): text(p, 'blackprint', 'SIDE B', .0080, P(0, .0041), (0, 0, 0), .0003)
    for s in (-1, 1):
        x = s*.0865; z = .1270; r = (0, s*PI/2, 0); tan_ = lambda a: math.atan2(Rx*math.cos(a), -Rz*math.sin(a))       # the band ends turn back in toward the ears
        b0, b1 = P(s*(E-.03), .0014), V((s*.0915, 0, z+.0475)); dv = (b1-b0).normalized(); ro = (0, math.atan2(-dv.x, -dv.z), 0)
        p.box(cup, (.0078, .0240, .0230), b0-dv*.001, rot=ro, bevel=.0026); sd = V((-dv.z, 0, dv.x)); sd = sd if sd.x*s > 0 else -sd; [screw(p, b0+sd*.0038+V((0, q*.0065, 0)), sd.to_track_quat('Z', 'Y').to_euler(), .0015) for q in (-1, 1)]
        sweep(p, ring, [b0.lerp(b1, t/8) for t in range(9)], .0062, .0009, (0, 1, 0), 12, 5)
        if H(): [p.box('seam', (.0021, .0060, .0004), b0.lerp(b1, .78+.035*i), rot=ro, bevel=0) for i in range(5)]
        fk = [V((s*.0905, .0450*math.cos(t), z+.0450*math.sin(t))) for t in [PI*(0+1.0*i/26) for i in range(27)]]; p.tube(ring, fk, .0024, 10); p.box(ring, (.0060, .0130, .0070), (s*.0890, 0, z+.0455), bevel=.0014); [p.cyl(ring, .0038, .0050, (s*.0905, q*.0455, z), rot=(q*PI/2, 0, 0), n=20, bevel=.0007) for q in (-1, 1)]; [screw(p, (s*.0905, q*.0500 if 0 else q*.0505, z), (-q*PI/2, 0, 0), .0019) for q in (-1, 1)]
        wood_ = cup if cup != 'blackmatte' else 'cup'
        p.lathe(wood_, [(.0330, -.0110), (.0398, -.0095), (.0408, -.0060), (.0408, .0015)], (x-s*.0, 0, z), r, 44, cap=False); p.lathe('seam', [(.0402, .0015), (.0396, .0020), (.0402, .0025)], (x, 0, z), r, 44, cap=False); p.lathe(wood_, [(.0408, .0025), (.0408, .0070), (.0385, .0120), (.0340, .0140)], (x, 0, z), r, 44, cap=False); p.lathe(ring, [(.0342, .0135), (.0340, .0150), (.0318, .0156), (.0306, .0148)], (x, 0, z), r, 44, cap=False)
        p.lathe('seam', [(.0308, .0118), (0, .0118)], (x, 0, z), r, 30, cap=False)
        if H():       # open honeycomb grille: rods in three directions
            T = Euler(r).to_matrix()
            for an in (0, PI/3, 2*PI/3):
                for i in range(-9, 10): o = i*.0032; L_ = math.sqrt(max(0, .0306**2-o*o)); dv, nv = V((math.cos(an), math.sin(an), 0)), V((-math.sin(an), math.cos(an), 0)); p.tube('blacksteel', [V((x, 0, z))+T @ (nv*o+dv*L_*q+V((0, 0, .0140+.0012*(1-q*q)*(1-(o/.031)**2)))) for q in (-1, -.5, 0, .5, 1)], .00042, 4)
            p.lathe(ring, [(.0078, .0140), (.0078, .0160), (.0060, .0166), (0, .0164)], (x, 0, z), r, 28, cap=False); text(p, 'blackprint', 'B', .0078, (x+s*.0166, 0, z), (PI/2, 0, s*PI/2), .0002)
        else: p.lathe('perf', [(.0306, .0146), (.014, .016), (0, .0164)], (x, 0, z), r, 24, cap=False)
        bm = bmesh.new(); n = seg(64); k = 20; rings = []; from_ = __import__('mathutils').noise        # ear cushion: soft, creased ring
        for i in range(n):
            t = 2*PI*i/n; w = from_.noise(V((math.cos(t)*3, math.sin(t)*3, s*2)))*.0009+from_.noise(V((math.cos(t)*16, math.sin(t)*16, s*5)))*.0004-.0011*max(0, math.cos(t*26+math.sin(t*5)))**6; rr = .0285; rings.append([bm.verts.new(((rr+.0118*math.cos(u)*(1+.10*math.cos(u)))*math.cos(t), (rr+.0118*math.cos(u)*(1+.10*math.cos(u)))*math.sin(t), (.0095+w)*math.sin(u))) for u in [2*PI*j/k for j in range(k)]])
        for a, b in zip(rings, rings[1:]+rings[:1]): [bm.faces.new([a[j], a[(j+1) % k], b[(j+1) % k], b[j]]) for j in range(k)]
        p.add(bm, pad, (x-s*.0190, 0, z), r); p.torus('seam', .0400, .0007, (x-s*.0115, 0, z), (0, PI/2, 0), 40, 6); stitches(p, [V((x-s*.0175, .0404*math.cos(t), z+.0404*math.sin(t))) for t in [i*2*PI/60 for i in range(61)]], L=.0030, gap=.0016, up=(0, 0, 0), lift=0); p.lathe('grille', [(.0200, 0), (0, .0010)], (x-s*.0130, 0, z), r, 28, cap=False)
        text(p, 'whiteprint', 'L' if s < 0 else 'R', .0060, (s*.0890, -.0070, z+.0455), R90, .0001) if H() else 0
        p.lathe('blackmatte', [(.0032, 0), (.0032, .006), (.0026, .0065), (.0026, .0085), (.0032, .009), (.0032, .0105), (.0024, .0110), (.0022, .0160)], (x, 0, z-.0400), (PI, 0, 0), 16)
    w = lambda s: [V((s*.0865, 0, .0750)), V((s*.0850, -.006, .0600)), V((s*.0740, -.022, .0330)), V((s*.0480, -.046, .0120)), V((s*.0180, -.066, .0030)), V((0, -.078, .0024))]
    [p.tube('grille', spl(w(s)), .0015, 10) for s in (-1, 1)]; p.lathe('silver', [(.0018, 0), (.0036, .001), (.0036, .016), (.0020, .018)], (0, -.076, .0036), (PI/2, 0, 0), 20); p.tube('grille', spl([V((0, -.092, .0034)), V((.004, -.104, .0024)), V((.030, -.112, .0021)), V((.072, -.100, .0021)), V((.098, -.066, .0021)), V((.090, -.034, .0021)), V((.066, -.040, .0045)), V((.074, -.074, .0062)), V((.112, -.098, .0062))]), .0021, 10)
    a = V((.112, -.098, .0062)); rt = (0, PI/2, math.atan2(-.024, .038)); p.lathe('blackmatte', [(.0024, -.014), (.0034, -.012), (.0034, 0)], a, rt, 20); p.lathe('silver', [(.0044, 0), (.0060, .0012), (.0060, .0290), (.0052, .0300)], a, rt, 32); [p.torus('seam', .00605, .00022, a+Euler(rt).to_matrix() @ V((0, 0, .004+i*.0012)), rt, 28, 5) for i in range(7)] if H() else 0; p.lathe('gold', [(.0032, .030), (.0032, .0420), (.0032, .0544), (.0024, .0560), (.0031, .0585), (.0018, .0635), (0, .0640)], a, rt, 24); [p.lathe('seam', [(.00326, q), (.00326, q+.0009)], a, rt, 24, cap=False) for q in (.0410, .0520)]
    return p
def driver(p, at, R, cone='cone', plug=True, n=48):
    """woofer: cast frame with recessed bolts, half-roll surround, ribbed cone, phase plug or cap"""
    r = R90; p.lathe('seam', [(R*1.015, -.0002), (R*.99, .0001)], at, r, n, cap=False); p.lathe('blackmatte' if H() else 'alu', [(R, 0), (R, .0034), (R*.985, .0044), (R*.905, .0044), (R*.895, .0030)], at, r, n, cap=False); p.lathe('silver', [(R*.995, .0036), (R*.986, .0047), (R*.972, .0047), (R*.968, .0043)], at, r, n, cap=False)
    g = [(R*.898, .0032)]+[(R*(.825+.072*math.cos(a)), .0026+R*.085*math.sin(a)) for a in [PI*i/10 for i in range(11)]]+[(R*.742, .0016)]; p.lathe('rubber', g, at, r, n, cap=False)
    c = [(R*(.742-.472*t), .0016-(.0016+.30*R)*(t**.85)-(.00035*math.sin(t*44) if H() else 0)) for t in [i/(30 if H() else 5) for i in range((30 if H() else 5)+1)]]; p.lathe(cone, c, at, r, n, cap=False); zc = -.30*R
    if plug == 'flat': rc = R*.40; p.lathe('conecap', [(rc*1.06, zc*.72-.0006), (rc*1.05, zc*.72+.0006), (rc, zc*.72+.0010)]+[(rc*(1-t), zc*.72+.0010+R*.050*(1-(1-t)**2)) for t in [i/10 for i in range(1, 11)]], at, r, 48, cap=False)
    elif plug: p.lathe('seam', [(R*.272, zc), (R*.245, zc-.004)], at, r, 32, cap=False); p.lathe('copper', [(R*.245, zc-.004), (R*.242, zc*.55), (R*.215, zc*.26), (R*.155, zc*.07), (R*.07, .0006), (0, .0018)], at, r, 36, cap=False)
    else: p.lathe('cone', [(R*.345, zc*.93)]+[(R*.34*math.cos(a), zc*.93+R*.13*math.sin(a)) for a in [PI/2*i/7 for i in range(8)]], at, r, 36, cap=False); p.torus('rubber', R*.342, R*.010, (at[0], at[1]-zc*.93, at[2]), r, 36, 6)
    for i in range(6): a = i*PI/3+PI/6; q = (at[0]+R*.945*math.cos(a), at[1]-.0044, at[2]+R*.945*math.sin(a)); screw(p, q, R90, R*.030, 'blacksteel')
def tweeter(p, at, R=.05):
    r = R90; p.lathe('seam', [(R*1.02, -.0002), (R*.99, .0001)], at, r, 48, cap=False); p.lathe('blackmatte', [(R, 0), (R, .0026), (R*.98, .0034), (R*.80, .0034), (R*.62, .0006), (R*.40, -.0050), (R*.33, -.0062)], at, r, 48, cap=False); p.lathe('silver', [(R*.825, .0035), (R*.815, .0039), (R*.80, .0035)], at, r, 48, cap=False); p.lathe('rubber', [(R*.33, -.0062), (R*.30, -.0040), (R*.265, -.0058)], at, r, 36, cap=False); p.lathe('silver', [(R*.265*math.cos(a), -.0058+R*.20*math.sin(a)) for a in [PI/2*i/8 for i in range(9)]], at, r, 36, cap=False); [screw(p, (at[0]+R*.90*math.cos(a), at[1]-.0034, at[2]+R*.90*math.sin(a)), R90, R*.040, 'blacksteel') for a in [PI/4+i*PI/2 for i in range(4)]]
    if H():
        for q in range(8): a = q*PI/8; p.tube('blacksteel', [(at[0]+R*.34*t*math.cos(a), at[1]+.0050-R*.33*math.sqrt(max(0, 1-t*t*.98)), at[2]+R*.34*t*math.sin(a)) for t in [-1+.2*i for i in range(11)]], .00022, 4)
        [p.torus('blacksteel', R*.34*t, .00022, (at[0], at[1]+.0050-R*.33*math.sqrt(1-t*t*.98), at[2]), r, 30, 4) for t in (.3, .6, .85)]
def posts(p, x, y, z):
    for q, m in ((-1, 'redprint'), (1, 'blackmatte')): p.lathe('gold', [(.0060, 0), (.0060, .003), (.0035, .004), (.0035, .012)], (x+q*.012, y, z), (-PI/2, 0, 0), 20); p.lathe(m, [(.0055, .006), (.0065, .007), (.0065, .018), (.0050, .019), (0, .019)], (x+q*.012, y, z), (-PI/2, 0, 0), 20, cap=False)
def cabinet(p, fin, w, d, h, z0, bf, r=.004, holes=()):
    """veneered open-front box, then a separate baffle with real driver cut-outs on a shadow gap. holes: (z, radius)"""
    if not H(): p.box(fin, (w, d-.019, h), (0, .0095, z0+h/2), bevel=.0022, sub=.09); slab(p, bf, w-.001, h-.001, .007, .0170, (0, -d/2+.0170, z0+h/2), R90, ch=.0030); return
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', V((v.co.x*w, v.co.y*(d-.019), v.co.z*h))) for v in bm.verts]; bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.0020, segments=3, affect='EDGES', profile=.5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y < -.9], context='FACES'); p.add(bm, fin, (0, .0095, z0+h/2), fix=False)
    y1 = -d/2+.0170; zc = z0+h/2; W, Hh = w-.001, h-.001; bm = bmesh.new(); rows = []
    for z, i in ((0, .001), (.001, 0), (.0135, 0), (.0150, .0006), (.0162, .0017), (.0170, .0032)): rows.append([bm.verts.new((x, y, z)) for x, y in rpath(W-2*i, Hh-2*i, max(.0075-i, .0012), 12)])
    for a, b in zip(rows, rows[1:]): [bm.faces.new([a[q], a[(q+1) % len(a)], b[(q+1) % len(a)], b[q]]) for q in range(len(a))]
    ed = [bm.edges.get((rows[-1][q], rows[-1][(q+1) % len(rows[-1])])) for q in range(len(rows[-1]))]
    for hz, hr in holes:
        L_ = [bm.verts.new((hr*math.cos(2*PI*q/96), hz-zc+hr*math.sin(2*PI*q/96), .0170)) for q in range(96)]; B_ = [bm.verts.new((v.co.x, v.co.y, 0)) for v in L_]; ed += [bm.edges.new((L_[q], L_[(q+1) % 96])) for q in range(96)]; [bm.faces.new([L_[q], L_[(q+1) % 96], B_[(q+1) % 96], B_[q]]) for q in range(96)]
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=ed, normal=(0, 0, 1)); p.add(bm, bf, (0, y1, zc), R90)
    for x, zz, sx, sz in ((0, z0+h-.004, w-.010, .002), (0, z0+.004, w-.010, .002), (-w/2+.004, zc, .002, h-.010), (w/2-.004, zc, .002, h-.010)): p.box('seam', (sx, .006, sz), (x, y1+.001, zz), bevel=0)
def bookshelf_speaker(name='bookshelf_speaker', fin='walnut', cone='cone'):
    p = Prop(name); w, d, h = .20, .27, .345; cabinet(p, fin, w, d, h, .004, 'blackgloss' if fin == 'blackgloss' else 'blackmatte', holes=((.118, .0740), (.268, .044))); [p.cyl('rubber', .010, .004, (x*.075, y*.10, 0), n=18) for x in (-1, 1) for y in (-1, 1)]; y = -d/2
    driver(p, (0, y, .118), .078, cone, 'flat'); tweeter(p, (0, y, .268)); slab(p, 'silver', .034, .0085, .0012, .0011, (0, y, .0215), R90, ch=.0003); label(p, 'SIDE B', (0, y-.0012, .0216), .0054, m='blackprint')
    if H(): [p.lathe('seam', [(.0024, .0001), (0, .0001)], (x*.088, y, z), R90, 14, cap=False) for x in (-1, 1) for z in (.022, .330)]
    p.lathe('blackmatte', [(.034, 0), (.030, .002), (.024, -.004), (.020, -.03), (0, -.031)], (0, d/2, .245), (-PI/2, 0, 0), 30, cap=False); slab(p, 'blackmatte', .078, .062, .006, .002, (0, d/2, .095), (-PI/2, 0, 0), ch=.0006); posts(p, 0, d/2+.002, .095); return p
def tower_speaker(name='tower_speaker', fin='walnut'):
    p = Prop(name); w, d, h = .25, .36, 1.12; cabinet(p, fin, w, d, h, .045, 'blacksatin', holes=((.262, .093), (.482, .093), (.742, .071), (.930, .049))); y = -d/2
    driver(p, (0, y, .262), .098, plug=False, n=56); driver(p, (0, y, .482), .098, plug=False, n=56); driver(p, (0, y, .742), .075, 'conetan'); tweeter(p, (0, y, .930), .056); slab(p, 'silver', .046, .0110, .0015, .0012, (0, y, .098), R90, ch=.0003); label(p, 'SIDE B', (0, y-.0013, .0981), .0070, m='blackprint')
    slab(p, 'blacksteel', w+.085, d+.065, .020, .0140, (0, 0, .0270), ch=.0016); p.box('seam', (w-.02, d-.02, .0045), (0, 0, .0430), bevel=0)
    for x in (-1, 1):
        for q in (-1, 1): X, Y_ = x*.148, q*.194; p.lathe('silver', [(.0012, 0), (.0030, .004), (.0080, .0160), (.0120, .0175), (.0120, .0265), (.0070, .0270)], (X, Y_, 0), n=28); knurl(p, 'silver', .0145, .0105, (X, Y_, .0410), (0, 0, 0), n=40); p.lathe('silver', [(.018, 0), (.018, .002), (.010, .0025), (.002, .0012)], (X, Y_, 0), n=28, cap=False)
    p.lathe('blackmatte', [(.050, 0), (.045, .003), (.036, -.006), (.032, -.05), (0, -.051)], (0, d/2, .62), (-PI/2, 0, 0), 36, cap=False); slab(p, 'blackmatte', .10, .10, .008, .002, (0, d/2, .16), (-PI/2, 0, 0), ch=.0006); posts(p, 0, d/2+.002, .175); posts(p, 0, d/2+.002, .145); return p
def reel_deck(name='reel_deck'):
    p = Prop(name); W, D, HH = .46, .20, .44; [foot(p, x*.19, y*.07, .020, .012) for x in (-1, 1) for y in (-1, 1)]
    for a, b in (((-W/2, -D/2, .008), (-W/2+.016, D/2, HH)), ((W/2-.016, -D/2, .008), (W/2, D/2, HH))): p.b2('walnut', a, b, bevel=.0022, grain='z')
    for z in (.008, HH-.016): p.b2('walnut', (-W/2+.0163, -D/2+.0003, z), (W/2-.0163, D/2, z+.016), bevel=.0016, grain='x')
    p.b2('blackmatte', (-W/2+.016, -D/2+.018, .024), (W/2-.016, D/2-.004, HH-.016), bevel=0); zs = ((.160, HH-.0175), (.0255, .1585)); y = -D/2+.0040
    for (z0, z1), m in zip(zs, ('alu', 'alu')): slab(p, m, W-.0350, z1-z0, .003, .0100, (0, y+.0100, (z0+z1)/2), R90, ch=.0008)
    [screw(p, (x*.203, y, z), R90, .0030) for x in (-1, 1) for z in (.172, .412, .036, .148)]
    for x, full in ((-.108, .070), (.108, .046)):
        o = V((x, y, .312)); p.lathe('blackmatte', [(.030, 0), (.030, .004), (.026, .005)], o, R90, 40); p.lathe('vinyl', [(.032, .0065), (full, .0065)]+([(full, .0066+.00035*i) for i in range(20)] if H() else [])+[(full, .0130), (.032, .0130)], o, R90, 72, cap=False)
        for dy in (.0050, .0140):      # flanges: three rounded windows, rolled rim
            bm = bmesh.new(); n = 180 if K.HI else 48; A = []; ro = .0885; ph = x*9
            for i in range(n+1):
                a = 2*PI*i/n; c3 = math.cos(3*a+ph); win = sm01(c3, -.25, .20); ri, rw = .0300, .0360+.0360*win*(1-0); A.append([bm.verts.new((q*math.cos(a), q*math.sin(a), 0)) for q in (ri, .0360, rw, .0735, .0860, ro)])
            for i, (a, b) in enumerate(zip(A, A[1:])):
                for j in (0, 1, 3, 4) if 1 else ():
                    if (a[j].co-a[j+1].co).length+(b[j].co-b[j+1].co).length > 1e-5:
                        try: bm.faces.new([a[j], a[j+1], b[j+1], b[j]])
                        except ValueError: pass
                c = math.cos(3*(2*PI*(i+.5)/n)+ph)
                if c > .20: bm.faces.new([a[2], a[3], b[3], b[2]]) if (a[2].co-a[3].co).length > 1e-4 else 0
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); ex = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=(0, 0, .0013), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)]); p.add(bm, 'silver', o+V((0, -dy+.0013 if 0 else -dy, 0)), R90); p.torus('silver', ro, .0011, o+V((0, -dy-.0006, 0)), R90, 80, 8)
        p.lathe('silver', [(.0295, .0060), (.0295, .0168), (.0280, .0176), (.0200, .0172), (.0190, .0190), (.0150, .0215), (.0060, .0215), (.0045, .0235), (0, .0238)], o, R90, 48, cap=False); [p.box('seam', (.0016, .0100, .0060), o+V((.0165*math.sin(t), -.0190, .0165*math.cos(t))), rot=(0, t, 0), bevel=0) for t in (0, 2*PI/3, 4*PI/3)]; [screw(p, o+V((.0240*math.cos(t), -.0174, .0240*math.sin(t))), R90, .0018) for t in (PI/2+.5, PI/2+.5+2*PI/3, PI/2+.5+4*PI/3)]
    # head cover, capstan, pinch roller, guides, tape
    slab(p, 'blackmatte', .128, .056, .008, .0140, (-.008, y, .1930), R90, ch=.0022); slab(p, 'blackmatte', .112, .042, .007, .0240, (-.008, y, .1945), R90, ch=.0045, n=12); slab(p, 'silver', .118, .0030, .0010, .0016, (-.008, y-.0135, .1680), R90, ch=.0003); [p.box('seam', (.0022, .0016, .0110), (-.044+i_*.0062, y-.0238, .1900), bevel=0) for i_ in range(12)]; [screw(p, (-.008+q_*.0585, y-.0140, .1930), R90, .0022, 'silver') for q_ in (-1, 1)]; slab(p, 'alu', .104, .010, .001, .0008, (-.008, y-.0240, .2060), R90, ch=.0002); label(p, 'THREE HEAD  TWO SPEED', (-.008, y-.0249, .2060), .0048, m='blackprint'); p.box('redprint', (.0060, .0008, .0060), (.040, y-.0240, .1900), bevel=.0002)
    p.lathe('chrome', [(.0036, 0), (.0036, .026), (.003, .0268), (0, .0270)], (.072, y, .1930), R90, 20, cap=False); p.lathe('rubber', [(.0125, .004), (.0135, .005), (.0135, .0190), (.0125, .020)], (.0905, y, .1900), R90, 32); p.lathe('silver', [(.0060, .020), (.0060, .0222), (0, .0226)], (.0905, y, .1900), R90, 24, cap=False)
    for x in (-.172, -.088, .128, .172): p.lathe('chrome', [(.0085, 0), (.0085, .003), (.0055, .0038), (.0055, .0165), (.0085, .0173), (.0085, .0195), (0, .0205)], (x, y, .1850 if abs(x) < .15 else .2150), R90, 28, cap=False)
    tp = [(-.108-.070, .312), (-.1785, .2150), (-.170, .2085), (-.0940, .1800), (-.0820, .1790), (.0560, .1795), (.0720, .1890), (.1220, .1795), (.1340, .1790), (.1770, .2090), (.1785, .2170), (.108+.046, .318)]; bm = bmesh.new(); v = [[bm.verts.new((a, y-.0068-q*.0063, b)) for q in (0, 1)] for a, b in tp]; [bm.faces.new([a[0], a[1], b[1], b[0]]) for a, b in zip(v, v[1:])]; ex = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=(0, 0, .00025), verts=[q for q in ex['geom'] if isinstance(q, bmesh.types.BMVert)]); p.add(bm, 'leatherblk' if 0 else 'cone', smooth=False)
    # lower panel
    vu(p, -.158, y, .102, .062, .038, -.3); vu(p, -.084, y, .102, .062, .038, .15); label(p, 'LEFT', (-.158, y-.0001, .0730), .0042, m='blackprint'); label(p, 'RIGHT', (-.084, y-.0001, .0730), .0042, m='blackprint')
    for i, t in enumerate(('REW', 'FF', 'PLAY', 'STOP', 'REC')): x = -.176+i*.0285; slab(p, 'blackmatte' if i < 4 else 'redprint', .0250, .0155, .0016, .0100, (x, y, .0480), R90, ch=.0012); label(p, t, (x, y-.0101, .0480), .0044, m='whiteprint')
    slab(p, 'blackgloss', .050, .018, .002, .0016, (.004, y, .1130), R90, ch=.0004); [p.box('whiteprint', (.0085, .0004, .0120), (-.0130+i*.0113, y-.0018, .1130), bevel=0) for i in range(4)]; [label(p, c, (-.0130+i*.0113, y-.0021, .1130), .0100, m='blackprint') for i, c in enumerate('0427')]; label(p, 'COUNTER', (.004, y-.0001, .0970), .0040, m='blackprint')
    for i, (x, t) in enumerate(((.066, 'MIC'), (.106, 'LINE'), (.146, 'OUTPUT'), (.186, 'TONE'))): knurl(p, 'silver', .0135, .0160, (x, y, .1100), n=56, ang=-.8+i*.5); label(p, t, (x, y-.0001, .0870), .0044, m='blackprint'); [p.tube('blackprint', [(x+.0155*math.sin(a), y-.0001, .11+.0155*math.cos(a)), (x+.0172*math.sin(a), y-.0001, .11+.0172*math.cos(a))], .00022, 4) for a in [math.radians(-135+j*27) for j in range(11)]] if H() else 0
    for i, x in enumerate((.066, .094, .122)): p.lathe('silver', [(.0100, 0), (.0100, .0012), (.0092, .0018)], (x, y, .0520), R90, 32); p.cyl('silver', .0078, .0044, (x, y, .0520), R90, 6, .0006); p.lathe('chrome', [(.0052, .004), (.0052, .0075), (.0040, .0085), (.0022, .0085)], (x, y, .0520), R90, 24); sg_ = 1 if i % 2 else -1; p.tube('chrome', [(x, y-.006, .0520), (x, y-.0120, .0520+.0024*sg_), (x, y-.0200, .0520+.0064*sg_), (x, y-.0225, .0520+.0076*sg_), (x, y-.0235, .0520+.0080*sg_)], [.0021, .0026, .0039, .0036, .0016], 14); label(p, ('7.5', 'TAPE', 'EQ')[i], (x, y-.0001, .0640), .0052, m='blackprint')
    for x in (.160, .184): p.lathe('gold', [(.0062, 0), (.0062, .0014), (.0036, .0018), (.0032, -.001)], (x, y, .0520), R90, 22, cap=False); p.cyl('seam', .0032, .0003, (x, y, .0520), R90, 14, 0)
    label(p, 'SIDE B', (-.160, y-.0001, .1690), .0100, m='blackprint'); return p

def sleeve(i, name=None):
    """record sleeve: thin card, open right side with the inner sleeve and disc edge, slight bow"""
    if not H(): return S0.sleeve(i, name)
    p = Prop(name or f'sleeve{i}'); w = .157; hh = .315; c, r = i % 6, i//6; u0, v1 = c/6+.0006, 1-r/6-.0006; du = 1/6-.0012; N_ = 24
    bow = lambda x, z: .0034*(1-(x/w)**2)+.0012*math.sin(z*9+i)*(x/w)
    def face(m, y, art, x0=-w, x1=w, z0=0, z1=hh):
        bm = bmesh.new(); l = bm.loops.layers.uv.new('own') if art else None; G = [[bm.verts.new((x0+(x1-x0)*a/N_, y, z0+(z1-z0)*b/N_)) for a in range(N_+1)] for b in range(N_+1)]
        for b in range(N_):
            for a in range(N_):
                f = bm.faces.new([G[b][a], G[b][a+1], G[b+1][a+1], G[b+1][a]])
                if art:
                    for lp, (q, s) in zip(f.loops, ((a, b), (a+1, b), (a+1, b+1), (a, b+1))): lp[l].uv = (u0+du*q/N_, v1-du+du*s/N_)
        p.add(bm, m, fix=False)
    face('sleeves', -.0022, True); face('kraft', -.0018, False); face('kraft', .0018, False); face('kraft', .0022, False)
    line = lambda a, b, m, rr: p.tube(m, [V(a).lerp(V(b), q/N_) for q in range(N_+1)], rr, 10)
    for z in (0, hh):
        for y in (-.0020, .0020): line((-w, y, z), (w, y, z), 'blackprint' if y < 0 else 'kraft', .00034)
        p.quad('kraft', [(-w, -.0020, z), (w, -.0020, z), (w, .0020, z), (-w, .0020, z)])
    for y in (-.0020, .0020): line((w, y, 0), (w, y, hh), 'kraft', .00034)
    line((-w, 0, 0), (-w, 0, hh), 'blackprint', .0022)
    face('tissue', -.0009, False, -w+.006, w+.0022, .003, hh-.004); face('tissue', .0011, False, -w+.006, w+.0022, .003, hh-.004); p.lathe('vinyl', [(.1508, 0), (.1510, .0005), (.1508, .0010), (.10, .0010)], (.0075, .0006, .1560), R90, 90)
    for v in p.bm.verts: v.co.y -= bow(v.co.x, v.co.z)
    return p
def lounge_chair(name='lounge_chair'):
    """Danish easy chair: shaped walnut frame, webbing, buttoned leather cushions"""
    p = Prop(name); r = math.radians; L = 'leather'; W_ = 'walnut'
    puffbox(p, L, (.575, .615, .135), (0, -.022, .3565), (r(-4.57), 0, 0), .026, .034, .0038, 3, piping=L, flat=True); puffbox(p, L, (.575, .59, .125), (0, .290, .6740), (r(70), 0, 0), .028, .048, .0030, 5, tuft=[(x*.36, z) for x in (-1, 0, 1) for z in (-.30, .36)], piping=L)
    for s in (-1, 1):
        X = s*.335; fl = spl([V((X, -.345, 0)), V((X, -.335, .15)), V((X, -.320, .32)), V((X, -.300, .545))], 8); sweep(p, W_, fl, [.0125+.006*sm01(i/(len(fl)-1), 0, .6) for i in range(len(fl))], [.0120+.009*math.sin(PI*min(1, i/(len(fl)-1)*.9+.1)) for i in range(len(fl))])
        bl = spl([V((X, .445, 0)), V((X, .360, .16)), V((X, .305, .32)), V((X, .318, .56)), V((X, .395, .80)), V((X, .440, .93))], 8); sweep(p, W_, bl, [.0125+.006*math.sin(PI*i/(len(bl)-1)) for i in range(len(bl))], [.0120+.012*math.sin(PI*i/(len(bl)-1))**.8 for i in range(len(bl))])
        ar = spl([V((X, -.385, .556)), V((X, -.30, .566)), V((X, -.12, .574)), V((X, .10, .570)), V((X, .325, .562))], 8); k = len(ar)-1; sweep(p, W_, ar, [(.016+.024*sm01(i/k, 0, .16))*(1-.45*sm01(i/k, .35, 1)) for i in range(k+1)], [.0095+.0045*sm01(i/k, 0, .3) for i in range(k+1)], e=2.4)
        sweep(p, W_, [V((X, -.325, .300))+(V((X, .315, .246))-V((X, -.325, .300)))*t for t in [i/8 for i in range(9)]], .0115, .0235, e=4)
        for c_, rr in ((V((X+s*.0116, -.318, .3)), 0), (V((X+s*.0116, .309, .246)), 0)): p.cyl('brass', .0055, .0028, c_+V((s*.006, 0, 0)), rot=(0, s*PI/2, 0), n=20, bevel=.0008)
        p.lathe('blackmatte', [(.011, 0), (.012, .001), (.012, .004)], (X, -.345, 0), n=18); p.lathe('blackmatte', [(.011, 0), (.012, .001), (.012, .004)], (X, .445, 0), n=18); p.torus('seam', .0170, .0006, (X, -.302, .5535), n=24, k=5); p.torus('seam', .0190, .0006, (X, .318, .5535), n=24, k=5)
    for y, z in ((-.300, .288), (.300, .240)): sweep(p, W_, [(x, y, z) for x in [-.325+.65*i/8 for i in range(9)]], .0105, .024, (0, 1, 0), e=4)
    for z, y in ((.60, .345), (.735, .386), (.870, .432)): sweep(p, W_, [(x, y+.020*(1-(x/.33)**2), z) for x in [-.328+.656*i/16 for i in range(17)]], .0085, [.016+.010*math.sin(PI*i/16) for i in range(17)], (0, 1, 0), e=3)
    for i in range(6):      # rubber webbing pulled over both rails
        x = -.25+i*.10; sweep(p, 'webbing', spl([V((x, -.3135, .268)), V((x, -.3135, .300)), V((x, -.3085, .3128)), V((x, -.296, .3134)), V((x, -.15, .3010)), V((x, 0, .2885)), V((x, .15, .2765)), V((x, .296, .2654)), V((x, .3085, .2634)), V((x, .3135, .254)), V((x, .3135, .222))], 5), .026, .0013, (1, 0, 0), 12, 6)
    return p
def side_table(name='side_table'):
    p = Prop(name); p.lathe('darkstone2', [(.2215, 0), (.2235, .0006), (.225, .0026), (.225, .0184), (.2235, .0204), (.2215, .0212), (0, .0212)], (0, 0, .4605), n=80, grain='x'); p.lathe('brass', [(.090, .4560), (.0905, .4565), (.0905, .4605)], n=64); p.cyl('brass', .0165, .440, (0, 0, .018), n=36, bevel=.0005)
    for z, r_ in ((.0162, .0330), (.4480, .0300)): p.lathe('brass', [(.0168, .010 if z < .1 else -.004), (.0190, .0092 if z < .1 else -.003), (r_*.8, .0030), (r_, 0)], (0, 0, z), n=48, cap=False)
    p.lathe('sole', [(.145, 0), (.147, .0020)], n=64); p.lathe('brass', [(.1480, .0020), (.1500, .0032), (.1500, .0090), (.1480, .0112), (.1440, .0122), (.090, .0146), (.030, .0165), (0, .0165)], n=80, cap=False)
    if H(): [p.torus('seam', .0905+.0*i, .00025, (0, 0, .4605), n=60, k=5) for i in range(1)]; [p.torus('bronze', r_, .00018, (0, 0, .0123+(.144-r_)*.0445), n=70, k=4) for r_ in [.050+.0055*i for i in range(17)]]; [screw(p, (.065*math.cos(a), .065*math.sin(a), .4560), (PI, 0, 0), .003) for a in (.5, 2.6, 4.7)]
    return p
def track_head(name='track_head', tilt=32):
    """track spotlight: latched adapter, yoke with pivot screw, finned body, recessed lens and honeycomb. Origin at the track, aims -Z tilted to -Y"""
    p = Prop(name); M_ = 'blackmatte'; p.box(M_, (.033, .104, .026), (0, 0, -.017), bevel=.0022); p.box('seam', (.0334, .1044, .0007), (0, 0, -.0125), bevel=0); p.box('copper', (.020, .012, .006), (0, -.032, -.002), bevel=.001); p.box('copper', (.020, .012, .006), (0, .032, -.002), bevel=.001); p.box(M_, (.0045, .020, .0075), (.0185, -.030, -.0165), bevel=.0012); [screw(p, (.0166, y, -.0210), (0, PI/2, 0), .0022, 'silver') for y in (.036, .004)]; text(p, 'whiteprint', '15 W   24 DEG', .0064, (-.0166, .002, -.0205), (PI/2, 0, -PI/2), .0001) if H() else 0
    p.lathe(M_, [(.0125, -.030), (.0125, -.0335), (.0085, -.0345), (.0085, -.0440), (.0130, -.0450), (.0130, -.0490)], n=36); c = V((0, 0, -.118)); a = math.radians(-tilt); R = Euler((a, 0, 0)).to_matrix(); f = lambda z, x=0, y=0: c+R @ V((x, y, z))
    yk = spl([V((-.0415, 0, -.118)), V((-.0415, 0, -.088)), V((-.0385, 0, -.0600)), V((-.026, 0, -.0505)), V((0, 0, -.0500)), V((.026, 0, -.0505)), V((.0385, 0, -.0600)), V((.0415, 0, -.088)), V((.0415, 0, -.118))], 6); sweep(p, M_, yk, .0085, .0015, (0, 1, 0), 14, 6)
    for s in (-1, 1): p.cyl(M_, .0095, .0031, (s*.0400, 0, -.118), (0, s*PI/2, 0), 28, .0006); p.cyl('silver', .0062, .0034, (s*.0430, 0, -.118), (0, s*PI/2, 0), 28, .0008); p.box('seam', (.0006, .0012, .0075), (s*.0465, 0, -.118), bevel=0); p.cyl('silver', .0062, .0010, (s*.0375, 0, -.118), (0, s*PI/2, 0), 22, .0002)
    b = [(.0300, .0760), (.0335, .0752), (.0345, .0740)]; z = .0700
    for i in range(6): b += [(.0345, z), (.0285, z-.0004), (.0285, z-.0030), (.0345, z-.0034)]; z -= .0060
    b += [(.0345, .0282), (.0340, .0276), (.0340, .0268), (.0350, .0262), (.0360, -.0610), (.0360, -.0640), (.0352, -.0648), (.0352, -.0662), (.0365, -.0668), (.0365, -.0790), (.0355, -.0798), (.0335, -.0798), (.0325, -.0780), (.0318, -.0560)]
    p.lathe(M_, b, c, (a, 0, 0), 64, cap=False); p.cyl(M_, .0305, .0012, f(.0750), (a, 0, 0), 48, .0003); p.lathe('reflector', [(.0316, -.0560), (.0290, -.0470), (.0230, -.0360), (.0165, -.0300)], c, (a, 0, 0), 48, cap=False); p.lathe('lampface', [(.0312, -.0530), (.0150, -.0545), (0, -.0548)], c, (a, 0, 0), 24, cap=False); [screw(p, f(.0762, .020*math.cos(t), .020*math.sin(t)), (a, 0, 0), .0018) for t in (.5, 2.6, 4.7)]
    if H():
        for q in range(3):
            for i in range(-4, 5): o = i*.0074; L_ = math.sqrt(max(0, .0316**2-o*o)); t = q*PI/3; p.box('seam' if 0 else 'blacksteel', (2*L_, .0005, .0040), f(-.0600, -math.sin(t)*o, math.cos(t)*o), rot=(Euler((a, 0, 0)).to_matrix() @ Euler((0, 0, t)).to_matrix()).to_euler(), bevel=0)
    p.tube('grille', spl([V((0, .012, -.030)), V((0, .030, -.046)), V((0, .040, -.066)), f(.0770)]), .0021, 10); return p
def leaf3(p, at, d, L, wd=.34, droop=.34, roll=0., wave=.0, seed=0, pet=.0, n=20, k=8, m='leaf', shape=.65):
    """leaf with a midrib fold, quilting between side veins, wavy margin and a petiole"""
    if K.GEO and not K.HI: n, k = (5, 2) if L < .16 else (8, 4)
    at = V(at); d = V(d).normalized(); up0 = V((0, 0, 1)); s = d.cross(up0); s = (s if s.length > .05 else V((1, 0, 0))).normalized(); s = (s+V((0, 0, roll))).normalized(); u = s.cross(d).normalized()
    if pet and K.GEO and not K.HI and L < .16: at = at+d*pet
    elif pet: e = at+d*pet+u*pet*.15; p.tube('stem', [at, at+d*pet*.5+u*pet*.14, e], [.0030, .0022, .0019], 7); at = e
    bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); G = []
    for i in range(n+1):
        t = i/n; w = L*wd*(math.sin(PI*min(1, t*.95+.03))**shape)*(.80+.35*t)*(1-sm01(t, .93, 1.02)*.9); c = at+d*L*(t-.10*droop*t*t)+u*(-droop*L*t*t); row = []
        for j in range(k+1):
            q = j/k*2-1; z = abs(q)*w*.30-.055*w*abs(math.sin(PI*(t*8-abs(q)*.9)))*(1-abs(q)**4)-.05*w*math.exp(-(q/.16)**2)+wave*w*math.sin(t*15+seed+q)*q*q; row.append((bm.verts.new(c+s*w*q*(1-.05*abs(q))+u*z), (q*.5+.5, t)))
        G.append(row)
    for a, b in zip(G, G[1:]):
        for j in range(k):
            f = bm.faces.new([a[j][0], a[j+1][0], b[j+1][0], b[j][0]])
            for lp, uv in zip(f.loops, (a[j][1], a[j+1][1], b[j+1][1], b[j][1])): lp[l].uv = uv
    p.add(bm, m, fix=False)
def soilbed(p, R_, z, seed=1, n=70, chunk='bark'):
    from mathutils import noise as nz; rr = random.Random(seed); bm = bmesh.new(); k = 48; rings = []
    for i in range(15): r = R_*i/14; rings.append([bm.verts.new((r*math.cos(a), r*math.sin(a), z+.012*nz.noise(V((r*math.cos(a)*22, r*math.sin(a)*22, seed)))+.005*nz.noise(V((r*math.cos(a)*90, r*math.sin(a)*90, seed)))+.010*(1-i/14))) for a in [2*PI*j/k for j in range(k)]] if i else [bm.verts.new((0, 0, z+.010))])
    for a, b in zip(rings, rings[1:]): [bm.faces.new([a[0], b[j], b[(j+1) % k]] if len(a) == 1 else [a[j], a[(j+1) % k], b[(j+1) % k], b[j]]) for j in range(k)]
    p.add(bm, 'soil')
    for i in range(n): a, r = rr.random()*6.28, rr.random()**.5*R_*.95; s = rr.uniform(.006, .016); p.box(chunk, (s*1.6, s, s*.6), (r*math.cos(a), r*math.sin(a), z+.013), rot=(rr.uniform(-.5, .5), rr.uniform(-.5, .5), rr.random()*6), bevel=s*.25)
def plant(name='plant', h=1.5, n=17, seed=3, pot='ceramic'):
    """fiddle-leaf fig in a glazed pot with saucer"""
    if not H(): return S0.plant(name, h, n, seed, pot)
    R = random.Random(seed); p = Prop(name); p.lathe('rawclay', [(.150, 0), (.172, .002), (.186, .018), (.182, .020), (.168, .008), (0, .008)], n=60, cap=False); p.lathe(pot, [(.128, .010), (.134, .012), (.142, .030), (.187, .325), (.190, .335), (.190, .352), (.187, .358), (.181, .360), (.176, .356), (.172, .300)], n=72, cap=False); p.torus(pot, .1885, .0022, (0, 0, .322), n=72, k=8); soilbed(p, .172, .318, seed)
    for k in range(3):
        q = V((.035*math.cos(k*2.1), .035*math.sin(k*2.1), .315)); pts = [q.copy()]; dr = V((math.cos(k*2.1)*.16, math.sin(k*2.1)*.16, 1))
        for i in range(8): dr += V((R.uniform(-.08, .08), R.uniform(-.08, .08), 0)); q = q+dr.normalized()*(h-.45)/8*R.uniform(.85, 1.1)*(1-.12*k); pts.append(q.copy())
        fine = spl(pts, 5); F_ = len(fine)-1; rd = [(.0135*(1-i/F_*.62))*(1+(.14 if i % 4 == 0 else 0)) for i in range(F_+1)]; p.tube('bark', fine, rd, 10); leafs = n+5
        for i in range(leafs): t = min(1, .26+.74*i/(leafs-1)+R.uniform(-.05, .04))*F_; j = min(F_-1, int(t)); c = fine[j].lerp(fine[j+1], t-j); a = i*2.4+k+R.uniform(-.7, .7); y = i/(leafs-1); leaf3(p, c, (math.cos(a), math.sin(a), R.uniform(-.25, .85)+.9*sm01(y, .75, 1)), R.uniform(.13, .31)*(1-.45*sm01(y, .8, 1)), R.uniform(.25, .36), R.uniform(.10, .80), R.uniform(-.6, .6), R.uniform(.05, .17), i, R.uniform(.02, .07), m='leaflt' if R.random() < .30 else 'leaf')
        leaf3(p, fine[-1], (.1*math.cos(k), .1*math.sin(k), 1), .11, .11, .05, 0, .02, k, 0); p.lathe('stem', [(.0050, 0), (.0058, .012), (.0028, .040), (0, .052)], fine[-1], (.15, .1, 0), 10)
    return p
def terminal(name='terminal'):
    """countertop till: tablet on a hinged stand with a card reader"""
    p = Prop(name); slab(p, 'alu', .170, .130, .014, .0070, (0, .03, .0012), ch=.0010); slab(p, 'sole', .164, .124, .012, .0014, (0, .03, 0), ch=.0003); sweep(p, 'alu', spl([V((0, .070, .008)), V((0, .074, .060)), V((0, .060, .120)), V((0, .034, .165))], 8), .030, .0045, (1, 0, 0), 20, 6); t = -.35; T = Euler((t, 0, 0)).to_matrix(); c = V((0, 0, .190)); q = lambda x, y, z: c+T @ V((x, y, z)); rt = (PI/2+t, 0, 0)
    p.cyl('silver', .0075, .070, (-.035, .030, .170), (0, PI/2, 0), 28, .0008); p.box('blackmatte', (.085, .010, .050), q(0, .0130, -.010), rot=(t, 0, 0), bevel=.003); slab(p, 'whitegloss', .304, .206, .012, .0095, q(0, .0095, 0), rt, ch=.0024); slab(p, 'seam', .3025, .2045, .0115, .0006, q(0, .0004, 0), rt, ch=.0001); slab(p, 'blackgloss', .3030, .2050, .0118, .0030, q(0, 0, 0), rt, ch=.0007)
    def pic(m, w, h, at, rot): bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); f = bm.faces.new([bm.verts.new((x*w/2, y*h/2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); [setattr(a[l], 'uv', b) for a, b in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1)))]; p.add(bm, m, at, rot, smooth=False, fix=False)
    pic('pos', .276, .1725, q(0, -.0032, 0), rt); p.cyl('seam', .0018, .0002, q(0, -.0030, .0945), rt, 16, 0); p.cyl('lens', .0012, .0003, q(0, -.0031, .0945), rt, 12, 0); p.tube('grille', spl([q(.05, .0100, -.085), V((.055, .060, .070)), V((.060, .110, .020)), V((.090, .135, .0028)), V((.170, .140, .0028)), V((.235, .120, .0060)), V((.250, .078, .0210)), V((.250, .050, .0262))]), .0022, 10); p.box('blackmatte', (.011, .016, .0065), (.250, .0555, .0258), rot=(.35, 0, 0), bevel=.0016)
    # card reader: body shell in two halves, sloped top
    o = V((.25, -.03, 0)); k = .12; U = Euler((k, 0, 0)).to_matrix(); g = lambda x, y, z: o+V((0, 0, .017))+U @ V((x, y, z)); ry = (k, 0, 0); slab(p, 'blackmatte', .078, .160, .012, .0110, g(0, 0, -.0060), ry, ch=.0022); slab(p, 'seam', .0765, .1585, .0115, .0008, g(0, 0, .0048), ry, ch=.0001); slab(p, 'blackmatte', .078, .160, .012, .0085, g(0, 0, .0055), ry, ch=.0026); zt = .0141; slab(p, 'blackgloss', .066, .060, .004, .0005, g(0, .040, zt-.0001), ry, ch=.0001); pic('halo' if 0 else 'screen', .056, .043, g(0, .042, zt+.0006), ry)
    if H():
        text(p, 'blackprint', '$1,276.00', .0088, g(0, .047, zt+.0008), ry, .0001); text(p, 'blackprint', 'Insert, swipe or tap', .0042, g(0, .034, zt+.0008), ry, .0001)
        for i in range(4): p.tube('whiteprint', [g(.0235+(.0016+i*.0018)*math.cos(a), .0655+(.0016+i*.0018)*math.sin(a), zt+.0006) for a in [-.7+.14*j for j in range(11)]], .00028, 5)
    for i, s in enumerate(('1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#')): x, y = (i % 3-1)*.0195, -.008-(i//3)*.0125; slab(p, 'seam', .0174, .0100, .0026, .0003, g(x, y, zt-.0001), ry, ch=0.00005); slab(p, 'rubber', .0165, .0092, .0024, .0019, g(x, y, zt), ry, ch=.0006); text(p, 'whiteprint', s, .0062, g(x, y, zt+.0020), ry, .0001) if H() else 0
    for i, (m, s) in enumerate((('redprint', 'X'), ('goldfoil', '<'), ('greengloss', 'O'))): x = (i-1)*.0195; slab(p, m, .0168, .0092, .0024, .0019, g(x, -.0600, zt), ry, ch=.0006); text(p, 'whiteprint', s, .0058, g(x, -.0600, zt+.0020), ry, .0001) if H() else 0
    p.box('seam', (.056, .003, .0022), g(0, -.0795, .0010), rot=ry, bevel=0); p.box('silver', (.060, .0012, .0008), g(0, -.0800, .0030), rot=ry, bevel=.0002); return p
def small_things():
    from mathutils import noise as nz; b = Prop('bag'); W_, D_, H_ = .120, .055, .300        # open paper bag with gussets
    def sheet(m, fn, nu, nv, both=.0004):
        bm = bmesh.new(); G = [[bm.verts.new(fn(i/nu, j/nv)) for i in range(nu+1)] for j in range(nv+1)]; [bm.faces.new([G[j][i], G[j][i+1], G[j+1][i+1], G[j+1][i]]) for j in range(nv) for i in range(nu)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ex = bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=both); b.add(bm, m)
    for s in (-1, 1):
        sheet('kraft', lambda u, v, s=s: V(((u*2-1)*W_, s*(D_+.0045*math.sin(PI*u)*math.sin(PI*min(1, v*1.1))*(1 if s < 0 else .7)+.0012*nz.noise(V((u*5, v*7, s*4)))*math.sin(PI*u)), v*H_)), 24, 30)
        sheet('kraft', lambda u, v, s=s: V((s*(W_-(.020*sm01(v, .22, 1)*(1-abs(u*2-1)))), (u*2-1)*D_, v*H_)), 2, 30); sheet('kraft', lambda u, v, s=s: V(((u*2-1)*(W_-.001), s*(D_-.0012+.0036*math.sin(PI*u)*.4), H_-.040+v*.0405)), 20, 4)
        y = s*(D_-.0042)       # twisted-paper handles, glued inside under a paper patch
        q = [V((-.046, y, H_-.055)), V((-.046, y, H_-.020)), V((-.0458, y, H_+.030)), V((-.0445, y-s*.001, H_+.066)), V((-.036, y-s*.003, H_+.084)), V((-.020, y-s*.004, H_+.090)), V((0, y-s*.004, H_+.0915)), V((.020, y-s*.004, H_+.090)), V((.036, y-s*.003, H_+.084)), V((.0445, y-s*.001, H_+.066)), V((.0458, y, H_+.030)), V((.046, y, H_-.020)), V((.046, y, H_-.055))]
        rope(b, 'kraftcord', spl(q, 30), .0025, .030, 3); b.box('kraft', (.125, .0006, .036), (0, y-s*.0030, H_-.030), bevel=0)
    b.b2('kraft', (-W_+.001, -D_+.001, .0), (W_-.001, D_-.001, .0012), bevel=0); b.tube('seam', [(-W_+.001+u*(2*W_-.002), -D_-.0045*math.sin(PI*u)*math.sin(PI*.05/.3*1.1)-.0008, .050) for u in [i/24 for i in range(25)]], .00030, 4)
    if H():
        text(b, 'blackprint', 'SIDE B', .036, (0, -D_-.0053, .165), R90, .0002, space=1.05); text(b, 'blackprint', 'AUDIO  +  RECORDS', .0085, (0, -D_-.0053, .138), R90, .0002, space=1.15); rr = random.Random(4)
        rd_ = lambda q, f, s_: 1-2*abs(nz.noise(V((q.x*f, q.y*f, s_))))
        for s_ in (1, 2):      # two crumpled tissue sheets
            def tis(u, v, s_=s_):      # soft folds: broad lobes with a few sharp creases, edges tucked down into the bag
                q = V(((u*2-1)*(W_-.030), (v*2-1)*(D_-.010), 0)); e = min(1, 5*min(u, 1-u))*min(1, 4*min(v, 1-v)); e = e*e*(3-2*e); w = V((nz.noise(V((q.x*9, q.y*9, s_*4))), nz.noise(V((q.x*9, q.y*9, s_*4+7))), 0))*.03
                tr = lambda x: abs(x % 2-1); FR = random.Random(40+s_); c = .15+sum(A_*tr((q.x*math.cos(t_)+q.y*math.sin(t_)+w.x*.35)*f_+o_) for A_, f_, t_, o_ in [(.62, 26, FR.uniform(0, 3.1), FR.random()), (.50, 34, FR.uniform(0, 3.1), FR.random()), (.34, 52, FR.uniform(0, 3.1), FR.random()), (.20, 88, FR.uniform(0, 3.1), FR.random())]); return V((q.x+.10*w.x*e, q.y+.10*w.y*e, H_-.056+.012*s_+e*.040*max(0, c)))
            sheet('tissue', tis, 120, 60, .0002)
    k = Prop('books'); z = 0; G_ = (('bookcloth', .300, .235, .026, 'MODERN SOUND ROOMS'), ('bookpaper', .275, .215, .020, 'TUBES AND TRANSISTORS'), ('bookleather', .245, .180, .024, 'THE LISTENING BOOK'))
    for i, (c, w, d, t, ti) in enumerate(G_):
        a = (0.06, -.05, .16)[i]; T = lambda x, y, q: V((x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a), q)); rt = (0, 0, a); bt = .0028; b0 = -d/2      # spine faces -Y
        for q in (0, bt+t): k.box(c, (w, d-.011, bt), T(0, .0055, z+q+bt/2), rot=rt, bevel=.0008)
        bm = bmesh.new(); pr = [(b0+.0105, 0), (b0+.0070, .0009), (b0+.0035, .0002)]+[(b0+.0030-.0062*math.sin(PI*j/10), (t+2*bt)*(.02+.96*j/10)) for j in range(1, 10)]+[(b0+.0035, t+2*bt-.0002), (b0+.0070, t+2*bt-.0009), (b0+.0105, t+2*bt)]; A = [[bm.verts.new((x, y, q)) for y, q in pr] for x in (-w/2, w/2)]; [bm.faces.new([A[0][j], A[1][j], A[1][j+1], A[0][j+1]]) for j in range(len(pr)-1)]; B = [[bm.verts.new((x, y+.0022, min(t+2*bt-.0012, max(.0012, q)))) for y, q in pr] for x in (-w/2, w/2)]; [bm.faces.new([B[0][j+1], B[1][j+1], B[1][j], B[0][j]]) for j in range(len(pr)-1)]; [bm.faces.new([A[e][j], A[e][j+1], B[e][j+1], B[e][j]]) for e in (0, 1) for j in range(len(pr)-1)]; k.add(bm, c, (0, 0, z), rt, grain='x')
        sh = 26 if H() else 1       # pages in gathered sections
        for j in range(sh): jj = (j % 4)*.00022; cv = .0016*math.sin(PI*(j+.5)/sh); k.box('pages', (w-.0065-jj*2, d-.0105-cv-jj, t/sh*.94), T(0, .0005-cv/2, z+bt+t*(j+.5)/sh), rot=rt, bevel=0)
        for e in (-1, 1): k.tube('redprint', [T(e*(w/2-.0036), b0+.0035-.004*math.sin(PI*j/8), z+bt+t*j/8) for j in range(9)], .0011, 7)
        if H(): text(k, 'goldfoil' if c != 'bookpaper' else 'blackprint', ti, .0095, T(0, b0-.0034, z+bt+t/2), (PI/2, 0, a), .0002, space=1.12)
        if i == 2 and H(): text(k, 'goldfoil', 'THE', .012, T(0, .030, z+t+2*bt), rt, .0002); text(k, 'goldfoil', 'LISTENING BOOK', .016, T(0, .008, z+t+2*bt), rt, .0002, space=1.08)
        z += t+2*bt+.0004
    m = Prop('mug'); m.lathe('rawclay', [(.0265, .0016), (.0270, 0), (.0300, 0), (.0306, .0018)], n=60, cap=False); m.lathe('glaze', [(.0306, .0018), (.0350, .0034), (.0382, .0085), (.0395, .0160), (.0402, .0500), (.0404, .0925), (.0400, .0945), (.0390, .0952), (.0379, .0945), (.0374, .0925), (.0368, .0500), (.0362, .0150), (.0330, .0080), (0, .0068)], n=72, cap=False)
    hp = spl([V((.0406, 0, .0785)), V((.0455, 0, .0796)), V((.0560, 0, .0785)), V((.0665, 0, .0660)), V((.0670, 0, .0480)), V((.0590, 0, .0310)), V((.0480, 0, .0245)), V((.0404, 0, .0232))], 16); k_ = len(hp)-1; fl = lambda i: 1+.55*(1-sm01(min(i, k_-i)/k_, 0, .12)); sweep(m, 'glaze', hp, [.0060*fl(i) for i in range(k_+1)], [.0038*fl(i) for i in range(k_+1)], (0, 1, 0), 24, 2.2, .1); m.lathe('coffee', [(.0371, .0792), (.0362, .0782), (.0340, .0779), (0, .0779)], n=60, cap=False)
    # plain glaze, no logo (Mike, round 1)

# ---------------------------------------------------------------- lobby
sph = L0.sphere_prof
def bulb_string(pts, drop=.0, r=.075, step=.34, top=None):
    """bronze channel rail with couplers, turned sockets, hand-blown frosted globes and aircraft cable"""
    if not H(): return L0.bulb_string(pts, drop, r, step, top)
    p = Prop('bulb_string'); path = spl([V(q) for q in pts], 3); sweep(p, 'darkbronze', path, .0160, .0110, (0, 0, 1), 20, 5); d = 0; out = []; i = 0
    for a, b in zip(path, path[1:]):
        L = (b-a).length; t = (b-a).normalized(); rz = math.atan2(t.y, t.x)
        while d < L:
            q = a.lerp(b, d/L); p.box('bronze', (.050, .026, .037), q, rot=(0, 0, rz), bevel=.0022); [screw(p, q+V((-math.sin(rz)*.0131, math.cos(rz)*.0131, 0))*1+V((math.cos(rz), math.sin(rz), 0))*w*.016, (-PI/2, 0, rz), .0028) for w in (-1, 1)]
            p.lathe('brass', [(.0085, -.017), (.0085, -.026), (.0175, -.0285), (.0195, -.031), (.0195, -.0400), (.0180, -.0410), (.0180, -.0425), (.0195, -.0435), (.0195, -.0560), (.0240, -.0600), (.0315, -.0660), (.0330, -.0690), (.0330, -.0800), (.0318, -.0815)], q, n=32, cap=False); [p.torus('seam', .0197, .0004, q+V((0, 0, -.0455-.0022*w)), n=28, k=5) for w in range(5)]
            g = [(.0300, -.0790), (.0300, -.0830)]+[(r*math.sin(u), -.0830-r*.90-r*math.cos(u)*1.0) for u in [PI-.42-(PI-.42)*j/18 for j in range(18)]]; g = [(x, z) for x, z in g]; c = q+V((0, 0, -.0810-r*.92)); pr = [(r*math.sin(u), r*math.cos(u)) for u in [.40+(PI-.40)*j/22 for j in range(22)]]+[(0, -r)]; p.lathe('globeclear' if K.HI else 'globe', pr, c, n=40, cap=False); K.HI and p.lathe('bulbglass', [(0, .030), (.010, .028), (.017, .012), (.0185, 0), (.0165, -.012), (.009, -.021), (0, -.0235)], c, n=24, cap=False); p.cyl('brass', .0105, .030, c+V((0, 0, .026)), n=20); [p.tube('filament', [c+V((.0085*math.cos(u_+.0)*1.0, .0085*math.sin(u_), .016)), c+V((.0105*math.cos(u_+.25), .0105*math.sin(u_+.25), -.012)), c+V((.0060*math.cos(u_+.5), .0060*math.sin(u_+.5), -.016)), c+V((.0085*math.cos(u_+.75), .0085*math.sin(u_+.75), .016))], .0011, 6) for u_ in [2*PI*w/4 for w in range(4)]] if K.HI else 0; p.tube('silver', [c+V((0, 0, .024)), c+V((0, 0, -.006))], .0016, 8); out.append(c)
            if i % 3 == 0 and top: p.tube('silver', [q+V((0, 0, .016)), V((q.x, q.y, top))], .0012, 7); p.lathe('silver', [(.0055, .0180), (.0055, .034), (.0040, .038), (.0016, .044)], q, n=20); [screw(p, q+V((.0055, 0, .027)), (0, PI/2, 0), .0012)]
            i += 1; d += step
        d -= L
    return p, out
def reception_desk(name='desk', w=4.2):
    """fluted bronze front on a recessed plinth, stone transaction top with mitred apron, light slot, service side"""
    if not H(): return L0.reception_desk(name, w)
    p = Prop(name, 'atlas'); d = .85; p.box('blacksteel', (w-.12, d-.14, .095), (0, .02, .0475), bevel=.002); p.box('silver', (w-.118, d-.138, .004), (0, .02, .004), bevel=.0005); p.box('darkbronze', (w-.03, d-.075, .90), (0, .012, .555), bevel=.003); n = int((w-.05)/.030); y = -d/2+.032; r = .0118
    for i in range(n): x = -w/2+.025+i*(w-.05)/(n-1); p.lathe('bronzeflute', [(r-.0008, .1085), (r, .1093), (r, .9920), (r-.0008, .9928)], (x, y, 0), n=14, cap=True)
    for s in (-1, 1): [p.lathe('bronzeflute', [(r-.0008, .1085), (r, .1093), (r, .9920), (r-.0008, .9928)], (s*(w/2-.006), -d/2+.055+i*.0300, 0), n=14) for i in range(26)]
    for s in (-1, 1): sweep(p, 'bronze', [(s*(w/2-.010), y+.004, .1085+.8843*j/4) for j in range(5)], .0125, .0125, (1, 0, 0), 20, 2.2)
    p.b2('bronze', (-w/2+.010, y-.011, .0985), (w/2-.010, y+.03, .1080), bevel=.001); p.b2('led', (-w/2+.05, y+.012, .0955), (w/2-.05, y+.022, .0984), bevel=0); p.b2('seam', (-w/2+.02, y-.002, .9935), (w/2-.02, .395, 1.0060), bevel=0); p.b2('led', (-w/2+.05, y+.006, .9990), (w/2-.05, y+.010, 1.0030), bevel=0)
    zt = 1.006; jx = .70     # top: two slabs with a tight joint, 60 mm apron
    for a, b in ((-w/2-.030, jx-.0008), (jx+.0008, w/2+.030)): p.b2('darkstone', (a, -d/2-.040, zt), (b, .010, zt+.030), bevel=.0025, grain='x'); p.b2('darkstone', (a, -d/2-.040, zt-.0302), (b, -d/2-.010, zt-.0004), bevel=.0018, grain='x')
    p.b2('darkstone', (-w/2+.05, .02, .735), (w/2-.05, .490, .765), bevel=.0025, grain='x'); p.b2('walnut', (-w/2+.05, .010, .765), (w/2-.05, .028, zt), bevel=.001, grain='x')
    for i in range(6): x = -w/2+.35+i*.70; p.b2('walnut', (x-.345, .386, .125), (x+.345, .404, .425), bevel=.0015, grain='x'); p.b2('walnut', (x-.345, .386, .430), (x+.345, .404, .725), bevel=.0015, grain='x'); [p.b2('brass', (x-.06, .404, z), (x+.06, .416, z+.006), bevel=.001) for z in (.405, .705)]
    for x in (-1.2, .2, 1.3): p.lathe('blackmatte', [(.030, 0), (.030, .0015), (.0285, .0022), (.0240, .0022), (.0240, .0008), (0, .0008)], (x, .40, .765), n=32, cap=False)
    slab(p, 'brass', .50, .085, .002, .0035, (-w/2+.62, y-.0122, .600), R90, ch=.0006); text(p, 'blackprint', '25 BROAD', .040, (-w/2+.62, y-.0158, .600), R90, .0003, space=1.2); return p
def cable(p, m, pts, r, boot=None):
    """a cord through the given points, with a strain relief at the start"""
    q = spl([V(a) for a in pts], 12); p.tube(m, q, r, 10)
    if boot: d = (q[3]-q[0]).normalized(); p.tube(boot, [q[0], q[0]+d*.008, q[0]+d*.018, q[0]+d*.024], [r*2.2, r*2.1, r*1.5, r*1.1], 12)
def monitor(name='monitor'):
    """visitor desk computer: display on a lift stand, small PC, keyboard, mouse, and every cable run to a desk grommet"""
    p = Prop(name); z = .345; hi = H()
    # stand: weighted foot, slotted column with a lift carriage, tilt hinge
    slab(p, 'alu', .245, .190, .014, .0060, (0, .020, .0012), ch=.0010); slab(p, 'sole', .238, .184, .012, .0014, (0, .020, 0), ch=.0003)
    slab(p, 'alu', .052, .330, .006, .0150, (0, .0830, .1720), R90, ch=.0012); slab(p, 'seam', .0070, .190, .0030, .0012, (0, .0680, .2150), R90, ch=.0002); slab(p, 'alu', .070, .046, .004, .0050, (0, .0830, .0072), ch=.0010)
    p.lathe('blackmatte', [(.0200, 0), (.0190, .0008), (.0150, .0008), (.0150, -.0100)], (0, .0670, .0950), R90, 32, cap=False); p.box('blackmatte', (.062, .0160, .058), (0, .0570, z-.020), bevel=.004); p.cyl('silver', .0095, .086, (-.043, .0560, z-.020), (0, PI/2, 0), 28, .0012)
    slab(p, 'blackmatte', .100, .100, .008, .0050, (0, .0480, z-.020), R90, ch=.0010)
    if hi: [screw(p, (x, .0482, z-.020+q), (-PI/2, 0, 0), .0032) for x in (-.040, .040) for q in (-.040, .040)]
    # display: aluminium rim, glass front with a printed black border, vented rear shell, port bay, control stick
    slab(p, 'plastic_dk', .612, .358, .008, .0100, (0, .0100, z), R90, ch=.0030); slab(p, 'plastic_dk', .400, .220, .024, .0200, (0, .0290, z-.020), R90, ch=.0080); slab(p, 'alu', .614, .360, .008, .0070, (0, .0020, z), R90, ch=.0009); slab(p, 'seam', .6095, .3555, .0062, .0002, (0, -.0050, z), R90, ch=.0001); slab(p, 'blackgloss', .6075, .3535, .0055, .0011, (0, -.0050, z), R90, ch=.0003); panel(p, 'deskscreen' if hi else 'screen', .592, .333, (0, -.00625, z+.0040)); p.cyl('indicator', .0009, .0002, (.285, -.0061, z-.1705), R90, 10, 0); label(p, 'SIDE B', (0, -.0062, z-.1700), .0040)
    if hi:
        p.lathe('blackmatte', [(.0034, .0001), (.0026, .0003)], (0, -.0061, z+.1730), R90, 28, cap=False); p.lathe('lens', [(.0026, .0003), (.0016, .0009), (0, .0011)], (0, -.0061, z+.1730), R90, 24, cap=False); p.lathe('blackgloss', [(.0014, .0002), (0, .0003)], (0, -.0061, z+.1730), R90, 20, cap=False); p.cyl('seam', .0006, .0002, (.009, -.0061, z+.1730), R90, 8, 0); p.cyl('seam', .0006, .0002, (-.009, -.0061, z+.1730), R90, 8, 0)
        [p.box('seam', (.0070, .0016, .0016), (-.17+i*.0100, .0290, z+.0720+j*.0055), bevel=0) for i in range(35) for j in range(3)]
    # small PC: ribbed aluminium case, ports, power light
    px, py = -.235, .030; slab(p, 'sole', .120, .120, .016, .0030, (px, py, 0), ch=.0004); slab(p, 'alu', .130, .130, .020, .0400, (px, py, .0030), ch=.0016, n=14); slab(p, 'blackgloss', .104, .104, .012, .0004, (px, py, .0429), ch=.0001)
    if hi:
        text(p, 'silver', 'SIDE B', .0090, (px, py, .0434), (0, 0, 0), .0002); fy = py-.0650; p.lathe('silver', [(.0042, 0), (.0042, .0006), (.0034, .0010), (0, .0008)], (px+.043, fy, .0240), R90, 28, cap=False); p.cyl('indicator', .0007, .0003, (px+.034, fy, .0240), R90, 8, 0)
        for dx, w_ in ((-.040, .0125), (-.022, .0125)): p.box('silver', (w_+.0012, .0012, .0060), (px+dx, fy, .0240), bevel=.0006); p.box('seam', (w_, .0016, .0048), (px+dx, fy, .0240), bevel=.0003); p.box('ledblue', (w_-.0020, .0019, .0016), (px+dx, fy, .0249), bevel=0)
        for dx in (-.004, .010): p.box('silver', (.0092, .0012, .0036), (px+dx, fy, .0240), bevel=.0014); p.box('seam', (.0080, .0016, .0024), (px+dx, fy, .0240), bevel=.0010)
        [p.box('seam', (.0012, .0012, .0200), (px-.0650, py-.040+i*.0050, .0230), bevel=0) for i in range(17)]; [p.box('seam', (.0012, .0012, .0200), (px+.0650, py-.040+i*.0050, .0230), bevel=0) for i in range(17)]
    # cables: all end in a grommet behind the stand
    gx, gy = .105, .165; p.lathe('blackmatte', [(.0400, 0), (.0400, .0016), (.0385, .0026), (.0320, .0026), (.0310, .0010), (.0310, -.0010)], (gx, gy, 0), n=56, cap=False); p.lathe('seam', [(.0315, .0006), (0, .0006)], (gx, gy, 0), n=40, cap=False)
    e = lambda dx, dy: [V((gx+dx*1.3, gy+dy*1.3-.004, .018)), V((gx+dx, gy+dy, .006)), V((gx+dx*.9, gy+dy, -.0008))]; K_ = 'cablejk'
    cable(p, K_, [(.050, .0420, z-.136), (.050, .0480, z-.170), (.046, .0700, z-.215), (.020, .1010, .080), (.010, .1030, .050), (.050, .120, .012)]+e(-.012, -.006), .0030, 'blackmatte')      # display power
    cable(p, K_, [(-.030, .0420, z-.136), (-.030, .0480, z-.172), (-.028, .0760, z-.225), (-.014, .1010, .085), (-.040, .1060, .030), (-.120, .1260, .0100), (-.200, .1300, .0180), (px+.020, .1180, .0240), (px+.020, .0960, .0240)][::-1], .0027, 'blackmatte')      # display cable to the PC
    cable(p, K_, [(px-.024, .0960, .0200), (px-.024, .1200, .0180), (-.220, .1500, .0032), (-.100, .1640, .0030), (.000, .1560, .0030), (.060, .1600, .0060)]+e(.004, .010), .0027, 'blackmatte')      # PC power
    cable(p, 'cablegr', [(px-.002, .0960, .0140), (px-.002, .1150, .0120), (-.190, .1380, .0025), (-.090, .1450, .0025), (.010, .1420, .0025), (.064, .1480, .0050)]+e(.014, .004), .0024, 'plastic_lt')      # network
    p.tube('blackmatte', [V((0, .1005, .0780))+V((.030*math.cos(a), .0100*math.sin(a), 0)) for a in [2*PI*i/28 for i in range(28)]], .0016, 8, closed=True)      # cable tie round the column
    # keyboard: dished caps in clusters, two-colour legends, cable
    kx, ky = -.010, -.240; rx = .050; U = Euler((rx, 0, 0)).to_matrix(); g = lambda x, y, zz: V((kx, ky, .0075))+U @ V((x, y, zz)); kw_ = .302; slab(p, 'alu', kw_, .142, .010, .0074, g(0, 0, 0), (rx, 0, 0), ch=.0016); slab(p, 'blackmatte', kw_-.012, .130, .005, .0004, g(0, 0, .0074), (rx, 0, 0), ch=.0001)
    for x in (-.12, .12): p.box('rubber', (.030, .008, .0060), g(x, .055, -.0030), rot=(rx, 0, 0), bevel=.0012)
    def key(x, y, w, d, lab='', m='plastic_lt', up='', c='blackprint'):
        bm = bmesh.new(); nx, ny = 8, 6; r_ = .0018; G = []; h_ = .0066
        def ring(w_, d_, z_, rr): return [bm.verts.new((a, b, z_)) for a, b in rpath(w_, d_, rr, 4)]
        A = ring(w, d, 0, r_); B = ring(w-.0016, d-.0016, h_*.62, r_); C = ring(w-.0030, d-.0030, h_, r_); D_ = ring(w-.0046, d-.0046, h_*1.01, r_); E_ = ring((w-.0046)*.55, (d-.0046)*.55, h_*.93, r_*.6)
        for a, b in ((A, B), (B, C), (C, D_), (D_, E_)): n_ = len(a); [bm.faces.new([a[j], a[(j+1) % n_], b[(j+1) % n_], b[j]]) for j in range(n_)]
        bm.faces.new(E_); p.add(bm, m, g(x, y, .0076), (rx, 0, 0))
        if hi and lab: text(p, c, lab, .0062 if len(lab) == 1 else .0034, g(x-(w*.5-.0052 if len(lab) == 1 else 0), y+(.0016 if len(lab) == 1 else 0), .0076+h_*.985), (rx, 0, 0), .0002)
    uw = .0188; X0 = -.1410; Y0 = .0450
    for i in range(14): key(X0+uw*(i+.5)*(15/14)+.0, Y0+.0120, uw*(15/14)-.0024, .0110, ('esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'del')[i], 'keydark' if i in (0, 13) else 'plastic_lt', c='whiteprint' if i in (0, 13) else 'blackprint')
    rows = [[(1, c) for c in '`1234567890-=']+[(2, 'delete')], [(1.5, 'tab')]+[(1, c) for c in 'QWERTYUIOP[]']+[(1.5, '\\')], [(1.75, 'caps')]+[(1, c) for c in "ASDFGHJKL;'"]+[(2.25, 'return')], [(2.25, 'shift')]+[(1, c) for c in 'ZXCVBNM,./']+[(2.75, 'shift')], [(1.25, 'ctrl'), (1.25, 'alt'), (1.5, 'cmd'), (6, ''), (1, 'alt'), (1, 'fn')]]
    for j, row in enumerate(rows):
        x = X0
        for w_, lab in row: dk = len(lab) > 1; key(x+uw*w_/2, Y0-.0070-j*.0188, uw*w_-.0024, .0164, lab, 'keyacc' if lab == 'return' else 'keydark' if dk else 'plastic_lt', c='whiteprint' if dk else 'blackprint'); x += uw*w_
    for i, lab in enumerate(('<', 'v', '>')): key(X0+uw*(12.5+i), Y0-.0070-4*.0188, uw-.0024, .0164, lab, 'keydark', c='whiteprint')
    if hi: label(p, 'SIDE B', g(.125, -.0712, .0040), .0038, m='blackprint', rot=(PI/2+rx, 0, 0)); [p.cyl('indicator', .0006, .0002, g(.128+i*.005, .0668, .0074), (rx, 0, 0), 8, 0) for i in range(2)]
    cable(p, K_, [g(.06, .0700, .0040), g(.06, .0900, .0010), (.040, -.130, .0026), (.100, -.090, .0026), (.165, -.030, .0026), (.165, .060, .0026), (.150, .120, .0030)]+e(.018, -.014), .0019, 'blackmatte')
    # mouse: shell with split buttons, side grip, wheel, cable, on a stitched pad
    mx, my = .262, ky+.004; pad = .0024; slab(p, 'deskpad', .190, .215, .010, .0022, (mx, my+.004, 0), ch=.0005); ring_ = [V((mx+a, my+.004+b, .0023)) for a, b in rpath(.184, .209, .008, 6)]; stitches(p, ring_+ring_[:1], 'stitchgr', L=.0030, gap=.0012, r=.0004, lift=.0001)
    def shell(x, y): u = y/.0600; w = .0315*(1-.10*math.exp(-((u+.05)/.42)**2)-.05*u); q = 1-(abs(x)/w)**2.6; l = 1-abs(u)**2.8; return max(0, q)**.42*max(0, l)**.40*(.0350-.0045*u-.0050*u*u)
    bm = bmesh.new(); nu, nv = 72, 84; G = []
    for j in range(nv+1):
        v_ = math.sin((j/nv-.5)*PI)*.0600; u_ = v_/.0600; w = .0315*(1-.10*math.exp(-((u_+.05)/.42)**2)-.05*u_)*max(0, 1-abs(u_)**3.0)**.36+1e-5; row = []
        for i in range(nu+1): sx = math.sin((i/nu-.5)*PI); row.append(bm.verts.new((sx*w, v_, max(0, 1-abs(sx)**2.6)**.42*max(0, 1-abs(u_)**2.8)**.40*(.0350-.0045*u_-.0050*u_*u_))))
        G.append(row)
    for a, b in zip(G, G[1:]): [bm.faces.new([a[i], a[i+1], b[i+1], b[i]]) for i in range(nu)]
    p.add(bm, 'plastic_lt', (mx, my, .0042+pad)); top = lambda x, y: V((mx+x, my+y, shell(x, y)+.0042+pad)); slab(p, 'seam', .050, .104, .022, .0022, (mx, my, pad), ch=.0004, n=10)
    p.tube('seam', [top(0, .0080+.0480*i/30) for i in range(31)], .00042, 6); p.tube('seam', [top(x, .0080-.0035*(x/.028)**2) for x in [-.0284+.0568*i/40 for i in range(41)]], .00036, 6); p.box('seam', (.0078, .0230, .012), top(0, .0330)-V((0, 0, .0052)), bevel=.0030)
    p.lathe('rubber', [(.0078, -.0028), (.0092, -.0022), (.0092, .0022), (.0078, .0028)], top(0, .0330)-V((0, 0, .0058)), (0, PI/2, 0), 40); [p.box('seam', (.0046, .0004, .0004), top(0, .0330)-V((0, 0, .0058))+V((0, .0093*math.cos(a), .0093*math.sin(a))), rot=(a, 0, 0), bevel=0) for a in [PI*i/14 for i in range(15)]]
    cable(p, K_, [(mx, my+.0570, .0085), (mx-.002, my+.085, .0060), (.255, -.110, .0045), (.250, -.060, .0026), (.215, .020, .0026), (.190, .100, .0026), (.160, .140, .0040)]+e(.022, -.004), .0017, 'blackmatte')
    return p

def flowers(name='flowers', seed=2):
    """phalaenopsis orchid stems in a stoneware vase"""
    if not H(): return L0.flowers(name, seed)
    R = random.Random(seed); p = Prop(name); p.lathe('ceramic', [(.046, 0), (.054, .0015), (.070, .008), (.092, .050), (.100, .105), (.094, .155), (.072, .205), (.053, .245), (.049, .270), (.055, .293), (.0565, .2975), (.0545, .3005), (.0510, .2990), (.0450, .2700), (.048, .245)], n=80, cap=False); p.lathe('rawclay', [(.047, -.0001), (.053, .0012)], n=60, cap=False)
    def petal(at, d, up, L, wd, cup, m='petal', tw=0):
        bm = bmesh.new(); d = V(d).normalized(); s = d.cross(V(up)).normalized(); u = s.cross(d).normalized(); G = []; n, k = (4, 2) if K.GEO and not K.HI else (9, 6)
        for i in range(n+1): t = i/n; w = L*wd*math.sin(PI*min(1, t*.90+.06))**.60; c = at+d*L*t+u*cup*L*(t*t-.35*t); G.append([bm.verts.new(c+s*w*q+u*(w*.22*q*q+.05*L*math.sin(t*9+q*4)*abs(q)*t)) for q in [j/k*2-1 for j in range(k+1)]])
        for a, b in zip(G, G[1:]): [bm.faces.new([a[j], a[j+1], b[j+1], b[j]]) for j in range(k)]
        p.add(bm, m, fix=False)
    soilbed(p, .0475, .283, 3, 26)
    for st in range(5):
        a = st*1.35+.5; s = (.24, .30, .20, .27, .16)[st]; h = (.62, .54, .74, .68, .80)[st]; dr = V((math.cos(a), math.sin(a), 0)); pa = spl([V((dr.x*.02, dr.y*.02, .10)), V((dr.x*.03, dr.y*.03, .29)), dr*s*.35+V((0, 0, h*.80)), dr*s*.80+V((0, 0, h)), dr*s*1.35+V((0, 0, h*.97)), dr*s*1.80+V((0, 0, h*.86))], 8); p.tube('stem', pa, [.0031-.0018*i/(len(pa)-1) for i in range(len(pa))], 8); N_ = len(pa)-1
        for i in range(8):
            t = .46+.54*i/7; j = min(N_-1, int(t*N_)); q = pa[j].lerp(pa[j+1], t*N_-j); sd = V((-dr.y, dr.x, 0))*(1 if i % 2 else -1); f = (dr*R.uniform(.3, .8)+sd*R.uniform(.2, .8)+V((0, 0, -.25+R.uniform(-.35, .30)))).normalized()
            if i > 5: p.tube('stem', [q, q+f*.014], .0010, 6); p.lathe('petal' if i == 6 else 'stem', [(0, -.009), (.0045, -.005), (.0062, .001), (.0045, .008), (0, .012)], q+f*.020, (.5, .3, 0), 16, cap=False); continue
            c = q+f*.030+sd*.012; p.tube('stem', [q, q+f*.014+V((0, 0, -.003)), c-f*.004], .0011, 6); X_ = f.cross(V((0, 0, 1))).normalized(); Y_ = X_.cross(f).normalized(); e = lambda an: X_*math.cos(an)+Y_*math.sin(an); z_ = R.uniform(.62, 1.20); J = lambda q: R.uniform(-q, q); ag = R.random()
            for an, L, w in ((PI/2, .036, .30), (PI/2+2.15, .034, .30), (PI/2-2.15, .034, .30)): petal(c-f*.0015, e(an+J(.16))+f*(-.10+J(.16)+.25*(ag > .8)), f, L*z_*R.uniform(.9, 1.1), w*R.uniform(.85, 1.15), .10+J(.16)+.45*(ag > .8))
            for an in (.18, PI-.18): petal(c, e(an+J(.14))+f*(.05+J(.14)+.45*(ag > .8)), f, .040*z_*R.uniform(.92, 1.08), .56*R.uniform(.88, 1.1), .14+J(.14)+.35*(ag > .8))
            petal(c+f*.002, e(-PI/2)*.6+f*.8, f, .016, .42, .5, 'pollen'); [petal(c+f*.002, e(-PI/2+q)*.7+f*.6, f, .012, .45, .6, 'pollen') for q in (-1.1, 1.1)]; p.lathe('petal', sph(.0036, 8), c+f*.006, n=12, cap=False)
    for i in range(7): a = i*2.4; leaf3(p, (math.cos(a)*.03, math.sin(a)*.03, .285), (math.cos(a), math.sin(a), .55), R.uniform(.15, .22), .17, .55, R.uniform(-.2, .2), .03, i, .01, shape=.5)
    return p
def swivel_chair(name='swivel_chair', m='weave'):
    """upholstered tub chair: continuous shell with welted edge and back seams, loose seat, four-star polished base"""
    if not H(): return L0.swivel_chair(name, m)
    from mathutils import noise as nz; p = Prop(name); n, k = 120, 28; A0, A1 = -.12*PI, 1.12*PI; bk = lambda a: math.sin(max(0, min(PI, a)))**1.5; G = []
    def pt(a, t, side):      # side 0 outside .. 1 inside; puffed thickness
        tp = .575+.255*bk(a); th = .070*(1-.18*t); z = .255+(tp-.255)*t; fl = .300+.085*t**.8; w = .0016*nz.noise(V((math.cos(a)*9, math.sin(a)*9, z*9+side*5))); sm_ = .006*math.exp(-min(abs(a-q) for q in (PI*.25, PI*.75))**2/.0006) if not side else .0035*math.exp(-abs(a-PI/2)**2/.0005); rx = fl*1.12-side*th+w-sm_*(1-2*side); ry = fl*(1+.12*bk(a))-side*th+w-sm_*(1-2*side); return V((rx*math.cos(a), ry*math.sin(a)*1.02, z))
    sec = [(0, t/k) for t in range(k+1)]+[(.5-.5*math.cos(PI*j/10), 1+.085*math.sin(PI*j/10)) for j in range(1, 10)]+[(1, 1-t/k) for t in range(k+1)]; bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); M_ = len(sec)
    for i in range(n+1): a = A0+(A1-A0)*i/n; G.append([bm.verts.new(pt(a, t, s)) for s, t in sec])
    for i in range(n):
        for j in range(M_-1):
            f = bm.faces.new([G[i][j], G[i+1][j], G[i+1][j+1], G[i][j+1]])
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i+1, j), (i+1, j+1), (i, j+1))): lp[l].uv = (ii/n*1.55/.11, jj/M_*1.05/.11)
    p.add(bm, m)
    for e, sg in ((0, -1), (n, 1)):      # padded front edge of each arm
        a = A0 if e == 0 else A1; t_ = V((-math.sin(a), math.cos(a), 0))*sg; rows = []; bm = bmesh.new(); mid = [pt(a, t, .5) for t in [j/k for j in range(k+1)]]
        for q in range(9): u = q/8; c_ = math.sin(u*PI/2); rows.append([bm.verts.new((v.lerp(V((pt(a, min(1, t), .5).x, pt(a, min(1, t), .5).y, v.z)), 1-math.cos(u*PI/2)))+t_*.030*c_) for (s, t), v in zip(sec, [pt(a, t, s) for s, t in sec])])
        for A, B in zip(rows, rows[1:]): [bm.faces.new([A[j], A[j+1], B[j+1], B[j]]) for j in range(M_-1)]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); p.add(bm, m); p.tube(m, [pt(a, t, s)+V((0, 0, .0)) for s, t in sec], .0036, 9)
    for s in (0, ): p.tube(m, [pt(A0+(A1-A0)*i/90, .985, -.03) for i in range(91)], .0038, 9); stitches(p, [pt(A0+(A1-A0)*i/90, .945, -.012) for i in range(91)], 'seam', .005, .003, .0005)
    puffbox(p, m, (.560, .600, .145), (0, -.005, .376), (-.05, 0, 0), .024, .050, .0024, 4, piping=m); p.lathe(m, [(.04, .222), (.24, .226), (.315, .246), (.338, .262)], n=72, cap=False); pillow(p, 'fabric', .46, .34, .165, (0, .170, .600), (1.22, 0, 0), 9) if H() else None
    p.lathe('blackmatte', [(.095, .206), (.095, .222)], n=40); p.lathe('chrome', [(.0215, .060), (.0215, .190), (.060, .200), (.062, .206)], n=40, cap=False); p.lathe('seam', [(.0222, .125), (.0222, .1262)], n=40, cap=False); p.lathe('chrome', [(.030, .040), (.034, .043), (.034, .066), (.030, .070), (.0215, .071)], n=40, cap=True)
    for i in range(4): a = PI/4+i*PI/2; e = V((math.cos(a), math.sin(a), 0)); pa = spl([e*.02+V((0, 0, .055)), e*.13+V((0, 0, .052)), e*.25+V((0, 0, .032)), e*.345+V((0, 0, .016))], 8); q = len(pa)-1; sweep(p, 'chrome', pa, [.0200-.0070*j/q for j in range(q+1)], [.0120-.0055*j/q for j in range(q+1)], (-e.y, e.x, 0), 20, 3); p.lathe('blackmatte', [(.014, 0), (.0155, .001), (.0155, .008), (.012, .010)], e*.334, n=24)
    return p
def sofa(name='sofa', L=2.9, chaise=False, m='fabric'):
    if not H(): return L0.sofa(name, L, chaise, m)
    p = Prop(name); n = 3; D = .95; w = (L-.36)/n; pb = lambda *a, **q: puffbox(p, *a, **q); ca = -L/2+.18+w/2
    pb(m, (L-.01, D-.01, .165), (0, 0, .2375), puff=.004, edge=.022, wr=.0008, seed=1, st=False); pb(m, (L-.02, .44, .19), (0, D/2-.10, .540), (PI/2, 0, 0), .010, .050, .0018, 2, st=False)
    for s in (-1, 1): pb(m, (D-.02, .36, .175), (s*(L/2-.0875), 0, .450), (PI/2, 0, PI/2), .010, .048, .0018, 6+s, piping=m)
    for i in range(n):
        x = -L/2+.18+w*(i+.5)
        if not (chaise and i == 0): pb(m, (w-.006, D-.23, .165), (x, -.105, .408), (0, 0, 0), .016+.006*(i % 2), .042, .0048, 10+i, piping=m)
        pb(m, (w-.02, .43, .185), (x, D/2-.275, .690), (PI/2-.20, 0, 0), .045, .070, .0042, 20+i, piping=m)
    if chaise: pb(m, (w+.17, .86, .165), (ca-.085, -D/2-.42, .2375), puff=.004, edge=.022, wr=.0008, seed=3, st=False); pb(m, (w-.006, 1.615, .165), (ca, -.545, .408), (0, 0, 0), .036, .046, .0060, 15, piping=m)
    pillow(p, 'fabricdark', .48, .48, .18, (L/2-.47, .035, .705), (PI/2-.36, .06, .30), 31); pillow(p, 'leather', .54, .34, .16, (-L/2+.52, .035, .645), (PI/2-.36, 0, -.15), 32)
    pts = [(x, y) for x in (-L/2+.12, 0, L/2-.12) for y in (-D/2+.10, D/2-.10)]+([(x, -D/2-.76) for x in (-L/2+.10, -L/2+.14+w*.85)] if chaise else [])
    for x, y in pts: p.lathe('blackmatte', [(.0150, 0), (.0150, .003)], (x, y, 0), n=24); p.box('chrome', (.052, .012, .152), (x, y, .079), bevel=.0015); p.box('chrome', (.085, .060, .004), (x, y, .153), bevel=.001)
    return p
def coffee_table(name='coffee_table', R=.52, h=.34, m='blackgloss', n=6):
    """faceted drum in lacquer with crisp eased arrises, inset stone top and a shadow-gap plinth"""
    p = Prop(name); bm = bmesh.new(); rs = [(.72, .010, .5), (.78, .020, .5), (.535, .5*h, .0), (.985, h-.040, 0), (1, h-.034, 0), (1, h, 0)]; V_ = [[bm.verts.new((R*r*math.cos(2*PI*(i+o)/n), R*r*math.sin(2*PI*(i+o)/n)*.86, z)) for i in range(n)] for r, z, o in rs]
    for a, b, (r0, z0_, o0), (r1, z1_, o1) in zip(V_, V_[1:], rs, rs[1:]):
        for i in range(n):
            j = (i+1) % n
            if o0 == o1: bm.faces.new([a[i], a[j], b[j], b[i]])
            else: bm.faces.new([a[i], b[j], b[i]]); bm.faces.new([a[i], a[j], b[j]])
    bm.faces.new(V_[-1]); bm.faces.new(V_[0][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .15], offset=.0034, segments=3, affect='EDGES', profile=.5); p.add(bm, m)
    wp = lambda i, k_: V_P[k_][i % n]; V_P = [[V((R*r*math.cos(2*PI*(i+o)/n), R*r*math.sin(2*PI*(i+o)/n)*.86, z)) for i in range(n)] for r, z, o in rs]
    for i in range(n):      # brass inlay along the facet arrises, so the shape reads in any light
        for a, b in ((wp(i, 1), wp(i, 2)), (wp(i, 1), wp(i+1, 2)), (wp(i, 2), wp(i, 3)), (wp(i, 2), wp(i+1, 2))): p.tube('brass', [a, b], .0019, 8)
    def hexa(m2, r, z0, z1, b): bm = bmesh.new(); A = [bm.verts.new((R*r*math.cos(2*PI*i/n), R*r*math.sin(2*PI*i/n)*.86, z0)) for i in range(n)]; f = bm.faces.new(A); ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, z1-z0), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b and bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=3, affect='EDGES', profile=.5); p.add(bm, m2, grain='x')
    hexa('brass', .972, h-.001, h+.0016, .0003); hexa('seam', .962, h-.001, h+.0019, 0); hexa('darkstone', .958, h-.002, h+.0042, .0010); p.lathe('sole', [(R*.55, 0), (R*.55, .011)], n=6); return p
def revolving_door(name='revolving', R=1.3, h=2.5):
    """bronze four-wing revolving door: curved drums, wings with rails, brushes, push bars, canopy and floor grille"""
    if not H(): return L0.revolving_door(name, R, h)
    p = Prop(name); F = 'darkbronze'; q = Prop(name+'_glass', 'none'); arc = lambda a0, a1, r, n=40: [(r*math.cos(a0+(a1-a0)*i/n), r*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
    for s in (0, PI):
        a0, a1 = PI/2-.80+s, PI/2+.80+s; A = arc(a0, a1, R)
        for z, hh in ((.058, .058), (h-.035, .035)): sweep(p, F, [(x, y, z) for x, y in A], hh, .024, (0, 0, 1), 20, 8); sweep(p, 'seam', [(x*1.0004, y*1.0004, z+(hh-.002)*(1 if z < 1 else -1)) for x, y in A], .0015, .0246, (0, 0, 1), 8, 8)
        for a in (a0, (a0+a1)/2, a1): w = .052 if a != (a0+a1)/2 else .026; p.box(F, (.052, w, h), (R*math.cos(a), R*math.sin(a), h/2), rot=(0, 0, a), bevel=.0022); [p.box('seam', (.0526, .0016, h-.12), (R*math.cos(a)-math.sin(a)*o, R*math.sin(a)+math.cos(a)*o, h/2), rot=(0, 0, a), bevel=0) for o in ((-.017, .017) if w > .03 else ())]
        for r_ in (R-.006, R+.006): bm = bmesh.new(); r = [[bm.verts.new((x, y, z)) for z in (.112, h-.068)] for x, y in arc(a0+.02, a1-.02, r_)]; [bm.faces.new([a[0], b[0], b[1], a[1]]) for a, b in zip(r, r[1:])]; q.add(bm, 'glass')
        for z in (.90, 1.5): pass
    p.lathe(F, [(0, h), (R+.035, h), (R+.045, h+.004), (R+.045, h+.030), (R+.036, h+.034), (R+.036, h+.042), (R+.052, h+.046), (R+.052, h+.325), (R+.040, h+.333), (R+.040, h+.341), (R+.066, h+.345), (R+.066, h+.370), (R+.058, h+.376), (0, h+.376)], n=90, cap=False); p.lathe('ledcool', [(R-.215, h-.0005), (R-.180, h-.0005)], n=90, cap=False); [p.torus('bronze', r_, .0035, (0, 0, h-.001), n=90, k=8) for r_ in (R-.220, R-.175)]
    for i in range(4): a = i*PI/2+PI/4; p.lathe('silver', [(.040, h-.0005), (.042, h-.004), (.030, h-.005)], (.62*math.cos(a), .62*math.sin(a), 0), n=32, cap=False); p.cyl('ledcool', .029, .001, (.62*math.cos(a), .62*math.sin(a), h-.003), n=24, bevel=0)
    p.lathe('blackmatte', [(R-.03, .0005), (0, .0005)], n=90, cap=False); p.lathe('silver', [(R+.03, 0), (R+.03, .006), (R+.025, .0075), (R-.028, .0075), (R-.030, .006)], n=90, cap=False); i = -R+.045
    while i < R-.04: L_ = math.sqrt(max(0, (R-.032)**2-i*i)); p.b2('alu', (-L_, i, .0005), (L_, i+.0055, .0072), bevel=.0006, grain='x'); i += .0165
    p.cyl('bronze', .030, h-.01, (0, 0, .006), n=48, bevel=.001); p.lathe('bronze', [(.055, .007), (.056, .009), (.056, .030), (.050, .034), (.030, .035)], n=48, cap=False)
    for i in range(4):
        a = PI/4+i*PI/2-.2; c, s = math.cos(a), math.sin(a); rot = (0, 0, a); B = lambda m, sz, x, z, y=0, bv=.0022, o=p: o.box(m, sz, (c*x-s*y, s*x+c*y, z), rot=rot, bevel=bv, grain='x'); x0, x1 = .032, R-.034; mx = (x0+x1)/2; W = x1-x0
        B(F, (W, .042, .190), mx, .112); B(F, (W, .042, .088), mx, h-.060); B(F, (.055, .042, h-.313), x1-.0275, .207+(h-.313)/2); B(F, (.045, .042, h-.313), x0+.0225, .207+(h-.313)/2)
        for y in (-.0135, .0135): [B('blackmatte', (W-.100, .008, .009), mx, z, y, .001) for z in (.2115, h-.1085)]; [B('blackmatte', (.009, .008, h-.321), x, .207+(h-.313)/2, y, .001) for x in (x0+.0495, x1-.0595)]
        B('glass', (W-.108, .010, h-.325), mx, .207+(h-.313)/2, 0, 0, q); B('grille', (.022, .010, h-.03), R-.0245, h/2, 0, .002); B('grille', (W, .010, .016), mx, .010, 0, .002)
        for sd in (-1, 1):
            y = sd*.070; xa, xb = x0+.022, x1-.027; P_ = lambda x, yy, z: V((c*x-s*yy, s*x+c*yy, z)); p.tube('brass', [P_(xa-.012, y, 1.03), P_(xa, y, 1.03), P_(xb, y, 1.03), P_(xb+.012, y, 1.03)], [.0135, .0145, .0145, .0135], 18)
            for x in (xa, xb): p.tube('brass', [P_(x, sd*.021, 1.03), P_(x, sd*.0255, 1.03), P_(x, sd*.026, 1.03), P_(x, y, 1.03)], [.0190, .0180, .0085, .0085], 16); [screw(p, P_(x, sd*.0212, z), (-sd*PI/2, 0, a), .0035) for z in (.998, 1.062)]
    for s in (0, PI): a = s+PI/2-.80-.0; q0 = V(((R+.027)*math.cos(a), (R+.027)*math.sin(a), 1.15)); p.cyl('silver', .020, .006, q0, (0, PI/2, a), 30, .001); p.cyl('redprint', .013, .010, q0, (0, PI/2, a), 30, .002)
    return p, q
def elevator(name='elevator', w=1.15, h=2.45):
    if not H(): return L0.elevator(name, w, h)
    p = Prop(name); F = 'bronze'; jw = .14; T_ = h+.14
    for s in (-1, 1):
        X = s*(w/2+jw/2); p.box(F, (jw-.010, .075, T_), (X+s*.003, -.0095, T_/2), bevel=.0020); p.box(F, (.012, .11, T_), (s*(w/2+.006), .003, T_/2), bevel=.0012); p.box('seam', (.004, .07, T_), (s*(w/2+.0130), -.008, T_/2), bevel=0); p.box('darkbronze', (.012, .060, T_+.004), (s*(w/2+jw+.0045), -.008, T_/2), bevel=.002)
    p.box(F, (w+.002, .075, jw-.006), (0, -.0095, h+jw/2+.003), bevel=.0020, grain='x'); p.box(F, (w, .11, .012), (0, .003, h+.006), bevel=.0012, grain='x'); p.box('darkbronze', (w+2*jw+.018, .060, .012), (0, -.008, T_+.006), bevel=.002, grain='x')
    for s in (-1, 1):      # bronze leaves: polished frame round a field of half-round reeds, with an etched push plate at hand height
        x0, x1 = (s*.0016, s*(w/2+.01)); a, b = min(x0, x1), max(x0, x1); p.b2('bronzepol', (a, .034, .008), (b, .062, h-.002), bevel=.0014); fa, fb = (a+.050, b-.062) if s > 0 else (a+.062, b-.050); p.b2('seam', (fa-.006, .0336, .250), (fb+.006, .0352, h-.150), bevel=0); p.b2('bronzepol', (fa-.016, .0300, .240), (fa-.004, .0352, h-.140), bevel=.0020); p.b2('bronzepol', (fb+.004, .0300, .240), (fb+.016, .0352, h-.140), bevel=.0020); [p.b2('bronzepol', (fa-.016, .0300, q), (fb+.016, .0352, q+.012), bevel=.0020, grain='x') for q in (.240, h-.152)]
        N_ = 20; rw = (fb-fa)/N_
        for i in range(N_): cx = fa+rw*(i+.5); [p.tube('bronze', [(cx, .0352, z0_), (cx, .0352, z1_)], rw*.47, 9) for z0_, z1_ in ((.256, .985), (1.135, h-.156))]
        p.b2('bronzepol', (fa-.004, .0285, .990), (fb+.004, .0352, 1.130), bevel=.0020, grain='x'); [p.b2('seam', (fa+.004, .0281, q), (fb-.004, .0290, q+.0012), bevel=0) for q in (.998, 1.1208)]
        for i in range(9): cx = fa+(fb-fa)*(i+.5)/9; bm = bmesh.new(); bm.faces.new([bm.verts.new(q) for q in ((-.020, 0, 0), (0, -.050, 0), (.020, 0, 0), (0, .050, 0))]); p.add(bm, 'etched', (cx, .0283, 1.060), R90, smooth=False, fix=False)
        p.b2('silver', (a, .0322, .012), (b, .0352, .205), bevel=.0008, grain='x'); [screw(p, (q, .0322, zz), R90, .0030) for q in (a+.022, b-.034) for zz in (.030, .187)]
        # floor plate with braille on each jamb
        jx = s*(w/2-.0005); slab(p, 'silver', .060, .100, .004, .0020, (jx, -.022 if 0 else -.020, 1.50), (PI/2, 0, -s*PI/2), ch=.0005); text(p, 'blackprint', 'L', .050, (jx-s*.0024, -.020, 1.512), (PI/2, 0, -s*PI/2), .0012); [p.lathe('silver', [(.0014, 0), (.0010, .0007), (0, .0009)], (jx-s*.0020, -.020+(q % 2)*.0046*s, 1.470-(q//2)*.0046), (0, -s*PI/2, 0), 10, cap=False) for q in (0, 2, 4)]
    p.b2('seam', (-.0016, .040, .008), (.0016, .050, h), bevel=0); p.b2('rubber', (-.0045, .0345, .010), (.0045, .0420, h-.004), bevel=.001); p.b2('silver', (-w/2, -.050, 0), (w/2, .075, .0060), bevel=.0010, grain='x'); [p.b2('seam', (-w/2+.003, y, .0052), (w/2-.003, y+.0055, .0063), bevel=0, grain='x') for y in (.0345, .0455, .0565)]; [p.b2('seam', (-w/2+.02, -.045+i*.0085, .0055), (w/2-.02, -.0425+i*.0085, .0062), bevel=0) for i in range(8)]
    for s in (-1, 1):      # stepped portal: a polished inner reveal and a thin outer fillet
        p.b2('bronzepol', (min(s*(w/2+.012), s*(w/2+.030)), -.0560, .0), (max(s*(w/2+.012), s*(w/2+.030)), -.040, h+.030), bevel=.0025); p.b2('bronzepol', (min(s*(w/2+jw-.020), s*(w/2+jw-.004)), -.0540, 0), (max(s*(w/2+jw-.020), s*(w/2+jw-.004)), -.040, T_-.004), bevel=.0025)
    p.b2('bronzepol', (-w/2-.030, -.0560, h+.012), (w/2+.030, -.040, h+.030), bevel=.0025, grain='x'); p.b2('bronzepol', (-w/2-jw+.004, -.0540, T_-.020), (w/2+jw-.004, -.040, T_-.004), bevel=.0025, grain='x')
    # hall lantern beside the portal: ribbed glass up and down lights in a bronze body
    lx = -(w/2+jw+.16); p.b2('darkbronze', (lx-.052, -.012, 1.98), (lx+.052, 0, 2.36), bevel=.003)
    for q, lit in ((2.255, 1), (2.085, 0)):
        p.lathe('bronzepol', [(.046, -.072), (.050, -.068), (.050, -.060), (.046, -.056)], (lx, -.046, q), n=48, cap=True); p.lathe('bronzepol', [(.046, .056), (.050, .060), (.050, .068), (.046, .072)], (lx, -.046, q), n=48, cap=True); bm = bmesh.new(); k_ = 96; R_ = [[bm.verts.new(((.0415+.0022*(i % 4 in (1, 2)))*math.cos(2*PI*i/k_), (.0415+.0022*(i % 4 in (1, 2)))*math.sin(2*PI*i/k_), zz)) for i in range(k_)] for zz in (-.057, .057)]; [bm.faces.new([R_[0][i], R_[0][(i+1) % k_], R_[1][(i+1) % k_], R_[1][i]]) for i in range(k_)]; p.add(bm, 'lanternon' if lit else 'frost2', (lx, -.046, q))
    px = w/2+.36; slab(p, 'seam', .1040, .2640, .0030, .0010, (px, 0, 1.10), R90, ch=.0001); slab(p, 'alu', .100, .260, .0025, .0055, (px, -.0010, 1.10), R90, ch=.0008)
    for i, z in enumerate((1.055, 1.120)):
        p.lathe('seam', [(.0190, .0002), (.0170, .0002)], (px, -.0065, z), R90, 40, cap=False); p.lathe('silver', [(.0182, 0), (.0182, .0030), (.0172, .0038), (.0152, .0038)], (px, -.0065, z), R90, 40, cap=False); p.lathe('halo' if i else 'frost2', [(.0152, .0030), (.0140, .0034), (.0140, .0030)], (px, -.0065, z), R90, 40, cap=False); p.lathe('silver', [(.0140, .0026), (.0138, .0034), (0, .0031)], (px, -.0065, z), R90, 40, cap=False); u = 1 if i else -1; bm = bmesh.new(); bm.faces.new([bm.verts.new((x, y, 0)) for x, y in ((-.0050, -.0038*u), (.0050, -.0038*u), (0, .0048*u))]); p.add(bm, 'blackprint', (px, -.0101, z), R90, smooth=False, fix=False)
    label(p, 'IN FIRE EMERGENCY', (px, -.0066, 1.0075), .0068, m='redprint'); label(p, 'USE STAIRS', (px, -.0066, .9965), .0068, m='redprint'); [screw(p, (px+a*.043, -.0065, 1.10+b*.123), R90, .0024) for a in (-1, 1) for b in (-1, 1)]; p.lathe('silver', [(.0065, 0), (.0065, .0010), (.0050, .0014), (.0020, .0006)], (px, -.0065, 1.185), R90, 28, cap=False)
    slab(p, 'darkbronze', .250, .086, .003, .0050, (0, -.0470, h+jw/2+.003), R90, ch=.0010); slab(p, 'blackgloss', .236, .072, .002, .0008, (0, -.0520, h+jw/2+.003), R90, ch=.0002); text(p, 'halo', '12' if name.endswith('2') else 'L', .046, (.022, -.0530, h+jw/2+.003), R90, .0003); bm = bmesh.new(); bm.faces.new([bm.verts.new(q) for q in ((-.046, -.010, 0), (-.022, -.010, 0), (-.034, .012, 0))]); p.add(bm, 'halo', (0, -.0531, h+jw/2+.003), R90, smooth=False, fix=False)
    return p
def planter_tree(name='tree', h=3.6, seed=5, stems=3, n=46):
    """multi-stem ficus in a spun bronze planter with river pebbles"""
    if not H(): return L0.planter_tree(name, h, seed, stems, n)
    R = random.Random(seed); p = Prop(name); p.lathe('sole', [(.285, 0), (.285, .018)], n=64); p.lathe('darkbronze', [(.300, .018), (.340, .020), (.356, .034), (.418, .690), (.426, .702), (.428, .712), (.424, .720), (.400, .722), (.392, .716), (.388, .620)], n=90, cap=False); p.torus('darkbronze', .4145, .0035, (0, 0, .655), n=90, k=8); soilbed(p, .389, .628, seed, 20)
    for i in range(360 if K.HI else 190): a, r = R.random()*6.3, R.random()**.5*.375; s = R.uniform(.010, .023)*(1 if K.HI else 1.35); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2 if K.HI else 1, radius=s); sx, sy = R.uniform(.8, 1.3), R.uniform(.7, 1.1); [setattr(v, 'co', V((v.co.x*sx, v.co.y*sy, v.co.z*.58))) for v in bm.verts]; p.add(bm, ('pebA', 'pebB', 'ceramic')[i % 3], (r*math.cos(a), r*math.sin(a), .645+R.uniform(0, .010)), (R.uniform(-.4, .4), R.uniform(-.4, .4), R.random()*6))
    for k in range(stems):
        a = k*2.1; q = V((.10*math.cos(a), .10*math.sin(a), .62)); pts = [q.copy()]; dr = V((math.cos(a)*.10, math.sin(a)*.10, 1))
        for i in range(10): dr += V((R.uniform(-.1, .1), R.uniform(-.1, .1), 0)); q = q+dr.normalized()*(h-1.1)/10*(1-.1*k); pts.append(q.copy())
        fine = spl(pts, 4); N_ = len(fine)-1; p.tube('bark', fine, [.027*(1-.70*i/N_)*(1+.07*math.sin(i*2.3+k))+(.012*(1-i/3) if i < 3 else 0) for i in range(N_+1)], 12)
        nb = 15 if K.HI else 11
        for b in range(nb):
            t = min(1, .34+.64*b/(nb-1)+R.uniform(-.03, .02))*N_; j = min(N_-1, int(t)); o = fine[j].lerp(fine[j+1], t-j); an = b*2.4+k; e = o+V((math.cos(an), math.sin(an), R.uniform(.35, 1.1)))*R.uniform(.28, .55)*(1.1-.55*b/(nb-1)); br = spl([o, o.lerp(e, .45)+V((0, 0, -.02)), e], 5); p.tube('bark', br, [.0075-.005*i/(len(br)-1) for i in range(len(br))], 7); tw = [br]
            for sgn in (-1, 1): c0 = br[6]; e2 = c0+(V((math.cos(an+sgn*.9), math.sin(an+sgn*.9), .4)))*R.uniform(.14, .24); t2 = spl([c0, c0.lerp(e2, .5)+V((0, 0, .015)), e2], 4); p.tube('bark', t2, [.0038-.002*i/(len(t2)-1) for i in range(len(t2))], 6); tw.append(t2)
            for g, tt in enumerate(tw):
                cnt = (n//4+5 if not g else n//7+5)*(8 if K.HI else 3)//5
                for i in range(cnt): u_ = (.35 if not g else .2)+(.65 if not g else .8)*i/(cnt-1); f = u_*(len(tt)-1); jj = min(len(tt)-2, int(f)); c = tt[jj].lerp(tt[jj+1], f-jj); aa = i*2.4+b+g; leaf3(p, c, (math.cos(aa)+.5*math.cos(an), math.sin(aa)+.5*math.sin(an), R.uniform(-.7, .9)), R.uniform(.075, .150), .21, R.uniform(.25, .7), R.uniform(-.5, .5), .04, i, .012, 7, 4, shape=.75, m='leaflt' if R.random() < .22 else 'leaf')
    return p
def bowl(name='bowl'):
    """spun brass bowl with a rolled rim, turning lines and a foot"""
    p = Prop(name); p.lathe('sole', [(.044, 0), (.046, .0012)], n=48); p.lathe('brassworn', [(.0455, .0008), (.0475, .0014), (.0475, .0100), (.0455, .0125), (.030, .0125)], n=90, cap=False); up_ = (0, 0, .008); p.lathe('brassworn', [(.0420, .0008), (.0455, .0012), (.0470, .0050), (.0480, .0085), (.0620, .0118), (.0900, .0230), (.1200, .0425), (.1420, .0620), (.1530, .0755), (.1550, .0768), (.1562, .0752), (.1572, .0770), (.1556, .0792), (.1530, .0786), (.1400, .0640), (.1185, .0450), (.0890, .0258), (.0610, .0146), (.0300, .0118), (0, .0112)], up_, n=110, cap=False); ins = lambda r: .0112+(r/.155)**2.3*.0655
    if H(): [p.torus('bronze', r, .00016, (0, 0, ins(r)+.0080), n=90, k=4) for r in [.008+i*.0035 for i in range(14)]]
    return p
def street_lamp(name='street_lamp'):
    """cast-iron bishop's crook: fluted shaft, acanthus-style base rings, access door, scrolled crook, glass luminaire"""
    if not H(): return L0.street_lamp(name)
    p = Prop(name); m = 'lampblack'; p.lathe(m, [(.275, 0), (.275, .045), (.262, .058), (.262, .085), (.232, .105), (.226, .135), (.240, .155), (.236, .180), (.205, .200), (.192, .250), (.186, .480), (.196, .505), (.196, .535), (.172, .555), (.150, .600), (.128, .680), (.118, .740), (.132, .760), (.132, .785), (.108, .800), (.096, .900), (.108, .925), (.108, .950), (.084, .965)], n=48, cap=False)
    def flut(r0, r1, z0, z1, nf, dp):
        bm = bmesh.new(); k = nf*6; rows = []
        for z, r, f in ((z0, r0, 0), (z0+.02, r0, 0), (z0+.05, r0, 1), *[(z0+.05+(z1-z0-.10)*i/10, r0+(r1-r0)*i/10, 1) for i in range(1, 11)], (z1-.02, r1, 0), (z1, r1, 0)): rows.append([bm.verts.new(((r-dp*f*max(0, math.sin(PI*(j % 6)/6))**.7)*math.cos(2*PI*j/k), (r-dp*f*max(0, math.sin(PI*(j % 6)/6))**.7)*math.sin(2*PI*j/k), z)) for j in range(k)])
        for a, b in zip(rows, rows[1:]): [bm.faces.new([a[j], a[(j+1) % k], b[(j+1) % k], b[j]]) for j in range(k)]
        p.add(bm, m)
    flut(.080, .056, .960, 3.10, 16, .008); p.lathe(m, [(.056, 3.10), (.072, 3.115), (.078, 3.14), (.072, 3.165), (.056, 3.18)], n=40, cap=False); flut(.055, .046, 3.18, 5.10, 12, .006); p.lathe(m, [(.046, 5.10), (.060, 5.11), (.070, 5.14), (.060, 5.17), (.064, 5.20), (.050, 5.24), (.044, 5.30)], n=40, cap=False)
    slab(p, m, .105, .190, .030, .012, (0, -.184, .360), R90, ch=.003); [screw(p, (0, -.196, z), R90, .006, 'bronze') for z in (.285, .435)]
    for zz in range(26):      # cast garland winding up the lower shaft
        a = zz*.62; rr = .0775-.0009*zz; q0 = V((rr*math.cos(a), rr*math.sin(a), 1.14+zz*.058)); dr = V((math.cos(a), math.sin(a), 0)); tg = V((-math.sin(a)*rr*.62, math.cos(a)*rr*.62, .058)).normalized()
        for sd in (-1, 1): sv = (tg.cross(dr)*sd*.8+tg*.6).normalized(); lf = [q0+sv*.078*t+dr*(.012+.016*math.sin(PI*t)) for t in [i/6 for i in range(7)]]; sweep(p, m, lf, [.027*math.sin(PI*(.14+.82*i/6))+.001 for i in range(7)], .0035, sv.cross(dr), 10, 2)
        if zz % 3 == 0: p.lathe(m, sph(.013, 8), q0+dr*.018, n=14, cap=False)
    p.tube(m, [V(((.0800-.0155*t)*math.cos(16.2*t-.2), (.0800-.0155*t)*math.sin(16.2*t-.2), 1.11+1.53*t)) for t in [i/160 for i in range(161)]], .0095, 9)
    p.tube(m, [(-.34, 0, 4.86), (.34, 0, 4.86)], .0145, 12); [p.lathe(m, sph(.027, 9), (q*.35, 0, 4.86), n=20, cap=False) for q in (-1, 1)]; p.lathe(m, [(.050, -.03), (.062, -.02), (.062, .02), (.050, .03)], (0, 0, 4.86), n=32, cap=False)      # ladder rest
    slab(p, 'galv', .052, .088, .004, .0016, (0, -.0735, 1.28), R90, ch=.0004); text(p, 'blackprint', '1184', .019, (0, -.0752, 1.290), R90, .0003); text(p, 'blackprint', 'NYC DOT', .0085, (0, -.0752, 1.266), R90, .0003); [p.torus('galv', .0745, .0022, (0, 0, zq_), n=40, k=6) for zq_ in (1.245, 1.315)]
    for an, nm, zz in ((0, 'Broad St', 3.50), (PI/2, 'Exchange Pl', 3.74)):      # street name blades, landmark-district brown
        dx = V((math.cos(an), math.sin(an), 0)); w_ = .62 if an == 0 else .74; c_ = dx*(w_/2+.085)+V((0, 0, zz)); rot_ = (PI/2, 0, an); slab(p, 'signbrown', w_, .205, .018, .0032, c_+dx.cross(V((0, 0, 1)))*-.0016, rot_, ch=.0006); nn = dx.cross(V((0, 0, 1)))
        for q in (-1, 1): text(p, 'signwhite', nm, .135, c_+nn*(.0019*q), (PI/2, 0, an if q > 0 else an+PI), .0004, font='/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf'); bm_ = rpath(w_-.022, .183, .012, 6); p.tube('signwhite', [c_+dx*a_+V((0, 0, b_))+nn*(.0017*q) for a_, b_ in bm_], .0022, 5, closed=True)
        for q in (-.060, .060): p.torus('galv', .0585, .0045, (0, 0, zz+q), n=40, k=8, sq=1); p.box('galv', (.060, .012, .024), dx*.085+V((0, 0, zz+q)), rot=(0, 0, an), bevel=.002); [screw(p, dx*(.100+t_)+V((0, 0, zz+q))+nn*.0065, (PI/2, 0, an), .0075, 'galv') for t_ in (0,)]
    for i in range(8): a = i*PI/4+PI/8; p.cyl('bronze', .013, .026, (.249*math.cos(a), .249*math.sin(a), .056), n=6, bevel=.002); leaf_ = spl([V((.204*math.cos(a), .204*math.sin(a), .205)), V((.193*math.cos(a), .193*math.sin(a), .30)), V((.189*math.cos(a), .189*math.sin(a), .42)), V((.200*math.cos(a), .200*math.sin(a), .475))], 6); sweep(p, m, leaf_, [.030*math.sin(PI*(.16+.80*i_/(len(leaf_)-1))) for i_ in range(len(leaf_))], .006, (-math.sin(a), math.cos(a), 0), 12, 2)
    c = spl([V((0, 0, 5.28)), V((0, 0, 5.80)), V((.03, 0, 6.18)), V((.17, 0, 6.48)), V((.42, 0, 6.60)), V((.66, 0, 6.48)), V((.78, 0, 6.24)), V((.78, 0, 6.06))], 10); p.tube(m, c, [.042-.014*i/(len(c)-1) for i in range(len(c))], 16)
    def scroll(t0, R_, turn, r0=.0155, inside=1, turns=1.45):      # every scroll springs from the pipe itself
        j = int(t0*(len(c)-1)); tg = (c[j+1]-c[j-1]).normalized(); nr = V((tg.z, 0, -tg.x))*inside; C_ = c[j]+nr*(R_+.030); a0 = math.atan2(-nr.z, -nr.x); q = [C_+V((math.cos(a0+turn*2*PI*turns*t), 0, math.sin(a0+turn*2*PI*turns*t)))*R_*(1-.80*t**.85) for t in [i/64 for i in range(65)]]
        p.tube(m, q, [r0*(1-.45*i/64) for i in range(65)], 12); p.lathe(m, sph(r0*1.5, 9), q[-1], (PI/2, 0, 0), n=20, cap=False); d0 = (q[3]-q[0]).normalized(); sweep(p, m, [q[0]+d0*u*.085 for u in [i/6 for i in range(7)]], [.024*(1-i/6)+.006 for i in range(7)], .010, (0, 1, 0), 12, 2)
        for f_ in (.16, .34): k_ = int(f_*64); d_ = (q[k_+1]-q[k_-1]).normalized(); n_ = (q[k_]-C_).normalized(); sweep(p, m, [q[k_]+d_*.060*u+n_*(.006+.030*u*u)*-1 for u in [i/6 for i in range(7)]], [.016*math.sin(PI*(.15+.80*i/6)) for i in range(7)], .004, (0, 1, 0), 10, 2)
    scroll(.40, .165, 1); scroll(.60, .120, -1, .0135); scroll(.76, .085, 1, .0115); scroll(.30, .075, -1, .011, -1, 1.2)
    p.lathe(m, [(0, -.02), (.020, 0), (.030, .020), (.018, .045), (.010, .062), (.016, .078), (.010, .098), (0, .125)], c[int(.70*(len(c)-1))]+V((0, 0, .034)), n=24, cap=False)
    for t in (.22, .50, .70, .90): j = int(t*(len(c)-1)); p.lathe(m, [(.036, -.014), (.046, -.008), (.049, 0), (.046, .008), (.036, .014)], c[j], ((c[j+1]-c[j-1]).to_track_quat('Z', 'Y').to_euler()), 28, cap=False)
    o = (.78, 0, 5.74); p.lathe(m, [(.030, .330), (.046, .322), (.046, .300), (.036, .292), (.060, .272), (.078, .250), (.086, .228), (.092, .214), (.112, .202), (.138, .187), (.164, .168), (.188, .147), (.208, .124), (.224, .100), (.235, .078), (.240, .060), (.236, .050), (.226, .048), (.222, .062)], o, n=60, cap=False); [p.cyl('bronze', .006, .020, (o[0]+.233*math.cos(a), .233*math.sin(a), o[2]+.040), n=12) for a in [i*PI/3 for i in range(6)]]; p.lathe('reflector', [(.221, .050), (.13, .115), (.05, .125)], o, n=48, cap=False); p.lathe('frost', [(.222*math.cos(t)**.9, .050-.268*math.sin(t)) for t in [PI/2*i/26 for i in range(26)]]+[(0, -.218)], o, n=60, cap=False); p.lathe('lampglow', [(max(0, .048*math.sin(t)**.9), .010+.070*math.cos(t)) for t in [PI*i/18 for i in range(1, 18)]], o, n=28); return p
def bollard(name='bollard'):
    """straight bronze security bollard: shallow domed cap over a recessed reveal, bolted cover plate"""
    p = Prop(name); r = .108; p.lathe('bronzedirt', [(.172, 0), (.175, .002), (.175, .009), (.172, .0115), (.116, .0125), (.1120, .0125)], n=96, cap=False); p.lathe('seam', [(.1130, .0120), (.1085, .0135)], n=96, cap=False); [screw(p, (.146*math.cos(a), .146*math.sin(a), .0120), r=.0115, m='steeldirt') for a in [PI/4+i*PI/2 for i in range(4)]]
    p.lathe('dkbronzedirt', [(r, .010), (r, .848), (r-.002, .850), (.0980, .8505), (.0980, .8605), (r-.002, .861), (r, .863), (r, .918), (.1045, .9255), (.090, .9320), (.055, .9380), (0, .9402)], n=96, cap=False); p.lathe('lampglow', [(.0984, .8515), (.0984, .8595)], n=96, cap=False); [p.lathe('bronzedirt', [(r+.0008, z), (r+.0014, z+.0015), (r+.0014, z+.0065), (r+.0008, z+.008)], n=96, cap=False) for z in (.745, .765)]
    R = random.Random(11)      # knocks along the shin line, a torn sticker, and grit packed round the base
    for i in range(46): a = R.uniform(0, 2*PI); rr = .110+R.random()**2*.058; z_ = .0125 if rr > .114 else .013; p.lathe('grit', sph(R.uniform(.0012, .0042), 5), (rr*math.cos(a), rr*math.sin(a), z_), n=7, cap=False)
    for a0, z0_, w_, h_, mt, sd in ((-2.05, .575, .062, .040, 'stickerA', 2), (-1.30, .655, .034, .034, 'stickerB', 7)):
        bm = bmesh.new(); R2 = random.Random(sd); n_ = 44; nz_ = __import__('mathutils').noise; G = [[bm.verts.new(((r+.00035)*math.cos(a0+(u/n_-.5)*w_/r), (r+.00035)*math.sin(a0+(u/n_-.5)*w_/r), z0_+(v/n_-.5)*h_)) for u in range(n_+1)] for v in range(n_+1)]
        for v in range(n_):
            for u in range(n_):
                if u+v*.8+9*nz_.noise(V((u*.12, v*.12, sd)))+3.5*nz_.noise(V((u*.4, v*.4, sd))) < n_*1.28: bm.faces.new([G[v][u], G[v][u+1], G[v+1][u+1], G[v+1][u]])
        p.add(bm, mt, fix=False)
    return p

def capital(p, m, x, y, zp):
    """Corinthian capital: two rings of eight curling acanthus leaves, corner volutes, fleurons"""
    def leaf_(an, r0, z0_, hh, wd, curl):
        d = V((math.cos(an), math.sin(an), 0)); s = V((-d.y, d.x, 0)); bm = bmesh.new(); G = []; n, k = 10, 8
        for i in range(n+1):
            t = i/n; o = r0+.05+.10*t*t+curl*max(0, t-.62)**1.5*2.6; z = z0_+hh*(t if t < .82 else .82+.18*math.sin((t-.82)/.18*PI)*.55-.10*(t-.82)/.18); w = wd*(.62+.55*math.sin(PI*min(1, t*.85+.12)))*(1+.10*math.cos(t*PI*9))*(1 if t < .9 else .7); G.append([bm.verts.new(V((x, y, 0))+d*(o-.05*q*q+.030*math.cos(q*PI*3.5)*(1-.4*t))+s*w*q+V((0, 0, z))) for q in [j/k*2-1 for j in range(k+1)]])
        for a, b in zip(G, G[1:]): [bm.faces.new([a[j], a[j+1], b[j+1], b[j]]) for j in range(k)]
        ex = bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.05); p.add(bm, m)
    for i in range(8): leaf_(i*PI/4, .70, zp+14.62, .55, .26, .30); leaf_(i*PI/4+PI/8, .70, zp+14.66, .92, .25, .34)
    for i in range(4):
        an = PI/4+i*PI/2; d = V((math.cos(an), math.sin(an), 0)); c = V((x, y, zp+15.50))+d*1.16; pts = [V((x, y, zp+15.00))+d*.84, V((x, y, zp+15.35))+d*.92]+[c+d*.20*(1-t*.8)*math.cos(2.4-t*9)+V((0, 0, .20*(1-t*.8)*math.sin(2.4-t*9))) for t in [j/26 for j in range(27)]]; sweep(p, m, pts, [.095]*2+[.095-.03*j/26 for j in range(27)], .030, (-d.y, d.x, 0), 12, 4); f = V((math.cos(i*PI/2), math.sin(i*PI/2), 0)); p.lathe(m, [(0, -.10), (.13, -.06), (.16, .02), (.10, .08), (0, .10)], V((x, y, zp+15.62))+f*1.06, (0, PI/2, i*PI/2), 20)
def pediment(p, m, z0, hw, ph):
    """draped figure group for the gable, blended into one carved mass with a voxel remesh"""
    R = random.Random(8); t_ = Prop('_fig'); cap = lambda a, b, r0, r1: (t_.tube(m, [a, a.lerp(b, .5), b], [r0, (r0+r1)/2, r1], 12), t_.lathe(m, sph(r0, 8), a, n=12), t_.lathe(m, sph(r1, 8), b, n=12)); xs = (-11.9, -9.1, -6.5, -3.7, -1.45, 0, 1.45, 3.7, 6.5, 9.1, 11.9)
    for i, x in enumerate(xs):
        env = (1-abs(x)/hw)*ph*.93-.55; H_ = max(.55, min(4.3, env)); s = 1 if x < 0 else -1; u = H_/7.6*(.42 if abs(x) == 1.45 else 1); y = .12-(.35 if abs(x) == 1.45 else 0); low = abs(x) > 8.5; c = lambda a, b, d=0: V((x+a*u*s, y-d*u, z0+b*u))
        if low:       # reclining or crouched toward the corners
            u = H_/3.4; c = lambda a, b, d=0: V((x+a*u*s, y-d*u, z0+b*u)); cap(c(-1.6, .45), c(.2, .75), .46*u, .62*u); cap(c(.2, .75), c(.75, 2.1), .60*u, .52*u); cap(c(.8, 2.1), c(.95, 2.55), .22*u, .2*u); t_.lathe(m, sph(.40*u, 10), c(1.0, 2.95), n=14); cap(c(.9, 2.0, .3), c(1.7, .9, .5), .2*u, .16*u); cap(c(-1.6, .45), c(-2.6, .22, .2), .34*u, .16*u); cap(c(.45, 1.9, .4), c(-.5, 1.3, .7), .19*u, .15*u); continue
        ln = R.uniform(-.35, .35); k = R.choice((-1, 1)); hip, ch = c(ln*.5, 3.9), c(ln, 5.3); cap(c(-.42, .2, .1), hip, .30*u, .62*u); cap(c(.45, .2, .5 if k > 0 else .0), hip, .30*u, .62*u); cap(hip, ch, .66*u, .74*u); cap(c(ln-.75, 5.75), c(ln+.75, 5.75), .30*u, .30*u); cap(ch, c(ln*1.1, 6.35), .4*u, .24*u); t_.lathe(m, [(max(0, r*.86), z*1.16) for r, z in sph(.52*u, 12)], c(ln*1.2+.1, 6.95, .12), n=16); t_.lathe(m, sph(.40*u, 10), c(ln*1.2-.18, 7.15, -.05), n=14); t_.lathe(m, sph(.17*u, 8), c(ln*1.2+.5, 6.85, .2), n=10)
        for j in range(9): a = j/8*2-1; cap(c(a*.95, .05, .5*(1-a*a)+.15), c(ln*.6+a*.50, 3.9, .5*(1-a*a)), R.uniform(.13, .22)*u, .10*u)      # drapery folds
        cap(c(ln-.7, 5.4, .5), c(ln+.75, 3.7, .6), .15*u, .22*u)
        if x == 0: arms = (((-1.0, 5.7), (-2.2, 5.1), (-3.2, 4.6)), ((1.0, 5.7), (2.2, 5.1), (3.2, 4.6)))
        else: arms = (((-.95, 5.7), (-1.35, 4.5), (-.5+R.uniform(-.5, .4), 3.9)), ((.95, 5.7), (1.6, 4.8+R.uniform(-.3, .5)), (2.1+R.uniform(-.3, .4), 4.2+R.uniform(-.8, 1.3))))
        for q in arms: A, B, C = [c(a+ln, b, .15*w) for w, (a, b) in enumerate(q)]; cap(A, B, .24*u, .19*u); cap(B, C, .19*u, .13*u); t_.lathe(m, sph(.18*u, 8), C, n=12)
        if i % 2: cap(c(1.9, 0, .2), c(2.1, 4.6, .2), .16*u, .12*u); t_.box(m, (1.3*u, .8*u, 1.0*u), c(1.5, .5, .1), bevel=.05)
    for q in range(26): x = R.uniform(-13.5, 13.5); r = R.uniform(.10, .26); t_.lathe(m, sph(r, 7), (x, .05, z0+r*.5), n=10)
    o = bpy.data.objects.new('_f', bpy.data.meshes.new('_f')); t_.bm.to_mesh(o.data); t_.bm.free(); Prop.all.pop('_fig'); bpy.context.scene.collection.objects.link(o); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .034; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 2; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(me); p.add(bm, 'leadcoat', fix=False); p.box(m, (1.3, 2.78, .80), (0, .1, z0+ph+.12), bevel=.06)
    W = 42; zc = z0-3.95      # upper block: stone courses, window surrounds, sills and glazing bars
    lion = Prop('_lion'); lh = lambda c_, r_, sc=(1, 1, 1): [setattr(v, 'co', V((v.co.x*sc[0]+c_[0], v.co.y*sc[1]+c_[1], v.co.z*sc[2]+c_[2]))) for v in bmesh.ops.create_icosphere(lion.bm, subdivisions=2, radius=r_)['verts']]
    lh((0, 0, 0), .20, (1.05, .6, 1.1)); lh((0, -.13, .0), .125, (1, .9, 1)); lh((0, -.22, -.055), .075, (1, 1, .8)); [lh((q*.045, -.215, .055), .030) for q in (-1, 1)]; [lh((.20*math.cos(a), -.03, .21*math.sin(a)), .060, (1, 1.1, 1)) for a in [2*PI*q/12 for q in range(12)]]; lm = bpy.data.meshes.new('_l'); lion.bm.to_mesh(lm); lion.bm.free(); Prop.all.pop('_lion')
    for i in range(25): bm = bmesh.new(); bm.from_mesh(lm); [bm.loops.layers.uv.remove(q) for q in list(bm.loops.layers.uv)]; p.add(bm, m, (-20.4+i*1.7, -1.22, zc+3.63))
    for i in range(125):      # egg and dart under the cornice
        x = -20.9+i*.337; p.lathe(m, [(0, -.16), (.07, -.12), (.105, -.02), (.095, .07), (.05, .11)], (x, -.62, zc+3.18), n=8, cap=False) if i % 1 == 0 else 0
    p.b2(m, (-W/2, -.60, zc+3.27), (W/2, .2, zc+3.34), bevel=.02); [p.b2(m, (-W/2, -.35-.05*q, zc+.30+.36*q), (W/2, .1, zc+.34+.36*q), bevel=.01) for q in (0, 1)]; p.b2(m, (-W/2, -.50, zc+1.02), (W/2, .1, zc+1.16), bevel=.03)
    for i in range(112): x = -20.6+i*.371; p.lathe(m, [(.10, 47.34), (.10, 47.40), (.055, 47.43), (.075, 47.50), (.105, 47.60), (.085, 47.72), (.045, 47.84), (.060, 47.90), (.10, 47.93), (.10, 47.98)], (x, 1.22, 0), n=8, cap=False) if i % 14 else p.b2(m, (x-.28, .96, 47.2), (x+.28, 1.48, 48.1), bevel=.03)
    for i in range(7):      # iron railings between the columns
        x0 = -15.48+i*5.16; x0, x1 = max(-15.6, x0+1.2), min(15.6, x0+5.16-1.2); [p.b2('castblack', (x0, .55, zp_), (x1, .61, zp_+.06), bevel=.01) for zp_ in (9.15, 9.98, 10.14)]; [p.cyl('castblack', .014, .96, (x0+.11*q, .58, 9.17), n=6, bevel=0) for q in range(1, int((x1-x0)/.11))]
        xb = -16.5+(i+.5)*33/7; p.b2('granitec', (xb-1.62, -.22, 3.92), (xb+1.62, .5, 4.16), bevel=.03); p.b2('granitec', (xb-1.42, -.12, 3.62), (xb+1.42, .5, 3.92), bevel=.03); [p.box('granitec', (.24, .34, .55), (xb+q*1.34, -.12, 3.72), bevel=.05) for q in (-1, 1)]; [p.box('granitec', (.26, .60, .42), (xb+q*1.15, -.42, 4.36), bevel=.08) for q in (-1, 1)]; p.box('granitec', (.42, .40, .62), (xb, -.02, 8.34), bevel=.05, taper=.75)
    for i in range(13):
        x = -18+i*3
        for a, b in ((38.5, 41.2), (42.4, 45)):
            p.b2(m, (x-1.05, .96, a-.24), (x+1.05, 1.2, a), bevel=.03); p.b2(m, (x-1.0, 1.04, b), (x+1.0, 1.2, b+.26), bevel=.03)
            for s in (-1, 1): p.b2(m, (x+s*.90-.10, 1.05, a), (x+s*.90+.10, 1.2, b), bevel=.02)
            p.b2('castblack', (x-.035, 1.09, a), (x+.035, 1.14, b), bevel=.01); p.b2('castblack', (x-.8, 1.09, (a+b)/2-.035), (x+.8, 1.14, (a+b)/2+.035), bevel=.01)
