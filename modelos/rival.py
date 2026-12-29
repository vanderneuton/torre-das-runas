"""Modela o mago rival do duelo no Blender e grava as formas em src/js/08-rival-blender.js.

Uso: python modelos/rival.py
Mesmas ferramentas e mesmos eixos dos monstros (monstros.py): x para o lado, y para cima, z para a frente.
Ele aparece longe, fora da muralha: chapéu, gola e cajado grandes para a figura ser reconhecida de longe.
Cores (de verdade em duelBuild, 06-treinos.js): 0 manto · 1 manto escuro · 2 preto · 3 ouro · 4 pele · 5 barba ·
6 traço do rosto · 7 olho aceso · 8 miolo do olho · 9 couro · 10 haste · 11 cristal · 12 cristal claro · 13 cristal escuro · 14 barba escura
"""
import math
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
from familiares import cristal, chapa, perfil, prisma, cone, bloco, girar, parte, curva, Vector
from monstros import bola, tubo, forma, disco

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-rival-blender.js'


def aro(a, r, y, rz=1.0, z=0.0):
    return math.sin(a) * r, y, math.cos(a) * r * rz + z


def rival():
    c = parte('m_rival_corpo')
    R = perfil([(1.8, 0.27), (1.5, 0.37), (1.12, 0.31), (0.8, 0.42), (0.4, 0.58), (0.04, 0.78)])
    N = 9

    def pt(th, v, fora=0.0):
        pontas = 0.16 * abs(math.sin(N * th / 2)) if v > 0.999 else 0
        y = 1.8 - v * 1.76 + pontas
        r = R(y) * (1 + 0.1 * v ** 2 * math.cos(N * th)) + fora
        return aro(th, r, y, 0.92)
    # manto pregueado, com a barra rasgada e escura
    chapa(c, lambda u, v: pt(u * math.tau, v), 54, 11, 0, lambda u, v: 1 if v > 0.88 or math.cos(N * u * math.tau) < -0.6 and v > 0.45 else 0)
    # painel preto da frente, com debrum de ouro e três olhos bordados
    L = 0.46
    chapa(c, lambda u, v: pt((u * 2 - 1) * L * (0.62 + 0.38 * v), v * 0.95, 0.03), 6, 10, 0.02, lambda u, v: 2)
    for s in (-1, 1):
        chapa(c, lambda u, v: pt(s * (L * (0.62 + 0.38 * v) + (u - 0.5) * 0.12), v * 0.96, 0.045), 2, 10, 0.025, lambda u, v: 3)
    for y, k in ((0.78, 1.0), (0.46, 1.25), (0.16, 1.45)):
        z = R(y) * 1.0 * 0.92 + 0.06 + 0.03 * k
        forma(c, (0, y, z), [(-0.13 * k, 0), (0, -0.065 * k), (0.13 * k, 0), (0, 0.065 * k)], 3, 0, -20)
        forma(c, (0, y, z + 0.012), [(-0.04 * k, 0), (0, -0.05 * k), (0.04 * k, 0), (0, 0.05 * k)], 11, 0, -20)
    # cinto e fivela com pedra
    tubo(c, [aro(i / 20 * math.tau, 0.365, 1.12, 0.95) for i in range(20)], [0.062], 9, 6, fechado=True)
    bola(c, (0, 1.12, 0.4), (0.15, 0.13, 0.05), 3, seg=12, aneis=6)
    bola(c, (0, 1.12, 0.44), (0.08, 0.075, 0.04), 11, seg=8, aneis=5)
    # sapatos de bico virado
    for s in (-1, 1):
        bola(c, (s * 0.22, 0.09, 0.68), (0.13, 0.1, 0.24), 9, (0, s * 10, 0), 10, 6)
        tubo(c, [(s * 0.25, 0.09, 0.84), (s * 0.28, 0.14, 1.0), (s * 0.28, 0.27, 0.99)], [0.075, 0.045, 0.012], 9, 7, 5)

    # mantelete preto em pontas, com borda de ouro
    P = 7

    def ombro(u, v, fora=0.0):
        th = u * math.tau
        k = abs(((P * u + 0.5) % 1) * 2 - 1)
        y = 1.93 - v * (0.27 + 0.2 * (1 - k))
        r = 0.24 + 0.4 * math.sin(min(1, v) * math.pi / 2) ** 0.8 + fora
        x, y, z = aro(th, r, y, 0.74, 0.0)
        return x * 1.08, y, z
    chapa(c, ombro, 42, 5, 0.03, lambda u, v: 2)
    chapa(c, lambda u, v: ombro(u, 0.84 + v * 0.18, 0.014), 42, 1, 0.045, lambda u, v: 3)
    for s in (-1, 1):  # ombreiras com dois chifres curvos
        bola(c, (s * 0.6, 1.8, 0.0), (0.25, 0.19, 0.27), 1, (0, 0, s * -22), 12, 7)
        tubo(c, [(s * 0.6 + math.sin(a) * 0.235, 1.755 - s * math.sin(a) * 0.09, math.cos(a) * 0.265) for a in (i / 14 * math.tau for i in range(14))], [0.036], 3, 5, fechado=True)
        tubo(c, [(s * 0.62, 1.9, 0.05), (s * 0.82, 2.06, 0.05), (s * 0.86, 2.34, 0.02)], [0.095, 0.07, 0.006], 3, 7, 7)
        tubo(c, [(s * 0.72, 1.82, -0.04), (s * 0.94, 1.88, -0.04), (s * 1.05, 2.06, -0.06)], [0.07, 0.05, 0.006], 3, 6, 6)

    # gola alta de vilão, aberta atrás da cabeça: preta por fora, vermelha por dentro, com aro de ouro
    def gola(u, v):
        th = math.radians(62 + u * 236)
        ab = abs(u * 2 - 1)
        alto = 0.4 + 0.08 * math.cos(ab * math.pi * 3) * (1 - 0.3 * ab) - 0.12 * ab
        r = 0.27 + 0.31 * v ** 1.3
        return aro(th, r, 1.84 + v * alto, 0.9, -0.02)
    chapa(c, gola, 30, 4, 0.035, lambda u, v: 2, c, 0)
    tubo(c, [gola(i / 26, 1) for i in range(27)], [0.03], 3, 5, 26)

    # mão esquerda erguida em garra (a chama fica à parte, para tremer)
    pts = [(-0.52, 1.72, 0.04), (-0.74, 1.42, 0.12), (-0.78, 1.4, 0.44)]
    tubo(c, pts, [0.12, 0.15, 0.22], 0, 10, 7)
    tubo(c, [(-0.775, 1.4, 0.36), (-0.782, 1.4, 0.46)], [0.222, 0.235], 3, 10, 1)
    bola(c, (-0.78, 1.4, 0.468), (0.19, 0.19, 0.02), 2, seg=10, aneis=5)
    bola(c, (-0.78, 1.42, 0.56), (0.1, 0.075, 0.12), 4, seg=8, aneis=6)
    for i in range(4):
        x = -0.87 + i * 0.06
        tubo(c, [(x, 1.43, 0.62), (x - 0.02 + i * 0.012, 1.47, 0.74), (x + (0.015 if i < 2 else -0.015), 1.6, 0.76)], [0.036, 0.032, 0.012], 4, 6, 5)
    tubo(c, [(-0.69, 1.43, 0.55), (-0.6, 1.5, 0.6), (-0.62, 1.6, 0.66)], [0.036, 0.032, 0.012], 4, 6, 4)

    # ---------- cabeça (origem no pescoço, y = 1,98) ----------
    h = parte('m_rival_cabeca')
    bola(h, (0, 0.13, 0.05), (0.27, 0.29, 0.26), 4, seg=14, aneis=9)
    for s in (-1, 1):  # orelhas pontudas
        prisma(h, [(s * 0.24, 0.08), (s * 0.3, 0.02), (s * 0.5, 0.22), (s * 0.25, 0.2)][::s], 0.05, 4, 0.02, 0.012)
    tubo(h, [(0, 0.16, 0.27), (0, 0.14, 0.42), (0, 0.03, 0.47)], [0.055, 0.062, 0.022], 4, 7, 6)  # nariz de gancho
    # barba comprida em três pontas e bigode caído
    def barba(u, v):
        th = (u * 2 - 1) * 1.25 * (1 - 0.35 * v)
        k = 1 - 0.78 * v ** 1.35
        y = 0.06 - v * (0.78 + 0.16 * abs(math.cos(1.5 * math.pi * (u * 2 - 1)))) - 0.05 * math.cos(th * 2)
        return math.sin(th) * 0.29 * k, y, 0.06 + math.cos(th) * 0.27 * (0.55 + 0.45 * k) + 0.34 * min(1, v / 0.42) ** 0.8 - 0.05 * v
    chapa(h, barba, 18, 8, 0.09, lambda u, v: 14 if int(u * 6) % 2 and v > 0.2 else 5)
    for s in (-1, 1):
        tubo(h, [(s * 0.015, -0.015, 0.35), (s * 0.16, -0.02, 0.36), (s * 0.28, -0.13, 0.33), (s * 0.3, -0.33, 0.36)], [0.045, 0.062, 0.045, 0.005], 5, 7, 9)
        tubo(h, [(s * 0.045, 0.235, 0.325), (s * 0.15, 0.3, 0.3), (s * 0.32, 0.42, 0.2)], [0.05, 0.055, 0.006], 14, 6, 6)  # sobrancelha brava
        tubo(h, [(s * 0.25, 0.12, 0.0), (s * 0.31, -0.12, 0.02), (s * 0.27, -0.42, 0.06)], [0.07, 0.06, 0.005], 5, 6, 6)  # cabelo do lado
    # chapéu enorme, torto, com a ponta caída para trás
    def aba(u, v, d=0.0):
        a = u * math.tau
        r = 0.23 + v * 0.47
        return math.sin(a) * r, 0.34 + 0.1 * v * v * math.cos(2 * a) + 0.05 * v * math.sin(3 * a + 0.6) - 0.05 * v * math.cos(a) + d, math.cos(a) * r + 0.02
    chapa(h, aba, 32, 3, 0.045, lambda u, v: 0, h, 1)
    tubo(h, [aba(i / 32, 1, 0.0) for i in range(32)], [0.034], 3, 5, fechado=True)
    copa = [(0, 0.3, 0.02), (0.0, 0.56, 0.0), (0.03, 0.82, -0.07), (0.1, 1.04, -0.2), (0.24, 1.14, -0.36), (0.4, 1.06, -0.46)]
    tubo(h, copa, [0.315, 0.255, 0.185, 0.13, 0.08, 0.012], 0, 14, 18)
    for y, r, i in ((0.68, 0.232, 0), (0.88, 0.175, 1)):  # dobras do pano
        q = curva(copa, 18)[7 + i * 3]
        tubo(h, [(q.x + math.sin(a) * r, q.y + 0.03 * math.sin(a), q.z + math.cos(a) * r * 0.95) for a in (k / 14 * math.tau for k in range(14))], [0.02], 1, 4, fechado=True)
    cone(h, (0, 0.415, 0.012), 0.315, 0.292, 0.13, 2, lados=16, borda=0.012, borda_cor=3)
    bola(h, (0.42, 1.04, -0.47), (0.062, 0.062, 0.062), 3, seg=8, aneis=5)
    # fivela: um olho de rubi
    prisma(h, [(-0.17, 0.43), (0, 0.3), (0.17, 0.43), (0, 0.6)], 0.05, 3, 0.335, 0.014)
    bola(h, (0, 0.44, 0.365), (0.085, 0.075, 0.035), 11, seg=10, aneis=6)
    bola(h, (-0.025, 0.465, 0.395), (0.026, 0.022, 0.012), 12, seg=6, aneis=4)

    r = parte('m_rival_rosto')  # olhos acesos, sem contorno: não somem de longe
    for s in (-1, 1):
        q = (s * 0.125, 0.175, 0.292)
        forma(r, q, [(-s * 0.1, -0.052), (s * 0.02, -0.075), (s * 0.115, -0.01), (s * 0.12, 0.09), (-s * 0.09, 0.012)], 6, s * 22, -4, 0.0)
        forma(r, q, [(-s * 0.075, -0.036), (s * 0.02, -0.054), (s * 0.092, -0.004), (s * 0.095, 0.058), (-s * 0.065, 0.002)], 7, s * 22, -4, 0.012)
        disco(r, q, 0.021, 0.034, 6, s * 22, -4, 0.022, 7, s * 0.01, -0.008)

    # ---------- capa (origem na nuca; balança com o vento) ----------
    k = parte('m_rival_capa')

    def capa(u, v):
        a = math.radians(98 + u * 164)
        rasgo = 0.2 * abs(math.sin(u * math.pi * 6)) if v > 0.999 else 0
        x, y, z = aro(a, 0.42 + 0.62 * v ** 1.15 + 0.045 * v * math.cos(u * math.tau * 5), -1.78 * v + rasgo, 0.8, -0.04)
        return x, y, z - 0.12 * v
    chapa(k, capa, 36, 7, 0.035, lambda u, v: 2, k, 1)

    # ---------- braço do cajado (origem no ombro direito); o cajado passa em x = 0,16 e z = 0,3 ----------
    b = parte('m_rival_braco')
    X, Z = 0.2, 0.34
    tubo(b, [(-0.08, 0.02, 0.0), (0.12, -0.26, 0.06), (0.17, -0.34, 0.24)], [0.12, 0.155, 0.22], 0, 10, 7)
    tubo(b, [(0.165, -0.335, 0.19), (0.175, -0.35, 0.28)], [0.222, 0.235], 3, 10, 1)
    bola(b, (0.175, -0.35, 0.285), (0.19, 0.19, 0.02), 2, seg=10, aneis=5)
    bola(b, (X - 0.03, -0.35, Z), (0.1, 0.12, 0.09), 4, seg=8, aneis=6)
    for i in range(4):
        y = -0.275 - i * 0.052
        tubo(b, [(X - 0.08, y, Z + 0.05), (X + 0.01, y, Z + 0.1), (X + 0.095, y, Z + 0.03)], [0.034, 0.036, 0.022], 4, 6, 4)
    tubo(b, [(X, -1.72, Z), (X + 0.035, -1.2, Z), (X - 0.03, -0.6, Z), (X + 0.03, 0.1, Z), (X, 0.62, Z)], [0.05, 0.06, 0.062, 0.062, 0.08], 10, 8, 16)
    cone(b, (X, -1.72, Z), 0.012, 0.07, 0.2, 3, lados=8, borda=0.01)
    for y in (-1.45, -0.05, 0.56):
        cone(b, (X, y, Z), 0.092, 0.092, 0.085, 3, lados=10, borda=0.014)
    for s in (-1, 1):  # duas garras abraçam o cristal
        tubo(b, [(X, 0.6, Z), (X + s * 0.27, 0.72, Z), (X + s * 0.36, 1.02, Z), (X + s * 0.2, 1.34, Z)], [0.09, 0.078, 0.06, 0.006], 10, 8, 12)
        tubo(b, [(X + s * 0.31, 0.8, Z), (X + s * 0.46, 0.84, Z), (X + s * 0.54, 0.98, Z)], [0.055, 0.04, 0.005], 3, 6, 5)
    tubo(b, [(X, 0.6, Z), (X, 0.72, Z - 0.2), (X, 0.98, Z - 0.24)], [0.08, 0.06, 0.006], 10, 7, 7)

    g = parte('m_rival_gema')  # origem no centro do cristal
    cristal(g, (0, -0.02, 0), 0.36, 0.19, (11, 12, 11, 13), (0, 0, 0), 6)
    cristal(g, (0, 0.02, 0), 0.3, 0.19, (13, 11, 11), (180, 0, 0), 6)

    fogo = parte('m_rival_chama')  # origem na palma da mão esquerda
    f.chama(fogo, (0, 0, 0), 0.5, 0.15, 11, (0, 0, 0), 0.25, 8)
    f.chama(fogo, (0.0, 0.01, 0.055), 0.32, 0.1, 7, (0, 0, 0), 0.2, 7)


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    rival()
    linhas, total = [], 0
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        total += m
        print(nome, m)
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas do mago rival do duelo, geradas por modelos/rival.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%d triângulos, %.0f KB' % (total, SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
