"""Modela a paisagem em volta do castelo no Blender (árvores da mata, montanhas e nuvens) e grava em src/js/08-paisagem-blender.js.

Uso: python modelos/paisagem.py
Usa as mesmas ferramentas dos familiares (familiares.py). Tudo aqui se repete centenas de vezes na tela, então cada
triângulo conta: as árvores da beira da mata são as bonitas; as do fundo da mata (arv_longe_*) mostram só a copa, com
poucos triângulos. As montanhas só têm o lado que olha para a torre (+z) e não têm fundo.
As folhas vão em tons de cinza: a cor de cada árvore vem do jogo (o tronco, marrom, não pega essa cor).
"""
import math
import random
from pathlib import Path

import familiares as f
from escondidos import tira  # traz o Blender: precisa vir antes do bmesh
import bmesh
from familiares import parte, Vector, bpy

SAIDA = Path(__file__).resolve().parent.parent / 'src/js/08-paisagem-blender.js'
LISO = 128
TAU = math.tau
FOLHA, ESCURA, CLARA, TRONCO, TRONCO2 = range(5)  # árvores (PAISAGEM_COR.arvore)
ROCHA, ROCHA2, NEVE, NEVE2, MATO, MATO2 = range(6)  # montanhas (PAISAGEM_COR.montanha)


def polar(a, r, y):
    return Vector((math.sin(a) * r, y, math.cos(a) * r))


def tri(p, a, b, c, cor, fora):
    a, b, c = Vector(a), Vector(b), Vector(c)
    if (b - a).cross(c - a).dot(Vector(fora)) < 0:
        b, c = c, b
    p.append(([a, b, c], cor))


# ---------- Árvores ----------
def tronco(p, r1, r2, alto, lados=5):
    for i in range(lados):
        a, b = i / lados * TAU, (i + 1) / lados * TAU
        m, cor = polar((a + b) / 2, 1, 0), TRONCO if i % 2 else TRONCO2
        tri(p, polar(a, r1, 0), polar(b, r1, 0), polar(b, r2, alto), cor, m)
        tri(p, polar(a, r1, 0), polar(b, r2, alto), polar(a, r2, alto), cor, m)


def saia(p, topo, r0, baixo, r1, n, vira, r, folha=0.32, cai=0.42):
    """Camada de galhos: corpo escuro em cone e uma ponta de folha clara caindo em cada bico."""
    j = [(r.uniform(0.92, 1.08), r.uniform(-0.05, 0.05)) for _ in range(n)]
    passo = TAU / n
    for i in range(n):
        a = vira + i * passo
        e, d = polar(a - passo / 2, r1 * (1 - folha), baixo + cai), polar(a + passo / 2, r1 * (1 - folha), baixo + cai)
        ponta = polar(a, r1 * j[i][0], baixo + j[i][1])
        alto, prox = polar(a, r0, topo), polar(a + passo, r0, topo)
        m = polar(a, 1, 0.6)
        tri(p, alto, e, d, FOLHA + LISO, m)
        if r0 > 1e-3:
            tri(p, alto, d, prox, FOLHA + LISO, polar(a + passo / 2, 1, 0.6))
        tri(p, e, ponta, d, CLARA + LISO, m)


def pinheiro():
    p, r = parte('arv_pinheiro'), random.Random(3)
    tronco(p, 0.34, 0.26, 1.5)
    saia(p, 3.1, 0.75, 1.0, 2.15, 8, 0.0, r, cai=0.55)
    saia(p, 4.5, 0.55, 2.35, 1.75, 8, 0.4, r, cai=0.5)
    saia(p, 5.8, 0.36, 3.75, 1.35, 7, 0.1, r, cai=0.45)
    saia(p, 7.5, 0.0, 5.1, 0.95, 6, 0.5, r, cai=0.45)


def pinheiro_longe():
    p, r = parte('arv_longe_pinheiro'), random.Random(5)
    tronco(p, 0.34, 0.28, 1.9, 3)
    saia(p, 4.1, 0.6, 1.5, 2.0, 6, 0.0, r, cai=0.55)
    saia(p, 5.8, 0.4, 3.3, 1.5, 6, 0.5, r, cai=0.5)
    saia(p, 7.6, 0.0, 4.9, 1.05, 5, 0.2, r, cai=0.5)


def tufo(p, onde, tam, n, aneis, cor, r, corte=0.35, torto=0.09, cor_topo=None):
    """Bola de folhas sem o fundo (fica virado para o chão, ninguém vê)."""
    o, t = Vector(onde), Vector(tam)
    vira = r.uniform(0, 1)
    fim = math.pi * (1 - corte * 0.5)
    linhas = [[Vector((0, 1, 0))] * n]
    for j in range(1, aneis + 1):
        g = j / aneis * fim
        linhas.append([polar(vira + i / n * TAU + (j % 2) * math.pi / n, math.sin(g), math.cos(g)) * r.uniform(1 - torto, 1 + torto) for i in range(n)])
    pt = lambda v: Vector((o.x + v.x * t.x, o.y + v.y * t.y, o.z + v.z * t.z))
    for j in range(aneis):
        k = (cor if cor_topo is None or j else cor_topo) + LISO
        for i in range(n):
            q = (i + 1) % n
            a, b, c, d = linhas[j][i], linhas[j][q], linhas[j + 1][q], linhas[j + 1][i]
            if j == 0:
                tri(p, pt(a), pt(d), pt(c), k, a + c + d)
            elif j % 2 == 0:
                tri(p, pt(a), pt(b), pt(d), k, a + b + d)
                tri(p, pt(b), pt(c), pt(d), k, b + c + d)
            else:
                tri(p, pt(a), pt(b), pt(c), k, a + b + c)
                tri(p, pt(a), pt(c), pt(d), k, a + c + d)


