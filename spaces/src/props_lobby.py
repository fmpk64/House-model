"""Detailed props for the office lobby. Origin: middle of the footprint at the bottom; front faces -Y."""
from props_shop import *
def sphere_prof(r, n=8, a0=0.0, a1=PI): return [(max(0, r*math.sin(a)) if 1e-4 < a < PI-1e-4 else 0, -r*math.cos(a)) for a in [a0+(a1-a0)*i/n for i in range(n+1)]]
def bulb_string(pts, drop=.0, r=.075, step=.34, top=None):
    """winding bronze rail with frosted globes; pts is the path"""
    p = Prop('bulb_string'); p.tube('darkbronze', pts, .016, 8); d = 0; last = V(pts[0]); out = []; i = 0
    for a, b in zip(pts, pts[1:]):
        a, b = V(a), V(b); L = (b-a).length
        while d < L:
            q = a.lerp(b, d/L); p.cyl('brass', .020, .055, q+V((0, 0, -.065)), n=12); p.lathe('brass', [(.020, 0), (.030, -.012), (.031, -.020)], q+V((0, 0, -.060)), n=14, cap=False); p.lathe('bulb', sphere_prof(r, 8), q+V((0, 0, -.075-r*.93)), n=14, cap=False); out.append(q+V((0, 0, -.075-r)))
            if i % 3 == 0 and top: p.tube('darkbronze', [q, (q.x, q.y, top)], .004, 5)
            i += 1; d += step
        d -= L
    return p, out
def reception_desk(name='desk', w=4.2):
    p = Prop(name, 'atlas'); d = .85; p.box('felt', (w-.10, d-.12, .10), (0, .02, .05), bevel=0); n = int(w/.045)
    p.box('darkbronze', (w-.02, d-.06, .90), (0, .01, .56), bevel=.003)
    for i in range(n): p.cyl('bronze', .017, .885, (-w/2+.03+i*(w-.06)/(n-1), -d/2+.045, .115), n=8, bevel=0)
    for s in (-1, 1): [p.cyl('bronze', .017, .885, (s*(w/2-.012), -d/2+.07+i*.0455, .115), n=8, bevel=0) for i in range(17)]
    p.box('felt', (w-.05, d-.08, .012), (0, .01, 1.012), bevel=0); p.box('darkstone', (w+.06, .46, .035), (0, -d/2+.19, 1.036), bevel=.004, seg=2, grain='x'); p.box('darkstone', (w-.1, .50, .03), (0, .24, .76), bevel=.003, grain='x'); p.box('led', (w-.1, .008, .005), (0, -d/2+.035, .104), bevel=0); return p
def monitor(name='monitor'):
    p = Prop(name); p.box('alu', (.22, .17, .008), (0, 0, .004)); p.cyl('alu', .016, .24, (0, .03, .006), n=14); p.box('blackmatte', (.60, .018, .35), (0, 0, .33), bevel=.004); p.box('screen', (.585, .001, .33), (0, -.0095, .332), bevel=0); p.box('alu', (.43, .13, .012), (0, -.27, .007), bevel=.003); p.box('blackmatte', (.41, .11, .003), (0, -.27, .0145), bevel=.001); return p
def flowers(name='flowers', seed=2):
    R = random.Random(seed); p = Prop(name); p.lathe('ceramic', [(.05, 0), (.085, .02), (.10, .12), (.06, .24), (.05, .29), (.055, .30), (.045, .29)], n=28, cap=False)
    for i in range(16):
        a = i*2.4; s = R.uniform(.10, .30); h = R.uniform(.50, .82); tip = V((math.cos(a)*s, math.sin(a)*s, h)); p.tube('leaf', [(0, 0, .25), (tip.x*.35, tip.y*.35, .25+(h-.25)*.6), tip], .0025, 5)
        for k in range(5): q = tip+V((R.uniform(-.045, .045), R.uniform(-.045, .045), R.uniform(-.09, .03))); p.lathe('whitegloss', sphere_prof(.022, 4), q, n=8, cap=False)
    return p
