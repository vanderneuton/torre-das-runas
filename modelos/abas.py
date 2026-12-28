"""Modela no Blender os ícones das 9 abas do grimório e grava as formas em src/js/08-abas-blender.js.

Uso: python modelos/abas.py
Usa as mesmas ferramentas dos familiares (familiares.py). Cada ícone é centralizado no fim (enquadra) e aparece com uns 28 pixels:
poucas peças, grandes, e uma cor forte por aba. As cores de cada número ficam em ICO3D (16-artes-melhorias.js).
"""
import math
from pathlib import Path

import familiares as f  # traz o Blender
from familiares import bloco, bola, cone, parte, prisma, tubo

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-abas-blender.js'


def suave(pts, n=4):
    """Contorno fechado e arredondado que passa pelos pontos."""
    r, m = [], len(pts)
    for i in range(m):
        a, b, c, d = (pts[(i + k - 1) % m] for k in range(4))
        for j in range(n):
            t = j / n
            r.append(tuple(0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3) for e in (0, 1)))
    return r


def estrela(x, y, r, dentro=0.48, n=5):
    return [(x + math.cos(math.radians(90 + i * 180 / n)) * r * (dentro if i % 2 else 1), y + math.sin(math.radians(90 + i * 180 / n)) * r * (dentro if i % 2 else 1)) for i in range(n * 2)]


# ---------- Familiares, a lâmpada de invocar: 0 ouro · 1 ouro claro · 2 espírito · 4 preto · 5 branco ----------
def fam():
    c = parte('ic_ab_fam')
    bola(c, (-0.14, -0.55, 0), (0.62, 0.3, 0.44), 0, seg=18, aneis=10)
    cone(c, (-0.14, -0.9, 0), 0.4, 0.24, 0.2, 1, lados=16, borda=0.03)
    cone(c, (-0.14, -0.29, 0), 0.36, 0.26, 0.1, 1, lados=16, borda=0.02)
    tubo(c, [(0.3, -0.62, 0), (0.62, -0.52, 0), (0.78, -0.26, 0), (1.0, -0.14, 0)], [0.24, 0.17, 0.11, 0.13], 0, 10)
    tubo(c, [(-0.66, -0.42, 0), (-0.98, -0.32, 0), (-1.0, -0.66, 0), (-0.62, -0.72, 0)], [0.075], 1, 8)
    # o espírito que sai do bico, com o rosto virado para quem olha (a foto é tirada um pouco de lado)
    tubo(c, [(0.95, -0.12, 0), (0.98, 0.1, 0), (0.66, 0.08, 0.02), (0.3, 0.2, 0.04)], [0.09, 0.14, 0.17, 0.26], 2, 12)
    bola(c, (-0.05, 0.4, 0.04), (0.56, 0.5, 0.5), 2, seg=22, aneis=14)
    tubo(c, [(-0.05, 0.72, 0.02), (0.0, 0.96, 0), (0.2, 1.02, 0), (0.3, 0.88, 0)], [0.34, 0.19, 0.1, 0.01], 2, 12)
    n = len(c)
    for s in (-1, 1):
        bola(c, (s * 0.21, 0.02, 0.44), (0.15, 0.19, 0.07), 5, (0, s * 20, 0), 14, 9)
        bola(c, (s * 0.195, 0.0, 0.5), (0.085, 0.125, 0.04), 4, (0, s * 20, 0), 12, 8)
    tubo(c, [(-0.1, -0.22, 0.45), (0, -0.27, 0.46), (0.1, -0.22, 0.45)], [0.035], 4, 6)
    giro = f.girar((0, 20, 0))
    c[n:] = [([giro @ v + f.Vector((-0.05, 0.4, 0.04)) for v in pts], k) for pts, k in c[n:]]


