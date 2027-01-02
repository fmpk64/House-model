"""Props for the mall outside Side B: light on triangles, because nothing here is closer than about three metres.
'palNN' materials pick one of 64 colours from a single texture, so clothes, books, boxes and skin share one draw."""
from kit import *
import kit as K, random
FD = os.path.join(HERE, 'fonts')+'/'; FONT = {k: FD+v+'.ttf' for k, v in dict(abril='abril-fatface-400', bebas='bebas-neue-400', garamond='cormorant-garamond-600', josefin='josefin-sans-600', josefinlt='josefin-sans-300', pacifico='pacifico-400', playfair='playfair-display-700', quick='quicksand-700').items()}
MATS.update({
 'cream': dict(c='e7dac3', r=.7), 'creamdk': dict(c='b9a98e', r=.7), 'mallwhite': dict(c='ece5d8', r=.8), 'gridwhite': dict(c='f4f1ea', r=.45),
 'malltile': dict(c='ffffff', r=1, map='malltile', rm='malltile_r', m=2.4, floor=1), 'mallband': dict(c='6b6259', r=1, map='malltile', rm='malltile_r', m=2.4, floor=1), 'malltilelo': dict(c='ffffff', r=1, map='malltile', rm='malltile_r', m=2.4), 'mallbandlo': dict(c='5d554d', r=1, map='malltile', rm='malltile_r', m=2.4),
 'mallcarpet': dict(c='ffffff', r=1, map='mallcarpet', m=3.2), 'palette': dict(c='ffffff', r=.75, map='palette', uv='own'), 'pal': dict(c='ffffff'),
 'signlit': dict(c='fff4e4', glow=(6, 'accent')), 'mallsign': dict(c='ffffff', glow=(3.2, 'accent'), map='mallsign', uv='own'), 'poster': dict(c='ffffff', glow=(1.5, 'accent'), map='mallposter', uv='own'), 'shoppics': dict(c='ffffff', glow=(1.15, 'main'), map='shoppics', uv='own'),
 'malldl': dict(c='fff3e2', glow=(9, 'main')), 'mallsky': dict(c='ffffff', day='mallsky_day', night='mallsky_night', uv='own'), 'treadsteel': dict(c='a9acae', r=.5, metal=.5), 'malltan': dict(c='c9a783', r=1, map='malltile', rm='malltile_r', m=2.4), 'upholst': dict(c='4a4d52', r=.95, map='fabric', n='fabric_n', m=.22), 'upholst2': dict(c='a04e33', r=.95, map='fabric', n='fabric_n', m=.22)})
def pal(i): return f'pal{i}'
def loft(p, m, rings, n=12, at=(0, 0, 0), rot=(0, 0, 0), e=1., cap=True):
    """skin over ellipses (cx, cy, z, rx, ry); e < 1 squares them off"""
    bm = bmesh.new(); R_ = []
    for cx, cy, z, rx, ry in rings: R_.append([bm.verts.new((cx+rx*math.copysign(abs(math.cos(a))**e, math.cos(a)), cy+ry*math.copysign(abs(math.sin(a))**e, math.sin(a)), z)) for a in [2*PI*(i+.5)/n for i in range(n)]])
    for a, b in zip(R_, R_[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i]))
    if cap: bm.faces.new(R_[0][::-1]); bm.faces.new(R_[-1])
    return p.add(bm, m, at, rot)
def ext(p, m, prof, y0, y1, at=(0, 0, 0), rot=(0, 0, 0), closed=True, sub=0):
    """profile of (x, z) pulled along y"""
    bm = bmesh.new(); n = max(1, int(abs(y1-y0)/sub)) if sub else 1; rs = [[bm.verts.new((x, y0+(y1-y0)*i/n, z)) for x, z in prof] for i in range(n+1)]; L = len(prof)
    for a, b in zip(rs, rs[1:]):
        for i in range(L if closed else L-1): bm.faces.new((a[i], a[(i+1) % L], b[(i+1) % L], b[i]))
    if closed: bm.faces.new(rs[0]); bm.faces.new(rs[-1])
    return p.add(bm, m, at, rot, grain='y')
def pic(p, m, cell, grid, pts):
    """one picture of an atlas on a quad; cell counts left to right from the top"""
    c, r = cell % grid[0], cell//grid[0]; e = .002; u0, u1, v0, v1 = (c+e)/grid[0], (c+1-e)/grid[0], 1-(r+1-e)/grid[1], 1-(r+e)/grid[1]; p.quad(m, pts, ((u0, v0), (u1, v0), (u1, v1), (u0, v1)))
