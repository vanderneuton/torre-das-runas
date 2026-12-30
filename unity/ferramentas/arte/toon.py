"""Peças para desenhar ícones em 3D no Blender com cara de desenho animado: cor chapada em três tons e linha preta em volta."""
import math, bpy
from mathutils import Vector, Matrix, Euler
R = math.radians
LINHA = 0.05
_mats = {}


def novo():
    bpy.ops.wm.read_factory_settings(use_empty=True); _mats.clear()


def rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def cor(h, brilho=0, aceso=False):
    """Tinta em três tons; brilho = mancha de luz (metal, cristal); aceso = não escurece."""
    k = (h, brilho, aceso)
    if k in _mats: return _mats[k]
    m = bpy.data.materials.new(h); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = t.nodes; l = t.links; base = rgb(h)
    geo = n.new('ShaderNodeNewGeometry'); dot = n.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = Vector((-0.45, -0.72, 0.62)).normalized(); l.new(geo.outputs['Normal'], dot.inputs[0])
    ma = n.new('ShaderNodeMapRange'); ma.inputs[1].default_value = -1; ma.inputs[2].default_value = 1; l.new(dot.outputs['Value'], ma.inputs[0]); r = n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements
    esc = [x * f for x, f in zip(base, (0.36, 0.30, 0.50))]; meio = [x * f for x, f in zip(base, (0.70, 0.64, 0.80))]; claro = [min(1, x + (1 - x) * 0.34) for x in base]
    tons = [(0, base), (0.93, claro)] if aceso else [(0, esc), (0.47, meio), (0.735, base), (0.955, claro)]
    if brilho: tons = tons[:-1] + [(0.93, claro), (0.985, (1, 1, 1))]
    while len(e) < len(tons): e.new(0.5)
    for a, (p, c) in zip(e, tons): a.position = p; a.color = (*c, 1)
    l.new(ma.outputs[0], r.inputs[0]); em = n.new('ShaderNodeEmission'); l.new(r.outputs[0], em.inputs[0]); o = n.new('ShaderNodeOutputMaterial'); l.new(em.outputs[0], o.inputs[0]); _mats[k] = m; return m


def preto():
    if 'linha' in _mats: return _mats['linha']
    m = bpy.data.materials.new('linha'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = t.nodes; l = t.links; g = n.new('ShaderNodeNewGeometry'); lp = n.new('ShaderNodeLightPath'); tr = n.new('ShaderNodeBsdfTransparent'); em = n.new('ShaderNodeEmission'); em.inputs[0].default_value = (*rgb('#0c0e1a'), 1); mx = n.new('ShaderNodeMixShader'); o = n.new('ShaderNodeOutputMaterial')
    l.new(g.outputs['Backfacing'], mx.inputs[0]); l.new(em.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0]); _mats['linha'] = m; return m


def pronto(o, m, chanfro=0, linha=None, lisa=False, seg=2):
    o.data.materials.clear(); o.data.materials.append(m)
    if chanfro: b = o.modifiers.new('b', 'BEVEL'); b.width = chanfro; b.segments = seg; b.limit_method = 'ANGLE'
    for p in o.data.polygons: p.use_smooth = lisa
    linha = LINHA if linha is None else linha
    if linha > 0:
        bpy.context.view_layer.update(); d = o.copy(); d.data = o.data.copy(); bpy.context.collection.objects.link(d); d.data.materials.clear(); d.data.materials.append(preto()); d.parent = o.parent
        for x in list(d.modifiers):
            if x.type == 'BEVEL' and chanfro: x.segments = 2
        for p in d.data.polygons: p.use_smooth = True
        s = d.modifiers.new('casca', 'DISPLACE'); s.strength = linha; s.mid_level = 0; f = d.modifiers.new('vira', 'NODES'); f.node_group = _vira(); o['casca'] = d.name
    return o


def _vira():
    if 'vira' in bpy.data.node_groups: return bpy.data.node_groups['vira']
    g = bpy.data.node_groups.new('vira', 'GeometryNodeTree'); g.interface.new_socket('G', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('G', in_out='OUTPUT', socket_type='NodeSocketGeometry'); a = g.nodes.new('NodeGroupInput'); f = g.nodes.new('GeometryNodeFlipFaces'); b = g.nodes.new('NodeGroupOutput'); g.links.new(a.outputs[0], f.inputs[0]); g.links.new(f.outputs[0], b.inputs[0]); return g


def _malha(nome, v, f):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(x) for x in v], [], f); me.update(); o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o)
    import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return o