# ---------- Melhorias, os degraus até a estrela: 0 a 2 pedras · 3 a 5 topos claros · 6 estrela · 7 estrela clara ----------
def upg():
    c = parte('ic_ab_upg')
    for i, alto in enumerate((0.5, 0.92, 1.34)):
        x = -0.66 + i * 0.66
        bloco(c, (x, -1 + alto / 2, 0), (0.62, alto, 0.7), i, borda=0.05)
        bloco(c, (x, -1 + alto, 0), (0.7, 0.2, 0.78), 3 + i, borda=0.05)
    prisma(c, estrela(-0.36, 0.5, 0.56), 0.26, 6, 0.1, 0.06, 7)


# ---------- Batalha, o elmo com penacho: 0 aço · 1 aço claro · 2 escuro · 3 ouro · 4 penacho · 5 penacho claro ----------
def war():
    c = parte('ic_ab_war')
    tubo(c, [(0.0, 0.62, -0.05), (-0.1, 0.92, -0.05), (-0.5, 0.96, -0.08), (-0.84, 0.62, -0.1), (-0.92, 0.1, -0.1)], [0.13, 0.22, 0.27, 0.22, 0.02], 4, 12)
    tubo(c, [(-0.16, 1.0, 0.12), (-0.5, 1.02, 0.12), (-0.8, 0.74, 0.08)], [0.03, 0.07, 0.03], 5, 8)
    bola(c, (0.08, 0.08, 0), (0.7, 0.72, 0.66), 0, seg=20, aneis=13)
    cone(c, (0.08, -0.38, 0), 0.6, 0.69, 0.86, 0, lados=20, borda=0.03)
    cone(c, (0.08, -0.86, 0), 0.74, 0.66, 0.2, 3, lados=20, borda=0.03)
    # a viseira: o breu e a barra do meio
    prisma(c, [(-0.44, -0.02), (0.6, -0.02), (0.6, 0.3), (-0.44, 0.3)], 0.3, 2, 0.5, 0.05)
    prisma(c, [(-0.03, -0.68), (0.19, -0.68), (0.19, 0.76), (-0.03, 0.76)], 0.16, 3, 0.64, 0.04)
    bola(c, (-0.3, 0.46, 0.44), (0.15, 0.08, 0.06), 1, (0, -30, 38), 10, 6)


# ---------- Colecionáveis, a ânfora antiga: 0 barro · 1 barro escuro · 2 faixa · 3 ouro ----------
def rel():
    c = parte('ic_ab_rel')
    for s in (-1, 1):
        tubo(c, [(s * 0.2, 0.7, 0), (s * 0.66, 0.78, 0), (s * 0.82, 0.46, 0), (s * 0.5, 0.18, 0)], [0.09], 1, 8)
    corpo = ((-0.94, 0.26), (-0.8, 0.24), (-0.5, 0.48), (-0.1, 0.68), (0.18, 0.64), (0.4, 0.4), (0.58, 0.24), (0.84, 0.24))
    tubo(c, [(0, y, 0) for y, _ in corpo], [r for _, r in corpo], 0, 20)
    cone(c, (0, -0.92, 0), 0.4, 0.3, 0.18, 1, lados=20, borda=0.03)
    cone(c, (0, 0.9, 0), 0.34, 0.4, 0.17, 3, lados=20, borda=0.03)
    cone(c, (0, -0.06, 0), 0.71, 0.715, 0.38, 2, lados=20, borda=0.02)
    for y, r in ((0.17, 0.7), (-0.29, 0.66)):
        cone(c, (0, y, 0), r, r, 0.09, 3, lados=20, borda=0.02)
    for a in (-66, -22, 22, 66):
        g = math.radians(a)
        n = len(c)
        prisma(c, [(0, -0.15), (0.13, 0), (0, 0.15), (-0.13, 0)], 0.08, 3, borda=0.02, rot=(0, a, 0))
        fora = f.Vector((math.sin(g) * 0.71, -0.06, math.cos(g) * 0.71))
        c[n:] = [([v + fora for v in pts], k) for pts, k in c[n:]]


