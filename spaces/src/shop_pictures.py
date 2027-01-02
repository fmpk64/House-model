"""python shop_pictures.py <texdir> [samples] [cells]: renders the inside of each kind of shop from the same display pieces, for the lit
pictures behind the windows of the shops further down the mall. Cells are kept as png in /tmp/shoppics, so runs can be split up."""
import sys, os, kit as k; from PIL import Image
out = sys.argv[1]; spp = int(sys.argv[2]) if len(sys.argv) > 2 else 24; T = '/tmp/shoppics'; os.makedirs(T, exist_ok=True)
import mall as m
todo = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(8); SI = [0, 1, 2, 3, 10, 5, 6, 7]; BK = 5.0
for c in todo:
    k.reset(); m.LIB.clear(); m.stock(); m.extras(); kind = m.KIND[c]; st = m.STYLE[SI[c]]; s = m.Duo('s'); g = k.Prop('g', 'mallglass'); d0 = m.DEP; m.DEP = BK; m.unit(SI[c], s, g, True, False); s.put(); add = m.place(None, 0, 0, 0, 0)
    m.fill(kind, lambda n, x, y, z=0, r=0: add(n, x, y+(.5 if 1.2 < y < 3 else 0), z, r) if y > 1.2 else None, 0, BK); m.fill(kind, lambda n, x, y, z=0, r=0: add(n, x+.35, y+1.9, z, r) if 1.2 < y < 3 else None, 0, BK); m.DEP = d0
    zc = m.SF+.35; w = m.W_-m.PW; k.assemble(); S = k.bpy.context.scene; cam = k.camera((3, -5, 1.6), (3, 0, 1.6), 36*6.25/w); cam.data.clip_start = 6.15; cam.data.shift_y = (zc/2-1.6)/w
    for x in (1.6, 4.4):
        for y in (2.0, 3.9): k.light('main', 'AREA', (x, y, zc-.06), 75 if 'mallwhite' != st['side'] else 42, 3900, size=1.1)
    S.world.node_tree.nodes['Background'].inputs[1].default_value = .25; S.world.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .88, 1); S.render.resolution_x = 640; S.render.resolution_y = int(640*zc/w); S.cycles.samples = spp; S.cycles.use_denoising = True; S.view_settings.view_transform = 'Standard'; S.render.filepath = f'{T}/{c}.png'; k.bpy.ops.render.render(write_still=True)
if all(os.path.exists(f'{T}/{c}.png') for c in range(8)):
    A = Image.new('RGB', (2048, 1024)); [A.paste(Image.open(f'{T}/{c}.png').convert('RGB').resize((512, 512), Image.LANCZOS), ((c % 4)*512, c//4*512)) for c in range(8)]; A.save(f'{out}/shoppics.webp', quality=82, method=6); print('written')
