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
import objetos_do_mapa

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
        d = a - a0; dx, dz = h['x'] - x0, h['z'] - z0; h['x'] = c['x'] + CASA * (dx * math.cos(d) - dz * math.sin(d)); h['z'] = c['z'] + CASA * (dz * math.cos(d) + dx * math.sin(d)); h['y'] *= CASA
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
    return d - folga
def torto(X, Z): return .28 * np.sin(X * .8 + Z * .3) + .22 * np.sin(Z * 1.1 - X * .4)
cod = lambda d: np.clip(127.5 - d * 16, 0, 255).astype('u1')
(RES / 'Mapa').mkdir(exist_ok=True); Image.fromarray(np.dstack([cod(ruas(X, Z) + torto(X, Z) * .35), cod(lotes(X, Z) + torto(X, Z)), np.zeros_like(X, 'u1')])[::-1]).save(RES / 'Mapa/castelo.png', optimize=True)

# ---------- o mundo de fora ----------
NOVO = {'moinho': (1.35, 262), 'forja': (2.75, 262), 'arqueiros': (5.05, 262), 'rubro': (.70, 322), 'azul': (2.05, 322), 'elfica': (4.45, 322), 'fortaleza': (5.66, 372)}; TAM = 1.5
ondas = [(rng.uniform(0, TAU), TAU / rng.uniform(60, 190), rng.uniform(0, TAU)) for _ in range(9)]
# aldeias mais longe, entre as vilas e os reinos e depois deles: cada uma com casas, moinho ou torre de vigia, plantações e estrada
ALDEIAS = [(.28, 452), (1.02, 440), (1.68, 470), (2.42, 448), (2.92, 520), (4.12, 462), (4.80, 446), (5.34, 470), (6.02, 462), (.52, 640), (1.34, 655), (2.18, 660), (3.30, 655), (4.42, 660), (5.05, 640), (5.95, 668)]
def solo(X, Z):
    """Altura do chão: plano perto do castelo, subindo devagar até as montanhas, com ondulações leves."""
    R = np.hypot(X, Z); h = (.072 * np.maximum(np.minimum(R, 430) - 165, 0) + .045 * np.maximum(R - 430, 0)) * suave(R, 150, 230); w = sum(np.sin((X * math.cos(a) + Z * math.sin(a)) * f + p) for a, f, p in ondas) / 3; return h + w * (1.1 * suave(R, 160, 260) + 2.2 * suave(R, 300, 460)) + 5 * suave(R, 470, 700) * np.sin(X * .011 + 1) * np.sin(Z * .013 + 2) + 34 * suave(R, 800, 985)
PAD = []
for k, (a, r) in NOVO.items():
    for dr, raio in ((8, 30),) if k in ('moinho', 'forja', 'arqueiros') else ((0, 30), (55, 62)) if k != 'fortaleza' else ((0, 52),): p = U(a, r + dr); PAD.append((p[0], p[1], float(solo(*U(a, r))) + 1, raio))
for a, r in ALDEIAS: p = U(a, r); PAD.append((p[0], p[1], float(solo(*p)) + .6, 34))
LAGOS = [(*U(.76, 520), 34), (*U(2.0, 560), 30), (*U(4.62, 555), 36), (*U(5.66, 560), 26), (*U(1.52, 560), 20), (*U(3.17, 292), 24), (*U(3.05, 160), 15), (*U(.28, 158), 13), (*U(5.15, 205), 15)]
RIO = [U(3.17, 292), U(3.13, 262), U(3.02, 236), U(3.08, 210), U(3.0, 188), U(3.05, 160)]
def alt(X, Z):
    h = solo(X, Z)
    for x, z, y, raio in PAD: k = suave(np.hypot(X - x, Z - z), raio + 34, raio); h = h + (y - h) * k
    for x, z, raio in LAGOS: k = suave(np.hypot(X - x, Z - z), raio + 14, raio + 1); h = h + (float(solo(x, z)) - h) * k
    return h
