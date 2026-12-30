"""Modela a torre do mago e a muralha do castelo no Blender e grava as formas em src/js/08-castelo-blender.js.

Uso: python modelos/castelo.py
Usa as mesmas ferramentas dos familiares (familiares.py). O jogo monta o castelo repetindo as peças: o andar da torre sobe
encolhendo um pouco, e cada pedaço de muro é modelado reto (x para o lado) e curvado no jogo até o raio da Expansão do Castelo.
Torre e muros aparecem sempre, então as pedras são só a face que se vê, sem fundo. Cada lugar tem até três partes:
a forma (com contorno), "_pedra" (pedras e desenhos rentes, sem contorno) e "_luz" (cristais e janelas acesas).
"""
import math
import random
from pathlib import Path

import familiares as f
from escondidos import tira  # traz o Blender: precisa vir antes do bmesh
import bmesh
from familiares import bloco, prisma, cone, cristal, bola, tubo, parte, girar, Vector

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-castelo-blender.js'
# cores (a paleta fica no jogo, em CASTELO_COR)
PAREDE, CLARA, ESCURA, JUNTA, MOLDURA, SOMBRA, MADEIRA, MADEIRA2, FERRO, OURO, OURO2, TELHA, TELHA2, BEIRAL, PANO, CHAO = range(16)
LISO = 128
FH, R0 = 3.6, 4.0  # altura do andar e raio da torre, iguais aos do jogo
TAU = math.tau


# ---------- Faces soltas ----------
def face(p, pts, cor, fora):
    """Polígono convexo virado para a direção 'fora'."""
    v = [Vector(q) for q in pts]
    n = sum(((v[i] - v[0]).cross(v[i + 1] - v[0]) for i in range(1, len(v) - 1)), Vector())
    if n.dot(Vector(fora)) < 0:
        v.reverse()
    for i in range(1, len(v) - 1):
        p.append(([v[0], v[i], v[i + 1]], cor))


def almofada(p, pts, fora, esp, margem, cor, cima=None, lado=JUNTA):
    """Pedra saliente: quatro cantos na parede, a face da frente menor e as beiradas inclinadas (a de cima pega luz)."""
    v, n = [Vector(q) for q in pts], Vector(fora).normalized()
    c = sum(v, Vector()) / len(v)
    a = [q + (c - q).normalized() * margem * 1.4 + n * esp for q in v]
    face(p, a, cor, n)
    for i in range(len(v)):
        j = (i + 1) % len(v)
        d = (v[i] + v[j]) / 2 - c
        face(p, (v[i], v[j], a[j], a[i]), cima if cima is not None and d.normalized().y > 0.6 else lado, d + n * 0.3)


def rente(p, pts, fora, esp, margem, cor, cima):
    """Pedra quase chata, para as que se repetem muito: a junta escura, a beirada clara no alto e a face (6 triângulos)."""
    n = Vector(fora).normalized()
    a, b, c, d = (Vector(q) for q in pts)  # embaixo: a, b; em cima: c, d
    u, v = (b - a).normalized(), (d - a).normalized()
    face(p, (a + n * esp * 0.35, b + n * esp * 0.35, c + n * esp * 0.35, d + n * esp * 0.35), JUNTA, n)
    m, e = margem * 0.8, margem * 1.3
    a, b, c, d = a + (u + v) * m, b + (v - u) * m, c - (u + v) * m, d + (u - v) * m
    face(p, (a + n * esp, b + n * esp, c - v * e + n * esp, d - v * e + n * esp), cor, n)
    face(p, (d - v * e + n * esp, c - v * e + n * esp, c + n * esp * 0.7, d + n * esp * 0.7), cima, n)


def polar(a, r, y):
    return Vector((math.sin(a) * r, y, math.cos(a) * r))


def torno(p, linhas, lados, a0=0.0, abre=TAU, liso=True):
    """Peça redonda: linhas = [(raio, y, cor da faixa até a próxima linha)]."""
    for (r1, y1, cor), (r2, y2, _) in zip(linhas, linhas[1:]):
        k = cor + (LISO if liso else 0)
        for i in range(lados):
            a, b = a0 + i / lados * abre, a0 + (i + 1) / lados * abre
            m = (a + b) / 2
            fora = Vector((math.sin(m) * (y2 - y1), r1 - r2, math.cos(m) * (y2 - y1)))  # de baixo para cima por fora
            if r1 < 1e-4:
                face(p, (polar(a, r1, y1), polar(a, r2, y2), polar(b, r2, y2)), k, fora)
            elif r2 < 1e-4:
                face(p, (polar(a, r1, y1), polar(b, r1, y1), polar(a, r2, y2)), k, fora)
            else:
                face(p, (polar(a, r1, y1), polar(b, r1, y1), polar(b, r2, y2), polar(a, r2, y2)), k, fora)


