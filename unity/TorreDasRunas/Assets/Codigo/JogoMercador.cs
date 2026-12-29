using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    // Mercador Viajante e roupas do mago e da raposa
    public partial class Jogo
    {
        MercadorNaTorre _mer; List<DadoOferta> _ofertas = new List<DadoOferta>(); readonly HashSet<string> _vendidas = new HashSet<string>(); float _merFica, _merVolta, _merFim, _tRoupa; string _manto = "";
        static double Dado() { return UnityEngine.Random.value * 0.999999; }
        void LigaMercador(Transform mundo)
        {
            _mer = new MercadorNaTorre(_c, mundo, _ef); _merVolta = 120 + UnityEngine.Random.value * 120; _i.AoAbrirLoja = AbreLoja; _i.AoComprarOferta = CompraDoMercador;
            _e.AbreRoupas(); _i.AoVestir = c =>
            {
                if (!_e.Vestir(c)) return; _som.Compra(); _mago.Magia(); var cor = c.cores.Length == 0 ? Fogo : CorDe(c.cores[c.tipo == 0 ? 3 : 0]);
                if (c.tipo == 0) _ef.Estoura(_mago.T.position + Vector3.up * 1.5f, 30, cor); else if (_rap.AVista) { _rap.Pula(); _ef.Estoura(_rap.Meio, 24, cor); } Salva(); _i.Atualiza();
            };
        }
        void AbreLoja() { if (_mer.Aqui) { _som.Toque(); _i.AbreLoja(_ofertas, _vendidas, () => _merFica); } }
        void CompraDoMercador(DadoOferta o)
        {
            if (!_mer.Aqui || _vendidas.Contains(o.id)) return; string veio = _e.CompraOferta(o.id, Dado); if (veio == "") return; _vendidas.Add(o.id); _som.Melhoria(); if (o.id == "pergaminho") _mor.Mostra(_e.E.familiares, true); if (o.id == "garrafa" || o.id == "pocao") _m.Pulso = 1.5f;
            bool fim = _vendidas.Count >= _ofertas.Count; var f = _e.D.falas; _i.Vendeu(o.id, veio, fim ? f[4] : f[1 + (_e.E.ofertas - 1) % 3]); if (fim) _merFim = 1.6f; Salva(); _i.Atualiza();
        }
        void VaiMercador() { _mer.Vai(); _i.FechaLoja(); _merFim = 0; _merVolta = (float)_e.VoltaDoMercador(Dado()); }
        bool TocaMercador(Vector2 p) { if (!_mer.Aqui || !Perto(_mer.Meio, p, 40) || Tapado(_mer.Meio)) return false; AbreLoja(); return true; }
        void PassoDoMercador(float dt)
        {
            bool pode = _e.HordasAbertas && !_m.EhNoite && !_b.Ativa; if (_mer.Aqui) { _merFica -= dt; if (_merFim > 0 && (_merFim -= dt) <= 0 || _merFica <= 0 || !pode) VaiMercador(); }
            else { _merVolta -= dt; if (_merVolta <= 0 && pode) { _ofertas = _e.SorteiaOfertas(Dado); _vendidas.Clear(); _merFica = 80; _mer.Chega(); _som.Cometa(); } }
            _mer.Passo(dt); _i.PassoDaLoja(dt, _mer.Aqui && !_b.Ativa && _treino == null && !_m.Lago && _rei.Foco == "" && !_due.NaTela, Tela(_mer.Placa));
            if (_manto != _e.E.veste[0]) { _manto = _e.E.veste[0]; _mago.Veste(_c, _e.Veste(0)); } _tRoupa += dt; if (_tRoupa > 1) { _tRoupa = 0; if (_e.AbreRoupas() != null) { _i.RoupaNova(); Salva(); } }
        }
    }
}
