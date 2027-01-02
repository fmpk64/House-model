"""Private cinema. x 0-7.4 across, y 0 (screen wall) to 10.9 (bar wall), z up. Floor steps up twice toward the back. The rack room is behind the east wall."""
from props_theater import *
W, D, H = 7.4, 10.9, 3.70; F1, F2 = .34, .68; R1, R2 = 5.9, 8.3; SO = 3.15      # soffit height
PY = (1.3, 3.6, 5.9, 8.3, 10.7); PW = .42; TOP = 2.78; OX, OY = (1.05, 6.35), (1.75, 9.85)
RX0, RX1, RY0, RY1 = W+.22, 10.25, 7.95, 10.9; DO = (9.05, 9.95); DH = F2+2.06
NAME = 'theater'; PROBE = (3.7, 5.2, 1.75); BOX = ((0, .5, 0), (W, D, 3.5)); PROBE2 = (8.5, 9.45, 2.2); BOX2 = ((RX0, RY0, F2), (RX1, RY1, H)); SKY = (0, 0, 0, 0)
ZONES = [dict(atlas='atlas', vertex='vertex', probe=PROBE, groups=G[:6], size=2048), dict(atlas='ratlas', vertex='rvertex', probe=PROBE2, groups=('rack', 'glow', 'house'), size=1024)]
LEVELS = [[0, R1-.3, 1.5, R1, F1/2], [W-1.5, R1-.3, W, R1, F1/2], [0, R1, W, D, F1], [0, R2-.3, 1.5, R2, F1+.17], [W-1.5, R2-.3, W, R2, F1+.17], [0, R2, W+3, D+.1, F2]]
VIEWS = [dict(name='Welcome', at=(5.95, 10.05, 2.28), aim=(2.9, 1.5, 1.35)), dict(name='Best seat', at=(3.70, 6.75, 1.52), aim=(3.7, .5, 1.75)), dict(name='Front row', at=(1.05, 2.35, 1.5), aim=(4.3, 4.6, .75)), dict(name='Leather', at=(2.15, 3.15, 1.12), aim=(3.05, 4.05, .66)), dict(name='Wall trim', at=(2.35, 5.15, 1.55), aim=(0, 3.9, 1.55)), dict(name='Ceiling', at=(1.15, 7.3, 1.94), aim=(4.9, 2.0, 3.6)),
         dict(name='Loudspeaker', at=(2.05, 2.55, 1.35), aim=(.72, .75, 1.05)), dict(name='Bar', at=(1.2, 7.55, 2.02), aim=(4.3, 10.7, 1.75)), dict(name='Floor light', at=(6.75, 4.75, 1.35), aim=(5.2, 7.4, .1)), dict(name='Rack room', at=(7.98, 9.75, 2.25), aim=(9.75, 9.25, 1.85)), dict(name='Air and ducts', at=(8.15, 10.45, 2.2), aim=(9.2, 8.0, 3.35)), dict(name='Wall section', at=(8.75, 9.0, 2.2), aim=(8.75, 10.9, 1.9))]
CYC = lambda n: tuple(M(n).to_euler())
LW, RW_ = CYC(((0, 0, 1), (1, 0, 0), (0, 1, 0))), CYC(((0, 0, -1), (-1, 0, 0), (0, 1, 0)))      # lay a flat part (x across, y up, z out) on the west / east wall
def wl(group, kind, at, power, **k): o = light(group, kind, at, power, **k); o.data.color = (1, 1, 1); return o
class Wall:
    """coordinates along a side wall: y along, d out from the wall, z up. s=0 west, s=1 east"""
    def __init__(w, s): w.s = s; w.n = (1, 0, 0) if not s else (-1, 0, 0); w.rot = LW if not s else RW_
    def p(w, y, d, z): return (d if not w.s else W-d, y, z)
    def b(w, r, m, y0, y1, d0, d1, z0, z1, **k): a, b = w.p(y0, d0, z0), w.p(y1, d1, z1); r.b2(m, tuple(min(q) for q in zip(a, b)), tuple(max(q) for q in zip(a, b)), **k)
    def run(w, r, m, y0, y1, z, prof, d=0): a, b = w.p(y0, d, z), w.p(y1, d, z); r.mould(m, [b, a] if not w.s else [a, b], prof)
    def frame(w, r, m, y0, y1, z0, z1, prof, d=0): q = [w.p(y0, d, z0), w.p(y1, d, z0), w.p(y1, d, z1), w.p(y0, d, z1)]; r.mould(m, q if not w.s else q[::-1], prof, n=w.n, closed=True)
def blk(r, m, pts, prof, z):      # moulding wrapped around a block (open path), travel so that 'out' points away from the wall
    r.mould(m, [(x, y, z) for x, y in pts], prof)
def pilaster(w, y, zf, r, v, first=False):
    """walnut pier standing off the linen, lit slots down both sides, bronze lattice over a hidden loudspeaker"""
    a, b = y-PW/2, y+PW/2; D_ = .15
    wrap = lambda e, d: [w.p(a-e, 0, 0)[:2], w.p(a-e, d, 0)[:2], w.p(b+e, d, 0)[:2], w.p(b+e, 0, 0)[:2]]; ord_ = lambda q: q if w.s else q[::-1]
    w.b(r, 'wal', a+.07, b-.07, 0, .09, zf, TOP, bevel=.002)      # spine; the face board stands proud of it
    w.b(r, 'wal', a, b, .085, D_, zf+.24, TOP-.002, bevel=.004)
    for q in (a+.055, b-.055): w.b(r, 'ledcove', q-.004, q+.004, .050, .062, zf+1.12, TOP-.05, bevel=0); wl('cove', 'AREA', w.p(q+(-.006 if q < y else .006), .056, (zf+1.1+TOP)/2), 5.5, size=.012, size2=TOP-zf-1.2, rot=(0, 0, 0)).rotation_euler = (V((0, -1 if q < y else 1, 0)) @ M(((1, 0, 0), (0, 1, 0), (0, 0, 1)))).to_track_quat('-Z', 'Z').to_euler()
    w.b(r, 'wal', a-.022, b+.022, 0, D_+.022, zf, zf+.215, bevel=.004); blk(r, 'wal', ord_(wrap(.022, D_+.022)), [(0, 0), (.016, 0), (.016, .070)]+arc(.010, .070, .006, 0, 90, 2)+[(0, .078)], zf); blk(r, 'wal', ord_(wrap(0, D_)), [(0, 0), (.022, 0), (.022, .008)]+ogee(.020, .010, .003, .040, 6)+[(0, .044)], zf+.215); blk(r, 'abrass', ord_(wrap(.022, D_+.022)), [(0, 0), (.0025, .001), (.0025, .006), (0, .007)], zf+.198)
    zr = zf+1.02; blk(r, 'wal', ord_(wrap(0, D_)), RAIL, zr)
    w.frame(r, 'wal', a+.05, b-.05, zf+.32, zr-.06, [(0, 0), (0, .010), (.005, .014)]+arc(.011, .012, .005, 160, 20, 3)+[(.018, .010), (.026, -.006)], D_); w.b(r, 'hidedk', a+.074, b-.074, D_-.004, D_+.003, zf+.344, zr-.084, bevel=.002)
    # shaft: fluted stiles and the lattice
    z0, z1 = zr+.10, TOP-.13
    for q0, q1 in ((a+.012, a+.088), (b-.088, b-.012)):
        for i in range(4): c = q0+(i+.5)*(q1-q0)/4; reed(v, 'wal', w.p(c, D_, z0+.01), w.p(c, D_, z1-.01), w.n, .0074, .0085)
    w.frame(r, 'abrass', a+.098, b-.098, z0, z1, [(0, 0), (0, .012), (.003, .0145), (.007, .0145), (.010, .012), (.010, 0)], D_); w.b(r, 'velvet', a+.104, b-.104, D_-.001, D_+.0015, z0+.006, z1-.006, bevel=0)
    la, lb = a+.108, b-.108; n = 5; cw = (lb-la)/n; rows = int((z1-z0-.02)/cw); ch = (z1-z0-.02)/rows; T = .0032      # deco lattice: squares with offset inner squares
    for i in range(n+1): y_ = la+i*cw; w.b(v, 'abronze', y_-T/2, y_+T/2, D_+.004, D_+.011, z0+.01, z1-.01, bevel=0)
    for j in range(rows+1): z_ = z0+.01+j*ch; w.b(v, 'abronze', la, lb, D_+.0045, D_+.0105, z_-T/2, z_+T/2, bevel=0, grain='y')
    for i in range(n):
        for j in range(rows):
            if (i+j) % 2: continue
            c, zc = la+(i+.5)*cw, z0+.01+(j+.5)*ch; e = cw*.26; w.b(v, 'abronze', c-e, c+e, D_+.005, D_+.0095, zc-T/2, zc+T/2, bevel=0, grain='y'); w.b(v, 'abronze', c-T/2, c+T/2, D_+.005, D_+.0095, zc-e, zc+e, bevel=0)
    # capital: fan of reeds under the architrave
    blk(r, 'abrass', ord_(wrap(0, D_)), [(0, 0), (.006, .001)]+arc(.006, .006, .005, -90, 90, 4)+[(0, .011)], TOP-.112); [reed(v, 'wal', w.p(a+(i+.5)*PW/11, D_, TOP-.096), w.p(a+(i+.5)*PW/11, D_, TOP-.004), w.n, .0165, .018-.0012*abs(i-5), 5) for i in range(11)]