# ---- people and mannequins ----
def figure(name, top=2, bottom=9, skin=None, hair=None, kind='trousers', walk=0., h=1.76, coat=None, bag=None, shoes=6, arms=(.10, .10), sleeve=True, stand=False, seed=0):
    """a dressed body built from lofted sections. Without skin it is a white shop mannequin. Faces -y"""
    p = Prop(name); S = pal(skin) if skin is not None else 'mannq'; T, B = pal(top), pal(bottom); k = 1.; n = 12; w = walk; P3 = lambda *q: q
    legs = []
    for s in (-1, 1):
        f = s*w; hip = (s*.088, 0, .88); knee = (s*.092, -.16*f-.035*abs(w), .47); ank = (s*.088, -.34*f+.03, .09+.05*(f < 0)*abs(w)); pts = [hip, tuple((a+b)/2 for a, b in zip(hip, knee)), knee, tuple(a*.55+b*.45 for a, b in zip(knee, ank)), ank]
        if kind in ('trousers', 'wide'): r = (.096, .084, .066, .060, .052) if kind == 'trousers' else (.10, .10, .098, .102, .108); m = B
        else: r = (.085, .072, .052, .052, .036); m = S
        p.tube(m, [P3(*q) for q in pts], [v*k for v in r], 9)
        loft(p, pal(shoes), [(0, -.055, 0, .043, .125), (0, -.055, .018, .047, .130), (0, -.045, .045, .042, .112), (0, -.005, .085, .036, .050)], 10, P3(ank[0], ank[1]-.01, ank[2]-.09), (-.25*(f < 0)*abs(w), 0, s*.12))
    if kind == 'skirt': loft(p, B, [(0, 0, .46, .25, .20), (0, 0, .60, .215, .17), (0, 0, .80, .168, .125), (0, 0, .97, .135, .098), (0, 0, 1.03, .124, .088)], 16)
    if kind == 'dress': loft(p, T, [(0, 0, .40, .29, .22), (0, 0, .55, .245, .185), (0, 0, .78, .180, .135), (0, 0, .95, .140, .102), (0, 0, 1.04, .122, .088), (0, 0, 1.18, .142, .102), (0, .005, 1.30, .155, .102), (0, .01, 1.40, .150, .078), (0, .012, 1.455, .085, .058)], 16)
    else: loft(p, T, [tuple(q) for q in (((0, 0, .80, .184, .128), (0, 0, .93, .178, .126)) if kind != 'skirt' else ((0, 0, .99, .118, .084), (0, 0, 1.0, .124, .09)))+( (0, 0, 1.05, .140, .102), (0, 0, 1.20, .158, .114), (0, .005, 1.32, .178, .112), (0, .010, 1.405, .168, .082), (0, .012, 1.452, .090, .060))], 14, e=.9)
    if coat is not None:
        lo = .50 if kind != 'short' else .80; C = pal(coat); loft(p, C, [(0, .01, lo, .225, .165), (0, .01, .80, .195, .140), (0, .005, 1.02, .168, .126), (0, .005, 1.22, .182, .132), (0, .010, 1.34, .200, .124), (0, .012, 1.42, .182, .092), (0, .015, 1.468, .098, .070)], 16, e=.9)
        p.box(T, (.045, .02, .50), P3(0, -.128, 1.12), bevel=.006, rot=(-.05, 0, 0)); p.tube(C, [P3(-.07, -.055, 1.45), P3(-.05, -.118, 1.30), P3(0, -.142, 1.12)], .013*k, 5); p.tube(C, [P3(.07, -.055, 1.45), P3(.05, -.118, 1.30), P3(0, -.142, 1.12)], .013*k, 5)
    for i, s in enumerate((-1, 1)):
        f = -s*w; a = arms[i]; sh = (s*.178, .01, 1.375); el = (s*(.205+a*.5), .03-.10*f, 1.10); wr = (s*(.205+a*.5), -.05-.24*f-.10*(a > .15), .87+.10*(a > .15)); fat = 1.22 if coat is not None else 1.; c = pal(coat) if coat is not None else T
        p.tube(c if sleeve or coat is not None else S, [P3(s*.120, .012, 1.425), P3(s*.158, .011, 1.408), P3(*sh), P3(*[(x+y)/2 for x, y in zip(sh, el)]), P3(*el), P3(*[(x+y)/2 for x, y in zip(el, wr)]), P3(*wr)], [v*k*fat*(1 if sleeve or coat is not None else .82) for v in (.018, .044, .055, .051, .043, .039, .033)], 8)
        hd = V(wr)+V((0, -.012, -.075)); p.tube(S, [P3(*wr), P3(*(V(wr)+V((0, -.005, -.04)))), P3(*hd), P3(*(hd+V((0, -.008, -.05))))], [v*k for v in (.024, .033, .032, .013)], 6)
    p.tube(S, [P3(0, .015, 1.42), P3(0, .008, 1.50), P3(0, -.002, 1.56)], [.056*k, .050*k, .050*k], 9)
    loft(p, S, [(0, -.012, 1.525, .035, .042), (0, -.014, 1.56, .060, .074), (0, -.008, 1.62, .072, .090), (0, 0, 1.68, .075, .096), (0, .004, 1.725, .066, .085), (0, .005, 1.757, .036, .048)], 12)
    if hair is not None:
        H_ = pal(hair); long = seed % 2; loft(p, H_, [(0, .030+.01*long, 1.46 if long else 1.58, .070, .052), (0, .026, 1.60, .083, .078), (0, .020, 1.68, .086, .092), (0, .010, 1.74, .078, .092), (0, .006, 1.776, .040, .052)], 12); p.box(H_, (.13*k, .03, .035), P3(0, -.083, 1.725), bevel=.012, rot=(.5, 0, 0))
    if bag is not None: s = 1; x = s*(.235+arms[1]*.5); y = -.06+.24*w*1.; p.box(pal(bag), (.10, .27, .30), P3(x, y, .55), bevel=.006); p.tube(pal(bag), [P3(x, y-.07, .70), P3(x, y-.05, .80), P3(x, y+.05, .80), P3(x, y+.07, .70)], .004, 4)
    if stand: p.cyl('galv', .17, .012, (0, .02, 0), n=20); p.cyl('galv', .011, .5, (.088, .09, .01), n=6, bevel=0)
    for v in p.bm.verts: v.co *= h/1.76
    return p
