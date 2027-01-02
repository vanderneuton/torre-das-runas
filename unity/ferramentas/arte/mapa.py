"""Monta o mapa da versão em Unity em cima do cena.bytes que veio do jogo do navegador: castelo 1,6 vez maior, com ruas e construções maiores,
e o mundo de fora quase plano, com estradas até as vilas, os reinos e a Fortaleza, mata alta com clareiras e as montanhas no fim.

Uso: python unity/ferramentas/arte/mapa.py      (precisa de: pip install bpy numpy scipy pillow)
Pode rodar quantas vezes quiser: parte sempre do cena.bytes original, guardado no histórico do git (BASE), ou do arquivo atual se ele acabou de ser exportado.
Grava cena.bytes, Mapa/castelo.png, Mapa/fora.png e o chão do caminho do gigante em gigante.bytes.
"""
import sys, math
from PIL import Image
from scipy.ndimage import distance_transform_edt
sys.path.insert(0, str(__import__('pathlib').Path(__file__).parent))
from cena_lib import *
import torre_do_muro, casa_da_vela, objetos_do_mapa

BASE = '8e3e890'; E = 1.6; CASA = 1.5; R1, RC, R2 = 21.0, 33.5, 45.0; MATA = 82 * E; FIM = 1000.0; AZ = 3.72
TAU = math.tau; rng = np.random.default_rng(7); W = lambda a: (a + math.pi) % TAU - math.pi
atual = Arquivo((RES / 'cena.bytes').read_bytes()); S = atual if 'mapa' not in atual.A else Arquivo(subprocess.run(['git', '-C', str(RES), 'show', BASE + ':./cena.bytes'], capture_output=True, check=True).stdout)
A = S.A; N = A['nos']; A['mapa'] = 1


def U(a, r): return np.array([np.sin(a) * r, -np.cos(a) * r])  # (x, z) do Unity; a = ângulo do jogo original
def suave(x, a, b): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def giro(a): return [0, round(-math.sin((a + math.pi) / 2), 6), 0, round(math.cos((a + math.pi) / 2), 6)]  # olha para a torre
def acha(nome): return next(n for n in N if n['nome'] == nome)
def no(forma, mat, grupo='mundo', inst=None, icor=None, **k):
    n = dict(nome='', grupo=grupo, pai=-1, forma=forma, mat=mat, inst=S.junta(inst.astype('<f4')) if inst is not None else -1, ninst=len(inst) if inst is not None else 0, icor=S.junta(icor.astype('<f4')) if icor is not None else -1, p=[0, 0, 0], q=[0, 0, 0, 1], s=[1, 1, 1]); n.update(k)
    for c, v in N[116].items(): n.setdefault(c, v)
    N.append(n); return n
def inst(x, y, z, gira, sx, sy=None):
    """Matrizes 3x4 das cópias."""
    x, y, z, gira, sx = np.broadcast_arrays(*[np.asarray(v, float) for v in (x, y, z, gira, sx)]); sy = sx if sy is None else np.broadcast_to(sy, x.shape); c, s, o = np.cos(gira), np.sin(gira), np.zeros(x.shape)
    return np.stack([c * sx, o, s * sx, x, o, sy, o, y, -s * sx, o, c * sx, z], -1).reshape(-1, 12)


# ---------- o castelo por dentro ----------
LOTE = {'sala': (.571, RC), 'jardim': (1.142, RC), 'vela': (1.714, RC), 'estrela': (2.285, RC), 'fantasma': (2.856, RC), 'fenix': (3.427, RC), 'coruja': (3.998, RC), 'golem': (4.57, RC), 'poco': (5.141, RC - 1), 'wyrm': (5.712, RC),
        'kraken': (.74, 61), 'grifo': (1.70, 55.5), 'tita': (2.65, 61), 'dragao': (3.62, 61), 'lago': (4.60, 56.5), 'ent': (5.55, 55)}
ABRE = {'vela': 1, 'coruja': 1, 'golem': 1, 'sala': 2, 'fantasma': 2, 'jardim': 2, 'wyrm': 3, 'estrela': 3, 'fenix': 3, 'poco': 3, 'grifo': 4, 'ent': 4, 'lago': 4, 'tita': 5, 'kraken': 5, 'dragao': 5}
MUROS = [28 * E, 33 * E, 37 * E, 41 * E, 46 * E]
for c in A['casas']:
    a0, x0, z0 = c['a'], c['x'], c['z']; a, r = LOTE[c['id']]; c.update(a=a, x=math.sin(a) * r, z=-math.cos(a) * r); n = acha('casa_' + c['id']); n['p'] = [c['x'], 0, c['z']]; n['q'] = giro(a)
    for h in A['chamines']:
        if h['id'] != c['id']: continue
        d = a - a0; dx, dz = (h['x'] - x0) * 1000, (h['z'] - z0) * 1000; h['x'] = c['x'] + CASA * (dx * math.cos(d) - dz * math.sin(d)); h['z'] = c['z'] + CASA * (dz * math.cos(d) + dx * math.sin(d)); h['y'] *= CASA * 1000  # o original guardou a casa encolhida mil vezes
M = A['medidas']; x, z = U(*LOTE['jardim']); M['jardimP'] = [x, 0, z]; M['jardimQ'] = giro(LOTE['jardim'][0]); M['jardimS'] = 1.95; N[50].update(p=[x, 0, z], q=M['jardimQ'], s=[1.95] * 3)
x, z = U(*LOTE['poco']); M['poco'] = [x, M['poco'][1] * 1.5, z]; N[53].update(p=[x, 0, z], q=giro(LOTE['poco'][0]), s=[1.9] * 3)
x, z = U(*LOTE['lago']); K = 1.62; x0, z0 = M['lago']; M['lago'] = [x, z]; M['lagoR'] *= K
for i in (57, 58): N[i]['p'] = [x, N[i]['p'][1], z]; N[i]['s'] = [K, 1 if i == 57 else 1, K]
for i in (59, 61, 62): N[i]['p'] = [x - K * x0, 0, z - K * z0]; N[i]['s'] = [K] * 3

# mapa das ruas: R = distância até a beira da rua (0,5 = na beira, 1/16 por metro), G = o mesmo para os lotes de terra
LADO, PX = 80.0, 1024; g = (np.arange(PX) + .5) / PX * 2 * LADO - LADO; X, Z = np.meshgrid(g, g); R = np.hypot(X, Z); ANG = np.arctan2(X, -Z)
def reta(X, Z, p, q): d = q - p; t = np.clip(((X - p[0]) * d[0] + (Z - p[1]) * d[1]) / (d @ d), 0, 1); return np.hypot(X - p[0] - d[0] * t, Z - p[1] - d[1] * t)
def ruas(X, Z):
    R = np.hypot(X, Z); d = np.minimum(np.abs(R - R1) - 2.3, np.abs(R - R2) - 2.1); d = np.minimum(d, reta(X, Z, U(0, 11), U(0, 200)) - 3.6)
    for a in (.857, 1.999, 3.142, 4.284, 5.426): d = np.minimum(d, reta(X, Z, U(a, R1), U(a, R2)) - 1.5)
    for k, (a, r) in LOTE.items(): d = np.minimum(d, reta(X, Z, U(a, R1 if r < 40 else R2), U(a, r - (5.5 if r < 40 else 6))) - 1.6)
    for a in (1.5708, 3.1416, 4.7124): d = np.minimum(d, reta(X, Z, U(a, 11), U(a, R1)) - 1.7)
    return d
def lotes(X, Z, folga=0):
    d = np.full(np.shape(X), 99.0)
    for k, (a, r) in LOTE.items():
        if k == 'lago': d = np.minimum(d, np.hypot(X - U(a, r)[0], Z - U(a, r)[1]) - 11.5); continue
        p = U(a, r); u = np.array([math.sin(a), -math.cos(a)]); v = np.array([math.cos(a), math.sin(a)]); m = (6.3, 5.6) if r < 40 else (7, 6.4); q0 = np.abs((X - p[0]) * v[0] + (Z - p[1]) * v[1]) - m[0] + 2; q1 = np.abs((X - p[0]) * u[0] + (Z - p[1]) * u[1]) - m[1] + 2
        d = np.minimum(d, np.hypot(np.maximum(q0, 0), np.maximum(q1, 0)) + np.minimum(np.maximum(q0, q1), 0) - 2)
        if k == 'vela': q0 = np.abs((X - p[0]) * v[0] + (Z - p[1]) * v[1]) - 6.9; q1 = np.abs((X - p[0]) * u[0] + (Z - p[1]) * u[1] + 6.2) - 1.9; d = np.minimum(d, np.hypot(np.maximum(q0, 0), np.maximum(q1, 0)) + np.minimum(np.maximum(q0, q1), 0) - 2)  # o cantinho de estudo
    return d - folga
def torto(X, Z): return .28 * np.sin(X * .8 + Z * .3) + .22 * np.sin(Z * 1.1 - X * .4)
cod = lambda d: np.clip(127.5 - d * 16, 0, 255).astype('u1')
(RES / 'Mapa').mkdir(exist_ok=True); Image.fromarray(np.dstack([cod(ruas(X, Z) + torto(X, Z) * .35), cod(lotes(X, Z) + torto(X, Z)), np.zeros_like(X, 'u1')])[::-1]).save(RES / 'Mapa/castelo.png', optimize=True)

# ---------- o mundo de fora ----------
NOVO = {'moinho': (1.35, 262), 'forja': (2.75, 262), 'arqueiros': (5.05, 262), 'rubro': (.70, 322), 'azul': (2.05, 322), 'elfica': (4.45, 322), 'fortaleza': (5.66, 372)}; TAM = 1.5
ondas = [(rng.uniform(0, TAU), TAU / rng.uniform(60, 190), rng.uniform(0, TAU)) for _ in range(9)]
# aldeias mais longe, entre as vilas e os reinos e depois deles: cada uma com casas, moinho ou torre de vigia, plantações e estrada
ALDEIAS = [(.28, 452), (1.02, 440), (1.68, 470), (2.42, 448), (2.92, 520), (4.12, 462), (4.80, 446), (5.34, 470), (6.02, 462), (.52, 640), (1.34, 655), (2.18, 660), (3.30, 655), (4.42, 660), (5.05, 640), (5.95, 668)]
FS = (5.66, 382); FX, FZ = U(*FS); MONTE = 62.0  # a montanha sombria, com a Fortaleza no alto
LAGOA = (3.17, 300); QR, QK, QH = 334.0, 1.1, 44.0  # a cachoeira: lago, distância do paredão, tamanho e altura
def solo(X, Z):
    """Altura do chão: plano perto do castelo, subindo devagar até as montanhas, com ondulações leves."""
    R = np.hypot(X, Z); h = (.072 * np.maximum(np.minimum(R, 430) - 165, 0) + .045 * np.maximum(R - 430, 0)) * suave(R, 150, 230); w = sum(np.sin((X * math.cos(a) + Z * math.sin(a)) * f + p) for a, f, p in ondas) / 3; return h + w * (1.9 * suave(R, 150, 250) + 2.6 * suave(R, 300, 460)) + 5 * suave(R, 470, 700) * np.sin(X * .011 + 1) * np.sin(Z * .013 + 2) + 34 * suave(R, 800, 985)
