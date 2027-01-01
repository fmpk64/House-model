"""Paints every tileable texture for the demo spaces (original, no downloads). python textures.py <outdir>"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)
N = 1024
def noise(beta=2.0, sx=1.0, sy=1.0, lo=0, n=N, seed=None):
    """periodic spectral noise; sx/sy > 1 stretches the features along that axis"""
    r = np.random.default_rng(seed) if seed is not None else rng
    fy = np.fft.fftfreq(n)[:, None]*n*sy; fx = np.fft.fftfreq(n)[None]*n*sx
    f = np.sqrt(fx*fx+fy*fy); f[0, 0] = 1
    a = f**(-beta/2); a[f < lo] = 0; a[0, 0] = 0
    z = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))*a).real
    return (z-z.mean())/z.std()
def sm(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mix(a, b, t): return np.asarray(a)*(1-t[..., None])+np.asarray(b)*t[..., None]
def srgb(h): return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], float)/255
HALF = {'fabric','fabric_n','walnut_n','oak_n','plaster_n','limestone_n','rug_n','leather_n','brushed_n','brushed_r','concrete_r','terrazzo_r','perf'}   # soft maps: 512 is plenty
def save(name, a, q=88):
    a = np.clip(a*255+0.5, 0, 255).astype('uint8'); (lambda i: i.resize((512, 512), Image.BOX) if name in HALF else i)(Image.fromarray(a).convert('RGB')).save(f'{out}/{name}.webp', quality=q, method=6)
def normal(name, h, k, q=90):
    dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); save(name, n*.5+.5, q)
def rough(name, r): save(name, np.dstack([r*0+1, r, r*0]), 85)
def sample(im, x, y):
    xi = np.floor(x).astype(int); yi = np.floor(y).astype(int); fx = x-xi; fy = y-yi
    g = lambda a, b: im[a % N, b % N]
    return (g(yi, xi)*(1-fx)+g(yi, xi+1)*fx)*(1-fy)+(g(yi+1, xi)*(1-fx)+g(yi+1, xi+1)*fx)*fy
Y, X = np.mgrid[0:N, 0:N].astype(float)

def wood(name, lo, mid, hi, planks=4, rings=9, ray=.35):
    """grain runs along V (vertical). planks: veneer leaves across the tile"""
    col = np.zeros((N, N, 3)); H = np.zeros((N, N)); w = N//planks
    for p in range(planks):
        big = noise(3.2, 1, 7, seed=100+p+hash(name) % 1 )            # slow wander
        warp = noise(2.6, 1, 5, seed=200+p)
        u = X/N*rings+warp*.55+big*.55
        ring = .5+.5*np.sin(2*np.pi*u); ring = ring**1.7
        fine = noise(1.1, 1, 40, seed=300+p); pore = sm(noise(.5, 1, 26, seed=400+p), 1.35, 2.3)
        t = np.clip(.5+.2*(ring-.4)*2+.13*fine+.16*big*.6, 0, 1)
        c = np.where((t < .5)[..., None], mix(srgb(lo), srgb(mid), t*2), mix(srgb(mid), srgb(hi), t*2-1))
        c = c*(1-.38*pore[..., None])*(1+(.06*((p*37 % 5)-2)/2))
        s = slice(p*w, (p+1)*w); col[:, s] = c[:, s]; H[:, s] = (fine*.25-pore*1.3+ring*.2)[:, s]
    save(name, col); normal(name+'_n', H, .35)
wood('walnut', '3a2113', '6a4127', '936341', 4, 7)
wood('oak', '8e5b33', 'b57a48', 'd09a66', 4, 9)      # warm cedar/oak for slats and backlit panels

# polished concrete
a = noise(2.8, seed=1); b = noise(1.7, seed=2); c = noise(.6, seed=3)
agg = sm(noise(1.0, lo=40, seed=4), 1.5, 2.3)
v = .45+.026*a+.014*b+.012*c
crack = 1-sm(np.abs(noise(2.4, seed=5)), 0, .012)
con = np.dstack([v*1.0, v*.985, v*.955]); con *= (1-.10*agg-.12*crack*sm(a, .2, 1.2))[..., None]
save('concrete', con); rough('concrete_r', np.clip(.27+.06*a+.045*b+.02*c+.1*agg, .1, .7))
# plaster wall: trowel texture, almost flat
t = noise(2.4, 1, 1.6, seed=6); save('plaster', np.dstack([.80+.014*t, .785+.014*t, .755+.014*t])); normal('plaster_n', noise(2.1, seed=8), .22)
# honed limestone
a = noise(2.6, 3.2, 1, seed=9); b = noise(1.5, 2, 1, seed=10); pit = sm(noise(.8, lo=30, seed=11), 1.9, 2.7)
v = .70+.035*a+.018*b
lim = np.dstack([v*1.02, v*.965, v*.875])*(1-.16*pit)[..., None]; save('limestone', lim); normal('limestone_n', -pit*1.2+b*.12, .3)
# lobby floor: light grey terrazzo-like stone
a = noise(2.5, seed=12); im = np.ones((N, N, 3))*np.dstack([.60+.02*a, .595+.02*a, .58+.02*a])
for lo_, col, th in ((26, 'd8d4cb', 1.15), (34, '77746f', 1.45), (30, 'a59a89', 1.35), (60, '4c4a48', 1.9)):
    m = sm(noise(1.2, lo=lo_, seed=lo_), th, th+.18); im = im*(1-m[..., None]*.8)+srgb(col)*m[..., None]*.8
save('terrazzo', im); rough('terrazzo_r', np.clip(.17+.035*a+.02*noise(1.5, seed=14), .06, .5))
# dark veined stone (counter, tables)
a = noise(2.4, seed=15); vein = 1-sm(np.abs(noise(2.7, 1.6, 1, seed=16)+.25*noise(1.8, seed=17)), 0, .045); thin = 1-sm(np.abs(noise(2.3, 1, 1.5, seed=18)), 0, .02)
v = .075+.012*a; st = np.dstack([v, v*1.0, v*1.03])+((vein*.30*sm(a, -.6, 1)+thin*.10)[..., None]*np.array([1, .95, .86])); save('darkstone', st)
# woven fabric: real over/under weave, 512 repeats small
k = 64; wx = np.sin(2*np.pi*X/N*k); wy = np.sin(2*np.pi*Y/N*k); chk = np.sign(wx*wy)
over = (np.abs(wx)**.6)*(chk > 0)+(np.abs(wy)**.6)*(chk <= 0); yarn = noise(1.0, 1, 14, seed=20)*(chk > 0)+noise(1.0, 14, 1, seed=21)*(chk <= 0)
g = .64+.20*over+.07*yarn; save('fabric', np.dstack([g, g, g*.99]), 82); normal('fabric_n', over+.15*yarn, 1.1, 82)
# rug: mottled, distressed pile
a = noise(2.3, 1, 1.4, seed=22); b = noise(1.3, seed=23); c = noise(.3, seed=24)
v = .40+.075*a+.05*b+.05*c; save('rug', np.dstack([v*.98, v, v*1.03]), 84); normal('rug_n', c+.6*b, .5, 80)
# leather
cell = noise(1.0, lo=22, seed=25); cr = sm(np.abs(cell), 0, .5); a = noise(2.4, seed=26)
v = .86+.05*a; save('leather', np.dstack([v, v, v])*(.86+.14*cr)[..., None], 84); normal('leather_n', cr, .55, 84)
# brushed metal: normal + roughness (streaks along U)
s = noise(.8, 60, 1, seed=27); normal('brushed_n', s, .10, 88); rough('brushed_r', np.clip(.33+.06*s, .1, .8))
# black speaker cone / perforated
d = np.hypot(((X*40/N) % 1)-.5, ((Y*40/N+.5*(np.floor(X*40/N) % 2)) % 1)-.5); hole = 1-sm(d, .24, .32)
save('perf', np.dstack([1-hole*.93]*3)); 
# leaf
leaf = np.zeros((256, 256, 3)); yy, xx = np.mgrid[0:256, 0:256]/255.; mid = np.abs(xx-.5); ve = np.abs(((yy+mid*.9)*9) % 1-.5)
g = .9+.2*sm(ve, .42, .5)*(mid > .02)+.35*(1-sm(mid, .0, .025)); save('leaf', np.dstack([g*.17, g*.30, g*.12]))

# invented record sleeves, 6x6 atlas
S = 1536//6; at = Image.new('RGB', (S*6, S*6)); import random; R = random.Random(11)
pal = [('f2e8d5', 'd1495b', '2e4057', 'edae49'), ('101820', 'f2aa4c', 'e5e1d8', '9a4c2c'), ('e8e4da', '1b1b1e', '96031a', 'faa916'), ('0b3954', 'bfd7ea', 'ff6663', 'e0ff4f'),
       ('efe6dd', '606c38', '283618', 'dda15e'), ('2b2d42', '8d99ae', 'edf2f4', 'ef233c'), ('fefae0', 'bc6c25', '264653', '2a9d8f'), ('17141d', '6d597a', 'b56576', 'eaac8b')]
T = ['SLOW TIDE', 'NORTH ROOM', 'PAPER MOONS', 'AFTER HOURS', 'LOW SUN', 'COPPER WIRE', 'GLASS CITY', 'EVEN KEEL', 'TWO LAMPS', 'HOLLOW PINE', 'BLUE FREIGHT', 'STILL LIFE', 'NIGHT BUS', 'SOFT MACHINE SHOP', 'OPEN WATER', 'LONG DIVISION', 'FIELD NOTES', 'VELVET ROPE']
F = lambda s, b=True: ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf', s)
for i in range(36):
    p = ['#'+c for c in R.choice(pal)]; c = Image.new('RGB', (S*2, S*2), p[0]); d = ImageDraw.Draw(c); W = S*2; kind = i % 9
    if kind == 0:
        for r in range(9, 0, -1): q = r*W*.045; d.ellipse([W*.5-q, W*.55-q, W*.5+q, W*.55+q], fill=p[1+r % 3])
    elif kind == 1:
        for j in range(14): d.rectangle([0, W*.25+j*W*.05, W, W*.25+j*W*.05+W*.004*(j+1)], fill=p[1])
        d.ellipse([W*.3, W*.2, W*.7, W*.6], fill=p[3])
    elif kind == 2:
        for a_ in range(4):
            for b_ in range(4): x, y = a_*W/4, b_*W/4; d.pieslice([x, y, x+W/2, y+W/2], 180, 270, fill=p[1+R.randrange(3)])
    elif kind == 3: d.polygon([(0, W), (W*.35, W*.35), (W*.6, W*.7), (W*.8, W*.45), (W, W*.8), (W, W)], fill=p[1]); d.ellipse([W*.62, W*.14, W*.82, W*.34], fill=p[3])
    elif kind == 4:
        for j in range(40): h = W*.5*abs(np.sin(j*.37)*np.cos(j*.11))+6; d.rectangle([W*.1+j*W*.02, W*.55-h/2, W*.1+j*W*.02+W*.01, W*.55+h/2], fill=p[1+j % 3])
    elif kind == 5: d.rectangle([W*.12, W*.2, W*.55, W*.88], fill=p[1]); d.rectangle([W*.45, W*.35, W*.88, W*.72], fill=p[2]); d.rectangle([W*.45, W*.35, W*.55, W*.72], fill=p[3])
    elif kind == 6:
        for j in range(22): d.arc([W*.1+j*8, W*.2+j*6, W*.9-j*8, W*.95-j*6], 180, 360, fill=p[1+j % 2], width=5)
    elif kind == 7:
        for j in range(110): x, y, r = R.random()*W, W*.2+R.random()*W*.8, R.random()**3*W*.07; d.ellipse([x-r, y-r, x+r, y+r], fill=p[1+R.randrange(3)])
    else: d.rectangle([0, W*.5, W, W], fill=p[2]); d.ellipse([W*.25, W*.25, W*.75, W*.75], fill=p[1]); d.rectangle([0, W*.5, W, W*.52], fill=p[3])
    d.text((W*.06, W*.045), T[i % 18], font=F(int(W*.065)), fill=p[1] if kind != 8 else p[3])
    at.paste(c.resize((S, S), Image.LANCZOS), ((i % 6)*S, (i//6)*S))
at.save(f'{out}/sleeves.webp', quality=86, method=6)

# street / city facade, used unlit outside the glass: day colours and lit windows on separate maps
def facade(name, cols, rows, wall, glass, lit, shop=False):
    W, H = 1024, 1024; d1 = Image.new('RGB', (W, H), wall); n1 = Image.new('RGB', (W, H), '#050608'); a_, b_ = ImageDraw.Draw(d1), ImageDraw.Draw(n1); R = random.Random(5); cw, rh = W/cols, H/rows
    for i in range(cols):
        for j in range(rows):
            x0, y0, x1, y1 = i*cw+cw*.13, j*rh+rh*.14, (i+1)*cw-cw*.13, (j+1)*rh-rh*.16
            if shop and j == rows-1: x0, x1, y0 = i*cw+cw*.05, (i+1)*cw-cw*.05, j*rh+rh*.05; y1 = H
            q = R.uniform(.75, 1.2); g = tuple(int(c*q) for c in glass); a_.rectangle([x0, y0, x1, y1], fill=g)
            a_.polygon([(x0, y1), (x0, y0), (x0+(x1-x0)*R.uniform(.3, .9), y0)], fill=tuple(min(255, int(c*1.25)) for c in g))
            a_.line([((x0+x1)/2, y0), ((x0+x1)/2, y1)], fill=wall, width=3); a_.rectangle([x0-4, y1, x1+4, y1+5], fill='#c9c4ba')
            if R.random() < lit or (shop and j == rows-1):
                w = R.choice([(255, 196, 120), (255, 214, 160), (235, 225, 205)]); k = R.uniform(.35, 1); b_.rectangle([x0, y0, x1, y1], fill=tuple(int(c*k) for c in w))
                b_.rectangle([x0, y0+(y1-y0)*.62, x0+(x1-x0)*R.uniform(.2, .8), y1], fill=tuple(int(c*k*.35) for c in w)); b_.line([((x0+x1)/2, y0), ((x0+x1)/2, y1)], fill='#0a0a0a', width=3)
    d1.filter(ImageFilter.GaussianBlur(1.6)).resize((512, 512)).save(f'{out}/{name}_day.webp', quality=82); n1.filter(ImageFilter.GaussianBlur(1.8)).resize((512, 512)).save(f'{out}/{name}_night.webp', quality=82)
facade('street', 7, 5, '#8a6f60', (92, 112, 128), .45, True)
facade('masonry', 9, 10, '#b3a898', (70, 84, 94), .3)
facade('tower', 12, 16, '#9aa1a6', (112, 140, 158), .4)
