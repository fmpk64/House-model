"""Office lobby on Broad Street. x 0 (curtain wall, west, street side) to 12 (stone wall), y 0 (front) to 16 (desk end), z up. North is +y."""
from props_lobby import *
W, D, H = 12.0, 16.0, 9.0
NAME = 'lobby'; PROBE = (6.0, 7.5, 2.6); BOX = ((0, 0, 0), (W, D, H)); SKY = (.62, .76, 1.0, 2.6); SIZE = 2048
VIEWS = [dict(name='Lobby', at=(5.3, .8, 1.6), aim=(6.1, 16, 3.5)), dict(name='Broad Street', at=(7.9, 7.7, 1.6), aim=(-12, 7.2, 8.6)), dict(name='Reception', at=(3.9, 10.4, 1.6), aim=(6.6, 15.2, 1.7)), dict(name='Seating', at=(3.1, 1.9, 1.5), aim=(8.6, 5.9, .7)),
         dict(name='Ceiling', at=(7.6, 3.2, 1.6), aim=(5.4, 11.0, 8.6)), dict(name='Elevators', at=(7.6, 8.4, 1.6), aim=(12, 12.2, 1.9)), dict(name='Revolving door', at=(4.3, 7.6, 1.6), aim=(-.2, 10.8, 1.7)), dict(name='From the desk', at=(8.9, 13.4, 1.6), aim=(2.6, 1.5, 2.7))]
