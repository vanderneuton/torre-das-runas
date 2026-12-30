"""Modela o fundo do mapa no Blender (castelos dos três reinos, Fortaleza Sombria e os vilarejos) e grava em src/js/08-reinos-blender.js.

Uso: python modelos/reinos.py
Medidas do jogo: y = 0 é o chão e -z é o lado da torre do mago (de onde a câmera olha). As formas saem 10 vezes menores
(textos curtos) e reinoGeo() aumenta de novo. Cada lugar tem até três partes: a forma (com contorno), "_det" (pedras,
molduras e desenhos rentes, sem contorno) e "_luz" (janelas acesas e cristais). As cores ficam no jogo, em REINO_COR.
A Fortaleza da Alvorada usa as mesmas formas da Sombria, só com outras cores.
"""
import math
import random
from pathlib import Path

import familiares as f  # traz o Blender: precisa vir antes do bmesh
from familiares import bpy, bloco, cone, tubo, cristal, parte, Vector
from castelo import face, torno, polar

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-reinos-blender.js'
LISO, TAU, K = 128, math.tau, 0.1
PAREDE, CLARA, ESCURA, PEDRA, TELHA, TELHA2, OURO, MADEIRA, MADEIRA2, PANO, VERDE, VERDE2, NEGRO, LUZ, LUZ2, EXTRA = range(16)


# ---------- Ferramentas ----------
def poe(dest, lista, onde=(0, 0, 0), ry=0.0, s=1.0, rx=0.0, rz=0.0):
    """Coloca uma peça pronta em outro lugar."""
    c, q = math.cos(ry), math.sin(ry)
    cx, sx, cz, sz = math.cos(rx), math.sin(rx), math.cos(rz), math.sin(rz)
    for pts, cor in lista:
        r = []
        for v in pts:
            x, y, z = v[0] * s, v[1] * s, v[2] * s
            x, y = x * cz - y * sz, x * sz + y * cz
            y, z = y * cx - z * sx, y * sx + z * cx
            r.append(Vector((onde[0] + x * c + z * q, onde[1] + y, onde[2] - x * q + z * c)))
        dest.append((r, cor))


def caixa(p, x, y, z, w, h, d, cor, topo=None, fundo=False):
    """Caixa simples, apoiada em y, sem a face de baixo."""
    a, b, e, g = x - w / 2, x + w / 2, z - d / 2, z + d / 2
    t = y + h
    face(p, ((a, y, e), (b, y, e), (b, t, e), (a, t, e)), cor, (0, 0, -1))
    face(p, ((a, y, g), (b, y, g), (b, t, g), (a, t, g)), cor, (0, 0, 1))
    face(p, ((a, y, e), (a, y, g), (a, t, g), (a, t, e)), cor, (-1, 0, 0))
    face(p, ((b, y, e), (b, y, g), (b, t, g), (b, t, e)), cor, (1, 0, 0))
    face(p, ((a, t, e), (b, t, e), (b, t, g), (a, t, g)), cor if topo is None else topo, (0, 1, 0))
    if fundo:
        face(p, ((a, y, e), (b, y, e), (b, y, g), (a, y, g)), cor, (0, -1, 0))


def redonda(p, x, z, linhas, lados=10, liso=True, y=0.0, a0=0.0):
    t = []
    torno(t, linhas, lados, a0, liso=liso)
    poe(p, t, (x, y, z))


def base(a):
    """Direções para fora e para o lado de uma parede virada para o ângulo a (0 = +z; pi = -z, a frente)."""
    return Vector((math.sin(a), 0, math.cos(a))), Vector((math.cos(a), 0, -math.sin(a)))


def placa(p, o, a, pts, cor, fora=0.0):
    n, u = base(a)
    o = Vector(o) + n * fora
    face(p, [o + u * x + Vector((0, y, 0)) for x, y in pts], cor, n)


def arco(w, h):
    return [(-w / 2, 0), (w / 2, 0), (w / 2, h * 0.62), (w * 0.3, h * 0.88), (0, h), (-w * 0.3, h * 0.88), (-w / 2, h * 0.62)]


def janela(d, l, o, a, w, h, moldura=CLARA, vidro=LUZ, sai=0.12):
    m = w * 0.24
    placa(d, Vector(o) + Vector((0, -m * 0.8, 0)), a, arco(w + m * 2, h + m * 2), moldura, sai)
    placa(l, o, a, arco(w, h), vidro, sai + 0.07)


def portao(d, o, a, w, h, moldura=CLARA, sai=0.15):
    placa(d, o, a, arco(w + 1.3, h + 0.9), moldura, sai)
    placa(d, o, a, arco(w, h), NEGRO, sai + 0.08)
    for i in range(3):  # grade
        x = (i - 1) * w * 0.28
        placa(d, o, a, [(x - 0.13, h * 0.38), (x + 0.13, h * 0.38), (x + 0.13, h * 0.9), (x - 0.13, h * 0.9)], MADEIRA2, sai + 0.16)
    placa(d, o, a, [(-w * 0.46, h * 0.5), (w * 0.46, h * 0.5), (w * 0.46, h * 0.56), (-w * 0.46, h * 0.56)], MADEIRA2, sai + 0.18)


def estandarte(d, o, a, w, h, cor=PANO, ouro=OURO, sai=0.3):
    placa(d, o, a, [(-w / 2 - 0.15, 0), (w / 2 + 0.15, 0), (w / 2 + 0.15, 0.35), (-w / 2 - 0.15, 0.35)], ouro, sai + 0.05)
    placa(d, o, a, [(-w / 2, 0), (w / 2, 0), (w / 2, -h), (0, -h * 0.82), (-w / 2, -h)][::-1], cor, sai)
    placa(d, Vector(o) + Vector((0, -h * 0.42, 0)), a, [(0, -w * 0.3), (w * 0.24, 0), (0, w * 0.3), (-w * 0.24, 0)], ouro, sai + 0.05)


def telhado(p, x, z, r, y, alto, lados=10, camadas=3, a0=0.0, ponta=True):
    """Telhado de bruxa: camadas de telha que se sobrepõem, a de baixo mais aberta."""
    L = [(r * 0.8, y - 0.1, TELHA2)]
    if camadas == 3:
        q = [(1.0, 0.0), (0.66, 0.27), (0.76, 0.24), (0.38, 0.58), (0.47, 0.55), (0.0, 1.0)]
    else:
        q = [(1.0, 0.0), (0.58, 0.38), (0.69, 0.34), (0.0, 1.0)]
    for i, (k, h) in enumerate(q):
        L.append((r * k, y + alto * h, TELHA if i % 2 == 0 else TELHA2))
    redonda(p, x, z, L, lados, a0=a0)
    if ponta:
        redonda(p, x, z, [(0, y + alto * 0.93, OURO), (r * 0.16, y + alto * 1.0, OURO), (0, y + alto * 1.12, OURO)], 5, False)


def ameias(p, r, y, n, w, h, esp, cor, x=0.0, z=0.0, a0=0.0):
    for i in range(n):
        t = []
        caixa(t, 0, y, r - esp / 2, w, h, esp, cor)
        poe(p, t, (x, 0, z), a0 + i / n * TAU)


def pedras(d, r1, r2, y0, y1, lados, n, sem, x=0.0, z=0.0, w=0.5, h=0.42):
    """Pedras soltas pintadas nas faces de uma torre redonda."""
    r = random.Random(sem)
    for i in range(n):
        k = r.randrange(lados)
        a = (k + 0.5) / lados * TAU
        t = r.uniform(0.05, 0.92)
        raio = (r1 + (r2 - r1) * t) * math.cos(math.pi / lados)
        L = raio * math.tan(math.pi / lados) * w
        nn, u = base(a)
        o = Vector((x, y0 + (y1 - y0) * t, z)) + nn * (raio + 0.07) + u * r.uniform(-0.35, 0.35) * L
        placa(d, o, a, [(-L, 0), (L, 0), (L, h * r1 ** 0.5), (-L, h * r1 ** 0.5)], r.choice((CLARA, ESCURA, ESCURA)))


def torre(p, d, l, x, z, r, h, y0=0.0, lados=10, alto=3.3, jan=None, sem=1, coroa=False, npedra=9, frente=math.pi):
    """Torre redonda de castelo: pé alargado, cinta, beiral saliente e telhado em camadas (ou ameias, se coroa)."""
    redonda(p, x, z, [(r * 1.22, y0, PEDRA), (r * 1.08, y0 + r * 0.55, CLARA), (r * 1.0, y0 + r * 0.62, PAREDE), (r * 0.92, y0 + h - r * 0.75, ESCURA),
                      (r * 1.2, y0 + h - r * 0.2, CLARA), (r * 1.2, y0 + h + r * 0.12, CLARA), (0, y0 + h + r * 0.12, CLARA)], lados)
    pedras(d, r, r * 0.92, y0 + r * 0.7, y0 + h - r, lados, npedra, sem, x, z)
    if coroa:
        ameias(p, r * 1.2, y0 + h + r * 0.1, 7, r * 0.55, r * 0.42, r * 0.28, CLARA, x, z)
    else:
        telhado(p, x, z, r * 1.5, y0 + h + r * 0.1, r * alto, lados)
    for (a, t) in jan if jan is not None else ((0.0, 0.72), (0.35, 0.36)):
        raio = r * (1.0 - 0.08 * t)
        n, _ = base(frente + a)
        janela(d, l, Vector((x, y0 + h * t, z)) + n * raio * 0.97, frente + a, r * 0.42, r * 0.8)


