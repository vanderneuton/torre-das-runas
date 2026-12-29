using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoTreino { public string id, nome, texto, icone, oque, cor; }
    [Serializable] public class DadoMelTreino { public string id, nome, texto, icone, cor, moeda, mostra; public string[] vale; public int max; public double custo, segundos, cresce; }
    /// <summary>Um treino do mago. As horas são segundos desde 1970. Zera no Despertar.</summary>
    [Serializable] public class Treino { public string id = ""; public int xp, nivel = 1, recorde, feitos; public double ate, pct, prox; }
    /// <summary>O prêmio das Runas de Memória. O recorde e a conta de treinos ficam no Despertar.</summary>
    [Serializable] public class Memoria { public double ate, vale = 1, prox; public int recorde, feitos; }

    /// <summary>Treinos do mago, suas melhorias e o Toque no Compasso. Mesmas contas do jogo original.</summary>
    public partial class Economia
    {
        public const int NivelMaxTreino = 6; double _esferas = 1;
        /// <summary>A hora de agora, em segundos desde 1970: os bônus dos treinos acabam por ela.</summary>
        public double Agora;
        static double Arredonda(double x) { return Math.Floor(x + 0.5); }
        void AjeitaTreinos()
        {
            if (E.treinos == null) E.treinos = new List<Treino>(); if (E.memoria == null) E.memoria = new Memoria(); if (E.memoria.vale < 1) E.memoria.vale = 1;
            E.treinoMelhorias = Cabe(E.treinoMelhorias, D.treinoMelhorias.Length); E.compassoMelhorias = Cabe(E.compassoMelhorias, D.compassoMelhorias.Length); Seguidas = 0; _batida = -9;
        }
        public Treino TreinoDe(string id) { foreach (var x in E.treinos) if (x.id == id) return x; var t = new Treino { id = id }; E.treinos.Add(t); return t; }
        int MelTreino(string id) { return E.treinoMelhorias[Array.FindIndex(D.treinoMelhorias, m => m.id == id)]; }
        int MelCompasso(string id) { return E.compassoMelhorias[Array.FindIndex(D.compassoMelhorias, m => m.id == id)]; }
        public static int XpDoTreino(int nivel) { return 9 + 6 * nivel; }
        /// <summary>0 no nível 1 e 1 no nível 6; a Mente Calma alivia.</summary>
        public double Dificuldade(string id) { return (TreinoDe(id).nivel - 1) / (double)(NivelMaxTreino - 1) - 0.15 * MelTreino("calma"); }
        /// <summary>Cada nível ganho em qualquer treino dá +2% de produção.</summary>
        public double MultTreinos { get { int n = 0; foreach (var t in E.treinos) n += Math.Max(0, t.nivel - 1); return 1 + 0.02 * n; } }
        public double PremioTreino(string id) { return (1 + 0.2 * (TreinoDe(id).nivel - 1)) * (1 + 0.25 * MelTreino("premio")); }
        public double DescansoTreino { get { return 600 - 180 * MelTreino("descanso"); } }
        /// <summary>Quanto o bônus de um treino está dando agora, em %.</summary>
        public double BonusTreino(string id) { foreach (var t in E.treinos) if (t.id == id) return t.ate > Agora ? t.pct : 0; return 0; }
        double TreinoMul(string id) { return 1 + BonusTreino(id) / 100; }
        public double MultMemoria { get { return E.memoria.ate > Agora ? E.memoria.vale : 1; } }
        public double FaltaDescanso(string id) { return Math.Max(0, (id == "mem" ? E.memoria.prox : TreinoDe(id).prox) - Agora); }
        public int GanhaXpTreino(string id, double q)
        {
            var s = TreinoDe(id); if (s.nivel >= NivelMaxTreino) return 0;
            int g = (int)Arredonda((1 + Arredonda(2 * Math.Max(0, Math.Min(1, q))) + MelTreino("foco")) * (1 + 0.25 * Nivel("mestretrn") + 0.25 * Nivel("disciplina")) * FxM("trnxp")); s.xp += g;
            while (s.nivel < NivelMaxTreino && s.xp >= XpDoTreino(s.nivel)) { s.xp -= XpDoTreino(s.nivel); s.nivel++; } if (s.nivel >= NivelMaxTreino) s.xp = 0; return g;
        }
        /// <summary>O prêmio de um treino, em %, para quem foi bem na parte q (0 a 1).</summary>
        public double PctTreino(string id, double q) { return Arredonda((id == "alqr" ? 15 + 60 * q : 20 + 80 * q) * PremioTreino(id)); }
        /// <summary>Quanto dura o bônus, em segundos.</summary>
        public double DuraTreino(string id, double q) { return (10 + 10 * q) * 60 * (Tem("tr_" + id + "6") ? 1.5 : 1); }
        /// <summary>Quantos segundos de produção vale cada esfera pega.</summary>
        public double SegundosPorEsfera { get { return 3 * PremioTreino("esf") * _esferas; } }

        /// <summary>Fecha um treino: experiência, descanso e prêmio. Devolve a mana ganha (Esferas) ou o bônus em %; 0 se não houve prêmio.</summary>
        public double TerminaTreino(string id, double q, int esferas)
        {
            q = Math.Max(0, Math.Min(1, q)); var s = TreinoDe(id); double pct = id == "esf" ? 0 : PctTreino(id, q), porEsfera = SegundosPorEsfera / 3, dura = DuraTreino(id, q); s.prox = Agora + DescansoTreino; s.feitos++; s.recorde = Math.Max(s.recorde, (int)Arredonda(q * 100)); GanhaXpTreino(id, q); if (q < 0.05) return 0;
            if (id == "esf") { double v = (ManaPorSegundo * 3 + ManaPorToque) * esferas * porEsfera; Ganhar(v); return v; }
            double tem = BonusTreino(id); if (pct >= tem) { s.pct = pct; s.ate = Math.Max(pct == tem ? s.ate : 0, Agora + dura); } return pct;
        }

        // ---------- Runas de Memória ----------
        public static double PctMemoria(int certas, int precisa) { return certas < 1 ? 0 : Arredonda(10 + 90 * Math.Min(1, certas / (double)precisa)); }
        public double PremioMemoria(int certas, int precisa) { return Arredonda(PctMemoria(certas, precisa) * PremioTreino("mem")); }
        /// <summary>Minutos do bônus.</summary>
        public double MinutosMemoria(int certas, int precisa) { return certas < 1 ? 0 : (10 + 20 * Math.Min(1, certas / (double)precisa)) * (Tem("mnemos") ? 1.5 : 1); }
        public double TerminaMemoria(int certas, int precisa)
        {
            var m = E.memoria; double pc = PremioMemoria(certas, precisa); m.prox = Agora + DescansoTreino; GanhaXpTreino("mem", certas / (double)precisa); if (certas < 1) return 0; m.feitos++; m.recorde = Math.Max(m.recorde, certas);
            double v = 1 + pc / 100, dura = MinutosMemoria(certas, precisa) * 60, tem = MultMemoria; if (v >= tem) { m.vale = v; m.ate = Math.Max(v == tem ? m.ate : 0, Agora + dura); } return pc;
        }

        // ---------- melhorias dos treinos e do compasso ----------
        public double CustoMelTreino(int i) { var u = D.treinoMelhorias[i]; double p = Math.Pow(u.cresce, E.treinoMelhorias[i]); return u.moeda == "i_mana" ? Math.Max(1e4, Math.Ceiling(Math.Max(ManaPorSegundo, 1) * u.segundos * p / 100) * 100) : Math.Ceiling(u.custo * p); }
        public bool ComprarMelTreino(int i)
        {
            var u = D.treinoMelhorias[i]; if (E.treinoMelhorias[i] >= u.max) return false; double c = CustoMelTreino(i); bool mana = u.moeda == "i_mana"; if (!((mana ? E.mana : E.fragmentos) >= c)) return false;
            if (mana) E.mana -= c; else E.fragmentos -= c; E.treinoMelhorias[i]++; return true;
        }
        public double CustoMelCompasso(int i) { var u = D.compassoMelhorias[i]; return Math.Ceiling(u.custo * Math.Pow(u.cresce, E.compassoMelhorias[i])); }
        public bool ComprarMelCompasso(int i) { if (E.compassoMelhorias[i] >= D.compassoMelhorias[i].max) return false; double c = CustoMelCompasso(i); if (!(E.mana >= c)) return false; E.mana -= c; E.compassoMelhorias[i]++; return true; }

        // ---------- Toque no Compasso: a gema pisca a cada 0,8 s ----------
        public const double Batida = 0.8; double _batida = -9;
        /// <summary>Batidas seguidas acertadas. Cada uma soma +10% ao bônus.</summary>
        public int Seguidas { get; private set; }
        public int MaxSeguidas { get { return 20 + 5 * MelCompasso("max"); } }
        public double JanelaCompasso { get { return 0.1 * (Tem("metronomo") ? 1.6 : 1); } }
        public double BonusCompasso { get { return Math.Min(MaxSeguidas, Seguidas) * 0.1; } }
        public static double LongeDaBatida(double agora) { double f = agora % Batida; return Math.Min(f, Batida - f); }
        public double SegundosDoGrande { get { return 6 * MaxSeguidas * (1 + 0.75 * MelCompasso("prize")); } }
        public double FragmentosDoGrande { get { return HordasAbertas ? Math.Ceiling((5 + 3 * MelCompasso("prize")) * (1 + E.recorde * 0.05)) : 0; } }
        /// <summary>Chamado depois do toque que rendeu v. Devolve quantas vezes o toque rendeu (0: fora do compasso).</summary>
        public double Compassa(double agora, double v)
        {
            if (LongeDaBatida(agora) > JanelaCompasso) { Seguidas = 0; return 0; }
            double b = Arredonda(agora / Batida); if (b != _batida) { Seguidas = b == _batida + 1 ? Seguidas + 1 : 1; _batida = b; if (Seguidas > E.maiorRitmo) E.maiorRitmo = Seguidas; }
            double r = (Tem("batuta") ? 5 : 3) * (1 + BonusCompasso); Ganhar(v * (r - 1)); E.compassos++; return r;
        }
        /// <summary>A sequência chegou ao máximo: devolve a mana e os Fragmentos do prêmio, ou nulo.</summary>
        public double[] GrandeCompasso() { if (Seguidas < MaxSeguidas) return null; var p = new[] { ManaPorSegundo * SegundosDoGrande + ManaPorToque * 60, FragmentosDoGrande }; Ganhar(p[0]); E.fragmentos += p[1]; E.grandes++; Seguidas = 0; _batida = -9; return p; }
        /// <summary>Uma batida que passou sem toque zera a sequência. Devolve se acabou de zerar.</summary>
        public bool PerdeCompasso(double agora) { if (Seguidas <= 0 || agora / Batida - _batida <= 1 + JanelaCompasso / Batida) return false; Seguidas = 0; return true; }
    }
}
