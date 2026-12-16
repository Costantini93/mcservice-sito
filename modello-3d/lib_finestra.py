# Libreria di costruzione per la finestra da tetto a bilico 78x98 cm.
# Tutte le quote delle sezioni sono in millimetri: (u, d)
#   u = distanza verso l'interno dal filo esterno del pezzo (in pianta)
#   d = profondita' dal piano esterno del telaio (d<0 verso l'esterno / cielo)
# Convenzione mondo: X larghezza, Z altezza, Y profondita' (-Y = esterno). y = (d-56) mm.
import bpy, bmesh, math, random
from mathutils import Vector

MM = 0.001
D0 = 56.0          # profondita' del centro (origine)
TILE = 0.6         # metri coperti da una ripetizione della texture del legno

W_F, H_F = 780.0, 980.0        # telaio, misure esterne
GAP = 53.0                      # filo esterno anta rispetto al filo esterno telaio
W_S, H_S = W_F - 2*GAP, H_F - 2*GAP   # anta 674 x 874
GLASS_IN = 10.0                 # bordo vetro rispetto al filo anta
W_G, H_G = W_S - 2*GLASS_IN, H_S - 2*GLASS_IN
PIVOT_D = 40.0                  # profondita' asse di bilico

# ---------------------------------------------------------------- sezioni
# Telaio fisso: battuta esterna, scanalatura clip rivestimento, scanalatura
# laterale per pannelli interni, smusso interno a 45 gradi.
SEC_TELAIO = [(0,0),(20,0),(20,5),(26,5),(26,0),(50,0),(50,104),(42,112),
              (0,112),(0,92),(6,92),(6,86),(0,86)]
# Listello di battuta (riportato sul telaio, giunti a 45 gradi)
SEC_BATTUTA = [(50,84),(58,84),(58,92),(56,94),(50,94)]
# Anta: rialzo d'appoggio vetro, piano di posa vetro, sede guarnizione laterale,
# scanalatura anticondensa, grande smusso interno.
SEC_ANTA = [(0,2),(8,2),(8,8),(60,8),(60,66),(46,80),(0,80),(0,50),(5,50),
            (5,44),(0,44)]


def sheet(pts, t):
    """Lamiera: spessore t centrato sulla polilinea pts -> poligono chiuso."""
    n = len(pts); segn = []
    for i in range(n-1):
        (x0,y0),(x1,y1) = pts[i], pts[i+1]
        L = math.hypot(x1-x0, y1-y0)
        segn.append((-(y1-y0)/L, (x1-x0)/L))
    off = []
    for i in range(n):
        if i == 0: nx, ny = segn[0]
        elif i == n-1: nx, ny = segn[-1]
        else:
            a, b = segn[i-1], segn[i]
            mx, my = a[0]+b[0], a[1]+b[1]; ml = math.hypot(mx, my)
            mx, my = mx/ml, my/ml
            c = mx*a[0]+my*a[1]; s = 1/max(c, 0.25)
            nx, ny = mx*s, my*s
        off.append((nx, ny))
    h = t/2
    left = [(p[0]+o[0]*h, p[1]+o[1]*h) for p, o in zip(pts, off)]
    right = [(p[0]-o[0]*h, p[1]-o[1]*h) for p, o in zip(pts, off)]
    return left + right[::-1]

# Rivestimenti in alluminio (spessore 1,5 mm)
SEC_RIV_TELAIO = sheet([(-2.25,44),(-2.25,-2.25),(40,-2.25),(45.5,-13),(49.5,-13)], 1.5)
SEC_RIV_ANTA   = sheet([(-1.25,14),(-1.25,-24.25),(19.5,-24.25),(22.5,-21.6)], 1.5)   # u anta
SEC_CAPPUCCIO  = sheet([(66,-26.5),(62,-31),(-6,-31),(-11,-26),(-11,30),(-16,36)], 1.5)
SEC_GOCCIOL    = sheet([(76,-26.2),(-6,-26.2),(-13,-19),(-13,-6),(-17.5,-2.5)], 1.5)
# Guarnizioni
SEC_GU_BATTUTA = [(51,84),(57,84),(57,82.5),(56,81),(54,80.4),(52,81),(51,82.5)]   # bulbo
SEC_GU_ANTA_LAT = [(5,45),(5,49),(0,49),(-2,48.6),(-3,47),(-2,45.4),(0,45)]       # u anta
SEC_GU_VETRO_EST = [(11,-21),(21,-21),(21,-22.2),(18.5,-23.4),(12.5,-23.4),(11,-22.4)]
SEC_GU_VETRO_POSA = [(10.5,5.76),(20,5.76),(20,8),(10.5,8)]                        # u anta
# Vetrocamera (u dal bordo vetro)
SEC_DISTANZIALE = [(5,-15),(6.5,-16.5),(13,-16.5),(13,-1.5),(6.5,-1.5),(5,-3)]
SEC_SIGILLANTE = [(0.4,-16.9),(5,-16.9),(5,-1.1),(0.4,-1.1)]
# Raccordo (u dal filo esterno telaio)
SEC_SCOSS_LAT = sheet([(-0.8,8),(-0.8,47),(-100,47),(-104,39)], 0.6)
SEC_SCOSS_SUP = sheet([(-0.8,6),(-0.8,47),(-180,47),(-184,39)], 0.6)

SIDES = {
    'b': dict(c=(0,-1), t=(1,0),  n=(0,1),  half='W'),
    'r': dict(c=(1,0),  t=(0,1),  n=(-1,0), half='H'),
    't': dict(c=(0,1),  t=(-1,0), n=(0,-1), half='W'),
    'l': dict(c=(-1,0), t=(0,-1), n=(1,0),  half='H'),
}


