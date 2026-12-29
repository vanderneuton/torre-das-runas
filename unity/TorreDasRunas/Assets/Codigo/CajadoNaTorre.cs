using System;
using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>A gema do cajado muda com a magia guardada, e em volta do mago flutuam o pergaminho do Conselho, o livro aberto, o caldeirão e os elixires que fazem efeito.</summary>
    public class CajadoNaTorre
    {
        readonly Economia _e; readonly Mago _mago; readonly Cena _c; readonly Material _gema, _mCarga, _mPerg, _mLivro, _mCald, _liquido; readonly Transform _carga, _perg, _livro, _pagina, _cald, _orbes; readonly Transform[] _voltas = new Transform[4], _bolhas = new Transform[6]; readonly Transform _luzPerg, _luzLivro, _luzCald; float _k, _kp, _kl, _kc;
        static readonly Color Rosa = H("#ff4fa8"), Laranja = H("#ff7a1a"), Brasa = H("#ff3a1a"), Fogo = H("#e8200a"), Ouro = H("#ffd36a"), Ciano = H("#7fe3d4");
        static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        static Color A(Color c, float a) { c.a = a; return c; }

        public CajadoNaTorre(Cena c, Mago mago, Economia e)
        {
            _c = c; _e = e; _mago = mago; var r = mago.Gema.GetComponent<MeshRenderer>(); var l = r.sharedMaterials; l[0] = _gema = new Material(l[0]); r.sharedMaterials = l; var T = mago.T;
            _mCarga = c.BrilhoNovo(H("#ffdc82")); _carga = Luz(mago.Gema.parent, _mCarga); _carga.localPosition = mago.Gema.localPosition; for (int i = 0; i < 4; i++) _voltas[i] = Luz(mago.Gema.parent, _mCarga);
            _perg = c.Monta(c.Raiz["pergaminho"], T); _mPerg = c.BrilhoNovo(Ouro); _luzPerg = Luz(_perg, _mPerg); _luzPerg.localPosition = new Vector3(0, 0, 0.08f);
            var mapa = new Dictionary<int, Transform>(); _livro = c.Monta(c.Raiz["livro"], T, mapa); foreach (var t in mapa.Values) if (t.name == "pagina") _pagina = t; _mLivro = c.BrilhoNovo(H("#9ff3e6")); _luzLivro = Luz(_livro, _mLivro); _luzLivro.localPosition = new Vector3(0, 0.32f, 0); _luzLivro.localScale = Vector3.one * 0.5f;
            mapa.Clear(); _cald = c.Monta(c.Raiz["caldeirao"], T, mapa); foreach (var t in mapa.Values) if (t.name == "liquido") { var x = t.GetComponent<MeshRenderer>(); x.sharedMaterial = _liquido = new Material(x.sharedMaterial); } _mCald = c.BrilhoNovo(Color.white); _luzCald = Luz(_cald, _mCald); _luzCald.localPosition = new Vector3(0, 0.2f, 0); for (int i = 0; i < 6; i++) _bolhas[i] = Luz(_cald, _mCald);
            _orbes = new GameObject("elixires").transform; _orbes.SetParent(T, false); _orbes.localPosition = new Vector3(0, 1.75f, 0); foreach (var d in e.D.elixires) Luz(_orbes, c.BrilhoNovo(H(d.cor)));
            Liga(_perg, false); Liga(_livro, false); Liga(_cald, false);
        }
        Transform Luz(Transform pai, Material m) { var g = new GameObject("brilho"); g.transform.SetParent(pai, false); g.AddComponent<MeshFilter>().sharedMesh = _c.Quadro(); var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = m; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; g.SetActive(false); return g.transform; }
        static void Liga(Transform t, bool sim) { if (t.gameObject.activeSelf != sim) t.gameObject.SetActive(sim); }

        public void Passo(float dt, float t, double agora, bool luta) { Gema(dt, t, agora, luta); Pergaminho(dt, t, luta); Livro(dt, t, luta); Caldeirao(dt, t, luta); Elixires(t, luta); }
        // a gema cresce com a carga, pisca no compasso, fica rosa perto da Rajada, vermelha com o Fervor e laranja no Transbordo
        void Gema(float dt, float t, double agora, bool luta)
        {
            float cf = luta ? 0 : (float)_e.Carga(agora), ph = (float)(agora % Economia.Batida), rf = luta ? 0 : Mathf.Max(0, 1 - Mathf.Min(ph, (float)Economia.Batida - ph) / 0.17f), sc = 1 + cf * 0.6f + rf * 0.35f, forca = 0.7f + Mathf.Sin(t * (3.1f + cf * 4)) * 0.3f + cf * 1.6f + rf * 2.2f, rp = luta ? 0 : (float)_e.RajadaPerto, h = luta ? 0 : (float)_e.Fervor(agora);
            string p = _e.E.caminho; Color cor = H(p == "luz" ? "#ffe08a" : p == "trevas" ? "#d48cff" : "#5fdcff"), emi = Color.Lerp(H(p == "luz" ? "#d99a1a" : p == "trevas" ? "#8a1f6a" : "#1590c8"), Rosa, rp); forca += rp * (0.8f + 0.6f * Mathf.Sin(t * 10));
            if (_e.Transborda && !luta) { emi = Laranja; forca += 1.2f + 0.8f * Mathf.Sin(t * 14); } else if (h > 0.05f) { float k = Mathf.Min(1, h / 0.7f); emi = Color.Lerp(emi, Brasa, k); cor = Color.Lerp(cor, Fogo, k); forca = Mathf.Min(forca, 0.5f) + k * 0.15f + (h >= 0.7f ? 0.12f * Mathf.Sin(t * 22) : 0); if (h >= 0.7f) sc *= 1 + 0.08f * Mathf.Sin(t * 30); }
            _gema.SetColor("_Cor", cor); _gema.SetColor("_Emi", emi * forca); _mago.Gema.localScale = new Vector3(sc, 1.4f * sc, sc);
            _k += ((cf > 0.35f ? (cf - 0.35f) / 0.65f : 0) - _k) * Mathf.Min(1, dt * 3); bool vis = _k > 0.02f; Liga(_carga, vis); foreach (var v in _voltas) Liga(v, vis); if (!vis) return;
            bool cheia = cf >= 0.999f; _mCarga.SetColor("_Cor", A(H("#ffdc82"), Mathf.Min(1, 0.25f + _k * 0.75f))); _carga.localScale = Vector3.one * (0.5f + _k * 0.9f + (cheia ? 0.15f * Mathf.Sin(t * 8) : 0)); float r = 0.28f + _k * 0.12f;
            for (int i = 0; i < 4; i++) { float a0 = i * Mathf.PI / 2, a = a0 + t * (1.5f + _k * 2), up = cheia ? (t * 0.8f + a0 / 6.28f) % 1 : 0; _voltas[i].localPosition = _carga.localPosition + new Vector3(Mathf.Cos(a) * r * (1 - up * 0.6f), Mathf.Sin(t * 2 + a0) * 0.06f + up * 0.9f, -Mathf.Sin(a) * r * (1 - up * 0.6f)); _voltas[i].localScale = Vector3.one * (0.12f + _k * 0.08f * (1 - up)); }
        }
        // desce do céu girando quando chega um contrato; dourado na proposta, ciano conforme o progresso
        void Pergaminho(float dt, float t, bool luta)
        {
            var c = _e.ContratoAtual; bool on = !luta && (c != null || _e.ContratoOferta != null); _kp = Mathf.Clamp01(_kp + (on ? 0.8f : -2.5f) * dt); Liga(_perg, _kp > 0.01f); if (_kp <= 0.01f) return;
            float e = 1 - Mathf.Pow(1 - _kp, 3); _perg.localPosition = Eixo.P(-1.35f, 2 + (1 - e) * 3.5f + 0.08f * Mathf.Sin(t * 1.8f), 0.55f); _perg.localRotation = Eixo.XYZ(0.15f, 0.35f + (1 - e) * 6.3f + 0.1f * Mathf.Sin(t * 1.1f), 0.06f * Mathf.Sin(t * 1.5f)); _perg.localScale = Vector3.one * (1.3f * (0.4f + 0.6f * e)); Liga(_luzPerg, true);
            if (c != null) { float f = Mathf.Min(1, (float)(_e.JaFez / _e.E.contrato.meta)); _mPerg.SetColor("_Cor", A(Ciano, (0.35f + 0.45f * f) * e)); _luzPerg.localScale = Vector3.one * (1 + 0.5f * f); } else { _mPerg.SetColor("_Cor", A(Ouro, (0.45f + 0.3f * Mathf.Sin(t * 4)) * e)); _luzPerg.localScale = Vector3.one * (1.2f + 0.1f * Mathf.Sin(t * 4)); }
        }
        // aberto ao lado do mago enquanto ele lê, virando a página
        void Livro(float dt, float t, bool luta)
        {
            _kl = Mathf.Clamp01(_kl + (!luta && _e.E.biblioteca.lendo != "" ? 2 : -3) * dt); Liga(_livro, _kl > 0.01f); if (_kl <= 0.01f) return; float e = _kl * _kl * (3 - 2 * _kl); _livro.localScale = Vector3.one * (1.4f * (0.2f + 0.8f * e)); _livro.localPosition = Eixo.P(1.35f, 1.9f + 0.08f * Mathf.Sin(t * 2.1f), 0.6f); _livro.localRotation = Eixo.XYZ(0.55f, -0.35f + 0.12f * Mathf.Sin(t * 0.9f), 0.05f * Mathf.Sin(t * 1.7f));
            float ph = t % 2.6f / 0.8f; Liga(_pagina, ph < 1); if (ph < 1) { float q = ph * ph * (3 - 2 * ph); _pagina.localRotation = Eixo.XYZ(0, 0, 0.22f + q * (Mathf.PI - 0.44f)); _pagina.localPosition = new Vector3(0, 0.08f + 0.06f * Mathf.Sin(q * Mathf.PI), 0); } Liga(_luzLivro, true); _mLivro.SetColor("_Cor", A(H("#9ff3e6"), (0.55f + 0.3f * Mathf.Sin(t * 3.3f)) * e));
        }
        Color _corCald = Color.white;
        void Caldeirao(float dt, float t, bool luta)
        {
            string id = _e.E.caldeirao.prepara; if (id != "") _corCald = H(Array.Find(_e.D.elixires, x => x.id == id).cor); _kc = Mathf.Clamp01(_kc + (!luta && id != "" ? 2 : -3) * dt); Liga(_cald, _kc > 0.01f); if (_kc <= 0.01f) return; float e = _kc * _kc * (3 - 2 * _kc);
            _cald.localScale = Vector3.one * (1.6f * (0.2f + 0.8f * e)); _cald.localPosition = Eixo.P(1.25f, 1.45f + 0.07f * Mathf.Sin(t * 1.9f), 0.95f); _cald.localRotation = Eixo.XYZ(0.4f, 0.3f * Mathf.Sin(t * 0.7f), 0.05f * Mathf.Sin(t * 2.3f)); _liquido?.SetColor("_Cor", _corCald); _mCald.SetColor("_Cor", A(_corCald, (0.55f + 0.2f * Mathf.Sin(t * 4)) * e)); Liga(_luzCald, true);
            for (int i = 0; i < 6; i++) { float u = (t * 0.7f + i / 6f) % 1, x = (i * 0.37f % 1 - 0.5f) * 0.3f, z = (i * 0.61f % 1 - 0.5f) * 0.3f; Liga(_bolhas[i], true); _bolhas[i].localPosition = new Vector3(x * (1 - u * 0.5f), 0.12f + u * 0.7f, z * (1 - u * 0.5f)); _bolhas[i].localScale = Vector3.one * ((0.09f + 0.16f * u) * (u > 0.9f ? (1 - u) * 10 : 1)); }
        }
        // uma luz da cor de cada elixir que faz efeito gira em volta do mago
        void Elixires(float t, bool luta)
        {
            int n = 0, k = 0; foreach (var d in _e.D.elixires) if (!luta && _e.ComElixir(d.id)) n++; for (int i = 0; i < _e.D.elixires.Length; i++) { var o = _orbes.GetChild(i); bool on = !luta && _e.ComElixir(_e.D.elixires[i].id); Liga(o, on); if (!on) continue; float a = t * 1.3f + (float)k / n * Mathf.PI * 2; o.localPosition = new Vector3(Mathf.Cos(a) * 1.15f, 0.18f * Mathf.Sin(t * 2.2f + k * 1.7f), -Mathf.Sin(a)); o.localScale = Vector3.one * (0.55f + 0.1f * Mathf.Sin(t * 5 + k)); k++; }
        }
    }
}