PAD = []; VILAS = ('moinho', 'forja', 'arqueiros')
for k, (a, r) in NOVO.items():  # vilas em colinas largas, reinos em montes, a terra sombria num campo plano
    for dr, raio in ((6, 52),) if k in VILAS else ((0, 32), (55, 62)) if k != 'fortaleza' else ((10, 120),): p = U(a, r + dr); PAD.append((p[0], p[1], float(solo(*U(a, r))) + (9 if k in VILAS else 17 if k != 'fortaleza' else 0), raio))
for a, r in ALDEIAS: p = U(a, r); PAD.append((p[0], p[1], float(solo(*p)) + .6, 34))
LAGOS = [(*U(.76, 520), 34), (*U(2.0, 560), 30), (*U(4.62, 555), 36), (*U(5.66, 592), 26), (*U(1.52, 560), 20), (*U(*LAGOA), 30), (*U(3.05, 160), 15), (*U(.28, 158), 13), (*U(5.36, 200), 15)]
RIO = [U(3.17, 300), U(3.13, 262), U(3.02, 236), U(3.08, 210), U(3.0, 188), U(3.05, 160)]
RIO2 = [U(3.17, 342), U(3.172, 356), U(3.155, 372), U(3.17, 386)]  # o riacho em cima do paredão
def frente(X, Z, a, r): return (X - math.sin(a) * r) * math.cos(a) + (Z + math.cos(a) * r) * math.sin(a), X * math.sin(a) - Z * math.cos(a) - r  # de lado e para longe da torre
def monte(X, Z):
    """A montanha sombria: platô, encosta em degraus com cristas e uma subida larga virada para a torre."""
    d = np.hypot(X - FX, Z - FZ); a = np.arctan2(X - FX, Z - FZ); cr = np.abs(np.sin(a * 5.5 + 1.1 * np.sin(a * 3))); foi = 122 + 9 * np.sin(a * 4 + 1) + 7 * np.sin(a * 9); t = np.clip((d - 65 - 5 * cr) / (foi - 70), 0, 1); q = t * 4 + .35 * np.sin(a * 13 + 2) * (t > .02) * (t < .98); f = np.floor(q); h = MONTE * np.clip(1 - (f + suave(q - f, .42, .96)) / 4, 0, 1) + 5 * cr * np.sin(np.clip(t, 0, 1) * math.pi)
    l, _ = frente(X, Z, *FS); _, lo = frente(X, Z, *FS); ram = MONTE * np.clip(1 - (-lo - 60) / 92, 0, 1); k = suave(np.abs(l), 15, 7.5) * (lo < -50); return h * (1 - k) + ram * k
def penhasco(X, Z):
    l, lo = frente(X, Z, LAGOA[0], QR); ax = np.abs(l) / QK; return QK * QH * (1 - .74 * (np.maximum(0, ax - 9) / 54) ** 1.25).clip(0) * suave(ax, 92, 58) * suave(lo, 0, 9) * suave(lo, 92, 62)
def alt(X, Z, tudo=True):
    h = solo(X, Z)
    for x, z, y, raio in PAD: k = suave(np.hypot(X - x, Z - z), raio + 34, raio); h = h + (y - h) * k
    for x, z, raio in LAGOS: k = suave(np.hypot(X - x, Z - z), raio + 14, raio + 1); h = h + (float(solo(x, z)) - h) * k
    return h + penhasco(X, Z) + (monte(X, Z) if tudo else 0)
ESTR = []  # estradas (pontos, meia largura)
ESTR.append(([U(a, 196 + 5 * math.sin(a * 3 + 1)) for a in np.linspace(0, TAU, 121)], 3.0)); ESTR.append(([U(0, 60), U(0, 130), U(.02, 196)], 3.6))
for k, (a, r) in NOVO.items(): s = rng.choice([-1, 1]) * .045; v = k in ('moinho', 'forja', 'arqueiros'); ESTR.append(([U(a, 44 if v else 128), U(a, 140), U(a + s * .5, 168), U(a - s * .6, 200), U(a + s * .35, 222), U(a, 240 if k == 'fortaleza' else r - (8 if v else 16))], 3.4 if v else 3.4))
ESTR.append(([U(AZ, r) for r in (128, 180, 240, 300, 360, 420)], 10.0))  # a trilha do gigante
ESTR.append(([U(a, 428 + 14 * math.sin(a * 5 + 1) + 8 * math.sin(a * 3) + 92 * math.exp(-(W(a - FS[0]) / .27) ** 2)) for a in np.linspace(0, TAU, 181)], 3.0))  # a segunda volta, que junta as aldeias
for k, (a, r) in NOVO.items():
    if k in ('moinho', 'forja', 'arqueiros'): ESTR.append(([U(a + .07, r + 2), U(a + .09, r + 50), U(a + .02, r + 110), U(a + .03, 430)], 2.6))
for k in VILAS: a, r = NOVO[k]; ESTR.append(([U(a, r) + 28 * np.array([math.sin(t), math.cos(t)]) for t in np.linspace(0, TAU, 25)], 1.9))  # a rua em volta do largo
def portas(v):
    """Ângulos das casas em volta da rua da vila; na Forja sobra o lugar da mina."""
    L = [t for t in np.arange(12) / 12 * TAU + TAU / 24 if abs(W(t)) > .62 and abs(W(t - math.pi)) > .3]; return [t for t in L if v != 'forja' or np.hypot(*(37 * np.array([math.sin(t), math.cos(t)]) - MINA)) > 13.5]
def local(v, esq, frente_): a = NOVO[v][0]; return np.array([math.cos(a), math.sin(a)]) * esq + np.array([-math.sin(a), math.cos(a)]) * frente_  # metros para a esquerda e para a frente de quem olha do castelo
MINA = local('forja', -19, -44)
for k in VILAS:
    for t in portas(k): ESTR.append(([U(*NOVO[k]) + d * np.array([math.sin(t), math.cos(t)]) for d in (28.5, 30.5, 33)], .95))
for a, r in ALDEIAS:
    s = rng.choice([-1, 1]) * .03
    if r < 600: ESTR.append(([U(a, 425), U(a, r + 12)], 3.0))
    else: ESTR.append(([U(a + s, 428), U(a - s, 500), U(a + s, 570), U(a, r + 14), U(a - s, r + 70), U(a, r + 150)], 3.0))
def curva(L, n=10):
    L = [np.array(p, float) for p in L]; o = []
    for i in range(len(L) - 1):
        a, b, c, d = L[max(0, i - 1)], L[i], L[i + 1], L[min(len(L) - 1, i + 2)]
        for t in np.arange(n) / n: o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [L[-1]])
CAM = [(curva(L), w) for L, w in ESTR]; RIOC = curva(RIO, 14); RIOD = curva(RIO2, 14)
def perto(X, Z, C):
    from scipy.spatial import cKDTree
    f = np.concatenate([np.linspace(C[i], C[i + 1], max(2, int(np.hypot(*(C[i + 1] - C[i])) / .8))) for i in range(len(C) - 1)]); q = cKDTree(f).query(np.c_[np.ravel(X), np.ravel(Z)], distance_upper_bound=40, workers=-1)[0]; return np.minimum(q, 40).reshape(np.shape(X))
def juntos(w): return np.concatenate([np.concatenate([np.linspace(C[i], C[i + 1], max(2, int(np.hypot(*(C[i + 1] - C[i])) / .8))) for i in range(len(C) - 1)]) for C, v in CAM if v == w])
from scipy.spatial import cKDTree
ARV = [(cKDTree(juntos(w)), w) for w in sorted({w for _, w in CAM})]
def estrada(X, Z): p = np.c_[np.ravel(X), np.ravel(Z)]; return np.minimum.reduce([np.minimum(k.query(p, distance_upper_bound=40, workers=-1)[0], 40) - w for k, w in ARV]).reshape(np.shape(X))
def agua(X, Z): return np.minimum.reduce([perto(X, Z, RIOC) - 4.6, perto(X, Z, RIOD) - 6.4, np.hypot(X - U(3.17, 392)[0], Z - U(3.17, 392)[1]) - 13] + [np.hypot(X - x, Z - z) - r * (1 + .09 * np.sin(3 * np.arctan2(Z - z, X - x) + x)) for x, z, r in LAGOS])
def gig(X, Z): a = np.arctan2(X, -Z) - AZ; R = np.hypot(X, Z); return np.where(np.cos(a) > 0, np.minimum(np.abs(np.sin(a) * R) - 32, np.min([np.hypot(np.abs(np.sin(a) * R) - 40, np.cos(a) * R - r) - 11 for r in (158, 218, 278)], axis=0)), 99.0) + 99 * (R < 108)  # o corredor do gigante
ROCA = []  # plantações: centro, giro, meias medidas
def cabe_roca(x, z, a, m, n):
    """A plantação inteira (com a cerca) cai em chão livre: longe de casas, ruas, água, trilha do gigante e das outras."""
    u, v = np.meshgrid(np.linspace(-m - 3, m + 3, 9), np.linspace(-n - 3, n + 3, 7)); X = x + u * math.cos(a) - v * math.sin(a); Z = z + u * math.sin(a) + v * math.cos(a); R = np.hypot(X, Z)
    if R.min() < 148 or np.ptp(alt(X, Z)) > 7 or estrada(X, Z).min() < 2.5 or agua(X, Z).min() < 4 or gig(X, Z).min() < 2 or np.hypot(X - FX, Z - FZ).min() < 176: return False
    l, lo = frente(X, Z, LAGOA[0], QR)
    if (np.abs(l) < 100).any() and ((lo > -45) & (lo < 95) & (np.abs(l) < 100)).any(): return False
    if min(np.hypot(X - U(*NOVO[k])[0], Z - U(*NOVO[k])[1]).min() - (54 if k in VILAS else 46) for k in NOVO) < 0: return False
    if min(np.hypot(X - U(*q)[0], Z - U(*q)[1]).min() for q in ALDEIAS) < 37: return False
    return not ROCA or roca(X, Z).min() > 7
