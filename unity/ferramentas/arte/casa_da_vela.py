"""A casa do Aprendiz de Vela e o cantinho de estudo na frente dela: casa com telhado de chapéu de mago, torre em forma de vela,
mesa de escrever, estante, caldeirão, tapete de magia, mesinha de livros para o cochilo e cordões de velas.

Quem usa é o mapa.py. Medidas em metros do jogo; +z é a frente (para a torre) e o meio da casa é (0, 0, 0). As posições casam com Codigo/CantoDoAprendiz.cs.
"""
import math
import numpy as np
import bpy, bmesh
from mathutils import Matrix, Euler
from objetos_do_mapa import Peca, TAU, MAD, MAD2, OURO, LUZ, FERRO, rgb
from torre_do_muro import torno, obj, tira, pinta, prisma, arco, setor
ROXO, ROXO2, ROXO3, CAL, CERA, CERA2 = '#6d43d8', '#5a34bd', '#8a63ee', '#ead6b6', '#f0e0bd', '#dcc491'
LIVROS = ('#c8434f', '#3a6fd8', '#3f9a5a', '#e0a030', '#8a4fd0', '#2a9aa8', '#d8683a')
CHAMAS = []  # (x, y, z, tamanho) de cada vela acesa


def fino(m):
    """Linhas de texto sem contorno: tão finas que ele as deixaria pretas."""
    m['o'][np.isin((m['c'][:, :3].astype(int) * [65536, 256, 1]).sum(1), [0xa08a78, 0x8a7466, 0x7a6a8a])] = 0; return m


class Lugar:
    """Escreve numa peça em outro lugar e virado: tudo o que é posto entre com e fim sai deslocado."""
    def __init__(s, peca, x, y, z, g=0.0, inclina=0.0, e=1.0): s.p = peca; s.m = Matrix.Translation((x, y, z)) @ Euler((0, g, inclina)).to_matrix().to_4x4() @ Matrix.Scale(e, 4)
    def __enter__(s): s.n = len(s.p.tri); s.c = len(CHAMAS); return s.p
    def __exit__(s, *a):
        f = lambda v: tuple(s.m @ __import__('mathutils').Vector(v)); s.p.tri[s.n:] = [[f(v) for v in t] for t in s.p.tri[s.n:]]; CHAMAS[s.c:] = [(*f(c[:3]), c[3]) for c in CHAMAS[s.c:]]


def vela(s, x, z, h, r=.11, y=0.0, prato=False):
    """Uma vela acesa com cera escorrida; a chama vai para a lista das luzes."""
    if prato: s.cone((x, y, z), r * 2.1, r * 2.4, .06, OURO, 9, '#ffd873', chao=False); y += .05
    s.cone((x, y, z), r * 1.08, r, h, CERA, 8, '#fff8e6', chao=False); n = s.r.randint(2, 4)
    for k in range(n): a = s.r.uniform(0, TAU); q = s.r.uniform(.25, .6) * h; s.cone((x + math.cos(a) * r * .88, y + h - q, z + math.sin(a) * r * .88), r * .34, r * .22, q, CERA2, 5, chao=False)
    s.cone((x, y + h, z), .018, .015, .07, '#3a2a2a', 4, chao=False); CHAMAS.append((x, y + h + .05, z, r * 2.3))
def poca(s, x, z, r): s.cone((x, 0, z), r, r * .8, .05, CERA2, 11, CERA)
def livro(s, c, t, cor, g=0.0):
    """Livro deitado: capa, folhas e lombada com filetes."""
    x, y, z = c; w, h, d = t
    with Lugar(s, x, y, z, g): s.caixa((0, h / 2, 0), (w, h, d), cor, chanfro=.02); s.caixa((.035 * w + .01, h / 2, 0), (w * .97, h * .66, d * .93 + .02), '#f6ead0', '#fff7e2', chanfro=0); s.caixa((0, h - .015, 0), (w * 1.02, .035, d * 1.02), cor, chanfro=0); [s.caixa((-w / 2 + .005, h / 2, q * d), (.03, h * 1.02, .05), OURO, chanfro=0) for q in (-.3, .3)]
def pilha(s, x, z, n, w=.95, y=0.0, sem=0):
    for k in range(n): h = s.r.uniform(.16, .28); livro(s, (x + s.r.uniform(-.06, .06), y, z + s.r.uniform(-.06, .06)), (w * s.r.uniform(.8, 1.05), h, w * .74 * s.r.uniform(.85, 1.05)), LIVROS[(k * 3 + sem) % 7], s.r.uniform(-.5, .5) + (math.pi if k % 2 else 0)); y += h
    return y
def aberto(s, x, y, z, w, d, g=0.0, capa='#8a3040'):
    """Livro aberto, com as folhas fazendo barriga."""
    with Lugar(s, x, y, z, g):
        s.caixa((0, .025, 0), (w * 1.06, .05, d * 1.08), capa, chanfro=0)
        for l in (-1, 1):
            for q, (x0, x1, h0, h1) in enumerate(((0, .2, .05, .15), (.2, .45, .15, .15), (.45, 1, .15, .07))): s.poe(prisma([(l * x0 * w / 2, .04), (l * x1 * w / 2, .04), (l * x1 * w / 2, h1 * 1.1), (l * x0 * w / 2, h0 * 1.1)], -d / 2, d / 2), '#f0e2c2', '#fff8e4', chao=False)
            for k in range(5): s.caixa((l * w * .27, .175 + 0 * k, -d * .33 + k * d * .15), (w * (.3 if k % 3 else .22), .012, .03), '#a08a78', chanfro=0)
