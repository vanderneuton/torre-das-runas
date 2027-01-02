using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A janela da Árvore Rúnica: marcos, ramos, nós, linhas e o cartão do nó escolhido.</summary>
    public partial class Interface
    {
        public Action<DadoNo, int> AoAprender; public Action<DadoNo> AoEscolher; public Action AoReembolsar;

        class NoTela { public DadoNo E; public Vector2 P; public VisualElement R, Bola, Anel, Halo, Gema, Ic, Cadeado; public Label Num; public bool Cinza, Fim, Marco; public bool Ve, Espera, Pode; public NoTela Pai; public float A = 1, Demora, Pulo = 9; public int Partes, Feitas; public bool Aberto; }
        static readonly Color Roxo = H("#30265c"), Noite = H("#1b2145"), Lavanda = H("#b59cff"), Trancado = H("#23263c"), Fio = H("#3b4266");
        VisualElement _arv, _mapa, _ceu, _fundoArv, _cartaoNo, _botoesArv, _trilhaArv, _ramosArv, _paraAprender; Label _runasArv, _nomeNo, _somaNo; readonly List<NoTela> _nos = new List<NoTela>(); readonly Dictionary<string, NoTela> _noDe = new Dictionary<string, NoTela>(); Desenho _desenho;
        string _noSel = "raiz", _ramoSel = "", _assinaArv = ""; int _marcoSel, _vezAprender = -1; bool _verSoma, _arvEmpe; float _zArv = 1, _zFeito, _somaT = 9; Vector2 _oArv, _oAlvo; readonly Dictionary<int, Dedo> _dedosArv = new Dictionary<int, Dedo>(); float _pincaArv, _pincaArvZ;
        public bool ArvoreAberta { get { return _arv != null; } }
        static float RaioDoAnel(int d) { return d > 0 ? (200 + 85 * (d - 1)) * Abre_ : 0; }
        const float Abre_ = 1.5f; // quanto a árvore se abriu em relação ao desenho original
        int AnelVisivel { get { return Math.Min(_e.D.marcos.Length - 1, _e.Marco + 1); } }

        public void AbreArvore()
        {
            FechaArvore(); Fecha(); _arvEmpe = _empe; _arv = Caixa(new VisualElement(), Roxo, 0); _arv.style.position = Position.Absolute; _arv.style.left = _arv.style.top = _arv.style.right = _arv.style.bottom = 0; _arv.style.flexDirection = _empe ? FlexDirection.Column : FlexDirection.Row; _raiz.Add(_arv); _assinaArv = ""; _zFeito = 0;
            int antes = _e.Marco; if (_e.E.marcoVisto < _e.Marco) { antes = Mathf.Max(1, _e.E.marcoVisto); _e.E.marcoVisto = _e.Marco; _marcoSel = _e.Marco; } _mapa = new VisualElement(); _mapa.style.flexGrow = 1; _mapa.style.flexShrink = 1; _mapa.style.flexBasis = 0; _mapa.style.overflow = Overflow.Hidden; _mapa.style.backgroundColor = H("#1b1747"); MontaCeuDaArvore();
            var lado = new VisualElement(); lado.style.flexShrink = 0; lado.style.paddingLeft = lado.style.paddingRight = 12; lado.style.paddingTop = 10; if (!_empe) lado.style.width = 384;
            // alto: nome, runas livres e fechar
            var alto = Linha(lado); alto.style.justifyContent = Justify.SpaceBetween; var nome = new VisualElement(); alto.Add(nome); nome.Add(Titulo("Árvore Rúnica", 24, Creme)); var lr = Linha(nome); lr.Add(Icone("i_rune", 28, 0)); _runasArv = Titulo("", 19, Lavanda); _runasArv.style.marginLeft = 6; lr.Add(_runasArv);
            var x = Caixa(new VisualElement(), H("#d9433f"), 23); x.style.width = x.style.height = 46; x.style.alignItems = Align.Center; x.style.justifyContent = Justify.Center; x.Add(Titulo("×", 28, Color.white)); Clica(x, FechaArvore); alto.Add(x);
            _botoesArv = Fila(lado); _trilhaArv = Linha(lado); _trilhaArv.style.justifyContent = Justify.Center; _trilhaArv.style.marginTop = 8; _ramosArv = Fila(lado);
            var ir = Linha(lado); ir.style.marginTop = 8; ir.style.marginBottom = 8; _paraAprender = Caixa(new VisualElement(), Lavanda, 12); _paraAprender.style.height = 40; _paraAprender.style.flexGrow = 1; _paraAprender.style.alignItems = Align.Center; _paraAprender.style.justifyContent = Justify.Center; _paraAprender.Add(Titulo("", 16, Tinta)); Clica(_paraAprender, ProximoParaAprender); ir.Add(_paraAprender);
            Quadradinho(ir, "–", () => ZoomDaArvore(_zArv / 1.25f, Vector2.zero)); Quadradinho(ir, "Tudo", VeTudo); Quadradinho(ir, "+", () => ZoomDaArvore(_zArv * 1.25f, Vector2.zero));
            var rola = new ScrollView(ScrollViewMode.Vertical); rola.verticalScrollerVisibility = rola.horizontalScrollerVisibility = ScrollerVisibility.Hidden; _cartaoNo = Caixa(new VisualElement(), H("#232a46"), 12); _cartaoNo.style.paddingLeft = _cartaoNo.style.paddingRight = 12; _cartaoNo.style.paddingTop = _cartaoNo.style.paddingBottom = 10; _cartaoNo.style.flexShrink = 0; rola.Add(_cartaoNo);
            if (_empe) { _arv.Add(lado); _arv.Add(_mapa); var pe = new VisualElement(); pe.style.height = 214; pe.style.flexShrink = 0; pe.style.paddingLeft = pe.style.paddingRight = pe.style.paddingTop = pe.style.paddingBottom = 8; rola.style.flexGrow = 1; pe.Add(ComBarra(rola)); _arv.Add(pe); } else { rola.style.flexGrow = 1; rola.style.marginBottom = 10; lado.Add(ComBarra(rola)); _arv.Add(_mapa); _arv.Add(lado); }
            // o céu da árvore anda inteiro; os nós só mudam de lugar entre si com o zoom
            _ceu = Ignora(new VisualElement()); _ceu.style.position = Position.Absolute; _ceu.style.left = Length.Percent(50); _ceu.style.top = Length.Percent(50); _ceu.style.width = _ceu.style.height = 1; _mapa.Add(_ceu); _fundoArv = Ignora(new VisualElement()); _fundoArv.style.position = Position.Absolute; _fundoArv.generateVisualContent += PintaArvore; _ceu.Add(_fundoArv); MontaVidaDaArvore();
            MontaNos(); GestosDaArvore(); if (_marcoSel == 0) _oArv = _oAlvo = -Lugar(_noSel) * _zArv; AtualizaArvore(); Brota(antes);
        }
        public void FechaArvore() { if (_arv == null) return; _arv.RemoveFromHierarchy(); _arv = null; _nos.Clear(); _noDe.Clear(); _dedosArv.Clear(); _marcoSel = 0; _verSoma = false; _assina = ""; Atualiza(); }

        // ---------- peças ----------
        static VisualElement Fila(VisualElement pai) { var f = new VisualElement(); f.style.flexDirection = FlexDirection.Row; f.style.flexWrap = Wrap.Wrap; pai.Add(f); return f; }
        void Quadradinho(VisualElement pai, string s, Action a) { var b = Caixa(new VisualElement(), Azul, 12); b.style.minWidth = 44; b.style.height = 40; b.style.marginLeft = 6; b.style.paddingLeft = b.style.paddingRight = 6; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.style.flexShrink = 0; b.Add(Titulo(s, s.Length > 1 ? 15 : 22, Creme)); Clica(b, a); pai.Add(b); }
        VisualElement Pilula(VisualElement pai, string s, Color cor, Color letra, Action a, string icone = null)
        {
            var b = Caixa(new VisualElement(), cor, 14); b.style.flexDirection = FlexDirection.Row; b.style.alignItems = Align.Center; b.style.height = 32; b.style.paddingLeft = b.style.paddingRight = 9; b.style.marginRight = 5; b.style.marginTop = 6; b.style.flexShrink = 0; b.Add(Titulo(s, 14, letra)); if (icone != null) { var i = Icone(icone, 16, 0); i.style.marginLeft = 4; b.Add(i); } if (a != null) Clica(b, a); pai.Add(b); return b;
        }
        Vector2 Lugar(string id) { return _noDe.TryGetValue(id, out var n) ? n.P : Vector2.zero; }
        /// <summary>Abre os ramos em leque, com um vão entre eles; entre a Aurora e o Eclipse (e dos lados deles) o vão é bem maior.</summary>
        static Desenho Espalha(Desenho d)
        {
            var o = new Desenho { caminho = d.caminho, lugares = new LugarDoNo[d.lugares.Length], setores = new Setor[d.setores.Length] }; int n = d.setores.Length; var vao = new float[n]; float soma = 0; bool Cam(string r) { return r == "luz" || r == "trevas"; }
            for (int i = 0; i < n; i++) { bool a = Cam(d.setores[i].ramo), b = Cam(d.setores[(i + 1) % n].ramo); soma += vao[i] = a && b ? 0.5f : a || b ? 0.26f : 0.1f; }
            float k = (Mathf.PI * 2 - soma) / (Mathf.PI * 2), x = d.setores[0].a0; for (int i = 0; i < n; i++) { var s = d.setores[i]; float l = (s.a1 - s.a0) * k; o.setores[i] = new Setor { ramo = s.ramo, a0 = x, a1 = x + l }; x += l + vao[i]; }
            for (int i = 0; i < d.lugares.Length; i++)
            {
                var l = d.lugares[i]; float r = Mathf.Sqrt(l.x * l.x + l.y * l.y) * Abre_, a = Mathf.Atan2(l.y, l.x); int q = -1; float melhor = 9; for (int j = 0; j < n; j++) { var s = d.setores[j]; float m = (s.a0 + s.a1) / 2, f = Mathf.Abs(Eixo.Volta(a - m)) - (s.a1 - s.a0) / 2; if (f < melhor) { melhor = f; q = j; } }
                if (q >= 0 && r > 1) { var s = d.setores[q]; var w = o.setores[q]; a = (w.a0 + w.a1) / 2 + Eixo.Volta(a - (s.a0 + s.a1) / 2) * k; } o.lugares[i] = new LugarDoNo { id = l.id, x = Mathf.Cos(a) * r, y = Mathf.Sin(a) * r };
            }
            return o;
        }
        void MontaNos()
        {
            foreach (var n in _nos) n.R.RemoveFromHierarchy(); _nos.Clear(); _noDe.Clear(); _desenho = Array.Find(_e.D.desenhos, d => d.caminho == _e.E.caminho) ?? _e.D.desenhos[0]; _desenho = Espalha(_desenho);
            foreach (var l in _desenho.lugares)
            {
                var e = _e.No(l.id); var n = new NoTela { E = e, P = new Vector2(l.x, l.y) }; n.R = Ignora(new VisualElement()); n.R.style.position = Position.Absolute; n.R.style.alignItems = Align.Center; n.Bola = Ignora(new VisualElement()); n.Bola.style.alignItems = Align.Center; n.Bola.style.justifyContent = Justify.Center;
                n.Halo = Cobre(n.Bola, "r_halo", 2.2f); n.Anel = Ignora(Solto(n.Bola, 0, 0, 0, 0)); n.Anel.generateVisualContent += c => PintaPartes(c.painter2D, Tam(n), n.Partes, n.Feitas, n.Aberto, n.E.id == "raiz"); n.Gema = Cobre(n.Bola, "r_gema", 1.34f); n.Ic = Icone(e.icone, 10, 0); n.Ic.style.width = n.Ic.style.height = Length.Percent(47); n.Bola.Add(n.Ic); n.Cadeado = Figura(n.Bola, "r_cadeado"); n.Cadeado.style.width = n.Cadeado.style.height = Length.Percent(56); n.Cadeado.style.left = Length.Percent(60); n.Cadeado.style.top = Length.Percent(50); Ve(n.Cadeado, false); n.R.Add(n.Bola); Ve(n.Halo, false);
                n.Num = Ignora(Titulo("", 12, Creme)); Raio(n.Num, 8); n.Num.style.backgroundColor = H("#120f2c"); n.Num.style.paddingLeft = n.Num.style.paddingRight = 6; n.Num.style.marginTop = 5; n.Num.style.whiteSpace = WhiteSpace.NoWrap; n.R.Add(n.Num); _ceu.Add(n.R); _nos.Add(n); _noDe[e.id] = n;
            }
            foreach (var n in _nos) foreach (var q in n.E.req) if (_noDe.TryGetValue(q, out var o) && (n.Pai == null || o.E.anel > n.Pai.E.anel)) n.Pai = o;
            _nomeNo = Ignora(Titulo("", 15, Creme)); _nomeNo.style.position = Position.Absolute; _nomeNo.style.backgroundColor = new Color(0.04f, 0.05f, 0.1f, 0.88f); Raio(_nomeNo, 9); _nomeNo.style.paddingLeft = _nomeNo.style.paddingRight = 9; _nomeNo.style.paddingTop = _nomeNo.style.paddingBottom = 3; _nomeNo.style.width = 190; _nomeNo.style.unityTextAlign = TextAnchor.MiddleCenter; _ceu.Add(_nomeNo);
            _somaNo = Ignora(Titulo("", 20, Verde)); _somaNo.style.position = Position.Absolute; _somaNo.style.width = 140; _somaNo.style.unityTextAlign = TextAnchor.MiddleCenter; _somaNo.style.unityTextOutlineColor = Tinta; _somaNo.style.unityTextOutlineWidth = 0.8f; Ve(_somaNo, false); _ceu.Add(_somaNo); _zFeito = 0;
        }

        // ---------- mexer no mapa ----------
        const float ZMin = 0.17f, ZMax = 1.7f;
        void GestosDaArvore()
        {
            var m = _mapa; m.RegisterCallback<PointerDownEvent>(e => { if (e.button > 0) return; _dedosArv[e.pointerId] = new Dedo { P = e.localPosition, Ini = e.localPosition }; m.CapturePointer(e.pointerId); if (_dedosArv.Count == 2) { _pincaArv = Abre(out _); _pincaArvZ = _zArv; } });
            m.RegisterCallback<PointerMoveEvent>(e =>
            {
                if (!_dedosArv.TryGetValue(e.pointerId, out var d)) return; Vector2 p = e.localPosition, dif = p - d.P; d.P = p; if (!d.Mexeu && (p - d.Ini).magnitude > (e.pointerType == UnityEngine.UIElements.PointerType.touch ? 12 : 6)) d.Mexeu = true;
                if (_dedosArv.Count == 2) { float x = Abre(out var meio); foreach (var o in _dedosArv.Values) o.Mexeu = true; ZoomDaArvore(_pincaArvZ * x / Mathf.Max(1, _pincaArv), meio); return; } if (d.Mexeu) { _oArv = _oAlvo = Cerca(_oArv + dif); Anda(); }
            });
            m.RegisterCallback<PointerUpEvent>(e => { if (!_dedosArv.TryGetValue(e.pointerId, out var d)) return; _dedosArv.Remove(e.pointerId); if (m.HasPointerCapture(e.pointerId)) m.ReleasePointer(e.pointerId); if (!d.Mexeu) TocaNo(e.localPosition); });
            m.RegisterCallback<PointerCancelEvent>(e => { _dedosArv.Remove(e.pointerId); if (m.HasPointerCapture(e.pointerId)) m.ReleasePointer(e.pointerId); });
            m.RegisterCallback<WheelEvent>(e => { e.StopPropagation(); ZoomDaArvore(_zArv * (e.delta.y > 0 ? 1 / 1.12f : 1.12f), NoMeio(e.localMousePosition)); });
        }
        Vector2 NoMeio(Vector2 p) { return p - new Vector2(_mapa.layout.width, _mapa.layout.height) / 2; }
        float Abre(out Vector2 meio) { Vector2 a = Vector2.zero, b = Vector2.zero; int i = 0; foreach (var d in _dedosArv.Values) { if (i == 0) a = d.P; else if (i == 1) b = d.P; i++; } meio = NoMeio((a + b) / 2); return Mathf.Max(1, Vector2.Distance(a, b)); }
        Vector2 Cerca(Vector2 o) { float r = (RaioDoAnel(AnelVisivel) + 40) * _zArv; return new Vector2(Mathf.Clamp(o.x, -r, r), Mathf.Clamp(o.y, -r, r)); }
        // o ponto debaixo do dedo fica parado enquanto o zoom muda
        void ZoomDaArvore(float z, Vector2 fixo) { z = Mathf.Clamp(z, ZMin, ZMax); var p = (fixo - _oArv) / _zArv; _zArv = z; _oArv = _oAlvo = Cerca(fixo - p * z); PoeNos(); }
        void VeTudo() { float r = RaioDoAnel(AnelVisivel) + 60, l = Mathf.Min(_mapa.layout.width, _mapa.layout.height); _zArv = Mathf.Clamp((l > 0 ? l : 600) / 2 / r, ZMin, 1); _oArv = _oAlvo = Vector2.zero; PoeNos(); }
        void Anda() { _ceu.style.translate = new Translate(_oArv.x, _oArv.y); _ceuLonge.style.translate = new Translate(Mathf.Clamp(_oArv.x * 0.07f, -100, 100), Mathf.Clamp(_oArv.y * 0.07f, -100, 100)); }
        float Tam(DadoNo e) { return Mathf.Max(24, (e.id == "raiz" ? 88 : e.grande ? 74 : 58) * Mathf.Min(1.25f, _zArv)); }
        float Tam(NoTela n) { return n.Fim ? Tam(n.E) * 0.6f : Tam(n.E); } // o que já acabou fica pequeno
        void PoeNos()
        {
            float z = _zArv, meio = (RaioDoAnel(AnelVisivel) + 80) * z; _zFeito = z; _fundoArv.style.left = _fundoArv.style.top = -meio; _fundoArv.style.width = _fundoArv.style.height = meio * 2; _fundoArv.MarkDirtyRepaint(); bool num = z >= 0.62f;
            PoeVida(); foreach (var n in _nos) { float t = Tam(n), w = Mathf.Max(t, n.Marco ? 76 : 60); var p = Onde(n); n.R.style.width = w; n.R.style.left = p.x * z - w / 2; n.R.style.top = p.y * z - t / 2; n.Bola.style.width = n.Bola.style.height = t; n.Anel.MarkDirtyRepaint(); Ve(n.Num, NumVisivel(n)); } if (_noDe.TryGetValue(_noSel, out var s)) { float nw = 24 + 9.2f * s.E.nome.Length; _nomeNo.style.width = nw; _nomeNo.style.left = s.P.x * z - nw / 2; _nomeNo.style.top = s.P.y * z + Tam(s) / 2 + (num ? 24 : 12); } Anda();
        }
        void TocaNo(Vector2 p) { var q = NoMeio(p) - _oArv; NoTela m = null; float md = 1e9f; foreach (var n in _nos) { if (!n.Ve) continue; float d = Vector2.Distance(q, n.P * _zArv); if (d < Mathf.Max(24, Tam(n) / 2 + 8) && d < md) { md = d; m = n; } } if (m == null) return; if (_ramoSel != "" && m.E.ramo != _ramoSel) _ramoSel = ""; Seleciona(m.E.id, false); }
        void Seleciona(string id, bool vai) { _noSel = id; _marcoSel = 0; _verSoma = false; if (vai) { if (_zArv < 0.8f) { _zArv = 1; PoeNos(); } _oAlvo = Cerca(-Lugar(id) * _zArv); } _assinaArv = ""; AtualizaArvore(); }
        void ProximoParaAprender() { var l = new List<DadoNo>(); foreach (var n in _nos) if (_e.PodeAprender(n.E)) l.Add(n.E); if (l.Count == 0) return; l.Sort((a, b) => _e.Custo(a).CompareTo(_e.Custo(b))); _vezAprender = (_vezAprender + 1) % l.Count; if (_ramoSel != "" && l[_vezAprender].ramo != _ramoSel) _ramoSel = ""; Seleciona(l[_vezAprender].id, true); }
        void PassoDaArvore(float dt)
        {
            if (_arv == null) return; if (_arvEmpe != _empe) { AbreArvore(); return; } if ((_oAlvo - _oArv).sqrMagnitude > 0.5f) { _oArv = Vector2.Lerp(_oArv, _oAlvo, Mathf.Min(1, dt * 9)); Anda(); }
            VidaDaArvore(dt); if (_somaT < 1) { _somaT += dt; _somaNo.style.opacity = Mathf.Clamp01((1 - _somaT) * 2.5f); if (_noDe.TryGetValue(_noSel, out var n)) { _somaNo.style.left = n.P.x * _zArv - 70; _somaNo.style.top = n.P.y * _zArv - Tam(n.E) / 2 - 24 - 34 * _somaT; } if (_somaT >= 1) Ve(_somaNo, false); }
        }

        // ---------- desenho: setores dos ramos, anéis e linhas ----------
        void PintaArvore(MeshGenerationContext c)
        {
            var p = c.painter2D; float z = _zArv, R = RaioDoAnel(AnelVisivel) + 60, meio = (R + 20) * z; var m = new Vector2(meio, meio);
            foreach (var s in _desenho.setores) { var r = Array.Find(_e.D.ramos, x => x.id == s.ramo); if (r == null) continue; var cor = H(r.cor); cor.a = (_e.AneisDoRamo(r.id) > 0 ? 0.1f : 0.05f) * (_ramoSel != "" && _ramoSel != r.id ? 0.4f : 1); p.fillColor = cor; p.BeginPath(); p.MoveTo(m); p.LineTo(m + new Vector2(Mathf.Cos(s.a0), Mathf.Sin(s.a0)) * R * z); p.Arc(m, R * z, Angle.Radians(s.a0), Angle.Radians(s.a1)); p.ClosePath(); p.Fill(); }
            // a faixa do próximo marco: mais escura e com a beirada tracejada, para ficar claro que ainda não abriu
            int pm = _e.Marco + 1; if (pm < _e.D.marcos.Length && pm <= AnelVisivel)
            {
                float a = (RaioDoAnel(pm - 1) + RaioDoAnel(pm)) / 2 * z, b = (RaioDoAnel(pm) + 62) * z; p.strokeColor = new Color(0.04f, 0.03f, 0.12f, 0.5f); p.lineCap = LineCap.Butt; p.lineWidth = b - a; p.BeginPath(); p.Arc(m, (a + b) / 2, Angle.Degrees(0), Angle.Degrees(360)); p.Stroke();
                p.strokeColor = H("#ffc636"); p.lineWidth = Mathf.Max(2, 4 * z); int q = 24 + pm * 10; for (int i = 0; i < q; i++) { p.BeginPath(); p.Arc(m, a, Angle.Degrees(360f * i / q), Angle.Degrees(360f * (i + 0.55f) / q)); p.Stroke(); }
            }
            // os galhos: de ouro os que já dão energia, azuis os que levam a um ponto novo, de pedra os fechados
            for (int volta = 0; volta < 2; volta++) foreach (var n in _nos)
            {
                if (!n.Ve || n.A <= 0.02f) continue; foreach (var q in n.E.req)
                {
                    if (!_noDe.TryGetValue(q, out var o) || !o.Ve) continue; bool on = _e.Completo(q); if (on != (volta == 1)) continue; float a = _ramoSel != "" && n.E.ramo != _ramoSel ? 0.25f : 1, w = Mathf.Min(1, z + 0.12f); bool fim = on && _e.Completo(n.E.id), cheio = on && _e.Nivel(n.E.id) > 0, novo = on && !cheio && !n.Espera && _e.Aberto(n.E);
                    Vector2 A = m + Onde(o) * z, B = m + Onde(n) * z, C = m + Dobra(o, n) * z; if (fim) { Galho(p, A, C, B, 6 * w, Tinta, a * 0.6f); Galho(p, A, C, B, 3 * w, H("#3d4362"), a); continue; } Galho(p, A, C, B, (cheio ? 10 : 7) * w, Tinta, a); Galho(p, A, C, B, (cheio ? 6.4f : 3.6f) * w, cheio ? H("#d98a2b") : novo ? H("#3f7ff0") : H("#474d74"), a); if (on) Galho(p, A, C, B, (cheio ? 2.6f : 1.4f) * w, cheio ? H("#ffe9a0") : H("#a8f2ff"), novo || cheio ? a : a * 0.3f);
                }
            }
        }
        bool NumVisivel(NoTela n) { return n.A >= 1 && (n.Marco ? _zArv >= 0.5f : _zArv >= 0.62f && n.Feitas < n.Partes); }
        /// <summary>O anel colado na gema: um pedaço para cada vez que dá para comprar, e cada compra enche um de ouro. O que acabou vira um aro fino e cinza.</summary>
        static void PintaPartes(Painter2D p, float t, int q, int feitas, bool aberto, bool raiz)
        {
            if (q < 1) return; var m = new Vector2(t / 2, t / 2); float g = t * 0.115f, r = t * 0.44f; p.lineCap = LineCap.Butt;
            void Arco(float raio, float larg, Color cor, float a, float b) { p.strokeColor = cor; p.lineWidth = larg; p.BeginPath(); p.Arc(m, raio, Angle.Degrees(a), Angle.Degrees(b)); p.Stroke(); }
            if (feitas >= q && !raiz) { Arco(r - g * 0.25f, g * 0.95f, H("#1c2040"), 0, 360); Arco(r - g * 0.25f, g * 0.3f, H("#454b6c"), 0, 360); return; }
            Arco(r, g + Mathf.Max(3.4f, t * 0.07f), Tinta, 0, 360); float vao = q == 1 || raiz ? 0 : Mathf.Min(Mathf.Rad2Deg * Mathf.Max(2.2f, t * 0.042f) / r, 360f / q * 0.35f); if (raiz) { feitas = feitas >= q ? 1 : 0; q = 1; }
            for (int i = 0; i < q; i++)
            {
                float a = -90 + 360f * i / q + vao / 2, b = -90 + 360f * (i + 1) / q - vao / 2; bool tem = i < feitas; // base escura, miolo claro e um fio de brilho do lado de fora
                Arco(r, g, tem ? H("#e88a1a") : aberto ? H("#3a4390") : H("#2a2f58"), a, b); Arco(r + g * 0.13f, g * 0.66f, tem ? H("#ffc636") : aberto ? H("#4d59b4") : H("#363c6b"), a, b); Arco(r + g * 0.3f, g * 0.2f, tem ? H("#fff3b8") : aberto ? H("#7f8de0") : H("#484f82"), a, b);
            }
        }
        static void Galho(Painter2D p, Vector2 a, Vector2 c, Vector2 b, float w, Color cor, float op) { cor.a = op; p.lineCap = LineCap.Round; p.lineWidth = w; p.strokeColor = cor; p.BeginPath(); p.MoveTo(a); p.QuadraticCurveTo(c, b); p.Stroke(); }

        // ---------- o que muda ----------
        string AssinaDaArvore() { var s = new System.Text.StringBuilder(); s.Append(_e.E.runas).Append('|').Append(_e.E.runasGastas).Append('|').Append(_e.Marco).Append(_e.E.caminho).Append(_noSel).Append(_marcoSel).Append(_ramoSel).Append(_verSoma).Append(_e.E.escriba).Append(_e.E.focoEscriba).Append(_e.E.reembolsoEm).Append(_e.E.escolhas.Count); foreach (var c in _e.E.escolhas) s.Append(c); foreach (var p in _e.E.nos) s.Append(p.n); return s.ToString(); }
        public void AtualizaArvore()
        {
            if (_arv == null) return; string a = AssinaDaArvore(); if (a == _assinaArv) return; _assinaArv = a; if (_desenho.caminho != _e.E.caminho) MontaNos(); if (!_noDe.ContainsKey(_noSel)) _noSel = "raiz";
            _runasArv.text = Numeros.Fmt(_e.RunasLivres) + " livres de " + Numeros.Fmt(_e.E.runas); int q = 0, vis = AnelVisivel;
            foreach (var n in _nos)
            {
                n.Ve = n.E.anel <= vis; Ve(n.R, n.Ve); if (!n.Ve) continue; if (_e.PodeAprender(n.E)) q++; Veste(n);
            }
            Ve(_nomeNo, _marcoSel == 0); _nomeNo.text = _e.No(_noSel).nome; PoeNos(); var pa = (Label)_paraAprender.ElementAt(0); pa.text = q == 0 ? "Nada para aprender agora" : q + " para aprender"; _paraAprender.style.opacity = q == 0 ? 0.55f : 1;
            Botoes(); Trilha(); Ramos(); _cartaoNo.Clear(); if (_verSoma) CartaoDaSoma(); else if (_marcoSel > 0) CartaoDoMarco(_marcoSel); else CartaoDoNo(_e.No(_noSel));
        }
        void Botoes()
        {
            _botoesArv.Clear(); if (_e.Nivel("escriba") > 0) { bool on = _e.E.escriba; Pilula(_botoesArv, on ? "Escriba ligado" : "Escriba desligado", on ? Ouro : Azul, on ? Tinta : Creme, () => { _e.E.escriba = !on; AtualizaArvore(); }); var b = Array.Find(_e.D.ramos, x => x.id == _e.E.focoEscriba); Pilula(_botoesArv, "Foco: " + (b != null ? b.nome : "tudo"), Azul, Creme, ProximoFoco); }
            Pilula(_botoesArv, "O que a árvore me dá", _verSoma ? Ouro : Azul, _verSoma ? Tinta : Creme, () => { _verSoma = !_verSoma; AtualizaArvore(); }); if (_e.E.runasGastas > 0) { bool ok = _e.PodeReembolsar; var r = Pilula(_botoesArv, ok ? "Reembolsar runas" : "Reembolso usado neste Despertar", Azul, Creme, ok ? ConfirmaReembolso : (Action)null); if (!ok) r.style.opacity = 0.55f; }
        }
        void ProximoFoco() { var l = new List<string> { "" }; foreach (var r in _e.D.ramos) if ((r.id != "luz" && r.id != "trevas") || r.id == _e.E.caminho) l.Add(r.id); _e.E.focoEscriba = l[(l.IndexOf(_e.E.focoEscriba) + 1) % l.Count]; AtualizaArvore(); }
        void ConfirmaReembolso() { var j = Janela("Reembolsar runas?", "As " + Numeros.Fmt(_e.E.runasGastas) + " runas gastas voltam, e todos os nós da árvore se apagam. Só dá para fazer uma vez a cada Despertar."); Escolha(j, "Devolver as runas", Botao, () => { Fecha(); _noSel = "raiz"; AoReembolsar?.Invoke(); }); Escolha(j, "Voltar", Azul, Fecha); }
        void Trilha()
        {
            _medalha = null; _trilhaArv.Clear(); int m = _e.Marco; for (int i = 1; i < _e.D.marcos.Length; i++)
            {
                int k = i; if (i > 1) { var t = new VisualElement(); t.style.width = 5; t.style.height = 5; t.style.backgroundColor = i <= m ? Ouro : Tinta; _trilhaArv.Add(t); } bool on = i <= m, pronto = i == m + 1 && _e.E.runas >= _e.D.marcos[i].runas; var b = Icone(on ? "r_marco_on" : i == m + 1 ? "r_marco_prox" : "r_marco_fim", 36, 0); b.pickingMode = PickingMode.Position; b.style.marginLeft = b.style.marginRight = -2; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center;
                if (i == m + 1) { _medalha = b; _medalhaPronta = pronto; } if (i == _marcoSel) { var s = Cobre(b, "r_sel", 1.2f); s.style.unityBackgroundImageTintColor = Color.white; } b.Add(Ignora(Titulo(i.ToString(), 15, on ? Tinta : i == m + 1 ? Color.white : H("#aab2d6")))); Clica(b, () => { _marcoSel = k; _verSoma = false; AtualizaArvore(); }); _trilhaArv.Add(b);
            }
        }
        void Ramos()
        {
            _ramosArv.Clear(); Pilula(_ramosArv, "Tudo", _ramoSel == "" ? Ouro : Azul, _ramoSel == "" ? Tinta : Creme, () => { _ramoSel = ""; AtualizaArvore(); });
            foreach (var r in _e.D.ramos) { if (r.id != _e.E.caminho && (r.id == "luz" || r.id == "trevas") && (_e.E.caminho != "" || _e.Marco < 2)) continue; var b = r; int n = _e.AneisDoRamo(r.id); bool on = _ramoSel == r.id; Pilula(_ramosArv, r.nome + (n > 0 ? " " + n : ""), on ? Ouro : Color.Lerp(H(r.cor), Roxo, 0.72f), on ? Tinta : Creme, () => { _ramoSel = on ? "" : b.id; if (!on) { _verSoma = false; Seleciona(b.raiz, true); } else AtualizaArvore(); }, n > 0 ? "n_starf2c45a" : null); }
        }

        // ---------- cartões ----------
        void Cabeca(string nome, string lado) { var a = Linha(_cartaoNo); a.style.justifyContent = Justify.SpaceBetween; var n = Titulo(nome, 19, H("#ffe9a8")); n.style.flexShrink = 1; a.Add(n); var l = Texto(lado, 14, H("#c6cfe4")); l.style.marginLeft = 8; l.style.flexShrink = 0; a.Add(l); }
        void Frase(string s, Color c) { var t = Texto(s, 15, c); t.style.marginTop = 6; _cartaoNo.Add(t); }
        void Botao2(string icone, string s, bool pode, Action a) { var b = Caixa(new VisualElement(), !pode ? Apagado : icone != "" ? CorMoeda(icone) : Botao, 12); b.style.flexDirection = FlexDirection.Row; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.style.minHeight = 42; b.style.marginTop = 8; if (icone != "") { var di = Disco(icone, 30); di.style.marginRight = 7; b.Add(di); } b.Add(Titulo(s, 17, pode && icone == "" ? CremeClaro : Tinta)); if (pode) Clica(b, a); _cartaoNo.Add(b); }
        static string Runas(double n) { return Numeros.Fmt(n) + (n == 1 ? " runa" : " runas"); }
        string OQueFaz(DadoNo e)
        {
            int l = _e.Nivel(e.id), n = l < e.max ? l + 1 : 0; Func<string, Func<int, string>, string> diz = (a, f) => a + f(l) + (n > 0 ? " (próximo: " + f(n) + ")" : ""); if (l < 1) return e.texto;
            switch (e.id)
            {
                case "memoria": return "Cada Despertar começa com " + 5 * l + " Faíscas Errantes e " + 3 * l + " Aprendizes de Vela" + (n > 0 ? " (próximo: " + 5 * n + " e " + 3 * n + ")" : ""); case "furia": return diz("Dano da torre nas hordas ", x => "+" + 20 * x + "%"); case "semente": return diz("Cada Despertar começa com esta mana: ", x => Numeros.Fmt(5 * Math.Pow(100, x)));
                case "raiz": return diz("Toques e produção ", x => "+" + 10 * x + "%"); case "toque": return diz("Toques no cristal ", x => "+" + 50 * x + "%"); case "lacos": return diz("Familiares produzem ", x => "+" + 15 * x + "%"); case "escudo": return diz("Escudo da torre ", x => "+" + 25 * x + "%"); case "saque": return diz("Fragmentos dos inimigos ", x => "+" + 15 * x + "%"); case "runico": return diz("Produção de cada runa: ", x => "+" + (5 + x) + "%");
            }
            return e.texto;
        }
        void CartaoDoNo(DadoNo e)
        {
            int l = _e.Nivel(e.id); CabecaDoNo(e, l); Frase(OQueFaz(e), Creme); if (e.pacote && l < e.max) Frase("Abre melhorias novas na aba Melhorias.", H("#a9e8ff")); if (e.espera != "") Frase("Vai valer quando chegarem a esta versão: " + e.espera + ".", H("#ffb5a0"));
            if (e.escolha != "")
            {
                DadoNo par = null; foreach (var o in _e.D.nos) if (o.escolha == e.escolha && o.id != e.id) par = o; string on = _e.Escolhido(e.escolha); if (on == e.id) Frase("Este é o seu escolhido" + (par != null ? ". " + par.nome + " fica desligado." : "."), Ouro);
                else if (on == "") Frase("Escolha um: só este ou " + (par != null ? par.nome : "o outro") + " pode valer.", Ouro); else if (l > 0) { bool ok = _e.PodeTrocar(e.escolha); Frase(ok ? "Desligado: agora vale " + _e.No(on).nome + ". Dá para trocar uma vez a cada Despertar." : "Desligado. A troca deste Despertar já foi usada.", Ouro); if (ok) Botao2("", "Usar este", true, () => AoEscolher?.Invoke(e)); } else Frase("Hoje vale " + _e.No(on).nome + ". Aprender este permite trocar.", Ouro);
            }
            if (l >= e.max) { var ab = new List<string>(); foreach (var n in _nos) if (Array.IndexOf(n.E.req, e.id) >= 0 && n.Ve && n.E.anel <= _e.Marco && (n.E.caminho == "" || n.E.caminho == _e.E.caminho)) ab.Add(n.E.nome); if (e.id == "raiz") Frase("Completo! É dele que saem todos os ramos da árvore" + (_e.E.caminho == "" ? ", e também os caminhos da Aurora e do Eclipse." : _e.E.caminho == "luz" ? ", e também o caminho da Aurora." : ", e também o caminho do Eclipse."), Ouro); else Frase(ab.Count > 0 ? "Completo! Ele abriu: " + string.Join(", ", ab) + "." : "Completo!", Ouro); return; }
            if (e.caminho != "" && _e.E.caminho != e.caminho) { Frase("Só para quem segue o caminho " + (e.caminho == "luz" ? "da Aurora." : "do Eclipse."), H("#ffb5a0")); return; }
            if (e.anel > _e.Marco) { Frase(e.anel == _e.Marco + 1 ? "Ainda não dá para aprender: abre no próximo marco, o Marco " + e.anel + ", com " + Numeros.Fmt(_e.D.marcos[e.anel].runas) + " runas ganhas no total e um Despertar." : "Abre no Marco " + e.anel + ".", H("#ffb5a0")); return; } var falta = new List<string>(); foreach (var r in e.req) if (!_e.Completo(r)) falta.Add(_e.No(r).nome); if (falta.Count > 0) { Frase("Complete antes: " + string.Join(", ", falta) + ".", H("#ffb5a0")); return; }
            double c = _e.Custo(e); Botao2("i_rune", (l > 0 ? "Melhorar por " : "Aprender por ") + Runas(c), _e.RunasLivres >= c, () => Aprende(e, 1)); int q = _e.NiveisDaVez(e, out double tudo); if (q > 1) Botao2("i_rune", "Subir " + q + " níveis por " + Runas(tudo), true, () => Aprende(e, q)); if (_e.RunasLivres < c) Frase((c - _e.RunasLivres == 1 ? "Falta " : "Faltam ") + Runas(c - _e.RunasLivres) + ". As runas vêm do Despertar.", H("#c6cfe4"));
        }
        void Aprende(DadoNo e, int n) { AoAprender?.Invoke(e, n); Festeja(e); _somaT = 0; _somaNo.text = _e.Completo(e.id) ? "Completo!" : "+" + n; _somaNo.style.color = _e.Completo(e.id) ? Ouro : Verde; Ve(_somaNo, true); }
        void CartaoDoMarco(int i)
        {
            int m = _e.Marco; var d = _e.D.marcos[i]; double tem = _e.E.runas; int n = 0; foreach (var x in _nos) if (x.E.anel == i) n++; Cabeca("Marco " + i, i <= m ? "Aberto" : i == m + 1 ? (tem >= d.runas ? "Pronto" : Numeros.Fmt(tem) + " de " + Numeros.Fmt(d.runas) + " runas") : "Abre depois do Marco " + (i - 1));
            Frase(i == 1 ? "O começo da árvore: o Coração Rúnico e o primeiro anel." : "Pede " + Numeros.Fmt(d.runas) + " runas ganhas no total, gastas ou não, e um Despertar. Abre o anel " + i + " da árvore, com " + n + (n == 1 ? " nó." : " nós."), Creme); if (d.texto != "") Frase("Prêmio do marco: " + d.texto, Ouro); if (i == m + 1 && tem >= d.runas) Frase("Desperte a torre para abrir.", Verde);
            if (i == m + 1 && tem < d.runas) { var t = Caixa(new VisualElement(), Tinta, 6); t.style.height = 14; t.style.marginTop = 8; var b = new VisualElement(); b.style.height = Length.Percent(100); b.style.width = Length.Percent(Mathf.Clamp01((float)(tem / d.runas)) * 100); b.style.backgroundColor = Lavanda; Raio(b, 4); t.Add(b); _cartaoNo.Add(t); }
        }
        void CartaoDaSoma()
        {
            int tot = 0, ok = 0; foreach (var n in _nos) if (_e.Mostra(n.E)) { tot++; if (_e.Completo(n.E.id)) ok++; } Cabeca("O que a árvore me dá", ok + " de " + tot + " nós"); var v = _e.OQueAArvoreDa(); Func<double, string> x = y => y >= 1.005 ? "×" + Numeros.Fmt2(y) : "nada ainda"; Action<string, string> li = (a, b) => { var l = Linha(_cartaoNo); l.style.marginTop = 5; var t = Texto(a, 14, H("#c6cfe4")); t.style.flexGrow = 1; t.style.flexShrink = 1; l.Add(t); var w = Titulo(b, 15, Creme); w.style.flexShrink = 0; w.style.marginLeft = 8; l.Add(w); };
            var nome = new[] { "Produção", "Toques", "Dano da torre", "Escudo", "Fragmentos", "Runas do Despertar" }; for (int i = 0; i < nome.Length; i++) li(nome[i], x(v[i])); li("Com o jogo fechado", "rende " + Pct(_e.RendeFora) + ", até " + Numeros.Fmt(_e.HorasFora) + " h"); var t2 = Titulo("Ramos completos", 16, H("#ffe9a8")); t2.style.marginTop = 10; _cartaoNo.Add(t2); _cartaoNo.Add(Texto("Cada anel completo do ramo dá um prêmio.", 13, H("#c6cfe4")));
            foreach (var r in _e.D.ramos) { if ((r.id == "luz" || r.id == "trevas") && r.id != _e.E.caminho) continue; int n = _e.AneisDoRamo(r.id); li(r.nome + ": " + (n > 0 ? System.Text.RegularExpressions.Regex.Replace(r.premio, @"(\d+)%", k => int.Parse(k.Groups[1].Value) * n + "%") : r.premio + " por anel"), n + (n == 1 ? " anel" : " anéis")); }
        }
    }
}
