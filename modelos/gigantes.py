"""Desenha no Blender 3 opções para o Gigante no horizonte (só para o Vander escolher: NÃO entra no jogo).

Uso: python modelos/gigantes.py saida.js
Usa as ferramentas dos familiares e dos monstros. Cada gigante tem as juntas separadas para andar: corpo, cabeça,
braço, antebraço, coxa e canela. A origem de cada peça é a junta. Pés no y = 0, frente em +z.
"""
import math
import random
import sys
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
import bmesh
from familiares import bola, tubo, pedra, cristal, pena, chapa, cone, chama, girar, parte, Vector
from monstros import forma, disco, presa, rocha

TAU = math.tau


def pico(p, onde, r, h, cor, escura, topo, semente, rot=(0, 0, 0), lados=9, corte=1.0, neve=0.52, topo2=None):
    """Montanha de desenho: faces claras e escuras e a neve em ziguezague. corte < 1 abre uma cratera no alto."""
    g = random.Random(semente)
    bm, aneis = bmesh.new(), []
    niveis = [(0, 1.0), (0.3, 0.74), (neve, 0.40), (0.83, 0.19)] if corte == 1 else [(0, 1.0), (0.35, 0.78), (neve, 0.62), (corte, 0.46)]
    for j, (y, k) in enumerate(niveis):
        a = []
        for i in range(lados):
            t = (i + 0.5 * (j % 2)) / lados * TAU
            e = k * g.uniform(0.9, 1.1)
            dy = (0.09 if i % 2 else -0.09) * (j == 2) + g.uniform(-0.02, 0.02) * (0 < j)
            a.append(bm.verts.new((math.sin(t) * r * e, (y + dy) * h, math.cos(t) * r * e)))
        aneis.append(a)
    for j in range(3):
        A, B = aneis[j], aneis[j + 1]
        for i in range(lados):
            n = (i + 1) % lados
            tr = ((A[i], A[n], B[i]), (A[n], B[n], B[i])) if j % 2 == 0 else ((A[i], A[n], B[n]), (A[i], B[n], B[i]))
            for k, q in enumerate(tr):
                c = (topo if (i + k) % 3 else (topo2 or topo)) if j == 2 else (escura if (i * 2 + k + j) % 3 == 0 else cor)
                bm.faces.new(q).material_index = c
    if corte == 1:
        t = bm.verts.new((r * 0.04, h, 0))
        for i in range(lados):
            bm.faces.new((aneis[3][i], aneis[3][(i + 1) % lados], t)).material_index = topo if i % 3 else (topo2 or topo)
    else:
        bm.faces.new(aneis[3]).material_index = topo
    bm.faces.new(aneis[0]).material_index = escura
    f.guardar(p, bm, onde, rot, False)


def pinheiro(p, x, y, z, k, tronco, folha, clara):
    cone(p, (x, y + 0.08 * k, z), 0.07 * k, 0.06 * k, 0.3 * k, tronco, lados=6)
    for i, (r, a, h) in enumerate(((0.3, 0.32, 0.38), (0.24, 0.55, 0.34), (0.16, 0.78, 0.34))):
        cone(p, (x, y + a * k, z), r * k, 0.01, h * k, clara if i == 2 else folha, (0, i * 25, 0), 7)


