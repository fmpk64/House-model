"""Windrow: the made-up mall around Side B. The shop sits on the upper level at the head of a long glass-roofed concourse that runs
along -y. Centre line x = 3.5. Upper floor z 0, lower floor z LO. Galleries either side of an open well, a barrel vault above."""
from props_mall import *
from props_door import planter_near
from textures_signs import SIGNS
XC = 3.5; HV = 5.5; GW = 4.2; LO = -5.5; SP = 4.9; R0 = 5.5; BAY = 6.0; N_ = 12; Y0 = -2.8; YE = Y0-BAY*N_; XL, XR = XC-HV, XC+HV; FL, FR = XL-GW, XR+GW; CEIL = 4.2; LC = -1.25; BR = (-36.8, -33.0)
PROBE2 = (XC, -13.0, 2.6); BOX2 = ((FL, YE, LO), (FR, 0, SP+R0-.6))
PY = [Y0-BAY*i for i in range(N_+1)]
def grid(p, xs, ys, z, pick, flip=False):
    """floor cut into cells so bands and carpets never overlap; each cell takes the material pick(x, y) returns"""
    xs, ys = sorted(set(xs)), sorted(set(ys)); bm = {}
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(ys, ys[1:]):
            m = pick((a+b)/2, (c+d)/2)
            if not m: continue
            q = bmesh.new() if m not in bm else bm[m]; bm[m] = q; vs = [(a, c), (b, c), (b, d), (a, d)]; q.faces.new([q.verts.new((x, y, z)) for x, y in (vs[::-1] if flip else vs)])
    for m, q in bm.items():
        k = MATS[m].get('m', 1); l = q.loops.layers.uv.new('own')      # one continuous tile layout, wrapped so it stays near zero
        for f in q.faces:
            c = f.calc_center_median(); ox, oy = round(c.x/k), round(c.y/k)
            for lp in f.loops: lp[l].uv = (lp.vert.co.x/k-ox, lp.vert.co.y/k-oy)
        p.add(q, m, fix=False, smooth=False)
    b = getattr(p, 'a', p).bm; bmesh.ops.remove_doubles(b, verts=[v for v in b.verts if abs(v.co.z-z) < 1e-5], dist=1e-4)      # neighbours share corners: one light map patch per area
