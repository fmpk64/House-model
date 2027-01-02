"""High-resolution material set for stills and Unreal (not shipped to the web): 2048 px at 2-17 px per mm.
python textures_hi.py <outdir> [name,name]. Writes <mat>.png colour, _n normal, _r roughness, _h height (displacement)."""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out = sys.argv[1]; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; os.makedirs(out, exist_ok=True); N = 2048
fy = np.fft.fftfreq(N)[:, None]*N; fx = np.fft.fftfreq(N)[None]*N
def noise(beta, sx=1., sy=1., lo=0, hi=1e9, seed=0):
    f = np.sqrt((fx*sx)**2+(fy*sy)**2); f[0, 0] = 1; a = f**(-beta/2); a[(f < lo) | (f > hi)] = 0; a[0, 0] = 0
    z = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((N, N)))*a).real; return (z-z.mean())/z.std()
def sm(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def hx(h): return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], float)/255
def ramp(t, cols):
    t = np.clip(t, 0, 1)*(len(cols)-1); i = np.minimum(t.astype(int), len(cols)-2); f = (t-i)[..., None]; c = np.array([hx(c) for c in cols]); return c[i]*(1-f)+c[i+1]*f
def put(n, col=None, h=None, k=1., r=None):
    sv = lambda a, s: Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('uint8')).save(f'{out}/{n}{s}.png', compress_level=3)
    if col is not None: sv(col, '')
    if r is not None: sv(r, '_r')
    if h is not None:
        dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k; v = np.dstack([-dx, dy, np.ones_like(h)]); v /= np.linalg.norm(v, axis=2, keepdims=True); sv(v*.5+.5, '_n'); q = (h-np.percentile(h, .5))/(np.percentile(h, 99.5)-np.percentile(h, .5)); sv(q, '_h')
Y, X = np.mgrid[0:N, 0:N]/N
def voro(nc, seed, jit=.85, sy=1.):
    """periodic cellular pattern: (distance to edge, cell id)"""
    R = np.random.default_rng(seed); ny = int(nc*sy); P = R.random((ny, nc, 2))*jit+(1-jit)/2; I = R.random((ny, nc)); gx = X*nc; gy = Y*ny; cx = np.floor(gx).astype(int); cy = np.floor(gy).astype(int); d1 = np.full((N, N), 9.); d2 = d1.copy(); idd = np.zeros((N, N))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            i, j = (cy+a) % ny, (cx+b) % nc; d = np.hypot(cx+b+P[i, j, 0]-gx, cy+a+P[i, j, 1]-gy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); idd = np.where(m, I[i, j], idd); d1 = np.where(m, d, d1)
    return d2-d1, idd
def wood(n, cols, seed, dark, rings, warp=.9):
    big = noise(3.4, 1, 9, seed=seed); w2 = noise(2.4, 1, 12, seed=seed+1); u = X*rings+big*warp+w2*.12; ph = u % 1; late = sm(ph, .15, .92)*(1-sm(ph, .95, 1)); fine = noise(.9, 1, 60, lo=20, seed=seed+2); fib = noise(.4, 1, 120, lo=120, seed=seed+3)
    poreN = noise(.35, 1, 34, lo=90, seed=seed+4); pore = sm(poreN, 1.5-.5*late, 2.4-.5*late); fleck = sm(noise(1.2, 9, 1, lo=14, seed=seed+5), 1.6, 2.6)*.5
    t = .62-.34*late+.07*fine+.10*noise(2.6, 1, 4, seed=seed+6)+.05*fleck; c = ramp(t, cols)*(1-.06*np.clip(fib, -2, 2)[..., None])*(1-dark*pore[..., None]); h = fib*.10+fine*.10-pore*1.5-late*.15
    put(n, c, h, .55, np.clip(.36+.05*noise(2, seed=seed+7)+.16*pore+.03*fib-.03*late, .05, 1))
def smudge(): a = noise(2.2, seed=40); s = np.zeros((N, N)); 
def streaks(seed, cnt, ang=None):
    im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); R = np.random.default_rng(seed)
    for _ in range(cnt): x, y = R.random(2)*N; a = R.random()*6.28 if ang is None else ang+R.normal()*.06; l = R.random()**2*260+14; d.line([x, y, x+np.cos(a)*l, y+np.sin(a)*l], fill=int(R.integers(40, 210)))
    return np.asarray(im)/255.
