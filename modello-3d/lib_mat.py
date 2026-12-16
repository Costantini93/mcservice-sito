# Materiali procedurali -> bake in texture tileabili (base color, roughness, normal)
import bpy, bmesh, math, os

TAU = 2*math.pi


class NB:
    """Piccolo builder di nodi."""
    def __init__(self, nt):
        self.nt = nt; self.x = 0
    def n(self, typ, **props):
        node = self.nt.nodes.new(typ)
        node.location = (self.x, 0); self.x += 40
        for k, v in props.items(): setattr(node, k, v)
        return node
    def link(self, a, b): self.nt.links.new(a, b)
    def math(self, op, a, b=None, clamp=False):
        m = self.n('ShaderNodeMath', operation=op); m.use_clamp = clamp
        self._in(m.inputs[0], a)
        if b is not None: self._in(m.inputs[1], b)
        return m.outputs[0]
    def _in(self, sock, v):
        if isinstance(v, (int, float)): sock.default_value = v
        else: self.link(v, sock)
    def add(self, a, b): return self.math('ADD', a, b)
    def mul(self, a, b): return self.math('MULTIPLY', a, b)
    def mix(self, fac, c1, c2):
        m = self.n('ShaderNodeMix', data_type='RGBA')
        self._in(m.inputs['Factor'], fac)
        for s, c in ((m.inputs[6], c1), (m.inputs[7], c2)):
            if isinstance(c, tuple): s.default_value = c
            else: self.link(c, s)
        return m.outputs[2]


def torus_uv(b):
    """Restituisce (cu, su, cv, sv) = cos/sin di 2*pi*u e 2*pi*v (mappatura periodica)."""
    tc = b.n('ShaderNodeTexCoord'); sep = b.n('ShaderNodeSeparateXYZ')
    b.link(tc.outputs['UV'], sep.inputs[0])
    u, v = sep.outputs[0], sep.outputs[1]
    pu = b.mul(u, TAU); pv = b.mul(v, TAU)
    return (b.math('COSINE', pu), b.math('SINE', pu), b.math('COSINE', pv), b.math('SINE', pv), u, v)


def pnoise(b, T, Ru, Rv, detail=2.0, rough=0.5, off=0.0, kind='noise'):
    cu, su, cv, sv = T[:4]
    comb = b.n('ShaderNodeCombineXYZ')
    b.link(b.add(b.mul(cu, Ru), off), comb.inputs[0])
    b.link(b.mul(su, Ru), comb.inputs[1])
    b.link(b.mul(cv, Rv), comb.inputs[2])
    w = b.add(b.mul(sv, Rv), off*1.7)
    if kind == 'noise':
        t = b.n('ShaderNodeTexNoise', noise_dimensions='4D')
        t.inputs['Scale'].default_value = 1.0
        t.inputs['Detail'].default_value = detail
        t.inputs['Roughness'].default_value = rough
    else:
        t = b.n('ShaderNodeTexVoronoi', voronoi_dimensions='4D')
        t.inputs['Scale'].default_value = 1.0
    b.link(comb.outputs[0], t.inputs['Vector']); b.link(w, t.inputs['W'])
    return t


def make_bake_mat(name, builder):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    b = NB(nt)
    col, rough, height, bump_strength = builder(b)
    out = b.n('ShaderNodeOutputMaterial')
    return m, b, col, rough, height, bump_strength, out


# ------------------------------------------------------------------ legno
def wood_long(b):
    T = torus_uv(b)
    n1 = pnoise(b, T, 0.45, 2.2, 3, 0.5, 0.0).outputs['Fac']        # archi a cattedrale (lenti lungo U)
    n2 = pnoise(b, T, 1.0, 10.0, 2, 0.5, 5.0).outputs['Fac']
    fib = pnoise(b, T, 2.5, 520.0, 3, 0.65, 11.0).outputs['Fac']    # fibre lungo U
    big = pnoise(b, T, 0.6, 1.5, 1, 0.5, 23.0).outputs['Fac']       # variazione tono
    v = T[5]
    ph = b.add(b.add(b.mul(v, 84.0), b.mul(n1, 5.0)), b.mul(n2, 0.25))
    s = b.math('SINE', b.mul(ph, TAU))
    t = b.mul(b.add(s, 1.0), 0.5)
    late = b.math('POWER', t, 3.2)                                  # legno tardivo
    early = (0.80, 0.61, 0.38, 1); latec = (0.66, 0.42, 0.19, 1)
    c = b.mix(late, early, latec)
    c = b.mix(b.mul(b.add(big, -0.5), 1.2), c, (0.70, 0.47, 0.24, 1))
    c = b.mix(b.mul(fib, 0.35), c, (0.62, 0.40, 0.19, 1))
    rough = b.add(b.add(0.34, b.mul(late, 0.10)), b.mul(fib, 0.06))
    height = b.add(b.mul(late, 0.5), b.mul(fib, 0.5))
    return c, rough, height, 0.12


