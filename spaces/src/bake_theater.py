"""python bake_theater.py outdir [scale] [spp] [steps]   Light bake and web export for the theater: seven light groups, two zones, white light.
scale 1 = full-size light maps, .5 for trials. steps: any of p(robes) a(tlas) v(ertex) g(eometry). Each step saves .npy files in work/, so a stopped run resumes."""
import sys, json, struct, os, time, gzip, kit as k, theater as m, numpy as np
from PIL import Image
out = sys.argv[1]; scale = float(sys.argv[2]) if len(sys.argv) > 2 else 1; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 24; steps = sys.argv[4] if len(sys.argv) > 4 else 'pavg'; bpy = k.bpy; W = f'{out}/work'; O = f'{out}/theater'; os.makedirs(W, exist_ok=True); os.makedirs(O, exist_ok=True); t0 = time.time(); log = lambda *a: print(f'[{time.time()-t0:5.0f}s]', *a, flush=True); env = dict(sky=(0, 0, 0, 0))
k.reset(); m.build(); obs = k.assemble(); S = bpy.context.scene; C = S.cycles; C.max_bounces = 7; C.diffuse_bounces = 6; C.glossy_bounces = 2; C.transparent_max_bounces = 8; C.sample_clamp_indirect = 5; C.caustics_reflective = C.caustics_refractive = False; C.use_adaptive_sampling = False; log('built', {n: len(o.data.polygons) for n, o in obs.items()})
only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None      # split the work between processes by light group
for n, d in k.MATS.items():      # white emitters: colour is applied live
    q = bpy.data.materials.get(n)
    if q and 'glow' in d and 'map' not in d: q.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, 1, 1, 1)
for z in m.ZONES:
    o = obs[z['atlas']]; N = int(z['size']*scale); z['n'] = N; f = f'{W}/uv_{z["atlas"]}{N}.npy'
    if os.path.exists(f) and len(np.load(f)) == len(o.data.loops)*2: o.data.uv_layers.new(name='LM').data.foreach_set('uv', np.load(f))
    else: k.unwrap(o, N, 3); a = np.zeros(len(o.data.loops)*2, 'f4'); o.data.uv_layers['LM'].data.foreach_get('uv', a); np.save(f, a)
log('unwrapped')
if 'p' in steps:
    for zi, z in enumerate(m.ZONES):
        for g in z['groups']:
            f = f'{W}/probe{zi}_{g}.npy'
            if os.path.exists(f) or only and g not in only: continue
            k.set_group(g, env); pp = z['probe']; c = k.camera(pp, (pp[0], pp[1]+1, pp[2])); c.data.type = 'PANO'; c.data.panorama_type = 'EQUIRECTANGULAR'; S.render.resolution_x, S.render.resolution_y = 1024, 512; C.samples = max(12, spp); C.use_denoising = True; S.render.image_settings.file_format = 'OPEN_EXR'; e = f'{W}/p_{g}.exr'; S.render.filepath = e; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(e); np.save(f, np.array(i.pixels[:], 'f4').reshape(512, 1024, 4)[..., :3]); bpy.data.images.remove(i); log('probe', zi, g)
for mt in bpy.data.materials:      # no normal maps, a trace of diffuse in metals while baking
    if mt.name in k.MATS and mt.use_nodes:
        b = mt.node_tree.nodes['Principled BSDF']; [mt.node_tree.links.remove(l) for l in list(b.inputs['Normal'].links)]; b.inputs['Metallic'].default_value = min(.95, k.MATS[mt.name].get('metal', 0))
B = S.render.bake; B.use_pass_direct = B.use_pass_indirect = True; B.use_pass_color = False; C.use_denoising = False
def bake(o, t): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target=t, margin=6, margin_type='EXTEND', use_clear=True)
if 'a' in steps:
    for z in m.ZONES:
        o = obs[z['atlas']]; N = z['n']; o.data.uv_layers.active = o.data.uv_layers['LM']; im = bpy.data.images.new('bake', N, N, float_buffer=True, alpha=True); C.samples = spp; seen = set()
        for s in o.material_slots:
            nt = s.material.node_tree
            if s.material.name in seen: continue
            seen.add(s.material.name); nn = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); nn.name = 'BAKE'; nn.image = im; nt.nodes.active = nn
            for n in nt.nodes:
                if n.type == 'TEX_IMAGE' and n.name != 'BAKE' and not n.inputs[0].links: q = nt.nodes.new('ShaderNodeUVMap'); q.uv_map = 'UV0'; nt.links.new(q.outputs[0], n.inputs[0])
        for g in z['groups']:
            f = f'{W}/{z["atlas"]}{N}_{g}.npy'
            if os.path.exists(f) or only and g not in only: continue
            k.set_group(g, env); bake(o, 'IMAGE_TEXTURES'); a = np.array(im.pixels[:], 'f4').reshape(N, N, 4)[..., :3]; np.save(f, k.denoise(np.nan_to_num(a))); log(z['atlas'], g, a.mean())
