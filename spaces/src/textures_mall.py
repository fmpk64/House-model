"""Painted textures for the mall outside Side B (original work, fictitious shops only). python textures_mall.py <outdir>"""
import sys, numpy as np
exec(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'textures.py')).read().split("\nwood('walnut'")[0])      # helpers only
from PIL import ImageFilter

# pale porcelain floor: 4 x 4 tiles of 0.6 m with soft veins and thin joints
g = N//4; a = noise(2.6, 1.4, 1, seed=51); b = noise(1.6, seed=52); ve = 1-sm(np.abs(noise(2.5, seed=53)), 0, .05)
col = np.zeros((N, N, 3)); r_ = np.random.default_rng(5)
for i in range(4):
    for j in range(4):
        ox, oy = r_.integers(0, N, 2); s = (slice(i*g, (i+1)*g), slice(j*g, (j+1)*g)); q = lambda z: np.roll(z, (ox, oy), (0, 1))[s]; t = .715+.016*q(a)+.012*q(b)+r_.uniform(-.022, .022)-.055*q(ve)
        col[s] = np.dstack([t*1.0, t*.972, t*.925])
d = np.minimum(np.minimum(X % g, g-X % g), np.minimum(Y % g, g-Y % g)); j = 1-sm(d, .8, 2.2); col *= (1-.45*j)[..., None]
save('malltile', col); rough('malltile_r', np.clip(.20+.03*a+.02*b+.5*j, .08, .9))
# lounge carpet: large soft swirls in greys
a = noise(5.2, seed=61); b = noise(5.2, seed=62); u = np.sin(a*3.1+np.sin(b*2.2)*1.3); k = sm(u, -.12, .12); fine = noise(.2, lo=120, seed=63); v = .27+.21*k+.018*fine; v2 = sm(np.sin(b*4+a*1.5), .55, .75)
c = np.dstack([v*1.0, v*.985, v*.97])*(1-.25*v2*(1-k))[..., None]; save('mallcarpet', c)
# 64 colours with a faint weave
P = ('efece5 d9d3c7 b9b1a3 8f887c 5f5a53 3a3734 211f1e f8f6f2 1d2638 2b3b57 46618a 7c98bb b6c8db 20343a 3f6468 86a6a4 3d4a34 66744f 98a37c c9ceb0 5a2a24 8c3b30 b9583f d98e6d '
     'efc7ab 7a4f2e a3744a c89c6c e4c79d f0dfc2 c9a13b e6c667 4a2639 7d3f5c b5728d dfb3c2 f1dadf 52406b 8a78a8 c3b7d6 c62f2c e8633a f29a38 f5cf45 6fb04a 2f8f6b 2c87b8 244f9e '
     '2a2422 4b3a2f 6b4a35 96694a c58c66 e3b291 f1cdb2 1a1412 3b2619 6a4526 a87b42 9a9a9c 606266 c7c8ca e9e9ea 101012').split(); assert len(P) == 64
im = np.zeros((512, 512, 3)); w = 1+.05*noise(.3, lo=60, n=512, seed=71)
for i, h in enumerate(P): im[(i//8)*64:(i//8+1)*64, (i % 8)*64:(i % 8+1)*64] = srgb(h)
save('palette', im*w[..., None], 90)
# sky over the glass roof, seen from below: u, v = direction / (height + .35)
M = 2048; yy, xx = np.mgrid[0:M, 0:M]; rr = np.hypot(xx/M-.5, yy/M-.5)/.5
n1 = np.zeros((M, M)); z = noise(2.9, 1.3, 1, n=M, seed=81); z2 = noise(2.0, n=M, seed=82); cl = sm(z*.8+z2*.28, .35, 1.7); wisps = sm(noise(3.0, 2.2, 1, n=M, seed=83), .2, 2.4)*.30
el = np.clip(rr, 0, 1)[..., None]; sky = np.array([.20, .44, .80])*(1-el**1.6)+np.array([.56, .74, .92])*el**1.6; c = np.clip(cl+wisps*(1-cl), 0, 1)[..., None]*.92; sh = np.clip(1-.16*sm(np.roll(z, 25, 0)-z*.2, .6, 2.2), .8, 1)[..., None]
Image.fromarray((np.clip(sky*(1-c)+np.array([.98, .98, .99])*sh*c, 0, 1)*255).astype('uint8')).save(f'{out}/mallsky_day.webp', quality=80, method=6)
nt = np.array([.012, .018, .036])*(1-el**2)+np.array([.060, .050, .052])*el**2; nt = nt*(1+.8*cl[..., None]); Image.fromarray((np.clip(nt, 0, 1)**.8*255).astype('uint8')).resize((512, 512), Image.LANCZOS).save(f'{out}/mallsky_night.webp', quality=85, method=6)
