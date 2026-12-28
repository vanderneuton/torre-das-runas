"""Modela no Blender a carroça do Reino Vivo, com o cavalo e as três cargas, e grava as formas em src/js/08-carroca-blender.js.

Uso: python modelos/carroca.py
Usa as ferramentas dos familiares (familiares.py) e do rosto dos monstros (monstros.py). Eixos do jogo: x para o lado,
y para cima, z para a frente (o cavalo olha para +z). As cores de verdade ficam no jogo (CARROCA, em 15-reino-modelos.js).
Na tela ela é pequena: poucas peças, formas grandes e cores bem separadas.
"""
import math
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
from familiares import bola, tubo, cone, bloco, prisma, chapa, cristal, parte
from monstros import disco, forma

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-carroca-blender.js'

# cavalo e carroça: 0 pelo · 1 pelo escuro · 2 crina · 3 focinho · 4 casco · 5 couro · 6 ouro · 7 pano · 8 pano escuro
#                   9 preto · 10 branco · 11 madeira · 12 madeira clara · 13 madeira escura · 14 ferro
EIXO = (0, 0.95, -1.55)  # onde a roda gira
CABECA = (0, 2.2, 2.75)  # onde o pescoço gira


def anel(p, y, z, rx, ry, r, cor, inc=0.0, n=18):
    """Correia em volta do corpo do cavalo, de pé e inclinada 'inc' para a frente."""
    tubo(p, [(math.sin(a) * rx, y + math.cos(a) * ry, z + math.cos(a) * inc) for a in (i / n * math.tau for i in range(n))], [r], cor, 6, fechado=True)