def muro(p, d, x0, z0, x1, z1, h, esp=1.7, y=0.0, n=None, sem=1, fora=1):
    """Pedaço de muro com pé, cinta e ameias; fora = 1 ou -1 diz de que lado ficam as pedras."""
    L, a = math.hypot(x1 - x0, z1 - z0), math.atan2(-(z1 - z0), x1 - x0)
    t, q, r = [], [], random.Random(sem)
    caixa(t, 0, 0, 0, L, h, esp, PAREDE, ESCURA)
    caixa(t, 0, 0, 0, L, h * 0.14, esp + 0.6, PEDRA)
    caixa(t, 0, h - 0.5, -0.12 * fora, L, 0.6, esp + 0.5, CLARA)
    n = n or max(3, round(L / 2.6))
    for i in range(n):
        caixa(t, (i + 0.5) / n * L - L / 2, h + 0.1, -fora * (esp / 2 - 0.1), L / n * 0.55, 1.15, 0.7, CLARA)
    for i in range(round(L * 0.7)):
        xx, yy, w = r.uniform(-L / 2 + 0.8, L / 2 - 0.8), h * r.uniform(0.2, 0.78), r.uniform(0.5, 0.95)
        placa(q, (xx, yy, -fora * esp / 2), math.pi if fora > 0 else 0, [(-w, 0), (w, 0), (w, 0.6), (-w, 0.6)], r.choice((CLARA, ESCURA, ESCURA)), 0.07)
    poe(p, t, ((x0 + x1) / 2, y, (z0 + z1) / 2), a)
    poe(d, q, ((x0 + x1) / 2, y, (z0 + z1) / 2), a)


def duas_aguas(p, x, y, z, w, d, alto, cor=TELHA, cor2=TELHA2, sai=0.7, ry=0.0, empena=PAREDE, degraus=2):
    """Telhado de duas águas com a cumeeira no eixo z: águas em degraus de telha, beiral grosso e empena."""
    t = []
    hw, hd = w / 2, d / 2 + sai
    face(t, ((-hw, 0, -d / 2), (hw, 0, -d / 2), (0, alto, -d / 2)), empena, (0, 0, -1))
    face(t, ((-hw, 0, d / 2), (hw, 0, d / 2), (0, alto, d / 2)), empena, (0, 0, 1))
    k = sai / hw
    esp = 0.32 + alto * 0.05
    for s in (-1, 1):
        A = Vector((s * (hw + sai), -alto * k, 0))
        T = Vector((0, alto, 0))
        for i in range(degraus):
            u, v = i / degraus, (i + 1) / degraus
            a, b = A.lerp(T, u), A.lerp(T, v)
            n = Vector((s * alto, hw, 0)).normalized()
            a2, b2 = a + n * (esp + 0.16), b + n * (esp * 0.75)
            zz = hd - 0.12 * i
            face(t, ((a2.x, a2.y, -zz), (a2.x, a2.y, zz), (b2.x, b2.y, zz), (b2.x, b2.y, -zz)), cor if i % 2 == 0 else cor, n)
            for g in (-1, 1):  # testeira
                face(t, ((a.x, a.y, g * zz), (a2.x, a2.y, g * zz), (b2.x, b2.y, g * zz), (b.x, b.y, g * zz)), cor2, (0, 0, g))
            q = a if i == 0 else a + n * esp * 0.5
            face(t, ((q.x, q.y, -zz), (q.x, q.y, zz), (a2.x, a2.y, zz), (a2.x, a2.y, -zz)), cor2, (s, -1, 0))
        face(t, ((A.x, A.y, -hd), (A.x, A.y, hd), (0, alto, hd), (0, alto, -hd)), cor2, (-s * alto, -hw, 0))
    caixa(t, 0, alto + esp * 0.55, 0, 0.55, 0.45, 2 * hd + 0.3, cor2)
    poe(p, t, (x, y, z), ry)


# ---------- 1) Reino Rubro: castelo forte de pedra, telhados vermelhos ----------
def rubro():
    p, d, l = parte('rei_rubro'), parte('rei_rubro_det'), parte('rei_rubro_luz')
    for s in (-1, 1):
        torre(p, d, l, s * 17, -17, 3.3, 13, sem=3 + s, jan=((0, 0.66),))
        torre(p, d, l, s * 17, 17, 3.3, 15, sem=7 + s, jan=((0, 0.75),), npedra=5)
        torre(p, d, l, s * 5.2, -18.2, 2.3, 11.5, sem=11 + s, jan=((0, 0.64),), alto=2.9, npedra=6)
        muro(p, d, s * 7 if s > 0 else -14.5, -17, 14.5 if s > 0 else -7, -17, 7.4, sem=15 + s)
        muro(p, d, s * 17, -14.5, s * 17, 14.5, 7.4, sem=20 + s, fora=s)
    muro(p, d, -14.5, 17, 14.5, 17, 7.4, n=9)
    # portaria: arco alto entre as duas torres
    caixa(p, 0, 0, -17.6, 8, 9.4, 3.4, PAREDE, ESCURA)
    for i in range(4):
        caixa(p, -3 + i * 2, 9.4, -19, 1.1, 1.2, 0.8, CLARA)
    portao(d, (0, 0, -19.3), math.pi, 4.2, 6)
    estandarte(d, (0, 8.9, -19.3), math.pi, 1.7, 2.1)
    # salão: corpo de dois andares com telhado de duas águas, contrafortes e torreões
    caixa(p, 0, 0, 2, 17, 2, 14, PEDRA, CLARA)
    caixa(p, 0, 2, 2, 15.4, 12, 12.4, PAREDE)
    caixa(p, 0, 13.4, 2, 16.4, 0.9, 13.4, CLARA)
    duas_aguas(p, 0, 14.2, 2, 16, 12.4, 7.5, sai=0.9, degraus=3)
    for x in (-5.4, 0, 5.4):
        janela(d, l, (x, 8.2, -4.2), math.pi, 1.7, 3.6)
        if x:
            janela(d, l, (x, 3.6, -4.2), math.pi, 1.3, 2.2)
    placa(d, (0, 2, -4.2), math.pi, arco(3.4, 4.4), MADEIRA2, 0.14)
    placa(d, (0, 2, -4.2), math.pi, arco(2.6, 3.8), MADEIRA, 0.22)
    placa(d, (0, 16.2, -4.2), math.pi, [(math.cos(i / 8 * TAU) * 1.7, 1.2 + math.sin(i / 8 * TAU) * 1.7) for i in range(8)], CLARA, 0.12)
    placa(l, (0, 16.2, -4.2), math.pi, [(math.cos(i / 8 * TAU) * 1.2, 1.2 + math.sin(i / 8 * TAU) * 1.2) for i in range(8)], LUZ, 0.2)
    for s in (-1, 1):
        torre(p, d, l, s * 8, -4, 2.0, 18, sem=30 + s, jan=((0, 0.84), (0, 0.5)), npedra=6, alto=3.6)
        estandarte(d, (s * 2.75, 13, -4.2), math.pi, 1.5, 4.6)
    # torre de menagem, atrás do salão, com balcão de ameias e telhado alto
    redonda(p, 0, 6, [(4.6, 0, PAREDE), (4.2, 26, ESCURA), (5.4, 27.8, CLARA), (5.4, 28.6, CLARA), (3.6, 28.6, PAREDE), (3.5, 32.4, ESCURA), (4.2, 33, CLARA)], 12)
    ameias(p, 5.4, 28.5, 10, 1.6, 1.2, 0.6, CLARA, 0, 6)
    telhado(p, 0, 6, 5.0, 33, 12.5, 12)
    pedras(d, 4.5, 4.25, 21, 26, 12, 7, 41, 0, 6, h=0.5)
    for a in (-0.5, 0.5):
        n, _ = base(math.pi + a)
        janela(d, l, Vector((0, 29.3, 6)) + n * 3.5, math.pi + a, 1.1, 2.3)
    janela(d, l, (0, 23, 1.75), math.pi, 1.5, 2.6)


