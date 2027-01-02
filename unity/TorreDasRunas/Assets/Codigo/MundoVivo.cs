using System;
using System.Collections.Generic;
using UnityEngine;
using Random = UnityEngine.Random;

namespace TorreDasRunas
{
    /// <summary>Um caminho do mapa (estrada ou volta) para andar por distância.</summary>
    public class Trilho
    {
        public readonly Vector3[] P; readonly float[] _d; public readonly float L; public readonly bool Roda;
        public Trilho(float[] p, bool reto = false) { P = new Vector3[p.Length / 3]; _d = new float[P.Length]; for (int i = 0; i < P.Length; i++) { P[i] = new Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); if (i > 0) _d[i] = _d[i - 1] + (P[i] - P[i - 1]).magnitude; } L = _d[P.Length - 1]; Roda = !reto && (P[0] - P[P.Length - 1]).sqrMagnitude < 400; }
        public Vector3 Em(float s)
        {
            s = Roda ? Mathf.Repeat(s, L) : Mathf.Clamp(s, 0, L); int a = 0, b = P.Length - 1; while (b - a > 1) { int m = (a + b) / 2; if (_d[m] <= s) a = m; else b = m; } float q = Mathf.Max(0.001f, _d[b] - _d[a]); return Vector3.Lerp(P[a], P[b], (s - _d[a]) / q);
        }
        /// <summary>Lugar e direção de quem anda, virando macio nas curvas.</summary>
        public Vector3 Em(float s, float sentido, out Vector3 dir) { dir = (Em(s + 3 * sentido) - Em(s - 3 * sentido)).normalized; if (dir.sqrMagnitude < 0.1f) dir = Vector3.forward; return Em(s); }
        /// <summary>A distância do primeiro ponto que passa deste raio, contado da torre.</summary>
        public float NoRaio(float r) { for (int i = 0; i < P.Length; i++) if (P[i].x * P[i].x + P[i].z * P[i].z >= r * r) return _d[i]; return 0; }
    }

    /// <summary>O mundo que anda sozinho: viajantes, carroças e cavaleiros nas estradas, aldeões na roça e no conserto da estrada, barcos, ovelhas e cervos, fogos nas aldeias e raios na Fortaleza Sombria.</summary>
    public class MundoVivo
    {
        class Anda { public Transform T; public Transform[] Perna; public Transform Rodas, Cabeca, Rabo; public Trilho R; public float S, V, Lado, Alto, Fase, Abre; public int Sentido, Tipo; } // 0 a pé, 1 carroça, 2 a cavalo
        class Lavra { public Transform T, F; public Vector3 P; public float Yaw, Fase, Vem; public float[] Q; }
        class Bicho { public bool Perto; public Transform T; public Vector3 C, P, Alvo; public float Espera, V, Pulo, Fase; }
        class Fogo { public Vector3 P; public float T; public Color C; }
        readonly Cena _c; readonly Mundo _m; readonly Efeitos _ef; readonly Transform _raiz; readonly List<Anda> _anda = new List<Anda>(); readonly List<Lavra> _lavra = new List<Lavra>(); readonly List<Bicho> _bichos = new List<Bicho>(); readonly List<KeyValuePair<Transform, float[]>> _barcos = new List<KeyValuePair<Transform, float[]>>(); readonly List<Fogo> _fogos = new List<Fogo>();
        readonly Quadros _luz; readonly Vector3 _fort; float _tFogo = 4, _tRaio = 3, _raio = 9; readonly Vector3[] _zig = new Vector3[9]; static readonly Color[] Cores = { new Color(1, 0.75f, 0.3f), new Color(1, 0.4f, 0.65f), new Color(0.45f, 0.95f, 0.85f), new Color(0.65f, 0.75f, 1) };
        static void Ve(Transform t, bool v) { if (t != null && t.gameObject.activeSelf != v) t.gameObject.SetActive(v); }

        public MundoVivo(Cena c, Transform raiz, Mundo m, Efeitos ef, Vector3 fortaleza)
        {
            _c = c; _m = m; _ef = ef; _fort = fortaleza; _raiz = new GameObject("Mundo vivo").transform; _raiz.SetParent(raiz, false); var trilhos = new Dictionary<string, Trilho>(); string[] gente = { "moinho", "forja", "arqueiros" }; int n = 0;
            foreach (var r in c.A.rotas) if (r.p.Length > 6 && !r.id.StartsWith("muro", StringComparison.Ordinal)) trilhos[r.id] = new Trilho(r.p);
            void Poe(string rota, int tipo, string modelo, float onde, int sentido, float v, float tam, float lado)
            {
                if (!trilhos.TryGetValue(rota, out var tr)) return; var mapa = new Dictionary<int, Transform>(); var a = new Anda { R = tr, Tipo = tipo, S = onde * tr.L, Sentido = sentido, V = v, Lado = lado, Fase = n++ * 1.7f }; a.T = c.Monta(c.Raiz[modelo], _raiz, mapa); a.T.localScale = Vector3.one * tam;
                if (tipo == 1) { a.Perna = new Transform[4]; foreach (var x in mapa.Values) if (x.name == "rodas") a.Rodas = x; else if (x.name == "cabeca") a.Cabeca = x; else if (x.name == "rabo") a.Rabo = x; else if (x.name.StartsWith("perna", StringComparison.Ordinal)) a.Perna[x.name[5] - '0'] = x; } _anda.Add(a);
            }
            for (int i = 0; i < 7; i++) Poe("volta1", 0, "morador_" + gente[i % 3], i / 7f + 0.04f * (i % 2), i % 2 == 0 ? 1 : -1, 2.6f + 0.3f * (i % 3), 1.7f, 1.6f);
            for (int i = 0; i < 3; i++) { Poe("volta1", 1, "carroca_" + gente[i], i / 3f + 0.1f, i % 2 == 0 ? 1 : -1, 5.5f, 1.8f, 1.5f); Poe("volta2", 1, "carroca_" + gente[i], i / 3f, i % 2 == 0 ? -1 : 1, 6, 2, 1.5f); }
            foreach (var k in new[] { "rubro", "azul", "elfica" }) { Poe(k, 1, "carroca_" + gente[n % 3], 0.75f, -1, 5.5f, 1.9f, 1.5f); for (int i = 0; i < 3; i++) Poe(k, 2, "cavaleiro", 0.5f + 0.03f * i, 1, 8, 2.2f, i % 2 == 0 ? 1.2f : -1.2f); Poe(k, 0, "morador_" + gente[n % 3], 0.9f, 1, 2.6f, 1.7f, 1.6f); }
            int q = 0; foreach (var r in c.A.rotas)
            {
                if (r.id == "roca") for (int i = 0; i < (q < 14 ? 2 : 1); i++) { var l = new Lavra { Q = r.p, Fase = q * 1.3f + i * 2.1f }; Faz(l, gente[(q + i) % 3]); Muda(l); l.P = l.P + Vector3.zero; q++; }
                if (r.id == "conserto") { var o = c.Monta(c.Raiz["obra"], _raiz); o.localPosition = new Vector3(r.p[0], r.p[1], r.p[2]); o.localRotation = Quaternion.Euler(0, r.p[3] * Mathf.Rad2Deg, 0); o.localScale = Vector3.one * 1.4f; for (int i = 0; i < 2; i++) { var l = new Lavra { Fase = q++ * 1.3f, Yaw = r.p[3] + (i == 0 ? 0.5f : 2.6f) }; Faz(l, gente[q % 3]); l.P = o.localPosition - Quaternion.Euler(0, l.Yaw * Mathf.Rad2Deg, 0) * Vector3.forward * 3.4f; } }
                if (r.id == "lago") { var b = c.Monta(c.Raiz["barco"], _raiz); b.localScale = Vector3.one * 1.5f; _barcos.Add(new KeyValuePair<Transform, float[]>(b, r.p)); }
                if (r.id == "vagonete") { _vag = c.Monta(c.Raiz["vagonete"], _raiz); _vagR = r.p; _mineiro = c.Monta(c.Raiz["morador_forja"], _raiz); _mineiro.localScale = Vector3.one * 1.6f; }
                if (r.id == "galinhas") for (int i = 0; i < 4; i++) { var b = new Bicho { C = new Vector3(r.p[0], r.p[1], r.p[2]), Fase = i * 1.9f + q, V = 1.5f, Espera = Random.value * 4, Pulo = 0.16f, Perto = true }; b.T = c.Monta(c.Raiz["galinha"], _raiz); b.T.localScale = Vector3.one * 1.25f; b.P = b.Alvo = b.C + new Vector3(Mathf.Cos(i * 1.6f) * 1.6f, 0, Mathf.Sin(i * 1.6f) * 1.6f); b.T.localPosition = b.P; _bichos.Add(b); }
                if (r.id == "pasto") { var o = new Vector3(r.p[0], r.p[1], r.p[2]); bool cervo = q++ % 3 == 2; for (int i = 0; i < (cervo ? 3 : 5); i++) { var b = new Bicho { C = o, Fase = i * 1.9f, V = cervo ? 3.4f : 1.4f, Espera = Random.value * 5, Pulo = cervo ? 0.5f : 0.22f }; b.T = c.Monta(c.Raiz[cervo ? "cervo" : i == 4 ? "ovelha_preta" : "ovelha"], _raiz); b.T.localScale = Vector3.one * (cervo ? 1.7f : 1.6f); b.P = b.Alvo = o + new Vector3(Random.value - 0.5f, 0, Random.value - 0.5f) * 14; _bichos.Add(b); } }
            }
            _luz = new Quadros(c, raiz, "fogos e raios ao longe", 320, c.Luz, true);
        }
        void Faz(Lavra l, string quem) { l.T = _c.Monta(_c.Raiz["morador_" + quem], _raiz); l.T.localScale = Vector3.one * 1.75f; l.F = _c.Monta(_c.Raiz["enxada"], l.T); l.F.localPosition = new Vector3(0, 1.05f, 0.35f); _lavra.Add(l); }
        // um canto novo da plantação para cavar
        void Muda(Lavra l) { float a = l.Q[3], u = (Random.value - 0.5f) * 1.5f * l.Q[4], v = (Random.value - 0.5f) * 1.5f * l.Q[5]; l.P = new Vector3(l.Q[0] + Mathf.Cos(a) * u - Mathf.Sin(a) * v, l.Q[1], l.Q[2] + Mathf.Sin(a) * u + Mathf.Cos(a) * v); l.Vem = 12 + Random.value * 14; }

        public void Passo(float dt, float t, bool guerra)
        {
            Ve(_raiz, !guerra); _luz.Comeca(_m.Cam); if (!guerra) { Viajantes(dt, t); Roca(dt, t); Mina(t); Bichos(dt, t); Fogos(dt); Raios(dt); } _luz.Fim();
        }
        void Viajantes(float dt, float t)
        {
            foreach (var a in _anda)
            {
                a.S += a.V * a.Sentido * dt; if (!a.R.Roda) { float de = a.R.NoRaio(128), ate = a.R.L - 16; if (a.S > ate) { a.S = ate; a.Sentido = -1; } if (a.S < de) { a.S = de; a.Sentido = 1; } }
                var p = a.R.Em(a.S, a.Sentido, out var d); var lado = Vector3.Cross(Vector3.up, d).normalized; float f = t * a.V * (a.Tipo == 0 ? 2.2f : 1.3f) + a.Fase; p += lado * a.Lado;
                float abre = 0; foreach (var q in ReinoNoMundo.NaEstrada) { var r = p - q; r.y = 0; float u = Vector3.Dot(r, lado), falta = 4.6f - Mathf.Abs(u), perto = Mathf.Clamp01((15 - r.magnitude) / 6); if (falta > 0 && perto > 0) abre = (a.Abre != 0 ? Mathf.Sign(a.Abre) : u < 0 ? -1 : 1) * falta * perto; }
                a.Abre = Mathf.MoveTowards(a.Abre, abre, dt * 4); p += lado * a.Abre; // abre passagem para a carroça do vilarejo
                float pulo = a.Tipo == 0 ? Mathf.Abs(Mathf.Sin(f)) * 0.3f : a.Tipo == 1 ? Mathf.Abs(Mathf.Sin(f)) * 0.08f : Mathf.Abs(Mathf.Sin(f)) * 0.7f;
                a.T.localPosition = p + Vector3.up * (0.12f + pulo); a.T.localRotation = Quaternion.Slerp(a.T.localRotation, Quaternion.LookRotation(a.Tipo == 0 ? d : d * -1), a.Alto == 0 ? 1 : Mathf.Min(1, dt * 5)) * (a.Tipo == 0 ? Quaternion.Euler(0, 0, 0) : Quaternion.identity); a.Alto = 1;
                if (a.Tipo != 1) continue; if (a.Rodas != null) a.Rodas.localRotation = Eixo.XYZ(f * 0.8f, 0, 0); for (int i = 0; i < 4; i++) if (a.Perna[i] != null) a.Perna[i].localRotation = Eixo.XYZ(Mathf.Sin(f + (i == 0 || i == 3 ? 0 : Mathf.PI)) * 0.5f, 0, 0); if (a.Cabeca != null) a.Cabeca.localRotation = Eixo.XYZ(Mathf.Sin(f * 2) * 0.07f, 0, 0); if (a.Rabo != null) a.Rabo.localRotation = Eixo.XYZ(-0.35f, 0, Mathf.Sin(t * 5 + a.Fase) * 0.22f);
            }
        }
        // o carrinho da mina: o mineiro empurra até perto do forno, descarrega e volta para dentro do morro
        Transform _vag, _mineiro; float[] _vagR; bool _soltou;
        void Mina(float t)
        {
            if (_vag == null) return; float u = Mathf.Repeat(t, 24), de = _vagR[4], ate = _vagR[5], g = _vagR[3], k, pe = -2.6f; bool indo = u < 9, anda = true; if (indo) k = Mathf.SmoothStep(0, 1, u / 9); else if (u < 12.5f) { k = 1; anda = false; } else if (u < 21) { k = 1 - Mathf.SmoothStep(0, 1, (u - 12.5f) / 8.5f); pe = 2.6f; } else { k = 0; anda = false; pe = 2.6f; }
            var d = new Vector3(Mathf.Sin(g), 0, Mathf.Cos(g)); var o = new Vector3(_vagR[0], _vagR[1], _vagR[2]); float z = Mathf.Lerp(de, ate, k); var p = o + d * z; float treme = anda ? Mathf.Sin(t * 23) * 0.9f : 0, tomba = u > 9.6f && u < 11.8f ? Mathf.Sin((u - 9.6f) / 2.2f * Mathf.PI) * 24 : 0;
            _vag.localPosition = p + Vector3.up * 0.34f; _vag.localRotation = Quaternion.Euler(0, g * Mathf.Rad2Deg, 0) * Quaternion.Euler(treme * 0.4f, 0, treme + tomba); if (tomba > 20 && !_soltou) { _soltou = true; _ef.Estoura(p + Vector3.up * 2.2f, 14, new Color(0.72f, 0.4f, 1)); } if (u < 1) _soltou = false;
            bool fora = z + pe > 0.4f; Ve(_mineiro, fora); _mineiro.localPosition = p + d * pe + Vector3.up * (0.1f + (anda ? Mathf.Abs(Mathf.Sin(t * 7)) * 0.16f : 0)); _mineiro.localRotation = Quaternion.Euler(0, g * Mathf.Rad2Deg + (pe > 0 ? 180 : 0), 0) * Quaternion.Euler(anda ? 14 : 4, 0, anda ? Mathf.Sin(t * 7) * 4 : 0);
        }
        void Roca(float dt, float t)
        {
            bool noite = _m.Noite > 0.75f; foreach (var l in _lavra)
            {
                Ve(l.T, !noite); if (noite) continue; // à noite o povo vai dormir
                float u = Mathf.Repeat(t * 0.55f + l.Fase, 1), g = u < 0.6f ? Mathf.SmoothStep(0, 1, u / 0.6f) : 1 - Mathf.Pow((u - 0.6f) / 0.4f, 0.5f); bool anda = false; Vector3 dir = Quaternion.Euler(0, l.Yaw * Mathf.Rad2Deg, 0) * Vector3.forward;
                if (l.Q != null) { l.Vem -= dt; if (l.Vem < 0) Muda(l); var falta = l.P - l.T.localPosition; if (falta.sqrMagnitude > 2500) l.T.localPosition = l.P; else if (falta.sqrMagnitude > 0.3f) { anda = true; dir = falta.normalized; l.Yaw = Mathf.Atan2(dir.x, dir.z); l.T.localPosition += dir * (2.4f * dt); } } else l.T.localPosition = l.P;
                l.F.localRotation = Quaternion.Euler(anda ? -60 : 38 - 95 * g, 0, 0); l.T.localRotation = Quaternion.Euler(anda ? 0 : 14 * (1 - g), l.Yaw * Mathf.Rad2Deg, anda ? Mathf.Sin(t * 9 + l.Fase) * 4 : 0);
                if (!anda && u > 0.96f && Random.value < 0.25f && (l.T.position - _m.Cam.transform.position).sqrMagnitude < 14400) _ef.Estoura(l.T.position + dir * 2.6f + Vector3.up * 0.3f, 3, new Color(0.62f, 0.44f, 0.27f));
            }
        }
        void Bichos(float dt, float t)
        {
            foreach (var b in _bichos)
            {
                var f = b.Alvo - b.P; f.y = 0; bool anda = f.sqrMagnitude > 0.2f; if (anda) { var d = f.normalized; b.P += d * (b.V * dt); b.T.localRotation = Quaternion.Slerp(b.T.localRotation, Quaternion.LookRotation(d), Mathf.Min(1, dt * 4)); } else if ((b.Espera -= dt) < 0) { b.Espera = 2 + Random.value * 7; float a = Random.value * 6.283f, r = b.Perto ? 0.8f + Random.value * 2.2f : 3 + Random.value * 8; b.Alvo = b.C + new Vector3(Mathf.Cos(a) * r, 0, Mathf.Sin(a) * r); }
                b.T.localPosition = b.P + Vector3.up * (anda ? Mathf.Abs(Mathf.Sin(t * 6 + b.Fase)) * b.Pulo : 0);
            }
            foreach (var k in _barcos) { var q = k.Value; float a = t * 0.05f + q[3], r = q[3] * 0.55f; k.Key.localPosition = new Vector3(q[0] + Mathf.Cos(a) * r, q[1] + 0.1f + Mathf.Sin(t * 1.3f) * 0.12f, q[2] + Mathf.Sin(a) * r * 0.8f); k.Key.localRotation = Quaternion.LookRotation(new Vector3(-Mathf.Sin(a), 0, Mathf.Cos(a) * 0.8f)) * Quaternion.Euler(Mathf.Sin(t * 1.1f) * 2, 0, Mathf.Sin(t * 0.9f + 1) * 3.5f); }
        }
        // festa numa aldeia: à noite sobem fogos lá longe
        void Fogos(float dt)
        {
            if (_m.Noite > 0.7f && (_tFogo -= dt) < 0) { var f = _c.A.fumos; int j = Random.Range(0, f.Length / 3) * 3, q = Random.Range(2, 5); _tFogo = 9 + Random.value * 12; for (int i = 0; i < q; i++) _fogos.Add(new Fogo { P = new Vector3(f[j] + (Random.value - 0.5f) * 26, f[j + 1] + 26 + Random.value * 16, f[j + 2] + (Random.value - 0.5f) * 26), T = -0.55f * i, C = Cores[Random.Range(0, 4)] }); }
            for (int i = _fogos.Count - 1; i >= 0; i--)
            {
                var f = _fogos[i]; f.T += dt; if (f.T > 2.4f) { _fogos.RemoveAt(i); continue; } if (f.T < 0) continue; if (f.T < 0.7f) { float u = f.T / 0.7f; var p = f.P - Vector3.up * (26 * (1 - u) * (1 - u)); _luz.Poe(p, 2.4f, 2.4f, new Color(1, 0.9f, 0.6f, 0.9f)); _luz.Risco(p, p - Vector3.up * 5, 1, new Color(1, 0.7f, 0.3f, 0.6f)); continue; }
                float k = (f.T - 0.7f) / 1.7f, e = 1 - (1 - k) * (1 - k), al = Mathf.Min(1, (1 - k) * 2); _luz.Poe(f.P, 30 * (1 - k), 30 * (1 - k), new Color(f.C.r, f.C.g, f.C.b, 0.3f * (1 - k))); for (int j = 0; j < 26; j++) { float y = 1 - 2 * (j + 0.5f) / 26, r = Mathf.Sqrt(1 - y * y), a = j * 2.4f; var p = f.P + new Vector3(Mathf.Cos(a) * r, y, Mathf.Sin(a) * r) * (13 * e) - Vector3.up * (7 * k * k); _luz.Poe(p, 2.3f, 2.3f, new Color(f.C.r, f.C.g, f.C.b, al)); }
            }
        }
        // raios roxos caindo perto do Castelo Sombrio
        void Raios(float dt)
        {
            _raio += dt; if ((_tRaio -= dt) < 0) { _tRaio = 5 + Random.value * 8; _raio = 0; var pe = _fort + new Vector3((Random.value - 0.5f) * 90, 4, (Random.value - 0.5f) * 90); for (int i = 0; i < 9; i++) _zig[i] = pe + new Vector3(i == 0 ? 0 : (Random.value - 0.5f) * 15 + i * 1.6f, i * 11, i == 0 ? 0 : (Random.value - 0.5f) * 15); }
            if (_raio > 0.5f) return; float k = (1 - _raio / 0.5f) * (0.65f + 0.35f * Mathf.Sin(_raio * 70)); _luz.Fita(_zig, 9, 6, new Color(0.62f, 0.25f, 1, 0.55f * k), false); _luz.Fita(_zig, 9, 2.2f, new Color(0.95f, 0.8f, 1, k), false); _luz.Poe(_zig[0], 46, 46, new Color(0.6f, 0.25f, 1, 0.5f * k)); _luz.Poe(_zig[8], 90, 50, new Color(0.5f, 0.2f, 0.9f, 0.35f * k));
        }
    }

    /// <summary>Os arqueiros do vilarejo em cima da muralha: em paz fazem a ronda, entrando e saindo das torres; na horda todos saem pelas portas, tomam posição e é deles que partem as flechas.</summary>
    public class ArqueirosNoMuro
    {
        class Arq { public Transform T, Arco; public int S; public float A, Alvo, Dir, Yaw, Espera, Mira, Puxa, Fase; public bool Fora, Desce; public float E; public int Torre, Lado; }
        readonly Cena _c; readonly Mundo _m; readonly Transform _raiz; readonly Dictionary<int, float[]> _torres = new Dictionary<int, float[]>(); readonly List<Arq> _l = new List<Arq>(); int _nivel = -1; float[] _t; float _r; bool _era;
        const float Tam = 1.45f;
        // o caminho por dentro da torre, do vão de cima até o chão pela escada (igual ao modelo de torre_do_muro.py); um para cada vão
        readonly Trilho[] _escada = { Escada(-1), Escada(1) };
        static Trilho Escada(int lado)
        {
            var p = new List<float>(); void Poe(float x, float y, float z) { p.Add(x * 1.6f); p.Add(y * 1.4f - 0.14f); p.Add(z * 1.6f); }
            Poe(lado * 2.3f, 4.4f, 0.3f); Poe(lado * 1.3f, 4.4f, 0.5f); if (lado > 0) { Poe(0.6f, 4.4f, 1); Poe(-0.6f, 4.4f, 1); } for (int i = 0; i <= 14; i++) { float a = (250 - 152 * i / 14f) * Mathf.Deg2Rad; Poe(Mathf.Sin(a) * 1.28f, 4.4f - 4.15f * i / 14, Mathf.Cos(a) * 1.28f); } Poe(0.95f, 0.14f, 0.5f); Poe(0.2f, 0.14f, 0.95f); return new Trilho(p.ToArray(), true);
        }
        // sobe ou desce a escada; devolve verdadeiro quando chega na ponta
        bool NaEscada(Arq a, float dt, float t, float v, bool sobe)
        {
            var c = _escada[a.Lado > 0 ? 1 : 0]; a.E = Mathf.Clamp(a.E + (sobe ? -v : v) * dt, 0, c.L); bool fim = sobe ? a.E <= 0 : a.E >= c.L; var p = c.Em(a.E); var d = (c.Em(a.E + 0.5f) - c.Em(a.E - 0.5f)) * (sobe ? -1 : 1); float g = _t[a.Torre] + Mathf.PI, s = Mathf.Sin(g), k = Mathf.Cos(g), r = _m.Muro - 1.36f, passo = fim ? 0 : Mathf.Abs(Mathf.Sin(t * v * 2.6f + a.Fase));
            a.T.localPosition = new Vector3(Mathf.Sin(_t[a.Torre]) * r + p.x * k + p.z * s, p.y + passo * 0.22f, Mathf.Cos(_t[a.Torre]) * r - p.x * s + p.z * k); if (fim && !sobe) d = new Vector3(0.25f * Mathf.Sin(t * 0.5f + a.Fase), 0, 1); // lá embaixo descansa olhando pela porta
            { float q = Mathf.Clamp01(a.E - c.L + 1.6f) * (a.Fase % 2.74f > 1.3f ? 0.95f : -0.85f); a.T.localPosition += new Vector3(k, 0, -s) * q; } float y = Mathf.Atan2(d.x * k + d.z * s, d.z * k - d.x * s); a.Yaw += Mathf.Clamp(Eixo.Volta(y - a.Yaw), -dt * 7, dt * 7); a.T.localRotation = Quaternion.Euler(0, a.Yaw * Mathf.Rad2Deg, fim ? 0 : 5 * Mathf.Sin(t * v * 2.6f + a.Fase)); a.Mira = 0; a.Arco.localRotation = Quaternion.Euler(62, 0, 0); return fim;
        }
        void NoChao(Arq a) { a.Torre = a.Dir > 0 ? a.S : a.S + 1; a.Lado = a.Dir > 0 ? -1 : 1; a.Fora = a.Desce = false; a.E = 999; a.T.gameObject.SetActive(true); }
        public ArqueirosNoMuro(Cena c, Transform raiz, Mundo m) { _c = c; _m = m; _raiz = new GameObject("Arqueiros da muralha").transform; _raiz.SetParent(raiz, false); foreach (var r in c.A.rotas) if (r.id.StartsWith("muro_", StringComparison.Ordinal)) _torres[r.id[5] - '0'] = r.p; }
        public bool Tem { get { return _l.Count > 0; } }
        Arq Novo(int i) { var a = new Arq { Fase = i * 1.37f, Espera = 0.5f + i * 1.1f, Dir = i % 2 == 0 ? 1 : -1 }; a.T = _c.Monta(_c.Raiz["arqueiro"], _raiz); a.T.localScale = Vector3.one * Tam; a.Arco = _c.Monta(_c.Raiz["arco_do_arqueiro"], a.T); a.Arco.localPosition = new Vector3(0, 1.28f, 0.05f); a.E = 999; return a; }
        float Porta(int s, float dir) { return dir > 0 ? _t[s] + 4.0f / _r : _t[s + 1] - 4.0f / _r; } // por onde se entra no trecho s andando nesta direção
        Vector3 Ponto(float a, float fora = 0) { float r = _m.Muro - 1.85f + fora; return new Vector3(Mathf.Sin(a) * r, 5.98f, Mathf.Cos(a) * r); }
        /// <summary>nivel: o do castelo; quantos: arqueiros na muralha; pronta: a muralha está de pé e parada.</summary>
        public void Passo(float dt, float t, int nivel, int quantos, bool pronta, bool guerra, List<Inimigo> inimigos)
        {
            if (!pronta || quantos <= 0 || !_torres.ContainsKey(nivel)) { if (_raiz.gameObject.activeSelf) _raiz.gameObject.SetActive(false); _nivel = -1; if (quantos <= 0 && _l.Count > 0) { foreach (var x in _l) UnityEngine.Object.Destroy(x.T.gameObject); _l.Clear(); } return; }
            if (!_raiz.gameObject.activeSelf) _raiz.gameObject.SetActive(true); _r = _m.Muro - 1.85f; while (_l.Count < quantos) _l.Add(Novo(_l.Count)); int seg = _torres[nivel].Length - 1;
            if (_nivel != nivel) { _nivel = nivel; _t = _torres[nivel]; for (int i = 0; i < _l.Count; i++) { _l[i].S = (int)((i * 0.618f + 0.3f) % 1 * seg); NoChao(_l[i]); } }
            if (guerra != _era) { _era = guerra; for (int i = 0; i < _l.Count; i++) if (!_l[i].Fora && !_l[i].Desce && _l[i].Espera > 0) { _l[i].Espera = guerra ? 0.15f + 0.22f * i : 1 + Random.value * 6; if (guerra) { _l[i].S = (int)((i * 0.618f + 0.3f) % 1 * seg); _l[i].Dir = i % 2 == 0 ? 1 : -1; NoChao(_l[i]); } } }
            for (int i = 0; i < _l.Count; i++)
            {
                var a = _l[i]; bool ronda = !guerra && i % 2 == 0; float larg = _t[a.S + 1] - _t[a.S], posto = _t[a.S] + larg * (0.34f + 0.32f * ((i * 0.618f + 0.2f) % 1));
                if (a.Desce) { if (!NaEscada(a, dt, t, guerra ? 8 : 2.4f, false)) continue; a.Desce = false; a.E = 999; a.Espera = guerra ? 0.1f : 2 + Random.value * 5; int s = a.S + (int)a.Dir; if (s < 0 || s >= seg) a.Dir = -a.Dir; else a.S = s; continue; }
                if (!a.Fora)
                {
                    if (a.Torre > seg) { NoChao(a); } if ((a.Espera -= dt) > 0) { NaEscada(a, dt, t, 2, false); continue; }
                    a.Torre = a.Dir > 0 ? a.S : a.S + 1; a.Lado = a.Dir > 0 ? -1 : 1; if (!NaEscada(a, dt, t, guerra ? 8 : 2.4f, true)) continue; a.A = Porta(a.S, a.Dir); a.Fora = true;
                }
                a.Alvo = ronda ? (a.Dir > 0 ? _t[a.S + 1] - 3.7f / _r : _t[a.S] + 3.7f / _r) : posto; float falta = a.Alvo - a.A, v = (guerra ? 7.5f : 2.5f) / _r; bool anda = Mathf.Abs(falta) > 0.002f; if (anda) a.A += Mathf.Clamp(falta, -v * dt, v * dt);
                else if (ronda) { a.Fora = false; a.Desce = true; a.E = 0; a.Torre = a.Dir > 0 ? a.S + 1 : a.S; a.Lado = a.Dir > 0 ? 1 : -1; continue; }
                float quer = anda ? a.A + Mathf.Sign(falta) * Mathf.PI / 2 : a.A + (guerra ? 0 : 0.5f * Mathf.Sin(t * 0.4f + a.Fase)); bool mira = false; if (!anda && guerra)
                { Inimigo e = null; float md = 1e9f; foreach (var x in inimigos) { if (!x.Vivo) continue; var q = Eixo.P((float)x.X, 0, (float)x.Z) * Mundo.E - Ponto(a.A); if (q.sqrMagnitude < md) { md = q.sqrMagnitude; e = x; quer = Mathf.Atan2(q.x, q.z); } } mira = e != null; }
                a.Yaw += Mathf.Clamp(Eixo.Volta(quer - a.Yaw), -dt * 7, dt * 7); a.Mira = Mathf.MoveTowards(a.Mira, mira ? 1 : 0, dt * 3); a.Puxa = Mathf.Max(0, a.Puxa - dt * 2.5f); float passo = anda ? Mathf.Abs(Mathf.Sin(t * (guerra ? 11 : 6.5f) + a.Fase)) : 0;
                a.T.localPosition = Ponto(a.A) + Vector3.up * (passo * 0.28f); a.T.localRotation = Quaternion.Euler(-9 * a.Puxa, a.Yaw * Mathf.Rad2Deg, anda ? 5 * Mathf.Sin(t * (guerra ? 11 : 6.5f) + a.Fase) : 0); float resp = 1 + 0.02f * Mathf.Sin(t * 2.4f + a.Fase); a.T.localScale = new Vector3(Tam, Tam * resp, Tam); a.Arco.localRotation = Quaternion.Euler(Mathf.Lerp(62, 2, a.Mira) - 16 * a.Puxa, 0, 0);
            }
        }
        /// <summary>De onde sai a flecha para este alvo: um arqueiro já no posto, do lado do inimigo; cada flecha da rajada sai de um.</summary>
        public Vector3 Atira(Vector3 alvo, int qual)
        {
            var f = _l.FindAll(a => a.Fora && a.Mira > 0.5f); if (f.Count == 0) f = _l; f.Sort((x, y) => (x.T.position - alvo).sqrMagnitude.CompareTo((y.T.position - alvo).sqrMagnitude)); var q = f[qual % Mathf.Min(f.Count, 4)]; q.Puxa = 1; return q.T.position + Vector3.up * (1.3f * Tam) + q.T.localRotation * Vector3.forward * 1.6f;
        }
    }
}
