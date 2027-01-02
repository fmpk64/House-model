"""python bake.py shop|lobby outdir [size] [spp] [steps]   steps: any of a(tlas) v(ertex) p(robe) g(eometry); default all
Each step saves its own .npy files in work/, so a stopped run picks up where it left off (delete a file to redo it)."""
import sys, importlib, json, struct, os, time, kit as k, numpy as np
from PIL import Image
name, out = sys.argv[1:3]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 256; steps = sys.argv[5] if len(sys.argv) > 5 else 'avpg'
bpy = k.bpy; m = importlib.import_module(name); W = f'{out}/work-{name}'; os.makedirs(W, exist_ok=True); G = ('day', 'main', 'accent'); env = dict(sky=m.SKY); t0 = time.time(); log = lambda *a: print(f'[{time.time()-t0:6.0f}s]', *a, flush=True)
k.reset(); m.build(); obs = k.assemble(); ATL = [n for n in ('atlas', 'mall') if n in obs]; VTX = [n for n in ('vertex', 'mallv', 'mallvl') if n in obs]; PRB = [('', m.PROBE)]+([('2', m.PROBE2)] if 'mall' in obs else []); tag = lambda n: {'atlas': 'atlas', 'vertex': 'vertex'}.get(n, n); S = bpy.context.scene; S.cycles.max_bounces = 8; S.cycles.diffuse_bounces = 6; S.cycles.glossy_bounces = 3; S.cycles.transparent_max_bounces = 8; S.cycles.sample_clamp_indirect = 6; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False; S.cycles.use_adaptive_sampling = False
log('built', {n: len(o.data.polygons) for n, o in obs.items()}); 
for an in ATL:
    A = obs[an]; uvf = f'{W}/uv{"" if an == "atlas" else an}{size}.npy'
    if os.path.exists(uvf) and len(np.load(uvf)) == len(A.data.loops)*2: u = A.data.uv_layers.new(name='LM'); u.data.foreach_set('uv', np.load(uvf))
    else: k.unwrap(A, size); a = np.zeros(len(A.data.loops)*2, 'f4'); A.data.uv_layers['LM'].data.foreach_get('uv', a); np.save(uvf, a)
log('unwrapped')
def plain(on):       # no normal maps and a trace of diffuse in metals while baking light
    for mt in bpy.data.materials:
        if not mt.use_nodes or mt.name not in k.MATS: continue
        b = mt.node_tree.nodes['Principled BSDF']; d = k.MATS[mt.name]
        if on:
            for l in list(b.inputs['Normal'].links): mt.node_tree.links.remove(l)
            b.inputs['Metallic'].default_value = min(.95, d.get('metal', 0))
# probes first, with the real materials
if 'p' in steps:
    for g, pn, pp in [(g, *q) for q in PRB for g in G]:
        f = f'{W}/probe{pn}_{g}.npy'
        if os.path.exists(f): continue
        k.set_group(g, env); c = k.camera(pp, (pp[0], pp[1]+1, pp[2])); c.data.type = 'PANO'; c.data.panorama_type = 'EQUIRECTANGULAR'; S.render.resolution_x, S.render.resolution_y = 1024, 512; S.cycles.samples = max(16, spp//3); S.cycles.use_denoising = True; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.filepath = f'{W}/p.exr'
        bpy.ops.render.render(write_still=True); i = bpy.data.images.load(f'{W}/p.exr'); a = np.array(i.pixels[:], 'f4').reshape(512, 1024, 4)[..., :3]; bpy.data.images.remove(i); np.save(f, a); log('probe'+pn, g, a.mean())
plain(True); S.render.bake.use_pass_direct = S.render.bake.use_pass_indirect = True; S.render.bake.use_pass_color = False; S.cycles.use_denoising = False
def bake(o, target):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target=target, margin=6, margin_type='EXTEND', use_clear=True)
if 'a' in steps:
    im = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=True); S.cycles.samples = spp
    done = set()
    for an in ATL:
        A = obs[an]; A.data.uv_layers.active = A.data.uv_layers['LM']
        for s in A.material_slots:
            nt = s.material.node_tree
            if s.material.name in done: continue
            done.add(s.material.name); n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; nt.nodes.active = n
            for n in nt.nodes:          # texture maps must keep using UV0 while LM is active
                if n.type == 'TEX_IMAGE' and n.image != im and not n.inputs[0].links: q = nt.nodes.new('ShaderNodeUVMap'); q.uv_map = 'UV0'; nt.links.new(q.outputs[0], n.inputs[0])
        for g in G:
            f = f'{W}/{an}_{g}.npy'
            if os.path.exists(f): continue
            k.set_group(g, env); bake(A, 'IMAGE_TEXTURES'); a = np.array(im.pixels[:], 'f4').reshape(size, size, 4)[..., :3]; a = k.denoise(np.nan_to_num(a)); np.save(f, a); log(an, g, a.mean())
