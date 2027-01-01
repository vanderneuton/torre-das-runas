using System;
using System.Collections.Generic;
using UnityEngine;
using Random = UnityEngine.Random;

namespace TorreDasRunas
{
    /// <summary>O tempo na cena: nuvens, chuva, tempestade, neve e boneco de neve, arco-íris, folhas na rajada e o guarda-chuva de mana.</summary>
    public class TempoNoMundo
    {
        readonly Cena _c; readonly Mundo _m; readonly Economia _e; readonly Efeitos _ef; readonly Mago _mago; readonly Transform _raiz;
        public Action<double> AoCairRaio; public float Neva { get; private set; } public float Neve { get; private set; }
        const float WX = 0.94f, WZ = 0.34f; static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        /// <summary>Altura do vale longe do castelo.</summary>
        public static float Morro(float r) { return (Mathf.Max(0, Mathf.Min(r, 430) - 165) * 0.072f + Mathf.Max(0, r - 430) * 0.045f) * Mathf.SmoothStep(0, 1, (r - 150) / 80); }

        class Nuvem { public Transform T; public float U, V, Y, Sp, Sc, Vira; }
        readonly List<Nuvem> _nuv = new List<Nuvem>(); readonly List<Material> _tinta = new List<Material>(); readonly Quadros _somb, _chuva, _neve, _folhas, _raio; readonly Transform _arco, _guarda; readonly Material _marco, _mguarda; readonly Transform _homem, _corpo;
        readonly float[] _ga, _gr, _gy; readonly Vector4[] _fl; readonly Vector4[] _fo; readonly float[] _fsp; static readonly Color32[] CorFolha = { H("#7fbf4a"), H("#f2b45a"), H("#e07a3a"), H("#a8d65a"), H("#ffd36a") };
        float _kc, _rb, _um, _gota, _prox = 4, _mk, _pulo; bool _feito, _presente; readonly Vector3[] _pr = new Vector3[19]; int _npr;