def corpo():
    c = parte('car_corpo')
    # cavalo: barriga redonda, peito largo e ancas
    tubo(c, [(0, 1.56, 0.78), (0, 1.55, 1.05), (0, 1.5, 1.65), (0, 1.58, 2.25), (0, 1.66, 2.6)], [0.36, 0.57, 0.6, 0.6, 0.42], 0, 14, 12)
    for s in (-1, 1):
        bola(c, (s * 0.27, 1.45, 1.05), (0.33, 0.48, 0.42), 0, seg=12, aneis=8)
        bola(c, (s * 0.27, 1.42, 2.32), (0.3, 0.44, 0.36), 0, seg=12, aneis=8)

    # manta com franja dourada, na cor do vilarejo
    def manta(u, v):
        a, z = (u - 0.5) * 3.5, 1.24 + v * 0.78
        return math.sin(a) * 0.665, 1.53 + math.cos(a) * 0.655, z
    chapa(c, manta, 14, 5, 0.05, lambda u, v: 6 if u < 0.09 or u > 0.91 else 8 if v < 0.2 or v > 0.8 else 7)
    # coelheira acolchoada, com argolas de ouro, e a barrigueira
    anel(c, 1.72, 2.46, 0.52, 0.62, 0.125, 5, -0.16)
    anel(c, 1.72, 2.59, 0.45, 0.55, 0.05, 6, -0.16)
    bola(c, (0, 1.12, 2.8), (0.13, 0.15, 0.07), 6, seg=9, aneis=6)
    for s in (-1, 1):
        bola(c, (s * 0.55, 1.62, 2.5), (0.09, 0.11, 0.11), 6, seg=8, aneis=6)
    # varais que saem da carroça e abraçam o cavalo
    for s in (-1, 1):
        tubo(c, [(s * 0.78, 1.02, -0.35), (s * 0.82, 1.14, 0.7), (s * 0.78, 1.36, 1.8), (s * 0.7, 1.56, 2.68)], [0.095, 0.095, 0.085, 0.07], 13, 7, 9)
        bola(c, (s * 0.69, 1.575, 2.72), (0.1, 0.1, 0.1), 6, seg=8, aneis=6)
        tubo(c, [(s * 0.74, 1.45, 2.28), (s * 0.6, 1.95, 2.42)], [0.045], 5, 5, 1)
        # rédeas até o banco
        tubo(c, [(s * 0.3, 2.28, 2.5), (s * 0.34, 2.2, 1.6), (s * 0.3, 2.02, 0.6), (s * 0.2, 2.0, 0.0)], [0.032], 5, 4, 8)

    # carroça: piso, tábuas dos lados que abrem para fora e quinas de ferro
    bloco(c, (0, 1.12, -1.55), (1.66, 0.16, 2.7), 13, borda=0.03)
    for s in (-1, 1):
        for i, (y, x, cor) in enumerate(((1.36, 0.9, 11), (1.7, 1.0, 12))):
            bloco(c, (s * x, y, -1.55), (0.13, 0.32, 2.74 + i * 0.14), cor, (0, 0, s * -16), 0.035, 12 if i == 0 else 6)
        for z in (-2.72, -0.38):
            bloco(c, (s * 1.0, 1.53, z), (0.2, 0.82, 0.2), 13, (0, 0, s * -16), 0.04)
            bola(c, (s * 1.12, 2.0, z), (0.12, 0.12, 0.12), 6, seg=8, aneis=6)
        bloco(c, (s * 0.96, 1.53, -1.55), (0.17, 0.72, 0.17), 13, (0, 0, s * -16), 0.03)
    for z, inc in ((-0.2, 8), (-2.9, -8)):  # frente e tampa de trás
        bloco(c, (0, 1.36, z), (1.72, 0.32, 0.12), 11, (inc, 0, 0), 0.035, 12)
        bloco(c, (0, 1.7, z * 1.0 + (0.045 if inc > 0 else -0.045)), (1.92, 0.32, 0.12), 12, (inc, 0, 0), 0.035)
    # brasão do vilarejo na tampa de trás
    prisma(c, [(-0.3, 1.78), (-0.3, 1.42), (0, 1.16), (0.3, 1.42), (0.3, 1.78)], 0.08, 7, -3.03, 0.03, 6)
    # banco do cocheiro
    bloco(c, (0, 1.9, -0.02), (1.4, 0.12, 0.42), 12, borda=0.035)
    bloco(c, (0, 1.98, -0.02), (1.1, 0.09, 0.34), 7, borda=0.04, borda_cor=8)
    # eixo e bandeirinha
    tubo(c, [(-1.32, EIXO[1], EIXO[2]), (1.32, EIXO[1], EIXO[2])], [0.1], 14, 8, 1)
    tubo(c, [(-0.98, 1.6, -2.76), (-1.02, 3.75, -2.86)], [0.06, 0.05], 13, 6, 1)
    bola(c, (-1.02, 3.82, -2.86), (0.11, 0.11, 0.11), 6, seg=8, aneis=6)
    chapa(c, lambda u, v: (-1.0 + 0.1 * math.sin(u * 5), 3.66 - v * 0.62 + (v - 0.5) * u * 0.5 - 0.1 * u, -2.92 - u * 1.05), 7, 3, 0.05, lambda u, v: 8 if u < 0.16 else 7)


