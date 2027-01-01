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
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); a, b = rgb(cor), rgb(cor2 or clara(cor))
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


def todos():
    a, b = lampiao(); return dict(lampiao=a, lampiao_luz=b, banco=banco(), barris=barris(), barraca0=barraca('#d8483e', CREME, ('#e8503a', '#8fd04a', '#f2a23a')), barraca1=barraca('#3f7fc8', CREME, ('#b48cff', '#7fe3d4', '#ffd24a')), canteiro=canteiro(), sebe=sebe(), estandarte=estandarte(),
                                  ponte=ponte(), cerca=cerca(), feno=feno(), toco=toco(), cogumelos=cogumelos(), ruina=ruina(), acampamento=acampamento(), placa=placa(), pedrona=pedrona(),
                                  casa0=casinha('#c2533c', CREME, True), casa1=casinha('#3f74b8', '#e9e2d2', False), casa2=casinha('#c08a3a', '#f0dcb4', True), moinho=moinho(), vigia=vigia(),
                                  lp0=longe_pinheiro('#2f8f55', '#237a4b'), lp1=longe_pinheiro('#3a9a4c', '#2c8040'), lc0=longe_copa('#6cc24a', '#4b9f3c'), lc1=longe_copa('#a8c83c', '#7da534'), lc2=longe_copa('#f0a23a', '#cf7c28'))


if __name__ == '__main__':
    for k, m in todos().items(): print(k, len(m['p']), 'pontos', len(m['t']), 'triângulos', m['p'].min(0).round(1), m['p'].max(0).round(1))