def bay(w, y0, y1, zf, r, v, kind):
    a, b = y0+PW/2, y1-PW/2; zr = zf+1.02; zt = TOP; LY = b-a
    door = None
    if kind in ('rackdoor', 'entry'): c = sum(DO)/2; door = (DO[0], DO[1])
    parts = [(a, b)] if not door else [(a, door[0]-.09), (door[1]+.09, b)]
    w.b(r, 'velvet', y0, y1, -.10, -.004, zf, H, bevel=0) if not door else [w.b(r, 'velvet', p, q, -.10, -.004, zf, H, bevel=0) for p, q in ((y0, door[0]), (door[1], y1))]+[w.b(r, 'velvet', door[0], door[1], -.10, -.004, DH, H, bevel=0)]
    for p, q in parts:
        L = q-p; n = max(1, round(L/.62)) if L > .4 else 1
        # toe recess with a hidden strip, then plinth, leather wainscot and chair rail
        w.b(r, 'velvet', p, q, 0, .012, zf, zf+.030, bevel=0); w.b(r, 'ledfloor', p+.01, q-.01, .016, .022, zf+.0275, zf+.032, bevel=0); wl('floor', 'AREA', w.p((p+q)/2, .030, zf+.029), 1.5*L, size=.016, size2=L-.02, rot=(0, math.radians(-14 if not w.s else 14), 0))
        r_base = [(0, 0), (.040, 0), (.040, .120)]+arc(.034, .120, .006, 0, 90, 2)+[(.034, .128)]+ogee(.034, .130, .012, .158, 6)+[(.012, .164), (0, .164)]; w.run(r, 'wal', p, q, zf+.032, r_base); w.run(r, 'abrass', p, q, zf+.150, [(0, 0), (.0405, .0), (.0425, .002), (.0425, .006), (.0405, .008), (0, .008)])
        w.b(r, 'wal', p, q, 0, .012, zf+.19, zr, bevel=0); w.run(r, 'wal', p, q, zr, RAIL, .012); w.run(r, 'abrass', p, q, zr-.016, BEADH, .012)
        if L > .3:
            cw = (L-.03)/n
            for i in range(n):
                c0, c1 = p+.015+i*cw+.012, p+.015+(i+1)*cw-.012; w.frame(r, 'wal', c0, c1, zf+.225, zr-.045, [(0, 0), (0, .016), (.004, .020), (.018, .020)]+ogee(.020, .019, .036, .004, 5)+[(.038, 0)], .012); w.frame(r, 'abrass', c0+.037, c1-.037, zf+.262, zr-.082, BEAD, .012)
                hh = zr-.082-zf-.262-.016; ww = c1-c0-.074-.016; r.hides('pads', 'padhide', w.p((c0+c1)/2, .0135, zf+.262+.008+hh/2), w.rot, ((ww+.006)/.575, (hh+.006)/.575, .9), part=i % 2)
        # upper field
        z0, z1 = zr+.10, zt-.05; w.b(r, 'wal', p, q, 0, .010, zr+.04, zt, bevel=0)
        if L < .3: continue
        if kind == 'diffuser':      # quadratic residue diffuser: wells follow n*n mod 13
            w.frame(r, 'wal', p+.02, q-.02, z0, z1, [(0, 0), (0, .150), (.006, .156), (.034, .156), (.040, .150), (.040, .012)], .010); N_ = int((L-.13)/.046); seq = [i*i % 13 for i in range(N_)]; cw = (L-.126)/N_
            for i, s_ in enumerate(seq): y_ = p+.063+i*cw; w.b(v, 'wal', y_, y_+cw-.0035, .010, .020+(12-s_)*.0102, z0+.045, z1-.045, bevel=0, sub=.3); w.b(v, 'wal', y_+cw-.0035, y_+cw, .010, .150, z0+.042, z1-.042, bevel=0, sub=.3)
            [w.b(v, 'abrass', p+.063, q-.063, .1505, .1535, z_-.0022, z_+.0022, bevel=0, grain='y') for z_ in (z0+(z1-z0)/3, z0+(z1-z0)*2/3)]
        elif door: w.frame(r, 'wal', p+.02, q-.02, z0, z1, FRAME, .010); w.b(r, 'linen', p+.07, q-.07, .010, .016, z0+.05, z1-.05, bevel=0, grain='z')
        else:
            c = (p+q)/2; bt = .085
            for p0, q0 in ((p+.015, c-bt), (c+bt, q-.015)): w.frame(r, 'wal', p0, q0, z0, z1, FRAME, .010); w.frame(r, 'abrass', p0+.054, q0-.054, z0+.054, z1-.054, BEAD, .010); w.b(r, 'linen', p0+.060, q0-.060, .010, .017, z0+.060, z1-.060, bevel=.004, grain='z')
            w.b(r, 'wal', c-bt+.012, c+bt-.012, .008, .030, z0, z1, bevel=.005, seg=2); [w.b(r, 'abrass', c+s_*(bt-.008)-.003, c+s_*(bt-.008)+.003, .008, .020, z0, z1, bevel=.001) for s_ in (-1, 1)]