# ---------- 2) Reino Azul: castelo alto e claro, em dois andares de muralha ----------
def azul():
    p, d, l = parte('rei_azul'), parte('rei_azul_det'), parte('rei_azul_luz')
    for s in (-1, 1):
        torre(p, d, l, s * 20, -18, 3.2, 14, sem=3 + s, jan=((0, 0.68),), alto=3.8, npedra=6)
        torre(p, d, l, s * 19, 18, 3.2, 17, sem=7 + s, jan=((0, 0.78),), alto=3.8, npedra=4)
        torre(p, d, l, s * 5.4, -20.5, 2.4, 13, sem=9 + s, jan=((0, 0.66),), alto=3.8, npedra=5)
        muro(p, d, 7.4 if s > 0 else -17.2, -19.2, 17.2 if s > 0 else -7.4, -19.2, 8, sem=15 + s)
        muro(p, d, s * 19.6, -15.5, s * 19.2, 15.5, 8, sem=20 + s, fora=s)
    muro(p, d, -16.5, 18, 16.5, 18, 8, n=10)
    caixa(p, 0, 0, -20, 8.6, 10.6, 3.2, PAREDE, ESCURA)
    duas_aguas(p, 0, 10.6, -20, 8.4, 3.2, 3.6, sai=0.7, degraus=2)
    portao(d, (0, 0, -21.6), math.pi, 4.4, 6.4)
    estandarte(d, (0, 9.8, -21.6), math.pi, 1.6, 2.2)
    # segundo andar: terraço alto com escadaria
    caixa(p, 0, 0, 3, 26, 6.5, 22, PEDRA, CLARA)
    caixa(p, 0, 6.2, 3, 27, 0.9, 23, CLARA)
    for i in range(6):
        caixa(p, 0, 0, -8.6 - i * 0.95, 5.4, 6.3 - i * 1.05, 1.0, CLARA if i % 2 else PEDRA)
    # palácio branco: corpo, alas e muitas torres finas
    caixa(p, 0, 7, 4, 13, 13, 12, PAREDE)
    caixa(p, 0, 19.4, 4, 14, 0.8, 13, CLARA)
    duas_aguas(p, 0, 20.1, 4, 13.4, 12, 9, sai=0.8, degraus=3)
    for s in (-1, 1):
        caixa(p, s * 9.4, 7, 5, 6.2, 8.5, 9, PAREDE)
        duas_aguas(p, s * 9.4, 15.5, 5, 6.2, 9, 4.6, sai=0.6, degraus=2)
        janela(d, l, (s * 9.4, 9.4, 0.5), math.pi, 1.5, 3.2)
        for x in (s * 4.3,):
            janela(d, l, (x, 14, -2), math.pi, 1.4, 3.2)
            janela(d, l, (x, 8.8, -2), math.pi, 1.3, 2.6)
        torre(p, d, l, s * 6.7, -2, 1.7, 21, 7, sem=30 + s, jan=((0, 0.84), (0, 0.55)), alto=5.0, npedra=4)
        torre(p, d, l, s * 12.6, 9.6, 2.0, 17 if s > 0 else 22, 7, sem=34 + s, jan=((0, 0.8),), alto=4.8, npedra=3)
    placa(d, (0, 7, -2), math.pi, arco(3.6, 5), OURO, 0.14)
    placa(d, (0, 7, -2), math.pi, arco(2.8, 4.4), MADEIRA, 0.22)
    placa(d, (0, 13.6, -2), math.pi, arco(3.4, 5.2), OURO, 0.13)
    placa(l, (0, 14.1, -2), math.pi, arco(2.5, 4.2), LUZ2, 0.2)
    # torre mestra
    torre(p, d, l, -3.2, 9.5, 3.7, 39, 0, 12, 4.4, ((0.1, 0.9), (0.1, 0.76)), 51, npedra=6)
    redonda(p, -3.2, 9.5, [(3.7, 31, ESCURA), (4.6, 32, CLARA), (4.6, 32.7, CLARA), (3.4, 32.7, CLARA)], 12)
    torre(p, d, l, 4.6, 8.5, 2.5, 33, 0, 10, 4.6, ((0, 0.92),), 53, npedra=3)
    torre(p, d, l, 1.6, 6.6, 1.25, 38, 0, 8, 5.4, ((0, 0.95),), 54, npedra=0)


# ---------- 3) Cidade Élfica: torres finas de marfim, cúpulas de ouro e jardins suspensos ----------
def folhagem(p, x, y, z, r, cor, n=6):
    redonda(p, x, z, [(r * 0.75, y - r * 0.35, cor), (r, y + r * 0.1, cor), (r * 0.7, y + r * 0.62, cor), (0, y + r * 0.85, cor)], n)


def petalas(p, x, z, r0, r1, y0, y1, n, cor, a0=0.0):
    for i in range(n):
        a = a0 + i / n * TAU
        w = TAU / n * 0.46
        o = Vector((x, 0, z))
        e, g, t, m = polar(a - w, r0, y0), polar(a + w, r0, y0), polar(a, r1, y1), polar(a, (r0 + r1) / 2 * 1.12, (y0 + y1) / 2 - (y1 - y0) * 0.18)
        for k in (1, -1):
            nn = polar(a, 1, -0.6) * k
            face(p, (e + o, m + o, t + o), cor, nn)
            face(p, (g + o, m + o, t + o), cor, nn)
            face(p, (e + o, m + o, g + o), cor, nn)


def torre_elfa(p, d, l, x, z, r, h, sem, lados=10, jardim=0.55, jan=(0.72, 0.4)):
    redonda(p, x, z, [(r * 1.9, 0, PEDRA), (r * 1.25, h * 0.08, PAREDE), (r * 0.92, h * 0.34, PAREDE), (r * 0.8, h * 0.7, PAREDE), (r * 0.98, h * 0.92, OURO), (r * 1.55, h * 0.985, CLARA), (r * 1.55, h, CLARA), (r, h, PAREDE), (r * 0.95, h + r * 0.9, OURO)], lados)
    petalas(p, x, z, r * 1.5, r * 2.05, h * 0.985, h + r * 0.95, 8, OURO)
    y = h + r * 0.9  # cúpula em gota
    redonda(p, x, z, [(r * 1.05, y, OURO), (r * 1.42, y + r * 0.75, TELHA), (r * 1.3, y + r * 1.45, TELHA), (r * 0.72, y + r * 2.3, TELHA2), (r * 0.24, y + r * 3.1, OURO), (r * 0.1, y + r * 4.0, OURO), (0, y + r * 5.0, OURO)], lados)
    if jardim:
        yy, rr = h * jardim, r * 0.86
        redonda(p, x, z, [(rr, yy - r * 0.7, OURO), (rr * 1.75, yy, CLARA), (rr * 1.75, yy + 0.35, CLARA), (rr, yy + 0.35, CLARA)], lados)
        R = random.Random(sem)
        for i in range(6):
            a = i / 6 * TAU + R.uniform(-0.2, 0.2)
            folhagem(p, x + math.sin(a) * rr * 1.5, yy + 0.5, z + math.cos(a) * rr * 1.5, r * R.uniform(0.42, 0.62), (VERDE, VERDE2, EXTRA)[i % 3], 5)
    for t in jan:
        rr = r * (0.92 if t < 0.5 else 0.82)
        janela(d, l, (x, h * t, z - rr * 0.97), math.pi, r * 0.5, r * 1.5, OURO)
    for i in range(3):  # fios de ouro subindo a torre
        a = math.pi + (i - 1) * 1.1 + 0.55
        n, u = base(a)
        for (r0, t0), (r1, t1) in zip(((1.27, 0.08), (0.94, 0.34), (0.82, 0.7)), ((0.94, 0.34), (0.82, 0.7), (1.0, 0.92))):
            q = [Vector((x, h * t0, z)) + n * r * r0 - u * 0.12, Vector((x, h * t0, z)) + n * r * r0 + u * 0.12, Vector((x, h * t1, z)) + n * r * r1 + u * 0.12, Vector((x, h * t1, z)) + n * r * r1 - u * 0.12]
            face(d, [v + n * 0.04 for v in q], OURO, n)


def ponte(p, a, b, sobe, larg=1.5, n=7):
    """Ponte em arco entre duas torres."""
    a, b = Vector(a), Vector(b)
    u = (b - a)
    lado = Vector((u.z, 0, -u.x)).normalized() * larg / 2
    c = [a.lerp(b, i / n) + Vector((0, math.sin(i / n * math.pi) * sobe, 0)) for i in range(n + 1)]
    g = [0.5 + 1.6 * abs(i / n * 2 - 1) ** 2 for i in range(n + 1)]
    for i in range(n):
        q, w = c[i], c[i + 1]
        ba, bb = Vector((0, -g[i], 0)), Vector((0, -g[i + 1], 0))
        face(p, (q - lado, q + lado, w + lado, w - lado), CLARA, (0, 1, 0))
        face(p, (q - lado + ba, q + lado + ba, w + lado + bb, w - lado + bb), OURO, (0, -1, 0))
        for s in (-1, 1):
            face(p, (q + lado * s, w + lado * s, w + lado * s + bb, q + lado * s + ba), PAREDE, lado * s)