ESTR = []  # estradas (pontos, meia largura)
ESTR.append(([U(a, 196 + 5 * math.sin(a * 3 + 1)) for a in np.linspace(0, TAU, 121)], 3.0)); ESTR.append(([U(0, 60), U(0, 130), U(.02, 196)], 3.6))
for k, (a, r) in NOVO.items(): s = rng.choice([-1, 1]) * .045; v = k in ('moinho', 'forja', 'arqueiros'); ESTR.append(([U(a, 44 if v else 128), U(a, 140), U(a + s * .5, 168), U(a - s * .6, 205), U(a + s * .5, 235), U(a, r - (10 if v else 16))], 2.7 if v else 3.0))
ESTR.append(([U(AZ, r) for r in (128, 180, 240, 300, 360, 420)], 10.0))  # a trilha do gigante
ESTR.append(([U(a, 428 + 14 * math.sin(a * 5 + 1) + 8 * math.sin(a * 3)) for a in np.linspace(0, TAU, 181)], 3.0))  # a segunda volta, que junta as aldeias
for k, (a, r) in NOVO.items():
    if k in ('moinho', 'forja', 'arqueiros'): ESTR.append(([U(a + .07, r + 2), U(a + .09, r + 50), U(a + .02, r + 110), U(a + .03, 430)], 2.6))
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
CAM = [(curva(L), w) for L, w in ESTR]; RIOC = curva(RIO, 14)
def perto(X, Z, C):
    from scipy.spatial import cKDTree
    f = np.concatenate([np.linspace(C[i], C[i + 1], max(2, int(np.hypot(*(C[i + 1] - C[i])) / .8))) for i in range(len(C) - 1)]); q = cKDTree(f).query(np.c_[np.ravel(X), np.ravel(Z)], distance_upper_bound=40, workers=-1)[0]; return np.minimum(q, 40).reshape(np.shape(X))
def estrada(X, Z): return np.minimum.reduce([perto(X, Z, C) - w for C, w in CAM])
def agua(X, Z): return np.minimum.reduce([perto(X, Z, RIOC) - 4.2] + [np.hypot(X - x, Z - z) - r * (1 + .09 * np.sin(3 * np.arctan2(Z - z, X - x) + x)) for x, z, r in LAGOS])
def gig(X, Z): a = np.arctan2(X, -Z) - AZ; R = np.hypot(X, Z); return np.where(np.cos(a) > 0, np.minimum(np.abs(np.sin(a) * R) - 32, np.min([np.hypot(np.abs(np.sin(a) * R) - 40, np.cos(a) * R - r) - 11 for r in (158, 218, 278)], axis=0)), 99.0) + 99 * (R < 108)  # o corredor do gigante
ROCA = []  # plantações: centro, giro, meias medidas
for k in ('moinho', 'forja', 'arqueiros'):
    a, r = NOVO[k]
    for da, dr in ((-.2, -14), (.2, -18), (-.23, 30), (.23, 26), (.13, 62), (-.12, 66)): ROCA.append((*U(a + da, r + dr), a + rng.uniform(-.2, .2), rng.uniform(13, 19), rng.uniform(10, 14)))
for a, r in ALDEIAS:
    for da, dr in ((-58, -6), (58, 4), (-44, 46), (40, 52)):
        if rng.random() < .8: ROCA.append((*U(a + da / r, r + dr), a + rng.uniform(-.25, .25), rng.uniform(14, 21), rng.uniform(11, 16)))
def roca(X, Z):
    d = np.full(np.shape(X), 99.0)
    for x, z, a, m, n in ROCA:  # só faz a conta perto de cada uma
        k = (np.abs(X - x) < 48) & (np.abs(Z - z) < 48); u, v = X[k] - x, Z[k] - z; d[k] = np.minimum(d[k], np.maximum(np.abs(u * math.cos(a) + v * math.sin(a)) - m, np.abs(-u * math.sin(a) + v * math.cos(a)) - n))
    return d