J = {}
J['walnut'] = lambda: wood('walnut', ['2a160c', '4a2a19', '6e4529', '8d5f3c', 'a47650'], 100, .5, 8)
J['walnutfine'] = lambda: wood('walnutfine', ['4d3120', '633f28', '785034', '8a6041', '986d4b'], 140, .26, 15, .42)      # quieter grain: Mike asked for finer wood with less relief
def crackle(): e, i = voro(44, 430, .95); e2, i2 = voro(17, 431); h = sm(e+.06*noise(1, lo=40, seed=432), .02, .30)*(.8+.3*i)+.3*sm(e2, 0, .2); put('crackle', None, h, 1.6, np.clip(.46+.22*(1-sm(e, .02, .25)), 0, 1))
J['crackle'] = crackle
J['oak'] = lambda: wood('oak', ['8a5a35', 'ab7748', 'c79660', 'd9ad78', 'e6c294'], 200, .38, 10)
def brushed(): h = noise(.2, 1, 700, lo=30, seed=301)+.6*noise(.1, 1, 900, lo=200, seed=302); s = streaks(3, 30, np.pi/2); put('brushed', None, h-s*.4, .020, np.clip(.32+.030*h+.02*s, .05, 1))
J['brushed'] = brushed
def powder(): h = noise(.3, lo=90, hi=420, seed=310)+.4*noise(1, lo=25, hi=120, seed=311); put('powder', None, h, .16, np.clip(.46+.010*noise(2, seed=312)+.02*h, 0, 1))
J['powder'] = powder
def plastic(): e, i = voro(150, 320); h = sm(e, 0, .45)+.25*noise(.5, lo=200, seed=321); put('plastic', None, h, .55, np.clip(.50+.012*noise(2, seed=322)-.06*sm(e, .2, .6), 0, 1))
J['plastic'] = plastic
def micro(): s = streaks(5, 900); sm_ = sm(noise(2.0, seed=331), .3, 2.0); dust = sm(noise(.2, lo=260, seed=332), 3.0, 3.6); put('micro', None, noise(1.6, lo=8, hi=60, seed=333)*.5-s*.5, .018, np.clip(.05+.05*sm_+.16*s+.25*dust, 0, 1))
J['micro'] = micro
def leather():
    e, i = voro(92, 340, .95); e2, i2 = voro(34, 341); cre = 1-sm(np.abs(noise(2.2, 1, 1.5, seed=342)), 0, .05); h = sm(e, .0, .42)*(.75+.5*i)+.45*sm(e2, 0, .18)+.12*noise(1, lo=150, seed=343)-cre*.7; a = noise(2.6, seed=344)
    c = np.dstack([np.ones((N, N))]*3)*(.82+.008*a+.03*(i-.5)+.11*sm(e, .0, .35)-.05*cre)[..., None]; c *= np.dstack([1+.02*a, 1-.0*a, 1-.03*a]); put('leather', c, h, 1.1, np.clip(.44+.02*a-.10*sm(e, .1, .5)+.10*cre, 0, 1))
J['leather'] = leather
def fabric():      # heathered plain weave, 44 x 44 yarns, twisted plies
    K = 88; u, v = X*K, Y*K; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u-iu-.5, v-iv-.5; wob = noise(1.4, lo=6, hi=90, seed=350)*.05; up = (iu+iv) % 2 == 0; R = np.random.default_rng(351); ty, tx = R.random((K, 1+K)), R.random((1+K, K))
    pw = np.sqrt(np.clip(1-((fu+wob)/.50)**2, 0, 1))*(.62+.38*np.cos(np.pi*fv)); pf = np.sqrt(np.clip(1-((fv+wob)/.50)**2, 0, 1))*(.62+.38*np.cos(np.pi*fu)); h = np.where(up, pw+.12, pf+.12); alt = np.where(up, pf*.55, pw*.55); h = np.maximum(h, alt)
    ply = np.where(up, np.sin((fv*2.2+fu*1.6)*2*np.pi*1.5), np.sin((fu*2.2+fv*1.6)*2*np.pi*1.5))*.10; fz = noise(.5, lo=220, seed=352); tone = np.where(up, tx[0][iu % K]*.5+.5*R.random((K, K))[iv % K, iu % K], ty[:, 0][iv % K]*.5+.5*R.random((K, K))[iv % K, iu % K]); g = .50+.13*(tone-.5)+.34*sm(h, .1, 1.05)+.05*fz
    put('fabric', np.dstack([g, g, g*1.005]), h+ply+.05*fz, 4.0, np.clip(.9+.03*fz, 0, 1))