def planta_roca(cx, cz, a, perto_, longe_, quantas, m0, m1, n0, n1):
    achei = 0
    for _ in range(500):
        t, d = rng.uniform(0, TAU), rng.uniform(perto_, longe_); m, n = rng.uniform(m0, m1), rng.uniform(n0, n1); x, z = cx + math.sin(t) * d, cz + math.cos(t) * d; g = round(rng.uniform(-.2, .2) + a, 3)
        if cabe_roca(x, z, g, m, n):
            ROCA.append((float(x), float(z), g, m, n)); achei += 1
            if achei == quantas: break
    return achei
def roca(X, Z):
    d = np.full(np.shape(X), 99.0)
    for x, z, a, m, n in ROCA:  # só faz a conta perto de cada uma
        k = (np.abs(X - x) < 48) & (np.abs(Z - z) < 48); u, v = X[k] - x, Z[k] - z; d[k] = np.minimum(d[k], np.maximum(np.abs(u * math.cos(a) + v * math.sin(a)) - m, np.abs(-u * math.sin(a) + v * math.cos(a)) - n))
    return d
print('plantações nas vilas', [planta_roca(*U(*NOVO[k]), NOVO[k][0], 66, 92, 5, 13, 18, 9, 12) for k in VILAS], 'nas aldeias', [planta_roca(*U(a, r), a, 50, 76, 3, 13, 19, 9, 13) for a, r in ALDEIAS])
CLAR = [(*U(a, r), q) for a, r, q in ((.38, 152, 16), (1.02, 158, 17), (1.72, 156, 18), (2.4, 158, 16), (4.1, 157, 17), (4.78, 154, 16), (5.35, 160, 17), (6.0, 156, 15))]  # clareiras no meio da mata
def claro(X, Z): return np.minimum.reduce([np.hypot(X - x, Z - z) - q for x, z, q in CLAR])
LF, PF = 1000.0, 2048; g = (np.arange(PF) + .5) / PF * 2 * LF - LF; X, Z = np.meshgrid(g, g); ro = roca(X, Z); listra = np.zeros_like(X)
for x, z, a, m, n in ROCA: k = (np.abs(X - x) < 34) & (np.abs(Z - z) < 34); u = -(X[k] - x) * math.sin(a) + (Z[k] - z) * math.cos(a); dentro = (np.abs((X[k] - x) * math.cos(a) + (Z[k] - z) * math.sin(a)) < m + 3) & (np.abs(u) < n + 3); listra[k] = np.where(dentro, (.5 + .5 * np.sin(u * TAU / 1.7 + math.pi / 2)) * 100, listra[k])
cf = lambda d: np.clip(127.5 - d * 12, 0, 255)
largo = np.minimum.reduce([np.hypot(X - U(*NOVO[k])[0], Z - U(*NOVO[k])[1]) - 16.5 for k in VILAS] + [np.hypot(X - U(a, r)[0], Z - U(a, r)[1]) - 9 for a, r in ALDEIAS])
Image.fromarray(np.dstack([cf(estrada(X, Z) + torto(X, Z) * .8), cf(agua(X, Z)), np.where(ro < 0, 130 + listra, np.clip(110 - np.maximum(ro, 0) * 30, 0, 110)), np.maximum(cf(largo + torto(X, Z) * .6), 8)]).astype('u1')[::-1]).save(RES / 'Mapa/fora.png')

# terreno
aneis = np.r_[np.arange(122, 300, 5.0), np.arange(300, 470, 6.0), np.arange(470, FIM + 1, 12)]; na = 330; P = []; T = []
for i, r in enumerate(aneis): a = (np.arange(na) + .5 * (i % 2)) * TAU / na; P.append(np.c_[np.sin(a) * r, np.zeros(na), -np.cos(a) * r])
P = np.concatenate(P); P[:, 1] = alt(P[:, 0], P[:, 2], False) - .12 * (np.hypot(P[:, 0], P[:, 2]) < 130)
for i in range(len(aneis) - 1):
    for j in range(na):
        a, b, c, d = i * na + j, i * na + (j + 1) % na, (i + 1) * na + j, (i + 1) * na + (j + 1) % na; T += [(a, c, d), (a, d, b)] if i % 2 else [(a, c, b), (b, c, d)]
T = np.array(T); v = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
if v[:, 1].mean() < 0: T = T[:, [0, 2, 1]]; v = -v
nn = np.zeros_like(P)
for j in range(3): np.add.at(nn, T[:, j], v)
nn /= np.linalg.norm(nn, axis=1, keepdims=True); q = lambda v: np.c_[np.round(v * 127), np.zeros(len(v))].astype('i1')
r = np.hypot(P[:, 0], P[:, 2]); base = np.array([47, 106, 49.0]); longe = np.array([38, 88, 46.0]); k = suave(r, 150, 420)[:, None]; cor = base + (longe - base) * k; s = suave(r, 830, 960)[:, None]; cor += (np.array([58, 66, 72.0]) - cor) * s * .8
N[115]['forma'] = S.nova(dict(p=P, n=q(nn), c=np.c_[cor, np.full(len(P), 255)].astype('u1'), uv=None, o=None, t=T)); N[105]['grupo'] = 'velho'  # a grama de fora é a mesma do castelo e escurece devagar com a distância
N[64]["s"] = [.3, .3, 1]
for i in (113, 114, 118, 119, 120, *range(66, 105)): N[i]['grupo'] = 'velho'

# castelos dos reinos: cada peça vai junto com as que encostam nela
VEL = {l['id']: (l['a'], l['x'], l['y'], -l['z']) for l in A['lugares']}
for l in A['lugares']: a, r = NOVO[l['id']]; x, z = U(a, r); l.update(a=a, x=x, y=float(alt(x, z, False)) + (MONTE if l['id'] == 'fortaleza' else 0), z=-z, s=TAM)
LUG = {l['id']: l for l in A['lugares']}
def leva(k, p):
    """Ponto (N×3) do lugar velho para o novo, mais o giro."""
    a0, x0, y0, z0 = VEL[k]; l = LUG[k]; d = p - [x0, y0, z0]; la = d[:, 0] * math.cos(a0) + d[:, 2] * math.sin(a0); lo = d[:, 0] * math.sin(a0) - d[:, 2] * math.cos(a0); a = l['a']
    return np.c_[l['x'] + TAM * (la * math.cos(a) + lo * math.sin(a)), l['y'] + TAM * d[:, 1], -l['z'] + TAM * (la * math.sin(a) - lo * math.cos(a))]
def vira(k, n): d = VEL[k][0] - LUG[k]['a']; c, s = math.cos(d), math.sin(d); return np.c_[n[:, 0] * c + n[:, 2] * s, n[:, 1], n[:, 2] * c - n[:, 0] * s]
REI = ('rubro', 'azul', 'elfica'); ms = {i: S.malha(N[i]['forma']) for i in (116, 117)}; cx = []
for i, m in ms.items():
    lab = partes(m); nl = lab.max() + 1; mn = np.full((nl, 3), 1e9); mx = -mn
    for j in range(3): np.minimum.at(mn, lab, m['p'][m['t'][:, j]]); np.maximum.at(mx, lab, m['p'][m['t'][:, j]])
    cx += [(i, p, mn[p], mx[p]) for p in range(nl)]; m['lab'] = lab
mn = np.array([c[2] for c in cx]); mx = np.array([c[3] for c in cx]); pai = list(range(len(cx))); morro = (mx - mn)[:, 0] > 100
def raiz(i):
    while pai[i] != i: i = pai[i]
    return i
for i in np.flatnonzero(~morro):
    for j in np.flatnonzero((mn[:, 0] < mx[i, 0] + .2) & (mx[:, 0] > mn[i, 0] - .2) & (mn[:, 2] < mx[i, 2] + .2) & (mx[:, 2] > mn[i, 2] - .2) & ~morro): pai[raiz(j)] = raiz(i)
gr = np.array([raiz(i) for i in range(len(cx))]); DESCE = np.zeros(len(cx)); QUAL = [None] * len(cx)
for c in np.unique(gr):
    q = np.flatnonzero(gr == c); lo, hi = mn[q].min(0), mx[q].max(0); m = (lo + hi) / 2; k = min(REI, key=lambda k: math.hypot(m[0] - VEL[k][1], m[2] - VEL[k][3])); grande = (hi - lo)[0] > 30; p = leva(k, np.array([[m[0], lo[1], m[2]]]))[0]; d = 0 if grande else float(alt(p[0], p[2])) - .5 - p[1]
    for i in q: QUAL[i] = k; DESCE[i] = d
for i, m in ms.items():
    L = []
    for j, (w, p, _, _) in enumerate(cx):
        if w != i or morro[j]: continue
        e = escolhe({c: v for c, v in m.items() if c != 'lab'}, m['lab'] == p); k = QUAL[j]; e['p'] = leva(k, e['p']) + [0, DESCE[j], 0]; e['n'] = q_ = np.c_[np.round(vira(k, e['n'][:, :3].astype(float))), e['n'][:, 3]].astype('i1')
        if e['o'] is not None: e['o'] = np.c_[np.round(vira(k, e['o'][:, :3].astype(float))), e['o'][:, 3]].astype('i1')
        L.append(e)
    N[i]['forma'] = S.nova(soma(L))
def qual(p): return min(REI, key=lambda k: math.hypot(p[0] - VEL[k][1], p[2] - VEL[k][3]))
def descida(p):
    d = np.hypot(np.clip(p[0], mn[:, 0], mx[:, 0]) - p[0], np.clip(p[2], mn[:, 2], mx[:, 2]) - p[2]) + 999 * morro; return DESCE[int(np.argmin(d))]
def muda(L):
    o = []
    for p in np.array(L).reshape(-1, 3): w = leva(qual(p), p[None])[0]; w[1] += descida(p); o += [round(float(v), 3) for v in w]
    return o
A['luzes'] = muda(A['luzes']); A['fumos'] = muda(A['fumos']); f = LUG['fortaleza']; A['dragao'] = [f['x'], f['y'] + 78, -f['z']]
n = N[122]; I = S.f32(n['inst'], n['ninst'] * 12).reshape(-1, 3, 4)
for m in I: p = m[:, 3].copy(); k = qual(p); m[:, 3] = leva(k, p[None])[0]; m[:, :3] = vira(k, m[:, :3].T).T * TAM
n['inst'] = S.junta(I.reshape(-1, 12).astype('<f4'))