CLAR = [(*U(a, r), q) for a, r, q in ((.38, 152, 16), (1.02, 158, 17), (1.72, 156, 18), (2.4, 158, 16), (4.1, 157, 17), (4.78, 154, 16), (5.35, 160, 17), (6.0, 156, 15))]  # clareiras no meio da mata
def claro(X, Z): return np.minimum.reduce([np.hypot(X - x, Z - z) - q for x, z, q in CLAR])
LF, PF = 1000.0, 2048; g = (np.arange(PF) + .5) / PF * 2 * LF - LF; X, Z = np.meshgrid(g, g); ro = roca(X, Z); listra = np.zeros_like(X)
for x, z, a, m, n in ROCA: k = (np.abs(X - x) < 34) & (np.abs(Z - z) < 34); u = -(X[k] - x) * math.sin(a) + (Z[k] - z) * math.cos(a); dentro = (np.abs((X[k] - x) * math.cos(a) + (Z[k] - z) * math.sin(a)) < m + 3) & (np.abs(u) < n + 3); listra[k] = np.where(dentro, (.5 + .5 * np.sin(u * TAU / 3.4)) * 100, listra[k])
cf = lambda d: np.clip(127.5 - d * 12, 0, 255)
Image.fromarray(np.dstack([cf(estrada(X, Z) + torto(X, Z) * .8), cf(agua(X, Z)), np.where(ro < 0, 130 + listra, np.clip(110 - np.maximum(ro, 0) * 30, 0, 110))]).astype('u1')[::-1]).save(RES / 'Mapa/fora.png')

# terreno
aneis = np.r_[np.arange(122, 250, 6.0), np.arange(250, 420, 8.5), np.arange(420, FIM + 1, 16)]; na = 240; P = []; T = []
for i, r in enumerate(aneis): a = (np.arange(na) + .5 * (i % 2)) * TAU / na; P.append(np.c_[np.sin(a) * r, np.zeros(na), -np.cos(a) * r])
P = np.concatenate(P); P[:, 1] = alt(P[:, 0], P[:, 2]) - .12 * (np.hypot(P[:, 0], P[:, 2]) < 130)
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
for l in A['lugares']: a, r = NOVO[l['id']]; x, z = U(a, r); l.update(a=a, x=x, y=float(alt(x, z)), z=-z, s=TAM)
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

# cachoeira: o morro dela vai para o fim do vale, com o lago embaixo
a0, r0, a1, r1 = math.pi, 146.7, 3.17, 312; d = a1 - a0; KQ = 1.45; y1 = float(alt(*U(a1, 290))); p0 = np.array([-10, 18.83, r0]); c, s = math.cos(d), math.sin(d); p1 = U(a1, r1)
def quedas(p): v = (np.asarray(p, float) - p0) * KQ; return np.stack([p1[0] + v[..., 0] * c - v[..., 2] * s, y1 + v[..., 1], p1[1] + v[..., 2] * c + v[..., 0] * s], -1)
o = quedas([0, 0, 0]); N[123].update(p=[float(v) for v in o], q=[0, round(math.sin(-d / 2), 6), 0, round(math.cos(-d / 2), 6)], s=[KQ] * 3); e = np.array(A['espuma']).reshape(-1, 5); e[:, :3] = quedas(e[:, :3]); e[:, 3] *= KQ; A['espuma'] = [round(float(v), 3) for v in e.ravel()]

