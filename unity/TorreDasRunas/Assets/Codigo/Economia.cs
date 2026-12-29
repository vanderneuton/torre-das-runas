using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    // Dados que vêm de Resources/dados.json (tirados do jogo original por ferramentas/exportar.js)
    [Serializable] public class DadoFamiliar { public string id, nome, desc, cor; public double @base, mana, atk; public int castelo; }
    [Serializable] public class Condicao { public string t, id; public double n; }
    [Serializable] public class DadoMelhoria { public string id, nome, desc, req, tipo, caminho; public double mult, soma, custo; public double[] chances; public bool sobe; public string[] gens; public Condicao[] cond; }
    [Serializable] public class DadoInimigo { public string id, nome, cor, tiro; public double vida, veloz, casca, bate, grande, para, cada, dura, arco, mao; public bool chefe, voa, cura, chama, divide; }
    [Serializable] public class DadoFeitico { public string id, nome, texto, tecla, cor, icone; public double custo, cresce, recarga; public int max; public bool mira; }
    [Serializable] public class DadoArsenal { public string id, nome, texto, mostra, icone, cor; public double custo, cresce, cada, cada2; public int suave, max; } // max 0: sem limite
    [Serializable] public class DadoGolpe { public string id, nome; public double dura, dano, cura; public int toques, voam; }
    [Serializable] public class Dados { public DadoFesta[] festas; public DadoDesafio[] desafios; public DadoEstrela[] estrelas; public int[] linhasDoCeu; public DadoVila[] vilas; public DadoPedido[] pedidos; public DadoReino[] reinos; public DadoCosmetico[] cosmeticos; public DadoOferta[] ofertas; public string[] falas; public DadoInimigo[] inimigos; public DadoFeitico[] feiticos; public DadoArsenal[] arsenal; public DadoGolpe[] golpes; public DadoRaposa[] raposas; public DadoViagem[] viagens; public DadoTreino[] treinos; public DadoSemente[] sementes; public DadoPeixe[] peixes; public DadoConstelacao[] constelacoes; public DadoTarefa[] tarefas; public DadoMelTreino[] treinoMelhorias, compassoMelhorias; public DadoContrato[] contratos; public DadoLivro[] livros; public DadoElixir[] elixires; public DadoPresente[] presentes; public DadoPacto[] pactos; public DadoReliquia[] reliquias; public DadoRaridade[] raridades; public DadoBencao[] bencaos; public DadoCaminho[] caminhos; public DadoMarco[] marcos; public DadoRamo[] ramos; public DadoNo[] nos; public Desenho[] desenhos; public DadoFamiliar[] familiares; public DadoExpansao[] expansoes; public DadoTrilha[] forja; public DadoFusao fusao; public string[] circulos; public double crescimento; public DadoMelhoria[] melhorias; }

    /// <summary>O progresso guardado.</summary>
    [Serializable]
    public class Estado
    {
        public int versao = 1;
        public double mana, manaTorre, manaTotal, runas, toques, afinidade;
        public int despertares;
        public int[] familiares = new int[0];
        public List<string> melhorias = new List<string>();
        // batalha: a horda, os Fragmentos, as melhorias da torre e os feitiços recomeçam no Despertar; os recordes ficam
        public double fragmentos; public int horda = 1, recorde, serie, abates, trolls, gosmas, liches, sinfonias, luas, luasVencidas, luaEspera;
        public int[] arsenal = new int[0], feiticos = new int[0];
        public int[] pactos = new int[0], pactosPagos = new int[0], reliquias = new int[0], bestiario = new int[0]; public bool tregua, reliquiaNova;
        // Árvore Rúnica: as runas gastas saem das livres, mas todas continuam valendo na produção
        public double runasGastas; public int marco = 1, marcoVisto = 1, reembolsoEm = -1; public string caminho = "", focoEscriba = ""; public bool escriba, autoFam, autoMel; public List<Par> nos = new List<Par>(), trocas = new List<Par>(); public List<string> escolhas = new List<string>(); public int melhorCombo, ondas, descargas, cometas, chuvas; public double furia = 1, furiaFalta, furiaDura = 1;
        public Raposa raposa = new Raposa();
        public List<Treino> treinos = new List<Treino>(); public int[] treinoMelhorias = new int[0], compassoMelhorias = new int[0]; public Memoria memoria = new Memoria(); public int compassos, maiorRitmo, grandes;
        public Jardim jardim = new Jardim(); public Poco poco = new Poco(); public int[] peixes = new int[0], constelacoes = new int[0]; public int constelacoesFeitas, diasCompletos; public TarefasDoDia tarefas = new TarefasDoDia();
        public int cargas, rajadas, transbordos, centelhas, erupcoes, focoMax; public Contrato contrato = new Contrato(); public Biblioteca biblioteca = new Biblioteca(); public Caldeirao caldeirao = new Caldeirao(); public PresenteDoDia presente = new PresenteDoDia();
        public int castelo, forja, fLuz, fRun; public int[] desenho = new int[] { -1, -1, -1 }; public Mesa mesa = new Mesa(); // castelo 0: progresso de antes da Expansão do Castelo
        public int duelos, rival, duelosPerdidos; // duelos vencidos, nível do mago rival e duelos perdidos
        public int ofertas; public bool pocao; public string[] veste = new string[0]; public List<string> roupas = new List<string>(); // o que foi comprado do mercador, se o bônus é da poção e as roupas do mago e da raposa
        public ReinoVivo reino = new ReinoVivo(); public List<Festa> festas = new List<Festa>(); public Desafio desafio = new Desafio(); public int golpes, estrelas, estrelaAviso; public int baus; // vilarejos, amizade com os reinos e a Fortaleza Sombria; baús abertos no castelo
        public long salvoEm; // segundos desde 1970
    }

    /// <summary>As contas do jogo, iguais às do original. Não usa nada do Unity, para poder ser testada fora dele.</summary>
    public partial class Economia
    {
        public readonly Dados D; public Estado E;
        readonly Dictionary<string, int> _fam = new Dictionary<string, int>();
        readonly HashSet<string> _tem = new HashSet<string>();
        double[] _multFam; double _global, _toque, _reso, _dano, _escudo, _saque, _fora, _onda, _descarga; bool _enxame;
        public int Combo { get; private set; } double _ultimoToque = -99;

        public Economia(Dados d, Estado e) { D = d; for (int i = 0; i < d.familiares.Length; i++) _fam[d.familiares[i].id] = i; Usar(e); }
        public void Usar(Estado e)
        {
            E = e; if (E.familiares == null || E.familiares.Length != D.familiares.Length) { var v = new int[D.familiares.Length]; if (E.familiares != null) Array.Copy(E.familiares, v, Math.Min(v.Length, E.familiares.Length)); E.familiares = v; }
            if (E.melhorias == null) E.melhorias = new List<string>(); if (E.horda < 1) E.horda = 1;
            E.arsenal = Cabe(E.arsenal, D.arsenal.Length); E.feiticos = Cabe(E.feiticos, D.feiticos.Length); E.pactos = Cabe(E.pactos, D.pactos.Length); E.pactosPagos = Cabe(E.pactosPagos, D.pactos.Length); E.reliquias = Cabe(E.reliquias, D.reliquias.Length); E.bestiario = Cabe(E.bestiario, D.inimigos.Length);
            if (E.nos == null) E.nos = new List<Par>(); if (E.trocas == null) E.trocas = new List<Par>(); if (E.escolhas == null) E.escolhas = new List<string>(); if (E.caminho == null) E.caminho = ""; if (E.focoEscriba == null) E.focoEscriba = ""; if (E.raposa == null) E.raposa = new Raposa(); if (E.raposa.nome == null) E.raposa.nome = ""; if (E.raposa.viagem == null || Array.FindIndex(D.viagens, v => v.id == E.raposa.viagem) < 0) E.raposa.viagem = ""; RecalculaBestiario(); AjeitaTreinos(); AjeitaAtividades(); AjeitaConselho(); AjeitaCastelo(); AjeitaCosmeticos(); AjeitaReino(); AjeitaFestas(); AjeitaDesafios(); _seguidos = 0;
            Recalcular();
        }
        static int[] Cabe(int[] a, int n) { if (a != null && a.Length == n) return a; var v = new int[n]; if (a != null) Array.Copy(a, v, Math.Min(n, a.Length)); return v; }
        public int Indice(string id) { return _fam[id]; }
        public bool Tem(string melhoria) { return _tem.Contains(melhoria); }

        void Recalcular()
        {
            _tem.Clear(); foreach (var m in E.melhorias) _tem.Add(m); foreach (var m in D.melhorias) if (m.caminho != "" && m.caminho != E.caminho) _tem.Remove(m.id); // melhoria de outro caminho fica guardada, sem efeito
            _multFam = new double[D.familiares.Length]; for (int i = 0; i < _multFam.Length; i++) _multFam[i] = 1;
            _global = 1; _toque = 1; _reso = 0; _enxame = false; _dano = _escudo = _saque = _onda = _descarga = _esferas = _bolha = _cometaRaposa = _fogo = 1; _fora = _guarda = 0; ZeraPesca();
            foreach (var m in D.melhorias)
            {
                if (!_tem.Contains(m.id)) continue;
                if (m.tipo == "global") _global *= m.mult;
                else if (m.tipo == "click") _toque *= m.mult;
                else if (m.tipo == "reso") _reso += m.soma;
                else if (m.tipo == "swarm") _enxame = true;
                else if (m.tipo == "dmg") _dano *= m.mult;
                else if (m.tipo.StartsWith("fish", StringComparison.Ordinal)) MelhoraPesca(m);
                else if (m.tipo == "wallx") _escudo *= m.mult;
                else if (m.tipo == "wave") _onda *= m.mult;
                else if (m.tipo == "disc") _descarga *= m.mult;
                else if (m.tipo == "trnesf") _esferas *= m.mult;
                else if (m.tipo == "porb") _bolha *= m.mult;
                else if (m.tipo == "pcomet") _cometaRaposa *= m.mult;
                else if (m.tipo == "pfire") _fogo *= m.mult;
                else if (m.tipo == "paway") _guarda += m.soma;
                else if (m.tipo == "lootx") _saque *= m.mult;
                else if (m.tipo == "awayloot") { _saque *= m.mult; _fora += m.soma; }
                else if (m.gens != null) foreach (var g in m.gens) _multFam[_fam[g]] *= m.mult; // gen, look e pair
            }
            RecalculaArvore();
        }

        // Círculos Estelares: cada um pede 10 vezes mais mana e dá +10% de produção
        public static double ManaDoCirculo(int n) { return n <= 0 ? 0 : 400 * Math.Pow(10, n - 1); }
        public int Circulo { get { int n = 0; while (n < 300 && E.manaTorre >= ManaDoCirculo(n + 1)) n++; return n; } }
        public string NomeDoCirculo { get { int c = Circulo; return c < D.circulos.Length ? D.circulos[c] : "Além das Estrelas"; } }
        public double MultRunas { get { return 1 + PorRuna / 100 * E.runas; } }
        public double MultGeral { get { return DoCeu("prod") * MultFusao * MultCajado * MultFoco * MultBiblioteca * (ComElixir("fartura") ? 1.5 : 1) * MultRaposa * MultFestas * MultAtividades * MultTreinos * MultMemoria * MultCaminho * MultArvore * MultLua * (1 + 0.1 * Circulo) * MultRunas * Bencaos("prod") * MultFuria * _global * MultSerie * (1 + Reliquia("mana")) * (1 + Arsenal("altar")); } }

        public double ManaDe(int i) { return D.familiares[i].mana * _multFam[i] * MultGeral; }
        public double ManaPorSegundo { get { double t = 0, g = MultGeral; for (int i = 0; i < _multFam.Length; i++) t += E.familiares[i] * D.familiares[i].mana * _multFam[i] * g; return t; } }
        // Afinidade do Cajado: quanto mais toques, mais forte o toque (+3% por nível, até o nível 50); não zera no Despertar
        public int Afinidade { get { return (int)Math.Min(50, Math.Floor(Math.Sqrt(E.afinidade / 100))); } }
        public double ManaPorToque { get { return NoDesafio("maos") ? 1 : DoCeu("click") * ((1 + (_enxame ? E.familiares[0] : 0)) * _toque * _arvToque * (1 + 0.2 * Vale(Noite ? "d_ceifa" : "l_luz")) * M("raiz", 0.1) * M("toque", 0.5) * M("maocristal", 1) * MultRunas * MultFuria * MultChuva * Bencaos("click") * (1 + Reliquia("click")) * (1 + (Tem("veio") ? 0.05 : 0.03) * Afinidade) * (1 + 0.1 * Lido("toque")) * (ComElixir("vigor") ? 3 : 1) * MultForja(0) * ToqueRaposa * MultMemoria * TreinoMul("selo") + ManaPorSegundo * _reso); } }

        public void Ganhar(double x) { if (double.IsNaN(x) || double.IsInfinity(x)) return; E.mana += x; E.manaTorre += x; E.manaTotal += x; }

        // Familiares
        public double Custo(int i, int n) { double g = D.crescimento; return Desconto * D.familiares[i].@base * Math.Pow(g, E.familiares[i]) * (Math.Pow(g, n) - 1) / (g - 1); }
        public int Maximo(int i) { int cabem = LimiteDeFamiliares - E.familiares[i]; double g = D.crescimento, c0 = Desconto * D.familiares[i].@base * Math.Pow(g, E.familiares[i]); return Math.Max(0, Math.Min(cabem, (int)Math.Floor(Math.Log(E.mana * (g - 1) / c0 + 1) / Math.Log(g)))); }
        public bool Aberto(int i) { return i == 0 || E.familiares[i - 1] > 0 || E.familiares[i] > 0 || E.manaTorre >= D.familiares[i].@base * 0.5; }
        public bool Comprar(int i, int n)
        {
            n = Math.Min(n, LimiteDeFamiliares - E.familiares[i]); if (n < 1 || !Aberto(i) || !Cabe(i)) return false; double c = Custo(i, n); if (!(E.mana >= c)) return false;
            E.mana -= c; E.familiares[i] += n; Fez("buy", n); return true;
        }

        // Melhorias
        public double Custo(DadoMelhoria m) { return m.sobe ? Math.Max(m.custo, (m.tipo == "global" ? 0.3 : 0.05) * ManaDoCirculo(Circulo)) : m.custo; }
        public bool Liberada(DadoMelhoria m)
        {
            foreach (var c in m.cond)
            {
                double tem = c.t == "forja" ? E.forja : c.t == "fusoes" ? E.mesa.feitas : c.t == "no" ? Nivel(c.id) : c.t == "caminho" ? (E.caminho == c.id ? 1 : 0) : c.t == "raposa" ? NivelRaposa : c.t == "treino" ? TreinoDe(c.id).nivel : c.t == "memorias" ? E.memoria.feitos : c.t == "memoriaRecorde" ? E.memoria.recorde : c.t == "compassos" ? E.compassos : c.t == "colheitas" ? E.jardim.colheitas : c.t == "moedas" ? E.poco.moedas : c.t == "peixes" ? Pescados : c.t == "peixe" ? E.peixes[Array.FindIndex(D.peixes, p => p.id == c.id)] : c.t == "constTotal" ? E.constelacoesFeitas : c.t == "cargas" ? E.cargas : c.t == "rajadas" ? E.rajadas : c.t == "transbordos" ? E.transbordos : c.t == "centelhas" ? E.centelhas : c.t == "erupcoes" ? E.erupcoes : c.t == "focoMax" ? E.focoMax : c.t == "afinidade" ? E.afinidade : c.t == "contratos" ? E.contrato.feitos : c.t == "elixires" ? E.caldeirao.feitos : c.t == "xmasTotal" ? E.festas[QualFesta("natal")].total : c.t == "duels" ? E.duelos : c.t == "merBought" ? E.ofertas : c.t == "estudos" ? E.biblioteca.lidos : c.t == "dailySets" ? E.diasCompletos : c.t == "refeicoes" ? E.raposa.alimentada : c.t == "viagens" ? E.raposa.viagens : c.t == "cometsCaught" ? E.cometas : c.t == "rains" ? E.chuvas : c.t == "bestCombo" ? E.melhorCombo : c.t == "waves" ? E.ondas : c.t == "discharges" ? E.descargas : c.t == "bloodWins" ? E.luasVencidas : c.t == "lichs" ? E.liches : c.t == "feitico" ? E.feiticos[Feitico(c.id)] : c.t == "bestWave" ? E.recorde : c.t == "serie" ? E.serie : c.t == "trolls" ? E.trolls : c.t == "gosmas" ? E.gosmas : c.t == "sinfonias" ? E.sinfonias : c.t == "kills" ? E.abates : c.t == "toques" ? E.toques : c.t == "circulo" ? Circulo : c.t == "mana" ? E.manaTorre : E.familiares[_fam[c.id]];
                if (tem < c.n) return false;
            }
            return true;
        }
        public bool Comprar(DadoMelhoria m)
        {
            if (E.melhorias.Contains(m.id) || !Liberada(m)) return false; double c = Custo(m); if (!(E.mana >= c)) return false;
            E.mana -= c; E.melhorias.Add(m.id); Recalcular(); return true;
        }

        // Toque no cristal: toques seguidos (menos de 0,6 s entre eles) somam combo, até ×2 com 50
        public double MultCombo { get { return 1 + 0.02 * Combo * (1 + Math.Min(Reliquia("combo"), 1)) * (Tem("tre5") ? 2 : 1); } }
        public double Tocar(double agora)
        {
            Magias.Clear(); SoltaCarga(agora); Combo = agora - _ultimoToque < JanelaDoCombo ? Math.Min(ComboMax, Combo + 1) : 0; _ultimoToque = agora; if (Combo > E.melhorCombo) E.melhorCombo = Combo; _seguidos = Combo > 0 ? _seguidos + 1 : 0;
            double v = ManaPorToque * MultCombo * (ComFolego(agora) ? 1 + 0.5 * Nivel("folego") : 1); Ganhar(v); E.toques++; Fez("tap", 1); E.afinidade += Tem("empunhadura") ? 2 : 1; MagiaDoToque(v, agora); GanhaXp(1); ContaPedra(); Onda = SomaOnda(); return v;
        }

        // Despertar: as runas crescem com o número de dígitos da mana; a primeira vez garante pelo menos 3
        public double RunasDe(double mana) { double x = Math.Log10(Math.Max(1, mana)) - 6; return x <= 0 ? 0 : Math.Floor(Math.Pow(x, 3) * MultDasRunasGanhas); }
        public double RunasAoDespertar { get { double g = RunasDe(E.manaTorre); return g > 0 && E.despertares == 0 ? Math.Max(3, g) : g; } }
        public double ManaDaRuna(double n) { return Math.Pow(10, 6 + Math.Pow(n / MultDasRunasGanhas, 1.0 / 3)); }
        public bool Despertar()
        {
            double g = RunasAoDespertar; if (g <= 0) return false;
            var a = E; int mk = Marco; double fr = ComecoDeFragmentos; if (mk < D.marcos.Length - 1 && a.runas + g >= D.marcos[mk + 1].runas) mk++;
            Usar(new Estado { castelo = 1, mesa = a.mesa, runas = a.runas + g, manaTotal = a.manaTotal, despertares = a.despertares + 1, afinidade = a.afinidade, recorde = a.recorde, abates = a.abates, trolls = a.trolls, gosmas = a.gosmas, liches = a.liches, sinfonias = a.sinfonias, serie = a.serie, luas = a.luas, luasVencidas = a.luasVencidas, luaEspera = a.luaEspera, fragmentos = fr,
                reliquias = a.reliquias, reliquiaNova = a.reliquiaNova, bestiario = a.bestiario, tregua = a.tregua, runasGastas = a.runasGastas, marco = mk, marcoVisto = a.marcoVisto, reembolsoEm = a.reembolsoEm, focoEscriba = a.focoEscriba, escriba = a.escriba, autoFam = a.autoFam, autoMel = a.autoMel, nos = a.nos, trocas = a.trocas, escolhas = a.escolhas, melhorCombo = a.melhorCombo, ondas = a.ondas, descargas = a.descargas, cometas = a.cometas, chuvas = a.chuvas, raposa = a.raposa, compassos = a.compassos, maiorRitmo = a.maiorRitmo, memoria = new Memoria { recorde = a.memoria.recorde, feitos = a.memoria.feitos }, jardim = a.jardim, poco = a.poco, peixes = a.peixes, constelacoes = a.constelacoes, constelacoesFeitas = a.constelacoesFeitas, diasCompletos = a.diasCompletos, tarefas = a.tarefas, ofertas = a.ofertas, festas = a.festas, desafio = DesafioNaTorreNova(), golpes = a.golpes, estrelas = a.estrelas, estrelaAviso = a.estrelaAviso, duelos = a.duelos, rival = a.rival, duelosPerdidos = a.duelosPerdidos, veste = a.veste, roupas = a.roupas, reino = a.reino, baus = a.baus,
                cargas = a.cargas, rajadas = a.rajadas, transbordos = a.transbordos, centelhas = a.centelhas, erupcoes = a.erupcoes, focoMax = a.focoMax, biblioteca = a.biblioteca, caldeirao = a.caldeirao, presente = a.presente, contrato = new Contrato { prox = a.contrato.prox, feitos = a.contrato.feitos, perdidos = a.contrato.perdidos } });
            Combo = 0; Ganhar(ComecoDeMana); E.familiares[_fam["faisca"]] += 5 * Nivel("memoria"); E.familiares[_fam["vela"]] += 3 * Nivel("memoria"); E.familiares[_fam["coruja"]] += 2 * Nivel("memoria2"); return true;
        }

        // ---------- batalha ----------
        public int Item(string id) { return Array.FindIndex(D.arsenal, a => a.id == id); }
        public int Feitico(string id) { return Array.FindIndex(D.feiticos, a => a.id == id); }
        public int NivelFeitico(string id) { return E.feiticos[Feitico(id)]; }
        /// <summary>Quanto vale uma melhoria da torre no nível dado (depois do nível "suave", cada um rende menos).</summary>
        public double Arsenal(int i, int nivel) { var a = D.arsenal[i]; return a.suave > 0 && nivel > a.suave ? a.cada * a.suave + a.cada2 * (nivel - a.suave) : a.cada * nivel; }
        double Arsenal(string id) { int i = Item(id); return Arsenal(i, E.arsenal[i]); }
        public bool HordasAbertas { get { return Circulo >= 2 || E.horda > 1; } }
        public double MultSerie { get { return 1 + (Tem("estandarte") ? 0.08 : 0.05) * Math.Min(10, E.serie); } }
        public double DanoDaTorre { get { double d = 3; for (int i = 0; i < E.familiares.Length; i++) d += E.familiares[i] * D.familiares[i].atk; return d * _dano * _arvDano * (1 + 0.1 * Lido("cerco")) * TreinoMul("esp") * MultBestiario * Bencaos("dmg") * (1 + Reliquia("dmg")) * (1 + Arsenal("dano")) * Math.Sqrt(MultRunas) * MultForja(1) * (Venceu("furia") ? 1.25 : 1) * DoCeu("dmg"); } }
        public double Rapidez { get { return (1 + Arsenal("cad")) * (1 + Reliquia("rate")); } }
        public double PulosPorSegundo { get { return Math.Min(8, 1.2 * Rapidez); } }
        public double DanoDoRaio { get { return DanoDaTorre * Rapidez; } }
        public double DanoDosFeiticos { get { return DanoDaTorre * Math.Sqrt(Rapidez); } }
        public double DanoDoToque { get { return (5 + DanoDaTorre * 0.4) * MultForja(0) * (1 + Arsenal("toque")) * (1 + Reliquia("cdmg")) * (Tem("tre4") ? 2 : 1); } }
        public double Lentidao { get { return Math.Max(0.5, 1 - Arsenal("gelo") - Math.Min(Reliquia("slow"), 0.15)); } }
        public double Saque { get { return DoCeu("loot") * _saque * (R.torres >= TorresMax ? 1.1 : 1) * _arvSaque * TreinoMul("alqr") * MultBestiario * Bencaos("loot") * (1 + Reliquia("loot")) * (1 + Arsenal("saque")); } }
        public double EscudoMax { get { return EscudoDoDesafio * DoCeu("wall") * _escudo * (1 + 0.04 * Coracoes("azul")) * _arvEscudo * TreinoMul("equ") * (1 + Reliquia("wall")) * (Tem("luz4") ? 2 : 1) * (120 + 60 * Circulo) * (1 + Arsenal("muralha")); } }
        public double CustoArsenal(int i) { var a = D.arsenal[i]; return Math.Ceiling(a.custo * Math.Pow(a.cresce, E.arsenal[i])); }
        public bool ArsenalCheio(int i) { return D.arsenal[i].max > 0 && E.arsenal[i] >= D.arsenal[i].max; }
        public bool ComprarArsenal(int i) { if (ArsenalCheio(i) || !HordasAbertas) return false; double c = CustoArsenal(i); if (!(E.fragmentos >= c)) return false; E.fragmentos -= c; E.arsenal[i]++; return true; }
        public double CustoFeitico(int i) { var a = D.feiticos[i]; return Math.Ceiling(a.custo * Math.Pow(a.cresce, E.feiticos[i])); }
        public bool FeiticoCheio(int i) { return E.feiticos[i] >= D.feiticos[i].max; }
        public bool ComprarFeitico(int i) { if (FeiticoCheio(i) || !HordasAbertas) return false; double c = CustoFeitico(i); if (!(E.fragmentos >= c)) return false; E.fragmentos -= c; E.feiticos[i]++; return true; }
        // força e recarga de cada feitiço
        public double Forca(int nivel) { return (1 + 0.35 * (nivel - 1)) * M("ardente", 0.25) * FxM("spow"); }
        public static double Golpe(string id) { switch (id) { case "fogo": return 5; case "raio": return 14; case "gelo": return 1.2; case "cadeia": return 6; case "vento": return 2; default: return 0; } }
        public double Recarga(int i, int nivel) { return Math.Max(4, D.feiticos[i].recarga * Math.Pow(0.97, Math.Max(0, nivel - 1)) * (1 - Math.Min(Reliquia("spell"), 0.2)) * (1 - 0.03 * Nivel("grimorio")) * (1 - 0.03 * Nivel("mestrefeit")) / FxM("cd")); }
        public double Cura(int nivel) { return Math.Min((Tem("cura2") ? 0.5 : 0.3) * Forca(nivel), 0.9); }
        public int Saltos(int nivel) { return 5 + (nivel - 1) / 2 + (Tem("tempestade") ? 3 : 0); }
        public double Congela { get { return Tem("gelo2") ? 10 : 6; } }
        public double Empurrao(int nivel) { return (0.18 + 0.02 * (nivel - 1)) * (Tem("ciclone") ? 1.5 : 1) * (1 + Reliquia("gust")); }
        public double DanoDoFeitico(int i, int nivel) { string id = D.feiticos[i].id; return DanoDosFeiticos * Golpe(id) * (id == "vento" && Tem("ciclone") ? 3 : 1) * Forca(nivel); }
    }
}
