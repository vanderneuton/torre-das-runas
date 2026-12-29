using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoSemente { public string id, nome, texto, precisa; public double segundos, custo; }
    [Serializable] public class DadoPeixe { public string id, nome, raridade, cor; public int estrelas; public double chance, minutos, tamanho, xp, fragmentos, producao; }
    [Serializable] public class DadoConstelacao { public string id, nome; public bool fecha; public float[] x, y; }
    [Serializable] public class DadoTarefa { public string id, texto, icone, cor; public int meta; }
    [Serializable] public class Canteiro { public string planta = ""; public double em, dura; }
    [Serializable] public class Jardim { public List<Canteiro> canteiros = new List<Canteiro>(); public int colheitas; public double bonusAte; }
    [Serializable] public class Poco { public double prox, desejoAte; public int moedas, desejos; }
    [Serializable] public class Tarefa { public string id = ""; public double meta, fez; public bool pego; }
    [Serializable] public class TarefasDoDia { public string dia = ""; public List<Tarefa> lista = new List<Tarefa>(); }

    /// <summary>Jardim de Ervas, Poço dos Desejos, pesca, constelações e tarefas do dia. Mesmas contas do jogo original. As horas são segundos desde 1970.</summary>
    public partial class Economia
    {
        double _pesca, _peixeEspera, _peixeNoAr, _peixeXp, _peixeFrag; double[] _peixeChance;
        void ZeraPesca() { _pesca = _peixeEspera = _peixeNoAr = _peixeXp = _peixeFrag = 1; _peixeChance = new double[D.peixes.Length]; for (int i = 0; i < _peixeChance.Length; i++) _peixeChance[i] = 1; }
        void MelhoraPesca(DadoMelhoria m)
        {
            switch (m.tipo) { case "fishmana": _pesca *= m.mult; break; case "fishfreq": _peixeEspera *= m.mult; break; case "fishair": _peixeNoAr *= m.mult; break; case "fishxp": _peixeXp *= m.mult; break; case "fishsh": _peixeFrag *= m.mult; break; case "fishrare": for (int i = 0; i < _peixeChance.Length; i++) _peixeChance[i] *= m.chances[i]; break; }
        }
        void AjeitaAtividades()
        {
            if (E.jardim == null) E.jardim = new Jardim(); if (E.jardim.canteiros == null) E.jardim.canteiros = new List<Canteiro>(); while (E.jardim.canteiros.Count < MaxCanteiros) E.jardim.canteiros.Add(new Canteiro()); foreach (var c in E.jardim.canteiros) if (c.planta == null || (c.planta != "" && Array.FindIndex(D.sementes, s => s.id == c.planta) < 0)) c.planta = "";
            if (E.poco == null) E.poco = new Poco(); if (E.tarefas == null) E.tarefas = new TarefasDoDia(); if (E.tarefas.lista == null) E.tarefas.lista = new List<Tarefa>(); E.tarefas.lista.RemoveAll(t => Array.FindIndex(D.tarefas, x => x.id == t.id) < 0); E.peixes = Cabe(E.peixes, D.peixes.Length); E.constelacoes = Cabe(E.constelacoes, D.constelacoes.Length);
        }
        // cada lugar abre quando a Expansão do Castelo chega até ele
        public bool JardimAberto { get { return Castelo >= 2; } }
        public bool PocoAberto { get { return Castelo >= 3; } }
        public bool LagoAberto { get { return Castelo >= 4; } }
        double ManaDeAgora { get { return ManaPorSegundo + ManaPorToque; } }
        double MultAtividades { get { return MultPesca * MultConstelacoes * MultJardim * MultPoco; } }

        // ---------- jardim: as plantas crescem mesmo com o jogo fechado ----------
        public const int MaxCanteiros = 6;
        public int Canteiros { get { int c = Circulo; return 3 + (c >= 7 ? 1 : 0) + (c >= 14 ? 1 : 0) + (E.despertares >= 1 ? 1 : 0); } }
        public double MultJardim { get { return E.jardim.bonusAte > Agora ? 1.5 : 1; } }
        public Canteiro CanteiroDe(int i) { return E.jardim.canteiros[i]; }
        public double Cresceu(int i) { var c = CanteiroDe(i); return c.planta == "" ? 0 : Math.Max(0, Math.Min(1, (Agora - c.em) / c.dura)); }
        public bool Pronta(int i) { return i < Canteiros && CanteiroDe(i).planta != "" && Cresceu(i) >= 1; }
        public int Prontas { get { int n = 0; for (int i = 0; i < MaxCanteiros; i++) if (Pronta(i)) n++; return n; } }
        public DadoSemente Semente(string id) { return Array.Find(D.sementes, s => s.id == id); }
        public bool SementeAberta(DadoSemente s) { return s.id == "cogu" ? Circulo >= 5 : s.id == "estrela" ? Circulo >= 10 : s.id == "lirio" ? E.despertares >= 1 : true; }
        public double CustoSemente(DadoSemente s) { return R.sementes > 0 ? 0 : Math.Max(50, ManaDeAgora * s.custo); }
        public double DuraSemente(DadoSemente s) { return Arredonda(s.segundos * (1 - 0.04 * Coracoes("elfica")) * (Tem("regador") ? 0.75 : 1)); }
        public bool Planta(int i, DadoSemente s)
        {
            if (!JardimAberto || i < 0 || i >= Canteiros || CanteiroDe(i).planta != "" || !SementeAberta(s)) return false; double c = CustoSemente(s); if (!(E.mana >= c)) return false;
            if (R.sementes > 0) R.sementes--; E.mana -= c; var p = CanteiroDe(i); p.planta = s.id; p.em = Agora; p.dura = DuraSemente(s); return true;
        }
        /// <summary>Colhe: devolve a mana, os Fragmentos e a experiência da raposa. Nulo se não está pronta.</summary>
        public double[] Colhe(int i, double fragmentosPorAbate)
        {
            if (!Pronta(i)) return null; string p = CanteiroDe(i).planta; bool adubo = Tem("adubo"); double m = ManaDeAgora * (adubo ? 2 : 1) * FxM("garden"), frag = 0, xp = 0; double v = m * (p == "luz" ? 480 : p == "cogu" ? 1800 : p == "estrela" ? 600 : 10800);
            if (p == "cogu") frag = Math.Ceiling((HordasAbertas ? fragmentosPorAbate : 2) * 15 * (adubo ? 2 : 1)); if (p == "estrela") E.jardim.bonusAte = Math.Max(E.jardim.bonusAte, Agora) + 1200;
            Ganhar(v); E.fragmentos += frag; if (p == "lirio") { Viu.lirios++; xp = 400 + 20 * NivelRaposa; GanhaXp(xp); } CanteiroDe(i).planta = ""; E.jardim.colheitas++; return new[] { v, frag, xp };
        }

        // ---------- Poço dos Desejos ----------
        public double MultPoco { get { return E.poco.desejoAte > Agora ? 2 : 1; } }
        public double FaltaPoco { get { return Math.Max(0, E.poco.prox - Agora); } }
        public double CustoMoeda { get { return Math.Max(10, ManaDeAgora * 60); } }
        public bool JogaMoeda() { double c = CustoMoeda; if (!PocoAberto || FaltaPoco > 0 || !(E.mana >= c)) return false; E.mana -= c; E.poco.prox = Agora + (Tem("moedaprata") ? 360 : 600); E.poco.moedas++; return true; }
        /// <summary>O que o poço devolve: tipo (desejo, fragmentos, raposa ou mana) e quanto.</summary>
        public string PremioDoPoco(double sorte, double sorte2, double fragmentosPorAbate, out double quanto, out int minutos)
        {
            bool f = Tem("fonte"); quanto = 0; minutos = 0; if (sorte < (f ? 0.05 : 0.02)) { E.poco.desejos++; E.poco.desejoAte = Math.Max(E.poco.desejoAte, Agora) + 300; return "desejo"; }
            if (sorte < 0.12 && HordasAbertas) { quanto = Math.Ceiling(fragmentosPorAbate * 6 * (f ? 1.5 : 1)); E.fragmentos += quanto; return "fragmentos"; }
            if (sorte < 0.18) { quanto = 60 + 6 * NivelRaposa; GanhaXp(quanto); return "raposa"; } minutos = 2 + (int)Math.Floor(sorte2 * 9); quanto = ManaDeAgora * (f ? 1.5 : 1) * FxM("well") * 60 * minutos; Ganhar(quanto); return "mana";
        }

        // ---------- pesca ----------
        public static readonly int[] MetasDoPeixe = { 10, 25, 50, 100 };
        public int MetasFeitas(int i) { int k = 0; foreach (int m in MetasDoPeixe) if (E.peixes[i] >= m) k++; return k; }
        public double MultPesca { get { double t = 0; for (int i = 0; i < D.peixes.Length; i++) t += D.peixes[i].producao * MetasFeitas(i); return 1 + t * FxM("fish"); } }
        public int Pescados { get { int t = 0; foreach (int n in E.peixes) t += n; return t; } }
        public double ChanceDoPeixe(int i) { return D.peixes[i].chance * (Tem("isca") && D.peixes[i].minutos >= 6 ? 2 : 1) * _peixeChance[i]; }
        public int SorteiaPeixe(double sorte) { double t = 0; for (int i = 0; i < D.peixes.Length; i++) t += ChanceDoPeixe(i); double r = sorte * t; for (int i = 0; i < D.peixes.Length; i++) { double w = ChanceDoPeixe(i); if (r < w) return i; r -= w; } return 0; }
        public double EsperaDoPeixe(double sorte) { return (5 + sorte * 9) * (Tem("vara") ? 0.6 : 1) * _peixeEspera; }
        public double PeixeNoAr { get { return 1.25 * _peixeNoAr; } }
        public double AlcanceDoToque { get { return Tem("pf_azul1") ? 1.35 : 1; } }
        /// <summary>Pesca o peixe i. Devolve a mana; dois: vieram dois de uma vez.</summary>
        public double Pesca(int i, double sorte, double fragmentosPorAbate, out bool dois)
        {
            var f = D.peixes[i]; dois = Tem("pf_azul3") && sorte < 0.25; int q = dois ? 2 : 1; bool abertas = HordasAbertas; double v = Math.Max(20, ManaDeAgora * (Tem("vara") ? 2 : 1) * _pesca * 60 * f.minutos) * q; Ganhar(v); E.peixes[i] += q; if (f.xp > 0) GanhaXp(f.xp * q * (f.id == "runa" ? _peixeXp : 1)); if (f.fragmentos > 0) E.fragmentos += Math.Ceiling((abertas ? fragmentosPorAbate : 2) * f.fragmentos * q * _peixeFrag); return v;
        }

        // ---------- constelações ----------
        public int ConstelacoesAchadas { get { int n = 0; foreach (int c in E.constelacoes) if (c > 0) n++; return n; } }
        public double MultConstelacoes { get { return 1 + 0.02 * ConstelacoesAchadas * FxM("const"); } }
        public double DuraConstelacao { get { return Tem("sextante") ? 40 : 25; } }
        /// <summary>Segundos até a próxima, depois de desenhar uma ou de deixar passar.</summary>
        public double ProximaConstelacao(bool desenhou, double sorte) { double b = desenhou ? 180 : 150; return (b + sorte * b) * (Tem("luneta") ? 0.5 : 1); }
        public double Desenha(int i) { E.constelacoes[i]++; E.constelacoesFeitas++; double v = ManaDeAgora * 60 * (1 + 0.1 * ConstelacoesAchadas) * (Tem("sextante") ? 3 : 1); Ganhar(v); return v; }

        // ---------- tarefas do dia: três por dia, as mesmas para o mesmo dia ----------
        /// <summary>O dia de hoje, "ano-mês-dia" sem zeros. Mercador: a tarefa dele só entra quando ele existir.</summary>
        public string Hoje = ""; public bool Mercador = true;
        public List<Tarefa> Tarefas
        {
            get
            {
                var T = E.tarefas; if (T.dia == Hoje || Hoje == "") return T.lista; uint h = 0; foreach (char c in Hoje) h = unchecked(h * 31 + c); var pode = new List<DadoTarefa>(); foreach (var d in D.tarefas) if (d.id == "kill" ? HordasAbertas : d.id == "rain" ? Circulo >= 1 : d.id == "mer" ? Mercador && Circulo >= 1 : true) pode.Add(d);
                T.dia = Hoje; T.lista = new List<Tarefa>(); while (T.lista.Count < 3 && pode.Count > 0) { h = unchecked((uint)(ulong)((double)h * 1103515245 + 12345)); int i = (int)(h % (uint)pode.Count); T.lista.Add(new Tarefa { id = pode[i].id, meta = pode[i].meta }); pode.RemoveAt(i); } return T.lista;
            }
        }
        public void Fez(string id, double n) { if (Hoje == "") return; foreach (var t in Tarefas) if (t.id == id && !t.pego) t.fez = Math.Min(t.meta, t.fez + n); }
        double VezesTarefa { get { return (Tem("diario") ? 3 : 1) * (1 + 0.5 * Nivel("diario2")) * (1 + Nivel("diario3")); } }
        public double PremioTarefa { get { return Math.Max(200, ManaPorSegundo * 600) * VezesTarefa * FxM("daily"); } }
        public double FragmentosTarefa { get { return HordasAbertas ? 10 + E.recorde * 2 : 0; } }
        public bool TarefaPronta { get { foreach (var t in Tarefas) if (!t.pego && t.fez >= t.meta) return true; return false; } }
        public bool RecebeTarefa(Tarefa t) { if (t.pego || t.fez < t.meta) return false; t.pego = true; Ganhar(PremioTarefa); E.fragmentos += FragmentosTarefa; if (Tarefas.TrueForAll(x => x.pego)) E.diasCompletos++; return true; }
    }
}