# Eixos: x para a direita, y para longe de quem olha, z para cima.
def _poe(o, p, gira=(0, 0, 0)): o.matrix_world = GRUPO[-1] @ Matrix.Translation(Vector(p)) @ Euler([R(a) for a in gira]).to_matrix().to_4x4(); return o


GRUPO = [Matrix.Identity(4)]


class grupo:
    """Move, gira e aumenta tudo o que for feito dentro dele."""
    def __init__(s, p=(0, 0, 0), gira=(0, 0, 0), t=1): s.m = Matrix.Translation(Vector(p)) @ Euler([R(a) for a in gira]).to_matrix().to_4x4() @ Matrix.Scale(t, 4)
    def __enter__(s): GRUPO.append(GRUPO[-1] @ s.m)
    def __exit__(s, *a): GRUPO.pop()


def caixa(p, t, c, gira=(0, 0, 0), chanfro=0.04, **k):
    x, y, z = (a / 2 for a in t); v = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    return pronto(_poe(_malha('caixa', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]), p, gira), c, chanfro, **k)


def torno(p, perfil, c, lados=28, gira=(0, 0, 0), chanfro=0, lisa=True, **k):
    """Perfil (raio, altura) girado em volta do eixo de pé."""
    v, f, n = [], [], lados
    for r, z in perfil: v += [(max(r, 1e-6) * math.cos(2 * math.pi * i / n + math.pi / n), max(r, 1e-6) * math.sin(2 * math.pi * i / n + math.pi / n), z) for i in range(n)]
    for j in range(len(perfil) - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    f += [tuple(range(n)), tuple((len(perfil) - 1) * n + i for i in range(n))]; o = pronto(_poe(_malha('torno', v, f), p, gira), c, chanfro, lisa=lisa, **k)
    if lisa: _quina(o)
    return o


def _quina(o, ang=38):
    m = o.modifiers.new('q', 'EDGE_SPLIT'); m.split_angle = R(ang)


def bola(p, r, c, gira=(0, 0, 0), lados=28, **k):
    r = (r, r, r) if isinstance(r, (int, float)) else r; v, f, a = [], [], lados // 2
    for j in range(a + 1):
        t = math.pi * j / a; v += [(r[0] * math.sin(t) * math.cos(2 * math.pi * i / lados), r[1] * math.sin(t) * math.sin(2 * math.pi * i / lados), r[2] * math.cos(t)) for i in range(lados)]
    for j in range(a): f += [(j * lados + i, j * lados + (i + 1) % lados, (j + 1) * lados + (i + 1) % lados, (j + 1) * lados + i) for i in range(lados)]
    return pronto(_poe(_malha('bola', v, f), p, gira), c, 0, lisa=True, **k)


def placa(p, pts, grossa, c, gira=(0, 0, 0), chanfro=0.03, **k):
    """Contorno (x, z) com grossura, de frente para quem olha."""
    n = len(pts); v = [(x, -grossa / 2, z) for x, z in pts] + [(x, grossa / 2, z) for x, z in pts]; f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return pronto(_poe(_malha('placa', v, f), p, gira), c, chanfro, **k)


def tubo(pts, raio, c, lados=12, **k):
    """Tubo que passa pelos pontos (raio: número ou lista)."""
    P = [Vector(p) for p in pts]; n = len(P); rs = raio if isinstance(raio, (list, tuple)) else [raio]; rs = [rs[0] + (rs[-1] - rs[0]) * i / max(1, n - 1) if len(rs) < n else rs[i] for i in range(n)]; v, f = [], []; ant = None
    for i in range(n):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); u = (ant - d * ant.dot(d)).normalized() if ant is not None else d.orthogonal().normalized(); ant = u; w = d.cross(u); v += [P[i] + (u * math.cos(2 * math.pi * j / lados) + w * math.sin(2 * math.pi * j / lados)) * max(rs[i], 1e-4) for j in range(lados)]
    for i in range(n - 1): f += [(i * lados + j, i * lados + (j + 1) % lados, (i + 1) * lados + (j + 1) % lados, (i + 1) * lados + j) for j in range(lados)]
    f += [tuple(range(lados)), tuple((n - 1) * lados + j for j in range(lados))]; return pronto(_poe(_malha('tubo', v, f), (0, 0, 0)), c, 0, lisa=True, **k)


