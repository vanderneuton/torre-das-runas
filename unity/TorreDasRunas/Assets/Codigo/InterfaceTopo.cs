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
        bool Apertado { get { return !_empe && LivreL < 760; } }
        float LinhaDoMeio { get { return Apertado ? 126 : 72; } }
        bool TemPlaca { get { return _pFuria != null && (_pFuria.Ve || _pPocao.Ve || _pChuva.Ve); } }
        bool TemEtiqueta { get { return _e.E.desafio.agora != "" && LugarVisto == "" && (B == null || !B.Ativa); } }
        /// <summary>Lugar da placa de bônus: na coluna da esquerda no computador; lado a lado, abaixo dos botões do alto, no celular.</summary>
        Vector2 LugarDaPlaca(int qual, float s) { float w = 260 * s, h = 96 * s; if (_empe) return new Vector2(8 + w / 2 + qual * (w + 2), (TemEtiqueta ? 164 : 120) + EspacoDoGigante + h / 2); return new Vector2(10 + w / 2, (TemEtiqueta ? 114 : 68) + EspacoDoGigante + h / 2 + qual * (h + 2)); }

        // ---------- o relógio do dia ----------
        VisualElement _relogio, _viraNoite, _mostrador; Label _horaSub, _viraNoiteT, _circuloN; Func<bool> _podeNoite; bool _circuloAberto; float _horaK, _horaMax = 1, _horaPintada = -1; int _horaTipo = -1;
        /// <summary>Fundo leve das peças do alto: escuro, meio transparente e com um fio claro, para o mundo aparecer por trás.</summary>
        static T Vidro<T>(T e, float raio) where T : VisualElement { Caixa(e, new Color(0.075f, 0.08f, 0.2f, 0.82f), raio); e.style.borderBottomWidth = 3; return e; }
        VisualElement Redondo(string icone, float t, Action a) { var b = Meio(Vidro(new VisualElement(), 23)); b.style.width = b.style.height = 46; b.style.marginLeft = 7; var g = ComGesto(Icone(icone, t, 0), t, t, icone == "i_gear" ? "engrenagem" : "achs"); b.Add(g.Q); Clica(b, a, icone == "i_gear" ? 0.25f : 0, () => Mexe(g)); return b; }
        void PintaMostrador(MeshGenerationContext c)
        {
            var p = c.painter2D; var m = new Vector2(23, 23); p.lineCap = LineCap.Round; p.lineWidth = 5; p.strokeColor = Tinta; p.BeginPath(); p.Arc(m, 19.5f, Angle.Degrees(0), Angle.Degrees(360)); p.Stroke(); if (_horaK <= 0.01f) return;
            p.lineWidth = 3; p.strokeColor = _horaTipo == 2 ? H("#ff7a6b") : _ehNoite ? H("#a98fff") : Ouro; p.BeginPath(); p.Arc(m, 19.5f, Angle.Degrees(-90), Angle.Degrees(-90 + 360 * _horaK)); p.Stroke();
        }
        VisualElement MontaRelogio(out VisualElement icone, out Label hora)
        {
            var r = _relogio = Vidro(new VisualElement(), 23); r.style.flexDirection = FlexDirection.Row; r.style.alignItems = Align.Center; r.style.height = 46; r.style.overflow = Overflow.Hidden; var d = _mostrador = Ignora(Meio(new VisualElement())); d.style.width = d.style.height = 46; d.style.marginLeft = -1; d.style.flexShrink = 0; d.generateVisualContent += PintaMostrador; r.Add(d); d.Add(icone = Icone("b_dia", 29, 0));
            var t = Ignora(new VisualElement()); t.style.marginLeft = 5; t.style.marginRight = 12; t.style.minWidth = 66; r.Add(t); t.Add(_horaSub = Ignora(Texto("", 12, H("#c6cfe4")))); _horaSub.style.whiteSpace = WhiteSpace.NoWrap; t.Add(hora = Ignora(Titulo("", 17, Ouro)));
            var n = _viraNoite = Ignora(new VisualElement()); n.style.flexDirection = FlexDirection.Row; n.style.alignItems = Align.Center; n.style.height = Length.Percent(100); n.style.paddingLeft = 4; n.style.paddingRight = 13; n.style.backgroundColor = H("#4a3aa8"); n.style.borderLeftWidth = 2; n.style.borderLeftColor = Tinta; Relevo(n, 6); n.Add(Icone("b_virar_noite", 34, 0)); n.Add(_viraNoiteT = Ignora(Titulo("", 14, CremeClaro))); _viraNoiteT.style.marginLeft = 4; r.Add(n);
            Clica(r, () => { if (DaParaEsperar != null && DaParaEsperar() && !(B != null && B.Ativa)) AoEsperarNoite?.Invoke(); }); return r;
        }
        public void Hora(bool noite, float falta)
        {
            _ehNoite = noite; bool luta = B != null && B.Ativa; int seg = Mathf.CeilToInt(falta); string tempo = seg >= 60 ? Numeros.Tempo(seg) : seg + "s"; _tempoDaHorda = luta ? "A horda está aqui!" : _e.Tregua ? "Trégua da Lua: a noite está calma" : (noite ? "Amanhece em " : "Anoitece em ") + Numeros.Tempo(seg);
            bool pode = !luta && DaParaEsperar != null && DaParaEsperar(); Ve(_viraNoite, pode); _viraNoiteT.text = noite ? "Horda" : "Virar\nnoite"; Troca(_horaIcone, luta ? "i_skull" : noite ? "b_noite" : "b_dia");
            int tipo = luta ? 2 : noite ? 1 : 0; float v = luta ? B.Faltam : falta; if (tipo != _horaTipo) { _horaTipo = tipo; _horaMax = 1; _horaPintada = -1; } _horaMax = Mathf.Max(_horaMax, v); _horaK = Mathf.Clamp01(v / _horaMax); if (Mathf.Abs(_horaK - _horaPintada) > 0.008f) { _horaPintada = _horaK; _mostrador.MarkDirtyRepaint(); }
            string clima = noite || luta ? "" : _e.NomeDoClima; _horaSub.text = luta ? (B.Faltam == 1 ? "Falta" : "Faltam") : clima != "" && Time.unscaledTime % 8 < 4 ? clima : noite ? "Amanhece em" : "Anoitece em"; _hora.text = luta ? B.Faltam + (B.Faltam == 1 ? " inimigo" : " inimigos") : tempo;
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
