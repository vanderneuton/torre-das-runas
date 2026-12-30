"""Modela no Blender a sala do alto da aba Familiares e grava as formas em src/js/08-sala-familiares-blender.js.

Uso: python modelos/sala_familiares.py
É a galeria de invocação da torre: arcos abertos para o amanhecer, o círculo de runas no chão, o poleiro e o canteiro.
Os familiares não ficam aqui: o jogo põe por cima os que o jogador já tem (js/16-familiares-sala.js).
As cores de cada número ficam em GALERIA_PAL, no mesmo arquivo do jogo.
"""
import math
import random
from pathlib import Path

import familiares as f  # traz o Blender
from familiares import bloco, bola, cone, cristal, parte, prisma, tubo

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-sala-familiares-blender.js'
ARCOS, MEIO, PE = (-3.2, -1.0, 1.2, 3.4), 0.84, 1.12  # centro de cada arco, metade da largura e altura onde a curva começa
CX = 1.25  # meio do círculo de invocação


def volta(cx, r, n=14):
    """Curva do arco, da esquerda para a direita."""
    return [(cx - math.cos(i / n * math.pi) * r, PE + math.sin(i / n * math.pi) * r) for i in range(n + 1)]


def roda(x, y, z, r, n=36):
    return [(x + math.cos(i / n * math.tau) * r, y, z + math.sin(i / n * math.tau) * r) for i in range(n)]


def no_chao(c, pts, x, z, giro, cor, y=0.215):
    """Desenho chato deitado no estrado."""
    n = len(c)
    prisma(c, pts, 0.03, cor, borda=0)
    M = f.Matrix.Translation((x, y, z)) @ f.girar((0, giro, 0)) @ f.girar((-90, 0, 0))
    c[n:] = [([M @ v for v in t], k) for t, k in c[n:]]


def ceu():
    """0 céu · 1 sol · 2 nuvem · 3 monte longe · 4 monte perto"""
    c = parte('sala_fa_ceu')
    bloco(c, (0, 1.6, -2.4), (14, 5, 0.1), 0, borda=0)
    bola(c, (1.62, 1.12, -2.25), (0.6, 0.6, 0.05), 1, seg=30, aneis=10)
    for x, y, e in ((-3.4, 1.5, 0.9), (-0.8, 1.72, 0.8), (3.9, 1.6, 0.9)):
        for a, b, r in ((-0.4, 0, 0.2), (0, 0.09, 0.3), (0.42, 0, 0.22)):
            bola(c, (x + a * e, y + b * e, -2.1), (r * 1.4 * e, r * e, 0.04), 2, seg=14, aneis=8)
    for k, z, pts in ((3, -2.0, [(-6, -1), (6, -1), (6, 0.5), (5.0, 0.95), (4.1, 0.4), (3.2, 1.0), (2.3, 0.35), (1.0, 0.8), (0.2, 0.35), (-0.9, 1.0), (-1.9, 0.4), (-3.1, 0.95), (-4.2, 0.35), (-6, 0.9)]),
                      (4, -1.8, [(-6, -1), (6, -1), (6, 0.4), (4.4, 0.25), (3.6, 0.5), (2.4, 0.1), (0.7, 0.4), (-0.6, 0.1), (-2.2, 0.46), (-3.8, 0.12), (-6, 0.45)])):
        prisma(c, pts, 0.04, k, z, 0)