J['fabric'] = fabric
def stone():
    a = noise(2.5, seed=360); w = noise(2.2, seed=361)*.35; v1 = 1-sm(np.abs(noise(3.7, 1.7, 1, seed=362)+w*.16+noise(1.9, lo=12, seed=368)*.02), 0, .030); v2 = 1-sm(np.abs(noise(3.3, 1, 1.8, seed=363)+w*.14+noise(1.9, lo=12, seed=367)*.02), 0, .014); cl = sm(noise(2.2, seed=364), .2, 2.2); mic = noise(.7, lo=60, seed=365)
    n1 = np.abs(noise(3.7, 1.7, 1, seed=362)+w*.16+noise(1.9, lo=12, seed=368)*.02); v3 = (1-sm(np.abs(noise(2.7, 1.3, 1.1, lo=2, seed=369)+w*.3), 0, .020))*(1-sm(n1, .05, .75)); v4 = (1-sm(np.abs(noise(2.4, lo=5, seed=375)+w*.2), 0, .022))*(1-sm(n1, .02, .40)); v2 = np.clip(v2+v3*.9+v4*.7, 0, 1)
    c = ramp(.20+.10*a+.05*mic+.22*cl, ['08090a', '15171a', '26292d', '3a3d41', '5a5d60']); vv = np.clip(v1*(.35+.65*sm(a, -1, 1))+v2*.45*sm(a, -.5, 1.4), 0, 1)[..., None]; c = c*(1-vv*.85)+hx('cfc4b2')*vv*.85; gold = (v1*sm(w*3, .8, 1.6))[..., None]; c = c*(1-gold*.5)+hx('9a7440')*gold*.5; put('darkstone', c, -v1*.5-v2*.3+mic*.05, .05, np.clip(.13+.05*sm(noise(2, seed=366), .3, 2)+.06*vv[..., 0], 0, 1))
J['darkstone'] = stone
def ceramic(): sp = sm(noise(.7, lo=70, hi=500, seed=370), 2.5, 3.1); a = noise(2.2, 1.0, 3, seed=371); rg = np.sin(Y*2*np.pi*46+noise(2, 1, 1, lo=2, seed=372)*.7); put('ceramic', (np.dstack([.90+.02*a, .88+.02*a, .84+.02*a]))*(1-.55*sp)[..., None], rg*.5+noise(1.8, lo=6, seed=373)*.35-sp*.4, .05, np.clip(.30+.05*a+.25*sp, 0, 1))
J['ceramic'] = ceramic
def paper(): f = noise(1, lo=30, seed=380); e = noise(.5, 6, 1, lo=60, seed=381)+noise(.5, 1, 6, lo=60, seed=382); g = .88+.02*noise(2, seed=383)+.018*e; put('paper', np.dstack([g, g*.985, g*.95]), e*.6+f*.4, .10, np.clip(.82+.03*f, 0, 1))
J['paper'] = paper
def marble():
    a = noise(2.6, 2.4, 1, seed=390); v = 1-sm(np.abs(noise(2.5, 2.0, 1, seed=391)), 0, .05); g = noise(1.2, lo=40, seed=392); st = sm(noise(1.6, 18, 1, seed=393), .6, 2.2); c = np.dstack([.80+.03*a+.02*g, .785+.03*a+.02*g, .745+.028*a+.02*g])*(1-.10*v-.16*st)[..., None]; put('marble', c, g*.5+noise(.4, lo=150, seed=394)*.35-v*.3, .5, np.clip(.62+.05*g, 0, 1))
