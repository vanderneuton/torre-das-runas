"""Modela no Blender os desenhos dos balões de aviso (notificações) e grava as formas em src/js/08-avisos-blender.js.

Uso: python modelos/avisos.py
Usa as ferramentas dos familiares (familiares.py) e o enquadramento dos ícones das abas (abas.py). Só entram aqui os desenhos que
o jogo ainda não tinha; os outros avisos usam os ícones que já existem. As cores de cada número ficam em ICO3D (16-artes-melhorias.js).
"""
import math
from pathlib import Path

import familiares as f  # traz o Blender
from abas import enquadra, estrela, suave
from familiares import bloco, bola, cone, cristal, parte, prisma, tubo

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-avisos-blender.js'
GIRO = f.Matrix.Rotation(0.22, 4, 'X') @ f.Matrix.Rotation(-0.36, 4, 'Y')  # o mesmo giro da foto em icones3d


def nuvem(c, y, cor, luz, e=1.0, x=0.0, z=0.0):
    for dx, dy, r in ((-0.6, 0, 0.36), (-0.2, 0.24, 0.46), (0.3, 0.16, 0.42), (0.66, -0.02, 0.32), (0.05, -0.08, 0.42)):
        bola(c, (x + dx * e, y + dy * e, z), (r * e, r * 0.9 * e, r * 0.85 * e), cor, seg=14, aneis=9)
    bola(c, (x - 0.26 * e, y + 0.44 * e, z + 0.27 * e), (0.2 * e, 0.11 * e, 0.09 * e), luz, (0, 0, 18), 10, 6)


# moldura do balão: aro de ouro com quatro gemas, de frente para quem olha: 0 ouro · 1 ouro claro · 2 ouro escuro · 3 gema · 4 gema clara
def moldura():
    c = parte('ic_av_moldura')
    n = 40
    aro = lambda r, z: [(math.cos(i * math.tau / n) * r, math.sin(i * math.tau / n) * r, z) for i in range(n)]
    tubo(c, aro(0.88, 0), [0.115], 0, 10, fechado=True)
    tubo(c, aro(0.79, 0.07), [0.04], 1, 8, fechado=True)
    tubo(c, aro(0.985, 0.02), [0.035], 2, 8, fechado=True)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        x, y = math.cos(a) * 0.89, math.sin(a) * 0.89
        cone(c, (x, y, 0.08), 0.18, 0.15, 0.14, 1, (90, 0, 0), 12, 0.03)
        bola(c, (x, y, 0.17), (0.105, 0.105, 0.08), 3, seg=12, aneis=7)
        bola(c, (x - 0.03, y + 0.035, 0.235), (0.035, 0.035, 0.02), 4, seg=6, aneis=4)


# barraca do mercador: 0 madeira · 1 madeira clara · 2 lona · 3 lona clara · 4 ouro · 5 poção · 6 pano
def merc():
    c = parte('ic_av_merc')
    for x in (-0.78, 0.78):
        bloco(c, (x, -0.1, 0.1), (0.13, 1.5, 0.13), 0, borda=0.03)
    bloco(c, (0, -0.62, 0.1), (1.72, 0.56, 0.6), 0, borda=0.05)
    bloco(c, (0, -0.31, 0.12), (1.9, 0.13, 0.76), 1, borda=0.04)
    for x in (-0.5, 0, 0.5):
        bloco(c, (x, -0.64, 0.41), (0.4, 0.4, 0.05), 1, borda=0.03)
    for i in range(6):  # toldo listrado com a barra redonda
        x, k = -0.83 + i * 0.332, 2 + i % 2
        bloco(c, (x, 0.66, 0.16), (0.335, 0.14, 0.92), k, (24, 0, 0), borda=0.02)
        prisma(c, [(x - 0.166, 0.52), (x - 0.13, 0.3), (x, 0.22), (x + 0.13, 0.3), (x + 0.166, 0.52)], 0.1, k, 0.56, 0.02)
    bola(c, (-0.46, -0.1, 0.24), (0.17, 0.17, 0.17), 5, seg=12, aneis=8)
    cone(c, (-0.46, 0.09, 0.24), 0.06, 0.06, 0.14, 1, lados=8)
    for x, y in ((0.1, -0.2), (0.12, -0.12), (0.1, -0.04)):
        cone(c, (x, y, 0.26), 0.16, 0.16, 0.07, 4, lados=14, borda=0.015)
    bola(c, (0.54, -0.1, 0.24), (0.2, 0.17, 0.17), 6, seg=12, aneis=8)
    cone(c, (0.54, 0.09, 0.24), 0.06, 0.12, 0.12, 6, lados=10)


