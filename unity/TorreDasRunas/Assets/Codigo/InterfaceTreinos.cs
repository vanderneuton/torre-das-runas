using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A aba Treinos, a janela dos minijogos (com o desenho de cada um) e a barra do Toque no Compasso.</summary>
    public partial class Interface
    {
        public Action<string> AoTreinar; public Action AoPararTreino; public Action<int> AoMelhorarTreino, AoMelhorarCompasso;
        static readonly Color Pressa = H("#ff5a6a"), Mana = H("#7fe3d4"), Runa = H("#b59cff"), CremeClaro = H("#fff1c8"), RoxoVivo = H("#8f5cf5"); static readonly Color[] CorRuna = { H("#ffd36a"), H("#7fe3d4"), H("#ff8ad0"), H("#9fd8ff"), H("#b59cff"), H("#8ff07a"), H("#ff5a6a"), H("#f4f1ff") }, CorRastro = { H("#ffb07a"), H("#b4e8ff"), H("#ffee8a"), H("#c89aff"), H("#a4ec8a"), H("#ffc0e2") };

        // ---------- a aba ----------
        string AssinaDosTreinos() { string s = ""; foreach (var t in _e.D.treinos) { var x = _e.TreinoDe(t.id); s += x.nivel + "." + x.xp + "." + x.feitos + (_e.BonusTreino(t.id) > 0) + ","; } foreach (int l in _e.E.treinoMelhorias) s += l; foreach (int l in _e.E.compassoMelhorias) s += l; return s + "|" + _e.E.memoria.feitos + (_e.MultMemoria > 1) + _e.E.maiorRitmo + "." + _e.E.grandes + _e.HordasAbertas; }
        bool EmHorda { get { return B != null && B.Ativa; } }
        // quanto o treino pode dar, por quanto tempo
        void Premio(DadoTreino d, out string vale, out string oque)
        {
            if (d.id == "esf") { vale = Numeros.Tempo(_e.SegundosPorEsfera); oque = "de produção por esfera"; return; }
            if (d.id == "mem") { int n = JogoMemoria.Sequencias(_e.Dificuldade("mem")); vale = "+" + _e.PremioMemoria(1, n) + "% a +" + _e.PremioMemoria(n, n) + "%"; oque = "de mana, por " + Math.Round(_e.MinutosMemoria(1, n)) + " a " + Math.Round(_e.MinutosMemoria(n, n)) + " min"; return; }
            vale = "+" + _e.PctTreino(d.id, 0.25) + "% a +" + _e.PctTreino(d.id, 1) + "%"; oque = d.oque + ", por " + Math.Round(_e.DuraTreino(d.id, 0.25) / 60 - 0.5) + " a " + Math.Round(_e.DuraTreino(d.id, 1) / 60) + " min";
        }
        void MontaTreinos()
        {
            var q = Quadro(_lista.contentContainer, "", Cartao); var ql = Linha(q); ql.Add(Icone("i_ab_tre", 56, 0)); var qt = new VisualElement(); qt.style.flexGrow = qt.style.flexShrink = 1; qt.style.flexBasis = 0; qt.style.marginLeft = 10; ql.Add(qt); qt.Add(Titulo("+" + Math.Round((_e.MultTreinos - 1) * 100) + "% de produção", 20, H("#8ff0b0"))); qt.Add(Texto("Cada nível de treino dá mais 2% de produção e aumenta o prêmio dele em 20%. Os níveis voltam ao começo quando você desperta.", 14, Creme));
            Opcoes(2, 96, "cps", "mem", "selo", "esf", "equ", "alqr", "esp", "up");
        }
        void MontaMelhoriasDeTreino()
        {
            for (int i = 0; i < _e.D.treinoMelhorias.Length; i++) { int k = i; MelhoriaDeTreino(_e.D.treinoMelhorias[i], _e.E.treinoMelhorias[i], () => _e.CustoMelTreino(k), () => AoMelhorarTreino?.Invoke(k)); }
        }
        void MontaTelaDoCompasso()
        {
            var corpo = Retrato("b_cv_tre_cps", 168, 168, H("#a8503a"), "Recorde " + _e.E.maiorRitmo); int max = _e.MaxSeguidas; corpo.Add(Texto("Toque no cristal quando a barra embaixo do mago acender. Cada batida seguida dá +10% no toque, até +" + max * 10 + "% com " + max + " batidas. Se errar ou pular uma, a sequência volta ao zero.", 14, Claro));
            var g = Titulo("Grande Compasso", 17, Ouro); g.style.marginTop = 8; corpo.Add(g); corpo.Add(Texto("Chegue a " + max + " batidas seguidas para ganhar:", 14, Claro)); Ganho(corpo, "i_mana", () => "+" + Numeros.Fmt(_e.ManaPorSegundo * _e.SegundosDoGrande + _e.ManaPorToque * 60) + " de mana"); if (_e.HordasAbertas) Ganho(corpo, "i_shard", () => "+" + Numeros.Fmt(_e.FragmentosDoGrande) + " Fragmentos");
            var r = Texto("Maior sequência: " + _e.E.maiorRitmo + "\nGrandes Compassos feitos: " + _e.E.grandes, 14, H("#a9e8ff")); r.style.marginTop = 6; corpo.Add(r);
            for (int i = 0; i < _e.D.compassoMelhorias.Length; i++) { int k = i; MelhoriaDeTreino(_e.D.compassoMelhorias[i], _e.E.compassoMelhorias[i], () => _e.CustoMelCompasso(k), () => AoMelhorarCompasso?.Invoke(k)); }
        }
        void Ganho(VisualElement pai, string icone, Func<string> s) { var l = Linha(pai); l.style.marginTop = 4; l.Add(Icone(icone, 24, 0)); var t = Titulo("", 16, Creme); t.style.marginLeft = 6; t.style.flexShrink = 1; l.Add(t); _vivos.Add(() => t.text = s()); }
        void CartaoDoTreino(DadoTreino d)
        {
            var t = _e.TreinoDe(d.id); bool cheio = t.nivel >= Economia.NivelMaxTreino; var corpo = Retrato("b_cv_tre_" + d.id, 168, 168, _corSala, "Nível " + t.nivel + " de " + Economia.NivelMaxTreino); corpo.Add(Texto(d.texto, 14, Claro));
            var lx = Linha(corpo); lx.style.justifyContent = Justify.SpaceBetween; lx.style.marginTop = 6; lx.style.marginBottom = 3; lx.Add(Texto("Experiência", 14, Creme)); lx.Add(Texto(cheio ? "Nível máximo" : t.xp + " de " + Economia.XpDoTreino(t.nivel) + " xp", 13, Creme)); Trilho(corpo, Xp).style.width = Length.Percent(cheio ? 100 : t.xp * 100f / Economia.XpDoTreino(t.nivel));
            Premio(d, out string vale, out string oque); var lp = Linha(corpo); lp.style.marginTop = 7; lp.Add(Icone(d.icone, 28, 0)); var tp = new VisualElement(); tp.style.marginLeft = 7; tp.style.flexGrow = tp.style.flexShrink = 1; tp.style.flexBasis = 0; lp.Add(tp); tp.Add(Titulo(vale, 16, H("#8ff0b0"))); tp.Add(Texto(oque, 13, Creme));
            int rec = d.id == "mem" ? _e.E.memoria.recorde : t.recorde; if (rec > 0) { var re = Texto("Recorde: " + (d.id == "mem" ? rec + (rec == 1 ? " sequência" : " sequências") : rec + "%"), 13, H("#a9e8ff")); re.style.marginTop = 4; corpo.Add(re); }
            bool mem = d.id == "mem"; if (mem ? _e.MultMemoria > 1 : _e.BonusTreino(d.id) > 0) { var on = Texto("", 14, Ouro); on.style.marginTop = 4; corpo.Add(on); _vivos.Add(() => { double b = mem ? (_e.MultMemoria - 1) * 100 : _e.BonusTreino(d.id), f = (mem ? _e.E.memoria.ate : t.ate) - _e.Agora; on.text = "Bônus ativo: +" + Math.Round(b) + "% por mais " + Numeros.Tempo(Math.Max(1, f)); }); }
            Func<bool> pode = () => !EmHorda && _e.FaltaDescanso(d.id) <= 0; var bt = Botao2(corpo, () => EmHorda ? "Termine a horda" : _e.FaltaDescanso(d.id) > 0 ? "Descansa " + Numeros.Tempo(Math.Ceiling(_e.FaltaDescanso(d.id))) : "Começar treino", pode, Botao, () => { if (pode()) AoTreinar?.Invoke(d.id); }); bt.style.marginTop = 10; bt.style.minHeight = 46; bt.style.alignSelf = Align.Stretch;
        }
        void MelhoriaDeTreino(DadoMelTreino u, int l, Func<double> custo, Action compra)
        {
            var c = CartaoDe(u.icone, H(u.cor), out var corpo); _lista.Add(c); var a = Linha(corpo); a.style.justifyContent = Justify.SpaceBetween; var n = Titulo(u.nome, 16, Creme); n.style.flexShrink = 1; a.Add(n); var ni = Texto(l + " de " + u.max, 13, H("#a9e8ff")); ni.style.flexShrink = 0; ni.style.marginLeft = 8; a.Add(ni); corpo.Add(Texto(u.texto, 14, Claro)); bool cheio = l >= u.max;
            var v = Texto(u.mostra + ": " + u.vale[l] + (cheio ? "" : ", depois " + u.vale[l + 1]), 14, Ouro); v.style.marginBottom = 6; corpo.Add(v);
            if (cheio) { var m = Caixa(new VisualElement(), H("#2c6b52"), 12); m.style.alignSelf = Align.FlexEnd; m.style.paddingLeft = m.style.paddingRight = 14; m.style.height = 36; m.style.justifyContent = Justify.Center; m.Add(Titulo("Máximo", 16, Creme)); corpo.Add(m); }
            else Compra(corpo, u.moeda, () => "Melhorar " + Numeros.Fmt(custo()), () => (u.moeda == "i_mana" ? _e.E.mana : _e.E.fragmentos) >= custo(), compra).style.alignSelf = Align.FlexEnd;
        }

        // ---------- a janela do treino ----------
        VisualElement _treino, _caixaT, _paresT, _tela, _baixoT, _figsT, _cimaT, _textosT, _pontosT, _fundoT; Label _nomeT, _msgT, _st1, _st2; Joguinho _j; int _nf, _nt, _dedoT = -1; string _fundoNome = ""; readonly List<VisualElement> _figs = new List<VisualElement>(); readonly List<string> _figNome = new List<string>(); readonly List<Label> _txts = new List<Label>();
        public bool Treinando { get { return _j != null; } }
        void MontaTreino()
        {
            _treino = Solto(_raiz, 0, 0, 0, 0); _treino.style.backgroundColor = new Color(0.02f, 0.025f, 0.05f, 0.8f); _treino.style.alignItems = Align.Center; _treino.style.justifyContent = Justify.Center; var c = _caixaT = Caixa(new VisualElement(), Painel, 18); c.style.alignItems = Align.Center; c.style.width = 396; c.style.paddingTop = 12; c.style.paddingBottom = 14; _treino.Add(c);
            c.Add(_nomeT = Titulo("", 27, Ouro)); _paresT = Linha(c); _paresT.style.width = 360; _paresT.style.marginTop = 8; _paresT.style.justifyContent = Justify.SpaceBetween; _msgT = Titulo("", 18, Color.white); _msgT.style.height = 24; _msgT.style.marginTop = 8; _msgT.style.marginBottom = 6; _msgT.style.whiteSpace = WhiteSpace.NoWrap; c.Add(_msgT);
            _tela = new VisualElement(); _tela.style.width = _tela.style.height = 360; _tela.style.flexShrink = 0; _tela.style.overflow = Overflow.Hidden; Raio(_tela, 16); _tela.style.backgroundColor = H("#12142a"); c.Add(_tela); _fundoT = Ignora(Solto(_tela, 0, 0, 0, 0)); _baixoT = Ignora(Solto(_tela, 0, 0, 0, 0)); _figsT = Ignora(Solto(_tela, 0, 0, 0, 0)); _cimaT = Ignora(Solto(_tela, 0, 0, 0, 0)); _textosT = Ignora(Solto(_tela, 0, 0, 0, 0)); _baixoT.generateVisualContent += m => { if (_j != null) PintaBaixo(m.painter2D); }; _cimaT.generateVisualContent += m => { if (_j != null) PintaCima(m.painter2D); };
            _pontosT = Ignora(new VisualElement()); _pontosT.style.width = 360; _pontosT.style.height = 14; _pontosT.style.marginTop = 6; _pontosT.style.flexShrink = 0; _pontosT.generateVisualContent += m => { if (_j is JogoMemoria j) { int n = j.Seq.Count; for (int i = 0; i < n; i++) Bola(m.painter2D, 180 + (i - (n - 1) / 2f) * 16, 7, 5, j.Vez && i < j.I ? H("#9ff3a0") : H("#3a4266"), 2); } }; c.Add(_pontosT);
            var l = Linha(c); l.style.width = 360; l.style.justifyContent = Justify.SpaceBetween; l.style.marginTop = 8; l.Add(_st1 = Titulo("", 17, Creme)); l.Add(_st2 = Titulo("", 17, Ouro)); var b = Caixa(new VisualElement(), RoxoVivo, 12); b.style.width = 360; b.style.height = 44; b.style.marginTop = 8; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.Add(Titulo("Parar e receber", 18, CremeClaro)); Clica(b, () => AoPararTreino?.Invoke()); c.Add(b);
            _tela.RegisterCallback<PointerDownEvent>(e => { e.StopPropagation(); if (_j == null || _j.Prepara > 0 || _j.Fim || _dedoT >= 0) return; _dedoT = e.pointerId; _tela.CapturePointer(e.pointerId); _j.Baixa(e.localPosition.x, e.localPosition.y); });
            _tela.RegisterCallback<PointerMoveEvent>(e => { if (_j == null || e.pointerId != _dedoT || _j.Prepara > 0 || _j.Fim) return; _j.Move(e.localPosition.x, e.localPosition.y); });
            _tela.RegisterCallback<PointerUpEvent>(e => SoltaTreino(e.pointerId)); _tela.RegisterCallback<PointerCancelEvent>(e => SoltaTreino(e.pointerId));
        }
        void SoltaTreino(int id) { if (id != _dedoT) return; _dedoT = -1; if (_tela.HasPointerCapture(id)) _tela.ReleasePointer(id); _j?.Solta(); }
        public void AbreTreino(Joguinho j, DadoTreino d, double dificuldade)
        {
            if (_treino == null) MontaTreino(); Fecha(); _j = j; _dedoT = -1; _nomeT.text = d.nome; _caixaT.style.backgroundColor = Color.Lerp(H(d.cor), Tinta, 0.45f); _paresT.Clear();
            foreach (var p in j.Desafio(dificuldade)) { var q = new VisualElement(); q.style.width = 114; q.style.backgroundColor = new Color(0.02f, 0.024f, 0.047f, 0.45f); Raio(q, 9); q.style.alignItems = Align.Center; q.style.paddingTop = 5; q.style.paddingBottom = 6; q.Add(Titulo(p[0], 18, Ouro)); var t = Texto(p[1], 13, Creme); t.style.unityTextAlign = TextAnchor.MiddleCenter; q.Add(t); _paresT.Add(q); }
            _fundoNome = j is JogoMemoria ? "" : "b_tj_fundo_" + j.Id; Ve(_fundoT, _fundoNome != ""); if (_fundoNome != "") Troca(_fundoT, _fundoNome); Ve(_pontosT, j is JogoMemoria); Ve(_treino, true); PassoDoTreino();
        }
        public void FechaTreino() { if (_dedoT >= 0) SoltaTreino(_dedoT); _j = null; if (_treino != null) Ve(_treino, false); }

        // ---------- desenho ----------
        static Vector2 V(double x, double y) { return new Vector2((float)x, (float)y); }
        static void Bola(Painter2D p, double x, double y, double r, Color cor, float linha) { p.BeginPath(); p.Arc(V(x, y), (float)r, Angle.Degrees(0), Angle.Degrees(360)); p.ClosePath(); p.fillColor = cor; p.Fill(); if (linha > 0) { p.lineWidth = linha; p.strokeColor = Tinta; p.Stroke(); } }
        static void Placa2(Painter2D p, double x, double y, double a, double b, double r, Color cor) { p.fillColor = cor; p.BeginPath(); float q = (float)r; p.Arc(V(x - a + r, y - b + r), q, Angle.Degrees(180), Angle.Degrees(270)); p.Arc(V(x + a - r, y - b + r), q, Angle.Degrees(270), Angle.Degrees(360)); p.Arc(V(x + a - r, y + b - r), q, Angle.Degrees(0), Angle.Degrees(90)); p.Arc(V(x - a + r, y + b - r), q, Angle.Degrees(90), Angle.Degrees(180)); p.ClosePath(); p.Fill(); }
        static void BarraDoTempo(Painter2D p, double k, Color cor) { Placa2(p, 180, 346, 153, 7.5, 7.5, Tinta); Placa2(p, 180, 346, 150, 4.5, 4.5, H("#3a3658")); if (k > 0.03) Placa2(p, 30 + 150 * k, 346, 150 * k, 4.5, 4.5, cor); }
        void Fig(string n, double x, double y, double t, double graus = 0, float alfa = 1)
        {
            if (_nf == _figs.Count) { var novo = Ignora(new VisualElement()); novo.style.position = Position.Absolute; _figsT.Add(novo); _figs.Add(novo); _figNome.Add(""); }
            var e = _figs[_nf]; if (_figNome[_nf] != n) { _figNome[_nf] = n; Troca(e, "b_tj_" + n); } _nf++; float s = (float)t; e.style.width = e.style.height = s; e.style.left = (float)x - s / 2; e.style.top = (float)y - s / 2; e.style.rotate = new Rotate(Angle.Degrees((float)graus)); e.style.opacity = alfa; Ve(e, true);
        }
        void Letra(string s, double x, double y, float t, Color cor, bool contorno = true)
        {
            if (_nt == _txts.Count) { var novo = Ignora(Titulo("", 18, Creme)); novo.style.position = Position.Absolute; novo.style.width = 320; novo.style.height = 60; novo.style.unityTextAlign = TextAnchor.MiddleCenter; novo.style.whiteSpace = WhiteSpace.NoWrap; novo.style.unityTextOutlineColor = Tinta; _textosT.Add(novo); _txts.Add(novo); }
            var l = _txts[_nt++]; if (l.text != s) l.text = s; l.style.left = (float)x - 160; l.style.top = (float)y - 30; l.style.fontSize = t; l.style.color = cor; l.style.unityTextOutlineWidth = contorno ? 1.1f : 0; Ve(l, true);
        }
        static readonly Color[] TomMemoria = { Color.white, H("#ffe9a8"), H("#9ff3a0"), H("#ff8a8a") };
        /// <summary>Põe na tela o estado do minijogo.</summary>
        public void PassoDoTreino()
        {
            if (_j == null) return; _nf = _nt = 0; float t = Time.unscaledTime;
            if (_j is JogoSelo s) for (int i = 0; i < s.P.Count; i++) { bool vez = i == s.I, foi = i < s.I; Fig(foi ? "feita" : vez ? "vez" : "falta", s.P[i].X, s.P[i].Y, vez ? 50 : 43); Letra((i + 1).ToString(), s.P[i].X, s.P[i].Y, vez ? 21 : 18, foi || vez ? H("#2a1640") : CremeClaro, !(foi || vez)); }
            else if (_j is JogoEsferas f) foreach (var o in f.O) { double k = o.Hit > 0 ? 1 + o.Hit * 3 : 1; Fig(o.Sombria ? "sombria" : "esfera" + o.I, o.X, o.Y, JogoEsferas.Raio * (o.Sombria ? 2.35 : 2.45) * k, o.Sombria ? Math.Sin(o.Fase) * 14.3 : 0, o.Hit > 0 ? Mathf.Max(0, 1 - (float)o.Hit * 3) : 1); }
            else if (_j is JogoEquilibrio e) { Fig(e.NaFaixa ? "cajado" : "cajadoFora", 180 + 120 * Math.Sin(e.A), 300 - 120 * Math.Cos(e.A), 285, e.A * 180 / Math.PI); double w = e.Vento / 1.8; Letra(w > 0.1 ? "Vento para a direita" : w < -0.1 ? "Vento para a esquerda" : "Vento calmo", 180, 24, 20, CremeClaro); }
            else if (_j is JogoAlquimia a)
            {
                Fig(a.Estragou > 0 ? "estragou" : "caldeirao", 180, 139, 128); for (int k = 0; k < 4; k++) Fig(JogoAlquimia.Ingredientes[a.Receita[k]], 105 + k * 50, 51, 40, 0, k < a.I ? 0.3f : 1); for (int k = 0; k < a.V; k++) { JogoAlquimia.Lugar(k, a.V, out double x, out double y, out _); Fig(JogoAlquimia.Ingredientes[a.Pote[k]], x, y, 40 * (a.V > 6 ? 0.98 : 1.36)); }
            }
            else if (_j is JogoEspelho p)
            {
                foreach (var b in p.B) Fig("magia" + b.E, 180 + (b.X - 180) * b.K, 118 + b.K * 170, 46 + b.Sai * 110, 0, Mathf.Max(0, 1 - (float)b.Sai * 2.5f)); double w = 360.0 / p.Cores; float g = p.Cores > 5 ? 68 : p.Cores > 4 ? 76 : 82;
                for (int k = 0; k < p.Cores; k++) { bool ap = p.Aperta == k && p.ApertaT > 0; Fig("escudo" + k, w * k + w / 2, 311 - (ap ? 6 : 0), g * (ap ? 1.1 : 1)); Letra(JogoEspelho.Nomes[k], w * k + w / 2, 348, 15, Color.white); }
            }
            else if (_j is JogoMemoria m)
            {
                Fig("disco", 180, 180, 356); for (int k = 0; k < m.Tipos; k++) { JogoMemoria.Lugar(k, m.Tipos, out double x, out double y); bool on = m.Acesa == k, ruim = m.Errada == k; if (ruim) x += Math.Sin(m.Tremor * 36) * 6; Fig(on ? "pedra" + k : ruim ? "pedra6" : "pedra", x, y, on ? 101 : 89); } Fig(m.Acesa >= 0 ? "cristal" + m.Acesa : "cristal", 180, 180 - 3 + 3 * Mathf.Cos(t * 2.4f), m.Acesa >= 0 ? 137 : 122);
            }
            if (_j.Prepara > 0) Letra(_j.Prepara > 0.9 ? "Prepare-se!" : "Já!", 180, 180, 46, H("#ffd36a"));
            for (int i = _nf; i < _figs.Count; i++) Ve(_figs[i], false); for (int i = _nt; i < _txts.Count; i++) Ve(_txts[i], false); if (_msgT.text != _j.Msg) _msgT.text = _j.Msg; _msgT.style.color = _j is JogoMemoria mm ? TomMemoria[mm.Tom] : Color.white; var pl = _j.Placar; if (_st1.text != pl[0]) _st1.text = pl[0]; if (_st2.text != pl[1]) _st2.text = pl[1];
            _baixoT.MarkDirtyRepaint(); _cimaT.MarkDirtyRepaint(); _pontosT.MarkDirtyRepaint();
        }
        static void Risca(Painter2D p, List<JogoSelo.Ponto> L, int n, Color cor, float w) { p.strokeColor = cor; p.lineWidth = w; p.BeginPath(); p.MoveTo(V(L[0].X, L[0].Y)); for (int i = 1; i < n; i++) p.LineTo(V(L[i].X, L[i].Y)); p.Stroke(); }
        // debaixo das figuras
        void PintaBaixo(Painter2D p)
        {
            p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round;
            if (_j is JogoSelo s)
            {
                for (int i = 1; i < s.P.Count; i++) { var a = V(s.P[i - 1].X, s.P[i - 1].Y); var b = V(s.P[i].X, s.P[i].Y); float l = Vector2.Distance(a, b); for (float d = 0; d < l; d += 12) { var q = Vector2.Lerp(a, b, d / l); Bola(p, q.x, q.y, 2.4, CremeClaro, 0); } }
                if (s.I > 1) { Risca(p, s.P, s.I, Tinta, 14); Risca(p, s.P, s.I, H("#ffb52e"), 9); Risca(p, s.P, s.I, H("#fff1b8"), 3); } if (s.Risco.Count > 1) { Risca(p, s.Risco, s.Risco.Count, Tinta, 9); Risca(p, s.Risco, s.Risco.Count, Mana, 5); }
                if (s.I < s.P.Count) Bola(p, s.P[s.I].X, s.P[s.I].Y, s.Raio, new Color(1, 0.945f, 0.784f, 0.25f), 0);
            }
            else if (_j is JogoEquilibrio e)
            {
                p.lineCap = LineCap.Butt; Arco(p, -1.025, 1.025, Tinta, 32); Arco(p, -1, 1, H("#d8505a"), 25); Arco(p, e.Centro - e.Zona - 0.02, e.Centro + e.Zona + 0.02, Tinta, 25); Arco(p, e.Centro - e.Zona, e.Centro + e.Zona, e.NaFaixa ? H("#9cf47e") : H("#5fc85a"), 25); p.lineCap = LineCap.Round;
                float w = Mathf.Clamp((float)e.Vento / 1.8f, -1, 1); if (Mathf.Abs(w) > 0.1f) { float d = Mathf.Sign(w), t = (float)(JogoEquilibrio.Dura - e.Resta) * 150, l = 26 + 46 * Mathf.Abs(w); p.strokeColor = Color.white; p.lineWidth = 3.5f; for (int k = 0; k < 5; k++) { float x = (t + k * 97) % 460 - 50, X = d > 0 ? x : 360 - x, y = 62 + k * 53 % 150; p.BeginPath(); p.MoveTo(V(X, y)); p.QuadraticCurveTo(V(X + d * l / 2, y - 7), V(X + d * l, y)); p.Stroke(); } }
                foreach (int d in new[] { -1, 1 }) { bool on = e.Lado == d; float x = 180 + d * 148 + (on ? d * 4 : 0); p.BeginPath(); float[] q = { -15, -11, 0, -11, 0, -23, 21, 0, 0, 23, 0, 11, -15, 11 }; for (int i = 0; i < 14; i += 2) { var z = V(x + d * q[i], 236 + q[i + 1]); if (i == 0) p.MoveTo(z); else p.LineTo(z); } p.ClosePath(); p.lineWidth = 7; p.strokeColor = Tinta; p.Stroke(); p.fillColor = on ? CremeClaro : RoxoVivo; p.Fill(); }
            }
            else if (_j is JogoAlquimia a)
            {
                Bola(p, 105 + a.I * 50, 51, 23, RoxoVivo, 3); for (int k = 0; k < a.V; k++) { JogoAlquimia.Lugar(k, a.V, out double x, out double y, out double h); Placa2(p, x, y, 48, h + 1, 13, Tinta); Placa2(p, x, y, 45, h - 2, 11, H("#c98a48")); Placa2(p, x, y + 1.5, 45, h - 3.5, 10, H("#e8b87a")); }
            }
            else if (_j is JogoEspelho m)
            {
                if (m.Lancou > 0) { var c = H("#d8f0ff"); c.a = (float)(m.Lancou / 0.3); p.strokeColor = c; p.lineWidth = 5; p.BeginPath(); p.Arc(V(180, 61), (float)(57 + (0.3 - m.Lancou) * 40), Angle.Degrees(0), Angle.Degrees(360)); p.Stroke(); }
                foreach (var b in m.B) if (b.Sai <= 0) for (int q = 3; q > 0; q--) if (b.K > q * 0.055) { double k = b.K - q * 0.055; Bola(p, 180 + (b.X - 180) * k, 118 + k * 170, 11 - q * 2.4, CorRastro[b.E], 2.5f); }
            }
        }
        static void Arco(Painter2D p, double a, double b, Color cor, float w) { p.lineWidth = w; p.strokeColor = cor; p.BeginPath(); p.Arc(V(180, 300), 124, Angle.Radians((float)(a - Math.PI / 2)), Angle.Radians((float)(b - Math.PI / 2))); p.Stroke(); }
        // desenho de cada runa da memória, num quadro de 40 por 40; o -1 separa os traços
        static readonly float[][] RunaTraco = { new float[] { 14, 6, 14, 34, -1, 14, 14, 26, 6, -1, 14, 22, 26, 14 }, new float[] { 12, 34, 12, 6, 28, 14, 28, 34 }, new float[] { 14, 6, 14, 34, -1, 14, 12, 26, 20, 14, 28 }, new float[] { 14, 6, 14, 34, -1, 14, 6, 26, 14, -1, 14, 15, 26, 23 }, new float[] { 13, 6, 13, 34, -1, 13, 6, 25, 12, 13, 19, 26, 34 }, new float[] { 26, 6, 13, 20, 26, 34 }, new float[] { 11, 7, 11, 33, 29, 7, 29, 33, 11, 7 }, new float[] { 20, 34, 20, 6, -1, 20, 20, 9, 8, -1, 20, 20, 31, 8 } };
        // por cima das figuras
        void PintaCima(Painter2D p)
        {
            p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round;
            if (_j is JogoSelo s) { double k = Math.Max(0, s.Resta / s.T); BarraDoTempo(p, k, k > 0.3 ? Mana : Pressa); }
            else if (_j is JogoEsferas f)
            {
                foreach (var o in f.O) if (o.Hit > 0) { var c = o.Sombria ? Pressa : Color.white; c.a = Mathf.Max(0, 1 - (float)o.Hit * 3); p.strokeColor = c; p.lineWidth = 4; for (int k = 0; k < 8; k++) { double g = k * 0.7854 + 0.4, r = JogoEsferas.Raio * (1 + o.Hit * 4); p.BeginPath(); p.MoveTo(V(o.X + Math.Cos(g) * r, o.Y + Math.Sin(g) * r)); p.LineTo(V(o.X + Math.Cos(g) * (r + 9), o.Y + Math.Sin(g) * (r + 9))); p.Stroke(); } } BarraDoTempo(p, f.Saco.Count / (double)f.Total, Mana);
            }
            else if (_j is JogoEquilibrio e) BarraDoTempo(p, Math.Max(0, e.Resta / JogoEquilibrio.Dura), H("#8ff07a"));
            else if (_j is JogoAlquimia a) { if (a.Borbulha > 0) for (int k = 0; k < 5; k++) Bola(p, 146 + k * 17, 112 - (0.3 - a.Borbulha) * 90 - k * 7 % 12, 5 + k % 3 * 2, k % 2 == 1 ? H("#c8ffb0") : H("#6fe06a"), 2.5f); double q = Math.Max(0, a.Resta / a.T); BarraDoTempo(p, q, q > 0.3 ? Runa : Pressa); }
            else if (_j is JogoEspelho m) { if (m.Clarao > 0) Tudo(p, new Color(1, 0.235f, 0.314f, (float)m.Clarao * 0.6f)); }
            else if (_j is JogoMemoria r)
                for (int k = 0; k < r.Tipos; k++)
                {
                    JogoMemoria.Lugar(k, r.Tipos, out double x, out double y); bool on = r.Acesa == k; if (r.Errada == k) x += Math.Sin(r.Tremor * 36) * 6; float z = on ? 1.22f : 1.07f; p.strokeColor = on ? Tinta : CorRuna[k]; p.lineWidth = 5 * z; var L = RunaTraco[k]; p.BeginPath(); bool novo = true; for (int i = 0; i < L.Length;) { if (L[i] < 0) { novo = true; i++; continue; } var q = V(x + (L[i] - 20) * z, y + (L[i + 1] - 20) * z); if (novo) p.MoveTo(q); else p.LineTo(q); novo = false; i += 2; } p.Stroke();
                }
            if (_j.Prepara > 0) Tudo(p, new Color(0.02f, 0.024f, 0.047f, 0.55f));
        }
        static void Tudo(Painter2D p, Color c) { p.fillColor = c; p.BeginPath(); p.MoveTo(V(0, 0)); p.LineTo(V(360, 0)); p.LineTo(V(360, 360)); p.LineTo(V(0, 360)); p.ClosePath(); p.Fill(); }

        // ---------- barra do compasso, embaixo do mago ----------
        VisualElement _ritmo, _ritmoBarra, _ritmoZona, _ritmoCheia, _gema; Label _ritmoN, _ritmoPct; float _ritmoBate; int _ritmoTinha;
        void MontaCompasso()
        {
            _gema = Ignora(new VisualElement()); _gema.style.position = Position.Absolute; _gema.style.width = _gema.style.height = 44; _gema.generateVisualContent += c => { var p = c.painter2D; Bola(p, 22, 22, 21, new Color(0.5f, 1, 0.94f, 0.35f), 0); Bola(p, 22, 22, 13, H("#7ffff0"), 3); Bola(p, 22, 22, 6, Color.white, 0); }; Ve(_gema, false); _flutua.Add(_gema);
            _ritmo = Ignora(new VisualElement()); _ritmo.style.position = Position.Absolute; _ritmo.style.flexDirection = FlexDirection.Row; _ritmo.style.alignItems = Align.Center; Ve(_ritmo, false); _flutua.Add(_ritmo); _ritmoBarra = Ignora(Caixa(new VisualElement(), H("#1d2a3f"), 7)); _ritmoBarra.style.borderBottomWidth = 2; _ritmoBarra.style.height = 14; _ritmoBarra.style.overflow = Overflow.Hidden; _ritmo.Add(_ritmoBarra);
            _ritmoZona = Ignora(Solto(_ritmoBarra, Livre, 0, 0, 0)); _ritmoZona.style.backgroundColor = H("#3d8a83"); _ritmoZona.style.borderLeftWidth = 2; _ritmoZona.style.borderLeftColor = Tinta; _ritmoCheia = Ignora(Solto(_ritmoBarra, 0, 0, Livre, 0)); _ritmoCheia.style.backgroundColor = H("#6fe8d8");
            var t = Ignora(new VisualElement()); t.style.marginLeft = 6; t.Add(_ritmoN = Contorno(Titulo("0", 15, Color.white))); t.Add(_ritmoPct = Contorno(Texto("compasso", 12, H("#9ff3e6")))); _ritmoN.style.unityTextOutlineWidth = 0.7f; _ritmoPct.style.unityTextOutlineWidth = 0.35f; _ritmo.Add(t);
        }
        /// <summary>A barra enche até a batida; pe e topo são o mago na tela, gema é a ponta do cajado.</summary>
        public void Compasso(bool mostra, Vector3 pe, Vector3 topo, Vector3 gema, double agora, float dt)
        {
            if (_ritmo == null) MontaCompasso(); if (pe.z < 0 || pe.x < 0 || pe.x > LivreL || pe.y < 0 || pe.y > LivreA) mostra = false; Ve(_ritmo, mostra); Ve(_gema, mostra); if (!mostra) return; float w = Mathf.Clamp(Mathf.Abs(pe.y - topo.y) * 0.9f, 64, 100); bool on = Economia.LongeDaBatida(agora) <= _e.JanelaCompasso; double f = agora % Economia.Batida / Economia.Batida;
            _ritmoBarra.style.width = w; _ritmo.style.left = Mathf.Clamp(pe.x - w / 2, 6, LivreL - w - 76); _ritmo.style.top = pe.y + 10; _ritmoZona.style.width = Length.Percent((float)(_e.JanelaCompasso / Economia.Batida * 100)); _ritmoCheia.style.width = Length.Percent((float)f * 100); _ritmoCheia.style.backgroundColor = on ? Color.white : H("#6fe8d8"); _ritmoBarra.style.backgroundColor = on ? H("#7ffff0") : H("#1d2a3f");
            int n = _e.Seguidas, max = _e.MaxSeguidas; if (n != _ritmoTinha) { if (n > _ritmoTinha) _ritmoBate = 1; _ritmoTinha = n; } _ritmoBate = Mathf.Max(0, _ritmoBate - dt * 4); _ritmoN.text = n > 0 ? n + "/" + max : "0"; _ritmoN.style.color = n >= max - 3 ? H("#ffd36a") : Color.white; _ritmoN.style.fontSize = 15 + 4 * _ritmoBate; _ritmoPct.text = n > 0 ? "+" + Math.Round(_e.BonusCompasso * 100) + "%" : "compasso";
            float b = Mathf.Max(0, 1 - (float)Economia.LongeDaBatida(agora) / 0.17f), k = 0.45f + b * 0.75f; _gema.style.left = gema.x - 22; _gema.style.top = gema.y - 22; _gema.style.opacity = b; _gema.style.scale = new Scale(new Vector3(k, k, 1));
        }
    }
}
