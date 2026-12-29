"""Modela a grama 3D do chão do castelo no Blender (tufo, moita e flor) e grava em src/js/08-grama-blender.js.

Uso: python modelos/grama.py
Milhares destes aparecem juntos, então cada folha tem só 3 triângulos: um pedaço de baixo e uma ponta dobrada para fora.
A moita e a flor levam uma cópia maior e escura (TINTA) atrás de cada folha: é o contorno preto, que o jogo empurra para trás.
As cores de verdade ficam no jogo (GRAMA_COR em 09-grama.js).
"""
import math
import random
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
from familiares import parte, Vector, bpy

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-grama-blender.js'
TAU = math.tau
FUNDA, MEDIA, CLARA, TINTA, PETALA, MIOLO = range(6)


def polar(a, r, y=0.0):
    return Vector((math.sin(a) * r, y, math.cos(a) * r))


def folha(p, pe, a, alto, larg, cai, cor, tinta=0.0):
    """Folha larga que sobe e cai para fora na direção a. tinta: quanto o contorno passa da folha (0 = sem contorno)."""
    lado = polar(a + math.pi / 2, 1)

    def desenha(sobra, k):
        l = larg / 2 + sobra
        b1, b2 = pe - lado * l, pe + lado * l
        m = pe + polar(a, cai * 0.32, alto * 0.55)
        m1, m2 = m - lado * l * 0.84, m + lado * l * 0.84
        t = pe + polar(a, cai + sobra * 1.2, alto + sobra * 1.9)
        p.extend([([b1, b2, m2], k), ([b1, m2, m1], k), ([m1, m2, t], k)])
    if tinta:
        desenha(tinta, TINTA)
    desenha(0, cor)


def tufo(nome, n, alto, larg, semente, tinta=0.0, abre=0.2):
    p, r = parte(nome), random.Random(semente)
    for i in range(n):
        a = i / n * TAU + r.uniform(-0.3, 0.3)
        dentro = i % 3 == 0  # umas folhas em pé no meio, as outras caindo em volta
        h = alto * (r.uniform(0.95, 1.1) if dentro else r.uniform(0.62, 0.85))
        folha(p, polar(a, abre * (0.35 if dentro else 1)), a, h, larg * r.uniform(0.9, 1.1), alto * (0.18 if dentro else r.uniform(0.42, 0.6)), (CLARA, FUNDA, MEDIA)[i % 3], tinta)


def flor():
    """Margarida: duas folhinhas, um cabo e cinco pétalas abertas para cima."""
    p = parte('gra_flor')
    folha(p, Vector((0, 0, 0)), 0.6, 0.36, 0.2, 0.28, MEDIA)
    folha(p, Vector((0, 0, 0)), 3.6, 0.32, 0.2, 0.28, CLARA)
    folha(p, Vector((0, 0, 0)), 2.1, 0.6, 0.09, 0.05, FUNDA)
    c = Vector((0.03, 0.6, 0))
    for passa, cor in ((0.055, TINTA), (0, PETALA)):
        for i in range(5):
            a = i / 5 * TAU
            m, t = 0.17 + passa, 0.31 + passa
            q1, q2, q3 = c + polar(a - 0.5, m, 0.05), c + polar(a + 0.5, m, 0.05), c + polar(a, t, 0.08)
            p.extend([([c, q1, q2], cor), ([q1, q3, q2], cor)])
    d = c + Vector((0, 0.075, 0))
    for i in range(5):
        p.append(([d + Vector((0, 0.05, 0)), d + polar(i / 5 * TAU, 0.1), d + polar((i + 1) / 5 * TAU, 0.1)], MIOLO))


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    f.PARTES.clear()
    tufo('gra_tufo', 6, 0.8, 0.23, 4)
    tufo('gra_moita', 8, 1.25, 0.36, 8, tinta=0.035, abre=0.3)
    flor()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        print('%-12s %4d triângulos %4d pontos' % (nome, m, n))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Grama do castelo, gerada por modelos/grama.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')


if __name__ == '__main__':
    main()