# ---------- 1. Colosso da Montanha: 0 pedra · 1 beira · 2 escura · 3 beira escura · 4 grama · 5 grama clara · 6 neve · 7 neve azul
#            8 tronco · 9 pinheiro · 10 pinheiro claro · 11 preto · 12 torre · 13 telhado · 14 janela · 15 bandeira ----------
def montanha():
    c = parte('g_montanha_corpo')
    pedra(c, (0, 1.82, -0.02), (1.45, 0.72, 1.1), 2, 3, 3, afina=0.85, borda=0.05)
    pedra(c, (0, 2.78, -0.08), (2.35, 1.7, 1.5), 0, 1, 11, afina=0.66, borda=0.07)
    pedra(c, (0, 2.2, 0.42), (1.15, 0.5, 0.6), 2, 3, 5, (6, 0, 2), afina=0.85, borda=0.045, torto=0.06)
    for s in (-1, 1):
        pedra(c, (s * 0.5, 2.78, 0.6), (0.85, 0.78, 0.4), 0, 1, 60 + s, (-8, s * 14, s * 5), afina=0.8, borda=0.05, torto=0.07)
        pedra(c, (s * 1.28, 3.2, -0.02), (1.15, 0.95, 1.2), 0, 1, 20 + s, (0, s * 8, s * -10), borda=0.065)
        bola(c, (s * 1.32, 3.66, -0.02), (0.64, 0.17, 0.64), 4, (0, 0, s * -10), 16, 8)
        bola(c, (s * 1.24, 3.76, -0.05), (0.4, 0.13, 0.42), 5, (0, 0, s * -8), 12, 6)
        for a, comp in ((-60, 0.34), (-25, 0.5), (8, 0.36), (40, 0.52), (75, 0.36), (105, 0.42)):  # grama escorrendo
            t = math.radians(a)
            x, z = math.sin(t) * 0.6, math.cos(t) * 0.6
            pena(c, (s * (1.32 + x), 3.7 - 0.14 * max(0, x), z), comp, 0.15, 4, (-6, a * s, s * -4), 0.07)
    pico(c, (0, 2.9, -0.72), 1.2, 2.85, 0, 2, 6, 4, (-6, 0, 0), 10, topo2=7, neve=0.66)
    pico(c, (-0.95, 2.9, -0.78), 0.86, 1.95, 0, 2, 6, 9, (-8, 0, 14), 9, topo2=7, neve=0.66)
    pico(c, (0.95, 2.9, -0.8), 0.8, 1.75, 0, 2, 6, 14, (-8, 0, -16), 8, topo2=7, neve=0.66)
    # ombro direito com mata, esquerdo com uma torre: dão o tamanho dele
    for x, z, k in ((1.2, -0.12, 1.0), (1.6, 0.05, 0.8), (1.28, 0.28, 0.66), (1.62, -0.32, 0.62)):
        pinheiro(c, x, 3.72 - (x - 1.2) * 0.2, z, k, 8, 9, 10)
    X, Y, Z = -1.34, 3.74, 0.02
    cone(c, (X, Y + 0.24, Z), 0.25, 0.21, 0.66, 12, lados=10)
    cone(c, (X, Y + 0.6, Z), 0.24, 0.29, 0.1, 3, lados=10)
    for i in range(6):
        t = i / 6 * TAU
        f.bloco(c, (X + math.sin(t) * 0.24, Y + 0.7, Z + math.cos(t) * 0.24), (0.12, 0.12, 0.1), 12, (0, math.degrees(t), 0), 0)
    cone(c, (X, Y + 0.96, Z), 0.25, 0.005, 0.56, 13, lados=10)
    tubo(c, [(X, Y + 1.2, Z), (X, Y + 1.48, Z)], [0.018], 8, 4, 1)
    f.prisma(c, [(X, Y + 1.47), (X, Y + 1.31), (X + 0.24, Y + 1.39)], 0.02, 15, Z, 0)
    f.prisma(c, [(X - 0.055, Y + 0.2), (X + 0.055, Y + 0.2), (X + 0.055, Y + 0.36), (X, Y + 0.42), (X - 0.055, Y + 0.36)], 0.03, 14, Z + 0.235, 0)
    f.prisma(c, [(X + 0.3, Y - 0.06), (X + 0.62, Y - 0.12), (X + 0.6, Y + 0.12), (X + 0.45, Y + 0.28), (X + 0.31, Y + 0.17)], 0.3, 12, Z + 0.3, 0)  # casinha

    h = parte('g_montanha_cabeca')
    pedra(h, (0, 0.32, 0.05), (1.12, 0.98, 0.95), 0, 1, 41, (4, 0, 0), afina=0.9, borda=0.055, torto=0.05)
    pedra(h, (0, 0.34, 0.53), (0.92, 0.32, 0.1), 11, 11, 2, borda=0, torto=0.02)
    pedra(h, (0, -0.02, 0.5), (0.62, 0.36, 0.12), 11, 11, 3, borda=0, torto=0.02)  # boca, atrás da barba
    pedra(parte('g_montanha_testa'), (0, 0, 0), (1.24, 0.26, 0.5), 2, 3, 44, (12, 0, 0), borda=0.045, torto=0.05)
    pedra(h, (0, 0.22, 0.68), (0.28, 0.44, 0.3), 0, 1, 48, (-10, 0, 0), afina=1.45, borda=0.035, torto=0.04)
    for s in (-1, 1):
        pedra(h, (s * 0.36, 0.1, 0.5), (0.4, 0.26, 0.3), 0, 1, 50 + s, (0, s * 16, s * 12), borda=0.035, torto=0.05)
        pedra(h, (s * 0.62, 0.3, 0.0), (0.2, 0.42, 0.36), 2, 3, 54 + s, borda=0.03)
        pena(h, (s * 0.04, 0.09, 0.74), 0.62, 0.15, 5, (-6, 0, s * 58), 0.1)  # bigode
    # barba de musgo em três camadas: balança e abre quando ele ruge (origem no queixo)
    ba = parte('g_montanha_barba')
    for n, y, z, l, k, cor in ((7, 0.02, 0.5, 0.56, 1.0, 4), (5, 0.03, 0.6, 0.4, 0.88, 5), (3, 0.0, 0.67, 0.2, 0.7, 4)):
        for i in range(n):
            u = (i / (n - 1) - 0.5) * 2
            pena(ba, (u * l, y - 0.08 + 0.1 * u * u, z - 0.4 - 0.22 * u * u), (1.12 - 0.5 * abs(u)) * k, 0.17, cor, (-12, u * 30, u * 9), 0.1)
    bola(h, (0, 0.8, 0.02), (0.58, 0.15, 0.5), 4, seg=16, aneis=7)
    bola(h, (0.08, 0.88, 0.0), (0.36, 0.11, 0.32), 5, seg=12, aneis=6)
    for x in (-0.42, -0.16, 0.14, 0.4):
        pena(h, (x, 0.84, 0.46 - abs(x) * 0.3), 0.27, 0.12, 4, (-20, x * 40, x * 20), 0.06)
    l = parte('g_montanha_cabeca_luz')
    for s in (-1, 1):
        disco(l, (s * 0.25, 0.36, 0.6), 0.15, 0.115, 0, s * 8, 0, 0.0, 14)
        disco(l, (s * 0.25, 0.36, 0.6), 0.075, 0.07, 1, s * 8, 0, 0.012, 12)

    a = parte('g_montanha_braco')
    pedra(a, (0, -0.42, 0), (0.66, 0.95, 0.7), 2, 3, 91, borda=0.05)
    b = parte('g_montanha_antebraco')  # origem no cotovelo; o punho fica em y = -0,92
    pedra(b, (0.03, -0.42, 0.03), (0.98, 1.06, 0.98), 0, 1, 93, afina=0.92, borda=0.065)
    pedra(b, (0.05, -0.3, 0.04), (1.05, 0.3, 1.05), 2, 3, 95, (0, 0, 8), borda=0.045, torto=0.05)
    bola(b, (0.3, 0.1, 0.0), (0.36, 0.14, 0.42), 4, (0, 0, -24), 12, 6)
    for z, comp in ((0.2, 0.4), (-0.05, 0.52), (-0.28, 0.34)):
        pena(b, (0.55, 0.05, z), comp, 0.13, 4, (0, 90, 0), 0.06)
    # mão aberta: a palma olha para +z e os dedos descem em -y; dobrar é girar x para o lado negativo
    m = parte('g_montanha_mao')
    pedra(m, (0, -0.24, -0.02), (0.92, 0.52, 0.5), 2, 3, 97, borda=0.05, torto=0.05)
    pedra(m, (0, -0.2, -0.24), (0.7, 0.36, 0.2), 0, 1, 98, borda=0.035, torto=0.05)
    d = parte('g_montanha_dedos')  # origem na raiz dos dedos (y = -0,46 da mão)
    e = parte('g_montanha_pontas')  # origem no meio dos dedos (y = -0,3 dos dedos)
    for i in range(3):
        pedra(d, (-0.3 + i * 0.3, -0.14, 0), (0.29, 0.38, 0.34), 0, 1, 100 + i, borda=0.032, torto=0.05)
        pedra(e, (-0.29 + i * 0.29, -0.13, 0), (0.26, 0.34, 0.3), 2, 3, 105 + i, borda=0.03, torto=0.05)
    t = parte('g_montanha_polegar')  # origem na base do polegar
    pedra(t, (0.08, -0.13, 0.02), (0.28, 0.42, 0.32), 0, 1, 104, (0, 0, 14), borda=0.032, torto=0.05)

    q = parte('g_montanha_coxa')
    pedra(q, (0, -0.32, 0), (0.78, 0.9, 0.84), 0, 1, 111, borda=0.05)
    k = parte('g_montanha_canela')  # o tornozelo fica em y = -0,5
    pedra(k, (0, -0.26, -0.02), (0.84, 0.72, 0.86), 2, 3, 113, afina=1.05, borda=0.05)
    pedra(k, (0, 0.0, 0.32), (0.5, 0.4, 0.34), 0, 1, 118, borda=0.035)
    n = parte('g_montanha_pe')
    pedra(n, (0.02, -0.18, 0.16), (1.02, 0.36, 1.25), 0, 1, 114, afina=1.08, borda=0.05, torto=0.05)
    for i in range(3):
        pedra(n, (-0.3 + i * 0.31, -0.2, 0.78), (0.31, 0.28, 0.3), 2, 3, 115 + i, borda=0.035)
    bola(n, (0.3, -0.02, 0.3), (0.26, 0.08, 0.3), 4, (0, 0, -8), 10, 5)

    # o que ele agarra: uma árvore com raiz (a origem é onde a mão segura) e uma rocha
    v = parte('g_montanha_arvore')
    tubo(v, [(0, -0.75, 0), (0, 0, 0), (0.03, 0.9, 0)], [0.2, 0.17, 0.15], 8, 9, 6)
    for g in range(6):
        w = g / 6 * TAU
        x, y = math.cos(w), math.sin(w)
        tubo(v, [(x * 0.08, -0.7, y * 0.08), (x * 0.28, -0.88, y * 0.28), (x * 0.4, -1.15, y * 0.4)], [0.1, 0.07, 0.006], 8, 5, 5)
    rocha(v, (0, -0.86, 0), (0.5, 0.34, 0.5), 8, 8, 8, 14)
    for i, (r_, y, h_) in enumerate(((0.8, 1.05, 0.95), (0.64, 1.6, 0.9), (0.45, 2.12, 0.9))):
        cone(v, (0, y, 0), r_, 0.01, h_, 10 if i == 2 else 9, (0, i * 25, 0), 9)
    rocha(parte('g_montanha_rocha'), (0, 0, 0), (1.75, 1.45, 1.6), 2, 3, 307, 22)
    bola(parte('g_montanha_rocha'), (-0.1, 0.66, 0.02), (0.5, 0.12, 0.45), 4, (0, 0, 6), 12, 5)


