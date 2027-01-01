"""Full-detail props. Same names, sizes, origins and facing as props_shop / props_lobby, so either set can be placed.
Fine parts (screws, print, stitching, grooves) are only built when kit.HI is True."""
import kit as K
from kit import *
import random
import props_shop as S0, props_lobby as L0
R90 = (PI/2, 0, 0)      # lathe axis pointing to -Y
def H(): return K.HI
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
def puffbox(p, m, size, at, rot=(0, 0, 0), puff=.03, edge=.045, wr=.0035, seed=1, tuft=(), piping=None, st=True, n=11, crease=()):
    """upholstered cushion: crowned faces, wandering edges, pulled wrinkles toward corners and tufts, piping and stitching"""
    if not H(): p.cushion(m, size, at, rot, puff, edge, n if n < 11 else 10, piping); return
    from mathutils import noise as nz
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=46, use_grid_fill=True); h = V(size)/2; e = min(edge, min(h)*.98); o = V((seed*3.1, seed*1.7, seed*.9)); mn = min(range(3), key=lambda q: size[q])
    for v in bm.verts:
        u = v.co*2; w = V([math.copysign(abs(q)**.85, q) for q in u]); P = V((w.x*h.x, w.y*h.y, w.z*h.z)); c = V([max(-(h[i]-e), min(h[i]-e, P[i])) for i in range(3)]); d = P-c
        if d.length > 1e-9: P = c+d.normalized()*min(e, max(abs(d.x), abs(d.y), abs(d.z)))
        a = max(range(3), key=lambda q: abs(u[q])); b = [q for q in range(3) if q != a]; s = math.copysign(1, u[a]); cr = (1-u[b[0]]**2)*(1-u[b[1]]**2); P[a] += s*puff*cr*(1+.18*nz.noise(P*6+o))
        rim = max(abs(u[b[0]]), abs(u[b[1]])); corner = abs(u[b[0]]*u[b[1]]); L_ = nz.noise(V((P.x*9, P.y*9, P.z*9))+o)
        ang = math.atan2(u[b[1]]*size[b[1]], u[b[0]]*size[b[0]]); rad = nz.noise(V((ang*5.5, rim*1.3, seed*2.3)))+.5*nz.noise(V((ang*13, rim*2, seed*4.1)))      # folds running in from the edge
        if a == mn or size[a] > size[mn]*1.2: P[a] += s*wr*(rad*sm01(rim, .35, .95)*1.3+L_*.7+.35*nz.noise(P*34+o)*(.3+corner))
        for tx, ty in tuft:
            if a == mn and s > 0: dd = math.hypot((u[b[0]]-tx)*h[b[0]], (u[b[1]]-ty)*h[b[1]]); P[a] -= .030*math.exp(-(dd/.038)**2)+.008*math.exp(-(dd/.10)**2)
        v.co = P
    p.add(bm, m, at, rot)
    if piping or st:
        T = Euler(rot).to_matrix(); r_ = .0042; o3 = [q for q in range(3) if q != mn]; z = h[mn]-e*.30; ring = []
        for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for j in range(9): an = math.radians(a0+j*11.25); q = V((0, 0, 0)); q[o3[0]] = cx*(h[o3[0]]-e)+math.cos(an)*e*.985; q[o3[1]] = cy*(h[o3[1]]-e)+math.sin(an)*e*.985; q[mn] = z; ring.append(q)
        fine = [];
        for a, b in zip(ring, ring[1:]+ring[:1]): k = max(1, int((b-a).length/.02)); fine += [a.lerp(b, i/k) for i in range(k)]
        fine = [q+V((0, 0, 0)) for q in fine]
        if piping: p.tube(piping, fine, r_, 9, at, rot, closed=True)
        if st: sc = []; [sc.append(V(at)+T @ (q*1.0-V([(0 if i == mn else q[i]*.055) for i in range(3)])+V([(e*.20 if i == mn else 0) for i in range(3)]))) for q in fine]; stitches(p, sc+sc[:1], 'seam' if m.startswith('fabric') else 'stitch', up=T @ V([1 if i == mn else 0 for i in range(3)]), lift=.0006)
    for tx, ty in tuft: q = V((0, 0, 0)); q[o3[0]] = tx*h[o3[0]]; q[o3[1]] = ty*h[o3[1]]; q[mn] = h[mn]+puff*(1-tx*tx)*(1-ty*ty)-.031; p.lathe(m, [(.0105, -.002), (.0115, .001), (.008, .0045), (0, .0055)], V(at)+T @ q, rot, 20, cap=False)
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
def turntable(name='turntable', wood='walnut'):
    p = Prop(name); [foot(p, x*.178, y*.135, .026, .024) for x in (-1, 1) for y in (-1, 1)]; zt = .0755
    slab(p, wood, .450, .360, .012, .050, (0, 0, .024), ch=.0018); p.box('seam', (.436, .346, .0016), (0, 0, .0745), bevel=0); top = 'alu' if wood == 'walnut' else 'blackmatte'; slab(p, top, .446, .356, .011, .0052, (0, 0, .0752), ch=.0007); z = .0804; ink = 'blackprint' if top == 'alu' else 'whiteprint'
    c = (-.055, .0, z); p.lathe('seam', [(.1565, .00005), (.150, .0001)], c, n=64, cap=False); p.lathe('blackmatte', [(.1555, 0), (.1555, .0012), (.1535, .0015)], c, n=64, cap=False)
    p.lathe('silver', [(.136, .004), (.147, .0042), (.1512, .0060), (.1512, .0078), (.1500, .0082), (.1500, .0160), (.1512, .0164), (.1512, .0200), (.1495, .0215), (.1478, .0215)], c, n=80, cap=False)
    if H():
        for row, n in ((0, 180), (1, 163)): bm = bmesh.new(); [bm.faces.new([bm.verts.new(((.1503)*math.cos(a+da), (.1503)*math.sin(a+da), .0093+row*.0036+dz)) for da, dz in ((-.006, 0), (.006, 0), (.006, .0022), (-.006, .0022))]) for a in [2*PI*i/n for i in range(n)]]; p.add(bm, 'blackprint', c, smooth=False)
    mat_ = [(.1470, .0215), (.1470, .0236)]; r = .1450
    while H() and r > .058: mat_ += [(r, .0236), (r-.0006, .0231), (r-.0022, .0231), (r-.0028, .0236)]; r -= .0062
    p.lathe('rubber', mat_+[(.05, .0236), (.004, .0236)], c, n=64, cap=False)
    if H():         # record: raised bead, lead-in, 5 tracks of real grooves with gaps, run-out
        g = [(.1496, .0240), (.1508, .0246), (.1508, .0254), (.1500, .0258), (.1480, .0256)]; r = .1462; gaps = (.1290, .1120, .0960, .0800)
        while r > .0640:
            if any(abs(r-q) < .0009 for q in gaps): g += [(r, .02552), (r-.0016, .02552)]; r -= .0018
            else: g += [(r, .02556), (r-.00022, .02536)]; r -= .00044
        bm = bmesh.new(); k = 160; prev = None
        for rr, zz in g+[(.0620, .0255), (.0560, .0255), (.0510, .0253)]:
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
    hs = tip+d*.020; q = [hs.lerp(s-d*.010, t)+sd*(.0135*math.sin(t*2*PI)*(1-.2*t)) for t in [i/30 for i in range(31)]]; p.tube('chrome', q, .0043, 12); p.cyl('silver', .0056, .010, q[1]+d*.0-d*.004, rot=(0, PI/2, ry), n=24, bevel=.0006); [p.torus('seam', .0056, .00018, q[1]-d*.004+d*k, rot=(0, PI/2, ry), n=20, k=5) for k in (.003, .006)] if H() else 0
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
    k = (-.190, -.148); p.lathe('seam', [(.0178, .0001), (.0165, .0001)], (*k, z), n=40, cap=False); p.lathe('silver', [(.0166, 0), (.0166, .0042), (.0156, .0050), (.0120, .0046), (0, .0043)], (*k, z), n=48, cap=False); label(p, 'START / STOP', (k[0]+.000, k[1]-.0225 if 0 else k[1]+.0245, z+.0001), .0046, (0, 0, 0), ink)
    for i, t in enumerate(('33', '45')): x = -.155+i*.022; slab(p, 'silver', .0170, .0100, .0018, .0032, (x, -.154, z), ch=.0006); label(p, t, (x, -.1445, z+.0001), .0050, (0, 0, 0), ink); p.cyl('indicator', .0010, .0005, (x+.0056, -.154, z+.0032), n=10, bevel=0) if not i else 0
    label(p, 'SIDE B', (.135, -.158, z+.0001), .0088, (0, 0, 0), ink); label(p, 'MODEL 2   DIRECT DRIVE', (.135, -.1665, z+.0001), .0038, (0, 0, 0), ink)
    for x in (-.15, .15): p.box('blackmatte', (.042, .012, .030), (x, .1745, z+.006), bevel=.002); p.cyl('silver', .0045, .044, (x-.022, .1700, z+.0215), rot=(0, PI/2, 0), n=20, bevel=.0006); p.box('blackmatte', (.042, .009, .007), (x, .1700, z+.0215), bevel=.002)
    return p