if 'v' in steps:
    for vn in VTX:
        VO = obs[vn]; me = VO.data; ca = me.color_attributes.new('bake', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ca; S.cycles.samples = spp*2   # no denoiser for these, so more rays
        for g in G:
            f = f'{W}/{vn}_{g}.npy'
            if os.path.exists(f): continue
            k.set_group(g, env); bake(VO, 'VERTEX_COLORS'); a = np.zeros(len(me.loops)*4, 'f4'); me.color_attributes['bake'].data.foreach_get('color', a); np.save(f, np.nan_to_num(a.reshape(-1, 4)[:, :3])); log(vn, g, a.mean())
if 'g' not in steps: sys.exit()
# ---- pack everything for the web ----
os.makedirs(f'{out}/{name}', exist_ok=True); RNG = {}
for an, vn, pn, sfx in [('atlas', 'vertex', '', '')]+([('mall', 'mallv', '2', '2')] if 'mall' in obs else []):
    rng = RNG[sfx] = {}
    for g in G:
        a = np.load(f'{W}/{an}_{g}.npy'); v = np.concatenate([np.load(f'{W}/{q}_{g}.npy') for q in VTX if q.startswith(vn)]); lit = a.max(2); hi = float(max(np.percentile(lit[lit > 1e-5], 99.7), np.percentile(v.max(1), 99.5))); rng[g] = hi
        u = (k.s_enc(a/hi)*255+np.random.default_rng(1).random(a.shape)).astype('uint8')[::-1]; I = Image.fromarray(u); I.save(f'{out}/{name}/light{sfx}_{g}.webp', quality=86, method=6); I.resize((size//2, size//2), Image.BOX).save(f'{out}/{name}/light{sfx}_{g}_s.webp', quality=86, method=6)
        p = np.load(f'{W}/probe{pn}_{g}.npy')[::-1]; e = np.log2(1+np.clip(p, 0, 60)*16)/np.log2(1+60*16); Image.fromarray((np.clip(e, 0, 1)*255+.5).astype('uint8')).resize((512, 256), Image.BOX).save(f'{out}/{name}/probe{sfx}_{g}.webp', quality=92, method=6)
chunks = []; off = 0; J = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[]); mats = {}
def acc(a, typ, ct, norm=False, tgt=34962):
    global off
    b = a.tobytes(); b += b'\0'*(-len(b) % 4); J['bufferViews'].append(dict(buffer=0, byteOffset=off, byteLength=len(b), target=tgt)); off += len(b); chunks.append(b); d = dict(bufferView=len(J['bufferViews'])-1, componentType=ct, count=len(a), type=typ)
    if norm: d['normalized'] = True
    if typ == 'VEC3' and ct == 5126: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    J['accessors'].append(d); return len(J['accessors'])-1
tot = 0
for kind, o in obs.items():
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops); g = lambda c, p, n, t='f4': (lambda a: (c.foreach_get(p, a), a.reshape(-1, n))[1])(np.zeros(len(c)*n, t))
    co = g(me.vertices, 'co', 3); vi = g(me.loops, 'vertex_index', 1, 'i4')[:, 0]; no = g(me.corner_normals, 'vector', 3); u0 = g(me.uv_layers['UV0'].data, 'uv', 2); nlp = g(me.polygons, 'loop_total', 1, 'i4')[:, 0]; st = np.concatenate([[0], np.cumsum(nlp)[:-1]]); u0 -= np.repeat(4*np.round(np.add.reduceat(u0, st)/nlp[:, None]/4), nlp, 0); big = np.maximum.reduceat(np.abs(u0).max(1), st); u0 /= np.repeat(np.maximum(1, big/7.9), nlp)[:, None]; u0 = u0/16+.5; assert u0.min() >= 0 and u0.max() <= 1, (u0.min(), u0.max()); tri = g(me.loop_triangles, 'loops', 3, 'i4'); tm = g(me.loop_triangles, 'material_index', 1, 'i4')[:, 0]; L = []
    lm = g(me.uv_layers['LM'].data, 'uv', 2) if kind in ATL else None
    if kind in VTX:
        rng = RNG['2' if kind.startswith('mallv') else '']
        key = np.concatenate([vi[:, None], np.round(no*6).astype('i4')], 1); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv)
        for q in G: v = np.load(f'{W}/{kind}_{q}.npy'); v = np.stack([(np.bincount(inv, v[:, c])/cnt)[inv] for c in range(3)], 1); L.append(np.sqrt(np.clip(v/rng[q], 0, 1)))
    nm = [q.name for q in me.materials]; tm = np.array([nm.index(q) for q in nm])[tm]      # one draw per material name
    for mi in np.unique(tm):
        mn = me.materials[mi].name; t = tri[tm == mi]; lp = t.ravel(); cols = [co[vi[lp]], no[lp], u0[lp]]+([lm[lp]] if lm is not None else [])+[x[lp] for x in L]
        d = k.MATS[mn]; cols[1] = cols[1]/np.maximum(1e-6, np.linalg.norm(cols[1], axis=1, keepdims=True))
        if not any(q in d for q in ('map', 'n', 'rm', 'day')): u0 = u0.copy(); u0[lp] = .5; cols[2] = u0[lp]      # plain colours need no texture coordinates
        row = np.concatenate([np.round(c*s).astype('i4') for c, s in zip(cols, [2e4, 24, 6e4]+([6e4] if lm is not None else [])+[63]*len(L))], 1); _, first, inv = np.unique(row, axis=0, return_index=True, return_inverse=True); s = lp[first]; inv = inv.ravel().astype('u4')
        P = co[vi[s]]; yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype('f4'); fl = lambda a: np.stack([a[:, 0], 1-a[:, 1]], 1).astype('f4')
        at = dict(POSITION=acc(yup(P), 'VEC3', 5126), NORMAL=acc(yup(no[s]), 'VEC3', 5126), TEXCOORD_0=acc(fl(u0[s]), 'VEC2', 5126))
        if lm is not None: at['TEXCOORD_1'] = acc(fl(lm[s]), 'VEC2', 5126)
        for i, x in enumerate(L): at[f'_L{i}'] = acc(np.concatenate([(np.round(x[s]*63)*255/63+.5).astype('u1'), np.full((len(s), 1), 255, 'u1')], 1), 'VEC4', 5121, True)
        if mn not in mats: mats[mn] = len(J['materials']); J['materials'].append(dict(name=mn))
        J['meshes'].append(dict(name=f'{kind}:{mn}', primitives=[dict(attributes=at, indices=acc(inv, 'SCALAR', 5125, tgt=34963), material=mats[mn])])); J['nodes'].append(dict(name=f'{kind}:{mn}', mesh=len(J['meshes'])-1)); J['scenes'][0]['nodes'].append(len(J['nodes'])-1); tot += len(t)