# ---------- 2. Ciclope: 0 pele · 1 pele escura · 2 barriga · 3 pelo · 4 pelo claro · 5 osso · 6 osso escuro · 7 preto · 8 branco
#            9 íris · 10 couro · 11 ouro · 12 madeira · 13 madeira escura · 14 folha · 15 folha clara ----------
def roda(p, onde, r, rot, cor, ferro):
    m = girar(rot)
    v = lambda x, y, z=0: Vector(onde) + m @ Vector((x, y, z))
    f.tubo(p, [v(math.sin(t) * r, math.cos(t) * r) for t in (i / 18 * TAU for i in range(18))], [r * 0.17], cor, 6, fechado=True)
    for i in range(3):
        t = i / 3 * math.pi
        tubo(p, [v(math.sin(t) * r, math.cos(t) * r), v(-math.sin(t) * r, -math.cos(t) * r)], [r * 0.09], cor, 5, 1)
    bola(p, v(0, 0, 0.02), (r * 0.26,) * 3, ferro, seg=8, aneis=6)


def ciclope():
    c = parte('g_ciclope_corpo')
    bola(c, (0, 2.15, 0.02), (1.08, 0.92, 0.95), 0, seg=24, aneis=16)
    bola(c, (0, 2.95, -0.08), (1.22, 0.82, 0.82), 0, seg=24, aneis=15, forma=lambda x, y, z: (x * (1 + 0.1 * y), y, z))
    bola(c, (0, 2.12, 0.3), (0.82, 0.74, 0.76), 2, seg=20, aneis=14)
    disco(c, (0, 1.98, 1.062), 0.075, 0.1, 7, 0, 6, 0.012, 12)
    for s in (-1, 1):
        bola(c, (s * 0.44, 2.95, 0.42), (0.52, 0.36, 0.4), 0, (0, s * 14, s * -8), 16, 10)
        bola(c, (s * 1.16, 3.18, -0.05), (0.52, 0.5, 0.52), 0, seg=16, aneis=11)
    # tanga de pelo com cinto
    for w, y0, comp, cor, n in ((1.02, 1.72, 0.62, 3, 11), (1.08, 1.74, 0.36, 4, 13)):
        chapa(c, lambda u, v: (lambda a: (math.sin(a) * (w + 0.1 * v), y0 - v * comp * (0.72 + 0.28 * math.cos(u * TAU * n)), math.cos(a) * (w * 0.92 + 0.1 * v)))(u * TAU), n * 6, 3, 0, lambda u, v: cor)
    f.tubo(c, [(math.sin(t) * 1.06, 1.76, math.cos(t) * 0.99 + 0.0) for t in (i / 28 * TAU for i in range(28))], [0.115], 10, 8, fechado=True)
    # fivela: uma caveira de dragão
    bola(c, (0, 1.78, 1.12), (0.25, 0.22, 0.14), 5, seg=14, aneis=9)
    bola(c, (0, 1.6, 1.16), (0.15, 0.14, 0.12), 5, seg=12, aneis=7)
    for s in (-1, 1):
        disco(c, (s * 0.1, 1.8, 1.245), 0.065, 0.07, 7, s * 20, 0, 0.012, 10)
        tubo(c, [(s * 0.2, 1.88, 1.1), (s * 0.38, 1.96, 1.08), (s * 0.44, 2.12, 1.06)], [0.07, 0.05, 0.004], 6, 6, 5)
    # colar de rodas de carroça
    f.tubo(c, [(math.sin(t) * 0.86, 3.2 - 0.42 * (1 + math.cos(t)) / 2, math.cos(t) * 0.74 + 0.05) for t in (i / 24 * TAU for i in range(24))], [0.045], 10, 6, fechado=True)
    roda(c, (0, 2.68, 0.9), 0.26, (10, 0, 0), 12, 11)
    for s in (-1, 1):
        roda(c, (s * 0.52, 2.8, 0.77), 0.2, (6, s * 32, s * 10), 12, 11)
    # gola de pelo nos ombros: três fileiras de pontas para fora
    for n, r0, y, k, cor in ((17, 0.98, 3.42, 0.62, 3), (15, 0.8, 3.56, 0.56, 4), (13, 0.62, 3.66, 0.5, 3)):
        for i in range(n):
            t = (i / (n - 1) - 0.5) * 2 * math.radians(140) + math.pi
            d = Vector((math.sin(t), 0, math.cos(t)))
            rot = Vector((0, 1, 0)).rotation_difference(Vector((d.x, -0.42, d.z)).normalized()).to_matrix().to_4x4()
            cone(c, (d.x * r0, y - 0.05 * abs(d.x), d.z * r0 * 0.78 - 0.08), 0.21, 0.006, k, cor, rot, 6)
    for x, y, z in ((-0.95, 2.5, 0.42), (0.98, 2.3, 0.3), (0.9, 2.62, 0.45)):  # pintas
        bola(c, (x, y, z), (0.1, 0.1, 0.07), 1, (0, x * 60, 0), 9, 5)

    h = parte('g_ciclope_cabeca')
    bola(h, (0, 0.42, 0.0), (0.68, 0.64, 0.6), 0, seg=22, aneis=15, forma=lambda x, y, z: (x * (1 - 0.12 * y), y, z))
    bola(h, (0, 0.1, 0.2), (0.66, 0.34, 0.54), 0, seg=20, aneis=12)  # queixão
    bola(h, (0, 0.23, 0.68), (0.15, 0.1, 0.12), 0, seg=12, aneis=8)
    for s in (-1, 1):
        tubo(h, [(s * 0.58, 0.38, 0.0), (s * 0.86, 0.48, -0.05), (s * 1.1, 0.7, -0.12)], [0.2, 0.15, 0.006], 0, 8, 7)
        tubo(h, [(s * 0.66, 0.41, 0.09), (s * 0.86, 0.49, 0.05), (s * 1.0, 0.62, -0.02)], [0.09, 0.075, 0.006], 1, 6, 5)
        cone(h, (s * 0.34, 0.24, 0.66), 0.095, 0.006, 0.36, 5, (6, 0, s * -10), 8)  # presas
    f.tubo(h, [(0.97 + math.sin(t) * 0.12, 0.34 + math.cos(t) * 0.12, -0.03) for t in (i / 14 * TAU for i in range(14))], [0.03], 11, 6, fechado=True)
    # chifre com anéis
    tubo(h, [(0, 0.96, 0.22), (0, 1.22, 0.36), (0, 1.52, 0.34), (0, 1.76, 0.18)], [0.21, 0.17, 0.1, 0.006], 5, 12, 12)
    for t, r, y in ((0.27, 0.2, 1.04), (0.34, 0.178, 1.2)):
        f.tubo(h, [(math.sin(a) * r, y - math.cos(a) * 0.09, t + math.cos(a) * r) for a in (i / 14 * TAU for i in range(14))], [0.03], 6, 6, fechado=True)
    for i, (x, y, z, k, g) in enumerate(((-0.34, 0.92, -0.05, 0.42, 30), (0.34, 0.92, -0.05, 0.42, -30), (-0.18, 1.02, -0.18, 0.5, 14), (0.18, 1.02, -0.18, 0.5, -14), (0, 0.98, -0.34, 0.56, 0), (-0.42, 0.7, -0.3, 0.5, 52), (0.42, 0.7, -0.3, 0.5, -52), (0, 0.62, -0.5, 0.55, 0))):
        cone(h, (x * 1.1, y + 0.04, z - 0.2 * (i > 3)), 0.21, 0.005, k * 1.35, 3 if i % 2 else 4, (-40 - 22 * (i > 3), 0, g), 6)
    # sobrancelha
    tubo(h, [(-0.46, 0.8, 0.42), (-0.22, 0.86, 0.58), (0, 0.78, 0.66), (0.22, 0.86, 0.58), (0.46, 0.8, 0.42)], [0.05, 0.1, 0.085, 0.1, 0.05], 3, 8, 14)

    r = parte('g_ciclope_cabeca_rosto')
    O = (0, 0.53, 0.615)
    disco(r, O, 0.355, 0.31, 7, 0, 0, 0.0, 28)
    disco(r, O, 0.31, 0.265, 8, 0, 0, 0.012, 28)
    disco(r, O, 0.185, 0.19, 7, 0, 0, 0.022, 22, 0, 0.0)
    disco(r, O, 0.16, 0.165, 9, 0, 0, 0.03, 22, 0, 0.0)
    disco(r, O, 0.082, 0.1, 7, 0, 0, 0.038, 16)
    disco(r, O, 0.05, 0.05, 8, 0, 0, 0.046, 10, -0.075, 0.08)
    forma(r, (0, 0.045, 0.745), [(-0.4, 0.1), (-0.2, 0.05), (0, 0.035), (0.2, 0.05), (0.4, 0.1), (0.3, -0.08), (0.12, -0.13), (-0.12, -0.13), (-0.3, -0.08)], 7, 0, 0, 0.012)
    for x, k in ((-0.16, 0.09), (-0.05, 0.075), (0.07, 0.085), (0.17, 0.07)):
        presa(r, (x, -0.082 , 0.745), 0.1, k, 5, 0, 0, 0.024, cima=True)

    a = parte('g_ciclope_braco')
    tubo(a, [(0, 0, 0), (0.05, -0.45, 0), (0.02, -0.95, 0)], [0.42, 0.37, 0.3], 0, 14, 8)
    b = parte('g_ciclope_antebraco')
    bola(b, (0, 0, 0), (0.32, 0.32, 0.32), 0, seg=12, aneis=9)
    tubo(b, [(0, 0, 0), (0.03, -0.4, 0.02), (0, -0.85, 0.05)], [0.31, 0.4, 0.29], 0, 14, 8)
    tubo(b, [(0.02, -0.42, 0.03), (0.0, -0.8, 0.05)], [0.42, 0.36], 10, 14, 2)
    for y, r_ in ((-0.44, 0.425), (-0.78, 0.375)):
        f.tubo(b, [(math.sin(t) * r_ + 0.01, y, math.cos(t) * r_ + 0.04) for t in (i / 18 * TAU for i in range(18))], [0.05], 11, 6, fechado=True)
    bola(b, (0, -1.08, 0.08), (0.38, 0.34, 0.38), 0, seg=16, aneis=11)
    for i in range(4):
        bola(b, (-0.24 + i * 0.16, -1.2, 0.36), (0.105, 0.17, 0.14), 0, (10, 0, 0), 10, 7)
    bola(b, (-0.34, -1.02, 0.3), (0.12, 0.13, 0.2), 0, (0, 20, 0), 10, 7)

    # clava: uma árvore arrancada, com raiz e tudo. A origem é a mão e a copa fica em -z do punho
    t = parte('g_ciclope_clava')
    tubo(t, [(0, 0, -0.75), (0.02, 0.03, 0.2), (-0.02, 0, 1.2), (0, 0, 1.9)], [0.24, 0.19, 0.25, 0.3], 12, 10, 12)
    for g in range(6):
        w = g / 6 * TAU
        x, y = math.cos(w), math.sin(w)
        tubo(t, [(x * 0.1, y * 0.1, -0.7), (x * 0.3, y * 0.3, -0.92), (x * 0.36, y * 0.36, -1.2)], [0.12, 0.08, 0.006], 13, 6, 5)
    rr = random.Random(5)
    for x, y, z, k in ((0, 0, 2.35, 0.82), (0.5, 0.2, 1.95, 0.5), (-0.48, 0.25, 2.0, 0.52), (0.05, -0.5, 2.05, 0.5), (0.1, 0.55, 2.2, 0.5), (0, 0.05, 2.95, 0.5)):
        rocha(t, (x, y, z), (k * 1.7,) * 3, 14, 15, rr.randint(1, 99), 26)
    tubo(t, [(0.15, 0, 1.0), (0.42, 0.1, 1.15), (0.56, 0.12, 1.4)], [0.09, 0.06, 0.03], 13, 6, 5)

    q = parte('g_ciclope_coxa')
    tubo(q, [(0, 0.1, 0), (0, -0.35, 0.02), (0, -0.75, 0)], [0.46, 0.45, 0.33], 0, 14, 7)
    k = parte('g_ciclope_canela')
    bola(k, (0, 0, 0.02), (0.35, 0.33, 0.35), 0, seg=12, aneis=9)
    tubo(k, [(0, 0, 0), (0, -0.35, -0.03), (0, -0.62, 0)], [0.32, 0.34, 0.27], 0, 12, 6)
    for i in range(10):  # polaina de pelo
        w = i / 10 * TAU
        pena(k, (math.sin(w) * 0.3, -0.22, math.cos(w) * 0.3), 0.5, 0.15, 3 if i % 2 else 4, (-14 * math.cos(w), 0, 14 * math.sin(w)), 0.09)
    bola(k, (0, -0.7, 0.2), (0.42, 0.24, 0.62), 0, seg=16, aneis=10, forma=lambda x, y, z: (x, max(y, -0.62), z))
    for i in range(3):
        bola(k, (-0.25 + i * 0.25, -0.73, 0.74), (0.14, 0.13, 0.15), 0, seg=10, aneis=7)
        bola(k, (-0.25 + i * 0.25, -0.69, 0.86), (0.085, 0.07, 0.05), 5, (-20, 0, 0), 8, 5)