# tempestade: 0 nuvem · 1 nuvem clara · 2 gota · 3 raio · 4 raio claro
def chuva():
    c = parte('ic_av_chuva')
    prisma(c, [(0.16, 0.1), (-0.26, -0.44), (0.0, -0.44), (-0.14, -1.0), (0.38, -0.26), (0.1, -0.26), (0.34, 0.1)], 0.2, 3, 0.1, 0.05, 4)
    for x, y in ((-0.6, -0.42), (-0.38, -0.82), (0.66, -0.42), (0.5, -0.84)):
        tubo(c, [(x + 0.09, y + 0.22, 0), (x + 0.02, y + 0.05, 0), (x - 0.02, y - 0.06, 0)], [0.01, 0.075, 0.1], 2, 8)
        bola(c, (x - 0.02, y - 0.06, 0), (0.1, 0.1, 0.1), 2, seg=8, aneis=6)
    nuvem(c, 0.3, 0, 1, 1.05)


# boneco de neve: 0 neve · 1 sombra · 2 preto · 3 cenoura · 4 cachecol · 5 cachecol claro · 6 cartola
def neve():
    c = parte('ic_av_neve')
    bola(c, (0, -0.52, 0), (0.62, 0.52, 0.56), 0, seg=18, aneis=12)
    bola(c, (0, 0.22, 0), (0.46, 0.43, 0.43), 0, seg=18, aneis=12)
    tubo(c, [(math.cos(i * math.tau / 14) * 0.38, -0.1 + 0.03 * math.sin(i), math.sin(i * math.tau / 14) * 0.38) for i in range(14)], [0.11], 4, 8, fechado=True)
    bloco(c, (0.24, -0.36, 0.47), (0.2, 0.46, 0.1), 4, (-10, 0, 8), borda=0.03)
    bloco(c, (0.255, -0.5, 0.52), (0.22, 0.1, 0.1), 5, (-10, 0, 8), borda=0.02)
    for x in (-0.17, 0.17):
        bola(c, (x, 0.32, 0.385), (0.065, 0.085, 0.05), 2, seg=9, aneis=6)
    tubo(c, [(0, 0.2, 0.4), (-0.06, 0.18, 0.62), (-0.12, 0.16, 0.84)], [0.085, 0.055, 0.008], 3, 8)
    tubo(c, [(-0.16, 0.06, 0.39), (0, 0.0, 0.42), (0.16, 0.06, 0.39)], [0.026], 2, 6)
    for y in (-0.42, -0.66):
        bola(c, (-0.1, y, 0.54), (0.06, 0.06, 0.05), 2, seg=8, aneis=5)
    cone(c, (0, 0.6, 0), 0.5, 0.5, 0.09, 6, (0, 0, -5), 18, 0.02)
    cone(c, (0.02, 0.83, 0), 0.31, 0.34, 0.42, 6, (0, 0, -5), 18, 0.03)
    cone(c, (0.01, 0.69, 0), 0.33, 0.33, 0.11, 4, (0, 0, -5), 18)
    for s in (-1, 1):
        tubo(c, [(s * 0.5, -0.3, 0), (s * 0.82, -0.08, 0), (s * 0.98, 0.2, 0)], [0.05, 0.045, 0.03], 1, 6)
        tubo(c, [(s * 0.86, 0.0, 0), (s * 1.06, 0.02, 0)], [0.035, 0.02], 1, 6)


# arco-íris: 0 a 4 faixas · 5 nuvem · 6 nuvem clara
def arco():
    c = parte('ic_av_arco')
    for k in range(5):
        r = 0.95 - k * 0.135
        tubo(c, [(math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r - 0.3, 0) for a in range(0, 181, 15)], [0.075], k, 8)
    for s in (-1, 1):
        nuvem(c, -0.42, 5, 6, 0.46, s * 0.68, 0.14)


