using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // Atividades, Festas do Ano
    public partial class Interface
    {
        static readonly string[] MesNome = { "janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro" }; static string DiaMes(DateTime d) { return (d.Day == 1 ? "1º" : d.Day.ToString()) + " de " + MesNome[d.Month - 1]; }
        string AssinaDasFestas() { int i = _e.FestaAgora; return "F" + i + _e.Hoje + (i < 0 ? 0 : _e.FestaDe(i).n) + _e.E.roupas.Count; }
        VisualElement CartaoFesta(DadoFesta F, string etiqueta)
        {
            var c = Caixa(new VisualElement(), Cartao, 14); c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; c.style.marginBottom = 11; _lista.Add(c); var cor = H(F.cor); var q = Meio(new VisualElement()); q.style.height = 176; q.style.flexShrink = 0; q.style.overflow = Overflow.Hidden; q.style.backgroundColor = cor; q.style.borderBottomWidth = 2; q.style.borderBottomColor = Tinta; Raios(q, Color.Lerp(cor, Color.white, 0.16f)); q.Add(Imagem("b_festa_" + F.id, 264, 165)); c.Add(q);
            var b = Folga(Meio(Caixa(Solto(q, Livre, 8, 8, Livre), Ouro, 10)), 10, 0); b.style.height = 28; b.Add(Titulo(etiqueta, 14, Tinta)); var p = Folga(new VisualElement(), 12, 10); c.Add(p); p.Add(Titulo(F.nome, 20, Creme)); return p;
        }
        void PremioDaFesta(VisualElement p, DadoFesta F, int tipo, string falta)
        {
            var r = Array.Find(_e.D.cosmeticos, c => c.tipo == tipo && c.conta == F.id); bool tem = _e.TemRoupa(r); var l = Caixa(new VisualElement(), tem ? H("#24603f") : H("#1d2440"), 11); l.style.flexDirection = FlexDirection.Row; l.style.alignItems = Align.Center; l.style.marginTop = 7; l.style.paddingLeft = l.style.paddingRight = 8; l.style.paddingTop = l.style.paddingBottom = 5; p.Add(l); l.Add(Imagem("b_cos_" + tipo + "_" + r.id, 50, tipo == 0 ? 56 : 50));
            var t = new VisualElement(); t.style.flexShrink = 1; t.style.flexGrow = 1; t.style.flexBasis = 0; t.style.marginLeft = 9; l.Add(t); t.Add(Titulo(r.nome, 16, Creme)); t.Add(Texto((tipo == 0 ? "Para o mago" : "Para a raposa") + (tem ? ", já é seu" : falta), 13, Claro));
        }
        void MontaFestas()
        {
            int a = _e.FestaAgora; if (a >= 0)
            {
                var F = _e.D.festas[a]; int n = _e.FestaDe(a).n; var p = CartaoFesta(F, "Até " + DiaMes(_e.FimDaFesta(a))); p.Add(Texto(F.como, 14, Claro)); var l = Linha(p); l.style.justifyContent = Justify.SpaceBetween; l.style.marginTop = 8; l.Add(Titulo(n + " de " + F.meta + " " + F.item, 16, Creme)); l.Add(Titulo("+" + Numeros.Fmt2(Math.Round(_e.BonusAgora * 1000) / 10) + "% de produção", 16, Cheia));
                var f = Caixa(new VisualElement(), Tinta, 8); f.style.height = 18; f.style.marginTop = 5; f.style.overflow = Overflow.Hidden; var ch = new VisualElement(); ch.style.height = Length.Percent(100); ch.style.width = Length.Percent(Mathf.Min(100, n * 100f / F.meta)); ch.style.backgroundColor = H(F.brilho); f.Add(ch); p.Add(f); PremioDaFesta(p, F, 2, ", com " + F.metade + " " + F.item); PremioDaFesta(p, F, 0, ", com " + F.meta + " " + F.item);
            }
            var tt = Titulo(a >= 0 ? "Próximas festas" : "Nenhuma festa agora", 20, Ouro); tt.style.marginTop = 6; tt.style.marginBottom = 8; _lista.Add(tt); var L = new List<KeyValuePair<int, int>>(); for (int i = 0; i < _e.D.festas.Length; i++) if (i != a) L.Add(new KeyValuePair<int, int>(_e.ProximaFesta(i, out _, out _), i)); L.Sort((x, y) => x.Key.CompareTo(y.Key));
            foreach (var x in L) { var F = _e.D.festas[x.Value]; _e.ProximaFesta(x.Value, out var de, out var ate); var p = CartaoFesta(F, x.Key <= 1 ? "Amanhã" : "Em " + x.Key + " dias"); p.Add(Texto(DiaMes(de) + " a " + DiaMes(ate), 14, Claro)); PremioDaFesta(p, F, 2, ""); PremioDaFesta(p, F, 0, ""); }
        }
    }
}
