"""Ícones das outras abas (Colecionáveis, Despertar, Mascote, Treinos, Atividades e Cosméticos), no mesmo estilo de icones.py, com as partes que se mexem separadas, e as pecinhas dos efeitos.
Uso: python icones_abas.py [nome ...]"""
import icones
from icones import *
PELE, BRANCO, TINTA = '#ff8a2e', '#fff8ee', '#241a40'
C = {'b_opc_atlas': ('base', *[f'g{i}' for i in range(30)]), 'b_opc_fish': ('livro', 'rabo', 'peixe'), 'b_opc_des': ('base', 'fogo'), 'b_opc_ceu': ('lua', 'estrela'), 'b_opc_evo': ('caudas', 'cabeca'), 'b_opc_ppet': ('cabeca', 'pincel'), 'b_opc_hat': ('cabeca', 'chapeu'),
     'b_opc_mem': ('base', 'cristal', 'm0', 'm1', 'm2', 'm3', 'm4'), 'b_opc_selo': ('base', 'pena'), 'b_opc_equ': ('base', 'cajado'), 'b_opc_esp': ('espelho', 'vulto'), 'b_opc_up': ('alvo', 'flecha'), 'b_opc_daily': ('base', 'v0', 'v1', 'v2', 'lapis'), 'b_opc_contr': ('papel', 'assina', 'carimbo', 'pena'),
     'b_opc_hist': ('base', 'pena'), 'b_opc_gar': ('base', 'f0', 'f1', 'f2'), 'b_opc_alq': ('fogo', 'base'), 'b_opc_reino': ('base', 'pas'), 'b_opc_alqr': ('base', 'liquido', 'relogio')}
def disco(p, r, g, c, lados=40, **k): torno(p, [(r, -g / 2), (r, g / 2)], c, lados, (90, 0, 0), **k)
def aro(p, r, g, c, n=40, **k): tubo([(p[0] + r * math.cos(R(a)), p[1], p[2] + r * math.sin(R(a))) for a in (360 * i / n for i in range(n + 1))], g, c, **k)
def oval(p, x, z, g, c, **k): placa(p, [(x * math.cos(R(a)), z * math.sin(R(a))) for a in range(0, 360, 12)], g, c, **k)

def raposa(p=(0, 0, 0), t=1, pelo=PELE, ponta='#5a2c1e', orelhas=True):
    with grupo(p, t=t):
        for s in (-1, 1):
            if orelhas:
                with grupo((s * .5, .12, .46), (0, s * 16, 0)): placa((0, 0, 0), redondo([(-.3, -.2), (.3, -.2), (.06 * s, .68)], .1, 3), .2, cor(pelo, 1), chanfro=.04); placa((.05 * s, -.02, .44), redondo([(-.105, -.1), (.105, -.1), (.005, .25)], .1, 3), .23, cor(ponta), chanfro=.03, linha=0); placa((0, -.12, .04), redondo([(-.16, -.14), (.16, -.14), (.03 * s, .34)], .12, 3), .06, cor('#ffd9b8'), chanfro=.01, linha=0)
        M = lambda L: curva(L + [(-x, z) for x, z in L[::-1] if x > 0], 5, True)
        placa((0, 0, 0), M([(0, .6), (.44, .52), (.72, .2), (1.04, -.2), (.7, -.4), (.34, -.62), (0, -.68)]), .56, cor(pelo, 1), chanfro=.16, seg=5); placa((0, -.28, 0), M([(0, -.2), (.22, -.02), (.52, -.06), (.93, -.19), (.64, -.37), (.3, -.55), (0, -.6)]), .1, cor(BRANCO), chanfro=.03, linha=0)
        bola((0, -.4, -.3), (.27, .2, .19), cor(BRANCO, 1), linha=.022); bola((0, -.6, -.19), (.12, .08, .085), cor('#3a1c22', 1), linha=0); placa((0, -.3, .42), [(-.07, .1), (0, -.2), (.07, .1)], .06, cor(ponta), chanfro=0, linha=0)
        for s in (-1, 1): bola((s * .38, -.36, .06), (.15, .08, .2), cor('#2a1422'), linha=0); bola((s * .38 - .05, -.45, .14), .06, cor('#ffffff', aceso=True), linha=0); bola((s * .38 + .05, -.44, -.04), .028, cor('#ffffff', aceso=True), linha=0); oval((s * .36, -.3, .34), .1, .05, .05, cor(BRANCO), linha=0, chanfro=0); tubo(curva([(0, -.62, -.3), (s * .08, -.6, -.39), (s * .19, -.56, -.35)], 4), .022, cor('#3a1c22'), linha=0)

@icone(1.15, cima=4)
def b_opc_relic():
    P = curva([(-.56, .1, 1.0), (-.52, .05, .55), (-.28, 0, .16), (0, 0, .02), (.28, 0, .16), (.52, .05, .55), (.56, .1, 1.0)], 5)
    for i, q in enumerate(P):
        if i % 3 == 0: bola(q, .085 if i % 6 else .11, cor(OURO, 1), lados=14)
    tubo(P, .04, cor(OURO2)); disco((0, 0, -.44), .6, .2, cor(OURO, 1), 40, chanfro=.04)
    for i in range(8): a = 45 * i + 22.5; bola((.6 * math.cos(R(a)), -.05, -.44 + .6 * math.sin(R(a))), .11, cor(OURO2, 1), lados=14)
    torno((0, 0, .18), [(.1, 0), (.14, .1), (.1, .2)], cor(OURO, 1), 16); gema((0, -.08, -.44), .42, .2, cor('#ff3f6e', 1), 8, (90, 22.5, 0)); oval((0, -.3, -.44), .2, .2, .04, cor('#ff9ab4', aceso=True), linha=0, chanfro=0); marca('pedra', 0, -.3, -.44)
@icone(1.15, cima=12)
def b_opc_achs():
    caixa((0, 0, -.94), (.92, .8, .26), cor('#7a3fd0', 1), chanfro=.05); caixa((0, -.42, -.94), (.44, .05, .14), cor(OURO, 1), chanfro=.02, linha=0); torno((0, 0, -.8), [(.36, 0), (.3, .1), (.11, .2), (.1, .36), (.2, .44)], cor(OURO, 1), 32)
    for s in (-1, 1): tubo(curva([(s * .58, 0, .72), (s * .98, 0, .78), (s * 1.0, 0, .32), (s * .66, 0, .02), (s * .36, 0, -.02)], 7), .085, cor(OURO, 1))
    torno((0, 0, -.4), [(.14, 0), (.4, .14), (.58, .42), (.66, .84), (.7, 1.22), (.76, 1.24), (.76, 1.36), (.64, 1.36), (.6, 1.2), (0, 1.1)], cor(OURO, 1), 40); estrela3d((0, -.72, .36), .33, cor('#ffffff', 1), .3, (-8, 0, 0)); marca('boca', 0, 0, .95)