# meteoro: 0 pedra · 1 pedra clara · 2 runa · 3 fogo · 4 fogo claro · 5 miolo · 6 cratera
def meteoro():
    c = parte('ic_av_meteoro')
    # rastro de fogo em três camadas, com pontas soltas, subindo para a direita (desenhado de pé e girado 45 graus)
    rastro = [(-0.6, 0.0), (-0.52, -0.4), (0, -0.62), (0.52, -0.4), (0.6, 0.0), (0.62, 0.62), (0.44, 0.5), (0.34, 1.16), (0.18, 0.9), (0.02, 1.66), (-0.18, 0.96), (-0.32, 1.3), (-0.42, 0.62), (-0.64, 0.8)]
    s = math.sqrt(0.5)
    for k, e, z, cor in ((1.0, 1.0, -0.12, 3), (0.76, 0.8, 0.04, 4), (0.5, 0.6, 0.18, 5)):
        prisma(c, [(-0.34 + (x * k + y * e) * s, -0.34 + (y * e - x * k) * s) for x, y in rastro], 0.2, cor, z, 0.04)
    calombo = lambda x, y, z: tuple(q * (1 + 0.07 * math.sin(5 * x + 2 * z) + 0.06 * math.cos(4 * y - 3 * x)) for q in (x, y, z))
    bola(c, (-0.36, -0.36, 0.2), (0.56, 0.56, 0.5), 0, (0, 0, 20), 11, 8, calombo)
    for x, y, r in ((-0.68, -0.2, 0.12), (-0.2, -0.7, 0.13), (-0.02, -0.28, 0.08)):
        bola(c, (x, y, 0.56 if r < 0.1 else 0.5), (r, r, 0.07), 6, (0, 40 * (x + 0.36), 0), 10, 6)
    bola(c, (-0.56, -0.02, 0.5), (0.14, 0.07, 0.05), 1, (0, 0, 35), 8, 5)
    for a, b in (((-0.46, -0.62), (-0.46, -0.12)), ((-0.46, -0.14), (-0.24, -0.27)), ((-0.24, -0.27), (-0.46, -0.4)), ((-0.46, -0.4), (-0.24, -0.6))):
        tubo(c, [(*a, 0.72), (*b, 0.72)], [0.05], 2, 6)


# fenda das sombras: 0 beira · 1 beira clara · 2 breu · 3 olho · 4 pupila
def fenda():
    c = parte('ic_av_fenda')
    rasgo = [(0.08, 1.0), (-0.2, 0.62), (-0.34, 0.66), (-0.52, 0.2), (-0.44, -0.06), (-0.6, -0.3), (-0.26, -0.62), (-0.1, -1.0), (0.18, -0.68), (0.3, -0.72), (0.5, -0.28), (0.42, 0.0), (0.6, 0.3), (0.26, 0.56)]
    prisma(c, rasgo, 0.24, 0, 0, 0.07, 1)
    prisma(c, [(x * 0.72, y * 0.78) for x, y in rasgo], 0.12, 2, 0.16, 0.02)
    for s in (-1, 1):
        prisma(c, [(s * a, b) for a, b in (((0.05, 0.02), (0.3, 0.2), (0.28, -0.04), (0.14, -0.1)) if s > 0 else ((0.14, -0.1), (0.28, -0.04), (0.3, 0.2), (0.05, 0.02)))], 0.1, 3, 0.24, 0.015)
        bola(c, (s * 0.19, 0.03, 0.31), (0.035, 0.06, 0.03), 4, seg=8, aneis=5)
    for x, y, e in ((-0.84, 0.56, 0.17), (0.84, -0.5, 0.18), (0.8, 0.74, 0.12), (-0.8, -0.74, 0.12)):
        cristal(c, (x, y - e, 0), e * 2.2, e * 0.75, (0, 1, 0), (0, 0, 20 if x < 0 else -20))


# mago rival: 0 capuz · 1 capuz claro · 2 rosto · 3 olho · 4 ouro · 5 gema · 6 gema clara
def rival():
    c = parte('ic_av_rival')
    prisma(c, suave([(-0.86, -0.96), (0.86, -0.96), (0.7, -0.42), (0.3, -0.2), (-0.3, -0.2), (-0.7, -0.42)], 4), 0.5, 0, 0, 0.1, 1)
    tubo(c, [(0, -0.34, 0), (0, 0.04, 0), (0, 0.42, 0), (0.1, 0.78, -0.04), (0.42, 0.98, -0.04), (0.62, 0.84, 0)], [0.52, 0.62, 0.52, 0.3, 0.13, 0.02], 0, 16)
    bola(c, (0, 0.04, 0.34), (0.45, 0.48, 0.34), 1, seg=18, aneis=11)
    bola(c, (0, 0.0, 0.45), (0.36, 0.4, 0.27), 2, seg=18, aneis=11)
    for s in (-1, 1):
        pts = [(0.05, 0.0), (0.3, 0.14), (0.27, -0.06), (0.13, -0.1)]
        prisma(c, [(s * a, b) for a, b in (pts if s > 0 else pts[::-1])], 0.07, 3, 0.7, 0.015)
    tubo(c, [(-0.44, -0.42, 0.36), (0, -0.56, 0.5), (0.44, -0.42, 0.36)], [0.055], 4, 8)
    cone(c, (0, -0.6, 0.5), 0.2, 0.17, 0.12, 4, (90, 0, 0), 12, 0.03)
    bola(c, (0, -0.6, 0.58), (0.115, 0.115, 0.07), 5, seg=12, aneis=7)
    bola(c, (-0.03, -0.56, 0.63), (0.035, 0.035, 0.02), 6, seg=6, aneis=4)