        public TempoNoMundo(Cena c, Transform raiz, Mundo m, Efeitos ef, Economia e, Mago mago)
        {
            _c = c; _m = m; _e = e; _ef = ef; _mago = mago; _raiz = new GameObject("Tempo").transform; _raiz.SetParent(raiz, false);
            for (int i = 0; i < 24; i++) { var t = c.Monta(c.Raiz["nuvem_" + i % 2], _raiz); _tinta.AddRange(Cena.TintaPropria(t)); _nuv.Add(new Nuvem { T = t, U = (Random.value - 0.5f) * 500, V = (Random.value - 0.5f) * 460, Y = 22 + Random.value * 20, Sp = 2.2f + Random.value * 2.4f, Sc = 2.6f + Random.value * 2.2f, Vira = (i % 4 < 2 ? 0 : Mathf.PI) + (Random.value - 0.5f) * 0.7f }); }
            _somb = new Quadros(c, _raiz, "sombras das nuvens", 24, c.Luz); _somb.M.renderQueue = 2980; _chuva = new Quadros(c, _raiz, "chuva", 700, null); _neve = new Quadros(c, _raiz, "neve", 900, c.Luz); _folhas = new Quadros(c, _raiz, "folhas", 48, Resources.Load<Texture2D>("Efeitos/folha")); _raio = new Quadros(c, _raiz, "raio da tempestade", 40, null);
            _ga = new float[700]; _gr = new float[700]; _gy = new float[700]; for (int i = 0; i < 700; i++) { _ga[i] = Random.value * 6.28f; _gr[i] = 3 + Mathf.Sqrt(Random.value) * 46; _gy[i] = Random.value * 60; }
            _fl = new Vector4[900]; for (int i = 0; i < 900; i++) { float a = Random.value * 6.28f, r = 2 + Mathf.Sqrt(Random.value) * 50; _fl[i] = new Vector4(Mathf.Sin(a) * r, Random.value * 40, Mathf.Cos(a) * r, Random.value * 6.28f); }
            _fo = new Vector4[48]; _fsp = new float[48]; for (int i = 0; i < 48; i++) { _fo[i] = new Vector4((Random.value - 0.5f) * 60, Random.value * 30, 1 + Random.value * 6, Random.value * 6.28f); _fsp[i] = 0.8f + Random.value * 0.5f; }
            // arco-íris: sete faixas encostadas, em meia volta
            string[] cores = { "#ff5a6a", "#ff9a4a", "#ffe066", "#6ee07a", "#5fd0ff", "#5a7bff", "#a066f0" }; const int N = 48; var v = new Vector3[7 * (N + 1) * 2]; var k = new Color32[v.Length]; var ix = new int[7 * N * 6]; int q = 0;
            for (int f = 0; f < 7; f++) { float R = 58 - f * 2.55f; Color32 co = H(cores[f]); for (int i = 0; i <= N; i++) { float a = (float)i / N * Mathf.PI; int b = (f * (N + 1) + i) * 2; v[b] = new Vector3(Mathf.Cos(a) * (R - 1.275f), Mathf.Sin(a) * (R - 1.275f), 0); v[b + 1] = new Vector3(Mathf.Cos(a) * (R + 1.275f), Mathf.Sin(a) * (R + 1.275f), 0); k[b] = k[b + 1] = co; if (i < N) { ix[q++] = b; ix[q++] = b + 1; ix[q++] = b + 2; ix[q++] = b + 1; ix[q++] = b + 3; ix[q++] = b + 2; } } }
            _arco = Peca("arco-íris", v, k, ix, _marco = c.Simples("Magia")); float ar = 3.7f; _arco.localPosition = Eixo.P(Mathf.Sin(ar) * 430, Morro(430) - 10, Mathf.Cos(ar) * 430); _arco.localRotation = Quaternion.LookRotation(new Vector3(_arco.localPosition.x, 0, _arco.localPosition.z)); _marco.renderQueue = 2970;
            // guarda-chuva de mana: uma cúpula
            var gv = new Vector3[25 * 11]; var gx = new int[24 * 10 * 6]; q = 0; for (int j = 0; j <= 10; j++) for (int i = 0; i <= 24; i++) { float th = j / 10f * Mathf.PI * 0.45f, ph = i / 24f * Mathf.PI * 2; gv[j * 25 + i] = new Vector3(Mathf.Cos(ph) * Mathf.Sin(th), Mathf.Cos(th), Mathf.Sin(ph) * Mathf.Sin(th)); if (i < 24 && j < 10) { int b = j * 25 + i; gx[q++] = b; gx[q++] = b + 1; gx[q++] = b + 25; gx[q++] = b + 1; gx[q++] = b + 26; gx[q++] = b + 25; } }
            _guarda = Peca("guarda-chuva de mana", gv, null, gx, _mguarda = c.Simples("GuardaChuva"));
            var mapa = new Dictionary<int, Transform>(); _homem = c.Monta(c.Raiz["boneco_de_neve"], _raiz, mapa); foreach (var t in mapa.Values) if (t.name == "corpo") _corpo = t; float x = Mathf.Sin(2.45f) * 15.2f, z = Mathf.Cos(2.45f) * 15.2f; _homem.localPosition = Eixo.P(x, 0, z); _homem.localRotation = Eixo.XYZ(0, Mathf.Atan2(-x, -z) + 0.5f, 0); _homem.gameObject.SetActive(false);
        }
        Transform Peca(string nome, Vector3[] v, Color32[] k, int[] ix, Material mat) { var m = new Mesh { name = nome }; m.vertices = v; if (k != null) { m.colors32 = k; m.uv = new Vector2[v.Length]; } m.triangles = ix; m.RecalculateBounds(); var g = new GameObject(nome); g.transform.SetParent(_raiz, false); g.AddComponent<MeshFilter>().sharedMesh = m; var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = mat; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = false; g.SetActive(false); return g.transform; }
        static void Ve(Transform t, bool v) { if (t.gameObject.activeSelf != v) t.gameObject.SetActive(v); }

