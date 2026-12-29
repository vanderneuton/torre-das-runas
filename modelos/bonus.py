"""Modela no Blender o cometa de mana e as placas dos bônus (Fúria Arcana, Chuva de Mana...) e grava em src/js/08-bonus-blender.js.

Uso: python modelos/bonus.py
Usa as ferramentas dos familiares (familiares.py) e o mesmo formato. As cores de verdade ficam em 16-bonus-arte.js; as dos
símbolos (ic_bo_*), em ICO3D (16-artes-melhorias.js). O meio da placa fica liso: o nome, o valor e a barra do tempo são do jogo.
"""
import math
from pathlib import Path

import familiares as f  # traz o Blender
from familiares import bola, cone, cristal, parte, prisma, tubo
from abas import estrela, suave

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-bonus-blender.js'


# ---------- Cometa, voando para a direita: 0 gelo · 1 gelo claro · 2 gelo escuro · 3 ouro · 4 ouro claro ----------
def cometa():
    c = parte('cometa_cabeca')
    bm = f.bmesh.new()  # bola lapidada: cada face com um tom de gelo
    f.bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.7)
    for q in bm.faces:
        n = q.calc_center_median().normalized()
        q.material_index = 1 if n.y - n.x * 0.5 > 0.62 else 2 if n.y - n.x * 0.5 < -0.5 else 0
    f.guardar(c, bm, (0, 0, 0), (8, 14, 10), False)
    for x, y, comp, r, g in ((-0.12, 0.5, 0.6, 0.17, 62), (-0.12, -0.5, 0.6, 0.17, 118)):
        cristal(c, (x, y, -0.06), comp, r, (1, 0, 2), (0, 0, g))  # lascas apontadas para trás
    prisma(c, estrela(0.06, 0, 0.44, 0.5), 0.16, 3, 0.68, 0.05, 4)


# ---------- Cauda em três camadas: 0 fora · 1 meio · 2 dentro ----------
def cauda(nome, fase):
    c = parte(nome)
    onda = lambda i, k: 0.13 * math.sin(fase * math.pi + i * 1.9) * k
    for cor, larg, comp, z in ((0, 0.72, 1.0, -0.5), (1, 0.52, 0.84, -0.36), (2, 0.32, 0.68, -0.22)):
        cima = [(0.2, larg), (-0.6, larg * 0.98 + onda(0, larg)), (-1.75 * comp - 0.2, larg * 1.12 + onda(1, 1))]
        vale1 = (-1.25 * comp, larg * 0.42 + onda(2, larg))
        meio = (-2.6 * comp - 0.1 * math.cos(fase * math.pi), onda(3, 1.2))
        vale2 = (-1.25 * comp, -larg * 0.42 + onda(4, larg))
        baixo = [(-1.75 * comp - 0.2, -larg * 1.12 + onda(5, 1)), (-0.6, -larg * 0.98 + onda(0, larg)), (0.2, -larg)]
        pts = curvas([cima, [cima[-1], vale1, meio], [meio, vale2, baixo[0]], baixo])
        prisma(c, pts[::-1], 0.1, cor, z, 0)


def curvas(trechos):
    """Liga os trechos com curvas e deixa pontas de chama."""
    r = []
    for i, t in enumerate(trechos):
        if i in (1, 2):  # o vale entre duas pontas
            a, m, b = (t[0][0], t[0][1] - 0.025), t[1], (t[2][0], t[2][1] + 0.025)  # ponta com um pouco de largura, para a linha preta sair lisa
            for k in range(9):
                u = k / 8
                r.append(tuple((1 - u) ** 2 * a[e] + 2 * u * (1 - u) * (m[e] * 2 - (a[e] + b[e]) / 2) + u * u * b[e] for e in (0, 1)))
        else:
            q = [tuple(v)[:2] for v in f.curva([(x, y, 0) for x, y in t], 8)]
            r += q
    return r


