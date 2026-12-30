using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>O que a pessoa escolhe nas Configurações. Fica no aparelho, fora do progresso.</summary>
    [Serializable] public class OpcoesDoJogo { public int qualidade; public bool calmo, trinta, automatica, testes; public long copia; }

    // Configurações: som, jogo, desempenho, cópia de segurança e informações, em cartões
    public partial class Interface
    {
        public OpcoesDoJogo Opc = new OpcoesDoJogo(); public Action AoOpcoes, AoCopiar; public Func<string> AoRestaurar; public Action<string> AoTestar; ScrollView _rolaAjustes; Label _avisoCopia; Vector2 _rolaPara; int _rolaEm;
        // o painel novo só sabe rolar depois de medido
        void PassoDosAjustes() { if (_rolaEm > 0 && --_rolaEm == 0 && _ajustes && _rolaAjustes != null) _rolaAjustes.scrollOffset = _rolaPara; }
        static readonly Color AzulCartao = H("#33406f"), AzulFundo = H("#141a30");
        VisualElement Chave(VisualElement pai, string nome, string sub, bool ligada, Action muda)
        {
            var l = Linha(pai); l.style.marginTop = 8; var c = Caixa(new VisualElement(), ligada ? H("#35c4a4") : AzulFundo, 16); c.style.width = 54; c.style.height = 32; c.style.borderBottomWidth = 2; c.style.flexShrink = 0; var b = Ignora(Solto(c, ligada ? 25 : 3, 4, Livre, Livre)); b.style.width = b.style.height = 20; b.style.backgroundColor = Color.white; Raio(b, 10); l.Add(c);
            var t = new VisualElement(); t.style.marginLeft = 11; t.style.flexGrow = t.style.flexShrink = 1; t.style.flexBasis = 0; l.Add(t); t.Add(Texto(nome, 15, Creme)); if (sub != "") t.Add(Texto(sub, 13, H("#b9c2e0"))); Clica(l, () => { muda(); Ajustes(); }); return l;
        }
        VisualElement Bloco(VisualElement pai, string icone, string nome) { var c = Folga(Caixa(new VisualElement(), AzulCartao, 14), 12, 10); c.style.paddingBottom = 13; c.style.marginBottom = 10; c.style.flexShrink = 0; pai.Add(c); var l = Linha(c); l.Add(Icone(icone, 36, 0)); var t = Titulo(nome, 19, H("#ffd36a")); t.style.marginLeft = 8; l.Add(t); return c; }
        VisualElement Largo(VisualElement pai, string s, Color cor, Action a) { var b = Meio(Caixa(new VisualElement(), cor, 12)); b.style.minHeight = 42; b.style.marginTop = 9; b.style.paddingLeft = b.style.paddingRight = 8; b.style.flexShrink = 0; b.Add(Centro(Titulo(s, 16, CremeClaro))); Clica(b, a); pai.Add(b); return b; }
        void Ajustes()
        {
            // ao mudar uma chave o painel é refeito no mesmo lugar da rolagem
            var o = _ajustes && _rolaAjustes != null ? _rolaAjustes.scrollOffset : Vector2.zero; Fecha(); _ajustes = true; _janela = Solto(_raiz, 0, 0, 0, 0); _janela.style.backgroundColor = new Color(0.03f, 0.03f, 0.08f, 0.45f); ClicaFundo(_janela, Fecha);
            var j = Caixa(new VisualElement(), H("#202a4c"), 18); j.style.position = Position.Absolute; j.style.overflow = Overflow.Hidden; if (_empe) { j.style.left = j.style.right = j.style.top = j.style.bottom = 8; } else { j.style.width = 390; j.style.right = _larguraAba + 32; j.style.top = 16; j.style.bottom = 16; } j.RegisterCallback<ClickEvent>(e => e.StopPropagation()); _janela.Add(j);
            var h = Folga(Linha(j), 14, 9); h.style.backgroundColor = H("#3a4a80"); h.style.borderBottomWidth = 3; h.style.borderBottomColor = Tinta; h.style.flexShrink = 0; h.style.justifyContent = Justify.SpaceBetween; h.Add(Titulo("Configurações", 25, CremeClaro)); var x = Meio(Caixa(new VisualElement(), H("#d9485a"), 22)); x.style.width = x.style.height = 44; x.Add(Titulo("×", 27, Color.white)); Clica(x, Fecha); h.Add(x);
            var r = _rolaAjustes = new ScrollView(ScrollViewMode.Vertical); r.verticalScrollerVisibility = r.horizontalScrollerVisibility = ScrollerVisibility.Hidden; r.mouseWheelScrollSize = 220; r.style.flexGrow = 1; Folga(r.contentContainer, 12, 12); r.contentContainer.style.paddingRight = 4; j.Add(ComBarra(r)); var p = r.contentContainer;

            var c = Bloco(p, "i_bell", "Som e música"); Chave(c, "Som ligado", "(tecla M)", SomLigado != null && SomLigado(), () => AoSom?.Invoke()); if (VolumeDe != null) { Regula(c, "Volume geral", 0); Regula(c, "Música", 1); Regula(c, "Efeitos", 2); }

            c = Bloco(p, "i_wand", "Jogo"); Chave(c, "Mostrar ferramentas de teste", "", Opc.testes, () => { Opc.testes = !Opc.testes; AoOpcoes?.Invoke(); });
            if (Opc.testes) { var g = Fila(c); g.style.justifyContent = Justify.SpaceBetween; string[] T = { "m3", "+1 mil mana", "m6", "+1 mi mana", "m9", "+1 bi mana", "x10", "Mana ×10", "sh", "+100 Fragmentos", "rel", "Ganhar relíquia", "clk", "+500 toques", "cmt", "Chamar cometa", "mer", "Chamar mercador", "rain", "Chuva de mana", "due", "Chamar duelo", "noi", "Chamar a noite" }; for (int i = 0; i < T.Length; i += 2) { string id = T[i]; Largo(g, T[i + 1], H("#5a4a9a"), () => AoTestar?.Invoke(id)).style.width = Length.Percent(48.6f); } }

            c = Bloco(p, "i_bolt", "Desempenho"); var q = new VisualElement(); q.style.flexDirection = FlexDirection.Row; q.style.justifyContent = Justify.SpaceBetween; q.style.marginTop = 9; c.Add(q); string[] Q = { "Alta", "Média", "Leve" }, D = { "Tudo ligado, imagem mais nítida.", "Bordas um pouco menos lisas, jogo mais leve.", "Bordas simples, para aparelhos mais fracos." };
            for (int i = 0; i < 3; i++) { int k = i; bool on = Opc.qualidade == i; var b = Meio(Caixa(new VisualElement(), on ? H("#ffc93c") : H("#4a5a94"), 12)); b.style.width = Length.Percent(32); b.style.height = 42; b.Add(Titulo(Q[i], 17, on ? Tinta : CremeClaro)); Clica(b, () => { Opc.qualidade = k; AoOpcoes?.Invoke(); Ajustes(); }); q.Add(b); } var qd = Texto(D[Math.Max(0, Math.Min(2, Opc.qualidade))], 13, H("#b9c2e0")); qd.style.marginTop = 6; c.Add(qd);
            Chave(c, "Menos animações na tela", "(clarões e números que sobem)", Opc.calmo, () => { Opc.calmo = !Opc.calmo; AoOpcoes?.Invoke(); }); Chave(c, "Limitar a 30 quadros por segundo", "(gasta menos bateria)", Opc.trinta, () => { Opc.trinta = !Opc.trinta; AoOpcoes?.Invoke(); }); Chave(c, "Nitidez automática", "(baixa se o aparelho ficar lento)", Opc.automatica, () => { Opc.automatica = !Opc.automatica; AoOpcoes?.Invoke(); });

            c = Bloco(p, "i_bag", "Cópia de segurança"); _avisoCopia = Texto(Opc.copia > 0 ? "Última cópia: " + DateTimeOffset.FromUnixTimeSeconds(Opc.copia).LocalDateTime.ToString("dd/MM/yyyy HH:mm") : "Você ainda não fez nenhuma cópia.", 14, H("#b9c2e0")); _avisoCopia.style.marginTop = 5; c.Add(_avisoCopia);
            Largo(c, "Copiar o progresso", H("#4a5a94"), () => { AoCopiar?.Invoke(); Ajustes(); _avisoCopia.text = "Copiado! Cole o código num lugar seguro, como um e-mail para você."; _avisoCopia.style.color = Cheia; });
            Largo(c, "Restaurar o que copiei", H("#4a5a94"), () => { var guarda = _rolaAjustes.scrollOffset; var k = Janela("Restaurar a cópia?", "Copie antes o código guardado. O progresso de agora será trocado por ele."); Escolha(k, "Restaurar", Botao, () => { string erro = AoRestaurar != null ? AoRestaurar() : ""; if (erro == "") { Fecha(); return; } Ajustes(); _avisoCopia.text = erro; _avisoCopia.style.color = Pouca; _rolaPara = guarda; _rolaEm = 2; }); Escolha(k, "Voltar", Azul, Ajustes); });

            c = Bloco(p, "i_book", "Informações do jogo"); var s = Fila(c); s.style.justifyContent = Justify.SpaceBetween; s.style.marginTop = 5; Informacoes((nome, vale) =>
            {
                var z = Folga(Caixa(new VisualElement(), AzulFundo, 10), 9, 6); z.style.width = Length.Percent(vale.Length > 14 ? 100 : 48.8f); z.style.marginTop = 6; z.style.borderBottomWidth = 2; z.style.flexShrink = 0; z.Add(Texto(nome, 13, H("#b9c2e0"))); z.Add(Titulo(vale, 16, CremeClaro)); s.Add(z);
            });
            Largo(p, "Salvar e sair", H("#4a5a94"), () => AoSair?.Invoke()).style.marginTop = 0; Largo(p, "Apagar progresso", H("#d9485a"), () => { var k = Janela("Apagar tudo?", "Todo o progresso desta versão será apagado, até as runas."); Escolha(k, "Apagar e recomeçar", Rosa, () => { Fecha(); AoRecomecar?.Invoke(); }); Escolha(k, "Voltar", Azul, Ajustes); });
            var ve = Centro(Texto("Torre das Runas", 13, H("#b9c2e0"))); ve.style.marginTop = 10; p.Add(ve); _rolaPara = o; _rolaEm = o.y > 0 ? 2 : 0;
        }
        void Informacoes(Action<string, string> P)
        {
            var e = _e.E; string I(double n) { return Numeros.Inteiro(n); } string Mais(double n, string s) { return I(n) + (s == "" ? "" : " (" + s + ")"); } int fam = 0, tr = 0; foreach (int n in e.familiares) fam += n; for (int i = 0; i < 3; i++) tr += _e.Forja(i);
            P("Runas Ancestrais", Numeros.Fmt(e.runas) + " (+" + Numeros.Fmt(e.runas * _e.PorRuna) + "%)"); P("Despertares", I(e.despertares)); P("Mana nesta torre", Numeros.Fmt(e.manaTorre)); P("Mana de todas as eras", Numeros.Fmt(e.manaTotal)); P("Toques", I(e.toques)); P("Familiares", I(fam)); P("Melhor horda", I(e.recorde)); P("Inimigos derrotados", I(e.abates));
            P("Cometas pegos", I(e.cometas)); P("Chuvas de mana", I(e.chuvas)); P("Combos completos", Mais(e.grandes, e.maiorRitmo > 0 ? "maior sequência " + e.maiorRitmo : "")); P("Cargas do cajado", I(e.cargas)); P("Rajadas rúnicas", I(e.rajadas)); P("Erupções do cajado", I(e.erupcoes)); P("Centelhas raras", I(e.centelhas)); P("Transbordos", I(e.transbordos)); P("Fusões rúnicas", Mais(e.mesa.feitas, e.mesa.melhor > 0 ? "maior pedra nível " + e.mesa.melhor : ""));
            P("Melhorias do cajado", I(tr)); P("Duelos vencidos", Mais(e.duelos, e.duelosPerdidos > 0 ? Quantas(e.duelosPerdidos, "derrota", "derrotas") : "")); P("Contratos cumpridos", Mais(e.contrato.feitos, e.contrato.perdidos > 0 ? "falhou " + e.contrato.perdidos : "")); P("Golpes defendidos", I(e.golpes)); P("Peixes pescados", I(_e.Pescados)); P("Constelações", I(e.constelacoesFeitas)); P("Série de vitórias", I(e.serie)); P("Recorde de foco", e.focoMax + " min");
        }
    }
}
