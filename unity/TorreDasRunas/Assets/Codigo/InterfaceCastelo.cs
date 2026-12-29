using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // Aba Melhorias: Poderes, Expansão do Castelo, Forja do Cajado e Fusão de Runas
    public partial class Interface
    {
        public Action AoExpandir; public Action<int> AoForjar, AoFundir;
        static readonly string[] SalaNome = { "Poderes", "Castelo", "Cajado", "Fusão" }, SalaIcone = { "i_ab_upg", "b_cast_torre", "n_wandffd36a", "i_r4" }; static readonly Color[] SalaCor = { H("#8a5a24"), H("#3f6f8f"), H("#7a4a1e"), H("#5b3a94") };
        VisualElement _salas, _pontoMel, _pontoFus; int _sala, _trilha, _pedra = -1, _recebeu = -1; bool _pedraNova;
        static VisualElement Meio(VisualElement e) { e.style.alignItems = Align.Center; e.style.justifyContent = Justify.Center; return e; }
        static VisualElement Folga(VisualElement e, float x, float y) { e.style.paddingLeft = e.style.paddingRight = x; e.style.paddingTop = e.style.paddingBottom = y; return e; }
        Label Centro(Label l) { l.style.unityTextAlign = TextAnchor.MiddleCenter; return l; }
        VisualElement Imagem(string nome, float w, float h) { var i = Icone(nome, w, 0); i.style.height = h; return i; }

        // ---------- as quatro salas, fixas no alto da aba ----------
        void Salas()
        {
            if (_salas == null) { _salas = new VisualElement(); _salas.style.flexDirection = FlexDirection.Row; _salas.style.flexShrink = 0; _salas.style.paddingLeft = _salas.style.paddingRight = 9; _salas.style.paddingTop = 10; _livro.Insert(_livro.IndexOf(_qtds), _salas); }
            _salas.Clear(); Ve(_salas, _aba == 1 || _aba == 7 || _aba == 8); _pontoRei = null; if (_aba == 7) SalasDasAtividades(); if (_aba == 8) for (int i = 0; i < 3; i++) { int k = i; bool on = i == _guarda; var b = Meio(Caixa(new VisualElement(), on ? Ouro : H("#8a3a62"), 11)); b.style.flexGrow = 1; b.style.flexBasis = 0; b.style.marginLeft = b.style.marginRight = 3; b.style.height = 42; b.Add(Titulo(RoupaNome[i], 16, on ? Tinta : Creme)); Clica(b, () => GuardaRoupa(k)); _salas.Add(b); }
            if (_aba != 1) return;
            for (int i = 0; i < 4; i++)
            {
                int k = i; bool on = i == _sala; var b = Meio(Caixa(new VisualElement(), on ? Ouro : Azul, 11)); b.style.flexGrow = 1; b.style.flexBasis = 0; b.style.marginLeft = b.style.marginRight = 3; b.style.paddingTop = 4; b.style.paddingBottom = 3; b.Add(Icone(SalaIcone[i], 32, 0)); b.Add(Titulo(SalaNome[i], 14, on ? Tinta : Creme)); if (i == 3) _pontoFus = Ponto(b); Clica(b, () => Sala(k)); _salas.Add(b);
            }
        }
        void Sala(int n) { _sala = n; _pedra = -1; _assina = ""; _lista.scrollOffset = Vector2.zero; Quantias(); Atualiza(); }
        bool NaMesa { get { return _aba == 1 && _sala == 3; } }
        void PontosDaMelhoria() { if (NaMesa) _pedraNova = false; if (_pontoMel != null) Ve(_pontoMel, _pedraNova && _aba != 1); if (_pontoFus != null) Ve(_pontoFus, _pedraNova && !NaMesa); }
        /// <summary>Uma pedra rúnica caiu neste espaço da mesa.</summary>
        public void CaiuPedra(int q) { _pedraNova = true; _recebeu = q; }
        string AssinaDaSala() { string s = "/" + _sala; if (_sala == 1) return s + _e.Castelo; if (_sala == 2) { s += _trilha; for (int i = 0; i < 3; i++) s += "," + _e.Forja(i) + _e.Desenho(i); return s; } if (_sala == 3) { s += _pedra + "r" + _recebeu; foreach (int p in _e.Pedras) s += "," + p; } return s; }
        void MontaSala() { if (_sala == 1) MontaCastelo(); else if (_sala == 2) MontaCajado(); else if (_sala == 3) MontaFusao(); else MontaMelhorias(); }

        // ---------- Expansão do Castelo ----------
        string NomeDoLugar(string id) { switch (id) { case "torre": return "Torre"; case "patio": return "Pátio"; case "jardim": return "Jardim"; case "poco": return "Poço"; case "lago": return "Lago"; default: return _e.D.familiares[_e.Indice(id)].nome; } }
        static string IconeDoLugar(string id) { return id == "torre" || id == "patio" || id == "jardim" || id == "poco" || id == "lago" ? "b_cast_" + id : "fam_" + id; }
        void MontaCastelo()
        {
            int n = _e.Castelo; bool fim = n >= _e.CasteloMax; var c = Caixa(new VisualElement(), SalaCor[1], 14); c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; c.style.marginBottom = 10; _lista.Add(c); var foto = Meio(new VisualElement()); foto.style.backgroundColor = H("#7ec3e8"); foto.style.borderBottomWidth = 2; foto.style.borderBottomColor = Tinta; foto.Add(Imagem("b_cast_" + n, 300, 225)); c.Add(foto);
            var q = Folga(new VisualElement(), 14, 12); c.Add(q); q.Add(Centro(Titulo(_e.Expansao(n).nome, 22, Creme))); var passos = Linha(q); passos.style.justifyContent = Justify.Center; passos.style.marginTop = 8; passos.style.marginBottom = 10;
            for (int i = 1; i <= _e.CasteloMax; i++) { if (i > 1) { var r = new VisualElement(); r.style.width = 20; r.style.height = 5; r.style.backgroundColor = i <= n ? Ouro : Tinta; passos.Add(r); } var p = Meio(Caixa(new VisualElement(), i <= n ? Ouro : H("#2a3350"), 17)); p.style.width = p.style.height = 34; p.Add(Titulo(i.ToString(), 16, i <= n ? Tinta : Claro)); passos.Add(p); }
            if (fim) q.Add(Centro(Titulo("Castelo completo", 18, Ouro)));
            else
            {
                Compra(q, "i_mana", () => B != null && B.Ativa ? "Termine a horda primeiro" : "Expandir o castelo " + Numeros.Fmt(_e.CustoDoCastelo), () => _e.PodeExpandir && (B == null || !B.Ativa), () => AoExpandir?.Invoke());
                var t = Titulo("Você vai ganhar", 17, Ouro); t.style.marginTop = 4; t.style.marginBottom = 8; _lista.Add(t); Lugares(_e.Expansao(n + 1).itens, true);
            }
            var a = Titulo("No castelo", 17, Ouro); a.style.marginTop = 6; a.style.marginBottom = 8; _lista.Add(a); for (int i = 1; i <= n; i++) Lugares(_e.Expansao(i).itens, false); var d = Texto("No Despertar o castelo volta ao Pátio de Pedra.", 14, Claro); d.style.marginTop = 4; _lista.Add(d);
        }
        void Lugares(string[] ids, bool novo) { var g = Fila(_lista.contentContainer); g.style.flexShrink = 0; foreach (string id in ids) { var x = Meio(Folga(Caixa(new VisualElement(), novo ? H("#3a2766") : Cartao, 12), 4, 6)); x.style.width = Length.Percent(31.3f); x.style.marginLeft = x.style.marginRight = Length.Percent(1); x.style.marginBottom = 8; x.Add(Icone(IconeDoLugar(id), 58, 0)); var l = Centro(Texto(NomeDoLugar(id), 13, Creme)); l.style.marginTop = 3; x.Add(l); g.Add(x); } }

        // ---------- Forja do Cajado ----------
        string Vale(int t, int nivel) { var d = _e.D.forja[t]; return d.porcento ? "+" + Pct(_e.ValeForja(t, nivel) - 1) : "×" + _e.ValeForja(t, nivel).ToString("0.##").Replace('.', ','); }
        static void Clarao(VisualElement e, Color cor) { e.generateVisualContent += m => { var p = m.painter2D; for (int i = 0; i < 9; i++) { p.fillColor = new Color(cor.r, cor.g, cor.b, 0.07f + 0.012f * i); p.BeginPath(); p.Arc(new Vector2(61, 72), 64 - 6 * i, 0, 360); p.Fill(); } }; }
        void MontaCajado()
        {
            var F = _e.D.forja; int t = _trilha, l = _e.Forja(t); var d = F[t]; var c = Caixa(new VisualElement(), H("#33203f"), 14); c.style.flexDirection = FlexDirection.Row; c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; c.style.marginBottom = 10; _lista.Add(c);
            var foto = Meio(new VisualElement()); foto.style.overflow = Overflow.Hidden; foto.style.width = 124; foto.style.height = 268; foto.style.flexShrink = 0; foto.style.backgroundColor = H("#1c1430"); foto.style.borderRightWidth = 2; foto.style.borderRightColor = Tinta; if (_e.Desenho(1) > 0) Clarao(foto, H(F[1].cores[_e.Desenho(1)])); foto.Add(Imagem("b_cajado_" + _e.Desenho(0) + "_" + _e.Desenho(2), 100, 250)); c.Add(foto);
            var tr = Folga(new VisualElement(), 10, 8); tr.style.flexGrow = 1; tr.style.flexShrink = 1; tr.style.flexBasis = 0; tr.style.justifyContent = Justify.SpaceBetween; c.Add(tr);
            for (int i = 0; i < 3; i++)
            {
                int k = i, n = _e.Forja(i); bool on = i == t; var b = Folga(Caixa(new VisualElement(), on ? Ouro : Cartao, 11), 10, 6); var a = Linha(b); a.style.justifyContent = Justify.SpaceBetween; a.Add(Titulo(F[i].nome, 17, on ? Tinta : Creme)); a.Add(Titulo(n + "/" + Economia.ForjaMax, 16, on ? Tinta : Ouro)); b.Add(Texto(F[i].efeito + " " + Vale(i, n), 14, on ? Tinta : Claro));
                var g = Linha(b); g.style.marginTop = 4; for (int j = 1; j <= Economia.ForjaMax; j++) { var x = Caixa(new VisualElement(), j <= n ? H(F[i].cores[j]) : Tinta, 4); x.style.flexGrow = 1; x.style.height = 11; x.style.marginRight = 3; x.style.borderBottomWidth = 2; g.Add(x); } Clica(b, () => { _trilha = k; Atualiza(); }); tr.Add(b);
            }
            var o = Folga(Caixa(new VisualElement(), Cartao, 14), 12, 10); o.style.flexShrink = 0; o.style.marginBottom = 10; _lista.Add(o); o.Add(Titulo(d.nomes[l], 19, Creme)); var tx = Texto(d.texto, 14, Claro); tx.style.marginTop = 2; tx.style.marginBottom = 8; o.Add(tx);
            if (l >= Economia.ForjaMax) o.Add(Titulo("Completo: " + d.efeito + " " + Vale(t, l), 17, Ouro));
            else
            {
                o.Add(Texto("Próximo: " + d.nomes[l + 1], 15, Ouro)); var e = Linha(o); e.style.marginTop = 4; e.style.marginBottom = 8; e.Add(Texto(d.efeito, 15, Creme)); var de = Titulo(Vale(t, l), 18, Creme); de.style.marginLeft = 10; e.Add(de); e.Add(Seta()); e.Add(Titulo(Vale(t, l + 1), 20, Cheia));
                Compra(o, "i_mana", () => d.verbo + " " + Numeros.Fmt(_e.CustoDaForja(t)), () => _e.E.mana >= _e.CustoDaForja(t), () => AoForjar?.Invoke(t));
            }
            _lista.Add(Titulo("Desenho", 17, Ouro)); var s = Texto("Escolha como o cajado aparece. O bônus continua o mesmo.", 14, Claro); s.style.marginTop = 2; s.style.marginBottom = 8; _lista.Add(s); var gr = Fila(_lista.contentContainer); gr.style.flexShrink = 0;
            for (int i = 0; i <= Economia.ForjaMax; i++)
            {
                int k = i; bool tem = i <= l, usa = i == _e.Desenho(t); var x = Meio(Folga(Caixa(new VisualElement(), usa ? Ouro : tem ? Cartao : H("#2a3350"), 12), 4, 6)); x.style.width = Length.Percent(23); x.style.marginLeft = x.style.marginRight = Length.Percent(1); x.style.marginBottom = 8; x.style.justifyContent = Justify.FlexStart; if (!tem) x.style.opacity = 0.6f;
                if (t == 1) { var bola = Caixa(new VisualElement(), H(d.cores[i]), 22); bola.style.width = bola.style.height = 44; bola.style.marginTop = bola.style.marginBottom = 13; x.Add(bola); } else { var jan = new VisualElement(); jan.style.width = 60; jan.style.height = 70; jan.style.overflow = Overflow.Hidden; jan.Add(Imagem(t == 0 ? "b_cajado_" + i + "_0" : "b_cajado_" + _e.Desenho(0) + "_" + i, 60, 150)); if (t == 2) jan[0].style.marginTop = -52; x.Add(jan); }
                var nm = Centro(Texto(tem ? d.nomes[i] : "Nível " + i, 12, usa ? Tinta : Creme)); nm.style.marginTop = 3; x.Add(nm); if (tem) Clica(x, () => { if (_e.EscolheDesenho(t, k)) Atualiza(); }); gr.Add(x);
            }
        }
        VisualElement Seta() { var s = Ignora(new VisualElement()); s.style.width = 26; s.style.height = 18; s.style.marginLeft = s.style.marginRight = 6; s.generateVisualContent += m => { var p = m.painter2D; const float w = 26, y = 9; p.strokeColor = Creme; p.lineWidth = 3; p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round; p.BeginPath(); p.MoveTo(new Vector2(3, y)); p.LineTo(new Vector2(w - 4, y)); p.MoveTo(new Vector2(w - 11, y - 6)); p.LineTo(new Vector2(w - 4, y)); p.LineTo(new Vector2(w - 11, y + 6)); p.Stroke(); }; return s; }

        // ---------- Fusão de Runas ----------
        void MontaFusao()
        {
            var F = _e.D.fusao; var g = _e.Pedras; var c = Folga(Caixa(new VisualElement(), H("#33225c"), 14), 10, 10); c.style.flexShrink = 0; c.style.marginBottom = 10; _lista.Add(c); c.Add(Centro(Titulo("+" + Pct1(_e.SomaDaMesa) + " de produção", 22, Ouro))); var ex = Centro(Texto("Os toques trazem pedras. Junte duas iguais para fazer uma mais forte.", 14, Creme)); ex.style.marginTop = 4; ex.style.marginBottom = 8; c.Add(ex);
            var gr = Fila(c); for (int i = 0; i < g.Length; i++)
            {
                int k = i, l = g[i]; bool sel = i == _pedra, par = _pedra >= 0 && !sel && l > 0 && l == g[_pedra] && l < Economia.PedraMax; var x = Meio(Caixa(new VisualElement(), l > 0 ? H("#4a3585") : H("#21163f"), 12)); x.style.width = Length.Percent(23); x.style.height = 74; x.style.marginLeft = x.style.marginRight = Length.Percent(1); x.style.marginBottom = 7; var borda = sel ? Ouro : par ? Cheia : i == _recebeu ? Creme : Tinta; x.style.borderLeftColor = x.style.borderRightColor = x.style.borderTopColor = x.style.borderBottomColor = borda; if (sel || par) x.style.borderLeftWidth = x.style.borderRightWidth = x.style.borderTopWidth = 3;
                if (l > 0) { x.Add(Icone(F.icones[l], 44, 0)); x.Add(Titulo("+" + Pct1(F.vale[l]), 14, H(F.cores[l]))); } Clica(x, () => TocaPedra(k)); gr.Add(x);
            }
            var li = Linha(c); li.style.justifyContent = Justify.SpaceBetween; li.style.marginTop = 4; li.style.marginBottom = 5; var a = Titulo("", 15, Creme); li.Add(a); var b = Texto("", 14, Claro); li.Add(b); var cheia = Trilho(c, Lilas);
            _vivos.Add(() => { bool m = _e.MesaCheia; int falta = _e.ToquesDaPedra - _e.E.mesa.conta; a.text = m ? "Mesa cheia" : falta == 1 ? "Falta 1 toque" : "Faltam " + falta + " toques"; b.text = m ? "funda pedras para abrir espaço" : "para a próxima pedra"; cheia.style.width = Length.Percent(m ? 100 : 100f * _e.E.mesa.conta / _e.ToquesDaPedra); });
            int p = _e.ParDaMesa; if (p > 0) { var f = Meio(Caixa(new VisualElement(), Botao, 12)); f.style.flexDirection = FlexDirection.Row; f.style.minHeight = 46; f.style.marginTop = 10; f.Add(Titulo("Fundir tudo", 18, Tinta)); f.Add(Icone(F.icones[p], 30, 5)); f.Add(Icone(F.icones[p], 30, 0)); var s = Texto("vira", 14, Tinta); s.style.marginLeft = 6; f.Add(s); f.Add(Icone(F.icones[p + 1], 34, 5)); Clica(f, FundeTudo); c.Add(f); }
            var t = Titulo("O que cada pedra vale", 17, Ouro); t.style.marginBottom = 8; _lista.Add(t); var es = Fila(_lista.contentContainer); es.style.flexShrink = 0; for (int l = 1; l <= Economia.PedraMax; l++) { bool ja = l <= Math.Max(1, _e.E.mesa.melhor); var x = Meio(Folga(Caixa(new VisualElement(), Cartao, 12), 2, 6)); x.style.width = Length.Percent(23); x.style.marginLeft = x.style.marginRight = Length.Percent(1); x.style.marginBottom = 8; if (!ja) x.style.opacity = 0.55f; x.Add(Icone(F.icones[l], 40, 0)); x.Add(Titulo("+" + Pct1(F.vale[l]), 14, H(F.cores[l]))); es.Add(x); }
            _lista.Add(Texto("A mesa continua depois do Despertar.", 14, Claro));
        }
        void TocaPedra(int k)
        {
            var g = _e.Pedras; _recebeu = -1; if (_pedra >= g.Length || (_pedra >= 0 && g[_pedra] == 0)) _pedra = -1; if (_pedra == k) _pedra = -1; else if (_pedra < 0) { if (g[k] > 0) _pedra = k; }
            else if (_e.Fundir(_pedra, k)) { _pedra = -1; _recebeu = k; AoFundir?.Invoke(k); } else if (_e.Muda(_pedra, k)) _pedra = -1; else _pedra = k; Atualiza();
        }
        void FundeTudo() { if (_e.FundirTudo() == 0) return; _pedra = -1; int m = 0; var g = _e.Pedras; for (int i = 1; i < g.Length; i++) if (g[i] > g[m]) m = i; _recebeu = m; AoFundir?.Invoke(m); Atualiza(); }
    }
}
