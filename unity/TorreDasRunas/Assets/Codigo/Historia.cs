using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class PaginaDoLivro { public int horda, marco; public string texto, quem; }
    [Serializable] public class CapituloDoLivro { public string titulo, quem; public PaginaDoLivro[] paginas; }
    [Serializable] public class LivroDaTorre { public CapituloDoLivro[] capitulos; }
    /// <summary>O que já voltou do livro: quantas páginas e quais foram lidas. Fica no Despertar.</summary>
    [Serializable] public class MeuLivro { public int achadas; public List<int> lidas = new List<int>(); }

    /// <summary>História da Torre: um livro que a Névoa apagou. A tinta volta em ordem, uma página por horda vencida ou Despertar, quando a condição da próxima já foi cumprida.</summary>
    public partial class Economia
    {
        /// <summary>A página em que o mago escuta o nome do cavaleiro; até lá ele aparece borrado.</summary>
        public const int PaginaDoNome = 16;
        LivroDaTorre _livroDaTorre; public readonly List<PaginaDoLivro> Paginas = new List<PaginaDoLivro>(); public readonly List<int> CapituloDa = new List<int>();
        /// <summary>A página que voltou agora e ainda não foi avisada (-1 = nenhuma).</summary>
        public int PaginaNova = -1;
        public LivroDaTorre OLivro { get { return _livroDaTorre; } set { _livroDaTorre = value; Paginas.Clear(); CapituloDa.Clear(); if (value == null) return; for (int c = 0; c < value.capitulos.Length; c++) foreach (var p in value.capitulos[c].paginas) { Paginas.Add(p); CapituloDa.Add(c); } } }
        public MeuLivro MeuLivro { get { var m = E.livro ?? (E.livro = new MeuLivro()); if (m.lidas == null) m.lidas = new List<int>(); return m; } }
        public int PaginasAchadas { get { return Math.Min(MeuLivro.achadas, Paginas.Count); } }
        public bool Leu(int p) { return MeuLivro.lidas.Contains(p); }
        public bool SabeONome { get { return Leu(PaginaDoNome); } }
        public int PrimeiraDoCapitulo(int c) { return CapituloDa.IndexOf(c); }
        public bool LeuCapitulo(int c) { for (int i = 0; i < Paginas.Count; i++) if (CapituloDa[i] == c && !Leu(i)) return false; return true; }
        /// <summary>Quantas páginas já voltaram e ainda não foram lidas.</summary>
        public int PorLer { get { int n = 0; for (int i = 0; i < PaginasAchadas; i++) if (!Leu(i)) n++; return n; } }
        /// <summary>Quanto falta para a tinta desta página voltar, de 0 a 1.</summary>
        public double PertoDaPagina(int p) { var q = Paginas[p]; return Math.Min(1, q.horda > 0 ? (double)E.recorde / q.horda : (double)Marco / q.marco); }
        public string PedidoDaPagina(int p) { var q = Paginas[p]; return q.horda > 0 ? "Vença a horda " + q.horda : "Abra o Marco " + q.marco + " da Árvore Rúnica"; }
        /// <summary>Chamado a cada horda vencida e ao Despertar: a próxima página volta se a condição dela já foi cumprida.</summary>
        public bool VoltaPagina() { int n = PaginasAchadas; if (n >= Paginas.Count || PertoDaPagina(n) < 1) return false; MeuLivro.achadas = n + 1; PaginaNova = n; return true; }
        /// <summary>Marca a página como lida. Devolve os Fragmentos ganhos se um capítulo inteiro foi lido agora.</summary>
        public double LePagina(int p, double porAbate) { if (p < 0 || p >= PaginasAchadas || Leu(p)) return 0; MeuLivro.lidas.Add(p); if (!LeuCapitulo(CapituloDa[p])) return 0; double f = PremioDoCapitulo(porAbate); E.fragmentos += f; return f; }
        public double PremioDoCapitulo(double porAbate) { return Math.Ceiling(porAbate * 15 * Saque); }
    }
}
