"""Modela os 12 monstros da horda no Blender e grava as formas em src/js/08-monstros-blender.js.

Uso: python modelos/monstros.py
Usa as mesmas ferramentas dos familiares (familiares.py), no mesmo jeito de desenho. Os eixos são os do jogo:
x para o lado, y para cima, z para a frente. A cor vai como um número por ponto; as cores de verdade ficam no jogo
(FOE_MODELS, em 09-cena-3d-modelos.js). Aparecem muitos monstros juntos: poucas peças e poucos triângulos.
"""
import math
import random
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
import bmesh
from familiares import pedra, cristal, pena, chapa, perfil, prisma, cone, bloco, girar, parte, Vector

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-monstros-blender.js'


# ---------- Bolas e tubos econômicos: peça pequena leva menos faces ----------
def bola(p, onde, raio, cor, rot=(0, 0, 0), seg=14, aneis=9, forma=None):
    k = max(raio)
    if k < 0.08:
        seg, aneis = min(seg, 6), min(aneis, 4)
    elif k < 0.2:
        seg, aneis = min(seg, 8), min(aneis, 5)
    elif k < 0.3:
        seg, aneis = min(seg, 10), min(aneis, 7)
    f.bola(p, onde, raio, cor, rot, seg, aneis, forma)


def tubo(p, pts, raios, cor, lados=8, n=None, fechado=False):
    n = n or (len(pts) - 1) * 4
    k = max(raios)
    f.tubo(p, pts, raios, cor, min(lados, 5) if k < 0.075 else lados, max(len(pts) - 1, round(n * 0.7)), fechado)


# ---------- Rosto: figuras chatas por cima da pele (sem contorno e sem sombra, ficam nítidas de longe) ----------
def forma(p, onde, pts, cor, yaw=0, pitch=0, alto=0.0):
    """Polígono (pontos x, y em leque a partir do meio) deitado na direção (yaw, pitch), 'alto' acima da pele."""
    m = girar((-pitch, yaw, 0))
    q = Vector(onde)
    v = [q + m @ Vector((x, y, alto)) for x, y in pts]
    c = sum(v, Vector()) / len(v)
    frente = m @ Vector((0, 0, 1))
    for i in range(len(v)):
        a, b = v[i], v[(i + 1) % len(v)]
        if (a - c).cross(b - c).dot(frente) < 0:
            a, b = b, a
        p.append(([c, a, b], cor))


def disco(p, onde, rx, ry, cor, yaw=0, pitch=0, alto=0.0, n=10, dx=0.0, dy=0.0):
    forma(p, onde, [(dx + math.cos(i / n * math.tau) * rx, dy + math.sin(i / n * math.tau) * ry) for i in range(n)], cor, yaw, pitch, alto)


def olho(p, onde, r, lado, contorno, fundo, pupila, brilho, yaw=None, pitch=0, alto=1.15, fenda=False, bravo=None):
    """Olho de desenho: contorno, fundo, pupila e brilho; 'bravo' pinta a sobrancelha caída para o meio com essa cor."""
    yaw = lado * 20 if yaw is None else yaw
    disco(p, onde, r * 1.22, r * alto * 1.2, contorno, yaw, pitch, 0.0, 12)
    disco(p, onde, r, r * alto, fundo, yaw, pitch, 0.006, 12)
    disco(p, onde, r * (0.22 if fenda else 0.52), r * alto * (0.75 if fenda else 0.55), pupila, yaw, pitch, 0.011, 10, -lado * r * 0.12, -r * 0.05)
    disco(p, onde, r * 0.24, r * 0.26, brilho, yaw, pitch, 0.016, 7, -r * 0.32, r * 0.38)
    if bravo is not None:
        dentro, fora = -lado * r * 1.35, lado * r * 1.3
        forma(p, onde, [(dentro, r * 0.45), (fora, r * 1.35), (fora, r * 1.85), (dentro, r * 1.0)], bravo, yaw, pitch, 0.022)


def presa(p, onde, larg, alto, cor, yaw=0, pitch=0, alt=0.02, cima=False):
    s = 1 if cima else -1
    forma(p, onde, [(-larg / 2, 0), (larg / 2, 0), (0, s * alto)], cor, yaw, pitch, alt)


def rocha(p, onde, tam, cor, clara, semente, n=16, rot=(0, 0, 0)):
    """Pedra de desenho: casca de pontos espalhados numa bola, com as faces de cima mais claras."""
    r = random.Random(semente)
    bm = bmesh.new()
    for i in range(n):  # espalhados por igual, com um pouco de bagunça
        y = 1 - 2 * (i + 0.5) / n
        a = i * 2.39996 + r.uniform(-0.3, 0.3)
        k = math.sqrt(1 - y * y)
        e = r.uniform(0.86, 1.06)
        bm.verts.new((math.cos(a) * k * tam[0] / 2 * e, y * tam[1] / 2 * e, math.sin(a) * k * tam[2] / 2 * e))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(16), verts=bm.verts, edges=bm.edges)
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = girar(rot)
    for q in bm.faces:
        q.material_index = clara if (m @ q.normal).y > 0.45 else cor
    if not any(q.material_index for q in bm.faces):
        raise ValueError('rocha precisa de cor diferente de zero')
    f.guardar(p, bm, onde, rot, False)


# ---------- Diabrete: 0 pele · 1 pele escura · 2 barriga · 3 chifre · 4 preto · 5 amarelo · 6 branco · 7 asa ----------
def diabrete():
    c = parte('m_diabrete_corpo')
    bola(c, (0, 0.7, 0.02), (0.36, 0.31, 0.31), 0, seg=14, aneis=9, forma=lambda x, y, z: (x * (1 + 0.1 * (1 - y * y)), y, z))
    bola(c, (0, 0.37, -0.01), (0.22, 0.22, 0.19), 0, seg=10, aneis=7)
    bola(c, (0, 0.34, 0.09), (0.15, 0.16, 0.12), 2, seg=10, aneis=6)
    for s in (-1, 1):
        tubo(c, [(s * 0.17, 0.93, 0.02), (s * 0.31, 1.07, 0.0), (s * 0.29, 1.22, 0.04)], [0.085, 0.05, 0.004], 3, 7, 5)
        tubo(c, [(s * 0.3, 0.72, -0.02), (s * 0.46, 0.79, -0.05), (s * 0.6, 0.9, -0.1)], [0.085, 0.055, 0.004], 0, 6, 4)
        tubo(c, [(s * 0.17, 0.45, 0.02), (s * 0.3, 0.36, 0.09), (s * 0.3, 0.3, 0.19)], [0.055, 0.045, 0.04], 0, 6, 4)
        bola(c, (s * 0.3, 0.29, 0.21), (0.062, 0.058, 0.062), 1, seg=7, aneis=5)
        tubo(c, [(s * 0.11, 0.27, 0), (s * 0.14, 0.11, 0.02)], [0.075, 0.055], 0, 7, 1)
        bola(c, (s * 0.15, 0.065, 0.07), (0.092, 0.065, 0.13), 1, seg=8, aneis=5)
    tubo(c, [(0, 0.3, -0.16), (0, 0.19, -0.4), (0.12, 0.3, -0.58), (0.16, 0.5, -0.58)], [0.055, 0.035, 0.028, 0.022], 0, 6, 9)
    cone(c, (0.17, 0.58, -0.58), 0.11, 0.004, 0.18, 3, (0, 0, -8), 4)
    r = parte('m_diabrete_rosto')
    for s in (-1, 1):
        olho(r, (s * 0.142, 0.755, 0.305), 0.083, s, 4, 5, 4, 6, yaw=s * 24, pitch=8, fenda=True, bravo=1)
    forma(r, (0, 0.585, 0.306), [(-0.17, 0.045), (-0.08, 0.012), (0, 0.004), (0.08, 0.012), (0.17, 0.045), (0.12, -0.025), (0.06, -0.06), (0, -0.07), (-0.06, -0.06), (-0.12, -0.025)], 4, pitch=-14, alto=0.012)
    for s in (-1, 1):
        presa(r, (s * 0.07, 0.596, 0.308), 0.045, 0.055, 6, pitch=-14, alt=0.022)

    a = parte('m_diabrete_asa')  # asa direita; a origem é onde ela nasce nas costas
    prisma(a, [(0, -0.07), (0.13, -0.1), (0.2, 0.0), (0.3, -0.05), (0.34, 0.09), (0.48, 0.08), (0.5, 0.32), (0.22, 0.24), (0, 0.06)], 0.025, 7, borda=0)
    tubo(a, [(0, 0.04, 0), (0.2, 0.23, 0), (0.5, 0.33, 0)], [0.035, 0.028, 0.006], 1, 6, 6)


