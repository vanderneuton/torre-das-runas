using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // Atividades, Reino Vivo: vilarejos, reinos e a Fortaleza Sombria
    public partial class Interface
    {
        public Action<string> AoVerLugar; public Action<int> AoCrescerVila, AoReceberCarga, AoEntregarPedido, AoTrocarPedido; public Action<int, bool> AoPresentear; public Action AoAtacar; static readonly string[] AtivNome = { "Do dia", "Reino Vivo", "Festas" }, ReinoNome = { "Vilarejos", "Reinos", "Fortaleza" }; int _ativ, _reino; VisualElement _pontoRei, _sairReino, _cerco, _cercoCheio, _cercoVidas; Label _cercoT;
        /// <summary>Onde a câmera está agora ("" = na torre).</summary>
        public string LugarVisto { get; private set; } = ""; public bool VendoReino { get { return _aba == 7 && _ativ == 1; } } public float LivreParaTexto { get { return LivreL / 2; } }
        public void NoReino(string id) { LugarVisto = id; Ve(_sairReino, id != "" && !_emCerco); _assina = ""; }
        void Ativ(int n) { _ativ = n; _assina = ""; _lista.scrollOffset = Vector2.zero; Quantias(); Atualiza(); }
        public void AbreReino(string id) { int s = id == "fortaleza" ? 2 : _e.Reino(id) >= 0 ? 1 : 0; _reino = s; _ativ = 1; if (_aba != 7) Aba(7); Ativ(1); }
        void SalasDasAtividades()
        {
            for (int i = 0; i < AtivNome.Length; i++) { int k = i; bool on = i == _ativ; var b = Meio(Caixa(new VisualElement(), on ? Ouro : H("#2f6b4a"), 11)); b.style.flexGrow = 1; b.style.flexBasis = 0; b.style.marginLeft = b.style.marginRight = 3; b.style.height = 42; b.Add(Titulo(AtivNome[i], 16, on ? Tinta : Creme)); if (i == 1) { _pontoRei = Ponto(b); Ve(_pontoRei, _ativ != 1 && _e.ReinoAvisa); } Clica(b, () => Ativ(k)); _salas.Add(b); }
        }
        string AssinaDoReino()
        {
            string s = "R" + _reino + LugarVisto + _e.ReinoAberto + _e.ReinoAlcanca + _e.ReinosAbertos + _e.FortalezaAberta + _e.R.torres + _emCerco; if (_reino == 0) for (int i = 0; i < _e.R.vilas.Count; i++) { var v = _e.R.vilas[i]; s += "," + v.nivel + "." + v.carrocas + v.pedido + _e.PedidoPronto(i) + (v.pedido != "" && _e.PedidoPode(v.pedido)) + _e.FaltaNaVila(i); } if (_reino == 0) s += _e.R.sementes > 0; if (_reino == 1) for (int i = 0; i < _e.R.amigos.Count; i++) { var a = _e.R.amigos[i]; s += "," + a.coracoes + a.mana + a.fragmentos + (_e.FeitoDaMissao(i) >= _e.MetaDaMissao(i)) + _e.PedidoPode(_e.D.reinos[i].pedido); } return s;
        }
        void MontaReino()
        {
            var bar = Linha(_lista.contentContainer); bar.style.flexShrink = 0; bar.style.marginBottom = 10; for (int i = 0; i < 3; i++) { int k = i; bool on = i == _reino; var b = Meio(Caixa(new VisualElement(), on ? H("#7fe3a0") : H("#24503a"), 11)); b.style.flexGrow = 1; b.style.flexBasis = 0; b.style.marginLeft = b.style.marginRight = 2; b.style.height = 38; b.Add(Titulo(ReinoNome[i], 15, on ? Tinta : Creme)); Clica(b, () => { _reino = k; Ativ(1); }); bar.Add(b); }
            if (_reino == 0) Vilarejos(); else if (_reino == 1) Reinos(); else Fortaleza();
        }
        // cartão grande: foto do lugar como ele está no mapa, nome e medidor
        VisualElement CartaoLugar(string id, string foto, Color cor, string nome, int n, int max, bool coracao, bool apagado)
        {
            var c = Caixa(new VisualElement(), Cartao, 14); c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; c.style.marginBottom = 11; if (LugarVisto == id) c.style.borderLeftColor = c.style.borderRightColor = c.style.borderTopColor = c.style.borderBottomColor = Ouro; _lista.Add(c);
            var q = Meio(new VisualElement()); q.style.height = 186; q.style.flexShrink = 0; q.style.overflow = Overflow.Hidden; q.style.backgroundColor = cor; q.style.borderBottomWidth = 2; q.style.borderBottomColor = Tinta; Raios(q, Color.Lerp(cor, Color.white, 0.16f)); var im = Imagem(foto, 280, 175); if (apagado) im.style.opacity = 0.6f; q.Add(im); c.Add(q); { var b = Folga(Meio(Caixa(Solto(q, Livre, Livre, 8, 8), Azul, 11)), 12, 0); b.style.height = 34; b.Add(Titulo(LugarVisto == id ? "Voltar" : "Ver no mapa", 14, Creme)); Clica(b, () => AoVerLugar?.Invoke(id)); }
            var p = Folga(new VisualElement(), 12, 10); c.Add(p); var l = Linha(p); l.style.justifyContent = Justify.SpaceBetween; l.style.marginBottom = 5; var t = Titulo(nome, 20, Creme); t.style.flexShrink = 1; l.Add(t); var m = Linha(l); for (int i = 0; i < max; i++) { if (coracao) { var x = Icone("i_heart", 21, 0); if (i >= n) x.style.opacity = 0.22f; m.Add(x); } else { var x = Caixa(new VisualElement(), i < n ? Ouro : Tinta, 7); x.style.width = x.style.height = 15; x.style.marginLeft = 3; m.Add(x); } } return p;
        }
        VisualElement Faixinha(VisualElement p, bool ok, string titulo, string sub, out Label menor)
        {
            var f = Caixa(new VisualElement(), ok ? H("#24603f") : H("#1d2440"), 11); f.style.flexDirection = FlexDirection.Row; f.style.alignItems = Align.Center; f.style.justifyContent = Justify.SpaceBetween; f.style.marginTop = 7; f.style.paddingLeft = 10; f.style.paddingRight = 7; f.style.paddingTop = 6; f.style.paddingBottom = 6; f.style.minHeight = 48; p.Add(f);
            var t = new VisualElement(); t.style.flexShrink = 1; t.style.flexGrow = 1; t.style.flexBasis = 0; t.style.marginRight = 8; f.Add(t); if (titulo != "") t.Add(Texto(titulo, 14, Creme)); menor = Texto(sub, 13, Claro); if (sub != null) t.Add(menor); return f;
        }
        void Vilarejos()
        {
            if (!_e.ReinoAberto) Fechado("b_at_gar", "Vilarejos na névoa: o mago aprende a restaurá-los no Círculo Estelar " + Economia.CirculoDoReino + "."); string Min(string s) { return char.ToLowerInvariant(s[0]) + s.Substring(1); }
            for (int i = 0; i < _e.D.vilas.Length; i++)
            {
                int k = i; var V = _e.D.vilas[i]; var v = _e.R.vilas[i]; int n = v.nivel; var p = CartaoLugar(V.id, "b_vila_" + V.id + "_" + n, H(V.cor), V.nome, n, Economia.VilaMax, false, n == 0); p.Add(Texto((n > 0 ? "Manda " : "Está na névoa. Restaurada, manda ") + V.traz + ".", 14, Claro));
                if (n > 0)
                {
                    var f = Faixinha(p, v.carrocas > 0, v.carrocas > 0 ? v.carrocas + (v.carrocas > 1 ? " carroças na porta" : " carroça na porta") : "", "", out var tm); _vivos.Add(() => tm.text = v.carrocas >= Economia.CargaMax(v.nivel) ? "A estrada está cheia" : "Próxima carroça em " + Numeros.Tempo(Math.Ceiling(_e.EsperaDaCarroca(k)))); if (v.carrocas > 0) Botao2(f, () => "Receber", () => true, Botao, () => AoReceberCarga?.Invoke(k)).style.alignSelf = Align.Center;
                    if (V.id == "arqueiros") { Faixinha(p, false, "Flechas guardadas", "", out var fl); _vivos.Add(() => fl.text = _e.R.flechas + " de " + Economia.FlechasMax); } if (V.id == "moinho" && _e.R.sementes > 0) { Faixinha(p, false, "Sementes grátis", "", out var se); _vivos.Add(() => se.text = _e.R.sementes.ToString()); }
                    if (v.pedido == "") { Faixinha(p, false, "", "", out var pr); _vivos.Add(() => pr.text = "Próximo pedido em " + Numeros.Tempo(Math.Ceiling(Math.Max(1, v.proximo - _e.Agora)))); }
                    else { bool ok = _e.PedidoPronto(k), da = _e.PedidoPode(v.pedido) || ok; var P = _e.Pedido(v.pedido); var g = Faixinha(p, ok, "Pedido: " + Min(P.texto), "", out var an); _vivos.Add(() => an.text = (da ? _e.FeitoDoPedido(k) + " de " + P.n : "Ainda fechado neste Despertar") + ", paga 2 cargas"); if (ok) Botao2(g, () => "Entregar", () => true, Botao, () => AoEntregarPedido?.Invoke(k)).style.alignSelf = Align.Center; else Botao2(g, () => "Trocar", () => v.troca <= _e.Agora, Claro, () => AoTrocarPedido?.Invoke(k)).style.alignSelf = Align.Center; }
                }
                string fa = _e.FaltaNaVila(k); if (fa == "max") { var s = Centro(Titulo("Completa: " + Min(V.obra) + " de pé", 16, Ouro)); s.style.marginTop = 9; p.Add(s); }
                else if (fa != "") { var b = Botao2(p, () => fa, () => false, Botao, () => { }); b.style.alignSelf = Align.Stretch; b.style.marginTop = 9; }
                else { var b = Compra(p, "i_mana", () => (v.nivel > 0 ? "Crescer ao nível " + (v.nivel + 1) + "  " : "Restaurar  ") + Numeros.Fmt(_e.CustoDaVila(k)), () => _e.E.mana >= _e.CustoDaVila(k) && !B.Ativa, () => AoCrescerVila?.Invoke(k)); b.style.marginTop = 9; }
            }
        }
        void Reinos()
        {
            if (!_e.ReinosAbertos) { Fechado("i_heart", "Os reinos observam de longe. Leve os três vilarejos ao nível 3 para fazer amizade com eles."); return; }
            for (int i = 0; i < _e.D.reinos.Length; i++)
            {
                int k = i; var K = _e.D.reinos[i]; var a = _e.R.amigos[i]; int c = a.coracoes; var p = CartaoLugar(K.id, "b_praca_" + K.id + "_" + c, H(K.cor), K.nome, c, Economia.AmizadeMax, true, false); p.Add(Texto(K.ajudas[c], 14, Claro)); if (c >= Economia.AmizadeMax) { var s = Centro(Titulo("Amizade completa", 16, Ouro)); s.style.marginTop = 9; p.Add(s); continue; }
                void Presente(string nome, bool feito, string moeda, bool frag, Func<double> custo, Func<double> tenho) { var f = Faixinha(p, feito, nome, null, out var _); if (feito) f.Add(Titulo("Feito", 15, Cheia)); else if (!_e.ReinoAlcanca) f.Add(Texto("Círculo " + Economia.CirculoDoReino, 14, Claro)); else Compra(f, moeda, () => Numeros.Fmt(custo()), () => tenho() >= custo(), () => AoPresentear?.Invoke(k, frag)); }
                Presente("Presente de mana", a.mana, "i_mana", false, () => _e.PresenteMana(k), () => _e.E.mana); Presente("Presente de Fragmentos", a.fragmentos, "i_shard", true, () => _e.PresenteFragmentos(k, FragmentosPorAbate()), () => _e.E.fragmentos);
                bool ok = _e.FeitoDaMissao(k) >= _e.MetaDaMissao(k); var m = Faixinha(p, ok, K.missoes[c], ok || _e.PedidoPode(K.pedido) ? null : "Ainda fechado neste Despertar", out var _); if (ok) m.Add(Titulo("Feito", 15, Cheia)); else { var x = Titulo("", 15, Creme); m.Add(x); _vivos.Add(() => x.text = _e.FeitoDaMissao(k) + " de " + _e.MetaDaMissao(k)); }
            }
        }
        bool _ehNoite;
        void Fortaleza()
        {
            int s = _e.R.torres; bool fim = s >= 5; var p = CartaoLugar("fortaleza", "b_fort_" + s, fim ? H("#a87c24") : H("#5b2f7a"), fim ? "Fortaleza da Alvorada" : "Fortaleza Sombria", s, 5, false, false);
            if (fim) { p.Add(Texto("A névoa acabou! As hordas dão 10% mais Fragmentos para sempre. O Manto da Alvorada e a Coroa da Alvorada estão em Cosméticos.", 14, Claro)); var t = Centro(Titulo("As 5 torres foram vencidas", 16, Ouro)); t.style.marginTop = 9; p.Add(t); return; }
            p.Add(Texto("É de onde vem a névoa. São 5 torres, uma batalha para cada.", 14, Claro)); if (!_e.FortalezaAberta) { Faixinha(p, false, "Ainda fechada", "Tenha 3 corações com cada reino para eles ajudarem no ataque", out var _); return; }
            var d = Texto("O raio do cajado ataca a torre. Toque nos orbes antes que disparem: cada orbe tocado enfraquece a torre, cada disparo gasta uma proteção. O orbe dourado devolve uma.", 14, Creme); d.style.marginTop = 6; p.Add(d); Faixinha(p, false, _e.Protecoes + " proteções", "Mais 1 a cada 5 corações dos reinos", out var _); var b = Botao2(p, () => _emCerco ? "Batalha em andamento" : _ehNoite ? "Espere amanhecer" : "Atacar a torre " + (s + 1), () => !_emCerco && !_ehNoite && !B.Ativa, Botao, () => AoAtacar?.Invoke()); b.style.alignSelf = Align.Stretch; b.style.marginTop = 9;
        }

        // ---------- botão de voltar e a placa da batalha ----------
        bool _emCerco;
        void MontaPlacasDoReino()
        {
            _sairReino = Meio(Caixa(new VisualElement(), Botao, 12)); _sairReino.style.position = Position.Absolute; _sairReino.style.width = 220; _sairReino.style.height = 46; _sairReino.Add(Titulo("Voltar para a torre", 18, Tinta)); Clica(_sairReino, () => AoVerLugar?.Invoke("")); Ve(_sairReino, false); _raiz.Insert(_raiz.IndexOf(_livro), _sairReino);
            _cerco = Ignora(Caixa(new VisualElement(), Barra, 14)); _cerco.style.position = Position.Absolute; _cerco.style.width = 330; _cerco.style.paddingLeft = _cerco.style.paddingRight = 12; _cerco.style.paddingTop = 7; _cerco.style.paddingBottom = 9; var l = Linha(_cerco); l.style.justifyContent = Justify.SpaceBetween; l.Add(_cercoT = Titulo("", 19, Creme)); _cercoVidas = Linha(l); var f = Caixa(new VisualElement(), Tinta, 9); f.style.height = 20; f.style.marginTop = 5; f.style.overflow = Overflow.Hidden; _cercoCheio = new VisualElement(); _cercoCheio.style.height = Length.Percent(100); _cercoCheio.style.backgroundColor = H("#a04aff"); f.Add(_cercoCheio); _cerco.Add(f); var d = Centro(Texto("Toque nos orbes antes que disparem", 13, Claro)); d.style.marginTop = 5; _cerco.Add(d); Ve(_cerco, false); _raiz.Insert(_raiz.IndexOf(_livro), _cerco);
        }
        public void Cerco(bool on, int torre, int vidas, int max, float feito)
        {
            if (on != _emCerco) { _emCerco = on; _assina = ""; Ve(_cerco, on); Ve(_sairReino, LugarVisto != "" && !on); } if (!on) return; _cercoT.text = "Torre " + (torre + 1) + " de 5"; _cercoCheio.style.width = Length.Percent(feito * 100); _cercoVidas.Clear(); for (int i = 0; i < max; i++) { var x = Icone("i_shield", 24, 0); if (i >= vidas) x.style.opacity = 0.2f; _cercoVidas.Add(x); }
        }
        void PassoDoReino()
        {
            if (_pontoRei != null && _aba == 7) Ve(_pontoRei, _ativ != 1 && _e.ReinoAvisa); bool esconde = LugarVisto != ""; _cartaoCirculo.style.visibility = esconde ? Visibility.Hidden : Visibility.Visible; if (LugarVisto == "") return; _sairReino.style.left = LivreL / 2 - 110; _sairReino.style.top = LivreA - (_empe ? 64 : 66); _cerco.style.left = LivreL / 2 - 165; _cerco.style.top = _empe ? LivreA - 104 : 84;
        }
    }
}