MATS['mannq'] = dict(c='f1eee8', r=.28)
def garment(p, m, x, L=.72, sl=True, z=1.50, R=random):
    """a shirt on a hanger, seen edge-on along a rail that runs in x"""
    y = R.uniform(-.01, .01); loft(p, m, [(x, y, z-L, .018, .215), (x, y, z-L*.55, .020, .20), (x, y, z-.14, .024, .215), (x, y, z-.05, .020, .17), (x, y, z, .012, .05)], 8, e=.8)
    if sl:
        for s in (-1, 1): p.tube(m, [(x, y+s*.18, z-.08), (x+.006, y+s*.235, z-.28), (x+.01, y+s*.24, z-.50)], [.034, .030, .024], 5)
def rack(name, cols, w=1.25, seed=1, dbl=False):
    p = Prop(name); R = random.Random(seed); n = int(w/.072)
    for zz in ((1.56,) if not dbl else (1.95, 1.02)):
        p.tube('chrome', [(-w/2-.03, 0, zz), (w/2+.03, 0, zz)], .0125, 7)
        for i in range(n): x = -w/2+.05+i*(w-.10)/(n-1); garment(p, pal(cols[(i*len(cols)//n)]), x, R.choice((.68, .72, .80)) if not dbl else .66, R.random() < .8, zz-.05, R); p.tube('chrome', [(x, 0, zz+.01), (x, 0, zz-.06)], .002, 3)
    for s in (-1, 1): p.tube('chrome', [(s*(w/2+.03), 0, .02), (s*(w/2+.03), 0, 1.56 if not dbl else 1.95)], .0125, 7); p.box('chrome', (.03, .50, .03), (s*(w/2+.03), 0, .03), bevel=.004)
    return p
def folded(p, x, y, z, cols, n=4, s=(.26, .32), R=random):
    for i in range(n): p.box(pal(cols[i % len(cols)]), (s[0]-R.uniform(0, .012), s[1]-R.uniform(0, .012), .036), (x+R.uniform(-.005, .005), y+R.uniform(-.005, .005), z+.019+i*.037), bevel=.010, rot=(0, 0, R.uniform(-.02, .02)))
def garment_table(name, cols, seed=1, w=1.5, d=.9):
    p = Prop(name); R = random.Random(seed); p.box('oak', (w, d, .04), (0, 0, .80), bevel=.004, grain='x'); p.box('oak', (w-.1, d-.1, .03), (0, 0, .24), bevel=.003, grain='x')
    for a in (-1, 1):
        for b in (-1, 1): p.box('blacksteel', (.04, .04, .78), (a*(w/2-.05), b*(d/2-.05), .39), bevel=.003)
    for i in range(4):
        for j in range(2): c = cols[(i+j*2) % len(cols)]; folded(p, -w/2+.22+i*(w-.44)/3, (-.5+j)*.42, .82, (c,), R.choice((3, 4, 5)), R=R)
        folded(p, -w/2+.24+i*(w-.48)/3, 0, .255, (cols[(i+1) % len(cols)],), 5, R=R)
    return p
def shoe(p, m, at, rz=0, sole=7, hi=False, heel=False):
    c, s = math.cos(rz), math.sin(rz)
    loft(p, pal(sole), [(0, 0, 0, .040, .135), (0, 0, .020 if not heel else .008, .042, .138)], 7, at, (0, 0, rz)); z = .02 if not heel else .03; loft(p, m, [(0, 0, z, .040, .132), (0, .012, z+.035, .039, .115), (0, .045, z+.065, .034, .075), (0, .068, z+(.14 if hi else .085), .032, .046)], 7, at, (0, 0, rz))
def shelves(name, kind, w=2.4, h=2.5, seed=1, cols=(0, 1, 2), back='white', light_=True):
    """wall fixture facing -y with its back at y=0, stocked by kind"""
    p = Prop(name); R = random.Random(seed); p.box(back, (w, .03, h), (0, -.015, h/2), bevel=0); d = .34
    zs = {'shoes': [.12, .46, .80, 1.14, 1.48, 1.82, 2.16], 'books': [.10, .46, .82, 1.18, 1.54, 1.90, 2.26], 'folded': [.10, .55, 1.0, 1.45, 1.90], 'bottles': [.50, .85, 1.20, 1.55, 1.90, 2.22], 'decor': [.10, .62, 1.14, 1.66, 2.14], 'toys': [.10, .55, 1.0, 1.45, 1.90], 'bags': [.20, .75, 1.30, 1.85]}[kind]
    for s in (-1, 0, 1) if w > 1.6 else (-1, 1): p.box(back, (.03, d, h), (s*(w/2-.015), -d/2, h/2), bevel=.002)
    for z in zs:
        p.box(back if back != 'white' else 'mallwhite', (w, d, .025), (0, -d/2, z), bevel=.002)
        if light_: p.box('ledcool', (w-.1, .01, .006), (0, -d+.03, z-.016), bevel=0)
        z += .013; x = -w/2+.06
        if kind == 'shoes':
            n = int((w-.15)/.30)
            for i in range(n):
                xx = -w/2+.16+i*(w-.32)/(n-1); c = R.choice(cols); sc = pal(c)
                for s in (-.048, .048): shoe(p, sc, (xx+s, -.18, z), PI+.0, R.choice((7, 7, 6, 0)), R.random() < .3)
        elif kind == 'books':
            while x < w/2-.08:
                if abs(x) < .03 and w > 1.6: x = .03
                t = R.uniform(.018, .05); hh = R.uniform(.19, .28); c = R.choice(cols)
                if R.random() < .07: p.box(pal(c), (.17, .03, .25), (x+.10, -.24, z+.125), bevel=.002, rot=(-.15, 0, 0)); x += .21; continue
                p.box(pal(c), (t, R.uniform(.15, .20), hh), (x+t/2, -.20, z+hh/2), bevel=0); x += t+.002
        elif kind == 'folded':
            n = int((w-.1)/.33); [folded(p, -w/2+.20+i*(w-.40)/(n-1), -.17, z, (R.choice(cols),), R.choice((4, 5, 6)), (.25, .30), R) for i in range(n)]
        elif kind == 'bottles':
            while x < w/2-.10:
                r = R.choice((.018, .024, .032)); hh = R.uniform(.07, .19); c = R.choice(cols); q = R.choice((3, 4, 5))
                for j in range(q):
                    if x < w/2-.06: p.lathe(pal(c), [(r, 0), (r, hh*.68), (r*.45, hh*.76), (r*.45, hh)], (x+r, -.20, z), n=7); x += r*2+.012
                x += .03
        elif kind == 'decor':
            while x < w/2-.22:
                a = R.random(); c = R.choice(cols)
                if a < .35: r = R.uniform(.05, .09); hh = R.uniform(.16, .34); p.lathe(pal(c), [(r*.6, 0), (r, hh*.35), (r*.9, hh*.6), (r*.35, hh*.85), (r*.5, hh)], (x+r, -.18, z), n=12); x += r*2+.05
                elif a < .55: p.box(pal(c), (.20, .02, .26), (x+.10, -.16, z+.13), bevel=.002, rot=(-.12, 0, 0)); p.box('mallwhite', (.15, .022, .21), (x+.10, -.161, z+.13), bevel=0, rot=(-.12, 0, 0)); x += .25
                elif a < .8: folded(p, x+.14, -.17, z, (c,), R.choice((3, 5)), (.26, .28), R); x += .32
                else: p.lathe(pal(c), [(.05, 0), (.10, .07), (.105, .075), (.095, .07), (.045, .01)], (x+.11, -.18, z), n=14, cap=False); x += .26
        elif kind == 'toys':
            while x < w/2-.20:
                a = R.random(); c = R.choice(cols)
                if a < .35: r = R.uniform(.06, .10); p.lathe(pal(c), [(0, 0)]+[(r*math.sin(t*PI/7), r-r*math.cos(t*PI/7)) for t in range(1, 7)]+[(0, 2*r)], (x+r, -.18, z), n=10); x += 2*r+.04
                elif a < .7: s = R.uniform(.14, .24); hh = R.uniform(.12, .30); p.box(pal(c), (s, .12, hh), (x+s/2, -.18, z+hh/2), bevel=.004); p.box(pal(R.choice(cols)), (s*.7, .122, hh*.45), (x+s/2, -.18, z+hh*.55), bevel=0); x += s+.02
                else:      # soft bear
                    q = pal(c); [p.lathe(q, [(0, 0)]+[(r*math.sin(t*PI/5), r-r*math.cos(t*PI/5)) for t in range(1, 5)]+[(0, 2*r)], (x+.09+dx, -.19+dy, z+dz), n=8) for r, dx, dy, dz in ((.07, 0, 0, 0), (.052, 0, -.01, .125), (.02, -.04, 0, .21), (.02, .04, 0, .21), (.028, -.05, -.06, .0), (.028, .05, -.06, .0))]; x += .21
        elif kind == 'bags':
            n = int(w/.42)
            for i in range(n): c = R.choice(cols); xx = -w/2+.24+i*(w-.48)/(n-1); a, b = R.uniform(.24, .32), R.uniform(.18, .26); loft(p, pal(c), [(0, 0, 0, a/2, .065), (0, 0, b*.5, a/2*1.02, .06), (0, 0, b, a/2*.86, .035)], 12, (xx, -.18, z), e=.5); p.tube(pal(c), [(xx-a*.25, -.18, z+b-.01), (xx-a*.2, -.18, z+b+.09), (xx, -.18, z+b+.12), (xx+a*.2, -.18, z+b+.09), (xx+a*.25, -.18, z+b-.01)], .006, 5)
    return p
# ---- concourse furniture ----
def mall_chair(name='mallchair', m='upholst', ln=.78):
    """tub lounge chair on short steel legs; longer ln makes a settee"""
    p = Prop(name); K.Prop.cushion(p, m, (ln-.16, .62, .18), (0, -.03, .36), n=3, puff=.02, edge=.05); K.Prop.cushion(p, m, (ln, .15, .50), (0, .33, .52), (-.10, 0, 0), n=3, puff=.015, edge=.06)
    for s in (-1, 1): K.Prop.cushion(p, m, (.13, .72, .36), (s*(ln/2-.045), -.01, .44), n=2, puff=.01, edge=.05); [p.cyl('chrome', .013, .27, (s*(ln/2-.10), y, 0), n=6, bevel=0) for y in (-.28, .30)]
    p.box('blacksteel', (ln-.14, .60, .03), (0, 0, .265), bevel=.004); return p
def drum(name='drum', m='upholst2', r=.34, h=.42): p = Prop(name); p.lathe(m, [(r-.03, .03), (r, .06), (r, h-.05), (r-.02, h-.01), (r-.07, h)], n=24); p.cyl('blacksteel', r-.05, .03, (0, 0, 0), n=20); return p
def low_table(name='lowtable', top='oak'):
    p = Prop(name); p.cyl(top, .36, .028, (0, 0, .39), n=28, bevel=.006); p.cyl('blacksteel', .025, .38, (0, 0, .012), n=10); p.cyl('blacksteel', .22, .012, (0, 0, 0), n=24); return p
def planter_box(name, l=2.2, w=.62, seed=2, tall=True):
    """long planter with layered leafy plants"""
    p = Prop(name); R = random.Random(seed); p.box('cream', (l, w, .52), (0, 0, .29), bevel=.012, seg=2); p.box('blacksteel', (l-.08, w-.08, .05), (0, 0, .03), bevel=0); p.box('soil', (l-.07, w-.07, .03), (0, 0, .545), bevel=0)
    for i in range(int(l*16)):
        b = V((R.uniform(-l/2+.1, l/2-.1), R.uniform(-w/2+.1, w/2-.1), .55)); big = R.random() < .45 and tall; nl = 7 if big else 5
        for j in range(nl): a = R.random()*6.28; L = R.uniform(.45, .95) if big else R.uniform(.22, .42); lean = R.uniform(.15, .75); d = V((math.cos(a)*lean, math.sin(a)*lean, 1)).normalized(); blade(p, b, d, L, L*(.10 if big else .22), R.uniform(.2, .6))
    return p
def blade(p, b, d, L, w, droop, m='leaf', n=4):
    """one arching leaf"""
    bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); s = d.cross(V((0, 0, 1))); s = s.normalized() if s.length > 1e-3 else V((1, 0, 0)); o = V((d.x, d.y, 0)); G = []
    for i in range(n+1): t = i/n; c = b+d*L*t+(o*.6-V((0, 0, .8)))*droop*L*t*t*.6; q = w*(math.sin(PI*min(1, t*.9+.08))**.7)*(1 if t < .99 else .1); G.append(((bm.verts.new(c-s*q), (.02, t)), (bm.verts.new(c-V((0, 0, q*.35))), (.5, t)), (bm.verts.new(c+s*q), (.98, t))))
    for a, c in zip(G, G[1:]):
        for j in (0, 1):
            f = bm.faces.new([a[j][0], a[j+1][0], c[j+1][0], c[j][0]])
            for lp, uv in zip(f.loops, (a[j][1], a[j+1][1], c[j+1][1], c[j][1])): lp[l].uv = uv
    p.add(bm, m, fix=False)
def palm(name='palm', h=3.6, seed=4, fr=13, lf=12):
    """feather palm in a round pot: each frond is a ribbon of leaflets"""
    p = Prop(name); R = random.Random(seed); p.lathe('lampblack', [(.27, 0), (.30, .02), (.40, .60), (.42, .62), (.42, .66), (.37, .66), (.36, .58)], n=28 if lf < 13 else 56, cap=False); p.cyl('soil', .37, .02, (0, 0, .56), n=20, bevel=0)
    for k in range(3):
        a = k*2.1+.3; top = V((math.cos(a)*.22, math.sin(a)*.22, .6+(h-1.6)*(1-.16*k))); p.tube('bark', [(math.cos(a)*.10, math.sin(a)*.10, .56), (math.cos(a)*.17, math.sin(a)*.17, .6+(top.z-.6)*.5), tuple(top)], [.045, .036, .028], 8 if lf < 13 else 14)
        for i in range(fr):
            an = i*2.4+k; up = .15+1.15*(1-i/fr); d = V((math.cos(an), math.sin(an), up)).normalized(); L = R.uniform(.95, 1.35); pts = [top+d*L*t-V((0, 0, 1))*.62*L*t*t for t in [q/7 for q in range(8)]]; p.tube('stem', pts[:7], [.008-.001*q for q in range(7)], 4)
            for q in range(2, lf):
                t = q/lf*7; j = min(6, int(t)); c = pts[j].lerp(pts[j+1], t-j); tg = (pts[j+1]-pts[j]).normalized(); sd = tg.cross(V((0, 0, 1))).normalized()
                for s in (-1, 1): blade(p, c, (sd*s*.9+tg*.75-V((0, 0, .25))).normalized(), (.40 if lf < 13 else .52)*math.sin(PI*(q/(lf+1)*.8+.14)), .023*12/lf, .30 if lf < 13 else .55, n=1 if lf < 13 else 3)
    return p
def bin_(name='bin'):
    p = Prop(name)
    for s, c in ((-1, 29), (1, 53)): p.box('treadsteel', (.40, .42, .92), (s*.21, 0, .48), bevel=.01, grain='x'); p.box('blacksteel', (.24, .012, .14), (s*.21, -.212, .80), bevel=.004); p.box(pal(28 if s < 0 else 46), (.24, .006, .06), (s*.21, -.212, .66), bevel=0)
    p.box('blacksteel', (.84, .44, .04), (0, 0, .96), bevel=.006); return p
def directory(name='directory'):
    """freestanding mall map with a lit face on both sides"""
    p = Prop(name); p.box('lampblack', (.95, .16, 2.15), (0, 0, 1.10), bevel=.012, seg=2); p.box('galv', (1.05, .34, .025), (0, 0, .0125), bevel=.004)
    for s in (-1, 1): pic(p, 'poster', 0, (4, 2), [(-s*-.42, s*.082, .18), (s*-.42, s*.082, .18), (s*-.42, s*.082, 2.06), (s*.42, s*.082, 2.06)] if s > 0 else [(-.42, -.082, .18), (.42, -.082, .18), (.42, -.082, 2.06), (-.42, -.082, 2.06)])
    return p
def poster_stand(name, cell):
    p = Prop(name); p.box('galv', (1.06, .11, 1.95), (0, 0, 1.10), bevel=.008, seg=2); p.box('galv', (1.0, .42, .03), (0, 0, .015), bevel=.005)
    for s in (-1, 1): q = [(-.48, 0, .20), (.48, 0, .20), (.48, 0, 2.02), (-.48, 0, 2.02)]; pic(p, 'poster', cell, (4, 2), [(x*-s, s*.058, z) for x, y, z in q])
    return p
def kiosk(name='kiosk', cols=(28, 29, 30), sign=6):
    """retail cart: four glass counters round a till, with a lit canopy"""
    p = Prop(name); W_, D_ = 3.0, 2.0
    for x, y, a, b in ((0, -D_/2+.25, W_, .5), (0, D_/2-.25, W_, .5), (-W_/2+.25, 0, .5, D_-1.0), (W_/2-.25, 0, .5, D_-1.0)):
        p.box('walnutfine', (a, b, .62), (x, y, .36), bevel=.006, grain='x' if a > b else 'y'); p.box('blacksteel', (a-.06, b-.06, .06), (x, y, .03), bevel=0); p.box('mallwhite', (a-.04, b-.04, .02), (x, y, .68), bevel=0); p.box('ledcool', (a-.08 if a > b else .01, .01 if a > b else b-.08, .008), (x, y, .995), bevel=0); p.box('galv', (a, b, .018), (x, y, 1.01), bevel=.003)
        for i in range(int(max(a, b)/.16)):
            t = -max(a, b)/2+.1+i*.16; c = pal(cols[i % len(cols)]); o = (x+t, y, .69) if a > b else (x, y+t, .69); p.box(c, (.09, .09, .03+.05*(i*7 % 3)/2), (o[0], o[1], o[2]+.03), bevel=.004)
    for a in (-1, 1):
        for b in (-1, 1): p.box('blacksteel', (.05, .05, 2.55), (a*(W_/2-.04), b*(D_/2-.04), 1.275), bevel=.004)
    p.box('lampblack', (W_+.12, D_+.12, .34), (0, 0, 2.62), bevel=.01); p.box('mallwhite', (W_-.1, D_-.1, .02), (0, 0, 2.445), bevel=0); [p.cyl('malldl', .05, .004, (x, y, 2.43), n=12, bevel=0) for x in (-1, 0, 1) for y in (-.6, .6)]
    for s in (-1, 1): q = [(-1.35, 2.49), (1.35, 2.49), (1.35, 2.75), (-1.35, 2.75)]; pic(p, 'mallsign', sign, (2, 10), [(x*-s, s*(D_/2+.063), z) for x, z in q])
    p.box('pal7', (.5, .4, .32), (.2, .1, 1.18), bevel=.01); return p
def escalator(name='escalator', rise=5.5, w=1.0):
    """one escalator climbing toward -y from z 0: comb plates, treads, skirts, glass sides, handrail"""
    p = Prop(name); g = Prop(name+'_glass', 'none'); t = math.tan(math.radians(30)); run = rise/t; n = int(round(rise/.2)); dy = run/n; f = 1.1; o = w/2+.11
    for i in range(n): y = -f-i*dy; p.b2('treadsteel', (-w/2, y-dy, (i+1)*.2-.05), (w/2, y, (i+1)*.2), bevel=0, grain='y'); p.quad('pal60', [(-w/2, y, i*.2), (w/2, y, i*.2), (w/2, y, (i+1)*.2), (-w/2, y, (i+1)*.2)]); p.b2('pal27', (-w/2, y-.022, (i+1)*.2), (w/2, y, (i+1)*.2+.002), bevel=0)
    for a, b, z in ((0, -f, 0), (-f-run, -2*f-run, rise)): p.b2('treadsteel', (-w/2, b, z-.05), (w/2, a, z+.004), bevel=0, grain='y')
    ce = [(0, 0), (-f, 0), (-f-run, rise), (-2*f-run, rise)]; rail = [(-f*.0+.0, 0.45), (.16, .62), (.16, .85), (0, .98), (-f+.15, .98)]; 
    for s in (-1, 1):
        x = s*(w/2+.055); pr = [(y, z-.55 if 0 < i < 3 else z-.30) for i, (y, z) in enumerate(ce)][::-1]; top = [(y, z+.16) for y, z in ce]
        bm = bmesh.new(); q = [(y, z) for y, z in top]+[(ce[3][0], ce[3][1]-.45), (ce[2][0]-.1, ce[2][1]-.45), (ce[1][0]-.6, -.02), (0, -.02)]; A = [bm.verts.new((x-.055, y, z)) for y, z in q]; B = [bm.verts.new((x+.055, y, z)) for y, z in q]; L = len(q); bm.faces.new(A); bm.faces.new(B)
        for i in range(L): bm.faces.new((A[i], A[(i+1) % L], B[(i+1) % L], B[i]))
        p.add(bm, 'galv', grain='y')
        for (y0, z0), (y1, z1) in zip(ce, ce[1:]):
            k = max(1, round(abs(y1-y0)/1.6))
            for j in range(k): a, b = y0+(y1-y0)*j/k-.006, y0+(y1-y0)*(j+1)/k+.006; za, zb = z0+(z1-z0)*j/k, z0+(z1-z0)*(j+1)/k; g.quad('glass', [(x, a, za+.16), (x, b, zb+.16), (x, b, zb+.90), (x, a, za+.90)])
        hr = [(x, .05, .30), (x, .17, .45), (x, .21, .62), (x, .17, .80), (x, .05, .92), (x, -.12, .96), (x, -f+.1, .96), (x, -f-.2, 1.04), (x, -f-run+.2, rise+.86), (x, -f-run-.1, rise+.96), (x, -2*f-run+.12, rise+.96), (x, -2*f-run-.05, rise+.92), (x, -2*f-run-.17, rise+.80), (x, -2*f-run-.21, rise+.62), (x, -2*f-run-.05, rise+.3)]; p.tube('rubber', hr, .034, 8)
    p.quad('creamdk', [(-o, -1.7, -.02), (-o, -f-run-.1, rise-.46), (o, -f-run-.1, rise-.46), (o, -1.7, -.02)]); p.quad('creamdk', [(-o, -f-run-.1, rise-.46), (-o, -2*f-run, rise-.46), (o, -2*f-run, rise-.46), (o, -f-run-.1, rise-.46)])
    return p, g
def banner(name, cell, w=1.25, h=2.9):
    p = Prop(name)
    for s in (-1, 1): q = [(-w/2, -h+.03), (w/2, -h+.03), (w/2, -.03), (-w/2, -.03)]; pic(p, 'bannerprint', cell, (4, 2), [(x*-s, s*.006, z) for x, z in q])
    for z in (0, -h): p.tube('galv', [(-w/2-.04, 0, z), (w/2+.04, 0, z)], .016, 6)
    for s in (-1, 1): p.tube('galv', [(s*w*.4, 0, 0), (s*w*.4, 0, 2.2)], .003, 3)
    return p
MATS['bannerprint'] = dict(c='ffffff', r=.9, map='mallposter', uv='own', double=1)
def gate(name='gate'):
    """anti-theft pedestal: clear acrylic loop in a grey foot"""
    p = Prop(name); p.box('plastic_lt', (.06, .46, .10), (0, 0, .05), bevel=.012, seg=2); p.tube('plastic_lt', [(0, -.20, .08), (0, -.20, 1.35), (0, -.17, 1.46), (0, -.08, 1.51), (0, .08, 1.51), (0, .17, 1.46), (0, .20, 1.35), (0, .20, .08)], .017, 8); p.tube('plastic_lt', [(0, -.12, .08), (0, -.12, 1.30), (0, 0, 1.41), (0, .12, 1.30), (0, .12, .08)], .008, 6); p.box('indicator', (.012, .05, .008), (0, 0, 1.525), bevel=0)
    return p
def hangsign(name, cell):
    """ceiling-hung way-finding sign, lit on both faces"""
    p = Prop(name); w, h = 2.6, .36; p.box('lampblack', (w, .09, h), (0, 0, -.55-h/2), bevel=.008)
    for s in (-1, 1): p.tube('galv', [(s*w*.38, 0, 0), (s*w*.38, 0, -.56)], .009, 5); q = [(-1.27, -.895), (1.27, -.895), (1.27, -.5775), (-1.27, -.5775)]; pic(p, 'mallsign', cell, (2, 10), [(x*-s, s*.047, z) for x, z in q])
    return p
def exitsign(name='exitsign'):
    p = Prop(name); p.box('mallwhite', (.36, .05, .22), (0, 0, -.13), bevel=.006)
    for a in (0, PI): text(p, 'exitred', 'EXIT', .15, (0, -.027*math.cos(a), -.13), (PI/2, 0, a), .001, FONT['josefin'], 1.05)
    return p
def dome(name='dome'): p = Prop(name); p.cyl('mallwhite', .075, .03, (0, 0, -.03), n=14); p.lathe('blackgloss', [(.06, -.03), (.055, -.06), (.035, -.085), (0, -.094)], n=12, cap=False); return p
MATS['exitred'] = dict(c='ff3a24', glow=(4, 'accent'))
def bench(name='bench', l=1.9):
    """oak slat bench on two steel frames"""
    p = Prop(name); [p.box('oak', (l, .055, .035), (0, -.20+i*.066, .44), bevel=.005, grain='x') for i in range(7)]
    for x in (-l*.36, l*.36): p.box('blacksteel', (.05, .44, .03), (x, 0, .408), bevel=0); [p.box('blacksteel', (.05, .04, .40), (x, y, .20), bevel=0) for y in (-.18, .18)]
    return p
def sconce(name='sconce'):
    """pier light, shining up and down; faces +x"""
    p = Prop(name); p.box('bronze', (.10, .16, .46), (.05, 0, 0), bevel=.006); [p.box('malldl', (.07, .12, .004), (.05, 0, z), bevel=0) for z in (-.232, .232)]; return p
