"""Modela no Blender os pilares do escudo mágico e o emblema da barra de vida e grava em src/js/08-escudo-blender.js.

Uso: python modelos/escudo.py
O pilar fica com o pé na origem e olha para fora (+z): a garra se curva para dentro, por cima do painel de magia, e segura o cristal.
A curva é a mesma do painel (ESC em 08-cena-3d-mundo.js): comprimento 9, inclinação final de 42 graus.
"""
import math
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
from familiares import bola, cristal, parte, pedra, prisma, tubo

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-escudo-blender.js'
COMP, INCL = 9.0, math.radians(42)


def curva(s, fora=0.0):
    """Ponto (y, z) do painel a s de comprimento do chão, afastado 'fora' para o lado de fora."""
    k = INCL / COMP
    a = s * k
    return (math.sin(a) / k + math.sin(a) * fora, -(1 - math.cos(a)) / k + math.cos(a) * fora)


# 0 pedra · 1 beira da pedra · 2 pedra escura · 3 beira escura · 4 ouro · 5 ouro claro · 6 runa
def pilar():
    p = parte('escudo_pilar')
    pedra(p, (0, 0.4, 0.3), (3.0, 0.9, 2.6), 2, 3, 3, borda=0.1, torto=0.05)
    pedra(p, (0, 1.2, 0.26), (2.1, 1.0, 1.8), 0, 1, 8, borda=0.1, torto=0.05)
    pts = [curva(s, 0.42) for s in (1.2, 2.8, 4.4, 6.0, 7.4, 8.7)]
    tubo(p, [(0, y, z) for y, z in pts], [0.62, 0.5, 0.43, 0.38, 0.36, 0.44], 0, 7, 8)
    for s, r in ((2.0, 0.74), (5.2, 0.58), (8.3, 0.58)):  # anéis de ouro
        y, z = curva(s, 0.42)
        bola(p, (0, y, z), (r, 0.2, r), 4, (-math.degrees(s * INCL / COMP), 0, 0), 10, 4)
    y, z = curva(3.6, 0.95)
    prisma(p, [(0, y - 0.62), (0.32, y), (0, y + 0.62), (-0.32, y)], 0.2, 6, z - 0.05, 0.05, 5)
    y, z = curva(8.8, 0.42)
    for a in range(4):  # garra de ouro em volta do cristal
        c, s = math.cos(a * math.pi / 2 + 0.785), math.sin(a * math.pi / 2 + 0.785)
        tubo(p, [(c * 0.2, y, z + s * 0.2), (c * 0.95, y + 0.35, z + s * 0.95 - 0.1), (c * 1.12, y + 1.1, z + s * 1.12 - 0.2), (c * 0.86, y + 1.65, z + s * 0.86 - 0.25)], [0.26, 0.24, 0.18, 0.03], 5 if a % 2 else 4, 5, 5)


def pedra_viva():  # cristal da vida do escudo: 12 em volta, cada um vale 1/12 da vida
    c = parte('escudo_cristal')
    cristal(c, (0, 0, 0), 1.9, 0.95, (0, 1, 2, 1), lados=6)
    cristal(c, (0, 0, 0), 1.0, 0.95, (2, 1, 0, 1), (180, 0, 0), lados=6)


# 0 ouro · 1 ouro claro · 2 campo · 3 campo claro · 4 cristal · 5 cristal claro · 6 cristal escuro
def emblema():
    e = parte('escudo_emblema')
    m = [(0, -1.12), (0.52, -0.72), (0.84, -0.16), (0.9, 0.72), (0.46, 0.74), (0, 1.0), (-0.46, 0.74), (-0.9, 0.72), (-0.84, -0.16), (-0.52, -0.72)]
    prisma(e, m, 0.3, 0, 0, 0.07, 1)
    prisma(e, [(x * 0.74, y * 0.74) for x, y in m], 0.2, 2, 0.12, 0.05, 3)
    prisma(e, [(0, y * 0.74) if x == 0 else (x * 0.74, y * 0.74) for x, y in m[5:] + m[:1]], 0.06, 3, 0.22, 0)
    for lado, cor in ((1, 4), (-1, 5)):
        prisma(e, [(0, -0.5), (lado * 0.32, 0.04), (0, 0.56)][::lado], 0.16, cor, 0.3, 0.03, 5)
    for x, y in ((0.78, 0.6), (-0.78, 0.6), (0, -0.96)):
        bola(e, (x, y, 0.18), (0.085, 0.085, 0.06), 1, seg=10, aneis=6)
    for nome, riscos in (('escudo_racha1', [[(0.7, 0.62), (0.34, 0.4), (0.44, 0.14), (0.1, -0.06)]]),
                         ('escudo_racha2', [[(-0.72, 0.1), (-0.36, 0.0), (-0.4, -0.3), (-0.02, -0.24), (0.12, -0.62)], [(-0.3, 0.76), (-0.12, 0.44), (-0.34, 0.24)]])):
        r = parte(nome)
        for q in riscos:
            for i in range(len(q) - 1):
                (x, y), (u, v) = q[i], q[i + 1]
                g = 0.075 * (1 - i / len(q))
                d = math.hypot(u - x, v - y)
                a, b = -(v - y) / d, (u - x) / d
                prisma(r, [(x + a * g, y + b * g), (x - a * g, y - b * g), (u - a * g * 0.6, v - b * g * 0.6), (u + a * g * 0.6, v + b * g * 0.6)], 0.1, 0, 0.46, 0)


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    pilar()
    pedra_viva()
    emblema()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        print(nome, m, 'triângulos')
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas do escudo mágico, geradas por modelos/escudo.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
