using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>O Arquimago no terraço: ergue o cajado a cada toque, balança o chapéu e pisca.</summary>
    public class Mago
    {
        public readonly Transform T; readonly Transform _corpo, _braco, _chapeu, _gema, _argola, _olhos; readonly Transform _raio; readonly Material _mraio;
        float _yaw, _ergue, _vErgue, _agacha, _vAgacha, _hx, _vhx, _hz, _vhz, _ultPulso, _ultYaw, _pisca = 2, _fecha, _magia = 9, _olhaPara, _olhaT;
        /// <summary>Tamanho do mago na torre. O rival do duelo usa o mesmo.</summary>
        public const float Tam = 1.25f;
        public Mago(Cena c, Transform raiz)
        {
            var mapa = new Dictionary<int, Transform>(); T = c.Monta(c.Raiz["mago"], raiz, mapa); T.localScale = Vector3.one * Tam;
            foreach (var t in mapa.Values) switch (t.name) { case "corpo": _corpo = t; break; case "braco": _braco = t; break; case "chapeu": _chapeu = t; break; case "gema": _gema = t; break; case "argola": _argola = t; break; case "olhos": _olhos = t; break; case "haste": Haste = t; break; default: if (t.name.StartsWith("gravada", System.StringComparison.Ordinal)) Gravadas[t.name[7] - '0'] = t; break; }
            // raio de mana do cajado até o cristal
            var g = GameObject.CreatePrimitive(PrimitiveType.Cylinder); g.name = "raio de mana"; Object.Destroy(g.GetComponent<Collider>()); _raio = g.transform; _raio.SetParent(raiz, false); _mraio = c.Simples("Chapado"); _mraio.SetColor("_Cor", new Color(0.62f, 0.95f, 0.9f, 0)); _mraio.SetFloat("_ZW", 0); _mraio.SetFloat("_De", (float)UnityEngine.Rendering.BlendMode.SrcAlpha); _mraio.SetFloat("_Para", (float)UnityEngine.Rendering.BlendMode.One); _mraio.renderQueue = 3000; g.GetComponent<MeshRenderer>().sharedMaterial = _mraio;
        }
        /// <summary>Na horda: para onde o cajado aponta (ângulo do original).</summary>
        public bool Luta; public float Mira;
        /// <summary>As partes do cajado que a Forja muda: a haste e as seis runas gravadas nela.</summary>
        public Transform Haste; public readonly Transform[] Gravadas = new Transform[6]; public Transform Argola { get { return _argola; } }
        public Transform Gema { get { return _gema; } }
        public Vector3 PontaDoCajado { get { return _gema.position; } }
        public void Magia() { _magia = 0; }
        /// <summary>Troca as cores do manto: casaco, forro, painel e ouro (o tecido tem desenho em cinza, por isso as três primeiras são mais claras).</summary>
        public void Veste(Cena c, DadoCosmetico r) { for (int i = 0; i < 4; i++) { ColorUtility.TryParseHtmlString(r.cores[i], out var x); float k = i < 3 ? 1 / 0.86f : 1; foreach (var m in c.MateriaisDoPapel("manto" + i)) m.SetColor("_Cor", new Color(x.r * k, x.g * k, x.b * k, 1)); }
            foreach (var o in _enfeites) Object.Destroy(o); _enfeites.Clear(); var a = System.Array.Find(c.A.mantos, x => x.id == r.id); bool liso = a != null && a.liso; if (_capuz == null) { _capuz = new List<GameObject>(); foreach (Transform f in _chapeu) if (f != _olhos && f.GetComponent<MeshRenderer>() != null) _capuz.Add(f.gameObject); } foreach (var g in _capuz) g.SetActive(!liso);
            if (liso) _enfeites.Add(c.Monta(c.Raiz["manto_liso"], _chapeu).gameObject); if (a != null) { if (c.Raiz.TryGetValue("manto_" + a.festa + "_chapeu", out int n)) _enfeites.Add(c.Monta(n, _chapeu).gameObject); if (c.Raiz.TryGetValue("manto_" + a.festa + "_corpo", out n)) _enfeites.Add(c.Monta(n, _corpo).gameObject); }
            var tec = a != null && a.tecido != "" ? Resources.Load<Texture2D>("Efeitos/" + a.tecido) : null; foreach (var m in c.MateriaisDoPapel("manto0")) { if (_tecido == null) _tecido = m.GetTexture("_MainTex"); if (tec != null) { tec.wrapMode = TextureWrapMode.Repeat; m.SetColor("_Cor", Color.white); } m.SetTexture("_MainTex", tec != null ? tec : _tecido); }
            foreach (var q in _olhos.GetComponentsInChildren<MeshRenderer>()) { if (!_olho.TryGetValue(q, out var ms)) _olho[q] = ms = q.sharedMaterials; var l = (Material[])ms.Clone(); if (a != null && a.olhos != "" && ColorUtility.TryParseHtmlString(a.olhos, out var co)) { l[0] = new Material(ms[0]); l[0].SetColor("_Cor", co); l[0].SetColor("_Emi", co * 0.9f); } q.sharedMaterials = l; }
        }
        readonly List<GameObject> _enfeites = new List<GameObject>(); List<GameObject> _capuz; Texture _tecido; readonly Dictionary<MeshRenderer, Material[]> _olho = new Dictionary<MeshRenderer, Material[]>();
        // de vez em quando, parado, o mago gira o cajado, bate com ele no chão, olha em volta, se espreguiça ou faz carinho na raposa
        string _mania = ""; float _manK, _manEm = 6, _manYaw; bool _manFez; static readonly string[] ManLista = { "gira", "bate", "olha", "espreguica", "gira", "olha", "carinho", "carinho" }; static readonly float[] ManDura = { 1.3f, 1.1f, 3.2f, 2, 1.3f, 3.2f, 2.6f, 2.6f }; int _manI;
        public System.Func<Vector3?> Raposa; public System.Action AoAcariciar; public System.Action<Vector3, int> Faiscas;
        void Manias(float dt, Mundo m, ref float ax, ref float ay, ref float cx, ref float sy)
        {
            if (Luta || m.Pulso > 0.3f) { _mania = ""; _manEm = Mathf.Max(_manEm, 4); } _manYaw = 0; var r = Raposa?.Invoke(); if (_mania == "") { if ((_manEm -= dt) > 0) return; _manI = Random.Range(0, r.HasValue ? 8 : 6); _mania = ManLista[_manI]; _manK = 0; _manFez = false; }
            _manK += dt / ManDura[_manI]; float k = Mathf.Min(1, _manK), e = Mathf.Sin(Mathf.PI * k); switch (_mania)
            {
                case "gira": ay = k < 1 ? k * Mathf.PI * 2 : 0; ax -= e * 0.5f; if (!_manFez && k > 0.5f) { _manFez = true; Faiscas?.Invoke(PontaDoCajado, 10); } break;
                case "bate": ax -= (k < 0.55f ? Mathf.Sin(Mathf.PI * k / 0.55f) : 0) * 0.55f; if (!_manFez && k > 0.55f) { _manFez = true; Faiscas?.Invoke(T.position + Vector3.up * 0.2f, 12); } break;
                case "olha": _manYaw = Mathf.Sin(k * Mathf.PI * 2) * 0.75f * e; break;
                case "espreguica": sy += e * 0.07f; ax -= e * 0.9f; cx -= e * 0.08f; break;
                default: if (r.HasValue) _manYaw = Eixo.Volta(Mathf.Atan2(r.Value.x, -r.Value.z) - m.Yaw) * e; cx += e * 0.12f; ax += e * 0.35f; if (!_manFez && k > 0.4f) { _manFez = true; AoAcariciar?.Invoke(); } break;
            }
            if (_manK >= 1) { _mania = ""; _manEm = 7 + Random.value * 9; }
        }
        public void Passo(float dt, float t, Mundo m)
        {
            float h = Mathf.Min(dt, 0.05f), pulso = m.Pulso; T.localPosition = new Vector3(0, m.TH + 0.6f, 0);
            _olhaT -= dt; if (_olhaT <= 0) { _olhaT = 3 + Random.value * 6; _olhaPara = Random.value < 0.5f ? 0 : (Random.value - 0.5f) * 1.4f; }
            _yaw += Eixo.Volta((Luta ? Mira : m.Yaw + (_mania == "" ? _olhaPara : _manYaw)) - _yaw) * Mathf.Min(1, dt * 4); T.localRotation = Eixo.YXZ(0, _yaw, 0);
            _vErgue += (((Luta ? 1 : pulso) - _ergue) * 160 - _vErgue * 13) * h; _ergue += _vErgue * h; if (pulso > _ultPulso + 0.25f) { _vAgacha -= 2.2f; _vhx += 7; } _ultPulso = pulso;
            float ax = -0.15f - _ergue * 0.35f, az = Mathf.Sin(t * 1.2f) * 0.04f - _ergue * 0.25f, cx = 0, sy = 1, ay = 0; Manias(dt, m, ref ax, ref ay, ref cx, ref sy); m.Sombra(T.position.x, T.position.y + 0.3f, T.position.z, 1.4f);
            _vAgacha += (-_agacha * 220 - _vAgacha * 14) * h; _agacha += _vAgacha * h; float q = Mathf.Clamp(_agacha, -0.25f, 0.25f), s = 1 + Mathf.Sin(t * 1.6f) * 0.02f;
            _magia += dt; if (_magia < 0.75f) { float k = _magia / 0.75f, e = Mathf.Sin(Mathf.PI * Mathf.Min(1, k * 1.3f)); ax -= 1.1f * e; cx += 0.14f * e; sy += 0.05f * e; }
            _braco.localRotation = Eixo.XYZ(ax, ay, az); _corpo.localRotation = Eixo.XYZ(cx, 0, Mathf.Sin(t * 0.8f) * 0.025f); _corpo.localScale = new Vector3(s * (1 - q * 0.5f), sy * (1 + q), s * (1 - q * 0.5f));
            float yv = Eixo.Volta(_yaw - _ultYaw) / Mathf.Max(h, 1e-3f); _ultYaw = _yaw; _vhz += (-_hz * 70 - _vhz * 6 + Mathf.Clamp(yv, -3, 3) * 4 + (Mathf.Sin(t * 1.3f) * 0.02f + m.Rajada * 0.12f) * 70) * h; _hz += _vhz * h; _vhx += (-_hx * 70 - _vhx * 6 + _ergue * 6) * h; _hx += _vhx * h;
            _chapeu.localRotation = Eixo.XYZ(Mathf.Clamp(_hx * 0.6f, -0.35f, 0.35f), 0, Mathf.Clamp(_hz * 0.5f, -0.3f, 0.3f));
            _pisca -= dt; if (_pisca <= 0) { _fecha = 0.14f; _pisca = Random.value < 0.2f ? 0.25f : 2 + Random.value * 3.5f; } _fecha = Mathf.Max(0, _fecha - dt); _olhos.localScale = new Vector3(1, _fecha > 0 ? 0.15f : 1, 1);
            _argola.localRotation = Eixo.XYZ(t * 2.2f, t * 1.3f, 0); _argola.localScale = Vector3.one * (1 + _ergue * 0.5f);
            _raio.gameObject.SetActive(pulso > 0.02f); if (pulso > 0.02f) { Vector3 a = PontaDoCajado, b = m.Cristal.position, d = b - a; float l = d.magnitude; _raio.position = (a + b) / 2; _raio.rotation = Quaternion.FromToRotation(Vector3.up, d / l); _raio.localScale = new Vector3(0.14f * (1 + pulso), l / 2, 0.14f * (1 + pulso)); _mraio.SetColor("_Cor", new Color(0.62f, 0.95f, 0.9f, Mathf.Min(1, pulso) * 0.8f)); }
        }
    }

    /// <summary>Casas e familiares. Cada familiar segue uma rotina própria perto da sua casa; até 4 por lugar.</summary>
    public class Moradores
    {
        class Um { public readonly Mola Mo = new Mola(); public float Y, Vy, Larg; public Transform T; public List<Cena.Anime> A; public float Escala, Nasce = -1, K, Falta, Tau, Dist = 1, Yaw, Espera; public int J, I; public bool Anda, Soltou; public float Pulo = 1; public CPasso[] Meu; public Vector2 Sep; public Vector3 De, Para, P; }
        class Tipo { public DadoFamiliar D; public CRotina R; public CCasa Casa; public Transform C; public IRecanto Canto; public float Surge = -1; public readonly List<Um> L = new List<Um>(); }
        readonly Cena _c; readonly Transform _raiz; readonly List<Tipo> _t = new List<Tipo>(); readonly Efeitos _ef; readonly Mundo _m;
        public const int Max = 4;
        public Moradores(Cena c, Transform raiz, Dados d, Efeitos ef, Mundo m)
        {
            _c = c; _raiz = raiz; _ef = ef; _m = m;
            foreach (var f in d.familiares) _t.Add(new Tipo { D = f, R = System.Array.Find(c.A.rotinas, r => r.id == f.id), Casa = System.Array.Find(c.A.casas, r => r.id == f.id) });
        }
        /// <summary>A casa deste familiar fica dentro da muralha?</summary>
        public System.Func<int, bool> Cabe;
        // o quarto familiar faz a rotina do primeiro ao contrário, do outro lado, e nunca sobe no mesmo poleiro
        static CPasso Passo0(CRotina r, Um u, int i)
        {
            var q = r.seqs[u.J % r.seqs.Length].passos; if (u.J < r.seqs.Length) return q[i]; if (u.Meu == null) u.Meu = new CPasso[q.Length]; if (u.Meu[i] != null) return u.Meu[i];
            var p = q[q.Length - 1 - i]; float chao = 99; foreach (var x in q) if (x.y >= 0) chao = Mathf.Min(chao, x.y); bool poleiro = p.f < 3; return u.Meu[i] = new CPasso { f = poleiro ? 6.5f : p.f + 0.8f, s = poleiro ? 3.6f : Mathf.Abs(p.s) < 0.6f ? -2 : -p.s, y = poleiro ? r.voa ? Mathf.Max(chao, 2.4f) : Mathf.Min(chao, 0.25f) : p.y, seg = p.seg + 0.7f, acao = poleiro ? r.voa ? "hover" : "look" : p.acao, olha = p.olha };
        }
        /// <summary>A casa que a câmera está vendo de perto; -1 = nenhuma.</summary>
        public int Vista = -1;
        public bool TemCasa(int i) { return i >= 0 && _t[i].Casa != null && _t[i].L.Count > 0; }
        /// <summary>Leva a câmera para perto da casa, pelo lado com mais espaço livre.</summary>
        public void CameraDaCasa(int i)
        {
            var c = _t[i].Casa; float dir = 9, esq = 9, R = Mathf.Sqrt(c.x * c.x + c.z * c.z), alto = 0, soma = 0; int q = 0; foreach (var t in _t) { if (t.Casa == null || t == _t[i] || t.C == null) continue; float d = Eixo.Volta(t.Casa.a - c.a), r = Mathf.Sqrt(t.Casa.x * t.Casa.x + t.Casa.z * t.Casa.z); if (Mathf.Abs(r - R) > 9) continue; if (d > 0) dir = Mathf.Min(dir, d); else esq = Mathf.Min(esq, -d); }
            foreach (var s in _t[i].R.seqs) foreach (var p in s.passos) { alto = Mathf.Max(alto, p.y); soma += Mathf.Max(0, p.y); q++; } Vista = i; if (_t[i].Canto != null) { _m.AproximaCasa(new Vector3(c.x, 0, -c.z), c.a, _t[i].Canto.Meia, _t[i].Canto.Altura, dir >= esq ? 0.34f : -0.34f); return; } _m.AproximaCasa(new Vector3(c.x, 0, -c.z), c.a, (6.6f + alto * 0.24f + (R > 45 ? 1.5f : 0)) * Mundo.Casa, Mathf.Clamp(soma / q * 0.85f, 2.2f, 7) * Mundo.Casa, dir >= esq ? 1 : -1);
        }
        /// <summary>A casa (ou o familiar) embaixo do dedo; -1 se não houver.</summary>
        public int Perto(Vector2 p, System.Func<Vector3, Vector3> tela, System.Func<Vector3, bool> tapado)
        {
            int qual = -1; float perto = 1; for (int i = 0; i < _t.Count; i++)
            {
                if (!TemCasa(i)) continue; var c = _t[i].Casa; var m = new Vector3(c.x, 3.9f, c.z); var s = tela(m); if (s.z > 0 && !tapado(m)) { float r = Mathf.Max(26, Mathf.Abs(tela(m + Vector3.up * 4.8f).y - s.y)), d = Vector2.Distance(s, p) / r; if (d < perto) { perto = d; qual = i; } }
                foreach (var u in _t[i].L) { var o = u.T.position + Vector3.up; s = tela(o); if (s.z <= 0 || tapado(o)) continue; float d = Vector2.Distance(s, p) / 30; if (d < perto) { perto = d; qual = i; } }
            }
            return qual;
        }
        /// <summary>O familiar mais perto do dedo dá um pulo; devolve onde ele está.</summary>
        public Vector3? Alegra(int i, Vector2 p, System.Func<Vector3, Vector3> tela)
        {
            Um m = null; float perto = 90; foreach (var u in _t[i].L) { var s = tela(u.T.position + Vector3.up); float d = Vector2.Distance(s, p); if (s.z > 0 && d < perto) { perto = d; m = u; } } if (m == null) return null; m.Pulo = 0; return m.T.position + Vector3.up * 2;
        }
        /// <summary>Durante a horda os familiares se escondem.</summary>
        public bool Abrigo; float _abriga;
        public static Color Cor(DadoFamiliar f) { return ColorUtility.TryParseHtmlString(f.cor, out var c) ? c : new Color(0.5f, 0.89f, 0.83f); }
        /// <summary>Onde o orbe da invocação deve chegar.</summary>
        public Vector3 Lugar(int i) { var t = _t[i]; return t.Casa == null ? _m.Cristal.position : new Vector3(t.Casa.x, 3.7f, t.Casa.z); }
        // ponto da rotina: f metros da casa em direção à torre, s para o lado, y de altura (eixos do original)
        static Vector3 Ponto(CCasa h, CPasso p) { float ca = Mathf.Cos(h.a), sa = Mathf.Sin(h.a), f = p.f * Mundo.Casa, s = p.s * Mundo.Casa; return new Vector3(h.x - sa * f + ca * s, p.y * (p.y > 0.6f ? Mundo.Casa : 1), -h.z - ca * f - sa * s); }

        /// <summary>Deixa à vista os familiares que o jogador tem. Com "magia", a casa e o familiar surgem do feitiço; sem ela, já aparecem prontos.</summary>
        public void Mostra(int[] quantos, bool magia)
        {
            for (int i = 0; i < _t.Count; i++)
            {
                var t = _t[i]; int n = Cabe != null && !Cabe(i) ? 0 : Mathf.Min(Max, quantos[i]);
                if (n == 0) { if (t.Canto != null) { t.Canto.Limpa(); t.Canto.Coisas(0, 0, 0, false); } if (t.C != null) { Object.Destroy(t.C.gameObject); t.C = null; } foreach (var u in t.L) Object.Destroy(u.T.gameObject); t.L.Clear(); continue; }
                if (t.C == null && t.Casa != null) { t.C = _c.Monta(_c.Raiz["casa_" + t.D.id], _raiz); t.Surge = magia ? 0 : -1; t.C.localScale = Vector3.one * (magia ? 0.001f : Mundo.Casa); if (magia) _ef.Estoura(new Vector3(t.Casa.x, 2, t.Casa.z), 26, Cor(t.D)); }
                while (t.L.Count < n)
                {
                    int raiz = _c.Raiz["fam_" + t.D.id]; var mapa = new Dictionary<int, Transform>(); var u = new Um { J = t.L.Count, T = _c.Monta(raiz, _raiz, mapa), Espera = 0.5f }; u.A = _c.Animes(raiz, mapa); u.Escala = _c.A.nos[raiz].s[0] * (t.Casa != null ? Mundo.Bicho : 1); u.Larg = _c.Largura(raiz); u.Nasce = magia ? 0 : -1;
                    if (t.Casa != null) { u.Yaw = t.Casa.a + Mathf.PI; var p = t.R.seqs[u.J % t.R.seqs.Length].passos[0]; p = Passo0(t.R, u, 0); u.De = u.Para = Ponto(t.Casa, p); u.Falta = p.seg * (0.35f + 0.3f * u.J); } else { u.P = u.De = u.Para = new Vector3(0, _m.TH + _c.A.medidas.CRY_Y, 2); u.K = 1; }
                    t.L.Add(u); if (t.D.id == "vela") { if (t.Canto == null) t.Canto = new CantoDoAprendiz(_c, _m, _ef, _raiz, t.Casa); t.Canto.Entra(u.J, u.T, mapa, raiz); } if (magia) _ef.Estoura(t.Casa != null ? Eixo.P(u.De.x, u.De.y + 1, u.De.z) : Lugar(i), 14, Cor(t.D));
                }
            }
        }
        public void Passo(float dt, float t)
        {
            dt = Mathf.Min(0.1f, dt); _abriga += ((Abrigo ? 1 : 0) - _abriga) * Mathf.Min(1, dt * (Abrigo ? 3 : 1.5f)); if (!Abrigo && _abriga < 0.004f) _abriga = 0; bool some = _abriga > 0.97f;
            for (int i = 0; i < _t.Count; i++)
            {
                var g = _t[i]; if (g.Surge >= 0) { g.Surge += dt / 0.9f; float x = Mathf.Min(1, g.Surge); g.C.localScale = Vector3.one * Mathf.Max(0.001f, Molinha(x) * Mundo.Casa); if (x >= 1) { g.C.localScale = Vector3.one * Mundo.Casa; g.Surge = -1; } }
                if (g.Canto != null && g.C != null) g.Canto.Coisas(dt, t, g.C.localScale.x / Mundo.Casa, Vista == i); else if (g.Casa != null && !some) Separa(g, dt);
                foreach (var u in g.L)
                {
                    bool fora = some || (Vista >= 0 && i != Vista && (u.T.position - _m.Cam.transform.position).sqrMagnitude < 170); if (u.T.gameObject.activeSelf == fora) u.T.gameObject.SetActive(!fora); if (some) continue; float sc = 1; if (g.Casa == null) Faisca(u, t, dt); else if (g.Canto != null) { u.Pulo = Mathf.Min(1, u.Pulo + dt / 0.8f); u.De.y = u.Para.y = g.Canto.Passo(u.J, dt, t, u.Pulo); } else sc = Rotina(g, u, t, dt);
                    if (u.Nasce >= 0) { u.Nasce += dt / 0.7f; if (u.Nasce >= 1) u.Nasce = -1; else { sc = Mathf.Max(0.001f, Molinha(u.Nasce)); u.T.localRotation *= Quaternion.Euler(0, -(1 - u.Nasce) * 200, 0); } }
                    u.T.localScale = g.Casa == null ? Vector3.one * u.Escala * sc * (1 - _abriga) : Estica(g, u, t, dt, u.Escala * sc * (1 - _abriga)); if (!fora && g.Canto == null) Cena.Anima(u.A, t + u.J * 1.7f + i);
                }
            }
        }
        // dois familiares nunca ficam um dentro do outro: quem chega perto demais escorrega para o lado
        static void Separa(Tipo g, float dt)
        {
            for (int a = 0; a < g.L.Count; a++) { var u = g.L[a]; u.Sep *= Mathf.Max(0, 1 - dt * 0.7f); for (int b = 0; b < g.L.Count; b++) { if (a == b) continue; var v = g.L[b]; var d = u.T.localPosition - v.T.localPosition; float min = Mathf.Max(1.5f, u.Larg * u.Escala * 1.15f), h = new Vector2(d.x, d.z).magnitude; if (h >= min || Mathf.Abs(d.y) > min) continue; var dir = h < 0.05f ? new Vector2(Mathf.Cos(a * 2.1f), Mathf.Sin(a * 2.1f)) : new Vector2(d.x, d.z) / h; u.Sep += dir * ((min - h) * Mathf.Min(1, dt * 3)); } u.Sep = Vector2.ClampMagnitude(u.Sep, 2.6f); }
        }
        // amassa ao cair e ao pisar, estica ao subir; e põe a sombra no chão
        Vector3 Estica(Tipo g, Um u, float t, float dt, float s)
        {
            float y = u.T.localPosition.y, k = 0; bool voa = g.R.voa; if (u.Nasce < 0 && dt > 0)
            {
                float vy = (y - u.Y) / dt; bool salto = Mathf.Abs(vy) > 30; if (!salto) { if (u.Vy < -1.1f && vy > -0.4f) u.Mo.V += Mathf.Max(-3.6f, u.Vy * 0.85f); k = Mathf.Clamp(vy * (voa ? 0.022f : 0.045f), -0.07f, 0.15f); }
                if (u.Anda && !voa) k += (Mathf.Abs(Mathf.Sin(t * g.R.passo)) - 0.5f) * 0.11f; u.Vy = salto ? 0 : vy; u.Mo.Passo(dt); k += u.Mo.Q;
            }
            u.Y = y; float e = u.Anda ? u.K : 1, chao = voa ? 0 : u.De.y + (u.Para.y - u.De.y) * e; var p = u.T.localPosition; _m.Sombra(p.x, chao + (p.x * p.x + p.z * p.z < 175 ? 0.62f : 0.17f), p.z, u.Larg * s * 1.6f * Mathf.Max(0.45f, 1 - Mathf.Max(0, y - chao) * 0.05f)); return Mola.Amassa(s, k);
        }
        static float Molinha(float x) { return 1 + 2.7f * Mathf.Pow(x - 1, 3) + 1.7f * Mathf.Pow(x - 1, 2); }

        float Rotina(Tipo g, Um b, float t, float dt)
        {
            var h = g.Casa; var r = g.R; var seq = r.seqs[b.J % r.seqs.Length].passos; var st = Passo0(r, b, b.I); float x, y, z, yawT = b.Yaw, pitch = 0, roll = 0, sc = 1;
            if (b.Anda)
            {
                b.K = Mathf.Min(1, b.K + dt * r.v * 1.35f / b.Dist); float e = r.voa ? b.K * b.K * (3 - 2 * b.K) : b.K; x = b.De.x + (b.Para.x - b.De.x) * e; z = b.De.z + (b.Para.z - b.De.z) * e; y = b.De.y + (b.Para.y - b.De.y) * e + Mathf.Sin(b.K * Mathf.PI) * r.pulo * Mathf.Min(1, b.Dist / 4);
                float dx = b.Para.x - b.De.x, dz = b.Para.z - b.De.z; if (dx * dx + dz * dz > 0.04f) yawT = Mathf.Atan2(dx, dz);
                if (r.voa) pitch = 0.12f; else { y += Mathf.Abs(Mathf.Sin(t * r.passo)) * r.bob; roll = Mathf.Sin(t * r.passo) * 0.07f; }
                if (b.K >= 1) { b.Anda = false; b.Falta = st.seg; b.Tau = 0; b.Soltou = false; }
            }
            else
            {
                b.Tau += dt; b.Falta -= dt; float tau = b.Tau, k = b.J * 1.7f; x = b.Para.x; y = b.Para.y; z = b.Para.z;
                if (st.olha == "t") yawT = Mathf.Atan2(-x, -z); else if (st.olha == "h") yawT = Mathf.Atan2(h.x - x, -h.z - z);
                switch (st.acao)
                {
                    case "ler": pitch = 0.14f + Mathf.Sin(tau * 1.2f) * 0.05f; yawT += Mathf.Sin(tau * 0.4f + k) * 0.15f; break;
                    case "work": pitch = Mathf.Max(0, Mathf.Sin(tau * 4)) * 0.4f; y += Mathf.Max(0, Mathf.Sin(tau * 4 + 2)) * 0.06f; break;
                    case "look": yawT += Mathf.Sin(tau * 1.3f) * 0.8f; break;
                    case "hop": y += Mathf.Abs(Mathf.Sin(tau * 5)) * 0.45f; break;
                    case "spin": yawT = b.Yaw + dt * 6; break;
                    case "cast": yawT = b.Yaw + dt * (tau < 1 ? 7 : 0); y += Mathf.Max(0, Mathf.Sin(tau * 3)) * 0.2f; if (!b.Soltou && tau > 0.9f) { b.Soltou = true; _ef.Estoura(Eixo.P(x, y + 2.3f, z), 8, new Color(1, 0.84f, 0.42f)); } break;
                    case "sleep": pitch = 0.08f; y -= 0.04f; sc = 1 + Mathf.Sin(tau * 1.6f) * 0.035f; break;
                    case "hover": y += Mathf.Sin(tau * 2 + k) * 0.35f; break;
                    case "twinkle": sc = 1 + Mathf.Sin(tau * 5) * 0.14f; yawT = b.Yaw + dt * 1.2f; y += Mathf.Sin(tau * 1.5f) * 0.25f; break;
                    default: sc = 1 + Mathf.Sin(tau * 1.6f) * 0.02f; break;
                }
                if (b.Falta <= 0) { b.De = b.Para; b.I = (b.I + 1) % seq.Length; b.Para = Ponto(h, Passo0(r, b, b.I)); b.Dist = Mathf.Max(0.3f, Vector3.Distance(b.De, b.Para)); b.K = 0; b.Anda = true; }
            }
            b.Yaw = st.acao == "spin" || st.acao == "cast" || st.acao == "twinkle" ? yawT : b.Yaw + Eixo.Volta(yawT - b.Yaw) * Mathf.Min(1, dt * 6);
            x += b.Sep.x; z -= b.Sep.y; if (b.Pulo < 1) { b.Pulo += dt / 0.7f; float k = Mathf.Min(1, b.Pulo); y += Mathf.Sin(k * Mathf.PI) * 1.7f; b.T.localPosition = Eixo.P(x, y, z); b.T.localRotation = Eixo.YXZ(pitch, b.Yaw + k * 6.2832f, roll); return sc; }
            b.T.localPosition = Eixo.P(x, y, z); b.T.localRotation = Eixo.YXZ(pitch, b.Yaw, roll); return sc;
        }
        // as Faíscas moram no cristal: uma faz um oito, a outra sobe e desce em espiral
        void Faisca(Um u, float t, float dt)
        {
            float cy = _m.TH + _c.A.medidas.CRY_Y, x, y, z;
            if (u.J % 2 == 0) { x = Mathf.Sin(t * 0.9f) * 2.6f; z = Mathf.Sin(t * 1.8f) * 1.3f; y = cy + Mathf.Sin(t * 1.3f) * 0.5f; }
            else { float a = t * 1.7f, r = 1.6f + Mathf.Sin(t * 0.5f) * 0.7f; x = Mathf.Cos(a) * r; z = Mathf.Sin(a) * r; y = cy + Mathf.Sin(t * 0.6f) * 1.6f; }
            float dx = x - u.P.x, dz = z - u.P.z; if (Mathf.Abs(dx) + Mathf.Abs(dz) > 1e-3f) u.Yaw = Mathf.Atan2(dx, dz); u.P = new Vector3(x, y, z); u.T.localPosition = Eixo.P(x, y, z); u.T.localRotation = Eixo.YXZ(0, u.Yaw, 0);
        }
    }

    /// <summary>Faíscas e orbes de mana. Tudo reaproveitado: nada é criado durante o jogo.</summary>
    public class Efeitos
    {
        struct Fa { public Vector3 P, V; public float T, L; public Color32 C; }
        readonly Fa[] _f = new Fa[500]; int _n; readonly Mesh _malha; readonly Vector3[] _v; readonly Color32[] _c; readonly Bounds _tudo = new Bounds(Vector3.zero, Vector3.one * 1000); bool _limpa;
        class Orbe { public Transform T; public Material M; public Vector3 De, Para; public float K = 1, Dur, Alto; public System.Action Fim; }
        readonly List<Orbe> _o = new List<Orbe>(); readonly Cena _cena; readonly Transform _raiz;
        public Efeitos(Cena c, Transform raiz)
        {
            _cena = c; _raiz = raiz; int m = _f.Length; _v = new Vector3[m * 4]; _c = new Color32[m * 4]; var ix = new int[m * 6];
            for (int i = 0; i < m; i++) { int a = i * 6, b = i * 4; ix[a] = b; ix[a + 1] = b + 1; ix[a + 2] = b + 2; ix[a + 3] = b; ix[a + 4] = b + 2; ix[a + 5] = b + 3; }
            _malha = new Mesh { name = "faíscas" }; _malha.MarkDynamic(); _malha.vertices = _v; _malha.colors32 = _c; _malha.triangles = ix; _malha.bounds = _tudo;
            var g = new GameObject("faíscas"); g.transform.SetParent(raiz, false); g.AddComponent<MeshFilter>().sharedMesh = _malha; var r = g.AddComponent<MeshRenderer>(); var mat = c.Simples("Chapado"); mat.SetFloat("_Lados", 0); r.sharedMaterial = mat; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        }
        public void Estoura(Vector3 p, int n, Color cor)
        {
            for (int k = 0; k < n; k++) { int i = _n < _f.Length ? _n++ : Random.Range(0, _f.Length); _f[i] = new Fa { P = p, V = new Vector3((Random.value - 0.5f) * 6, (Random.value * 0.9f + 0.2f) * 6, (Random.value - 0.5f) * 6), L = 0.6f + Random.value * 0.5f, C = cor }; }
        }
        public void Voa(Vector3 de, Vector3 para, Color cor, float dur, System.Action fim)
        {
            Orbe o = null; foreach (var x in _o) if (x.K >= 1) { o = x; break; }
            if (o == null) { var g = new GameObject("orbe de mana"); g.transform.SetParent(_raiz, false); g.AddComponent<MeshFilter>().sharedMesh = _cena.Quadro(); o = new Orbe { T = g.transform, M = _cena.BrilhoNovo(cor) }; g.AddComponent<MeshRenderer>().sharedMaterial = o.M; _o.Add(o); }
            o.De = de; o.Para = para; o.K = 0; o.Dur = dur; o.Alto = 4 + Vector3.Distance(de, para) * 0.15f; o.Fim = fim; o.M.SetColor("_Cor", cor); o.T.position = de; o.T.gameObject.SetActive(true);
        }
        public void Passo(float dt, Camera cam)
        {
            foreach (var o in _o.ToArray()) if (o.K < 1) { o.K = Mathf.Min(1, o.K + dt / o.Dur); float e = o.K * o.K * (3 - 2 * o.K); var p = Vector3.Lerp(o.De, o.Para, e); p.y += Mathf.Sin(o.K * Mathf.PI) * o.Alto; o.T.position = p; o.T.localScale = Vector3.one * (2.4f + Mathf.Sin(o.K * 30) * 0.3f); if (Random.value < dt * 40) Estoura(p, 1, o.M.GetColor("_Cor")); if (o.K >= 1) { o.T.gameObject.SetActive(false); var f = o.Fim; o.Fim = null; f?.Invoke(); } }
            if (_n == 0) { if (!_limpa) { System.Array.Clear(_v, 0, _v.Length); _malha.vertices = _v; _limpa = true; } return; }
            _limpa = false; Vector3 dx = cam.transform.right, dy = cam.transform.up;
            for (int i = _n - 1; i >= 0; i--) { _f[i].T += dt; if (_f[i].T > _f[i].L) { _f[i] = _f[--_n]; continue; } _f[i].V.y -= 9 * dt; _f[i].P += _f[i].V * dt; }
            for (int i = 0; i < _f.Length; i++)
            {
                int b = i * 4; if (i >= _n) { _v[b] = _v[b + 1] = _v[b + 2] = _v[b + 3] = Vector3.zero; continue; }
                float s = 0.16f * (1 - _f[i].T / _f[i].L); var p = _f[i].P; _v[b] = p - dx * s; _v[b + 1] = p + dy * s * 1.4f; _v[b + 2] = p + dx * s; _v[b + 3] = p - dy * s * 1.4f; _c[b] = _c[b + 1] = _c[b + 2] = _c[b + 3] = _f[i].C;
            }
            _malha.vertices = _v; _malha.colors32 = _c; _malha.bounds = _tudo;
        }
    }
}