# ---------- Despertar, a borboleta: 0 asa · 1 asa clara · 2 asa de baixo · 3 corpo · 4 brilho ----------
def awk():
    c = parte('ic_ab_awk')
    cima = [(0.04, 0.02), (0.18, 0.5), (0.56, 0.92), (0.98, 0.9), (1.04, 0.5), (0.8, 0.1), (0.4, -0.08)]
    baixo = [(0.04, -0.02), (0.44, -0.06), (0.78, -0.26), (0.8, -0.66), (0.54, -0.94), (0.26, -0.72), (0.12, -0.34)]
    dentro = [(0.26, 0.2), (0.42, 0.54), (0.66, 0.72), (0.84, 0.64), (0.8, 0.4), (0.56, 0.18)]
    for s in (-1, 1):
        def lado(p):
            q = [(s * x, y) for x, y in suave(p, 3)]
            return q[::-1] if s > 0 else q
        prisma(c, lado(baixo), 0.12, 2, -0.04, 0.04)
        prisma(c, lado(cima), 0.14, 0, 0.02, 0.04)
        prisma(c, lado(dentro), 0.08, 1, 0.1, 0.03)
        bola(c, (s * 0.54, -0.5, 0.04), (0.16, 0.18, 0.05), 4, seg=12, aneis=7)
        tubo(c, [(s * 0.04, 0.42, 0.08), (s * 0.12, 0.76, 0.1), (s * 0.3, 0.98, 0.1)], [0.035], 3, 6)
        bola(c, (s * 0.31, 0.99, 0.1), (0.075, 0.075, 0.075), 4, seg=8, aneis=6)
    tubo(c, [(0, -0.62, 0.08), (0, -0.2, 0.1), (0, 0.24, 0.1)], [0.05, 0.13, 0.14], 3, 10)
    bola(c, (0, 0.36, 0.1), (0.17, 0.17, 0.17), 3, seg=12, aneis=8)


# ---------- Mascote, a casinha: 0 parede · 1 parede clara · 2 telhado · 3 telhado claro · 4 escuro · 5 olhos · 6 ouro ----------
def pet():
    c = parte('ic_ab_pet')
    bloco(c, (0, -0.42, -0.06), (1.3, 1.1, 0.9), 0, borda=0.04)
    prisma(c, [(-0.68, -0.98), (0.68, -0.98), (0.68, 0.1), (0, 0.76), (-0.68, 0.1)], 0.14, 1, 0.42, 0.03)
    for s in (-1, 1):
        bloco(c, (s * 0.46, 0.44, 0.04), (1.32, 0.22, 1.24), 2, (0, 0, -s * 43), 0.05, 3)
    porta = [(-0.4, -0.99), (0.4, -0.99), (0.4, -0.38)] + [(0.4 * math.cos(math.radians(a)), -0.38 + 0.4 * math.sin(math.radians(a))) for a in range(20, 180, 20)] + [(-0.4, -0.38)]
    prisma(c, porta, 0.08, 4, 0.5, 0.02)
    for s in (-1, 1):
        bola(c, (s * 0.17, -0.42, 0.56), (0.13, 0.17, 0.05), 5, seg=12, aneis=8)
        bola(c, (s * 0.17, -0.42, 0.61), (0.055, 0.115, 0.02), 4, seg=8, aneis=6)
    bola(c, (0, 0.3, 0.52), (0.13, 0.13, 0.07), 6, seg=12, aneis=8)


# ---------- Treinos, o halter: 0 peso · 1 peso claro · 3 ouro ----------
def tre():
    c = parte('ic_ab_tre')
    g = -50
    d = (math.sin(math.radians(-g)), math.cos(math.radians(g)))

    def disco(k, r, esp, cor, claro=None, lados=8):
        cone(c, (d[0] * k, d[1] * k, 0), r, r, esp, cor, (0, 0, g), lados, 0.045, claro)
    disco(0, 0.17, 1.9, 3, lados=14)
    for s in (-1, 1):
        disco(s * 0.46, 0.7, 0.3, 0, 1, 24)
        disco(s * 0.76, 0.5, 0.26, 0, 1, 24)
        disco(s * 0.95, 0.2, 0.16, 3, lados=10)