def build():
    r = Prop('room', 'atlas'); g = .002
    r.b2('felt', (-.2, -.1, -.06), (15.2, D+5.2, -.014), bevel=0)
    for i in range(10):
        for j in range(18):
            if i < 2 and j in (7, 8, 9) and 0: continue
            r.b2('terrazzo', (i*1.2+g, j*1.2+g-.4, -.05), ((i+1)*1.2-g, (j+1)*1.2-g-.4, 0), bevel=.001, grain='fix' if 0 else 'y')
    # entry mat in a recessed metal frame
    r.b2('blacksteel', (1.55, 9.0, 0), (3.5, 12.0, .006), bevel=.002); [r.b2('rubber', (1.60+i*.062, 9.05, .004), (1.645+i*.062, 11.95, .012), bevel=.002, grain='y') for i in range(30)]
    # ---- curtain wall ----
    F = 'darkbronze'; gp = Prop('curtain_glass', 'none'); n = 10; m = D/n; rows = (0, 3.05, 6.05, H)
    for i in range(n+1):
        y = i*m; door = i == 7 
        for z0, z1 in zip(rows, rows[1:]):
            if y and abs(y-10.5) < 1.2 and z0 == 0: continue
            r.b2(F, (-.02, y-.032, z0), (.16, y+.032, z1), bevel=.004); r.b2(F, (-.10, y-.032, z0), (-.05, y+.032, z1), bevel=.004)
    for z in rows:
        zz = min(max(z, .05), H-.05); parts = ((0, 9.2), (11.8, D)) if z == 0 else ((0, D),)
        for a, b in parts: r.b2(F, (-.02, a, zz-.05), (.13, b, zz+.05), bevel=.004, grain='y'); r.b2(F, (-.10, a, zz-.04), (-.05, b, zz+.04), bevel=.004, grain='y'); r.b2('blacksteel', (-.01, a, zz+.05), (.05, b, zz+.062), bevel=.001, grain='y')
    for i in range(n):
        for z0, z1 in zip(rows, rows[1:]):
            a, b = i*m+.03, (i+1)*m-.03
            if z0 == 0 and a < 11.8 and b > 9.2: continue
            gp.b2('glass', (-.045, a, z0+.05), (-.025, b, z1-.05), bevel=0)
    gp.b2('glass', (-.045, 9.0, 2.95), (-.025, 12.0, 3.0), bevel=0); gp.put()
    for y in (9.0, 9.16, 11.84, 12.0): r.b2(F, (-.10, y-.03, 0), (.16, y+.03, 3.05), bevel=.004)
    rv, rg = revolving_door(); rv.put((0, 10.5, .002)); rg.put((0, 10.5, .002)); [solid(-1.5, 9.1, 1.38, 11.9)]
    # ---- front wall: stone with bronze fins and artwork ----
    for i in range(6):
        for j in range(5): r.b2('limestone', (i*2+.003, -.12, j*1.8+.003), ((i+1)*2-.003, 0, (j+1)*1.8-.003), bevel=.002, grain='z')
    r.b2('felt', (0, -.14, 0), (12, -.10, H), bevel=0); r.b2('blacksteel', (0, 0, 0), (W, .012, .10), bevel=.002)
    # ---- right wall: limestone below, mezzanine above ----
    EY = (10.6, 13.2); ph = 1.12
    def stone(y0, y1, z0, z1): r.b2('limestone', (W, y0+.003, z0+.003), (W+.10, y1-.003, z1-.003), bevel=.002, grain='y')
    ys = [0, 1.9, 3.8, 5.7, 7.6, 9.2]+[9.2+.1]
    for j in range(4):
        for a, b in zip(ys[:5], ys[1:6]): stone(a, b, j*ph, (j+1)*ph)
        for a, b in ((9.2, EY[0]-.72), (EY[0]+.72, EY[1]-.72), (EY[1]+.72, D)):
            stone(a, b, j*ph, (j+1)*ph)
    for e in EY: stone(e-.72, e+.72, 2.63, 4*ph)
    r.b2('felt', (W+.09, 0, 0), (W+.13, D, 4*ph), bevel=0); r.b2('blacksteel', (W-.012, 0, 0), (W, EY[0]-.75, .10), bevel=.002, grain='y'); r.b2('blacksteel', (W-.012, EY[1]+.75, 0), (W, D, .10), bevel=.002, grain='y')
    for i, e in enumerate(EY): elevator('elevator' if not i else 'elevator2').put((W+.03, e, .001), rz=-PI/2)
    for e in EY: light('main', 'SPOT', (W-.75, e, 4.3), 70, 3300, aim=(W-.45, e, 0), size=.05, angle=62, blend=.9)
    zf = 4*ph; r.b2('white', (W-.0, 0, zf+.02), (W+3.1, D, zf+.36), bevel=.004); r.b2(F, (W-.03, 0, zf-.02), (W+.03, D, zf+.40), bevel=.004, grain='y'); r.b2('oak', (W+.03, 0, zf+.36), (W+3, D, zf+.375), bevel=0, grain='y')
    for i in range(10): gp2 = Prop.all.get('balustrade') or Prop('balustrade', 'none'); gp2.b2('glass', (W-.008, i*1.6+.012, zf+.38), (W+.008, (i+1)*1.6-.012, zf+1.42), bevel=0); gp2.b2('glassedge', (W-.008, i*1.6+.012, zf+1.42), (W+.008, (i+1)*1.6-.012, zf+1.424), bevel=0); [gp2.b2('glassedge', (W-.008, i*1.6+q, zf+.38), (W+.008, i*1.6+q+.003, zf+1.42), bevel=0) for q in (.010, 1.586)]
    gp2.put(); r.tube('bronze', [(W, .01, zf+1.45), (W, D-.01, zf+1.45)], .024, 12)
    r.b2('oak', (W+3, 0, zf+.37), (W+3.1, D, 8.0), bevel=0, grain='z'); [r.b2('felt', (W+2.992, i*1.0-.004, zf+.37), (W+3.001, i*1.0+.004, 8.0), bevel=0) for i in range(1, 16)]
    for i in range(3): y = 2.6+i*4.6; r.b2('blacksteel', (W+2.95, y-.55, zf+.37), (W+3.0, y+.55, zf+2.75), bevel=.005); r.b2('darkglass', (W+2.94, y-.48, zf+.40), (W+2.955, y+.48, zf+2.68), bevel=0); r.cyl('brass', .012, .5, (W+2.90, y+.38, zf+1.2), n=10)
    r.b2('white', (W, -.1, 8.0), (W+3.2, D+.1, H+.1), bevel=.004)
    for i in range(6): y = 1.4+i*2.64; r.lathe('blackmatte', [(.055, .0), (.045, .03)], (W+1.4, y, 7.985), n=18, cap=False); r.cyl('ledcool', .042, .003, (W+1.4, y, 7.992), n=16, bevel=0); light('main', 'SPOT', (W+1.4, y, 7.97), 75, 3100, aim=(W+1.4, y, 0), size=.05, angle=95, blend=.8)
    for a in (-.1, D): r.b2('white', (W+.03, a, zf), (W+3.1, a+.1, H), bevel=0)
    # ---- rear wall: bronze grid over lit oak, stone to the left, passage to the right ----
    sx0, sx1, sz = 2.3, 9.1, 7.1
    for j in range(5): r.b2('limestone', (0, D, j*1.8+.003), (sx0-.15, D+.12, (j+1)*1.8-.003), bevel=.002, grain='x')
    r.b2('white', (sx0-.15, D, sz+.1), (sx1+.15, D+.12, H), bevel=.003); r.b2('white', (sx1+.15, D, 3.29), (W+.1, D+.12, H), bevel=.003)
    for x in (sx1+.15, W-.35): r.b2('limestone', (x, D, 0), (x+.45 if x > 10 else x+.35, D+.3, 3.3), bevel=.003)
    r.b2('oak', (sx0, D+.34, 0), (sx1, D+.38, sz), bevel=0, grain='z'); [r.b2('felt', (sx0+i*.85-.003, D+.335, 0), (sx0+i*.85+.003, D+.345, sz), bevel=0) for i in range(1, 8)]
    for a, b in ((sx0-.15, sx0), (sx1, sx1+.15)): r.b2('bronze', (a, D-.06, 0), (b, D+.38, sz+.1), bevel=.004)
    r.b2('bronze', (sx0-.15, D-.06, sz), (sx1+.15, D+.38, sz+.1), bevel=.004, grain='x')
    xs = [sx0, 3.35, 5.05, 6.35, 8.05, sx1]; zs = [0, 1.25, 2.55, 3.4, 4.7, 5.9, sz]
    for x in xs[1:-1]: r.b2('darkbronze', (x-.035, D-.05, 0), (x+.035, D+.09, sz), bevel=.004); r.b2('bronze', (x-.012, D-.075, 0), (x+.012, D-.05, sz), bevel=.002)
    for i, z in enumerate(zs[1:-1]):
        r.b2('darkbronze', (sx0, D-.045, z-.03), (sx1, D+.085, z+.03), bevel=.004, grain='x'); r.b2('led', (sx0+.05, D+.10, z+.005), (sx1-.05, D+.115, z+.02), bevel=0); light('accent', 'AREA', ((sx0+sx1)/2, D+.12, z+.03), 30, 2700, size=sx1-sx0-.1, size2=.02, rot=(math.radians(150), 0, 0))
    light('accent', 'AREA', ((sx0+sx1)/2, D+.10, sz-.03), 46, 2700, size=sx1-sx0-.1, size2=.02, rot=(math.radians(28), 0, 0)); r.b2('led', (sx0+.05, D+.08, sz-.02), (sx1-.05, D+.10, sz-.006), bevel=0)
    ms = Prop('mesh_panels', 'none')
    for c, q in ((0, 1), (0, 4), (1, 3), (2, 1), (2, 4), (3, 2), (3, 5), (4, 0), (4, 3), (1, 5)): ms.b2('meshpanel', (xs[c]+.04, D+.02, zs[q]+.035), (xs[c+1]-.04, D+.024, zs[q+1]-.035), bevel=0); [r.b2('bronze', (xs[c]+.04+k*(xs[c+1]-xs[c]-.08)/8-.003, D+.012, zs[q]+.03), (xs[c]+.04+k*(xs[c+1]-xs[c]-.08)/8+.003, D+.018, zs[q+1]-.03), bevel=0) for k in range(1, 8)]
    ms.put()
    # passage to the office floor
    r.b2('plaster', (9.5, D+.3, 0), (9.6, D+5, 3.3), bevel=0); r.b2('oak', (11.65, D+.3, 0), (11.75, D+5, 3.3), bevel=0, grain='z'); r.b2('white', (9.4, D+.115, 3.295), (W+.1, D+5.1, 3.4), bevel=0); r.b2('plaster', (9.4, D+5, 0), (W, D+5.1, 3.3), bevel=0); r.b2('led', (9.61, D+.4, 3.27), (9.64, D+4.9, 3.295), bevel=0); light('accent', 'AREA', (9.70, D+2.6, 3.27), 40, 2900, size=.03, size2=4.5)
    r.b2('darkbronze', (9.9, D+4.9, 0), (11.4, D+4.99, 2.5), bevel=.006); r.b2('fabric', (9.98, D+4.88, .08), (11.32, D+4.90, 2.42), bevel=0); text(r, 'brass', 'OFFICES', .17, (10.65, D+4.95, 2.78), (PI/2, 0, 0), .02, space=1.15); light('main', 'SPOT', (10.6, D+3.6, 3.28), 60, 3100, aim=(10.6, D+4.9, 1.2), size=.05, angle=70, blend=.9)
    # ---- ceiling: white border, oak slat tray ----
    tx0, tx1, ty0, ty1 = 2.0, 9.6, .9, 15.1; zt = H-.0
    for a, b, c, d in ((0, 0, tx0, D), (tx1, 0, W, D), (tx0, 0, tx1, ty0), (tx0, ty1, tx1, D)): r.b2('white', (a, b, zt), (c, d, zt+.12), bevel=0)
    for a, b, c, d in ((tx0-.03, ty0-.03, tx0+.02, ty1+.03), (tx1-.02, ty0-.03, tx1+.03, ty1+.03), (tx0, ty0-.03, tx1, ty0+.02), (tx0, ty1-.02, tx1, ty1+.03)): r.b2('cedar', (a, b, zt-.16), (c, d, zt+.55), bevel=.004, grain='x' if c-a > 1 else 'y')
    r.b2('felt', (tx0, ty0, zt+.5), (tx1, ty1, zt+.56), bevel=0); k = int((ty1-ty0-.1)/.165)
    for i in range(k): r.b2('cedar', (tx0+.02, ty0+.09+i*.165, zt-.13), (tx1-.02, ty0+.135+i*.165, zt+.03), bevel=.003, grain='x')
    for x in (tx0+1.2, (tx0+tx1)/2, tx1-1.2): r.b2('blacksteel', (x-.03, ty0, zt+.03), (x+.03, ty1, zt+.08), bevel=.003)
    for s in (0, 1): light('accent', 'AREA', (tx0+.15 if not s else tx1-.15, D/2, zt+.1), 60, 2800, size=.05, size2=13.5, rot=(0, math.radians(115 if not s else -115), 0))
    path = [(5.8+1.9*math.sin(t*2.35)+.5*math.sin(t*.9), 1.5+12.9*t/8.0, zt-.27) for t in [i*.08 for i in range(101)]]; bs, pts = bulb_string(path, top=zt-.1); bs.put()
    for i in range(0, len(pts), 2): light('main', 'POINT', pts[i], 26, 2900, size=.075)
    dl = [(1.0, 1.2+i*2.3) for i in range(7)]+[(10.8, 1.2+i*2.3) for i in range(7)]
    for x, y in dl: r.lathe('white', [(.095, 0), (.10, -.006), (.075, -.006), (.06, .03)], (x, y, zt), n=24, cap=False); r.cyl('ledcool', .058, .004, (x, y, zt+.02), n=18, bevel=0); light('main', 'SPOT', (x, y, zt-.02), 210, 3200, aim=(x+(.25 if x > 5 else 0), y, 0), size=.06, angle=52, blend=.8)
    for x, y in ((3.9, 13.2), (6.0, 13.2), (8.1, 13.2)): light('main', 'SPOT', (x, y-2.6, zt-.2), 300, 3100, aim=(x*.6+2.4, 12.75, .7), size=.06, angle=30, blend=.8)
    for x, y in ((6.3, 3.0), (5.2, 5.2), (8.6, 4.6)): light('main', 'SPOT', (x, y, zt-.2), 200, 3100, aim=(x, y, 0), size=.08, angle=36, blend=.9)
    for y in (2.2, 5.0, 7.9, 12.0): r.cyl('white', .028, .012, (10.2, y, zt-.012), n=14); r.cyl('brass', .012, .035, (10.2, y, zt-.045), n=10)
    for y in (3.5, 8.0, 12.5): r.b2('felt', (.45, y-1.0, zt-.002), (.52, y+1.0, zt+.01), bevel=0); r.b2('white', (.43, y-1.02, zt-.004), (.45, y+1.02, zt+.001), bevel=0)
    # wall washer along the stone
    r.b2('led', (W-.02, .1, zf-.045), (W-.004, 9.7, zf-.035), bevel=0); light('accent', 'AREA', (W-.06, 4.9, zf-.05), 75, 2900, size=.03, size2=9.6, rot=(0, math.radians(12), 0))
    # address on the stone
    text(r, 'bronze', 'BROAD STREET', .34, (W-.02, 4.75, 2.75), (PI/2, 0, -PI/2), .03, space=1.25)
    # rug
    r.box('rug', (6.6, 4.7, .014), (6.5, 4.35, .008), bevel=.005, sub=.5, grain='y'); r.box('fabricdark', (6.64, 4.74, .008), (6.5, 4.35, .004), bevel=.003)
    for i in range(9): r.b2('plasterdark', (3.24+i*.72+.03, 2.05, .0135), (3.24+i*.72+.045, 6.65, .0162), bevel=0)
    r.put()
    # ---- furniture ----
    reception_desk(w=4.4).put((5.9, 13.2, .001)); solid(3.6, 12.7, 8.2, 13.8); mo = monitor(); [mo.put((x, 13.42, .777), rz=PI) for x in (4.9, 6.9)]; flowers().put((7.6, 12.98, 1.0545)); small_things(); A = Prop.all; A['books'].put((4.1, 12.98, 1.0545), rz=.3)
    sofa('sofa', 2.9).put((9.35, 4.6, .016), rz=-PI/2); solid(8.0, 3.1, 9.9, 6.1); sofa('sofa2', 2.3, False).put((6.4, 6.35, .016), rz=0); solid(5.2, 5.85, 7.6, 6.9)
    c1 = swivel_chair(); c1.put((4.05, 3.55, .016), rz=PI/2+.25); c1.put((4.15, 5.05, .016), rz=PI/2-.3); solid(3.6, 3.1, 4.5, 5.5)
    coffee_table('table1', .62, .34, 'darkstone').put((6.2, 4.35, .016), rz=.2); coffee_table('table2', .44, .44, 'blackgloss').put((7.05, 3.85, .016), rz=.7); coffee_table('table3', .36, .27, 'bronze').put((5.55, 3.72, .016), rz=.1); solid(5.3, 3.4, 7.4, 4.8); A['books'].put((6.25, 4.45, .357), rz=.5); A['mug'].put((7.05, 3.85, .457))
    bl = Prop('bowl'); bl.lathe('brass', [(.04, 0), (.05, .004), (.13, .05), (.155, .075), (.150, .077), (.125, .052), (.04, .010), (0, .010)], n=32, cap=False); bl.put((6.0, 4.15, .357))
    t1 = planter_tree('tree1', 3.9, 5); t2 = planter_tree('tree2', 3.4, 8); [t.put((1.0, y, .001), rz=a) for t, y, a in ((t1, 1.3, 0), (t2, 4.6, 1), (t1, 7.6, 2.4), (t2, 14.6, 3))]; [solid(.6, y-.4, 1.4, y+.4) for y in (1.3, 4.6, 7.6, 14.6)]
    tt = planter_tree('tree3', 2.6, 11, 2, 40); tt.put((9.7, 1.1, .001)); solid(9.3, .7, 10.1, 1.5)
    # ---- Broad Street: pedestrian block, Stock Exchange opposite ----
    sx = -24.0; o = Prop('street', 'vertex'); o.b2('paving', (-7.0, -60, -.2), (-.1, 75, -.02), bevel=0, sub=1.7); o.b2('granite', (-7.3, -60, -.3), (-7.0, 75, -.02), bevel=.02, sub=3); o.b2('asphalt', (-17.5, -60, -.3), (-7.3, 75, -.14), bevel=0, sub=2.2); o.b2('granite', (-17.8, -60, -.3), (-17.5, 75, -.02), bevel=.02, sub=3); o.b2('paving', (sx-1, -60, -.2), (-17.8, 75, -.02), bevel=0, sub=1.7)
    for j in range(-10, 22): o.b2('felt', (-7.0, j*1.8, -.021), (-.12, j*1.8+.012, -.0185), bevel=0); o.b2('felt', (sx+.5, j*1.8, -.021), (-17.8, j*1.8+.012, -.0185), bevel=0)
    for i in range(1, 6): o.b2('felt', (-i*1.17, -18, -.021), (-i*1.17+.012, 38, -.0185), bevel=0)
    o.put(); exchange().put((sx, 7.0, -.02), rz=PI/2)
    sl, bo = street_lamp(), bollard(); [sl.put((-6.3, y, -.02), rz=PI) for y in (-8, 19.5)]; [sl.put((-18.6, y, -.02)) for y in (-2, 16)]; [bo.put((-7.7, y*2.2, -.14)) for y in range(-2, 10)]; [bo.put((-17.0, y*2.2, -.14)) for y in range(-4, 13)]
    st = planter_tree('street_planter', 3.0, 21, 3, 40); [st.put((-19.3, y, -.02), rz=y, scale=1.5) for y in (-6, 3.5, 10.5, 21)]
    # neighbours: painted masonry fronts, unlit on the web
    u = Prop('neighbours', 'none')
    def front(p0, p1, h, s=16.0):
        L = (V(p1)-V(p0)).length; u.quad('masonry', [(*p0, -.1), (*p1, -.1), (*p1, h), (*p0, h)], [(0, 0), (L/s*.62, 0), (L/s*.62, min(7.9, h/s*.6)), (0, min(7.9, h/s*.6))])
    front((sx, -14.5), (sx, -60), 105); front((sx, 28.5), (sx, 52), 92); front((sx, 28.5), (sx-20, 28.5), 92); front((sx+1, -14.5), (sx-20, -14.5), 105); front((0, -60), (-30, -60), 70); front((-34, 75), (6, 75), 60); front((-.3, -1), (-.3, -60), 60); front((-.3, 60), (-.3, 20), 42); u.put()
    light('day', 'AREA', (-.9, D/2, 5.2), 2600, 6300, size=8.5, size2=15.5, rot=(0, math.radians(-78), 0)).visible_glossy = False
    light('day', 'AREA', (-9, 7, 62), 60000, 6000, aim=(-20, 7, 10), size=16, size2=90)
    for i in range(7): y = 7-12.9+i*5.16-2.58+.0; light('accent', 'SPOT', (sx+1.9, y, 9.3), 1500, 2900, aim=(sx-.6, y, 24), size=.2, angle=70, blend=.9)
    for i in range(6): light('accent', 'SPOT', (sx+4.5, 7-14+i*5.6, .3), 900, 3000, aim=(sx, 7-14+i*5.6, 9), size=.2, angle=70, blend=.9)
    for s in (-1, 1): light('accent', 'SPOT', (sx+5, 7+s*10, 25), 2600, 2900, aim=(sx, 7+s*3, 32), size=.3, angle=75, blend=.9)
    for x, ys_ in ((-7.1, (-8, 19.5)), (-17.8, (-2, 16))): [light('accent', 'POINT', (x, y, 5.5), 350, 2800, size=.2) for y in ys_]
    solid(-2, -1, .12, D+1); solid(-1, -1, W+1, .1); solid(W-.05, -1, W+1, D+.3); solid(-1, D-.12, 9.55, D+6); solid(11.6, D, W+1, D+6); solid(9, D+4.8, W, D+6)
