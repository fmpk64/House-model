"""python studio.py <outdir> <res> <spp> [prop,prop]   studio stills of each prop: a hero view and a close-up.
Skips pictures that already exist, so a stopped run can be continued."""
import sys, os, math, kit as k
from mathutils import Vector as V
import props_shop as s, props_lobby as l
HI = os.environ.get('HI') == '1'      # HI=1 renders the full-detail set, falling back to the light prop where there is no upgrade yet
if HI:
    k.HI = True; import props_hi as h
    for mod in (s, l): [setattr(mod, a, getattr(h, a)) for a in dir(h) if callable(getattr(h, a)) and a in vars(mod) and getattr(getattr(h, a), '__module__', '') == 'props_hi']
out, res, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True); bpy = k.bpy
def things(n):
    def f(): s.small_things(); [k.Prop.all.pop(x) for x in ('bag', 'books', 'mug') if x != n]
    return f
def track():
    s.track_head(); k.Prop.all['track_head'].b2('blackmatte', (-.018, -.13, -.004), (.018, .13, .030), bevel=.002)
    for x in (-.007, .007): k.Prop.all['track_head'].b2('seam', (x-.0022, -.13, -.0046), (x+.0022, .13, -.0036), bevel=0)
def string(): l.bulb_string([(.9*math.sin(t*2.2), t*.55-1, 2.2) for t in [i*.08 for i in range(50)]], top=2.4)
def bowl():
    if HI: return h.bowl()
    b = k.Prop('bowl'); b.lathe('brass', [(.04, 0), (.05, .004), (.13, .05), (.155, .075), (.150, .077), (.125, .052), (.04, .010), (0, .010)], n=32, cap=False)
# name: (build, hero direction, close-up target as fractions of the bounding box, close-up distance as a fraction of size, close-up direction)
P = dict(
 turntable=(s.turntable, (-.5, -1, .75), (.80, .45, .85), .55, (-.7, -1, .8)), tube_amp=(s.tube_amp, (-.45, -1, .55), (.25, .2, .6), .6, (-.5, -1, .5)), amp=(s.integrated_amp, (-.5, -1, .5), (.75, 0, .5), .5, (-.6, -1, .35)),
 headphones=(s.headphones, (-.55, -1, .35), (.85, .4, .55), .6, (.9, -1, .2)), bookshelf_speaker=(lambda: s.bookshelf_speaker('bookshelf_speaker', 'walnut', 'conetan'), (-.6, -1, .35), (.5, 0, .35), .6, (-.5, -1, .25)), tower_speaker=(s.tower_speaker, (-.6, -1, .25), (.5, 0, .72), .35, (-.5, -1, .2)),
 reel_deck=(s.reel_deck, (-.5, -1, .3), (.6, 0, .35), .5, (-.4, -1, .2)), record_sleeve=(lambda: [s.sleeve(i).put for i in (1,)], (-.4, -1, .25), (.2, 0, .85), .4, (-.6, -1, .3)), lounge_chair=(s.lounge_chair, (-.7, -1, .45), (.2, .2, .55), .5, (-.9, -1, .5)), side_table=(s.side_table, (-.5, -1, .5), (.5, 0, .95), .5, (-.4, -1, .5)),
 track_head=(track, (-.55, -1, -.42), (.5, .5, .25), .6, (-.5, -1, -.35)), plant=(lambda: s.plant(h=1.6), (-.4, -1, .25), (.5, .4, .7), .35, (-.3, -1, .2)), terminal=(s.terminal, (-.45, -1, .55), (.85, .2, .15), .5, (-.2, -1, .9)), bag=(things('bag'), (-.5, -1, .3), (.5, 0, .85), .5, (-.5, -1, .4)), books=(things('books'), (-.5, -1, .5), (.2, 0, .5), .5, (-.6, -1, .35)), mug=(things('mug'), (-.5, -1, .5), (.5, .3, .8), .7, (-.3, -1, .8)),
 desk=(l.reception_desk, (-.5, -1, .3), (.08, 0, .75), .16, (-.5, -1, .35)), monitor=(l.monitor, (-.5, -1, .38), (.60, .25, .08), .46, (-.35, -1, .75)), flowers=(l.flowers, (-.3, -1, .3), (.5, .4, .8), .4, (-.3, -1, .2)), swivel_chair=(l.swivel_chair, (-.7, -1, .4), (.3, .2, .5), .5, (-.7, -1, .5)), sofa=(l.sofa, (.5, -1, .45), (.3, .4, .6), .3, (.3, -1, .6)),
 coffee_table=(l.coffee_table, (-.4, -1, .5), (.3, 0, .9), .45, (-.4, -1, .5)), revolving_door=(l.revolving_door, (-.9, -.7, .15), (.5, .3, .42), .35, (-.9, -.6, .2)), elevator=(l.elevator, (-.30, -1, .04), (.74, 0, .435), .20, (-.42, -1, .12)), planter_tree=(lambda: l.planter_tree(h=3.2), (-.4, -1, .15), (.5, .4, .72), .3, (-.3, -1, .1)), bowl=(bowl, (-.5, -1, .6), (.2, .2, .8), .6, (-.6, -1, .5)),
 bulb_string=(string, (-.5, -1, -.25), (.5, .5, .4), .22, (-.5, -1, -.1)), street_lamp=(l.street_lamp, (-.45, -1, .0), (.62, .5, .925), .20, (-.35, -1, -.12)), bollard=(l.bollard, (-.5, -1, .35), (.5, .3, .14), .5, (-.5, -1, .4)), exchange=(l.exchange, (-.35, -1, .05), (.5, 0, .58), .28, (-.4, -1, -.25)))
