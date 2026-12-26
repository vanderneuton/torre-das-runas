"""Modela a Coruja Rúnica, o Golem de Ardósia e o Mago no Blender e grava as formas prontas em src/js/08-modelos-blender.js.

Uso (precisa do Blender como módulo: pip install bpy):  python modelos/familiares.py
Eixos iguais aos do jogo: x para o lado, y para cima, z para a frente. A cor vai como um número por ponto; as cores
de verdade ficam no jogo (09-cena-3d-modelos.js e buildMage), então o visual comum e o especial usam a mesma forma.
"""
import base64
import math
import random
import struct
from pathlib import Path

import bpy  # precisa vir antes do bmesh
import bmesh
from mathutils import Euler, Matrix, Vector

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-modelos-blender.js'
ESCALA = 8000  # posições em inteiros de 16 bits (até 4 unidades)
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

    def casca(po, az, k=1.0):
        d = Vector((math.sin(az) * math.sin(po), math.cos(po), math.cos(az) * math.sin(po)))
        q = Vector((d.x * E.x, d.y * E.y, d.z * E.z)) * k
        bico = max(0, d.dot(Vector((0, 0.62, -0.78)))) ** 9  # a ponta do capuz cai para trás
        q += Vector((0, 0.1, -0.5)) * bico + Vector((0, -0.75, -0.02)) * max(0, bico - 0.3) ** 1.3
        q.z += 0.05 * max(0, d.z) * (1 - abs(d.y))
        return q

    def capuz(u, v, k=1.0):
        po = 0.0001 + v * BASE
        a = folga(po)
        return casca(po, a + u * (math.tau - 2 * a), k)
    chapa(cm, capuz, 40, 26, 0.045, dentro=cf, fecha=True)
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
    h = parte('mago_haste')
    tubo(h, [(X, -1.14, Z), (X, -0.4, Z), (X, 0.5, Z), (X, 1.6, Z)], [0.05, 0.062, 0.058, 0.07], 0, 8, 6)
    for y, g in ((-1.04, 0.078), (-0.18, 0.082), (0.5, 0.08), (1.2, 0.088)):
        tubo(bo, [(X, y - 0.035, Z), (X, y, Z), (X, y + 0.035, Z)], [g, g * 1.14, g], 0, 8, 2)
    tubo(bo, [(X, -1.08, Z), (X, -1.18, Z), (X, -1.36, Z)], [0.075, 0.06, 0.004], 0, 8, 4)
    for i in range(9):  # fita de luz enrolada na haste
        a, b = (0.55 + (i + k * 0.8) / 9 * 0.6 for k in (0, 1))
        tubo(bf, [(X + math.sin(y * 9) * 0.066, y, Z + math.cos(y * 9) * 0.066) for y in (a, (a + b) / 2, b)], [0.018], 7, 5, 2)
    tubo(bo, [(X, 1.5, Z), (X, 1.58, Z), (X, 1.66, Z), (X, 1.72, Z)], [0.08, 0.125, 0.105, 0.15], 0, 10, 4)
    G = 2.05  # altura da gema
    for s in (-1, 1):  # lua crescente em volta do cristal e duas garras menores
        tubo(bo, [(X + s * 0.05, 1.68, Z), (X + s * 0.27, 1.75, Z), (X + s * 0.41, 2.0, Z), (X + s * 0.36, 2.3, Z), (X + s * 0.2, 2.5, Z)], [0.055, 0.075, 0.07, 0.05, 0.006], 0, 8, 14)
        tubo(bo, [(X + s * 0.33, 1.81, Z), (X + s * 0.48, 1.77, Z), (X + s * 0.56, 1.66, Z)], [0.05, 0.035, 0.005], 0, 6, 5)
        tubo(bo, [(X, 1.7, Z + s * 0.06), (X, 1.8, Z + s * 0.19), (X, 1.98, Z + s * 0.19), (X, 2.1, Z + s * 0.12)], [0.045, 0.045, 0.034, 0.004], 0, 6, 8)
        bola(bf, (X + s * 0.415, 2.06, Z + 0.05), (0.035, 0.05, 0.035), 7, seg=4, aneis=2)
        bola(bf, (X + s * 0.415, 2.06, Z - 0.05), (0.035, 0.05, 0.035), 7, seg=4, aneis=2)
    q = parte('mago_gema')  # origem no centro da gema
    bm = bmesh.new()
    niveis = [(-0.34, 0), (-0.1, 0.165), (0.12, 0.165), (0.36, 0)]
    vs = [[bm.verts.new((math.cos(k / 6 * math.tau) * r, y, math.sin(k / 6 * math.tau) * r)) for k in range(6)] if r else [bm.verts.new((0, y, 0))] for y, r in niveis]
    for k in range(6):
        j = (k + 1) % 6
        bm.faces.new((vs[0][0], vs[1][k], vs[1][j])).material_index = 1 + k % 3
        bm.faces.new((vs[1][k], vs[1][j], vs[2][j], vs[2][k])).material_index = 1 + (k + 1) % 3
        bm.faces.new((vs[2][k], vs[2][j], vs[3][0])).material_index = 1 + (k + 2) % 3
    guardar(q, bm, (0, 0, 0), (0, 0, 0), False)


def empacota(tris):
    idx, pts, vs, ks = {}, [], [], []
    for cos, k in tris:
        t = []
        for co in cos:
            q = tuple(round(a * ESCALA) for a in co)
            if q not in idx:
                idx[q] = len(pts)
                pts.append(q)
            t.append(idx[q])
        if len(set(t)) == 3:
            vs += t
            ks.append(k)
    dado = struct.pack('<%dh' % (len(pts) * 3), *(a for q in pts for a in q)) + struct.pack('<%dH' % len(vs), *vs) + bytes(ks)
    return len(pts), len(ks), base64.b64encode(dado).decode()


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    coruja()
    golem()
    mago()
    linhas = []
    for nome, tris in PARTES.items():
        n, m, b = empacota(tris)
        print('%-16s %5d triângulos %5d pontos %6.1f KB' % (nome, m, n, len(b) / 1024))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text(CABECA + '\n'.join(linhas) + '\n};\n' + PE, encoding='utf-8')


CABECA = '''/* ---------- Formas modeladas no Blender ----------
   Arquivo gerado por modelos/familiares.py: não editar à mão. Cada parte guarda os pontos, os triângulos e, por triângulo, o número da cor (+128 = superfície lisa). */
const BLENDER = {
'''
PE = '''const _blenderGeo = new Map();
// geometria pronta de uma parte, com as cores da paleta nos pontos; fica guardada e é a mesma para todas as cópias do familiar
function blenderGeo(nome, cores, espelho) {
  const chave = nome + '|' + cores.join() + '|' + !!espelho; if (_blenderGeo.has(chave)) return _blenderGeo.get(chave);
  const [n, m, b64] = BLENDER[nome], b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer, sx = espelho ? -1 : 1;
  const p = new Int16Array(b, 0, n * 3), ix = new Uint16Array(b, n * 6, m * 3), kk = new Uint8Array(b, n * 6 + m * 6, m), pal = cores.map(c => new THREE.Color(c));
  const P = [], N = [], C = [], I = [], liso = new Map(), U = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3();
  const novo = (v, c) => { P.push(p[v * 3] / 8000 * sx, p[v * 3 + 1] / 8000, p[v * 3 + 2] / 8000); N.push(0, 0, 0); C.push(c.r, c.g, c.b); return P.length / 3 - 1; };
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