def tube(p, x, y, z0, s):
    """power valve: ceramic socket, collared base, clear envelope with getter flash, anode plates with fins, mica, grids, heater"""
    p.lathe('whitegloss', [(.0215*s, 0), (.0225*s, .001), (.0225*s, .0050), (.0210*s, .0060), (.0175*s, .0060)], (x, y, z0), n=32, cap=False); p.lathe('blackgloss', [(.0170*s, .0040), (.0175*s, .0060), (.0175*s, .0240*s+.004), (.0168*s, .0255*s+.004)], (x, y, z0), n=32, cap=False); p.lathe('silver', [(.0178*s, .0225*s+.004), (.0180*s, .0235*s+.004), (.0178*s, .0250*s+.004)], (x, y, z0), n=32, cap=False)
    g = [(.0160*s, .028*s), (.0178*s, .034*s), (.0208*s, .046*s), (.0220*s, .058*s), (.0220*s, .082*s), (.0200*s, .094*s), (.0150*s, .104*s), (.0080*s, .110*s), (.0030*s, .1125*s), (0, .1130*s)]; p.lathe('tube', g, (x, y, z0), n=28, cap=False)
    if H(): p.lathe('silver', [(.0192*s, .0950*s), (.0147*s, .1030*s), (.0078*s, .1088*s), (0, .1112*s)], (x, y, z0), n=28, cap=False)
    else: p.cyl('chrome', .013*s, .012*s, (x, y, z0+.096*s), n=12)
    for z in (.040, .0885): p.lathe('mica', [(.0168*s, z*s), (.0168*s, z*s+.0006), (0, z*s+.0006)], (x, y, z0), n=20)
    p.box('blackmatte', (.0155*s, .0100*s, .046*s), (x, y, z0+.064*s), bevel=.0012*s)
    for q in (-1, 1): p.box('blackmatte', (.0075*s, .0009, .046*s), (x+q*.0112*s, y, z0+.064*s), bevel=0); p.tube('filament', [(x+q*.0052*s, y-.0062*s, z0+.0425*s), (x+q*.0052*s, y-.0066*s, z0+.064*s), (x+q*.0052*s, y-.0062*s, z0+.0865*s)], .0011*s, 7); p.tube('silver', [(x+q*.0135*s, y, z0+.030*s), (x+q*.0135*s, y, z0+.092*s)], .0005*s, 6)
    if H():
        for i in range(5): p.box('seam', (.0085*s, .0003, .0042*s), (x, y-.00515*s, z0+(.047+i*.0085)*s), bevel=0)
        p.cyl('filament', .0040*s, .0012, (x, y, z0+.0895*s), n=14, bevel=0); p.tube('silver', [(x+.0055*s*math.cos(a), y+.0055*s*math.sin(a), z0+.0985*s) for a in [i*2*PI/16 for i in range(17)]], .0005*s, 5); text(p, 'whiteprint', 'SB 34', .0050*s, (x, y-.0222*s, z0+.075*s), R90, .0001)