def elfica():
    p, d, l = parte('rei_elfica'), parte('rei_elfica_det'), parte('rei_elfica_luz')
    redonda(p, 0, 2, [(21, 0, VERDE), (19.6, 1.1, CLARA), (18.6, 1.1, PEDRA), (18.6, 2.2, CLARA), (0, 2.2, CLARA)], 24, False)
    redonda(p, 0, 2, [(12.4, 2.2, PEDRA), (12, 3.8, CLARA), (0, 3.8, CLARA)], 20, False)
    T = {0: (0, 1, 3.0, 46), 1: (-10.5, 6, 2.0, 30), 2: (10, 7.5, 2.1, 35), 3: (-7.5, -8, 1.8, 24), 4: (11.5, -7, 1.8, 26), 5: (1.5, 15.5, 1.7, 22)}
    for i, (x, z, r, h) in T.items():
        torre_elfa(p, d, l, x, z, r, h, 60 + i, 12 if i == 0 else 9, 0.58 if i in (0, 2, 3) else 0.0, (0.76, 0.46, 0.2) if i == 0 else (0.74, 0.42))
    for a, b, y0, y1 in ((0, 1, 17, 17), (0, 2, 20.2, 20.2), (0, 3, 13, 13.8), (0, 4, 11.5, 11.5), (2, 5, 12, 12), (4, 2, 15.1, 15.1)):
        ponte(p, (T[a][0], y0, T[a][1]), (T[b][0], y1, T[b][1]), 2.2)
    # portal de entrada: dois ramos de ouro que se fecham em arco, com o cristal no meio
    for s in (-1, 1):
        tubo(p, [(s * 4.6, 0.5, -17.4), (s * 4.9, 5, -17.4), (s * 3, 8.6, -17.4), (0, 10.2, -17.4)], [0.75, 0.55, 0.42, 0.3], CLARA, 6, 6)
        for a in range(3):
            folhagem(p, s * (8 + a * 3.4), 2.9, -13.6 + a * 2.6, 1.5 - a * 0.15, (VERDE, EXTRA, VERDE2)[a], 7)
    cristal(l, (0, 11.6, -17.4), 2.6, 0.75, (LUZ, LUZ2, LUZ))
    for i in range(4):
        caixa(p, 0, 0, -18.2 - i * 0.8 + 1.4, 5.6, 2.0 - i * 0.5, 0.9, CLARA if i % 2 else PEDRA)


# ---------- 4) Fortaleza Sombria (e da Alvorada): morro, portão e as cinco torres que caem ----------
TORRES = [(-8, -11, 22, 2.6), (10, -10, 25, 2.8), (-12, 6, 28, 3), (11, 7, 30, 3), (0, 0, 40, 4)]


def torre_sombria(i):
    _, _, h, r = TORRES[i]
    p, d, l = parte('fort_torre%d' % i), parte('fort_torre%d_det' % i), parte('fort_torre%d_luz' % i)
    n, R = 9, random.Random(80 + i)
    redonda(p, 0, 0, [(r * 1.35, 0, PEDRA), (r * 1.08, h * 0.1, PAREDE), (r * 0.94, h * 0.45, PAREDE), (r * 0.88, h - r * 1.5, ESCURA), (r * 1.42, h - r * 0.35, CLARA), (r * 1.42, h + 0.3, CLARA), (0, h + 0.3, CLARA)], n)
    redonda(p, 0, 0, [(r * 0.96, h * 0.42, ESCURA), (r * 1.14, h * 0.45, CLARA), (r * 1.14, h * 0.48, CLARA), (r * 0.94, h * 0.5, CLARA)], n)
    for k in range(6):  # garras de pedra em volta do alto
        a = k / 6 * TAU + 0.52
        t = []
        c = [Vector((0, h - r * 0.7, r * 1.15)), Vector((0, h + r * 0.1, r * 1.75)), Vector((0, h + r * 1.05, r * 1.62))]
        tubo(t, c, [r * 0.24, r * 0.2, 0.03], CLARA, 4, 3)
        poe(p, t, ry=a)
    alto = r * 4.5
    torto = 0.0 if i == 4 else 0.35 * (1 if i % 2 else -1)
    t = []
    telhado(t, 0, 0, r * 1.42, 0, alto, n)
    for pts, cor in t:  # chapéu com a ponta um pouco caída
        for v in pts:
            v.x += torto * r * max(0, v.y / alto) ** 2.2
    poe(p, t, (0, h + 0.25, 0))
    if i == 4:  # torre do meio: quatro torreões pendurados
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            x, z = math.sin(a) * r * 1.15, math.cos(a) * r * 1.15
            redonda(p, x, z, [(0.1, h * 0.58, ESCURA), (1.25, h * 0.66, PAREDE), (1.15, h * 0.76, CLARA), (1.5, h * 0.78, CLARA)], 7)
            telhado(p, x, z, 1.75, h * 0.78, 5.4, 7, 2)
    pedras(d, r * 1.0, r * 0.88, h * 0.12, h - r * 1.7, n, 12, 90 + i, w=0.6)
    for a, t in ((0, 0.78), (0.25, 0.56), (-0.3, 0.28)) + (((0.0, 0.9),) if i == 4 else ()):
        nn, _ = base(math.pi + a)
        w = r * 0.46
        o = Vector((0, h * t, 0)) + nn * r * 0.95
        placa(d, o, math.pi + a, [(-w * 0.8, 0), (w * 0.8, 0), (w * 0.8, r * 0.95), (0, r * 1.75), (-w * 0.8, r * 0.95)], CLARA, 0.12)
        placa(l, o + Vector((0, 0.2, 0)), math.pi + a, [(-w * 0.5, 0), (w * 0.5, 0), (w * 0.5, r * 0.8), (0, r * 1.4), (-w * 0.5, r * 0.8)], LUZ, 0.2)


def rocha(p, linhas, n, r, torto=0.12, corte=None):
    """Morro de pedra com quinas; linhas = [(raio, y, cor)]."""
    pts = [[polar((i + (j % 2) * 0.5) / n * TAU, ra * r.uniform(1 - torto, 1 + torto), y + (r.uniform(-0.5, 0.5) if 0 < j < len(linhas) - 1 else 0)) for i in range(n)] for j, (ra, y, _) in enumerate(linhas)]
    for j in range(len(linhas) - 1):
        c = linhas[j][2]
        for i in range(n):
            k = (i + 1) % n
            a, b, e, g = pts[j][i], pts[j][k], pts[j + 1][i], pts[j + 1][k]
            for t in (((a, b, e), (b, g, e)) if j % 2 == 0 else ((a, b, g), (a, g, e))):
                m = sum(t, Vector())
                face(p, t, c if isinstance(c, int) else r.choice(c), Vector((m.x, 6, m.z)))
    topo = pts[-1]
    for i in range(1, n - 1):
        face(p, (topo[0], topo[i], topo[i + 1]), linhas[-1][2], (0, 1, 0))


