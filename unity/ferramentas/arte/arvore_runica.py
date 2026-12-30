"""Peças da tela da Árvore Rúnica: molduras e gemas dos pontos, medalhas dos marcos, a árvore do meio, o céu e os brilhos.
Uso: python arvore_runica.py [nome ...]   (precisa de: pip install bpy pillow)"""
import random
from icones import *
from toon import _poe, _malha
A = {}
def peca(meia=1.2, px=256, **k):
    def d(f): A[f.__name__] = (f, dict(meia=meia, px=px, cima=0, **k)); return f
    return d
BRANCO = '#ffffff'
def aro(r, g, c, y=0, n=72, m=14, **k):
    v = [((r + g * math.cos(2 * math.pi * j / m)) * math.cos(2 * math.pi * i / n), y + g * math.sin(2 * math.pi * j / m), (r + g * math.cos(2 * math.pi * j / m)) * math.sin(2 * math.pi * i / n)) for i in range(n) for j in range(m)]
    return pronto(_poe(_malha('aro', v, [(i * m + j, i * m + (j + 1) % m, (i + 1) % n * m + (j + 1) % m, (i + 1) % n * m + j) for i in range(n) for j in range(m)]), (0, 0, 0)), c, 0, lisa=True, **k)
def fundo(r, c='#141033', c2='#241c56'): placa((0, .12, 0), [(x, z) for x, _, z in arco(r, 0, 354, 60)], .1, cor(c), chanfro=0); placa((0, .05, 0), [(x, z) for x, _, z in arco(r * .84, 0, 354, 60)], .05, cor(c2, aceso=True), chanfro=0, linha=0)
def raios_de(n, r, larg, alto, c, g=90, y=.1, **k):
    for i in range(n): a = g + 360 * i / n; placa((r * math.cos(R(a)), y, r * math.sin(R(a))), [(-larg, 0), (larg, 0), (0, alto)], .16, c, (0, 90 - a, 0), chanfro=.02, **k)
def moldura(tipo, grande):
    fundo(.8)
    if tipo == 'pedra':
        random.seed(4); n = 9
        for i in range(n):
            a = 360 * i / n + random.uniform(-3, 3); q = [(.98 * math.cos(R(a + d)), .98 * math.sin(R(a + d))) for d in (-17, 0, 17)] + [(.7 * math.cos(R(a + d)), .7 * math.sin(R(a + d))) for d in (17, 0, -17)]
            placa((0, 0, 0), redondo([(x * random.uniform(.97, 1.03), z * random.uniform(.97, 1.03)) for x, z in q], .2, 2), .22, cor(('#59607f', '#4d5373', '#656c8c')[i % 3]), chanfro=.03, linha=.035)
        if grande: raios_de(4, .96, .16, .2, cor('#4d5373'), 45)
        return
    c, c2, joia = dict(aberto=('#8fa3e8', '#5b6fc4', '#7be8ff'), meio=('#e08a4a', '#b05a2c', '#ffd98a'), ouro=(OURO, '#ff9a1e', '#ffffff'))[tipo]
    if grande: raios_de(8, .92, .19, .27, cor(c2, 1), 90)
    elif tipo == 'ouro': raios_de(8, .94, .13, .17, cor(c2, 1), 22.5)
    aro(.86, .125, cor(c, 1)); aro(.7, .045, cor(c2, 1), -.05, linha=0)
    for i in range(4):
        a = 45 + 90 * i if not grande else 90 * i; p = (.9 * math.cos(R(a)), -.12, .9 * math.sin(R(a)))
        if tipo == 'ouro': bola(p, .115, cor(OURO2, 1), linha=.035)
        elif tipo == 'meio': bola(p, .09, cor(joia, 1), linha=.035)
        else: placa(p, estrela(.14, .6, 4, 90), .12, cor(joia, 1), (0, -a, 0), chanfro=.02, linha=.035)
for _t in ('pedra', 'aberto', 'meio', 'ouro'):
    for _g in (0, 1): A['r_%s%s' % (_t, '_g' if _g else '')] = ((lambda t, g: lambda: moldura(t, g))(_t, _g), dict(meia=1.26, px=256, cima=0))
@peca(1.26)
def r_gema():
    torno((0, 0, 0), [(.68, -.05), (.68, .06), (.47, .3), (0, .3001)], cor(BRANCO), 10, (90, 0, 0), lisa=False, linha=.045); placa((-.2, -.34, .3), [(x * .2, z * .07) for x, _, z in arco(1, 0, 345, 20)], .02, cor(BRANCO, aceso=True), (0, -28, 0), chanfro=0, linha=0)