def tube_amp(name='tube_amp'):
    p = Prop(name); [foot(p, x*.172, y*.115, .022, .018) for x in (-1, 1) for y in (-1, 1)]; slab(p, 'blackgloss', .400, .290, .010, .064, (0, 0, .018), ch=.0016); slab(p, 'chrome', .386, .276, .008, .0022, (0, 0, .0818), ch=.0005); z = .084
    p.box('seam', (.392, .0016, .060), (0, -.1455, .050), bevel=0); slab(p, 'alu', .404, .068, .004, .0068, (0, -.1462, .050), R90, ch=.0010); y = -.1530
    for x, r, t, an in ((-.130, .0205, 'VOLUME', -.9), (.130, .0205, 'INPUT', .7), (.0, .0150, 'BIAS', 0)):
        knurl(p, 'silver', r, .019, (x, y, .051), ang=an); label(p, t, (x, y-.0001, .0225), .0056, m='blackprint')
        if H(): [p.tube('blackprint', [(x+(r+.0025)*math.sin(a), y-.0001, .051+(r+.0025)*math.cos(a)), (x+(r+.0050)*math.sin(a), y-.0001, .051+(r+.0050)*math.cos(a))], .00028, 4) for a in [math.radians(-135+i*27) for i in range(11)]]
    p.lathe('silver', [(.0058, 0), (.0062, .0012), (.0048, .0026), (.0036, .0020)], (.184, y, .051), R90, 24, cap=False); p.cyl('indicator', .0036, .0020, (.184, y, .051), R90, 16, .0006); p.cyl('silver', .0068, .0022, (-.184, y, .051), R90, 24, .0006); p.tube('chrome', [(-.184, y-.001, .051), (-.184, y-.014, .055)], [.0022, .0032], 12); label(p, 'POWER', (-.184, y-.0001, .0360), .0042, m='blackprint'); label(p, 'SIDE B', (.065, y-.0001, .0560), .0100, m='blackprint'); label(p, 'VALVE STEREO 34', (.065, y-.0001, .0460), .0044, m='blackprint'); [screw(p, (q*.194, y+.0002, .051+w*.026), R90, .0021) for q in (-1, 1) for w in (-1, 1)]
    for i, x in enumerate((-.125, 0, .125)):      # transformers: bell covers over laminated cores, through bolts, plate
        slab(p, 'blackmatte', .110, .104, .010, .0060, (x, .083, z), ch=.0012); slab(p, 'blackmatte', .098, .092, .012, .098, (x, .083, z+.006), ch=.0060)
        if H(): [p.box('seam', (.0995, .0936, .0005), (x, .083, z+.018+q*.0042), bevel=0) for q in range(5)]; [screw(p, (x+a*.0490, .083+b*.0460, z+.0060), r=.0026) for a in (-1, 1) for b in (-1, 1)]
        slab(p, 'alu', .052, .019, .0015, .0009, (x, .0371, z+.066), R90, ch=.0002); label(p, ('OUTPUT L', 'MAINS', 'OUTPUT R')[i], (x, .0361, z+.0665), .0062, m='blackprint')
    for x in (-.150, -.085, .085, .150): tube(p, x, -.045, z, 1.0)
    for x in (-.028, .028): tube(p, x, -.078, z, .62)
    if H(): [screw(p, (x, yy, z), r=.0022) for x in (-.184, .184) for yy in (-.130, .0, .130)]; [p.box('seam', (.0016, .020, .0003), (-.030+i*.0060, .005, z+.0001), bevel=0) for i in range(11)]
    for i in range(6): p.lathe('gold' if i % 2 else 'silver', [(.0065, 0), (.0065, .006), (.0050, .007), (.0050, .016), (.0062, .017), (.0062, .022), (.003, .023)], (-.10+i*.040, .146, .050), (-PI/2, 0, 0), 20, cap=False)
    return p