def fortaleza():
    m = parte('fort_morro')
    rocha(m, [(42, -23, (VERDE, VERDE2)), (34, -14, (VERDE, VERDE2, VERDE2)), (28.5, -7, (VERDE, VERDE, VERDE2)), (23.5, -0.6, EXTRA), (21.5, 0, EXTRA)], 17, random.Random(5), 0.07)
    e = parte('fort_espinhos')
    R = random.Random(9)
    for i in range(13):
        a = i / 13 * TAU + 0.12
        if abs((a - math.pi)) < 0.3:
            continue
        r, h = R.uniform(21, 27), R.uniform(7, 14)
        t = []
        tubo(t, [(0, -4, 0), (0, h * 0.45, 0.8), (0, h, -1.2)], [1.9, 1.15, 0.05], ESCURA, 5, 3)
        poe(e, t, (math.sin(a) * r, -(r - 21) * 0.9, math.cos(a) * r), a)
    c = parte('fort_cristais_luz')
    for i in range(7):
        a = math.pi + (i - 3) * 0.62 + 0.3
        r = R.uniform(17.5, 20.5) if i % 2 else R.uniform(24, 27)
        cristal(c, (math.sin(a) * r, 1.2 - max(0, r - 21) * 0.95, math.cos(a) * r), R.uniform(3.4, 5.4), R.uniform(0.7, 1.1), (LUZ, LUZ2, LUZ), (R.uniform(-16, 16), 0, R.uniform(-18, 18)), 5)
    # muralha da frente com portão em bocarra: dois caninos em cima e dois embaixo
    p, d, l = parte('fort_portao'), parte('fort_portao_det'), parte('fort_portao_luz')
    for s in (-1, 1):
        muro(p, d, 4.6 if s > 0 else -12.5, -14.5, 12.5 if s > 0 else -4.6, -14.5, 6.6, 2.0, sem=70 + s, n=3)
        muro(p, d, s * 10.5, -7, s * 11.5, 3.6, 6.2, 1.6, sem=73 + s, fora=s, n=4)
        redonda(p, s * 5, -15.2, [(2.0, 0, PEDRA), (1.6, 1.4, PAREDE), (1.5, 8.6, ESCURA), (2.1, 9.6, CLARA), (2.1, 10.2, CLARA), (0, 10.2, CLARA)], 7)
        telhado(p, s * 5, -15.2, 2.3, 10.1, 6, 7, 2)
        placa(parte('fort_presas_luz'), (s * 1.75, 7.6, -16.7), math.pi, [(-0.95, 0.55 * (1 if s < 0 else 0)), (0, -0.4), (0.95, 0.55 * (1 if s > 0 else 0)), (0, 1.0)], LUZ, 0.15)
    caixa(p, 0, 0, -15.2, 8, 9.8, 3, PAREDE, ESCURA)
    for i, h in enumerate((1.4, 2.0, 2.8, 2.0, 1.4)):
        cone(p, ((i - 2) * 1.6, 9.8 + h / 2, -15.2), 0.75, 0.0, h, CLARA, lados=4)
    placa(d, (0, 0, -16.7), math.pi, arco(6, 7), CLARA, 0.1)
    placa(d, (0, 0, -16.7), math.pi, arco(4.8, 6.2), NEGRO, 0.18)
    for s in (-1, 1):
        placa(parte('fort_presas_det'), (s * 1.1, 0, -16.7), math.pi, [(-0.55, 6.1), (0.55, 6.1), (0, 3.7)], CLARA, 0.28)
        placa(parte('fort_presas_det'), (s * 1.9, 0, -16.7), math.pi, [(-0.5, 0), (0.5, 0), (0, 1.9)], CLARA, 0.28)
    portao(parte('fort_grade_det'), (0, 0, -16.7), math.pi, 4.8, 6.2)  # portão comum, da Fortaleza da Alvorada
    # toco de uma torre que caiu (raio 1, o jogo estica)
    t = parte('fort_toco')
    R = random.Random(21)
    n = 9
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU
        h = R.uniform(0.7, 1.9)
        m1 = polar((a + b) / 2, 1, 0)
        face(t, (polar(a, 1.25, 0), polar(b, 1.25, 0), polar(b, 1.0, h), polar(a, 1.0, h)), PAREDE, m1)
        face(t, (polar(a, 0.72, 0), polar(b, 0.72, 0), polar(b, 0.72, h), polar(a, 0.72, h)), NEGRO, -m1)
        face(t, (polar(a, 1.0, h), polar(b, 1.0, h), polar(b, 0.72, h), polar(a, 0.72, h)), CLARA, (0, 1, 0))
        for q, s in ((a, -1), (b, 1)):
            u = Vector((math.cos(q), 0, -math.sin(q))) * s
            face(t, (polar(q, 1.2, 0), polar(q, 1.0, h), polar(q, 0.72, h), polar(q, 0.72, 0)), ESCURA, u)
    for i in range(6):
        a = i * 2.1
        f.pedra(t, (math.sin(a) * 1.75, 0.22, math.cos(a) * 1.75), (R.uniform(0.5, 0.8), 0.5, 0.55), TELHA if i % 2 else PAREDE, CLARA, 30 + i, (0, i * 50, 0), borda=0.0)


# ---------- 5) Vilarejos ----------
def beira(p, w, d, h, cor=PEDRA):
    caixa(p, 0, -0.4, 0, w + 0.5, 0.95, d + 0.5, cor)


def janelinha(d, l, x, y, z, w=0.95, h=1.0, flor=False, a=math.pi):
    placa(d, (x, y, z), a, [(-w * 0.72, -0.16), (w * 0.72, -0.16), (w * 0.72, h + 0.16), (-w * 0.72, h + 0.16)], MADEIRA2, 0.06)
    placa(l, (x, y, z), a, [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], LUZ, 0.12)
    placa(d, (x, y, z), a, [(-0.05, 0), (0.05, 0), (0.05, h), (-0.05, h)], MADEIRA2, 0.16)
    if flor:
        n, _ = base(a)
        o = Vector((x, y - 0.42, z)) + n * 0.25
        caixa(d, o.x, o.y, o.z, w * 1.5, 0.3, 0.42, MADEIRA)
        for i in range(4):
            folhagem(d, o.x + (i - 1.5) * w * 0.36, o.y + 0.38, o.z - 0.04, 0.2, (EXTRA, PANO, EXTRA, OURO)[i], 5)


def porta(d, x, z, w=1.2, h=2.1, a=math.pi):
    placa(d, (x, 0.45, z), a, arco(w + 0.45, h + 0.25), MADEIRA2, 0.06)
    placa(d, (x, 0.45, z), a, arco(w, h), MADEIRA, 0.12)
    placa(d, (x, 0.45, z), a, [(w * 0.2, h * 0.42), (w * 0.36, h * 0.42), (w * 0.36, h * 0.52), (w * 0.2, h * 0.52)], OURO, 0.17)
    n, _ = base(a)
    caixa(d, x + n.x * 0.5, 0, z + n.z * 0.5, w + 0.5, 0.4, 0.9, PEDRA)


def chamine(p, x, y, z, h, w=0.75):
    caixa(p, x, y, z, w, h, w, PEDRA)
    caixa(p, x, y + h, z, w + 0.3, 0.32, w + 0.3, CLARA, NEGRO, True)


def casa(nome, estilo, andar=False):
    p, d, l = parte(nome), parte(nome + '_det'), parte(nome + '_luz')
    w, dd, h = 4.4, 4.0, 3.1
    z = -dd / 2
    H = h + (2.4 if andar else 0)
    beira(p, w, dd, 0)
    caixa(p, 0, 0, 0, w, h, dd, PAREDE)
    if andar:
        caixa(p, 0, h, 0, w + 0.6, 2.4, dd + 0.6, PAREDE, fundo=True)
        caixa(p, 0, h - 0.12, 0, w + 0.75, 0.3, dd + 0.75, MADEIRA2, fundo=True)
    W, D = (w + 0.6, dd + 0.6) if andar else (w, dd)
    Z = -D / 2
    if estilo == 'forja':  # pedra e ardósia
        duas_aguas(p, 0, H, 0, W, D, 2.5, sai=0.55, degraus=2)
        r = random.Random(3)
        for i in range(9):
            placa(d, (r.uniform(-w / 2 + 0.5, w / 2 - 0.5), r.uniform(0.7, h - 0.5), z), math.pi, [(-0.4, 0), (0.4, 0), (0.4, 0.32), (-0.4, 0.32)], r.choice((CLARA, ESCURA)), 0.04)
        for s in (-1, 1):
            for i in range(3):
                caixa(d, s * (w / 2 - 0.12), 0.5 + i * 0.86, z + 0.1, 0.62 if i % 2 else 0.42, 0.46, 0.44, ESCURA)
        chamine(p, w * 0.3, H, 0.8, 3.4, 1.15)
    elif estilo == 'arqueiros':  # toras e telhado íngreme de folhas
        duas_aguas(p, 0, H - 0.1, 0, W, D, 3.7, sai=0.75, degraus=3)
        for i in range(4):
            placa(d, (0, 0.62 + i * 0.66, z), math.pi, [(-w / 2, 0), (w / 2, 0), (w / 2, 0.12), (-w / 2, 0.12)], ESCURA, 0.04)
        for s in (-1, 1):
            cone(p, (s * w / 2, h / 2, z), 0.25, 0.22, h, MADEIRA, lados=6)
            t = []
            caixa(t, 0, 0, 0, 0.24, 5.9, 0.24, MADEIRA2)
            poe(p, t, (s * (W / 2 + 0.55), H - 1.35, Z - 0.8), rz=s * 0.6)
        chamine(p, w * 0.3, H + 0.4, 0.7, 2.0, 0.7)
    else:  # enxaimel e telhado gordo
        duas_aguas(p, 0, H, 0, W, D, 2.7, sai=0.7, degraus=2)
        for s in (-1, 1):
            caixa(d, s * (W / 2 - 0.1), h if andar else 0.5, Z + 0.08, 0.3, 2.4 if andar else h - 0.5, 0.3, MADEIRA)
        placa(d, (0, H, Z), math.pi, [(-W / 2, -0.14), (W / 2, -0.14), (W / 2, 0.14), (-W / 2, 0.14)], MADEIRA, 0.07)
        for s in (-1, 1):
            placa(d, (0, H, Z), math.pi, [(s * 0.12 - 0.12, 0), (s * 0.12 + 0.12, 0), (s * 1.25 + 0.12, 1.15), (s * 1.25 - 0.12, 1.15)], MADEIRA, 0.07)
        chamine(p, w * 0.28, H + 0.6, 0.8, 2.2)
    porta(d, -w * 0.2, z)
    janelinha(d, l, w * 0.25, 1.3, z, flor=estilo != 'forja')
    if andar:
        for s in (-1, 1):
            janelinha(d, l, s * W * 0.25, h + 0.65, Z, flor=estilo == 'moinho')
    q = [(math.cos(i / 8 * TAU + 0.39), math.sin(i / 8 * TAU + 0.39)) for i in range(8)]
    placa(d, (0, H + 0.95, Z), math.pi, [(x * 0.58, y * 0.58) for x, y in q], MADEIRA2, 0.09)
    placa(l, (0, H + 0.95, Z), math.pi, [(x * 0.4, y * 0.4) for x, y in q], LUZ, 0.15)
    for s in (-1, 1):
        janelinha(d, l, s * w / 2, 1.3, 0.2, a=s * math.pi / 2)