# ---------- Lobo: 0 pelo · 1 pelo escuro · 2 pelo claro · 3 preto · 4 branco · 5 olho · 6 boca ----------
def lobo():
    c = parte('m_lobo_corpo')
    tubo(c, [(0, 0.66, -0.52), (0, 0.66, -0.32), (0, 0.67, 0.0), (0, 0.75, 0.3), (0, 0.82, 0.42)], [0.12, 0.23, 0.24, 0.32, 0.2], 0, 10, 8)
    bola(c, (0, 1.0, 0.57), (0.27, 0.25, 0.25), 0, seg=12, aneis=8)
    tubo(c, [(0, 0.97, 0.72), (0, 0.92, 0.9), (0, 0.9, 1.03)], [0.15, 0.105, 0.065], 0, 9, 4)
    tubo(c, [(0, 0.88, 0.7), (0, 0.83, 0.88), (0, 0.83, 0.98)], [0.11, 0.075, 0.035], 2, 8, 4)
    bola(c, (0, 0.945, 1.07), (0.062, 0.048, 0.05), 3, seg=8, aneis=5)
    for s in (-1, 1):
        cone(c, (s * 0.165, 1.3, 0.5), 0.105, 0.004, 0.27, 0, (-8, 0, s * -20), 4)
        cone(c, (s * 0.163, 1.27, 0.53), 0.06, 0.004, 0.19, 1, (-8, 0, s * -20), 4)
        for x, y, z, rz, rx, comp in ((0.22, 0.9, 0.55, 112, 0, 0.26), (0.24, 0.82, 0.44, 122, -15, 0.3), (0.2, 0.68, 0.46, 145, 0, 0.26)):
            cone(c, (s * x, y, z), 0.085, 0.004, comp, 2, (rx, 0, s * -rz), 5)
    for x, y, z, comp in ((0, 0.62, 0.5, 0.3), (-0.11, 0.66, 0.5, 0.22), (0.11, 0.66, 0.5, 0.22)):
        cone(c, (x, y, z), 0.09, 0.004, comp, 2, (155, 0, x * -90), 5)
    for y, z, comp in ((1.24, 0.34, 0.26), (1.13, 0.18, 0.28), (1.02, -0.02, 0.24), (0.93, -0.22, 0.2)):  # crina em pontas
        cone(c, (0, y, z), 0.095, 0.004, comp, 1, (-48, 0, 0), 5)

    q = parte('m_lobo_rabo')  # a origem é a ponta de trás do corpo
    tubo(q, [(0, 0, 0), (0, 0.09, -0.2), (0, 0.28, -0.36), (0, 0.44, -0.36)], [0.07, 0.14, 0.13, 0.085], 0, 9, 7)
    tubo(q, [(0, 0.41, -0.365), (0, 0.52, -0.33), (0, 0.62, -0.26)], [0.09, 0.06, 0.004], 2, 8, 3)

    l = parte('m_lobo_perna')  # a origem é o quadril
    tubo(l, [(0, 0.06, 0), (0, -0.2, -0.04), (0, -0.44, 0.02)], [0.115, 0.07, 0.058], 0, 8, 5)
    bola(l, (0, -0.465, 0.07), (0.09, 0.062, 0.125), 1, seg=8, aneis=5)

    r = parte('m_lobo_rosto')
    for s in (-1, 1):
        y, z, yaw = 1.065, 0.79, s * 28
        forma(r, (s * 0.13, y, z), [(-s * 0.105, -0.05), (s * 0.03, -0.085), (s * 0.125, 0.03), (s * 0.13, 0.115), (-s * 0.03, 0.045)], 3, yaw, 12, 0.02)
        forma(r, (s * 0.13, y, z), [(-s * 0.075, -0.036), (s * 0.03, -0.062), (s * 0.1, 0.03), (s * 0.095, 0.068), (-s * 0.02, 0.022)], 5, yaw, 12, 0.028)
        disco(r, (s * 0.13, y, z), 0.02, 0.034, 3, yaw, 12, 0.035, 8, s * 0.02, -0.006)
        forma(r, (s * 0.06, 0.86, 0.945), [(-0.02, 0.012), (0.022, 0.012), (0.0, -0.075)], 4, s * 62, 0, 0.012)


# ---------- Esqueleto: 0 osso · 1 osso escuro · 2 preto · 3 brilho dos olhos · 4 pano · 5 madeira · 6 corda · 7 ferro ----------
def esqueleto():
    c = parte('m_esqueleto_corpo')
    bola(c, (0, 1.47, 0.0), (0.28, 0.25, 0.25), 0, seg=14, aneis=9)
    bola(c, (0, 1.3, 0.06), (0.18, 0.11, 0.17), 0, seg=10, aneis=6)
    cone(c, (0, 1.645, -0.01), 0.285, 0.2, 0.15, 7, (-6, 0, 5), 12, 0.02)  # capacete velho
    bola(c, (0.01, 1.71, -0.015), (0.2, 0.09, 0.2), 7, (-6, 0, 5), 12, 6)
    tubo(c, [(-0.01, 1.74, -0.02), (-0.02, 1.83, -0.04), (-0.07, 1.9, -0.06)], [0.04, 0.025, 0.004], 7, 6, 4)
    tubo(c, [(0, 1.22, -0.02), (0, 0.9, -0.06), (0, 0.6, 0)], [0.045, 0.042, 0.05], 1, 6, 6)
    for y, l in ((1.1, 0.23), (0.98, 0.21), (0.86, 0.17)):
        for s in (-1, 1):
            tubo(c, [(0, y + 0.02, -0.07), (s * l, y, 0.0), (s * l * 0.8, y - 0.03, 0.12), (s * 0.03, y - 0.035, 0.14)], [0.028, 0.032, 0.028, 0.022], 0, 5, 6)
    tubo(c, [(-0.29, 1.15, 0), (0, 1.19, -0.02), (0.29, 1.15, 0)], [0.048, 0.042, 0.048], 0, 6, 6)
    bola(c, (0, 0.58, 0), (0.18, 0.09, 0.12), 0, seg=10, aneis=5)
    chapa(c, lambda u, v: (math.sin(u * math.tau) * (0.185 + 0.05 * v), 0.6 - v * (0.2 + 0.07 * math.cos(u * math.tau * 6)), math.cos(u * math.tau) * (0.13 + 0.05 * v)), 18, 1, 0, lambda u, v: 4)
    tubo(c, [(math.sin(a) * 0.19, 0.6, math.cos(a) * 0.14) for a in (i / 12 * math.tau for i in range(12))], [0.026], 5, 5, fechado=True)

    r = parte('m_esqueleto_rosto')
    for s in (-1, 1):
        o = (s * 0.11, 1.475, 0.238)
        disco(r, o, 0.082, 0.085, 2, s * 24, 0, 0.012, 12)
        disco(r, o, 0.032, 0.038, 3, s * 24, 0, 0.022, 9, -s * 0.008)
        forma(r, o, [(-s * 0.1, 0.055), (s * 0.095, 0.1), (s * 0.09, 0.135), (-s * 0.1, 0.085)], 1, s * 24, 0, 0.03)
    forma(r, (0, 1.388, 0.252), [(-0.035, -0.022), (0.035, -0.022), (0, 0.035)], 2, 0, 0, 0.008)
    forma(r, (0, 1.302, 0.232), [(-0.12, 0.028), (0.12, 0.028), (0.09, -0.03), (-0.09, -0.03)], 2, 0, 0, 0.008)
    for i in range(5):
        x = -0.08 + i * 0.04
        forma(r, (x, 1.318, 0.232), [(-0.016, 0.014), (0.016, 0.014), (0.013, -0.022), (-0.013, -0.022)], 0, 0, 0, 0.018)

    l = parte('m_esqueleto_perna')  # a origem é o quadril
    tubo(l, [(0, 0, 0), (0, -0.25, 0.025)], [0.05, 0.038], 0, 6, 2)
    bola(l, (0, -0.26, 0.025), (0.055, 0.055, 0.055), 1, seg=7, aneis=5)
    tubo(l, [(0, -0.26, 0.025), (0, -0.5, 0)], [0.04, 0.046], 0, 6, 2)
    bola(l, (0, -0.525, 0.06), (0.085, 0.048, 0.13), 0, seg=8, aneis=5)

    def braco(nome):
        a = parte(nome)
        bola(a, (0, 0, 0), (0.072, 0.072, 0.072), 1, seg=7, aneis=5)
        tubo(a, [(0, 0, 0), (0.08, -0.24, -0.02)], [0.045, 0.034], 0, 6, 2)
        bola(a, (0.08, -0.25, -0.02), (0.048, 0.048, 0.048), 1, seg=6, aneis=4)
        tubo(a, [(0.08, -0.25, -0.02), (0.07, -0.4, 0.12)], [0.034, 0.042], 0, 6, 2)
        bola(a, (0.07, -0.43, 0.14), (0.065, 0.065, 0.065), 0, seg=8, aneis=5)
        return a
    braco('m_esqueleto_braco')
    a = braco('m_esqueleto_braco_arco')
    X = 0.07
    tubo(a, [(X, 0.0, 0.1), (X, -0.14, 0.24), (X, -0.43, 0.16), (X, -0.72, 0.24), (X, -0.86, 0.1)], [0.018, 0.032, 0.045, 0.032, 0.018], 5, 6, 12)
    tubo(a, [(X, 0.0, 0.1), (X, -0.86, 0.1)], [0.01], 6, 4, 1)