if 'v' in steps:
    for z in m.ZONES:
        o = obs[z['vertex']]; me = o.data; ca = me.color_attributes.new('bake', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ca; C.samples = spp*2
        for g in z['groups']:
            f = f'{W}/{z["vertex"]}_{g}.npy'
            if os.path.exists(f) or only and g not in only: continue
            k.set_group(g, env); bake(o, 'VERTEX_COLORS'); a = np.zeros(len(me.loops)*4, 'f4'); me.color_attributes['bake'].data.foreach_get('color', a); np.save(f, np.nan_to_num(a.reshape(-1, 4)[:, :3]).astype('f4')); log(z['vertex'], g, a.mean())
if 'g' not in steps: sys.exit()
SZ = []
for zi, z in enumerate(m.ZONES):
    N = z['n']; rng = []; vt = []
    for g in z['groups']:
        a = np.load(f'{W}/{z["atlas"]}{N}_{g}.npy'); v = np.load(f'{W}/{z["vertex"]}_{g}.npy'); lit = a.max(2); hi = float(max(np.percentile(lit[lit > 1e-5], 99.6), np.percentile(v.max(1), 99.0))); rng.append(hi); u = (k.s_enc(a/hi)*255+np.random.default_rng(1).random(a.shape)).astype('uint8')[::-1]; I = Image.fromarray(u); I.save(f'{O}/light{zi}_{g}.webp', quality=86, method=6); I.resize((N//2, N//2), Image.BOX).save(f'{O}/light{zi}_{g}_s.webp', quality=86, method=6)
        t = v[v.max(1) > 0].mean(0); vt.append((t/(t@np.array([.2126, .7152, .0722]))).round(4).tolist()); p = np.load(f'{W}/probe{zi}_{g}.npy')[::-1]; e = np.log2(1+np.clip(p, 0, 60)*16)/np.log2(1+60*16); Image.fromarray((np.clip(e, 0, 1)*255+.5).astype('uint8')).resize((512, 256), Image.BOX).save(f'{O}/probe{zi}_{g}.webp', quality=92, method=6)
    Y = lambda p: [p[0], p[2], -p[1]]; bx = (m.BOX, m.BOX2)[zi]; SZ.append(dict(groups=z['groups'], range=rng, vtint=vt, probe=Y(z['probe']), box=[[bx[0][0], bx[0][2], -bx[1][1]], [bx[1][0], bx[1][2], -bx[0][1]]]))
chunks = []; off = 0; J = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[]); mats = {}; tot = 0
def acc(a, typ, ct, norm=False, tgt=34962):
    global off
    b = a.tobytes(); b += b'\0'*(-len(b) % 4); J['bufferViews'].append(dict(buffer=0, byteOffset=off, byteLength=len(b), target=tgt)); off += len(b); chunks.append(b); d = dict(bufferView=len(J['bufferViews'])-1, componentType=ct, count=len(a), type=typ)
    if norm: d['normalized'] = True
    if typ == 'VEC3' and ct == 5126: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    J['accessors'].append(d); return len(J['accessors'])-1
def soften(P_, N_, v, r, dot):
    """averages vertex light over neighbours facing the same way, so large soft triangles do not show as facets; buried points are ignored"""
    from scipy.spatial import cKDTree
    T = cKDTree(P_); out = v.copy(); pr = T.query_pairs(r, output_type='ndarray')
    if not len(pr): return v
    a, b = pr[:, 0], pr[:, 1]; ok = (N_[a]*N_[b]).sum(1) > dot; a, b = a[ok], b[ok]; w = (1-(np.linalg.norm(P_[a]-P_[b], axis=1)/r)**2)**2
    for _ in range(2):
        lit = (out.sum(1) > 1e-5)*1.0+1e-6; S_ = out*lit[:, None]; W_ = lit.copy(); np.add.at(S_, a, out[b]*(w*lit[b])[:, None]); np.add.at(S_, b, out[a]*(w*lit[a])[:, None]); np.add.at(W_, a, w*lit[b]); np.add.at(W_, b, w*lit[a]); out = S_/W_[:, None]
    return out
SOFT = dict(recl=(.06, .2), stoolhide=(.06, .2), pillowcloth=(.09, .1), foil=(.06, .3))
def tangents(co, vi, no, uv, lp):
    """per-corner tangents the way the normal map baker makes them, so low-poly upholstery shades smoothly"""
    t = lp.reshape(-1, 3); p = co[vi[t]]; u = uv[t]; e1, e2 = p[:, 1]-p[:, 0], p[:, 2]-p[:, 0]; d1, d2 = u[:, 1]-u[:, 0], u[:, 2]-u[:, 0]; det = d1[:, 0]*d2[:, 1]-d2[:, 0]*d1[:, 1]; s = np.where(det < 0, -1., 1.); T = (e1*d2[:, 1:2]-e2*d1[:, 1:2])*s[:, None]; T /= np.maximum(1e-9, np.linalg.norm(T, axis=1, keepdims=True)); n = no[lp]; T = np.repeat(T, 3, 0); s3 = np.repeat(s, 3)
    ang = np.stack([np.arccos(np.clip(((a/np.maximum(1e-9, np.linalg.norm(a, axis=1, keepdims=True)))*(b/np.maximum(1e-9, np.linalg.norm(b, axis=1, keepdims=True)))).sum(1), -1, 1)) for a, b in ((p[:, 1]-p[:, 0], p[:, 2]-p[:, 0]), (p[:, 2]-p[:, 1], p[:, 0]-p[:, 1]), (p[:, 0]-p[:, 2], p[:, 1]-p[:, 2]))], 1).ravel()
    key = np.concatenate([np.round(co[vi[lp]]*2e4), np.round(n*40), np.round(uv[lp]*8192), s3[:, None]], 1).astype('i4'); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); T = T-n*(T*n).sum(1, keepdims=True); T /= np.maximum(1e-9, np.linalg.norm(T, axis=1, keepdims=True)); A = np.stack([np.bincount(inv, T[:, i]*ang) for i in range(3)], 1)[inv]; A /= np.maximum(1e-9, np.linalg.norm(A, axis=1, keepdims=True)); return np.concatenate([A, s3[:, None]], 1).astype('f4')
LU = np.array([.2126, .7152, .0722]); ZA = {z['atlas']: i for i, z in enumerate(m.ZONES)}; ZV = {z['vertex']: i for i, z in enumerate(m.ZONES)}
for kind, o in obs.items():
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops); g = lambda c, p, n, t='f4': (lambda a: (c.foreach_get(p, a), a.reshape(-1, n))[1])(np.zeros(len(c)*n, t)); co = g(me.vertices, 'co', 3); vi = g(me.loops, 'vertex_index', 1, 'i4')[:, 0]; no = g(me.corner_normals, 'vector', 3); u0 = g(me.uv_layers['UV0'].data, 'uv', 2); nlp = g(me.polygons, 'loop_total', 1, 'i4')[:, 0]; st = np.concatenate([[0], np.cumsum(nlp)[:-1]]); tri = g(me.loop_triangles, 'loops', 3, 'i4'); tm = g(me.loop_triangles, 'material_index', 1, 'i4')[:, 0]; L = []
    lm = g(me.uv_layers['LM'].data, 'uv', 2) if kind in ZA else None
    if kind in ZV:
        zi = ZV[kind]; key = np.concatenate([vi[:, None], np.round(no*6).astype('i4')], 1); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv); gs = m.ZONES[zi]['groups']; V_ = np.stack([np.bincount(inv, np.load(f'{W}/{kind}_{q}.npy')@LU)/cnt for q in gs], 1); _, f1 = np.unique(inv, return_index=True); PV, NV = co[vi[f1]], no[f1]; lmat = np.repeat(g(me.polygons, 'material_index', 1, 'i4')[:, 0], nlp)[f1]; names = [q.name for q in me.materials]; soft = np.zeros(len(f1), bool)
        for mn, (r_, dt) in SOFT.items():
            s_ = np.isin(lmat, [i for i, q in enumerate(names) if q == mn]); soft |= s_
            if s_.any(): V_[s_] = soften(PV[s_], NV[s_], V_[s_], r_, dt)
        V_[~soft] = soften(PV[~soft], NV[~soft], V_[~soft], .018, .8); ch = [np.sqrt(np.clip(V_[:, i]/hi, 0, 1))[inv] for i, hi in enumerate(SZ[zi]['range'])]
        L = [np.stack(ch[i:i+3], 1) for i in range(0, len(ch), 3)]
    nm = [q.name for q in me.materials]; tm = np.array([nm.index(q) for q in nm])[tm]
    for mi in np.unique(tm):
        mn = me.materials[mi].name; lp = tri[tm == mi].ravel(); d = k.MATS[mn]; plain = not any(q in d for q in ('map', 'n', 'rm', 'film')); uu = np.zeros_like(u0[lp]) if plain else u0[lp]; n_ = no[lp]/np.maximum(1e-6, np.linalg.norm(no[lp], axis=1, keepdims=True)); cols = [co[vi[lp]], n_, uu]+([lm[lp]] if lm is not None else [])+[x[lp] for x in L]; sc = [2e4, 24, 8192]+([6e4] if lm is not None else [])+[63]*len(L); TG = tangents(co, vi, no, u0, lp) if d.get('uv') == 'own' and 'n' in d else None
        if TG is not None: cols.append(TG); sc.append(12)
        row = np.concatenate([np.round(c*s).astype('i4') for c, s in zip(cols, sc)], 1); _, first, inv = np.unique(row, axis=0, return_index=True, return_inverse=True); s = lp[first]; inv = inv.ravel().astype('u4'); fl = lambda a: np.stack([a[:, 0], 1-a[:, 1]], 1).astype('f4'); yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype('f4')
        at = dict(POSITION=acc(yup(co[vi[s]]), 'VEC3', 5126), NORMAL=acc(yup(no[s]), 'VEC3', 5126))
        if TG is not None: x = TG[first]; at['TANGENT'] = acc(np.stack([x[:, 0], x[:, 2], -x[:, 1], x[:, 3]], 1).astype('f4'), 'VEC4', 5126)
        if not plain: at['TEXCOORD_0'] = acc(np.round(fl(u0[s])*8192).astype('f4')/8192, 'VEC2', 5126)
        if lm is not None: at['TEXCOORD_1'] = acc(fl(lm[s]), 'VEC2', 5126)
        for i, x in enumerate(L): at[f'_L{i}'] = acc(np.concatenate([(np.round(x[s]*84)*255/84+.5).clip(0, 255).astype('u1'), np.full((len(s), 1), 255, 'u1')], 1), 'VEC4', 5121, True)
        if mn not in mats: mats[mn] = len(J['materials']); J['materials'].append(dict(name=mn))
        J['meshes'].append(dict(name=f'{kind}:{mn}', primitives=[dict(attributes=at, indices=acc(inv, 'SCALAR', 5125, tgt=34963), material=mats[mn])])); J['nodes'].append(dict(name=f'{kind}:{mn}', mesh=len(J['meshes'])-1)); J['scenes'][0]['nodes'].append(len(J['nodes'])-1); tot += len(lp)//3
