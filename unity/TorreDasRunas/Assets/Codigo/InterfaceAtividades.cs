using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A aba Atividades (tarefas do dia, jardim, poço e lago), o atlas, o Diário de Pesca e as constelações que aparecem em volta da torre.</summary>
    public partial class Interface
    {
        public Action<Tarefa> AoReceberTarefa; public Action<int, DadoSemente> AoPlantar; public Action<int> AoColher; public Action AoColherTudo, AoJogarMoeda, AoIrAoLago, AoSairDoLago; VisualElement _pontoAti; int _canteiro = -1;
        static readonly Color Terra = H("#5a3b24"), Mato = H("#3f7a3a"), Agua = H("#2a6fa8"), Noturno = H("#1a2358");

        // ---------- a aba ----------
        string AssinaDasAtividades()
        {
            string s = _e.Hoje + _e.JardimAberto + _e.PocoAberto + _e.LagoAberto + _canteiro + "," + _e.Canteiros + _e.E.poco.moedas + (_e.FaltaPoco > 0); foreach (var t in _e.Tarefas) s += t.id + (t.pego ? "p" : t.fez >= t.meta ? "r" : "") + ","; for (int i = 0; i < _e.Canteiros; i++) s += _e.CanteiroDe(i).planta + (_e.Pronta(i) ? "r" : _e.Cresceu(i) < 0.3 ? "b" : "g"); foreach (var d in _e.D.sementes) s += _e.SementeAberta(d) ? 1 : 0; return s + AssinaDoConselho();
        }
        void MontaTarefas()
        {
            int feitas = 0; foreach (var t in _e.Tarefas) if (t.pego) feitas++; var r = Texto(feitas + " de " + _e.Tarefas.Count + " feitas hoje · " + _e.E.diasCompletos + (_e.E.diasCompletos == 1 ? " dia completo" : " dias completos"), 14, Creme); r.style.marginBottom = 8; _lista.Add(r);
            foreach (var t in _e.Tarefas)
            {
                var q = t; var d = Array.Find(_e.D.tarefas, x => x.id == t.id); var c = CartaoDe(d.icone, H(d.cor), out var corpo); _lista.Add(c); corpo.Add(Titulo(d.texto, 16, Creme)); if (t.pego) { var ok = Texto("Prêmio recebido", 14, Cheia); ok.style.marginTop = 6; corpo.Add(ok); continue; }
                var f = Fila(corpo); f.style.marginTop = 4; f.style.marginBottom = 6; Ficha(f, "i_mana", () => Numeros.Fmt(_e.PremioTarefa)); if (_e.HordasAbertas) Ficha(f, "i_shard", () => Numeros.Fmt(_e.FragmentosTarefa)); var cheia = Trilho(corpo, Verde); var l = Linha(corpo); l.style.justifyContent = Justify.SpaceBetween; l.style.marginTop = 6; var n = Texto("", 14, Creme); l.Add(n);
                _vivos.Add(() => { cheia.style.width = Length.Percent((float)(q.fez / q.meta) * 100); n.text = Numeros.Fmt(Math.Floor(q.fez)) + " de " + Numeros.Fmt(q.meta); }); if (t.fez >= t.meta) Botao2(l, () => "Receber", () => true, Botao, () => AoReceberTarefa?.Invoke(q));
            }
        }
        void MontaJardimEPoco()
        {
            if (!_e.JardimAberto) Fechado("b_at_broto", "O jardim abre com a expansão " + _e.Expansao(2).nome + ", em Melhorias."); else MontaJardim();
            Secao("b_cast_poco", "Poço dos Desejos"); if (!_e.PocoAberto) Fechado("i_coin", "O poço abre com a expansão " + _e.Expansao(3).nome + ", em Melhorias.");
            else
            {
                var c = CartaoDe("b_cast_poco", Agua, out var corpo); _lista.Add(c); var tt = Titulo("", 17, Creme); corpo.Add(tt); corpo.Add(Texto("Jogue uma moeda de mana. O poço devolve mana, Fragmentos ou, com sorte, um desejo: produção ×2 por 5 minutos.", 14, Claro)); var de = Texto("", 14, Ouro); de.style.marginTop = 4; de.style.marginBottom = 6; corpo.Add(de);
                Compra(corpo, "i_mana", () => "Jogar " + Numeros.Fmt(_e.CustoMoeda), () => _e.FaltaPoco <= 0 && _e.E.mana >= _e.CustoMoeda && !B.Ativa, () => AoJogarMoeda?.Invoke()).style.alignSelf = Align.FlexEnd;
                _vivos.Add(() => { double p = _e.FaltaPoco, w = _e.E.poco.desejoAte - _e.Agora; tt.text = p > 0 ? "Enchendo: " + Numeros.Tempo(Math.Ceiling(p)) : "O poço está cheio"; de.text = w > 0 ? "Desejo realizado: produção ×2 por " + Numeros.Tempo(Math.Ceiling(w)) : _e.E.poco.moedas == 0 ? "Nenhuma moeda ainda" : Numeros.Inteiro(_e.E.poco.moedas) + (_e.E.poco.moedas == 1 ? " moeda jogada" : " moedas jogadas"); });
            }
        }
        void MontaLago()
        {
            { var c = CartaoDe("b_cast_lago", Agua, out var corpo); _lista.Add(c); corpo.Add(Titulo("Pesca", 17, Creme)); var x = Texto("Toque no peixe enquanto ele está no ar. Cada espécie tem metas e prêmios.", 14, Claro); x.style.marginBottom = 6; corpo.Add(x); Botao2(corpo, () => _noLago ? "Voltar para a torre" : "Ir para o lago", () => !B.Ativa, Botao, () => { if (_noLago) AoSairDoLago?.Invoke(); else AoIrAoLago?.Invoke(); }); }
        }
        void Fechado(string icone, string s) { var c = CartaoDe(icone, Escura, out var corpo); c.style.opacity = 0.8f; corpo.style.justifyContent = Justify.Center; corpo.Add(Texto(s, 14, Creme)); _lista.Add(c); }
        void Ficha(VisualElement pai, string icone, Func<string> s) { var x = Linha(pai); x.style.marginRight = 12; x.Add(Icone(icone, 20, 0)); var l = Texto("", 14, Creme); l.style.marginLeft = 4; x.Add(l); _vivos.Add(() => l.text = s()); }

        void MontaJardim()
        {
            int k = _e.Canteiros; if (_canteiro < 0 || _canteiro >= k) { _canteiro = 0; for (int i = k - 1; i >= 0; i--) if (_e.CanteiroDe(i).planta == "") _canteiro = i; }
            var bf = Texto("", 14, Ouro); bf.style.marginBottom = 8; _lista.Add(bf); _vivos.Add(() => { double s = _e.E.jardim.bonusAte - _e.Agora; Ve(bf, s > 0); bf.text = "Flor-estrela: produção ×1,5 por " + Numeros.Tempo(Math.Ceiling(Math.Max(0, s))); });
            var g = Grade(); string[] falta = new string[Economia.MaxCanteiros]; { int j = k; if (_e.Circulo < 7) falta[j++] = "Círculo Estelar 8"; if (_e.Circulo < 14) falta[j++] = "Círculo Estelar 15"; if (_e.E.despertares < 1) falta[j++] = "1 Despertar"; }
            for (int i = 0; i < Economia.MaxCanteiros; i++)
            {
                int n = i; bool aberto = i < k, ok = _e.Pronta(i); string p = aberto ? _e.CanteiroDe(i).planta : ""; var c = Caixa(new VisualElement(), ok ? Mato : Terra, 12); c.style.width = Length.Percent(31.8f); c.style.marginBottom = 9; c.style.paddingTop = 6; c.style.paddingBottom = 7; c.style.alignItems = Align.Center; c.style.flexShrink = 0; if (i == _canteiro) c.style.borderLeftColor = c.style.borderRightColor = c.style.borderTopColor = c.style.borderBottomColor = Ouro; if (!aberto) c.style.opacity = 0.6f; g.Add(c);
                var v = new VisualElement(); v.style.width = 84; v.style.height = 88; v.style.alignItems = Align.Center; v.style.justifyContent = Justify.FlexEnd; c.Add(v); var t = Icone("b_at_terra", 74, 0); t.style.position = Position.Absolute; t.style.left = 5; t.style.top = 8; v.Add(t); if (p != "") { bool broto = _e.Cresceu(i) < 0.3; var x = Icone(broto ? "b_at_broto" : "b_at_pl_" + p, broto ? 46 : 60, 0); x.style.marginBottom = 28; v.Add(x); if (!broto) _vivos.Add(() => { float q = 0.55f + 0.45f * (float)_e.Cresceu(n); x.style.width = x.style.height = 60 * q; }); }
                var nome = Titulo(!aberto ? "Fechado" : p == "" ? "Vazio" : ok ? "Colher" : _e.Semente(p).nome, 14, ok ? Ouro : Creme); nome.style.unityTextAlign = TextAnchor.MiddleCenter; c.Add(nome); var s = Texto(aberto ? "" : falta[i], 12, Claro); s.style.unityTextAlign = TextAnchor.MiddleCenter; c.Add(s); if (p != "") _vivos.Add(() => { var a = _e.CanteiroDe(n); s.text = _e.Cresceu(n) >= 1 ? _e.Semente(p).nome : Numeros.Tempo(Math.Ceiling(a.em + a.dura - _e.Agora)); });
                if (aberto) Clica(c, () => { _canteiro = n; if (_e.Pronta(n)) AoColher?.Invoke(n); Atualiza(); });
            }
            if (_e.Prontas > 1) { var q = Botao2(_lista.contentContainer, () => "Colher tudo (" + _e.Prontas + ")", () => true, Botao, () => AoColherTudo?.Invoke()); q.style.marginBottom = 9; }
            var sel = _e.CanteiroDe(_canteiro); if (sel.planta != "")
            {
                var d = _e.Semente(sel.planta); int n = _canteiro; var c = CartaoDe("b_at_pl_" + d.id, Mato, out var corpo); _lista.Add(c); corpo.Add(Titulo(d.nome, 17, Creme)); var tx = Texto("Dá " + d.texto + ".", 14, Claro); tx.style.marginBottom = 6; corpo.Add(tx); if (_e.Pronta(n)) { Botao2(corpo, () => "Colher", () => true, Botao, () => AoColher?.Invoke(n)); return; }
                var cheia = Trilho(corpo, H("#8adf6a")); var f = Texto("", 14, Ouro); f.style.marginTop = 4; corpo.Add(f); _vivos.Add(() => { cheia.style.width = Length.Percent((float)_e.Cresceu(n) * 100); f.text = "Pronta em " + Numeros.Tempo(Math.Ceiling(Math.Max(0, sel.em + sel.dura - _e.Agora))); }); return;
            }
            var es = Titulo("Escolha uma semente", 16, Creme); es.style.marginBottom = 8; _lista.Add(es); foreach (var x in _e.D.sementes)
            {
                var d = x; if (!_e.SementeAberta(d)) { Fechado("b_at_pl_" + d.id, "Abre com " + d.precisa + "."); continue; } var c = CartaoDe("b_at_pl_" + d.id, Mato, out var corpo); _lista.Add(c); corpo.Add(Titulo(d.nome, 17, Creme)); corpo.Add(Texto("Dá " + d.texto + ".", 14, Claro)); var cr = Texto("Cresce em " + Numeros.Tempo(_e.DuraSemente(d)), 13, H("#a9e8ff")); cr.style.marginBottom = 6; corpo.Add(cr);
                Compra(corpo, "i_mana", () => _e.R.sementes > 0 ? "Plantar grátis (" + _e.R.sementes + ")" : "Plantar " + Numeros.Fmt(_e.CustoSemente(d)), () => _e.E.mana >= _e.CustoSemente(d), () => { int n = _canteiro; _canteiro = -1; AoPlantar?.Invoke(n, d); Atualiza(); }).style.alignSelf = Align.FlexEnd;
            }
        }

        // ---------- Colecionáveis: atlas e Diário de Pesca ----------
        string AssinaDoAtlas() { string s = "|" + _e.E.melhorias.Count + _e.LagoAberto + _noLago; foreach (int l in _e.E.constelacoes) s += "," + l; foreach (int l in _e.E.peixes) s += "," + l; return s; }
        static void Ponta(Painter2D p, Vector2 m, float r, Color c, bool linha) { p.fillColor = c; p.BeginPath(); for (int i = 0; i < 8; i++) { float a = i * Mathf.PI / 4 - Mathf.PI / 2, q = i % 2 == 0 ? r : r * 0.42f; var v = m + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * q; if (i == 0) p.MoveTo(v); else p.LineTo(v); } p.ClosePath(); if (linha) { p.lineJoin = LineJoin.Round; p.lineWidth = Mathf.Max(3, r * 0.4f); p.strokeColor = new Color(0.02f, 0.024f, 0.047f, c.a); p.Stroke(); } p.Fill(); }
        void MontaAtlas()
        {
            var t = Texto("Estrelas aparecem em volta da torre. Toque nelas na ordem para desenhar. Cada constelação achada dá +2% de produção. Agora: +" + Pct1(_e.MultConstelacoes - 1) + ".", 14, Creme); t.style.marginBottom = 8; _lista.Add(t); var g = Grade();
            for (int i = 0; i < _e.D.constelacoes.Length; i++)
            {
                var d = _e.D.constelacoes[i]; int n = _e.E.constelacoes[i]; bool on = n > 0; var c = Caixa(new VisualElement(), Cartao, 12); c.style.width = Length.Percent(48.5f); c.style.marginBottom = 7; c.style.overflow = Overflow.Hidden; c.style.flexShrink = 0; g.Add(c); var ceu = new VisualElement(); ceu.style.height = 92; ceu.style.flexShrink = 0; ceu.style.backgroundColor = on ? H("#2b3fae") : Noturno; c.Add(ceu);
                ceu.generateVisualContent += m =>
                {
                    var p = m.painter2D; var r = m.visualElement.contentRect; float w = Mathf.Min(r.width, 172), x0 = (r.width - w) / 2; Func<int, Vector2> P = k => new Vector2(x0 + w * (0.22f + d.x[k] * 0.56f), 19 + d.y[k] * 52); for (int k = 0; k < 6; k++) Ponta(p, new Vector2(r.width * (k * 0.37f % 1), 6 + k * 29 % 78), 3 + k % 3, on ? H("#cfe0ff") : H("#4a5796"), false);
                    p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round; for (int v = 0; v < 2; v++) { p.strokeColor = v == 0 ? Tinta : on ? H("#ffd36a") : H("#46528e"); p.lineWidth = v == 0 ? 8 : 4; p.BeginPath(); p.MoveTo(P(0)); for (int k = 1; k < d.x.Length; k++) p.LineTo(P(k)); if (d.fecha) p.LineTo(P(0)); p.Stroke(); } for (int k = 0; k < d.x.Length; k++) Ponta(p, P(k), on ? 11 : 8, on ? H("#fff6c8") : H("#6a78b8"), true);
                };
                var b = new VisualElement(); b.style.paddingLeft = b.style.paddingRight = 8; b.style.paddingTop = 3; b.style.paddingBottom = 5; b.Add(Titulo(on ? d.nome : "???", 16, Creme)); b.Add(Texto(on ? "Desenhada " + n + (n == 1 ? " vez" : " vezes") : "Ainda não vista", 13, Claro)); c.Add(b);
            }
        }
        void MontaDiario()
        {
            if (!_e.LagoAberto && _e.Pescados == 0) { Fechado("b_peixe_lume", "O lago abre com a expansão " + _e.Expansao(4).nome + ", em Melhorias."); return; } if (_e.LagoAberto) MontaLago(); var t = Texto("Cada meta alcançada aumenta a produção e abre um prêmio. Agora: +" + Pct1(_e.MultPesca - 1) + ".", 14, Creme); t.style.marginBottom = 8; _lista.Add(t); var M = Economia.MetasDoPeixe;
            for (int i = 0; i < _e.D.peixes.Length; i++)
            {
                var f = _e.D.peixes[i]; int n = _e.E.peixes[i], mk = _e.MetasFeitas(i); var c = CartaoDe("b_peixe_" + f.id, Color.Lerp(H(f.cor), Tinta, n > 0 ? 0.45f : 0.75f), out var corpo); _lista.Add(c); var ic = (VisualElement)c[0][0]; ic.style.width = 54; ic.style.height = 40; c[0].style.justifyContent = Justify.FlexStart; c[0].style.paddingTop = 14; if (n == 0) ic.style.unityBackgroundImageTintColor = new Color(0.04f, 0.05f, 0.1f, 1);
                var l = Linha(corpo); l.style.justifyContent = Justify.SpaceBetween; var nm = Titulo(n > 0 ? f.nome : "???", 17, Creme); nm.style.flexShrink = 1; l.Add(nm); var q = Texto(n == 0 ? "Nenhum" : Numeros.Inteiro(n) + (n == 1 ? " pescado" : " pescados"), 13, H("#a9e8ff")); q.style.flexShrink = 0; q.style.marginLeft = 8; l.Add(q);
                var e = Linha(corpo); e.style.marginTop = 3; for (int k = 0; k < 5; k++) { var x = Icone("n_starf2c45a", 16, 0); x.style.marginRight = 1; if (k >= f.estrelas) x.style.opacity = 0.2f; e.Add(x); } var ra = Texto(f.raridade, 13, Claro); ra.style.marginLeft = 6; e.Add(ra);
                corpo.Add(Texto("Cada pesca: " + f.minutos + " min de mana" + (mk > 0 ? " · produção +" + Pct1(f.producao * mk) : ""), 13, Claro)); var cheia = Trilho(corpo, H(f.cor)); cheia.parent.style.marginTop = 6; float antes = mk > 0 ? M[mk - 1] : 0; cheia.style.width = Length.Percent(mk >= 4 ? 100 : 25 * (mk + (n - antes) / (M[mk] - antes)));
                var lm = Linha(corpo); for (int k = 0; k < 4; k++) { var x = Texto(M[k].ToString(), 12, n >= M[k] ? Cheia : Claro); x.style.width = Length.Percent(25); x.style.unityTextAlign = TextAnchor.MiddleRight; lm.Add(x); } if (n == 0) continue;
                for (int k = 0; k < 4 && k <= mk; k++)
                {
                    var m = Array.Find(_e.D.melhorias, x => x.id == "pf_" + f.id + k); if (m == null) continue; bool tem = _e.Tem(m.id), abre = n >= M[k]; var u = Caixa(new VisualElement(), tem ? H("#24603f") : abre ? Azul : Escura, 10); u.style.marginTop = 6; u.style.paddingLeft = u.style.paddingRight = 8; u.style.paddingTop = 5; u.style.paddingBottom = 6; corpo.Add(u);
                    if (!abre && !tem) { u.Add(Texto("Pesque " + M[k] + " para abrir o prêmio", 13, Creme)); continue; } u.Add(Titulo(m.nome, 15, Creme)); u.Add(Texto(m.desc, 13, Claro)); if (tem) { u.Add(Texto("Ativo", 13, Cheia)); continue; } var b = Compra(u, "i_mana", () => Numeros.Fmt(_e.Custo(m)), () => _e.E.mana >= _e.Custo(m), () => AoComprarMelhoria?.Invoke(m)); b.style.alignSelf = Align.FlexEnd; b.style.marginTop = 4;
                }
            }
        }

        // ---------- o lago de perto ----------
        VisualElement _voltar; bool _noLago;
        public void NoLago(bool sim) { _noLago = sim; Ve(_voltar, sim); _assina = ""; }
        void LugarDoVoltar() { LugarDoBotaoDaTorre(_voltar); }

        // ---------- constelações em volta da torre: tocar nas estrelas na ordem ----------
        class Ceu3 { public DadoConstelacao C; public int N; public float T, Dura, Giro, R, Largo, Base, Alto, Fim, Some, Op; public int Vez; public bool Solta; public float[] Acesa, Ruim, Fase, Cresce; public Vector2[] P; }
        Ceu3 _cst; VisualElement _ceuEst; Label _nomeEst, _dicaEst; public Action<int, Vector2> AoDesenhar; public Action AoSumirEstrelas, AoTocarEstrela; public bool TemEstrelas { get { return _cst != null; } }
        void MontaEstrelas()
        {
            _ceuEst = Ignora(Solto(_raiz, 0, 0, 0, 0)); _ceuEst.generateVisualContent += PintaEstrelas; var n = Ignora(new VisualElement()); n.style.position = Position.Absolute; n.style.width = 300; n.style.alignItems = Align.Center; n.style.paddingTop = 5; n.style.paddingBottom = 6; n.style.backgroundColor = new Color(0.05f, 0.06f, 0.16f, 0.82f); n.style.borderTopLeftRadius = n.style.borderTopRightRadius = n.style.borderBottomLeftRadius = n.style.borderBottomRightRadius = 14; _ceuEst.Add(n); n.Add(_nomeEst = Contorno(Titulo("", 20, H("#cfe0ff")))); n.Add(_dicaEst = Contorno(Texto("Toque na ordem, começando pela dourada", 14, Color.white))); _dicaEst.style.unityTextAlign = _nomeEst.style.unityTextAlign = TextAnchor.MiddleCenter; Ve(_ceuEst, false);
            _voltar = BotaoDaTorre(() => AoSairDoLago?.Invoke()); _raiz.Add(_voltar);
        }
        Vector3 LugarDaEstrela(Ceu3 K, int i, float giro, float sobe) { float a = giro + (K.C.x[i] - 0.5f) * K.Largo; return Projeta(Mathf.Sin(a) * K.R, K.Base + (1 - K.C.y[i]) * K.Alto + sobe, Mathf.Cos(a) * K.R); }
        /// <summary>Uma constelação aparece na parte livre da tela, na altura do mago.</summary>
        public void MostraEstrelas(int n, float giro, float meio)
        {
            var K = new Ceu3 { N = n, C = _e.D.constelacoes[n], Dura = (float)_e.DuraConstelacao, Giro = giro }; int q = K.C.x.Length; K.Acesa = new float[q]; K.Ruim = new float[q]; K.Fase = new float[q]; K.Cresce = new float[q + 1]; K.P = new Vector2[q]; for (int i = 0; i < q; i++) K.Fase[i] = UnityEngine.Random.value * 6.28f;
            float l = 34, r = LivreL - 34, t = _empe ? 176 : 124, b = LivreA - (_empe ? 130 : 160), melhor = -1e9f, mR = 20, mL = 1, mA = 8, mB = 4; float[] rs = { 20, 16, 24, 12 }, ls = { 1.7f, 1.4f, 1.15f, 0.9f, 0.7f, 0.55f, 0.42f }, hs = { 14, 11, 8, 6, 4.5f, 3.2f }, gs = { -0.12f, 0, 0.12f };
            foreach (float R in rs) foreach (float L in ls) foreach (float A in hs) for (int dy = -1; dy <= 1; dy++)
            {
                float y = meio - A / 2 + dy; if (y < 0.5f) continue; K.R = R; K.Largo = L; K.Alto = A; K.Base = y; float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f; foreach (float g in gs) for (int i = 0; i < q; i++) { var s = LugarDaEstrela(K, i, giro + g, 0); x0 = Mathf.Min(x0, s.x); x1 = Mathf.Max(x1, s.x); y0 = Mathf.Min(y0, s.y); y1 = Mathf.Max(y1, s.y); }
                float fora = Mathf.Max(0, l - x0) + Mathf.Max(0, x1 - r) + Mathf.Max(0, t - y0) + Mathf.Max(0, y1 - b), nota = Mathf.Min(x1 - x0, 300) * Mathf.Min(y1 - y0, 220) - Mathf.Abs((y0 + y1 - t - b) / 2) * 40 - fora * 4000 - (x1 - x0 < 110 ? 20000 : 0) - (y1 - y0 < 44 ? 20000 : 0); if (nota > melhor) { melhor = nota; mR = R; mL = L; mA = A; mB = y; }
            }
            K.R = mR; K.Largo = mL; K.Alto = mA; K.Base = mB; _cst = K; _nomeEst.text = _e.E.constelacoes[n] > 0 ? K.C.nome : "Constelação desconhecida"; _nomeEst.style.color = H("#cfe0ff"); Ve(_dicaEst, _e.E.constelacoesFeitas == 0); Ve(_ceuEst, true);
        }
        public void ApagaEstrelas() { _cst = null; Ve(_ceuEst, false); }
        /// <summary>Toque numa estrela. Devolve se o toque era para a constelação.</summary>
        public bool TocaEstrela(Vector2 p)
        {
            var K = _cst; if (K == null || K.Fim > 0 || K.Some > 0) return false; int qual = -1; float perto = 40; for (int i = 0; i < K.P.Length; i++) { float d = Vector2.Distance(K.P[i], p) - (i == K.Vez ? 8 : 0); if (d < perto) { perto = d; qual = i; } } if (qual < 0) return false; if (qual != K.Vez) { K.Ruim[qual] = 0.35f; return true; }
            K.Acesa[qual] = 1; K.Vez++; AoTocarEstrela?.Invoke(); if (K.Vez < K.P.Length) return true; K.Fim = 0.001f; _nomeEst.text = K.C.nome; _nomeEst.style.color = H("#ffe07a"); Ve(_dicaEst, false); var m = Vector2.zero; foreach (var v in K.P) m += v; AoDesenhar?.Invoke(K.N, m / K.P.Length); return true;
        }
        public void PassoDasEstrelas(float dt, float giro, bool arrastou, bool luta)
        {
            if (_noLago) LugarDoVoltar(); var K = _cst; if (K == null) return; K.T += dt; if (K.Fim > 0) { K.Fim += dt; if (K.Fim > 2.2f) { ApagaEstrelas(); return; } } else if (luta || _noLago || K.T > K.Dura) { K.Some += dt; if (K.Some > 0.9f) { ApagaEstrelas(); AoSumirEstrelas?.Invoke(); return; } }
            float fim = K.Fim > 0 ? Mathf.Clamp01(1 - Mathf.Max(0, K.Fim - 1.2f)) : K.Some > 0 ? 1 - K.Some / 0.9f : K.T > K.Dura - 5 ? 0.55f : 1; K.Op += (Mathf.Min(1, K.T / 0.8f) * fim - K.Op) * Mathf.Min(1, dt * 8); if (arrastou) K.Solta = true; if (!K.Solta) K.Giro = giro;
            float g = K.Giro + Mathf.Sin(K.T * 0.32f) * 0.12f, y = Mathf.Sin(K.T * 0.9f) * 0.4f, x0 = 1e9f, x1 = -1e9f, y0 = 1e9f; for (int i = 0; i < K.P.Length; i++) { var s = LugarDaEstrela(K, i, g, y); K.P[i] = new Vector2(s.x, s.z > 0 ? s.y : -9999); if (K.Ruim[i] > 0) { K.Ruim[i] -= dt; K.P[i].y += Mathf.Sin(K.Ruim[i] * 50) * 6; } K.Acesa[i] = Mathf.Max(0, K.Acesa[i] - dt * 3); x0 = Mathf.Min(x0, s.x); x1 = Mathf.Max(x1, s.x); y0 = Mathf.Min(y0, s.y); }
            for (int i = 0; i < K.Cresce.Length; i++) if (i < K.Vez - 1 || (K.Fim > 0 && K.C.fecha)) K.Cresce[i] = Mathf.Min(1, K.Cresce[i] + dt / 0.35f); var n = _nomeEst.parent; n.style.left = Mathf.Clamp((x0 + x1) / 2, 158, Mathf.Max(159, LivreL - 158)) - 150; n.style.top = Mathf.Max(_empe ? 128 : 78, y0 - (_e.E.constelacoesFeitas == 0 ? 96 : 76)); n.style.opacity = K.Op; PoeEstrelas(K); _ceuEst.MarkDirtyRepaint();
        }
        // cada estrela é um desenho pronto: apagada, a da vez (pulando, com um anel chamando) e a já tocada, com brilho atrás
        void PoeEstrelas(Ceu3 K)
        {
            for (int i = 0; i < K.P.Length; i++)
            {
                while (_estrelas.Count <= i) { var n = Ignora(new VisualElement()); n.style.position = Position.Absolute; n.style.width = n.style.height = 60; n.style.left = n.style.top = -30; _ceuEst.Insert(0, n); _estrelas.Add(n); }
                var e = _estrelas[i]; bool feita = i < K.Vez, vez = i == K.Vez, ruim = K.Ruim[i] > 0; Troca(e, ruim ? "b_est_ruim" : feita ? "b_est_ouro" : vez ? "b_est_vez" : "b_est_fria"); float fim = K.Fim > 0 ? Mathf.Clamp01((K.Fim - i * 0.05f) / 0.45f) : 0, t = feita ? 46 * (1 + K.Acesa[i] * 0.55f + Mathf.Sin(fim * Mathf.PI) * 0.5f) : vez ? 52 + Mathf.Sin(K.T * 6) * 5 : 34 + Mathf.Sin(K.T * 2.6f + K.Fase[i]) * 2.5f, g = feita ? K.Acesa[i] * 72 + fim * 72 : vez ? Mathf.Sin(K.T * 3) * 8 : Mathf.Sin(K.T * 0.9f + K.Fase[i]) * 7;
                Ve(e, K.P[i].y > -999); e.style.translate = new Translate(K.P[i].x, K.P[i].y); e.style.scale = new Scale(new Vector3(t / 60, t / 60, 1)); Gira(e, g); e.style.opacity = K.Op;
            }
            for (int i = K.P.Length; i < _estrelas.Count; i++) Ve(_estrelas[i], false);
        }
        readonly List<VisualElement> _estrelas = new List<VisualElement>();
        static void Disco(Painter2D p, Vector2 m, float r, Color c) { p.fillColor = c; p.BeginPath(); p.Arc(m, r, Angle.Degrees(0), Angle.Degrees(360)); p.Fill(); }
        void PintaEstrelas(MeshGenerationContext c)
        {
            var K = _cst; if (K == null) return; var p = c.painter2D; int q = K.P.Length; p.lineCap = LineCap.Round;
            // o caminho que falta, em pontinhos apagados
            for (int i = Mathf.Max(0, K.Vez - 1); i < q; i++) { if (K.Fim > 0 || (i == q - 1 && !K.C.fecha)) break; var a = K.P[i]; var b = K.P[(i + 1) % q]; if (a.y < -999 || b.y < -999) continue; float d = Vector2.Distance(a, b); for (float x = 30; x < d - 28; x += 13) Disco(p, Vector2.Lerp(a, b, x / d), 2.2f, new Color(0.78f, 0.86f, 1, (i == K.Vez - 1 ? 0.35f + 0.45f * Mathf.Max(0, Mathf.Sin(x * 0.09f - K.T * 7)) : 0.3f) * K.Op)); }
            // o traço já feito: contorno, dourado e miolo claro, com uma faísca que corre por ele
            for (int v = 0; v < 3; v++) for (int i = 0; i < q; i++) { float k = K.Cresce[i]; if (k <= 0 || (i == q - 1 && !K.C.fecha)) continue; var a = K.P[i]; var b = Vector2.Lerp(a, K.P[(i + 1) % q], k); if (a.y < -999 || b.y < -999) continue; p.strokeColor = v == 0 ? new Color(0.02f, 0.024f, 0.047f, 0.9f * K.Op) : v == 1 ? new Color(1, 0.75f, 0.2f, K.Op) : new Color(1, 0.97f, 0.8f, K.Op); p.lineWidth = v == 0 ? 11 : v == 1 ? 6.5f : 2.4f; p.BeginPath(); p.MoveTo(a); p.LineTo(b); p.Stroke(); if (v == 2) { var m = Vector2.Lerp(a, b, Mathf.Repeat(K.T * 0.6f + i * 0.37f, 1)); var o = new Color(1, 1, 1, K.Op); Ponta(p, m, 7, o, false); } }
            for (int i = 0; i < q; i++)
            {
                var m = K.P[i]; if (m.y < -999) continue; bool vez = i == K.Vez, feita = i < K.Vez; Color h = feita ? H("#ffd36a") : vez ? H("#ffb84a") : H("#9db8ff"); float r = feita ? 30 : vez ? 34 : 22; h.a = 0.16f * K.Op; Disco(p, m, r, h); h.a = 0.2f * K.Op; Disco(p, m, r * 0.76f, h);
                if (vez) { float k = Mathf.Repeat(K.T * 0.9f, 1); p.strokeColor = new Color(1, 0.88f, 0.48f, (1 - k) * K.Op); p.lineWidth = 4 * (1 - k) + 1; p.BeginPath(); p.Arc(m, 26 + 24 * k, Angle.Degrees(0), Angle.Degrees(360)); p.Stroke(); }
                float x = K.Fim > 0 ? Mathf.Clamp01((K.Fim - i * 0.05f) / 0.6f) : feita ? 1 - K.Acesa[i] : 1; if (x > 0 && x < 1) for (int j = 0; j < 6; j++) { float a = j * Mathf.PI / 3 + i; Ponta(p, m + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * (18 + 34 * x), 9 * (1 - x) + 2, new Color(1, 0.94f, 0.66f, K.Op), true); }
            }
        }
    }
}