def wood_end(b):
    tc = b.n('ShaderNodeTexCoord'); sep = b.n('ShaderNodeSeparateXYZ')
    b.link(tc.outputs['UV'], sep.inputs[0])
    du = b.add(sep.outputs[0], 0.45); dv = b.add(sep.outputs[1], 0.85)
    r = b.math('SQRT', b.add(b.mul(du, du), b.mul(dv, dv)))
    nz = b.n('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6
    b.link(tc.outputs['UV'], nz.inputs['Vector'])
    ph = b.add(b.mul(r, 70.0), b.mul(nz.outputs['Fac'], 1.2))
    t = b.mul(b.add(b.math('SINE', b.mul(ph, TAU)), 1.0), 0.5)
    late = b.math('POWER', t, 4.0)
    pores = b.n('ShaderNodeTexNoise'); pores.inputs['Scale'].default_value = 900; pores.inputs['Detail'].default_value = 1
    b.link(tc.outputs['UV'], pores.inputs['Vector'])
    c = b.mix(late, (0.66, 0.44, 0.22, 1), (0.40, 0.21, 0.08, 1))
    c = b.mix(b.mul(pores.outputs['Fac'], 0.4), c, (0.35, 0.2, 0.08, 1))
    rough = b.add(0.55, b.mul(late, 0.1))
    height = b.add(b.mul(late, 0.4), b.mul(pores.outputs['Fac'], 0.8))
    return c, rough, height, 0.25


# ------------------------------------------------------------------ vernici e metalli
def paint(base, r0, peel=60.0, strength=0.06, var=0.03):
    def f(b):
        T = torus_uv(b)
        n = pnoise(b, T, peel, peel, 2, 0.5, 3.0).outputs['Fac']
        lo = pnoise(b, T, 2.0, 2.0, 2, 0.5, 9.0).outputs['Fac']
        darker = tuple(max(0, x*0.85) for x in base[:3]) + (1,)
        c = b.mix(b.mul(lo, var*10), base, darker)
        rough = b.add(r0, b.mul(b.add(lo, -0.5), 0.08))
        return c, rough, n, strength
    return f


def rubber(b):
    T = torus_uv(b)
    n = pnoise(b, T, 90, 90, 3, 0.6, 1.0).outputs['Fac']
    c = b.mix(b.mul(n, 0.3), (0.018, 0.018, 0.018, 1), (0.03, 0.03, 0.03, 1))
    return c, b.add(0.78, b.mul(n, 0.12)), n, 0.08


def galvanized(b):
    T = torus_uv(b)
    vo = pnoise(b, T, 9, 9, kind='voronoi')
    n = pnoise(b, T, 50, 50, 2, 0.5, 4.0).outputs['Fac']
    c = b.mix(b.mul(vo.outputs['Color'], 0.35), (0.66, 0.67, 0.68, 1), (0.5, 0.51, 0.53, 1))
    rough = b.add(0.25, b.mul(vo.outputs['Distance'], 0.25))
    return c, rough, n, 0.03


def glass(b):
    T = torus_uv(b)
    n = pnoise(b, T, 4, 4, 4, 0.6, 2.0).outputs['Fac']
    smudge = b.math('POWER', n, 6.0)
    return (0.86, 0.93, 0.90, 1), b.add(0.02, b.mul(smudge, 0.12)), n, 0.0


# ------------------------------------------------------------------ bake
def bake_plane():
    ob = bpy.data.objects.get('_bakeplane')
    if ob: return ob
    bm = bmesh.new()
    vs = [bm.verts.new(c) for c in ((0,0,0),(1,0,0),(1,1,0),(0,1,0))]
    f = bm.faces.new(vs); uv = bm.loops.layers.uv.verify()
    for lp, c in zip(f.loops, ((0,0),(1,0),(1,1),(0,1))): lp[uv].uv = c
    me = bpy.data.meshes.new('_bakeplane'); bm.to_mesh(me)
    ob = bpy.data.objects.new('_bakeplane', me); ob.location = (10, 10, 0)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _img(name, size, noncolor, folder):
    im = bpy.data.images.get(name)
    if im: bpy.data.images.remove(im)
    im = bpy.data.images.new(name, size, size, alpha=False)
    im.colorspace_settings.name = 'Non-Color' if noncolor else 'sRGB'
    im.filepath_raw = os.path.join(folder, name + '.png'); im.file_format = 'PNG'
    return im


def bake_tile(key, builder, size, folder):
    sc = bpy.context.scene
    pl = bake_plane()
    m, b, col, rough, height, strength, out = make_bake_mat('_bake_' + key, builder)
    pl.data.materials.clear(); pl.data.materials.append(m)
    # isola il piano
    hidden = []
    for o in sc.objects:
        if o is not pl and not o.hide_render:
            o.hide_render = True; hidden.append(o)
    for o in sc.objects: o.select_set(False)
    pl.select_set(True); bpy.context.view_layer.objects.active = pl
    tex = b.n('ShaderNodeTexImage'); m.node_tree.nodes.active = tex
    emis = b.n('ShaderNodeEmission')
    b.link(emis.outputs[0], out.inputs['Surface'])
    res = {}
    for kind, sock, nc in (('col', col, False), ('rough', rough, True)):
        im = _img(f'{key}_{kind}', size, nc, folder); tex.image = im
        if isinstance(sock, tuple): emis.inputs['Color'].default_value = sock
        else: b.link(sock, emis.inputs['Color'])
        sc.cycles.samples = 1
        bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True)
        im.save(); res[kind] = im
    # normal
    bsdf = b.n('ShaderNodeBsdfPrincipled'); bump = b.n('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = 0.002
    if not isinstance(height, (int, float)): b.link(height, bump.inputs['Height'])
    b.link(bump.outputs[0], bsdf.inputs['Normal']); b.link(bsdf.outputs[0], out.inputs['Surface'])
    im = _img(f'{key}_nrm', size, True, folder); tex.image = im
    sc.cycles.samples = 4
    bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', margin=0, use_clear=True)
    im.save(); res['nrm'] = im
    for o in hidden: o.hide_render = False
    return res


def gltf_output_group():
    g = bpy.data.node_groups.get('glTF Material Output')
    if g: return g
    g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    g.nodes.new('NodeGroupInput')
    return g


def pbr_material(name, maps, metallic=0.0, ao=None, transmission=0.0, ior=1.5, nstrength=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); out.location = (600, 0)
    bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); bs.location = (250, 0)
    nt.links.new(bs.outputs[0], out.inputs['Surface'])
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'UVMap'; uvn.location = (-700, 0)
    y = 300
    for kind, sock in (('col', 'Base Color'), ('rough', 'Roughness'), ('nrm', None)):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = maps[kind]; t.location = (-350, y); y -= 300
        nt.links.new(uvn.outputs[0], t.inputs[0])
        if sock == 'Roughness':
            sep = nt.nodes.new('ShaderNodeSeparateColor'); sep.location = (-50, y+300)
            nt.links.new(t.outputs[0], sep.inputs[0]); nt.links.new(sep.outputs[1], bs.inputs['Roughness'])
        elif sock:
            nt.links.new(t.outputs[0], bs.inputs[sock])
        else:
            nm = nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'UVMap'; nm.location = (-50, y+300)
            nm.inputs['Strength'].default_value = nstrength
            nt.links.new(t.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
    bs.inputs['Metallic'].default_value = metallic
    if transmission:
        bs.inputs['Transmission Weight'].default_value = transmission
        bs.inputs['IOR'].default_value = ior
    if ao is not None:
        uv2 = nt.nodes.new('ShaderNodeUVMap'); uv2.uv_map = 'UV_AO'; uv2.location = (-700, -900)
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = ao; t.location = (-350, -900)
        nt.links.new(uv2.outputs[0], t.inputs[0])
        sep = nt.nodes.new('ShaderNodeSeparateColor'); sep.location = (-50, -900)
        nt.links.new(t.outputs[0], sep.inputs[0])
        gn = nt.nodes.new('ShaderNodeGroup'); gn.node_tree = gltf_output_group(); gn.location = (250, -900)
        nt.links.new(sep.outputs[0], gn.inputs['Occlusion'])
    return m