# ---------- Placa: 0 tábua · 1 beira clara · 2 ouro · 3 ouro claro · 4 fundo do medalhão · 5 gema · 6 gema clara · 7 asa ----------
def placa():
    c = parte('bonus_placa')
    for s in (-1, 1):  # chamas de tecido saindo por trás do medalhão
        pts = [(-2.2, s * 0.5), (-2.62, s * 0.98), (-2.02, s * 0.86), (-1.7, s * 1.1), (-1.42, s * 0.76), (-1.05, s * 0.9), (-1.1, s * 0.4)]
        prisma(c, pts if s < 0 else pts[::-1], 0.1, 7, -0.3, 0.03, 1)
    fora = [(-1.9, -0.78), (2.3, -0.78), (2.72, -0.36), (2.72, 0.36), (2.3, 0.78), (-1.9, 0.78)]
    prisma(c, fora, 0.3, 2, -0.06, 0.07, 3)
    prisma(c, [(-1.9, -0.64), (2.24, -0.64), (2.58, -0.3), (2.58, 0.3), (2.24, 0.64), (-1.9, 0.64)], 0.2, 0, 0.06, 0.04, 1)
    # medalhão
    cone(c, (-1.86, 0, 0.12), 0.93, 0.87, 0.3, 2, (90, 0, 0), 36, borda=0.05, borda_cor=3)
    cone(c, (-1.86, 0, 0.2), 0.76, 0.76, 0.26, 4, (90, 0, 0), 36)
    for a in (45, 135, 225, 315):
        bola(c, (-1.86 + math.cos(math.radians(a)) * 0.85, math.sin(math.radians(a)) * 0.85, 0.27), (0.1, 0.1, 0.07), 3, seg=10, aneis=6)
    # gema na ponta direita e rebites
    prisma(c, [(2.72, -0.3), (2.94, 0), (2.72, 0.3), (2.5, 0)], 0.2, 5, 0.12, 0.06, 6)
    for x in (1.95,):
        for y in (-0.71, 0.71):
            bola(c, (x, y, 0.14), (0.07, 0.07, 0.06), 3, seg=8, aneis=5)


# ---------- Símbolos das placas ----------
def simbolos():
    # fúria: 0 roxo · 1 rosa · 2 amarelo · 3 ouro · 4 ouro claro
    c = parte('ic_bo_furia')
    prisma(c, suave([(0, -1.0), (0.66, -0.82), (0.92, -0.22), (0.78, 0.42), (0.54, 0.12), (0.34, 0.62), (0.06, 1.06), (-0.26, 0.5), (-0.5, 0.2), (-0.8, 0.58), (-0.92, -0.2), (-0.66, -0.82)], 4), 0.2, 0, -0.16, 0.03)
    prisma(c, suave([(0, -0.88), (0.5, -0.7), (0.68, -0.22), (0.5, 0.06), (0.3, 0.02), (0.04, 0.6), (-0.24, 0.08), (-0.5, 0.12), (-0.68, -0.22), (-0.5, -0.7)], 4), 0.2, 1, 0.02, 0.03)
    prisma(c, estrela(0, -0.3, 0.56, 0.5), 0.2, 3, 0.22, 0.06, 4)
    # chuva de mana: 0 nuvem · 1 nuvem clara · 2 gota · 3 gota clara
    c = parte('ic_bo_chuva')
    for x, y, r in ((-0.5, 0.36, 0.42), (0.02, 0.58, 0.5), (0.52, 0.34, 0.4)):
        bola(c, (x, y, 0), (r, r, 0.36), 0, seg=16, aneis=10)
        bola(c, (x - r * 0.2, y + r * 0.22, 0.16), (r * 0.66, r * 0.62, 0.24), 1, seg=14, aneis=8)
    bola(c, (0, 0.16, 0), (0.86, 0.25, 0.34), 0, seg=18, aneis=8)
    for x, y, k in ((-0.5, -0.42, 0.9), (0.04, -0.66, 1.2), (0.56, -0.4, 0.9)):
        prisma(c, [(x, y - 0.34 * k), (x + 0.21 * k, y), (x, y + 0.34 * k), (x - 0.21 * k, y)], 0.2, 2, 0.05, 0.05, 3)
    # círculo novo: 0 ouro · 1 ouro claro · 2 gema · 3 gema clara
    c = parte('ic_bo_circulo')
    tubo(c, [(math.cos(a) * 0.82, math.sin(a) * 0.82, 0) for a in (i / 32 * math.tau for i in range(32))], [0.11], 0, 8, fechado=True)
    prisma(c, estrela(0, 0, 0.78, 0.42, 4), 0.2, 0, 0, 0.05, 1)
    for a in range(0, 360, 90):
        bola(c, (math.cos(math.radians(a)) * 0.82, math.sin(math.radians(a)) * 0.82, 0.06), (0.17, 0.17, 0.14), 1, seg=10, aneis=6)
    prisma(c, [(0, -0.4), (0.27, 0), (0, 0.4), (-0.27, 0)], 0.2, 2, 0.16, 0.07, 3)


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    cometa()
    cauda('cometa_cauda_a', 0)
    cauda('cometa_cauda_b', 1)
    placa()
    simbolos()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        print(nome, m, 'triângulos')
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas do cometa e das placas dos bônus, geradas por modelos/bonus.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
