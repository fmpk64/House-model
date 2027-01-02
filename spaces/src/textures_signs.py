"""Shop signs and posters for the mall: all names are made up. python textures_signs.py <outdir> [stills folder]"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out = sys.argv[1] if len(sys.argv) > 1 else '.'; st = sys.argv[2] if len(sys.argv) > 2 else None; FD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')+'/'
fo = lambda n, s: ImageFont.truetype(FD+n+'.ttf', s)
SIGNS = [('ODETTE', 'playfair-display-700', '1a1613', 'fff1dc', 92, 18), ('northaven', 'josefin-sans-600', '24414a', 'fff6e8', 104, 2), ('STRIDEWELL', 'bebas-neue-400', '121416', 'ffffff', 124, 8), ('Little Otter', 'pacifico-400', '2c87a8', 'fff8d8', 92, 0),
 ('TALLOW & PINE', 'josefin-sans-600', '33271c', 'f7dfb4', 86, 8), ('Paper Kite Books', 'cormorant-garamond-600', '3b1f1c', 'ffe9c4', 104, 0), ("IDA'S PRETZELS", 'bebas-neue-400', '7a2c12', 'ffd77a', 112, 6), ('lumina beauty', 'quicksand-700', 'e9d3d6', '5a2236', 88, 4),
 ('HALDEN & CO.', 'playfair-display-700', '14110f', 'fff3df', 92, 14), ('FERN & WICK', 'josefin-sans-300', '22352b', 'f3efd8', 92, 12), ('KESTREL OUTFITTERS', 'bebas-neue-400', '33402a', 'f4ecd0', 110, 6), ('Marigold Home', 'abril-fatface-400', '5b3a1d', 'ffe7bd', 92, 0),
 ('VELA', 'josefin-sans-300', '101013', 'ffffff', 118, 46), ('The Tea Room', 'pacifico-400', '27423a', 'f6e7c6', 84, 0), ('CLOVE JEWELERS', 'cormorant-garamond-600', '171a2b', 'f4dfae', 100, 10), ('pixel & post', 'quicksand-700', '2c2f6e', 'dff3ff', 96, 2)]
H = lambda h: tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def spaced(d, xy, s, f, fill, sp=0, anchor='mm'):
    w = sum(d.textlength(c, f)+sp for c in s)-sp; x = xy[0]-w/2 if anchor == 'mm' else xy[0]
    if not sp: d.text((x+w/2, xy[1]), s, font=f, fill=fill, anchor='mm'); return
    for c in s: d.text((x, xy[1]), c, font=f, fill=fill, anchor='lm'); x += d.textlength(c, f)+sp
if __name__ == '__main__':
    W, h = 1024, 128; im = Image.new('RGB', (W*2, h*10))
    for i, (s, f, bg, fg, sz, sp) in enumerate(SIGNS):
        t = Image.new('RGB', (W, h), tuple(int(v*.55) for v in H(bg)) if s != 'lumina beauty' else H(bg)); g = Image.new('L', (W, h)); spaced(ImageDraw.Draw(g), (W/2, h/2), s, fo(f, sz), 255, sp); gl = g.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v*.30)); t.paste(Image.new('RGB', (W, h), H(fg)), (0, 0), gl); t.paste(Image.new('RGB', (W, h), H(fg)), (0, 0), g); im.paste(t, ((i % 2)*W, (i//2)*h))
    for i, (a, b) in enumerate((('Escalators', 'Food Court   Restrooms'), ('Halden & Co.', 'Center Court   Parking B'))):      # way-finding
        t = Image.new('RGB', (W, h), (10, 13, 15)); d = ImageDraw.Draw(t); f_ = fo('josefin-sans-600', 50); [d.rounded_rectangle((20, y-22, 64, y+22), 8, fill=H('e6b85c')) for y in (36, 94)]
        for y, k in ((36, i), (94, 1-i)): d.polygon([(42, y-15), (57, y+2), (47, y+2), (47, y+15), (37, y+15), (37, y+2), (27, y+2)] if k == 0 else [(57, y), (40, y-15), (40, y-5), (27, y-5), (27, y+5), (40, y+5), (40, y+15)], fill=(10, 13, 15))
        d.text((92, 38), a, font=f_, fill=(255, 250, 240), anchor='lm'); d.text((92, 96), b, font=f_, fill=(255, 250, 240), anchor='lm'); im.paste(t, (i*W, 8*h))
    im.save(out+'/mallsign.webp', quality=86, method=6)
    # posters, 512 x 1024 each
    w, h = 512, 1024; A = Image.new('RGB', (w*4, h*2)); C = []
    def new(c): t = Image.new('RGB', (w, h), H(c)); C.append(t); return t, ImageDraw.Draw(t)
    def grad(t, a, b): y = np.linspace(0, 1, h)[:, None, None]; t.paste(Image.fromarray((np.array(H(a))*(1-y)+np.array(H(b))*y+np.zeros((h, w, 3))).astype('uint8')))
    def still(t, n, box, bgfade=None):
        f = f'{st}/{n}.png' if st else ''
        if not os.path.exists(f): return
        i = Image.open(f).convert('RGB'); bw, bh = box[2]-box[0], box[3]-box[1]; r = max(bw/i.width, bh/i.height); i = i.resize((int(i.width*r)+1, int(i.height*r)+1), Image.LANCZOS); x, y = (i.width-bw)//2, (i.height-bh)//2; t.paste(i.crop((x, y, x+bw, y+bh)), box[:2])
    t, d = new('f4f1ea'); d.rectangle((0, 0, w, 150), fill=H('21323c')); spaced(d, (w/2, 62), 'WINDROW', fo('josefin-sans-600', 58), H('f6efe0'), 10); spaced(d, (w/2, 112), 'MALL DIRECTORY', fo('josefin-sans-600', 24), H('d9b36a'), 6)
    cols = ['e2a06a', '86a6a4', 'c9a13b', 'b5728d', '7c98bb', '98a37c', 'd98e6d', '8a78a8']
    for lv, y0 in (('UPPER LEVEL', 190), ('LOWER LEVEL', 460)):
        d.text((36, y0-6), lv, font=fo('josefin-sans-600', 22), fill=H('21323c'), anchor='ls'); d.rounded_rectangle((36, y0+4, w-36, y0+230), 10, fill=H('e3ddcf'))
        for k in range(8):
            x = 46+k*53; [d.rectangle((x, a, x+48, b), fill=H(cols[(k*3+j*5+(y0 > 300)*2) % 8]), outline=H('f4f1ea'), width=3) for j, (a, b) in enumerate(((y0+12, y0+72), (y0+162, y0+222)))]
            for j, yy in enumerate((y0+42, y0+192)): d.text((x+24, yy), str(k+1+j*8+(16 if y0 > 300 else 0)), font=fo('josefin-sans-600', 18), fill=H('ffffff'), anchor='mm')
        d.rounded_rectangle((60, y0+88, w-60, y0+146), 20, fill=H('f9f7f1'))
    d.ellipse((66, 190+104, 92, 190+130), fill=H('c62f2c')); d.text((102, 190+117), 'You are here', font=fo('quicksand-700', 20), fill=H('c62f2c'), anchor='lm')
    for i, s in enumerate(SIGNS): d.text((40+(i % 2)*226, 730+(i//2)*32), f'{i+1:>2}  '+(s[0].title().replace("'S", "'s") if s[0].isupper() else s[0]), font=fo('josefin-sans-600', 18), fill=H('33302b'), anchor='ls')
    t, d = new('14110f'); still(t, 'tower_speaker_1', (0, 0, w, 760)); d.rectangle((0, 760, w, h), fill=H('14110f')); spaced(d, (w/2, 840), 'SIDE B', fo('josefin-sans-600', 92), H('ffcf96'), 12); spaced(d, (w/2, 918), 'Hear the other side.', fo('cormorant-garamond-600', 38), H('f1e6d4')); spaced(d, (w/2, 974), 'UPPER LEVEL, EAST END', fo('josefin-sans-600', 20), H('b99b70'), 4)
    t, d = new('d9c2a7'); grad(t, 'e9d6c0', 'c79f80'); d.ellipse((96, 170, 416, 490), fill=H('b9583f')); d.polygon([(256, 330), (196, 470), (120, 860), (392, 860), (316, 470)], fill=H('1d2638')); d.ellipse((222, 250, 290, 338), fill=H('8c5a3c')); d.polygon([(226, 335), (286, 335), (322, 470), (190, 470)], fill=H('1d2638')); d.pieslice((206, 226, 306, 330), 180, 360, fill=H('1a1412')); spaced(d, (w/2, 92), 'ODETTE', fo('playfair-display-700', 74), H('2a1c14'), 12); spaced(d, (w/2, 940), 'The winter dress edit', fo('cormorant-garamond-600', 44), H('2a1c14'))
    t, d = new('24414a'); still(t, 'sofa_1', (0, 250, w, 780)); spaced(d, (w/2, 110), 'northaven', fo('josefin-sans-600', 80), H('fff6e8'), 2); spaced(d, (w/2, 190), 'Sit down. Stay a while.', fo('cormorant-garamond-600', 38), H('dcd3bf')); spaced(d, (w/2, 880), '20% OFF', fo('bebas-neue-400', 110), H('f0c77a'), 4); spaced(d, (w/2, 958), 'all seating this month', fo('josefin-sans-600', 28), H('fff6e8'), 2)
    t, d = new('f29a38'); grad(t, 'f7c05a', 'd9662a')
    for k, (cx, cy, r) in enumerate(((170, 520, 120), (342, 520, 120), (256, 640, 120))): d.ellipse((cx-r, cy-r, cx+r, cy+r), outline=H('6a3413'), width=54); d.ellipse((cx-r+7, cy-r+7, cx+r-7, cy+r-7), outline=H('a4602a'), width=32)
    R = np.random.default_rng(3); [d.rectangle((x, y, x+5, y+5), fill=H('fff6e4')) for x, y in zip(R.integers(80, 430, 90), R.integers(420, 740, 90)) if t.getpixel((int(x), int(y))) in (H('a4602a'), H('6a3413'))]; spaced(d, (w/2, 150), "IDA'S", fo('bebas-neue-400', 190), H('5a230f'), 6); spaced(d, (w/2, 285), 'PRETZELS', fo('bebas-neue-400', 104), H('fff3da'), 8); spaced(d, (w/2, 900), 'Warm since ten a.m.', fo('pacifico-400', 46), H('5a230f'))
    t, d = new('efe9dc'); spaced(d, (w/2, 120), 'WINDROW', fo('josefin-sans-600', 66), H('21323c'), 12); [d.ellipse((256-r, 430-r, 256+r, 430+r), outline=H(c), width=16) for r, c in ((200, '86a6a4'), (160, 'c9a13b'), (120, 'b9583f'), (80, '21323c'))]; spaced(d, (w/2, 720), 'Live in the atrium', fo('playfair-display-700', 46), H('21323c')); spaced(d, (w/2, 790), 'Saturday strings, 2 to 4', fo('cormorant-garamond-600', 40), H('5b4a36')); spaced(d, (w/2, 930), 'LOWER LEVEL, CENTER COURT', fo('josefin-sans-600', 20), H('8a7a60'), 3)
    for bg, fg, ac in (('21405a', 'f6efe0', 'e6b85c'), ('8c3b30', 'fbeede', 'f0c9a0')):
        t, d = new(bg)
        for k in range(9): a = k*math.pi/8; d.line((256, 1010, 256+math.cos(a)*620, 1010-math.sin(a)*620), fill=H(ac), width=9)
        [d.arc((256-r, 1010-r, 256+r, 1010+r), 180, 360, fill=H(ac), width=9) for r in (180, 340, 500, 620)]; spaced(d, (w/2, 130), 'NEW', fo('josefin-sans-600', 96), H(fg), 24); spaced(d, (w/2, 240), 'SEASON', fo('josefin-sans-600', 96), H(fg), 8)
    for i, t in enumerate(C): A.paste(t, ((i % 4)*w, (i//4)*h))
    A.save(out+'/mallposter.webp', quality=84, method=6); print(len(C), 'posters')