# ---------- Atividades, a placa dos caminhos: 0 poste · 1 placa de cima · 2 borda · 3 placa de baixo · 4 borda · 5 grama · 6 ouro ----------
def lib():
    c = parte('ic_ab_lib')
    bola(c, (0, -0.98, 0), (0.62, 0.24, 0.42), 5, seg=16, aneis=8)
    bloco(c, (0, -0.1, 0), (0.24, 1.9, 0.24), 0, borda=0.04)
    bola(c, (0, 0.92, 0), (0.18, 0.16, 0.18), 6, seg=12, aneis=8)
    prisma(c, [(-0.74, 0.24), (0.6, 0.24), (1.02, 0.5), (0.6, 0.76), (-0.74, 0.76)], 0.18, 1, 0.18, 0.05, 2)
    prisma(c, [(-0.6, -0.42), (0.74, -0.42), (0.74, 0.1), (-0.6, 0.1), (-1.02, -0.16)], 0.18, 3, 0.18, 0.05, 4)
    for x0, x1, y, cor in ((-0.46, 0.44, 0.5, 2), (-0.44, 0.46, -0.16, 4)):
        bloco(c, ((x0 + x1) / 2, y, 0.28), (x1 - x0, 0.11, 0.06), cor, borda=0.02)


# ---------- Cosméticos, a paleta de tintas: 0 madeira · 1 borda · 2 a 6 tintas · 7 cabo · 8 metal · 9 pelo do pincel ----------
def cos():
    c = parte('ic_ab_cos')
    borda = suave([(-0.98, 0.05), (-0.72, 0.62), (-0.1, 0.84), (0.58, 0.68), (0.94, 0.2), (0.72, -0.16), (0.34, -0.2), (0.26, -0.52), (0.0, -0.86), (-0.56, -0.76)], 4)
    prisma(c, borda[::-1], 0.2, 0, 0, 0.05, 1)
    for x, y, r, k in ((-0.6, 0.2, 0.2, 2), (-0.3, 0.55, 0.19, 3), (0.2, 0.58, 0.2, 4), (0.6, 0.28, 0.18, 5), (-0.55, -0.32, 0.2, 6)):
        bola(c, (x, y, 0.1), (r, r, 0.12), k, seg=12, aneis=8)
    tubo(c, [(0.98, -0.98, 0.32), (0.4, -0.38, 0.34)], [0.07, 0.11], 7, 10)
    tubo(c, [(0.42, -0.4, 0.34), (0.2, -0.17, 0.35)], [0.13, 0.14], 8, 10)
    tubo(c, [(0.22, -0.19, 0.35), (0.04, 0.0, 0.36), (-0.16, 0.16, 0.36)], [0.13, 0.16, 0.01], 9, 10)


def enquadra(tris, lado=1.03):
    """Deixa o ícone no meio e do maior tamanho que cabe na foto do jogo (girada como em icones3d)."""
    giro = f.Matrix.Rotation(0.22, 4, 'X') @ f.Matrix.Rotation(-0.36, 4, 'Y')
    v = [giro @ q for pts, _ in tris for q in pts]
    a, b = ([m(q[e] for q in v) for e in (0, 1)] for m in (min, max))
    k = 2 * lado / max(b[0] - a[0], b[1] - a[1])
    meio = giro.inverted() @ f.Vector(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0))
    return [([(q - meio) * k for q in pts], cor) for pts, cor in tris]


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    for m in (fam, upg, war, rel, awk, pet, tre, lib, cos):
        m()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(enquadra(tris))
        print('%-12s %5d triângulos' % (nome, m))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas dos ícones das abas, geradas por modelos/abas.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
