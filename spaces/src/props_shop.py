"""Detailed props for the hi-fi shop. Origin of each prop is the middle of its footprint, at the bottom; front faces -Y."""
from kit import *
import random
def knob(p, m, r, h, at, mark='whitegloss'):   # knob pointing to -Y
    p.cyl(m, r, h, at, rot=(PI/2, 0, 0), n=28, bevel=.002); p.box(mark, (.0016, .0012, r*.7), (at[0], at[1]-h-.0003, at[2]+r*.5), bevel=0)
def feet(p, w, d, r=.018, h=.012, m='rubber'):
    for x in (-1, 1):
        for y in (-1, 1): p.cyl(m, r, h, (x*w, y*d, 0), n=14)

def turntable(name='turntable', wood='walnut', lid=False):
    p = Prop(name); feet(p, .175, .135, .024, .022, 'blackmatte')
    p.box(wood, (.45, .36, .052), (0, 0, .049), bevel=.004, seg=2, grain='x'); p.box('alu', (.442, .352, .006), (0, 0, .078), bevel=.0015, grain='x')
    c = (-.055, .0, .081)
    p.lathe('blackmatte', [(.152, 0), (.152, .004)], c, n=48); p.lathe('alu', [(.140, .004), (.149, .006), (.1515, .010), (.1515, .020), (.149, .023), (.143, .0235)], c, n=56)
    p.lathe('rubber', [(.146, .0235), (.146, .0262)], c, n=48)
    g = [(.1505, .0262), (.151, .0272), (.149, .0282)]; r = .146
    while r > .062: g += [(r, .0279), (r-.0012, .0283)]; r -= .0075 if int(r*1000) % 4 else .011
    p.lathe('vinyl', g+[(.056, .0281), (.051, .0278)], c, n=56, cap=False); p.lathe('conetan', [(.051, .0279), (.0502, .0284), (.004, .0284)], c, n=32, cap=False); p.cyl('chrome', .0036, .016, (c[0], c[1], c[2]+.027), n=10)
    a = (.165, .115, .081)   # tonearm
    p.lathe('alu', [(.034, 0), (.034, .004), (.030, .006), (.022, .007), (.022, .022), (.019, .024)], a, n=32); p.cyl('blackgloss', .014, .024, (a[0], a[1], a[2]+.024), n=20)
    z = a[2]+.040; tip = V((.060, -.083, c[2]+.040)); s = V((a[0], a[1], z)); q = [s.lerp(tip, t)+V((.012*math.sin(t*PI*2), 0, .0)) for t in [i/14 for i in range(15)]]
    d = (s-tip).normalized(); p.tube('chrome', q, .0042, 10); p.tube('chrome', [s, s+d*.045], .0045, 10); ry = math.atan2(d.y, d.x)
    p.cyl('blackmatte', .0155, .026, s+d*.038, rot=(0, PI/2, ry), n=24, bevel=.002); p.cyl('alu', .0158, .005, s+d*.046, rot=(0, PI/2, ry), n=24)
    e = tip-d*.016; p.box('blackmatte', (.040, .016, .005), e+V((0, 0, .001)), rot=(0, 0, ry), bevel=.001); p.box('copper', (.018, .014, .012), e+V((0, 0, -.006)), rot=(0, 0, ry), bevel=.001); p.tube('alu', [e+V((.010, .006, 0)), e+V((.016, .022, .006))], .0012, 6)
    p.box('alu', (.006, .010, .03), (a[0]+.038, a[1]-.012, a[2]+.015)); p.cyl('chrome', .017, .006, (-.19, -.145, .081), n=28); p.cyl('alu', .011, .004, (-.145, -.15, .081), n=20); p.cyl('indicator', .0025, .002, (-.19, -.118, .081), n=8)
    p.box('blackmatte', (.006, .05, .003), (.196, -.09, .082)); p.box('alu', (.016, .012, .008), (.196, -.082, .086))
    for x in (-.15, .15): p.box('blackmatte', (.04, .018, .03), (x, .172, .088))
    return p