def pedra_redonda(p, raio, a, y, larg, alto, cor, cima, esp=0.07, margem=0.05, chata=True):
    """Pedra encostada numa parede redonda; raio(y) dá o tamanho da parede naquela altura."""
    h = larg / 2 / raio(y)
    (rente if chata else almofada)(p, (polar(a - h, raio(y - alto / 2), y - alto / 2), polar(a + h, raio(y - alto / 2), y - alto / 2),
                 polar(a + h, raio(y + alto / 2), y + alto / 2), polar(a - h, raio(y + alto / 2), y + alto / 2)), polar(a, 1, 0), esp, margem, cor, cima)


def fiadas(r, y0, y1, passo, comp, livre, chance, larg=(0.55, 0.95)):
    """Espalha pedras em fiadas, em grupinhos, como em desenho; livre(x, y, l) diz se a pedra cabe ali."""
    n = max(1, round((y1 - y0) / passo))
    alto = (y1 - y0) / n
    antes = []
    for j in range(n):
        y, x, fila = y0 + (j + 0.5) * alto, r.uniform(0, 0.4), []
        while x < comp - 0.3:
            l = r.uniform(*larg)
            perto = any(abs(q - x - l / 2) < l * 0.75 for q in antes)
            if x + l < comp and livre(x + l / 2, y, l) and r.random() < chance * (2.1 if perto else 0.72):
                fila.append(x + l / 2)
                yield x + l / 2, y, l, alto
            x += l + 0.02
        antes = fila


def tom(r):
    return r.choice(((CLARA, MOLDURA), (CLARA, MOLDURA), (ESCURA, PAREDE)))


# ---------- Janela em arco: batente que forma o rebaixo, pedras em volta e venezianas ----------
def arco_pts(w, h, n=4):
    """Contorno de um vão em arco, do pé direito ao pé esquerdo, subindo pela direita."""
    r = w / 2
    return [(r, 0)] + [(math.cos(i / n * math.pi) * r, h - r + math.sin(i / n * math.pi) * r) for i in range(n + 1)] + [(-r, 0)]


def batente(p, wo, ho, wi, hi, pe, z0, z1, cor=SOMBRA, n=4):
    """Placa com furo em arco: só a frente e o rebaixo (o resto fica dentro da parede)."""
    dentro = [(x, y + pe) for x, y in arco_pts(wi, hi, n)]
    fora = []
    for x, y in dentro:  # cada ponto do arco liga na beira do retângulo
        fora.append((math.copysign(wo / 2, x) if abs(x) > 1e-6 else 0, 0 if y <= pe + 1e-6 else (ho if y > pe + hi - wi / 2 + 1e-6 else y)))
    for i in range(len(dentro) - 1):
        a, b, c, d = dentro[i], dentro[i + 1], fora[i + 1], fora[i]
        face(p, [(*a, z1), (*b, z1), (*c, z1), (*d, z1)], cor, (0, 0, 1))
        m = Vector((-(a[0] + b[0]) / 2, pe + hi - wi / 2 - (a[1] + b[1]) / 2 if max(a[1], b[1]) > pe + hi - wi / 2 + 1e-6 else 0, 0))
        face(p, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], JUNTA, m)
    if pe > 0:  # janela: peitoril
        face(p, [(-wi / 2, pe, z0), (wi / 2, pe, z0), (wi / 2, pe, z1), (-wi / 2, pe, z1)], cor, (0, 1, 0))
        face(p, [(-wo / 2, 0, z1), (wo / 2, 0, z1), (wi / 2, pe, z1), (-wi / 2, pe, z1)], cor, (0, 0, 1))


def aduelas(p, wi, hi, pe, z, larg=0.27, n=5, esp=0.15, jamba=3, cor=MOLDURA, cor2=CLARA, chave=True):
    """Pedras em volta do vão: as laterais, o arco e a pedra-chave no alto."""
    r, yc = wi / 2, pe + hi - wi / 2
    h = (yc - pe) / jamba
    for s in (-1, 1):
        for i in range(jamba):
            l = larg * (1.28 if i % 2 == 0 else 0.95)
            y0, y1 = pe + i * h, pe + (i + 1) * h
            x0, x1 = s * r, s * (r + l)
            almofada(p, ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)), (0, 0, 1), esp, 0.035, cor if i % 2 == 0 else cor2, MOLDURA)
    for i in range(n):
        a, b = i / n * math.pi, (i + 1) / n * math.pi
        k = chave and i == n // 2
        e = larg * (1.55 if k else 1.0)
        almofada(p, [(math.cos(t) * q, yc + math.sin(t) * q, z) for t, q in ((a, r), (a, r + e), (b, r + e), (b, r))], (0, 0, 1), esp * (1.35 if k else 1), 0.035, OURO if k else (cor if i % 2 else cor2), OURO2 if k else MOLDURA)


def no_lugar(tris, a=0.0, d=(0, 0, 0)):
    m = girar((0, math.degrees(a), 0))
    return [([m @ (Vector(q) + Vector(d)) for q in t], k) for t, k in tris]