J['marble'] = marble
def bark(): a = noise(2.0, .8, 2.6, lo=3, seed=400); r = np.abs(a); h = sm(r, 0, .7)+.25*noise(1.2, lo=40, seed=401); g = .5+.3*sm(r, 0, .8)+.05*noise(2, seed=402); put('bark', np.dstack([g*.62, g*.52, g*.42]), h, 2.6, np.clip(.85+.05*a, 0, 1))
J['bark'] = bark
def leaf():
    y = 1-Y; x = np.abs(X-.5)*2; side = np.sign(X-.5); s = y*11-x*3.4+.04*side; fr = np.abs(s % 1-.5); lat = 1-sm(.5-fr, 0, .055); lat *= sm(x, .03, .08); mid = 1-sm(x, .0, .035); e, i = voro(58, 410); net = 1-sm(e, 0, .12); pil = np.abs(np.cos(np.pi*(s % 1))); b = noise(2.3, seed=411)
    c = ramp(.45+.10*b+.10*pil+.06*i-.05*net, ['12270c', '1d3b13', '2c521c', '40692a', '5b8340']); m = np.clip(mid+lat*.55, 0, 1)[..., None]*.75; c = c*(1-m)+hx('8fae62')*m; put('leaf', c, pil*1.1-lat*.9-mid*1.2-net*.18, 2.2, np.clip(.36+.05*b+.12*net, 0, 1))