def _globo(g):
    with grupo((-.04, 0, .2), (0, 20, 0)):
        bola((0, 0, 0), .74, cor('#2f55d8', 1), lados=44)
        def s(lat, lon, r=.76): a = R(lon + g); return (r * math.cos(R(lat)) * math.sin(a), -r * math.cos(R(lat)) * math.cos(a), r * math.sin(R(lat)))
        for q in range(3):
            E = [(-36, 8), (-8, -14), (20, 6), (44, -18), (10, 40), (-22, 58)]; 
            for i, j in ((0, 1), (1, 2), (2, 3), (2, 4), (4, 5)):
                a, b = E[i], E[j]; tubo([s(a[0] + (b[0] - a[0]) * t / 5, a[1] + (b[1] - a[1]) * t / 5 + q * 120) for t in range(6)], .02, cor('#9fd0ff', aceso=True), 6, linha=0)
            for i, (la, lo) in enumerate(E):
                v = Vector(s(la, lo + q * 120, .78)); rot = (v.normalized()).to_track_quat('-Y', 'Z').to_matrix().to_4x4(); GRUPO.append(GRUPO[-1] @ Matrix.Translation(v) @ rot); placa((0, 0, 0), estrela(.16 if i in (0, 3, 5) else .12, .42, 5), .05, cor('#ffe27a' if i % 2 else '#ffffff', aceso=True), chanfro=0, linha=0); GRUPO.pop()
@icone(1.2, cima=8)
def b_opc_atlas():
    if faz('base'):
        torno((0, 0, -1.08), [(.62, 0), (.6, .1), (.34, .18), (.12, .24), (.1, .44)], cor(OURO, 1), 36)
        with grupo((-.04, 0, .2), (0, 20, 0)): tubo([(x, 0, z) for x, _, z in arco(.9, -98, 98, 30)], .075, cor(OURO, 1)); [bola((0, 0, s * .88), .11, cor(OURO2, 1), lados=16) for s in (-1, 1)]
    if icones.SO is None: _globo(0)
    elif icones.SO[0] == 'g': _globo(int(icones.SO[1:]) * 4)
    marca('meio', -.04, -.7, .2)

# o livro História da Torre: fechado, com o cristal na capa e a pena de Ilvara
@icone(1.2, cima=8)
def b_opc_hist():
    if faz('base'):
        with grupo((-.06, .1, -.04), (0, 0, 15)):
            caixa((.05, 0, 0), (1.42, .34, 1.84), cor(CREME), chanfro=.03); tubo([(-.74, 0, -.98), (-.74, 0, .98)], .25, cor('#6a2416', 1), 16)
            for k in (-.06, .06): caixa((.78, k, 0), (.03, .02, 1.78), cor('#c9ad7a'), linha=0)
            for s in (-1, 1): caixa((.02, s * .22, 0), (1.56, .11, 2.0), cor('#a8392a', 1), chanfro=.05)
            for z in (-.62, .62): tubo([(-.74, 0, z - .05), (-.74, 0, z + .05)], .285, cor(OURO, 1), 18)
            for x, z in ((.68, .86), (.68, -.86)): caixa((x, -.24, z), (.26, .14, .3), cor(OURO, 1), chanfro=.03)
            placa((.06, -.29, 0), redondo([(-.5, -.72), (.5, -.72), (.5, .72), (-.5, .72)], .12, 4), .03, cor(OURO2, 1), chanfro=.01, linha=0); placa((.06, -.31, 0), redondo([(-.44, -.66), (.44, -.66), (.44, .66), (-.44, .66)], .1, 4), .04, cor('#8a2a1e', 1), chanfro=.01, linha=0)
            placa((.06, -.38, 0), [(0, -.56), (.32, .16), (0, .54), (-.32, .16)], .14, cor(MANA, 1), chanfro=.05); placa((-.05, -.47, .2), [(0, -.1), (.1, .02), (.02, .2), (-.09, .0)], .02, cor('#e6fffa', aceso=True), chanfro=0, linha=0)
    if faz('pena'):
        with grupo((.5, -.62, -.9), (0, 24, 0), 1.06): torno((0, 0, -.02), [(0, 0), (.07, .2)], cor(OURO, 1), 12); placa((0, 0, .2), curva([(0, 0), (-.2, .28), (-.24, .74), (.02, 1.2), (.22, .8), (.2, .3)], 5, True), .08, cor('#f4f0ff', 1), chanfro=.02); tubo([(0, -.05, .16), (0, -.05, 1.3)], .024, cor('#9a8fd0'), 8, linha=0)
    marca('ponta', .5, -.62, -.9)
@icone(1.2, cima=6)
def b_opc_fish():
    if faz('livro'):
        with grupo((-.08, .5, -.06), (0, 0, 16)):
            caixa((.02, 0, 0), (1.46, .34, 1.86), cor(CREME), chanfro=.03); tubo([(-.78, 0, -.96), (-.78, 0, .96)], .24, cor('#0f6f86'), 16)
            for y in (-.21, .21): caixa((0, y, 0), (1.62, .12, 2.0), cor('#1fa3b8', 1), chanfro=.05)
            for z in (.86, -.86): caixa((.66, -.27, z), (.34, .1, .32), cor(OURO, 1), chanfro=.05)
            for z in (.6, -.6): torno((-.78, 0, z - .07), [(.27, 0), (.27, .14)], cor(OURO, 1), 20)
            for k in range(3): tubo(curva([(-.5 + i * .13, -.29, -.62 + k * .15 + .05 * (-1) ** i) for i in range(9)], 4), .03, cor('#aef4ff', aceso=True), 8, linha=0)
    with grupo((.1, -.5, .12), (0, -24, 0), 1.16):
        if faz('rabo'): placa((.62, 0, 0), curva([(-.16, 0), (.16, .34), (.42, .42), (.3, 0), (.42, -.42), (.16, -.34)], 5, True), .14, cor('#ff6a2a', 1), chanfro=.03)
        if faz('peixe'):
            placa((.02, .05, .36), curva([(-.3, -.06), (-.1, .24), (.26, .2), (.34, -.1)], 5, True), .12, cor('#ff6a2a', 1), chanfro=.02); bola((0, 0, 0), (.62, .3, .44), cor('#ffa12e', 1), lados=36); bola((-.08, -.07, -.14), (.46, .26, .26), cor('#ffe6b0'), linha=0)
            for x in (.1, .34): tubo(curva([(x, -.29 + .1 * (x > .2), -.26 + .1 * (x > .2)), (x - .07, -.33 + .1 * (x > .2), 0), (x, -.29 + .1 * (x > .2), .26 - .1 * (x > .2))], 5), .045, cor('#ffffff', aceso=True), 8, linha=0)
            bola((-.32, -.24, .1), (.13, .07, .14), cor('#ffffff', aceso=True), linha=.02); bola((-.34, -.31, .1), (.075, .05, .09), cor(TINTA), linha=0); bola((-.37, -.36, .14), .028, cor('#ffffff', aceso=True), linha=0); placa((.02, -.32, -.16), curva([(-.02, .1), (.22, .02), (.2, -.16), (.02, -.08)], 4, True), .06, cor('#ff6a2a', 1), chanfro=.015, linha=.03); tubo(curva([(-.56, -.1, -.1), (-.46, -.2, -.14), (-.38, -.24, -.1)], 4), .022, cor(TINTA), linha=0)
    marca('rabo', .1 + .46 * .9 * 1.16, -.5, .12 + .46 * .4 * 1.16)