def driver(p, at, R, cone='cone', n=32, phase=True):      # faces -Y
    r = (PI/2, 0, 0); p.lathe('alu', [(R*1.0, 0), (R*1.0, .004), (R*.97, .0055), (R*.90, .0055), (R*.89, .002)], at, r, n, cap=False)
    p.lathe('rubber', [(R*.89, .002), (R*.865, .0065), (R*.82, .0085), (R*.775, .0065), (R*.75, .001)], at, r, n, cap=False)
    p.lathe(cone, [(R*.75, .001), (R*.55, -.010*R/.08), (R*.30, -.022*R/.08)], at, r, n, cap=False)
    if phase: p.lathe('copper', [(R*.30, -.022*R/.08), (R*.29, -.012*R/.08), (R*.16, .0), (.0, .004)], at, r, 20, cap=False)
    else: p.lathe('cone', [(R*.34, -.019*R/.08), (R*.25, -.009*R/.08), (R*.12, -.004*R/.08), (0, -.003*R/.08)], at, r, 20, cap=False)
    for i in range(6): a = i*PI/3+.3; p.cyl('blackmatte', .0032, .0012, (at[0]+R*.945*math.cos(a), at[1]-.0052, at[2]+R*.945*math.sin(a)), r, 6, 0)
def tweeter(p, at, R=.05):
    r = (PI/2, 0, 0); p.lathe('blackmatte', [(R, 0), (R, .003), (R*.96, .004), (R*.60, -.004), (R*.32, -.007)], at, r, 32, cap=False); p.lathe('alu', [(R*.32, -.007), (R*.25, -.001), (R*.13, .003), (0, .0042)], at, r, 20, cap=False)
def bookshelf_speaker(name, fin, cone='cone'):
    p = Prop(name); w, d, h = .20, .27, .345; p.box(fin, (w, d, h), (0, 0, h/2+.004), bevel=.006, seg=2, sub=.09)
    p.box('blackmatte', (w-.012, .004, h-.012), (0, -d/2-.001, h/2+.004), bevel=.0015, sub=.09); y = -d/2-.003; driver(p, (0, y, .118), .078, cone); tweeter(p, (0, y, .268)); p.box('alu', (.03, .001, .007), (0, y-.0003, .018), bevel=0); return p
def tower_speaker(name='tower_speaker', fin='walnut'):
    p = Prop(name); w, d, h = .25, .36, 1.12; p.box(fin, (w, d, h), (0, 0, h/2+.045), bevel=.012, seg=2, sub=.14); p.box('blackgloss', (w-.02, .008, h-.03), (0, -d/2-.003, h/2+.045), bevel=.002, sub=.14)
    y = -d/2-.0075; driver(p, (0, y, .26), .098, n=36, phase=False); driver(p, (0, y, .475), .098, n=36, phase=False); driver(p, (0, y, .74), .075, 'conetan'); tweeter(p, (0, y, .93), .056)
    p.box('blacksteel', (w+.07, d+.05, .014), (0, 0, .034), bevel=.003)
    for x in (-1, 1):
        for q in (-1, 1): p.cyl('chrome', .003, .027, (x*.145, q*.19, 0), r2=.011, n=14); p.cyl('chrome', .013, .008, (x*.145, q*.19, .041), n=16)
    return p