J['leaf'] = leaf
def pile(): a = noise(.6, lo=70, hi=600, seed=420); b = noise(2.2, 1, 1.5, seed=421); c_ = noise(1.2, lo=8, seed=422); g = .44+.07*b+.06*c_+.09*a; put('rug', np.dstack([g*.98, g, g*1.03]), a+.4*c_, 2.2, None)
J['rug'] = pile
def copper_(): pass
# ---- printed graphics: dials, screens, labels ----
F = lambda s, w='Medium': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/InterDisplay-{w}.otf', s)
def meter():
    W, H = 1200, 680; im = Image.new('RGB', (W, H), '#fbe6bd'); d = ImageDraw.Draw(im)
    g = np.asarray(im).astype(float); yy, xx = np.mgrid[0:H, 0:W]; g *= np.clip(1.08-.55*(((xx-W/2)/W)**2+((yy-H*.95)/H)**2*.75), .5, 1.1)[..., None]; im = Image.fromarray(np.clip(g, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); cx, cy, R = W/2, H*1.18, H*.86
    pt = lambda a, r: (cx+r*np.sin(a), cy-r*np.cos(a)); d.arc([cx-R, cy-R, cx+R, cy+R], 270-42, 270+22, fill='#1c1a17', width=7); d.arc([cx-R, cy-R, cx+R, cy+R], 270+22, 270+43, fill='#b3261e', width=18)
    for i, (t, l) in enumerate(((-42, '-20'), (-26, '-10'), (-14, '-7'), (-4, '-5'), (6, '-3'), (14, '-1'), (22, '0'), (31, '+1'), (42, '+3'))): a = np.radians(t); d.line([pt(a, R), pt(a, R+38)], fill='#1c1a17' if t < 22 else '#b3261e', width=6); p = pt(a, R+74); d.text(p, l, font=F(44), fill='#1c1a17' if t < 22 else '#b3261e', anchor='mm')
    for t in range(-40, 42, 3): a = np.radians(t); d.line([pt(a, R), pt(a, R+20)], fill='#3a352c', width=3)
    d.text((cx, H*.62), 'VU', font=F(92), fill='#1c1a17', anchor='mm'); d.text((cx, H*.80), 'DECIBELS', font=F(28), fill='#5a5346', anchor='mm'); im.save(f'{out}/meter.png')
def screens():
    im = Image.new('RGB', (1600, 1000), '#f4f6f9'); d = ImageDraw.Draw(im); d.rectangle([0, 0, 1040, 92], fill='#14171f'); d.text((40, 46), 'Side B Audio', font=F(40), fill='white', anchor='lm'); d.text((1000, 46), 'Sale 1184', font=F(30), fill='#aeb6c6', anchor='rm'); R = np.random.default_rng(4)
    cs = ['#c9855b', '#2f3b46', '#8a9a86', '#d8c6a3', '#5b6f8f', '#a34f3c', '#3f5f50', '#b9b4aa', '#6a4a36']; nm = ['Turntables', 'Speakers', 'Amplifiers', 'Headphones', 'Records', 'Cables', 'Stands', 'Cartridges', 'Service']
    for i in range(9): x, y = 34+(i % 3)*336, 126+(i//3)*284; d.rounded_rectangle([x, y, x+312, y+256], 18, fill='white', outline='#dfe3ea', width=2); d.rounded_rectangle([x+16, y+16, x+296, y+176], 12, fill=cs[i]); d.ellipse([x+106, y+46, x+206, y+146], fill='#ffffff33' if 0 else '#f4efe6'); d.ellipse([x+140, y+80, x+172, y+112], fill=cs[i]); d.text((x+18, y+216), nm[i], font=F(30), fill='#14171f', anchor='lm')
    d.rectangle([1040, 0, 1600, 1000], fill='white'); d.line([1040, 0, 1040, 1000], fill='#dfe3ea', width=3); d.text((1080, 64), 'Current sale', font=F(40), fill='#14171f', anchor='lm')
    for i, (a, b) in enumerate((('Model 2 turntable', '$899.00'), ('Open-back headphones', '$349.00'), ('Slow Tide, LP', '$28.00'))): y = 156+i*96; d.text((1080, y), a, font=F(31), fill='#14171f', anchor='lm'); d.text((1560, y), b, font=F(31), fill='#14171f', anchor='rm'); d.line([1080, y+48, 1560, y+48], fill='#e7eaf0', width=2)
    d.text((1080, 760), 'Total', font=F(40), fill='#14171f', anchor='lm'); d.text((1560, 760), '$1,276.00', font=F(52, 'SemiBold'), fill='#14171f', anchor='rm'); d.rounded_rectangle([1080, 840, 1560, 950], 18, fill='#1f4fe0'); d.text((1320, 895), 'Take payment', font=F(38), fill='white', anchor='mm'); im.save(f'{out}/pos.png')
    im = Image.new('RGB', (1600, 900), '#e9edf3'); d = ImageDraw.Draw(im); d.rectangle([0, 0, 1600, 70], fill='#22304a'); d.text((34, 35), 'Visitor desk', font=F(32), fill='white', anchor='lm'); d.text((1566, 35), 'Friday 9:41', font=F(28), fill='#b9c4d8', anchor='rm'); d.rectangle([0, 70, 250, 900], fill='#f7f9fb')
    for i, t in enumerate(('Today', 'Expected', 'Checked in', 'Deliveries', 'Directory')): d.text((34, 126+i*62), t, font=F(27), fill='#22304a' if i else '#1f4fe0', anchor='lm')
    d.text((290, 126), 'Expected today', font=F(42), fill='#14171f', anchor='lm')
    who = (('Dana Whitlock', 'Harbor & Vine', 'M. Ortega, 14'), ('Theo Marsh', 'Lindqvist Studio', 'P. Chen, 9'), ('Priya Raman', 'Northline Legal', 'A. Brandt, 22'), ('Owen Castellano', 'Beacon Audit', 'S. Kaur, 17'), ('June Abara', 'Fulcrum Design', 'P. Chen, 9'), ('Marcus Feld', 'Tidewater Bank', 'L. Novak, 31'), ('Ines Duarte', 'Corliss Press', 'A. Brandt, 22'), ('Wes Halloran', 'Granary Foods', 'M. Ortega, 14'), ('Ruth Sandoval', 'Pell & Gray', 'S. Kaur, 17')); d.text((1560, 126), '9 visitors', font=F(26), fill='#66728a', anchor='rm')
    for i, (a_, b_, c_) in enumerate(who): y = 190+i*74; d.rounded_rectangle([290, y, 1560, y+62], 10, fill='white' if i != 3 else '#e3ebff'); d.ellipse([306, y+10, 348, y+52], fill=cs[i]); d.text((327, y+31), ''.join(q[0] for q in a_.split()), font=F(18), fill='white', anchor='mm'); d.text((370, y+31), a_, font=F(26), fill='#1d2536', anchor='lm'); d.text((690, y+31), b_, font=F(24), fill='#66728a', anchor='lm'); d.text((960, y+31), c_, font=F(24), fill='#66728a', anchor='lm'); d.text((1260, y+31), f'{9+i//2}:{(i % 2)*30:02d}', font=F(26), fill='#1d2536', anchor='mm'); d.rounded_rectangle([1370, y+12, 1540, y+50], 19, fill='#cfeed8' if i < 3 else '#dfe5ee'); d.text((1455, y+31), 'Here' if i < 3 else 'Expected', font=F(22), fill='#1e6b3a' if i < 3 else '#4a566e', anchor='mm')
    im.save(f'{out}/desk_screen.png')
def rlabel():
    S = 1400; im = Image.new('RGB', (S, S), '#c9502f'); d = ImageDraw.Draw(im); d.ellipse([20, 20, S-20, S-20], outline='#f3e3c4', width=8); d.rectangle([0, S*.5, S, S], fill='#f1dfbd'); d.ellipse([20, 20, S-20, S-20], outline='#8d3a22', width=6); d.text((S/2, S*.24), 'SIDE B', font=F(150, 'SemiBold'), fill='#f8ecd2', anchor='mm'); d.text((S/2, S*.345), 'STEREO   33 1/3 RPM', font=F(44), fill='#f8ecd2', anchor='mm'); d.text((S*.13, S*.5+50), 'SB-1184', font=F(40), fill='#5b2717', anchor='lm'); d.text((S*.87, S*.5+50), 'SIDE TWO', font=F(40), fill='#5b2717', anchor='rm')
    for i, t in enumerate(('1. Slow Tide  4:12', '2. North Room  3:47', '3. Copper Wire  5:03', '4. Even Keel  4:31')): d.text((S/2, S*.66+i*62), t, font=F(46), fill='#3c1a10', anchor='mm')
    im.save(f'{out}/record_label.png')
def wear(im):      # ring wear from the disc, rubbed edges and corners, a few creases: different on each of the 36 covers
    a = np.asarray(im.convert('RGB')).astype(float); S = a.shape[0]//6; yy, xx = np.mgrid[0:S, 0:S]/S-.5; R = np.random.default_rng(77); rr = np.hypot(xx, yy)
    def nz(n, sd): g = np.random.default_rng(sd).random((n, n)); return np.asarray(Image.fromarray((g*255).astype('uint8')).resize((S, S), Image.BICUBIC)).astype(float)/255
    for j in range(6):
        for i in range(6):
            sd = j*6+i; k = R.uniform(.25, 1); f = nz(90, sd)*.55+nz(260, sd+50)*.45; big = nz(5, sd+90); ring = np.exp(-((rr-.462-.004*R.random())/.0045)**2)*sm(f*.6+big*.6, .55, .85)*.55; ed = .5-np.maximum(np.abs(xx), np.abs(yy)); cor = np.hypot(.5-np.abs(xx), .5-np.abs(yy)); w = np.maximum(ring, sm(f, .30, .55)*np.exp(-ed/.0045)*.8); w = np.maximum(w, sm(f, .25, .5)*np.exp(-cor/.016)); w = np.clip(w*k, 0, 1)[..., None]
            q = a[j*S:(j+1)*S, i*S:(i+1)*S]; q[:] = q*(1-w)+np.array([222, 212, 194])*w*.9+q*w*.1
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def sleeves():
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'textures.py')).read(); a = src.index("S = 1536//6"); b = src.index("at.save(f'{out}/sleeves.webp'"); c = src[a:b].replace('1536//6', '768').replace('j*8', 'j*W/64').replace('j*6,', 'j*W*.0117,').replace('j*6]', 'j*W*.0117]').replace('width=5', 'width=int(W*.01)')
    c = c.replace("    at.paste(", "    d.text((W*.06, W*.135), 'SIDE B RECORDS', font=F(int(W*.024)), fill=p[1] if kind != 8 else p[3], anchor='lm'); d.text((W*.94, W*.135), f'SB-{1100+i*7}   STEREO', font=F(int(W*.024)), fill=p[1] if kind != 8 else p[3], anchor='rm')\n    at.paste("); g = dict(Image=Image, ImageDraw=ImageDraw, ImageFont=ImageFont, np=np); exec(c, g); wear(g['at']).save(f'{out}/sleeves.png', compress_level=2)
J['sleeves'] = sleeves; J['meter'] = meter; J['screens'] = screens; J['label'] = rlabel
if only: [J[n]() for n in only]
else:
    from multiprocessing import Pool
    import subprocess
    ps = [subprocess.Popen([sys.executable, __file__, out, n]) for n in []]
    for n in J: J[n](); print(n, flush=True)