# montanhas
for i in (128, 129, 130):
    n = N[i]; I = S.f32(n['inst'], n['ninst'] * 12).reshape(-1, 3, 4); r = np.hypot(I[:, 0, 3], I[:, 2, 3]); f = (r - 300) / 64 * 75 + 855; f /= r; I[:, 0, 3] *= f; I[:, 2, 3] *= f; I[:, :, :3] *= 1.95; I[:, 1, 3] = alt(I[:, 0, 3], I[:, 2, 3]) - 6; ok = np.abs(W(np.arctan2(I[:, 0, 3], -I[:, 2, 3]) - AZ)) > .07; I = I[ok]
    if n['icor'] >= 0: n['icor'] = S.junta(S.f32(n['icor'], n['ninst'] * 3).reshape(-1, 3)[ok].astype('<f4'))
    n['ninst'] = len(I); n['inst'] = S.junta(I.reshape(-1, 12).astype('<f4'))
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
def livre(X, Z, f=3.5): return (estrada(X, Z) > f) & (agua(X, Z) > f - 1) & (roca(X, Z) > f - 1) & (gig(X, Z) > 1) & np.logical_and.reduce([np.hypot(X - x, Z - z) > r + 6 for x, z, _, r in PAD])
def boque(X, Z): return sum(np.sin((X * math.cos(a) + Z * math.sin(a)) * f * 2.1 + p) for a, f, p in ondas) / 3
mata = espalha(134, 178, 6.9, lambda x, z: livre(x, z, 4.5) * (claro(x, z) > 0) * (1 - .85 * suave(np.hypot(x, z), 158, 178)))
fora = espalha(182, 470, 8.6, lambda x, z: livre(x, z, 8) * np.where(boque(x, z) > .78, .45, .01) * (1 - .5 * suave(np.hypot(x, z), 380, 470)))
confim = espalha(470, 850, 13, lambda x, z: livre(x, z, 8) * np.where(boque(x, z) > .62, .75, .02), 16000)  # bosques grandes até o pé das montanhas
moita = np.concatenate([espalha(132, 190, 7.5, lambda x, z: livre(x, z, 1.5) * .22, 9000), espalha(190, 380, 18, lambda x, z: livre(x, z, 2) * .16, 9000)])
def planta(pts, esp, e0, e1, alto=1.0):
    k = rng.choice(len(ESP), len(pts), p=esp); s = rng.uniform(e0, e1, len(pts)); y = alt(pts[:, 0], pts[:, 1]); return [(f, pts[k == f], s[k == f], y[k == f], alto) for f in range(len(ESP))]
def poe_arvores(L, grupo='mundo', fatias=8):
    for f in range(len(ESP)):
        p = np.concatenate([q[1] for q in L if q[0] == f]); s = np.concatenate([q[2] for q in L if q[0] == f]); y = np.concatenate([q[3] for q in L if q[0] == f]); h = np.concatenate([np.full(len(q[1]), q[4]) for q in L if q[0] == f]); se = ((np.arctan2(p[:, 0], -p[:, 1]) % TAU) / TAU * fatias).astype(int) if len(p) else np.zeros(0, int)
        for w in range(fatias):
            m = se == w
            if not m.any(): continue
            e = s[m]; no(ESP[f], 15, grupo, inst(p[m, 0], y[m] - (.15 if f < 4 else 1.35) * e, p[m, 1], rng.uniform(0, TAU, m.sum()), e * rng.uniform(.9, 1.08, m.sum()), e * h[m]), CORES[f][rng.integers(0, len(CORES[f]), m.sum())])
perfil = [.28, .24, .1, .38, 0]; r = np.hypot(*mata.T); beira = r < 141; poe_arvores(planta(mata[beira], perfil, 1.45, 1.95) + planta(mata[~beira], perfil, 2.0, 2.75, 1.06) + planta(fora, perfil, 1.3, 2.15) + planta(moita, [0, 0, 0, 0, 1], .9, 1.5))

# ---------- objetos ----------
OB = {k: S.nova(m) for k, m in objetos_do_mapa.todos().items()}
def poe(nome, L, grupo='mundo', mat=19):
    if len(L): L = np.array(L, float); no(OB[nome], mat, grupo, inst(L[:, 0], L[:, 1], L[:, 2], L[:, 3], L[:, 4]))
coisas = {k: [] for k in OB}
for i, (x, z, q_) in enumerate(CLAR):
    def em(a, d, k, e=1.0, gi=None): px, pz = x + math.cos(a) * d, z + math.sin(a) * d; coisas[k].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU) if gi is None else gi, e))
    em(0, 0, ('ruina', 'acampamento', 'ruina', 'acampamento')[i % 4], 1.35)
    for j in range(3): em(rng.uniform(0, TAU), q_ * .78, ('toco', 'cogumelos', 'pedrona')[(i + j) % 3], rng.uniform(1.1, 1.7))
