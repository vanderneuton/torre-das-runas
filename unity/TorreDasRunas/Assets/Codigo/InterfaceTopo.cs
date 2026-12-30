using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>O lugar de cada coisa na tela, para nada cobrir um botão, e as peças do alto: o relógio do dia com o botão de virar noite e o botão de voltar para a torre.</summary>
    public partial class Interface
    {
        // ---------- lugares ----------
        // PC: moedas no alto à esquerda, relógio e botões no alto à direita; embaixo das moedas, uma coluna com o desafio e os bônus; no meio, duelo, cerco e avisos; embaixo, Círculo ou "Voltar para a torre".
        bool Apertado { get { return !_empe && LivreL < 846; } }
        float LinhaDoMeio { get { return Apertado ? 138 : 84; } }
        bool TemPlaca { get { return _pFuria != null && (_pFuria.Ve || _pPocao.Ve || _pChuva.Ve); } }
        bool TemEtiqueta { get { return _e.E.desafio.agora != "" && LugarVisto == "" && (B == null || !B.Ativa); } }
        /// <summary>Lugar da placa de bônus: na coluna da esquerda no computador; lado a lado, abaixo dos botões do alto, no celular.</summary>
        Vector2 LugarDaPlaca(int qual, float s) { float w = 260 * s, h = 96 * s; if (_empe) return new Vector2(8 + w / 2 + qual * (w + 2), (TemEtiqueta ? 176 : 132) + h / 2); return new Vector2(10 + w / 2, (TemEtiqueta ? 128 : 82) + h / 2 + qual * (h + 2)); }

        // ---------- o relógio do dia ----------
        VisualElement _relogio, _viraNoite; Label _horaSub, _viraNoiteT; Func<bool> _podeNoite;
        VisualElement MontaRelogio(out VisualElement icone, out Label hora)
        {
            var r = _relogio = Caixa(new VisualElement(), Barra, 14); r.style.flexDirection = FlexDirection.Row; r.style.alignItems = Align.Center; r.style.height = 48; r.style.marginRight = 8; r.style.overflow = Overflow.Hidden; r.Add(icone = Icone("b_dia", 36, 5)); var t = Ignora(new VisualElement()); t.style.marginRight = 10; r.Add(t); t.Add(hora = Ignora(Titulo("", 15, Ouro))); t.Add(_horaSub = Ignora(Texto("", 12, H("#c6cfe4"))));
            var n = _viraNoite = Ignora(new VisualElement()); n.style.flexDirection = FlexDirection.Row; n.style.alignItems = Align.Center; n.style.height = Length.Percent(100); n.style.paddingLeft = 5; n.style.paddingRight = 10; n.style.backgroundColor = H("#4a3aa8"); n.style.borderLeftWidth = 2; n.style.borderLeftColor = Tinta; Relevo(n, 6); n.Add(Icone("b_virar_noite", 38, 0)); n.Add(_viraNoiteT = Ignora(Titulo("", 14, CremeClaro))); _viraNoiteT.style.marginLeft = 4; r.Add(n);
            Clica(r, () => { if (DaParaEsperar != null && DaParaEsperar() && !(B != null && B.Ativa)) AoEsperarNoite?.Invoke(); }); return r;
        }
        public void Hora(bool noite, float falta)
        {
            _ehNoite = noite; bool luta = B != null && B.Ativa; int seg = Mathf.CeilToInt(falta); string tempo = seg >= 60 ? Numeros.Tempo(seg) : seg + "s"; _tempoDaHorda = luta ? "A horda está aqui!" : _e.Tregua ? "Trégua da Lua: a noite está calma" : (noite ? "Amanhece em " : "Anoitece em ") + Numeros.Tempo(seg);
            bool pode = !luta && DaParaEsperar != null && DaParaEsperar(); Ve(_viraNoite, pode); _viraNoiteT.text = noite ? "Horda" : "Virar\nnoite"; Troca(_horaIcone, luta ? "i_skull" : noite ? "b_noite" : "b_dia");
            if (luta) { _hora.text = B.Faltam == 1 ? "Falta 1 inimigo" : "Faltam " + B.Faltam + " inimigos"; Ve(_horaSub, false); return; }
            _hora.text = (noite ? "Amanhece em " : "Anoitece em ") + tempo; string clima = noite ? "" : _e.NomeDoClima; Ve(_horaSub, clima != ""); _horaSub.text = clima + (_e.Clima == "arcoiris" ? " · " + Mathf.CeilToInt((float)_e.FaltaClima) + "s" : "");
        }

        // ---------- voltar para a torre: o mesmo botão no lago e nos vilarejos ----------
        VisualElement BotaoDaTorre(Action volta)
        {
            var b = new VisualElement(); b.style.position = Position.Absolute; b.style.width = 246; b.style.height = 70; var c = Ignora(Caixa(Solto(b, 26, 11, 0, 5), H("#7a48e0"), 16)); c.style.borderLeftWidth = c.style.borderRightWidth = c.style.borderTopWidth = 3; c.style.borderBottomWidth = 6; c.style.justifyContent = Justify.Center; c.style.paddingLeft = 48; Relevo(c, 12);
            var t = Ignora(Contorno(Titulo("Voltar para", 14, H("#e4d6ff")))); c.Add(t); c.Add(Ignora(Contorno(Titulo("a torre", 22, CremeClaro)))); var f = Icone("b_volta_torre", 78, 0); f.style.position = Position.Absolute; f.style.left = -3; f.style.top = -7; b.Add(f); Clica(b, volta); Ve(b, false); return b;
        }
        void LugarDoBotaoDaTorre(VisualElement b) { b.style.left = LivreL / 2 - 123; b.style.top = LivreA - (_empe ? 86 : 92); }
    }
}