b = b''.join(chunks); J['buffers'] = [dict(byteLength=len(b))]; j = json.dumps(J).encode(); j += b' '*(-len(j) % 4); open(f'{W}/raw.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(j)+len(b))+struct.pack('<II', len(j), 0x4E4F534A)+j+struct.pack('<II', len(b), 0x004E4942)+b)
flat = lambda s: [s[0], -s[3], s[2], -s[1]]; json.dump(dict(zones=SZ, zoneOf={**{z['atlas']: i for i, z in enumerate(m.ZONES)}, **{z['vertex']: i for i, z in enumerate(m.ZONES)}}, views=[dict(name=v['name'], at=Y(v['at']), aim=Y(v['aim'])) for v in m.VIEWS], solid=[flat(s) for s in k.SOLID], levels=[[*flat(l[:4]), l[4]] for l in m.LEVELS], stars=[[s[0], s[1], s[2], s[3]] for s in m.stars()], starz=3.618, mats={n: k.MATS[n] for n in mats}, screen=dict(x0=1.37, x1=6.03, z0=.915, z1=2.865, y=.5)), open(f'{O}/scene.json', 'w'), separators=(',', ':'))
log('tris', tot, 'draws', len(J['meshes'])); os.system(f'node {k.HERE}/pack_theater.mjs {W}/raw.glb {O}/model.glb'); gf = f'{O}/model.glb'; open(gf+'.gz', 'wb').write(gzip.compress(open(gf, 'rb').read(), 9, mtime=0)); os.remove(gf); log('done', os.path.getsize(gf+'.gz'))