def vu(p, x, y, z, w=.072, h=.042, ang=.25):
    """meter: bezel, printed dial, needle, glass"""
    slab(p, 'blackgloss', w+.008, h+.008, .004, .0030, (x, y, z), R90, ch=.0008); p.box('seam', (w+.001, .0004, h+.001), (x, y-.0031, z), bevel=0); panel(p, 'meter' if H() else 'halo', w, h, (x, y-.0035, z)); b = V((x, y-.0044, z-h*.50)); p.tube('redprint' if H() else 'blackmatte', [b, b+V((math.sin(ang)*h*.80, 0, math.cos(ang)*h*.80))], [.0005, .0002], 6)
    p.box('blackgloss', (w, .0020, h*.16), (x, y-.0045, z-h*.43), bevel=.0006)
    if H(): p.box('lens', (w+.002, .0008, h+.002), (x, y-.0060, z), bevel=.0002); [screw(p, (x+a*(w/2+.0020), y-.0030, z+b*(h/2+.0020)), R90, .0011) for a in (-1, 1) for b in (-1, 1)]
def integrated_amp(name='amp', face='alu'):
    p = Prop(name); [foot(p, x*.175, y*.130+.005, .023, .016) for x in (-1, 1) for y in (-1, 1)]; ink = 'blackprint' if face == 'alu' else 'whiteprint'; kn = 'silver'
    p.box('blackmatte', (.416, .334, .022), (0, .005, .027), bevel=.0010); p.box('seam', (.413, .331, .002), (0, .005, .0387), bevel=0); p.box('blackmatte', (.420, .338, .0745), (0, .005, .0770), bevel=.0022)
    for i in range(34 if H() else 13): w = (.30); [p.box('seam', (.090, .0030, .0006), (q*.104, -.105+i*(.0066 if H() else .0172), .1143), bevel=0) for q in (-1, 0, 1)]
    if H(): [screw(p, (q*.2101, yy, .088), (0, q*PI/2, 0), .0030, 'blacksteel') for q in (-1, 1) for yy in (-.10, .11)]
    p.box('seam', (.418, .0016, .100), (0, -.1650, .0640), bevel=0); slab(p, face, .434, .110, .0035, .0092, (0, -.1658, .0640), R90, ch=.0013); y = -.1751
    knurl(p, kn, .0290, .0240, (.150, y, .070), n=110, ang=-.7); label(p, 'VOLUME', (.150, y-.0001, .0270), .0056, m=ink)
    if H(): [p.tube(ink, [(.150+.0325*math.sin(a), y-.0001, .070+.0325*math.cos(a)), (.150+.0355*math.sin(a), y-.0001, .070+.0355*math.cos(a))], .0003 if i % 5 else .0005, 4) for i, a in enumerate([math.radians(-140+i*14) for i in range(21)])]
    vu(p, -.060, y, .075, ang=-.35); vu(p, .030, y, .075, ang=.12)
    for i, t in enumerate(('BASS', 'TREBLE', 'BALANCE')): x = -.098+i*.046; knurl(p, kn, .0085, .0130, (x, y, .030), n=44, depth=.0003, ang=(.3, -.2, 0)[i]); label(p, t, (x, y-.0001, .0160), .0038, m=ink)
    for i, t in enumerate(('PHONO', 'LINE', 'TAPE')): x = .030+i*.021; slab(p, kn, .0120, .0062, .0012, .0042, (x, y, .030), R90, ch=.0006); label(p, t, (x, y-.0001, .0205), .0032, m=ink); p.cyl('indicator' if i == 0 else 'seam', .0009, .0004, (x, y, .0375), R90, 10, 0)
    p.lathe('silver', [(.0125, 0), (.0125, .0012), (.0115, .0018), (.0098, .0018)], (-.182, y, .080), R90, 32, cap=False); p.lathe('blackmatte', [(.0095, .0010), (.0095, .0036), (.0080, .0042), (0, .0036)], (-.182, y, .080), R90, 32, cap=False); p.cyl('indicator', .0011, .0006, (-.182, y-.0036, .0855), R90, 10, 0); label(p, 'POWER', (-.182, y-.0001, .0605), .0042, m=ink)
    p.lathe('gold', [(.0060, 0), (.0062, .0010), (.0040, .0016), (.0032, -.0010)], (-.182, y, .033), R90, 24, cap=False); p.cyl('seam', .0032, .0003, (-.182, y, .033), R90, 16, 0); label(p, 'PHONES', (-.182, y-.0001, .0180), .0038, m=ink); label(p, 'SIDE B', (-.140, y-.0001, .1060), .0085, m=ink); label(p, 'INTEGRATED AMPLIFIER  A-60', (-.015, y-.0001, .1060), .0042, m=ink)
    return p
