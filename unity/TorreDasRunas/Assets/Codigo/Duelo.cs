using System;

namespace TorreDasRunas
{
    /// <summary>Contas do Duelo Arcano: quanto cada toque empurra, a força do rival e o prêmio, iguais às do jogo original.</summary>
    public partial class Economia
    {
        public double EmpurraoDoDuelo { get { return 0.06 * (Tem("esgrima") ? 1.5 : 1); } }
        /// <summary>Quanto o rival empurra por segundo; cresce a cada vitória.</summary>
        public double ForcaDoRival { get { return Math.Min(0.55, 0.2 + 0.01 * E.rival); } }
        /// <summary>Segundos de dia até o próximo duelo.</summary>
        public double ProximoDuelo(double sorte) { return (70 + sorte * 60) * (Tem("campeao") ? 0.7 : 1); }
        public double VenceDuelo() { double v = Math.Max(50, (ManaPorSegundo + ManaPorToque) * 25 * (1 + 0.05 * E.rival) * (Tem("campeao") ? 2 : 1)); Ganhar(v); E.duelos++; E.rival++; return v; }
        public void PerdeDuelo() { E.duelosPerdidos++; }
    }
}
