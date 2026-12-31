using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // A etiqueta do Mercador Viajante em cima dele, na torre, e a tenda com as ofertas
    public partial class Interface
    {
        public Action AoAbrirLoja; public Action<DadoOferta> AoComprarOferta; VisualElement _placaMer, _loja, _cenaMer, _bracoMer, _olhosMer, _corpoMer; Label _falaMer, _tempoMer, _manaMer, _fragMer; Func<float> _ficaMer; float _merT, _merPulo = 9, _merFala = 9, _placaT, _tLoja; readonly List<Action> _vivosMer = new List<Action>();
        static readonly Dictionary<string, Color> CorOferta = new Dictionary<string, Color> { { "pocao", H("#2f9a78") }, { "saco", H("#3f7fd0") }, { "reliq", H("#e0803a") }, { "ampulheta", H("#b8405a") }, { "pergaminho", H("#4a86c8") }, { "garrafa", H("#e09a3a") }, { "mapa", H("#2a8a94") } };

        void MontaPlacaMer()
        {
            _placaMer = Caixa(new VisualElement(), H("#9a5f24"), 22); _placaMer.style.position = Position.Absolute; _placaMer.style.flexDirection = FlexDirection.Row; _placaMer.style.alignItems = Align.Center; _placaMer.style.width = 138; _placaMer.style.height = 44; _placaMer.style.paddingLeft = 5; _placaMer.Add(Icone("b_of_reliq", 32, 0)); var l = Titulo("Mercador", 17, H("#fff1c8")); l.style.marginLeft = 6; l.pickingMode = PickingMode.Ignore; _placaMer.Add(l);
            Clica(_placaMer, () => AoAbrirLoja?.Invoke()); Ve(_placaMer, false); _raiz.Insert(_raiz.IndexOf(_livro), _placaMer);
        }
        static void Ficha2(VisualElement e) { e.style.backgroundColor = new Color(0.02f, 0.024f, 0.047f, 0.85f); Raio(e, 12); }

        // ---------- a tenda ----------
        VisualElement CamadaMer(string nome, float w, float h) { var e = Ignora(new VisualElement()); e.style.position = Position.Absolute; e.style.left = 0; e.style.top = 0; e.style.width = w; e.style.height = h; Troca(e, "b_mer_" + nome); _cenaMer.Add(e); return e; }
        public void AbreLoja(List<DadoOferta> ofertas, HashSet<string> vendidas, Func<float> fica)
        {
            Fecha(); _vivosMer.Clear(); _ficaMer = fica; _merT = 0; _merPulo = _merFala = 9; float larg = _empe ? Mathf.Min(414, _wl - 12) : Mathf.Min(780, _wl - 40), alto = _empe ? 164 : 236, w = _empe ? alto * 1200 / 420 : larg, h = w * 420 / 1200;
            _janela = _loja = Solto(_raiz, 0, 0, 0, 0); _loja.style.backgroundColor = new Color(0.03f, 0.03f, 0.08f, 0.6f); Meio(_loja); ClicaFundo(_loja, FechaLoja); var j = Caixa(new VisualElement(), H("#4a2436"), 18); j.style.width = larg; j.style.maxHeight = Length.Percent(94); j.style.overflow = Overflow.Hidden; j.RegisterCallback<ClickEvent>(e => e.StopPropagation()); _loja.Add(j);
            var topo = new VisualElement(); topo.style.height = alto; topo.style.flexShrink = 0; topo.style.overflow = Overflow.Hidden; topo.style.backgroundColor = H("#8c2f45"); topo.style.borderBottomWidth = 3; topo.style.borderBottomColor = Tinta; j.Add(topo);
            _cenaMer = Ignora(new VisualElement()); _cenaMer.style.position = Position.Absolute; _cenaMer.style.width = w; _cenaMer.style.height = h; _cenaMer.style.left = (larg - 4 - w) / 2; _cenaMer.style.bottom = 0; topo.Add(_cenaMer); CamadaMer("fundo", w, h); _corpoMer = CamadaMer("corpo", w, h); _olhosMer = CamadaMer("olhos", w, h); _bracoMer = CamadaMer("braco", w, h); CamadaMer("balcao", w, h);
            _olhosMer.style.transformOrigin = new TransformOrigin(w * 0.6912f, h * 0.3429f, 0); _bracoMer.style.transformOrigin = new TransformOrigin(w * 0.6229f, h * 0.5156f, 0);
            var t = Folga(Ignora(Solto(topo, _empe ? 10 : 16, _empe ? 10 : 14, Livre, Livre)), 13, 6); Ficha2(t); t.Add(Titulo("Mercador Viajante", _empe ? 22 : 29, H("#fff1c8")));
            var b = Folga(Caixa(Ignora(Solto(topo, _empe ? 12 : 18, _empe ? 56 : 78, Livre, Livre)), H("#fff8e6"), 14), 11, 8); b.style.maxWidth = _empe ? 142 : 210; b.Add(_falaMer = Texto(_e.D.falas[0], _empe ? 14 : 16, H("#2a1606")));
            var q = Folga(Ignora(Solto(topo, _empe ? 10 : 16, Livre, Livre, _empe ? 9 : 12)), 10, 4); Ficha2(q); q.Add(_tempoMer = Texto("", _empe ? 13 : 14, Color.white));
            var x = Meio(Caixa(Solto(topo, Livre, 10, 10, Livre), Rosa, 12)); x.style.width = x.style.height = 44; x.Add(Titulo("X", 20, Tinta)); Clica(x, FechaLoja);
            var moedas = Linha(j); moedas.style.flexShrink = 0; moedas.style.paddingLeft = 12; moedas.style.paddingTop = 10; _manaMer = Bolso(moedas, "i_mana", Verde); _fragMer = Bolso(moedas, "i_shard", H("#c79bff"));
            var l = new ScrollView(ScrollViewMode.Vertical); l.verticalScrollerVisibility = l.horizontalScrollerVisibility = ScrollerVisibility.Hidden; l.mouseWheelScrollSize = 220; var quadro = ComBarra(l); quadro.style.flexGrow = 0; j.Add(quadro); var g = l.contentContainer; g.style.flexDirection = FlexDirection.Row; g.style.flexWrap = Wrap.Wrap; g.style.justifyContent = Justify.SpaceBetween; g.style.paddingLeft = 12; g.style.paddingRight = 0; g.style.paddingTop = 10; g.style.paddingBottom = 6;
            for (int i = 0; i < ofertas.Count; i++) g.Add(CartaoOferta(ofertas[i], vendidas, _empe || (ofertas.Count % 2 == 1 && i == ofertas.Count - 1))); int filas = _empe ? ofertas.Count : (ofertas.Count + 1) / 2; quadro.style.height = Mathf.Min(filas * (AltoOferta + 10) + 14, _hl * 0.94f - alto - 58); quadro.style.flexShrink = 0; quadro.style.flexBasis = StyleKeyword.Auto; AtualizaLoja();
        }
        const float AltoOferta = 126;
        Label Bolso(VisualElement pai, string icone, Color cor) { var b = Caixa(new VisualElement(), Barra, 12); b.style.flexDirection = FlexDirection.Row; b.style.alignItems = Align.Center; b.style.height = 38; b.style.marginRight = 8; b.style.paddingRight = 12; b.Add(Icone(icone, 26, 5)); var l = Titulo("", 17, cor); b.Add(l); pai.Add(b); return l; }
        VisualElement CartaoOferta(DadoOferta o, HashSet<string> vendidas, bool inteiro)
        {
            var c = Caixa(new VisualElement(), CartaoAzul, 12); c.style.flexDirection = FlexDirection.Row; c.style.width = Length.Percent(inteiro ? 100 : 49.2f); c.style.height = AltoOferta; c.style.marginBottom = 10; c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; if (o.rara) c.style.borderLeftColor = c.style.borderRightColor = c.style.borderTopColor = c.style.borderBottomColor = Ouro;
            var p = Meio(new VisualElement()); p.style.width = 104; p.style.flexShrink = 0; p.style.overflow = Overflow.Hidden; p.style.borderRightWidth = 2; p.style.borderRightColor = Tinta; var cor = CorOferta[o.id]; p.style.backgroundColor = cor; Raios(p, Color.Lerp(cor, Color.white, 0.16f)); var ic = Icone("b_of_" + o.id, o.rara ? 80 : 88, 0); if (o.rara) ic.style.marginBottom = 18; p.Add(ic); if (o.rara) { var s = Folga(Ignora(Solto(p, 26, Livre, Livre, 5)), 10, 2); s.style.backgroundColor = Tinta; Raio(s, 10); s.Add(Titulo("Raro", 14, Ouro)); } c.Add(p);
            var t = Folga(new VisualElement(), 10, 8); t.style.flexGrow = 1; t.style.flexShrink = 1; t.style.flexBasis = 0; t.style.justifyContent = Justify.Center; c.Add(t); t.Add(Titulo(o.nome, _empe ? 18 : 20, H("#fff1c8"))); var tx = Texto("", 14, Claro); tx.style.marginTop = 2; tx.style.marginBottom = 7; t.Add(tx);
            var b = Meio(Caixa(new VisualElement(), CorMoeda("i_mana"), 12)); b.style.flexDirection = FlexDirection.Row; b.style.minHeight = 40; b.style.paddingLeft = b.style.paddingRight = 8; b.style.flexShrink = 0; var m = Disco(Economia.CustaFragmentos(o.id) ? "i_shard" : "i_mana", 28); m.style.marginRight = 6; b.Add(m); var v = Titulo("", 17, Tinta); b.Add(v); t.Add(b); Clica(b, () => AoComprarOferta?.Invoke(o));
            _vivosMer.Add(() => { bool foi = vendidas.Contains(o.id), serve = _e.OfertaServe(o.id); tx.text = _e.TextoOferta(o); Ve(m, !foi && serve); v.text = foi ? "Vendido" : !serve ? "Indisponível" : "Comprar " + Numeros.Fmt(_e.CustoOferta(o.id)); v.style.color = foi || !serve ? Ouro : Tinta; b.style.backgroundColor = foi || !serve ? H("#1c2033") : _e.PodeComprarOferta(o.id) ? Economia.CustaFragmentos(o.id) ? H("#ff8aa8") : CorMoeda("i_mana") : Apagado; ic.style.opacity = foi ? 0.35f : 1; p.style.unityBackgroundImageTintColor = foi ? Color.gray : Color.white; }); return c;
        }
        void AtualizaLoja() { _manaMer.text = Numeros.Fmt(_e.E.mana); _fragMer.text = Numeros.Fmt(_e.E.fragmentos); _tempoMer.text = "Vai embora em " + Numeros.Tempo(Math.Ceiling(Math.Max(0, _ficaMer()))); foreach (var v in _vivosMer) v(); }
        bool LojaAberta { get { return _loja != null && _loja == _janela; } }
        public void FechaLoja() { if (LojaAberta) Fecha(); _loja = null; }
        public void Vendeu(string id, string veio, string fala) { if (!LojaAberta) return; _falaMer.text = fala; _merFala = _merPulo = 0; Flutua(veio, new Vector2(_wl / 2 - 60, _hl * 0.42f), H("#ffd36a"), 28); _flutua.BringToFront(); AtualizaLoja(); }

        /// <param name="p">onde fica a etiqueta, em cima do mercador; fora da tela ela fica presa embaixo</param>
        public void PassoDaLoja(float dt, bool aqui, Vector3 p)
        {
            Ve(_placaMer, aqui); if (aqui) { _placaT += dt; bool fora = p.z <= 0 || p.x < 75 || p.x > LivreL - 75 || p.y < (_empe ? 150 : 90) || p.y > LivreA - 6; if (fora) { p.x = _empe ? LivreL - 80 : LivreL / 2; p.y = LivreA - (_empe ? 118 : 120); } float g = _placaT < 0.4f ? Mathf.Sin(_placaT / 0.4f * Mathf.PI * 0.72f) / 0.77f : 1; if ((TemPlaca || _gigVe) && !_empe && p.x < 310 && p.y < 330) p.x = 310; _placaMer.style.left = p.x - 69; _placaMer.style.top = p.y - 44; _placaMer.style.scale = new Scale(new Vector3(g, g, 1)); } else _placaT = 0;
            if (!LojaAberta) return; _tLoja += dt; if (_tLoja > 0.25f) { _tLoja = 0; AtualizaLoja(); } _merT += dt; _merPulo += dt; _merFala += dt;
            // de vez em quando ele acena com a moeda e pisca; quando vende, dá um pulinho
            float a = _merT % 6, gi = a > 3.7f && a < 5.6f ? Mathf.Sin((a - 3.7f) / 1.9f * Mathf.PI * 4) * 8 * (1 - (a - 3.7f) / 1.9f * 0.6f) : 0, pi = _merT % 4.3f; _bracoMer.style.rotate = new Rotate(Angle.Degrees(gi)); _olhosMer.style.scale = new Scale(new Vector3(1, pi > 4.05f && pi < 4.2f ? 0.08f : 1, 1));
            float y = _merPulo < 0.5f ? -8 * Mathf.Sin(_merPulo / 0.5f * Mathf.PI) : 0; foreach (var e in new[] { _corpoMer, _olhosMer, _bracoMer }) e.style.top = y; float f = _merFala < 0.3f ? 0.7f + _merFala : 1; _falaMer.parent.style.scale = new Scale(new Vector3(f, f, 1));
        }
    }
}