def headphones(name='headphones', cup='blackmatte', pad='leatherblk', ring='silver', stand='walnut'):
    p = Prop(name); p.lathe(stand, [(.0560, .0020), (.0600, .0035), (.0600, .0150), (.0570, .0185), (0, .0185)], n=48, grain='x'); p.lathe('sole', [(.0550, 0), (.0550, .0022)], n=40); p.lathe('silver', [(.0110, .0185), (.0110, .0210), (.0075, .0235), (.0062, .0240)], n=28, cap=False); p.cyl('alu', .0060, .222, (0, 0, .020), n=22); q = [(x, 0, .2475-.0035*(x/.032)**2) for x in [-.034+.0068*i for i in range(11)]]; p.tube('silver', q, [.0060]+[.0095]*9+[.0060], 14)
    Rx, Rz, cz = .0800, .0900, .1700; A = [-1.50+3.0*i/56 for i in range(57)]; P = lambda a, o=0: V(((Rx+o)*math.sin(a), 0, cz+(Rz+o)*math.cos(a)))
    # spring-steel outer band, padded inner band with end caps and stitching
    def strap(m, o0, o1, w, a0, a1, n=44, crown=0):
        bm = bmesh.new(); rows = []
        for i in range(n+1):
            a = a0+(a1-a0)*i/n; ww = w*(1 if crown == 0 else (.62+.38*math.sin(PI*i/n)**.5)); th = 1 if crown == 0 else math.sin(PI*min(1, max(0, .04+.92*i/n)))**.35; prof = [(-1, .15), (-.94, .75), (-.7, 1), (0, 1.0), (.7, 1), (.94, .75), (1, .15), (.9, 0), (0, 0), (-.9, 0)]; rows.append([bm.verts.new(P(a, o0+(o1-o0)*t*th)+V((0, s*ww, 0))) for s, t in prof])
        for a, b in zip(rows, rows[1:]): [bm.faces.new([a[j], a[(j+1) % 10], b[(j+1) % 10], b[j]]) for j in range(10)]
        bm.faces.new(rows[0]); bm.faces.new(rows[-1]); p.add(bm, m)
    strap(ring, .0010, .0024, .0165, -1.32, 1.32); strap(pad, .0008, -.0110, .0190, -1.05, 1.05, crown=1)
    for s in (-1, 1): stitches(p, [P(a, -.0030)+V((0, s*.0186, 0)) for a in A if abs(a) < .98], up=(0, s, 0), lift=.0004); stitches(p, [P(a, .0009)+V((0, s*.0150, 0)) for a in A if abs(a) < .98], L=.003)
    if H(): text(p, 'blackprint', 'SIDE B', .0085, P(0, .0025), (0, 0, 0), .0002)
    for s in (-1, 1):
        x = s*.0865; z = .1480; r = (0, s*PI/2, 0); a0 = P(s*1.30, .0017)
        p.box(cup, (.0070, .0230, .0260), P(s*1.30, .0015), rot=(0, s*1.30, 0), bevel=.0022); [screw(p, P(s*1.30, .0052)+V((0, q*.0070, 0)), (0, s*1.30, 0), .0015) for q in (-1, 1)]; slide = [P(s*1.36, .0016), V((s*.0905, 0, .1700))]; p.box(ring, (.0016, .0120, .0300), V((s*.0845, 0, .1800)), rot=(0, s*.10, 0), bevel=.0004)
        if H(): [p.box('seam', (.0003, .0060, .0005), V((s*.0856, 0, .1720+i*.0032)), bevel=0) for i in range(6)]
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
        bm = bmesh.new(); n = seg(36); k = 16; rings = []; from_ = __import__('mathutils').noise        # ear cushion: soft, creased ring
        for i in range(n):
            t = 2*PI*i/n; w = from_.noise(V((math.cos(t)*3, math.sin(t)*3, s*2)))*.0009+from_.noise(V((math.cos(t)*16, math.sin(t)*16, s*5)))*.0005; rr = .0285; rings.append([bm.verts.new(((rr+.0118*math.cos(u)*(1+.10*math.cos(u)))*math.cos(t), (rr+.0118*math.cos(u)*(1+.10*math.cos(u)))*math.sin(t), (.0095+w)*math.sin(u))) for u in [2*PI*j/k for j in range(k)]])
        for a, b in zip(rings, rings[1:]+rings[:1]): [bm.faces.new([a[j], a[(j+1) % k], b[(j+1) % k], b[j]]) for j in range(k)]
        p.add(bm, pad, (x-s*.0190, 0, z), r); p.torus('seam', .0400, .0007, (x-s*.0115, 0, z), (0, PI/2, 0), 40, 6); stitches(p, [V((x-s*.0175, .0404*math.cos(t), z+.0404*math.sin(t))) for t in [i*2*PI/60 for i in range(61)]], L=.0030, gap=.0016, up=(0, 0, 0), lift=0); p.lathe('grille', [(.0200, 0), (0, .0010)], (x-s*.0130, 0, z), r, 28, cap=False)
        text(p, 'whiteprint', 'L' if s < 0 else 'R', .0060, (s*.0890, -.0070, z+.0455), R90, .0001) if H() else 0
        p.lathe('blackmatte', [(.0032, 0), (.0032, .006), (.0026, .0065), (.0026, .0085), (.0032, .009), (.0032, .0105), (.0024, .0110), (.0022, .0160)], (x, 0, z-.0400), (PI, 0, 0), 16)
    w = lambda s: [V((s*.0865, 0, .0960)), V((s*.0850, -.006, .0800)), V((s*.0740, -.022, .0420)), V((s*.0480, -.046, .0120)), V((s*.0180, -.066, .0030)), V((0, -.078, .0024))]
    def spl(c, k=8): c = [c[0]]+c+[c[-1]]; return [.5*((2*c[i])+(c[i+1]-c[i-1])*t+(2*c[i-1]-5*c[i]+4*c[i+1]-c[i+2])*t*t+(3*c[i]-c[i-1]-3*c[i+1]+c[i+2])*t**3) for i in range(1, len(c)-2) for t in [j/k for j in range(k)]]+[c[-2]]
    [p.tube('grille', spl(w(s)), .0015, 10) for s in (-1, 1)]; p.lathe('silver', [(.0018, 0), (.0036, .001), (.0036, .016), (.0020, .018)], (0, -.076, .0036), (PI/2, 0, 0), 20); p.tube('grille', spl([V((0, -.092, .0034)), V((.004, -.108, .0024)), V((.030, -.118, .0020)), V((.062, -.108, .0020)), V((.088, -.086, .0020))]), .0021, 10); return p