def ruina():
    p, d = parte('vil_ruina'), parte('vil_ruina_det')
    w, dd = 4.4, 4.0
    beira(p, w, dd, 0)
    for x0, z0, x1, z1, hs in ((-2.2, -2, 2.2, -2, (3.0, 2.6, 1.1, 1.7, 0.8)), (2.2, -2, 2.2, 2, (0.8, 1.4, 2.4, 3.0)), (2.2, 2, -2.2, 2, (3.0, 3.2, 2.0, 2.8, 3.1)), (-2.2, 2, -2.2, -2, (3.1, 3.3, 2.2, 3.0))):
        n = len(hs) - 1
        for i in range(n):  # paredes quebradas em degraus
            u, v = (i + 0.5) / n, 1 / n
            L = math.hypot(x1 - x0, z1 - z0)
            t = []
            caixa(t, 0, 0, 0, L * v, (hs[i] + hs[i + 1]) / 2, 0.4, PAREDE, ESCURA)
            poe(p, t, (x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u), math.atan2(-(z1 - z0), x1 - x0))
    t = []
    duas_aguas(t, 0, 0, 0, 2.6, 3.2, 1.5, sai=0.3, degraus=1)
    poe(p, t, (-0.9, 2.5, 0.4), 0.2, rx=0.1, rz=0.28)
    for a, b, c, e in ((0.8, 1.6, -0.5, 0.7), (1.5, 0.6, -1.4, -0.9), (-0.4, 2.6, -1.0, 0.45)):
        t = []
        caixa(t, 0, -1.7, 0, 0.26, 3.4, 0.26, MADEIRA, fundo=True)
        poe(p, t, (a, b + 0.6, c), 0.5, rz=e)
    porta(d, -0.88, -2.2)
    placa(d, (-0.88, 1.2, -2.2), math.pi, [(-0.95, 0.4), (-0.85, 0.15), (0.95, 0.75), (0.85, 1.0)], MADEIRA2, 0.2)


def vila_chao():
    """Chão do vilarejo: gramado de borda recortada, praça e caminho de pedras."""
    p, d = parte('vil_chao'), parte('vil_chao_det')
    R = random.Random(2)
    n = 40
    b = [polar(i / n * TAU, 20.6 + 0.8 * math.sin(i / n * TAU * 5) + 0.5 * math.sin(i / n * TAU * 9 + 1) + R.uniform(-0.12, 0.12), 0) for i in range(n)]
    for i in range(n):
        k = (i + 1) % n
        a0, a1 = b[i], b[k]
        f0, f1 = a0 * 1.045 + Vector((0, -0.75, 0)), a1 * 1.045 + Vector((0, -0.75, 0))
        g0, g1 = a0 * 1.12 + Vector((0, -4.2, 0)), a1 * 1.12 + Vector((0, -4.2, 0))
        m = Vector((a0.x + a1.x, 8, a0.z + a1.z))
        face(p, (Vector((0, 0, 0)), a0, a1), VERDE, (0, 1, 0))
        face(p, (a0, a1, f1, f0), CLARA, m)
        face(p, (f0, f1, g1, g0), VERDE2, m)
    # praça oval e o caminho: borda escura, piso e pedras claras
    def oval(rx, rz, y, cor, n=22, z=-4.0):
        for i in range(n):
            a, e = i / n * TAU, (i + 1) / n * TAU
            face(d, ((0, y, z), (math.sin(a) * rx, y, z + math.cos(a) * rz), (math.sin(e) * rx, y, z + math.cos(e) * rz)), cor, (0, 1, 0))
    faixa = lambda w, y, cor: face(d, ((-w, y, -21.6), (w, y, -21.6), (w * 0.9, y, -6), (-w * 0.9, y, -6)), cor, (0, 1, 0))
    oval(8.1, 6.1, 0.06, PEDRA)
    faixa(2.1, 0.06, PEDRA)
    oval(7.5, 5.5, 0.1, PAREDE)
    faixa(1.65, 0.1, PAREDE)
    for i in range(46):
        a, u = R.uniform(0, TAU), R.uniform(0.25, 0.93)
        x, z, s = math.sin(a) * 7.2 * u, -4 + math.cos(a) * 5.2 * u, R.uniform(0.3, 0.55)
        if i > 34:
            x, z = R.uniform(-1.1, 1.1), R.uniform(-20.6, -10)
        g = R.uniform(0, 1)
        face(d, [(x + math.sin(g + k / 6 * TAU) * s, 0.15, z + math.cos(g + k / 6 * TAU) * s * 0.75) for k in range(6)], ESCURA if i % 3 else TELHA, (0, 1, 0))
    # manchas de capim e flores na beirada
    for i in range(20):
        a, r = i * 2.399, R.uniform(16.5, 19)
        x, z = math.sin(a) * r, math.cos(a) * r
        if abs(x) < 3.4 and z < 0:
            continue
        for k in range(3):
            q = k * 2.1 + i
            xx, zz = x + math.sin(q) * 0.45, z + math.cos(q) * 0.45
            face(d, ((xx - 0.22, 0, zz), (xx + 0.22, 0, zz), (xx + math.sin(q) * 0.3, 0.95, zz + 0.1)), CLARA, (0, 0.2, -1))
        if i % 2:
            folhagem(d, x + 0.7, 0.35, z - 0.5, 0.3, (EXTRA, OURO, PANO)[i % 3], 5)


def moinho():
    """Moinho grande (o eixo das pás fica em (0, 14.6, 5.4) no vilarejo, com a torre em z = 9.5)."""
    p, d, l = parte('vil_moinho'), parte('vil_moinho_det'), parte('vil_moinho_luz')
    redonda(p, 0, 0, [(6.2, -0.6, PEDRA), (5.7, 1.5, CLARA), (4.7, 1.5, PAREDE), (4.1, 5.4, PAREDE), (3.4, 11.4, PAREDE), (3.05, 15.2, ESCURA)], 14)
    # varanda de madeira a meia altura
    redonda(p, 0, 0, [(3.9, 5.2, MADEIRA2), (5.5, 6.0, MADEIRA), (5.5, 6.4, MADEIRA), (3.8, 6.4, MADEIRA)], 14, False)
    for i in range(14):
        a = i / 14 * TAU
        t = []
        caixa(t, 0, 6.4, 5.3, 0.2, 1.1, 0.2, MADEIRA2)
        poe(p, t, ry=a)
    redonda(p, 0, 0, [(5.42, 7.3, MADEIRA), (5.42, 7.55, MADEIRA), (5.16, 7.55, MADEIRA), (5.16, 7.3, MADEIRA)], 14, False)
    redonda(p, 0, 0, [(3.0, 15.0, TELHA2), (4.4, 14.9, TELHA), (3.4, 17.2, TELHA2), (3.75, 17.0, TELHA), (2.3, 19.4, TELHA2), (2.65, 19.2, TELHA), (0, 21.6, OURO)], 14)
    redonda(p, 0, 0, [(0, 21.2, OURO), (0.6, 21.9, OURO), (0, 22.7, OURO)], 6, False)
    caixa(p, 0, 13.9, -3.4, 1.5, 1.5, 2.2, MADEIRA, fundo=True)
    porta(d, 0, -4.85, 2.0, 3.0)
    for x, y, r in ((-1.5, 8.4, 3.62), (1.5, 8.4, 3.62), (0, 11.2, 3.5)):
        a = math.pi - x * 0.42
        n, _ = base(a)
        janela(d, l, n * r + Vector((0, y, 0)), a, 1.0, 1.7, MADEIRA2)
    for i in range(12):
        R = random.Random(i)
        a = math.pi + R.uniform(-1.3, 1.3)
        y = R.uniform(2, 4.8)
        n, _ = base(a)
        placa(d, n * (4.72 - (y - 1.5) * 0.15) + Vector((0, y, 0)), a, [(-0.45, 0), (0.45, 0), (0.45, 0.35), (-0.45, 0.35)], ESCURA, 0.08)
    q = parte('vil_pas')  # as pás, com o eixo no meio
    for i in range(4):
        t = []
        caixa(t, 0, 0, 0, 0.36, 7.8, 0.3, MADEIRA, fundo=True)
        for k in range(5):
            caixa(t, 1.12, 1.9 + k * 1.35, 0, 2.2, 0.2, 0.26, MADEIRA, fundo=True)
        caixa(t, 2.2, 1.9, 0, 0.2, 5.6, 0.24, MADEIRA, fundo=True)
        for k in range(2):
            caixa(t, 1.1, 1.95 + k * 2.75, 0.02, 2.0, 2.6, 0.1, PANO if k else PAREDE, fundo=True)
        poe(q, t, rz=i * math.pi / 2)
    cone(q, (0, 0, -0.3), 0.95, 0.35, 1.1, OURO, (-90, 0, 0), 8)
    # moinho pequeno (pás em y = 5.4, z = -1.6)
    p, d = parte('vil_moinho2'), parte('vil_moinho2_det')
    redonda(p, 0, 0, [(2.0, -0.4, PEDRA), (1.8, 0.7, CLARA), (1.6, 0.7, PAREDE), (1.05, 5.2, TELHA2), (1.75, 5.1, TELHA), (1.1, 6.4, TELHA2), (1.3, 6.3, TELHA), (0, 8.0, OURO)], 9)
    caixa(p, 0, 5.0, -1.0, 0.6, 0.6, 1.0, MADEIRA, fundo=True)
    porta(d, 0, -1.55, 0.9, 1.6)