def arcos():
    """0 parede · 1 pedra clara · 2 coluna · 3 ouro"""
    c = parte('sala_fa_arcos')
    # a parede de cima é uma peça só, recortada pelos arcos, e passa das bordas da foto
    prisma(c, [(-6, PE)] + [p for cx in ARCOS for p in volta(cx, MEIO)] + [(6, PE), (6, 2.9), (-6, 2.9)], 0.3, 0, -1.05, 0.0)
    for s in (-1, 1):
        bloco(c, (s * 5.3 + 0.1, 0.6, -1.05), (1.7, 1.2, 0.3), 0, borda=0)
    for cx in ARCOS:
        # as pedras do arco, uma a uma, com a do meio em ouro
        for i in range(9):
            g = math.radians(10 + i * 20)
            x, y = cx - math.cos(g) * (MEIO + 0.07), PE + math.sin(g) * (MEIO + 0.07)
            bloco(c, (x, y, -0.92), (0.27, 0.2 if i != 4 else 0.28, 0.2), 3 if i == 4 else 1, (0, 0, 90 - (10 + i * 20)), 0.03)
        # a mureta entre as colunas
        bloco(c, (cx, 0.44, -1.0), (1.9, 0.11, 0.3), 1, borda=0.03)
        for k in range(-2, 3):
            tubo(c, [(cx + k * 0.33, 0.0, -1.0), (cx + k * 0.33, 0.16, -1.0), (cx + k * 0.33, 0.4, -1.0)], [0.06, 0.1, 0.05], 2, 10)
    for x in [ARCOS[0] - 1.1] + [a + 1.1 for a in ARCOS]:
        cone(c, (x, 0.6, -0.98), 0.215, 0.19, 1.0, 2, lados=14)
        for y, r, h, k in ((0.07, 0.31, 0.16, 1), (0.19, 0.255, 0.09, 3), (1.02, 0.25, 0.07, 3), (1.12, 0.31, 0.14, 1)):
            cone(c, (x, y, -0.98), r, r, h, k, lados=14, borda=0.025)


def chao():
    """0 laje · 1 laje clara"""
    c, r = parte('sala_fa_chao'), random.Random(7)
    for i in range(5):
        x = -5.6 + (i % 2) * 0.4
        while x < 5.4:
            w = r.uniform(0.75, 1.15)
            bloco(c, (x + w / 2, -0.06, -0.85 + i * 0.46), (w - 0.03, 0.12, 0.43), r.choice((0, 0, 1)), borda=0.03, borda_cor=1)
            x += w


def circulo():
    """0 pedra · 1 pedra clara · 2 ouro · 3 luz das runas · 4 meio aceso"""
    c = parte('sala_fa_circulo')
    cone(c, (CX, 0.05, 0.05), 1.2, 1.17, 0.12, 0, lados=40, borda=0.03, borda_cor=1)
    cone(c, (CX, 0.15, 0.05), 1.05, 1.02, 0.11, 0, lados=40, borda=0.03, borda_cor=2)
    cone(c, (CX, 0.205, 0.05), 0.56, 0.56, 0.02, 4, lados=36)
    for r, g in ((0.92, 0.024), (0.6, 0.02)):
        tubo(c, roda(CX, 0.215, 0.05, r), [g], 3, 6, fechado=True)
    formas = ([(-0.08, -0.1), (0.08, -0.1), (0, 0.1)], [(0, -0.11), (0.08, 0), (0, 0.11), (-0.08, 0)], [(-0.1, -0.03), (0.1, -0.03), (0.1, 0.03), (-0.1, 0.03)])
    for i in range(12):
        g = i / 12 * math.tau
        no_chao(c, formas[i % 3], CX + math.sin(g) * 0.76, 0.05 + math.cos(g) * 0.76, math.degrees(g), 3)


def pedestal():
    """0 pedra · 1 pedra clara · 2 ouro: o lugar do Aprendiz e do Bibliotecário, alto para a etiqueta da aba não tapar"""
    c, X, Z = parte('sala_fa_pedestal'), 0.02, -0.4
    for y, r, h, k in ((0.07, 0.42, 0.14, 1), (0.25, 0.32, 0.26, 0), (0.4, 0.36, 0.06, 2), (0.46, 0.42, 0.1, 1)):
        cone(c, (X, y, Z), r, r * 0.97, h, k, lados=20, borda=0.025)


def poleiro():
    """0 madeira · 1 madeira clara · 2 ouro · 3 tigela · 4 grãos"""
    c, X, Z = parte('sala_fa_poleiro'), 2.72, -0.35
    cone(c, (X, 0.06, Z), 0.3, 0.24, 0.13, 0, lados=14, borda=0.03, borda_cor=1)
    tubo(c, [(X, 0.1, Z), (X, 0.48, Z)], [0.06, 0.05], 0, 10)
    cone(c, (X, 0.3, Z), 0.085, 0.085, 0.07, 2, lados=12, borda=0.015)
    tubo(c, [(X - 0.42, 0.5, Z), (X + 0.42, 0.5, Z)], [0.055], 1, 10)
    for s in (-1, 1):
        bola(c, (X + s * 0.45, 0.5, Z), (0.085, 0.085, 0.085), 2, seg=12, aneis=8)