def driver(p, at, R, cone='cone', plug=True, n=48):
    """woofer: cast frame with recessed bolts, half-roll surround, ribbed cone, phase plug or cap"""
    r = R90; p.lathe('seam', [(R*1.015, -.0002), (R*.99, .0001)], at, r, n, cap=False); p.lathe('blackmatte' if H() else 'alu', [(R, 0), (R, .0034), (R*.985, .0044), (R*.905, .0044), (R*.895, .0030)], at, r, n, cap=False); p.lathe('silver', [(R*.995, .0036), (R*.986, .0047), (R*.972, .0047), (R*.968, .0043)], at, r, n, cap=False)
    g = [(R*.898, .0032)]+[(R*(.825+.072*math.cos(a)), .0026+R*.085*math.sin(a)) for a in [PI*i/10 for i in range(11)]]+[(R*.742, .0016)]; p.lathe('rubber', g, at, r, n, cap=False)
    c = [(R*(.742-.442*t), .0016-(.0016+.30*R)*(t**.85)-(.00035*math.sin(t*44) if H() else 0)) for t in [i/(30 if H() else 5) for i in range((30 if H() else 5)+1)]]; p.lathe(cone, c, at, r, n, cap=False); zc = -.30*R
    if plug: p.lathe('seam', [(R*.302, zc), (R*.215, zc-.004)], at, r, 32, cap=False); p.lathe('copper', [(R*.215, zc-.004), (R*.212, zc*.55), (R*.19, zc*.28), (R*.14, zc*.08), (R*.07, .0006), (0, .0018)], at, r, 36, cap=False)
    else: p.lathe('cone', [(R*.345, zc*.93)]+[(R*.34*math.cos(a), zc*.93+R*.13*math.sin(a)) for a in [PI/2*i/7 for i in range(8)]], at, r, 36, cap=False); p.torus('rubber', R*.342, R*.010, (at[0], at[1]-zc*.93, at[2]), r, 36, 6)
    for i in range(6): a = i*PI/3+PI/6; q = (at[0]+R*.945*math.cos(a), at[1]-.0044, at[2]+R*.945*math.sin(a)); screw(p, q, R90, R*.030, 'blacksteel')