def veneziana(p, lado, wi, hi, pe, z, giro=0.42):
    """Folha de madeira aberta: meia janela em arco, com travessas de ferro. A dobradiça fica na pedra."""
    t = []
    l = wi / 2 - 0.02
    pts = [(0, 0), (l, 0), (l, hi - 0.06), (l * 0.55, hi - 0.16), (0.0, hi - wi / 2 - 0.02)]
    face(t, [(x, y, 0.07) for x, y in pts], MADEIRA, (0, 0, 1))
    face(t, [(x, y, 0) for x, y in pts], MADEIRA2, (0, 0, -1))
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        face(t, [(*a, 0), (*b, 0), (*b, 0.07), (*a, 0.07)], MADEIRA2, ((a[0] + b[0]) / 2 - l / 2, (a[1] + b[1]) / 2 - hi / 2, 0))
    for y in (0.3, hi - wi / 2 - 0.3):
        almofada(t, ((0.02, y, 0.07), (l - 0.04, y, 0.07), (l - 0.04, y + 0.13, 0.07), (0.02, y + 0.13, 0.07)), (0, 0, 1), 0.03, 0.015, FERRO, FERRO, FERRO)
    face(t, [(l * 0.5 - 0.02, 0.05, 0.075), (l * 0.5 + 0.02, 0.05, 0.075), (l * 0.5 + 0.02, hi - 0.28, 0.075), (l * 0.5 - 0.02, hi - 0.28, 0.075)], MADEIRA2, (0, 0, 1))
    if lado < 0:
        t = [([Vector((-q.x, q.y, q.z)) for q in v][::-1], k) for v, k in t]
    m = girar((0, math.degrees(-lado * giro), 0))  # a ponta sai da parede
    p.extend(([m @ q + Vector((lado * (wi / 2 + 0.3), pe, z)) for q in v], k) for v, k in t)


# ---------- Torre ----------
YA, HO, WO, WI, PE = 0.8, 2.35, 1.8, 1.32, 0.14  # vão da janela, igual ao do interior


def andar():
    c, s = parte('tor_andar'), parte('tor_andar_pedra')
    raio = lambda y: R0 * (1 - 0.03 * y / FH)
    h = math.asin(WO / 2 / raio(YA + HO / 2) * 1.01)
    setor = TAU / 3
    for k in range(3):
        a0 = k * setor
        cantos = [a0 + h + (setor - 2 * h) * i / 7 for i in range(8)]
        for y0, y1 in ((0, YA), (YA, YA + HO), (YA + HO, FH)):
            fatias = list(zip(cantos, cantos[1:])) + ([] if y0 == YA else [(a0 - h, a0), (a0, a0 + h)])
            for a, b in fatias:
                face(c, (polar(a, raio(y0), y0), polar(b, raio(y0), y0), polar(b, raio(y1), y1), polar(a, raio(y1), y1)), PAREDE + LISO, polar((a + b) / 2, 1, 0))
        # janela
        t, z = [], raio(YA + HO / 2)
        batente(t, WO, HO, WI, HO - 0.32, PE, z - 0.62, z + 0.07)
        aduelas(t, WI, HO - 0.32, PE, z + 0.05)
        bloco(t, (0, 0.06, z + 0.14), (WI + 0.62, 0.17, 0.42), MOLDURA, borda=0.045, borda_cor=CLARA)
        for q in (-1, 1):
            veneziana(t, q, WI, HO - 0.36, PE, z + 0.13)
        c.extend(no_lugar(t, a0, (0, YA, 0)))
    r = random.Random(5)
    livre = lambda x, y, l: not (YA - 0.25 < y < YA + HO + 0.35 and abs(((x / R0 + setor / 2) % setor) - setor / 2) < 0.35 + l / 2 / R0)
    for x, y, l, alto in fiadas(r, 0.12, FH - 0.2, 0.41, TAU * R0, livre, 0.36):
        pedra_redonda(s, raio, x / R0, y, l, alto, *tom(r))


def cinta():
    """Moldura entre um andar e outro (y = 0 na divisa)."""
    c = parte('tor_cinta')
    r = R0 * 0.97
    torno(c, [(r * 1.0, -0.26, JUNTA), (r * 1.05, -0.16, SOMBRA), (r * 1.085, -0.05, OURO), (r * 1.085, 0.07, MOLDURA), (r * 1.06, 0.15, MOLDURA), (r * 0.98, 0.2, MOLDURA)], 27)


def base():
    """Pé da torre, com pedras grandes; a frente fica livre para a porta."""
    c = parte('tor_base')
    abre, ini = TAU - 0.66, 0.33
    perf = [(4.74, 0), (4.68, 0.3), (4.2, 0.64), (3.97, 0.74)]
    torno(c, [(r, y, ESCURA) for r, y in perf], 24, ini, abre)

    def raio(y):
        for (r1, y1), (r2, y2) in zip(perf, perf[1:]):
            if y <= y2:
                return r1 + (r2 - r1) * (y - y1) / (y2 - y1)
        return perf[-1][0]
    r = random.Random(9)
    for y, alto, n in ((0.17, 0.3, 21), (0.5, 0.3, 19)):
        for i in range(n):
            a = ini + (i + 0.5) / n * abre
            pedra_redonda(c, raio, a, y, abre / n * raio(y) * 0.97, alto, r.choice((PAREDE, CLARA, CLARA, ESCURA)), MOLDURA, 0.09, 0.05, False)


