using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // O gigante visitante na tela: a placa com o tempo e os pedidos, e a tela da troca
    public partial class Interface
    {
        public Action AoVerGigante; public Action<int> AoTrocar; VisualElement _placaGig, _trocaAberta; Label _gigT, _gigTempo; readonly VisualElement[] _gigPede = new VisualElement[3]; readonly Label[] _gigN = new Label[3]; string _gigAssina = ""; bool _gigVe;
        static readonly Color PedraClara = H("#d5d2ee"), PedraFundo = H("#56546f"); const float AltoGig = 62;
        /// <summary>Espaço que a placa do gigante ocupa na coluna dos bônus.</summary>
        float EspacoDoGigante { get { return _gigVe ? AltoGig + 6 : 0; } }
        static string IconeDoPedido(string id) { switch (id) { case "peixe": return "b_peixe_azul"; case "treino": return "b_tre_mem"; case "duelo": return "i_av_rival"; default: return "i_skull"; } }

        void MontaGigante()
        {
            var g = _placaGig = Vidro(new VisualElement(), 18); g.style.position = Position.Absolute; g.style.height = AltoGig; g.style.flexDirection = FlexDirection.Row; g.style.alignItems = Align.Center; g.style.paddingRight = 10;
            var r = Ignora(Meio(Caixa(new VisualElement(), PedraFundo, 15))); r.style.width = r.style.height = 52; r.style.marginLeft = 3; r.style.flexShrink = 0; r.style.overflow = Overflow.Hidden; Raios(r, Color.Lerp(PedraFundo, Color.white, 0.18f)); r.Add(Icone("b_gigante", 50, 0)); g.Add(r);
            var t = Ignora(new VisualElement()); t.style.marginLeft = 7; g.Add(t); var l = Ignora(new VisualElement()); l.style.flexDirection = FlexDirection.Row; l.style.alignItems = Align.Center; t.Add(l); l.Add(_gigT = Ignora(Texto("", 13, PedraClara))); _gigT.style.whiteSpace = WhiteSpace.NoWrap; l.Add(_gigTempo = Ignora(Titulo("", 16, Ouro))); _gigTempo.style.marginLeft = 5; _gigTempo.style.whiteSpace = WhiteSpace.NoWrap;
            var f = Ignora(new VisualElement()); f.style.flexDirection = FlexDirection.Row; f.style.marginTop = 2; t.Add(f); for (int i = 0; i < 3; i++) { var q = _gigPede[i] = Ignora(Caixa(new VisualElement(), AzulFundo, 9)); q.style.flexDirection = FlexDirection.Row; q.style.alignItems = Align.Center; q.style.height = 26; q.style.paddingLeft = 3; q.style.paddingRight = 7; q.style.marginRight = 4; q.Add(Icone("i_skull", 20, 0)); q.Add(_gigN[i] = Ignora(Titulo("", 14, Creme))); _gigN[i].style.marginLeft = 3; f.Add(q); }
            Clica(g, () => AoVerGigante?.Invoke()); Ve(g, false); _raiz.Insert(_raiz.IndexOf(_livro), g);
        }
        public void PlacaDoGigante(bool pode)
        {
            bool v = pode && _e.TemGigante && !_noLago; if (v != _gigVe) { _gigVe = v; Ve(_placaGig, v); if (_faixaT > 0) ArrumaFaixa(); } if (!v) return; _placaGig.style.left = _empe ? 8 : 16; _placaGig.style.top = _empe ? TemEtiqueta ? 164 : 122 : TemEtiqueta ? 112 : 68;
            bool chegou = _e.GiganteChegou; _gigT.text = chegou ? "O gigante" : "O gigante chega em"; _gigTempo.text = chegou ? "chegou! Toque" : Restam(_e.FaltaGigante); if (chegou) { float k = 1 + 0.03f * Mathf.Sin(Time.unscaledTime * 5); _placaGig.style.scale = new Scale(new Vector3(k, k, 1)); } else _placaGig.style.scale = new Scale(Vector3.one);
            string s = ""; foreach (var p in _e.PedidosDoGigante) s += p.id + p.n; if (s == _gigAssina) return; _gigAssina = s;
            for (int i = 0; i < 3; i++) { bool tem = i < _e.PedidosDoGigante.Count; Ve(_gigPede[i], tem); if (!tem) continue; var p = _e.PedidosDoGigante[i]; int m = Economia.MetaDoGigante(p.id); bool ok = p.n >= m; Troca(_gigPede[i][0], IconeDoPedido(p.id)); _gigN[i].text = p.n + "/" + m; _gigN[i].style.color = ok ? CremeClaro : Creme; _gigPede[i].style.backgroundColor = ok ? H("#2f8a48") : AzulFundo; }
        }
        static string Restam(double seg) { int m = Math.Max(1, (int)Math.Ceiling(seg / 60)), d = m / 1440, h = m % 1440 / 60; return d > 0 ? d + " d " + h + " h" : h > 0 ? h + " h " + m % 60 + " min" : m + " min"; }

        // ---------- as missões explicadas ----------
        static string TituloDaMissao(string id) { switch (id) { case "peixe": return "Pesque 3 peixes"; case "treino": return "Faça 2 treinos"; case "duelo": return "Vença 1 duelo"; default: return "Vença 2 hordas"; } }
        static string ComoSeFaz(string id)
        {
            switch (id)
            {
                case "peixe": return "Vá até o lago e toque no peixe enquanto ele está no ar. Qualquer espécie conta.";
                case "treino": return "Na aba Treinos, escolha um e jogue até o fim. Pode repetir o mesmo treino.";
                case "duelo": return "De dia, um mago rival aparece fora da muralha. Toque no cristal para ganhar dele.";
                default: return "A horda vem à noite. Derrote todos os inimigos antes que o escudo acabe.";
            }
        }
        /// <summary>O que o gigante quer, como se faz cada missão e o que se ganha.</summary>
        public void VeMissoes(double fragmentosPorAbate)
        {
            var j = _trocaAberta = Janela("O gigante visitante", "Ele é amigo e vem das montanhas até a torre. Cumpra as missões enquanto ele anda: quanto mais prontas, melhor a troca."); j.style.width = 500; j.style.paddingTop = 14; j.style.paddingBottom = 14; j.style.paddingLeft = j.style.paddingRight = 14; j[1].style.marginTop = 4;
            var l = Linha(j); l.style.justifyContent = Justify.Center; l.style.marginTop = 6; l.Add(Icone("i_hourglass", 22, 0)); var q = Titulo("", 16, Ouro); q.style.marginLeft = 5; l.Add(q); _gigFalta = q;
            foreach (var p in _e.PedidosDoGigante)
            {
                string id = p.id; int m = Economia.MetaDoGigante(id); bool ok = p.n >= m; var b = Caixa(new VisualElement(), ok ? H("#24603f") : AzulFundo, 13); b.style.flexDirection = FlexDirection.Row; b.style.alignItems = Align.Center; b.style.flexShrink = 0; b.style.marginTop = 8; Folga(b, 9, 7); j.Add(b);
                b.Add(Icone(IconeDoPedido(id), 46, 0)); var t = new VisualElement(); t.style.flexGrow = 1; t.style.flexShrink = 1; t.style.flexBasis = 0; t.style.marginLeft = 9; b.Add(t); var c = Linha(t); c.style.justifyContent = Justify.SpaceBetween; c.Add(Titulo(TituloDaMissao(id), 17, CremeClaro)); c.Add(Titulo(ok ? "Pronta!" : p.n + " de " + m, 15, ok ? Cheia : Ouro));
                t.Add(Texto(ComoSeFaz(id), 14, Creme)); var tr = Trilho(t, ok ? Cheia : Ouro); tr.style.width = Length.Percent(p.n * 100f / m); tr.parent.style.marginTop = 5;
                if (!ok && (id == "peixe" || id == "treino")) { var v = Meio(Caixa(new VisualElement(), Botao, 11)); v.style.width = 52; v.style.height = 40; v.style.flexShrink = 0; v.style.marginLeft = 9; v.Add(Titulo("Ir", 17, LetraDe(Botao))); Clica(v, () => { Fecha(); if (id == "peixe") AoIrAoLago?.Invoke(); else if (_aba != 6) Aba(6); }); b.Add(v); }
            }
            var s = Titulo("O que você ganha quando ele chegar", 16, Ouro); s.style.unityTextAlign = TextAnchor.MiddleCenter; s.style.marginTop = 11; j.Add(s); var g = Linha(j); g.style.alignItems = Align.Stretch; g.style.marginTop = 5; int n = _e.PedidosProntos;
            for (int i = 0; i < 4; i++)
            {
                bool da = n >= i; double v = _e.TrocaDoGigante(i, fragmentosPorAbate); var b = Caixa(new VisualElement(), da ? CorDaTroca[i] : H("#3b3a58"), 12); b.style.flexGrow = 1; b.style.flexShrink = 1; b.style.flexBasis = 0; b.style.alignItems = Align.Center; if (i > 0) b.style.marginLeft = 6; Folga(b, 4, 6); g.Add(b); b.Add(Centro(Texto(i == 0 ? "Sem missão" : i == 1 ? "1 missão" : i + " missões", 13, da ? CremeClaro : Creme)));
                b.Add(Icone(IconeDaTroca[i], 36, 0)); b.Add(Centro(Titulo("+" + Numeros.Fmt(v), 15, CremeClaro))); b.Add(Centro(Texto(i == 1 ? "Fragmentos" : i == 3 ? "runas" : "de mana", 13, da ? CremeClaro : Creme)));
            }
            var fim = Centro(Texto("Você escolhe uma dessas trocas.", 13, Claro)); fim.style.marginTop = 5; j.Add(fim); var bs = Linha(j); void Bt(string nome, Color cor, Action faz, bool primeiro) { var b = Meio(Caixa(new VisualElement(), cor, 12)); b.style.flexGrow = 1; b.style.flexBasis = 0; b.style.height = 44; b.style.marginTop = 8; if (!primeiro) b.style.marginLeft = 8; b.Add(Titulo(nome, 17, LetraDe(cor))); Clica(b, faz); bs.Add(b); }
            Bt("Ver o gigante", Azul, () => { Fecha(); AoOlharGigante?.Invoke(); }, true); Bt("Entendi", Botao, Fecha, false); _gigFalta.text = "Chega em " + Restam(_e.FaltaGigante);
        }
        Label _gigFalta; public Action AoOlharGigante;

        // ---------- a troca ----------
        public bool VendoTroca { get { return _janela != null && _trocaAberta != null && _trocaAberta.parent == _janela; } }
        static readonly string[] NomeDaTroca = { "Lembrança da montanha", "Saco de pedras brilhantes", "Barril de mana antiga", "Runas da montanha" }, IconeDaTroca = { "i_mana", "i_shard", "b_of_garrafa", "i_rune" }; static readonly Color[] CorDaTroca = { H("#2f6fb8"), H("#8a4fd0"), H("#1f8a78"), H("#c9762a") };
        public void VeTroca(double fragmentosPorAbate)
        {
            int n = _e.PedidosProntos; var j = _trocaAberta = Janela("O gigante chegou!", "Você cumpriu " + n + " de " + _e.PedidosDoGigante.Count + " pedidos. Escolha uma troca."); j.style.width = 420; j.style.paddingTop = 74; j.style.marginTop = 70; j.style.paddingBottom = 14; j.style.paddingLeft = j.style.paddingRight = 14;
            var a = Ignora(Meio(Caixa(new VisualElement(), H("#6fb7ea"), 66))); a.style.width = a.style.height = 132; a.style.overflow = Overflow.Hidden; a.style.position = Position.Absolute; a.style.top = -66; a.style.left = Length.Percent(50); a.style.marginLeft = -66; a.Add(Icone("b_gigante", 128, 0)); j.Add(a);
            for (int i = 0; i < 4; i++)
            {
                int q = i; bool livre = n >= i; double v = _e.TrocaDoGigante(i, fragmentosPorAbate); var b = Caixa(new VisualElement(), livre ? CorDaTroca[i] : H("#3b3a58"), 13); b.style.height = 58; b.style.marginTop = i == 0 ? 12 : 7; b.style.flexDirection = FlexDirection.Row; b.style.alignItems = Align.Center; b.style.flexShrink = 0; b.style.paddingRight = 10; if (livre) Relevo(b, 11);
                var f = Ignora(Meio(new VisualElement())); f.style.width = 58; f.style.flexShrink = 0; var ic = Icone(IconeDaTroca[i], 46, 0); if (!livre) ic.style.opacity = 0.45f; f.Add(ic); b.Add(f); var t = Ignora(new VisualElement()); t.style.flexGrow = 1; t.style.flexShrink = 1; b.Add(t); t.Add(Ignora(Titulo(NomeDaTroca[i], 17, livre ? CremeClaro : H("#b9b6d2"))));
                t.Add(Ignora(Texto(!livre ? "Pede " + i + (i == 1 ? " pedido pronto" : " pedidos prontos") : i == 1 ? "+" + Numeros.Fmt(v) + " Fragmentos" : i == 3 ? "+5 runas" : "+" + Numeros.Fmt(v) + " de mana", 15, livre ? Creme : H("#a5a2c0")))); if (!livre) b.Add(Icone("i_key", 26, 0)); else Clica(b, () => { Fecha(); AoTrocar?.Invoke(q); }); j.Add(b);
            }
            Escolha(j, "Depois", Azul, Fecha);
        }
    }
}
