"""Modela os 14 familiares e o Mago no Blender e grava as formas prontas em src/js/08-modelos-blender.js.

Uso (precisa do Blender como módulo: pip install bpy):  python modelos/familiares.py
Eixos iguais aos do jogo: x para o lado, y para cima, z para a frente. A cor vai como um número por ponto; as cores
de verdade ficam no jogo (09-cena-3d-modelos.js e buildMage), então o visual comum e o especial usam a mesma forma.
"""
import math
import random
from pathlib import Path

import bpy  # precisa vir antes do bmesh
import bmesh
from mathutils import Euler, Matrix, Vector

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-modelos-blender.js'
ESCALA = 1000  # posições em milésimos
PARTES = {}


def parte(nome):
    return PARTES.setdefault(nome, [])


def girar(rot):
    return Euler([math.radians(a) for a in rot], 'XYZ').to_matrix().to_4x4()


def guardar(p, bm, onde, rot, liso, borda=0, cor=0, cor_borda=None, lado=None):
    """Aplica a posição e o chanfro do Blender e guarda as faces da peça."""
    me = bpy.data.meshes.new('peca')
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0:  # peça virada do avesso
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    if not any(f.material_index for f in bm.faces):
        for f in bm.faces:
            f.material_index = cor
    bm.to_mesh(me)
    bm.free()
    for _ in range(16):
        me.materials.append(None)
    ob = bpy.data.objects.new('peca', me)
    bpy.context.scene.collection.objects.link(ob)
    if borda:
        m = ob.modifiers.new('chanfro', 'BEVEL')
        m.width, m.segments, m.limit_method, m.angle_limit = borda, 1, 'ANGLE', math.radians(18)
        m.material = cor if cor_borda is None else cor_borda
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me2 = ev.to_mesh()
    me2.calc_loop_triangles()
    M = Matrix.Translation(onde) @ (girar(rot) if not isinstance(rot, Matrix) else rot)
    for t in me2.loop_triangles:
        p.append(([M @ me2.vertices[v].co for v in t.vertices], me2.polygons[t.polygon_index].material_index + (128 if liso else 0)))
    ev.to_mesh_clear()
    bpy.data.objects.remove(ob)


def bola(p, onde, raio, cor, rot=(0, 0, 0), seg=14, aneis=9, forma=None):
    """Bola achatada ou esticada; forma(x, y, z) entorta os pontos antes de esticar (raio 1)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=aneis, radius=1)
    for v in bm.verts:
        x, z, y = v.co  # polos no eixo y
        if forma:
            x, y, z = forma(x, y, z)
        v.co = (x * raio[0], y * raio[1], z * raio[2])
    guardar(p, bm, onde, rot, True, cor=cor)


def pena(p, onde, comp, larg, cor, rot=(0, 0, 0), esp=0.035, seg=8, aneis=7):
    """Pena: gota achatada que nasce em 'onde' e desce no eixo y; ponta arredondada."""
    def f(x, y, z):
        k = 0.62 + 0.38 * math.sin(max(0, min(1, (1 - y) / 2)) * math.pi * 0.85)
        return x * k, y - 1, z
    bola(p, onde, (larg, comp / 2, esp), cor, rot, seg, aneis, f)


def pedra(p, onde, tam, cor, borda_cor, semente, rot=(0, 0, 0), afina=1.0, borda=0.03, torto=0.09, quina=0.22):
    """Pedra lascada: casca convexa de uma caixa com as quinas cortadas, mais o chanfro claro nas bordas."""
    r = random.Random(semente)
    bm = bmesh.new()
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                k = afina if sy < 0 else 1
                q = quina * r.uniform(0.35, 1.5)
                for e in range(3):  # cada quina vira uma lasca de três pontos
                    c = [sx, sy, sz]
                    c[e] *= 1 - q * (1 if e != 1 else 0.9)
                    c = [a + r.uniform(-torto, torto) for a in c]
                    bm.verts.new((c[0] * tam[0] / 2 * k, c[1] * tam[1] / 2, c[2] * tam[2] / 2 * k))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    solto = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=solto, context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(14), verts=bm.verts, edges=bm.edges)
    guardar(p, bm, onde, rot, False, borda, cor, borda_cor)


def cristal(p, onde, comp, raio, cores, rot=(0, 0, 0), lados=6):
    """Cristal de ponta: cada face com um tom, como em desenho."""
    bm = bmesh.new()
    base, meio = [], []
    for i in range(lados):
        a = i / lados * math.tau
        base.append(bm.verts.new((math.cos(a) * raio * 0.72, 0, math.sin(a) * raio * 0.72)))
        meio.append(bm.verts.new((math.cos(a) * raio, comp * 0.66, math.sin(a) * raio)))
    topo = bm.verts.new((raio * 0.15, comp, 0))
    bm.faces.new(base)
    for i in range(lados):
        j = (i + 1) % lados
        bm.faces.new((base[i], base[j], meio[j], meio[i])).material_index = cores[i % len(cores)]
        bm.faces.new((meio[i], meio[j], topo)).material_index = cores[(i + 1) % len(cores)]
    bm.faces.ensure_lookup_table()
    bm.faces[0].material_index = cores[0]
    guardar(p, bm, onde, rot, False)


def na_pele(centro, raio, az, el, fora=1.0):
    """Ponto na superfície de uma bola esticada e a rotação que deita uma pena sobre ela."""
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    pt = Vector(centro) + Vector((d.x * raio[0], d.y * raio[1], d.z * raio[2])) * fora
    n = Vector((d.x / raio[0], d.y / raio[1], d.z / raio[2])).normalized()
    lado = Vector((0, 1, 0)).cross(n).normalized()
    cima = n.cross(lado).normalized()
    return pt, Matrix((lado, cima, n)).transposed().to_4x4()


# ---------- Coruja: 0 corpo · 1 claro · 2 pena escura · 3 bico e pés · 4 preto · 5 branco · 6 marca da barriga · 7 ouro · 8 ouro escuro · 9 pluma · 10 runa ----------
def coruja():
    c = parte('coruja_corpo')
    ovo = lambda x, y, z: (x * (1 - 0.16 * y), y, z * (1 - 0.12 * y))
    bola(c, (0, -0.07, 0), (0.35, 0.37, 0.32), 0, seg=18, aneis=12, forma=ovo)
    B, R = (0, -0.09, 0.105), (0.262, 0.318, 0.275)
    bola(c, B, R, 1, seg=16, aneis=11, forma=ovo)
    for el, azs in ((4, (-17, 17)), (-17, (-34, 0, 34)), (-38, (-20, 20))):
        for az in azs:
            pt, m = na_pele(B, R, az, el, 1.015)
            pena(c, pt + Vector((0, 0.04, 0)), 0.105, 0.045, 6, m, 0.03, 8, 5)
    for a, k in ((-20, 0.9), (20, 0.9), (0, 1)):
        pena(c, (a * 0.004, -0.2, -0.24), 0.4 * k, 0.095, 2, (38, 0, a))
    for s in (-1, 1):
        bola(c, (s * 0.14, -0.43, 0.06), (0.065, 0.06, 0.07), 3, seg=8, aneis=6)
        for a in (-32, 0, 32):
            bola(c, (s * 0.14 + math.sin(math.radians(a)) * 0.09, -0.455, 0.08 + math.cos(math.radians(a)) * 0.09), (0.034, 0.034, 0.085), 3, (0, a, 0), 7, 5)

    h = parte('coruja_cabeca')  # gira em y = 0,3
    bola(h, (0, 0.13, 0), (0.43, 0.335, 0.355), 0, seg=20, aneis=13, forma=lambda x, y, z: (x * (1 - 0.1 * y), y, z))
    for s in (-1, 1):
        bola(h, (s * 0.165, 0.1, 0.25), (0.205, 0.215, 0.13), 1, (0, s * 20, s * -8), 18, 10)
        bola(h, (s * 0.165, 0.11, 0.362), (0.142, 0.15, 0.05), 4, (0, s * 16, 0), 16, 8)
        bola(h, (s * 0.15, 0.112, 0.425), (0.062, 0.076, 0.028), 4, (0, s * 14, 0), 12, 7)
        bola(h, (s * 0.15 - 0.03, 0.155, 0.445), (0.027, 0.03, 0.016), 5, (0, 0, 0), 8, 6)
    # bico curvado para baixo
    bola(h, (0, 0.03, 0.4), (0.06, 0.1, 0.075), 3, (12, 0, 0), 10, 8, lambda x, y, z: (x * (0.62 + 0.38 * y), y, z * (0.75 + 0.25 * y) + 0.35 * (0.5 - y) * (y < 0.5) * -0.3))

    o = parte('coruja_orelhas')  # sobrancelhas que sobem e viram orelhas de pena
    for s in (-1, 1):
        pena(o, (s * 0.44, 0.6, 0.06), 0.3, 0.085, 2, (24, 0, s * -28), 0.06)
        pena(o, (s * 0.4, 0.42, 0.21), 0.42, 0.08, 2, (38, 0, s * -62), 0.045, 8, 9)
        pena(o, (s * 0.36, 0.53, 0.12), 0.25, 0.06, 0, (28, 0, s * -34), 0.055)

    g = parte('coruja_brilho')  # só as íris e a runa da testa
    for s in (-1, 1):
        bola(g, (s * 0.162, 0.112, 0.387), (0.118, 0.126, 0.042), 0, (0, s * 16, 0), 16, 8)
    bola(g, (0, 0.335, 0.325), (0.042, 0.075, 0.03), 0, (-38, 0, 0), 4, 2)

    e = parte('coruja_elmo')
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=22, v_segments=14, radius=1)
    for v in bm.verts:
        x, z, y = v.co
        v.co = (x * 0.452 * (1 - 0.1 * y), y * 0.365, z * 0.385)
    corta = Vector((0, 0.62, -0.30)).normalized()  # mais alto na frente (rosto livre) e mais baixo na nuca
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0.13, 0.12), plane_no=corta, clear_inner=True)
    borda = [x for x in bm.edges if x.is_boundary]
    aro = [x.co.copy() for x in {v for b in borda for v in b.verts}]
    bmesh.ops.holes_fill(bm, edges=borda)
    guardar(e, bm, (0, 0.13, 0), (0, 0, 0), True, cor=7)
    aro.sort(key=lambda q: math.atan2(q.x, q.z))
    for i, a in enumerate(aro):  # aro grosso em volta
        b = aro[(i + 1) % len(aro)]
        d = b - a
        if d.length < 1e-4:
            continue
        rot = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        bola(e, (a + b) / 2 + Vector((0, 0.13, 0)), (0.034, d.length / 2 + 0.022, 0.034), 8, rot, 6, 4)
    for i in range(5):  # crista vermelha, da testa até a nuca
        a = math.radians(38 - i * 27)
        pena(e, (0, 0.13 + math.cos(a) * 0.66, math.sin(a) * 0.62 - 0.05), 0.36, 0.09, 9, Euler((a + math.pi * 0, 0, 0)).to_matrix().to_4x4() @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 0.045)
    for s in (-1, 1):  # asinhas do elmo
        for j, (comp, ang) in enumerate(((0.36, 34), (0.3, 56), (0.23, 80))):
            a = math.radians(ang)
            base = Vector((s * 0.4, 0.3 - j * 0.05, 0.05))
            ponta = base + Vector((s * math.sin(a), math.cos(a), -0.15)) * comp
            pena(e, ponta, comp * 1.1, 0.066, 7 if j != 1 else 8, (0, 0, s * -ang), 0.04)
        bola(e, (s * 0.415, 0.27, 0.07), (0.045, 0.075, 0.075), 8, seg=10, aneis=7)

    a = parte('coruja_asa')  # asa direita, dobrada; o ombro é a origem e a face de fora olha para +x
    def asa(x, y, z, comp, larg, cor, inc, esp=0.03):
        rot = Matrix.Rotation(math.radians(62), 4, 'Y') @ Matrix.Rotation(math.radians(inc), 4, 'Z')
        pena(a, (x, y, z), comp, larg, cor, rot, esp)
    for i in range(4):
        asa(0.01 - i * 0.004, -0.09, 0.05 - i * 0.055, 0.44 - i * 0.02, 0.075, 2, 6 + i * 9)
    for i in range(3):
        asa(0.035, 0.0, 0.075 - i * 0.075, 0.3, 0.08, 6 if i == 1 else 0, 2 + i * 10, 0.034)
    bola(a, (0.03, 0.0, 0.0), (0.075, 0.165, 0.175), 2, (0, -20, 0), 14, 9, lambda x, y, z: (x, y, z * (1 + 0.12 * y)))
    bola(a, (0.1, 0.01, 0.045), (0.022, 0.06, 0.036), 10, (0, -10, 0), 4, 2)


# ---------- Golem: 0 pedra · 1 borda clara · 2 pedra escura · 3 borda da escura · 4 placa clara · 5 borda da placa · 6 musgo · 7 musgo claro · 8 preto · 9 runa · 10 a 12 cristal ----------
def golem():
    c = parte('golem_corpo')
    pedra(c, (0, 0.7, 0), (0.6, 0.34, 0.46), 2, 3, 3, afina=0.85)
    pedra(c, (0, 1.16, -0.03), (1.12, 0.86, 0.72), 0, 1, 11, afina=0.62, borda=0.04)
    for i, (y, l) in enumerate(((1.42, 0.62), (1.2, 0.74), (1.0, 0.56))):  # lascas de ardósia nas costas
        pedra(c, (0.03 - i * 0.03, y, -0.36), (l, 0.2, 0.2), 4 if i != 1 else 2, 5 if i != 1 else 3, 30 + i, (-10, 0, 3 - i * 3), borda=0.022, torto=0.06)
    pedra(c, (0, 0.88, 0.17), (0.56, 0.17, 0.34), 4, 5, 5, (4, 0, 2), borda=0.022, torto=0.06)
    for s in (-1, 1):
        k = 20 + s
        pedra(c, (s * 0.63, 1.46, -0.02), (0.56, 0.5, 0.6), 0, 1, k, (0, s * 8, s * -14), borda=0.036)
        pedra(c, (s * 0.7, 1.68, -0.04), (0.46, 0.16, 0.5), 4, 5, k + 7, (0, s * -10, s * -20), borda=0.022, torto=0.07)
    # cabeça afundada entre os ombros, com testa pesada e queixo largo
    pedra(c, (0, 1.68, 0.17), (0.5, 0.42, 0.44), 0, 1, 41, (6, 0, 0), afina=0.92, borda=0.03, torto=0.06)
    pedra(c, (0, 1.655, 0.375), (0.42, 0.14, 0.06), 8, 8, 2, borda=0, torto=0.02)
    pedra(c, (0, 1.79, 0.34), (0.58, 0.15, 0.24), 4, 5, 44, (10, 0, 2), borda=0.024, torto=0.05)
    pedra(c, (0, 1.5, 0.32), (0.46, 0.19, 0.3), 2, 3, 46, (-6, 0, 0), afina=0.8, borda=0.024, torto=0.05)
    pedra(c, (0, 1.63, 0.43), (0.1, 0.15, 0.1), 0, 1, 48, (-10, 0, 0), afina=1.3, borda=0.014, torto=0.05)

    p = parte('golem_peito')  # visual comum: placas de ardósia, a runa no meio e musgo nos ombros
    for s in (-1, 1):
        pedra(p, (s * 0.3, 1.21, 0.33), (0.4, 0.42, 0.18), 4, 5, 60 + s, (-6, s * 14, s * 7), afina=0.8, borda=0.026, torto=0.07)
    pedra(p, (0, 1.19, 0.345), (0.3, 0.36, 0.14), 8, 8, 64, borda=0, torto=0.03)
    for s in (-1, 1):
        for i, (x, y, z, k) in enumerate(((0.62, 1.8, 0.02, 0.24), (0.84, 1.73, 0.06, 0.19), (0.68, 1.77, 0.2, 0.17))[:3 if s < 0 else 2]):
            bola(p, (s * x, y, z), (k, 0.075, k), 6 + i % 2, (0, 0, s * -20), 10, 6)
        for x, y, z, comp in ((0.56, 1.83, 0.26, 0.26), (0.7, 1.8, 0.28, 0.36), (0.83, 1.75, 0.25, 0.22)):  # musgo escorrendo
            pena(p, (s * x, y, z), comp, 0.075, 6, (-8, 0, s * -8), 0.05)
    bola(p, (0.1, 1.9, 0.17), (0.2, 0.055, 0.18), 6, (4, 0, -4), 10, 6)
    pena(p, (0.2, 1.92, 0.42), 0.16, 0.055, 6, (-6, 0, 0), 0.04)


    q = parte('golem_geodo')  # visual especial: o peito aberto cheio de cristais, e mais cristais nos ombros e nas costas
    for i in range(9):
        a = i / 9 * math.tau
        pedra(q, (math.sin(a) * 0.36, 1.19 + math.cos(a) * 0.3, 0.33), (0.23, 0.15, 0.2), 4, 5, 80 + i, (0, 0, -math.degrees(a)), borda=0.018, torto=0.08)
    bola(q, (0, 1.19, 0.32), (0.31, 0.26, 0.06), 8, seg=14, aneis=6)
    r = random.Random(4)
    for x, y, comp in ((0, 0.02, 0.27), (-0.11, 0.07, 0.2), (0.11, 0.06, 0.21), (-0.07, -0.09, 0.19), (0.08, -0.09, 0.18), (0.0, 0.13, 0.17), (-0.17, -0.02, 0.15), (0.17, -0.03, 0.15)):
        cristal(q, (x * 1.25, 1.19 + y * 1.25, 0.33), comp * 1.15, 0.068, (10, 11, 12), (90 - y * 170, r.uniform(-20, 20), 0) if abs(x) < 0.02 else Vector((0, 1, 0)).rotation_difference(Vector((x * 3.4, y * 3.0, 1)).normalized()).to_matrix().to_4x4())
    for s in (-1, 1):
        for x, y, z, comp, inc, frente in ((0.6, 1.68, -0.02, 0.44, 12, 8), (0.75, 1.64, 0.06, 0.32, 36, 20), (0.5, 1.68, -0.1, 0.27, -10, -14), (0.72, 1.62, -0.2, 0.3, 26, -30)):
            cristal(q, (s * x, y, z), comp * 1.3, comp * 0.29, (10, 11, 12), (frente, 0, s * -inc))
    for x, y, comp, inc in ((0, 1.35, 0.42, 0), (-0.24, 1.2, 0.32, 20), (0.24, 1.18, 0.34, -20)):
        cristal(q, (x, y, -0.36), comp * 1.25, comp * 0.26, (10, 11, 12), (-58, 0, inc))

    g = parte('golem_olhos')
    for s in (-1, 1):
        pedra(g, (s * 0.12, 1.66, 0.41), (0.12, 0.075, 0.05), 0, 0, 3, (0, 0, s * 10), borda=0, torto=0.02, quina=0.3)
    n = parte('golem_nucleo')
    bola(n, (0, 1.2, 0.43), (0.095, 0.16, 0.07), 0, (0, 0, 0), 4, 2)

    a = parte('golem_braco')  # braço direito; a origem é o ombro
    pedra(a, (0.02, -0.24, 0), (0.27, 0.4, 0.3), 2, 3, 91, borda=0.024)
    pedra(a, (0.06, -0.62, 0.05), (0.46, 0.5, 0.48), 0, 1, 93, (-6, 0, 4), afina=1.0, borda=0.036)
    pedra(a, (0.12, -0.5, 0.07), (0.42, 0.17, 0.5), 4, 5, 95, (-6, 0, 10), borda=0.022, torto=0.06)
    pedra(a, (0.05, -0.93, 0.07), (0.38, 0.22, 0.4), 2, 3, 97, borda=0.026)
    for i in range(3):
        pedra(a, (-0.06 + i * 0.125, -0.99, 0.25), (0.125, 0.2, 0.15), 0, 1, 100 + i, (14, 0, 0), borda=0.016, torto=0.07)
    pedra(a, (-0.15, -0.93, 0.13), (0.12, 0.17, 0.2), 0, 1, 104, (0, 20, -14), borda=0.016)
    for y, inc in ((-0.68, 28), (-0.68, -28)):  # runa em V no antebraço
        pedra(a, (0.06 + (0.05 if inc > 0 else -0.05), y, 0.295), (0.045, 0.15, 0.03), 9, 9, 7, (-6, 0, -inc), borda=0, torto=0.02)

    l = parte('golem_perna')  # perna direita; a origem é o quadril
    pedra(l, (0, -0.16, 0), (0.33, 0.36, 0.36), 0, 1, 111, borda=0.028)
    pedra(l, (0.02, -0.46, 0.04), (0.42, 0.28, 0.5), 2, 3, 113, afina=1.1, borda=0.028)
    for i in range(3):
        pedra(l, (-0.11 + i * 0.13, -0.54, 0.28), (0.13, 0.12, 0.13), 4, 5, 115 + i, borda=0.014)


# ---------- Peças de tecido e de fio ----------
def curva(pts, n):
    """Passa uma curva suave pelos pontos (Catmull-Rom)."""
    pts = [Vector(q) for q in pts]
    pts = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    r, m = [], len(pts) - 3
    for i in range(n + 1):
        f = i / n * m
        k = min(int(f), m - 1)
        t = f - k
        a, b, c, d = pts[k:k + 4]
        r.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return r


def tubo(p, pts, raios, cor, lados=8, n=None, fechado=False, tampa=True):
    """Fio ou manga: um tubo que segue a curva; 'raios' muda a grossura ao longo dele."""
    n = n or (len(pts) - 1) * 4
    c = [Vector(q) for q in pts] if fechado else curva(pts, n)
    m = len(c)
    rr = curva([(r, 0, 0) for r in raios], m - 1) if len(raios) > 1 else [Vector((raios[0], 0, 0))] * m
    bm, aneis, lado = bmesh.new(), [], None
    for i, q in enumerate(c):
        d = ((c[(i + 1) % m] - c[i - 1]) if fechado else c[min(i + 1, m - 1)] - c[max(i - 1, 0)]).normalized()
        if lado is None:
            lado = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((0, 0, 1))).normalized()
        lado = (lado - d * lado.dot(d)).normalized()
        o = d.cross(lado)
        aneis.append([bm.verts.new(q + (lado * math.cos(a) + o * math.sin(a)) * max(0.002, rr[i].x)) for a in (k / lados * math.tau for k in range(lados))])
    for i in range(m if fechado else m - 1):
        A, B = aneis[i], aneis[(i + 1) % m]
        for k in range(lados):
            bm.faces.new((A[k], A[(k + 1) % lados], B[(k + 1) % lados], B[k]))
    if tampa and not fechado:
        bm.faces.new(aneis[0])
        bm.faces.new(aneis[-1])
    guardar(p, bm, (0, 0, 0), (0, 0, 0), True, cor=cor)


def chapa(fora, fn, nu, nv, esp, cor=lambda u, v: 0, dentro=None, cor_dentro=0, recuo=0.0, fecha=False):
    """Tecido com espessura: fn(u, v) dá os pontos; o avesso vai para a parte 'dentro' (outra cor do Guarda-roupa)."""
    e = 1e-3
    P, N = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            du = Vector(fn(min(1, u + e), v)) - Vector(fn(max(0, u - e), v))
            dv = Vector(fn(u, min(1, v + e))) - Vector(fn(u, max(0, v - e)))
            q = Vector(fn(u, v))
            k = du.cross(dv)
            k = k.normalized() if k.length > 1e-12 else Vector((0, 1, 0))
            P.append(q)
            N.append(k)
    meio = sum((n.x * q.x + n.z * q.z) for n, q in zip(N, P))
    if meio < 0:
        N = [-n for n in N]
    W = nu + 1
    A = [q + n * recuo for q, n in zip(P, N)]
    B = [q - n * esp for q, n in zip(A, N)]

    def tri(parte_, a, b, c, n, k):
        cr = (b - a).cross(c - a)
        if cr.length < 1e-9:
            return
        parte_.append(([a, b, c] if cr.dot(n) > 0 else [a, c, b], k + 128))
    for j in range(nv):
        for i in range(nu):
            a, b, c, d = j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1
            k = cor((i + 0.5) / nu, (j + 0.5) / nv)
            n = N[a] + N[d]
            for t in ((a, b, d), (a, d, c)):
                tri(fora, *(A[x] for x in t), n, k)
                if esp:
                    tri(dentro if dentro is not None else fora, *(B[x] for x in t), -n, cor_dentro if dentro is not None else k)
    if esp:
        beira = [[j * W + i for i in range(W)] for j in ((nv,) if fecha else (0, nv))] + ([] if fecha else [[j * W + i for j in range(nv + 1)] for i in (0, nu)])
        centro = sum(A, Vector()) / len(A)
        for L in beira:
            for a, b in zip(L, L[1:]):
                n = (A[a] - centro)
                k = cor(0.5, 0.5)
                tri(fora, A[a], A[b], B[b], n, k)
                tri(fora, A[a], B[b], B[a], n, k)


def perfil(pontos):
    def f(y):
        for (y0, r0), (y1, r1) in zip(pontos, pontos[1:]):
            if y >= y1:
                t = max(0, min(1, (y0 - y) / (y0 - y1)))
                return r0 + (r1 - r0) * (t * t * (3 - 2 * t) * 0.5 + t * 0.5)
        return pontos[-1][1]
    return f


# ---------- Mago Arcano ----------
# Cada cor do Guarda-roupa é uma parte: manto (c0), forro (c1), painel (c2) e ouro (c3). O resto tem cor fixa:
# 0 pele branca · 1 pele sombra · 2 escuro · 3 couro · 4 couro escuro · 5 azul da luva · 6 papel · 7 ciano · 8 ciano claro · 9 bota
def mago():
    manto, forro, painel, ouro, fixo = (parte('mago_' + n) for n in ('manto', 'forro', 'painel', 'ouro', 'fixo'))
    N, GAP, H = 12, 0.4, 1.95
    R = perfil([(1.95, 0.3), (1.6, 0.41), (1.2, 0.385), (0.95, 0.47), (0.5, 0.67), (0.2, 0.82), (0, 0.95)])

    def dobra(th):
        return math.cos(N * (th - math.pi))

    def barra(th):  # a barra faz uma ponta em cada prega (o desenho dourado do jogo usa a mesma conta)
        f = (N * (th - math.pi) / math.tau) % 1
        return 0.02 + 0.15 * min(f, 1 - f) * 2

    def raio(th, y):
        k = max(0, (1.2 - y) / 1.2)
        d = dobra(th)
        return R(y) * (1 + 0.13 * k ** 1.1 * (abs(d) ** 0.7 * (1 if d > 0 else -1)) + 0.012 * d)

    def ponto(th, v, f=0):
        y = H - v * (H - barra(th))
        r = raio(th, y) + f
        return math.sin(th) * r, y, math.cos(th) * r

    abre = math.tau - GAP * 2
    chapa(manto, lambda u, v: ponto(GAP + u * abre, v), 96, 16, 0.03,
          lambda u, v: 1 if v > 0.42 and dobra(GAP + u * abre) < -0.55 else 0, forro)
    chapa(parte('mago_desenho'), lambda u, v: ponto(GAP + u * abre, v), 96, 16, 0, recuo=0.007)
    chapa(painel, lambda u, v: (lambda th, y: (math.sin(th) * R(y) * 0.95, y, math.cos(th) * R(y) * 0.95))((u * 2 - 1) * (GAP + 0.14), H - v * (H - 0.05)), 12, 14, 0.03)
    for s in (-1, 1):  # debrum dourado largo na abertura
        chapa(ouro, lambda u, v: ponto(s * (GAP - 0.03 + u * 0.13), v, 0.035), 3, 18, 0.03)

    # runas do painel
    runas = [[(-.05, .08, 0, -.08), (0, -.08, .05, .08)], [(0, -.09, 0, .09), (0, .03, -.06, .09), (0, .03, .06, .09)], [(0, -.09, 0, .09), (0, -.02, .06, .05)], [(-.05, -.09, -.05, .09), (.05, -.09, .05, .09), (-.05, 0, .05, 0)]]
    for i, L in enumerate(runas):
        y = (0.98, 0.74, 0.5, 0.26)[i]
        for x1, y1, x2, y2 in L:
            q = [(x * 1.45, y + d * 1.25, R(y + d * 1.25) * 0.95 * math.cos(x / 0.6) + 0.012) for x, d in ((x1, y1), (x2, y2))]
            tubo(fixo, q, [0.021], 7, 6, 1)

    # mantelete: a capinha dos ombros, com barra em pontas e debrum de ouro
    M, AB = 9, 0.34
    volta = math.tau - AB * 2

    def ombro(u, v, f=0):
        th = AB + u * volta
        k = (M * u) % 1
        y1 = 1.55 - 0.15 * (1 - abs(k * 2 - 1)) - 0.06 * math.cos(th)
        y = 2.05 - v * (2.05 - y1)
        r = 0.3 + 0.43 * math.sin(min(1, v * 1.02) * math.pi / 2) ** 0.85 + f + 0.02 * v * math.cos(math.tau * M * u + math.pi)
        return math.sin(th) * r * 1.14, y, math.cos(th) * r * 0.87 - 0.02
    chapa(manto, ombro, 72, 9, 0.035, lambda u, v: 0, forro)
    chapa(ouro, lambda u, v: ombro(u, 0.86 + v * 0.16, 0.012), 72, 2, 0.05)
    for s in (0, 1):
        chapa(ouro, lambda u, v: ombro(abs(s - u * 0.022), v * 0.98, 0.014), 2, 9, 0.05)
    for i in range(M):  # um losango em cada ponta
        if i not in (0, M - 1):
            q, a = Vector(ombro((i + 0.5) / M, 0.62, 0.02)), AB + (i + 0.5) / M * volta
            bola(ouro, q, (0.045, 0.07, 0.022), 0, (0, math.degrees(a), 0), 4, 2)
    # broche do peito
    bola(ouro, (0, 1.8, 0.45), (0.13, 0.15, 0.06), 0, (-14, 0, 0), 4, 2)
    bola(fixo, (0, 1.8, 0.49), (0.075, 0.09, 0.05), 7, (-14, 0, 0), 4, 2)

    # gola de pele: tufos em duas voltas
    r = random.Random(3)
    for volta_, n, y, rr, comp in ((0, 15, 1.985, 0.36, 0.3), (1, 13, 2.07, 0.31, 0.25)):
        for i in range(n):
            a = (i + volta_ * 0.5) / n * math.tau
            c = comp * r.uniform(0.88, 1.12)
            m = Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(math.radians(-58 + volta_ * 12), 4, 'X')
            pena(fixo, (math.sin(a) * rr, y + 0.02, math.cos(a) * rr * 0.92), c, 0.105, 0 if (i + volta_) % 3 else 1, m, 0.07, 8, 6)

    # cinto, fivela, frascos, bolsa e livro
    y0 = 1.17
    anel = [(math.sin(a) * (R(y0) + 0.045), y0 - 0.03 * math.cos(a), math.cos(a) * (R(y0) + 0.045)) for a in (i / 28 * math.tau for i in range(28))]
    tubo(fixo, anel, [0.062], 3, 6, fechado=True)
    pedra(ouro, (0, y0 - 0.03, R(y0) + 0.085), (0.23, 0.2, 0.07), 0, 0, 5, borda=0.02, torto=0.0, quina=0.3)
    pedra(fixo, (0, y0 - 0.03, R(y0) + 0.1), (0.12, 0.1, 0.07), 4, 4, 5, borda=0, torto=0.0, quina=0.3)
    for x, dy in ((-0.41, 0.0), (-0.2, -0.09)):
        z, y = math.sqrt(max(0.01, 0.62 ** 2 - x * x)) * 0.98, 0.88 + dy
        tubo(fixo, [(x, y0 - 0.03, z - 0.16), (x, y + 0.27, z - 0.03), (x, y + 0.2, z)], [0.016], 4, 5)
        bola(fixo, (x, y, z), (0.115, 0.12, 0.115), 7, seg=12, aneis=8)
        bola(fixo, (x - 0.035, y + 0.035, z + 0.085), (0.03, 0.04, 0.03), 0, seg=6, aneis=4)
        tubo(fixo, [(x, y + 0.09, z), (x, y + 0.18, z)], [0.045, 0.04], 8, 8, 1)
        tubo(ouro, [(x, y + 0.115, z), (x, y + 0.14, z)], [0.056], 0, 8, 1)
        tubo(fixo, [(x, y + 0.17, z), (x, y + 0.235, z)], [0.045, 0.05], 4, 8, 1)
    lm = Matrix.Translation((R(1.0) + 0.14, 0.93, 0.02)) @ girar((0, 6, 9))
    for alvo, o, t, k in ((fixo, (0.05, 0, 0), (0.035, 0.54, 0.42), 3), (fixo, (-0.06, 0, 0), (0.035, 0.54, 0.42), 3), (fixo, (0, 0, -0.2), (0.14, 0.54, 0.04), 3), (fixo, (0, 0, 0.0), (0.1, 0.48, 0.38), 6),
                          *((ouro, (0.055, y, z), (0.045, 0.1, 0.1), 0) for y in (-0.225, 0.225) for z in (-0.165, 0.165))):
        pedra(alvo, lm @ Vector(o), t, k, k, 8, (0, 6, 9), borda=0.008, torto=0.0, quina=0.1)
    bola(ouro, lm @ Vector((0.07, 0, 0)), (0.03, 0.12, 0.1), 0, (0, 6, 9), 10, 6)
    bola(fixo, lm @ Vector((0.09, 0, 0)), (0.03, 0.08, 0.06), 7, (0, 6, 9), 4, 2)

    for s in (-1, 1):  # botas de bico
        bola(fixo, (s * 0.23, 0.09, 0.74), (0.145, 0.105, 0.24), 9, (0, s * 10, 0), 12, 7, lambda x, y, z: (x * (1 - 0.25 * max(0, z)), y + 0.3 * max(0, z) ** 2, z))

    # mangas em sino, punho de ouro e luva com dedos
    def manga(m, a, f, o, pts, raios):
        tubo(m, pts, raios, 0, 14, 7, tampa=False)
        c = curva(pts, 7)
        d = (c[-1] - c[-2]).normalized()
        rot = Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4()
        tubo(o, [c[-1] - d * 0.075, c[-1] + d * 0.015], [raios[-1] * 0.99, raios[-1] * 1.05], 0, 14, 1)
        bola(f, c[-1] + d * 0.012, (raios[-1] * 0.93, 0.022, raios[-1] * 0.93), 2, rot, 14, 5)
        return c[-1], d
    p, d = manga(manto, None, fixo, ouro, [(-0.36, 1.74, 0.0), (-0.57, 1.47, 0.05), (-0.74, 1.17, 0.2)], [0.1, 0.15, 0.28])
    base = p + d * 0.13
    bola(fixo, base, (0.105, 0.125, 0.075), 5, (-24, 0, -22), 10, 7)
    for i in range(4):
        q = base + Vector((-0.075 + i * 0.05, -0.07, 0.045))
        tubo(fixo, [q, q + Vector((-0.012 + i * 0.004, -0.085, 0.045)), q + Vector((-0.004, -0.135, 0.1))], [0.034, 0.034, 0.026], 5, 7, 4)
    tubo(fixo, [base + Vector((0.07, 0, 0.03)), base + Vector((0.135, -0.03, 0.08)), base + Vector((0.125, -0.085, 0.12))], [0.036, 0.035, 0.026], 5, 7, 4)

    # ---------- cabeça (origem do capuz em y = 2,34) ----------
    cm, cf, co, cx = (parte('mago_capuz_' + n) for n in ('manto', 'forro', 'ouro', 'fixo'))
    E = Vector((0.58, 0.638, 0.615))
    TOPO, BASE, ABRE = 0.2 * math.pi, 0.73 * math.pi, 0.31 * math.pi

    def folga(po):  # meia abertura do capuz em cada altura: fecha em ponta na testa
        if po <= TOPO:
            return 0.0
        k = (po - TOPO) / (BASE - TOPO)
        return ABRE * min(1, (k * 2.1)) ** 0.5 * (1 - 0.32 * max(0, k - 0.5))

    def casca(po, az, k=1.0, ponta=1):
        d = Vector((math.sin(az) * math.sin(po), math.cos(po), math.cos(az) * math.sin(po)))
        q = Vector((d.x * E.x, d.y * E.y, d.z * E.z)) * k
        bico = max(0, d.dot(Vector((0, 0.62, -0.78)))) ** 9 * ponta  # a ponta do capuz cai para trás
        q += Vector((0, 0.1, -0.5)) * bico + Vector((0, -0.75, -0.02)) * max(0, bico - 0.3) ** 1.3
        q.z += 0.05 * max(0, d.z) * (1 - abs(d.y))
        return q

    def capuz(u, v, k=1.0, ponta=1):
        po = 0.0001 + v * BASE
        a = folga(po)
        return casca(po, a + u * (math.tau - 2 * a), k, ponta)
    chapa(cm, capuz, 40, 26, 0.045, dentro=cf, fecha=True)
    chapa(parte('mago_capuz_liso'), lambda u, v: capuz(u, v, ponta=0), 32, 18, 0)  # sem a ponta: para os mantos de festa com chapéu
    aro = []
    for lado in (1, -1):
        L = [casca(TOPO + (BASE - TOPO) * i / 16, lado * folga(TOPO + (BASE - TOPO) * i / 16), 1.0) for i in range(17)]
        aro += L[::-1] if lado == 1 else L[1:]
    tubo(co, aro, [0.05, 0.058, 0.062, 0.058, 0.05], 0, 8, 44)
    t = casca(TOPO, 0)
    bola(co, t + Vector((0, 0.03, 0.045)), (0.1, 0.15, 0.055), 0, (-28, 0, 0), 4, 2)
    bola(cx, t + Vector((0, 0.045, 0.085)), (0.055, 0.09, 0.045), 7, (-28, 0, 0), 4, 2)
    pt = casca(math.radians(51.6), math.pi)  # pingente na ponta
    bola(co, pt + Vector((0, -0.05, -0.05)), (0.05, 0.075, 0.05), 0, seg=6, aneis=4)

    bola(fixo, (0, 2.25, 0.03), (0.4, 0.42, 0.37), 2, seg=18, aneis=12)
    o = parte('mago_olhos')  # origem em (0; 2,28; 0,35)
    for s in (-1, 1):
        bola(o, (s * 0.135, 0, 0.035), (0.075, 0.1, 0.035), 0, (4, s * 18, s * 9), 12, 8)

    # ---------- braço do cajado (origem no ombro); o cajado passa em x = 0,3 e z = 0,12 ----------
    bm_, bo, bf = (parte('mago_braco_' + n) for n in ('manto', 'ouro', 'fixo'))
    p, d = manga(bm_, None, bf, bo, [(-0.1, 0.02, -0.05), (0.07, -0.24, -0.02), (0.17, -0.46, 0.08)], [0.1, 0.15, 0.26])
    X, Z = 0.3, 0.12
    bola(bf, (X - 0.05, -0.56, Z - 0.0), (0.1, 0.12, 0.1), 5, (0, 0, 10), 10, 7)
    for i in range(4):
        y = -0.475 - i * 0.058
        tubo(bf, [(X - 0.08, y, Z + 0.06), (X + 0.01, y - 0.004, Z + 0.11), (X + 0.1, y - 0.008, Z + 0.05), (X + 0.1, y - 0.01, Z - 0.03)], [0.034, 0.037, 0.034, 0.026], 5, 7, 6)
    tubo(bf, [(X - 0.08, -0.47, Z + 0.03), (X - 0.02, -0.41, Z + 0.1), (X + 0.05, -0.4, Z + 0.1)], [0.036, 0.036, 0.028], 5, 7, 4)
    cajado(X, Z)
    q = parte('mago_gema')  # origem no centro da gema
    bm = bmesh.new()
    niveis = [(-0.38, 0), (-0.11, 0.22), (0.14, 0.22), (0.43, 0)]
    vs = [[bm.verts.new((math.cos(k / 6 * math.tau) * r, y, math.sin(k / 6 * math.tau) * r)) for k in range(6)] if r else [bm.verts.new((0, y, 0))] for y, r in niveis]
    for k in range(6):
        j = (k + 1) % 6
        bm.faces.new((vs[0][0], vs[1][k], vs[1][j])).material_index = 1 + k % 3
        bm.faces.new((vs[1][k], vs[1][j], vs[2][j], vs[2][k])).material_index = 1 + (k + 1) % 3
        bm.faces.new((vs[2][k], vs[2][j], vs[3][0])).material_index = 1 + (k + 2) % 3
    guardar(q, bm, (0, 0, 0), (0, 0, 0), False)


# ---------- Peças comuns dos familiares ----------
def olho(p, onde, r, giro, iris, preto, branco, alto=1.12, luz=1):
    """Olho de desenho: contorno preto, íris, pupila e brilho, virado 'giro' graus para o lado."""
    m = girar((0, giro, 0))
    q = Vector(onde)
    bola(p, q, (r, r * alto, r * 0.4), preto, (0, giro, 0), 12, 7)
    bola(p, q + m @ Vector((0, 0, r * 0.17)), (r * 0.84, r * alto * 0.86, r * 0.34), iris, (0, giro, 0), 12, 7)
    bola(p, q + m @ Vector((0, 0, r * 0.4)), (r * 0.5, r * 0.62, r * 0.2), preto, (0, giro, 0), 10, 6)
    if luz:
        bola(p, q + m @ Vector((-r * 0.24, r * 0.34, r * 0.55)), (r * 0.24, r * 0.26, r * 0.1), branco, (0, giro, 0), 7, 5)


def deitada(d, cima=(0, 1, 0)):
    """Rotação que aponta uma pena na direção d, com a face larga virada para 'cima'."""
    d = Vector(d).normalized()
    c = Vector(cima)
    c = (c - d * c.dot(d)).normalized()
    return Matrix(((-d).cross(c), -d, c)).transposed().to_4x4()


def asa_penas(p, comp, cores, n=6, esp=0.03, larg=0.13):
    """Asa direita aberta (+x), com três fileiras de penas e o osso na frente; a origem é o ombro."""
    osso = curva([(0, 0, 0.02), (comp * 0.28, 0.05, 0.1), (comp * 0.55, 0.03, 0.05)], 12)
    for fila, (cp, k, cor, y) in enumerate(((1.0, n, cores[0], 0), (0.62, n - 1, cores[1], 0.028), (0.34, n - 1, cores[2], 0.056))):
        for i in range(k):
            f = i / (k - 1)
            q = osso[round((1 - f * 0.94) * 12)]
            a = math.radians(-4 + 88 * f ** 0.85)
            c = comp * cp * (0.62 - 0.27 * f) * (1.1 if i == 1 else 1)
            pena(p, q + Vector((0, y - i * 0.004, 0)), c, larg * (1.0 - 0.12 * fila), cor, deitada((math.cos(a), -0.05, -math.sin(a))), esp, 7, 6)
    tubo(p, [(0, 0.04, 0.02), (comp * 0.28, 0.09, 0.1), (comp * 0.57, 0.06, 0.05)], [0.085, 0.08, 0.045], cores[2], 7, 6)


def placa(p, pts, esp, cor):
    """Chapa reta com o contorno dado (membrana de asa)."""
    bm = bmesh.new()
    a = [bm.verts.new(Vector(q) + Vector((0, esp / 2, 0))) for q in pts]
    b = [bm.verts.new(Vector(q) - Vector((0, esp / 2, 0))) for q in pts]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((a[i], b[i], b[j], a[j]))
    guardar(p, bm, (0, 0, 0), (0, 0, 0), False, cor=cor)


def chama(p, onde, alto, larg, cor, rot=(0, 0, 0), vira=0.25, seg=9):
    """Labareda: gota com a ponta torcida."""
    def f(x, y, z):
        t = (y + 1) / 2
        k = (1 - t) ** 0.62 * 1.25 if t > 0.28 else 1.02
        k = min(1.05, k)
        return x * k + vira * t ** 2 * math.sin(t * 5), y + 1, z * k
    bola(p, onde, (larg, alto / 2, larg), cor, rot, seg, 9, f)


def sorriso(p, onde, larg, cor, fundo=0.02, grosso=0.016):
    x, y, z = onde
    tubo(p, [(x - larg, y + larg * 0.35, z - fundo), (x, y - larg * 0.25, z + fundo * 0.3), (x + larg, y + larg * 0.35, z - fundo)], [grosso * 0.6, grosso, grosso * 0.6], cor, 5, 6)


# ---------- Faísca: 0 chama · 1 chama clara · 2 preto · 3 branco · 4 bochecha · 5 ouro · 6 ouro escuro ----------
def faisca():
    c = parte('faisca_corpo')
    chama(c, (0, -0.27, 0), 0.78, 0.27, 0, seg=14)
    chama(c, (0.17, -0.12, -0.04), 0.4, 0.12, 0, (0, 0, -30))
    chama(c, (-0.17, -0.12, -0.04), 0.4, 0.12, 0, (0, 180, -30))
    bola(c, (0, -0.06, 0.1), (0.2, 0.19, 0.175), 1, seg=14, aneis=9)
    for s in (-1, 1):
        bola(c, (s * 0.085, -0.015, 0.258), (0.036, 0.055, 0.022), 2, (0, s * 18, 0), 9, 6)
        bola(c, (s * 0.085 - 0.012, 0.008, 0.278), (0.013, 0.016, 0.008), 3, seg=6, aneis=4)
        bola(c, (s * 0.145, -0.075, 0.225), (0.03, 0.018, 0.015), 4, (0, s * 30, 0), 7, 5)
        bola(c, (s * 0.25, -0.13, 0.1), (0.055, 0.045, 0.05), 0, seg=7, aneis=5)
    sorriso(c, (0, -0.08, 0.276), 0.04, 2, 0.012, 0.012)
    bola(parte('faisca_lasca'), (0, 0, 0), (0.05, 0.085, 0.05), 1, seg=4, aneis=2)
    k = parte('faisca_coroa')
    tubo(k, [(math.sin(a) * 0.205, 0.15, math.cos(a) * 0.205) for a in (i / 18 * math.tau for i in range(18))], [0.034], 5, 6, fechado=True)
    for i in range(6):
        a = i / 6 * math.tau
        chama(k, (math.sin(a) * 0.205, 0.15, math.cos(a) * 0.205), 0.24 if i % 2 == 0 else 0.18, 0.045, 5, (0, 0, 0), 0.05, 6)
        bola(k, (math.sin(a + 0.52) * 0.235, 0.15, math.cos(a + 0.52) * 0.235), (0.022, 0.026, 0.022), 6, seg=4, aneis=2)


# ---------- Aprendiz: 0 manto · 1 dobra · 2 debrum · 3 chapéu · 4 pele · 5 bochecha · 6 cabelo · 7 preto · 8 branco · 9 couro · 10 papel · 11 capa · 12 cristal · 13 vela ----------
def vela():
    c = parte('vela_corpo')
    R = perfil([(1.0, 0.13), (0.8, 0.21), (0.5, 0.29), (0.2, 0.4), (0, 0.47)])

    def saia(u, v):
        th, y = u * math.tau, 1.0 - v * 0.98
        r = R(y) * (1 + 0.07 * v * v * math.cos(9 * th))
        return math.sin(th) * r, y, math.cos(th) * r
    chapa(c, saia, 45, 9, 0, lambda u, v: 1 if v > 0.45 and math.cos(9 * u * math.tau) < -0.5 else 0)
    chapa(c, lambda u, v: saia(u, 0.88 + v * 0.13), 45, 1, 0.03, lambda u, v: 2, recuo=0.02)
    chapa(c, lambda u, v: (lambda q: (q[0], q[1], q[2]))(saia((u - 0.5) * 0.05, 0.12 + v * 0.8)), 2, 8, 0.03, lambda u, v: 2, recuo=0.014)
    tubo(c, [(math.sin(a) * 0.285, 0.56, math.cos(a) * 0.285) for a in (i / 20 * math.tau for i in range(20))], [0.036], 9, 6, fechado=True)
    pedra(c, (0, 0.56, 0.31), (0.12, 0.1, 0.05), 2, 2, 5, borda=0.01, torto=0, quina=0.3)
    pedra(c, (0.24, 0.47, 0.2), (0.14, 0.17, 0.1), 9, 9, 6, (0, 45, 0), borda=0.015, torto=0.04)
    for s in (-1, 1):
        bola(c, (s * 0.15, 0.05, 0.42), (0.085, 0.065, 0.14), 9, (0, s * 10, 0), 9, 6)

    h = parte('vela_cabeca')  # gira em y = 1,0
    bola(h, (0, 0.2, 0), (0.285, 0.275, 0.26), 4, seg=16, aneis=10)
    f = parte('vela_rosto')  # olhos, bochechas e boca: parte sem contorno, senão as linhas viram borrão no rosto pequeno
    for s in (-1, 1):
        g = girar((-4, s * 24, 0))
        q = Vector((s * 0.108, 0.19, 0.232))

        def camada(x, y, z, l, a, cor, seg=14):
            bola(f, q + g @ Vector((x, y, z)), (l, a, 0.012), cor, (-4, s * 24, 0), seg, 6)
        camada(0, 0, 0, 0.058, 0.077, 7)  # contorno
        camada(0, -0.004, 0.006, 0.048, 0.065, 8)  # branco
        camada(-s * 0.008, -0.004, 0.012, 0.036, 0.052, 14)  # íris
        camada(-s * 0.008, -0.002, 0.018, 0.021, 0.034, 7, 10)  # pupila
        camada(-0.016, 0.024, 0.024, 0.014, 0.017, 8, 8)  # brilho
        tubo(f, [q + g @ Vector((x * s, y, 0.012)) for x, y in ((-0.05, 0.058), (0.0, 0.082), (0.052, 0.06), (0.072, 0.066))], [0.008, 0.013, 0.012, 0.004], 7, 5, 6)  # cílios
        bola(f, (s * 0.195, 0.105, 0.192), (0.036, 0.021, 0.012), 5, (-10, s * 44, 0), 9, 5)
    tubo(f, [(x, y, 0.257 - abs(x) * 0.25) for x, y in ((-0.042, 0.083), (0, 0.066), (0.042, 0.083))], [0.005, 0.009, 0.005], 7, 5, 6)
    for s in (-1, 1):
        for j in range(3):  # cabelo saindo do chapéu
            pena(h, (s * (0.25 - j * 0.03), 0.38, 0.03 - j * 0.1), 0.24 - j * 0.02, 0.07, 6, (8, 0, s * 14), 0.05, 7, 5)
    for x in (-0.09, 0.0, 0.09):
        pena(h, (x, 0.42, 0.2), 0.13, 0.05, 6, (-22, 0, x * 160), 0.03, 7, 5)
    bola(h, (0, 0.135, 0.258), (0.024, 0.02, 0.02), 4, seg=7, aneis=5)
    chapa(h, lambda u, v: (lambda a, r: (math.sin(a) * r, 0.4 + 0.03 * math.sin(a * 2 + 0.6) * v - 0.02 * v + 0.13 * math.cos(a) * r, math.cos(a) * r))(u * math.tau, 0.14 + v * 0.28), 24, 2, 0.035, lambda u, v: 3)
    tubo(h, [(0, 0.4, 0), (0, 0.55, -0.03), (0.03, 0.72, -0.08), (0.15, 0.85, -0.13), (0.29, 0.81, -0.15)], [0.262, 0.2, 0.125, 0.065, 0.012], 3, 12, 14)
    tubo(h, [(math.sin(a) * 0.255, 0.435 + 0.03 * math.cos(a), math.cos(a) * 0.255) for a in (i / 20 * math.tau for i in range(20))], [0.034], 2, 6, fechado=True)
    bola(h, (0.3, 0.77, -0.15), (0.05, 0.05, 0.05), 2, seg=8, aneis=6)
    bola(h, (0, 0.465, 0.285), (0.05, 0.06, 0.025), 2, seg=4, aneis=2)

    def braco(nome):
        a = parte(nome)
        tubo(a, [(-0.06, 0.02, -0.02), (0.04, -0.13, 0.08), (0.06, -0.2, 0.22)], [0.07, 0.085, 0.13], 0, 10, 6)
        tubo(a, [(0.056, -0.194, 0.2), (0.06, -0.202, 0.235)], [0.137, 0.14], 2, 10, 1)
        bola(a, (0.062, -0.2, 0.28), (0.058, 0.055, 0.065), 4, seg=9, aneis=6)
        return a
    a = braco('vela_braco_vela')  # braço direito, com o castiçal
    X, Y, Z = 0.065, -0.15, 0.33
    tubo(a, [(X, Y - 0.015, Z), (X, Y + 0.015, Z)], [0.09, 0.115], 2, 12, 1)
    tubo(a, [(X, Y, Z), (X, Y + 0.24, Z)], [0.05, 0.045], 13, 9, 1)
    bola(a, (X + 0.035, Y + 0.19, Z + 0.03), (0.022, 0.05, 0.022), 13, seg=6, aneis=5)
    a = braco('vela_braco_livro')  # espelhado no jogo: vira o braço esquerdo
    for x, k in ((-0.1, 1), (0.1, -1)):
        pedra(a, (0.02 + x, -0.13, 0.36), (0.21, 0.03, 0.26), 9, 9, 8, (-24, 0, k * -14), borda=0.006, torto=0, quina=0.08)
        pedra(a, (0.02 + x, -0.102, 0.365), (0.185, 0.035, 0.23), 10, 10, 8, (-24, 0, k * -14), borda=0.006, torto=0, quina=0.08)
    a = braco('vela_braco_cajado')
    tubo(a, [(X, -0.92, 0.32), (X, -0.2, 0.32), (X, 0.42, 0.32), (X + 0.02, 0.6, 0.32)], [0.026, 0.032, 0.03, 0.036], 9, 7, 6)
    for s in (-1, 1):
        tubo(a, [(X, 0.58, 0.32), (X + s * 0.12, 0.66, 0.32), (X + s * 0.1, 0.84, 0.32)], [0.035, 0.034, 0.006], 2, 6, 7)
    cristal(a, (X, 0.62, 0.32), 0.26, 0.062, (12, 8, 12))
    m = parte('vela_manto')  # visual especial: capa com gola alta e estrelas
    chapa(m, lambda u, v: (lambda a, y, r: (math.sin(a) * r, y, math.cos(a) * r - 0.02))(math.radians(75 + u * 210), 1.02 - v * 0.96, 0.2 + 0.36 * v ** 0.8 + 0.02 * math.cos(u * 40) * v), 28, 8, 0.03, lambda u, v: 2 if v > 0.88 or u < 0.05 or u > 0.95 else 11)
    chapa(m, lambda u, v: (lambda a, r: (math.sin(a) * r, 0.95 + v * 0.2 * (0.7 + 0.3 * abs(math.cos(a))), math.cos(a) * r - 0.02))(math.radians(60 + u * 240), 0.2 + 0.13 * v), 20, 2, 0.03, lambda u, v: 2 if v > 0.5 else 11)


# ---------- Salamandra: 0 pele · 1 pele escura · 2 barriga · 3 preto · 4 branco · 5 mancha · 6 íris; o fogo tem parte própria ----------
def sala():
    c = parte('sala_corpo')
    tubo(c, [(0, 0.24, 0.42), (0, 0.27, 0.15), (0, 0.26, -0.15), (0, 0.24, -0.42)], [0.17, 0.25, 0.25, 0.16], 0, 14, 10)
    tubo(c, [(0, 0.2, 0.4), (0, 0.19, 0.12), (0, 0.18, -0.14), (0, 0.2, -0.38)], [0.13, 0.21, 0.21, 0.1], 2, 12, 9)
    for s in (-1, 1):
        for z, k in ((0.2, 1), (-0.24, -1)):
            tubo(c, [(s * 0.17, 0.24, z), (s * 0.33, 0.2, z + 0.03 * k), (s * 0.38, 0.06, z + 0.07)], [0.09, 0.075, 0.06], 0, 8, 6)
            for d in (-0.055, 0, 0.055):
                bola(c, (s * 0.39 + d, 0.035, z + 0.13 - abs(d) * 0.5), (0.032, 0.03, 0.055), 1, (0, d * 400, 0), 6, 5)
        for z, y, x in ((0.18, 0.44, 0.13), (-0.08, 0.45, 0.13), (-0.3, 0.38, 0.09)):
            bola(c, (s * x, y, z), (0.055, 0.03, 0.065), 5, (0, 0, s * -30), 8, 5)
    for i in range(4):
        pena(c, (0, 0.62 - i * 0.035, 0.22 - i * 0.17), 0.2, 0.05, 1, (-150 + 180, 90, 0), 0.05, 6, 5)
    h = parte('sala_cabeca')  # gira em (0; 0,3; 0,42)
    bola(h, (0, 0.04, 0.17), (0.27, 0.19, 0.27), 0, seg=16, aneis=10, forma=lambda x, y, z: (x * (1 - 0.18 * max(0, z)), y, z))
    bola(h, (0, -0.03, 0.17), (0.245, 0.135, 0.265), 2, seg=14, aneis=8, forma=lambda x, y, z: (x * (1 - 0.18 * max(0, z)), y, z))
    tubo(h, [(-0.225, 0.02, 0.25), (-0.13, -0.045, 0.405), (0, -0.03, 0.452), (0.13, -0.045, 0.405), (0.225, 0.02, 0.25)], [0.008, 0.014, 0.014, 0.014, 0.008], 3, 5, 12)
    for s in (-1, 1):
        bola(h, (s * 0.15, 0.17, 0.2), (0.11, 0.115, 0.105), 0, seg=10, aneis=7)
        olho(h, (s * 0.165, 0.185, 0.262), 0.092, s * 22, 6, 3, 4)
        bola(h, (s * 0.055, 0.075, 0.425), (0.014, 0.012, 0.012), 3, seg=6, aneis=4)
        for i, (y, l) in enumerate(((0.1, 0.24), (0.02, 0.26), (-0.05, 0.2))):  # penachos do lado da cabeça
            pena(h, (s * 0.21, y, 0.04), l, 0.055, 5, deitada((s * 1, 0.55 - i * 0.55, -0.45), (0, 0.4, 1)), 0.035, 6, 6)
    t = parte('sala_cauda')  # gira em (0; 0,24; -0,4)
    tubo(t, [(0, 0, 0.05), (0, 0.0, -0.2), (0.02, 0.05, -0.42), (0.03, 0.2, -0.58), (0.0, 0.36, -0.58)], [0.17, 0.14, 0.105, 0.075, 0.05], 0, 10, 14)
    for i, (y, z) in enumerate(((0.19, -0.1), (0.2, -0.28))):
        pena(t, (0, y + 0.06, z), 0.16, 0.045, 1, (0, 90, 0), 0.045, 6, 5)
    f = parte('sala_fogo')  # preso na ponta da cauda
    chama(f, (0, 0, 0), 0.5, 0.135, 0, seg=10)
    chama(f, (0.07, 0.02, 0), 0.28, 0.07, 0, (0, 0, -28))
    chama(f, (-0.07, 0.02, 0), 0.28, 0.07, 0, (0, 180, -28))
    chama(f, (0, 0.0, 0.055), 0.28, 0.09, 1, seg=8)


# ---------- Fantasma: 0 lençol · 1 sombra · 2 preto · 3 branco · 4 bochecha · 5 ouro · 6 capa do livro · 7 papel · 8 metal · 9 luz · 10 capelo ----------
def fantasma():
    c = parte('fantasma_corpo')
    R = perfil([(1.4, 0.02), (1.36, 0.17), (1.22, 0.32), (1.0, 0.4), (0.6, 0.43), (0.25, 0.5), (0.02, 0.58)])

    def lencol(u, v):
        th = u * math.tau + math.pi
        y0 = 0.08 - 0.1 * math.cos(6 * th)
        y = 1.4 - v ** 1.0 * (1.4 - y0)
        r = R(y) * (1 + 0.1 * max(0, v - 0.45) * math.cos(6 * th))
        return math.sin(th) * r, y, math.cos(th) * r - 0.12 * max(0, v - 0.5) ** 2
    chapa(c, lencol, 48, 16, 0.03, lambda u, v: 1 if v > 0.6 and math.cos(6 * u * math.tau) < -0.2 else 0)
    for s in (-1, 1):
        bola(c, (s * 0.145, 1.02, 0.36), (0.07, 0.105, 0.035), 2, (-6, s * 20, 0), 11, 7)
        bola(c, (s * 0.145 - 0.02, 1.065, 0.397), (0.024, 0.03, 0.012), 3, seg=7, aneis=5)
        bola(c, (s * 0.255, 0.9, 0.31), (0.05, 0.03, 0.02), 4, (0, s * 38, 0), 8, 5)
        m = girar((-6, s * 20, 0))  # óculos redondos
        tubo(c, [Vector((s * 0.15, 1.02, 0.395)) + m @ Vector((math.sin(a) * 0.135, math.cos(a) * 0.135, 0)) for a in (i / 18 * math.tau for i in range(18))], [0.018], 5, 5, fechado=True)
        tubo(c, [(s * 0.3, 0.86, 0.08), (s * 0.47, 0.76, 0.2), (s * 0.38, 0.68, 0.42)], [0.13, 0.115, 0.075], 0, 9, 7)
    tubo(c, [(-0.03, 1.03, 0.435), (0.03, 1.03, 0.435)], [0.016], 5, 5, 1)
    bola(c, (0, 0.87, 0.392), (0.035, 0.045, 0.02), 2, seg=8, aneis=5)
    # capelo de estudioso, meio de lado
    M = Matrix.Translation((0.05, 1.37, -0.02)) @ girar((-8, 24, -10))
    tubo(c, [M @ Vector((0, -0.1, 0)), M @ Vector((0, 0.06, 0))], [0.235, 0.215], 10, 12, 1)
    pedra(c, M @ Vector((0, 0.08, 0)), (0.66, 0.05, 0.66), 10, 5, 3, (-8, 24, -10), borda=0.014, torto=0, quina=0.05)
    tubo(c, [M @ Vector((0, 0.11, 0)), M @ Vector((0.2, 0.12, 0.2)), M @ Vector((0.33, 0.06, 0.31)), M @ Vector((0.34, -0.12, 0.32))], [0.014], 5, 5, 8)
    bola(c, M @ Vector((0.34, -0.16, 0.32)), (0.034, 0.06, 0.034), 5, seg=7, aneis=5)
    v = parte('fantasma_livro')  # aberto, entre as mãos
    for s in (-1, 1):
        pedra(v, (s * 0.16, 0.0, 0), (0.33, 0.04, 0.42), 6, 5, 8, (24, 0, s * 13), borda=0.01, torto=0, quina=0.07)
        pedra(v, (s * 0.15, 0.04, 0), (0.28, 0.05, 0.37), 7, 7, 8, (24, 0, s * 13), borda=0.01, torto=0, quina=0.07)
    n = parte('fantasma_lanterna')
    tubo(n, [(0, -0.24, 0), (0, -0.19, 0)], [0.17, 0.15], 8, 8, 1)
    bola(n, (0, -0.04, 0), (0.125, 0.16, 0.125), 9, seg=10, aneis=7)
    for i in range(4):
        a = i / 4 * math.tau + 0.78
        tubo(n, [(math.sin(a) * 0.14, -0.2, math.cos(a) * 0.14), (math.sin(a) * 0.155, -0.04, math.cos(a) * 0.155), (math.sin(a) * 0.12, 0.12, math.cos(a) * 0.12)], [0.02], 8, 5, 4)
    tubo(n, [(0, 0.11, 0), (0, 0.16, 0), (0, 0.26, 0)], [0.16, 0.13, 0.03], 8, 8, 3)
    tubo(n, [(math.sin(a) * 0.06, 0.31 + math.cos(a) * 0.06, 0) for a in (i / 12 * math.tau for i in range(12))], [0.016], 8, 5, fechado=True)


# ---------- Wyrm: 0 escama · 1 escama clara · 2 cristal · 3 cristal claro · 4 cristal escuro · 5 preto · 6 branco · 7 íris · 8 chifre ----------
def wyrm():
    c = parte('wyrm_corpo')
    tubo(c, [(0, 0, -0.75), (0, 0.02, -0.2), (0, 0.05, 0.35), (0, 0.3, 0.85), (0, 0.6, 1.15)], [0.24, 0.36, 0.35, 0.22, 0.17], 0, 14, 18)
    tubo(c, [(0, -0.06, -0.7), (0, -0.07, -0.2), (0, -0.03, 0.4), (0, 0.22, 0.94), (0, 0.5, 1.23)], [0.17, 0.3, 0.28, 0.15, 0.1], 1, 12, 16)
    bola(c, (0, 0.72, 1.3), (0.24, 0.215, 0.27), 0, seg=14, aneis=9)
    bola(c, (0, 0.65, 1.56), (0.155, 0.12, 0.2), 0, seg=12, aneis=8)
    bola(c, (0, 0.6, 1.52), (0.15, 0.085, 0.215), 1, seg=12, aneis=7)
    for s in (-1, 1):
        olho(c, (s * 0.165, 0.775, 1.47), 0.085, s * 32, 7, 5, 6)
        bola(c, (s * 0.05, 0.7, 1.735), (0.018, 0.015, 0.014), 5, seg=6, aneis=4)
        cristal(c, (s * 0.12, 0.86, 1.2), 0.46, 0.065, (8, 3, 8), (-48, 0, s * -20), 5)
        cristal(c, (s * 0.2, 0.74, 1.14), 0.28, 0.05, (8, 3, 8), (-62, 0, s * -58), 5)
        for z in (0.32, -0.42):  # patinhas dobradas
            tubo(c, [(s * 0.22, -0.1, z), (s * 0.32, -0.25, z + 0.04), (s * 0.27, -0.36, z + 0.16)], [0.1, 0.075, 0.05], 0, 7, 6)
            bola(c, (s * 0.27, -0.38, z + 0.2), (0.06, 0.04, 0.08), 4, seg=6, aneis=4)
    for i, (y, z, l) in enumerate(((0.62, 0.92, 0.26), (0.42, 0.62, 0.34), (0.36, 0.3, 0.4), (0.35, -0.02, 0.38), (0.31, -0.32, 0.32), (0.25, -0.58, 0.26))):
        cristal(c, (0, y - 0.06, z), l, 0.085, (2, 3, 4), (-24, 0, 0), 5)
    t = parte('wyrm_cauda')  # gira em (0; 0; -0,7)
    tubo(t, [(0, 0, 0.06), (0.0, 0.0, -0.4), (0.1, 0.05, -0.85), (0.02, 0.14, -1.25), (-0.1, 0.24, -1.5)], [0.24, 0.18, 0.12, 0.07, 0.035], 0, 11, 14)
    for z, x, y, l in ((-0.18, 0.0, 0.17, 0.24), (-0.5, 0.04, 0.14, 0.2), (-0.8, 0.09, 0.13, 0.16)):
        cristal(t, (x, y - 0.03, z), l, 0.06, (2, 3, 4), (-30, 0, 0), 5)
    for r in ((-70, 0, 0), (-92, 34, 0), (-92, -34, 0)):
        cristal(t, (-0.1, 0.24, -1.46), 0.36, 0.075, (2, 3, 4), r, 5)
    a = parte('wyrm_asa')  # asa direita de cristal: dedos e lascas
    tubo(a, [(0, 0, 0.02), (0.45, 0.12, 0.14), (0.95, 0.1, 0.06)], [0.085, 0.07, 0.045], 0, 8, 8)
    for i, (x, z, l, ang, w) in enumerate(((0.95, 0.05, 1.15, 4, 0.13), (0.88, 0.05, 1.05, 24, 0.13), (0.74, 0.08, 0.95, 45, 0.13), (0.54, 0.1, 0.84, 64, 0.13), (0.32, 0.07, 0.72, 80, 0.12))):
        g = math.radians(ang)
        d = Vector((math.cos(g), 0, -math.sin(g)))
        lado = Vector((math.sin(g), 0, math.cos(g)))
        o = Vector((x, 0.09 - i * 0.012, z))
        bm = bmesh.new()
        meio = [o + d * l * f + lado * w * k for f, k in ((0, 0.25), (0.45, 1), (1, 0), (0.55, -1), (0, -0.25))]
        cimo, baixo = bm.verts.new(o + d * l * 0.45 + Vector((0, 0.05, 0))), bm.verts.new(o + d * l * 0.45 - Vector((0, 0.05, 0)))
        vs = [bm.verts.new(q) for q in meio]
        for k in range(5):
            bm.faces.new((vs[k], vs[(k + 1) % 5], cimo)).material_index = (3, 2, 4, 2, 3)[k]
            bm.faces.new((vs[(k + 1) % 5], vs[k], baixo)).material_index = (2, 4, 4, 2, 2)[k]
        guardar(a, bm, (0, 0, 0), (0, 0, 0), False)


# ---------- Estrela: 0 corpo · 1 claro · 2 preto · 3 branco · 4 bochecha · 5 ouro · 6 ouro escuro · 7 corrente ----------
def estrela():
    c = parte('estrela_corpo')

    def fofa(x, y, z):
        a = math.atan2(x, y)
        r = math.hypot(x, y)
        k = 0.5 + 0.5 * math.cos(5 * a)
        e = 0.56 + 0.44 * k ** 1.5
        return x * e, y * e, z * (0.45 + 0.55 * (1 - r) + 0.12 * k)
    # polos virados para a frente, para as pontas ficarem bem redondas
    def estrelinha(p, onde, raio, fundo, cor):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=12, radius=1)
        for v in bm.verts:
            x, y, z = fofa(*v.co)
            v.co = (x * raio, y * raio, z * fundo)
        guardar(p, bm, onde, (0, 0, 0), True, cor=cor)
    estrelinha(c, (0, 0, 0), 0.66, 0.3, 0)
    estrelinha(c, (0, 0, 0.06), 0.52, 0.27, 1)
    for s in (-1, 1):
        bola(c, (s * 0.12, 0.05, 0.3), (0.05, 0.078, 0.03), 2, (0, s * 14, 0), 10, 7)
        bola(c, (s * 0.12 - 0.016, 0.083, 0.328), (0.018, 0.023, 0.01), 3, seg=6, aneis=4)
        bola(c, (s * 0.205, -0.045, 0.265), (0.045, 0.028, 0.02), 4, (0, s * 26, 0), 8, 5)
    sorriso(c, (0, -0.05, 0.325), 0.062, 2, 0.02, 0.016)
    n = parte('estrela_anel')  # comum: o anel e a corrente que a prendem à torre
    tubo(n, [(math.sin(a) * 0.8, math.cos(a) * 0.8, 0) for a in (i / 36 * math.tau for i in range(36))], [0.035], 5, 6, fechado=True)
    for i in range(4):
        a = i / 4 * math.tau + 0.785
        bola(n, (math.sin(a) * 0.8, math.cos(a) * 0.8, 0), (0.07, 0.07, 0.07), 6, (0, 0, 0), 4, 2)
    k = parte('estrela_coroa')  # especial: a coroa do Sol
    tubo(k, [(math.sin(a) * 0.8, math.cos(a) * 0.8, 0) for a in (i / 40 * math.tau for i in range(40))], [0.055], 5, 7, fechado=True)
    for i in range(12):
        a = i / 12 * math.tau
        l = 0.4 if i % 2 == 0 else 0.24
        pena(k, (math.sin(a) * (0.82 + l), math.cos(a) * (0.82 + l), 0), l * 1.05, 0.1 if i % 2 == 0 else 0.075, 5 if i % 2 == 0 else 6, (0, 0, -math.degrees(a)), 0.05, 6, 6)


# ---------- Fênix: 0 corpo · 1 claro · 2 chama · 3 ponta · 4 bico · 5 preto · 6 branco · 7 íris ----------
def fenix():
    c = parte('fenix_corpo')
    tubo(c, [(0, 0.0, -0.5), (0, 0.0, -0.1), (0, 0.06, 0.25), (0, 0.25, 0.42)], [0.1, 0.28, 0.27, 0.17], 0, 14, 12)
    tubo(c, [(0, -0.05, -0.35), (0, -0.07, 0.0), (0, 0.0, 0.31), (0, 0.18, 0.47)], [0.08, 0.22, 0.2, 0.12], 1, 12, 10)
    bola(c, (0, 0.36, 0.44), (0.21, 0.2, 0.2), 0, seg=14, aneis=9)
    bola(c, (0, 0.32, 0.52), (0.15, 0.14, 0.14), 1, seg=12, aneis=7)
    bola(c, (0, 0.33, 0.68), (0.05, 0.06, 0.12), 4, (14, 0, 0), 8, 7, lambda x, y, z: (x * (1 - 0.5 * max(0, z)), y * (1 - 0.6 * max(0, z)) - 0.5 * max(0, z) ** 2, z))
    for s in (-1, 1):
        olho(c, (s * 0.125, 0.39, 0.585), 0.066, s * 36, 7, 5, 6)
        pena(c, (s * 0.21, 0.52, 0.55), 0.24, 0.035, 2, deitada((s * -0.45, -0.32, 0.35), (s * 0.6, 0.5, 0.7)), 0.025, 6, 6)
        tubo(c, [(s * 0.1, -0.22, 0.02), (s * 0.1, -0.33, 0.06)], [0.035, 0.028], 4, 6, 2)
        for a in (-26, 26, 0):
            bola(c, (s * 0.1 + math.sin(math.radians(a)) * 0.05, -0.345, 0.09 + math.cos(math.radians(a)) * 0.045), (0.02, 0.02, 0.06), 4, (0, a, 0), 6, 4)
    for i, (x, l, r) in enumerate(((0, 0.42, 0), (-0.06, 0.34, 20), (0.06, 0.34, -20), (0, 0.26, 0))):  # crista de fogo
        chama(c, (x, 0.5 - (i == 3) * 0.02, 0.4 - (i == 3) * 0.12), l, 0.062, 2 if i else 3, (-34 - (i == 3) * 26, 0, r), 0.2, 7)
    for i, (a, l) in enumerate(((0, 1.15), (-17, 1.0), (17, 1.0), (-34, 0.75), (34, 0.75))):  # cauda comprida com olho de chama
        g = math.radians(a)
        d = Vector((math.sin(g), -0.12 + 0.02 * i, -math.cos(g)))
        o = Vector((0, 0.03 - i * 0.012, -0.36))
        pena(c, o, l, 0.1, 0 if i in (1, 2) else 2, deitada(d), 0.032, 7, 7)
        q = o + d.normalized() * l * 0.86 + Vector((0, 0.02, 0))
        bola(c, q, (0.07, 0.028, 0.1), 3, (0, -a, 0), 8, 5)
    asa_penas(parte('fenix_asa'), 1.35, (2, 0, 0), 6, 0.028, 0.125)
    p = parte('fenix_asa')
    for i in range(3):  # pontas acesas
        g = math.radians(-4 + 26 * i)
        pena(p, (0.72 - i * 0.1, 0.035, 0.05), 0.5 - i * 0.05, 0.05, 3, deitada((math.cos(g), -0.05, -math.sin(g))), 0.03, 6, 5)


# ---------- Grifo: 0 pelo · 1 pelo escuro · 2 pena branca · 3 pena sombra · 4 bico · 5 preto · 6 branco · 7 íris · 8 asa · 9 asa clara · 10 ouro · 11 ouro escuro ----------
def grifo():
    c = parte('grifo_corpo')
    tubo(c, [(0, -0.02, -0.72), (0, 0.0, -0.35), (0, 0.02, 0.1), (0, 0.12, 0.38)], [0.24, 0.32, 0.31, 0.27], 0, 14, 12)
    for i, (y, z, r) in enumerate(((0.02, 0.36, 0.3), (0.17, 0.44, 0.26), (0.3, 0.48, 0.21))):  # peito de penas
        for k in range(9):
            a = k / 9 * math.tau + i * 0.35
            pena(c, (math.sin(a) * r * 0.72, y + 0.13 + 0.03 * math.cos(a), z - 0.05 + math.cos(a) * r * 0.62), 0.27, 0.095, 2 if (i + k) % 3 else 3, Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(math.radians(-32), 4, 'X'), 0.05, 6, 5)
    bola(c, (0, 0.5, 0.56), (0.25, 0.235, 0.25), 2, seg=14, aneis=9)
    bola(c, (0, 0.44, 0.83), (0.095, 0.105, 0.17), 4, (10, 0, 0), 10, 8, lambda x, y, z: (x * (1 - 0.55 * max(0, z)), y * (1 - 0.35 * max(0, z)) - 0.75 * max(0, z) ** 2.4, z))
    for s in (-1, 1):
        olho(c, (s * 0.15, 0.54, 0.73), 0.075, s * 34, 7, 5, 6)
        pena(c, (s * 0.25, 0.69, 0.68), 0.27, 0.042, 3, deitada((s * -0.5, -0.32, 0.35), (s * 0.6, 0.5, 0.7)), 0.03, 6, 6)
        pena(c, (s * 0.2, 0.93, 0.44), 0.36, 0.075, 1, (-12, 0, s * -14), 0.05, 7, 6)
        for z, k in ((0.24, 1), (-0.52, 0)):
            if k:  # patas de águia na frente
                tubo(c, [(s * 0.2, -0.08, z), (s * 0.22, -0.32, z + 0.03), (s * 0.22, -0.5, z + 0.04)], [0.12, 0.075, 0.05], 4 if False else 0, 8, 6)
                for a in (-28, 0, 28):
                    bola(c, (s * 0.22 + math.sin(math.radians(a)) * 0.07, -0.53, z + 0.06 + math.cos(math.radians(a)) * 0.07), (0.03, 0.032, 0.085), 4, (0, a, 0), 6, 5)
            else:  # patas de leão atrás
                bola(c, (s * 0.22, -0.12, z), (0.14, 0.22, 0.2), 0, seg=10, aneis=7)
                tubo(c, [(s * 0.23, -0.24, z - 0.04), (s * 0.24, -0.42, z - 0.05), (s * 0.24, -0.5, z)], [0.085, 0.06, 0.06], 0, 8, 6)
                bola(c, (s * 0.24, -0.52, z + 0.06), (0.085, 0.055, 0.12), 0, seg=9, aneis=6)
    tubo(c, [(0, 0.05, -0.85), (0, 0.0, -1.1), (0.08, 0.2, -1.32), (0.06, 0.48, -1.32)], [0.06, 0.05, 0.042, 0.036], 0, 7, 12)
    for a in range(5):
        pena(c, (0.06, 0.42, -1.32), 0.3, 0.085, 1, (180 + 18 * math.sin(a * 1.26), 0, 18 * math.cos(a * 1.26)), 0.075, 6, 5)
    asa_penas(parte('grifo_asa'), 1.75, (8, 9, 0), 7, 0.032, 0.15)
    g = parte('grifo_ouro')  # especial: armadura celeste
    chapa(g, lambda u, v: (lambda a, po: (math.sin(a) * math.sin(po) * 0.275, 0.5 + math.cos(po) * 0.262, 0.545 + math.cos(a) * math.sin(po) * 0.275))(math.radians(50 + 260 * u), v * 1.45), 20, 6, 0.03, lambda u, v: 11 if v > 0.82 else 10)
    pena(g, (0, 0.95, 0.72), 0.34, 0.055, 11, (38, 0, 0), 0.04, 6, 5)
    for s in (-1, 1):
        for j in range(3):
            pena(g, (s * (0.38 + j * 0.05), 0.84 - j * 0.12, 0.4 - j * 0.02), 0.32 - j * 0.02, 0.055, 10 if j != 1 else 11, (-14, 0, s * (-36 - j * 18)), 0.035, 6, 5)
        bola(g, (s * 0.27, 0.56, 0.54), (0.045, 0.075, 0.075), 11, seg=9, aneis=6)
    chapa(g, lambda u, v: (lambda a, y: (math.sin(a) * (0.33 - 0.06 * v), y, 0.36 + math.cos(a) * (0.36 - 0.1 * v)))(math.radians(-62 + 124 * u), 0.24 - v * 0.42 + 0.1 * abs(u - 0.5)), 12, 5, 0.04, lambda u, v: 11 if v > 0.8 or v < 0.2 else 10)
    bola(g, (0, 0.07, 0.71), (0.06, 0.085, 0.04), 7, (12, 0, 0), 4, 2)


# ---------- Ent: 0 casca · 1 casca clara · 2 casca escura · 3 folha · 4 folha clara · 5 folha escura · 6 preto · 7 olho · 8 cogumelo · 9 branco · 10 musgo ----------
def ent():
    c = parte('ent_corpo')
    R = perfil([(1.95, 0.46), (1.6, 0.4), (1.1, 0.42), (0.7, 0.5), (0.42, 0.58)])

    def tronco(u, v):
        th, y = u * math.tau, 1.95 - v * 1.53
        r = R(y) * (1 + 0.055 * math.cos(11 * th + 1.4 * math.sin(y * 3)))
        return math.sin(th) * r, y, math.cos(th) * r * 0.94
    chapa(c, tronco, 66, 9, 0, lambda u, v: 2 if math.cos(11 * u * math.tau + 1.4 * math.sin((1.95 - v * 1.53) * 3)) < -0.5 else 0)
    for i, a in enumerate((28, -28, 95, -95, 152, -152)):  # raízes que servem de pés
        g = math.radians(a)
        d = Vector((math.sin(g), 0, math.cos(g)))
        l = 0.36 if i < 2 else 0.26
        tubo(c, [d * 0.3 + Vector((0, 0.62, 0)), d * 0.45 + Vector((0, 0.3, 0)), d * (0.5 + l * 0.6) + Vector((0, 0.09, 0)), d * (0.6 + l) + Vector((0, 0.04, 0))], [0.2, 0.17, 0.11, 0.035], 0 if i % 2 else 2, 8, 8)
    # rosto: olhos fundos e acesos, sobrancelhas de casca, nariz de galho e bigode de musgo
    for s in (-1, 1):
        bola(c, (s * 0.18, 1.42, 0.345), (0.125, 0.13, 0.07), 6, (0, s * 18, s * 6), 11, 7)
        bola(c, (s * 0.18, 1.42, 0.385), (0.08, 0.085, 0.05), 7, (0, s * 18, 0), 9, 6)
        bola(c, (s * 0.175, 1.415, 0.425), (0.035, 0.05, 0.02), 6, (0, s * 18, 0), 8, 5)
        pena(c, (s * 0.38, 1.67, 0.33), 0.36, 0.075, 1, deitada((s * -1, -0.42, 0.22), (0, 0.3, 1)), 0.075, 7, 6)
        for j, (l, i) in enumerate(((0.36, 56), (0.32, 28))):
            pena(c, (s * 0.04, 1.2, 0.44), l, 0.075, 10, (-8, 0, s * i), 0.05, 7, 6)
    tubo(c, [(0, 1.42, 0.38), (0, 1.3, 0.5), (0.01, 1.22, 0.6)], [0.07, 0.075, 0.05], 1, 7, 5)
    tubo(c, [(-0.13, 1.0, 0.44), (0, 0.96, 0.47), (0.13, 1.0, 0.44)], [0.02, 0.035, 0.02], 6, 6, 6)
    for x, y, z, k in ((0.42, 0.92, 0.22, 1), (0.47, 0.76, 0.16, 0.75), (-0.46, 0.7, 0.24, 0.85)):  # cogumelos
        s = 1 if x > 0 else -1
        tubo(c, [(x, y, z), (x + s * 0.1, y + 0.08, z + 0.03)], [0.03 * k], 9, 6, 2)
        bola(c, (x + s * 0.11, y + 0.09, z + 0.035), (0.1 * k, 0.065 * k, 0.1 * k), 8, (0, 0, s * -20), 9, 6)
        bola(c, (x + s * 0.13, y + 0.1 + 0.04 * k, z + 0.07), (0.022, 0.018, 0.022), 9, seg=5, aneis=4)

    # copa em camadas de folhas
    def moita(x, y, z, r, cor, n=11, sem=1):
        bola(c, (x, y, z), (r, r * 0.86, r), cor, (0, sem * 40, 0), 14, 9, lambda a, b, d: tuple(q * (1 + 0.075 * math.cos(4 * math.atan2(a, d)) * math.cos(3.4 * b)) for q in (a, b, d)))
    for k, (x, y, z, r, cor) in enumerate(((0, 2.36, -0.02, 0.68, 3), (0.55, 2.08, 0.06, 0.42, 5), (-0.55, 2.12, 0.0, 0.44, 5), (0.08, 2.08, 0.4, 0.34, 4), (-0.28, 2.16, 0.36, 0.3, 3), (0.3, 2.62, 0.12, 0.38, 4), (-0.26, 2.66, 0.05, 0.4, 4), (0.05, 2.1, -0.46, 0.44, 5))):
        moita(x, y, z, r, cor, sem=k)
    f = parte('ent_flores')
    r = random.Random(5)
    for x, y, z in ((0.1, 2.28, 0.72), (-0.42, 2.36, 0.54), (0.5, 2.5, 0.44), (-0.1, 2.72, 0.46), (0.75, 2.2, 0.38), (-0.8, 2.2, 0.3), (0.28, 2.94, 0.26), (-0.4, 2.92, 0.25), (0.45, 2.0, 0.42)):
        n = Vector((x, y - 2.25, z)).normalized()
        m = deitada(Vector((0, -1, 0.01)), n) if abs(n.y) < 0.9 else deitada((1, 0, 0), n)
        for i in range(5):
            a = i / 5 * math.tau + r.random()
            bola(f, Vector((x, y, z)) + m.to_3x3() @ Vector((math.sin(a) * 0.055, math.cos(a) * 0.055, 0)), (0.045, 0.045, 0.026), 9, m, 6, 4)
        bola(f, Vector((x, y, z)) + n * 0.02, (0.03, 0.03, 0.03), 7, m, 6, 4)
    a = parte('ent_braco')  # braço direito; a origem é o ombro
    tubo(a, [(-0.08, 0.02, 0), (0.18, -0.12, 0.02), (0.3, -0.45, 0.05), (0.3, -0.78, 0.12)], [0.13, 0.115, 0.095, 0.11], 0, 9, 10)
    for x, z, dx, dz in ((0.24, 0.16, -0.06, 0.06), (0.31, 0.2, 0.0, 0.09), (0.38, 0.15, 0.06, 0.06), (0.24, 0.08, -0.07, -0.02)):
        tubo(a, [(x, -0.78, z), (x + dx, -0.92, z + dz), (x + dx * 0.6, -1.05, z + dz * 1.3)], [0.045, 0.038, 0.012], 2, 6, 5)
    for x, y, l, g in ((0.12, 0.02, 0.26, 165), (0.2, -0.04, 0.24, 125), (0.27, -0.18, 0.2, 95)):
        pena(a, (x, y, 0.04), l, 0.075, 4, (0, 0, g), 0.035, 7, 5)


# ---------- Titã: 0 pedra · 1 borda · 2 escura · 3 borda da escura · 4 placa · 5 borda da placa · 6 preto · 7 runa · 8 ouro · 9 ouro escuro ----------
def tita():
    c = parte('tita_corpo')
    pedra(c, (0, 0.86, 0), (0.78, 0.34, 0.56), 2, 3, 201, afina=0.8)
    pedra(c, (0, 1.18, 0.0), (0.64, 0.36, 0.5), 0, 1, 202, afina=0.9)
    pedra(c, (0, 1.68, 0.0), (1.42, 0.86, 0.8), 0, 1, 203, afina=0.6, borda=0.045)
    for s in (-1, 1):
        pedra(c, (s * 0.36, 1.78, 0.34), (0.54, 0.5, 0.22), 4, 5, 205 + s, (-6, s * 15, s * 6), afina=0.78, borda=0.03, torto=0.05)
        # ombros em bloco, como menires
        pedra(c, (s * 0.84, 2.02, 0), (0.56, 0.52, 0.62), 2, 3, 210 + s, (0, 0, s * -9), borda=0.04, torto=0.06)
        pedra(c, (s * 0.92, 2.36, -0.02), (0.36, 0.34, 0.44), 4, 5, 214 + s, (0, s * 10, s * -20), afina=1.45, borda=0.03, torto=0.06)
        pedra(c, (s * 0.27, 0.5, 0), (0.36, 0.44, 0.42), 0, 1, 218 + s, borda=0.03)
        pedra(c, (s * 0.29, 0.16, 0.05), (0.46, 0.32, 0.6), 2, 3, 221 + s, afina=1.12, borda=0.03)
        pedra(c, (s * 0.14, 2.36, 0.345), (0.17, 0.085, 0.05), 7, 7, 3, (0, 0, s * 9), borda=0, torto=0.02, quina=0.3)
    pedra(c, (0, 1.72, 0.36), (0.3, 0.6, 0.16), 6, 6, 224, borda=0, torto=0.03)
    # cabeça alta de menir, com viseira e queixo
    pedra(c, (0, 2.38, 0.06), (0.62, 0.62, 0.5), 0, 1, 230, afina=0.88, borda=0.035, torto=0.05)
    pedra(c, (0, 2.36, 0.305), (0.5, 0.17, 0.06), 6, 6, 2, borda=0, torto=0.02)
    pedra(c, (0, 2.54, 0.27), (0.66, 0.18, 0.26), 4, 5, 233, (8, 0, 0), borda=0.028, torto=0.04)
    pedra(c, (0, 2.16, 0.25), (0.42, 0.24, 0.3), 2, 3, 236, afina=0.75, borda=0.028, torto=0.04)
    for x, h in ((-0.2, 0.26), (0, 0.4), (0.2, 0.26)):
        pedra(c, (x, 2.72 + h * 0.32, 0.02), (0.19, h, 0.26), 2, 3, 240 + round(x * 10), (0, 0, x * -60), afina=1.5, borda=0.022, torto=0.05)
    # runa grande do peito (algiz)
    n = 0.62
    for x1, y1, x2, y2 in ((0, -0.24, 0, 0.25), (0, 0.02, -0.1, 0.22), (0, 0.02, 0.1, 0.22)):
        tubo(c, [(x1, 1.72 + y1, 0.45), (x2, 1.72 + y2, 0.45)], [0.032], 7, 6, 1)
    for y, z in ((0.86, 0.3), (1.18, 0.265)):
        for x in (-0.16, 0, 0.16):
            bola(c, (x, y, z), (0.035, 0.055, 0.025), 7, seg=4, aneis=2)
    k = parte('tita_coroa')  # especial: coroa e braçadeiras douradas
    tubo(k, [(math.sin(a) * 0.4, 2.68, 0.06 + math.cos(a) * 0.36) for a in (i / 22 * math.tau for i in range(22))], [0.062], 8, 7, fechado=True)
    for i in range(7):
        a = i / 7 * math.tau
        pena(k, (math.sin(a) * 0.45, 2.98, 0.06 + math.cos(a) * 0.4), 0.33, 0.085, 8, (0, math.degrees(a), 0), 0.04, 5, 5)
        bola(k, (math.sin(a) * 0.45, 2.7, 0.06 + math.cos(a) * 0.41), (0.04, 0.05, 0.04), 7, seg=4, aneis=2)
    a = parte('tita_braco')  # braço direito com o antebraço flutuando num aro de runas
    pedra(a, (0.06, -0.28, 0), (0.34, 0.5, 0.38), 0, 1, 250, borda=0.03)
    tubo(a, [(0.08 + math.sin(g) * 0.13, -0.585, math.cos(g) * 0.13) for g in (i / 12 * math.tau for i in range(12))], [0.045], 7, 6, fechado=True)
    pedra(a, (0.1, -0.98, 0.03), (0.52, 0.66, 0.54), 2, 3, 252, borda=0.04, torto=0.07)
    pedra(a, (0.1, -0.82, 0.05), (0.6, 0.2, 0.62), 4, 5, 254, borda=0.028, torto=0.05)
    pedra(a, (0.1, -1.38, 0.05), (0.44, 0.24, 0.46), 0, 1, 256, borda=0.03)
    for i in range(3):
        pedra(a, (-0.03 + i * 0.14, -1.45, 0.26), (0.14, 0.22, 0.16), 4, 5, 258 + i, (12, 0, 0), borda=0.018, torto=0.05)
    for y in (-1.02, -1.16):
        pedra(a, (0.1, y, 0.315), (0.24 if y > -1.1 else 0.15, 0.045, 0.04), 7, 7, 7, borda=0, torto=0.02)
    bola(parte('tita_pedra'), (0, 0, 0), (0.15, 0.24, 0.15), 7, seg=4, aneis=2)


# ---------- Kraken: 0 pele · 1 pele escura · 2 ventosa · 3 preto · 4 branco · 5 íris · 6 mancha · 7 estrela ----------
def kraken():
    c = parte('kraken_corpo')
    bola(c, (0, 0.86, -0.04), (0.6, 0.74, 0.56), 0, seg=20, aneis=13, forma=lambda x, y, z: (x * (1 - 0.2 * y - 0.12 * y * y), y, z * (1 - 0.18 * y) - 0.22 * max(0, y) ** 2))
    bola(c, (0, 0.38, 0), (0.5, 0.27, 0.47), 1, seg=16, aneis=8)
    for s in (-1, 1):  # barbatanas e olhões
        chapa(c, lambda u, v: (s * (0.3 + v * (0.42 * math.sin(u * math.pi) ** 0.8)), 1.0 + u * 0.62 + v * 0.12, -0.16 - v * 0.08), 10, 3, 0.05, lambda u, v: 1)
        olho(c, (s * 0.25, 0.72, 0.475), 0.185, s * 24, 5, 3, 4)
        pena(c, (s * 0.46, 1.06, 0.42), 0.42, 0.075, 1, deitada((s * -1, -0.42, 0.2), (0, 0.35, 1)), 0.06, 7, 6)
    tubo(c, [(-0.08, 0.45, 0.47), (0, 0.42, 0.495), (0.08, 0.45, 0.47)], [0.016, 0.026, 0.016], 3, 6, 6)
    for x, y, z, r in ((0.2, 1.24, 0.3, 0.08), (-0.18, 1.32, 0.26, 0.065), (-0.32, 1.14, 0.3, 0.05), (0.04, 1.4, 0.2, 0.05), (0.38, 1.06, 0.22, 0.05)):
        bola(c, (x, y, z - 0.03), (r, r, 0.05), 6, (-35, x * 60, 0), 8, 5)
    e = parte('kraken_estrelas')  # especial: céu do abismo em volta da cabeça
    for k in range(6):
        b = k / 6 * math.tau
        q = Vector((math.sin(b) * 0.78, 1.12 + (k % 2) * 0.24, math.cos(b) * 0.72))
        for i in range(4):
            a = i / 4 * math.tau
            bola(e, q + Vector((math.sin(a) * 0.055, math.cos(a) * 0.055, 0)), (0.026 if i % 2 == 0 else 0.07, 0.07 if i % 2 == 0 else 0.026, 0.026), 7, seg=4, aneis=2)
    t = parte('kraken_braco')  # tentáculo enrolado para fora; origem na base
    curv = [(0, 0.12, -0.08), (0, -0.16, 0.05), (0, -0.46, 0.14), (0, -0.68, 0.34), (0, -0.62, 0.56), (0, -0.45, 0.54), (0, -0.47, 0.42)]
    tubo(t, curv, [0.17, 0.15, 0.12, 0.09, 0.065, 0.045, 0.02], 0, 9, 20)
    cc = curva(curv, 20)
    for i in range(3, 16, 2):
        d = (cc[i + 1] - cc[i - 1]).normalized()
        fora = Vector((0, d.z, -d.y))
        r = 0.155 * (1 - i / 21) + 0.02
        bola(t, cc[i] - fora * r * 0.75, (r * 0.5, 0.03, r * 0.5), 2, Vector((0, 1, 0)).rotation_difference(-fora).to_matrix().to_4x4(), 7, 4)


# ---------- Dragão: 0 escama · 1 escama escura · 2 barriga · 3 barriga sombra · 4 chifre · 5 preto · 6 branco · 7 íris · 8 membrana · 9 cristal · 10 cristal claro ----------
def dragao():
    c = parte('dragao_corpo')
    tubo(c, [(0, -0.05, -0.85), (0, -0.02, -0.4), (0, 0.0, 0.1), (0, 0.08, 0.5), (0, 0.42, 0.82), (0, 0.72, 0.95)], [0.26, 0.43, 0.46, 0.36, 0.24, 0.2], 0, 15, 20)
    B = curva([(0, -0.16, -0.75), (0, -0.16, -0.3), (0, -0.13, 0.16), (0, -0.02, 0.6), (0, 0.33, 0.93), (0, 0.62, 1.07)], 9)
    for i in range(9):  # placas da barriga
        q, d = (B[i] + B[i + 1]) / 2, (B[i + 1] - B[i]).normalized()
        r = (0.2, 0.31, 0.36, 0.38, 0.36, 0.3, 0.22, 0.17, 0.14)[i]
        bola(c, q, (r, 0.1, r * 0.9), 2 if i % 2 else 3, Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(), 12, 6)
    # cabeça grande com focinho, narinas, dentes e chifres
    bola(c, (0, 0.9, 1.05), (0.31, 0.27, 0.32), 0, seg=16, aneis=10)
    bola(c, (0, 0.82, 1.38), (0.215, 0.155, 0.27), 0, seg=14, aneis=9, forma=lambda x, y, z: (x * (1 - 0.1 * z), y + 0.12 * max(0, z), z))
    bola(c, (0, 0.71, 1.33), (0.2, 0.1, 0.28), 2, (4, 0, 0), 12, 7)
    for s in (-1, 1):
        olho(c, (s * 0.205, 0.975, 1.265), 0.105, s * 34, 7, 5, 6)
        pena(c, (s * 0.34, 1.17, 1.2), 0.34, 0.06, 1, deitada((s * -0.5, -0.36, 0.45), (s * 0.6, 0.5, 0.7)), 0.05, 7, 6)
        bola(c, (s * 0.095, 0.925, 1.59), (0.055, 0.045, 0.06), 0, seg=8, aneis=5)
        bola(c, (s * 0.1, 0.93, 1.645), (0.022, 0.018, 0.014), 5, seg=6, aneis=4)
        bola(c, (s * 0.12, 0.725, 1.555), (0.026, 0.06, 0.026), 6, (180, 0, 0), 6, 5, lambda x, y, z: (x * (1 - y) / 2, y, z * (1 - y) / 2))
        tubo(c, [(s * 0.17, 1.08, 0.95), (s * 0.3, 1.26, 0.74), (s * 0.33, 1.46, 0.52), (s * 0.27, 1.64, 0.44)], [0.085, 0.068, 0.045, 0.006], 4, 8, 10)
        for j in range(2):
            pena(c, (s * (0.5 - j * 0.03), 0.93 - j * 0.17, 0.78), 0.3 - j * 0.04, 0.08, 1, deitada((s * -1, -0.1, 0.65), (0, 1, 0.2)), 0.045, 7, 5)
        for z, k in ((0.34, 0.8), (-0.42, 1)):  # patas
            bola(c, (s * 0.34, -0.18, z), (0.17 * k, 0.24 * k, 0.21 * k), 0, seg=10, aneis=7)
            tubo(c, [(s * 0.37, -0.28, z + 0.03), (s * 0.4, -0.46, z - 0.02), (s * 0.4, -0.55, z + 0.07)], [0.11 * k, 0.085 * k, 0.08], 0, 8, 6)
            for a in (-26, 0, 26):
                g = math.radians(a)
                bola(c, (s * 0.4 + math.sin(g) * 0.1, -0.575, z + 0.1 + math.cos(g) * 0.09), (0.045, 0.042, 0.075), 0, (0, a, 0), 7, 5)
                bola(c, (s * 0.4 + math.sin(g) * 0.16, -0.585, z + 0.1 + math.cos(g) * 0.165), (0.024, 0.024, 0.05), 4, (0, a, 0), 6, 4)
    t = parte('dragao_cauda')  # gira em (0; -0,05; -0,8)
    tubo(t, [(0, 0, 0.05), (0, -0.04, -0.4), (0.08, -0.02, -0.8), (0.04, 0.12, -1.15), (-0.08, 0.3, -1.35)], [0.27, 0.2, 0.13, 0.08, 0.045], 0, 11, 14)
    for sx in (-1, 1):
        pena(t, (-0.08, 0.27, -1.33), 0.42, 0.12, 1, deitada((sx * 0.45 - 0.25, 0.55, -0.6), (0, 0.6, 0.5)), 0.045, 6, 6)
    lombo = [(1.18, 0.72, 0.2), (0.86, 0.56, 0.24), (0.5, 0.3, 0.28), (0.47, 0.0, 0.3), (0.42, -0.3, 0.28), (0.36, -0.6, 0.24)]
    esp = parte('dragao_espinhos')
    cri = parte('dragao_cristais')
    for y, z, l in lombo:
        pena(esp, (0, y - 0.1 + l * 1.0, z - l * 0.45), l * 1.15, 0.1, 1, (-24 + 48, 90, 0) if False else Matrix.Rotation(math.radians(24), 4, 'X') @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 0.05, 6, 5)
        cristal(cri, (0, y - 0.12, z), l * 1.5, 0.095, (9, 10, 9), (-24, 0, 0), 5)
    for s in (-1, 1):
        for y, z in ((0.36, 0.3), (0.34, -0.16)):
            cristal(cri, (s * 0.24, y - 0.03, z), 0.24, 0.062, (9, 10, 9), (-14, 0, s * -36), 5)
    a = parte('dragao_asa')  # asa direita de morcego: ossos, garras e membrana recortada
    om, pu = (0, 0, 0.05), (0.62, 0.16, 0.42)
    pts = [(1.95, 0.05, 0.3), (1.72, 0.0, -0.42), (1.12, -0.02, -0.82), (0.42, -0.02, -0.72)]
    fundo = [(1.62, 0.02, -0.02), (1.25, 0.0, -0.42), (0.68, -0.01, -0.5), (0.12, 0.0, -0.42)]
    borda = [om, pu, pts[0]]
    for i in range(4):
        borda.append(fundo[i])
        if i < 3:
            borda.append(pts[i + 1])
    placa(a, [borda[0], borda[1], pts[0], fundo[0], pts[1], fundo[1], pts[2], fundo[2], pts[3], fundo[3]], 0.03, 8)
    tubo(a, [om, (0.3, 0.1, 0.27), pu], [0.1, 0.075, 0.07], 0, 8, 7)
    for q, r in zip(pts, (0.06, 0.05, 0.045, 0.04)):
        m = (Vector(pu) + Vector(q)) / 2 + Vector((0, 0.05, 0.03))
        tubo(a, [pu, m, q], [r, r * 0.8, 0.012], 0, 7, 8)
    bola(a, pu, (0.085, 0.085, 0.085), 0, seg=8, aneis=6)
    tubo(a, [pu, Vector(pu) + Vector((0.02, 0.08, 0.13)), Vector(pu) + Vector((0.06, 0.1, 0.24))], [0.05, 0.035, 0.004], 4, 6, 5)


LETRAS = ''.join(chr(c) for c in range(35, 127) if chr(c) not in "'\\\\<`$")[:87]


# ---------- Artes da aba Melhorias (pedido do Vander: no mesmo jeito dos familiares) ----------
# Cada arte cabe num quadro de -1,1 a 1,1 visto de frente; as partes que se mexem no cartão são peças separadas.
def bloco(p, onde, tam, cor, rot=(0, 0, 0), borda=0.05, borda_cor=None):
    """Caixa com as quinas chanfradas; o chanfro pode ter um tom mais claro, como brilho de desenho."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = (v.co.x * tam[0], v.co.y * tam[1], v.co.z * tam[2])
    guardar(p, bm, onde, rot, False, borda, cor, borda_cor)


def prisma(p, pts, esp, cor, z=0.0, borda=0.03, borda_cor=None, rot=(0, 0, 0)):
    """Figura recortada (pontos x, y no sentido anti-horário) com espessura para a frente."""
    bm = bmesh.new()
    a = [bm.verts.new((x, y, esp / 2)) for x, y in pts]
    b = [bm.verts.new((x, y, -esp / 2)) for x, y in pts]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((a[i], b[i], b[j], a[j]))
    guardar(p, bm, (0, 0, z), rot, False, borda, cor, borda_cor)


def cone(p, onde, r1, r2, alto, cor, rot=(0, 0, 0), lados=12, borda=0.0, borda_cor=None):
    """Cone ou cilindro em pé; a origem é o meio."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=lados, radius1=r1, radius2=max(r2, 0.004), depth=alto)
    bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.radians(-90), 3, 'X'))
    guardar(p, bm, onde, rot, False, borda, cor, borda_cor)


def melhorias():
    # livro: 0 capa · 1 capa clara · 2 folhas · 3 ouro · 4 ouro claro · 5 lombada
    c = parte('mel_livro')
    bloco(c, (0, -0.05, -0.2), (1.44, 1.76, 0.12), 0, borda_cor=1)
    bloco(c, (0.05, -0.05, 0.0), (1.32, 1.62, 0.3), 2, borda=0.02)
    bloco(c, (0, -0.05, 0.2), (1.44, 1.76, 0.12), 0, borda_cor=1)
    bloco(c, (-0.68, -0.05, 0.0), (0.16, 1.76, 0.52), 5, borda=0.07, borda_cor=1)
    for y in (-0.82, 0.72):
        for x in (-0.5, 0.6):
            bloco(c, (x, y, 0.28), (0.2, 0.2, 0.06), 3, borda_cor=4)
    for y in (0.35, -0.5):
        bloco(c, (-0.68, y, 0.0), (0.2, 0.1, 0.56), 3, borda=0.02, borda_cor=4)
    # seta: 0 ouro · 1 ouro claro
    c = parte('mel_seta')
    prisma(c, [(-0.2, -0.55), (0.3, -0.55), (0.3, -0.05), (0.62, -0.05), (0.05, 0.62), (-0.52, -0.05), (-0.2, -0.05)], 0.2, 0, 0.42, 0.06, 1)
    # bigorna: 0 ferro · 1 ferro claro · 2 ferro escuro · 3 brasa · 4 brasa clara
    c = parte('mel_bigorna')
    bloco(c, (0.12, -0.2, 0), (1.3, 0.36, 0.7), 0, borda=0.08, borda_cor=1)
    cone(c, (-0.75, -0.19, 0), 0.02, 0.19, 0.55, 0, (0, 0, -90), 10)
    bloco(c, (0.12, -0.5, 0), (0.6, 0.3, 0.46), 2, borda=0.05, borda_cor=0)
    bloco(c, (0.12, -0.76, 0), (1.12, 0.26, 0.74), 0, borda=0.08, borda_cor=1)
    bloco(c, (-0.02, 0.05, 0.05), (0.72, 0.15, 0.3), 3, borda=0.05, borda_cor=4)
    # martelo: 0 ferro · 1 ferro claro · 2 cabo · 3 cabo claro · 4 ouro
    c = parte('mel_martelo')
    tubo(c, [(-0.02, 0.42, 0.1), (0.92, 0.42, 0.1)], [0.085, 0.095], 2)
    bloco(c, (0.86, 0.42, 0.1), (0.16, 0.24, 0.24), 4, borda=0.03)
    bloco(c, (-0.14, 0.44, 0.1), (0.4, 0.66, 0.44), 0, borda=0.09, borda_cor=1)
    bloco(c, (-0.14, 0.44, 0.1), (0.46, 0.14, 0.5), 4, borda=0.02)
    # fusão: cristal do meio e os dois pequenos: 0, 1, 2 tons do cristal; base: 0 pedra · 1 pedra clara · 2 runa
    cristal(parte('mel_cristal'), (0, -0.05, 0), 0.95, 0.36, (0, 1, 2))
    cone(parte('mel_cristal'), (0, -0.32, 0), 0.02, 0.27, 0.54, 1, lados=6)
    for nome, x in (('mel_pedra_e', -0.72), ('mel_pedra_d', 0.72)):
        cristal(parte(nome), (x, 0.02, 0), 0.5, 0.21, (0, 1, 2))
        cone(parte(nome), (x, -0.13, 0), 0.01, 0.155, 0.3, 1, lados=6)
    c = parte('mel_altar')
    cone(c, (0, -0.82, 0), 0.62, 0.5, 0.2, 0, lados=10, borda=0.04, borda_cor=1)
    cone(c, (0, -0.68, 0), 0.34, 0.28, 0.1, 1, lados=10, borda=0.02)
    for x in (-0.28, 0, 0.28):
        bloco(c, (x, -0.82, 0.555), (0.08, 0.09, 0.04), 2, (0, 0, 45), 0.01)
    # castelo: 0 pedra · 1 pedra clara · 2 pedra escura · 3 telhado · 4 telhado claro · 5 porta · 6 luz · 7 bandeira · 8 madeira
    # Uma torre no meio e a muralha redonda em volta. A metade de trás, a torre e a metade da frente são fotos separadas:
    # assim a muralha passa por trás e pela frente da torre, e na animação ela se abre para os lados.
    c = parte('mel_torre')
    cone(c, (0, -0.12, 0), 0.36, 0.31, 1.26, 0, lados=12, borda=0.03, borda_cor=1)
    cone(c, (0, 0.55, 0), 0.42, 0.42, 0.14, 2, lados=12, borda=0.02)
    cone(c, (0, 0.88, 0), 0.47, 0, 0.56, 3, lados=12, borda=0.02, borda_cor=4)
    tubo(c, [(0, 1.1, 0), (0, 1.36, 0)], [0.024], 8)
    prisma(c, [(0.02, 1.16), (0.4, 1.26), (0.02, 1.36)], 0.04, 7, 0, 0.01)
    for x, y in ((0, 0.2), (-0.14, -0.14)):
        bloco(c, (x, y, 0.33), (0.12, 0.22, 0.08), 6, borda=0.02)
    for nome, angulos in (('mel_muro_tras', (112.5, 157.5, 202.5, 247.5)), ('mel_muro_frente', (-67.5, -22.5, 22.5, 67.5))):
        c = parte(nome)
        for a in angulos:  # 0 = bem na frente; poucos blocos grandes, para ler bem no tamanho do cartão
            r = math.radians(a)
            x, z = math.sin(r) * 0.9, math.cos(r) * 0.9
            bloco(c, (x, -0.55, z), (0.72, 0.38, 0.18), 0, (0, a, 0), 0.035, 1)
            for d in (-0.19, 0.19):
                bloco(c, (x + math.cos(r) * d, -0.3, z - math.sin(r) * d), (0.19, 0.17, 0.18), 1, (0, a, 0), 0.025, 0)
    c = parte('mel_muro_frente')
    for x in (-0.95, 0.95):
        cone(c, (x, -0.42, 0), 0.19, 0.18, 0.62, 0, lados=10, borda=0.025, borda_cor=1)
        cone(c, (x, -0.02, 0), 0.25, 0, 0.34, 3, lados=10, borda=0.015, borda_cor=4)
    prisma(c, [(-0.17, -0.73), (0.17, -0.73), (0.17, -0.52), (0.11, -0.43), (0, -0.39), (-0.11, -0.43), (-0.17, -0.52)], 0.08, 5, 1.02, 0.015, 8)

    # caminho: um eclipse. sol: 0 sol · 1 sol claro; lua: 0 lua · 1 borda da lua · 2 cratera
    c = parte('mel_sol')
    bola(c, (0, 0, 0), (0.56, 0.56, 0.26), 0, seg=20, aneis=12)
    bola(c, (-0.2, 0.22, 0.24), (0.15, 0.13, 0.05), 1, seg=10, aneis=6)
    c = parte('mel_lua')  # um pouco maior que o sol: quando passa na frente, tampa tudo
    prisma(c, [(math.cos(a) * 0.63, math.sin(a) * 0.63) for a in (i / 36 * math.tau for i in range(36))], 0.16, 0, 0.42, 0.11, 1)
    for x, y, r in ((-0.22, 0.13, 0.13), (0.18, -0.2, 0.11), (0.15, 0.25, 0.07)):
        bola(c, (x, y, 0.51), (r, r, 0.03), 2, seg=10, aneis=6)


# ---------- A sala do alto da aba Melhorias, em 3D (pedido do Vander) ----------
# Medidas da cena: x de -4,14 a 4,14 (esquerda para a direita), chão em y = 0, parede no fundo em z = -0,9.
def sala_melhorias():
    r = random.Random(7)
    # parede: 0 roxo · 1 pedra mais clara · 2 rodapé
    c = parte('sala_parede')
    bloco(c, (0, 1.5, -1.0), (12, 4.4, 0.1), 0, borda=0)
    for linha in range(8):
        y = 0.3 + linha * 0.34
        x = -5.72 + (linha % 2) * 0.33
        while x < 5.8:
            if r.random() < 0.3:
                bloco(c, (x, y, -0.95), (0.56, 0.26, 0.07), 1, borda=0.04)
            x += 0.66
    bloco(c, (0, 0.2, -0.9), (12, 0.14, 0.12), 2, borda=0.03, borda_cor=1)
    # chão de tábuas: 0 madeira · 1 madeira clara; tapete: 2 vermelho · 3 ouro
    c = parte('sala_chao')
    for i in range(6):
        x = -6 + (i % 2) * 0.7
        while x < 6:
            bloco(c, (x, -0.06, -0.85 + i * 0.36), (1.38, 0.12, 0.34), i % 2, borda=0.025, borda_cor=1)
            x += 1.4
    cone(c, (0.3, 0.012, 0.05), 0.95, 0.95, 0.03, 3, lados=28)
    cone(c, (0.3, 0.03, 0.05), 0.82, 0.82, 0.03, 2, lados=28)
    # janela em arco: 0 pedra · 1 céu · 2 lua · 3 pedra clara
    c = parte('sala_janela')
    arco = [(-0.34, 0), (0.34, 0), (0.34, 0.62)] + [(math.cos(a) * 0.34, 0.62 + math.sin(a) * 0.34) for a in (i / 12 * math.pi for i in range(1, 12))] + [(-0.34, 0.62)]
    prisma(c, [(x - 1.3, y + 0.78) for x, y in arco], 0.1, 1, -0.92, 0.0)
    for i in range(len(arco)):
        a, b = arco[i], arco[(i + 1) % len(arco)]
        tubo(c, [(a[0] - 1.3, a[1] + 0.78, -0.84), (b[0] - 1.3, b[1] + 0.78, -0.84)], [0.07], 0, 8, 2)
    bloco(c, (-1.3, 0.74, -0.8), (0.94, 0.12, 0.24), 3, borda=0.03)
    bloco(c, (-1.3, 1.28, -0.85), (0.05, 1.05, 0.05), 0, borda=0.01)
    bloco(c, (-1.3, 1.27, -0.85), (0.66, 0.05, 0.05), 0, borda=0.01)
    bola(c, (-1.15, 1.53, -0.86), (0.09, 0.09, 0.03), 2)
    # estante: 0 madeira · 1 madeira clara · 2 fundo · 3 vinho · 4 azul · 5 couro · 6 verde · 7 ouro · 8 vidro · 9 poção
    c = parte('sala_estante')
    cx = 3.62
    prisma(c, [(cx - 0.5, 0.05), (cx + 0.5, 0.05), (cx + 0.5, 1.72)] + [(cx + math.cos(a) * 0.5, 1.72 + math.sin(a) * 0.26) for a in (i / 10 * math.pi for i in range(1, 10))] + [(cx - 0.5, 1.72)], 0.06, 2, -0.86, 0.0)
    tubo(c, [(cx - 0.52, 1.72, -0.66)] + [(cx - math.cos(a) * 0.52, 1.72 + math.sin(a) * 0.28, -0.66) for a in (i / 8 * math.pi for i in range(1, 8))] + [(cx + 0.52, 1.72, -0.66)], [0.075], 0, 8, 2)
    for x in (-0.52, 0.52):
        bloco(c, (cx + x, 0.9, -0.68), (0.14, 1.72, 0.36), 0, borda=0.035, borda_cor=1)
        bola(c, (cx + x, 1.77, -0.64), (0.09, 0.09, 0.09), 7, seg=10, aneis=6)
    for y in (0.1, 0.66, 1.22):
        bloco(c, (cx, y, -0.64), (1.16, 0.09, 0.44), 0, borda=0.025, borda_cor=1)

    def livro(x, y, w, h, cor, giro=0):
        g = math.radians(giro)
        mx, my = x - math.sin(g) * h / 2, y + math.cos(g) * h / 2
        bloco(c, (mx, my, -0.62), (w, h, 0.28), cor, (0, 0, giro), 0.028)
        for f in (0.28, -0.3):
            bloco(c, (mx - math.sin(g) * h * f, my + math.cos(g) * h * f, -0.475), (w * 0.8, 0.028, 0.012), 7, (0, 0, giro), 0)
    # de baixo: três livros grossos em pé e uma pilha deitada
    for k, (w, h, cor) in enumerate(((0.16, 0.44, 3), (0.13, 0.38, 4), (0.17, 0.46, 5))):
        livro(cx - 0.34 + k * 0.17, 0.145, w, h, cor)
    for k, (w, cor) in enumerate(((0.36, 6), (0.32, 3), (0.26, 4))):
        bloco(c, (cx + 0.24, 0.2 + k * 0.105, -0.6), (w, 0.1, 0.28), cor, borda=0.025)
    # do meio: um livro encostado e uma poção redonda
    for k, (h, cor) in enumerate(((0.42, 4), (0.36, 6), (0.44, 3))):
        livro(cx - 0.36 + k * 0.125, 0.705, 0.11, h, cor)
    livro(cx + 0.1, 0.71, 0.11, 0.4, 5, 24)
    bola(c, (cx + 0.29, 0.86, -0.55), (0.15, 0.15, 0.13), 9, seg=12, aneis=8)
    cone(c, (cx + 0.29, 1.03, -0.55), 0.05, 0.05, 0.1, 8, lados=8)
    cone(c, (cx + 0.29, 1.1, -0.55), 0.065, 0.065, 0.05, 5, lados=8)
    bola(c, (cx + 0.25, 0.9, -0.44), (0.035, 0.05, 0.015), 8, seg=8, aneis=5)
    # de cima: um cristal e dois livros
    cristal(c, (cx - 0.24, 1.265, -0.55), 0.36, 0.11, (4, 8, 4))
    cristal(c, (cx - 0.09, 1.265, -0.53), 0.23, 0.07, (8, 4, 8), (0, 0, -18))
    livro(cx + 0.18, 1.265, 0.12, 0.38, 3)
    livro(cx + 0.33, 1.265, 0.13, 0.33, 6)
    # forja: 0 pedra · 1 pedra clara · 2 pedra escura · 3 boca · 4 brasa · 5 chama · 6 chama clara · 7 ferro
    c = parte('sala_forja')
    fx = 2.22
    bloco(c, (fx, 0.14, -0.58), (1.22, 0.26, 0.66), 2, borda=0.05, borda_cor=0)
    for lado in (-1, 1):
        for k in range(3):
            bloco(c, (fx + lado * (0.45 + (k % 2) * 0.02), 0.4 + k * 0.23, -0.58), (0.3, 0.22, 0.6), k % 2 and 1 or 0, borda=0.05, borda_cor=1)
    bloco(c, (fx, 0.62, -0.84), (0.66, 0.75, 0.1), 3, borda=0)
    for k in range(5):  # arco de pedras
        a = math.radians(22 + k * 34)
        bloco(c, (fx - math.cos(a) * 0.37, 0.74 + math.sin(a) * 0.27, -0.33), (0.24, 0.17, 0.14), 1 if k % 2 else 0, (0, 0, 90 - math.degrees(a)), 0.04, 1)
    bloco(c, (fx, 1.13, -0.56), (1.36, 0.14, 0.72), 2, borda=0.045, borda_cor=1)
    prisma(c, [(fx - 0.56, 1.2), (fx + 0.56, 1.2), (fx + 0.27, 1.75), (fx - 0.27, 1.75)], 0.52, 0, -0.62, 0.05, 1)
    bloco(c, (fx, 2.1, -0.66), (0.48, 0.76, 0.42), 0, borda=0.05, borda_cor=1)
    bloco(c, (fx, 1.76, -0.62), (0.62, 0.09, 0.56), 7, borda=0.025)
    for k in range(7):
        bola(c, (fx - 0.22 + k * 0.074, 0.31 + (k % 3) * 0.015, -0.42 + (k % 2) * 0.06), (0.07, 0.055, 0.06), 4 if k % 2 else 2, seg=7, aneis=5)
    for dx, alto, larg in ((-0.14, 0.36, 0.11), (0.02, 0.55, 0.16), (0.17, 0.3, 0.09)):
        chama(c, (fx + dx, 0.3, -0.48), alto, larg, 5)
        chama(c, (fx + dx, 0.31, -0.37), alto * 0.55, larg * 0.5, 6)

    # toco da bigorna: 0 casca · 1 miolo · 2 ferro da cinta
    c = parte('sala_toco')
    cone(c, (0.75, 0.2, -0.05), 0.4, 0.34, 0.4, 0, lados=10, borda=0.02)
    cone(c, (0.75, 0.41, -0.05), 0.32, 0.32, 0.03, 1, lados=10)
    cone(c, (0.75, 0.27, -0.05), 0.4, 0.39, 0.07, 2, lados=10)
    # vela em pé: 0 ferro · 1 cera · 2 chama · 3 chama clara
    c = parte('sala_vela')
    for x in (-2.05,):
        cone(c, (x, 0.05, -0.5), 0.17, 0.12, 0.08, 0, lados=10)
        cone(c, (x, 0.42, -0.5), 0.035, 0.035, 0.7, 0, lados=8)
        cone(c, (x, 0.78, -0.5), 0.13, 0.13, 0.05, 0, lados=10)
        cone(c, (x, 0.92, -0.5), 0.065, 0.065, 0.24, 1, lados=10, borda=0.012)
        chama(c, (x, 1.05, -0.5), 0.22, 0.065, 2)
        chama(c, (x, 1.07, -0.47), 0.12, 0.033, 3)

    # oficina: o cajado em cima da bigorna, o martelo encostado no toco, o barril e as ferramentas na parede
    # 0 ferro · 1 ferro claro · 2 madeira · 3 madeira clara · 4 ouro · 5 água · 6 cristal claro · 7 cristal
    c = parte('sala_oficina')
    tubo(c, [(0.3, 1.21, 0.04), (0.8, 1.22, 0.05), (1.5, 1.2, 0.06)], [0.045, 0.052, 0.038], 2, 8)
    for x in (0.34, 1.12, 1.46):
        cone(c, (x, 1.21, 0.047), 0.064, 0.064, 0.06, 4, (0, 0, 90), 8)
    cristal(c, (0.2, 1.07, 0.04), 0.3, 0.12, (7, 6, 7))
    tubo(c, [(1.26, 0.1, 0.36), (1.12, 0.62, 0.27)], [0.035, 0.035], 2, 8)
    bloco(c, (1.27, 0.09, 0.37), (0.32, 0.17, 0.2), 0, (0, 0, 8), 0.045, 1)
    cone(c, (-0.3, 0.27, -0.35), 0.29, 0.27, 0.54, 2, lados=12, borda=0.02, borda_cor=3)
    for y in (0.1, 0.42):
        cone(c, (-0.3, y, -0.35), 0.305, 0.3, 0.06, 0, lados=12)
    cone(c, (-0.3, 0.55, -0.35), 0.23, 0.23, 0.02, 5, lados=12)
    bloco(c, (-0.16, 1.62, -0.86), (1.1, 0.11, 0.09), 2, borda=0.025, borda_cor=3)
    for lado in (-1, 1):  # tenaz
        tubo(c, [(-0.55 + lado * 0.09, 1.02, -0.8), (-0.55 - lado * 0.035, 1.4, -0.8), (-0.55 + lado * 0.05, 1.6, -0.8)], [0.028, 0.028, 0.028], 0, 8)
    bola(c, (-0.55, 1.4, -0.77), (0.04, 0.04, 0.03), 1, seg=8, aneis=5)
    tubo(c, [(-0.14, 1.6, -0.8), (-0.14, 1.05, -0.8)], [0.033, 0.033], 3, 8)
    bloco(c, (-0.14, 1.06, -0.78), (0.3, 0.17, 0.14), 0, borda=0.04, borda_cor=1)
    tubo(c, [(0.3 + math.cos(a) * 0.15, 1.45 + math.sin(a) * 0.17, -0.8) for a in (math.radians(-55 + i * 36.25) for i in range(9))], [0.042], 1, 8)



# ---------- Os ícones da lista de Poderes Arcanos, em 3D (pedido do Vander) ----------
# Cada um cabe em x e y de -1 a 1, de frente; as cores de cada número estão em src/js/16-artes-melhorias.js (ICO3D).
def icones():
    def disco(c, x, y, r, esp, cor, z=0.0, borda=0.04, borda_cor=None, lados=24):
        cone(c, (x, y, z), r, r, esp, cor, (90, 0, 0), lados, borda, borda_cor)

    def elipse(x, y, rx, ry, a0=0, a1=360, n=18):
        return [(x + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * rx, y + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * ry) for i in range(n + 1)]

    def fio(c, pts, raio, cor, z=0.0, lados=8):
        tubo(c, [(x, y, z) for x, y in pts], [raio] * len(pts), cor, lados)

    def estrela(x, y, r1, r2, n=4, giro=90):
        return [(x + math.cos(math.radians(giro + i * 180 / n)) * (r2 if i % 2 else r1), y + math.sin(math.radians(giro + i * 180 / n)) * (r2 if i % 2 else r1)) for i in range(n * 2)]

    def pino(c, x, y, z, r, cor):
        bola(c, (x, y, z), (r, r, r * 0.8), cor, seg=10, aneis=7)

    # mão mágica: 0 pele · 1 pele escura · 2 manga · 3 ouro · 4 brilho
    c = parte('ic_hand')
    bloco(c, (0, -0.15, 0), (0.86, 0.72, 0.36), 0, borda=0.16)
    for i, alto in enumerate((0.62, 0.8, 0.76, 0.56)):
        x = -0.33 + i * 0.22
        tubo(c, [(x, 0.05, 0), (x * 1.08, 0.05 + alto * 0.62, 0.02)], [0.105, 0.1], 0, 10)
        pino(c, x * 1.08, 0.05 + alto * 0.62, 0.02, 0.105, 0)
    tubo(c, [(-0.3, -0.32, 0.08), (-0.68, -0.05, 0.14), (-0.76, 0.2, 0.14)], [0.17, 0.12, 0.1], 0, 10)
    pino(c, -0.76, 0.2, 0.14, 0.105, 0)
    bloco(c, (0, -0.68, 0), (0.94, 0.38, 0.48), 2, borda=0.09)
    bloco(c, (0, -0.52, 0.01), (1.0, 0.1, 0.54), 3, borda=0.03)
    cristal(c, (0.02, -0.3, 0.2), 0.34, 0.14, (4, 4, 4))
    # faísca: 0 laranja · 1 amarelo · 2 claro
    c = parte('ic_spark')
    prisma(c, estrela(0, 0, 1.0, 0.3), 0.26, 0, 0, 0.07)
    prisma(c, estrela(0, 0, 0.62, 0.2), 0.14, 1, 0.18, 0.04)
    bola(c, (0, 0, 0.26), (0.19, 0.19, 0.14), 2)
    for x, y, r in ((0.66, 0.62, 0.28), (-0.62, -0.62, 0.22)):
        prisma(c, estrela(x, y, r, r * 0.34), 0.12, 1, 0, 0.025)
    # varinha: 0 madeira · 1 madeira clara · 2 ouro · 3 estrela · 4 brilho
    c = parte('ic_wand')
    tubo(c, [(-0.78, -0.82, 0), (0.22, 0.2, 0)], [0.12, 0.085], 0, 10)
    for t in (0.1, 0.24):
        x, y = -0.78 + t, -0.82 + t * 1.02
        disco_r = 0.155
        cone(c, (x, y, 0), disco_r, disco_r, 0.07, 2, (0, 0, -44), 10)
    prisma(c, estrela(0.42, 0.42, 0.58, 0.27, 5), 0.24, 3, 0, 0.06)
    bola(c, (0.42, 0.42, 0.18), (0.17, 0.17, 0.1), 4)
    for x, y in ((-0.3, 0.6), (0.75, -0.2)):
        prisma(c, estrela(x, y, 0.2, 0.06), 0.1, 4, 0, 0.02)
    # raio: 0 amarelo · 1 claro
    c = parte('ic_bolt')
    raio = [(0.2, 1.0), (-0.55, -0.08), (-0.08, -0.08), (-0.28, -1.0), (0.58, 0.18), (0.08, 0.18), (0.55, 1.0)]
    prisma(c, raio, 0.34, 0, 0, 0.08, 1)
    # escudo: 0 ouro · 1 ouro claro · 2 azul · 3 azul claro · 4 gema
    c = parte('ic_shield')
    def escudo(k, dy=0):
        return [(-0.82 * k, 0.72 * k + dy), (0, 0.95 * k + dy), (0.82 * k, 0.72 * k + dy), (0.74 * k, -0.05 * k + dy), (0.42 * k, -0.62 * k + dy), (0, -0.96 * k + dy), (-0.42 * k, -0.62 * k + dy), (-0.74 * k, -0.05 * k + dy)]
    prisma(c, escudo(1.0), 0.28, 0, 0, 0.07, 1)
    prisma(c, escudo(0.72), 0.14, 2, 0.18, 0.04, 3)
    cristal(c, (0, -0.2, 0.28), 0.6, 0.23, (4, 4, 4))
    for x, y in ((-0.66, 0.6), (0.66, 0.6), (0, -0.76)):
        pino(c, x, y, 0.17, 0.075, 1)
    # nota: 0 roxo · 1 roxo claro · 2 ouro
    c = parte('ic_note')
    for x, y in ((-0.45, -0.62), (0.52, -0.42)):
        bola(c, (x, y, 0), (0.32, 0.25, 0.24), 0)
        tubo(c, [(x + 0.25, y, 0), (x + 0.25, y + 1.2, 0)], [0.07, 0.07], 0, 8)
    tubo(c, [(-0.22, 0.56, 0), (0.79, 0.77, 0)], [0.14, 0.14], 1, 8)
    prisma(c, estrela(-0.62, 0.55, 0.24, 0.08), 0.1, 2, 0, 0.02)
    # ampulheta: 0 madeira · 1 madeira clara · 2 vidro · 3 areia · 4 ouro
    c = parte('ic_hourglass')
    for y in (0.82, -0.82):
        cone(c, (0, y, 0), 0.66, 0.66, 0.18, 0, lados=16, borda=0.04, borda_cor=1)
    cone(c, (0, 0.38, 0), 0.07, 0.48, 0.7, 2, lados=16)
    cone(c, (0, -0.38, 0), 0.48, 0.07, 0.7, 2, lados=16)
    cone(c, (0, 0.3, 0.1), 0.06, 0.4, 0.42, 3, lados=14)
    cone(c, (0, -0.53, 0.1), 0.46, 0.05, 0.4, 3, lados=14)
    for x in (-0.55, 0.55):
        tubo(c, [(x, -0.76, 0.12), (x, 0.76, 0.12)], [0.06, 0.06], 4, 8)
    # flecha: 0 cabo · 1 ferro · 2 pena · 3 pena escura
    c = parte('ic_arrow')
    tubo(c, [(-0.7, -0.7, 0), (0.45, 0.45, 0)], [0.07, 0.07], 0, 8)
    prisma(c, [(0.95, 0.95), (0.18, 0.72), (0.5, 0.5), (0.72, 0.18)], 0.2, 1, 0, 0.05)
    for lado in (((-0.95, -0.55), (-0.62, -0.28), (-0.3, -0.34), (-0.66, -0.7)), ((-0.55, -0.95), (-0.7, -0.66), (-0.34, -0.3), (-0.28, -0.62))):
        prisma(c, list(lado), 0.1, 2, 0, 0.025, 3)
    # estandarte: 0 madeira · 1 ouro · 2 vermelho · 3 vermelho claro
    c = parte('ic_banner')
    tubo(c, [(-0.82, 0.72, 0), (0.82, 0.72, 0)], [0.08, 0.08], 0, 8)
    for x in (-0.86, 0.86):
        pino(c, x, 0.72, 0, 0.13, 1)
    prisma(c, [(-0.62, 0.68), (0.62, 0.68), (0.62, -0.9), (0, -0.52), (-0.62, -0.9)], 0.14, 2, 0, 0.035, 3)
    prisma(c, estrela(0, 0.1, 0.38, 0.17, 5), 0.1, 1, 0.12, 0.025)
    # onda: 0 água · 1 água clara · 2 espuma
    c = parte('ic_wave')
    onda = [(-0.95, -0.7), (-0.9, -0.05), (-0.55, 0.55), (0.0, 0.82), (0.55, 0.7), (0.82, 0.32), (0.62, 0.05), (0.34, 0.14), (0.36, 0.36), (0.1, 0.34), (-0.06, 0.02), (0.1, -0.3), (0.5, -0.42), (0.95, -0.3), (0.95, -0.7)]
    prisma(c, onda, 0.34, 0, 0, 0.08, 1)
    fio(c, [(-0.72, -0.1), (-0.45, 0.38), (0.02, 0.62), (0.45, 0.55)], 0.07, 2, 0.2)
    for x, y, r in ((0.82, 0.72, 0.13), (0.93, 0.36, 0.08), (0.45, 0.95, 0.08)):
        pino(c, x, y, 0, r, 2)
    # orbe: 0 esfera · 1 brilho · 2 ouro · 3 ouro claro
    c = parte('ic_orb')
    bola(c, (0, 0.2, 0), (0.68, 0.68, 0.68), 0, seg=20, aneis=14)
    bola(c, (-0.24, 0.45, 0.6), (0.14, 0.19, 0.08), 1, seg=10, aneis=6)
    cone(c, (0, -0.62, 0), 0.46, 0.3, 0.26, 2, lados=16, borda=0.035, borda_cor=3)
    cone(c, (0, -0.85, 0), 0.62, 0.56, 0.2, 2, lados=16, borda=0.035, borda_cor=3)
    # olho: 0 pálpebra · 1 branco · 2 íris · 3 pupila · 4 brilho
    c = parte('ic_eye')
    amendoa = elipse(0, -0.34, 1.02, 0.92, 22, 158, 12) + elipse(0, 0.34, 1.02, 0.92, 202, 338, 12)
    prisma(c, amendoa, 0.3, 0, 0, 0.07)
    prisma(c, [(x * 0.82, y * 0.74) for x, y in amendoa], 0.1, 1, 0.19, 0.02)
    disco(c, 0, 0, 0.36, 0.08, 2, 0.27, 0.02)
    disco(c, 0, 0, 0.18, 0.06, 3, 0.33, 0.01)
    pino(c, -0.12, 0.13, 0.37, 0.09, 4)
    for a in (55, 90, 125):
        x, y = math.cos(math.radians(a)), math.sin(math.radians(a))
        tubo(c, [(x * 0.72, y * 0.58, 0), (x * 1.02, y * 0.95, 0)], [0.07, 0.03], 0, 6)
    # chama: 0 vermelho · 1 laranja · 2 amarelo
    c = parte('ic_flame')
    chama(c, (0, -0.95, 0), 1.95, 0.68, 0)
    chama(c, (-0.42, -0.9, 0.2), 1.05, 0.34, 0)
    chama(c, (0.05, -0.9, 0.42), 1.3, 0.42, 1)
    chama(c, (0, -0.88, 0.68), 0.72, 0.24, 2)
    # pata: 0 pelo · 1 almofada
    c = parte('ic_paw')
    bola(c, (0, -0.35, 0), (0.62, 0.52, 0.34), 0)
    bola(c, (0, -0.4, 0.27), (0.38, 0.3, 0.14), 1)
    for x, y in ((-0.68, 0.18), (-0.26, 0.56), (0.26, 0.56), (0.68, 0.18)):
        bola(c, (x, y, 0), (0.23, 0.28, 0.22), 0)
        bola(c, (x, y - 0.01, 0.18), (0.13, 0.16, 0.08), 1, seg=10, aneis=6)
    # mapa: 0 papel · 1 papel escuro · 2 tinta vermelha · 3 verde · 4 rolo
    c = parte('ic_map')
    for i, (x, giro) in enumerate(((-0.6, 0), (0, 1), (0.6, 0))):
        dy = 0.08 if i % 2 else -0.08
        prisma(c, [(x - 0.3, -0.72 + (-dy)), (x + 0.3, -0.72 + dy), (x + 0.3, 0.72 + dy), (x - 0.3, 0.72 - dy)], 0.18, giro, 0, 0.025)
    for x, y in ((-0.65, -0.35), (-0.4, -0.2), (-0.15, -0.22), (0.02, -0.02), (0.12, 0.18)):
        disco(c, x, y, 0.06, 0.04, 2, 0.12, 0.008)
    for g in (45, -45):
        bloco(c, (0.45, 0.38, 0.13), (0.46, 0.11, 0.06), 2, (0, 0, g), 0.02)
    prisma(c, [(-0.7, 0.15), (-0.45, 0.55), (-0.2, 0.15)], 0.06, 3, 0.12, 0.015)
    # luneta: 0 latão · 1 latão claro · 2 couro · 3 lente · 4 ferro
    c = parte('ic_telescope')
    tubo(c, [(-0.75, -0.2, 0), (-0.25, 0.04, 0)], [0.17, 0.17], 0, 12)
    tubo(c, [(-0.3, 0.02, 0), (0.3, 0.3, 0)], [0.23, 0.23], 2, 12)
    tubo(c, [(0.28, 0.29, 0), (0.78, 0.53, 0)], [0.3, 0.3], 0, 12)
    for x, y, r in ((-0.27, 0.03, 0.27), (0.29, 0.3, 0.33), (0.76, 0.52, 0.35)):
        cone(c, (x, y, 0), r, r, 0.1, 1, (0, 0, -64), 14)
    bola(c, (0.83, 0.56, 0.06), (0.14, 0.24, 0.24), 3)
    for x in (-0.45, 0.4):
        tubo(c, [(0, 0.1, -0.1), (x, -0.92, 0)], [0.07, 0.055], 4, 8)
    prisma(c, estrela(-0.55, 0.62, 0.3, 0.09), 0.1, 1, 0, 0.02)
    # broto: 0 vaso · 1 vaso claro · 2 terra · 3 folha · 4 folha clara
    c = parte('ic_sprout')
    cone(c, (0, -0.6, 0), 0.38, 0.52, 0.56, 0, lados=16, borda=0.03, borda_cor=1)
    cone(c, (0, -0.3, 0), 0.62, 0.62, 0.18, 1, lados=16, borda=0.04)
    bola(c, (0, -0.22, 0), (0.48, 0.14, 0.48), 2)
    tubo(c, [(0, -0.2, 0), (0.04, 0.2, 0), (0, 0.45, 0)], [0.09, 0.07, 0.06], 3, 8)
    for lado in (-1, 1):
        prisma(c, [(0, 0.34), (lado * 0.22, 0.72), (lado * 0.58, 0.9), (lado * 0.9, 0.82), (lado * 0.66, 0.46), (lado * 0.32, 0.3)], 0.14, 3, 0, 0.04, 4)
        fio(c, [(lado * 0.08, 0.4), (lado * 0.62, 0.72)], 0.028, 4, 0.09, 6)
    # peixe: 0 corpo · 1 barriga · 2 barbatana · 3 branco · 4 preto
    c = parte('ic_fish')
    prisma(c, [(0.42, 0), (0.98, 0.52), (0.84, 0), (0.98, -0.52)], 0.14, 2, 0, 0.035)
    prisma(c, [(-0.28, 0.4), (0.02, 0.84), (0.36, 0.34)], 0.12, 2, 0, 0.03)
    bola(c, (-0.12, 0, 0), (0.74, 0.52, 0.34), 0, seg=18, aneis=12)
    bola(c, (-0.2, -0.17, 0.06), (0.57, 0.32, 0.31), 1)
    prisma(c, [(-0.1, -0.12), (0.26, -0.52), (0.28, -0.12)], 0.1, 2, 0.38, 0.025)
    bola(c, (-0.48, 0.13, 0.28), (0.15, 0.15, 0.1), 3)
    pino(c, -0.5, 0.13, 0.37, 0.075, 4)
    # balão: 0 vermelho · 1 amarelo · 2 cesto · 3 corda
    c = parte('ic_balloon')
    bola(c, (0, 0.3, 0), (0.7, 0.68, 0.6), 0, seg=18, aneis=12)
    bola(c, (0, 0.3, 0.06), (0.34, 0.69, 0.57), 1, seg=18, aneis=12)
    cone(c, (0, -0.4, 0), 0.14, 0.32, 0.24, 0, lados=12)
    bloco(c, (0, -0.8, 0), (0.42, 0.32, 0.34), 2, borda=0.05)
    for x in (-0.2, 0.2):
        tubo(c, [(x, -0.68, 0.1), (x * 0.9, -0.44, 0.14)], [0.025, 0.025], 3, 6)
    # chave: 0 ouro · 1 ouro claro · 2 gema
    c = parte('ic_key')
    fio(c, elipse(-0.45, 0.45, 0.36, 0.36, 0, 360, 16), 0.14, 0, 0, 10)
    tubo(c, [(-0.2, 0.2, 0), (0.7, -0.7, 0)], [0.12, 0.12], 0, 10)
    for x, y in ((0.4, -0.4), (0.66, -0.66)):
        bloco(c, (x + 0.16, y + 0.16, 0), (0.38, 0.17, 0.18), 0, (0, 0, 45), 0.04, 1)
    cristal(c, (-0.45, 0.27, 0.05), 0.36, 0.16, (2, 2, 2))
    # pinheiro: 0 tronco · 1 verde · 2 verde claro · 3 estrela · 4 bola vermelha
    c = parte('ic_tree')
    cone(c, (0, -0.82, 0), 0.17, 0.15, 0.3, 0, lados=10)
    for y, r, h in ((-0.42, 0.74, 0.62), (0.02, 0.6, 0.58), (0.44, 0.45, 0.54)):
        cone(c, (0, y, 0), r, 0.02, h, 1, lados=12, borda=0.03, borda_cor=2)
    prisma(c, estrela(0, 0.8, 0.22, 0.1, 5), 0.14, 3, 0, 0.03)
    for x, y in ((-0.34, -0.5), (0.3, -0.3), (-0.14, 0.05), (0.14, 0.34)):
        pino(c, x, y, 0.52 - (y + 0.5) * 0.3, 0.09, 4)
    # pote de vaga-lumes: 0 vidro · 1 rolha · 2 aro · 3 luz · 4 luz clara
    c = parte('ic_jar')
    cone(c, (0, -0.22, 0), 0.6, 0.6, 1.3, 0, lados=16, borda=0.12)
    cone(c, (0, 0.55, 0), 0.4, 0.4, 0.22, 2, lados=16, borda=0.03)
    cone(c, (0, 0.78, 0), 0.34, 0.38, 0.28, 1, lados=12, borda=0.05)
    for x, y, r in ((-0.22, -0.5, 0.17), (0.24, -0.12, 0.14), (-0.1, 0.16, 0.11)):
        pino(c, x, y, 0.62, r, 3)
        pino(c, x - 0.03, y + 0.03, 0.74, r * 0.45, 4)
    # moedas: 0 ouro · 1 ouro claro · 2 ouro escuro
    c = parte('ic_coin')
    for i in range(3):
        cone(c, (0.38, -0.78 + i * 0.22, -0.2), 0.52, 0.52, 0.2, 0, lados=20, borda=0.035, borda_cor=1)
    disco(c, -0.22, 0.1, 0.7, 0.24, 0, 0.14, 0.06, 1)
    disco(c, -0.22, 0.1, 0.48, 0.08, 2, 0.27, 0.02)
    prisma(c, estrela(-0.22, 0.1, 0.34, 0.15, 5), 0.08, 1, 0.33, 0.02)
    # bigorna: 0 ferro · 1 ferro claro · 2 brasa · 3 faísca
    c = parte('ic_anvil')
    bloco(c, (0.12, 0.1, 0), (1.34, 0.4, 0.62), 0, borda=0.08, borda_cor=1)
    cone(c, (-0.72, 0.11, 0), 0.02, 0.2, 0.42, 0, (0, 0, -90), 10)
    bloco(c, (0.12, -0.26, 0), (0.6, 0.38, 0.4), 0, borda=0.05)
    bloco(c, (0.12, -0.62, 0), (1.14, 0.34, 0.66), 0, borda=0.08, borda_cor=1)
    bloco(c, (0.1, 0.36, 0.05), (0.7, 0.14, 0.28), 2, borda=0.045)
    for x, y, r in ((-0.35, 0.72, 0.19), (0.25, 0.88, 0.14), (0.66, 0.66, 0.17)):
        prisma(c, estrela(x, y, r, r * 0.32), 0.1, 3, 0, 0.02)
    # pergaminho: 0 papel · 1 papel escuro · 2 tinta · 3 lacre
    c = parte('ic_scroll')
    bloco(c, (0, 0, 0), (1.18, 1.4, 0.12), 0, borda=0.02)
    for y in (0.74, -0.74):
        tubo(c, [(-0.72, y, 0.06), (0.72, y, 0.06)], [0.19, 0.19], 1, 12)
        for x in (-0.76, 0.76):
            pino(c, x, y, 0.06, 0.14, 0)
    for y, w in ((0.38, 0.8), (0.14, 0.66), (-0.1, 0.78)):
        bloco(c, (-0.4 + w / 2, y, 0.08), (w, 0.08, 0.03), 2, borda=0.008)
    disco(c, 0.22, -0.4, 0.22, 0.1, 3, 0.12, 0.03)
    # poção: 0 vidro · 1 líquido · 2 rolha · 3 brilho
    c = parte('ic_potion')
    bola(c, (0, -0.3, 0), (0.68, 0.64, 0.5), 0, seg=18, aneis=12)
    bola(c, (0, -0.42, 0.1), (0.57, 0.46, 0.47), 1, seg=18, aneis=12)
    cone(c, (0, 0.42, 0), 0.21, 0.21, 0.42, 0, lados=14)
    cone(c, (0, 0.63, 0), 0.29, 0.29, 0.11, 0, lados=14, borda=0.025)
    cone(c, (0, 0.82, 0), 0.17, 0.21, 0.28, 2, lados=10, borda=0.035)
    bola(c, (-0.3, -0.12, 0.55), (0.09, 0.17, 0.05), 3, seg=10, aneis=6)
    for x, y, r in ((0.16, -0.44, 0.09), (0.3, -0.24, 0.055), (-0.08, -0.62, 0.06)):
        pino(c, x, y, 0.57, r, 3)
    # espada: 0 lâmina · 1 lâmina clara · 2 ouro · 3 couro · 4 gema
    c = parte('ic_sword')
    g = -45
    def gira(pts):
        a = math.radians(g)
        return [(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for x, y in pts]
    prisma(c, gira([(-0.19, -0.3), (0.19, -0.3), (0.19, 0.9), (0, 1.2), (-0.19, 0.9)]), 0.14, 0, 0, 0.05, 1)
    prisma(c, gira([(-0.035, -0.2), (0.035, -0.2), (0.035, 0.85), (-0.035, 0.85)]), 0.05, 1, 0.09, 0.008)
    prisma(c, gira([(-0.55, -0.4), (-0.45, -0.24), (0.45, -0.24), (0.55, -0.4), (0.42, -0.5), (-0.42, -0.5)]), 0.26, 2, 0, 0.045)
    prisma(c, gira([(-0.11, -0.48), (0.11, -0.48), (0.11, -0.98), (-0.11, -0.98)]), 0.18, 3, 0, 0.035)
    (px, py), (qx, qy) = gira([(0, -1.08), (0, -0.37)])
    bola(c, (px, py, 0), (0.17, 0.17, 0.15), 2)
    pino(c, qx, qy, 0.17, 0.1, 4)
    # redemoinho: 0 roxo · 1 claro
    c = parte('ic_swirl')
    pts = []
    for i in range(30):
        t = i / 29
        a, r = math.radians(t * 640), 0.9 - t * 0.82
        pts.append((math.cos(a) * r, math.sin(a) * r, 0))
    tubo(c, pts, [0.19 - 0.11 * i / 29 for i in range(30)], 0, 10, 90)
    pino(c, 0, 0, 0.06, 0.16, 1)
    for x, y, r in ((0.72, 0.72, 0.13), (-0.78, -0.66, 0.1)):
        pino(c, x, y, 0, r, 1)
    # cometa: 0 pedra · 1 brilho · 2 rastro · 3 rastro claro
    c = parte('ic_comet')
    prisma(c, [(0.02, 0.4), (-0.98, 0.82), (-0.4, 0.22), (-0.98, 0.12), (-0.36, -0.14), (-0.82, -0.6), (0.02, -0.34), (0.5, 0.0)], 0.16, 2, -0.1, 0.04)
    prisma(c, [(0.1, 0.22), (-0.6, 0.5), (-0.14, 0.02), (-0.55, -0.34), (0.12, -0.2)], 0.1, 3, 0.06, 0.025)
    bola(c, (0.36, -0.12, 0.06), (0.52, 0.52, 0.46), 0, seg=16, aneis=10)
    pino(c, 0.2, 0.04, 0.48, 0.14, 1)
    for x, y in ((0.56, -0.24), (0.34, -0.36)):
        pino(c, x, y, 0.47, 0.08, 2)
    # gema: 0, 1, 2 tons
    c = parte('ic_gem')
    cristal(c, (0, -0.2, 0), 1.1, 0.5, (0, 1, 2))
    cone(c, (0, -0.56, 0), 0.02, 0.38, 0.74, 1, lados=6)
    for x, g in ((-0.55, 24), (0.55, -24)):
        cristal(c, (x, -0.42, -0.1), 0.66, 0.24, (0, 1, 2), (0, 0, g))
    # sino: 0 ouro · 1 ouro claro · 2 ouro escuro
    c = parte('ic_bell')
    cone(c, (0, -0.12, 0), 0.62, 0.38, 0.86, 0, lados=18, borda=0.04, borda_cor=1)
    bola(c, (0, 0.3, 0), (0.39, 0.36, 0.39), 0, seg=18, aneis=12)
    cone(c, (0, -0.58, 0), 0.82, 0.76, 0.18, 0, lados=18, borda=0.04, borda_cor=1)
    bola(c, (0, -0.78, 0), (0.2, 0.18, 0.2), 2)
    fio(c, elipse(0, 0.76, 0.16, 0.16, 0, 360, 10), 0.065, 2)
    for lado in (-1, 1):
        fio(c, elipse(0, 0.0, 0.96, 0.8, 90 - lado * 58, 90 - lado * 98, 6), 0.05, 1)
    # livro: 0 capa · 1 capa clara · 2 páginas · 3 ouro · 4 gema
    c = parte('ic_book')
    bloco(c, (0.06, -0.04, -0.06), (1.32, 1.68, 0.3), 2, borda=0.02)
    bloco(c, (-0.02, 0.02, 0.14), (1.4, 1.72, 0.14), 0, borda=0.05, borda_cor=1)
    tubo(c, [(-0.7, -0.82, -0.02), (-0.7, 0.86, -0.02)], [0.18, 0.18], 0, 12)
    for x in (-0.36, 0.56):
        for y in (-0.7, 0.74):
            bloco(c, (x, y, 0.23), (0.24, 0.24, 0.06), 3, borda=0.02)
    disco(c, 0.1, 0.02, 0.36, 0.08, 3, 0.23, 0.02)
    cristal(c, (0.1, -0.2, 0.28), 0.46, 0.18, (4, 4, 4))
    # saco: 0 pano · 1 pano claro · 2 corda · 3 ouro
    c = parte('ic_bag')
    bola(c, (0, -0.3, 0), (0.76, 0.64, 0.5), 0, seg=18, aneis=12)
    cone(c, (0, 0.34, 0), 0.34, 0.22, 0.3, 0, lados=12)
    cone(c, (0, 0.62, 0), 0.22, 0.42, 0.32, 1, lados=10, borda=0.03)
    cone(c, (0, 0.45, 0), 0.27, 0.27, 0.12, 2, lados=12)
    disco(c, 0, -0.32, 0.27, 0.1, 3, 0.5, 0.025)
    for x, y in ((0.74, -0.76), (-0.76, -0.8)):
        disco(c, x, y, 0.2, 0.12, 3, 0.3, 0.03)
    # nuvem: 0 nuvem · 1 gota
    c = parte('ic_cloud')
    for x, y, r in ((-0.5, 0.18, 0.4), (0.02, 0.4, 0.52), (0.52, 0.2, 0.42), (0.0, 0.08, 0.46)):
        bola(c, (x, y, 0), (r, r * 0.9, r * 0.65), 0, seg=16, aneis=10)
    for x, y in ((-0.48, -0.52), (0.02, -0.66), (0.52, -0.52)):
        prisma(c, [(x, y + 0.3)] + elipse(x, y, 0.15, 0.17, 160, 380, 10), 0.16, 1, 0, 0.04)
    # caveira: 0 osso · 1 órbita · 2 olho aceso
    c = parte('ic_skull')
    bola(c, (0, 0.18, 0), (0.78, 0.7, 0.55), 0, seg=18, aneis=12)
    bloco(c, (0, -0.5, 0.06), (0.8, 0.46, 0.46), 0, borda=0.14)
    for x in (-0.3, 0.3):
        bola(c, (x, 0.08, 0.46), (0.23, 0.26, 0.13), 1)
        pino(c, x, 0.05, 0.6, 0.09, 2)
    prisma(c, [(0, -0.14), (-0.11, -0.34), (0.11, -0.34)], 0.1, 1, 0.52, 0.02)
    for x in (-0.18, 0, 0.18):
        bloco(c, (x, -0.6, 0.3), (0.055, 0.24, 0.04), 1, borda=0.008)
    # alvo: 0 vermelho · 1 branco · 2 cabo · 3 pena
    c = parte('ic_target')
    for i, r in enumerate((0.9, 0.68, 0.46, 0.24)):
        disco(c, -0.08, -0.08, r, 0.16, i % 2, -0.1 + i * 0.09, 0.03)
    tubo(c, [(-0.08, -0.08, 0.3), (0.72, 0.72, 0.62)], [0.055, 0.055], 2, 8)
    for pts in (((0.6, 0.68), (0.78, 1.02), (0.92, 0.9)), ((0.68, 0.6), (1.02, 0.78), (0.9, 0.92))):
        prisma(c, list(pts), 0.08, 3, 0.6, 0.02)
    # sol: 0 amarelo · 1 laranja · 2 claro
    c = parte('ic_sun')
    for i in range(8):
        a = i * 45
        pts = [(math.cos(math.radians(a + d)) * r, math.sin(math.radians(a + d)) * r) for d, r in ((-17, 0.6), (0, 1.05), (17, 0.6))]
        prisma(c, pts, 0.16, 1, 0, 0.035)
    disco(c, 0, 0, 0.6, 0.34, 0, 0.08, 0.12, 2)
    pino(c, -0.2, 0.22, 0.26, 0.12, 2)
    # lua: 0 lua · 1 cratera · 2 estrela
    c = parte('ic_moon')
    def meia(n=16):
        fora = elipse(-0.05, 0, 0.9, 0.9, 62, 298, n)
        a, b = fora[0], fora[-1]
        dentro = [(a[0] - math.sin(math.pi * i / n) * 0.72, b[1] + (a[1] - b[1]) * i / n) for i in range(1, n)]
        return fora + dentro
    prisma(c, meia(), 0.34, 0, 0, 0.09)
    for x, y, r in ((-0.6, 0.25, 0.14), (-0.45, -0.45, 0.11), (-0.7, -0.14, 0.07)):
        disco(c, x, y, r, 0.04, 1, 0.19, 0.01)
    prisma(c, estrela(0.52, 0.06, 0.38, 0.12), 0.14, 2, 0, 0.03)
    # coroa: 0 ouro · 1 ouro claro · 2 gema vermelha · 3 gema azul
    c = parte('ic_crown')
    prisma(c, [(-0.82, -0.3), (-0.95, 0.56), (-0.45, 0.14), (0, 0.8), (0.45, 0.14), (0.95, 0.56), (0.82, -0.3)], 0.34, 0, 0, 0.07, 1)
    bloco(c, (0, -0.48, 0), (1.72, 0.36, 0.44), 0, borda=0.09, borda_cor=1)
    for x, y in ((-0.95, 0.64), (0, 0.9), (0.95, 0.64)):
        pino(c, x, y, 0, 0.14, 1)
    cristal(c, (0, -0.6, 0.2), 0.34, 0.15, (2, 2, 2))
    for x in (-0.52, 0.52):
        pino(c, x, -0.48, 0.23, 0.12, 3)

    # ícones da tela da torre: moedas (cristal de mana, lasca e runa), presente e engrenagem
    c = parte('ic_mana')
    cristal(c, (0, -0.1, 0), 1.15, 0.62, (0, 1, 2))
    cone(c, (0, -0.56, 0), 0.02, 0.47, 0.92, 1, lados=6)
    c = parte('ic_shard')
    cristal(c, (0.02, -0.05, 0), 1.0, 0.52, (0, 1, 2), (0, 0, -16))
    cone(c, (-0.14, -0.6, 0), 0.02, 0.38, 0.68, 1, (0, 0, -16), 6)
    cristal(c, (-0.55, -0.55, 0.15), 0.6, 0.23, (0, 1, 2), (0, 0, 34))
    c = parte('ic_rune')
    disco(c, 0, 0, 1.0, 0.34, 0, 0, 0.1, 1, lados=6)
    disco(c, 0, 0, 0.66, 0.08, 2, 0.18, 0.02, lados=6)
    for pts in (((-0.2, -0.45), (-0.2, 0.45)), ((-0.2, 0.45), (0.22, 0.2), (-0.2, -0.02), (0.26, -0.45))):
        fio(c, pts, 0.085, 3, 0.27)
    # lua do botão da noite: crescente grossa e amarela, sem estrela (0 lua · 1 cratera)
    c = parte('ic_night')
    R, r, dx, dy = 1.04, 0.88, 0.54, 0.34
    d = math.hypot(dx, dy)
    base = math.atan2(dy, dx)
    a = math.acos((R * R + d * d - r * r) / (2 * R * d))  # onde os dois círculos se cruzam, visto do de fora
    b = math.acos((r * r + d * d - R * R) / (2 * r * d))
    fora = [(math.cos(base + a + (2 * math.pi - 2 * a) * i / 28) * R, math.sin(base + a + (2 * math.pi - 2 * a) * i / 28) * R) for i in range(29)]
    dentro = [(dx + math.cos(base + math.pi + b - 2 * b * i / 16) * r, dy + math.sin(base + math.pi + b - 2 * b * i / 16) * r) for i in range(1, 16)]
    prisma(c, fora + dentro, 0.36, 0, 0, 0.1)
    for x, y, k in ((-0.66, -0.06, 0.13), (-0.24, -0.68, 0.1), (-0.5, 0.5, 0.07)):
        disco(c, x, y, k, 0.05, 1, 0.2, 0.012)

    # presente: 0 caixa · 1 caixa clara · 2 fita
    c = parte('ic_gift')
    bloco(c, (0, -0.42, 0), (1.44, 0.98, 0.9), 0, borda=0.08, borda_cor=1)
    bloco(c, (0, 0.18, 0), (1.66, 0.36, 1.02), 0, borda=0.08, borda_cor=1)
    bloco(c, (0, -0.42, 0.02), (0.3, 1.0, 0.94), 2, borda=0.02)
    bloco(c, (0, 0.18, 0.02), (0.3, 0.4, 1.06), 2, borda=0.02)
    for lado in (-1, 1):
        fio(c, [(0, 0.42), (lado * 0.3, 0.86), (lado * 0.62, 0.82), (lado * 0.56, 0.5), (0, 0.42)], 0.11, 2, 0.1)
    pino(c, 0, 0.44, 0.16, 0.17, 2)
    # engrenagem: 0 metal · 1 metal claro · 2 miolo
    c = parte('ic_gear')
    for i in range(8):
        a = math.radians(i * 45)
        bloco(c, (math.cos(a) * 0.78, math.sin(a) * 0.78, 0), (0.42, 0.36, 0.34), 0, (0, 0, i * 45), 0.07, 1)
    disco(c, 0, 0, 0.72, 0.38, 0, 0, 0.08, 1)
    disco(c, 0, 0, 0.32, 0.08, 2, 0.2, 0.02)

    # pedras da Fusão de Runas (pedido do Vander), uma por nível, cada vez mais rica: 0 pedra · 1 quina clara · 2 sulco · 3 traço de luz · 4 metal · 5 metal claro
    glifos = [[[(0, -1), (0, 1)], [(0, .25), (.55, .8)]],  # I
              [[(-.55, -.75), (0, -.05), (.55, -.75)], [(-.55, .05), (0, .75), (.55, .05)]],  # II
              [[(-.35, -1), (-.35, 1), (.45, .5), (-.35, 0), (.45, -.5), (-.35, -1)]],  # III
              [[(0, -1), (0, 1)], [(-.6, .35), (0, 1), (.6, .35)], [(-.45, -.55), (0, -.1), (.45, -.55)]],  # IV
              [[(-.6, -.9), (.6, .9)], [(.6, -.9), (-.6, .9)], [(-.6, .9), (.6, .9)], [(-.6, -.9), (.6, -.9)]],  # V
              [[(0, -1), (.6, 0), (0, 1), (-.6, 0), (0, -1)], [(0, -.35), (0, .35)]],  # VI
              [[(0, -1), (0, 1)], [(-.62, -.55), (.62, .55)], [(.62, -.55), (-.62, .55)]],  # VII
              [[(-.5, -1), (-.5, 1)], [(.5, -1), (.5, 1)], [(-.5, -.05), (0, .5), (.5, -.05)], [(-.5, -.05), (0, -.6), (.5, -.05)]]]  # VIII
    def gravar(c, i, k, z):
        for t in glifos[i]:
            pts = [(x * k, y * k) for x, y in t]
            fio(c, pts, 0.105 if k > .4 else 0.085, 2, z)
            fio(c, pts, 0.055 if k > .4 else 0.045, 3, z + 0.075)
    def poli(n, r, giro=90, sy=1.0):
        return [(math.cos(math.radians(giro + i * 360 / n)) * r, math.sin(math.radians(giro + i * 360 / n)) * r * sy) for i in range(n)]
    # I: seixo lascado
    c = parte('ic_r1')
    prisma(c, [(-.55, -.78), (.4, -.84), (.82, -.3), (.72, .42), (.18, .82), (-.52, .7), (-.84, .06)], 0.42, 0, 0, 0.14, 1)
    gravar(c, 0, 0.45, 0.22)
    # II: pedra talhada de oito lados
    c = parte('ic_r2')
    prisma(c, poli(8, .9, 22.5), 0.42, 0, 0, 0.14, 1)
    gravar(c, 1, 0.5, 0.22)
    # III: cristal de seis lados
    c = parte('ic_r3')
    prisma(c, poli(6, .98, 90), 0.46, 0, 0, 0.18, 1)
    gravar(c, 2, 0.5, 0.24)
    # IV: losango com cantoneiras de ouro
    c = parte('ic_r4')
    prisma(c, poli(4, 1.0), 0.46, 0, 0, 0.18, 1)
    for x, y in poli(4, .93):
        pino(c, x, y, 0.06, 0.15, 4)
    gravar(c, 3, 0.45, 0.24)
    # V: escudo com aro de ouro
    c = parte('ic_r5')
    escudo = [(0, -1.02), (.56, -.66), (.84, 0), (.84, .68), (.34, .86), (0, .72), (-.34, .86), (-.84, .68), (-.84, 0), (-.56, -.66)]
    prisma(c, escudo, 0.3, 4, -0.08, 0.07, 5)
    prisma(c, [(x * .78, y * .78) for x, y in escudo], 0.42, 0, 0.04, 0.12, 1)
    gravar(c, 4, 0.42, 0.28)
    # VI: sol de ouro com a pedra no meio
    c = parte('ic_r6')
    prisma(c, estrela(0, 0, 1.08, .74, 8), 0.24, 4, -0.1, 0.05, 5)
    prisma(c, poli(8, .74, 22.5), 0.42, 0, 0.04, 0.14, 1)
    gravar(c, 5, 0.42, 0.28)
    # VII: estrela de quatro pontas com quatro gemas
    c = parte('ic_r7')
    prisma(c, estrela(0, 0, 1.14, .62, 4), 0.26, 4, -0.1, 0.06, 5)
    prisma(c, estrela(0, 0, .92, .56, 4, 45), 0.2, 5, -0.04, 0.04, 4)
    prisma(c, poli(6, .66), 0.44, 0, 0.05, 0.14, 1)
    for x, y in poli(4, .98):
        pino(c, x, y, 0.06, 0.11, 0)
    gravar(c, 6, 0.4, 0.3)
    # VIII: pedra com asas de cristal e coroa
    c = parte('ic_r8')
    for s in (-1, 1):
        for k, (a, comp) in enumerate(((28, .72), (-4, .66), (-36, .54))):
            x0, y0 = s * .42, -.12
            dx, dy = s * math.cos(math.radians(a)), math.sin(math.radians(a))
            pts = [(x0, y0), (x0 + dx * comp * .5 + dy * s * .16, y0 + dy * comp * .5 - dx * s * .16), (x0 + dx * comp, y0 + dy * comp), (x0 + dx * comp * .5 - dy * s * .16, y0 + dy * comp * .5 + dx * s * .16)]
            prisma(c, pts if s > 0 else pts[::-1], 0.14, 5, -0.14 + k * 0.02, 0.035, 4)
    prisma(c, [(-.46, .6), (-.56, 1.08), (-.22, .84), (0, 1.18), (.22, .84), (.56, 1.08), (.46, .6)], 0.22, 4, -0.02, 0.05, 5)
    prisma(c, poli(6, .72, 90, 1.08), 0.46, 0, 0.04, 0.17, 1)
    pino(c, 0, -.86, 0.1, 0.14, 4)
    gravar(c, 7, 0.42, 0.3)


# ---------- Batalha (pedido do Vander): a sala de guerra do alto, as artes dos três cartões e ícones novos ----------
def sala_guerra():
    r = random.Random(11)
    # parede: 0 pedra vinho · 1 pedra clara · 2 rodapé
    c = parte('sala_gu_parede')
    bloco(c, (0, 1.5, -1.0), (12, 4.4, 0.1), 0, borda=0)
    for linha in range(9):
        y = 0.24 + linha * 0.3
        x = -5.72 + (linha % 2) * 0.29
        while x < 5.8:
            if r.random() < 0.34:
                bloco(c, (x, y, -0.95), (0.5, 0.23, 0.07), 1, borda=0.04)
            x += 0.58
    bloco(c, (0, 0.18, -0.9), (12, 0.14, 0.12), 2, borda=0.03, borda_cor=1)
    # chão de lajes: 0 pedra · 1 pedra clara; passadeira: 2 vermelho · 3 ouro
    c = parte('sala_gu_chao')
    for i in range(5):
        x = -6 + (i % 2) * 0.35
        while x < 6:
            bloco(c, (x, -0.06, -0.8 + i * 0.42), (0.68, 0.12, 0.4), (i + int(x * 3)) % 2, borda=0.025, borda_cor=1)
            x += 0.7
    bloco(c, (0.5, 0.01, 0.05), (2.5, 0.03, 1.2), 3, borda=0.01)
    bloco(c, (0.5, 0.022, 0.05), (2.34, 0.035, 1.04), 2, borda=0.01)
    # janela em arco: 0 pedra · 1 céu · 2 lua vermelha · 3 pinheiros
    c = parte('sala_gu_janela')
    arco = [(-0.34, 0), (0.34, 0), (0.34, 0.62)] + [(math.cos(a) * 0.34, 0.62 + math.sin(a) * 0.34) for a in (i / 12 * math.pi for i in range(1, 12))] + [(-0.34, 0.62)]
    prisma(c, [(x - 1.45, y + 0.72) for x, y in arco], 0.1, 1, -0.92, 0.0)
    for i in range(len(arco)):
        a, b = arco[i], arco[(i + 1) % len(arco)]
        tubo(c, [(a[0] - 1.45, a[1] + 0.72, -0.84), (b[0] - 1.45, b[1] + 0.72, -0.84)], [0.07], 0, 8, 2)
    bloco(c, (-1.45, 0.68, -0.8), (0.94, 0.12, 0.24), 0, borda=0.03)
    bola(c, (-1.32, 1.47, -0.85), (0.14, 0.14, 0.03), 2)
    for x, h in ((-1.68, 0.36), (-1.5, 0.26), (-1.22, 0.32)):
        cone(c, (x, 0.74 + h / 2, -0.83), 0.12, 0.0, h, 3, lados=6)
    # estandartes: 0 vermelho · 1 ouro · 2 osso · 3 preto · 4 madeira
    c = parte('sala_gu_estandarte')
    for x in (-2.55, 3.55):
        tubo(c, [(x - 0.4, 2.1, -0.86), (x + 0.4, 2.1, -0.86)], [0.04], 4, 8)
        for s in (-1, 1):
            bola(c, (x + s * 0.42, 2.1, -0.86), (0.065, 0.065, 0.065), 1, seg=10, aneis=6)
        pano = [(x - 0.32, 0.72), (x, 0.92), (x + 0.32, 0.72), (x + 0.32, 2.08), (x - 0.32, 2.08)]
        prisma(c, pano, 0.05, 0, -0.85, 0.012, 1)
        bola(c, (x, 1.62, -0.81), (0.14, 0.13, 0.04), 2, seg=12, aneis=8)
        bloco(c, (x, 1.48, -0.81), (0.15, 0.09, 0.04), 2, borda=0.02)
        for s in (-1, 1):
            bola(c, (x + s * 0.055, 1.62, -0.77), (0.035, 0.04, 0.012), 3, seg=8, aneis=5)
            cone(c, (x + s * 0.17, 1.76, -0.81), 0.045, 0.0, 0.17, 2, (0, 0, -s * 40), 8)
    # mesa do mapa: 0 madeira · 1 madeira clara · 2 pergaminho · 3 verde · 4 azul · 5 vermelho · 6 ouro · 7 pedra
    c = parte('sala_gu_mesa')
    bloco(c, (0.45, 0.66, -0.12), (1.7, 0.12, 0.8), 0, borda=0.04, borda_cor=1)
    for s in (-1, 1):
        for z in (-0.42, 0.18):
            bloco(c, (0.45 + s * 0.7, 0.3, z), (0.13, 0.6, 0.13), 0, borda=0.03, borda_cor=1)
    bloco(c, (0.45, 0.73, -0.12), (1.42, 0.02, 0.64), 2, borda=0.008)
    for x, z, rx in ((-0.05, -0.22, 0.2), (0.85, 0.04, 0.24), (0.98, -0.3, 0.13)):
        cone(c, (x, 0.745, z), rx, rx * 0.9, 0.015, 3, lados=9)
    tubo(c, [(-0.2, 0.75, 0.15), (0.2, 0.75, -0.02), (0.5, 0.75, 0.1), (1.1, 0.75, -0.1)], [0.022], 4, 6)
    cone(c, (0.4, 0.86, -0.18), 0.085, 0.07, 0.22, 7, lados=10, borda=0.012)
    cone(c, (0.4, 1.04, -0.18), 0.12, 0.0, 0.17, 4, lados=10)
    for x, z, cor in ((-0.08, 0.0, 5), (0.9, -0.14, 5), (0.78, 0.14, 3), (0.08, -0.32, 6)):
        cone(c, (x, 0.8, z), 0.06, 0.03, 0.11, cor, lados=10)
        bola(c, (x, 0.88, z), (0.045, 0.045, 0.045), cor, seg=9, aneis=6)
    for x, z in ((0.62, -0.02), (0.16, 0.12)):
        tubo(c, [(x, 0.74, z), (x, 1.0, z)], [0.012], 0, 6)
        prisma(c, [(x, 0.9), (x + 0.15, 0.95), (x, 1.0)], 0.02, 5, z, 0.004)
    # armas na parede: 0 aço · 1 aço claro · 2 madeira · 3 ouro · 4 vermelho
    c = parte('sala_gu_armas')
    for s in (-1, 1):  # espadas cruzadas atrás do escudo
        tubo(c, [(1.85 - s * 0.55, 0.98, -0.88), (1.85 + s * 0.5, 2.03, -0.88)], [0.045, 0.035], 1, 6)
        tubo(c, [(1.85 - s * 0.55, 0.98, -0.88), (1.85 - s * 0.4, 1.13, -0.88)], [0.04], 2, 8)
        tubo(c, [(1.85 - s * 0.5, 1.2, -0.86), (1.85 - s * 0.3, 1.0, -0.86)], [0.035], 3, 8)
    esc = [(-0.36, 0.34), (0, 0.44), (0.36, 0.34), (0.3, -0.1), (0, -0.42), (-0.3, -0.1)]
    prisma(c, [(x + 1.85, y + 1.52) for x, y in esc], 0.09, 3, -0.82, 0.025)
    prisma(c, [(x * 0.74 + 1.85, y * 0.74 + 1.52) for x, y in esc], 0.06, 4, -0.76, 0.015)
    cristal(c, (1.85, 1.38, -0.72), 0.28, 0.09, (3, 3, 3))
    bloco(c, (2.75, 0.56, -0.72), (0.86, 0.08, 0.16), 2, borda=0.02)
    bloco(c, (2.75, 0.14, -0.72), (0.86, 0.08, 0.2), 2, borda=0.02)
    for x in (2.36, 3.14):
        bloco(c, (x, 0.36, -0.72), (0.08, 0.62, 0.1), 2, borda=0.02)
    tubo(c, [(2.52, 0.14, -0.68), (2.52, 1.5, -0.7)], [0.028], 2, 8)
    cristal(c, (2.52, 1.48, -0.7), 0.3, 0.09, (1, 0, 1), lados=4)
    tubo(c, [(2.75, 0.14, -0.68), (2.75, 1.18, -0.7)], [0.03], 2, 8)
    prisma(c, [(2.75, 0.96), (3.0, 0.86), (3.03, 1.2), (2.75, 1.12)], 0.06, 0, -0.69, 0.015, 1)
    tubo(c, [(2.98, 0.2, -0.68), (2.98, 1.3, -0.7)], [0.04, 0.026], 1, 6)
    bloco(c, (2.98, 0.82, -0.66), (0.2, 0.06, 0.08), 3, borda=0.015)
    # braseiros: 0 ferro · 1 brasa · 2 chama · 3 chama clara
    c = parte('sala_gu_braseiro')
    for x in (-2.0, 1.72):
        for s in (-1, 1):
            tubo(c, [(x + s * 0.17, 0.02, -0.3), (x, 0.42, -0.3), (x - s * 0.04, 0.6, -0.3)], [0.028], 0, 7)
        cone(c, (x, 0.66, -0.3), 0.11, 0.2, 0.16, 0, lados=10, borda=0.015)
        cone(c, (x, 0.75, -0.3), 0.18, 0.18, 0.03, 1, lados=10)
        for dx, alto, larg in ((-0.08, 0.24, 0.07), (0.01, 0.4, 0.11), (0.1, 0.2, 0.06)):
            chama(c, (x + dx, 0.75, -0.3), alto, larg, 2)
            chama(c, (x + dx, 0.76, -0.24), alto * 0.55, larg * 0.5, 3)


def cartoes_guerra():
    # grimório aberto: 0 capa · 1 ouro · 2 página · 3 sombra da página · 4 letra · 5 gema
    c = parte('gu_grimorio')
    for s in (-1, 1):
        capa = [(0, -0.72), (s * 0.95, -0.52), (s * 0.95, 0.22), (0, 0.0)]
        prisma(c, capa if s > 0 else capa[::-1], 0.26, 0, -0.06, 0.05, 1)
        folha = [(0, -0.58), (s * 0.84, -0.4), (s * 0.84, 0.28), (s * 0.42, 0.34), (0, 0.14)]
        prisma(c, folha if s > 0 else folha[::-1], 0.24, 2, 0.08, 0.035, 3)
        for k, y in enumerate((0.04, -0.13, -0.3)):
            tubo(c, [(s * 0.17, y - 0.03, 0.22), (s * (0.7 - (k % 2) * 0.12), y + 0.09 - (k % 2) * 0.03, 0.22)], [0.024], 4, 6)
        for x, y in ((0.86, -0.46), (0.86, 0.18)):
            bola(c, (s * x, y, 0.12), (0.06, 0.06, 0.045), 1, seg=8, aneis=5)
    tubo(c, [(0, -0.74, 0.1), (0, 0.12, 0.2)], [0.045], 1, 8)
    cristal(c, (0, -0.86, 0.22), 0.28, 0.1, (5, 5, 5))
    # chama mágica que sai do livro: 0 fora · 1 meio · 2 miolo
    c = parte('gu_chama')
    chama(c, (0, -0.02, 0), 0.95, 0.27, 0, seg=14)
    chama(c, (-0.2, 0.04, -0.04), 0.5, 0.14, 0, (0, 180, -26))
    chama(c, (0.21, 0.04, -0.04), 0.46, 0.13, 0, (0, 0, -26))
    chama(c, (0.02, 0.05, 0.17), 0.6, 0.17, 1, seg=12)
    chama(c, (0.0, 0.08, 0.3), 0.32, 0.1, 2, seg=10)
    # torre de vigia: 0 pedra · 1 pedra clara · 2 pedra escura · 3 porta · 4 janela acesa · 5 bandeira · 6 ouro
    c = parte('gu_torre')
    cone(c, (0, -0.88, 0), 0.58, 0.54, 0.2, 2, lados=10, borda=0.03, borda_cor=1)
    cone(c, (0, -0.4, 0), 0.46, 0.38, 0.8, 0, lados=10, borda=0.02, borda_cor=1)
    cone(c, (0, 0.06, 0), 0.42, 0.54, 0.16, 2, lados=10, borda=0.02)
    cone(c, (0, 0.19, 0), 0.54, 0.54, 0.12, 0, lados=10, borda=0.025, borda_cor=1)
    for i in range(8):
        a = i / 8 * math.tau + 0.39
        bloco(c, (math.sin(a) * 0.45, 0.34, math.cos(a) * 0.45), (0.19, 0.2, 0.15), 1, (0, math.degrees(a), 0), 0.035)
    bloco(c, (0, -0.64, 0.46), (0.22, 0.34, 0.08), 3, borda=0.05)
    bloco(c, (0, -0.23, 0.42), (0.12, 0.2, 0.08), 4, borda=0.03)
    for x, y in ((-0.22, -0.46), (0.2, -0.05), (0.24, -0.6), (-0.18, -0.02)):
        bloco(c, (x, y, 0.41), (0.19, 0.09, 0.05), 2, borda=0.015)
    # cristal que flutua sobre a torre: 0 · 1 · 2 tons
    c = parte('gu_cristal')
    cristal(c, (0, 0.6, 0), 0.34, 0.17, (0, 1, 2))
    cristal(c, (0, 0.6, 0), 0.2, 0.17, (2, 0, 1), (180, 0, 0))
    # caveira com chifres e coroa: 0 osso · 1 sombra · 2 preto · 3 chifre · 4 ouro · 5 gema
    c = parte('gu_caveira')
    bola(c, (0, 0.02, 0), (0.56, 0.52, 0.42), 0, seg=18, aneis=12)
    bloco(c, (0, -0.48, 0.06), (0.58, 0.3, 0.42), 0, borda=0.1)
    for s in (-1, 1):
        bola(c, (s * 0.22, -0.04, 0.37), (0.17, 0.18, 0.09), 2, (0, 0, s * 14), 12, 8)
        tubo(c, [(s * 0.45, 0.22, 0), (s * 0.8, 0.3, 0.02), (s * 0.95, 0.62, 0.06), (s * 0.86, 0.9, 0.08)], [0.17, 0.13, 0.08, 0.015], 3, 10)
        bola(c, (s * 0.07, -0.25, 0.41), (0.04, 0.06, 0.03), 2, (0, 0, -s * 25), 8, 5)
    for x in (-0.16, -0.02, 0.12):
        bloco(c, (x + 0.02, -0.54, 0.29), (0.025, 0.16, 0.03), 2, borda=0)
    prisma(c, [(-0.36, 0.42), (-0.44, 0.9), (-0.18, 0.66), (0, 0.98), (0.18, 0.66), (0.44, 0.9), (0.36, 0.42)], 0.16, 4, 0.24, 0.04)
    bola(c, (0, 0.56, 0.35), (0.075, 0.085, 0.05), 5, seg=10, aneis=7)


def icones_batalha():
    def fio(c, pts, raio, cor, z=0.0, lados=8):
        tubo(c, [(x, y, z) for x, y in pts], [raio] * len(pts), cor, lados)
    # floco de neve: 0 azul · 1 claro
    c = parte('ic_floco')
    for i in range(6):
        a = math.radians(90 + i * 60)
        d = lambda k, da=0: (math.cos(a + da) * k, math.sin(a + da) * k)
        fio(c, [(0, 0), d(0.94)], 0.085, 0)
        bx, by = d(0.54)
        for s in (-1, 1):
            fio(c, [(bx, by), (bx + math.cos(a + s * 0.8) * 0.3, by + math.sin(a + s * 0.8) * 0.3)], 0.065, 0, 0.02)
        bola(c, (*d(0.96), 0), (0.11, 0.11, 0.09), 1, seg=9, aneis=6)
    cristal(c, (0, -0.24, 0.1), 0.48, 0.2, (1, 1, 1))
    # coração: 0 vermelho · 1 claro · 2 ouro
    c = parte('ic_heart')
    pts = []
    for i in range(28):
        t = i / 28 * math.tau
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x * 0.058, y * 0.058 + 0.12))
    prisma(c, pts[::-1], 0.4, 0, 0, 0.14, 1)
    bola(c, (-0.42, 0.42, 0.24), (0.14, 0.1, 0.05), 1, (0, 0, 35), 10, 6)
    bloco(c, (0.05, -0.02, 0.26), (0.5, 0.16, 0.06), 2, borda=0.04)
    bloco(c, (0.05, -0.02, 0.26), (0.16, 0.5, 0.06), 2, borda=0.04)
    # corrente: 0 ouro · 1 ouro claro · 2 raio
    c = parte('ic_chain')
    for k, (x, y) in enumerate(((-0.5, -0.5), (0, 0), (0.5, 0.5))):
        cx, sy = math.cos(math.radians(45)), math.sin(math.radians(45))
        rx, ry = (0.43, 0.27) if k != 1 else (0.41, 0.25)
        anel = []
        for i in range(16):
            t = i / 16 * math.tau
            px, py = math.cos(t) * rx, math.sin(t) * ry
            anel.append((x + px * cx - py * sy, y + px * sy + py * cx, 0.09 if k == 1 else 0))
        tubo(c, anel, [0.1], 1 if k == 1 else 0, 8, fechado=True)
    for x, y, s in ((-0.66, 0.5, 1), (0.66, -0.5, -1)):
        fio(c, [(x - 0.2 * s, y + 0.34 * s), (x + 0.08 * s, y + 0.08 * s), (x - 0.08 * s, y - 0.02 * s), (x + 0.2 * s, y - 0.3 * s)], 0.05, 2)
    # carne: 0 carne · 1 carne clara · 2 osso
    c = parte('ic_meat')
    bola(c, (-0.2, 0.2, 0), (0.66, 0.56, 0.36), 0, (0, 0, -45), 16, 10)
    bola(c, (-0.38, 0.4, 0.28), (0.26, 0.15, 0.1), 1, (0, 0, -45), 12, 8)
    tubo(c, [(0.2, -0.2, 0), (0.66, -0.66, 0)], [0.15, 0.13], 2, 10)
    for x, y in ((0.82, -0.62), (0.62, -0.82)):
        bola(c, (x, y, 0), (0.18, 0.18, 0.15), 2, seg=10, aneis=7)
    # taça: 0 ouro · 1 ouro claro · 2 mana
    c = parte('ic_cup')
    cone(c, (0, -0.84, 0), 0.5, 0.34, 0.2, 0, lados=16, borda=0.04, borda_cor=1)
    cone(c, (0, -0.52, 0), 0.13, 0.11, 0.5, 0, lados=10)
    bola(c, (0, -0.48, 0), (0.2, 0.13, 0.2), 1, seg=12, aneis=8)
    cone(c, (0, 0.02, 0), 0.24, 0.66, 0.6, 0, lados=16, borda=0.04, borda_cor=1)
    cone(c, (0, 0.33, 0), 0.68, 0.68, 0.09, 1, lados=16, borda=0.02)
    for x, comp, raio in ((-0.26, 0.46, 0.17), (0.04, 0.66, 0.21), (0.32, 0.4, 0.15)):
        cristal(c, (x, 0.34, 0.06), comp, raio, (2, 2, 2))
    cristal(c, (0, -0.14, 0.44), 0.3, 0.11, (2, 2, 2))



def icones_itens():
    """Ícones próprios dos itens de compra da Batalha, para nenhum repetir o desenho de outro."""
    # punho fechado: 0 pele · 1 pele escura · 2 manga · 3 ouro · 4 mana
    c = parte('ic_punho')
    bloco(c, (0.02, 0.2, 0), (1.12, 0.86, 0.6), 1, borda=0.16)
    for x, alto in ((-0.42, 0.56), (-0.14, 0.68), (0.14, 0.66), (0.42, 0.54)):
        tubo(c, [(x, 0.02, 0.36), (x, 0.1 + alto * 0.5, 0.42), (x, 0.14 + alto * 0.76, 0.24)], [0.15, 0.165, 0.15], 0, 10)
        bola(c, (x, 0.14 + alto * 0.76, 0.24), (0.15, 0.14, 0.15), 0, seg=10, aneis=7)
        bola(c, (x, 0.02, 0.36), (0.15, 0.13, 0.15), 0, seg=10, aneis=7)
    tubo(c, [(-0.6, -0.06, 0.28), (-0.3, -0.12, 0.56), (0.16, -0.06, 0.58)], [0.17, 0.17, 0.15], 0, 10)
    bola(c, (0.18, -0.06, 0.58), (0.16, 0.15, 0.15), 0, seg=10, aneis=7)
    bloco(c, (0.02, -0.62, 0), (0.98, 0.5, 0.62), 2, borda=0.1)
    bloco(c, (0.02, -0.38, 0.01), (1.12, 0.14, 0.72), 3, borda=0.04)
    cristal(c, (0.02, -0.86, 0.3), 0.42, 0.17, (4, 4, 4))
    # cristal com asas: 0 cristal · 1 claro · 2 escuro · 3 asa · 4 sombra da asa · 5 ouro
    c = parte('ic_veloz')
    for s in (-1, 1):
        for k, (comp, ang, y) in enumerate(((0.86, 38, 0.1), (0.72, 14, -0.04), (0.52, -10, -0.16))):
            a = math.radians(ang)
            ca, sa = math.cos(a), math.sin(a)
            fig = [(0, -0.1), (comp * 0.7, -0.14), (comp, 0.04), (comp * 0.66, 0.13), (0, 0.12)]
            pts = [(s * (0.2 + px * ca - py * sa), y + px * sa + py * ca) for px, py in fig]
            prisma(c, pts if s > 0 else pts[::-1], 0.14, 3 if k != 1 else 4, -0.12 + k * 0.07, 0.03)
    cristal(c, (0, -0.1, 0.12), 1.02, 0.36, (0, 1, 2))
    cristal(c, (0, -0.08, 0.12), 0.84, 0.36, (2, 0, 1), (180, 0, 0))
    bloco(c, (0, -0.09, 0.12), (0.72, 0.13, 0.72), 5, (0, 30, 0), borda=0.05)
    # fosso de gelo: 0 azul · 1 claro · 2 fundo · 3 água
    c = parte('ic_fosso')
    cone(c, (0, -0.66, 0), 1.0, 0.92, 0.26, 2, lados=18, borda=0.05)
    cone(c, (0, -0.52, 0), 0.86, 0.86, 0.06, 3, lados=18)
    for x, z, comp, raio, gz in ((0, -0.12, 1.42, 0.3, 0), (-0.42, 0.02, 1.0, 0.25, 16), (0.44, 0, 1.08, 0.25, -15), (-0.68, 0.24, 0.56, 0.18, 30), (0.7, 0.24, 0.54, 0.18, -30), (-0.14, 0.42, 0.62, 0.2, 8), (0.26, 0.44, 0.46, 0.17, -10)):
        cristal(c, (x, -0.56, z), comp, raio, (0, 1, 2), (0, 0, gz))
    # machado da fúria: 0 aço · 1 fio claro · 2 cabo · 3 ouro · 4 fogo · 5 fogo claro
    c = parte('ic_furia')
    chama(c, (-0.3, -0.62, -0.9), 1.36, 0.62, 4, vira=0.2)
    for s in (-1, 1):
        chama(c, (-0.25 + s * 0.46, -0.56, -0.7), 0.92, 0.34, 4, (0, 0, -s * 22))
    tubo(c, [(0, -1.0, 0), (0, 0.66, 0)], [0.095, 0.085], 2, 10)
    for s in (-1, 1):
        lam = [(0.06, 0.02), (0.34, -0.1), (0.62, -0.32), (0.84, 0.0), (0.88, 0.24), (0.84, 0.48), (0.62, 0.8), (0.34, 0.56), (0.06, 0.44)]
        fio = [(0.62, -0.32), (0.84, 0.0), (0.88, 0.24), (0.84, 0.48), (0.62, 0.8), (0.72, 0.46), (0.74, 0.24), (0.72, 0.0)]
        for pts, cor, z, esp in ((lam, 0, 0, 0.16), (fio, 1, 0.02, 0.18)):
            q = [(s * x, y) for x, y in pts]
            prisma(c, q if s > 0 else q[::-1], esp, cor, z, 0.02)
    bloco(c, (0, 0.23, 0), (0.3, 0.62, 0.3), 3, borda=0.06)
    bola(c, (0, 0.23, 0.17), (0.1, 0.13, 0.07), 5, seg=10, aneis=7)
    bola(c, (0, 0.7, 0), (0.13, 0.13, 0.13), 3, seg=10, aneis=7)
    bola(c, (0, -0.98, 0), (0.14, 0.12, 0.14), 3, seg=10, aneis=7)
    # multidão: 0 osso · 1 escuro · 2 olho · 3 osso de trás · 4 chifre
    c = parte('ic_multidao')
    for x, y, z, e, osso in ((-0.6, 0.18, -0.5, 0.54, 3), (0.3, 0.18, -0.5, 0.54, 3), (0, -0.2, 0.2, 0.72, 0)):
        bola(c, (x, y + 0.18 * e, z), (0.78 * e, 0.7 * e, 0.55 * e), osso, seg=12, aneis=8)
        bloco(c, (x, y - 0.5 * e, z + 0.06 * e), (0.8 * e, 0.46 * e, 0.46 * e), osso, borda=0.13 * e)
        for s in (-1, 1):
            bola(c, (x + s * 0.3 * e, y + 0.06 * e, z + 0.46 * e), (0.23 * e, 0.26 * e, 0.13 * e), 1, seg=8, aneis=5)
            bola(c, (x + s * 0.3 * e, y + 0.04 * e, z + 0.6 * e), (0.1 * e, 0.1 * e, 0.06 * e), 2, seg=6, aneis=4)
            tubo(c, [(x + s * 0.56 * e, y + 0.6 * e, z), (x + s * 0.86 * e, y + 0.82 * e, z), (x + s * 0.84 * e, y + 1.18 * e, z)], [0.15 * e, 0.11 * e, 0.02], 4, 7)
        prisma(c, [(x, y - 0.14 * e), (x - 0.11 * e, y - 0.34 * e), (x + 0.11 * e, y - 0.34 * e)], 0.1 * e, 1, z + 0.52 * e, 0.015)
        for s in (-0.18, 0, 0.18):
            bloco(c, (x + s * e, y - 0.6 * e, z + 0.3 * e), (0.055 * e, 0.24 * e, 0.04 * e), 1, borda=0.006)


def sala_museu():
    """Sala do alto de Colecionáveis: museu com relíquia, troféu, aquário, quadro, janela de estrelas e luneta."""
    # parede: 0 verde-azul · 1 faixa clara · 2 madeira · 3 madeira clara · 4 ouro
    c = parte('sala_mu_parede')
    bloco(c, (0, 1.5, -1.0), (12, 4.4, 0.1), 0, borda=0)
    for i in range(16):
        bloco(c, (-5.6 + i * 0.75, 1.75, -0.95), (0.3, 2.4, 0.03), 1, borda=0)
    bloco(c, (0, 0.28, -0.92), (12, 0.56, 0.12), 2, borda=0.02)
    for i in range(18):
        bloco(c, (-5.8 + i * 0.68, 0.28, -0.85), (0.5, 0.36, 0.05), 3, borda=0.03)
    bloco(c, (0, 0.6, -0.88), (12, 0.08, 0.18), 4, borda=0.02)
    # chão: 0 tábua · 1 tábua clara · 2 tapete · 3 ouro
    c = parte('sala_mu_chao')
    for i in range(5):
        for k in range(8):
            bloco(c, (-6 + k * 1.7 + (i % 2) * 0.8, -0.06, -0.8 + i * 0.42), (1.66, 0.12, 0.4), (i + k) % 2, borda=0.02, borda_cor=1)
    bloco(c, (0.9, 0.01, 0.1), (5.0, 0.03, 0.9), 3, borda=0.01)
    bloco(c, (0.9, 0.022, 0.1), (4.8, 0.035, 0.74), 2, borda=0.01)
    # janela redonda: 0 ouro · 1 céu · 2 estrela
    c = parte('sala_mu_janela')
    roda = [(math.cos(i / 20 * math.tau) * 0.5 + 3.3, math.sin(i / 20 * math.tau) * 0.5 + 1.5) for i in range(20)]
    prisma(c, roda, 0.08, 1, -0.92, 0.0)
    tubo(c, [(x, y, -0.86) for x, y in roda], [0.065], 0, 8, fechado=True)
    est = [(3.02, 1.42), (3.2, 1.72), (3.4, 1.5), (3.6, 1.68)]
    for a, b in zip(est, est[1:]):
        tubo(c, [(*a, -0.86), (*b, -0.86)], [0.012], 2, 6)
    for x, y in est + [(3.5, 1.24), (3.2, 1.2)]:
        bola(c, (x, y, -0.85), (0.04, 0.04, 0.02), 2, seg=8, aneis=5)
    # pedestais: 0 pedra · 1 pedra clara · 2 veludo · 3 ouro
    c = parte('sala_mu_pedestal')
    for x, h in ((-1.35, 0.62), (0.2, 0.46)):
        bloco(c, (x, 0.06, -0.3), (0.74, 0.12, 0.6), 0, borda=0.03, borda_cor=1)
        cone(c, (x, h / 2 + 0.08, -0.3), 0.26, 0.23, h, 0, lados=12, borda=0.02, borda_cor=1)
        bloco(c, (x, h + 0.12, -0.3), (0.7, 0.12, 0.56), 1, borda=0.03)
    bola(c, (-1.35, 0.8, -0.3), (0.26, 0.1, 0.2), 2, seg=14, aneis=8)
    # amuleto no veludo: 0 ouro · 1 ouro claro · 2 gema · 3 gema clara
    c = parte('sala_mu_reliquia')
    tubo(c, [(-1.35 + math.cos(a) * 0.2, 1.33 + math.sin(a) * 0.2, -0.3) for a in (i / 14 * math.tau for i in range(14))], [0.026], 0, 7, fechado=True)
    cone(c, (-1.35, 1.04, -0.28), 0.2, 0.2, 0.1, 0, (90, 0, 0), 8, 0.02, 1)
    bola(c, (-1.35, 1.04, -0.2), (0.12, 0.14, 0.07), 2, seg=8, aneis=5)
    bola(c, (-1.39, 1.09, -0.14), (0.03, 0.03, 0.02), 3, seg=7, aneis=4)
    # troféu: 0 ouro · 1 ouro claro · 2 madeira
    c = parte('sala_mu_trofeu')
    _trofeu(c, 0.2, 1.08, -0.3, 0.52)
    # aquário: 0 madeira · 1 água · 2 areia · 3 alga · 4 peixe · 5 peixe claro · 6 preto · 7 ouro
    c = parte('sala_mu_aquario')
    bloco(c, (1.75, 0.2, -0.45), (1.3, 0.4, 0.5), 0, borda=0.03)
    bloco(c, (1.75, 0.84, -0.5), (1.24, 0.86, 0.36), 1, borda=0.03)
    bloco(c, (1.75, 0.46, -0.3), (1.2, 0.1, 0.12), 2, borda=0.02)
    for x in (1.12, 2.38):
        bloco(c, (x, 0.84, -0.45), (0.07, 0.9, 0.46), 7, borda=0.015)
    for y in (0.42, 1.28):
        bloco(c, (1.75, y, -0.45), (1.36, 0.08, 0.5), 7, borda=0.015)
    for x, h in ((1.32, 0.42), (1.42, 0.28), (2.2, 0.5), (2.1, 0.32)):
        tubo(c, [(x, 0.48, -0.26), (x + 0.05, 0.48 + h * 0.5, -0.26), (x - 0.02, 0.48 + h, -0.26)], [0.035, 0.03, 0.01], 3, 7)
    for x, y, e in ((1.6, 0.98, 1), (1.95, 0.74, 0.75)):
        bola(c, (x, y, -0.24), (0.16 * e, 0.1 * e, 0.06), 4, seg=12, aneis=8)
        prisma(c, [(x + 0.12 * e, y), (x + 0.26 * e, y - 0.1 * e), (x + 0.26 * e, y + 0.1 * e)], 0.04, 5, -0.24, 0.008)
        bola(c, (x - 0.09 * e, y + 0.02, -0.18), (0.022, 0.026, 0.015), 6, seg=7, aneis=5)
    for x, y, r in ((1.42, 1.1, 0.03), (1.5, 1.18, 0.02), (1.8, 0.96, 0.025)):
        bola(c, (x, y, -0.25), (r, r, r), 5, seg=8, aneis=5)
    # luneta: 0 latão · 1 latão claro · 2 madeira · 3 vidro
    c = parte('sala_mu_luneta')
    for dx, dz in ((-0.26, 0.1), (0.26, 0.1), (0, -0.24)):
        tubo(c, [(2.95 + dx, 0.02, -0.3 + dz), (2.95, 0.66, -0.3)], [0.03], 2, 7)
    bola(c, (2.95, 0.7, -0.3), (0.08, 0.08, 0.08), 0, seg=10, aneis=6)
    tubo(c, [(2.66, 0.56, -0.24), (3.02, 0.84, -0.3)], [0.07, 0.085], 0, 12)
    tubo(c, [(3.0, 0.82, -0.3), (3.32, 1.07, -0.34)], [0.105, 0.12], 1, 12)
    tubo(c, [(3.3, 1.055, -0.34), (3.35, 1.095, -0.345)], [0.135], 0, 12)
    # quadro do dragão: 0 ouro · 1 céu do quadro · 2 monte · 3 sol
    c = parte('sala_mu_quadro')
    bloco(c, (-0.55, 1.6, -0.9), (0.94, 0.72, 0.08), 0, borda=0.03)
    bloco(c, (-0.55, 1.6, -0.86), (0.78, 0.56, 0.06), 1, borda=0)
    bola(c, (-0.36, 1.72, -0.83), (0.09, 0.09, 0.015), 3, seg=12, aneis=6)
    prisma(c, [(-0.93, 1.33), (-0.18, 1.33), (-0.36, 1.52), (-0.52, 1.42), (-0.72, 1.68)], 0.03, 2, -0.82, 0.0)


def _trofeu(c, x, y, z, e):
    """Taça de campeão com asas e estrela: 0 ouro · 1 ouro claro · 2 madeira."""
    q = lambda a, b, d=0: (x + a * e, y + b * e, z + d * e)
    bloco(c, q(0, -0.84), (0.92 * e, 0.26 * e, 0.6 * e), 2, borda=0.05 * e)
    cone(c, q(0, -0.62), 0.32 * e, 0.24 * e, 0.16 * e, 0, lados=14, borda=0.03 * e, borda_cor=1)
    cone(c, q(0, -0.4), 0.11 * e, 0.12 * e, 0.36 * e, 0, lados=10)
    bola(c, q(0, -0.3), (0.18 * e, 0.09 * e, 0.18 * e), 1, seg=12, aneis=6)
    bola(c, q(0, 0.0), (0.46 * e, 0.34 * e, 0.42 * e), 0, seg=16, aneis=10)
    cone(c, q(0, 0.3), 0.46 * e, 0.6 * e, 0.62 * e, 0, lados=16, borda=0.02 * e)
    cone(c, q(0, 0.64), 0.64 * e, 0.64 * e, 0.12 * e, 1, lados=16, borda=0.03 * e)
    for s in (-1, 1):
        tubo(c, [q(s * 0.52, 0.5), q(s * 0.9, 0.52), q(s * 0.88, 0.14), q(s * 0.42, -0.04)], [0.075 * e], 0, 8, 12)
    pts = []
    for i in range(10):
        r = (0.24 if i % 2 == 0 else 0.11) * e
        a = math.radians(90 + i * 36)
        pts.append((x + math.cos(a) * r, y + 0.28 * e + math.sin(a) * r))
    prisma(c, pts, 0.14 * e, 1, z + 0.55 * e, 0.015 * e)


def colecao():
    """Artes dos cartões de Colecionáveis, relíquias e medalha."""
    def anel(c, x, y, z, r, esp, cor, n=20, ry=None):
        tubo(c, [(x + math.cos(i / n * math.tau) * r, y + math.sin(i / n * math.tau) * (ry or r), z) for i in range(n)], [esp], cor, 8, fechado=True)
    # amuleto: 0 ouro · 1 ouro claro · 2 gema · 3 gema clara
    c = parte('co_amuleto')
    tubo(c, [(-0.6, 0.98, 0), (-0.42, 0.42, 0), (0, 0.18, 0), (0.42, 0.42, 0), (0.6, 0.98, 0)], [0.055], 0, 8, 16)
    cone(c, (0, -0.36, 0), 0.6, 0.6, 0.26, 0, (90, 0, 0), 10, 0.05, 1)
    for i in range(5):
        a = math.radians(90 + i * 72)
        bola(c, (math.cos(a) * 0.6, -0.36 + math.sin(a) * 0.6, 0), (0.13, 0.13, 0.13), 1, seg=9, aneis=6)
    bola(c, (0, -0.36, 0.14), (0.38, 0.42, 0.24), 2, seg=8, aneis=6)
    bola(c, (-0.12, -0.2, 0.34), (0.09, 0.09, 0.05), 3, seg=8, aneis=5)
    # troféu
    _trofeu(parte('co_trofeu'), 0, 0.12, 0, 0.98)
    # globo de estrelas: 0 azul · 1 ouro · 2 ouro claro · 3 estrela · 4 linha · 5 madeira
    c = parte('co_globo')
    bola(c, (0, 0.16, 0), (0.68, 0.68, 0.68), 0, seg=24, aneis=16)
    tubo(c, [(math.cos(a) * 0.84, 0.16 + math.sin(a) * 0.84, 0) for a in (math.radians(-100 + i * 12) for i in range(18))], [0.06], 1, 8)
    cone(c, (0, -0.76, 0), 0.14, 0.1, 0.22, 1, lados=10)
    cone(c, (0, -0.94, 0), 0.52, 0.4, 0.16, 5, lados=16, borda=0.04, borda_cor=2)
    for s in (0.16 + 0.76, 0.16 - 0.76):
        bola(c, (0, s, 0), (0.1, 0.1, 0.1), 2, seg=9, aneis=6)
    pos = [(-0.42, 0.02), (-0.2, 0.42), (0.06, 0.2), (0.34, 0.5), (0.2, -0.16)]
    p3 = [(x, y + 0.1, math.sqrt(max(0.02, 0.7 ** 2 - x * x - (y - 0.06) ** 2))) for x, y in pos]
    for a, b in ((0, 1), (1, 2), (2, 3), (2, 4)):
        tubo(c, [p3[a], tuple((p3[a][k] + p3[b][k]) / 2 * (1.04 if k == 2 else 1) for k in range(3)), p3[b]], [0.026], 4, 6)
    for x, y, z in p3:
        bola(c, (x, y, z), (0.085, 0.085, 0.06), 3, seg=9, aneis=6)
    # medalha: 0 ouro · 1 ouro claro · 2 fita · 3 fita clara
    c = parte('co_medalha')
    for s in (-1, 1):
        q = [(s * 0.04, 0.2), (s * 0.34, 0.2), (s * 0.62, 1.0), (s * 0.2, 1.0)]
        prisma(c, q if s > 0 else q[::-1], 0.1, 2 if s > 0 else 3, -0.1, 0.02)
    cone(c, (0, -0.28, 0), 0.66, 0.66, 0.24, 0, (90, 0, 0), 18, 0.05, 1)
    cone(c, (0, -0.28, 0.1), 0.48, 0.48, 0.14, 1, (90, 0, 0), 18, 0.0)
    pts = [(math.cos(math.radians(90 + i * 36)) * (0.4 if i % 2 == 0 else 0.18), -0.28 + math.sin(math.radians(90 + i * 36)) * (0.4 if i % 2 == 0 else 0.18)) for i in range(10)]
    prisma(c, pts, 0.14, 0, 0.2, 0.03, 1)
    # pena: 0 cor · 1 clara · 2 haste
    c = parte('co_pena')
    for s in (-1, 1):
        q = [(0, -0.6), (s * 0.3, -0.42), (s * 0.24, -0.3), (s * 0.44, -0.12), (s * 0.36, 0.0), (s * 0.46, 0.22), (s * 0.34, 0.5), (s * 0.16, 0.82), (0, 1.0)]
        q = [(x * 0.8 + y * 0.42, y * 0.9 - x * 0.42) for x, y in q]
        prisma(c, q if s > 0 else q[::-1], 0.14, 0 if s > 0 else 1, 0, 0.03)
    tubo(c, [(-0.44, -0.98, 0.06), (-0.1, -0.24, 0.1), (0.36, 0.8, 0.08)], [0.055, 0.045, 0.02], 2, 8, 8)
    # arco de osso: 0 osso · 1 osso claro · 2 corda · 3 ponta · 4 pena
    c = parte('co_arco')
    tubo(c, [(-0.2, 0.98, 0), (0.42, 0.72, 0), (0.62, 0.0, 0), (0.42, -0.72, 0), (-0.2, -0.98, 0)], [0.06, 0.12, 0.13, 0.12, 0.06], 0, 9, 18)
    for y in (0.62, 0.0, -0.62):
        bola(c, (0.62 - abs(y) * 0.28, y, 0), (0.18, 0.12, 0.17), 1, seg=10, aneis=6)
    tubo(c, [(-0.2, 0.96, 0), (-0.42, 0, 0), (-0.2, -0.96, 0)], [0.026], 2, 6)
    tubo(c, [(-0.72, 0, 0.1), (0.78, 0, 0.1)], [0.05], 1, 8)
    prisma(c, [(0.72, -0.2), (1.08, 0), (0.72, 0.2)], 0.12, 3, 0.1, 0.03)
    for s in (-1, 1):
        q = [(-0.72, 0), (-0.44, 0), (-0.62, s * 0.24), (-0.92, s * 0.24)]
        prisma(c, q[::-1] if s > 0 else q, 0.06, 4, 0.1, 0.01)
    # manopla: 0 aço · 1 aço claro · 2 ouro · 3 gema
    c = parte('co_manopla')
    cone(c, (0, -0.6, 0), 0.6, 0.4, 0.62, 0, lados=14, borda=0.04, borda_cor=1)
    cone(c, (0, -0.86, 0), 0.64, 0.62, 0.13, 2, lados=14, borda=0.03)
    cone(c, (0, -0.3, 0), 0.43, 0.43, 0.12, 2, lados=14, borda=0.03)
    bloco(c, (0, 0.06, 0), (0.86, 0.66, 0.42), 0, borda=0.12, borda_cor=1)
    for i, alto in enumerate((0.44, 0.58, 0.56, 0.4)):
        x = -0.33 + i * 0.22
        for k in range(2):
            bloco(c, (x * 1.04, 0.44 + k * alto * 0.52, 0.02), (0.19, alto * 0.54, 0.24), 1 if k else 0, borda=0.05)
    bloco(c, (-0.56, 0.16, 0.08), (0.2, 0.5, 0.24), 1, (0, 0, 28), borda=0.06)
    cristal(c, (0, -0.16, 0.2), 0.4, 0.16, (3, 3, 3))
    # presa: 0 marfim · 1 claro · 2 ouro · 3 sangue
    c = parte('co_presa')
    tubo(c, [(0.1, 0.5, 0), (0.16, 0.1, 0), (0.06, -0.42, 0), (-0.26, -0.96, 0)], [0.4, 0.36, 0.22, 0.02], 0, 14, 12)
    cone(c, (0.1, 0.56, 0), 0.46, 0.46, 0.28, 2, (0, 0, 4), 14, 0.05)
    anel(c, 0.1, 0.86, 0, 0.17, 0.055, 2, 12)
    bola(c, (-0.02, 0.1, 0.32), (0.07, 0.24, 0.05), 1, (0, 0, -6), 8, 6)
    bola(c, (-0.28, -0.98, 0.02), (0.1, 0.13, 0.1), 3, seg=8, aneis=6)
    # escama: 0 azul · 1 claro · 2 escuro
    c = parte('co_escama')
    for x, y, z, cor in ((-0.46, 0.36, -0.12, 2), (0.46, 0.36, -0.12, 2), (0, 0.42, 0, 0), (-0.44, -0.12, 0.08, 0), (0.44, -0.12, 0.08, 0), (0, -0.2, 0.2, 1)):
        q = [(-0.36, 0.34), (-0.38, -0.05), (-0.2, -0.38), (0, -0.58), (0.2, -0.38), (0.38, -0.05), (0.36, 0.34), (0, 0.5)]
        prisma(c, [(x + a, y + b) for a, b in q], 0.16, cor, z, 0.06, 1)
    # concha com pérola: 0 concha · 1 clara · 2 pérola · 3 brilho
    c = parte('co_perola')
    for i in range(7):
        a = math.radians(-60 + i * 20)
        bola(c, (math.sin(a) * 0.5, 0.16 + math.cos(a) * 0.36, -0.2), (0.17, 0.52, 0.12), i % 2, (0, 0, -math.degrees(a)), 10, 8)
        bola(c, (math.sin(a) * 0.52, -0.56, 0.12 + math.cos(a) * 0.3), (0.17, 0.16, 0.4), i % 2, (0, math.degrees(a), 0), 10, 6)
    bola(c, (0, -0.2, 0.3), (0.36, 0.36, 0.36), 2, seg=18, aneis=12)
    bola(c, (-0.12, -0.04, 0.6), (0.09, 0.08, 0.05), 3, seg=8, aneis=5)
    # lágrima: 0 cristal · 1 claro · 2 escuro
    c = parte('co_lagrima')
    bola(c, (0, -0.34, 0), (0.6, 0.58, 0.48), 0, seg=10, aneis=8)
    cone(c, (0, 0.38, 0), 0.52, 0.0, 1.16, 0, lados=10)
    bola(c, (-0.22, -0.2, 0.36), (0.12, 0.2, 0.08), 1, (0, 0, -14), 8, 6)
    bola(c, (0.24, -0.6, 0.3), (0.16, 0.1, 0.08), 2, (0, 0, 24), 8, 5)
    # búzio: 0 concha · 1 faixa · 2 boca
    c = parte('co_buzio')
    for i in range(7):
        k = i / 6
        bola(c, (-0.62 + k * 0.86, 0.62 - k * 0.72, 0), (0.13 + k * 0.43, 0.13 + k * 0.43, 0.13 + k * 0.36), i % 2, seg=14, aneis=9)
    tubo(c, [(0.3, -0.2, 0.2), (0.1, -0.62, 0.16), (-0.1, -0.98, 0.06)], [0.42, 0.26, 0.05], 0, 12, 8)
    bola(c, (0.32, -0.32, 0.44), (0.17, 0.4, 0.14), 2, (0, 0, -22), 12, 8)
    # chifre de guerra: 0 chifre · 1 claro · 2 ouro · 3 cordão
    c = parte('co_chifre')
    tubo(c, [(0.62, 0.62, 0.1), (0.56, 0.0, 0.06), (0.16, -0.5, 0), (-0.42, -0.62, 0), (-0.9, -0.36, 0)], [0.4, 0.33, 0.25, 0.15, 0.07], 0, 14, 18)
    tubo(c, [(0.62, 0.56, 0.1), (0.625, 0.74, 0.11)], [0.45, 0.47], 2, 16)
    tubo(c, [(0.63, 0.735, 0.11), (0.63, 0.75, 0.11)], [0.33, 0.33], 3, 14)
    tubo(c, [(0.24, -0.43, 0), (0.08, -0.55, 0)], [0.31, 0.29], 2, 14)
    bola(c, (-0.92, -0.34, 0), (0.12, 0.11, 0.11), 2, seg=9, aneis=6)
    tubo(c, [(0.16, -0.3, 0.1), (-0.2, 0.5, 0.05), (-0.72, 0.22, 0), (-0.84, -0.3, 0)], [0.035], 3, 7, 16)
    # cadeado: 0 aço · 1 claro · 2 escuro
    c = parte('co_cadeado')
    tubo(c, [(-0.38, -0.1, 0), (-0.38, 0.42, 0), (0, 0.78, 0), (0.38, 0.42, 0), (0.38, -0.1, 0)], [0.11], 1, 9, 16)
    bloco(c, (0, -0.36, 0), (1.2, 0.94, 0.5), 0, borda=0.12, borda_cor=1)
    bola(c, (0, -0.26, 0.26), (0.15, 0.15, 0.05), 2, seg=12, aneis=6)
    bloco(c, (0, -0.5, 0.26), (0.13, 0.32, 0.06), 2, borda=0.02)


def _arvore_runica(c, x, y, z, e):
    """Árvore Rúnica de pedra com esferas: 0 pedra · 1 pedra clara · 2 a 6 esferas · 7 brilho · 8 ouro."""
    q = lambda a, b, d=0: (x + a * e, y + b * e, z + d * e)
    cone(c, q(0, -0.92), 0.62 * e, 0.5 * e, 0.16 * e, 1, lados=14, borda=0.03 * e)
    cone(c, q(0, -0.8), 0.46 * e, 0.4 * e, 0.12 * e, 8, lados=14, borda=0.02 * e)
    tubo(c, [q(0.02, -0.78), q(-0.05, -0.4), q(0.03, -0.06), q(0, 0.3)], [0.2 * e, 0.14 * e, 0.12 * e, 0.09 * e], 0, 9, 10)
    for s in (-1, 1):
        tubo(c, [q(s * 0.06, -0.72), q(s * 0.26, -0.8)], [0.1 * e, 0.03 * e], 0, 7)
    pontas = [(-0.72, 0.16, 2), (-0.42, 0.62, 3), (0.02, 0.8, 4), (0.46, 0.6, 5), (0.74, 0.12, 6)]
    for i, (a, b, cor) in enumerate(pontas):
        base = -0.24 if i in (0, 4) else 0.02
        tubo(c, [q(0, base), q(a * 0.55, base + (b - base) * 0.35), q(a, b)], [0.1 * e, 0.07 * e, 0.045 * e], 0 if i % 2 else 1, 8, 8)
        bola(c, q(a, b, 0.04), (0.2 * e, 0.2 * e, 0.2 * e), cor, seg=14, aneis=9)
        bola(c, q(a - 0.07, b + 0.08, 0.2), (0.055 * e, 0.055 * e, 0.03 * e), 7, seg=7, aneis=5)


def sala_despertar():
    """Sala do alto do Despertar: câmara das runas, com o cristal no altar, os monólitos e a Árvore Rúnica."""
    # parede: 0 roxo · 1 pedra clara · 2 pilar · 3 ouro · 4 nicho escuro
    c = parte('sala_aw_parede')
    bloco(c, (0, 1.5, -1.0), (12, 4.4, 0.1), 0, borda=0)
    for y in range(6):
        for k in range(9):
            if (y * 3 + k * 5) % 4 == 0:
                bloco(c, (-5.6 + k * 1.3 + (y % 2) * 0.6, 0.35 + y * 0.42, -0.95), (0.7, 0.3, 0.05), 1, borda=0.04)
    for x in (-3.4, -1.75, 2.0, 3.7):
        cone(c, (x, 1.35, -0.86), 0.2, 0.17, 2.8, 2, lados=10, borda=0.0)
        bloco(c, (x, 0.12, -0.8), (0.56, 0.24, 0.46), 2, borda=0.04)
        bloco(c, (x, 0.3, -0.8), (0.48, 0.09, 0.42), 3, borda=0.02)
        bloco(c, (x, 2.3, -0.8), (0.5, 0.1, 0.42), 3, borda=0.02)
    # janela grande atrás do cristal: 0 ouro · 1 céu · 2 estrela · 3 lua
    c = parte('sala_aw_janela')
    jan = [(-0.62, 0.55), (0.98, 0.55), (0.98, 1.4)] + [(0.18 + math.cos(math.radians(a)) * 0.8, 1.4 + math.sin(math.radians(a)) * 0.78) for a in range(15, 180, 15)] + [(-0.62, 1.4)]
    prisma(c, jan, 0.06, 1, -0.93, 0.0)
    tubo(c, [(x, y, -0.86) for x, y in jan], [0.06], 0, 8, fechado=True)
    for x, y, r in ((-0.36, 1.5, 0.04), (0.72, 1.62, 0.045), (-0.42, 0.98, 0.03), (0.78, 1.05, 0.035), (-0.08, 1.92, 0.035), (0.5, 1.95, 0.03)):
        prisma(c, [(x + math.cos(math.radians(90 + i * 45)) * (r * 1.6 if i % 2 == 0 else r * 0.6), y + math.sin(math.radians(90 + i * 45)) * (r * 1.6 if i % 2 == 0 else r * 0.6)) for i in range(8)], 0.02, 2, -0.86, 0.0)
    # chão: 0 laje · 1 laje clara · 2 runa acesa
    c = parte('sala_aw_chao')
    for i in range(5):
        for k in range(9):
            bloco(c, (-6 + k * 1.45 + (i % 2) * 0.7, -0.06, -0.8 + i * 0.42), (1.41, 0.12, 0.4), (i * 2 + k) % 2, borda=0.03, borda_cor=1)
    for rx, rz, g in ((1.25, 0.6, 0.028), (1.02, 0.47, 0.018)):
        tubo(c, [(0.18 + math.cos(i / 32 * math.tau) * rx, 0.02, -0.1 + math.sin(i / 32 * math.tau) * rz) for i in range(32)], [g], 2, 6, fechado=True)
    # altar: 0 pedra · 1 clara · 2 ouro
    c = parte('sala_aw_altar')
    cone(c, (0.18, 0.09, -0.25), 0.66, 0.6, 0.18, 0, lados=14, borda=0.03, borda_cor=1)
    cone(c, (0.18, 0.26, -0.25), 0.46, 0.4, 0.18, 1, lados=14, borda=0.03)
    cone(c, (0.18, 0.38, -0.25), 0.36, 0.3, 0.07, 2, lados=14, borda=0.02)
    # cristal: 0 a 2 cristal · 3 ouro · 4 luz
    c = parte('sala_aw_cristal')
    cristal(c, (0.18, 0.44, -0.25), 0.98, 0.25, (0, 1, 2), (0, 12, 0))
    for s in (-1, 1):
        cristal(c, (0.18 + s * 0.3, 0.42, -0.15), 0.4, 0.09, (0, 1, 2), (0, 0, s * -24))
    tubo(c, [(0.18 + math.cos(i / 28 * math.tau) * 0.46, 0.86 + math.cos(i / 28 * math.tau) * 0.13, -0.25 + math.sin(i / 28 * math.tau) * 0.42) for i in range(28)], [0.035], 3, 8, fechado=True)
    # monólitos: 0 pedra · 1 clara · 2 runa
    c = parte('sala_aw_monolito')
    for x, h, k in ((-1.12, 1.25, 0), (1.42, 1.05, 1)):
        prisma(c, [(x - 0.26, 0), (x + 0.26, 0), (x + 0.22, h - 0.14), (x + 0.04, h), (x - 0.2, h - 0.08)], 0.26, 0, -0.35, 0.05, 1)
        t = [(x - 0.06, h * 0.26, -0.18), (x - 0.06, h * 0.76, -0.18)]
        tubo(c, t, [0.028], 2, 6)
        tubo(c, [(x - 0.06, h * 0.74, -0.18), (x + 0.1, h * 0.62, -0.18), (x - 0.06, h * 0.5, -0.18)] if k else [(x - 0.06, h * 0.72, -0.18), (x + 0.11, h * 0.6, -0.18)], [0.028], 2, 6)
        tubo(c, [(x - 0.06, h * 0.5, -0.18), (x + 0.11, h * (0.28 if k else 0.4), -0.18)], [0.028], 2, 6)
    # Árvore Rúnica em pedra
    _arvore_runica(parte('sala_aw_arvore'), 2.78, 0.86, -0.3, 0.86)


def despertar():
    """Artes dos cartões da aba Despertar: o cristal, a árvore e os seis desafios."""
    # despertar: 0 a 2 cristal · 3 ouro · 4 ouro claro · 5 pedra
    c = parte('aw_despertar')
    cristal(c, (0, -0.62, 0), 1.6, 0.42, (0, 1, 2), (0, 14, 0))
    for s in (-1, 1):
        cristal(c, (s * 0.5, -0.5, 0.1), 0.62, 0.15, (0, 1, 2), (0, 0, -s * 24))
    tubo(c, [(math.cos(i / 28 * math.tau) * 0.78, 0.06 + math.cos(i / 28 * math.tau) * 0.16, math.sin(i / 28 * math.tau) * 0.5) for i in range(28)], [0.07], 3, 9, fechado=True)
    cone(c, (0, -0.92, 0), 0.68, 0.56, 0.2, 5, lados=14, borda=0.04)
    cone(c, (0, -0.76, 0), 0.46, 0.36, 0.14, 4, lados=14, borda=0.03)
    # árvore
    _arvore_runica(parte('aw_arvore'), 0, -0.02, 0, 1.0)
    # silêncio, livro de feitiços acorrentado: 0 capa · 1 capa clara · 2 folhas · 3 corrente · 4 cadeado · 5 escuro
    c = parte('aw_silencio')
    bloco(c, (0.03, 0, 0), (1.26, 1.56, 0.3), 2, borda=0.03)
    for z in (-0.2, 0.2):
        bloco(c, (0, 0, z), (1.4, 1.7, 0.12), 0, borda=0.05, borda_cor=1)
    bloco(c, (-0.68, 0, 0), (0.14, 1.7, 0.5), 1, borda=0.05)
    for s in (-1, 1):
        n = 9
        for i in range(n):
            k = -1 + 2 * i / (n - 1)
            x, y, g = k * 0.78, s * k * 0.82, math.atan2(s * 0.82, 0.78)
            w = 0.05 if i % 2 else 0.1
            tubo(c, [(x + math.cos(t) * 0.15 * math.cos(g) - math.sin(t) * w * math.sin(g), y + math.cos(t) * 0.15 * math.sin(g) + math.sin(t) * w * math.cos(g), 0.36 + (0.03 if i % 2 else 0)) for t in (j / 10 * math.tau for j in range(10))], [0.038], 3, 6, fechado=True)
    tubo(c, [(-0.17, 0.06, 0.48), (-0.17, 0.28, 0.48), (0, 0.4, 0.48), (0.17, 0.28, 0.48), (0.17, 0.06, 0.48)], [0.055], 3, 8, 12)
    bloco(c, (0, -0.1, 0.48), (0.56, 0.46, 0.22), 4, borda=0.06)
    bola(c, (0, -0.06, 0.6), (0.07, 0.07, 0.03), 5, seg=9, aneis=5)
    bloco(c, (0, -0.18, 0.6), (0.06, 0.16, 0.04), 5, borda=0.01)
    # mãos atadas: 0 pele · 1 pele sombra · 2 manga · 3 ouro · 4 corda · 5 corda escura
    c = parte('aw_maos')
    cone(c, (0, -0.86, 0), 0.5, 0.42, 0.36, 2, lados=14, borda=0.04)
    cone(c, (0, -0.68, 0), 0.48, 0.48, 0.1, 3, lados=14, borda=0.03)
    cone(c, (0, -0.42, 0), 0.3, 0.34, 0.5, 0, lados=12)
    bola(c, (0, 0.02, 0), (0.46, 0.44, 0.26), 0, seg=16, aneis=10)
    for x, h, g in ((-0.33, 0.74, 9), (-0.12, 0.92, 3), (0.11, 0.9, -3), (0.33, 0.7, -10)):
        tubo(c, [(x, 0.18, 0), (x * 1.18, h, 0.02)], [0.125, 0.11], 0, 10)
        bola(c, (x * 1.18, h, 0.02), (0.112, 0.112, 0.112), 0, seg=10, aneis=7)
    tubo(c, [(-0.3, -0.16, 0.06), (-0.62, 0.08, 0.1), (-0.7, 0.32, 0.1)], [0.15, 0.13, 0.1], 0, 10, 8)
    bola(c, (-0.7, 0.33, 0.1), (0.1, 0.1, 0.1), 0, seg=9, aneis=6)
    for i, y in enumerate((-0.5, -0.34, -0.18)):
        tubo(c, [(math.cos(k / 18 * math.tau) * (0.4 + i * 0.04), y + math.cos(k / 18 * math.tau) * 0.05, math.sin(k / 18 * math.tau) * 0.38) for k in range(18)], [0.085], 4 if i % 2 == 0 else 5, 8, fechado=True)
    bola(c, (0.12, -0.34, 0.42), (0.17, 0.15, 0.12), 4, seg=10, aneis=7)
    for s in (-1, 1):
        tubo(c, [(0.12, -0.36, 0.44), (0.12 + s * 0.16, -0.58, 0.46), (0.12 + s * 0.22, -0.84, 0.44)], [0.06, 0.055, 0.05], 5 if s > 0 else 4, 7, 8)
    # poucos amigos: 0 amigo · 1 amigo claro · 2 branco · 3 preto · 4 vazio · 5 vazio claro · 6 bochecha
    c = parte('aw_poucos')
    def amigo(x, y, z, e, cor, claro, vivo):
        bola(c, (x, y, z), (0.52 * e, 0.56 * e, 0.44 * e), cor, seg=18, aneis=12)
        bola(c, (x, y - 0.16 * e, z + 0.2 * e), (0.34 * e, 0.34 * e, 0.28 * e), claro, seg=14, aneis=8)
        for s in (-1, 1):
            cone(c, (x + s * 0.32 * e, y + 0.52 * e, z), 0.17 * e, 0.0, 0.42 * e, cor, (0, 0, -s * 16), 8)
            bola(c, (x + s * 0.24 * e, y - 0.52 * e, z + 0.14 * e), (0.17 * e, 0.1 * e, 0.2 * e), claro, seg=10, aneis=6)
            if vivo:
                bola(c, (x + s * 0.19 * e, y + 0.13 * e, z + 0.38 * e), (0.13 * e, 0.15 * e, 0.07 * e), 2, seg=12, aneis=8)
                bola(c, (x + s * 0.17 * e, y + 0.12 * e, z + 0.45 * e), (0.065 * e, 0.085 * e, 0.03 * e), 3, seg=10, aneis=6)
                bola(c, (x + s * 0.35 * e, y - 0.06 * e, z + 0.33 * e), (0.08 * e, 0.05 * e, 0.04 * e), 6, seg=8, aneis=5)
        if vivo:
            sorriso(c, (x, y - 0.04 * e, z + 0.47 * e), 0.16 * e, 3, 0.03, 0.022)
    amigo(-0.62, 0.24, -0.5, 0.74, 4, 5, False)
    amigo(0.66, 0.24, -0.5, 0.74, 4, 5, False)
    amigo(0, -0.2, 0.2, 1.12, 0, 1, True)
    # muralha de vidro: 0 vidro · 1 vidro claro · 2 ouro · 3 trinca · 4 vidro fundo
    c = parte('aw_vidro')
    esc = [(0, -0.98), (0.46, -0.64), (0.74, -0.16), (0.78, 0.66), (0.4, 0.74), (0, 0.94), (-0.4, 0.74), (-0.78, 0.66), (-0.74, -0.16), (-0.46, -0.64)]
    prisma(c, esc, 0.2, 2, -0.04, 0.05)
    prisma(c, [(x * 0.82, y * 0.82) for x, y in esc], 0.22, 0, 0.06, 0.04, 1)
    prisma(c, [(x * 0.82, y * 0.82) for x, y in ((0, 0.94), (-0.4, 0.74), (-0.78, 0.66), (-0.74, -0.16), (-0.46, -0.64), (-0.1, 0.0))], 0.05, 1, 0.2, 0.0)
    for t in ([(0.12, 0.72), (-0.06, 0.34), (0.16, 0.12), (-0.06, -0.18), (0.08, -0.7)], [(0.16, 0.12), (0.42, 0.24), (0.56, 0.14)], [(-0.06, 0.34), (-0.36, 0.26), (-0.52, 0.4)], [(-0.06, -0.18), (-0.32, -0.28)]):
        for a, b in zip(t, t[1:]):
            tubo(c, [(*a, 0.24), (*b, 0.24)], [0.036], 3, 6)
    for x, y, g in ((0.86, -0.62, 20), (-0.84, -0.72, -30), (0.62, -0.94, 60)):
        prisma(c, [(x - 0.12, y - 0.08), (x + 0.13, y - 0.04), (x + 0.02, y + 0.15)], 0.08, 1, 0.12, 0.01)
    # horda furiosa: 0 vermelho · 1 claro · 2 chifre · 3 olho · 4 preto · 5 presa · 6 fogo
    c = parte('aw_furia')
    bola(c, (0, -0.1, 0), (0.74, 0.66, 0.56), 0, seg=18, aneis=12)
    bola(c, (0, -0.42, 0.14), (0.54, 0.38, 0.46), 1, seg=16, aneis=9)
    for s in (-1, 1):
        tubo(c, [(s * 0.46, 0.26, 0), (s * 0.84, 0.42, 0), (s * 0.94, 0.78, 0.02), (s * 0.74, 1.02, 0.04)], [0.19, 0.16, 0.1, 0.015], 2, 10, 12)
        prisma(c, [(s * 0.66, -0.02), (s * 1.02, 0.12), (s * 0.7, 0.2)][::s], 0.12, 0, 0, 0.02)
        bola(c, (s * 0.27, 0.02, 0.5), (0.18, 0.14, 0.08), 3, (0, 0, s * 18), 12, 8)
        bola(c, (s * 0.23, 0.0, 0.58), (0.055, 0.075, 0.03), 4, seg=9, aneis=6)
        tubo(c, [(s * 0.08, 0.1, 0.6), (s * 0.3, 0.2, 0.56), (s * 0.5, 0.3, 0.44)], [0.07, 0.075, 0.05], 4, 8)
        cone(c, (s * 0.2, -0.33, 0.6), 0.07, 0.0, 0.2, 5, lados=8)
    bola(c, (0, -0.42, 0.5), (0.34, 0.11, 0.12), 4, seg=14, aneis=8)
    for s in (-1, 1):
        cone(c, (s * 0.2, -0.36, 0.62), 0.075, 0.0, 0.24, 5, lados=8)
    for x, h in ((-0.2, 0.5), (0.02, 0.72), (0.22, 0.46)):
        chama(c, (x, 0.42, 0.02), h, 0.2, 6)
    # noite sem fim: 0 lua · 1 lua sombra · 2 estrela · 3 nuvem · 4 nuvem clara
    c = parte('aw_noite')
    fora = [(math.cos(math.radians(a)) * 0.86 - 0.04, math.sin(math.radians(a)) * 0.86 + 0.08) for a in range(52, 330, 12)]
    dentro = [(math.cos(math.radians(a)) * 0.68 + 0.3, math.sin(math.radians(a)) * 0.68 + 0.18) for a in range(302, 66, -12)]
    prisma(c, fora + dentro, 0.3, 0, 0, 0.05, 1)
    for x, y, r in ((-0.52, 0.12, 0.1), (-0.36, -0.36, 0.08), (-0.38, 0.5, 0.06)):
        bola(c, (x, y, 0.16), (r, r, 0.03), 1, seg=10, aneis=5)
    for x, y, r in ((0.42, 0.38, 0.32), (0.84, 0.78, 0.18), (0.8, 0.0, 0.15)):
        prisma(c, [(x + math.cos(math.radians(90 + i * 36)) * (r if i % 2 == 0 else r * 0.46), y + math.sin(math.radians(90 + i * 36)) * (r if i % 2 == 0 else r * 0.46)) for i in range(10)], 0.14, 2, 0.1, 0.02)
    for x, y, r in ((-0.1, -0.76, 0.24), (0.22, -0.64, 0.32), (0.58, -0.72, 0.26), (0.84, -0.8, 0.16)):
        bola(c, (x, y, 0.3), (r, r * 0.86, r * 0.7), 3, seg=14, aneis=9)
        bola(c, (x - r * 0.2, y + r * 0.3, 0.3 + r * 0.32), (r * 0.6, r * 0.42, r * 0.36), 4, seg=10, aneis=6)


def raposa():
    """Mascote: a raposa e o ovo. As peças giram nos mesmos pontos de antes (cabeça, patas e caudas soltas), por isso os acessórios continuam servindo."""
    # corpo: 0 pelo · 1 creme · 2 pelo claro
    c = parte('pet_corpo')
    bola(c, (0, 0.63, -0.04), (0.31, 0.3, 0.47), 0, seg=18, aneis=12)
    bola(c, (0, 0.8, 0.27), (0.21, 0.24, 0.2), 0, (-20, 0, 0), 14, 9)
    for s in (-1, 1):
        bola(c, (s * 0.17, 0.55, -0.27), (0.17, 0.22, 0.23), 0, (0, 0, s * 8), 12, 8)
        bola(c, (s * 0.17, 0.55, 0.24), (0.12, 0.17, 0.14), 0, seg=10, aneis=7)
    bola(c, (0, 0.44, 0.0), (0.2, 0.13, 0.36), 1, seg=12, aneis=7)
    # peito fofo, sem contorno em cada tufo: 0 creme · 1 sombra
    c = parte('pet_peito')
    bola(c, (0, 0.74, 0.3), (0.185, 0.2, 0.2), 0, (-16, 0, 0), 16, 10)
    for x, y, z, r in ((-0.09, 0.6, 0.38, 0.09), (0.09, 0.6, 0.38, 0.09), (0, 0.55, 0.38, 0.09)):
        bola(c, (x, y, z), (r, r * 1.3, r * 0.8), 0, (0, 0, x * 160), 10, 7)
    # cabeça (gira no próprio centro): 0 pelo · 1 creme · 2 escuro · 3 olho · 4 brilho · 5 pelo claro
    c = parte('pet_cabeca')
    bola(c, (0, 0, 0), (0.41, 0.33, 0.34), 0, seg=22, aneis=14)
    for s in (-1, 1):
        cone(c, (s * 0.42, -0.1, 0.02), 0.13, 0.0, 0.24, 0, (0, 0, -s * 104), 9)
        prisma(c, [(s * 0.07, 0.22), (s * 0.38, 0.13), (s * 0.35, 0.66)][::s], 0.14, 0, -0.03, 0.03)
    bola(c, (0, -0.1, 0.32), (0.145, 0.1, 0.18), 1, seg=16, aneis=10)
    for x, g in ((-0.05, 16), (0.02, -4), (0.08, -20)):
        cone(c, (x, 0.36, 0.03), 0.05, 0.0, 0.18, 0, (12, 0, g), 7)
    # rosto, sem contorno em cada peça: mesmas cores da cabeça; o segundo é o de olhos fechados, da raposa deitada
    for nome, dorme in (('pet_rosto', False), ('pet_rosto_dorme', True)):
        c = parte(nome)
        for s in (-1, 1):
            bola(c, (s * 0.2, -0.125, 0.155), (0.2, 0.135, 0.18), 1, (0, 0, s * 12), 16, 10)
            prisma(c, [(s * 0.14, 0.25), (s * 0.31, 0.2), (s * 0.31, 0.5)][::s], 0.04, 1, 0.062, 0.006)
            prisma(c, [(s * 0.262, 0.485), (s * 0.368, 0.45), (s * 0.354, 0.672)][::s], 0.156, 2, -0.03, 0.02)
            if dorme:
                tubo(c, [(s * x, y, 0.35 * math.sqrt(1 - (x / 0.41) ** 2 - (y / 0.33) ** 2) + 0.004) for x, y in ((0.085, 0.045), (0.13, 0.0), (0.185, -0.012), (0.24, 0.006), (0.285, 0.056))], [0.016, 0.026, 0.028, 0.026, 0.016], 3, 8, 12)
            else:
                bola(c, (s * 0.175, 0.02, 0.3), (0.088, 0.118, 0.045), 3, (0, s * 24, 0), 16, 11)
                bola(c, (s * 0.152, 0.066, 0.348), (0.036, 0.043, 0.014), 4, seg=10, aneis=7)
                bola(c, (s * 0.2, -0.03, 0.337), (0.017, 0.02, 0.01), 4, seg=8, aneis=5)
            bola(c, (s * 0.165, 0.185, 0.27), (0.06, 0.024, 0.03), 5, (0, s * 24, s * 14), 9, 6)
        bola(c, (0, -0.045, 0.49), (0.066, 0.05, 0.045), 2, seg=12, aneis=8)
        sorriso(c, (0, -0.15, 0.465), 0.075, 2, 0.02, 0.014)
    # pata (gira em cima): 0 pelo · 1 meia
    c = parte('pet_pata')
    tubo(c, [(0, 0.04, 0), (0, -0.2, 0)], [0.1, 0.075], 0, 10)
    tubo(c, [(0, -0.16, 0), (0, -0.36, 0.005)], [0.082, 0.07], 1, 10)
    bola(c, (0, -0.375, 0.035), (0.088, 0.065, 0.115), 1, seg=11, aneis=7)
    # cauda (nasce na origem, para trás): 0 pelo · 1 ponta
    c = parte('pet_cauda')
    tubo(c, [(0, 0, 0.02), (0, 0.0, -0.22), (0, 0.05, -0.46), (0, 0.13, -0.66)], [0.06, 0.14, 0.2, 0.175], 0, 12, 10)
    tubo(c, [(0, 0.115, -0.62), (0, 0.17, -0.74), (0, 0.27, -0.87), (0, 0.4, -0.94)], [0.18, 0.165, 0.1, 0.008], 1, 12, 8)
    # runas acesas da Raposa Rúnica em diante: uma cor só (corpo e testa)
    c = parte('pet_runas')
    for s in (-1, 1):
        cristal(c, (s * 0.29, 0.6, -0.12), 0.2, 0.06, (0, 0, 0))
        for z, y in ((-0.3, 0.7), (0.06, 0.74)):
            bola(c, (s * 0.27, y, z), (0.05, 0.045, 0.045), 0, seg=8, aneis=6)
    c = parte('pet_testa')
    cristal(c, (0, 0.12, 0.3), 0.18, 0.055, (0, 0, 0), (-18, 0, 0))
    # ovo: 0 casca · 1 faixa clara · 2 runa acesa
    def casca(x, y, z):
        k = 1 - 0.17 * max(0, y) - 0.05 * y
        return x * k, y, z * k
    def pele(a, y, fora=0.0):
        t = (y - 0.55) / 0.55
        r = 0.42 * math.sqrt(max(0, 1 - t * t)) * (1 - 0.17 * max(0, t) - 0.05 * t) + fora
        return math.sin(a) * r, y, math.cos(a) * r
    c = parte('pet_ovo')
    bola(c, (0, 0.55, 0), (0.42, 0.55, 0.42), 0, seg=24, aneis=16, forma=casca)
    c = parte('pet_ovo_runas')
    for y in (0.27, 0.8):
        tubo(c, [pele(i / 24 * math.tau, y + (0.035 if i % 2 else -0.035), 0.004) for i in range(24)], [0.024], 1, 7, fechado=True)
    for i in range(6):
        a = i / 6 * math.tau + 0.1
        for q in ([(-0.02, -0.13), (-0.02, 0.13)], [(-0.02, 0.12), (0.2, 0.05)], [(-0.02, 0.02), (0.2, -0.05)] if i % 2 else [(0.2, 0.05), (-0.02, -0.02), (0.2, -0.13)]):
            tubo(c, [pele(a + x, 0.53 + y, 0.006) for x, y in q], [0.022], 2, 6)


def raposa_deitada():
    """A raposa enrolada na almofada, no alto da aba Mascote. A cabeça é a mesma da raposa em pé (com os olhos fechados)."""
    # corpo: 0 pelo · 1 creme · 2 pelo claro · 3 meia
    c = parte('pet_deita_corpo')
    bola(c, (0.12, 0.31, -0.14), (0.62, 0.32, 0.36), 0, (0, 0, -3), 20, 12)
    bola(c, (-0.36, 0.33, -0.02), (0.29, 0.29, 0.3), 0, seg=14, aneis=9)
    bola(c, (0.5, 0.29, 0.1), (0.36, 0.31, 0.34), 0, seg=16, aneis=10)
    bola(c, (-0.38, 0.22, 0.2), (0.27, 0.2, 0.2), 1, seg=14, aneis=9)
    for pts in ([(-0.5, 0.16, 0.2), (-0.72, 0.1, 0.4), (-0.8, 0.075, 0.58)], [(-0.28, 0.14, 0.24), (-0.2, 0.09, 0.46), (-0.16, 0.075, 0.62)]):
        tubo(c, pts, [0.1, 0.09, 0.08], 0, 10)
        x, y, z = pts[-1]
        bola(c, (x, y + 0.01, z), (0.1, 0.08, 0.13), 3, (0, -14 if x < -0.5 else 8, 0), 12, 8)
    # cauda enrolada na frente do corpo: 0 pelo · 1 ponta
    c = parte('pet_deita_cauda')
    tubo(c, [(0.74, 0.3, -0.06), (0.98, 0.24, 0.16), (0.88, 0.2, 0.46), (0.56, 0.2, 0.6), (0.3, 0.21, 0.62)], [0.08, 0.17, 0.21, 0.205, 0.165], 0, 12, 16)
    tubo(c, [(0.35, 0.21, 0.62), (0.2, 0.215, 0.63), (0.06, 0.25, 0.65), (-0.06, 0.33, 0.66)], [0.212, 0.18, 0.1, 0.008], 1, 12, 8)
    # caudas do leque, atrás do corpo (nascem na origem e sobem): 0 pelo · 1 ponta
    c = parte('pet_deita_leque')
    tubo(c, [(0, 0, 0), (0.05, 0.22, 0), (0.06, 0.46, 0), (0.0, 0.68, 0)], [0.06, 0.13, 0.18, 0.145], 0, 12, 10)
    tubo(c, [(0.015, 0.63, 0), (-0.02, 0.76, 0), (-0.1, 0.9, 0), (-0.22, 0.98, 0)], [0.185, 0.16, 0.09, 0.008], 1, 12, 8)
    # runas acesas no lombo
    c = parte('pet_deita_runas')
    for az, el, comp in ((-22, 42, 0.17), (14, 38, 0.21), (46, 44, 0.17)):
        pt, m = na_pele((0.12, 0.31, -0.14), (0.62, 0.32, 0.36), az, el, 0.97)
        cristal(c, pt - (m @ Vector((0, comp / 2, 0))), comp, 0.05, (0, 0, 0), m)


def carinho():
    """Coração liso do botão de carinho: 0 vermelho · 1 claro."""
    c = parte('ic_carinho')
    pts = []
    for i in range(36):
        t = i / 36 * math.tau
        pts.append((-math.sin(t) ** 3 * 0.92, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17 * 0.92 + 0.08))
    prisma(c, pts, 0.42, 0, 0, 0.1)
    bola(c, (-0.42, 0.42, 0.22), (0.17, 0.12, 0.05), 1, (0, 0, 32), 12, 7)


def sala_mascote():
    """Sala do alto do Mascote: a toca da raposa, com almofada, tigela, novelo, arranhador e lanterna."""
    # parede: 0 tábua · 1 tábua clara · 2 viga · 3 ouro
    c = parte('sala_pe_parede')
    bloco(c, (0, 1.5, -1.0), (12, 4.4, 0.1), 0, borda=0)
    for i in range(17):
        bloco(c, (-5.9 + i * 0.74, 1.6, -0.95), (0.7, 3.4, 0.05), i % 2, borda=0.02, borda_cor=1)
    bloco(c, (0, 0.12, -0.88), (12, 0.24, 0.12), 2, borda=0.02)
    bloco(c, (0, 2.42, -0.86), (12, 0.2, 0.2), 2, borda=0.03)
    for x in (-3.0, 3.75):
        bloco(c, (x, 1.3, -0.86), (0.24, 2.6, 0.18), 2, borda=0.03)
    # janela redonda: 0 ouro · 1 céu · 2 sol · 3 monte · 4 monte claro
    c = parte('sala_pe_janela')
    roda = [(math.cos(i / 24 * math.tau) * 0.62 + 0.75, math.sin(i / 24 * math.tau) * 0.62 + 1.52) for i in range(24)]
    prisma(c, roda, 0.06, 1, -0.92, 0.0)
    bola(c, (0.91, 1.62, -0.9), (0.2, 0.2, 0.03), 2, seg=16, aneis=6)
    prisma(c, [(0.19, 1.28), (0.37, 1.04), (0.75, 0.9), (1.13, 1.04), (1.31, 1.28), (1.05, 1.42), (0.79, 1.26), (0.51, 1.5)], 0.03, 3, -0.86, 0.0)
    prisma(c, [(0.29, 1.12), (0.45, 0.98), (0.75, 0.9), (1.05, 0.98), (1.23, 1.14), (0.95, 1.2), (0.63, 1.1)], 0.03, 4, -0.84, 0.0)
    tubo(c, [(x, y, -0.84) for x, y in roda], [0.07], 0, 8, fechado=True)
    # chão: 0 tábua · 1 tábua clara · 2 tapete · 3 franja
    c = parte('sala_pe_chao')
    for i in range(5):
        for k in range(8):
            bloco(c, (-6 + k * 1.7 + (i % 2) * 0.8, -0.06, -0.8 + i * 0.42), (1.66, 0.12, 0.4), (i + k) % 2, borda=0.02, borda_cor=1)
    # caminha: 0 pano · 1 pano claro · 2 ouro · 3 colchão
    c = parte('sala_pe_almofada')
    bola(c, (1.25, 0.12, 0.0), (1.2, 0.16, 0.74), 0, seg=28, aneis=8)
    bola(c, (1.25, 0.17, 0.0), (1.02, 0.13, 0.6), 3, seg=26, aneis=8)
    tubo(c, [(1.25 + math.cos(i / 30 * math.tau) * 1.08, 0.22 + 0.09 * max(0, -math.sin(i / 30 * math.tau)), math.sin(i / 30 * math.tau) * 0.64) for i in range(30)], [0.14], 1, 12, fechado=True)
    for i in range(11):
        a = i / 11 * math.tau + 0.14
        bola(c, (1.25 + math.cos(a) * 1.2, 0.2 + 0.09 * max(0, -math.sin(a)), math.sin(a) * 0.75), (0.055, 0.055, 0.055), 2, seg=8, aneis=6)
    # tigela com peixe: 0 tigela · 1 faixa · 2 peixe · 3 peixe claro · 4 preto
    c = parte('sala_pe_tigela')
    cone(c, (2.98, 0.14, 0.3), 0.36, 0.28, 0.28, 0, lados=16, borda=0.03, borda_cor=1)
    cone(c, (2.98, 0.29, 0.3), 0.3, 0.3, 0.05, 1, lados=16, borda=0.01)
    bola(c, (2.94, 0.42, 0.3), (0.26, 0.13, 0.1), 2, (0, 0, 16), 14, 9)
    prisma(c, [(3.16, 0.48), (3.36, 0.42), (3.3, 0.68)], 0.06, 3, 0.3, 0.01)
    bola(c, (2.78, 0.4, 0.39), (0.028, 0.032, 0.02), 4, seg=8, aneis=5)
    # novelo: 0 fio · 1 fio claro
    c = parte('sala_pe_novelo')
    bola(c, (-1.18, 0.24, 0.12), (0.24, 0.24, 0.24), 0, seg=16, aneis=10)
    for g in (-0.6, 0.1, 0.8):
        tubo(c, [(-1.18 + math.cos(t) * 0.235, 0.24 + math.sin(t) * 0.235 * math.cos(g), 0.12 + math.sin(t) * 0.235 * math.sin(g) + 0.02) for t in (i / 20 * math.tau for i in range(20))], [0.024], 1, 6, fechado=True)
    tubo(c, [(-1.0, 0.06, 0.2), (-0.84, 0.03, 0.32), (-0.98, 0.03, 0.42), (-1.24, 0.03, 0.4)], [0.022], 1, 6, 10)
    # arranhador: 0 corda · 1 corda clara · 2 base · 3 pano
    c = parte('sala_pe_torre')
    bloco(c, (3.05, 0.06, -0.35), (1.1, 0.12, 0.8), 2, borda=0.03)
    for i in range(9):
        cone(c, (2.9, 0.18 + i * 0.115, -0.4), 0.13, 0.13, 0.11, i % 2, lados=12, borda=0.03)
    cone(c, (3.0, 1.26, -0.36), 0.52, 0.52, 0.12, 3, lados=18, borda=0.05)
    for i in range(5):
        cone(c, (3.36, 1.36 + i * 0.115, -0.44), 0.09, 0.09, 0.11, i % 2, lados=10, borda=0.02)
    cone(c, (3.36, 1.96, -0.44), 0.34, 0.34, 0.1, 3, lados=16, borda=0.04)
    # lanterna: 0 ouro · 1 luz
    c = parte('sala_pe_lanterna')
    tubo(c, [(-0.72, 2.36, -0.5), (-0.72, 2.0, -0.5)], [0.022], 0, 6)
    cone(c, (-0.72, 1.96, -0.5), 0.17, 0.05, 0.12, 0, lados=8)
    bola(c, (-0.72, 1.76, -0.5), (0.13, 0.16, 0.13), 1, seg=10, aneis=8)
    cone(c, (-0.72, 1.57, -0.5), 0.12, 0.15, 0.07, 0, lados=8)


def _anel(c, x, y, z, r, g, cor, n=28, ry=None):
    """Aro em pé, de frente para a câmera."""
    tubo(c, [(x + math.cos(i / n * math.tau) * r, y + math.sin(i / n * math.tau) * (ry or r), z) for i in range(n)], [g], cor, 8, fechado=True)


def _disco(r, n=24, x=0.0, y=0.0, ry=None):
    return [(x + math.cos(i / n * math.tau) * r, y + math.sin(i / n * math.tau) * (ry or r)) for i in range(n)]


def treinos():
    """Artes dos sete treinos do mago."""
    # compasso: 0 madeira · 1 madeira clara · 2 ouro · 3 fundo · 4 marca
    c = parte('tr_cps')
    bloco(c, (0, -0.86, 0), (1.34, 0.2, 0.8), 0, borda=0.05, borda_cor=1)
    prisma(c, [(-0.56, -0.74), (0.56, -0.74), (0.27, 0.84), (-0.27, 0.84)], 0.56, 0, 0, 0.05, 1)
    prisma(c, [(-0.4, -0.6), (0.4, -0.6), (0.2, 0.66), (-0.2, 0.66)], 0.06, 3, 0.29, 0.01)
    for i in range(5):
        for s in (-1, 1):
            y = -0.1 + i * 0.16
            bloco(c, (s * (0.25 - i * 0.026), y, 0.34), (0.1, 0.04, 0.03), 4, borda=0.005)
    bloco(c, (0, 0.92, 0), (0.62, 0.14, 0.62), 2, borda=0.04)
    bola(c, (0, 1.05, 0), (0.12, 0.12, 0.12), 2, seg=12, aneis=8)
    for s in (-1, 1):
        bola(c, (s * 0.5, -0.98, 0.26), (0.12, 0.08, 0.12), 2, seg=10, aneis=6)
    # pêndulo do compasso, gira em (0, -0.5): 0 haste · 1 cristal · 2 cristal claro · 3 ouro
    c = parte('tr_pendulo')
    tubo(c, [(0, -0.5, 0.44), (0, 1.02, 0.44)], [0.042], 0, 8)
    bola(c, (0, -0.5, 0.44), (0.12, 0.12, 0.09), 3, seg=12, aneis=8)
    prisma(c, [(0, 0.14), (0.22, 0.42), (0, 0.72), (-0.22, 0.42)], 0.2, 1, 0.48, 0.05, 2)
    # memória: 0 a 2 cristal · 3 aro · 4 pedra · 5 a 9 runas acesas
    c = parte('tr_mem')
    _anel(c, 0, 0, -0.1, 0.8, 0.05, 3, 36)
    cristal(c, (0, -0.52, 0.05), 1.04, 0.3, (0, 1, 2), (0, 14, 0))
    for i in range(5):
        a = math.pi / 2 + i * math.tau / 5
        x, y = math.cos(a) * 0.8, math.sin(a) * 0.8
        prisma(c, _disco(0.27, 18, x, y), 0.16, 4, 0.04, 0.03)
        prisma(c, [(x, y - 0.17), (x + 0.13, y), (x, y + 0.17), (x - 0.13, y)], 0.06, 5 + i, 0.15, 0.015)
    # selo: 0 disco · 1 ouro · 2 traço aceso · 3 ponto · 4 pena · 5 pena clara · 6 bico
    c = parte('tr_selo')
    prisma(c, _disco(0.9, 30), 0.12, 0, -0.1, 0.03)
    _anel(c, 0, 0, -0.03, 0.9, 0.08, 1, 32)
    P = [(math.cos(math.pi / 2 + i * math.tau * 2 / 5) * 0.6, math.sin(math.pi / 2 + i * math.tau * 2 / 5) * 0.6) for i in range(5)]
    for i in range(4):
        tubo(c, [(*P[i], 0.03), (*P[i + 1], 0.03)], [0.045], 2, 7)
    for x, y in P:
        bola(c, (x, y, 0.05), (0.12, 0.12, 0.08), 3, seg=12, aneis=7)
    x, y = P[4]
    prisma(c, [(x + a * 0.8 - b * 0.6, y + a * 0.6 + b * 0.8) for a, b in ((0.12, -0.02), (0.36, -0.14), (0.8, -0.2), (1.24, -0.06), (1.42, 0.12), (1.1, 0.2), (0.66, 0.18), (0.32, 0.1))], 0.07, 4, 0.24, 0.02)
    prisma(c, [(x + a * 0.8 - b * 0.6, y + a * 0.6 + b * 0.8) for a, b in ((0.3, 0.02), (0.7, 0.02), (1.38, 0.1), (1.1, 0.18), (0.66, 0.16))], 0.05, 5, 0.29, 0.01)
    tubo(c, [(x + 0.02, y + 0.02, 0.22), (x + 0.3, y + 0.22, 0.26)], [0.02, 0.045], 6, 7)
    # esferas: 0 azul · 1 rosa · 2 ouro · 3 brilho · 4 sombria · 5 olho
    c = parte('tr_esf')
    for x, y, r, k in ((-0.36, -0.26, 0.56, 0), (0.5, 0.42, 0.4, 1), (-0.5, 0.66, 0.25, 2)):
        bola(c, (x, y, 0), (r, r, r), k, seg=22, aneis=14)
        bola(c, (x - r * 0.36, y + r * 0.42, r * 0.78), (r * 0.24, r * 0.16, r * 0.1), 3, (0, 0, 34), 10, 6)
        bola(c, (x - r * 0.62, y + r * 0.06, r * 0.74), (r * 0.08, r * 0.1, r * 0.06), 3, seg=8, aneis=5)
    x, y = 0.56, -0.56
    bola(c, (x, y, 0.1), (0.3, 0.3, 0.3), 4, seg=16, aneis=10)
    for i in range(8):
        a = i / 8 * math.tau + 0.2
        cone(c, (x + math.cos(a) * 0.36, y + math.sin(a) * 0.36, 0.1), 0.1, 0, 0.2, 4, (0, 0, math.degrees(a) - 90), 7)
    for s in (-1, 1):
        prisma(c, [(x + s * 0.04, y - 0.02), (x + s * 0.19, y + 0.02), (x + s * 0.17, y + 0.12)][::s], 0.04, 5, 0.4, 0.005)
    # equilíbrio: 0 pedra · 1 pedra clara · 2 faixa · 3 trilho · 4 madeira · 5 ouro · 6 e 7 cristal
    c = parte('tr_equ')
    def arco_(a0, a1, r0, r1, n):
        f = [(math.cos(math.radians(a0 + (a1 - a0) * i / n)), math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
        return [(x * r1, y * r1 - 0.7) for x, y in f] + [(x * r0, y * r0 - 0.7) for x, y in f[::-1]]
    prisma(c, arco_(28, 152, 0.86, 1.14, 18), 0.08, 3, -0.2, 0.02)
    prisma(c, arco_(66, 114, 0.83, 1.17, 8), 0.12, 2, -0.16, 0.02)
    cone(c, (0, -0.94, 0), 0.62, 0.5, 0.2, 0, lados=10, borda=0.04, borda_cor=1)
    cone(c, (0, -0.79, 0), 0.34, 0.26, 0.12, 1, lados=10, borda=0.03)
    g = math.radians(8)
    q = lambda t, d=0.0: (t * math.sin(g) + d * math.cos(g), -0.74 + t * math.cos(g) - d * math.sin(g), 0.06)
    tubo(c, [q(0), q(0.5), q(1.2)], [0.05, 0.075, 0.075], 4, 9)
    for t in (0.42, 0.98):
        cone(c, q(t), 0.115, 0.115, 0.09, 5, (0, 0, -8), 12, 0.015)
    tubo(c, [q(1.14), q(1.26, 0.2), q(1.5, 0.27), q(1.7, 0.14)], [0.07, 0.065, 0.05, 0.02], 5, 8)
    tubo(c, [q(1.14), q(1.26, -0.2), q(1.5, -0.27), q(1.7, -0.14)], [0.07, 0.065, 0.05, 0.02], 5, 8)
    x, y, _ = q(1.47)
    prisma(c, [(x, y - 0.22), (x + 0.15, y), (x, y + 0.24), (x - 0.15, y)], 0.18, 6, 0.08, 0.04, 7)
    # alquimia: 0 caldeirão · 1 aro · 2 poção · 3 poção clara · 4 fogo · 5 vidro · 6 rolha · 7 lenha
    c = parte('tr_alqr')
    for x, h in ((-0.42, 0.42), (0.0, 0.54), (0.4, 0.4)):
        chama(c, (x, -1.0, 0.18), h, 0.17, 4)
    for s in (-1, 1):
        tubo(c, [(s * 0.62, -0.96, 0.14), (-s * 0.32, -0.94, 0.26)], [0.09], 7, 8)
    bola(c, (0, -0.24, 0), (0.78, 0.6, 0.66), 0, seg=20, aneis=13)
    cone(c, (0, 0.2, 0), 0.64, 0.7, 0.16, 1, lados=20, borda=0.04)
    cone(c, (0, 0.29, 0), 0.58, 0.58, 0.05, 2, lados=20)
    for x, y, r, k in ((-0.26, 0.36, 0.2, 2), (0.14, 0.4, 0.26, 2), (0.4, 0.34, 0.13, 3), (-0.06, 0.6, 0.12, 3), (0.32, 0.78, 0.13, 3), (-0.3, 0.86, 0.09, 2)):
        bola(c, (x, y, 0.12), (r, r, r), k, seg=14, aneis=9)
    tubo(c, [(0.3, 0.3, 0.56), (0.44, 0.08, 0.7), (0.38, -0.14, 0.68)], [0.11, 0.1, 0.09], 2, 8)
    for s in (-1, 1):
        _anel(c, s * 0.82, -0.02, 0, 0.13, 0.045, 1, 14)
    # espelho: 0 ouro · 1 vidro · 2 vidro claro · 3 manto · 4 sombra · 5 olho · 6 pé · 7 magia · 8 magia clara
    c = parte('tr_esp')
    prisma(c, _disco(0.66, 30, 0, 0.12, 0.88), 0.08, 1, -0.04, 0.0)
    _anel(c, 0, 0.12, 0, 0.68, 0.1, 0, 34, 0.9)
    prisma(c, [(-0.52, 0.34), (-0.18, 0.8), (0.02, 0.86), (-0.56, 0.04)], 0.02, 2, 0.012, 0.0)
    prisma(c, [(-0.46, -0.44), (-0.2, -0.68), (0.2, -0.68), (0.46, -0.44), (0.32, 0.0), (0.36, 0.26), (0.22, 0.5), (0, 0.7), (-0.22, 0.5), (-0.36, 0.26), (-0.32, 0.0)], 0.06, 3, 0.03, 0.02)
    bola(c, (0, 0.2, 0.06), (0.24, 0.26, 0.05), 4, seg=16, aneis=8)
    for s in (-1, 1):
        bola(c, (s * 0.1, 0.22, 0.12), (0.055, 0.085, 0.02), 5, seg=10, aneis=6)
        tubo(c, [(s * 0.7, 0.12, -0.04), (s * 0.84, -0.4, -0.04), (s * 0.56, -0.96, 0)], [0.07, 0.07, 0.085], 6, 8)
    bloco(c, (0, -0.96, 0), (1.3, 0.14, 0.5), 6, borda=0.05)
    prisma(c, [(0, 0.94), (0.15, 1.08), (0, 1.24), (-0.15, 1.08)], 0.14, 7, 0.06, 0.03)
    bola(c, (0.62, -0.5, 0.34), (0.24, 0.24, 0.24), 7, seg=14, aneis=9)
    bola(c, (0.55, -0.42, 0.54), (0.09, 0.07, 0.04), 8, seg=8, aneis=5)
    tubo(c, [(0.62, -0.5, 0.32), (0.36, -0.3, 0.2), (0.16, -0.18, 0.1)], [0.19, 0.11, 0.02], 7, 9)


def _estrela(x, y, r, n=5, dentro=0.46):
    return [(x + math.cos(math.pi / 2 + i * math.pi / n) * (r if i % 2 == 0 else r * dentro), y + math.sin(math.pi / 2 + i * math.pi / n) * (r if i % 2 == 0 else r * dentro)) for i in range(n * 2)]


def _simbolo(c, k, x, y, z, e, cor):
    """Desenho de cada magia do Duelo: fogo, gelo, raio, sombra, folha e flor."""
    f = lambda pts: prisma(c, [(x + a * e, y + b * e) for a, b in pts], 0.09, cor, z, 0.015)
    if k == 0:
        f([(0, -0.5), (0.3, -0.36), (0.38, -0.06), (0.26, 0.22), (0.17, 0.04), (0.06, 0.52), (-0.2, 0.2), (-0.37, -0.08), (-0.3, -0.36)])
    elif k == 1:
        for g in (0, 60, 120):
            a = math.radians(g)
            u, v = math.cos(a), math.sin(a)
            f([(u * 0.5 + v * 0.075, v * 0.5 - u * 0.075), (u * 0.5 - v * 0.075, v * 0.5 + u * 0.075), (-u * 0.5 - v * 0.075, -v * 0.5 + u * 0.075), (-u * 0.5 + v * 0.075, -v * 0.5 - u * 0.075)])
        f(_disco(0.17, 6))
    elif k == 2:
        f([(0.1, 0.54), (-0.3, -0.06), (-0.04, -0.06), (-0.12, -0.54), (0.32, 0.12), (0.05, 0.12), (0.26, 0.54)])
    elif k == 3:
        f([(math.cos(math.radians(a)) * 0.46, math.sin(math.radians(a)) * 0.46) for a in range(60, 301, 20)] + [(math.cos(math.radians(a)) * 0.36 + 0.2, math.sin(math.radians(a)) * 0.36) for a in range(270, 89, -20)])
    elif k == 4:
        f([(-0.4, -0.44), (-0.1, -0.4), (0.24, -0.2), (0.4, 0.14), (0.38, 0.46), (0.04, 0.42), (-0.26, 0.2), (-0.36, -0.14)])
    else:
        for i in range(5):
            a = math.pi / 2 + i * math.tau / 5
            prisma(c, _disco(0.19 * e, 12, x + math.cos(a) * 0.29 * e, y + math.sin(a) * 0.29 * e), 0.09, cor, z, 0.015)
        prisma(c, _disco(0.17 * e, 12, x, y), 0.12, cor, z + 0.03, 0.015)


def joguinhos():
    """Peças de dentro dos treinos: fundos (quadro de -1 a 1) e figuras soltas."""
    # pedra de runa: 0 pedra · 1 borda · 2 miolo
    c = parte('jg_runa')
    prisma(c, _disco(1.02, 30), 0.34, 0, 0, 0.06, 1)
    prisma(c, _disco(0.76, 28), 0.1, 2, 0.2, 0.03)
    # cristal da memória: 0 a 2
    c = parte('jg_cristal')
    cristal(c, (0, -1.04, 0), 2.08, 0.56, (0, 1, 2), (0, 14, 0))
    # esfera: 0 cor · 1 brilho
    c = parte('jg_esfera')
    bola(c, (0, 0, 0), (1, 1, 1), 0, seg=26, aneis=16)
    bola(c, (-0.36, 0.44, 0.78), (0.26, 0.17, 0.1), 1, (0, 0, 34), 12, 7)
    bola(c, (-0.64, 0.08, 0.72), (0.09, 0.12, 0.06), 1, seg=9, aneis=6)
    # esfera sombria: 0 corpo · 1 olho · 2 boca
    c = parte('jg_sombria')
    bola(c, (0, 0, 0), (0.78, 0.78, 0.7), 0, seg=20, aneis=13)
    for i in range(10):
        a = i / 10 * math.tau + 0.3
        cone(c, (math.cos(a) * 0.92, math.sin(a) * 0.92, 0), 0.22, 0, 0.42, 0, (0, 0, math.degrees(a) - 90), 8)
    for s in (-1, 1):
        prisma(c, [(s * 0.1, 0.0), (s * 0.34, -0.06), (s * 0.5, 0.08), (s * 0.48, 0.32)][::s], 0.08, 1, 0.68, 0.01)
    prisma(c, [(-0.34, -0.26), (-0.17, -0.38), (0, -0.28), (0.17, -0.38), (0.34, -0.26), (0.2, -0.5), (-0.2, -0.5)], 0.08, 2, 0.62, 0.01)
    # cajado do equilíbrio, com a ponta em (0, -1.05): 0 madeira · 1 madeira clara · 2 ouro · 3 e 4 cristal
    c = parte('jg_cajado')
    cone(c, (0, -0.97, 0), 0.04, 0.075, 0.18, 2, lados=10)
    tubo(c, [(0, -0.92, 0), (0.012, -0.3, 0), (-0.012, 0.2, 0), (0, 0.5, 0)], [0.058, 0.07, 0.066, 0.07], 0, 10)
    for y in (-0.5, 0.02, 0.44):
        cone(c, (0, y, 0), 0.1, 0.1, 0.075, 2, lados=12, borda=0.015)
    for s in (-1, 1):
        tubo(c, [(0, 0.46, 0), (s * 0.19, 0.58, 0), (s * 0.25, 0.8, 0), (s * 0.13, 1.03, 0)], [0.065, 0.06, 0.048, 0.02], 2, 9)
    prisma(c, [(0, 0.55), (0.14, 0.78), (0, 1.03), (-0.14, 0.78)], 0.18, 3, 0.02, 0.04, 4)
    # caldeirão: 0 ferro · 1 aro · 2 poção · 3 poção clara
    c = parte('jg_caldeirao')
    bola(c, (0, -0.34, 0), (0.98, 0.72, 0.8), 0, seg=24, aneis=15)
    cone(c, (0, 0.26, 0), 0.82, 0.92, 0.2, 1, lados=24, borda=0.05)
    cone(c, (0, 0.38, 0), 0.78, 0.78, 0.05, 2, lados=24)
    for x, y, r, k in ((-0.42, 0.44, 0.24, 2), (0.1, 0.5, 0.3, 2), (0.5, 0.42, 0.19, 3), (-0.14, 0.62, 0.13, 3)):
        bola(c, (x, y, 0.16), (r, r * 0.8, r), k, seg=14, aneis=9)
    for s in (-1, 1):
        _anel(c, s * 1.02, -0.02, 0, 0.15, 0.05, 1, 14)
        cone(c, (s * 0.5, -1.0, 0.2), 0.08, 0.13, 0.26, 1, lados=8)
    # ingredientes
    c = parte('jg_cogumelo')  # 0 chapéu · 1 pé · 2 pinta
    cone(c, (0, -0.5, 0), 0.38, 0.28, 0.9, 1, lados=14, borda=0.06)
    bola(c, (0, 0.12, 0), (0.95, 0.72, 0.7), 0, seg=22, aneis=13, forma=lambda x, y, z: (x, max(y, -0.12), z))
    for x, y, z, r in ((-0.45, 0.42, 0.5, 0.17), (0.18, 0.6, 0.48, 0.2), (0.6, 0.28, 0.46, 0.13), (-0.08, 0.2, 0.68, 0.12)):
        bola(c, (x, y, z), (r, r, 0.08), 2, seg=12, aneis=6)
    c = parte('jg_pena')  # 0 pena · 1 clara · 2 haste
    prisma(c, [(-0.62, -0.62), (-0.2, -0.6), (0.34, -0.2), (0.7, 0.36), (0.82, 0.96), (0.24, 0.86), (-0.3, 0.46), (-0.66, -0.12)], 0.14, 0, 0, 0.05)
    prisma(c, [(-0.6, -0.56), (0.02, 0.06), (0.74, 0.9), (0.24, 0.8), (-0.28, 0.42), (-0.6, -0.12)], 0.06, 1, 0.1, 0.02)
    tubo(c, [(-0.92, -0.98, 0.1), (-0.3, -0.26, 0.15), (0.6, 0.72, 0.13)], [0.06, 0.05, 0.02], 2, 8)
    c = parte('jg_gema')  # 0 a 2 cristal
    for x, y, h, r, g in ((0, -0.92, 1.9, 0.4, 0), (-0.42, -0.84, 1.1, 0.26, 24), (0.44, -0.84, 1.22, 0.27, -22)):
        cristal(c, (x, y, 0.1 if x else 0), h, r, (0, 1, 2), (0, 12, g))
    c = parte('jg_flor')  # 0 pétala · 1 miolo · 2 pétala clara
    for i in range(5):
        a = math.pi / 2 + i * math.tau / 5
        bola(c, (math.cos(a) * 0.56, math.sin(a) * 0.56, 0), (0.42, 0.42, 0.2), 0, seg=16, aneis=9)
        bola(c, (math.cos(a) * 0.6, math.sin(a) * 0.6, 0.15), (0.22, 0.22, 0.1), 2, seg=12, aneis=7)
    bola(c, (0, 0, 0.16), (0.32, 0.32, 0.2), 1, seg=16, aneis=9)
    c = parte('jg_osso')  # 0 osso
    tubo(c, [(-0.6, -0.42, 0), (0.6, 0.42, 0)], [0.24, 0.19, 0.24], 0, 12)
    for s in (-1, 1):
        for a, b in ((0.82, 0.36), (0.56, 0.74)):
            bola(c, (s * a, s * b, 0), (0.28, 0.28, 0.24), 0, seg=14, aneis=9)
    c = parte('jg_estrela')  # 0 estrela · 1 clara
    prisma(c, _estrela(0, -0.04, 1.06), 0.3, 0, 0, 0.09, 1)
    c = parte('jg_folha')  # 0 folha · 1 clara · 2 nervura
    prisma(c, [(0, -0.7), (0.48, -0.42), (0.7, 0.06), (0.52, 0.56), (0, 1.06), (-0.52, 0.56), (-0.7, 0.06), (-0.48, -0.42)], 0.16, 0, 0, 0.05)
    prisma(c, [(0, -0.6), (0, 0.94), (-0.46, 0.5), (-0.6, 0.06), (-0.42, -0.36)], 0.06, 1, 0.11, 0.02)
    tubo(c, [(0.04, -1.06, 0.1), (0, -0.6, 0.15), (0, 0.6, 0.15)], [0.07, 0.055, 0.02], 2, 8)
    for s in (-1, 1):
        for y in (-0.3, 0.1):
            tubo(c, [(0, y, 0.15), (s * 0.36, y + 0.3, 0.15)], [0.04, 0.02], 2, 6)
    c = parte('jg_gota')  # 0 água · 1 brilho
    bola(c, (0, -0.28, 0), (0.72, 0.72, 0.6), 0, seg=22, aneis=14)
    cone(c, (0, 0.5, 0), 0.655, 0.0, 1.0, 0, lados=22)
    bola(c, (-0.3, -0.2, 0.5), (0.14, 0.24, 0.08), 1, (0, 0, -14), 12, 7)
    c = parte('jg_lua')  # 0 lua · 1 borda
    prisma(c, [(math.cos(math.radians(a)) * 0.98, math.sin(math.radians(a)) * 0.98) for a in range(56, 305, 12)] + [(math.cos(math.radians(a)) * 0.76 + 0.42, math.sin(math.radians(a)) * 0.76) for a in range(276, 83, -12)], 0.3, 0, 0, 0.07, 1)
    # escudos e magias do Duelo: 0 aro · 1 cor · 2 símbolo · 3 cor clara
    esc = [(0, -1.08), (0.62, -0.68), (0.92, -0.04), (0.92, 0.72), (0.46, 0.76), (0, 0.98), (-0.46, 0.76), (-0.92, 0.72), (-0.92, -0.04), (-0.62, -0.68)]
    for k in range(6):
        c = parte('jg_escudo%d' % k)
        prisma(c, esc, 0.24, 0, -0.04, 0.06)
        prisma(c, [(x * 0.8, y * 0.8) for x, y in esc], 0.16, 1, 0.12, 0.04, 3)
        _simbolo(c, k, 0, 0.02, 0.24, 1.02, 2)
        c = parte('jg_magia%d' % k)
        for i in range(8):
            a = i / 8 * math.tau + 0.2
            cone(c, (math.cos(a) * 0.94, math.sin(a) * 0.94, -0.2), 0.24, 0, 0.36, 3, (0, 0, math.degrees(a) - 90), 7)
        bola(c, (0, 0, 0), (0.86, 0.86, 0.6), 1, seg=22, aneis=13)
        _simbolo(c, k, 0, 0, 0.62, 1.0, 2)
    # círculo da memória: 0 pedra · 1 pedra clara · 2 ouro · 3 miolo · 4 traço
    c = parte('jf_mem')
    prisma(c, _disco(1.16, 48), 0.12, 0, -0.5, 0.03, 1)
    for i in range(16):
        a = i / 16 * math.tau
        u, v = math.cos(a), math.sin(a)
        prisma(c, [(u * 0.86 - v * 0.012, v * 0.86 + u * 0.012), (u * 0.86 + v * 0.012, v * 0.86 - u * 0.012), (u * 1.12 + v * 0.012, v * 1.12 - u * 0.012), (u * 1.12 - v * 0.012, v * 1.12 + u * 0.012)], 0.02, 4, -0.43, 0.0)
    _anel(c, 0, 0, -0.42, 1.14, 0.03, 2, 48)
    _anel(c, 0, 0, -0.42, 0.56, 0.026, 2, 40)
    prisma(c, _disco(0.55, 36), 0.03, 3, -0.43, 0.0)
    for g in (90, 270):
        q = [(math.cos(math.radians(g + k * 120)) * 0.53, math.sin(math.radians(g + k * 120)) * 0.53) for k in range(3)]
        for k in range(3):
            tubo(c, [(*q[k], -0.4), (*q[(k + 1) % 3], -0.4)], [0.012, 0.012], 4, 6)
    # fundo do selo, mesa vista de cima: 0 e 1 tábua · 2 disco · 3 ouro · 4 traço · 5 cristal
    c = parte('jf_selo')
    for i in range(5):
        bloco(c, (-0.88 + i * 0.44, 0, -0.5), (0.42, 2.4, 0.1), i % 2, borda=0.015, borda_cor=1)
    prisma(c, _disco(0.95, 40), 0.1, 2, -0.3, 0.02)
    _anel(c, 0, 0, -0.24, 0.95, 0.045, 3, 44)
    _anel(c, 0, 0, -0.25, 0.84, 0.009, 4, 44)
    for i in range(12):
        a = i / 12 * math.tau + 0.13
        prisma(c, [(math.cos(a) * 0.895 + u, math.sin(a) * 0.895 + v) for u, v in ((0, -0.03), (0.022, 0), (0, 0.03), (-0.022, 0))], 0.02, 3, -0.22, 0.0)
    for x, y in ((0.86, 0.86), (-0.86, -0.86), (-0.86, 0.86), (0.86, -0.86)):
        prisma(c, [(x, y - 0.12), (x + 0.075, y), (x, y + 0.12), (x - 0.075, y)], 0.12, 5, -0.2, 0.03)
    # fundo das esferas, gruta: 0 fundo · 1 pedra · 2 pedra clara · 3 poço · 4 mana · 5 a 7 cristais · 8 espinho · 9 fundo claro
    c = parte('jf_esf')
    bloco(c, (0, 0, -0.9), (2.4, 2.4, 0.1), 0, borda=0)
    prisma(c, [(-0.52, -1.1), (0.52, -1.1), (0.74, -0.2), (0.5, 0.6), (0, 0.92), (-0.5, 0.6), (-0.74, -0.2)], 0.05, 9, -0.8, 0.0)
    for s in (-1, 1):
        for x, y, r, k in ((1.02, -0.7, 0.3, 1), (1.06, -0.2, 0.24, 2), (1.04, 0.3, 0.26, 1), (1.0, 0.76, 0.3, 2), (0.78, -1.02, 0.22, 2)):
            pedra(c, (s * x, y, -0.5), (r * 1.5, r * 1.7, 0.3), k, 2, int(x * 100 + y * 50) + (s + 1) * 7)
        cristal(c, (s * 0.9, -0.92, -0.2), 0.42, 0.075, (5, 6, 7), (0, 0, s * 12))
        cristal(c, (s * 0.76, -0.98, -0.1), 0.26, 0.055, (5, 6, 7), (0, 0, -s * 16))
        cristal(c, (s * 0.95, 0.12, -0.2), 0.24, 0.05, (5, 6, 7), (0, 0, s * 40))
    for i in range(9):
        x = -1.0 + i * 0.25
        cone(c, (x, 0.95, -0.2), 0.1, 0, 0.3 if i % 2 else 0.22, 8, (180, 0, 0), 8)
    bola(c, (0, -1.04, -0.1), (0.62, 0.16, 0.3), 3, seg=24, aneis=10)
    bola(c, (0, -0.98, 0.0), (0.5, 0.1, 0.24), 4, seg=24, aneis=9)
    # fundo do equilíbrio, alto da torre: 0 céu · 1 sol · 2 nuvem · 3 monte · 4 monte claro · 5 pedra · 6 pedra clara · 7 pedestal · 8 ouro
    c = parte('jf_equ')
    bloco(c, (0, 0, -0.9), (2.4, 2.4, 0.1), 0, borda=0)
    prisma(c, _disco(0.17, 22, 0.66, 0.66), 0.04, 1, -0.8, 0.0)
    for x, y, e in ((-0.68, 0.62, 1.0), (0.78, 0.3, 0.8), (-0.9, 0.1, 0.7)):
        for a, b, r in ((-0.14, 0, 0.1), (0, 0.05, 0.14), (0.15, 0, 0.1)):
            bola(c, (x + a * e, y + b * e, -0.7), (r * e, r * e * 0.8, 0.05), 2, seg=14, aneis=8)
    prisma(c, [(-1.2, -1.1), (1.2, -1.1), (1.2, -0.3), (0.86, -0.12), (0.5, -0.42), (0.1, -0.2), (-0.34, -0.46), (-0.76, -0.08), (-1.2, -0.38)], 0.05, 3, -0.6, 0.0)
    prisma(c, [(-1.2, -1.1), (1.2, -1.1), (1.2, -0.5), (0.7, -0.44), (0.2, -0.56), (-0.4, -0.5), (-0.8, -0.42), (-1.2, -0.56)], 0.05, 4, -0.5, 0.0)
    for i in range(5):
        x = -0.96 + i * 0.48
        bloco(c, (x, -0.98, -0.3), (0.46, 0.4, 0.2), 5, borda=0.03, borda_cor=6)
        if i != 2:
            bloco(c, (x, -0.7, -0.3), (0.28, 0.2, 0.2), 6, borda=0.03)
    cone(c, (0, -0.86, 0), 0.38, 0.28, 0.22, 7, lados=10, borda=0.03, borda_cor=6)
    cone(c, (0, -0.735, 0), 0.2, 0.17, 0.07, 8, lados=14, borda=0.015)
    # fundo da alquimia, laboratório: 0 parede · 1 tijolo · 2 madeira · 3 madeira clara · 4 pergaminho · 5 a 7 frascos · 8 vidro · 9 fogo
    c = parte('jf_alqr')
    bloco(c, (0, 0, -0.9), (2.4, 2.4, 0.1), 0, borda=0)
    for i in range(7):
        for k in range(6):
            if (i * 5 + k * 3) % 4 < 2:
                bloco(c, (-1.1 + k * 0.44 + (i % 2) * 0.22, 0.96 - i * 0.18, -0.84), (0.4, 0.15, 0.05), 1, borda=0.015)
    bloco(c, (0, -0.62, -0.5), (2.4, 0.98, 0.2), 2, borda=0.02)
    bloco(c, (0, -0.1, -0.4), (2.4, 0.09, 0.4), 3, borda=0.02)
    for s in (-1, 1):
        bloco(c, (s * 0.78, 0.2, -0.55), (0.4, 0.05, 0.2), 3, borda=0.012)
        for i, (x, k, h) in enumerate(((0.66, 5, 0.13), (0.78, 6, 0.18), (0.9, 7, 0.12))):
            k = 5 + (k - 5 + (s + 1)) % 3
            bola(c, (s * x, 0.29, -0.5), (0.058, 0.066, 0.05), k, seg=12, aneis=8)
            cone(c, (s * x, 0.36, -0.5), 0.022, 0.022, h * 0.5, 8, lados=8)
        cone(c, (s * 0.8, 0.0, -0.3), 0.045, 0.045, 0.16, 8, lados=10)
        chama(c, (s * 0.8, 0.09, -0.3), 0.1, 0.03, 9)
    prisma(c, [(-0.6, 0.55), (0.6, 0.55), (0.6, 0.88), (-0.6, 0.88)], 0.04, 4, -0.5, 0.01)
    for s in (-1, 1):
        cone(c, (s * 0.62, 0.715, -0.46), 0.045, 0.045, 0.4, 3, lados=10, borda=0.01)
    # fundo do duelo, salão do espelho: 0 parede · 1 coluna · 2 coluna clara · 3 piso · 4 piso claro · 5 tapete · 6 ouro · 7 vidro · 8 vidro claro · 9 manto · 10 sombra · 11 olho · 12 cortina
    c = parte('jf_esp')
    bloco(c, (0, 0, -0.95), (2.4, 2.4, 0.1), 0, borda=0)
    prisma(c, [(-1.2, -1.1), (1.2, -1.1), (1.2, 0.24), (-1.2, 0.24)], 0.04, 3, -0.8, 0.0)
    for i in range(6):
        x = -1.0 + i * 0.4
        if i % 2:
            prisma(c, [(x * 1.9, -1.1), ((x + 0.4) * 1.9, -1.1), ((x + 0.4) * 0.62, 0.24), (x * 0.62, 0.24)], 0.02, 4, -0.77, 0.0)
    prisma(c, [(-0.86, -1.1), (0.86, -1.1), (0.26, 0.24), (-0.26, 0.24)], 0.03, 5, -0.74, 0.0)
    for s in (-1, 1):
        prisma(c, [(s * 0.86, -1.1), (s * 0.94, -1.1), (s * 0.3, 0.24), (s * 0.26, 0.24)][::s], 0.04, 6, -0.72, 0.0)
        cone(c, (s * 0.84, 0.5, -0.5), 0.11, 0.11, 1.1, 1, lados=12)
        cone(c, (s * 0.84, 0.02, -0.5), 0.16, 0.14, 0.12, 2, lados=12, borda=0.02)
        prisma(c, [(s * 0.4, 1.1), (s * 0.7, 1.1), (s * 0.68, 0.3), (s * 0.56, 0.24), (s * 0.5, 0.62)][::-s], 0.06, 12, -0.6, 0.01)
    prisma(c, _disco(0.31, 30, 0, 0.66), 0.05, 7, -0.45, 0.0)
    _anel(c, 0, 0.66, -0.4, 0.325, 0.045, 6, 34)
    prisma(c, [(-0.24, 0.72), (-0.06, 0.92), (0.04, 0.94), (-0.26, 0.6)], 0.02, 8, -0.41, 0.0)
    prisma(c, [(-0.2, 0.44), (0, 0.38), (0.2, 0.44), (0.15, 0.62), (0.15, 0.74), (0, 0.92), (-0.15, 0.74), (-0.15, 0.62)], 0.04, 9, -0.38, 0.01)
    bola(c, (0, 0.69, -0.34), (0.1, 0.11, 0.03), 10, seg=14, aneis=8)
    for s in (-1, 1):
        bola(c, (s * 0.042, 0.7, -0.3), (0.023, 0.036, 0.012), 11, seg=9, aneis=6)
    prisma(c, _estrela(0, 1.0, 0.09), 0.05, 6, -0.34, 0.01)


def sala_treinos():
    """Sala do alto dos Treinos: o salão de treino do mago, com alvo, boneco, cajados e círculo de runas."""
    # parede: 0 reboco · 1 reboco claro · 2 viga · 3 pedra
    c = parte('sala_tr_parede')
    bloco(c, (0, 1.5, -1.0), (12, 4.4, 0.1), 0, borda=0)
    for i in range(5):
        bloco(c, (-4.4 + i * 2.2, 1.46, -0.94), (1.9, 1.7, 0.04), 1, borda=0.02)
        bloco(c, (-5.5 + i * 2.2, 1.4, -0.86), (0.2, 2.8, 0.18), 2, borda=0.03)
    bloco(c, (5.5, 1.4, -0.86), (0.2, 2.8, 0.18), 2, borda=0.03)
    bloco(c, (0, 0.46, -0.88), (12, 0.14, 0.14), 2, borda=0.02)
    bloco(c, (0, 2.42, -0.84), (12, 0.2, 0.22), 2, borda=0.03)
    for i in range(16):
        bloco(c, (-5.6 + i * 0.75, 0.2, -0.88), (0.71, 0.4, 0.1), 3, borda=0.04)
    # chão: 0 tábua · 1 tábua clara · 2 círculo · 3 runas
    c = parte('sala_tr_chao')
    for i in range(5):
        for k in range(8):
            bloco(c, (-6 + k * 1.7 + (i % 2) * 0.8, -0.06, -0.8 + i * 0.42), (1.66, 0.12, 0.4), (i + k) % 2, borda=0.02, borda_cor=1)
    for r, g, k in ((1.02, 0.035, 3), (0.8, 0.022, 3)):
        tubo(c, [(0.55 + math.cos(i / 34 * math.tau) * r, 0.01, 0.0 + math.sin(i / 34 * math.tau) * r * 0.62) for i in range(34)], [g], k, 6, fechado=True)
    # boneco de treino: 0 palha · 1 palha clara · 2 madeira · 3 pano · 4 preto · 5 corda
    c = parte('sala_tr_boneco')
    X, Z = 0.55, -0.1
    cone(c, (X, 0.08, Z), 0.34, 0.28, 0.16, 2, lados=12, borda=0.03)
    cone(c, (X, 0.4, Z), 0.07, 0.07, 0.6, 2, lados=8)
    tubo(c, [(X - 0.66, 1.08, Z), (X + 0.66, 1.08, Z)], [0.075], 2, 8)
    bola(c, (X, 0.88, Z), (0.34, 0.4, 0.28), 0, seg=16, aneis=10)
    for s in (-1, 1):
        cone(c, (X + s * 0.5, 1.08, Z), 0.13, 0.13, 0.36, 0, (0, 0, 90), 10, 0.03)
        cone(c, (X + s * 0.7, 1.08, Z), 0.16, 0.1, 0.12, 1, (0, 0, s * 90), 9)
        tubo(c, [(X + s * 0.32, 1.02 + 0.14, Z + 0.16), (X, 0.88, Z + 0.3), (X - s * 0.28, 0.64, Z + 0.17)], [0.035], 5, 6)
    prisma(c, _disco(0.13, 14, X, 0.88), 0.05, 3, Z + 0.33, 0.01)
    bola(c, (X, 1.46, Z), (0.25, 0.25, 0.23), 1, seg=16, aneis=10)
    for s in (-1, 1):
        bola(c, (X + s * 0.09, 1.47, Z + 0.22), (0.032, 0.05, 0.02), 4, seg=8, aneis=6)
    tubo(c, [(X + math.cos(i / 18 * math.tau) * 0.17, 1.25, Z + math.sin(i / 18 * math.tau) * 0.16) for i in range(18)], [0.055], 3, 8, fechado=True)
    # alvo: 0 madeira · 1 vermelho · 2 branco · 3 ouro · 4 cristal
    c = parte('sala_tr_alvo')
    X, Y, Z = 2.0, 1.12, -0.45
    for s in (-1, 1):
        tubo(c, [(X + s * 0.42, 0.0, Z + 0.1), (X + s * 0.14, 1.7, Z - 0.1)], [0.06], 0, 8)
    for i, (r, k) in enumerate(((0.62, 1), (0.47, 2), (0.32, 1), (0.16, 3))):
        prisma(c, _disco(r, 24, X, Y), 0.1, k, Z + 0.06 + i * 0.05, 0.02)
    tubo(c, [(X + 0.02, Y + 0.02, Z + 0.24), (X + 0.34, Y + 0.2, Z + 0.66)], [0.035], 0, 7)
    prisma(c, [(X + 0.4, Y + 0.06), (X + 0.54, Y + 0.24), (X + 0.4, Y + 0.44), (X + 0.28, Y + 0.24)], 0.1, 4, Z + 0.7, 0.03)
    # cavalete de cajados: 0 madeira · 1 cajado · 2 ouro · 3 a 5 cristais
    c = parte('sala_tr_cajados')
    X, Z = 3.35, -0.5
    for y in (0.34, 1.0):
        bloco(c, (X, y, Z), (1.2, 0.12, 0.16), 0, borda=0.03)
    for s in (-1, 1):
        bloco(c, (X + s * 0.62, 0.62, Z), (0.13, 1.24, 0.2), 0, borda=0.03)
        bloco(c, (X + s * 0.62, 0.05, Z), (0.2, 0.1, 0.6), 0, borda=0.03)
    for i, x in enumerate((-0.36, 0, 0.36)):
        tubo(c, [(X + x, 0.1, Z + 0.14), (X + x, 1.52, Z + 0.12)], [0.05], 1, 8)
        cone(c, (X + x, 1.5, Z + 0.12), 0.09, 0.1, 0.1, 2, lados=10)
        prisma(c, [(X + x, 1.54), (X + x + 0.12, 1.72), (X + x, 1.94), (X + x - 0.12, 1.72)], 0.14, 3 + i, Z + 0.12, 0.03)
    # estandartes: 0 pano · 1 ouro · 2 runa
    c = parte('sala_tr_pano')
    for x in (-1.1, 1.18):
        tubo(c, [(x - 0.46, 2.2, -0.72), (x + 0.46, 2.2, -0.72)], [0.045], 1, 7)
        prisma(c, [(x - 0.36, 2.18), (x - 0.36, 1.22), (x, 1.0), (x + 0.36, 1.22), (x + 0.36, 2.18)], 0.05, 0, -0.74, 0.0)
        prisma(c, [(x, 1.3), (x + 0.17, 1.56), (x, 1.84), (x - 0.17, 1.56)], 0.04, 2, -0.7, 0.01)
    # cristal: 0 a 2 cristal · 3 pedra
    c = parte('sala_tr_cristal')
    cone(c, (-1.0, 0.1, -0.1), 0.34, 0.26, 0.2, 3, lados=10, borda=0.03)
    cristal(c, (-1.0, 0.18, -0.1), 0.86, 0.2, (0, 1, 2), (0, 12, 0))


def _placa(c, w, h, r, z, esp, cor, x=0.0, y=0.0, borda=0.03, n=4):
    """Placa de cantos redondos, de frente para a câmera."""
    pts = []
    for sx, sy, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((x + sx * (w / 2 - r) + math.cos(a) * r, y + sy * (h / 2 - r) + math.sin(a) * r))
    prisma(c, pts, esp, cor, z, borda)


def _moinho(c, x, y, z, e, k, pas=True, casa=True):
    """Moinho de vento; k = números das cores: parede, telhado, madeira, vela, ouro."""
    if casa:
        cone(c, (x, y + 0.42 * e, z), 0.36 * e, 0.25 * e, 0.84 * e, k[0], lados=10, borda=0.03 * e)
        cone(c, (x, y + 0.03 * e, z), 0.41 * e, 0.41 * e, 0.1 * e, k[2], lados=10)
        cone(c, (x, y + 1.02 * e, z), 0.36 * e, 0.02 * e, 0.42 * e, k[1], lados=10)
        prisma(c, [(x - 0.09 * e, y + 0.07 * e), (x + 0.09 * e, y + 0.07 * e), (x + 0.09 * e, y + 0.28 * e), (x, y + 0.36 * e), (x - 0.09 * e, y + 0.28 * e)], 0.05 * e, k[2], z + 0.35 * e, 0.01)
    cx, cy, cz = x, y + 0.8 * e, z + 0.36 * e
    for i in range(4 if pas else 0):
        a = math.radians(20 + i * 90)
        dx, dy = math.sin(a), math.cos(a)
        px, py = dy, -dx
        tubo(c, [(cx, cy, cz), (cx + dx * 0.78 * e, cy + dy * 0.78 * e, cz)], [0.028 * e], k[2], 6)
        q = [(0.2, 0.0), (0.2, 0.22), (0.76, 0.22), (0.76, 0.0)]
        prisma(c, [(cx + (dx * u + px * v) * e, cy + (dy * u + py * v) * e) for u, v in q], 0.03 * e, k[3], cz - 0.01, 0.0)
        for u in (0.38, 0.57):
            tubo(c, [(cx + dx * u * e, cy + dy * u * e, cz + 0.03 * e), (cx + (dx * u + px * 0.22) * e, cy + (dy * u + py * 0.22) * e, cz + 0.03 * e)], [0.014 * e], k[2], 5)
    bola(c, (cx, cy, cz + 0.04 * e), (0.075 * e, 0.075 * e, 0.06 * e), k[4], seg=10, aneis=7)


def _pinheiro(c, x, y, z, e, k, neve=None):
    cone(c, (x, y + 0.08 * e, z), 0.05 * e, 0.05 * e, 0.18 * e, k[0], lados=7)
    for i, (r, h) in enumerate(((0.26, 0.3), (0.2, 0.52), (0.14, 0.72))):
        cone(c, (x, y + h * e, z), r * e, 0.01, 0.34 * e, k[1] if i % 2 == 0 or neve is None else neve, lados=9)


def atividades():
    """Artes da aba Atividades: os nove cartões da entrada, as viagens, as plantas, o livro e o elixir."""
    # tarefas do dia: 0 tábua · 1 papel · 2 tinta · 3 certo · 4 ouro · 5 lápis · 6 madeira clara · 7 ponta
    c = parte('at_daily')
    _placa(c, 1.6, 2.0, 0.16, -0.06, 0.18, 0, -0.12, -0.08, 0.05)
    _placa(c, 1.32, 1.66, 0.07, 0.06, 0.06, 1, -0.12, -0.14, 0.015)
    _placa(c, 0.62, 0.24, 0.08, 0.12, 0.16, 4, -0.12, 0.86, 0.03)
    _anel(c, -0.12, 1.02, 0.12, 0.12, 0.045, 4, 14)
    for i, y in enumerate((0.36, -0.12, -0.6)):
        _placa(c, 0.3, 0.3, 0.05, 0.11, 0.05, 2, -0.52, y, 0.01)
        _placa(c, 0.2, 0.2, 0.03, 0.14, 0.04, 1, -0.52, y, 0.0)
        tubo(c, [(-0.24, y + 0.06, 0.12), (0.4, y + 0.06, 0.12)], [0.035], 2, 6)
        tubo(c, [(-0.24, y - 0.08, 0.12), (0.16, y - 0.08, 0.12)], [0.026], 2, 6)
        if i < 2:
            tubo(c, [(-0.63, y + 0.02, 0.22), (-0.53, y - 0.1, 0.22), (-0.35, y + 0.2, 0.22)], [0.055], 3, 7)
    tubo(c, [(0.36, -0.72, 0.36), (0.98, 0.42, 0.3)], [0.105], 5, 6)
    tubo(c, [(0.99, 0.44, 0.3), (1.06, 0.58, 0.3)], [0.11], 3, 8)
    tubo(c, [(0.36, -0.72, 0.36), (0.24, -0.94, 0.37)], [0.1, 0.012], 6, 6)
    # contrato: 0 pergaminho · 1 claro · 2 tinta · 3 lacre · 4 lacre claro · 5 fita · 6 pena · 7 pena clara · 8 haste
    c = parte('at_contr')
    prisma(c, [(-0.72, -0.82), (0.62, -0.82), (0.66, -0.3), (0.6, 0.3), (0.66, 0.84), (-0.74, 0.84), (-0.68, 0.3), (-0.76, -0.3)], 0.08, 0, 0, 0.02)
    for y in (0.9, -0.88):
        cone(c, (-0.05, y, 0.05), 0.17, 0.17, 1.56, 1, (0, 0, 90), 14, 0.03)
        for s in (-1, 1):
            cone(c, (-0.05 + s * 0.79, y, 0.05), 0.1, 0.1, 0.05, 8, (0, 0, 90), 12)
    for i, y in enumerate((0.54, 0.32, 0.1, -0.12)):
        tubo(c, [(-0.5, y, 0.06), ((0.4, 0.28, 0.42, 0.0)[i], y, 0.06)], [0.032], 2, 6)
    prisma(c, [(-0.46, -0.36), (-0.36, -0.98), (-0.24, -0.84), (-0.1, -0.94), (-0.2, -0.36)], 0.05, 5, 0.12, 0.0)
    prisma(c, [(math.cos(i / 20 * math.tau) * (0.29 + 0.03 * (i % 2)) - 0.3, math.sin(i / 20 * math.tau) * (0.29 + 0.03 * (i % 2)) - 0.38) for i in range(20)], 0.14, 3, 0.2, 0.03)
    prisma(c, _estrela(-0.3, -0.38, 0.19), 0.05, 4, 0.29, 0.01)
    prisma(c, [(0.2, -0.5), (0.5, -0.42), (0.86, 0.04), (1.08, 0.56), (1.06, 1.06), (0.66, 0.8), (0.36, 0.36), (0.2, -0.1)], 0.09, 6, 0.34, 0.03)
    prisma(c, [(0.24, -0.44), (0.62, 0.18), (1.03, 0.98), (0.66, 0.74), (0.38, 0.32), (0.24, -0.08)], 0.05, 7, 0.42, 0.01)
    tubo(c, [(0.02, -0.86, 0.42), (0.32, -0.3, 0.46), (0.9, 0.7, 0.45)], [0.045, 0.045, 0.018], 8, 7)
    # cofre: 0 aço · 1 aço claro · 2 ouro · 3 porta · 4 a 6 cristal · 7 aço escuro
    c = parte('at_cofre')
    bloco(c, (0, 0.02, -0.2), (1.9, 1.84, 1.0), 0, borda=0.1, borda_cor=1)
    for s in (-1, 1):
        bloco(c, (s * 0.62, -0.98, -0.1), (0.36, 0.18, 0.7), 7, borda=0.04)
        for t in (-1, 1):
            bola(c, (s * 0.77, 0.02 + t * 0.74, 0.31), (0.07, 0.07, 0.05), 2, seg=9, aneis=6)
    prisma(c, _disco(0.8, 32, 0, 0.02), 0.12, 2, 0.36, 0.03)
    prisma(c, _disco(0.67, 32, 0, 0.02), 0.12, 3, 0.43, 0.03)
    for i in range(6):
        a = math.radians(30 + i * 60)
        tubo(c, [(math.cos(a) * 0.3, 0.02 + math.sin(a) * 0.3, 0.54), (math.cos(a) * 0.54, 0.02 + math.sin(a) * 0.54, 0.54)], [0.05], 2, 7)
        bola(c, (math.cos(a) * 0.55, 0.02 + math.sin(a) * 0.55, 0.55), (0.08, 0.08, 0.07), 2, seg=9, aneis=6)
    _anel(c, 0, 0.02, 0.54, 0.31, 0.055, 2, 22)
    prisma(c, [(0, -0.24), (0.2, 0.02), (0, 0.3), (-0.2, 0.02)], 0.14, 5, 0.56, 0.05)
    prisma(c, [(0, -0.1), (0.08, 0.02), (0, 0.16), (-0.08, 0.02)], 0.05, 4, 0.65, 0.01)
    for y in (0.5, -0.46):
        cone(c, (-0.97, y, 0.24), 0.09, 0.09, 0.3, 2, lados=10, borda=0.02)
    # mochila: 0 couro · 1 couro claro · 2 couro escuro · 3 ouro · 4 manta · 5 manta clara · 6 mapa · 7 tinta · 8 cordão
    c = parte('at_exp')
    bola(c, (-0.08, -0.3, 0), (0.86, 0.78, 0.52), 0, seg=22, aneis=14, forma=lambda x, y, z: (max(-0.9, min(0.9, x * 1.06)), max(-0.88, y), z))
    bola(c, (-0.08, 0.14, 0.02), (0.88, 0.56, 0.58), 1, seg=22, aneis=14, forma=lambda x, y, z: (max(-0.92, min(0.92, x * 1.06)), max(-0.45, y), z))
    cone(c, (-0.08, 0.84, -0.02), 0.27, 0.27, 1.6, 4, (0, 0, 90), 16, 0.04)
    for x in (-0.52, 0.36):
        cone(c, (x, 0.84, -0.02), 0.285, 0.285, 0.13, 2, (0, 0, 90), 16)
    for s in (-1, 1):
        prisma(c, _disco(0.17, 14, -0.08 + s * 0.8, 0.84), 0.02, 5, -0.02, 0.0, rot=(0, 0, 0))
        tubo(c, [(-0.08 + s * 0.4, 0.5, 0.42), (-0.08 + s * 0.42, 0.1, 0.62), (-0.08 + s * 0.42, -0.3, 0.6)], [0.07], 2, 8)
        _placa(c, 0.26, 0.22, 0.05, 0.66, 0.08, 3, -0.08 + s * 0.42, -0.2, 0.02)
    _placa(c, 0.72, 0.46, 0.12, 0.5, 0.18, 1, -0.08, -0.68, 0.04)
    bloco(c, (-0.08, -0.52, 0.6), (0.74, 0.1, 0.1), 2, borda=0.02)
    prisma(c, [(0.18, -1.0), (1.02, -0.86), (1.12, -0.1), (0.94, -0.16), (0.72, -0.08), (0.5, -0.2), (0.28, -0.14)], 0.05, 6, 0.74, 0.01)
    tubo(c, [(0.38, -0.78, 0.8), (0.56, -0.5, 0.8), (0.74, -0.62, 0.8), (0.88, -0.4, 0.8)], [0.032], 7, 6)
    for s in (-1, 1):
        tubo(c, [(0.88 - 0.09, -0.32 - s * 0.09, 0.8), (0.88 + 0.09, -0.32 + s * 0.09, 0.8)], [0.035], 8, 6)
    # vaso com flor: 0 vaso · 1 borda · 2 terra · 3 folha · 4 folha clara · 5 pétala · 6 pétala clara · 7 miolo · 8 botão
    c = parte('at_gar')
    cone(c, (0, -0.72, 0), 0.4, 0.58, 0.66, 0, lados=20, borda=0.04)
    cone(c, (0, -0.36, 0), 0.68, 0.68, 0.2, 1, lados=20, borda=0.04)
    cone(c, (0, -0.25, 0), 0.58, 0.58, 0.05, 2, lados=20)
    tubo(c, [(0, -0.26, 0), (0.05, 0.1, 0), (0, 0.4, 0)], [0.07, 0.06, 0.05], 3, 8)
    for s, y, g in ((-1, 0.0, 28), (1, -0.1, -28)):
        bola(c, (s * 0.38, y, 0.08), (0.36, 0.13, 0.2), 4, (0, 0, -g), 12, 8)
    for i in range(6):
        a = math.radians(i * 60)
        bola(c, (math.sin(a) * 0.36, 0.56 + math.cos(a) * 0.36, 0.05), (0.2, 0.28, 0.1), 5 + i % 2, (0, 0, -math.degrees(a)), 12, 8)
    bola(c, (0, 0.56, 0.14), (0.21, 0.21, 0.13), 7, seg=14, aneis=9)
    for x, y in ((-0.62, 0.42), (0.7, 0.3)):
        tubo(c, [(x * 0.2, -0.24, -0.05), (x * 0.85, y - 0.3, -0.05), (x, y, -0.05)], [0.045], 3, 7)
        bola(c, (x, y + 0.08, -0.04), (0.13, 0.17, 0.12), 8, seg=10, aneis=8)
    # livro: 0 capa · 1 capa clara · 2 folhas · 3 ouro · 4 fita
    c = parte('at_livro')
    _placa(c, 1.62, 2.02, 0.12, -0.28, 0.1, 0, 0.02, 0, 0.03)
    bloco(c, (0.04, 0, -0.04), (1.46, 1.84, 0.4), 2, borda=0.02)
    for i in range(4):
        bloco(c, (0.05, 0, -0.18 + i * 0.09), (1.49, 1.87, 0.02), 3, borda=0)
    _placa(c, 1.62, 2.02, 0.12, 0.22, 0.1, 0, 0.02, 0, 0.03)
    cone(c, (-0.79, 0, -0.03), 0.3, 0.3, 2.02, 0, lados=14, borda=0.02)
    _placa(c, 1.14, 1.62, 0.1, 0.28, 0.05, 1, 0.12, 0, 0.02)
    prisma(c, _disco(0.5, 28, 0.12, 0.08), 0.05, 0, 0.32, 0.01)
    _anel(c, 0.12, 0.08, 0.34, 0.5, 0.045, 3, 26)
    for x in (-0.53, 0.77):
        for y in (-0.92, 0.92):
            s, t = (1 if x < 0 else -1), (1 if y < 0 else -1)
            q = [(x, y), (x + s * 0.3, y), (x, y + t * 0.3)]
            prisma(c, q if s * t > 0 else q[::-1], 0.07, 3, 0.3, 0.0)
    prisma(c, [(0.4, -1.2), (0.5, -1.1), (0.6, -1.2), (0.6, -0.9), (0.4, -0.9)], 0.04, 4, -0.02, 0.0)
    for y in (-0.6, 0.6):
        cone(c, (-0.79, y, -0.03), 0.32, 0.32, 0.09, 3, lados=14)
    # elixir: 0 vidro · 1 líquido · 2 líquido claro · 3 rolha · 4 ouro · 5 brilho
    c = parte('at_frasco')
    bola(c, (0, -0.34, 0), (0.78, 0.72, 0.6), 1, seg=24, aneis=15, forma=lambda x, y, z: (x, max(-0.86, y), z))
    cone(c, (0, 0.5, 0), 0.27, 0.24, 0.56, 0, lados=18, borda=0.02)
    cone(c, (0, 0.22, 0), 0.42, 0.28, 0.16, 1, lados=18)
    cone(c, (0, 0.78, 0), 0.33, 0.33, 0.14, 4, lados=18, borda=0.03)
    cone(c, (0, 0.95, 0), 0.2, 0.24, 0.26, 3, lados=14, borda=0.04)
    _anel(c, 0, 0.3, 0, 0.0, 0.001, 4, 6)
    tubo(c, [(math.cos(i / 22 * math.tau) * 0.33, 0.28, math.sin(i / 22 * math.tau) * 0.3) for i in range(22)], [0.05], 4, 7, fechado=True)
    for x, y, r in ((-0.34, -0.56, 0.1), (0.3, -0.68, 0.075), (0.4, -0.3, 0.12), (-0.14, -0.8, 0.06)):
        bola(c, (x, y, 0.5), (r, r, 0.05), 2, seg=10, aneis=6)
    tubo(c, [(-0.55, -0.42, 0.42), (-0.56, -0.14, 0.38), (-0.38, 0.1, 0.4)], [0.045, 0.06, 0.03], 5, 7)
    prisma(c, _estrela(0.02, -0.3, 0.27), 0.08, 5, 0.6, 0.02)
    # vila: 0 grama · 1 terra · 2 parede · 3 telhado · 4 madeira · 5 vela · 6 ouro · 7 folha · 8 telhado 2 · 9 caminho
    c = parte('at_reino')
    cone(c, (0, -0.72, 0), 1.1, 1.1, 0.16, 0, lados=30, borda=0.05)
    cone(c, (0, -0.95, 0), 0.72, 1.04, 0.32, 1, lados=16, borda=0.02)
    prisma(c, [(-0.3, -0.75), (0.3, -0.75), (0.14, -0.6), (-0.16, -0.6)], 0.05, 9, 0.99, 0.0)
    _moinho(c, 0.34, -0.66, -0.2, 1.28, (2, 3, 4, 5, 6), pas=False)
    for x, z, e, t in ((-0.58, 0.2, 1.0, 8), (-0.1, 0.62, 0.78, 3)):
        bloco(c, (x, -0.64 + 0.24 * e, z), (0.6 * e, 0.48 * e, 0.5 * e), 2, borda=0.02)
        prisma(c, [(x - 0.4 * e, -0.64 + 0.46 * e), (x + 0.4 * e, -0.64 + 0.46 * e), (x, -0.64 + 0.9 * e)], 0.62 * e, t, z, 0.02)
        _placa(c, 0.16 * e, 0.28 * e, 0.05 * e, z + 0.26 * e, 0.04, 4, x, -0.64 + 0.15 * e, 0.0)
    for x, z, r in ((-0.98, -0.1, 0.24), (0.9, 0.42, 0.2)):
        tubo(c, [(x, -0.66, z), (x, -0.4, z)], [0.05], 4, 6)
        bola(c, (x, -0.24, z), (r, r * 1.1, r), 7, seg=10, aneis=7)
    c = parte('at_pas')  # as pás do moinho, à parte para girarem no cartão: mesmas cores da vila
    _moinho(c, 0, -0.8 * 1.2, -0.36 * 1.2, 1.2, (0, 1, 2, 3, 4), casa=False)
    # máscara: 0 rosa · 1 roxo · 2 ouro · 3 escuro · 4 a 6 penas · 7 gema
    c = parte('at_fest')
    for i, (x, g, h, k) in enumerate(((-0.42, 34, 0.86, 4), (-0.22, 17, 1.08, 5), (0, 0, 1.2, 6), (0.22, -17, 1.08, 5), (0.42, -34, 0.86, 4))):
        a = math.radians(-g)
        d = (math.sin(a), math.cos(a))
        bola(c, (x + d[0] * h * 0.52, 0.12 + d[1] * h * 0.52, -0.12 - abs(x) * 0.2), (0.16, h * 0.52, 0.06), k, (0, 0, g), 12, 10)
        tubo(c, [(x, 0.1, 0.0 - abs(x) * 0.2), (x + d[0] * h * 0.9, 0.12 + d[1] * h * 0.9, -0.02 - abs(x) * 0.2)], [0.022], 2, 5)
    lado = [(0.0, -0.32), (0.2, -0.52), (0.52, -0.62), (0.84, -0.46), (1.02, -0.12), (1.1, 0.3), (0.72, 0.28), (0.36, 0.3), (0, 0.22)]
    prisma(c, lado, 0.16, 0, 0.12, 0.04)
    prisma(c, [(-x, y) for x, y in lado][::-1], 0.16, 1, 0.12, 0.04)
    for s in (-1, 1):
        olho = [(s * 0.5 + math.cos(i / 18 * math.tau) * 0.24, -0.1 + math.sin(i / 18 * math.tau) * 0.15 + s * math.cos(i / 18 * math.tau) * 0.05) for i in range(18)]
        prisma(c, olho, 0.06, 3, 0.2, 0.0)
        tubo(c, [(x, y, 0.23) for x, y in olho], [0.035], 2, 6, fechado=True)
        bola(c, (s * 0.86, 0.12, 0.22), (0.06, 0.06, 0.04), 2, seg=9, aneis=6)
    prisma(c, [(0, -0.02), (0.13, 0.17), (0, 0.38), (-0.13, 0.17)], 0.12, 7, 0.26, 0.04)
    for s in (-1, 1):
        tubo(c, [(s * 0.96, -0.12, 0.06), (s * 1.02, -0.5, 0.05), (s * 0.9, -0.76, 0.06), (s * 1.02, -1.04, 0.05)], [0.05, 0.06, 0.05, 0.02], 6, 7)

    # pinheiro de Natal: 0 folha · 1 folha clara · 2 tronco · 3 ouro · 4 vermelho · 5 azul · 6 neve
    c = parte('at_natal')
    cone(c, (0, -0.94, 0), 0.16, 0.16, 0.3, 2, lados=10)
    for i, (y, r, h) in enumerate(((-0.5, 0.92, 0.76), (-0.02, 0.72, 0.7), (0.44, 0.5, 0.64))):
        cone(c, (0, y, 0), r, 0.05, h, i % 2, (0, i * 15, 0), 14, 0.03, 6)
    for x, y, z, k in ((-0.5, -0.62, 0.62, 4), (0.05, -0.56, 0.72, 3), (0.56, -0.6, 0.56, 5), (-0.3, -0.12, 0.56, 5), (0.3, -0.08, 0.56, 4), (-0.08, 0.36, 0.38, 3), (0.72, -0.72, 0.3, 3), (0.2, 0.42, 0.34, 5)):
        bola(c, (x, y, z), (0.11, 0.11, 0.11), k, seg=10, aneis=8)
    prisma(c, _estrela(0, 0.92, 0.26), 0.12, 3, 0, 0.03)
    for x, k, e in ((-0.66, 4, 0.36), (0.6, 5, 0.3)):
        bloco(c, (x, -0.94, 0.7), (e, e * 0.8, e), k, borda=0.02)
        bloco(c, (x, -0.94, 0.7), (e * 0.24, e * 0.84, e * 1.04), 3, borda=0)

    # viagens: 0 topo · 1 terra · 2 em diante, de cada lugar
    def ilha(c, r=1.1):
        cone(c, (0, -0.72, 0), r, r, 0.16, 0, lados=30, borda=0.05)
        cone(c, (0, -0.96, 0), r * 0.6, r * 0.95, 0.34, 1, lados=13, borda=0.02)
    c = parte('at_bosque')  # 2 pé · 3 chapéu · 4 pinta · 5 folha · 6 chapéu azul · 7 madeira
    ilha(c)
    for x, z, e, k in ((-0.24, -0.05, 1.0, 3), (0.56, 0.2, 0.62, 6), (-0.78, 0.36, 0.42, 3)):
        cone(c, (x, -0.64 + 0.38 * e, z), 0.2 * e, 0.14 * e, 0.78 * e, 2, lados=12, borda=0.03 * e)
        bola(c, (x, -0.64 + 0.78 * e, z), (0.62 * e, 0.52 * e, 0.56 * e), k, seg=20, aneis=12, forma=lambda a, b, d: (a, max(b, -0.08), d))
        for a, b, r in ((-0.3, 0.26, 0.1), (0.1, 0.36, 0.13), (0.38, 0.14, 0.09), (-0.05, 0.12, 0.08)):
            bola(c, (x + a * e, -0.64 + (0.78 + b) * e, z + 0.44 * e), (r * e, r * e, 0.07 * e), 4, seg=9, aneis=6)
    for x, z, e in ((0.86, -0.42, 0.95), (-0.95, -0.35, 0.85), (0.4, -0.6, 1.15)):
        _pinheiro(c, x, -0.66, z, e, (7, 5))
    c = parte('at_ruinas')  # 2 pedra · 3 pedra clara · 4 musgo · 5 runa · 6 cristal
    ilha(c)
    for i, (x, z, h) in enumerate(((-0.72, 0.0, 1.3), (-0.12, -0.24, 1.3), (0.5, -0.1, 0.72), (0.88, 0.22, 0.34))):
        bloco(c, (x, -0.58, z), (0.38, 0.14, 0.38), 3, borda=0.03)
        cone(c, (x, -0.52 + h / 2, z), 0.15, 0.14, h, 2, lados=10, borda=0.02)
        if i < 2:
            bloco(c, (x, -0.52 + h + 0.05, z), (0.36, 0.13, 0.36), 3, borda=0.03)
    bloco(c, (-0.42, 0.95, -0.12), (1.06, 0.2, 0.38), 2, (0, 21, 0), 0.04, 3)
    for x, y, z, r in ((-0.6, 1.07, -0.02, 0.17), (0.5, 0.2, -0.1, 0.14), (0.1, -0.62, 0.7, 0.2), (-0.96, -0.62, 0.4, 0.16)):
        bola(c, (x, y, z), (r, r * 0.45, r), 4, seg=10, aneis=6)
    pedra(c, (0.42, -0.46, 0.52), (0.5, 0.46, 0.34), 2, 3, 5)
    prisma(c, _disco(0.12, 14, 0.42, -0.44), 0.05, 5, 0.72, 0.01)
    cristal(c, (-0.42, -0.6, 0.3), 0.62, 0.14, (6, 6, 5), (0, 10, 6))
    c = parte('at_picos')  # 2 rocha · 3 rocha clara · 4 neve · 5 pinheiro · 6 madeira · 7 bandeira
    ilha(c)
    for x, z, r, h in ((-0.1, -0.18, 0.72, 1.62), (0.62, 0.0, 0.46, 1.02), (-0.72, 0.1, 0.42, 0.86)):
        cone(c, (x, -0.64 + h / 2, z), r, 0.03, h, 2 if x < 0.3 else 3, (0, x * 60, 0), 7)
        cone(c, (x, -0.64 + h * 0.81, z), r * 0.42, 0.02, h * 0.4, 4, (0, x * 60, 0), 7)
    for x, z, e in ((-0.36, 0.62, 0.72), (0.3, 0.7, 0.62), (0.9, 0.46, 0.6)):
        _pinheiro(c, x, -0.66, z, e, (6, 5), 4)
    tubo(c, [(-0.1, 0.9, -0.18), (-0.1, 1.24, -0.18)], [0.022], 6, 6)
    prisma(c, [(-0.09, 1.0), (0.22, 1.11), (-0.09, 1.22)], 0.04, 7, -0.18, 0.0)
    c = parte('at_lago')  # 2 água · 3 água clara · 4 folha · 5 flor · 6 miolo · 7 lua · 8 junco · 9 pedra
    ilha(c)
    cone(c, (0, -0.63, 0.06), 0.86, 0.86, 0.05, 2, lados=28)
    for r, x, z in ((0.3, 0.3, 0.1), (0.5, 0.3, 0.1)):
        tubo(c, [(x + math.cos(i / 22 * math.tau) * r, -0.6, z + math.sin(i / 22 * math.tau) * r * 0.7) for i in range(22)], [0.016], 3, 5, fechado=True)
    for x, z, r, f in ((-0.4, 0.42, 0.24, 1), (0.42, 0.62, 0.17, 0), (-0.62, 0.02, 0.17, 0), (0.62, -0.1, 0.2, 1)):
        cone(c, (x, -0.58, z), r, r, 0.04, 4, lados=14)
        if f:
            for i in range(6):
                a = i / 6 * math.tau
                bola(c, (x + math.cos(a) * 0.1, -0.46, z + math.sin(a) * 0.1), (0.06, 0.13, 0.05), 5, (math.degrees(math.sin(a)) * 0.5, 0, -math.degrees(math.cos(a)) * 0.5), 8, 6)
            bola(c, (x, -0.46, z), (0.06, 0.06, 0.06), 6, seg=8, aneis=6)
    fora = [(0.12 + math.cos(math.radians(a)) * 0.44, 0.52 + math.sin(math.radians(a)) * 0.44) for a in range(55, 306, 10)]
    dentro = [(0.3 + math.cos(math.radians(a)) * 0.36, 0.52 + math.sin(math.radians(a)) * 0.36) for a in range(280, 79, -10)]
    prisma(c, fora + dentro, 0.12, 7, -0.3, 0.02)
    for x, z, h in ((-0.9, -0.34, 0.9), (-0.74, -0.5, 1.15), (0.88, -0.38, 1.0), (1.0, -0.14, 0.7)):
        tubo(c, [(x, -0.66, z), (x + 0.03, -0.66 + h, z)], [0.024], 4, 6)
        cone(c, (x + 0.03, -0.66 + h, z), 0.055, 0.055, 0.26, 8, lados=8, borda=0.02)
    for i, (x, z) in enumerate(((0.96, 0.4), (-0.98, 0.36), (0.1, 1.0))):
        pedra(c, (x, -0.6, z), (0.28, 0.22, 0.24), 9, 9, i + 3)

    # jardim: 0 madeira · 1 madeira clara · 2 terra · 3 terra clara
    c = parte('at_terra')
    bloco(c, (0, -0.86, 0), (1.9, 0.34, 1.2), 0, borda=0.05, borda_cor=1)
    bloco(c, (0, -0.7, 0), (1.66, 0.1, 0.98), 2, borda=0.02)
    for i in range(3):
        bola(c, (-0.52 + i * 0.52, -0.66, 0.1), (0.24, 0.09, 0.36), 3, seg=12, aneis=7)
    c = parte('at_broto')  # 0 caule · 1 folha
    tubo(c, [(0, -0.66, 0.1), (0.02, -0.44, 0.1), (0, -0.24, 0.1)], [0.055, 0.045], 0, 7)
    for s in (-1, 1):
        bola(c, (s * 0.22, -0.14, 0.12), (0.24, 0.1, 0.14), 1, (0, 0, s * 28), 12, 8)
    # plantas: 0 caule · 1 folha · 2 em diante, a flor
    c = parte('at_p_luz')  # 2 luz · 3 luz clara · 4 cálice
    for x, h, r in ((-0.44, 0.86, 0.2), (0.02, 1.3, 0.27), (0.46, 0.98, 0.21)):
        tubo(c, [(x * 0.3, -0.66, 0.1), (x * 0.9, -0.66 + h * 0.55, 0.1), (x, -0.66 + h, 0.1)], [0.05, 0.04], 0, 7)
        cone(c, (x, -0.62 + h, 0.1), 0.1, 0.17, 0.12, 4, lados=10)
        bola(c, (x, -0.6 + h + r, 0.1), (r, r * 1.12, r), 2, seg=14, aneis=10)
        bola(c, (x - r * 0.3, -0.6 + h + r * 1.4, 0.1 + r * 0.8), (r * 0.3, r * 0.36, r * 0.2), 3, seg=8, aneis=6)
    for s in (-1, 1):
        bola(c, (s * 0.36, -0.52, 0.2), (0.34, 0.1, 0.16), 1, (0, 0, s * 22), 12, 8)
    c = parte('at_p_cogu')  # 2 pé · 3 chapéu · 4 pinta
    for x, z, e in ((-0.14, 0.0, 1.0), (0.52, 0.2, 0.66), (-0.62, 0.24, 0.5)):
        cone(c, (x, -0.68 + 0.32 * e, z), 0.18 * e, 0.13 * e, 0.66 * e, 2, lados=12, borda=0.03 * e)
        bola(c, (x, -0.68 + 0.66 * e, z), (0.52 * e, 0.5 * e, 0.46 * e), 3, seg=18, aneis=12, forma=lambda a, b, d: (a, max(b, -0.08), d))
        for a, b, r in ((-0.24, 0.24, 0.09), (0.08, 0.34, 0.11), (0.31, 0.12, 0.075), (-0.03, 0.12, 0.06)):
            bola(c, (x + a * e, -0.68 + (0.66 + b) * e, z + 0.36 * e), (r * e, r * e, 0.06 * e), 4, seg=9, aneis=6)
    c = parte('at_p_estrela')  # 2 pétala · 3 pétala clara · 4 miolo
    tubo(c, [(0, -0.66, 0.1), (0.05, -0.2, 0.08), (0, 0.2, 0.05)], [0.06, 0.05], 0, 8)
    for s, y in ((-1, -0.3), (1, -0.42)):
        bola(c, (s * 0.32, y, 0.14), (0.34, 0.12, 0.17), 1, (0, 0, s * 26), 12, 8)
    prisma(c, _estrela(0, 0.36, 0.66), 0.14, 2, 0.1, 0.05)
    prisma(c, _estrela(0, 0.36, 0.4), 0.06, 3, 0.2, 0.02)
    bola(c, (0, 0.36, 0.22), (0.15, 0.15, 0.1), 4, seg=12, aneis=8)
    c = parte('at_p_lirio')  # 2 pétala · 3 pétala clara · 4 miolo
    for x, h, e in ((0, 0.86, 1.0), (-0.56, 0.56, 0.58), (0.56, 0.62, 0.62)):
        tubo(c, [(x * 0.2, -0.66, 0.05), (x * 0.9, -0.66 + h * 0.6, 0.05), (x, -0.66 + h, 0.05)], [0.05, 0.04], 0, 7)
        for i, (g, k) in enumerate(((46, 2), (-46, 2), (22, 3), (-22, 3), (0, 2))):
            a = math.radians(-g)
            bola(c, (x + math.sin(a) * 0.34 * e, -0.66 + h + math.cos(a) * 0.34 * e, 0.0 + (0.05 if k == 3 else 0.1) + (0.08 if g == 0 else 0)), (0.15 * e, 0.4 * e, 0.09 * e), k, (0, 0, g), 12, 9)
        bola(c, (x, -0.62 + h, 0.12), (0.11 * e, 0.12 * e, 0.12 * e), 4, seg=10, aneis=7)
    for s in (-1, 1):
        bola(c, (s * 0.38, -0.54, 0.22), (0.38, 0.09, 0.15), 1, (0, 0, s * 18), 12, 8)


def sala_atividades():
    """Sala do alto de Atividades: a praça do castelo, com o quadro de avisos, a barraca, o moinho e as bandeirinhas."""
    # céu e morros: 0 céu · 1 nuvem · 2 morro longe · 3 morro perto · 4 muralha · 5 muralha clara · 6 telhado
    c = parte('sala_at_ceu')
    bloco(c, (0, 1.5, -1.6), (13, 4.6, 0.1), 0, borda=0)
    for x, y, e in ((-3.2, 2.0, 1.0), (1.0, 2.02, 0.8), (3.5, 1.86, 0.9)):
        for a, b, r in ((-0.36, 0, 0.22), (0, 0.08, 0.31), (0.38, 0, 0.23)):
            bola(c, (x + a * e, y + b * e, -1.5), (r * 1.25 * e, r * e, 0.04), 1, seg=14, aneis=8)
    for x, r, h, k in ((-3.6, 2.2, 1.1, 2), (0.4, 2.5, 1.0, 2), (4.2, 2.0, 1.2, 2), (-1.6, 2.0, 0.74, 3), (2.6, 2.4, 0.7, 3)):
        bola(c, (x, 0, -1.45 if k == 2 else -1.2), (r, h, 0.05), k, seg=30, aneis=14)
    for i in range(10):
        bloco(c, (-5.0 + i * 1.1, 0.3, -1.0), (1.08, 0.5, 0.16), 4, borda=0.03, borda_cor=5)
        for t in (-0.36, 0, 0.36):
            bloco(c, (-5.0 + i * 1.1 + t, 0.62, -1.0), (0.2, 0.16, 0.18), 5, borda=0)
    for x in (-1.4, 3.95):
        cone(c, (x, 0.62, -0.98), 0.3, 0.27, 1.24, 4, lados=12, borda=0.03)
        cone(c, (x, 1.24, -0.98), 0.35, 0.35, 0.14, 5, lados=12, borda=0.02)
        cone(c, (x, 1.6, -0.98), 0.38, 0.01, 0.6, 6, lados=12)
    # chão: 0 pedra · 1 pedra clara · 2 grama
    c = parte('sala_at_chao')
    r = random.Random(4)
    for i in range(5):
        x = -5.4
        while x < 5.2:
            w = r.uniform(0.5, 0.86)
            bloco(c, (x + w / 2, -0.06, -0.8 + i * 0.42), (w - 0.03, 0.12, 0.39), r.choice((0, 0, 1)), borda=0.03, borda_cor=1)
            x += w
    # quadro de avisos: 0 madeira · 1 madeira clara · 2 papel · 3 tinta · 4 alfinete · 5 lacre · 6 telhado
    c = parte('sala_at_quadro')
    X, Z = 0.62, -0.25
    for s in (-1, 1):
        bloco(c, (X + s * 0.74, 0.82, Z), (0.14, 1.64, 0.14), 0, borda=0.03)
    bloco(c, (X, 1.02, Z), (1.36, 0.94, 0.1), 1, borda=0.03)
    for y in (0.56, 1.48):
        bloco(c, (X, y, Z + 0.03), (1.4, 0.1, 0.14), 0, borda=0.02)
    prisma(c, [(X - 1.0, 1.6), (X + 1.0, 1.6), (X, 2.0)], 0.44, 6, Z, 0.03)
    for x, y, w, h, g in ((-0.38, 1.08, 0.46, 0.6, 3), (0.12, 1.16, 0.38, 0.44, -4), (0.5, 0.98, 0.3, 0.42, 3), (0.1, 0.78, 0.32, 0.2, 2)):
        bloco(c, (X + x, y, Z + 0.08), (w, h, 0.03), 2, (0, 0, g), 0.005)
        for t in range(3 if h > 0.3 else 1):
            tubo(c, [(X + x - w * 0.32, y + h * 0.18 - t * 0.1, Z + 0.11), (X + x + w * 0.3, y + h * 0.18 - t * 0.1, Z + 0.11)], [0.014], 3, 5)
        bola(c, (X + x, y + h * 0.4, Z + 0.12), (0.035, 0.035, 0.03), 4, seg=8, aneis=6)
    prisma(c, _disco(0.075, 12, X - 0.25, 0.88), 0.04, 5, Z + 0.12, 0.01)
    # barraca: 0 madeira · 1 madeira clara · 2 listra · 3 listra clara · 4 maçã · 5 laranja · 6 folha · 7 pote
    c = parte('sala_at_barraca')
    X, Z = 2.42, -0.2
    bloco(c, (X, 0.34, Z + 0.1), (1.5, 0.62, 0.5), 0, borda=0.03, borda_cor=1)
    for i in range(5):
        bloco(c, (X - 0.6 + i * 0.3, 0.32, Z + 0.36), (0.27, 0.52, 0.04), 1, borda=0.02)
    bloco(c, (X, 0.68, Z + 0.12), (1.66, 0.09, 0.66), 1, borda=0.03)
    for s in (-1, 1):
        tubo(c, [(X + s * 0.74, 0.0, Z - 0.12), (X + s * 0.74, 1.6, Z - 0.12)], [0.05], 0, 8)
    for i in range(7):
        x = X - 0.9 + i * 0.257
        k = 2 + i % 2
        bloco(c, (x + 0.128, 1.62, Z + 0.1), (0.257, 0.06, 0.86), k, (24, 0, 0), 0)
        cone(c, (x + 0.128, 1.4, Z + 0.49), 0.128, 0.128, 0.05, k, (90, 0, 0), 14)
    for x0, k in ((-0.46, 4), (0.12, 5)):
        bloco(c, (X + x0, 0.78, Z + 0.16), (0.5, 0.14, 0.4), 0, borda=0.02, borda_cor=1)
        for a, b, d in ((-0.14, 0.88, 0.26), (0.02, 0.88, 0.28), (0.17, 0.88, 0.24), (-0.07, 0.99, 0.2), (0.1, 0.99, 0.2)):
            bola(c, (X + x0 + a, b, Z + d), (0.085, 0.08, 0.085), k, seg=10, aneis=7)
    cone(c, (X + 0.6, 0.84, Z + 0.2), 0.12, 0.14, 0.24, 7, lados=12, borda=0.02)
    for s in (-1, 0, 1):
        bola(c, (X + 0.6 + s * 0.08, 1.04, Z + 0.2), (0.06, 0.13, 0.05), 6, (0, 0, -s * 24), 8, 6)
    # moinho ao fundo: 0 parede · 1 telhado · 2 madeira · 3 vela · 4 ouro
    c = parte('sala_at_moinho')
    _moinho(c, -0.62, 0.5, -1.02, 1.2, (0, 1, 2, 3, 4))
    # bandeirinhas: 0 cordão · 1 a 4 cores
    c = parte('sala_at_festa')
    for x0, x1, y0, y1 in ((-0.9, 1.7, 2.3, 2.3), (1.7, 4.4, 2.3, 2.2)):
        P = [(x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12 - math.sin(i / 12 * math.pi) * 0.2, 0.1) for i in range(13)]
        tubo(c, P, [0.014], 0, 5)
        for i in range(1, 12):
            x, y, z = P[i]
            prisma(c, [(x - 0.08, y), (x - 0.08, y - 0.2), (x, y - 0.13), (x + 0.08, y - 0.2), (x + 0.08, y)], 0.02, 1 + i % 4, z, 0.0)
    # lampião e caixas: 0 ferro · 1 luz · 2 madeira · 3 madeira clara · 4 cristal · 5 cristal claro
    c = parte('sala_at_lampiao')
    X, Z = 3.62, 0.1
    cone(c, (X, 0.07, Z), 0.17, 0.13, 0.14, 0, lados=10, borda=0.02)
    tubo(c, [(X, 0.1, Z), (X, 1.3, Z)], [0.045], 0, 8)
    bloco(c, (X, 1.5, Z), (0.24, 0.32, 0.24), 1, borda=0.02)
    for a in (-1, 1):
        for b in (-1, 1):
            tubo(c, [(X + a * 0.13, 1.32, Z + b * 0.13), (X + a * 0.13, 1.68, Z + b * 0.13)], [0.022], 0, 5)
    cone(c, (X, 1.3, Z), 0.2, 0.2, 0.05, 0, lados=12)
    cone(c, (X, 1.79, Z), 0.25, 0.03, 0.22, 0, lados=8)
    bloco(c, (-0.52, 0.2, 0.0), (0.46, 0.4, 0.4), 2, (0, 14, 0), 0.05, 3)
    for x, h, g in ((-0.62, 0.34, 10), (-0.48, 0.46, -4), (-0.38, 0.3, -16)):
        cristal(c, (x, 0.38, 0.0), h, 0.09, (4, 5, 5), (0, 12, g))


def _leva(tris, M):
    """Leva faces já prontas para outro lugar."""
    return [([M @ v for v in vs], k) for vs, k in tris]


def acessorios():
    """Acessórios da raposa que já existiam no jogo, nos mesmos lugares da cabeça e do pescoço."""
    def anel(c, y, r, g, cor, n=22, k=1.0):
        tubo(c, [(math.cos(i / n * math.tau) * r, y, math.sin(i / n * math.tau) * r * k) for i in range(n)], [g], cor, 7, fechado=True)
    # laço: 0 fita · 1 dobra · 2 nó
    c = parte('ch_laco')
    for s in (-1, 1):
        prisma(c, [(s * x, y) for x, y in ((0.01, -0.03), (0.08, -0.07), (0.17, -0.1), (0.21, -0.03), (0.21, 0.06), (0.17, 0.12), (0.08, 0.08), (0.01, 0.03))][::s], 0.09, 0, 0, 0.022)
        prisma(c, [(s * x, y) for x, y in ((0.06, -0.022), (0.145, -0.05), (0.16, 0.012), (0.145, 0.07), (0.06, 0.03))][::s], 0.03, 1, 0.045, 0.006)
        prisma(c, [(s * x, y) for x, y in ((0.0, 0.0), (0.05, -0.2), (0.1, -0.15), (0.155, -0.17), (0.06, 0.02))][::s], 0.04, 0, -0.02, 0.01)
    bola(c, (0, 0.004, 0.035), (0.052, 0.058, 0.05), 2, seg=12, aneis=8)
    # gorro: 0 lã · 1 lã clara · 2 pelo
    c = parte('ch_gorro')
    tubo(c, [(0, -0.02, 0), (0, 0.13, 0), (0.02, 0.25, -0.02), (0.1, 0.34, -0.03), (0.2, 0.32, -0.02)], [0.21, 0.19, 0.135, 0.075, 0.04], 0, 14, 14)
    anel(c, 0.125, 0.188, 0.018, 1)
    anel(c, 0.18, 0.166, 0.018, 1)
    for i in range(13):
        a = i / 13 * math.tau
        bola(c, (math.cos(a) * 0.205, -0.01 + 0.008 * (i % 2), math.sin(a) * 0.205), (0.066, 0.062, 0.066), 2, seg=8, aneis=6)
    for x, y, z, r in ((0.23, 0.29, -0.02, 0.07), (0.26, 0.255, 0.01, 0.05), (0.19, 0.26, 0.02, 0.045)):
        bola(c, (x, y, z), (r, r, r), 2, seg=9, aneis=7)
    # coroa de flores: 0 ramo · 1 folha · 2 rosa · 3 amarela · 4 branca · 5 lilás · 6 miolo
    c = parte('ch_flores')
    anel(c, 0, 0.215, 0.026, 0)
    for i in range(9):
        a = i / 9 * math.tau + math.pi / 2
        x, z = math.cos(a), math.sin(a)
        gy = -math.degrees(a)
        bola(c, (math.cos(a + 0.35) * 0.23, 0.02, math.sin(a + 0.35) * 0.23), (0.055, 0.016, 0.03), 1, (0, gy - 20, 24), 8, 5)
        e = 1.2 if i == 0 else 0.92
        fx, fy, fz = x * 0.232, 0.03, z * 0.232
        for k in range(5):
            b = k / 5 * math.tau + 0.3
            u, v = math.cos(b) * 0.042 * e, math.sin(b) * 0.042 * e
            bola(c, (fx - z * u, fy + v, fz + x * u), (0.032 * e, 0.032 * e, 0.032 * e), 2 + (i * 3) % 4, seg=7, aneis=4)
        bola(c, (fx + x * 0.026, fy, fz + z * 0.026), (0.026 * e, 0.026 * e, 0.026 * e), 6 if (i * 3) % 4 != 1 else 4, seg=7, aneis=4)
    # chapéu de aprendiz: 0 pano · 1 pano claro · 2 fita · 3 estrela
    c = parte('ch_chapeu')
    tubo(c, [(0, -0.02, 0), (0, 0.004, 0), (0, 0.02, 0)], [0.27, 0.285, 0.25], 0, 20, 4)
    tubo(c, [(0, 0.0, 0), (0, 0.14, 0), (-0.015, 0.27, -0.02), (-0.08, 0.38, -0.04), (-0.19, 0.4, -0.04)], [0.172, 0.135, 0.095, 0.058, 0.015], 0, 14, 14)
    anel(c, 0.045, 0.168, 0.03, 2)
    prisma(c, _estrela(0, 0.155, 0.075), 0.035, 3, 0.145, 0.006, rot=(-16, 0, 0))
    for a, y, r in ((0.6, 0.2, 0.028), (2.5, 0.21, 0.024), (2.0, 0.3, 0.02)):
        bola(c, (math.cos(a) * 0.115, y, math.sin(a) * 0.115), (r, r, r), 3, seg=8, aneis=5)
    # coroa real: 0 ouro · 1 ouro claro · 2 veludo · 3 rubi · 4 safira
    c = parte('ch_coroa')
    bola(c, (0, 0.045, 0), (0.15, 0.13, 0.15), 2, seg=14, aneis=8)
    cone(c, (0, 0.0, 0), 0.165, 0.178, 0.1, 0, lados=18)
    anel(c, -0.045, 0.17, 0.02, 1)
    anel(c, 0.05, 0.18, 0.016, 1)
    for i in range(6):
        a = i / 6 * math.tau + math.pi / 2
        x, z = math.cos(a), math.sin(a)
        cone(c, (x * 0.178, 0.12, z * 0.178), 0.05, 0.012, 0.16, 0, (0, -math.degrees(a), 0), 4)
        bola(c, (x * 0.18, 0.212, z * 0.18), (0.028, 0.028, 0.028), 1, seg=8, aneis=6)
        bola(c, (x * 0.183, 0.002, z * 0.183), (0.03, 0.034, 0.03), 3 + i % 2, seg=8, aneis=6)
    # cachecol: 0 azul · 1 branco
    c = parte('ch_cachecol')
    for i in range(12):
        a0, a1 = i / 12 * math.tau, (i + 1.04) / 12 * math.tau
        tubo(c, [(math.cos(a0 + (a1 - a0) * k / 3) * 0.2, 0, math.sin(a0 + (a1 - a0) * k / 3) * 0.2) for k in range(4)], [0.07], i % 2, 9, 3)
    P = [(0.07, 0.0, 0.2), (0.1, -0.08, 0.27), (0.115, -0.17, 0.27), (0.12, -0.26, 0.25), (0.13, -0.35, 0.235)]
    for i in range(4):
        a, b = P[i], P[i + 1]
        m = tuple((p + q) / 2 for p, q in zip(a, b))
        bloco(c, m, (0.125, 0.105, 0.055), i % 2, (12 if i else -38, 0, 7), 0.018)
    for t in (-0.04, 0, 0.04):
        tubo(c, [(0.133 + t, -0.34, 0.235), (0.14 + t * 1.2, -0.41, 0.225)], [0.016], 1, 5)
    bola(c, (0.06, 0.0, 0.235), (0.072, 0.066, 0.05), 0, seg=10, aneis=7)


def sala_cosmeticos():
    """Sala do alto de Cosméticos: o ateliê do alfaiate, com o tablado, o espelho, a arara de mantos e a prateleira de chapéus."""
    # parede e chão: 0 parede · 1 faixa · 2 madeira · 3 madeira clara · 4 ouro · 5 tábua · 6 tábua clara
    c = parte('sala_co_parede')
    bloco(c, (0, 1.4, -1.6), (11, 3.6, 0.1), 0, borda=0)
    for i in range(16):
        bloco(c, (-5.2 + i * 0.7, 1.75, -1.53), (0.3, 2.1, 0.03), 1, borda=0)
    bloco(c, (0, 0.36, -1.5), (11, 0.72, 0.12), 2, borda=0)
    for i in range(12):
        bloco(c, (-5.0 + i * 0.92, 0.36, -1.42), (0.74, 0.44, 0.05), 3, borda=0.03)
    bloco(c, (0, 0.76, -1.44), (11, 0.09, 0.16), 4, borda=0.02)
    for i in range(6):
        bloco(c, (0, -0.06, -1.2 + i * 0.44), (11, 0.12, 0.42), 5 + i % 2, borda=0.02)
    # tablado redondo e tapete: 0 madeira · 1 topo · 2 ouro · 3 tapete · 4 franja
    c = parte('sala_co_tablado')
    X, Z = 0.62, -0.1
    cone(c, (X, 0.015, Z + 0.12), 1.5, 1.5, 0.03, 3, lados=36)
    tubo(c, [(X + math.cos(i / 36 * math.tau) * 1.42, 0.035, Z + 0.12 + math.sin(i / 36 * math.tau) * 1.42) for i in range(36)], [0.03], 4, 6, fechado=True)
    cone(c, (X, 0.13, Z), 1.06, 1.06, 0.22, 0, lados=32)
    cone(c, (X, 0.265, Z), 1.12, 1.12, 0.06, 1, lados=32)
    tubo(c, [(X + math.cos(i / 32 * math.tau) * 1.1, 0.235, Z + math.sin(i / 32 * math.tau) * 1.1) for i in range(32)], [0.035], 2, 6, fechado=True)
    # espelho de três folhas: 0 ouro · 1 vidro · 2 reflexo · 3 pedra
    c = parte('sala_co_espelho')
    for dx, w, h, g, z in ((-0.88, 0.62, 1.5, 24, -0.98), (0.88, 0.62, 1.5, -24, -0.98), (0, 0.98, 1.86, 0, -1.22)):
        pts = [(-w / 2, 0), (w / 2, 0), (w / 2, h - w / 2)] + [(math.cos(i / 9 * math.pi) * w / 2, h - w / 2 + math.sin(i / 9 * math.pi) * w / 2) for i in range(1, 9)] + [(-w / 2, h - w / 2)]
        q = []
        prisma(q, pts, 0.1, 0, 0, 0.03)
        prisma(q, [(x * 0.82, 0.1 + y * 0.87) for x, y in pts], 0.03, 1, 0.055, 0)
        for t, l in ((-0.02, 0.1), (0.13, 0.05)):
            prisma(q, [((t - 0.12) * w - 0.05, h * 0.36), ((t - 0.12) * w - 0.05 + l, h * 0.36), ((t + 0.2) * w + l, h * 0.72), ((t + 0.2) * w, h * 0.72)], 0.012, 2, 0.075, 0)
        bola(q, (0, h + 0.03, 0.03), (0.08, 0.08, 0.06), 3, seg=10, aneis=7)
        M = Matrix.Translation((X + dx, 0.2, z)) @ girar((0, g, 0))
        c.extend(_leva(q, M))
    # arara de mantos: 0 ferro dourado · 1 cabide · 2 a 5 mantos · 6 a 9 barras · 10 fecho
    c = parte('sala_co_arara')
    X, Z = 3.05, -0.35
    for s in (-1, 1):
        tubo(c, [(X + s * 0.92, 0.05, Z), (X + s * 0.92, 1.84, Z)], [0.045], 0, 8)
        tubo(c, [(X + s * 0.92, 0.06, Z - 0.3), (X + s * 0.92, 0.06, Z + 0.3)], [0.05], 0, 8)
        bola(c, (X + s * 0.92, 1.9, Z), (0.085, 0.085, 0.085), 0, seg=10, aneis=7)
    tubo(c, [(X - 0.92, 1.76, Z), (X + 0.92, 1.76, Z)], [0.04], 0, 8)
    for i in range(4):
        x = X - 0.63 + i * 0.42
        tubo(c, [(x, 1.6, Z), (x + 0.03, 1.72, Z), (x, 1.82, Z), (x - 0.04, 1.78, Z)], [0.018], 1, 5)
        tubo(c, [(x, 1.58, Z), (x, 1.44, Z), (x, 1.0, Z), (x, 0.42, Z)], [0.06, 0.15, 0.19, 0.27], 2 + i, 12, 9)
        tubo(c, [(x + math.cos(k / 14 * math.tau) * 0.262, 0.44, Z + math.sin(k / 14 * math.tau) * 0.262) for k in range(14)], [0.03], 6 + i, 6, fechado=True)
        tubo(c, [(x, 1.42, Z + 0.15), (x, 0.96, Z + 0.2), (x, 0.44, Z + 0.27)], [0.02], 6 + i, 5)
        bola(c, (x, 1.36, Z + 0.17), (0.045, 0.045, 0.03), 10, seg=8, aneis=6)
    # prateleira de chapéus, caixas e rolos de pano: 0 madeira · 1 roxo · 2 vermelho · 3 ouro · 4 creme · 5 verde · 6 azul · 7 rosa
    c = parte('sala_co_chapeus')
    X, Z = -1.62, -1.24
    bloco(c, (X, 1.34, Z), (1.5, 0.09, 0.42), 0, borda=0.02)
    for s in (-1, 1):
        bloco(c, (X + s * 0.6, 1.2, Z - 0.06), (0.08, 0.22, 0.26), 0, borda=0.02)
    x = X - 0.42
    tubo(c, [(x, 1.39, Z), (x, 1.41, Z), (x, 1.43, Z)], [0.28, 0.29, 0.25], 1, 16, 4)
    tubo(c, [(x, 1.4, Z), (x, 1.56, Z), (x + 0.02, 1.74, Z), (x + 0.12, 1.86, Z), (x + 0.22, 1.84, Z)], [0.18, 0.14, 0.09, 0.05, 0.015], 1, 12, 12)
    tubo(c, [(x + math.cos(k / 14 * math.tau) * 0.172, 1.46, Z + math.sin(k / 14 * math.tau) * 0.172) for k in range(14)], [0.03], 3, 6, fechado=True)
    x = X + 0.32
    cone(c, (x, 1.52, Z), 0.27, 0.27, 0.26, 7, lados=18, borda=0.01)
    cone(c, (x, 1.67, Z), 0.3, 0.3, 0.08, 4, lados=18, borda=0.01)
    for s in (-1, 1):
        bola(c, (x + s * 0.09, 1.76, Z + 0.05), (0.09, 0.05, 0.05), 2, (0, 0, s * 20), 8, 6)
    # rolos de pano no cesto e o manequim com a fita métrica
    X, Z = -1.0, -0.3
    for i, (dx, dz, h, k) in enumerate(((-0.17, 0, 1.0, 5), (0.02, -0.08, 1.16, 6), (0.18, 0.02, 0.94, 7), (0.0, 0.12, 0.8, 3))):
        cone(c, (X + dx, h / 2, Z + dz), 0.1, 0.1, h, k, (0, 0, -dx * 26), 12)
        cone(c, (X + dx * (1 + h * 0.45), h + 0.01, Z + dz), 0.05, 0.05, 0.05, 4, (0, 0, -dx * 26), 10)
    cone(c, (X, 0.23, Z), 0.3, 0.36, 0.44, 0, lados=16, borda=0.02)
    tubo(c, [(X + math.cos(k / 18 * math.tau) * 0.36, 0.45, Z + math.sin(k / 18 * math.tau) * 0.36) for k in range(18)], [0.04], 4, 6, fechado=True)
    X = -2.75
    cone(c, (X, 0.05, Z), 0.3, 0.22, 0.1, 0, lados=16)
    tubo(c, [(X, 0.08, Z), (X, 0.7, Z)], [0.05], 0, 8)
    tubo(c, [(X, 0.66, Z), (X, 0.84, Z), (X, 1.06, Z), (X, 1.36, Z), (X, 1.52, Z), (X, 1.62, Z)], [0.25, 0.26, 0.2, 0.3, 0.22, 0.09], 4, 16, 14)
    bola(c, (X, 1.7, Z), (0.08, 0.09, 0.08), 0, seg=10, aneis=7)
    for s in (-1, 1):
        tubo(c, [(X, 1.55, Z - 0.16), (X + s * 0.16, 1.55, Z + 0.06), (X + s * 0.17, 1.36, Z + 0.28), (X + s * 0.15, 1.0 - s * 0.12, Z + 0.22)], [0.035], 3, 5)
    # pufe com alfinetes: 0 pufe · 1 botão · 2 pé · 3 linha
    c = parte('sala_co_pufe')
    X, Z = 1.98, 0.62
    bola(c, (X, 0.2, Z), (0.36, 0.2, 0.32), 0, seg=18, aneis=10)
    bola(c, (X, 0.39, Z), (0.05, 0.03, 0.05), 1, seg=8, aneis=6)
    cone(c, (X - 0.62, 0.13, Z + 0.12), 0.1, 0.1, 0.2, 3, lados=12)
    for y in (0.03, 0.24):
        cone(c, (X - 0.62, y, Z + 0.12), 0.14, 0.14, 0.04, 2, lados=12)


def letras(v):
    """Número inteiro em letras: até 56 numa letra só; acima disso, letras de continuação (31 valores cada)."""
    r = ''
    while v >= 56:
        r += LETRAS[56 + (v - 56) % 31]
        v = (v - 56) // 31
    return r + LETRAS[v]


def empacota(tris):
    """Anda pela malha de vizinho em vizinho. Cada triângulo novo só precisa dizer onde o 3º ponto caiu em relação ao
    lugar previsto (paralelogramo), que é quase sempre um número pequeno. blenderGeo desfaz na mesma ordem."""
    T, ks = [], []
    for cos, k in tris:
        t = [tuple(round(a * ESCALA) for a in co) for co in cos]
        if len(set(t)) == 3:
            T.append(t)
            ks.append(k)
    lados = {}
    for n, t in enumerate(T):
        for e in range(3):
            lados.setdefault((t[e], t[(e + 1) % 3]), []).append((n, e))
    visto, num, fila = [False] * len(T), {}, []
    forma, pontos, cor = [], [], []

    def ponto(q, prev):  # 0 = ponto novo; senão, há quantos pontos ele apareceu
        if q in num:
            return len(num) - num[q]
        num[q] = len(num)
        for a, b in zip(q, prev):
            d = a - b
            pontos.append(letras(d * 2 if d >= 0 else -d * 2 - 1))
        return 0
    ult = (0, 0, 0)
    for n0, t0 in enumerate(T):
        if visto[n0]:
            continue
        visto[n0] = True  # começo de um pedaço solto
        for q in t0:
            forma.append(letras(ponto(q, ult)))
            ult = q
        cor.append(letras(ks[n0]))
        fila = [(t0[e], t0[(e + 1) % 3], t0[(e + 2) % 3], ks[n0]) for e in range(3)]
        while fila:
            a, b, c, k = fila.pop()
            viz = next(((n, e) for n, e in lados.get((b, a), ()) if not visto[n]), None)
            if not viz:
                forma.append(letras(0))
                continue
            n, e = viz
            visto[n] = True
            d = T[n][(e + 2) % 3]
            forma.append(letras(1 + ponto(d, tuple(x + y - z for x, y, z in zip(a, b, c)))))
            cor.append(letras(0 if ks[n] == k else ks[n] + 1))
            fila += [(a, d, b, ks[n]), (d, b, a, ks[n])]
    return len(num), len(T), "', '".join(''.join(x) for x in (forma, pontos, cor))


def arco(p, x0, x1, ry, rz, cor, borda=0.03, fundo=None, n=14):
    """Meio cilindro deitado (tampa de baú): de x0 a x1, altura ry, apoiado em y=0, com a dobradiça em z=0."""
    bm = bmesh.new()
    pts = [(math.sin(math.radians(a)) * ry, rz - math.cos(math.radians(a)) * rz) for a in (180 * i / n for i in range(n + 1))]
    a = [bm.verts.new((x0, y, z)) for y, z in pts]
    b = [bm.verts.new((x1, y, z)) for y, z in pts]
    bm.faces.new(a).material_index = cor
    bm.faces.new(b[::-1]).material_index = cor
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        f = bm.faces.new((a[i], b[i], b[j], a[j]))
        f.material_index = fundo if fundo is not None and i == n else cor
    guardar(p, bm, (0, 0, 0), (0, 0, 0), False, borda, cor)


def bau():
    # baú do presente: 0 madeira · 1 madeira clara · 2 madeira escura · 3 ouro · 4 ouro claro · 5 gema · 6 fundo escuro · 7 gema rosa
    c = parte('bau_corpo')
    bloco(c, (0, 0.5, 0), (2.0, 1.0, 1.2), 0, borda=0.07, borda_cor=1)
    for y in (0.36, 0.66):
        bloco(c, (0, y, 0), (2.02, 0.035, 1.22), 2, borda=0.008)
    bloco(c, (0, 0.07, 0), (2.1, 0.16, 1.3), 3, borda=0.04, borda_cor=4)
    for x, z in ((-1.02, 0.6), (1.02, 0.6), (-1.02, -0.6), (1.02, -0.6)):  # moldura de cima e cantos
        bloco(c, (x, 0.54, z), (0.16, 0.98, 0.16), 3, borda=0.04, borda_cor=4)
    for z in (0.58, -0.58):
        bloco(c, (0, 0.97, z), (2.1, 0.14, 0.16), 3, borda=0.035, borda_cor=4)
    for x in (-1.0, 1.0):
        bloco(c, (x, 0.97, 0), (0.16, 0.14, 1.26), 3, borda=0.035, borda_cor=4)
    bloco(c, (0, 1.0, 0), (1.86, 0.03, 1.02), 6, borda=0)
    for x in (-0.62, 0.62):
        bloco(c, (x, 0.5, 0.61), (0.2, 0.98, 0.05), 3, borda=0.02, borda_cor=4)
        for y in (0.3, 0.55, 0.8):
            bola(c, (x, y, 0.65), (0.045, 0.045, 0.03), 4, seg=10, aneis=6)
    prisma(c, [(-0.25, 1.0), (-0.25, 0.58), (0, 0.44), (0.25, 0.58), (0.25, 1.0)], 0.1, 3, 0.66, 0.035, 4)
    cristal(c, (0, 0.73, 0.76), 0.34, 0.13, (5, 5, 5))
    t = parte('bau_tampa')
    arco(t, -1.0, 1.0, 0.62, 0.6, 0, 0.05, fundo=6)
    for x0, x1 in ((-1.06, -0.9), (-0.72, -0.52), (0.52, 0.72), (0.9, 1.06)):
        arco_fora(t, x0, x1, 0.62, 0.6, 3)
    for ang in (50, 90, 130):  # riscos das tábuas
        y, z = math.sin(math.radians(ang)) * 0.62, 0.6 - math.cos(math.radians(ang)) * 0.6
        bloco(t, (0, y, z), (1.96, 0.03, 0.03), 2, (ang - 90, 0, 0), borda=0)
    prisma(t, [(-0.14, -0.1), (0.14, -0.1), (0.14, 0.2), (-0.14, 0.2)], 0.09, 3, 1.23, 0.03, 4)
    m = parte('bau_tesouro')
    sorte = [(-0.7, 0.05), (-0.4, 0.25), (-0.1, -0.1), (0.25, 0.2), (0.55, -0.05), (0.75, 0.25), (-0.55, -0.25), (0.1, 0.3), (0.4, -0.3), (-0.2, 0.05), (0.02, 0.1), (-0.78, -0.2), (0.7, -0.25)]
    for i, (x, z) in enumerate(sorte):
        alto = 1.07 + 0.2 * max(0, 1 - abs(x) / 0.8)
        cone(m, (x, alto, z), 0.19, 0.19, 0.07, 3 if i % 3 else 4, ((i * 37) % 40 - 20, 0, (i * 53) % 44 - 22), 14, 0.02, 4)
        cone(m, (x * 0.9, alto - 0.08, z * 0.8), 0.2, 0.2, 0.08, 3, (0, 0, (i * 29) % 20 - 10), 12, 0.02, 4)
    cristal(m, (-0.35, 1.34, 0.05), 0.52, 0.17, (5, 5, 5), (0, 0, 24))
    cristal(m, (0.38, 1.3, 0.12), 0.42, 0.15, (7, 7, 7), (0, 0, -30))


def arco_fora(p, x0, x1, ry, rz, cor, folga=0.04, n=14):
    """Cinta de ouro que abraça a tampa, só por fora."""
    bm = bmesh.new()
    def anel(x, k):
        return [bm.verts.new((x, math.sin(math.radians(a)) * (ry + k), rz - math.cos(math.radians(a)) * (rz + k))) for a in (180 * i / n for i in range(n + 1))]
    a, b, c, d = anel(x0, folga), anel(x1, folga), anel(x0, -0.03), anel(x1, -0.03)
    for i in range(n):
        j = i + 1
        for q in ((a[i], b[i], b[j], a[j]), (c[i], c[j], d[j], d[i]), (a[i], a[j], c[j], c[i]), (b[i], d[i], d[j], b[j])):
            bm.faces.new(q)
    for i in (0, n):
        bm.faces.new((a[i], c[i], d[i], b[i]))
    guardar(p, bm, (0, 0, 0), (0, 0, 0), False, 0.015, cor)


def cabecas(X, Z, RY):
    # um desenho por material (pedido do Vander, por voz): cabeça, anéis e ponteira em cj_c0..cj_c6; o cristal fica em (X, 2.05)
    P = lambda x, y, z=0.0: (X + x, y, Z + z)
    def anel(m, y, g, cor=0, alto=0.1):
        cone(m, P(0, y), g, g, alto, cor, (0, 0, 0), 14, 0.022)
    def base(m, cor, luz, ponta=True):
        anel(m, -1.1, 0.104, cor, 0.12)
        anel(m, -0.24, 0.118, cor)
        anel(m, 1.42, 0.124, cor, 0.08)
        if ponta:
            cone(m, P(0, -1.29), 0.012, 0.085, 0.26, cor, (0, 0, 0), 12, 0.016, luz)
    def estrela4(m, x, y, z, r, cor):
        pts = [(x + X + math.cos(i * math.pi / 4) * (r if i % 2 == 0 else r * 0.32), y + math.sin(i * math.pi / 4) * (r if i % 2 == 0 else r * 0.32)) for i in range(8)]
        prisma(m, pts, 0.06, cor, Z + z, 0.012)

    # 0 Madeira Velha: 0 madeira · 1 madeira escura · 2 corda · 3 corda escura
    m = parte('cj_c0')
    for y in (-1.1, -0.24, 1.42):
        for k in range(3):
            tubo(m, [P(math.cos(a) * 0.108, y + (k - 1) * 0.052 + 0.012 * math.sin(a), math.sin(a) * 0.108) for a in (i / 12 * math.tau for i in range(12))], [0.03], 2 if k % 2 == 0 else 3, 7, fechado=True)
    bola(m, P(0, -1.27), (0.1, 0.13, 0.1), 1, seg=9, aneis=6)
    bola(m, P(0, 1.63), (0.19, 0.15, 0.16), 0, seg=10, aneis=7)
    tubo(m, [P(-0.08, 1.62), P(-0.36, 1.82), P(-0.47, 2.14), P(-0.37, 2.44), P(-0.46, 2.64)], [0.13, 0.1, 0.085, 0.06, 0.012], 0, 8, 18)
    tubo(m, [P(0.08, 1.62), P(0.37, 1.78), P(0.40, 2.08), P(0.47, 2.3), P(0.3, 2.5), P(0.13, 2.46)], [0.13, 0.1, 0.085, 0.07, 0.045, 0.012], 0, 8, 22)
    tubo(m, [P(-0.45, 2.1), P(-0.62, 2.2), P(-0.66, 2.36)], [0.06, 0.038, 0.01], 0, 7, 6)
    for x, y in ((-0.36, 1.84), (0.4, 2.1), (-0.08, 1.62)):
        bola(m, P(x, y, 0.085 if y > 1.7 else 0.155), (0.038, 0.052, 0.025), 1, seg=8, aneis=5)

    # 1 Carvalho Rúnico: 0 carvalho · 1 bronze · 2 folha · 3 casca da bolota
    m = parte('cj_c1')
    base(m, 1, 1, False)
    bola(m, P(0, -1.29), (0.11, 0.15, 0.11), 1, seg=10, aneis=7)
    bola(m, P(0, -1.19), (0.125, 0.07, 0.125), 3, seg=10, aneis=6)
    cajado_pts = [P(0, 1.6), P(-0.36, 1.78), P(-0.52, 2.14), P(-0.33, 2.52), P(0.06, 2.64), P(0.42, 2.46), P(0.54, 2.14), P(0.5, 1.9), P(0.36, 1.82)]
    tubo(m, cajado_pts, [0.15, 0.14, 0.13, 0.12, 0.11, 0.095, 0.075, 0.05, 0.012], 0, 10, 40)
    for a, b in ((cajado_pts[2], cajado_pts[3]), (cajado_pts[5], cajado_pts[6])):
        q = (Vector(a) + Vector(b)) / 2
        d = (Vector(b) - Vector(a)).normalized()
        tubo(m, [q - d * 0.032, q + d * 0.032], [0.128], 1, 12, 2)
    for s in (-1, 1):
        for k, (alt, ang) in enumerate(((1.54, 62), (1.34, 112))):
            a = math.radians(ang)
            dx, dy = s * math.sin(a), math.cos(a)
            pts = []
            for i in range(12):
                t = i / 12 * math.tau
                u = (1 - math.cos(t)) * 0.17
                v = math.sin(t) * 0.1 * (1 + 0.22 * math.cos(3 * t))
                pts.append((X + s * 0.11 + dx * u - dy * v, alt + dy * u + dx * v))
            if k == 0:
                prisma(m, pts if s > 0 else pts, 0.05, 2, Z + 0.06, 0.012)

    # 2 Prata Lunar: 0 prata · 1 prata clara · 2 azul-lua
    m = parte('cj_c2')
    base(m, 0, 1)
    cone(m, P(0, 1.58), 0.105, 0.17, 0.14, 0, (0, 0, 0), 14, 0.028, 1)
    fora, dentro = [], []
    for i in range(29):  # uma lua crescente grande, aberta para o alto e a direita
        a = math.radians(92 + i / 28 * 290)
        fora.append((X + 0.6 * math.cos(a), 2.2 + 0.6 * math.sin(a)))
    for i in range(29):
        a = math.radians(92 + 290 - i / 28 * 290)
        k = math.sin(math.pi * (28 - i) / 28)
        rx, ry = X + 0.6 * math.cos(a), 2.2 + 0.6 * math.sin(a)
        dentro.append((rx - 0.23 * k * math.cos(a), ry - 0.23 * k * math.sin(a)))
    prisma(m, fora + dentro[1:-1], 0.12, 0, Z - 0.02, 0.035, 1)
    estrela4(m, 0.5, 2.62, 0.02, 0.17, 1)
    estrela4(m, 0.66, 2.3, 0.02, 0.085, 2)
    for a in (205, 245, 285):
        r = math.radians(a)
        bola(m, P(0.48 * math.cos(r), 2.2 + 0.48 * math.sin(r), 0.045), (0.038, 0.038, 0.028), 2, seg=9, aneis=6)

    # 3 Ouro Solar: 0 ouro · 1 ouro claro · 2 laranja
    m = parte('cj_c3')
    base(m, 0, 1)
    cone(m, P(0, 1.58), 0.105, 0.16, 0.16, 0, (0, 0, 0), 14, 0.028, 1)
    cy = 2.1
    tubo(m, [P(math.cos(a) * 0.43, cy + math.sin(a) * 0.43, -0.05) for a in (i / 28 * math.tau for i in range(28))], [0.068], 0, 10, fechado=True)
    for i in range(12):
        if i == 9:
            continue  # o raio de baixo é o próprio cabo
        a = i / 12 * math.tau
        comp = 0.27 if i % 2 == 1 else 0.19
        r = 0.46 + comp / 2
        cone(m, P(math.cos(a) * r, cy + math.sin(a) * r, -0.05), 0.085 if i % 2 else 0.065, 0.006, comp, 2 if i % 2 == 0 else 1, (0, 0, math.degrees(a) - 90), 4, 0.012, 1)
    for i in range(8):
        a = math.radians(22.5 + i * 45)
        bola(m, P(math.cos(a) * 0.43, cy + math.sin(a) * 0.43, 0.02), (0.034, 0.034, 0.025), 2, seg=8, aneis=5)

    # 4 Cristal Vivo: 0 ciano · 1 claro · 2 azul fundo · 3 metal
    m = parte('cj_c4')
    base(m, 3, 3, False)
    cristal(m, P(0, -1.14), 0.3, 0.11, (0, 1, 2), (180, 0, 0))
    cone(m, P(0, 1.58), 0.105, 0.21, 0.15, 3, (0, 0, 0), 8, 0.03, 1)
    for x, y, z, comp, raio, ang, cores in ((-0.14, 1.6, 0, 0.92, 0.13, 34, (0, 1, 2)), (0.14, 1.6, 0, 1.04, 0.14, -30, (0, 1, 2)), (-0.18, 1.56, 0.02, 0.56, 0.1, 76, (2, 0, 1)),
                                           (0.18, 1.56, 0.02, 0.52, 0.1, -80, (2, 0, 1)), (-0.04, 1.66, -0.2, 1.08, 0.12, 8, (2, 0, 2)), (0.09, 1.6, 0.14, 0.36, 0.075, -42, (1, 0, 1))):
        cristal(m, P(x, y, z), comp, raio, cores, (0, 0, ang))

    # 5 Obsidiana Estelar: 0 pedra · 1 roxo claro · 2 ouro estrela
    m = parte('cj_c5')
    base(m, 0, 1)
    pedra(m, P(0, 1.6), (0.36, 0.2, 0.3), 0, 1, 5, borda=0.025)
    for s in (-1, 1):
        chifre = [(0.06, 1.6), (0.42, 1.62), (0.66, 1.84), (0.55, 1.93), (0.74, 2.14), (0.56, 2.2), (0.62, 2.45), (0.36, 2.72), (0.42, 2.36), (0.33, 2.18), (0.42, 2.0), (0.3, 1.83), (0.08, 1.76)]
        pts = [(X + s * x, y) for x, y in chifre]
        prisma(m, pts if s > 0 else pts[::-1], 0.14, 0, Z - 0.02, 0.035, 1)
        estrela4(m, s * 0.7, 2.46, 0.04, 0.11, 2)
        estrela4(m, s * 0.52, 1.75, 0.09, 0.07, 2)
    estrela4(m, 0, 1.56, 0.19, 0.12, 2)

    # 6 Luz Astral: 0 branco · 1 ouro · 2 lilás
    m = parte('cj_c6')
    base(m, 1, 1, False)
    estrela4(m, 0, -1.29, 0, 0.19, 1)
    cone(m, P(0, 1.58), 0.105, 0.17, 0.14, 1, (0, 0, 0), 14, 0.028)
    for s in (-1, 1):
        for i, (ang, comp, cor) in enumerate(((8, 0.52, 2), (27, 0.64, 0), (46, 0.7, 0), (66, 0.69, 0), (86, 0.54, 2))):
            a = math.radians(ang)
            d = (s * math.sin(a), math.cos(a))
            q = (X + s * 0.2 + d[0] * 0.03, 1.66 + d[1] * 0.03)
            pts = []
            for t, w in ((0, 0.045), (0.3, 0.085), (0.68, 0.095), (0.9, 0.065), (1.0, 0.0)):
                pts.append((t, w))
            lado = [(q[0] + d[0] * comp * t - d[1] * w, q[1] + d[1] * comp * t + d[0] * w) for t, w in pts]
            volta = [(q[0] + d[0] * comp * t + d[1] * w, q[1] + d[1] * comp * t - d[0] * w) for t, w in pts[-2::-1]]
            anti = volta + lado  # sentido anti-horário
            prisma(m, anti, 0.05, cor, Z - 0.14 + i * 0.022, 0.012, 1 if cor == 2 else 2)
        bola(m, P(s * 0.2, 1.68, 0.06), (0.09, 0.09, 0.06), 1, seg=10, aneis=6)
    tubo(m, [P(math.cos(a) * 0.3, 2.68 + math.sin(a) * 0.085, math.sin(a) * 0.14) for a in (i / 24 * math.tau for i in range(24))], [0.038], 1, 8, fechado=True)


def cajado(X, Z):
    # um modelo só para a mão do mago e para a tela da Forja (pedido do Vander); medidas do braço: o cajado passa em x = X e z = Z
    RY = lambda y: 0.098 if y > 1.3 else 0.092 if y > -0.3 else 0.078 + (y + 1.2) * 0.012  # grossura da haste
    h = parte('cj_haste')  # 0 material · 1 sombra (as duas recebem a cor do material)
    tubo(h, [(X, y, Z) for y in (-1.16, -0.75, -0.3, 0.6, 1.3, 1.66)], [0.064, 0.082, 0.092, 0.092, 0.096, 0.112], 0, 12, 10)
    cabecas(X, Z, RY)
    p = parte('cj_punho')  # 0 couro · 1 amarra
    cone(p, (X, -0.5, Z), 0.096, 0.1, 0.4, 0, (0, 0, 0), 14, 0.018)
    for y in (-0.68, -0.33):
        cone(p, (X, y, Z), 0.108, 0.108, 0.05, 1, (0, 0, 0), 14, 0.012)
    runas = [[[(-5, -6), (0, 6), (5, -6)]], [[(-4, -7), (-4, 7), (5, 0), (-4, -7)]], [[(0, -7), (0, 7)], [(-5, 1), (0, 7), (5, 1)]],
             [[(-5, -6), (5, 6)], [(5, -6), (-5, 6)]], [[(0, -7), (5, 0), (0, 7), (-5, 0), (0, -7)]], [[(-4, -7), (-4, 7)], [(4, -7), (4, 7)], [(-4, 0), (4, 0)]]]
    for i, tracos in enumerate(runas):  # gravadas na haste: os traços acompanham a curva da madeira
        r, y0 = parte('cj_runa%d' % i), 0.0 + i * 0.245
        def na_haste(u, v, fora):
            raio = RY(y0 + v) + fora
            return (X + math.sin(u / raio) * raio, y0 + v, Z + math.cos(u / raio) * raio)
        for t in tracos:
            for (a, b), (c, d) in zip(t, t[1:]):
                linha = [(a * 0.0125 + (c - a) * 0.0125 * k / 5, b * 0.0125 + (d - b) * 0.0125 * k / 5) for k in range(6)]
                tubo(r, [na_haste(u, v, -0.004) for u, v in linha], [0.026] * 6, 1, 8)  # o sulco escuro
                tubo(r, [na_haste(u, v, 0.012) for u, v in linha], [0.014] * 6, 0, 8)  # o traço de luz


# ---------- Peixes do lago (pedido do Vander: "um peixe bem bonito") ----------
# cores: 0 corpo · 1 barriga · 2 nadadeira · 3 ponta/detalhe · 4 preto · 5 branco · 6 marcas
def _corpo_peixe(p, raio, cor_face, afina=0.62, testa=0.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=16, radius=1)
    bm.normal_update()
    for f in bm.faces:
        c = f.calc_center_median()
        f.material_index = cor_face(c.x, c.y, c.z)  # polos no eixo z = focinho e rabo
    for v in bm.verts:
        x, y, z = v.co
        k = 1 - afina * max(0.0, -z) ** 1.5  # afina para o rabo
        t = 1 + testa * max(0.0, 1 - abs(z - 0.35) * 2) * (y > 0)
        v.co = (x * raio[0] * k, y * raio[1] * k * t, z * raio[2])
    guardar(p, bm, (0, 0, 0), (0, 0, 0), True)


def _barbatana(p, pts, cor, esp=0.03, x=0.0, rot=(0, 0, 0), onde=(0, 0, 0), redonda=True):
    """Nadadeira chata: contorno em (z, y) com um pouco de espessura."""
    if redonda:  # corta as quinas: contorno macio de desenho
        for _ in range(2):
            pts = [q for i, a in enumerate(pts) for b in (pts[(i + 1) % len(pts)],) for q in
                   ((a[0] * 0.78 + b[0] * 0.22, a[1] * 0.78 + b[1] * 0.22), (a[0] * 0.22 + b[0] * 0.78, a[1] * 0.22 + b[1] * 0.78))]
    bm = bmesh.new()
    a = [bm.verts.new((esp / 2, y, z)) for z, y in pts]
    b = [bm.verts.new((-esp / 2, y, z)) for z, y in pts]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((a[j], a[i], b[i], b[j]))
    guardar(p, bm, (onde[0] + x, onde[1], onde[2]), rot, False, cor=cor)


def _raios(p, base, pontas, cor, x=0.019):
    for s in (-1, 1):
        for q in pontas:
            tubo(p, [(s * x, base[1], base[0]), (s * x, (base[1] + q[1]) / 2, (base[0] + q[0]) / 2), (s * x, q[1], q[0])], [0.011, 0.008, 0.004], cor, 4, 3)


def _olho(p, z, y, x, r):
    for s in (-1, 1):
        bola(p, (s * x, y, z), (r * 0.55, r * 1.12, r * 1.12), 4, (0, 0, 0), 10, 7)
        bola(p, (s * (x + r * 0.2), y, z), (r * 0.55, r, r), 5, (0, 0, 0), 10, 7)
        bola(p, (s * (x + r * 0.62), y - r * 0.08, z + r * 0.2), (r * 0.28, r * 0.6, r * 0.55), 4, (0, 0, 0), 9, 6)
        bola(p, (s * (x + r * 0.86), y + r * 0.22, z + r * 0.34), (r * 0.12, r * 0.2, r * 0.2), 5, (0, 0, 0), 7, 5)


def _peitorais(p, z, y, x, comp, cor):
    for s in (-1, 1):
        _barbatana(p, [(0, 0.03), (-comp * 0.5, 0.02), (-comp, -comp * 0.5), (-comp * 0.55, -comp * 0.62), (-comp * 0.1, -0.05)], cor, 0.022, rot=(0, -s * 32, 0), onde=(s * x, y, z))


def _boca(p, z, y, r=0.035):
    tubo(p, [(-r * 1.6, y + r * 0.5, z - 0.035), (0, y, z), (r * 1.6, y + r * 0.5, z - 0.035)], [0.012, 0.018, 0.012], 4, 6, 8)


def peixes():
    # Peixinho-lume: gordinho, com uma luzinha na testa
    p = parte('peixe_lume')
    _corpo_peixe(p, (0.24, 0.33, 0.46), lambda x, y, z: 1 if y < -0.32 else (6 if -0.32 < z < -0.12 else 0), 0.55)
    cauda = [(-0.4, 0.04), (-0.62, 0.3), (-0.8, 0.28), (-0.7, 0.06), (-0.68, -0.03), (-0.8, -0.26), (-0.62, -0.28), (-0.4, -0.05)]
    _barbatana(p, cauda, 2)
    _raios(p, (-0.42, 0.0), [(-0.74, 0.24), (-0.68, 0.01), (-0.74, -0.22)], 3)
    _barbatana(p, [(0.14, 0.27), (-0.04, 0.5), (-0.26, 0.46), (-0.3, 0.2)], 2)
    _barbatana(p, [(-0.1, -0.27), (-0.26, -0.45), (-0.34, -0.2)], 2)
    _peitorais(p, 0.06, -0.08, 0.235, 0.22, 3)
    _olho(p, 0.24, 0.07, 0.17, 0.1)
    _boca(p, 0.462, -0.05)
    tubo(p, [(0, 0.27, 0.22), (0, 0.55, 0.34), (0, 0.52, 0.56)], [0.018, 0.012, 0.01], 2, 6, 10)
    bola(p, (0, 0.5, 0.58), (0.07, 0.07, 0.07), 3, (0, 0, 0), 9, 6)

    # Truta-azul: comprida e veloz, com faixa rosada e pintas
    p = parte('peixe_azul')
    _corpo_peixe(p, (0.17, 0.25, 0.62), lambda x, y, z: 1 if y < -0.28 else (6 if -0.08 < y < 0.14 and z < 0.5 else 0), 0.68)
    _barbatana(p, [(-0.52, 0.05), (-0.92, 0.3), (-0.98, 0.26), (-0.82, 0.0), (-0.98, -0.26), (-0.92, -0.3), (-0.52, -0.05)], 2)
    _raios(p, (-0.55, 0.0), [(-0.91, 0.24), (-0.86, 0.1), (-0.86, -0.1), (-0.91, -0.24)], 3)
    _barbatana(p, [(0.12, 0.22), (-0.14, 0.45), (-0.3, 0.16)], 2)
    _barbatana(p, [(-0.34, 0.14), (-0.5, 0.24), (-0.5, 0.08)], 3)
    _barbatana(p, [(-0.14, -0.21), (-0.34, -0.36), (-0.4, -0.13)], 2)
    _peitorais(p, 0.14, -0.08, 0.165, 0.24, 2)
    _olho(p, 0.37, 0.06, 0.12, 0.078)
    _boca(p, 0.622, -0.04)
    for z, y in ((0.2, 0.16), (0.02, 0.19), (-0.17, 0.16), (-0.34, 0.11), (0.1, 0.22), (-0.07, 0.21)):
        for s in (-1, 1):
            rx = 0.17 * math.sqrt(max(0.05, 1 - (z / 0.62) ** 2 - (y / 0.25) ** 2 * 0.55))
            bola(p, (s * rx, y, z), (0.01, 0.018, 0.02), 2, (0, 0, 0), 7, 5)

    # Carpa-runa: alta, com bigodes, nadadeiras compridas e runas acesas
    p = parte('peixe_runa')
    _corpo_peixe(p, (0.23, 0.34, 0.52), lambda x, y, z: 1 if y < -0.38 else 0, 0.6, 0.08)
    _barbatana(p, [(-0.44, 0.07), (-0.66, 0.36), (-1.0, 0.44), (-0.86, 0.14), (-0.74, 0.0), (-0.9, -0.14), (-1.02, -0.42), (-0.68, -0.36), (-0.44, -0.07)], 2)
    _raios(p, (-0.46, 0.0), [(-0.94, 0.39), (-0.82, 0.17), (-0.72, 0.0), (-0.86, -0.17), (-0.96, -0.37)], 3)
    _barbatana(p, [(0.22, 0.3), (0.08, 0.56), (-0.14, 0.52), (-0.36, 0.56), (-0.4, 0.2)], 2)
    _raios(p, (0.0, 0.3), [(0.08, 0.53), (-0.14, 0.49), (-0.33, 0.52)], 3)
    _barbatana(p, [(-0.14, -0.29), (-0.4, -0.54), (-0.42, -0.18)], 2)
    _peitorais(p, 0.1, -0.12, 0.225, 0.3, 3)
    _olho(p, 0.3, 0.08, 0.16, 0.09)
    _boca(p, 0.522, -0.08)
    for s in (-1, 1):
        tubo(p, [(s * 0.06, -0.09, 0.49), (s * 0.19, -0.18, 0.55), (s * 0.22, -0.32, 0.48)], [0.016, 0.01, 0.005], 3, 6, 10)
        for z, y, k in ((0.02, 0.02, 1.0), (-0.2, 0.0, 0.72), (-0.37, 0.0, 0.5)):  # losangos de runa acesos
            x = s * (0.23 * math.sqrt(max(0.05, 1 - (z / 0.52) ** 2 - (y / 0.34) ** 2)) * (1 - 0.6 * max(0, -z / 0.52) ** 1.5) + 0.012)
            _barbatana(p, [(z + 0.09 * k, y), (z, y + 0.13 * k), (z - 0.09 * k, y), (z, y - 0.13 * k)], 6, 0.02, x=x, redonda=False)

    # Peixe-dourado: redondo, com véus compridos e coroa
    p = parte('peixe_ouro')
    _corpo_peixe(p, (0.27, 0.34, 0.43), lambda x, y, z: 1 if y < -0.3 else 0, 0.55, 0.1)
    for dy, k in ((0.1, 1.0), (-0.1, 0.92)):
        s = 1 if dy > 0 else -1
        _barbatana(p, [(-0.34, dy * 0.4), (-0.56, s * 0.34 * k), (-0.82, s * 0.46 * k), (-1.06, s * 0.36 * k), (-0.9, s * 0.24 * k), (-1.0, s * 0.1 * k), (-0.66, s * 0.04), (-0.4, 0.0)], 2)
        _raios(p, (-0.38, 0.0), [(-0.8, s * 0.42 * k), (-0.98, s * 0.34 * k), (-0.9, s * 0.12 * k)], 3)
    _barbatana(p, [(0.16, 0.3), (0.0, 0.56), (-0.22, 0.6), (-0.46, 0.5), (-0.3, 0.42), (-0.32, 0.2)], 2)
    for s in (-1, 1):
        _barbatana(p, [(0, 0), (-0.14, -0.06), (-0.34, -0.3), (-0.18, -0.3), (-0.02, -0.12)], 2, 0.022, rot=(0, -s * 18, 0), onde=(s * 0.14, -0.24, -0.06))
    _peitorais(p, 0.06, -0.07, 0.262, 0.24, 3)
    _olho(p, 0.21, 0.07, 0.2, 0.11)
    _boca(p, 0.432, -0.06)
    for x, h, z in ((0, 0.2, 0.14), (-0.085, 0.14, 0.11), (0.085, 0.14, 0.11)):
        cristal(p, (x, 0.3, z + 0.1), h, 0.045, (6, 3), (0, 0, -x * 180), 5)

    # Peixe-estrela: cristalino, com cauda em estrela e uma estrela na lateral
    p = parte('peixe_estrela')
    _corpo_peixe(p, (0.2, 0.32, 0.54), lambda x, y, z: 1 if y < -0.3 else (6 if y > 0.5 else 0), 0.66)
    _barbatana(p, [(-0.46, 0.06), (-0.72, 0.2), (-1.04, 0.5), (-0.9, 0.14), (-1.16, 0.0), (-0.9, -0.14), (-1.04, -0.5), (-0.72, -0.2), (-0.46, -0.06)], 2)
    _raios(p, (-0.5, 0.0), [(-0.98, 0.43), (-1.08, 0.0), (-0.98, -0.43)], 5)
    _barbatana(p, [(0.2, 0.28), (-0.06, 0.66), (-0.12, 0.42), (-0.38, 0.54), (-0.34, 0.18)], 2)
    _barbatana(p, [(-0.06, -0.28), (-0.3, -0.58), (-0.32, -0.2)], 2)
    _peitorais(p, 0.1, -0.1, 0.195, 0.32, 3)
    _olho(p, 0.31, 0.08, 0.14, 0.092)
    _boca(p, 0.542, -0.06)
    for s in (-1, 1):
        _barbatana(p, [(-0.1 + math.sin(i * math.pi / 5) * (0.15 if i % 2 == 0 else 0.062), math.cos(i * math.pi / 5) * (0.15 if i % 2 == 0 else 0.062)) for i in range(10)], 3, 0.03, x=s * 0.19, redonda=False)


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    coruja()
    golem()
    mago()
    melhorias()
    sala_melhorias()
    icones()
    sala_guerra()
    cartoes_guerra()
    icones_batalha()
    icones_itens()
    sala_museu()
    colecao()
    sala_despertar()
    despertar()
    raposa()
    raposa_deitada()
    carinho()
    sala_mascote()
    treinos()
    sala_treinos()
    joguinhos()
    atividades()
    sala_atividades()
    acessorios()
    sala_cosmeticos()
    bau()
    peixes()
    for f in (faisca, vela, sala, fantasma, wyrm, estrela, fenix, grifo, ent, tita, kraken, dragao):
        f()
    linhas = []
    from escondidos import tira
    for nome, tris in PARTES.items():
        n, m, b = empacota(tira(tris))
        print('%-16s %5d triângulos %5d pontos %6.1f KB' % (nome, m, n, len(b) / 1024))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text(CABECA + '\n'.join(linhas) + '\n};\n' + PE.replace('%s', LETRAS), encoding='utf-8')


CABECA = '''/* ---------- Formas modeladas no Blender ----------
   Arquivo gerado por modelos/familiares.py: não editar à mão. Cada parte guarda os triângulos, os pontos e, por triângulo, o número da cor (+128 = superfície lisa), em letras. */
const BLENDER = {
'''
PE = '''const _blenderGeo = new Map(), BLETRA = []; [...'%s'].forEach((c, i) => BLETRA[c.charCodeAt(0)] = i);
// geometria pronta de uma parte, com as cores da paleta nos pontos; fica guardada e é a mesma para todas as cópias do familiar
function blenderGeo(nome, cores, espelho) {
  const chave = nome + '|' + cores.join() + '|' + !!espelho; if (_blenderGeo.has(chave)) return _blenderGeo.get(chave);
  const [, m, ...txt] = BLENDER[nome], sx = espelho ? -1 : 1, pal = cores.map(c => new THREE.Color(c)), p = [], ix = [], kk = [];
  const [forma, ponto, cor] = txt.map(s => { let i = 0; return () => { let v = 0, f = 1, d; while ((d = BLETRA[s.charCodeAt(i++)]) >= 56) { v += d * f; f *= 31; } return v + d * f; }; });
  const pega = (r, x, y, z) => { if (r) return p.length / 3 - r; for (const q of [x, y, z]) { const d = ponto(); p.push(q + (d & 1 ? -(d + 1) / 2 : d / 2)); } return p.length / 3 - 1; }; // ponto já usado, ou novo perto do lugar previsto
  while (kk.length < m) { // cada pedaço solto: um triângulo e, a partir dele, os vizinhos (mesma ordem de empacota)
    const t = [0, 0, 0].map(() => { const u = ix.ult || 0; return ix.ult = pega(forma(), p[u * 3] || 0, p[u * 3 + 1] || 0, p[u * 3 + 2] || 0); }), k0 = cor(), fila = [0, 1, 2].map(e => [t[e], t[(e + 1) % 3], t[(e + 2) % 3], k0]);
    ix.push(...t); kk.push(k0);
    while (fila.length) {
      const [a, b, c, k] = fila.pop(), r = forma(); if (!r) continue; const l = [0, 1, 2].map(e => p[a * 3 + e] + p[b * 3 + e] - p[c * 3 + e]), d = pega(r - 1, ...l), q = cor(), kn = q ? q - 1 : k;
      ix.push(b, a, d); kk.push(kn); fila.push([a, d, b, kn], [d, b, a, kn]);
    }
  }
  const P = [], N = [], C = [], I = [], liso = new Map(), U = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3();
  const novo = (v, c) => { P.push(p[v * 3] / 1000 * sx, p[v * 3 + 1] / 1000, p[v * 3 + 2] / 1000); N.push(0, 0, 0); C.push(c.r, c.g, c.b); return P.length / 3 - 1; };
  for (let i = 0; i < m; i++) {
    const c = pal[kk[i] & 127] || pal[0], t = [ix[i * 3], ix[i * 3 + 1 + (espelho ? 1 : 0)], ix[i * 3 + 2 - (espelho ? 1 : 0)]];
    const q = t.map(v => { if (kk[i] < 128) return novo(v, c); const e = v * 128 + kk[i] - 128; if (!liso.has(e)) liso.set(e, novo(v, c)); return liso.get(e); });
    U.fromArray(P, q[0] * 3); V.fromArray(P, q[1] * 3).sub(U); W.fromArray(P, q[2] * 3).sub(U); V.cross(W); // normal da face (nas lisas, somada em cada ponto)
    for (const j of q) { N[j * 3] += V.x; N[j * 3 + 1] += V.y; N[j * 3 + 2] += V.z; } I.push(...q);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.normalizeNormals(); g.userData.keep = true; _blenderGeo.set(chave, g); return g;
}
'''

if __name__ == '__main__':
    main()