def medalha(borda, borda2, meio, claro, tipo):
    if tipo != 'fim': raios_de(6, .84, .2, .26, cor(borda2, 1), 90)
    placa((0, 0, 0), redondo(hexag(1.0), .16, 3), .3, cor(borda, 1), chanfro=.07); placa((0, -.17, 0), redondo(hexag(.76), .16, 3), .1, cor(meio, 0 if tipo == 'fim' else 1), chanfro=.02, linha=.03); placa((0, -.23, 0), [(-.62, .06), (-.55, .36), (0, .66), (.55, .36), (.62, .06), (0, .2)], .03, cor(claro, aceso=True), chanfro=0, linha=0)
@peca(1.3)
def r_marco_on(): medalha(OURO, '#ff9a1e', '#ffd86a', '#fff0ac', 'on')
@peca(1.3)
def r_marco_prox(): medalha('#b59cff', '#38dcc0', '#7a48e8', '#9a70ff', 'prox')
@peca(1.3)
def r_marco_fim(): medalha('#565d80', '#565d80', '#2a2f4c', '#363c5e', 'fim')
@peca(1.5, 768)
def r_arvore():
    # chão de pedra com runas acesas, raízes, tronco e a copa em volta do coração
    placa((0, .9, 0), [(x, z) for x, _, z in arco(1.42, 0, 356, 90)], .1, cor('#2c2566'), chanfro=.02); aro(1.32, .06, cor('#8f7cf0', 1), .8); aro(1.02, .022, cor('#7be8ff', aceso=True), .8, linha=0)
    for i in range(12):
        a = 90 + 30 * i
        with grupo((1.17 * math.cos(R(a)), .72, 1.17 * math.sin(R(a))), (0, 90 - a, 0)): runa((0, 0), .17, cor('#8ff5ff', aceso=True))
    T, T2 = cor('#a2643c', 1), cor('#8a5030', 1)
    tubo(curva([(.02, .1, -.98), (-.05, 0, -.7), (.06, 0, -.4), (0, 0, 0)], 7), [.25, .2, .17, .15, .13], T, 16)
    for x, z, y in ((-.62, -1.04, -.05), (.64, -1.06, 0), (-.32, -1.18, -.25), (.3, -1.2, -.25)): tubo(curva([(0, y, -.72), (x * .45, y, -.9), (x * .8, y, -.98), (x, y, z)], 6), [.15, .03], T2)
    for x, z in ((-.7, .12), (.72, .16), (-.42, .66), (.46, .62), (0, .8)): tubo(curva([(0, .1, -.34), (x * .3, .1, -.1), (x * .7, .1, z * .6), (x, .1, z)], 6), [.12, .04], T)
    random.seed(7)
    for x, z, r, c in ((-.74, .1, .3, '#2f9e8c'), (.76, .12, .3, '#2f9e8c'), (-.5, .62, .34, '#38b89c'), (.52, .6, .34, '#38b89c'), (0, .84, .36, '#46cfae'), (-.86, .4, .2, '#38b89c'), (.88, .42, .2, '#46cfae'), (-.26, .92, .2, '#5fe0bc'), (.28, .9, .2, '#5fe0bc')): bola((x, .25 + random.uniform(-.08, .08), z), (r, r * .5, r * .86), cor(c))
    for x, z, c in ((-.8, .02, '#ff7ab0'), (.82, .06, '#ffd34e'), (-.56, .56, '#7be8ff'), (.58, .52, '#b59cff'), (0, .86, '#ffd34e'), (-.3, .84, '#ff7ab0'), (.32, .8, '#7be8ff')): gema((x, -.2, z), .075, .12, cor(c, aceso=True), 6, linha=.03)
@peca(1.2)
def r_raios():
    for i in range(12): a = 15 + 30 * i; b = 1.12 if i % 2 else .8; placa((0, 0, 0), [(.16 * math.cos(R(a - 12)), .16 * math.sin(R(a - 12))), (b * math.cos(R(a - 5)), b * math.sin(R(a - 5))), (b * 1.04 * math.cos(R(a)), b * 1.04 * math.sin(R(a))), (b * math.cos(R(a + 5)), b * math.sin(R(a + 5))), (.16 * math.cos(R(a + 12)), .16 * math.sin(R(a + 12)))], .02, cor(BRANCO, aceso=True), chanfro=0, linha=0)
@peca(1.2)
def r_faisca(): placa((0, 0, 0), estrela(1.1, .26, 4), .05, cor(BRANCO, aceso=True), chanfro=0, linha=0)
@peca(1.2, 512)
def r_onda():
    e = [(1.08 * math.cos(R(a)), 1.08 * math.sin(R(a))) for a in range(0, 360, 3)]; n = len(e); d = [((.93 + .035 * math.sin(R(a * 14))) * math.cos(R(a)), (.93 + .035 * math.sin(R(a * 14))) * math.sin(R(a))) for a in range(0, 360, 3)]
    pronto(_poe(_malha('onda', [(x, 0, z) for x, z in e + d], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]), (0, 0, 0)), cor(BRANCO, aceso=True), linha=0)
