using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    // Desafios do Despertar e Céu do Arquimago
    public partial class Jogo
    {
        EstrelasNoMundo _est; float _tDes, _tArmas, _tSeguro; readonly List<Vector2> _seguros = new List<Vector2>();
        void LigaDesafios(Transform mundo)
        {
            _est = new EstrelasNoMundo(_c, mundo, _m, _e.D.estrelas.Length); _i.AoEscolherDesafio = id => { _e.Escolhe(id); _som.Toque(); Salva(); _i.Atualiza(); }; _i.AoLigarPremio = id => { _e.LigaPremio(id); _som.Toque(); Salva(); _i.Atualiza(); }; _i.AoDesistir = () => { _e.Desiste(); Salva(); _i.Atualiza(); };
            _i.AoAcenderEstrela = () =>
            {
                if (_b.Ativa) return; var s = _e.Acende(); if (s == null) return; int n = _e.E.estrelas, f = _e.EstrelasComNome, k = Mathf.Min(n, f) - 1; _som.Circulo(); _mago.Magia(); _m.Pulso = 1.5f; _est.Espera(); var p = _est.Lugar(k, _t + 0.9f); _ef.Voa(_mago.PontaDoCajado, p, Amarelo, 0.9f, () => { _est.Chegou(); _ef.Estoura(p, 50, Amarelo); });
                _i.Faixa(n == f ? "O céu está completo!" : s.nome + " acesa!", n == f ? "A constelação do Arquimago está completa! O Manto Celeste é seu, e agora o céu recebe Estrelas Eternas, sem fim." : s.texto + ".", Amarelo); Salva(); _i.Atualiza();
            };
        }
        void ComecouDesafio() { if (_e.E.desafio.agora == "") return; var d = _e.DesafioDe(_e.E.desafio.agora); _i.Faixa("Desafio " + d.nome, d.regra + " Meta: vencer a horda " + _e.E.desafio.meta + ".", CorDe(d.cor)); }
        void PassoDosDesafios(float dt)
        {
            _est.Passo(dt, _t, _e.E.estrelas, _b.Ativa || _rei.Foco != ""); _b.VozDoCajado(dt);
            if (_e.PremioLigado("poucos") && (_tArmas += dt) >= 0.6f) { _tArmas = 0; if (_e.ArmaSozinha()) _i.Atualiza(); }
            if (_e.Venceu("maos")) { _i.Segurados(_seguros); _tSeguro += dt; if (_tSeguro >= 1f / 6) { _tSeguro %= 1f / 6; foreach (var p in _seguros) if (Conta()) { if (_b.Ativa) TocaNaBatalha(p); else if (_treino == null && !_m.Lago && _rei.Foco == "") Canaliza(p); } } }
            if ((_tDes += dt) < 0.5f) return; _tDes = 0; if (_e.AvisaEstrela()) { _i.Faixa("Uma estrela espera por você", "O cajado já pode acender a " + _e.ProximaEstrela.nome + ". Veja na aba Despertar.", Amarelo); Salva(); }
            if (_e.ConfereConquistas() != null) { _som.Circulo(); Salva(); _i.Atualiza(); }
            var d = _e.ConfereDesafio(); if (d == null) return; _som.Circulo(); _m.Pulso = 1.5f; for (int k = 0; k < 5; k++) _ef.Estoura(new Vector3(0, _m.TH * (k + 1) / 5f, 0), 24, CorDe(k % 2 == 0 ? d.cor : "#ffd36a"));
            _i.Faixa("Desafio " + d.nome + " vencido!", d.premio + ": " + d.texto + "." + (_e.E.desafio.vencidos.Count == _e.D.desafios.Length ? " Você venceu os seis: o Manto das Provações e a Raposa das Provações são seus." : ""), Amarelo); Salva(); _i.Atualiza();
        }
    }
}
