"""Modela no Blender as árvores da mata em volta do castelo (só na versão em Unity) e grava em Resources/arvores.bytes.

Uso: python unity/ferramentas/arte/arvores.py
Cada árvore entra no lugar da antiga de mesmo papel (reconhecida pela quantidade de pontos, na lista TROCA), com o mesmo tamanho.
As folhas vão em tons de cinza, mais escuras embaixo: a cor de cada árvore vem do jogo. O uv diz onde cai cada folhinha que o
desenho pinta na copa (e que o vento mexe); no tronco o uv.x é -9. As normais são macias, para as três faixas de luz ficarem redondas.
"""
import math, random, struct
from pathlib import Path
import bpy, bmesh
from mathutils import Vector

SAIDA = Path(__file__).resolve().parents[2] / 'TorreDasRunas/Assets/Resources/arvores.bytes'
TAU = math.tau; TRONCO, TRONCO2 = (0x7a, 0x4a, 0x30), (0x5c, 0x35, 0x24)
FOLHA = 0.8  # tamanho de cada folhinha pintada


def polar(a, r, y=0.0): return Vector((math.sin(a) * r, y, math.cos(a) * r))


class Arvore:
    def __init__(s, alto, semente): s.t = []; s.alto = alto; s.r = random.Random(semente)

    def tom(s, y, baixo, claro=1.0):  # sombra embaixo da copa, luz no alto
        k = max(0, min(1, (y - baixo) / (s.alto - baixo))); return max(0, min(255, round(255 * (0.7 + 0.34 * k) * claro)))

    def malha(s, bm, cor, normal, uv):
        """Guarda a peça do Blender: cor, normal e uv são contas feitas em cada ponto."""
        bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update()
        for f in bm.faces: s.t.append([(v.co.copy(), normal(v, f), cor(v, f), uv(v, f)) for v in f.verts])
        bm.free()

    def tronco(s, r1, r2, alto, lados=6, raiz=0.0, torce=0.0):
        bm = bmesh.new(); aneis = []
        for y, r in ((0, r1 + raiz), (0.35, r1), (alto, r2)) if raiz else ((0, r1), (alto, r2)):
            aneis.append([bm.verts.new(polar(i / lados * TAU + torce * y, r * (1.25 if raiz and y == 0 and i % 2 else 1), y)) for i in range(lados)])
        for a, b in zip(aneis, aneis[1:]):
            for i in range(lados): bm.faces.new((a[i], a[(i + 1) % lados], b[(i + 1) % lados], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
        if bm.faces[:][0].normal.dot(bm.faces[:][0].calc_center_median() * Vector((1, 0, 1))) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        s.malha(bm, lambda v, f: TRONCO if f.normal.x > 0 else TRONCO2, lambda v, f: Vector((v.co.x, 0, v.co.z)).normalized(), lambda v, f: (-9, 0))

    def galho(s, a, b, r): 
        d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); bm = bmesh.new(); A = [bm.verts.new(a + (u * math.cos(k * TAU / 3) + w * math.sin(k * TAU / 3)) * r) for k in range(3)]; B = bm.verts.new(b)
        for k in range(3): bm.faces.new((A[k], A[(k + 1) % 3], B))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); m = (a + b) / 2; s.malha(bm, lambda v, f: TRONCO2, lambda v, f: (v.co - m).normalized(), lambda v, f: (-9, 0))

    def tufo(s, o, tam, u, linhas, baixo, claro=1.0, corte=0.8, onda=0.13):
        """Bola fofa de folhas, com gomos na silhueta e sem o fundo."""
        o, t = Vector(o), Vector(tam); bm = bmesh.new(); vira = s.r.random() * TAU; ultimo = math.pi * corte; topo = bm.verts.new(o + Vector((0, t.y, 0))); ant = None
        for j in range(1, linhas + 1):
            g = j / linhas * ultimo; anel = []
            for i in range(u):
                k = 1 + onda * (1 if (i + j) % 2 else -0.55) * math.sin(g) + s.r.uniform(-0.04, 0.04); p = polar(vira + (i + j * 0.5) / u * TAU, math.sin(g), math.cos(g)) * k
                anel.append(bm.verts.new(o + Vector((p.x * t.x, p.y * t.y, p.z * t.z))))
            for i in range(u):
                if ant is None: bm.faces.new((topo, anel[i], anel[(i + 1) % u]))
                else: bm.faces.new((ant[i], anel[i], ant[(i + 1) % u])); bm.faces.new((ant[(i + 1) % u], anel[i], anel[(i + 1) % u]))
            ant = anel
        media = (t.x + t.z) / 2; volta = max(5, round(TAU * media / FOLHA))
        def normal(v, f): n = v.co - o; n = Vector((n.x / t.x ** 2, n.y / t.y ** 2, n.z / t.z ** 2)); return n.normalized()
        def uv(v, f):
            c = f.calc_center_median() - o; p = v.co - o; ac = math.atan2(c.x, c.z); a = math.atan2(p.x, p.z) if math.hypot(p.x, p.z) > 1e-3 else ac
            while a - ac > math.pi: a -= TAU
            while a - ac < -math.pi: a += TAU
            return (a / TAU * volta + 40, math.acos(max(-1, min(1, p.y / t.y / 1.14))) * (media + t.y) / 2 / (FOLHA * 0.95))
        s.malha(bm, lambda v, f: (s.tom(v.co.y, baixo, claro),) * 3, normal, uv)

    def saia(s, topo, r0, base, r1, n, vira, baixo, cai=0.5, fofa=0.3):
        """Camada de galhos do pinheiro: desce curva e termina em pontas grossas de folha."""
        bm = bmesh.new(); passo = TAU / n; cima = [bm.verts.new(polar(vira + i * passo, r0, topo)) for i in range(n)] if r0 > 0.01 else [bm.verts.new((0, topo, 0))] * n; A = []; B = []; C = []
        for i in range(n):
            a = vira + i * passo; k = s.r.uniform(0.93, 1.07); y = s.r.uniform(-0.06, 0.06)
            A.append(bm.verts.new(polar(a, r1 * k, base + y))); B.append(bm.verts.new(polar(a + passo / 2, r1 * (1 - fofa), base + cai))); C.append(bm.verts.new(polar(a, r1 * 0.62, base + (topo - base) * 0.4)))
        for i in range(n):
            j = (i + 1) % n
            for t in ((cima[i], C[i], B[i]), (cima[i], B[i], C[j]), (C[i], A[i], B[i]), (B[i], A[j], C[j])) + (((cima[i], C[j], cima[j]),) if r0 > 0.01 else ((cima[i], B[i], C[j]),)):
                if len(set(t)) == 3 and bm.faces.get(t) is None: bm.faces.new(t)
        # por fora sempre: vira as faces que olham para o tronco
        bm.normal_update()
        for f in bm.faces:
            c = f.calc_center_median()
            if f.normal.dot(Vector((c.x, 0.6, c.z))) < 0: f.normal_flip()
        pontas = set(A); subida = (r1 - r0) / max(0.1, topo - base)
        def normal(v, f):
            c = f.calc_center_median(); a = math.atan2(v.co.x, v.co.z) if math.hypot(v.co.x, v.co.z) > 1e-3 else math.atan2(c.x, c.z); g = Vector((math.sin(a), 0.75 * subida, math.cos(a))).normalized(); return (g * 0.7 + f.normal * 0.45).normalized()
        volta = max(5, round(TAU * r1 * 0.75 / FOLHA))
        def uv(v, f):
            c = f.calc_center_median(); ac = math.atan2(c.x, c.z); a = math.atan2(v.co.x, v.co.z) if math.hypot(v.co.x, v.co.z) > 1e-3 else ac
            while a - ac > math.pi: a -= TAU
            while a - ac < -math.pi: a += TAU
            return (a / TAU * volta + 40, (topo - v.co.y) / (FOLHA))
        s.malha(bm, lambda v, f: (min(255, round(s.tom(v.co.y, baixo) * (1.16 if v in pontas else 0.9))),) * 3, normal, uv)


