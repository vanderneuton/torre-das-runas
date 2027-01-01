"""Ícones da versão em Unity feitos no Blender: opções de Melhorias e Batalha, relógio do dia, voltar para a torre e as estrelas das constelações.
Uso: python icones.py [nome ...]   (precisa de: pip install bpy pillow)"""
import sys, os
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from toon import *
SAI = Path(os.environ.get('SAIDA') or Path(__file__).resolve().parents[2] / 'TorreDasRunas/Assets/Resources/Icones')
OURO, OURO2, ROXO, ROXO2, PEDRA, PEDRA2, CREME = '#ffc02e', '#ffdf7a', '#6d3fe0', '#a987ff', '#a4abc4', '#7b83a3', '#fff1d2'
AZUL, CIANO, ROSA, VERM, FOGO, MADEIRA, BREU, MANA = '#3f7ff0', '#6fe8ff', '#ff5fa2', '#e23a4e', '#ff7a1e', '#94572b', '#241a40', '#38dcc0'
I = {}
# ícones com partes que se mexem sozinhas no jogo: cada parte vira uma imagem, do mesmo tamanho e no mesmo lugar do desenho inteiro
CAMADAS = {'b_opc_forja': ('base', 'martelo'), 'b_opc_fus': ('arcos', 'verde', 'rosa', 'azul', 'roxa'), 'b_opc_spells': ('base', 'fogo', 'raio', 'gelo'), 'b_opc_combo': ('sol', 'cristal', 'dez')}
SO = None
def faz(nome): return SO is None or SO == nome
def icone(meia=1.12, **k):
    def d(f): I[f.__name__] = (f, dict(meia=meia, **k)); return f
    return d
def brilhos(*L):
    for x, z, r, c in L: estrelinha((x, -1.5, z), r, cor(c, aceso=True))
def chama(p, t, y=-0.1):
    x, z = p
    def f(e, c, dy, dz):
        pts = curva([(0, -.5), (.42, -.3), (.46, .08), (.24, .42), (.2, .2), (.02, .95), (-.3, .45), (-.36, .62), (-.48, .1), (-.4, -.32)], 5, True); placa((x, y + dy, z + dz), [(a * e * t, b * e * t) for a, b in pts], .22 * t, cor(c, aceso=True), chanfro=.03, linha=LINHA if dy == 0 else 0)
    f(1, FOGO, 0, 0); f(.68, '#ffb02e', -.14 * t, -.1 * t); f(.38, '#fff3b0', -.26 * t, -.17 * t)
def runa(p, t, c, y=0, gira=(0, 0, 0)):
    with grupo((p[0], y, p[1]), gira, t):
        for a in ([(-.22, 0, -.5), (-.22, 0, .5)], [(-.22, 0, .5), (.24, 0, .26), (-.2, 0, .02)], [(-.2, 0, .02), (.26, 0, -.5)]): tubo(a, .085, c, 8, linha=0)
def hexag(r, g=90): return [(r * math.cos(R(g + i * 60)), r * math.sin(R(g + i * 60))) for i in range(6)]
def pedra_runa(p, r, c, c2, claro, gira=(0, 0, 0)):
    with grupo(p, gira):
        placa((0, 0, 0), hexag(r), r * .5, cor(c, 1), chanfro=r * .12); placa((0, -r * .27, 0), hexag(r * .7), .04, cor(c2), chanfro=0, linha=0); runa((0, 0), r * .92, cor(claro, aceso=True), -r * .34)
def seta(p, t, c, y=0, gira=(0, 0, 0)): placa((p[0], y, p[1]), [(a * t, b * t) for a, b in redondo([(-.26, -.7), (.26, -.7), (.26, .02), (.62, .02), (0, .78), (-.62, .02), (-.26, .02)], .12, 3)], .34 * t, cor(c, 1), gira, chanfro=.05)
def torre(p, r, h, pedra=PEDRA, teto=AZUL, ameias=6, janela=True, bandeira=None):
    with grupo(p):
        torno((0, 0, 0), [(r * 1.12, 0), (r * 1.12, h * .1), (r, h * .14), (r * .94, h * .82), (r * 1.2, h * .9), (r * 1.2, h)], cor(pedra), 24)
        if teto: torno((0, 0, h), [(r * 1.42, -.02), (r * .62, r * 1.15), (0, r * 2.5)], cor(teto), 24)
        else:
            for i in range(ameias): a = 360 * i / ameias + 15; caixa((r * 1.02 * math.sin(R(a)), -r * 1.02 * math.cos(R(a)), h + r * .16), (r * .46, r * .34, r * .4), cor(pedra), (0, 0, a), .02)
        if janela: placa((0, -r * 1.0, h * .52), redondo([(-r * .26, -r * .42), (r * .26, -r * .42), (r * .26, r * .2), (0, r * .5), (-r * .26, r * .2)], .2, 3), .12, cor('#ffd34e', aceso=True), chanfro=0, linha=.03)
        if bandeira: z = h + r * 2.4; tubo([(0, 0, z), (0, 0, z + r * 1.1)], .025, cor(OURO), linha=.03); placa((r * .5, 0, z + r * .78), [(-r * .48, r * .32), (r * .5, 0), (-r * .48, -r * .32)], .05, cor(bandeira), chanfro=0)