def _perim(sec):
    P = [0.0]
    for i in range(len(sec)):
        a, b = sec[i], sec[(i+1) % len(sec)]
        P.append(P[-1] + math.hypot(b[0]-a[0], b[1]-a[1]))
    return P


def add_piece(bm, sec, side, W, H, mode='miter', jw=0.0, ox=0.0, oz=0.0,
              long_mat=0, end_mat=1, seed=0, d_off=0.0, uvscale=TILE):
    """Estrude la sezione lungo un lato del rettangolo W x H (mm).
    mode: 'miter' giunto a 45 gradi, 'full' intero, 'between' tra traversi
    (lunghezza ridotta di jw), 'fixed' semi-lunghezza = jw."""
    s = SIDES[side]
    hw, hh = W/2, H/2
    half = hw if s['half'] == 'W' else hh
    cx = ox + s['c'][0]*hw; cz = oz + s['c'][1]*hh
    rnd = random.Random(seed)
    du, dv = rnd.random()*7, rnd.random()*7
    uv = bm.loops.layers.uv.verify()
    rows = []; along = []
    for sgn in (-1, 1):
        row = []; al = []
        for (u, d) in sec:
            if mode == 'miter': e = half - u
            elif mode == 'full': e = half
            elif mode == 'between': e = half - jw
            else: e = jw
            a = sgn*e
            x = cx + s['t'][0]*a + s['n'][0]*u
            z = cz + s['t'][1]*a + s['n'][1]*u
            row.append(bm.verts.new((x*MM, (d + d_off - D0)*MM, z*MM)))
            al.append(a)
        rows.append(row); along.append(al)
    N = len(sec); P = _perim(sec)
    faces = []
    for i in range(N):
        j = (i+1) % N
        f = bm.faces.new((rows[0][i], rows[0][j], rows[1][j], rows[1][i]))
        f.material_index = long_mat
        vv = {rows[0][i]: (along[0][i], P[i]), rows[0][j]: (along[0][j], P[i+1]),
              rows[1][j]: (along[1][j], P[i+1]), rows[1][i]: (along[1][i], P[i])}
        for lp in f.loops:
            a, p = vv[lp.vert]
            lp[uv].uv = (a*MM/uvscale + du, p*MM/uvscale + dv)
        faces.append(f)
    for k, row in enumerate(rows):
        f = bm.faces.new(row if k == 1 else row[::-1])
        f.material_index = end_mat
        for lp, (u, d) in zip(f.loops, sec if k == 1 else sec[::-1]):
            lp[uv].uv = (u*MM/uvscale*3 + du, d*MM/uvscale*3 + dv)
        faces.append(f)
    return faces


def ring(bm, sec, W, H, mode='miter', ox=0, oz=0, seed=0, **kw):
    for i, sd in enumerate('brtl'):
        add_piece(bm, sec, sd, W, H, mode, ox=ox, oz=oz, seed=seed+i, **kw)


def box(bm, x0, x1, y0, y1, z0, z1, mat=0):
    """Parallelepipedo in metri (usato solo per piastre/inserti, poi smussato)."""
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r['verts']:
        v.co = Vector((x0 if v.co.x < 0 else x1, y0 if v.co.y < 0 else y1, z0 if v.co.z < 0 else z1))
    fs = list({f for v in r['verts'] for f in v.link_faces})
    for f in fs: f.material_index = mat
    return r['verts']


def cyl(bm, center, axis, r, length, seg=16, mat=0):
    from mathutils import Matrix
    res = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=length)
    ax = Vector(axis).normalized()
    rot = Vector((0,0,1)).rotation_difference(ax).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(center)) @ rot, verts=res['verts'])
    for f in {f for v in res['verts'] for f in v.link_faces}: f.material_index = mat
    return res['verts']


def get_mat(name, color=(0.5,0.5,0.5,1), rough=0.5, metal=0.0, **extra):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in extra.items(): b.inputs[k].default_value = v
    m.diffuse_color = color
    return m


def new_obj(name, bm, mats, coll=None):
    old = bpy.data.objects.get(name)
    if old:
        me_old = old.data; bpy.data.objects.remove(old); bpy.data.meshes.remove(me_old)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    (coll or bpy.context.scene.collection).objects.link(ob)
    return ob


def finish(ob, width=0.0008, seg=2, angle=35, weld=True):
    """Smusso reale degli spigoli + normali indurite."""
    me = ob.data
    if weld:
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bm.to_mesh(me); bm.free()
    me.shade_smooth()
    m = ob.modifiers.new('Bevel', 'BEVEL')
    m.width = width; m.segments = seg; m.limit_method = 'ANGLE'
    m.angle_limit = math.radians(angle); m.harden_normals = True
    m.use_clamp_overlap = True; m.profile = 0.6
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob]):
        bpy.ops.object.modifier_apply(modifier=m.name)
    return ob


def boolean_cut(ob, cutter_bm, op='DIFFERENCE'):
    me = bpy.data.meshes.new('_cut'); cutter_bm.to_mesh(me); cutter_bm.free()
    c = bpy.data.objects.new('_cut', me); bpy.context.scene.collection.objects.link(c)
    m = ob.modifiers.new('Bool', 'BOOLEAN'); m.object = c; m.operation = op; m.solver = 'EXACT'
    m.use_self = True; m.use_hole_tolerant = True
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob]):
        bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(c); bpy.data.meshes.remove(me)


def tri_count(ob):
    return sum(len(p.vertices)-2 for p in ob.data.polygons)