def pinheiro():
    a = Arvore(7.5, 3); a.tronco(0.33, 0.26, 1.5, 6, 0.12)
    a.saia(3.0, 0.7, 0.85, 2.2, 9, 0.0, 0.8); a.saia(4.3, 0.5, 2.1, 1.85, 8, 0.4, 0.8); a.saia(5.6, 0.32, 3.4, 1.45, 7, 0.1, 0.8, 0.45); a.saia(7.6, 0, 4.75, 1.05, 6, 0.5, 0.8, 0.45); return a


def pinheiro_longe():
    a = Arvore(7.6, 5); a.tronco(0.34, 0.28, 1.7, 3)
    a.saia(4.0, 0.55, 1.3, 2.05, 6, 0.0, 1.2); a.saia(5.8, 0.36, 3.1, 1.55, 6, 0.5, 1.2); a.saia(7.7, 0, 4.8, 1.05, 5, 0.2, 1.2); return a


def copa():
    a = Arvore(5.6, 9); a.tronco(0.36, 0.26, 2.4, 6, 0.16, 0.12); a.galho(Vector((0, 1.5, 0)), Vector((-1.2, 2.7, 0.6)), 0.15); a.galho(Vector((0, 1.7, 0)), Vector((1.3, 2.8, 0.2)), 0.14)
    a.tufo((0, 3.35, 0), (1.95, 1.4, 1.85), 8, 3, 1.9, 0.96); a.tufo((-1.3, 2.85, 0.7), (1.1, 0.88, 1.05), 7, 3, 1.9); a.tufo((1.38, 3.05, 0.35), (1.1, 0.95, 1.05), 7, 3, 1.9)
    a.tufo((0.15, 2.8, -1.3), (1.1, 0.9, 1.0), 6, 3, 1.9); a.tufo((0.2, 4.5, 0.05), (1.32, 1.08, 1.28), 7, 3, 1.9, 1.04); return a


