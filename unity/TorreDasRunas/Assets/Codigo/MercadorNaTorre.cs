using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>O Mercador Viajante na rua, em frente à porta da torre: balança e, de vez em quando, acena com a moeda.</summary>
    public class MercadorNaTorre
    {
        readonly Transform _t, _braco; readonly Efeitos _ef; float _tempo; static readonly Color Couro = new Color(0.95f, 0.7f, 0.35f);
        public bool Aqui { get { return _t.gameObject.activeSelf; } } public Vector3 Meio { get { return Eixo.P(7.9f, 1.4f, 5); } } public Vector3 Placa { get { return Eixo.P(7.9f, 3.6f, 5); } }
        public MercadorNaTorre(Cena c, Transform raiz, Efeitos ef) { _ef = ef; var mapa = new Dictionary<int, Transform>(); _t = c.Monta(c.Raiz["mercador"], raiz, mapa); foreach (var x in mapa.Values) if (x.name == "braco") _braco = x; _t.localRotation = Eixo.XYZ(0, 0.5f, 0); _t.localPosition = Eixo.P(7.9f, 0, 5); _t.gameObject.SetActive(false); }
        public void Chega() { _tempo = 0; _t.gameObject.SetActive(true); _ef.Estoura(Eixo.P(7.9f, 1, 5), 24, Couro); }
        public void Vai() { if (!Aqui) return; _ef.Estoura(Eixo.P(7.9f, 1, 5), 24, Couro); _t.gameObject.SetActive(false); }
        public void Passo(float dt) { if (!Aqui) return; _tempo += dt; _t.localPosition = Eixo.P(7.9f, Mathf.Abs(Mathf.Sin(_tempo * 3)) * 0.06f, 5); float a = _tempo % 5; _braco.localRotation = Eixo.XYZ(0, 0, a < 1.6f ? Mathf.Sin(a / 1.6f * Mathf.PI * 4) * 0.22f : 0); }
    }
}