def estrela(r, x, y, k2=.45, n=5): return [(x + (r if k % 2 == 0 else r * k2) * math.sin(k * math.pi / n), y + (r if k % 2 == 0 else r * k2) * math.cos(k * math.pi / n)) for k in range(2 * n)]
def gira8(bm): bm.transform(Matrix.Rotation(math.pi / 8, 4, 'Y')); return bm
def no8(k, r): a = k * TAU / 8; return math.sin(a) * r, math.cos(a) * r, a


def casa():
    """Devolve (fora com contorno, dentro na luz morna, aceso)."""
    s, D, g = Peca(21), Peca(22), Peca(23); c8 = math.cos(math.pi / 8); Ro = 3.05 / c8
    # base de pedra e degraus
    s.poe(gira8(torno([(0, 3.95), (.42, 3.8), (.5, 3.62)], 8)), '#7f86a8', '#8a90b2')
    for k in range(22): a = (k + .5) * TAU / 22; x, z = math.sin(a) * 3.72, math.cos(a) * 3.72; s.caixa((x * .985, .22, z * .985), (.8, .34, .3), ('#9aa0c0', '#7f86a8', '#a8aecb')[k % 3], gira=(0, a, 0), chanfro=.06) if abs(x) > 1.3 or z < 0 else None
    for k, (w, z) in enumerate(((3.0, 4.35), (2.5, 3.9))): s.caixa((0, .13 + .16 * k, z), (w, .26 + .1 * k, .9), '#7b82a4', '#8087a8', chanfro=.05)
    # andar de baixo: oco, com a porta em arco aberta para a sala de livros
    bm = tira(obj(gira8(torno([(.45, Ro), (4.15, Ro * 1.02)], 8))), gira8(torno([(.5, Ro - .32), (4.0, Ro - .32)], 8)), prisma(arco(1.05, .5, 2.15), 1.5, 4)); ap = lambda f: max(abs(f.calc_center_median().dot(__import__('mathutils').Vector((no8(k, 1)[0], 0, no8(k, 1)[1])))) for k in range(8))
    fb = bm.copy(); den = lambda f: ap(f) < 2.76 and .48 < f.calc_center_median().y < 4.02; bmesh.ops.delete(bm, geom=[f for f in bm.faces if den(f)], context='FACES'); bmesh.ops.delete(fb, geom=[f for f in fb.faces if not den(f)], context='FACES')
    pinta(s, bm, lambda c, n: CAL if abs(n.y) < .9 and ap2(c) > 3 else '#d8c19c'); pinta(D, fb, lambda c, n: '#8a5a3c' if n.y > .5 else '#5a3a3a' if n.y < -.5 else '#9a6a5a')
    # sala: estantes cheias nas paredes do fundo, tapete, lareira de velas
    for k in (2, 3, 4, 5, 6):
        x, z, a = no8(k, 2.45)
        with Lugar(D, x, .5, z, a + math.pi):
            D.caixa((0, 1.6, -.12), (2.0, 3.2, .1), '#5a3424', chanfro=0); [D.caixa((q, 1.6, .05), (.1, 3.2, .42), '#8a5434', chanfro=0) for q in (-1.0, 1.0)]
            for p in range(5):
                D.caixa((0, .08 + p * .72, .05), (2.0, .08, .44), '#a0643c', '#c58a58', chanfro=0); q = -.9
                while q < .82 and p < 4: w = D.r.uniform(.1, .2); h = D.r.uniform(.42, .58); D.caixa((q + w / 2, .12 + p * .72 + h / 2, .06), (w * .92, h, .3), D.r.choice(LIVROS), gira=(0, 0, D.r.choice((0, 0, 0, .12))), chanfro=0); q += w + (.2 if D.r.random() < .08 else .01)
    D.cone((0, .5, .6), 1.25, 1.25, .04, '#5a34bd', 20, '#6d43d8', chao=False); D.cone((0, .5, .6), 1.0, 1.0, .055, OURO, 20, '#ffd873', chao=False); D.cone((0, .5, .6), .9, .9, .07, '#5a34bd', 20, '#6d43d8', chao=False)
    D.cone((0, .5, -.5), .5, .34, .2, MAD2, 8, chao=False); D.cone((0, .6, -.5), .13, .13, .7, MAD2, 8, chao=False); D.cone((0, 1.25, -.5), .75, .75, .1, '#a0643c', 12, '#c58a58', chao=False); aberto(D, 0, 1.35, -.45, .9, .6, 0)
    for x in (-.55, .55): D.cone((x, 1.35, -.6), .07, .06, .4, CERA, 6, chao=False); g.cone((x, 1.77, -.6), .07, 0, .24, LUZ, 6, '#fff4c4', chao=False)
    # madeiras da casa
    for k in range(8):
        x, z, a = no8(k + .5, 3.28); s.caixa((x, 2.3, z), (.34, 3.7, .34), '#7a4a30', '#a56c46', gira=(0, a, 0))
        x, z, a = no8(k, 3.08)
        if k: 
            with Lugar(s, x, 0, z, a):
                s.caixa((0, .72, .02), (2.3, .2, .14), '#7a4a30', chanfro=.03); s.caixa((0, 3.95, .02), (2.5, .26, .2), '#7a4a30', chanfro=.03)
                if k in (1, 7, 3, 5):  # janelas de vidrinho com jardineira
                    with Lugar(s, 0, 2.3, 0): s.poe(prisma(arco(.62, -.75, .2), .0, .16), '#7a4a30', '#a56c46', chao=False); [s.caixa((l * .88, -.12, .1), (.42, 1.25, .08), ROXO2, ROXO3, gira=(0, l * -.25, 0)) for l in (-1, 1)]; s.caixa((0, -.95, .28), (1.5, .3, .42), '#a0643c'); [s.bola((-.55 + .22 * q, -.72 + .05 * (q % 2), .3), .15, ('#ff7fa8', '#ffd35a', '#5fc24a', '#f4f0ff')[q % 4]) for q in range(6)]
                    with Lugar(g, x, 2.3, z, a): g.poe(prisma(arco(.48, -.62, .2), .1, .18), LUZ, chao=False)
                    with Lugar(s, 0, 2.3, 0): s.caixa((0, -.1, .2), (.05, 1.3, .05), '#7a4a30', chanfro=0); s.caixa((0, -.05, .2), (.95, .05, .05), '#7a4a30', chanfro=0)
                else: [s.caixa((l * .55, 2.4, .02), (.18, 3.0, .12), '#7a4a30', gira=(0, 0, l * .5), chanfro=.03) for l in (-1, 1)]
    # porta: arco de madeira grossa e duas folhas abertas
    for k in range(9): a = math.pi * (k + .5) / 9; s.caixa((-math.cos(a) * 1.22, 2.15 + math.sin(a) * 1.22, 3.12), (.34, .46, .42), ('#8a5434', '#a0643c')[k % 2], gira=(0, 0, math.pi / 2 - a))
    for l in (-1, 1):
        s.caixa((l * 1.22, 1.33, 3.12), (.34, 1.66, .42), '#8a5434')
        with Lugar(s, l * 1.12, .5, 3.28, l * 1.9): s.poe(prisma([(0, 0), (-l * 1.0, 0), (-l * 1.0, 2.66), (-l * .6, 2.5), (-l * .25, 2.1), (0, 1.66)][::1], -.06, .06), ROXO2, ROXO3, chao=False); s.poe(prisma(estrela(.28, -l * .55, 1.35), .05, .1), OURO, chao=False)
    # telhadinho da porta: um livrão aberto de cabeça para baixo, em cima de duas pilhas de livros
    for l in (-1, 1):
        pilha(s, l * 1.85, 4.15, 14, .72, .26, 2 + l)
        with Lugar(s, 0, 4.25, 3.95, 0, l * -.5): s.caixa((l * 1.3, 0, 0), (2.7, .16, 2.1), '#c8434f', '#e0606a', chanfro=.05); s.caixa((l * 1.22, -.16, 0), (2.4, .22, 1.9), '#f0e2c2', chanfro=0); s.caixa((l * 2.45, .05, 0), (.14, .14, 2.14), OURO, chanfro=.03); s.poe(prisma(estrela(.34, 0, 0), .0, .08), OURO, chao=False) if False else None
    s.cone((0, 4.33, 2.88), .17, .17, 2.14, '#a83444', 8, gira=(math.pi / 2, 0, 0), chao=False)
    # andar de cima, mais largo, com janelas redondas
    s.poe(gira8(torno([(4.05, 3.75), (4.3, 3.8)], 8)), '#7a4a30', '#a56c46', chao=False); s.poe(gira8(torno([(4.3, 3.62), (6.35, 3.5)], 8)), CAL, chao=False)
    for k in range(8):
        x, z, a = no8(k + .5, 3.56); s.caixa((x, 5.3, z), (.32, 2.1, .32), '#7a4a30', gira=(0, a, 0)); x, z, a = no8(k + .5, 3.5); s.caixa((x, 3.75, z), (.26, .8, .26), '#7a4a30', gira=(.5, a, 0))
        x, z, a = no8(k, 3.34)
        with Lugar(s, x, 5.3, z, a): [s.caixa((math.cos(q) * .66, math.sin(q) * .66, 0), (.24, .36, .2), ('#8a5434', '#a0643c')[j % 2], gira=(0, 0, q)) for j, q in enumerate(np.arange(10) / 10 * TAU)]; s.caixa((0, 0, .03), (.06, 1.2, .06), '#7a4a30', chanfro=0); s.caixa((0, 0, .03), (1.2, .06, .06), '#7a4a30', chanfro=0)
        with Lugar(g, x, 5.3, z, a): g.cone((0, 0, -.08), .58, .58, .08, LUZ, 14, gira=(math.pi / 2, 0, 0), chao=False)
    # telhado: chapéu de mago, com aba ondulada, cinto de fivela e a ponta caída
    AN = [(6.05, 5.15, 0, 0, '#4a2a9e'), (6.22, 5.3, 0, 0, ROXO3), (6.55, 4.1, 0, 0, ROXO), (6.95, 3.45, 0, 0, OURO), (7.5, 3.25, .02, 0, ROXO), (8.7, 2.55, .1, 0, ROXO2), (9.8, 1.95, .35, .05, ROXO), (10.9, 1.35, .85, .1, ROXO2), (11.9, .82, 1.65, .2, ROXO), (12.45, .4, 2.55, .3, ROXO2), (12.3, .1, 3.3, .35, ROXO2)]
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); n = 26; A = []
    for j, (y, r, ox, oz, _) in enumerate(AN): w = .22 if j < 2 else .12 if j == 2 else 0; A.append([bm.verts.new((ox + math.sin(q) * r * (1 + .03 * math.sin(3 * q + j)), y + w * math.sin(q * 4 + .6) + (max(0, j - 5) * -.14 * math.sin(q) * r), oz + math.cos(q) * r)) for q in np.arange(n) / n * TAU])
    cor = {}
    for j, (p, q) in enumerate(zip(A, A[1:])):
        for k in range(n): cor[bm.faces.new((p[k], p[(k + 1) % n], q[(k + 1) % n], q[k]))] = AN[j][4] if j != 3 else OURO
    cor[bm.faces.new(A[0][::-1])] = '#3a2080'; cor[bm.faces.new(A[-1])] = ROXO2; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    nomes = sorted(set(cor.values()))
    for f, v in cor.items(): f[lay] = nomes.index(v)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update()
    for f in bm.faces: s.tri.append([tuple(v.co) for v in f.verts]); s.cor.append(rgb(nomes[f[lay]]))
    bm.free()
    for a, y, r, t in ((0, 7.2, 3.48, .72),): x, z = math.sin(a) * r, math.cos(a) * r; [s.caixa((x + u, y + v, z), tt, '#ffd873', chanfro=.03) for u, v, tt in ((0, .36, (1.1, .16, .2)), (0, -.36, (1.1, .16, .2)), (-.48, 0, (.16, .8, .2)), (.48, 0, (.16, .8, .2)))]
    for a, y, t in ((.5, 8.3, .42), (-.55, 8.9, .34), (1.5, 8.2, .36), (2.4, 8.6, .4), (3.5, 8.1, .36), (4.4, 8.5, .42), (-.05, 9.6, .3), (1.1, 9.7, .24), (5.1, 9.9, .24)):  # estrelas coladas no telhado
        i = next(i for i in range(len(AN) - 1) if AN[i][0] <= y < AN[i + 1][0]); k = (y - AN[i][0]) / (AN[i + 1][0] - AN[i][0]); r, ox, oz = (AN[i][q] + (AN[i + 1][q] - AN[i][q]) * k for q in (1, 2, 3))
        with Lugar(s, ox + math.sin(a) * (r + .02), y, oz + math.cos(a) * (r + .02), a): b = prisma(estrela(t, 0, 0), -.06, .07); b.transform(Matrix.Rotation(-.5, 4, 'X')); s.poe(b, '#ffd24a', '#ffe48a', chao=False)
    s.bola((3.42, 12.0, .36), .3, OURO, '#ffe48a', torto=0); s.cone((3.42, 11.2, .36), .03, .03, .6, FERRO, 4, chao=False); g.bola((3.42, 11.05, .36), .26, LUZ, '#fff4c4', torto=0)
    # remendo costurado
    with Lugar(s, 2.5, 8.35, 1.55, 1.0): b = prisma([(-.45, -.4), (.45, -.45), (.42, .42), (-.4, .38)], -.02, .08); b.transform(Matrix.Rotation(-.52, 4, 'X')); s.poe(b, '#c8434f', '#e0606a', chao=False)
    # torre em forma de vela, num castiçal de ouro
    x, z = -4.35, -.9; s.cone((x, 0, z), 1.95, 2.15, .3, '#c9962e', 16, OURO); s.cone((x, .28, z), 2.2, 2.1, .16, OURO, 16, '#ffd873', chao=False)
    for k in range(7): a = -.9 + k * .3; s.caixa((x - 2.1 - math.cos(a) * .75, .6 + math.sin(a) * .6 + .1, z), (.24, .36, .26), OURO, gira=(0, 0, -a * 1.1 + math.pi / 2 * 0), chanfro=.04)
    s.poe(torno([(.4, 1.5), (.9, 1.36), (2, 1.3), (8.3, 1.2), (8.75, 1.08), (8.6, .8), (8.45, .2)], 18).__class__ and (lambda b: (b.transform(Matrix.Translation((x, 0, z))), b)[1])(torno([(.4, 1.5), (.9, 1.36), (2, 1.3), (8.3, 1.2), (8.75, 1.08), (8.55, .7), (8.45, .2)], 18)), CERA, '#fff8e6', chao=False)
    for k, (q, r) in enumerate(((3.2, .3), (1.6, .24), (4.3, .34), (2.2, .26), (5.2, .3), (1.2, .22), (3.6, .28), (2.6, .32), (1.9, .25))): a = k * TAU / 9 + .2; X, Z = x + math.cos(a) * 1.17, z + math.sin(a) * 1.17; s.cone((X, 8.55 - q, Z), r, r * .6, q, CERA2, 7, '#fff8e6', chao=False); s.bola((X, 8.55 - q, Z), r * 1.05, CERA2, torto=0)
    for k in range(7): a = k * TAU / 7; s.bola((x + math.cos(a) * 1.35, .5, z + math.sin(a) * 1.35), .42, CERA2, '#fff8e6', achata=.45, torto=.1)
    for a, y in ((.1, 2.6), (.5, 5.4), (-1.1, 4.2)):
        X, Z = x + math.sin(a) * 1.22, z + math.cos(a) * 1.22
        with Lugar(s, X, y, Z, a): s.poe(prisma(arco(.42, -.5, .2), -.08, .14), '#8a5434', '#a56c46', chao=False); s.caixa((0, -.58, .14), (1.05, .14, .32), '#a0643c')
        with Lugar(g, X, y, Z, a): g.poe(prisma(arco(.3, -.4, .2), .08, .16), LUZ, chao=False)
        with Lugar(s, X, y, Z, a): s.caixa((0, -.05, .17), (.05, .9, .04), '#8a5434', chanfro=0); s.caixa((0, 0, .17), (.6, .05, .04), '#8a5434', chanfro=0)
    s.cone((x, 8.4, z), .09, .07, .75, '#3a2a2a', 6, chao=False)
    for k in range(5): s.caixa((x + 1.35, 1.2 + k * .0, z), (.1, .1, .1), MAD2) if False else None
    # chaminé torta do outro lado
    for k in range(9): s.caixa((2.75 + .07 * math.sin(k * 1.3) + k * .02, 6.5 + k * .42, -1.9), (.95 - .02 * k, .4, .95 - .02 * k), ('#9aa0c0', '#7f86a8', '#8d93b4')[k % 3], gira=(0, k * .12, .02 * k), chanfro=.08)
    s.caixa((2.93, 10.35, -1.9), (1.2, .24, 1.2), '#7f86a8', '#b4b9d4', gira=(0, .9, 0)); s.cone((2.93, 10.45, -1.9), .34, .28, .6, '#c8683a', 8, chao=False)
    # placa de livro pendurada
    s.caixa((2.75, 3.45, 3.3), (.12, .12, 1.7), FERRO, chanfro=0); [s.caixa((2.75, 3.2, 3.4 + q), (.03, .45, .03), FERRO, chanfro=0) for q in (-.35, .35)]
    with Lugar(s, 2.75, 2.55, 3.4, math.pi / 2): s.caixa((0, 0, 0), (1.25, .95, .1), '#8a3040', '#c8434f'); [s.caixa((l * .29, .0, 0), (.52, .78, .15), '#fff4dc', gira=(0, l * .12, 0), chanfro=.02) for l in (-1, 1)]; s.poe(prisma([(.07 * math.cos(q) * (1 + .0), .14 + .17 * math.sin(q)) for q in np.arange(8) / 8 * TAU], -.11, .11), '#ffa53a', chao=False); s.caixa((0, -.16, 0), (.16, .36, .2), '#8a63ee', chanfro=0)
    return s, D, g