# ---------- Morcego: 0 pelo · 1 pelo escuro · 2 asa · 3 orelha · 4 branco · 5 olho · 6 preto ----------
def morcego():
    c = parte('m_morcego_corpo')
    bola(c, (0, 0.68, 0), (0.33, 0.33, 0.29), 0, seg=14, aneis=10)
    bola(c, (0, 0.55, 0.13), (0.2, 0.17, 0.18), 1, seg=10, aneis=6)
    for x, k in ((-0.08, 0.13), (0, 0.17), (0.08, 0.13)):
        cone(c, (x, 1.02, 0.02), 0.06, 0.004, k, 0, (6, 0, x * -220), 5)
    for s in (-1, 1):
        cone(c, (s * 0.22, 1.06, 0.0), 0.15, 0.004, 0.45, 0, (-6, 0, s * -30), 5)
        cone(c, (s * 0.218, 1.045, 0.055), 0.085, 0.004, 0.33, 3, (-6, 0, s * -30), 5)
        tubo(c, [(s * 0.11, 0.4, 0.02), (s * 0.13, 0.27, 0.05)], [0.045, 0.03], 1, 6, 1)
        bola(c, (s * 0.135, 0.255, 0.075), (0.052, 0.035, 0.07), 1, seg=6, aneis=4)
    r = parte('m_morcego_rosto')
    for s in (-1, 1):
        olho(r, (s * 0.125, 0.75, 0.29), 0.082, s, 6, 5, 6, 4, yaw=s * 24, pitch=10, bravo=1)
    disco(r, (0, 0.645, 0.302), 0.034, 0.024, 3, alto=0.012, n=8)
    forma(r, (0, 0.55, 0.305), [(-0.13, 0.045), (0, 0.02), (0.13, 0.045), (0.07, -0.035), (0, -0.052), (-0.07, -0.035)], 6, 0, -12, 0.014)
    for s in (-1, 1):
        presa(r, (s * 0.06, 0.572, 0.307), 0.046, 0.085, 4, pitch=-12, alt=0.024)

    a = parte('m_morcego_asa')  # asa direita deitada; a origem é o ombro
    prisma(a, [(0, -0.2), (0.16, -0.14), (0.33, -0.36), (0.5, -0.14), (0.7, -0.35), (0.82, -0.05), (1.12, -0.1), (1.02, 0.34), (0.56, 0.36), (0, 0.14)], 0.022, 2, borda=0, rot=(-90, 0, 0))
    tubo(a, [(0, 0.015, -0.11), (0.3, 0.06, -0.27), (0.6, 0.04, -0.37), (1.02, 0.01, -0.34)], [0.055, 0.045, 0.035, 0.012], 1, 6, 8)
    for x, z in ((0.33, 0.34), (0.7, 0.33), (1.11, 0.09)):
        tubo(a, [(0.55, 0.035, -0.35), (x, 0.01, z)], [0.022, 0.006], 1, 5, 2)


# ---------- Xamã: 0 manto · 1 manto escuro · 2 osso · 3 preto · 4 madeira · 5 brilho verde · 6 ouro · 7 pena · 8 branco ----------
def xama():
    c = parte('m_xama_corpo')
    R = perfil([(1.12, 0.17), (0.85, 0.26), (0.45, 0.31), (0, 0.46)])

    def saia(u, v):
        th, y = u * math.tau, 1.12 - v * 1.1
        k = R(y) * (1 + 0.09 * v * v * math.cos(8 * th))
        return math.sin(th) * k, y + 0.05 * v ** 3 * math.cos(8 * th), math.cos(th) * k
    chapa(c, saia, 32, 6, 0, lambda u, v: 1 if v > 0.84 or abs(u - 0.5) > 0.47 else 0)
    tubo(c, [(math.sin(a) * 0.29, 0.62, math.cos(a) * 0.29) for a in (i / 16 * math.tau for i in range(16))], [0.033], 6, 5, fechado=True)
    bola(c, (0, 1.34, -0.04), (0.3, 0.31, 0.28), 1, seg=14, aneis=9)
    tubo(c, [(0, 1.52, -0.12), (0, 1.74, -0.24), (0.02, 1.8, -0.45)], [0.2, 0.09, 0.005], 1, 8, 6)
    bola(c, (0, 1.3, 0.17), (0.2, 0.25, 0.11), 2, seg=12, aneis=9, forma=lambda x, y, z: (x * (1 + 0.22 * y), y, z))  # máscara de osso
    for s in (-1, 1):
        tubo(c, [(s * 0.14, 1.5, 0.19), (s * 0.3, 1.66, 0.14), (s * 0.29, 1.88, 0.14)], [0.05, 0.034, 0.004], 2, 6, 5)
        tubo(c, [(s * 0.27, 1.64, 0.15), (s * 0.44, 1.72, 0.14)], [0.026, 0.004], 2, 5, 3)
        for i, comp in enumerate((0.34, 0.29, 0.24)):
            pena(c, (s * (0.24 + i * 0.03), 1.13 - i * 0.015, 0.06 - i * 0.11), comp, 0.085, 7 if i != 1 else 2, (-6, 0, s * (30 + i * 6)), 0.04, 7, 5)
    for i in range(5):
        a = (i - 2) * 0.42
        bola(c, (math.sin(a) * 0.245, 1.04 - 0.05 * math.cos(a), math.cos(a) * 0.24), (0.038, 0.048, 0.038), 6 if i == 2 else 2, seg=6, aneis=4)
    for s in (-1, 1):
        fim = (s * 0.42, 0.88, 0.17) if s > 0 else (-0.33, 0.74, 0.2)
        tubo(c, [(s * 0.17, 1.04, 0.02), (s * 0.31, 0.93, 0.08), fim], [0.085, 0.085, 0.1], 0, 8, 4)
        bola(c, fim, (0.062, 0.062, 0.062), 2, seg=7, aneis=5)
    tubo(c, [(0.45, 0.02, 0.18), (0.41, 0.6, 0.18), (0.45, 1.2, 0.16), (0.44, 1.6, 0.15)], [0.035, 0.042, 0.036, 0.046], 4, 7, 9)
    for s in (-1, 1):
        tubo(c, [(0.44, 1.58, 0.15), (0.44 + s * 0.15, 1.68, 0.15), (0.44 + s * 0.11, 1.87, 0.15)], [0.04, 0.035, 0.006], 4, 5, 5)
    pena(c, (0.44, 1.52, 0.2), 0.24, 0.05, 7, (-10, 0, 24), 0.025, 6, 4)

    r = parte('m_xama_rosto')
    for s in (-1, 1):
        o = (s * 0.085, 1.335, 0.27)
        forma(r, o, [(-s * 0.055, -0.035), (s * 0.03, -0.045), (s * 0.075, 0.03), (s * 0.04, 0.055), (-s * 0.05, 0.015)], 3, s * 18, 4, 0.016)
        disco(r, o, 0.027, 0.022, 5, s * 18, 4, 0.024, 8)
        forma(r, (s * 0.105, 1.235, 0.255), [(-0.014, 0.05), (0.014, 0.05), (s * 0.014, -0.06)], 7, s * 24, -6, 0.022)
    forma(r, (0, 1.47, 0.245), [(-0.022, 0), (0, 0.055), (0.022, 0), (0, -0.055)], 6, 0, 18, 0.022)
    for i in range(4):
        x = -0.06 + i * 0.04
        forma(r, (x, 1.16, 0.262), [(-0.009, 0.028), (0.009, 0.028), (0.009, -0.026), (-0.009, -0.026)], 3, 0, -12, 0.016)

    o = parte('m_xama_orbe')
    bola(o, (0, 0, 0), (0.125, 0.15, 0.125), 5, seg=9, aneis=6)
    bola(o, (-0.045, 0.06, 0.095), (0.036, 0.045, 0.03), 8, seg=6, aneis=4)


