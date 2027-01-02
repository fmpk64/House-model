"""The pieces within arm's reach of Side B's entrance, where the visitor stands closest: security gates, window display, threshold,
mat and the two planters outside. These get far more triangles than the rest of the mall."""
import kit as K, props_hi as P, props_web as Wb
from kit import *
import random
from props_hi import slab, sweep, screw, spl, label, rpath, leaf3, sm01, R90
def arch(w, z0, z1, r, n=14, st=.09):
    """upright, rounded corner, top, rounded corner, upright, as (y, z); straight runs are cut so light can vary along them"""
    L = [(-w, z0+(z1-r-z0)*i/max(1, int((z1-r-z0)/st))) for i in range(int((z1-r-z0)/st))]; A = [(-w+r-r*math.cos(a), z1-r+r*math.sin(a)) for a in [PI/2*i/n for i in range(n+1)]]; h = L+A; return h+[(-y, z) for y, z in h[::-1]]
MATS['easgray'] = dict(c='b9bcbd', r=.5); MATS['redlens'] = dict(c='5a0f0f', r=.18)
def plate(p, m, outer, holes, th, r=.008, seam=None, st=.05, k=5):
    """moulded flat frame in the yz plane, thickness th, rounded edges, with rounded-rectangle holes. Each loop is (y, z, w, h, radius)"""
    bm = bmesh.new(); side = {1: [], -1: []}; sm = bmesh.new()
    def loop(L, off):
        y0, z0, w, h, rad = L; P_ = rpath(w-2*off, h-2*off, max(.002, rad-off), 9); base = rpath(w, h, rad, 9); q = []; n = len(P_)
        for i in range(n):
            (a, c), (d, e) = P_[i], P_[(i+1) % n]; u = max(1, round(math.dist(base[i], base[(i+1) % n])/st)); q += [(y0+a+(d-a)*t/u, z0+c+(e-c)*t/u) for t in range(u)]
        return q
    for L, sg in [(outer, 1)]+[(h, -1) for h in holes]:
        rows = [(r*(1-math.cos(a)), s*(th/2-r+r*math.sin(a)) ) for s, A in ((-1, [PI/2*(k-i)/k for i in range(k+1)]), (1, [PI/2*i/k for i in range(k+1)])) for a in A]
        R_ = [[bm.verts.new((x, y, z)) for y, z in loop(L, sg*o)] for o, x in rows]
        for A, B in zip(R_, R_[1:]): [bm.faces.new((A[i], A[(i+1) % len(A)], B[(i+1) % len(A)], B[i])) for i in range(len(A))]
        side[-1].append(R_[0]); side[1].append(R_[-1])
        if seam: A, B = [[sm.verts.new((x, y, z)) for y, z in loop(L, -sg*.0003)] for x in (-.0005, .0005)]; [sm.faces.new((A[i], A[(i+1) % len(A)], B[(i+1) % len(A)], B[i])) for i in range(len(A))]
    for s in side:
        E = [bm.edges.get((l[i], l[(i+1) % len(l)])) for l in side[s] for i in range(len(l))]; bmesh.ops.triangle_fill(bm, use_beauty=True, edges=E, normal=(s, 0, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); p.add(bm, m, grain='z')
    if seam: p.add(sm, seam)
def gate(name='gate'):
    """ordinary store anti-theft pedestal: light gray ABS open frame with two loops, 54 in tall and 14 in wide, standing in a deeper base
    cover that holds the electronics, a sounder and a red alarm lamp (unlit). Runs along y"""
    p = Prop(name); H_, W_ = 1.370, .358; b = .044; z0 = .10; zm = .775
    plate(p, 'easgray', (0, (H_+z0)/2, W_, H_-z0, .085), [(0, (zm+b/2+H_-b)/2, W_-2*b, H_-b-zm-b/2, .048), (0, (.205+zm-b/2)/2, W_-2*b, zm-b/2-.205, .048)], .030, .0095, 'seam')
    def skin(m, rows):
        bm = bmesh.new(); R_ = [[bm.verts.new((x, y, z)) for x, y in rpath(w, l, r, 8)] for w, l, r, z in rows]
        for a, c in zip(R_, R_[1:]): [bm.faces.new((a[i], a[(i+1) % len(a)], c[(i+1) % len(a)], c[i])) for i in range(len(a))]
        bm.faces.new(R_[-1]); p.add(bm, m, grain='y')
    skin('rubber', [(.101, .405, .024, 0), (.101, .405, .024, .005), (.096, .400, .022, .006)])
    skin('easgray', [(.100, .404, .024, .006), (.1015, .4055, .0245, .009), (.100, .404, .024, .060), (.098, .402, .023, .120), (.095, .399, .022, .165), (.091, .395, .021, .182), (.083, .387, .019, .194), (.070, .374, .016, .2005), (.050, .366, .012, .2025), (.033, .361, .010, .2030)])
    for x in (-1, 1):
        rz = (PI/2, 0, x*PI/2); X = x*.0490
        slab(p, 'redlens', .072, .020, .006, .0035, (X-.0006*x, 0, .150), rz, ch=.0012, n=6)
        for i in range(7): slab(p, 'seam', .0022, .022, .001, .0010, (x*.0496, x*(.095+i*.0062), .148), rz, ch=.0002, n=3)      # sounder slots
        for y in (-.178, .178): p.lathe('seam', [(.0052, .0003), (0, .0003)], (x*.0503, y, .034), (0, x*PI/2, 0), 14, cap=False); p.lathe('silver', [(.0042, .0004), (.0036, .0009), (.0014, .0009), (.0010, .0002), (0, .0002)], (x*.0503, y, .034), (0, x*PI/2, 0), 12, cap=False)
    for y in (-1, 1): p.box('seam', (.0008, .0012, .175), (0, y*.2030, .093), bevel=0, sub=.05)
    return p
FD_ = os.path.join(HERE, 'fonts')+'/'
def threshold(name, x0, x1):
    """ribbed aluminium threshold in the opening, with a countersunk screw every 40 cm"""
    p = Prop(name); pr = [(-.105, 0), (-.085, .0085)]; n = 11
    for i in range(n): y = -.080+.160*i/(n-1)-.0; pr += [(y-.0045, .0100), (y+.0030, .0100), (y+.0042, .0080), (y+.0092, .0080)] if i < n-1 else [(y-.0045, .0100), (y+.003, .0100)]
    pr += [(.105, 0)]; bm = bmesh.new(); N_ = max(1, int((x1-x0)/.2)); C = [[bm.verts.new((x0+(x1-x0)*i/N_, y, z)) for y, z in pr] for i in range(N_+1)]
    for a, b in zip(C, C[1:]):
        for j in range(len(pr)-1): bm.faces.new((a[j], b[j], b[j+1], a[j+1]))
    p.add(bm, 'alu', grain='x', smooth=False, fix=False)
    for i in range(int((x1-x0)/.4)+1): x = x0+.10+i*(x1-x0-.2)/int((x1-x0)/.4); [p.lathe('silver', [(.0075, .0101), (.0068, .0108), (.0030, .0108), (.0022, .0096), (0, .0096)], (x, y, 0), n=14, cap=False) for y in (-.056, .056)]
    return p
def entry_mat(name, w, d):
    """recessed-look entrance mat: ribbed pile between rubber scraper bars, in an aluminium frame"""
    p = Prop(name); b = .032; p.b2('felt', (-w/2+.01, -d/2+.01, .001), (w/2-.01, d/2-.01, .004), bevel=0, sub=.3)
    for s in (-1, 1):
        p.box('alu', (w, b, .014), (0, s*(d/2-b/2), .007), bevel=.0045, seg=2, grain='x', sub=.25); p.box('alu', (b, d-2*b, .014), (s*(w/2-b/2), 0, .007), bevel=.0045, seg=2, grain='y', sub=.2)
    n = int((d-2*b-.01)/.026)
    for i in range(n):
        y = -d/2+b+.005+(i+.5)*(d-2*b-.01)/n; ru = i % 4 == 3; p.box('rubber' if ru else 'matpile', (w-2*b-.006, .010 if ru else .0215, .0125 if ru else .0135), (0, y, .0064), bevel=.0028, seg=1, grain='x', sub=.25)
    return p
MATS['matpile'] = dict(c='3b3d41', r=1, map='fabric', n='fabric_n', m=.10)
def window_speaker():
    """the bookshelf speaker with its back finished properly, because the window display is seen from behind"""
    p = P.bookshelf_speaker('bs_window', 'whitegloss'); y = .27/2; B = (-PI/2, 0, 0); bk = (PI/2, 0, PI)
    for x in (-1, 1):
        for z in (.066, .124): screw(p, (x*.033, y+.0021, z), B, .0026, 'silver')
    for z in (.118,): p.box('seam', (.070, .0006, .0008), (0, y+.0022, z-.006), bevel=0)
    text(p, 'whiteprint', 'SIDE B AUDIO', .0082, (0, y+.0024, .1165), bk, .0003, FD_+'josefin-sans-600.ttf', 1.12); text(p, 'whiteprint', '8 ohm   30-120 W', .0048, (0, y+.0024, .0745), bk, .0003, FD_+'josefin-sans-600.ttf', 1.05); text(p, 'redprint', '+', .009, (.024, y+.0024, .095), bk, .0003); text(p, 'whiteprint', '-', .009, (-.024, y+.0024, .095), bk, .0003)
    p.lathe('blackmatte', [(.0345, .0002), (.0400, .0004), (.0412, .0016), (.0405, .0030), (.0370, .0032), (.0335, .0010), (.0300, -.006)], (0, y, .245), B, 48, cap=False)
    p.lathe('lampblack', [(.0345, .0006), (.0240, .0005), (.0120, .0004), (0, .0004)], (0, y, .245), B, 40, cap=False)      # dark port mouth
    slab(p, 'silver', .052, .020, .002, .0008, (0, y, .182), B, ch=.0002, n=4); text(p, 'blackprint', 'No. 0114', .0070, (0, y+.0011, .182), bk, .0003, FD_+'josefin-sans-600.ttf', 1.08)
    return p
window_speaker.__name__ = 'window_speaker'
def window_turntable(): return P.turntable('turntable_window')
Wb.N.update(bs_window=17000, turntable_window=24000, amp_window=9000); Wb.SPLIT.update(bs_window=('whitegloss', .028))
import sys; _me = sys.modules[__name__]
window_speaker = Wb.web('window_speaker', _me); window_turntable = Wb.web('window_turntable', _me)
def plinth(name='windowplinth', w=1.30, d=.54, h=.445):
    """oak display plinth: mitred case on a recessed steel base, open niche toward the shop with a shelf light, felt pads and price cards"""
    p = Prop(name); t = .030; z0 = .055; s = .11
    p.box('blacksteel', (w-.09, d-.09, z0), (0, 0, z0/2), bevel=.002, sub=.2); p.box('oak', (w, d, t), (0, 0, h-t/2), bevel=.0035, seg=3, grain='x', sub=s); p.box('oak', (w-.002, d-.002, t), (0, 0, z0+t/2), bevel=.0035, seg=3, grain='x', sub=s)
    for x in (-1, 1): p.box('oak', (t, d-.001, h-z0-2*t-.003), (x*(w/2-t/2-.0005), 0, (h+z0)/2), bevel=.0025, seg=2, grain='z', sub=s)
    p.box('oak', (w-2*t, .016, h-z0-2*t), (0, -d/2+.012, (h+z0)/2), bevel=0, grain='x', sub=s); p.box('walnutfine', (w-2*t, .012, h-z0-2*t), (0, -.105, (h+z0)/2), bevel=0, grain='x', sub=s)
    for x in (-.235, .235): p.box('oak', (.020, .355, h-z0-2*t), (x, .0815, (h+z0)/2), bevel=.0015, grain='z', sub=s)
    for z in (h-t-.0012, z0+t+.0012):
        for q in (-1, 1): p.box('seam', (.006, d-.006, .0022), (q*(w/2-.0042), 0, z), bevel=0)
        p.box('seam', (w-.006, .006, .0022), (0, -d/2+.0062, z), bevel=0)
    for x in (-.43, 0, .43): p.box('led', (.34 if x else .40, .006, .004), (x, d/2-.040, h-t-.004), bevel=0)
    p.lathe('blackmatte', [(.026, .0002), (.026, .0022), (.0235, .0030), (.019, .0026), (.0185, -.004), (0, -.004)], (.0, .205, h), n=28, cap=False)      # cable grommet
    # price card in an acrylic holder, facing the mall, and a brass maker's plate toward the shop
    p.box('tissue', (.105, .0012, .070), (.0, -.235, h+.040), bevel=0, rot=(-.22, 0, 0)); p.box('clearglass', (.112, .0030, .078), (.0, -.2325, h+.041), bevel=0, rot=(-.22, 0, 0)); p.box('clearglass', (.112, .045, .003), (0, -.222, h+.0015), bevel=0)
    text(p, 'blackprint', 'Open Water, pressed 2027', .0075, (.0, -.2375, h+.050), (PI/2-.22, 0, 0), .0002, FD_+'josefin-sans-600.ttf'); text(p, 'blackprint', 'PLAYING NOW', .0120, (.0, -.2400, h+.028), (PI/2-.22, 0, 0), .0002, FD_+'josefin-sans-600.ttf', 1.1)
    slab(p, 'brass', .085, .018, .002, .0012, (w/2-.10, d/2-.0005, h-t/2), (-PI/2, 0, 0), ch=.0003, n=4)
    # cables: speaker leads to the grommet, and down to the amplifier in the niche
    zc = h+.0032
    for x, q in ((-.43, -1), (.43, 1)):
        for e, m in ((-.012, 'cablejk'), (.012, 'redprint')): c = spl([V((x+e, .135, h+.095)), V((x+e*.9, .172, h+.088)), V((x+e*.7-q*.01, .192, h+.035)), V((x-q*.05+e*.3, .200, zc+.001)), V((x-q*.20, .214+e*.3, zc)), V((q*.07, .209+e*.4, zc+.001)), V((q*.020, .206+e*.4, h+.006)), V((q*.012, .205+e*.3, h-.02))], 7); p.tube(m, c, .0023, 7)
    c = spl([V((-.05, .150, h+.035)), V((-.05, .185, h+.030)), V((-.035, .198, zc+.002)), V((-.012, .205, h+.005)), V((-.008, .205, h-.02))], 6); p.tube('cablejk', c, .0026, 7); return p
def planter_near(name='planter_near', l=1.5, w=.46, seed=7):
    """cast planter with a rolled rim and shadow gap, filled with three kinds of leafy plants in real soil"""
    p = Prop(name); R = random.Random(seed); H_ = .50; rows = [(.05, .035, .012), (.05, 0, .020), (.056, -.004, .022), (H_-.050, -.004, .022), (H_-.044, 0, .020), (H_-.040, 0, .020), (H_-.036, -.012, .026), (H_-.008, -.012, .026), (H_-.002, -.009, .024), (H_, -.002, .020), (H_, .020, .012), (H_-.004, .026, .010), (H_-.07, .030, .010)]
    bm = bmesh.new(); S_ = []
    def ring(i, r, z):
        q = []; P_ = rpath(w-2*i, l-2*i, max(.004, r), 5); n = len(P_)
        for a in range(n):
            A, B = P_[a], P_[(a+1) % n]; k = max(1, int(math.hypot(A[0]-B[0], A[1]-B[1])/.16)); q += [(A[0]+(B[0]-A[0])*t/k, A[1]+(B[1]-A[1])*t/k) for t in range(k)]
        return [bm.verts.new((y, x, z)) for x, y in q]
    L = []
    zs = []
    for z, i, r in rows: zs.append((z, i, r))
    fine = [zs[0], zs[1], zs[2]]+[(zs[2][0]+(zs[3][0]-zs[2][0])*t/4, -.004, .022) for t in (1, 2, 3)]+zs[3:]; base = None; A = []
    for z, i, r in fine: q = ring(0, .020, z); s = [(1-2*i/w), (1-2*i/l)]; [setattr(v, 'co', V((v.co.x*s[1], v.co.y*s[0], z))) for v in q]; A.append(q)
    for a, b in zip(A, A[1:]): [bm.faces.new((a[j], a[(j+1) % len(a)], b[(j+1) % len(a)], b[j])) for j in range(len(a))]
    p.add(bm, 'cream'); p.box('blacksteel', (l-.10, w-.10, .05), (0, 0, .025), bevel=.002)
    from mathutils import noise as nz; bm = bmesh.new(); nx, ny = 34, 11; lx, ly = l-.06, w-.06; g = [[bm.verts.new((-lx/2+lx*i/nx, -ly/2+ly*j/ny, H_-.050+.016*nz.noise(V((i*.9, j*.9, seed)))+.010*nz.noise(V((i*.3, j*.3, 4))))) for i in range(nx+1)] for j in range(ny+1)]
    for j in range(ny): [bm.faces.new((g[j][i], g[j][i+1], g[j+1][i+1], g[j+1][i])) for i in range(nx)]
    p.add(bm, 'soil', fix=False)
    for i in range(110): s = R.uniform(.007, .019); p.box(('bark', 'pebB', 'bark')[i % 3], (s*1.7, s, s*.6), (R.uniform(-lx/2, lx/2)*.97, R.uniform(-ly/2, ly/2)*.95, H_-.046+R.uniform(0, .008)), bevel=s*.2, rot=(R.uniform(-.5, .5), R.uniform(-.5, .5), R.random()*6))
    z = H_-.045
    for i in range(7):          # tall strap-leaved plants
        c = V((-l/2+.16+i*(l-.32)/6+R.uniform(-.03, .03), R.uniform(-.06, .06), z))
        for j in range(13): a = j*2.4+i; t = j/12; d = V((math.cos(a)*(.95-.75*t), math.sin(a)*(.95-.75*t), .55+.85*t)); leaf3(p, c+V((math.cos(a), math.sin(a), 0))*.012, d, R.uniform(.40, .56)*(.82+.30*math.sin(t*PI)), .105, R.uniform(.25, .75)*(1-.6*t), R.uniform(-.25, .25), .03, j, m='leaflt' if (i+j) % 5 == 0 else 'leaf', shape=.80, n=11, k=4)
    for i in range(16):         # broad low leaves that spill over the rim
        s = 1 if i % 2 else -1; c = V((-l/2+.10+i*(l-.20)/15, s*(w/2-.10)+R.uniform(-.02, .02), z))
        for j in range(6): a = s*PI/2+R.uniform(-1.3, 1.3); pt = R.uniform(.05, .13); leaf3(p, c, (math.cos(a), math.sin(a), R.uniform(.45, 1.3)), R.uniform(.15, .23), .36, R.uniform(.3, .8), R.uniform(-.4, .4), .05, j, pt, m='leaflt' if R.random() < .35 else 'leaf', n=8, k=4)
    return p

def frame_trim(name, edges, hd, bays):
    """what a shopfront joiner adds to plain frames: glazing beads and black gaskets round each pane, screws, a brushed kick plate and a door pull side stop"""
    p = Prop(name, 'vertex')
    for a, b in bays:
        for s in (-1, 1):
            y = s*.0135
            p.box('gasket', (b-a, .010, .008), ((a+b)/2, y, .119), bevel=.002, grain='x', sub=.25); p.box('blacksatin', (b-a, .016, .016), ((a+b)/2, s*.027, .123), bevel=.0035, seg=2, grain='x', sub=.25)
            for x, q in ((a, 1), (b, -1)): p.box('gasket', (.008, .010, hd-.15), (x+q*.004, y, .12+(hd-.15)/2), bevel=.002, grain='z', sub=.3); p.box('blacksatin', (.016, .016, hd-.15), (x+q*.008, s*.027, .12+(hd-.15)/2), bevel=.0035, seg=2, grain='z', sub=.3)
            n = max(2, int((b-a)/.45))
            for i in range(n+1): x = a+.07+(b-a-.14)*i/n; p.lathe('silver', [(.0048, 0), (.0042, .0010), (.0016, .0010), (.0012, .0002), (0, .0002)], (x, s*.035, .123), (-s*PI/2, 0, 0), 12, cap=False)
            p.box('alu', (b-a-.03, .0016, .078), ((a+b)/2, s*.0607, .054), bevel=.0006, grain='x', sub=.25)
            for i in range(n+1):
                for z in (.024, .084): x = a+.035+(b-a-.07)*i/n; p.lathe('silver', [(.0042, 0), (.0036, .0010), (.0014, .0010), (.0010, .0002), (0, .0002)], (x, s*.0615, z), (-s*PI/2, 0, 0), 12, cap=False)
    return p
MATS['gasket'] = dict(c='131415', r=.8)