for x, z, a, m, n_ in ROCA:
    for s in (-1, 1):
        for t in np.arange(-m + 2.5, m, 5): px, pz = x + math.cos(a) * t - math.sin(a) * s * (n_ + 1.6), z + math.sin(a) * t + math.cos(a) * s * (n_ + 1.6); coisas['cerca'].append((px, float(alt(px, pz)), pz, -a, 1))
    for _ in range(2): t, u = rng.uniform(-m, m) * .8, rng.uniform(-n_, n_) * .8; px, pz = x + math.cos(a) * t - math.sin(a) * u, z + math.sin(a) * t + math.cos(a) * u; coisas['feno'].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU), 1.3))
for px, pz in espalha(190, 430, 34, lambda x, z: livre(x, z, 6) * .5, 4000): coisas['pedrona'].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU), rng.uniform(.9, 2.2)))
C, w = CAM[0]; i = int(np.argmin(perto(C[:, 0], C[:, 1], RIOC))); d = C[i + 1] - C[i - 1]; coisas['ponte'].append((C[i][0], float(alt(*C[i])) - .1, C[i][1], math.atan2(d[0], d[1]), 1.15))
for k, (a, r) in NOVO.items(): px, pz = U(a + .035, 190); coisas['placa'].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU), 1.6))
k_ = rng.choice(5, len(confim), p=[.34, .3, .2, .12, .04])
for j, (px, pz) in enumerate(confim): coisas[('lp0', 'lp1', 'lc0', 'lc1', 'lc2')[k_[j]]].append((px, float(alt(px, pz)) - .3, pz, rng.uniform(0, TAU), rng.uniform(1.9, 3.1)))
for i, (a, r) in enumerate(ALDEIAS):  # as aldeias: casas em volta de um largo, com a porta para ele
    cx, cz = U(a, r); n_ = 7 + i % 3
    for j in range(n_):
        t = a + TAU * (j + .5) / n_; d = rng.uniform(17, 20) + (9 if j % 3 == 2 else 0); px, pz = cx + math.sin(t) * d, cz - math.cos(t) * d
        if float(estrada(np.array([px]), np.array([pz]))[0]) < 5: continue
        coisas['casa%d' % ((i + (j % 4 == 0)) % 3)].append((px, float(alt(px, pz)), pz, math.atan2(cx - px, cz - pz) + rng.uniform(-.2, .2), rng.uniform(.95, 1.25)))
    k = 'moinho' if i % 2 == 0 else 'vigia'; px, pz = U(a + 40 / r, r + 22); coisas[k].append((px, float(alt(px, pz)), pz, math.atan2(-px, -pz) + rng.uniform(-.4, .4), rng.uniform(1.15, 1.45))); coisas['barris'].append((cx + 5, float(alt(cx + 5, cz + 4)), cz + 4, i, 1.5))
for px, pz in espalha(455, 820, 85, lambda x, z: livre(x, z, 9) * .6, 2500): coisas['pedrona'].append((px, float(alt(px, pz)), pz, rng.uniform(0, TAU), rng.uniform(1.6, 3.4)))
for k, L in coisas.items(): poe(k, L)

def longe_das_estradas(x, z, muro):
    d = np.abs(np.hypot(x, z) - muro - 11) - 2.2; d = np.minimum(d, np.where(z < 0, np.abs(x) - 3.6, 99.0))
    for a, w in [(v[0], 2.7) for v in NOVO.values()] + [(AZ, 10)]: d = np.minimum(d, np.where((np.hypot(x, z) > muro + 9) & (x * math.sin(a) - z * math.cos(a) > 0), np.abs(x * math.cos(a) + z * math.sin(a)) - w, 99.0))
    return d > .6