def campo_vila():
    p = parte('vil_trigo')  # 4 x 4 de trigo maduro
    caixa(p, 0, -0.1, 0, 4.2, 0.32, 5.0, MADEIRA)
    R = random.Random(4)
    for i in range(5):
        for k in range(6):
            x, z, h = -1.65 + i * 0.83, -2.05 + k * 0.82, R.uniform(1.25, 1.65)
            cone(p, (x + R.uniform(-0.1, 0.1), 0.1 + h * 0.36, z), 0.16, 0.36, h * 0.72, OURO if (i + k) % 2 else TELHA, lados=4)
            cone(p, (x, 0.1 + h * 0.86, z), 0.36, 0.0, h * 0.5, CLARA if (i + k) % 2 else OURO, lados=4)
    p = parte('vil_feno')
    for x, z, y in ((-0.95, 0, 0.75), (0.95, 0.1, 0.75), (0, 0, 2.05)):
        cone(p, (x, y, z), 0.85, 0.85, 1.5, OURO, (90, 0, 0), 9)
        for s in (-1, 1):
            cone(p, (x, y, z + s * 0.76), 0.5, 0.5, 0.06, CLARA, (90, 0, 0), 7)
    p = parte('vil_ovelha')
    f.bola(p, (0, 1.0, 0.05), (0.78, 0.66, 0.95), PAREDE, seg=8, aneis=5)
    f.bola(p, (0, 1.5, -0.72), (0.36, 0.26, 0.32), PAREDE, seg=6, aneis=4)
    f.bola(p, (0, 1.2, -0.98), (0.3, 0.36, 0.34), NEGRO, seg=6, aneis=4)
    for s in (-1, 1):
        f.bola(p, (s * 0.36, 1.32, -0.88), (0.2, 0.09, 0.12), NEGRO, (0, 0, s * -24), 5, 3)
        for z in (-0.45, 0.5):
            caixa(p, s * 0.32, 0, z, 0.2, 0.6, 0.2, NEGRO)
    p, d = parte('vil_silo'), parte('vil_silo_det')
    redonda(p, 0, 0, [(2.0, -0.3, PEDRA), (1.9, 0.7, PAREDE), (1.8, 6.1, TELHA2), (2.25, 6.0, TELHA), (1.4, 7.5, TELHA2), (1.6, 7.4, TELHA), (0, 8.7, OURO)], 11)
    for y in (2.0, 3.8, 5.4):
        redonda(d, 0, 0, [(1.93, y, MADEIRA), (1.93, y + 0.28, MADEIRA)], 11)
    porta(d, 0, -1.78, 1.1, 1.9)


