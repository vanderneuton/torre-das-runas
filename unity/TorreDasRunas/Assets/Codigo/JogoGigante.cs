using System;
using UnityEngine;

namespace TorreDasRunas
{
    // O gigante visitante: chama, conta os pedidos, mostra e faz a troca
    public partial class Jogo
    {
        GiganteNoMundo _gig; float _olhouGigante = 3; bool _viuTroca; static readonly Color Pedra = new Color(0.78f, 0.77f, 0.9f);
        void LigaGigante(Transform mundo)
        {
            _gig = new GiganteNoMundo(_c, mundo, _m, _e); _gig.AoPisar = () => { if (_m.OlhaGigante) _m.Treme(0.25f); };
            _gig.AoChegar = () => { if (_b.Ativa) return; _viuTroca = false; _som.Circulo(); _gig.Olha(6); _i.Faixa("O gigante chegou!", "Ele se ajoelhou na frente da torre. Toque nele para trocar.", Pedra); };
            _i.AoVerGigante = () => { SaiDaCasa(); SaiDoLago(); SaiDoReino(); _som.Toque(); if (_e.GiganteChegou) { _gig.Olha(6); _viuTroca = true; _i.VeTroca(Frag); } else _i.VeMissoes(Frag); };
            _i.AoOlharGigante = () => _gig.Olha(6);
            _i.AoTrocar = i =>
            {
                double v = _e.Troca(i, Frag); if (v <= 0) return; _gig.VaiEmbora(); _gig.Olha(6); _som.Circulo(); _m.Pulso = 1.5f; _ef.Estoura(_m.Cristal.position, 50, Pedra); var q = Tela(_m.Cristal.position); _i.Premio("+" + Numeros.Fmt(v) + (i == 1 ? " Fragmentos" : i == 3 ? " runas" : ""), q.z > 0 ? (Vector2)q : new Vector2(300, 300));
                _i.Faixa("Troca feita!", "O gigante volta para as montanhas e aparece de novo outro dia.", Pedra); Salva(); _i.Atualiza();
            };
        }
        void FezParaOGigante(string id)
        {
            if (!_e.FezParaOGigante(id)) return; _gig.Acena(); _gig.Olha(4); _som.Circulo(); _i.Faixa("Pedido do gigante cumprido!", "Você conseguiu " + Economia.PedeOGigante(id, false) + ". Prontos: " + _e.PedidosProntos + " de " + _e.PedidosDoGigante.Count + ".", Pedra); Salva();
        }
        void PassoDoGigante(float dt)
        {
            bool livre = !_b.Ativa && _treino == null && !_m.Lago && _rei.Foco == "" && _casa < 0 && !_due.NaTela && !_i.TemJanela; if (_foto == null && livre && _e.HoraDoGigante) { _e.ChamaGigante(); _olhouGigante = 1; Salva(); }
            if (_e.TemGigante && livre && _olhouGigante > 0 && (_olhouGigante -= dt) <= 0) { _gig.Olha(6); if (_e.CaminhoDoGigante < 0.02) _i.Faixa("Um gigante vem das montanhas!", "Ele é amigo e chega em 2 dias. Cumpra os pedidos dele para trocar por algo melhor.", Pedra); }
            if (_m.Arrastando) _gig.NaoOlha(); _gig.Passo(dt, livre || _i.VendoTroca); _i.PlacaDoGigante(!_b.Ativa && _treino == null && _rei.Foco == "" && _casa < 0 && !_m.Lago);
        }
        bool TocaGigante(Vector2 p)
        {
            if (_viuTroca || !_gig.AVista || !_e.GiganteChegou) return false; var a = Tela(_gig.Peito); var b = Tela(_gig.Cabeca); if (a.z <= 0 || Vector2.Distance(a, p) > Mathf.Max(22, Mathf.Abs(a.y - b.y)) || Tapado(_gig.Peito)) return false; _i.AoVerGigante(); return true;
        }
    }
}
