"""Modela no Blender os 13 locais dos familiares (as casas em volta da torre) e grava as formas em src/js/08-casas-blender.js.

Uso: python modelos/casas.py [nome ...]      (com nomes, só confere essas casas e não grava)
Usa as ferramentas dos familiares (familiares.py). Eixos do jogo: x para o lado, y para cima, z para a frente (a porta olha
para +z, que é o lado da torre). No jogo a casa inteira é aumentada 1,5x (HS). Cada casa vira até três peças:
  corpo   paredes, telhado e móveis, com contorno preto
  dentro  paredes e chão da sala, sem contorno; à noite ficam mais claros, como luz acesa
  luz     fogo, cristais, vidros e lampiões, que brilham
As cores ficam aqui mesmo: cada casa leva a sua lista de cores junto com as formas (CASAS, no arquivo gerado).
"""
import math
import random
import sys
from pathlib import Path

import familiares as f
from escondidos import tira  # traz o Blender: precisa vir antes do bmesh
import bmesh
import bpy
from mathutils.bvhtree import BVHTree
from familiares import Euler, Matrix, Vector, girar

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-casas-blender.js'
TAU = math.tau
MATS = []  # um material por número de cor: os recortes do Blender só guardam a cor certa com materiais de verdade


# ---------- Cores: em cada casa, um número por cor usada ----------
class Casa:
    def __init__(self, nome):
        self.nome, self.cores = nome, ['#ff00ff']  # o número 0 fica livre: nas ferramentas ele quer dizer "sem cor marcada"
        self.corpo, self.dentro, self.luz = [], [], []
        self.internas = set()

    def k(self, hexa, interna=False):
        chave = hexa + ('i' if interna else '')
        if chave not in self.cores:
            self.cores.append(chave)
        i = self.cores.index(chave)
        if interna:
            self.internas.add(i)
        return i

    def fecha(self):
        """Separa as faces de dentro da sala, que não levam contorno."""
        self.dentro += [t for t in self.corpo if t[1] % 128 in self.internas]
        self.corpo = [t for t in self.corpo if t[1] % 128 not in self.internas]


def _guardar(p, bm, onde, rot, liso, borda=0, cor=0, cor_borda=None, lado=None, cortes=()):
    """Como o guardar dos familiares, com mais cores por peça e com recortes (portas, janelas e a sala de dentro)."""
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    if not any(q.material_index for q in bm.faces):
        for q in bm.faces:
            q.material_index = cor
    obs = []
    for b in (bm, *cortes):
        me = bpy.data.meshes.new('peca')
        if b is not bm:
            bmesh.ops.recalc_face_normals(b, faces=b.faces)
        b.to_mesh(me)
        b.free()
        for i in range(120 if (cortes or borda) else 0):
            if len(MATS) <= i:
                MATS.append(bpy.data.materials.new('cor%d' % i))
            me.materials.append(MATS[i])
        ob = bpy.data.objects.new('peca', me)
        bpy.context.scene.collection.objects.link(ob)
        obs.append(ob)
    ob = obs[0]
    for c in obs[1:]:
        m = ob.modifiers.new('recorte', 'BOOLEAN')
        m.operation, m.object, m.solver = 'DIFFERENCE', c, 'EXACT'
        m.material_mode = 'TRANSFER'
    if borda:
        m = ob.modifiers.new('chanfro', 'BEVEL')
        m.width, m.segments, m.limit_method, m.angle_limit = borda, 1, 'ANGLE', math.radians(18)
        m.material = cor if cor_borda is None else cor_borda
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me2 = ev.to_mesh()
    me2.calc_loop_triangles()
    num = [int(m.name[3:]) for m in me2.materials] if me2.materials else None
    M = Matrix.Translation(onde) @ (girar(rot) if not isinstance(rot, Matrix) else rot)
    for t in me2.loop_triangles:
        p.append(([M @ me2.vertices[v].co for v in t.vertices], (num[me2.polygons[t.polygon_index].material_index] if num else me2.polygons[t.polygon_index].material_index) + (128 if liso else 0)))
    ev.to_mesh_clear()
    for o in obs:
        bpy.data.objects.remove(o)


f.guardar = _guardar


# ---------- Ferramentas ----------
def bola(p, onde, r, cor, rot=(0, 0, 0), seg=None, forma=None):
    r = (r, r, r) if isinstance(r, (int, float)) else r
    seg = seg or (6 if max(r) < 0.1 else 8 if max(r) < 0.25 else 10 if max(r) < 0.6 else 14)
    f.bola(p, onde, r, cor, rot, seg, max(4, round(seg * 0.65)), forma)


def tubo(p, pts, raios, cor, lados=6, n=None, fechado=False):
    f.tubo(p, pts, raios if isinstance(raios, (list, tuple)) else [raios], cor, lados, n or (len(pts) - 1) * 3, fechado)


def bloco(p, onde, tam, cor, rot=(0, 0, 0), borda=0.0, claro=None):
    f.bloco(p, onde, tam, cor, rot, borda, claro)


def cone(p, onde, r1, r2, alto, cor, rot=(0, 0, 0), lados=10, borda=0.0, claro=None):
    f.cone(p, onde, r1, r2, alto, cor, rot, lados, borda, claro)


def anel(p, onde, r, g, cor, n=14, rot=(0, 0, 0), lados=5):
    """Aro deitado."""
    m = girar(rot)
    tubo(p, [tuple(Vector(onde) + m @ Vector((math.sin(i / n * TAU) * r, 0, math.cos(i / n * TAU) * r))) for i in range(n)], g, cor, lados, fechado=True)


def pedra(p, onde, tam, cor, claro, semente, rot=(0, 0, 0), afina=1.0, borda=0.05, torto=0.09, quina=0.24):
    f.pedra(p, onde, tam, cor, claro, semente, rot, afina, borda, torto, quina)


def redondo(n):
    return [(math.sin(i / n * TAU), math.cos(i / n * TAU)) for i in range(n)]


def quadrado(rx=1.0, rz=1.0, n=3, canto=0.16):
    """Volta de uma casa retangular: cantos cortados e 'n' pedaços por lado (para as telhas)."""
    r = []
    for (ax, az), (bx, bz) in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1))):
        for i in range(n):
            t = canto / 2 + (1 - canto) * i / (n - 1) if n > 1 else 0.5
            r.append(((ax + (bx - ax) * t) * rx, (az + (bz - az) * t) * rz))
    return r


def torno_bm(volta, perfil, cor, fundo=None, topo=None, torto=None):
    """Sólido fechado: a 'volta' (x, z) sobe pelo perfil [(tamanho, y), ...]; torto(y) empurra (x, z)."""
    bm = bmesh.new()
    an = []
    for k, y in perfil:
        dx, dz = torto(y) if torto else (0, 0)
        an.append([bm.verts.new((x * k + dx, y, z * k + dz)) for x, z in volta])
    n = len(volta)
    for a, b in zip(an, an[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i])).material_index = cor
    bm.faces.new(an[0][::-1]).material_index = fundo or cor
    bm.faces.new(an[-1]).material_index = topo or cor
    return bm


def torno(p, volta, perfil, cor, onde=(0, 0, 0), rot=(0, 0, 0), liso=False, borda=0, claro=None, fundo=None, topo=None, torto=None):
    _guardar(p, torno_bm(volta, perfil, cor, fundo, topo, torto), onde, rot, liso, borda, cor, claro)


def vao(larg, alto, y, dist, fundo, cor, giro=0, redonda=False, n=6):
    """Recorte de porta ou janela em arco: atravessa a parede que fica a 'dist' do meio, na direção 'giro' (graus)."""
    if redonda:
        pts = [(math.cos(i / 12 * TAU) * larg / 2, y + math.sin(i / 12 * TAU) * alto / 2) for i in range(12)]
    else:
        r = larg / 2
        pts = [(-r, y), (r, y)] + [(math.cos(i / n * math.pi) * r, y + alto - r * 0.9 + math.sin(i / n * math.pi) * r * 0.9) for i in range(n + 1)]
    bm = bmesh.new()
    m = Matrix.Rotation(math.radians(giro), 4, 'Y')
    a = [bm.verts.new(m @ Vector((x, q, dist + fundo))) for x, q in pts]
    b = [bm.verts.new(m @ Vector((x, q, dist - fundo))) for x, q in pts]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((a[i], b[i], b[j], a[j]))
    for q in bm.faces:
        q.material_index = cor
    return bm


def moldura(p, larg, alto, y, dist, g, cor, giro=0, redonda=False, inc=0, pe=0.0, n=7):
    """Contorno grosso do vão, pela parte de fora da parede."""
    if redonda:
        pts = [(math.cos(i / 12 * TAU) * larg / 2, y + math.sin(i / 12 * TAU) * alto / 2) for i in range(12)]
    else:
        r = larg / 2
        pts = [(-r, y - pe)] + [(-math.cos(i / n * math.pi) * r, y + alto - r * 0.9 + math.sin(i / n * math.pi) * r * 0.9) for i in range(n + 1)] + [(r, y - pe)]
    m = Matrix.Rotation(math.radians(giro), 4, 'Y')
    q = [tuple(m @ Vector((x, h, dist - math.tan(math.radians(inc)) * (h - y)))) for x, h in pts]
    if redonda:
        tubo(p, q, g, cor, 5, fechado=True)
    else:
        for a, b in zip(q, q[1:]):  # pedaços retos: parece pedra ou madeira talhada
            a, b = Vector(a), Vector(b)
            d = b - a
            rot = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4()
            f.bloco(p, (a + b) / 2, (g * 2, d.length + g * 0.7, g * 2), cor, rot, 0)


def telhado(p, volta, perfil, cores, semente=1, torto=None, onde=(0, 0, 0), rot=(0, 0, 0), beira=0.05, bico=0.12, fundo=None):
    """Telhado de fileiras de telhas grandes, uma por cima da outra; cada telha sorteia um dos tons."""
    r = random.Random(semente)
    n = len(volta)
    for f0, ((k0, y0), (k1, y1)) in enumerate(zip(perfil, perfil[1:])):
        bm = bmesh.new()
        t0, t1 = (torto(y0), torto(y1)) if torto else ((0, 0), (0, 0))
        baixo, cima = [], []
        for i in range(n):
            (x, z), (x2, z2) = volta[i], volta[(i + 1) % n]
            for m in (0, 0.5):  # o meio da telha desce, fazendo a ponta redonda
                xx, zz = x + (x2 - x) * m, z + (z2 - z) * m
                baixo.append(bm.verts.new((xx * k0 + t0[0], y0 - (bico if m else 0), zz * k0 + t0[1])))
                cima.append(bm.verts.new((xx * k1 * 0.97 + t1[0], y1, zz * k1 * 0.97 + t1[1])))
        N = n * 2
        dentro = [bm.verts.new((v.co.x * 0.9, y0 + beira, v.co.z * 0.9)) for v in baixo]
        esc = cores[-1]
        for i in range(n):
            a, b, c = i * 2, i * 2 + 1, (i * 2 + 2) % N
            k = r.choice(cores[:-1])
            for u, w in ((a, b), (b, c)):
                bm.faces.new((baixo[u], baixo[w], cima[w], cima[u])).material_index = k
                bm.faces.new((baixo[w], baixo[u], dentro[u], dentro[w])).material_index = esc
        bm.faces.new(cima).material_index = cores[0]
        bm.faces.new(dentro[::-1]).material_index = fundo or esc
        _guardar(p, bm, onde, rot, False)


def tijolos(p, volta_r, linhas, cores, semente, evita=(), tam=(0.42, 0.24), alto=0.06):
    """Pedras soltas que saltam da parede. volta_r(graus, y) dá o raio; 'evita' = [(graus, abertura, y0, y1)]."""
    r = random.Random(semente)
    for y, quantos in linhas:
        for i in range(quantos):
            a = (i + r.uniform(0.15, 0.85)) / quantos * 360
            if any(abs((a - g + 180) % 360 - 180) < ab and y0 - 0.15 < y < y1 + 0.15 for g, ab, y0, y1 in evita):
                continue
            raio = volta_r(a, y)
            g = math.radians(a)
            bloco(p, (math.sin(g) * raio, y, math.cos(g) * raio), (tam[0] * r.uniform(0.75, 1.2), tam[1] * r.uniform(0.85, 1.1), alto * 2), r.choice(cores), (0, a, r.uniform(-3, 3)), 0.03)


def parede_plana(p, dist, giro, pts, cores, semente, tam=(0.4, 0.22), alto=0.05):
    r = random.Random(semente)
    m = Matrix.Rotation(math.radians(giro), 4, 'Y')
    for x, y in pts:
        bloco(p, m @ Vector((x, y, dist)), (tam[0] * r.uniform(0.8, 1.2), tam[1], alto * 2), r.choice(cores), (0, giro, r.uniform(-3, 3)), 0.03)


def viga(p, a, b, g, cor):
    """Tábua reta entre dois pontos."""
    a, b = Vector(a), Vector(b)
    d = b - a
    rot = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    gx, gz = g if isinstance(g, tuple) else (g, g)
    f.bloco(p, (a + b) / 2, (gx, d.length, gz), cor, rot, 0)


# ---------- Móveis e enfeites ----------
def lampiao(c, x, y, z, k=1.0, gancho=0.0):
    fe = c.k('#3a3548')
    if gancho:
        viga(c.corpo, (x, y + 0.2 * k, z), (x, y + 0.2 * k + gancho, z), 0.035 * k, fe)
    cone(c.corpo, (x, y + 0.2 * k, z), 0.2 * k, 0.03 * k, 0.15 * k, fe, lados=6)
    cone(c.corpo, (x, y - 0.17 * k, z), 0.13 * k, 0.15 * k, 0.06 * k, fe, lados=6)
    cone(c.luz, (x, y, z), 0.11 * k, 0.14 * k, 0.3 * k, c.k('#ffd75a'), lados=6)