# ---------- Troll: 0 pele · 1 pele escura · 2 pedra · 3 borda da pedra · 4 musgo · 5 olho · 6 presa · 7 preto · 8 branco ----------
def troll():
    c = parte('m_troll_corpo')
    bola(c, (0, 1.07, -0.04), (0.68, 0.58, 0.52), 0, (12, 0, 0), 14, 9, lambda x, y, z: (x * (1 + 0.14 * y), y, z))
    bola(c, (0, 0.88, 0.22), (0.46, 0.4, 0.32), 1, seg=12, aneis=8)
    bola(c, (0, 0.6, -0.02), (0.44, 0.24, 0.36), 1, seg=10, aneis=6)
    bola(c, (0, 1.5, 0.45), (0.34, 0.27, 0.29), 0, seg=13, aneis=9)
    bola(c, (0, 1.34, 0.55), (0.32, 0.16, 0.24), 1, seg=12, aneis=6)  # queixo para a frente
    bola(c, (0, 1.46, 0.76), (0.1, 0.115, 0.1), 1, seg=8, aneis=6)  # narigão
    tubo(c, [(-0.31, 1.7, 0.56), (-0.14, 1.71, 0.68), (0, 1.65, 0.71), (0.14, 1.71, 0.68), (0.31, 1.7, 0.56)], [0.04, 0.062, 0.05, 0.062, 0.04], 1, 6, 8)
    for s in (-1, 1):
        cone(c, (s * 0.15, 1.44, 0.77), 0.055, 0.004, 0.2, 6, (8, 0, s * -10), 6)
        tubo(c, [(s * 0.3, 1.52, 0.4), (s * 0.48, 1.58, 0.36), (s * 0.58, 1.72, 0.32)], [0.085, 0.06, 0.004], 0, 6, 4)
    for i, (x, y, z, t) in enumerate(((-0.34, 1.56, -0.3, 0.5), (0.32, 1.52, -0.28, 0.44), (0.0, 1.66, -0.2, 0.4), (0.02, 1.3, -0.52, 0.54))):
        rocha(c, (x, y, z), (t * 1.25, t * 1.1, t * 1.1), 2, 3, 200 + i, 14)
    for x, y, z, k in ((-0.36, 1.76, -0.3, 0.2), (0.3, 1.71, -0.27, 0.16), (0.02, 1.85, -0.2, 0.17)):
        bola(c, (x, y, z), (k, 0.065, k), 4, (0, 0, x * -30), 10, 5)
        pena(c, (x + k * 0.55, y + 0.01, z + k * 0.6), 0.2, 0.06, 4, (-14, 0, x * 30), 0.04, 7, 5)

    r = parte('m_troll_rosto')
    for s in (-1, 1):
        olho(r, (s * 0.155, 1.57, 0.725), 0.082, s, 7, 5, 7, 8, yaw=s * 24, pitch=6, alto=1.0)
    forma(r, (0, 1.33, 0.79), [(-0.17, -0.005), (-0.07, 0.022), (0.07, 0.022), (0.17, -0.005), (0.07, -0.018), (-0.07, -0.018)], 7, 0, -8, 0.006)

    a = parte('m_troll_braco')  # braço direito; a origem é o ombro
    bola(a, (0, -0.02, 0), (0.23, 0.22, 0.23), 0, seg=10, aneis=7)
    tubo(a, [(0, -0.02, 0), (0.08, -0.42, -0.03), (0.07, -0.82, 0.07)], [0.15, 0.12, 0.17], 0, 9, 6)
    bola(a, (0.07, -0.98, 0.1), (0.23, 0.2, 0.23), 1, seg=11, aneis=8)
    for i in range(3):
        bola(a, (-0.04 + i * 0.11, -1.04, 0.29), (0.062, 0.085, 0.072), 0, seg=7, aneis=5)
    rocha(a, (0.12, 0.1, -0.03), (0.42, 0.3, 0.4), 2, 3, 210, 12, (0, 0, -24))

    l = parte('m_troll_perna')
    tubo(l, [(0, 0.04, 0), (0.02, -0.34, 0.02)], [0.18, 0.15], 1, 9, 3)
    bola(l, (0.02, -0.43, 0.09), (0.2, 0.11, 0.25), 0, seg=10, aneis=6)
    for i in range(3):
        bola(l, (-0.08 + i * 0.1, -0.47, 0.31), (0.05, 0.05, 0.065), 6, seg=6, aneis=4)