def canteiro():
    """0 pedra · 1 pedra clara · 2 grama · 3 grama clara · 4 flor · 5 miolo · 6 flor clara"""
    c, X, Z = parte('sala_fa_canteiro'), 3.52, 0.0
    for i in range(13):
        g = i / 13 * math.tau
        bloco(c, (X + math.cos(g) * 0.6, 0.09, Z + math.sin(g) * 0.5), (0.27, 0.2, 0.2), i % 2, (0, 90 - math.degrees(g), 0), 0.04, 1)
    bola(c, (X, 0.1, Z), (0.56, 0.12, 0.46), 2, seg=20, aneis=8)
    for a, r in ((20, 0.44), (75, 0.46), (120, 0.42), (165, 0.45)):  # flores na beira da frente
        g = math.radians(a)
        x, z = X + math.cos(g) * r, Z + math.sin(g) * r * 0.84
        k = 4 if a in (20, 120) else 6
        for i in range(5):
            h = i / 5 * math.tau
            bola(c, (x + math.cos(h) * 0.05, 0.25 + math.sin(h) * 0.05, z), (0.036, 0.036, 0.025), k, seg=8, aneis=5)
        bola(c, (x, 0.25, z + 0.02), (0.03, 0.03, 0.025), 5, seg=8, aneis=5)
    for a in (-1, 1):
        for s in (-14, 10):
            cone(c, (X + a * 0.36 + s * 0.004, 0.27, Z + 0.1), 0.035, 0.004, 0.2, 3, (0, 0, -s * a), 6)


def flamula():
    """0 pano · 1 pano claro · 2 ouro · 3 pegada"""
    c = parte('sala_fa_flamula')
    for x, y, e in ((-2.1, 2.1, 0.8), (0.1, 2.1, 0.8), (2.3, 2.1, 0.8)):
        z = -0.72
        tubo(c, [(x - 0.36 * e, y, z), (x + 0.36 * e, y, z)], [0.035], 2, 8)
        for s in (-1, 1):
            bola(c, (x + s * 0.38 * e, y, z), (0.05, 0.05, 0.05), 2, seg=8, aneis=6)
        prisma(c, [(x - 0.3 * e, y), (x - 0.3 * e, y - 0.9 * e), (x, y - 0.7 * e), (x + 0.3 * e, y - 0.9 * e), (x + 0.3 * e, y)], 0.04, 0, z, 0.012, 1)
        bola(c, (x, y - 0.44 * e, z + 0.03), (0.115 * e, 0.095 * e, 0.02), 3, seg=14, aneis=7)
        for a, b in ((-0.14, -0.31), (-0.05, -0.23), (0.05, -0.23), (0.14, -0.31)):
            bola(c, (x + a * e, y + b * e, z + 0.03), (0.042 * e, 0.054 * e, 0.02), 3, seg=10, aneis=6)


def cristais():
    """0 pedra · 1 a 3 cristal: os montinhos de mana na beira da sala"""
    c = parte('sala_fa_cristais')
    for x, z, e in ((-1.55, -0.35, 1.0), (-2.9, -0.2, 1.1)):
        bola(c, (x, 0.04, z), (0.34 * e, 0.12, 0.24 * e), 0, seg=10, aneis=6)
        for a, h, g in ((-0.16, 0.42, 16), (0.02, 0.68, -3), (0.17, 0.36, -18)):
            cristal(c, (x + a * e, 0.1, z), h * e, 0.1 * e, (1, 2, 3), (0, 14, g))


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    for m in (ceu, arcos, chao, circulo, pedestal, poleiro, canteiro, flamula, cristais):
        m()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        print('%-18s %5d triângulos' % (nome, m))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas da sala do alto da aba Familiares, geradas por modelos/sala_familiares.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