def tube_amp(name='tube_amp'):
    p = Prop(name); feet(p, .17, .11); p.box('blackgloss', (.40, .29, .065), (0, 0, .047), bevel=.004, seg=2); p.box('alu', (.40, .007, .067), (0, -.148, .047), bevel=.002, grain='x'); p.box('chrome', (.385, .275, .003), (0, 0, .081), bevel=.001)
    for x, r in ((-.13, .021), (.13, .021), (0, .015)): knob(p, 'alu', r, .018, (x, -.1515, .047))
    p.cyl('indicator', .003, .002, (.19-.008, -.1515, .047), (PI/2, 0, 0), 10, 0)
    for x in (-.125, 0, .125): p.box('blackmatte', (.108, .10, .105), (x, .085, .135), bevel=.008, seg=2); p.box('alu', (.045, .001, .016), (x, .0345, .135), bevel=0)
    def tube(x, y, s):
        p.cyl('blackmatte', .019*s, .022*s, (x, y, .082), n=20); p.lathe('tube', [(.017*s, .022*s), (.0215*s, .045*s), (.0225*s, .075*s), (.018*s, .100*s), (.009*s, .111*s), (0, .114*s)], (x, y, .082), n=20, cap=False)
        p.box('blackmatte', (.021*s, .012*s, .052*s), (x, y, .082+.062*s), bevel=.002); p.cyl('chrome', .013*s, .012*s, (x, y, .082+.096*s), n=12); p.cyl('filament', .0028*s, .050*s, (x-.0085*s, y-.008*s, .082+.036*s), n=6, bevel=0); p.cyl('filament', .0028*s, .050*s, (x+.0085*s, y-.008*s, .082+.036*s), n=6, bevel=0)
    for x in (-.15, -.085, .085, .15): tube(x, -.045, 1.0)
    for x in (-.028, .028): tube(x, -.075, .62)
    return p
def integrated_amp(name='amp', face='alu'):
    p = Prop(name); feet(p, .17, .13, .02, .014); p.box('blackmatte', (.42, .34, .10), (0, .005, .064), bevel=.003); p.box(face, (.43, .010, .108), (0, -.170, .064), bevel=.002, grain='x')
    for i in range(13): p.box('felt', (.34, .006, .0015), (0, -.10+i*.019, .1145), bevel=0)
    y = -.1752; knob(p, 'alu' if face != 'alu' else 'chrome', .030, .024, (.145, y, .066)); knob(p, 'alu', .012, .016, (-.175, y, .045))
    for x in (-.055, .035):        # meters
        p.box('blackgloss', (.078, .003, .050), (x, y, .072), bevel=.001); p.box('halo', (.066, .002, .036), (x, y-.0016, .074), bevel=0); p.box('blackmatte', (.0012, .001, .028), (x+.006, y-.0030, .072), rot=(0, .5, 0), bevel=0); p.box('blackgloss', (.066, .002, .008), (x, y-.003, .057), bevel=0)
    for i in range(5): p.cyl('chrome', .0035, .009, (-.10+i*.03, y, .028), (PI/2, 0, 0), 10, .0008)
    return p