def curva(pts, n=6, fecha=False):
    r, m = [], len(pts)
    for i in range(m if fecha else m - 1):
        a, b, c, d = (pts[(i + k - 1) % m] if fecha else pts[max(0, min(m - 1, i + k - 1))] for k in range(4))
        for j in range(n): t = j / n; r.append(tuple(0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3) for e in range(len(b))))
    return r if fecha else r + [tuple(pts[-1])]


def arco(r, a0, a1, n=24, y=0): return [(r * math.cos(R(a0 + (a1 - a0) * i / n)), y, r * math.sin(R(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def estrela(r, dentro=0.5, n=5, g=90): return [((r if i % 2 == 0 else r * dentro) * math.cos(R(g + i * 180 / n)), (r if i % 2 == 0 else r * dentro) * math.sin(R(g + i * 180 / n))) for i in range(2 * n)]
def redondo(pts, q=0.25, n=4):
    """Arredonda as pontas de um contorno."""
    r = []
    for i, b in enumerate(pts):
        a, c = pts[i - 1], pts[(i + 1) % len(pts)]; p = [b[e] + (a[e] - b[e]) * q for e in (0, 1)]; s = [b[e] + (c[e] - b[e]) * q for e in (0, 1)]
        r += [tuple((1 - t) ** 2 * p[e] + 2 * t * (1 - t) * b[e] + t * t * s[e] for e in (0, 1)) for t in (j / n for j in range(n + 1))]
    return r


def gema(p, r, alto, c, lados=6, gira=(0, 0, 0), cinto=0.62, **k): return torno(p, [(0, -alto), (r, alto * (cinto - 0.45)), (r * 0.62, alto * 0.62), (0, alto * 0.86)] if False else [(0, -alto), (r, alto * 0.12), (r * 0.8, alto * 0.5), (0, alto)], c, lados, gira, lisa=False, **k)
def estrelinha(p, r, c, **k): return placa(p, estrela(r, 0.32, 4), 0.06, c, chanfro=0.0, linha=LINHA * 0.8, **k)


def estrela3d(p, r, c, alto=0.42, gira=(0, 0, 0), n=5, dentro=0.52, **k):
    """Estrela gordinha, com uma quina no meio."""
    pts = redondo(estrela(r, dentro, n), 0.2, 3); m = len(pts); v = [(x, 0, z) for x, z in pts] + [(x * 0.78, -r * alto * 0.62, z * 0.78) for x, z in pts] + [(0, -r * alto, 0)] + [(x * 0.78, r * alto * 0.62, z * 0.78) for x, z in pts] + [(0, r * alto, 0)]; f = []
    for i in range(m): j = (i + 1) % m; f += [(i, j, m + j, m + i), (m + i, m + j, 2 * m), (j, i, 2 * m + 1 + i, 2 * m + 1 + j), (2 * m + 1 + j, 2 * m + 1 + i, 3 * m + 1)]
    return pronto(_poe(_malha('estrela', v, f), p, gira), c, 0, **k)


def foto(caminho, px=320, meia=1.12, centro=(0, 0), cima=14, lado=0, alto=None, amostras=24):
    """Fotografa sem fundo. meia: metade da largura vista."""
    s = bpy.context.scene; alto = alto or px; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2 * meia * max(1, alto / px)
    rot = Euler((R(90 - cima), 0, R(lado))); d = rot.to_matrix() @ Vector((0, 0, 1)); q = rot.to_matrix(); cam.location = d * 20 + q @ Vector((centro[0], centro[1], 0)); cam.rotation_euler = rot; s.camera = cam
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = amostras; s.cycles.use_denoising = False; s.cycles.max_bounces = 0; s.cycles.transparent_max_bounces = 64; s.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'
    w = s.world or bpy.data.worlds.new('w'); s.world = w; s.render.resolution_x = px; s.render.resolution_y = alto; s.render.resolution_percentage = 100; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = str(caminho); bpy.ops.render.render(write_still=True)
