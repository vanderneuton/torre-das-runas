"""Modela no Blender o pátio de pedra em volta da torre (só na versão em Unity) e grava em Resources/patio.bytes.

Uso: python unity/ferramentas/arte/patio.py
Anéis de lajes grandes com beirada, uma faixa de runas acesas, meio-fio de blocos e quatro entradas de pedra clara, na direção das trilhas.
Três partes: pedra (sem contorno), borda (com contorno preto) e luz (acesa). Eixos do jogo do navegador (y para cima, frente em +z); o z vira ao gravar.
"""
import math, random, struct
from pathlib import Path
import bpy, bmesh
from mathutils import Vector, noise

SAIDA = Path(__file__).resolve().parents[2] / 'TorreDasRunas/Assets/Resources/patio.bytes'
TAU = math.tau; random.seed(12)
DENTRO, FORA = 7.0, 13.05
TRILHAS = (0, 0.9, -0.9, -2.35)  # porta, jardim, poço e lago
LAJES = ('#7c80ae', '#7175a4', '#888cb8', '#676b9a', '#7f78a8'); CLARAS = ('#a59a8c', '#978c80', '#b0a596'); FAIXA = ('#454a80', '#4d538c', '#3f4376'); BLOCOS = ('#636a9e', '#6d74aa', '#5b6193')
JUNTA, MUSGO, FOLHA, FOLHA2, OURO, RUNA = '#262a4e', '#5f9a4a', '#4fae3c', '#7bd04e', '#e9b63c', '#7ff2ff'
partes = {'pedra': [], 'borda': [], 'luz': []}  # listas de (triângulo, cor)


def polar(a, r, y=0.0): return Vector((math.sin(a) * r, y, math.cos(a) * r))
def perto(a): return min(abs((a - t + math.pi) % TAU - math.pi) for t in TRILHAS)
def tinta(h, k=1.0): return tuple(max(0, min(255, round(int(h[i:i + 2], 16) * k))) for i in (1, 3, 5))


def guarda(bm, onde, cor, cor2=None):
    """Passa a peça do Blender para a lista; cor2 pinta as beiradas."""
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update()
    for f in bm.faces: partes[onde].append(([v.co.copy() for v in f.verts], cor if f.normal.y > 0.93 or cor2 is None else cor2))
    bm.free()


def pedra(pts, alto, chanfro, cor, onde='pedra', canto=0.0, torto=0.0):
    """Bloco de base qualquer: sobe do chão, com os cantos cortados, a beirada chanfrada e sem fundo."""
    c = sum(pts, Vector()) / len(pts)
    if canto:  # corta os cantos vivos
        n = len(pts); q = []
        for i, p in enumerate(pts):
            a, b = pts[i - 1] - p, pts[(i + 1) % n] - p
            if a.normalized().dot(b.normalized()) > -0.75: q += [p + a.normalized() * min(canto, a.length * 0.3), p + b.normalized() * min(canto, b.length * 0.3)]
            else: q.append(p)
        pts = q
    bm = bmesh.new(); base = bm.faces.new([bm.verts.new((p.x, 0.02, p.z)) for p in pts]); base.normal_update()
    if base.normal.y < 0: base.normal_flip()
    topo = bmesh.ops.extrude_face_region(bm, geom=[base]); vs = [v for v in topo['geom'] if isinstance(v, bmesh.types.BMVert)]; ix, iz = random.uniform(-torto, torto), random.uniform(-torto, torto)
    for v in vs: v.co.y = alto + (v.co.x - c.x) * ix + (v.co.z - c.z) * iz
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.y < 0.03 for v in f.verts)], context='FACES'); s = set(vs)
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.verts[0] in s and e.verts[1] in s], offset=chanfro, segments=1, affect='EDGES', profile=0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
    if max(bm.faces, key=lambda f: f.calc_area()).normal.y < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    guarda(bm, onde, tinta(cor), tinta(cor, 1.18))


def gomo(a0, a1, r0, r1, folga, mole=0.0):
    """Contorno de uma laje do anel, com a beirada de fora seguindo a curva."""
    m = lambda: random.uniform(-mole, mole); g0, g1 = folga / r0, folga / r1; am = (a0 + a1) / 2
    return [polar(a0 + g0 + m() / r0, r0 + folga + m()), polar(a0 + g1 + m() / r1, r1 - folga + m()), polar(am, r1 - folga + m() * 0.5), polar(a1 - g1 + m() / r1, r1 - folga + m()), polar(a1 - g0 + m() / r0, r0 + folga + m()), polar(am, r0 + folga + m() * 0.5)]