# ---------- 3. Gigante Vulcão: 0 pedra negra · 1 beira · 2 pedra roxa · 3 beira roxa · 4 chifre · 5 chifre claro · 6 ferro · 7 preto (rosto)
#            luz: 0 laranja · 1 amarelo · 2 vermelho ----------
def vulcao():
    c = parte('g_vulcao_corpo')
    l = parte('g_vulcao_corpo_luz')
    # por dentro ele é lava: as placas de pedra deixam frestas acesas
    bola(l, (0, 2.8, -0.02), (1.12, 0.8, 0.66), 0, seg=16, aneis=10)
    bola(l, (0, 2.05, 0.0), (0.66, 0.6, 0.52), 0, seg=14, aneis=9)
    pedra(c, (0, 1.68, 0), (1.3, 0.56, 1.0), 0, 1, 3, afina=0.8, borda=0.05)
    for y, w, sd in ((2.05, 0.46, 31), (2.36, 0.52, 34)):  # gomos da barriga
        for s in (-1, 1):
            pedra(c, (s * 0.32, y, 0.36), (w, 0.25, 0.5), 2, 3, sd + s, (0, s * 14, s * 4), borda=0.035, torto=0.05)
            pedra(c, (s * 0.6, y, -0.08), (0.42, 0.27, 0.86), 0, 1, sd + 5 + s, borda=0.035, torto=0.05)
    for s in (-1, 1):
        pedra(c, (s * 0.6, 2.88, 0.42), (0.98, 0.78, 0.62), 0, 1, 60 + s, (-8, s * 16, s * 7), afina=0.72, borda=0.06, torto=0.06)
        pedra(c, (s * 1.0, 2.55, 0.05), (0.5, 0.6, 0.9), 2, 3, 65 + s, (0, 0, s * -14), afina=0.75, borda=0.05)
        pedra(c, (s * 0.6, 2.85, -0.45), (1.05, 1.0, 0.7), 0, 1, 70 + s, (6, 0, s * 6), afina=0.7, borda=0.06)
        # ombros: dois vulcões com lava escorrendo
        pico(c, (s * 1.28, 2.9, -0.05), 0.82, 1.12, 0, 2, 3, 80 + s, (0, 0, s * -16), 9, corte=1.0 - 0.001, neve=0.6)
        m = girar((0, 0, s * -16))
        o = Vector((s * 1.28, 2.9, -0.05))
        bola(l, o + m @ Vector((0, 1.1, 0)), (0.36, 0.12, 0.36), 1, (0, 0, s * -16), 14, 7)
        for a, comp in ((-70, 0.5), (-15, 0.8), (35, 0.55), (85, 0.85), (150, 0.6), (220, 0.7)):
            t = math.radians(a)
            d = Vector((math.sin(t), 0, math.cos(t)))
            pts = [o + m @ (d * r + Vector((0, y, 0))) for r, y in ((0.3, 1.13), (0.43, 1.05), (0.43 + comp * 0.24, 1.05 - comp * 0.5), (0.43 + comp * 0.42, 1.05 - comp))]
            tubo(l, pts, [0.1, 0.12, 0.085, 0.1], 0, 7, 8)
    for i, (y, z, k) in enumerate(((3.2, -0.8, 0.75), (2.8, -0.85, 0.65), (2.4, -0.75, 0.5))):  # lascas nas costas
        cone(c, (0, y, z), 0.24, 0.01, k, 2, (-55 - i * 12, 0, 0), 5)
    for pts in ([(0.3, 2.95, 0.74), (0.52, 2.84, 0.72), (0.62, 3.02, 0.72), (0.86, 2.92, 0.62)], [(-0.3, 2.95, 0.74), (-0.5, 3.08, 0.72), (-0.64, 2.88, 0.7), (-0.88, 2.98, 0.6)],
                [(0.3, 3.1, -0.82), (0.5, 2.85, -0.84), (0.42, 2.7, -0.82), (0.66, 2.5, -0.76)], [(-0.36, 3.15, -0.82), (-0.58, 2.95, -0.84), (-0.5, 2.75, -0.82), (-0.75, 2.6, -0.74)]):
        for u, v in zip(pts, pts[1:]):
            tubo(l, [u, v], [0.04], 0, 5, 1)
    # coração aceso
    pedra(l, (0, 2.86, 0.7), (0.4, 0.54, 0.18), 1, 1, 9, (0, 0, 45), borda=0, torto=0.03)

    h = parte('g_vulcao_cabeca')
    e = parte('g_vulcao_cabeca_luz')
    pedra(h, (0, 0.46, -0.04), (1.0, 0.86, 0.86), 0, 1, 41, afina=0.9, borda=0.05, torto=0.04)
    pedra(h, (0, -0.1, 0.24), (0.98, 0.34, 0.8), 2, 3, 46, (6, 0, 0), afina=0.72, borda=0.045, torto=0.04)  # queixo
    pedra(h, (0, 0.4, 0.45), (0.17, 0.24, 0.16), 2, 3, 48, afina=1.4, borda=0.025, torto=0.04)
    f.prisma(e, [(-0.42, 0.24), (-0.36, 0.02), (0.36, 0.02), (0.42, 0.24), (0.2, 0.19), (0, 0.22), (-0.2, 0.19)][::1], 0.16, 0, 0.42, 0)  # boca de fornalha
    f.prisma(e, [(-0.3, 0.15), (-0.27, 0.03), (0.27, 0.03), (0.3, 0.15)], 0.16, 1, 0.43, 0)
    for i in range(4):
        x = -0.27 + i * 0.18
        cone(h, (x, 0.09, 0.54), 0.075, 0.006, 0.17, 5, (0, 0, 0), 5)
        if i < 3:
            cone(h, (x + 0.09, 0.18, 0.51), 0.06, 0.006, 0.13, 5, (180, 0, 0), 5)
    for s in (-1, 1):
        forma(h, (s * 0.26, 0.5, 0.41), [(-s * 0.2, -0.07), (s * 0.05, -0.15), (s * 0.23, -0.03), (s * 0.26, 0.2), (-s * 0.16, 0.08)], 7, s * 6, 0, 0.02)
        forma(e, (s * 0.26, 0.5, 0.41), [(-s * 0.145, -0.045), (s * 0.05, -0.105), (s * 0.18, -0.01), (s * 0.2, 0.13), (-s * 0.11, 0.035)], 1, s * 6, 0, 0.04)
        pedra(h, (s * 0.27, 0.72, 0.4), (0.62, 0.17, 0.26), 2, 3, 44 + s, (10, s * 8, s * 20), borda=0.035, torto=0.04)  # sobrancelha brava
        tubo(h, [(s * 0.38, 0.68, 0.05), (s * 0.85, 0.8, 0.05), (s * 1.12, 1.12, 0.14), (s * 0.98, 1.56, 0.26)], [0.19, 0.18, 0.12, 0.006], 4, 10, 14)
        for (x, y, z, g, r_) in ((0.56, 0.74, 0.045, -72, 0.195), (0.78, 0.79, 0.045, -62, 0.185)):
            f.bola(h, (s * x, y, z), (r_ + 0.02, 0.045, r_ + 0.02), 5, (0, 0, s * g), 12, 6)
    # cabeleira de fogo
    for x, y, z, alto, larg, cor, inc, atras in ((0, 0.74, -0.22, 1.35, 0.34, 0, 0, -14), (-0.24, 0.72, -0.2, 1.0, 0.27, 2, 20, -10), (0.24, 0.72, -0.2, 1.05, 0.27, 2, -18, -10), (0, 0.74, -0.02, 0.85, 0.25, 1, 4, -8), (0.05, 0.55, -0.42, 1.0, 0.3, 2, 0, -46), (-0.16, 0.7, 0.05, 0.6, 0.18, 0, 14, 0), (0.17, 0.7, 0.05, 0.62, 0.18, 0, -14, 0)):
        chama(e, (x, y, z), alto, larg, cor, (atras, 0, inc))

    a = parte('g_vulcao_braco')
    al = parte('g_vulcao_braco_luz')
    bola(al, (0, -0.45, 0), (0.29, 0.55, 0.29), 0, seg=10, aneis=8)
    pedra(a, (0, -0.22, 0), (0.7, 0.44, 0.72), 0, 1, 91, borda=0.045)
    pedra(a, (0, -0.64, 0), (0.64, 0.32, 0.66), 2, 3, 92, borda=0.045)
    b = parte('g_vulcao_antebraco')
    bl = parte('g_vulcao_antebraco_luz')
    bola(bl, (0.02, -0.5, 0.04), (0.42, 0.66, 0.42), 0, seg=12, aneis=9)
    pedra(b, (0.02, -0.22, 0.03), (0.92, 0.46, 0.92), 0, 1, 93, afina=1.05, borda=0.055)
    pedra(b, (0.03, -0.68, 0.05), (1.04, 0.38, 1.02), 0, 1, 95, borda=0.055)
    for i, (y, k) in enumerate(((-0.1, 0.5), (-0.42, 0.44), (-0.72, 0.36))):
        cone(b, (0.52, y, 0.0), 0.15, 0.008, k, 2, (0, 0, -62), 5)
    pedra(b, (0, -1.1, 0.08), (0.84, 0.42, 0.8), 2, 3, 97, borda=0.05)
    for i in range(3):
        pedra(b, (-0.24 + i * 0.26, -1.2, 0.46), (0.26, 0.42, 0.28), 0, 1, 100 + i, (14, 0, 0), borda=0.032, torto=0.06)
        pedra(bl, (-0.24 + i * 0.26, -1.06, 0.6), (0.13, 0.1, 0.06), 1, 1, 8, (-14, 0, 0), borda=0, torto=0.03)
    pedra(b, (-0.42, -1.06, 0.28), (0.24, 0.34, 0.4), 0, 1, 104, (0, 20, -14), borda=0.032)

    for pts in ([(-0.3, -0.1, 0.5), (-0.1, -0.24, 0.52), (0.08, -0.12, 0.52), (0.34, -0.3, 0.49)], [(-0.36, -0.6, 0.58), (-0.12, -0.76, 0.59), (0.1, -0.62, 0.59), (0.4, -0.76, 0.56)],
                [(0.5, -0.25, -0.3), (0.52, -0.05, -0.1), (0.51, -0.28, 0.1), (0.5, -0.12, 0.35)]):
        for u, v in zip(pts, pts[1:]):
            tubo(bl, [u, v], [0.036], 0, 5, 1)
    q = parte('g_vulcao_coxa')
    ql = parte('g_vulcao_coxa_luz')
    for u, v in (((-0.2, -0.05, 0.41), (0.02, -0.22, 0.42)), ((0.02, -0.22, 0.42), (-0.08, -0.38, 0.42)), ((-0.08, -0.38, 0.42), (0.18, -0.55, 0.41))):
        tubo(ql, [u, v], [0.036], 0, 5, 1)
    pedra(q, (0, -0.3, 0), (0.72, 0.8, 0.8), 0, 1, 111, borda=0.05)
    k = parte('g_vulcao_canela')
    kl = parte('g_vulcao_canela_luz')
    bola(kl, (0, -0.1, 0), (0.3, 0.3, 0.32), 0, seg=10, aneis=7)
    pedra(k, (0, -0.4, 0), (0.86, 0.5, 0.9), 2, 3, 113, afina=1.15, borda=0.05)
    pedra(k, (0, 0.04, 0.32), (0.46, 0.44, 0.32), 0, 1, 118, (0, 0, 0), borda=0.035)
    pedra(k, (0.02, -0.68, 0.16), (0.98, 0.34, 1.2), 0, 1, 114, afina=1.08, borda=0.05, torto=0.05)
    for i in range(3):
        cone(k, (-0.3 + i * 0.31, -0.74, 0.86), 0.13, 0.008, 0.4, 5, (78, 0, 0), 5)


def main(saida):
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    for g in (montanha, ciclope, vulcao):
        g()
    linhas, total = [], {}
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        total[nome.split('_')[1]] = total.get(nome.split('_')[1], 0) + m
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    print('triângulos', total)
    Path(saida).write_text('Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')


if __name__ == '__main__':
    main(sys.argv[1])
