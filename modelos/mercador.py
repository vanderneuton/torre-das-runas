"""Modela no Blender o Mercador Viajante, a tenda dele e as sete ofertas, e grava as formas em src/js/08-mercador-blender.js.

Uso: python modelos/mercador.py
Usa as ferramentas dos familiares (familiares.py) e o mesmo formato. As cores de verdade ficam em 16-mercador-artes.js.
"""
import math
import random
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
from familiares import Vector, bloco, bola, chapa, cone, cristal, parte, pena, prisma, tubo

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-mercador-blender.js'
OMBRO = (-0.5, 1.3, 0.1)  # onde o braço que acena gira


def anel(p, onde, rx, rz, g, cor, n=24, lados=7):
    x, y, z = onde
    tubo(p, [(x + math.sin(a) * rx, y, z + math.cos(a) * rz) for a in (i / n * math.tau for i in range(n))], [g], cor, lados, fechado=True)


def roda(r, n=24, x=0.0, y=0.0):
    return [(x + math.cos(i / n * math.tau) * r, y + math.sin(i / n * math.tau) * r) for i in range(n)]


def moeda(p, x, y, z, r, cor, clara, rot=(0, 0, 0)):
    cone(p, (x, y, z), r, r, r * 0.34, cor, rot, 16, r * 0.1, clara)


