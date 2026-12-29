using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // Despertar: Desafios do Despertar e Céu do Arquimago
    public partial class Interface
    {
        public Action<string> AoEscolherDesafio, AoLigarPremio; public Action AoDesistir, AoAcenderEstrela; VisualElement _etiqueta, _tituloDes; Label _etiquetaT; bool _premiosDoCeu; int _rolaDes;
        static readonly Color NoiteCeu = H("#22318c");
        string AssinaDoDespertar() { var d = _e.E.desafio; return "D" + _e.DesafiosAbertos + d.agora + "/" + d.proximo + "/" + string.Join(",", d.vencidos) + "/" + string.Join(",", d.desligados) + (_e.Marco >= 7) + _e.CeuAberto + _e.E.estrelas + _premiosDoCeu + _e.E.recorde; }
        VisualElement Medida(VisualElement p, string nome, Func<string> texto, Func<double> parte, Color cor)
        {
            var l = Linha(p); l.style.justifyContent = Justify.SpaceBetween; l.style.marginTop = 8; l.style.marginBottom = 4; l.Add(Texto(nome, 14, Claro)); var t = Titulo("", 15, Creme); l.Add(t); var c = Trilho(p, cor); _vivos.Add(() => { t.text = texto(); c.style.width = Length.Percent(Mathf.Clamp01((float)parte()) * 100); }); return l;
        }
        void Premiado(VisualElement p, string nome, string texto, bool meu)
        {
            var l = Caixa(new VisualElement(), meu ? H("#24603f") : H("#1d2440"), 11); l.style.flexDirection = FlexDirection.Row; l.style.alignItems = Align.Center; l.style.marginTop = 8; l.style.paddingLeft = 6; l.style.paddingRight = 9; l.style.paddingTop = l.style.paddingBottom = 6; p.Add(l); l.Add(Icone("i_gift", 34, 0));
            var t = new VisualElement(); t.style.flexShrink = 1; t.style.flexGrow = 1; t.style.flexBasis = 0; t.style.marginLeft = 8; l.Add(t); t.Add(Titulo(nome, 15, Creme)); t.Add(Texto(char.ToUpperInvariant(texto[0]) + texto.Substring(1) + ".", 13, Claro));
        }
        void CabecaDe(string nome, string conta) { var l = Linha(_lista.contentContainer); l.style.justifyContent = Justify.SpaceBetween; l.style.marginTop = 16; l.style.marginBottom = 9; l.style.flexShrink = 0; l.Add(Titulo(nome, 20, Ouro)); if (conta != "") l.Add(Titulo(conta, 16, Creme)); }

        void Desafios()
        {
            var d = _e.E.desafio; int n = d.vencidos.Count, tudo = _e.D.desafios.Length; bool ab = _e.DesafiosAbertos; CabecaDe("Desafios do Despertar", n + " de " + tudo); _tituloDes = _lista.contentContainer[_lista.contentContainer.childCount - 1];
            var ex = Texto(ab ? "Escolha um: a regra dele vale na próxima torre, e o prêmio fica para sempre." : "Abrem no " + Economia.DesafiosAbrem + "º Despertar.", 14, Creme); ex.style.marginBottom = 9; _lista.Add(ex);
            foreach (var D in _e.D.desafios)
            {
                var q = D; bool w = _e.Venceu(D.id), on = d.agora == D.id, nx = d.proximo == D.id; int m = _e.AlvoDe(D); var c = CartaoDe("b_aw_" + D.id, H(D.cor), out var p); _lista.Add(c); if (on || nx) c.style.borderLeftColor = c.style.borderRightColor = c.style.borderTopColor = c.style.borderBottomColor = Ouro; if (!ab) c.style.opacity = 0.75f;
                var l = Linha(p); l.style.justifyContent = Justify.SpaceBetween; l.style.marginBottom = 3; var t = Titulo(D.nome, 17, Creme); t.style.flexShrink = 1; l.Add(t); var e = Folga(Meio(Caixa(new VisualElement(), w ? H("#7fd06a") : Ouro, 8)), 8, 1); e.style.flexShrink = 0; e.style.marginLeft = 6; e.Add(Titulo(w ? "Vencido" : "Horda " + m, 13, Tinta)); l.Add(e);
                if (!w) p.Add(Texto(D.regra + (on ? "" : " Vença até a horda " + m + "."), 14, Claro)); if (on) Medida(p, "Hordas vencidas", () => _e.FeitoNoDesafio + " de " + m, () => _e.FeitoNoDesafio / (double)m, Ouro); Premiado(p, D.premio, D.texto, w);
                VisualElement b = null; if (w) { if (D.auto) { bool lig = _e.PremioLigado(D.id); b = Botao2(p, () => lig ? "Ligado" : "Desligado", () => lig, Botao, () => AoLigarPremio?.Invoke(q.id)); } } else if (on) b = Botao2(p, () => "Desistir", () => true, H("#a9b8cc"), Desistencia); else b = Botao2(p, () => nx ? "Escolhido" : "Escolher", () => ab, nx ? Ouro : Botao, () => AoEscolherDesafio?.Invoke(q.id)); if (b != null) b.style.marginTop = 8;
            }
            var f = CartaoDe("b_trofeu", H("#b8862a"), out var pf); _lista.Add(f); pf.style.justifyContent = Justify.Center; pf.Add(Titulo(n == tudo ? "Você venceu os seis!" : "Vença os seis", 17, Creme)); pf.Add(Texto("Manto das Provações e Raposa das Provações.", 14, Claro)); var bo = Linha(pf); bo.style.marginTop = 7; foreach (var D in _e.D.desafios) { var x = Caixa(new VisualElement(), _e.Venceu(D.id) ? Ouro : Tinta, 9); x.style.width = x.style.height = 18; x.style.marginRight = 6; bo.Add(x); }
        }
        void Desistencia() { var j = Janela("Desistir do desafio?", "A torre continua sem a regra dele, e o prêmio fica para outra vez."); Escolha(j, "Desistir", Rosa, () => { Fecha(); AoDesistir?.Invoke(); }); Escolha(j, "Continuar tentando", Azul, Fecha); }

        // ---------- Céu do Arquimago ----------
        static void Estrela5(Painter2D p, Vector2 m, float R) { p.BeginPath(); for (int j = 0; j < 10; j++) { float a = j * Mathf.PI / 5, r = j % 2 == 1 ? R * 0.48f : R; var q = m + new Vector2(Mathf.Sin(a) * r, -Mathf.Cos(a) * r); if (j == 0) p.MoveTo(q); else p.LineTo(q); } p.ClosePath(); }
        static readonly float[] Pontinhos = { -32, 12, -18, 44, -36, 70, 128, 14, 112, 44, 134, 66, 4, 8, 104, 4 };
        void DesenhaCeu(MeshGenerationContext mgc)
        {
            var p = mgc.painter2D; var r = mgc.visualElement.contentRect; float k = r.height / 108; var o = new Vector2(r.width / 2 - 50 * k, 3 * k); Vector2 P(double x, double y) { return o + new Vector2((float)x, (float)y) * k; } var L = _e.D.estrelas; int n = _e.CeuAberto ? _e.E.estrelas : -1;
            p.fillColor = H("#2d40a8"); p.BeginPath(); p.Arc(P(50, 48), 62 * k, 0, 360); p.Fill(); p.fillColor = H("#3850c4"); p.BeginPath(); p.Arc(P(50, 48), 42 * k, 0, 360); p.Fill();
            p.fillColor = H("#a8bcff"); for (int i = 0; i < Pontinhos.Length; i += 2) { var c = P(Pontinhos[i], Pontinhos[i + 1]); float g = (2.4f + i / 2 % 3) * k, f = k; p.BeginPath(); p.MoveTo(c + new Vector2(0, -g)); p.LineTo(c + new Vector2(f, -f)); p.LineTo(c + new Vector2(g, 0)); p.LineTo(c + new Vector2(f, f)); p.LineTo(c + new Vector2(0, g)); p.LineTo(c + new Vector2(-f, f)); p.LineTo(c + new Vector2(-g, 0)); p.LineTo(c + new Vector2(-f, -f)); p.ClosePath(); p.Fill(); }
            p.fillColor = H("#141c5c"); p.BeginPath(); p.MoveTo(new Vector2(-40, r.height + 60)); p.LineTo(new Vector2(-40, P(0, 95).y)); p.QuadraticCurveTo(P(5, 88), P(50, 96)); p.QuadraticCurveTo(P(95, 103), new Vector2(r.width + 40, P(0, 92).y)); p.LineTo(new Vector2(r.width + 40, r.height + 60)); p.ClosePath(); p.Fill(); p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round; var li = _e.D.linhasDoCeu;
            for (int v = 0; v < 2; v++) for (int i = 0; i < li.Length; i += 2) { var a = L[li[i]]; var b = L[li[i + 1]]; bool on = li[i] < n && li[i + 1] < n; p.strokeColor = v == 0 ? Tinta : on ? H("#ffe08a") : H("#6f86e0"); p.lineWidth = (v == 0 ? 3.6f : 1.8f) * k; p.BeginPath(); p.MoveTo(P(a.x, a.y)); p.LineTo(P(b.x, b.y)); p.Stroke(); }
            for (int i = 0; i < L.Length; i++) { bool on = i < n, nx = i == n; Estrela5(p, P(L[i].x, L[i].y), (on ? 6.8f : nx ? 7.4f : 4.6f) * k); p.strokeColor = Tinta; p.lineWidth = 2.6f * k; p.Stroke(); p.fillColor = on ? H("#ffd36a") : nx ? Color.white : H("#8fa2ec"); p.Fill(); }
        }
        void Ceu()
        {
            if (_e.Marco < 7) return; int n = _e.E.estrelas, f = _e.EstrelasComNome; bool ab = _e.CeuAberto; CabecaDe("Céu do Arquimago", !ab ? "" : n > f ? f + " e " + (n - f) + (n - f > 1 ? " eternas" : " eterna") : n + " de " + f);
            var c = Caixa(new VisualElement(), Cartao, 14); c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; c.style.marginBottom = 11; _lista.Add(c); var q = new VisualElement(); q.style.height = 210; q.style.flexShrink = 0; q.style.overflow = Overflow.Hidden; q.style.backgroundColor = NoiteCeu; q.style.borderBottomWidth = 2; q.style.borderBottomColor = Tinta; var mapa = Ignora(Solto(q, 0, 0, 0, 0)); mapa.generateVisualContent += DesenhaCeu; c.Add(q); var p = Folga(new VisualElement(), 12, 10); c.Add(p);
            if (!ab) { p.Add(Texto("Abre no Marco 10 da Árvore Rúnica. O cajado acende estrelas, e cada uma dá um prêmio para sempre.", 15, Creme)); return; }
            var s = _e.ProximaEstrela; double nd = _e.RunasDaEstrela(n + 1); p.Add(Titulo(s.nome, 20, Creme)); Premiado(p, "Prêmio", s.texto, false); Medida(p, "Runas no total", () => Numeros.Fmt(Math.Min(_e.E.runas, nd)) + " de " + Numeros.Fmt(nd), () => _e.E.runas / nd, Rosa); if (s.conta != "") Medida(p, s.missao, () => Numeros.Inteiro(Math.Min(s.n, _e.FeitoDaEstrela(s))) + " de " + Numeros.Inteiro(s.n), () => _e.FeitoDaEstrela(s) / s.n, Ouro);
            var b = Botao2(p, () => _e.PodeAcender && B.Ativa ? "Espere a horda acabar" : "Acender a estrela", () => _e.PodeAcender && !B.Ativa, Botao, () => AoAcenderEstrela?.Invoke()); b.style.alignSelf = Align.Stretch; b.style.marginTop = 11; if (n == 0) return;
            var g = Botao2(p, () => _premiosDoCeu ? "Esconder os prêmios" : "Prêmios já ganhos (" + n + ")", () => true, H("#a9b8cc"), () => { _premiosDoCeu = !_premiosDoCeu; Atualiza(); }); g.style.alignSelf = Align.Stretch; g.style.marginTop = 8; if (!_premiosDoCeu) return;
            void Um(string nome, string texto) { var x = Caixa(new VisualElement(), H("#1d2440"), 10); Folga(x, 10, 6); x.style.marginTop = 7; x.Add(Titulo(nome, 15, Ouro)); x.Add(Texto(texto, 14, Claro)); p.Add(x); } for (int i = 0; i < n && i < f; i++) Um(_e.D.estrelas[i].nome, _e.D.estrelas[i].texto + "."); if (n > f) Um("Estrelas Eternas", "Toda a produção ×" + Numeros.Fmt2(Math.Pow(1.2, n - f)) + ".");
        }

        // ---------- etiqueta na tela: em que horda o desafio está ----------
        void MontaEtiqueta()
        {
            _etiqueta = Folga(Caixa(new VisualElement(), Barra, 12), 10, 0); _etiqueta.style.position = Position.Absolute; _etiqueta.style.height = 38; _etiqueta.style.flexDirection = FlexDirection.Row; _etiqueta.style.alignItems = Align.Center; _etiqueta.Add(_etiquetaT = Titulo("", 15, Ouro)); Clica(_etiqueta, () => { Aba(4); _rolaDes = 3; }); Ve(_etiqueta, false); _raiz.Insert(_raiz.IndexOf(_livro), _etiqueta);
        }
        void PassoDosDesafios()
        {
            var a = _e.E.desafio.agora; bool v = a != "" && LugarVisto == "" && (B == null || !B.Ativa); Ve(_etiqueta, v); if (v) { _etiqueta.style.left = 16; _etiqueta.style.top = _empe ? 134 : 84; _etiquetaT.text = _e.DesafioDe(a).nome + " " + _e.FeitoNoDesafio + "/" + _e.E.desafio.meta; }
            if (_rolaDes > 0 && --_rolaDes == 0 && _aba == 4 && _tituloDes != null) _lista.scrollOffset = new Vector2(0, Mathf.Max(0, _tituloDes.layout.yMin - 8));
        }
        /// <summary>Dedos parados há mais de 0,4 s, para o Toque Contínuo. Ao soltar, eles não contam mais um toque.</summary>
        public void Segurados(System.Collections.Generic.List<Vector2> onde) { onde.Clear(); if (_dedos.Count == 1) foreach (var d in _dedos.Values) if (!d.Mexeu && Time.unscaledTime - d.T > 0.4f) { d.Seguro = true; onde.Add(d.P); } }
    }
}