def anel(r0, r1, largo, cores, alto, varia=0.35, gira=0.0, folga=0.055, mole=0.05, canto=0.13, entradas=True):
    n = max(6, round(TAU * (r0 + r1) / 2 / largo)); cortes = [gira + (i + random.uniform(-varia, varia) * 0.5) / n * TAU for i in range(n)]; cortes.append(cortes[0] + TAU); ant = None
    for i in range(n):
        am = (cortes[i] + cortes[i + 1]) / 2; entrada = entradas and perto(am) * (r0 + r1) / 2 < 1.55; cor = random.choice([c for c in (CLARAS if entrada else cores) if c != ant]); ant = cor
        pedra(gomo(cortes[i], cortes[i + 1], r0, r1, folga, mole), alto + random.uniform(-0.02, 0.03), 0.055, cor, canto=canto, torto=0.012)


# o fundo escuro entre as pedras
bm = bmesh.new(); N = 72; vs = [[bm.verts.new(polar(i / N * TAU, r, 0.07)) for r in (DENTRO, FORA - 0.1)] for i in range(N)]
for i in range(N): bm.faces.new((vs[i][0], vs[i][1], vs[(i + 1) % N][1], vs[(i + 1) % N][0]))
for f in bm.faces:
    f.normal_update()
    if f.normal.y < 0: f.normal_flip()
guarda(bm, 'pedra', tinta(JUNTA))

anel(7.0, 7.75, 1.5, BLOCOS, 0.21, varia=0.1, folga=0.04, mole=0.02, entradas=False)
anel(7.75, 8.9, 1.55, LAJES, 0.15, gira=0.05)
anel(8.9, 9.95, 1.75, LAJES, 0.16, gira=0.13)
# faixa das runas: pedra escura, com um losango aceso a cada passo e um filete dourado de cada lado
n = 24
for i in range(n):
    a = i / n * TAU; p = TAU / n; pedra(gomo(a - p / 2, a + p / 2, 9.98, 10.82, 0.035), 0.17, 0.04, FAIXA[i % 3], canto=0.05)
    k = 0.27 if i % 2 == 0 else 0.13; q = [polar(a - k * 0.62 / 10.4, 10.4), polar(a, 10.4 + k), polar(a + k * 0.62 / 10.4, 10.4), polar(a, 10.4 - k)]
    bm = bmesh.new(); m = bm.verts.new(polar(a, 10.4, 0.27)); e = [bm.verts.new(v + Vector((0, 0.172, 0))) for v in q]
    for j in range(4): bm.faces.new((m, e[j], e[(j + 1) % 4]))
    for f in bm.faces:
        f.normal_update()
        if f.normal.y < 0: f.normal_flip()
    guarda(bm, 'luz', tinta(RUNA))
    if i % 2 == 0:  # moldura dourada em volta das runas grandes
        g = [polar(a + (v.x), 0) for v in ()]; fora = [polar(a - 0.31 / 10.4, 10.4), polar(a, 10.4 + 0.4), polar(a + 0.31 / 10.4, 10.4), polar(a, 10.4 - 0.4)]; bm = bmesh.new(); A = [bm.verts.new(v + Vector((0, 0.176, 0))) for v in fora]; B = [bm.verts.new(c.lerp(polar(a, 10.4), 0.24) + Vector((0, 0.176, 0))) for c in fora]
        for j in range(4): bm.faces.new((A[j], A[(j + 1) % 4], B[(j + 1) % 4], B[j]))
        for f in bm.faces:
            f.normal_update()
            if f.normal.y < 0: f.normal_flip()
        guarda(bm, 'pedra', tinta(OURO))
anel(10.85, 12.15, 1.9, LAJES, 0.15, gira=0.03)

