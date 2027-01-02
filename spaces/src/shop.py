"""Side B Audio: the hi-fi shop. x 0-7 across, y 0 (open to the mall) to 10.4 (listening lounge), z up."""
from props_shop import *
from props_web import *      # lighter builds of the full-detail props
from mall import *           # the mall outside the open entrance
from props_door import *     # close-up builds for everything at the entrance
W, D, H = 7.0, 10.4, 3.7; OP = (1.9, 5.1)      # the open entrance
NAME = 'shop'; PROBE = (3.5, 5.0, 1.7); BOX = ((0, 0, 0), (W, D, H)); SKY = (.55, .70, 1.0, 1.7); SIZE = 2048
VIEWS = [dict(name='Shopfront', at=(4.45, 4.75, 1.6), aim=(3.35, -10, 1.45)), dict(name='Mall', at=(3.5, .62, 1.6), aim=(3.5, -20, .2)), dict(name='Entrance', at=(4.5, .75, 1.6), aim=(2.9, 6.5, 1.15)), dict(name='Turntables', at=(2.35, 3.55, 1.45), aim=(3.6, 2.2, .98)), dict(name='Shelf wall', at=(2.5, 5.6, 1.5), aim=(.2, 3.9, 1.35)),
         dict(name='Counter', at=(4.35, 4.6, 1.5), aim=(6.7, 6.9, 1.35)), dict(name='Listening lounge', at=(3.5, 6.75, 1.6), aim=(3.5, 10.2, 1.0)), dict(name='Tube amp', at=(3.02, 9.0, .98), aim=(3.02, 9.95, .74)), dict(name='Records', at=(4.9, 2.1, 1.5), aim=(6.9, 3.1, 1.2)), dict(name='From the back', at=(3.95, 7.3, 1.6), aim=(3.0, 1.0, 1.3))]
