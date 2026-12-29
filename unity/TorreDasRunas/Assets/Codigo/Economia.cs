using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    // Dados que vêm de Resources/dados.json (tirados do jogo original por ferramentas/exportar.js)
    [Serializable] public class DadoFamiliar { public string id, nome, desc, cor; public double @base, mana, atk; }
    [Serializable] public class Condicao { public string t, id; public double n; }
    [Serializable] public class DadoMelhoria { public string id, nome, desc, req, tipo; public double mult, soma, custo; public bool sobe; public string[] gens; public Condicao[] cond; }
    [Serializable] public class DadoInimigo { public string id, nome, cor, tiro; public double vida, veloz, casca, bate, grande, para, cada, dura, arco, mao; public bool chefe, voa, cura, chama, divide; }
    [Serializable] public class DadoFeitico { public string id, nome, texto, tecla, cor, icone; public double custo, cresce, recarga; public int max; public bool mira; }
    [Serializable] public class DadoArsenal { public string id, nome, texto, mostra, icone, cor; public double custo, cresce, cada, cada2; public int suave, max; } // max 0: sem limite
    [Serializable] public class DadoGolpe { public string id, nome; public double dura, dano, cura; public int toques, voam; }
    [Serializable] public class Dados { public DadoInimigo[] inimigos; public DadoFeitico[] feiticos; public DadoArsenal[] arsenal; public DadoGolpe[] golpes; public DadoFamiliar[] familiares; public string[] circulos; public double crescimento; public DadoMelhoria[] melhorias; }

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
        public long salvoEm; // segundos desde 1970
    }

    /// <summary>As contas do jogo, iguais às do original. Não usa nada do Unity, para poder ser testada fora dele.</summary>
    public class Economia
    {
        public readonly Dados D; public Estado E;
        readonly Dictionary<string, int> _fam = new Dictionary<string, int>();
        readonly HashSet<string> _tem = new HashSet<string>();
        double[] _multFam; double _global, _toque, _reso, _dano, _escudo, _saque, _fora; bool _enxame;
        public int Combo { get; private set; } double _ultimoToque = -99;

        public Economia(Dados d, Estado e) { D = d; for (int i = 0; i < d.familiares.Length; i++) _fam[d.familiares[i].id] = i; Usar(e); }
        public void Usar(Estado e)
        {
            E = e; if (E.familiares == null || E.familiares.Length != D.familiares.Length) { var v = new int[D.familiares.Length]; if (E.familiares != null) Array.Copy(E.familiares, v, Math.Min(v.Length, E.familiares.Length)); E.familiares = v; }
            if (E.melhorias == null) E.melhorias = new List<string>(); if (E.horda < 1) E.horda = 1;
            E.arsenal = Cabe(E.arsenal, D.arsenal.Length); E.feiticos = Cabe(E.feiticos, D.feiticos.Length);
            Recalcular();
        }
        static int[] Cabe(int[] a, int n) { if (a != null && a.Length == n) return a; var v = new int[n]; if (a != null) Array.Copy(a, v, Math.Min(n, a.Length)); return v; }
        public int Indice(string id) { return _fam[id]; }
        public bool Tem(string melhoria) { return _tem.Contains(melhoria); }

        void Recalcular()
        {
            _tem.Clear(); foreach (var m in E.melhorias) _tem.Add(m);
            _multFam = new double[D.familiares.Length]; for (int i = 0; i < _multFam.Length; i++) _multFam[i] = 1;
            _global = 1; _toque = 1; _reso = 0; _enxame = false; _dano = _escudo = _saque = 1; _fora = 0;
            foreach (var m in D.melhorias)
            {
                if (!_tem.Contains(m.id)) continue;
                if (m.tipo == "global") _global *= m.mult;
                else if (m.tipo == "click") _toque *= m.mult;
                else if (m.tipo == "reso") _reso += m.soma;
                else if (m.tipo == "swarm") _enxame = true;
                else if (m.tipo == "dmg") _dano *= m.mult;
                else if (m.tipo == "wallx") _escudo *= m.mult;
                else if (m.tipo == "awayloot") { _saque *= m.mult; _fora += m.soma; }
                else if (m.gens != null) foreach (var g in m.gens) _multFam[_fam[g]] *= m.mult; // gen, look e pair
            }
        }

        // Círculos Estelares: cada um pede 10 vezes mais mana e dá +10% de produção
        public static double ManaDoCirculo(int n) { return n <= 0 ? 0 : 400 * Math.Pow(10, n - 1); }
        public int Circulo { get { int n = 0; while (n < 300 && E.manaTorre >= ManaDoCirculo(n + 1)) n++; return n; } }
        public string NomeDoCirculo { get { int c = Circulo; return c < D.circulos.Length ? D.circulos[c] : "Além das Estrelas"; } }
        public double MultRunas { get { return 1 + 0.05 * E.runas; } }
        public double MultGeral { get { return (1 + 0.1 * Circulo) * MultRunas * _global * MultSerie * (1 + Arsenal("altar")); } }

        public double ManaDe(int i) { return D.familiares[i].mana * _multFam[i] * MultGeral; }
        public double ManaPorSegundo { get { double t = 0, g = MultGeral; for (int i = 0; i < _multFam.Length; i++) t += E.familiares[i] * D.familiares[i].mana * _multFam[i] * g; return t; } }
        // Afinidade do Cajado: quanto mais toques, mais forte o toque (+3% por nível, até o nível 50); não zera no Despertar
        public int Afinidade { get { return (int)Math.Min(50, Math.Floor(Math.Sqrt(E.afinidade / 100))); } }
        public double ManaPorToque { get { return (1 + (_enxame ? E.familiares[0] : 0)) * _toque * MultRunas * (1 + 0.03 * Afinidade) + ManaPorSegundo * _reso; } }

        public void Ganhar(double x) { if (double.IsNaN(x) || double.IsInfinity(x)) return; E.mana += x; E.manaTorre += x; E.manaTotal += x; }

        // Familiares
        public double Custo(int i, int n) { double g = D.crescimento; return D.familiares[i].@base * Math.Pow(g, E.familiares[i]) * (Math.Pow(g, n) - 1) / (g - 1); }
        public int Maximo(int i) { double g = D.crescimento, c0 = D.familiares[i].@base * Math.Pow(g, E.familiares[i]); return Math.Max(0, (int)Math.Floor(Math.Log(E.mana * (g - 1) / c0 + 1) / Math.Log(g))); }
        public bool Aberto(int i) { return i == 0 || E.familiares[i - 1] > 0 || E.familiares[i] > 0 || E.manaTorre >= D.familiares[i].@base * 0.5; }
        public bool Comprar(int i, int n)
        {
            if (n < 1 || !Aberto(i)) return false; double c = Custo(i, n); if (!(E.mana >= c)) return false;
            E.mana -= c; E.familiares[i] += n; return true;
        }

        // Melhorias
        public double Custo(DadoMelhoria m) { return m.sobe ? Math.Max(m.custo, (m.tipo == "global" ? 0.3 : 0.05) * ManaDoCirculo(Circulo)) : m.custo; }
        public bool Liberada(DadoMelhoria m)
        {
            foreach (var c in m.cond)
            {
                double tem = c.t == "feitico" ? E.feiticos[Feitico(c.id)] : c.t == "bestWave" ? E.recorde : c.t == "serie" ? E.serie : c.t == "trolls" ? E.trolls : c.t == "gosmas" ? E.gosmas : c.t == "sinfonias" ? E.sinfonias : c.t == "kills" ? E.abates : c.t == "toques" ? E.toques : c.t == "circulo" ? Circulo : c.t == "mana" ? E.manaTorre : E.familiares[_fam[c.id]];
                if (tem < c.n) return false;
            }
            return true;
        }
        public bool Comprar(DadoMelhoria m)
        {
            if (Tem(m.id) || !Liberada(m)) return false; double c = Custo(m); if (!(E.mana >= c)) return false;
            E.mana -= c; E.melhorias.Add(m.id); Recalcular(); return true;
        }

        // Toque no cristal: toques seguidos (menos de 0,6 s entre eles) somam combo, até ×2 com 50
        public double MultCombo { get { return 1 + 0.02 * Combo; } }
        public double Tocar(double agora)
        {
            Combo = agora - _ultimoToque < 0.6 ? Math.Min(50, Combo + 1) : 0; _ultimoToque = agora;
            double v = ManaPorToque * MultCombo; Ganhar(v); E.toques++; E.afinidade++; return v;
        }

        // Despertar: as runas crescem com o número de dígitos da mana; a primeira vez garante pelo menos 3
        public static double RunasDe(double mana) { double x = Math.Log10(Math.Max(1, mana)) - 6; return x <= 0 ? 0 : Math.Floor(Math.Pow(x, 3)); }
        public double RunasAoDespertar { get { double g = RunasDe(E.manaTorre); return g > 0 && E.despertares == 0 ? Math.Max(3, g) : g; } }
        public double ManaDaRuna(double n) { return Math.Pow(10, 6 + Math.Pow(n, 1.0 / 3)); }
        public bool Despertar()
        {
            double g = RunasAoDespertar; if (g <= 0) return false;
            Usar(new Estado { runas = E.runas + g, manaTotal = E.manaTotal, despertares = E.despertares + 1, afinidade = E.afinidade, recorde = E.recorde, abates = E.abates, trolls = E.trolls, gosmas = E.gosmas, liches = E.liches, sinfonias = E.sinfonias, serie = E.serie, luas = E.luas, luasVencidas = E.luasVencidas, luaEspera = E.luaEspera }); Combo = 0; return true;
        }

        // Com o jogo fechado os familiares rendem metade, por até 8 horas
        // ---------- batalha ----------
        public int Item(string id) { return Array.FindIndex(D.arsenal, a => a.id == id); }
        public int Feitico(string id) { return Array.FindIndex(D.feiticos, a => a.id == id); }
        public int NivelFeitico(string id) { return E.feiticos[Feitico(id)]; }
        /// <summary>Quanto vale uma melhoria da torre no nível dado (depois do nível "suave", cada um rende menos).</summary>
        public double Arsenal(int i, int nivel) { var a = D.arsenal[i]; return a.suave > 0 && nivel > a.suave ? a.cada * a.suave + a.cada2 * (nivel - a.suave) : a.cada * nivel; }
        double Arsenal(string id) { int i = Item(id); return Arsenal(i, E.arsenal[i]); }
        public bool HordasAbertas { get { return Circulo >= 2 || E.horda > 1; } }
        public double MultSerie { get { return 1 + (Tem("estandarte") ? 0.08 : 0.05) * Math.Min(10, E.serie); } }
        public double DanoDaTorre { get { double d = 3; for (int i = 0; i < E.familiares.Length; i++) d += E.familiares[i] * D.familiares[i].atk; return d * _dano * (1 + Arsenal("dano")) * Math.Sqrt(MultRunas); } }
        public double Rapidez { get { return 1 + Arsenal("cad"); } }
        public double PulosPorSegundo { get { return Math.Min(8, 1.2 * Rapidez); } }
        public double DanoDoRaio { get { return DanoDaTorre * Rapidez; } }
        public double DanoDosFeiticos { get { return DanoDaTorre * Math.Sqrt(Rapidez); } }
        public double DanoDoToque { get { return (5 + DanoDaTorre * 0.4) * (1 + Arsenal("toque")); } }
        public double Lentidao { get { return Math.Max(0.5, 1 - Arsenal("gelo")); } }
        public double Saque { get { return _saque * (1 + Arsenal("saque")); } }
        public double EscudoMax { get { return _escudo * (120 + 60 * Circulo) * (1 + Arsenal("muralha")); } }
        public double CustoArsenal(int i) { var a = D.arsenal[i]; return Math.Ceiling(a.custo * Math.Pow(a.cresce, E.arsenal[i])); }
        public bool ArsenalCheio(int i) { return D.arsenal[i].max > 0 && E.arsenal[i] >= D.arsenal[i].max; }
        public bool ComprarArsenal(int i) { if (ArsenalCheio(i) || !HordasAbertas) return false; double c = CustoArsenal(i); if (!(E.fragmentos >= c)) return false; E.fragmentos -= c; E.arsenal[i]++; return true; }
        public double CustoFeitico(int i) { var a = D.feiticos[i]; return Math.Ceiling(a.custo * Math.Pow(a.cresce, E.feiticos[i])); }
        public bool FeiticoCheio(int i) { return E.feiticos[i] >= D.feiticos[i].max; }
        public bool ComprarFeitico(int i) { if (FeiticoCheio(i) || !HordasAbertas) return false; double c = CustoFeitico(i); if (!(E.fragmentos >= c)) return false; E.fragmentos -= c; E.feiticos[i]++; return true; }
        // força e recarga de cada feitiço
        public static double Forca(int nivel) { return 1 + 0.35 * (nivel - 1); }
        public static double Golpe(string id) { switch (id) { case "fogo": return 5; case "raio": return 14; case "gelo": return 1.2; case "cadeia": return 6; case "vento": return 2; default: return 0; } }
        public double Recarga(int i, int nivel) { return Math.Max(4, D.feiticos[i].recarga * Math.Pow(0.97, Math.Max(0, nivel - 1))); }
        public double Cura(int nivel) { return Math.Min((Tem("cura2") ? 0.5 : 0.3) * Forca(nivel), 0.9); }
        public int Saltos(int nivel) { return 5 + (nivel - 1) / 2 + (Tem("tempestade") ? 3 : 0); }
        public double Congela { get { return Tem("gelo2") ? 10 : 6; } }
        public double Empurrao(int nivel) { return (0.18 + 0.02 * (nivel - 1)) * (Tem("ciclone") ? 1.5 : 1); }
        public double DanoDoFeitico(int i, int nivel) { string id = D.feiticos[i].id; return DanoDosFeiticos * Golpe(id) * (id == "vento" && Tem("ciclone") ? 3 : 1) * Forca(nivel); }

        // ---------- fora do jogo ----------
        public double Fora(double segundos) { if (segundos < 30) return 0; double v = ManaPorSegundo * Math.Min(segundos, 8 * 3600) * 0.5 * (1 + _fora); Ganhar(v); return v; }
    }
}