def copa_longe():
    a = Arvore(5.4, 4); a.tufo((0, 2.85, 0), (2.1, 1.8, 2.05), 7, 3, 1.2, 0.97, 0.7); a.tufo((0.35, 4.2, 0.15), (1.35, 1.2, 1.35), 6, 2, 1.2, 1.05, 0.62); a.tufo((-1.2, 3.35, 0.6), (1.0, 0.95, 1.0), 5, 2, 1.2, 1.0, 0.62); return a


def copa_bosque():
    a = Arvore(5.2, 17); a.tronco(0.4, 0.28, 2.2, 4); a.tufo((0, 3.2, 0), (1.9, 1.3, 1.85), 8, 3, 1.8, 0.97); a.tufo((-1.3, 2.9, 0.4), (1.0, 0.85, 1.0), 6, 2, 1.8, 1, 0.72); a.tufo((1.3, 3.0, -0.3), (1.05, 0.9, 1.0), 6, 2, 1.8, 1, 0.72); a.tufo((0.1, 4.2, 0), (1.25, 1.0, 1.2), 6, 2, 1.8, 1.04, 0.7); return a


def alta():
    a = Arvore(7.7, 12); a.tronco(0.26, 0.2, 1.7, 5, 0.1); a.tufo((0, 2.75, 0), (1.22, 1.5, 1.2), 7, 3, 1.2, 0.97); a.tufo((0.1, 4.6, 0), (1.02, 1.45, 1.0), 7, 3, 1.2); a.tufo((0, 6.3, 0.05), (0.7, 1.38, 0.7), 6, 3, 1.2, 1.04); return a


def do_gigante():
    """O pinheiro que o gigante arranca: da mesma família da mata, com muito mais galhos, raízes e tronco cheio. Id -7; sai na medida da mão dele (Tam 17)."""
    a = Arvore(15, 31); a.tronco(1.0, .62, 5.5, 11, .55, .1)
    for k in range(7): t = k * TAU / 7 + .2; a.galho(polar(t, .55, .75), polar(t + .25, 2.1, -.75 - .25 * (k % 2)), .42)
    for k in range(6): t = k * 1.05; a.galho(polar(t, .4, 2.3 + .25 * k), polar(t + .1, 1.9, 2.9 + .25 * k), .2)
    L = ((5.0, 1.7, 2.3, 4.15, 17), (6.3, 1.5, 3.7, 3.85, 16), (7.6, 1.25, 5.1, 3.45, 15), (8.9, 1.05, 6.5, 3.05, 14), (10.2, .85, 7.9, 2.6, 13), (11.5, .62, 9.3, 2.15, 11), (12.8, .4, 10.7, 1.65, 9), (15.0, 0, 12.0, 1.15, 8))
    for i, (topo, r0, base, r1, n) in enumerate(L):
        a.saia(topo, r0, base, r1, n, i * .37, 2.2, .62, .24)
        if i < 7: a.saia(topo - .55, r0 * .9, base - .42, r1 * .84, n - 2, i * .37 + .22, 1.2, .5, .22)
    k = 1 / 4.36; a.t = [[((v[0] * k) - Vector((0, 1.15, 0)), *v[1:]) for v in t] for t in a.t]; return a


TROCA = ((-7, do_gigante), (131, pinheiro), (124, copa), (83, alta), (76, pinheiro_longe), (35, copa_longe), (80, copa_bosque))
s8 = lambda n: struct.pack('<4b', *(max(-127, min(127, round(c * 127))) for c in n), 0); saida = struct.pack('<i', len(TROCA))
for nv, faz in TROCA:
    a = faz(); junta = {}; P, N, C, U, I = [], [], [], [], []; soma = {}; ch = lambda v: tuple(round(c, 4) for c in v)
    for t in a.t:
        n = (t[1][0] - t[0][0]).cross(t[2][0] - t[0][0])
        for v in t: soma[ch(v[0])] = soma.get(ch(v[0]), Vector()) + n.normalized() * 0.3 + v[1]
    for t in a.t:
        ids = []
        for p, n, c, u in t:
            k = (ch(p), tuple(round(x, 1) for x in n), c, tuple(round(x, 2) for x in u))
            if k not in junta: junta[k] = len(P); P.append((p.x, p.y, -p.z)); N.append((n.x, n.y, -n.z)); C.append(c); U.append(u); 
            if len(N) > len(U): raise SystemExit
            ids.append(junta[k])
        I += [ids[0], ids[2], ids[1]]
    O = [None] * len(P)
    for k, i in junta.items(): m = soma[k[0]].normalized(); O[i] = (m.x, m.y, -m.z)
    saida += struct.pack('<iii', nv, len(P), len(I)) + b''.join(struct.pack('<3f', *p) for p in P) + b''.join(map(s8, N)) + b''.join(bytes((*c, 255)) for c in C) + b''.join(map(s8, O)) + b''.join(struct.pack('<2f', *u) for u in U) + struct.pack(f'<{len(I)}H', *I) + (b'\0\0' if len(I) % 2 else b'')
    print(faz.__name__, len(P), 'pontos', len(I) // 3, 'triângulos')
SAIDA.write_bytes(saida); print(len(saida) // 1024, 'KB')