def build():
    r = Prop('room', 'atlas'); R = random.Random(4)
    # floor: saw-cut slabs over a dark base, 
    r.b2('felt', (0, -.1, -.06), (W, D, -.012), bevel=0); nx, ny = 4, 6; g = .003
    for i in range(nx):
        for j in range(ny): r.b2('concrete', (i*W/nx+g, j*D/ny+g, -.05), ((i+1)*W/nx-g, (j+1)*D/ny-g, 0), bevel=.0015)
    # walls
    r.b2('plaster', (-.2, 0, -.05), (0, D, H), bevel=0); r.b2('plaster', (W, 0, -.05), (W+.2, D, H), bevel=0); r.b2('plasterdark', (-.2, D, -.05), (W+.2, D+.2, H), bevel=0); r.b2('ceildark', (-.2, -.1, H), (W+.2, D+.2, H+.1), bevel=0)
    # recessed base: black metal with a shadow gap above
    for x in (0, W):
        s = 1 if x == 0 else -1
        for a, b in (((0, .25), (1.0, .25)),) if 0 else ((.12, 1.0 if s > 0 else D-.1),):
            r.box('blacksteel', (.012, b-a, .09), (x+s*.006, (a+b)/2, .047), bevel=.002, grain='y'); r.box('felt', (.004, b-a, .014), (x+s*.002, (a+b)/2, .099), bevel=0)
    r.box('blacksteel', (.012, D-7.6, .09), (.006, (D+7.5)/2, .047), bevel=.002)
    # joists, conduit, duct
    for i in range(8): y = .7+i*1.3; r.box('ceildark', (W, .09, .012), (W/2, y, H-.25), bevel=.002); r.box('ceildark', (W, .012, .24), (W/2, y, H-.125), bevel=.002)
    for x in (.35, .42, 6.7): r.tube('alu', [(x, .2, H-.29), (x, D-.1, H-.29)], .0125, 8)
    for i in range(9):
        y0 = .25+i*1.1; r.cyl('alu', .17, 1.095, (3.5, y0, H-.50), (-PI/2, 0, 0), 28, .002); r.torus('alu', .172, .006, (3.5, y0, H-.50), (PI/2, 0, 0), 28, 6); r.tube('blacksteel', [(3.5+.178*math.cos(a), y0+.5, H-.50+.178*math.sin(a)) for a in [PI*2*q/20 for q in range(20)]], .004, 4, closed=True)
        for s in (-1, 1): r.tube('blacksteel', [(3.5+s*.178, y0+.5, H-.5), (3.5+s*.178, y0+.5, H)], .003, 5)
    for y in (2.0, 4.9, 7.9):
        for s in (-1, 1): r.box('blackmatte', (.02, .42, .11), (3.5+s*.168, y, H-.52), rot=(0, 0, 0)); [r.box('felt', (.004, .38, .010), (3.5+s*.179, y, H-.555+q*.018), bevel=0) for q in range(5)]
    for y in (1.35, 3.95, 6.55, 9.15):
        for x in (1.1, 5.9): r.cyl('copper', .008, .30, (x, y, H-.30), n=8); r.cyl('brass', .011, .03, (x, y, H-.33), n=10); r.cyl('brass', .018, .002, (x, y, H-.34), n=12)
    # shopfront: slim header with a roller grille above an open entrance, frameless glass either side
    F = 'blacksteel'; HD = 3.28; r.b2('plasterdark', (-.2, -.16, HD), (W+.2, .16, H), bevel=.004); r.b2(F, (-.02, -.175, HD-.03), (W+.02, .175, HD+.035), bevel=.004, grain='x'); r.b2('felt', (OP[0]-.1, -.045, HD-.034), (OP[1]+.1, .045, HD-.029), bevel=0)
    for i in range(14): r.b2('galv', (OP[0]-.05, -.030+.004*(i % 2), HD-.036-.0), (OP[1]+.05, -.026+.004*(i % 2), HD-.030), bevel=0) if i < 2 else None
    for x in (.03, W-.03): r.box(F, (.06, .22, HD), (x, 0, HD/2), bevel=.003)
    for x in OP: r.box(F, (.045, .16, HD), (x, 0, HD/2), bevel=.003); r.box('felt', (.006, .03, HD), (x+(.021 if x < 3 else -.021), 0, HD/2), bevel=0)
    gl = Prop('panes', 'none')
    for a, b in ((.06, OP[0]-.02), (OP[1]+.02, W-.06)):
        m = (a+b)/2; gl.box('glass', (b-a, .012, HD-.14), (m, 0, .12+(HD-.14)/2), bevel=0); r.b2(F, (a, -.06, 0), (b, .06, .115), bevel=.003, grain='x'); r.box('glassedge', (.012, .014, HD-.16), (m, 0, .12+(HD-.16)/2), bevel=0) if 0 else None
    gl.put(); th = threshold('threshold', OP[0]+.0225, OP[1]-.0225); th.bake = 'vertex'; th.put(); frame_trim('frametrim', None, HD, ((.06, OP[0]-.0225), (OP[1]+.0225, W-.06))).put()
    em = entry_mat('entrymat', 2.3, .95); em.bake = 'vertex'; em.put(((OP[0]+OP[1])/2, .80, 0)); gt = gate(); [gt.put((x, .42, 0)) for x in (OP[0]+.16, OP[1]-.16)]; [solid(x-.06, .15, x+.06, .70) for x in (OP[0]+.16, OP[1]-.16)]
    [setattr(q, 'bake', 'vertex') for q in (gt,)]; ol = Prop('outlet', 'mallv'); ol.b2('lampblack', (.1, -.20, HD+.045), (W-.1, -.15, H+.48), bevel=.006); text(ol, 'halo', 'SIDE B AUDIO', .40, (3.5, -.235, 3.74), (PI/2, 0, 0), .045, FD+'josefin-sans-600.ttf', 1.18); ol.put()
    # shelf wall, left
    y0, n, bw = 1.15, 4, 1.56; y1 = y0+n*bw; r.b2('walnut', (.0, y0, .62), (.022, y1, 2.62), bevel=.002); d = .40
    for i in range(1, n): r.box('felt', (.002, .005, 2.0), (.0225, y0+i*bw, 1.62), bevel=0)
    r.b2('darkstone', (0, y0-.02, .60), (d+.05, y1+.02, .63), bevel=.004, seg=2, grain='y'); r.b2('blacksteel', (.0, y0, .0), (d-.05, y1, .075), bevel=.002)
    for i in range(n*2): yy = y0+i*bw/2; r.b2('walnut', (.02, yy+.0025, .082), (d, yy+bw/2-.0025, .585), bevel=.002); r.box('brass', (.012, .16, .010), (d+.006, yy+bw/4, .545), bevel=.003, grain='y')
    for i in range(n+1): r.box('blacksteel', (.03, .03, 2.06), (.04, y0+i*bw, 1.65), bevel=.003); r.box('blacksteel', (.03, .03, .03), (.05, y0+i*bw, 2.66), bevel=.003)
    S = (1.10, 1.56, 2.02, 2.56)
    for z in S:
        for i in range(n):
            a, b = y0+i*bw+.018, y0+(i+1)*bw-.018; r.b2('blacksteel', (.028, a, z-.006), (d-.04, b, z), bevel=.0015); r.b2('blacksteel', (d-.046, a, z-.03), (d-.04, b, z), bevel=.0015); r.b2('led', (.032, a+.02, z-.011), (.042, b-.02, z-.0065), bevel=0)
            light('accent', 'AREA', (.05, (a+b)/2, z-.014), 3.3, 2800, size=.012, size2=b-a-.05, rot=(0, math.radians(-18), 0))
    Z = lambda k: (.63,)+S[:3]
    # display tables
    for ty, hh in ((2.75, .90), (5.35, .90)):
        r.box('oak', (.95, 2.1, .045), (3.3, ty, hh-.0225), bevel=.004, seg=2, grain='y'); r.box('blacksteel', (.80, 1.95, .03), (3.3, ty, hh-.066), bevel=.002)
        for x in (-.38, .38):
            for y in (-.95, .95): r.box('blacksteel', (.035, .035, hh-.05), (3.3+x, ty+y, (hh-.05)/2), bevel=.003)
        r.box('oak', (.80, 1.95, .028), (3.3, ty, .22), bevel=.003, grain='y')
        for y in (-.95, .95): r.box('blacksteel', (.76, .03, .03), (3.3, ty+y, .19), bevel=.002)
        solid(2.82, ty-1.05, 3.78, ty+1.05)
        # linear pendant above
        r.box('blacksteel', (.06, 1.9, .075), (3.3, ty, 2.42), bevel=.004, grain='y'); r.box('ledcool', (.046, 1.86, .003), (3.3, ty, 2.381), bevel=0); light('main', 'AREA', (3.3, ty, 2.375), 60, 3000, size=.046, size2=1.86)
        for y in (-.8, .8): r.tube('blacksteel', [(3.3, ty+y, 2.45), (3.3, ty+y, H)], .0015, 4)
    # record wall, right
    ry0, ry1 = .95, 4.55; r.b2('walnut', (W-.022, ry0, .0), (W, ry1, 2.62), bevel=.002, grain='z')
    for z in (1.12, 1.56, 2.00):
        r.b2('blacksteel', (W-.085, ry0+.02, z-.008), (W-.02, ry1-.02, z), bevel=.0015); r.b2('blacksteel', (W-.088, ry0+.02, z-.008), (W-.084, ry1-.02, z+.022), bevel=.001); r.b2('led', (W-.034, ry0+.05, z-.013), (W-.024, ry1-.05, z-.0085), bevel=0)
        light('accent', 'AREA', (W-.05, (ry0+ry1)/2, z-.016), 4.5, 2800, size=.012, size2=3.4, rot=(0, math.radians(14), 0))
    r.b2('walnut', (W-.14, ry0, 2.60), (W, ry1, 2.64), bevel=.003); r.b2('led', (W-.05, ry0+.05, 2.594), (W-.035, ry1-.05, 2.599), bevel=0); light('accent', 'AREA', (W-.07, (ry0+ry1)/2, 2.59), 7, 2800, size=.012, size2=3.4, rot=(0, math.radians(14), 0))
    sl = [sleeve(i) for i in range(36)]; order = list(range(36)); R.shuffle(order); q = 0
    for z in (1.12, 1.56, 2.00):
        for i in range(9): sl[order[q % 36]].put((W-.055, ry0+.22+i*.395, z), rot=(math.radians(-7), 0, -PI/2)); q += 1
    for b in range(3):            # bins
        by = ry0+.62+b*1.18; r.box('oak', (.40, 1.10, .018), (W-.25, by, .50), bevel=.002, grain='y')
        for x in (-.20, .20): r.box('oak', (.018, 1.10, .24), (W-.25+x, by, .61), bevel=.003, grain='y')
        for y in (-.55, -.185, .185, .55): r.box('oak', (.40, .018, .24 if abs(y) > .5 else .18), (W-.25, by+y, .61 if abs(y) > .5 else .58), bevel=.003, grain='x')
        for x in (-.19, .19):
            for y in (-.53, .53): r.box('blacksteel', (.025, .025, .49), (W-.25+x, by+y, .245), bevel=.002)
        r.box('blacksteel', (.36, 1.06, .02), (W-.25, by, .15), bevel=.002)
        for c in range(3):
            for k in range(13): a = -.26+.36*(k/12)**1.3+R.uniform(-.02, .02); sl[R.randrange(36)].put((W-.41+k*.0245, by-.367+c*.367+R.uniform(-.008, .008), .512), rot=(a, 0, -PI/2))
    solid(W-.5, ry0, W, ry1)
    # counter with sign wall
    cy0, cy1 = 5.1, 7.5; r.b2('plasterdark', (W-.03, 4.85, 0), (W, 7.75, H), bevel=.003); cx = 5.75
    r.b2('blacksteel', (cx-.26, cy0+.05, 0), (cx+.26, cy1-.05, .08), bevel=.002); r.b2('walnut', (cx-.28, cy0+.02, .086), (cx+.28, cy1-.02, .955), bevel=.002); r.b2('felt', (cx-.27, cy0+.03, .955), (cx+.27, cy1-.03, .967), bevel=0); r.b2('darkstone', (cx-.34, cy0-.04, .967), (cx+.34, cy1+.04, 1.0), bevel=.003, seg=2, grain='y')
    k = int((cy1-cy0-.04)/.052)
    for i in range(k): r.box('walnut', (.022, .030, .865), (cx-.291, cy0+.046+i*.052, .52), bevel=.003)
    r.b2('led', (cx-.33, cy0+.0, .960), (cx-.318, cy1, .9665), bevel=0); light('accent', 'AREA', (cx-.325, (cy0+cy1)/2, .957), 4, 2700, size=.01, size2=2.3); solid(cx-.34, cy0-.04, cx+.34, cy1+.04)
    for z in (1.22, 1.62): r.b2('walnut', (W-.27, 5.05, z-.03), (W-.03, 7.55, z), bevel=.003, grain='y'); r.b2('led', (W-.05, 5.1, z-.036), (W-.038, 7.5, z-.0305), bevel=0); light('accent', 'AREA', (W-.06, 6.3, z-.04), 4, 2800, size=.012, size2=2.4, rot=(0, math.radians(18), 0))
    text(r, 'brass', 'SIDE B', .46, (W-.075, 6.3, 2.45), (PI/2, 0, -PI/2), .022, space=1.12); text(r, 'halo', 'SIDE B', .45, (W-.0875, 6.3, 2.45), (PI/2, 0, -PI/2), .003, space=1.145)
    light('accent', 'AREA', (W-.06, 6.3, 2.45), 9, 2700, size=.34, size2=1.7, rot=(0, PI/2, 0))
    # rear slat wall with cove
    r.b2('felt', (0, D-.035, 0), (W, D-.03, H), bevel=0); pitch = .056; c = int((W-.02)/pitch)
    for i in range(c): r.box('walnut', (.030, .040, 3.02), (.03+pitch/2+i*pitch, D-.055, 1.60), bevel=.003)
    r.b2('blacksteel', (0, D-.085, 0), (W, D-.03, .085), bevel=.002); r.b2('walnut', (0, D-.30, 3.12), (W, D-.285, 3.34), bevel=.003, grain='x'); r.b2('walnut', (0, D-.30, 3.325), (W, D, 3.34), bevel=.003, grain='x'); r.b2('led', (.03, D-.275, 3.315), (W-.03, D-.255, 3.323), bevel=0); light('accent', 'AREA', (W/2, D-.20, 3.30), 42, 2700, size=6.9, size2=.02, rot=(math.radians(8), 0, 0))
    # left rear: framed fabric acoustic panels
    for i in range(2): yy = 8.05+i*1.12; r.box('blacksteel', (.05, 1.04, 2.1), (.027, yy+.45, 1.45), bevel=.003); r.box('fabricdark', (.05, 1.02, 2.08), (.034, yy+.45, 1.45), bevel=.008, seg=2)
    # lounge: rug, console
    r.box('rugwarm', (4.0, 2.05, .012), (3.5, 8.35, .007), bevel=.004, sub=.5, grain='x'); r.box('leather', (4.03, 2.08, .006), (3.5, 8.35, .003), bevel=.002)
    r.b2('walnut', (2.35, 9.72, .16), (4.65, 10.2, .58), bevel=.004, seg=2, grain='x'); [r.b2('walnut', (2.37+i*.5666, 9.706, .18), (2.37+(i+1)*.5666-.005, 9.722, .56), bevel=.002, grain='x') for i in range(4)]
    for x in (2.55, 4.45):
        for y in (9.8, 10.1): r.cyl('blacksteel', .012, .16, (x, y, 0), n=12)
    solid(2.3, 9.7, 4.7, D); r.put()
    # ---- products ----
    tt, tb = turntable(), turntable('turntable_black', 'blackgloss'); am, ab = integrated_amp(), integrated_amp('amp_black', 'blackmatte'); ta = tube_amp(); hp = [headphones('hp1'), headphones('hp2', 'walnut', 'leather', 'brass', 'darkstone'), headphones('hp3', 'whitegloss', 'leather', 'alu', 'oak')]
    bs = [bookshelf_speaker('bs_white', 'whitegloss'), bookshelf_speaker('bs_walnut', 'walnut', 'conetan'), bookshelf_speaker('bs_green', 'greengloss', 'conetan'), bookshelf_speaker('bs_black', 'blackgloss')]; tw = tower_speaker(); rd = reel_deck(); ch = lounge_chair(); st = side_table(); tm = terminal(); small_things(); A = Prop.all
    L = -PI/2+PI     # shelf goods face +X
    def sh(p, i, off, z, x=.235): p.put((x, y0+i*bw+off, z+.0015), rz=PI/2)
    for i, (a, b) in enumerate(((0, am), (1, ta), (2, ab), (3, am))):
        sh(bs[a], i, .22, S[0]); sh(bs[a], i, 1.34, S[0]); sh(b, i, .78, S[0], .25)
    for i, a in enumerate((1, 3, 0, 2)): sh(bs[a], i, .25, S[1]); sh(bs[a], i, .52, S[1]); sh(hp[i % 3], i, .90, S[1]); sh(hp[(i+1) % 3], i, 1.16, S[1]); sh(hp[(i+2) % 3], i, 1.40, S[1])
    for i in range(4): sh((ab, rd, am, ab)[i], i, .42, S[2], .25) if i != 1 else sh(rd, i, .42, S[2], .17); sh((hp[0], bs[1], hp[1], bs[2])[i], i, 1.05, S[2]); sh(A['books'], i, 1.34, S[2])
    for i, p in enumerate((tt, tb, tt, tb)): sh(p, i, .42, .63, .235); [sl[(i*5+k) % 36].put((.14+k*.012, y0+i*bw+1.1+k*.01, .632), rot=(math.radians(-9), 0, PI/2)) for k in range(4)]
    for ty, a, b in ((2.75, tt, tb), (5.35, tb, am)):
        t = .9015; a.put((3.14, ty-.62, t), rz=PI/2+.06 if ty < 3 else -PI/2); b.put((3.46, ty+.62, t), rz=-PI/2-.05); hp[0].put((3.5, ty-.68, t), rz=-PI/2); hp[1].put((3.5, ty-.42, t), rz=-PI/2+.2); hp[2].put((3.10, ty+.45, t), rz=PI/2); hp[1].put((3.10, ty+.74, t), rz=PI/2-.2)
        (ta if ty < 3 else rd).put((3.3, ty+.02, t), rz=0); [sl[(int(ty*10)+k*3) % 36].put((3.3+R.uniform(-.2, .2), ty-.75+k*.40, .2355+.008*0), rot=(-PI/2, 0, R.uniform(-.4, .4))) for k in range(4)]
    for x in (1.62, 5.38): tw.put((x, 9.72, .002), rz=(.16 if x < 3 else -.16)); solid(x-.2, 9.5, x+.2, D)
    ta.put((3.02, 9.94, .582)); tt.put((3.62, 9.95, .582)); ab.put((4.25, 9.95, .582)); ch.put((2.65, 8.05, .014), rz=PI-.22); ch.put((4.35, 8.05, .014), rz=PI+.22); st.put((3.5, 8.1, .014)); A['mug'].put((3.42, 8.02, .484)); sl[7].put((3.56, 8.0, .486), rot=(-PI/2, 0, .5)); solid(2.25, 7.7, 3.05, 8.5); solid(3.95, 7.7, 4.75, 8.5); solid(3.3, 7.9, 3.7, 8.3)
    tm.put((5.72, 5.75, 1.0015), rz=PI/2); [A['bag'].put((5.75, 6.75+i*.16, 1.0015), rz=PI/2+i*.1) for i in range(3)]; hp[1].put((5.66, 6.4, 1.0015), rz=-PI/2)
    for i in range(7): (hp[i % 3] if i % 2 else A['mug'] if i == 4 else bs[3-i//2]).put((W-.16, 5.25+i*.35, 1.221), rz=-PI/2)
    A['books'].put((W-.16, 5.35, 1.621), rz=1.4); [hp[i % 3].put((W-.16, 5.8+i*.3, 1.621), rz=-PI/2) for i in range(4)]; bs[1].put((W-.17, 7.2, 1.621), rz=-PI/2)
    plant(h=1.75).put((.62, 7.95, 0)); plant('plant2', 1.5, 14, 9, 'blackmatte').put((.55, .6, 0)); plant('plant3', 1.9, 16, 5).put((6.45, 9.75, 0)); [solid(x-.2, y-.2, x+.2, y+.2) for x, y in ((.62, 7.95), (.55, .6), (6.45, 9.75))]
    # track lights
    hw, ht, hs = track_head('head_wall', 48), track_head('head_table', 14), track_head('head_mid', 32)
    def head(p, tilt, x, y, rz, pw, ang=42, k=3000):
        p.put((x, y, 3.23), rz=rz); t = math.radians(tilt); d = V((math.sin(t)*math.sin(rz), -math.sin(t)*math.cos(rz), -math.cos(t))); o = V((x, y, 3.10))+d*.09; light('main', 'SPOT', o, pw*2.6, k, aim=o+d, size=.025, angle=ang, blend=.75)
    for x in (1.75, 5.05):
        r2 = Prop.all.get('tracks') or Prop('tracks'); r2.b2('blackmatte', (x-.018, .8, 3.235), (x+.018, 9.3, 3.265), bevel=.002); [r2.tube('blackmatte', [(x, y, 3.26), (x, y, H)], .003, 5) for y in (1, 3, 5, 7, 9)]
    r2.put()
    for i in range(5): head(hw, 48, 1.75, 1.6+i*1.42, -PI/2, 62)
    for i in range(4): head(hw, 46, 5.05, 1.35+i*.95, PI/2, 58)
    for y in (5.6, 7.0): head(hs, 32, 5.05, y, PI/2, 50, 36)
    for y in (2.2, 3.4, 5.0, 6.0): head(hs, 32, 1.75, y+.2, PI/2, 42, 34)
    head(hs, 32, 1.75, 8.9, PI, 95, 38); head(hs, 32, 5.05, 8.9, PI, 95, 38); head(hs, 32, 5.05, 7.9, -PI/2, 65, 44); head(hs, 32, 1.75, 7.7, PI/2, 65, 44)
    # window display: a low oak plinth with a small system, facing the mall
    wx, wy, wh = 5.95, .56, .445; wd = plinth('windowplinth', h=wh); wd.put((wx, wy, 0)); solid(wx-.67, wy-.29, wx+.67, wy+.29)      # window display
    ws = window_speaker(); wt = window_turntable(); wa = integrated_amp('amp_window', 'blackmatte'); [ws.put((wx+s*.43, wy, wh+.0025), rz=s*.12) for s in (-1, 1)]; wt.put((wx, wy-.03, wh)); wa.put((wx, wy+.085, .0855), rz=PI)
    for s in (-1, 1):
        for i in range(17): sl[(i*5+(s > 0)*3) % len(sl)].put((wx+s*.43-.150+i*.0105+(s > 0)*.115, wy+.095, .0855), rz=-PI/2)
    for q in (ws, wt, wa, wd): q.bake = 'vertex'
    build_mall()
    solid(-.3, -.5, W+.3, .16); solid(-.3, 0, 0, D); solid(W, 0, W+.3, D); solid(-.3, D-.1, W+.3, D+.3); solid(0, y0-.02, .47, y1+.02)