# ---------- Mercador (pés em y = 0): 0 casaco · 1 casaco claro · 2 pele · 3 nariz e bochecha · 4 barba · 5 barba clara · 6 couro · 7 couro claro
# 8 ouro · 9 chapéu · 10 pena e faixa · 11 preto · 12 branco · 13 tapete · 14 tapete claro · 15 luz ----------
def mercador():
    c = parte('mer_corpo')
    for s in (-1, 1):  # botas
        bola(c, (s * 0.25, 0.1, 0.2), (0.2, 0.13, 0.32), 6, (0, s * 10, 0), 12, 7)
    tubo(c, [(0, 0.14, 0), (0, 0.5, 0.02), (0, 0.95, 0.02), (0, 1.3, 0), (0, 1.5, 0)], [0.64, 0.67, 0.6, 0.47, 0.26], 0, 22, 14)
    anel(c, (0, 0.16, 0), 0.63, 0.63, 0.06, 1, 28)
    bola(c, (0, 0.86, 0.2), (0.4, 0.62, 0.5), 12, seg=16, aneis=11)  # camisa no meio do casaco aberto
    for s in (-1, 1):  # beiras do casaco
        tubo(c, [(s * 0.14, 1.42, 0.36), (s * 0.31, 1.12, 0.57), (s * 0.4, 0.78, 0.57), (s * 0.4, 0.42, 0.55), (s * 0.34, 0.16, 0.57)], [0.055, 0.065, 0.065, 0.06, 0.055], 1, 7, 12)
    anel(c, (0, 0.72, 0.05), 0.66, 0.665, 0.075, 6, 28)
    bloco(c, (0, 0.72, 0.745), (0.24, 0.2, 0.07), 8, borda=0.025)
    bloco(c, (0, 0.72, 0.775), (0.12, 0.09, 0.05), 6, borda=0.01)
    bola(c, (0.42, 0.58, 0.56), (0.16, 0.18, 0.11), 7, (0, 35, 0), 12, 8)  # bolsinha de moedas
    anel(c, (0.42, 0.71, 0.57), 0.07, 0.05, 0.025, 8, 12, 5)
    # mochila enorme, com o tapete enrolado em cima
    bloco(c, (0, 1.12, -0.62), (1.24, 1.2, 0.62), 6, borda=0.12, borda_cor=7)
    bloco(c, (0, 1.6, -0.62), (1.34, 0.3, 0.72), 7, borda=0.07)
    for s in (-1, 1):
        tubo(c, [(s * 0.3, 1.5, -0.3), (s * 0.42, 1.44, 0.12), (s * 0.45, 1.1, 0.36), (s * 0.55, 0.8, 0.1)], [0.065], 6, 6, 9)
        bloco(c, (s * 0.7, 0.95, -0.58), (0.2, 0.5, 0.42), 7, borda=0.06)
    tubo(c, [(-0.98, 2.0, -0.62), (0.98, 2.0, -0.62)], [0.25], 13, 16, 1)
    for s in (-1, 1):
        for x in (0.42, 0.72):
            tubo(c, [(s * x - 0.05, 2.0, -0.62), (s * x + 0.05, 2.0, -0.62)], [0.265], 14, 16, 1)
        for r in (0.18, 0.09):  # a voltinha do rolo nas pontas
            tubo(c, [(s * 0.99, 2.0 + math.cos(a) * r, -0.62 + math.sin(a) * r) for a in (i / 14 * math.tau for i in range(14))], [0.022], 14, 5, fechado=True)
    # vara com a lanterna
    tubo(c, [(0.6, 0.9, -0.42), (0.68, 1.8, -0.4), (0.78, 2.45, -0.3), (1.0, 2.62, 0.0), (1.12, 2.5, 0.16)], [0.05, 0.05, 0.045, 0.04, 0.035], 6, 7, 14)
    L = Vector((1.12, 2.12, 0.18))
    tubo(c, [L + Vector((0, 0.38, 0)), L + Vector((0, 0.2, 0))], [0.02], 8, 5, 1)
    cone(c, L + Vector((0, 0.17, 0)), 0.18, 0.05, 0.13, 8, lados=8)
    bola(c, L, (0.13, 0.16, 0.13), 15, seg=10, aneis=8)
    cone(c, L + Vector((0, -0.17, 0)), 0.16, 0.16, 0.06, 8, lados=8)
    for a in range(4):
        g = a / 4 * math.tau + 0.78
        tubo(c, [L + Vector((math.sin(g) * 0.14, -0.15, math.cos(g) * 0.14)), L + Vector((math.sin(g) * 0.14, 0.13, math.cos(g) * 0.14))], [0.018], 8, 5, 1)
    # braço de descanso, apoiado na frente
    tubo(c, [(0.42, 1.34, 0.06), (0.7, 1.06, 0.2), (0.62, 0.92, 0.55)], [0.16, 0.18, 0.2], 0, 12, 8)
    tubo(c, [(0.625, 0.925, 0.5), (0.612, 0.915, 0.6)], [0.215], 1, 12, 1)
    bola(c, (0.58, 0.92, 0.7), (0.13, 0.1, 0.14), 2, seg=11, aneis=8)
    for i in range(3):
        bola(c, (0.5 + i * 0.07, 0.89, 0.81), (0.04, 0.045, 0.07), 2, seg=8, aneis=6)
    # cabeça
    bola(c, (0, 1.78, 0.12), (0.41, 0.4, 0.37), 2, seg=20, aneis=13)
    for s in (-1, 1):
        bola(c, (s * 0.41, 1.77, 0.1), (0.08, 0.12, 0.08), 3, seg=9, aneis=7)
        bola(c, (s * 0.25, 1.72, 0.41), (0.085, 0.065, 0.04), 3, (0, s * 32, 0), 10, 6)
    # barba farta em mechas e bigode que enrola
    bola(c, (0, 1.52, 0.27), (0.36, 0.25, 0.25), 4, seg=16, aneis=10)
    for x, y, z, k, g in ((-0.3, 1.6, 0.22, 0.4, -16), (0.3, 1.6, 0.22, 0.4, 16), (-0.18, 1.53, 0.4, 0.46, -9), (0.18, 1.53, 0.4, 0.46, 9), (0, 1.5, 0.45, 0.52, 0)):
        pena(c, (x, y, z), k, 0.14, 4 if x else 5, (-6, 0, g), 0.1, 10, 8)
    for s in (-1, 1):
        tubo(c, [(s * 0.01, 1.655, 0.545), (s * 0.15, 1.61, 0.55), (s * 0.3, 1.63, 0.46), (s * 0.4, 1.74, 0.4), (s * 0.35, 1.8, 0.42)], [0.06, 0.085, 0.066, 0.04, 0.012], 5, 8, 14)
    bola(c, (0, 1.745, 0.54), (0.105, 0.095, 0.1), 3, seg=12, aneis=8)
    # chapéu de viajante: aba larga com um lado dobrado para cima
    bola(c, (0, 2.03, 0.08), (0.74, 0.055, 0.68), 9, (-7, 0, 0), 28, 6, lambda x, y, z: (x, y + 3.6 * max(0, abs(x) - 0.45) ** 1.5, z))
    tubo(c, [(0, 2.02, 0.07), (0, 2.2, 0.05), (0, 2.4, 0.03), (0, 2.5, 0.02)], [0.42, 0.4, 0.34, 0.1], 9, 18, 9)
    anel(c, (0, 2.12, 0.06), 0.42, 0.42, 0.055, 10, 24)
    bola(c, (-0.3, 2.14, 0.37), (0.09, 0.09, 0.04), 8, (0, -38, 0), 12, 7)
    for k, (comp, g) in enumerate(((0.72, 158), (0.55, 138))):
        pena(c, (-0.32, 2.14, 0.32), comp, 0.11, 10 if not k else 12, (-14, 0, -g), 0.035, 9, 8)

    o = parte('mer_olhos')  # some e volta quando ele pisca: 0 preto · 1 branco
    for s in (-1, 1):
        bola(o, (s * 0.155, 1.86, 0.465), (0.066, 0.092, 0.035), 0, (-6, s * 18, 0), 14, 9)
        bola(o, (s * 0.155 - 0.02, 1.892, 0.5), (0.024, 0.03, 0.012), 1, (0, s * 18, 0), 8, 6)
        tubo(c, [(s * 0.07, 1.965, 0.49), (s * 0.17, 2.0, 0.475), (s * 0.27, 1.965, 0.42)], [0.026, 0.042, 0.02], 4, 6, 6)

    b = parte('mer_braco')  # origem no ombro; levantado, mostrando uma moeda
    tubo(b, [(0.06, 0.02, -0.02), (-0.24, -0.12, 0.06), (-0.44, 0.12, 0.16)], [0.16, 0.18, 0.2], 0, 12, 9)
    tubo(b, [(-0.41, 0.085, 0.147), (-0.475, 0.165, 0.18)], [0.215], 1, 12, 1)
    bola(b, (-0.53, 0.25, 0.2), (0.12, 0.14, 0.09), 2, (0, 0, 32), 11, 8)
    moeda(b, -0.62, 0.47, 0.22, 0.19, 8, 15, (90, 0, 0))
    bola(b, (-0.62, 0.47, 0.265), (0.075, 0.1, 0.02), 15, seg=4, aneis=2)
    for i, (x, y) in enumerate(((-0.66, 0.31), (-0.58, 0.33), (-0.5, 0.35))):
        bola(b, (x, y, 0.29), (0.038, 0.075, 0.042), 2, (0, 0, 10), 8, 6)