def swivel_chair(name='swivel_chair', m='fabricdark'):
    p = Prop(name); bm = bmesh.new(); n, k = 22, 9; G = []
    for side in (0, 1):
        g = []
        for i in range(n+1):
            a = PI*(-.12+1.24*i/n); back = math.sin(max(0, min(PI, a)))**1.5; top = .58+.26*back; row = []
            for j in range(k+1):
                t = j/k; z = .27+(top-.27)*t; fl = .30+.085*t**.8; rx = fl*1.12-(.05 if side else 0); ry = fl*(1.0+.12*back)-(.05 if side else 0); row.append(bm.verts.new((rx*math.cos(a), ry*math.sin(a)*1.02-.0, z-(.012 if side and j == k else 0))))
            g.append(row)
        G.append(g)
    for s, g in enumerate(G):
        for i in range(n):
            for j in range(k): f = [g[i][j], g[i+1][j], g[i+1][j+1], g[i][j+1]]; bm.faces.new(f if not s else f[::-1])
    for i in range(n): bm.faces.new([G[0][i][k], G[0][i+1][k], G[1][i+1][k], G[1][i][k]])
    for i in (0, n):
        for j in range(k): bm.faces.new([G[0][i][j], G[0][i][j+1], G[1][i][j+1], G[1][i][j]])
    p.add(bm, m); p.tube(m, [v.co.copy() if v.is_valid else v for v in []] or [((.385*1.12-.025)*math.cos(a), (.385*(1+.12*math.sin(max(0, min(PI, a)))**1.5)-.025)*math.sin(a)*1.02, .58+.26*math.sin(max(0, min(PI, a)))**1.5) for a in [PI*(-.12+1.24*i/22) for i in range(23)]], .027, 10)
    p.cushion(m, (.60, .62, .15), (0, -.03, .365), puff=.03, edge=.055, piping=m); p.lathe(m, [(.05, .225), (.27, .235), (.34, .275), (.33, .30)], n=32, cap=False); p.cushion('fabric', (.42, .13, .26), (0, .20, .56), rot=(-.28, 0, 0), puff=.045, edge=.055)
    p.cyl('chrome', .022, .17, (0, 0, .06), n=18)
    for i in range(4): a = PI/4+i*PI/2; p.tube('chrome', [(0, 0, .065), (.16*math.cos(a), .16*math.sin(a), .045), (.33*math.cos(a), .33*math.sin(a), .012)], [.016, .013, .010], 10); p.cyl('blackmatte', .016, .006, (.33*math.cos(a), .33*math.sin(a), 0), n=12)
    return p
def sofa(name='sofa', L=2.9, chaise=True, m='fabric'):
    """sectional facing -Y; chaise on the -X end"""
    p = Prop(name); n = 3; D = .95; w = (L-.36)/n; p.box(m, (L, D, .17), (0, 0, .235), bevel=.02, seg=2, sub=.35); p.cushion(m, (L, .20, .46), (0, D/2-.10, .53), puff=.012, edge=.05, n=12)
    for s in (-1, 1): p.cushion(m, (.18, D-.02, .34), (s*(L/2-.09), 0, .45), puff=.012, edge=.05)
    for i in range(n): x = -L/2+.18+w*(i+.5); p.cushion(m, (w-.006, D-.24, .17), (x, -.10, .405), puff=.022, edge=.045, piping=m); p.cushion(m, (w-.03, .20, .40), (x, D/2-.27, .68), rot=(-.20, 0, 0), puff=.05, edge=.07)
    if chaise: x = -L/2+.18+w/2; p.box(m, (w+.15, .85, .17), (x-.08, -D/2-.42, .235), bevel=.02, seg=2, sub=.35); p.cushion(m, (w-.006, .88, .17), (x, -D/2-.42, .405), puff=.02, edge=.045, piping=m)
    p.cushion('fabricdark', (.44, .15, .42), (L/2-.48, .06, .68), rot=(-.32, .05, .35), puff=.05, edge=.06); p.cushion('leather', (.50, .13, .30), (-L/2+.55, .08, .64), rot=(-.30, 0, -.15), puff=.045, edge=.055)
    for x in (-L/2+.12, 0, L/2-.12):
        for y in (-D/2+.10, D/2-.10): p.cyl('chrome', .012, .15, (x, y, 0), n=12)
    if chaise: [p.cyl('chrome', .012, .15, (x, -D/2-.75, 0), n=12) for x in (-L/2+.15, -L/2+.15+w*.8)]
    return p