if '--list' in sys.argv: print(','.join(P)); sys.exit()
for n, (fn, hd, ct, cd, cdir) in P.items():
    if only and n not in only: continue
    if os.path.exists(f'{out}/{n}_2.png'): continue
    k.reset(); fn(); lo, hi = V((1e9,)*3), V((-1e9,)*3); tris = 0
    for p in list(k.Prop.all.values()):
        me = p.build(); p.put(); tris += sum(len(f.vertices)-2 for f in me.polygons)
        for v in me.vertices:
            for a in range(3): lo[a] = min(lo[a], v.co[a]); hi[a] = max(hi[a], v.co[a])
    if HI and n == 'elevator':      # the wall and floor it is set into
        wl = k.Prop('env'); fx = .5*1.15+.14+.010; top = 2.45+.14+.012; G = .0015
        for j in range(4):
            z0, z1 = j*.87, (j+1)*.87
            for sgn in (-1, 1):
                for i in range(5):
                    a, b = fx+i*.95, fx+(i+1)*.95; wl.b2('limestone', (min(sgn*a, sgn*b)+G, 0, z0+G), (max(sgn*a, sgn*b)-G, .05, z1-G), bevel=.0015)
        wl.b2('limestone', (-fx+G, 0, top+G), (fx-G, .05, 4*.87-G), bevel=.0015); wl.b2('seam', (-6, .052, 0), (-fx, .06, 3.6), bevel=0); wl.b2('seam', (fx, .052, 0), (6, .06, 3.6), bevel=0); wl.b2('seam', (-fx, .09, 0), (fx, .10, 3.6), bevel=0)
        for i in range(-4, 5):
            for j in range(4): wl.b2('darkstone', (i*.9-.45+G, -.05-(j+1)*.9+G, -.02), (i*.9+.45-G, -.05-j*.9-G, 0), bevel=.001)
        wl.build(); wl.put()
    PI_ = math.pi
    if HI and n == 'exchange': import street_set; lp = h.street_lamp('lampA'); lp.put((-15, -6.6, -.15), rz=-PI_/2); lp.put((13, -6.6, -.15), rz=-PI_/2); bo = h.bollard('bollA'); [bo.put((x*2.4, -5.2, -.0)) for x in range(-12, 13)]; k.assemble(); street_set.shoot(k, out, n, res, spp); print('OK', n, tris, flush=True); continue
    k.assemble(); S = bpy.context.scene; size = hi-lo; c = (lo+hi)/2; R = size.length/2; hang = n in ('bulb_string', 'track_head')
    if not hang:      # seamless sweep
        pr = []; W = R*14; [pr.append((y, z)) for y, z in [(-W, 0), (R*3, 0)]+[(R*3+R*2.2*math.sin(a), R*2.2*(1-math.cos(a))) for a in [math.pi/2*i/12 for i in range(1, 13)]]+[(R*5.2, W)]]
        me = bpy.data.meshes.new('sweep'); me.from_pydata([(x, y+c.y, z+lo.z-.0005) for y, z in pr for x in (-W*(4 if HI else 1), W*(4 if HI else 1))], [], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(pr)-1)]); me.materials.append(bpy.data.materials.new('sweepm')); m = me.materials[0]; m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.17, .175, .185, 1) if HI else (.30, .31, .33, 1); b.inputs['Roughness'].default_value = .55; [setattr(f, 'use_smooth', True) for f in me.polygons]; S.collection.objects.link(bpy.data.objects.new('sweep', me))
    q = lambda d, e, t, s1, s2: setattr(k.light('m', 'AREA', c+V(d)*R, e*R*R, t, aim=c, size=s1*R, size2=s2*R), 'visible_glossy', True)
    if HI:      # product-photo set: long strips each side for clean metal reflections, big overhead card, rim behind
        q((-3.0, -1.0, 1.5), 74, 4300, .9, 4.2); q((3.0, -.5, 1.5), 50, 4300, .6, 4.2); q((-.3, -.7, 3.6), 88, 4300, 4.0, 2.2); q((.8, 2.8, 2.2), 64, 4300, 3.4, .7); q((-1.2, -3.6, 1.0), 26, 4300, 2.6, 1.6)
    else: q((-2.6, -1.8, 2.6), 62, 4600, 2.4, 2.4); q((3.2, -1.0, 1.4), 20, 5200, .9, 3.2); q((.6, 2.4, 2.8), 44, 4300, 3.0, .8)
    if HI and n == 'revolving_door': [k.light('m', 'SPOT', (.62*math.cos(a_), .62*math.sin(a_), 2.48), 130, 3600, aim=(.62*math.cos(a_), .62*math.sin(a_), 0), size=.04, angle=120, blend=.8) for a_ in [math.pi/4+i_*math.pi/2 for i_ in range(4)]]
    w = S.world.node_tree.nodes['Background']; w.inputs[0].default_value = (.5, .55, .62, 1); w.inputs[1].default_value = .22; S.view_settings.exposure = .55 if HI else 0
    S.render.resolution_x, S.render.resolution_y = res, int(res*.8); S.cycles.samples = spp; S.cycles.use_denoising = True; S.cycles.max_bounces = 10; S.view_settings.look = 'AgX - Medium High Contrast' if HI else 'None'; S.render.image_settings.file_format = 'PNG'
    cam = k.camera((0, 0, 0), (0, 1, 0), 70); cam.data.clip_start = .001; fov = cam.data.angle; f2 = math.atan(math.tan(fov/2)*.8)
    d = V(hd).normalized(); rt = d.cross(V((0, 0, 1))).normalized(); up = rt.cross(d).normalized(); dist = 0
    for i in range(8):
        v = V([(lo, hi)[i >> a & 1][a] for a in range(3)])-c; dist = max(dist, abs(v.dot(rt))/math.tan(fov/2)*1.1+v.dot(d), abs(v.dot(up))/math.tan(f2)*1.1+v.dot(d))
    def shoot(t, d, dist, i): cam.location = t+d*dist; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.dof.use_dof = i == 2; cam.data.dof.focus_distance = dist; cam.data.dof.aperture_fstop = max(4, 11*min(1, .5/max(R, .01)))*(1.8 if HI else 1); S.render.filepath = f'{out}/{n}_{i}.png'; bpy.ops.render.render(write_still=True)
    shoot(c, d, dist, 1); t = V([lo[a]+size[a]*ct[a] for a in range(3)]); shoot(t, V(cdir).normalized(), R*2*cd*2.2, 2)
    if HI and n == 'street_lamp': shoot(V((.1, 0, 3.05)), V((-.45, -1, -.12)).normalized(), 4.1, 3); shoot(V((0, 0, .95)), V((-.45, -1, .12)).normalized(), 4.6, 4)
    print('OK', n, tris, [round(x, 3) for x in size], flush=True)