@icone(1.2, cima=8)
def b_opc_arvore():
    torno((0, 0, -1.08), [(.72, 0), (.7, .12), (.56, .2)], cor(PEDRA, 1), 32); tubo(curva([(0, 0, -.94), (.03, 0, -.5), (0, 0, -.1), (0, 0, .7)], 6), [.24, .09], cor('#8a63f0', 1))
    for i in range(3): tubo(curva([(0, 0, -.8), (.2 * math.sin(R(-60 + 60 * i)), -.24, -.86), (.44 * math.sin(R(-60 + 60 * i)), -.4, -.9)], 4), [.12, .04], cor('#8a63f0', 1))
    O = [(-.86, .06, '#ffc02e'), (-.56, .68, '#2fd0a8'), (0, .92, '#ff4f86'), (.56, .68, '#4a9cff'), (.86, .06, '#ff8a2e')]
    for i, (x, z, c) in enumerate(O):
        if i != 2: tubo(curva([(0, 0, -.34 + .2 * (abs(x) < .7)), (x * .5, 0, -.24 + .34 * (abs(x) < .7)), (x * .9, 0, z * .5 if z > .3 else -.1), (x, 0, z)], 6), [.11, .06], cor('#8a63f0', 1))
        pedra_runa((x, -.1, z), .27, c, '#' + ''.join('%02x' % int(int(c[j:j + 2], 16) * .5) for j in (1, 3, 5)), '#ffffff'); marca(f'o{i}', x, -.25, z)
@icone(1.2, cima=4)
def b_opc_des():
    if faz('base'):
        for s in (-1, 1): placa((s * .36, .12, .7), [(-.3 * s, .42), (.26 * s, .42), (.06 * s, -.5), (-.42 * s, -.36)], .1, cor('#7a3fd0' if s < 0 else '#ff4f86', 1), chanfro=.02)
        placa((0, 0, -.26), redondo(estrela(.86, .88, 12), .3, 3), .2, cor(OURO, 1), chanfro=.04); disco((0, -.12, -.26), .62, .1, cor('#3a2a90'), 44, linha=.03); aro((0, -.18, -.26), .63, .05, cor(OURO2, 1)); caixa((0, 0, .66), (.5, .2, .16), cor(OURO, 1), chanfro=.05)
    if faz('fogo'): chama((0, -.3), .58, -.4)
@icone(1.15, cima=0)
def b_opc_ceu():
    if faz('lua'): lua((-.06, .2, -.02), .94, '#a98bff', (0, -20, 0)); estrelinha((-.16, -.2, .78), .17, cor('#ffffff', aceso=True)); estrelinha((.74, -.2, -.62), .2, cor(CIANO, aceso=True))
    if faz('estrela'): estrela3d((.3, -.3, .1), .68, cor('#ffc928', 1), .36, (0, 8, 0))
    marca('e', .3, -.3, .1)
@icone(1.2, cima=10)
def b_opc_pexp():
    with grupo((0, 0, 0), (0, 0, -14)):
        caixa((0, .05, -.24), (1.2, .7, 1.36), cor('#c0682e', 1), chanfro=.16, seg=4); torno((-.72, .05, .66), [(.24, 0), (.24, 1.44)], cor('#2fa88a', 1), 28, (0, 90, 0))
        for x in (-.4, .4): torno((x - .07, .05, .66), [(.27, 0), (.27, .14)], cor('#7a3c1a', 1), 28, (0, 90, 0))
        caixa((0, -.3, .18), (1.24, .2, .5), cor('#e08a3e', 1), chanfro=.08, seg=3); caixa((0, -.38, -.52), (.76, .28, .52), cor('#e08a3e', 1), chanfro=.08, seg=3)
        for x in (-.34, .34): caixa((x, -.44, .02), (.13, .06, .44), cor('#7a3c1a', 1), chanfro=.02); caixa((x, -.49, -.08), (.2, .07, .17), cor(OURO, 1), chanfro=.03)
    with grupo((.52, -.9, -.56), (0, 10, 0)):
        placa((0, 0, 0), [(-.42, .36), (-.14, .3), (.14, .38), (.42, .32), (.42, -.38), (.14, -.32), (-.14, -.4), (-.42, -.34)], .06, cor(CREME), chanfro=.01); tubo(curva([(-.28, -.06, -.2), (-.12, -.06, .06), (.06, -.06, -.06), (.2, -.06, .14)], 5), .03, cor(VERM), 8, linha=0)
        for a in (45, -45): caixa((.24, -.07, .18), (.24, .03, .07), cor(VERM), (0, a, 0), 0, linha=0)
def _cauda(a, c, p):
    with grupo((0, .3, -.45), (0, a, 0)): placa((0, 0, 0), curva([(-.06, .1), (-.3, .7), (-.26, 1.1), (0, 1.5), (.26, 1.1), (.3, .7), (.06, .1)], 5, True), .2, cor(c, 1), chanfro=.06); placa((0, -.06, 0), curva([(-.262, 1.1), (-.12, 1.02), (0, 1.12), (.12, 1.0), (.262, 1.1), (0, 1.5)], 4, True), .2, cor(p), chanfro=.03, linha=0)
@icone(1.25, cima=4)
def b_opc_evo():
    if faz('caudas'):
        for a in (-78, 78, -40, 40, 0): _cauda(a, PELE, BRANCO)
    if faz('cabeca'): raposa((0, -.5, -.36), .9); gema((0, -1.0, .1), .1, .16, cor(CIANO, 1), 6)
    marca('pe', 0, .3, -.45)
@icone(1.2, cima=4)
def b_opc_ppet():
    if faz('cabeca'): raposa((-.1, 0, 0), .98, '#5a8cff', '#2a2f80')
    if faz('pincel'):
        with grupo((.62, -1.0, -.5), (0, -38, 0)): tubo([(0, 0, -.72), (0, 0, .2)], [.06, .09], cor('#8a4b2a', 1)); torno((0, 0, .16), [(.1, 0), (.13, .2)], cor('#dfe6f4', 1), 18); torno((0, 0, .36), [(.14, 0), (.18, .16), (.12, .36), (0, .52)], cor('#ff4f9a', 1), 20)
    marca('ponta', .62 - .88 * math.sin(R(38)), -1, -.5 + .88 * math.cos(R(38)))
@icone(1.25, cima=4)
def b_opc_hat():
    if faz('cabeca'): raposa((0, 0, -.38), .96)
    if faz('chapeu'):
        with grupo((0, -.12, .2), (10, -8, 0)):
            torno((0, 0, 0), [(.92, 0), (.96, .05), (.9, .1), (.5, .14)], cor('#6d3fe0', 1), 40); torno((0, 0, .1), [(.5, 0), (.46, .2)], cor(OURO, 1), 36); tubo(curva([(0, 0, .28), (.02, 0, .6), (.1, 0, .86), (.34, 0, 1.0)], 6), [.45, .36, .28, .05][0:1] + [.05], cor('#6d3fe0', 1), 24); estrela3d((0, -.46, .46), .17, cor(OURO2, 1), linha=.03); bola((.36, 0, 1.0), .1, cor(OURO, 1), lados=16)