# ---------- Lich: 0 manto · 1 manto escuro · 2 osso · 3 preto · 4 gelo · 5 brilho · 6 ouro · 7 madeira ----------
def lich():
    c = parte('m_lich_corpo')
    R = perfil([(2.0, 0.24), (1.6, 0.42), (1.0, 0.44), (0.2, 0.78)])

    def manto(u, v):
        th = u * math.tau
        pontas = abs(((u * 9) % 1) - 0.5) * 2  # barra rasgada em pontas
        y = 2.0 - v * (1.55 + 0.33 * pontas)
        k = R(max(0.2, y)) * (1 + 0.1 * v * v * math.cos(9 * th))
        return math.sin(th) * k, y, math.cos(th) * k * 0.85
    chapa(c, manto, 36, 7, 0, lambda u, v: 1 if v > 0.82 or (abs(u - 0.5) > 0.465 and v > 0.2) else 0)
    tubo(c, [(math.sin(a) * 0.43, 1.02, math.cos(a) * 0.37) for a in (i / 16 * math.tau for i in range(16))], [0.045], 6, 5, fechado=True)
    bola(c, (0, 2.3, -0.1), (0.47, 0.47, 0.4), 1, seg=14, aneis=9)
    chapa(c, lambda u, v: (lambda a, r: (math.sin(a) * r, 1.98 + v * (0.5 - 0.3 * abs(math.sin(a))) , math.cos(a) * r * 0.8 - 0.06))(math.radians(100 + u * 160), 0.4 + 0.2 * v), 14, 2, 0.04, lambda u, v: 1 if v > 0.5 else 0)  # gola alta
    bola(c, (0, 2.25, 0.15), (0.35, 0.31, 0.29), 2, seg=14, aneis=9)
    bola(c, (0, 2.02, 0.21), (0.22, 0.12, 0.19), 2, seg=10, aneis=6)
    tubo(c, [(math.sin(a) * 0.3, 2.5, math.cos(a) * 0.27 + 0.08) for a in (i / 14 * math.tau for i in range(14))], [0.04], 6, 5, fechado=True)
    for i, (a, comp) in enumerate(((0, 0.42), (-52, 0.3), (52, 0.3), (-115, 0.24), (115, 0.24), (180, 0.28))):
        cristal(c, (math.sin(math.radians(a)) * 0.3, 2.5, math.cos(math.radians(a)) * 0.27 + 0.08), comp, 0.075, (4, 5, 4), lados=5)
    for s in (-1, 1):
        bola(c, (s * 0.46, 1.86, 0.02), (0.22, 0.17, 0.22), 1, (0, 0, s * -24), 10, 7)
        bola(c, (s * 0.55, 1.96, 0.12), (0.095, 0.095, 0.095), 2, seg=8, aneis=6)  # caveirinha no ombro
        cristal(c, (s * 0.52, 1.94, -0.06), 0.34, 0.075, (4, 5, 4), (0, 0, s * -38), 5)
        mao = (s * 0.76, 1.5, 0.3) if s > 0 else (-0.66, 1.42, 0.42)
        tubo(c, [(s * 0.44, 1.83, 0.04), (s * 0.62, 1.6, 0.12), (mao[0] - s * 0.02, mao[1] + 0.03, mao[2] - 0.08)], [0.11, 0.1, 0.16], 0, 8, 4)
        bola(c, mao, (0.085, 0.085, 0.085), 2, seg=8, aneis=5)
        for k in (-1, 0, 1):
            tubo(c, [mao, (mao[0] + k * 0.075, mao[1] - 0.05, mao[2] + 0.11), (mao[0] + k * 0.09, mao[1] - 0.16, mao[2] + 0.12)], [0.03, 0.024, 0.006], 2, 5, 3)
    cristal(c, (0, 1.6, 0.36), 0.22, 0.085, (4, 5, 4), lados=5)

    r = parte('m_lich_rosto')
    for s in (-1, 1):
        o = (s * 0.14, 2.26, 0.41)
        forma(r, o, [(-s * 0.115, -0.06), (s * 0.02, -0.11), (s * 0.115, -0.02), (s * 0.12, 0.1), (-s * 0.105, 0.03)], 3, s * 22, 0, 0.02)
        disco(r, o, 0.052, 0.058, 4, s * 22, 0, 0.026, 10, 0, -0.015)
        disco(r, o, 0.03, 0.034, 5, s * 22, 0, 0.032, 8, 0, -0.015)
    forma(r, (0, 2.15, 0.43), [(-0.032, -0.022), (0.032, -0.022), (0, 0.035)], 3, 0, -6, 0.008)
    forma(r, (0, 2.04, 0.402), [(-0.13, 0.03), (0.13, 0.03), (0.09, -0.028), (-0.09, -0.028)], 3, 0, -6, 0.006)
    for i in range(5):
        forma(r, (-0.084 + i * 0.042, 2.057, 0.404), [(-0.016, 0.014), (0.016, 0.014), (0, -0.032)], 2, 0, -6, 0.016)

    a = parte('m_lich_cajado')  # a origem é a mão direita (no meio do cabo)
    tubo(a, [(0, -0.72, 0), (-0.02, 0.3, 0), (0.02, 1.0, 0), (0, 1.56, 0)], [0.035, 0.05, 0.045, 0.062], 7, 7, 10)
    for s in (-1, 1):
        tubo(a, [(0, 1.54, 0), (s * 0.24, 1.7, 0), (s * 0.19, 2.02, 0)], [0.06, 0.048, 0.008], 2, 6, 6)
        cristal(a, (s * 0.09, 1.52, 0), 0.24, 0.055, (4, 5, 4), (0, 0, s * -52), 5)
    bola(a, (0, -0.74, 0), (0.075, 0.075, 0.075), 6, seg=7, aneis=5)
    o = parte('m_lich_orbe')
    cristal(o, (0, -0.2, 0), 0.42, 0.15, (4, 5, 4), lados=6)
    cristal(o, (0, -0.19, 0), 0.19, 0.15, (5, 4), (180, 0, 0), 6)


# ---------- Gosma: 0 gosma · 1 gosma escura · 2 brilho claro · 3 runa · 4 preto · 5 branco · 6 língua ----------
def gosma():
    c = parte('m_gosma_corpo')

    def f_(x, y, z):
        k = 1 + max(0, -y) * 0.32 + (0.1 * math.sin(5 * math.atan2(x, z)) if y < -0.2 else 0)
        return x * k, max(y, -0.66), z * k
    bola(c, (0, 0.5, 0), (0.64, 0.62, 0.62), 0, seg=20, aneis=13, forma=f_)
    tubo(c, [(0, 1.02, -0.04), (0.03, 1.22, -0.05), (0.17, 1.31, -0.05), (0.27, 1.23, -0.04)], [0.2, 0.1, 0.055, 0.035], 0, 9, 8)
    bola(c, (0.28, 1.21, -0.04), (0.058, 0.058, 0.058), 0, seg=8, aneis=6)
    for x, z, k in ((-0.66, 0.38, 0.16), (0.72, 0.2, 0.13), (0.2, -0.76, 0.18), (-0.5, -0.56, 0.12)):
        bola(c, (x, 0.07, z), (k, k * 0.6, k), 1, seg=9, aneis=6)
    cristal(c, (-0.27, 0.95, -0.06), 0.44, 0.12, (3, 3, 2), (-6, 0, 26), 6)
    for x, y, z, k in ((-0.42, 0.86, 0.3, 0.075), (-0.52, 0.68, 0.33, 0.04), (0.4, 0.3, -0.55, 0.06)):  # reflexos
        bola(c, (x, y, z), (k, k * 1.3, k * 0.6), 2, (0, x * 90, 24), 8, 5)

    r = parte('m_gosma_rosto')
    for s in (-1, 1):
        olho(r, (s * 0.215, 0.72, 0.594), 0.125, s, 4, 5, 4, 5, yaw=s * 20, pitch=16, alto=1.18)
        disco(r, (s * 0.4, 0.49, 0.5), 0.07, 0.038, 1, s * 40, -2, 0.035, 9)
    forma(r, (0, 0.465, 0.66), [(-0.17, 0.045), (-0.06, 0.018), (0.06, 0.018), (0.17, 0.045), (0.11, -0.065), (0, -0.11), (-0.11, -0.065)], 4, 0, -6, 0.008)
    forma(r, (0, 0.465, 0.66), [(-0.07, -0.062), (0, -0.042), (0.07, -0.062), (0, -0.098)], 6, 0, -6, 0.018)
    forma(r, (-0.075, 0.465, 0.66), [(-0.026, 0.026), (0.026, 0.018), (0.002, -0.028)], 5, 0, -6, 0.02)