@peca(1.3)
def r_sel():
    for i in range(4):
        P = arco(1.12, 90 * i + 14, 90 * i + 76, 14); tubo(P, .05, cor(BRANCO, aceso=True), linha=.035); a = 90 * i; placa((1.14 * math.cos(R(a)), 0, 1.14 * math.sin(R(a))), [(-.1, .1), (.1, .1), (0, -.12)], .06, cor(OURO2, aceso=True), (0, 90 - a, 0), chanfro=0, linha=.035)
def ceu(saida):
    """Nuvens de estrelas em cores chapadas, que emendam nas bordas."""
    import numpy as np
    from PIL import Image, ImageDraw
    novo(); T = 1536; m = bpy.data.materials.new('ceu'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = t.nodes; l = t.links; tx = n.new('ShaderNodeTexCoord'); se = n.new('ShaderNodeSeparateXYZ'); l.new(tx.outputs['UV'], se.inputs[0]); jun = []
    # girar x e y em dois círculos (ruído em quatro dimensões) faz a imagem emendar
    for s, f in ((0, 'COSINE'), (0, 'SINE'), (1, 'COSINE'), (1, 'SINE')): a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; a.inputs[1].default_value = 2 * math.pi; l.new(se.outputs[s], a.inputs[0]); b = n.new('ShaderNodeMath'); b.operation = f; l.new(a.outputs[0], b.inputs[0]); jun.append(b)
    co = n.new('ShaderNodeCombineXYZ'); [l.new(jun[i].outputs[0], co.inputs[i]) for i in range(3)]; no = n.new('ShaderNodeTexNoise'); no.noise_dimensions = '4D'; no.inputs['Scale'].default_value = .62; no.inputs['Detail'].default_value = 2.2; l.new(co.outputs[0], no.inputs['Vector']); l.new(jun[3].outputs[0], no.inputs['W'])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements; tons = ((0, '#151238'), (.42, '#1b1747'), (.5, '#231d58'), (.57, '#2d256b'), (.64, '#392e80'))
    while len(e) < len(tons): e.new(.5)
    for a, (p, c) in zip(e, tons): a.position = p; a.color = (*rgb(c), 1)
    l.new(no.outputs[0], r.inputs[0]); em = n.new('ShaderNodeEmission'); l.new(r.outputs[0], em.inputs[0]); o = n.new('ShaderNodeOutputMaterial'); l.new(em.outputs[0], o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=2, rotation=(R(90), 0, 0)); bpy.context.object.data.materials.append(m); foto(saida, T, 1.0, cima=0, amostras=16); i = Image.open(saida).convert('RGB'); q = i.resize((T * 2, T * 2), Image.LANCZOS); d = ImageDraw.Draw(q); random.seed(3)
    for k in range(240):
        x, y, a = random.uniform(30, 2 * T - 30), random.uniform(30, 2 * T - 30), random.choice((2, 2, 3, 3, 4, 9, 13)); c = random.choice(('#6f66c8', '#8f86e6', '#c9c4ff', '#7fd8f0'))
        if a > 6: d.polygon([(x + (a if j % 2 == 0 else a * .26) * math.cos(R(45 * j)), y + (a if j % 2 == 0 else a * .26) * math.sin(R(45 * j))) for j in range(8)], fill=c)
        else: d.ellipse((x - a, y - a, x + a, y + a), fill=c)
    q.resize((T, T), Image.LANCZOS).save(saida, optimize=True)
def halo(saida):
    """Clarão macio, para tingir."""
    import numpy as np
    from PIL import Image
    T = 256; y, x = np.mgrid[0:T, 0:T] + .5; a = np.clip(1 - np.hypot(x - T / 2, y - T / 2) / (T / 2), 0, 1); a = a * a * (3 - 2 * a); a = np.clip(a * 255 + np.random.default_rng(1).uniform(-.5, .5, a.shape), 0, 255).round().astype('uint8'); i = np.full((T, T, 4), 255, 'uint8'); i[..., 3] = a; Image.fromarray(i).save(saida, optimize=True)
if __name__ == '__main__':
    for k in (sys.argv[1:] or [*A, 'r_ceu', 'r_halo']):
        if k == 'r_ceu': ceu(SAI / 'r_ceu.png'); continue
        if k == 'r_halo': halo(SAI / 'r_halo.png'); continue
        novo(); f, a = A[k]; f(); foto(SAI / (k + '.png'), a['px'], a['meia'], cima=0)
        from PIL import Image; Image.open(SAI / (k + '.png')).save(SAI / (k + '.png'), optimize=True)