def ap2(c): return max(c.x * no8(k, 1)[0] + c.z * no8(k, 1)[1] for k in range(8))


def canto():
    """Os móveis parados do cantinho de estudo."""
    s = Peca(31)
    # lajes soltas no chão, do degrau até a rua
    for k in range(34):
        x, z = s.r.uniform(-7.2, 7.4), s.r.uniform(4.9, 9.8)
        if math.hypot(x, z - 6.4) > 2.7 and not (-6.6 < x < -2.6 and 3.8 < z < 7.2) and math.hypot(x - 4.5, z - 5.7) > 1.9 and math.hypot(x + 6.7, z - 8.2) > 1.7: s.cone((x, 0, z), s.r.uniform(.3, .55), s.r.uniform(.28, .5), .06, '#7a7090', s.r.choice((5, 6, 7)), '#8d839f', gira=(0, s.r.uniform(0, 6), 0))
    # tapete de magia: roda de runas
    for r, h, c, c2 in ((2.45, .05, '#3d2280', '#4a2a9e'), (2.3, .07, '#c9962e', OURO), (2.12, .085, '#4a2a9e', '#5a34bd')): s.cone((0, 0, 6.4), r, r * .99, h, c, 30, c2)
    def no_chao(pts, h0, h1, cor): b = prisma(pts, -h1, -h0); b.transform(Matrix.Translation((0, 0, 6.4)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); s.poe(b, cor, cor, chao=False)
    no_chao(estrela(1.75, 0, 0, .5, 8), .08, .1, '#8a63ee'); no_chao(estrela(1.2, 0, 0, .55, 8), .09, .115, '#ffd24a'); no_chao([(math.sin(q) * .55, math.cos(q) * .55) for q in np.arange(16) / 16 * TAU], .1, .13, '#5a34bd')
    for k in range(12): a = (k + .5) * TAU / 12; no_chao(estrela(.13, math.sin(a) * 1.92, math.cos(a) * 1.92, .4, 4), .08, .105, '#ffd873')
    for k in range(8): a = (k + .5) * TAU / 8; x, z = math.sin(a) * 2.62, 6.4 + math.cos(a) * 2.62; poca(s, x, z, .26); vela(s, x, z, s.r.uniform(.35, .75), .12)
    # mesa de escrever, com pano roxo, livro aberto, tinteiro, bola de cristal e o pergaminho comprido caindo até o chão
    with Lugar(s, -4.6, 0, 5.7):
        s.caixa((0, .98, 0), (3.1, .16, 1.45), '#a0643c', '#c98d58'); [s.caixa((l * 1.3, .47, 0), (.3, .94, 1.15), '#8a5434') for l in (-1, 1)]; s.caixa((0, .78, .55), (2.4, .28, .12), '#8a5434'); [s.bola((l * .5, .78, .64), .07, OURO, torto=0) for l in (-1, 1)]; [s.cone((l * 1.3, 0, q * .5), .2, .12, .16, OURO, 7) for l in (-1, 1) for q in (-1, 1)]
        s.caixa((0, 1.07, -.1), (1.15, .02, 1.66), '#5a34bd', '#6d43d8', chanfro=0)
        y = pilha(s, -1.12, .12, 5, .78, 1.06, 1); vela(s, -1.1, .1, .42, .11, y, True); vela(s, 1.22, .38, .62, .13, 1.06, True); vela(s, 1.0, .5, .36, .1, 1.06); vela(s, 1.4, .12, .28, .09, 1.06)
        s.cone((.82, 1.06, -.22), .17, .13, .2, '#2a2440', 8, '#4a3f7a', chao=False); s.cone((.82, 1.25, -.22), .09, .11, .06, OURO, 8, '#1a1030', chao=False)
        s.cone((-.62, 1.06, .42), .2, .14, .12, OURO, 9, chao=False); s.bola((-.62, 1.38, .42), .25, '#7fd8ff', '#d4f4ff', n=2, torto=0)
        s.caixa((.28, 1.07, .58), (.62, .025, .42), '#f6e8c4', '#fff6dc', chanfro=0); s.caixa((.28, .55, .79), (.62, 1.05, .03), '#f6e8c4', chanfro=0); s.caixa((.28, .03, 1.15), (.62, .03, .7), '#f6e8c4', '#fff6dc', chanfro=0); s.cone((-.03, .12, 1.55), .12, .12, .62, '#eedcae', 9, gira=(0, 0, -math.pi / 2), chao=False)
        for k in range(6): s.caixa((.28 + .03 * (k % 2), .95 - k * .15, .812), (.44 - .08 * (k % 3), .03, .01), '#8a7466', chanfro=0)
        for k in range(3): s.caixa((.28, .05, .95 + k * .15), (.42, .012, .03), '#8a7466', chanfro=0)
        s.caixa((0, .13, -1.25), (1.1, .26, .9), '#8a5434', '#b57c4c')  # banquinho para alcançar
    # estante torta cheia de livros
    with Lugar(s, -6.5, 0, 2.95, .62, .03):
        s.caixa((0, 1.9, -.28), (2.5, 3.7, .1), '#6b4226'); [s.caixa((l * 1.25, 1.9, 0), (.16, 3.9, .7), '#8a5434') for l in (-1, 1)]; s.poe(prisma([(-1.6, 3.8), (1.6, 3.8), (1.35, 4.15), (0, 4.75), (-1.35, 4.15)], -.5, .5), ROXO2, ROXO3, chao=False); s.poe(prisma(estrela(.26, 0, 4.25), .48, .56), OURO, chao=False)
        for p in range(5):
            s.caixa((0, .2 + p * .78, 0), (2.5, .1, .66), '#8a5434', '#b57c4c', chanfro=.02); q = -1.12
            while q < 1.0 and p < 4:
                if p == 2 and -.3 < q < .2: s.bola((q + .28, .55 + p * .78, .05), .24, '#8ce0c8', '#d8fff0', torto=0); q += .6; continue
                w = s.r.uniform(.13, .24); h = s.r.uniform(.44, .62); s.caixa((q + w / 2, .25 + p * .78 + h / 2, .04), (w * .94, h, .46), s.r.choice(LIVROS), gira=(0, 0, s.r.choice((0, 0, 0, .1, -.1))), chanfro=.015); q += w + .012
        vela(s, -.9, .1, .35, .09, 2.58 + .78 * 0 + .0 * 1) if False else None
    for x, z, n, k in ((-7.3, 4.9, 6, 2), (-7.0, 5.9, 3, 4), (-2.5, 3.75, 4, 0), (-5.4, 9.3, 3, 5), (2.45, 3.75, 5, 3), (-3.1, 8.9, 2, 1)):
        y = pilha(s, x, z, n, .95, 0, k); vela(s, x, z, s.r.uniform(.25, .5), .11, y) if n > 2 else aberto(s, x, y, z, .95, .7, .5)
    # mesinha do cochilo: três livrões, um aberto por cima, almofadas
    y = 0
    for k, (w, h) in enumerate(((1.95, .3), (1.8, .26), (1.68, .22))): livro(s, (-6.7, y, 8.55), (w, h, 1.35 - .05 * k), ('#3a6fd8', '#c8434f', '#3f9a5a')[k], (.06, -.1, .05)[k]); y += h
    aberto(s, -6.7, y, 8.45, 1.5, 1.0, .04, '#8a4fd0'); vela(s, -7.45, 8.95, .16, .12, y); poca(s, -7.9, 7.7, .3); vela(s, -7.9, 7.7, .5, .13); vela(s, -8.05, 7.95, .28, .1)
    s.bola((-6.7, .14, 7.35), .78, '#c8434f', '#e0606a', achata=.34, n=2, torto=.03); s.bola((-6.0, .2, 7.0), .42, OURO, '#ffd873', achata=.55, n=2, torto=.03)
    # caldeirão com fogo, banquinho, mesa de poções e varal de ervas
    with Lugar(s, 4.5, 0, 5.75):
        for k in range(9): a = k * TAU / 9; s.bola((math.cos(a) * 1.25, .1, math.sin(a) * 1.25), .24, '#8d93b4', '#b4b9d4', achata=.75)
        for k in range(5): a = k * TAU / 5 + .3; s.cone((math.cos(a) * .9, .1, math.sin(a) * .9), .11, .1, 1.0, '#7a4a2a', 6, gira=(-math.sin(a) * 1.35, 0, math.cos(a) * 1.35), chao=False)
        b = torno([(.42, .55), (.5, .85), (.75, 1.12), (1.05, 1.16), (1.3, 1.0), (1.42, .96), (1.46, 1.12), (1.58, 1.12), (1.58, .94), (1.3, .9)], 18); s.poe(b, '#39344f', '#625b85', chao=False)
        for k in range(3): a = k * TAU / 3 + .5; s.cone((math.cos(a) * .85, 0, math.sin(a) * .85), .08, .14, .6, '#39344f', 6)
        for l in (-1, 1): [s.caixa((l * (1.16 + .2 * math.sin(q)), 1.05 - .24 * math.cos(q) + .1, 0), (.09, .16, .16), OURO, gira=(0, 0, l * (math.pi / 2 - q) * 1), chanfro=.02) for q in np.linspace(.2, math.pi - .2, 5)]
        s.caixa((0, .28, -1.75), (1.15, .56, .95), '#8a5434', '#b57c4c'); s.caixa((0, .12, -2.45), (1.0, .24, .5), '#8a5434', '#b57c4c')
    with Lugar(s, 7.0, 0, 4.2, -.75):
        s.caixa((0, 1.1, 0), (2.5, .14, 1.0), '#a0643c', '#c98d58'); [s.caixa((l * 1.05, .52, q * .36), (.16, 1.04, .16), '#8a5434') for l in (-1, 1) for q in (-1, 1)]; s.caixa((0, .42, 0), (2.2, .1, .8), '#8a5434', '#b57c4c')
        for k, (x, z, c, c2, t) in enumerate(((-.95, .1, '#ff5f8a', '#ffb0c8', 1.1), (-.5, -.15, '#5fe08a', '#c0ffd4', .9), (-.08, .18, '#5ab4ff', '#c4e6ff', 1.2), (.4, -.1, '#ffb03a', '#ffe2a0', 1), (.85, .15, '#b45cff', '#e2c0ff', 1.15))): s.cone((x, 1.17, z), .13 * t, .2 * t, .14 * t, c, 8, chao=False); s.cone((x, 1.17 + .14 * t, z), .2 * t, .07 * t, .2 * t, c, 8, chao=False); s.cone((x, 1.17 + .34 * t, z), .065 * t, .065 * t, .16 * t, '#dff4ff', 7, chao=False); s.cone((x, 1.17 + .48 * t, z), .07 * t, .08 * t, .09 * t, '#a0643c', 6, chao=False)
        for k, (x, c) in enumerate(((-.8, '#c8434f'), (-.2, '#e0a030'), (.45, '#8a63ee'))): s.cone((x, .47, 0), .2, .22, .34, '#d8c8a8', 8, chao=False); s.cone((x, .8, 0), .2, .2, .05, '#8a5434', 8, chao=False); s.bola((x, .86, 0), .15, c)
        for l in (-1, 1): s.caixa((l * 1.3, 1.7, -.75), (.14, 3.4, .14), '#8a5434')
        s.caixa((0, 3.3, -.75), (3.0, .12, .12), '#8a5434')
        for k in range(6): x = -1.05 + k * .42; s.caixa((x, 3.1, -.75), (.03, .4, .03), '#d8b070', chanfro=0); c = ('#4fae3c', '#8a63ee', '#e0a030', '#57ae40', '#ff7fa8', '#3c8f3e')[k]; [s.cone((x + q * .07, 2.92, -.75), .05, .12, .55, c, 5, gira=(math.pi + q * .2, 0, q * .25), chao=False) for q in (-1, 0, 1)]
    for x, z, c, t in ((7.6, 5.9, '#c8434f', 1), (7.2, 6.3, '#e0a030', .75), (7.75, 6.45, '#c8434f', .6)): s.cone((x, 0, z), .14 * t, .1 * t, .4 * t, '#fff4dc', 7); s.cone((x, .36 * t, z), .36 * t, .05, .32 * t, c, 9, chao=False); [s.bola((x + math.cos(q) * .2 * t, .5 * t, z + math.sin(q) * .2 * t), .055 * t, '#fff4dc', torto=0) for q in (0, 1.6, 3.1, 4.7)]
    with Lugar(s, 6.4, 0, 7.6, .5): s.caixa((0, .3, 0), (.95, .6, .75), '#a0643c', '#c98d58'); s.caixa((0, .61, 0), (.8, .05, .6), '#5a3a24', chanfro=0); [s.bola((-.25 + .25 * (k % 3), .68, -.13 + .26 * (k // 3)), .15, ('#8ce04a', '#ff7fa8', '#8a63ee')[k % 3], torto=.1) for k in range(6)]
    # cordões de velas entre os postes e a casa
    POSTE = [(-8.1, 9.7), (7.9, 8.9)]
    for x, z in POSTE: s.cone((x, 0, z), .3, .2, .3, '#8d93b4', 7); s.cone((x, .2, z), .13, .1, 3.9, '#8a5434', 7, chao=False); s.cone((x, 4.05, z), .2, .03, .35, OURO, 6, chao=False)
    for (x0, y0, z0), (x1, y1, z1), n in (((-8.1, 4.0, 9.7), (-2.9, 5.9, 3.9), 6), ((7.9, 4.0, 8.9), (2.9, 5.9, 3.9), 6)):
        f = lambda t: np.array([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 1.0 * math.sin(math.pi * t), z0 + (z1 - z0) * t]); P = [f(t) for t in np.linspace(0, 1, 11)]
        for a, b in zip(P, P[1:]): d = b - a; L = float(np.linalg.norm(d)); s.caixa(tuple((a + b) / 2), (.05, .05, L), '#5a3a24', gira=(-math.asin(d[1] / L), math.atan2(d[0], d[2]), 0), chanfro=0)
        for k in range(n): x, y, z = f((k + 1) / (n + 1)); s.caixa((x, y - .14, z), (.03, .28, .03), FERRO, chanfro=0); s.cone((x, y - .78, z), .15, .17, .05, FERRO, 7, chao=False); s.cone((x, y - .36, z), .2, .04, .14, (ROXO, OURO, '#c8434f')[k % 3], 7, chao=False); s.cone((x, y - .73, z), .09, .08, .16, CERA, 6, chao=False); CHAMAS.append((x, y - .57, z, .17))
    return s


def chama(s, x, y, z, t):
    s.cone((x, y, z), t * .32, t * .5, t * .4, '#ffab3d', 6, chao=False); s.cone((x, y + t * .4, z), t * .5, 0, t * 1.15, '#ffab3d', 6, chao=False); s.cone((x, y + t * .02, z), t * .36, t * .1, t * .95, '#fff0a8', 5, chao=False)
def fogos(): s = Peca(33); [chama(s, *c) for c in CHAMAS]; return s


def soltos():
    """Peças que se mexem: nome -> (malha com contorno, malha acesa ou None)."""
    R = {}; cor_ = None
    for k, c in enumerate(('#c8434f', '#3a6fd8', '#e0a030', '#3f9a5a')):  # meio livro, com a lombada na origem; a outra metade é a mesma virada
        s = Peca(41); s.caixa((.34, -.025, 0), (.7, .05, .92), c, c, chanfro=.015); s.caixa((.31, .045, 0), (.6, .1, .82), '#f3e6c8', '#fff8e6', chanfro=.02); [s.caixa((.31, .1, -.27 + q * .135), (.42 if q % 3 else .3, .012, .03), '#a08a78', chanfro=0) for q in range(5)]; s.caixa((.6, -.03, .36), (.14, .06, .14), OURO, chanfro=.01); s.caixa((.6, -.03, -.36), (.14, .06, .14), OURO, chanfro=.01); R[f'canto_livro{k}'] = (s.malha(), None)
    s = Peca(42); g = Peca(43); n = len(CHAMAS); vela(s, 0, 0, .5, .12, 0, True); [chama(g, *c) for c in CHAMAS[n:]]; del CHAMAS[n:]; R['canto_vela'] = (s.malha(), g.malha())
    s = Peca(44); s.caixa((0, .32, 0), (.03, .66, .03), '#f4f0ff', chanfro=0); s.poe(prisma([(0, .12), (.11, .3), (.13, .6), (.05, .86), (-.04, .7), (-.09, .4)], -.015, .015), '#ffffff', chao=False); s.cone((0, -.02, 0), .006, .022, .1, '#2a2440', 4, chao=False); R['canto_pena'] = (s.malha(), None)
    s = Peca(45); s.cone((0, 0, 0), .065, .055, 2.1, '#b57c4c', 7, chao=False); s.bola((0, -.02, 0), .2, '#a0643c', achata=.7, torto=0); s.bola((0, 2.12, 0), .1, OURO, torto=0); R['canto_colher'] = (s.malha(), None)
    s = Peca(46); s.caixa((0, 0, 0), (.6, .02, .78), '#fbf0d6', '#fffaec', chanfro=0); [s.caixa((.02 * (k % 2), .014, -.27 + k * .11), (.42 - .07 * (k % 3), .01, .03), '#7a6a8a', chanfro=0) for k in range(5)]; R['canto_folha'] = (s.malha(), None)
    s = Peca(47); s.poe(prisma([(-.42, .08), (0, -.1), (.4, .2), (.3, .02), (.5, .1), (.0, -.16)][:4], -.03, .03, True), '#fbf0d6', '#ffffff', chao=False); s.caixa((0, .12, -.42), (.07, .1, .22), '#ffffff', chanfro=0); R['canto_ave'] = (s.malha(), None)
    s = Peca(48); b = bmesh.new(); v = [b.verts.new(p) for p in ((0, 0, -.22), (.62, .04, .05), (.5, 0, .2), (0, 0, .24))]; b.faces.new(v); w = [b.verts.new((p.co.x, p.co.y + .025, p.co.z)) for p in v]; b.faces.new(w); [b.faces.new((v[i], v[(i + 1) % 4], w[(i + 1) % 4], w[i])) for i in range(4)]; s.poe(b, '#fffaec', '#ffffff', chao=False); R['canto_asa'] = (s.malha(), None)
    s = Peca(49); s.cone((0, -.05, 0), .9, .95, .06, '#f2f2f2', 22, '#ffffff', chao=False)
    for k in range(3):  # redemoinho
        for j in range(7): a = k * TAU / 3 + j * .34; r = .18 + j * .1; s.caixa((math.cos(a) * r, .015, math.sin(a) * r), (.2, .02, .07 + .01 * j), '#d9d9d9', '#cfcfcf', gira=(0, -a - 1.1, 0), chanfro=0)
    R['canto_caldo'] = (s.malha(), None)
    s = Peca(50); s.bola((0, 0, 0), .5, '#ffffff', '#ffffff', n=2, torto=0); R['canto_bolha'] = (s.malha(), None)
    s = Peca(51); [s.bola((math.cos(k * 2.4) * .28 * (k > 0), .16 * (k % 3) - .1, math.sin(k * 2.4) * .28 * (k > 0)), .42 - .04 * k, '#e9e9e9', '#ffffff', n=2, torto=.03) for k in range(5)]; R['canto_fumo'] = (s.malha(), None)
    s = Peca(52); s.poe(prisma([(-.3, .3), (.3, .3), (.3, .16), (-.08, -.16), (.3, -.16), (.3, -.3), (-.3, -.3), (-.3, -.16), (.08, .16), (-.3, .16)][::-1], -.05, .05), '#bfe4ff', '#ffffff', chao=False); R['canto_z'] = (s.malha(), None)
    g = Peca(53); chama(g, 0, 0, 0, 1); R['canto_chama'] = (g.malha(), None)
    for k in R: fino(R[k][0])
    return R
