using System;
using UnityEngine;

namespace TorreDasRunas
{
    // Mundo vivo: o tempo que muda e os acontecimentos da clareira
    public partial class Jogo
    {
        VidaNoMundo _vida; TempoNoMundo _tempo; VivoNoMundo _viv; float _salvaVivo;
        void LigaVivo(Transform mundo)
        {
            _vida = new VidaNoMundo(_c, mundo, _m) { Cabeca = () => _mago.T.position, TemCasa = id => { int i = Array.FindIndex(_e.D.familiares, f => f.id == id); return i >= 0 && _e.E.familiares[i] > 0 && _e.Cabe(i); } };
            _mago.Raposa = () => _rap.AVista && _rap.Livre ? _rap.Meio : (Vector3?)null; _mago.AoAcariciar = () => { _rap.Festeja(); _i.Coracoes(Tela(_rap.Cabeca)); }; _mago.Faiscas = (p, n) => _ef.Estoura(p, n, CorDe("#9ff3e6"));
            _tempo = new TempoNoMundo(_c, mundo, _m, _ef, _e, _mago);
            _tempo.AoCairRaio = v => { if (v <= 0) { _som.Trovao(0.5f); return; } _som.Trovao(1); var p = Tela(_mago.PontaDoCajado); _i.Flutua("Raio no cajado! +" + Numeros.Fmt(v), p + new Vector3(-60, -40, 0), CorDe("#dff0ff"), 26); if (_e.Viu.raios == 1) _i.Faixa("Um raio caiu no cajado!", "Ele virou mana: +" + Numeros.Fmt(v) + ".", CorDe("#dff0ff")); _i.Atualiza(); };
            _viv = new VivoNoMundo(_c, mundo, _m, _ef, _e, _mago)
            {
                Tela = Tela, Frag = () => Frag, Fala = (s, p, c, t) => _i.Flutua(s, p, c, t), Aviso = (a, b, c) => _i.Faixa(a, b, c), AoGanhar = () => { _i.Atualiza(); _salvaVivo = 1; },
                Livre = () => { float w = Screen.width / _i.Escala, h = Screen.height / _i.Escala; return Rect.MinMaxRect(60, h * 0.35f, w * (1 - _i.Largura) - 60, h * (1 - _i.Altura) - 160); },
                Som = s => { switch (s) { case "cometa": _som.Cometa(); break; case "circulo": _som.Circulo(); break; case "melhoria": _som.Melhoria(); break; case "invocacao": _som.Invocacao(); break; case "compra": _som.Compra(); break; case "erro": _som.Erro(); break; default: _som.Toque(); break; } }
            };
        }
        void PassoDoVivo(float dt)
        {
            if (_e.PassaClima(dt, _m.Noite > 0.5f, Dado) && !_b.Ativa) switch (_e.Clima)
                {
                    case "chuva": if (_e.Tempestade) _i.Faixa("Tempestade!", "Raios cortam o céu: se um cair no cajado, o mago guarda a energia como mana.", CorDe("#9fc6ff")); else _i.Faixa("Começou a chover", "A mata bebe a água e os familiares produzem +10%.", CorDe("#9fc6ff")); break;
                    case "neve": _i.Faixa("Está nevando!", "O frio aguça a magia: produção +15%. Se a neve cobrir o chão, um boneco de neve aparece na clareira.", CorDe("#eaf4ff")); break;
                    case "arcoiris": _i.Faixa("Um arco-íris sobre a torre!", "Toda a produção +25% enquanto ele durar.", CorDe("#ffd36a")); break;
                }
            _vida.Passo(dt, _t, _b.Ativa, _e.ComboVivo(Time.unscaledTime) / 50f, _rei.Foco != ""); _tempo.Passo(dt, _t, _b.Ativa); _viv.Passo(dt, _t, _b.Ativa, _treino != null || _m.Lago || _rei.Foco != "" || _due.NaTela); _ati.Gelado = _tempo.Neve > 0.4f; if (_tempo.Neva > 0.5f && !_b.Ativa && UnityEngine.Random.value < dt * 0.35f) _rap.Pula(); if (_salvaVivo > 0 && (_salvaVivo -= dt) <= 0) Salva();
        }
        bool TocaBoneco(Vector2 p)
        {
            if (!_tempo.TemBoneco) return false; var a = Tela(_tempo.Boneco); if (a.z <= 0 || Vector2.Distance(a, p) > Mathf.Max(24, Mathf.Abs(a.y - Tela(_tempo.AltoDoBoneco).y) * 1.2f) || Tapado(_tempo.Boneco)) return false; double v = _tempo.TocaBoneco(); _som.Melhoria(); if (v <= 0) return true;
            _i.Flutua("+" + Numeros.Fmt(v), p, CorDe("#bfe6ff"), 24); _i.Faixa("Presente do boneco de neve", "+" + Numeros.Fmt(v) + " de mana (3 min de produção).", CorDe("#bfe6ff")); Salva(); _i.Atualiza(); return true;
        }
    }
}
