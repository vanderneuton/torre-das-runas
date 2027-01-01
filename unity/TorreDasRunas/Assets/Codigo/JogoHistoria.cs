using System;
using UnityEngine;

namespace TorreDasRunas
{
    // O livro História da Torre: avisa a página que voltou, guarda o que foi lido e dá os prêmios
    public partial class Jogo
    {
        static readonly Color TintaDourada = new Color(1, 0.83f, 0.42f);
        void LigaHistoria()
        {
            _i.PremioDoLivro = () => _e.PremioDoCapitulo(Frag); _i.AoVirarPagina = _som.Folha;
            _i.AoLerPagina = p =>
            {
                double f = _e.LePagina(p, Frag); if (f > 0) { _som.Circulo(); _i.PremioDeLeitura("Capítulo lido! +" + Numeros.Fmt(f) + " Fragmentos"); }
                if (_e.AbreRoupas() != null) { _i.RoupaNova(); _i.PremioDeLeitura("Você ganhou o Manto de Aldren!"); } Salva();
            };
        }
        // o aviso espera a horda, as telas abertas e os passeios
        void PassoDaHistoria()
        {
            if (_e.PaginaNova < 0 || _b.Ativa || _m.Guerra || _treino != null || _m.Lago || _rei.Foco != "" || _casa >= 0 || _due.NaTela || _i.TemJanela || _i.LivroAberto || _i.VendoVitoria || _foto != null) return; int p = _e.PaginaNova; _e.PaginaNova = -1; if (_e.Leu(p)) return;
            _ef.Estoura(_m.Cristal.position, 30, TintaDourada); _som.Cometa(); _i.AvisaPagina(p);
        }
    }
}