def livros(c, x0, x1, y, z, alto, semente, giro=0, meio=(0, 0, 0), fundo=0.24):
    """Fileira de livros em pé de x0 a x1."""
    r = random.Random(semente)
    m = Matrix.Translation(meio) @ Matrix.Rotation(math.radians(giro), 4, 'Y')
    x = x0
    while x < x1 - 0.06:
        w = min(r.uniform(0.09, 0.16), x1 - x)
        h = alto * r.uniform(0.72, 1)
        bloco(c.corpo, m @ Vector((x + w / 2, y + h / 2, z)), (w * 0.94, h, fundo), c.k(r.choice(('#e0483e', '#3f7fe0', '#f2b632', '#3fae68', '#9a5ae0', '#e8783a'))), (0, giro, 0))
        x += w


def estante(c, larg, alto, meio, giro, semente, n=3):
    m = Matrix.Translation(meio) @ Matrix.Rotation(math.radians(giro), 4, 'Y')
    md, me = c.k('#8a5230'), c.k('#5e3520')
    bloco(c.corpo, m @ Vector((0, alto / 2, -0.02)), (larg, alto, 0.05), me, (0, giro, 0))
    for s in (-1, 1):
        bloco(c.corpo, m @ Vector((s * larg / 2, alto / 2, 0.13)), (0.08, alto, 0.32), md, (0, giro, 0))
    for i in range(n + 1):
        y = 0.05 + i * (alto - 0.1) / n
        bloco(c.corpo, m @ Vector((0, y, 0.13)), (larg, 0.06, 0.32), md, (0, giro, 0))
        if i < n:
            livros(c, -larg / 2 + 0.06, larg / 2 - 0.06, y + 0.03, 0.13, (alto - 0.1) / n * 0.82, semente + i, giro, meio)


def vela_(c, x, y, z, k=1.0):
    cone(c.corpo, (x, y + 0.1 * k, z), 0.055 * k, 0.05 * k, 0.2 * k, c.k('#fff3d8'), lados=6)
    f.bola(c.luz, (x, y + 0.27 * k, z), (0.04 * k, 0.09 * k, 0.04 * k), c.k('#ffb52e'), (0, 0, 0), 6, 4)


def chama(c, x, y, z, k=1.0, cores=('#ff6a1e', '#ffb02e', '#fff0a0')):
    gota = lambda a, b, d: (a * (0.95 - 0.55 * b) if b > -0.2 else a, b, d * (0.95 - 0.55 * b) if b > -0.2 else d)
    for i, (r, h, dz) in enumerate(((0.34, 0.62, 0), (0.22, 0.42, 0.14), (0.12, 0.25, 0.25))):
        f.bola(c.luz, (x, y + h * k * 0.9, z + dz * k), (r * k, h * k, r * k * 0.8), c.k(cores[i]), (0, 0, 0), 8, 6, gota)
    for s in (-1, 1):
        f.bola(c.luz, (x + s * 0.27 * k, y + 0.34 * k, z), (0.16 * k, 0.36 * k, 0.16 * k), c.k(cores[0]), (0, 0, s * -14), 7, 5, gota)


def bau(c, x, y, z, giro=0, k=1.0):
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(giro), 4, 'Y')
    md, ou = c.k('#a45a2a'), c.k('#f5b92e')
    b = lambda q, t, cor, r=0, a=c.corpo: bloco(a, m @ Vector([v * k for v in q]), [v * k for v in t], cor, m.to_3x3().to_4x4() @ Matrix.Rotation(math.radians(r), 4, 'X'))
    b((0, 0.2, 0), (0.8, 0.4, 0.5), md)
    b((0, 0.62, -0.32), (0.8, 0.46, 0.13), md, -18)
    for s in (-1, 1):
        b((s * 0.28, 0.2, 0), (0.1, 0.43, 0.54), ou)
        b((s * 0.28, 0.62, -0.32), (0.1, 0.49, 0.17), ou, -18)
    b((0, 0.3, 0.26), (0.16, 0.18, 0.06), ou)
    f.bola(c.luz, m @ Vector((0, 0.4 * k, 0)), (0.34 * k, 0.16 * k, 0.2 * k), c.k('#ffd23a'), (0, 0, 0), 8, 5)


def barril(c, x, y, z, k=1.0, cheio=None):
    torno(c.corpo, redondo(9), [(0.24 * k, 0), (0.3 * k, 0.3 * k), (0.24 * k, 0.6 * k)], c.k('#b06c34'), (x, y, z), topo=c.k(cheio or '#7a4522'))
    for h in (0.14, 0.46):
        anel(c.corpo, (x, y + h * k, z), 0.283 * k, 0.03 * k, c.k('#5a5f78'), 9, lados=4)


def cogumelo(c, x, z, k=1.0, cor='#ee4a38', y=0.0):
    cone(c.corpo, (x, y + 0.22 * k, z), 0.15 * k, 0.1 * k, 0.45 * k, c.k('#fff0d4'), lados=8)
    f.bola(c.corpo, (x, y + 0.42 * k, z), (0.42 * k, 0.34 * k, 0.42 * k), c.k(cor), (0, 0, 0), 11, 7, lambda a, b, d: (a, max(b, -0.12), d))
    for i in range(5):
        a, e = i * 2.5, 0.35 + 0.28 * (i % 3)
        f.bola(c.corpo, (x + math.sin(a) * math.cos(e) * 0.39 * k, y + (0.42 + math.sin(e) * 0.33) * k, z + math.cos(a) * math.cos(e) * 0.39 * k), (0.075 * k, 0.05 * k, 0.075 * k), c.k('#fff6e4'), (0, 0, 0), 6, 4)


def moita(c, x, z, k=1.0, cores=('#3f9a3c', '#5cb848')):
    for dx, dy, dz, r, i in ((0, 0.2, 0, 0.36, 0), (0.3, 0.14, 0.08, 0.25, 1), (-0.27, 0.13, 0.1, 0.23, 1)):
        f.bola(c.corpo, (x + dx * k, dy * k, z + dz * k), (r * k, r * 0.85 * k, r * k), c.k(cores[i]), (0, 0, 0), 9, 6)


def flor(c, x, z, cor, k=1.0):
    f.bola(c.corpo, (x, 0.12 * k, z), (0.1 * k, 0.08 * k, 0.1 * k), c.k(cor), (0, 0, 0), 6, 4)


def cristal(p, c, onde, h, r, cores, rot=(0, 0, 0), lados=6):
    f.cristal(p, onde, h, r, [c.k(q) for q in cores], rot, lados)


def rochedo(c, onde, tam, tons, semente, rot=(0, 0, 0), musgo=None, afina=1.0, borda=0.08):
    """Pedra grande de desenho: faces de cima em outro tom (musgo ou pedra clara)."""
    ini = len(c.corpo)
    pedra(c.corpo, onde, tam, c.k(tons[0]), c.k(tons[1]), semente, rot, afina, borda, 0.1, 0.42)
    if musgo:
        for i in range(ini, len(c.corpo)):
            (a, b, d), k = c.corpo[i]
            n = (b - a).cross(d - a)
            if n.length and n.normalized().y > 0.62:
                c.corpo[i] = ([a, b, d], c.k(musgo))


def pele(tris, onde, eixo=(0, 0), folga=0.0):
    """Encosta um ponto na superfície: vem de fora, na direção do eixo, até bater na peça."""
    v, q = [], []
    for t, _ in tris:
        q.append((len(v), len(v) + 1, len(v) + 2))
        v += t
    arv = BVHTree.FromPolygons(v, q)
    r = []
    for x, y, z in onde:
        d = Vector((x - eixo[0], 0, z - eixo[1])).normalized()
        hit = arv.ray_cast(Vector((eixo[0], y, eixo[1])) + d * 9, -d)[0]
        r.append(tuple(hit + d * folga) if hit else (x, y, z))
    return r


def escorre(c, graus, y0, y1, g, cor, eixo=(0, 0), giro=0.0, n=8):
    """Filete (lava, musgo) que desce colado na pedra."""
    pts = []
    for i in range(n + 1):
        a = math.radians(graus + giro * i / n + 5 * math.sin(i * 1.7))
        pts.append((eixo[0] + math.sin(a), y0 + (y1 - y0) * i / n, eixo[1] + math.cos(a)))
    tubo(c.luz, pele(c.corpo, pts, eixo, 0.03), [g * 0.6, g, g * 0.85, g * 1.15, g * 0.4], cor, 6, n * 2)


MADEIRA, MAD_CL, MAD_ESC = '#a5622f', '#cf8a48', '#6d3d20'
REBOCO, REB_SOM = '#f6e3b8', '#e2c48c'
PEDRA, PED_CL, PED_ESC = '#8c93b4', '#b3b9d4', '#666c8e'


# ---------- 1. Aprendiz: casinha de reboco com o telhado em forma de chapéu de mago ----------
def vela():
    c = Casa('vela')
    k = c.k
    volta = quadrado(1.45, 1.25, 3, 0.2)
    torno(c.corpo, volta, [(1.12, 0), (1.1, 0.32)], k(PEDRA), topo=k(PED_CL), borda=0.05, claro=k(PED_CL))
    sala = torno_bm(quadrado(1.2, 1.0, 2, 0.1), [(1, 0.34), (1.06, 1.95)], k('#e8a35e', True), fundo=k('#a4643a', True), topo=k('#8a4f2c', True))
    vaos = [sala, vao(0.86, 1.5, 0.34, 1.25, 0.5, k(MADEIRA), 0), vao(0.82, 0.82, 1.2, 1.45, 0.5, k(MADEIRA), 90, True), vao(0.82, 0.82, 1.2, 1.45, 0.5, k(MADEIRA), -90, True), vao(0.8, 0.8, 1.2, 1.25, 0.5, k(MADEIRA), 180, True)]
    _guardar(c.corpo, torno_bm(volta, [(1.0, 0.3), (1.0, 1.0), (1.08, 2.1)], k(REBOCO)), (0, 0, 0), (0, 0, 0), False, 0, k(REBOCO), None, None, vaos)
    moldura(c.corpo, 0.95, 1.55, 0.34, 1.3, 0.085, k(MAD_ESC), 0, inc=-2)
    for g, d in ((90, 1.49), (-90, 1.49), (180, 1.29)):
        moldura(c.corpo, 0.88, 0.88, 1.2, d, 0.09, k(MADEIRA), g, True)
    for x in (-1.36, 1.36):  # vigas nos cantos
        for z in (-1.16, 1.16):
            viga(c.corpo, (x, 0.3, z), (x * 1.08, 2.1, z * 1.08), 0.2, k(MADEIRA))
    for s in (-1, 1):
        viga(c.corpo, (s * 0.62, 1.95, 1.33), (s * 1.3, 1.25, 1.29), 0.12, k(MADEIRA))
    # chapéu: aba larga, faixa de ouro com fivela e a ponta caída para o lado
    rx = quadrado(1.0, 0.9, 3, 0.36)
    torto = lambda y: (max(0, y - 3.1) ** 1.6 * 0.3, -max(0, y - 3.1) * 0.1)
    roxo = [k('#6a4be0'), k('#7a5cf0'), k('#5b3fd0'), k('#3d2a96')]
    torno(c.corpo, rx, [(2.02, 1.98), (2.1, 2.06), (1.42, 2.3)], k('#5b3fd0'), fundo=k('#3d2a96'))
    torno(c.corpo, rx, [(1.42, 2.22), (1.34, 2.55)], k('#f5b92e'))
    telhado(c.corpo, rx, [(1.42, 2.55), (1.08, 3.0), (0.8, 3.45), (0.54, 3.9), (0.31, 4.35), (0.1, 4.75)], roxo, 3, torto)
    bx, bz = torto(4.75)
    bola(c.corpo, (bx + 0.03, 4.8, bz), 0.17, k('#ffd23a'))
    bloco(c.corpo, (0, 2.39, 1.25), (0.5, 0.42, 0.1), k('#fff0a0'), (-12, 0, 0), 0.03)
    bloco(c.corpo, (0, 2.39, 1.3), (0.26, 0.2, 0.06), k('#5b3fd0'), (-12, 0, 0))
    for x, y, r in ((-0.55, 2.95, 0.16), (0.5, 3.3, 0.13)):  # estrelas pregadas no chapéu
        f.prisma(c.corpo, [(x + math.sin(i / 10 * TAU) * r * (1 if i % 2 == 0 else 0.45), y + math.cos(i / 10 * TAU) * r * (1 if i % 2 == 0 else 0.45)) for i in range(10)][::-1], 0.08, k('#ffd23a'), 1.19 - (y - 2.55) * 0.52, 0)
    # chaminé torta
    viga(c.corpo, (-1.05, 2.2, -0.75), (-1.12, 3.45, -0.8), 0.46, k(PEDRA))
    bloco(c.corpo, (-1.13, 3.5, -0.8), (0.62, 0.18, 0.62), k(PED_CL), (0, 0, 3), 0.04)
    # degrau, vaso de flores e lampião
    bloco(c.corpo, (0, 0.12, 1.62), (1.15, 0.24, 0.5), k(PED_CL), borda=0.05)
    lampiao(c, 0.78, 1.55, 1.52, 1.0, 0.1)
    for s in (-1, 1):
        cone(c.corpo, (s * 1.0, 0.17, 1.72), 0.15, 0.24, 0.34, k('#d8703a'), lados=8)
        bola(c.corpo, (s * 1.0, 0.44, 1.72), (0.25, 0.2, 0.25), k('#4aa840'))
        for i in range(4):
            bola(c.corpo, (s * 1.0 + math.sin(i * 1.6) * 0.17, 0.56, 1.74 + math.cos(i * 1.6) * 0.15), 0.075, k('#ff7ab0' if i % 2 else '#fff0a0'))
    # sala: cama, mesa com livro, caldeirão roxo e tapete
    bloco(c.corpo, (-0.72, 0.52, -0.3), (0.7, 0.3, 1.15), k(MADEIRA))
    bloco(c.corpo, (-0.72, 0.72, -0.15), (0.66, 0.16, 0.86), k('#3f7fe0'), borda=0.05)
    bloco(c.corpo, (-0.72, 0.74, -0.68), (0.5, 0.18, 0.26), k('#ffffff'), borda=0.05)
    bloco(c.corpo, (0.28, 0.92, -0.72), (0.9, 0.08, 0.46), k(MAD_CL))
    for x in (-0.08, 0.64):
        bloco(c.corpo, (x, 0.6, -0.72), (0.09, 0.56, 0.36), k(MADEIRA))
    bloco(c.corpo, (0.16, 1.0, -0.7), (0.4, 0.07, 0.3), k('#fff3d8'), (12, 0, 0))
    vela_(c, 0.55, 0.96, -0.72)
    f.bola(c.corpo, (0.78, 0.62, 0.25), (0.3, 0.27, 0.3), k('#3a3548'), (0, 0, 0), 10, 6, lambda a, b, d: (a, min(b, 0.55), d))
    cone(c.luz, (0.78, 0.785, 0.25), 0.22, 0.22, 0.04, k('#c07aff'), lados=9)
    cone(c.dentro, (0.05, 0.36, 0.3), 0.52, 0.52, 0.03, k('#e0483e'), lados=14)
    cone(c.dentro, (0.05, 0.375, 0.3), 0.34, 0.34, 0.03, k('#ffd23a'), lados=12)
    return c