# cachoeira: paredão com a queda em dois degraus, caindo dentro do lago, da cor dele
for i in (123, 124, 125, 126, 127): N[i].update(grupo='velho', forma=-1, mat=-1)
pq = U(LAGOA[0], QR); yq = float(alt(*U(*LAGOA))); cq = dict(p=[float(pq[0]), yq, float(pq[1])], q=giro(LAGOA[0]), s=[QK] * 3); pedra, queda, esp = objetos_do_mapa.cachoeira(QH); no(S.nova(pedra), 19, **cq); no(S.nova(queda), 26, **cq)
A['espuma'] = [round(float(v), 3) for i, (x, y, z, e) in enumerate(esp) for v in (pq[0] + QK * (x * math.cos(LAGOA[0]) + z * math.sin(LAGOA[0])), yq + QK * y, pq[1] + QK * (x * math.sin(LAGOA[0]) - z * math.cos(LAGOA[0])), e * QK * .8, i * 1.7)]

# a montanha sombria
ra = np.r_[0, 30, np.arange(56, 140, 2.6)]; n_ = 168; P = np.array([[FX + math.sin((j + .5 * (i % 2)) / n_ * TAU) * r, 0, FZ + math.cos((j + .5 * (i % 2)) / n_ * TAU) * r] for i, r in enumerate(ra) for j in range(n_)]); d = np.hypot(P[:, 0] - FX, P[:, 2] - FZ)
y0 = float(alt(FX, FZ, False)); P[:, 1] = alt(P[:, 0], P[:, 2], False) + monte(P[:, 0], P[:, 2]) - .35 * (d < 62); h = monte(P[:, 0], P[:, 2]); P[:, 1] -= 1.6 * suave(d, 126, 138) * (h < 2); T = []
for i in range(len(ra) - 1):
    for j in range(n_): a, b, c, e = i * n_ + j, i * n_ + (j + 1) % n_, (i + 1) * n_ + j, (i + 1) * n_ + (j + 1) % n_; T += [(a, c, e), (a, e, b)] if i % 2 else [(a, c, b), (b, c, e)]
T = np.array(T); T = T[(h[T].max(1) > .6)]; v = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); m = v[:, 1] < 0; T[m] = T[m][:, [0, 2, 1]]; v[m] *= -1; L = np.linalg.norm(v, axis=1); T, v = T[L > 1e-6], (v[L > 1e-6].T / L[L > 1e-6]).T
g = P[T].mean(1); l, lo = frente(g[:, 0], g[:, 2], *FS); ram = (np.abs(l) < 8) & (lo < -52); hg = monte(g[:, 0], g[:, 2]); H_ = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
cor = np.where((v[:, 1] > .82)[:, None], H_('#5d5078'), np.where((v[:, 1] > .6)[:, None], H_('#4b4066'), H_('#3a3152'))) * (1 + .1 * np.sin(g[:, 0] * .31) * np.sin(g[:, 2] * .27 + 1))[:, None] * (1 + .1 * (rng.random(len(T)) - .5))[:, None]; veio = (v[:, 1] < .6) & (np.sin(g[:, 0] * .19 + g[:, 1] * .3) * np.sin(g[:, 2] * .17) > .8); cor[veio] = H_('#a24af0')
cor[ram] = np.where((np.floor(-lo[ram] / 2.6) % 2 == 0)[:, None], H_('#7d6f96'), H_('#6c5f86')); k = len(T); no(S.nova(dict(p=P[T].reshape(-1, 3), n=np.repeat(np.c_[np.round(v * 127), np.zeros(len(v))].astype("i1"), 3, 0), c=np.repeat(np.c_[cor.clip(0, 255), np.full(k, 255)], 3, 0).astype('u1'), uv=None, o=None, t=np.arange(k * 3).reshape(-1, 3))), 127)

# montanhas: duas cordilheiras vestidas, com mata, neve, aldeias e castelos
for i in (128, 129, 130): N[i]['grupo'] = 'velho'
SERRA = []
for n_, r0, l0, l1, h0, h1, gg in ((15, 842, 100, 138, 105, 160, .09), (22, 965, 150, 205, 190, 285, 0)):
    for j in range(n_):
        a = TAU * (j + rng.uniform(-.22, .22)) / n_; r = r0 + rng.uniform(-14, 22)
        if abs(W(a - AZ)) < gg: continue
        x, z = U(a, r); SERRA.append((x, z, rng.uniform(l0, l1), rng.uniform(h0, h1), rng.uniform(0, TAU), (len(SERRA) * 3 + n_) % 4))
n = N[121]; I = S.f32(n['inst'], n['ninst'] * 12).reshape(-1, 3, 4); I[:, 0, 3] *= 2.5; I[:, 2, 3] *= 2.5; I[:, 1, 3] = I[:, 1, 3] * 1.6 + 40; I[:, :, :3] *= 2; I = I[::2]; n['ninst'] = len(I); n['inst'] = S.junta(I.reshape(-1, 12).astype('<f4'))

# ---------- árvores ----------
ESP = [N[i]['forma'] for i in range(66, 71)]; CORES = [np.concatenate([S.f32(N[i]['icor'], N[i]['ninst'] * 3).reshape(-1, 3) for i in range(66, 105) if N[i]['forma'] == f]) for f in ESP]
def espalha(r0, r1, passo, quer, n=60000):
    """Pontos a pelo menos "passo" metros uns dos outros, onde quer(x, z) deixa."""
    a = rng.uniform(0, TAU, n); r = np.sqrt(rng.uniform(r0 * r0, r1 * r1, n)); p = U(a, r).T; p = p[quer(p[:, 0], p[:, 1]) > rng.random(n)]; cel = {}; o = []
    for x, z in p:
        i, j = int(x // passo), int(z // passo)
        if all((x - u) ** 2 + (z - w) ** 2 > passo * passo for di in (-1, 0, 1) for dj in (-1, 0, 1) for u, w in cel.get((i + di, j + dj), ())): cel.setdefault((i, j), []).append((x, z)); o.append((x, z))
    return np.array(o).reshape(-1, 2)
def fora_da_queda(X, Z): l, lo = frente(X, Z, LAGOA[0], QR); return ~((np.abs(l) < 76) & (lo > -26) & (lo < 13)) & ~((np.abs(l) < 30) & (lo > -140) & (lo < 0))
def vista(X, Z):
    """Nada alto entre a torre e as vilas, os reinos e a Fortaleza: eles têm que aparecer."""
    o = np.ones(np.shape(X), bool)
    for k, (a, r) in NOVO.items(): l, lo = frente(X, Z, a, 0); o &= ~((np.abs(l) < (30 if k in VILAS else 34)) & (lo > (150 if k in VILAS else 172)) & (lo < r))
    return o
def livre(X, Z, f=3.5): return (estrada(X, Z) > f) & (agua(X, Z) > f - 1) & (roca(X, Z) > f - 1) & (gig(X, Z) > 1) & (np.hypot(X - FX, Z - FZ) > 172) & fora_da_queda(X, Z) & vista(X, Z) & np.logical_and.reduce([np.hypot(X - x, Z - z) > .8 * l for x, z, l, *_ in SERRA]) & np.logical_and.reduce([np.hypot(X - x, Z - z) > r + 6 for x, z, _, r in PAD])
def livre2(X, Z): return (estrada(X, Z) > 1.2) & (agua(X, Z) > 1.5) & (roca(X, Z) > 1) & (np.hypot(X - FX, Z - FZ) > 165) & fora_da_queda(X, Z) & np.logical_and.reduce([np.hypot(X - U(*NOVO[k])[0], Z - U(*NOVO[k])[1]) > 50 for k in VILAS])
def boque(X, Z): return sum(np.sin((X * math.cos(a) + Z * math.sin(a)) * f * 2.1 + p) for a, f, p in ondas) / 3
mata = espalha(135, 178, 9.2, lambda x, z: livre(x, z, 4.5) * (claro(x, z) > 0) * (1 - .85 * suave(np.hypot(x, z), 158, 178)))
fora = espalha(182, 470, 11.0, lambda x, z: livre(x, z, 9) * np.where(boque(x, z) > .5, .6, .03) * (1 - .5 * suave(np.hypot(x, z), 380, 470)))
confim = espalha(470, 850, 17, lambda x, z: livre(x, z, 9) * np.where(boque(x, z) > .25, .8, .05), 20000)  # bosques grandes até o pé das montanhas
moita = np.concatenate([espalha(132, 190, 7.5, lambda x, z: livre(x, z, 1.5) * .22, 9000), espalha(190, 380, 18, lambda x, z: livre(x, z, 2) * .16, 9000)])
SOMBRAS = []
def planta(pts, esp, e0, e1, alto=1.0):
    k = rng.choice(len(ESP), len(pts), p=esp); s = rng.uniform(e0, e1, len(pts)); SOMBRAS.append((pts, s)); y = alt(pts[:, 0], pts[:, 1]); return [(f, pts[k == f], s[k == f], y[k == f], alto) for f in range(len(ESP))]
def poe_arvores(L, grupo='mundo', fatias=8):
    for f in range(len(ESP)):
        p = np.concatenate([q[1] for q in L if q[0] == f]); s = np.concatenate([q[2] for q in L if q[0] == f]); y = np.concatenate([q[3] for q in L if q[0] == f]); h = np.concatenate([np.full(len(q[1]), q[4]) for q in L if q[0] == f]); se = ((np.arctan2(p[:, 0], -p[:, 1]) % TAU) / TAU * fatias).astype(int) if len(p) else np.zeros(0, int)
        for w in range(fatias):
            m = se == w
            if not m.any(): continue
            e = s[m]; no(ESP[f], 15, grupo, inst(p[m, 0], y[m] - (.15 if f < 4 else 1.35) * e, p[m, 1], rng.uniform(0, TAU, m.sum()), e * rng.uniform(.9, 1.08, m.sum()), e * h[m]), CORES[f][rng.integers(0, len(CORES[f]), m.sum())])
perfil = [.28, .24, .1, .38, 0]; r = np.hypot(*mata.T); beira = r < 141; poe_arvores(planta(mata[beira], perfil, 2.15, 2.8) + planta(mata[~beira], perfil, 2.9, 3.9, 1.06) + planta(fora, perfil, 2.1, 3.4) + planta(moita, [0, 0, 0, 0, 1], 1.3, 2.1))

# ---------- objetos ----------
OB, ACESO = {}, {}  # ACESO: as janelas e lampiões de cada peça, à parte, para ficarem acesos à noite
COM_LUZ = {f'{v}{t}' for v in VILAS for t in range(3)} | {f'entrada_{v}' for v in VILAS} | {'mina', 'casa0', 'casa1', 'casa2', 'castelo0', 'castelo1'}
def parte(m, q):
    t = m['t'][q]; u, i = np.unique(t, return_inverse=True); return {k: (v[u] if v is not None and k != 't' else v) for k, v in m.items()} | {'t': i.reshape(-1, 3)}
for k, m in objetos_do_mapa.todos().items():
    if k in COM_LUZ:
        q = (m['c'][m['t'][:, 0], :3] == objetos_do_mapa.rgb(objetos_do_mapa.LUZ)).all(1)
        if q.any(): ACESO[k] = S.nova(parte(m, q)); m = parte(m, ~q)
    OB[k] = S.nova(m)
PLANTAS = ('trigo', 'couve', 'milho', 'lavanda', 'abobora')
def poe(nome, L, grupo='mundo', mat=19):
    if nome in PLANTAS and mat == 19: mat = 130
    if len(L) and nome in ACESO: Q = np.array(L, float); no(ACESO[nome], 4, grupo, inst(Q[:, 0], Q[:, 1], Q[:, 2], Q[:, 3], Q[:, 4]))
    if len(L): L = np.array(L, float); no(OB[nome], 28 if nome[:4] == 'mont' else 127 if nome[:4] in ('tufa', 'flor') else mat, grupo, inst(L[:, 0], L[:, 1], L[:, 2], L[:, 3], L[:, 4]))
coisas = {k: [] for k in OB}
for i, (x, z, q_) in enumerate(CLAR):
    def em(a, d, k, e=1.0, gi=None): px, pz = x + math.cos(a) * d, z + math.sin(a) * d; coisas[k].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU) if gi is None else gi, e))
    em(0, 0, ('ruina', 'acampamento', 'ruina', 'acampamento')[i % 4], 1.35)
    for j in range(3): em(rng.uniform(0, TAU), q_ * .78, ('toco', 'cogumelos', 'pedrona')[(i + j) % 3], rng.uniform(1.1, 1.7))