RUNAS = [('#ffc02e', 90), ('#ff5f9a', 162), ('#4a9cff', 234), ('#b06cff', 306), ('#2fd0a8', 18)]
@icone(1.2, cima=0)
def b_opc_mem():
    if faz('base'): disco((0, .3, 0), .66, .1, cor('#3a3aa0'), 44); aro((0, .2, 0), .84, .05, cor(OURO, 1)); disco((0, .2, 0), .46, .1, cor('#5a55d0'), 44, linha=0)
    for i, (c, a) in enumerate(RUNAS):
        x, z = .84 * math.cos(R(a)), .84 * math.sin(R(a)); marca(f'm{i}', x, -.2, z)
        if faz(f'm{i}'): pedra_runa((x, 0, z), .33, c, '#' + ''.join('%02x' % int(int(c[j:j + 2], 16) * .5) for j in (1, 3, 5)), '#ffffff')
    if faz('cristal'): gema((0, -.3, -.02), .24, .56, cor(CIANO, 1), 6)
    marca('c', 0, -.4, 0)
SELO = [(.0, .62), (-.364, -.502), (.59, .192), (-.59, .192), (.364, -.502)]
@icone(1.6, cima=0)
def b_opc_selo():
    with grupo((-.08, 0, 0)):
        if faz('base'):
            disco((0, .1, 0), .9, .16, cor('#4a1f78', 1), 48); aro((0, 0, 0), .88, .08, cor(OURO, 1)); 
            for i in range(5): a, b = SELO[i], SELO[(i + 1) % 5]; tubo([(a[0], -.02, a[1]), (b[0], -.02, b[1])], .045, cor('#ffe27a', aceso=True), 8, linha=0)
            for x, z in SELO: bola((x, -.08, z), .1, cor(MANA, 1), lados=18, linha=.03)
    if faz('pena'):
        x, z = SELO[0]
        with grupo((x - .08, -.5, z), (0, 52, 0), .8): gema((0, 0, .2), .13, .2, cor(CIANO, 1), 6); torno((0, 0, .32), [(.1, 0), (.12, .16)], cor(OURO, 1), 16); placa((0, 0, .46), curva([(0, 0), (-.2, .3), (-.22, .7), (.02, 1.16), (.2, .8), (.2, .34)], 5, True), .08, cor('#ff7ac0', 1), chanfro=.02); tubo([(0, -.05, .46), (0, -.05, 1.4)], .022, cor('#fff0f8'), 8, linha=0)
    for i, (x, z) in enumerate(SELO): marca(f's{i}', x - .08, -.1, z)
@icone(1.2, cima=0)
def b_opc_equ():
    if faz('base'):
        for a0, a1, c in ((28, 62, VERM), (62, 118, '#4fd06a'), (118, 152, VERM)): q = [(1.02 * math.cos(R(a)), 1.02 * math.sin(R(a))) for a in range(a0, a1 + 1, 4)]; placa((0, .4, -.62), [(x * 1.5, z * 1.5) for x, z in q] + [(x * 1.16, z * 1.16) for x, z in q[::-1]], .14, cor(c, 1), chanfro=.02)
        torno((0, .1, -1.1), [(.66, 0), (.62, .16), (.4, .26), (.3, .42)], cor(PEDRA, 1), 30)
    if faz('cajado'):
        with grupo((0, -.3, -.74)):
            tubo([(0, 0, 0), (0, 0, 1.06)], .09, cor(MADEIRA, 1)); torno((0, 0, .5), [(.13, 0), (.13, .12)], cor(OURO, 1), 16); torno((0, 0, .98), [(.13, 0), (.15, .14)], cor(OURO, 1), 16)
            for s in (-1, 1): tubo(curva([(0, 0, 1.1), (s * .3, 0, 1.24), (s * .33, 0, 1.54), (s * .14, 0, 1.78)], 6), [.09, .04], cor(OURO, 1))
            gema((0, -.04, 1.5), .2, .28, cor(CIANO, 1), 6)
    marca('pe', 0, -.3, -.74); marca('gema', 0, -.3, .78)
@icone(1.2, cima=4)
def b_opc_alqr():
    if faz('base'):
        torno((0, 0, -1.06), [(.5, 0), (.62, .1), (.84, .42), (.86, .7), (.66, 1.04), (.3, 1.24), (.26, 1.62), (.36, 1.64), (.36, 1.76), (.26, 1.76)], cor('#d8ecff', 1), 44)
        torno((0, -.02, .28), [(.3, 0), (.3, .12)], cor(OURO, 1), 30); 
    if faz('liquido'):
        q = [(.74 * math.cos(R(a)), .66 * math.sin(R(a)) - .42) for a in range(168, 373, 8)]; onda = [(.72 - .06 * i, -.29 + .05 * math.sin(i * .9)) for i in range(1, 24)]; placa((0, -.95, 0), q + onda, .06, cor('#4fe06a', 1), chanfro=.01, linha=0); oval((-.42, -1.0, -.34), .09, .2, .04, cor('#d8ffd0', aceso=True), linha=0, chanfro=0)
    if faz('relogio'):
        with grupo((.5, -1.2, -.62)): disco((0, 0, 0), .42, .14, cor(OURO, 1), 36); disco((0, -.09, 0), .32, .04, cor(CREME), 36, linha=0); caixa((0, -.13, .1), (.06, .03, .24), cor(TINTA), linha=0, chanfro=0); caixa((.08, -.13, 0), (.2, .03, .06), cor(TINTA), linha=0, chanfro=0); caixa((0, 0, .46), (.16, .12, .12), cor(OURO, 1), chanfro=.02)
    marca('boca', 0, 0, .7); marca('meio', -.08, -1, -.5)
@icone(1.2, cima=4)
def b_opc_esp():
    if faz('espelho'):
        torno((0, .1, -1.14), [(.6, 0), (.56, .12), (.3, .2)], cor('#7a3fd0', 1), 32); oval((0, .1, .02), .78, 1.04, .2, cor(OURO, 1), chanfro=.05); oval((0, -.04, .02), .6, .86, .06, cor('#4a2fb0', aceso=True), linha=.03); oval((0, -.09, .02), .44, .68, .03, cor('#7a5ae8', aceso=True), linha=0, chanfro=0)
        gema((0, -.02, 1.1), .14, .2, cor('#ff4f86', 1), 6); [bola((s * .78, 0, .02), .12, cor(OURO2, 1), lados=16) for s in (-1, 1)]
    if faz('vulto'):
        with grupo((0, -.3, -.16), t=.92): placa((0, 0, 0), curva([(0, .72), (.3, .5), (.36, .1), (.42, -.44), (0, -.56), (-.42, -.44), (-.36, .1), (-.3, .5)], 5, True), .2, cor('#2a1a5a', 1), chanfro=.05); oval((0, -.14, .22), .2, .25, .04, cor('#0e0a26'), linha=0, chanfro=0); [oval((s * .085, -.18, .22), .05, .075, .03, cor(CIANO, aceso=True), linha=0, chanfro=0) for s in (-1, 1)]
    marca('mao', .1, -.5, -.1)
@icone(1.15, cima=0)
def b_opc_up():
    if faz('alvo'):
        for i, (r, c) in enumerate(((.92, '#e23a4e'), (.7, '#fff8ee'), (.48, '#e23a4e'), (.25, '#ffd23e'))): disco((-.1, -i * .1, -.1), r, .12, cor(c, 1), 48, linha=LINHA if i == 0 else 0)
        for s in (-1, 1): tubo([(-.1 + s * .5, .3, -.8), (-.1 + s * .72, .3, -1.18)], .09, cor(MADEIRA, 1))
    if faz('flecha'):
        with grupo((-.1, -.6, -.1), (0, 48, 0)):
            tubo([(0, 0, 0), (0, 0, 1.3)], .06, cor(MADEIRA, 1))
            for s in (-1, 1): placa((0, 0, 1.2), [(0, -.18), (s * .2, 0), (s * .2, .36), (0, .18)], .07, cor(CIANO, 1), chanfro=.015)
    marca('meio', -.1, -.6, -.1)