# ---------- 2. Coruja: torre de madeira com a cara de uma coruja; os olhos são as janelas ----------
def coruja():
    c = Casa('coruja')
    k = c.k
    red = redondo(12)
    _guardar(c.corpo, torno_bm(red, [(1.3, 0), (1.2, 0.5), (1.02, 0.95)], k(PEDRA), topo=k(PED_CL)), (0, 0, 0), (0, 0, 0), False, 0, 0, None, None,
             [torno_bm(redondo(10), [(0.8, 0.12), (0.8, 1.2)], k('#c98a4e', True), fundo=k('#7a4522', True)), vao(0.84, 1.6, 0.12, 1.0, 0.7, k(MADEIRA))])
    tijolos(c.corpo, lambda a, y: 1.28 - y * 0.27, ((0.24, 8), (0.6, 7)), [k(PED_CL), k(PED_ESC)], 4, ((0, 30, 0, 1),))
    # tronco de tábuas
    tab = [k('#b8743c'), k('#a5622f'), k('#c5834a')]
    for i in range(12):
        a = (i + 0.5) / 12 * TAU
        if i in (0, 11):
            continue
        viga(c.corpo, (math.sin(a) * 0.93, 0.9, math.cos(a) * 0.93), (math.sin(a) * 0.86, 3.3, math.cos(a) * 0.86), 0.47, tab[i % 3])
    sala = torno_bm(redondo(10), [(0.68, 0.2), (0.66, 3.1)], k('#c98a4e', True), fundo=k('#7a4522', True), topo=k('#7a4522', True))
    _guardar(c.corpo, torno_bm(red, [(0.98, 0.1), (0.9, 3.3)], k('#a5622f')), (0, 0, 0), (0, 0, 0), False, 0, 0, None, None, [sala, vao(0.8, 1.55, 0.2, 0.95, 0.5, k(MADEIRA))])
    moldura(c.corpo, 0.9, 1.62, 0.2, 1.1, 0.09, k(MAD_ESC), 0)
    for y in (1.95, 3.05):
        anel(c.corpo, (0, y, 0), 1.12, 0.07, k(MAD_ESC), 14)
    # escada de mão lá dentro e sacos de grãos
    for s in (-1, 1):
        viga(c.corpo, (s * 0.2, 0.2, -0.42), (s * 0.2, 2.9, -0.5), 0.07, k(MAD_CL))
    for i in range(6):
        bloco(c.corpo, (0, 0.45 + i * 0.3, -0.42), (0.42, 0.06, 0.06), k(MAD_CL))
    bola(c.corpo, (0.4, 0.42, 0.1), (0.24, 0.28, 0.22), k('#e8c98a'))
    # varanda com poleiro
    torno(c.corpo, red, [(1.1, 3.05), (1.72, 3.38), (1.75, 3.52)], k(MADEIRA), topo=k(MAD_CL), fundo=k(MAD_ESC))
    # cabeça: ovo gordo de tábuas claras, oco
    cab = redondo(16)
    perfil = [(1.28, 3.5), (1.44, 4.05), (1.42, 4.7), (1.2, 5.25)]
    oco = torno_bm(redondo(12), [(1.08, 3.56), (1.22, 4.1), (1.18, 4.7), (0.95, 5.1)], k('#d9984f', True), fundo=k('#8a4f2c', True), topo=k('#8a4f2c', True))
    olhos = [vao(0.98, 1.02, 4.42, 1.3, 0.55, k('#ffcf4a'), g, True) for g in (-27, 27)]
    lados = [vao(0.7, 1.0, 3.75, 1.35, 0.5, k(MADEIRA), g) for g in (120, 240)]
    _guardar(c.corpo, torno_bm(cab, perfil, k('#c5834a'), topo=k('#a5622f')), (0, 0, 0), (0, 0, 0), False, 0, 0, None, None, [oco, *olhos, *lados])
    for g in (-27, 27):
        moldura(c.corpo, 1.12, 1.16, 4.42, 1.36, 0.15, k('#fff0cc'), g, True)
        moldura(c.corpo, 0.9, 0.92, 4.42, 1.4, 0.07, k('#f5a42e'), g, True)
    for g in (120, 240):
        moldura(c.corpo, 0.78, 1.05, 3.75, 1.42, 0.07, k(MAD_ESC), g)
    f.bola(c.corpo, (0, 4.05, 1.5), (0.2, 0.34, 0.22), k('#f5a42e'), (14, 0, 0), 8, 6, lambda a, b, d: (a * (0.6 + 0.4 * b), b, d * (0.7 + 0.3 * b)))
    for i in range(3):  # penas do peito, como escamas
        for j in range(3 - i % 2):
            a = (j - (2 - i % 2) / 2) * 17
            g = math.radians(a)
            f.pena(c.corpo, (math.sin(g) * 1.36, 3.98 - i * 0.16, math.cos(g) * 1.36), 0.3, 0.14, k('#fff0cc' if (i + j) % 2 else '#f0cf96'), (-8, a, 0), 0.05, 7, 5)
    # telhado de palha com duas orelhas
    palha = [k('#8a5cd0'), k('#9a6ce0'), k('#7a4cc0'), k('#4f2e88')]
    telhado(c.corpo, redondo(12), [(1.86, 5.0), (1.46, 5.45), (0.98, 5.9), (0.5, 6.28), (0.08, 6.6)], palha, 5)
    for s in (-1, 1):
        f.bola(c.corpo, (s * 1.22, 5.75, 0.55), (0.36, 0.78, 0.26), k('#7a4cc0'), (14, 0, s * -24), 9, 7, lambda a, b, d: (a * (0.75 - 0.6 * b), b, d * (0.75 - 0.5 * b)))
        f.bola(c.corpo, (s * 1.2, 5.68, 0.72), (0.2, 0.5, 0.16), k('#ffcf8a'), (14, 0, s * -24), 7, 5, lambda a, b, d: (a * (0.75 - 0.6 * b), b, d))
    bola(c.corpo, (0, 6.66, 0), 0.15, k('#ffd23a'))
    # ninho de palha dentro e casinhas de passarinho do lado de fora
    anel(c.corpo, (0, 3.7, -0.2), 0.55, 0.15, k('#e8b84e'), 12)
    for x in (-0.18, 0.2):
        bola(c.corpo, (x, 3.8, -0.2), (0.17, 0.22, 0.17), k('#fffaf0'))
    lampiao(c, 0, 5.0, 0.1, 0.9)
    for x, z, cor, y in ((1.75, 0.5, '#e0483e', 1.35), (-1.8, 0.3, '#3f9ae0', 1.05)):
        viga(c.corpo, (x, 0, z), (x, y, z), 0.12, k(MAD_ESC))
        bloco(c.corpo, (x, y + 0.24, z), (0.46, 0.48, 0.46), k('#fff0cc'))
        torno(c.corpo, quadrado(1, 1, 1), [(0.62, y + 0.45), (0.04, y + 0.85)], k(cor), (x, 0, z), (0, 45, 0))
        cone(c.corpo, (x, y + 0.26, z + 0.235), 0.1, 0.1, 0.03, k('#3a2418'), (90, 0, 0), 8)
    bloco(c.corpo, (0, 0.1, 1.42), (1.05, 0.2, 0.5), k(PED_CL), borda=0.05)
    return c


# ---------- 3. Golem: mina de ardósia com cristais saindo da montanha ----------
def golem():
    c = Casa('golem')
    k = c.k
    A = ('#6f7aa0', '#98a3c8')
    B = ('#58628a', '#7f8ab0')
    V = '#57a344'
    for onde, tam, t, sem, rot, m in (
            ((-1.75, 0.95, -0.2), (1.8, 2.1, 2.7), A, 3, (0, 10, 4), V), ((1.75, 0.85, -0.15), (1.8, 1.9, 2.7), B, 9, (0, -12, -4), V),
            ((0, 1.35, -1.75), (3.7, 2.8, 1.7), A, 14, (0, 3, 0), V), ((0.0, 2.55, -0.35), (2.9, 1.1, 2.6), B, 21, (3, -4, 2), None),
            ((-0.15, 3.35, -0.7), (2.1, 0.95, 1.9), A, 27, (0, 12, -3), V), ((-2.35, 0.4, 1.15), (0.95, 0.85, 0.9), B, 31, (0, 20, 0), V), ((2.4, 0.35, 1.2), (0.85, 0.75, 0.8), A, 33, (0, -20, 0), None)):
        rochedo(c, onde, tam, t, sem, rot, m)
    rochedo(c, (-0.9, 0.7, -2.75), (1.9, 1.5, 1.0), B, 36, (0, 8, 3), V)
    rochedo(c, (1.35, 0.5, -2.7), (1.3, 1.05, 0.9), A, 38, (0, -14, 0), None)
    # túnel escuro
    bloco(c.dentro, (0, 0.04, 0.0), (1.8, 0.04, 2.6), k('#4a4468'))
    bloco(c.dentro, (0, 1.05, -0.92), (1.8, 2.1, 0.06), k('#352f58'))
    for s in (-1, 1):
        bloco(c.dentro, (s * 0.88, 1.05, 0.0), (0.06, 2.1, 2.0), k('#453e6c'))
    # escoras
    for z, e in ((1.22, 1.0), (0.25, 0.92)):
        for s in (-1, 1):
            viga(c.corpo, (s * 0.86 * e, 0, z), (s * 0.74 * e, 2.05 * e, z), 0.28 * e, k(MADEIRA))
        bloco(c.corpo, (0, 2.12 * e, z), (2.15 * e, 0.3 * e, 0.34 * e), k(MAD_CL), (0, 0, 2), 0.04)
    for s in (-1, 1):
        viga(c.corpo, (s * 0.78, 1.45, 1.24), (s * 0.36, 2.0, 1.24), 0.14, k(MAD_ESC))
    bloco(c.corpo, (0, 2.55, 1.3), (1.15, 0.55, 0.12), k('#cf8a48'), (0, 0, -4), 0.03)  # placa com picareta
    viga(c.corpo, (-0.3, 2.38, 1.4), (0.25, 2.72, 1.4), 0.07, k(MAD_ESC))
    tubo(c.corpo, [(0.0, 2.78, 1.41), (0.24, 2.7, 1.41), (0.36, 2.45, 1.41)], [0.02, 0.06, 0.015], k('#e6ebff'), 5)
    # trilhos e carrinho cheio de cristais
    for s in (-1, 1):
        bloco(c.corpo, (s * 0.38, 0.13, 1.7), (0.1, 0.1, 3.6), k('#a9b0cc'))
    for i in range(8):
        bloco(c.corpo, (0, 0.05, 0.1 + i * 0.47), (1.1, 0.1, 0.2), k(MAD_ESC))
    volta = quadrado(0.5, 0.62, 1)
    torno(c.corpo, [(-0.5, 0.62), (0.5, 0.62), (0.5, -0.62), (-0.5, -0.62)], [(0.8, 0.36), (1.08, 0.95)], k('#e8783a'), (0, 0, 2.3), topo=k('#4a3a50'))
    for z in (1.72, 2.88):
        bloco(c.corpo, (0, 0.93, z), (1.14, 0.12, 0.12), k('#5a5f78'))
    for s in (-1, 1):
        bloco(c.corpo, (s * 0.54, 0.93, 2.3), (0.12, 0.12, 1.28), k('#5a5f78'))
        for z in (1.98, 2.62):
            cone(c.corpo, (s * 0.42, 0.28, z), 0.2, 0.2, 0.12, k('#4a4f68'), (0, 0, 90), 9)
    az, rs, am = ('#5fe8ff', '#2fb0f0', '#b8f8ff'), ('#ff7ae0', '#d84ac0', '#ffc0f4'), ('#ffd23a', '#f0a020', '#fff0a0')
    for x, z, h, r, cor, rot in ((0, 2.3, 0.75, 0.2, az, (0, 0, 6)), (-0.26, 2.05, 0.6, 0.16, rs, (-10, 0, 22)), (0.27, 2.55, 0.6, 0.17, rs, (12, 0, -20)), (-0.22, 2.65, 0.5, 0.15, am, (16, 0, 16)), (0.25, 2.0, 0.5, 0.15, az, (-14, 0, -18))):
        cristal(c.luz, c, (x, 0.85, z), h, r, cor, rot)
    # veios no fundo do túnel e cristais grandes na montanha
    for x, y, h, cor, g in ((-0.35, 0.35, 0.7, az, 14), (0.15, 0.1, 0.95, rs, -8), (0.5, 0.5, 0.55, az, -30), (-0.1, 1.15, 0.5, am, 30)):
        cristal(c.luz, c, (x, y, -0.8), h, h * 0.24, cor, (40, 0, g))
    for x, y, z, h, cor, rot in ((0.5, 3.6, -0.7, 1.5, az, (0, 0, -10)), (1.0, 3.3, -0.4, 1.0, rs, (10, 0, -30)), (0.1, 3.7, -0.35, 0.85, az, (18, 0, 12)), (-1.95, 1.75, 0.1, 1.0, rs, (12, 0, 18)), (-2.3, 1.55, -0.2, 0.7, az, (0, 0, 34)), (2.1, 1.5, 0.3, 0.8, am, (16, 0, -20)), (0.35, 0.8, -2.75, 1.5, rs, (-22, 0, -8)), (0.75, 0.7, -2.9, 1.0, az, (-30, 0, -26)), (-1.0, 1.35, -2.8, 0.9, az, (-20, 0, 14))):
        cristal(c.luz, c, (x, y, z), h, h * 0.22, cor, rot)
    lampiao(c, -0.62, 1.55, 1.5, 0.9, 0.2)
    # picareta e pá encostadas
    viga(c.corpo, (1.25, 0, 1.75), (1.12, 1.15, 1.45), 0.09, k(MAD_CL))
    tubo(c.corpo, [(0.75, 1.0, 1.55), (1.1, 1.18, 1.46), (1.5, 1.0, 1.4)], [0.02, 0.085, 0.02], k('#c3cae4'), 5)
    return c