        /// <summary>Para as prévias: o tempo já no ponto.</summary>
        public void Apressa() { _kc = _e.Clima == "chuva" ? 1 : 0; Neva = Neve = _e.Clima == "neve" ? 1 : 0; _rb = _e.Clima == "arcoiris" ? 1 : 0; _m.Cinza = _e.Clima == "sol" || _e.Clima == "arcoiris" ? 0 : 1; }
        static float Vai(float a, float b, float passo) { return a + (b - a) * Mathf.Min(1, passo); }
        public void Passo(float dt, float t, bool guerra)
        {
            string w = _e.Clima; float n = _m.Noite; bool chove = w == "chuva" && !guerra; _kc = Vai(_kc, chove ? 1 : 0, dt * 0.6f); _m.Cinza = Vai(_m.Cinza, w == "nublado" || w == "chuva" || w == "neve" ? 1 : 0, dt * 0.4f); _rb = Vai(_rb, w == "arcoiris" && !guerra ? 1 : 0, dt * 0.5f);
            Nuvens(dt, n, guerra); Chuva(dt, n); Folhas(t); Raio(dt, chove); Nevasca(dt, t, w == "neve", guerra); Guarda(dt, t, chove);
            float o = _rb * (1 - n) * 0.8f; Ve(_arco, o > 0.01f); if (o > 0.01f) _marco.SetColor("_Cor", new Color(1, 1, 1, o));
        }
        void Nuvens(float dt, float n, bool guerra)
        {
            bool vis = !guerra && _m.Alto < 0.4f && _m.PertoDoLugar < 0.2f && !_m.Lago; float cz = 1 - 0.3f * _m.Cinza, a = (1 - n * 0.55f) * cz, b = (1 - n * 0.4f) * cz; foreach (var x in _tinta) x.SetColor("_Cor", new Color(a, a, b, 1)); _somb.Comeca(_m.Cam); float esc = Mathf.Max(0, 0.32f * (1 - n / 0.6f) * (1 - 0.75f * _m.Cinza)); var cam = _m.Cam.transform.position; float cx = cam.x, cc = -cam.z, cd = Mathf.Max(0.01f, Mathf.Sqrt(cx * cx + cc * cc));
            var ao = new Vector3(WX, 0, -WZ); var de = new Vector3(-WZ, 0, -WX); float muro = _m.Muro + 6;
            foreach (var c in _nuv)
            {
                c.U += c.Sp * dt; if (c.U > 380) c.U -= 760; if (!vis) { Ve(c.T, false); continue; }
                // cada nuvem anda em linha reta e nunca passa por cima do castelo
                float vm = muro + c.Sc * 3.5f, v = Mathf.Abs(c.V) < vm ? c.V < 0 ? -vm : vm : c.V, x = c.U * WX - v * WZ, z = c.U * WZ + v * WX, r = Mathf.Sqrt(x * x + z * z), y = Mathf.Max(c.Y + 30, Morro(r) + 44), fr = -((x - cx) * cx + (z - cc) * cc) / cd, la = Mathf.Abs((x - cx) * cc - (z - cc) * cx) / cd, livre = fr > 0 && fr < cd ? Mathf.Clamp01((la / fr * cd - 50) / 18) : 1;
                var p = Eixo.P(x, y, z); float some = Mathf.Clamp01((380 - r) / 40) * Mathf.Clamp01((Vector3.Distance(p, cam) - 75) / 30) * (1 - _m.VendoGigante) * livre * (_m.Duelo && fr > 0 && fr < cd * 2.2f && la < 70 ? 0 : 1); Ve(c.T, some > 0.01f);
                if (some > 0.01f) { c.T.localPosition = p; c.T.localRotation = Eixo.XYZ(0, Mathf.Atan2(-WZ, WX) + c.Vira, 0); c.T.localScale = Vector3.one * (c.Sc * 2.5f * some); }
                float k = r < 150 ? some * Mathf.Min(1, (150 - r) / 16) : 0; if (k > 0.01f && esc > 0.005f) _somb.Deita(Eixo.P(x, 0.12f + Mathf.Max(0, Morro(r)), z), de * (1.9f * c.Sc * k), ao * (3.7f * c.Sc * k), new Color(0.031f, 0.094f, 0.059f, esc * 1.25f));
            }
            _somb.Fim();
        }
        void Chuva(float dt, float n)
        {
            _chuva.Comeca(_m.Cam); if (_kc > 0.02f) { float topo = _m.TH + 30; Color32 cor = Quadros.Cor(H("#cfe0ff"), 0.55f * _kc); var d = Eixo.P(-WX * 0.35f, -1.3f, -WZ * 0.35f); for (int i = 0; i < 700; i++) { _gy[i] -= 38 * dt; if (_gy[i] < 0) _gy[i] += topo; float s = _gy[i] * 0.27f; var p = Eixo.P(Mathf.Sin(_ga[i]) * _gr[i] + WX * s - 8, _gy[i], Mathf.Cos(_ga[i]) * _gr[i] + WZ * s - 3); _chuva.Risco(p, p - d, 0.05f, cor); } } _chuva.Fim();
        }
        void Folhas(float t)
        {
            float g = _m.NaRajada; _folhas.Comeca(_m.Cam); if (g >= 0) for (int i = 0; i < 48; i++) { var s = _fo[i]; float u = -70 + (g * 140 + s.y) * _fsp[i], v = s.x + Mathf.Sin(t * 2 + s.w) * 2.5f; _folhas.Poe(Eixo.P(u * WX - v * WZ, s.z + Mathf.Sin(t * 3 + s.w) * 1.2f + Mathf.Sin(g * Mathf.PI) * 2, u * WZ + v * WX), 1.1f, 1.1f, CorFolha[i % 5], t * 2.4f * (i % 2 * 2 - 1) + s.w); } _folhas.Fim();
        }
        void Raio(float dt, bool chove)
        {
            _m.Temporal = Vai(_m.Temporal, chove && _e.Tempestade ? 1 : 0, dt * 0.5f); _m.Clarao = Mathf.Max(0, _m.Clarao - dt * 3.2f); _raio.Comeca(_m.Cam);
            if (_m.Temporal > 0.6f && chove && (_prox -= dt) <= 0) { _prox = 3 + Random.value * 6; Cai(Random.value < _e.ChanceDoRaio); }
            if (_m.Clarao > 0.02f && _npr > 0) { _raio.Fita(_pr, _npr, 2, Quadros.Cor(H("#6f9cff"), 0.45f * _m.Clarao), false); _raio.Fita(_pr, _npr, 0.5f, Quadros.Cor(H("#fffbe6"), _m.Clarao * 1.5f), false); } _raio.Fim();
        }
        public void Cai(bool noCajado)
        {
            Vector3 p; if (noCajado) p = _mago.PontaDoCajado; else { float a = Random.value * 6.28f, r = 60 + Random.value * 60; p = Eixo.P(Mathf.Sin(a) * r, Morro(r) + 2, Mathf.Cos(a) * r); } var top = p + new Vector3((Random.value - 0.5f) * 18, 55, (Random.value - 0.5f) * 18); _npr = 19;
            for (int i = 0; i < 19; i++) { float u = i / 18f, j = i == 0 || i == 18 ? 0 : (1 - u * 0.5f) * 2.2f; _pr[i] = Vector3.Lerp(top, p, u) + new Vector3((Random.value - 0.5f) * j, 0, (Random.value - 0.5f) * j); } _m.Clarao = 1; _m.Treme(noCajado ? 0.5f : 0.2f);
            if (noCajado) { _ef.Estoura(p, 30, H("#dff0ff")); _m.Pulso = 1.5f; AoCairRaio?.Invoke(_e.RaioNoCajado()); } else AoCairRaio?.Invoke(0);
        }
        void Nevasca(float dt, float t, bool neva, bool guerra)
        {
            Neva = Vai(Neva, neva && !guerra ? 1 : 0, dt * 0.5f); Neve = Mathf.Clamp01(Neve + (neva ? dt / 45 : -dt / 110)); Shader.SetGlobalFloat("_Neve", Neve); _neve.Comeca(_m.Cam);
            if (Neva > 0.02f) { float topo = _m.TH + 28; Color32 cor = new Color(0.97f, 0.98f, 1, 0.95f * Neva); for (int i = 0; i < 900; i++) { var s = _fl[i]; s.y -= dt * (3.2f + i % 5 * 0.5f); if (s.y < 0) s.y += topo; _fl[i] = s; float sw = Mathf.Sin(t * 0.9f + s.w) * 1.1f + (topo - s.y) * 0.06f; _neve.Poe(Eixo.P(s.x + WX * sw + Mathf.Cos(t * 1.3f + s.w) * 0.3f, s.y, s.z + WZ * sw), 0.5f, 0.5f, cor); } } _neve.Fim();
            // boneco de neve: cresce com a cobertura e derrete quando ela some
            bool ve = Neve > 0.35f && !guerra; if (Neve > 0.55f && !_feito) { _feito = _presente = true; _mk = 0; } if (Neve < 0.05f) _feito = false; _mk = Vai(_mk, ve && _feito ? 1 : 0, dt * (ve ? 0.9f : 0.4f)); Ve(_homem, _mk > 0.02f); if (_mk <= 0.02f) return;
            float me = Mathf.Min(1, Neve / 0.5f), k = _mk; _pulo = Mathf.Max(0, _pulo - dt); float h = _pulo > 0 ? Mathf.Sin((1 - _pulo / 0.6f) * Mathf.PI) : 0, l = k * (1 + 0.15f * (1 - me)); _homem.localScale = new Vector3(l, k * (0.35f + 0.65f * me) * (1 + 0.12f * h), l); _corpo.localPosition = new Vector3(0, h * 0.9f, 0); _corpo.localRotation = Eixo.XYZ(0, 0, Mathf.Sin(t * 1.7f) * 0.04f + (_pulo > 0 ? Mathf.Sin(_pulo * 20) * 0.08f : 0));
        }
        public Vector3 Boneco { get { return _homem.position + Vector3.up * 2.4f * _homem.localScale.y; } } public Vector3 AltoDoBoneco { get { return _homem.position + Vector3.up * 4.6f * _homem.localScale.y; } } public bool TemBoneco { get { return _homem.gameObject.activeSelf && _mk > 0.5f; } }
        /// <summary>O boneco pula; na primeira vez de cada nevada, solta um presente (mana). Sem presente, devolve 0.</summary>
        public double TocaBoneco() { _pulo = 0.6f; if (!_presente) return 0; _presente = false; _ef.Estoura(_homem.position + Vector3.up * 3, 30, H("#eaf4ff")); return _e.PresenteDoBoneco(); }
        void Guarda(float dt, float t, bool chove)
        {
            _um = Vai(_um, chove ? 1 : 0, dt * 1.5f); Ve(_guarda, _um > 0.01f); if (_um <= 0.01f) return; var p = _mago.T.position; float s = 2.6f * Mago.Tam * (0.3f + 0.7f * _um) * (1 + 0.03f * Mathf.Sin(t * 2.2f)); _guarda.position = p + new Vector3(0.6f, 2.4f + 0.08f * Mathf.Sin(t * 1.3f), 0) * Mago.Tam; _guarda.localScale = new Vector3(s, s * 0.8f, s); _guarda.localRotation = Eixo.XYZ(0, t * 0.3f, 0); _mguarda.SetFloat("_K", _um);
            if ((_gota -= dt) <= 0 && _um > 0.6f) { _gota = 0.35f + Random.value * 0.5f; float a = Random.value * 6.28f; _ef.Estoura(_guarda.position + new Vector3(Mathf.Cos(a) * s * 0.85f, s * 0.25f, Mathf.Sin(a) * s * 0.85f), 3, H("#cfe0ff")); }
        }
    }
}
