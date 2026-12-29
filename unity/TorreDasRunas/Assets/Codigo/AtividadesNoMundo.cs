using System;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>As plantas do jardim, a água do poço e os peixes do lago, no mundo.</summary>
    public class AtividadesNoMundo
    {
        class Muda { public string Id = ""; public Transform T; public GameObject Terra, Luz; }
        readonly Cena _c; readonly Economia _e; readonly Mundo _m; readonly Efeitos _ef; readonly Transform _raiz, _jardim; readonly Muda[] _mudas = new Muda[Economia.MaxCanteiros]; readonly Material _luz, _matAnel, _agua; readonly GameObject _luzPoco;
        readonly Transform _peixe, _anel; readonly GameObject[] _especie; readonly Transform[] _sombras = new Transform[4]; readonly Color _corAnel; Vector2 _onde; float _rumo, _ar, _anelT = 9, _t; double _prox = 6;
        public readonly Vector3 Poco; public int Especie { get; private set; } public bool Pulando { get { return _ar > 0; } } public Vector3 Peixe { get { return _peixe.position; } }
        public bool PocoLivre = true;

        public AtividadesNoMundo(Cena c, Transform raiz, Mundo m, Efeitos ef, Economia e)
        {
            _c = c; _e = e; _m = m; _ef = ef; _raiz = raiz; var d = c.A.medidas; _luz = c.BrilhoNovo(new Color(1, 0.93f, 0.6f)); Poco = new Vector3(d.poco[0], d.poco[1], d.poco[2]);
            _jardim = Novo("jardim", raiz); _jardim.localPosition = new Vector3(d.jardimP[0], d.jardimP[1], d.jardimP[2]); _jardim.localRotation = new Quaternion(d.jardimQ[0], d.jardimQ[1], d.jardimQ[2], d.jardimQ[3]); _jardim.localScale = Vector3.one * d.jardimS; for (int i = 0; i < _mudas.Length; i++) _mudas[i] = new Muda();
            _luzPoco = Brilhinho(raiz, c.BrilhoNovo(new Color(0.75f, 1, 0.95f))); c.Papel.TryGetValue("poco", out _agua);
            _peixe = Novo("peixe", raiz); _especie = new GameObject[e.D.peixes.Length]; for (int i = 0; i < _especie.Length; i++) { _especie[i] = c.Monta(c.Raiz["peixe_" + e.D.peixes[i].id], _peixe).gameObject; _especie[i].SetActive(false); } _peixe.gameObject.SetActive(false);
            for (int i = 0; i < 4; i++) { _sombras[i] = Novo("sombra", raiz); c.Monta(c.Raiz["sombra_peixe"], _sombras[i]); }
            _anel = Novo("anel", raiz); var a = c.Monta(c.Raiz["anel"], _anel); var r = a.GetComponent<MeshRenderer>(); _matAnel = r.sharedMaterial; _corAnel = _matAnel.GetColor("_Cor"); _anel.gameObject.SetActive(false);
        }
        static Transform Novo(string nome, Transform pai) { var g = new GameObject(nome); g.transform.SetParent(pai, false); return g.transform; }
        GameObject Brilhinho(Transform pai, Material m) { var g = new GameObject("brilho"); g.transform.SetParent(pai, false); g.AddComponent<MeshFilter>().sharedMesh = _c.Quadro(); var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = m; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; return g; }
        Vector3 Local(int i, float y) { var p = _c.A.medidas.canteiros; return new Vector3(p[i * 2], y, p[i * 2 + 1]); }
        public Vector3 Canteiro(int i, float y) { var p = _jardim.TransformPoint(Local(i, 0)); p.y = y; return p; }
        static void Liga(GameObject g, bool sim) { if (g != null && g.activeSelf != sim) g.SetActive(sim); }

        void Jardim(float t)
        {
            for (int i = 0; i < _mudas.Length; i++)
            {
                var b = _mudas[i]; string id = i < _e.Canteiros ? _e.CanteiroDe(i).planta : "";
                if (b.Id != id) { if (b.T != null) { UnityEngine.Object.Destroy(b.T.gameObject); UnityEngine.Object.Destroy(b.Terra); b.T = null; b.Terra = null; } b.Id = id; if (id != "") { b.T = Novo("planta", _jardim); b.T.localPosition = Local(i, 0.28f); _c.Monta(_c.Raiz["planta_" + id], b.T); var s = Novo("montinho", _jardim); s.localPosition = Local(i, 0.28f); _c.Monta(_c.Raiz["semente"], s); b.Terra = s.gameObject; } }
                if (id == "") { Liga(b.Luz, false); continue; } float g = (float)_e.Cresceu(i), k = 0.12f + 0.88f * Mathf.Pow(g, 0.7f); bool ok = g >= 1; b.T.localScale = new Vector3(k, k * (ok ? 1 + 0.06f * Mathf.Sin(t * 3 + i) : 1), k); b.T.localRotation = Eixo.XYZ(0, ok ? Mathf.Sin(t * 1.3f + i) * 0.25f : i * 1.3f, 0); Liga(b.T.gameObject, g > 0.03f); Liga(b.Terra, g < 0.5f);
                if (ok && b.Luz == null) b.Luz = Brilhinho(_jardim, _luz); Liga(b.Luz, ok); if (ok) { b.Luz.transform.localPosition = Local(i, 1.9f + 0.15f * Mathf.Sin(t * 2.5f + i)); b.Luz.transform.localScale = Vector3.one * (0.9f + 0.3f * Mathf.Sin(t * 4 + i)); }
            }
        }
        /// <summary>Faz o próximo peixe pular logo (ao chegar perto do lago).</summary>
        /// <summary>O lago congelou: os peixes esperam o gelo derreter.</summary>
        public bool Gelado; public void Apressa() { _prox = Math.Min(_prox, 1.2); }
        /// <summary>O peixe foi pescado: some e deixa o anel na água.</summary>
        public void Pescado() { Anel(_peixe.localPosition.x, _peixe.localPosition.z); _ar = 0; Liga(_peixe.gameObject, false); _ef.Estoura(_peixe.position, _e.D.peixes[Especie].minutos >= 15 ? 30 : 14, Cor(_e.D.peixes[Especie].cor)); }
        static Color Cor(string h) { return ColorUtility.TryParseHtmlString(h, out var c) ? c : Color.white; }
        void Anel(float x, float z) { _anelT = 0; _anel.localPosition = new Vector3(x, 0.3f, z); }
        void Lago(float dt, float t, bool luta)
        {
            float lx = _c.A.medidas.lago[0], lz = _c.A.medidas.lago[1], R = _c.A.medidas.lagoR; for (int i = 0; i < 4; i++) { float s = i % 2 == 1 ? -1 : 1, w = t * (0.22f + i * 0.05f) * s + i * 1.7f, r = R * (0.28f + 0.13f * i + 0.05f * Mathf.Sin(t * 0.7f + i)); _sombras[i].localPosition = new Vector3(lx + Mathf.Cos(w) * r, 0.25f, lz - Mathf.Sin(w) * r); _sombras[i].localRotation = Eixo.XYZ(0, -w - s * Mathf.PI / 2 + Mathf.Sin(t * 6 + i) * 0.14f, 0); _sombras[i].localScale = Vector3.one * (0.85f + i * 0.12f); }
            _prox -= dt; if (_prox <= 0 && _ar <= 0 && !luta && !Gelado && _e.LagoAberto)
            {
                _ar = 1; float a = UnityEngine.Random.value * 6.28f, r = UnityEngine.Random.value * R * 0.5f; _onde = new Vector2(lx + Mathf.Cos(a) * r, lz + Mathf.Sin(a) * r); _rumo = UnityEngine.Random.value * 6.28f; _prox = _e.EsperaDoPeixe(UnityEngine.Random.value); Especie = _e.SorteiaPeixe(UnityEngine.Random.value); for (int i = 0; i < _especie.Length; i++) _especie[i].SetActive(i == Especie); Anel(_onde.x - Mathf.Cos(_rumo) * 1.2f, _onde.y + Mathf.Sin(_rumo) * 1.2f);
            }
            if (_ar > 0)
            {
                _ar = Mathf.Max(0, _ar - dt / (float)_e.PeixeNoAr); float k = 1 - _ar; Liga(_peixe.gameObject, _ar > 0); _peixe.localPosition = new Vector3(_onde.x + Mathf.Cos(_rumo) * (k - 0.5f) * 2.4f, 0.1f + Mathf.Sin(k * Mathf.PI) * 1.6f, _onde.y - Mathf.Sin(_rumo) * (k - 0.5f) * 2.4f); _peixe.localRotation = Eixo.XYZ(-(k - 0.5f) * 2.4f, Mathf.PI / 2 - _rumo, 0); if (_ar <= 0) Anel(_peixe.localPosition.x, _peixe.localPosition.z);
            }
            Liga(_anel.gameObject, _anelT < 1.1f); if (_anelT < 1.1f) { _anelT += dt; float k = Mathf.Min(1, _anelT / 1.1f); _anel.localScale = Vector3.one * (0.3f + k * 2); var c = _corAnel; c.a = 0.8f * (1 - k); _matAnel.SetColor("_Cor", c); }
        }
        public void Passo(float dt, bool luta)
        {
            _t += dt; Jardim(_t); Lago(dt, _t, luta); bool cheio = PocoLivre && _e.PocoAberto && _e.FaltaPoco <= 0; float s = Mathf.Sin(_t * 3); if (_agua != null) _agua.SetColor("_Cor", new Color(cheio ? 0.4f + 0.15f * s : 0.25f, cheio ? 0.74f + 0.12f * s : 0.62f, 0.85f, 1));
            Liga(_luzPoco, cheio && !luta); if (cheio) { _luzPoco.transform.localPosition = Poco + Vector3.up * (0.75f + 0.25f * Mathf.Sin(_t * 2.4f)); _luzPoco.transform.localScale = Vector3.one * (1.4f + 0.4f * Mathf.Sin(_t * 5)); }
        }
    }
}