# casa do vilarejo: 0 parede · 1 madeira · 2 telhado · 3 telhado claro · 4 janela · 5 pedra · 6 mato
def casa():
    c = parte('ic_av_casa')
    bloco(c, (0, -0.38, 0), (1.14, 0.94, 0.86), 0, borda=0.04)
    prisma(c, [(-0.57, 0.08), (0.57, 0.08), (0, 0.72)], 0.84, 0, 0, 0.02)
    for s in (-1, 1):
        bloco(c, (s * 0.41, 0.42, 0), (1.18, 0.16, 1.16), 2, (0, 0, -s * 47), borda=0.04, borda_cor=3)
        bloco(c, (s * 0.53, -0.38, 0.4), (0.12, 0.96, 0.12), 1, borda=0.02)
    bloco(c, (0, 0.06, 0.42), (1.14, 0.1, 0.08), 1, borda=0.02)
    bloco(c, (0.5, 0.62, -0.16), (0.24, 0.56, 0.24), 5, borda=0.04)
    prisma(c, suave([(-0.36, -0.86), (0.0, -0.86), (0.0, -0.4), (-0.18, -0.2), (-0.36, -0.4)], 3), 0.1, 1, 0.44, 0.03)
    bloco(c, (0.28, -0.36, 0.44), (0.3, 0.34, 0.07), 1, borda=0.02)
    bloco(c, (0.28, -0.36, 0.48), (0.21, 0.25, 0.06), 4, borda=0.01)
    cone(c, (0, 0.36, 0.43), 0.13, 0.13, 0.07, 4, (90, 0, 0), 14)
    for x, r in ((-0.74, 0.24), (0.76, 0.26), (0.54, 0.18)):
        bola(c, (x, -0.8, 0.34), (r, r * 0.85, r), 6, seg=11, aneis=7)


# Fortaleza Sombria: 0 pedra · 1 pedra clara · 2 telhado · 3 telhado claro · 4 brasa · 5 portão
def forte():
    c = parte('ic_av_forte')
    bloco(c, (0, -0.5, 0), (1.3, 0.86, 0.6), 0, borda=0.05, borda_cor=1)
    for x in (-0.42, -0.14, 0.14, 0.42):
        bloco(c, (x, 0.02, 0.18), (0.17, 0.22, 0.2), 1, borda=0.03)
    cone(c, (0, 0.14, -0.14), 0.34, 0.32, 1.1, 0, lados=12, borda=0.03, borda_cor=1)
    cone(c, (0, 0.98, -0.14), 0.46, 0.01, 0.66, 2, lados=12, borda=0)
    for s in (-1, 1):
        cone(c, (s * 0.72, -0.34, 0.1), 0.3, 0.27, 1.2, 0, lados=12, borda=0.03, borda_cor=1)
        cone(c, (s * 0.72, 0.52, 0.1), 0.4, 0.01, 0.58, 2, lados=12, borda=0)
        bloco(c, (s * 0.72, -0.06, 0.37), (0.12, 0.26, 0.06), 4, borda=0.02)
    bloco(c, (0, 0.4, 0.17), (0.13, 0.26, 0.07), 4, borda=0.02)
    prisma(c, suave([(-0.25, -0.93), (0.25, -0.93), (0.25, -0.5), (0, -0.28), (-0.25, -0.5)], 3), 0.1, 5, 0.32, 0.02)
    for x in (-0.12, 0, 0.12):
        bloco(c, (x, -0.66, 0.39), (0.045, 0.5, 0.04), 4, borda=0.01)


