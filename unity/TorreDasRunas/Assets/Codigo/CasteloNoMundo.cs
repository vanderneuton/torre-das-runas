using System;
using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>A muralha, o gramado e os lugares que a Expansão do Castelo abre. Quando o castelo cresce, a muralha desliza até o lugar novo soltando faíscas, e o escudo vai junto.</summary>
    public class CasteloNoMundo
    {
        readonly Cena _c; readonly Mundo _m; readonly Efeitos _ef; readonly Economia _e; readonly Transform _raiz, _jardim, _poco, _lago; Transform _muro, _grama; int _nivel; float _de, _para, _k = 1, _ergue = -1, _pousa;
        static readonly Color[] Cores = { H("#b59cff"), H("#7fe3d4"), H("#ffd36a") }; static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        /// <summary>A muralha começou a crescer (ou a encolher) até este raio.</summary>
        public Action<float> AoMexer; /// <summary>A muralha assentou no chão pela primeira vez.</summary>
        public Action AoErguer; public bool Mexendo { get { return _k < 1; } } /// <summary>A muralha está de pé, no lugar e parada.</summary>
        public bool Firme { get { return _k >= 1 && _ergue >= 1; } }

        public CasteloNoMundo(Cena c, Transform raiz, Mundo m, Efeitos ef, Economia e) { _c = c; _m = m; _ef = ef; _e = e; _raiz = raiz; _jardim = Lugar("jardim"); _poco = Lugar("poco"); _lago = Lugar("lago"); Troca(false); }
        Transform Lugar(string grupo) { var t = Novo(grupo + " do castelo"); _c.MontaGrupo(grupo, t); return t; }
        Transform Novo(string nome) { var g = new GameObject(nome); g.transform.SetParent(_raiz, false); return g.transform; }
        static void Liga(Transform t, bool sim) { if (t.gameObject.activeSelf != sim) t.gameObject.SetActive(sim); }

        void Troca(bool magia)
        {
            _nivel = _e.Castelo; _para = (float)_e.RaioDoMuro * Mundo.E; _de = magia ? _m.Muro : _para; _k = magia ? 0 : 1;
            if (_muro != null) UnityEngine.Object.Destroy(_muro.gameObject); _muro = _c.Monta(_c.Raiz["castelo_" + _nivel], _raiz);
            // cada tamanho de castelo tem o seu gramado: as malhas do antigo saem da memória
            if (_grama != null) { foreach (var f in _grama.GetComponentsInChildren<MeshFilter>()) UnityEngine.Object.Destroy(f.sharedMesh); UnityEngine.Object.Destroy(_grama.gameObject); } _grama = Novo("gramado"); _c.MontaGrupo("grama_" + _nivel, _grama);
            Liga(_jardim, _e.JardimAberto); Liga(_poco, _e.PocoAberto); Liga(_lago, _e.LagoAberto); Estica();
            if (magia) AoMexer?.Invoke(_para);
        }
        void Estica() { float e = _k * _k * (3 - 2 * _k), r = _de + (_para - _de) * e; _m.Muro = r; Shader.SetGlobalVector("_Trilhas", new Vector4(0, 0, 0, r)); PoeMuro(); }
        // sem hordas não há muralha. Quando elas despertam, a muralha desce do céu feita de luz e assenta em volta da torre
        void PoeMuro() { float g = Mathf.Max(0, _ergue), c = 1 - g, s = _m.Muro / _para * Mundo.E * (1 + 0.14f * c * c), q = _pousa > 0 ? 0.1f * Mathf.Sin(_pousa * 18) * _pousa : 0; Liga(_muro, g > 0.01f); _muro.localScale = new Vector3(s, 1.4f * (0.4f + 0.6f * g) * (1 - q), s); _muro.localPosition = new Vector3(0, 26 * c * c, 0); }
        void Faisca(float a, float y, int n) { float r = _m.Muro; _ef.Estoura(new Vector3(Mathf.Sin(a) * r, y, Mathf.Cos(a) * r), n, Cores[UnityEngine.Random.Range(0, 3)]); }
        public void Passo(float dt)
        {
            float quer = _e.HordasAbertas ? 1 : 0; if (_ergue < 0) { _ergue = quer; PoeMuro(); } _pousa = Mathf.Max(0, _pousa - dt * 1.6f);
            if (_ergue != quer || _pousa > 0)
            {
                bool vem = quer > _ergue; _ergue = Mathf.MoveTowards(_ergue, quer, dt / (vem ? 1.9f : 0.8f)); if (vem && _ergue >= 1) { _pousa = 1; _m.Treme(0.45f); for (int i = 0; i < 16; i++) Faisca(i * Mathf.PI / 8, 1, 10); AoErguer?.Invoke(); } else if (_ergue != quer) for (float n = dt * 60; n > 0; n--) if (UnityEngine.Random.value < n) Faisca(UnityEngine.Random.value * 6.28f, 2 + 24 * (1 - _ergue) * (1 - _ergue), 3); PoeMuro();
            }
            if (_nivel != _e.Castelo) Troca(true); if (_k >= 1) return; _k = Mathf.Min(1, _k + dt / 2.6f);
            if (UnityEngine.Random.value < dt * 30) { float a = UnityEngine.Random.value * 6.28f, r = _m.Muro; _ef.Estoura(new Vector3(Mathf.Sin(a) * r, 7, Mathf.Cos(a) * r), 4, Cores[UnityEngine.Random.Range(0, 3)]); } Estica();
        }
    }

    /// <summary>O cajado que a Forja muda (material, luz e runas gravadas) e as pedras da mesa de fusão, que giram em volta do chapéu do mago.</summary>
    public class ForjaNaTorre
    {
        readonly Economia _e; readonly Mago _mago; readonly Cena _c; readonly Efeitos _ef; readonly Transform _braco, _luz; Transform _cabeca; readonly Material _mHaste, _mLuz, _mFaisca, _mArgola; readonly Color _argolaCor, _argolaEmi; int _mat = -1, _luzN = -1, _run = -1; float _fx; Color _emi;
        readonly Transform[] _faiscas = new Transform[10], _pedras = new Transform[16]; readonly MeshRenderer[] _pr = new MeshRenderer[16]; readonly Material[] _mPedra; readonly Material _mPisca; readonly float[] _tam = new float[16]; readonly Transform _halo; float _k, _pisca; int _qual = -1; bool _estoura;
        static readonly float[] Brilho = { 0, 0, 0.1f, 0.2f, 0.35f, 0.3f, 0.45f }; static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        static Color A(Color c, float a) { c.a = a; return c; }
        static void Liga(Transform t, bool sim) { if (t.gameObject.activeSelf != sim) t.gameObject.SetActive(sim); }

        public ForjaNaTorre(Cena c, Mago mago, Efeitos ef, Economia e)
        {
            _c = c; _mago = mago; _ef = ef; _e = e; _braco = mago.Gema.parent; _mHaste = Propria(mago.Haste); _mArgola = Propria(mago.Argola); _argolaCor = _mArgola.GetColor("_Cor"); _argolaEmi = _mArgola.GetColor("_Emi");
            _luz = Quadro(_braco, _mLuz = c.BrilhoNovo(Color.white)); _mFaisca = c.BrilhoNovo(Color.white); for (int i = 0; i < 10; i++) _faiscas[i] = Quadro(_braco, _mFaisca);
            _halo = new GameObject("pedras rúnicas").transform; _halo.SetParent(mago.T, false); var m = Octaedro(); _mPedra = new Material[e.D.fusao.luzes.Length]; for (int i = 0; i < _mPedra.Length; i++) _mPedra[i] = Pinta(H(e.D.fusao.luzes[i])); _mPisca = Pinta(Color.white);
            for (int i = 0; i < 16; i++) { var g = new GameObject("pedra"); g.transform.SetParent(_halo, false); g.AddComponent<MeshFilter>().sharedMesh = m; var r = _pr[i] = g.AddComponent<MeshRenderer>(); r.sharedMaterial = _mPedra[1]; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = false; g.SetActive(false); _pedras[i] = g.transform; }
        }
        static Material Propria(Transform t) { var r = t.GetComponent<MeshRenderer>(); var l = r.sharedMaterials; l[0] = new Material(l[0]); r.sharedMaterials = l; return l[0]; }
        Material Pinta(Color c) { var m = _c.Simples("Desenho"); m.SetColor("_Cor", c); m.SetColor("_Emi", Color.black); m.SetFloat("_Corte", -1); m.SetFloat("_Lados", 2); return m; }
        Transform Quadro(Transform pai, Material m) { var g = new GameObject("brilho"); g.transform.SetParent(pai, false); g.AddComponent<MeshFilter>().sharedMesh = _c.Quadro(); var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = m; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; g.SetActive(false); return g.transform; }
        static Mesh Octaedro()
        {
            var v = new List<Vector3>(); var n = new List<Vector3>(); var k = new List<Color32>(); var ix = new List<int>();
            for (int i = 0; i < 8; i++)
            {
                float x = (i & 1) == 0 ? 1 : -1, y = (i & 2) == 0 ? 1 : -1, z = (i & 4) == 0 ? 1 : -1; bool vira = x * y * z < 0; Vector3 a = new Vector3(x, 0, 0), b = new Vector3(0, y, 0), c = new Vector3(0, 0, z), q = new Vector3(x, y, z).normalized;
                foreach (var p in vira ? new[] { a, c, b } : new[] { a, b, c }) { ix.Add(v.Count); v.Add(p); n.Add(q); k.Add(new Color32(255, 255, 255, 255)); }
            }
            return new Mesh { name = "pedra rúnica", vertices = v.ToArray(), normals = n.ToArray(), colors32 = k.ToArray(), triangles = ix.ToArray(), bounds = new Bounds(Vector3.zero, Vector3.one * 2) };
        }

        /// <summary>O cajado acabou de ser forjado: brilha e solta faíscas da cor da trilha.</summary>
        public void Forjou(int trilha) { _fx = 1; _ef.Estoura(_mago.PontaDoCajado, 36, H(_e.D.forja[trilha].cores[_e.Forja(trilha)])); }
        /// <summary>A pedra deste espaço nasceu de uma fusão.</summary>
        public void Fundiu(int qual) { _qual = qual; _pisca = 1; _estoura = true; }

        public void Passo(float dt, float t, bool luta, Camera cam) { Veste(); Cajado(dt, t, luta, cam); Halo(dt, t, luta); }
        void Veste()
        {
            int m = _e.Desenho(0), l = _e.Desenho(1), r = _e.Desenho(2); var F = _e.D.forja;
            if (m != _mat) { _mat = m; if (_cabeca != null) UnityEngine.Object.Destroy(_cabeca.gameObject); _cabeca = _c.Monta(_c.Raiz["cajado_" + m], _braco); _mHaste.SetColor("_Cor", H(F[0].cores[m])); _emi = H(F[0].brilhos[m]); }
            if (r != _run) { _run = r; for (int i = 0; i < _mago.Gravadas.Length; i++) if (_mago.Gravadas[i] != null) Liga(_mago.Gravadas[i], i < r); }
            if (l != _luzN) { _luzN = l; Liga(_luz, l > 0); _mArgola.SetColor("_Cor", l > 0 ? H(F[1].cores[l]) : _argolaCor); _mArgola.SetColor("_Emi", l > 0 ? H(F[1].cores[l]) * 0.9f : _argolaEmi); }
        }
        void Cajado(float dt, float t, bool luta, Camera cam)
        {
            _fx = Mathf.Max(0, _fx - dt * 0.6f);
            if (_luzN > 0)
            {
                // o clarão fica sempre atrás da gema, visto de onde a câmera estiver, para não tampar o cajado
                var g = _mago.Gema.position; _luz.position = g + (g - cam.transform.position).normalized * 0.55f; _luz.localScale = Vector3.one * ((1.9f + 0.25f * _luzN) * (1 + 0.08f * Mathf.Sin(t * 2.6f) + _fx * 0.8f)); _mLuz.SetColor("_Cor", A(H(_e.D.forja[1].cores[_luzN]), Mathf.Min(1, 0.8f + 0.12f * Mathf.Sin(t * 2.6f) + _fx * 0.4f)));
            }
            _mHaste.SetColor("_Emi", _emi * (Brilho[_mat] * (_mat >= 4 ? 0.8f + 0.2f * Mathf.Sin(t * 2.2f) : 1) + _fx * 1.6f)); bool forja = _fx > 0.01f; int n = forja ? 10 : !luta && _mat >= 4 ? 3 : 0; if (n > 0) _mFaisca.SetColor("_Cor", Color.Lerp(H(_e.D.forja[0].cores[_mat]), Color.white, 0.35f));
            for (int i = 0; i < 10; i++)
            {
                Liga(_faiscas[i], i < n); if (i >= n) continue; float u = Mathf.Repeat(t * (forja ? 1.6f : 0.25f) * 0.5f + i / (float)n, 1), a = i * 2.4f + t * (forja ? 6 : 1.5f), r = 0.2f + 0.08f * Mathf.Sin(i + t * 3);
                _faiscas[i].localPosition = Eixo.P(0.3f + Mathf.Cos(a) * r, -0.9f + u * 2.7f, 0.12f + Mathf.Sin(a) * r); _faiscas[i].localScale = Vector3.one * ((forja ? 0.42f : 0.26f) * (1 - 0.5f * u) + 0.05f * Mathf.Sin(t * 9 + i));
            }
        }
        void Halo(float dt, float t, bool luta)
        {
            var g = _e.Pedras; bool tem = false; foreach (int x in g) if (x > 0) tem = true; _k = Mathf.Clamp01(_k + (!luta && tem ? 2 : -3) * dt); Liga(_halo, _k > 0.01f); if (_k <= 0.01f) return; _pisca = Mathf.Max(0, _pisca - dt * 1.6f); float e = _k * _k * (3 - 2 * _k); int n = Mathf.Min(16, g.Length);
            for (int i = 0; i < 16; i++)
            {
                int l = i < n ? g[i] : 0; _tam[i] += ((l > 0 ? 0.075f + 0.02f * l : 0) - _tam[i]) * Mathf.Min(1, dt * 6); bool este = i == _qual && _pisca > 0; float p = este ? 1 + 1.5f * _pisca * _pisca : 1, s = _tam[i] * e * p; Liga(_pedras[i], s > 0.004f); if (s <= 0.004f) continue;
                if (l > 0) { var m = _mPedra[l]; if (este) { _mPisca.SetColor("_Cor", Color.Lerp(H(_e.D.fusao.luzes[l]), Color.white, _pisca * 0.8f)); m = _mPisca; } if (_pr[i].sharedMaterial != m) _pr[i].sharedMaterial = m; }
                float a = i / (float)n * Mathf.PI * 2 + t * 0.5f; _pedras[i].localPosition = Eixo.P(Mathf.Cos(a) * 0.9f, 3.7f + 0.06f * Mathf.Sin(t * 2.2f + i * 1.7f) + 0.15f * (p - 1), Mathf.Sin(a) * 0.72f); _pedras[i].localRotation = Eixo.XYZ(0.25f * Mathf.Sin(t + i), t * 1.4f + i, 0); _pedras[i].localScale = new Vector3(s, s * 1.45f, s);
            }
            if (_estoura && _qual >= 0 && _qual < n) { _estoura = false; _ef.Estoura(_pedras[_qual].position, 22, H(_e.D.fusao.cores[g[_qual]])); }
        }
    }
}
