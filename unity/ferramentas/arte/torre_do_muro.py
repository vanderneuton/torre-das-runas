"""Torre da muralha oca: porta grande aberta no chão, virada para dentro do castelo, escada de pedra que sobe por dentro e dois vãos abertos em cima, um para cada lado do caminho do muro.

Quem usa é o mapa.py, no lugar do corpo maciço do modelo antigo. Medidas do castelo antes de esticar (1,6 de lado e 1,4 de altura); +z é o lado de dentro do castelo.
"""
import math
import numpy as np
import bpy, bmesh
from mathutils import Matrix, Euler
from objetos_do_mapa import Peca, TAU, MAD, MAD2, OURO, LUZ, rgb
SOBE = .9            # o quanto o telhado subiu, para os vãos caberem
PISO = 4.4           # altura do caminho de cima
R0, R1 = 1.95, 2.3   # parede por dentro e por fora
PERFIL = [(0, 2.72), (.55, 2.62), (.85, 2.3), (6.6, 2.2), (7.1, 2.62), (7.26, 2.68), (7.36, 2.62), (7.95, 2.62), (8.2, 2.4)]
PX, PY, VX, VY = 1.1, 2.35, .75, 5.7   # porta e vão: meia largura e onde começa o arco
T0, T1, DEGRAUS = math.radians(98), math.radians(250), 12
CLARA, MEDIA, FERRO = '#cfc8e0', '#a9a3c6', '#3a3550'