def coroa(p, r, t=1):
    with grupo(p, t=t):
        n = 40; v = []; torno((0, 0, 0), [(r, -.1), (r * 1.04, .1)], cor(OURO, 1), 32)
        for i in range(5): a = -72 + 36 * i; placa((r * .98 * math.sin(R(a)), -r * .98 * math.cos(R(a)), .22), [(-r * .34, -.2), (r * .34, -.2), (0, .36)], .1, cor(OURO, 1), (0, 0, a), chanfro=.015); bola((r * math.sin(R(a)), -r * math.cos(R(a)), .6), .085, cor(OURO2, 1), lados=16)
        gema((0, -r * 1.08, 0), .1, .13, cor(VERM, 1), 6)

@icone(1.2)
def b_opc_list():
    with grupo((-.02, 0, -.1), (0, 0, -24)):
        caixa((0, 0, 0), (1.5, .36, 1.86), cor(CREME), chanfro=.03); caixa((0, -.23, 0), (1.66, .12, 2.02), cor(ROXO), chanfro=.05); caixa((0, .23, 0), (1.66, .12, 2.02), cor(ROXO), chanfro=.05); tubo([(-.8, 0, -.98), (-.8, 0, .98)], .27, cor('#5a30c8'), 16)
        for x, z in ((.68, .86), (.68, -.86)): caixa((x, -.29, z), (.34, .1, .34), cor(OURO, 1), chanfro=.05)
        for z in (.62, -.62): torno((-.8, 0, z - .07), [(.3, 0), (.3, .14)], cor(OURO, 1), 20)
        seta((.06, 0), .92, OURO, -.42)
    tubo([(.5, -.3, -1.0), (.52, -.4, -1.24)], .07, cor(ROSA)); brilhos((.98, .92, .24, '#fff0a0'), (-1.0, .86, .16, CIANO), (1.0, -.62, .17, CIANO))
@icone(1.2)
def b_opc_forja():
    if faz('base'): _bigorna()
    if faz('martelo'): _martelo()
def _bigorna():
    with grupo((-.06, 0, -.42), (0, 0, 14)):
        caixa((0, 0, -.62), (1.15, .8, .2), cor(PEDRA2)); caixa((0, 0, -.38), (.62, .5, .34), cor('#69708f')); caixa((.02, 0, 0), (1.3, .72, .44), cor(PEDRA, 1), chanfro=.06); torno((-.62, 0, .02), [(.23, 0), (.02, .62)], cor(PEDRA, 1), 16, (0, -90, 0)); caixa((.0, 0, .25), (1.36, .76, .1), cor('#d3d8ea', 1), chanfro=.03)
    gema((-.12, -.2, .3), .3, .5, cor(CIANO, 1), 6, (0, 62, 0))
    brilhos((-.86, .5, .22, '#fff0a0'), (-.42, .86, .15, '#ffd34e'), (-1.0, .02, .13, FOGO), (.98, -.14, .15, '#ffd34e'))
def _martelo():
    with grupo((.42, -.1, .62), (0, -36, 0)):
        tubo([(0, 0, -.72), (0, 0, .62)], .085, cor(MADEIRA)); torno((0, 0, -.8), [(.1, 0), (.12, .16)], cor(OURO, 1), 14); caixa((-.02, 0, .58), (.92, .46, .46), cor('#8a5ae8', 1), chanfro=.07)
        for x in (-.36, .32): caixa((x, 0, .58), (.13, .52, .52), cor(OURO, 1), chanfro=.03)