@icone(1.2, cima=0)
def b_opc_daily():
    with grupo((-.12, 0, 0)):
        if faz('base'):
            caixa((0, 0, -.06), (1.5, .16, 1.96), cor('#b0662e', 1), chanfro=.08, seg=4); caixa((0, -.12, -.1), (1.24, .06, 1.64), cor(CREME), chanfro=.02, linha=.03); caixa((0, -.16, .84), (.64, .2, .22), cor(OURO, 1), chanfro=.06); disco((0, -.16, 1.0), .15, .16, cor(OURO, 1), 24)
            for i in range(3): caixa((-.38, -.18, .42 - i * .5), (.32, .05, .32), cor('#ffffff'), chanfro=.02, linha=.035); caixa((.2, -.17, .47 - i * .5), (.6, .03, .08), cor('#c9a77a'), chanfro=0, linha=0); caixa((.1, -.17, .33 - i * .5), (.4, .03, .07), cor('#dcc39c'), chanfro=0, linha=0)
        for i in range(3):
            V = [(-.5, .44 - i * .5), (-.4, .32 - i * .5), (-.18, .62 - i * .5)]
            if faz(f'v{i}'): tubo([(x, -.3, z) for x, z in V], .07, cor('#3fc455', 1), linha=.035)
            for j, (x, z) in enumerate(V): marca(f'v{i}{j}', x - .12, -.3, z)
    if faz('lapis'):
        with grupo((-.18 - .12, -.7, .62 - 1.0), (0, 42, 0), 1.0): torno((0, 0, 0), [(0, 0), (.05, .1)], cor(TINTA), 12); torno((0, 0, .09), [(.05, 0), (.14, .2)], cor('#ffd9a8', 1), 12); torno((0, 0, .28), [(.14, 0), (.14, .86)], cor('#ffb02e', 1), 6, lisa=False); torno((0, 0, 1.13), [(.15, 0), (.15, .12)], cor('#dfe6f4', 1), 16); torno((0, 0, 1.25), [(.14, 0), (.13, .16)], cor('#ff7aa0', 1), 16)
@icone(1.2, cima=0)
def b_opc_contr():
    with grupo((-.06, 0, 0)):
        if faz('papel'):
            caixa((0, 0, 0), (1.3, .1, 1.7), cor(CREME), chanfro=.02)
            for z in (.88, -.88): torno((-.8, -.02, z), [(.17, 0), (.17, 1.6)], cor('#ffe2ac', 1), 24, (0, 90, 0)); [torno((x, -.02, z), [(.2, 0), (.2, .12)], cor(OURO, 1), 20, (0, 90, 0)) for x in (-.9, .78)]
            for i, l in enumerate((.9, .76, .9)): caixa((-.45 + l / 2, -.08, .52 - i * .22), (l, .03, .07), cor('#c9a77a'), chanfro=0, linha=0)
        A = curva([(-.48, -.32), (-.4, -.16), (-.32, -.34), (-.22, -.18), (-.14, -.34), (-.02, -.26), (.12, -.3)], 5)
        if faz('assina'): tubo([(x, -.1, z) for x, z in A], .035, cor('#3a2a90'), 8, linha=0)
        for i in range(0, 31, 5): marca(f'a{i // 5}', A[i][0] - .06, -.1, A[i][1])
        if faz('carimbo'): placa((.34, -.14, -.5), redondo(estrela(.3, .88, 10), .4, 3), .14, cor('#e23a4e', 1), chanfro=.03); estrela3d((.34, -.24, -.5), .16, cor('#ff8a98', 1), .3, linha=0)
        marca('selo', .28, -.2, -.5)
    if faz('pena'):
        with grupo((A[30][0] - .06, -.6, A[30][1]), (0, 34, 0), .98): torno((0, 0, 0), [(0, 0), (.07, .24)], cor(OURO, 1), 12); placa((0, 0, .2), curva([(0, 0), (-.22, .3), (-.24, .74), (.04, 1.2), (.22, .84), (.2, .32)], 5, True), .08, cor('#4a9cff', 1), chanfro=.02); tubo([(0, -.05, .2), (0, -.05, 1.2)], .024, cor('#e6f4ff'), 8, linha=0)
def flor(p, t, c, m='#ffd23e'):
    with grupo(p, t=t):
        for i in range(6): a = 60 * i; oval((.36 * math.cos(R(a)), 0, .36 * math.sin(R(a))), .25, .25, .12, cor(c, 1), chanfro=.03)
        for i in range(6): a = 60 * i; oval((.3 * math.cos(R(a)), -.04, .3 * math.sin(R(a))), .22, .22, .1, cor(c, 1), chanfro=.02, linha=0)
        bola((0, -.1, 0), (.22, .14, .22), cor(m, 1), linha=.04)
@icone(1.25, cima=12)
def b_opc_gar():
    if faz('base'):
        torno((0, 0, -1.08), [(1.14, 0), (1.1, .12), (.96, .18)], cor('#5fc24e', 1), 40); torno((0, .12, -.92), [(.56, 0), (.56, .5), (.64, .52), (.64, .66), (.46, .66), (.46, .5), (0, .5)], cor(PEDRA, 1), 28)
        for i in range(5):
            for j in range(2): a = -60 + 30 * i + 15 * j; caixa((.55 * math.sin(R(a)), .12 - .55 * math.cos(R(a)), -.78 + j * .23), (.2, .05, .13), cor(PEDRA2), (0, 0, a), .01, linha=0)
        torno((0, .12, -.3), [(.45, 0), (.45, .03)], cor('#5fd8ff', 1), 28, linha=0); [caixa((s * .52, .12, .1), (.11, .11, .9), cor(MADEIRA, 1)) for s in (-1, 1)]; tubo([(-.52, .12, .3), (.52, .12, .3)], .06, cor('#7a4320')); tubo([(0, .12, .3), (0, .12, 0)], .025, cor(CREME), linha=.02); torno((0, .12, -.2), [(.12, 0), (.16, .22)], cor('#b0662e', 1), 16)
        for s in (-1, 1): placa((s * .38, .12, .68), [(-.46, -.1), (.46, -.1), (.46, .06), (-.46, .06)], .96, cor('#e2574c', 1), (0, s * 38, 0), chanfro=.03)
    for i, (x, h, c) in enumerate(((-.84, .5, '#ff7ac0'), (.86, .66, '#ffb02e'), (.42, .3, '#c79bff'))):
        if faz(f'f{i}'): tubo([(x, -.5, -.98), (x, -.5, -.98 + h)], .05, cor('#3f9a3a', 1)); [placa((x + s * .13, -.5, -.86), curva([(0, -.08), (s * .14, .1), (s * .04, .16)], 3, True), .05, cor('#4fb848', 1), chanfro=.01) for s in (-1, 1)]; flor((x, -.56, -.98 + h), .48, c)
        marca(f'f{i}', x, -.5, -.98)
    marca('agua', 0, -.1, -.24)