def coffee_table(name='coffee_table', R=.52, h=.34, m='blackgloss', n=6):
    """faceted dark drum: wide top tapering to a narrow waist"""
    p = Prop(name); bm = bmesh.new(); rs = [(.72, 0), (.78, .012), (.52, .5*h), (.97, h-.035), (1, h-.03), (1, h-.006), (.985, h)]; V_ = [[bm.verts.new((R*r*math.cos(2*PI*(i+.5*(j < 2))/n), R*r*math.sin(2*PI*(i+.5*(j < 2))/n)*.86, z)) for i in range(n)] for j, (r, z) in enumerate(rs)]
    for a, b in zip(V_, V_[1:]):
        for i in range(n): bm.faces.new([a[i], a[(i+1) % n], b[(i+1) % n], b[i]])
    bm.faces.new(V_[-1]); bm.faces.new(V_[0][::-1]); p.add(bm, m, smooth=False); return p
def revolving_door(name='revolving', R=1.3, h=2.5):
    p = Prop(name); F = 'darkbronze'; q = Prop(name+'_glass', 'none')
    def arc(a0, a1, n=14): return [(R*math.cos(a0+(a1-a0)*i/n), R*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
    for s in (0, PI):       # curved side walls, openings face +-X
        A = arc(PI/2-.80+s, PI/2+.80+s)
        for z, hh in ((.04, .08), (h-.03, .06)): p.tube(F, [(x, y, z) for x, y in A], hh/2, 8)
        for i in (0, 7, 14): p.box(F, (.05, .05, h), (A[i][0], A[i][1], h/2), rot=(0, 0, math.atan2(A[i][1], A[i][0])), bevel=.004)
        bm = bmesh.new(); r = [[bm.verts.new((x, y, z)) for z in (.07, h-.05)] for x, y in A]; [bm.faces.new([a[0], b[0], b[1], a[1]]) for a, b in zip(r, r[1:])]; q.add(bm, 'glass')
    p.lathe(F, [(0, h), (R+.05, h), (R+.06, h+.01), (R+.06, h+.36), (R+.05, h+.37), (0, h+.37)], n=48, cap=False); p.torus('ledcool', R-.18, .012, (0, 0, h-.004), n=40, k=6); p.cyl('alu', R, .006, (0, 0, 0), n=48, bevel=.002); p.cyl(F, .035, h, (0, 0, 0), n=18)
    for i in range(4):
        a = PI/4+i*PI/2-.2; c, s = math.cos(a), math.sin(a); rot = (0, 0, a); m = (R+.0)/2
        for z, hh in ((.10, .14), (h-.05, .08)): p.box(F, (R-.07, .04, hh), (c*m, s*m, z), rot=rot, bevel=.004)
        p.box(F, (.06, .04, h-.03), (c*(R-.07), s*(R-.07), h/2), rot=rot, bevel=.004); p.box('rubber', (.03, .008, h-.06), (c*(R-.028), s*(R-.028), h/2), rot=rot, bevel=0); q.box('glass', (R-.13, .01, h-.2), (c*m, s*m, h/2+.03), rot=rot, bevel=0)
        t = V((-s, c, 0))*.055; p.tube('brass', [V((c*.25, s*.25, 1.05))+t, V((c*(R-.16), s*(R-.16), 1.05))+t], .014, 12); [p.cyl('brass', .009, .05, V((c*r_, s*r_, 1.05)), rot=(PI/2, 0, a+PI), n=10) for r_ in (.3, R-.2)]
    return p, q
def elevator(name='elevator', w=1.15, h=2.45):
    """set into a wall whose face is y=0, facing -Y"""
    p = Prop(name); F = 'bronze'
    for s in (-1, 1): p.box(F, (.14, .10, h+.14), (s*(w/2+.07), .0, (h+.14)/2), bevel=.006, seg=2); p.box('alu', (w/2-.003, .03, h-.012), (s*w/4, .045, h/2), bevel=.003, sub=.6)
    p.box(F, (w, .10, .14), (0, 0, h+.07), bevel=.006, seg=2, grain='x'); p.box('felt', (.006, .01, h-.01), (0, .035, h/2), bevel=0); p.box('alu', (w, .14, .01), (0, -.01, .005), bevel=.002, grain='x')
    p.box('alu', (.10, .012, .24), (w/2+.34, -.006, 1.10), bevel=.003); [p.cyl('halo' if i else 'chrome', .018, .008, (w/2+.34, -.012, 1.06+i*.085), (PI/2, 0, 0), 18, .001) for i in range(2)]; p.box('blackgloss', (.26, .012, .09), (0, -.052, h+.07), bevel=.002); text(p, 'halo', '12' if name.endswith('2') else 'L', .06, (0, -.0595, h+.07), (PI/2, 0, 0), .001); return p
def planter_tree(name='tree', h=3.6, seed=5, stems=3, n=46):
    R = random.Random(seed); p = Prop(name); p.lathe('darkbronze', [(.30, 0), (.36, .012), (.42, .70), (.42, .72), (.395, .72), (.385, .64)], n=40, cap=False); p.cyl('soil', .388, .01, (0, 0, .64), n=28, bevel=0)
    for i in range(70): a, r = R.random()*6.3, R.random()**.5*.36; p.lathe('ceramic', sphere_prof(R.uniform(.012, .026), 3), (r*math.cos(a), r*math.sin(a), .652), n=6, cap=False)
    def lf(at, d, L):
        bm = bmesh.new(); l = bm.loops.layers.uv.new('own'); d = V(d).normalized(); s = d.cross(V((0, 0, 1))).normalized(); u = s.cross(d).normalized(); G = []
        for i in range(4): t = i/3; w = L*.24*(.25, 1, .85, .05)[i]; c = V(at)+d*L*t+u*(-.5*L*t*t); G.append([(bm.verts.new(c+s*w*q+u*abs(q)*w*.3), (q*.5+.5, t)) for q in (-1, 0, 1)])
        for a, b in zip(G, G[1:]):
            for j in (0, 1):
                f = bm.faces.new([a[j][0], a[j+1][0], b[j+1][0], b[j][0]])
                for lp, uv in zip(f.loops, (a[j][1], a[j+1][1], b[j+1][1], b[j][1])): lp[l].uv = uv
        p.add(bm, 'leaf', fix=False)
    for k in range(stems):
        a = k*2.1; q = V((.10*math.cos(a), .10*math.sin(a), .64)); pts = [q.copy()]; dr = V((math.cos(a)*.10, math.sin(a)*.10, 1))
        for i in range(10): dr += V((R.uniform(-.1, .1), R.uniform(-.1, .1), 0)); q = q+dr.normalized()*(h-1.1)/10*(1-.1*k); pts.append(q.copy())
        p.tube('bark', pts, [.026*(1-i*.07) for i in range(11)], 8)
        for b in range(8):
            t = 3.6+6.2*b/8; j = int(t); o = pts[j].lerp(pts[j+1], t-j); an = b*2.4+k; e = o+V((math.cos(an), math.sin(an), .55))*R.uniform(.32, .6)*(1.15-b*.06); p.tube('bark', [o, o.lerp(e, .5)+V((0, 0, .04)), e], [.009, .007, .004], 5)
            for i in range(n//4): u_ = .25+.8*i/(n//4); c = o.lerp(e, min(1, u_)); aa = i*2.4+b; lf(c, (math.cos(aa)+.5*math.cos(an), math.sin(aa)+.5*math.sin(an), R.uniform(-.1, .6)), R.uniform(.16, .25))
    return p
def street_lamp(name='street_lamp'):
    p = Prop(name); m = 'greenpaint'; p.lathe(m, [(.26, 0), (.26, .10), (.20, .16), (.19, .55), (.14, .66), (.10, .80), (.085, 1.0), (.07, 1.1), (.055, 5.2)], n=16, cap=False); c = [(.0, 0, 5.2), (0, 0, 5.9), (.08, 0, 6.3), (.32, 0, 6.58), (.62, 0, 6.5), (.78, 0, 6.2), (.78, 0, 6.02)]; p.tube(m, c, [.05, .045, .04, .036, .034, .034, .034], 10)
    p.lathe(m, [(.05, .28), (.12, .24), (.24, .10), (.25, .06)], (.78, 0, 5.78), n=18, cap=False); p.lathe('lampglow', [(.22, .06), (.20, -.10), (.10, -.22), (0, -.25)], (.78, 0, 5.78), n=16, cap=False); return p
def bollard(name='bollard'):
    p = Prop(name); p.lathe('darkbronze', [(.16, 0), (.16, .05), (.125, .08), (.12, .78), (.135, .80), (.135, .84), (.11, .90), (.05, .94), (0, .95)], n=18, cap=False); return p
def exchange(name='exchange'):
    """New York Stock Exchange front, 18 Broad Street, from published dimensions: 42 m wide, 48 m high, two-storey podium,
    six 16 m fluted columns 1.7 m across between flat pilasters, 33.5 m pediment about 30 m up. Local: front faces -Y, x is along the street."""
    p = Prop(name); W = 42; hi = __import__('kit').HI or __import__('kit').GEO; m, g, mw, dg, db = ('marblec', 'granitew', 'marblew', 'winglass', 'castblack') if hi else ('marble', 'granite', 'marble', 'darkglass', 'darkbronze'); zp = 9.0; zc = zp+16; B = dict(bevel=.05)
    p.b2(g, (-W/2, .6, 0), (W/2, 2, zp), bevel=0, sub=1.6); p.b2(g, (-W/2-.15, -.35, 0), (W/2+.15, .8, 1.1), sub=2, **B); p.b2(g, (-W/2-.2, -.55, zp-.55), (W/2+.2, .9, zp), sub=2, **B); p.b2(g, (-W/2-.05, -.15, 4.15), (W/2+.05, .7, 4.55), sub=2, **B)
    n = 7; bw = 33.0/n
    for i in range(n+1): x = -16.5+i*bw; p.b2(g, (x-1.05, -.05, 1.1), (x+1.05, .7, zp-.55), bevel=.05, sub=1.3)
    for s in (-1, 1): p.b2(g, (min(s*17.5, s*21), -.05, 1.1), (max(s*17.5, s*21), .7, zp-.55), bevel=.05, sub=1.3)
    for i in range(n):
        x = -16.5+(i+.5)*bw; p.b2(dg, (x-1.3, .35, .1), (x+1.3, .5, 3.9), bevel=0); p.b2('nightwin', (x-1.15, .33, .3), (x+1.15, .345, 3.6), bevel=0) if i % 2 else 0; [p.b2(db, (x+o-.05, .22, .1), (x+o+.05, .4, 3.9), bevel=.01) for o in (-1.25, -.42, .42, 1.25)]; p.b2(db, (x-1.3, .22, 2.9), (x+1.3, .4, 3.05), bevel=.01)
        p.b2(dg, (x-1.25, .38, 4.9), (x+1.25, .5, 7.2), bevel=0); p.cyl(dg, 1.25, .12, (x, .5, 7.1), (PI/2, 0, 0), 28, 0); p.tube(g, [(x+1.38*math.cos(a), .12, 7.05+1.38*math.sin(a)) for a in [PI*q/16 for q in range(17)]], .17, 6); [p.b2(db, (x+o-.04, .25, 4.9), (x+o+.04, .4, 8.1), bevel=.01) for o in (-.45, .45)]; p.b2(g, (x-1.6, -.75, 4.55), (x+1.6, .4, 4.75), **B); [p.cyl(g, .07, .7, (x-1.45+q*.26, -.62, 4.75), n=8, bevel=0) for q in range(12)]; p.b2(g, (x-1.6, -.72, 5.42), (x+1.6, -.5, 5.55), bevel=.02)
    # colonnade: glass wall behind, six fluted columns, pilasters
    p.b2(dg, (-15.6, 2.6, zp), (15.6, 2.8, zc), bevel=0, sub=2.5)
    for i in range(25): x = -15.6+i*1.3; p.b2(db, (x-.06, 2.35, zp), (x+.06, 2.6, zc), bevel=.01)
    for z in (11.2, 13.6, 16, 18.4, 20.8, 23.2): p.b2(db, (-15.6, 2.38, z-.08), (15.6, 2.6, z+.08), bevel=.01)
    p.b2(g, (-W/2, .6, zp-.02), (W/2, 2.7, zp+.02), bevel=0, sub=2); R = random.Random(3); [p.b2('nightwin', (-15.5+1.3*i, 2.57, z+.1), (-14.4+1.3*i, 2.59, z+2.2), bevel=0) for i in range(24) for z in (9.1, 11.2, 13.6, 16, 18.4, 20.8) if R.random() < .4]
    for i in range(6):
        x = -12.9+i*5.16; bm = bmesh.new(); k = 60; rings = []; prof = [(1.0, 0), (1.0, .2), (.99, 3), (.975, 6), (.94, 9.5), (.89, 12.5), (.86, 13.6)]
        for r, z in prof: rings.append([bm.verts.new((.85*r*(1-.055*(j % 3 == 1))*math.cos(2*PI*j/k), .85*r*(1-.055*(j % 3 == 1))*math.sin(2*PI*j/k), z+.9)) for j in range(k)])
        for a, b in zip(rings, rings[1:]): [bm.faces.new([a[j], a[(j+1) % k], b[(j+1) % k], b[j]]) for j in range(k)]
        p.add(bm, m, (x, .85, zp)); p.b2(m, (x-1.15, -.30, zp), (x+1.15, 2.0, zp+.35), **B); p.lathe(m, [(1.12, .35), (1.14, .48), (1.08, .60), (.95, .66), (1.0, .74), (.95, .86), (.86, .92)], (x, .85, zp), n=28, cap=False)
        p.lathe(m, [(.74, 14.5), (.78, 14.6), (.76, 14.7), (.86, 15.0), (.80, 15.1), (1.0, 15.5), (1.16, 15.72)], (x, .85, zp), n=20, cap=False); p.b2(m, (x-1.15, -.30, zc-.28), (x+1.15, 2.0, zc), **B)
        if hi: import props_hi; props_hi.capital(p, m, x, .85, zp); continue
        for a in range(8): an = a*PI/4+PI/8; p.box(m, (.34, .16, .62), (x+.98*math.cos(an), .85+.98*math.sin(an), zp+15.2), rot=(0, .25, an), bevel=.05); [p.torus(m, .17, .06, (x+sx*.98, .85+sy*.98, zp+15.5), (PI/2, 0, sx*sy*PI/4), 12, 6) for sx in (-1, 1) for sy in (-1, 1)] if a == 0 else 0
    for s in (-1, 1): p.b2(mw, (min(s*15.7, s*21), .0, zp), (max(s*15.7, s*21), 3, zc), bevel=.06, sub=.75); p.b2(m, (min(s*16.3, s*18.2), -.3, zp), (max(s*16.3, s*18.2), .1, zc), bevel=.05, sub=.8); p.b2(dg, (min(s*19, s*20.2), -.03, zp+2), (max(s*19, s*20.2), .02, zp+5), bevel=0); p.b2(dg, (min(s*19, s*20.2), -.03, zp+8), (max(s*19, s*20.2), .02, zp+11), bevel=0)
    # entablature, dentils, pediment
    p.b2(m, (-W/2, -.35, zc), (W/2, 3, zc+1.1), sub=2, **B); p.b2(mw if 0 else m, (-W/2, -.25, zc+1.1), (W/2, 3, zc+2.9), sub=2, **B); text(p, 'darkbronze', 'NEW YORK STOCK EXCHANGE', 1.15, (0, -.30, zc+2.0), (PI/2, 0, 0), .1, space=1.15)
    for i in range(100): x = -20.8+i*.42; p.b2(m, (x-.12, -.75, zc+2.95), (x+.12, -.2, zc+3.3), bevel=0)
    p.b2(m, (-W/2-.3, -1.2, zc+3.3), (W/2+.3, 3, zc+3.95), sub=2, **B); z0 = zc+3.95; hw = 16.75; ph = 6.0; an = math.atan2(ph, hw); Ls = math.hypot(ph, hw)
    bm = bmesh.new(); v = [bm.verts.new(q) for q in ((-hw+1, .7, z0), (hw-1, .7, z0), (0, .7, z0+ph-.3))]; bm.faces.new(v); hi and bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=9, use_grid_fill=True); p.add(bm, m)
    for s in (-1, 1): p.box(m, (Ls+.3, 2.6, .55), (s*hw/2, .1+.006*s, z0+ph/2+.1), rot=(0, s*an, 0), bevel=.05, sub=1.4); p.box(m, (Ls, 1.6, .25), (s*hw/2, .006*s, z0+ph/2-.26), rot=(0, s*an, 0), bevel=.03, sub=1.4)
    if hi: import props_hi; props_hi.pediment(p, m, z0, hw, ph)
    else:
        for i in range(11):      # pediment figures, simplified
            x = -12.5+i*2.5; H_ = max(.9, (1-abs(x)/hw)*ph*.80-.15); y = -.05; w_ = .26+.10*H_/3; lean = (R.uniform(-.1, .1))
            p.lathe(m, [(w_*1.5, 0), (w_*1.3, H_*.15), (w_*.95, H_*.42), (w_*1.15, H_*.66), (w_*1.05, H_*.78), (w_*.35, H_*.84)], (x, y, z0), (0, lean, 0), 12, cap=False); p.lathe(m, sphere_prof(H_*.085+.03, 6), (x+lean*H_*.9, y, z0+H_*.92), n=10, cap=False); p.tube(m, [(x-w_, y, z0+H_*.74), (x-w_*2.2, y-.1, z0+H_*.5), (x-w_*1.8, y-.3, z0+H_*.34)], w_*.33, 7); p.tube(m, [(x+w_, y, z0+H_*.74), (x+w_*2.3, y-.05, z0+H_*.62), (x+w_*2.7, y-.2, z0+H_*.86)], w_*.33, 7)
    p.b2(mw, (-W/2, 1.2, zc+3.9), (W/2, 4, 46.5), bevel=0, sub=2.5); p.b2(m, (-W/2-.3, .6, 46.5), (W/2+.3, 4, 47.2), sub=3, **B); p.b2(m, (-W/2, 1.0, 47.2), (W/2, 1.5, 48.2), sub=3, **B) if not hi else [p.b2(m, (-W/2, .95, a), (W/2, 1.5, b), sub=3, **B) for a, b in ((47.2, 47.35), (47.97, 48.2))]
    for i in range(13): x = -18+i*3; p.b2(dg, (x-.8, 1.12, 38.5), (x+.8, 1.22, 41.2), bevel=0); p.b2(dg, (x-.8, 1.12, 42.4), (x+.8, 1.22, 45), bevel=0)
    return p
