using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>Na aba Atividades: Contrato do Conselho, Biblioteca Arcana e Caldeirão de Elixires. No alto da tela: o Presente do Dia.</summary>
    public partial class Interface
    {
        public Action AoAceitarContrato, AoRecusarContrato; public Action<int> AoLerLivro, AoPrepararElixir, AoBeberElixir; public Func<double[]> AoAbrirPresente; VisualElement _botaoPresente, _bau; Action _abreBau; float _bauT = -1; int _bauQ;
        public bool TemJanela { get { return _janela != null; } }
        string AssinaDoConselho()
        {
            string s = "|" + _e.E.contrato.id + _e.E.contrato.oferta + "," + _e.E.contrato.feitos + "," + _e.E.contrato.perdidos + _e.E.biblioteca.lendo + _e.E.biblioteca.lidos + _e.E.caldeirao.prepara + _e.MaxElixir + (_e.E.toques < 30); foreach (int n in _e.E.caldeirao.prontos) s += "," + n; foreach (var d in _e.D.elixires) s += _e.ComElixir(d.id) ? 1 : 0; return s;
        }
        static string Falta(double s) { return Numeros.Tempo(Math.Ceiling(Math.Max(0, s))); }
        string Pede(DadoContrato c, double meta) { return c.texto.Replace("{n}", c.id == "mana" ? Numeros.Fmt(meta) : Numeros.Inteiro(meta)); }
        void MontaContrato()
        {
            Secao("b_at_contr", "Contrato do Conselho"); var x = _e.E.contrato; var c = CartaoDe("b_at_contr", H("#7a5426"), out var corpo); _lista.Add(c); var ja = _e.ContratoAtual; var of = _e.ContratoOferta;
            if (ja != null)
            {
                corpo.Add(Texto("Em andamento", 13, H("#a9e8ff"))); var t = Titulo(Pede(ja, x.meta), 17, Creme); t.style.marginBottom = 6; corpo.Add(t); var cheia = Trilho(corpo, Verde); var l = Linha(corpo); l.style.justifyContent = Justify.SpaceBetween; l.style.marginTop = 4; var n = Texto("", 14, Creme); l.Add(n); var f = Texto("", 14, Ouro); l.Add(f); var p = Fila(corpo); p.style.marginTop = 4; Ficha(p, "i_mana", () => Numeros.Fmt(_e.PremioContrato(ja)));
                _vivos.Add(() => { double q = _e.JaFez; cheia.style.width = Length.Percent((float)Math.Min(1, q / x.meta) * 100); n.text = ja.id == "mana" ? Numeros.Fmt(q) : Numeros.Inteiro(Math.Floor(q)) + " de " + Numeros.Inteiro(x.meta); f.text = "Acaba em " + Falta(x.fim - _e.Agora); });
            }
            else if (of != null)
            {
                corpo.Add(Texto("Proposta nova", 13, H("#a9e8ff"))); var t = Titulo("", 17, Creme); corpo.Add(t); var p = Fila(corpo); p.style.marginTop = 4; p.style.marginBottom = 6; Ficha(p, "i_hourglass", () => Minutos(_e.PrazoContrato(of))); Ficha(p, "i_mana", () => Numeros.Fmt(_e.PremioContrato(of))); _vivos.Add(() => t.text = Pede(of, _e.MetaContrato(of)));
                var l = Linha(corpo); l.style.justifyContent = Justify.FlexEnd; Botao2(l, () => "Recusar", () => true, H("#a9b8cc"), () => AoRecusarContrato?.Invoke()).style.marginRight = 8; Botao2(l, () => "Aceitar", () => true, Botao, () => AoAceitarContrato?.Invoke());
            }
            else { corpo.style.justifyContent = Justify.Center; corpo.Add(Titulo("Nenhum contrato agora", 17, Creme)); var t = Texto("", 14, Claro); corpo.Add(t); _vivos.Add(() => t.text = _e.E.toques < 30 ? "Toque mais no cristal para chamar a atenção do Conselho." : "O Conselho manda outro em " + Falta(x.prox - _e.Agora) + "."); }
            if (x.feitos + x.perdidos > 0) { var r = Texto(Numeros.Inteiro(x.feitos) + (x.feitos == 1 ? " contrato cumprido" : " contratos cumpridos") + " · " + Numeros.Inteiro(x.perdidos) + (x.perdidos == 1 ? " prazo perdido" : " prazos perdidos"), 14, Creme); r.style.marginBottom = 9; _lista.Add(r); }
        }
        void MontaBiblioteca()
        {
            Secao("b_at_lv_tratado", "Biblioteca Arcana"); var b = _e.E.biblioteca; var r = Texto("Um livro por vez. A leitura continua com o jogo fechado, e os níveis ficam depois do Despertar.", 14, Creme); r.style.marginBottom = 8; _lista.Add(r);
            for (int i = 0; i < _e.D.livros.Length; i++)
            {
                int k = i; var d = _e.D.livros[i]; int n = b.niveis[i]; bool lendo = b.lendo == d.id, fim = n >= Economia.MaxLivro; var c = CartaoDe("b_at_lv_" + d.id, H(d.cor), out var corpo); _lista.Add(c); var im = c[0][0]; var ic = Icone(d.icone, 26, 0); ic.style.position = Position.Absolute; ic.style.left = 23; ic.style.top = 16; im.Add(ic); if (lendo) Destaca(c);
                var l = Linha(corpo); l.style.justifyContent = Justify.SpaceBetween; l.style.alignItems = Align.FlexStart; var nm = Titulo(d.nome, 17, Creme); nm.style.flexShrink = 1; l.Add(nm); var nv = Texto("Nível " + n + " de " + Economia.MaxLivro, 13, Ouro); nv.style.flexShrink = 0; nv.style.marginLeft = 8; nv.style.marginTop = 2; l.Add(nv); corpo.Add(Texto(d.texto, 14, Claro));
                string de = n > 0 ? "Agora " + d.efeito.Replace("{n}", (d.cada * n).ToString()) : "", vai = fim ? "" : (n > 0 ? "\nDepois " : "Nível 1: ") + d.efeito.Replace("{n}", (d.cada * (n + 1)).ToString()); var ef = Texto(de + vai, 14, H("#a9e8ff")); ef.style.marginTop = 3; ef.style.marginBottom = 6; corpo.Add(ef);
                if (fim) { corpo.Add(Titulo("Completo", 15, Cheia)); continue; }
                if (lendo) { var cheia = Trilho(corpo, Verde); var t = Texto("", 14, Ouro); t.style.marginTop = 4; corpo.Add(t); _vivos.Add(() => { double q = b.fim - _e.Agora; cheia.style.width = Length.Percent((float)Math.Max(0, Math.Min(1, 1 - q / b.dura)) * 100); t.text = "Termina em " + Falta(q); }); continue; }
                var lt = Texto("", 13, Claro); lt.style.marginBottom = 6; corpo.Add(lt); _vivos.Add(() => lt.text = "Leva " + Minutos(_e.DuraLivro(k)) + " de leitura"); if (b.lendo != "") Botao2(corpo, () => "Outro livro aberto", () => false, Botao, () => { }); else Compra(corpo, "i_mana", () => "Ler " + Numeros.Fmt(_e.CustoLivro(k)), () => _e.E.mana >= _e.CustoLivro(k), () => AoLerLivro?.Invoke(k)).style.alignSelf = Align.FlexEnd;
            }
        }
        static void Destaca(VisualElement c) { c.style.borderLeftColor = c.style.borderRightColor = c.style.borderTopColor = c.style.borderBottomColor = Ouro; }
        void MontaCaldeirao()
        {
            Secao("b_at_fr_vigor", "Caldeirão de Elixires"); var a = _e.E.caldeirao; var r = Texto("Cada elixir gasta 1 runa das que estão livres. Beber de novo soma o tempo.", 14, Creme); r.style.marginBottom = 8; _lista.Add(r); int max = _e.MaxElixir;
            for (int i = 0; i < _e.D.elixires.Length; i++)
            {
                int k = i; var d = _e.D.elixires[i]; int n = a.prontos[i]; bool on = _e.ComElixir(d.id), faz = a.prepara == d.id; var c = CartaoDe("b_at_fr_" + d.id, H(d.fundo), out var corpo); _lista.Add(c); if (faz) Destaca(c); corpo.Add(Titulo(d.nome, 17, Creme)); corpo.Add(Texto(char.ToUpper(d.texto[0]) + d.texto.Substring(1) + " por " + Minutos(_e.DuraElixir(i)), 14, Claro));
                var v = Linha(corpo); v.style.marginTop = 4; v.style.marginBottom = 6; for (int j = 0; j < max; j++) { var f = Icone("b_at_fr_" + d.id, 24, 0); f.style.marginRight = 2; if (j >= n) f.style.opacity = 0.25f; v.Add(f); } var q = Texto(n + " de " + max, 14, Creme); q.style.marginLeft = 6; v.Add(q);
                if (on) { var t = Texto("", 14, Cheia); t.style.marginBottom = 6; corpo.Add(t); _vivos.Add(() => t.text = "Faz efeito por " + Falta(a.ate[k] - _e.Agora)); }
                if (faz) { var cheia = Trilho(corpo, H(d.cor)); var t = Texto("", 14, Ouro); t.style.marginTop = 4; t.style.marginBottom = 4; corpo.Add(t); _vivos.Add(() => { double w = a.fim - _e.Agora; cheia.style.width = Length.Percent((float)Math.Max(0, Math.Min(1, 1 - w / a.dura)) * 100); t.text = "Fica pronto em " + Falta(w); }); }
                if (faz && n == 0) continue; var l = Fila(corpo); l.style.justifyContent = Justify.FlexEnd; if (n > 0) Botao2(l, () => "Beber", () => true, Ouro, () => AoBeberElixir?.Invoke(k)).style.marginRight = faz ? 0 : 8; if (faz) continue;
                if (a.prepara != "") Botao2(l, () => "Caldeirão ocupado", () => false, Botao, () => { }); else if (n >= max) Botao2(l, () => "Prateleira cheia", () => false, Botao, () => { }); else Compra(l, "i_r1", () => "Preparar 1", () => _e.RunasLivres >= 1, () => AoPrepararElixir?.Invoke(k));
            }
        }

        // ---------- Presente do Dia ----------
        public void VePresente()
        {
            var j = Janela("Presente do Dia", ""); j.style.paddingTop = 12; j.style.paddingBottom = 14; _bau = Icone("b_bau_0", 132, 0); _bau.style.alignSelf = Align.Center; _bau.style.marginTop = -4; j.Add(_bau); _bauT = -1; _bauQ = 0; int hoje = _e.DiaDoPresente, vez = _e.E.presente.seguidos + (_e.TemPresente ? 1 : 0); double forca = _e.ForcaPresente; bool tem = _e.TemPresente;
            var tx = Titulo("Dia " + (hoje + 1) + ": " + _e.D.presentes[hoje].texto, 18, Creme); tx.style.unityTextAlign = TextAnchor.MiddleCenter; j.Add(tx); var s = Texto(vez > 1 ? vez + "º dia de presente" + (forca > 1 ? " · presentes +" + Pct1(forca - 1) : "") : "Cada dia jogado conta. Não precisa ser seguido!", 14, Claro); s.style.unityTextAlign = TextAnchor.MiddleCenter; s.style.marginBottom = 8; j.Add(s);
            var g = Fila(j); g.style.justifyContent = Justify.SpaceBetween; g.style.flexShrink = 0; for (int i = 0; i < _e.D.presentes.Length; i++)
            {
                var p = _e.D.presentes[i]; bool foi = i < hoje || (i == hoje && !tem); var q = Caixa(new VisualElement(), i == hoje ? H("#8a5a24") : p.bau ? H("#5b3a94") : Cartao, 8); q.style.width = Length.Percent(15.6f); q.style.height = 46; q.style.marginBottom = 4; q.style.flexShrink = 0; q.style.alignItems = Align.Center; q.style.justifyContent = Justify.FlexEnd; q.style.paddingBottom = 2; if (i == hoje) Destaca(q); else if (foi) q.style.opacity = 0.45f; g.Add(q);
                var n = Ignora(Texto((i + 1).ToString(), 12, Creme)); n.style.position = Position.Absolute; n.style.left = 4; n.style.top = 1; q.Add(n); q.Add(Icone(p.bau ? "b_bau_0" : p.icones[0], p.bau ? 34 : 28, 0));
            }
            if (!tem) { Escolha(j, "Fechar", Azul, Fecha); return; }
            _abreBau = () =>
            {
                if (_bauT >= 0) return; var t = AoAbrirPresente?.Invoke(); if (t == null) { Fecha(); return; } _bauT = 0; string h = ""; Action<string> soma = x => h += (h == "" ? "" : "\n") + x; if (t[0] > 0) soma("+" + Numeros.Fmt(t[0]) + " de mana"); if (t[1] > 0) soma("+" + Numeros.Fmt(t[1]) + " Fragmentos"); if (t[2] > 0) soma("+" + Numeros.Fmt(t[2]) + " de experiência para a raposa\nRefeições cheias"); if (t[3] > 0) soma("+" + Numeros.Fmt(t[3]) + (t[3] == 1 ? " runa" : " runas"));
                tx.text = h; tx.style.color = Ouro; tx.style.fontSize = 21; Ve(s, false); Ve(g, false); while (j.childCount > j.IndexOf(g) + 1) j.RemoveAt(j.childCount - 1); Escolha(j, "Continuar", Botao, Fecha);
            }; Escolha(j, "Abrir presente", Botao, () => _abreBau()); Escolha(j, "Abrir depois", Azul, Fecha);
        }
        void PassoDoPresente(float dt)
        {
            Ve(_botaoPresente, _e.TemPresente); if (_bauT < 0 || _bau == null) return; _bauT += dt; int q = Mathf.Min(5, (int)(_bauT / 0.09f)); if (q != _bauQ) { _bauQ = q; Troca(_bau, "b_bau_" + q); } float k = Mathf.Clamp01(_bauT / 0.6f); _bau.style.width = _bau.style.height = 132 + 40 * Mathf.Sin(k * Mathf.PI) + 24 * k;
        }
    }
}