# ---------- 4. Salamandra: forja com o forno em forma de cúpula e chaminé de fogo ----------
def sala():
    c = Casa('sala')
    k = c.k
    torno(c.corpo, quadrado(2.0, 1.65, 3, 0.2), [(1.03, 0), (1, 0.2)], k('#6a5f78'), topo=k('#8f849c'), borda=0.04, claro=k('#a89cb4'))
    # forno: cúpula de tijolos com boca acesa
    tij = redondo(12)
    boca = vao(0.95, 0.95, 0.42, 0.9, 0.6, k('#ff8a2a', True))
    miolo = torno_bm(redondo(10), [(0.72, 0.42), (0.7, 1.0), (0.4, 1.45)], k('#ff6a1e', True), fundo=k('#ffb02e', True), topo=k('#d8401a', True))
    _guardar(c.corpo, torno_bm(tij, [(1.02, 0.15), (1.05, 0.8), (0.88, 1.4), (0.5, 1.85), (0.42, 2.0)], k('#c8553a')), (0.75, 0, -0.65), (0, 0, 0), False, 0, 0, None, None, [miolo, boca])
    ini = len(c.corpo)
    tijolos(c.corpo, lambda a, y: (1.05 if y < 0.85 else 1.05 - (y - 0.85) * 0.42), ((0.42, 8), (0.78, 9), (1.14, 7), (1.45, 6)), [k('#e07448'), k('#a8402e'), k('#d8643e')], 8, ((0, 38, 0, 1.4),), (0.4, 0.22))
    d = Vector((0.75, 0, -0.65))
    for i in range(ini, len(c.corpo)):
        c.corpo[i] = ([v + d for v in c.corpo[i][0]], c.corpo[i][1])
    ini = len(c.corpo)
    moldura(c.corpo, 1.08, 1.02, 0.42, 1.02, 0.12, k('#5a5068'))
    for i in range(ini, len(c.corpo)):
        c.corpo[i] = ([v + d for v in c.corpo[i][0]], c.corpo[i][1])
    chama(c, 0.75, 0.45, -0.35, 0.75)
    # chaminé alta com fogo no topo
    torno(c.corpo, redondo(8), [(0.5, 1.8), (0.4, 2.6), (0.36, 4.1), (0.52, 4.25), (0.52, 4.5)], k('#a8402e'), (0.75, 0, -0.65), topo=k('#3a2430'))
    for y in (2.75, 3.75):
        anel(c.corpo, (0.75, y, -0.65), 0.42 - (y - 2.6) * 0.02, 0.07, k('#5a5068'), 10)
    chama(c, 0.75, 4.4, -0.65, 0.62)
    # telheiro: quatro postes e telhado de telhas vermelhas só do lado da bigorna, com a chaminé passando ao lado
    for x, z in ((-1.75, 1.3), (-1.75, -1.35), (1.8, 1.3)):
        viga(c.corpo, (x, 0.15, z), (x, 2.35, z), 0.27, k(MADEIRA))
        bloco(c.corpo, (x, 0.28, z), (0.42, 0.3, 0.42), k('#8f849c'), borda=0.04)
    bloco(c.corpo, (0.02, 2.32, 1.3), (4.0, 0.26, 0.28), k(MAD_CL), borda=0.04)
    bloco(c.corpo, (-1.75, 2.32, 0), (0.28, 0.26, 3.1), k(MAD_CL), borda=0.04)
    for s in (-1, 1):
        viga(c.corpo, (-1.72 if s < 0 else 1.76, 1.75, 1.3), (s * 1.15, 2.25, 1.3), 0.13, k(MAD_ESC))
    telha = [k('#e2603a'), k('#f0753e'), k('#cf4e34'), k('#8a2a28')]
    for lado, n, z0 in ((1, 4, 1.95), (-1, 4, -2.0)):  # duas águas de telhas grandes
        for i in range(n):
            y0, zz = 2.36 + i * 0.27, z0 * (1 - i / n * 0.98)
            for j in range(6):
                x = -1.92 + j * 0.74 + (0.12 if i % 2 else -0.04)
                f.bloco(c.corpo, (x, y0 + 0.1, zz * 0.86), (0.72, 0.1, 0.66), telha[(i * 5 + j * 3) % 3], (lado * 31, 0, 0), 0.03)
    viga(c.corpo, (-2.3, 3.47, 0), (2.2, 3.47, 0), 0.2, k('#8a2a28'))
    # bigorna em cima do tronco, com a espada em brasa
    cone(c.corpo, (-0.7, 0.4, 0.45), 0.36, 0.33, 0.45, k(MADEIRA), lados=9)
    bloco(c.corpo, (-0.7, 0.72, 0.45), (0.44, 0.2, 0.3), k('#4a4f68'))
    bloco(c.corpo, (-0.7, 0.92, 0.45), (0.9, 0.24, 0.4), k('#6f7694'), borda=0.05, claro=k('#a9b0cc'))
    cone(c.corpo, (-1.3, 0.94, 0.45), 0.02, 0.13, 0.42, k('#6f7694'), (0, 0, -90), 7)
    bloco(c.luz, (-0.6, 1.08, 0.48), (0.95, 0.07, 0.15), k('#ff8a2a'), (0, 16, 0))
    bloco(c.corpo, (-0.1, 1.08, 0.34), (0.08, 0.1, 0.4), k('#f5b92e'), (0, 16, 0))
    viga(c.corpo, (-0.95, 1.08, 0.75), (-0.6, 1.5, 1.05), 0.08, k(MAD_CL))
    bloco(c.corpo, (-0.98, 1.12, 0.72), (0.3, 0.22, 0.2), k('#8d93ab'), (0, -35, 40))
    # fole, barril de água, suporte de espadas e escudo na viga
    torno(c.corpo, redondo(8), [(0.36, 0), (0.42, 0.12), (0.28, 0.24), (0.42, 0.36), (0.36, 0.48)], k('#a5522f'), (-0.65, 0.2, -0.95), topo=k('#cf8a48'))
    tubo(c.corpo, [(-0.35, 0.45, -0.9), (-0.1, 0.5, -0.8)], [0.1, 0.06], k('#5a5f78'), 6)
    barril(c, 1.45, 0.2, 0.85, 1.05, '#4ab0f0')
    bloco(c.corpo, (-1.72, 1.15, -0.4), (0.1, 0.12, 1.3), k(MAD_CL))
    for i in range(3):
        z = -0.85 + i * 0.42
        bloco(c.corpo, (-1.6, 0.85, z), (0.06, 0.95, 0.14), k('#dfe6ff'))
        bloco(c.corpo, (-1.6, 1.35, z), (0.09, 0.09, 0.32), k('#f5b92e'))
        bloco(c.corpo, (-1.6, 1.52, z), (0.08, 0.26, 0.09), k('#5e3520'))
    f.prisma(c.corpo, [(-0.36, 0.32), (-0.34, -0.1), (0, -0.46), (0.34, -0.1), (0.36, 0.32)], 0.12, k('#3f7fe0'), 1.5, 0.05, k('#ffd23a'))
    return c


