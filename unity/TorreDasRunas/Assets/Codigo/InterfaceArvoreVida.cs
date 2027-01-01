using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>O que se mexe na Árvore Rúnica: o céu, os anéis de runas, a energia nos galhos, a festa ao aprender e a árvore crescendo num marco novo.</summary>
    public partial class Interface
    {
        class Mote { public VisualElement E; public NoTela De, Para; public float T, V; public bool Festa; }
        class Centelha { public VisualElement E; public Vector2 P, V; public float T = 9, Dura, De, Ate, Gira, Op = 1; public string Img = ""; }
        VisualElement _ceuLonge, _arvoreMeio, _selNo, _medalha, _placaM, _aneisArv; bool _medalhaPronta; float _tArv, _placaMT = 9, _expT = -1, _expR, _expZ0, _expZ1; int _expDe; Vector2 _expO; bool _brota;
        readonly List<Mote> _motes = new List<Mote>(); readonly List<Centelha> _centelhas = new List<Centelha>(); readonly List<VisualElement> _piscam = new List<VisualElement>(), _aneis = new List<VisualElement>(), _luzRamo = new List<VisualElement>(); readonly List<NoTela[]> _acesos = new List<NoTela[]>();

        // ---------- montar ----------
        VisualElement Figura(VisualElement pai, string img) { var v = Ignora(new VisualElement()); v.style.position = Position.Absolute; if (!_icones.TryGetValue(img, out var x)) _icones[img] = x = Resources.Load<Texture2D>(img.Contains("/") ? img : "Icones/" + img); v.style.backgroundImage = new StyleBackground(x); pai.Add(v); return v; }
        VisualElement Cobre(VisualElement pai, string img, float t) { var v = Figura(pai, img); v.style.width = v.style.height = Length.Percent(100 * t); v.style.left = v.style.top = Length.Percent(50 - 50 * t); return v; }
        static void Tinge(VisualElement v, Color c) { v.style.unityBackgroundImageTintColor = c; }
        static float Sorte(int i) { return Mathf.Repeat(Mathf.Sin(i * 12.9898f + 4.1f) * 43758.5f, 1); }
        void MontaCeuDaArvore()
        {
            _ceuLonge = Figura(_mapa, "r_ceu"); _ceuLonge.style.left = _ceuLonge.style.top = -110; Mede(); _mapa.RegisterCallback<GeometryChangedEvent>(e => Mede()); _piscam.Clear();
            for (int i = 0; i < 16; i++) { var s = Figura(_ceuLonge, "r_faisca"); float t = 9 + 13 * Sorte(i + 40); s.style.width = s.style.height = t; s.style.left = Length.Percent(4 + 92 * Sorte(i)); s.style.top = Length.Percent(4 + 92 * Sorte(i + 20)); Tinge(s, i % 3 == 0 ? H("#9deaff") : i % 3 == 1 ? H("#fff0b8") : H("#cbbcff")); _piscam.Add(s); }
        }
        void Mede() { float l = Mathf.Max(_mapa.layout.width, _mapa.layout.height); if (float.IsNaN(l) || l < 10) l = 900; _ceuLonge.style.width = _ceuLonge.style.height = l + 220; }
        void MontaVidaDaArvore()
        {
            _aneis.Clear(); _luzRamo.Clear(); _motes.Clear(); _centelhas.Clear(); _expT = -1; _placaMT = 9; _aneisArv = Ignora(new VisualElement()); _aneisArv.style.position = Position.Absolute; _aneisArv.style.left = _aneisArv.style.top = 0; _fundoArv.RemoveFromHierarchy(); _ceu.Add(_aneisArv);
            for (int i = 0; i < 9; i++) _luzRamo.Add(Figura(_aneisArv, "r_halo"));
            for (int d = 1; d < _e.D.marcos.Length; d++) { int k = d; var a = Ignora(new VisualElement()); a.style.position = Position.Absolute; a.generateVisualContent += m => PintaAnel(m, k); _aneisArv.Add(a); _aneis.Add(a); }
            _arvoreMeio = Figura(_ceu, "r_arvore"); _ceu.Add(_fundoArv); for (int i = 0; i < 30; i++) { var v = Figura(_ceu, "r_halo"); var n = Figura(v, "r_faisca"); n.style.width = n.style.height = Length.Percent(56); n.style.left = n.style.top = Length.Percent(22); Ve(v, false); _motes.Add(new Mote { E = v }); }
            _selNo = Figura(_ceu, "r_sel"); for (int i = 0; i < 26; i++) { var v = Figura(_ceu, "r_faisca"); v.style.left = v.style.top = -50; v.style.width = v.style.height = 100; Ve(v, false); _centelhas.Add(new Centelha { E = v }); }
        }
        // um anel de runas: dois fios, losangos e letras antigas; aceso quando o marco está aberto
        void PintaAnel(MeshGenerationContext c, int d)
        {
            var p = c.painter2D; float r = RaioDoAnel(d) * _zArv, w = Mathf.Min(1, _zArv + 0.2f); var m = new Vector2(r + 20, r + 20); bool on = d <= _e.Marco && !(_expT >= 0 && _expR < RaioDoAnel(d)); Color cor = on ? H("#f2c45a") : H("#8f86e6"); cor.a = on ? 0.5f : 0.22f; p.strokeColor = cor; p.lineCap = LineCap.Round;
            p.lineWidth = (on ? 2.4f : 1.4f) * w; p.BeginPath(); p.Arc(m, r, Angle.Degrees(0), Angle.Degrees(360)); p.Stroke(); if (!on) return; cor.a = 0.22f; p.strokeColor = cor; p.lineWidth = w; p.BeginPath(); p.Arc(m, r - 15 * w, Angle.Degrees(0), Angle.Degrees(360)); p.Stroke(); int n = 8 + d * 4; cor.a = 0.6f; p.strokeColor = cor; p.lineWidth = 1.8f * w;
            for (int i = 0; i < n; i++)
            {
                float a = 2 * Mathf.PI * i / n; var f = new Vector2(Mathf.Cos(a), Mathf.Sin(a)); var l = new Vector2(-f.y, f.x); Func<float, float, Vector2> q = (x, y) => m + f * (r - 7.5f * w + y * 5 * w) + l * (x * 5 * w); p.BeginPath(); int t = (i * 5 + d) % 6;
                if (t == 0) { p.MoveTo(q(0, 1)); p.LineTo(q(0.7f, 0)); p.LineTo(q(0, -1)); p.LineTo(q(-0.7f, 0)); p.ClosePath(); } else { p.MoveTo(q(-0.4f, -1)); p.LineTo(q(-0.4f, 1)); p.LineTo(q(0.5f, t % 2 == 0 ? 0.3f : 0.7f)); if (t < 4) p.LineTo(q(-0.4f, 0)); if (t == 1 || t == 5) p.LineTo(q(0.5f, -1)); }
                p.Stroke();
            }
        }

        // ---------- lugares ----------
        static float Volta(float t) { t = Mathf.Clamp01(t) - 1; return 1 + 2.4f * t * t * t + 1.4f * t * t; }
        Vector2 Onde(NoTela n) { return n.A >= 1 || n.Pai == null ? n.P : n.Pai.P + (n.P - n.Pai.P) * Volta(n.A); }
        Vector2 Dobra(NoTela a, NoTela b) { Vector2 A = Onde(a), B = Onde(b), d = B - A; int h = 0; foreach (char c in b.E.id) h = h * 31 + c; return (A + B) / 2 + new Vector2(-d.y, d.x) * ((h & 1) == 0 ? 0.11f : -0.11f); }
        void PoeVida()
        {
            float z = _zArv, R = RaioDoAnel(AnelVisivel) + 60, t = 344 * z; _arvoreMeio.style.width = _arvoreMeio.style.height = t; _arvoreMeio.style.left = -t / 2; _arvoreMeio.style.top = -t / 2;
            for (int i = 0; i < _aneis.Count; i++) { bool v = i + 1 <= AnelVisivel; Ve(_aneis[i], v); if (!v) continue; float r = RaioDoAnel(i + 1) * z + 20; _aneis[i].style.left = _aneis[i].style.top = -r; _aneis[i].style.width = _aneis[i].style.height = 2 * r; _aneis[i].MarkDirtyRepaint(); }
            for (int i = 0; i < _luzRamo.Count; i++)
            {
                bool v = i < _desenho.setores.Length; Ve(_luzRamo[i], v); if (!v) continue; var s = _desenho.setores[i]; var r = Array.Find(_e.D.ramos, x => x.id == s.ramo); if (r == null) { Ve(_luzRamo[i], false); continue; }
                float a = (s.a0 + s.a1) / 2, l = Mathf.Min(1.5f, Mathf.Abs(s.a1 - s.a0) + 0.35f) * R * 1.05f * z; var c = H(r.cor); c.a = (_e.AneisDoRamo(r.id) > 0 ? 0.42f : 0.26f) * (_ramoSel != "" && _ramoSel != r.id ? 0.3f : 1); Tinge(_luzRamo[i], c); _luzRamo[i].style.width = _luzRamo[i].style.height = l; _luzRamo[i].style.left = Mathf.Cos(a) * R * 0.62f * z - l / 2; _luzRamo[i].style.top = Mathf.Sin(a) * R * 0.62f * z - l / 2;
            }
        }

        // ---------- a cara de cada ponto ----------
        void Veste(NoTela n)
        {
            var e = n.E; int l = _e.Nivel(e.id); bool raiz = e.id == "raiz", cheio = l >= e.max && !raiz, aberto = !n.Espera && _e.Aberto(e), fora = e.escolha != "" && l > 0 && _e.Escolhido(e.escolha) != e.id; n.Pode = !n.Espera && _e.PodeAprender(e); var cor = H(e.cor); string t = cheio ? "r_pedra" : raiz && l >= e.max ? "r_ouro" : l > 0 ? "r_meio" : aberto ? "r_aberto" : "r_pedra"; if (e.grande || e.id == "raiz") t += "_g";
            if (n.Traje != t) { n.Traje = t; Troca(n.Moldura, t); } // o que já acabou some no fundo: cinza, sem cor nem brilho. O que ainda não dá para aprender continua com a cor do ramo, só mais escura
            Tinge(n.Gema, cheio ? H("#343a58") : l > 0 ? Color.Lerp(cor, Color.white, 0.12f) : aberto ? Color.Lerp(cor, H("#3a4590"), 0.35f) : Color.Lerp(cor, H("#1c2148"), 0.36f)); Tinge(n.Moldura, cheio ? H("#4d5474") : Color.white); Tinge(n.Ic, cheio ? H("#8a90ac") : Color.white); n.Ic.style.opacity = cheio ? 0.42f : l > 0 ? 1 : aberto ? 0.95f : 0.75f; n.Moldura.style.opacity = cheio ? 0.55f : 1; n.Gema.style.opacity = cheio ? 0.6f : 1; n.Partes = e.max; n.Feitas = l; n.Anel.MarkDirtyRepaint(); Ve(n.Halo, n.Pode); if (n.Pode) Tinge(n.Halo, H("#8dffb0"));
            n.R.style.opacity = _ramoSel != "" && e.ramo != _ramoSel ? 0.22f : fora ? 0.5f : 1; n.Num.text = l + "/" + e.max; Ve(n.Num, NumVisivel(n)); n.Num.style.color = n.Pode ? Verde : l > 0 || aberto ? Creme : H("#8088ae");
        }
        void CabecaDoNo(DadoNo e, int l)
        {
            var a = Linha(_cartaoNo); var b = Ignora(new VisualElement()); b.style.width = b.style.height = 58; b.style.flexShrink = 0; b.style.marginRight = 14; b.style.marginLeft = 6; b.style.marginTop = b.style.marginBottom = 5; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; a.Add(b); bool aberto = _e.Aberto(e);
            Cobre(b, (l >= e.max ? "r_ouro" : l > 0 ? "r_meio" : aberto ? "r_aberto" : "r_pedra") + (e.grande || e.id == "raiz" ? "_g" : ""), 1.28f); Tinge(Cobre(b, "r_gema", 1.34f), l > 0 ? H(e.cor) : aberto ? Color.Lerp(H(e.cor), H("#4a55a0"), 0.6f) : H("#464c6c")); var i = Icone(e.icone, 28, 0); b.Add(i);
            var c = new VisualElement(); c.style.flexShrink = 1; c.style.flexGrow = 1; a.Add(c); c.Add(Titulo(e.nome, 20, H("#ffe9a8"))); var q = Linha(c); q.style.marginTop = 4; q.style.flexWrap = Wrap.Wrap; if (e.max <= 10) for (int k = 0; k < e.max; k++) { var g = new VisualElement(); g.style.width = 13; g.style.height = 9; Raio(g, 4); g.style.marginRight = 3; g.style.backgroundColor = k < l ? Ouro : H("#12152c"); q.Add(g); } var tx = Texto("nível " + l + "/" + e.max, 14, H("#c6cfe4")); tx.style.marginLeft = 4; q.Add(tx);
        }

        // ---------- animações ----------
        void Lanca(string img, Vector2 p, Vector2 v, float dura, float de, float ate, Color c, float gira = 0)
        {
            Centelha b = null; foreach (var x in _centelhas) if (x.T >= x.Dura) { b = x; break; } if (b == null) return; b.P = p; b.V = v; b.T = 0; b.Dura = dura; b.De = de; b.Ate = ate; b.Gira = gira; if (b.Img != img) { b.Img = img; if (img.Contains("/")) { if (_icones.TryGetValue(img, out var t)) b.E.style.backgroundImage = new StyleBackground(t); } else Troca(b.E, img); } b.Op = c.a; c.a = 1; Tinge(b.E, c); Ve(b.E, true); b.E.BringToFront();
        }
        void Festeja(DadoNo e)
        {
            if (_arv == null || !_noDe.TryGetValue(e.id, out var n)) return; n.Pulo = 0; bool cheio = _e.Completo(e.id); var c = Color.Lerp(H(e.cor), Color.white, 0.3f); float t = Tam(e); Lanca("r_raios", n.P, Vector2.zero, cheio ? 0.85f : 0.5f, t * 0.8f, t * (cheio ? 4 : 2.6f), cheio ? H("#ffe08a") : c, cheio ? 70 : 40); Lanca("r_onda", n.P, Vector2.zero, 0.45f, t * 0.7f, t * (cheio ? 3.4f : 2.3f), new Color(1, 1, 1, 0.7f));
            int q = cheio ? 12 : 7; for (int i = 0; i < q; i++) { float a = 2 * Mathf.PI * (i + Sorte(i + (int)(_tArv * 9)) * 0.7f) / q; Lanca("r_faisca", n.P, new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * (90 + 80 * Sorte(i + 7)), 0.7f, 26, 4, i % 2 == 0 ? H("#fff0b8") : c, 180); }
            if (cheio) foreach (var o in _nos) if (o.Ve && Array.IndexOf(o.E.req, e.id) >= 0) foreach (var m in _motes) if (!m.Festa) { m.De = n; m.Para = o; m.T = 0; m.V = 2.1f; m.Festa = true; break; }
        }
        /// <summary>Ao abrir a tela a árvore cresce do meio para fora; num marco novo, a câmera se afasta, a onda sai do coração, acende o anel e os pontos novos brotam dos galhos.</summary>
        void Brota(int antes)
        {
            _brota = true; _expDe = antes; if (antes >= _e.Marco) { foreach (var n in _nos) { n.A = n.E.anel == 0 ? 1 : 0; n.Demora = 0.045f * n.E.anel; } PoeNos(); return; }
            foreach (var n in _nos) { n.A = n.E.anel > antes + 1 ? 0 : 1; n.Demora = 99; n.Espera = n.E.anel > antes; if (n.Ve) Veste(n); } _expT = 0; _expR = 0; _expO = Vector2.zero; ZoomDoMarco(); _zArv = _expZ0; _oArv = _oAlvo = Vector2.zero;
            _placaM = Ignora(new VisualElement()); _placaM.style.position = Position.Absolute; _placaM.style.left = _placaM.style.right = 0; _placaM.style.top = 18; _placaM.style.alignItems = Align.Center; var f = Caixa(new VisualElement(), H("#3a2390"), 18); f.style.flexDirection = FlexDirection.Row; f.style.alignItems = Align.Center; f.style.paddingRight = 20; f.style.paddingLeft = 8; f.style.paddingTop = f.style.paddingBottom = 4; f.style.borderLeftColor = f.style.borderRightColor = f.style.borderTopColor = f.style.borderBottomColor = Ouro; _placaM.Add(f);
            var me = Icone("r_marco_on", 64, 0); me.style.alignItems = Align.Center; me.style.justifyContent = Justify.Center; me.style.marginRight = 10; me.Add(Titulo(_e.Marco.ToString(), 25, Tinta)); f.Add(me); var tx = new VisualElement(); f.Add(tx); tx.Add(Titulo("Marco " + _e.Marco + " aberto!", 24, CremeClaro)); int q = 0; foreach (var n in _nos) if (n.E.anel > antes && n.E.anel <= _e.Marco) q++; tx.Add(Titulo(q + " pontos novos na árvore", 15, Ouro)); _mapa.Add(_placaM); _placaMT = 0; _placaM.style.opacity = 0; PoeNos();
        }
        void VidaDaArvore(float dt)
        {
            _tArv += dt; float t = _tArv, z = _zArv; dt = Mathf.Min(dt, 0.05f);
            for (int i = 0; i < _piscam.Count; i++) { float k = 0.5f + 0.5f * Mathf.Sin(t * (0.9f + 1.4f * Sorte(i + 60)) + i * 2); _piscam[i].style.opacity = 0.15f + 0.85f * k * k; float s = 0.6f + 0.5f * k; _piscam[i].style.scale = new Scale(new Vector3(s, s, 1)); }
            for (int i = 0; i < _aneis.Count && i < AnelVisivel; i++) _aneis[i].style.rotate = new Rotate(Angle.Degrees(t * (i % 2 == 0 ? 1 : -1) * 3f / (1 + i * 0.35f)));
            if (_expT >= 0) PassoDoMarco(dt); if (_brota) { bool anda = false; foreach (var n in _nos) { if (n.A >= 1) continue; anda = true; if (n.Demora > 0) { n.Demora -= dt; continue; } n.A = Mathf.Min(1, n.A + dt * (_expDe < _e.Marco ? 1.7f : 3.2f)); if (n.A >= 1 && _expDe < _e.Marco) Lanca("r_onda", n.P, Vector2.zero, 0.4f, Tam(n.E) * 0.7f, Tam(n.E) * 1.9f, Color.white); } PoeNos(); if (!anda && _expT < 0) _brota = false; }
            // cada ponto: o coração bate, os que dá para aprender chamam e os recém-comprados pulam
            foreach (var n in _nos)
            {
                if (!n.Ve) continue; float s = n.A < 1 ? Mathf.Max(0.01f, Volta(n.A)) : 1; if (n.E.id == "raiz") { float b = Mathf.Repeat(t, 1.5f); s *= 1 + 0.07f * Mathf.Exp(-b * 7) + 0.05f * Mathf.Exp(-Mathf.Abs(b - 0.26f) * 14); } else if (n.Pode && n.A >= 1) { float f = 0.5f + 0.5f * Mathf.Sin(t * 3.2f + n.P.x * 0.01f); s *= 1 + 0.05f * f; n.Halo.style.opacity = 0.35f + 0.5f * f; } else if (n.A >= 1 && n.Pulo >= 1) { if (n.Traje.Length > 0 && n.Pulo < 9) { n.Pulo = 9; n.Bola.style.scale = new Scale(new Vector3(1, 1, 1)); } continue; }
                if (n.Pulo < 1) { n.Pulo += dt * 1.8f; float k = Mathf.Clamp01(n.Pulo); s *= 1 + 0.5f * Mathf.Exp(-5 * k) * Mathf.Cos(k * 15); } n.Bola.style.scale = new Scale(new Vector3(s, s, 1));
            }
            // a energia corre pelos galhos de ouro, do coração para as pontas
            for (int i = 0; i < _motes.Count; i++)
            {
                var m = _motes[i]; if (m.Para == null || m.T >= 1)
                {
                    var de = m.Para; if (m.Festa) { m.Festa = false; de.Pulo = 0; Lanca("r_onda", de.P, Vector2.zero, 0.4f, Tam(de.E) * 0.7f, Tam(de.E) * 1.8f, H("#a8f2ff")); } m.De = m.Para = null; if (_brota) { Ve(m.E, false); continue; } _acesos.Clear();
                    foreach (var n in _nos) if (n.Ve && _e.Nivel(n.E.id) > 0) foreach (var q in n.E.req) if (_noDe.TryGetValue(q, out var o) && (de == null || o == de) && _e.Completo(q)) _acesos.Add(new[] { o, n }); if (_acesos.Count == 0) { Ve(m.E, false); m.T = 1; continue; } var l = _acesos[(int)(Sorte(i * 7 + (int)(t * 13)) * _acesos.Count) % _acesos.Count]; m.De = l[0]; m.Para = l[1]; m.T = de == null ? Sorte(i + 3) : 0; m.V = 60 / Mathf.Max(30, Vector2.Distance(m.De.P, m.Para.P)) * (0.8f + 0.6f * Sorte(i)); Tinge(m.E, Color.Lerp(H(m.Para.E.cor), H("#ffe9a0"), 0.35f)); Ve(m.E, true);
                }
                m.T += dt * m.V; float k = Mathf.Clamp01(m.T); Vector2 a = Onde(m.De), b = Onde(m.Para), c = Dobra(m.De, m.Para), p = (a * ((1 - k) * (1 - k)) + c * (2 * k * (1 - k)) + b * (k * k)) * z; float w = (m.Festa ? 44 : 24) * Mathf.Min(1, z + 0.2f); m.E.style.width = m.E.style.height = w; m.E.style.translate = new Translate(p.x - w / 2, p.y - w / 2); m.E.style.opacity = _ramoSel != "" && m.Para.E.ramo != _ramoSel ? 0.15f : 1;
            }
            foreach (var b in _centelhas)
            {
                if (b.T >= b.Dura) continue; b.T += dt; float k = Mathf.Clamp01(b.T / b.Dura), f = 1 - (1 - k) * (1 - k), s = Mathf.Lerp(b.De, b.Ate, f) / 100; if (b.T >= b.Dura) { Ve(b.E, false); continue; } var p = b.P * z + b.V * (f * b.Dura); b.E.style.translate = new Translate(p.x, p.y); b.E.style.scale = new Scale(new Vector3(s, s, 1)); b.E.style.rotate = new Rotate(Angle.Degrees(b.Gira * k)); b.E.style.opacity = b.Op * Mathf.Clamp01((1 - k) * 1.8f);
            }
            bool sel = _marcoSel == 0 && _noDe.TryGetValue(_noSel, out _); Ve(_selNo, sel); if (sel) { var n = _noDe[_noSel]; float w = Tam(n.E) * (1.5f + 0.05f * Mathf.Sin(t * 4)); var p = Onde(n) * z; _selNo.style.width = _selNo.style.height = w; _selNo.style.translate = new Translate(p.x - w / 2, p.y - w / 2); _selNo.style.rotate = new Rotate(Angle.Degrees(t * 26)); }
            if (_medalha != null) { float s = _medalhaPronta ? 1.08f + 0.12f * Mathf.Sin(t * 5) : 1 + 0.05f * Mathf.Sin(t * 2.4f); _medalha.style.scale = new Scale(new Vector3(s, s, 1)); }
            if (_placaMT < 5) { _placaMT += dt; float k = Mathf.Clamp01((_placaMT - 1.1f) * 3), f = Mathf.Clamp01((4.9f - _placaMT) * 3), s = Mathf.Max(0.01f, Volta(k)); _placaM.style.opacity = Mathf.Min(k, f); _placaM.style.scale = new Scale(new Vector3(s, s, 1)); if (_placaMT >= 5) { _placaM.RemoveFromHierarchy(); _placaM = null; } }
        }
        void ZoomDoMarco() { float l = Mathf.Min(_mapa.layout.width, _mapa.layout.height); if (float.IsNaN(l) || l < 10) l = 600; _expZ0 = Mathf.Clamp(l / 2 / (RaioDoAnel(Mathf.Max(1, _expDe)) + 60), ZMin, 1); _expZ1 = Mathf.Clamp(l / 2 / (RaioDoAnel(AnelVisivel) + 60), ZMin, 1); }
        void PassoDoMarco(float dt)
        {
            if (_expT < 0.3f) ZoomDoMarco();
            float a = _expT, b = _expT += dt; float R = RaioDoAnel(AnelVisivel) + 40; if (_dedosArv.Count == 0 && b < 2.4f) { float k = Mathf.SmoothStep(0, 1, Mathf.Clamp01((b - 0.3f) / 1.7f)); _zArv = Mathf.Lerp(_expZ0, _expZ1, k); }
            if (a < 0.35f && b >= 0.35f) { _noDe["raiz"].Pulo = 0; Lanca("r_raios", Vector2.zero, Vector2.zero, 1.3f, 60, 620, new Color(1, 0.88f, 0.54f, 0.45f), 80); Lanca("r_halo", Vector2.zero, Vector2.zero, 0.8f, 100, 700, H("#fff0b8")); }
            // a onda: um anel grande que cresce até a borda
            for (int i = 0; i < 2; i++) { float t0 = 0.45f + i * 0.22f; if (a < t0 && b >= t0) Lanca("r_onda", Vector2.zero, Vector2.zero, 1.5f, 40, 2.1f * R * _expZ1, i == 0 ? new Color(1, 0.88f, 0.54f, 0.6f) : new Color(0.66f, 0.95f, 1, 0.5f), 30); }
            float v = Mathf.Clamp01((b - 0.45f) / 1.5f); _expR = R * (1 - (1 - v) * (1 - v));
            foreach (var n in _nos) if (n.Espera && _expR >= RaioDoAnel(n.E.anel)) { n.Espera = false; if (n.E.anel > _expDe + 1) n.Demora = 0.5f * Mathf.Repeat(Mathf.Atan2(n.P.y, n.P.x) / (2 * Mathf.PI) + 0.25f, 1); else { n.Pulo = 0; Lanca("r_faisca", n.P, Vector2.zero, 0.6f, 30, 130, H("#a8f2ff"), 90); } Veste(n); }
            if (b > 3.4f) { _expT = -1; foreach (var n in _nos) if (n.Demora > 5) n.Demora = 0; PoeNos(); }
        }
    }
}