def rect(z, e): return [(OX[0]+e, OY[0]+e, z), (OX[1]-e, OY[0]+e, z), (OX[1]-e, OY[1]-e, z), (OX[0]+e, OY[1]-e, z)]
BEADH = [(0, 0), (.0015, 0)]+arc(.0015, .004, .004, -90, 90, 4)+[(0, .008)]
def build():
    r = TP('room', 'atlas'); v = TP('fine', 'vertex'); L, E = Wall(0), Wall(1); R = random.Random(4)
    # ---- floors, steps and risers: carpet over walnut nosings with a lit lip ----
    def slab_(x0, x1, y0, y1, z): r.b2('carpet', (x0, y0, z-.03), (x1, y1, z), bevel=0)
    slab_(0, W, 1.2, R1+.02, 0); slab_(0, W, R1, R2+.02, F1); slab_(0, W, R2, D, F2)
    def nose(x0, x1, y, z, h, led=True):      # riser face under a nosing at y facing the screen
        r.b2('wal', (x0, y+.012, z-h), (x1, y+.03, z-.03), bevel=0, grain='x'); r.b2('wal', (x0, y-.022, z-.034), (x1, y+.045, z+.004), bevel=.008, seg=3, grain='x'); r.b2('abrass', (x0, y-.004, z+.0035), (x1, y+.006, z+.0052), bevel=.0006, grain='x'); r.b2('abrass', (x0, y-.0235, z-.022), (x1, y-.021, z-.016), bevel=0, grain='x')
        if led: r.b2('ledfloor', (x0+.01, y+.001, z-.0385), (x1-.01, y+.007, z-.0345), bevel=0); wl('floor', 'AREA', ((x0+x1)/2, y+.000, z-.040), 2.6*(x1-x0), size=x1-x0-.02, size2=.014, rot=(math.radians(-16), 0, 0))
    for y, z in ((R1, F1), (R2, F2)):
        nose(1.5, W-1.5, y, z, .34)
        for x0, x1 in ((0, 1.5), (W-1.5, W)): nose(x0, x1, y, z, .17); r.b2('carpet', (x0, y-.3, z-.20), (x1, y+.01, z-.17), bevel=0); nose(x0, x1, y-.3, z-.17, .17)
        for x in (1.5, W-1.5): r.b2('wal', (x-.018, y-.31, z-.34), (x+.018, y+.01, z-.165), bevel=.004)
    gz = F1+.06      # return air: long bar grille in the face under the bar
    r.b2('abronze', (1.75, R2-.006, gz), (W-1.75, R2+.010, gz+.17), bevel=.002, grain='x'); r.b2('velvet', (1.77, R2-.008, gz+.016), (W-1.77, R2-.002, gz+.154), bevel=0); [v.b2('abronze', (1.77, R2-.014, gz+.022+i*.0125), (W-1.77, R2-.004, gz+.0265+i*.0125), bevel=0, grain='x') for i in range(11)]; [v.b2('abronze', (1.77+i*.387, R2-.012, gz+.016), (1.775+i*.387, R2-.002, gz+.154), bevel=0) for i in range(1, 10)]
    # ---- side walls ----
    fl = (0, 0, F1, F2)
    for w in (L, E):
        for i, y in enumerate(PY): zf = (0, 0, 0, F1, F2)[i]; pilaster(w, y, zf, r, v)
        for i in range(4): bay(w, PY[i], PY[i+1], fl[i], r, v, ('diffuser', 'plain', 'plain', 'entry' if not w.s else 'rackdoor')[i])
        bay(w, PY[4], D+PW/2, F2, r, v, 'plain') if 0 else w.b(r, 'wal', PY[4]+PW/2-.01, D, 0, .012, F2, TOP, bevel=0)
        # entablature: architrave, reeded frieze with brass discs, dentils, crown
        w.b(r, 'wal', 1.0, D, 0, .020, TOP, SO, bevel=0); w.run(r, 'wal', 1.0, D, TOP, ARCHI, .020); w.run(r, 'abrass', 1.0, D, TOP+.036, [(0, 0), (.0305, 0), (.0325, .002), (.0325, .006), (.0305, .008), (0, .008)], .020)
        fz0, fz1 = TOP+.108, TOP+.225; n = int((D-1.1)/.0235)
        for i in range(n):
            y = 1.05+i*.0235
            if min(abs(y-q) for q in PY) < .10: continue
            reed(v, 'wal', w.p(y+.009, .020, fz0), w.p(y+.009, .020, fz1), w.n, .0105, .010, 3)
        for q in PY: w.b(r, 'wal', q-.085, q+.085, .018, .040, fz0-.004, fz1+.004, bevel=.004, seg=2); [v.lathe('abrass', [(rr, 0), (rr, .004), (rr-.005, .007), (rr-.008, .005)], w.p(q, .040+j*.0015, (fz0+fz1)/2), (0, PI/2 if not w.s else -PI/2, 0), n=28, cap=(j == 2)) for j, rr in enumerate((.042, .030, .016))]
        for i in range(int((D-1.1)/.052)): y = 1.06+i*.052; w.b(v, 'wal', y, y+.032, .020, .052, fz1+.010, fz1+.040, bevel=0)
        w.b(r, 'wal', 1.0, D, .02, .030, fz1+.002, fz1+.046, bevel=0); w.run(r, 'wal', 1.0, D, SO-.097, [(a*.95, b*.73) for a, b in CROWN], .030)
    # ---- soffit, tray, cove, coffers ----
    DL = [(x, y) for x in (.44, W-.44) for y in (2.45, 3.6, 4.75, 5.9, 7.1, 8.3, 9.5)]+[(x, 10.35) for x in (2.2, 3.2, 4.2, 5.2)]+[(x, 1.55) for x in (.74, W-.74)]+[(x, 1.46) for x in (1.75, 3.05, 4.35, 5.65)]; SD = [(x, y) for x in (.80, W-.80) for y in (4.6, 7.9)]
    for x0, x1, y0, y1 in ((-.02, OX[0], 0, D+.02), (OX[1], W+.02, 0, D+.02), (OX[0], OX[1], 0, OY[0]), (OX[0], OX[1], OY[1], D+.02)):
        inn = lambda x, y: x0 < x < x1 and y0 < y < y1; cut((x1-x0, y1-y0, .05), ((x0+x1)/2, (y0+y1)/2, SO+.025), [('c', x, y, .0455) for x, y in DL if inn(x, y)]+[('b', x-.052, y-.65, x+.052, y+.65) for x, y in SD if inn(x, y)], 'suede', r)
    r.mould('wal', rect(SO, 0), [(0, .10), (-.030, .10), (-.030, .092), (-.030, .004), (-.034, 0), (-.060, -.006), (-.074, -.006), (-.080, 0)][::-1]+[], closed=True) if 0 else None
    r.mould('wal', rect(SO, 0), [(-.095, 0), (-.095, -.010), (-.088, -.016), (-.070, -.016)]+ogee(-.068, -.016, -.030, -.034, 6)+[(-.026, -.034), (-.026, -.040), (.004, -.040), (.008, -.034), (.008, .060), (.004, .066), (-.016, .066), (-.016, 0)], closed=True)
    r.mould('abrass', rect(SO, 0), [(.0075, -.014), (.0105, -.012), (.0105, -.004), (.0075, -.002)], closed=True)
    CW = .27; cz = 3.53      # cove: shelf above the soffit, pale wall behind, then the upper border
    ex = lambda e: [(OX[0]-e, OY[0]-e), (OX[1]+e, OY[0]-e), (OX[1]+e, OY[1]+e), (OX[0]-e, OY[1]+e)]
    q = [(*p, SO+.05) for p in ex(CW)]; r.mould('suede', q, [(0, 0), (.0, .25)]+[(.13*(1-math.cos(a)), .25+.13*math.sin(a)) for a in [PI/2*i/6 for i in range(1, 7)]], closed=True, inv=True)
    for a, b, rot, s_ in (((OX[0]-.09, (OY[0]+OY[1])/2), OY[1]-OY[0]+.1, 0, 1), ((OX[1]+.09, (OY[0]+OY[1])/2), OY[1]-OY[0]+.1, 0, -1)): wl('cove', 'AREA', (a[0], a[1], SO+.062), 46, size=.02, size2=b, rot=(0, math.radians(180-12*s_), 0))
    for y, s_ in ((OY[0]-.09, 1), (OY[1]+.09, -1)): wl('cove', 'AREA', ((OX[0]+OX[1])/2, y, SO+.062), 30, size=OX[1]-OX[0]+.1, size2=.02, rot=(math.radians(180+12*s_), 0, 0))
    BX, BY = (OX[0]+.34, OX[1]-.34), (OY[0]+.34, OY[1]-.34)      # star field
    for x0, x1, y0, y1 in ((OX[0]-.16, BX[0], OY[0]-.16, OY[1]+.16), (BX[1], OX[1]+.16, OY[0]-.16, OY[1]+.16), (BX[0], BX[1], OY[0]-.16, BY[0]), (BX[0], BX[1], BY[1], OY[1]+.16)): r.b2('suede', (x0, y0, cz), (x1, y1, cz+.05), bevel=0)
    beams = [BY[0]+(BY[1]-BY[0])*t for t in (1/3, 2/3)]; BW = .11
    ys = [BY[0]]+[q for b in beams for q in (b-BW, b+BW)]+[BY[1]]; ZS = cz+.10
    for b in beams: cut((BX[1]-BX[0]+.04, 2*BW, .13), ((BX[0]+BX[1])/2, b, cz+.035), [('c', x, b, .0455) for x in (2.23, 3.2, 4.2, 5.17)], 'wal', r); [r.b2('abrass', (BX[0], b+s_*.045-.003, cz-.032), (BX[1], b+s_*.045+.003, cz-.029), bevel=0, grain='x') for s_ in (-1, 1)]
    for y0, y1 in zip(ys[::2], ys[1::2]):
        p4 = [(BX[0], y0, cz), (BX[1], y0, cz), (BX[1], y1, cz), (BX[0], y1, cz)]; r.mould('wal', p4, [(-.055, 0), (-.055, -.010), (-.048, -.014), (-.020, -.014)]+ogee(-.018, -.014, .020, .030, 6)+[(.022, .030), (.022, .040)]+ogee(.024, .042, .050, .080, 6)+[(.052, .100)], closed=True); r.mould('abrass', p4, [(.0205, .030), (.0235, .0305), (.0245, .0335), (.0235, .0365), (.0205, .037)], closed=True); r.b2('starcloth', (BX[0], y0, ZS-.005), (BX[1], y1, ZS+.02), bevel=0)
    r.b2('velvet', (-.1, -.1, H-.02), (W+.1, D+.1, H+.05), bevel=0)
    wl('house', 'AREA', (W/2, 4.6, cz-.08), 75, size=3.6, size2=6.5)      # soft fill: what the downlights scatter off the room
    dl = downlight(); cs = ceiling_speaker(); sl = slot_diffuser()
    for x, s_ in ((.44, -1), (W-.44, 1)):
        for y in (2.45, 3.6, 4.75, 5.9, 7.1, 8.3, 9.5): dl.put((x, y, SO)); wl('house', 'SPOT', (x, y, SO-.012), 420, aim=(x+s_*.16, y, 0), size=.03, angle=64, blend=.7)
        for y in (3.0, 6.5, 9.0): cs.put((x-s_*.33, y, SO-.0005))
        for y in (4.6, 7.9): sl.put((x-s_*.36, y, SO-.0005))
    for x in (2.2, 3.2, 4.2, 5.2): dl.put((x, 10.35, SO)); wl('house', 'SPOT', (x, 10.35, SO-.012), 220, aim=(x, 10.32, 0), size=.03, angle=52, blend=.8)
    for b in beams:
        for x in (2.23, 3.2, 4.2, 5.17): dl.put((x, b, cz-.030)); wl('house', 'SPOT', (x, b, cz-.045), 420, aim=(x, b+.1, 0), size=.03, angle=50, blend=.8)
    # ---- front: stepped portal, stage, screen ----
    for i, (y, e, m) in enumerate(((1.02, .0, 'wal'), (.86, .10, 'dbronze'), (.72, .19, 'wal'))):
        y1 = y+.16; z1 = SO-e*.9; r.b2(m, (0, y-.02, 0), (e+.10, y1, z1), bevel=.004); r.b2(m, (W-e-.10, y-.02, 0), (W, y1, z1), bevel=.004); r.b2(m, (e+.10, y-.02, z1-.10), (W-e-.10, y1, z1+.02), bevel=.004, grain='x')
        pth = [(e+.10, y1, .2), (e+.10, y1, z1-.10), (W-e-.10, y1, z1-.10), (W-e-.10, y1, .2)]; r.mould('abrass', pth, [(0, 0), (0, .004), (.004, .005), (.008, .004), (.008, 0)], n=(0, 1, 0), flip=True)
        if i < 2: [r.b2('ledcove', (x-.003, y-.035, .25), (x+.003, y-.028, z1-.12), bevel=0) for x in (e+.085, W-e-.085)]; [wl('cove', 'AREA', (x, y-.03, 1.6), 9, size=.014, size2=2.5, rot=(PI/2, 0, 0) if 0 else (-PI/2, 0, 0)) for x in (e+.09, W-e-.09)]; wl('cove', 'AREA', (W/2, y-.03, z1-.09), 16, size=W-.5, size2=.014, rot=(-PI/2, 0, 0))
    r.b2('velvet', (0, .02, 0), (W, .08, H), bevel=0)      # pleated black cloth behind everything
    for i in range(74): x = .25+i*(W-.5)/73; reed(v, 'velvet', (x, .08, .2), (x, .08, 2.9), (0, 1, 0), .047, .055, 4, .7)
    r.b2('lacquer', (0, .05, .0), (W, 1.24, .20), bevel=.006, seg=2, grain='x'); r.b2('wal', (0, 1.235, .0), (W, 1.27, .165), bevel=.003, grain='x'); r.b2('abrass', (0, 1.236, .168), (W, 1.266, .176), bevel=.001, grain='x'); r.b2('ledfloor', (.1, 1.272, .004), (W-.1, 1.276, .010), bevel=0); wl('floor', 'AREA', (W/2, 1.285, .030), 9, size=W-.2, size2=.016, rot=(math.radians(35), 0, 0))
    sx0, sx1, sz0, sz1 = 1.37, 6.03, .915, 2.865; sy = .50; sc = TP('screen', 'none'); sc.quad('film', [(sx1, sy, sz0), (sx0, sy, sz0), (sx0, sy, sz1), (sx1, sy, sz1)]); sc.put()
    r.mould('velvet', [(sx1, sy-.01, sz0), (sx0, sy-.01, sz0), (sx0, sy-.01, sz1), (sx1, sy-.01, sz1)], [(0, .012), (-.055, .040), (-.085, .040), (-.085, -.06)], n=(0, 1, 0), closed=True); r.mould('abrass', [(sx1, sy-.01, sz0), (sx0, sy-.01, sz0), (sx0, sy-.01, sz1), (sx1, sy-.01, sz1)], [(-.082, .038), (-.082, .043), (-.088, .043), (-.088, .030)], n=(0, 1, 0), closed=True)
    r.b2('velvet', (sx0-.05, sy-.05, sz0-.05), (sx1+.05, sy-.012, sz1+.05), bevel=0); wl('cove', 'AREA', (W/2, sy-.06, sz1+.06), 12, size=4.6, size2=.02, rot=(math.radians(-60), 0, 0)); [wl('cove', 'AREA', (x, sy-.07, 1.9), 6, size=.02, size2=1.9, rot=(-PI/2, 0, 0)).__setattr__('rotation_euler', (V((s_, -.7, 0))).to_track_quat('-Z', 'Z').to_euler()) for x, s_ in ((sx0-.07, -1), (sx1+.07, 1))]
    st = statement_speaker(); [st.put((x, .66, .2), rz=PI+a) for x, a in ((.74, .16), (W-.74, -.16))]; [solid(x-.5, .3, x+.5, 1.2) for x in (.74, W-.74)]
    r.b2('ledlip', (1.45, .875, .872), (W-1.45, .880, .876), bevel=0); wl('cove', 'AREA', (W/2, .885, .868), 13, size=4.4, size2=.02, rot=(math.radians(-22), 0, 0))
    sb = sub_array(); sb.put((W/2, .62, .2), rz=PI)
    for x in (.74, W-.74): wl('sconce', 'SPOT', (x, 1.55, SO-.012), 130, aim=(x, .55, .95), size=.03, angle=42, blend=.8); dl.put((x, 1.55, SO)); wl('house', 'SPOT', (x, 1.55, SO-.014), 260, aim=(x, .75, .8), size=.03, angle=56, blend=.8)
    for x in (1.75, 3.05, 4.35, 5.65): dl.put((x, 1.46, SO)); wl('house', 'SPOT', (x, 1.46, SO-.012), 260, aim=(x, .95, .2), size=.03, angle=62, blend=.8)
    # ---- seats ----
    tags = iter(('A4', 'A3', 'A2', 'A1', 'B4', 'B3', 'B2', 'B1'))
    for row, (y, z) in enumerate(((4.05, 0), (6.95, F1))):
        for i in range(4):
            x = (i-1.5)*.985; t = next(tags); s_ = recliner('seat'+t, t); s_.put((W/2+x, y-.035*x*x, z+.001), rz=-math.atan(x/9)); wl('floor', 'AREA', (W/2+x, y-.035*x*x, z+.056), 1.6, size=.70, size2=.66)
    solid(1.72, 3.38, 5.68, 4.72); solid(1.72, 6.28, 5.68, 7.62); pl = pillow(); pl.put((W/2-1.47, 3.90, .66), rot=(math.radians(68), .12, .18), scale=.92); pl.put((W/2+.49, 6.90, F1+.66), rot=(math.radians(68), -.1, -.1), scale=.92)
    th_ = throw(); th_.put((W/2-1.5*.985, 4.05-.035*(1.5*.985)**2, .001), rz=-math.atan(-1.5*.985/9))
    rem = remote(); rem.put((W/2+.49, 3.83, .560), rot=(.13, 0, .35)); pc = popcorn(); pc.put((W/2-.49, 3.86, .558)); gl = TP('glasses'); tumbler(gl, W/2+.870, 3.695, .606, .034); gl.put()
    # ---- bar ----
    bx0, bx1 = 1.6, 5.8; by = R2+.06; bz = F2+1.06; r.b2('wal', (bx0+.05, by+.03, F2), (bx1-.05, by+.16, bz-.05), bevel=.003); r.b2('blacktop', (bx0, by-.03, bz-.045), (bx1, by+.47, bz), bevel=.008, seg=3, grain='x'); r.b2('abrass', (bx0+.004, by-.026, bz-.053), (bx1-.004, by+.466, bz-.045), bevel=.001, grain='x')
    for i in range(int((bx1-bx0-.14)/.046)): x = bx0+.07+i*.046; reed(v, 'wal', (x+.023, by+.030, F2+.128), (x+.023, by+.030, bz-.06), (0, -1, 0), .0215, .0215, 6, .16)
    r.mould('wal', [(bx0+.05, by+.03, F2), (bx1-.05, by+.03, F2)], [(0, 0), (.022, 0), (.022, .11), (.014, .12), (0, .128)], flip=True); r.b2('ledshelf', (bx0+.06, by+.012, bz-.058), (bx1-.06, by+.018, bz-.053), bevel=0); wl('sconce', 'AREA', (W/2, by+.008, bz-.060), 12, size=bx1-bx0-.2, size2=.012, rot=(math.radians(8), 0, 0)); wl('sconce', 'AREA', (W/2, by+.30, bz-.060), 9, size=bx1-bx0-.2, size2=.012)
    for x in (bx0+.12, W/2, bx1-.12): r.b2('wal', (x-.03, by+.15, bz-.30), (x+.03, by+.42, bz-.053), bevel=.006, seg=2, taper=.6)
    r.tube('abrass', [(bx0+.10, by+.26, F2+.22), (bx1-.10, by+.26, F2+.22)], .018, 12); [r.tube('abrass', [(x, by+.15, F2+.22), (x, by+.26, F2+.22)], .012, 8) for x in (bx0+.3, W/2, bx1-.3)]
    solid(bx0-.05, R2-.2, bx1+.05, by+.5); so = stool(); [so.put((x, 9.20+dy, F2+.001), rz=a) for x, a, dy in ((2.2, .08, 0), (3.2, -.05, .03), (4.2, .35, .08), (5.2, .0, 0))]; solid(1.95, 8.95, 5.45, 9.45)
    bs = bar_set(); bs.put((2.75, by+.20, bz)); pc.put((4.75, by+.20, bz)); rem.put((3.75, by+.24, bz), rz=PI-.15)
    # ---- rear wall: back bar, projector window, posters ----
    RP = (1.15, 2.15, 5.25, 6.25); n_ = (0, -1, 0)
    def rb(m, x0, x1, d0, d1, z0, z1, q=r, **k): q.b2(m, (x0, D-d1, z0), (x1, D-d0, z1), **k)
    def rrun(m, x0, x1, z, prof, d=0, q=r): q.mould(m, [(x0, D-d, z), (x1, D-d, z)], prof, flip=True)
    def rframe(m, x0, x1, z0, z1, prof, d=0, q=r): q.mould(m, [(x0, D-d, z0), (x1, D-d, z0), (x1, D-d, z1), (x0, D-d, z1)], prof, n=n_, closed=True)
    N0, N1 = 2.3, 5.1; NZ0, NZ1 = F2+.98, F2+1.94; PZ = (2.70, 3.08); dn = .34      # niche and projector port are recessed
    for x0, x1, z0, z1 in ((0, N0, F2, SO), (N1, W, F2, SO), (N0, N1, NZ1, PZ[0]), (N0, 3.25, PZ[0], SO), (4.15, N1, PZ[0], SO), (3.25, 4.15, PZ[1], SO)): rb('wal', x0, x1, -.02, .012, z0, z1, bevel=0)
    for x0, x1, z0, z1, dd, m in ((N0, N1, NZ0, NZ1, dn, 'wal'), (3.25, 4.15, *PZ, .95, 'velvet')):
        rb(m, x0-.02, x0, -dd, 0, z0, z1, bevel=0); rb(m, x1, x1+.02, -dd, 0, z0, z1, bevel=0); rb(m, x0, x1, -dd, 0, z1, z1+.02, bevel=0, grain='x'); rb(m, x0, x1, -dd-.02, -dd, z0-.05, z1, bevel=0, grain='x'); rb(m, x0, x1, -dd, 0, z0-.02, z0, bevel=0, grain='x')
    rframe('abrass', 3.25, 4.15, *PZ, [(0, 0), (-.004, .010), (-.020, .014), (-.034, .010), (-.036, 0)], .012); rframe('wal', 3.25, 4.15, *PZ, [(-.036, 0), (-.036, .022), (-.044, .026), (-.070, .020), (-.078, 0)], .012); pg = TP('port_glass', 'none'); pg.b2('niche', (3.25, D-.004, PZ[0]), (4.15, D+.002, PZ[1]), bevel=0); pg.put(); projector().put((3.7, D+.42, PZ[0]+.003)); wl('sconce', 'AREA', (3.7, D+.3, PZ[1]-.01), 3, size=.7, size2=.3)
    rframe('abrass', N0, N1, NZ0, NZ1, [(0, 0), (-.003, .006), (-.014, .008), (-.018, 0)], .012); rframe('wal', N0, N1, NZ0, NZ1, [(-.018, 0), (-.018, .020), (-.026, .026), (-.060, .022), (-.070, .010), (-.070, 0)], .012)
    for k_, z in enumerate((NZ0+.34, NZ0+.64)): r.b2('abrass', (N0, D+.02, z-.010), (N1, D+dn-.01, z), bevel=.002, grain='x'); r.b2('ledshelf', (N0+.02, D+dn-.03, z-.016), (N1-.02, D+dn-.022, z-.010), bevel=0); wl('sconce', 'AREA', (W/2, D+dn-.05, z-.014), 7, size=N1-N0-.1, size2=.012, rot=(math.radians(-25), 0, 0))
    wl('sconce', 'AREA', (W/2, D+dn-.05, NZ1-.01), 8, size=N1-N0-.1, size2=.012, rot=(math.radians(-25), 0, 0)); r.b2('ledshelf', (N0+.02, D+dn-.03, NZ1-.006), (N1-.02, D+dn-.022, NZ1-.001), bevel=0)
    wl('sconce', 'AREA', (W/2, D+.035, NZ1-.012), 7, size=N1-N0-.1, size2=.012, rot=(math.radians(28), 0, 0))
    bt = TP('bottles'); x = N0+.12
    for k_, z in enumerate((NZ0, NZ0+.34, NZ0+.64)):
        x = N0+.12
        while x < N1-.10:
            if k_ == 1 and R.random() < .5 or k_ == 0: [tumbler(bt, x, D+.17+q*.095, z) for q in (-1, 0)] if k_ else bottle(bt, x, D+.17+R.uniform(-.04, .05), z, R.randrange(6)); x += .11
            else: bottle(bt, x, D+.17+R.uniform(-.03, .05), z, R.randrange(6), .88); x += .115+R.random()*.05
    bt.put()
    # counter below: walnut doors, black stone top, wine cooler in the middle
    rb('blacktop', N0-.12, N1+.12, -.33, .46, NZ0-.045, NZ0-.005, bevel=.006, seg=3, grain='x'); rb('wal', N0-.08, N1+.08, .012, .40, F2+.09, NZ0-.045, bevel=.002); rb('gearblk', N0-.06, N1+.06, .012, .36, F2, F2+.09, bevel=0); rb('ledfloor', N0-.04, N1+.04, .368, .374, F2+.082, F2+.088, bevel=0); wl('floor', 'AREA', (W/2, D-.385, F2+.085), 6, size=N1-N0, size2=.014)
    cw = (N1-N0+.16)/5
    for i in range(5):
        x0 = N0-.08+i*cw+.004; x1 = x0+cw-.008
        if i == 2:
            rb('gearblk', x0, x1, .40, .424, F2+.10, NZ0-.055, bevel=.004); rb('velvet', x0+.045, x1-.045, .405, .4255, F2+.15, NZ0-.10, bevel=0); wg = TP('wineglass', 'none'); wg.b2('niche', (x0+.045, D-.4285, F2+.15), (x1-.045, D-.4265, NZ0-.10), bevel=0); wg.put(); r.b2('ledshelf', (x0+.05, D-.4262, NZ0-.112), (x1-.05, D-.4255, NZ0-.106), bevel=0)
            for j in range(5):
                z = F2+.20+j*.125; r.b2('spruce', (x0+.05, D-.4262, z-.035), (x1-.05, D-.4255, z-.020), bevel=0, grain='x'); [(v.lathe('greengloss', [(.030, 0), (.030, .0004), (.020, .0012), (0, .0016)], (x0+.10+q*.083, D-.4256, z+.015), (PI/2, 0, 0), 18, cap=False), v.cyl('abrass' if (q+j) % 3 else 'redstripe', .013, .0008, (x0+.10+q*.083, D-.4264, z+.015), (PI/2, 0, 0), 14, 0)) for q in range(5)]
            r.tube('abrass', [(x1-.022, D-.452, F2+.30), (x1-.022, D-.452, NZ0-.22)], .007, 8); [r.tube('abrass', [(x1-.022, D-.424, z), (x1-.022, D-.452, z)], .005, 6) for z in (F2+.32, NZ0-.24)]; continue
        rb('wal', x0, x1, .40, .420, F2+.10, NZ0-.055, bevel=.003); rframe('wal', x0+.05, x1-.05, F2+.15, NZ0-.105, [(0, 0), (0, .004), (.006, .006), (.010, .004), (.022, -.008), (.024, -.010)], .420); rframe('abrass', x0+.045, x1-.045, F2+.145, NZ0-.10, [(0, 0), (0, .002), (.004, .002), (.004, 0)], .420); r.tube('abrass', [((x0+.030) if i % 2 else (x1-.030), D-.446, NZ0-.30), ((x0+.030) if i % 2 else (x1-.030), D-.446, NZ0-.14)], .0055, 8); [r.tube('abrass', [((x0+.030) if i % 2 else (x1-.030), D-.420, z), ((x0+.030) if i % 2 else (x1-.030), D-.446, z)], .004, 6) for z in (NZ0-.28, NZ0-.16)]
    solid(N0-.15, D-.50, N1+.15, D+1)
    # rear trim and posters with picture light
    for x0, x1 in ((.17, N0-.12), (N1+.12, W-.17)): rrun('wal', x0, x1, F2, BASE, .012); rrun('wal', x0, x1, F2+1.02, RAIL, .012); rframe('wal', x0+.06, x1-.06, F2+.26, F2+.96, [(0, 0), (0, .016), (.004, .020), (.018, .020)]+ogee(.020, .019, .036, .004, 5)+[(.038, 0)], .012)
    for c0, c1 in ((.17, N0-.12), (N1+.12, W-.17)):
        c = (c0+c1)/2; [r.hides('pads', 'padhide', (c+s_*.40, D-.0135, F2+.61), (PI/2, 0, 0), ((c1-c0)/2/.64, .60/.575, .8), part=int(s_ > 0)) for s_ in (-1, 1)]; z0, z1 = F2+1.13, TOP-.06; hh = z1-z0-.08; ww = hh*2/3; k_ = 0 if c < 3 else 1
        rb('dbronze', c-ww/2-.045, c+ww/2+.045, .012, .050, z0, z1, bevel=.005, seg=2); r.mould('abrass', [(c-ww/2, D-.050, z0+.04), (c+ww/2, D-.050, z0+.04), (c+ww/2, D-.050, z1-.04), (c-ww/2, D-.050, z1-.04)], [(0, 0), (0, .004), (-.006, .007), (-.012, .004), (-.012, 0)], n=n_, closed=True); r.quad('poster', [(c-ww/2, D-.0515, z0+.04), (c+ww/2, D-.0515, z0+.04), (c+ww/2, D-.0515, z1-.04), (c-ww/2, D-.0515, z1-.04)], [(k_/3, 0), ((k_+1)/3, 0), ((k_+1)/3, 1), (k_/3, 1)]); wl('sconce', 'AREA', (c, D-.07, (z0+z1)/2), 3.0, size=ww, size2=hh, rot=(-PI/2, 0, 0))
    rrun('wal', 0, W, TOP, ARCHI, .012) if 0 else [rrun('wal', a, b, TOP, ARCHI, .012) for a, b in ((0, 3.17), (4.23, W))]; rrun('wal', 0, W, SO-.097, [(a*.95, b*.73) for a, b in CROWN], .012)
    # ---- entry: padded leather doors with brass studs (west) ----
    c = sum(DO)/2; ed = TP('entry'); hw = (DO[1]-DO[0])/2-.005; zh = DH-F2
    for w in (L, E):
        q = [w.p(DO[0], 0, F2), w.p(DO[0], 0, DH), w.p(DO[1], 0, DH), w.p(DO[1], 0, F2)]; cas = [(-.100, 0), (-.100, .034), (-.092, .040), (-.070, .040)]+ogee(-.068, .039, -.030, .026, 6)+[(-.028, .030), (-.012, .030), (-.006, .024), (0, .018), (0, -.02)]; r.mould('wal', q if w.s else q[::-1], [(a, b) for a, b in cas], n=w.n, flip=False) if 1 else None
        r.mould('abrass', q if w.s else q[::-1], [(-.030, .0255), (-.030, .0315), (-.027, .0315), (-.027, .0255)], n=w.n)
    L.b(r, 'hidedk', DO[0], DO[1], -.03, .004, F2+.005, DH, bevel=.004)
    for j in range(3): z0 = F2+.07+j*(zh-.10)/3; z1 = z0+(zh-.10)/3-.03; [r.hides('pads', 'padhide', (.0055, (y0+y1)/2, (z0+z1)/2), LW, ((y1-y0)/.575, (z1-z0)/.575, .9), part=(j+k_) % 2) for k_, (y0, y1) in enumerate(((DO[0]+.05, c-.012), (c+.012, DO[1]-.05)))]; [v.lathe('abrass', [(.0065, 0), (.0055, .003), (.003, .005), (0, .0056)], (.005, y, z), (0, PI/2, 0), 8, cap=False) for y0, y1 in ((DO[0]+.035, c-.004), (c+.004, DO[1]-.035)) for i in range(15) for y, z in ((y0+(y1-y0)*i/14, z1+.014), )]
    r.b2('wal', (.004, c-.003, F2+.01), (.010, c+.003, DH), bevel=0)
    for s_ in (-1, 1): r.tube('abrass', [(.085, c+s_*.055, F2+.80), (.085, c+s_*.055, F2+1.30)], .013, 12); [(r.tube('abrass', [(.03, c+s_*.055, z), (.085, c+s_*.055, z)], .008, 8), r.cyl('abrass', .019, .005, (.028, c+s_*.055, z), (0, PI/2, 0), 18)) for z in (F2+.86, F2+1.24)]
    # ---- fittings on the side walls ----
    sn = sconce(); sl_ = step_light()
    for w in (L, E):
        rz = PI/2 if not w.s else -PI/2
        for i in (1, 2): y = (PY[i]+PY[i+1])/2; z = fl[i]+1.88-(.12 if i == 2 else 0); sn.put(w.p(y, .031, z), rz=rz); [wl('sconce', 'AREA', w.p(y, .115, z+s_*.265), 7.5, size=.09, size2=.05, rot=(0 if s_ < 0 else PI, 0, 0)) for s_ in (-1, 1)]; wl('sconce', 'POINT', w.p(y, .16, z), 5.5, size=.05)
        for y, zf in ((PY[1], 0), (PY[2], 0), (PY[3], F1), (PY[4], F2)): sl_.put(w.p(y, .1735, zf+.135), rz=rz); wl('floor', 'SPOT', w.p(y, .195, zf+.150), 7, aim=w.p(y, .62, zf), size=.02, angle=118, blend=.9)
    L.b(r, 'lacquer', DO[1]+.045, DO[1]+.045+.001, 0, .001, F2+1.2, F2+1.2001, bevel=0) if 0 else None
    kp = TP('keypad'); slab(kp, 'abrass', .080, .120, .004, .006, (0, 0, 0), (PI/2, 0, 0), ch=.001); [kp.b2('lacquer', (-.030, -.0085, .030-i*.021), (.030, -.005, .047-i*.021), bevel=.002) for i in range(5)]; [kp.b2('ledshelf', (.020, -.0088, .037-i*.021), (.024, -.0084, .040-i*.021), bevel=0) for i in range(5)]; kp.put((.075, 10.62, F2+1.25), rz=PI/2) if 0 else kp.put((W-.155, 10.70, F2+1.16), rz=-PI/2)
    r.put(); v.put(); rack_room()
    for n_ in ('statement', 'subs', 'sconce', 'steplight', 'barset', 'popcorn', 'rack1', 'rack2', 'rack3', 'stool', 'extinguisher', 'thermostat'): orient(Prop.all[n_])
    for s_ in ((-2, -1, .22, D+1), (W-.22, -1, W+.3, DO[0]+.05), (W-.22, DO[1]-.05, W+.3, D+1), (-1, -1, W+1, 1.45), (-1, D-.2, W, D+2)): solid(*s_)
    SOLID[:] = [s_ for s_ in SOLID if s_[2]-s_[0] > .05]