@icone(1.2)
def b_opc_fus():
    if faz('arcos'):
      for a0, a1 in ((100, 192), (220, 312), (340, 432)):
        P = [(x * 1.0, .3, z * .98) for x, _, z in arco(.92, a0, a1, 16)]; tubo(P, [.02 + .11 * i / 16 for i in range(17)], cor('#ff9ad0', aceso=True))
    if faz('verde'): pedra_runa((-.7, 0, -.56), .42, '#2fc4a6', '#127a6a', '#eafffb', (0, -8, 14))
    if faz('rosa'): pedra_runa((.72, 0, -.5), .42, '#ff6aa0', '#a82a5c', '#fff0f6', (0, 10, -14))
    if faz('azul'): pedra_runa((0, .05, .72), .4, '#4a8cff', '#1f4aa8', '#eef6ff', (8, 0, 0))
    if faz('roxa'): pedra_runa((0, -.7, -.06), .6, '#9a6cff', '#4e2ab0', '#fff6ff')
    if faz('arcos'): brilhos((.82, .74, .2, '#fff0a0'), (-.86, .62, .14, CIANO))
@icone(1.22, cima=20)
def b_opc_castelo():
    torno((0, 0, -1.02), [(1.16, 0), (1.12, .14), (.98, .2)], cor('#5fc24e'), 32); torre((0, .2, -.86), .36, 1.2, teto='#7a48e8', bandeira=VERM); 
    for s in (-1, 1): torre((s * .74, 0, -.86), .24, .86, teto='#3f7ff0')
    caixa((0, -.18, -.6), (1.24, .24, .52), cor(PEDRA), chanfro=.03)
    for i in range(5): caixa((-.5 + i * .25, -.18, -.28), (.15, .28, .16), cor(PEDRA), chanfro=.015)
    placa((0, -.34, -.62), redondo([(-.19, -.24), (.19, -.24), (.19, .1), (0, .26), (-.19, .1)], .25, 4), .1, cor('#7a4320'), chanfro=0); caixa((0, -.42, -.62), (.03, .02, .36), cor(BREU), linha=0, chanfro=0)
@icone(1.18)
def b_opc_path():
    with grupo((0, 0, .02)):
        for i in range(7): a = 90 + 180 * (i + .5) / 7; placa((.86 * math.cos(R(a)), .04, .86 * math.sin(R(a))), [(-.18, -.12), (.18, -.12), (0, .3)], .2, cor(FOGO if i % 2 else OURO, 1), (0, -(a - 90), 0), chanfro=.02)
        me = [(0, .78)] + [(.78 * math.cos(R(a)), .78 * math.sin(R(a))) for a in range(96, 270, 6)] + [(0, -.78)]; placa((-.02, 0, 0), me, .34, cor('#ffc93a', 1), chanfro=.05); placa((.02, 0, 0), [(-x, z) for x, z in me], .34, cor('#5a3ad0', 1), chanfro=.05)
        q = [(.92 * math.cos(R(a)), .92 * math.sin(R(a))) for a in range(-84, 85, 8)]; q2 = [(.42 + .62 * math.cos(R(a)) - .34, .72 * math.sin(R(a))) for a in range(80, -81, -8)]; placa((.08, .05, 0), q + [(x + .06, z * 1.02) for x, z in q2], .24, cor('#d9ccff', 1), chanfro=.03)
        for x, z, r in ((.3, .36, .1), (.5, -.1, .07), (.24, -.34, .12)): estrelinha((x, -.24, z), r * 1.7, cor('#fff3b0', aceso=True), )
        bola((-.34, -.12, .1), (.1, .1, .14), cor(BREU), linha=0); tubo(curva([(-.52, -.2, -.2), (-.36, -.22, -.34), (-.16, -.22, -.36)], 5), .045, cor(BREU), linha=0)
    gema((0, -.3, 0), .17, .92, cor(CIANO, 1), 6)
def _livro():
    with grupo((0, 0, -.6), (24, 0, 0)):
        for s in (-1, 1):
            caixa((s * .54, 0, 0), (1.08, .16, .92), cor(ROXO), (0, 0, s * 13), .04); caixa((s * .51, -.12, .03), (.98, .16, .8), cor(CREME), (0, 0, s * 13), .03)
            for k in range(3): caixa((s * .56, -.27 - .0, .2 - k * .2), (.58 - .14 * (k == 2), .03, .05), cor('#a98fe0'), (0, 0, s * 13), 0, linha=0)
            caixa((s * .98, -.12, .36), (.18, .24, .18), cor(OURO, 1), (0, 0, s * 13)); caixa((s * .98, -.12, -.36), (.18, .24, .18), cor(OURO, 1), (0, 0, s * 13))