# ---------- Tenda (câmera de frente, chão em y = 0) ----------
def tenda():
    # pano do fundo e teto: 0 pano · 1 pano claro · 2 barra · 3 franja
    c = parte('mer_t_pano')
    for i in range(18):  # listras largas, cada uma com a sua barriga
        x = -5.1 + i * 0.6
        tubo(c, [(x, -0.2, -1.5), (x, 2.9, -1.5)], [0.34], i % 2, 10, 1)
    for i in range(20):  # beira do toldo em ondas, na frente de tudo
        x = -4.75 + i * 0.5
        k = 1 if i % 2 else 2
        bloco(c, (x, 2.46, 0.4), (0.5, 0.34, 0.06), k, borda=0)
        cone(c, (x, 2.29, 0.4), 0.25, 0.25, 0.06, k, (90, 0, 0), 18)
        bola(c, (x, 2.02, 0.41), (0.04, 0.05, 0.04), 3, seg=8, aneis=6)
    # estante: 0 madeira · 1 madeira clara · 2 a 6 cores dos potes · 7 ouro · 8 rolha
    c = parte('mer_t_estante')
    r = random.Random(8)
    for X, W in ((-2.35, 2.3), (2.95, 1.7)):
        for s in (-1, 1):
            bloco(c, (X + s * W / 2, 1.0, -0.95), (0.13, 2.06, 0.4), 0, borda=0.03, borda_cor=1)
        bloco(c, (X, 1.0, -1.12), (W, 2.0, 0.05), 0, borda=0)
        for y in (0.62, 1.22, 1.82):
            bloco(c, (X, y, -0.92), (W + 0.04, 0.09, 0.46), 1, borda=0.02)
            if y > 1.5:
                continue
            x, k = X - W / 2 + 0.22, r.randrange(5)
            while x < X + W / 2 - 0.16:
                cor = 2 + k % 5
                t = (k * 2 + int(y * 10)) % 4
                if t == 0:  # frasco redondo
                    bola(c, (x, y + 0.2, -0.84), (0.14, 0.15, 0.13), cor, seg=12, aneis=8)
                    tubo(c, [(x, y + 0.32, -0.84), (x, y + 0.42, -0.84)], [0.05], cor, 8, 1)
                    tubo(c, [(x, y + 0.42, -0.84), (x, y + 0.47, -0.84)], [0.062], 8, 8, 1)
                elif t == 1:  # vaso
                    tubo(c, [(x, y + 0.05, -0.84), (x, y + 0.18, -0.84), (x, y + 0.32, -0.84), (x, y + 0.4, -0.84)], [0.09, 0.15, 0.09, 0.12], cor, 12, 9)
                    anel(c, (x, y + 0.24, -0.84), 0.14, 0.14, 0.022, 7, 14, 5)
                elif t == 2:  # livros
                    for j in range(3):
                        bloco(c, (x - 0.09 + j * 0.095, y + 0.22 - j % 2 * 0.02, -0.84), (0.085, 0.36 - j % 2 * 0.05, 0.26), 2 + (k + j) % 5, borda=0.012)
                else:  # caixinha
                    bloco(c, (x, y + 0.15, -0.84), (0.28, 0.21, 0.24), cor, borda=0.025)
                    bloco(c, (x, y + 0.2, -0.71), (0.07, 0.08, 0.03), 7, borda=0)
                x += 0.38
                k += 1 + r.randrange(2)
    # lanternas penduradas: 0 ferro · 1 a 3 cores · 4 brilho
    c = parte('mer_t_lanterna')
    for x, y, k, e in ((-0.5, 1.72, 1, 1.0), (2.25, 1.78, 2, 0.9), (-3.45, 1.7, 3, 0.95)):
        tubo(c, [(x, 2.8, 0.1), (x, y + 0.2 * e, 0.1)], [0.018], 0, 5, 1)
        cone(c, (x, y + 0.2 * e, 0.1), 0.13 * e, 0.05, 0.09, 0, lados=10)
        bola(c, (x, y, 0.1), (0.19 * e, 0.18 * e, 0.19 * e), k, seg=14, aneis=9)
        for g in range(6):
            a = g / 6 * math.tau
            tubo(c, [(x + math.sin(a) * 0.196 * e * math.cos(b), y + 0.186 * e * math.sin(b), 0.1 + math.cos(a) * 0.196 * e * math.cos(b)) for b in (-1.2, -0.6, 0, 0.6, 1.2)], [0.012], 0, 4, 8)
        bola(c, (x - 0.05, y + 0.05, 0.1 + 0.175 * e), (0.045, 0.06, 0.02), 4, seg=8, aneis=6)
        cone(c, (x, y - 0.19 * e, 0.1), 0.05, 0.1 * e, 0.06, 0, lados=10)
        tubo(c, [(x, y - 0.21 * e, 0.1), (x, y - 0.36 * e, 0.1)], [0.022, 0.034], k, 6, 2)