# meio-fio de blocos, aberto nas quatro entradas; de cada lado da entrada, um pilarzinho com cristal
MEIA = 1.55 / 12.6; ordem = sorted(t % TAU for t in TRILHAS)
for i, t in enumerate(ordem):
    ini, fim = t + MEIA, (ordem[(i + 1) % 4] + (TAU if i == 3 else 0)) - MEIA; q = max(1, round((fim - ini) * 12.6 / 1.25)); d = (fim - ini) / q
    for k in range(q): pedra(gomo(ini + k * d, ini + (k + 1) * d, 12.2, 13.0, 0.03, 0.02), 0.36 + random.uniform(-0.03, 0.04), 0.09, BLOCOS[(k + i) % 3], 'borda', canto=0.1, torto=0.02)
    for k in range(2): pedra(gomo(t - MEIA + k * MEIA, t + k * MEIA, 12.2, 13.0, 0.05, 0.02), 0.17, 0.06, CLARAS[k], canto=0.12)
    for s in (-1, 1):
        c = polar(t + s * (MEIA + 0.012), 12.6)
        def caixa(l, alto, y, cor, ch): 
            u, w = polar(t, 1), polar(t + math.pi / 2, 1); antes = len(partes['borda']); pedra([c + u * l + w * l, c + u * l - w * l, c - u * l - w * l, c - u * l + w * l], alto, ch, cor, 'borda', canto=l * 0.3)
            for tri, _ in partes['borda'][antes:]:
                for v in tri: v.y += y
        caixa(0.4, 0.62, 0, BLOCOS[0], 0.06); caixa(0.47, 0.2, 0.6, BLOCOS[1], 0.07)
        bm = bmesh.new(); r = [bm.verts.new(c + polar(j * TAU / 5, 0.19, 1.16)) for j in range(5)]; alto, baixo = bm.verts.new(c + Vector((0, 1.62, 0))), bm.verts.new(c + Vector((0, 0.76, 0)))
        for j in range(5): bm.faces.new((r[j], r[(j + 1) % 5], alto)); bm.faces.new((r[(j + 1) % 5], r[j], baixo))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); guarda(bm, 'luz', tinta(RUNA))


def tufo(p, k):
    """Tufinho de mato que nasce entre as pedras."""
    for j in range(5):
        a = random.random() * TAU; l = Vector((math.cos(a), 0, math.sin(a))); b = p + l * 0.05 * k; w = Vector((-l.z, 0, l.x)) * 0.055 * k; pta = b + l * 0.2 * k + Vector((0, random.uniform(0.26, 0.42) * k, 0)); cor = tinta(random.choice((FOLHA, FOLHA2)))
        partes['pedra'] += [([b - w, b + w, pta], cor), ([b + w, b - w, pta], cor)]


for r, q in ((7.75, 7), (8.9, 9), (9.96, 5), (10.84, 9), (12.18, 22)):
    for i in range(q):
        a = (i + random.uniform(0.1, 0.9)) / q * TAU
        if perto(a) * r > 1.7: tufo(polar(a, r, 0.08), random.uniform(0.75, 1.15))

# grava: malha com faces chapadas; na borda, a normal do contorno é a média dos vizinhos
saida = struct.pack('<i', len(partes)); s8 = lambda n: struct.pack('<4b', *(max(-127, min(127, round(c * 127))) for c in n), 0)
for nome, tris in partes.items():
    soma = {}; ch = lambda v: (round(v.x, 3), round(v.y, 3), round(v.z, 3)); P, Q, C, O, I = [], [], [], [], []; dados = []
    for t, cor in tris:
        n = (t[1] - t[0]).cross(t[2] - t[0])
        if n.length < 1e-7: continue
        n.normalize(); dados.append((t, cor, n))
        for v in t: soma[ch(v)] = soma.get(ch(v), Vector()) + n
    junta = {}
    for t, cor, n in dados:
        ids = []
        for v in t:
            k = (ch(v), tuple(round(c, 2) for c in n), cor)
            if k not in junta:
                junta[k] = len(P); m = soma[ch(v)]; m = m.normalized() if m.length > 1e-6 else n; P.append((v.x, v.y, -v.z)); Q.append((n.x, n.y, -n.z)); C.append(cor); O.append((m.x, m.y, -m.z))
            ids.append(junta[k])
        I += [ids[0], ids[2], ids[1]]
    saida += struct.pack('<ii', len(P), len(I)) + b''.join(struct.pack('<3f', *p) for p in P) + b''.join(map(s8, Q)) + b''.join(bytes((*c, 255)) for c in C) + b''.join(map(s8, O)) + struct.pack(f'<{len(I)}H', *I)
    print(nome, len(P), 'pontos', len(I) // 3, 'triângulos')
SAIDA.write_bytes(saida); print(SAIDA.name, len(saida) // 1024, 'KB')