@icone(1.2)
def b_opc_spells():
    if faz('base'): _livro()
    if faz('fogo'): chama((0, .34), .86, -.6)
    if faz('raio'):
      with grupo((-.8, -.5, .5), (0, -14, 0)): placa((0, 0, 0), [(.12, .42), (-.2, -.04), (.0, -.04), (-.12, -.42), (.24, .08), (.04, .08), (.24, .42)], .16, cor('#ffe04a', aceso=True), chanfro=.015)
    if faz('gelo'):
      with grupo((.82, -.5, .48)):
        for a in (0, 60, 120): caixa((0, 0, 0), (.6, .1, .1), cor(CIANO, aceso=True), (0, a, 0), .02)
        bola((0, -.06, 0), .11, cor('#ffffff', aceso=True), linha=0)
@icone(1.2, cima=18)
def b_opc_arm():
    torre((-.12, .1, -1.0), .58, 1.42, teto=None, ameias=8, janela=False); gema((-.12, .1, .74), .24, .42, cor(CIANO, 1), 6)
    with grupo((-.16, -.62, .02), (0, 0, -34)): torno((0, 0, 0), [(.26, -.3), (.3, -.1), (.24, .34), (.32, .4), (.32, .54), (.2, .54)], cor('#59607f', 1), 20, (78, 0, 0)); torno((0, -.5, .1), [(.17, 0), (.17, .04)], cor(BREU), 20, (78, 0, 0), linha=0)
    with grupo((.56, -1.0, -.4), (0, 8, 0)):
        e = curva([(0, .66), (.5, .5), (.5, -.06), (0, -.62), (-.5, -.06), (-.5, .5)], 5, True); placa((0, 0, 0), e, .2, cor(OURO, 1), chanfro=.04); placa((0, -.12, 0), [(x * .76, z * .76) for x, z in e], .1, cor(AZUL, 1), chanfro=.02, linha=0); estrela3d((0, -.22, .02), .26, cor(OURO2, 1), linha=.03)
    brilhos((-.8, .82, .18, '#fff0a0'), (.42, .98, .14, CIANO))
@icone(1.22, cima=6)
def b_opc_pact():
    for s in (-1, 1): chama((s * .74, -.5), .62, .5)
    bola((0, 0, .1), (.66, .6, .62), cor('#f4ecdc', 1)); caixa((0, -.12, -.5), (.72, .66, .42), cor('#f4ecdc', 1), chanfro=.12)
    for s in (-1, 1):
        bola((s * .27, -.5, .06), (.2, .14, .22), cor(BREU), (0, s * 14, 0), linha=0); bola((s * .27, -.62, .05), .085, cor('#ff3b5c', aceso=True), linha=0); tubo(curva([(s * .5, 0, .34), (s * .86, 0, .4), (s * 1.06, -.05, .72), (s * .92, -.1, 1.06)], 7), [.2, .02], cor('#7a3fd0', 1))
        tubo([(s * .1, -.6, .36), (s * .46, -.52, .5)], .05, cor('#cbb99a'), linha=0)
    placa((0, -.62, -.2), [(-.09, -.08), (.09, -.08), (0, .12)], .06, cor(BREU), chanfro=0, linha=0)
    for i in range(4): caixa((-.21 + i * .14, -.48, -.56), (.03, .06, .26), cor(BREU), linha=0, chanfro=0)
    coroa((0, 0, .66), .46, .86)
@icone(1.02, cima=0)
def b_dia():
    torno((0, .2, 0), [(.92, -.1), (.92, .1)], cor('#4fb4ff', aceso=True), 48, (90, 0, 0)); 
    for i in range(10): a = 36 * i; placa((.6 * math.cos(R(a)), -.1, .1 + .6 * math.sin(R(a))), [(-.12, -.08), (.12, -.08), (0, .2)], .1, cor(FOGO), (0, 90 - a, 0), chanfro=.01)
    bola((0, -.2, .1), (.44, .2, .44), cor('#ffd23e', 1))
    for x, z, r in ((-.42, -.52, .24), (-.1, -.44, .3), (.24, -.5, .25), (.5, -.56, .18)): bola((x, -.6, z), (r, .15, r * .92), cor('#ffffff', aceso=True))
