using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>O livro História da Torre: o cartão com os capítulos, o pergaminho que avisa da página nova e o livro aberto, com capa que abre, folha que vira e pena que escreve.</summary>
    public partial class Interface
    {
        public Action<int> AoLerPagina; public Action AoVirarPagina; public Func<double> PremioDoLivro;
        static readonly Color PapelLivro = H("#f2e3bc"), TintaLivro = H("#2b1a0e"), Couro = H("#7a3323"), CouroEscuro = H("#4e1f16"), Ferrugem = H("#a3341f"), TintaFraca = H("#7a4a1c"), OuroVelho = H("#b98538"), Preto = H("#05060c"), Vazio = new Color(0, 0, 0, 0);
        Font _fMao, _fPena, _fMorvan, _fMago, _fCav; readonly Texture2D[] _cenasDoLivro = new Texture2D[6];
        void LetrasDoLivro() { if (_fMao != null) return; _fMao = Resources.Load<Font>("Letras/HomemadeApple-Regular"); _fPena = Resources.Load<Font>("Letras/Fondamento-Regular"); _fMorvan = Resources.Load<Font>("Letras/RockSalt-Regular"); _fMago = Resources.Load<Font>("Letras/Kalam-Regular"); _fCav = Resources.Load<Font>("Letras/GloriaHallelujah"); for (int i = 0; i < 6; i++) _cenasDoLivro[i] = Resources.Load<Texture2D>("Historia/" + i); }
        Label NoPapel(string s, float t, Color c, Font f, bool meio = false) { var l = Ignora(Zera(new Label(s), t, c)); Letra(l, f); if (meio) l.style.unityTextAlign = TextAnchor.MiddleCenter; return l; }
        VisualElement Desenho(int i, float larg) { var e = Ignora(new VisualElement()); e.style.width = larg; e.style.height = larg * 0.75f; e.style.flexShrink = 0; if (_cenasDoLivro[i] != null) e.style.backgroundImage = new StyleBackground(_cenasDoLivro[i]); return e; }
        string TituloDoCapitulo(int c) { var C = _e.OLivro.capitulos[c]; return _e.PaginasAchadas > _e.PrimeiraDoCapitulo(c) ? C.titulo : Embaralha(C.titulo, c); }

        // ---------- as folhas: a frente e, em cada capítulo, uma com o desenho e as de texto ----------
        struct Folha { public int C, N; } // C -1: frente; N -1: folha do desenho
        readonly List<Folha> _folhas = new List<Folha>();
        void ListaFolhas() { if (_folhas.Count > 0) return; _folhas.Add(new Folha { C = -1, N = -1 }); int u = -1; for (int i = 0; i < _e.Paginas.Count; i++) { int c = _e.CapituloDa[i]; if (c != u) { _folhas.Add(new Folha { C = c, N = -1 }); u = c; } _folhas.Add(new Folha { C = c, N = i }); } }
        int FolhaDaPagina(int p) { ListaFolhas(); return _folhas.FindIndex(f => f.N == p); }
        int FolhaDoCapitulo(int c) { ListaFolhas(); return _folhas.FindIndex(f => f.C == c); }

        // ---------- a tela dentro de Colecionáveis ----------
        void MontaHistoria()
        {
            LetrasDoLivro(); int n = _e.PaginasAchadas, T = _e.Paginas.Count; var capa = Caixa(new VisualElement(), Couro, 14); capa.style.flexShrink = 0; capa.style.flexDirection = FlexDirection.Row; capa.style.alignItems = Align.Center; capa.style.marginBottom = 9; Folga(capa, 12, 10); _lista.Add(capa);
            capa.Add(Icone("b_opc_hist", 104, 0)); var t = new VisualElement(); t.style.flexGrow = 1; t.style.flexShrink = 1; t.style.flexBasis = 0; t.style.marginLeft = 12; capa.Add(t); var nome = NoPapel("História da Torre", 26, H("#ffe08a"), _fPena); t.Add(nome); t.Add(Texto("A Névoa apagou este livro. A tinta volta aos poucos.", 14, Creme)); var tr = Trilho(t, H("#ffe08a")); tr.style.width = Length.Percent(n * 100f / T); tr.parent.style.marginTop = 7; var q = Texto(n + " de " + T + " páginas", 14, H("#ffe08a")); q.style.marginTop = 3; t.Add(q);
            var b = Meio(Caixa(new VisualElement(), Botao, 13)); b.style.minHeight = 46; b.style.flexShrink = 0; b.style.marginBottom = 9; int novas = _e.PorLer, primeira = -1; for (int i = 0; i < n && primeira < 0; i++) if (!_e.Leu(i)) primeira = i; b.Add(Titulo(novas > 1 ? "Ler " + novas + " páginas novas" : novas == 1 ? "Ler a página nova" : "Abrir o livro", 19, LetraDe(Botao))); Clica(b, () => AbreLivro(primeira >= 0 ? FolhaDaPagina(primeira) : 0)); _lista.Add(b);
            if (n < T) { var d = Caixa(new VisualElement(), Cartao, 12); d.style.flexShrink = 0; d.style.marginBottom = 9; Folga(d, 11, 8); d.Add(Titulo("Próxima página", 16, Ouro)); d.Add(Texto(_e.PertoDaPagina(n) >= 1 ? "A tinta volta na próxima horda vencida ou no Despertar." : _e.PedidoDaPagina(n) + ".", 15, Creme)); _lista.Add(d); }
            for (int c = 0; c < _e.OLivro.capitulos.Length; c++)
            {
                int k = c, p0 = _e.PrimeiraDoCapitulo(c), np = _e.OLivro.capitulos[c].paginas.Length; bool tem = n > p0; var l = Caixa(new VisualElement(), tem ? H("#5b3327") : H("#2a2030"), 12); l.style.flexShrink = 0; l.style.flexDirection = FlexDirection.Row; l.style.alignItems = Align.Center; l.style.marginBottom = 7; l.style.overflow = Overflow.Hidden; _lista.Add(l);
                var f = Ignora(Meio(new VisualElement())); f.style.width = 92; f.style.height = 70; f.style.flexShrink = 0; f.style.backgroundColor = PapelLivro; f.style.borderRightWidth = 2; f.style.borderRightColor = Tinta; var ds = Desenho(c, 88); if (!tem) ds.style.opacity = 0.13f; f.Add(ds); l.Add(f);
                var x = new VisualElement(); x.style.flexGrow = 1; x.style.flexShrink = 1; x.style.flexBasis = 0; x.style.marginLeft = 11; x.style.marginRight = 8; l.Add(x); x.Add(Texto("Capítulo " + (c + 1), 13, H("#e8c88c"))); var tt = Titulo(tem ? _e.OLivro.capitulos[c].titulo : "Apagado pela Névoa", 17, tem ? CremeClaro : H("#9a8fa8")); x.Add(tt);
                var pts = Linha(x); pts.style.marginTop = 4; for (int i = 0; i < np; i++) { var o = Ignora(new VisualElement()); o.style.width = o.style.height = 13; Raio(o, 7); o.style.marginRight = 5; o.style.borderLeftWidth = o.style.borderRightWidth = o.style.borderTopWidth = o.style.borderBottomWidth = 2; var bc = p0 + i < n ? Ouro : H("#6a5a6a"); o.style.borderLeftColor = o.style.borderRightColor = o.style.borderTopColor = o.style.borderBottomColor = bc; if (_e.Leu(p0 + i)) o.style.backgroundColor = Ouro; pts.Add(o); }
                if (_e.LeuCapitulo(c)) { var ok = Icone("b_trofeu", 34, 6); l.Add(ok); } else if (PremioDoLivro != null) { var pr = Ignora(new VisualElement()); pr.style.alignItems = Align.Center; pr.style.marginRight = 9; pr.style.flexShrink = 0; pr.Add(Icone("i_shard", 24, 0)); pr.Add(Titulo("+" + Numeros.Fmt(PremioDoLivro()), 14, Creme)); l.Add(pr); } Clica(l, () => AbreLivro(FolhaDoCapitulo(k)));
            }
            var man = Linha(_lista.contentContainer); man.style.marginTop = 3; man.style.flexShrink = 0; man.Add(Icone("b_cos_0_aldren", 54, 0)); var mt = Texto(_e.PaginasAchadas >= T && _e.PorLer == 0 ? "Você leu o livro todo e ganhou o Manto de Aldren." : "Leia o livro inteiro para ganhar o Manto de Aldren.", 14, Creme); mt.style.flexShrink = 1; mt.style.marginLeft = 9; man.Add(mt);
        }

        // ---------- o pergaminho: "A tinta voltou" ----------
        VisualElement _avisoLivro; float _avisoLivroT;
        /// <summary>Mostra o aviso da página nova, sem parar o jogo. Some sozinho em 15 segundos.</summary>
        public void AvisaPagina(int p)
        {
            FechaAvisoDoLivro(); LetrasDoLivro(); int c = _e.CapituloDa[p]; var a = _avisoLivro = Caixa(new VisualElement(), PapelLivro, 14); a.style.position = Position.Absolute; a.style.width = 300; a.style.alignItems = Align.Center; Folga(a, 14, 12); a.Add(NoPapel("A tinta voltou", 15, TintaFraca, _fMao, true)); a.Add(NoPapel(_e.OLivro.capitulos[c].titulo, 26, TintaLivro, _fPena, true)); var tx = Ignora(Texto(p == _e.PrimeiraDoCapitulo(c) ? "Um capítulo novo apareceu no livro da torre." : "Mais uma página do livro da torre pode ser lida.", 14, TintaLivro)); tx.style.unityTextAlign = TextAnchor.MiddleCenter; tx.style.marginTop = 2; a.Add(tx);
            var l = Linha(a); l.style.marginTop = 8; void Bt(string s, Color cor, Action faz) { var b = Meio(Caixa(new VisualElement(), cor, 11)); b.style.width = 116; b.style.height = 42; b.style.marginLeft = b.style.marginRight = 5; b.Add(Titulo(s, 17, LetraDe(cor))); Clica(b, faz); l.Add(b); } Bt("Ler", Botao, () => { FechaAvisoDoLivro(); AbreLivro(FolhaDaPagina(p)); }); Bt("Depois", Azul, FechaAvisoDoLivro); _avisoLivroT = 15; _raiz.Insert(_raiz.IndexOf(_livro), a); LugarDoAviso(1);
        }
        void LugarDoAviso(float k) { _avisoLivro.style.left = Mathf.Max(8, (_faixaL - 300) / 2); _avisoLivro.style.top = (_empe ? 206 : 120) - 40 * (1 - k) * (1 - k); _avisoLivro.style.opacity = k; }
        void FechaAvisoDoLivro() { if (_avisoLivro != null) { _avisoLivro.RemoveFromHierarchy(); _avisoLivro = null; } }

        // ---------- o livro aberto ----------
        VisualElement _ler, _livroAberto, _baixoE, _baixoD, _vira1, _vira2, _sombra1, _sombra2, _pena; Label _ondeEsta, _premioLido; int _folha; bool _dupla, _abrindo; float _viraT = -1, _meiaL, _meiaA; int _viraDe, _viraPara;
        struct Palavra { public VisualElement E; public float T0, D, O; } readonly List<Palavra> _escreve = new List<Palavra>(); float _escreveT;
        public bool LivroAberto { get { return _ler != null; } }
        /// <summary>A folha da esquerda de uma dupla é sempre ímpar; a frente fica sozinha na direita.</summary>
        int Esquerda(int f) { return _dupla ? (f % 2 == 0 ? f - 1 : f) : f; }
        public void AbreLivro(int folha)
        {
            FechaLivro(); FechaAvisoDoLivro(); LetrasDoLivro(); ListaFolhas(); _pena = null; _dupla = !_empe && _wl > 860 && _hl > 480; _folha = Esquerda(Mathf.Clamp(folha, 0, _folhas.Count - 1));
            float larg = _dupla ? Mathf.Min(1040, _wl - 120) : Mathf.Min(520, _wl - 24); _meiaA = Mathf.Min(_dupla ? 610 : 640, _hl - 104); _meiaL = _dupla ? larg / 2 : larg;
            _ler = Solto(_raiz, 0, 0, 0, 0); _ler.style.backgroundColor = new Color(0.02f, 0.024f, 0.047f, 0.86f); _ler.style.alignItems = Align.Center; _ler.style.justifyContent = Justify.Center; _ler.pickingMode = PickingMode.Position;
            _livroAberto = new VisualElement(); _livroAberto.style.width = larg; _livroAberto.style.height = _meiaA; _livroAberto.style.flexShrink = 0; _ler.Add(_livroAberto); _ler.Add(Navega()); _abrindo = true; _viraDe = -9; _viraPara = _folha; _viraT = Opc.calmo ? 1 : 0; AoVirarPagina?.Invoke(); PoeMetades(); Mostra();
        }
        public void FechaLivro() { if (_ler == null) return; _ler.RemoveFromHierarchy(); _ler = null; _escreve.Clear(); _viraT = -1; _assina = ""; Atualiza(); }
        VisualElement Navega()
        {
            var l = new VisualElement(); l.style.flexDirection = FlexDirection.Row; l.style.alignItems = Align.Center; l.style.justifyContent = Justify.Center; l.style.marginTop = 12; l.style.flexShrink = 0; void Seta(int d) { var b = Meio(Caixa(new VisualElement(), Azul, 13)); b.style.width = 58; b.style.height = 46; var s = Ignora(new VisualElement()); s.style.width = 20; s.style.height = 24; s.generateVisualContent += c => { var p = c.painter2D; p.fillColor = CremeClaro; p.BeginPath(); if (d > 0) { p.MoveTo(new Vector2(3, 1)); p.LineTo(new Vector2(19, 12)); p.LineTo(new Vector2(3, 23)); } else { p.MoveTo(new Vector2(17, 1)); p.LineTo(new Vector2(1, 12)); p.LineTo(new Vector2(17, 23)); } p.ClosePath(); p.Fill(); }; b.Add(s); Clica(b, () => Vira(d)); l.Add(b); }
            Seta(-1); var m = new VisualElement(); m.style.width = _dupla ? 250 : 138; m.style.alignItems = Align.Center; _ondeEsta = Texto("", 14, Creme); _ondeEsta.style.unityTextAlign = TextAnchor.MiddleCenter; m.Add(_ondeEsta); _premioLido = Titulo("", 15, Verde); _premioLido.style.unityTextAlign = TextAnchor.MiddleCenter; m.Add(_premioLido); l.Add(m); Seta(1);
            var x = Meio(Caixa(new VisualElement(), Botao, 13)); x.style.width = 104; x.style.height = 46; x.style.marginLeft = 12; x.Add(Titulo("Fechar", 18, LetraDe(Botao))); Clica(x, FechaLivro); l.Add(x); return l;
        }
        /// <summary>O que o capítulo lido acabou de dar, escrito embaixo do livro.</summary>
        public void PremioDeLeitura(string s) { if (_premioLido != null) _premioLido.text = s; }

        // uma metade do livro: o couro e, em cima dele, a folha
        VisualElement Metade(int f, bool esq, bool nova, bool solta = false) // solta: só a folha, sem o couro, para virar
        {
            var m = Ignora(new VisualElement()); m.style.position = Position.Absolute; m.style.top = 0; m.style.left = esq || !_dupla ? 0 : _meiaL; m.style.width = _meiaL; m.style.height = _meiaA; m.style.backgroundColor = solta ? Vazio : Couro; Borda(m, 3.5f, solta ? Vazio : Preto); Cantos(m, esq && _dupla ? 16 : _dupla ? 0 : 5, esq && _dupla ? 0 : 16); if (_dupla) { if (esq) m.style.borderRightWidth = 0; else m.style.borderLeftWidth = 0; }
            var o = Ignora(Solto(m, esq && _dupla ? 2 : _dupla ? 0 : 9, 2, esq && _dupla ? 0 : 2, 2)); Borda(o, 3, solta ? Vazio : OuroVelho); Cantos(o, esq && _dupla ? 12 : 0, esq && _dupla ? 0 : 12); if (_dupla) { if (esq) o.style.borderRightWidth = 0; else o.style.borderLeftWidth = 0; }
            // a beirada das folhas de baixo e a folha de cima
            for (int i = solta ? 0 : 2; i >= 0; i--) { float d = 10 + i * -2.5f + 4; var p = Ignora(Solto(m, esq && _dupla ? d : _dupla ? 0 : 16, 13, esq && _dupla ? 0 : d, 13 - i * 2.5f)); p.style.backgroundColor = i == 0 ? PapelLivro : i == 1 ? H("#dcc593") : H("#c9ad7a"); Borda(p, i == 0 ? 2 : 1.5f, Preto); Cantos(p, esq && _dupla ? 9 : 2, esq && _dupla ? 2 : 9); if (i == 0) { p.style.overflow = Overflow.Hidden; Miolo(p, f, esq, nova, _meiaL - 16 - (_dupla ? 0 : 14), _meiaA - 30); for (int s = 0; s < 9; s++) { var g = Ignora(Solto(p, esq && _dupla ? Livre : s * 5, 0, esq && _dupla ? s * 5 : Livre, 0)); g.style.width = 5.5f; g.style.backgroundColor = new Color(0.45f, 0.29f, 0.1f, 0.36f * Mathf.Pow(1 - s / 9f, 1.6f)); } } }
            return m;
        }
        static void Borda(VisualElement e, float g, Color c) { e.style.borderLeftWidth = e.style.borderRightWidth = e.style.borderTopWidth = e.style.borderBottomWidth = g; e.style.borderLeftColor = e.style.borderRightColor = e.style.borderTopColor = e.style.borderBottomColor = c; }
        static void Cantos(VisualElement e, float esq, float dir) { e.style.borderTopLeftRadius = e.style.borderBottomLeftRadius = esq; e.style.borderTopRightRadius = e.style.borderBottomRightRadius = dir; }
        VisualElement Capa()
        {
            var m = Ignora(new VisualElement()); m.style.position = Position.Absolute; m.style.top = 0; m.style.left = _dupla ? _meiaL : 0; m.style.width = _meiaL; m.style.height = _meiaA; m.style.backgroundColor = Couro; Borda(m, 3.5f, Preto); Cantos(m, 5, 16); m.style.alignItems = Align.Center; m.style.justifyContent = Justify.Center; m.style.paddingLeft = 30; m.style.paddingRight = 14; var lb = Ignora(Solto(m, 0, 0, Livre, 0)); lb.style.width = 24; lb.style.backgroundColor = CouroEscuro; lb.style.borderRightWidth = 3; lb.style.borderRightColor = Preto; var o = Ignora(Solto(m, 42, 18, 18, 18)); Borda(o, 3, OuroVelho); Cantos(o, 6, 12); var o2 = Ignora(Solto(m, 51, 27, 27, 27)); Borda(o2, 1.5f, OuroVelho); Cantos(o2, 3, 8);
            m.Add(NoPapel("História\nda Torre", Mathf.Min(62, _meiaL * 0.13f), H("#ffe08a"), _fPena, true)); var ic = Icone("i_mana", Mathf.Min(150, _meiaL * 0.32f), 0); ic.style.marginTop = ic.style.marginBottom = 16; m.Add(ic); m.Add(NoPapel("escrita por Ilvara", 22, H("#f2d9a0"), _fMao, true)); return m;
        }
        VisualElement Ornamento() { var e = Ignora(new VisualElement()); e.style.width = 200; e.style.height = 16; e.style.flexShrink = 0; e.generateVisualContent += c => { var p = c.painter2D; var cor = H("#8a5a2a"); p.strokeColor = p.fillColor = cor; p.lineWidth = 2; p.lineCap = LineCap.Round; p.BeginPath(); p.MoveTo(new Vector2(4, 8)); p.LineTo(new Vector2(76, 8)); p.Stroke(); p.BeginPath(); p.MoveTo(new Vector2(124, 8)); p.LineTo(new Vector2(196, 8)); p.Stroke(); foreach (var q in new[] { new Vector2(100, 7), new Vector2(84, 3), new Vector2(116, 3) }) { p.BeginPath(); p.MoveTo(new Vector2(q.x, 8 - q.y)); p.LineTo(new Vector2(q.x + q.y, 8)); p.LineTo(new Vector2(q.x, 8 + q.y)); p.LineTo(new Vector2(q.x - q.y, 8)); p.ClosePath(); p.Fill(); } }; return e; }

        // o que está escrito em cada folha
        void Miolo(VisualElement p, int f, bool esq, bool nova, float w, float h)
        {
            if (f >= _folhas.Count) return; p.style.alignItems = Align.Center; p.style.justifyContent = Justify.Center; int n = _e.PaginasAchadas, T = _e.Paginas.Count; bool baixa = h < 430; float alto = Mathf.Max(60, h - (baixa ? 170 : 210)), cena = Mathf.Min(Mathf.Min(430, w - 50), alto / 0.75f);
            if (f < 0) { var r = NoPapel("Este livro mora na torre.", 20, TintaFraca, _fMao, true); r.style.opacity = 0.75f; p.Add(r); var or = Ornamento(); or.style.marginTop = 8; p.Add(or); return; } var F = _folhas[f];
            if (F.C < 0) { p.Add(NoPapel("História da Torre", baixa ? 32 : 44, TintaLivro, _fPena, true)); p.Add(Ornamento()); p.Add(Desenho(5, Mathf.Min(cena, 330))); var t = NoPapel(n >= T ? "Todas as páginas voltaram." : "A Névoa apagou estas páginas.\nA tinta volta aos poucos.", 16, TintaFraca, _fMao, true); p.Add(t); return; }
            var C = _e.OLivro.capitulos[F.C];
            if (F.N < 0)
            {
                bool on = n > _e.PrimeiraDoCapitulo(F.C); p.Add(NoPapel("Capítulo " + (F.C + 1), 17, TintaFraca, _fMao, true)); var t = NoPapel(TituloDoCapitulo(F.C), baixa || !_dupla ? 30 : 40, TintaLivro, _fPena, true); t.style.maxWidth = Length.Percent(92); t.style.opacity = on ? 1 : 0.2f; p.Add(t); var o = Ornamento(); o.style.marginTop = 4; if (!on) o.style.opacity = 0.2f; p.Add(o); var d = Desenho(F.C, cena); d.style.marginTop = 8; if (!on) d.style.opacity = 0.1f; p.Add(d); if (on) { var q = NoPapel(C.quem == "O mago" ? "pelo mago" : "por " + C.quem, 18, TintaLivro, _fMao, true); q.style.marginTop = 2; p.Add(q); } return;
            }
            bool tem = F.N < n; p.style.justifyContent = Justify.FlexStart; p.style.paddingTop = baixa ? 22 : 46; Texto(p, F.N, tem, nova && tem, w - (_dupla ? 88 : 48), h - 96); var num = NoPapel((F.N + 1).ToString(), 17, TintaFraca, _fMao, true); num.style.position = Position.Absolute; num.style.left = num.style.right = 0; num.style.bottom = 3; p.Add(num);
            if (!tem) { var nt = Ignora(Texto(F.N > n ? "A Névoa apagou esta página." : _e.PertoDaPagina(F.N) >= 1 ? "A tinta volta na próxima horda vencida ou no Despertar." : _e.PedidoDaPagina(F.N) + " para a tinta voltar.", 15, Ferrugem)); nt.style.unityTextAlign = TextAnchor.MiddleCenter; nt.style.marginTop = 10; nt.style.maxWidth = w - 50; p.Add(nt); }
        }
        // troca as letras sempre do mesmo jeito: parece escrita, mas não dá para ler e não entrega a história
        static string Embaralha(string s, int k)
        {
            const string V = "aeiou", A = "áéíóúâêôãõà", C = "bcdfglmnprstvz"; var r = new char[s.Length]; int w = k, ini = 0; for (int i = 0; i < s.Length; i++) { char ch = s[i], l = char.ToLowerInvariant(ch); if (ch == ' ') { w++; ini = i + 1; r[i] = ch; continue; } int q = w * 5 + (i - ini) * 3 + l; char x = V.IndexOf(l) >= 0 || A.IndexOf(l) >= 0 ? V[q % 5] : (l >= 'a' && l <= 'z') || l == 'ç' ? C[q % C.Length] : l; r[i] = l == ch ? x : char.ToUpperInvariant(x); } return new string(r);
        }
        // mão de gente: cada palavra sai um pouco torta, mais alta ou mais baixa, mais clara ou mais escura
        void Texto(VisualElement p, int n, bool tem, bool nova, float w, float h)
        {
            var P = _e.Paginas[n]; bool cav = P.quem == "O cavaleiro", mor = P.quem == "Morvan", mago = P.quem == "O mago", nome = _e.SabeONome; var fonte = cav ? _fCav : mor ? _fMorvan : mago ? _fMago : _fMao; var cor = cav ? H("#4a4a52") : mor ? H("#0c4a42") : mago ? H("#1e348c") : H("#2a1608");
            float largo = mor ? 0.66f : mago ? 0.5f : cav ? 0.56f : 0.6f, linha = mor ? 2.1f : mago ? 1.65f : cav ? 1.85f : 1.95f, hz = Mathf.Clamp(Mathf.Sqrt((h - 40) * w / (P.texto.Length * 1.08f * largo * linha)), 12, mago ? 23 : mor ? 17 : 20), alt = hz * linha; var c = Ignora(new VisualElement()); c.style.flexDirection = FlexDirection.Row; c.style.flexWrap = Wrap.Wrap; c.style.width = w; c.style.flexShrink = 0; p.Add(c);
            double perto = !tem && n == _e.PaginasAchadas ? Math.Min(1, _e.PertoDaPagina(n)) * 55 : 0; var ps = P.texto.Split(' '); float t = 0.35f; bool anima = nova && !Opc.calmo; float ritmo = Mathf.Min(0.034f, 7f / P.texto.Length);
            for (int i = 0; i < ps.Length; i++)
            {
                string s = ps[i]; float gira = ((i * 53 + n * 7) % 7 - 3) * 0.4f, sobe = ((i * 29 + n) % 5 - 2) * 0.6f, op = 1 - (i * 31 + n * 3) % 6 * 0.035f; VisualElement e;
                if (s.Contains("{N}") && !nome) { e = Ignora(new VisualElement()); e.style.width = hz * 3.2f; e.style.height = alt; e.style.justifyContent = Justify.Center; var m = Ignora(new VisualElement()); m.style.height = hz * 0.8f; m.style.backgroundColor = TintaLivro; m.style.borderTopLeftRadius = hz * 0.35f; m.style.borderTopRightRadius = hz * 0.5f; m.style.borderBottomRightRadius = hz * 0.3f; m.style.borderBottomLeftRadius = hz * 0.45f; e.Add(m); gira = -1.5f; if (!tem) op = 0.16f; }
                else if (!tem) { bool volta = (i * 37 + n * 11) % 100 < perto; e = NoPapel(volta ? s.Replace("{N}", "Aldren") : Embaralha(s.Replace("{N}", "Aldren"), i + n), hz, cor, fonte); op = volta ? 0.72f : i % 5 == 0 ? 0.28f : i % 3 == 2 ? 0.1f : 0.2f; }
                else if (cav && !s.Contains("{N}")) { e = Ignora(new VisualElement()); e.style.flexDirection = FlexDirection.Row; for (int k = 0; k < s.Length; k++) { var l = NoPapel(s[k].ToString(), hz, cor, fonte); l.style.rotate = new Rotate(((i * 13 + k * 29) % 9 - 4) * 1.6f); l.style.marginTop = ((i * 7 + k * 17) % 5 - 2) * 0.8f; l.style.opacity = 1 - (i + k * 3) % 5 * 0.06f; l.style.height = alt; l.style.unityTextAlign = TextAnchor.MiddleLeft; e.Add(l); } }
                else if (i == 0) { e = Ignora(new VisualElement()); e.style.flexDirection = FlexDirection.Row; e.style.alignItems = Align.Center; var a = NoPapel(s.Substring(0, 1), hz * 1.6f, cor, fonte); a.style.marginTop = -hz * 0.45f; e.Add(a); e.Add(NoPapel(s.Substring(1), hz, cor, fonte)); }
                else e = NoPapel(s.Replace("{N}", "Aldren"), hz, s.Contains("{N}") || (nome && s.StartsWith("Aldren", StringComparison.Ordinal)) ? Ferrugem : cor, fonte);
                if (e is Label lb) { lb.style.whiteSpace = WhiteSpace.NoWrap; lb.style.unityTextAlign = TextAnchor.MiddleLeft; } e.style.height = alt; e.style.marginRight = hz * 0.42f; e.style.rotate = new Rotate(gira); e.style.top = sobe; c.Add(e); Escreve(e, op, anima, ref t, Mathf.Max(0.05f, s.Length * ritmo));
            }
            if (tem && !cav) { var q = NoPapel("— " + P.quem, mago ? 24 : mor ? 17 : 22, cor, fonte); q.style.alignSelf = Align.FlexEnd; q.style.marginRight = _dupla ? 50 : 26; q.style.marginTop = 6; p.Add(q); t += 0.15f; Escreve(q, 1, anima, ref t, 0.5f); }
        }
        void Escreve(VisualElement e, float op, bool anima, ref float t, float d) { e.style.opacity = anima ? 0 : op; if (anima) { _escreve.Add(new Palavra { E = e, T0 = t, D = d, O = op }); t += d; } }

        // ---------- virar ----------
        void PoeMetades()
        {
            _livroAberto.Clear(); _vira1 = _vira2 = _baixoE = _baixoD = null; bool indo = _viraT >= 0 && _viraT < 1; int a = _viraDe, b = _viraPara; bool frente = b > a;
            bool Nova(int f) { return f >= 0 && f < _folhas.Count && _folhas[f].N >= 0 && _folhas[f].N < _e.PaginasAchadas && !_e.Leu(_folhas[f].N); }
            VisualElement M(int f, bool esq, bool solta = false) { return Metade(f, esq, Nova(f), solta); } VisualElement Sombra(VisualElement m) { var s = Ignora(Solto(_abrindo ? m : m[1], 0, 0, 0, 0)); s.style.backgroundColor = H("#3a2208"); s.style.opacity = 0; return s; }
            if (!indo) { _escreve.Clear(); if (_dupla) { _livroAberto.Add(M(b, true)); _livroAberto.Add(M(b + 1, false)); } else _livroAberto.Add(M(b, false)); return; }
            if (_dupla)
            {
                if (_abrindo) { _baixoD = M(b + 1, false); _vira1 = Capa(); _vira2 = M(b, true); } else if (frente) { _baixoE = M(a, true); _baixoD = M(b + 1, false); _vira1 = M(a + 1, false, true); _vira2 = M(b, true, true); } else { _baixoE = M(b, true); _baixoD = M(a + 1, false); _vira1 = M(a, true, true); _vira2 = M(b + 1, false, true); }
                if (_baixoE != null) _livroAberto.Add(_baixoE); _livroAberto.Add(_baixoD); _livroAberto.Add(_vira1); _livroAberto.Add(_vira2); bool v1Dir = _abrindo || frente; _vira1.style.transformOrigin = new TransformOrigin(v1Dir ? 0 : _meiaL, _meiaA / 2, 0); _vira2.style.transformOrigin = new TransformOrigin(v1Dir ? _meiaL : 0, _meiaA / 2, 0); _sombra1 = Sombra(_vira1); _sombra2 = Sombra(_vira2); 
            }
            else { var cima = _abrindo ? Capa() : M(frente ? a : b, false, true); _baixoD = M(frente || _abrindo ? b : a, false); _livroAberto.Add(_baixoD); _livroAberto.Add(cima); _vira1 = cima; _vira1.style.transformOrigin = new TransformOrigin(0, _meiaA / 2, 0); _sombra1 = Sombra(_vira1); }
        }
        void Vira(int d)
        {
            if (_ler == null || _viraT >= 0) return; int f = _folha + d * (_dupla ? 2 : 1); if (f > _folhas.Count - 1 || f < (_dupla ? -1 : 0)) return; Mostra2(); _abrindo = false; _viraDe = _folha; _viraPara = f; _viraT = Opc.calmo ? 1 : 0; AoVirarPagina?.Invoke(); _escreve.Clear(); _premioLido.text = ""; PoeMetades(); Mostra();
        }
        void Mostra2() { foreach (var p in _escreve) p.E.style.opacity = p.O; _escreve.Clear(); if (_pena != null) Ve(_pena, false); }
        // desenha o quadro da virada: a folha encurta até ficar de pé no meio e se abre do outro lado
        void Mostra()
        {
            if (_viraT >= 1) { _viraT = -1; _folha = _viraPara; PoeMetades(); _escreveT = 0; Le(); return; } if (_viraT < 0) return; float k = Macio(_viraT), s, al = 1 + 0.035f * Mathf.Sin(k * Mathf.PI); 
            if (_dupla) { bool um = k < 0.5f; s = Mathf.Abs(Mathf.Cos(k * Mathf.PI)); Ve(_vira1, um); Ve(_vira2, !um); var v = um ? _vira1 : _vira2; v.style.scale = new Scale(new Vector3(Mathf.Max(0.002f, s), al, 1)); (um ? _sombra1 : _sombra2).style.opacity = 0.5f * (1 - s); }
            else { bool volta = !_abrindo && _viraPara < _viraDe; float q = volta ? 1 - k : k; s = Mathf.Cos(q * Mathf.PI / 2); _vira1.style.scale = new Scale(new Vector3(Mathf.Max(0.002f, s), al, 1)); _sombra1.style.opacity = 0.5f * (1 - s); }
            string t = Onde(_viraPara); if (_ondeEsta.text != t) _ondeEsta.text = t;
        }
        string Onde(int f) { int a = -1, b = -1, c = -1; for (int i = f; i < f + (_dupla ? 2 : 1); i++) if (i >= 0 && i < _folhas.Count) { if (_folhas[i].C >= 0) c = _folhas[i].C; if (_folhas[i].N >= 0) { if (a < 0) a = _folhas[i].N; b = _folhas[i].N; } } return c < 0 ? "Começo do livro" : a < 0 ? "Capítulo " + (c + 1) : a == b ? "Página " + (a + 1) + " de " + _e.Paginas.Count : "Páginas " + (a + 1) + " e " + (b + 1) + " de " + _e.Paginas.Count; }
        // as páginas à vista contam como lidas
        void Le() { _ondeEsta.text = Onde(_folha); for (int i = _folha; i < _folha + (_dupla ? 2 : 1); i++) if (i >= 0 && i < _folhas.Count && _folhas[i].N >= 0 && _folhas[i].N < _e.PaginasAchadas && !_e.Leu(_folhas[i].N)) AoLerPagina?.Invoke(_folhas[i].N); }
        void PassoDoLivro(float dt)
        {
            if (_avisoLivro != null) { _avisoLivroT -= dt; LugarDoAviso(Mathf.Clamp01(Mathf.Min((15 - _avisoLivroT) * 4, _avisoLivroT * 3))); if (_avisoLivroT <= 0 || _lutando) FechaAvisoDoLivro(); } if (_ler == null) return;
            if (_dupla != (!_empe && _wl > 860 && _hl > 480)) { AbreLivro(Mathf.Max(0, _folha)); return; } if (_viraT >= 0) { _viraT += dt / (_abrindo ? 1.1f : 0.75f); Mostra(); return; }
            if (_escreve.Count == 0) return; _escreveT += dt; VisualElement vez = null; float kv = 0; bool falta = false; foreach (var p in _escreve) { float k = Mathf.Clamp01((_escreveT - p.T0) / p.D); p.E.style.opacity = p.O * k; if (k < 1) falta = true; if (k > 0 && k < 1) { vez = p.E; kv = k; } }
            if (_pena == null) { _pena = Icone("b_opc_hist_pena", 120, 0); _pena.style.position = Position.Absolute; _ler.Add(_pena); Ve(_pena, false); } if (!falta) { Ve(_pena, false); _escreve.Clear(); return; } if (vez == null) return; var r = vez.worldBound; if (!(r.width > 0)) return; var q = _ler.WorldToLocal(new Vector2(r.xMin + r.width * kv, r.yMin + r.height * (0.62f + 0.06f * Mathf.Sin(_escreveT * 40)))); _pena.style.left = q.x - 120 * (0.5f + 0.179f); _pena.style.top = q.y - 120 * (0.5f + 0.391f); Ve(_pena, true);
        }
    }
}
