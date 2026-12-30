using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>De perto da casa de um familiar: a placa com o nome, quantos moram ali e quanto rendem, e o botão de voltar.</summary>
    public partial class Interface
    {
        public Action<int> AoVerCasa; int _casaVista = -1; VisualElement _placaCasa, _placaCasaFoto; Label _placaCasaNome, _placaCasaVale;
        void MontaCasas()
        {
            var p = _placaCasa = Ignora(Caixa(new VisualElement(), Barra, 14)); p.style.position = Position.Absolute; p.style.flexDirection = FlexDirection.Row; p.style.alignItems = Align.Center; p.style.width = 300; p.style.paddingTop = p.style.paddingBottom = 5; p.style.paddingLeft = p.style.paddingRight = 8; _raiz.Insert(_raiz.IndexOf(_livro), p);
            p.Add(_placaCasaFoto = Icone("fam_vela", 50, 0)); var t = Ignora(new VisualElement()); t.style.marginLeft = 9; t.style.flexGrow = t.style.flexShrink = 1; t.style.flexBasis = 0; p.Add(t); t.Add(_placaCasaNome = Titulo("", 19, Creme)); t.Add(_placaCasaVale = Texto("", 14, Verde)); Ve(p, false);
        }
        /// <summary>A câmera chegou perto da casa i, ou saiu (-1).</summary>
        public void NaCasa(int i)
        {
            _casaVista = i; NoReino(i < 0 ? "" : "casa"); Ve(_placaCasa, i >= 0); if (i < 0) return; Troca(_placaCasaFoto, "fam_" + _e.D.familiares[i].id); _placaCasaNome.text = _e.D.familiares[i].nome; PassoDasCasas();
        }
        void PassoDasCasas()
        {
            if (_casaVista < 0) return; int n = _e.E.familiares[_casaVista]; _placaCasaVale.text = n + (n == 1 ? " invocado, +" : " invocados, +") + Numeros.Fmt2(_e.ManaDe(_casaVista) * n) + " de mana/s"; _placaCasa.style.left = LivreL / 2 - 150; _placaCasa.style.top = _empe ? 138 : LinhaDoMeio;
        }
    }
}
