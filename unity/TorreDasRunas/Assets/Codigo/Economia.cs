using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    // Dados que vêm de Resources/dados.json (tirados do jogo original por ferramentas/exportar.js)
    [Serializable] public class DadoFamiliar { public string id, nome, desc, cor; public double @base, mana; }
    [Serializable] public class Condicao { public string t, id; public double n; }
    [Serializable] public class DadoMelhoria { public string id, nome, desc, req, tipo; public double mult, soma, custo; public bool sobe; public string[] gens; public Condicao[] cond; }
    [Serializable] public class Dados { public DadoFamiliar[] familiares; public string[] circulos; public double crescimento; public DadoMelhoria[] melhorias; }

    /// <summary>O progresso guardado.</summary>
    [Serializable]
    public class Estado
    {
        public int versao = 1;
        public double mana, manaTorre, manaTotal, runas, toques, afinidade;
        public int despertares;
        public int[] familiares = new int[0];
        public List<string> melhorias = new List<string>();
        public long salvoEm; // segundos desde 1970
    }

    /// <summary>As contas do jogo, iguais às do original. Não usa nada do Unity, para poder ser testada fora dele.</summary>
    public class Economia
    {
        public readonly Dados D; public Estado E;
        readonly Dictionary<string, int> _fam = new Dictionary<string, int>();
        readonly HashSet<string> _tem = new HashSet<string>();
        double[] _multFam; double _global, _toque, _reso; bool _enxame;
        public int Combo { get; private set; } double _ultimoToque = -99;

        public Economia(Dados d, Estado e) { D = d; for (int i = 0; i < d.familiares.Length; i++) _fam[d.familiares[i].id] = i; Usar(e); }
        public void Usar(Estado e)
        {
            E = e; if (E.familiares == null || E.familiares.Length != D.familiares.Length) { var v = new int[D.familiares.Length]; if (E.familiares != null) Array.Copy(E.familiares, v, Math.Min(v.Length, E.familiares.Length)); E.familiares = v; }
            if (E.melhorias == null) E.melhorias = new List<string>();
            Recalcular();
        }
        public int Indice(string id) { return _fam[id]; }
        public bool Tem(string melhoria) { return _tem.Contains(melhoria); }

        void Recalcular()
        {
            _tem.Clear(); foreach (var m in E.melhorias) _tem.Add(m);
            _multFam = new double[D.familiares.Length]; for (int i = 0; i < _multFam.Length; i++) _multFam[i] = 1;
            _global = 1; _toque = 1; _reso = 0; _enxame = false;
            foreach (var m in D.melhorias)
            {
                if (!_tem.Contains(m.id)) continue;
                if (m.tipo == "global") _global *= m.mult;
                else if (m.tipo == "click") _toque *= m.mult;
                else if (m.tipo == "reso") _reso += m.soma;
                else if (m.tipo == "swarm") _enxame = true;
                else foreach (var g in m.gens) _multFam[_fam[g]] *= m.mult; // gen, look e pair
            }
        }

        // Círculos Estelares: cada um pede 10 vezes mais mana e dá +10% de produção
        public static double ManaDoCirculo(int n) { return n <= 0 ? 0 : 400 * Math.Pow(10, n - 1); }
        public int Circulo { get { int n = 0; while (n < 300 && E.manaTorre >= ManaDoCirculo(n + 1)) n++; return n; } }
        public string NomeDoCirculo { get { int c = Circulo; return c < D.circulos.Length ? D.circulos[c] : "Além das Estrelas"; } }
        public double MultRunas { get { return 1 + 0.05 * E.runas; } }
        public double MultGeral { get { return (1 + 0.1 * Circulo) * MultRunas * _global; } }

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
                double tem = c.t == "toques" ? E.toques : c.t == "circulo" ? Circulo : c.t == "mana" ? E.manaTorre : E.familiares[_fam[c.id]];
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
            Usar(new Estado { runas = E.runas + g, manaTotal = E.manaTotal, despertares = E.despertares + 1, afinidade = E.afinidade }); Combo = 0; return true;
        }

        // Com o jogo fechado os familiares rendem metade, por até 8 horas
        public double Fora(double segundos) { if (segundos < 30) return 0; double v = ManaPorSegundo * Math.Min(segundos, 8 * 3600) * 0.5; Ganhar(v); return v; }
    }
}
