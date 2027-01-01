using System;
using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>O que se vê da batalha: monstros, tiros, escudo, raio do cristal e feitiços. As regras ficam em Batalha.</summary>
    public class Guerra : Palco
    {
        class Corpo { public readonly Mola Mo = new Mola(); public Inimigo Dono; public float UltAtira, EmMola, EmPe, UltPe; public string Id; public GameObject Veste; public int Raiz; public Transform T, Espada; public Quaternion EspadaBase; public Dictionary<int, Transform> Mapa; public List<int> Mexe; public List<Cena.Anime> Anda, Mira, Solta; public int Clipe; public Renderer[] R; public float Pisca, UltPisca, UltBateu; }
        class Bala { public Transform T; public Transform[] Rastro; public string Tipo; public float Gira; }
        class Caido { public Corpo C; public float T, S0, Y0, Vira, Yaw; public bool Chefe; public Vector3 P; }
        class Fx { public string Tipo; public Transform T; public Material M; public Mesh Malha; public Color Cor; public float Tempo, Vida, R, Gira; }
        class Espera { public float T; public Action A; }

        readonly Cena _c; readonly Transform _raiz; readonly Mundo _m; readonly Mago _mago; readonly Efeitos _ef; readonly Batalha _b; readonly Economia _e;
        readonly Dictionary<string, Stack<Corpo>> _livres = new Dictionary<string, Stack<Corpo>>(); readonly Dictionary<string, Stack<Bala>> _balas = new Dictionary<string, Stack<Bala>>(); readonly Dictionary<string, Stack<Fx>> _fxLivres = new Dictionary<string, Stack<Fx>>(); readonly Dictionary<string, Material> _marca = new Dictionary<string, Material>(), _luzes = new Dictionary<string, Material>();
        readonly List<Caido> _caidos = new List<Caido>(); readonly List<Fx> _fx = new List<Fx>(); readonly List<Espera> _depois = new List<Espera>(); readonly MaterialPropertyBlock _bloco = new MaterialPropertyBlock(); float _t; Vector3 _camP; Quaternion _camQ = Quaternion.identity;

        /// <summary>Texto que sobe na tela a partir de um ponto do mundo.</summary>
        Action<string, Vector3, Color> _fala; public Action<string, Vector3, Color> Fala { get { return _fala; } set { _fala = value == null ? null : (s, p, c) => value(s, p * E, c); } } public Action<string> Toca; public Action<Color, float> Clarao; public Action<bool> AoComecar; public Action<int, double, int, bool> AoVencer; public Action<double> AoPerder; public Action<double> AoGolpeAcertar; public Action<Inimigo, bool, bool> AoGolpeAcabar;

        // as contas da batalha usam as medidas antigas; aqui tudo fica dentro de _raiz, E vezes maior. Só o que vem do mundo ou vai para ele é convertido
        const float E = Mundo.E; Vector3 Cristal { get { return _m.Cristal.position / E; } } Vector3 Ponta { get { return _mago.PontaDoCajado / E; } } float TH { get { return _m.TH / E; } }
        void Estoura(Vector3 p, int n, Color c) { _ef.Estoura(p * E, n, c); } void VoaMagia(Vector3 a, Vector3 b, Color c, float dur, Action fim) { _ef.Voa(a * E, b * E, c, dur, fim); } void Sombra(float x, float y, float z, float raio) { _m.Sombra(x * E, 0.17f, z * E, raio * E); }

        static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        static Color A(Color c, float a) { return new Color(c.r, c.g, c.b, a); }
        static Vector3 Em(Inimigo e, float y = 0) { return Eixo.P((float)e.X, y, (float)e.Z); }
        static readonly Color Osso = H("#e9e1cc"), Faisca = H("#8fe6ff"), Verde = H("#7fe3d4"), Dano = H("#ff8f87");

        public Guerra(Cena c, Transform raiz, Mundo m, Mago mago, Efeitos ef, Batalha b, Economia e)
        {
            _c = c; _m = m; _mago = mago; _ef = ef; _b = b; _e = e; var g = new GameObject("Batalha"); _raiz = g.transform; _raiz.SetParent(raiz, false); _raiz.localScale = Vector3.one * E; MontaEscudo(); MontaRaio(); b.P = this;
            _fumo = new Chapa(c, _raiz, 52, 420, 96); _fumoM = c.Simples("Fumaca"); _fumoM.renderQueue = 3001; _fumo.T.GetComponent<MeshRenderer>().sharedMaterial = _fumoM; _fumo.T.localPosition = new Vector3(0, 11, 0); _fumo.Some();
        }

        // ---------- monstros: cada um volta para a reserva quando some ----------
        /// <summary>No Dia das Bruxas alguns monstros vêm fantasiados.</summary>
        public bool Fantasia;
        Corpo Pega(DadoInimigo f)
        {
            var c = PegaCorpo(f); if (c.Veste == null && Fantasia && _c.Raiz.TryGetValue("fant_" + f.id, out int q)) c.Veste = _c.Monta(q, c.T).gameObject; if (c.Veste != null && c.Veste.activeSelf != Fantasia) c.Veste.SetActive(Fantasia); return c;
        }
        Corpo PegaCorpo(DadoInimigo f)
        {
            if (_livres.TryGetValue(f.id, out var l) && l.Count > 0) { var v = l.Pop(); v.T.gameObject.SetActive(true); v.Pisca = v.UltBateu = 0; return v; }
            var o = new Corpo { Id = f.id, Raiz = _c.Raiz["foe_" + f.id], Mapa = new Dictionary<int, Transform>() }; o.T = _c.Monta(o.Raiz, _raiz, o.Mapa); o.Mexe = _c.Mexe(o.Raiz); o.Anda = _c.Animes(o.Raiz, o.Mapa, "anda"); o.Mira = _c.Animes(o.Raiz, o.Mapa, "mira"); o.Solta = _c.Animes(o.Raiz, o.Mapa, "atira");
            var rs = new List<Renderer>(); foreach (var t in o.Mapa.Values) { if (t.name == "espada") { o.Espada = t; o.EspadaBase = t.localRotation; } var r = t.GetComponent<MeshRenderer>(); if (r != null) rs.Add(r); } o.R = rs.ToArray();
            if (!_marca.TryGetValue(f.id, out var mat)) { mat = Magia(null, 3002); mat.SetColor("_Cor", A(H(f.cor), 0.55f)); _marca[f.id] = mat; } var d = Peca("marca", Disco(), mat, o.T); d.localPosition = new Vector3(0, 0.08f, 0); d.localScale = Vector3.one * (f.chefe ? 1.3f : 0.9f); return o;
        }
        void Larga(Corpo o) { o.T.gameObject.SetActive(false); if (!_livres.TryGetValue(o.Id, out var l)) _livres[o.Id] = l = new Stack<Corpo>(); l.Push(o); }
        void Clipe(Corpo o, int n) { if (o.Clipe == n) return; o.Clipe = n; _c.Descansa(o.Mexe, o.Mapa); }
        public static float Tamanho(Inimigo e) { return (e.F.chefe ? 4.2f : 3.9f) * (float)e.F.grande * (e.Pequeno ? 0.65f : 1); }
        void Veste(Inimigo e, float dt)
        {
            var o = (Corpo)e.Corpo; if (o == null) return; var f = e.F; float bob = (float)e.Passo, s = Mathf.Abs(Mathf.Sin(bob)); bool deLonge = f.dura > 0, anda = e.Dist > f.para && !(f.chefe && (e.Tonto > 0 || (_b.Golpe != null && _b.Golpeador == e))), golpeia = _b.Golpe != null && _b.Golpeador == e;
            o.T.localPosition = Em(e, f.voa ? 2.4f + Mathf.Sin(bob * 0.5f) * 0.4f : s * (e.Dist <= 0 ? 0.15f : 0.08f)); o.T.localRotation = Eixo.YXZ(0, (float)e.Ang + Mathf.PI, e.Tonto > 0 ? Mathf.Sin(_t * 7) * 0.16f : 0);
            if (deLonge && e.Atira > 0) { Clipe(o, 2); Cena.Anima(o.Solta, Mathf.Clamp01(1 - (float)e.Atira / 0.5f) * 0.5f); } else if (deLonge && !anda) { Clipe(o, 1); Cena.Anima(o.Mira, _t); } else { Clipe(o, 0); Cena.Anima(o.Anda, _t); }
            if (o.Espada != null) o.Espada.localRotation = o.EspadaBase * Eixo.XYZ(golpeia ? -1.9f + Mathf.Sin(_t * 20) * 0.08f : e.Dist <= 0 ? Mathf.Sin(_t * 6) * 0.9f : 0, 0, 0);
            float bk = Mathf.Min(1, e.Nasceu / 0.45f), cresce = bk < 1 ? Mathf.Sin(bk * Mathf.PI * 0.5f) * (1 + 0.25f * Mathf.Sin(bk * Mathf.PI)) : 1; e.Nasceu += dt;
            // esticar e amassar: nasce esticando, encolhe antes do golpe e se joga para a frente, amassa ao pisar
            if (o.Dono != e) { o.Dono = e; o.Mo.Q = -0.2f; o.Mo.V = 5; o.UltAtira = 0; } if (e.Bateu > o.UltBateu + 0.04f && _t > o.EmMola) { o.EmMola = _t + 0.3f; o.Mo.V -= f.chefe ? 1.6f : 4.2f; if (f.chefe) _m.Treme(0.12f); } if (e.Atira > o.UltAtira + 0.1f) o.Mo.V += 3.4f; o.UltAtira = (float)e.Atira; float mk;
            if (e.Dist <= 0 && !(e.Tonto > 0) && !golpeia) { float q = 1 - Mathf.Clamp01((float)e.Espera), junta = q > 0.72f ? Mathf.Sin((q - 0.72f) / 0.28f * Mathf.PI / 2) : 0, bote = q < 0.3f ? Mathf.Sin(q / 0.3f * Mathf.PI) : 0; mk = -0.13f * junta + 0.17f * bote; float av = (bote * 0.9f - junta * 0.35f) * (f.chefe ? 1.5f : 1); o.T.localPosition -= Eixo.P(Mathf.Sin((float)e.Ang) * av, 0, Mathf.Cos((float)e.Ang) * av); }
            else if (!f.voa) { mk = (s - 0.5f) * (f.chefe ? 0.08f : 0.17f); if (f.chefe && s < 0.2f && o.UltPe > 0.5f && _t > o.EmPe) { o.EmPe = _t + 0.75f; _m.Treme(0.1f); Estoura(Em(e, 0.5f), 5, H("#cdb892")); } o.UltPe = s; } else mk = Mathf.Sin(bob * 0.5f + 1.2f) * 0.07f;
            o.Mo.Passo(dt); o.T.localScale = Mola.Amassa(Mathf.Max(0.001f, Tamanho(e) * (1 + (float)e.Bateu * 0.8f) * (golpeia ? 1.1f + 0.05f * Mathf.Sin(_t * 14) : 1) * cresce), mk + o.Mo.Q); { var p = o.T.localPosition; Sombra(p.x, 0.17f, p.z, _c.Largura(o.Raiz) * Tamanho(e) * cresce * (f.voa ? 1.4f : 1.75f)); }
            float bt = (float)e.Bateu; if (bt > o.UltBateu + 0.02f && _t - o.UltPisca > 0.3f) { o.Pisca = 1; o.UltPisca = _t; } o.UltBateu = bt; Pinta(o, dt);
        }
        void Pinta(Corpo o, float dt) { if (o.Pisca < 0) return; _bloco.SetFloat("_Pisca", o.Pisca); foreach (var r in o.R) r.SetPropertyBlock(_bloco); o.Pisca = o.Pisca <= 0 ? -1 : Mathf.Max(0, o.Pisca - dt * 8); }

        public override void Nasce(Inimigo e) { e.Corpo = Pega(e.F); Veste(e, 0); Estoura(Em(e, 0.6f), 5, H("#b9a88a")); }
        public override void Some(Inimigo e) { if (e.Corpo != null) { Larga((Corpo)e.Corpo); e.Corpo = null; } }
        public override void Morre(Inimigo e, double fragmentos)
        {
            Toca?.Invoke(e.F.chefe ? "abateChefe" : "abate"); Fala?.Invoke("+" + Numeros.Fmt(fragmentos), Em(e, 3), H("#d3a6ff")); if (_b.Alvo == e) Estrela(Em(e, 2), e.F.chefe ? 16 : 9, Faisca, 0.3f); Anel(Em(e), e.F.chefe ? 4 : 2.2f, Osso);
            var o = (Corpo)e.Corpo; e.Corpo = null; if (o == null) return; if (o.Pisca > 0) { o.Pisca = 0; Pinta(o, 0); } _caidos.Add(new Caido { C = o, S0 = Tamanho(e), Y0 = o.T.localPosition.y, P = o.T.localPosition, Yaw = (float)e.Ang + Mathf.PI, Vira = UnityEngine.Random.value < 0.5f ? -1 : 1, Chefe = e.F.chefe }); if (e.F.chefe) _m.Treme(0.5f);
        }
        void Caem(float dt)
        {
            for (int i = _caidos.Count - 1; i >= 0; i--)
            {
                var d = _caidos[i]; d.T += dt; float k = Mathf.Min(1, d.T / (d.Chefe ? 1.1f : 0.55f)); d.C.T.localRotation = Eixo.XYZ(-k * 1.5f * d.Vira, d.Yaw, k * 0.6f * d.Vira); d.C.T.localScale = Mola.Amassa(d.S0 * (1 - k * k) + 0.001f, k < 0.28f ? -0.3f * Mathf.Sin(k / 0.28f * Mathf.PI) : 0.3f * (k - 0.28f)); Sombra(d.P.x, 0.17f, d.P.z, _c.Largura(d.C.Raiz) * d.S0 * (1 - k * k) * 1.3f); d.C.T.localPosition = new Vector3(d.P.x, d.Y0 + Mathf.Sin(k * Mathf.PI) * 0.8f - k * 0.6f, d.P.z);
                if (k >= 1) { Estoura(new Vector3(d.P.x, 1.2f, d.P.z), d.Chefe ? 30 : 10, Osso); Larga(d.C); _caidos.RemoveAt(i); }
            }
        }
        /// <summary>A magia que leva a muralha até o lugar novo.</summary>
        public void AneisDoCastelo(float r) { r /= E; Anel(Vector3.zero, r, H("#b59cff")); Depois(0.35f, () => Anel(Vector3.zero, r + 2, H("#7fe3d4"))); Depois(0.7f, () => Anel(Vector3.zero, r + 4, H("#ffd36a"))); }
        public void Onda() { Anel(Vector3.zero, SR, H("#7fe3d4")); }
        public Action<int, DadoRaridade> AoAcharReliquia; public int HordaPerdida;
        public override void Reliquia(Inimigo e, int qual, DadoRaridade rar) { var c = H(rar.cor); Estoura(Em(e, 1.5f), 26, c); Anel(Em(e), 4, c); Fala?.Invoke("Relíquia " + rar.nome + "!", Em(e, 4), c); AoAcharReliquia?.Invoke(qual, rar); }
        public override void Bestiario(Inimigo e, bool nova, int estrelas) { Fala?.Invoke(nova ? "Nova criatura no Bestiário" : "Estrela no Bestiário", Em(e, 5), H("#ffd36a")); }
        public override void Invoca(Inimigo e) { Anel(Em(e), 6, H("#7fe3ff")); Estoura(Em(e, 1.5f), 24, H("#bff4ff")); Fala?.Invoke("O Lich ergue os mortos!", Em(e, 5), H("#7fe3ff")); }
        public override void CuraVizinhos(Inimigo e) { Anel(Em(e), 7, H("#5fe0a0")); Estoura(Em(e, 1.5f), 8, H("#7fffc0")); }
        public override void Divide(Inimigo e) { Estoura(Em(e, 1), 16, H("#a8e05f")); }

        // ---------- tiros dos monstros ----------
        static readonly Dictionary<string, string> CorRastro = new Dictionary<string, string> { { "flecha", "#e6ffa0" }, { "orbe", "#c878ff" }, { "pedra", "#d2c8b4" } };
        static Vector3 Onde(Tiro s, float k) { return Eixo.P(Mathf.Lerp((float)s.X0, (float)s.X1, k), Mathf.Lerp((float)s.Y0, (float)s.Y1, k) + Mathf.Sin(k * Mathf.PI) * (float)s.F.arco, Mathf.Lerp((float)s.Z0, (float)s.Z1, k)); }
        public override void Atira(Tiro s)
        {
            string id = s.F.tiro; Bala o; if (_balas.TryGetValue(id, out var l) && l.Count > 0) { o = l.Pop(); Mostra(o, true); }
            else { if (!_luzes.TryGetValue(id, out var mat)) _luzes[id] = mat = _c.BrilhoNovo(A(H(CorRastro[id]), 0.85f)); o = new Bala { Tipo = id, T = _c.Monta(_c.Raiz["tiro_" + id], _raiz), Rastro = new Transform[4] }; for (int i = 0; i < 4; i++) { o.Rastro[i] = Peca("rastro", _c.Quadro(), mat, _raiz); o.Rastro[i].localScale = Vector3.one * (id == "pedra" ? 4.2f : 3.4f) * (1 - i * 0.18f); } }
            o.Gira = UnityEngine.Random.value * 6; o.T.localScale = Vector3.one * 1.6f; s.Corpo = o; Voa(s);
        }
        static void Mostra(Bala o, bool sim) { o.T.gameObject.SetActive(sim); foreach (var r in o.Rastro) r.gameObject.SetActive(sim); }
        void Voa(Tiro s)
        {
            var o = (Bala)s.Corpo; if (o == null) return; float k = (float)s.K, t = (float)s.T; var p = Onde(s, k); o.T.localPosition = p; for (int i = 0; i < 4; i++) o.Rastro[i].localPosition = Onde(s, Mathf.Max(0, k - (i + 1) * 0.05f));
            if (o.Tipo == "flecha") { var d = Onde(s, Mathf.Min(1, k + 0.02f)) - p; if (d.magnitude > 1e-3f) o.T.localRotation = Quaternion.FromToRotation(new Vector3(0, 0, -1), d.normalized); } else if (o.Tipo == "pedra") o.T.localRotation = Eixo.XYZ(t * 5 + o.Gira, t * 3, 0); else o.T.localScale = Vector3.one * 1.6f * (1 + Mathf.Sin(t * 18) * 0.12f);
        }
        public override void TiroSome(Tiro s) { var o = (Bala)s.Corpo; if (o == null) return; s.Corpo = null; Mostra(o, false); if (!_balas.TryGetValue(o.Tipo, out var l)) _balas[o.Tipo] = l = new Stack<Bala>(); l.Push(o); }
        public override void TiroBate(Tiro s)
        {
            TiroSome(s); string id = s.F.tiro; bool pedra = id == "pedra"; _bate = Mathf.Max(_bate, pedra ? 1 : 0.6f); Toca?.Invoke("escudo"); var p = Eixo.P((float)s.X1, (float)s.Y1, (float)s.Z1); Fala?.Invoke("-" + Numeros.Fmt(s.Dano), p, Dano); Estoura(p, pedra ? 18 : 8, pedra ? H("#b8ae98") : H(s.F.cor)); Batida(s.X1, s.Y1, s.Z1, pedra ? 1 : 0.8f);
            var f = Novo("onda", Aro(0.75f, 32, true), id == "orbe" ? H("#c06aff") : H("#bff8ff"), 0.5f, pedra ? 6.5f : id == "orbe" ? 5 : 3.2f, true); f.T.localPosition = p; f.T.localRotation = Eixo.YXZ(0, Mathf.Atan2((float)s.X1, (float)s.Z1), 0);
        }
        public override void Bate(Inimigo e, double dano) { _bate = 1; Toca?.Invoke("escudo"); Fala?.Invoke("-" + Numeros.Fmt(dano), Em(e, 1.6f), Dano); Batida(e.X, 1.5, e.Z, 0.7f); _m.Treme(e.F.chefe ? 0.3f : 0.12f); }

        // ---------- escudo ----------
        static readonly Color Cheio = H("#3fdccb"), Meio = H("#ffc23d"), Fraco = H("#ff4560"), Apagado = H("#2c2f45"); const int Pilares = 12; float SR { get { return _m.Muro / E + 6; } } const float Molde = 52;
        Transform _parede, _postes, _aura; Material _mEsc, _mAura; readonly Transform[] _pilar = new Transform[Pilares], _crist = new Transform[Pilares]; readonly Material[] _mCrist = new Material[Pilares]; readonly float[] _aceso = new float[Pilares]; readonly Vector4[] _batidas = new Vector4[4]; int _ib; float _bate, _k = -1, _vida = 1, _forca = 0.35f;
        public static Color CorDoEscudo(float v)
        {
            if (v <= 0.6f) return Color.Lerp(Fraco, Meio, (v - 0.2f) / 0.25f); float h0, s0, v0, h1, s1, v1, k = Mathf.Clamp01((v - 0.6f) / 0.25f); Color.RGBToHSV(Meio, out h0, out s0, out v0); Color.RGBToHSV(Cheio, out h1, out s1, out v1); return Color.HSVToRGB(Mathf.Lerp(h0, h1, k), Mathf.Lerp(s0, s1, k), Mathf.Lerp(v0, v1, k));
        }
        void MontaEscudo()
        {
            const int N = 120; var S = new[] { -2.4f, 0, 0.001f, 1.5f, 3, 4.5f, 6, 7.5f, 9.75f }; var p = new List<Vector3>(); var ix = new List<int>(); for (int i = 0; i <= N; i++) foreach (float s in S) p.Add(new Vector3(i / (float)N, s, 0));
            for (int i = 0; i < N; i++) for (int j = 0; j < S.Length - 1; j++) { if (j == 1) continue; int a = i * S.Length + j, b = a + S.Length; ix.Add(a); ix.Add(b); ix.Add(a + 1); ix.Add(b); ix.Add(b + 1); ix.Add(a + 1); }
            var m = new Mesh { name = "escudo", vertices = p.ToArray(), triangles = ix.ToArray(), bounds = new Bounds(Vector3.zero, Vector3.one * 400) }; _mEsc = _c.Simples("Escudo"); _parede = Peca("escudo mágico", m, _mEsc, _raiz); for (int i = 0; i < 4; i++) _batidas[i] = new Vector4(0, 0, 9, 0);
            // claridade em volta do escudo: um anel que some para os dois lados
            var pa = new List<Vector3>(); var pc = new List<Color>(); var pi = new List<int>(); float[] ra = { 38, 44, 49, 57, 62, 69 }, op = { 0, 0.35f, 1, 1, 0.35f, 0 }; for (int j = 0; j < 6; j++) for (int i = 0; i <= 96; i++) { float a = i / 96f * Mathf.PI * 2; pa.Add(new Vector3(Mathf.Sin(a) * ra[j] / Molde, 0, Mathf.Cos(a) * ra[j] / Molde)); pc.Add(new Color(1, 1, 1, op[j])); if (j < 5 && i < 96) { int q = j * 97 + i; pi.Add(q); pi.Add(q + 97); pi.Add(q + 1); pi.Add(q + 97); pi.Add(q + 98); pi.Add(q + 1); } }
            _aura = Peca("claridade", new Mesh { name = "claridade", vertices = pa.ToArray(), colors = pc.ToArray(), triangles = pi.ToArray(), bounds = new Bounds(Vector3.zero, Vector3.one * 4) }, _mAura = Magia(null, 3004, true), _parede); _aura.localPosition = new Vector3(0, 0.2f, 0);
            _postes = new GameObject("pilares do escudo").transform; _postes.SetParent(_raiz, false);
            for (int i = 0; i < Pilares; i++)
            {
                _pilar[i] = _c.Monta(_c.Raiz["escudo_pilar"], _postes); _crist[i] = _c.Monta(_c.Raiz["escudo_cristal"], _postes); _aceso[i] = 1; foreach (var r in _crist[i].GetComponentsInChildren<MeshRenderer>()) { var l = r.sharedMaterials; if (_mCrist[i] == null) _mCrist[i] = new Material(l[0]); l[0] = _mCrist[i]; r.sharedMaterials = l; }
            }
        }
        void Batida(double x, double y, double z, float forca) { _batidas[_ib++ % 4] = new Vector4(Mathf.Repeat(Mathf.Atan2((float)x, (float)z) / 6.2831853f, 1), (float)y, 0, forca); }
        void Escudo(float dt)
        {
            float quer = _e.HordasAbertas ? 1 : 0; if (_k < 0) _k = quer; if (quer > 0 && _k <= 0) Anel(Vector3.zero, SR, Verde); _k += (quer - _k) * Mathf.Min(1, dt * 1.4f); if (Mathf.Abs(_k - quer) < 0.002f) _k = quer; bool vis = _k > 0.01f; if (_parede.gameObject.activeSelf != vis) { _parede.gameObject.SetActive(vis); _postes.gameObject.SetActive(vis); } if (!vis) return;
            _bate = Mathf.Max(0, _bate - dt * 3); for (int i = 0; i < 4; i++) _batidas[i].z += dt; float k = _k, w = _m.Alto, R = SR * (0.6f + 0.4f * k), v = _b.Ativa ? Mathf.Clamp01((float)(_b.Escudo / _e.EscudoMax)) : 1; w = w * w * (3 - 2 * w); _vida += (v - _vida) * Mathf.Min(1, dt * (v < _vida ? 6 : 1.2f)); if (Mathf.Abs(v - _vida) < 0.001f) _vida = v;
            float n = Mathf.Round((float)_e.RaioDoEscudo * 6.2831853f / 4.2f); _forca += ((_b.Ativa ? 1 : 0.5f + _m.Noite * 0.1f) - _forca) * Mathf.Min(1, dt * 2); var cor = CorDoEscudo(_vida); { float luz = _b.Ativa ? w * _m.Noite * (0.34f + 0.2f * _bate) * k : 0; _brilhoNoCampo += (luz - _brilhoNoCampo) * Mathf.Min(1, dt * 3); Shader.SetGlobalVector("_LuzEsc", cor * _brilhoNoCampo); }
            _mEsc.SetVector("_EscA", new Vector4(_t % 1000, _bate, _forca, SR)); _mEsc.SetVector("_EscB", new Vector4(k, _vida, n, 1 + 0.75f * w)); _mEsc.SetVector("_EscC", new Vector4(w, Mathf.Round(n * (w > 0.5f ? 0.46f : 0.75f)), 0, 0)); _mEsc.SetColor("_Cor", cor); _mAura.SetColor("_Cor", A(cor, (0.05f + 0.1f * _m.Noite + 0.1f * w) * k)); _aura.localScale = Vector3.one * R; for (int i = 0; i < 4; i++) _mEsc.SetVector("_Bate" + i, _batidas[i]);
            float cheios = _vida * Pilares; // cristais acesos conforme a vida; o último pisca quando está para apagar
            for (int i = 0; i < Pilares; i++)
            {
                float a = (i + 0.5f) / Pilares * Mathf.PI * 2, l0 = _aceso[i], l = _aceso[i] += ((i < cheios - 0.02f ? 1 : 0) - l0) * Mathf.Min(1, dt * 7), pisca = i == Mathf.CeilToInt(cheios) - 1 && _b.Ativa && _vida < 0.999f ? 0.75f + 0.25f * Mathf.Sin(_t * 9) : 1, r = R - (3.35f + 2.4f * w) * k; if (l0 > 0.5f && l <= 0.5f && _b.Ativa) Estoura(Eixo.P(Mathf.Sin(a) * (R - 3), 10, Mathf.Cos(a) * (R - 3)), 12, Fraco);
                var c = Color.Lerp(Apagado, cor, l * pisca); _mCrist[i].SetColor("_Cor", c); _mCrist[i].SetColor("_Emi", c * 0.55f); _crist[i].localPosition = Eixo.P(Mathf.Sin(a) * r, (9.35f + 0.12f * Mathf.Sin(_t * 1.6f + i * 1.7f) * l - 0.35f * (1 - l)) * k, Mathf.Cos(a) * r); _crist[i].localRotation = Eixo.YXZ(0, a + _t * 0.5f * l, 0); _crist[i].localScale = Vector3.one * Mathf.Max(0.001f, k * (0.6f + 0.4f * l) * (1 + _bate * 0.08f * l) * (1 + 0.7f * w));
                _pilar[i].localPosition = Eixo.P(Mathf.Sin(a) * R, 0, Mathf.Cos(a) * R); _pilar[i].localRotation = Eixo.YXZ(-0.24f * w, a, 0); _pilar[i].localScale = Vector3.one * Mathf.Max(0.001f, k);
            }
        }

        // ---------- raio do cristal: uma fita virada para a câmera, dois círculos de runas, um no chão e a explosão onde acerta ----------
        const int Seg = 28; Transform _rg, _c1, _c2, _chao, _acerta; Mesh _fita; Material _mFita, _m1, _m2, _m3, _mAcerta; readonly Vector3[] _fp = new Vector3[(Seg + 1) * 2], _pt = new Vector3[Seg + 1]; readonly Vector2[] _fu = new Vector2[(Seg + 1) * 2]; float _rk, _rt, _alto = 2.2f, _solta; bool _temPonta; float _pa, _pr, _py, _pm, _pz;
        void MontaRaio()
        {
            _rg = new GameObject("raio do cristal").transform; _rg.SetParent(_raiz, false); _fita = new Mesh { name = "raio" }; _fita.MarkDynamic(); _fita.vertices = _fp; _fita.uv = _fu; var ix = new int[Seg * 6]; for (int i = 0; i < Seg; i++) { int k = i * 2, o = i * 6; ix[o] = k; ix[o + 1] = k + 1; ix[o + 2] = k + 2; ix[o + 3] = k + 1; ix[o + 4] = k + 3; ix[o + 5] = k + 2; }
            _fita.triangles = ix; _fita.bounds = new Bounds(Vector3.zero, Vector3.one * 400); _mFita = _c.Simples("Raio"); Peca("fita", _fita, _mFita, _rg);
            _c1 = Peca("círculo", _c.Quadro(), _m1 = Magia("runa", 3025), _rg); _c2 = Peca("círculo", _c.Quadro(), _m2 = Magia("runa", 3027), _rg); _chao = Peca("círculo", _c.Quadro(), _m3 = Magia("runa", 3003), _rg); _acerta = Peca("impacto", _c.Quadro(), _mAcerta = Magia("estrela", 3028), _rg); _mAcerta.SetFloat("_ZT", 8); _rg.gameObject.SetActive(false);
        }
        static readonly Quaternion Deitado = Quaternion.AngleAxis(90, Vector3.right);
        void Raio(float dt)
        {
            var e = _b.Ativa ? _b.Alvo : null; if (e == null && _rk <= 0) return; _rk = Mathf.Clamp01(_rk + dt * (e != null ? 5 : -6)); _rg.gameObject.SetActive(_rk > 0); if (_rk <= 0) { _temPonta = false; return; } _rt = (_rt + dt) % 1000;
            if (e != null)
            {
                float b0 = Tamanho(e) / 2.3f; _alto = (e.F.voa ? 2.4f : 0) + 2 * b0; float ang = (float)e.Ang, rr = (float)e.Raio; if (!_temPonta) { _temPonta = true; _pa = _pm = ang; _pr = rr; _py = _alto; _pz = b0; }
                float q = 1 - Mathf.Exp(-dt * Mathf.Clamp(11 * (float)_e.PulosPorSegundo, 16, 34)); _pa += Eixo.Volta(ang - _pa) * q; _pr += (rr - _pr) * q; _py += (_alto - _py) * q; _pz += (b0 - _pz) * q; _pm += Eixo.Volta(_pa - _pm) * (1 - Mathf.Exp(-dt * 9)); _mago.Mira = ang;
            }
            if (!_temPonta) return; float ab = 1 - (1 - _rk) * (1 - _rk), T = _rt; Vector3 a = Cristal, alvo = Eixo.P(Mathf.Sin(_pa) * _pr, _py, Mathf.Cos(_pa) * _pr), b = e != null ? Vector3.Lerp(a, alvo, ab) : alvo, c = Eixo.P(Mathf.Sin(_pm) * _pr * 0.55f, a.y * 0.55f + b.y * 0.45f + 3, Mathf.Cos(_pm) * _pr * 0.55f);
            float w = Mathf.Clamp(Vector3.Distance(_camP, Vector3.Lerp(a, b, 0.5f)) / 120, 0.5f, 1.5f) * (0.85f + 0.35f * Mathf.Min(1, _e.E.arsenal[0] / 25f)) * (e != null ? 1 : _rk), s = 0;
            for (int i = 0; i <= Seg; i++) { float u = i / (float)Seg; _pt[i] = a * ((1 - u) * (1 - u)) + c * (2 * u * (1 - u)) + b * (u * u); }
            for (int i = 0; i <= Seg; i++) { Vector3 d = _pt[Mathf.Min(Seg, i + 1)] - _pt[Mathf.Max(0, i - 1)], l = Vector3.Cross(_pt[i] - _camP, d).normalized * (w * 2.6f); if (i > 0) s += Vector3.Distance(_pt[i], _pt[i - 1]) / Mathf.Max(0.01f, w); _fp[i * 2] = _pt[i] - l; _fp[i * 2 + 1] = _pt[i] + l; _fu[i * 2] = new Vector2(s, -2.6f); _fu[i * 2 + 1] = new Vector2(s, 2.6f); }
            _fita.vertices = _fp; _fita.uv = _fu; _mFita.SetFloat("_T", T); _mFita.SetFloat("_K", Mathf.Min(1, _rk * 2)); float pu = 1 + 0.06f * Mathf.Sin(T * 14), op = Mathf.Min(1, _rk * 1.6f), gr = Mathf.Max(0.8f, w); var dir = (c - a).normalized; var branco = new Color(1, 1, 1, op);
            _c1.localPosition = a + new Vector3(0, 1.5f, 0); _c1.localRotation = Deitado * Quaternion.AngleAxis(T * 74, Vector3.forward); _c1.localScale = Vector3.one * 17 * ab * pu; _m1.SetColor("_Cor", branco);
            var p2 = a + dir * (11 * gr); _c2.localPosition = p2; _c2.localRotation = Quaternion.FromToRotation(Vector3.forward, ((_camP - p2).normalized * 0.8f + dir).normalized) * Quaternion.AngleAxis(-T * 149, Vector3.forward); _c2.localScale = Vector3.one * 9.5f * ab * pu * gr; _m2.SetColor("_Cor", branco);
            _chao.localPosition = new Vector3(alvo.x, 0.36f, alvo.z); _chao.localRotation = Deitado * Quaternion.AngleAxis(-T * 103, Vector3.forward); _chao.localScale = Vector3.one * 13 * _pz * ab * pu; _m3.SetColor("_Cor", A(branco, 0.9f * op));
            _acerta.localPosition = b; _acerta.localRotation = _camQ * Quaternion.AngleAxis(T * 286, Vector3.forward); _acerta.localScale = Vector3.one * (6 + 1.1f * Mathf.Sin(T * 23)) * Mathf.Min(1.7f, _pz) * gr * ab; _mAcerta.SetColor("_Cor", branco);
            _solta -= dt; if (e != null && _solta <= 0) { _solta = 0.09f; Estoura(b, 3, e.F.casca < 1 ? H("#b8c2d4") : Faisca); }
        }

        // ---------- efeitos: anéis, colunas, relâmpagos, clarões e redemoinho ----------
        static Transform Peca(string nome, Mesh m, Material mat, Transform pai) { var g = new GameObject(nome); g.transform.SetParent(pai, false); g.AddComponent<MeshFilter>().sharedMesh = m; var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = mat; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = false; return g.transform; }
        Material Magia(string desenho, int fila, bool soma = false) { var m = _c.Simples("Magia"); if (desenho != null) m.SetTexture("_MainTex", Resources.Load<Texture2D>("Efeitos/" + desenho)); if (soma) m.SetFloat("_Para", 1); m.renderQueue = fila; return m; }
        readonly Dictionary<string, Mesh> _formas = new Dictionary<string, Mesh>();
        Mesh Forma(string nome, Func<Mesh> faz) { if (!_formas.TryGetValue(nome, out var m)) { _formas[nome] = m = faz(); m.name = nome; } return m; }
        static Mesh Junta(List<Vector3> p, List<int> ix) { return new Mesh { vertices = p.ToArray(), triangles = ix.ToArray(), bounds = new Bounds(Vector3.zero, Vector3.one * 4) }; }
        Mesh Disco() { return Forma("disco", () => { var p = new List<Vector3> { Vector3.zero }; var ix = new List<int>(); for (int i = 0; i < 24; i++) { float a = i / 24f * Mathf.PI * 2; p.Add(new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a))); ix.Add(0); ix.Add(1 + i); ix.Add(1 + (i + 1) % 24); } return Junta(p, ix); }); }
        Mesh Aro(float dentro, int n, bool emPe) { return Forma("aro" + dentro + emPe, () => { var p = new List<Vector3>(); var ix = new List<int>(); for (int i = 0; i <= n; i++) { float a = i / (float)n * Mathf.PI * 2, x = Mathf.Cos(a), y = Mathf.Sin(a); p.Add(emPe ? new Vector3(x * dentro, y * dentro, 0) : new Vector3(x * dentro, 0, y * dentro)); p.Add(emPe ? new Vector3(x, y, 0) : new Vector3(x, 0, y)); if (i < n) Fita(ix, i * 2); } return Junta(p, ix); }); }
        static void Fita(List<int> ix, int k) { ix.Add(k); ix.Add(k + 1); ix.Add(k + 2); ix.Add(k + 1); ix.Add(k + 3); ix.Add(k + 2); }
        Mesh Tubo() { return Forma("coluna", () => { var p = new List<Vector3>(); var ix = new List<int>(); for (int i = 0; i <= 16; i++) { float a = i / 16f * Mathf.PI * 2; p.Add(new Vector3(Mathf.Sin(a) * 2.6f, 0, Mathf.Cos(a) * 2.6f)); p.Add(new Vector3(Mathf.Sin(a) * 2.2f, 1, Mathf.Cos(a) * 2.2f)); if (i < 16) Fita(ix, i * 2); } var m = Junta(p, ix); m.bounds = new Bounds(Vector3.zero, Vector3.one * 8); return m; }); }
        Mesh Espiral() { return Forma("vento", () => { var p = new List<Vector3>(); var ix = new List<int>(); for (int a = 0; a < 7; a++) for (int i = 0; i <= 18; i++) { float u = i / 18f, r = 0.25f + 0.75f * u, th = a / 7f * Mathf.PI * 2 + u * 2.1f, w = 0.07f * Mathf.Sin(Mathf.PI * u) + 0.006f; int b = p.Count; p.Add(new Vector3(Mathf.Cos(th) * (r - w), 0, Mathf.Sin(th) * (r - w))); p.Add(new Vector3(Mathf.Cos(th) * (r + w), 0, Mathf.Sin(th) * (r + w))); if (i < 18) Fita(ix, b); } return Junta(p, ix); }); }
        Fx Novo(string tipo, Mesh m, Color cor, float vida, float r, bool soma, string desenho = null)
        {
            Fx f = null; if (_fxLivres.TryGetValue(tipo, out var l) && l.Count > 0) { f = l.Pop(); f.T.gameObject.SetActive(true); }
            else { f = new Fx { Tipo = tipo, M = Magia(desenho, 3030, soma) }; if (m == null) { m = f.Malha = new Mesh { name = tipo }; m.MarkDynamic(); } f.T = Peca(tipo, m, f.M, _raiz); }
            f.Cor = cor; f.Tempo = 0; f.Vida = vida; f.R = r; f.Gira = UnityEngine.Random.value * 360; f.T.localRotation = Quaternion.identity; f.T.localScale = Vector3.one * 0.01f; f.M.SetColor("_Cor", A(cor, 0)); _fx.Add(f); return f;
        }
        void Anel(Vector3 p, float r, Color cor, float dentro = 0.85f) { var f = Novo("anel" + dentro, Aro(dentro, 48, false), cor, 0.6f, r, false); f.T.localPosition = new Vector3(p.x, 0.3f, p.z); }
        void Coluna(Vector3 p, Color cor, float alto) { var f = Novo("coluna", Tubo(), cor, 0.9f, alto, true); f.T.localPosition = new Vector3(p.x, 0, p.z); }
        void Estrela(Vector3 p, float r, Color cor, float vida = 0.35f) { var f = Novo("clarao", _c.Quadro(), cor, vida, r, false, "clarao"); f.T.localPosition = p; }
        void Vento(float r, Color cor, float vida, float lado) { var f = Novo("vento", Espiral(), cor, vida, r, true); f.Gira = lado; f.T.localPosition = new Vector3(0, 0.4f, 0); }
        // linha quebrada: traço preto, cor e miolo branco
        void Relampago(Vector3 a, Vector3 b, Color cor, float w, float vida)
        {
            var f = Novo("relampago", null, Color.white, vida, 1, false); f.T.localPosition = Vector3.zero; f.T.localScale = Vector3.one; int n = Mathf.Max(4, Mathf.RoundToInt(Vector3.Distance(a, b) / 3)); var d = b - a; var lado = new Vector3(-d.z, 0, d.x).normalized; if (lado.magnitude < 0.1f) lado = Vector3.right; var q = new Vector3[n + 1];
            for (int i = 0; i <= n; i++) { q[i] = a + d * (i / (float)n); if (i > 0 && i < n) q[i] += lado * ((UnityEngine.Random.value - 0.5f) * 2.4f) + new Vector3(0, (UnityEngine.Random.value - 0.5f) * 1.6f, 0); }
            var p = new List<Vector3>(); var c = new List<Color>(); var ix = new List<int>(); float[] larg = { w * 1.9f, w * 1.35f, w * 0.55f }; Color[] cores = { new Color(0.02f, 0.024f, 0.047f), cor, Color.white };
            for (int j = 0; j < 3; j++) for (int i = 0; i <= n; i++) { var t = q[Mathf.Min(n, i + 1)] - q[Mathf.Max(0, i - 1)]; var l = Vector3.Cross(q[i] - _camP, t).normalized * larg[j]; int k = p.Count; p.Add(q[i] - l); p.Add(q[i] + l); c.Add(cores[j]); c.Add(cores[j]); if (i < n) Fita(ix, k); }
            f.Malha.Clear(); f.Malha.vertices = p.ToArray(); f.Malha.colors = c.ToArray(); f.Malha.triangles = ix.ToArray(); f.Malha.bounds = new Bounds(Vector3.zero, Vector3.one * 400);
        }
        void Efeito(float dt)
        {
            for (int i = _fx.Count - 1; i >= 0; i--)
            {
                var f = _fx[i]; f.Tempo += dt; float k = f.Tempo / f.Vida, e = 1 - (1 - k) * (1 - k), op; if (k >= 1) { f.T.gameObject.SetActive(false); if (!_fxLivres.TryGetValue(f.Tipo, out var l)) _fxLivres[f.Tipo] = l = new Stack<Fx>(); l.Push(f); _fx.RemoveAt(i); continue; }
                switch (f.Tipo)
                {
                    case "clarao": f.T.localScale = Vector3.one * f.R * (0.4f + 0.6f * e); f.T.localRotation = _camQ * Quaternion.AngleAxis(f.Gira, Vector3.forward); op = 1 - k * k; break;
                    case "relampago": op = k < 0.6f ? (UnityEngine.Random.value < 0.15f ? 0.35f : 1) : 1 - (k - 0.6f) / 0.4f; break;
                    case "vento": f.T.localScale = Vector3.one * f.R * (0.3f + 0.75f * e); f.T.localRotation = f.T.localRotation * Quaternion.AngleAxis(-dt * 183 * f.Gira * (1 - k * 0.6f), Vector3.up); op = 0.9f * (1 - k) * Mathf.Min(1, k * 6); break;
                    case "coluna": f.T.localScale = new Vector3(0.6f + k * 0.5f, f.R * Mathf.Min(1, k * 4), 0.6f + k * 0.5f); op = 0.6f * (1 - k); break;
                    default: f.T.localScale = Vector3.one * f.R * (0.2f + 0.8f * k); op = 1 - k; break;
                }
                f.M.SetColor("_Cor", A(f.Cor, op));
            }
        }
        void Depois(float s, Action a) { _depois.Add(new Espera { T = s, A = a }); }

        // ---------- feitiços: saem do cajado como orbe de mana e fazem efeito ao chegar ----------
        Transform _anel; Material _mAnel;
        public override void Lanca(int i, double x, double y, double z, bool cristal)
        {
            var f = _e.D.feiticos[i]; var cor = H(f.cor); _mago.Magia(); _m.Pulso = Mathf.Max(_m.Pulso, 1.8f); Toca?.Invoke("f_" + f.id); Estoura(Ponta, 16, cor);
            var p = f.id == "gelo" || f.id == "vento" ? new Vector3(0, TH + 10, 0) : f.id == "cura" || cristal ? Cristal : Eixo.P((float)x, Mathf.Max(0.8f, (float)y), (float)z); VoaMagia(Ponta, p, cor, 0.38f, null);
        }
        void Cai(Vector3 p, Color cor) { Relampago(Ponta, new Vector3(p.x, 0.8f, p.z), cor, 0.8f, 0.6f); Estrela(new Vector3(p.x, 1.4f, p.z), 10, cor, 0.45f); }
        public override void FeiticoBate(int i, double x, double z, List<Inimigo> quem)
        {
            string id = _e.D.feiticos[i].id; float FR = (float)Batalha.Mata; Vector3 o = Vector3.zero;
            if (id == "fogo") { float R = _e.Tem("fogo2") ? 9 : 6; var p = Eixo.P((float)x, 0, (float)z); Anel(p, R * 1.3f, H("#ff8a5b"), 0.6f); Anel(p, R * 0.7f, H("#f2d35a"), 0.6f); Estoura(p + Vector3.up * 0.6f, 50, H("#ff8a5b")); Estoura(p + Vector3.up * 0.6f, 26, H("#f2d35a")); Estrela(p + Vector3.up * 1.5f, R * 5, H("#ff9a5b"), 0.7f); Estrela(p + Vector3.up * 1.8f, R * 2.8f, H("#ffe08a"), 0.45f); Coluna(p, H("#ff8a5b"), 7); _m.Treme(0.7f); Clarao?.Invoke(H("#dfeaff"), 0.28f); }
            else if (id == "raio") { bool um = true; foreach (var e in quem) { var p = Em(e); Cai(p, H("#d9ccff")); Estoura(p + Vector3.up, um ? 36 : 20, H("#d9ccff")); if (um) Anel(p, 5, H("#b59cff"), 0.6f); um = false; } _m.Treme(0.6f); Clarao?.Invoke(H("#dfeaff"), 0.24f); }
            else if (id == "gelo") { int n = 0; foreach (var e in quem) { var p = Em(e, 1); Estoura(p, 8, H("#bfeaff")); if (n++ < 14) Estrela(p, 6, H("#9fe2ff"), 0.6f); } Anel(o, FR + 2, H("#5fd0ff"), 0.75f); Anel(o, (SR + FR) / 2, H("#bfeaff"), 0.75f); Anel(o, SR + 1, H("#5fd0ff"), 0.6f); Coluna(o, H("#9fe2ff"), TH + 14); _m.Treme(0.35f); }
            else if (id == "cadeia") { Vector3 antes = o; int n = 0; foreach (var e in quem) { var p = Em(e); if (n++ == 0) Cai(p, H("#f2d35a")); else { Relampago(antes + Vector3.up * 1.2f, p + Vector3.up * 1.2f, H("#f2d35a"), 0.5f, 0.45f + n * 0.04f); Estrela(p + Vector3.up * 1.2f, 6, H("#fff0a0")); } Estoura(p + Vector3.up, 12, H("#f2d35a")); antes = p; } _m.Treme(0.45f); }
            else if (id == "vento") { foreach (var e in quem) Estoura(Em(e, 1), 6, H("#bff7e3")); Vento(FR + 4, H("#8ff0cf"), 1.1f, 1); Vento((FR + 4) * 0.6f, Color.white, 0.8f, -1); Anel(o, SR + 2, H("#8ff0cf"), 0.75f); Anel(o, FR, H("#bff7e3"), 0.75f); _m.Treme(0.4f); }
            else if (id == "cura") { _bate = 0.6f; Anel(o, SR, Verde, 0.7f); Coluna(o, Verde, TH + 16); Estoura(Cristal, 40, Verde); Depois(0.25f, () => Anel(o, SR * 0.55f, Verde, 0.7f)); Depois(0.5f, () => Anel(o, SR * 0.8f, H("#bff7ef"), 0.7f)); }
        }
        public override void Sinfonia(string[] trio)
        {
            Anel(Vector3.zero, SR + 1, H("#f2b45a")); Anel(Vector3.zero, (float)Batalha.Mata - 4, H("#b59cff")); Coluna(Vector3.zero, H("#f2b45a"), 14); _m.Pulso = 2.2f; Toca?.Invoke("sinfonia"); float r = (SR + (float)Batalha.Mata) / 2;
            for (int i = 0; i < 12; i++) { float a = i / 12f * Mathf.PI * 2; var c = H(Array.Find(_e.D.feiticos, f => f.id == trio[i % 3]).cor); var p = Eixo.P(Mathf.Sin(a) * r, 0.8f, Mathf.Cos(a) * r); VoaMagia(Ponta, p, c, 0.6f + 0.04f * i, () => Estoura(p, 8, c)); }
        }
        /// <summary>O anel que mostra onde o feitiço vai cair.</summary>
        public void Mira(bool sim, Vector3 p) { p /= E; if (_anel == null) { if (!sim) return; _anel = Peca("mira", Aro(0.8f, 48, false), _mAnel = Magia(null, 3029), _raiz); _mAnel.SetColor("_Cor", A(H("#ff8a5b"), 0.9f)); } if (_anel.gameObject.activeSelf != sim) _anel.gameObject.SetActive(sim); if (sim) { _anel.localPosition = new Vector3(p.x, 0.35f, p.z); _anel.localScale = Vector3.one * (_e.Tem("fogo2") ? 9 : 6) * (1 + 0.05f * Mathf.Sin(_t * 8)); } }

        // ---------- golpes dos chefes, começo e fim ----------
        public override void GolpeComeca(Inimigo e, DadoGolpe g) { Toca?.Invoke("chefe"); Anel(Em(e), 6, H(e.F.cor), 0.8f); }
        public override void GolpeAcerta(double dano) { _bate = 1; Toca?.Invoke("escudo"); Clarao?.Invoke(H("#ff5a6a"), 0.26f); _m.Treme(0.6f); Anel(Vector3.zero, SR + 1, H("#ff4f6d"), 0.6f); foreach (var e in _b.Inimigos) if (e.F.chefe) { Batida(e.X, 3, e.Z, 1); break; } AoGolpeAcertar?.Invoke(dano); }
        public override void GolpeAcaba(Inimigo e, bool defendeu, bool curou) { if (defendeu) { Toca?.Invoke("escudo"); Estoura(Em(e, 4), 26, H("#ffd36a")); Anel(Em(e), 5, Verde); } if (curou) Coluna(Em(e), H("#7fe3ff"), 9); AoGolpeAcabar?.Invoke(e, defendeu, curou); }
        public override void Comeca(bool lua) { _m.Guerra = true; _m.Lua = lua; _mago.Luta = true; Toca?.Invoke("horda"); AoComecar?.Invoke(lua); }
        void Fim() { _m.FimDaHorda(); _mago.Luta = false; Mira(false, Vector3.zero); }
        public void Cancela() { _m.Guerra = false; _mago.Luta = false; Mira(false, Vector3.zero); }
        public override void Vence(int horda, double bonus, int proxima, bool lua)
        {
            Fim(); Toca?.Invoke("vitoria"); string[] cs = { "#ffd36a", "#ff7ab0", "#7fe3d4", "#b59cff", "#8fe39a" };
            for (int i = 0; i < 6; i++) { var c = H(cs[i % 5]); Depois(i * 0.26f, () => { float a = UnityEngine.Random.value * 6.28f, r = 3 + UnityEngine.Random.value * 6; var p = Eixo.P(Mathf.Sin(a) * r, TH + 3 + UnityEngine.Random.value * 4, Mathf.Cos(a) * r); VoaMagia(Cristal, p, c, 0.5f, () => { Estoura(p, 34, c); }); }); } AoVencer?.Invoke(horda, bonus, proxima, lua);
        }
        public override void Folego() { var c = H("#a8e4ff"); Toca?.Invoke("escudo"); _m.Treme(0.5f); Anel(Vector3.zero, SR + 2, c, 0.8f); Anel(Vector3.zero, SR + 16, Verde, 0.8f); Coluna(Vector3.zero, c, TH + 12); Fala?.Invoke("Segundo Fôlego!", new Vector3(0, TH * 0.6f, 0), c); }
        public override void Perde(double mana) { Fim(); Toca?.Invoke("derrota"); _m.Treme(1); Anel(Vector3.zero, SR + 1, Fraco, 0.6f); AoPerder?.Invoke(mana); }

        // ---------- a fumaça na beira da mata, de onde os bichos saem ----------
        readonly Chapa _fumo; readonly Material _fumoM; float _fk, _brilhoNoCampo;
        void Fumaca(float dt)
        {
            bool vem = _b.Ativa && _m.Guerra; float alvo = !vem ? 0 : _b.Faltam > _b.Inimigos.Count || _b.Inimigos.Exists(x => x.Nasceu < 1.5f) ? 1 : 0.7f; // cheia enquanto eles saem, mais rala no resto da horda
            _fk = Mathf.MoveTowards(_fk, alvo, dt * (_fk < alvo ? 1.1f : 0.4f)); if (_fk <= 0) { _fumo.Some(); return; } if (!_fumo.T.gameObject.activeSelf) _fumo.T.gameObject.SetActive(true); _fumoM.SetFloat("_K", _fk); _fumoM.SetFloat("_T", _t % 3600); _fumoM.SetFloat("_Beira", Mundo.Mata);
        }

        public void Passo(float dt)
        {
            _t += dt; _camP = _m.Cam.transform.position / E; _camQ = _m.Cam.transform.rotation; for (int i = _depois.Count - 1; i >= 0; i--) { var d = _depois[i]; d.T -= dt; if (d.T <= 0) { _depois.RemoveAt(i); d.A(); } }
            foreach (var e in _b.Inimigos) Veste(e, dt); foreach (var s in _b.Tiros) Voa(s); Caem(dt); Fumaca(dt); Escudo(dt); Raio(dt); Efeito(dt);
        }
    }
}
