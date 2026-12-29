using System;
using UnityEngine;
using UnityEngine.Rendering;

namespace TorreDasRunas
{
    /// <summary>Muitos desenhos pequenos numa malha só, sempre virados para a câmera (chuva, neve, folhas, vagalumes, faixas de mana). Refeita a cada quadro: Comeca, Poe ou Fita, Fim.</summary>
    public class Quadros
    {
        readonly Mesh _m; readonly Vector3[] _v; readonly Color32[] _c; readonly Vector2[] _uv; readonly GameObject _g; int _n; Vector3 _dx, _dy, _olho; public readonly Material M;
        static readonly Bounds Tudo = new Bounds(Vector3.zero, Vector3.one * 2000);
        public Quadros(Cena c, Transform raiz, string nome, int max, Texture2D tex, bool soma = false, bool porCima = false)
        {
            _v = new Vector3[max * 4]; _c = new Color32[max * 4]; _uv = new Vector2[max * 4]; var ix = new int[max * 6]; for (int i = 0; i < max; i++) { int a = i * 6, b = i * 4; ix[a] = b; ix[a + 1] = b + 1; ix[a + 2] = b + 2; ix[a + 3] = b; ix[a + 4] = b + 2; ix[a + 5] = b + 3; _uv[b + 1].y = _uv[b + 2].y = _uv[b + 2].x = _uv[b + 3].x = 1; }
            _m = new Mesh { name = nome }; if (max * 4 > 65535) _m.indexFormat = IndexFormat.UInt32; _m.MarkDynamic(); _m.vertices = _v; _m.uv = _uv; _m.colors32 = _c; _m.triangles = ix; _m.bounds = Tudo;
            M = c.Simples("Magia"); if (tex != null) M.SetTexture("_MainTex", tex); M.SetFloat("_Para", soma ? 1 : 10); if (porCima) { M.SetFloat("_ZT", 8); M.renderQueue = 3050; }
            _g = new GameObject(nome); _g.transform.SetParent(raiz, false); _g.AddComponent<MeshFilter>().sharedMesh = _m; var r = _g.AddComponent<MeshRenderer>(); r.sharedMaterial = M; r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; _g.SetActive(false);
        }
        public void Comeca(Camera cam) { _n = 0; var t = cam.transform; _dx = t.right; _dy = t.up; _olho = t.position; }
        public void Poe(Vector3 p, float larg, float alto, Color32 cor, float giro = 0)
        {
            if (_n + 4 > _v.Length) return; Vector3 x = _dx, y = _dy; if (giro != 0) { float s = Mathf.Sin(giro), k = Mathf.Cos(giro); x = _dx * k + _dy * s; y = _dy * k - _dx * s; } x *= larg * 0.5f; y *= alto * 0.5f;
            _v[_n] = p - x - y; _v[_n + 1] = p - x + y; _v[_n + 2] = p + x + y; _v[_n + 3] = p + x - y; _c[_n] = _c[_n + 1] = _c[_n + 2] = _c[_n + 3] = cor; _n += 4;
        }
        /// <summary>Um risco de a até b, com a largura virada para a câmera.</summary>
        public void Risco(Vector3 a, Vector3 b, float larg, Color32 cor)
        {
            if (_n + 4 > _v.Length) return; var l = Vector3.Cross(b - a, a - _olho).normalized * (larg * 0.5f); _v[_n] = a - l; _v[_n + 1] = b - l; _v[_n + 2] = b + l; _v[_n + 3] = a + l; _c[_n] = _c[_n + 1] = _c[_n + 2] = _c[_n + 3] = cor; _n += 4;
        }
        /// <summary>Uma faixa por vários pontos, sem buracos nas dobras e mais fina nas pontas.</summary>
        public void Fita(Vector3[] p, int n, float larg, Color32 cor, bool afina = true)
        {
            Vector3 antes = Vector3.zero; for (int i = 0; i < n; i++)
            {
                var d = p[Mathf.Min(n - 1, i + 1)] - p[Mathf.Max(0, i - 1)]; var l = Vector3.Cross(d, p[i] - _olho).normalized * (larg * 0.5f * (afina ? Mathf.Min(1, Mathf.Min(i, n - 1 - i) * 0.5f + 0.15f) : 1));
                if (i > 0 && _n + 4 <= _v.Length) { _v[_n] = p[i - 1] - antes; _v[_n + 1] = p[i] - l; _v[_n + 2] = p[i] + l; _v[_n + 3] = p[i - 1] + antes; _c[_n] = _c[_n + 1] = _c[_n + 2] = _c[_n + 3] = cor; _n += 4; } antes = l;
            }
        }
        /// <summary>Uma mancha deitada no chão.</summary>
        public void Deita(Vector3 p, Vector3 x, Vector3 z, Color32 cor) { if (_n + 4 > _v.Length) return; _v[_n] = p - x - z; _v[_n + 1] = p - x + z; _v[_n + 2] = p + x + z; _v[_n + 3] = p + x - z; _c[_n] = _c[_n + 1] = _c[_n + 2] = _c[_n + 3] = cor; _n += 4; }
        int _tinha;
        public void Fim()
        {
            if (_n == 0) { if (_g.activeSelf) _g.SetActive(false); return; } for (int i = _n; i < _tinha; i++) _v[i] = Vector3.zero; _tinha = _n; _m.vertices = _v; _m.colors32 = _c; _m.bounds = Tudo; if (!_g.activeSelf) _g.SetActive(true);
        }
        public static Color32 Cor(Color c, float a) { return new Color(c.r, c.g, c.b, Mathf.Clamp01(a)); }
    }