def tweeter(p, at, R=.05):
    r = R90; p.lathe('seam', [(R*1.02, -.0002), (R*.99, .0001)], at, r, 48, cap=False); p.lathe('blackmatte', [(R, 0), (R, .0026), (R*.98, .0034), (R*.80, .0034), (R*.62, .0006), (R*.40, -.0050), (R*.33, -.0062)], at, r, 48, cap=False); p.lathe('silver', [(R*.825, .0035), (R*.815, .0039), (R*.80, .0035)], at, r, 48, cap=False); p.lathe('rubber', [(R*.33, -.0062), (R*.30, -.0040), (R*.265, -.0058)], at, r, 36, cap=False); p.lathe('silver', [(R*.265*math.cos(a), -.0058+R*.20*math.sin(a)) for a in [PI/2*i/8 for i in range(9)]], at, r, 36, cap=False); [screw(p, (at[0]+R*.90*math.cos(a), at[1]-.0034, at[2]+R*.90*math.sin(a)), R90, R*.040, 'blacksteel') for a in [PI/4+i*PI/2 for i in range(4)]]
    if H():
        for q in range(8): a = q*PI/8; p.tube('blacksteel', [(at[0]+R*.34*t*math.cos(a), at[1]+.0050-R*.33*math.sqrt(max(0, 1-t*t*.98)), at[2]+R*.34*t*math.sin(a)) for t in [-1+.2*i for i in range(11)]], .00022, 4)
        [p.torus('blacksteel', R*.34*t, .00022, (at[0], at[1]+.0050-R*.33*math.sqrt(1-t*t*.98), at[2]), r, 30, 4) for t in (.3, .6, .85)]
def posts(p, x, y, z):
    for q, m in ((-1, 'redprint'), (1, 'blackmatte')): p.lathe('gold', [(.0060, 0), (.0060, .003), (.0035, .004), (.0035, .012)], (x+q*.012, y, z), (-PI/2, 0, 0), 20); p.lathe(m, [(.0055, .006), (.0065, .007), (.0065, .018), (.0050, .019), (0, .019)], (x+q*.012, y, z), (-PI/2, 0, 0), 20, cap=False)
def cabinet(p, fin, w, d, h, z0, bf, r=.004):
    """veneered box with mitre lines and a separate front baffle sitting on a shadow gap"""
    slab(p, fin, w, d-.019, r, h, (0, .0095, z0), ch=.0014) if 0 else p.box(fin, (w, d-.019, h), (0, .0095, z0+h/2), bevel=.0022, sub=.09); p.box('seam', (w-.006, .003, h-.006), (0, -d/2+.0180, z0+h/2), bevel=0); slab(p, bf, w-.001, h-.001, .007, .0170, (0, -d/2+.0170, z0+h/2), R90, ch=.0030)
def bookshelf_speaker(name='bookshelf_speaker', fin='walnut', cone='cone'):
    p = Prop(name); w, d, h = .20, .27, .345; cabinet(p, fin, w, d, h, .004, 'blackgloss' if fin == 'blackgloss' else 'blackmatte'); [p.cyl('rubber', .010, .004, (x*.075, y*.10, 0), n=18) for x in (-1, 1) for y in (-1, 1)]; y = -d/2
    driver(p, (0, y, .118), .078, cone); tweeter(p, (0, y, .268)); slab(p, 'silver', .034, .0085, .0012, .0011, (0, y, .0215), R90, ch=.0003); label(p, 'SIDE B', (0, y-.0012, .0216), .0054, m='blackprint')
    if H(): [p.lathe('seam', [(.0024, .0001), (0, .0001)], (x*.088, y, z), R90, 14, cap=False) for x in (-1, 1) for z in (.022, .330)]
    p.lathe('blackmatte', [(.034, 0), (.030, .002), (.024, -.004), (.020, -.03), (0, -.031)], (0, d/2, .245), (-PI/2, 0, 0), 30, cap=False); slab(p, 'blackmatte', .078, .062, .006, .002, (0, d/2, .095), (-PI/2, 0, 0), ch=.0006); posts(p, 0, d/2+.002, .095); return p