# dentro do castelo, conforme o tamanho da muralha
for nivel, muro in enumerate(MUROS, 1):
    g = f'grama_{nivel}'; D = {k: [] for k in OB}; cabe = lambda r: r < muro - 5
    def por(k, a, r, gi=0.0, e=1.0):
        if cabe(r): x, z = U(a, r); D[k].append((x, 0, z, math.pi - a + gi, e))
    for s in (-1, 1):
        for r in (16.5, 27, 38, 50, 60): por('lampiao', s * 5.0 / r, r)
        for r in (30, 41.5, 55): por('canteiro', s * 5.6 / r, r, e=1.1)
        por('estandarte', s * 5.4 / 34.5, 34.5, math.pi / 2, 1.25); por('estandarte', s * 5.4 / 64, 64, math.pi / 2, 1.25)
    for a in (.857, 1.999, 3.142, 4.284, 5.426):
        por('lampiao', a + .1, 25.2); por('banco', a - .125, 25.0, math.pi)
        for s in (-1, 1): por('lampiao', a + s * .3, 48.6); por('sebe', a + s * .09, 30.5, math.pi / 2, 1.1); por('sebe', a + s * .075, 36.5, math.pi / 2, 1.1)
    por('barraca0', .33, 50.5, math.pi, 1.35); por('barraca1', .2, 51.5, math.pi, 1.35); por('barraca1', -.2, 51.5, math.pi, 1.35); por('barris', -.33, 50.5, 0, 1.3)
    por('barris', .30, 27.5, .4, 1.1); por('barris', 4.3, 38.5, 1, 1.1); por('feno', 2.1, 39, .5, 1); por('barris', 2.15, 50.5, .3, 1.3); por('canteiro', 3.14, 52, 0, 1.6); por('feno', 5.1, 51, .7, 1.2)
    for k, L in D.items(): poe(k, L, g)
    poe('lampiao_luz', D['lampiao'], g, 4)
    def dentro(x, z): r = np.hypot(x, z); return ((ruas(x, z) > 2.2) & (lotes(x, z) > 2.4) & (r < muro - 8) & (r > 40)).astype(float)
    p = espalha(40, muro, 6.5, dentro, 5000) if muro > 50 else np.zeros((0, 2)); k_ = [i for i in range(len(p)) if all(math.hypot(p[i][0] - v[0], p[i][1] - v[2]) > 3.5 for L in D.values() for v in L)]; p = p[k_][:46]
    if len(p): poe_arvores([(f, a_, s_, y_ * 0, h_) for f, a_, s_, y_, h_ in planta(p, [.3, .2, .2, .1, .2], .75, 1.1)], g, 1)
    # grama: cheia dentro da muralha, em tufos no campo de batalha
    q_ = np.concatenate([espalha(13.5, 80, .62, lambda x, z: ((ruas(x, z) > .5) & (lotes(x, z) > .4) & (np.hypot(x, z) < muro - 2.5)) * np.clip(.5 + .8 * boque(x * 3, z * 3), .12, 1), 46000), espalha(muro + 4, 130, 1.0, lambda x, z: longe_das_estradas(x, z, muro) * np.clip(.8 * boque(x * 2, z * 2) - .1, .02, 1), 30000)])
    tipo = rng.choice(3, len(q_), p=[.895, .055, .05])
    for t in range(3):
        m = tipo == t; i = (nivel - 1) * 3 + t; e = ((.9, 1.4), (.8, 1.3), (1.15, 1.65))[t]; G = np.c_[q_[m], rng.random(m.sum()), rng.uniform(*e, m.sum())]; N[i]['inst'] = S.junta(G.astype('<f4')); N[i]['ninst'] = len(G)

# ---------- o caminho do gigante (71 distâncias de 6 em 6 m, a partir de 60, por 7 lados) ----------
gb = bytearray((RES / 'gigante.bytes').read_bytes()); nf = struct.unpack('<i', gb[4:8])[0]; assert nf == 497
rs = 60 + np.arange(71) * 6.0; of = np.arange(-45, 46, 15.0); ch = np.array([[float(alt(math.sin(AZ) * r + math.cos(AZ) * o, -(math.cos(AZ) * r - math.sin(AZ) * o))) for o in of] for r in rs]); gb[8:8 + 497 * 4] = ch.astype('<f4').tobytes(); (RES / 'gigante.bytes').write_bytes(gb)

# limpa o que não é mais usado e grava
vel = [i for i, n in enumerate(N) if n['grupo'] == 'velho']
for i in vel: N[i].update(forma=-1, mat=-1, inst=-1, ninst=0, icor=-1)
S.grava(RES / 'cena.bytes'); print('árvores', len(mata), len(fora), 'moitas', len(moita), '| terreno', len(P), '| cena', len(S.B) // 1024, 'KB')
