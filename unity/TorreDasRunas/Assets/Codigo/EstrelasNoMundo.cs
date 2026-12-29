using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>As estrelas acesas do Céu do Arquimago, girando em volta do cristal.</summary>
    public class EstrelasNoMundo
    {
        readonly Mundo _m; readonly Transform[] _t; readonly Transform _pai; readonly Cena _c; float _nova = 1; bool _espera;
        public EstrelasNoMundo(Cena c, Transform raiz, Mundo m, int quantas) { _c = c; _m = m; _pai = new GameObject("Céu do Arquimago").transform; _pai.SetParent(raiz, false); _t = new Transform[quantas]; }
        public Vector3 Lugar(int i, float t) { float b = t * 0.12f + (float)i / _t.Length * Mathf.PI * 2; return Eixo.P(Mathf.Sin(b) * 8.2f, _m.TH + _c.A.medidas.CRY_Y + 2.4f + Mathf.Sin(b * 2 + 0.6f) * 0.9f, Mathf.Cos(b) * 8.2f); }
        /// <summary>A estrela nova espera a mana do cajado chegar.</summary>
        public void Espera() { _nova = 0; _espera = true; }
        public void Chegou() { _espera = false; }
        public void Passo(float dt, float t, int acesas, bool some)
        {
            int n = Mathf.Min(acesas, _t.Length); bool v = n > 0 && !some; if (_pai.gameObject.activeSelf != v) _pai.gameObject.SetActive(v); if (!_espera) _nova = Mathf.Min(1, _nova + dt * 2.5f); if (!v) return;
            for (int i = 0; i < _t.Length; i++)
            {
                if (i >= n) { if (_t[i] != null && _t[i].gameObject.activeSelf) _t[i].gameObject.SetActive(false); continue; } if (_t[i] == null) _t[i] = _c.Monta(_c.Raiz["ceu_estrela"], _pai); if (!_t[i].gameObject.activeSelf) _t[i].gameObject.SetActive(true);
                float k = (i == n - 1 && acesas <= _t.Length ? _nova * (1 + 0.5f * Mathf.Sin(_nova * Mathf.PI)) : 1) * (1 + 0.06f * Mathf.Sin(t * 2 + i * 1.7f)); _t[i].localPosition = Lugar(i, t); _t[i].localRotation = Eixo.XYZ(0, t * 0.9f + i, 0); _t[i].localScale = Vector3.one * Mathf.Max(0.001f, k);
            }
        }
    }
}