# ---------- Balcão, na frente do mercador: 0 madeira · 1 madeira clara · 2 toalha · 3 barra da toalha · 4 ouro · 5 ouro claro · 6 cristal
# 7 cristal claro · 8 bola de vidro · 9 brilho · 10 mapa ----------
def balcao():
    c = parte('mer_balcao')
    bloco(c, (0, 0.2, 1.0), (9.4, 0.8, 0.5), 0, borda=0.03)
    for i in range(20):
        bloco(c, (-4.75 + i * 0.5, 0.18, 1.27), (0.46, 0.8, 0.05), 0 if i % 2 else 1, borda=0.02)
    bloco(c, (0, 0.64, 1.02), (9.6, 0.11, 0.72), 1, borda=0.03)
    for i in range(7):  # toalha em pontas
        x = 0.05 + i * 0.36
        prisma(c, [(x, 0.7), (x, 0.42), (x + 0.18, 0.2), (x + 0.36, 0.42), (x + 0.36, 0.7)], 0.05, 2, 1.4, 0.0)
        tubo(c, [(x, 0.42, 1.43), (x + 0.18, 0.2, 1.43), (x + 0.36, 0.42, 1.43)], [0.024], 3, 5, 2)
        bola(c, (x + 0.18, 0.16, 1.43), (0.035, 0.05, 0.035), 4, seg=8, aneis=6)
    bloco(c, (1.31, 0.705, 1.03), (2.52, 0.03, 0.76), 2, borda=0.0)
    # pilhas de moedas
    for x, z, n in ((0.12, 1.12, 4), (0.36, 1.2, 2), (-0.12, 1.22, 1)):
        for i in range(n):
            moeda(c, x + (i % 2) * 0.015, 0.745 + i * 0.062, z, 0.12, 4, 5)
    # balança
    X, Z = 2.45, 1.05
    cone(c, (X, 0.74, Z), 0.2, 0.15, 0.08, 4, lados=16, borda=0.015, borda_cor=5)
    tubo(c, [(X, 0.76, Z), (X, 1.36, Z)], [0.035], 4, 8, 1)
    bola(c, (X, 1.39, Z), (0.06, 0.06, 0.06), 5, seg=10, aneis=7)
    tubo(c, [(X - 0.36, 1.26, Z), (X, 1.33, Z), (X + 0.36, 1.36, Z)], [0.026], 4, 7, 8)
    for s, y in ((-1, 1.26), (1, 1.36)):
        px, py = X + s * 0.36, y - 0.36
        for d in (-0.13, 0.13):
            tubo(c, [(px, y, Z), (px + d, py + 0.03, Z)], [0.01], 5, 4, 1)
        bola(c, (px, py, Z), (0.17, 0.06, 0.17), 4, seg=14, aneis=6, forma=lambda x, y_, z: (x, min(y_, 0.25), z))
    for g, h in ((14, 0.26), (-16, 0.22), (0, 0.32)):
        cristal(c, (X - 0.36, 0.91, Z), h, 0.06, (6, 7, 7), (0, 20, g))
    # bola de cristal
    cone(c, (-0.95, 0.75, 1.05), 0.2, 0.13, 0.12, 4, lados=16, borda=0.02, borda_cor=5)
    bola(c, (-0.95, 1.0, 1.05), (0.24, 0.24, 0.24), 8, seg=18, aneis=12)
    bola(c, (-1.03, 1.09, 1.25), (0.055, 0.07, 0.025), 9, (0, -18, 30), 9, 6)
    # rolos de mapa e um frasco, na ponta que só aparece no computador
    for x, y, k in ((-2.3, 0.78, 10), (-2.12, 0.78, 10), (-2.21, 0.92, 10)):
        tubo(c, [(x - 0.1, y, 0.8), (x + 0.06, y, 1.34)], [0.08], k, 10, 1)
        tubo(c, [(x - 0.03, y, 1.03), (x - 0.01, y, 1.11)], [0.088], 2, 10, 1)
    bola(c, (-1.65, 0.86, 1.08), (0.15, 0.16, 0.14), 6, seg=12, aneis=8)
    tubo(c, [(-1.65, 0.98, 1.08), (-1.65, 1.12, 1.08)], [0.055], 7, 8, 1)
    tubo(c, [(-1.65, 1.12, 1.08), (-1.65, 1.18, 1.08)], [0.066], 0, 8, 1)