def cabeca():
    """Gira na base do pescoço (CABECA)."""
    c = parte('car_cabeca')
    tubo(c, [(0, -0.42, -0.26), (0, 0.05, 0.0), (0, 0.42, 0.22), (0, 0.62, 0.34)], [0.42, 0.36, 0.29, 0.26], 0, 12, 7)
    bola(c, (0, 0.7, 0.5), (0.38, 0.39, 0.43), 0, (14, 0, 0), 16, 11)
    tubo(c, [(0, 0.62, 0.66), (0, 0.46, 0.95), (0, 0.36, 1.14)], [0.3, 0.25, 0.24], 0, 12, 5)
    bola(c, (0, 0.34, 1.17), (0.275, 0.24, 0.23), 3, (14, 0, 0), 14, 9)
    for s in (-1, 1):  # orelhas
        cone(c, (s * 0.21, 1.2, 0.36), 0.125, 0.004, 0.42, 0, (-6, 0, s * -14), 7)
        cone(c, (s * 0.21, 1.17, 0.42), 0.07, 0.004, 0.3, 3, (-6, 0, s * -14), 6)
    # crina em mechas gordas e o topete
    for y, z, r, k in ((1.06, 0.22, 0.18, 0.32), (0.84, 0.04, 0.2, 0.38), (0.54, -0.1, 0.21, 0.4), (0.24, -0.27, 0.2, 0.38), (-0.02, -0.42, 0.17, 0.32)):
        bola(c, (0.05, y, z), (r * 0.85, k * 0.78, r * 1.15), 2, (24, 0, 12), 9, 7)
    for x, y, z, g in ((0.0, 1.08, 0.6, 0), (0.12, 1.06, 0.57, 26), (-0.11, 1.1, 0.53, -24)):
        bola(c, (x, y, z), (0.1, 0.24, 0.11), 2, (-48, 0, g), 8, 6)
    # cabresto
    tubo(c, [(math.sin(a) * 0.29, 0.46 + math.cos(a) * 0.275, 0.92 + math.cos(a) * 0.12) for a in (i / 14 * math.tau for i in range(14))], [0.042], 5, 5, fechado=True)
    for s in (-1, 1):
        tubo(c, [(s * 0.29, 0.46, 0.92), (s * 0.375, 0.53, 0.6), (s * 0.33, 0.86, 0.26)], [0.036], 5, 5, 5)
        bola(c, (s * 0.3, 0.46, 0.92), (0.055, 0.08, 0.08), 6, seg=8, aneis=5)

    r = parte('car_rosto')  # sem contorno, para ficar nítido de longe
    for s in (-1, 1):
        o, yaw = (s * 0.3, 0.79, 0.76), s * 52  # olho grande e manso: pupila cheia, dois brilhos e a pálpebra
        disco(r, o, 0.135, 0.17, 9, yaw, 6, 0.0, 14)
        disco(r, o, 0.108, 0.142, 10, yaw, 6, 0.006, 14)
        disco(r, o, 0.082, 0.118, 9, yaw, 6, 0.011, 12, -s * 0.012, -0.01)
        disco(r, o, 0.032, 0.04, 10, yaw, 6, 0.016, 8, -s * 0.03, 0.05)
        disco(r, o, 0.016, 0.02, 10, yaw, 6, 0.016, 7, s * 0.025, -0.055)
        forma(r, o, [(-0.142, 0.085), (0.142, 0.085), (0.125, 0.14), (0.07, 0.18), (-0.07, 0.18), (-0.125, 0.14)], 1, yaw, 6, 0.024)
        disco(r, (s * 0.125, 0.39, 1.385), 0.04, 0.055, 9, s * 28, 4, 0.012, 9)


def membros():
    p = parte('car_perna')  # a origem é o quadril
    tubo(p, [(0, 0.12, 0), (0, -0.32, 0.02), (0, -0.7, 0.0)], [0.23, 0.165, 0.14], 0, 10, 6)
    cone(p, (0, -0.84, 0.0), 0.235, 0.15, 0.3, 2, lados=10, borda=0.03)
    cone(p, (0, -1.05, 0.02), 0.24, 0.2, 0.2, 4, lados=10, borda=0.025)

    r = parte('car_rodas')  # as duas rodas e nada mais: giram juntas no eixo
    for s in (-1, 1):
        x = s * 1.3
        aro = [(x, math.cos(a) * 0.8, math.sin(a) * 0.8) for a in (i / 20 * math.tau for i in range(20))]
        tubo(r, aro, [0.125], 11, 6, fechado=True)
        tubo(r, [(x, y * 1.135, z * 1.135) for _, y, z in aro], [0.055], 14, 4, fechado=True)
        for i in range(6):
            a = i / 6 * math.tau
            bloco(r, (x, math.cos(a) * 0.42, math.sin(a) * 0.42), (0.11, 0.72, 0.13), 12, (math.degrees(a), 0, 0), 0.025)
        cone(r, (x, 0, 0), 0.2, 0.2, 0.3, 13, (0, 0, 90), 10, 0.035)
        bola(r, (x + s * 0.16, 0, 0), (0.09, 0.12, 0.12), 6, seg=9, aneis=6)

    q = parte('car_rabo')  # nasce na garupa, cai para trás
    tubo(q, [(0, 0.05, 0.1), (0, 0.06, -0.12), (0, -0.2, -0.3), (0, -0.6, -0.3), (0, -0.92, -0.2)], [0.09, 0.14, 0.19, 0.17, 0.006], 2, 9, 10)