def lua(p, y, z, k, cor):
    """Lua crescente, a marca do mago."""
    n = 9
    fora = [(math.sin(t) * k, math.cos(t) * k) for t in (math.radians(25 + 310 * i / n) for i in range(n + 1))]
    dentro = [(math.sin(t) * k * 0.76 + k * 0.3, math.cos(t) * k * 0.76) for t in (math.radians(33 + 294 * i / n) for i in range(n + 1))]
    for i in range(n):
        face(p, [(x, y + q, z) for x, q in (fora[i], fora[i + 1], dentro[i + 1], dentro[i])], cor, (0, 0, 1))


def estandarte():
    """Pano do mago pendurado na parede (origem: a vara, na face da torre)."""
    c, s = parte('tor_estandarte'), parte('tor_estandarte_pedra')
    tubo(c, [(-0.72, 0, 0.14), (0.72, 0, 0.14)], [0.05], OURO, 6, 1)
    for x in (-0.76, 0.76):
        bola(c, (x, 0, 0.14), (0.1, 0.1, 0.1), OURO2, seg=6, aneis=4)
    prisma(c, [(-0.56, 0), (-0.56, -2.05), (0, -1.68), (0.56, -2.05), (0.56, 0)], 0.07, PANO, 0.12, borda=0)
    for a, b in (((-0.56, 0), (-0.56, -2.05)), ((-0.56, -2.05), (0, -1.68)), ((0, -1.68), (0.56, -2.05)), ((0.56, -2.05), (0.56, 0))):
        o = (0.11, 0) if a[0] == b[0] < 0 else (-0.11, 0) if a[0] == b[0] else (0, 0.15)
        face(s, [(*a, 0.165), (*b, 0.165), (b[0] + o[0], b[1] + o[1], 0.165), (a[0] + o[0], a[1] + o[1], 0.165)], OURO, (0, 0, 1))
    lua(s, -0.82, 0.17, 0.3, OURO2)


RT = 3.4  # raio da torre em que o alto foi modelado (o jogo ajusta)


def coroa():
    """Alto da torre: mísulas, terraço com círculo de runas e ameias grandes. y = 0 no fim do último andar."""
    c, s, z = parte('tor_coroa'), parte('tor_coroa_pedra'), parte('tor_coroa_luz')
    for i in range(14):
        a = (i + 0.5) / 14 * TAU
        t = []
        pts = [(-0.05, -0.85), (0.16, -0.7), (0.52, -0.22), (0.58, 0.05), (-0.05, 0.05)]
        for sx in (-1, 1):
            face(t, [(sx * 0.17, y, x) for x, y in pts], CLARA, (sx, 0, 0))
        for q, w in zip(pts[:3], pts[1:4]):
            face(t, [(-0.17, q[1], q[0]), (0.17, q[1], q[0]), (0.17, w[1], w[0]), (-0.17, w[1], w[0])], MOLDURA if q[0] > 0.1 else CLARA, (0, -0.4, 1))
        c.extend(no_lugar(t, a, (0, 0, RT)))
    torno(c, [(RT, -0.12, JUNTA), (RT + 0.5, -0.02, SOMBRA), (RT + 0.63, 0.06, OURO), (RT + 0.63, 0.2, MOLDURA), (RT + 0.55, 0.28, PAREDE), (RT + 0.55, 0.84, MOLDURA), (RT + 0.16, 0.84, PAREDE), (RT + 0.16, 0.4, CHAO), (0, 0.4, CHAO)], 28)
    n = 10
    for i in range(n):  # ameias curvas com tampa clara
        a, w = i / n * TAU, 0.185
        for e, y0, y1, r0, r1, k in ((0, 0.84, 1.3, RT + 0.16, RT + 0.55, PAREDE), (0.022, 1.3, 1.46, RT + 0.08, RT + 0.63, MOLDURA)):
            A = [a - w - e, a, a + w + e]
            for a1, a2 in zip(A, A[1:]):
                m = (a1 + a2) / 2
                face(c, (polar(a1, r1, y0), polar(a2, r1, y0), polar(a2, r1, y1), polar(a1, r1, y1)), k, polar(m, 1, 0))
                face(c, (polar(a1, r0, y0), polar(a2, r0, y0), polar(a2, r0, y1), polar(a1, r0, y1)), k, polar(m, -1, 0))
                face(c, (polar(a1, r0, y1), polar(a2, r0, y1), polar(a2, r1, y1), polar(a1, r1, y1)), k, (0, 1, 0))
                if e:
                    face(c, (polar(a1, r0, y0), polar(a2, r0, y0), polar(a2, r1, y0), polar(a1, r1, y0)), SOMBRA, (0, -1, 0))
            for q, d in ((A[0], -1), (A[-1], 1)):
                face(c, (polar(q, r0, y0), polar(q, r1, y0), polar(q, r1, y1), polar(q, r0, y1)), k, polar(q + d * math.pi / 2, 1, 0))
        pedra_redonda(s, lambda y: RT + 0.55, a + (0.05 if i % 2 else -0.06), 0.98, 0.6, 0.34, CLARA, MOLDURA, 0.05, 0.04)
        if i % 2:
            q = polar(a, RT + 0.36, 1.45)
            cone(c, q + Vector((0, 0.05, 0)), 0.17, 0.13, 0.1, OURO, lados=6)
            cristal(z, q + Vector((0, 0.08, 0)), 0.42, 0.12, (0, 1, 2), lados=5)
    # chão do terraço: lajes e o círculo de runas do mago
    for i in range(16):
        a = i / 16 * TAU
        for r0, r1, k in ((1.95, 3.4, 0.012), (2.62, 2.66, 0)):
            if k:
                face(s, [polar(a - k, r0, 0.412), polar(a + k, r0, 0.412), polar(a + k, r1, 0.412), polar(a - k, r1, 0.412)], JUNTA, (0, 1, 0))
    for r0, r1, k, y in ((2.6, 2.65, JUNTA, 0.412), (1.72, 1.9, OURO, 0.415), (1.05, 1.12, OURO, 0.415)):
        for i in range(28):
            a, b = i / 28 * TAU, (i + 1) / 28 * TAU
            face(s, (polar(a, r0, y), polar(b, r0, y), polar(b, r1, y), polar(a, r1, y)), k, (0, 1, 0))
    for i in range(8):  # losangos acesos entre os dois anéis
        a = i / 8 * TAU
        face(z, (polar(a, 1.22, 0.42), polar(a + 0.09, 1.42, 0.42), polar(a, 1.62, 0.42), polar(a - 0.09, 1.42, 0.42)), 1, (0, 1, 0))