for q_, (x, z, a, m, n_) in enumerate(ROCA):  # cerca em volta com uma porteira, fileiras de plantas, espantalho e fardos do lado de fora
    ca, sa = math.cos(a), math.sin(a)
    def la(k, t, u, e=1.0, gi=0.0, dy=0.0): px, pz = x + ca * t - sa * u, z + sa * t + ca * u; coisas[k].append((px, float(alt(px, pz)) + dy, pz, gi - a, e))
    for s in (-1, 1):
        k_ = max(1, round(2 * (m + 1.8) / 5)); e_ = 2 * (m + 1.8) / k_ / 5
        for i in range(k_):
            if s < 0 or i != k_ // 2: la('cerca', -m - 1.8 + (i + .5) * 5 * e_, s * (n_ + 1.8), e_)
        k_ = max(1, round(2 * (n_ + 1.8) / 5)); e_ = 2 * (n_ + 1.8) / k_ / 5
        for i in range(k_): la('cerca', s * (m + 1.8), -n_ - 1.8 + (i + .5) * 5 * e_, e_, math.pi / 2)
    tipo = ('trigo', 'couve', 'milho', 'trigo', 'lavanda', 'abobora')[q_ % 6]; fil = int((n_ - .6) // 1.7)
    for f in range(-fil, fil + 1) if math.hypot(x, z) < 430 else ():  # as de longe são só pintadas no chão
        for t in np.arange(-m + 1.6, m - 1, 2.6):
            if abs(t) < 1.4 and f > 0: continue  # o corredor da porteira até o meio
            la(tipo, t + rng.uniform(-.12, .12), f * 1.7, rng.uniform(.92, 1.1), rng.choice([0, math.pi]))
    la('espantalho', 0, 0, 1.35, math.pi); la('feno', -m * .55, n_ + 4.4, 1.15, .3); la('feno', -m * .55 - 3.2, n_ + 4.9, 1.15, 1.1)
for px, pz in espalha(190, 430, 34, lambda x, z: livre(x, z, 6) * .5, 4000): coisas['pedrona'].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU), rng.uniform(.9, 2.2)))
C, w = CAM[0]; i = int(np.argmin(perto(C[:, 0], C[:, 1], RIOC))); d = C[i + 1] - C[i - 1]; coisas['ponte'].append((C[i][0], float(alt(*C[i])) - .1, C[i][1], math.atan2(d[0], d[1]), 1.15))
for k, (a, r) in NOVO.items(): px, pz = U(a + .035, 190); coisas['placa'].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU), 1.6))
k_ = rng.choice(5, len(confim), p=[.34, .3, .2, .12, .04])
for j, (px, pz) in enumerate(confim): coisas[('lp0', 'lp1', 'lc0', 'lc1', 'lc2')[k_[j]]].append((px, float(alt(px, pz)) - .3, pz, rng.uniform(0, TAU), rng.uniform(2.9, 4.5)))
for i, (a, r) in enumerate(ALDEIAS):  # as aldeias: casas em volta de um largo, com a porta para ele
    cx, cz = U(a, r); n_ = 7 + i % 3
    for j in range(n_):
        t = a + TAU * (j + .5) / n_; d = rng.uniform(17, 20) + (9 if j % 3 == 2 else 0); px, pz = cx + math.sin(t) * d, cz - math.cos(t) * d
        if float(estrada(np.array([px]), np.array([pz]))[0]) < 5: continue
        coisas['casa%d' % ((i + (j % 4 == 0)) % 3)].append((px, float(alt(px, pz)), pz, math.atan2(cx - px, cz - pz) + rng.uniform(-.2, .2), rng.uniform(.95, 1.25)))
    k = 'moinho' if i % 2 == 0 else 'vigia'; px, pz = U(a + 40 / r, r + 22); coisas[k].append((px, float(alt(px, pz)), pz, math.atan2(-px, -pz) + rng.uniform(-.4, .4), rng.uniform(1.15, 1.45))); coisas['barris'].append((cx + 5, float(alt(cx + 5, cz + 4)), cz + 4, i, 1.5))
for px, pz in espalha(455, 820, 85, lambda x, z: livre(x, z, 9) * .6, 2500): coisas['pedrona'].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU), rng.uniform(1.6, 3.4)))
# ---- o que enche o mapa ----
def bota(k, x, z, e=1.0, gi=None, dy=0.0): coisas[k].append((x, float(alt(x, z)) + dy, z, rng.uniform(0, TAU) if gi is None else gi, e))
for j, (x, z, l, h, g, i) in enumerate(SERRA): no(OB[f'mont{i}'], 28, inst=inst([x], [float(alt(x, z)) - 5], [z], [g], [l], [h]))
for x, z in espalha(136, 330, 5.2, lambda x, z: livre2(x, z) * np.clip(boque(x * 1.7, z * 1.7) + .25, .04, .8), 30000)[:2300]: bota('tufao', x, z, rng.uniform(1.0, 1.9))
for x, z in espalha(138, 340, 20, lambda x, z: livre2(x, z) * .8, 9000):
    f = 'flor%d' % rng.integers(0, 3)
    for _ in range(rng.integers(3, 6)):
        u, w = x + rng.normal(0, 2.6), z + rng.normal(0, 2.6)
        if livre2(np.array([u]), np.array([w]))[0]: bota(f, u, w, rng.uniform(1.0, 1.6))
for i, (x, z) in enumerate(espalha(505, 740, 205, lambda x, z: livre(x, z, 26) * 1.0, 5000)): bota('castelo%d' % (i % 2), x, z, rng.uniform(1.15, 1.5), math.atan2(-x, -z))
for x, z, raio in (LAGOS[0], LAGOS[2], LAGOS[1]): d = math.hypot(x, z); bota('farol', x * (1 + (raio + 7) / d), z * (1 + (raio + 7) / d), 1.5)
bota('ossada', *U(3.98, 300), 1.5); bota('ossada', *U(1.02, 505), 1.9)
# a terra sombria: mata morta, espinhos, cristais, acampamentos e o portal no pé da subida
def breu(X, Z, f=5): l, lo = frente(X, Z, *FS); d = np.hypot(X - FX, Z - FZ); return (d > 112) & (d < 172) & (estrada(X, Z) > f) & ~((np.abs(l) < 17) & (lo < 0)) & (np.hypot(X, Z) > 190)
def sorteia(passo, p, f=5): r = math.hypot(FX, FZ); return espalha(r - 172, r + 172, passo, lambda x, z: breu(x, z, f) * p, 60000)
for i, (x, z) in enumerate(sorteia(13, .8)): bota('morta%d' % (i % 2), x, z, rng.uniform(1.5, 2.5), dy=-.3)
for x, z in sorteia(19, .7): bota('espinho', x, z, rng.uniform(.9, 1.9), dy=-.4)
for x, z in sorteia(22, .7): bota('cristal', x, z, rng.uniform(.9, 1.7), dy=-.2)
for x, z in sorteia(40, 1, 10): bota('tenda', x, z, 1.25, math.atan2(-x, -z))
for d, e in ((158, 1.7), (72, 1.35)): x, z = U(FS[0], FS[1] - d); bota('portal', x, z, e, math.atan2(-x, -z))
for d in range(84, 152, 16):
    for s_ in (-1, 1): x, z = U(FS[0], FS[1] - d) + s_ * 10.5 * np.array([math.cos(FS[0]), math.sin(FS[0])]); bota('cristal', x, z, .8)