def tower_speaker(name='tower_speaker', fin='walnut'):
    p = Prop(name); w, d, h = .25, .36, 1.12; cabinet(p, fin, w, d, h, .045, 'blackgloss'); y = -d/2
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
            bm = bmesh.new(); n = 180 if H() else 48; A = []; ro = .0885; ph = x*9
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
    slab(p, 'blackmatte', .120, .050, .006, .0240, (-.008, y, .1930), R90, ch=.0020); slab(p, 'alu', .104, .010, .001, .0008, (-.008, y-.0240, .2060), R90, ch=.0002); label(p, 'THREE HEAD  TWO SPEED', (-.008, y-.0249, .2060), .0048, m='blackprint'); p.box('seam', (.114, .0010, .0008), (-.008, y-.0238, .1860), bevel=0)
    p.lathe('chrome', [(.0036, 0), (.0036, .026), (.003, .0268), (0, .0270)], (.072, y, .1930), R90, 20, cap=False); p.lathe('rubber', [(.0125, .004), (.0135, .005), (.0135, .0190), (.0125, .020)], (.0905, y, .1900), R90, 32); p.lathe('silver', [(.0060, .020), (.0060, .0222), (0, .0226)], (.0905, y, .1900), R90, 24, cap=False)
    for x in (-.172, -.088, .128, .172): p.lathe('chrome', [(.0085, 0), (.0085, .003), (.0055, .0038), (.0055, .0165), (.0085, .0173), (.0085, .0195), (0, .0205)], (x, y, .1850 if abs(x) < .15 else .2150), R90, 28, cap=False)
    tp = [(-.108-.070, .312), (-.1785, .2150), (-.170, .2085), (-.0940, .1800), (-.0820, .1790), (.0560, .1795), (.0720, .1890), (.1220, .1795), (.1340, .1790), (.1770, .2090), (.1785, .2170), (.108+.046, .318)]; bm = bmesh.new(); v = [[bm.verts.new((a, y-.0068-q*.0063, b)) for q in (0, 1)] for a, b in tp]; [bm.faces.new([a[0], a[1], b[1], b[0]]) for a, b in zip(v, v[1:])]; ex = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=(0, 0, .00025), verts=[q for q in ex['geom'] if isinstance(q, bmesh.types.BMVert)]); p.add(bm, 'leatherblk' if 0 else 'cone', smooth=False)
    # lower panel
    vu(p, -.158, y, .102, .062, .038, -.3); vu(p, -.084, y, .102, .062, .038, .15); label(p, 'LEFT', (-.158, y-.0001, .0730), .0042, m='blackprint'); label(p, 'RIGHT', (-.084, y-.0001, .0730), .0042, m='blackprint')
    for i, t in enumerate(('REW', 'FF', 'PLAY', 'STOP', 'REC')): x = -.176+i*.0285; slab(p, 'blackmatte' if i < 4 else 'redprint', .0250, .0155, .0016, .0100, (x, y, .0480), R90, ch=.0012); label(p, t, (x, y-.0101, .0480), .0044, m='whiteprint')
    slab(p, 'blackgloss', .050, .018, .002, .0016, (.004, y, .1130), R90, ch=.0004); [p.box('whiteprint', (.0085, .0004, .0120), (-.0130+i*.0113, y-.0018, .1130), bevel=0) for i in range(4)]; [label(p, c, (-.0130+i*.0113, y-.0021, .1130), .0100, m='blackprint') for i, c in enumerate('0427')]; label(p, 'COUNTER', (.004, y-.0001, .0970), .0040, m='blackprint')
    for i, (x, t) in enumerate(((.066, 'MIC'), (.106, 'LINE'), (.146, 'OUTPUT'), (.186, 'TONE'))): knurl(p, 'silver', .0135, .0160, (x, y, .1100), n=56, ang=-.8+i*.5); label(p, t, (x, y-.0001, .0870), .0044, m='blackprint'); [p.tube('blackprint', [(x+.0155*math.sin(a), y-.0001, .11+.0155*math.cos(a)), (x+.0172*math.sin(a), y-.0001, .11+.0172*math.cos(a))], .00022, 4) for a in [math.radians(-135+j*27) for j in range(11)]] if H() else 0
    for i, x in enumerate((.066, .094, .122)): p.cyl('silver', .0055, .0020, (x, y, .0520), R90, 20, .0005); p.tube('chrome', [(x, y-.001, .0520), (x, y-.0130, .0520+(.004 if i % 2 else -.004))], [.0018, .0028], 10); label(p, ('7.5', 'TAPE', 'EQ')[i], (x, y-.0001, .0640), .0040, m='blackprint')
    for x in (.160, .184): p.lathe('gold', [(.0062, 0), (.0062, .0014), (.0036, .0018), (.0032, -.001)], (x, y, .0520), R90, 22, cap=False); p.cyl('seam', .0032, .0003, (x, y, .0520), R90, 14, 0)
    label(p, 'SIDE B', (.150, y-.0001, .1700), .0088, m='blackprint'); return p