# ---------- Telhado de telhas: cada volta passa por cima da de baixo ----------
def telhado(p, perf, lados, dente=0.1):
    for j, ((r1, y1), (r2, y2)) in enumerate(zip(perf, perf[1:])):
        k = TELHA if j % 2 == 0 else TELHA2
        torno(p, [(r1 - dente * 1.6, y1 + dente * 0.2, BEIRAL), (r1, y1 - dente, BEIRAL), (r1, y1, k), (max(r2 - (dente * 0.9 if r2 else 0), 0), y2, k)], lados)


# ---------- Porta da torre (origem no chão, na face da torre; o jogo põe na frente) ----------
def porta():
    c, s, z, w = parte('tor_porta'), parte('tor_porta_pedra'), parte('tor_porta_luz'), parte('tor_porta_janela')
    y0, iw, ih = 0.4, 2.0, 3.15
    t = []
    batente(t, 2.9, 3.75, iw, ih, 0, -0.5, 0.5, PAREDE, 6)
    for x in (-1.45, 1.45):
        face(t, [(x, 0, -0.5), (x, 3.75, -0.5), (x, 3.75, 0.5), (x, 0, 0.5)], PAREDE, (x, 0, 0))
    aduelas(t, iw, ih, 0, 0.48, 0.36, 7, 0.2, 4)
    c.extend(no_lugar(t, 0, (0, y0, 0)))
    pts = arco_pts(iw + 0.04, ih, 8)  # folha dupla
    face(c, [(x, y + y0, 0.2) for x, y in pts], MADEIRA, (0, 0, 1))
    for x in (-0.75, -0.5, -0.25, 0.25, 0.5, 0.75):
        alto = ih - iw / 2 + math.sqrt(max(0, 1 - x * x)) - 0.03
        face(s, [(x - 0.018, y0, 0.212), (x + 0.018, y0, 0.212), (x + 0.018, y0 + alto, 0.212), (x - 0.018, y0 + alto, 0.212)], MADEIRA2, (0, 0, 1))
    face(s, [(-0.035, y0, 0.214), (0.035, y0, 0.214), (0.035, y0 + ih, 0.214), (-0.035, y0 + ih, 0.214)], JUNTA, (0, 0, 1))
    for y in (0.55, 1.75):
        for q in (-1, 1):
            almofada(c, ((q * 0.98, y0 + y, 0.21), (q * 0.2, y0 + y + 0.05, 0.21), (q * 0.2, y0 + y + 0.15, 0.21), (q * 0.98, y0 + y + 0.2, 0.21)), (0, 0, 1), 0.06, 0.02, FERRO, FERRO, FERRO)
    for q in (-1, 1):
        tubo(c, [(q * 0.24 + math.sin(t) * 0.14, y0 + 1.3 + math.cos(t) * 0.14, 0.3) for t in (i / 8 * TAU for i in range(8))], [0.035], OURO, 4, fechado=True)
    # telhadinho de duas águas, com telhas, e o cristal na pedra-chave
    for q in (-1, 1):
        for i in range(3):
            a, b = i / 3, (i + 1) / 3 + 0.04
            p1, p2 = Vector((q * 2.0 * (1 - a), 4.02 + 1.35 * a, 0)), Vector((q * 2.0 * (1 - b), 4.02 + 1.35 * b, 0))
            n = Vector((q * 1.35, 2.0, 0)).normalized()
            e = 0.16 - 0.03 * i
            v = [Vector((q.x, q.y, zz)) + n * k for q in (p1, p2) for zz in (-0.6, 1.25) for k in (0, e)]
            cor = TELHA if i % 2 == 0 else TELHA2
            face(c, (v[1], v[3], v[7], v[5]), cor, n)
            face(c, (v[0], v[1], v[3], v[2]), BEIRAL, (q, -1, 0))
            face(c, (v[2], v[3], v[7], v[6]), BEIRAL, (0, 0, 1))
            face(c, (v[0], v[2], v[6], v[4]), MADEIRA2, -n)
    face(c, [(-1.85, 4.05, 0.62), (1.85, 4.05, 0.62), (0, 5.3, 0.62)], CLARA, (0, 0, 1))
    tubo(c, [(0, 5.42, -0.6), (0, 5.42, 1.34)], [0.12], OURO, 6, 1)
    lua(s, 4.5, 0.64, 0.24, OURO)
    cristal(z, (0, y0 + ih - 0.02, 0.72), 0.5, 0.17, (0, 1, 2), lados=5)
    # degraus redondos
    for r, y, k in ((2.35, 0.2, MOLDURA), (1.85, 0.4, CLARA)):
        torno(c, [(r, y - 0.2, SOMBRA), (r, y - 0.05, k), (r - 0.05, y, k), (0, y, k)], 12, -math.pi / 2, math.pi)
    # lanternas de ferro com base de pedra
    for q in (-1, 1):
        x, zz = q * 2.45, 1.7
        cone(c, (x, 0.2, zz), 0.32, 0.24, 0.4, CLARA, lados=8, borda=0.04, borda_cor=MOLDURA)
        cone(c, (x, 1.3, zz), 0.09, 0.07, 1.9, FERRO, lados=6)
        cone(c, (x, 2.28, zz), 0.12, 0.27, 0.14, OURO, lados=6)
        cone(w, (x, 2.58, zz), 0.2, 0.25, 0.46, 0, lados=6)
        cone(c, (x, 3.0, zz), 0.4, 0.03, 0.42, TELHA, lados=6)
        bola(c, (x, 3.24, zz), (0.08, 0.08, 0.08), OURO, seg=6, aneis=4)