GALINHAS = []
# as vilas: casas novas em volta da rua, conforme o nível, e cerca no fim do terreno
for v_ in VILAS:
    l = LUG[v_]; a, r = NOVO[v_]; cx, cz = U(a, r); pos = portas(v_); pos = [pos[i] for i in np.argsort([(i * 5) % len(pos) for i in range(len(pos))])]; nivel = [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5]
    for nv in range(1, 6):
        pai = next(i for i, n in enumerate(N) if n['nome'] == f'vila_{v_}_{nv}')
        for tp in range(3):
            J = [(math.sin(t) * d / TAM, math.cos(t) * d / TAM, t + math.pi, e) for i, t in enumerate(pos) if nivel[min(i, 13)] == nv and i % 3 == tp for d, e in ((37 + 2.5 * (i % 2), 1.0 + .08 * (i % 3)),)]
            if J: J = np.array(J); [no(f_, m_, '', inst(J[:, 0], 0 * J[:, 0], J[:, 1], J[:, 2], J[:, 3]), pai=pai) for f_, m_ in ((OB[f'{v_}{tp}'], 19), (ACESO[f'{v_}{tp}'], 4))]
    for t in np.arange(0, TAU, 5.3 / 50):
        x, z = cx + math.sin(t) * 50 + math.sin(a) * 4, cz + math.cos(t) * 50 - math.cos(a) * 4
        if v_ == 'forja' and np.hypot(x - cx - MINA[0], z - cz - MINA[1]) < 11: continue  # ali o morro da mina fecha a cerca
        if float(estrada(np.array([x]), np.array([z]))[0]) > 2.5 and float(roca(np.array([x]), np.array([z]))[0]) > 2: bota('cerca', x, z, 1.05, t)
    def V_(k, esq, fr, e=1.0, olha=0.0): x, z = np.array([cx, cz]) + local(v_, esq, fr); bota(k, float(x), float(z), e, olha - a)  # olha 0 = virado para o castelo
    for i, t in enumerate(pos):  # no quintal de cada casa, uma coisa de quem mora ali
        u = np.array([math.sin(t), math.cos(t)]); w = np.array([u[1], -u[0]]); oq = (('lenha', 'varal', 'galinhas', 'barris'), ('barris', 'minerio0', 'lenha', 'carvao'), ('lenha', 'toras', 'barris', 'varal'))[VILAS.index(v_)][i % 4]
        x, z = np.array([cx, cz]) + u * (36 if oq != 'varal' else 44.5) + w * (8.2 if oq != 'varal' else 0)
        if (x - cx) * -math.sin(a) + (z - cz) * math.cos(a) > 21 or float(estrada(np.array([x]), np.array([z]))[0]) < 1.2 or v_ == 'forja' and np.hypot(x - cx - MINA[0], z - cz - MINA[1]) < 14: continue
        if oq == 'galinhas': GALINHAS.append((x, z))
        else: bota(oq, x, z, .8 if oq == 'varal' else 1.1, t + math.pi)
        for s_ in (-1, 1): bota('vaso', *(np.array([cx, cz]) + u * 31.8 + w * s_ * 2.6), 1.15)
    V_('entrada_' + v_, 0, 38, 1.0)
    if v_ == 'moinho':  # quem planta: pomar de macieiras, colmeias e horta
        for i in range(3):
            for j in range(3): V_('macieira', -12 - 6.6 * i, 32 + 6.2 * j - 1.5 * i, rng.uniform(1.25, 1.45), rng.uniform(0, 6)) if (i, j) != (2, 2) else None
        V_('escada_pomar', -11.7, 35.6, 1, math.pi); V_('cesto', -14.6, 35.2); V_('cesto', -20.5, 35.8); V_('cesto', -9.3, 37.6)
        for i in range(4): V_('colmeia', 10 + 3.1 * i, 42.5 - .9 * i, 1.1, .1 * i)
        for i in range(4):
            for j in range(4): V_(('couve', 'abobora', 'couve', 'lavanda')[i], 10.5 + 2.7 * j, 33 + 1.8 * i)
    elif v_ == 'forja':  # quem trabalha o metal: mina com trilho, minério, carvão e a oficina
        x, z = np.array([cx, cz]) + MINA; bota('mina', x, z, 1.0, -a); g = -a; VAGAO = [x, z, g]
        V_('minerio0', -14.6, -31.5, 1.15, .3); V_('minerio1', -12.2, -35, 1.15, -.2); V_('minerio0', -24, -32.5, 1.1, .5); V_('carvao', 15.2, 14.5, 1.0); V_('minerio1', 19.5, 12.5, 1.1, .3)
        V_('oficina', -15, 36, 1.15, .25); V_('minerio1', -9.2, 35, 1.0, .3); V_('barris', -21.5, 34, 1.1); V_('lenha', 13, 35, 1.1, .4); V_('lenha', 18, 33, 1.1, .2); V_('carvao', 15.5, 39, 1.05)
    else:  # quem treina o arco: raia com alvos e o canto da madeira
        for i in range(3): V_('alvo', -9.5 - 4.6 * i, 31.5 - .5 * i, 1.15)
        V_('arcos_suporte', -12, 43, 1.1, math.pi); V_('feno', -24, 33, 1.0, .4); V_('feno', -24.5, 36, 1.0, 1.2)
        V_('toras', 11, 36, 1.1, -.2); V_('lenha', 18.5, 35.5, 1.15, .2); V_('lenha', 18.9, 32.4, 1.15, .3); V_('lenha', 12, 41.5, 1.1, -.1)
    for t in np.arange(12) / 12 * TAU + .15: bota('flor%d' % (int(t * 7) % 3), cx + math.sin(t) * 32.5, cz + math.cos(t) * 32.5, 1.3)
    L = [(cx + math.sin(t) * 20, float(alt(cx, cz)), cz + math.cos(t) * 20, t, 1.25) for t in np.arange(6) / 6 * TAU + .5]; poe('lampiao', L); poe('lampiao_luz', L, mat=4)
for k, L in coisas.items(): poe(k, L)

# tira a chapa de chão que vinha colada em cada vila e reino: quem faz o chão agora é o mapa
def limpa(nome, cores, teto=.3):
    cs = {tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in cores}; fila = [next(i for i, n in enumerate(N) if n['nome'] == nome)]; tirou = 0
    while fila:
        i = fila.pop(); fila += [j for j, n in enumerate(N) if n['pai'] == i]; n = N[i]
        if n['forma'] < 0 or n['inst'] >= 0: continue
        m = S.malha(n['forma'])
        if m['c'] is None: continue
        f = m['t'][:, 0]; sai = np.array([tuple(c[:3]) in cs for c in m['c']])[m['t']].all(1) & (m['p'][m['t']][:, :, 1].max(1) < teto)
        if sai.any(): tirou += int(sai.sum()); n['forma'] = S.nova(escolhe(m, ~sai))
    print(nome, 'chapa fora:', tirou)
