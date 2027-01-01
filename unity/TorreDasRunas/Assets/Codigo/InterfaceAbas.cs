using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    [Serializable] public class FotoDaAba { public string nome; public int grupo; public float x, y, w, h; }
    [Serializable] public class IconeDeMelhoria { public string id, icone, dois, selo; }
    [Serializable] public class ArteDasAbas { public FotoDaAba[] fotos; public IconeDeMelhoria[] melhorias; }

    // As Salas da Torre: a cena em 3D no alto de cada aba, os cartões de opção e as telas de dentro
    public partial class Interface
    {
        class Tela { public string Nome, Foto; public Color Cor; public Tela(string n, string f, string c) { Nome = n; Foto = f; Cor = H(c); } }
        static readonly string[] AbaGesto = { "fam", "upg", "war", "rel", "awk", "pet", "tre", "ati", "cos" };
        static readonly string[] SalaId = { "fam", "upg", "war", "rel", "awk", "pet", "tre", "lib", "cos" };
        static readonly Color[] SalaCor = { H("#2b6f9e"), H("#5b44a8"), H("#9a3442"), H("#9a6a24"), H("#6b4fc0"), H("#b0662a"), H("#2f8060"), H("#3a7f86"), H("#a03a6a") };
        static readonly Dictionary<string, Tela> Telas = new Dictionary<string, Tela>
        {
            { "list", new Tela("Poderes Arcanos", "b_opc_list", "#5b44a8") }, { "forja", new Tela("Forja do Cajado", "b_opc_forja", "#8a4222") }, { "fus", new Tela("Fusão de Runas", "b_opc_fus", "#7a3fae") }, { "castelo", new Tela("Expansão do Castelo", "b_opc_castelo", "#4a8a3c") }, { "path", new Tela("Caminho do Arquimago", "b_opc_path", "#6a4a9a") },
            { "spells", new Tela("Feitiços", "b_opc_spells", "#a8472a") }, { "arm", new Tela("Melhorias da Torre", "b_opc_arm", "#2c7480") }, { "pact", new Tela("Dificuldade da Horda", "b_opc_pact", "#7d2f66") },
            { "hist", new Tela("História da Torre", "b_opc_hist", "#7a3a24") }, { "relic", new Tela("Relíquias", "b_opc_relic", "#8a3560") }, { "achs", new Tela("Conquistas", "b_opc_achs", "#a07c20") }, { "atlas", new Tela("Constelações", "b_opc_atlas", "#3346a8") }, { "fish", new Tela("Diário de Pesca", "b_opc_fish", "#238299") },
            { "arvore", new Tela("Árvore Rúnica", "b_opc_arvore", "#2b4fa0") }, { "des", new Tela("Desafios do Despertar", "b_opc_des", "#9a3a78") }, { "ceu", new Tela("Céu do Arquimago", "b_opc_ceu", "#3346a8") },
            { "pexp", new Tela("Expedições", "b_opc_pexp", "#3f8a4a") }, { "evo", new Tela("Evoluções da raposa", "b_opc_evo", "#b0662a") },
            { "cps", new Tela("Combo do Cajado", "b_opc_combo", "#a8503a") }, { "mem", new Tela("Runas de Memória", "b_opc_mem", "#4350b8") }, { "selo", new Tela("Desenhar o Selo", "b_opc_selo", "#7a3a94") }, { "esf", new Tela("Esferas de Mana", "b_cv_tre_esf", "#2377a8") }, { "equ", new Tela("Equilíbrio do Cajado", "b_opc_equ", "#2f8a5a") }, { "alqr", new Tela("Alquimia Rápida", "b_opc_alqr", "#a03a78") }, { "esp", new Tela("Duelo de Espelho", "b_opc_esp", "#4d549c") }, { "up", new Tela("Melhorias dos Treinos", "b_opc_up", "#9a5a34") },
            { "daily", new Tela("Tarefas do Dia", "b_opc_daily", "#a8842a") }, { "contr", new Tela("Contrato do Conselho", "b_opc_contr", "#93343a") }, { "gar", new Tela("Jardim e Poço", "b_opc_gar", "#5a8a2a") }, { "lib", new Tela("Biblioteca Arcana", "b_opc_lib", "#8a5628") }, { "alq", new Tela("Caldeirão de Elixires", "b_opc_alq", "#4f8038") }, { "reino", new Tela("Reino Vivo", "b_opc_reino", "#4f8f3a") }, { "fest", new Tela("Festas do Ano", "b_opc_fest", "#8f3a8a") },
            { "mage", new Tela("Mantos do Arquimago", "b_opc_mage", "#4a48b8") }, { "ppet", new Tela("Pelagens da Raposa", "b_opc_ppet", "#a8622a") }, { "hat", new Tela("Acessórios da Raposa", "b_opc_hat", "#a8343f") },
        };
        /// <summary>A tela aberta dentro da aba ("" = a entrada, com os cartões de opção).</summary>
        string _dentro = ""; VisualElement _cab, _cena, _placaResumo; Vector2 _cenaT; string _cenaDe = ""; ArteDasAbas _arte; readonly Dictionary<string, IconeDeMelhoria> _iconeMel = new Dictionary<string, IconeDeMelhoria>();
        static Color Mistura(Color s, string escuro, float k) { var c = Color.Lerp(H(escuro), s, k); c.a = 1; return c; }
        // as cores da tela aberta: painel, cartões e o que fica escuro
        static Color _corSala = SalaCor[0]; static Color Cartao { get { return Mistura(_corSala, "#0a0c1a", 0.68f); } } static Color Escura { get { return Mistura(_corSala, "#070812", 0.26f); } } static Color FundoDaAba { get { return Mistura(_corSala, "#090b18", 0.40f); } }
        bool Na(int aba, string d) { return _aba == aba && _dentro == d; }

        void LeArte()
        {
            _arte = JsonUtility.FromJson<ArteDasAbas>(Resources.Load<TextAsset>("abas").text); foreach (var m in _arte.melhorias) _iconeMel[m.id] = m;
        }

        // ---------- a barra das abas ----------
        void Abas()
        {
            _abas.Clear(); _abas.style.backgroundColor = H("#0c0e1a"); _abas.style.paddingTop = 5; _abas.style.paddingLeft = _abas.style.paddingRight = 3;
            for (int i = 0; i < AbaNome.Length; i++)
            {
                int k = i; bool on = i == _aba; var a = new VisualElement(); a.style.flexDirection = FlexDirection.Row; a.style.alignItems = Align.Center; a.style.justifyContent = Justify.Center; a.style.borderTopLeftRadius = a.style.borderTopRightRadius = 11; a.style.minWidth = 0; if (on) { a.style.flexShrink = 0; a.style.paddingLeft = 5; a.style.paddingRight = 9; a.style.backgroundColor = _corSala; } else { a.style.flexGrow = 1; a.style.flexShrink = 1; a.style.flexBasis = 0; }
                float ti = on ? 32 : 28; var gi = ComGesto(Icone(AbaIcone[i], ti, 0), ti, ti, AbaGesto[i]); a.Add(gi.Q); if (on) { var n = Titulo(AbaNome[i], 16, CremeClaro); n.style.marginLeft = 4; n.style.whiteSpace = WhiteSpace.NoWrap; a.Add(n); }
                if (i == 1) _pontoMel = Ponto(a); if (i == 3) _pontoRel = Ponto(a); if (i == 5) _pontoPet = Ponto(a); if (i == 7) _pontoAti = Ponto(a); if (i == 8) _pontoCos = Ponto(a); Clica(a, () => { _abaTocada = k; Aba(k); }, 0, () => { bool nova = k != _abaTocada; _abaTocada = -1; return nova ? Mexe(gi) : gi; }); _abas.Add(a);
            }
        }

        // ---------- o alto: a sala em 3D, o nome e a etiqueta ----------
        void Cabecalho()
        {
            _corSala = _dentro == "" ? SalaCor[_aba] : Telas[_dentro].Cor; _livro.style.backgroundColor = FundoDaAba; Abas(); _cab.Clear(); _cab.style.backgroundColor = SalaCor[_aba]; _cena = Ignora(new VisualElement()); _cena.style.position = Position.Absolute; _cena.style.right = 0; _cena.style.bottom = 0; _cab.Add(_cena); _cenaDe = ""; _cenaT = Vector2.zero;
            if (_dentro == "") { var t = Grosso(_aba == 7 ? "Atividades" : AbaNome[_aba], 26); t.style.position = Position.Absolute; t.style.left = 12; t.style.top = 12; _cab.Add(t); }
            else
            {
                var l = Linha(_cab); l.style.paddingLeft = 10; l.style.paddingTop = 9; l.style.paddingRight = 10; var v = Meio(Caixa(new VisualElement(), H("#1a2040"), 19)); v.style.width = v.style.height = 38; v.style.flexShrink = 0; var gv = ComGesto(Volta(), 38, 38, "volta"); gv.Q.style.alignItems = Align.Center; gv.Q.style.justifyContent = Justify.Center; v.Add(gv.Q); Clica(v, () => Entra(""), 0, () => Mexe(gv)); l.Add(v);
                var p = Folga(new VisualElement(), 12, 6); p.style.backgroundColor = new Color(0.02f, 0.024f, 0.047f, 0.88f); Raio(p, 12); p.style.marginLeft = 8; p.style.flexShrink = 1; p.Add(Titulo(Telas[_dentro].Nome, 19, CremeClaro)); l.Add(p);
            }
            _placaResumo = Ignora(Folga(Solto(_cab, 8, Livre, Livre, 7), 10, 3)); _placaResumo.style.backgroundColor = new Color(0.02f, 0.024f, 0.047f, 0.88f); Raio(_placaResumo, 9); _placaResumo.style.maxWidth = Length.Percent(94); _placaResumo.Add(_resumo); Cena();
        }
        // ponta de um raio do sol atrás do ícone, sem passar da beira de cima do cartão
        static Vector2 Raio(float a, float l, float teto) { float s = Mathf.Sin(a); if (s < 0) l = Mathf.Min(l, teto / -s); return new Vector2(Mathf.Cos(a), s) * l; }
        VisualElement Volta() { var s = Ignora(new VisualElement()); s.style.width = 20; s.style.height = 22; s.generateVisualContent += m => { var p = m.painter2D; p.strokeColor = CremeClaro; p.lineWidth = 4.5f; p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round; p.BeginPath(); p.MoveTo(new Vector2(13, 3)); p.LineTo(new Vector2(5, 11)); p.LineTo(new Vector2(13, 19)); p.Stroke(); }; return s; }
        // letra com linha preta grossa: cópias escuras em volta, para a letra não perder corpo
        VisualElement Grosso(string s, float t)
        {
            var g = Ignora(new VisualElement()); float r = t * 0.115f; for (int i = 0; i < 12; i++) { var l = Ignora(Titulo(s, t, Tinta)); float a = i * Mathf.PI / 6; l.style.position = Position.Absolute; l.style.whiteSpace = WhiteSpace.NoWrap; l.style.left = Mathf.Cos(a) * r; l.style.top = Mathf.Sin(a) * r + (i % 2) * 0.6f; g.Add(l); }
            var c = Ignora(Titulo(s, t, CremeClaro)); c.style.whiteSpace = WhiteSpace.NoWrap; g.Add(c); return g;
        }
        // a cena enche o alto da aba, encostada à direita e embaixo; quem mora nela aparece por cima
        void Cena()
        {
            if (_cena == null) return; float w = _larguraAba, h = _altoCab; _cab.style.height = h; string s = SalaId[_aba] + AssinaDaCena(); if (s == _cenaDe && _cenaT.x == w && _cenaT.y == h) return; _cenaDe = s; _cenaT = new Vector2(w, h); _petToca = null; float k = Mathf.Max(w / 414, h / 130); _cena.style.width = 414 * k; _cena.style.height = 130 * k; _cena.Clear(); _cena.Add(NaCena("b_sala_" + SalaId[_aba], 0, 0, 414, 130, k));
            if (_aba == 0) foreach (var f in _naGaleria) _cena.Add(NaCena(f.nome, f.x, f.y, f.w, f.h, k));
            else if (_aba == 5 && !(_e.EmViagem && !_e.Voltou(Relogio()))) { var f = FotoDaToca("b_toca_" + _e.Estagio + "_" + _e.Veste(1).id); if (f != null) { _petToca = NaCena(f.nome, f.x, f.y, f.w, f.h, k); Pivo(_petToca, f.w * k / 2, f.h * k); _cena.Add(_petToca); } f = _e.Estagio > 0 ? FotoDaToca("b_tocac_" + _e.Estagio + "_" + _e.Veste(2).id) : null; if (f != null) _cena.Add(NaCena(f.nome, f.x, f.y, f.w, f.h, k)); }
            else if (_aba == 8 && _dentro == "") { _cena.Add(NaCena(Foto(_e.Veste(0)), 196, 36, 70, 79, k)); _cena.Add(NaCena(Foto(_e.Veste(1)), 248, 68, 48, 48, k)); }
        }
        VisualElement NaCena(string nome, float x, float y, float w, float h, float k) { var i = Imagem(nome, w * k, h * k); i.style.position = Position.Absolute; i.style.left = x * k; i.style.top = y * k; return i; }
        FotoDaAba FotoDaToca(string nome) { return Array.Find(_arte.fotos, f => f.nome == nome); }
        readonly List<FotoDaAba> _naGaleria = new List<FotoDaAba>();
        string AssinaDaCena()
        {
            if (_aba == 8) return _dentro == "" ? "/" + _e.Veste(0).id + _e.Veste(1).id : ""; if (_aba == 5) return "/" + _e.Estagio + _e.Veste(1).id + _e.Veste(2).id + (_e.EmViagem && !_e.Voltou(Relogio())); if (_aba != 0) return "";
            // na varanda aparece, em cada lugar, o último familiar que a pessoa já tem
            _naGaleria.Clear(); string s = "/"; for (int g = 0; g < 5; g++) { FotoDaAba m = null; foreach (var f in _arte.fotos) { if (f.grupo != g || f.nome.EndsWith("_f", StringComparison.Ordinal)) continue; string id = f.nome.Substring(6); int i = _e.Indice(id); if (i >= 0 && _e.E.familiares[i] > 0) m = _e.Tem("look_" + id) ? Array.Find(_arte.fotos, q => q.nome == f.nome + "_f") ?? f : f; } if (m != null) { _naGaleria.Add(m); s += m.nome; } } return s;
        }

        // ---------- entrar e sair das telas ----------
        void Entra(string d) { if (d == "arvore") { AbreArvore(); return; } _dentro = d; _pedra = -1; _assina = ""; if (_aba == 8) _guarda = d == "ppet" ? 1 : d == "hat" ? 2 : 0; _lista.scrollOffset = Vector2.zero; Cabecalho(); Quantias(); Atualiza(); Desliza(d == ""); }
        string AssinaDaAba()
        {
            string s = _aba + _dentro + "/"; switch (_aba)
            {
                case 0: for (int i = 0; i < _e.D.familiares.Length; i++) s += !_e.Aberto(i) ? "0" : _e.Cabe(i) ? "1" : "2"; return s;
                case 1: if (_dentro == "list") foreach (var m in Abertas()) s += m.id + ","; return s + AssinaDaSala() + "|" + _e.E.melhorias.Count + _e.E.caminho + _e.CaminhoAparece + _e.CaminhoAberto;
                case 2: return s + AssinaDaBatalha(); case 3: return s + AssinaDaColecao(); case 4: return s + AssinaDoDespertar(); case 5: return s + AssinaDaRaposa(); case 6: return s + AssinaDosTreinos();
                case 7: return s + (_dentro == "reino" ? AssinaDoReino() : _dentro == "fest" ? AssinaDasFestas() : AssinaDasAtividades()); default: return s + AssinaDasRoupas();
            }
        }
        void MontaAba()
        {
            switch (_aba)
            {
                case 0: MontaFamiliares(); return;
                case 1: if (_dentro == "list") MontaMelhorias(); else if (_dentro == "castelo") MontaCastelo(); else if (_dentro == "forja") MontaCajado(); else if (_dentro == "fus") MontaFusao(); else if (_dentro == "path") MontaCaminho(); else EntradaDasMelhorias(); return;
                case 2: if (_dentro == "spells") MontaFeiticos(); else if (_dentro == "arm") MontaArsenal(); else if (_dentro == "pact") MontaDificuldade(); else MontaBatalha(); return;
                case 3: if (_dentro == "relic") MontaColecao(); else if (_dentro == "achs") MontaConquistas(); else if (_dentro == "atlas") MontaAtlas(); else if (_dentro == "fish") MontaDiario(); else if (_dentro == "hist") MontaHistoria(); else { Opcoes(2, 74, "relic", "achs", "atlas", "fish"); Opcao(Grade(), "hist", 84, 100); } return;
                case 4: if (_dentro == "des") Desafios(); else if (_dentro == "ceu") Ceu(); else MontaDespertar(); return;
                case 5: if (_dentro == "pexp") MontaExpedicoes(); else if (_dentro == "evo") MontaEvolucoes(); else MontaRaposa(); return;
                case 6: if (_dentro == "cps") MontaTelaDoCombo(); else if (_dentro == "up") MontaMelhoriasDeTreino(); else if (_dentro != "") CartaoDoTreino(Array.Find(_e.D.treinos, t => t.id == _dentro)); else MontaTreinos(); return;
                case 7:
                    switch (_dentro) { case "daily": MontaTarefas(); break; case "contr": MontaContrato(); break; case "gar": MontaJardimEPoco(); break; case "lib": MontaBiblioteca(); break; case "alq": MontaCaldeirao(); break; case "reino": MontaReino(); break; case "fest": MontaFestas(); break; default: Opcoes(3, 62, "daily", "contr", "gar", "lib", "alq", "reino", "fest"); break; } return;
                default: if (_dentro != "") MontaRoupas(); else EntradaDosCosmeticos(); return;
            }
        }

        // ---------- cartões de opção ----------
        void Opcoes(int colunas, float foto, params string[] ids) { var g = Grade(); if (colunas > 2) g.style.justifyContent = Justify.FlexStart; for (int i = 0; i < ids.Length; i++) { var c = Opcao(g, ids[i], foto, colunas > 2 ? 31.8f : 48.6f); if (colunas > 2 && i % colunas < colunas - 1) c.style.marginRight = Length.Percent(2.3f); } }
        VisualElement Opcao(VisualElement pai, string id, float foto, float largura, string outra = null)
        {
            var t = Telas[id]; bool pequeno = largura < 40; var c = Caixa(new VisualElement(), t.Cor, 14); c.style.borderBottomWidth = 5; c.style.width = Length.Percent(largura); c.style.marginBottom = 7; c.style.paddingTop = 6; c.style.paddingBottom = 6; c.style.paddingLeft = c.style.paddingRight = 5; c.style.alignItems = Align.Center; c.style.flexShrink = 0; pai.Add(c);
            var ft = outra != null ? Imagem(outra, foto * 0.89f, foto) : Icone(t.Foto, foto, 0); var ge = ComGesto(ft, outra != null ? foto * 0.89f : foto, foto, id); ge.Q.generateVisualContent += m => { Vector2 o = new Vector2(ge.L / 2, foto * 0.5f); var pt = m.painter2D; Color luz = Color.Lerp(t.Cor, Color.white, 0.18f); pt.fillColor = luz; float R = foto * 0.74f, teto = foto * 0.5f + 5; for (int i = 0; i < 12; i++) { float b = i * Mathf.PI / 6, l = i % 2 == 0 ? R : R * 0.84f; pt.BeginPath(); pt.MoveTo(o); pt.LineTo(o + Raio(b, l, teto)); pt.LineTo(o + Raio(b + 0.3f, l, teto)); pt.ClosePath(); pt.Fill(); } Disco(pt, o, foto * 0.5f, Color.Lerp(t.Cor, Color.white, 0.28f)); }; c.Add(ge.Q); var n = Centro(Titulo(t.Nome, pequeno ? 15 : 17, CremeClaro)); n.style.marginTop = 3; c.Add(n); var s = Centro(Texto("", 13, Creme)); s.style.marginTop = 1; c.Add(s); var a = Ponto(c); a.style.top = 7; a.style.right = 7; _vivos.Add(() => { s.text = Conta(id); Ve(a, Avisa(id)); }); Clica(c, () => Entra(id), 0, () => Mexe(ge)); Relevo(c, 11);
            c.RegisterCallback<PointerEnterEvent>(e => c.style.backgroundColor = Color.Lerp(t.Cor, Color.white, 0.12f)); c.RegisterCallback<PointerLeaveEvent>(e => c.style.backgroundColor = t.Cor); return c;
        }
        void EntradaDasMelhorias() { if (_e.CaminhoAparece) Opcoes(3, 62, "list", "forja", "fus", "castelo", "path"); else Opcoes(2, 74, "list", "forja", "fus", "castelo"); }
        void EntradaDosCosmeticos() { var g = Grade(); Opcao(g, "mage", 112, 100, Foto(_e.Veste(0))); Opcao(g, "ppet", 80, 48.6f); Opcao(g, "hat", 80, 48.6f); }

        /// <summary>A bolinha dourada: tem algo esperando nesta tela.</summary>
        bool Avisa(string id)
        {
            switch (id)
            {
                case "fus": return _pedraNova; case "relic": return _e.E.reliquiaNova; case "hist": return _e.PorLer > 0; case "arvore": return _e.ParaAprender > 0; case "ceu": return _e.PodeAcender; case "pexp": return _e.Voltou(Relogio()); case "daily": return _e.TarefaPronta;
                case "contr": return _e.ContratoOferta != null; case "gar": return _e.JardimAberto && _e.Prontas > 0; case "reino": return _e.ReinoAvisa; default: return false;
            }
        }
        /// <summary>A linha pequena do cartão, que também vai na etiqueta do alto da tela.</summary>
        string Conta(string id)
        {
            switch (id)
            {
                case "list": { int n = 0; foreach (var m in _e.D.melhorias) if (Falta(m) && _e.Liberada(m) && _e.E.mana >= _e.Custo(m)) n++; return n > 0 ? "Dá para comprar " + n : Quantas(_e.E.melhorias.Count, "feita", "feitas"); }
                case "forja": return _e.D.forja[0].nomes[_e.Forja(0)]; case "fus": return "+" + Pct1(_e.SomaDaMesa) + " de produção"; case "castelo": return _e.Expansao(_e.Castelo).nome;
                case "path": { if (_e.E.caminho == "") return _e.CaminhoAberto ? "Escolha um caminho" : "Abre no Círculo 10"; var c = Array.Find(_e.D.caminhos, x => x.id == _e.E.caminho); return c.nome; }
                case "spells": { int n = 0; foreach (int l in _e.E.feiticos) if (l > 0) n++; return n + " de " + _e.D.feiticos.Length + " aprendidos"; } case "arm": { int n = 0; foreach (int l in _e.E.arsenal) n += l; return Quantas(n, "nível", "níveis"); }
                case "pact": return _e.PactoSaque > 1 ? "Recompensa ×" + Numeros.Fmt2(_e.PactoSaque) : "Normal"; case "hist": return _e.PorLer > 0 ? Quantas(_e.PorLer, "página nova", "páginas novas") : _e.PaginasAchadas + " de " + _e.Paginas.Count + " páginas"; case "relic": return _e.ReliquiasAchadas + " de " + _e.D.reliquias.Length + " encontradas"; case "achs": return _e.Conquistas + " de " + _e.AsConquistas.Length + (_dentro == id ? ": +" + Pct1(_e.PorConquista * _e.E.conquistas.Count) + " de produção" : "");
                case "atlas": return _e.ConstelacoesAchadas + " de " + _e.D.constelacoes.Length + " descobertas"; case "fish": { int n = 0; foreach (int q in _e.E.peixes) if (q > 0) n++; return n + " de " + _e.D.peixes.Length + " espécies"; }
                case "arvore": { int n = _e.ParaAprender; return n > 0 ? Quantas(n, "nó liberado", "nós liberados") : Runas(_e.RunasLivres); } case "des": return _e.DesafiosAbertos ? _e.E.desafio.vencidos.Count + " de " + _e.D.desafios.Length + " vencidos" : "Abrem no " + Economia.DesafiosAbrem + "º Despertar"; case "ceu": return _e.CeuAberto ? Quantas(_e.E.estrelas, "estrela acesa", "estrelas acesas") : "Abre no Marco 10";
                case "pexp": return _e.Estagio == 0 ? "Depois que o ovo chocar" : _e.Voltou(Relogio()) ? "A raposa voltou!" : _e.EmViagem ? "Volta em " + Numeros.Tempo(Math.Max(1, _e.Raposa.viagemFim - Relogio())) : "Pronta para explorar"; case "evo": return _e.Estagio + 1 + " de " + _e.D.raposas.Length + " formas";
                case "cps": return _e.MaxSeguidas + " toques · recorde " + _e.E.maiorRitmo; case "up": return "Treinos mais fáceis";
                case "mem": case "selo": case "esf": case "equ": case "alqr": case "esp": { double f = _e.FaltaDescanso(id); return "Nível " + _e.TreinoDe(id).nivel + " · " + (f > 0 ? "descansa " + Minutos(f) : "Pronto!"); }
                case "daily": { int n = 0; foreach (var t in _e.Tarefas) if (t.pego) n++; return n + " de " + _e.Tarefas.Count + " feitas"; } case "contr": return _e.ContratoAtual != null ? "Em andamento" : _e.ContratoOferta != null ? "Proposta nova!" : "Nenhum agora";
                case "gar": { if (!_e.JardimAberto) return "Abre com o castelo"; if (_e.Prontas > 0) return Quantas(_e.Prontas, "planta pronta", "plantas prontas"); for (int i = 0; i < _e.Canteiros; i++) if (_e.CanteiroDe(i).planta != "") return "Plantas crescendo"; return "Canteiros vazios"; }
                case "lib": return _e.E.biblioteca.lendo != "" ? "Termina em " + Falta(_e.E.biblioteca.fim - _e.Agora) : "Escolha um livro"; case "alq": { int n = 0; foreach (int q in _e.E.caldeirao.prontos) n += q; return _e.E.caldeirao.prepara != "" ? "Preparando" : n > 0 ? Quantas(n, "elixir pronto", "elixires prontos") : "Prepare um elixir"; }
                case "reino": return _e.ReinoAberto ? "Vilarejos e reinos" : "Vilarejos na névoa"; case "fest": { if (_e.FestaAgora >= 0) return _e.D.festas[_e.FestaAgora].nome + " agora!"; int m = 999, q = 0; for (int i = 0; i < _e.D.festas.Length; i++) { int d = _e.ProximaFesta(i, out _, out _); if (d < m) { m = d; q = i; } } return _e.D.festas[q].nome + (m <= 1 ? " amanhã" : " em " + m + " dias"); }
                case "mage": return Roupas(0); case "ppet": return Roupas(1); case "hat": return Roupas(2); default: return "";
            }
        }
        string Roupas(int tipo) { int a = 0, b = 0; foreach (var r in _e.D.cosmeticos) if (r.tipo == tipo) { b++; if (_e.TemRoupa(r)) a++; } return a + " de " + b; }
        static string Quantas(int n, string um, string dois) { return Numeros.Inteiro(n) + " " + (n == 1 ? um : dois); }
        string ResumoDaAba(int total, double mps)
        {
            if (_dentro != "") return Conta(_dentro); switch (_aba)
            {
                case 0: return total + (total == 1 ? " familiar" : " familiares") + " · " + Numeros.Fmt2(mps) + " mana/s"; case 1: return Quantas(_e.E.melhorias.Count, "melhoria feita", "melhorias feitas") + " · toque " + Numeros.Fmt2(_e.ManaPorToque); case 2: return _e.HordasAbertas ? "Horda " + _e.E.horda + " · recorde " + _e.E.recorde : "As hordas ainda não chegaram"; case 3: return "O museu da torre";
                case 4: return "Marco " + _e.Marco + " · " + Runas(_e.E.runas); case 5: return _e.D.raposas[_e.Estagio].nome + " · nível " + _e.NivelRaposa; case 6: return _e.D.treinos.Length + " treinos do mago"; case 7: return "Tarefas do dia: " + Conta("daily"); default: return "Roupas do mago e da raposa";
            }
        }

        // ---------- peças das telas ----------
        /// <summary>Retrato grande no alto da tela: raios de sol, a arte e a etiqueta. Devolve o corpo do cartão.</summary>
        VisualElement Retrato(string foto, float w, float h, Color cor, string etiqueta, float alto = 124)
        {
            var c = Caixa(new VisualElement(), Cartao, 14); c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; c.style.marginBottom = 7; _lista.Add(c); var q = Meio(new VisualElement()); q.style.height = alto; q.style.flexShrink = 0; q.style.overflow = Overflow.Hidden; q.style.backgroundColor = cor; q.style.borderBottomWidth = 2; q.style.borderBottomColor = Tinta; Raios(q, Color.Lerp(cor, Color.white, 0.16f)); q.Add(Imagem(foto, w, h)); if (etiqueta != "") Etiqueta(q, etiqueta); c.Add(q); var p = Folga(new VisualElement(), 10, 7); c.Add(p); return p;
        }
        /// <summary>A moeda dentro de um disco escuro, como nos botões de compra do jogo.</summary>
        VisualElement Disco(string moeda, float t) { var d = Ignora(Meio(new VisualElement())); d.style.width = d.style.height = t; d.style.flexShrink = 0; d.style.backgroundColor = H("#10132a"); Raio(d, t / 2); d.Add(Icone(moeda, t * 0.8f, 0)); return d; }
        static Color CorMoeda(string m) { return m == "i_shard" ? H("#ff8aa8") : m == "i_rune" ? H("#b9a2ff") : H("#5fd9c6"); }
        static Color LetraDe(Color c) { return c == Azul || c == Botao ? CremeClaro : Tinta; }

        // ---------- Poderes Arcanos: ícone em 3D de cada melhoria, com o número romano do nível ----------
        VisualElement IconeDaMelhoria(DadoMelhoria m, float t)
        {
            _iconeMel.TryGetValue(m.id, out var d); Color fundo = d == null ? H("#5a3ab8") : d.dois != "" ? H("#1f8a66") : d.selo == "*" ? H("#b8407e") : d.selo != "" ? H("#2f6fc0") : H("#5a3ab8"); var q = Meio(Caixa(new VisualElement(), fundo, 11)); var raio = Ignora(Solto(q, 0, 0, 0, 0)); raio.style.overflow = Overflow.Hidden; Raio(raio, 8); Raios(raio, Color.Lerp(fundo, Color.white, 0.16f)); q.style.width = q.style.height = t; q.style.borderBottomWidth = 3; q.style.flexShrink = 0; if (d == null) { q.Add(Icone(IconeDe(m), t * 0.84f, 0)); return q; }
            if (d.dois != "") { var a = Icone(d.icone, t * 0.62f, 0); a.style.position = Position.Absolute; a.style.left = -1; a.style.top = 0; var b = Icone(d.dois, t * 0.62f, 0); b.style.position = Position.Absolute; b.style.right = -1; b.style.bottom = 0; q.Add(a); q.Add(b); } else q.Add(Icone(d.icone, t * 0.84f, 0));
            if (d.selo == "*") { var s = Icone("n_starf2c45a", 22, 0); s.style.position = Position.Absolute; s.style.right = -8; s.style.bottom = -8; q.Add(s); }
            else if (d.selo != "") { var s = Ignora(Folga(Solto(q, Livre, Livre, -8, -8), 5, 0)); s.style.backgroundColor = Ouro; Raio(s, 8); s.style.borderLeftWidth = s.style.borderRightWidth = s.style.borderTopWidth = s.style.borderBottomWidth = 2; s.style.borderLeftColor = s.style.borderRightColor = s.style.borderTopColor = s.style.borderBottomColor = Tinta; s.Add(Titulo(d.selo, 12, Tinta)); } return q;
        }
        VisualElement CartaoDaMelhoria(VisualElement g, DadoMelhoria m)
        {
            var c = Folga(Caixa(new VisualElement(), Cartao, 13), 7, 6); c.style.width = Length.Percent(48.9f); c.style.marginBottom = 7; c.style.flexShrink = 0; c.style.justifyContent = Justify.SpaceBetween; g.Add(c); var a = new VisualElement(); c.Add(a); var l = Linha(a); l.Add(IconeDaMelhoria(m, 38)); var n = Titulo(m.nome, 15, Creme); n.style.marginLeft = 10; n.style.flexGrow = n.style.flexShrink = 1; n.style.flexBasis = 0; l.Add(n); var d = Texto(m.desc, 13, Claro); d.style.marginTop = 5; d.style.marginBottom = 5; a.Add(d); return c;
        }
        void MontaMelhorias()
        {
            var abertas = Abertas(); if (abertas.Count == 0) { var v = Texto("Nenhuma melhoria pronta agora. Veja abaixo o que abre as próximas.", 14, Creme); v.style.marginBottom = 9; _lista.Add(v); } var g = Grade();
            for (int i = 0; i < abertas.Count && i < 40; i++) { var m = abertas[i]; var c = CartaoDaMelhoria(g, m); Compra(c, "i_mana", () => { string p = Numeros.Fmt(_e.Custo(m)); return p; }, () => _e.E.mana >= _e.Custo(m), () => AoComprarMelhoria?.Invoke(m)); }
            int q = 0; foreach (var m in _e.D.melhorias) { if (!Falta(m) || _e.Liberada(m)) continue; if (q == 0) { var t = Titulo("Próximas", 18, Ouro); t.style.marginTop = 6; t.style.marginBottom = 8; _lista.Add(t); g = Grade(); } if (q++ >= 6) break; var c = CartaoDaMelhoria(g, m); c.style.backgroundColor = Escura; c.Add(Texto(m.req, 13, Ouro)); }
        }
    }
}