# ---------- 5. Fantasma: biblioteca com um livro aberto gigante no lugar do telhado ----------
def fantasma():
    c = Casa('fantasma')
    k = c.k
    W, D, H = 2.15, 1.5, 2.5
    torno(c.corpo, [(-W, D), (W, D), (W, -D), (-W, -D)], [(1.1, 0), (1.07, 0.24)], k(PEDRA), topo=k(PED_CL), borda=0.04, claro=k(PED_CL))
    cx = lambda w, d: [(-w, d), (w, d), (w, -d), (-w, -d)]
    sala_ = torno_bm(cx(W - 0.22, D - 0.22), [(1, 0.26), (1, H - 0.05)], k('#8a6ad8', True), fundo=k('#a4643a', True), topo=k('#5a3a9a', True))
    vaos = [sala_, vao(1.25, 1.85, 0.26, D, 0.5, k('#fff0cc')), *[vao(0.72, 1.5, 0.6, W, 0.5, k('#fff0cc'), g) for g in (90, -90)]]
    b = []
    for x in (-1.38, 1.38):
        v = vao(0.72, 1.5, 0.6, D, 0.5, k('#fff0cc'))
        bmesh.ops.translate(v, verts=v.verts, vec=(x, 0, 0))
        vaos.append(v)
        moldura(b, 0.8, 1.55, 0.6, D + 0.04, 0.075, k('#7a5ad0'))
        c.corpo += [([q + Vector((x, 0, 0)) for q in t], n) for t, n in b]
        b.clear()
    _guardar(c.corpo, torno_bm(cx(W, D), [(1, 0.2), (1, H)], k('#c2b8ea')), (0, 0, 0), (0, 0, 0), False, 0, 0, None, None, vaos)
    moldura(c.corpo, 1.36, 1.92, 0.26, D + 0.05, 0.11, k('#5b3fb0'))
    for g in (90, -90):
        moldura(c.corpo, 0.8, 1.55, 0.6, W + 0.04, 0.075, k('#7a5ad0'), g)
    # colunas dos cantos: pilhas de livros gigantes
    cor = ('#e0483e', '#3f9ae0', '#f2b632', '#3fae68', '#9a5ae0', '#ff8a4a')
    r = random.Random(12)
    for i, (x, z) in enumerate(((-W, D), (W, D), (W, -D), (-W, -D))):
        y = 0.2
        for j in range(6):
            h, g, q = (0.42, 0.36, 0.4)[j % 3], r.uniform(-11, 11), k(cor[(i * 2 + j) % 6])
            m = Matrix.Translation((x, y + h / 2, z)) @ Matrix.Rotation(math.radians(g), 4, 'Y')
            bloco(c.corpo, m @ Vector((0, 0, 0)), (0.6, h - 0.12, 0.72), k('#fff3d8'), (0, g, 0))
            for s in (-1, 1):
                bloco(c.corpo, m @ Vector((0, s * (h / 2 - 0.04), 0)), (0.74, 0.08, 0.84), q, (0, g, 0))
            bloco(c.corpo, m @ Vector(((-0.33 if x > 0 else 0.33) * -1, 0, 0)), (0.09, h, 0.84), q, (0, g, 0))
            y += h
    # telhado: livro aberto virado para baixo, capa vinho com cantos de ouro e as folhas aparecendo
    capa, folha, folha2 = k('#c8325a'), k('#fff3d8'), k('#ecd6a4')
    for s in (-1, 1):
        m = Matrix.Translation((0, 4.02, 0)) @ Matrix.Rotation(math.radians(s * -32), 4, 'Z')
        q = m.to_3x3().to_4x4()
        for i in range(3):
            bloco(c.corpo, m @ Vector((s * (1.42 - i * 0.03), -0.15 - i * 0.13, 0)), (2.72 - i * 0.12, 0.12, 3.75 - i * 0.12), folha if i % 2 == 0 else folha2, q)
        bloco(c.corpo, m @ Vector((s * 1.52, 0.0, 0)), (3.08, 0.17, 4.15), capa, q, 0.05, k('#ff5a7e'))
        for z in (-1.85, 1.85):
            bloco(c.corpo, m @ Vector((s * 2.8, 0.02, z)), (0.62, 0.24, 0.56), k('#f5b92e'), q, 0.04, k('#ffe27a'))
        bloco(c.corpo, m @ Vector((s * 1.5, 0.1, 0)), (1.7, 0.06, 2.6), k('#a8244a'), q)
        f.cristal(c.corpo, m @ Vector((s * 1.5, 0.1, 0)), 0.18, 0.5, [k('#f5b92e'), k('#ffd75a')], q, 4)
    tubo(c.corpo, [(0, 4.08, -2.1), (0, 4.08, 2.1)], [0.22], k('#a8244a'), 8, 1)
    for z in (-1.4, 0, 1.4):
        anel(c.corpo, (0, 4.08, z), 0.24, 0.05, k('#f5b92e'), 10, (90, 0, 0))
    tubo(c.corpo, [(0, 4.0, 2.08), (0.05, 3.55, 2.25), (0, 3.05, 2.2)], [0.09, 0.1, 0.12], k('#f5b92e'), 4)  # fita marca-página
    # frontão atrás das folhas
    f.prisma(c.corpo, [(-2.1, 2.45), (2.1, 2.45), (0, 3.75)], 0.16, k('#c2b8ea'), 1.42, 0)
    f.prisma(c.corpo, [(-2.1, 2.45), (2.1, 2.45), (0, 3.75)], 0.16, k('#c2b8ea'), -1.42, 0)
    cone(c.luz, (0, 2.92, 1.52), 0.33, 0.33, 0.08, k('#8ff2e4'), (90, 0, 0), 12)
    anel(c.corpo, (0, 2.92, 1.52), 0.36, 0.07, k('#5b3fb0'), 14, (90, 0, 0))
    for z in (1.5, -1.5):
        bloco(c.corpo, (0, 2.46, z), (3.7, 0.16, 0.2), k('#5b3fb0'), borda=0.03)
    cone(c.luz, (0, 2.95, -1.52), 0.36, 0.36, 0.08, k('#8ff2e4'), (90, 0, 0), 12)
    anel(c.corpo, (0, 2.95, -1.52), 0.4, 0.075, k('#5b3fb0'), 14, (90, 0, 0))
    vit = [k(q) for q in ('#ff7ab0', '#ffd23a', '#5fc8ff', '#8ae070')]
    for i, x in enumerate((-1.1, 0, 1.1)):  # vitrais nas costas
        b = []
        moldura(b, 0.72, 1.5, 0.6, 1.54, 0.075, k('#7a5ad0'), 180)
        c.corpo += [([q + Vector((x, 0, 0)) for q in t], n) for t, n in b]
        for j in range(6):
            bloco(c.luz, (x + (j % 2 - 0.5) * 0.33, 0.83 + (j // 2) * 0.42, -1.5), (0.29, 0.37, 0.06), vit[(i + j) % 4])
    # dentro: estantes, mesa, livros voando e candelabro
    estante(c, 1.5, 2.0, (0, 0.26, -1.22), 0, 40)
    for s in (-1, 1):
        estante(c, 0.85, 1.9, (s * 1.45, 0.26, -1.22), 0, 50 + s, 3)
    bloco(c.corpo, (0.95, 0.72, 0.1), (0.95, 0.09, 0.6), k(MAD_CL))
    cone(c.corpo, (0.95, 0.48, 0.1), 0.2, 0.1, 0.45, k(MADEIRA), lados=7)
    bola(c.corpo, (0.75, 1.0, 0.1), 0.22, k('#4ab0f0'), seg=9)
    vela_(c, 1.22, 0.76, 0.15)
    for x, y, z, g, q in ((-0.95, 1.45, 0.35, 24, '#ffd23a'), (0.15, 1.85, 0.2, -18, '#ff7ab0'), (-0.35, 1.15, -0.35, 10, '#5fe8ff')):  # livros abertos no ar
        for s in (-1, 1):
            bloco(c.corpo, (x + s * 0.16, y + 0.045, z), (0.33, 0.05, 0.42), k('#fff3d8'), (14, g, s * 20))
            bloco(c.corpo, (x + s * 0.17, y, z), (0.36, 0.04, 0.47), k(q), (14, g, s * 20))
    bloco(c.dentro, (0, 0.275, 0.4), (1.3, 0.03, 1.5), k('#c8325a'))
    bloco(c.corpo, (0, 0.12, 1.95), (1.7, 0.24, 0.6), k(PED_CL), borda=0.05)
    lampiao(c, -0.98, 2.05, 1.72, 0.85)
    lampiao(c, 0.98, 2.05, 1.72, 0.85)
    # livro gigante caído ao lado, com outro em cima
    bloco(c.corpo, (2.65, 0.2, 1.9), (0.9, 0.24, 0.7), k('#fff3d8'), (0, 24, 0))
    for y in (0.05, 0.35):
        bloco(c.corpo, (2.65, y, 1.9), (1.0, 0.08, 0.8), k('#3fae68'), (0, 24, 0))
    return c


# ---------- 6. Wyrm: santuário de cristal ----------
def wyrm():
    c = Casa('wyrm')
    k = c.k
    six = redondo(6)
    marm, mcl, mesc = k('#7f8cd0'), k('#a7b3ea'), k('#5f6aaa')
    for r, y0, y1 in ((2.75, 0, 0.26), (2.35, 0.26, 0.52), (1.95, 0.52, 0.78)):
        torno(c.corpo, six, [(r, y0), (r - 0.04, y1)], mesc if y0 == 0 else marm, topo=mcl, borda=0.04, claro=mcl)
    for i in range(6):  # runas acesas no piso
        a = (i + 0.5) / 6 * TAU
        bloco(c.luz, (math.sin(a) * 1.38, 0.79, math.cos(a) * 1.38), (0.6, 0.03, 0.12), k('#5fe8ff'), (0, math.degrees(a), 0))
    # seis costelas de marfim que sobem e se curvam para dentro, como asas de dragão
    for i in range(6):
        if i == 0:
            continue
        a = i / 6 * TAU
        s, q = math.sin(a), math.cos(a)
        tubo(c.corpo, [(s * 2.0, 0.5, q * 2.0), (s * 2.35, 1.7, q * 2.35), (s * 2.0, 3.1, q * 2.0), (s * 1.15, 4.0, q * 1.15)], [0.3, 0.25, 0.18, 0.02], mcl, 7, 8)
        pedra(c.corpo, (s * 2.05, 0.72, q * 2.05), (0.8, 0.5, 0.8), mesc, marm, 40 + i, (0, math.degrees(a), 0))
        cristal(c.luz, c, (s * 2.62, 1.62, q * 2.62), 0.55, 0.14, ('#5fe8ff', '#2fb0f0', '#b8f8ff'), (q * 38, 0, -s * 38))
    # cristal do meio, flutuando, com um anel de ouro
    az = ['#5fe8ff', '#38bdf2', '#b8f8ff', '#8a7aff', '#7fe0ff', '#4a9af0']
    cristal(c.luz, c, (0, 2.55, 0), 1.75, 0.72, az)
    cristal(c.luz, c, (0, 2.6, 0), 1.05, 0.62, az, (180, 0, 0))
    anel(c.corpo, (0, 2.55, 0), 1.12, 0.075, k('#f5b92e'), 20, (12, 0, 10))
    for i in range(3):
        a = i / 3 * TAU + 0.4
        bola(c.corpo, Matrix.Rotation(math.radians(12), 4, 'X') @ Vector((math.sin(a) * 1.12, 0, math.cos(a) * 1.12)) + Vector((0, 2.55, 0)), 0.15, k('#ffe27a'))
    # pedestal e geodo atrás
    torno(c.corpo, six, [(0.62, 0.78), (0.42, 0.95), (0.42, 1.12), (0.66, 1.28)], marm, topo=k('#5b6bd0'))
    for x, z, h, cor, rot in ((-1.1, -2.0, 2.3, ('#a06af8', '#7a4ae0', '#d0b0ff'), (-10, 0, 16)), (0.9, -2.2, 2.7, ('#5fe8ff', '#2fb0f0', '#b8f8ff'), (-12, 0, -12)), (0.0, -2.5, 1.8, ('#ff7ae0', '#d84ac0', '#ffc0f4'), (-18, 0, 3)), (-1.75, -1.7, 1.2, ('#5fe8ff', '#2fb0f0', '#b8f8ff'), (-8, 0, 34)), (1.75, -1.85, 1.3, ('#a06af8', '#7a4ae0', '#d0b0ff'), (-10, 0, -34))):
        cristal(c.luz, c, (x, 0.1, z), h, h * 0.18, cor, rot)
    for s in (-1, 1):  # braseiros na entrada
        torno(c.corpo, redondo(8), [(0.26, 0), (0.16, 0.2), (0.14, 0.7), (0.34, 0.95), (0.36, 1.05)], k('#f5b92e'), (s * 1.25, 0.2, 2.35), topo=k('#3a3060'))
        chama(c, s * 1.25, 1.2, 2.35, 0.42, ('#4a8aff', '#7fe0ff', '#ffffff'))
    bloco(c.corpo, (0, 0.1, 2.75), (1.4, 0.2, 0.6), mcl, borda=0.05)
    return c


# ---------- 7. Estrela: observatório de cúpula azul com luneta de latão ----------
def estrela():
    c = Casa('estrela')
    k = c.k
    red = redondo(16)
    par, som = k('#f0e4c8'), k('#d8c49a')
    torno(c.corpo, red, [(2.05, 0), (1.98, 0.34)], k('#5a6bb8'), topo=k('#8a9ae0'), borda=0.04, claro=k('#8a9ae0'))
    oco = torno_bm(redondo(12), [(1.58, 0.36), (1.52, 2.62)], k('#4a5ad0', True), fundo=k('#a4643a', True), topo=k('#2a2f7a', True))
    vaos = [oco, vao(1.3, 1.9, 0.36, 1.7, 0.6, k('#f5b92e'))] + [vao(0.85, 1.35, 0.85, 1.7, 0.6, k('#f5b92e'), g) for g in (72, 144, 216, 288)]
    _guardar(c.corpo, torno_bm(red, [(1.84, 0.3), (1.76, 2.7)], par), (0, 0, 0), (0, 0, 0), False, 0, 0, None, None, vaos)
    moldura(c.corpo, 1.42, 1.98, 0.36, 1.8, 0.11, k('#5a6bb8'))
    for g in (72, 144, 216, 288):
        moldura(c.corpo, 0.95, 1.42, 0.85, 1.79, 0.08, k('#5a6bb8'), g)
        a = math.radians(g + 36)
    for g in (36, 108, 180, 252, 324):  # colunas entre as janelas
        a = math.radians(g)
        viga(c.corpo, (math.sin(a) * 1.86, 0.3, math.cos(a) * 1.86), (math.sin(a) * 1.8, 2.7, math.cos(a) * 1.8), 0.26, som)
    torno(c.corpo, red, [(1.85, 2.62), (2.12, 2.78), (2.14, 2.98), (1.92, 3.08)], k('#f5b92e'), topo=k('#ffe27a'))
    # cúpula com fenda aberta, costelas de ouro e estrelas
    n = 16
    bm = bmesh.new()
    niv = [(math.cos(e) * 1.88, 3.02 + math.sin(e) * 1.8) for e in (math.radians(q) for q in (0, 22, 44, 64, 80))]
    an = [[bm.verts.new((math.sin((i + 0.5) / n * TAU) * r, y, math.cos((i + 0.5) / n * TAU) * r)) for i in range(n)] for r, y in niv]
    azul = (k('#3f5fe0'), k('#4f72f0'))
    for a, b in zip(an, an[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i])).material_index = azul[(i // 2) % 2]
    bm.faces.new(an[0][::-1]).material_index = azul[0]
    bm.faces.new(an[-1]).material_index = azul[1]
    fenda = bmesh.new()
    bmesh.ops.create_cube(fenda, size=1)
    for v in fenda.verts:
        v.co = (v.co.x * 0.92, 3.95 + v.co.y * 1.7, 1.0 + v.co.z * 2.1)
    for q in fenda.faces:
        q.material_index = k('#20245e', True)
    _guardar(c.corpo, bm, (0, 0, 0), (0, 0, 0), False, 0, 0, None, None, [fenda])
    for s in (-1, 1):
        tubo(c.corpo, [(s * 0.5, 3.1 + math.sin(e) * 1.8, math.cos(e) * 1.83) for e in (math.radians(q) for q in (2, 24, 46, 68, 86))], [0.09], k('#f5b92e'), 5, 6)
    for g in (100, 140, 180, 220, 260):
        a = math.radians(g)
        tubo(c.corpo, [(math.sin(a) * math.cos(e) * 1.9, 3.05 + math.sin(e) * 1.82, math.cos(a) * math.cos(e) * 1.9) for e in (math.radians(q) for q in (0, 28, 56, 84))], [0.06], k('#f5b92e'), 4, 5)
    # luneta: três canos de latão e a lente acesa
    t = Matrix.Translation((0, 3.75, 0.55)) @ Matrix.Rotation(math.radians(52), 4, 'X')
    q = t.to_3x3().to_4x4()
    for y, r0, r1, h, cor in ((0.1, 0.28, 0.28, 1.1, '#c8842a'), (1.0, 0.36, 0.36, 0.95, '#f5b92e'), (1.62, 0.48, 0.44, 0.4, '#ffe27a')):
        cone(c.corpo, t @ Vector((0, y, 0)), r0, r1, h, k(cor), q, 12)
    for y in (0.58, 1.38):
        cone(c.corpo, t @ Vector((0, y, 0)), 0.42, 0.42, 0.1, k('#8a5a20'), q, 12)
    cone(c.luz, t @ Vector((0, 1.83, 0)), 0.36, 0.36, 0.04, k('#8ff2ff'), q, 12)
    # estrela no topo
    cone(c.corpo, (0, 5.0, -0.25), 0.1, 0.05, 0.5, k('#f5b92e'), lados=6)
    f.prisma(c.luz, [(math.sin(i / 10 * TAU) * (0.45 if i % 2 == 0 else 0.2), 5.6 + math.cos(i / 10 * TAU) * (0.45 if i % 2 == 0 else 0.2)) for i in range(10)][::-1], 0.16, k('#ffe05a'), -0.25, 0.03)
    # planetário lá dentro
    cone(c.corpo, (0, 0.62, 0), 0.32, 0.1, 0.55, k('#f5b92e'), lados=9)
    bola(c.luz, (0, 1.32, 0), 0.3, k('#ffd23a'), seg=10)
    for r, rot, cor, a, g in ((0.62, (10, 0, 8), '#5fc8ff', 0.7, 0.13), (0.98, (-8, 0, 12), '#ff8a4a', 5.6, 0.17), (1.28, (12, 0, -7), '#8ae070', 3.9, 0.14)):
        anel(c.corpo, (0, 1.32, 0), r, 0.028, k('#f5b92e'), 18, rot, 4)
        bola(c.corpo, Vector((0, 1.32, 0)) + girar(rot) @ Vector((math.sin(a) * r, 0, math.cos(a) * r)), g, k(cor), seg=8)
    for x, z, g in ((-1.0, -0.85, 40), (1.0, -0.85, -40)):
        estante(c, 0.8, 1.6, (x, 0.36, z), g, 80 + g, 3)
    bloco(c.corpo, (0, 0.12, 2.15), (1.7, 0.24, 0.6), k('#8a9ae0'), borda=0.05)
    for s in (-1, 1):
        lampiao(c, s * 0.98, 1.95, 2.0, 0.9)
    return c


# ---------- 8. Fênix: vulcãozinho de rocha com lava, arco com a chama eterna e o ninho dourado no alto ----------
def fenix():
    c = Casa('fenix')
    k = c.k
    R, RC = ('#7a4a58', '#a86a70'), ('#64394c', '#8a5464')
    for i in range(5):  # base de rochas em volta, com a frente aberta
        a = math.radians(82 + i * 49)
        rochedo(c, (math.sin(a) * 1.35, 0.8, math.cos(a) * 1.3), (1.45, 1.8 + 0.3 * (i % 2), 1.4), R if i % 2 else RC, 60 + i, (0, math.degrees(a), 0), None, 1.25)
    rochedo(c, (0, 2.35, -0.05), (2.7, 1.0, 2.5), R, 71, (0, 14, 2))
    rochedo(c, (0.05, 3.1, -0.05), (2.0, 0.95, 1.9), RC, 73, (0, -20, -2), None, 1.15)
    # chama eterna no arco da frente
    bloco(c.dentro, (0, 0.05, 0.1), (1.7, 0.06, 2.2), k('#5a2a3a'))
    bloco(c.dentro, (0, 1.0, -0.6), (1.9, 2.0, 0.08), k('#8a2f2a'))
    for s in (-1, 1):
        rochedo(c, (s * 1.12, 0.95, 0.85), (0.6, 1.95, 0.85), RC if s < 0 else R, 80 + s, (0, s * 14, s * 6))
    torno(c.corpo, redondo(9), [(0.55, 0.05), (0.38, 0.22), (0.36, 0.38), (0.66, 0.66), (0.66, 0.78)], k('#f5b92e'), (0, 0, 0.45), topo=k('#5a2a1e'))
    chama(c, 0, 0.72, 0.45, 0.85)
    # lava escorrendo pelas fendas
    for g, y0, y1, w, giro in ((34, 3.35, 0.9, 0.13, 8), (-40, 3.3, 1.75, 0.1, -8), (118, 3.3, 1.2, 0.12, 10), (188, 3.35, 0.5, 0.15, -12), (246, 3.2, 1.5, 0.1, 6)):
        escorre(c, g, y0, y1, w, k('#ff7a1e'), giro=giro)
    # ninho: galhos dourados trançados, em três voltas
    r = random.Random(5)
    torno(c.corpo, redondo(14), [(0.85, 3.45), (1.3, 3.85), (1.42, 4.15), (1.12, 4.12), (0.9, 3.95)], k('#b06a2a'), topo=k('#ffc24a'))
    for i in range(26):
        a = i / 26 * TAU
        y, rr = 3.72 + 0.17 * (i % 3), 1.2 + 0.1 * (i % 3)
        L, inc = 0.55, r.uniform(-20, 20)
        bloco(c.corpo, (math.sin(a) * rr, y, math.cos(a) * rr), (L * 1.7, 0.13, 0.13), k(('#e89a3a', '#c8762a', '#ffc24a')[i % 3]), (0, math.degrees(a), inc))
    for i, (x, z, cor) in enumerate(((0.4, 0.15, '#ff8a4a'), (-0.35, 0.3, '#ffd23a'), (0.0, -0.4, '#ff5a4a'))):  # ovos
        f.bola(c.luz if i == 1 else c.corpo, (x, 4.28, z), (0.25, 0.33, 0.25), k(cor), (0, 0, x * -30), 9, 7, lambda a, b, d: (a * (1 - 0.18 * b), b, d * (1 - 0.18 * b)))
    # penas de fogo em leque atrás do ninho
    for i, g in enumerate((-50, -25, 0, 25, 50)):
        q = math.radians(g)
        L = 1.75 - abs(g) * 0.009
        m = Matrix.Translation((math.sin(q) * 0.75, 4.0, -1.05)) @ Matrix.Rotation(math.radians(-14), 4, 'X') @ Matrix.Rotation(math.radians(-g), 4, 'Z')
        rot = m.to_3x3().to_4x4()
        f.bola(c.corpo, m @ Vector((0, L / 2, 0)), (0.27, L / 2, 0.08), k('#e8402e' if i % 2 else '#ff6a2e'), rot, 9, 7, lambda a, b, d: (a * (0.8 + 0.3 * b), b, d))
        f.bola(c.corpo, m @ Vector((0, L * 0.74, 0.07)), (0.16, L * 0.2, 0.06), k('#ffd23a'), rot, 8, 5)
        f.bola(c.luz, m @ Vector((0, L * 0.76, 0.13)), (0.08, L * 0.09, 0.04), k('#5fe8ff'), rot, 7, 4)
    for x, z, s in ((1.75, 1.6, 0.6), (-1.7, 1.7, 0.5)):
        rochedo(c, (x, s * 0.35, z), (s, s * 0.8, s), RC, 90 + int(x), (0, 30, 0), borda=0.05)
    return c


# ---------- 9. Grifo: penhasco com cachoeira, escadinha, gruta do baú e ninho com estandarte ----------
def grifo():
    c = Casa('grifo')
    k = c.k
    A, B, G = ('#b5825a', '#dbb084'), ('#966848', '#bd9068'), '#57a344'
    rochedo(c, (0, 1.0, -1.3), (3.7, 2.1, 1.9), A, 5, (0, 4, 0), G, 1.12)
    rochedo(c, (-1.6, 0.9, 0.1), (1.5, 1.9, 2.2), B, 8, (0, 8, 3), G, 1.1)
    rochedo(c, (1.55, 0.75, 0.0), (1.5, 1.6, 2.2), A, 13, (0, -9, -3), G, 1.1)
    rochedo(c, (0.05, 2.2, -0.35), (2.7, 1.0, 2.4), B, 17, (0, -6, 0), G)
    rochedo(c, (-0.1, 3.15, -0.6), (1.95, 1.3, 1.75), A, 23, (0, 16, 2), None, 1.15)
    rochedo(c, (0.05, 4.2, -0.5), (2.2, 0.8, 2.0), B, 29, (0, -8, -2), G, 0.8)
    # gruta: feno, baú e penas
    bloco(c.dentro, (0, 0.04, 0.0), (1.8, 0.05, 2.0), k('#7a5a50'))
    bloco(c.dentro, (0, 0.85, -0.42), (1.8, 1.7, 0.06), k('#5a3e44'))
    f.bola(c.corpo, (0.12, 0.05, 0.4), (0.8, 0.3, 0.6), k('#f0c04a'), (0, 0, 0), 11, 5)
    bau(c, -0.25, 0.25, 0.2, 14, 0.95)
    for x, z, m in ((-0.9, -2.35, 1.0), (1.2, -2.4, 0.8), (-2.2, -1.5, 0.7)):
        moita(c, x, z, m)
    # degraus na pedra, pelo lado direito
    base = list(c.corpo)
    for i in range(6):
        a = math.radians(48 + i * 15)
        y = 0.16 + i * 0.37
        q = pele(base, [(0.1 + math.sin(a), y, -0.3 + math.cos(a))], (0.1, -0.3), 0.08)[0]
        bloco(c.corpo, q, (0.8, 0.22, 0.6), k('#d8b080'), (0, math.degrees(a), 0), 0.04)
    # cachoeira: nasce debaixo do ninho e cai numa pocinha
    ag, esp = k('#4ac0ff'), k('#e8fbff')
    f.chapa(c.luz, lambda u, v: (-1.05 + (u - 0.5) * (0.42 + v * 0.18), 3.75 - v * 3.6, 0.35 + math.sin(min(1, v * 1.6) * math.pi / 2) * 1.05 + 0.05 * math.sin(u * 9)), 5, 7, 0.08, lambda u, v: esp if 0.38 < u < 0.62 and (v * 3) % 1 < 0.62 else ag)
    cone(c.luz, (-1.05, 0.08, 1.65), 0.78, 0.74, 0.14, ag, lados=13)
    for i in range(5):
        bola(c.corpo, (-1.05 + math.cos(i * 1.3) * 0.33, 0.2, 1.42 + math.sin(i * 1.3) * 0.16), 0.15, esp)
    for i in range(7):
        a = i / 7 * TAU + 0.3
        pedra(c.corpo, (-1.05 + math.sin(a) * 0.86, 0.12, 1.68 + math.cos(a) * 0.82), (0.42, 0.3, 0.36), k(A[0] if i % 2 else B[0]), k(A[1]), 100 + i, (0, math.degrees(a), 0), borda=0.03)
    # ninho grande de gravetos
    torno(c.corpo, redondo(14), [(0.85, 4.45), (1.25, 4.75), (1.34, 5.02), (1.05, 5.0), (0.85, 4.82)], k('#8a5a34'), (0.05, 0, -0.45), topo=k('#f0c87a'))
    r = random.Random(8)
    for i in range(24):
        a = i / 24 * TAU
        rr = 1.16 + 0.08 * (i % 3)
        bloco(c.corpo, (0.05 + math.sin(a) * rr, 4.66 + 0.16 * (i % 3), -0.45 + math.cos(a) * rr), (0.92, 0.12, 0.12), k((MADEIRA, MAD_CL, MAD_ESC)[i % 3]), (0, math.degrees(a), r.uniform(-22, 22)))
    for x, z in ((0.35, -0.7), (-0.3, -0.75), (0.02, -1.0)):
        bola(c.corpo, (x, 5.1, z), (0.21, 0.27, 0.21), k('#fff6e0'))
        bola(c.corpo, (x + 0.06, 5.2, z + 0.16), 0.055, k('#c08aff'))
    # estandarte real
    viga(c.corpo, (1.25, 4.1, -0.9), (1.4, 7.0, -0.95), 0.11, k(MAD_ESC))
    bola(c.corpo, (1.41, 7.08, -0.95), 0.15, k('#ffd23a'))
    f.chapa(c.corpo, lambda u, v: (1.42 + u * 1.25, 6.85 - v * 0.9 * (1 - 0.0 * u) - 0.14 * u + 0.05 * math.sin(u * 6), -0.95 + 0.14 * math.sin(u * 5.5)), 8, 4, 0.06, lambda u, v: k('#ffd23a') if v < 0.2 or v > 0.8 or u > 0.86 else k('#3f7fe0'))
    f.prisma(c.corpo, [(1.9, 6.1), (2.18, 6.38), (1.9, 6.66), (1.62, 6.38)], 0.34, k('#ffffff'), -0.9, 0)
    for x, z in ((1.9, 1.35), (0.95, 2.05)):
        moita(c, x, z, 0.8)
    return c


# ---------- 10. Ent: árvore ancestral, oca, com rosto manso, copa fofa e balanço ----------
def ent():
    c = Casa('ent')
    k = c.k
    casca, clara, esc = k('#9a5f38'), k('#bd7d4c'), k('#6f4026')
    volta = [(math.sin(i / 18 * TAU) * (1 + 0.07 * math.cos(i * 3)), math.cos(i / 18 * TAU) * (1 + 0.07 * math.cos(i * 3))) for i in range(18)]
    oco = torno_bm(redondo(12), [(1.28, 0.12), (1.0, 1.5), (0.9, 2.3)], k('#d9984f', True), fundo=k('#7a4a28', True), topo=k('#8a4f2c', True))
    vaos = [oco, vao(1.15, 1.75, 0.12, 1.5, 0.75, clara), vao(0.75, 0.8, 1.45, 1.3, 0.6, clara, 105, True), vao(0.75, 0.8, 1.45, 1.3, 0.6, clara, 255, True)]
    _guardar(c.corpo, torno_bm(volta, [(1.95, 0), (1.62, 0.4), (1.4, 1.1), (1.22, 2.1), (1.12, 3.0), (1.3, 3.9), (1.5, 4.3)], casca), (0, 0, 0), (0, 0, 0), False, 0, 0, None, None, vaos)
    moldura(c.corpo, 1.26, 1.82, 0.12, 1.62, 0.12, esc, 0, inc=9)
    for g in (105, 255):
        moldura(c.corpo, 0.85, 0.9, 1.45, 1.4, 0.09, esc, g, True)
    # veios grossos da casca, raízes e galhos
    for g in (50, 78, 135, 160, 200, 230, 282, 310):
        a = math.radians(g)
        tubo(c.corpo, [(math.sin(a) * 1.75, 0.15, math.cos(a) * 1.75), (math.sin(a + 0.08) * 1.4, 1.0, math.cos(a + 0.08) * 1.4), (math.sin(a - 0.04) * 1.2, 2.2, math.cos(a - 0.04) * 1.2), (math.sin(a) * 1.18, 3.3, math.cos(a) * 1.18)], [0.12, 0.09, 0.07, 0.03], clara if g % 4 else esc, 5, 6)
    for g, L in ((32, 1.0), (70, 1.25), (120, 1.1), (180, 1.2), (240, 1.1), (290, 1.25), (328, 1.0)):
        a = math.radians(g)
        s, q = math.sin(a), math.cos(a)
        tubo(c.corpo, [(s * 1.45, 0.62, q * 1.45), (s * 2.0, 0.3, q * 2.0), (s * (2.0 + L * 0.6), 0.02, q * (2.0 + L * 0.6))], [0.36, 0.26, 0.06], casca, 7, 5)
    tubo(c.corpo, [(0.9, 3.4, 0.2), (1.9, 4.0, 0.5), (2.7, 4.35, 0.7)], [0.34, 0.24, 0.14], casca, 7)
    tubo(c.corpo, [(-0.9, 3.5, 0.0), (-1.8, 4.2, -0.1), (-2.3, 4.9, -0.2)], [0.34, 0.24, 0.14], casca, 7)
    # rosto de madeira: olhos fechados sorrindo, nariz de nó e bigode de musgo
    for s in (-1, 1):
        tubo(c.corpo, [(s * 0.62, 2.72, 1.06), (s * 0.42, 2.88, 1.16), (s * 0.2, 2.74, 1.2)], [0.055, 0.075, 0.055], k('#3a2016'), 5, 5)
        f.bola(c.corpo, (s * 0.44, 3.14, 1.14), (0.32, 0.1, 0.14), k('#5cb848'), (0, s * 16, s * -10), 9, 5)
        f.bola(c.corpo, (s * 0.3, 2.3, 1.2), (0.34, 0.13, 0.14), k('#5cb848'), (0, s * 14, s * 14), 9, 5)
    f.bola(c.corpo, (0, 2.58, 1.26), (0.17, 0.24, 0.2), clara, (0, 0, 0), 9, 6)
    # copa: bolas gordas de folhas em três tons
    for x, y, z, r, cor in ((0, 5.6, -0.2, 2.15, '#3fa048'), (1.9, 5.1, 0.3, 1.45, '#54b850'), (-1.9, 5.3, 0.1, 1.5, '#4aac4a'), (0.6, 5.0, 1.35, 1.3, '#66c855'), (-0.85, 4.95, 1.25, 1.2, '#54b850'), (0.2, 6.9, 0.0, 1.5, '#66c855'), (1.3, 6.4, -0.7, 1.25, '#4aac4a'), (-1.2, 6.5, -0.5, 1.3, '#54b850'), (0.3, 5.1, -1.8, 1.5, '#3f9444')):
        f.bola(c.corpo, (x, y, z), (r, r * 0.84, r), k(cor), (0, x * 40, 0), 13, 9, lambda a, b, d: (a * (1 + 0.05 * math.sin(5 * math.atan2(a, d + 1e-9))), b, d * (1 + 0.05 * math.sin(5 * math.atan2(a, d + 1e-9)))))
    r = random.Random(3)
    for x, y, z, cor in ((1.5, 5.0, 1.65, '#ff5a4a'), (-1.3, 5.2, 2.2, '#ffd23a'), (0.4, 5.75, 2.45, '#ff5a4a'), (2.65, 5.7, 1.05, '#ffd23a'), (-2.6, 5.85, 1.05, '#ff5a4a'), (0.1, 7.55, 1.2, '#ffd23a'), (-0.9, 6.95, 0.85, '#ff5a4a')):  # frutas
        bola(c.corpo, (x, y, z), 0.21, k(cor), seg=8)
    # sala: mesinha de toco, cama de folhas e cogumelo-lampião
    cone(c.corpo, (0.42, 0.4, -0.1), 0.34, 0.3, 0.55, clara, lados=10)
    cone(c.corpo, (0.42, 0.69, -0.1), 0.3, 0.3, 0.04, k('#f0d09a'), lados=10)
    cone(c.corpo, (0.42, 0.8, -0.1), 0.06, 0.05, 0.2, k('#fff0d4'), lados=6)
    f.bola(c.luz, (0.42, 0.92, -0.1), (0.21, 0.17, 0.21), k('#5af0c0'), (0, 0, 0), 9, 6, lambda a, b, d: (a, max(b, -0.1), d))
    f.bola(c.corpo, (-0.55, 0.2, -0.2), (0.5, 0.2, 0.6), k('#7acb50'), (0, 0, 0), 10, 5)
    f.bola(c.corpo, (-0.6, 0.38, -0.55), (0.25, 0.13, 0.17), k('#c8f08a'), (0, 0, 0), 8, 5)
    # balanço no galho e lampiões pendurados
    for s in (-1, 1):
        viga(c.corpo, (2.35 + s * 0.27, 4.2, 0.65), (2.35 + s * 0.27, 1.05, 0.95), 0.045, k('#e8c98a'))
    bloco(c.corpo, (2.35, 1.03, 0.95), (0.78, 0.09, 0.32), k(MAD_CL), borda=0.02)
    lampiao(c, -1.95, 3.0, 1.0, 1.1, 1.1)
    for x, z, s, cor in ((-1.85, 1.75, 1.15, '#ee4a38'), (-2.35, 1.3, 0.7, '#f59a2e'), (1.45, 2.15, 0.75, '#ee4a38')):
        cogumelo(c, x, z, s, cor)
    return c


# ---------- 11. Titã: círculo de menires com um rosto de pedra e runas acesas ----------
def tita():
    c = Casa('tita')
    k = c.k
    A, B, G = ('#7c83a4', '#a6adc8'), ('#686f92', '#929abc'), '#57a344'
    torno(c.corpo, [(x * (1 + 0.03 * math.cos(i * 4)), z * (1 + 0.03 * math.cos(i * 4))) for i, (x, z) in enumerate(redondo(20))], [(2.95, 0), (2.85, 0.24)], k('#5c6286'), topo=k('#767d9e'), borda=0.05, claro=k('#929abc'))
    # anel de runas no chão
    for i in range(12):
        a = i / 12 * TAU
        bloco(c.luz, (math.sin(a) * 1.75, 0.25, math.cos(a) * 1.75), (0.62, 0.04, 0.13), k('#b48aff'), (0, math.degrees(a), 0))
        if i % 2:
            bloco(c.luz, (math.sin(a) * 1.38, 0.25, math.cos(a) * 1.38), (0.12, 0.04, 0.34), k('#5fe8ff'), (0, math.degrees(a), 0))
    # rosto do titã, no fundo: testa, nariz comprido, queixo e olhos acesos
    rochedo(c, (0, 2.1, -2.05), (2.05, 3.9, 1.3), A, 7, (-4, 0, 0), None, 1.08)
    rochedo(c, (0, 3.35, -1.5), (2.15, 0.62, 0.75), B, 11, (6, 0, 0))
    rochedo(c, (0, 4.15, -1.95), (1.65, 0.6, 1.25), B, 12, (0, 8, 0), G)
    rochedo(c, (0, 2.6, -1.3), (0.5, 1.35, 0.55), A, 15, (-8, 0, 0), None, 1.45, 0.05)
    rochedo(c, (0, 1.2, -1.42), (1.5, 0.62, 0.62), B, 19, (-6, 0, 0), None, 0.9)
    bloco(c.corpo, (0, 1.68, -1.42), (0.9, 0.13, 0.2), k('#4a4f6c'))
    for s in (-1, 1):
        bloco(c.corpo, (s * 0.53, 2.88, -1.42), (0.55, 0.42, 0.16), k('#3f4460'), (0, 0, s * 6))
        f.bola(c.luz, (s * 0.52, 2.86, -1.34), (0.19, 0.14, 0.08), k('#b48aff'), (0, 0, s * 8), 9, 6)
        rochedo(c, (s * 1.15, 2.55, -1.95), (0.42, 0.95, 0.7), B, 24 + s, (0, 0, s * -4))
    # trílitos e pedras em pé dos lados, com musgo em cima e uma runa em cada
    def runa(x, y, z, g, i):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(g), 4, 'Y')
        L = (((0, -0.3), (0, 0.3)), ((0, 0.3), (0.2, 0.08)), ((0, 0.05), (-0.18, -0.15))) if i % 2 else (((-0.16, -0.28), (0, 0.3)), ((0.16, -0.28), (0, 0.3)), ((-0.1, -0.05), (0.1, -0.05)))
        for a, b in L:
            viga(c.luz, m @ Vector((*a, 0)), m @ Vector((*b, 0)), 0.085, k('#5fe8ff' if i % 2 else '#b48aff'))
    for i, (g, h) in enumerate(((52, 2.7), (88, 2.7), (272, 2.7), (308, 2.7), (128, 2.2), (232, 2.4))):
        a = math.radians(g)
        x, z = math.sin(a) * 2.42, math.cos(a) * 2.42
        rochedo(c, (x, 0.15 + h / 2, z), (0.86, h, 0.62), A if i % 2 else B, 30 + i, (0, g, (3, -3)[i % 2]), G if i > 3 else None, 1.12, 0.06)
        q = 2.42 - 0.36
        runa(math.sin(a) * q, 1.55, math.cos(a) * q, g + 180, i)
    for i, g in enumerate((70, 290)):
        a = math.radians(g)
        rochedo(c, (math.sin(a) * 2.42, 3.05, math.cos(a) * 2.42), (2.5, 0.6, 0.95), A, 50 + i, (0, g, (2, -2)[i]), G, 1.0, 0.07)
        for j in range(3):  # musgo pendurado
            q = Matrix.Rotation(a, 4, 'Y') @ Vector((-0.7 + j * 0.62, 3.3, 2.42 - 0.45))
            f.pena(c.corpo, q, 0.35 + 0.15 * (j % 2), 0.14, k('#5cb848'), (0, g, 0), 0.07, 7, 5)
    for a, b in (((-0.45, 1.2), (0, 3.0)), ((0.45, 1.2), (0, 3.0)), ((-0.28, 1.85), (0.28, 1.85)), ((0, 3.0), (0, 3.45))):
        viga(c.luz, (a[0], a[1], -2.72 - (a[1] - 2) * 0.05), (b[0], b[1], -2.72 - (b[1] - 2) * 0.05), 0.14, k('#b48aff'))
    # altar com cristal
    torno(c.corpo, redondo(8), [(0.85, 0.22), (0.62, 0.4), (0.58, 0.72), (0.86, 0.9), (0.86, 1.02)], k('#6c7396'), topo=k('#a6adc8'), onde=(0, 0, -0.1))
    cristal(c.luz, c, (0, 1.55, -0.1), 0.85, 0.32, ('#b48aff', '#8a5af0', '#e0ccff'))
    cristal(c.luz, c, (0, 1.58, -0.1), 0.45, 0.28, ('#b48aff', '#8a5af0', '#e0ccff'), (180, 0, 0))
    for i in range(3):
        a = (i + 0.25) / 3 * TAU
        vela_(c, math.sin(a) * 0.62, 1.02, -0.1 + math.cos(a) * 0.62, 1.1)
    bloco(c.corpo, (0, 0.1, 2.95), (1.5, 0.2, 0.55), k('#929abc'), borda=0.05)
    for x, z, cor in ((1.1, 2.95, '#ff7ab0'), (1.35, 3.0, '#ffffff'), (-1.15, 3.0, '#ffd23a'), (-1.4, 2.85, '#ff7ab0')):
        flor(c, x, z, cor, 1.2)
    return c


# ---------- 12. Kraken: lagoa com tentáculos, proa de navio afundado, píer e baú ----------
def kraken():
    c = Casa('kraken')
    k = c.k
    agua, clara = k('#1f8fe0'), k('#4ac4ff')
    cone(c.luz, (0, 0.1, 0), 2.75, 2.75, 0.16, agua, lados=24)
    for r0, r1, cor in ((2.3, 2.5, clara), (0.95, 1.15, clara)):  # ondas em volta
        bm = bmesh.new()
        n = 24
        v = [[bm.verts.new((math.sin(i / n * TAU) * r * (1 + 0.03 * math.sin(i * 2)), y, math.cos(i / n * TAU) * r * (1 + 0.03 * math.sin(i * 2)))) for i in range(n)] for r, y in ((r0, 0.15), (r0, 0.2), (r1, 0.2), (r1, 0.15))]
        for a in range(4):
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((v[a][i], v[a][j], v[(a + 1) % 4][j], v[(a + 1) % 4][i])).material_index = cor
        _guardar(c.luz, bm, (0, 0, 0), (0, 0, 0), False)
    r = random.Random(4)
    for i in range(17):  # borda de pedras, com a frente livre para o píer
        a = (i + 0.9) / 17.6 * TAU
        if a < 0.26 or a > TAU - 0.26:
            continue
        s = r.uniform(0.75, 1.1)
        rochedo(c, (math.sin(a) * 2.95, 0.2 * s, math.cos(a) * 2.95), (0.95 * s, 0.75 * s, 0.8 * s), (('#7f8ab8', '#aab4dc'), ('#6a74a4', '#96a0cc'))[i % 2], 200 + i, (0, math.degrees(a), 0), '#6fc07a' if i % 4 == 1 else None, borda=0.05)
    # tentáculos: cor-de-rosa, com ventosas claras viradas para dentro
    def tent(pts, raio, sem):
        q = f.curva(pts, 12)
        tubo(c.corpo, pts, [raio, raio * 0.85, raio * 0.55, raio * 0.16], k('#f0508a'), 8, 12)
        for i in range(1, 11):
            d = (q[i + 1] - q[i - 1]).normalized()
            dentro = Vector((-q[i].x, 0.25, -q[i].z))
            dentro = (dentro - d * dentro.dot(d)).normalized()
            rr = raio * (1 - i / 12 * 0.8)
            f.bola(c.corpo, q[i] + dentro * rr * 0.86, (rr * 0.42,) * 3, k('#ffd0dc'), (0, 0, 0), 7, 5)
    tent([(-1.75, -0.1, 0.35), (-2.05, 1.3, 0.2), (-1.5, 2.6, 0.1), (-0.75, 2.5, 0.2), (-0.9, 2.0, 0.25)], 0.36, 1)
    tent([(1.95, -0.1, 0.5), (2.2, 1.0, 0.6), (1.75, 1.9, 0.75), (1.25, 1.6, 0.8)], 0.3, 2)
    tent([(-1.0, -0.1, -1.7), (-1.35, 1.6, -1.95), (-0.8, 3.1, -1.8), (-0.1, 3.0, -1.6), (-0.3, 2.45, -1.55)], 0.4, 3)
    # proa do navio saindo da água, com carranca, janela acesa e bandeira rasgada
    M = Matrix.Translation((1.25, 0.0, -1.2)) @ Matrix.Rotation(math.radians(-28), 4, 'Y') @ Matrix.Rotation(math.radians(-24), 4, 'X') @ Matrix.Rotation(math.radians(8), 4, 'Z')
    q = M.to_3x3().to_4x4()
    casco = [(0.85, -1.0), (0.85, 0.2), (0.6, 0.95), (0, 1.5), (-0.6, 0.95), (-0.85, 0.2), (-0.85, -1.0)]
    torno(c.corpo, casco[::-1], [(0.55, -0.4), (0.85, 0.3), (1.0, 1.1)], k('#a5622f'), (0, 0, 0), M, topo=k('#cf8a48'))
    for kk, y in ((0.75, 0.05), (0.93, 0.62), (1.05, 1.12)):
        torno(c.corpo, casco[::-1], [(kk, y), (kk + 0.02, y + 0.13)], k('#f5b92e' if y > 1 else MAD_ESC), (0, 0, 0), M)
    viga(c.corpo, M @ Vector((0, 1.15, 1.3)), M @ Vector((0, 1.75, 2.35)), 0.14, k(MAD_ESC))
    viga(c.corpo, M @ Vector((0, 1.0, -0.2)), M @ Vector((0, 3.4, -0.2)), 0.18, k(MAD_ESC))
    viga(c.corpo, M @ Vector((-0.95, 2.75, -0.15)), M @ Vector((0.95, 2.75, -0.15)), 0.1, k(MADEIRA))
    f.chapa(c.corpo, lambda u, v: tuple(M @ Vector(((u - 0.5) * 1.7, 2.7 - v * (1.15 + 0.2 * math.sin(u * 16)), 0.0 + 0.3 * math.sin(v * 3)))), 9, 4, 0.05, lambda u, v: k('#fff0d4') if int(u * 5) % 2 else k('#e0483e'))
    for s in (-1, 1):
        cone(c.luz, M @ Vector((s * 0.8, 0.72, 0.15)), 0.15, 0.15, 0.12, k('#ffd75a'), q @ Matrix.Rotation(math.radians(90), 4, 'Z'), 9)
        cone(c.corpo, M @ Vector((s * 0.78, 0.72, 0.15)), 0.22, 0.22, 0.1, k('#f5b92e'), q @ Matrix.Rotation(math.radians(90), 4, 'Z'), 9)
    # píer com lampião, baú aberto e boia
    for i in range(6):
        bloco(c.corpo, (0, 0.42, 1.55 + i * 0.33), (1.2, 0.1, 0.29), k((MADEIRA, MAD_CL)[i % 2]), (0, (2, -2, 1)[i % 3], 0))
    for s in (-1, 1):
        for z in (1.6, 3.15):
            cone(c.corpo, (s * 0.58, 0.4, z), 0.12, 0.12, 0.85, k(MAD_ESC), lados=7)
    viga(c.corpo, (-0.58, 0.6, 1.6), (-0.58, 1.55, 1.6), 0.1, k(MAD_ESC))
    viga(c.corpo, (-0.58, 1.5, 1.6), (-0.2, 1.5, 1.6), 0.08, k(MAD_ESC))
    lampiao(c, -0.24, 1.15, 1.6, 0.85, 0.12)
    anel(c.corpo, (0.62, 0.62, 2.95), 0.24, 0.085, k('#ff5a4a'), 12, (0, 0, 80))
    # vitórias-régias e pérolas brilhantes
    for x, z, s in ((-1.15, 1.35, 0.4), (1.25, 1.55, 0.34), (-0.45, -0.75, 0.3)):
        cone(c.corpo, (x, 0.23, z), s, s, 0.06, k('#5cc050'), lados=11)
        f.bola(c.corpo, (x + 0.05, 0.33, z), (0.13, 0.11, 0.13), k('#ff9ad0'), (0, 0, 0), 7, 4)
    for x, z, cor in ((0.5, 0.75, '#8ff2e4'), (-1.75, -0.7, '#c9a6ff'), (0.35, -0.55, '#8ff2e4')):
        bola(c.luz, (x, 0.24, z), 0.13, k(cor))
    return c


# ---------- 13. Dragão: covil na boca de uma caveira de dragão, com o tesouro e o pouso no alto ----------
def dragao():
    c = Casa('dragao')
    k = c.k
    A, B = ('#6e4668', '#96648a'), ('#583454', '#7e5074')
    osso, ossoc, ossoe = k('#f0dcb4'), k('#fff3d8'), k('#cfae80')
    for onde, tam, t, sem, rot in (((-2.05, 1.1, -0.6), (1.7, 2.4, 2.6), A, 3, (0, 8, 5)), ((2.05, 1.0, -0.6), (1.7, 2.2, 2.6), B, 5, (0, -8, -5)), ((0, 1.6, -1.95), (3.9, 3.3, 1.8), B, 8, (0, 0, 0)), ((0, 3.25, -1.2), (3.3, 0.95, 2.7), A, 12, (0, 6, 0))):
        rochedo(c, onde, tam, t, sem, rot)
    for x, z, h, g in ((-2.3, -1.6, 3.6, 14), (2.35, -1.6, 3.9, -12), (-1.2, -2.7, 4.6, 6), (1.3, -2.75, 4.9, -6), (-2.85, -0.2, 2.0, 22), (2.85, -0.1, 2.1, -22)):  # espinhos de rocha
        f.cone(c.corpo, (x, h / 2, z), 0.62, 0.02, h, k(B[1] if g > 0 else A[1]), (-6, 0, g), 5)
    # interior quente e montanha de ouro
    bloco(c.dentro, (0, 0.05, 0.0), (2.3, 0.05, 2.6), k('#8a3f3a'))
    bloco(c.dentro, (0, 1.2, -1.02), (2.6, 2.5, 0.08), k('#b04a34'))
    for s in (-1, 1):
        bloco(c.dentro, (s * 1.2, 1.2, -0.3), (0.08, 2.5, 1.6), k('#953f38'))
    ou, oc = k('#ffc42e'), k('#ffe27a')
    f.bola(c.luz, (0.05, 0.05, -0.35), (1.08, 0.95, 0.72), ou, (0, 0, 0), 13, 7, lambda a, b, d: (a, b if b < 0 else b ** 1.0 * (1 - 0.25 * abs(a)), d))
    f.bola(c.luz, (-0.55, 0.05, 0.3), (0.55, 0.36, 0.42), oc, (0, 0, 0), 10, 5)
    r = random.Random(6)
    for i in range(16):
        a, q = r.uniform(-1.2, 1.2), r.uniform(0.35, 1.15)
        cone(c.corpo, (math.sin(a) * q, 0.12 + max(0, 0.72 - q * 0.6), 0.1 + math.cos(a) * q * 0.75), 0.13, 0.13, 0.05, oc if i % 2 else ou, (r.uniform(20, 70), r.uniform(-60, 60), 0), 8)
    for x, y, z, cor, s in ((0.35, 0.75, 0.05, '#ff4a5a', 0.26), (-0.3, 0.88, -0.05, '#4ab0ff', 0.24), (0.7, 0.4, 0.25, '#5ae08a', 0.22)):
        cristal(c.luz, c, (x, y, z), s * 1.5, s * 0.6, (cor, '#ffffff', cor), (0, 0, x * -50))
    bloco(c.corpo, (-0.05, 1.2, -0.35), (0.12, 0.95, 0.05), k('#dfe6ff'), (6, 0, 14))
    bloco(c.corpo, (-0.16, 1.62, -0.33), (0.46, 0.1, 0.1), ou, (6, 0, 14))
    viga(c.corpo, (-0.17, 1.65, -0.33), (-0.25, 1.95, -0.31), 0.09, k('#e0483e'))
    # caveira: focinho em cima da entrada, dentes, olhos acesos e chifres
    rochedo(c, (0, 2.75, 0.35), (2.45, 1.0, 1.7), ('#f0dcb4', '#fff3d8'), 41, (10, 0, 0), None, 0.92, 0.1)
    rochedo(c, (0, 2.27, 1.15), (1.6, 0.66, 1.1), ('#f0dcb4', '#fff3d8'), 44, (12, 0, 0), None, 0.95, 0.09)
    for s in (-1, 1):
        f.bola(c.corpo, (s * 0.62, 2.92, 1.16), (0.36, 0.27, 0.2), k('#3a1e34'), (0, s * 22, s * 16), 10, 6)
        f.bola(c.luz, (s * 0.62, 2.9, 1.32), (0.17, 0.16, 0.1), k('#ff6a2e'), (0, s * 22, 0), 9, 6)
        f.bola(c.corpo, (s * 0.66, 3.24, 1.06), (0.5, 0.13, 0.3), osso, (0, s * 20, s * -20), 9, 5)
        f.bola(c.corpo, (s * 0.24, 2.42, 1.7), (0.07, 0.11, 0.07), k('#3a1e34'), (0, s * 14, s * 20), 8, 5)
        tubo(c.corpo, [(s * 0.95, 3.1, 0.15), (s * 1.75, 3.65, -0.1), (s * 2.1, 4.5, 0.1), (s * 1.8, 5.2, 0.5)], [0.36, 0.3, 0.2, 0.02], ossoe, 8, 9)
        # maxilar que desce dos lados da entrada
        rochedo(c, (s * 1.28, 1.35, 0.72), (0.55, 2.3, 0.9), ('#e2c896', '#fff3d8'), 50 + s, (0, s * 6, s * -3), None, 1.15)
        rochedo(c, (s * 1.2, 0.28, 1.25), (0.68, 0.55, 1.3), ('#f0dcb4', '#fff3d8'), 54 + s, (0, s * 12, 0))
        for z, h in ((0.95, 0.5), (1.35, 0.6), (1.7, 0.45)):
            cone(c.corpo, (s * 1.08, 0.5 + h / 2, z), 0.15, 0.01, h, ossoc, (0, 0, s * 5), 6)
        for z, h in ((1.0, 0.45), (1.38, 0.55)):
            cone(c.corpo, (s * 0.76, 2.05 - h / 2 + 0.12, z), 0.01, 0.15, h, ossoc, lados=6)
    for x in (-0.36, 0.0, 0.36):
        cone(c.corpo, (x, 1.88, 1.6), 0.01, 0.13, 0.46 if x else 0.38, ossoc, lados=6)
    for i in range(5):  # espinhaço que desce pelas costas da toca
        y, z, h = 3.75 - (i * i) * 0.17, -1.0 - i * 0.47, 0.75 - i * 0.07
        cone(c.corpo, (0, y + h * 0.4, z), 0.34 - i * 0.03, 0.02, h, ossoe, (-14 - i * 11, 0, 0), 6)
        if i:
            for s in (-1, 1):
                tubo(c.corpo, [(s * 0.1, y + 0.05, z), (s * 0.9, y - 0.05, z - 0.02), (s * 1.6, y - 0.6, z - 0.12)], [0.15, 0.13, 0.04], osso, 6, 5)
    # brasas na entrada e escudos dos cavaleiros que tentaram
    for s in (-1, 1):
        torno(c.corpo, redondo(7), [(0.22, 0), (0.12, 0.18), (0.1, 0.6), (0.3, 0.86), (0.3, 0.95)], k('#4a4058'), (s * 2.05, 0, 1.55), topo=k('#2a1a26'))
        chama(c, s * 2.05, 0.88, 1.55, 0.5)
    f.prisma(c.corpo, [(1.15, 0.72), (1.18, 0.3), (1.5, 0.02), (1.82, 0.3), (1.85, 0.72)], 0.12, k('#3f7fe0'), 2.15, 0.04, k('#dfe6ff'), (-18, 0, 0))
    return c


CASAS = [vela, coruja, golem, sala, fantasma, wyrm, estrela, fenix, grifo, ent, tita, kraken, dragao]


def main(so):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    formas, pal, total = [], [], 0
    for m in CASAS:
        if so and m.__name__ not in so:
            continue
        c = m()
        c.fecha()
        conta = []
        for parte in ('corpo', 'dentro', 'luz'):
            tris = getattr(c, parte)
            if not tris:
                continue
            n, t, b = f.empacota(tira(tris))
            formas.append("  casa_%s_%s: [%d, %d, '%s']," % (c.nome, parte, n, t, b))
            conta.append('%s %d' % (parte, t))
            total += t
        pal.append("  %s: %s," % (c.nome, [q.rstrip('i') for q in c.cores]))
        print('%-10s %-40s %d cores' % (c.nome, ' · '.join(conta), len(c.cores)))
    print('total', total)
    if so:
        return
    SAIDA.write_text('/* Formas dos locais dos familiares, geradas por modelos/casas.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(formas) + '\n});\n// cores de cada casa, na ordem dos números gravados nas formas\nconst CASAS_COR = {\n' + '\n'.join(pal) + '\n};\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main(sys.argv[1:])
