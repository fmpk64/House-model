"""Painted textures for the home theater (original, no downloads). python textures_theater.py [name,name] -> ../tex/th_*.webp"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE+'/../tex'; FD = HERE+'/fonts/'; N = 1024; fy = np.fft.fftfreq(N)[:, None]*N; fx = np.fft.fftfreq(N)[None]*N; Y, X = np.mgrid[0:N, 0:N]/N
def noise(b, sx=1., sy=1., lo=0, hi=1e9, seed=0):
    f = np.sqrt((fx*sx)**2+(fy*sy)**2); f[0, 0] = 1; a = f**(-b/2); a[(f < lo) | (f > hi)] = 0; a[0, 0] = 0; z = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((N, N)))*a).real; return (z-z.mean())/z.std()
def sm(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def hx(h): return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], float)/255
def ramp(t, cols): t = np.clip(t, 0, 1)*(len(cols)-1); i = np.minimum(t.astype(int), len(cols)-2); f = (t-i)[..., None]; c = np.array([hx(q) for q in cols]); return c[i]*(1-f)+c[i+1]*f
def sv(n, a, q=88): Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('uint8')).convert('RGB').save(f'{OUT}/th_{n}.webp', quality=q, method=6)
def nrm(n, h, k, q=90): dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k; v = np.dstack([-dx, dy, np.ones_like(h)]); v /= np.linalg.norm(v, axis=2, keepdims=True); sv(n+'_n', v*.5+.5, q)
F = lambda s, w='Medium': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/InterDisplay-{w}.otf', s)
FF = lambda s, f: ImageFont.truetype(FD+f+'.ttf', s)
def walnut():      # quarter-sawn walnut: tight straight grain, open pores, slow figure
    big = noise(3.2, 1, 11, seed=1); w2 = noise(2.2, 1, 14, seed=2); u = X*17+big*.55+w2*.10; ph = u % 1; late = sm(ph, .1, .9)*(1-sm(ph, .94, 1)); fine = noise(.9, 1, 60, lo=16, seed=3); fib = noise(.4, 1, 110, lo=90, seed=4); pore = sm(noise(.35, 1, 30, lo=70, seed=5), 1.5-.5*late, 2.5-.5*late); fig = noise(1.8, 2.2, .7, lo=2, hi=24, seed=6)
    t = .60-.26*late+.08*fine+.07*noise(2.6, 1, 5, seed=7)+.026*fig; c = ramp(t, ['281b13', '43301f', '5d4431', '775a42', '917054'])*(1-.05*np.clip(fib, -2, 2)[..., None])*(1-.42*pore[..., None]); sv('walnut', c, 90); nrm('walnut', fib*.10+fine*.12-pore*1.3-late*.15, .5); r = np.clip(.34+.04*noise(2, seed=8)+.22*pore+.03*fib, 0, 1); sv('walnut_r', np.dstack([r*0+1, r, r*0]))
def linen():       # slubby horizontal wall linen over a fine dark warp, with a metallic thread here and there
    K = 128; v = Y*K; iv = np.floor(v).astype(int); fv = v-iv-.5; R = np.random.default_rng(10); th = np.clip(.42+.16*noise(1.6, 14, 1, lo=2, seed=11)/2+(R.random(K)[iv]-.5)*.22, .18, .62); wft = np.sqrt(np.clip(1-(fv/th)**2, 0, 1)); u = X*K*1.0; iu = np.floor(u).astype(int); up = (iu+iv) % 2 == 0; fu = u-iu-.5; wrp = np.sqrt(np.clip(1-(fu/.34)**2, 0, 1)); h = np.where(up, np.maximum(wft, wrp*.55), np.maximum(wft*.72, wrp*.95))
    tone = R.random(K)[iv]; streak = noise(1.2, 24, 1, lo=4, seed=12); g = .50+.18*(tone-.5)+.055*streak+.26*(h-.6)+.03*noise(2.4, seed=13); metal = (R.random(K) > .93)[iv]*wft; c = np.dstack([g*1.0, g*.965, g*.915]); c = c*(1-.55*metal[..., None])+hx('b08a58')*.95*.55*metal[..., None]; sv('linen', c, 84); nrm('linen', h+.06*noise(.6, 6, 1, lo=80, seed=14), 2.6, 86)
def carpet():      # cut pile, deco fans in antique bronze on ink blue
    S = N//4; im = Image.new('L', (N*2, N*2), 0); d = ImageDraw.Draw(im); P = N*2/4; lw = 9
    for j in range(-1, 10):
        for i in range(-1, 6):
            cx = (i+(j % 2)*.5)*P; cy = N*2-j*P/2
            d.ellipse([cx-P/2, cy-P/2, cx+P/2, cy+P/2], fill=0, outline=255, width=lw)
            for k, q in ((.80, 5), (.60, 5), (.34, 12)): d.ellipse([cx-P/2*k, cy-P/2*k, cx+P/2*k, cy+P/2*k], outline=200 if k > .4 else 255, width=q)
            for a in np.linspace(np.pi, 2*np.pi, 13)[1:-1]: d.line([cx+np.cos(a)*P/2*.34, cy+np.sin(a)*P/2*.34, cx+np.cos(a)*P/2*.78, cy+np.sin(a)*P/2*.78], fill=170, width=4)
    m = np.asarray(im.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.1)), 'f4')/255; jit = noise(.4, lo=60, seed=20); xs = np.clip((X*N+noise(.8, lo=50, seed=21)*1.3).astype(int), 0, N-1); ys = np.clip((Y*N+noise(.8, lo=50, seed=22)*1.3).astype(int), 0, N-1); m = m[ys, xs]
    b = noise(2.2, seed=23); tuft = noise(.5, lo=90, hi=420, seed=24); g = (.80+.10*tuft+.06*b)[..., None]; c = (hx('1c2636')*(1-m[..., None]*.80)+hx('8c6c42')*m[..., None]*.80)*g*1.15; sv('carpet', c, 86); nrm('carpet', tuft+.35*noise(1.4, lo=12, hi=90, seed=25)+m*.9, 1.5, 84)
def plainpile(): b = noise(2.2, seed=26); tuft = noise(.5, lo=90, hi=420, seed=27); g = .78+.10*tuft+.07*b; sv('pile', np.dstack([g, g, g]), 82)
def rubber():
    R = np.random.default_rng(30); im = Image.new('RGB', (N, N), '#26282b'); d = ImageDraw.Draw(im)
    for _ in range(2600): x, y = R.random(2)*N; r = R.random()*3.4+1; c = ['#3c4046', '#4d535b', '#5c6b80', '#1b1c1e', '#6d7177'][R.integers(5)]; d.polygon([(x+r*np.cos(a)*R.uniform(.5, 1.3), y+r*np.sin(a)*R.uniform(.5, 1.3)) for a in np.linspace(0, 6, 6)], fill=c)
    sv('rubber', np.asarray(im, 'f4')/255*(1+.05*noise(1, lo=40, seed=31))[..., None])
def wool(): a = noise(1.2, 9, 1, lo=5, seed=40); b = noise(.8, 14, 2, lo=40, seed=41); g = .6+.10*a+.09*b; sv('wool', np.dstack([g*.86, g*.76, g*.56]), 80); nrm('wool', a*.8+b*.7, 1.2, 80)
def foil():
    u = np.abs((X*40) % 1-.5); v = np.abs((Y*40) % 1-.5); g = sm(u, .44, .5)+sm(v, .44, .5); cr = noise(1.5, lo=4, hi=120, seed=50); h = np.abs(cr)*.8+g*.5; sv('foil', np.dstack([.80+.03*cr]*3), 80); nrm('foil', h, 1.5, 84)
def suede(): a = noise(2.0, 1, 1.4, seed=55); f = noise(.6, lo=100, seed=56); g = .88+.035*a+.03*f; sv('suede', np.dstack([g, g, g]), 80)
# ---- pictures ----
def grad(w, h, cols): t = np.linspace(0, 1, h)[:, None].repeat(w, 1); return Image.fromarray((ramp(t, cols)*255).astype('uint8'))
def glowdot(im, x, y, r, c, k=1.): w, h = im.size; yy, xx = np.mgrid[0:h, 0:w]; g = np.exp(-((xx-x)**2+(yy-y)**2)/(2*r*r))[..., None]*k; return Image.fromarray(np.clip(np.asarray(im, 'f4')*(1-g*.0)+hx(c)*255*g, 0, 255).astype('uint8'))
def ridge(d, w, h, base, amp, seed, fill, n=90): R = np.random.default_rng(seed); k = np.arange(1, 14); ph = R.random(13)*6.28; am = amp/k**1.1; xs = np.linspace(0, w, n); ys = [base-sum(am*np.sin(k*x/w*3.0+ph)) for x in xs]; d.polygon([(0, h)]+list(zip(xs, ys))+[(w, h)], fill=fill)
def poster(i, w=480, h=720):
    """twelve invented films"""
    T = [('THE LONG TIDE', 'playfair-display-700', 'f6e7cf'), ('NINTH MERIDIAN', 'bebas-neue-400', 'ffffff'), ('SALT & AMBER', 'cormorant-garamond-600', 'f7d9a8'), ('GLASS HARBOR', 'josefin-sans-600', 'dff3ff'), ('NIGHT FREIGHT', 'bebas-neue-400', 'ffcf5a'), ('PAPER MOONS', 'abril-fatface-400', '2b2233'), ('THE QUIET ENGINE', 'josefin-sans-300', 'ffffff'), ('EAST OF NOWHERE', 'bebas-neue-400', 'fff1dc'), ('VESPER', 'cormorant-garamond-600', 'e9e2ff'), ('A HOUSE OF RAIN', 'playfair-display-700', 'e8f1f2'), ('COPPER CANYON', 'abril-fatface-400', 'ffe9cf'), ('ORBITAL', 'josefin-sans-300', 'ffffff')][i]
    R = np.random.default_rng(100+i)
    if i == 0: im = glowdot(grad(w, h, ['16233f', '5a4a6b', 'd9785a', 'f6b46a', '2d4560', '0d1c2e']), w*.5, h*.50, 60, 'ffe2a8'); d = ImageDraw.Draw(im); [d.line([w*.5-R.random()*120*(1+q/20), h*.56+q*9, w*.5+R.random()*120*(1+q/20), h*.56+q*9], fill='#ffc98a', width=2) for q in range(28)]; d.polygon([(330, 400), (352, 300), (372, 250), (392, 312), (420, 400)], fill='#14182a')
    elif i == 1: im = glowdot(grad(w, h, ['02040a', '0a1630', '12305a', '060a14']), w*.5, h*.42, 90, '4f8fe0', .8); d = ImageDraw.Draw(im); [d.point((R.random()*w, R.random()*h), fill='white') for _ in range(500)]; d.ellipse([90, 160, 390, 460], fill='#0b1426', outline='#9cc8ff', width=3); [d.arc([90+q*12, 160, 390-q*12, 460], 0, 360, fill='#1f4a86') for q in range(1, 12)]
    elif i == 2: im = glowdot(grad(w, h, ['3b1c0e', '8f4a1e', 'd98a3a', '5a2a12']), w*.4, h*.35, 120, 'ffd890', .7); d = ImageDraw.Draw(im); [ridge(d, w, h, 420+q*60, 50, 40+q, ['#a85d28', '#7a3d1a', '#4d2410', '#2a120a'][q]) for q in range(4)]
    elif i == 3: im = grad(w, h, ['0b2b3a', '1f6a7d', '7fc3c8', '123846']); d = ImageDraw.Draw(im); [d.rectangle([x, 430-hh, x+wd, 430], fill=c) for x, wd, hh, c in [(30+q*44, 38, int(R.integers(90, 280)), ['#0e3a4a', '#14505f', '#0a2c39'][q % 3]) for q in range(10)]]; d.rectangle([0, 430, w, h], fill='#0c3140'); [d.line([R.random()*w, 440+q*7, R.random()*w, 440+q*7], fill='#3f8f9c', width=2) for q in range(36)]
    elif i == 4: im = grad(w, h, ['05070c', '141a26', '241f22', '080808']); d = ImageDraw.Draw(im); [d.polygon([(w/2-8-q*.2, 330), (w/2+8+q*.2, 330), (w/2+q*2, h), (w/2+q*2-14, h)], fill='#3a3f48') for q in (-90, 90)]; im = glowdot(glowdot(im, w*.5, 318, 34, 'fff1c0', 1.2), w*.5, 318, 120, 'd08a2a', .7); d = ImageDraw.Draw(im)
    elif i == 5: im = grad(w, h, ['f2dcc8', 'e9b9a8', 'c98a98']); d = ImageDraw.Draw(im); [d.ellipse([x-r, y-r, x+r, y+r], fill=c) for x, y, r, c in ((240, 260, 130, '#fbf1e4'), (160, 400, 74, '#f6d9b8'), (340, 420, 92, '#e8a98e'))]; d.ellipse([190, 170, 360, 340], fill='#eec7b2')
    elif i == 6: im = grad(w, h, ['101114', '2b2e33', '15161a']); d = ImageDraw.Draw(im); [d.ellipse([240-r, 300-r, 240+r, 300+r], outline='#c9ccd2' if r % 40 else '#d65a31', width=2) for r in range(20, 200, 10)]
    elif i == 7: im = glowdot(grad(w, h, ['4a1f3d', 'b0413e', 'f08a4b', 'f7c96b', '3a1a2a']), 130, 300, 50, 'fff0c8'); d = ImageDraw.Draw(im); ridge(d, w, h, 470, 26, 7, '#2a1226'); d.line([300, 480, 300, 330], fill='#1a0c18', width=5); d.line([262, 352, 338, 352], fill='#1a0c18', width=4)
    elif i == 8: im = grad(w, h, ['0c0818', '2a1a4a', '6a4a92', '1a1030']); im = glowdot(im, 330, 180, 46, 'fff6e0'); d = ImageDraw.Draw(im); [ridge(d, w, h, 440+q*50, 34, 60+q, ['#3a2766', '#271a48', '#140c28'][q]) for q in range(3)]
    elif i == 9: im = grad(w, h, ['243038', '4d626b', '8ba0a3', '1c262b']); d = ImageDraw.Draw(im); d.polygon([(110, 360), (240, 250), (370, 360), (370, 500), (110, 500)], fill='#1a2226'); d.rectangle([215, 400, 265, 500], fill='#ffcf7a'); d.rectangle([150, 390, 190, 430], fill='#ffcf7a'); [(lambda x, y: d.line([x, y, x-8, y+34], fill='#b9c9cc'))(R.random()*w, R.random()*h) for _ in range(260)]
    elif i == 10: im = grad(w, h, ['5fa8b8', 'cfe3d8', 'f0c48a']); d = ImageDraw.Draw(im); [ridge(d, w, h, 300+q*80, 60, 80+q, ['#d98a54', '#b8602f', '#8a3f1e', '#5a2612'][q], 14) for q in range(4)]
    else: im = glowdot(grad(w, h, ['000000', '07090f', '10131c']), 240, 700, 260, '2f7fd6', .8); d = ImageDraw.Draw(im); d.ellipse([-120, 520, 600, 1240], fill='#0a1c34', outline='#8fd0ff', width=3); d.ellipse([215, 250, 265, 300], outline='white', width=4); d.line([180, 275, 300, 275], fill='white', width=3)
    a = np.asarray(im, 'f4')*(1+.03*np.random.default_rng(i).standard_normal((h, w, 1))); yy = np.linspace(0, 1, h)[:, None, None]; a = a*(1-.35*sm(yy, .72, 1)); im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); s = 86
    while d.textlength(T[0], font=FF(s, T[1])) > w-56: s -= 2
    d.text((w/2, h-118), T[0], font=FF(s, T[1]), fill='#'+T[2], anchor='mm'); cr = ['MARA LINDQVIST   THEO ABARA', 'A FILM BY JUNE CASTELLANO', 'DIRECTED BY OWEN RAMAN', 'WRITTEN BY INES WHITLOCK']; d.text((w/2, h-52), cr[i % 4], font=F(17), fill='#'+T[2], anchor='mm'); d.text((w/2, 34), ['FROM THE NOVEL', 'THIS WINTER', 'A LOVE STORY', 'BASED ON TRUE EVENTS'][i % 4], font=F(15), fill='#'+T[2], anchor='mm'); return im
def menu():
    W, H = 2048, 858; im = grad(W, H, ['0a0d14', '10151f', '090b10']).convert('RGB'); d = ImageDraw.Draw(im); pw, ph = 196, 294; x0, y0, g = 60, 118, 20
    d.text((60, 62), 'Collection', font=F(40), fill='#f3efe6', anchor='lm'); [d.text((330+q*190, 64), t, font=F(25), fill='#f3efe6' if not q else '#8b93a3', anchor='lm') for q, t in enumerate(('All films', 'Recent', 'Concerts', 'Family', 'Scenes'))]; d.text((W-60, 62), '7:42 PM', font=F(27), fill='#c8ccd6', anchor='rm'); order = [1, 5, 2, 8, 3, 0, 4, 7, 9, 10, 6, 11, 0, 2, 9, 5, 7, 1]
    for k in range(18):
        x = x0+(k % 9)*(pw+g); y = y0+(k//9)*(ph+g+6); p = poster(order[k]).resize((pw, ph), Image.LANCZOS)
        if k == 5: continue
        im.paste(p, (x, y))
    x = x0+5*(pw+g); big = poster(0).resize((236, 354), Image.LANCZOS); d.rectangle([x-26, y0-36, x+216, y0+324], fill='#e6b566'); im.paste(big, (x-20, y0-30)); by = 772
    d.text((60, by), 'The Long Tide', font=FF(44, 'playfair-display-700'), fill='#f3efe6', anchor='lm'); d.text((388, by+4), '2 h 11 min    2.39:1    4K HDR    9.4.6 immersive audio', font=F(25), fill='#aab1bf', anchor='lm'); d.rounded_rectangle([W-330, by-32, W-60, by+32], 10, fill='#e6b566'); d.text((W-195, by), 'Play film', font=F(28, 'SemiBold'), fill='#1a140a', anchor='mm'); im.save(f'{OUT}/th_menu.webp', quality=90, method=6)
def chart():
    W, H = 2048, 858; im = Image.new('RGB', (W, H), '#1b1b1b'); d = ImageDraw.Draw(im); [d.line([x, 0, x, H], fill='#5c5c5c', width=2) for x in range(64, W, 96)]; [d.line([0, y, W, y], fill='#5c5c5c', width=2) for y in range(45, H, 96)]; d.ellipse([W/2-410, H/2-410, W/2+410, H/2+410], outline='#e8e8e8', width=4)
    for i, c in enumerate(('c0c0c0', 'c0c000', '00c0c0', '00c000', 'c000c0', 'c00000', '0000c0')): d.rectangle([W/2-336+i*96, 190, W/2-240+i*96, 380], fill='#'+c)
    for i in range(11): v = int(255*i/10); d.rectangle([W/2-352+i*64, 400, W/2-288+i*64, 500], fill=(v, v, v))
    for q, sp in enumerate((16, 8, 4, 2)): [d.line([W/2-330+q*170+x, 520, W/2-330+q*170+x, 620], fill='white', width=max(1, sp//2)) for x in range(0, 150, sp)]
    d.text((W/2, 690), 'SCREEN 1   2.39:1   D65', font=F(36), fill='white', anchor='mm'); [d.polygon([(a, H/2), (a+s*70, H/2-36), (a+s*70, H/2+36)], fill='white') for a, s in ((0, 1), (W, -1))]; d.rectangle([2, 2, W-3, H-3], outline='white', width=4); im.save(f'{OUT}/th_chart.webp', quality=90, method=6)
def posters():
    im = Image.new('RGB', (1440, 720)); [im.paste(poster(k), (j*480, 0)) for j, k in enumerate((0, 8, 4))]; im.save(f'{OUT}/th_posters.webp', quality=88, method=6)
def gear():
    """display windows for the equipment racks: 4 x 8 cells of 512 x 128"""
    W, H = 2048, 1024; im = Image.new('RGB', (W, H), '#000'); d = ImageDraw.Draw(im); cy, am, wh, gr, rd = '#7fd8ff', '#ffb04a', '#e9eef5', '#5df08a', '#ff5a4a'
    def cell(i): x, y = i % 4*512, i//4*128; d.rectangle([x, y, x+511, y+127], fill='#05070a'); return x, y
    x, y = cell(0); d.text((x+24, y+40), 'THE LONG TIDE', font=F(34), fill=wh, anchor='lm'); d.text((x+24, y+88), '9.4.6   48 kHz / 24 bit', font=F(26), fill=cy, anchor='lm'); d.text((x+488, y+64), '-18.5', font=F(64), fill=wh, anchor='rm')
    R = np.random.default_rng(3)
    x, y = cell(1); [d.rectangle([x+16+q*25, y+110-k*9, x+34+q*25, y+116-k*9], fill=gr if k < 7 else am if k < 9 else rd) for q in range(19) for k in range(int(R.integers(3, 11)))]
    x, y = cell(2); [d.text((x+30+q*160, y+40), a, font=F(24), fill='#8b93a3', anchor='lm') or d.text((x+30+q*160, y+84), b, font=F(44), fill=am, anchor='lm') for q, (a, b) in enumerate((('VOLTS', '121.4'), ('AMPS', '8.7'), ('WATTS', '1056')))]
    x, y = cell(3); d.text((x+24, y+34), 'CH 1-16  PROTECT OFF', font=F(25), fill=cy, anchor='lm'); [d.rectangle([x+24+q*29, y+60, x+46+q*29, y+112], outline='#24506a', width=2) or d.rectangle([x+27+q*29, y+112-int(R.integers(8, 46)), x+43+q*29, y+110], fill=cy) for q in range(16)]
    x, y = cell(4); d.text((x+24, y+44), 'SUPPLY 64 F', font=F(38), fill=cy, anchor='lm'); d.text((x+24, y+92), 'RETURN 73 F   FAN 1/5', font=F(28), fill=wh, anchor='lm')
    x, y = cell(5); d.text((x+256, y+64), '72', font=F(104), fill=wh, anchor='mm'); d.text((x+350, y+40), 'F', font=F(38), fill=wh, anchor='mm')
    x, y = cell(6); d.text((x+24, y+40), 'LIBRARY 1,284 FILMS', font=F(32), fill=wh, anchor='lm'); d.rectangle([x+24, y+76, x+488, y+96], fill='#1c2530'); d.rectangle([x+24, y+76, x+372, y+96], fill='#e6b566')
    x, y = cell(7); d.text((x+24, y+44), '18.0 Gb/s  4K HDR', font=F(36), fill=gr, anchor='lm'); d.text((x+24, y+92), 'IN 2  >  OUT 1', font=F(28), fill=wh, anchor='lm')
    x, y = cell(18); d.text((x+24, y+34), 'ROOM EQ  23 SPEAKERS', font=F(25), fill=cy, anchor='lm'); d.line([(x+24+q*4, y+84+int(13*math.sin(q*.21)*math.exp(-q*.02)+5*math.sin(q*.09)+(22*(1-q/9) if q < 9 else 0))) for q in range(117)], fill=gr, width=3); [d.line([x+24+q*58, y+58, x+24+q*58, y+114], fill='#1a2733') for q in range(9)]
    x, y = cell(19); d.text((x+24, y+40), 'SCENE  WELCOME', font=F(36), fill=wh, anchor='lm'); d.text((x+24, y+90), '24 CIRCUITS   0 FAULTS', font=F(27), fill=am, anchor='lm')
    x, y = cell(22); d.text((x+24, y+40), 'ARRAY 84 TB', font=F(38), fill=wh, anchor='lm'); d.text((x+24, y+90), '20 DRIVES   ALL HEALTHY', font=F(27), fill=gr, anchor='lm')
    # lower half: control screen for the remote, lighting keypad, and the framed drawing
    px = Image.new('RGB', (1024, 768), '#0d1016'); q = ImageDraw.Draw(px); q.text((48, 64), 'Theater', font=F(50, 'SemiBold'), fill=wh, anchor='lm'); q.text((976, 64), '7:42', font=F(40), fill='#9aa3b2', anchor='rm')
    for k, (t, c) in enumerate((('Welcome', '#c98a3c'), ('Feature film', '#22324c'), ('Intermission', '#7a4a2a'), ('After dark', '#4a2a78'), ('Stars', '#1c2f5a'), ('House lights', '#8a8272'))): X0 = 48+(k % 3)*316; Y0 = 130+(k//3)*190; q.rounded_rectangle([X0, Y0, X0+296, Y0+170], 22, fill=c); q.text((X0+24, Y0+130), t, font=F(32), fill='white', anchor='lm')
    for k, (t, v) in enumerate((('Cove', .8), ('Floor', .45), ('Volume', .62))): Y0 = 560+k*66; q.text((48, Y0), t, font=F(30), fill='#c8ccd6', anchor='lm'); q.rounded_rectangle([220, Y0-8, 976, Y0+8], 8, fill='#232a36'); q.rounded_rectangle([220, Y0-8, 220+756*v, Y0+8], 8, fill='#e6b566'); q.ellipse([220+756*v-17, Y0-17, 220+756*v+17, Y0+17], fill='white')
    im.paste(px.resize((683, 512), Image.LANCZOS), (0, 512)); im.save(f'{OUT}/th_gear.webp', quality=90, method=6)
def drawing():
    """framed plan and section of this very room, from the same numbers theater.py uses"""
    W, H = 1400, 1000; im = Image.new('RGB', (W, H), '#1d3f6b'); d = ImageDraw.Draw(im); L = '#dfe9f5'; s = 74; ox, oy = 110, 100; r = lambda a, b, c, e, w=2, f=None: d.rectangle([ox+a*s, oy+b*s, ox+c*s, oy+e*s], outline=L, width=w, fill=f); [d.line([x, 0, x, H], fill='#264b7a') for x in range(0, W, 25)]; [d.line([0, y, W, y], fill='#264b7a') for y in range(0, H, 25)]
    r(-.2, -.2, 7.6, 11.1, 3); r(0, 0, 7.4, 10.9, 3); r(7.6, 8.0, 10.2, 10.9, 3); r(0, 0, 7.4, 1.3); r(1.37, .42, 6.03, .5, 3, L); [d.line([ox, oy+y*s, ox+7.4*s, oy+y*s], fill=L, width=2) for y in (5.9, 8.3)]
    for yy in (4.1, 7.0): [d.rounded_rectangle([ox+(3.7+(i-1.5)*.98-.44)*s, oy+(yy-.5)*s, ox+(3.7+(i-1.5)*.98+.44)*s, oy+(yy+.5)*s], 9, outline=L, width=2) for i in range(4)]
    r(1.6, 8.36, 5.8, 8.86); [d.ellipse([ox+(2.2+i)*s-15, oy+9.25*s-15, ox+(2.2+i)*s+15, oy+9.25*s+15], outline=L, width=2) for i in range(4)]; [r(9.4, 8.55+i*.63, 10.1, 8.55+(i+1)*.63) for i in range(3)]; d.polygon([(ox+3.7*s, oy+10.7*s), (ox+1.37*s, oy+.5*s), (ox+6.03*s, oy+.5*s)], outline='#7fa3cf')
    X0 = 885; d.text((X0, 130), 'SCREENING ROOM', font=FF(42, 'josefin-sans-600'), fill=L, anchor='lm'); [d.text((X0, 200+i*34), t, font=F(23), fill=L, anchor='lm') for i, t in enumerate(('Plan at 1:50', 'Screen 4.66 m wide, 2.39:1', 'Seats: 4 + 4, bar 4', 'Risers 340 mm, two', 'Speakers 9.4.6', 'Supply: lined trunk, slot', 'diffusers under 1.5 m/s', 'Return: under the bar', 'Noise target NC 20'))]; d.rectangle([20, 20, W-20, H-20], outline=L, width=3); im.save(f'{OUT}/th_drawing.webp', quality=86, method=6)
def knit():       # chunky stockinette wool: columns of V stitches, twisted yarn, a little halo
    K, L = 22, 30; u = X*K; v = Y*L; fu = (u % 1)-.5; a = np.abs(fu); q = (v+a*1.05) % 1-.5; d = ((a-.25)/.265)**2+(q/.60)**2; h = np.sqrt(np.clip(1-d, 0, 1)); tw = np.sin((q*5.5+np.sign(fu)*(a-.25)*9)*2*np.pi)*.5+.5; fz = noise(.7, 1, 1, lo=60, seed=41); cellv = np.random.default_rng(7).random((L, K*2))[(np.floor(v+a*1.05).astype(int)) % L, np.floor(u*2).astype(int) % (K*2)]
    g = .60+.33*h+.05*tw*h+.045*fz+.06*(cellv-.5)+.03*noise(2.2, seed=42); g = np.clip(g, .12, 1.0); c = np.dstack([g, g*.985, g*.955]); sv('knit', c, 84); nrm('knit', h+.10*tw*h+.05*fz, 3.2, 86)
J = dict(knit=knit, walnut=walnut, linen=linen, carpet=carpet, pile=plainpile, rubber=rubber, wool=wool, foil=foil, suede=suede, menu=menu, chart=chart, posters=posters, gear=gear, drawing=drawing)
if __name__ == '__main__':
    for k in (sys.argv[1].split(',') if len(sys.argv) > 1 else J): J[k](); print(k, flush=True)