def lua(p, r, c='#ffe58a', gira=(0, -28, 0)): o = [(r * math.cos(R(a)), r * math.sin(R(a))) for a in range(50, 311, 8)]; d = [(r * .42 + r * .74 * math.cos(R(a)) * .98, r * .78 * math.sin(R(a))) for a in range(278, 81, -9)]; placa(p, o + d, .24, cor(c, 1), gira, chanfro=.05)
@icone(1.02, cima=0)
def b_noite():
    torno((0, .2, 0), [(.92, -.1), (.92, .1)], cor('#3b36a0', aceso=True), 48, (90, 0, 0)); lua((-.06, -.2, .04), .62); brilhos((.42, .42, .19, '#ffffff'), (.5, -.12, .13, CIANO), (.18, .06, .1, '#ffffff'))
@icone(1.12, cima=0)
def b_virar_noite():
    # o sol se pondo e a lua grande chegando, com a seta de "passar o tempo" em volta
    m = [(.8 * math.cos(R(a)), .8 * math.sin(R(a))) for a in range(0, 360, 8)]; placa((0, .3, 0), m, .16, cor('#35309a', aceso=True), chanfro=0); lua((.0, -.25, .14), .52); estrelinha((.44, -.3, .42), .15, cor('#ffffff', aceso=True)); estrelinha((.42, -.3, .02), .1, cor(CIANO, aceso=True))
    b = [(-.79, -.1), (-.52, -.3), (-.2, -.22), (.12, -.38), (.44, -.26), (.79, -.12)] + [(.8 * math.cos(R(a)), .8 * math.sin(R(a))) for a in range(-14, -171, -8)]; placa((0, .05, 0), b, .14, cor('#1f7a55'), chanfro=0, linha=.03)
    tubo([(x, -.5, z) for x, _, z in arco(.96, 208, 352, 24)], .085, cor(OURO, 1)); placa((.98, -.5, .1), [(-.24, -.16), (.24, -.16), (0, .24)], .14, cor(OURO, 1), (0, 8, 0), chanfro=.02)
@icone(1.12, cima=10)
def b_bencao():
    with grupo((0, 0, -.08), (0, -5, 0)):
        caixa((0, 0, -.06), (1.56, .3, 1.5), cor(CREME), (0, 0, -12), .08); caixa((0, 0, .6), (1.6, .36, .42), cor(VERM), (0, 0, -12), .07)
        for x in (-.42, .42): torno((x, -.1, .72), [(.09, 0), (.09, .32)], cor(OURO, 1), 14)
        estrela3d((0, -.4, -.2), .54, cor(OURO, 1))
    brilhos((.86, .8, .18, '#ffffff'), (-.86, -.66, .14, CIANO))
@icone(1.6, cima=16)
def b_volta_torre():
    torno((0, 0, -1.0), [(.98, 0), (.94, .14), (.8, .2)], cor('#5fc24e'), 32); torre((0, 0, -.84), .46, 1.16, teto=None, ameias=7); gema((0, 0, .72), .2, .4, cor(CIANO, 1), 6)
    P = [(x * 1.08, -1.5, z * .5 - .78) for x, _, z in arco(1, 176, 332, 24)]; tubo(P, [.05, .15], cor(OURO, 1)); placa((1.02, -1.5, -.84), [(-.32, -.2), (.32, -.2), (0, .34)], .24, cor(OURO, 1), (0, 14, 0), chanfro=.03)
def _est(c, c2, olhos, r=.92):
    estrela3d((0, 0, 0), r, cor(c, 1), .34, dentro=.56); estrela3d((0, -.22, 0), r * .56, cor(c2, aceso=True), .3, dentro=.56, linha=0)
@icone(1.08, cima=0)
def b_est_fria(): _est('#7f9cf0', '#c9dcff', False)
@icone(1.08, cima=0)
def b_est_vez(): _est('#ffb21e', '#fff2a6', True)
@icone(1.08, cima=0)
def b_est_ouro(): _est('#ffd23e', '#ffffff', True)
@icone(1.08, cima=0)
def b_est_ruim(): _est('#e8485e', '#ffc0c6', False)