# ---------- Goblin: 0 pele · 1 pele escura · 2 capuz · 3 túnica · 4 couro · 5 madeira · 6 corda · 7 pena · 8 olho · 9 preto · 10 branco · 11 ferro ----------
def arqueiro():
    c = parte('m_arqueiro_corpo')
    R = perfil([(1.04, 0.16), (0.8, 0.27), (0.6, 0.23), (0.34, 0.37)])

    def tunica(u, v):
        th, y = u * math.tau, 1.04 - v * 0.7
        k = R(y)
        return math.sin(th) * k, y + (0.06 * math.cos(7 * th) if v > 0.9 else 0), math.cos(th) * k * 0.88
    chapa(c, tunica, 28, 5, 0, lambda u, v: 3)
    tubo(c, [(math.sin(a) * 0.245, 0.62, math.cos(a) * 0.22) for a in (i / 14 * math.tau for i in range(14))], [0.038], 4, 5, fechado=True)
    bloco(c, (0, 0.62, 0.245), (0.1, 0.09, 0.04), 11, borda=0.012)
    tubo(c, [(0.2, 1.0, 0.1), (0.02, 0.86, 0.23), (-0.19, 0.68, 0.14)], [0.028], 4, 5, 6)
    tubo(c, [(-0.03, 0.66, -0.29), (-0.24, 1.14, -0.31)], [0.095, 0.125], 4, 9, 1)
    for i, x in enumerate((-0.33, -0.25, -0.18)):
        tubo(c, [(-0.23, 1.12, -0.31), (x, 1.34 - i * 0.02, -0.32)], [0.014], 5, 4, 1)
        pena(c, (x, 1.42 - i * 0.02, -0.32), 0.18, 0.055, 7, (0, 0, 22 - i * 8), 0.02, 6, 4)
    tubo(c, [(-0.2, 0.95, 0.03), (-0.36, 0.77, 0.06), (-0.31, 0.62, 0.18)], [0.062, 0.05, 0.048], 0, 7, 4)
    bola(c, (-0.3, 0.6, 0.2), (0.075, 0.075, 0.075), 0, seg=8, aneis=5)

    h = parte('m_arqueiro_cabeca')  # a origem é o pescoço
    bola(h, (0, 0.14, 0.02), (0.33, 0.27, 0.28), 0, seg=14, aneis=9)
    for s in (-1, 1):
        tubo(h, [(s * 0.26, 0.14, 0.0), (s * 0.47, 0.21, -0.03), (s * 0.66, 0.34, -0.09)], [0.095, 0.075, 0.004], 0, 6, 5)
        tubo(h, [(s * 0.3, 0.155, 0.045), (s * 0.47, 0.215, 0.03), (s * 0.59, 0.29, -0.03)], [0.038, 0.035, 0.004], 1, 5, 4)
    tubo(h, [(0, 0.11, 0.27), (0, 0.075, 0.39), (0, 0.02, 0.43)], [0.075, 0.048, 0.016], 1, 7, 4)
    bola(h, (0, 0.21, -0.055), (0.335, 0.3, 0.3), 2, seg=14, aneis=9)
    tubo(h, [(0, 0.4, -0.1), (0, 0.55, -0.24), (0.03, 0.52, -0.46)], [0.19, 0.08, 0.004], 2, 8, 6)
    tubo(h, [(math.sin(a) * 0.29, 0.17 + math.cos(a) * 0.25, 0.15 + 0.06 * math.cos(a)) for a in (math.radians(-125 + i * 25) for i in range(11))], [0.02, 0.045, 0.02], 2, 6, 14)

    r = parte('m_arqueiro_rosto')
    for s in (-1, 1):
        olho(r, (s * 0.125, 0.17, 0.3), 0.07, s, 9, 8, 9, 10, yaw=s * 24, pitch=4, alto=1.0, bravo=1)
    forma(r, (0, -0.005, 0.287), [(-0.13, 0.038), (0, 0.01), (0.13, 0.038), (0.06, -0.03), (-0.06, -0.03)], 9, 0, -20, 0.012)
    for s in (-1, 1):
        presa(r, (s * 0.075, -0.026, 0.287), 0.036, 0.055, 10, pitch=-20, alt=0.022, cima=True)

    l = parte('m_arqueiro_perna')  # a origem é o quadril
    tubo(l, [(0, 0.02, 0), (0, -0.22, 0)], [0.072, 0.06], 0, 7, 2)
    bola(l, (0, -0.29, 0.05), (0.105, 0.072, 0.15), 4, seg=9, aneis=6)
    tubo(l, [(0, -0.29, 0), (0, -0.19, 0)], [0.085, 0.09], 4, 9, 1)

    a = parte('m_arqueiro_braco')  # braço do arco; a origem é o ombro. Erguido, o "para baixo" vira "para a frente"
    tubo(a, [(0, 0, 0), (0.02, -0.22, 0.02), (0, -0.4, 0.07)], [0.07, 0.055, 0.05], 0, 7, 5)
    bola(a, (0, -0.43, 0.08), (0.08, 0.08, 0.08), 0, seg=8, aneis=5)
    tubo(a, [(0, -0.36, -0.55), (0, -0.53, -0.38), (0, -0.46, 0.08), (0, -0.53, 0.52), (0, -0.36, 0.68)], [0.022, 0.038, 0.052, 0.038, 0.022], 5, 6, 12)
    tubo(a, [(0, -0.36, -0.55), (0, -0.36, 0.68)], [0.01], 6, 4, 1)

    fl = parte('m_arqueiro_flecha')  # no arco, presa ao braço
    tubo(fl, [(0.06, -0.2, 0.08), (0.06, -0.86, 0.08)], [0.018], 5, 5, 1)
    cone(fl, (0.06, -0.93, 0.08), 0.06, 0.004, 0.15, 11, (180, 0, 0), 4)
    for k in (-1, 1):
        prisma(fl, [(0, -0.32), (k * 0.085, -0.22), (k * 0.085, -0.1), (0, -0.2)] if k > 0 else [(0, -0.32), (0, -0.2), (k * 0.085, -0.1), (k * 0.085, -0.22)], 0.014, 7, 0.08, 0)


