using System;
using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    [Serializable] public class CParte { public string vila, nome, tipo; public int nivel; public float x, y, z, k, sp; }
    [Serializable] public class CLugar { public string id; public float a, x, y, z, s = 1; }

    /// <summary>O Reino Vivo em volta da torre: vilarejos e a névoa, carroças, praças dos reinos, cavaleiros, flechas e a batalha da Fortaleza Sombria.</summary>
    public class ReinoNoMundo
    {
        class Parte { public CParte D; public Transform T; public float Fase; public bool Bateu; }
        class Vilarejo { public string Id; public CLugar L; public Transform T; public readonly Transform[] Camada = new Transform[6]; public readonly List<Parte> Partes = new List<Parte>(); public int Nivel = -1; public Transform Sobe; public float TS, Nevoa = -1; public Carroca C = new Carroca(); }
        class Carroca { public Transform T, Cabeca, Rodas, Rabo, Icone; public readonly Transform[] Perna = new Transform[4]; public string St = "fora"; public float Tempo, Andou, V, Vira, R; public Vector3 P; }
        /// <summary>Onde estão agora as carroças dos vilarejos: quem anda na estrada abre passagem para elas.</summary>
        public static readonly List<Vector3> NaEstrada = new List<Vector3>();
        class Praca { public CLugar L; public Transform T; public readonly Transform[] Camada = new Transform[6]; public int N = -1; }
        class Flecha { public Transform T; public Inimigo E; public double Dano; public float Tempo; public Vector3 De; public float Arco; public bool Livre = true; }
        class Orbe { public Transform T, Bola, Anel, Miolo; public Material M; public bool On, Ouro; public float Tempo, Vida, X, Y, Anda; public int Duro; public Vector3 P; }

        readonly Cena _c; readonly Transform _raiz, _fixo; readonly Mundo _m; readonly Efeitos _ef; readonly Economia _e; readonly Batalha _b; readonly Mago _mago; readonly Dictionary<string, CLugar> _lugar = new Dictionary<string, CLugar>();
        readonly Vilarejo[] _v; readonly Praca[] _p; readonly List<Transform> _nevoa = new List<Transform>(); float _t;
        static Color H(string h) { return ColorUtility.TryParseHtmlString(h, out var c) ? c : Color.white; }
        static readonly Color Roxo = H("#c98aff"), Ouro = H("#ffd36a"), Verde = H("#7fe3d4"), Rubro = H("#ff8a9a"), Alarme = H("#ff3a5a"); const float Mata = Mundo.Mata, E = Mundo.E;
        /// <summary>A muralha já está de pé e parada?</summary>
        public Func<bool> MuroPronto; public Action<string> Toca; public Action AoCercoMudar; public Action<bool> AoCercoAcabar; public Action<int> AoVencerTorre; public Action AoCavaleiros; public Action<Color, float> Clarao;

        public ReinoNoMundo(Cena c, Transform raiz, Mundo m, Efeitos ef, Economia e, Batalha b, Mago mago)
        {
            _c = c; _raiz = raiz; _m = m; _ef = ef; _e = e; _b = b; _mago = mago; _fixo = new GameObject("Reino Vivo").transform; _fixo.SetParent(raiz, false); foreach (var l in c.A.lugares) _lugar[l.id] = l;
            _v = new Vilarejo[e.D.vilas.Length]; for (int i = 0; i < _v.Length; i++) { var v = _v[i] = new Vilarejo { Id = e.D.vilas[i].id }; v.L = _lugar[v.Id]; v.T = Ponto(v.L); }
            _p = new Praca[e.D.reinos.Length]; for (int i = 0; i < _p.Length; i++) { _p[i] = new Praca { L = _lugar[e.D.reinos[i].id] }; _p[i].T = Ponto(_p[i].L); }
            _fort = Ponto(_lugar["fortaleza"]); _vivo = new MundoVivo(c, raiz, m, ef, _fort.position); _arq = new ArqueirosNoMuro(c, raiz, m); foreach (var r in c.A.rotas) if (_lugar.ContainsKey(r.id)) _trilho[r.id] = new Trilho(r.p);
        }
        readonly MundoVivo _vivo; readonly ArqueirosNoMuro _arq; readonly Dictionary<string, Trilho> _trilho = new Dictionary<string, Trilho>();
        Transform Ponto(CLugar l) { var t = new GameObject(l.id).transform; t.SetParent(_fixo, false); t.localPosition = Eixo.P(l.x, l.y, l.z); t.localRotation = Eixo.XYZ(0, l.a, 0); t.localScale = Vector3.one * l.s; return t; }
        /// <summary>Um ponto do lugar, nos eixos do original (x para o lado, y para cima, z para longe da torre).</summary>
        public Vector3 Em(string id, float x, float y, float z) { var l = _lugar[id]; float s = Mathf.Sin(l.a), c = Mathf.Cos(l.a); x *= l.s; y *= l.s; z *= l.s; return Eixo.P(l.x + x * c + z * s, l.y + y, l.z - x * s + z * c); }
        int Qual(string id) { return Array.FindIndex(_v, v => v.Id == id); }

        // ---------- a câmera de perto ----------
        public string Foco { get; private set; } = "";
        public void Foca(string id)
        {
            if (_b.Ativa) return; Foco = id; int i = Qual(id), n = i >= 0 ? _e.R.vilas[i].nivel : 0; bool fort = id == "fortaleza"; var l = _lugar[id];
            _m.Aproxima(new Vector3(l.x, l.y, l.z), l.a, (fort ? 44 : i < 0 ? 24 : n >= 5 ? 33 : 28) * l.s, fort ? 0.24f : i < 0 ? 0.36f : 0.5f, (fort ? 21 : i < 0 ? 8 : n >= 5 ? 6.5f : 3) * l.s, fort);
        }
        public void Solta() { if (Foco == "") return; Foco = ""; _m.Afasta(); if (Cerco) LimpaCerco(false); }

        // ---------- vilarejos ----------
        static void Poe(Transform t, bool sim) { if (t != null && t.gameObject.activeSelf != sim) t.gameObject.SetActive(sim); }
        void Mostra(Vilarejo v, int n)
        {
            v.Nivel = n; for (int i = 0; i < 6; i++) { bool sim = n == 0 ? i == 0 : i > 0 && i <= n; if (sim && v.Camada[i] == null) v.Camada[i] = _c.Monta(_c.Raiz["vila_" + v.Id + "_" + i], v.T); Poe(v.Camada[i], sim); }
            foreach (var d in _c.A.partes) if (d.vila == v.Id && d.nivel <= n && !v.Partes.Exists(p => p.D == d)) { var t = _c.Monta(_c.Raiz[d.nome], v.T); t.localPosition = Eixo.P(d.x, d.y, d.z); t.localScale = Vector3.one * d.k; v.Partes.Add(new Parte { D = d, T = t }); } foreach (var p in v.Partes) Poe(p.T, p.D.nivel <= n);
        }
        Transform _raio, _raioDentro; Material _mRaio; int _raioDe = -1; float _raioT; bool _raioOk; public bool Obra { get { return _raioDe >= 0; } }
        Transform Cilindro(string nome, Transform pai, Color cor, bool vidro, out Material m)
        {
            var g = GameObject.CreatePrimitive(PrimitiveType.Cylinder); g.name = nome; UnityEngine.Object.Destroy(g.GetComponent<Collider>()); g.transform.SetParent(pai, false); m = _c.Simples("Chapado"); m.SetColor("_Cor", cor); if (vidro) { m.SetFloat("_ZW", 0); m.SetFloat("_De", (float)UnityEngine.Rendering.BlendMode.SrcAlpha); m.SetFloat("_Para", (float)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha); m.renderQueue = 3000; }
            var r = g.GetComponent<MeshRenderer>(); r.sharedMaterial = m; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = false; return g.transform;
        }
        void Raio(Vector3 a, Vector3 b, float w) { var d = b - a; float l = Mathf.Max(0.01f, d.magnitude); _raio.position = (a + b) / 2; _raio.rotation = Quaternion.FromToRotation(Vector3.up, d / l); _raio.localScale = new Vector3(w * 2, l / 2, w * 2); }
        void FazRaio(Color c) { if (_raio == null) { _raio = Cilindro("raio do cajado", _raiz, c, true, out _mRaio); _raioDentro = Cilindro("miolo do raio", _raio, Color.white, false, out var _); _raioDentro.localScale = new Vector3(0.45f, 1, 0.45f); } c.a = 0.9f; _mRaio.SetColor("_Cor", c); Poe(_raio, true); }
        /// <summary>O raio sai do cajado, a névoa some e as peças novas surgem por magia.</summary>
        public void Cresce(int i) { var v = _v[i]; if (v.Sobe != null) { v.Sobe.localScale = Vector3.one; v.Sobe = null; } if (v.Nivel < 0) Mostra(v, _e.R.vilas[i].nivel - 1); _raioDe = i; _raioT = 0; _raioOk = false; FazRaio(H(_e.D.vilas[i].brilho)); _mago.Magia(); }
        void Vilas(float dt)
        {
            for (int i = 0; i < _v.Length; i++)
            {
                var v = _v[i]; int n = _e.R.vilas[i].nivel; if (v.Nivel != n && _raioDe != i && v.Sobe == null) Mostra(v, n); var cor = H(_e.D.vilas[i].brilho);
                foreach (var p in v.Partes)
                {
                    if (!p.T.gameObject.activeSelf) continue; p.Fase += dt * p.D.sp; if (p.D.tipo == "pas") p.T.localRotation = Eixo.XYZ(0, 0, p.Fase);
                    else if (p.D.tipo == "martelo") { float c = _t * 0.55f % 1, a = c < 0.7f ? c / 0.7f : 1 - (c - 0.7f) / 0.12f; p.T.localRotation = Eixo.XYZ(0, 0, c > 0.82f ? 1.5f : 1.5f - 1.35f * Mathf.Max(0, a)); if (c > 0.82f && !p.Bateu) { p.Bateu = true; if (Foco == v.Id) _ef.Estoura(Em(v.Id, 0, 3.4f, 1.6f), 10, Ouro); } if (c < 0.5f) p.Bateu = false; }
                    else p.T.localRotation = Eixo.XYZ(0, Mathf.Sin(_t * 2.2f) * 0.25f, 0);
                }
                if (v.Sobe != null) { v.TS += dt; float k = Mathf.Min(1, v.TS / 1.3f), y = Mathf.Max(0.01f, 1 - Mathf.Pow(1 - k, 3) * Mathf.Cos(k * 9)); v.Sobe.localScale = new Vector3(1, y, 1); if (UnityEngine.Random.value < dt * 14) _ef.Estoura(Em(v.Id, (UnityEngine.Random.value - 0.5f) * 28, 1 + UnityEngine.Random.value * 4, (UnityEngine.Random.value - 0.5f) * 22), 5, cor); if (k >= 1) { v.Sobe.localScale = Vector3.one; v.Sobe = null; Gente(""); } }
            }
            if (_raioDe >= 0)
            {
                _raioT += dt; var v = _v[_raioDe]; Vector3 a = _mago.PontaDoCajado, b = Em(v.Id, 0, 3, 0); Raio(a, Vector3.Lerp(a, b, Mathf.Min(1, _raioT / 0.35f)), 1.6f * (1 + Mathf.Sin(_t * 40) * 0.2f) * (_raioT > 1.1f ? Mathf.Max(0.01f, 1 - (_raioT - 1.1f) / 0.4f) : 1));
                if (_raioT > 0.35f && !_raioOk) { _raioOk = true; int n = _e.R.vilas[_raioDe].nivel; Mostra(v, n); v.Sobe = v.Camada[n]; v.TS = 0; v.Sobe.localScale = new Vector3(1, 0.01f, 1); _ef.Estoura(Em(v.Id, 0, 2, 0), 60, H(_e.D.vilas[_raioDe].brilho)); Toca?.Invoke("surge"); }
                if (_raioT > 1.5f) { _raioDe = -1; Poe(_raio, false); }
            }
        }
        void Nevoa(float dt)
        {
            int q = 0; foreach (var v in _v)
            {
                float alvo = v.Nivel == 0 ? 1 : 0; v.Nevoa = v.Nevoa < 0 ? alvo : v.Nevoa + (alvo - v.Nevoa) * Mathf.Min(1, dt * 2.2f); if (v.Nevoa <= 0.02f) continue;
                for (int j = 0; j < 14; j++)
                {
                    if (q >= _nevoa.Count) _nevoa.Add(_c.Monta(_c.Raiz["nevoa"], _fixo)); var t = _nevoa[q++]; Poe(t, true); float a = j * 2.399f + _t * 0.03f, r = 5 + j * 3.7f % 15, s = (1.7f + j % 4 * 0.7f) * v.Nevoa * v.L.s;
                    t.localPosition = Em(v.Id, Mathf.Sin(a) * r, 1.4f + j % 3 * 1.5f + Mathf.Sin(_t * 0.5f + j) * 0.5f, Mathf.Cos(a) * r); t.localRotation = Eixo.XYZ(0, j, 0); t.localScale = new Vector3(s * 1.7f, s * 1.3f, s * 1.7f);
                }
            }
            for (; q < _nevoa.Count; q++) Poe(_nevoa[q], false);
        }

        // ---------- moradores: só existem quando a câmera está perto ----------
        readonly List<Transform> _gente = new List<Transform>(); string _genteDe = "";
        void Gente(string id) { if (_genteDe == id) return; _genteDe = id; foreach (var t in _gente) UnityEngine.Object.Destroy(t.gameObject); _gente.Clear(); int i = Qual(id); if (i < 0 || _e.R.vilas[i].nivel < 1) return; for (int k = 0; k < 2 + _e.R.vilas[i].nivel * 2; k++) { var t = _c.Monta(_c.Raiz["morador_" + id], _fixo); t.localScale = Vector3.one * 0.95f * _lugar[id].s; _gente.Add(t); } }
        void Andam()
        {
            Gente(Foco != "" && Qual(Foco) >= 0 && !(_raioDe >= 0 && _v[_raioDe].Id == Foco) ? Foco : _m.PertoDoLugar > 0.05f && Foco == "" ? _genteDe : ""); if (_gente.Count == 0) return; float la = _lugar[_genteDe].a;
            for (int i = 0; i < _gente.Count; i++) { float s = (i % 2 == 1 ? 1 : -1) * (0.12f + i % 3 * 0.05f), a = i * 2.4f + _t * s, r = (3.2f + i * 1.7f % 5.5f) * (1 + 0.15f * Mathf.Sin(_t * 0.4f + i)); _gente[i].localPosition = Em(_genteDe, Mathf.Sin(a) * r * 1.1f, 0.15f + Mathf.Abs(Mathf.Sin(_t * 6 + i)) * 0.18f, -4 - Mathf.Cos(a) * r * 0.75f); _gente[i].localRotation = Eixo.XYZ(0, la - a - (s > 0 ? Mathf.PI / 2 : -Mathf.PI / 2) + Mathf.PI, 0); }
        }

        // ---------- carroças: vêm da floresta até a muralha, esperam o toque e voltam para casa ----------
        // entre as duas torres da muralha mais perto da estrada, para nenhuma tampar o cavalo
        float Vaga(float a)
        {
            float R = Mathf.Max(20, _m.Muro / E), meia = 3.5f / R, volta = Mathf.PI * 2 - 2 * meia, dir = 9, esq = -9; int n = Mathf.Max(4, Mathf.RoundToInt(volta * R / 34));
            for (int t = 0; t <= n; t++) { float d = Eixo.Volta((t == 0 ? meia + 2.6f / R : t == n ? -meia - 2.6f / R : meia + t / (float)n * volta) - a); if (d > 0) dir = Mathf.Min(dir, d); else esq = Mathf.Max(esq, d); } return dir < 9 && esq > -9 ? (dir + esq) / 2 : 0;
        }
        void Carrocas(float dt)
        {
            NaEstrada.Clear();
            for (int i = 0; i < _v.Length; i++)
            {
                var v = _v[i]; var C = v.C; int n = _e.R.vilas[i].carrocas; float a = v.L.a; if (C.St == "fora") { if (n < 1 || Obra) { Poe(C.T, false); Poe(C.Icone, false); continue; } if (C.T == null) FazCarroca(v); C.St = "vem"; C.Tempo = 0; C.Vira = 0; C.R = Mata - 1; }
                // a estrada vai do castelo até a praça do vilarejo: a carroça anda por ela de verdade, na subida e nas curvas
                var tr = _trilho[v.Id]; float r1 = _m.Muro + 12, perto = tr.NoRaio(r1), longe = tr.L - 13; if (C.St == "vem" && C.Tempo == 0) C.R = longe; C.Tempo += dt; if (n < 1 && C.St != "sai") { C.St = "sai"; C.Tempo = 0; }
                float vel = 9 * Mathf.Clamp01(C.St == "sai" ? (C.Tempo - 0.9f) * 0.6f : 0.25f + C.Tempo * 0.5f); // ao ser recebida, para onde está, dá meia-volta e segue para casa
                 if (C.St == "vem") { vel *= Mathf.Clamp((C.R - perto) / 10, 0.2f, 1); C.R -= vel * dt; if (C.R <= perto) { C.R = perto; C.St = "para"; } } else if (C.St == "sai") { C.R += vel * dt; if (C.R >= longe) { C.St = "fora"; Poe(C.T, false); Poe(C.Icone, false); continue; } } else C.R = perto;
                bool anda = C.St != "para"; Poe(C.T, true); C.V += ((anda ? 1 : 0) - C.V) * Mathf.Min(1, dt * 5); if (anda) C.Andou += vel * dt / 1.8f; float d = C.Andou, z = C.V;
                C.Rodas.localRotation = Eixo.XYZ(d / 0.99f, 0, 0); for (int p = 0; p < 4; p++) C.Perna[p].localRotation = Eixo.XYZ(Mathf.Sin(d * 2.1f + (p == 0 || p == 3 ? 0 : Mathf.PI)) * 0.5f * z, 0, 0); C.Cabeca.localRotation = Eixo.XYZ(z * Mathf.Sin(d * 4.2f) * 0.07f + (1 - z) * (0.05f + Mathf.Pow(Mathf.Max(0, Mathf.Sin(_t * 0.7f)), 6) * 0.35f), (1 - z) * Mathf.Sin(_t * 0.43f) * 0.22f, 0); C.Rabo.localRotation = Eixo.XYZ(-0.12f - z * 0.25f, 0, Mathf.Sin(_t * (2 + z * 3)) * 0.22f);
                // perto da muralha desvia para o meio de duas torres, para nenhuma tampar o cavalo
                Vector3 Chao(float q) { var p = tr.Em(q); float k = Mathf.Clamp01(1 - (q - perto) / 38); return Quaternion.Euler(0, -Vaga(a) * k * k * (3 - 2 * k) * Mathf.Rad2Deg, 0) * p; }
                var aqui = Chao(C.R); var frente = Chao(C.R + 3) - Chao(Mathf.Max(perto, C.R - 3)); if (C.St != "sai") frente *= -1; C.Vira += Mathf.Clamp((C.St == "para" ? 1.05f : 0) - C.Vira, -dt * 2, dt * 2); var giro = Quaternion.LookRotation(frente.normalized * -1); if (C.Tempo <= dt && C.St == "vem") C.T.localRotation = giro;
                C.P = aqui + Vector3.up * (0.12f + z * Mathf.Abs(Mathf.Sin(d * 2.1f)) * 0.1f); C.T.localPosition = C.P; NaEstrada.Add(C.P); C.T.localRotation = Quaternion.Slerp(C.T.localRotation, giro * Quaternion.Euler(0, -C.Vira * Mathf.Rad2Deg, 0), Mathf.Min(1, dt * 3.5f)); C.T.localScale = Vector3.one * (2.1f * Mathf.Clamp01(0.05f + (longe - C.R) / 6));
                Poe(C.Icone, C.St != "sai"); C.Icone.position = C.P + Vector3.up * (2.2f * (5.9f + Mathf.Sin(_t * 2.6f) * 0.3f)); C.Icone.rotation = _m.Cam.transform.rotation;
            }
        }
        void FazCarroca(Vilarejo v)
        {
            var C = v.C; var mapa = new Dictionary<int, Transform>(); C.T = _c.Monta(_c.Raiz["carroca_" + v.Id], _raiz, mapa); foreach (var x in mapa.Values) switch (x.name) { case "cabeca": C.Cabeca = x; break; case "rodas": C.Rodas = x; break; case "rabo": C.Rabo = x; break; default: if (x.name.StartsWith("perna", StringComparison.Ordinal)) C.Perna[x.name[5] - '0'] = x; break; }
            var g = new GameObject("carga"); C.Icone = g.transform; C.Icone.SetParent(_raiz, false); C.Icone.localScale = Vector3.one * 5.2f; g.AddComponent<MeshFilter>().sharedMesh = _c.Quadro(); var m = _c.Simples("Magia"); m.SetTexture("_MainTex", Resources.Load<Texture2D>("Efeitos/carga_" + v.Id)); m.renderQueue = 3100; var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = m; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        }
        /// <summary>Onde está a carroça parada ou chegando, se dá para receber.</summary>
        public bool Carga(int i, out Vector3 p) { var C = _v[i].C; p = C.P; return C.T != null && C.T.gameObject.activeSelf && C.St != "sai" && C.St != "fora" && _e.R.vilas[i].carrocas > 0; }
        public Vector3 Recebida(int i)
        {
            var C = _v[i].C; var cor = H(_e.D.vilas[i].brilho); if (C.T == null || !C.T.gameObject.activeSelf) return Vector3.zero; var p = C.P + Vector3.up * 2.5f; _ef.Estoura(p, 24, cor); _ef.Voa(p, _mago.PontaDoCajado, cor, 0.7f, () => _ef.Estoura(_mago.PontaDoCajado, 10, cor)); if (C.St != "sai") { C.St = "sai"; C.Tempo = 0; } return p;
        }

        // ---------- praças dos reinos e a fortaleza ----------
        readonly Transform _fort; readonly Transform[] _torre = new Transform[5], _toco = new Transform[5]; Transform _base, _alva; int _torres = -1; Transform _cai; float _caiT; int _caiDe;
        void Pracas()
        {
            for (int i = 0; i < _p.Length; i++) { int n = _e.ReinosAbertos ? _e.R.amigos[i].coracoes : -1; var p = _p[i]; if (n == p.N) continue; p.N = n; for (int k = 0; k < 6; k++) { if (k <= n && p.Camada[k] == null) p.Camada[k] = _c.Monta(_c.Raiz["praca_" + p.L.id + "_" + k], p.T); Poe(p.Camada[k], k <= n); } }
            if (_torres == _e.R.torres) return; _torres = _e.R.torres; bool fim = _torres >= 5; if (fim) { if (_alva == null) _alva = _c.Monta(_c.Raiz["fort_alvorada"], _fort); } else if (_base == null) _base = _c.Monta(_c.Raiz["fort_base"], _fort); Poe(_alva, fim); Poe(_base, !fim);
            for (int i = 0; i < 5; i++) { bool de = !fim && i >= _torres, ca = !fim && i < _torres; if (de && _torre[i] == null) _torre[i] = Torre("fort_torre_" + i, i); if (ca && _toco[i] == null) _toco[i] = Torre("fort_toco_" + i, i); if (_torre[i] != _cai) Poe(_torre[i], de); Poe(_toco[i], ca); }
        }
        float TX(int i) { return _c.A.torres[i * 4]; } float TZ(int i) { return _c.A.torres[i * 4 + 1]; } float TH(int i) { return _c.A.torres[i * 4 + 2]; }
        Transform Torre(string nome, int i) { var t = _c.Monta(_c.Raiz[nome], _fort); t.localPosition = Eixo.P(TX(i), 0, TZ(i)); return t; }
        void Cai(float dt)
        {
            if (_cai == null) return; _caiT += dt; float k = Mathf.Min(1, _caiT / 2.2f); _cai.localRotation = Eixo.XYZ(k * k * 0.5f, 0, k * k * 0.35f); _cai.localPosition = Eixo.P(TX(_caiDe), -k * k * (TH(_caiDe) + 6), TZ(_caiDe));
            if (UnityEngine.Random.value < dt * 20) { int q = UnityEngine.Random.Range(0, 3); _ef.Estoura(Em("fortaleza", TX(_caiDe) + (UnityEngine.Random.value - 0.5f) * 8, 2 + UnityEngine.Random.value * 14, TZ(_caiDe) - 4), 8, q == 0 ? Roxo : q == 1 ? H("#fff1a8") : Verde); } if (k >= 1) { Poe(_cai, false); _cai = null; }
        }

        // ---------- fogos de agradecimento ----------
        string _fogos = ""; int _nFogos; float _tFogos; static readonly Color[] CorFogos = { H("#ffd36a"), H("#ff7ab0"), H("#7fe3d4"), H("#8fe39a") };
        public void Fogos(string id, int n) { _fogos = id; _nFogos = n; _tFogos = 0; }
        void PassoDosFogos(float dt) { if (_nFogos <= 0 || (_tFogos -= dt) > 0) return; _tFogos = 0.22f; var p = Foco == _fogos ? Em(_fogos, (UnityEngine.Random.value - 0.5f) * 18, 12 + UnityEngine.Random.value * 6, 2) : new Vector3((UnityEngine.Random.value - 0.5f) * 8, _m.TH + 6 + UnityEngine.Random.value * 4, (UnityEngine.Random.value - 0.5f) * 8); _ef.Estoura(p, 26, CorFogos[_nFogos-- % 4]); }

        // ---------- na horda: rajadas dos arqueiros e a volta dos cavaleiros ----------
        readonly List<Flecha> _fl = new List<Flecha>(); float _flT = 2; readonly List<Transform> _cav = new List<Transform>(); readonly HashSet<Inimigo> _cavFeito = new HashSet<Inimigo>(); float _cavT; int _cavN; bool _cavOk, _cavVem;
        static Vector3 No(Inimigo e, float y) { return Eixo.P((float)e.X, y, (float)e.Z) * E; }
        void Flechas(float dt)
        {
            if (!_b.Ativa) { foreach (var f in _fl) if (!f.Livre) { f.Livre = true; Poe(f.T, false); } _flT = 2; return; }
            if (_b.Inimigos.Count > 0 && _e.R.flechas > 0 && (_flT -= dt) <= 0)
            {
                _flT = (float)Economia.FlechaCada; var L = _b.Inimigos.FindAll(e => e.Vivo); L.Sort((x, y) => x.Dist.CompareTo(y.Dist)); double dano = 0; int q = L.Count == 0 ? 0 : _e.Rajada(out dano); for (int i = 0; i < q; i++)
                { var f = _fl.Find(x => x.Livre); if (f == null) _fl.Add(f = new Flecha { T = _c.Monta(_c.Raiz["tiro_flecha"], _raiz) }); float a = _lugar["arqueiros"].a + (i - q / 2f) * 0.06f; f.Livre = false; f.E = L[i % L.Count]; f.Dano = dano; f.Tempo = -0.09f * i; f.De = _arq.Tem ? _arq.Atira(No(f.E, 1), i) : Eixo.P(Mathf.Sin(a) * 88, 16, Mathf.Cos(a) * 88) * E; f.Arco = _arq.Tem ? 0.14f * (f.De - No(f.E, 1)).magnitude : 14 * E; f.T.localScale = Vector3.one * 2.1f * E; Poe(f.T, false); }
            }
            foreach (var f in _fl)
            {
                if (f.Livre) continue; f.Tempo += dt; float k = Mathf.Clamp01(f.Tempo / 1.1f); if (!f.E.Vivo && k < 0.8f) { var o = _b.Inimigos.Find(e => e.Vivo); if (o != null) f.E = o; } Poe(f.T, f.Tempo > 0); var p = No(f.E, 1.2f); Vector3 Voo(float u) { return Vector3.Lerp(f.De, p, u) + Vector3.up * (Mathf.Sin(u * Mathf.PI) * f.Arco); }
                f.T.localPosition = Voo(k); if (k < 0.97f) { var d = Voo(k + 0.03f) - f.T.localPosition; if (d.sqrMagnitude > 1e-6f) f.T.localRotation = Quaternion.FromToRotation(new Vector3(0, 0, -1), d.normalized); } if (k < 1) continue; f.Livre = true; Poe(f.T, false); _ef.Estoura(p, 6, H("#d8ff9a")); _b.Ajuda(f.E, f.Dano);
            }
        }
        void Cavaleiros(float dt)
        {
            if (!_b.Ativa) { _cavOk = false; if (_cavVem) { _cavVem = false; foreach (var t in _cav) Poe(t, false); } return; } int c = _e.Coracoes("rubro"); float SR = _m.Muro / E + 6, a0 = _lugar["rubro"].a;
            if (c > 0 && !_cavOk && !_cavVem && _b.Escudo > 0 && _b.Escudo < _e.EscudoMax * 0.4 && _b.Inimigos.Count > 0) { _cavOk = _cavVem = true; _cavT = 0; _cavN = 2 + c; _cavFeito.Clear(); while (_cav.Count < _cavN) { var t = _c.Monta(_c.Raiz["cavaleiro"], _raiz); t.localScale = Vector3.one * 1.9f * E; _cav.Add(t); } AoCavaleiros?.Invoke(); }
            if (!_cavVem) return; _cavT += dt; float ang = _cavT * 1.25f; for (int i = 0; i < _cav.Count; i++) { Poe(_cav[i], i < _cavN); if (i >= _cavN) continue; float a = a0 + ang - i * 0.13f, r = SR + 5 + i % 2 * 3 + Mathf.Max(0, 1 - _cavT / 0.8f) * 26 + Mathf.Max(0, _cavT - 5.2f) * 14; _cav[i].localPosition = Eixo.P(Mathf.Sin(a) * r, Mathf.Abs(Mathf.Sin(_t * 11 + i)) * 0.5f, Mathf.Cos(a) * r) * E; _cav[i].localRotation = Eixo.XYZ(Mathf.Sin(_t * 11 + i) * 0.08f, a - Mathf.PI / 2, 0); }
            foreach (var e in _b.Inimigos.ToArray()) { if (_cavFeito.Contains(e) || !e.Vivo || Mathf.Repeat((float)e.Ang - a0, 6.2832f) > ang) continue; _cavFeito.Add(e); if (new Vector2((float)e.X, (float)e.Z).magnitude >= SR + 24) continue; _ef.Estoura(No(e, 1.5f), 8, Rubro); _b.Ajuda(e, _e.DanoDoRaio * 0.2 * c); }
            if (_cavT > 6.6f) { _cavVem = false; foreach (var t in _cav) Poe(t, false); }
        }

        // ---------- batalha da Fortaleza Sombria: o raio acerta a torre; toque nos orbes antes que disparem ----------
        public bool Cerco { get; private set; } public int CercoTorre { get; private set; } public int CercoVidas { get; private set; } public int CercoVidasMax { get; private set; } public int CercoFeitos { get; private set; } public int CercoMeta { get { return Economia.CercoToques[CercoTorre]; } }
        readonly List<Orbe> _orbes = new List<Orbe>(); float _cProx, _cFim, _cPulo; int _cN; public bool Caindo { get { return _cai != null; } }
        public bool ComecaCerco()
        {
            if (Cerco || !_e.FortalezaAberta || _e.R.torres >= 5 || _b.Ativa || _cai != null || _m.EhNoite || Obra) return false; Cerco = true; CercoTorre = _e.R.torres; CercoFeitos = 0; CercoVidas = CercoVidasMax = _e.Protecoes; _cProx = 1.6f; _cFim = 0; _cN = 0; Foca("fortaleza"); _m.Preso = true; FazRaio(Verde);
            while (_orbes.Count < 5)
            {
                var o = new Orbe(); var mapa = new Dictionary<int, Transform>(); o.T = _c.Monta(_c.Raiz["orbe_sombrio"], _raiz, mapa); foreach (var x in mapa.Values) { if (x.name == "bola") o.Bola = x; if (x.name == "anel") o.Anel = x; if (x.name == "miolo") o.Miolo = x; } var r = o.Bola.GetComponent<MeshRenderer>(); var l = r.sharedMaterials; o.M = l[0] = new Material(l[0]); r.sharedMaterials = l; Poe(o.T, false); _orbes.Add(o);
            }
            AoCercoMudar?.Invoke(); return true;
        }
        void LimpaCerco(bool venceu) { Cerco = false; _m.Preso = false; foreach (var o in _orbes) { o.On = false; Poe(o.T, false); } Poe(_raio, false); AoCercoMudar?.Invoke(); }
        void PassoDoCerco(float dt)
        {
            if (!Cerco) return; int s = CercoTorre; var alvo = Em("fortaleza", TX(s), TH(s) * 0.55f, TZ(s) - _c.A.torres[s * 4 + 3]); _cPulo = Mathf.Max(0, _cPulo - dt * 3); Raio(_mago.PontaDoCajado, alvo, 0.8f + Mathf.Sin(_t * 34) * 0.12f + _cPulo * 1.3f); if (UnityEngine.Random.value < dt * 9) _ef.Estoura(alvo, 5, Verde);
            if (_cFim > 0) { _cFim -= dt; if (_cFim <= 0) LimpaCerco(true); return; }
            if ((_cProx -= dt) <= 0)
            {
                _cProx = (float)Economia.CercoCada[s] * (0.8f + UnityEngine.Random.value * 0.4f); var o = _orbes.Find(x => !x.On); if (o != null)
                {
                    _cN++; o.On = true; o.Tempo = 0; o.Ouro = CercoVidas < CercoVidasMax && _cN % 9 == 0; o.Duro = !o.Ouro && s >= 1 && _cN % 5 == 0 ? 2 : 1; o.Vida = (float)Economia.CercoVida[s] * (o.Duro > 1 ? 1.35f : 1); o.Anda = s >= 3 && _cN % 3 == 0 ? (UnityEngine.Random.value < 0.5f ? -1 : 1) : 0;
                    float x, y; int k = 0; do { x = (UnityEngine.Random.value - 0.5f) * 34; y = 16 + UnityEngine.Random.value * 19; } while (++k < 12 && _orbes.Exists(q => q != o && q.On && new Vector2(q.X - x, q.Y - y).magnitude < 9)); o.X = x; o.Y = y;
                }
            }
            foreach (var o in _orbes)
            {
                if (!o.On) continue; Poe(o.T, true); o.Tempo += dt; float k = o.Tempo / o.Vida; if (o.Anda != 0) o.X = Mathf.Clamp(o.X + o.Anda * dt * 5, -18, 18); o.P = Em("fortaleza", o.X, o.Y + Mathf.Sin(_t * 2 + o.X) * 0.5f, -21); o.T.position = o.P; o.T.rotation = Quaternion.LookRotation(o.P - _m.Cam.transform.position);
                float q = (o.Duro > 1 ? 2.5f : 1.9f) * Mathf.Min(1, o.Tempo * 6); o.Bola.localScale = Vector3.one * (q * (1 + (k > 0.7f ? Mathf.Sin(_t * 30) * 0.07f : 0))); o.Miolo.localScale = Vector3.one * (q * (o.Ouro ? 0.01f : 1)); o.Miolo.localPosition = Eixo.P(0, 0, q * 0.8f); o.Anel.localScale = Vector3.one * Mathf.Max(q * 1.02f, q * (2.4f - 1.4f * k)); o.M.SetColor("_Cor", o.Ouro ? H("#ffd23a") : k > 0.7f ? Alarme : o.Duro > 1 ? H("#6a2ad8") : H("#a04aff"));
                if (k < 1) continue; o.On = false; Poe(o.T, false); if (o.Ouro) continue; CercoVidas--; Toca?.Invoke("dispara"); _ef.Estoura(o.P, 26, Alarme); Clarao?.Invoke(Alarme, 0.5f); AoCercoMudar?.Invoke(); if (CercoVidas > 0) continue; _cFim = 0.8f; foreach (var x in _orbes) { x.On = false; Poe(x.T, false); } AoCercoAcabar?.Invoke(false); break;
            }
        }
        /// <summary>O dedo acerta o orbe mais perto.</summary>
        public bool TocaOrbe(Vector2 p, Func<Vector3, Vector3> tela)
        {
            if (!Cerco || _cFim > 0) return false; Orbe m = null; float md = 1e9f; foreach (var o in _orbes) { if (!o.On) continue; var s = tela(o.P); float h = Mathf.Abs(tela(o.P + Vector3.up * 2.6f).y - s.y), d = Vector2.Distance(s, p); if (d < Mathf.Max(36, h * 1.25f) && d < md) { m = o; md = d; } }
            if (m == null) return false; _ef.Estoura(m.P, 14, m.Ouro ? H("#ffd23a") : Roxo); Toca?.Invoke("orbe"); _cPulo = 1; if (--m.Duro > 0) { m.Tempo = Mathf.Max(0, m.Tempo - 0.5f); return true; } m.On = false; Poe(m.T, false); if (m.Ouro) { CercoVidas = Mathf.Min(CercoVidasMax, CercoVidas + 1); AoCercoMudar?.Invoke(); return true; }
            if (++CercoFeitos >= CercoMeta) { _cFim = 2.6f; foreach (var x in _orbes) { x.On = false; Poe(x.T, false); } int s = CercoTorre; _cai = _torre[s]; _caiDe = s; _caiT = 0; AoVencerTorre?.Invoke(s); if (s == 4) Fogos("fortaleza", 14); } AoCercoMudar?.Invoke(); return true;
        }
        /// <summary>Os orbes que estão no ar, para o ensaio.</summary>
        public IEnumerable<Vector3> NoAr { get { foreach (var o in _orbes) if (o.On) yield return o.P; } }

        // as janelas e os lampiões dos vilarejos e das praças acendem um a um quando escurece, com um clarão em volta e a luz caindo no chão
        readonly Dictionary<string, List<KeyValuePair<Vector3, Color>>> _acesas = new Dictionary<string, List<KeyValuePair<Vector3, Color>>>(); Quadros _clarao;
        void Acende(string nome, Transform T, float t, float n)
        {
            if (!_acesas.TryGetValue(nome, out var l))
            {
                _acesas[nome] = l = _c.Luzinhas(_c.Raiz[nome]); // o amarelo escuro no alto é lampião; perto do chão é cristal, e o brilho dele é mais fraco
                bool escuro(Color c) { return c.r > 0.75f && c.r < 0.85f && c.b < 0.45f; } for (int i = 0; i < l.Count; i++) for (int j = 0; j < l.Count; j++) if (escuro(l[j].Value) && l[j].Key.y < 3 && !escuro(l[i].Value) && l[i].Value.r > 0.95f && (l[i].Key - l[j].Key).sqrMagnitude < 9) l[i] = new KeyValuePair<Vector3, Color>(l[i].Key, new Color(1, 0.75f, 0.2f)); for (int i = 0; i < l.Count; i++) if (escuro(l[i].Value) && l[i].Key.y > 3) l[i] = new KeyValuePair<Vector3, Color>(l[i].Key, new Color(1, 0.88f, 0.48f));
            }
            if (l.Count == 0) return; float s = (T.TransformPoint(Vector3.right) - T.position).magnitude; var olho = _m.Cam.transform.position;
            for (int i = 0; i < l.Count; i++)
            {
                float h = Mathf.Repeat(Mathf.Sin(l[i].Key.x * 12.9f + l[i].Key.y * 78.2f + l[i].Key.z * 37.7f) * 437.5f, 1), k = Mathf.Clamp01((n - 0.3f - 0.42f * h) * 9); if (k <= 0) continue; k *= 0.88f + 0.12f * Mathf.Sin(t * (2 + 3 * h) + h * 40);
                var p = T.TransformPoint(l[i].Key); var d = (olho - p).normalized; bool janela = l[i].Value.r > 0.95f && l[i].Value.g > 0.8f && l[i].Value.g < 0.95f && l[i].Value.b > 0.4f && l[i].Value.b < 0.6f; if (!janela) { var x = l[i].Value; _clarao.Poe(p + d * (0.7f * s), 3 * k * s, 3 * k * s, new Color(x.r, x.g, x.b, 0.16f * k)); continue; } Color c = Color.Lerp(l[i].Value, new Color(1, 0.62f, 0.22f), 0.45f); float g = (k > 0.95f ? 1 : k) * s;
                _clarao.Poe(p + d * (0.7f * s), 4.4f * g, 4.4f * g, new Color(c.r, c.g, c.b, 0.6f * k)); _clarao.Poe(p + d * (0.8f * s), 1.7f * g, 1.7f * g, new Color(1, 0.9f, 0.6f, 0.75f * k));
                if (l[i].Key.y < 4) { var q = l[i].Key; q.y = 0.2f; float m = Mathf.Max(0.1f, Mathf.Sqrt(q.x * q.x + q.z * q.z)); q -= new Vector3(q.x, 0, q.z) * Mathf.Min(0.5f, 1.3f / m); _clarao.Deita(T.TransformPoint(q), new Vector3(3 * s, 0, 0), new Vector3(0, 0, 3 * s), new Color(1, 0.62f, 0.25f, 0.42f * k)); }
            }
        }
        void Janelas(float t)
        {
            if (_clarao == null) _clarao = new Quadros(_c, _raiz, "janelas dos vilarejos", 900, _c.Luz, true); _clarao.Comeca(_m.Cam); float n = _m.Noite;
            if (n > 0.3f && !_b.Ativa) { foreach (var v in _v) for (int i = 0; i < 6; i++) if (v.Camada[i] != null && v.Camada[i].gameObject.activeSelf) Acende("vila_" + v.Id + "_" + i, v.T, t, n); foreach (var p in _p) for (int i = 0; i < 6; i++) if (p.Camada[i] != null && p.Camada[i].gameObject.activeSelf) Acende("praca_" + p.L.id + "_" + i, p.T, t, n); }
            _clarao.Fim();
        }
        public void Passo(float dt, float t)
        { Janelas(t);
            _t = t; bool guerra = _b.Ativa; if (guerra && Foco != "") Solta(); Poe(_fixo, !guerra); if (guerra) { foreach (var v in _v) { Poe(v.C.T, false); Poe(v.C.Icone, false); if (v.C.St != "fora") { v.C.St = "fora"; v.C.Tempo = 0; } } if (_raioDe >= 0) { _raioDe = -1; Poe(_raio, false); } }
            else { Vilas(dt); Nevoa(dt); Andam(); Carrocas(dt); Pracas(); Cai(dt); PassoDosFogos(dt); PassoDoCerco(dt); } int nA = _e.R.vilas[Qual("arqueiros")].nivel; _arq.Passo(dt, t, _e.Castelo, nA > 0 && _e.HordasAbertas ? Mathf.Min(12, 2 + 2 * nA) : 0, MuroPronto == null || MuroPronto(), guerra, _b.Inimigos); _vivo.Passo(dt, t, guerra); Flechas(dt); Cavaleiros(dt);
        }
    }
}