def headphones(name='headphones', cup='blackmatte', pad='leatherblk', ring='alu', stand='walnut'):
    p = Prop(name); p.lathe(stand, [(.058, 0), (.060, .003), (.060, .014), (.056, .017)], n=36, grain='x'); p.cyl('alu', .006, .225, (0, 0, .016), n=14); p.tube('alu', [(-.03, 0, .245), (-.015, 0, .249), (0, 0, .250), (.015, 0, .249), (.03, 0, .245)], .009, 10)
    R = .082; cz = .172; arc = [(R*math.sin(a)*1.0, 0, cz+R*1.10*math.cos(a)) for a in [(-1.55+3.1*i/22) for i in range(23)]]
    bm = bmesh.new(); rows = []
    for i, q in enumerate(arc):
        a = -1.55+3.1*i/22; w = .010+.008*math.cos(a); nrm = V((math.sin(a), 0, math.cos(a))); rows.append([bm.verts.new(V(q)+nrm*t+V((0, s*w, 0))) for s, t in ((-1, .0012), (1, .0012), (1, -.0012), (-1, -.0012))])
    for a, b in zip(rows, rows[1:]):
        for j in range(4): bm.faces.new([a[j], a[(j+1) % 4], b[(j+1) % 4], b[j]])
    p.add(bm, ring); p.tube(pad, [(q[0]*.95, 0, cz+(q[2]-cz)*.95) for q in arc[5:18]], [.004]+[.0078]*11+[.004], 10)
    for s in (-1, 1):
        x = s*R; r = (0, s*PI/2, 0); z = .150; p.torus(ring, .043, .0028, (x+s*.006, 0, z), (0, PI/2, 0), 24, 6, 1.0)
        p.lathe(cup, [(.036, -.012), (.039, -.008), (.039, .010), (.036, .014), (.028, .016)], (x, 0, z), r, 30, cap=False); p.lathe('perf', [(.028, .016), (.014, .0175), (0, .018)], (x, 0, z), r, 24, cap=False); p.torus(ring, .0285, .0014, (x+s*.016, 0, z), (0, PI/2, 0), 26, 6)
        p.torus(pad, .029, .0105, (x-s*.018, 0, z), (0, PI/2, 0), 28, 9); p.cyl('felt', .026, .002, (x-s*.014, 0, z), r, 18, 0)
    c = [(R+.004, 0, .110)]+[(R+.004-.02*t-.055*t*t, -.02-.07*t, .110*(1-t)**2+.004) for t in [i/9 for i in range(1, 10)]]; p.tube('rubber', c, .0018, 6); return p
def reel_deck(name='reel_deck'):
    p = Prop(name); p.box('walnut', (.46, .20, .44), (0, 0, .22), bevel=.005, sub=.11, grain='x'); p.box('alu', (.43, .008, .41), (0, -.102, .22), bevel=.002, sub=.11, grain='x'); y = -.107; r = (PI/2, 0, 0)
    for x in (-.11, .11):
        o = (x, y-.006, .305); p.cyl('blackmatte', .012, .018, (x, y, .305), r, 16)
        for dy in (0, -.011):
            bm = bmesh.new(); n = 48; A = []
            for i in range(n+1): a = 2*PI*i/n; cut = .5+.5*math.cos(3*a); A.append([bm.verts.new((q*math.cos(a), q*math.sin(a), 0)) for q in (.030, .036, .036+.034*(cut > .35), .084, .088)])
            for a, b in zip(A, A[1:]):
                for j in (0, 2, 3):
                    if (a[j].co-a[j+1].co).length > 1e-5 or (b[j].co-b[j+1].co).length > 1e-5:
                        try: bm.faces.new([a[j], a[j+1], b[j+1], b[j]])
                        except ValueError: pass
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); ext = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=(0, 0, .0016), verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)]); p.add(bm, 'alu', (x, y-.005+dy, .305), r)
        p.cyl('vinyl', .066 if x < 0 else .050, .008, (x, y-.0065, .305), r, 40, .0005); p.cyl('alu', .028, .016, (x, y-.003, .305), r, 24)
    p.box('blackmatte', (.17, .022, .06), (0, y-.010, .165), bevel=.004)
    for x in (-.12, .12): p.cyl('chrome', .010, .022, (x, y, .175), r, 18)
    p.tube('vinyl', [(-.17, y-.011, .30), (-.13, y-.011, .175), (-.11, y-.011, .165), (.11, y-.011, .165), (.13, y-.011, .175), (.155, y-.011, .30)], .0012, 4)
    for x in (-.15, -.05): p.box('blackgloss', (.085, .003, .05), (x, y, .07), bevel=.001); p.box('halo', (.073, .002, .036), (x, y-.0015, .072), bevel=0)
    for i, x in enumerate((.05, .10, .15, .19)): knob(p, 'blackmatte' if i < 3 else 'alu', .014, .014, (x, y, .07))
    return p
