"""Modela no Blender os objetos que ainda tinham a arte antiga: árvore de Natal, meteoro, beira do lago, cachoeira, pedras do gramado,
enfeites das festas, praça dos reinos e as peças pequenas dos vilarejos. Grava em src/js/08-objetos-blender.js (formas e cores, OBJETO_PAL).

Uso: python modelos/objetos.py
Eixos do jogo: x para o lado, y para cima e a frente em z (menos a praça e os vilarejos, que olham para -z). "_luz" = parte que brilha.
"""
import math
import random
from pathlib import Path

import bonecos as b  # traz o Blender
from escondidos import tira
from bonecos import chata, disco, tor, volta
from familiares import bola, bloco, bpy, chama, cone, cristal, parte, pedra, pena, prisma, tubo, Vector
from castelo import face
from reinos import poe

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-objetos-blender.js'
TAU = math.tau
PAL = {}
sen, co = math.sin, math.cos


def roda(R, y, n=14, fase=0.0):
    return [(sen(i / n * TAU + fase) * R, y, co(i / n * TAU + fase) * R) for i in range(n)]


def saia(p, linhas, n, cores, liso=False, fase=0.0):
    """Saia de bicos: linhas = [(raio dos bicos, raio dos vãos, y dos bicos, y dos vãos)] de cima para baixo; 2n lados."""
    m = 2 * n
    pts = [[(sen(i / m * TAU + fase) * (a if i % 2 else q), (ya if i % 2 else yq), co(i / m * TAU + fase) * (a if i % 2 else q)) for i in range(m)] for a, q, ya, yq in linhas]
    for j in range(len(linhas) - 1):
        for i in range(m):
            k = (i + 1) % m
            t = (i + 0.5) / m * TAU + fase
            c = cores[j] if isinstance(cores[j], int) else cores[j][(i // 2) % len(cores[j])]
            fora = Vector((sen(t), 0.35, co(t))) if linhas[j][0] < linhas[j + 1][0] else Vector((-sen(t) * 0.2, -1, -co(t) * 0.2))
            face(p, (pts[j][i], pts[j][k], pts[j + 1][k], pts[j + 1][i]), c + (128 if liso else 0), fora)


def estrela(R, k=0.46, x=0.0, y=0.0, n=5):
    return [(x + sen(i / (2 * n) * TAU) * (R if i % 2 == 0 else R * k), y + co(i / (2 * n) * TAU) * (R if i % 2 == 0 else R * k)) for i in range(2 * n)][::-1]


def facetada(p, R, esp, cores, k=0.46):
    """Estrela de cinco pontas com vinco no meio de cada ponta."""
    q = estrela(R, k)
    for s in (-1, 1):
        for i in range(len(q)):
            j = (i + 1) % len(q)
            face(p, ((*q[i], 0), (*q[j], 0), (0, 0, s * esp)), cores[i % 2], Vector((0, 0, s)))


def fogo(p, onde, k, cores):
    """Chama de desenho: três labaredas uma dentro da outra."""
    x, y, z = onde
    for i, (e, c) in enumerate(zip((1, 0.66, 0.36), cores)):
        chama(p, (x, y, z + i * 0.045 * k), 0.42 * k * e, 0.12 * k * e, c, vira=0.05 * k * e, seg=7)


def seixo(p, onde, tam, cor, borda_cor, semente, rot=(0, 0, 0), borda=0.05, n=13, torto=0.16):
    """Pedra arredondada de facetas grandes: casca convexa de pontos espalhados numa bola, com o chanfro claro."""
    r = random.Random(semente)
    bm = b.bmesh.new()
    for i in range(n):
        y = 1 - 2 * (i + 0.5) / n
        a = i * 2.39996 + r.uniform(-torto, torto) * 2
        q = math.sqrt(1 - y * y)
        k = 1 + r.uniform(-torto, torto * 0.4)
        bm.verts.new((co(a) * q * k * tam[0] / 2, y * k * tam[1] / 2, sen(a) * q * k * tam[2] / 2))
    b.bmesh.ops.convex_hull(bm, input=bm.verts)
    b.bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(20), verts=bm.verts, edges=bm.edges)
    b.f.guardar(p, bm, onde, rot, False, borda * 0.42, cor, borda_cor)


# ---------- Natal ----------
NIVEIS = [(2.62, 0.72, 2.35), (2.16, 1.85, 2.0), (1.68, 2.95, 1.75), (1.2, 3.98, 1.5), (0.74, 4.9, 1.35)]  # raio, y da ponta, altura


def natal():
    PAL['nat'] = ['#2f9a52', '#23784a', '#1a5c3c', '#f4f8ff', '#cfe0f6', '#7a4a2c', '#e23a48', '#ffcf4a', '#ffffff', '#3aa05a', '#4a8ff0', '#a92436', '#b06af0']
    c = parte('nat')
    r = random.Random(4)
    tor(c, (0, 0, 0), [(0.46, 0, 5), (0.36, 1.4, 5)], 9)
    tor(c, (0, 0, 0), [(3.05, -0.05, 3), (2.7, 0.14, 3), (1.6, 0.26, 3), (0, 0.32, 3)], 18)  # neve no pé
    for i, (R, y, h) in enumerate(NIVEIS):
        n = 11 - i * 1
        fs = i * 0.4
        saia(c, [(0.06, 0.05, y + h, y + h), (R * 0.5, R * 0.47, y + h * 0.5, y + h * 0.52), (R, R * 0.8, y, y + 0.2), (R * 0.45, R * 0.4, y + 0.24, y + 0.26)], n, [0, (0, 9), 2], fase=fs)
        m = 2 * n  # montinhos de neve nas pontas dos galhos
        for k in range(1, m, 2):
            a = k / m * TAU + fs
            bola(c, (sen(a) * R * 0.94, y + 0.1, co(a) * R * 0.94), (0.17, 0.085, 0.15), 3, (0, math.degrees(a), 0), 6, 4)
        # guirlanda dourada em ondas
        pts = []
        for k in range(m):
            a = k / m * TAU + fs
            q = 0.74 if k % 2 else 0.66
            pts.append((sen(a) * (R * q + 0.05), y + h * (0.3 if k % 2 else 0.4) + 0.03, co(a) * (R * q + 0.05)))
        tubo(c, pts, [0.055], 7, 4, fechado=True)
    # presentes com tampa e laço
    for x, z, w, h, d, ry, cor, fita in ((1.75, 1.6, 0.95, 0.72, 0.95, 20, 6, 7), (-1.6, 1.75, 0.8, 0.6, 0.8, -18, 10, 8), (0.15, 2.55, 1.15, 0.5, 0.85, 5, 7, 6), (-2.5, 0.35, 0.68, 0.9, 0.68, 40, 12, 7), (2.65, 0.1, 0.62, 0.55, 0.62, 60, 9, 6)):
        q = []
        bloco(q, (0, h / 2, 0), (w, h, d), cor, borda=0.03)
        bloco(q, (0, h, 0), (w + 0.1, 0.17, d + 0.1), cor, borda=0.03)
        bloco(q, (0, h / 2 + 0.03, 0), (0.17, h + 0.14, d + 0.13), fita, borda=0)
        bloco(q, (0, h / 2 + 0.03, 0), (w + 0.13, h + 0.14, 0.17), fita, borda=0)
        for s in (-1, 1):
            tubo(q, [(0, h + 0.1, 0), (s * 0.16, h + 0.33, 0.03), (s * 0.34, h + 0.27, 0), (s * 0.22, h + 0.12, -0.02), (0, h + 0.1, 0)], [0.05, 0.065, 0.065, 0.055, 0.04], fita, 5, 9)
        bola(q, (0, h + 0.13, 0), (0.09, 0.08, 0.09), fita, seg=7, aneis=5)
        poe(c, q, (x, 0.12, z), math.radians(ry))
    for x, z, g in ((0.95, 2.95, 12), (-0.75, 2.75, -14)):  # bengalas de doce
        q = [(0, 0, 0), (0, 0.35, 0), (0, 0.7, 0), (0.04, 0.88, 0), (0.18, 0.97, 0), (0.32, 0.88, 0), (0.34, 0.74, 0)]
        t = []
        L = b.curva(q, 14)
        for i in range(14):
            tubo(t, [L[i], L[i + 1]], [0.065], 6 if i % 2 else 8, 6, 1)
        poe(c, t, (x, 0.12, z), 0.2, 1, 0, math.radians(g))
    e = parte('nat_estrela')
    PAL['nat_estrela'] = ['#ffd84a', '#ffb42a']
    facetada(e, 0.72, 0.2, (0, 1))
    o = parte('nat_bola')  # raio 0,2; o branco recebe a cor de cada bola
    PAL['nat_bola'] = ['#ffffff', '#bdbdc6', '#fff2c0']
    bola(o, (0, 0, 0), (0.2, 0.2, 0.2), 0, seg=10, aneis=7)
    cone(o, (0, 0.21, 0), 0.075, 0.065, 0.08, 1, lados=7)
    tubo(o, [(sen(a) * 0.2, 0, co(a) * 0.2) for a in (i / 10 * TAU for i in range(10))], [0.018], 2, 4, fechado=True)


# ---------- Meteoro: 0 pedra · 1 clara · 2 escura · 3 lava · 4 lava clara · cristais ----------
def meteoro():
    PAL['met'] = ['#5b4a72', '#7d6a98', '#3b2f50', '#ff7a2a', '#ffc64a']
    PAL['met_cristal'] = ['#7fe3ff', '#b8f3ff', '#3fb4e6', '#5fd0f5']
    c = parte('met')
    seixo(c, (0, 0, 0), (1.95, 1.85, 1.95), 0, 1, 12, borda=0.045, n=22, torto=0.1)
    r = random.Random(6)
    onde = lambda i, n, f: Vector((sen(i * 2.4 + f) * math.sqrt(1 - (1 - 2 * (i + 0.5) / n) ** 2), 1 - 2 * (i + 0.5) / n, co(i * 2.4 + f) * math.sqrt(1 - (1 - 2 * (i + 0.5) / n) ** 2)))
    for i in range(8):  # calombos de pedra
        q = r.uniform(0.55, 0.8)
        seixo(c, onde(i, 8, 0) * 0.68, (q, q, q), (0, 2)[i % 2], 1, 20 + i, borda=0.03, n=11)
    for i in range(7):  # fendas acesas, em raio
        d = onde(i, 7, 1.1)
        u = d.cross(Vector((0.3, 1, 0.2))).normalized()
        v = d.cross(u)
        z = [(-0.36, 0.06), (-0.14, -0.08), (0.08, 0.09), (0.34, -0.05)]
        for q, w, cor in ((0.85, 0.075, 3), (0.88, 0.04, 4)):
            tubo(c, [((d + u * x + v * y).normalized()) * q for x, y in z], [0.02, w, w, 0.02], cor, 5, 6)
    k = parte('met_cristal')
    for i in range(6):
        a, e = i / 6 * TAU, (0.5, -0.35)[i % 2]
        d = Vector((co(e) * sen(a), sen(e), co(e) * co(a)))
        g = d.to_track_quat('Y', 'Z').to_matrix().to_4x4()
        t = []
        cristal(t, (0, 0, 0), 0.72, 0.2, (0, 1, 2, 3), lados=5)
        cristal(t, (0.2, 0, 0.05), 0.42, 0.12, (1, 0, 3, 2), (0, 0, -24), 5)
        k.extend(([g @ v + d * 0.7 for v in q], q2) for q, q2 in t)


# ---------- Beira do lago ----------
def lago():
    PAL['lag'] = ['#7d87a8', '#a4adc6', '#5f6888', '#5fa84a', '#3f9a48', '#69c054', '#c9702c', '#8a4a1e', '#b57c48', '#cf9a5c', '#7a4c2a', '#ecd29a', '#ffd76a', '#4a5068', '#ffffff', '#ff86c0', '#ffd23f', '#e0484a']
    c = parte('lag_pedras')  # montinho: a maior no meio
    seixo(c, (0, 0.3, 0), (1.7, 1.25, 1.35), 0, 1, 3, borda=0.05)
    seixo(c, (0.98, 0.16, 0.25), (1.05, 0.8, 0.9), 2, 0, 5, (0, 30, 0), borda=0.04)
    seixo(c, (-0.9, 0.12, 0.35), (0.8, 0.62, 0.75), 1, 1, 8, (0, 70, 0), borda=0.035)
    bola(c, (-0.05, 0.74, -0.02), (0.44, 0.13, 0.36), 3, seg=9, aneis=5)
    bola(c, (0.3, 0.62, 0.38), (0.2, 0.2, 0.16), 3, seg=7, aneis=4)
    r = random.Random(2)
    t = parte('lag_taboas')
    for i in range(6):  # folhas compridas que caem para fora
        a = i / 6 * TAU + 0.3
        h, q = r.uniform(1.3, 2.0), r.uniform(0.35, 0.6)
        d = (sen(a), co(a))
        tubo(t, [(d[0] * 0.12, 0, d[1] * 0.12), (d[0] * 0.18, h * 0.55, d[1] * 0.18), (d[0] * (0.2 + q * 0.5), h, d[1] * (0.2 + q * 0.5)), (d[0] * (0.25 + q), h * 0.86, d[1] * (0.25 + q))], [0.05, 0.085, 0.06, 0.008], 4 + i % 2, 4, 6)
    for x, z, h, g in ((0, 0, 2.1, 0), (0.3, 0.14, 1.65, 5), (-0.27, 0.12, 1.8, -5), (0.06, -0.26, 1.4, 2)):
        q = []
        tubo(q, [(0, 0, 0), (0, h, 0), (0, h + 0.62, 0)], [0.04, 0.035, 0.02], 4, 5, 3)
        tubo(q, [(0, h - 0.08, 0), (0, h, 0), (0, h + 0.36, 0), (0, h + 0.44, 0)], [0.06, 0.125, 0.125, 0.05], 6, 8, 6)
        poe(t, q, (x, 0, z), 0, 1, 0, math.radians(-g))
    f1 = parte('lag_tufo')
    for i in range(7):
        a = i / 7 * TAU
        h = 0.42 + (i % 3) * 0.13
        tubo(f1, [(sen(a) * 0.08, 0, co(a) * 0.08), (sen(a) * 0.14, h * 0.6, co(a) * 0.14), (sen(a) * 0.32, h, co(a) * 0.32)], [0.055, 0.05, 0.008], 4 + i % 2, 4, 3)
    f2 = parte('lag_flor')
    for x, z, h, k in ((0, 0, 0.5, 15), (0.24, 0.12, 0.36, 14), (-0.2, 0.14, 0.32, 16)):
        tubo(f2, [(x, 0, z), (x, h, z)], [0.03, 0.025], 4, 4, 2)
        for i in range(5):
            a = i / 5 * TAU
            bola(f2, (x + sen(a) * 0.1, h, z + co(a) * 0.1), (0.075, 0.04, 0.075), k, seg=6, aneis=4)
        bola(f2, (x, h + 0.035, z), (0.055, 0.045, 0.055), 16 if k != 16 else 14, seg=6, aneis=4)
    for s in (-1, 1):
        pena(f2, (s * 0.16, 0.26, 0), 0.26, 0.07, 5, (0, 0, s * 40), 0.03, 5, 4)
    # píer: z cresce para a água; tábuas tortinhas, estacas com corda, lampião e balde de pesca
    p = parte('lag_pier')
    for i in range(9):
        z = -1.4 + i * 0.53
        bloco(p, (r.uniform(-0.05, 0.05), 0.55 + r.uniform(-0.015, 0.015), z), (2.15 + r.uniform(-0.1, 0.1), 0.13, 0.47), 8 if i % 2 else 9, (0, r.uniform(-2, 2), 0), 0.03)
        for s in (-1, 1):
            bola(p, (s * 0.85, 0.625, z), (0.045, 0.025, 0.045), 13, seg=5, aneis=3)
    for s in (-1, 1):
        bloco(p, (s * 0.82, 0.42, 0.7), (0.16, 0.16, 4.4), 10, borda=0.02)
        cor = []
        for z in (-1.35, 0.7, 2.75):
            cone(p, (s * 1.12, 0.55, z), 0.15, 0.135, 1.5, 10, lados=8)
            bola(p, (s * 1.12, 1.31, z), (0.16, 0.08, 0.16), 9, seg=8, aneis=5)
            tubo(p, [(s * 1.12 + sen(a) * 0.15, 1.02, z + co(a) * 0.15) for a in (k / 8 * TAU for k in range(8))], [0.045], 11, 4, fechado=True)
            cor.append((s * 1.12, 1.02, z))
        for A, B in zip(cor, cor[1:]):
            tubo(p, [A, (A[0], 0.8, (A[2] + B[2]) / 2), B], [0.035], 11, 4, 5)
    tubo(p, [(-1.12, 1.3, 2.75), (-1.12, 2.15, 2.75), (-1.02, 2.3, 2.85), (-0.85, 2.28, 2.95)], [0.05], 10, 5, 7)  # lampião
    cone(p, (-0.85, 2.14, 2.95), 0.05, 0.13, 0.1, 13, (180, 0, 0), 7)
    cone(p, (-0.85, 1.94, 2.95), 0.1, 0.13, 0.28, 12, lados=7)
    cone(p, (-0.85, 1.78, 2.95), 0.14, 0.12, 0.06, 13, lados=7)
    tor(p, (0.62, 0.61, -0.75), [(0.2, 0, 17), (0.26, 0.36, 17), (0.2, 0.36, 13), (0, 0.27, 13)], 9)
    tubo(p, [(0.62 + q * 0.25, 0.97 + h, -0.75) for q, h in ((-1, 0), (-0.7, 0.2), (0, 0.28), (0.7, 0.2), (1, 0))], [0.02], 13, 4, 7)
    # vitória-régia: borda erguida e nervuras; flor de lótus
    PAL['lag_folha'] = ['#4cb848', '#7ad85a', '#2f8a3c']
    v = parte('lag_folha')
    n, ab = 14, 0.38
    ang = [ab / 2 + i / n * (TAU - ab) for i in range(n + 1)]
    for i in range(n):
        for (r0, y0), (r1, y1), k in (((0, 0.03), (0.52, 0.03), i % 2), ((0.52, 0.03), (0.65, 0.12), 1)):
            q = [(sen(ang[i]) * r0, y0, co(ang[i]) * r0), (sen(ang[i]) * r1, y1, co(ang[i]) * r1), (sen(ang[i + 1]) * r1, y1, co(ang[i + 1]) * r1), (sen(ang[i + 1]) * r0, y0, co(ang[i + 1]) * r0)]
            face(v, q[1:] if r0 == 0 else q, k if r0 == 0 else 1, Vector((0, 1, 0)))
            q = [(x, y - 0.06, z) for x, y, z in q]
            face(v, q[1:] if r0 == 0 else q, 2, Vector((0, -1, 0)))
        a0, a1 = ang[i], ang[i + 1]
        face(v, [(sen(a) * 0.65, y, co(a) * 0.65) for a, y in ((a0, 0.06), (a1, 0.06), (a1, 0.12), (a0, 0.12))], 2, Vector((sen(a0), 0, co(a0))))
    for i in (2, 5, 7, 9, 12):
        tubo(v, [(0, 0.035, 0), (sen(ang[i]) * 0.5, 0.035, co(ang[i]) * 0.5)], [0.022, 0.012], 2, 3, 1)
    PAL['lag_lotus'] = ['#ff9ccf', '#ffc9e6', '#ffd84a']
    l = parte('lag_lotus')
    for m, q, g, k in ((8, 0.24, 62, 0), (6, 0.22, 34, 1)):
        for i in range(m):
            a = i / m * 360 + (15 if k else 0)
            s = math.radians(a)
            e = math.radians(g)
            bola(l, (sen(s) * sen(e) * q * 0.62, 0.05 + co(e) * q * 0.62, co(s) * sen(e) * q * 0.62), (0.075, 0.16, 0.032), k, b.f.deitada((sen(s) * sen(e), co(e), co(s) * sen(e)), (0, 1, 0)), 6, 5)
    bola(l, (0, 0.12, 0), (0.07, 0.07, 0.07), 2, seg=7, aneis=5)


# ---------- Cachoeira: x para o lado, z para a torre, y = 0 no chão da base. A água cai em x -3,5 a 3,5, de y 22 a 1,5 ----------
def cachoeira():
    PAL['cach'] = ['#7b82a0', '#9aa2bd', '#5f6684', '#474d68', '#4f9a4c', '#74bd58', '#3a7f48', '#7a4a2c', '#dceeff']
    c = parte('cach')
    r = random.Random(9)
    pedra(c, (0, 9.5, -7.5), (18, 32, 9), 3, 3, 2, borda=0.2)  # parede escura atrás da água
    # colunas de pedra: do meio para fora, cada vez mais baixas
    for s in (-1, 1):
        for i, (x, z, w, h, d) in enumerate(((6.0, -1.6, 5.4, 25.0, 6.5), (10.6, -3.2, 6.2, 28.5, 7.5), (15.4, -2.4, 6.0, 21.5, 7.0), (19.8, -3.4, 5.6, 15.0, 6.5), (8.2, 1.5, 4.6, 11.5, 4.8), (13.2, 1.6, 4.4, 8.0, 4.5), (17.4, 1.4, 4.0, 5.2, 4.2))):
            h2 = h + r.uniform(-1.6, 1.6) + (1.5 if s > 0 and i % 2 else 0)
            k = 1 if i < 4 else 2
            pedra(c, (s * x, h2 / 2 - 3, z), (w, h2 + 6, d), (0, 2, 0, 2, 1, 0, 2)[i], 1 if i % 2 == 0 else 0, 40 + i * 3 + (s > 0), (0, r.uniform(-14, 14), 0), 1.08, 0.32, 0.07)
            if i not in (4, 5, 6):  # degrau de pedra no meio da coluna
                pedra(c, (s * (x + 0.3), h2 * 0.42, z + d * 0.36), (w * 0.72, h2 * 0.32, d * 0.5), (2, 0)[i % 2], 1, 70 + i + (s > 0) * 9, (0, r.uniform(-18, 18), 0), borda=0.25)
            y = h2 + 0.1  # tampa de grama que escorre pela beirada
            bola(c, (s * x, y - 0.1, z), (w * 0.56, 1.0, d * 0.56), 4, (0, r.uniform(0, 60), 0), 10, 6)
            for q in range(4):
                a = r.uniform(-1.2, 1.2)
                bola(c, (s * x + sen(a) * w * 0.47, y - 0.55, z + co(a) * d * 0.47), (0.75, 1.15, 0.6), 5 if q % 2 else 4, seg=7, aneis=5)
    pedra(c, (-4.1, 20.4, 0.2), (2.9, 5.4, 4.2), 1, 1, 90, (0, 10, 0), borda=0.25)  # beiradas de onde a água cai
    pedra(c, (4.1, 20.2, 0.2), (2.9, 5.0, 4.2), 0, 1, 91, (0, -12, 0), borda=0.25)
    bola(c, (-4.1, 23.1, 0.2), (1.5, 0.6, 2.0), 5, seg=9, aneis=5)
    bola(c, (4.1, 22.8, 0.2), (1.5, 0.6, 2.0), 5, seg=9, aneis=5)
    for x, y, z, k in ((-10.4, 28.6, -3.4, 1.5), (10.9, 30.4, -3.4, 1.35), (15.3, 21.8, -2.6, 1.05), (-15.6, 21.4, -2.4, 1.2), (-19.7, 15.2, -3.2, 0.95), (6.6, 25.4, -2.6, 0.9)):  # pinheiros no alto
        cone(c, (x, y + 0.6 * k, z), 0.4 * k, 0.32 * k, 1.8 * k, 7, lados=7)
        for j, (R, h) in enumerate(((2.0, 2.6), (1.55, 2.3), (1.05, 2.0))):
            q = []
            saia(q, [(0.05, 0.05, h, h), (R, R * 0.82, 0, 0.3), (R * 0.4, R * 0.4, 0.35, 0.35)], 6, [(6, 4), 3], fase=j * 0.5)
            poe(c, q, (x, y + (1.2 + j * 1.35) * k, z), 0, k)
    for s in (-1, 1):  # cipós, moitas e pedras do poço
        for x, y in ((5.2, 16.5), (6.8, 19.0), (9.0, 21.0)):
            tubo(c, [(s * x, y + 5, 2.1), (s * (x + 0.2), y + 2, 2.6), (s * (x - 0.1), y, 2.45)], [0.2, 0.16, 0.06], 5, 5, 5)
        for x, z, k in ((5.4, 4.6, 1.9), (3.9, 6.6, 1.35), (7.8, 5.0, 1.3)):
            seixo(c, (s * x, 0.3, z), (k * 1.9, k * 1.6, k * 1.6), r.choice((0, 1, 2)), 1, int(x * 10) + (s > 0), (0, r.uniform(0, 90), 0), borda=0.12)
    e = parte('cach_espuma')
    PAL['cach_espuma'] = ['#ffffff', '#dcecff']
    for x, y, z, q in ((0, 0, 0, 0.8), (0.55, 0.1, 0.25, 0.5), (-0.5, -0.1, 0.3, 0.55), (0.1, 0.45, -0.25, 0.45)):
        bola(e, (x, y, z), (q, q * 0.9, q), 0, seg=8, aneis=6)


# ---------- Pedras soltas do gramado (0,6 de raio) ----------
def pedras():
    PAL['ped'] = ['#747d9b', '#8e97b2', '#5f6785', '#4f8f42', '#64a64a']
    a = parte('ped_a')
    seixo(a, (0, 0.1, 0), (1.4, 1.1, 1.2), 0, 1, 4, borda=0.05)
    seixo(a, (0.68, -0.1, 0.32), (0.7, 0.58, 0.62), 2, 1, 6, (0, 40, 0), borda=0.03)
    bola(a, (-0.05, 0.49, -0.03), (0.36, 0.11, 0.3), 3, seg=8, aneis=5)
    bola(a, (0.2, 0.4, 0.26), (0.16, 0.12, 0.13), 4, seg=6, aneis=4)
    k = parte('ped_b')
    seixo(k, (-0.2, 0.02, 0), (1.2, 0.85, 1.05), 1, 1, 14, borda=0.05)
    seixo(k, (0.5, 0.08, -0.1), (0.85, 1.1, 0.8), 0, 1, 17, (0, 25, 6), borda=0.04)
    seixo(k, (0.15, -0.16, 0.58), (0.5, 0.42, 0.46), 2, 1, 19, borda=0.025)
    bola(k, (-0.28, 0.33, 0.02), (0.32, 0.09, 0.27), 4, seg=8, aneis=5)


# ---------- Carnaval: 0 amarelo · 1 verde · 2 rosa · 3 azul · 4 roxo · 5 ouro · 6 branco · 7 roxo escuro · 8 couro · 9 madeira · 10 preto · 11 vermelho · 12 laranja ----------
CARN = ['#ffcf2e', '#22b85a', '#ff4796', '#2f86ff', '#9a44f5', '#f0b93a', '#ffffff', '#5a26a8', '#fff0d2', '#b87a40', '#1c1030', '#e8383a', '#ff8a2a']


def pluma(p, L, w, cor, cor2, onde, rz, rx=0.0, olho=True):
    """Pluma de carnaval: haste clara, ponta de outra cor e um olho no alto."""
    q = []
    forma = volta([(0, 0), (w * 0.34, L * 0.3), (w * 0.52, L * 0.68), (w * 0.3, L * 0.94), (0, L), (-w * 0.3, L * 0.94), (-w * 0.52, L * 0.68), (-w * 0.34, L * 0.3)], 2)
    prisma(q, forma, w * 0.2, cor, 0, w * 0.05)
    if olho:
        prisma(q, [(x * w * 0.3, L * 0.74 + y * w * 0.42) for x, y in disco(0, 0, 1, 1, 8)], w * 0.3, cor2, 0, 0)
        prisma(q, [(x * w * 0.14, L * 0.74 + y * w * 0.2) for x, y in disco(0, 0, 1, 1, 6)], w * 0.38, 6, 0, 0)
    tubo(q, [(0, 0, w * 0.1), (0, L * 0.58, w * 0.1)], [w * 0.06, w * 0.03], 6, 4, 1)
    poe(p, q, onde, 0, 1, rx, math.radians(rz))


def mascara(p, onde, k, esq, dir_):
    """Máscara de baile curvada, com abas douradas, olhos vazados (fundo escuro) e joia."""
    q = []
    for s, cor in ((-1, esq), (1, dir_)):
        def lado(e):
            base = volta([(0, 0.5), (0.55, 0.78), (1.2, 0.85), (2.1, 1.2), (2.0, 0.25), (1.65, -0.5), (0.98, -0.82), (0.4, -0.55), (0, -0.2)], 2)
            cx, cy = 1.0, 0.15
            return [(s * max(0, cx + (x - cx) * e), cy + (y - cy) * e) for x, y in base]
        def molda(t, z0):  # as pontas recuam
            return [([Vector((v[0], v[1], v[2] + z0 - 0.13 * v[0] ** 2)) for v in pts], c) for pts, c in t]
        t = []
        prisma(t, lado(1.12), 0.2, 5, 0, 0.04)
        q += molda(t, 0)
        t = []
        prisma(t, lado(0.97), 0.3, cor, 0, 0.04)
        q += molda(t, 0.05)
        olh = [(s * (0.98 + x * 0.47 * co(0.28) - y * 0.25 * sen(0.28)), 0.12 + x * 0.47 * sen(0.28) + y * 0.25 * co(0.28)) for x, y in disco(0, 0, 1, 1, 14)]
        t = []
        prisma(t, olh, 0.42, 10, 0, 0)
        tubo(t, [(x, y, 0.2) for x, y in olh], [0.065], 5, 5, fechado=True)
        for x, y in ((1.75, 0.8), (1.62, 0.1), (0.95, -0.55), (0.55, 0.52), (1.2, 0.62)):
            bola(t, (s * x, y, 0.17), (0.075, 0.075, 0.06), 6, seg=6, aneis=4)
        q += molda(t, 0.05)
    cristal(q, (0, 0.05, 0.2), 0.72, 0.24, (2, 6, 2, 12), lados=6)
    poe(p, q, onde, 0, k)


def tambor(p, x, z, r, h, cor, y=0.0):
    tor(p, (x, y, z), [(0, 0, cor), (r * 0.9, 0, cor), (r, h * 0.5, cor), (r * 0.9, h, 8), (0, h + 0.06, 8)], 14)
    for t in (0.05, 0.95):
        tubo(p, [(x + q[0], y + h * t, z + q[2]) for q in roda(r * 0.93, 0, 14)], [r * 0.09], 5, 5, fechado=True)
    n = 8
    for i in range(n * 2):  # cordas em zigue-zague
        a, d = i / (2 * n) * TAU, (i + 1) / (2 * n) * TAU
        y0, y1 = (h * 0.12, h * 0.88) if i % 2 else (h * 0.88, h * 0.12)
        tubo(p, [(x + sen(a) * r * 0.95, y + y0, z + co(a) * r * 0.95), (x + sen((a + d) / 2) * r * 1.03, y + h / 2, z + co((a + d) / 2) * r * 1.03), (x + sen(d) * r * 0.95, y + y1, z + co(d) * r * 0.95)], [0.032], 6, 4, 2)


def carnaval():
    PAL['carn'] = CARN
    c = parte('carn')
    tor(c, (0, 0, 0), [(3.55, 0, 4), (3.5, 0.8, 5), (3.3, 0.86, 7), (2.6, 0.86, 0), (2.55, 1.5, 5), (2.35, 1.56, 12), (0, 1.56, 12)], 28)
    for R, y, t in ((3.56, 0.82, 0.1), (3.6, 0.08, 0.1), (2.6, 1.5, 0.09)):
        tubo(c, roda(R, y, 28), [t], 5, 5, fechado=True)
    for i in range(14):  # panos em meia-lua e bolas de luz no palco
        a = i / 14 * 360
        s = math.radians(a)
        t = []
        prisma(t, [(-0.74, 0.3)] + [(-0.74 + k / 8 * 1.48, 0.24 - sen(k / 8 * math.pi) * 0.42) for k in range(9)] + [(0.74, 0.3)], 0.1, (2, 1, 3)[i % 3] if i < 12 else (0, 2)[i % 2], 0, 0.02)
        poe(c, t, (sen(s) * 3.52, 0.42, co(s) * 3.52), s)
        bola(c, (sen(s + 0.224) * 3.64, 0.66, co(s + 0.224) * 3.64), (0.12, 0.12, 0.1), 0, seg=7, aneis=5)
        s2 = s + 0.1
        prisma_t = []
        prisma(prisma_t, estrela(0.23), 0.08, (6, 2)[i % 2], 0, 0.015)
        poe(c, prisma_t, (sen(s2) * 2.6, 1.17, co(s2) * 2.6), s2)
    for i in range(13):  # leque de plumas em duas alturas
        u = (i - 6) / 6
        pluma(c, 4.5 - abs(u) * 0.8, 1.02, i % 5, (i + 2) % 5, (u * 1.0, 2.15, -0.55 - (i % 2) * 0.2), -u * 74)
    for i in range(8):
        u = (i - 3.5) / 3.5
        pluma(c, 2.75 - abs(u) * 0.3, 0.72, (i + 3) % 5, 6, (u * 0.9, 2.3, -0.2 - (i % 2) * 0.1), -u * 70, olho=False)
    cone(c, (0, 1.95, -0.35), 0.42, 0.24, 1.0, 5, lados=10)
    mascara(c, (0, 3.0, 0.3), 1.28, 4, 1)
    tambor(c, -2.95, 2.75, 0.92, 1.35, 11)
    tambor(c, 3.05, 2.6, 0.76, 1.1, 3)
    tambor(c, 2.05, 3.65, 0.56, 0.72, 12)
    for x, g in ((-1.3, 28), (-0.75, -22)):  # chocalhos no chão
        t = []
        tubo(t, [(0, 0, 0), (0, 0.62, 0)], [0.07, 0.055], 9, 6, 2)
        bola(t, (0, 0.88, 0), (0.29, 0.35, 0.29), 1 if g > 0 else 2, seg=10, aneis=7)
        tubo(t, roda(0.285, 0.88, 10), [0.045], 0, 4, fechado=True)
        poe(c, t, (x, 0.27, 3.95), math.radians(g), 1, math.radians(84))
    for s, k in ((-1, 2), (1, 0), (-1.35, 3), (1.35, 1)):  # serpentinas
        L = []
        for i in range(37):
            u = i / 36
            a = u * 19
            L.append((s * (2.2 + u * 1.45) + co(a) * 0.3, 5.7 - u * 5.4 + sen(u * 3.1) * 1.0, 0.35 + abs(s) * 0.45 + sen(a) * 0.3))
        tubo(c, L, [0.085], k, 4, 90)
    m = parte('carn_peca')  # máscara que voa: as cores 4 e 1 mudam a cada uma
    for i in range(7):
        u = (i - 3) / 3
        pluma(m, 1.75 - abs(u) * 0.3, 0.5, (0, 2, 3, 12, 3, 2, 0)[i], 5, (u * 0.6, 0.38, -0.18 - (i % 2) * 0.07), -u * 54)
    mascara(m, (0, 0, 0.05), 0.72, 4, 1)
    tubo(m, [(1.42, 0.1, -0.25), (1.46, -0.8, -0.2), (1.5, -1.75, -0.15)], [0.065, 0.06, 0.05], 5, 6, 3)
    bola(m, (1.5, -1.8, -0.15), (0.11, 0.11, 0.11), 2, seg=7, aneis=5)
    PAL['carn_peca_0'] = [*CARN]; PAL['carn_peca_0'][4], PAL['carn_peca_0'][1] = '#ff4796', '#2f86ff'
    PAL['carn_peca_1'] = CARN
    PAL['carn_peca_2'] = [*CARN]; PAL['carn_peca_2'][4], PAL['carn_peca_2'][1] = '#ff8a2a', '#9a44f5'


# ---------- Ovos: 0 base · 1 faixa · 2 risco ----------
def ovo_r(y):
    """Raio do ovo de altura 2,56 (y de -1,28 a 1,28)."""
    return math.sqrt(max(0, 1 - (y / 1.28) ** 2)) * (1 - 0.125 * y)


def ovo(p, tipo, onde=(0, 0, 0), k=1.0, rot=(0, 0, 0), cores=(0, 1, 2)):
    q = []
    B, F, R = cores
    ys = [-1.28, -1.12, -0.85, -0.5, -0.14, 0.22, 0.56, 0.86, 1.1, 1.28]
    faixa = {0: (4, 5), 1: (), 2: (2, 5, 7)}[tipo]
    tor(q, (0, 0, 0), [(ovo_r(y), y, F if i in faixa else B) for i, y in enumerate(ys)], 16)
    def zig(y, amp, n, cor, r):
        tubo(q, [(sen(a) * (ovo_r(yy) + 0.012), yy, co(a) * (ovo_r(yy) + 0.012)) for a, yy in ((i / (2 * n) * TAU, y + (amp if i % 2 else -amp)) for i in range(2 * n))], [r], cor, 4, fechado=True)
    def pinta(y, n, r, cor, fase=0.0):
        for i in range(n):
            a = (i + fase) / n * TAU
            bola(q, (sen(a) * ovo_r(y), y, co(a) * ovo_r(y)), (r, r * 1.15, r), cor, seg=6, aneis=4)
    if tipo == 0:
        zig(0.22, 0.13, 8, R, 0.05)
        zig(-0.16, 0.0, 9, R, 0.04)
        zig(0.58, 0.0, 9, R, 0.04)
        pinta(0.86, 7, 0.09, F)
        pinta(-0.55, 9, 0.1, F, 0.5)
    elif tipo == 1:
        for j, y in enumerate((-0.8, -0.4, 0.02, 0.44, 0.84)):
            pinta(y, (7, 9, 9, 8, 6)[j], 0.13, F if j % 2 else R, (j % 2) / 2)
    else:
        zig(0.02, 0.12, 9, R, 0.05)
        zig(-0.68, 0.0, 9, R, 0.045)
        zig(0.7, 0.0, 9, R, 0.045)
    t = []
    poe(t, q, (0, 0, 0), math.radians(rot[1]), k, math.radians(rot[0]), math.radians(rot[2]))
    poe(p, t, onde)


def tulipa(p, x, z, h, cor, g=0.0):
    q = []
    tubo(q, [(0, 0, 0), (0.03, h * 0.5, 0), (0, h, 0)], [0.05, 0.045, 0.04], 3, 5, 3)
    for s in (-1, 1):
        tubo(q, [(s * 0.03, 0.02, 0), (s * 0.15, h * 0.4, 0.03), (s * 0.3, h * 0.72, 0)], [0.05, 0.1, 0.01], 4, 4, 4)
    tor(q, (0, h - 0.02, 0), [(0, 0, cor), (0.15, 0.03, cor), (0.215, 0.17, cor), (0.18, 0.36, cor), (0.1, 0.3, cor), (0, 0.2, cor)], 8)
    for i in range(4):
        a = i / 4 * TAU
        cone(q, (sen(a) * 0.125, h + 0.38, co(a) * 0.125), 0.105, 0, 0.24, cor, lados=5)
    poe(p, q, (x, 0, z), g)


def pascoa():
    # 0 a 2 ovo rosa · 3 folha · 4 folha clara · 5 a 7 ovo azul · 8 a 10 ovo lilás · 11 a 13 ovo verde · 14 palha · 15 palha escura · 16 terra · 17 vermelho · 18 laranja
    P = PAL['pasc'] = ['#ff7fc0', '#ffffff', '#ffe066', '#3f9a4a', '#66c054', '#5fb8ff', '#ffffff', '#ff6aae', '#a682ff', '#fff0a0', '#ffffff', '#6fdc8a', '#ffffff', '#ffb04a', '#dcae58', '#b07c38', '#7e5630', '#ff4f82', '#ff8a3a', '#ffd23a', '#c07aff', '#ffffff']
    c = parte('pasc')  # ninho em z = 2,4; o coelho senta atrás, em z = -1,5
    r = random.Random(7)
    tor(c, (0, 0, 2.4), [(1.5, 0, 15), (2.1, 0.45, 14), (2.15, 0.78, 14), (1.75, 0.82, 15), (1.5, 0.45, 16), (0, 0.4, 16)], 18, sz=0.7)
    for i in range(34):  # palha trançada
        a, y, s = i / 34 * TAU + r.uniform(-0.1, 0.1), 0.15 + (i % 4) * 0.2, r.choice((-1, 1))
        L = []
        for k in range(4):
            q = a + (k - 1.5) * 0.2 * s
            R = 2.02 + y * 0.18 + (0.09 if k in (1, 2) else -0.02)
            L.append((sen(q) * R, y + (k - 1.5) * r.uniform(-0.09, 0.09), 2.4 + co(q) * R * 0.7))
        tubo(c, L, [0.04, 0.075, 0.075, 0.03], 14 + i % 2, 4, 4)
    ovo(c, 0, (-1.0, 1.2, 2.3), 0.72, (6, 25, 12), (0, 1, 2))
    ovo(c, 2, (0.1, 1.38, 1.95), 0.8, (0, 0, -2), (5, 6, 7))
    ovo(c, 1, (1.1, 1.16, 2.4), 0.68, (6, -20, -14), (8, 9, 10))
    ovo(c, 0, (-0.1, 0.98, 3.0), 0.52, (20, 10, 6), (11, 12, 13))
    ovo(c, 2, (-3.75, 0.42, 4.3), 0.36, (0, 0, 40), (5, 6, 7))
    ovo(c, 1, (4.3, 0.42, 3.9), 0.36, (0, 0, -40), (8, 9, 10))
    ovo(c, 0, (0.9, 0.38, 4.9), 0.36, (50, 0, 30), (11, 12, 13))
    for i, (x, z, k) in enumerate(((-3.4, 1.6, 17), (-3.0, 2.6, 19), (-2.6, 3.7, 18), (3.1, 1.4, 20), (2.9, 2.7, 17), (3.5, 3.2, 21), (-3.4, 3.4, 21), (2.3, 4.0, 19), (-1.6, 4.4, 20), (4.1, 2.2, 19), (-2.5, 0.5, 20), (2.5, 0.3, 18))):
        tulipa(c, x, z, 0.8 + (i % 3) * 0.2, k, i)
    for t in range(3):  # ovo que se acha no gramado, com capim e flor em volta
        PAL['ovo_%d' % t] = [P[(0, 5, 8)[t]], P[(1, 6, 9)[t]], P[(2, 7, 10)[t]], P[3], P[4], '#ffd1ea', '#ffd23a']
        o = parte('ovo_%d' % t)
        ovo(o, (0, 2, 1)[t], (0, 0, 0), 0.95, (3, 0, -9))
        for i in range(16):
            a = i / 16 * TAU
            h = 0.5 + r.random() * 0.35
            tubo(o, [(sen(a) * 0.68, -1.25, co(a) * 0.68), (sen(a) * 0.8, -1.25 + h * 0.6, co(a) * 0.8), (sen(a) * 1.02, -1.25 + h, co(a) * 1.02)], [0.09, 0.075, 0.01], 3 + i % 2, 4, 3)
        for i in range(5):
            a = i / 5 * TAU
            bola(o, (0.95 + sen(a) * 0.17, -0.85 + co(a) * 0.17, 0.55), (0.125, 0.125, 0.07), 5, seg=7, aneis=5)
        bola(o, (0.95, -0.85, 0.6), (0.1, 0.1, 0.08), 6, seg=7, aneis=5)
        tubo(o, [(0.95, -1.25, 0.5), (0.95, -0.85, 0.5)], [0.05, 0.045], 3, 5, 2)


# ---------- São João ----------
SJ = ['#8a5530', '#6b3f22', '#e0b070', '#8089a8', '#a9b1c8', '#5f6785', '#e8383a', '#ffd23a', '#2f9a4a', '#3a7dff', '#ff8a2a', '#ffffff', '#a8683a', '#cf9450', '#4a5266', '#5fbf4a', '#fff0b0', '#c0282e', '#3a2a1e']


def espiga(p, onde, k, ry, rz):
    q = []
    tor(q, (0, 0, 0), [(0.1, -0.1, 7), (0.2, 0.12, 7), (0.2, 0.5, 7), (0.12, 0.8, 7), (0, 0.9, 7)], 8)
    for j in range(5):
        for i in range(7):
            a = (i + (j % 2) / 2) / 7 * TAU
            R = 0.2 if j < 4 else 0.13
            bola(q, (sen(a) * R, 0.15 + j * 0.145, co(a) * R), (0.062, 0.062, 0.045), 16 if (i + j) % 3 else 7, (0, math.degrees(a), 0), 5, 3)
    for i in range(3):
        a = i / 3 * TAU + 0.4
        tubo(q, [(sen(a) * 0.08, -0.22, co(a) * 0.08), (sen(a) * 0.24, 0.12, co(a) * 0.24), (sen(a) * 0.34, 0.6, co(a) * 0.34)], [0.06, 0.13, 0.01], 8 + 7 * (i % 2), 4, 4)
    poe(p, q, onde, math.radians(ry), k, 0, math.radians(rz))


def varal(p, A, B, cai, n=9):
    """Corda com bandeirinhas de São João, cada uma balançando para um lado."""
    A, B = Vector(A), Vector(B)
    pt = lambda u: A.lerp(B, u) - Vector((0, sen(u * math.pi) * cai, 0))
    tubo(p, [pt(i / 8) for i in range(9)], [0.035], 18, 4, 8)
    ry = math.atan2(-(B.z - A.z), B.x - A.x)
    for i in range(n):
        q = []
        prisma(q, [(-0.27, 0.02), (-0.27, -0.72), (0, -0.48), (0.27, -0.72), (0.27, 0.02)], 0.05, (6, 7, 8, 9, 10, 11)[i % 6], 0, 0)
        poe(p, q, pt((i + 0.5) / n), ry, 1, 0.18 * sen(i * 2.1), 0)


def saojoao():
    PAL['sj'] = SJ
    c = parte('sj')
    r = random.Random(5)
    for j in range(5):  # fogueira de toras cruzadas
        L = 3.3 - j * 0.42
        for s in (-1, 1):
            t = []
            d = L * 0.36
            cone(t, (0, 0, 0), 0.27, 0.25, L, j % 2, (0, 0, 90), 9)
            for e in (-1, 1):
                cone(t, (e * L / 2, 0, 0), 0.2, 0.2, 0.07, 2, (0, 0, 90), 8)
                cone(t, (e * (L / 2 + 0.02), 0, 0), 0.09, 0.09, 0.07, 13, (0, 0, 90), 6)
            bola(t, (L * 0.2 * s, 0.2, 0.1), (0.12, 0.1, 0.1), 1 - j % 2, seg=6, aneis=4)
            poe(c, t, (s * d, 0.3 + j * 0.5, 0) if j % 2 else (0, 0.3 + j * 0.5, s * d), math.pi / 2 if j % 2 else 0, 1, 0, r.uniform(-0.03, 0.03))
    for i in range(13):
        a = i / 13 * TAU
        s = r.uniform(0.85, 1.1)
        seixo(c, (sen(a) * 2.62, 0.22, co(a) * 2.62), (s * 1.12, 0.92, s), (3, 5, 3)[i % 3], 4, i, (0, math.degrees(a), 0), borda=0.05)
    P = [(-3.5, 2.9, 5.2), (-1.6, -3.3, 6.2), (3.4, -3.3, 6.2), (5.0, 2.8, 5.2)]
    for k, (x, z, h) in enumerate(P):  # mastros com fita enrolada
        cone(c, (x, h / 2, z), 0.17, 0.13, h, 12, lados=8)
        tubo(c, [(x + sen(u * 0.9) * (0.165 - u / 30 * 0.03), 0.3 + u * (h - 0.6) / 30, z + co(u * 0.9) * (0.165 - u / 30 * 0.03)) for u in range(31)], [0.055], (6, 9, 8, 10)[k], 4, 45)
        bola(c, (x, h + 0.12, z), (0.27, 0.27, 0.27), 7, seg=9, aneis=6)
        for g in range(3):
            t = []
            prisma(t, [(0, 0), (0.1, -0.5), (0.02, -0.95), (0.2, -0.85), (0.24, -0.4), (0.14, 0)], 0.04, (6, 9, 8)[g], 0, 0)
            poe(c, t, (x, h - 0.05, z), g * 2.1 + k)
    top = [(x, h - 0.1, z) for x, z, h in P]
    for A, B in zip(top, top[1:]):
        varal(c, A, B, 0.75, 8)
    varal(c, top[0], top[2], 0.5, 11)
    # barraca de comidas
    t = []
    for x in (-1.35, 1.35):
        for z in (-0.7, 0.62):
            cone(t, (x, 1.45, z), 0.1, 0.09, 2.9, 0, lados=7)
    for i in range(6):
        bloco(t, (-1.1 + i * 0.44, 0.52, 0.5), (0.41, 0.98, 0.12), 12 if i % 2 else 13, borda=0.025)
    bloco(t, (0, 0.5, -0.05), (2.6, 0.96, 0.95), 1, borda=0.02)
    bloco(t, (0, 1.08, 0.05), (3.0, 0.15, 1.4), 13, borda=0.03)
    for i in range(7):  # toldo listrado com babado
        x = -1.41 + i * 0.47
        k = 11 if i % 2 else 6
        tubo_t = []
        bloco(tubo_t, (0, 0, 0), (0.47, 0.1, 2.0), k, borda=0)
        poe(t, tubo_t, (x, 3.0, 0), 0, 1, math.radians(17))
        prisma(t, [(x - 0.235, 2.74)] + [(x - 0.235 * co(a), 2.62 - 0.23 * sen(a)) for a in (q / 5 * math.pi for q in range(6))] + [(x + 0.235, 2.74)], 0.09, k, 0.96, 0)
    prisma(t, [(-0.95, 3.16), (0.95, 3.16), (0.95, 3.72), (-0.95, 3.72)], 0.12, 12, 0.25, 0.04, 13)
    espiga(t, (-0.5, 3.44, 0.36), 0.62, 0, -78)
    tor(t, (-0.82, 1.15, 0.1), [(0.3, 0, 14), (0.42, 0.16, 14), (0.4, 0.44, 14), (0.47, 0.5, 14), (0.36, 0.5, 7), (0, 0.6, 7)], 12)
    for i in range(6):
        bola(t, (-0.82 + sen(i * 1.05) * 0.2, 1.72 + (i % 2) * 0.05, 0.1 + co(i * 1.05) * 0.2), (0.12, 0.1, 0.12), 16, seg=6, aneis=4)
    for x, y, ry, k in ((0.35, 1.3, 20, 0.72), (0.4, 1.3, -10, 0.72), (0.45, 1.52, 5, 0.72)):
        espiga(t, (x + 0.6, y, 0.22 if ry > 10 else 0.5 if ry < 0 else 0.35), k, ry, 84)
    for x in (0.0, 0.24):  # maçãs do amor
        bola(t, (x, 1.34, 0.45), (0.12, 0.12, 0.12), 6, seg=8, aneis=6)
        tubo(t, [(x, 1.4, 0.45), (x, 1.68, 0.45)], [0.022], 2, 4, 1)
    poe(c, t, (4.3, 0, -0.5), -0.45)
    # sanfona encostada nas pedras
    t = []
    for s, w in ((-1, 0.26), (1, 0.26)):
        bloco(t, (s * 0.52, 0.42, 0), (w, 0.84, 0.46), 17, (0, 0, s * -8), 0.05)
        for k in range(4):
            bloco(t, (s * 0.6, 0.2 + k * 0.16, 0.25), (0.14, 0.1, 0.05), 11 if s < 0 else 7, borda=0)
    for k in range(7):
        bloco(t, (-0.33 + k * 0.11, 0.42 + 0.03 * co(k), 0), (0.09, 0.76 - (k % 2) * 0.1, 0.42), 11 if k % 2 else 9, borda=0)
    poe(c, t, (-2.6, 0.02, 3.6), 0.5)
    f1 = parte('sj_fogo')
    PAL['sj_fogo'] = ['#ff5a1a', '#ff9a2a', '#ffe066', '#fff6c8']
    for x, z, h, w, v in ((0, -0.1, 4.7, 1.2, 0.35), (-0.85, 0.2, 3.1, 0.72, -0.3), (0.9, 0.15, 2.8, 0.7, 0.3), (0.1, -0.75, 3.5, 0.75, -0.3), (0.45, 0.6, 2.2, 0.5, 0.2), (-0.4, 0.65, 2.3, 0.5, -0.2)):
        chama(f1, (x, 1.45, z), h, w, 0, vira=v, seg=10)
    f2 = parte('sj_fogo_dentro')
    for x, z, h, w, v, k in ((0, 0.62, 3.4, 0.86, 0.26, 1), (-0.72, 0.75, 2.1, 0.46, -0.2, 1), (0.8, 0.7, 1.9, 0.44, 0.2, 1), (0.02, 1.02, 2.3, 0.56, 0.18, 2), (0.0, 1.34, 1.3, 0.32, 0.08, 3), (-0.2, -0.95, 2.6, 0.7, 0.2, 1), (0.1, -1.25, 1.7, 0.42, 0.1, 2)):
        chama(f2, (x, 1.42, z), h, w, k, vira=v, seg=9)
    # balão junino: gomos de duas cores, estrela e rabo de papel
    o = parte('sj_balao')
    n = 8
    L = [(0.03, 1.55), (0.62, 1.25), (1.02, 0.55), (1.08, 0.2), (0.82, -0.5), (0.42, -1.15)]
    for i in range(n):
        a, d = i / n * TAU, (i + 1) / n * TAU
        for j in range(5):
            (r0, y0), (r1, y1) = L[j], L[j + 1]
            m = (a + d) / 2
            face(o, ((sen(a) * r0, y0, co(a) * r0), (sen(d) * r0, y0, co(d) * r0), (sen(d) * r1, y1, co(d) * r1), (sen(a) * r1, y1, co(a) * r1)), 2 if j == 2 else i % 2, Vector((sen(m), 0.3 * (j < 3) - 0.3 * (j > 3), co(m))))
        t = []
        prisma(t, estrela(0.17), 0.04, 3, 0, 0)
        poe(o, t, (sen(a + TAU / n / 2) * 1.0, 0.38, co(a + TAU / n / 2) * 1.0), a + TAU / n / 2)
    tubo(o, roda(0.43, -1.17, 10), [0.06], 4, 4, fechado=True)
    chama(o, (0, -1.6, 0), 0.62, 0.17, 5, vira=0.03, seg=7)
    for i in range(4):
        a = i / 4 * TAU
        q = [(sen(a) * 0.4, -1.2, co(a) * 0.4), (sen(a) * 0.5, -1.6, co(a) * 0.5), (sen(a) * 0.42, -2.1, co(a) * 0.42)]
        tubo(o, q, [0.05, 0.05, 0.02], i % 2, 3, 3)
    for i, (x, y) in enumerate((('#e8383a', '#ffd23a'), ('#3a7dff', '#ffffff'), ('#2f9a4a', '#ffd23a'), ('#ff4f9a', '#ffd23a'), ('#ff8a2a', '#fff0c0'))):
        PAL['sj_balao_%d' % i] = [x, y, ('#ffd23a', '#ff4f9a', '#ffffff', '#7a4ad0', '#e8383a')[i], '#ffffff' if i != 2 else '#ffd23a', '#7a4a2c', '#ffe066']


# ---------- Dia das Bruxas: 0 abóbora · 1 abóbora escura · 2 cabo · 3 pedra · 4 pedra clara · 5 pedra escura · 6 ferro · 7 ferro claro · 8 chapéu · 9 fita · 10 ouro
#            11 vela · 12 preto · 13 rosa · 14 roxo · 15 laranja · 16 branco · 17 musgo ----------
def abobora(p, onde, r, ry=0.0, cara=None, luz=None):
    """Abóbora de gomos; a cara é entalhada: borda escura e fundo aceso (vai em 'luz')."""
    x0, y0, z0 = onde
    n, m = 40, 11
    raio = lambda a, y: (1 + 0.075 * abs(co(a * 5)) - 0.05) * 1.1 * math.sqrt(max(0, 1 - y * y))
    alt = lambda R, y: y * 0.84 * (1 - 0.3 * max(0, 1 - R) ** 2 if y > 0 else 1)
    def P(a, y, k=1.0):
        R = raio(a, y) * k
        return Vector((sen(a) * R * r, alt(R, y) * r, co(a) * R * r))
    t = []
    ys = [sen(math.pi * (j / m - 0.5)) for j in range(m + 1)]
    for j in range(m):
        for i in range(n):
            a, d = i / n * TAU, (i + 1) / n * TAU
            q = [P(a, ys[j]), P(d, ys[j]), P(d, ys[j + 1]), P(a, ys[j + 1])]
            if j == 0:
                q = q[1:]
            elif j == m - 1:
                q = q[:3]
            face(t, q, 128, sum(q, Vector()) / len(q))
    for i in range(10):  # sulcos entre os gomos
        a = (i + 0.5) / 10 * TAU
        tubo(t, [P(a, y, 0.995) for y in (-0.8, -0.4, 0, 0.4, 0.75, 0.93)], [r * 0.012, r * 0.022, r * 0.024, r * 0.022, r * 0.018, r * 0.01], 1, 4, 7)
    tubo(t, [(0, r * 0.5, 0), (0, r * 0.8, 0), (r * 0.06, r * 0.98, 0), (r * 0.2, r * 1.12, 0)], [r * 0.2, r * 0.13, r * 0.1, r * 0.11], 2, 6, 7)
    poe(p, t, onde, ry)
    if cara:
        for forma in cara:
            def placa(lista, cor, k, e):
                cx, cy = sum(q[0] for q in forma) / len(forma), sum(q[1] for q in forma) / len(forma)
                pts = []
                for i, (x, y) in enumerate(forma):  # pontos a mais em cada lado, para acompanhar a curva
                    X, Y = forma[(i + 1) % len(forma)]
                    pts += [(x + (X - x) * s / 3, y + (Y - y) * s / 3) for s in range(3)]
                pts = [(cx + (x - cx) * e, cy + (y - cy) * e) for x, y in pts]
                q = []
                prisma(q, pts, 0.02, 0, 0, 0)
                saiu = []
                for tr, _ in q:
                    saiu.append(([P(v[0], v[1], k + v[2]) for v in tr], cor))
                poe(lista, saiu, onde, ry)
            placa(p, 12, 1.0, 1.16)
            placa(luz, 0, 1.018, 0.94)


def cara_abo(tipo=0):
    if tipo:
        return [[(-0.55, 0.12), (-0.18, 0.12), (-0.36, 0.5)], [(0.18, 0.12), (0.55, 0.12), (0.36, 0.5)], [(-0.5, -0.1), (-0.3, -0.42), (0.3, -0.42), (0.5, -0.1), (0.16, -0.24), (0, -0.14), (-0.16, -0.24)]]
    return [[(-0.68, 0.16), (-0.22, 0.12), (-0.5, 0.52)], [(0.22, 0.12), (0.68, 0.16), (0.5, 0.52)], [(-0.09, -0.02), (0.09, -0.02), (0, 0.14)],
            [(-0.78, -0.08), (-0.62, -0.42), (-0.38, -0.56), (-0.28, -0.42), (-0.14, -0.6), (0.14, -0.6), (0.28, -0.42), (0.38, -0.56), (0.62, -0.42), (0.78, -0.08), (0.5, -0.24), (0.38, -0.12), (0.22, -0.28), (0, -0.3), (-0.22, -0.28), (-0.38, -0.12), (-0.5, -0.24)]]


def doce(p, onde, k, cor, ry, rx=11, rz=17):
    q = []
    bola(q, (0, 0, 0), (0.4, 0.4, 0.4), cor, seg=12, aneis=8)
    for i in range(5):  # redemoinho branco
        a = i / 5 * TAU
        tubo(q, [(sen(a + u * 1.5) * 0.41 * sen(0.3 + u * 2.5), co(0.3 + u * 2.5) * 0.41, co(a + u * 1.5) * 0.41 * sen(0.3 + u * 2.5)) for u in (0, 0.25, 0.5, 0.75, 1)], [0.02, 0.05, 0.055, 0.05, 0.02], 16, 4, 6)
    for s in (-1, 1):
        t = []
        saia(t, [(0.05, 0.05, 0.0, 0.0), (0.12, 0.09, -0.08, -0.08), (0.36, 0.25, -0.42, -0.38), (0.1, 0.08, -0.26, -0.26)], 6, [cor, 16, cor])
        poe(q, t, (s * 0.38, 0, 0), 0, 1, 0, s * math.pi / 2)
    poe(p, q, onde, math.radians(ry), k, math.radians(rx), math.radians(rz))


def bruxas():
    PAL['bru'] = ['#f08422', '#b8521a', '#4f7a34', '#868db0', '#a9b0cc', '#5b6184', '#343a54', '#565d7c', '#3a2868', '#ff8a2a', '#f2c03e', '#f6ecd2', '#1c0c10', '#ff4f9a', '#a24aff', '#ffa02a', '#ffffff', '#5fa84a']
    PAL['bru_luz'] = ['#ffd84a', '#7dff4a', '#c8ff8a', '#ffb02a', '#fff2b0']
    c, l = parte('bru'), parte('bru_luz')
    abobora(c, (0, 2.0, 0), 2.4, 0, cara_abo(), l)
    abobora(c, (-3.1, 0.86, 2.2), 1.05, 0.35, cara_abo(1), l)
    abobora(c, (3.0, 0.64, 2.7), 0.78, -0.3, cara_abo(1), l)
    abobora(c, (-2.0, 0.44, 3.25), 0.55, 0.2)
    abobora(c, (4.1, 0.52, 1.9), 0.63, -0.5)
    # chapéu de bruxa torto
    t = []
    tor(t, (0, 0, 0), [(0.6, -0.05, 8), (1.12, -0.1, 8), (1.18, -0.02, 8), (0.62, 0.08, 9), (0.6, 0.3, 8), (0.5, 0.62, 8)], 18)
    tubo(t, [(0, 0.55, 0), (-0.02, 0.9, 0), (-0.14, 1.25, 0), (-0.42, 1.5, 0), (-0.72, 1.46, 0.02)], [0.51, 0.36, 0.23, 0.13, 0.03], 8, 10, 10)
    tubo(t, [(-0.29, 1.08, 0.17), (-0.12, 1.02, 0.31), (0.09, 1.06, 0.24)], [0.03, 0.045, 0.03], 9, 5, 4)
    prisma(t, [(-0.2, 0.05), (0.2, 0.05), (0.2, 0.34), (-0.2, 0.34)], 0.08, 10, 0.62, 0.02)
    prisma(t, [(-0.1, 0.12), (0.1, 0.12), (0.1, 0.27), (-0.1, 0.27)], 0.1, 8, 0.64, 0)
    poe(c, t, (-0.3, 3.72, -0.1), 0.15, 1.75, -0.1, 0.2)
    # lápides rachadas, com cruz, letras e musgo
    for i, (x, z, ry, k) in enumerate(((4.7, -0.7, -0.35, 1.05), (3.4, -2.6, -0.15, 0.95), (5.4, 1.0, -0.5, 0.8))):
        t = []
        arco = [(co(a) * 0.75, 1.5 + sen(a) * 0.75) for a in (q / 9 * math.pi for q in range(10))]
        prisma(t, [(-0.8, 0), (0.8, 0)] + arco, 0.44, 3, 0, 0.06, 4)
        bloco(t, (0, 0.13, 0), (2.0, 0.32, 0.9), 5, borda=0.06, borda_cor=3)
        if i == 1:
            bloco(t, (0, 1.5, 0.22), (0.16, 0.85, 0.08), 5, borda=0)
            bloco(t, (0, 1.65, 0.22), (0.52, 0.16, 0.08), 5, borda=0)
        else:
            for y, w in ((1.72, 0.62), (1.42, 0.9), (1.12, 0.7)):
                bloco(t, (0, y, 0.22), (w, 0.11, 0.07), 5, borda=0)
        tubo(t, [(0.72, 1.35, 0.2), (0.5, 1.2, 0.23), (0.56, 0.98, 0.23), (0.36, 0.8, 0.23)], [0.03, 0.03, 0.025, 0.01], 12, 4, 5)
        for a, b2, q in ((-0.6, 0.36, 0.3), (0.55, 0.32, 0.24), (-0.55, 1.95, 0.22)):
            bola(t, (a, b2, 0.18), (q, q * 0.55, 0.2), 17, seg=7, aneis=5)
        poe(c, t, (x, 0, z), ry, k, -0.06, (0.05, -0.04, 0.07)[i])
    # caldeirão borbulhando
    X, Z = 2.95, 0.35
    tor(c, (X, 0, Z), [(0, 0.12, 6), (0.6, 0.2, 6), (0.98, 0.7, 6), (1.0, 1.05, 6), (0.78, 1.5, 6), (0.95, 1.62, 7), (0.95, 1.76, 7), (0.76, 1.76, 6), (0.74, 1.6, 6)], 16)
    for a in (0.4, 2.5, 4.6):
        tubo(c, [(X + sen(a) * 0.6, 0.35, Z + co(a) * 0.6), (X + sen(a) * 0.85, 0.02, Z + co(a) * 0.85)], [0.13, 0.08], 7, 6, 2)
    for s in (-1, 1):
        tubo(c, [(X + s * 0.95, 1.15, Z), (X + s * 1.2, 1.15, Z), (X + s * 1.25, 0.9, Z), (X + s * 1.0, 0.85, Z)], [0.06], 7, 5, 7)
    tor(l, (X, 1.6, Z), [(0.8, 0, 1), (0.6, 0.12, 1), (0, 0.18, 1)], 14)
    for x, y, z, q, k in ((-0.35, 1.76, 0.25, 0.24, 1), (0.32, 1.8, -0.05, 0.3, 2), (0.0, 1.85, 0.42, 0.17, 2), (-0.05, 2.3, 0, 0.17, 1), (0.22, 2.75, 0.1, 0.12, 2)):
        bola(l, (X + x, y, Z + z), (q, q, q), k, seg=9, aneis=6)
    for a in (0.9, 2.0, -0.6):  # escorridos
        bola(l, (X + sen(a) * 0.95, 1.5, Z + co(a) * 0.95), (0.13, 0.3, 0.09), 1, (0, math.degrees(a), 0), 7, 5)
    for x, z, h in ((-1.1, 3.9, 0.6), (-0.6, 4.1, 0.38), (1.4, 3.8, 0.66), (1.85, 4.0, 0.42)):
        tor(c, (x, 0, z), [(0.24, 0, 11), (0.18, 0.07, 11), (0.16, h, 11), (0.19, h + 0.03, 11), (0, h - 0.02, 11)], 8)
        for a, q in ((0.3, 0.24), (2.2, 0.17), (4.3, 0.28)):
            bola(c, (x + sen(a) * 0.16, h - q * 0.6, z + co(a) * 0.16), (0.055, q * 0.8, 0.045), 11, (0, math.degrees(a), 0), 5, 4)
        chama(l, (x, h + 0.02, z), 0.42, 0.12, 3, vira=0.03, seg=7)
        chama(l, (x, h + 0.03, z + 0.05), 0.24, 0.075, 4, vira=0.02, seg=6)
    doce(c, (0.4, 0.27, 4.45), 0.66, 13, 28)
    doce(c, (-3.0, 0.25, 4.0), 0.6, 14, 50)
    doce(c, (3.4, 0.25, 4.0), 0.6, 15, 12)
    doce(parte('bru_doce'), (0, 0, 0), 1.7, 0, 20)
    for i, q in enumerate(('#ff4f9a', '#a24aff', '#ff8a2a')):
        PAL['bru_doce_%d' % i] = [q] + ['#ffffff'] * 16


# ---------- Praça da amizade (frente em -z): 0 cor · 1 cor escura · 2 creme · 3 ouro · 4 pedra · 5 pedra clara · 6 pedra escura · 7 madeira · 8 água · 9 água clara · 10 cristal · 11 cristal claro ----------
def praca():
    base = ['#fff1d4', '#f0b93a', '#a3a9c2', '#c3c9dc', '#7a81a0', '#7a4c2a', '#4fb4ee', '#a8e6ff', '#5fdcc8', '#c4fff2', '#2a1c26']
    for k, (a, e) in {'rubro': ('#c8384a', '#8e2234'), 'azul': ('#3a6fd6', '#264a9c'), 'elfica': ('#3fa870', '#287a50')}.items():
        PAL['pra_' + k] = [a, e] + base
    t = parte('pra_tenda')  # tenda listrada de oito panos, com porta aberta para -z
    n = 8
    for i in range(n):
        a, d = (i - 0.5) / n * TAU + math.pi, (i + 0.5) / n * TAU + math.pi
        m = (a + d) / 2
        P = lambda q, r, y: Vector((sen(q) * r, y, co(q) * r))
        fora = Vector((sen(m), 0, co(m)))
        if i:
            face(t, (P(a, 2.35, 0), P(d, 2.35, 0), P(d, 2.15, 2.6), P(a, 2.15, 2.6)), 2 if i % 2 else 0, fora)
        else:  # porta
            face(t, (P(a, 2.1, 0), P(d, 2.1, 0), P(d, 2.05, 2.6), P(a, 2.05, 2.6)), 12, fora)
            for q, s in ((a, 1), (d, -1)):
                tubo(t, [P(q, 2.18, 2.6), P(q + s * 0.09, 2.3, 1.3), P(q + s * 0.02, 2.4, 0.95), P(q + s * 0.08, 2.42, 0)], [0.24, 0.16, 0.11, 0.2], 0, 6, 8)
                bola(t, P(q + s * 0.02, 2.42, 0.95), (0.15, 0.09, 0.15), 3, seg=7, aneis=4)
        L = [(2.75, 2.5), (1.75, 3.25), (0.85, 4.1), (0.05, 5.3)]
        for (r0, y0), (r1, y1) in zip(L, L[1:]):
            face(t, (P(a, r0, y0), P(d, r0, y0), P(d, r1, y1), P(a, r1, y1)), 0 if i % 2 else 2, fora + Vector((0, 0.8, 0)))
        q = []  # babado em meia-lua
        prisma(q, [(-1.05, 0.05)] + [(-1.05 * co(z), -0.18 - 0.36 * sen(z)) for z in (s / 6 * math.pi for s in range(7))] + [(1.05, 0.05)], 0.09, 0 if i % 2 else 3, 0, 0)
        poe(t, q, P(m, 2.55, 2.55), m)
        tubo(t, [P(a, 2.3, 0), P(a, 2.15, 2.6)], [0.08], 7, 5, 1)
    cone(t, (0, 5.7, 0), 0.07, 0.06, 1.2, 7, lados=6)
    bola(t, (0, 6.35, 0), (0.2, 0.2, 0.2), 3, seg=8, aneis=6)
    prisma(t, [(0.05, 5.6), (1.15, 5.85), (0.05, 6.15)], 0.08, 0, 0, 0)
    # fonte de dois pratos com água caindo
    c = parte('pra_fonte')
    tor(c, (0, 0, 0), [(2.35, 0, 6), (2.35, 0.2, 4), (2.15, 0.3, 4), (2.15, 0.8, 5), (2.4, 0.88, 5), (2.4, 1.05, 5), (1.95, 1.05, 4), (1.92, 0.75, 8), (0, 0.8, 8)], 20)
    for i in range(10):
        a = i / 10 * 360
        bloco(c, (sen(math.radians(a)) * 2.17, 0.55, co(math.radians(a)) * 2.17), (0.42, 0.5, 0.2), 5 if i % 2 else 6, (0, a, 0), 0.05)
    tor(c, (0, 0, 0), [(0.62, 0.7, 6), (0.42, 1.0, 4), (0.32, 1.6, 4), (0.5, 1.95, 5), (1.2, 2.2, 5), (1.25, 2.38, 5), (1.0, 2.34, 8), (0.25, 2.36, 4), (0.2, 2.9, 4), (0.36, 3.05, 5), (0.62, 3.2, 5), (0.5, 3.3, 9), (0, 3.36, 9)], 14)
    for i in range(6):
        a = i / 6 * TAU
        d = (sen(a), co(a))
        tubo(c, [(d[0] * 1.12, 2.4, d[1] * 1.12), (d[0] * 1.4, 2.3, d[1] * 1.4), (d[0] * 1.55, 1.6, d[1] * 1.55), (d[0] * 1.6, 0.85, d[1] * 1.6)], [0.07, 0.1, 0.1, 0.13], 9, 5, 7)
        bola(c, (d[0] * 1.6, 0.86, d[1] * 1.6), (0.25, 0.09, 0.25), 11, seg=7, aneis=4)
    cristal(c, (0, 3.2, 0), 1.25, 0.3, (10, 11, 8, 10), lados=6)
    # arco do portal: colunas, voltas de pedra, telhado e cristal
    c = parte('pra_arco')
    for s in (-1, 1):
        x = s * 3.6
        bloco(c, (x, 0.45, 0), (2.5, 0.9, 2.5), 6, borda=0.12, borda_cor=4)
        bloco(c, (x, 4.3, 0), (1.55, 7.0, 1.55), 4, borda=0.1, borda_cor=5)
        for j in range(7):
            for z in (-1, 1):
                bloco(c, (x + (0.22 if j % 2 else -0.22), 1.45 + j * 0.92, z * 0.77), (0.85, 0.5, 0.14), 5 if j % 3 else 6, borda=0.04)
        bloco(c, (x, 7.75, 0), (2.1, 0.5, 2.1), 3, borda=0.1)
        for z in (-1, 1):  # estandarte
            prisma(c, [(x - 0.42, 6.7), (x - 0.42, 3.9), (x, 3.4), (x + 0.42, 3.9), (x + 0.42, 6.7)], 0.1, 0, z * 0.9, 0.03, 3)
            prisma(c, [(x + sen(q / 4 * TAU) * 0.24, 5.3 + co(q / 4 * TAU) * 0.36) for q in range(4)][::-1], 0.1, 3, z * 0.95, 0)
    n = 9
    for i in range(n):  # aduelas
        a, d = i / n * math.pi, (i + 1) / n * math.pi
        q = [(co(a) * 2.75, 7.6 + sen(a) * 1.35), (co(a) * 4.5, 7.95 + sen(a) * 2.1), (co(d) * 4.5, 7.95 + sen(d) * 2.1), (co(d) * 2.75, 7.6 + sen(d) * 1.35)]
        prisma(c, q, 1.75 if i != 4 else 2.05, (4, 5)[i % 2] if i != 4 else 3, 0, 0.08)
    for s in (-1, 1):  # telhado
        t = []
        bloco(t, (0, 0, 0), (5.9, 0.4, 2.7), 0, borda=0.08)
        for j in range(5):
            bloco(t, (-2.4 + j * 1.2, 0.26, 0), (0.24, 0.24, 2.75), 1, borda=0.04)
        poe(c, t, (s * 2.65, 10.85, 0), 0, 1, 0, -s * math.radians(24))
        bola(c, (s * 5.35, 9.75, 0), (0.42, 0.42, 0.42), 3, seg=9, aneis=6)
    prisma(c, [(-4.6, 9.75), (4.6, 9.75), (0, 11.8)], 1.7, 2, 0, 0)
    prisma(c, estrela(0.75, 0.46, 0, 10.45), 1.95, 3, 0, 0)
    tor(c, (0, 11.9, 0), [(0.6, 0, 3), (0.75, 0.25, 3), (0.4, 0.5, 3), (0, 0.5, 3)], 9)
    cristal(c, (0, 12.2, 0), 2.6, 0.75, (10, 11, 8, 10), lados=6)
    # moita com flores
    m = parte('pra_moita')
    for k in PAL:
        if k.startswith('pra_'):
            PAL[k] += ['#4f9a4a', '#74bd58', {'pra_rubro': '#ff5a6a', 'pra_azul': '#6aa8ff', 'pra_elfica': '#ffb8e0'}[k]]
    for x, y, z, r in ((0, 0.45, 0, 0.75), (0.6, 0.3, 0.1, 0.5), (-0.6, 0.32, 0.12, 0.52), (0.1, 0.85, 0.1, 0.45)):
        bola(m, (x, y, z), (r, r * 0.85, r), 13 if y < 0.8 else 14, seg=9, aneis=6)
    for x, y, z in ((0.25, 1.05, -0.35), (-0.4, 0.75, -0.45), (0.62, 0.62, -0.42), (0, 0.5, -0.72), (-0.85, 0.42, -0.35)):
        for i in range(5):
            a = i / 5 * TAU
            bola(m, (x + sen(a) * 0.11, y + co(a) * 0.11, z), (0.085, 0.085, 0.05), 15, seg=5, aneis=4)
        bola(m, (x, y, z - 0.04), (0.07, 0.07, 0.05), 3, seg=5, aneis=4)


# ---------- Peças dos vilarejos (frente em -z): 0 madeira · 1 madeira clara · 2 madeira escura · 3 ferro · 4 ferro claro · 5 ouro · 6 vermelho · 7 branco · 8 verde · 9 a cor da bandeira · 10 rosa · 11 azul · 12 sombra · 13 galho seco · 14 galho claro ----------
def vilas():
    PAL['peca'] = ['#8a5a32', '#b8803f', '#5c3a22', '#4c5168', '#7c839f', '#f0b93a', '#e0423a', '#fff4e0', '#4fae4a', '#2f9a5a', '#ff6f9a', '#5fd0ff', '#2a2438', '#5a4e62', '#786a80']
    c = parte('pec_bigorna')
    tor(c, (0, 0, 0), [(0.82, 0, 2), (0.74, 0.7, 1), (0, 0.72, 1)], 9, liso=False)
    tubo(c, roda(0.8, 0.5, 9), [0.06], 3, 4, fechado=True)
    bloco(c, (0, 0.85, 0), (1.0, 0.26, 0.74), 3, borda=0.06, borda_cor=4)
    bloco(c, (0, 1.05, 0), (0.6, 0.3, 0.46), 3, borda=0.03)
    bloco(c, (0.12, 1.34, 0), (1.5, 0.42, 0.72), 3, borda=0.06, borda_cor=4)
    cone(c, (-1.0, 1.38, 0), 0.31, 0.02, 0.9, 3, (0, 0, 90), 7)
    t = []
    cone(t, (0, 0, 0), 0.06, 0.05, 1.2, 1, (0, 0, 90), 6)
    bloco(t, (0.55, 0, 0), (0.3, 0.3, 0.62), 4, borda=0.05)
    poe(c, t, (0.2, 1.68, 0.05), 0.5)
    c = parte('pec_alvo')
    for s in (-1, 1):
        bloco(c, (s * 0.62, 1.1, 0.3), (0.17, 2.6, 0.17), 0, (-10, 0, s * -7), 0.03)
    bloco(c, (0, 0.5, 0.4), (1.5, 0.15, 0.13), 1, borda=0.02)
    bloco(c, (0, 1.2, 0.75), (0.16, 2.5, 0.16), 2, (22, 0, 0), 0.02)
    for i, (r, k) in enumerate(((1.12, 1), (1.0, 7), (0.76, 6), (0.5, 7), (0.25, 6))):
        prisma(c, disco(0, 1.75, r, r, 18 if i < 3 else 12), 0.2 + i * 0.05, k, 0, 0)
    for x, y, g in ((0.2, 1.85, 6), (-0.35, 1.4, -9)):
        t = []
        tubo(t, [(0, 0, 0), (0, 0, -1.15)], [0.045], 1, 5, 1)
        for i in range(3):
            q = []
            prisma(q, [(0.03, -0.35), (0.2, -0.4), (0.2, -0.05), (0.03, 0.05)], 0.03, 8 if i else 5, 0, 0)
            poe(t, q, (0, 0, -1.0), i / 3 * TAU, 1, math.pi / 2)
        poe(c, t, (x, y, 0), math.radians(g))
    c = parte('pec_bandeira')  # mastro de 7; o pano ondula
    cone(c, (0, 3.5, 0), 0.14, 0.1, 7, 0, lados=7)
    bloco(c, (0, 0.15, 0), (0.7, 0.3, 0.7), 3, borda=0.06, borda_cor=4)
    bloco(c, (0.75, 6.65, 0), (1.9, 0.13, 0.13), 2, borda=0.02)
    cone(c, (0, 7.2, 0), 0.2, 0.02, 0.5, 5, lados=6)
    n = 6
    y = [6.6, 5.7, 4.8, 3.9]
    onda = lambda j: (0, -0.14, 0.05, 0.16)[j]
    for j in range(3):
        for s in (-1, 1):
            face(c, ((0.12, y[j], onda(j) + s * 0.05), (1.6, y[j], onda(j) + s * 0.05), (1.6, y[j + 1], onda(j + 1) + s * 0.05), (0.12, y[j + 1], onda(j + 1) + s * 0.05)), 9, Vector((0, 0, s)))
        for x, s in ((0.12, -1), (1.6, 1)):
            tubo(c, [(x, y[j], onda(j)), (x, y[j + 1], onda(j + 1))], [0.07], 5, 4, 1)
    for x0, x1, xm in ((0.12, 0.86, 0.49), (0.86, 1.6, 1.23)):
        t = []
        prisma(t, [(x0, 3.95), (xm, 3.25), (x1, 3.95)], 0.1, 9, 0.16, 0.02, 5)
        c += t
    prisma(c, estrela(0.42, 0.46, 0.86, 5.3), 0.3, 5, -0.05, 0)
    c = parte('pec_martelo')  # malho da forja: o cabo gira na base
    bloco(c, (0, 2.6, 0), (0.46, 5.4, 0.46), 0, borda=0.06, borda_cor=1)
    for h in (0.5, 1.0, 1.5):
        bloco(c, (0, h, 0), (0.56, 0.2, 0.56), 2, borda=0.03)
    bloco(c, (0, 5.4, 0), (1.5, 1.45, 2.3), 3, borda=0.16, borda_cor=4)
    for s in (-1, 1):
        bloco(c, (0, 5.4, s * 1.2), (1.72, 1.68, 0.5), 4, borda=0.12)
    bloco(c, (0, 5.4, 0), (1.62, 0.36, 1.7), 5, borda=0.05)
    c = parte('pec_carrinho')
    for i in range(9):
        bloco(c, (-4.7 + i * 1.2, 0.13, 0), (0.42, 0.22, 2.3), 2 if i % 2 else 0, (0, (i * 37) % 9 - 4, 0), 0.04)
    for s in (-0.65, 0.65):
        bloco(c, (0.1, 0.33, s), (11, 0.18, 0.18), 4, borda=0.03)
        for x in (-0.75, 0.75):
            cone(c, (x, 0.72, s), 0.38, 0.38, 0.2, 3, (90, 0, 0), 10)
            cone(c, (x, 0.72, s * 1.12), 0.14, 0.14, 0.2, 5, (90, 0, 0), 6)
    k = [(-1.0, 0.85), (1.0, 0.85), (1.35, 2.05), (-1.35, 2.05)]
    prisma(c, k, 1.7, 0, 0, 0.05)
    for s in (-1, 1):
        for y0 in (1.12, 1.45, 1.78):
            bloco(c, (0, y0, s * 0.86), (2.0 + y0 * 0.3, 0.26, 0.08), 1, borda=0.02)
        for x in (-0.8, 0.8):
            bloco(c, (x * 1.12, 1.45, s * 0.92), (0.18, 1.2, 0.08), 3, (0, 0, -8 * (1 if x > 0 else -1)), 0.02)
    bloco(c, (0, 2.05, 0), (2.85, 0.16, 1.95), 3, borda=0.04, borda_cor=4)
    for x, z, h, k2, g in ((-0.75, 0.2, 1.0, 10, 14), (0.1, -0.2, 1.3, 11, -6), (0.8, 0.15, 0.95, 5, -20), (0.35, 0.45, 0.75, 10, -12), (-0.35, -0.4, 0.8, 11, 16)):
        cristal(c, (x, 1.95, z), h, 0.3, (k2, 7, k2, k2), (0, 0, g), 5)
    c = parte('pec_seca')  # árvore seca, 3 de altura
    for i in range(5):
        a = i / 5 * TAU
        tubo(c, [(sen(a) * 0.55, -0.05, co(a) * 0.55), (sen(a) * 0.25, 0.15, co(a) * 0.25), (0, 0.55, 0)], [0.06, 0.13, 0.2], 13, 5, 4)
    tubo(c, [(0, 0, 0), (0.06, 1.0, 0), (-0.08, 1.9, 0.05), (0.12, 2.6, 0), (0.02, 3.3, 0.05)], [0.3, 0.22, 0.17, 0.11, 0.03], 13, 7, 9)
    for q in (((-0.05, 1.7, 0), (-0.5, 2.1, 0.1), (-0.75, 2.7, 0.05), (-1.15, 3.0, 0.1)), ((0.02, 2.1, 0), (0.55, 2.4, -0.1), (0.75, 2.95, -0.05), (1.15, 3.2, -0.1)), ((0, 1.35, 0), (0.45, 1.6, 0.25), (0.8, 1.6, 0.35), (1.05, 1.95, 0.4))):
        tubo(c, q, [0.12, 0.09, 0.065, 0.015], 13, 5, 7)
        m = Vector(q[2])
        d = (m - Vector(q[1])).normalized()
        tubo(c, [m, m + Vector((d.x * 0.1 - 0.12, 0.3, 0.1)), m + Vector((d.x * 0.3 - 0.15, 0.6, 0.12))], [0.05, 0.035, 0.008], 14, 4, 4)
    bola(c, (0.05, 1.15, -0.2), (0.11, 0.15, 0.07), 12, seg=7, aneis=5)


# ---------- Caldeirão da alquimia: 0 ferro · 1 ferro claro · 2 ouro · 3 runa ----------
def caldeirao():
    PAL['cald'] = ['#3c3454', '#625884', '#f0b93a', '#7fe3d4']
    c = parte('cald')
    tor(c, (0, 0, 0), [(0, -0.31, 0), (0.16, -0.29, 0), (0.28, -0.16, 0), (0.315, 0, 0), (0.25, 0.11, 0), (0.31, 0.15, 1), (0.31, 0.2, 1), (0.25, 0.2, 0), (0.24, 0.06, 0)], 16)
    tubo(c, [(q[0], 0.065, q[2]) for q in roda(0.29, 0, 14)], [0.02], 2, 4, fechado=True)
    for i in range(3):
        a = i / 3 * TAU
        tubo(c, [(sen(a) * 0.19, -0.22, co(a) * 0.19), (sen(a) * 0.29, -0.31, co(a) * 0.29), (sen(a) * 0.27, -0.42, co(a) * 0.27)], [0.05, 0.045, 0.03], 1, 5, 4)
    for s in (-1, 1):
        tubo(c, [(s * 0.29, 0.03, 0), (s * 0.4, 0.04, 0), (s * 0.41, -0.09, 0), (s * 0.31, -0.1, 0)], [0.022], 2, 5, 7)
    for i in range(6):
        a = i / 6 * TAU + 0.3
        t = []
        prisma(t, [(sen(q / 4 * TAU) * 0.035, co(q / 4 * TAU) * 0.06) for q in range(4)][::-1], 0.03, 3, 0, 0)
        poe(c, t, (sen(a) * 0.312, -0.05, co(a) * 0.312), a)


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    b.f.PARTES.clear()
    for m in (natal, meteoro, lago, cachoeira, pedras, carnaval, pascoa, saojoao, bruxas, praca, vilas, caldeirao):
        m()
    linhas, total = [], 0
    for nome, tris in b.f.PARTES.items():
        if not tris:
            continue
        n, m, q = b.f.empacota(tira(tris))
        total += m
        print('%-16s %5d triângulos %5.1f KB' % (nome, m, len(q) / 1024))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, q))
    cores = '\n'.join("  %s: [%s]," % (k, ', '.join("'%s'" % q for q in v)) for k, v in PAL.items())
    SAIDA.write_text('/* Objetos do castelo, do fundo e das festas, gerados por modelos/objetos.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n// cores de cada objeto, na ordem do topo de cada peça em modelos/objetos.py\nconst OBJETO_PAL = {\n' + cores + '\n};\n', encoding='utf-8')
    print('%d triângulos, %.0f KB' % (total, SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