    /// <summary>Um desenho só, sempre de frente para a câmera (fenda, runas do Eco, Nó de Ley, fogo do meteoro).</summary>
    public class Placa
    {
        public readonly Transform T; readonly Material _m;
        public Placa(Cena c, Transform pai, string nome, bool soma = false, int fila = 3000)
        {
            var g = new GameObject(nome); T = g.transform; T.SetParent(pai, false); g.AddComponent<MeshFilter>().sharedMesh = c.Quadro(); _m = c.Simples("Magia"); _m.SetTexture("_MainTex", Resources.Load<Texture2D>("Efeitos/" + nome)); _m.SetFloat("_Para", soma ? 1 : 10); _m.renderQueue = fila; var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = _m; r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; g.SetActive(false);
        }
        public void Some() { if (T.gameObject.activeSelf) T.gameObject.SetActive(false); }
        public void Poe(Camera cam, Vector3 p, float larg, float alto, Color cor, float giro = 0) { if (!T.gameObject.activeSelf) T.gameObject.SetActive(true); T.position = p; T.rotation = cam.transform.rotation * Quaternion.AngleAxis(giro * Mathf.Rad2Deg, Vector3.forward); T.localScale = new Vector3(larg, alto, 1); _m.SetColor("_Cor", cor); }
    }

    /// <summary>Anéis e discos chatos no chão.</summary>
    public class Chapa
    {
        public readonly Transform T; readonly Material _m;
        public Chapa(Cena c, Transform pai, float dentro, float fora, int lados, bool soma = false)
        {
            var v = new Vector3[(lados + 1) * 2]; var k = new Color32[v.Length]; var u = new Vector2[v.Length]; var ix = new int[lados * 6]; for (int i = 0; i <= lados; i++) { float a = (float)i / lados * Mathf.PI * 2; v[i * 2] = new Vector3(Mathf.Cos(a) * dentro, 0, Mathf.Sin(a) * dentro); v[i * 2 + 1] = new Vector3(Mathf.Cos(a) * fora, 0, Mathf.Sin(a) * fora); k[i * 2] = k[i * 2 + 1] = new Color32(255, 255, 255, 255); if (i < lados) { int b = i * 6, q = i * 2; ix[b] = q; ix[b + 1] = q + 1; ix[b + 2] = q + 2; ix[b + 3] = q + 1; ix[b + 4] = q + 3; ix[b + 5] = q + 2; } }
            var m = new Mesh { name = "anel" }; m.vertices = v; m.colors32 = k; m.uv = u; m.triangles = ix; m.RecalculateBounds(); _m = c.Simples("Magia"); _m.SetFloat("_Para", soma ? 1 : 10); _m.renderQueue = 2990; var g = new GameObject("anel"); T = g.transform; T.SetParent(pai, false); g.AddComponent<MeshFilter>().sharedMesh = m; var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = _m; r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; g.SetActive(false);
        }
        public void Some() { if (T.gameObject.activeSelf) T.gameObject.SetActive(false); }
        public void Poe(Vector3 p, float tam, Color cor, float giro = 0) { if (!T.gameObject.activeSelf) T.gameObject.SetActive(true); T.position = p; T.localRotation = Quaternion.Euler(0, giro * Mathf.Rad2Deg, 0); T.localScale = new Vector3(tam, 1, tam); _m.SetColor("_Cor", cor); }
    }
}