def sleeve(i, name=None):
    """one record sleeve standing up, art facing -Y"""
    p = Prop(name or f'sleeve{i}'); w = .157; t = .0035; c, r = i % 6, i//6; u0, v1 = c/6+.001, 1-r/6-.001; u1, v0 = u0+1/6-.002, v1-1/6+.002
    p.quad('sleeves', [(-w, -t, 0), (w, -t, 0), (w, -t, .315), (-w, -t, .315)], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
    for q in ([(w, -t, 0), (w, t, 0), (w, t, .315), (w, -t, .315)], [(-w, -t, .315), (w, -t, .315), (w, t, .315), (-w, t, .315)], [(-w, t, 0), (-w, -t, 0), (-w, -t, .315), (-w, t, .315)], [(w, t, 0), (-w, t, 0), (-w, t, .315), (w, t, .315)]): p.quad('paper', q)
    return p
def lounge_chair(name='lounge_chair'):
    p = Prop(name); r = math.radians; L = 'leather'
    p.cushion(L, (.58, .60, .15), (0, -.02, .36), rot=(r(-7), 0, 0), puff=.035, edge=.06, piping=L); p.cushion(L, (.58, .15, .62), (0, .30, .66), rot=(r(-20), 0, 0), puff=.035, edge=.06); p.cushion(L, (.46, .11, .17), (0, .345, .93), rot=(r(-20), 0, 0), puff=.03, edge=.05)
    for x in (-1, 1):
        X = x*.335; fr = [(X, -.34, 0), (X, -.33, .30), (X, -.315, .52), (X, -.27, .555), (X, .10, .575), (X, .30, .56)]; p.tube('walnut', fr, [.013, .018, .019, .020, .020, .017], 12); p.tube('walnut', [(X, .40, 0), (X, .30, .30), (X, .29, .56), (X, .40, .86)], [.013, .019, .019, .013], 12)
        p.tube('walnut', [(X, -.33, .29), (X, .30, .24)], .015, 10)
    for y, z in ((-.28, .285), (.27, .245)): p.tube('walnut', [(-.335, y, z), (.335, y, z)], .014, 10)
    p.tube('walnut', [(-.335, .385, .82), (.335, .385, .82)], .013, 10); return p
def side_table(name='side_table'):
    p = Prop(name); p.lathe('darkstone', [(.215, .0), (.225, .004), (.225, .018), (.22, .022)], (0, 0, .46), n=48); p.cyl('brass', .018, .45, (0, 0, .012), n=20); p.lathe('brass', [(.15, 0), (.15, .006), (.14, .012), (.03, .016)], n=40); return p
def track_head(name="track_head", tilt=32):
    """origin at the track; the lamp aims along -Z tilted toward -Y"""
    p = Prop(name); p.box('blackmatte', (.035, .10, .03), (0, 0, -.018)); p.cyl('blackmatte', .009, .07, (0, 0, -.10), n=12); a = math.radians(-tilt); R = Euler((a, 0, 0)).to_matrix(); c = V((0, 0, -.13)); f = lambda z: c+R @ V((0, 0, z))
    p.lathe('blackmatte', [(.030, .075), (.034, .07), (.034, .045), (.031, .043), (.034, .041), (.034, .034), (.031, .032), (.034, .030), (.034, .023), (.031, .021), (.034, .019), (.036, -.07), (.033, -.07), (.027, -.045)], c, (a, 0, 0), 24, cap=False); p.cyl('blackmatte', .030, .002, f(.074), (a, 0, 0), 20, 0); p.cyl('ledcool', .026, .002, f(-.046), (a, 0, 0), 20, 0); return p
def plant(name='plant', h=1.5, n=17, seed=3, pot='ceramic'):
    """fiddle-leaf style indoor tree"""
    R = random.Random(seed); p = Prop(name); p.lathe(pot, [(.13, 0), (.15, .01), (.19, .34), (.185, .36), (.17, .36), (.165, .32)], n=36, cap=False); p.cyl('soil', .166, .01, (0, 0, .315), n=24, bevel=0)
    def leafm(at, d, L):
        bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); d = V(d).normalized(); s = d.cross(V((0, 0, 1))).normalized(); u = s.cross(d).normalized(); G = []
        for i in range(7):
            t = i/6; w = L*.34*(math.sin(PI*min(1, t*.93+.05))**.65)*(1 if t < .97 else .2); c = V(at)+d*L*t+u*(-.34*L*t*t); G.append([(bm.verts.new(c+s*w*q+u*abs(q)*w*.28), (q*.5+.5, t)) for q in (-1, 0, 1)])
        for a, b in zip(G, G[1:]):
            for j in (0, 1):
                f = bm.faces.new([a[j][0], a[j+1][0], b[j+1][0], b[j][0]])
                for lp, uv in zip(f.loops, (a[j][1], a[j+1][1], b[j+1][1], b[j][1])): lp[l].uv = uv
        p.add(bm, 'leaf', fix=False)
    for k in range(3):
        q = V((.03*math.cos(k*2.1), .03*math.sin(k*2.1), .31)); pts = [q.copy()]; dr = V((math.cos(k*2.1)*.16, math.sin(k*2.1)*.16, 1))
        for i in range(8): dr += V((R.uniform(-.08, .08), R.uniform(-.08, .08), 0)); q = q+dr.normalized()*(h-.4)/8*R.uniform(.85, 1.1)*(1-.12*k); pts.append(q.copy())
        p.tube('bark', pts, [.014*(1-i*.075) for i in range(9)], 7)
        for i in range(n): t = 2.5+5.4*i/(n-1); j = min(7, int(t)); c = pts[j].lerp(pts[j+1], t-j); a = i*2.4+k; leafm(c, (math.cos(a), math.sin(a), R.uniform(.25, .8)), R.uniform(.20, .31))
    return p
