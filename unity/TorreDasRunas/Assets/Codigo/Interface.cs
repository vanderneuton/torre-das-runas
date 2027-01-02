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
        static readonly Color Tinta = H("#0b0d18"), Painel = H("#14283f"), CartaoAzul = H("#1f4c72"), Creme = H("#f6ecd2"), Verde = H("#7fe3d4"), Ouro = H("#f7c23e"), Azul = H("#2f6d96"), Rosa = H("#ff8fa8"), Botao = H("#8f5cf5"), Apagado = H("#8288a6"), Barra = H("#12152a");
        static readonly string[] AbaNome = { "Familiares", "Melhorias", "Batalha", "Colecionáveis", "Despertar", "Mascote", "Treinos", "Atividades", "Cosméticos" }, AbaIcone = { "b_aba_fam", "b_aba_upg", "b_aba_war", "b_aba_rel", "b_aba_awk", "b_aba_pet", "b_aba_tre", "b_aba_lib", "b_aba_cos" };

        public Action<Vector2> AoTocar; public Action<float, float> AoArrastar; public Action<float> AoZoom; public Action<int, int> AoComprarFamiliar; public Action<DadoMelhoria> AoComprarMelhoria; public Action AoDespertar, AoSom, AoRecomecar, AoSair;
        public float Largura { get; private set; } public float Altura { get; private set; } // parte da tela coberta pelo painel
        public bool Arrastando { get { return _dedos.Count > 0 && _mexeu; } }

        readonly Economia _e; readonly PanelSettings _ps; readonly VisualElement _raiz, _palco, _livro, _topo, _abas, _cartaoCirculo, _barraCheia, _flutua; readonly ScrollView _lista; readonly Label _mana, _porSeg, _runas, _frag, _hora, _circulo, _bonus, _prox, _resumo; readonly VisualElement _horaIcone, _qtds;
        readonly Font _fTitulo, _fTexto; readonly Dictionary<string, Texture2D> _icones = new Dictionary<string, Texture2D>(); int _aba, _qtd = 1; string _assina = ""; readonly List<Action> _vivos = new List<Action>(); VisualElement _janela; bool _empe;
        class Dedo { public Vector2 P, Ini; public float T; public bool Mexeu, Seguro; } readonly Dictionary<int, Dedo> _dedos = new Dictionary<int, Dedo>(); bool _mexeu; float _pinca, _pincaZoom; public Func<float> ZoomAtual;
        class Flut { public Label L; public float T = 9; public Vector2 P; } readonly Flut[] _fl = new Flut[24]; int _fi;

        public Interface(GameObject g, Economia e)
        {
            _e = e; _fTitulo = Resources.Load<Font>("Letras/LilitaOne"); _fTexto = Resources.Load<Font>("Letras/Nunito"); if (_e.OLivro == null) _e.OLivro = JsonUtility.FromJson<LivroDaTorre>(Resources.Load<TextAsset>("historia").text);
            var feito = Resources.Load<PanelSettings>("Tela"); _ps = feito != null ? UnityEngine.Object.Instantiate(feito) : ScriptableObject.CreateInstance<PanelSettings>(); if (_ps.themeStyleSheet == null) _ps.themeStyleSheet = Resources.Load<ThemeStyleSheet>("Tema"); _ps.scaleMode = PanelScaleMode.ConstantPixelSize;
            var tela = new GameObject("Tela"); tela.SetActive(false); tela.transform.SetParent(g.transform, false); var doc = tela.AddComponent<UIDocument>(); doc.panelSettings = _ps; tela.SetActive(true); _raiz = doc.rootVisualElement; _raiz.style.position = Position.Absolute; _raiz.style.left = _raiz.style.top = _raiz.style.right = _raiz.style.bottom = 0; Letra(_raiz, _fTexto); _raiz.style.color = Creme; _raiz.style.fontSize = 14;

            _palco = Solto(_raiz, 0, 0, 0, 0); _palco.pickingMode = PickingMode.Position; Toques();
            _flutua = Solto(_raiz, 0, 0, 0, 0); _flutua.pickingMode = PickingMode.Ignore; for (int i = 0; i < _fl.Length; i++) { var l = Titulo("", 22, Verde); l.style.position = Position.Absolute; l.pickingMode = PickingMode.Ignore; l.style.display = DisplayStyle.None; _flutua.Add(l); _fl[i] = new Flut { L = l }; }

            LeArte(); MontaEstrelas();
            // moedas: barra fixa, os números não empurram nada
            var moedas = Vidro(new VisualElement(), 23); moedas.style.position = Position.Absolute; moedas.style.left = 16; moedas.style.top = 14; moedas.style.height = 46; moedas.style.width = 378; moedas.style.flexDirection = FlexDirection.Row; moedas.style.alignItems = Align.Center; moedas.pickingMode = PickingMode.Ignore; _raiz.Add(moedas);
            moedas.Add(Icone("i_mana", 40, 6)); var cm = new VisualElement(); cm.style.width = 134; moedas.Add(cm); cm.Add(_mana = Titulo("0", 20, Verde)); cm.Add(_porSeg = Texto("", 12, Creme)); _frag = Moeda(moedas, "i_shard", H("#c79bff")); _runas = Moeda(moedas, "i_rune", Rosa); // os Fragmentos vêm primeiro no jogo

            // hora do dia e ajustes
            _topo = new VisualElement(); _topo.style.position = Position.Absolute; _topo.style.flexDirection = FlexDirection.Row; _topo.pickingMode = PickingMode.Ignore; _raiz.Add(_topo); _topo.Add(MontaRelogio(out _horaIcone, out _hora));
            _topo.Add(Redondo("b_bencao", 36, VeBencao)); _botaoPresente = Redondo("i_gift", 32, VePresente); _botaoPresente.style.backgroundColor = H("#b03a72"); _topo.Add(_botaoPresente); _topo.Add(Redondo("i_gear", 30, Ajustes));

            // Círculo Estelar
            _cartaoCirculo = new VisualElement(); var cc = _cartaoCirculo; cc.style.position = Position.Absolute; cc.style.left = 14; cc.style.paddingLeft = 26; _raiz.Add(cc); var pc = Ignora(Vidro(new VisualElement(), 18)); pc.style.paddingLeft = 38; pc.style.paddingRight = 14; pc.style.paddingTop = 6; pc.style.paddingBottom = 7; pc.style.minHeight = 50; cc.Add(pc);
            var l1 = Ignora(Linha(pc)); l1.style.justifyContent = Justify.SpaceBetween; l1.Add(Ignora(_circulo = Titulo("", 15, Creme))); l1.Add(Ignora(_bonus = Titulo("", 14, Ouro))); _bonus.style.marginLeft = 10; _bonus.style.flexShrink = 0;
            var trilho = Ignora(new VisualElement()); trilho.style.backgroundColor = Tinta; Raio(trilho, 5); trilho.style.paddingLeft = trilho.style.paddingRight = trilho.style.paddingTop = trilho.style.paddingBottom = 2; trilho.style.height = 11; trilho.style.marginTop = 4; _barraCheia = Ignora(new VisualElement()); _barraCheia.style.height = 7; _barraCheia.style.backgroundColor = Verde; Raio(_barraCheia, 3); trilho.Add(_barraCheia); pc.Add(trilho); pc.Add(Ignora(_prox = Texto("", 13, H("#c6cfe4")))); _prox.style.marginTop = 4; Ve(_prox, false);
            var md = Icone("r_marco_on", 62, 0); md.style.position = Position.Absolute; md.style.left = -4; md.style.top = -6; md.style.alignItems = Align.Center; md.style.justifyContent = Justify.Center; md.Add(Ignora(_circuloN = Titulo("", 21, Tinta))); cc.Add(md); Clica(cc, () => { _circuloAberto = !_circuloAberto; Ve(_prox, _circuloAberto); });

            MontaGuerra(); MontaCeu();

            // painel com as abas
            _livro = Caixa(new VisualElement(), Painel, 16); _livro.style.position = Position.Absolute; _livro.style.overflow = Overflow.Hidden; _raiz.Add(_livro);
            _abas = new VisualElement(); _abas.style.flexDirection = FlexDirection.Row; _abas.style.backgroundColor = Barra; _abas.style.height = 46; _abas.style.flexShrink = 0; _livro.Add(_abas);
            _cab = new VisualElement(); _cab.style.flexShrink = 0; _cab.style.height = _altoCab; _cab.style.overflow = Overflow.Hidden; _cab.style.borderTopWidth = 3; _cab.style.borderBottomWidth = 3; _cab.style.borderTopColor = _cab.style.borderBottomColor = Tinta; _livro.Add(_cab); _resumo = Texto("", 14, Creme);
            _qtds = new VisualElement(); _qtds.style.flexDirection = FlexDirection.Row; _qtds.style.justifyContent = Justify.FlexEnd; _qtds.style.alignItems = Align.Center; _qtds.style.paddingTop = 7; _qtds.style.paddingRight = 12; _qtds.style.flexShrink = 0; _livro.Add(_qtds);
            _lista = new ScrollView(ScrollViewMode.Vertical); _lista.style.flexGrow = 1; _lista.verticalScrollerVisibility = ScrollerVisibility.Hidden; _lista.horizontalScrollerVisibility = ScrollerVisibility.Hidden; _lista.contentContainer.style.paddingLeft = 10; _lista.contentContainer.style.paddingRight = 4; _lista.contentContainer.style.paddingTop = _lista.contentContainer.style.paddingBottom = 8; _livro.Add(ComBarra(_lista));
            MontaPlacaMer(); MontaDuelo(); MontaPlacasDoReino(); MontaEtiqueta(); MontaGigante(); MontaToque(); MontaVitoria(); MontaCasas(); Tamanho(); Aba(0);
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
        /// <summary>Botão de compra: sempre com o ícone da moeda.</summary>
        VisualElement Compra(VisualElement pai, string moeda, Func<string> texto, Func<bool> pode, Action a)
        {
            var b = Caixa(new VisualElement(), CorMoeda(moeda), 12); b.style.flexDirection = FlexDirection.Row; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.style.minHeight = AltoBotao; b.style.paddingRight = 10; b.style.paddingLeft = 3; b.style.flexShrink = 0; var gd = ComGesto(Disco(moeda, 23), 23, 23, "moeda"); gd.Q.style.marginLeft = 1; gd.Q.style.marginRight = 5; b.Add(gd.Q); var l = Titulo("", 15, Tinta); l.style.whiteSpace = WhiteSpace.NoWrap; b.Add(l); Relevo(b); pai.Add(b); Clica(b, a, 0, () => { gd.Id = pode() ? "moeda" : "nao"; return Mexe(gd); }); var cor = CorMoeda(moeda);
            _vivos.Add(() => { l.text = texto(); b.style.backgroundColor = pode() ? cor : Apagado; }); return b;
        }

        /// <summary>Altura dos botões: baixa no computador, um pouco maior no celular, para o dedo.</summary>
        float AltoBotao { get { return _empe ? 36 : 31; } }

        // ---------- roda do mouse: cada clique da roda anda sempre o mesmo tanto, deslizando até lá ----------
        class Rolo { public ScrollView S; public float Alvo = -1, Pos; } readonly List<Rolo> _rolos = new List<Rolo>();
        static float Sobra(ScrollView s) { float r = s.contentContainer.layout.height - s.contentViewport.layout.height; return float.IsNaN(r) ? 0 : Mathf.Max(0, r); }
        void Roda(ScrollView s)
        {
            const float Passo = 110; var o = new Rolo { S = s }; _rolos.RemoveAll(x => x.S.panel == null && x.S != _lista); _rolos.Add(o);
            s.RegisterCallback<WheelEvent>(e =>
            {
                e.StopImmediatePropagation(); if (Mathf.Abs(e.delta.y) < 0.001f) return; if (o.Alvo < 0 || Mathf.Abs(s.scrollOffset.y - o.Pos) > 2) o.Alvo = o.Pos = s.scrollOffset.y;
                o.Alvo = Mathf.Clamp(o.Alvo + Mathf.Clamp(e.delta.y, -1, 1) * Passo, 0, Sobra(s));
            }, TrickleDown.TrickleDown);
            s.RegisterCallback<PointerDownEvent>(e => o.Alvo = -1, TrickleDown.TrickleDown);
        }
        void PassoDaRoda(float dt)
        {
            foreach (var o in _rolos)
            {
                if (o.Alvo < 0) continue; if (o.S.panel == null || Mathf.Abs(o.S.scrollOffset.y - o.Pos) > 2) { o.Alvo = -1; continue; } // outra coisa mexeu na lista: ela manda
                o.Alvo = Mathf.Min(o.Alvo, Sobra(o.S)); float y = o.Pos + (o.Alvo - o.Pos) * (1 - Mathf.Exp(-dt * 15)); if (Mathf.Abs(o.Alvo - y) < 0.5f) y = o.Alvo; o.S.scrollOffset = new Vector2(0, y); o.Pos = y; if (y == o.Alvo) o.Alvo = -1;
            }
        }

        // ---------- barra de rolagem ----------
        /// <summary>Põe a barra de rolagem do lado da lista: dá para arrastar o pegador ou tocar no trilho.</summary>
        VisualElement ComBarra(ScrollView s)
        {
            Roda(s);             var q = new VisualElement(); q.style.flexDirection = FlexDirection.Row; q.style.flexGrow = q.style.flexShrink = 1; q.style.flexBasis = 0; q.style.minHeight = 0; s.style.flexGrow = 1; q.Add(s);
            var lado = new VisualElement(); lado.name = "barra"; lado.style.width = 20; lado.style.flexShrink = 0; lado.style.marginTop = lado.style.marginBottom = 8; q.Add(lado); var trilho = Ignora(Solto(lado, 5, 0, 4, 0)); trilho.style.backgroundColor = new Color(0.02f, 0.024f, 0.047f, 0.6f); Raio(trilho, 6);
            var peg = Ignora(Caixa(new VisualElement(), Creme, 6)); peg.name = "pegador"; peg.style.position = Position.Absolute; peg.style.left = 4; peg.style.right = 3; peg.style.top = 0; peg.style.height = 40; peg.style.borderBottomWidth = 3; lado.Add(peg); float pega = -1;
            float Alto() { return lado.layout.height; } float Sobra() { return Interface.Sobra(s); } float Pega() { return Mathf.Clamp(Alto() * s.contentViewport.layout.height / Mathf.Max(1, s.contentContainer.layout.height), 34, Mathf.Max(34, Alto())); }
            void Arruma() { float r = Sobra(), a = Alto(); if (float.IsNaN(r) || float.IsNaN(a)) return; bool tem = r > 2; lado.style.width = tem ? 20 : 6; lado.style.visibility = tem ? Visibility.Visible : Visibility.Hidden; if (!tem) return; float p = Pega(); peg.style.height = p; peg.style.top = Mathf.Clamp01(s.scrollOffset.y / r) * (a - p); }
            void Leva(float y) { float vao = Alto() - Pega(); s.scrollOffset = new Vector2(0, vao < 1 ? 0 : Mathf.Clamp01((y - pega) / vao) * Sobra()); Arruma(); }
            lado.RegisterCallback<PointerDownEvent>(e => { e.StopPropagation(); if (e.button > 0) return; float p = Pega(), topo = Sobra() < 1 ? 0 : Mathf.Clamp01(s.scrollOffset.y / Sobra()) * (Alto() - p), y = e.localPosition.y; pega = y >= topo && y <= topo + p ? y - topo : p / 2; lado.CapturePointer(e.pointerId); peg.style.backgroundColor = Ouro; Leva(y); });
            lado.RegisterCallback<PointerMoveEvent>(e => { if (pega >= 0 && lado.HasPointerCapture(e.pointerId)) { e.StopPropagation(); Leva(e.localPosition.y); } });
            void Larga(int id) { pega = -1; peg.style.backgroundColor = Creme; if (lado.HasPointerCapture(id)) lado.ReleasePointer(id); }
            lado.RegisterCallback<PointerUpEvent>(e => Larga(e.pointerId)); lado.RegisterCallback<PointerCancelEvent>(e => Larga(e.pointerId)); lado.RegisterCallback<ClickEvent>(e => e.StopPropagation());
            s.verticalScroller.valueChanged += v => Arruma(); s.contentContainer.RegisterCallback<GeometryChangedEvent>(e => Arruma()); s.contentViewport.RegisterCallback<GeometryChangedEvent>(e => Arruma()); return q;
        }

        // ---------- tamanho da tela ----------
        int _w, _h;
        void Tamanho()
        {
            if (Screen.width == _w && Screen.height == _h) return; _w = Screen.width; _h = Screen.height; _empe = _w < _h * 0.85f; float s = _empe ? _w / 430f : Mathf.Max(0.75f, Mathf.Min(_h / 720f, _w / 1100f)); _ps.scale = s; float w = _w / s, h = _h / s;
            _wl = w; _hl = h; _escala = s;
            if (_empe) { _larguraAba = w - 16; _altoCab = 88; float alto = h * 0.46f; _livro.style.left = 6; _livro.style.right = 6; _livro.style.width = StyleKeyword.Auto; _livro.style.top = StyleKeyword.Auto; _livro.style.bottom = 6; _livro.style.height = alto; Largura = 0; Altura = (alto + 6) / h; _topo.style.right = 16; _topo.style.top = 70; _topo.style.left = StyleKeyword.Auto; _cartaoCirculo.style.bottom = alto + 14; _cartaoCirculo.style.width = 300; }
            else { float larg = Mathf.Min(400, w * 0.36f); _larguraAba = larg - 4; _altoCab = 104; _livro.style.left = StyleKeyword.Auto; _livro.style.right = 16; _livro.style.width = larg; _livro.style.top = 16; _livro.style.bottom = 16; _livro.style.height = StyleKeyword.Auto; Largura = (larg + 16) / w; Altura = 0; _topo.style.left = StyleKeyword.Auto; _topo.style.right = larg + 32; _topo.style.top = w - larg - 16 < 760 ? 70 : 14; _cartaoCirculo.style.bottom = 16; _cartaoCirculo.style.width = Mathf.Min(312, w - larg - 48); }
            _mana.parent.parent.style.width = _empe ? w - 30 : 378; LugarDaGuerra(); Cena();
        }
        float _larguraAba = 396, _altoCab = 104;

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
        public void Flutua(string s, Vector2 p, Color cor, float t) { if (Opc.calmo) return; var f = _fl[_fi++ % _fl.Length]; f.T = 0; f.P = p + new Vector2(UnityEngine.Random.Range(-14f, 14f), -14); f.L.text = s; f.L.style.color = cor; f.L.style.fontSize = t; f.L.style.display = DisplayStyle.Flex; }

        // ---------- abas ----------
        void Aba(int n)
        {
            _aba = n; _dentro = ""; _pedra = -1; _guarda = 0; _assina = ""; _lista.scrollOffset = Vector2.zero; Cabecalho(); Quantias(); Atualiza(); Desliza(false);
        }
        VisualElement Ponto(VisualElement a) { var p = Ignora(Solto(a, float.NaN, 3, 2, float.NaN)); p.style.width = p.style.height = 14; p.style.backgroundColor = Ouro; Raio(p, 7); p.style.borderLeftWidth = p.style.borderRightWidth = p.style.borderTopWidth = p.style.borderBottomWidth = 2; p.style.borderLeftColor = p.style.borderRightColor = p.style.borderTopColor = p.style.borderBottomColor = Tinta; return p; }
        void Quantias()
        {
            _qtds.Clear(); bool af = _e.Nivel("autofam") > 0, am = _e.Nivel("autoupg") > 0; _qtds.style.display = _aba == 0 || (Na(1, "list") && am) ? DisplayStyle.Flex : DisplayStyle.None; if (_aba == 1) { if (am) BotaoAuto(_e.E.autoMel ? "Compra sozinho: ligado" : "Compra sozinho: desligado", _e.E.autoMel, () => { _e.E.autoMel = !_e.E.autoMel; Quantias(); }); return; } if (_aba != 0) return; if (af) BotaoAuto(_e.E.autoFam ? "Sozinho: sim" : "Sozinho: não", _e.E.autoFam, () => { _e.E.autoFam = !_e.E.autoFam; Quantias(); });
            var l = Texto("Comprar", 14, Creme); l.style.marginRight = 8; _qtds.Add(l); foreach (var q in new[] { 1, 10, 0 }) { int k = q; var b = Caixa(new VisualElement(), q == _qtd ? Ouro : Azul, 10); b.style.minWidth = 48; b.style.height = AltoBotao; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.style.paddingLeft = b.style.paddingRight = 8; b.style.marginLeft = 6; b.Add(Texto(q == 0 ? "Máx" : "×" + q, 15, q == _qtd ? Tinta : Creme)); Clica(b, () => { _qtd = k; Quantias(); Atualiza(); }); _qtds.Add(b); } }
        int Quantos(int i) { return Math.Max(1, _qtd == 0 ? _e.Maximo(i) : Math.Min(_qtd, _e.LimiteDeFamiliares - _e.E.familiares[i])); }

        string IconeDe(DadoMelhoria m) { return m.id.StartsWith("selo", StringComparison.Ordinal) ? "b_trofeu" : m.gens != null && m.gens.Length > 0 ? "fam_" + m.gens[0] : m.id.StartsWith("pf_", StringComparison.Ordinal) ? "b_peixe_" + m.id.Substring(3, m.id.Length - 4) : m.tipo == "click" ? "i_hand" : m.tipo == "reso" ? "i_orb" : m.tipo == "swarm" ? "fam_faisca" : IconeDeBatalha(m.tipo); }
        // melhoria de outro caminho não aparece
        bool Falta(DadoMelhoria m) { return !_e.Tem(m.id) && !Economia.Saiu(m) && (m.caminho == "" || m.caminho == _e.E.caminho); }
        List<DadoMelhoria> Abertas() { var l = new List<DadoMelhoria>(); foreach (var m in _e.D.melhorias) if (Falta(m) && _e.Liberada(m)) l.Add(m); l.Sort((a, b) => _e.Custo(a).CompareTo(_e.Custo(b))); return l; }
        VisualElement CartaoDe(string icone, Color cor, out VisualElement corpo)
        {
            var c = Caixa(new VisualElement(), Cartao, 12); c.style.flexDirection = FlexDirection.Row; c.style.marginBottom = 7; c.style.overflow = Overflow.Hidden; c.style.minHeight = 58; c.style.flexShrink = 0; var r = new VisualElement(); r.style.width = 58; r.style.flexShrink = 0; r.style.backgroundColor = cor; r.style.alignItems = Align.Center; r.style.justifyContent = Justify.Center; r.style.borderRightWidth = 2; r.style.borderRightColor = Tinta; r.style.overflow = Overflow.Hidden; Raios(r, Color.Lerp(cor, Color.white, 0.14f)); r.Add(Icone(icone, 50, 0)); c.Add(r);
            corpo = new VisualElement(); corpo.style.flexGrow = 1; corpo.style.flexShrink = 1; corpo.style.flexBasis = 0; corpo.style.paddingLeft = corpo.style.paddingRight = 8; corpo.style.paddingTop = corpo.style.paddingBottom = 5; c.Add(corpo); return c;
        }
        static readonly Color[] Fundos = { H("#c98a2b"), H("#8a56b8"), H("#3f7fbf"), H("#8088b0"), H("#c4522e"), H("#4f8f8a"), H("#4a62b8"), H("#3b3f86"), H("#b8562a"), H("#8f7a3a"), H("#4f8a3a"), H("#8a7060"), H("#7a3f8f"), H("#a03838") };

        /// <summary>Todo cartão de familiar tem esta altura, e a quantidade e o botão têm largura fixa: nada muda de tamanho com os números.</summary>
        const float AltoDoFamiliar = 66, BotaoDoFamiliar = 118;
        void MontaFamiliares()
        {
            for (int i = 0; i < _e.D.familiares.Length; i++)
            {
                int k = i; var f = _e.D.familiares[i]; if (!_e.Aberto(i)) { var x = CartaoDe("fam_" + f.id, Escura, out var cx); x.style.height = AltoDoFamiliar; x.style.opacity = 0.75f; cx.style.justifyContent = Justify.Center; cx.Add(Titulo("Próximo familiar", 16, Creme)); cx.Add(Texto("Invoque " + _e.D.familiares[i - 1].nome + " para abrir.", 14, Creme)); _lista.Add(x); break; }
                // tudo numa linha só: foto, nome com a mana, quantidade e botão
                var c = CartaoDe("fam_" + f.id, Fundos[i % Fundos.Length], out var corpo); c.style.height = AltoDoFamiliar; _lista.Add(c); if (i > 0 && _e.E.familiares[i] > 0 && _e.Cabe(i)) { var lupa = Ignora(Icone("i_eye", 20, 0)); lupa.style.position = Position.Absolute; lupa.style.right = 1; lupa.style.bottom = 1; c[0].Add(lupa); c[0].pickingMode = PickingMode.Position; Clica(c[0], () => AoVerCasa?.Invoke(k)); } corpo.style.flexDirection = FlexDirection.Row; corpo.style.alignItems = Align.Center; var t = new VisualElement(); t.style.flexGrow = t.style.flexShrink = 1; t.style.flexBasis = 0; corpo.Add(t);
                var nome = Titulo(f.nome, 16, Creme); t.Add(nome); var cada = Texto("", 13, H("#a9e8ff")); t.Add(cada); var n = Titulo("", 19, Creme); n.style.marginLeft = 6; n.style.marginRight = 8; n.style.flexShrink = 0; n.style.width = 36; n.style.unityTextAlign = TextAnchor.MiddleRight; corpo.Add(n); _vivos.Add(() => { n.text = _e.E.familiares[k].ToString(); cada.text = "Cada: " + Numeros.Fmt2(_e.ManaDe(k)) + "/s"; });
                if (!_e.Cabe(k)) { t.Add(Texto("Precisa da expansão " + _e.Expansao(f.castelo).nome + ".", 13, Ouro)); Botao2(corpo, () => "Ver o castelo", () => true, Ouro, () => { Aba(1); Entra("castelo"); }); var vc = corpo[corpo.childCount - 1]; vc.style.alignSelf = Align.Center; vc.style.width = BotaoDoFamiliar; vc.style.paddingLeft = vc.style.paddingRight = 2; continue; }
                Compra(corpo, "i_mana", () => _e.E.familiares[k] >= _e.LimiteDeFamiliares ? "Cheio" : (Quantos(k) > 1 ? "×" + Quantos(k) + " por " : "") + Numeros.Fmt(_e.Custo(k, Quantos(k))), () => _e.E.familiares[k] < _e.LimiteDeFamiliares && _e.E.mana >= _e.Custo(k, Quantos(k)), () => AoComprarFamiliar?.Invoke(k, Quantos(k))).style.width = BotaoDoFamiliar;
            }
        }
        void MontaDespertar()
        {
            if (_e.Marco >= 7) Opcoes(3, 58, "arvore", "des", "ceu"); else Opcoes(2, 60, "arvore", "des");
            var c = Retrato("b_cv_awk", 0, 0, H("#4a35a0"), "", 0); var cx = c.parent; cx[0].style.height = 104; var ic = cx[0]; ic.Clear(); ic.Add(Imagem("b_aw_despertar", 98, 98));
            c.Add(Titulo("O Despertar", 21, CremeClaro)); var q = Texto("", 14, Claro); c.Add(q); var g = Titulo("", 24, Cheia); c.Add(g); var d = Texto("", 14, Creme); d.style.marginTop = 4; d.style.marginBottom = 8; c.Add(d);
            var n = Folga(Caixa(new VisualElement(), Escura, 11), 10, 7); c.Add(n); void Dupla(string nome, Func<string> vale, Color cor) { var l = Linha(n); l.style.justifyContent = Justify.SpaceBetween; l.style.marginTop = l.style.marginBottom = 2; l.Add(Texto(nome, 14, Creme)); var v = Titulo("", 15, cor); l.Add(v); _vivos.Add(() => v.text = vale()); }
            Dupla("Produção", () => { double r = _e.RunasAoDespertar, m = _e.PorRuna / 100; return "×" + Numeros.Fmt2(1 + m * _e.E.runas) + (r > 0 ? " para ×" + Numeros.Fmt2(1 + m * (_e.E.runas + r)) : ""); }, Cheia); Dupla(_e.RunasAoDespertar > 0 ? "Próxima runa" : "Primeira runa", () => Numeros.Fmt(_e.ManaDaRuna(_e.RunasDe(_e.E.manaTorre) + 1)) + " de mana", CremeClaro); Dupla("Despertares", () => _e.E.despertares.ToString(), CremeClaro);
            var lm = Linha(c); lm.style.justifyContent = Justify.SpaceBetween; lm.style.marginTop = 9; lm.style.marginBottom = 5; var mn = Texto("", 14, Creme); mn.style.flexShrink = 1; lm.Add(mn); var mv = Titulo("", 14, Creme); mv.style.flexShrink = 0; mv.style.marginLeft = 6; lm.Add(mv); var cheia = Trilho(c, Ouro);
            var b = Meio(Caixa(new VisualElement(), Botao, 13)); b.style.minHeight = 40; b.style.marginTop = 8; b.Add(Titulo("Despertar", 20, CremeClaro)); Clica(b, () => { if (_e.RunasAoDespertar > 0) Confirma(); }); c.Add(b);
            _vivos.Add(() =>
            {
                double r = _e.RunasAoDespertar; b.style.backgroundColor = r > 0 ? Botao : Apagado; q.text = r > 0 ? "Runas que você ganha agora" : "Ainda não há runas"; g.text = r > 0 ? "+" + Numeros.Fmt(r) : "0"; d.text = r > 0 ? "A torre recomeça do chão, e as runas ficam para sempre. Cada runa dá +" + _e.PorRuna + "% de mana, mesmo depois de gasta na árvore." : "Junte " + Numeros.Fmt(1e7) + " de mana nesta torre para despertar.";
                bool fim = _e.Marco >= _e.D.marcos.Length - 1; Ve(lm, !fim || r <= 0); Ve(cheia.parent, !fim || r <= 0); if (r <= 0) { mn.text = "Mana desta torre"; mv.text = Numeros.Fmt(_e.E.manaTorre) + " de " + Numeros.Fmt(1e7); cheia.style.width = Length.Percent(Mathf.Clamp01((float)(_e.E.manaTorre / 1e7)) * 100); return; }
                if (fim) return; double tem = _e.E.runas + r, pede = _e.D.marcos[_e.Marco + 1].runas; mn.text = _e.MarcoPronto ? "Este Despertar abre o Marco " + (_e.Marco + 1) + " da árvore!" : "Marco " + (_e.Marco + 1) + " da árvore"; mv.text = _e.MarcoPronto ? "" : Numeros.Fmt(tem) + " de " + Numeros.Fmt(pede) + " runas"; cheia.style.width = Length.Percent(Mathf.Clamp01((float)(tem / pede)) * 100); cheia.style.backgroundColor = _e.MarcoPronto ? Cheia : Ouro;
            });
        }

        // ---------- janelas ----------
        VisualElement Janela(string titulo, string texto)
        {
            Fecha(); _janela = Solto(_raiz, 0, 0, 0, 0); _janela.style.backgroundColor = new Color(0.03f, 0.03f, 0.08f, 0.6f); _janela.style.alignItems = Align.Center; _janela.style.justifyContent = Justify.Center; var j = Caixa(new VisualElement(), Painel, 16); j.style.width = 380; j.style.maxWidth = Length.Percent(92); j.style.paddingLeft = j.style.paddingRight = 20; j.style.paddingTop = 18; j.style.paddingBottom = 18; _janela.Add(j); var t = Titulo(titulo, 24, Ouro); t.style.unityTextAlign = TextAnchor.MiddleCenter; j.Add(t); if (texto != "") { var l = Texto(texto, 16, Creme); l.style.unityTextAlign = TextAnchor.MiddleCenter; l.style.marginTop = 10; j.Add(l); } return j;
        }
        /// <summary>A tecla M mudou o som com as Configurações abertas?</summary>
        public void SomMudou() { if (_ajustes && _janela != null) Ajustes(); } bool _ajustes; 
        void Fecha() { _ajustes = false; if (_janela != null) { _janela.RemoveFromHierarchy(); _janela = null; } }
        void Escolha(VisualElement j, string s, Color c, Action a) { var b = Caixa(new VisualElement(), c, 12); b.style.marginTop = 12; b.style.height = 46; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.Add(Titulo(s, 18, LetraDe(c))); Clica(b, a); j.Add(b); }
        void Confirma() { double r = _e.RunasAoDespertar; var j = Janela("Despertar?", "Você ganha " + Numeros.Inteiro(r) + (r == 1 ? " runa" : " runas") + ". Mana, familiares, melhorias, castelo e cajado desta torre recomeçam, e também os Fragmentos, os feitiços e as melhorias da batalha. A árvore, as relíquias, o bestiário, a raposa e a mesa de fusão ficam; os treinos recomeçam." + (_e.E.desafio.proximo != "" ? "\nA nova torre começa com o desafio " + _e.DesafioDe(_e.E.desafio.proximo).nome + "." : "")); Escolha(j, "Despertar", Botao, () => { Fecha(); AoDespertar?.Invoke(); }); Escolha(j, "Ainda não", Azul, Fecha); }
        public Func<bool> SomLigado;
        /// <summary>Volumes de 0 a 100: 0 = geral, 1 = música, 2 = efeitos. O segundo aviso diz se o dedo já soltou.</summary>
        public Func<int, int> VolumeDe; public Action<int, int, bool> AoVolume;
        // barra que se arrasta para mudar o volume
        void Regula(VisualElement j, string nome, int q)
        {
            var linha = Linha(j); linha.style.marginTop = 4; var nm = Texto(nome, 15, Creme); nm.style.width = 104; linha.Add(nm); var valor = Titulo("", 15, CremeClaro); valor.style.width = 46; valor.style.unityTextAlign = TextAnchor.MiddleRight;
            var toque = new VisualElement(); toque.style.height = 34; toque.style.flexGrow = 1; toque.style.marginLeft = 12; toque.style.marginRight = 14; toque.style.justifyContent = Justify.Center; linha.Add(toque); linha.Add(valor); var cheia = Trilho(toque, H("#35c4a4")); cheia.parent.style.backgroundColor = AzulFundo; var bola = Caixa(Solto(toque, 0, 4, float.NaN, float.NaN), H("#35c4a4"), 13); bola.style.width = bola.style.height = 26; bola.style.borderBottomWidth = 2; bola.style.marginLeft = -13; bola.pickingMode = PickingMode.Ignore; int dedo = -1;
            void Mostra() { int v = VolumeDe(q); valor.text = v + "%"; cheia.style.width = Length.Percent(v); bola.style.left = Length.Percent(v); }
            void Poe(float x, bool fim) { float l = toque.contentRect.width; if (l <= 1) return; AoVolume?.Invoke(q, Mathf.RoundToInt(Mathf.Clamp01(x / l) * 100), fim); Mostra(); }
            toque.RegisterCallback<PointerDownEvent>(e => { e.StopPropagation(); if (dedo >= 0 || e.button > 0) return; dedo = e.pointerId; toque.CapturePointer(dedo); Poe(e.localPosition.x, false); });
            toque.RegisterCallback<PointerMoveEvent>(e => { if (e.pointerId == dedo) Poe(e.localPosition.x, false); });
            toque.RegisterCallback<PointerUpEvent>(e => { if (e.pointerId != dedo) return; toque.ReleasePointer(dedo); dedo = -1; Poe(e.localPosition.x, true); }); toque.RegisterCallback<PointerCancelEvent>(e => dedo = -1); Mostra();
        }
        public void Volta(double ganho, double seg, Batalha.Vigia v) { string h = v.Vencidas > 0 ? "\nA torre venceu " + v.Vencidas + (v.Vencidas == 1 ? " horda" : " hordas") + " sozinha, até a horda " + v.Ultima + ", e juntou " + Numeros.Fmt(v.Fragmentos) + " Fragmentos." : ""; if (h != "" && v.Parou == "forte") h += " A horda " + _e.E.horda + " é forte demais para ela sozinha."; var j = Janela("A torre trabalhou!", "Você ficou fora por " + Numeros.Tempo(seg) + ". Os familiares juntaram " + Numeros.Fmt(ganho) + " de mana." + h); Escolha(j, "Continuar", Botao, Fecha); }

        // ---------- atualização ----------
        public void Passo(float dt) { Tamanho(); PassoDaRoda(dt); PassoDaGuerra(dt); PassoDoCeu(dt); PassoDaArvore(dt); PassoDaRaposa(dt); PassoDoPresente(dt); PassoDoReino(); PassoDosDesafios(); PassoDosAjustes(); PassoDoToque(dt); PassoDosGestos(dt); PassoDaVitoria(dt); PassoDasCasas(); PassoDoLivro(dt); foreach (var f in _fl) if (f.T < 1) { f.T += dt / 0.9f; if (f.T >= 1) { f.L.style.display = DisplayStyle.None; continue; } f.L.style.left = f.P.x - 20; f.L.style.top = f.P.y - 60 * f.T; f.L.style.opacity = Mathf.Min(1, (1 - f.T) * 2.5f); } }
        public void Atualiza()
        {
            // só refaz os cartões quando muda o que está à venda; os números mudam no lugar
            string s = AssinaDaAba(); Cena(); if (s != _assina) { _assina = s; var o = _lista.scrollOffset; _lista.Clear(); _vivos.Clear(); MontaAba(); _lista.scrollOffset = o; }
            if (NaMesa) _pedraNova = false; if (_pontoMel != null) Ve(_pontoMel, _pedraNova && _aba != 1); if (_pontoCos != null) Ve(_pontoCos, _roupaNova && _aba != 8); if (_pontoRel != null) Ve(_pontoRel, (_e.E.reliquiaNova || _e.PorLer > 0) && _aba != 3); if (_pontoPet != null) Ve(_pontoPet, _aba != 5 && _e.Voltou(Relogio())); if (_pontoAti != null) Ve(_pontoAti, _aba != 7 && (_e.ReinoAvisa || _e.Voltou(Relogio()) || _e.TarefaPronta || _e.ContratoOferta != null || (_e.JardimAberto && _e.Prontas > 0))); AtualizaArvore(); foreach (var v in _vivos) v(); double mps = _e.ManaPorSegundo; _mana.text = Numeros.Fmt(_e.E.mana); _porSeg.text = "+" + Numeros.Fmt2(mps) + "/s"; _runas.text = Numeros.Fmt(_e.RunasLivres); _frag.text = Numeros.Fmt(_e.E.fragmentos); int total = 0; foreach (int q in _e.E.familiares) total += q;
            _resumo.text = ResumoDaAba(total, mps);
            int c = _e.Circulo; double a = Economia.ManaDoCirculo(c), b = Economia.ManaDoCirculo(c + 1); _circulo.text = _e.NomeDoCirculo; _circuloN.text = (c + 1).ToString(); _bonus.text = "+" + c * 10 + "%"; _barraCheia.style.width = Length.Percent(Mathf.Clamp01((float)((_e.E.manaTorre - a) / (b - a))) * 100); double falta = b - _e.E.manaTorre; _prox.text = "Círculo " + (c + 1) + ": produção +" + c * 10 + "%. Próximo com " + Numeros.Fmt(b) + " de mana" + (mps > 0 ? " (cerca de " + Numeros.Tempo(falta / mps) + ")" : "");
        }
    }
}