# ---------- Cargas: ficam em cima do piso (y = 1,2; z de -2,8 a -0,4) ----------
def saco(p, x, z, k, cor, corda, giro=0, tomba=0):
    bola(p, (x, 1.2 + 0.5 * k, z), (0.46 * k, 0.58 * k, 0.44 * k), cor, (tomba, giro, 0), 12, 9, lambda a, b, c: (a * (1 - 0.18 * b), b, c * (1 - 0.18 * b)))
    cone(p, (x, 1.2 + 1.14 * k, z), 0.13 * k, 0.24 * k, 0.26 * k, cor, (tomba, giro, 0), 9)
    tubo(p, [(x + math.sin(a) * 0.15 * k, 1.2 + 1.02 * k, z + math.cos(a) * 0.15 * k) for a in (i / 10 * math.tau for i in range(10))], [0.05 * k], corda, 5, fechado=True)


def carga_moinho():
    """0 saco · 1 corda · 2 cenoura · 3 folha · 4 trigo · 5 trigo claro · 6 abóbora · 7 abóbora escura · 8 saco claro"""
    c = parte('car_carga_moinho')
    saco(c, -0.44, -0.98, 1.3, 0, 1, 10)
    saco(c, 0.48, -0.95, 1.12, 8, 1, -12)
    saco(c, -0.12, -1.72, 1.45, 8, 1, 30)
    for i in range(8):  # abóbora de gomos
        a = i / 8 * math.tau
        bola(c, (0.5 + math.sin(a) * 0.19, 1.62, -2.28 + math.cos(a) * 0.19), (0.24, 0.35, 0.24), 6 if i % 2 else 7, seg=9, aneis=7)
    tubo(c, [(0.5, 1.9, -2.28), (0.52, 2.08, -2.28), (0.6, 2.16, -2.3)], [0.07, 0.05, 0.045], 3, 6, 4)
    for x, z, g, t in ((-0.66, -2.5, 10, -8), (-0.36, -2.55, -6, -14), (-0.06, -2.52, -14, 4)):  # cenouras de pé, folhas para cima
        cone(c, (x, 1.78, z), 0.03, 0.19, 0.9, 2, (t, 0, g), 9, 0.03)
        for k in (-26, 0, 26):
            bola(c, (x - math.sin(math.radians(g + k)) * 0.2, 2.44, z + math.sin(math.radians(t)) * 0.3), (0.075, 0.28, 0.075), 3, (t, 0, g + k), 7, 6)
    for i in range(6):  # feixe de trigo encostado no canto: haste e espiga de três andares
        a = math.radians(-34 + i * 9)
        d = (-math.sin(a), math.cos(a))
        z = -1.42 - 0.12 * (i % 2)
        tubo(c, [(0.52, 1.25, z), (0.52 + d[0] * 1.3, 1.25 + d[1] * 1.3, z)], [0.035], 5, 4, 1)
        for k in range(3):
            h = 1.3 + k * 0.17
            cone(c, (0.52 + d[0] * h, 1.25 + d[1] * h, z), 0.075, 0.125 if k < 2 else 0.01, 0.2 if k < 2 else 0.3, 4 if k % 2 else 5, (0, 0, math.degrees(a)), 6)