def copa():
    p, r = parte('arv_copa'), random.Random(9)
    tronco(p, 0.42, 0.27, 2.3)
    tufo(p, (0, 3.35, 0), (2.0, 1.45, 1.9), 8, 3, FOLHA, r, 0.5)
    tufo(p, (-1.25, 3.0, 0.75), (1.15, 0.95, 1.1), 6, 3, FOLHA, r, 0.5)
    tufo(p, (1.35, 3.15, 0.3), (1.15, 1.0, 1.1), 6, 3, FOLHA, r, 0.5)
    tufo(p, (0.1, 2.95, -1.25), (1.1, 0.95, 1.05), 6, 3, FOLHA, r, 0.5)
    tufo(p, (0.15, 4.55, 0.05), (1.3, 1.0, 1.25), 7, 3, CLARA, r, 0.75)


def copa_longe():
    p, r = parte('arv_longe_copa'), random.Random(4)
    tufo(p, (0, 2.9, 0), (2.15, 1.9, 2.1), 7, 3, FOLHA, r, 0.5, 0.1)
    tufo(p, (0.2, 4.3, 0.1), (1.35, 1.15, 1.35), 6, 2, CLARA, r, 0.9, 0.08)


def copa_bosque():
    """Copa redonda dos bosques distantes: aparece inteira, com o tronco."""
    p, r = parte('arv_bosque_copa'), random.Random(17)
    tronco(p, 0.4, 0.28, 2.2, 4)
    tufo(p, (0, 3.2, 0), (1.9, 1.3, 1.85), 8, 3, FOLHA, r, 0.5)
    tufo(p, (-1.3, 2.9, 0.4), (1.0, 0.85, 1.0), 6, 2, FOLHA, r, 0.6)
    tufo(p, (1.3, 3.0, -0.3), (1.05, 0.9, 1.0), 6, 2, FOLHA, r, 0.6)
    tufo(p, (0.1, 4.25, 0), (1.25, 0.95, 1.2), 6, 2, CLARA, r, 0.8)


def alta():
    """Árvore fina e alta (álamo): três tufos empilhados."""
    p, r = parte('arv_alta'), random.Random(12)
    tronco(p, 0.26, 0.2, 1.7)
    tufo(p, (0, 2.75, 0), (1.2, 1.5, 1.2), 7, 3, FOLHA, r, 0.5)
    tufo(p, (0.1, 4.6, 0), (0.98, 1.45, 0.98), 7, 3, FOLHA, r, 0.7)
    tufo(p, (0, 6.3, 0.05), (0.66, 1.35, 0.66), 6, 3, CLARA, r, 0.7)


# ---------- Montanhas (altura 1; o jogo estica) ----------
def pico(p, r, x0, z0, raio, alto, cols, linhas, neve, verde=0.16, inclina=0.0):
    """Pico com quinas: as colunas alternam quina (para fora) e vale (para dentro); a neve desce mais nos vales."""
    abre = math.radians(250)
    quina = [(1 if i % 2 else -1) * r.uniform(0.1, 0.26) for i in range(cols + 1)]
    desvio = [r.uniform(-0.3, 0.3) for _ in range(cols + 1)]
    P = []
    for j, t in enumerate(linhas):
        fila = []
        for i in range(cols + 1):
            a = -abre / 2 + (i + desvio[i] * (1 - t)) / cols * abre
            k = raio * (1 - t) ** 1.12 * (1 + quina[i] * min(1, (1 - t) * 1.6) + (r.uniform(-0.07, 0.07) if 0 < j else 0))
            y = alto * (t + (r.uniform(-0.028, 0.028) if 0 < j else 0))
            fila.append(Vector((x0 + math.sin(a) * k + inclina * t * alto, y, z0 + math.cos(a) * k)))
        P.append(fila)
    ponta = Vector((x0 + inclina * alto, alto, z0))
    corte = [neve + (0.07 if i % 2 else -0.07) + r.uniform(-0.05, 0.05) for i in range(cols + 1)]

    def poe(a, b, c, i):
        n = (b - a).cross(c - a)
        meio = (a + b + c) / 3
        fora = meio - Vector((x0, meio.y - alto * 0.25, z0))
        if n.dot(fora) < 0:
            n = -n
        n.normalize()
        t = meio.y / alto
        sombra = n.x < -0.12  # lado de sombra pintado, sempre o mesmo: dá volume mesmo de longe
        cor = (NEVE2 if sombra else NEVE) if t > corte[i] else (MATO2 if sombra else MATO) if t < verde + (0.05 if i % 2 else -0.03) else (ROCHA2 if sombra else ROCHA)
        tri(p, a, b, c, cor, n)
    for j in range(len(linhas) - 1):
        for i in range(cols):
            a, b, c, d = P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]
            if (i + j) % 2:
                poe(a, b, c, i)
                poe(a, c, d, i)
            else:
                poe(a, b, d, i)
                poe(b, c, d, i)
    for i in range(cols):
        poe(P[-1][i], P[-1][i + 1], ponta, i)