def terminal(name='terminal'):
    p = Prop(name); p.box('alu', (.16, .12, .008), (0, .03, .004)); p.cyl('alu', .014, .12, (0, .05, .006), n=16); p.box('whitegloss', (.30, .012, .20), (0, 0, .19), rot=(-.35, 0, 0), bevel=.005, seg=2); p.box('screen', (.275, .001, .175), (0, -.0062, .188), rot=(-.35, 0, 0), bevel=0)
    p.box('blackmatte', (.075, .14, .022), (.25, -.03, .012), rot=(.12, 0, 0), bevel=.005, seg=2); p.box('screen', (.058, .05, .001), (.25, -.008, .0268), rot=(.12, 0, 0), bevel=0)
    for i in range(12): p.box('paper', (.012, .008, .002), (.232+(i % 3)*.018, -.082+(i//3)*.012, .018+(i//3)*.0013), bevel=0)
    return p
def small_things():
    b = Prop('bag'); b.box('paper', (.24, .11, .30), (0, 0, .15), bevel=.002)
    for y in (-.04, .04): b.tube('blackmatte', [(-.05, y, .295), (-.045, y, .36), (0, y, .385), (.045, y, .36), (.05, y, .295)], .0025, 6)
    k = Prop('books'); z = 0
    for i, (c, w) in enumerate((('fabricdark', .29), ('whitegloss', .27), ('leather', .25))): k.box(c, (w, w*.76, .004), (0, 0, z+.002), rot=(0, 0, i*.13)); k.box('paper', (w-.01, w*.76-.01, .022), (0, 0, z+.015), rot=(0, 0, i*.13), bevel=0); k.box(c, (w, w*.76, .004), (0, 0, z+.028), rot=(0, 0, i*.13)); z += .030
    m = Prop('mug'); m.lathe('ceramic', [(.030, 0), (.038, .004), (.041, .085), (.039, .086), (.036, .082), (.034, .02), (0, .018)], n=28, cap=False); m.tube('ceramic', [(.039, 0, .070), (.060, 0, .066), (.064, 0, .045), (.056, 0, .024), (.037, 0, .020)], .0045, 8)