def arco(w, y0, y1, n=12): return [(w, y0), (w, y1)] + [(math.cos(math.pi * k / n) * w, y1 + math.sin(math.pi * k / n) * w) for k in range(1, n)] + [(-w, y1), (-w, y0)]
def prisma(pts, z0, z1, lado=False):
    """Um desenho (x, y) esticado de z0 a z1; lado: esticado no eixo x."""
    bm = bmesh.new(); f = lambda x, y, z: (z, y, -x) if lado else (x, y, z); a = [bm.verts.new(f(x, y, z0)) for x, y in pts]; b = [bm.verts.new(f(x, y, z1)) for x, y in pts]; n = len(pts)
    bm.faces.new(a); bm.faces.new(b[::-1]); [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def torno(perfil, n=40):
    bm = bmesh.new(); A = [[bm.verts.new((math.sin(k / n * TAU) * r, y, math.cos(k / n * TAU) * r)) for k in range(n)] for y, r in perfil]
    for p, q in zip(A, A[1:]): [bm.faces.new((p[k], p[(k + 1) % n], q[(k + 1) % n], q[k])) for k in range(n)]
    bm.faces.new(A[0]); bm.faces.new(A[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def obj(bm): m = bpy.data.meshes.new('t'); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new('t', m); bpy.context.scene.collection.objects.link(o); return o
def tira(o, *fora):
    for bm in fora:
        b = obj(bm); md = o.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.solver = 'EXACT'; md.object = b; dg = bpy.context.evaluated_depsgraph_get(); dg.update(); m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m; bpy.data.objects.remove(b)
    bm = bmesh.new(); bm.from_mesh(o.data); bpy.data.objects.remove(o); return bm
def pinta(s, bm, cor):
    """Guarda o bmesh com a cor dada por uma função (meio da face, normal)."""
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update()
    for f in bm.faces: s.tri.append([tuple(v.co) for v in f.verts]); s.cor.append(rgb(cor(f.calc_center_median(), f.normal)))
    bm.free()
def redondo(m, sent):
    """Normais lisas em volta: a parede não mostra as quinas."""
    p, n = m['p'], m['n'][:, :3] / 127.; r = np.hypot(p[:, 0], p[:, 2]) + 1e-6; d = np.c_[p[:, 0] / r, 0 * r, p[:, 2] / r]; k = (np.abs((n * d).sum(1)) > .93) & (r > R0 - .03)
    m['n'][k, :3] = np.round(d[k] * sent * 127); return m


def moldura(s, w, y0, y1, z0, z1, larg, n, lado=0):
    """Pedras em volta de um arco."""
    def poe(c, t, cor, g=0):
        if lado: s.caixa((lado * c[2], c[1], -lado * c[0]), (t[2], t[1], t[0]), cor, '#e4deef', gira=(-g if lado > 0 else g, 0, 0), chanfro=.05)
        else: s.caixa(c, t, cor, '#e4deef', gira=(0, 0, g), chanfro=.05)
    q = max(3, round((y1 - y0) / .5)); h = (y1 - y0) / q; zc, zt = (z0 + z1) / 2, z1 - z0
    for x in (-1, 1):
        for k in range(q): e = .12 if k % 2 else 0; poe((x * (w + (larg + e) / 2), y0 + h * (k + .5), zc), (larg + e, h * .95, zt), CLARA if k % 2 else MEDIA)
    for k in range(n): a = math.pi * (k + .5) / n; r = w + larg / 2; poe((-math.cos(a) * r, y1 + math.sin(a) * r, zc), (larg, math.pi * r / n * .98, zt * (1.1 if k == n // 2 else 1)), CLARA if k % 2 else MEDIA, math.pi - a)


def degrau(k): t = T0 + (T1 - T0) * (k + .5) / DEGRAUS; return t, PISO * (k + 1) / (DEGRAUS + 1)
def setor(a0, a1, r0, r1, y0, y1, n=3):
    bm = bmesh.new(); A = [a0 + (a1 - a0) * i / n for i in range(n + 1)]; P = [(math.sin(a) * r1, math.cos(a) * r1) for a in A] + [(math.sin(a) * r0, math.cos(a) * r0) for a in A[::-1]]; a = [bm.verts.new((x, y0, z)) for x, z in P]; b = [bm.verts.new((x, y1, z)) for x, z in P]; m = len(P)
    bm.faces.new(a); bm.faces.new(b); [bm.faces.new((a[i], a[(i + 1) % m], b[(i + 1) % m], b[i])) for i in range(m)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm


def torre():
    """Devolve (por fora com contorno, por dentro na luz das tochas, chamas)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # ---- parede, com os buracos de verdade
    bm = tira(obj(torno(PERFIL)), torno([(.1, R0), (6.65, R0)]), prisma(arco(PX, .1, PY), 1, 4), prisma(arco(VX, PISO, VY), 1, 4, True), prisma(arco(VX, PISO, VY), -4, -1, True)); F, D = Peca(7), Peca(8)
    fb = bm.copy(); dentro = lambda f: math.hypot(*f.calc_center_median().xz) < R0 + .01 and (.05 < f.calc_center_median().y < 6.68)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if dentro(f) or f.calc_center_median().y < .01], context='FACES'); bmesh.ops.delete(fb, geom=[f for f in fb.faces if not dentro(f)], context='FACES')
    def cor(c, n):
        if math.hypot(c.x, c.z) < 2.19 and abs(n.y) < .99 or (abs(n.y) > .9 and c.y < 6.5): return MEDIA
        return '#565d90' if c.y < .84 else '#6a71a4' if c.y < 6.6 else '#474d7e' if c.y < 7.05 else '#d59a2c' if c.y < 7.275 else '#959dcb' if c.y < 7.38 else '#6a71a4' if c.y < 8 else '#2b3058'
    pinta(F, bm, cor); F = redondo(F.malha(), 1)
    pinta(D, fb, lambda c, n: '#6d5668' if n.y > .5 else '#3b2a45' if n.y < -.5 else '#5f4866' if c.y < 1 else '#765a78' if c.y < 4.2 else '#6a5070'); D = redondo(D.malha(), -1)
    # ---- portas, pedras e enfeites por fora
    s = Peca(9); moldura(s, PX, .1, PY, 1.9, 2.86, .42, 9); s.caixa((0, .05, 2.75), (3.3, .18, 1.5), '#8a84a8', '#948eb2', chanfro=.05); s.caixa((0, .02, 3.5), (3.7, .1, .9), '#7d7799', '#8680a2', chanfro=.03)
    for k in range(5): s.caixa((s.r.uniform(-.35, .35), .0, 4.45 + k * .62), (s.r.uniform(1.3, 1.9), .1, .5), ('#8a84a8', '#7d7799')[k % 2], '#8f88aa', gira=(0, s.r.uniform(-.15, .15), 0), chanfro=.04)
    for l in (-1, 1): moldura(s, VX, PISO, VY, 2.0, 2.42, .22, 7, l)
    for l in (-1, 1):  # folhas da porta abertas para fora, de tábuas com ferragem
        for k in range(3):  # três tábuas
            x0, x1 = k * (PX - .04) / 3 + .012, (k + 1) * (PX - .04) / 3 - .012; al = lambda x: PY + math.sqrt(max(0, (PX - .04) ** 2 - x ** 2)); b = prisma([(x0 * l, .16), (x1 * l, .16), (x1 * l, al(x1)), ((x0 + x1) / 2 * l, al((x0 + x1) / 2)), (x0 * l, al(x0))], -.07, .07)
            M2 = Matrix.Translation((l * (PX + .1), 0, 2.84)) @ Euler((0, l * math.radians(104), 0)).to_matrix().to_4x4() @ Matrix.Translation((-l * PX, 0, 0)); b.transform(M2); s.poe(b, ('#9a6238', '#8a5430', '#a46b3f')[k], '#b57c4c')
        for y in (.75, 2.0): b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(PX - .1, .15, .22), verts=b.verts); b.transform(M2 @ Matrix.Translation((l * (PX - .04) / 2, y, 0))); s.poe(b, FERRO, '#5b5578')
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=1, radius=.11); b.transform(M2 @ Matrix.Translation((l * .14, 1.4, 0)) @ Matrix.Diagonal((1, 1, 1.6, 1))); s.poe(b, OURO)
    # tijolos em relevo e seteiras em volta da torre
    for y, L in ((1.25, (62, 118, 150, 196, 232, 300)), (1.72, (70, 126, 158, 205, 240, 292)), (3.0, (52, 68, 130, 222, 238, 306)), (3.47, (60, 138, 230, 298, 314)), (4.9, (14, 30, 200, 322, 338)), (5.37, (22, 192, 208, 330)), (6.1, (350, 6, 40, 140, 170, 318)), (3.94, (306, 52))):
        for g in L:
            if 75 < g < 105 or 255 < g < 285: continue
            a = math.radians(g); r = 2.29 - .1 * (y - .85) / 5.75; w = .56 + .12 * ((g // 2) % 3) / 2; s.poe(setor(a - w / 2 / r, a + w / 2 / r, r - .1, r + .05, y - .19, y + .19, 2), ('#8089bf', '#7780b6')[g % 2], '#a9b0d8', chao=False)
    for g in (0, 130, 230): a = math.radians(g); x, z = math.sin(a) * 2.2, math.cos(a) * 2.2; s.caixa((x, 5.5 if g == 0 else 4.1, z), (.5, 1.1, .16), CLARA, gira=(0, a, 0)); s.caixa((x * 1.035, 5.5 if g == 0 else 4.1, z * 1.035), (.2, .8, .08), '#241a38', gira=(0, a, 0), chanfro=0)
    # escudo azul com estrela na pedra do meio do arco
    b = prisma([(-.3, 4.2), (.3, 4.2), (.3, 3.82), (0, 3.45), (-.3, 3.82)], 2.84, 2.98); s.poe(b, '#3a5fd0', '#5b80ea'); st = [((.17 if k % 2 == 0 else .075) * math.sin(k * math.pi / 5), 3.92 + (.17 if k % 2 == 0 else .075) * math.cos(k * math.pi / 5)) for k in range(10)]; s.poe(prisma(st, 2.97, 3.03), OURO)
    for l in (-1, 1): s.caixa((l * 1.72, 2.55, 2.0), (.09, .09, .7), FERRO, chanfro=0); s.cone((l * 1.72, 2.72, 2.34), .2, .03, .2, FERRO, 6, chao=False); s.cone((l * 1.72, 2.2, 2.34), .1, .17, .08, FERRO, 6, chao=False); [s.caixa((l * 1.72 + x, 2.5, 2.34 + z), (.035, .46, .035), FERRO, chanfro=0) for x in (-.13, .13) for z in (-.13, .13)]
    # ---- por dentro: chão, escada, piso de cima e as coisas dos arqueiros
    i = Peca(10)
    for k in range(DEGRAUS):
        t, y = degrau(k); m = (T1 - T0) / DEGRAUS / 2; i.poe(setor(t - m, t + m, .3, R0, .1, y - .1), '#7d6376' if k % 2 else '#6f566c', chao=False); i.poe(setor(t - m - .07, t + m, .26, R0, y - .1, y), '#9c7f78', '#cba98c', chao=False)
    i.poe(setor(T0 - .42, T0 + .02, .5, R0, .1, .16), '#9c7f78', '#cba98c', chao=False); i.cone((0, .1, 0), .2, .18, PISO + 1.0, '#6b4226', 8, chao=False); i.cone((0, .1, 0), .3, .26, .35, '#55324a', 8, chao=False); i.cone((0, PISO + .95, 0), .28, .28, .14, OURO, 10, chao=False)
    i.poe(setor(T1 - TAU, math.radians(118), .3, R0, PISO - .22, PISO, 14), '#8a5a34', '#c08a55', chao=False)  # piso de cima
    for k in range(5): a = T1 - TAU + (math.radians(118) + TAU - T1) * (k + .5) / 5; i.caixa((math.sin(a) * 1.1, PISO - .3, math.cos(a) * 1.1), (.14, .16, 1.55), MAD2, gira=(0, a, 0), chanfro=0)
    for k in range(0, DEGRAUS, 2): t, y = degrau(k); i.cone((math.sin(t) * .62, y, math.cos(t) * .62), .05, .05, .72, MAD2, 5, chao=False); i.bola((math.sin(t) * .62, y + .76, math.cos(t) * .62), .09, OURO, torto=0)
    L = [degrau(k) for k in range(0, DEGRAUS, 2)]
    for (t, y), (u, z) in zip(L, L[1:]): a, b = np.array([math.sin(t) * .62, y + .66, math.cos(t) * .62]), np.array([math.sin(u) * .62, z + .66, math.cos(u) * .62]); d = b - a; i.caixa(tuple((a + b) / 2), (.07, .07, float(np.linalg.norm(d))), '#e0b04a', gira=(-math.asin(d[1] / np.linalg.norm(d)), math.atan2(d[0], d[2]), 0), chanfro=0)
    for q, (r, h, c_) in enumerate(((1.0, .04, '#8f2b3a'), (.8, .055, '#d9a032'), (.68, .07, '#a83444'))): i.cone((0, .1, .78), r, r, h, c_, 20, c_, chao=False)
    # barril de flechas e suporte de arcos, à esquerda de quem entra
    bx, bz = -1.28, .35; i.cone((bx, .1, bz), .3, .36, .4, MAD, 9, chao=False); i.cone((bx, .5, bz), .36, .3, .4, '#9a673b', 9, '#4a2f20', chao=False); i.cone((bx, .44, bz), .385, .385, .12, FERRO, 9, chao=False)
    for k in range(7): a = k * 2.4; x, z = bx + math.cos(a) * .17, bz + math.sin(a) * .17; i.cone((x, .6, z), .025, .025, .95, '#d9b98a', 4, gira=(math.sin(a) * .16, 0, -math.cos(a) * .16), chao=False); i.caixa((x + math.cos(a) * .13, 1.5, z + math.sin(a) * .13), (.13, .24, .13), ('#4fae3c', '#e8503c', '#f4f0ff')[k % 3], gira=(0, a, 0), chanfro=0)
    for k in range(3):  # arcos pendurados na parede
        a = math.radians(268 + k * 17); c = np.array([math.sin(a), math.cos(a)]) * 1.84; P = [(.34 * math.cos(q), q) for q in np.linspace(-1.1, 1.1, 7)]
        for (u0, v0), (u1, v1) in zip(P, P[1:]): y = 2.5 + (v0 + v1) * .32; i.caixa((c[0] + math.cos(a) * ((u0 + u1) / 2 - .2), y, c[1] - math.sin(a) * ((u0 + u1) / 2 - .2)), (.07, .31, .07), ('#4fae3c', '#8a5a34', '#4fae3c')[k], gira=(0, a, 0), chanfro=0)
    for t, y in ((math.radians(205), 5.5), (math.radians(312), 2.3), (math.radians(150), 3.1)): x, z = math.sin(t) * 1.78, math.cos(t) * 1.78; i.cone((x, y - .5, z), .05, .1, .5, MAD2, 6, chao=False); i.cone((x, y - .06, z), .13, .16, .12, FERRO, 6, chao=False)
    b = prisma([(-.38, 3.9), (.38, 3.9), (.38, 2.9), (0, 2.55), (-.38, 2.9)], -1.93, -1.86)  # estandarte
    i.poe(b, '#3a5fd0', '#3a5fd0', chao=False); i.poe(prisma([(x * 1.5, y - .55) for x, y in st], -1.87, -1.83), OURO, chao=False)
    # ---- o que fica aceso
    g = Peca(11)
    for l in (-1, 1): g.cone((l * 1.72, 2.28, 2.34), .1, .13, .42, LUZ, 6, '#fff4c4', chao=False)
    for t, y in ((math.radians(205), 5.5), (math.radians(312), 2.3), (math.radians(150), 3.1)): x, z = math.sin(t) * 1.78, math.cos(t) * 1.78; g.cone((x, y + .05, z), .12, .0, .42, '#ffb84a', 6, chao=False); g.cone((x, y + .02, z), .13, .1, .1, '#fff0a8', 6, chao=False)
    return F, s.malha(), D, i.malha(), g.malha()


def corta(m, c, a, meia):
    """Tira do muro o pedaço que passa por dentro da torre: corta nos dois planos de lado e joga fora o meio."""
    lx, lz = math.cos(a), -math.sin(a); d = lambda p: (p[:, 0] - c[0]) * lx + (p[:, 2] - c[1]) * lz; raio = lambda p: np.hypot(p[:, 0] - c[0], p[:, 2] - c[1])
    for lim in (-meia, meia):
        v = d(m['p']) - lim; t = m['t']; q = v[t] > 0; cruza = (q.any(1) & ~q.all(1)) & (raio(m['p'][t].mean(1)) < 9); novos = {k: [] for k in 'pnco'}; nt = []; b = len(m['p'])
        def ponto(i, j):
            e = v[i] / (v[i] - v[j])
            for k in 'pnco':
                if m.get(k) is not None: novos[k].append(m[k][i] + (m[k][j].astype(float) - m[k][i]) * e)
            return b + len(novos['p']) - 1
        for tri in t[cruza]:
            s = [v[x] > 0 for x in tri]; u = next(k for k in range(3) if s[k] != s[(k + 1) % 3] and s[k] != s[(k + 2) % 3]); A, B, C = tri[u], tri[(u + 1) % 3], tri[(u + 2) % 3]; P, Q = ponto(A, B), ponto(A, C); nt += [(A, P, Q), (P, B, C), (P, C, Q)]
        m = {k: (None if m.get(k) is None else np.concatenate([m[k], np.array(novos[k]).round().astype(m[k].dtype) if k != 'p' else np.array(novos[k], m[k].dtype)]) if k != 't' and novos.get(k) else m[k]) for k in m} | {'t': np.concatenate([t[~cruza], np.array(nt, np.int64).reshape(-1, 3)])}
    ce = m['p'][m['t']].mean(1); fo = (ce[:, 0] - c[0]) * math.sin(a) + (ce[:, 2] - c[1]) * math.cos(a); return m, (np.abs(d(ce)) < meia) & (np.abs(fo) < 1.42) & (ce[:, 1] < 5.5)