def montanhas():
    L, S = (0, 0.14, 0.3, 0.46, 0.6, 0.74, 0.88), (0, 0.22, 0.46, 0.7)
    r = random.Random(21)
    p = parte('mon_a')  # pico alto com dois ombros
    pico(p, r, 0, 0, 0.62, 1.0, 13, L, 0.6, inclina=0.05)
    pico(p, r, -0.5, 0.12, 0.42, 0.6, 9, S, 0.72)
    pico(p, r, 0.52, 0.16, 0.38, 0.48, 9, S, 0.8)
    r = random.Random(34)
    p = parte('mon_b')  # dois picos irmãos
    pico(p, r, -0.22, 0, 0.52, 0.92, 12, L, 0.6, inclina=-0.06)
    pico(p, r, 0.33, 0.06, 0.46, 0.74, 10, S + (0.86,), 0.64, inclina=0.05)
    pico(p, r, -0.68, 0.18, 0.32, 0.4, 8, S, 0.9)
    r = random.Random(55)
    p = parte('mon_c')  # serra comprida e baixa
    pico(p, r, 0.05, 0, 0.56, 0.72, 12, L[:-1], 0.68)
    pico(p, r, -0.55, 0.05, 0.44, 0.52, 9, S, 0.78, inclina=-0.04)
    pico(p, r, 0.62, 0.08, 0.42, 0.44, 9, S, 0.86, inclina=0.06)


# ---------- Nuvens: bolas unidas e alisadas numa casca só, com a barriga achatada ----------
def nuvem(nome, bolas, alvo, barriga=0.3):
    p = parte(nome)
    bm = bmesh.new()
    for x, y, z, r in bolas:
        g = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
        bmesh.ops.translate(bm, verts=g['verts'], vec=(x, y, z))
    me = bpy.data.meshes.new('nuvem')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('nuvem', me)
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('une', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', 0.045
    m = ob.modifiers.new('alisa', 'SMOOTH')
    m.factor, m.iterations = 0.5, 3
    dg = bpy.context.evaluated_depsgraph_get()
    n = len(ob.evaluated_get(dg).data.polygons) * 2
    m = ob.modifiers.new('menos', 'DECIMATE')
    m.ratio = alvo / n
    dg = bpy.context.evaluated_depsgraph_get()
    me2 = ob.evaluated_get(dg).to_mesh()
    me2.calc_loop_triangles()

    def chata(v):
        return Vector((v.x, v.y if v.y > 0 else v.y * barriga, v.z))
    for t in me2.loop_triangles:
        p.append(([chata(me2.vertices[v].co) for v in t.vertices], LISO))
    bpy.data.objects.remove(ob)


def nuvens():
    nuvem('nuv_a', [(-1.05, 0.02, 0, 0.36), (-0.55, 0.2, 0.05, 0.5), (0.08, 0.42, 0, 0.62), (0.62, 0.16, 0.08, 0.48), (1.1, 0.0, 0, 0.32), (0.1, 0.1, 0.4, 0.42), (-0.2, 0.1, -0.38, 0.42)], 400)
    nuvem('nuv_b', [(-0.8, 0.05, 0, 0.38), (-0.25, 0.3, 0, 0.52), (0.4, 0.14, 0.05, 0.45), (0.85, 0.0, 0, 0.28), (0.1, 0.05, 0.35, 0.36)], 320)
    nuvem('nuv_mar', [(-1.5, 0, 0, 0.45), (-0.95, 0.22, 0.05, 0.58), (-0.35, 0.1, 0.12, 0.5), (0.2, 0.42, 0, 0.72), (0.85, 0.16, 0.08, 0.55), (1.4, 0.05, 0, 0.45)], 330)


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    f.PARTES.clear()
    for m in (pinheiro, copa, alta, pinheiro_longe, copa_longe, copa_bosque, montanhas, nuvens):
        m()
    linhas = []
    for nome, tris in f.PARTES.items():
        n, m, b = f.empacota(tira(tris))
        print('%-22s %5d triângulos %5d pontos %5.1f KB' % (nome, m, n, len(b) / 1024))
        linhas.append("  %s: [%d, %d, '%s']," % (nome, n, m, b))
    SAIDA.write_text('/* Árvores, montanhas e nuvens, geradas por modelos/paisagem.py: não editar à mão (formato de 08-modelos-blender.js). */\n'
                     'Object.assign(BLENDER, {\n' + '\n'.join(linhas) + '\n});\n', encoding='utf-8')
    print('%.0f KB' % (SAIDA.stat().st_size / 1024))


if __name__ == '__main__':
    main()