@icone(1.2, cima=26)
def b_pet_almofada():
    torno((0, 0, -.3), [(1.02, 0), (1.1, .07), (1.02, .14)], cor(OURO, 1), 40); torno((0, 0, -.18), [(.86, 0), (1.0, .09), (.98, .2), (.84, .29), (.4, .33), (0, .33)], cor('#c0407a'), 40); torno((0, 0, .135), [(.62, 0), (.6, .035), (0, .04)], cor('#e8649c'), 40, linha=0)
    for i in range(16): a = 22.5 * i; bola((1.08 * math.sin(R(a)), -1.08 * math.cos(R(a)), -.23), .085, cor(OURO2, 1), lados=12)


@icone(1.2, cima=0)
def b_opc_combo():
  if faz('sol'):
    placa((0, .5, 0), estrela(1.12, .72, 14, 97), .1, cor(FOGO, aceso=True), chanfro=0); placa((0, .4, 0), estrela(.86, .74, 14, 84), .1, cor('#ffd23e', aceso=True), chanfro=0, linha=0)
    for i, (r, c) in enumerate(((.62, ROXO), (.44, '#a987ff'))): torno((0, -.1 - i * .12, 0), [(r, -.05), (r, .05)], cor(c), 40, (90, 0, 0), linha=.03 if i == 0 else 0)
  if faz('cristal'):
    gema((0, -.75, .02), .34, .66, cor(CIANO, 1), 6, (0, 14, 0))
  if faz('sol'):
    for x, z, a in ((-.84, .1, 78), (-.62, .66, 40), (.84, .1, -78), (.62, .66, -40)): placa((x * 1.02, -.9, z * 1.02), [(-.07, -.16), (.07, -.16), (.11, .16), (-.11, .16)], .1, cor('#ffffff', aceso=True), (0, -a if False else (-a if a else 0), 0), chanfro=.02)
  if faz('dez'):
    with grupo((.5, -1.0, -.66), (0, 0, 0), .9):
        for a in (45, -45): caixa((-.36, 0, 0), (.44, .14, .13), cor(OURO, 1), (0, a, 0), .03)
        tubo([(.02, 0, .12), (.14, 0, .23), (.14, 0, -.24)], .06, cor(OURO, 1))
        for x in (.5,): tubo(curva([(x + .13 * math.cos(R(b)), 0, .24 * math.sin(R(b))) for b in range(0, 361, 30)], 3), .06, cor(OURO, 1))
@icone(1.1, cima=10)
def b_pet_bola():
    with grupo((0, 0, 0), (20, 24, 10)):
        bola((0, 0, 0), .9, cor('#3fa8f0', 1), lados=36); torno((0, 0, 0), [(.925, -.16), (.935, 0), (.925, .16)], cor('#ffd23e', 1), 40, linha=0)
        for s in (-1, 1): bola((0, 0, s * .72), (.42, .42, .22), cor('#ff5f7a', 1), linha=0)
@icone(1.1, cima=0)
def b_pet_borboleta():
    for s in (-1, 1):
        placa((s * .08, 0, 0), [(s * x, z) for x, z in curva([(0, .02), (.3, .72), (.92, .82), (.9, .28), (.3, -.02)], 6, True)], .08, cor('#ff8ad0', 1), chanfro=.02); placa((s * .08, .02, 0), [(s * x, z) for x, z in curva([(0, 0), (.62, -.02), (.72, -.52), (.36, -.76), (.08, -.3)], 6, True)], .08, cor('#ffb84a', 1), chanfro=.02)
        bola((s * .66, -.08, .5), (.14, .05, .14), cor('#fff1c8'), linha=0); tubo(curva([(s * .03, -.05, .34), (s * .12, -.05, .66), (s * .26, -.05, .8)], 5), .025, cor(BREU))
    tubo([(0, -.1, -.5), (0, -.1, 0), (0, -.1, .36)], [.07, .13], cor('#4a2a6a', 1))

