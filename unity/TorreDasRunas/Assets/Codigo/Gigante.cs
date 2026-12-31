using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class PedidoDoGigante { public string id = ""; public int n; }
    /// <summary>O gigante visitante. Horas em segundos desde 1970: ele anda mesmo com o jogo fechado.</summary>
    [Serializable] public class Visita { public double saiu, chega, volta; public int trocas; public List<PedidoDoGigante> pedidos = new List<PedidoDoGigante>(); }

    // O Colosso da Montanha é amigo: anda das montanhas até a torre em 2 dias, faz 3 pedidos no caminho e, quando chega, troca um presente. Nada se perde
    public partial class Economia
    {
        public const double GiganteAnda = 48 * 3600, GiganteDescansa = 72 * 3600;
        Visita V { get { var v = E.gigante ?? (E.gigante = new Visita()); if (v.pedidos == null) v.pedidos = new List<PedidoDoGigante>(); return v; } }
        public bool TemGigante { get { return V.chega > 0; } }
        public bool GiganteChegou { get { return TemGigante && Agora >= V.chega; } }
        public double FaltaGigante { get { return Math.Max(0, V.chega - Agora); } }
        /// <summary>0 nas montanhas, 1 na frente da torre.</summary>
        public double CaminhoDoGigante { get { return TemGigante ? Math.Max(0, Math.Min(1, (Agora - V.saiu) / Math.Max(1, V.chega - V.saiu))) : 0; } }
        public bool HoraDoGigante { get { return HordasAbertas && !TemGigante && Agora >= V.volta; } }
        public static int MetaDoGigante(string id) { switch (id) { case "peixe": return 3; case "duelo": return 1; default: return 2; } }
        public static string PedeOGigante(string id, bool curto) { switch (id) { case "peixe": return curto ? "Peixes" : "pescar 3 peixes"; case "duelo": return curto ? "Duelo" : "vencer 1 duelo"; case "treino": return curto ? "Treinos" : "fazer 2 treinos"; default: return curto ? "Hordas" : "vencer 2 hordas"; } }
        public void ChamaGigante()
        {
            V.saiu = Agora; V.chega = Agora + GiganteAnda; V.volta = 0; V.pedidos.Clear(); // só pede o que dá para fazer: peixe, com o lago aberto
            foreach (var id in LagoAberto ? new[] { "horda", "peixe", "treino" } : new[] { "horda", "treino", "duelo" }) V.pedidos.Add(new PedidoDoGigante { id = id });
        }
        public List<PedidoDoGigante> PedidosDoGigante { get { return V.pedidos; } }
        public int PedidosProntos { get { int n = 0; foreach (var p in V.pedidos) if (p.n >= MetaDoGigante(p.id)) n++; return n; } }
        /// <summary>Conta uma coisa feita. Devolve se o pedido acabou de ficar pronto.</summary>
        public bool FezParaOGigante(string id) { if (!TemGigante || GiganteChegou) return false; var p = V.pedidos.Find(x => x.id == id); int m = MetaDoGigante(id); if (p == null || p.n >= m) return false; return ++p.n >= m; }
        /// <summary>Quanto vale cada troca (mana, Fragmentos, mana, runas). A de número n pede n pedidos prontos.</summary>
        public double TrocaDoGigante(int i, double fragmentosPorAbate) { double p = ManaDeAgora; switch (i) { case 0: return Math.Max(50, p * 600); case 1: return Math.Ceiling((HordasAbertas ? fragmentosPorAbate : 2) * 25); case 2: return Math.Max(200, p * 10800); default: return 5; } }
        public double Troca(int i, double fragmentosPorAbate)
        {
            if (!GiganteChegou || i < 0 || i > 3 || PedidosProntos < i) return 0; double v = TrocaDoGigante(i, fragmentosPorAbate); if (i == 1) E.fragmentos += v; else if (i == 3) E.runas += v; else Ganhar(v);
            V.trocas++; V.chega = V.saiu = 0; V.volta = Agora + GiganteDescansa; V.pedidos.Clear(); return v;
        }
    }
}
