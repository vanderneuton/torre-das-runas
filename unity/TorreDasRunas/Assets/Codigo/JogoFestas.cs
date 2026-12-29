using System;
using UnityEngine;

namespace TorreDasRunas
{
    // Festas do Ano
    public partial class Jogo
    {
        FestasNoMundo _fes; float _avisoFesta = 4;
        void LigaFestas(Transform mundo)
        {
            _fes = new FestasNoMundo(_c, mundo, _m, _ef, _e, _mago) { Nivel = () => Mathf.Clamp(_e.Castelo, 1, 5) }; _fes.AoTocar = _som.Toque; _fes.AoCuspir = _som.Compra; _fes.AoAquecer = (n, p) => _i.Flutua(n + "%", p + new Vector2(0, -20), Amarelo, 24);
            _fes.AoPegar = p =>
            {
                int i = _e.FestaAgora; if (i < 0) return; var d = _e.D.festas[i]; int antes = _e.FestaDe(i).n; double v = _e.PegaFesta(i); int n = _e.FestaDe(i).n; _som.Cometa(); _i.Flutua("+" + Numeros.Fmt(v), p + new Vector2(0, -24), Amarelo, 24); if (n != antes) _i.Flutua(n + "/" + d.meta, p + new Vector2(0, -50), Color.white, 20);
                if (n != antes && n == d.metade) { _som.Circulo(); _i.Faixa(d.metade + " " + d.item + "!", "A raposa ganhou: " + RoupaDaFesta(d.id, 2) + ". Vista em Cosméticos.", CorDe(d.brilho)); }
                else if (n != antes && n == d.meta) { _som.Circulo(); _fes.Completa(); _i.Faixa(d.id == "natal" ? "Feliz Natal na torre!" : d.nome + " completo!", (d.id == "natal" ? "A árvore está completa: produção +30% até 6 de janeiro. " : "") + "O " + RoupaDaFesta(d.id, 0) + " é seu para sempre. Vista em Cosméticos.", CorDe(d.brilho)); } Salva(); _i.Atualiza();
            };
        }
        string RoupaDaFesta(string festa, int tipo) { return Array.Find(_e.D.cosmeticos, c => c.tipo == tipo && c.conta == festa).nome; }
        void PassoDasFestas(float dt)
        {
            _fes.Passo(dt, _t, _b.Ativa); _g.Fantasia = _e.FestaAgora >= 0 && _e.D.festas[_e.FestaAgora].id == "bruxas"; int i = _e.FestaAgora; if (i < 0 || _e.FestaDe(i).aviso || _b.Ativa || _i.TemJanela || _treino != null || _foto != null || (_avisoFesta -= dt) > 0) return;
            _e.FestaDe(i).aviso = true; var d = _e.D.festas[i]; _i.Faixa(d.um + " chegou ao castelo!", d.como + " Veja os prêmios em Atividades, Festas.", CorDe(d.brilho)); Salva();
        }
    }
}