# baú aberto: 0 madeira · 1 madeira clara · 2 ouro · 3 ouro claro · 4 moeda · 5 mana · 6 forro
def bau():
    c = parte('ic_av_bau')
    bloco(c, (0, -0.52, 0), (1.6, 0.72, 0.96), 0, borda=0.06, borda_cor=1)
    bloco(c, (0, -0.2, 0), (1.42, 0.12, 0.8), 6, borda=0.02)
    for x in (-0.6, 0.6):
        bloco(c, (x, -0.52, 0), (0.2, 0.78, 1.04), 2, borda=0.03)
    bloco(c, (0, -0.2, 0.47), (1.68, 0.14, 0.1), 2, borda=0.03)
    bloco(c, (0, -0.36, 0.52), (0.32, 0.38, 0.1), 3, borda=0.05)
    bloco(c, (0, -0.38, 0.58), (0.09, 0.17, 0.05), 6, borda=0.02)
    # a tampa aberta para trás, com o forro à mostra
    bloco(c, (0, 0.3, -0.56), (1.62, 0.94, 0.26), 0, (-14, 0, 0), borda=0.08, borda_cor=1)
    bloco(c, (0, 0.29, -0.44), (1.34, 0.7, 0.12), 6, (-14, 0, 0), borda=0.04)
    for x in (-0.6, 0.6):
        bloco(c, (x, 0.31, -0.55), (0.18, 0.98, 0.34), 2, (-14, 0, 0), borda=0.03)
    for x, y, z, a in ((-0.42, -0.08, 0.14, 20), (0.1, -0.06, 0.24, -15), (0.44, -0.08, 0.1, 30), (-0.14, 0.02, 0.02, 5), (0.24, 0.04, -0.06, -25)):
        cone(c, (x, y, z), 0.2, 0.2, 0.08, 4, (70, 0, a), 14, 0.02, 3)
    cristal(c, (-0.3, -0.06, -0.04), 0.6, 0.18, (5, 5, 5), (0, 0, 14))
    cristal(c, (0.42, -0.06, -0.1), 0.46, 0.14, (5, 5, 5), (0, 0, -16))


# constelação: 0 estrela · 1 estrela clara · 2 traço
def constel():
    c = parte('ic_av_constel')
    p = [(-0.78, 0.5, 0.26), (-0.26, 0.12, 0.2), (0.2, 0.42, 0.24), (0.72, 0.72, 0.32), (0.44, -0.3, 0.22), (-0.22, -0.66, 0.36)]
    for a, b in ((0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (5, 1)):
        tubo(c, [(p[a][0], p[a][1], 0), (p[b][0], p[b][1], 0)], [0.05], 2, 8)
    for x, y, r in p:
        prisma(c, estrela(x, y, r, 0.5), 0.2, 0, 0.06, 0.04, 1)


# escudo partido: 0 ouro · 1 ouro claro · 2 azul · 3 azul claro
def quebrado():
    c = parte('ic_av_quebrado')
    zig = [(0.04, 0.95), (-0.12, 0.5), (0.12, 0.2), (-0.1, -0.16), (0.1, -0.46), (0, -0.96)]
    esq, dire = [(-0.82, 0.72), (-0.74, -0.05), (-0.42, -0.62)], [(0.42, -0.62), (0.74, -0.05), (0.82, 0.72)]
    for s, fora in ((-1, esq), (1, dire)):
        fig = (fora + zig[::-1]) if s < 0 else (zig + fora)
        for k, esp, cor, cl, z in ((1, 0.28, 0, 1, 0), (0.74, 0.14, 2, 3, 0.18)):
            cx = s * 0.4
            pts = [(cx + (x - cx) * k, 0.06 + (y - 0.06) * k) for x, y in fig]
            g = math.radians(-s * 9)
            q = [(x * math.cos(g) - y * math.sin(g) + s * 0.13, x * math.sin(g) + y * math.cos(g)) for x, y in pts]
            prisma(c, q, esp, cor, z, 0.05, cl)


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    for m in (moldura, merc, chuva, neve, arco, meteoro, fenda, rival, casa, forte, bau, constel, quebrado):
        m()
    linhas = []
    for nome, tris in f.PARTES.items():
        if nome == 'ic_av_moldura':  # de frente: desfaz o giro da foto
            volta = GIRO.inverted()
            tris = [([volta @ q for q in pts], cor) for pts, cor in tris]
        n, m, b = f.empacota(enquadra(tris, 1.1 if nome == 'ic_av_moldura' else 1.03))
        print('%-16s %5d triângulos' % (nome, m))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas dos desenhos dos avisos, geradas por modelos/avisos.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
