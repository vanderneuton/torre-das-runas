using System;

namespace TorreDasRunas
{
    /// <summary>Mundo vivo: o tempo que muda e o que ele rende, vagalumes, baús, Balão da Sorte, Eco Rúnico, Fenda das Sombras, Meteoro Rúnico e Nós de Ley.</summary>
    public partial class Economia
    {
        // ---------- o tempo ----------
        public string Clima { get; private set; } = "sol"; public bool Tempestade { get; private set; } public double FaltaClima = 150; public int LeysLigados { get; private set; }
        public double MultClima { get { switch (Clima) { case "chuva": return 1.1; case "arcoiris": return 1.25; case "neve": return 1.15; default: return 1; } } }
        public double MultLey { get { return LeysLigados > 0 ? 1 + PorLey * LeysLigados : 1; } }
        public string NomeDoClima { get { return Clima == "chuva" ? Tempestade ? "Tempestade" : "Chuva" : Clima == "nublado" ? "Nublado" : Clima == "arcoiris" ? "Arco-íris" : Clima == "neve" ? "Neve" : ""; } }
        /// <summary>Sol, nublado, chuva e arco-íris, nesta ordem. No verão de fim de ano, muita chuva vira neve. Devolve verdade quando o tempo virou.</summary>
        public bool PassaClima(double dt, bool escuro, Func<double> sorte)
        {
            FaltaClima -= dt; if (FaltaClima > 0) return false; string p = Clima == "sol" ? "nublado" : Clima == "nublado" ? "chuva" : Clima == "chuva" ? "arcoiris" : "sol"; bool inverno = Mes == 12 || Mes == 1; if (p == "chuva" && inverno && sorte() < 0.65) p = "neve"; if (p == "arcoiris" && escuro) p = "sol";
            PoeClima(p); double a, b; switch (p) { case "sol": a = 150; b = 260; break; case "nublado": a = 50; b = 80; break; case "chuva": a = 60; b = 100; break; case "neve": a = 110; b = 160; break; default: a = b = 60; break; }
            FaltaClima = a + sorte() * (b - a); Tempestade = p == "chuva" && sorte() < (Tem("tempestuoso") ? 0.6 : 0.35); if (p == "arcoiris") Viu.arcoIris++; return true;
        }
        public void PoeClima(string c, bool tempestade = false) { Clima = c; Tempestade = tempestade; }

        // ---------- prêmios ----------
        double Vale(double minimo, double segundos) { double v = Math.Max(minimo, ManaDeAgora * segundos); Ganhar(v); return v; }
        public double RaioNoCajado() { double v = Vale(10, 20); Viu.raios++; return v; } public double ChanceDoRaio { get { return Tem("pararaios") ? 0.5 : 0.25; } }
        public double PresenteDoBoneco() { double v = Vale(0, 180); Viu.neve++; return v; }
        public int CabemNoPote { get { return Tem("potevidro") ? 7 : 10; } }
        public double PegaVagalume() { double v = Vale(5, Tem("lanterna") ? 16 : 8); Viu.vagalumes++; return v; }
        public double EnchePote() { double v = Vale(0, Tem("lanterna") ? 120 : 60); Viu.potes++; return v; }

        // baú de madeira (0), prata (1) e ouro (2)
        public int ToquesDoBau { get { return Tem("chavemestra") ? 5 : 10; } } public double ProximoBau(double sorte) { return (360 + sorte * 240) * (Tem("faro") ? 0.6 : 1); }
        public static int QualBau(double sorte) { return sorte < 0.7 ? 0 : sorte - 0.7 < 0.25 ? 1 : 2; }
        /// <summary>Mana, xp da raposa, Fragmentos e a mana extra do baú de ouro.</summary>
        public double[] AbreBau(int qual, double fragmentosPorAbate)
        {
            double p = ManaDeAgora, v = Math.Max(30, p * (qual == 0 ? 60 : qual == 1 ? 180 : 600)), xp = qual == 0 ? 0 : qual == 1 ? 20 : 60, fr = qual == 2 && HordasAbertas ? Math.Ceiling(fragmentosPorAbate * 3) : 0, mais = qual == 2 ? p * 1800 : 0;
            Ganhar(v); if (xp > 0) GanhaXp(xp); E.fragmentos += fr; E.baus++; if (qual == 2) { Viu.bausDeOuro++; Ganhar(mais); } return new[] { v, xp, fr, mais };
        }
        public double DuraBalao { get { return Tem("ancora") ? 90 : 45; } }
        public double[] PegaBalao(double fragmentosPorAbate)
        {
            int k = Tem("ancora") ? 2 : 1; double v = Math.Max(50, ManaDeAgora * 120) * k, fr = HordasAbertas ? Math.Ceiling(fragmentosPorAbate * 0.5 * k) : 0; Ganhar(v); E.fragmentos += fr; GanhaXp(15 * k); Viu.baloes++; return new[] { v, 15 * k, fr };
        }

        // Eco Rúnico
        public int TamanhoDoEco { get { return 3 + Math.Min(3, Viu.ecos / 5); } } public double TempoDoEco { get { return Tem("diapasao") ? 20 : 12; } } public double ProximoEco(double sorte) { return (240 + sorte * 180) * (Tem("diapasao") ? 0.7 : 1); }
        public double CompletaEco(int n) { double v = Vale(20, 15 * n * (Tem("coro") ? 2 : 1)); Viu.ecos++; Viu.ecoMelhor = Math.Max(Viu.ecoMelhor, n); return v; }

        // Fenda das Sombras
        public double PassoDaSombra { get { return 1.6 * (Tem("espantalho") ? 0.65 : 1); } } int Exorcista { get { return Tem("exorcista") ? 2 : 1; } }
        public double DesfazSombra() { double v = Vale(5, 5 * Exorcista); Viu.sombras++; return v; }
        public double SelaFenda() { double v = Vale(50, 60 * Exorcista); Viu.fendas++; return v; }
        public double SombraRouba() { double v = Math.Min(E.mana * 0.02, ManaDeAgora * 30); if (!(v > 0)) return 0; E.mana -= v; return v; }

        // Meteoro Rúnico
        int VezesMeteoro { get { return Tem("chuvaestelar") ? 2 : 1; } } public double QuedaDoMeteoro { get { return 14 * (Tem("gravidade") ? 1.4 : 1); } } public int VidaDoMeteoro { get { return 12 + Math.Min(18, Viu.meteoros); } }
        public double ProximoMeteoro(double sorte) { return (420 + sorte * 300) * (Tem("chuvaestelar") ? 0.7 : 1); }
        public double BateNoMeteoro() { return Vale(1, 0.5 * VezesMeteoro); } public double ColheCratera() { return Vale(20, 10 * VezesMeteoro); }
        public double QuebraMeteoro() { double v = Vale(100, 45 * VezesMeteoro); Viu.meteoros++; return v; }

        // Nós de Ley
        public double EsperaLey { get { return Tem("raizley") ? 75 : 45; } } public double DuraLey { get { return Tem("raizley") ? 300 : 180; } } public int MaxLeys { get { return Tem("tramaley") ? 4 : 3; } } public double PorLey { get { return Tem("tramaley") ? 0.15 : 0.1; } }
        public void AncoraLey() { Viu.leys++; } public void LigaLeys(int n) { LeysLigados = n; Viu.leyMax = Math.Max(Viu.leyMax, n); }
    }
}