@icone(1.2, cima=8)
def b_opc_lib():
    with grupo((0, .1, -.84), (0, 0, 10)): caixa((0, 0, 0), (1.5, .9, .3), cor('#2fa88a', 1), chanfro=.06); caixa((.06, -.1, 0), (1.5, .8, .18), cor(CREME), chanfro=.02, linha=0)
    with grupo((.02, 0, .18), (0, -6, -18)):
        caixa((.02, 0, 0), (1.26, .36, 1.52), cor(CREME), chanfro=.03); tubo([(-.66, 0, -.82), (-.66, 0, .82)], .25, cor('#8a1f48'), 16)
        for y in (-.23, .23): caixa((0, y, 0), (1.42, .12, 1.68), cor('#c8336a', 1), chanfro=.05)
        for z in (.7, -.7): caixa((.56, -.29, z), (.3, .1, .3), cor(OURO, 1), chanfro=.05)
        for z in (.5, -.5): torno((-.66, 0, z - .07), [(.28, 0), (.28, .14)], cor(OURO, 1), 20)
        disco((.06, -.31, 0), .4, .08, cor(OURO, 1), 36); pedra_runa((.06, -.42, 0), .3, '#6fe8ff', '#1f7fa8', '#ffffff')
    marca('livro', 0, -.4, .2)
@icone(1.2, cima=14)
def b_opc_alq():
    if faz('fogo'): chama((-.42, -.72), .46, -.3); chama((.44, -.72), .46, -.3); chama((0, -.66), .56, -.1)
    if faz('base'):
        for s in (-1, 1): tubo([(s * .34, -.3, -.5), (s * .5, -.42, -.98)], [.12, .08], cor('#3a3c5e', 1)); aro((s * .86, 0, .2), .17, .06, cor(OURO, 1), 20)
        torno((0, 0, -.72), [(.3, 0), (.66, .2), (.82, .56), (.76, .92), (.66, 1.06), (.8, 1.1), (.84, 1.2), (.78, 1.3), (.64, 1.3)], cor('#4a4c78', 1), 44); torno((0, 0, .42), [(.68, 0), (.68, .1), (0, .12)], cor('#5fe04a', 1), 36, linha=0)
        for x, y, r in ((-.3, -.1, .2), (.16, -.3, .17), (.34, .1, .22), (-.04, .2, .15)): bola((x, y, .54), (r, r, r * .8), cor('#9dff7a', 1), linha=.035)
        placa((.3, -.8, .22), curva([(-.13, .3), (.13, .3), (.11, -.02), (.02, -.2), (-.09, 0)], 5, True), .08, cor('#5fe04a', 1), (-6, 0, 0), chanfro=.03); estrela3d((-.2, -.82, -.06), .2, cor(OURO, 1), .3, (-10, 0, 0), linha=.03)
    marca('boca', 0, -.1, .6)
@icone(1.25, cima=8)
def b_opc_reino():
    if faz('base'):
        torno((0, 0, -1.06), [(1.16, 0), (1.12, .14), (.98, .2)], cor('#5fc24e', 1), 40); torno((.06, .2, -.88), [(.48, 0), (.34, 1.02), (.4, 1.04), (.4, 1.12)], cor('#fff1d2', 1), 32); torno((.06, .2, .24), [(.48, 0), (.3, .32), (0, .56)], cor('#e2574c', 1), 32); placa((.06, -.28, -.68), redondo([(-.13, -.2), (.13, -.2), (.13, .1), (0, .22), (-.13, .1)], .25, 4), .08, cor('#7a4320'), chanfro=0)
        with grupo((-.72, -.2, -.66), (0, 0, 24)): caixa((0, 0, 0), (.46, .42, .36), cor('#fff1d2', 1), chanfro=.02); placa((0, 0, .17), [(-.34, 0), (.34, 0), (0, .32)], .54, cor('#3f7ff0', 1), chanfro=.02); caixa((.0, -.23, -.05), (.13, .04, .24), cor('#7a4320'), linha=0, chanfro=0)
        torno((.82, -.1, -.88), [(.07, 0), (.07, .22)], cor(MADEIRA), 12); bola((.82, -.1, -.5), (.25, .25, .3), cor('#3fa84a', 1))
    if faz('pas'):
        with grupo((.06, -.42, .3)):
            for i in range(4):
                with grupo((0, 0, 0), (0, 22 + 90 * i, 0)): caixa((0, 0, .44), (.08, .07, .84), cor(MADEIRA, 1), chanfro=.01); caixa((.16, .02, .54), (.26, .05, .6), cor('#ffffff', 1), chanfro=.01); [caixa((.16, -.02, .36 + .18 * j), (.26, .03, .03), cor('#b9c6de'), chanfro=0, linha=0) for j in range(3)]
            disco((0, -.06, 0), .14, .16, cor(OURO, 1), 20)
    marca('eixo', .06, -.42, .3)
@icone(1.2, cima=4)
def b_opc_fest():
    for i, (a, c, h) in enumerate(((-46, '#2fd0a8', .74), (46, '#ffb02e', .74), (-24, '#4a9cff', .92), (24, '#ff5f9a', .92), (0, '#ffd23e', 1.06))):
        with grupo((0, .2 - i * .03, .1), (0, a, 0)): placa((0, 0, .1), curva([(0, 0), (-.17, h * .5), (-.13, h * .9), (0, h * 1.08), (.13, h * .9), (.17, h * .5)], 5, True), .08, cor(c, 1), chanfro=.02); tubo([(0, -.05, .1), (0, -.05, h)], .022, cor('#ffffff'), 8, linha=0); oval((0, -.06, h * .84 + .08), .07, .1, .03, cor('#3a2a90'), linha=0, chanfro=0)
    for s in (-1, 1):
        o = curva([(0, .24), (s * .5, .34), (s * 1.02, .44), (s * .98, .0), (s * .66, -.4), (s * .3, -.4), (0, -.1)], 6, True); placa((0, 0, -.22), o, .2, cor('#8a4fe8' if s < 0 else '#ff4f86', 1), chanfro=.05); placa((s * .5, -.1, -.2), curva([(-.24, .0), (0, .15), (.25, .08), (.08, -.15), (-.14, -.13)], 5, True), .06, cor(TINTA), chanfro=.01, linha=.035); [bola((s * (.3 + .2 * i), -.13, .07 + .03 * i - .0), .05, cor(OURO2, 1), lados=12, linha=0) for i in range(4)]; tubo(curva([(s * .94, 0, -.26), (s * 1.08, 0, -.6), (s * .88, 0, -.84), (s * 1.0, 0, -1.08)], 5), [.06, .03], cor(OURO, 1))
    gema((0, -.18, -.12), .15, .22, cor(CIANO, 1), 6)
