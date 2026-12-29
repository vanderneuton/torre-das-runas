using System;
using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>A festa da época montada no castelo: enfeite, bandeirolas na muralha e o que se pega. Só uma por vez.</summary>
    public class FestasNoMundo
    {
        class Item { public Transform T; public bool On; public float Tempo, Fase, Brilho; public Vector3 P, De; }

        readonly Cena _c; readonly Transform _raiz; readonly Mundo _m; readonly Efeitos _ef; readonly Economia _e; readonly Mago _mago; readonly float _a, _r, _y; float _t;
        string _id = ""; Transform _fixo, _g, _varal, _fogo, _luz, _morc, _conf, _baloes, _sobe, _estrela, _solta; Material _mLuz, _mEstrela; Color _cEstrela; int _nivelVaral = -1, _corSolta = -1, _soltos = -1, _penduradas = -1, _nova = -1; readonly List<Item> _itens = new List<Item>(); readonly List<Transform> _bolas = new List<Transform>(), _bal = new List<Transform>(); readonly Material[] _pisca = new Material[4];
        float _prox = 20, _treme, _calor, _arde, _fagulha, _proxBola = 20, _bolaT, _bolaFase, _bolaAng, _bolaBrilho, _popT, _sobeT; bool _guerra, _sobeConta; Vector3 _dir, _perto, _sobeA, _sobeB; Mesh _mConf; Vector4[] _pConf; Vector3[] _vConf;
        static Color H(string h) { return ColorUtility.TryParseHtmlString(h, out var c) ? c : Color.white; }
        static readonly Color Brasa = H("#ffb02a"), Amarelo = H("#ffd23a"), Neve = H("#f4f8ff"), Clara = H("#fff3c0"); static readonly Color[] Bola = { H("#e0404a"), H("#f2c45a"), H("#4aa8ff"), H("#b06aff"), H("#7fe3d4"), H("#ff8ad0") }, Confete = { H("#ffd23a"), H("#2fbf5a"), H("#ff4f9a"), H("#3a8dff"), H("#a24aff") };
        /// <summary>Pegou alguma coisa da festa neste ponto da tela.</summary>
        public Action<Vector2> AoPegar; public Action AoTocar, AoCuspir; public Action<int, Vector2> AoAquecer; public Func<int> Nivel;
        float Rand { get { return UnityEngine.Random.value; } }

        public FestasNoMundo(Cena c, Transform raiz, Mundo m, Efeitos ef, Economia e, Mago mago) { _c = c; _raiz = raiz; _m = m; _ef = ef; _e = e; _mago = mago; _a = c.A.festaP[0]; _r = c.A.festaP[1]; _y = c.A.festaP[2]; }
        DadoFesta D { get { return _e.D.festas[_e.FestaAgora]; } } Festa F { get { return _e.FestaDe(_e.FestaAgora); } }
        Transform Monta(string nome, Transform pai) { return _c.Monta(_c.Raiz[nome], pai); }
        static void Poe(Transform t, bool sim) { if (t != null && t.gameObject.activeSelf != sim) t.gameObject.SetActive(sim); }

        void Desmonta() { if (_fixo != null) UnityEngine.Object.Destroy(_fixo.gameObject); if (_mConf != null) UnityEngine.Object.Destroy(_mConf); _fixo = _g = _varal = _fogo = _luz = _morc = _conf = _baloes = _sobe = _estrela = _solta = null; _mConf = null; _itens.Clear(); _bolas.Clear(); _bal.Clear(); _nivelVaral = _soltos = _penduradas = _corSolta = _nova = -1; _calor = _arde = _treme = _popT = 0; _id = ""; }
        void MontaFesta(string id)
        {
            _id = id; _prox = _proxBola = 20; _fixo = new GameObject("festa " + id).transform; _fixo.SetParent(_raiz, false); _g = Monta("festa_" + id, _fixo); var onde = Eixo.P(Mathf.Sin(_a) * _r, _y, Mathf.Cos(_a) * _r); _g.localPosition = onde; _g.localRotation = Eixo.XYZ(0, id == "natal" ? _a + Mathf.PI : _a, 0);
            if (id == "natal")
            {
                _estrela = Monta("nat_estrela", _g); _estrela.localPosition = new Vector3(0, 6.75f, 0); var r = _estrela.GetComponent<MeshRenderer>(); var l = r.sharedMaterials; _mEstrela = l[0] = new Material(l[0]); r.sharedMaterials = l; _cEstrela = H("#ffd36a"); for (int i = 0; i < D.meta; i++) { var b = Monta("nat_bola_" + i % 6, _g); b.localPosition = Eixo.P(_c.A.bolas[i * 3], _c.A.bolas[i * 3 + 1], _c.A.bolas[i * 3 + 2]); _bolas.Add(b); }
                for (int k = 0; k < 4; k++) { var z = Monta("nat_luz_" + k, _g); foreach (var q in z.GetComponentsInChildren<MeshRenderer>()) { if (_pisca[k] == null) _pisca[k] = new Material(q.sharedMaterial); q.sharedMaterial = _pisca[k]; } } return;
            }
            if (id == "saojoao")
            {
                _fogo = new GameObject("fogo").transform; _fogo.SetParent(_fixo, false); _fogo.localPosition = onde + Vector3.up * 1.5f; _fogo.localRotation = _g.localRotation; Monta("festa_fogo", _fogo).localPosition = Vector3.up * -1.5f; var g = new GameObject("luz da fogueira"); _luz = g.transform; _luz.SetParent(_fixo, false); _luz.localPosition = onde + Vector3.up * 3; g.AddComponent<MeshFilter>().sharedMesh = _c.Quadro(); g.AddComponent<MeshRenderer>().sharedMaterial = _mLuz = _c.BrilhoNovo(new Color(1, 0.7f, 0.3f, 0.5f));
                _baloes = new GameObject("balões").transform; _baloes.SetParent(_fixo, false); for (int i = 0; i < D.meta; i++) { var b = Monta("balao_" + i % 5, _baloes); b.localPosition = Ceu(i); b.localRotation = Eixo.XYZ(0, i * 1.7f, 0); _bal.Add(b); } return;
            }
            if (id == "bruxas") { _morc = Monta("festa_morcegos", _fixo); _morc.localPosition = onde; }
            if (id == "carnaval") Confetes(onde); for (int i = 0; i < 3; i++) { var t = Monta("peca_" + id + "_" + i, _fixo); Poe(t, false); _itens.Add(new Item { T = t }); }
        }
        /// <summary>Lugar de cada balão no céu.</summary>
        Vector3 Ceu(int i) { float a = _a + i * 2.4f, r = 15 + i * 5 % 13; return Eixo.P(Mathf.Sin(a) * r, 19 + i * 7 % 17, Mathf.Cos(a) * r); }

        // papel picado caindo em volta das máscaras: uma malha só, mexida a cada quadro
        void Confetes(Vector3 onde)
        {
            const int n = 90; _pConf = new Vector4[n]; _vConf = new Vector3[n * 4]; var cor = new Color[n * 4]; var ix = new int[n * 6]; for (int i = 0; i < n; i++) { float b = Rand * 6.283f, d = Mathf.Sqrt(Rand) * 8; _pConf[i] = new Vector4(Mathf.Sin(b) * d, Rand * 9, Mathf.Cos(b) * d, Rand * 6); for (int k = 0; k < 4; k++) cor[i * 4 + k] = Confete[i % 5]; int o = i * 4, q = i * 6; ix[q] = o; ix[q + 1] = o + 1; ix[q + 2] = o + 2; ix[q + 3] = o; ix[q + 4] = o + 2; ix[q + 5] = o + 3; }
            _mConf = new Mesh { name = "confete" }; _mConf.vertices = _vConf; _mConf.colors = cor; _mConf.triangles = ix; _mConf.bounds = new Bounds(Vector3.up * 5, Vector3.one * 22); var g = new GameObject("confete"); _conf = g.transform; _conf.SetParent(_fixo, false); _conf.localPosition = onde; g.AddComponent<MeshFilter>().sharedMesh = _mConf; var m = _c.Simples("Chapado"); m.SetColor("_Cor", Color.white); m.SetFloat("_Lados", 0); g.AddComponent<MeshRenderer>().sharedMaterial = m;
        }
        void MexeConfetes(float dt)
        {
            for (int i = 0; i < _pConf.Length; i++) { var c = _pConf[i]; c.y -= dt * (0.9f + i % 4 * 0.2f); if (c.y < 0.1f) c.y += 9; _pConf[i] = c; var p = new Vector3(c.x + Mathf.Sin(_t + c.w) * 0.4f, c.y, c.z + Mathf.Cos(_t * 0.8f + c.w) * 0.4f); var q = Eixo.XYZ(_t * 2 + c.w, _t + c.w, _t * 1.6f); Vector3 x = q * new Vector3(0.13f, 0, 0), z = q * new Vector3(0, 0, 0.09f); int o = i * 4; _vConf[o] = p - x - z; _vConf[o + 1] = p - x + z; _vConf[o + 2] = p + x + z; _vConf[o + 3] = p + x - z; }
            _mConf.vertices = _vConf;
        }

        public void Passo(float dt, float t, bool guerra)
        {
            _t = t; int f = _e.FestaAgora; string id = f < 0 ? "" : _e.D.festas[f].id; if (_id != id) { Desmonta(); if (id != "") MontaFesta(id); } _m.Roxo = id == "bruxas" ? 1 : 0; if (id == "") return; Poe(_g, !guerra);
            if (id != "natal" && _nivelVaral != Nivel()) { _nivelVaral = Nivel(); if (_varal != null) UnityEngine.Object.Destroy(_varal.gameObject); _varal = Monta("varal_" + id + "_" + _nivelVaral, _fixo); }
            if (_guerra && !guerra && id == "bruxas") _prox = Mathf.Min(_prox, 3); _guerra = guerra; foreach (var o in new[] { _fogo, _luz, _morc, _conf, _baloes }) Poe(o, !guerra); if (guerra) { foreach (var i in _itens) { i.On = false; Poe(i.T, false); } Poe(_solta, false); _bolaT = 0; TiraSubida(); return; }
            _treme = Mathf.Max(0, _treme - dt); if (id == "natal") { Natal(dt); return; } { float k = _treme / 0.6f, s = Mathf.Sin(t * 26); _g.localScale = new Vector3(1 + 0.05f * k * s, 1 - 0.06f * k * s, 1 + 0.05f * k * s); }
            if (_morc != null) { _morc.localRotation = Eixo.XYZ(0, t * 0.45f, 0); _morc.localPosition = new Vector3(_g.localPosition.x, _y + Mathf.Sin(t * 1.7f) * 0.5f, _g.localPosition.z); } if (_conf != null) MexeConfetes(dt); if (id == "saojoao") { Fogueira(dt); return; }
            if (!_itens.Exists(i => i.On) && (_prox -= dt) <= 0) Solta(id); var brilho = H(D.brilho);
            foreach (var i in _itens)
            {
                if (!i.On) continue; i.Tempo += dt; var g = i.T; if (id == "carnaval")
                {
                    float s = (i.Tempo - i.Fase) / 13; if (s < 0) { Poe(g, false); continue; } if (s >= 1) { i.On = false; Poe(g, false); continue; } Poe(g, true); g.localPosition = _dir * (-17 + 34 * s) + _perto * 7.5f + Vector3.up * (_m.TH + 5.5f + Mathf.Sin(t * 2 + i.Fase) * 0.8f + i.Fase * 0.35f); g.localRotation = Eixo.XYZ(0, _m.Yaw + Mathf.Sin(t * 1.8f + i.Fase) * 0.35f, Mathf.Sin(t * 2.4f + i.Fase) * 0.18f); g.localScale = Vector3.one * 1.35f;
                }
                else if (id == "pascoa") { Poe(g, true); g.localPosition = i.P + Vector3.up * 1.55f; g.localScale = Vector3.one * Mathf.Max(0.01f, Mathf.Min(1, i.Tempo / 0.5f) * 1.6f); g.localRotation = Eixo.XYZ(0, i.Fase + Mathf.Sin(t * 0.6f + i.Fase) * 0.2f, Mathf.Sin(t * 3 + i.Fase) * 0.06f); }
                else
                {
                    float k = Mathf.Min(1, (i.Tempo - i.Fase) / 1.1f), fim = 60 - i.Tempo; if (k < 0) { Poe(g, false); continue; } if (fim <= 0) { i.On = false; Poe(g, false); continue; } Poe(g, true); g.localPosition = Vector3.Lerp(i.De, i.P, k) + Vector3.up * (Mathf.Sin(Mathf.PI * k) * 5 + (k >= 1 ? 1.4f + Mathf.Sin(t * 2.4f + i.Fase) * 0.2f : 0.4f)); g.localRotation = Eixo.XYZ(0, t * 1.2f + i.Fase, k < 1 ? i.Tempo * 9 : 0); g.localScale = Vector3.one * Mathf.Max(0.01f, 1.5f * Mathf.Min(1, fim / 1.5f));
                }
                if ((i.Brilho -= dt) <= 0) { i.Brilho = id == "pascoa" ? 3.5f : 0.8f; _ef.Estoura(g.localPosition, id == "pascoa" ? 7 : 3, brilho); }
            }
        }
        void Solta(string id)
        {
            _prox = 160 + Rand * 80; float y = _m.Yaw, a0 = Rand * 6.283f; if (id == "carnaval") { _perto = Eixo.P(Mathf.Sin(y), 0, Mathf.Cos(y)); _dir = Eixo.P(Mathf.Cos(y), 0, -Mathf.Sin(y)) * (Rand < 0.5f ? -1 : 1); }
            for (int k = 0; k < _itens.Count; k++)
            {
                var i = _itens[k]; i.Tempo = 0; i.Brilho = 1; i.On = true; i.Fase = id == "pascoa" ? k * 2.1f : k * (id == "carnaval" ? 1.7f : 0.35f); if (id == "carnaval") continue;
                if (!Chao(id == "pascoa" ? a0 + k * 2.094f : _a + (k - 1) * 0.45f, id == "pascoa" ? 14.5f : 16, id == "pascoa" ? 40 : 34, out i.P)) { i.On = false; continue; } i.De = _g.TransformPoint(Eixo.P(0, 1.6f, 2.6f));
            }
            if (id == "bruxas") { _treme = 0.6f; AoCuspir?.Invoke(); }
        }
        // ponto livre no chão do castelo, longe das casas, do lago, do poço e do jardim
        bool Chao(float a, float ra, float rb, out Vector3 p)
        {
            var M = _c.A.medidas; p = Vector3.zero; for (int k = 0; k < 40; k++)
            {
                float an = a + (Rand - 0.5f) * (0.5f + k * 0.05f), r = ra + Rand * (Mathf.Min(rb, _m.Muro - 4.5f) - ra); var q = Eixo.P(Mathf.Sin(an) * r, 0, Mathf.Cos(an) * r); bool Perto(float x, float z, float d) { return new Vector2(q.x - x, q.z - z).magnitude < d; }
                if (Perto(M.lago[0], M.lago[1], M.lagoR + 2.5f) || Perto(M.jardimP[0], M.jardimP[2], 5.5f) || Perto(M.poco[0], M.poco[2], 4) || Perto(_g.localPosition.x, _g.localPosition.z, 6)) continue; if (Array.Exists(_c.A.casas, h => Perto(h.x, h.z, 4.6f))) continue; p = q; return true;
            } return false;
        }

        // ---------- São João: a fogueira apaga devagar; cada toque manda magia do cajado; cheia, solta um balão ----------
        void Fogueira(float dt)
        {
            if (_arde > 0) { _arde = Mathf.Max(0, _arde - dt); _calor = _arde > 8 ? 1 : _arde / 8; } else _calor = Mathf.Max(0, _calor - dt * 0.05f); float k = 0.22f + 0.78f * _calor, w = Mathf.Sin(_t * 9) * 0.05f + Mathf.Sin(_t * 14.3f) * 0.03f; _fogo.localScale = new Vector3(k * (1 - w * 0.6f), k * (1 + w), k * (1 - w * 0.6f));
            _luz.localScale = Vector3.one * (4 + 12 * _calor * (1 + w)); _mLuz.SetColor("_Cor", new Color(1, 0.7f, 0.3f, 0.25f + 0.35f * _m.Noite)); if ((_fagulha -= dt) <= 0) { _fagulha = 0.35f + (1 - _calor) * 1.6f; _ef.Estoura(_g.localPosition + Vector3.up * (1.8f + 3 * k), 3, Brasa); }
            int n = Mathf.Max(0, Mathf.Min(D.meta, F.n) - (_sobe != null && _sobeConta ? 1 : 0)); if (n != _soltos) { _soltos = n; for (int i = 0; i < _bal.Count; i++) Poe(_bal[i], i < n); } _baloes.localPosition = new Vector3(Mathf.Sin(_t * 0.3f) * 0.6f, Mathf.Sin(_t * 0.5f) * 0.5f, Mathf.Cos(_t * 0.27f) * 0.6f);
            if (_sobe == null) return; _sobeT += dt; float q = Mathf.Min(1, _sobeT / 7), e = q * q * (3 - 2 * q); _sobe.localPosition = Vector3.Lerp(_sobeA, _sobeB, e) + Vector3.right * (Mathf.Sin(q * 9) * (1 - q)); _sobe.localScale = Vector3.one * (1.5f * Mathf.Min(1, 0.3f + q * 2)); if (q >= 1) TiraSubida();
        }
        void TiraSubida() { if (_sobe != null) UnityEngine.Object.Destroy(_sobe.gameObject); _sobe = null; }
        void Aquece(Vector2 onde)
        {
            var p = _g.localPosition + Vector3.up * 2.2f; if (_arde > 0) { _ef.Estoura(p + Vector3.up * 2, 10, Amarelo); return; } _calor = Mathf.Min(1, _calor + 0.13f); _mago.Magia(); _ef.Voa(_mago.PontaDoCajado, p, Brasa, 0.35f, () => _ef.Estoura(p, 8, H("#ff9a2a"))); AoTocar?.Invoke(); if (_calor < 1) { AoAquecer?.Invoke(Mathf.FloorToInt(_calor * 100), onde); return; }
            _arde = 150; _ef.Estoura(p, 40, Brasa); int n = F.n; _sobeConta = n < D.meta; AoPegar?.Invoke(onde); TiraSubida(); int i = n % D.meta; _sobe = Monta("balao_" + i % 5, _fixo); _sobe.localRotation = Eixo.XYZ(0, i * 1.7f, 0); _sobeT = 0; _sobeA = _g.localPosition + Vector3.up * 6; _sobeB = _sobeConta ? Ceu(i) : Eixo.P(0, 90, 40); _sobe.localPosition = _sobeA;
        }

        // ---------- Natal: a bola aparece perto do pinheiro e vai para a árvore ----------
        void Natal(float dt)
        {
            int o = Mathf.Min(F.n, D.meta); if (o != _penduradas) { _penduradas = o; for (int i = 0; i < _bolas.Count; i++) { Poe(_bolas[i], i < o); _bolas[i].localScale = Vector3.one; } } if (_popT > 0) { _popT = Mathf.Max(0, _popT - dt); float k = 1 - _popT / 0.6f; if (_nova >= 0 && _nova < _bolas.Count) _bolas[_nova].localScale = Vector3.one * Mathf.Max(0.001f, k < 0.6f ? k / 0.6f * 1.5f : 1.5f - (k - 0.6f) / 0.4f * 0.5f); }
            bool cheia = o >= D.meta; float liga = 0.55f + 0.45f * _m.Noite; for (int k = 0; k < 4; k++) { float b = (Mathf.Sin(_t * 2.2f + k * 1.57f) >= 0 ? 1 : 0.35f) * liga; _pisca[k].SetColor("_Cor", new Color(b, b, b, 1)); } _estrela.localRotation = Eixo.XYZ(0, _t * (cheia ? 1.6f : 0.5f), 0); _mEstrela.SetColor("_Emi", _cEstrela * (cheia ? 1.1f + 0.4f * Mathf.Sin(_t * 3) : 0.25f));
            { float k = _treme / 0.7f; _g.localRotation = Eixo.XYZ(Mathf.Cos(_t * 26) * 0.03f * k, _a + Mathf.PI, Mathf.Sin(_t * 30) * 0.05f * k); }
            if (_bolaT <= 0) { if (cheia || (_proxBola -= dt) > 0) return; _proxBola = (float)_e.ProximaBola(Rand); _bolaT = 60; _bolaFase = Rand * 6; _bolaAng = (Rand < 0.5f ? -1 : 1) * (1.2f + Rand * 0.5f); if (_corSolta != o % 6) { if (_solta != null) UnityEngine.Object.Destroy(_solta.gameObject); _corSolta = o % 6; _solta = Monta("nat_solta_" + _corSolta, _fixo); } }
            _bolaT -= dt; if (_bolaT <= 0) { Poe(_solta, false); return; } Poe(_solta, true); float s = Mathf.Min(1, Mathf.Min(_bolaT / 3, (60 - _bolaT) / 0.6f)), a = _a + Mathf.PI + _bolaAng; _solta.localPosition = _g.localPosition + Eixo.P(Mathf.Sin(a) * 3.6f, 2.6f + Mathf.Sin(_t * 1.6f + _bolaFase) * 0.5f, Mathf.Cos(a) * 3.6f); _solta.localScale = Vector3.one * (Mathf.Max(0.01f, s) * (1 + 0.08f * Mathf.Sin(_t * 6))); _solta.localRotation = Eixo.XYZ(0, 0, Mathf.Sin(_t * 2) * 0.3f);
            if ((_bolaBrilho -= dt) <= 0) { _bolaBrilho = 0.9f; _ef.Estoura(_solta.localPosition, 4, Clara); }
        }

        /// <summary>O toque acertou alguma coisa da festa?</summary>
        public bool Toca(Vector2 p, Func<Vector3, Vector3> tela, Func<Vector3, bool> tapado)
        {
            if (_id == "" || _g == null || !_g.gameObject.activeSelf) return false; var lugar = _g.localPosition;
            if (_id == "natal")
            {
                if (_bolaT > 0.5f && _solta != null) { var s = tela(_solta.localPosition); if (s.z > 0 && Vector2.Distance(s, p) < 48) { int i = Mathf.Min(F.n, D.meta - 1); var de = _solta.localPosition; _bolaT = 0; Poe(_solta, false); _nova = i; _popT = 0.6f; _ef.Estoura(de, 18, Clara); _ef.Voa(de, _bolas[i].position, Bola[i % 6], 0.5f, null); AoPegar?.Invoke(p); if (F.n >= D.meta) _ef.Estoura(_estrela.position, 60, H("#ffd36a")); return true; } }
                Vector3 c = tela(lugar + Vector3.up * 3), c2 = tela(lugar + Vector3.up * 6); float h = Mathf.Abs(c.y - c2.y); if (c.z > 0 && !tapado(lugar) && Mathf.Abs(p.x - c.x) < h * 0.5f && p.y > c2.y - h * 0.3f && p.y < c.y + h * 0.9f) { _treme = 0.7f; _ef.Estoura(lugar + Vector3.up * 4, 14, Neve); AoTocar?.Invoke(); return true; } return false;
            }
            foreach (var i in _itens)
            {
                if (!i.On || !i.T.gameObject.activeSelf) continue; var w = i.T.localPosition; var s = tela(w); if (s.z <= 0) continue; float raio = Mathf.Max(38, Mathf.Abs(tela(w + Vector3.up * 1.6f).y - s.y)); if (Vector2.Distance(s, p) > raio || (_id != "carnaval" && tapado(w))) continue; i.On = false; Poe(i.T, false); var cor = H(D.brilho); _ef.Estoura(w, 20, cor); _ef.Voa(w, _mago.PontaDoCajado, cor, 0.5f, null); AoPegar?.Invoke(p); return true;
            }
            if (tapado(lugar)) return false; { Vector3 c = tela(lugar + Vector3.up * 3); float h = Mathf.Abs(tela(lugar + Vector3.up * 6).y - c.y); if (c.z <= 0 || Mathf.Abs(p.x - c.x) >= Mathf.Max(26, h * 0.9f) || Mathf.Abs(p.y - c.y) >= Mathf.Max(30, h * 1.15f)) return false; }
            if (_id == "saojoao") Aquece(p); else { _treme = 0.6f; _ef.Estoura(lugar + Vector3.up * 4, 14, H(D.brilho)); AoTocar?.Invoke(); } return true;
        }
        /// <summary>Faz aparecer já o que se pega (para o ensaio).</summary>
        public void Apressa() { _prox = _proxBola = 0; } public Vector3 Lugar { get { return _g == null ? Vector3.zero : _g.localPosition; } }
        public void Completa() { if (_g != null) _ef.Estoura(_g.localPosition + Vector3.up * 5, 60, H(D.brilho)); }
    }
}
