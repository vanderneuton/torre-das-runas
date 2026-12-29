using System;

namespace TorreDasRunas
{
    /// <summary>Contas dos cometas, da Fúria Arcana e da Chuva de Mana, iguais às do jogo original.</summary>
    public partial class Economia
    {
        public double ChuvaFalta { get; private set; } public double ChuvaDura { get; private set; } = 1;
        public double MultFuria { get { return E.furiaFalta > 0 ? E.furia : 1; } }
        public double MultChuva { get { return ChuvaFalta > 0 ? (Tem("ceugen") ? 8 : 5) + 2 * Nivel("chuva") : 1; } }
        /// <summary>Segundos até o próximo cometa.</summary>
        public double ProximoCometa(double sorte)
        {
            double f = 1; foreach (var id in new[] { "cometa1", "and8", "cir9" }) if (Tem(id)) f *= 0.7; f *= 1 - 0.08 * Nivel("astros"); return (55 + sorte * 80) * f / FxM("cometF") / Bencaos("comet");
        }
        /// <summary>Metade das vezes o cometa dá mana (devolve quanto); na outra metade começa a Fúria Arcana (devolve 0).</summary>
        public double PegaCometa(double sorte)
        {
            E.cometas++; Fez("comet", 1); if (sorte < 0.5) { double v = Math.Max(Math.Max(ManaPorSegundo * 90, ManaPorToque * 40), 25) * M("cauda", 0.3) * FxM("comet"); Ganhar(v); return v; }
            E.pocao = false; E.furia = Tem("cauda2") ? 10 : 7; E.furiaFalta = E.furiaDura = Math.Floor((Tem("cauda") ? 40 : 25) * (1 + Math.Min(Reliquia("fury"), 1)) * M("rastro", 0.2) + 0.5); return 0;
        }
        public void ComecaChuva() { E.chuvas++; Fez("rain", 1); ChuvaFalta = ChuvaDura = 20 + 4 * Nivel("astros") + 3 * Nivel("garoa") + FxA("rainS"); }
        public void AcabaChuva() { ChuvaFalta = 0; }
        /// <summary>Passa o tempo dos bônus. Depois de um tempo fora, chamar antes de contar a mana.</summary>
        public void PassaBonus(double dt) { if (E.furiaFalta > 0) E.furiaFalta = Math.Max(0, E.furiaFalta - dt); if (ChuvaFalta > 0) ChuvaFalta = Math.Max(0, ChuvaFalta - dt); }
    }
}
