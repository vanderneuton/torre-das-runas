"""Modela no Blender os objetos pequenos do mapa (lampião, banco, barraca, canteiro, ponte, cerca, feno, toco, ruína...).

Quem usa é o mapa.py. Cada função devolve a malha no formato do cena_lib (eixos do Unity: y para cima). Cores chapadas, beirada mais clara.
"""
import math, random
import numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix, Euler

TAU = math.tau
MAD, MAD2, FERRO, PEDRA, PEDRA2, OURO, LUZ = '#8a5a34', '#6b4226', '#3a3f5e', '#8d93b4', '#6f7597', '#e9b63c', '#ffd873'
VERDE, VERDE2, TELHA, CREME = '#4fae3c', '#3c8f3e', '#c2453c', '#f3e3c0'


class Peca:
    def __init__(s, semente=1): s.tri, s.cor = [], []; s.r = random.Random(semente)
    def poe(s, bm, cor, cor2=None, chao=True):
        """Guarda o bmesh; cor2 pinta o que olha para cima. Faces de baixo, encostadas no chão, saem."""
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update();
        if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.normal_update()  # peça do avesso ficaria preta
        a, b = rgb(cor), rgb(cor2 or clara(cor))
        for f in bm.faces:
            if chao and f.normal.y < -0.95 and f.calc_center_median().y < 0.06: continue
            s.tri.append([tuple(v.co) for v in f.verts]); s.cor.append(b if f.normal.y > 0.7 else a)
        bm.free()
    def caixa(s, c, t, cor, cor2=None, gira=(0, 0, 0), chanfro=0.06):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=t, verts=bm.verts)
        if chanfro: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(chanfro, min(t) * 0.3), segments=1, affect='EDGES', profile=0.5)
        bm.transform(Matrix.Translation(c) @ Euler(gira).to_matrix().to_4x4()); s.poe(bm, cor, cor2)
    def cone(s, c, r0, r1, h, cor, n=8, cor2=None, gira=(0, 0, 0), chao=True):
        """Tronco de cone de pé, com a base em c."""
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r0, radius2=max(r1, 0.001), depth=h); bm.transform(Matrix.Translation(c) @ Euler(gira).to_matrix().to_4x4() @ Matrix.Translation((0, h / 2, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')); s.poe(bm, cor, cor2, chao)
    def bola(s, c, r, cor, cor2=None, achata=1, n=1, torto=0.12):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=r)
        for v in bm.verts: v.co *= 1 + s.r.uniform(-torto, torto); v.co.y *= achata
        bm.transform(Matrix.Translation(c)); s.poe(bm, cor, cor2)
    def malha(s):
        p = np.array(s.tri, float).reshape(-1, 3); t = np.arange(len(p)).reshape(-1, 3); c = np.repeat(np.array(s.cor), 3, 0)
        n = np.cross(p[1::3] - p[0::3], p[2::3] - p[0::3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; n = np.repeat(n, 3, 0)
        u, i = np.unique(np.c_[p.round(3), n.round(2), c], axis=0, return_inverse=True); i = i.ravel(); k = np.zeros(len(u), int); k[i] = np.arange(len(i)); p, n, c, t = p[k], n[k], c[k], i.reshape(-1, 3)
        _, w = np.unique(p.round(2), axis=0, return_inverse=True); w = w.ravel(); o = np.zeros((w.max() + 1, 3)); np.add.at(o, w, n); o = o[w]; o /= np.linalg.norm(o, axis=1, keepdims=True) + 1e-9
        q = lambda v: np.c_[np.round(v * 127), np.zeros(len(v))].astype('i1')
        return dict(p=p.astype('<f4'), n=q(n), c=np.c_[c, np.full(len(c), 255)].astype('u1'), uv=None, o=q(o), t=t)


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def clara(h, k=1.16): return '#%02x%02x%02x' % tuple(min(255, int(v * k)) for v in rgb(h))


def lampiao():
    s = Peca(); s.cone((0, 0, 0), 0.34, 0.26, 0.35, PEDRA2, 8); s.cone((0, 0.3, 0), 0.11, 0.08, 3.1, FERRO, 6); s.cone((0, 3.35, 0), 0.16, 0.34, 0.14, FERRO, 6, chao=False)
    for k in range(4): a = k * TAU / 4; s.caixa((math.cos(a) * 0.27, 3.82, math.sin(a) * 0.27), (0.06, 0.7, 0.06), FERRO, chanfro=0)
    s.cone((0, 4.15, 0), 0.44, 0.04, 0.42, FERRO, 6, chao=False); s.bola((0, 4.62, 0), 0.09, OURO, torto=0)
    g = Peca(); g.cone((0, 3.48, 0), 0.2, 0.26, 0.66, LUZ, 6, '#fff4c4', chao=False); return s.malha(), g.malha()


def banco():
    s = Peca()
    for x in (-0.8, 0.8): s.caixa((x, 0.25, 0), (0.18, 0.5, 0.62), PEDRA2)
    for z in (-0.17, 0.17): s.caixa((0, 0.56, z), (2.1, 0.13, 0.3), MAD)
    s.caixa((0, 0.98, -0.36), (2.1, 0.3, 0.1), MAD, gira=(-0.15, 0, 0)); return s.malha()


def barris():
    s = Peca(3)
    for x, z, y in ((0, 0, 0), (1.05, 0.25, 0), (0.5, 0.1, 1.05)):
        s.cone((x, y, z), 0.4, 0.5, 0.5, MAD, 9, chao=y == 0); s.cone((x, y + 0.5, z), 0.5, 0.4, 0.5, MAD, 9, '#a87546', chao=False); s.cone((x, y + 0.42, z), 0.53, 0.53, 0.14, FERRO, 9, chao=False)
    s.caixa((-1.1, 0.42, 0.1), (0.9, 0.84, 0.9), '#a87546', gira=(0, 0.3, 0)); s.caixa((-1.1, 1.0, 0.1), (0.6, 0.34, 0.6), MAD, gira=(0, 0.8, 0)); return s.malha()


def barraca(pano, pano2, carga):
    s = Peca(5)
    for x in (-1.7, 1.7):
        for z, h in ((-0.9, 2.9), (0.9, 2.3)): s.caixa((x, h / 2, z), (0.16, h, 0.16), MAD2)
    s.caixa((0, 0.55, 0.55), (3.5, 1.1, 0.9), MAD); s.caixa((0, 1.16, 0.55), (3.8, 0.14, 1.15), '#a87546')
    for k in range(6): s.caixa((-1.75 + k * 0.7, 2.78, 0.05), (0.7, 0.14, 2.6), pano if k % 2 else pano2, gira=(0.3, 0, 0), chanfro=0.03); s.caixa((-1.75 + k * 0.7, 2.2, 1.3), (0.7, 0.4, 0.08), pano if k % 2 else pano2, chanfro=0.03)
    for k in range(11): s.bola((-1.5 + k * 0.3, 1.38, 0.35 + 0.35 * (k % 2)), 0.19, carga[k % len(carga)], torto=0.05)
    return s.malha()


def canteiro():
    s = Peca(7); s.cone((0, 0, 0), 1.25, 1.2, 0.42, PEDRA, 12); s.cone((0, 0.36, 0), 1.0, 1.0, 0.1, '#5b3d27', 12, chao=False)
    for k in range(13):
        a, r = k * 2.4, 0.16 + 0.72 * (k / 13) ** 0.5; x, z = math.cos(a) * r, math.sin(a) * r; h = 0.95 - r * 0.35; s.bola((x, h - 0.18, z), 0.24, VERDE, '#7bd04e'); s.bola((x, h + 0.06, z), 0.17, ('#ff7fa8', '#ffd24a', '#f6f0ff', '#b48cff')[k % 4], torto=0.05)
    return s.malha()


def sebe():
    s = Peca(9)
    for k in range(4): s.bola((-1.2 + k * 0.8, 0.5, 0), 0.62, VERDE2, '#63bf4a', 0.95)
    return s.malha()


def estandarte():
    s = Peca(); s.cone((0, 0, 0), 0.3, 0.24, 0.3, PEDRA2, 8); s.cone((0, 0.3, 0), 0.09, 0.07, 5.2, MAD2, 6); s.caixa((0, 5.1, 0.35), (0.1, 0.1, 1.5), MAD2); s.bola((0, 5.6, 0), 0.16, OURO, torto=0)
    for y, h in ((3.9, 2.2),): s.caixa((0, y, 0.55), (0.07, h, 1.1), '#6a4fd0', '#8d72f2', chanfro=0); s.caixa((0, y + 0.95, 0.55), (0.1, 0.18, 1.14), OURO, chanfro=0); s.caixa((0, y + 0.1, 0.55), (0.1, 0.5, 0.5), OURO, gira=(0.785, 0, 0), chanfro=0); s.caixa((0, y - 1.1, 0.55), (0.1, 0.16, 1.14), OURO, chanfro=0)
    return s.malha()


def ponte():
    """12 m de comprimento em z, 6 m de largura."""
    s = Peca(11)
    for k in range(14): u = (k + 0.5) / 14; z = (u - 0.5) * 13; s.caixa((0, 0.35 + 1.25 * math.sin(u * math.pi), z), (6, 0.34, 0.86), MAD if k % 2 else '#9c6a3e', gira=(-math.atan2(1.25 * math.pi * math.cos(u * math.pi), 13), 0, 0))
    for x in (-3, 3):
        for k in range(5): u = k / 4; z = (u - 0.5) * 12.4; y = 0.3 + 1.25 * math.sin(u * math.pi); s.caixa((x, y + 0.7, z), (0.34, 1.9, 0.34), MAD2); s.bola((x, y + 1.72, z), 0.26, OURO, torto=0)
        for k in range(4): u = (k + 0.5) / 4; z = (u - 0.5) * 12.4; s.caixa((x, 1.35 + 1.25 * math.sin(u * math.pi), z), (0.18, 0.2, 3.2), MAD, gira=(-math.atan2(1.25 * math.pi * math.cos(u * math.pi), 13), 0, 0))
    return s.malha()


def cerca():
    s = Peca(13)
    for x in (-2.4, 0, 2.4): s.caixa((x, 0.6, 0), (0.24, 1.2 + s.r.uniform(-.1, .15), 0.24), MAD2, gira=(0, 0, s.r.uniform(-.06, .06)))
    for y in (0.5, 0.95): s.caixa((0, y, 0), (5, 0.17, 0.12), MAD, gira=(0, 0, s.r.uniform(-.02, .02)))
    return s.malha()


def feno():
    s = Peca(15); s.cone((-0.9, 1.0, 0), 1.0, 1.0, 1.8, '#d9a83a', 12, '#f0c95c', gira=(0, 0, -math.pi / 2)); s.cone((-0.45, 1.0, 0), 1.04, 1.04, 0.16, MAD2, 12, gira=(0, 0, -math.pi / 2)); s.cone((0.35, 1.0, 0), 1.04, 1.04, 0.16, MAD2, 12, gira=(0, 0, -math.pi / 2)); return s.malha()


# fileiras das plantações: cada peça tem 2,6 m ao longo do x, com a terra amontoada embaixo
def leira(s): s.caixa((0, .08, 0), (2.7, .3, .95), '#6b4427', '#85593a', chanfro=.12)
def trigo():
    s = Peca(171); leira(s)
    for k in range(7):
        x = -1.15 + k * .38; z = .17 * (1 if k % 2 else -1); g = s.r.uniform(-.14, .14); s.cone((x, .15, z), .1, .16, 1.15, '#d9a52e', 4, gira=(z * .6, k, g), chao=False); s.cone((x - g * 1.1, 1.2, z * 1.5), .2, .02, .62, '#f2c84a', 5, '#ffe07a', gira=(z * .8, k, g * 1.6), chao=False)
    return s.malha()
def couve():
    s = Peca(173); leira(s)
    for x in (-.87, 0, .87):
        for k in range(5): a = k * 1.257 + x; s.bola((x + math.cos(a) * .27, .42, math.sin(a) * .27), .24, '#4c9c3c', '#78c653', .7, 1, .1)
        s.bola((x, .56, 0), .27, '#9bd66a', '#c2ea8e', .85, 1, .06)
    return s.malha()
def milho():
    s = Peca(175); leira(s)
    for x in (-.87, 0, .87):
        h = s.r.uniform(1.75, 2.1); s.cone((x, .1, 0), .09, .06, h, '#5da83c', 5, chao=False); s.cone((x, h, 0), .12, .01, .5, '#e9c65a', 4, chao=False); s.cone((x + .12, h * .48, .08), .13, .07, .48, '#ffd23f', 6, gira=(.2, 0, -.35), chao=False)
        for k in range(4): a = k * 1.7 + x; s.cone((x, .35 + .33 * k, 0), .15, .01, .85, ('#4e9a3a', '#6cbf4a')[k % 2], 3, gira=(math.cos(a) * .95, 0, math.sin(a) * .95), chao=False)
    return s.malha()
def lavanda():
    s = Peca(177); leira(s)
    for x in (-.87, 0, .87):
        s.bola((x, .38, 0), .38, '#5f9a4c', '#7db863', .7)
        for k in range(6): a = k * 1.05; s.cone((x + math.cos(a) * .2, .45, math.sin(a) * .2), .1, .05, .72, ('#9a6be0', '#b58cf2')[k % 2], 4, gira=(math.sin(a) * .35, 0, -math.cos(a) * .35), chao=False)
    return s.malha()
def abobora():
    s = Peca(179); leira(s)
    for x, r in ((-.8, .36), (.1, .44), (.95, .34)):
        s.bola((x, .22 + r * .75, 0), r, '#e8792b', '#ff9c45', .8, 1, .05); s.cone((x, .22 + r * 1.35, 0), .07, .04, .2, '#4c7a30', 5, gira=(.2, 0, .3), chao=False); s.bola((x + .42, .36, .25 * (1 if r > .35 else -1)), .25, '#3f8f3a', '#5fb34c', .5)
    return s.malha()
def espantalho():
    s = Peca(181); s.caixa((0, 1.1, 0), (.16, 2.2, .16), MAD2); s.caixa((0, 1.5, 0), (2.1, .13, .13), MAD2); s.cone((0, .85, 0), .46, .34, .85, '#3f6fb8', 8, chao=False); s.caixa((-.62, 1.5, 0), (.8, .28, .3), '#3f6fb8', '#5a8ad0'); s.caixa((.62, 1.5, 0), (.8, .28, .3), '#3f6fb8', '#5a8ad0')
    for x in (-1.1, 1.1):
        for k in range(3): s.cone((x, 1.5, 0), .05, .01, .32, '#f0c95c', 4, gira=(k - 1, 0, -math.copysign(1.5, x)), chao=False)
    s.caixa((.1, 1.2, .36), (.24, .24, .06), '#e8503a'); s.bola((0, 2.05, 0), .36, '#e9cf96', torto=.03); s.cone((0, 2.24, 0), .72, .68, .08, '#c98f35', 10, chao=False); s.cone((0, 2.3, 0), .36, .14, .46, '#dba544', 8, chao=False); s.cone((0, 2.3, 0), .38, .37, .1, '#c2453c', 8, chao=False)
    for x in (-.13, .13): s.caixa((x, 2.08, .33), (.08, .1, .05), '#2a1c14', chanfro=0)
    return s.malha()


def toco():
    s = Peca(17); s.cone((0, 0, 0), 0.95, 0.7, 0.9, MAD2, 9, '#d9ad74')
    for k in range(4): a = k * 1.6; s.bola((math.cos(a) * 0.9, 0.05, math.sin(a) * 0.9), 0.36, MAD2, MAD2, 0.6)
    s.caixa((1.9, 0.45, 0.5), (2.6, 0.8, 0.8), MAD, '#9c6a3e', gira=(0, 0.5, 0), chanfro=0.2); return s.malha()


def cogumelos():
    s = Peca(19)
    for x, z, h, r in ((0, 0, 1.5, 0.95), (1.2, 0.5, 0.9, 0.6), (-0.9, 0.8, 0.7, 0.5)):
        s.cone((x, 0, z), 0.3 * r, 0.22 * r, h, CREME, 7); s.cone((x, h * 0.85, z), r, r * 0.55, r * 0.35, TELHA, 9, chao=False); s.cone((x, h * 0.85 + r * 0.35, z), r * 0.55, 0.05, r * 0.25, TELHA, 9, '#e0584c', chao=False)
        for k in range(5): a = k * 1.26 + x; s.bola((x + math.cos(a) * r * 0.72, h * 0.85 + r * 0.25, z + math.sin(a) * r * 0.72), r * 0.13, CREME, torto=0)
    return s.malha()


def ruina():
    """Círculo de pedras antigas com runas, para as clareiras."""
    s = Peca(21)
    for k in range(7):
        a = k * TAU / 7; h = (4.6, 3.1, 5.2, 2.0, 4.2, 1.4, 4.9)[k]; x, z = math.cos(a) * 6, math.sin(a) * 6; s.caixa((x, h / 2 - 0.2, z), (1.5, h, 1.0), PEDRA2, PEDRA, gira=(s.r.uniform(-.08, .08), -a + math.pi / 2, s.r.uniform(-.1, .1)), chanfro=0.16)
        if h > 3: s.caixa((math.cos(a) * 5.45, h * 0.6, math.sin(a) * 5.45), (0.5, 0.9, 0.12), '#7ff2ff', gira=(0, -a + math.pi / 2, 0.78), chanfro=0)
    s.cone((0, 0, 0), 2.2, 1.9, 0.6, PEDRA2, 10, PEDRA); s.cone((0, 0.5, 0), 1.0, 0.9, 0.5, PEDRA, 8); return s.malha()


def acampamento():
    s = Peca(23)
    for a, c in ((0.3, '#c2653c'), (2.5, '#4d7fb8')):
        x, z = math.cos(a) * 4, math.sin(a) * 4; s.cone((x, 0, z), 2.1, 0.12, 2.9, c, 6); s.cone((x, 2.7, z), 0.07, 0.05, 0.8, MAD2, 5, chao=False); s.caixa((x - math.cos(a) * 1.55, 0.7, z - math.sin(a) * 1.55), (0.3, 1.4, 0.9), '#2c2440', gira=(0, -a, 0.55), chanfro=0)
    for k in range(7): a = k * TAU / 7; s.bola((math.cos(a) * 0.95, 0.15, math.sin(a) * 0.95), 0.28, PEDRA2)
    for k in range(3): s.caixa((0, 0.3, 0), (0.22, 0.22, 1.5), MAD2, gira=(0.3, k * 2.1, 0))
    s.cone((0, 0.3, 0), 0.42, 0.02, 1.2, '#ff8a2a', 6, chao=False); s.cone((0.05, 0.35, 0.05), 0.24, 0.02, 0.8, '#ffe06a', 6, chao=False)
    for a in (1.3, 4.6): s.caixa((math.cos(a) * 2.2, 0.28, math.sin(a) * 2.2), (1.9, 0.5, 0.5), MAD, gira=(0, -a + math.pi / 2, 0), chanfro=0.14)
    return s.malha()


def placa():
    s = Peca(25); s.caixa((0, 1.3, 0), (0.24, 2.6, 0.24), MAD2); s.caixa((0.5, 2.25, 0.12), (1.7, 0.46, 0.12), '#a87546', gira=(0, 0, 0.05)); s.caixa((-0.45, 1.65, 0.12), (1.5, 0.42, 0.12), '#a87546', gira=(0, 0, -0.06)); return s.malha()


def pedrona():
    s = Peca(27)
    for x, z, r, h in ((0, 0, 2.2, 1.1), (2.3, 0.8, 1.3, 0.9), (-1.6, 1.5, 1.0, 0.8)): s.bola((x, r * 0.35, z), r, PEDRA2, '#a4aac6', h, 1, 0.18)
    s.bola((0.4, 2.15, 0.1), 0.9, '#4e9a45', '#68b954', 0.35); return s.malha()


def telhado(s, c, larg, alto, fundo, cor):
    """Telhado de duas águas, com a cumeeira no x; c é o meio da base."""
    bm = bmesh.new(); x, y, z = c; v = [bm.verts.new((x + i * larg / 2, y + (alto if k == 0 else 0), z + k * fundo / 2)) for i in (-1, 1) for k in (-1, 0, 1)]
    for q in ((0, 1, 4, 3), (1, 2, 5, 4), (0, 3, 5, 2)): bm.faces.new([v[i] for i in q])
    bm.faces.new([v[i] for i in (0, 2, 1)]); bm.faces.new([v[i] for i in (3, 4, 5)]); s.poe(bm, cor, cor, False)


def casinha(telha, parede, anexo):
    """Casa das aldeias de longe: 9 m de frente, chaminé, porta e janelas acesas."""
    s = Peca(31); s.caixa((0, 0.4, 0), (8.6, 0.8, 6.6), PEDRA2, PEDRA); s.caixa((0, 2.9, 0), (8, 4.6, 6), parede, chanfro=0.1); telhado(s, (0, 5.0, 0), 9.6, 4.4, 8.2, telha)
    for x in (-3.9, 3.9): s.caixa((x, 2.9, 3.0), (0.4, 4.6, 0.3), MAD2, chanfro=0)
    s.caixa((0, 4.9, 3.02), (8, 0.4, 0.25), MAD2, chanfro=0); s.caixa((0, 1.9, 3.05), (1.7, 3.0, 0.3), MAD); s.caixa((2.4, 7.6, -1), (1.1, 3.4, 1.1), PEDRA2, PEDRA)
    for x in (-2.5, 2.5): s.caixa((x, 2.9, 3.05), (1.5, 1.5, 0.2), LUZ, chanfro=0); s.caixa((x, 2.05, 3.15), (1.9, 0.25, 0.4), MAD2, chanfro=0)
    if anexo: s.caixa((5.6, 1.9, -0.4), (4, 3.4, 4.4), parede, chanfro=0.1); telhado(s, (5.9, 3.5, -0.4), 4.8, 2.8, 5.8, telha)
    return s.malha()


def moinho():
    s = Peca(33); s.cone((0, 0, 0), 4.3, 3.0, 11, CREME, 10, chao=True); s.cone((0, 0, 0), 4.6, 4.5, 1.2, PEDRA2, 10, PEDRA); s.cone((0, 10.8, 0), 3.7, 0.2, 4.2, TELHA, 10, chao=False); s.caixa((0, 1.7, 4.1), (1.8, 3.2, 0.5), MAD)
    for y in (5, 8): s.caixa((0, y, 3.8 - 0.12 * y + 0.35), (1.1, 1.3, 0.4), LUZ, chanfro=0)
    s.caixa((0, 10.2, 3.6), (0.7, 0.7, 2.2), MAD2)
    for k in range(4):
        a = k * TAU / 4 + 0.5; u = Vector((math.cos(a), math.sin(a), 0)); w = Vector((-u.y, u.x, 0)); c = Vector((0, 10.2, 4.7)); s.caixa(c + u * 4.2, (8.4, 0.35, 0.25), MAD2, gira=(0, 0, a), chanfro=0); s.caixa(c + u * 4.9 + w * 0.95, (6.4, 1.6, 0.12), CREME, '#fff6dd', gira=(0, 0, a), chanfro=0)
    return s.malha()


def vigia():
    """Torre de vigia velha, para o alto das colinas."""
    s = Peca(35); s.cone((0, 0, 0), 3.6, 3.0, 13, PEDRA2, 8, PEDRA); s.cone((0, 12.6, 0), 3.9, 3.9, 1.4, PEDRA, 8, chao=False); s.cone((0, 16.2, 0), 4.6, 0.15, 4.6, '#4d7fb8', 8, chao=False)
    for k in range(4): a = k * TAU / 4 + 0.4; s.caixa((math.cos(a) * 3, 15.1, math.sin(a) * 3), (0.5, 2.6, 0.5), MAD2, chanfro=0)
    s.caixa((0, 1.7, 3.3), (1.8, 3.2, 0.6), MAD); s.caixa((0, 7.5, 3.15), (0.9, 1.8, 0.5), LUZ, chanfro=0); s.cone((0, 20.5, 0), 0.12, 0.08, 2.4, MAD2, 5, chao=False); s.caixa((0.9, 22.2, 0), (1.7, 1.0, 0.1), TELHA, chanfro=0); return s.malha()


def longe_pinheiro(a, b):
    """Árvores simples para os bosques perto das montanhas, onde o detalhe não aparece."""
    s = Peca(41); s.cone((0, 0, 0), 0.34, 0.3, 1.2, MAD2, 5)
    for y, r, h in ((0.9, 1.75, 2.6), (2.5, 1.35, 2.3), (4.0, 0.95, 2.1)): s.cone((0, y, 0), r, 0.02, h, a if y > 2 else b, 7, chao=False)
    return s.malha()


def longe_copa(a, b):
    s = Peca(43); s.cone((0, 0, 0), 0.4, 0.3, 1.8, MAD, 5); s.bola((0, 3.1, 0), 1.8, b, a, 0.9, 1, 0.1); s.bola((0.9, 2.6, 0.5), 1.1, b, a, 0.9, 1, 0.1); return s.malha()


# ---------- feitos em 01/01/2027: cachoeira, montanhas vestidas, vilas maiores, terra sombria e enfeites do campo ----------
def rocha(s, c, t, cor, topo=None, gira=0.0, pontas=16, bico=0.0, chanfro=0.07):
    """Pedra natural: casca em volta de pontos sorteados num bloco, com as quinas quebradas. t = tamanho; bico afina o alto."""
    bm = bmesh.new(); r = s.r
    for k in range(pontas):
        y = -0.5 if k < 5 else 0.5 if k < 10 else r.uniform(-0.4, 0.35); a = r.uniform(0, TAU) if k >= 10 else k * TAU / 5 + r.uniform(-.35, .35); d = (0.5 if k >= 5 else 0.56) * r.uniform(.82, 1.05) * (1 - bico * (y + .5)); q = max(abs(math.cos(a)), abs(math.sin(a))) ** .55
        bm.verts.new((math.cos(a) * d / q * t[0], (y + (r.uniform(-.1, .06) if y == .5 else 0)) * t[1], math.sin(a) * d / q * t[2]))
    h = bmesh.ops.convex_hull(bm, input=bm.verts[:]); bmesh.ops.delete(bm, geom=list({g for g in h['geom_interior'] + h['geom_unused'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.dissolve_limit(bm, angle_limit=.16, verts=bm.verts[:], edges=bm.edges[:])
    if chanfro: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(t) * chanfro, segments=1, affect='EDGES', profile=.5)
    bm.transform(Matrix.Translation(c) @ Matrix.Rotation(gira, 4, 'Y')); s.poe(bm, cor, topo or clara(cor, 1.14), False)


TONS_R = ('#6c6e8c', '#7b7a96', '#5f6282', '#858096', '#70789a')
def queda_perfil(H, M):
    """Caminho da água, de cima para o lago: (z, y, espuma)."""
    o = [(9, H + .5, 0), (3, H + .45, 0), (.5, H + .25, .25), (-1.2, H - .9, .5), (-2.0, H - 3, .15)]; o += [(-2.3 - .5 * k / 5, H - 3 - (H - 3 - M - 1.5) * k / 5, 0 if k < 4 else .35 + .5 * (k == 5)) for k in range(1, 6)]
    o += [(-3.6, M + .5, 1), (-6, M + .35, .7), (-9, M + .3, .2), (-11, M + .1, .4), (-12.2, M - 1.3, .4), (-12.9, M - 4, .1)]; o += [(-13.1 - .5 * k / 5, M - 4 - (M - 5) * k / 5, 0 if k < 4 else .35 + .5 * (k == 5)) for k in range(1, 6)]
    return o + [(-14.6, .35, 1), (-18, .3, .8), (-22, .28, .0)]
def cachoeira(H=44.0, M=19.0):
    """Paredão em anfiteatro com a queda em dois degraus. z negativo olha para a torre; y 0 é a água do lago. Devolve pedra, água e onde a espuma ferve."""
    s = Peca(61); r = s.r; MUSGO = ('#5aa83c', '#6cbc46', '#4c9640')
    for x in np.arange(-62, 63, 6.6):
        ax = abs(x); topo = H * (1 - .74 * (max(0, ax - 9) / 54) ** 1.25) + r.uniform(-2.5, 2.5); frente = -.0042 * ax * ax
        if ax > 10:  # três fiadas, cada uma recuada da de baixo
            n = 3 if ax < 46 else 2
            for k in range(n):
                alto = topo * (k + 1) / n + r.uniform(-1.5, 1.5); y0 = -4 if k == 0 else topo * k / n - 5; z = frente + 9 * k / n - 5 + r.uniform(-1.3, 1.3)
                rocha(s, (x + r.uniform(-1.4, 1.4), (y0 + alto) / 2, z), (r.uniform(8.5, 11), alto - y0, r.uniform(12, 15)), TONS_R[r.randrange(5)], MUSGO[r.randrange(3)] if k == n - 1 or r.random() < .8 else None, r.uniform(-.25, .25), bico=.1)
                if k < n - 1 and r.random() < .75:  # moitas nas beiradas
                    for q in range(3): s.bola((x + r.uniform(-3.5, 3.5), alto + .6, z - 4.6 + r.uniform(-.8, .8)), r.uniform(1.1, 2.0), ('#3f8f3a', '#4ea443', '#358036')[q], MUSGO[1], torto=.14)
        else:  # atrás da água: pedra escura e funda
            rocha(s, (x, H / 2 - 3, 6.5), (9.5, H + 1, 15), '#5d5a74', '#5d5a74', r.uniform(-.1, .1)); rocha(s, (x, M / 2 - 2.2, -5.5), (10, M + 2.4, 12), '#67637e', '#67637e', r.uniform(-.1, .1))
    for sx in (-1, 1):  # ombros que abraçam as duas quedas
        rocha(s, (sx * 12.2, H / 2 + 1.2, -1.5), (8, H + 7, 11), '#7b7a96', MUSGO[1], sx * .2, bico=.16); rocha(s, (sx * 15.2, M / 2 + .4, -10), (9, M + 6, 9), '#6f7090', MUSGO[0], sx * -.3, bico=.14); rocha(s, (sx * 20, 4, -15), (10, 13, 9), '#63668a', MUSGO[2], sx * .5, bico=.2)
        for x, z, t in ((23, -22, 5), (30, -19, 7), (40, -18, 6), (50, -20, 7.5), (12, -25, 3.2), (17, -24, 4), (60, -18, 6)): rocha(s, (sx * (x + r.uniform(-2, 2)), t * .2, z + r.uniform(-2, 2)), (t * 1.3, t, t * 1.1), TONS_R[r.randrange(5)], MUSGO[r.randrange(3)] if t > 5 else None, r.uniform(0, 3))
        for y, x, z in ((H * .62, 17.5, -6.5), (H * .5, 25, -7), (H * .36, 34, -8.5), (H * .26, 44, -11)):  # tufos que pendem das beiradas
            for k in range(5): a = r.uniform(-.5, .5); s.cone((sx * (x + k * 1.1 - 2), y + r.uniform(-.6, .6), z - .8), .75, .05, r.uniform(2.6, 5.5), ('#4e9a3a', '#68b948')[k % 2], 4, gira=(math.pi + a * .3, 0, 0), chao=False)
    for x, z, t in ((-3.4, -3.6, 2.6), (3.9, -4.2, 2.2), (-5.2, -14.5, 3), (4.6, -15.6, 2.4), (.8, -3.2, 1.7)): rocha(s, (x, (M if z > -9 else 0) + t * .28, z), (t * 1.4, t, t), '#77738c', '#8f8ba6', r.uniform(0, 3))
    L = queda_perfil(H, M); P, U, C, T = [], [], [], []; n = 14; s_ = 0.0
    for i, (z, y, e) in enumerate(L):
        if i: s_ += math.hypot(z - L[i - 1][0], y - L[i - 1][1])
        w = np.interp(i, (0, 3, 10, 12, 14, len(L) - 4, len(L) - 1), (6.2, 6.0, 6.8, 8.6, 8.8, 9.8, 15))
        for j in range(n + 1): u = j / n; P.append(((u * 2 - 1) * w, y, z - .9 * math.cos((u - .5) * math.pi) * (1 if 2 < i < len(L) - 2 else .3))); U.append((u, s_)); C.append((round(e * 255), round(max(0, min(1, (L[max(0, i - 1)][1] - L[min(len(L) - 1, i + 1)][1]) / 4)) * 255), 0, 255))
    for i in range(len(L) - 1):
        for j in range(n): a = i * (n + 1) + j; b = a + n + 1; T += [(a, b, a + 1), (a + 1, b, b + 1)]
    nv = len(P); agua = dict(p=np.array(P, '<f4'), n=np.tile(np.array([0, 127, 0, 0], 'i1'), (nv, 1)), c=np.array(C, 'u1'), uv=np.array(U, '<f4'), o=None, t=np.array(T))
    esp = [(x, .4, -15.4 - .6 * math.cos(x * .3), 1.9 + .5 * math.sin(x * 2.1)) for x in np.linspace(-9, 9, 9)] + [(x, M + .6, -4.1, 1.35 + .35 * math.sin(x * 3)) for x in np.linspace(-6, 6, 6)]
    return s.malha(), agua, esp


VILAS = dict(moinho=('#e2702f', '#a8431f', '#ecd9b0', '#7a4a2a'), forja=('#4a74bd', '#2c4884', '#a29db4', '#4a4658'), arqueiros=('#4c9a48', '#2a6238', '#b98048', '#5c3a20'))
def casa_vila(telha, telha2, parede, mad, tipo):
    """Casa das vilas (do tamanho das que já existem lá): base de pedra, madeirame, telhado com beiral, chaminé, janelas acesas e canteiro."""
    s = Peca(70 + tipo); w, p, h = ((5.4, 4.4, 2.9), (4.4, 4.2, 4.9), (6.8, 4.6, 2.9))[tipo]; r = ((2.9, 2.5), (2.8, 2.9), (2.9, 2.6))[tipo][1]
    s.caixa((0, .25, 0), (w + .5, .9, p + .5), '#8a8496', '#a39db0'); s.caixa((0, .5 + h / 2, 0), (w, h, p), parede, chanfro=.05)
    for x in (-w / 2, w / 2):
        for z in (-p / 2, p / 2): s.caixa((x, .5 + h / 2, z), (.3, h, .3), mad, chanfro=0)
    for y in (.75, .5 + h - .1) + ((.5 + h * .5,) if tipo == 1 else ()): s.caixa((0, y, 0), (w + .18, .24, p + .18), mad, chanfro=0)
    y = .45 + h; telhado(s, (0, y, 0), w + 1.3, r, p + 1.7, telha)
    for z in (-1, 1): s.caixa((0, y + .02, z * (p / 2 + .8)), (w + 1.45, .2, .26), telha2, chanfro=0)
    s.caixa((0, y + r, 0), (w + 1.5, .24, .34), telha2, chanfro=0)
    for x in (-1, 1): s.caixa((x * (w / 2 + .62), y + r / 2, 0), (.1, .1, .1), telha2, chanfro=0)
    s.caixa((w * .28, y + r * .75, -p * .2), (.75, r * 1.1, .75), '#8a8496', '#57526a'); s.caixa((w * .28, y + r * 1.32, -p * .2), (.95, .22, .95), '#6f6a80', chanfro=0)
    s.caixa((-.1, 1.45, p / 2 + .05), (1.15, 2.0, .2), mad, chanfro=0); s.caixa((-.1, 1.4, p / 2 + .12), (.85, 1.75, .2), '#7a4a2a', chanfro=0); s.caixa((-.1, .3, p / 2 + .6), (1.5, .3, .8), '#a39db0')
    jan = [(x, 1.85) for x in ((-w * .33, w * .3) if tipo != 1 else (w * .3,))] + ([(-w * .22, 4.2), (w * .22, 4.2)] if tipo == 1 else [])
    for x, yj in jan:
        s.caixa((x, yj, p / 2 + .05), (1.05, 1.15, .16), mad, chanfro=0); s.caixa((x, yj, p / 2 + .1), (.8, .9, .16), LUZ, chanfro=0); s.caixa((x, yj, p / 2 + .17), (.1, .9, .08), mad, chanfro=0); s.caixa((x, yj - .72, p / 2 + .24), (1.2, .3, .4), mad, '#4e9a3a', chanfro=0)
        for k in range(3): s.bola((x - .38 + k * .38, yj - .5, p / 2 + .3), .15, ('#ff7a9a', '#ffd24a', '#ffffff')[k], torto=0)
    for sx in (-1, 1): s.caixa((sx * (w / 2 + .05), 1.9, 0), (.16, 1.0, 1.0), mad, chanfro=0); s.caixa((sx * (w / 2 + .1), 1.9, 0), (.16, .76, .76), LUZ, chanfro=0)
    if tipo == 2: s.caixa((w / 2 + 1.1, .9, -.3), (1.6, 1.4, 2.4), mad, '#b98048')
    return s.malha()


# ---- o que cada vila tem, conforme o ofício dela ----
def trilhos(s, z0, z1):
    for x in (-.62, .62): s.caixa((x, .3, (z0 + z1) / 2), (.16, .16, z1 - z0), '#8f97b4', '#c3cae0', chanfro=0)
    for z in np.arange(z0 + .5, z1, 1.15): s.caixa((s.r.uniform(-.06, .06), .12, z), (2.1, .2, .42), MAD2, MAD, gira=(0, s.r.uniform(-.05, .05), 0), chanfro=0)
def cristais(s, x, y, z, cor, cor2, n=5, t=1.0):
    for k in range(n): a = k * 2.4; d = .32 * t * (k > 0); s.cone((x + math.cos(a) * d, y, z + math.sin(a) * d), .24 * t, .2 * t, (1.5 - .2 * k) * t, cor, 5, gira=(math.sin(a) * .5 * (k > 0), k, -math.cos(a) * .5 * (k > 0)), chao=False); q = (1.5 - .2 * k) * t; g = .5 * (k > 0); s.cone((x + math.cos(a) * (d + math.sin(g) * q), y + q * math.cos(g), z + math.sin(a) * (d + math.sin(g) * q)), .2 * t, 0, .4 * t, cor2, 5, gira=(math.sin(a) * g, k, -math.cos(a) * g), chao=False)
def mina():
    """Morro de pedra com a boca da mina para z positivo; o trilho sai dela e termina num batente, 13 m à frente."""
    s = Peca(201); r = s.r; V = ('#5aa83c', '#6cbc46', '#4c9640')
    for x, y, z, a, b, c in ((-5.2, 2.4, -2, 6, 7.5, 7), (5.4, 2.0, -2.4, 6.5, 6.8, 7.5), (0, 4.6, -5, 9, 12, 7), (-2.6, 6.6, -1.6, 5.5, 4.2, 5), (3.0, 6.2, -1.4, 5.5, 3.8, 5), (-8.2, 1.2, 1.2, 4, 4.6, 4.5), (8.6, 1, .8, 4, 4.2, 4.5), (-4.6, 2.4, -7.5, 7, 7, 5), (5, 2.2, -7.8, 7, 6.6, 5)): rocha(s, (x, y, z), (a, b, c), TONS_R[r.randrange(5)], V[r.randrange(3)], r.uniform(-.3, .3), bico=.12)
    s.caixa((0, 1.9, .55), (3.4, 4.4, 1.2), '#140f22', '#140f22', chanfro=0); rocha(s, (-3.3, 1.8, 1.2), (2.4, 5, 3), TONS_R[1], V[0], .2); rocha(s, (3.4, 1.7, 1.2), (2.4, 4.8, 3), TONS_R[3], V[1], -.2)
    for x in (-1.85, 1.85): s.caixa((x, 2.1, 1.9), (.5, 4.4, .5), MAD, '#a87546', gira=(0, 0, x * .035)); s.caixa((x * .72, 3.75, 1.9), (.26, 1.3, .3), MAD2, gira=(0, 0, x * .42))
    s.caixa((0, 4.35, 1.95), (5.0, .6, .62), MAD, '#a87546'); s.caixa((0, 4.95, 1.9), (3.0, .9, .2), '#a87546', '#c48f58'); s.caixa((-.35, 4.95, 2.05), (1.3, .13, .1), '#9aa0b8', gira=(0, 0, .7), chanfro=0); s.caixa((.35, 4.95, 2.07), (1.3, .13, .1), '#9aa0b8', gira=(0, 0, -.7), chanfro=0)  # a placa com as picaretas
    for x in (-2.5, 2.5): s.caixa((x, 3.55, 2.3), (.1, .1, .7), FERRO, chanfro=0); s.caixa((x, 3.1, 2.55), (.42, .6, .42), LUZ, LUZ, chanfro=0); s.caixa((x, 3.5, 2.55), (.56, .16, .56), FERRO)
    trilhos(s, .6, 13.6); s.caixa((0, .75, 13.9), (2.4, 1.1, .5), MAD2, MAD); s.caixa((0, .95, 13.6), (2.0, .36, .2), '#c2453c')
    cristais(s, -6.6, 5.2, .6, '#b45cff', '#d28cff', 5, 1.25); cristais(s, 6.6, 4.6, .4, '#4fd0c8', '#8ceade', 5, 1.2); cristais(s, -9.4, 2.9, 2.6, '#4fd0c8', '#8ceade', 4, .9); cristais(s, 2.2, 8.0, -1.0, '#b45cff', '#d28cff', 4, 1.0); cristais(s, 9.3, 2.6, 2.2, '#ff9f3a', '#ffe0a0', 4, .85)
    for x, z, t in ((-4.4, 4.2, .5), (-5.3, 5.0, .36), (4.2, 4.0, .45), (5.0, 5.3, .55), (3.6, 5.2, .3)): s.bola((x, t * .5, z), t, '#8d93b4', '#b4b9d2', torto=.2)
    return s.malha()
def vagonete():
    """Carrinho da mina cheio de cristais; anda no z."""
    s = Peca(203); s.caixa((0, .62, 0), (1.5, .2, 2.0), FERRO)
    for sx in (-1, 1): s.caixa((sx * .78, 1.25, 0), (.14, 1.15, 2.2), MAD, '#a87546', gira=(0, 0, -sx * .14)); s.caixa((0, 1.25, sx * 1.05), (1.6, 1.15, .14), MAD, '#a87546', gira=(sx * .1, 0, 0))
    s.caixa((0, 1.84, 0), (1.95, .12, 2.5), FERRO, '#5d6488', chanfro=0); s.caixa((0, 1.72, 0), (1.5, .3, 2.0), '#4a4658', chanfro=0)
    for x in (-.62, .62):
        for z in (-.65, .65): s.cone((x - .09, .38, z), .36, .36, .18, '#5d6488', 10, '#8f97b4', gira=(0, 0, -math.pi / 2), chao=False)
    for x, z, c, d in ((-.35, -.5, '#4fd0c8', '#8ceade'), (.35, .45, '#b45cff', '#d28cff'), (.1, -.05, '#ffb03a', '#ffe7a8'), (-.4, .6, '#b45cff', '#d28cff'), (.45, -.6, '#4fd0c8', '#8ceade')): cristais(s, x, 1.7, z, c, d, 2, .62)
    return s.malha()
def caixa_minerio(cor, cor2):
    s = Peca(205)
    for sx in (-1, 1): s.caixa((sx * .95, .55, 0), (.16, 1.1, 1.9), MAD, '#a87546'); s.caixa((0, .55, sx * .95), (1.9, 1.1, .16), MAD, '#a87546')
    s.caixa((0, .8, 0), (1.8, .2, 1.8), '#4a4658', chanfro=0)
    for x, z in ((-.45, -.35), (.4, .3), (.35, -.5), (-.35, .5)): cristais(s, x, .8, z, cor, cor2, 2, .7)
    return s.malha()
def carvao():
    s = Peca(207)
    for k in range(20): a, d = k * 2.4, 1.5 * (k / 20) ** .5; s.bola((math.cos(a) * d, .25 + .8 * (1 - d / 1.5), math.sin(a) * d), s.r.uniform(.34, .5), '#2c2a3c', '#47455c', torto=.2)
    s.caixa((1.6, .9, .9), (.1, 1.7, .1), MAD, gira=(.3, 0, .2), chanfro=0); s.caixa((1.42, .3, .68), (.5, .6, .08), '#9aa0b8', gira=(.3, 0, .2), chanfro=.02); return s.malha()
def oficina():
    """Telheiro do ferreiro: bancada, armas penduradas, escudo e barril de água."""
    s = Peca(209)
    for x in (-2.9, 2.9):
        for z in (-1.7, 1.7): s.caixa((x, 1.6, z), (.34, 3.2, .34), MAD2); s.caixa((x, .15, z), (.6, .3, .6), PEDRA2)
    telhado(s, (0, 3.1, 0), 7.4, 1.9, 5.2, '#4a74bd'); s.caixa((0, 5.05, 0), (7.6, .24, .4), '#2c4884', chanfro=0); s.caixa((0, 1.5, -1.75), (5.8, 2.6, .18), MAD, '#a87546')
    for k in range(4): x = -2.1 + k * 1.0; s.caixa((x, 1.9, -1.58), (.16, 1.3, .08), '#c3cae0', chanfro=0); s.caixa((x, 1.28, -1.55), (.6, .13, .14), OURO, chanfro=0); s.caixa((x, 1.0, -1.55), (.12, .45, .12), MAD2, chanfro=0)
    s.cone((2.05, 1.95, -1.6), .62, .62, .14, '#c2453c', 10, gira=(math.pi / 2, 0, 0), chao=False); s.cone((2.05, 1.95, -1.48), .2, .1, .14, OURO, 8, gira=(math.pi / 2, 0, 0), chao=False)
    s.caixa((-1.3, .95, .1), (2.8, .2, 1.2), '#a87546', '#c48f58')
    for x in (-2.5, -.1): s.caixa((x, .45, .1), (.24, .9, 1.0), MAD2)
    s.caixa((-1.8, 1.14, .1), (.9, .18, .4), '#9aa0b8', '#c9cee0'); s.caixa((-.7, 1.16, .2), (.14, .14, .9), MAD, gira=(0, .6, 0)); s.caixa((-.5, 1.2, .5), (.4, .3, .3), FERRO, gira=(0, .6, 0))
    s.cone((1.9, 0, .7), .55, .62, 1.0, MAD, 10); s.cone((1.9, .96, .7), .54, .54, .06, '#5fc0f0', 10, chao=False); return s.malha()
def entrada(cor, cor2):
    """Portal de entrada da vila: dois pilares de pedra, travessa, bandeiras da cor da vila e lampiões."""
    s = Peca(211)
    for x in (-4.9, 4.9):
        s.caixa((x, .7, 0), (1.6, 1.4, 1.6), PEDRA2, PEDRA); s.caixa((x, 1.5, 0), (1.9, .3, 1.9), PEDRA, '#b4b9d2'); s.caixa((x, 3.9, 0), (.7, 4.8, .7), MAD, '#a87546'); s.caixa((x * .84, 5.4, 0), (.34, 1.9, .34), MAD2, gira=(0, 0, math.copysign(.75, x)))
        s.caixa((x, 3.7, .5), (1.15, 2.3, .1), cor, cor, chanfro=0); s.caixa((x, 2.6, .5), (.58, .58, .1), cor, cor, gira=(0, 0, math.pi / 4), chanfro=0); s.cone((x, 3.9, .54), .34, .34, .08, cor2, 8, gira=(math.pi / 2, 0, 0), chao=False)
    s.caixa((0, 6.3, 0), (12.2, .6, .8), MAD, '#a87546'); s.caixa((0, 6.95, 0), (11.2, .3, 1.5), cor, cor); s.caixa((0, 5.35, .06), (4.4, 1.15, .24), '#a87546', '#c48f58'); s.cone((0, 5.35, .2), .42, .42, .1, cor2, 8, gira=(math.pi / 2, 0, 0), chao=False)
    for x in (-1.7, 1.7): s.caixa((x, 6.0, .06), (.1, .5, .1), FERRO, chanfro=0); s.caixa((x * .72, 5.35, .2), (.9, .16, .08), MAD2, chanfro=0)
    for x in (-3.3, 3.3): s.caixa((x, 5.8, 0), (.08, .6, .08), FERRO, chanfro=0); s.caixa((x, 5.3, 0), (.5, .7, .5), LUZ, LUZ, chanfro=0); s.caixa((x, 5.72, 0), (.66, .18, .66), FERRO)
    return s.malha()
def macieira():
    s = Peca(213); s.cone((0, 0, 0), .42, .28, 2.0, MAD2, 7, gira=(0, 0, .06)); s.cone((0, 1.4, 0), .2, .12, 1.4, MAD2, 5, gira=(0, 0, .8), chao=False)
    for x, y, z, r in ((0, 3.5, 0, 1.55), (1.1, 3.0, .3, 1.1), (-1.1, 3.1, -.2, 1.15), (.1, 3.0, 1.0, 1.1), (0, 3.1, -1.0, 1.05)): s.bola((x, y, z), r, '#4ea443', '#78c653', .9, 1, .1)
    for k in range(14): a = k * 2.4; y = 2.5 + .14 * k; d = 1.95 * math.sqrt(max(.1, 1 - ((y - 3.2) / 1.9) ** 2)); s.bola((math.cos(a) * d, y, math.sin(a) * d), .2, '#e8382f', '#ff6a55', torto=.03)
    return s.malha()
def cesto():
    s = Peca(215); s.cone((0, 0, 0), .5, .68, .7, '#c48f58', 9, '#a87546'); s.cone((0, .62, 0), .74, .74, .14, '#a87546', 9, chao=False)
    for k in range(8): a = k * 2.4; d = .42 * (k / 8) ** .5; s.bola((math.cos(a) * d, .9 - d * .3, math.sin(a) * d), .2, '#e8382f', '#ff6a55', torto=.03)
    return s.malha()
def escada_pomar():
    s = Peca(217)
    for x in (-.4, .4): s.caixa((x, 1.5, 0), (.12, 3.2, .12), MAD, gira=(.3, 0, -x * .12), chanfro=0)
    for k in range(6): s.caixa((0, .35 + .46 * k, -.36 + .142 * k), (.8, .1, .12), '#c48f58', chanfro=0)
    return s.malha()
def colmeia():
    s = Peca(219); s.caixa((0, .5, 0), (1.3, .16, 1.3), MAD)
    for x in (-.5, .5):
        for z in (-.5, .5): s.caixa((x, .22, z), (.14, .46, .14), MAD2, chanfro=0)
    for k in range(5): r = (.62, .66, .58, .44, .24)[k]; s.cone((0, .58 + .27 * k, 0), r, r * .9, .29, ('#e9b63c', '#f2cb5e')[k % 2], 10, chao=False)
    s.cone((0, .78, .6), .14, .14, .1, '#4a2c12', 8, gira=(math.pi / 2, 0, 0), chao=False); return s.malha()
def lenha():
    s = Peca(221)
    for y, n in ((0, 5), (1, 4), (2, 3)):
        for k in range(n): x = (k - (n - 1) / 2) * .62; s.cone((x, .32 + .54 * y, -1.0), .31, .31, 2.0, MAD, 7, MAD, gira=(math.pi / 2, 0, 0), chao=False); s.cone((x, .32 + .54 * y, .99), .24, .24, .04, '#e0b27a', 7, gira=(math.pi / 2, 0, 0), chao=False)
    for x in (-1.75, 1.75): s.caixa((x, .8, 0), (.16, 1.7, .16), MAD2, chanfro=0)
    return s.malha()
def toras():
    """Cavalete com uma tora meio serrada, cepo com machado e cavacos."""
    s = Peca(223)
    for x in (-1.0, 1.0):
        for z in (-1, 1): s.caixa((x, .7, 0), (.16, 1.9, .16), MAD2, gira=(z * .65, 0, 0), chanfro=0)
    s.cone((-1.9, 1.15, 0), .36, .36, 3.8, MAD, 8, gira=(0, 0, -math.pi / 2), chao=False); s.cone((1.88, 1.15, 0), .28, .28, .05, '#e0b27a', 8, gira=(0, 0, -math.pi / 2), chao=False); s.caixa((.2, 1.65, 0), (.05, .5, 1.9), '#c9cee0', chanfro=0); s.caixa((.2, 1.95, 0), (.1, .1, 2.1), '#c2453c', chanfro=0)
    s.cone((3.4, 0, .8), .62, .55, .75, MAD2, 9, '#e0b27a'); s.caixa((3.55, 1.25, .8), (.1, 1.1, .1), '#c48f58', gira=(0, 0, -.5), chanfro=0); s.caixa((3.28, .86, .8), (.5, .32, .12), '#9aa0b8', gira=(0, 0, -.5), chanfro=0)
    for k in range(6): s.caixa((3.2 + math.cos(k * 1.3) * 1.1, .07, .8 + math.sin(k * 1.3) * 1.0), (.5, .1, .16), '#e0b27a', gira=(0, k, 0), chanfro=0)
    return s.malha()
def alvo():
    """Alvo de palha num cavalete, virado para z positivo, com flechas fincadas."""
    s = Peca(225)
    for x in (-.8, .8): s.caixa((x, 1.2, -.25), (.16, 2.6, .16), MAD2, gira=(-.18, 0, -x * .16), chanfro=0)
    s.caixa((0, 1.0, -.9), (.16, 2.3, .16), MAD2, gira=(.5, 0, 0), chanfro=0)
    for r, c, z in ((1.3, '#d9a83a', -.2), (1.1, '#f6f0e4', .12), (.82, '#e8503a', .17), (.55, '#f6f0e4', .22), (.28, '#e8503a', .27)): s.cone((0, 1.85, z), r, r, .32 if r > 1.2 else .06, c, 12, gira=(math.pi / 2 - .12, 0, 0), chao=False)
    for x, y in ((.18, 2.0), (-.3, 1.6), (.5, 1.55)): s.caixa((x, y, .85), (.06, .06, 1.1), '#c48f58', gira=(.1, x * .3, 0), chanfro=0); s.caixa((x * 1.1, y - .05, 1.35), (.05, .26, .28), '#4c9a48', chanfro=0); s.caixa((x * 1.1, y - .05, 1.35), (.26, .05, .28), '#4c9a48', chanfro=0)
    return s.malha()
def arcos_suporte():
    s = Peca(227)
    for x in (-1.3, 1.3): s.caixa((x, .9, 0), (.16, 1.8, .16), MAD2); s.caixa((x, .1, 0), (.3, .2, 1.1), MAD2)
    for y in (.6, 1.6): s.caixa((0, y, 0), (2.8, .14, .18), MAD, '#a87546')
    for k in range(4):
        x = -.95 + k * .62
        for j in range(5): a = -1 + j * .5; s.caixa((x + .32 * math.cos(a) - .2, 1.1 + .85 * math.sin(a), .18), (.1, .48, .1), ('#8a5a34', '#a8431f')[k % 2], gira=(0, 0, a), chanfro=0)
        s.caixa((x - .02, 1.1, .18), (.03, 1.45, .03), '#f4f0e0', chanfro=0)
    s.cone((1.9, 0, .2), .34, .4, .85, '#7a4a2a', 8)
    for k in range(6): a = k * 1.05; s.caixa((1.9 + .18 * math.cos(a), 1.15, .2 + .18 * math.sin(a)), (.05, .9, .05), '#c48f58', chanfro=0); s.caixa((1.9 + .18 * math.cos(a), 1.5, .2 + .18 * math.sin(a)), (.16, .26, .05), ('#4c9a48', '#f4f0e0')[k % 2], chanfro=0)
    return s.malha()
def galinha():
    """Frente para +z."""
    s = Peca(229); B = '#fff6e6'; s.bola((0, .55, 0), .42, B, '#ffffff', .95, 1, .05); s.cone((0, .6, -.3), .26, .05, .55, B, 5, gira=(-.9, 0, 0), chao=False); s.bola((0, 1.0, .3), .24, B, '#ffffff', torto=.02); s.cone((0, .98, .48), .1, 0, .24, '#ffab2e', 4, gira=(math.pi / 2, 0, 0), chao=False); s.caixa((0, 1.26, .28), (.08, .18, .3), '#e8382f', chanfro=0); s.caixa((0, .84, .5), (.08, .14, .08), '#e8382f', chanfro=0)
    for x in (-.14, .14): s.caixa((x, .12, 0), (.06, .28, .06), '#ffab2e', chanfro=0); s.caixa((x * 1.45, 1.05, .42), (.05, .08, .06), '#1a1630', chanfro=0); s.bola((x * 2.9, .58, -.02), .24, '#f0dfc4', '#ffffff', .7, 1, .05)
    return s.malha()


def arbusto_alto(): s = Peca(81); [s.cone((math.cos(k * 2.4) * .16 * k ** .5, 0, math.sin(k * 2.4) * .16 * k ** .5), .13, .0, s.r.uniform(.8, 1.7), ('#3f9238', '#57ae40', '#2f7d38')[k % 3], 3, ('#3f9238', '#57ae40', '#2f7d38')[k % 3], gira=(math.sin(k * 2.4) * .38, 0, -math.cos(k * 2.4) * .38), chao=False) for k in range(8)]; return s.malha()
def flores(c1, c2):
    s = Peca(83)
    for k in range(7):
        a = k * 2.4; d = .45 * k ** .5; h = s.r.uniform(.6, 1.1); x, z = math.cos(a) * d, math.sin(a) * d; s.cone((x, 0, z), .05, .03, h, '#3f9238', 3, chao=False); s.cone((x, h - .05, z), .09, .27, .2, c1 if k % 3 else c2, 5, '#ffe27a', chao=False)
    for k in range(4): a = k * 1.7; s.cone((math.cos(a) * .4, 0, math.sin(a) * .4), .14, 0, .7, '#4aa03c', 3, chao=False)
    return s.malha()


def montanha(sem, enfeite):
    """Montanha de 1 de meia-largura: cristas, neve no alto, mata nas encostas e alguma construção ou queda d'água."""
    s = Peca(90 + sem); r = s.r; na, nr = 34, 11; f = [r.uniform(0, TAU) for _ in range(8)]; picos = [(0, 0, 1.0)] + [(math.cos(a) * d, math.sin(a) * d, h) for a, d, h in ((f[0], .42, .62), (f[0] + 2.3, .5, .5), (f[0] + 4.1, .38, .7))]
    def alt(x, z):
        h = 0
        for i, (px, pz, ph) in enumerate(picos):
            a = math.atan2(z - pz, x - px); d = math.hypot(x - px, z - pz) / ((1.0 if i == 0 else .6) * (1 + .13 * math.sin(3 * a + f[i + 1]) + .1 * math.sin(7 * a + f[i + 2]))); cr = 1 - abs(math.sin(a * (5 + i) * .5 + f[i + 3])); h = max(h, ph * max(0, 1 - d) ** 1.12 * (1 - .24 * cr * min(1, d * 3) * (1 - d * .5)))
        return h
    V = [[(0, alt(0, 0), 0)] * na]
    for j in range(1, nr + 1): d = (j / nr) ** 1.1 * 1.05; V.append([(math.cos((i + .5 * (j % 2)) / na * TAU) * d, 0, math.sin((i + .5 * (j % 2)) / na * TAU) * d) for i in range(na)])
    V = [[(x + (r.uniform(-.02, .02) if 0 < j < nr else 0), alt(x, z) - (.06 if j == nr else 0), z) for x, y, z in L] for j, L in enumerate(V)]
    def tri(p):
        n = (Vector(p[1]) - Vector(p[0])).cross(Vector(p[2]) - Vector(p[0]))
        if n.length < 1e-9: return
        if n.y < 0: p = [p[0], p[2], p[1]]; n = -n
        n.normalize(); y = sum(q[1] for q in p) / 3; lad = n.x * .6 + n.z * .8; c = '#ffffff' if y > .56 + .09 * lad else '#cfdcf4' if y > .5 + .09 * lad else ('#9c98b8' if lad > .25 else '#7c7a9e' if lad > -.25 else '#666490') if y > .27 or n.y < .55 else '#56864e' if y > .15 else '#4a8a48' if n.y < .8 else '#5a9a4a'
        s.tri.append([tuple(q) for q in p]); s.cor.append(rgb(c))
    for j in range(nr):
        for i in range(na):
            a, b, c, d = V[j][i], V[j][(i + 1) % na], V[j + 1][i], V[j + 1][(i + 1) % na]
            if j % 2 == 0: tri([a, c, d]); tri([a, d, b])
            else: tri([a, c, b]); tri([b, c, d])
    n = 0
    while n < 74:  # a mata sobe a encosta e rareia
        a = r.uniform(0, TAU); d = r.uniform(.38, 1.0); x, z = math.cos(a) * d, math.sin(a) * d; y = alt(x, z)
        if y > .34 or r.random() < (y / .36) ** 2: continue
        n += 1; t = r.uniform(.045, .078); c = ('#2c7a4a', '#348a48', '#256c46', '#4c9a3e')[r.randrange(4)]; s.cone((x, y - .008, z), t * .42, 0, t * 1.1, c, 5, chao=False); s.cone((x, y + t * .5, z), t * .3, 0, t, clara(c, 1.14), 5, chao=False)
    def chao_em(a, d): x, z = math.cos(a) * d, math.sin(a) * d; return x, alt(x, z), z
    if enfeite in (0, 3):  # mosteiro ou castelinho num ombro da montanha, dos lados que dão para ver
        for a in (f[0] + .2, f[0] + 2.5, f[0] + 4.2):
            x, y, z = chao_em(a, .46); K = ('#f0e4cc', '#4d7fb8') if enfeite else ('#d8cfc4', '#c2533c'); s.caixa((x, y, z), (.15, .12, .15), '#77738c', '#a39db0', chanfro=.01); s.caixa((x, y + .1, z), (.1, .1, .1), K[0], chanfro=0); s.cone((x, y + .15, z), .09, 0, .08, K[1], 4, gira=(0, .785, 0), chao=False)
            for k in range(4): q = k * TAU / 4 + .785; s.cone((x + math.cos(q) * .08, y, z + math.sin(q) * .08), .026, .024, .17, K[0], 6, chao=False); s.cone((x + math.cos(q) * .08, y + .17, z + math.sin(q) * .08), .038, 0, .07, K[1], 6, chao=False)
            for k in range(4): q = k * TAU / 4; s.caixa((x + math.cos(q) * .051, y + .1, z + math.sin(q) * .051), (.016, .026, .016), LUZ, chanfro=0)
    if enfeite in (1, 3):  # aldeia no pé
        for a0 in (.4, 2.5, 4.6):
            for k in range(7):
                x, y, z = chao_em(a0 + k * .075, .86 + .07 * (k % 2)); c = ('#c2533c', '#3f74b8', '#d08a3a')[k % 3]; s.caixa((x, y + .014, z), (.045, .034, .034), CREME, chanfro=0); telhado(s, (x, y + .03, z), .056, .028, .046, c)
    if enfeite in (2, 1):  # fio d'água que desce pela pedra
        for a in (f[0] + 1.1, f[0] + 3.2, f[0] + 5.2):
            p = [Vector(chao_em(a + .04 * math.sin(k * 1.9), .2 + .07 * k)) for k in range(12)]; lado = Vector((-math.sin(a), 0, math.cos(a))) * .016
            for k in range(11):
                u = Vector((math.cos(a) * .012, .014, math.sin(a) * .012)); q = [p[k] - lado + u, p[k] + lado + u, p[k + 1] - lado * 1.25 + u, p[k + 1] + lado * 1.25 + u]
                for t in ((0, 1, 2), (1, 3, 2)):
                    w = [tuple(q[i]) for i in t]; nn = (Vector(w[1]) - Vector(w[0])).cross(Vector(w[2]) - Vector(w[0])); w = w if nn.y > 0 else [w[0], w[2], w[1]]; s.tri.append(w); s.cor.append(rgb('#8fdcf2' if k % 3 else '#f2fcff'))
    if enfeite == 2:  # cristais num platô
        for k in range(9): x, y, z = chao_em(f[1] + k * .09, .5 + .03 * (k % 3)); s.cone((x, y - .01, z), .018, 0, r.uniform(.07, .14), '#62dff0', 5, '#b6f6ff', gira=(r.uniform(-.3, .3), 0, r.uniform(-.3, .3)), chao=False)
    m = s.malha(); return m


def castelinho(parede, telha):
    s = Peca(101); s.caixa((0, 3, 0), (18, 7, 18), parede, clara(parede), chanfro=.2)
    for x in (-9, 9):
        for z in (-9, 9): s.cone((x, 0, z), 3, 2.7, 11, parede, 9); s.cone((x, 11, z), 3.6, 3.6, .9, clara(parede), 9, chao=False); s.cone((x, 11.8, z), 3.7, .1, 6, telha, 9, chao=False)
    for k in range(-3, 4):
        for z in (-9, 9): s.caixa((k * 2.1, 7.1, z), (1.1, 1.3, .8), parede, chanfro=0); s.caixa((z, 7.1, k * 2.1), (.8, 1.3, 1.1), parede, chanfro=0)
    s.caixa((0, 8, 0), (9, 14, 9), parede, chanfro=.2); telhado(s, (0, 14.8, 0), 10.5, 6, 11, telha); s.cone((0, 14, -3), 2.4, 2.2, 12, parede, 9); s.cone((0, 26, -3), 3.1, .1, 7, telha, 9, chao=False); s.cone((0, 32.6, -3), .1, .08, 3, MAD2, 4, chao=False); s.caixa((1, 34.7, -3), (2, 1.2, .1), OURO, chanfro=0)
    s.caixa((0, 2.4, 9.1), (4, 5, .5), MAD2, chanfro=0); s.caixa((0, 2.1, 9.3), (3, 4.2, .4), MAD, chanfro=0)
    for x in (-2.5, 2.5): s.caixa((x, 10.5, 4.6), (1.3, 2.2, .3), LUZ, chanfro=0)
    return s.malha()


def farol():
    s = Peca(103); rocha(s, (0, .5, 0), (11, 3.4, 10), '#8c8698', '#5aa83c')
    for k in range(5): s.cone((0, 2 + k * 3, 0), 2.6 - k * .22, 2.38 - k * .22, 3, (CREME, TELHA)[k % 2], 10, chao=False)
    s.cone((0, 17, 0), 2.3, 2.3, .5, PEDRA2, 10, chao=False); s.cone((0, 17.5, 0), 1.3, 1.3, 2, LUZ, 8, chao=False); s.cone((0, 19.5, 0), 2, .1, 2, TELHA, 10, chao=False); return s.malha()
def barco():
    s = Peca(105); s.caixa((0, .5, 0), (5.6, 1.3, 2.2), MAD2, MAD, chanfro=.35); s.caixa((0, 1.15, 0), (4.6, .1, 1.6), '#a87546', chanfro=0); s.cone((.2, 1, 0), .13, .09, 6.2, MAD2, 5, chao=False); s.caixa((1.25, 4.4, 0), (1.9, 3.4, .12), CREME, '#ffffff', chanfro=0); s.caixa((.55, 7.0, 0), (.8, .5, .08), TELHA, chanfro=0); return s.malha()
def ossada():
    s = Peca(107); B, B2 = '#ece2c8', '#fff8e4'
    for k in range(7):
        h = 7 - abs(k - 2.5) * 1.1
        for z in (-1, 1): s.cone((k * 2.6, 0, z * 3.2), .42, .32, h * .7, B, 5, B2, gira=(-z * .15, 0, 0)); s.cone((k * 2.6, h * .67, z * 2.7), .32, .1, h * .5, B, 5, B2, gira=(-z * 1.0, 0, 0), chao=False)
    s.cone((-1, .5, 0), .5, .25, 20, B, 6, B2, gira=(0, 0, -math.pi / 2), chao=False); rocha(s, (-5, 2, 0), (6, 4.6, 5), B, B2, .2); [s.caixa((-7.0, 2.7, z), (1.3, 1.3, 1.1), '#3a3046', chanfro=0) for z in (-1.3, 1.3)]; [s.cone((-4, 4, z * 1.6), .6, .05, 4, B, 5, gira=(z * .6, 0, .5), chao=False) for z in (-1, 1)]; return s.malha()


def ovelha(preta=0):
    """Frente para +z."""
    s = Peca(121); L = ('#f4efe2', '#4a4454')[preta]; s.bola((0, 1.25, 0), .95, L, clara(L), 1.25, 1, .12); s.bola((0, 1.5, 1.15), .5, '#4a4050', '#4a4050', 1.1, 1, .03); s.bola((0, 1.85, 1.0), .36, L, clara(L), torto=.1)
    for x in (-.45, .45):
        for z in (-.6, .6): s.cone((x, 0, z), .13, .15, .7, '#4a4050', 5)
        s.caixa((x * 1.15, 1.6, 1.0), (.4, .16, .2), '#4a4050', chanfro=0)
    return s.malha()
def cervo():
    s = Peca(123); P = '#b9713c'; s.caixa((0, 1.75, 0), (.85, .95, 2.1), P, '#cf8a4c', chanfro=.25); s.caixa((0, 2.5, 1.15), (.42, 1.3, .5), P, '#cf8a4c', gira=(.35, 0, 0), chanfro=.1); s.caixa((0, 3.15, 1.6), (.5, .5, .95), P, '#cf8a4c', chanfro=.14); s.caixa((0, 1.95, -1.1), (.3, .45, .25), '#fff4e0', chanfro=.05)
    for x in (-.3, .3):
        for z in (-.8, .8): s.cone((x, 0, z), .1, .15, 1.45, '#8a5230', 5)
        s.cone((x * .6, 3.3, 1.35), .07, .05, .9, '#ead9b4', 4, gira=(-.3, 0, -x * 1.6), chao=False); s.cone((x * 1.5, 3.85, 1.15), .05, .0, .7, '#ead9b4', 4, gira=(.6, 0, -x * 1.2), chao=False); s.cone((x * 1.5, 3.85, 1.15), .05, .0, .8, '#ead9b4', 4, gira=(-.5, 0, -x), chao=False)
    return s.malha()


# mais coisas para dentro do castelo
def fonte():
    s = Peca(131); s.cone((0, 0, 0), 2.5, 2.4, .7, PEDRA, 12); s.cone((0, .6, 0), 2.6, 2.6, .22, '#d9d5e6', 12, chao=False); s.cone((0, .62, 0), 2.15, 2.15, .24, '#3fb2e0', 12, '#7fd8f2', chao=False); s.cone((0, .5, 0), .5, .36, 1.6, PEDRA2, 8); s.cone((0, 2.0, 0), .5, 1.15, .4, PEDRA, 10, chao=False); s.cone((0, 2.32, 0), .98, .98, .12, '#3fb2e0', 10, '#a8ecfa', chao=False); s.cone((0, 2.3, 0), .2, .16, .8, PEDRA2, 6, chao=False); s.cone((0, 3.1, 0), .34, 0, .7, '#3fbfae', 6, '#b6fff0', chao=False); s.cone((0, 2.8, 0), 0.05, .34, .32, '#3fbfae', 6, chao=False)
    for k in range(6): a = k * TAU / 6; s.caixa((math.cos(a) * 1.1, 1.55, math.sin(a) * 1.1), (.13, 1.5, .13), '#a8ecfa', '#e8fbff', chanfro=0); s.bola((math.cos(a) * 1.25, .86, math.sin(a) * 1.25), .22, '#e8fbff', torto=.1)
    return s.malha()
def estatua():
    """Estátua do mago, de pedra, num pedestal com placa."""
    s = Peca(133); P = '#a7a3ba'; s.caixa((0, .3, 0), (2.1, .6, 2.1), PEDRA2); s.caixa((0, 1.1, 0), (1.5, 1.1, 1.5), PEDRA); s.caixa((0, 1.72, 0), (1.8, .2, 1.8), '#d9d5e6'); s.caixa((0, 1.1, .78), (.9, .5, .08), OURO, chanfro=.02)
    s.cone((0, 1.8, 0), .72, .34, 1.7, P, 8); s.bola((0, 3.72, 0), .36, P, torto=0); s.cone((0, 3.35, .2), .28, .02, .7, '#cfcbe0', 5, gira=(math.pi * .96, 0, 0), chao=False); s.cone((0, 3.9, 0), .74, .7, .1, P, 9, chao=False); s.cone((0, 3.98, 0), .44, .03, 1.15, P, 8, gira=(-.14, 0, 0), chao=False)
    s.caixa((.52, 3.0, .25), (.22, .22, .8), P, gira=(.3, 0, 0)); s.cone((.55, 1.8, .6), .07, .07, 2.7, P, 5); s.bola((.55, 4.6, .6), .25, '#62dff0', '#c8fbff', torto=.05); return s.malha()
def vaso():
    s = Peca(135); s.cone((0, 0, 0), .3, .46, .55, TELHA, 8); s.cone((0, .52, 0), .54, .54, .14, clara(TELHA), 8, chao=False); s.bola((0, .92, 0), .46, VERDE, '#7bd04e')
    for k in range(6): a = k * 1.05; s.bola((math.cos(a) * .33, 1.1 + .1 * (k % 2), math.sin(a) * .33), .13, ('#ff7fa8', '#fff2a8', '#b48cff')[k % 3], torto=0)
    return s.malha()
def arco():
    s = Peca(137)
    for x in (-3.9, 3.9): s.caixa((x, 2.1, 0), (.34, 4.2, .34), MAD2); s.cone((x, 0, 0), .5, .4, .4, PEDRA2, 8)
    for k in range(13): a = math.pi * k / 12; x, y = -math.cos(a) * 3.9, 4.1 + math.sin(a) * 1.5; s.bola((x, y, 0), .58, VERDE2, '#63bf4a'); s.bola((x, y + .18, .48 * (1 if k % 2 else -1)), .22, ('#ff7fa8', '#ffffff', '#ffd24a')[k % 3], torto=.05)
    for x in (-3.9, 3.9):
        for y in (1.4, 2.4, 3.3): s.bola((x, y, 0), .36, VERDE2, '#63bf4a')
    return s.malha()
def carrinho():
    s = Peca(139); s.caixa((0, 1.0, 0), (2.2, .5, 1.3), MAD, '#5b3d27'); s.caixa((1.7, 1.05, .4), (1.3, .1, .1), MAD2); s.caixa((1.7, 1.05, -.4), (1.3, .1, .1), MAD2)
    for z in (-.78, .78): s.cone((-.2, .62, z), .62, .62, .14, MAD2, 10, gira=(math.pi / 2, 0, 0), chao=False); s.bola((-.2, .62, z * 1.1), .14, OURO, torto=0)
    for k in range(14): s.bola((-.85 + (k % 5) * .42, 1.45 + .1 * (k % 3), -.4 + (k // 5) * .4), .25, ('#ff7fa8', '#ffd24a', '#b48cff', '#ffffff', '#ff9a5a')[(k * 2) % 5], torto=.08)
    return s.malha()
def varal():
    """Cordão de bandeirinhas entre dois mastros (9 m em x)."""
    s = Peca(141); C = ('#e8503a', '#ffd24a', '#3f9fe0', '#7bd04e', '#b48cff')
    for x in (-4.5, 4.5): s.cone((x, 0, 0), .12, .08, 4.3, MAD2, 6); s.bola((x, 4.4, 0), .16, OURO, torto=0)
    for k in range(13):
        u = (k + .5) / 13; x = -4.5 + 9 * u; y = 4.1 - 3.4 * u * (1 - u); s.caixa((x, y + .05, 0), (.72, .05, .05), MAD2, chanfro=0, gira=(0, 0, math.atan(-3.4 * (1 - 2 * u) / 9))); s.cone((x, y, 0), .28, 0, .62, C[k % 5], 3, gira=(math.pi, math.pi / 2, 0), chao=False)
    return s.malha()
def mesa():
    s = Peca(143); s.cone((0, 0, 0), .5, .18, .5, MAD2, 7); s.cone((0, .4, 0), .15, .15, .6, MAD2, 6); s.cone((0, .95, 0), 1.0, 1.0, .14, MAD, 10, '#a87546', chao=False); s.cone((-.3, 1.08, .2), .14, .17, .34, '#3f7fc8', 7, chao=False); s.cone((.35, 1.08, -.1), .3, .24, .12, CREME, 8, '#e8a24a', chao=False)
    for k in range(3): a = k * 2.1 + .5; s.cone((math.cos(a) * 1.5, 0, math.sin(a) * 1.5), .36, .4, .6, '#a87546', 7)
    return s.malha()


# gente da muralha e do campo (frente para z positivo)
def porta_muro(vao=False):
    """Porta em arco das torres da muralha: moldura de pedra, folha de madeira aberta e luz lá dentro."""
    s = Peca(151); s.caixa((0, 1.05, .0), (1.5, 2.1, .5), '#241a38', chanfro=0); s.cone((0, 2.05, .25), .75, .75, .5, '#241a38', 12, gira=(-math.pi / 2, 0, 0), chao=False); 
    if vao:  # em cima da muralha: só o vão aberto, com o fundo escuro, um arco lá dentro e o chão entrando
        s.caixa((0, .95, .262), (1.0, 1.9, .02), '#171029', chanfro=0); s.cone((0, 1.9, .252), .5, .5, .022, '#171029', 12, gira=(-math.pi / 2, 0, 0), chao=False); s.caixa((0, .16, .3), (1.1, .2, .06), '#5d5478', chanfro=0); s.caixa((0, .09, .36), (1.4, .1, .1), '#8f87ab', chanfro=0)
    else: s.caixa((0, .72, .262), (.95, 1.44, .02), '#6a3f2a', chanfro=0); s.caixa((0, .5, .275), (.6, 1.0, .02), '#ffb04a', chanfro=0)
    for x in (-.88, .88):
        for k in range(4): s.caixa((x, .27 + .54 * k, .2), (.36 + .05 * (k % 2), .5, .62), ('#cfc8e0', '#b9b2d0')[k % 2])
    for k in range(5): a = math.pi * (k + .5) / 5; s.caixa((-math.cos(a) * .92, 2.1 + math.sin(a) * .9, .2), (.36, .52, .64), ('#cfc8e0', '#b9b2d0')[k % 2], gira=(0, 0, a - math.pi / 2))
    s.caixa((0, 3.05, .24), (.36, .5, .72), OURO); s.caixa((0, .04, .5), (1.9, .14, .9), '#b9b2d0')
    if vao: return s.malha()
    s.caixa((1.25, 1.1, .75), (.14, 2.0, 1.15), MAD, MAD2, gira=(0, .5, 0))
    for y in (.5, 1.6): s.caixa((1.33, y, .78), (.06, .16, 1.0), '#3a3550', gira=(0, .5, 0), chanfro=0)
    return s.malha()
def arqueiro():
    """Arqueiro dos muros, sem os braços."""
    s = Peca(153); V, V2, PELE = '#3f9a52', '#2c7340', '#f2c79a'
    for x in (-.2, .2): s.caixa((x, .2, .04), (.26, .4, .42), '#5c3a20')
    s.cone((0, .32, 0), .52, .32, 1.05, V, 8, '#58b268'); s.cone((0, .68, 0), .48, .45, .13, '#5c3a20', 8, chao=False); s.caixa((0, .75, .44), (.2, .18, .08), OURO, chanfro=.02); s.cone((0, 1.2, 0), .42, .26, .28, V2, 8, chao=False)
    s.bola((0, 1.72, .04), .4, PELE, torto=0); s.cone((0, 1.66, -.06), .47, .1, .72, V2, 8, gira=(-.2, 0, 0), chao=False); s.cone((0, 2.2, -.2), .2, 0, .5, V2, 6, gira=(-1.0, 0, 0), chao=False); s.cone((.3, 2.0, -.05), .06, .02, .6, '#e8503a', 4, gira=(-.5, 0, -.3), chao=False)
    for x in (-.155, .155): s.bola((x, 1.72, .36), .1, '#fffdf7', torto=0); s.bola((x * .94, 1.715, .425), .058, '#1a1631', torto=0); s.caixa((x * .9 + .02, 1.745, .475), (.025, .025, .02), '#fffdf7', chanfro=0); s.caixa((x, 1.86, .4), (.13, .035, .05), '#8a5a2c', gira=(0, 0, -.25 if x > 0 else .25), chanfro=0)
    s.cone((-.18, .85, -.38), .17, .2, .8, '#7a4a2a', 7, gira=(-.15, 0, .25), chao=False)
    for k in range(4): s.caixa((-.38 + .07 * k, 1.78, -.5 + .05 * (k % 2)), (.05, .34, .05), '#f4f0e0', '#e8503a', chanfro=0)
    m = s.malha(); m['o'][np.isin((m['c'][:, :3] * [65536, 256, 1]).sum(1), [int(h, 16) for h in ('fffdf7', '1a1631', '8a5a2c')])] = 0; return m  # olhos sem contorno: nesse tamanho ele vira uns óculos escuros
def arco_do_arqueiro():
    """Braços e arco, com o eixo no ombro; apontando para a frente."""
    s = Peca(155); V2, PELE = '#2c7340', '#f2c79a'; s.caixa((-.3, 0, .42), (.2, .2, .85), V2); s.bola((-.3, 0, .9), .13, PELE, torto=0); s.caixa((.3, 0, .2), (.2, .2, .5), V2); s.caixa((.08, 0, .42), (.5, .18, .18), V2); s.bola((-.14, 0, .44), .12, PELE, torto=0)
    for k in range(8): a = -1.15 + 2.3 * (k + .5) / 8; s.caixa((-.3, math.sin(a) * 1.05, .2 + math.cos(a) * .8), (.11, .36, .1), '#8a5630' if 1 < k < 6 else OURO, gira=(-a, 0, 0) if False else (-a * .8, 0, 0))
    for y in (-.48, .48): s.caixa((-.3, y, .5), (.025, .98, .025), '#f4f0e0', chanfro=0)
    s.caixa((-.28, 0, .85), (.04, .04, 1.1), '#7a4a2a', chanfro=0); s.cone((-.28, 0, 1.38), .08, 0, .24, '#cfd4e8', 4, gira=(math.pi / 2, 0, 0), chao=False); return s.malha()
def enxada():
    """Enxada com as mãos, com o eixo no ombro."""
    s = Peca(157); s.caixa((0, 0, .55), (.1, .1, 2.0), MAD); s.caixa((0, -.22, 1.5), (.52, .5, .09), '#9aa0b8', '#c9cee0', gira=(.35, 0, 0), chanfro=.02); s.caixa((-.26, .02, .25), (.17, .17, .55), CREME); s.caixa((.26, .02, .05), (.17, .17, .55), CREME)
    s.bola((-.12, 0, .52), .12, '#f2c79a', torto=0); s.bola((.12, 0, .3), .12, '#f2c79a', torto=0); return s.malha()
def obra():
    """Conserto da estrada: monte de terra, pedras, cavalete listrado e carrinho de mão."""
    s = Peca(159); s.bola((0, .1, 0), 1.3, '#8a5f38', '#a87546', .62, 1, .2); s.bola((1.1, 0, .5), .8, '#7a5230', '#96683e', .6, 1, .2)
    for k in range(5): s.bola((-1.5 + .4 * k, .15, 1.3 + .3 * (k % 2)), .26, PEDRA, torto=.2)
    for x in (-1.0, 1.0):
        for z in (-.3, .3): s.caixa((3 + x, .6, -1.5 + z), (.12, 1.35, .12), MAD2, gira=(z * .9, 0, 0))
    for k in range(5): s.caixa((2.0 + .5 * k, 1.15, -1.5), (.5, .34, .14), ('#e8503a', CREME)[k % 2], chanfro=0)
    return s.malha()


# a terra sombria
ROXO, ROXO2 = '#4a3f66', '#5f527f'
def arvore_morta(sem):
    s = Peca(110 + sem); r = s.r
    def ramo(p, d, c, g, n):
        q = p + d * c; e = Vector((0, 1, 0)).rotation_difference(d); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=5 if n else 4, radius1=g, radius2=g * .55, depth=c); bm.transform(Matrix.Translation(p) @ e.to_matrix().to_4x4() @ Matrix.Translation((0, c / 2, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')); s.poe(bm, '#2e2540', '#41355a', False)
        if n > 0:
            for k in range(3 if n > 1 else 2): a = r.uniform(0, TAU); ramo(q, (d + Vector((math.cos(a), r.uniform(-.1, .5), math.sin(a))) * .85).normalized(), c * r.uniform(.55, .8), g * .55, n - 1)
    ramo(Vector((0, -.3, 0)), Vector((r.uniform(-.15, .15), 1, r.uniform(-.15, .15))).normalized(), 4.2, .62, 3); return s.malha()
def espinho():
    s = Peca(113)
    for x, z, h, t in ((0, 0, 9, 2.6), (2.1, .8, 5.5, 1.9), (-1.7, 1.4, 4.2, 1.7), (.4, -2, 3.4, 1.5)): rocha(s, (x, h / 2 - .6, z), (t, h, t * .9), ROXO, ROXO2, h, bico=.82, chanfro=.05)
    return s.malha()
def cristal_sombrio():
    s = Peca(115); rocha(s, (0, .2, 0), (4, 1.6, 3.6), ROXO, ROXO2)
    for x, z, h, a in ((0, 0, 5.6, 0), (1, .4, 3.8, -.35), (-1, .3, 3.3, .4), (.2, -1, 2.8, .1)): s.cone((x, .2, z), .35, .62, h * .55, '#9a3ff0', 6, '#d79bff', gira=(.1, 0, a), chao=False); s.cone((x - math.sin(a) * h * .55, .2 + math.cos(a) * h * .55, z + .1 * h * .5), .62, .0, h * .45, '#c67bff', 6, '#f0d4ff', gira=(.1, 0, a), chao=False)
    return s.malha()
def portal_sombrio():
    s = Peca(117)
    for x in (-5, 5):
        rocha(s, (x, 4.4, 0), (2.6, 10, 2.6), ROXO, ROXO2, .3, bico=.15); s.cone((x, 9, 0), .9, 0, 4.2, '#2e2540', 5, gira=(0, 0, .5 if x > 0 else -.5), chao=False); s.cone((x * 1.55, 0, 2.4), .5, .7, 2.2, '#2e2540', 6); s.cone((x * 1.55, 2.1, 2.4), .62, 0, 1.7, '#62ff9a', 6, chao=False)
    rocha(s, (0, 9.6, 0), (12.5, 2.4, 2.4), ROXO, ROXO2, 0); s.bola((0, 10.4, 1.3), 1.5, '#d9d0e8', '#f4efff', 1.1, 1, .05); [s.bola((x, 10.5, 2.55), .42, '#7dff9f', torto=0) for x in (-.55, .55)]; return s.malha()
def tenda_inimiga():
    s = Peca(119); s.cone((0, 0, 0), 3.4, .15, 5.2, '#5a2b6e', 7, chao=True); s.caixa((0, 1.2, 2.5), (1.5, 2.4, .6), '#1f1830', gira=(-.5, 0, 0), chanfro=0); s.cone((0, 5, 0), .1, .07, 2.2, '#2e2540', 4, chao=False); s.caixa((.9, 6.5, 0), (1.7, 1.1, .1), '#a33cf0', chanfro=0)
    for a in (.5, 2.2, 4.2): s.cone((math.cos(a) * 4.4, 0, math.sin(a) * 4.4), .16, .1, 3.2, '#2e2540', 4); s.bola((math.cos(a) * 4.4, 3.4, math.sin(a) * 4.4), .42, '#d9d0e8', torto=.05)
    s.cone((4.6, .2, 2.6), .6, 0, 1.5, '#62ff9a', 6, chao=False); [s.bola((4.6 + math.cos(k * 1.26) * .8, .1, 2.6 + math.sin(k * 1.26) * .8), .3, ROXO) for k in range(5)]; return s.malha()


def todos():
    a, b = lampiao(); return dict(lampiao=a, lampiao_luz=b, banco=banco(), barris=barris(), barraca0=barraca('#d8483e', CREME, ('#e8503a', '#8fd04a', '#f2a23a')), barraca1=barraca('#3f7fc8', CREME, ('#b48cff', '#7fe3d4', '#ffd24a')), canteiro=canteiro(), sebe=sebe(), estandarte=estandarte(),
                                  ponte=ponte(), cerca=cerca(), feno=feno(), toco=toco(), cogumelos=cogumelos(), ruina=ruina(), acampamento=acampamento(), placa=placa(), pedrona=pedrona(),
                                  casa0=casinha('#c2533c', CREME, True), casa1=casinha('#3f74b8', '#e9e2d2', False), casa2=casinha('#c08a3a', '#f0dcb4', True), moinho=moinho(), vigia=vigia(),
                                  lp0=longe_pinheiro('#2f8f55', '#237a4b'), lp1=longe_pinheiro('#3a9a4c', '#2c8040'), lc0=longe_copa('#6cc24a', '#4b9f3c'), lc1=longe_copa('#a8c83c', '#7da534'), lc2=longe_copa('#f0a23a', '#cf7c28'),
                                  **{f'{v}{t}': casa_vila(*c, t) for v, c in VILAS.items() for t in range(3)}, mont0=montanha(0, 0), mont1=montanha(1, 1), mont2=montanha(2, 2), mont3=montanha(3, 3), tufao=arbusto_alto(), flor0=flores('#ffd24a', '#ffffff'), flor1=flores('#ff7aa8', '#ffd0e0'), flor2=flores('#8aa8ff', '#ffffff'),
                                  castelo0=castelinho('#cfc6d8', '#c2453c'), castelo1=castelinho('#d9d4c4', '#3f8a5a'), porta_muro=porta_muro(), vao_muro=porta_muro(True), **{f.__name__: f() for f in (trigo, couve, milho, lavanda, abobora, espantalho, mina, vagonete, carvao, oficina, macieira, cesto, escada_pomar, colmeia, lenha, toras, alvo, arcos_suporte, galinha)}, minerio0=caixa_minerio('#b45cff', '#d28cff'), minerio1=caixa_minerio('#4fd0c8', '#8ceade'), **{f'entrada_{v}': entrada(c[0], '#ffd24a') for v, c in VILAS.items()}, arqueiro=arqueiro(), arco_do_arqueiro=arco_do_arqueiro(), enxada=enxada(), obra=obra(), farol=farol(), fonte=fonte(), estatua=estatua(), vaso=vaso(), arco=arco(), carrinho=carrinho(), varal=varal(), mesa=mesa(), ovelha=ovelha(), ovelha_preta=ovelha(1), cervo=cervo(), barco=barco(), ossada=ossada(), morta0=arvore_morta(0), morta1=arvore_morta(1), espinho=espinho(), cristal=cristal_sombrio(), portal=portal_sombrio(), tenda=tenda_inimiga())


if __name__ == '__main__':
    for k, m in todos().items(): print(k, len(m['p']), 'pontos', len(m['t']), 'triângulos', m['p'].min(0).round(1), m['p'].max(0).round(1))