# ---------- Bruxa: 0 roupa · 1 roupa escura · 2 pele · 3 chapéu · 4 fita · 5 ouro · 6 madeira · 7 cabelo · 8 preto · 9 branco · 10 olho · 11 orbe ----------
def bruxa():
    c = parte('m_bruxa_corpo')
    R = perfil([(1.3, 0.18), (1.0, 0.34), (0.6, 0.33), (0.04, 0.55)])

    def saia(u, v):
        th, y = u * math.tau, 1.3 - v * 1.24
        k = R(y) * (1 + 0.1 * v * v * math.cos(7 * th))
        return math.sin(th) * k, y + (0.09 * abs(math.sin(3.5 * th)) if v > 0.9 else 0), math.cos(th) * k * 0.92 - 0.02
    chapa(c, saia, 35, 7, 0, lambda u, v: 1 if v > 0.86 else 0)
    chapa(c, lambda u, v: (lambda a, r: (math.sin(a) * r, 1.3 - v * (0.3 + 0.1 * math.cos(u * math.tau * 5)), math.cos(a) * r - 0.04))(u * math.tau, 0.2 + 0.2 * v), 25, 1, 0, lambda u, v: 1)  # xale
    pedra(c, (0.2, 0.55, 0.33), (0.19, 0.19, 0.06), 4, 4, 9, (0, 30, 12), borda=0.01, torto=0.04)  # remendo
    for s in (-1, 1):
        bola(c, (s * 0.17, 0.07, 0.46), (0.095, 0.07, 0.19), 8, (0, s * 12, 0), 9, 5)
        tubo(c, [(s * 0.19, 0.08, 0.6), (s * 0.21, 0.14, 0.68), (s * 0.21, 0.22, 0.65)], [0.045, 0.022, 0.004], 8, 6, 4)
    tubo(c, [(-0.24, 1.12, 0.02), (-0.46, 0.94, 0.08), (-0.4, 0.78, 0.27)], [0.09, 0.09, 0.12], 0, 8, 4)
    bola(c, (-0.39, 0.76, 0.32), (0.072, 0.072, 0.072), 2, seg=8, aneis=5)

    h = parte('m_bruxa_cabeca')  # a origem é o pescoço
    bola(h, (0, 0.0, 0.0), (0.33, 0.3, 0.29), 2, seg=14, aneis=9)
    bola(h, (0, -0.23, 0.14), (0.11, 0.09, 0.12), 2, (20, 0, 0), 8, 6)  # queixo
    tubo(h, [(0, -0.04, 0.24), (0, -0.05, 0.41), (0, -0.16, 0.49)], [0.08, 0.055, 0.02], 2, 8, 6)
    bola(h, (0.045, -0.01, 0.39), (0.028, 0.028, 0.028), 1, seg=6, aneis=4)
    for s in (-1, 1):
        for i, (y, z, comp) in enumerate(((0.12, 0.04, 0.5), (0.12, -0.09, 0.56), (0.08, -0.22, 0.48))):
            tubo(h, [(s * 0.29, y, z), (s * (0.39 + i * 0.01), y - comp * 0.55, z - 0.02), (s * (0.34 + i * 0.05), y - comp, z + 0.03)], [0.07, 0.055, 0.004], 7, 6, 5)
    chapa(h, lambda u, v: (lambda a, r: (math.sin(a) * r, 0.27 + 0.06 * v * v * math.cos(a) + 0.03 * math.sin(a * 3) * v, math.cos(a) * r - 0.05))(u * math.tau, 0.2 + v * 0.4), 24, 2, 0.04, lambda u, v: 3)
    tubo(h, [(0, 0.24, -0.05), (0, 0.5, -0.09), (-0.02, 0.77, -0.16), (-0.12, 0.98, -0.26), (-0.33, 0.98, -0.31)], [0.285, 0.21, 0.13, 0.07, 0.006], 3, 12, 14)
    tubo(h, [(math.sin(a) * 0.272, 0.335, math.cos(a) * 0.272 - 0.062) for a in (i / 18 * math.tau for i in range(18))], [0.048], 4, 6, fechado=True)
    bloco(h, (0, 0.34, 0.26), (0.13, 0.12, 0.04), 5, borda=0.014)
    bloco(h, (0, 0.34, 0.28), (0.065, 0.055, 0.02), 4, borda=0)

    r = parte('m_bruxa_rosto')
    for s in (-1, 1):
        olho(r, (s * 0.15, 0.065, 0.265), 0.083, s, 8, 10, 8, 9, yaw=s * 28, pitch=6, alto=1.05, bravo=7)
    forma(r, (0, -0.16, 0.262), [(-0.15, 0.05), (-0.06, 0.008), (0.06, 0.008), (0.15, 0.05), (0.08, -0.035), (-0.08, -0.035)], 8, 0, -16, 0.012)
    forma(r, (-0.04, -0.16, 0.262), [(-0.022, 0.012), (0.018, 0.008), (0.0, -0.035)], 9, 0, -16, 0.022)

    a = parte('m_bruxa_braco')  # braço do cajado; a origem é o ombro
    tubo(a, [(-0.12, 0.04, -0.06), (0.04, -0.2, 0.0), (0.0, -0.33, 0.1)], [0.09, 0.09, 0.12], 0, 8, 4)
    bola(a, (0.0, -0.35, 0.13), (0.075, 0.075, 0.075), 2, seg=8, aneis=5)
    tubo(a, [(0.0, -0.95, 0.12), (-0.03, -0.4, 0.13), (0.03, 0.2, 0.11), (-0.02, 0.62, 0.1)], [0.032, 0.042, 0.038, 0.05], 6, 7, 10)
    tubo(a, [(-0.02, 0.6, 0.1), (0.2, 0.72, 0.1), (0.22, 0.98, 0.1), (0.06, 1.1, 0.1)], [0.048, 0.04, 0.03, 0.006], 6, 6, 8)
    tubo(a, [(-0.02, 0.6, 0.1), (-0.19, 0.74, 0.1), (-0.17, 0.95, 0.1)], [0.042, 0.032, 0.006], 6, 6, 6)

    o = parte('m_bruxa_orbe')
    bola(o, (0, 0, 0), (0.15, 0.15, 0.15), 11, seg=10, aneis=7)
    bola(o, (-0.055, 0.06, 0.115), (0.042, 0.05, 0.035), 9, seg=6, aneis=4)


# ---------- Ogro: 0 pele · 1 pele escura · 2 pano · 3 couro · 4 presa · 5 preto · 6 olho · 7 pedra · 8 borda · 9 musgo · 10 ferro · 11 branco ----------
def ogro():
    c = parte('m_ogro_corpo')
    bola(c, (0, 1.17, 0), (0.76, 0.68, 0.62), 0, seg=16, aneis=11, forma=lambda x, y, z: (x * (1 + 0.08 * y), y, z * (1 - 0.1 * y)))
    bola(c, (0, 0.98, 0.3), (0.52, 0.46, 0.4), 1, seg=13, aneis=9)
    bola(c, (0, 0.92, 0.69), (0.05, 0.065, 0.025), 5, seg=8, aneis=5)  # umbigo
    chapa(c, lambda u, v: (lambda a: (math.sin(a) * (0.73 + 0.05 * v), 0.8 - v * (0.3 + 0.1 * math.cos(u * math.tau * 7)), math.cos(a) * (0.64 + 0.05 * v)))(u * math.tau), 28, 2, 0, lambda u, v: 2)
    tubo(c, [(math.sin(a) * 0.74, 0.8, math.cos(a) * 0.65) for a in (i / 18 * math.tau for i in range(18))], [0.065], 3, 6, fechado=True)
    bola(c, (0, 0.8, 0.71), (0.13, 0.13, 0.05), 10, seg=10, aneis=5)
    tubo(c, [(-0.6, 1.55, 0.2), (-0.2, 1.3, 0.66), (0.3, 1.0, 0.68), (0.66, 0.84, 0.33)], [0.055], 3, 6, 10)
    bola(c, (0, 1.97, 0.16), (0.39, 0.35, 0.33), 0, seg=13, aneis=9)
    bola(c, (0, 1.79, 0.27), (0.35, 0.18, 0.27), 1, seg=12, aneis=7)
    bola(c, (0, 1.91, 0.49), (0.085, 0.085, 0.085), 1, seg=8, aneis=6)
    tubo(c, [(-0.31, 2.14, 0.3), (-0.15, 2.13, 0.41), (0, 2.07, 0.45), (0.15, 2.13, 0.41), (0.31, 2.14, 0.3)], [0.04, 0.06, 0.05, 0.06, 0.04], 1, 6, 8)
    tubo(c, [(0, 2.29, 0.1), (0.02, 2.46, 0.06), (0.14, 2.47, 0.02)], [0.085, 0.05, 0.005], 3, 7, 5)
    for s in (-1, 1):
        bola(c, (s * 0.42, 1.98, 0.1), (0.075, 0.13, 0.085), 0, (0, 0, s * -18), 8, 6)
        cone(c, (s * 0.17, 1.86, 0.51), 0.062, 0.004, 0.21, 4, (6, 0, s * -8), 6)
    tubo(c, [(0.385, 1.87, 0.13), (0.42, 1.79, 0.14), (0.4, 1.83, 0.18)], [0.014], 10, 5, 5)

    r = parte('m_ogro_rosto')
    for s in (-1, 1):
        olho(r, (s * 0.16, 2.0, 0.45), 0.082, s, 5, 11, 6, 11, yaw=s * 24, pitch=6, alto=1.0)
    forma(r, (0, 1.76, 0.54), [(-0.2, 0.0), (-0.08, 0.032), (0.08, 0.032), (0.2, 0.0), (0.08, -0.02), (-0.08, -0.02)], 5, 0, -10, 0.004)

    a = parte('m_ogro_braco')  # braço direito; a origem é o ombro
    bola(a, (0, -0.02, 0), (0.25, 0.24, 0.25), 0, seg=10, aneis=7)
    tubo(a, [(0, -0.02, 0), (0.07, -0.42, -0.02), (0.02, -0.8, 0.04)], [0.18, 0.14, 0.15], 0, 9, 6)
    tubo(a, [(0.037, -0.66, 0.02), (0.024, -0.84, 0.04)], [0.175, 0.18], 3, 9, 1)
    bola(a, (0.01, -0.97, 0.06), (0.21, 0.2, 0.21), 1, seg=11, aneis=8)
    for i in range(3):
        bola(a, (-0.09 + i * 0.1, -1.03, 0.22), (0.058, 0.08, 0.065), 0, seg=7, aneis=5)

    l = parte('m_ogro_perna')
    tubo(l, [(0, 0.06, 0), (0.01, -0.36, 0.0)], [0.23, 0.18], 1, 9, 3)
    bola(l, (0.01, -0.45, 0.09), (0.23, 0.11, 0.28), 0, seg=10, aneis=6)
    for i in range(3):
        bola(l, (-0.09 + i * 0.105, -0.49, 0.34), (0.052, 0.052, 0.062), 4, seg=6, aneis=4)

    q = parte('m_ogro_pedra')
    rocha(q, (0, 0, 0), (1.15, 0.95, 1.05), 7, 8, 307, 20)
    bola(q, (-0.06, 0.43, 0.02), (0.3, 0.075, 0.28), 9, (0, 0, 6), 10, 5)
    pena(q, (0.1, 0.44, 0.28), 0.28, 0.08, 9, (-20, 0, -10), 0.05, 7, 5)