# ---------- Muralha: pedaços retos de 6,9 (três ameias), z = 0 na face de fora e -1,7 na de dentro ----------
L, T, H = 6.9, 1.7, 4.4


def muro(nome, poste):
    c, s, z = parte(nome), parte(nome + '_pedra'), parte(nome + '_luz') if poste else None
    fora = [(0.45, 0, ESCURA), (0.38, 0.55, ESCURA), (0.1, 0.8, PAREDE), (0, 3.55, SOMBRA), (0.26, 3.8, MOLDURA), (0.26, 4.0, PAREDE), (0.2, 4.0, PAREDE), (0.2, 4.72, MOLDURA)]
    dentro = [(-T - 0.12, 0, ESCURA), (-T, 0.4, PAREDE), (-T, 3.95, SOMBRA), (-T - 0.2, 4.15, MOLDURA), (-T - 0.2, 4.4, MOLDURA)]
    for i in range(3):
        x0, x1 = -L / 2 + i * L / 3, -L / 2 + (i + 1) * L / 3
        for lista, d in ((fora, 1), (dentro, -1)):
            for (z1, y1, k), (z2, y2, _) in zip(lista, lista[1:]):
                n = Vector((0, -(z2 - z1) * d, (y2 - y1) * d)) if y2 > y1 else Vector((0, 1, 0))
                face(c, ((x0, y1, z1), (x1, y1, z1), (x1, y2, z2), (x0, y2, z2)), k, n)
        for (z1, y1), (z2, y2), k, n in (((-T - 0.2, H), (-0.28, H), CHAO, (0, 1, 0)), ((-0.28, H), (-0.28, 4.72), PAREDE, (0, 0, -1)), ((-0.28, 4.72), (0.2, 4.72), MOLDURA, (0, 1, 0))):
            face(c, ((x0, y1, z1), (x1, y1, z1), (x1, y2, z2), (x0, y2, z2)), k, n)
        # ameia com tampa
        m = (x0 + x1) / 2
        for w, y0, y1, za, zb, k, kt in ((0.6, 4.72, 5.18, -0.28, 0.2, PAREDE, None), (0.68, 5.18, 5.38, -0.36, 0.28, MOLDURA, MOLDURA)):
            v = lambda x, y, zz: (m + x * w, y, zz)
            face(c, (v(-1, y0, zb), v(1, y0, zb), v(1, y1, zb), v(-1, y1, zb)), k, (0, 0, 1))
            face(c, (v(-1, y0, za), v(1, y0, za), v(1, y1, za), v(-1, y1, za)), k, (0, 0, -1))
            for q in (-1, 1):
                face(c, (v(q, y0, za), v(q, y0, zb), v(q, y1, zb), v(q, y1, za)), k, (q, 0, 0))
            if kt is not None:
                face(c, (v(-1, y1, za), v(1, y1, za), v(1, y1, zb), v(-1, y1, zb)), kt, (0, 1, 0))
    r = random.Random(4 if poste else 21)
    for d, zf in ((1, lambda y: 0.1 * (3.55 - y) / 2.75), (-1, lambda y: -T)):
        livre = lambda x, y, l: not poste or abs(x - L / 2) > 0.62 + l / 2
        for x, y, l, alto in fiadas(r, 0.86, 3.5, 0.53, L, livre, 0.3, (0.75, 1.3)):
            x -= L / 2
            p4 = [(x + a * l / 2, y + b * alto / 2, zf(y + b * alto / 2)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            rente(s, p4, (0, 0, d), 0.09, 0.06, *tom(r))
    if poste:  # pilar dos dois lados; o de dentro leva um cristal aceso
        for d, z0 in ((1, 0.0), (-1, -T)):
            q = lambda x, y, e: (x, y, z0 + d * e)
            for y0, y1, e0, e1, w, k in ((0, 0.75, 0.75, 0.68, 0.62, ESCURA), (0.75, 3.1, 0.5, 0.4, 0.46, CLARA), (3.1, 3.55, 0.58, 0.3, 0.54, MOLDURA)):
                face(c, (q(-w, y0, e0), q(w, y0, e0), q(w, y1, e1), q(-w, y1, e1)), k, (0, 0.2, d))
                for g in (-1, 1):
                    face(c, (q(g * w, y0, 0), q(g * w, y0, e0), q(g * w, y1, e1), q(g * w, y1, 0)), k, (g, 0, 0))
                face(c, (q(-w, y1, 0), q(w, y1, 0), q(w, y1, e1), q(-w, y1, e1)), MOLDURA, (0, 1, 0))
        almofada(c, ((-0.3, 1.45, -T - 0.44), (0.3, 1.45, -T - 0.44), (0.3, 2.65, -T - 0.4), (-0.3, 2.65, -T - 0.4)), (0, 0, -1), 0.07, 0.07, JUNTA, OURO, OURO)
        cristal(z, (0, 1.62, -T - 0.5), 0.85, 0.17, (0, 1, 2), lados=5)


def torre_muro():
    """Torre redonda da muralha, com coroa de mísulas, telhado de telhas e janelas acesas (raio 2,3)."""
    c, s, w = parte('mur_torre'), parte('mur_torre_pedra'), parte('mur_torre_janela')
    n = 16
    perf = [(2.72, 0), (2.62, 0.55), (2.3, 0.85), (2.2, 5.7)]
    torno(c, [(2.72, 0, ESCURA), (2.62, 0.55, ESCURA), (2.3, 0.85, PAREDE), (2.2, 5.7, SOMBRA), (2.62, 6.2, OURO), (2.68, 6.36, MOLDURA), (2.62, 6.46, PAREDE), (2.62, 7.05, MOLDURA), (2.5, 7.05, JUNTA), (2.4, 7.3, JUNTA)], n)
    telhado(c, [(3.12, 7.2), (2.3, 8.4), (1.5, 9.75), (0.78, 11.1), (0, 12.55)], n, 0.13)
    cone(c, (0, 12.45, 0), 0.22, 0.14, 0.3, OURO, lados=6)
    tubo(c, [(0, 12.4, 0), (0, 14.0, 0)], [0.07], FERRO, 5, 1)
    bola(c, (0, 14.05, 0), (0.15, 0.15, 0.15), OURO, seg=6, aneis=4)

    def raio(y):
        for (r1, y1), (r2, y2) in zip(perf, perf[1:]):
            if y <= y2:
                return r1 + (r2 - r1) * (y - y1) / (y2 - y1)
        return 2.62
    for a in (0, math.pi):  # uma janela para fora e uma para dentro
        t = []
        z = raio(4.2) - 0.02
        aduelas(t, 0.72, 1.5, 0, z, 0.24, 5, 0.2, 2)
        bloco(t, (0, -0.08, z + 0.1), (1.3, 0.16, 0.36), MOLDURA, borda=0)
        c.extend(no_lugar(t, a, (0, 3.5, 0)))
        t = []
        face(t, [(x, y, z + 0.08) for x, y in arco_pts(0.76, 1.52, 4)], 0, (0, 0, 1))
        w.extend(no_lugar(t, a, (0, 3.5, 0)))
        t = []
        face(t, [(-0.035, 0, z + 0.09), (0.035, 0, z + 0.09), (0.035, 1.5, z + 0.09), (-0.035, 1.5, z + 0.09)], JUNTA, (0, 0, 1))
        face(t, [(-0.36, 0.75, z + 0.09), (0.36, 0.75, z + 0.09), (0.36, 0.82, z + 0.09), (-0.36, 0.82, z + 0.09)], JUNTA, (0, 0, 1))
        s.extend(no_lugar(t, a, (0, 3.5, 0)))
    for i in range(n // 2):  # dentes da coroa
        pedra_redonda(s, lambda y: 2.62, i / (n // 2) * TAU, 6.75, 1.0, 0.42, CLARA, MOLDURA, 0.07, 0.05)
    r = random.Random(12)
    volta = TAU * 2.3
    livre = lambda x, y, l: y < 3.2 or min(abs((x / volta * 2) % 1), 1 - (x / volta * 2) % 1) * volta / 2 > 0.75 + l / 2
    for x, y, l, alto in fiadas(r, 0.95, 5.6, 0.55, volta, livre, 0.3, (0.7, 1.15)):
        pedra_redonda(s, raio, x / volta * TAU, y, l, alto, *tom(r), 0.08, 0.055)


def portao():
    """Portão: arco de pedra, grade levantada, portas abertas para dentro e cristal no alto. z = 0 no meio do muro."""
    c, s, z = parte('mur_portao'), parte('mur_portao_pedra'), parte('mur_portao_luz')
    iw, ih, alto, e = 6.2, 5.3, 6.9, 1.15
    for d in (1, -1):
        t = []
        batente(t, 8.4, alto, iw, ih, 0, 0, e, PAREDE, 8)
        aduelas(t, iw, ih, 0, e - 0.02, 0.62, 9, 0.24, 3)
        c.extend(no_lugar(t, 0 if d > 0 else math.pi))
        t = []
        for q in (-1, 1):  # losangos de ouro nos cantos do arco
            face(t, [(q * 3.55 + x, 6.1 + y, e + 0.02) for x, y in ((0, -0.3), (0.2, 0), (0, 0.3), (-0.2, 0))], OURO, (0, 0, 1))
        s.extend(no_lugar(t, 0 if d > 0 else math.pi))
        t = []
        cristal(t, (0, 5.35, e + 0.42), 0.95, 0.24, (0, 1, 2), lados=5)
        z.extend(no_lugar(t, 0 if d > 0 else math.pi))
    bloco(c, (0, alto + 0.12, 0), (8.6, 0.26, e * 2 + 0.5), MOLDURA, borda=0.05, borda_cor=CLARA)
    for x in (-3.3, -1.1, 1.1, 3.3):
        for q in (-1, 1):
            bloco(c, (x, alto + 0.55, q * 0.95), (1.2, 0.62, 0.5), PAREDE, borda=0)
            bloco(c, (x, alto + 0.94, q * 0.95), (1.38, 0.2, 0.68), MOLDURA, borda=0)
    for i in range(5):  # pontas da grade levantada
        x = (i - 2) * 1.02
        topo = ih - iw / 2 + math.sqrt(max(0, (iw / 2) ** 2 - x * x))
        cone(c, (x, topo - 0.28, 0), 0.02, 0.13, 0.62, FERRO, lados=4)
    for q in (-1, 1):  # folhas da porta, abertas
        x = q * 2.92
        pts = [(0, 0), (2.9, 0), (2.9, 4.55), (1.6, 4.2), (0, 2.9)]
        lad = [Vector((x, y + 0.08, -1.2 - zz)) for zz, y in pts]
        for o, k in ((0.0, MADEIRA), (0.2, MADEIRA)):
            face(c, [v + Vector((q * o, 0, 0)) for v in lad], k, (-q if o == 0 else q, 0, 0))
        for a, b in zip(lad, lad[1:] + lad[:1]):
            g = Vector((q * 0.2, 0, 0))
            m = (a + b) / 2 - sum(lad, Vector()) / 5
            face(c, (a, b, b + g, a + g), MADEIRA2, m)
        for y in (0.75, 2.35):
            for o, d in ((0.0, -q), (0.2, q)):
                almofada(c, [(x + q * o, yy + 0.08, -1.2 - zz) for zz, yy in ((0.03, y), (2.8, y + 0.06), (2.8, y + 0.26), (0.03, y + 0.34))], (d, 0, 0), 0.07, 0.03, FERRO, FERRO, FERRO)
        for zz in (0.72, 1.45, 2.18):
            face(s, [(x - q * 0.012, yy, -1.2 - zz - o) for yy, o in ((0.1, -0.025), (0.1, 0.025), (3.2 + zz * 0.45, 0.025), (3.2 + zz * 0.45, -0.025))], MADEIRA2, (-q, 0, 0))


def main():
    for o in list(f.bpy.data.objects):
        f.bpy.data.objects.remove(o)
    f.PARTES.clear()
    for m in (andar, cinta, base, estandarte, coroa, porta, lambda: muro('mur_liso', False), lambda: muro('mur_pilar', True), torre_muro, portao):
        m()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tira(tris))
        print('%-22s %5d triângulos %5d pontos %5.1f KB' % (nome, m, n, len(b) / 1024))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Formas da torre e da muralha, geradas por modelos/castelo.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
