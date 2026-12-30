"""Modela no Blender os bonecos e objetos que ainda tinham a arte antiga (bichos, gente dos reinos, festas, balões, baú, poço e canteiros)
e grava em src/js/08-bonecos-blender.js, com as formas e as cores (BONECO_PAL).

Uso: python modelos/bonecos.py
Eixos do jogo: x para o lado, y para cima e a frente em z. "_rosto" = desenhos rentes, sem contorno. "_asa" é a asa direita (+x), com a
origem no ombro; a esquerda é a mesma espelhada.
"""
import math
import random
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
from familiares import bola, bloco, bmesh, bpy, cone, curva, guardar, olho, parte, pena, prisma, sorriso, tubo, Vector
from castelo import torno
from escondidos import tira
from reinos import poe

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-bonecos-blender.js'
TAU = math.tau
PAL = {}


# ---------- Ferramentas ----------
def tor(p, onde, linhas, lados=14, rx=0.0, ry=0.0, rz=0.0, sx=1.0, sz=1.0, liso=True):
    """Peça redonda em qualquer lugar; sx e sz achatam. Giros em graus."""
    t = []
    torno(t, linhas, lados, liso=liso)
    t = [([Vector((v[0] * sx, v[1], v[2] * sz)) for v in pts], c) for pts, c in t]
    poe(p, t, onde, math.radians(ry), 1, math.radians(rx), math.radians(rz))