@icone(1.2, cima=4)
def b_opc_mage():
    placa((0, .2, -.2), curva([(0, 1.0), (.42, .7), (.66, .1), (.9, -.86), (0, -.96), (-.9, -.86), (-.66, .1), (-.42, .7)], 6, True), .3, cor('#2f4fc8', 1), chanfro=.08)
    for s in (-1, 1): placa((s * .3, -.06, -.5), curva([(s * .02, .5), (s * .3, .3), (s * .5, -.56), (s * .06, -.6)], 4, True), .1, cor('#3f6af0', 1), chanfro=.03); tubo(curva([(s * .1, -.16, 0), (s * .12, -.18, -.5), (s * .1, -.16, -1.08)], 5), .05, cor(OURO, 1)); bola((s * .5, -.05, .06), (.3, .26, .2), cor('#3f6af0', 1)); tubo(curva([(s * .22, -.2, .04), (s * .5, -.3, -.1), (s * .78, -.1, 0)], 5), .045, cor(OURO, 1))
    oval((0, -.06, .42), .44, .52, .3, cor('#3f6af0', 1), chanfro=.08); oval((0, -.24, .38), .32, .39, .06, cor(OURO, 1), chanfro=.02, linha=.03); oval((0, -.28, .37), .255, .32, .05, cor('#12102e'), chanfro=.01, linha=0); gema((0, -.3, .84), .09, .14, cor(CIANO, 1), 6)
    for s in (-1, 1): oval((s * .1, -.32, .42), .05, .075, .03, cor('#eafcff', aceso=True), linha=0, chanfro=0)
    placa((0, -.34, .08), curva([(-.24, .1), (0, .02), (.24, .1), (.16, -.22), (0, -.46), (-.16, -.22)], 5, True), .1, cor('#ffffff', 1), chanfro=.03); estrela3d((0, -.3, -.46), .15, cor(OURO2, 1), linha=.03)

# ---------- as abas ----------
@icone(1.2, cima=8)
def b_aba_fam():
    bola((-.2, 0, .5), (.52, .46, .5), cor('#4ab4ff', 1)); tubo(curva([(-.2, 0, .9), (-.1, 0, 1.12), (.1, 0, 1.08)], 5), [.2, .04], cor('#4ab4ff', 1)); tubo(curva([(-.1, .06, .2), (.4, .06, .06), (.66, .04, .1), (.84, 0, -.28)], 6), [.36, .07], cor('#4ab4ff', 1))
    for s in (-1, 1): bola((-.24 + s * .19, -.42, .54), (.12, .06, .16), cor('#ffffff', aceso=True), linha=.02); bola((-.24 + s * .19, -.48, .53), (.07, .04, .1), cor(TINTA), linha=0)
    tubo(curva([(-.36, -.46, .3), (-.24, -.48, .24), (-.12, -.46, .3)], 4), .025, cor(TINTA), linha=0); torno((0, 0, -1.0), [(.4, 0), (.34, .08), (.14, .18), (.5, .34), (.66, .52), (.6, .66), (.3, .76), (0, .8)], cor(OURO, 1), 40); tubo(curva([(.5, 0, -.56), (.78, 0, -.48), (.94, 0, -.26)], 5), [.16, .08], cor(OURO, 1)); tubo(curva([(-.56, 0, -.36), (-.92, 0, -.3), (-.94, 0, -.62), (-.56, 0, -.68)], 6), .07, cor(OURO, 1))
@icone(1.2, cima=14)
def b_aba_upg():
    for i, (h, c) in enumerate(((.5, '#7a4fe0'), (.9, '#8f66f0'), (1.34, '#a987ff'))): x = -.68 + i * .66; caixa((x, 0, -1.0 + h / 2), (.58, .6, h), cor(c, 1), chanfro=.04); caixa((x, 0, -1.0 + h), (.64, .66, .14), cor('#d9ccff', 1), chanfro=.03)
    estrela3d((-.5, -.5, .56), .46, cor('#ffc928', 1), .36)
@icone(1.2, cima=8)
def b_aba_war():
    torno((0, 0, -.9), [(.78, 0), (.78, .16), (.7, .18)], cor(OURO, 1), 40); torno((0, 0, -.76), [(.66, 0), (.7, .5), (.66, .9), (.5, 1.2), (.26, 1.36), (0, 1.4)], cor('#c3cbe2', 1), 40); caixa((0, -.58, -.06), (1.0, .3, .2), cor('#1c1838'), chanfro=.04, linha=.03); placa((0, -.72, -.02), [(-.1, .66), (.1, .66), (.1, -.72), (0, -.84), (-.1, -.72)], .16, cor(OURO, 1), chanfro=.03)
    placa((-.02, .2, .52), curva([(.5, .06), (.4, .44), (-.06, .6), (-.6, .44), (-.94, -.1), (-.96, -.5), (-.74, -.52), (-.56, -.1), (0, -.02)], 6, True), .26, cor('#e8364e', 1), chanfro=.08)
@icone(1.15, cima=6)
def b_aba_rel():
    for s in (-1, 1): tubo(curva([(s * .24, 0, .74), (s * .74, 0, .8), (s * .8, 0, .38), (s * .56, 0, .22)], 6), .09, cor('#c8642e', 1))
    torno((0, 0, -1.02), [(.42, 0), (.44, .1), (.28, .2), (.6, .6), (.76, .98), (.72, 1.3), (.44, 1.52), (.26, 1.6), (.26, 1.82), (.42, 1.86), (.42, 1.98)], cor('#e07a3a', 1), 44); torno((0, 0, -.22), [(.75, 0), (.79, .18), (.77, .36)], cor('#1fa3a0', 1), 44, linha=0); torno((0, 0, .9), [(.44, 0), (.44, .12)], cor(OURO, 1), 36)
    for a in (-46, 0, 46): placa((.79 * math.sin(R(a)), -.79 * math.cos(R(a)), -.04), [(-.12, 0), (0, .15), (.12, 0), (0, -.15)], .06, cor('#ffd23e', aceso=True), (0, 0, a), chanfro=0, linha=0)
@icone(1.15, cima=0)
def b_aba_awk():
    for s in (-1, 1):
        placa((s * .06, 0, 0), [(s * x, z) for x, z in curva([(0, .02), (.3, .78), (.94, .9), (.98, .3), (.34, -.04)], 6, True)], .12, cor('#a04ff0', 1), chanfro=.03); placa((s * .06, .03, 0), [(s * x, z) for x, z in curva([(0, 0), (.66, -.02), (.78, -.56), (.4, -.86), (.08, -.34)], 6, True)], .12, cor('#5a6cf8', 1), chanfro=.03)
        oval((s * .62, -.1, .46), .22, .24, .04, cor('#ff9ae8', aceso=True), linha=0, chanfro=0); oval((s * .46, -.07, -.44), .14, .18, .04, cor('#ffe27a', aceso=True), linha=0, chanfro=0); tubo(curva([(s * .04, -.05, .36), (s * .14, -.05, .74), (s * .3, -.05, .94)], 5), .035, cor('#3a1f6a')); bola((s * .31, -.05, .96), .07, cor(OURO, 1), lados=14)
    tubo([(0, -.1, -.6), (0, -.1, 0), (0, -.1, .4)], [.08, .15], cor('#4a2a8a', 1))