# ---------- Cavaleiro: 0 armadura · 1 armadura clara · 2 vinho · 3 ouro · 4 preto · 5 brilho · 6 capa · 7 lâmina · 8 fio da lâmina ----------
def chefe():
    c = parte('m_chefe_corpo')
    for s in (-1, 1):
        tubo(c, [(s * 0.25, 0.75, 0), (s * 0.27, 0.45, 0.04), (s * 0.28, 0.14, 0.02)], [0.19, 0.17, 0.15], 0, 9, 4)
        bola(c, (s * 0.28, 0.11, 0.1), (0.2, 0.12, 0.29), 1, seg=10, aneis=6)
        bola(c, (s * 0.27, 0.47, 0.15), (0.12, 0.14, 0.085), 3, seg=8, aneis=6)
    cone(c, (0, 0.82, 0), 0.62, 0.46, 0.34, 0, lados=14, borda=0.025, borda_cor=1)
    cone(c, (0, 0.66, 0), 0.65, 0.63, 0.08, 2, lados=14, borda=0.012, borda_cor=3)
    bola(c, (0, 1.43, 0.02), (0.64, 0.56, 0.45), 0, seg=16, aneis=10, forma=lambda x, y, z: (x * (1 + 0.22 * y), y, z))
    for x, y, z, k in ((0, 1.48, 0.45, 1.0),):
        cristal(c, (x, y - 0.14, z), 0.3 * k, 0.11 * k, (5, 3, 5), (8, 0, 0), 6)
        cristal(c, (x, y - 0.13, z), 0.14 * k, 0.11 * k, (3, 5), (188, 0, 0), 6)
    tubo(c, [(-0.33, 1.72, 0.37), (-0.14, 1.52, 0.46), (0, 1.26, 0.45), (0.14, 1.52, 0.46), (0.33, 1.72, 0.37)], [0.035, 0.038, 0.045, 0.038, 0.035], 3, 6, 12)
    tubo(c, [(math.sin(a) * 0.5, 1.02, math.cos(a) * 0.38) for a in (i / 18 * math.tau for i in range(18))], [0.07], 2, 6, fechado=True)
    bloco(c, (0, 1.02, 0.43), (0.2, 0.17, 0.07), 3, borda=0.025)
    for s in (-1, 1):
        bola(c, (s * 0.76, 1.84, 0), (0.37, 0.3, 0.37), 0, (0, 0, s * -18), 13, 8)
        tubo(c, [(s * 0.76 + math.sin(a) * 0.35, 1.76 - s * math.sin(a) * 0.105, math.cos(a) * 0.355) for a in (i / 16 * math.tau for i in range(16))], [0.04], 3, 5, fechado=True)
        for x, y, comp, inc in ((0.83, 2.17, 0.36, 24), (1.02, 2.0, 0.26, 52)):
            cone(c, (s * x, y, 0), 0.085, 0.004, comp, 1, (0, 0, s * -inc), 6)
    tubo(c, [(-0.72, 1.7, 0.04), (-0.92, 1.3, 0.12), (-0.86, 0.98, 0.3)], [0.16, 0.14, 0.17], 0, 9, 5)
    bola(c, (-0.85, 0.93, 0.34), (0.19, 0.19, 0.19), 1, seg=9, aneis=7)
    tubo(c, [(0.72, 1.7, 0.04), (0.93, 1.42, 0.08), (0.88, 1.36, 0.26)], [0.16, 0.14, 0.16], 0, 9, 5)
    cone(c, (0, 2.3, 0.02), 0.42, 0.39, 0.56, 0, lados=14, borda=0.02, borda_cor=1)  # elmo
    bola(c, (0, 2.57, 0.02), (0.39, 0.2, 0.39), 0, seg=14, aneis=8)
    cone(c, (0, 2.05, 0.02), 0.46, 0.44, 0.09, 2, lados=14, borda=0.012, borda_cor=3)
    tubo(c, [(0, 2.48, 0.42), (0, 2.66, 0.33), (0, 2.8, 0.02), (0, 2.6, -0.36)], [0.02, 0.05, 0.055, 0.026], 3, 6, 9)
    for s in (-1, 1):
        tubo(c, [(s * 0.34, 2.46, 0.02), (s * 0.6, 2.55, 0.02), (s * 0.72, 2.83, 0.06), (s * 0.63, 3.07, 0.1)], [0.11, 0.09, 0.055, 0.004], 1, 8, 10)
    chapa(c, lambda u, v: (lambda a, r: (math.sin(a) * r, 1.9 - v * (1.6 + 0.16 * abs(((u * 5) % 1) - 0.5) * 2), math.cos(a) * r * 0.75 - 0.08))(math.radians(112 + u * 136), 0.55 + 0.36 * v + 0.04 * math.cos(u * 30) * v), 20, 6, 0.04, lambda u, v: 6)

    r = parte('m_chefe_rosto')  # sem rosto: só o breu e os dois riscos acesos
    for s in (-1, 1):  # a fenda acompanha a curva do elmo
        forma(r, (s * 0.15, 2.33, 0.4), [(-s * 0.16, 0.05), (s * 0.17, 0.1), (s * 0.16, -0.02), (0, -0.06), (-s * 0.1, -0.09), (-s * 0.115, -0.24), (-s * 0.16, -0.26)], 4, s * 21, 0, 0.022)
        forma(r, (s * 0.15, 2.33, 0.4), [(-s * 0.085, -0.045), (s * 0.12, 0.015), (s * 0.12, 0.072), (-s * 0.08, 0.012)], 5, s * 21, 0, 0.032)

    a = parte('m_chefe_espada')  # a origem é a mão direita
    tubo(a, [(0, -0.42, 0), (0, 0.06, 0)], [0.055], 2, 8, 1)
    bola(a, (0, -0.47, 0), (0.095, 0.095, 0.095), 3, seg=8, aneis=6)
    bola(a, (0.0, -0.12, 0.0), (0.175, 0.175, 0.175), 1, seg=9, aneis=7)
    tubo(a, [(-0.34, 0.17, 0), (-0.14, 0.07, 0), (0.14, 0.07, 0), (0.34, 0.17, 0)], [0.03, 0.065, 0.065, 0.03], 3, 7, 8)
    prisma(a, [(-0.13, 0.1), (0.13, 0.1), (0.11, 1.32), (0, 1.58), (-0.11, 1.32)], 0.06, 7, borda=0.028, borda_cor=8)
    bloco(a, (0, 0.68, 0), (0.035, 0.95, 0.085), 2, borda=0)


MONSTROS = (diabrete, lobo, esqueleto, chefe, morcego, xama, troll, lich, gosma, arqueiro, bruxa, ogro)


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    for m in MONSTROS:
        m()
    linhas, total = [], {}
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        id_ = nome.split('_')[1]
        total[id_] = total.get(id_, 0) + m
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    print(total)
    SAIDA.write_text('/* Formas dos monstros da horda, geradas por modelos/monstros.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
