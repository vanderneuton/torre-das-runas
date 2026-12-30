"""Tira de cada peça os triângulos que ninguém consegue ver: o que ficou dentro de outra forma.
A face de baixo fica, porque dela sai a linha preta da base. O desenho na tela não muda, só o peso. Cada peça é olhada sozinha (tampa e corpo do baú, por
exemplo, não escondem um ao outro)."""
import math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

N = 220
OLHARES = []
for i in range(N):  # direções espalhadas por igual em volta da peça
    y = 1 - (2 * i + 1) / N
    r, a = math.sqrt(1 - y * y), i * 2.399963
    OLHARES.append(Vector((r * math.cos(a), y, r * math.sin(a))))
PONTOS = [(1 / 3, 1 / 3, 1 / 3), (.9, .05, .05), (.05, .9, .05), (.05, .05, .9), (.49, .49, .02), (.02, .49, .49), (.49, .02, .49)]


def tira(tris):
    """tris = [(3 pontos, cor)]"""
    P = [[Vector(c) for c in cos] for cos, _ in tris]
    verts = [v for t in P for v in t]
    B = BVHTree.FromPolygons(verts, [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(P))])
    tam = max(max(v[e] for v in verts) - min(v[e] for v in verts) for e in range(3))
    eps, longe, fica = tam * 1e-4, tam * 4, []
    for t, orig in zip(P, tris):
        n = (t[1] - t[0]).cross(t[2] - t[0])
        if n.length < 1e-12:
            continue
        n.normalize()
        ds = [d for d in OLHARES if d.dot(n) > .03]
        if any(B.ray_cast(t[0] * a + t[1] * b + t[2] * c + n * eps, d, longe)[0] is None for a, b, c in PONTOS for d in ds):
            fica.append(orig)
    return fica