def cuts(a, b, s): n = max(1, round((b-a)/s)); return [a+(b-a)*i/n for i in range(n+1)]
def arc(r, n, a0=0., a1=PI, x=XC, z=SP): return [(x-r*math.cos(a0+(a1-a0)*i/n), z+r*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
def rib(p, m, r, w, t, y, n=32, a0=0., a1=PI):
    """square-section arch: inner radius r, t thick, w wide along y"""
    bm = bmesh.new(); A = []
    for (x0, z0), (x1, z1) in zip(arc(r, n, a0, a1), arc(r+t, n, a0, a1)): A.append([bm.verts.new(q) for q in ((x0, y-w/2, z0), (x0, y+w/2, z0), (x1, y+w/2, z1), (x1, y-w/2, z1))])
    for a, b in zip(A, A[1:]):
        for i in range(4): bm.faces.new((a[i], a[(i+1) % 4], b[(i+1) % 4], b[i]))
    p.add(bm, m, grain='y')
class Duo:
    """two props in one: broad surfaces go to the mall's light map, where sun patterns show; trim, frames and lit parts take light per
    vertex, so thousands of tiny faces don't eat up the map"""
    def __init__(s, name): s.a = Prop(name, 'mall'); s.v = Prop(name+'_trim', 'mallv')
    def pick(s, m, d): d = sorted(d); return s.a if d[1]*d[2] > .8 and d[1] > .3 and not any(q in MATS.get(m, {}) for q in ('glow', 'day')) else s.v
    def b2(s, m, lo, hi, bevel=.003, sub=0, **k):
        d = [hi[i]-lo[i] for i in range(3)]; p = s.pick(m, d)
        if p is s.a: p.b2(m, lo, hi, bevel=0, **k)
        else: p.b2(m, lo, hi, bevel=bevel if min(d) > .05 else 0, sub=sub or (1.1 if max(d) > 1.6 else 0), **k)
    def quad(s, m, p, *a): d = [max(q[i] for q in p)-min(q[i] for q in p) for i in range(3)]; s.pick(m, d).quad(m, p, *a)
    def cyl(s, *a, **k): s.v.cyl(*a, **k)
    def add(s, *a, **k): s.a.add(*a, **k)
    def put(s, *a, **k): s.a.put(*a, **k); s.v.put(*a, **k); return s
# ---------------- shop units, built facing -y, then turned to face the concourse ----------------
H_ = 3.7; W_, DEP, UH = BAY, 3.4, CEIL; PW = .42; SF = 3.02; UT = CEIL+.06
STYLE = [dict(front='lampblack', side='mallwhite', floor='oak', kind='women', sx=0), dict(front='walnutfine', side='mallwhite', floor='oak', kind='home', sx=1), dict(front='lampblack', side='plasterdark', floor='malltilelo', kind='shoes', sx=0), dict(front='pal46', side='mallwhite', floor='oak', kind='kids', sx=-1),
         dict(front='blacksteel', side='walnutfine', floor='oak', kind='men', sx=1), dict(front='pal20', side='walnutfine', floor='oak', kind='books', sx=0), dict(front='pal21', side='mallwhite', floor='malltilelo', kind='food', sx=0), dict(front='pal36', side='mallwhite', floor='malltilelo', kind='beauty', sx=0),
         dict(front='lampblack', side='mallwhite', floor='malltilelo', kind='women', sx=0), dict(front='pal16', side='oak', floor='oak', kind='home', sx=-1), dict(front='pal16', side='walnutfine', floor='oak', kind='men', sx=0), dict(front='walnutfine', side='mallwhite', floor='oak', kind='home', sx=0),
         dict(front='pal63', side='mallwhite', floor='malltilelo', kind='women', sx=1), dict(front='pal13', side='walnutfine', floor='oak', kind='food', sx=0), dict(front='pal8', side='mallwhite', floor='malltilelo', kind='beauty', sx=0), dict(front='pal37', side='mallwhite', floor='malltilelo', kind='kids', sx=0)]
def unit(i, sh, gl, near, pics=True):
    """shell of one shop: piers, fascia with its lit sign, window frames, glass, side walls, floor and ceiling"""
    st = STYLE[i]; F = st['front']; x0, x1 = PW/2, W_-PW/2; d = DEP if near else 1.25; op = 1.9; c = W_/2+st['sx']*1.3; fr = F if F in ('lampblack', 'walnutfine', 'blacksteel') else 'blacksteel'
    for x in (0, W_): sh.b2('cream', (x-PW/2, -.12, 0), (x+PW/2, .25, UH), bevel=.012) if 0 else sh.b2('cream', (x-PW/2, -.12, 0), (x+PW/2, .25, UT), bevel=.012); sh.b2('creamdk', (x-PW/2-.015, -.135, 0), (x+PW/2+.015, .25, .22), bevel=.006)
    sh.b2(F, (x0, -.06, SF), (x1, .12, UT), bevel=.006, grain='x'); sh.b2(fr, (x0, -.10, SF-.02), (x1, .12, SF+.06), bevel=.004, grain='x'); sh.b2(fr, (x0, -.085, UH-.10), (x1, .0, UH), bevel=.004, grain='x')
    for a, b in ((x0, c-op/2), (c+op/2, x1)):      # window bays
        if b-a < .3: sh.b2(F, (a, .0, 0), (b, .12, SF), bevel=.004); continue
        sh.b2(fr, (a, .0, 0), (b, .12, .16), bevel=.004, grain='x'); k = max(1, round((b-a)/1.25))
        for j in range(k+1): x = a+(b-a)*j/k; sh.b2(fr, (x-.025, .01, .16), (x+.025, .09, SF), bevel=.003)
        gl.quad('glass', [(a, .05, .16), (b, .05, .16), (b, .05, SF), (a, .05, SF)]); sh.b2('mallwhite' if st['side'] != 'plasterdark' else 'plasterdark', (a, .12, 0), (b, 1.15, .14), bevel=.004)
    sh.b2(fr, (c-op/2-.03, -.02, 0), (c-op/2+.03, .14, SF), bevel=.003); sh.b2(fr, (c+op/2-.03, -.02, 0), (c+op/2+.03, .14, SF), bevel=.003)
    sh.quad(st['floor'], [(0, -.12, .002), (W_, -.12, .002), (W_, d, .002), (0, d, .002)], [(0, 0), (W_/2.4, 0), (W_/2.4, d/2.4), (0, d/2.4)])
    sh.quad(st['side'], [(x0, .12, 0), (x0, d, 0), (x0, d, UH), (x0, .12, UH)], [(0, 0), (d/1.1, 0), (d/1.1, 3.8), (0, 3.8)][::1]); sh.quad(st['side'], [(x1, d, 0), (x1, .12, 0), (x1, .12, UH), (x1, d, UH)], [(0, 0), (d/1.1, 0), (d/1.1, 3.8), (0, 3.8)])
    zc = SF+.35; sh.quad('mallwhite', [(x0, d, zc), (x1, d, zc), (x1, .12, zc), (x0, .12, zc)])
    if near or not pics:
        sh.quad(st['side'], [(x0, d, 0), (x1, d, 0), (x1, d, UH), (x0, d, UH)], [(0, 0), (5.1, 0), (5.1, 3.8), (0, 3.8)])
        for a in (.25, .5, .75):
            for b in (.9, 2.3): sh.cyl('malldl', .055, .004, (x0+(x1-x0)*a, b, zc-.005), n=12, bevel=0)
    elif pics: pic(sh, 'shoppics', KIND.index(st['kind']), (4, 2), [(x0, d, 0), (x1, d, 0), (x1, d, zc), (x0, d, zc)])
    pic(sh, 'mallsign', i, (2, 10), [(c_-2.3 if 0 else W_/2-2.35, -.064, SF+.24), (W_/2+2.35, -.064, SF+.24), (W_/2+2.35, -.064, SF+.24+.5875), (W_/2-2.35, -.064, SF+.24+.5875)]) if not (near and pics) else letters(getattr(sh, 'v', sh), i)
def letters(p, i):
    s, f, bg, fg, sz, sp = SIGNS[i]; n0 = len(p.bm.verts); h = .40*sz/92; text(p, 'signlit' if i != 7 else 'pal32', s, h*1.25, (W_/2, -.09, SF+.55), (PI/2, 0, 0), .05, FD+f+'.ttf', 1+sp/60); p.bm.verts.ensure_lookup_table(); xs = [v.co.x for v in p.bm.verts[n0:]]; w = max(xs)-min(xs); k = min(1, 4.7/w)
    if k < 1:
        for v in p.bm.verts[n0:]: v.co.x = W_/2+(v.co.x-W_/2)*k; v.co.z = SF+.55+(v.co.z-SF-.55)*k
KIND = ['women', 'home', 'shoes', 'kids', 'men', 'books', 'food', 'beauty']
LIB = {}
LESS = dict(ss=4800, sd=3600, sc=5200, st=5600, sf=5000, hw=3200, hm=3200, sg=1700)      # wall displays stay at least seven metres away
def lib(n, f):
    if n not in LIB:
        LIB[n] = f()
        if n in LESS: K.budget(LIB[n], LESS[n])
    return LIB[n]
def stock():
    """every display piece, made once"""
    F = figure; A = dict
    lib('wa', lambda: F('mq_a', 31, 9, kind='dress', stand=True, arms=(.35, .10))); lib('wb', lambda: F('mq_b', 0, 5, coat=27, stand=True, walk=.25)); lib('wc', lambda: F('mq_c', 36, 6, kind='skirt', stand=True, arms=(.1, .3))); lib('wd', lambda: F('mq_d', 20, 20, kind='dress', stand=True, sleeve=False, arms=(.2, .2))); lib('ma', lambda: F('mq_e', 7, 8, coat=8, stand=True, h=1.86, walk=.2)); lib('mb', lambda: F('mq_f', 16, 5, stand=True, h=1.86)); lib('mc', lambda: F('mq_g', 1, 25, coat=5, kind='trousers', stand=True, h=1.86, arms=(.1, .25)))
    lib('ka', lambda: F('mq_h', 43, 10, stand=True, h=1.15)); lib('kb', lambda: F('mq_i', 40, 41, kind='dress', stand=True, h=1.08)); W = (0, 31, 27, 36, 20); M = (8, 10, 2, 16, 5)
    lib('rw', lambda: rack('rk_w', W)); lib('rw2', lambda: rack('rk_w2', (32, 35, 1, 6, 52), 1.3, 2)); lib('rm', lambda: rack('rk_m', M, seed=3)); lib('rk', lambda: rack('rk_k', (43, 46, 42, 44), 1.1, 4)); lib('hw', lambda: rack('hang_w', (0, 27, 6, 20, 2), 1.5, 5, True)); lib('hm', lambda: rack('hang_m', (8, 9, 2, 5, 16), 1.5, 6, True))
    lib('tw', lambda: garment_table('tb_w', (0, 36, 27, 31))); lib('tm', lambda: garment_table('tb_m', (8, 10, 2, 16), 2))
    lib('ss', lambda: shelves('sh_shoes', 'shoes', 2.5, cols=(6, 0, 59, 21, 10, 7))); lib('sb', lambda: shelves('sh_books', 'books', 2.5, cols=(8, 9, 20, 21, 16, 26, 30, 1, 5, 13, 32, 22, 0), back='walnutfine')); lib('sf', lambda: shelves('sh_fold', 'folded', 2.5, cols=M, back='walnutfine')); lib('sd', lambda: shelves('sh_decor', 'decor', 2.5, cols=(1, 2, 14, 22, 26, 0, 13))); lib('sc', lambda: shelves('sh_bottles', 'bottles', 2.5, cols=(36, 37, 0, 2, 35, 39))); lib('st', lambda: shelves('sh_toys', 'toys', 2.5, cols=(40, 42, 43, 44, 46, 29))); lib('sg', lambda: shelves('sh_bags', 'bags', 2.5, cols=(25, 27, 6, 20, 2)))
    lib('sofa', lambda: mall_chair('sofa_h', 'upholst', 1.9)); lib('arm', lambda: mall_chair('arm_h', 'upholst2')); lib('tab', lambda: low_table()); lib('drum', lambda: drum())
def counter(name, l=2.2, m='walnutfine', top='mallwhite', case=True, goods=(28, 26, 27, 53, 30)):
    p = Prop(name); p.b2(m, (-l/2, -.3, .04), (l/2, .3, .90), bevel=.005, grain='x'); p.b2('blacksteel', (-l/2+.03, -.27, 0), (l/2-.03, .27, .05), bevel=0); p.b2(top, (-l/2-.03, -.33, .90), (l/2+.03, .33, .94), bevel=.005)
    if case:
        R = random.Random(len(name)); [p.lathe(pal(R.choice(goods)), [(.0, 0), (.055, 0), (.075, .03), (.05, .06), (0, .07)], (-l/2+.18+i*.17, y, .97+z), n=8) for i in range(int((l-.2)/.17)) for y, z in ((-.12, 0), (.06, .16))]; p.b2('galv', (-l/2, -.28, 1.24), (l/2, .2, 1.255), bevel=.002); [p.b2('galv', (x-.01, -.28, .94), (x+.01, -.26, 1.24), bevel=0) for x in (-l/2+.01, l/2-.01)]
    return p
def menu(name='menu', l=3.2):
    p = Prop(name); [p.b2('lampblack', (-l/2+i*l/3+.02, -.03, 0), (-l/2+(i+1)*l/3-.02, 0, .75), bevel=.004) for i in range(3)]; R = random.Random(3)
    for i in range(3):
        for j in range(5): x = -l/2+i*l/3+.10; p.b2('signlit', (x, -.034, .60-j*.12), (x+R.uniform(.35, .6), -.031, .628-j*.12), bevel=0); p.b2('signlit', (x+.72, -.034, .60-j*.12), (x+.84, -.031, .628-j*.12), bevel=0)
    return p
def fill(kind, add, sx, back=DEP):
    """(name, x, y, z, turn) for everything inside a unit; window pieces stand on the .14 platform"""
    c = W_/2+sx*1.3; wl = (PW/2+c-.95)/2; wr = (W_-PW/2+c+.95)/2; L, R = -PI/2, PI/2; b = back-.03; Z = .14
    def win(n, x, off=0, rz=0): add(n, x+off, .62, Z, rz)
    big = [x for x, w in ((wl, c-.95-PW/2), (wr, W_-PW/2-c-.95)) if w > .9]
    if kind == 'women':
        for k, x in enumerate(big): win(('wa', 'wd')[k % 2], x, -.33, .15); win(('wb', 'wc')[k % 2], x, .33, -.2)
        add('rw', 1.3, 2.0, 0, .0); add('rw2', 4.7, 2.0, 0, .0); add('tw', 3.0, 2.2, 0, R); add('hw', 1.1, b-.35, 0); add('hw', 4.9, b-.35, 0); add('sg', 3.0, b, 0)
    if kind == 'men':
        for k, x in enumerate(big): win(('ma', 'mc')[k % 2], x, -.33, .15); win(('mb', 'ma')[k % 2], x, .36, -.2)
        add('tm', 2.9, 2.1, 0, R); add('rm', 1.3, 2.1, 0); add('rm', 4.8, 2.1, 0); add('sf', 1.6, b, 0); add('hm', 4.3, b-.35, 0)
    if kind == 'home':
        for k, x in enumerate(big): win(('arm', 'sofa')[k % 2] if len(big) > 1 else 'sofa', x, 0, -.25 if k else .3); 
        add('sofa', 3.1, 2.2, 0, 0); add('tab', 3.1, 1.5, 0); add('drum', 4.6, 1.9, 0); add('arm', 1.3, 2.1, 0, .6); add('sd', 1.6, b, 0); add('sd', 4.3, b, 0)
    if kind == 'shoes':
        for k, x in enumerate(big): win('ped', x, -.35); win('ped2', x, .30)
        add('ss', 1.6, b, 0); add('ss', 4.3, b, 0); add('drum', 2.5, 1.9, 0); add('drum', 3.6, 2.0, 0); add('sg', .3, 2.1, 0, R)
    if kind == 'kids':
        for k, x in enumerate(big): win('ka', x, -.3, .2); win('kb', x, .3, -.2)
        add('rk', 1.4, 2.0, 0); add('rk', 4.5, 2.0, 0); add('st', 1.6, b, 0); add('st', 4.3, b, 0); add('drum', 3.0, 1.9, 0)
    if kind == 'books':
        for k, x in enumerate(big): win('bt', x)
        add('bt', 2.2, 2.0, 0); add('bt', 3.9, 2.0, 0); add('sb', 1.6, b, 0); add('sb', 4.3, b, 0); add('sb', .25, 2.0, 0, R); add('sb', W_-.25, 2.0, 0, L)
    if kind == 'food': add('cnt', 1.8, 1.7, 0); add('cnt', 4.2, 1.7, 0); add('menu', 3.0, b-.36, 2.48); add('sc', 1.6, b, 0); add('sc', 4.3, b, 0); [win('tab', x) for x in big]
    if kind == 'beauty':
        for x in big: win('ped2', x, -.3); win('ped', x, .3)
        add('bc', 1.9, 1.9, 0); add('bc', 4.1, 1.9, 0); add('sc', 1.6, b, 0); add('sc', 4.3, b, 0)
def extras():
    def ped(n, cols, h):
        p = Prop(n); p.box('mallwhite', (.36, .36, h), (0, 0, h/2), bevel=.004); [shoe(p, pal(cols[0]), (s, 0, h), PI+.5, 7, heel=True) for s in (-.06, .06)] if h < .8 else loft(p, pal(cols[1]), [(0, 0, h, .15, .07), (0, 0, h+.13, .155, .065), (0, 0, h+.24, .12, .04)], 12, e=.5); return p
    lib('ped', lambda: ped('ped_a', (40, 25), .6)); lib('ped2', lambda: ped('ped_b', (6, 20), .9))
    def bt():
        p = Prop('booktable'); p.box('walnutfine', (1.2, .8, .05), (0, 0, .78), bevel=.004, grain='x'); p.box('walnutfine', (1.0, .6, .76), (0, 0, .38), bevel=.004); R = random.Random(8)
        for i in range(5):
            for j in range(3): n = R.choice((2, 4, 6)); c = R.choice((8, 20, 21, 16, 26, 30, 13, 32, 0)); [p.box(pal(c), (.16, .22, .027), (-.46+i*.23, -.25+j*.25, .82+q*.028), bevel=0, rot=(0, 0, R.uniform(-.05, .05))) for q in range(n)]
        return p
    lib('bt', bt); lib('cnt', lambda: counter('cnt')); lib('menu', menu); lib('bc', lambda: counter('bcnt', 1.7, 'mallwhite', 'galv', True, (36, 37, 0, 39, 2)))
def place(P, ox, oy, oz, rz):
    """adds a library piece at unit coordinates"""
    c, s = math.cos(rz), math.sin(rz)
    def add(n, x, y, z=0, r=0): LIB[n].put((ox+x*c-y*s, oy+x*s+y*c, oz+z), rz=rz+r)
    return add
# ---------------- the concourse ----------------
def build_mall():
    LIB.clear(); stock(); extras(); R = random.Random(9); S = Duo('mall_shell'); V_ = Prop('mall_vault', 'mallv'); G = Prop('mall_glass', 'mallglass')
    # floors
    fr = lambda x, y: (abs(abs(x-XC)-4.3) < .07 and -2.15 < y < -.35) or (abs(x-XC) < 4.37 and (abs(y+2.08) < .07 or abs(y+.42) < .07))      # inlaid frame in front of the shop
    xs = [*[XC+s*v for s in (-1, 1) for v in (4.23, 4.37)], FL, FL+.5, XL-.45, XL+.10, XR-.10, XR+.45, FR-.5, FR]; band = lambda x, y: abs(x-(XL-.18)) < .28 or abs(x-(XR+.18)) < .28 or any(abs(y-q) < .2 for q in PY)
    ys = [YE, 0, -2.15, -2.01, -.49, -.35]+[q+s*.2 for q in PY for s in (-1, 1) if YE < q+s*.2 < 0]+[Y0+.28, Y0, BR[0], BR[1]]; well = lambda x, y: XL+.1 < x < XR-.1 and y < Y0 and not BR[0] < y < BR[1]
    grid(S, xs, ys+cuts(YE, 0, 3), 0, lambda x, y: None if well(x, y) else 'mallband' if (band(x, y) or fr(x, y) or (Y0 < y < Y0+.28)) else 'malltile')
    cx = (XC-3.0, XC+3.0); isl = [(-22.2, -12.0), (-52.0, -43.0), (-69.0, -60.0)]; carpet = lambda x, y: cx[0] < x < cx[1] and any(a < y < b for a, b in isl)
    lx = [FL, FL+.5, XL-.3, XL+.3, XR-.3, XR+.3, FR-.5, FR, *cx, cx[0]-.3, cx[1]+.3, *[XC+s*v for s in (-1, 1) for v in (4.8, 5.2)]]; ly = [YE, 0]+[q+3+s*.75 for q in PY for s in (-1, 1) if YE < q+3+s*.75 < 0]+[q+s*.3 for q in PY for s in (-1, 1) if YE < q+s*.3 < 0]+[v for a, b in isl for v in (a, b, a-.3, b+.3)]
    def low(x, y):
        if carpet(x, y): return 'mallcarpet'
        if cx[0]-.3 < x < cx[1]+.3 and any(a-.3 < y < b+.3 for a, b in isl): return 'mallbandlo'
        if cx[0]-.9 < x < cx[1]+.9 and cx[0]-.3 > 0 and not any(a-.3 < y < b+.3 for a, b in isl) and 0: return 'malltan'
        if (1.5 < abs(x-XC)-3.3 < 1.9) or (abs(x-XC) < 3.3 and any(abs(y-q-3) < .75 for q in PY)): return 'malltan'
        return 'mallbandlo' if (abs(x-XL) < .3 or abs(x-XR) < .3 or any(abs(y-q) < .3 for q in PY)) else 'malltilelo'
    grid(S, lx, ly+cuts(YE, 0, 3), LO, low)
    # slab edges, soffits, upper ceilings with a stepped edge and a cove
    for s, x in ((1, XL), (-1, XR)):
        pr = [(x+s*.10, 0), (x+s*.14, -.02), (x+s*.14, -.16), (x+s*.06, -.20), (x+s*.06, -.86), (x+s*.11, -.90), (x+s*.11, LC+.02), (x+s*.09, LC), (x-s*.35, LC), (x-s*.35, LC+.12), (x-s*.50, LC+.12), (x-s*.50, 0)]
        ext(S.v, 'cream', pr, YE, Y0, sub=2); q = x+s*.064; z0, z1 = -.855, -.205; f = [(q, YE, z0), (q, Y0, z0), (q, Y0, z1), (q, YE, z1)]; S.quad('cream', f if s < 0 else [(a, YE+Y0-b, c) for a, b, c in f]); S.b2('led', (x-s*.47, YE, LC+.10), (x-s*.40, Y0, LC+.115), bevel=0, sub=6)
        cp = [(x+s*.16, CEIL+.0), (x+s*.16, CEIL+.14), (x+s*.07, CEIL+.20), (x+s*.07, SP-.22), (x+s*.20, SP-.14), (x+s*.24, SP), (x-s*.30, SP+.02), (x-s*.30, CEIL+.12), (x-s*.22, CEIL+.12), (x-s*.22, CEIL)]; ext(S.v, 'cream', cp, YE, 0, sub=2); q = x+s*.074; z0, z1 = CEIL+.205, SP-.225; f = [(q, YE, z0), (q, 0, z0), (q, 0, z1), (q, YE, z1)]; S.quad('cream', f if s < 0 else [(a, YE-b, c) for a, b, c in f])
    for a, b in ((FL, XL-.1), (XR+.1, FR)): S.quad('mallwhite', [(a, 0, CEIL+.05), (a, YE, CEIL+.05), (b, YE, CEIL+.05), (b, 0, CEIL+.05)][::-1] if 0 else [(a, YE, CEIL+.05), (a, 0, CEIL+.05), (b, 0, CEIL+.05), (b, YE, CEIL+.05)]); S.quad('mallwhite', [(a, YE, LC+.06), (a, 0, LC+.06), (b, 0, LC+.06), (b, YE, LC+.06)])
    S.quad('mallwhite', [(XL-.1, Y0, LC+.06), (XL-.1, 0, LC+.06), (XR+.1, 0, LC+.06), (XR+.1, Y0, LC+.06)])
    ext(S.v, 'cream', [(-.10, 0), (-.14, -.02), (-.14, -.16), (-.06, -.20), (-.06, -.86), (-.11, -.90), (-.11, LC), (.3, LC), (.3, 0)], XL+.1, XR-.1, rot=(0, 0, -PI/2), at=(0, 0, 0), sub=3) if 0 else S.b2('cream', (XL+.1, Y0-.10, LC), (XR-.1, Y0+.3, -.004), bevel=.01)
    for x0, x1 in ((XL-.3, XR+.3),): S.b2('cream', (x0, Y0-.14, -.16), (x1, Y0-.02, -.004), bevel=.01)
    # back wall around Side B, and under it
    for a, b, c, d in ((FL-.3, -.25, LO, SP), (7.25, FR+.3, LO, SP), (-.25, 7.25, H_+.3, SP), (-.25, 7.25, LO, -.12)): S.b2('cream', (a, -.14, c), (b, .0, d), bevel=0, sub=3)
    bm = bmesh.new(); ring = arc(R0+.5, 24); bm.faces.new([bm.verts.new((x, -.06, z)) for x, z in ring]); S.add(bm, 'cream', fix=False)
    # piers and arches
    for i, y in enumerate(PY):
        for s, x in ((1, XL), (-1, XR)):
            q = x+s*.02; S.b2('cream', (q-.26, y-.30, LO), (q+.26, y+.30, SP), bevel=.02, seg=2); S.b2('creamdk', (q-.30, y-.34, LO), (q+.30, y+.34, LO+.28), bevel=.012); S.b2('cream', (q-.31, y-.35, SP-.30), (q+.31, y+.35, SP-.12), bevel=.02); S.b2('cream', (q-.29, y-.33, LC-.16), (q+.29, y+.33, LC-.06), bevel=.01)
            for z0, z1 in ((LO+.45, LC-.3), (.25, CEIL-.1)):
                for dy in (-.17, .17): S.b2('creamdk', (q+s*.255, y+dy-.006, z0), (q+s*.263, y+dy+.006, z1), bevel=0)
        rib(V_, 'cream', R0-.32, .46, .42, y); rib(V_, 'cream', R0-.37, .20, .06, y)
    V_2 = V_
    for i, y in enumerate([v for q in PY[:-1] for v in (q-1.5, q-3, q-4.5)]+[-1.4, -.2]): rib(V_, 'gridwhite', R0-.06, .045 if i % 3 != 1 else .075, .12, y, 24)
    for j in range(19):
        a = PI*j/18; c, sn = math.cos(a), math.sin(a); x, z = XC-R0*c, SP+R0*sn
        V_.box('gridwhite', (.11, -YE, .045), (x, YE/2, z), bevel=0, rot=(0, a, 0), grain='y', sub=6)
    # the far end: fanlight over a department store
    y = YE; [rib(V_, 'gridwhite', r, .12, .12, y+.2, 20) for r in (1.6, 3.4)]
    for j in range(1, 12): a = PI*j/12; rm = (.45+R0-.12)/2; V_.box('gridwhite', (.09, .10, R0-.57), (XC-math.cos(a)*rm, y+.2, SP+math.sin(a)*rm), bevel=0, rot=(0, a-PI/2, 0), sub=.8)
    S.b2('cream', (XL-.5, y-.1, SP-.35), (XR+.5, y+.5, SP+.12), bevel=.02); S.b2('marblec', (FL-.3, y-.3, CEIL), (FR+.3, y, SP), bevel=0); S.b2('marblec', (FL-.3, y-.2, -1.2), (FR+.3, y+.12, .0), bevel=.01)
    for z0, h in ((LO, 4.3), (0, 4.2)):
        for k in range(8): x = FL+(FR-FL)*k/7; S.b2('marblec', (x-.35, y-.2, z0), (x+.35, y+.25, z0+h), bevel=.015)
        for k in range(7):
            a, b = FL+(FR-FL)*k/7+.35, FL+(FR-FL)*(k+1)/7-.35; S.b2('marblec', (a, y-.2, z0+3.2), (b, y+.1, z0+h), bevel=.01); S.b2('blacksteel', (a, y-.02, z0), (b, y+.05, z0+.12), bevel=0); pic(S, 'shoppics', (k*3+(z0 < 0)*2) % 8, (4, 2), [(b, y-.6, z0), (a, y-.6, z0), (a, y-.6, z0+3.2), (b, y-.6, z0+3.2)]); [S.b2('blacksteel', (x-.03, y-.04, z0), (x+.03, y+.04, z0+3.2), bevel=0) for x in (a, (a+b)/2, b)]; G.quad('glass', [(a, y, z0), (b, y, z0), (b, y, z0+3.2), (a, y, z0+3.2)])
    text(V_, 'signlit', 'HALDEN & CO.', 1.0, (XC, y+.30, 3.72), (PI/2, 0, PI), .08, FD+'playfair-display-700.ttf', 1.15)
    # bridge
    b0, b1 = BR; ext(S.v, 'cream', [(b0, 0), (b0-.04, -.02), (b0-.04, -.16), (b0+.04, -.2), (b0+.04, -.62), (b0+.25, -.70), (b1-.25, -.70), (b1-.04, -.62), (b1-.04, -.2), (b1+.04, -.16), (b1+.04, -.02), (b1, 0), (b1, -.004), (b0, -.004)], -XR+.1, -XL-.1, rot=(0, 0, -PI/2), sub=3)
    # railings: glass, clamps, shoe, cap
    def rail(x0, y0, x1, y1):
        L = math.hypot(x1-x0, y1-y0); n = max(1, round(L/1.4)); a = math.atan2(y1-y0, x1-x0); mx, my = (x0+x1)/2, (y0+y1)/2; V_.box('galv', (L, .07, .10), (mx, my, .05), bevel=0, rot=(0, 0, a), grain='x'); V_.box('galv', (L, .05, .035), (mx, my, 1.075), bevel=.008, rot=(0, 0, a), grain='x', sub=3)
        for i in range(n):
            u, v = i/n+.006/L, (i+1)/n-.006/L; p = lambda t: (x0+(x1-x0)*t, y0+(y1-y0)*t); (ax, ay), (bx, by) = p(u), p(v); G.quad('glass', [(ax, ay, .10), (bx, by, .10), (bx, by, 1.06), (ax, ay, 1.06)])
            if i: qx, qy = p(i/n); V_.box('galv', (.05, .035, .06), (qx, qy, .14), bevel=0, rot=(0, 0, a)); V_.box('galv', (.05, .035, .06), (qx, qy, 1.03), bevel=0, rot=(0, 0, a)); qy > -5 and [V_.lathe('silver', [(.0125, 0), (.0125, .003), (.011, .0045), (.005, .0045), (.004, .003), (0, .003)], (qx-s*.0172*math.sin(a), qy+s*.0172*math.cos(a), z), (-s*PI/2, 0, a), 14, cap=False) for z in (.14, 1.03) for s in (-1, 1)]
    for x in (XL+.0, XR-.0):
        for a, b in zip(PY, PY[1:]):
            if b < BR[0] and a > BR[1]-.1 or (a > BR[1] > b) or (a > BR[0] > b):
                for c, d in ((a-.3, max(b+.3, BR[1])), (min(a-.3, BR[0]), b+.3)):
                    if c-d > .3 and (c > BR[1]-.01 or c < BR[0]+.01): rail(x, c, x, d)
            else: rail(x, a-.3, x, b+.3)
    rail(XL+.28, Y0, XR-.28, Y0); ew = 1.32; ec = [XC-.72, XC+.72]
    for y in BR: 
        if y == BR[1]: rail(XL, y, XC-1.5, y); rail(XC+1.5, y, XR, y)
        else: rail(XL, y, XR, y)
    es, eg = escalator('escalator'); es.bake = 'mallv'; eg.bake = 'mallglass'; run = 5.5/math.tan(math.radians(30)); [(es.put((x, BR[1]+run+2.2, LO)), eg.put((x, BR[1]+run+2.2, LO))) for x in ec]
    # shops: three-dimensional ones close by, lit pictures further off
    order = [[0, 2, 7, 4, 9, 14, 5, 12, 1, 8, 3, 10], [1, 4, 3, 5, 14, 0, 11, 8, 2, 13, 7, 12], [13, 0, 11, 2, 15, 9, 12, 7, 10, 3, 1, 5], [6, 10, 12, 8, 0, 13, 3, 14, 4, 5, 2, 9]]; shells = {}
    for side in (0, 1):
        for lev in (0, 1):
            z = LO if lev else 0
            for b in range(N_):
                i = order[side+2*lev][b]; near = b < (3 if lev == 0 else 0) or (lev == 1 and b in (2, 3)); y1 = Y0-BAY*b; key = (i, near)
                if key not in shells: shells[key] = (Duo(f'unit{i}{"n" if near else "f"}'), Prop(f'unitg{i}{"n" if near else "f"}', 'mallglass')); unit(i, *shells[key], near)
                at, rz = ((FR, y1, z), -PI/2) if side else ((FL, y1-BAY, z), PI/2)
                for p in shells[key]: p.put(at, rz=rz)
                add = place(None, *at, rz)
                if near: fill(STYLE[i]['kind'], add, STYLE[i]['sx'])
                else: fill(STYLE[i]['kind'], lambda n, x, yy, zz=0, r=0: add(n, x, yy, zz, r) if yy < 1. and b < 8 else None, STYLE[i]['sx'])
                sx = 1 if side else -1; light('main', 'AREA', ((FR if side else FL)+sx*(1.7 if near else .65), y1-BAY/2, z+3.3), 150 if near else 60, 3600, size=1.5 if near else .7, size2=4.6)
        # blank fronts beside the landing
        x = FR if side else FL; S.b2('cream', (x-(0 if side else .2), Y0, 0), (x+(.2 if side else 0), 0, UT), bevel=0); S.b2('cream', (x-(0 if side else .2), Y0, LO), (x+(.2 if side else 0), 0, LC+.1), bevel=0)
    # ceilings: downlights, slots, diffusers
    for x, zz, k in ((FL+1.45, CEIL+.05, 0), (FR-1.45, CEIL+.05, 0), (FL+1.45, LC+.06, 1), (FR-1.45, LC+.06, 1)):
        for b in range(N_+1):
            for o in (1.5, 4.5) if b else (1.4,):
                y = Y0-BAY*(b-1)-o if b else -1.4; V_.cyl('mallwhite', .12, .012, (x, y, zz-.012), n=16, bevel=.003); V_.cyl('malldl', .085, .003, (x, y, zz-.015), n=16, bevel=0)
            if b: V_.b2('creamdk', (x+.9-.06, Y0-BAY*(b-1)-4.2, zz-.006), (x+.9+.06, Y0-BAY*(b-1)-1.8, zz), bevel=0)
            y = Y0-BAY*b+3; light('main', 'SPOT', (x, min(y, -1.4), zz-.03), 420, 3600, aim=(x, min(y, -1.4), zz-3), size=.3, angle=125, blend=.9)
    for s, x in ((1, XL), (-1, XR)): light('accent', 'AREA', (x-s*.43, (YE+Y0)/2, LC+.09), 260, 3000, size=.06, size2=-YE-4); light('main', 'AREA', (x+s*.45, YE/2, SP+.1), 1500, 3800, size=.15, size2=-YE-3, rot=(PI, s*.55, 0))
    for p in (S, V_, G): p.put()
    furnish(R, isl)
    # sky dome: the picture is placed by direction, so clouds thin out toward the horizon
    d = Prop('mallsky', 'sky'); bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); rings = []
    for i in range(13):
        e = math.radians(-6+96*i/12); rings.append([(bm.verts.new((XC+150*math.cos(e)*math.cos(a), -20+150*math.cos(e)*math.sin(a), 150*math.sin(e))), (.5+.172*math.cos(e)*math.cos(a)/(max(0, math.sin(e))+.35), .5+.172*math.cos(e)*math.sin(a)/(max(0, math.sin(e))+.35))) for a in [2*PI*j/32 for j in range(32)]])
    for a, b in zip(rings, rings[1:]):
        for j in range(32):
            q = [a[j], b[j], b[(j+1) % 32], a[(j+1) % 32]]; 
            try: f = bm.faces.new([v[0] for v in q])
            except ValueError: continue
            for lp, v in zip(f.loops, q): lp[l].uv = v[1]
    d.add(bm, 'mallsky', fix=False); d.put()
    o = light('day', 'SUN', (0, 0, 40), 5.5, 5200, aim=(10.5, 21, 0), size=.01); o.data.angle = .012
def furnish(R, isl):
    ch = mall_chair(); se = mall_chair('mallsettee', ln=1.7); dr = lib('drum', drum); tb = lib('tab', low_table); pb = planter_box('planterbox'); pl = palm(fr=15, lf=17); pq = palm('palm_far', seed=6, fr=9, lf=8); bn = bin_(); dy = directory(); ps = [poster_stand(f'stand{i}', c) for i, c in enumerate((1, 2, 3, 4, 5))]; ki = kiosk(); k2 = kiosk('kiosk2', (14, 37, 11, 1), 14)
    for a, b in isl[:3]:
        m = (a+b)/2; n = 2
        for q in (-1, 1):
            y = m+q*2.4
            for s in (-1, 1): ch.put((XC+s*1.35, y+.75, LO), rz=s*PI/2+R.uniform(-.2, .2)); ch.put((XC+s*1.35, y-.75, LO), rz=s*PI/2+R.uniform(-.2, .2)); 
            tb.put((XC, y, LO)); dr.put((XC+.45*q, y+1.15, LO)); se.put((XC-q*2.35 if 0 else XC, y+q*1.95, LO), rz=0 if q > 0 else PI)
        pq.put((XC-2.4, m, LO), rz=1); pq.put((XC+2.4, m+.3, LO), rz=2.4, scale=1.12)
    for x, y in ((XC-3.9, -10.5), (XC+3.9, -25.0), (XC-3.9, -41.0), (XC+3.9, -57)): pb.put((x, y, LO), rz=PI/2)
    ki.put((XC, -27.5+1.2 if 0 else -56.0, LO)); k2.put((XC+3.1, -40.2, LO), rz=PI/2)
    for x, y, z, r in ((XL+.55, -16.2, LO, 0), (XR-.55, -30.2, LO, PI), (XR+.9, -8.8, 0, PI/2), (XL-.9, -26.8, 0, -PI/2)): bn.put((x, y, z), rz=r+PI/2)
    dy.put((XL-1.0, -5.6, 0), rz=.5); dy.put((XC+2.3, -24.6, LO), rz=0)
    for i, (x, y, z, r) in enumerate(((XR+.95, -5.2, 0, -.55), (XC-3.2, -24.4, LO, .1), (XR-1.1, -11.6, LO, -.2), (XL+1.1, -34, LO, .2), (XL-.9, -19.5, 0, .4))): ps[i].put((x, y, z), rz=r)
    pf = planter_near(); pf.put((XC-4.0, Y0+.42, 0), scale=.86); pf.put((XC+4.0, Y0+.42, 0), scale=.86); pl.put((XL-.7, -1.0, 0), scale=.88); pl.put((XR+.7, -1.0, 0), rz=2, scale=.88)
    for i in range(1, N_, 1):
        if i % 2: bna = lib(f'ban{i % 4}', lambda: banner(f'banner{i % 4}', 6 if i % 4 == 1 else 7)); bna.put((XC, PY[i]+.0, SP+R0-2.5))
    sc = sconce(); be = bench()
    for i, y in enumerate(PY[:-1]):
        for s, x in ((1, XL), (-1, XR)): sc.put((x+s*.28, y, 2.75), rz=0 if s > 0 else PI); light('accent', 'SPOT', (x+s*.42, y, 3.05), 130, 3000, aim=(x+s*1.1, y, 9), size=.05, angle=70, blend=.8); light('accent', 'SPOT', (x+s*.42, y, 2.45), 60, 3000, aim=(x+s*.36, y, -3), size=.05, angle=60, blend=.8)
    for x, y in ((XL-.85, -11.8), (XR+.85, -20.8), (XL-.85, -29.8), (XR+.85, -44.8), (XL-.85, -47.8)): be.put((x, y, 0), rz=PI/2); (pl if y > -13 else pq).put((x, y-1.6, 0), rz=y, scale=.72)
    h1, h2 = hangsign('hs1', 16), hangsign('hs2', 17); ex = exitsign(); dm = dome()
    for x, y, h in ((XL-1.5, -17.8, h1), (XR+1.5, -14.8, h2), (XL-1.9, -33, h2), (XR+1.9, -39, h1)): h.put((x, y, CEIL+.05))
    for x in (XL-.9, XR+.9): [ex.put((x, y, CEIL+.05)) for y in (-15, -51)]; [dm.put((x, y, CEIL+.05)) for y in (-3.6, -21, -45)]
    for x in (XL-1.2, XR+1.2): [h2.put((x, y, LC+.06)) for y in (-18.5,)]
    P = [figure('sh1', 2, 8, skin=53, hair=48, walk=.7, coat=20, bag=7, seed=1), figure('sh2', 11, 6, skin=51, hair=55, walk=-.8, h=1.82), figure('sh3', 36, 9, skin=54, hair=57, kind='trousers', walk=.6, coat=27, bag=25, seed=1, h=1.68), figure('sh4', 16, 5, skin=52, hair=48, walk=.75, h=1.79, bag=6), figure('sh5', 40, 40, skin=50, hair=55, kind='dress', walk=-.5, h=1.66, seed=1), figure('sh6', 7, 10, skin=53, hair=56, walk=.5, h=1.2)]
    for i, x, y, z, r in ((0, XC+3.7, -21.5, LO, .1), (1, XC-3.8, -27.0, LO, PI-.1), (3, XC-4.3, -19.0, LO, .15), (4, XC+4.2, -33.5, LO, PI), (2, XC-2.2, -41.2, LO, .3), (5, XC-1.7, -41.0, LO, .25), (1, XC+1.4, -47.5, LO, .9), (0, XL-2.0, -21.0, 0, PI), (3, XR+1.9, -24.5, 0, 0), (2, XR+2.3, -24.3, 0, .1), (4, XC-3.0, -35.0, 0, PI/2), (1, XL-1.6, -44, 0, .1), (0, XC+3.9, -58, LO, PI), (3, XC-4, -62, LO, 0)): P[i].put((x, y, z), rz=r)
for _n in ('figure', 'rack', 'garment_table', 'shelves', 'mall_chair', 'drum', 'low_table', 'planter_box', 'palm', 'bin_', 'directory', 'poster_stand', 'kiosk', 'banner', 'gate', 'hangsign', 'exitsign', 'dome', 'bench', 'sconce'):      # everything small takes light per vertex in the mall's own group
    def _w(f):
        def g(*a, **k): p = f(*a, **k); p.bake = 'mallv'; return p
        return g
    globals()[_n] = _w(globals()[_n])
_c, _m = counter, menu
def counter(*a, **k): p = _c(*a, **k); p.bake = 'mallv'; return p
def menu(*a, **k): p = _m(*a, **k); p.bake = 'mallv'; return p
