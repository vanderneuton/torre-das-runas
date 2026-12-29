using System;
using System.Globalization;

namespace TorreDasRunas
{
    /// <summary>Números escritos do jeito do jogo: 1,5 mil, 12,34 mi, 3 quatri...</summary>
    public static class Numeros
    {
        static readonly string[] Suf = { "", " mil", " mi", " bi", " tri", " quatri", " quinti", " sexti", " septi", " octi", " noni", " deci", " undeci", " duodeci", " tredeci", " quatuordeci", " quindeci", " sexdeci", " septendeci", " octodeci", " novendeci", " viginti", " unviginti", " duoviginti", " treviginti", " quatuorviginti", " quinviginti", " sexviginti", " septenviginti", " octoviginti" };
        static readonly NumberFormatInfo Br = new NumberFormatInfo { NumberDecimalSeparator = ",", NumberGroupSeparator = "." };

        static string Casas(double v, int casas)
        {
            return Math.Round((decimal)v, casas, MidpointRounding.AwayFromZero).ToString(casas == 0 ? "#,0" : "#,0." + new string('#', casas), Br);
        }
        public static string Inteiro(double n) { if (Math.Abs(n) >= 1e15) return Fmt(n); return Casas(Math.Floor(n), 0); }
        public static string Fmt(double n)
        {
            if (double.IsNaN(n) || double.IsInfinity(n)) return "∞";
            if (n < 1000) return n < 10 && n % 1 != 0 ? Casas(n, 1) : Casas(Math.Floor(n), 0);
            int i = (int)Math.Floor(Math.Log10(n) / 3);
            if (i >= Suf.Length) return n.ToString("0.00e+0", CultureInfo.InvariantCulture).Replace('.', ',');
            double v = n / Math.Pow(1000, i);
            return Casas(v, v < 100 ? 2 : 1) + Suf[i];
        }
        public static string Fmt2(double n) { return n < 1000 ? Casas(n, n < 10 ? 2 : 1) : Fmt(n); }
        public static string Tempo(double seg)
        {
            long s = (long)Math.Max(0, Math.Min(seg, 1e15)), h = s / 3600, m = s % 3600 / 60;
            return h > 0 ? h + "h " + m + "min" : m > 0 ? m + "min " + s % 60 + "s" : s % 60 + "s";
        }
    }
}