for v_, pr in (('moinho', ('#a37a45', '#d9b878')), ('forja', ('#5f5b72', '#8f8aa0')), ('arqueiros', ('#84653c', '#c4a56c'))): limpa(f'vila_{v_}_1', ('#4a8237', '#5c9438', '#37672f') + pr); limpa(f'vila_{v_}_0', ('#55604f', '#3d463e'))
def tira(nome, caixas):
    """Tira do modelo antigo as peças soltas cujo meio cai nestas caixas (x0, x1, z0, z1)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    pai = next(i for i, n in enumerate(N) if n['nome'] == nome); tirou = 0
    for n in N:
        if n['pai'] != pai or n['forma'] < 0 or n['inst'] >= 0: continue
        m = S.malha(n['forma']); w = np.unique(m['p'].round(2), axis=0, return_inverse=True)[1].ravel(); e = w[m['t']]; q = w.max() + 1; l = connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), shape=(q, q)), directed=False)[1][w]
        fora_ = np.zeros(len(w), bool)
        for c in np.unique(l):
            p = m['p'][l == c]; x, z = (p[:, 0].min() + p[:, 0].max()) / 2, (p[:, 2].min() + p[:, 2].max()) / 2
            if any(a <= x <= b and c_ <= z <= d for a, b, c_, d in caixas): fora_[l == c] = True
        sai = fora_[m['t']].all(1)
        if sai.any(): tirou += int(sai.sum()); n['forma'] = S.nova(escolhe(m, ~sai)) if not sai.all() else -1
    print(nome, 'peças soltas fora:', tirou)
for k_ in range(1, 6): tira(f'vila_forja_{k_}', ((2, 13.2, 11.2, 14.3), (14.1, 18, 1, 5.2), (-13.3, -5.9, 7.5, 13.8), (-17.8, -13.6, 2, 6.6), (12.3, 16.4, -14.6, -11.4)))
for v_ in REI: limpa(f'praca_{v_}_0', ('#4a8242',))

# modelos soltos que andam pelo mapa, e por onde eles andam (pontos x, y, z nos eixos do Unity)
for k in ('barco', 'ovelha', 'ovelha_preta', 'cervo', 'arqueiro', 'arco_do_arqueiro', 'enxada', 'obra', 'vagonete', 'galinha'): no(OB[k], 19, 'vivo', nome=k)
ROTAS2 = [dict(id='vagonete', p=[round(float(q), 3) for q in (VAGAO[0], alt(VAGAO[0], VAGAO[1]), VAGAO[1], VAGAO[2], -1.5, 11.4)])]
for x, z in GALINHAS: ROTAS2.append(dict(id='galinhas', p=[round(float(v), 2) for v in (x, alt(x, z), z, 0, 0, 0)]))
def rota(C): C = np.asarray(C); d = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; t = np.linspace(0, d[-1], max(2, int(d[-1] / 4))); x, z = np.interp(t, d, C[:, 0]), np.interp(t, d, C[:, 1]); return [round(float(v), 2) for p in zip(x, alt(x, z), z) for v in p]
idx = list(NOVO); A['rotas'] = [dict(id=k, p=rota(CAM[2 + idx.index(k)][0])) for k in idx if k != 'fortaleza'] + [dict(id='volta1', p=rota(CAM[0][0])), dict(id='volta2', p=rota(CAM[2 + len(idx) + 1][0]))]; A['rotas'] += [dict(id='lago', p=[round(float(x), 2), round(float(solo(x, z)) + .15, 2), round(float(z), 2), raio, 0, 0]) for x, z, raio in LAGOS[:3]]
A['rotas'] += ROTAS2
pasto = [p for p in espalha(185, 300, 62, lambda x, z: livre(x, z, 12) * 1.0, 6000)][:9]; A['rotas'] += [dict(id='pasto', p=[round(float(x), 2), round(float(alt(x, z)), 2), round(float(z), 2)]) for x, z in pasto]

# onde o povo trabalha: plantações perto do castelo e três consertos de estrada
A['rotas'] += [dict(id='roca', p=[round(float(v), 2) for v in (x, alt(x, z), z, a, m, n_)]) for x, z, a, m, n_ in sorted(ROCA, key=lambda q: math.hypot(q[0], q[1]))[:22]]
# longe dos cruzamentos, onde passam as carroças
for q_, i in ((0, .13), (0, .47), (0, .8), (8, .3), (8, .55)): C, w = CAM[q_]; longe = lambda j: min(np.hypot(*(CAM[k][0] - C[j]).T).min() for k in range(len(CAM)) if k != q_); j = int(len(C) * i); j = next((v for f in range(90) for v in (j + f, j - f) if 2 < v < len(C) - 3 and longe(v) > 15), j); d = C[j + 1] - C[j]; d /= np.hypot(*d); x, z = C[j] + np.array([d[1], -d[0]]) * (w + 1.6); A['rotas'].append(dict(id='conserto', p=[round(float(v), 2) for v in (x, alt(x, z), z, math.atan2(d[0], d[1]), 0, 0)]))

# torres da muralha: ocas, com a porta aberta no chão, a escada por dentro e um vão para cada lado do caminho de cima
TORRE = torre_do_muro.torre(); S.A['mats'].append({**S.A['mats'][83], 'linha': 1}); DENTRO = len(S.A['mats']) - 1; TORRE = [S.nova(m) for m in TORRE]; TORRES = {}
for nv_ in range(1, 6):
    pai = next(i for i, n in enumerate(N) if n['nome'] == f'castelo_{nv_}'); filhos = [n for n in N if n['pai'] == pai and n['forma'] >= 0 and n['inst'] < 0]; m0 = S.malha(filhos[0]['forma']); l = partes(m0); C = []
    for k in np.unique(l):
        w = m0['p'][np.unique(m0['t'][l == k])]
        if w[:, 1].min() < .1 and np.ptp(w[:, 0]) < 6 and w[:, 1].max() > 7: C.append(((w[:, 0].min() + w[:, 0].max()) / 2, (w[:, 2].min() + w[:, 2].max()) / 2))
    C.sort(key=lambda c: math.atan2(*c)); netos = [n for n in N if n['pai'] >= 0 and N[n['pai']]['pai'] == pai and n['forma'] >= 0]
    for n in filhos + netos:
        m = S.malha(n['forma']); m['p'] = m['p'].copy()
        for c in C:
            a = math.atan2(*c); l = partes(m); ce = m['p'][m['t']]; d = np.hypot(ce[:, :, 0] - c[0], ce[:, :, 2] - c[1]); fo = (ce[:, :, 0] - c[0]) * math.sin(a) + (ce[:, :, 2] - c[1]) * math.cos(a); sai = np.zeros(len(l), bool); q = np.bincount(l, d.max(1) > 4.3) == 0; q = q[l]  # q: peças só da torre
            if n['forma'] == filhos[0]['forma'] or n in filhos:
                for k in np.unique(l[q]):
                    e = l == k; y0, y1 = ce[e][:, :, 1].min(), ce[e][:, :, 1].max(); r1, f1 = d[e].max(), fo[e].max()
                    if (y0 < .1 and y1 > 7) or (y0 > 3.1 and y1 < 5.5 and f1 < 0 and r1 < 2.9) or r1 < 2.1 and y1 < 5.6 or (y0 > 4.3 and y1 < 5.6 and d[e].mean() < 2.0): sai |= e  # corpo, janela de dentro e o que ficava escondido
                    elif r1 < 3 and y1 < 4.2:  # tijolo atrás da porta
                        la = np.abs((ce[e][:, :, 0] - c[0]) * math.cos(a) - (ce[e][:, :, 2] - c[1]) * math.sin(a)).min()
                        if f1 < 0 and la < 1.75: sai |= e
            m['t'] = m['t'][~sai]; alto = (np.hypot(m['p'][:, 0] - c[0], m['p'][:, 2] - c[1]) < 4.3) & (m['p'][:, 1] > 5.65); m['p'][alto, 1] += torre_do_muro.SOBE
            if n in filhos[:2]: m, fora_ = torre_do_muro.corta(m, c, a, 2.08); m['t'] = m['t'][~fora_]
        n['forma'] = S.nova(escolhe(m, np.ones(len(m['t']), bool))) if len(m['t']) else -1
    TORRES[nv_] = [(c[0] * E, c[1] * E) for c in C]; J = np.array([(c[0], 0, c[1], math.atan2(*c) + math.pi, 1.0) for c in C])
    for f_, mt in zip(TORRE, (19, 19, 83, DENTRO, 4)): no(f_, mt, '', inst(*J.T), pai=pai)
    A['rotas'].append(dict(id=f'muro_{nv_}', p=[round(math.atan2(*c), 4) for c in C])); print('muro', nv_, len(C), 'torres')

# a casa do Aprendiz de Vela: casa nova no lugar da antiga (que fica encolhida 1,5 e de frente para -z) e as peças do cantinho de estudo
def na_casa(m): m = {k: (None if v is None else v.copy()) for k, v in m.items()}; m['p'] = (m['p'] * [-1, 1, -1] / CASA).astype('<f4'); m['n'][:, [0, 2]] *= -1; m['o'][:, [0, 2]] *= -1; return m
i = next(i for i, n in enumerate(N) if n['nome'] == 'casa_vela'); velhos = [n for n in N if n['pai'] == i]; cv = [na_casa(p.malha()) for p in casa_da_vela.casa()]; velhos[0].update(forma=S.nova(cv[0]), mat=19); velhos[1].update(forma=S.nova(cv[1]), mat=83); velhos[2].update(forma=S.nova(cv[2]), mat=4)
no(S.nova(casa_da_vela.fino(casa_da_vela.canto().malha())), 19, 'vivo', nome='canto_vela_moveis'); no(S.nova(casa_da_vela.fogos().malha()), 4, 'vivo', nome='canto_vela_fogos'); A['rotas'].append(dict(id='canto_velas', p=[round(float(v), 2) for c in casa_da_vela.CHAMAS for v in c]))
for k_, (m_, g_) in casa_da_vela.soltos().items():
    no(S.nova(m_), 4 if k_ == 'canto_chama' else 19, 'vivo', nome=k_); p_ = len(N) - 1
    if g_: no(S.nova(g_), 4, '', pai=p_)
m = S.malha(N[next(i for i, n in enumerate(N) if n['nome'] == 'fam_vela') + 5]['forma']); l = partes(m); ce = m['p'][m['t']]; fica = ~np.isin(l, [k for k in np.unique(l) if ce[l == k][:, :, 1].max() > .07 and ce[l == k][:, :, 2].max() < -.2 or ce[l == k][:, :, 2].min() < -.42]); m = escolhe(m, fica); print('braço livre', len(m['t']))  # os braços sem a vela e sem o livro
no(S.nova(m), 87, 'vivo', nome='canto_braco_d'); m = {k: (None if v is None else v.copy()) for k, v in m.items()}; m['p'][:, 0] *= -1; m['n'][:, 0] *= -1; m['o'][:, 0] *= -1; m['t'] = m['t'][:, ::-1]; no(S.nova(m), 87, 'vivo', nome='canto_braco')
A['chamines'] = [h for h in A['chamines'] if h['id'] != 'vela']

def longe_das_estradas(x, z, muro):
    d = np.abs(np.hypot(x, z) - muro - 11) - 2.2; d = np.minimum(d, np.where(z < 0, np.abs(x) - 3.6, 99.0))
    for a, w in [(v[0], 2.7) for v in NOVO.values()] + [(AZ, 10)]: d = np.minimum(d, np.where((np.hypot(x, z) > muro + 9) & (x * math.sin(a) - z * math.cos(a) > 0), np.abs(x * math.cos(a) + z * math.sin(a)) - w, 99.0))
    return d > .6

LUZ_C, LUZ_F, ROXA, SOM_C, SOM_F = [], [], [], [], []  # postes do castelo e de fora (x, y, z, alcance), luz roxa, e sombras no chão (x, z, raio)
# postes ao longo das estradas das vilas e dos reinos, e nas aldeias
POSTES = []
for k in NOVO:
    if k == 'fortaleza': continue
    C = CAM[2 + idx.index(k)][0]; w = CAM[2 + idx.index(k)][1]; d = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; r_ = np.hypot(*C.T); lado = 1
    for m in np.arange(d[np.argmax(r_ > 138)], d[np.argmax(r_ > NOVO[k][1] - 44)] if (r_ > NOVO[k][1] - 44).any() else d[-1], 23):
        i = min(np.searchsorted(d, m), len(C) - 2); t_ = C[i + 1] - C[i]; t_ /= np.hypot(*t_); x, z = C[i] + np.array([-t_[1], t_[0]]) * lado * (w + 1.5); lado = -lado
        if float(agua(np.array([x]), np.array([z]))[0]) > 1: POSTES.append((x, z, 1.55))
for a, r in ALDEIAS:
    for t_ in (.8, 2.4, 3.9, 5.5): x, z = U(a, r) + 10.5 * np.array([math.sin(t_), math.cos(t_)]); POSTES.append((x, z, 1.6))
L = [(x, float(alt(x, z)), z, 0, e) for x, z, e in POSTES]; poe('lampiao', L); poe('lampiao_luz', L, mat=4); LUZ_F += [(x, y + 3.8 * e, z, 15) for x, y, z, _, e in L]
for v_ in VILAS: LUZ_F += [(U(*NOVO[v_])[0] + math.sin(t) * 30.5, LUG[v_]['y'] + 2.5, U(*NOVO[v_])[1] + math.cos(t) * 30.5, 9) for t in portas(v_)] + [(*[float(q) for q in (U(*NOVO[v_])[0] + local(v_, e_, 38)[0], LUG[v_]['y'] + 4, U(*NOVO[v_])[1] + local(v_, e_, 38)[1])], 11) for e_ in (-3, 3)]
for v_ in VILAS: LUZ_F += [(U(*NOVO[v_])[0] + math.sin(t) * 20, LUG[v_]['y'] + 4.7, U(*NOVO[v_])[1] + math.cos(t) * 20, 17) for t in np.arange(6) / 6 * TAU + .5]
ROXA += [(x, z, 11 * e) for k in ('cristal', 'portal', 'tenda') for x, y, z, _, e in coisas[k]]
TAMS = dict(pedrona=2.6, castelo0=15, castelo1=15, farol=5, tenda=4, portal=0, espinho=2.6, moinho=5, vigia=5, ponte=0, feno=1.1, toco=1.2, lp0=1.7, lp1=1.7, lc0=1.8, lc1=1.8, lc2=1.8, casa0=5.4, casa1=5, casa2=5.4, acampamento=4.5, ruina=4)
SOM_F += [(x, z, TAMS[k] * e * 1.25) for k, L in coisas.items() if k in TAMS and TAMS[k] for x, y, z, _, e in L] + [(x, z, 1.9 * s * 1.3) for pts, s in SOMBRAS for (x, z), s in zip(pts, s)]

# dentro do castelo, conforme o tamanho da muralha
p5 = espalha(40, MUROS[4], 6.5, lambda x, z: ((ruas(x, z) > 2.2) & (lotes(x, z) > 2.4) & (np.hypot(x, z) < MUROS[4] - 8)).astype(float), 5000)[:64]; e5 = [(f, a_, s_, y_ * 0, h_) for f, a_, s_, y_, h_ in planta(p5, [.3, .2, .2, .1, .2], .95, 1.4)]
SOM_C += [(x, z, 1.9 * s * 1.25) for f, a_, s_, _, _ in e5 for (x, z), s in zip(a_, s_)] + [(*U(a, r), 5.4 if r < 40 else 6.2) for k, (a, r) in LOTE.items() if k not in ('lago', 'jardim')]
for nivel, muro in enumerate(MUROS, 1):
    g = f'grama_{nivel}'; D = {k: [] for k in OB}; cabe = lambda r: r < muro - 5
    def na_torre(x, z):  # dentro da torre da muralha ou na frente da porta dela
        o = np.zeros(np.shape(x), bool)
        for cx, cz in TORRES[nivel]: o |= (np.hypot(x - cx, z - cz) < 4.9) | (reta(x, z, np.array([cx, cz]), np.array([cx, cz]) * (1 - 9 / math.hypot(cx, cz))) < 2.3)
        return o
    def por(k, a, r, gi=0.0, e=1.0):
        if cabe(r): x, z = U(a, r); D[k].append((x, 0, z, math.pi - a + gi, e))
    for s in (-1, 1):
        for r in (16.5, 27, 38, 50, 60): por('lampiao', s * 5.0 / r, r)
        for r in (30, 41.5, 55): por('canteiro', s * 5.6 / r, r, e=1.1)
        por('estandarte', s * 5.4 / 34.5, 34.5, math.pi / 2, 1.25); por('estandarte', s * 5.4 / 64, 64, math.pi / 2, 1.25)
    for a in (.857, 1.999, 3.142, 4.284, 5.426):
        por('lampiao', a + .1, 25.2); por('banco', a - .125, 25.0, math.pi)
        for s in (-1, 1): por('lampiao', a + s * .3, 48.6); (por('sebe', a + s * .09, 30.5, math.pi / 2, 1.1), por('sebe', a + s * .075, 36.5, math.pi / 2, 1.1)) if (a, s) != (1.999, -1) else None
    por('barraca0', .33, 50.5, math.pi, 1.35); por('barraca1', .2, 51.5, math.pi, 1.35); por('barraca1', -.2, 51.5, math.pi, 1.35); por('barris', -.33, 50.5, 0, 1.3)
    por('barris', .30, 27.5, .4, 1.1); por('barris', 4.3, 38.5, 1, 1.1); por('feno', 2.1, 39, .5, 1); por('barris', 2.15, 50.5, .3, 1.3); por('canteiro', 3.14, 52, 0, 1.6); por('feno', 5.1, 51, .7, 1.2)
    # mais vida pelas ruas: fonte, estátuas, arcos de flores, mesas, carrinhos, vasos e bandeirinhas
    por('fonte', 4.855, 27.4, 0, .95); 
    for a in (.3, 2.57, 3.71, 5.98): por('estatua', a, 27.6, math.pi, 1.05)
    for a in (.857, 1.999, 3.142, 4.284, 5.426): por('arco', a, 41.2, 0, .62); por('vaso', a + .11, 23.9, 0, 1.15); por('vaso', a - .16, 23.9, 0, 1.15)
    for a in (.5, 1.2, 2.66, 3.62, 4.95): por('mesa', a, 49.6, a * 3, 1.15); por('vaso', a + .05, 48.3, 0, 1.3); por('vaso', a - .05, 48.3, 0, 1.3)
    por('carrinho', .62, 24.6, .6, 1.05); por('carrinho', 2.86, 24.4, -.5, 1.05); por('carrinho', 5.0, 49.2, .3, 1.2); por('carrinho', 1.9, 49.4, 2.6, 1.2)
    for r in (19.5, 31, 43.5, 57): por('varal', 0, r, 0, 1.0 + .06 * (r > 30)) if r < muro - 9 else None
    for a in (.9, 2.3, 3.9, 5.5): por('lampiao', a, 17.2)
    for a in (.42, .76, 1.46, 1.78, 2.55, 3.7, 4.6, 5.0, 5.75): por('lampiao', a, 42.6)
    for a in (.6, 1.36, 2.1, 2.9, 3.45, 4.22, 5.1, 5.84): por('lampiao', a, 62.5, 0, 1.15)
    for k, L in D.items(): poe(k, L, g)
    LUZ_C += [(x * (1 - 5.5 / math.hypot(x, z)), 3, z * (1 - 5.5 / math.hypot(x, z)), 6) for x, z in TORRES[nivel]] if nivel == 5 else []
    if nivel == 5: LUZ_C += [(x, 3.8 * e, z, 8.6) for x, y, z, _, e in D['lampiao']]; SOM_C += [(x, z, {'fonte': 3.2, 'estatua': 1.9, 'barraca0': 2.9, 'barraca1': 2.9, 'carrinho': 1.7, 'mesa': 1.9, 'canteiro': 1.9, 'sebe': 1.8, 'barris': 1.6, 'vaso': .8, 'banco': 1.4, 'feno': 1.5}[k] * e) for k, L in D.items() if k in ('fonte', 'estatua', 'barraca0', 'barraca1', 'carrinho', 'mesa', 'canteiro', 'sebe', 'barris', 'vaso', 'banco', 'feno') for x, y, z, _, e in L]
    poe('lampiao_luz', D['lampiao'], g, 4)
    cabem = [(f, a_[m], s_[m], y_[m], h_) for f, a_, s_, y_, h_ in e5 for m in (np.array([math.hypot(x, z) < muro - 8 and min(math.hypot(x - cx * .88, z - cz * .88) for cx, cz in TORRES[nivel]) > 6.5 and all(math.hypot(x - v[0], z - v[2]) > 3.2 for L in D.values() for v in L) for x, z in a_], bool),)] if muro > 50 else []
    if sum(len(q[1]) for q in cabem): poe_arvores(cabem, g, 1)
    # grama: cheia dentro da muralha, em tufos no campo de batalha
    q_ = np.concatenate([espalha(13.5, 80, .62, lambda x, z: ((ruas(x, z) > .5) & (lotes(x, z) > .4) & (np.hypot(x, z) < muro - 2.5)) * np.clip(.5 + .8 * boque(x * 3, z * 3), .12, 1), 46000), espalha(muro + 4, 130, 1.0, lambda x, z: longe_das_estradas(x, z, muro) * np.clip(.8 * boque(x * 2, z * 2) - .1, .02, 1), 30000)])
    q_ = q_[~na_torre(q_[:, 0], q_[:, 1])]; tipo = rng.choice(3, len(q_), p=[.895, .055, .05])
    for t in range(3):
        m = tipo == t; i = (nivel - 1) * 3 + t; e = ((.9, 1.4), (.8, 1.3), (1.15, 1.65))[t]; G = np.c_[q_[m], rng.random(m.sum()), rng.uniform(*e, m.sum())]; N[i]['inst'] = S.junta(G.astype('<f4')); N[i]['ninst'] = len(G)

# ---------- o caminho do gigante (71 distâncias de 6 em 6 m, a partir de 60, por 7 lados) ----------
gb = bytearray((RES / 'gigante.bytes').read_bytes()); nf = struct.unpack('<i', gb[4:8])[0]; assert nf == 497
rs = 60 + np.arange(71) * 6.0; of = np.arange(-45, 46, 15.0); ch = np.array([[float(alt(math.sin(AZ) * r + math.cos(AZ) * o, -(math.cos(AZ) * r - math.sin(AZ) * o))) for o in of] for r in rs]); gb[8:8 + 497 * 4] = ch.astype('<f4').tobytes(); (RES / 'gigante.bytes').write_bytes(gb)

# ---------- luz dos postes e sombras desenhadas: R luz quente, G luz roxa, B sombra (255 = nenhuma) ----------
def mancha(M, lado, x, z, raio, forca, modo):
    n = len(M); px = 2 * lado / n; i, j = (x + lado) / px, (z + lado) / px; q = raio / px + 1; a0, a1, b0, b1 = int(max(0, j - q)), int(min(n, j + q + 2)), int(max(0, i - q)), int(min(n, i + q + 2))
    if a1 <= a0 or b1 <= b0: return
    zz, xx = np.mgrid[a0:a1, b0:b1]; d = np.hypot((xx + .5) * px - lado - x, (zz + .5) * px - lado - z) / raio; f = np.clip(1 - d, 0, 1)
    if modo == 'luz': M[a0:a1, b0:b1] = 1 - (1 - M[a0:a1, b0:b1]) * (1 - forca * f ** 1.5)
    else: M[a0:a1, b0:b1] = np.maximum(M[a0:a1, b0:b1], forca * suave(d, 1, .45))
for nome, lado, n_, luz, roxa, som in (('luz', 80.0, 640, LUZ_C, [], SOM_C), ('luzfora', 1000.0, 2048, LUZ_F, ROXA, SOM_F)):
    A_, B_, C_ = (np.zeros((n_, n_), 'f4') for _ in range(3))
    for x, y, z, r in luz: mancha(A_, lado, x, z, r, .95, 'luz')
    for x, z, r in roxa: mancha(B_, lado, x, z, r, .8, 'luz')
    for x, z, r in som: mancha(C_, lado, x, z, r, 1, 'som')
    Image.fromarray(np.dstack([A_ * 255, B_ * 255, 255 - C_ * 255]).astype('u1')[::-1]).save(RES / f'Mapa/{nome}.png', optimize=True)
A['postes'] = [round(float(v), 2) for L in (LUZ_C, LUZ_F) for p in L for v in p]

# limpa o que não é mais usado e grava
vel = [i for i, n in enumerate(N) if n['grupo'] == 'velho']
for i in vel: N[i].update(forma=-1, mat=-1, inst=-1, ninst=0, icor=-1)
S.grava(RES / 'cena.bytes'); print('árvores', len(mata), len(fora), 'moitas', len(moita), '| terreno', len(P), '| cena', len(S.B) // 1024, 'KB')