def carga_forja():
    """0 a 2 rosa · 3 a 5 azul · 6 a 8 dourado · 9 pedra · 10 pedra clara"""
    c = parte('car_carga_forja')
    for i, (x, z, k) in enumerate(((-0.45, -0.9, 0.7), (0.45, -0.85, 0.66), (0, -1.5, 0.85), (-0.45, -2.2, 0.74), (0.45, -2.25, 0.7))):
        f.pedra(c, (x, 1.38, z), (k, 0.5, k), 9, 10, 60 + i, borda=0.04, torto=0.06)
    for x, y, z, h, r, base, rot in (
            (0, 1.5, -1.5, 1.75, 0.37, 0, (0, 0, 4)), (-0.4, 1.45, -1.05, 1.15, 0.27, 3, (14, 0, 20)), (0.42, 1.45, -1.0, 1.2, 0.28, 0, (12, 0, -20)),
            (-0.42, 1.45, -2.05, 1.25, 0.28, 0, (-14, 0, 18)), (0.42, 1.45, -2.1, 1.15, 0.29, 6, (-14, 0, -18)), (0.05, 1.45, -2.45, 0.9, 0.23, 3, (-24, 0, 0)),
            (0.0, 1.45, -0.72, 0.8, 0.21, 6, (24, 0, 0))):
        cristal(c, (x, y, z), h, r, (base, base + 1, base + 2), rot)


def carga_arqueiros():
    """0 madeira · 1 aro · 2 haste · 3 pena verde · 4 pena vermelha · 5 ferro · 6 alvo branco · 7 alvo vermelho · 8 arco · 9 corda"""
    c = parte('car_carga_arqueiros')
    for x, z, cor in ((-0.42, -0.95, 3), (0.42, -1.0, 4), (0.0, -1.72, 3)):  # barris cheios de flechas, penas para cima
        cone(c, (x, 1.52, z), 0.36, 0.41, 0.66, 0, lados=12, borda=0.03)
        for y, r in ((1.34, 0.395), (1.72, 0.42)):
            tubo(c, [(x + math.sin(a) * r, y, z + math.cos(a) * r) for a in (i / 12 * math.tau for i in range(12))], [0.045], 1, 5, fechado=True)
        for i in range(5):
            a = i / 5 * math.tau + x
            px, pz, h = x + math.sin(a) * 0.2, z + math.cos(a) * 0.2, 2.5 + 0.16 * (i % 3)
            tx, tz = math.sin(a) * 0.1, math.cos(a) * 0.1
            tubo(c, [(px, 1.7, pz), (px + tx, h, pz + tz)], [0.035], 2, 4, 1)
            for g in (0, 90):
                bloco(c, (px + tx * 0.8, h - 0.14, pz + tz * 0.8), (0.21, 0.36, 0.035), cor if i % 2 else 7 - cor, (0, g + 20, 0), 0)
    for k, (r, cor) in enumerate(((0.62, 6), (0.45, 7), (0.29, 6), (0.13, 7))):  # alvo encostado na tampa de trás
        cone(c, (0.12, 2.2, -2.5 + k * 0.035), r * 1.35, r * 1.35, 0.13, cor, (78, 0, 0), 18, 0.02)
    tubo(c, [(-0.66, 1.3, -2.45), (-0.5, 1.7, -2.72), (-0.62, 2.1, -2.66), (-0.5, 2.5, -2.72), (-0.66, 2.9, -2.4)], [0.04, 0.06, 0.075, 0.06, 0.035], 8, 7, 14)
    tubo(c, [(-0.66, 1.3, -2.45), (-0.66, 2.9, -2.4)], [0.018], 9, 4, 1)


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    for m in (corpo, cabeca, membros, carga_moinho, carga_forja, carga_arqueiros):
        m()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tris)
        print('%-22s %5d triângulos' % (nome, m))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas da carroça do Reino Vivo, geradas por modelos/carroca.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
