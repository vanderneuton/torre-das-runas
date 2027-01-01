# Lê e escreve Resources/cena.bytes (o mesmo formato de Codigo/Cena.cs). Tudo nos eixos do Unity.
import json, struct, subprocess
import numpy as np
from pathlib import Path
RES = Path(__file__).resolve().parents[2] / 'TorreDasRunas/Assets/Resources'

class Arquivo:
    def __init__(s, b):
        n = struct.unpack('<i', b[:4])[0]; s.A = json.loads(b[4:4 + n].decode('utf8')); s.B = bytearray(b[4 + n:])
    def f32(s, off, n): return np.frombuffer(bytes(s.B[off:off + n * 4]), '<f4').copy()
    def i8(s, off, n): return np.frombuffer(bytes(s.B[off:off + n]), 'i1').copy()
    def u8(s, off, n): return np.frombuffer(bytes(s.B[off:off + n]), 'u1').copy()
    def malha(s, k):
        f = s.A['formas'][k]; nv = f['nv']
        t = np.frombuffer(bytes(s.B[f['idx']:f['idx'] + f['ni'] * (2 if nv < 65536 else 4)]), '<u2' if nv < 65536 else '<u4').astype(np.int64).reshape(-1, 3)
        return dict(p=s.f32(f['pos'], nv * 3).reshape(-1, 3), n=s.i8(f['nor'], nv * 4).reshape(-1, 4), c=s.u8(f['cor'], nv * 4).reshape(-1, 4) if f['cor'] >= 0 else None,
                    uv=s.f32(f['uv'], nv * 2).reshape(-1, 2) if f['uv'] >= 0 else None, o=s.i8(f['ono'], nv * 4).reshape(-1, 4) if f['ono'] >= 0 else None, t=t)
    def junta(s, dados):
        while len(s.B) % 4: s.B.append(0)
        o = len(s.B); s.B += dados.tobytes(); return o
    def nova(s, m):
        nv = len(m['p']); t = m['t'].reshape(-1)
        f = dict(nv=nv, ni=len(t), pos=s.junta(m['p'].astype('<f4')), nor=s.junta(m['n'].astype('i1')), cor=s.junta(m['c'].astype('u1')) if m['c'] is not None else -1, uv=s.junta(m['uv'].astype('<f4')) if m.get('uv') is not None else -1,
                 ono=s.junta(m['o'].astype('i1')) if m.get('o') is not None else -1, idx=s.junta(t.astype('<u2' if nv < 65536 else '<u4')))
        s.A['formas'].append(f); return len(s.A['formas']) - 1
    def grava(s, arq):
        j = json.dumps(s.A, ensure_ascii=False, separators=(',', ':')).encode('utf8')
        while len(j) % 4: j += b' '
        Path(arq).write_bytes(struct.pack('<i', len(j)) + j + bytes(s.B))
def escolhe(m, tri):
    """Só os triângulos pedidos, com os pontos renumerados."""
    t = m['t'][tri]; u, i = np.unique(t, return_inverse=True); return {k: (None if v is None else v[u]) for k, v in m.items() if k != 't'} | {'t': i.reshape(-1, 3)}
def soma(l):
    b = 0; t = []
    for m in l: t.append(m['t'] + b); b += len(m['p'])
    return {k: (None if l[0][k] is None else np.concatenate([m[k] for m in l])) for k in l[0] if k != 't'} | {'t': np.concatenate(t)}
def partes(m):
    """Número da peça (ligada por pontos iguais) de cada triângulo."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, w = np.unique(m['p'].round(3), axis=0, return_inverse=True); w = w.ravel(); y = w[m['t']]; q = w.max() + 1
    _, l = connected_components(coo_matrix((np.ones(len(y) * 2), (np.r_[y[:, 0], y[:, 1]], np.r_[y[:, 1], y[:, 2]])), shape=(q, q)), directed=False); return l[y[:, 0]]
