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

    /// <summary>Treinos do mago, suas melhorias e o Combo do Cajado. As contas dos treinos são as do jogo original.</summary>
    public partial class Economia
    {
        public const int NivelMaxTreino = 6; double _esferas = 1;
        /// <summary>A hora de agora, em segundos desde 1970: os bônus dos treinos acabam por ela.</summary>
        public double Agora;
        /// <summary>O treino Esferas de Mana saiu do jogo: as melhorias dele não aparecem mais (o que já foi comprado e os níveis ganhos continuam valendo até o Despertar).</summary>
        public static bool Saiu(DadoMelhoria m) { return m.id.StartsWith("tr_esf", StringComparison.Ordinal) || m.tipo == "rift" || m.tipo == "ley"; }
        /// <summary>Conquistas da Fenda das Sombras e dos Nós de Ley, que saíram do jogo. O bônus de quem já tinha ganho continua valendo.</summary>
        public static bool Saiu(DadoConquista c) { return c.meta.t == "rifts" || c.meta.t == "wisps" || c.meta.t == "leys" || c.meta.t == "leyMax"; }
        static double Arredonda(double x) { return Math.Floor(x + 0.5); }
        void AjeitaTreinos()
        {
            if (E.treinos == null) E.treinos = new List<Treino>(); if (E.memoria == null) E.memoria = new Memoria(); if (E.memoria.vale < 1) E.memoria.vale = 1;
            E.treinoMelhorias = Cabe(E.treinoMelhorias, D.treinoMelhorias.Length); E.compassoMelhorias = Cabe(E.compassoMelhorias, D.compassoMelhorias.Length); Seguidas = 0; _comboEm = _descansaAte = -99;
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

        // ---------- melhorias dos treinos e do combo ----------
        public double CustoMelTreino(int i) { var u = D.treinoMelhorias[i]; double p = Math.Pow(u.cresce, E.treinoMelhorias[i]); return u.moeda == "i_mana" ? Math.Max(1e4, Math.Ceiling(Math.Max(ManaPorSegundo, 1) * u.segundos * p / 100) * 100) : Math.Ceiling(u.custo * p); }
        public bool ComprarMelTreino(int i)
        {
            var u = D.treinoMelhorias[i]; if (E.treinoMelhorias[i] >= u.max) return false; double c = CustoMelTreino(i); bool mana = u.moeda == "i_mana"; if (!((mana ? E.mana : E.fragmentos) >= c)) return false;
            if (mana) E.mana -= c; else E.fragmentos -= c; E.treinoMelhorias[i]++; return true;
        }
        public double CustoMelCompasso(int i) { var u = D.compassoMelhorias[i]; return Math.Ceiling(u.custo * Math.Pow(u.cresce, E.compassoMelhorias[i])); }
        public bool ComprarMelCompasso(int i) { if (E.compassoMelhorias[i] >= D.compassoMelhorias[i].max) return false; double c = CustoMelCompasso(i); if (!(E.mana >= c)) return false; E.mana -= c; E.compassoMelhorias[i]++; return true; }

        // ---------- Combo do Cajado: tocar sem parar até o combo encher dá um prêmio; depois o cajado descansa um pouco ----------
        double _comboEm = -99, _descansaAte = -99;
        /// <summary>Toques seguidos rumo ao prêmio.</summary>
        public int Seguidas { get; private set; }
        /// <summary>Tamanho do combo: 50, 75 com o Ritmo Arcano, 100 com o Transe Rúnico.</summary>
        public int MaxSeguidas { get { return ComboMax; } }
        public double DescansoDoCombo { get { return 30 - 4 * MelCompasso("max"); } }
        public double SegundosDoGrande { get { return 1.8 * MaxSeguidas * (1 + 0.75 * MelCompasso("prize")) * (Tem("batuta") ? 2 : 1); } }
        public double ManaDoGrande { get { return ManaPorSegundo * SegundosDoGrande + ManaPorToque * 60; } }
        public double FragmentosDoGrande { get { return HordasAbertas ? Math.Ceiling((5 + 3 * MelCompasso("prize")) * (1 + E.recorde * 0.05)) : 0; } }
        /// <summary>Segundos até o cajado aceitar outro combo.</summary>
        public double FaltaDoCombo(double agora) { return Math.Max(0, _descansaAte - agora); }
        /// <summary>Quanto ainda dá para esperar antes de perder o combo (1 = acabou de tocar, 0 = perdeu).</summary>
        public double RestoDoCombo(double agora) { return Seguidas > 0 ? Math.Max(0, 1 - (agora - _comboEm) / JanelaDoCombo) : 0; }
        /// <summary>Soma um toque ao combo e devolve quantos já foram (0: o cajado descansa).</summary>
        public int SomaCombo(double agora) { if (FaltaDoCombo(agora) > 0) return 0; PerdeCombo(agora); Seguidas++; _comboEm = agora; if (Seguidas > E.maiorRitmo) E.maiorRitmo = Seguidas; return Seguidas; }
        /// <summary>O combo encheu: devolve a mana e os Fragmentos do prêmio, ou nulo.</summary>
        public double[] ComboCompleto(double agora) { if (Seguidas < MaxSeguidas) return null; var p = new[] { ManaDoGrande, FragmentosDoGrande }; Ganhar(p[0]); E.fragmentos += p[1]; E.grandes++; Seguidas = 0; _descansaAte = agora + DescansoDoCombo; return p; }
        /// <summary>Ficar sem tocar zera o combo. Devolve se acabou de zerar.</summary>
        public bool PerdeCombo(double agora) { if (Seguidas <= 0 || agora - _comboEm < JanelaDoCombo) return false; Seguidas = 0; return true; }
    }
}
