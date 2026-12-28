"""Modela no Blender a placa "Horda N" e grava as formas em src/js/08-horda-blender.js (só as peças novas).

Uso: python modelos/horda.py
Usa as ferramentas dos familiares (familiares.py) e o mesmo formato. As cores de verdade ficam em 16-horda-arte.js.
O meio da tábua fica liso e vazio: "Horda" e o número são letras do jogo, por cima da foto.
"""
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
from familiares import bola, cone, parte, prisma, tubo

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-horda-blender.js'


# 0 tábua · 1 beira clara · 2 ferro · 3 ferro claro · 4 ouro · 5 ouro claro · 6 osso · 7 osso escuro · 8 preto · 9 pano · 10 pano claro
def placa():
    c = parte('horda_placa')
    for s in (-1, 1):  # pontas de estandarte rasgado, atrás da tábua
        pts = [(1.75, -0.42), (2.62, -0.62), (2.36, -0.2), (2.66, 0.2), (1.75, 0.36)]
        prisma(c, [(s * x, y) for x, y in (pts if s > 0 else pts[::-1])], 0.12, 9, -0.3, 0.03, 10)
    # moldura de ferro com bico em baixo e tábua lisa
    m = [(-2.1, 0.0), (-1.9, -0.56), (-0.42, -0.6), (0, -0.8), (0.42, -0.6), (1.9, -0.56), (2.1, 0.0), (1.9, 0.56), (-1.9, 0.56)]
    prisma(c, m, 0.3, 2, -0.05, 0.07, 3)
    prisma(c, [(-1.9, 0.0), (-1.76, -0.42), (1.76, -0.42), (1.9, 0.0), (1.76, 0.42), (-1.76, 0.42)], 0.2, 0, 0.06, 0.05, 1)
    for s in (-1, 1):  # espinhos e rebites de ouro nos cantos
        for x, y, inc in ((1.5, 0.66, -14), (1.02, 0.68, -6)):
            cone(c, (s * x, y, 0), 0.13, 0.004, 0.3, 3, (0, 0, s * inc), 6)
        for x, y in ((1.86, 0.0), (1.72, 0.49), (1.72, -0.49)):
            bola(c, (s * x, y, 0.16), (0.085, 0.085, 0.06), 4, seg=10, aneis=6)
            bola(c, (s * x - 0.025, y + 0.03, 0.205), (0.03, 0.03, 0.02), 5, seg=6, aneis=4)
    # caveira de monstro no alto, com chifres
    for s in (-1, 1):
        tubo(c, [(s * 0.26, 0.98, 0.12), (s * 0.62, 1.02, 0.1), (s * 0.92, 1.2, 0.1), (s * 1.0, 1.52, 0.12)], [0.15, 0.14, 0.09, 0.006], 7, 9, 12)
        for t, r in ((0.40, 0.165), (0.56, 0.158)):
            bola(c, (s * t, 0.995, 0.11), (0.045, r, r), 4, (0, 0, s * 8), 8, 8)
    bola(c, (0, 0.96, 0.22), (0.4, 0.36, 0.3), 6, seg=18, aneis=12, forma=lambda x, y, z: (x * (1 + 0.1 * y), y, z))
    bola(c, (0, 0.68, 0.28), (0.25, 0.17, 0.22), 6, seg=14, aneis=8)
    for s in (-1, 1):
        bola(c, (s * 0.165, 0.92, 0.44), (0.13, 0.125, 0.09), 8, (0, s * 18, s * -14), 14, 8)
        tubo(c, [(s * 0.04, 0.99, 0.55), (s * 0.18, 1.07, 0.52), (s * 0.33, 1.15, 0.42)], [0.045, 0.06, 0.03], 7, 6, 6)  # testa brava
        cone(c, (s * 0.17, 0.53, 0.42), 0.055, 0.004, 0.2, 6, (180, 0, 0), 6)  # presas
    prisma(c, [(0, 0.86), (-0.055, 0.755), (0.055, 0.755)], 0.06, 8, 0.53, 0)
    for x in (-0.075, 0, 0.075):
        prisma(c, [(x - 0.012, 0.56), (x + 0.012, 0.56), (x + 0.012, 0.67), (x - 0.012, 0.67)], 0.05, 8, 0.49, 0)

    o = parte('horda_olhos')  # só as brasas dos olhos: acendem de vez em quando
    for s in (-1, 1):
        bola(o, (s * 0.165, 0.915, 0.56), (0.066, 0.07, 0.03), 0, seg=12, aneis=6)
        bola(o, (s * 0.165, 0.915, 0.6), (0.03, 0.034, 0.02), 1, seg=8, aneis=5)


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    placa()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        print(nome, m, 'triângulos')
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas da placa da horda, geradas por modelos/horda.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