@icone(1.2, cima=10)
def b_aba_pet():
    with grupo((0, 0, -.1), (0, 0, -18)):
        caixa((0, 0, -.42), (1.24, 1.0, .96), cor('#f0b070', 1), chanfro=.03); placa((0, 0, .06), [(-.62, 0), (.62, 0), (0, .62)], 1.0, cor('#f0b070', 1), chanfro=.02)
        for s in (-1, 1): placa((s * .42, -.04, .44), [(-.66, -.09), (.62, -.09), (.62, .09), (-.66, .09)], 1.26, cor('#e8433e', 1), (0, s * 45, 0), chanfro=.04)
        placa((0, -.5, -.46), [(-.3, -.42), (.3, -.42)] + [(.3 * math.cos(R(a)), .1 + .3 * math.sin(R(a))) for a in range(0, 181, 15)], .08, cor('#2a1a3a'), chanfro=.01); oval((0, -.54, .28), .13, .13, .06, cor(OURO, 1), chanfro=.02, linha=.035)
        for s in (-1, 1): oval((s * .12, -.56, -.34), .06, .1, .03, cor('#ffe27a', aceso=True), linha=0, chanfro=0)
@icone(1.2, cima=0)
def b_aba_tre():
    with grupo((0, 0, 0), (0, -38, 0)):
        torno((-.5, 0, 0), [(.11, 0), (.11, 1.0)], cor('#dfe6f4', 1), 20, (0, 90, 0))
        for s in (-1, 1):
            with grupo((0, 0, 0), (0, 0, 24)): torno((s * .46 - .11, 0, 0), [(.62, 0), (.62, .22)], cor('#1fb89a', 1), 36, (0, 90, 0), chanfro=.04); torno((s * .74 - .09, 0, 0), [(.46, 0), (.46, .18)], cor('#17937c', 1), 36, (0, 90, 0), chanfro=.04); torno((s * .94 - .07, 0, 0), [(.15, 0), (.15, .14)], cor(OURO, 1), 20, (0, 90, 0), chanfro=.02)
@icone(1.2, cima=10)
def b_aba_lib():
    torno((0, 0, -1.1), [(.66, 0), (.62, .14), (.4, .22)], cor('#5fc24e', 1), 36); caixa((0, 0, -.1), (.16, .16, 1.7), cor(MADEIRA, 1)); bola((0, 0, .86), .16, cor(OURO, 1), lados=20)
    placa((.06, -.14, .44), [(-.76, -.2), (.6, -.2), (.9, 0), (.6, .2), (-.76, .2)], .14, cor('#ffb02e', 1), (0, -4, 0), chanfro=.03); placa((-.06, -.14, -.08), [(.76, -.2), (-.6, -.2), (-.9, 0), (-.6, .2), (.76, .2)], .14, cor('#3f9cf0', 1), (0, 4, 0), chanfro=.03); estrela3d((.02, -.26, .44), .14, cor('#fff8ee', 1), .3, linha=.02); estrela3d((.0, -.26, -.08), .14, cor('#fff8ee', 1), .3, linha=.02)
@icone(1.15, cima=6)
def b_aba_cos():
    placa((-.06, 0, .06), curva([(-.3, .86), (.5, .78), (.94, .24), (.7, -.22), (.26, -.2), (.1, -.5), (-.24, -.86), (-.8, -.52), (-.96, .14), (-.76, .64)], 6, True), .2, cor('#e8b070', 1), chanfro=.05)
    for x, z, c in ((-.66, .2, '#ff4f6a'), (-.42, .58, '#ffd23e'), (.04, .64, '#4fd06a'), (.48, .42, '#4a9cff'), (-.56, -.28, '#b06cff')): bola((x, -.14, z), (.18, .1, .17), cor(c, 1), linha=.035)
    with grupo((.02, -.5, -.1), (0, 142, 0)): tubo([(0, 0, .2), (0, 0, 1.24)], [.1, .06], cor('#7a4fe0', 1)); torno((0, 0, .0), [(.14, 0), (.11, .24)], cor('#dfe6f4', 1), 18); torno((0, 0, -.5), [(0, 0), (.13, .2), (.18, .36), (.13, .52)], cor('#ff5f9a', 1), 20)

# ---------- pecinhas dos efeitos ----------
def _fx(f): return icone(1, px=96, cima=0)(f)
def _bolha(c, l): bola((0, 0, 0), .8, cor(c, 1), lados=36); oval((-.28, -.9, .3), .16, .24, .03, cor(l, aceso=True), linha=0, chanfro=0); oval((.3, -.9, -.34), .1, .07, .03, cor(l, aceso=True), linha=0, chanfro=0)
@_fx
def b_fx_bolha(): _bolha('#6fe84a', '#e6ffd8')
@_fx
def b_fx_bolhaazul(): _bolha('#7fdcff', '#ffffff')
@_fx
def b_fx_orbe(): placa((0, .3, 0), estrela(.98, .6, 10), .1, cor('#b06cff', aceso=True), chanfro=.01); bola((0, 0, 0), .52, cor('#ff6af0', 1), linha=0); bola((0, -.4, 0), (.24, .1, .24), cor('#ffffff', aceso=True), linha=0)
@_fx
def b_fx_gota(): torno((0, 0, -.72), [(.0, 0), (.38, .1), (.56, .42), (.44, .8), (.16, 1.24), (0, 1.5)], cor('#4fc4ff', 1), 32); oval((-.2, -.7, -.34), .09, .18, .03, cor('#ffffff', aceso=True), linha=0, chanfro=0)
@_fx
def b_fx_vapor():
    for x, z, r in ((-.46, -.12, .42), (.44, -.1, .44), (0, .2, .56), (0, -.26, .42)): bola((x, 0, z), r, cor('#eefbe8', 1))
@_fx
def b_fx_petala(): placa((0, 0, 0), curva([(0, -.8), (.52, -.1), (.36, .66), (0, .5), (-.36, .66), (-.52, -.1)], 6, True), .2, cor('#ff8ac8', 1), chanfro=.06)
@_fx
def b_fx_folha(): placa((0, 0, 0), curva([(0, -.9), (.46, -.2), (.34, .44), (0, .9), (-.34, .44), (-.46, -.2)], 6, True), .18, cor('#63d04a', 1), chanfro=.05); tubo([(0, -.14, -.8), (0, -.14, .6)], .05, cor('#2f8a34'), linha=0)
def _fxruna(c): placa((0, 0, 0), hexag(.84), .3, cor(c, 1), chanfro=.08); runa((0, 0), .95, cor('#ffffff', aceso=True), -.24)
@_fx
def b_fx_runa0(): _fxruna('#ffb02e')
@_fx
def b_fx_runa1(): _fxruna('#4a9cff')
@_fx
def b_fx_runa2(): _fxruna('#b06cff')
@_fx
def b_fx_tinta(): placa((0, 0, 0), curva([((.84 if i % 2 == 0 else .5) * (.85 + .15 * math.sin(i * 2.4)) * math.cos(R(i * 30)), (.84 if i % 2 == 0 else .5) * (.85 + .15 * math.cos(i * 1.7)) * math.sin(R(i * 30))) for i in range(12)], 5, True), .2, cor('#ff4f9a', 1), chanfro=.06); oval((-.16, -.2, .14), .14, .1, .03, cor('#ffd0e4', aceso=True), linha=0, chanfro=0)
@_fx
def b_fx_faisca(): estrela3d((0, 0, 0), .95, cor('#ffe27a', aceso=True), .2, n=4, dentro=.34)

if __name__ == '__main__': gera(sys.argv[1:] or [k for k in I if k in globals() and globals()[k].__module__ == '__main__'], C)
