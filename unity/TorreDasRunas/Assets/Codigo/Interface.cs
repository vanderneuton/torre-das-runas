using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A tela: moedas, Círculo Estelar, painel com as abas e o toque na torre.</summary>
    public partial class Interface
    {
        static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        static readonly Color Tinta = H("#0b0d18"), Painel = H("#14283f"), Cartao = H("#1f4c72"), Creme = H("#f6ecd2"), Verde = H("#7fe3d4"), Ouro = H("#f7c23e"), Azul = H("#2f6d96"), Rosa = H("#ff8fa8"), Botao = H("#5fd6c3"), Apagado = H("#51707f"), Barra = H("#12152a");
        static readonly string[] AbaNome = { "Familiares", "Melhorias", "Batalha", "Colecionáveis", "Despertar", "Mascote", "Treinos", "Atividades", "Cosméticos" }, AbaIcone = { "i_ab_fam", "i_ab_upg", "i_ab_war", "i_ab_rel", "i_ab_awk", "i_ab_pet", "i_ab_tre", "i_ab_lib", "i_ab_cos" }; static readonly Color[] AbaCor = { H("#2f6c98"), H("#8a5a24"), H("#9a3442"), H("#8a6a1e"), H("#5b3a94"), H("#b0662a"), H("#2f8060"), H("#3f6f2f"), H("#a03a6a") };

        public Action<Vector2> AoTocar; public Action<float, float> AoArrastar; public Action<float> AoZoom; public Action<int, int> AoComprarFamiliar; public Action<DadoMelhoria> AoComprarMelhoria; public Action AoDespertar, AoSom, AoRecomecar, AoSair;
        public float Largura { get; private set; } public float Altura { get; private set; } // parte da tela coberta pelo painel
        public bool Arrastando { get { return _dedos.Count > 0 && _mexeu; } }

        readonly Economia _e; readonly PanelSettings _ps; readonly VisualElement _raiz, _palco, _livro, _topo, _abas, _cartaoCirculo, _barraCheia, _flutua; readonly ScrollView _lista; readonly Label _mana, _porSeg, _runas, _frag, _hora, _circulo, _bonus, _prox, _titulo, _resumo; readonly VisualElement _horaIcone, _qtds;
        readonly Font _fTitulo, _fTexto; readonly Dictionary<string, Texture2D> _icones = new Dictionary<string, Texture2D>(); int _aba, _qtd = 1; string _assina = ""; readonly List<Action> _vivos = new List<Action>(); VisualElement _janela; bool _empe;
        class Dedo { public Vector2 P, Ini; public float T; public bool Mexeu, Seguro; } readonly Dictionary<int, Dedo> _dedos = new Dictionary<int, Dedo>(); bool _mexeu; float _pinca, _pincaZoom; public Func<float> ZoomAtual;
        class Flut { public Label L; public float T = 9; public Vector2 P; } readonly Flut[] _fl = new Flut[24]; int _fi;

        public Interface(GameObject g, Economia e)
        {
            _e = e; _fTitulo = Resources.Load<Font>("Letras/LilitaOne"); _fTexto = Resources.Load<Font>("Letras/Nunito");
            var feito = Resources.Load<PanelSettings>("Tela"); _ps = feito != null ? UnityEngine.Object.Instantiate(feito) : ScriptableObject.CreateInstance<PanelSettings>(); if (_ps.themeStyleSheet == null) _ps.themeStyleSheet = Resources.Load<ThemeStyleSheet>("Tema"); _ps.scaleMode = PanelScaleMode.ConstantPixelSize;
            var tela = new GameObject("Tela"); tela.SetActive(false); tela.transform.SetParent(g.transform, false); var doc = tela.AddComponent<UIDocument>(); doc.panelSettings = _ps; tela.SetActive(true); _raiz = doc.rootVisualElement; _raiz.style.position = Position.Absolute; _raiz.style.left = _raiz.style.top = _raiz.style.right = _raiz.style.bottom = 0; Letra(_raiz, _fTexto); _raiz.style.color = Creme; _raiz.style.fontSize = 14;

            _palco = Solto(_raiz, 0, 0, 0, 0); _palco.pickingMode = PickingMode.Position; Toques();
            _flutua = Solto(_raiz, 0, 0, 0, 0); _flutua.pickingMode = PickingMode.Ignore; for (int i = 0; i < _fl.Length; i++) { var l = Titulo("", 22, Verde); l.style.position = Position.Absolute; l.pickingMode = PickingMode.Ignore; l.style.display = DisplayStyle.None; _flutua.Add(l); _fl[i] = new Flut { L = l }; }

            MontaEstrelas();
            // moedas: barra fixa, os números não empurram nada
            var moedas = Caixa(new VisualElement(), Barra, 12); moedas.style.position = Position.Absolute; moedas.style.left = 16; moedas.style.top = 16; moedas.style.height = 58; moedas.style.width = 398; moedas.style.flexDirection = FlexDirection.Row; moedas.style.alignItems = Align.Center; moedas.pickingMode = PickingMode.Ignore; _raiz.Add(moedas);
            moedas.Add(Icone("i_mana", 40, 7)); var cm = new VisualElement(); cm.style.width = 138; moedas.Add(cm); cm.Add(_mana = Titulo("0", 21, Verde)); cm.Add(_porSeg = Texto("", 13, Creme)); _runas = Moeda(moedas, "i_r1", Rosa); _frag = Moeda(moedas, "i_shard", H("#c79bff"));

            // hora do dia e ajustes
            _topo = new VisualElement(); _topo.style.position = Position.Absolute; _topo.style.flexDirection = FlexDirection.Row; _topo.pickingMode = PickingMode.Ignore; _raiz.Add(_topo); var hora = Caixa(new VisualElement(), Barra, 12); hora.style.flexDirection = FlexDirection.Row; hora.style.alignItems = Align.Center; hora.style.height = 44; hora.style.paddingLeft = hora.style.paddingRight = 10; hora.style.marginRight = 8; hora.Add(_horaIcone = Icone("i_sun", 26, 6)); hora.Add(_hora = Texto("", 14, Ouro)); _topo.Add(hora);
            var ben = Caixa(new VisualElement(), Barra, 12); ben.style.width = ben.style.height = 44; ben.style.marginRight = 8; ben.style.alignItems = Align.Center; ben.style.justifyContent = Justify.Center; ben.Add(Icone("i_spark", 30, 0)); Clica(ben, VeBencao); _topo.Add(ben);
            _botaoPresente = Caixa(new VisualElement(), H("#8a2f5a"), 12); _botaoPresente.style.width = _botaoPresente.style.height = 44; _botaoPresente.style.marginRight = 8; _botaoPresente.style.alignItems = Align.Center; _botaoPresente.style.justifyContent = Justify.Center; _botaoPresente.Add(Icone("i_gift", 34, 0)); Clica(_botaoPresente, VePresente); _topo.Add(_botaoPresente);
            var eng = Caixa(new VisualElement(), Barra, 12); eng.style.width = eng.style.height = 44; eng.style.alignItems = Align.Center; eng.style.justifyContent = Justify.Center; eng.Add(Icone("i_gear", 30, 0)); Clica(eng, Ajustes); _topo.Add(eng);

            // Círculo Estelar
            _cartaoCirculo = Caixa(new VisualElement(), Barra, 14); var cc = _cartaoCirculo; cc.style.position = Position.Absolute; cc.style.left = 16; cc.style.paddingLeft = cc.style.paddingRight = 14; cc.style.paddingTop = 10; cc.style.paddingBottom = 10; cc.pickingMode = PickingMode.Ignore; _raiz.Add(cc);
            var l1 = Linha(cc); l1.style.justifyContent = Justify.SpaceBetween; l1.Add(_circulo = Titulo("", 16, Creme)); var sel = Caixa(new VisualElement(), Ouro, 8); sel.style.paddingLeft = sel.style.paddingRight = 8; sel.style.flexShrink = 0; sel.Add(_bonus = Texto("", 14, Tinta)); l1.Add(sel);
            var trilho = Caixa(new VisualElement(), Tinta, 6); trilho.style.height = 13; trilho.style.marginTop = trilho.style.marginBottom = 8; _barraCheia = new VisualElement(); _barraCheia.style.height = Length.Percent(100); _barraCheia.style.backgroundColor = Verde; Raio(_barraCheia, 4); trilho.Add(_barraCheia); cc.Add(trilho); cc.Add(_prox = Texto("", 13, H("#c6cfe4")));

            MontaGuerra(); MontaCeu();

            // painel com as abas
            _livro = Caixa(new VisualElement(), Painel, 16); _livro.style.position = Position.Absolute; _livro.style.overflow = Overflow.Hidden; _raiz.Add(_livro);
            _abas = new VisualElement(); _abas.style.flexDirection = FlexDirection.Row; _abas.style.backgroundColor = Barra; _abas.style.height = 52; _abas.style.flexShrink = 0; _livro.Add(_abas);
            var cab = new VisualElement(); cab.style.flexShrink = 0; cab.style.paddingLeft = cab.style.paddingRight = 14; cab.style.paddingTop = 10; cab.style.paddingBottom = 10; _livro.Add(cab); _livro.userData = cab; cab.Add(_titulo = Titulo("", 24, Creme)); cab.Add(_resumo = Texto("", 14, Creme));
            _qtds = new VisualElement(); _qtds.style.flexDirection = FlexDirection.Row; _qtds.style.justifyContent = Justify.FlexEnd; _qtds.style.alignItems = Align.Center; _qtds.style.paddingTop = 10; _qtds.style.paddingRight = 12; _qtds.style.flexShrink = 0; _livro.Add(_qtds);
            _lista = new ScrollView(ScrollViewMode.Vertical); _lista.style.flexGrow = 1; _lista.verticalScrollerVisibility = ScrollerVisibility.Hidden; _lista.horizontalScrollerVisibility = ScrollerVisibility.Hidden; _lista.mouseWheelScrollSize = 220; _lista.contentContainer.style.paddingLeft = _lista.contentContainer.style.paddingRight = 12; _lista.contentContainer.style.paddingTop = _lista.contentContainer.style.paddingBottom = 10; _livro.Add(_lista);
            MontaPlacaMer(); MontaDuelo(); MontaPlacasDoReino(); MontaEtiqueta(); Aba(0); Tamanho();
        }

        // ---------- peças ----------
        Label Moeda(VisualElement pai, string icone, Color cor) { var r = new VisualElement(); r.style.width = 2; r.style.height = 40; r.style.backgroundColor = H("#2b3150"); pai.Add(r); pai.Add(Icone(icone, 28, 4)); var l = Titulo("0", 16, cor); l.style.width = 64; pai.Add(l); return l; }
        static void Letra(VisualElement e, Font f) { if (f != null) e.style.unityFontDefinition = FontDefinition.FromFont(f); }
        static void Raio(VisualElement e, float r) { e.style.borderTopLeftRadius = e.style.borderTopRightRadius = e.style.borderBottomLeftRadius = e.style.borderBottomRightRadius = r; }
        static T Caixa<T>(T e, Color cor, float raio) where T : VisualElement { e.style.backgroundColor = cor; Raio(e, raio); e.style.borderLeftWidth = e.style.borderRightWidth = e.style.borderTopWidth = 2; e.style.borderBottomWidth = 4; e.style.borderLeftColor = e.style.borderRightColor = e.style.borderTopColor = e.style.borderBottomColor = Tinta; return e; }
        static VisualElement Solto(VisualElement pai, float l, float t, float r, float b) { var e = new VisualElement(); e.style.position = Position.Absolute; if (!float.IsNaN(l)) e.style.left = l; if (!float.IsNaN(t)) e.style.top = t; if (!float.IsNaN(r)) e.style.right = r; if (!float.IsNaN(b)) e.style.bottom = b; pai.Add(e); return e; }
        static VisualElement Linha(VisualElement pai) { var e = new VisualElement(); e.style.flexDirection = FlexDirection.Row; e.style.alignItems = Align.Center; pai.Add(e); return e; }
        static Label Zera(Label l, float t, Color c) { l.style.fontSize = t; l.style.color = c; l.style.whiteSpace = WhiteSpace.Normal; l.style.marginLeft = l.style.marginRight = l.style.marginTop = l.style.marginBottom = 0; l.style.paddingLeft = l.style.paddingRight = l.style.paddingTop = l.style.paddingBottom = 0; return l; }
        Label Texto(string s, float t, Color c) { return Zera(new Label(s), t, c); }
        Label Titulo(string s, float t, Color c) { var l = Zera(new Label(s), t, c); Letra(l, _fTitulo); return l; }
        VisualElement Icone(string nome, float t, float dir) { var e = new VisualElement(); e.style.width = e.style.height = t; e.style.flexShrink = 0; e.style.marginLeft = dir; e.style.marginRight = dir; e.pickingMode = PickingMode.Ignore; Troca(e, nome); return e; }
        void Troca(VisualElement e, string nome) { if (!_icones.TryGetValue(nome, out var x)) _icones[nome] = x = Resources.Load<Texture2D>("Icones/" + nome); if (x != null) e.style.backgroundImage = new StyleBackground(x); }
        static void Clica(VisualElement e, Action a) { e.RegisterCallback<ClickEvent>(ev => { ev.StopPropagation(); a(); }); }
        /// <summary>Botão de compra: sempre com o ícone da moeda.</summary>
        VisualElement Compra(VisualElement pai, string moeda, Func<string> texto, Func<bool> pode, Action a)
        {
            var b = Caixa(new VisualElement(), Botao, 12); b.style.flexDirection = FlexDirection.Row; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.style.minHeight = 38; b.style.paddingRight = 12; b.style.paddingLeft = 4; b.style.flexShrink = 0; b.Add(Icone(moeda, 26, 4)); var l = Titulo("", 16, Tinta); b.Add(l); pai.Add(b); Clica(b, a);
            _vivos.Add(() => { l.text = texto(); b.style.backgroundColor = pode() ? Botao : Apagado; }); return b;
        }

        // ---------- tamanho da tela ----------
        int _w, _h;
        void Tamanho()
        {
            if (Screen.width == _w && Screen.height == _h) return; _w = Screen.width; _h = Screen.height; _empe = _w < _h * 0.85f; float s = _empe ? _w / 430f : Mathf.Max(0.75f, Mathf.Min(_h / 720f, _w / 1100f)); _ps.scale = s; float w = _w / s, h = _h / s;
            _wl = w; _hl = h; _escala = s;
            if (_empe) { float alto = h * 0.46f; _livro.style.left = 6; _livro.style.right = 6; _livro.style.width = StyleKeyword.Auto; _livro.style.top = StyleKeyword.Auto; _livro.style.bottom = 6; _livro.style.height = alto; Largura = 0; Altura = (alto + 6) / h; _topo.style.right = 16; _topo.style.top = 82; _topo.style.left = StyleKeyword.Auto; _cartaoCirculo.style.bottom = alto + 14; _cartaoCirculo.style.width = w - 32; }
            else { float larg = Mathf.Min(400, w * 0.36f); _livro.style.left = StyleKeyword.Auto; _livro.style.right = 16; _livro.style.width = larg; _livro.style.top = 16; _livro.style.bottom = 16; _livro.style.height = StyleKeyword.Auto; Largura = (larg + 16) / w; Altura = 0; _topo.style.left = StyleKeyword.Auto; _topo.style.right = larg + 32; _topo.style.top = 16; _cartaoCirculo.style.bottom = 16; _cartaoCirculo.style.width = Mathf.Min(460, w - larg - 48); }
            LugarDaGuerra();
        }

        // ---------- toque, arrasto e zoom ----------
        void Toques()
        {
            _palco.RegisterCallback<PointerDownEvent>(e => { Ponteiro = e.position; if (e.button > 0) return; _dedos[e.pointerId] = new Dedo { P = e.position, Ini = e.position, T = Time.unscaledTime }; _palco.CapturePointer(e.pointerId); if (_dedos.Count == 2) { _pinca = Distancia(); _pincaZoom = ZoomAtual != null ? ZoomAtual() : 0.62f; } });
            _palco.RegisterCallback<PointerMoveEvent>(e =>
            {
                Ponteiro = e.position;                 if (!_dedos.TryGetValue(e.pointerId, out var d)) return; Vector2 p = e.position, dif = p - d.P; d.P = p; if (!d.Mexeu && (p - d.Ini).magnitude > (e.pointerType == UnityEngine.UIElements.PointerType.touch ? 12 : 6)) d.Mexeu = true;
                if (_dedos.Count == 2) { float x = Distancia(); if (Mathf.Abs(x - _pinca) > 24) { foreach (var o in _dedos.Values) o.Mexeu = true; AoZoom?.Invoke(_pincaZoom * _pinca / Mathf.Max(1, x)); } return; }
                if (d.Mexeu && _dedos.Count == 1) { _mexeu = true; AoArrastar?.Invoke(dif.x, dif.y); }
            });
            _palco.RegisterCallback<PointerUpEvent>(e => { if (!_dedos.TryGetValue(e.pointerId, out var d)) return; Solta(e.pointerId); if (!d.Mexeu && !d.Seguro) AoTocar?.Invoke(e.position); });
            _palco.RegisterCallback<PointerCancelEvent>(e => Solta(e.pointerId));
            _palco.RegisterCallback<WheelEvent>(e => { if (ZoomAtual != null) AoZoom?.Invoke(ZoomAtual() * (e.delta.y > 0 ? 1.1f : 1 / 1.1f)); });
        }
        void Solta(int id) { _dedos.Remove(id); if (_palco.HasPointerCapture(id)) _palco.ReleasePointer(id); if (_dedos.Count == 0) _mexeu = false; }
        float Distancia() { Vector2 a = Vector2.zero, b = Vector2.zero; int i = 0; foreach (var d in _dedos.Values) { if (i == 0) a = d.P; else if (i == 1) b = d.P; i++; } return Mathf.Max(1, Vector2.Distance(a, b)); }
        public void Flutua(string s, Vector2 p) { Flutua(s, p, Verde, 22); }
        public void Flutua(string s, Vector2 p, Color cor, float t) { var f = _fl[_fi++ % _fl.Length]; f.T = 0; f.P = p + new Vector2(UnityEngine.Random.Range(-14f, 14f), -14); f.L.text = s; f.L.style.color = cor; f.L.style.fontSize = t; f.L.style.display = DisplayStyle.Flex; }

        // ---------- abas ----------
        void Aba(int n)
        {
            _aba = n; _abas.Clear(); for (int i = 0; i < AbaNome.Length; i++) { int k = i; bool on = i == n; var a = new VisualElement(); a.style.flexDirection = FlexDirection.Row; a.style.alignItems = Align.Center; a.style.justifyContent = Justify.Center; a.style.paddingLeft = a.style.paddingRight = 1; a.style.flexGrow = on ? 1.5f : 1; a.style.backgroundColor = on ? AbaCor[i] : Barra; a.style.borderTopLeftRadius = a.style.borderTopRightRadius = 12; a.Add(Icone(AbaIcone[i], on ? 38 : 30, 2)); if (i == 1) _pontoMel = Ponto(a); if (i == 3) _pontoRel = Ponto(a); if (i == 5) _pontoPet = Ponto(a); if (i == 7) _pontoAti = Ponto(a); if (i == 8) _pontoCos = Ponto(a); Clica(a, () => Aba(k)); _abas.Add(a); }
            ((VisualElement)_livro.userData).style.backgroundColor = AbaCor[n]; _titulo.text = AbaNome[n]; _assina = ""; _lista.scrollOffset = Vector2.zero; Quantias(); Atualiza();
        }
        VisualElement Ponto(VisualElement a) { var p = Ignora(Solto(a, float.NaN, 6, 4, float.NaN)); p.style.width = p.style.height = 12; p.style.backgroundColor = H("#ff5a5a"); Raio(p, 6); return p; }
        void Quantias()
        {
            _qtds.Clear(); Salas(); bool af = _e.Nivel("autofam") > 0, am = _e.Nivel("autoupg") > 0; _qtds.style.display = _aba == 0 || (_aba == 1 && _sala == 0 && am) ? DisplayStyle.Flex : DisplayStyle.None; if (_aba == 1) { if (am) BotaoAuto(_e.E.autoMel ? "Compra sozinho: ligado" : "Compra sozinho: desligado", _e.E.autoMel, () => { _e.E.autoMel = !_e.E.autoMel; Quantias(); }); return; } if (_aba != 0) return; if (af) BotaoAuto(_e.E.autoFam ? "Sozinho: sim" : "Sozinho: não", _e.E.autoFam, () => { _e.E.autoFam = !_e.E.autoFam; Quantias(); });
            var l = Texto("Comprar", 14, Creme); l.style.marginRight = 8; _qtds.Add(l); foreach (var q in new[] { 1, 10, 0 }) { int k = q; var b = Caixa(new VisualElement(), q == _qtd ? Ouro : Azul, 10); b.style.minWidth = 48; b.style.height = 36; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.style.paddingLeft = b.style.paddingRight = 8; b.style.marginLeft = 6; b.Add(Texto(q == 0 ? "Máx" : "×" + q, 15, q == _qtd ? Tinta : Creme)); Clica(b, () => { _qtd = k; Quantias(); Atualiza(); }); _qtds.Add(b); } }
        int Quantos(int i) { return Math.Max(1, _qtd == 0 ? _e.Maximo(i) : Math.Min(_qtd, _e.LimiteDeFamiliares - _e.E.familiares[i])); }

        string IconeDe(DadoMelhoria m) { return m.id.StartsWith("selo", StringComparison.Ordinal) ? "b_trofeu" : m.gens != null && m.gens.Length > 0 ? "fam_" + m.gens[0] : m.id.StartsWith("pf_", StringComparison.Ordinal) ? "b_peixe_" + m.id.Substring(3, m.id.Length - 4) : m.tipo == "click" ? "i_hand" : m.tipo == "reso" ? "i_orb" : m.tipo == "swarm" ? "fam_faisca" : IconeDeBatalha(m.tipo); }
        // melhoria de outro caminho não aparece
        bool Falta(DadoMelhoria m) { return !_e.Tem(m.id) && (m.caminho == "" || m.caminho == _e.E.caminho); }
        List<DadoMelhoria> Abertas() { var l = new List<DadoMelhoria>(); foreach (var m in _e.D.melhorias) if (Falta(m) && _e.Liberada(m)) l.Add(m); l.Sort((a, b) => _e.Custo(a).CompareTo(_e.Custo(b))); return l; }
        VisualElement CartaoDe(string icone, Color cor, out VisualElement corpo)
        {
            var c = Caixa(new VisualElement(), Cartao, 12); c.style.flexDirection = FlexDirection.Row; c.style.marginBottom = 9; c.style.overflow = Overflow.Hidden; c.style.minHeight = 92; c.style.flexShrink = 0; var r = new VisualElement(); r.style.width = 74; r.style.flexShrink = 0; r.style.backgroundColor = cor; r.style.alignItems = Align.Center; r.style.justifyContent = Justify.Center; r.style.borderRightWidth = 2; r.style.borderRightColor = Tinta; r.Add(Icone(icone, 64, 0)); c.Add(r);
            corpo = new VisualElement(); corpo.style.flexGrow = 1; corpo.style.flexShrink = 1; corpo.style.flexBasis = 0; corpo.style.paddingLeft = corpo.style.paddingRight = 10; corpo.style.paddingTop = 8; corpo.style.paddingBottom = 8; c.Add(corpo); return c;
        }
        static readonly Color[] Fundos = { H("#c98a2b"), H("#8a56b8"), H("#3f7fbf"), H("#8088b0"), H("#c4522e"), H("#4f8f8a"), H("#4a62b8"), H("#3b3f86"), H("#b8562a"), H("#8f7a3a"), H("#4f8a3a"), H("#8a7060"), H("#7a3f8f"), H("#a03838") };

        void MontaFamiliares()
        {
            for (int i = 0; i < _e.D.familiares.Length; i++)
            {
                int k = i; var f = _e.D.familiares[i]; if (!_e.Aberto(i)) { var x = CartaoDe("fam_" + f.id, H("#2a3350"), out var cx); x.style.opacity = 0.75f; cx.style.justifyContent = Justify.Center; cx.Add(Titulo("Próximo familiar", 16, Creme)); cx.Add(Texto("Invoque " + _e.D.familiares[i - 1].nome + " para abrir.", 14, Creme)); _lista.Add(x); break; }
                var c = CartaoDe("fam_" + f.id, Fundos[i % Fundos.Length], out var corpo); _lista.Add(c); var a = Linha(corpo); a.style.justifyContent = Justify.SpaceBetween; a.style.alignItems = Align.FlexStart; var nome = Titulo(f.nome, 17, Creme); nome.style.flexShrink = 1; a.Add(nome); var n = Titulo("", 19, Creme); n.style.marginLeft = 8; a.Add(n); var cada = Texto("", 14, H("#a9e8ff")); cada.style.marginBottom = 6; corpo.Add(cada);
                if (!_e.Cabe(k)) { var fe = Texto("Precisa de mais espaço: expansão " + _e.Expansao(f.castelo).nome + ".", 14, Ouro); fe.style.marginBottom = 6; corpo.Add(fe); Botao2(corpo, () => "Ver o castelo", () => true, Ouro, () => { _sala = 1; Aba(1); }); _vivos.Add(() => { n.text = _e.E.familiares[k].ToString(); cada.text = Numeros.Fmt2(_e.ManaDe(k)) + " mana/s cada"; }); continue; }
                var b = Compra(corpo, "i_mana", () => _e.E.familiares[k] >= _e.LimiteDeFamiliares ? "Cheio neste desafio" : (Quantos(k) > 1 ? "Invocar " + Quantos(k) + " por " : "Invocar ") + Numeros.Fmt(_e.Custo(k, Quantos(k))), () => _e.E.familiares[k] < _e.LimiteDeFamiliares && _e.E.mana >= _e.Custo(k, Quantos(k)), () => AoComprarFamiliar?.Invoke(k, Quantos(k))); b.style.alignSelf = Align.FlexEnd; _vivos.Add(() => { n.text = _e.E.familiares[k].ToString(); cada.text = Numeros.Fmt2(_e.ManaDe(k)) + " mana/s cada"; });
            }
        }
        void MontaMelhorias()
        {
            MontaCaminho(); var abertas = Abertas(); if (abertas.Count == 0) _lista.Add(Texto("Nenhuma melhoria pronta agora. Veja abaixo o que abre as próximas.", 14, Creme));
            for (int i = 0; i < abertas.Count && i < 40; i++) { var m = abertas[i]; var c = CartaoDe(IconeDe(m), H("#8a5a24"), out var corpo); _lista.Add(c); corpo.Add(Titulo(m.nome, 16, Creme)); var d = Texto(m.desc, 14, H("#dfeaf4")); d.style.marginBottom = 6; corpo.Add(d); var b = Compra(corpo, "i_mana", () => "Melhorar " + Numeros.Fmt(_e.Custo(m)), () => _e.E.mana >= _e.Custo(m), () => AoComprarMelhoria?.Invoke(m)); b.style.alignSelf = Align.FlexEnd; }
            int q = 0; foreach (var m in _e.D.melhorias) { if (!Falta(m) || _e.Liberada(m)) continue; if (q == 0) { var t = Titulo("Próximas", 17, Ouro); t.style.marginTop = 6; t.style.marginBottom = 6; _lista.Add(t); } if (q++ >= 6) break; var c = CartaoDe(IconeDe(m), H("#2a3350"), out var corpo); c.style.opacity = 0.8f; _lista.Add(c); corpo.Add(Titulo(m.nome, 16, Creme)); corpo.Add(Texto(m.desc, 14, H("#dfeaf4"))); corpo.Add(Texto(m.req, 13, Ouro)); }
        }
        void MontaDespertar()
        {
            var c = Caixa(new VisualElement(), H("#3a2766"), 14); c.style.paddingLeft = c.style.paddingRight = 14; c.style.paddingTop = 14; c.style.paddingBottom = 14; _lista.Add(c); c.style.overflow = Overflow.Hidden; c.style.paddingTop = 0; c.style.flexShrink = 0; var ic = Meio(new VisualElement()); ic.style.height = 128; ic.style.marginLeft = ic.style.marginRight = -14; ic.style.overflow = Overflow.Hidden; ic.style.flexShrink = 0; ic.style.borderBottomWidth = 2; ic.style.borderBottomColor = Tinta; ic.Add(Imagem("b_camara", 414, 130)); c.Add(ic);
            var g = Titulo("", 20, Rosa); g.style.unityTextAlign = TextAnchor.MiddleCenter; g.style.marginTop = 8; c.Add(g); var d = Texto("", 14, Creme); d.style.marginTop = 8; d.style.marginBottom = 12; c.Add(d);
            Compra(c, "i_r1", () => "Despertar", () => _e.RunasAoDespertar > 0, () => { if (_e.RunasAoDespertar > 0) Confirma(); });
            var mk = Texto("", 15, Ouro); mk.style.marginTop = 10; mk.style.unityTextAlign = TextAnchor.MiddleCenter; c.Add(mk);
            var ar = Caixa(new VisualElement(), H("#2b3a78"), 14); ar.style.marginTop = 12; ar.style.paddingLeft = ar.style.paddingRight = 14; ar.style.paddingTop = ar.style.paddingBottom = 12; ar.style.flexShrink = 0; _lista.Add(ar); var al = Linha(ar); al.Add(Icone("b_aw_arvore", 78, 0)); var at = new VisualElement(); at.style.marginLeft = 10; at.style.flexGrow = 1; at.style.flexShrink = 1; at.style.flexBasis = 0; al.Add(at); at.Add(Titulo("Árvore Rúnica", 19, Creme)); var av = Texto("", 14, Creme); at.Add(av); Escolha(ar, "Abrir a árvore", Botao, AbreArvore); Ceu(); Desafios();
            var h = Texto("", 14, Creme); h.style.marginTop = 14; _lista.Add(h);
            _vivos.Add(() => { int pa = _e.ParaAprender; av.text = Runas(_e.RunasLivres) + " para gastar" + (pa > 0 ? "\n" + pa + (pa == 1 ? " nó liberado" : " nós liberados") : ""); mk.text = _e.MarcoPronto ? "Este Despertar abre o Marco " + (_e.Marco + 1) + " da árvore!" : ""; Ve(mk, mk.text != ""); double r = _e.RunasAoDespertar; g.text = r > 0 ? "+" + Numeros.Inteiro(r) + (r == 1 ? " runa" : " runas") : "Ainda não há runas"; d.text = r > 0 ? "A torre recomeça do chão, e as runas ficam para sempre. Cada runa dá +" + _e.PorRuna + "% de mana, mesmo depois de gasta na árvore. Próxima runa com " + Numeros.Fmt(_e.ManaDaRuna(_e.RunasDe(_e.E.manaTorre) + 1)) + " de mana." : "Junte " + Numeros.Fmt(1e7) + " de mana nesta torre para despertar. Você juntou " + Numeros.Fmt(_e.E.manaTorre) + "."; h.text = "Runas ganhas: " + Numeros.Inteiro(_e.E.runas) + " (+" + Numeros.Inteiro(_e.E.runas * _e.PorRuna) + "% de mana)\nDespertares: " + _e.E.despertares + "\nMana de todas as torres: " + Numeros.Fmt(_e.E.manaTotal); });
        }

        // ---------- janelas ----------
        VisualElement Janela(string titulo, string texto)
        {
            Fecha(); _janela = Solto(_raiz, 0, 0, 0, 0); _janela.style.backgroundColor = new Color(0.03f, 0.03f, 0.08f, 0.6f); _janela.style.alignItems = Align.Center; _janela.style.justifyContent = Justify.Center; var j = Caixa(new VisualElement(), Painel, 16); j.style.width = 380; j.style.maxWidth = Length.Percent(92); j.style.paddingLeft = j.style.paddingRight = 20; j.style.paddingTop = 18; j.style.paddingBottom = 18; _janela.Add(j); var t = Titulo(titulo, 24, Ouro); t.style.unityTextAlign = TextAnchor.MiddleCenter; j.Add(t); if (texto != "") { var l = Texto(texto, 16, Creme); l.style.unityTextAlign = TextAnchor.MiddleCenter; l.style.marginTop = 10; j.Add(l); } return j;
        }
        /// <summary>A tecla M mudou o som com as Configurações abertas?</summary>
        public void SomMudou() { if (_ajustes && _janela != null) Ajustes(); } bool _ajustes;
        void Fecha() { _ajustes = false; if (_janela != null) { _janela.RemoveFromHierarchy(); _janela = null; } }
        void Escolha(VisualElement j, string s, Color c, Action a) { var b = Caixa(new VisualElement(), c, 12); b.style.marginTop = 12; b.style.height = 46; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.Add(Titulo(s, 18, c == Azul ? Creme : Tinta)); Clica(b, a); j.Add(b); }
        void Confirma() { double r = _e.RunasAoDespertar; var j = Janela("Despertar?", "Você ganha " + Numeros.Inteiro(r) + (r == 1 ? " runa" : " runas") + ". Mana, familiares, melhorias, castelo e cajado desta torre recomeçam, e também os Fragmentos, os feitiços e as melhorias da batalha. A árvore, as relíquias, o bestiário, a raposa e a mesa de fusão ficam; os treinos recomeçam." + (_e.E.desafio.proximo != "" ? "\nA nova torre começa com o desafio " + _e.DesafioDe(_e.E.desafio.proximo).nome + "." : "")); Escolha(j, "Despertar", Botao, () => { Fecha(); AoDespertar?.Invoke(); }); Escolha(j, "Ainda não", Azul, Fecha); }
        public Func<bool> SomLigado;
        /// <summary>Volumes de 0 a 100: 0 = geral, 1 = música, 2 = efeitos. O segundo aviso diz se o dedo já soltou.</summary>
        public Func<int, int> VolumeDe; public Action<int, int, bool> AoVolume;
        // barra que se arrasta para mudar o volume
        void Regula(VisualElement j, string nome, int q)
        {
            var linha = Fila(j); linha.style.marginTop = 14; linha.style.justifyContent = Justify.SpaceBetween; var valor = Texto("", 16, Creme); linha.Add(Texto(nome, 16, Creme)); linha.Add(valor);
            var toque = new VisualElement(); toque.style.height = 30; toque.style.justifyContent = Justify.Center; j.Add(toque); var cheia = Trilho(toque, Ouro); var bola = Caixa(Solto(toque, 0, 3, float.NaN, float.NaN), Creme, 12); bola.style.width = bola.style.height = 24; bola.style.marginLeft = -12; bola.pickingMode = PickingMode.Ignore; int dedo = -1;
            void Mostra() { int v = VolumeDe(q); valor.text = v + "%"; cheia.style.width = Length.Percent(v); bola.style.left = Length.Percent(v); }
            void Poe(float x, bool fim) { float l = toque.contentRect.width; if (l <= 1) return; AoVolume?.Invoke(q, Mathf.RoundToInt(Mathf.Clamp01(x / l) * 100), fim); Mostra(); }
            toque.RegisterCallback<PointerDownEvent>(e => { e.StopPropagation(); if (dedo >= 0 || e.button > 0) return; dedo = e.pointerId; toque.CapturePointer(dedo); Poe(e.localPosition.x, false); });
            toque.RegisterCallback<PointerMoveEvent>(e => { if (e.pointerId == dedo) Poe(e.localPosition.x, false); });
            toque.RegisterCallback<PointerUpEvent>(e => { if (e.pointerId != dedo) return; toque.ReleasePointer(dedo); dedo = -1; Poe(e.localPosition.x, true); }); toque.RegisterCallback<PointerCancelEvent>(e => dedo = -1); Mostra();
        }
        void Ajustes() { var j = Janela("Configurações", ""); _ajustes = true; Escolha(j, SomLigado != null && SomLigado() ? "Som ligado (tecla M)" : "Som desligado (tecla M)", Azul, () => { AoSom?.Invoke(); Ajustes(); }); if (VolumeDe != null) { Regula(j, "Volume geral", 0); Regula(j, "Música", 1); Regula(j, "Efeitos", 2); } Escolha(j, "Recomeçar do zero", Azul, () => { var k = Janela("Apagar tudo?", "Todo o progresso desta versão será apagado, até as runas."); Escolha(k, "Apagar e recomeçar", Rosa, () => { Fecha(); AoRecomecar?.Invoke(); }); Escolha(k, "Voltar", Azul, Ajustes); }); Escolha(j, "Salvar e sair", Azul, () => AoSair?.Invoke()); Escolha(j, "Continuar", Botao, Fecha); }
        public void Volta(double ganho, double seg, Batalha.Vigia v) { string h = v.Vencidas > 0 ? "\nA torre venceu " + v.Vencidas + (v.Vencidas == 1 ? " horda" : " hordas") + " sozinha, até a horda " + v.Ultima + ", e juntou " + Numeros.Fmt(v.Fragmentos) + " Fragmentos." : ""; if (h != "" && v.Parou == "forte") h += " A horda " + _e.E.horda + " é forte demais para ela sozinha."; var j = Janela("A torre trabalhou!", "Você ficou fora por " + Numeros.Tempo(seg) + ". Os familiares juntaram " + Numeros.Fmt(ganho) + " de mana." + h); Escolha(j, "Continuar", Botao, Fecha); }

        // ---------- atualização ----------
        public void Hora(bool noite, float falta) { _ehNoite = noite; if (B != null && B.Ativa) { Troca(_horaIcone, "i_skull"); _hora.text = B.Faltam == 1 ? "Falta 1 inimigo" : "Faltam " + B.Faltam + " inimigos"; return; } Troca(_horaIcone, noite ? "i_moon" : "i_sun"); string tempo = noite ? "" : _e.NomeDoClima; _hora.text = tempo != "" ? tempo + (_e.Clima == "arcoiris" ? " · " + Mathf.CeilToInt((float)_e.FaltaClima) + "s" : (Screen.width / Escala * (1 - Largura) < 700 ? " · " : " · noite em ") + Mathf.CeilToInt(falta) + "s") : noite ? "Amanhece em " + Mathf.CeilToInt(falta) + "s" : "Anoitece em " + Mathf.CeilToInt(falta) + "s"; }
        public void Passo(float dt) { Tamanho(); PassoDaGuerra(dt); PassoDoCeu(dt); PassoDaArvore(dt); PassoDaRaposa(dt); PassoDoPresente(dt); PassoDoReino(); PassoDosDesafios(); foreach (var f in _fl) if (f.T < 1) { f.T += dt / 0.9f; if (f.T >= 1) { f.L.style.display = DisplayStyle.None; continue; } f.L.style.left = f.P.x - 20; f.L.style.top = f.P.y - 60 * f.T; f.L.style.opacity = Mathf.Min(1, (1 - f.T) * 2.5f); } }
        public void Atualiza()
        {
            // só refaz os cartões quando muda o que está à venda; os números mudam no lugar
            string s = _aba.ToString(); if (_aba == 0) { for (int i = 0; i < _e.D.familiares.Length; i++) s += !_e.Aberto(i) ? "0" : _e.Cabe(i) ? "1" : "2"; } else if (_aba == 1) { s += AssinaDaSala(); if (_sala == 0) foreach (var m in Abertas()) s += m.id + ","; s += "|" + _e.E.melhorias.Count + _e.E.caminho + _e.CaminhoAparece + _e.CaminhoAberto; } else if (_aba == 3) s += AssinaDaColecao(); else if (_aba == 2) s += AssinaDaBatalha(); else if (_aba == 5) s += AssinaDaRaposa(); else if (_aba == 6) s += AssinaDosTreinos(); else if (_aba == 7) s += _ativ == 1 ? AssinaDoReino() : _ativ == 2 ? AssinaDasFestas() : AssinaDasAtividades(); else if (_aba == 8) s += AssinaDasRoupas(); else if (_aba == 4) s += AssinaDoDespertar();
            if (s != _assina) { _assina = s; var o = _lista.scrollOffset; _lista.Clear(); _vivos.Clear(); if (_aba == 0) MontaFamiliares(); else if (_aba == 1) MontaSala(); else if (_aba == 2) MontaBatalha(); else if (_aba == 3) MontaColecao(); else if (_aba == 5) MontaRaposa(); else if (_aba == 6) MontaTreinos(); else if (_aba == 7) { if (_ativ == 1) MontaReino(); else if (_ativ == 2) MontaFestas(); else MontaAtividades(); } else if (_aba == 8) MontaRoupas(); else MontaDespertar(); _lista.scrollOffset = o; }
            PontosDaMelhoria(); if (_pontoCos != null) Ve(_pontoCos, _roupaNova && _aba != 8); if (_pontoRel != null) Ve(_pontoRel, _e.E.reliquiaNova && _aba != 3); if (_pontoPet != null) Ve(_pontoPet, _aba != 5 && _e.Voltou(Relogio())); if (_pontoAti != null) Ve(_pontoAti, _aba != 7 && (_e.ReinoAvisa || _e.TarefaPronta || _e.ContratoOferta != null || (_e.JardimAberto && _e.Prontas > 0))); AtualizaArvore(); foreach (var v in _vivos) v(); double mps = _e.ManaPorSegundo; _mana.text = Numeros.Fmt(_e.E.mana); _porSeg.text = "+" + Numeros.Fmt2(mps) + "/s"; _runas.text = Numeros.Fmt(_e.RunasLivres); _frag.text = Numeros.Fmt(_e.E.fragmentos); int total = 0; foreach (int q in _e.E.familiares) total += q;
            _resumo.text = _aba == 0 ? total + (total == 1 ? " familiar" : " familiares") + " · " + Numeros.Fmt2(mps) + " mana/s" : _aba == 1 && _sala == 1 ? "Mais espaço dentro da muralha" : _aba == 1 && _sala == 2 ? "O cajado que move toda a torre" : _aba == 1 && _sala == 3 ? _e.E.mesa.feitas + (_e.E.mesa.feitas == 1 ? " fusão feita" : " fusões feitas") : _aba == 1 ? _e.E.melhorias.Count + (_e.E.melhorias.Count == 1 ? " melhoria feita" : " melhorias feitas") + " · toque " + Numeros.Fmt2(_e.ManaPorToque) : _aba == 2 ? (_e.HordasAbertas ? "Horda " + _e.E.horda + " · nível " + (B != null ? B.Nivel : 1) : "As hordas ainda não chegaram") : _aba == 3 ? _e.ReliquiasAchadas + " de " + _e.D.reliquias.Length + " relíquias achadas" : _aba == 5 ? _e.D.raposas[_e.Estagio].nome + " · nível " + _e.NivelRaposa : _aba == 6 ? "Um arquimago também precisa de exercício" : _aba == 7 ? _ativ == 1 ? "Vilarejos, reinos e a Fortaleza Sombria" : _ativ == 2 ? "A torre foi convidada para todas" : "O que fazer em volta da torre" : _aba == 8 ? "Roupas para o mago e para a raposa" : "Troque esta torre por runas eternas";
            int c = _e.Circulo; double a = Economia.ManaDoCirculo(c), b = Economia.ManaDoCirculo(c + 1); _circulo.text = "Círculo " + (c + 1) + " · " + _e.NomeDoCirculo; _bonus.text = "+" + c * 10 + "%"; _barraCheia.style.width = Length.Percent(Mathf.Clamp01((float)((_e.E.manaTorre - a) / (b - a))) * 100); double falta = b - _e.E.manaTorre; _prox.text = "Próximo círculo com " + Numeros.Fmt(b) + " de mana" + (mps > 0 ? " (cerca de " + Numeros.Tempo(falta / mps) + ")" : "");
        }
    }
}
