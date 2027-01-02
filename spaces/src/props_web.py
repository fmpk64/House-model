"""The full-detail designs of props_hi.py, reduced for phones. Same function names as props_shop / props_lobby, so the
space scripts just import this last. N is the triangle budget per prop: generous for the pieces you walk up to,
tight for the ones repeated all over the room."""
import kit as K, props_hi as P, props_lobby as L0
N = dict(turntable=13500, tube_amp=18000, integrated_amp=5600, headphones=4600, bookshelf_speaker=3600, tower_speaker=12000, reel_deck=16000, lounge_chair=15000, side_table=3800, track_head=2400, plant=15000, terminal=9000, bag=12500, books=2000, mug=2600,
         reception_desk=24500, monitor=15000, flowers=19000, swivel_chair=14000, sofa=30000, coffee_table=2200, revolving_door=24000, elevator=9500, planter_tree=27000, street_lamp=11000, bollard=2000, bowl=2600, bulb_string=36000, exchange=95000)
SPLIT = dict(lounge_chair=('walnutfine', .11), elevator=('bronze', .5), elevator2=('bronze', .5))      # long plain parts whose only corners sit inside a joint would bake black
def split(p, q):
    import bmesh
    if not q: return
    for _ in range(3):
        e = [e for e in p.bm.edges if e.calc_length() > q[1] and any(p.slots[f.material_index] == q[0] for f in e.link_faces)]
        if e: bmesh.ops.subdivide_edges(p.bm, edges=e, cuts=1)
        bmesh.ops.triangulate(p.bm, faces=[f for f in p.bm.faces if len(f.verts) > 4])
def web(name, mod=P):
    fn = getattr(mod, name)
    def f(*a, **k):
        if K.HI: return fn(*a, **k)
        old = set(K.Prop.all); K.GEO = True
        try: r = fn(*a, **k)
        finally: K.GEO = False
        for n in set(K.Prop.all)-old: K.budget(K.Prop.all[n], N.get(n, N.get(name, 9999))); K.orient(K.Prop.all[n]); split(K.Prop.all[n], SPLIT.get(n))
        return r
    f.__doc__ = fn.__doc__; return f
for _n in N:
    if hasattr(P, _n): globals()[_n] = web(_n)
def reception_desk(*a, _f=reception_desk, **k):
    """the 190 thin flutes take light per vertex, so they don't eat up the room's light map"""
    import bmesh; p = _f(*a, **k)
    if K.HI: return p
    q = K.Prop(p.name+'_flutes'); i = p.slots.index('bronzeflute'); q.bm.free(); q.bm = p.bm.copy(); q.uv = q.bm.loops.layers.uv[p.uv.name]; q.slots = list(p.slots)
    for b, c in ((p.bm, True), (q.bm, False)): bmesh.ops.delete(b, geom=[f for f in b.faces if (f.material_index == i) == c], context='FACES')
    put = p.put
    def both(*a, **k): q.put(*a, **k); return put(*a, **k)
    p.put = both; return p
exchange = web('exchange', L0); small_things = web('small_things')
__all__ = [n for n in N if n in globals()]+['small_things']