@icone(1.25, cima=0)
def b_vitoria():
    # o escudo dourado da torre com as espadas cruzadas, a gema e a coroa de louros
    for s in (-1, 1):
        with grupo((0, .16, .1), (0, s * 42, 0)): placa((0, 0, .1), [(-.1, -.9), (.1, -.9), (.1, .86), (0, 1.08), (-.1, .86)], .1, cor('#dfeaf6', 1), chanfro=.03); caixa((0, 0, -.86), (.52, .16, .12), cor(OURO, 1), chanfro=.04); caixa((0, 0, -1.06), (.12, .12, .3), cor('#8a4b2a', 1), chanfro=.03); bola((0, 0, -1.26), .1, cor(OURO, 1))
    e = curva([(0, .84), (.7, .66), (.72, -.1), (0, -.86), (-.72, -.1), (-.7, .66)], 6, True)
    placa((0, 0, 0), e, .24, cor(OURO, 1), chanfro=.05); placa((0, -.14, 0), [(x * .8, z * .8) for x, z in e], .12, cor('#6b45d8', 1), chanfro=.02); placa((0, -.24, .0), [(x * .8, z * .8) for x, z in e if x <= .01], .04, cor('#8a63f0', 1), chanfro=0, linha=0); estrela3d((0, -.4, .06), .5, cor('#ffd23e', 1), .3)
    for s in (-1, 1):
        for i in range(6): a = -62 + i * 25; placa((s * 1.0 * math.cos(R(a)), -.34, 1.0 * math.sin(R(a)) - .02), curva([(0, .24), (.1, .02), (0, -.2), (-.1, .02)], 4, True), .08, cor('#58c95a', 1), (0, s * (90 - a - 68), 0), chanfro=.015)
    coroa((0, -.1, .84), .34, .72)
@icone(1.2, cima=0)
def b_derrota():
    e = curva([(0, .84), (.7, .66), (.72, -.1), (0, -.86), (-.72, -.1), (-.7, .66)], 6, True); z = [(0, .9), (.12, .5), (-.1, .24), (.14, -.1), (-.06, -.4), (0, -.9)]
    for s in (-1, 1):
        m = [q for q in e if q[0] * s > .08]; m.sort(key=lambda q: -math.atan2(q[1], s * q[0])); b = [(x, y) for x, y in z]
        with grupo((s * .13, 0, 0), (0, s * 7, 0)): placa((0, 0, 0), b[::-1][::-1] + m[::-1], .22, cor('#8b93ad', 1), chanfro=.03); placa((0, -.14, 0), [(x * .76 + s * .06, y * .76) for x, y in b + m[::-1]], .1, cor('#5a3f8f', 1), chanfro=.01, linha=0)
    brilhos((.86, .7, .16, '#ff8a6b'), (-.9, -.5, .13, '#ff8a6b'))


def apara(p, px=256, folga=5, iguais=()):
    """Corta o vazio em volta e deixa o desenho do tamanho do quadro. "iguais": partes que levam o mesmo corte."""
    from PIL import Image
    i = Image.open(p).convert('RGBA'); cx = i.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox(); t = px - 2 * folga; e = t / max(cx[2] - cx[0], cx[3] - cx[1])
    for o in (p, *iguais): i = Image.open(o).convert('RGBA').crop(cx).convert('RGBa'); i = i.resize((round(i.width * e), round(i.height * e)), Image.LANCZOS).convert('RGBA'); q = Image.new('RGBA', (px, px)); q.paste(i, ((px - i.width) // 2, (px - i.height) // 2)); q.save(o, optimize=True)


PONTOS = {}  # pontos do desenho que a animação precisa saber (onde o raio chega, onde a pena encosta...), em fração do tamanho a partir do meio
_marcas = {}
def marca(nome, x, y, z): _marcas[nome] = (x, y, z)


def gera(nomes, camadas=CAMADAS, px=256):
    from PIL import Image
    global SO
    for k in nomes:
        f, a = I[k]; a = dict(a); a['meia'] *= 1.3; n = a.pop('px', px); L = []; _marcas.clear()
        for SO in (None, *camadas.get(k, ())): novo(); f(); p = SAI / (k + (f'_{SO}' if SO else '') + '.png'); foto(p, 420, **a); L.append(p)
        c = R(a.get('cima', 14)); cx = Image.open(L[0]).convert('RGBA').getchannel('A').point(lambda v: 255 * (v > 8)).getbbox(); e = (n - 10) / max(cx[2] - cx[0], cx[3] - cx[1]) / n; PONTOS[k] = {m: (round((210 + x / a['meia'] * 210 - (cx[0] + cx[2]) / 2) * e, 3), round((210 - (y * math.sin(c) + z * math.cos(c)) / a['meia'] * 210 - (cx[1] + cx[3]) / 2) * e, 3)) for m, (x, y, z) in _marcas.items()}
        SO = None; apara(L[0], n, iguais=L[1:])
        if PONTOS[k]: print(k, PONTOS[k])


if __name__ == '__main__': gera(sys.argv[1:] or I)
