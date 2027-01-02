using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Mola de esticar e amassar dos personagens: o que estica no alto afina dos lados.</summary>
    public class Mola
    {
        public float Q, V;
        public void Passo(float dt) { float h = Mathf.Min(dt, 0.05f) / 2; for (int i = 0; i < 2; i++) { V += (-230 * Q - 13 * V) * h; Q += V * h; } Q = Mathf.Clamp(Q, -0.3f, 0.32f); }
        public static Vector3 Amassa(float s, float k) { k = Mathf.Clamp(k, -0.34f, 0.36f); float l = s / Mathf.Sqrt(1 + k); return new Vector3(l, s * (1 + k), l); }
    }

    /// <summary>Vida do cenário: pássaros, borboletas, balões e dragão ao longe, fumaça, espuma, janelas acesas, sombras no chão e poeira de magia.</summary>
    public class VidaNoMundo
    {
        class Bicho { public Transform T, A0, A1; public float X, Z, Ph, Sp; }
        class Bola { public Transform T; public Vector3 P; public float Vida, Dx, S; }
        class Chamine { public string Id; public Vector3 P; public float T; }
        readonly Cena _c; readonly Mundo _m; readonly Transform _raiz, _dragao, _da0, _da1; readonly Bicho[] _pas = new Bicho[21], _bor = new Bicho[18]; readonly Bola[] _fum = new Bola[32]; readonly List<Chamine> _cham = new List<Chamine>(); readonly Transform[] _espuma, _bal = new Transform[4]; readonly Quadros _somb, _luz, _poeira, _vila, _coroa, _post; float _gr, _c1; public System.Func<Vector3> Cabeca;
        static readonly float[] Br = { 44, 62, 50 }, Bh = { 13, 16, 14 }, Bs = { 0.12f, -0.09f, 0.11f }; readonly float[] _ba = { 0, 2.1f, 4.2f }; static readonly float[] La = { 0.3f, 2, 3.9f, 5 }, Lr = { 228, 260, 210, 290 }, Lh = { 56, 70, 50, 78 }, Ls = { 0.010f, 0.007f, -0.009f, 0.006f }; const float DR = 38;
        static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        static void Ve(Transform t, bool v) { if (t.gameObject.activeSelf != v) t.gameObject.SetActive(v); }
        /// <summary>A casa deste familiar já existe?</summary>
        public System.Func<string, bool> TemCasa = s => true;

        public VidaNoMundo(Cena c, Transform raiz, Mundo m)
        {
            _c = c; _m = m; _raiz = new GameObject("Vida do cenário").transform; _raiz.SetParent(raiz, false); var a = c.A; Transform Novo(string nome) { return c.Monta(c.Raiz[nome], _raiz); }
            Bicho Asas(string nome, float x, float y, float z) { var g = new GameObject(nome).transform; g.SetParent(_raiz, false); c.Monta(c.Raiz[nome + "_corpo"], g); var b = new Bicho { T = g, A0 = c.Monta(c.Raiz[nome + "_asa0"], g), A1 = c.Monta(c.Raiz[nome + "_asa1"], g) }; b.A0.localPosition = Eixo.P(-x, y, z); b.A1.localPosition = Eixo.P(x, y, z); return b; }
            for (int i = 0; i < 21; i++) { _pas[i] = Asas("passaro", 0.13f, 0.08f, 0.08f); _pas[i].T.localScale = Vector3.one * 2.4f; }
            string[] cor = { "#ff9ad5", "#ffd36a", "#7fe3d4", "#b59cff", "#ff8a5b", "#a8e06a" }; var tinta = new Dictionary<int, Material>();
            for (int i = 0; i < 18; i++) { var b = _bor[i] = Asas("borboleta", 0.05f, 0.03f, 0); float an = Random.value * 6.283f, r = 8 + Random.value * 13; b.X = Mathf.Cos(an) * r; b.Z = Mathf.Sin(an) * r; b.Ph = Random.value * 9; b.Sp = 0.4f + Random.value * 0.3f; b.T.localScale = Vector3.one * 0.95f; foreach (var w in new[] { b.A0, b.A1 }) foreach (var x in w.GetComponentsInChildren<MeshRenderer>()) { if (!tinta.TryGetValue(i % 6, out var mt)) { tinta[i % 6] = mt = new Material(x.sharedMaterials[0]); mt.SetColor("_Cor", H(cor[i % 6])); } x.sharedMaterials = new[] { mt }; } }
            for (int i = 0; i < 32; i++) { _fum[i] = new Bola { T = Novo("fumaca") }; Ve(_fum[i].T, false); } if (a.chamines != null) foreach (var q in a.chamines) _cham.Add(new Chamine { Id = q.id, P = Vector3.zero, T = _cham.Count * 0.2f });
            _vila = new Quadros(c, _raiz, "fumaça das vilas", Mathf.Max(1, a.fumos.Length * 2), c.Luz); _espuma = new Transform[a.espuma.Length / 5]; for (int i = 0; i < _espuma.Length; i++) _espuma[i] = Novo("espuma"); for (int i = 0; i < 4; i++) { _bal[i] = Novo("balao_longe_" + i); _bal[i].localScale = Vector3.one * (6.5f + 0.6f * i); }
            var mapa = new Dictionary<int, Transform>(); _dragao = c.Monta(c.Raiz["dragao_longe"], _raiz, mapa); foreach (var t in mapa.Values) { if (t.name == "asa0") _da0 = t; if (t.name == "asa1") _da1 = t; }
            _somb = new Quadros(c, _raiz, "sombras", 120, c.Luz); _somb.M.renderQueue = 2985; _luz = new Quadros(c, _raiz, "janelas ao longe", Mathf.Max(1, a.luzes.Length / 3), c.Luz, true); _poeira = new Quadros(c, _raiz, "poeira de magia", 70, Resources.Load<Texture2D>("Efeitos/estrela"), true);
            _coroa = new Quadros(c, _raiz, "coroa da série", 20, c.Luz); _post = new Quadros(c, _raiz, "clarão dos postes", Mathf.Max(1, a.postes.Length / 2), c.Luz, true);
            for (int i = 0; i < _vis.Length; i++) { _vis[i] = new Visita { B = Asas("passaro", 0.13f, 0.08f, 0.08f), T = 1.5f + i * 1.3f }; _vis[i].B.T.localScale = Vector3.one * 1.45f; Ve(_vis[i].B.T, false); } _cad = new Quadros(c, _raiz, "estrelas cadentes", 90, c.Luz, true); _enx = new Quadros(c, _raiz, "enxames de vagalumes", 220, c.Luz, true); _sopro = new Quadros(c, _raiz, "riscos de vento", Sopros * Pts, null);
            foreach (var h in _cham) { var q = System.Array.Find(a.chamines, x => x.id == h.Id); h.P = new Vector3(q.x, q.y, q.z); }
        }

        /// <summary>fervor = toques seguidos dividido por 50; focado = a câmera está olhando um lugar do reino.</summary>
        public void Passo(float dt, float t, bool guerra, float fervor, bool focado = false)
        {
            float n = _m.Noite; _c1 += (fervor - _c1) * Mathf.Min(1, dt * 5); fervor = _c1; Passaros(dt, t, !guerra && n < 0.6f); Borboletas(t, !guerra && n < 0.5f); Fumaca(dt, guerra); Visitas(dt, t, !guerra && n < 0.55f); Noite(dt, t, n, guerra, focado); Vento(dt, guerra || focado); Longe(t, n, guerra, focado); Chao(); Poeira(dt, t, n, guerra);
        }
        void Passaros(float dt, float t, bool ve)
        {
            for (int f = 0, i = 0; f < 3; f++)
            {
                _ba[f] += Bs[f] * dt; float dir = Mathf.Sign(Bs[f]); for (int k = 0; k < 7; k++, i++)
                {
                    var b = _pas[i]; Ve(b.T, ve); if (!ve) continue; int fila = (k + 1) / 2; float lado = k % 2 == 1 ? 1 : -1, a = _ba[f] - dir * fila * 0.1f, r = Br[f] + lado * fila * 4.6f; b.T.localPosition = Eixo.P(Mathf.Cos(a) * r, Bh[f] + Mathf.Sin(t * 0.7f + _ba[f] * 3) * 1.2f - fila * 0.2f, Mathf.Sin(a) * r); if ((b.T.localPosition - _m.Cam.transform.position).sqrMagnitude < 260) { Ve(b.T, false); continue; } b.T.localRotation = Eixo.XYZ(0, -a + (dir > 0 ? 0 : Mathf.PI), 0); float bate = Mathf.Clamp01(Mathf.Sin(t * 0.9f + _ba[f] * 4 - fila * 0.35f) * 3 + 1.4f); Bate(b, Mathf.Lerp(0.16f + 0.05f * Mathf.Sin(t * 2 + k), 0.12f + Mathf.Sin(t * 10 + k * 1.7f + Br[f]) * 0.75f, bate));
                }
            }
        }
        // ---------- passarinhos que pousam na torre ----------
        class Visita { public Bicho B; public int St; public float T, Dur, A, Olha, Pula = 9; public Vector3 De, Para; } readonly Visita[] _vis = new Visita[5];
        Vector3 Poleiro(float a) { float r = Poleiros * _c.A.medidas.TS; return new Vector3(Mathf.Sin(a) * r, _m.TH + AltoDoPoleiro, Mathf.Cos(a) * r); }
        public static float Poleiros = 4.2f, AltoDoPoleiro = 2.5f;
        void Visitas(float dt, float t, bool dia)
        {
            // 0 longe, 1 chegando, 2 pousado, 3 indo embora. Toques seguidos assustam os passarinhos
            for (int i = 0; i < _vis.Length; i++)
            {
                var v = _vis[i]; v.T -= dt; if (v.St == 0) { if (v.T > 0 || !dia || _c1 > 0.12f) continue; v.A = (36 + 72 * i + (Random.value - 0.5f) * 14) * Mathf.Deg2Rad; v.Para = Poleiro(v.A); float d = v.A + (Random.value - 0.5f) * 1.6f; v.De = new Vector3(Mathf.Sin(d) * 60, _m.TH + 16 + Random.value * 10, Mathf.Cos(d) * 60); v.St = 1; v.T = v.Dur = 3.4f + Random.value; Ve(v.B.T, true); }
                if (v.St == 2 && (v.T <= 0 || !dia || _c1 > 0.12f)) { float d = v.A + (Random.value - 0.5f) * 1.4f; v.De = v.Para; v.Para = new Vector3(Mathf.Sin(d) * 65, _m.TH + 20 + Random.value * 12, Mathf.Cos(d) * 65); v.St = 3; v.T = v.Dur = 2.6f + Random.value * 0.8f; }
                Vector3 p; float yaw, asa, pende = 0; if (v.St == 2)
                {
                    v.Pula += dt; if (v.Pula > 9) { v.Pula = 0; v.Olha = (Random.value - 0.5f) * 2.4f; } if (v.Pula > 0.9f + i * 0.25f && v.Pula < 5) v.Pula = 9 - Random.value * 1.6f - 0.01f; float s = Mathf.Clamp01(v.Pula / 0.28f); p = Poleiro(v.A) + Vector3.up * (Mathf.Sin(s * Mathf.PI) * 0.35f); yaw = v.A + v.Olha; asa = -0.9f + Mathf.Sin(s * Mathf.PI) * 1.2f; pende = Mathf.Max(0, Mathf.Sin(t * 1.3f + i * 2)) > 0.8f ? 0.5f * Mathf.Abs(Mathf.Sin(t * 9)) : 0;
                }
                else
                {
                    float k = 1 - Mathf.Max(0, v.T) / v.Dur, e = v.St == 1 ? 1 - (1 - k) * (1 - k) : k * k, k2 = Mathf.Min(1, k + 0.02f), e2 = v.St == 1 ? 1 - (1 - k2) * (1 - k2) : k2 * k2; Vector3 F(float x) { var q = Vector3.Lerp(v.De, v.Para, x); q.y += Mathf.Sin(x * Mathf.PI) * (v.St == 1 ? -4 : 3); var l = Vector3.Cross(v.Para - v.De, Vector3.up).normalized; return q + l * (Mathf.Sin(x * Mathf.PI) * 9 * (i % 2 == 0 ? 1 : -1)); }
                    p = F(e); var dir = F(e2) - p; yaw = dir.sqrMagnitude > 1e-6f ? Mathf.Atan2(dir.x, dir.z) : v.A; asa = 0.1f + Mathf.Sin(t * 17 + i) * 0.85f; if (v.T <= 0) { if (v.St == 1) { v.St = 2; v.T = 9 + Random.value * 16; v.Pula = 0; } else { v.St = 0; v.T = 4 + Random.value * 14; Ve(v.B.T, false); continue; } }
                }
                Ve(v.B.T, (p - _m.Cam.transform.position).sqrMagnitude > 60); v.B.T.localPosition = p; v.B.T.localRotation = Quaternion.Euler(pende * 57, yaw * Mathf.Rad2Deg, 0); Bate(v.B, asa); var dobra = v.St == 2 && v.Pula > 0.28f ? new Vector3(0.5f, 1, 0.8f) : Vector3.one; v.B.A0.localScale = v.B.A1.localScale = dobra;
            }
        }
        // ---------- noite: estrelas cadentes e enxames de vagalumes ----------
        struct Cadente { public Vector3 P, V; public float T, L; } readonly Cadente[] _cs = new Cadente[8]; float _csT = 4; readonly Quadros _cad, _enx;
        void Noite(float dt, float t, float n, bool guerra, bool focado)
        {
            float k = guerra ? 0 : Mathf.Clamp01((n - 0.5f) * 3); _cad.Comeca(_m.Cam); if (k > 0)
            {
                var c = _m.Cam.transform; float tg = Mathf.Tan(_m.Cam.fieldOfView * 0.5f * Mathf.Deg2Rad); if ((_csT -= dt) <= 0) { bool chuva = Random.value < 0.25f; int q = chuva ? 6 : 1; _csT = 3.5f + Random.value * 5; for (int j = 0; j < _cs.Length && q > 0; j++) if (_cs[j].L <= 0) { float lado = Random.value < 0.5f ? 1 : -1; var d = c.forward + c.right * ((Random.value - 0.5f) * 1.7f * tg) + c.up * (tg * (0.86f + Random.value * 0.16f)); _cs[j] = new Cadente { P = c.position + d.normalized * 165, V = c.right * lado * (62 + Random.value * 28) - c.up * (14 + Random.value * 12), L = 1.1f + Random.value * 0.5f, T = chuva ? -q * 0.28f : 0 }; q--; } }
                for (int j = 0; j < _cs.Length; j++)
                {
                    var s = _cs[j]; if (s.L <= 0) continue; s.T += dt; if (s.T > s.L) { s.L = 0; _cs[j] = s; continue; } if (s.T > 0) { s.P += s.V * dt; float f = Mathf.Sin(s.T / s.L * Mathf.PI) * k; for (int g = 0; g < 7; g++) _cad.Risco(s.P - s.V * (0.075f * g), s.P - s.V * (0.075f * (g + 1)), 2.6f * (1 - g / 7f), new Color(0.75f, 0.93f, 1, f * (1 - g / 7f))); _cad.Poe(s.P, 8, 8, new Color(0.7f, 0.9f, 1, f)); _cad.Poe(s.P, 3.8f, 3.8f, new Color(1, 1, 1, f)); } _cs[j] = s;
                }
            }
            _cad.Fim(); _enx.Comeca(_m.Cam); k = guerra ? 0 : Mathf.Clamp01((n - 0.35f) * 3); if (k > 0) for (int e = 0; e < 4; e++)
                {
                    // cada enxame passeia devagar e pisca em onda, como se conversasse
                    float a = e * 1.57f + t * 0.035f * (e % 2 == 0 ? 1 : -1), r = 13 + e * 5 + Mathf.Sin(t * 0.21f + e) * 3; var o = Eixo.P(Mathf.Sin(a) * r, 2.6f + Mathf.Sin(t * 0.4f + e * 2) * 0.8f, Mathf.Cos(a) * r);
                    for (int j = 0; j < 14; j++) for (int g = 0; g < 3; g++) { float u = t - g * 0.13f, w = j * 2.4f, q = 1.2f + 2.6f * ((j * 7) % 14) / 14f; var p = o + new Vector3(Mathf.Sin(u * (0.7f + j % 3 * 0.2f) + w) * q, Mathf.Sin(u * 1.1f + w * 1.7f) * 1.5f, Mathf.Cos(u * (0.6f + j % 4 * 0.15f) + w * 1.3f) * q); float b = 0.25f + 0.75f * Mathf.Pow(0.5f + 0.5f * Mathf.Sin(t * 2.2f - j * 0.45f + e), 2), s = (0.75f + 0.5f * b) * (1 - g * 0.28f); _enx.Poe(p, s, s, new Color(0.8f, 1, 0.4f, b * k * (g == 0 ? 0.95f : 0.35f / g))); }
                }
            _enx.Fim();
        }
        // riscos de vento de desenho animado: correm por cima da mata na rajada e terminam num caracol
        struct Sopro { public Vector3 O; public float T, Dura, L, R, Fase; }
        const int Sopros = 7, Pts = 26; readonly Sopro[] _sp = new Sopro[Sopros]; readonly Vector3[] _fita = new Vector3[Pts]; readonly Quadros _sopro; float _spT; static readonly Vector3 DirVento = new Vector3(0.94f, 0, -0.34f);
        void Vento(float dt, bool para)
        {
            _sopro.Comeca(_m.Cam); if ((_spT -= dt) <= 0 && !para && _m.Rajada > 0.3f) for (int i = 0; i < Sopros; i++) if (_sp[i].T >= _sp[i].Dura)
                {
                    var c = _m.Cam.transform; var f = c.forward; f.y = 0; f = f.normalized; var l = new Vector3(f.z, 0, -f.x); float comp = 24 + Random.value * 14;
                    _sp[i] = new Sopro { O = f * (46 + Random.value * 34) + l * ((Random.value - 0.5f) * 90) - DirVento * (comp * 0.5f) + Vector3.up * (8.5f + Random.value * 7), Dura = 2.1f + Random.value * 0.8f, L = comp, R = 1.5f + Random.value * 1.1f, Fase = Random.value * 6 }; _spT = 0.22f + Random.value * 0.3f; break;
                }
            for (int i = 0; i < Sopros; i++)
            {
                var s = _sp[i]; if (s.T >= s.Dura) continue; s.T += dt; _sp[i] = s; float k = Mathf.Clamp01(s.T / s.Dura), cabeca = 1.45f * (1 - (1 - k) * (1 - k)), cauda = Mathf.Max(0, cabeca - 0.55f), ponta = Mathf.Min(1, cabeca); if (ponta - cauda < 0.02f) continue;
                for (int j = 0; j < Pts; j++)
                {
                    float u = Mathf.Lerp(cauda, ponta, j / (Pts - 1f)), reto = Mathf.Min(u, 0.68f) / 0.68f; var p = s.O + DirVento * (s.L * reto) + Vector3.up * (Mathf.Sin(reto * 5 + s.Fase) * 0.9f);
                    if (u > 0.68f) { float g = (u - 0.68f) / 0.32f, a = g * 5.2f, r = s.R * (1 - 0.55f * g); p += DirVento * (Mathf.Sin(a) * r) + Vector3.up * (s.R - Mathf.Cos(a) * r - (s.R - r) * (1 - g)); } _fita[j] = p;
                }
                _sopro.Fita(_fita, Pts, 0.62f, new Color(1, 1, 1, 0.85f * Mathf.Min(1, (1 - k) * 4)));
            }
            _sopro.Fim();
        }
        static void Bate(Bicho b, float a) { b.A0.localRotation = Eixo.XYZ(0, 0, -a); b.A1.localRotation = Eixo.XYZ(0, 0, a); }
        void Borboletas(float t, bool ve)
        {
            foreach (var b in _bor) { Ve(b.T, ve); if (!ve) continue; float u = t * b.Sp + b.Ph; b.T.localPosition = Eixo.P(b.X + Mathf.Sin(u) * 2.2f, 1 + Mathf.Sin(t * 2.3f + b.Ph) * 0.4f, b.Z + Mathf.Cos(u * 0.8f) * 2.2f); b.T.localRotation = Eixo.XYZ(0, Mathf.Atan2(Mathf.Cos(u), -0.8f * Mathf.Sin(u * 0.8f)), 0); Bate(b, 0.05f + 1.15f * Mathf.Abs(Mathf.Sin(t * 7 + b.Ph * 3))); }
        }
        void Fumaca(float dt, bool guerra)
        {
            if (!guerra) foreach (var h in _cham) if ((h.T -= dt) <= 0) { h.T = 0.45f; if (!TemCasa(h.Id)) continue; var b = System.Array.Find(_fum, x => x.Vida <= 0); if (b == null) continue; b.P = h.P; b.Vida = 1; b.Dx = (Random.value - 0.5f) * 0.6f; b.S = 0.35f + Random.value * 0.2f; }
            foreach (var p in _fum) { if (p.Vida > 0) p.Vida -= dt / 2.8f; bool v = p.Vida > 0 && !guerra; Ve(p.T, v); if (!v) continue; float k = 1 - p.Vida; p.T.localPosition = p.P + new Vector3(p.Dx * k * 3, k * 3.2f, -k * 0.8f); p.T.localScale = Vector3.one * (p.S * (0.6f + k * 1.6f) * Mathf.Min(1, p.Vida * 3)); p.T.localRotation = Eixo.XYZ(k * 2, k * 3, 0); }
        }
        void Longe(float t, float n, bool guerra, bool focado)
        {
            var a = _c.A; bool ve = !guerra; _vila.Comeca(_m.Cam); if (ve) for (int i = 0; i < a.fumos.Length * 2; i++)
            {
                int j = i / 6 * 3; float k = Mathf.Repeat(t * 0.12f + (i % 6) / 6f + j * 0.13f, 1), l = 1.1f + k * 3.1f; var cor = Color.Lerp(new Color(0.93f, 0.94f, 0.97f), new Color(0.45f, 0.48f, 0.6f), n); cor.a = Mathf.Sin(k * Mathf.PI) * 0.9f; _vila.Poe(new Vector3(a.fumos[j] + k * 3.5f + Mathf.Sin(k * 6 + i) * 0.6f, a.fumos[j + 1] + k * 9, a.fumos[j + 2] - k * 1.5f), l, l, cor);
            }
            _vila.Fim(); for (int i = 0; i < _espuma.Length; i++) { Ve(_espuma[i], ve); if (!ve) continue; int j = i * 5; float ph = a.espuma[j + 4], k = Mathf.Repeat(t * 1.6f + ph, 1); _espuma[i].localPosition = new Vector3(a.espuma[j], a.espuma[j + 1] + k * 1.2f, a.espuma[j + 2]); _espuma[i].localRotation = Eixo.XYZ(ph, t * 0.5f + ph, 0); _espuma[i].localScale = Vector3.one * (a.espuma[j + 3] * (0.6f + Mathf.Sin(k * Mathf.PI) * 0.6f)); }
            for (int i = 0; i < 4; i++) { Ve(_bal[i], ve && !focado); if (!ve || focado) continue; float b = La[i] + t * Ls[i]; _bal[i].localScale = Vector3.one * (6.5f + 0.6f * i) * Mathf.Max(0.001f, 1 - _m.VendoGigante); _bal[i].localPosition = Eixo.P(Mathf.Sin(b) * Lr[i], Lh[i] + TempoNoMundo.Morro(Lr[i]) + Mathf.Sin(t * 0.5f + i) * 2.5f, Mathf.Cos(b) * Lr[i]); _bal[i].localRotation = Eixo.XYZ(Mathf.Sin(t * 0.6f + i) * 0.04f, t * 0.1f + i, 0); }
            Ve(_dragao, ve); if (ve) { float d = t * 0.12f, b = Mathf.Sin(t * 3.2f) * 0.7f; _dragao.localPosition = new Vector3(a.dragao[0], a.dragao[1] + Mathf.Sin(t * 0.6f) * 4, a.dragao[2]) + Eixo.P(Mathf.Cos(d) * DR, 0, Mathf.Sin(d) * DR); _dragao.localRotation = Eixo.XYZ(Mathf.Sin(t * 0.6f + 1) * 0.12f, Mathf.Atan2(-Mathf.Sin(d), Mathf.Cos(d)), -0.35f); if (_da0 != null) _da0.localRotation = Eixo.XYZ(0, 0, -b); if (_da1 != null) _da1.localRotation = Eixo.XYZ(0, 0, b); }
            // os postes acendem um a um quando escurece
            _post.Comeca(_m.Cam); if (n > 0.3f) for (int i = 0; i + 3 < a.postes.Length; i += 4)
                {
                    float px = a.postes[i], pz = a.postes[i + 2], r = px * px + pz * pz; if (r < 6400 && r > (_m.Muro - 2) * (_m.Muro - 2)) continue; float h = Mathf.Repeat(px * 0.37f + pz * 0.71f, 1), k = Mathf.Clamp01((n - 0.32f - 0.3f * h) * 8); if (k <= 0) continue;
                    k *= (0.93f + 0.07f * Mathf.Sin(t * (2 + 3 * h) + h * 40)) * (guerra ? 0.6f : 1); var p = new Vector3(px, a.postes[i + 1], pz); p += (_m.Cam.transform.position - p).normalized * 0.8f; float s = a.postes[i + 3] * 0.55f; _post.Poe(p, s, s, new Color(1, 0.62f, 0.2f, 0.34f * k)); _post.Poe(p, s * 0.3f, s * 0.3f, new Color(1, 0.9f, 0.6f, 0.8f * k));
                }
            _post.Fim(); _luz.Comeca(_m.Cam); float o = Mathf.Min(1, 2.2f * n); if (ve && o > 0.02f) { Color32 k = new Color(1, 0.8f, 0.42f, o); for (int i = 0; i + 2 < a.luzes.Length; i += 3) _luz.Poe(new Vector3(a.luzes[i], a.luzes[i + 1], a.luzes[i + 2]), 3.2f, 3.2f, k); } _luz.Fim();
        }
        void Chao()
        {
            _somb.Comeca(_m.Cam); Color32 s = new Color(0.03f, 0.02f, 0.12f, 0.8f); foreach (var v in _m.Sombras) _somb.Deita(new Vector3(v.x, v.y, v.z), new Vector3(v.w * 1.25f, 0, 0), new Vector3(0, 0, v.w * 1.25f), s); _m.Sombras.Clear(); _somb.Fim();
        }
        void Poeira(float dt, float t, float n, bool guerra)
        {
            _gr += ((0.35f + 0.65f * n) * (1 - _m.Alto) - _gr) * Mathf.Min(1, dt * 3); _poeira.Comeca(_m.Cam); if (_gr > 0.02f) for (int i = 0; i < 70; i++)
                {
                    float x = i / 70f, y = i * 0.618f % 1, z = i * 0.383f % 1, k = Mathf.Repeat(y + t * (0.018f + 0.02f * z), 1), a = x * 40 + t * (0.12f + 0.1f * z) + k * 3, r = 6 + 12 * z + Mathf.Sin(t * 0.5f + x * 50) * 0.8f, v = Mathf.Sin(k * Mathf.PI) * (0.6f + 0.4f * Mathf.Sin(t * 2.5f + x * 90)) * _gr, s = 0.45f + 0.45f * x; _poeira.Poe(Eixo.P(Mathf.Sin(a) * r, 1 + k * (_m.TH + 8), Mathf.Cos(a) * r), s, s, z < 0.45f ? new Color(0.5f, 1, 0.9f, v) : z < 0.8f ? new Color(1, 0.86f, 0.45f, v) : new Color(0.8f, 0.62f, 1, v));
                }
            // coroa da série: um brilho dourado girando sobre o chapéu a cada 5 toques seguidos
            _coroa.Comeca(_m.Cam); int q = Mathf.Min(10, (int)(_c1 * 10 + 0.02f)); if (!guerra && q > 0 && Cabeca != null) { var o = Cabeca(); for (int i = 0; i < q; i++) { float a = t * 1.8f + i * 6.2832f / q, s = 0.75f + 0.15f * Mathf.Sin(t * 6 + i * 2); var l = o + new Vector3(Mathf.Cos(a) * 0.85f, 3.1f + 0.06f * Mathf.Sin(t * 3 + i), Mathf.Sin(a) * 0.85f); _coroa.Poe(l, s, s, new Color(1, 0.7f, 0.12f, 1)); _coroa.Poe(l, s * 0.45f, s * 0.45f, new Color(1, 0.97f, 0.75f, 1)); } }
            _coroa.Fim(); _poeira.Fim();
        }
    }
}
