using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // A barra do Duelo Arcano: de um lado a cor do mago, do outro a do rival
    public partial class Interface
    {
        VisualElement _duelo, _dueloCheia, _dueloFundo; Label _dueloT, _dueloD; bool _dueloVisto;
        void MontaDuelo()
        {
            _duelo = Ignora(Caixa(new VisualElement(), Barra, 14)); _duelo.style.position = Position.Absolute; _duelo.style.width = 330; _duelo.style.paddingLeft = _duelo.style.paddingRight = 12; _duelo.style.paddingTop = 7; _duelo.style.paddingBottom = 10; _duelo.Add(_dueloT = Centro(Titulo("", 19, Creme)));
            _dueloFundo = Caixa(new VisualElement(), RaioDoDuelo.CorDoRival, 9); _dueloFundo.style.height = 20; _dueloFundo.style.marginTop = 5; _dueloFundo.style.overflow = Overflow.Hidden; _dueloCheia = new VisualElement(); _dueloCheia.style.height = Length.Percent(100); _dueloFundo.Add(_dueloCheia); _duelo.Add(_dueloFundo); _dueloD = Centro(Texto("Toque sem parar para empurrar o raio até o rival", 13, Claro)); _dueloD.style.marginTop = 5; _duelo.Add(_dueloD); Ve(_duelo, false); _raiz.Insert(_raiz.IndexOf(_livro), _duelo);
        }
        public void PlacaDoDuelo(bool ve, bool luta, float falta, float choque, int nivel)
        {
            if (ve != _dueloVisto) { _dueloVisto = ve; Ve(_duelo, ve); _cartaoCirculo.style.opacity = ve && _empe ? 0 : 1; if (ve) _dueloCheia.style.backgroundColor = RaioDoDuelo.CorDoMago(_e.E.caminho); } if (!ve) return;
            _duelo.style.left = LivreL / 2 - 165; _duelo.style.top = _empe ? LivreA - 104 : 84; _dueloT.text = luta ? "Duelo Arcano · " + Mathf.CeilToInt(Mathf.Max(0, falta)) + " s" : "Mago rival · nível " + nivel; _dueloCheia.style.width = Length.Percent(choque * 100);
        }
    }
}
