using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoFesta { public string id, nome, um, item, cor, brilho, como; public int meta, metade; }
    /// <summary>O que foi feito numa festa: a contagem é da temporada, o recorde libera as roupas.</summary>
    [Serializable] public class Festa { public int ano, n, max, total; public bool aviso; }

    /// <summary>Carnaval, Páscoa, São João, Dia das Bruxas e Natal, nas datas de verdade.</summary>
    public partial class Economia
    {
        public const double BonusDaFesta = 0.10; DateTime _dia;
        /// <summary>Qual festa está acontecendo (-1: nenhuma).</summary>
        public int FestaAgora { get; private set; } = -1;
        void AjeitaFestas() { if (E.festas == null) E.festas = new List<Festa>(); while (E.festas.Count < D.festas.Length) E.festas.Add(new Festa()); }
        public int QualFesta(string id) { return Array.FindIndex(D.festas, f => f.id == id); }
        /// <summary>Domingo de Páscoa (conta de Meeus).</summary>
        public static DateTime Pascoa(int y)
        {
            int a = y % 19, b = y / 100, c = y % 100, d = b / 4, e = b % 4, g = (8 * b + 13) / 25, h = (19 * a + b - d - g + 15) % 30, i = c / 4, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451, n = h + l - 7 * m + 114; return new DateTime(y, n / 31, n % 31 + 1);
        }
        public static void DatasDaFesta(string id, int y, out DateTime de, out DateTime ate)
        {
            switch (id) { case "carnaval": de = Pascoa(y).AddDays(-57); ate = Pascoa(y).AddDays(-46); break; case "pascoa": de = Pascoa(y).AddDays(-7); ate = Pascoa(y).AddDays(3); break; case "saojoao": de = new DateTime(y, 6, 12); ate = new DateTime(y, 6, 30); break; case "bruxas": de = new DateTime(y, 10, 20); ate = new DateTime(y, 11, 2); break; default: de = new DateTime(y, 12, 1); ate = new DateTime(y + 1, 1, 6); break; }
        }
        public void MudaDia(DateTime hoje) { _dia = hoje.Date; FestaAgora = Array.FindIndex(D.festas, f => EmFesta(f.id)); }
        bool EmFesta(string id) { if (id == "natal") return _dia.Month == 12 || (_dia.Month == 1 && _dia.Day <= 6); DatasDaFesta(id, _dia.Year, out var a, out var b); return _dia >= a && _dia <= b; }
        /// <summary>A próxima vez desta festa e quantos dias faltam.</summary>
        public int ProximaFesta(int i, out DateTime de, out DateTime ate) { DatasDaFesta(D.festas[i].id, _dia.Year, out de, out ate); if (de <= _dia) DatasDaFesta(D.festas[i].id, _dia.Year + 1, out de, out ate); return (int)Math.Round((de - _dia).TotalDays); }
        int Temporada(int i) { return D.festas[i].id == "natal" && _dia.Month != 12 ? _dia.Year - 1 : _dia.Year; }
        public DateTime FimDaFesta(int i) { DatasDaFesta(D.festas[i].id, Temporada(i), out _, out var b); return b; }
        public Festa FestaDe(int i) { var f = E.festas[i]; if (f.ano != Temporada(i)) { f.ano = Temporada(i); f.n = 0; f.aviso = false; } return f; }
        double MultFestas { get { int i = FestaAgora; if (i < 0 || E.festas[i].ano != Temporada(i)) return 1; var d = D.festas[i]; int n = E.festas[i].n; return d.id == "natal" ? 1 + 0.01 * n : 1 + BonusDaFesta * Math.Min(1, n / (double)d.meta); } }
        public double BonusAgora { get { return MultFestas - 1; } }
        /// <summary>Pegou uma máscara, um ovo, um doce, uma bola ou soltou um balão. Devolve a mana ganha.</summary>
        public double PegaFesta(int i)
        {
            var d = D.festas[i]; var f = FestaDe(i); if (d.id == "natal") { f.n = Math.Min(d.meta, f.n + 1); f.max = Math.Max(f.max, f.n); f.total++; double b = Math.Max(10, (ManaPorSegundo + ManaPorToque) * 30 * (Tem("festao") ? 2 : 1)); Ganhar(b); return b; }
            f.n = Math.Min(d.meta, f.n + 1); f.max = Math.Max(f.max, f.n); f.total++; double v = Math.Max(10, (ManaPorSegundo + ManaPorToque) * (d.id == "saojoao" ? 30 : 10)); Ganhar(v); return v;
        }
        /// <summary>Segundos até a próxima bola de Natal aparecer.</summary>
        public double ProximaBola(double sorte) { return (Tem("festao") ? 70 : 120) + sorte * 80; }
    }
}