def rack_room():
    """everything that makes the room next door work, left open to view"""
    r = TP('rackroom', 'ratlas'); v = TP('rackfine', 'rvertex'); R = random.Random(8); X0, X1, Y0, Y1 = RX0, RX1, RY0, RY1
    r.b2('rubberfl', (X0-.25, Y0, F2-.03), (X1, Y1, F2), bevel=0, grain='y'); r.b2('ghost', (X1, Y0, F2), (X1+.06, Y1, H), bevel=0); r.b2('ghost', (X0, Y0-.06, F2), (X1, Y0, H), bevel=0); r.b2('ghost', (X0, Y1, F2), (X1, Y1+.06, H), bevel=0); r.b2('suededk', (X0-.1, Y0, H), (X1, Y1, H+.05), bevel=0)
    for a, b in ((Y0, DO[0]-.02), (DO[1]+.02, Y1)): r.b2('ghost', (X0-.05, a, F2), (X0, b, H), bevel=0)
    r.b2('ghost', (X0-.05, DO[0]-.02, DH+.02), (X0, DO[1]+.02, H), bevel=0)
    for y in (DO[0]-.02, DO[1]+.02): r.b2('wal', (W-.01, y-.02, F2), (X0+.012, y+.02, DH+.02), bevel=.003)
    r.b2('wal', (W-.01, DO[0]-.02, DH), (X0+.012, DO[1]+.02, DH+.04), bevel=.003); r.b2('abrass', (W+.0, DO[0], F2), (X0-.01, DO[1], F2+.006), bevel=.002, grain='y')
    dr = TP('rackdoor', 'rvertex'); w_ = DO[1]-DO[0]-.01; dr.b2('wal', (0, -.022, .01), (w_, .022, DH-F2-.008), bevel=.003); [dr.b2('gearblk', (.01, s*.0225-.0006, .012), (w_-.01, s*.0225+.0006, .03), bevel=0) for s in (-1, 1)]; [dr.mould('wal', [(.10, s*.022, z0), (w_-.10, s*.022, z0), (w_-.10, s*.022, z1), (.10, s*.022, z1)][::1 if s < 0 else -1], [(0, 0), (0, .004), (.006, .006), (.010, .004), (.022, -.008)], n=(0, s, 0), closed=True) for s in (-1, 1) for z0, z1 in ((.14, .92), (1.04, 1.94))]; [(dr.lathe('abrass', [(.026, 0), (.026, .004), (.010, .006), (.010, .045), (0, .046)], (w_-.06, s*.022, 1.0), (PI/2 if s < 0 else -PI/2, 0, 0), 18), dr.tube('abrass', [(w_-.06, s*.062, 1.0), (w_-.18, s*.062, 1.0)], .009, 10)) for s in (-1, 1)]; dr.put((X0+.03, DO[0]-.005, F2), rz=-math.radians(4))
    for y0, y1 in ((Y0, DO[0]-.08), (DO[1]+.08, Y1)): r.b2('gearblk', (X0, y0, F2), (X0+.012, y1, F2+.10), bevel=.002)
    r.b2('gearblk', (X0, Y0, F2), (X1, Y0+.012, F2+.10), bevel=.002)
    # racks, fronts facing the door
    I1 = [('ups', 3), ('power', 1), ('vent', 1), ('amp', 3), ('blank', 1), ('amp', 3, 1), ('vent', 1), ('amp', 3), ('blank', 1), ('amp', 3, 1), ('vent', 1), ('amp', 2), ('vent', 1), ('proc', 3), ('blank', 1), ('matrix', 1), ('player', 2), ('vent', 1), ('fan', 2)]
    I2 = [('ups', 3), ('power', 1), ('drawer', 3), ('blank', 1), ('server', 3), ('vent', 1), ('server', 2), ('blank', 1), ('player', 2), ('vent', 1), ('proc', 3), ('blank', 1), ('switch', 1), ('patch', 1), ('blank', 1), ('switch', 1), ('patch', 1), ('vent', 1), ('matrix', 1), ('shelf', 1), ('fan', 2)]
    I3 = [('blank', 2), ('power', 1), ('dimmer', 4), ('vent', 1), ('dimmer', 4), ('vent', 1), ('dimmer', 4), ('blank', 1), ('power', 1), ('amp', 2), ('vent', 1), ('amp', 2, 1), ('blank', 1), ('matrix', 1), ('proc', 2), ('vent', 1), ('amp', 2), ('blank', 1), ('fan', 2)]
    xf = X1-.72; ry = [Y0+.62+i*.66 for i in range(3)]
    for i, it in enumerate((I3, I1, I2)):
        k_ = rack(f'rack{i+1}', it, 36); k_.bake = 'rvertex'; k_.put((xf, ry[i], F2+.001), rz=-PI/2); wl('glow', 'AREA', (xf-.03, ry[i]-.276, F2+1.0), 1.3, size=.01, size2=1.7, rot=(PI/2, 0, 0)).rotation_euler = V((-.2, 1, 0)).to_track_quat('-Z', 'Z').to_euler(); wl('glow', 'AREA', (xf-.03, ry[i]+.276, F2+1.0), 1.3, size=.01, size2=1.7).rotation_euler = V((-.2, -1, 0)).to_track_quat('-Z', 'Z').to_euler()
    solid(xf-.12, Y0, X1+1, Y1); r.b2('gearblk', (xf+.0, Y0+.02, F2), (xf+.02, ry[0]-.335, F2+.1+36*U), bevel=.002); r.b2('gearblk', (xf, ry[2]+.335, F2), (xf+.02, Y1-.02, F2+.1+36*U), bevel=.002)
    top = F2+.001+36*U+.16; T_ = 3.42
    # cable tray with dressed looms dropping into the racks
    ty = (Y0+.05, Y1-.05); tx = xf+.18; zt = top+.20
    for s in (-.10, .10): r.b2('galvz', (tx+s-.003, ty[0], zt), (tx+s+.003, ty[1], zt+.05), bevel=0, grain='y')
    [v.b2('galvz', (tx-.10, ty[0]+i*.20, zt+.002), (tx+.10, ty[0]+i*.20+.018, zt+.008), bevel=0) for i in range(15)]; [v.tube('galvz', [(tx+s, y, zt+.05), (tx+s, y, H)], .004, 6) for s in (-.10, .10) for y in (Y0+.4, Y1-.4)]
    for i, (c, n) in enumerate((('catblue', 7), ('catblk', 7), ('catwht', 7), ('catyel', 5))):
        cx = tx-.066+i*.044
        for k_ in range(n): a = k_*2*PI/6; o = (0, 0) if k_ == 6 or n == 1 else (.0078*math.cos(a), .0078*math.sin(a)); v.tube(c, [(cx+o[0], ty[0]+.05, zt+.022+o[1]), (cx+o[0], (ty[0]+ty[1])/2, zt+.022+o[1]), (cx+o[0], ty[1]-.05, zt+.022+o[1])], .0036, 5)
        [v.torus('catblk', .0135, .0018, (cx, ty[0]+.25+q*.36, zt+.022), (PI/2, 0, 0), 12, 4) for q in range(8)]
        for j, y in enumerate(ry):
            yy = y-.17+i*.055
            for k_ in range(4): o = (k_-1.5)*.0075; v.tube(c, spl([V((cx+.02, yy+.10+o, zt+.030)), V((cx+.05, yy+.03+o, zt+.030)), V((cx+.07, yy+o, zt-.03)), V((cx+.07, yy+o, top-.02))], 4), .0034, 5)
    # ducts: lined supply trunk with a silencer, round take-offs with dampers, insulated flex to the theater; exhaust above the racks
    dy0, dy1 = Y0+.05, Y0+.47; dz0, dz1 = 3.13, 3.55
    def duct(x0, x1, m='galvz'): r.b2(m, (x0, dy0, dz0), (x1, dy1, dz1), bevel=.002, grain='x')
    duct(X0+.95, X1); [r.mould('galvz', [(x, dy0, dz0), (x, dy1, dz0), (x, dy1, dz1), (x, dy0, dz1)], [(0, -.012), (-.028, -.012), (-.028, .012), (0, .012)], n=(1, 0, 0), closed=True) for x in (X0+.95, X0+1.42, X1-.06)]; r.b2('foil', (X0+.10, dy0-.02, dz0-.03), (X0+.95, dy1+.03, dz1+.03), bevel=.012, seg=2, grain='x'); [r.mould('gearblk', [(x, dy0-.02, dz0-.03), (x, dy1+.03, dz0-.03), (x, dy1+.03, dz1+.03), (x, dy0-.02, dz1+.03)], [(0, -.012), (-.002, -.012), (-.002, .012), (0, .012)], n=(1, 0, 0), closed=True) for x in (X0+.25, X0+.55, X0+.85)]
    [[v.cyl('alu', .005, .006, (x, dy0+.03+q*.09, dz0-.030), (PI, 0, 0), 6) for q in range(5)] for x in (X0+.95, X0+1.42)]; [v.b2('galvz', (X0+1.50+i*.0+.0, dy0+.02, dz0-.002), (X1-.08, dy1-.02, dz0), bevel=0) for i in range(1)]; text(v, 'catblk', 'SUPPLY  /  LINED  /  700 CFM', .040, (X0+1.90, dy1+.001, 3.36), (PI/2, 0, PI), .0006); text(v, 'catblk', 'SILENCER', .050, (X0+1.18, dy1+.001, 3.34), (PI/2, 0, PI), .0006); text(v, 'catblk', '<', .05, (X0+1.60, dy1+.001, 3.27), (PI/2, 0, 0), .0006)
    [[v.b2('gearblk', (x-.014, dy0-.02, dz0-.05), (x+.014, dy1+.02, dz0-.045), bevel=.001), [v.tube('galvz', [(x, y, dz0-.05), (x, y, H)], .005, 6) for y in (dy0-.01, dy1+.01)]] for x in (X0+1.30, X1-.3)]
    for i, (x, tgt) in enumerate(((X0+.28, DO[1]+.50), (X0+.68, DO[1]+.20))):      # take-offs: collar, damper with handle, flex sweeping to the wall
        y = dy1+.03; z = 3.34; rr = .125; r.lathe('galvz', [(rr+.012, 0), (rr, .006), (rr, .24)], (x, y, z), (-PI/2, 0, 0), 28, cap=False); [r.torus('galvz', rr, .004, (x, y+q, z), (PI/2, 0, 0), 28, 5) for q in (.05, .19)]; v.cyl('alu', .010, .018, (x, y+.12, z-rr), (PI, 0, 0), 10); v.b2('alu', (x-.006, y+.06, z-rr-.022), (x+.006, y+.18, z-rr-.017), bevel=.001); v.b2('catyel', (x-.02, y+.20, z-rr-.006), (x+.02, y+.235, z-rr-.001), bevel=0)
        pt = spl([V((x, y+.24, z)), V((x, y+.60, z-.02)), V((x-.02, tgt-.55, z-.05)), V((x-.06, tgt-.12, z-.02)), V((X0+.14, tgt, z)), V((X0-.06, tgt, z))], 9); rs = [(.150+.0065*math.sin(k_*2.4)) for k_ in range(len(pt))]; fp = TP(f'flex{i}', 'rvertex'); fp.tube('foil', pt, rs, 20); fp.put(); [v.tube('gearblk', [(pt[k_].x+.158*math.cos(a), pt[k_].y, pt[k_].z+.158*math.sin(a)) for a in [PI+PI*q/10 for q in range(11)]]+[(pt[k_].x+.158, pt[k_].y, H)], .004, 5) for k_ in (12, 24)]
        r.torus('gearblk', .150, .006, (x, y+.235, z), (PI/2, 0, 0), 28, 6)
    ez = 3.36; ex = xf+.50; r.cyl('galvz', .11, Y1-Y0-.62, (ex, Y0+.60, ez), (-PI/2, 0, 0), 30, .002); [r.torus('galvz', .111, .0035, (ex, Y0+.66+q*.16, ez), (PI/2, 0, 0), 30, 5) for q in range(14)]; r.lathe('gearblk', [(.11, 0), (.150, .05), (.155, .07), (.155, .23), (.150, .25), (.11, .30)], (ex, Y1-.62, ez), (-PI/2, 0, 0), 32); r.b2('gearblk', (ex-.05, Y1-.53, ez-.20), (ex+.05, Y1-.41, ez-.145), bevel=.006); v.tube('catblk', spl([V((ex, Y1-.47, ez-.2)), V((ex-.02, Y1-.40, ez-.26)), V((ex+.10, Y1-.2, ez-.3)), V((X1, Y1-.15, ez-.3))], 5), .005, 6)
    for y in ry: pt = spl([V((ex, y, ez-.10)), V((ex, y, ez-.16)), V((ex-.02, y+.02, (top+ez)/2)), V((ex-.04, y, top+.05)), V((ex-.04, y, top-.01))], 7); v.tube('galvz', pt, [(.064 if k_ % 2 else .058) for k_ in range(len(pt))], 14); r.lathe('gearblk', [(.085, 0), (.085, .008), (.066, .012), (.066, .05)], (ex-.04, y, top-.002), n=24, cap=False)
    # wall-mounted cooling head, line set, drain
    hx0 = X0+.50; v.b2('catwht', (X0+.35, Y0, 2.62), (X0+1.25, Y0+.215, 2.92), bevel=.03, seg=3); v.b2('gearblk', (X0+.42, Y0+.15, 2.625), (X0+1.18, Y0+.217, 2.655), bevel=.004); [v.b2('plastic_lt', (X0+.42, Y0+.12+i*.022, 2.616), (X0+1.18, Y0+.124+i*.022, 2.634), bevel=0) for i in range(4)]; v.cyl('ledg', .003, .001, (X0+1.15, Y0+.2155, 2.70), (-PI/2, 0, 0), 8, 0)
    [v.tube(m, spl([V((X0+1.24, Y0+.05, 2.70+q)), V((X0+1.36, Y0+.05, 2.70+q)), V((X0+1.42, Y0+.05, 2.78+q)), V((X0+1.42, Y0+.05, 3.1))], 5), rr, 10) for m, rr, q in (('catblk', .017, 0), ('copper', .007, .035))]
    # electrical: panel board with its door open, lighting processor, conduit
    px = X0+.50; pz = F2+.95
    r.b2('geargry', (px-.19, Y0, pz), (px+.19, Y0+.10, pz+.80), bevel=.004); r.b2('gearblk', (px-.165, Y0+.10, pz+.03), (px+.165, Y0+.104, pz+.77), bevel=.002); v.b2('catblk', (px-.06, Y0+.104, pz+.68), (px+.06, Y0+.118, pz+.74), bevel=.002)
    for i in range(14):
        for s in (-1, 1): z = pz+.10+i*.039; v.b2('catblk', (px+s*.055-.045, Y0+.104, z), (px+s*.055+.045, Y0+.116, z+.034), bevel=.002); v.b2('catwht' if (i*s) % 5 else 'redprint', (px+s*.030-.008, Y0+.116, z+.011), (px+s*.030+.008, Y0+.124, z+.023), bevel=.001); v.b2('cream', (px+s*.130-.022, Y0+.1042, z+.006), (px+s*.130+.022, Y0+.1048, z+.028), bevel=0)
    dd = TP('paneldoor', 'rvertex'); dd.b2('geargry', (0, -.006, 0), (.37, .006, .79), bevel=.003); dd.b2('cream', (.05, .0062, .30), (.32, .0070, .68), bevel=0); [dd.b2('catblk', (.07, .0070, .33+i*.022), (.07+.10+.08*((i*7) % 3)/2, .0074, .334+i*.022), bevel=0) for i in range(15)]; dd.put((px-.19, Y0+.104, pz+.005), rz=math.radians(118))
    for i, x in enumerate((px-.12, px-.04, px+.04, px+.12)): r.tube('galvz', [(x, Y0+.05, pz+.80), (x, Y0+.05, dz0-.05 if x < X0+.9 else 3.5)], .0135, 10); v.cyl('galvz', .020, .03, (x, Y0+.05, pz+.795), n=12); [v.b2('galvz', (x-.026, Y0+.0, z), (x+.026, Y0+.066, z+.014), bevel=.002) for z in (pz+1.02,)]
    lx = X0+1.12; r.b2('geargry', (lx-.20, Y0, F2+1.02), (lx+.20, Y0+.085, F2+1.52), bevel=.004); v.b2('gearblk', (lx-.17, Y0+.085, F2+1.05), (lx+.17, Y0+.088, F2+1.49), bevel=.001)
    for i in range(3): v.b2('anod', (lx-.15, Y0+.088, F2+1.08+i*.135), (lx+.15, Y0+.115, F2+1.19+i*.135), bevel=.003); [v.cyl('leda' if (i+q) % 4 else 'ledg', .0024, .001, (lx-.12+q*.024, Y0+.1155, F2+1.17+i*.135), (-PI/2, 0, 0), 8, 0) for q in range(9)]; [v.b2('catgrn', (lx-.13+q*.034, Y0+.1152, F2+1.085+i*.135), (lx-.105+q*.034, Y0+.124, F2+1.10+i*.135), bevel=.001) for q in range(8)]
    for x in (lx-.12, lx-.06, lx, lx+.06): r.tube('galvz', [(x, Y0+.045, F2+1.52), (x, Y0+.045, 2.61)], .0115, 8)
    fe = TP('extinguisher', 'rvertex'); fe.lathe('redstripe', [(0, 0), (.060, .002), (.066, .012), (.066, .33), (.055, .375), (.024, .40), (.022, .42)], n=26); fe.cyl('abrass', .018, .03, (0, 0, .42), n=12); fe.b2('gearblk', (-.012, -.07, .455), (.012, .05, .468), bevel=.003); fe.b2('gearblk', (-.012, -.075, .485), (.012, .05, .497), bevel=.003); fe.tube('catblk', spl([V((0, .02, .44)), V((.05, .03, .44)), V((.078, .02, .33)), V((.076, .0, .12))], 6), .009, 8); fe.b2('cream', (-.035, -.0672, .12), (.035, -.0655, .28), bevel=0); fe.put((X0+.085, Y0+.16, F2+.08), rz=PI/2+.3)
    # ---- north wall: a cut-away sample of the theater wall, layer by layer, and the drawing ----
    s0 = X0+.50; s1 = s0+1.16; z0, z1 = F2+.32, F2+1.86; yb = Y1-.16; r.b2('wal', (s0-.05, yb-.02, z0-.05), (s1+.05, Y1, z0), bevel=.004, grain='x'); r.b2('wal', (s0-.05, yb-.02, z1), (s1+.05, Y1, z1+.05), bevel=.004, grain='x'); [r.b2('wal', (x-.05 if x == s0 else x, yb-.02, z0), (x if x == s0 else x+.05, Y1, z1), bevel=.004) for x in (s0, s1)]
    [r.b2('stud', (x, yb+.055, z0), (x+.038, yb+.145, z1), bevel=.002) for x in (s0+.01, s0+.40, s0+.80, s1-.048)]; [r.b2('wool', (x+.04, yb+.065, z0+.01), (x+.36 if x < s0+.7 else s1-.05, yb+.14, z1-.01), bevel=.012, seg=2, grain='z') for x in (s0+.01, s0+.40, s0+.80)]
    for z in (z0+.22, z0+.77, z0+1.32): r.b2('galvz', (s0+.0, yb+.036, z-.032), (s0+1.0, yb+.042, z+.032), bevel=.001, grain='x'); [(v.b2('geargry', (x-.022, yb+.042, z-.03), (x+.022, yb+.056, z+.03), bevel=.003), v.cyl('rubber', .019, .014, (x, yb+.056, z), (PI/2, 0, 0), 14), v.cyl('alu', .006, .018, (x, yb+.052, z), (PI/2, 0, 0), 6)) for x in (s0+.03, s0+.42, s0+.82)]
    cut = [(s0+.36, 'gyp', .024, .035), (s0+.50, 'mlv', .0195, .0235), (s0+.64, 'gyp', .007, .019), (s0+.80, 'foam', -.012, .006), (s0+.92, 'linen', -.016, -.0125)]
    for x, m, a, b in cut: r.b2(m, (x, yb+a, z0), (s1, yb+b, z1-.0), bevel=.0008, grain='z')
    for i, (x, t) in enumerate(((s0+.16, 'STUDS + WOOL'), (s0+.43, 'BOARD'), (s0+.57, 'VINYL'), (s0+.72, 'BOARD'), (s0+.86, 'FOAM'), (s0+1.04, 'LINEN'))): v.b2('abrass', (x-.052 if len(t) < 7 else x-.10, yb-.0225, z1+.014), (x+.052 if len(t) < 7 else x+.10, yb-.020, z1+.036), bevel=.001); text(v, 'catblk', t, .0125, (x, yb-.0228, z1+.025), (PI/2, 0, 0), .0004)
    wl('rack', 'AREA', ((s0+s1)/2, yb-.16, z1+.30), 5, size=1.1, size2=.03, aim=((s0+s1)/2, yb+.05, z0+.5))
    fx = s1+.0; 
    dw = .62; dh = dw*1000/1400; cx = X0+.008; cy = Y1-.48; cz = F2+1.45; fr = TP('planframe', 'rvertex'); [fr.quad('drawing', [(-dw/2+dw*(i+a)/8, -.004, -dh/2+dh*(j+b)/6) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))], [((i+a)/8, (j+b)/6) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]) for i in range(8) for j in range(6)]; fr.mould('abrass', [(-dw/2, 0, -dh/2), (dw/2, 0, -dh/2), (dw/2, 0, dh/2), (-dw/2, 0, dh/2)], [(.004, 0), (.004, .012), (-.004, .016), (-.016, .014), (-.018, 0)], n=(0, -1, 0), closed=True); fr.put((cx+.004, cy, cz), rz=PI/2)
    th = TP('thermostat', 'rvertex'); th.lathe('alu', [(.044, 0), (.044, .016), (.040, .020)], rot=(PI/2, 0, 0), n=36, cap=False); th.lathe('lacquer', [(.040, .0195), (0, .0195)], rot=(PI/2, 0, 0), n=30, cap=False); cellq(th, 5, -.056, .056, -.014, .014, -.0200); th.put((X0+.001, DO[0]-.30, F2+1.42), rz=PI/2)
    # work lights
    for y in (Y0+.95, Y1-.85): r.b2('gearblk', (X0+.35, y-.035, 3.08), (X0+1.65, y+.035, 3.12), bevel=.004); r.b2('ledwork', (X0+.37, y-.028, 3.074), (X0+1.63, y+.028, 3.081), bevel=0); [v.tube('galvz', [(x, y, 3.12), (x, y, H)], .0015, 4) for x in (X0+.5, X0+1.5)]; wl('rack', 'AREA', (X0+1.0, y, 3.07), 46, size=1.25, size2=.05)
    r.put(); v.put(); solid(X0-.1, Y0-.5, X0+1.45, Y0+.22); solid(s0-.08, yb-.12, s1+.08, Y1+1); solid(X0-.4, Y1-.05, X1, Y1+1); solid(W+.1, DO[0]-.14, X0+.95, DO[0]+.04)
def stars(n=1100, seed=3):
    R = random.Random(seed); o = []
    BX, BY = (OX[0]+.39, OX[1]-.39), (OY[0]+.39, OY[1]-.39); b = [BY[0]-.05+(BY[1]-BY[0]+.1)*t for t in (1/3, 2/3)]
    while len(o) < n:
        x, y = R.uniform(*BX), R.uniform(*BY)
        if any(abs(y-q) < .18 for q in b): continue
        band = math.exp(-((x-3.7-(y-5.8)*.35)/.55)**2)
        if R.random() > .32+.68*band: continue
        o.append([round(x, 3), round(y, 3), round(.25+R.random()**4*1.2, 2), round(R.random(), 2)])
    return o