b = b''.join(chunks); J['buffers'] = [dict(byteLength=len(b))]; j = json.dumps(J).encode(); j += b' '*(-len(j) % 4)
open(f'{W}/raw.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(j)+len(b))+struct.pack('<II', len(j), 0x4E4F534A)+j+struct.pack('<II', len(b), 0x004E4942)+b)
Y = lambda p: [p[0], p[2], -p[1]]
MT = {n: {**k.MATS[n]} for n in mats}; lo, hi = m.BOX; B2 = lambda b: [[b[0][0], b[0][2], -b[1][1]], [b[1][0], b[1][2], -b[0][1]]]; json.dump(dict(range=RNG[''], **(dict(range2=RNG['2'], probe2=Y(m.PROBE2), box2=B2(m.BOX2)) if 'mall' in obs else {}), probe=Y(m.PROBE), box=[[lo[0], lo[2], -hi[1]], [hi[0], hi[2], -lo[1]]], views=[dict(name=v['name'], at=Y(v['at']), aim=Y(v['aim'])) for v in m.VIEWS], solid=[[s[0], -s[3], s[2], -s[1]] for s in k.SOLID], sky=m.SKY, mats=MT, **getattr(m, 'EXTRA', {})), open(f'{out}/{name}/scene.json', 'w'), separators=(',', ':'))
log('tris', tot, 'draws', len(J['meshes'])); os.system(f'node {k.HERE}/pack.mjs {W}/raw.glb {out}/{name}/model.glb'); import gzip; gf = f'{out}/{name}/model.glb'; open(gf+'.gz', 'wb').write(gzip.compress(open(gf, 'rb').read(), 9, mtime=0)); os.remove(gf); log('done', os.path.getsize(gf+'.gz'))