def miudos():
    p, d, l = parte('vil_poco'), parte('vil_poco_det'), parte('vil_poco_luz')
    redonda(p, 0, 0, [(1.45, -0.1, PEDRA), (1.25, 0.95, CLARA), (1.4, 1.0, CLARA), (1.4, 1.25, CLARA), (0.95, 1.25, ESCURA), (0.95, 0.9, ESCURA)], 11)
    redonda(l, 0, 0, [(0.98, 0.95, LUZ), (0, 0.96, LUZ)], 9, False)
    for s in (-1, 1):
        caixa(p, s * 1.12, 1.2, 0, 0.22, 2.0, 0.22, MADEIRA)
    duas_aguas(p, 0, 3.0, 0, 2.7, 1.5, 1.15, sai=0.35, degraus=2, ry=0)
    tubo(p, [(-1.1, 2.6, 0), (1.1, 2.6, 0)], [0.13, 0.13], MADEIRA2, 5, tampa=False)
    caixa(p, 0.1, 1.45, 0, 0.45, 0.45, 0.45, MADEIRA, fundo=True)
    p = parte('vil_barraca')
    caixa(p, 0, 0, 0, 2.9, 0.95, 1.2, MADEIRA)
    caixa(p, 0, 0.95, -0.05, 3.1, 0.18, 1.45, MADEIRA2, fundo=True)
    for x in (-1.35, 1.35):
        for z in (-0.6, 0.6):
            caixa(p, x, 0.9, z, 0.14, 1.6 if z < 0 else 2.1, 0.14, MADEIRA2)
    for i in range(6):  # toldo listrado com a beirada recortada
        x0, x1 = -1.8 + i * 0.6, -1.2 + i * 0.6
        c = PANO if i % 2 == 0 else CLARA
        a, b, e, g = (x0, 3.1, 0.75), (x1, 3.1, 0.75), (x1, 2.45, -1.15), (x0, 2.45, -1.15)
        face(p, (a, b, e, g), c, (0, 1, -0.3))
        face(p, (a, b, e, g), c, (0, -1, 0.3))
        for k in (-1, 1):
            face(p, (g, e, ((x0 + x1) / 2 + 0.2, 2.02, -1.2), ((x0 + x1) / 2 - 0.2, 2.02, -1.2)), c, (0, 0, k))
    for i in range(8):
        f.bola(p, (-1.15 + (i % 4) * 0.76, 1.3, -0.35 + (i // 4) * 0.5), (0.24, 0.23, 0.24), (EXTRA, OURO, VERDE, TELHA)[(i * 3) % 4], seg=6, aneis=4)
    p, l = parte('vil_poste'), parte('vil_poste_luz')
    redonda(p, 0, 0, [(0.34, 0, NEGRO), (0.16, 0.5, NEGRO), (0.11, 2.8, NEGRO), (0.36, 3.0, NEGRO)], 6)
    redonda(p, 0, 0, [(0.3, 3.7, NEGRO), (0.56, 3.72, NEGRO), (0, 4.3, NEGRO)], 6, False)
    redonda(l, 0, 0, [(0.24, 2.98, LUZ), (0.4, 3.35, LUZ), (0.34, 3.74, LUZ)], 6, False)


def forja():
    # grande forja: salão de pedra, boca de fogo redonda e duas chaminés (no vilarejo fica em z = 10.4)
    p, d, l = parte('vil_forja'), parte('vil_forja_det'), parte('vil_forja_luz')
    caixa(p, 0, -0.2, 0, 13.6, 1.6, 9.4, PEDRA, CLARA)
    caixa(p, 0, 1.4, 0, 11.6, 6.9, 7.6, PAREDE)
    caixa(p, 0, 7.8, 0, 12.4, 0.7, 8.4, CLARA)
    duas_aguas(p, 0, 8.4, 0, 12.2, 7.6, 5.2, sai=0.9, degraus=3)
    for s in (-1, 1):
        caixa(p, s * 5.7, 1.2, -3.7, 1.5, 5.4, 1.4, ESCURA, CLARA)
        redonda(p, s * 5.4, 2.4, [(2.0, 0, PEDRA), (1.6, 9, PAREDE), (1.3, 15.6, ESCURA), (1.85, 16.3, CLARA), (1.85, 17.3, CLARA), (1.2, 17.3, NEGRO), (1.1, 16.7, NEGRO)], 9)
        redonda(l, s * 5.4, 2.4, [(1.15, 16.8, LUZ2), (0.9, 17.6, LUZ), (0, 18.7, LUZ)], 6)
        janela(d, l, (s * 4.1, 3.2, -3.8), math.pi, 1.1, 2.2, MADEIRA2)
        pedras(d, 1.6, 1.35, 9.5, 15, 9, 6, 44 + s, s * 5.4, 2.4)
    n = 16
    anel = lambda r, y=0.0: [(math.cos(i / n * TAU) * r, y + math.sin(i / n * TAU) * r) for i in range(n)]
    placa(d, (0, 4.6, -3.8), math.pi, anel(2.95), ESCURA, 0.12)
    placa(d, (0, 4.6, -3.8), math.pi, anel(2.55), MADEIRA2, 0.2)
    placa(l, (0, 4.6, -3.8), math.pi, anel(2.1), LUZ2, 0.28)
    placa(l, (0, 4.2, -3.8), math.pi, [(-1.5, -1.2), (1.5, -1.2), (1.25, 0.1), (0.75, -0.3), (0.35, 1.25), (-0.1, 0.35), (-0.6, 0.9), (-1.2, 0.0)][:3] + [(0.0, 1.35), (-1.25, 0.1)], LUZ, 0.36)
    placa(d, (0, 10.6, -3.8), math.pi, anel(1.25), OURO, 0.1)
    placa(l, (0, 10.6, -3.8), math.pi, anel(0.85), EXTRA, 0.18)
    # forno pequeno
    p, d, l = parte('vil_forno'), parte('vil_forno_det'), parte('vil_forno_luz')
    redonda(p, 0, 0, [(2.5, -0.2, PEDRA), (2.2, 1.0, PAREDE), (1.7, 2.9, ESCURA), (0.95, 3.7, PAREDE), (0.8, 5.4, CLARA), (1.1, 5.5, CLARA), (1.1, 5.9, CLARA), (0.6, 5.9, NEGRO)], 9)
    placa(d, (0, 0, -2.15), math.pi, arco(2.2, 2.2), ESCURA, 0.12)
    placa(l, (0, 0.2, -2.15), math.pi, arco(1.4, 1.5), LUZ2, 0.2)
    redonda(l, 0, 0, [(0.6, 5.8, LUZ2), (0.55, 6.3, LUZ), (0, 7.0, LUZ)], 6)
    pedras(d, 2.2, 1.75, 1.0, 2.6, 9, 7, 5)
    # veio de cristal
    p, l = parte('vil_minerio'), parte('vil_minerio_luz')
    f.pedra(p, (0, 0.35, 0), (2.7, 1.2, 2.1), PEDRA, CLARA, 7, borda=0.0)
    f.pedra(p, (1.1, 0.25, -0.6), (1.2, 0.8, 1.1), ESCURA, CLARA, 9, borda=0.0)
    for x, z, h, a in ((0, 0, 1.9, 0), (0.75, 0.2, 1.3, -20), (-0.75, 0.0, 1.4, 22), (0.2, -0.65, 1.0, 8)):
        cristal(l, (x, 1.0, z), h * 1.25, 0.36, (LUZ, LUZ2, LUZ), (0, 0, a), 5)


def arqueiros():
    # torre de vigia (no vilarejo em z = 9.5; piso em y = 14.75, bandeira em y = 25.6)
    p, d, l = parte('vil_vigia'), parte('vil_vigia_det'), parte('vil_vigia_luz')
    c = {}
    for a in (-1, 1):
        for b in (-1, 1):
            tubo(p, [(a * 4.1, -0.4, b * 4.1), (a * 3.2, 7.5, b * 3.2), (a * 2.9, 14.6, b * 2.9)], [0.62, 0.52, 0.46], MADEIRA, 6, 2)
            caixa(p, a * 4.1, -0.4, b * 4.1, 1.7, 0.9, 1.7, PEDRA)
    for y0, y1 in ((1.0, 6.4), (6.9, 13.2)):
        r = lambda y: 4.1 - y * 0.085
        for k in range(4):
            for s in (-1, 1):
                t = []
                tubo(t, [(-s * r(y0), y0, -r(y0)), (s * r(y1), y1, -r(y1))], [0.2, 0.2], MADEIRA2, 4, 1, tampa=False)
                poe(p, t, ry=k * math.pi / 2)
            t = []
            caixa(t, 0, y1, -r(y1), r(y1) * 2, 0.4, 0.36, MADEIRA, fundo=True)
            poe(p, t, ry=k * math.pi / 2)
    caixa(p, 0, 14.1, 0, 8.8, 0.65, 8.8, MADEIRA, CLARA, True)
    for k in range(4):
        t = []
        caixa(t, 0, 15.95, -4.15, 8.5, 0.3, 0.34, MADEIRA2, fundo=True)
        for i in range(8):
            caixa(t, -3.8 + i * 1.085, 14.75, -4.15, 0.75, 1.2, 0.2, MADEIRA if i % 2 else PAREDE)
        poe(p, t, ry=k * math.pi / 2)
        t = []
        caixa(t, 3.9, 14.7, 3.9, 0.42, 4.2, 0.42, MADEIRA2)
        poe(p, t, ry=k * math.pi / 2)
    redonda(p, 0, 0, [(4.6, 18.7, TELHA2), (7.6, 18.3, TELHA), (4.7, 20.7, TELHA2), (5.4, 20.5, TELHA), (2.3, 22.9, TELHA2), (2.9, 22.7, TELHA), (0, 25.2, OURO)], 4, False, a0=math.pi / 4)
    t = []  # escada
    for s in (-1, 1):
        caixa(t, s * 0.62, 0, 0, 0.18, 14.6, 0.2, MADEIRA2)
    for i in range(12):
        caixa(t, 0, 0.8 + i * 1.18, 0, 1.2, 0.17, 0.2, CLARA, fundo=True)
    poe(p, t, (0, 0, -4.5), rx=0.09)
    redonda(p, 0, -2.4, [(0.6, 14.75, NEGRO), (0.95, 15.7, NEGRO)], 7)
    redonda(l, 0, -2.4, [(0.9, 15.6, LUZ2), (0.7, 16.4, LUZ), (0, 17.7, LUZ)], 6)
    # arsenal aberto: arcos na parede e barril de flechas
    p, d = parte('vil_arsenal'), parte('vil_arsenal_det')
    beira(p, 4.6, 3.4, 0)
    caixa(p, 0, 0, 0.3, 4.6, 2.9, 2.8, PAREDE)
    duas_aguas(p, 0, 2.9, 0, 4.7, 3.4, 2.5, sai=0.7, degraus=2)
    for i in range(3):
        x = -1.5 + i * 1.0
        tubo(d, [(x, 0.8, -1.2), (x + 0.42, 1.3, -1.3), (x + 0.42, 1.8, -1.3), (x, 2.4, -1.2)], [0.05, 0.1, 0.1, 0.05], OURO, 5, 5)
        caixa(d, x, 0.8, -1.2, 0.05, 1.6, 0.05, CLARA)
    redonda(p, 1.6, -1.9, [(0.5, 0, MADEIRA), (0.62, 0.7, MADEIRA), (0.52, 1.35, MADEIRA2), (0, 1.3, NEGRO)], 8)
    for i in range(4):
        t = []
        caixa(t, 0, 0, 0, 0.08, 1.7, 0.08, CLARA)
        caixa(t, 0, 1.45, 0, 0.3, 0.45, 0.06, PANO)
        poe(p, t, (1.4 + i * 0.14, 0.9, -1.9 + (i % 2) * 0.2), 0.4 * i, rz=0.14 * (1.5 - i))
    # paliçada: três estacas
    p = parte('vil_estacas')
    for i in range(3):
        cone(p, (-0.95 + i * 0.95, 1.65, 0), 0.5, 0.46, 3.5, MADEIRA if i % 2 else MADEIRA2, lados=7)
        cone(p, (-0.95 + i * 0.95, 3.9, 0), 0.46, 0.0, 1.0, CLARA, lados=7)
    for y in (1.0, 2.5):
        caixa(p, 0, y, 0.45, 3.0, 0.3, 0.22, MADEIRA2, fundo=True)


def casinha():
    """Casa bem simples, para os povoados em volta dos castelos."""
    p, l = parte('rei_casinha'), parte('rei_casinha_luz')
    caixa(p, 0, -1.2, 0, 3.4, 3.8, 3.0, PAREDE)
    duas_aguas(p, 0, 2.6, 0, 3.4, 3.0, 2.1, sai=0.5, degraus=2)
    caixa(p, 0.9, 3.6, 0.5, 0.6, 1.9, 0.6, PEDRA, NEGRO)
    placa(l, (-0.7, -0.1, -1.5), math.pi, arco(0.95, 1.7), MADEIRA2, 0.08)
    placa(l, (0.75, 0.6, -1.5), math.pi, [(-0.45, 0), (0.45, 0), (0.45, 0.9), (-0.45, 0.9)], LUZ, 0.08)


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    f.PARTES.clear()
    rubro(), azul(), elfica(), casinha()
    for i in range(5):
        torre_sombria(i)
    fortaleza()
    for e in ('moinho', 'forja', 'arqueiros'):
        casa('vil_casa_' + e, e)
        casa('vil_sobrado_' + e, e, True)
    ruina(), vila_chao(), moinho(), campo_vila(), miudos(), forja(), arqueiros()
    linhas, total = [], 0
    for nome, tris in f.PARTES.items():
        if not tris:
            continue
        n, m, b = f.empacota([([Vector(v) * K for v in pts], cor) for pts, cor in tris])
        total += m
        print('%-26s %5d triângulos %5.1f KB' % (nome, m, len(b) / 1024))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Castelos, fortaleza e vilarejos do fundo, gerados por modelos/reinos.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%d triângulos, %.0f KB' % (total, SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
