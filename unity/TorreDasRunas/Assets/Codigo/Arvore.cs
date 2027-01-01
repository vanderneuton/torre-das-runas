using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class Fx { public string t, m; public double v; } // m: "" soma v por nível ao multiplicador, "x" multiplica uma vez, "a" soma direto
    [Serializable] public class DadoNo { public string id, nome, texto, cor, icone, ramo, caminho, escolha, espera; public string[] req; public int max, anel; public double custo, cresce; public bool grande, pacote; public Fx[] fx; }
    [Serializable] public class DadoMarco { public double runas, vale; public string tipo, texto; }
    [Serializable] public class DadoRamo { public string id, nome, raiz, cor, premio; public Fx[] fx; }
    [Serializable] public class LugarDoNo { public string id; public float x, y; }
    [Serializable] public class Setor { public string ramo; public float a0, a1; }
    [Serializable] public class Desenho { public string caminho; public LugarDoNo[] lugares; public Setor[] setores; }
    [Serializable] public class DadoPacto { public string id, nome, texto, icone, cor; public double custo, cresce; public int max; }
    [Serializable] public class DadoReliquia { public string id, nome, cor, tipo, texto; public double cada, teto; }
    [Serializable] public class DadoRaridade { public string nome, cor; public int niveis; }
    [Serializable] public class DadoBencao { public string nome, texto, tipo; public double vale; }
    [Serializable] public class Ganho { public string icone, texto; }
    [Serializable] public class DadoCaminho { public string id, nome, texto, cor, botao; public Ganho[] ganha; }
    [Serializable] public class Par { public string id; public int n; }

    /// <summary>Árvore Rúnica, marcos, caminho do Arquimago, relíquias, bestiário e dificuldade da horda. Mesmas contas do jogo original.</summary>
    public partial class Economia
    {
        /// <summary>Quem liga: o Jogo, a cada quadro.</summary>
        public bool Noite; public int DiaDaSemana = 3;
        readonly Dictionary<string, int> _no = new Dictionary<string, int>(), _lv = new Dictionary<string, int>(); readonly Dictionary<string, double> _fxM = new Dictionary<string, double>(), _fxA = new Dictionary<string, double>(), _rel = new Dictionary<string, double>(); readonly Dictionary<string, int> _anelCheio = new Dictionary<string, int>();
        double _arvProd = 1, _arvToque = 1, _arvDano = 1, _arvEscudo = 1, _arvSaque = 1;

        // ---------- nós ----------
        public DadoNo No(string id) { return D.nos[_no[id]]; }
        public int Nivel(string id) { return _lv.TryGetValue(id, out int n) ? n : 0; }
        /// <summary>O nível que está valendo: nó de outro caminho ou escolha desligada vale zero.</summary>
        public int Vale(string id) { var e = No(id); if (e.caminho != "" && E.caminho != e.caminho) return 0; if (e.escolha != "" && Escolhido(e.escolha) != id) return 0; return Nivel(id); }
        public double FxM(string t) { return _fxM.TryGetValue(t, out double v) ? v : 1; }
        public double FxA(string t) { return _fxA.TryGetValue(t, out double v) ? v : 0; }
        double M(string id, double cada) { return 1 + cada * Nivel(id); }
        double X(string id, double vezes) { return Nivel(id) > 0 ? vezes : 1; }
        public int Marco { get { return Math.Max(1, Math.Min(D.marcos.Length - 1, E.marco)); } }
        public double PremioDosMarcos(string tipo) { double m = 1; for (int i = 2; i <= Marco; i++) if (D.marcos[i].tipo == tipo) m *= D.marcos[i].vale; return m; }
        public bool MarcoPronto { get { return Marco < D.marcos.Length - 1 && E.runas + RunasAoDespertar >= D.marcos[Marco + 1].runas; } }
        /// <summary>Quantos anéis seguidos do ramo estão completos (nós de escolha não contam).</summary>
        public int AneisDoRamo(string ramo) { return _anelCheio.TryGetValue(ramo, out int n) ? n : 0; }

        void RecalculaArvore()
        {
            if (_no.Count == 0) for (int i = 0; i < D.nos.Length; i++) _no[D.nos[i].id] = i;
            _lv.Clear(); foreach (var p in E.nos) if (_no.ContainsKey(p.id)) _lv[p.id] = p.n; _fxM.Clear(); _fxA.Clear(); _anelCheio.Clear(); _rel.Clear();
            for (int i = 0; i < D.reliquias.Length; i++) { var r = D.reliquias[i]; double v = r.cada * NivelUtil(E.reliquias[i]); _rel.TryGetValue(r.tipo, out double t); _rel[r.tipo] = t + v; }
            foreach (var e in D.nos)
            {
                if (e.fx == null || e.fx.Length == 0) continue; int l = Vale(e.id); if (l == 0) continue;
                foreach (var f in e.fx) if (f.m == "a") _fxA[f.t] = FxA(f.t) + f.v * l; else _fxM[f.t] = FxM(f.t) * (f.m == "x" ? f.v : 1 + f.v * l);
            }
            foreach (var b in D.ramos) { int n = ContaAneis(b); _anelCheio[b.id] = n; if (n > 0) foreach (var f in b.fx) _fxM[f.t] = FxM(f.t) * (1 + f.v * n); }
            int mk = Marco;
            _arvProd = M("raiz", 0.1) * M("lacos", 0.15) * X("coroa", 2) * X("eterna", 2) * M("raizes", 0.25) * X("primordial", 2) * X("pedramarco", 1 + 0.1 * mk) * M("astral", 0.2) * X("cosmos", 2) * M("estelar", 0.2) * X("infinito", 3) * X("coracmarco", 1 + 0.25 * mk) * PremioDosMarcos("prod") * M("galaxia", 0.1) * FxM("prod");
            _arvToque = (1 + 0.4 * Vale("d_sombra")) * (1 + Vale("d_lua")) * M("tempest", 1) * X("cajastral", 2) * M("cometoque", 1) * PremioDosMarcos("click") * M("supernova", 0.4) * X("cajinf", 2) * X("selomarco", 1 + 0.1 * mk) * FxM("click");
            _arvDano = (1 + 0.3 * Vale("d_sangue")) * M("furia", 0.2) * M("furiaant", 0.3) * X("colosso", 2) * M("avatar", 1) * M("canhao", 0.25) * X("titas", 3) * PremioDosMarcos("dmg") * FxM("dmg");
            _arvEscudo = M("escudo", 0.25) * M("muralha2", 0.4) * X("bastiao", 3) * (1 + 0.3 * Vale("l_cura")) * FxM("wall");
            _arvSaque = PremioDosMarcos("loot") * M("saque", 0.15) * M("pilhagem", 0.2) * X("tesouro", 1 + 0.1 * mk) * (1 + 0.2 * Vale("d_alma")) * FxM("loot");
        }
        int ContaAneis(DadoRamo b)
        {
            if ((b.id == "luz" || b.id == "trevas") && E.caminho != b.id) return 0; int n = 0;
            for (int r = 1; r <= Marco; r++) { bool tem = false, tudo = true; foreach (var e in D.nos) if (e.escolha == "" && e.anel == r && e.ramo == b.id) { tem = true; if (Nivel(e.id) < e.max) { tudo = false; break; } } if (!tem) continue; if (!tudo) break; n++; }
            return n;
        }

        // ---------- aprender ----------
        public double RunasLivres { get { return Math.Max(0, E.runas - E.runasGastas); } }
        public double Custo(DadoNo e, int nivel) { return Math.Ceiling(e.custo * Math.Pow(e.cresce, nivel)); }
        public double Custo(DadoNo e) { return Custo(e, Nivel(e.id)); }
        public bool Completo(string id) { return Nivel(id) >= No(id).max; }
        public bool Aberto(DadoNo e) { if (e.caminho != "" && E.caminho != e.caminho) return false; if (e.anel > Marco) return false; foreach (var r in e.req) if (!Completo(r)) return false; return true; }
        public bool Mostra(DadoNo e) { return e.caminho == "" || E.caminho == "" || e.caminho == E.caminho; }
        public bool PodeAprender(DadoNo e) { return Nivel(e.id) < e.max && Aberto(e) && RunasLivres >= Custo(e); }
        public int ParaAprender { get { int n = 0; foreach (var e in D.nos) if (PodeAprender(e)) n++; return n; } }
        public bool Aprender(DadoNo e)
        {
            if (!PodeAprender(e)) return false; E.runasGastas += Custo(e); int l = Nivel(e.id) + 1; var p = E.nos.Find(x => x.id == e.id); if (p == null) E.nos.Add(p = new Par { id = e.id }); p.n = l;
            if (e.escolha != "" && Escolhido(e.escolha) == "") E.escolhas.Add(e.id); if (e.id == "tregua") E.tregua = true; Recalcular(); return true;
        }
        /// <summary>Quantos níveis dá para subir de uma vez, e quanto custam.</summary>
        public int NiveisDaVez(DadoNo e, out double custo) { int l = Nivel(e.id), n = 0; custo = 0; if (!Aberto(e)) return 0; while (l + n < e.max && custo + Custo(e, l + n) <= RunasLivres) { custo += Custo(e, l + n); n++; } return n; }
        // nós de escolha: só um do par vale, com uma troca a cada Despertar
        public string Escolhido(string par) { foreach (var id in E.escolhas) if (_no.TryGetValue(id, out int i) && D.nos[i].escolha == par) return id; return ""; }
        public bool PodeTrocar(string par) { var t = E.trocas.Find(x => x.id == par); return t == null || t.n != E.despertares; }
        public bool Escolher(DadoNo e)
        {
            if (e.escolha == "" || Nivel(e.id) < 1) return false; string antes = Escolhido(e.escolha); if (antes == e.id) return false; if (antes != "") { if (!PodeTrocar(e.escolha)) return false; E.escolhas.Remove(antes); var t = E.trocas.Find(x => x.id == e.escolha); if (t == null) E.trocas.Add(t = new Par { id = e.escolha }); t.n = E.despertares; }
            E.escolhas.Add(e.id); Recalcular(); return true;
        }
        public bool PodeReembolsar { get { return E.reembolsoEm != E.despertares && E.runasGastas > 0; } }
        public double Reembolsar() { if (!PodeReembolsar) return 0; double v = E.runasGastas; E.nos.Clear(); E.runasGastas = 0; E.escolhas.Clear(); E.reembolsoEm = E.despertares; E.tregua = E.escriba = false; Recalcular(); return v; }

        // ---------- caminho do Arquimago: abre no Círculo 10 e zera no Despertar ----------
        public const int CirculoDoCaminho = 10;
        public bool CaminhoAberto { get { return E.caminho != "" || Circulo >= CirculoDoCaminho - 1; } }
        public bool CaminhoAparece { get { return CaminhoAberto || Circulo >= 5 || E.despertares > 0; } }
        public double CustoDaTroca { get { return Math.Max(10, Math.Ceiling(E.runas * 0.1)); } }
        public bool SeguirCaminho(string id) { if (E.caminho == id || !CaminhoAberto) return false; if (E.caminho != "") { double c = CustoDaTroca; if (RunasLivres < c) return false; E.runasGastas += c; } E.caminho = id; Recalcular(); return true; }

        // ---------- ajudantes ----------
        public bool AutoFamiliares { get { return Nivel("autofam") > 0 && E.autoFam; } }
        public bool AutoMelhorias { get { return Nivel("autoupg") > 0 && E.autoMel; } }
        double _tAuto, _tEsc;
        /// <summary>Autocompra e Escriba. Diz o que comprou, para a tela mostrar.</summary>
        public void Ajudantes(double dt, Action<int, int> familiar, Action castelo, Action<DadoMelhoria> melhoria, Action<DadoNo> no)
        {
            _tAuto += dt; if (_tAuto >= (Nivel("pressa") > 0 ? 0.3 : 0.6))
            {
                _tAuto = 0; if (AutoMelhorias) { var m = MaisBarata(); if (m != null && Comprar(m)) melhoria?.Invoke(m); }
                if (AutoFamiliares) { if (CasteloFazFalta && Expandir()) castelo?.Invoke(); int i = RendeMais(); if (i >= 0) { int n = Math.Max(1, Math.Min(10, Maximo(i))); if (Comprar(i, n)) familiar?.Invoke(i, n); } }
            }
            if (!E.escriba || Nivel("escriba") < 1) return; _tEsc += dt; if (_tEsc < (Nivel("pressa") > 0 ? 1.2 : 2.4) / (Nivel("escriba2") > 0 ? 2 : 1)) return; _tEsc = 0; var e = DoEscriba(); if (e != null && Aprender(e)) no?.Invoke(e);
        }
        DadoMelhoria MaisBarata() { DadoMelhoria b = null; double bc = E.mana; foreach (var m in D.melhorias) if (!Tem(m.id) && !Saiu(m) && Liberada(m)) { double c = Custo(m); if (c <= bc) { bc = c; b = m; } } return b; }
        int RendeMais() { int b = -1; double bv = 0; for (int i = 0; i < D.familiares.Length; i++) { if (!Aberto(i) || !Cabe(i) || E.familiares[i] >= LimiteDeFamiliares) continue; double c = Custo(i, 1); if (c > E.mana) continue; double v = ManaDe(i) / c; if (v > bv) { bv = v; b = i; } } return b; }
        // o nó aberto mais barato, terminando antes o que já começou; o que ainda não vale nesta versão fica para o fim
        DadoNo DoEscriba() { DadoNo b = null; foreach (var foco in E.focoEscriba != "" ? new[] { E.focoEscriba, "" } : new[] { "" }) { double bc = double.PositiveInfinity; foreach (var e in D.nos) if ((foco == "" || e.ramo == foco) && PodeAprender(e)) { double c = Custo(e) * (e.espera != "" ? 1e30 : 1) / (Nivel(e.id) > 0 ? 1e9 : 1); if (c < bc) { bc = c; b = e; } } if (b != null) return b; } return b; }

        // ---------- bênção do dia, dia e noite ----------
        public DadoBencao Bencao { get { return D.bencaos[DiaDaSemana]; } }
        double Bencaos(string tipo) { var b = Bencao; return b.tipo == tipo ? 1 + (b.vale - 1) * (1 + 0.25 * Vale("l_ben")) : 1; }
        /// <summary>Quanto a noite aumenta a produção.</summary>
        public double MultNoite { get { return M("lua", 0.2) * (1 + Reliquia("night")) * FxM("night") * (E.caminho == "trevas" && Tem("tre2") ? 3 : 1); } }
        double MultLua { get { return Noite ? M("lua", 0.2) * (1 + Reliquia("night")) * FxM("night") : FxM("day"); } }
        public int Familiares { get { int t = 0; foreach (int n in E.familiares) t += n; return t; } }
        double MultCaminho
        {
            get
            {
                if (E.caminho == "luz") return M("l_halo", 0.25) * X("l_santo", 2) * M("l_sol", 0.2) * X("l_aurora", 2) * (Tem("luz2") && !Noite ? 2 : 1) * (Tem("luz3") ? Math.Min(4, 1 + 0.01 * (Familiares / 10)) : 1);
                if (E.caminho == "trevas") return X("d_trono", 2) * X("d_coroa", 2) * (Tem("tre2") && Noite ? 3 : 1); return 1;
            }
        }
        double MultArvore { get { int c = Nivel("coro"); return _arvProd * (c > 0 ? 1 + 0.01 * c * Math.Min(6, Familiares / 200) : 1); } }
        public double PorRuna { get { return 5 + Nivel("runico") + Nivel("runamestra") + 2 * Nivel("runaprimeva"); } }
        double MultDasRunasGanhas { get { return (1 + 0.1 * Nivel("bolsa") + 0.1 * Nivel("fortuna") + 0.2 * Nivel("heranca")) * X("ciclo", 2) * PremioDosMarcos("rune") * DoCeu("rune") * FxM("rune"); } }
        double Desconto { get { return (1 - 0.02 * Nivel("sangueant") - 0.02 * Nivel("pechincha")) * (1 - 0.01 * Lido("economia")); } }

        // ---------- relíquias ----------
        // até o nível 25 cada nível vale inteiro; depois rende cada vez menos
        public static double NivelUtil(int l) { return l <= 25 ? l : 25 * (1 + Math.Log(l / 25.0)); }
        public double Reliquia(string tipo) { return _rel.TryGetValue(tipo, out double v) ? v : 0; }
        public double ValorDaReliquia(int i) { var r = D.reliquias[i]; double v = r.cada * NivelUtil(E.reliquias[i]); return r.teto > 0 ? Math.Min(v, r.teto) : v; }
        public int ReliquiasAchadas { get { int n = 0; foreach (int l in E.reliquias) if (l > 0) n++; return n; } }
        public double ChanceDeReliquia { get { return 0.03 + Math.Min(Reliquia("drop"), 0.12) + 0.005 * Pacto("multidao"); } }
        /// <summary>Sorteia a raridade e a relíquia. Devolve qual foi.</summary>
        public int AchaReliquia(bool chefe, Func<double> sorte, out DadoRaridade raridade)
        {
            int cr = Pacto("coroa"); var w = chefe ? new double[] { 0, 60 - 8 * cr, 32 + 4 * cr, 8 + 4 * cr } : new double[] { 70, 22, 7, 1 }; double r = sorte() * 100; int k = 0; while (k < 3 && r >= w[k]) r -= w[k++];
            int i = (int)Math.Floor(sorte() * D.reliquias.Length); raridade = D.raridades[k]; E.reliquias[i] += raridade.niveis; Recalcular(); return i;
        }

        // ---------- bestiário: +1% de dano e de Fragmentos por estrela ----------
        static readonly int[] _metas = { 25, 250, 2500, 25000 }, _metasChefe = { 3, 15, 60, 250 };
        public static int[] Metas(DadoInimigo f) { return f.chefe ? _metasChefe : _metas; }
        public int Estrelas(int i) { var t = Metas(D.inimigos[i]); int k = 0; while (k < 4 && E.bestiario[i] >= t[k]) k++; return k; }
        double _mBest = 1; void RecalculaBestiario() { int t = 0; for (int i = 0; i < D.inimigos.Length; i++) t += Estrelas(i); _mBest = 1 + 0.01 * t; }
        public double MultBestiario { get { return _mBest; } }
        /// <summary>Anota um abate. Devolve 0 se nada mudou, 1 se é criatura nova, 2 se ganhou estrela.</summary>
        public int Anota(DadoInimigo f) { int i = Array.IndexOf(D.inimigos, f), s = Estrelas(i); E.bestiario[i]++; if (E.bestiario[i] == 1) return 1; if (Estrelas(i) == s) return 0; RecalculaBestiario(); return 2; }

        // ---------- dificuldade da horda ----------
        public int Pacto(string id) { return E.pactos[Array.FindIndex(D.pactos, p => p.id == id)]; }
        public double PactoVida { get { return InimigoVida * (1 + 0.4 * Pacto("carne")); } }
        public double PactoChefe { get { return 1 + 0.6 * Pacto("coroa"); } }
        public double PactoDano { get { return 1 + 0.35 * Pacto("furia"); } }
        public double PactoSaque { get { return (1 + 0.35 * Pacto("carne")) * (1 + 0.3 * Pacto("furia")); } }
        public bool PactoGratis(int i) { return E.pactosPagos[i] > E.pactos[i]; } // nível já pago antes: refazer é de graça
        public double CustoPacto(int i) { var p = D.pactos[i]; return PactoGratis(i) ? 0 : Math.Ceiling(p.custo * Math.Pow(p.cresce, E.pactosPagos[i])); }
        public bool AumentarPacto(int i) { if (!HordasAbertas || E.pactos[i] >= D.pactos[i].max) return false; double c = CustoPacto(i); if (!(E.fragmentos >= c)) return false; bool g = PactoGratis(i); E.fragmentos -= c; E.pactos[i]++; if (!g) E.pactosPagos[i]++; return true; }
        public bool DiminuirPacto(int i) { if (E.pactos[i] < 1) return false; E.pactos[i]--; return true; }
        public bool Tregua { get { return E.tregua && Nivel("tregua") > 0; } }
        public double Regenera { get { return 0.005 * Nivel("pedra") + 0.005 * Vale("l_cura") + (Tem("luz4") ? 0.02 : 0) + 0.01 * Nivel("egide") + FxA("regen") + (Venceu("noite") ? 0.01 : 0); } }

        // ---------- magia do cajado: onda e descarga ----------
        public double Onda { get; private set; } int _seguidos; double _folegoAte = -99;
        double SomaOnda() { int l = Nivel("onda"); if (l < 1 || _seguidos < 1 || _seguidos % (Tem("maremoto") ? 20 : 25) != 0) return 0; double v = ManaPorSegundo * 5 * l * (1 + Reliquia("wave")) * _onda * M("maremoto", 0.5); Ganhar(v); E.ondas++; E.fragmentos += Nivel("mare"); return v; }
        public double JanelaDoCombo { get { return (Tem("transe") ? 0.8 : 0.6) + 0.15 * Nivel("pulso") + FxA("combo") / 1000 + (Tem("metronomo") ? 0.3 : 0); } }
        public int ComboMax { get { return Tem("transe") ? 100 : Tem("ritmo") ? 75 : 50; } }
        public bool ComFolego(double agora) { return agora < _folegoAte && Nivel("folego") > 0; }
        /// <summary>Quando o combo acaba, o cajado solta a mana guardada. Chamar sempre; devolve a mana solta.</summary>
        public double Descarga(double agora, bool horda)
        {
            if (_seguidos < (Tem("cachoeira") ? 6 : 10) || agora - _ultimoToque <= JanelaDoCombo) return 0; int k = _seguidos, l = Nivel("descarga"); _seguidos = 0; Combo = 0; if (l < 1 || horda) return 0;
            double v = ManaPorSegundo * 0.2 * k * l * _descarga * (1 + Reliquia("disc")); Ganhar(v); E.descargas++; if (Nivel("folego") > 0) _folegoAte = agora + (8 + 4 * Nivel("sopro")) * (1 + Math.Min(Reliquia("folego"), 1)); return v;
        }

        // ---------- fora do jogo ----------
        public double HorasFora { get { return 8 + 2 * Nivel("sonho") + FxA("awayH"); } }
        public double RendeFora { get { return (0.5 + 0.1 * Nivel("eco") + 0.1 * Nivel("eco2") + FxA("away")) * FxM("awayX") * DoCeu("away") * (Tem("luz5") ? 1.25 : 1) * GuardaRaposa * (1 + _fora); } }
        public double HorasDeVigilia { get { return Nivel("eternavig") > 0 ? double.PositiveInfinity : 1 + 2 * Nivel("sentinela") + 6 * Nivel("atalaia"); } }
        /// <summary>A mana do tempo fora. Com a autocompra ligada, ela entra aos poucos e vai sendo gasta.</summary>
        public double Fora(double segundos)
        {
            if (segundos < 30) return 0; double v = ManaPorSegundo * Math.Min(segundos, HorasFora * 3600) * RendeFora; int n = AutoFamiliares || AutoMelhorias ? 40 : 1;
            for (int i = 0; i < n; i++)
            {
                Ganhar(v / n); if (n == 1) continue;
                for (int k = 0; k < 6; k++) { bool algo = false; if (AutoMelhorias) for (int j = 0; j < 400; j++) { var m = MaisBarata(); if (m == null || !Comprar(m)) break; algo = true; } if (AutoFamiliares) for (int j = 0; j < 60; j++) { int f = RendeMais(); if (f < 0 || !Comprar(f, Math.Max(1, Maximo(f)))) break; algo = true; } if (!algo) break; }
            }
            return v;
        }
        double ComecoDeMana { get { int l = Nivel("semente"); return l > 0 ? 5 * Math.Pow(100, l) : 0; } }
        double ComecoDeFragmentos { get { return 50 * Nivel("fragini") + 200 * Nivel("fragini2") + FxA("shards0"); } }

        /// <summary>Compara a torre com e sem a árvore: produção, toque, dano, escudo, Fragmentos e runas.</summary>
        public double[] OQueAArvoreDa()
        {
            Func<double[]> f = () => new[] { ManaPorSegundo, ManaPorToque, DanoDaTorre, EscudoMax, Saque, MultDasRunasGanhas }; var a = f(); var nos = E.nos; double[] b; try { E.nos = new List<Par>(); Recalcular(); b = f(); } finally { E.nos = nos; Recalcular(); }
            for (int i = 0; i < a.Length; i++) a[i] = b[i] > 0 ? a[i] / b[i] : 1; return a;
        }
    }
}