# ---------- As ofertas (cabem num quadro de -1,1 a 1,1) ----------
def ofertas():
    # poção: 0 vidro · 1 líquido · 2 líquido claro · 3 rolha · 4 ouro · 5 brilho
    c = parte('of_pocao')
    raso = lambda x, y, z: (x, min(y, 0.22 + 0.05 * math.sin(x * 5)), z)
    bola(c, (0, -0.32, 0), (0.68, 0.64, 0.56), 0, seg=24, aneis=15)
    bola(c, (0, -0.32, 0.03), (0.665, 0.625, 0.58), 1, seg=26, aneis=17, forma=raso)
    tubo(c, [(0, 0.18, 0), (0, 0.4, 0), (0, 0.62, 0)], [0.27, 0.2, 0.22], 0, 14, 6)
    anel(c, (0, 0.33, 0), 0.23, 0.23, 0.05, 4, 20)
    anel(c, (0, 0.63, 0), 0.22, 0.22, 0.05, 4, 20)
    cone(c, (0, 0.78, 0), 0.16, 0.2, 0.26, 3, lados=12, borda=0.03)
    for x, y, r in ((-0.26, -0.46, 0.11), (0.1, -0.62, 0.08), (0.3, -0.36, 0.13), (-0.02, -0.32, 0.075)):
        bola(c, (x, y, 0.53 - 0.3 * abs(x)), (r, r, 0.06), 2, (0, x * 60, 0), 12, 8)
    tubo(c, [(-0.5, -0.02, 0.36), (-0.58, -0.22, 0.34), (-0.57, -0.42, 0.34)], [0.02, 0.045, 0.02], 5, 6, 8)
    for x, y, r in ((0.5, 0.42, 0.1), (0.68, 0.7, 0.07), (-0.52, 0.55, 0.075)):
        bola(c, (x, y, 0), (r, r, r), 2, seg=10, aneis=7)
    # saco: 0 pano · 1 dobra · 2 corda · 3 a 5 fragmento
    c = parte('of_saco')
    bola(c, (0, -0.4, 0), (0.74, 0.6, 0.56), 0, seg=22, aneis=14, forma=lambda x, y, z: (x * (1 - 0.2 * y), max(y, -0.86), z * (1 - 0.16 * y)))
    tubo(c, [(0, 0.05, 0), (0, 0.2, 0), (0, 0.4, 0)], [0.3, 0.26, 0.42], 0, 16, 8)
    for i in range(8):
        a = i / 8 * math.tau + 0.2
        tubo(c, [(math.sin(a) * 0.27, 0.2, math.cos(a) * 0.27), (math.sin(a) * 0.42, 0.42, math.cos(a) * 0.42)], [0.045, 0.06], 1, 6, 3)
    anel(c, (0, 0.18, 0), 0.29, 0.29, 0.06, 2, 20)
    for s in (-1, 1):
        tubo(c, [(0.05, 0.16, 0.33), (s * 0.12 + 0.05, 0.0, 0.42), (s * 0.16 + 0.05, -0.14, 0.5)], [0.04, 0.035, 0.05], 2, 6, 6)
    for x, h, g, z in ((-0.17, 0.52, 20, 0.02), (0.18, 0.56, -20, 0.0), (0, 0.72, 2, 0.08)):
        cristal(c, (x, 0.32, z), h, 0.17, (3, 4, 5), (0, 15, g))
    for x, h, g in ((-0.78, 0.34, 24), (0.8, 0.4, -18)):
        cristal(c, (x, -0.92, 0.36), h, 0.13, (3, 4, 5), (0, 25, g))
    prisma(c, [(0, -0.72), (0.2, -0.5), (0.13, -0.2), (-0.13, -0.2), (-0.2, -0.5)], 0.08, 4, 0.55, 0.03, 5, (-6, 0, 0))
    # caixa misteriosa: 0 caixa · 1 caixa clara · 2 ouro · 3 ouro claro · 4 luz de dentro · 5 estrela
    c = parte('of_reliq')
    bloco(c, (0, -0.42, 0), (1.42, 0.92, 1.0), 0, borda=0.06, borda_cor=1)
    for s in (-1, 1):
        bloco(c, (s * 0.6, -0.42, 0), (0.2, 0.98, 1.06), 2, borda=0.03, borda_cor=3)
    bloco(c, (0, 0.06, 0), (1.3, 0.1, 0.9), 4, borda=0)
    lid = (-24, 0, 0)
    M = f.girar(lid)
    for o, t, k, b in (((0, 0.13, 0.5), (1.54, 0.28, 1.1), 0, 1), ((-0.6, 0.13, 0.5), (0.22, 0.34, 1.16), 2, 3), ((0.6, 0.13, 0.5), (0.22, 0.34, 1.16), 2, 3)):
        bloco(c, Vector((0, 0.1, -0.52)) + M @ Vector(o), t, k, lid, 0.05, b)
    tubo(c, [(-0.19, -0.22, 0.54), (-0.15, -0.09, 0.55), (0.02, -0.05, 0.55), (0.18, -0.15, 0.55), (0.12, -0.31, 0.55), (0.01, -0.4, 0.55), (0.0, -0.53, 0.55)], [0.07], 3, 8, 22)
    bola(c, (0, -0.71, 0.55), (0.085, 0.085, 0.06), 3, seg=12, aneis=8)
    for x, y, r in ((-0.86, 0.42, 0.13), (0.88, 0.5, 0.1)):
        prisma(c, [(x + math.sin(i / 8 * math.tau) * (r if i % 2 == 0 else r * 0.36), y + math.cos(i / 8 * math.tau) * (r if i % 2 == 0 else r * 0.36)) for i in range(8)][::-1], 0.06, 5, 0.3, 0.0)
    # ampulheta: 0 madeira · 1 madeira clara · 2 vidro · 3 areia de mana · 4 areia clara · 5 ouro
    c = parte('of_ampulheta')
    for s in (-1, 1):
        cone(c, (0, s * 0.88, 0), 0.66, 0.66, 0.18, 0, lados=20, borda=0.045, borda_cor=1)
        cone(c, (0, s * 0.74, 0), 0.52, 0.52, 0.1, 5, lados=20, borda=0.02)
        tubo(c, [(0, s * 0.7, 0), (0, s * 0.52, 0), (0, s * 0.24, 0), (0, 0, 0)], [0.45, 0.47, 0.32, 0.075], 2, 18, 12)
    for a in (45, 135, 225, 315):
        g = math.radians(a)
        x, z = math.sin(g) * 0.58, math.cos(g) * 0.5
        tubo(c, [(x, -0.8, z), (x, -0.3, z), (x, 0, z), (x, 0.3, z), (x, 0.8, z)], [0.055, 0.05, 0.075, 0.05, 0.055], 5, 8, 12)
    tubo(c, [(0, 0.38, 0.02), (0, 0.22, 0.02), (0, 0.02, 0.02)], [0.43, 0.33, 0.085], 3, 18, 8)
    tubo(c, [(0, -0.7, 0.02), (0, -0.52, 0.02), (0, -0.32, 0.02)], [0.465, 0.475, 0.32], 3, 18, 6)
    bola(c, (0, -0.33, 0.02), (0.33, 0.14, 0.34), 4, seg=16, aneis=8)
    tubo(c, [(0, 0.02, 0.09), (0, -0.3, 0.12)], [0.03], 4, 6, 2)
    for x, y, r in ((-0.15, -0.55, 0.05), (0.12, -0.48, 0.04), (0.02, 0.25, 0.045)):
        bola(c, (x, y, 0.42), (r, r, 0.04), 4, seg=4, aneis=2)
    # pergaminho: 0 papel · 1 papel escuro · 2 bastão · 3 ouro · 4 marca · 5 fita
    c = parte('of_pergaminho')
    chapa(c, lambda u, v: (-0.62 + u * 1.24, 0.72 - v * 1.44, 0.1 * math.sin(v * math.tau)), 4, 16, 0.05)
    for s in (-1, 1):
        tubo(c, [(-0.66, s * 0.76, 0.0), (0.66, s * 0.76, 0.0)], [0.15], 1, 14, 1)
        tubo(c, [(-0.86, s * 0.76, 0.0), (0.86, s * 0.76, 0.0)], [0.075], 2, 10, 1)
        for t in (-1, 1):
            bola(c, (t * 0.9, s * 0.76, 0), (0.1, 0.12, 0.12), 3, seg=12, aneis=8)
    tubo(c, [(math.cos(a) * 0.5, math.sin(a) * 0.5, 0.0 - 0.1 * math.sin(math.sin(a) * 0.5 / 1.44 * math.tau) + 0.045) for a in (i / 36 * math.tau for i in range(36))], [0.034], 4, 6, fechado=True)
    bola(c, (0, -0.12, 0.12), (0.2, 0.17, 0.08), 4, seg=14, aneis=8)  # pegada do familiar
    for x, y, g in ((-0.25, 0.08, 24), (-0.09, 0.21, 8), (0.09, 0.21, -8), (0.25, 0.08, -24)):
        bola(c, (x, y, 0.06), (0.075, 0.11, 0.13), 4, (0, 0, g), 10, 7)
    for x, g in ((0.4, -10), (0.54, 12)):
        prisma(c, [(x - 0.08, -0.62), (x - 0.08, -1.04), (x, -0.96), (x + 0.08, -1.04), (x + 0.08, -0.62)], 0.05, 5, 0.2, 0.01)
    cone(c, (0.47, -0.6, 0.22), 0.18, 0.18, 0.08, 5, (90, 0, 0), 14, 0.03, 3)
    # nuvem engarrafada: 0 vidro · 1 nuvem · 2 sombra da nuvem · 3 rolha · 4 ouro · 5 gota · 6 brilho
    c = parte('of_garrafa')
    tubo(c, [(0, -0.98, 0), (0, -0.86, 0), (0, -0.2, 0), (0, 0.18, 0), (0, 0.42, 0), (0, 0.66, 0)], [0.56, 0.66, 0.68, 0.56, 0.27, 0.25], 0, 24, 22)
    anel(c, (0, 0.42, 0), 0.27, 0.27, 0.05, 4, 20)
    anel(c, (0, 0.67, 0), 0.26, 0.26, 0.05, 4, 20)
    cone(c, (0, 0.82, 0), 0.19, 0.23, 0.26, 3, lados=12, borda=0.03)
    for x, y, r, k in ((-0.3, -0.2, 0.2, 1), (0.02, -0.08, 0.28, 1), (0.32, -0.2, 0.19, 1), (-0.14, -0.3, 0.18, 2), (0.16, -0.3, 0.18, 2)):
        bola(c, (x, y, (0.6 if k == 2 else 0.68) - abs(x) * 0.5), (r, r * 0.9, 0.17), k, seg=14, aneis=9)
    for x, y in ((-0.28, -0.6), (0.0, -0.68), (0.28, -0.6)):
        bola(c, (x, y, 0.72 - abs(x) * 0.4), (0.06, 0.13, 0.05), 5, (0, 0, -10), 10, 7, lambda a, b, d: (a * (1 - 0.6 * max(0, b)), b, d))
    tubo(c, [(-0.44, 0.16, 0.36), (-0.57, -0.04, 0.34)], [0.03, 0.04], 6, 6, 4)
    # mapa do tesouro: 0 papel · 1 papel escuro · 2 trilha · 3 X · 4 mata · 5 montanha · 6 neve · 7 ouro · 8 mar
    c = parte('of_mapa')
    onda = lambda x: 0.13 * abs(((x + 1.0) / 0.5) % 2 - 1) - 0.06
    for i in range(4):
        x0, x1 = -0.98 + i * 0.49, -0.98 + (i + 1) * 0.49
        d = 0.07
        y0, y1 = (d, 0) if i % 2 == 0 else (0, d)
        prisma(c, [(x0, -0.72 + y0), (x1, -0.72 + y1), (x1, 0.66 + y1), (x0, 0.66 + y0)], 0.06, i % 2, 0, 0.0)
    L = [(-0.78, -0.36), (-0.6, -0.12), (-0.36, -0.1), (-0.16, -0.32), (0.08, -0.38), (0.26, -0.18), (0.36, 0.04)]
    for (x, y), (x2, y2) in zip(L, L[1:]):
        for t in (0.1, 0.6):
            a, b = x + (x2 - x) * t, y + (y2 - y) * t
            tubo(c, [(a, b, 0.06), (a + (x2 - x) * 0.3, b + (y2 - y) * 0.3, 0.06)], [0.036], 2, 6, 1)
    for s in (-1, 1):
        tubo(c, [(0.55 - 0.17, 0.3 - s * 0.17, 0.09), (0.55 + 0.17, 0.3 + s * 0.17, 0.09)], [0.066], 3, 7, 1)
    for x, y, e in ((-0.62, 0.3, 1.0), (-0.32, 0.36, 0.8)):
        cone(c, (x, y, 0.05), 0.2 * e, 0.01, 0.42 * e, 5, lados=6)
        cone(c, (x, y + 0.13 * e, 0.06), 0.085 * e, 0.01, 0.17 * e, 6, lados=6)
    for x, y in ((0.62, -0.3), (0.78, -0.42), (0.6, -0.5)):
        cone(c, (x, y, 0.06), 0.11, 0.01, 0.26, 4, lados=8)
    prisma(c, roda(0.24, 20, -0.62, -0.72), 0.12, 7, 0.14, 0.03)  # bússola no canto
    prisma(c, roda(0.17, 20, -0.62, -0.72), 0.06, 0, 0.2, 0.0)
    prisma(c, [(-0.62, -0.58), (-0.67, -0.72), (-0.57, -0.72)], 0.04, 3, 0.25, 0.0)
    prisma(c, [(-0.62, -0.86), (-0.57, -0.72), (-0.67, -0.72)], 0.04, 5, 0.25, 0.0)


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    mercador()
    tenda()
    balcao()
    ofertas()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        print(nome, m, 'triângulos')
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas do Mercador Viajante, da tenda e das ofertas, geradas por modelos/mercador.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