def volta(pts, n=4):
    """Contorno fechado e macio que passa pelos pontos."""
    r, m = [], len(pts)
    for i in range(m):
        a, b, c, d = (Vector((*pts[(i + k) % m], 0)) for k in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n
            q = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
            r.append((q.x, q.y))
    return r


def chata(p, pts, y, esp, cor):
    """Chapa deitada: pontos (x, z), grossura para cima e para baixo de y."""
    bm = bmesh.new()
    a = [bm.verts.new((x, y + esp / 2, z)) for x, z in pts]
    b = [bm.verts.new((x, y - esp / 2, z)) for x, z in pts]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((a[i], b[i], b[j], a[j]))
    guardar(p, bm, (0, 0, 0), (0, 0, 0), False, cor=cor)


def encolhe(pts, k, dx=0.0, dz=0.0):
    cx, cz = sum(q[0] for q in pts) / len(pts), sum(q[1] for q in pts) / len(pts)
    return [(cx + (x - cx) * k + dx, cz + (z - cz) * k + dz) for x, z in pts]


def disco(x, z, rx, rz, n=8):
    return [(x + math.cos(i / n * TAU) * rx, z + math.sin(i / n * TAU) * rz) for i in range(n)]


# ---------- Borboleta: 0 corpo · 1 listra · 2 branco · 3 preto · asa: 0 borda · 1 pano · 2 claro ----------
def borboleta():
    PAL['bor_corpo'] = ['#4a3160', '#ffd45a', '#ffffff', '#120c1c', '#ff8fa8']
    PAL['bor_asa'] = ['#3a2350', '#d6d6d6', '#ffffff']
    c = parte('bor_corpo')
    tubo(c, [(0, 0, 0.14), (0, 0.01, 0), (0, -0.02, -0.24), (0, -0.05, -0.46)], [0.075, 0.095, 0.08, 0.02], 0, 6, 4)
    for z, r in ((-0.12, 0.099), (-0.24, 0.088)):
        tubo(c, [(math.cos(a) * r, math.sin(a) * r - 0.012, z) for a in (i / 8 * TAU for i in range(6))], [0.024], 1, 3, fechado=True)
    bola(c, (0, 0.05, 0.25), (0.13, 0.125, 0.12), 0, seg=8, aneis=5)
    for s in (-1, 1):
        bola(c, (s * 0.075, 0.075, 0.335), (0.052, 0.065, 0.035), 2, (0, s * 20, 0), 6, 4)
        bola(c, (s * 0.075, 0.075, 0.362), (0.026, 0.036, 0.02), 3, (0, s * 20, 0), 5, 3)
        tubo(c, [(s * 0.04, 0.15, 0.28), (s * 0.1, 0.27, 0.36), (s * 0.2, 0.31, 0.44)], [0.016, 0.013, 0.013], 0, 3, 2)
        bola(c, (s * 0.21, 0.315, 0.45), (0.032, 0.032, 0.032), 1, seg=4, aneis=3)
    a = parte('bor_asa')
    cima = volta([(0.0, 0.12), (0.26, 0.42), (0.66, 0.62), (0.98, 0.5), (0.95, 0.22), (0.68, 0.02), (0.3, -0.04), (0.0, 0.0)], 2)
    baixo = volta([(0.0, 0.02), (0.36, 0.02), (0.68, -0.14), (0.72, -0.42), (0.52, -0.56), (0.42, -0.78), (0.3, -0.52), (0.12, -0.26)], 2)
    chata(a, baixo, -0.012, 0.04, 0)
    chata(a, encolhe(baixo, 0.72, -0.01, 0.02), -0.012, 0.062, 1)
    chata(a, cima, 0.012, 0.04, 0)
    chata(a, encolhe(cima, 0.74, -0.03, -0.01), 0.012, 0.064, 1)
    for x, z, r in ((0.6, 0.3, 0.12), (0.33, 0.16, 0.075)):
        chata(a, disco(x, z, r, r, 7), 0.012, 0.084, 2)
    chata(a, disco(0.46, -0.25, 0.085, 0.1, 6), -0.012, 0.084, 2)
    for x, z in ((0.87, 0.47), (0.9, 0.3), (0.64, -0.42)):
        chata(a, disco(x, z, 0.045, 0.045, 5), 0.004, 0.074, 2)


# ---------- Pássaro: 0 azul · 1 azul escuro · 2 barriga · 3 bico · 4 preto · 5 branco · 6 azul claro ----------
def passaro():
    PAL['pas'] = ['#3f7fd6', '#264f9e', '#fff0cf', '#ffa42e', '#120c1c', '#ffffff', '#7db8f5', '#ff9d8a']
    c = parte('pas_corpo')
    tubo(c, [(0, 0.03, 0.42), (0, 0.02, 0.2), (0, 0, -0.1), (0, 0.02, -0.42)], [0.13, 0.215, 0.215, 0.07], 0, 7, 4)
    bola(c, (0, 0.07, 0.4), (0.2, 0.195, 0.2), 0, seg=8, aneis=6)
    bola(c, (0, -0.055, 0.12), (0.18, 0.175, 0.33), 2, seg=8, aneis=5)
    bola(c, (0, -0.02, 0.45), (0.145, 0.12, 0.14), 2, seg=7, aneis=5)
    cone(c, (0, 0.05, 0.66), 0.065, 0, 0.2, 3, (90, 0, 0), 5)
    for s in (-1, 1):
        bola(c, (s * 0.135, 0.12, 0.51), (0.05, 0.062, 0.045), 5, (0, s * 45, 0), 6, 4)
        bola(c, (s * 0.152, 0.122, 0.532), (0.03, 0.042, 0.03), 4, (0, s * 45, 0), 6, 3)
    for g, k in ((0, 1), (-20, 0), (20, 0)):  # cauda em leque
        a = math.radians(g)
        d = Vector((math.sin(a), 0, -math.cos(a)))
        pena(c, (0, 0.025 + 0.012 * k, -0.34), 0.42, 0.075, 1 if k == 0 else 0, f.deitada(d), 0.03, 5, 4)
    for i in range(3):
        pena(c, (0, 0.24, 0.36 - i * 0.03), 0.17 - i * 0.03, 0.035, 1, f.deitada((0, 0.75, -0.6 - i * 0.2), (1, 0, 0)), 0.03, 5, 4)
    a = parte('pas_asa')
    fora = volta([(0, 0.17), (0.4, 0.27), (0.85, 0.2), (1.3, -0.08)], 1)
    chata(a, [(0, 0.17), (0.38, 0.26), (0.8, 0.21), (1.12, 0.06), (1.34, -0.16), (1.06, -0.12), (1.1, -0.3), (0.8, -0.2), (0.78, -0.38), (0.5, -0.26), (0.42, -0.4), (0.2, -0.27), (0, -0.2)], 0, 0.045, 1)
    chata(a, [(0, 0.15), (0.38, 0.235), (0.78, 0.185), (1.02, 0.05), (0.76, -0.06), (0.5, -0.12), (0.22, -0.14), (0, -0.12)], 0.0, 0.085, 0)
    chata(a, [(0, 0.13), (0.38, 0.205), (0.7, 0.16), (0.5, 0.05), (0.22, 0.01), (0, 0.01)], 0.0, 0.12, 6)


# ---------- Morcego: 0 roxo · 1 escuro · 2 membrana · 3 orelha · 4 olho · 5 preto · 6 branco ----------
def morcego():
    PAL['mrc'] = ['#5b3a92', '#2e1c52', '#8a56c4', '#ff9ac0', '#ffd23f', '#120c1c', '#ffffff']
    c = parte('mrc_corpo')
    bola(c, (0, -0.02, 0), (0.24, 0.27, 0.21), 0, seg=11, aneis=8)
    bola(c, (0, -0.08, 0.075), (0.16, 0.17, 0.15), 2, seg=9, aneis=6)
    bola(c, (0, 0.28, 0.04), (0.25, 0.225, 0.22), 0, seg=12, aneis=8)
    for s in (-1, 1):
        cone(c, (s * 0.16, 0.54, 0.02), 0.105, 0, 0.32, 0, (0, 0, -s * 14), 8)
        cone(c, (s * 0.158, 0.52, 0.055), 0.062, 0, 0.22, 3, (0, 0, -s * 14), 7)
        bola(c, (s * 0.1, 0.31, 0.225), (0.078, 0.09, 0.045), 4, (0, s * 20, 0), 9, 6)
        bola(c, (s * 0.09, 0.305, 0.262), (0.03, 0.055, 0.022), 5, (0, s * 20, 0), 7, 5)
        cone(c, (s * 0.05, 0.155, 0.24), 0.022, 0, 0.075, 6, (180, 0, 0), 5)
        bola(c, (s * 0.08, -0.29, 0.02), (0.05, 0.04, 0.06), 1, seg=6, aneis=4)
    tubo(c, [(-0.085, 0.2, 0.232), (0, 0.18, 0.252), (0.085, 0.2, 0.232)], [0.01, 0.014, 0.01], 5, 4, 5)
    a = parte('mrc_asa')  # em pé, virada para a frente
    pts = [(0, 0.12), (0.34, 0.42), (0.78, 0.5), (1.22, 0.14), (1.06, 0.12), (0.98, -0.14), (0.8, -0.02), (0.6, -0.26), (0.44, -0.08), (0.22, -0.26), (0.12, -0.12), (0, -0.14)]
    prisma(a, pts, 0.045, 2, 0, 0)
    ombro, mao = (0, 0.1, 0), (0.36, 0.42, 0)
    tubo(a, [ombro, (0.2, 0.3, 0.01), mao], [0.05, 0.045, 0.04], 1, 6, 5)
    for q in ((1.22, 0.14, 0), (0.98, -0.14, 0), (0.6, -0.26, 0), (0.22, -0.26, 0)):
        m = [(mao[k] + q[k]) / 2 for k in range(2)]
        tubo(a, [mao, (m[0] + 0.05, m[1] + 0.05, 0), q], [0.036, 0.03, 0.012], 1, 5, 5)
    cone(a, (0.37, 0.5, 0), 0.035, 0, 0.14, 6, lados=5)


# ---------- Dragão: 0 pele · 1 barriga · 2 espinhos · 3 chifre · 4 membrana · 5 olho · 6 preto · 7 pele clara · 8 fogo ----------
def dragao():
    PAL['dra'] = ['#4b2f7a', '#c79be0', '#ff7ab8', '#f6e6c4', '#8d4fc0', '#ffe14a', '#120c1c', '#6b45a6', '#ff8a2a']
    c = parte('dra_corpo')
    eixo = [(0, 1.62, 3.3), (0, 1.25, 2.5), (0, 0.4, 1.5), (0, 0, 0.2), (0, -0.1, -1.4), (0, 0.15, -3.0), (0, 0.55, -4.5), (0, 0.35, -5.6)]
    tubo(c, eixo, [0.42, 0.44, 0.78, 1.02, 0.78, 0.42, 0.22, 0.08], 0, 11, 24)
    bar = [(0, 1.02, 2.75), (0, 0.42, 2.02), (0, -0.24, 1.2), (0, -0.4, 0.2), (0, -0.4, -1.3), (0, -0.06, -2.7)]
    tubo(c, bar, [0.3, 0.42, 0.62, 0.74, 0.55, 0.2], 1, 9, 12)
    # cabeça grande de desenho
    bola(c, (0, 1.85, 3.55), (0.68, 0.6, 0.72), 0, seg=13, aneis=9)
    bola(c, (0, 1.68, 4.25), (0.46, 0.33, 0.55), 7, seg=11, aneis=7)
    bola(c, (0, 1.42, 4.12), (0.4, 0.17, 0.48), 1, (6, 0, 0), 10, 6)
    for s in (-1, 1):
        bola(c, (s * 0.2, 1.93, 4.62), (0.1, 0.09, 0.1), 0, seg=7, aneis=5)
        bola(c, (s * 0.44, 2.08, 3.92), (0.2, 0.23, 0.12), 5, (0, s * 40, 0), 9, 6)
        bola(c, (s * 0.49, 2.06, 4.01), (0.06, 0.16, 0.05), 6, (0, s * 40, 0), 7, 5)
        tubo(c, [(s * 0.24, 2.42, 3.98), (s * 0.5, 2.36, 4.0), (s * 0.68, 2.18, 3.84)], [0.07, 0.09, 0.05], 7, 6, 6)
        tubo(c, [(s * 0.36, 2.25, 3.35), (s * 0.55, 2.75, 3.0), (s * 0.5, 3.15, 2.45)], [0.17, 0.12, 0.01], 3, 7, 8)
        cone(c, (s * 0.2, 1.45, 4.55), 0.06, 0, 0.2, 3, (180, 0, 0), 5)
        prisma(c, [(0, 0), (0.55, 0.22), (0.34, -0.05), (0.42, -0.28), (0, -0.2)] if s > 0 else [(0, 0), (0, -0.2), (-0.42, -0.28), (-0.34, -0.05), (-0.55, 0.22)], 0.07, 4, 0, 0)
        c[-16:] = [([Vector((v[0] + s * 0.56, v[1] + 1.95, v[2] + 3.25)) for v in pts], k) for pts, k in c[-16:]]
        for z, y in ((0.85, -0.55), (-1.45, -0.5)):  # patas encolhidas
            tubo(c, [(s * 0.62, y + 0.15, z), (s * 0.86, y - 0.45, z + 0.1), (s * 0.78, y - 0.8, z - 0.35)], [0.34, 0.25, 0.17], 0, 8, 6)
            bola(c, (s * 0.78, y - 0.88, z - 0.3), (0.24, 0.16, 0.32), 7, seg=8, aneis=5)
            for k in (-1, 0, 1):
                cone(c, (s * 0.78 + k * 0.13, y - 0.93, z + 0.03), 0.055, 0, 0.18, 3, (90, 0, 0), 5)
    c2 = curva(eixo, 24)
    rr = curva([(r, 0, 0) for r in [0.42, 0.44, 0.78, 1.02, 0.78, 0.42, 0.22, 0.08]], 24)
    for i in range(1, 23, 2):  # espinhos das costas
        k = 0.62 if 5 < i < 14 else 0.42
        q = c2[i]
        cone(c, (0, q.y + rr[i].x + k * 0.36, q.z), 0.2 * k / 0.5, 0, k, 2, (-24, 0, 0), 5)
    chata(c, [(0, -5.2), (0.62, -5.75), (0.3, -5.85), (0, -6.6), (-0.3, -5.85), (-0.62, -5.75)], 0.36, 0.14, 2)
    a = parte('dra_asa')
    pts = [(0, 0.55), (1.5, 1.7), (2.6, 2.0), (4.9, 1.1), (4.35, 0.4), (4.4, -0.9), (3.5, -0.35), (2.9, -1.7), (2.1, -0.7), (1.2, -1.9), (0.7, -0.9), (0, -0.9)]
    chata(a, pts, 0, 0.1, 4)
    pulso = (1.95, 0.05, 1.75)
    tubo(a, [(0, 0, 0.35), (1.0, 0.1, 1.2), pulso], [0.26, 0.2, 0.16], 0, 7, 8)
    for q in ((4.9, 1.1), (4.4, -0.9), (2.9, -1.7), (1.2, -1.9)):
        m = ((pulso[0] + q[0]) / 2 + 0.15, (pulso[2] + q[1]) / 2 + 0.1)
        tubo(a, [pulso, (m[0], 0.06, m[1]), (q[0], 0, q[1])], [0.14, 0.1, 0.04], 7, 6, 7)
    cone(a, (1.95, 0.1, 2.12), 0.12, 0, 0.6, 3, (90, 0, 0), 6)


# ---------- Gente: 0 pele · 1 roupa · 2 roupa escura · 3 roupa clara · 4 cabelo · 5 couro · 6 ouro · 7 bota · 8 preto · 9 branco · 10 boca/bochecha
#            11 metal · 12 metal escuro · 13 madeira · 14 brilho · 15 extra ----------
def base(n, *, robe=False, maos=((0.5, 0.78, 0.22), (0.5, 0.78, 0.22)), larg=1.0, orelha=0.0):
    c, r = parte(n), parte(n + '_rosto')
    if not robe:
        for s in (-1, 1):
            tubo(c, [(s * 0.17, 0.5, 0), (s * 0.18, 0.16, 0.0)], [0.135, 0.12], 5, 7, 3)
            bola(c, (s * 0.19, 0.1, 0.07), (0.15, 0.12, 0.215), 7, seg=9, aneis=6)
        tor(c, (0, 0, 0), [(0.36, 0.34, 2), (0.43, 0.32, 2), (0.42, 0.42, 1), (0.345, 0.72, 1), (0.31, 0.96, 1), (0.2, 1.13, 1), (0, 1.15, 1)], 14, sx=larg, sz=0.84 * larg)
    else:
        tor(c, (0, 0, 0), [(0.4, 0.05, 2), (0.56, 0.02, 6), (0.55, 0.11, 1), (0.45, 0.42, 1), (0.36, 0.74, 1), (0.31, 0.96, 1), (0.2, 1.13, 1), (0, 1.15, 1)], 16, sx=larg, sz=0.88 * larg)
        for s in (-1, 1):
            bola(c, (s * 0.17, 0.06, 0.44), (0.12, 0.07, 0.13), 7, seg=8, aneis=5)
    for s, m in zip((-1, 1), maos):
        q = (s * m[0], m[1], m[2])
        tubo(c, [(s * 0.25 * larg, 1.03, 0), (s * (m[0] + 0.05), (1.0 + m[1]) / 2 - 0.02, m[2] * 0.3), q], [0.125, 0.13, 0.115 if not robe else 0.15], 1, 8, 6)
        bola(c, Vector(q) + Vector((0, -0.02, 0.05)), (0.092, 0.092, 0.092), 0, seg=8, aneis=6)
    bola(c, (0, 1.5, 0), (0.41, 0.385, 0.37), 0, seg=16, aneis=11)
    for s in (-1, 1):
        if orelha:
            tubo(c, [(s * 0.36, 1.48, 0), (s * 0.5, 1.56, -0.03), (s * (0.5 + orelha), 1.68, -0.08)], [0.09, 0.07, 0.006], 0, 6, 5)
        else:
            bola(c, (s * 0.41, 1.47, 0), (0.07, 0.09, 0.06), 0, seg=8, aneis=5)
        bola(r, (s * 0.145, 1.5, 0.342), (0.052, 0.085, 0.03), 8, (0, s * 20, 0), 9, 6)
        bola(r, (s * 0.145 - 0.014, 1.535, 0.37), (0.02, 0.026, 0.012), 9, seg=6, aneis=4)
        bola(r, (s * 0.24, 1.395, 0.295), (0.06, 0.035, 0.02), 10, (0, s * 38, 0), 7, 5)
    bola(c, (0, 1.43, 0.375), (0.055, 0.05, 0.05), 0, seg=7, aneis=5)
    return c, r


def boca(r, y=1.35, l=0.07, z=0.335):
    tubo(r, [(-l, y + 0.03, z - 0.012), (0, y - 0.015, z + 0.012), (l, y + 0.03, z - 0.012)], [0.012, 0.017, 0.012], 8, 5, 6)


def cinto(c, y=0.68, rx=0.36, k=0.84):
    tor(c, (0, 0, 0), [(rx - 0.03, y - 0.05, 5), (rx + 0.03, y - 0.05, 5), (rx + 0.02, y + 0.05, 5), (rx - 0.04, y + 0.05, 5)], 14, sz=k)
    bloco(c, (0, y, rx * k + 0.03), (0.13, 0.11, 0.04), 6, borda=0.015)


def moradores():
    pele, preto, branco, rosa = '#f6c9a0', '#160f20', '#ffffff', '#f58a7a'
    PAL['gen_moinho'] = [pele, '#d8683a', '#a5472a', '#fff1d8', '#7a4a2a', '#6a4630', '#f2bb3e', '#5a3a28', preto, branco, rosa, '#b9c0d4', '#6b7088', '#9a6a3a', '#ffe98a', '#efcf74']
    PAL['gen_forja'] = ['#e5ae82', '#4a68a8', '#31477c', '#8a5a34', '#c4552a', '#5a4030', '#f2bb3e', '#33283a', preto, branco, '#e88268', '#b9c0d4', '#6b7088', '#9a6a3a', '#ffe98a', '#d8433a']
    PAL['gen_arqueiros'] = [pele, '#3a8a4a', '#235c34', '#7cc46a', '#8a5a2a', '#7a5030', '#f2bb3e', '#5a3a28', preto, branco, rosa, '#dfe6f4', '#6b7088', '#a8703a', '#ffe98a', '#e8433e']
    # camponesa do moinho: chapéu de palha, tranças, avental e um feixe de trigo
    c, r = base('gen_moinho', maos=((0.5, 0.74, 0.18), (0.54, 0.78, 0.3)))
    boca(r)
    tor(c, (0, 1.72, -0.02), [(0.3, -0.02, 15), (0.66, -0.07, 15), (0.68, -0.03, 15), (0.37, 0.04, 1), (0.36, 0.13, 15), (0.31, 0.28, 15), (0.17, 0.35, 15), (0, 0.36, 15)], 18, rx=-8)
    bola(c, (0, 1.55, -0.07), (0.425, 0.33, 0.36), 4, seg=13, aneis=8)
    for s in (-1, 1):
        for i in range(3):
            bola(c, (s * (0.42 + 0.02 * i), 1.32 - i * 0.13, 0.07 + 0.02 * i), (0.085 - 0.01 * i, 0.085, 0.08), 4, seg=7, aneis=5)
        bola(c, (s * 0.47, 0.98, 0.12), (0.05, 0.04, 0.05), 1, seg=6, aneis=4)
    prisma(c, [(-0.2, 0.36), (0.2, 0.36), (0.23, 0.42), (0.17, 0.98), (-0.17, 0.98), (-0.23, 0.42)], 0.06, 3, 0.47, 0.02, rot=(-13, 0, 0))
    cinto(c, 0.7, 0.355)
    for i in range(5):
        x = 0.42 + i * 0.07
        tubo(c, [(0.56 + (i - 2) * 0.02, 0.5, 0.36), (x + 0.02, 0.9, 0.38), (x - 0.02 + (i - 2) * 0.05, 1.08, 0.38)], [0.022, 0.022, 0.018], 6, 4, 3)
        bola(c, (x - 0.02 + (i - 2) * 0.055, 1.18, 0.38), (0.045, 0.11, 0.045), 6, (0, 0, -(i - 2) * 14), 6, 5)
    # ferreiro: faixa na cabeça, barba ruiva, avental de couro e martelo
    c, r = base('gen_forja', maos=((0.52, 0.72, 0.2), (0.56, 0.9, 0.3)), larg=1.14)
    bola(c, (0, 1.32, 0.09), (0.36, 0.27, 0.31), 4, seg=13, aneis=8)
    bola(c, (0, 1.16, 0.17), (0.2, 0.2, 0.18), 4, seg=9, aneis=6)
    for s in (-1, 1):
        bola(c, (s * 0.1, 1.385, 0.38), (0.115, 0.05, 0.05), 4, (0, 0, -s * 14), 7, 5)
        bola(r, (s * 0.15, 1.625, 0.33), (0.075, 0.024, 0.03), 4, (0, s * 20, -s * 12), 7, 4)
    tor(c, (0, 1.65, 0), [(0.36, -0.03, 15), (0.405, -0.02, 15), (0.385, 0.08, 15), (0.33, 0.1, 4), (0.24, 0.2, 4), (0, 0.255, 4)], 15, sz=0.93)
    for k in (-25, 20):
        pena(c, (0.36, 1.7, -0.18), 0.27, 0.05, 15, (20, 0, 40 + k), 0.03, 6, 5)
    prisma(c, [(-0.26, 0.24), (0.26, 0.24), (0.29, 0.34), (0.2, 1.0), (-0.2, 1.0), (-0.29, 0.34)], 0.06, 3, 0.52, 0.02, rot=(-14, 0, 0))
    cinto(c, 0.68, 0.41)
    tubo(c, [(0.57, 0.62, 0.36), (0.56, 1.32, 0.36)], [0.045, 0.045], 13, 6, 3)
    bloco(c, (0.56, 1.36, 0.36), (0.42, 0.25, 0.25), 11, (0, 0, 0), 0.04, 9)
    # arqueiro: capuz com pena, aljava e arco
    c, r = base('gen_arqueiros', maos=((0.5, 0.72, 0.18), (0.56, 0.94, 0.3)))
    boca(r)
    for x in (-0.16, 0.0, 0.17):
        bola(c, (x, 1.77 - abs(x) * 0.4, 0.27), (0.13, 0.09, 0.1), 4, (0, 0, -x * 160), 8, 5)
    tor(c, (0, 1.5, -0.17), [(0.4, -0.33, 1), (0.475, -0.2, 1), (0.485, 0.05, 1), (0.44, 0.29, 1), (0.27, 0.47, 1), (0.12, 0.66, 2), (0, 0.8, 2)], 16, rx=-7)
    tubo(c, [(math.sin(a) * 0.42, 1.5 + math.cos(a) * 0.42, 0.13 - 0.03 * math.cos(a)) for a in (i / 16 * TAU for i in range(16))], [0.062], 2, 6, fechado=True)
    tor(c, (0, 1.1, 0), [(0.36, -0.12, 2), (0.44, -0.12, 2), (0.36, 0.02, 2), (0.2, 0.12, 2)], 14, sz=0.85)
    pena(c, (0.3, 1.78, 0.02), 0.5, 0.075, 15, (-30, 0, 150), 0.03, 7, 6)
    cinto(c, 0.68, 0.36)
    cone(c, (-0.16, 1.0, -0.36), 0.12, 0.14, 0.62, 5, (0, 0, 16), 8, 0.02)
    for i in range(3):
        cone(c, (-0.3 + i * 0.075, 1.42, -0.37), 0.045, 0.02, 0.2, 9 if i % 2 else 15, (0, 0, 16), 5)
    tubo(c, [(0.62, 0.3, 0.3), (0.7, 0.55, 0.48), (0.62, 0.94, 0.4), (0.7, 1.33, 0.48), (0.62, 1.6, 0.3)], [0.022, 0.04, 0.05, 0.04, 0.022], 13, 6, 12)
    tubo(c, [(0.62, 0.3, 0.3), (0.62, 1.6, 0.3)], [0.012, 0.012], 9, 4, 2)


REINOS = {'rubro': ('#d23c4a', '#8f2032', '#ff8a7a'), 'azul': ('#3a78d8', '#234c9c', '#8cc6ff'), 'elfica': ('#3fa86a', '#24704a', '#a8e08a')}


def embaixadores():
    pele, preto, branco, rosa = '#f6c9a0', '#160f20', '#ffffff', '#f58a7a'
    cab = {'rubro': '#5a3220', 'azul': '#f0ecf4', 'elfica': '#f4d27a'}
    for id_, (a, b, k) in REINOS.items():
        n = 'emb_' + id_
        PAL[n] = [pele, a, b, k, cab[id_], '#6a4630', '#f2bb3e', '#4a2e2a', preto, branco, rosa, '#dfe6f4', '#6b7088', '#8a5a32', '#7ff0ff' if id_ != 'rubro' else '#ffd84a', '#fff1d8']
        c, r = base(n, robe=True, maos=((0.46, 0.8, 0.3), (0.58, 0.9, 0.24)), orelha=0.2 if id_ == 'elfica' else 0)
        prisma(c, [(-0.13, 0.1), (0.13, 0.1), (0.1, 0.55), (0.12, 1.0), (-0.12, 1.0), (-0.1, 0.55)], 0.06, 3, 0.4, 0.02, rot=(-13, 0, 0))
        cinto(c, 0.7, 0.375, 0.9)
        # gola e capa
        tor(c, (0, 1.1, -0.02), [(0.33, -0.13, 15), (0.43, -0.12, 15), (0.37, 0.02, 15), (0.2, 0.1, 15)], 14, sz=0.86)
        prisma(c, volta([(-0.28, 1.05), (-0.42, 0.5), (-0.52, 0.06), (0, 0.02), (0.52, 0.06), (0.42, 0.5), (0.28, 1.05)], 2)[::1], 0.07, 2, -0.5, 0, rot=(11, 0, 0))
        # cajado do reino
        tubo(c, [(0.62, 0.04, 0.32), (0.6, 1.0, 0.32), (0.62, 1.88, 0.32)], [0.04, 0.038, 0.042], 13, 6, 6)
        if id_ == 'elfica':
            for s in (-1, 1):
                tubo(c, [(0.62, 1.84, 0.32), (0.62 + s * 0.17, 1.98, 0.32), (0.62 + s * 0.1, 2.2, 0.32)], [0.045, 0.035, 0.01], 13, 5, 6)
        else:
            tor(c, (0.62, 1.88, 0.32), [(0.05, 0, 6), (0.13, 0.05, 6), (0.13, 0.1, 6), (0.05, 0.13, 6), (0, 0.13, 6)], 8)
        cone(c, (0.62, 2.1, 0.32), 0.1, 0, 0.17, 14, lados=6)
        cone(c, (0.62, 1.96, 0.32), 0.0, 0.1, 0.11, 14, lados=6)
        # pergaminho na outra mão
        cone(c, (-0.47, 0.79, 0.42), 0.065, 0.065, 0.42, 15, (0, 25, 90), 8)
        cone(c, (-0.47, 0.79, 0.42), 0.072, 0.072, 0.09, 1, (0, 25, 90), 8)
        # cabelo e coroa
        bola(c, (0, 1.57, -0.07), (0.44, 0.38, 0.37), 4, seg=14, aneis=9)
        if id_ == 'rubro':
            boca(r, 1.33, 0.05)
            for s in (-1, 1):
                tubo(c, [(s * 0.02, 1.385, 0.375), (s * 0.13, 1.35, 0.37), (s * 0.23, 1.42, 0.32)], [0.04, 0.045, 0.008], 4, 6, 6)
        elif id_ == 'azul':
            bola(c, (0, 1.24, 0.23), (0.23, 0.24, 0.17), 4, seg=11, aneis=7)
            cone(c, (0, 0.98, 0.32), 0.0, 0.16, 0.34, 4, (-6, 0, 0), 9)
            for s in (-1, 1):
                bola(c, (s * 0.1, 1.375, 0.385), (0.115, 0.045, 0.045), 4, (0, 0, -s * 16), 7, 5)
                bola(r, (s * 0.15, 1.63, 0.33), (0.075, 0.026, 0.03), 4, (0, s * 20, -s * 10), 7, 4)
        else:
            boca(r)
            for s in (-1, 1):
                tubo(c, [(s * 0.36, 1.66, 0.12), (s * 0.44, 1.3, 0.14), (s * 0.37, 0.92, 0.22)], [0.1, 0.1, 0.02], 4, 7, 7)
        if id_ == 'elfica':
            tubo(c, [(math.sin(a_) * 0.425, 1.7 + 0.05 * math.cos(a_), math.cos(a_) * 0.385) for a_ in (i / 14 * TAU for i in range(14))], [0.028], 6, 5, fechado=True)
            for s, g in ((0, 0), (-1, 34), (1, -34)):
                pena(c, (s * 0.12, 1.73, 0.37 - abs(s) * 0.03), 0.27 if s == 0 else 0.22, 0.062, 1, (0, 0, 180 + g), 0.03, 7, 6)
            bola(c, (0, 1.74, 0.42), (0.045, 0.055, 0.03), 14, seg=6, aneis=5)
        else:
            tor(c, (0, 1.82, -0.02), [(0.24, -0.02, 2), (0.34, -0.03, 6), (0.365, 0.03, 6), (0.35, 0.12, 6), (0.3, 0.12, 1), (0.2, 0.21, 1), (0, 0.24, 1)], 15)
            for i in range(5):
                a_ = i / 5 * TAU
                cone(c, (math.sin(a_) * 0.34, 2.02, math.cos(a_) * 0.34 - 0.02), 0.095, 0, 0.23, 6, lados=6)
                bola(c, (math.sin(a_) * 0.34, 2.15, math.cos(a_) * 0.34 - 0.02), (0.042, 0.042, 0.042), 9, seg=6, aneis=4)
            bola(c, (0, 1.89, 0.345), (0.055, 0.05, 0.03), 1, seg=7, aneis=5)


def armadura(c, escudo=True):
    """Peito, ombros, cinto e elmo com a fresta dos olhos."""
    tor(c, (0, 0, 0), [(0.3, 0.7, 12), (0.385, 0.72, 11), (0.4, 0.92, 11), (0.3, 1.1, 11), (0.1, 1.17, 11), (0, 1.17, 11)], 14, sz=0.9)
    for s in (-1, 1):
        bola(c, (s * 0.38, 1.06, 0), (0.19, 0.15, 0.18), 11, (0, 0, -s * 20), 9, 6)
    tor(c, (0, 1.42, 0), [(0.33, -0.24, 12), (0.42, -0.22, 11), (0.445, 0.02, 11), (0.43, 0.22, 11), (0.3, 0.39, 11), (0, 0.47, 11)], 16, sz=0.96)
    bloco(c, (0, 1.5, 0.36), (0.6, 0.17, 0.16), 8, borda=0.03)
    bloco(c, (0, 1.62, 0.395), (0.68, 0.075, 0.13), 6, borda=0.02)
    prisma(c, [(-0.045, 1.2), (0.045, 1.2), (0.06, 1.44), (-0.06, 1.44)], 0.08, 6, 0.42, 0.015)


def guardas():
    for id_, (a, b, k) in REINOS.items():
        n = 'gua_' + id_
        PAL[n] = ['#f6c9a0', a, b, k, '#5a3220', '#5a4338', '#f2bb3e', '#565c74', '#160f20', '#ffffff', '#ffffff', '#c3c9dc', '#7a8098', '#8a5a32', '#ffffff', '#fff1d8']
        c, r = parte(n), parte(n + '_rosto')
        for s in (-1, 1):
            tubo(c, [(s * 0.18, 0.5, 0), (s * 0.19, 0.16, 0)], [0.15, 0.135], 12, 7, 3)
            bola(c, (s * 0.2, 0.1, 0.07), (0.16, 0.12, 0.22), 7, seg=9, aneis=6)
        tor(c, (0, 0, 0), [(0.38, 0.32, 2), (0.45, 0.3, 6), (0.44, 0.37, 1), (0.37, 0.74, 1), (0, 0.8, 1)], 14, sz=0.88)
        armadura(c)
        cinto(c, 0.7, 0.385, 0.9)
        for s, m in ((-1, (-0.52, 0.82, 0.26)), (1, (0.6, 0.86, 0.24))):
            tubo(c, [(s * 0.36, 1.0, 0), (m[0] + s * 0.03, 0.92, 0.06), m], [0.12, 0.12, 0.11], 1, 8, 6)
            bola(c, Vector(m) + Vector((0, 0, 0.04)), (0.105, 0.105, 0.105), 12, seg=8, aneis=6)
        for s in (-1, 1):
            bola(r, (s * 0.13, 1.5, 0.44), (0.045, 0.058, 0.02), 9, seg=8, aneis=5)
        # penacho
        if id_ == 'elfica':
            for s in (-1, 1):
                for i in range(3):
                    pena(c, (s * 0.41, 1.6 - i * 0.07, -0.02), 0.42 - i * 0.09, 0.075, 3 if i == 0 else 1, (0, 0, s * (145 - i * 18)), 0.035, 7, 6)
        else:
            for i in range(4):
                bola(c, (0, 1.95 + 0.09 * math.sin(i * 0.9 + 0.5), 0.14 - i * 0.16), (0.075, 0.15 - 0.012 * i, 0.12), 1 if i % 2 == 0 else 3, (-i * 16, 0, 0), 8, 6)
        # lança
        tubo(c, [(0.62, 0.02, 0.32), (0.62, 2.35, 0.32)], [0.038, 0.038], 13, 6, 3)
        cone(c, (0.62, 2.38, 0.32), 0.06, 0.075, 0.1, 6, lados=7)
        prisma(c, [(0.62, 2.42), (0.74, 2.58), (0.62, 2.92), (0.5, 2.58)], 0.07, 11, 0.32, 0.025, 9)
        prisma(c, [(0.65, 2.3), (0.65, 1.95), (0.95, 2.03), (0.86, 2.13), (0.98, 2.24)], 0.03, 1, 0.32, 0)
        # escudo do reino
        e = volta([(0, 0.42), (0.3, 0.36), (0.31, 0.0), (0, -0.4), (-0.31, 0.0), (-0.3, 0.36)], 3)
        for q, z, cor, esp in ((1.0, 0.42, 6, 0.09), (0.82, 0.44, 1, 0.1)):
            prisma(c, [(x * q - 0.46, y * q + 0.72) for x, y in e], esp, cor, z, 0.02)
        s_ = {'rubro': [(math.sin(i / 10 * TAU) * (0.16 if i % 2 == 0 else 0.07), math.cos(i / 10 * TAU) * (0.16 if i % 2 == 0 else 0.07)) for i in range(10)][::-1],
              'azul': [(-0.15, 0.1), (-0.15, -0.02), (0, -0.14), (0.15, -0.02), (0.15, 0.1), (0, -0.02)],
              'elfica': volta([(0, 0.17), (-0.1, 0.02), (0, -0.16), (0.1, 0.02)], 3)}[id_]
        prisma(r, [(x - 0.46, y + 0.73) for x, y in s_], 0.03, 9 if id_ != 'rubro' else 6, 0.495, 0)


# ---------- Cavaleiro: gente + cavalo 16 pelo · 17 crina · 18 focinho · 19 casco · 20 pano claro ----------
def cavaleiro():
    a, b, k = REINOS['rubro']
    PAL['cvl'] = ['#f6c9a0', a, b, k, '#5a3220', '#6a4630', '#f2bb3e', '#565c74', '#160f20', '#ffffff', '#ff9d9d', '#c3c9dc', '#7a8098', '#8a5a32', '#ffffff', '#fff1d8', '#f4ece0', '#c9843e', '#ffd3bd', '#4a3a40', '#ffd84a']
    c, r = parte('cvl'), parte('cvl_rosto')
    # cavalo a galope
    tubo(c, [(0, 1.5, 0.95), (0, 1.42, 0.35), (0, 1.42, -0.4), (0, 1.52, -0.9)], [0.4, 0.52, 0.5, 0.42], 16, 12, 9)
    bola(c, (0, 1.5, 0.85), (0.46, 0.5, 0.42), 16, seg=12, aneis=8)
    bola(c, (0, 1.55, -0.82), (0.47, 0.48, 0.45), 16, seg=12, aneis=8)
    tubo(c, [(0, 1.65, 0.95), (0, 2.1, 1.25), (0, 2.48, 1.42)], [0.38, 0.29, 0.25], 16, 10, 7)
    bola(c, (0, 2.55, 1.55), (0.3, 0.31, 0.36), 16, (15, 0, 0), 12, 8)
    bola(c, (0, 2.38, 1.93), (0.23, 0.22, 0.28), 18, (20, 0, 0), 11, 7)
    for s in (-1, 1):
        cone(c, (s * 0.16, 2.9, 1.42), 0.09, 0, 0.27, 16, (-10, 0, -s * 14), 7)
        bola(r, (s * 0.275, 2.6, 1.68), (0.035, 0.085, 0.062), 8, (0, 0, 0), 8, 6)
        bola(r, (s * 0.3, 2.635, 1.7), (0.014, 0.024, 0.02), 9, seg=6, aneis=4)
        bola(r, (s * 0.12, 2.42, 2.19), (0.032, 0.042, 0.02), 8, seg=6, aneis=4)
        tubo(c, [(s * 0.29, 2.5, 1.82), (s * 0.31, 2.36, 1.5), (s * 0.36, 2.2, 0.9), (s * 0.3, 2.25, 0.45)], [0.026, 0.026, 0.026, 0.026], 5, 5, 8)
        # pernas: as da frente esticadas, as de trás empurrando
        j = 0.12 * s
        tubo(c, [(s * 0.3, 1.35, 0.95), (s * 0.32, 1.05, 1.45 + j), (s * 0.31, 0.7, 1.55 + j)], [0.24, 0.16, 0.12], 16, 8, 7)
        cone(c, (s * 0.31, 0.58, 1.57 + j), 0.15, 0.12, 0.2, 19, (-12, 0, 0), 8, 0.02)
        tubo(c, [(s * 0.3, 1.45, -0.9), (s * 0.33, 0.98, -1.05 - j), (s * 0.31, 0.72, -1.55 - j)], [0.28, 0.17, 0.12], 16, 8, 7)
        cone(c, (s * 0.31, 0.62, -1.67 - j), 0.15, 0.12, 0.2, 19, (50, 0, 0), 8, 0.02)
    tubo(c, [(0, 2.42, 1.98 - 0.36 + 0.12), (0, 2.42, 1.75)], [0.265, 0.265], 5, 10, 2)
    for i in range(6):  # crina
        t = i / 5
        bola(c, (0, 2.92 - 0.95 * t, 1.42 - 0.62 * t), (0.095, 0.2, 0.17), 17, (35, 0, 0), 8, 6)
    bola(c, (0, 2.84, 1.66), (0.08, 0.12, 0.15), 17, (60, 0, 0), 7, 5)
    tubo(c, [(0, 1.8, -1.15), (0, 2.02, -1.5), (0, 1.75, -1.95), (0, 1.35, -2.2)], [0.1, 0.17, 0.17, 0.01], 17, 8, 9)
    # manta do reino e sela
    tor(c, (0, 1.42, -0.22), [(0.53, -0.62, 6), (0.56, -0.62, 6), (0.56, -0.5, 1), (0.545, 0.5, 6), (0.545, 0.62, 6), (0.52, 0.62, 6)], 18, rx=90)
    c[:] = [t for t in c if not (t[1] in (1 + 128, 6 + 128) and sum(v[1] for v in t[0]) / 3 < 1.02 and abs(sum(v[2] for v in t[0]) / 3) < 0.95)]
    bola(c, (0, 1.98, -0.2), (0.34, 0.13, 0.42), 5, seg=10, aneis=6)
    # cavaleiro sentado
    t, tr = [], []
    tor(t, (0, 0, 0), [(0.3, 0.42, 2), (0.42, 0.42, 6), (0.41, 0.48, 1), (0.37, 0.74, 1), (0, 0.8, 1)], 14, sz=0.88)
    armadura(t)
    cinto(t, 0.7, 0.385, 0.9)
    for s in (-1, 1):
        tubo(t, [(s * 0.24, 0.52, 0.05), (s * 0.55, 0.36, 0.26), (s * 0.58, -0.08, 0.16)], [0.17, 0.15, 0.13], 12, 8, 6)
        bola(t, (s * 0.58, -0.16, 0.24), (0.13, 0.11, 0.21), 7, seg=8, aneis=5)
        bola(tr, (s * 0.13, 1.5, 0.44), (0.045, 0.058, 0.02), 9, seg=8, aneis=5)
    tubo(t, [(-0.36, 1.0, 0), (-0.48, 0.82, 0.2), (-0.26, 0.76, 0.46)], [0.12, 0.12, 0.1], 1, 8, 6)
    bola(t, (-0.24, 0.76, 0.5), (0.1, 0.1, 0.1), 12, seg=8, aneis=6)
    tubo(t, [(0.36, 1.0, 0), (0.58, 0.84, 0.05), (0.58, 0.8, 0.34)], [0.12, 0.12, 0.11], 1, 8, 6)
    bola(t, (0.58, 0.8, 0.4), (0.12, 0.12, 0.12), 12, seg=8, aneis=6)
    for i in range(5):
        bola(t, (0, 1.95 + 0.1 * math.sin(i * 0.8 + 0.5), 0.12 - i * 0.17), (0.085, 0.16 - 0.012 * i, 0.13), 1 if i % 2 == 0 else 3, (-i * 16, 0, 0), 8, 6)
    prisma(t, volta([(-0.28, 1.05), (-0.42, 0.7), (-0.5, 0.3), (0, 0.22), (0.5, 0.3), (0.42, 0.7), (0.28, 1.05)], 2), 0.07, 2, -0.02, 0, rot=(38, 0, 0))
    # lança listrada
    for i in range(7):
        z0 = -1.0 + i * 0.52
        cone(t, (0.6, 0.79 + (z0 + 0.26) * 0.05, z0 + 0.26), 0.085 - i * 0.007, 0.08 - i * 0.007, 0.53, 1 if i % 2 else 15, (87, 0, 0), 8)
    cone(t, (0.6, 0.84, 0.72), 0.2, 0.09, 0.2, 6, (87, 0, 0), 10)
    cone(t, (0.6, 0.95, 2.9), 0.085, 0, 0.45, 11, (87, 0, 0), 8)
    poe(c, t, (0, 1.6, -0.15))
    poe(r, tr, (0, 1.6, -0.15))


# ---------- Boneco de neve: 0 neve · 1 neve sombra · 2 carvão · 3 cenoura · 4 cachecol · 5 cachecol claro · 6 chapéu · 7 fita · 8 galho · 9 branco · 10 bochecha · 11 azevinho ----------
def neve():
    PAL['nev'] = ['#f7fbff', '#cfe0f7', '#1c1a2a', '#ff8a2a', '#e0404a', '#ffd9a0', '#34305a', '#7fe3d4', '#6a4a30', '#ffffff', '#ffb0b8', '#3fa85a']
    c, r = parte('nev'), parte('nev_rosto')

    def torta(x, y, z):  # bola de neve feita à mão, um pouco achatada embaixo
        k = 1 + 0.022 * math.sin(5 * math.atan2(z, x) + 3 * y)
        return x * k, max(y, -0.82), z * k
    bola(c, (0, 0.92, 0), (1.2, 1.1, 1.15), 0, seg=22, aneis=14, forma=torta)
    bola(c, (0, 2.42, 0), (0.86, 0.8, 0.82), 0, seg=20, aneis=13, forma=torta)
    bola(c, (0, 3.62, 0.02), (0.68, 0.62, 0.64), 0, seg=20, aneis=13)
    for i in range(9):  # neve amontoada no pé
        a = i / 9 * TAU
        bola(c, (math.sin(a) * 1.0, 0.1, math.cos(a) * 0.98), (0.42 + 0.08 * (i % 3), 0.24, 0.4), 1 if i % 3 == 0 else 0, seg=9, aneis=6)
    for s in (-1, 1):
        bola(r, (s * 0.23, 3.74, 0.6), (0.085, 0.125, 0.05), 2, (0, s * 20, 0), 10, 7)
        bola(r, (s * 0.23 - 0.025, 3.79, 0.645), (0.03, 0.04, 0.02), 9, seg=6, aneis=4)
        bola(r, (s * 0.4, 3.52, 0.505), (0.1, 0.06, 0.03), 10, (0, s * 38, 0), 8, 5)
        tubo(c, [(s * 0.7, 2.62, 0), (s * 1.2, 2.9, 0.08), (s * 1.72, 3.42, 0.05)], [0.085, 0.07, 0.045], 8, 6, 7)
        for q in ((s * 1.98, 3.5, 0.08), (s * 1.6, 3.78, 0.02)):
            tubo(c, [(s * 1.5, 3.18, 0.06), q], [0.05, 0.025], 8, 5, 3)
        bola(c, (s * 1.72, 3.4, 0.05), (0.17, 0.17, 0.15), 4, seg=9, aneis=6)  # luva
        bola(c, (s * 1.6, 3.52, 0.12), (0.06, 0.09, 0.06), 4, (0, 0, s * 40), 6, 5)
        tubo(c, [(s * 1.55, 3.22, 0.05), (s * 1.62, 3.3, 0.05)], [0.13, 0.13], 5, 8, 2)
    for i in range(7):
        a = math.radians(-54 + i * 18)
        bola(r, (math.sin(a) * 0.34, 3.5 - 0.17 * math.cos(a), 0.55 + 0.05 * math.cos(a)), (0.036, 0.036, 0.03), 2, seg=7, aneis=5)
    tubo(c, [(0, 3.62, 0.55), (0, 3.63, 0.95), (0.03, 3.58, 1.34)], [0.13, 0.09, 0.01], 3, 9, 7)
    for y, z in ((2.72, 0.76), (2.4, 0.82), (2.08, 0.76)):
        bola(c, (0, y, z), (0.095, 0.095, 0.06), 2, seg=9, aneis=6)
    # cachecol listrado
    n = 20
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU
        g = lambda t: (math.sin(t) * 0.66, 3.1 + 0.05 * math.cos(t * 2), math.cos(t) * 0.64)
        tubo(c, [g(a), g((a + b) / 2), g(b)], [0.17], 5 if i % 4 == 0 else 4, 8, 2)
    for i in range(5):
        bloco(c, (0.36 + 0.02 * i, 2.92 - i * 0.17, 0.79 + 0.012 * i), (0.3, 0.18, 0.11), 5 if i % 2 else 4, (4, 12, 8), 0.03)
    for i in range(4):
        cone(c, (0.33 + 0.075 * i, 2.02, 0.84), 0.0, 0.03, 0.15, 5, (4, 0, 0), 5)
    # cartola torta com azevinho
    tor(c, (0.03, 4.1, -0.02), [(0.4, -0.04, 6), (0.78, -0.02, 6), (0.8, 0.04, 6), (0.49, 0.08, 7), (0.485, 0.26, 6), (0.52, 0.8, 6), (0.49, 0.85, 6), (0, 0.87, 6)], 18, rz=-9, rx=-5)
    for s in (-1, 1):
        pena(c, (0.12, 4.28, 0.48), 0.24, 0.07, 11, (0, 0, 90 * s + 12), 0.03, 7, 5)
        bola(c, (0.12 + s * 0.05, 4.29, 0.52), (0.055, 0.055, 0.05), 4, seg=7, aneis=5)
    bola(c, (0.13, 4.99, -0.06), (0.36, 0.09, 0.34), 0, (-5, 0, -9), 12, 6)  # neve em cima


# ---------- Coelho de chocolate: 0 chocolate · 1 claro · 2 brilho · 3 rosa · 4 rosa claro · 5 preto · 6 branco · 7 ouro ----------
def coelho():
    PAL['coe'] = ['#7d4727', '#b57848', '#a8683c', '#ff7ab0', '#ffc0dc', '#1a0f0a', '#ffffff', '#ffd23a', '#ff9d9d']
    c, r = parte('coe'), parte('coe_rosto')
    bola(c, (0, 1.75, 0), (1.5, 1.72, 1.36), 0, seg=22, aneis=15, forma=lambda x, y, z: (x * (1 - 0.16 * y), max(y, -0.93), z * (1 - 0.14 * y)))
    bola(c, (0, 1.6, 0.58), (1.0, 1.2, 0.92), 1, seg=18, aneis=12)
    bola(c, (0, 4.05, 0.12), (1.28, 1.13, 1.1), 0, seg=22, aneis=14, forma=lambda x, y, z: (x * (1 - 0.1 * y), y, z))
    bola(c, (0, 1.0, -1.3), (0.5, 0.5, 0.45), 1, seg=11, aneis=8)
    for s in (-1, 1):
        # orelhas: uma em pé, a outra dobrada
        if s < 0:
            e = [(-0.5, 4.8, 0), (-0.72, 5.8, -0.05), (-0.78, 7.0, 0.0)]
        else:
            e = [(0.5, 4.8, 0), (0.75, 5.8, -0.05), (1.12, 6.45, 0.1), (1.72, 6.12, 0.32)]
        tubo(c, e, [0.3, 0.5, 0.42, 0.03] if s < 0 else [0.3, 0.5, 0.46, 0.05], 0, 11, 11)
        tubo(c, [(x, y, z + 0.2) for x, y, z in e], [0.1, 0.32, 0.27, 0.01] if s < 0 else [0.1, 0.32, 0.3, 0.02], 3, 9, 11)
        olho(r, (s * 0.48, 4.22, 1.1), 0.28, s * 20, 6, 5, 6, 1.25)
        tubo(c, [(s * 0.28, 4.68, 1.02), (s * 0.5, 4.76, 0.99), (s * 0.7, 4.66, 0.86)], [0.04, 0.06, 0.03], 1, 6, 6)
        bola(c, (s * 0.27, 3.72, 1.04), (0.38, 0.29, 0.3), 1, seg=12, aneis=8)
        bola(r, (s * 0.82, 3.72, 0.92), (0.2, 0.12, 0.06), 8, (0, s * 42, 0), 9, 5)
        # braços segurando um ovo, pés grandes
        tubo(c, [(s * 1.12, 2.55, 0.35), (s * 1.42, 1.95, 0.85), (s * 0.72, 1.72, 1.45)], [0.4, 0.38, 0.32], 0, 10, 9)
        bola(c, (s * 0.98, 0.38, 1.05), (0.52, 0.42, 0.88), 0, (0, s * 12, 0), 13, 9)
        bola(c, (s * 1.05, 0.44, 1.83), (0.3, 0.27, 0.13), 3, (-8, s * 12, 0), 10, 6)
        for k in (-1, 0, 1):
            bola(c, (s * 1.08 + k * 0.23, 0.77 - 0.05 * abs(k), 1.72), (0.1, 0.1, 0.09), 4, seg=7, aneis=5)
        # laço
        prisma(c, volta([(0.05, 0), (0.62, 0.42), (0.86, 0.3), (0.86, -0.3), (0.62, -0.42)] if s > 0 else [(-0.05, 0), (-0.62, -0.42), (-0.86, -0.3), (-0.86, 0.3), (-0.62, 0.42)], 3), 0.26, 3, 0, 0.05, 4)
        k0 = len(c)
    # sobe o laço (feito na origem) para o pescoço
    laco = [t for t in c if max(abs(v[2]) for v in t[0]) < 0.14 and max(abs(v[1]) for v in t[0]) < 0.5 and max(abs(v[0]) for v in t[0]) < 0.95 and (t[1] & 127) in (3, 4)]
    c[:] = [t for t in c if not any(t is q for q in laco)]
    poe(c, laco, (0, 2.95, 1.28))
    bola(c, (0, 2.95, 1.36), (0.23, 0.23, 0.19), 7, seg=10, aneis=7)
    bola(c, (0, 3.9, 1.32), (0.17, 0.12, 0.11), 3, seg=10, aneis=6)
    tubo(r, [(-0.22, 3.55, 1.31), (-0.08, 3.5, 1.35), (0, 3.62, 1.36), (0.08, 3.5, 1.35), (0.22, 3.55, 1.31)], [0.03, 0.035, 0.03, 0.035, 0.03], 5, 5, 12)
    for s in (-1, 1):
        bloco(c, (s * 0.085, 3.4, 1.27), (0.16, 0.24, 0.1), 6, borda=0.025)
    bola(r, (-0.62, 4.9, 0.72), (0.16, 0.09, 0.04), 2, (-45, -30, 25), 8, 5)


# ---------- Balões: gomos 0 a 5 · 6 vime · 7 vime claro · 8 corda · 9 saia · 10 saia clara · 11 saco · 12 ouro ----------
PERFIL_B = [(0.17, -1.02), (0.34, -0.82), (0.6, -0.52), (0.85, -0.14), (0.985, 0.24), (0.96, 0.58), (0.78, 0.88), (0.46, 1.07), (0.0, 1.13)]


def envelope(p, k=1.0, gomos=12, sub=2):
    """Balão de gomos estufados: cada gomo tem a sua cor e um vinco entre um e outro."""
    linhas = [(q.x, q.y) for q in curva([(r, y, 0) for r, y in PERFIL_B], 12)]
    linhas[-1] = (0, linhas[-1][1])

    def pt(i, a, u):
        r, y = linhas[i]
        return Vector((math.sin(a), 0, math.cos(a))) * (max(0, r) * k * (0.93 + 0.085 * math.sin(math.pi * u))) + Vector((0, y * k, 0))
    for g in range(gomos):
        for s in range(sub):
            u, v = s / sub, (s + 1) / sub
            a, b = (g + u) / gomos * TAU, (g + v) / gomos * TAU
            for i in range(len(linhas) - 1):
                A, B, C, D = pt(i, a, u), pt(i, b, v), pt(i + 1, b, v), pt(i + 1, a, u)
                cor = (12 if i == 5 else g % 6) + 128
                p.append(([A, B, C], cor))
                if linhas[i + 1][0] > 1e-3:
                    p.append(([A, C, D], cor))


def cesto(p, y, w, h, e, aro=True):
    """Cesto de vime trançado, com cordas até a saia do balão."""
    for j in range(4):
        for i in range(4):
            a = i * 90
            s = math.radians(a)
            bloco(p, (math.sin(s) * w * 0.5, y + (j + 0.5) * h / 4, math.cos(s) * w * 0.5), (w * 1.04, h / 4 * 1.05, w * 0.12), 6 if (i + j) % 2 else 7, (0, a, 0), 0.025 * w)
    bloco(p, (0, y + 0.03, 0), (w * 0.95, 0.06 * w, w * 0.95), 6, borda=0)
    q = w * 0.53
    tubo(p, [(-q, y + h, -q), (0, y + h, -q * 1.04), (q, y + h, -q), (q * 1.04, y + h, 0), (q, y + h, q), (0, y + h, q * 1.04), (-q, y + h, q), (-q * 1.04, y + h, 0)], [0.085 * w], 11, 6, fechado=True)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tubo(p, [(sx * q * 0.95, y + h, sz * q * 0.95), (sx * e * 0.72, -e * 5.6, sz * e * 0.72)], [0.028 * w], 8, 5, 1)
        bola(p, (sx * w * 0.62, y + h * 0.55, 0), (w * 0.12, h * 0.24, w * 0.12), 11, seg=7, aneis=6)


def baloes():
    escuro = ['#a8713a', '#d9a35a', '#6a4630', '#fff1d8', '#ffffff', '#8a5a32', '#f2bb3e']
    for i, (a, b) in enumerate((('#e8453c', '#fff1d8'), ('#3a78dc', '#ffe08a'), ('#f2a43a', '#fff6e0'), ('#7a5ac8', '#ffb0d8'))):
        PAL['bal_%d' % i] = [a, b] * 3 + [*escuro[:3], a, *escuro[4:]]
    PAL['bal_sorte'] = ['#ff5a6a', '#ff9a3a', '#ffd94a', '#5fd070', '#4aa8ff', '#a066f0', '#a8713a', '#d9a35a', '#6a4630', '#ff7ab0', '#ffffff', '#8a5a32', '#ffd23a']
    c = parte('bal')
    envelope(c)
    # saia e coroa
    tor(c, (0, 0, 0), [(0.13, -1.16, 9), (0.2, -1.16, 9), (0.17, -1.0, 9), (0.1, -0.98, 9)], 12)
    bola(c, (0, 1.14, 0), (0.1, 0.07, 0.1), 12, seg=8, aneis=5)
    cesto(c, -1.95, 0.46, 0.34, 0.2)
    # presente do Balão da Sorte: 0 caixa · 1 sombra · 2 fita · 3 fita clara
    PAL['bal_presente'] = ['#ff6fae', '#e0488e', '#ffd34a', '#fff0a0']
    p = parte('bal_presente')
    bloco(p, (0, -0.05, 0), (0.6, 0.42, 0.6), 0, borda=0.04)
    bloco(p, (0, 0.2, 0), (0.7, 0.14, 0.7), 0, borda=0.035, borda_cor=3)
    for g in (0, 90):
        bloco(p, (0, -0.02, 0), (0.15, 0.5, 0.64), 2, (0, g, 0), 0.02)
        bloco(p, (0, 0.205, 0), (0.16, 0.16, 0.74), 2, (0, g, 0), 0.02)
    for s in (-1, 1):
        tubo(p, [(0, 0.29, 0), (s * 0.2, 0.52, 0.03), (s * 0.34, 0.4, 0.03), (0, 0.29, 0)], [0.055, 0.07, 0.07, 0.055], 2, 7, 9)
    bola(p, (0, 0.32, 0), (0.085, 0.075, 0.085), 3, seg=8, aneis=6)
    # estrela da sorte, na frente e atrás do balão
    e = parte('bal_estrela')
    PAL['bal_estrela'] = ['#ffffff', '#ffd23a']
    for z, g in ((1, 0), (-1, 180)):
        t = []
        s = [(math.sin(i / 10 * TAU) * (0.36 if i % 2 == 0 else 0.17), math.cos(i / 10 * TAU) * (0.36 if i % 2 == 0 else 0.17)) for i in range(10)][::-1]
        prisma(t, s, 0.09, 1, 0, 0.025, 0)
        poe(e, t, (0, 0.42, z * 0.99), math.radians(g), 1, math.radians(-14))


# ---------- Baú: 0 madeira · 1 madeira clara · 2 madeira escura · 3 ferragem · 4 ferragem clara · 5 preto · 6 ouro · 7 ouro claro · 8 joia · 9 joia 2 · 10 forro ----------
def bau():
    comum = ['#120c1c', '#ffc62e', '#fff0a0', '#ff5a7a', '#5ad8ff', '#6a2440']
    PAL['bau_madeira'] = ['#a8693a', '#cf8f52', '#6e4226', '#5b6078', '#959cb8'] + comum
    PAL['bau_prata'] = ['#6f86b4', '#93a8d0', '#47598a', '#c3cfe8', '#e4ebfa'] + comum
    PAL['bau_ouro'] = ['#d88a10', '#f0b030', '#96560e', '#b83a2c', '#e0604a'] + comum
    c = parte('bau_corpo')
    bloco(c, (0, 0.09, 0), (1.56, 0.18, 1.08), 2, borda=0.04)
    for j in range(3):  # tábuas
        y = 0.27 + j * 0.215
        for s in (-1, 1):
            bloco(c, (0, y, s * 0.45), (1.46, 0.205, 0.12), 1 if j % 2 else 0, borda=0.022)
            bloco(c, (s * 0.68, y, 0), (0.12, 0.205, 0.94), 0 if j % 2 else 1, borda=0.022)
    bloco(c, (0, 0.4, 0), (1.3, 0.4, 0.84), 10, borda=0)
    for sx in (-1, 1):
        for sz in (-1, 1):  # cantoneiras
            bloco(c, (sx * 0.7, 0.44, sz * 0.47), (0.2, 0.86, 0.2), 3, borda=0.035, borda_cor=4)
            bola(c, (sx * 0.7, 0.06, sz * 0.46), (0.13, 0.09, 0.13), 3, seg=8, aneis=5)
        for z in (0.58,):
            for y in (0.2, 0.68):
                bola(c, (sx * 0.7, y, z), (0.04, 0.04, 0.025), 4, seg=6, aneis=4)
        tubo(c, [(sx * 0.78, 0.55, -0.16), (sx * 0.92, 0.42, -0.1), (sx * 0.92, 0.42, 0.1), (sx * 0.78, 0.55, 0.16)], [0.04, 0.04, 0.04, 0.04], 3, 6, 9)
    # fechadura
    prisma(c, volta([(-0.17, 0.74), (0.17, 0.74), (0.19, 0.5), (0, 0.36), (-0.19, 0.5)], 2), 0.1, 6, 0.55, 0.02, 7)
    bola(c, (0, 0.62, 0.605), (0.048, 0.048, 0.02), 5, seg=8, aneis=5)
    bloco(c, (0, 0.545, 0.605), (0.045, 0.12, 0.03), 5, borda=0)
    # tesouro, que só aparece com a tampa aberta
    r = random.Random(4)
    bola(c, (0, 0.62, 0), (0.6, 0.26, 0.38), 6, seg=12, aneis=6)
    for i in range(16):
        x, z = r.uniform(-0.5, 0.5), r.uniform(-0.3, 0.3)
        y = 0.62 + 0.26 * math.sqrt(max(0, 1 - (x / 0.62) ** 2 - (z / 0.4) ** 2))
        cone(c, (x, y, z), 0.085, 0.085, 0.03, 7 if i % 2 else 6, (r.uniform(-40, 40), 0, r.uniform(-40, 40)), 8)
    for x, z, k in ((-0.3, 0.12, 8), (0.28, 0.05, 9), (0.02, -0.12, 8)):
        cone(c, (x, 0.92, z), 0.09, 0.0, 0.12, k, (0, 20, 0), 6)
        cone(c, (x, 0.83, z), 0.03, 0.09, 0.06, k, (0, 20, 0), 6)
    # tampa: a origem é a dobradiça, a peça vai de z = 0 a z = 1
    t = parte('bau_tampa')

    def arco(r0, x0, x1, esp, cor, cor2=None, n=8, bd=0.022):
        for i in range(n):
            a = (i + 0.5) / n * math.pi
            L = 2 * r0 * math.sin(math.pi / n / 2) * 1.03
            bloco(t, ((x0 + x1) / 2, math.sin(a) * r0, 0.5 - math.cos(a) * r0), (x1 - x0, esp, L), cor if cor2 is None or i % 2 else cor2, (math.degrees(a) - 90, 0, 0), bd)
    arco(0.47, -0.71, 0.71, 0.1, 0, 1)
    for x in (-0.7, 0.7):
        arco(0.52, x - 0.1, x + 0.1, 0.1, 3, bd=0.03)
        for i in (1, 3, 5, 7):
            a = i / 8 * math.pi
            bola(t, (x, math.sin(a) * 0.58, 0.5 - math.cos(a) * 0.58), (0.038, 0.038, 0.038), 4, seg=6, aneis=4)
    for s in (-1, 1):  # os lados redondos
        pts = [(0.5 - math.cos(i / 10 * math.pi) * 0.45, math.sin(i / 10 * math.pi) * 0.45) for i in range(11)]
        bm = bmesh.new()
        a_ = [bm.verts.new((s * 0.66, y, z)) for z, y in pts]
        b_ = [bm.verts.new((s * 0.58, y, z)) for z, y in pts]
        bm.faces.new(a_)
        bm.faces.new(b_[::-1])
        for i in range(len(pts)):
            j = (i + 1) % len(pts)
            bm.faces.new((a_[i], b_[i], b_[j], a_[j]))
        guardar(t, bm, (0, 0, 0), (0, 0, 0), False, cor=0)
    for z in (0.03, 0.97):
        bloco(t, (0, 0.05, z), (1.5, 0.11, 0.12), 3, borda=0.025, borda_cor=4)
    prisma(t, [(-0.11, 0.2), (-0.11, -0.1), (0.11, -0.1), (0.11, 0.2)], 0.09, 6, 1.07, 0.02, 7)


# ---------- Poço: 0 pedra · 1 pedra clara · 2 pedra escura · 3 musgo · 4 madeira · 5 madeira clara · 6 telha · 7 telha clara · 8 telha escura · 9 ferro
#            10 corda · 11 junta · 12 ouro · 13 flor · 14 flor 2 ----------
def poco():
    PAL['poco'] = ['#8d95b4', '#b4bbd2', '#6b7294', '#5fa84a', '#8a5a32', '#b57c48', '#d8433e', '#f46a56', '#a82c38', '#5b6078', '#e8c98a', '#3c4060', '#f2bb3e', '#ff8ac0', '#ffe066']
    c = parte('poco')
    r = random.Random(11)
    tor(c, (0, 0, 0), [(1.62, 0, 11), (1.56, 1.1, 11), (1.4, 1.1, 11), (1.38, 0.1, 11)], 24)
    for j in range(3):  # fiadas de pedra
        n = 13
        for i in range(n):
            a = (i + (j % 2) * 0.5) / n * 360 + r.uniform(-1.5, 1.5)
            s = math.radians(a)
            R = 1.62 - j * 0.02
            bloco(c, (math.sin(s) * R, 0.2 + j * 0.35, math.cos(s) * R), (0.72 + r.uniform(-0.05, 0.03), 0.325, 0.26), r.choice((0, 0, 1, 2)), (0, a, r.uniform(-2, 2)), 0.055)
    n = 12
    for i in range(n):  # beirada
        a = i / n * 360 + 15
        s = math.radians(a)
        bloco(c, (math.sin(s) * 1.56, 1.2, math.cos(s) * 1.56), (0.82, 0.24, 0.52), 1 if i % 3 else 0, (r.uniform(-3, 3), a, 0), 0.06)
    for a, y, k in ((25, 1.28, 1.1), (55, 0.1, 1.3), (200, 1.28, 1.0), (250, 0.1, 1.2), (330, 0.1, 1.0), (120, 0.1, 1.2)):
        s = math.radians(a)
        R = 1.72 if y < 1 else 1.6
        bola(c, (math.sin(s) * R, y, math.cos(s) * R), (0.3 * k, 0.12 * k, 0.24 * k), 3, (0, a, 0), 9, 6)
        if y < 1:
            for q in (-1, 1):
                t = math.radians(a + q * 9)
                x, z = math.sin(t) * 1.95, math.cos(t) * 1.95
                tubo(c, [(x, 0, z), (x, 0.3, z)], [0.03, 0.025], 3, 4, 2)
                for e in range(5):
                    g = e / 5 * TAU
                    bola(c, (x + math.sin(g) * 0.09, 0.34, z + math.cos(g) * 0.09), (0.062, 0.035, 0.062), 13 if q > 0 else 14, seg=6, aneis=4)
                bola(c, (x, 0.365, z), (0.05, 0.04, 0.05), 12, seg=6, aneis=4)
    for s in (-1, 1):
        bloco(c, (s * 1.5, 1.95, 0), (0.26, 2.3, 0.3), 4, (0, 0, s * 1.5), 0.05, 5)
        bloco(c, (s * 1.52, 1.42, 0), (0.36, 0.24, 0.42), 9, borda=0.04)
        for q in (-1, 1):  # mãos-francesas
            bloco(c, (s * 1.48, 2.83, q * 0.36), (0.16, 0.72, 0.15), 5, (q * 45, 0, 0), 0.03)
    cone(c, (0, 2.55, 0), 0.12, 0.12, 3.5, 5, (0, 0, 90), 9)
    cone(c, (0, 2.55, 0), 0.24, 0.24, 1.0, 10, (0, 0, 90), 10)
    for i in range(5):
        x = -0.4 + i * 0.2
        tubo(c, [(x, 2.55 + math.cos(a) * 0.245, math.sin(a) * 0.245) for a in (k / 9 * TAU for k in range(9))], [0.035], 10, 4, fechado=True)
    tubo(c, [(1.72, 2.55, 0), (1.88, 2.55, 0), (1.9, 2.15, 0.22), (2.12, 2.12, 0.23)], [0.055, 0.055, 0.055, 0.055], 9, 6, 9)
    bola(c, (2.14, 2.12, 0.23), (0.13, 0.09, 0.09), 5, seg=8, aneis=6)
    tubo(c, [(0, 2.35, 0.2), (0, 1.95, 0.12)], [0.035, 0.035], 10, 5, 2)  # corda e balde
    tubo(c, [(-0.27, 1.62, 0.1), (-0.2, 1.88, 0.1), (0, 1.96, 0.1), (0.2, 1.88, 0.1), (0.27, 1.62, 0.1)], [0.028] * 5, 9, 5, 9)
    for i in range(9):
        a = i / 9 * 360
        s = math.radians(a)
        bloco(c, (math.sin(s) * 0.26, 1.42, 0.1 + math.cos(s) * 0.26), (0.19, 0.44, 0.06), 5 if i % 2 else 4, (6, a, 0), 0.015)
    tor(c, (0, 1.2, 0.1), [(0, 0.03, 4), (0.24, 0.03, 4), (0.27, 0.36, 4), (0, 0.36, 4)], 9)
    for y, R in ((1.31, 0.29), (1.54, 0.32)):
        tubo(c, [(math.sin(a) * R, y, 0.1 + math.cos(a) * R) for a in (i / 12 * TAU for i in range(12))], [0.03], 9, 4, fechado=True)
    # telhado de telhas arredondadas
    inc, L = 36, 1.72
    ci, si = math.cos(math.radians(inc)), math.sin(math.radians(inc))
    for s in (-1, 1):
        bloco(c, (0, 3.98 - si * L / 2 - 0.09, s * ci * L / 2), (3.7, 0.12, L), 4, (s * inc, 0, 0), 0.03)
        for j in range(5):
            d = L - 0.12 - j * 0.36
            for i in range(9 if j % 2 else 8):
                x = (i - (4 if j % 2 else 3.5)) * 0.47
                if abs(x) > 1.8:
                    x = math.copysign(1.74, x)
                bloco(c, (x, 4.05 - si * d + 0.035, s * ci * d), (0.45, 0.13, 0.5), (6, 7, 6, 8)[(i * 3 + j * 2) % 4], (s * (inc - 6), 0, 0), 0.05)
        prisma(c, [(-1.3, 2.98), (1.3, 2.98), (0, 3.9)], 0.12, 5, 0, 0.02)
        k = [t for t in c if max(abs(v[2]) for v in t[0]) < 0.0605 and min(v[1] for v in t[0]) > 2.9 and (t[1] & 127) == 5 and max(abs(v[0]) for v in t[0]) < 1.31]
        c[:] = [t for t in c if not any(t is q for q in k)]
        poe(c, k, (s * 1.62, 0, 0), math.pi / 2)
    for i in range(6):
        bloco(c, (-1.6 + i * 0.64, 4.1, 0), (0.66, 0.2, 0.34), 8 if i % 2 else 6, borda=0.06)
    prisma(c, [(math.sin(i / 10 * TAU) * (0.27 if i % 2 == 0 else 0.12), 4.4 + math.cos(i / 10 * TAU) * (0.27 if i % 2 == 0 else 0.12)) for i in range(10)][::-1], 0.1, 12, 0, 0.025)


# ---------- Canteiros: 0 terra · 1 terra clara · 2 terra escura · 3 tábua · 4 tábua clara · 5 poste · 6 corda · 7 folha · 8 folha clara · 9 cenoura
#            10 metal · 11 metal claro · 12 pedra · 13 pedra clara · 14 creme · 15 vermelho ----------
def canteiros():
    PAL['cant'] = ['#7a4a2e', '#96603c', '#5a3422', '#b57c48', '#d49a5e', '#7e5130', '#ecd29a', '#4a9e40', '#7cc850', '#ff8a2a', '#4f8fd6', '#a6d0ff', '#8d95b4', '#b4bbd2', '#fff1d8', '#e0484a']
    c = parte('cant')
    r = random.Random(3)
    for n in range(6):
        cx, cz = (n % 3 - 1) * 2.3, (n // 3 - 0.5) * 2.3
        bloco(c, (cx, 0.1, cz), (1.8, 0.24, 1.8), 2, borda=0)
        for k in range(4):  # sulcos de terra fofa
            bola(c, (cx, 0.19, cz - 0.63 + k * 0.42), (0.86, 0.12, 0.2), k % 2, seg=9, aneis=5)
        for k in range(3):
            bola(c, (cx + r.uniform(-0.75, 0.75), 0.27, cz + r.uniform(-0.7, 0.7)), (0.07, 0.05, 0.06), r.choice((1, 2)), seg=6, aneis=4)
        for s in (-1, 1):
            for y, g in ((0.2, 0),):
                t = r.uniform(-0.8, 0.8)
                bloco(c, (cx, y, cz + s * 0.97), (2.0, 0.4, 0.15), 3 + (g + (s > 0)) % 2, (0, t, t * 0.6), 0.035)
                bloco(c, (cx + s * 0.97, y, cz), (0.15, 0.4, 1.84), 3 + (g + (s < 0)) % 2, (t * 0.6, t, 0), 0.035)
        for sx in (-1, 1):
            for sz in (-1, 1):
                cone(c, (cx + sx * 0.99, 0.25, cz + sz * 0.99), 0.12, 0.11, 0.52, 5, lados=8, borda=0.02, borda_cor=4)
    # cerca de corda nos cantos
    pos = [(-3.75, -2.7), (3.75, -2.7), (3.75, 2.7), (-3.75, 2.7)]
    for x, z in pos + [(-1.3, -2.75), (1.3, -2.75), (-3.8, 0), (3.8, 0)]:
        cone(c, (x, 0.5, z), 0.15, 0.13, 1.05, 5, (0, 20, r.uniform(-4, 4)), 8, 0.025)
        cone(c, (x, 1.06, z), 0.17, 0.02, 0.18, 4, (0, 20, 0), 8)
    for A, B in (((-3.75, -2.7), (-1.3, -2.75)), ((-1.3, -2.75), (1.3, -2.75)), ((1.3, -2.75), (3.75, -2.7)), ((-3.75, -2.7), (-3.8, 0)), ((-3.8, 0), (-3.75, 2.7)), ((3.75, -2.7), (3.8, 0)), ((3.8, 0), (3.75, 2.7))):
        tubo(c, [(A[0], 0.85, A[1]), ((A[0] + B[0]) / 2, 0.6, (A[1] + B[1]) / 2), (B[0], 0.85, B[1])], [0.045, 0.045, 0.045], 6, 5, 8)
    # placa com uma cenoura
    for s in (-1, 1):
        cone(c, (s * 0.52, 0.55, 2.85), 0.075, 0.07, 1.1, 5, lados=7)
    bloco(c, (0, 1.02, 2.95), (1.5, 0.82, 0.13), 3, (-6, 0, 1.5), 0.05, 4)
    bloco(c, (0, 1.02, 3.0), (1.26, 0.6, 0.12), 14, (-6, 0, 1.5), 0.03)
    t = []
    tubo(t, [(0.2, 0, 0), (0.0, -0.01, 0), (-0.32, -0.03, 0)], [0.13, 0.11, 0.01], 9, 8, 6)
    for g in (-30, 0, 30):
        pena(t, (0.24, 0, 0), 0.26, 0.055, 7 if g else 8, (0, 0, 90 + g), 0.03, 6, 5)
    poe(c, t, (0, 1.03, 3.08), 0, 1, 0, 0.35)
    # regador
    q = (2.9, 0, 2.95)
    tor(c, q, [(0, 0.02, 10), (0.32, 0.02, 11), (0.34, 0.08, 10), (0.3, 0.5, 11), (0.31, 0.56, 10), (0.2, 0.56, 10), (0, 0.5, 2)], 12)
    tubo(c, [(q[0] - 0.26, 0.16, q[2]), (q[0] - 0.55, 0.4, q[2]), (q[0] - 0.72, 0.66, q[2])], [0.09, 0.065, 0.055], 10, 7, 6)
    cone(c, (q[0] - 0.77, 0.72, q[2]), 0.06, 0.15, 0.13, 11, (0, 0, 40), 9)
    tubo(c, [(q[0] + 0.28, 0.14, q[2]), (q[0] + 0.55, 0.34, q[2]), (q[0] + 0.42, 0.66, q[2]), (q[0], 0.74, q[2]), (q[0] - 0.2, 0.55, q[2])], [0.04] * 5, 11, 6, 12)
    # pedras e capim em volta
    for x, z, k in ((-2.9, 3.0, 1.0), (-2.55, 3.15, 0.7), (4.2, -1.4, 0.9), (-4.25, 1.3, 0.8)):
        f.pedra(c, (x, 0.13 * k, z), (0.55 * k, 0.4 * k, 0.45 * k), 12, 13, int(abs(x * 10)), borda=0.04)
    for x, z in ((-3.35, 3.05), (1.75, 2.95), (4.15, 1.7), (-4.2, -1.6), (3.4, -3.05), (-2.4, -3.05)):
        for g in (-26, 0, 26):
            pena(c, (x, 0, z), 0.42 if g == 0 else 0.32, 0.06, 7 if g else 8, (0, 30, 180 + g), 0.04, 6, 5)


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    f.PARTES.clear()
    for m in (borboleta, passaro, morcego, dragao, moradores, embaixadores, guardas, cavaleiro, neve, coelho, baloes, bau, poco, canteiros):
        m()
    linhas, total = [], 0
    for nome, tris in f.PARTES.items():
        if not tris:
            continue
        n, m, b = f.empacota(tira(tris))
        total += m
        print('%-22s %5d triângulos %5.1f KB' % (nome, m, len(b) / 1024))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    cores = '\n'.join("  %s: [%s]," % (k, ', '.join("'%s'" % q for q in v)) for k, v in PAL.items())
    SAIDA.write_text('/* Bichos, gente dos reinos, bonecos das festas e objetos da clareira, gerados por modelos/bonecos.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n// cores de cada boneco, na ordem do topo de cada peça em modelos/bonecos.py\nconst BONECO_PAL = {\n' + cores + '\n};\n', encoding='utf-8')
    print('%d triângulos, %.0f KB' % (total, SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
