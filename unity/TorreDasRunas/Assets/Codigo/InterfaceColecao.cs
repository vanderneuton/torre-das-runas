using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>Colecionáveis, bestiário, dificuldade da horda, Caminho do Arquimago, Bênção do Dia e os botões da compra automática.</summary>
    public partial class Interface
    {
        public Action<string> AoCaminho; public Action AoMudarTregua;

        // ---------- Colecionáveis ----------
        string AssinaDaColecao() { string s = ""; foreach (int l in _e.E.reliquias) s += "," + l; foreach (int l in _e.E.bestiario) s += "," + l; return s + AssinaDoAtlas() + "C" + _e.Conquistas + string.Join(",", _gruposAbertos); }
        static string Pct1(double v) { v *= 100; return (Math.Abs(v - Math.Round(v)) < 0.05 ? Math.Round(v).ToString() : v.ToString("0.0").Replace('.', ',')) + "%"; }
        VisualElement Carta(VisualElement pai, string icone, Color fundo, string cima, string nome, bool tem)
        {
            var c = Caixa(new VisualElement(), Cartao, 12); c.style.width = Length.Percent(48.5f); c.style.marginBottom = 10; c.style.overflow = Overflow.Hidden; c.style.flexShrink = 0; var r = new VisualElement(); r.style.height = 96; r.style.backgroundColor = tem ? Color.Lerp(fundo, Tinta, 0.3f) : H("#2a3350"); r.style.alignItems = Align.Center; r.style.justifyContent = Justify.Center; r.style.flexShrink = 0; var ic = Icone(icone, 86, 0); if (!tem) ic.style.opacity = 0.25f; r.Add(ic); c.Add(r);
            var t = new VisualElement(); t.style.paddingLeft = t.style.paddingRight = 8; t.style.paddingTop = 6; t.style.paddingBottom = 8; c.Add(t); if (cima != "") t.Add(Texto(cima, 13, H("#a9e8ff"))); t.Add(Titulo(nome, 16, Creme)); pai.Add(c); c.userData = t; return t;
        }
        VisualElement Grade() { var g = Fila(_lista.contentContainer); g.style.justifyContent = Justify.SpaceBetween; g.style.flexShrink = 0; return g; }
        void MontaColecao()
        {
            _e.E.reliquiaNova = false; Secao("i_ab_rel", "Relíquias"); if (!_e.HordasAbertas && _e.ReliquiasAchadas == 0) { var q = Quadro(_lista.contentContainer, "", H("#5a4420")); q.Add(Texto("Os inimigos das hordas guardam relíquias, e os chefes sempre deixam uma. As hordas abrem no Círculo Estelar 3.", 14, Creme)); }
            else { var tx = Texto("Chance de cair: " + Pct1(_e.ChanceDeReliquia) + " por inimigo. Os chefes sempre deixam uma. Elas ficam no Despertar.", 14, Creme); tx.style.marginBottom = 8; _lista.Add(tx); }
            var g = Grade(); for (int i = 0; i < _e.D.reliquias.Length; i++)
            {
                var r = _e.D.reliquias[i]; int l = _e.E.reliquias[i]; var t = Carta(g, "b_rel_" + r.id, H(r.cor), l > 0 ? "Nível " + l : "Ainda não achada", r.nome, l > 0); t.Add(Titulo("+" + Pct1(l > 0 ? _e.ValorDaReliquia(i) : r.cada), 20, l > 0 ? H("#8fe39a") : Apagado)); t.Add(Texto(r.texto, 13, H("#dfeaf4")));
            }
            MontaConquistas(); MontaAtlas(); MontaDiario();
            Secao("i_skull", "Bestiário"); var tb = Texto("Cada estrela dá +1% de dano da torre e de Fragmentos. Agora: +" + Pct(_e.MultBestiario - 1) + ".", 14, Creme); tb.style.marginBottom = 8; _lista.Add(tb); g = Grade();
            for (int i = 0; i < _e.D.inimigos.Length; i++)
            {
                var f = _e.D.inimigos[i]; int n = _e.E.bestiario[i], s = _e.Estrelas(i); var m = Economia.Metas(f); var t = Carta(g, "b_foe_" + f.id, H(f.cor), "", n > 0 ? f.nome : "Desconhecido", n > 0); var ls = Linha(t); ls.style.marginTop = 4; for (int k = 0; k < 4; k++) { var e = Icone("n_starf2c45a", 20, 0); e.style.marginRight = 2; if (k >= s) e.style.opacity = 0.2f; ls.Add(e); }
                t.Add(Texto(n > 0 ? s < 4 ? Numeros.Inteiro(n) + " de " + Numeros.Inteiro(m[s]) + " derrotados" : Numeros.Inteiro(n) + " derrotados" : "Ainda não derrotado", 13, H("#dfeaf4")));
            }
        }

        // ---------- conquistas em grupos que abrem com um toque ----------
        readonly System.Collections.Generic.List<int> _gruposAbertos = new System.Collections.Generic.List<int>();
        void MontaConquistas()
        {
            Secao("b_trofeu", "Conquistas"); var L = _e.D.conquistas; var tx = Texto("Cada uma dá +" + Pct1(_e.PorConquista) + " de produção para sempre. Você tem " + _e.Conquistas + " de " + L.Length + ": +" + Pct1(_e.PorConquista * _e.Conquistas) + ".", 14, Creme); tx.style.marginBottom = 8; _lista.Add(tx);
            for (int i = 0; i < _e.D.gruposDeConquistas.Length; i++)
            {
                int k = i; var g = _e.D.gruposDeConquistas[i]; int n = 0, t = g.conquistas.Length; foreach (var id in g.conquistas) if (_e.Ganhou(id)) n++; bool aberto = _gruposAbertos.Contains(i); var c = Caixa(new VisualElement(), Cartao, 12); c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; c.style.marginBottom = 9; if (n == t) c.style.borderLeftColor = c.style.borderRightColor = c.style.borderTopColor = c.style.borderBottomColor = Ouro; _lista.Add(c);
                var a = new VisualElement(); a.style.flexDirection = FlexDirection.Row; a.style.alignItems = Align.Center; a.style.paddingRight = 12; a.style.minHeight = 64; c.Add(a); var r = Meio(new VisualElement()); r.style.width = 64; r.style.height = 64; r.style.flexShrink = 0; r.style.backgroundColor = H(g.cor); r.style.borderRightWidth = 2; r.style.borderRightColor = Tinta; r.Add(Icone(g.icone, 50, 0)); a.Add(r); var m = new VisualElement(); m.style.flexGrow = 1; m.style.flexShrink = 1; m.style.flexBasis = 0; m.style.marginLeft = 10; a.Add(m); var l = Linha(m); l.style.justifyContent = Justify.SpaceBetween; l.style.marginBottom = 5; l.Add(Titulo(g.nome, 17, Creme)); l.Add(Titulo(n + " de " + t, 15, n == t ? Ouro : Claro)); Trilho(m, n == t ? Ouro : Cheia).style.width = Length.Percent(n * 100f / t);
                var s = new VisualElement(); s.style.width = 16; s.style.height = 12; s.style.marginLeft = 10; s.style.flexShrink = 0; s.generateVisualContent += q => { var p = q.painter2D; p.strokeColor = Creme; p.lineWidth = 3; p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round; float y0 = aberto ? 9 : 3, y1 = aberto ? 3 : 9; p.BeginPath(); p.MoveTo(new Vector2(2, y0)); p.LineTo(new Vector2(8, y1)); p.LineTo(new Vector2(14, y0)); p.Stroke(); }; a.Add(s); Clica(a, () => { if (!_gruposAbertos.Remove(k)) _gruposAbertos.Add(k); Atualiza(); }); if (!aberto) continue;
                foreach (var id in g.conquistas)
                {
                    var d = Array.Find(L, x => x.id == id); bool ok = _e.Ganhou(id); var e = Caixa(new VisualElement(), ok ? H("#24603f") : H("#1d2440"), 10); e.style.flexDirection = FlexDirection.Row; e.style.alignItems = Align.Center; e.style.marginLeft = e.style.marginRight = 8; e.style.marginTop = 7; Folga(e, 8, 6); c.Add(e); var ic = Icone("b_trofeu", 32, 0); if (!ok) ic.style.opacity = 0.25f; e.Add(ic); var z = new VisualElement(); z.style.flexGrow = 1; z.style.flexShrink = 1; z.style.flexBasis = 0; z.style.marginLeft = 9; e.Add(z); z.Add(Titulo(d.nome, 15, Creme)); z.Add(Texto(d.texto, 13, Claro));
                    if (!ok && d.meta.n > 1) { var f = Texto("", 13, Ouro); z.Add(f); _vivos.Add(() => f.text = Numeros.Fmt(Math.Min(d.meta.n, Math.Floor(_e.ContaDe(d.meta)))) + " de " + Numeros.Fmt(d.meta.n)); }
                }
                var fim = new VisualElement(); fim.style.height = 9; c.Add(fim);
            }
        }

        // ---------- dificuldade da horda ----------
        string[] LadosDoPacto(string id, int l)
        {
            switch (id) { case "carne": return new[] { "Vida deles +" + Pct(0.4 * l), "Fragmentos +" + Pct(0.35 * l) }; case "furia": return new[] { "Dano deles +" + Pct(0.35 * l), "Fragmentos +" + Pct(0.3 * l) }; case "multidao": return new[] { "Inimigos +" + 2 * l, "Achar relíquia +" + Pct1(0.005 * l) }; default: return new[] { "Vida do chefe +" + Pct(0.6 * l), "Relíquia lendária " + Pct(0.08 + 0.04 * l) }; }
        }
        void MontaDificuldade()
        {
            Secao("i_skull", "Dificuldade da Horda"); var tx = Texto("Deixe a horda mais difícil para ganhar mais. Dá para diminuir quando quiser, e voltar a um nível já pago é de graça.", 14, Creme); tx.style.marginBottom = 8; _lista.Add(tx);
            for (int i = 0; i < _e.D.pactos.Length; i++)
            {
                int k = i, l = _e.E.pactos[i]; var p = _e.D.pactos[i]; var c = CartaoDe(p.icone, Color.Lerp(H(p.cor), Tinta, 0.35f), out var corpo); _lista.Add(c); var a = Linha(corpo); a.style.justifyContent = Justify.SpaceBetween; var n = Titulo(p.nome, 16, Creme); n.style.flexShrink = 1; a.Add(n); var ni = Texto("nível " + l + " de " + p.max, 13, H("#a9e8ff")); ni.style.flexShrink = 0; ni.style.marginLeft = 8; a.Add(ni);
                corpo.Add(Texto(p.texto, 14, H("#dfeaf4"))); var v = LadosDoPacto(p.id, l > 0 ? l : 1); var r = Texto(v[0], 14, Rosa); r.style.marginTop = 3; corpo.Add(r); var b = Texto(v[1], 14, Cheia); b.style.marginBottom = 6; corpo.Add(b); if (l == 0) r.style.opacity = b.style.opacity = 0.6f; var bs = Linha(corpo); bs.style.justifyContent = Justify.FlexEnd;
                if (l > 0) { var me = Caixa(new VisualElement(), Azul, 12); me.style.height = 38; me.style.paddingLeft = me.style.paddingRight = 10; me.style.marginRight = 6; me.style.justifyContent = Justify.Center; me.Add(Titulo("Diminuir", 15, Creme)); Clica(me, () => { if (!B.Ativa && _e.DiminuirPacto(k)) Atualiza(); }); bs.Add(me); _vivos.Add(() => me.style.opacity = B.Ativa ? 0.45f : 1); }
                if (l < p.max) Compra(bs, "i_shard", () => _e.PactoGratis(k) ? "Aumentar grátis" : "Aumentar " + Numeros.Fmt(_e.CustoPacto(k)), () => !B.Ativa && _e.E.fragmentos >= _e.CustoPacto(k), () => { if (!B.Ativa && _e.AumentarPacto(k)) Atualiza(); });
            }
        }
        void MontaTregua()
        {
            if (_e.Nivel("tregua") < 1) return; var q = Quadro(_lista.contentContainer, "Trégua da Lua", H("#2d2f66")); var tx = Texto(_e.Tregua ? "As noites estão calmas. A horda só vem quando você chamar." : "As hordas vêm toda noite. Ligue a trégua para só lutar quando quiser.", 14, Creme); tx.style.marginTop = 4; q.Add(tx); Escolha(q, _e.Tregua ? "Trégua ligada" : "Trégua desligada", _e.Tregua ? Ouro : Azul, () => { AoMudarTregua?.Invoke(); Atualiza(); });
        }

        // ---------- Caminho do Arquimago ----------
        void MontaCaminho()
        {
            if (!_e.CaminhoAparece) return; var q = Quadro(_lista.contentContainer, "Caminho do Arquimago", H("#3a2766")); if (!_e.CaminhoAberto) { var f = Texto("No Círculo Estelar 10 você escolhe entre a luz da Aurora e a sombra do Eclipse. Cada caminho tem melhorias só dele.", 14, Creme); f.style.marginTop = 4; q.Add(f); return; }
            var tx = Texto(_e.E.caminho == "" ? "Escolha um. Cada caminho tem melhorias só dele e vale até o próximo Despertar." : "Vale até o próximo Despertar.", 14, Creme); tx.style.marginTop = 4; tx.style.marginBottom = 8; q.Add(tx);
            DadoCaminho outro = null; foreach (var c in _e.D.caminhos)
            {
                var d = c; bool on = _e.E.caminho == c.id; if (_e.E.caminho != "" && !on) { outro = c; continue; } var x = Caixa(new VisualElement(), Color.Lerp(H(c.cor), Tinta, on ? 0.55f : 0.78f), 12); x.style.flexDirection = FlexDirection.Row; x.style.paddingLeft = x.style.paddingRight = 8; x.style.paddingTop = x.style.paddingBottom = 8; x.style.marginBottom = 8; if (on) x.style.borderLeftColor = x.style.borderRightColor = x.style.borderTopColor = x.style.borderBottomColor = H(c.cor); q.Add(x); x.Add(Icone("b_caminho_" + c.id, 92, 0));
                var t = new VisualElement(); t.style.marginLeft = 10; t.style.flexGrow = 1; t.style.flexShrink = 1; t.style.flexBasis = 0; x.Add(t); t.Add(Titulo(c.nome, 19, H(c.cor))); foreach (var g in c.ganha) { var l = Linha(t); l.style.marginTop = 2; l.Add(Icone(g.icone, 20, 0)); var gt = Texto(g.texto, 14, Creme); gt.style.marginLeft = 5; l.Add(gt); }
                if (on) { var s = Titulo("Seu caminho", 16, Ouro); s.style.marginTop = 6; t.Add(s); } else Escolha(t, c.botao, Botao, () => ConfirmaCaminho(d));
            }
            if (outro != null) Compra(q, "i_r1", () => "Trocar para " + (outro.id == "luz" ? "a Aurora" : "o Eclipse") + " por " + Numeros.Fmt(_e.CustoDaTroca), () => _e.RunasLivres >= _e.CustoDaTroca && !B.Ativa, () => { if (_e.RunasLivres >= _e.CustoDaTroca) ConfirmaCaminho(outro); });
        }
        void ConfirmaCaminho(DadoCaminho c)
        {
            if (B != null && B.Ativa) { var w = Janela("Espere a horda acabar", "O caminho não muda durante a batalha."); Escolha(w, "Entendi", Botao, Fecha); return; } var j = Janela(c.botao + "?", c.texto + (_e.E.caminho == "" ? "" : "\nTrocar custa " + Runas(_e.CustoDaTroca) + ". As melhorias do outro caminho ficam guardadas, sem efeito.")); Escolha(j, c.botao, Botao, () => { Fecha(); AoCaminho?.Invoke(c.id); }); Escolha(j, "Ainda não", Azul, Fecha);
        }

        // ---------- Bênção do Dia ----------
        static readonly string[] Semana = { "Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado" };
        void VeBencao()
        {
            var j = Janela("Bênção do Dia", "Cada dia da semana tem um presente."); for (int i = 0; i < 7; i++)
            {
                var b = _e.D.bencaos[i]; bool hoje = i == _e.DiaDaSemana; var l = Caixa(new VisualElement(), hoje ? Ouro : Cartao, 10); l.style.marginTop = 6; l.style.paddingLeft = l.style.paddingRight = 10; l.style.paddingTop = l.style.paddingBottom = 4; l.Add(Titulo((hoje ? "Hoje: " : Semana[i] + ": ") + b.nome, 15, hoje ? Tinta : Creme)); l.Add(Texto(b.texto, 13, hoje ? Tinta : H("#dfeaf4"))); j.Add(l);
            }
            Escolha(j, "Continuar", Botao, Fecha);
        }
        VisualElement _pontoRel;
        void BotaoAuto(string s, bool on, Action a) { var b = Pilula(_qtds, s, on ? Ouro : Azul, on ? Tinta : Creme, a); b.style.marginTop = 0; b.style.height = 36; b.style.marginRight = _aba == 0 ? 10 : 0; }
    }
}
