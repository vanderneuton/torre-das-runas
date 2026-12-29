using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoVila { public string id, nome, cor, brilho, manda, traz, obra; }
    [Serializable] public class DadoPedido { public string id, texto; public int n; }
    [Serializable] public class DadoReino { public string id, nome, cor, brilho, pedido; public int n; public string[] missoes, ajudas; }
    /// <summary>Um vilarejo: nível, carroças na porta, pedidos atendidos e o pedido de agora. As horas são segundos desde 1970.</summary>
    [Serializable] public class Vila { public int nivel, carrocas, feitos; public double desde, desdePedido, proximo, troca; public string pedido = ""; }
    [Serializable] public class Amizade { public int coracoes; public bool mana, fragmentos; public double desde = -1; }
    [Serializable] public class ReinoVivo { public List<Vila> vilas = new List<Vila>(); public List<Amizade> amigos = new List<Amizade>(); public int flechas, sementes, torres, cargas; public bool visto, vistoReinos, vistoFortaleza; }

    /// <summary>Reino Vivo: os três vilarejos, a amizade com os três reinos e a Fortaleza Sombria. Mesmas contas do jogo original; nada volta atrás no Despertar.</summary>
    public partial class Economia
    {
        public const int CirculoDoReino = 8, VilaMax = 5, AmizadeMax = 5, FlechasMax = 60, TorresMax = 5; public const double FlechaCada = 5;
        static readonly double[] VilaSeg = { 300, 1800, 5400, 10800, 21600 }, VilaMin = { 0, 28, 24, 20, 16, 12 }, AmigoSeg = { 3600, 7200, 14400, 21600, 36000 }, AmigoFrag = { 30, 60, 100, 150, 220 }; static readonly int[] VilaPede = { 0, 0, 1, 3, 5 };
        public ReinoVivo R { get { return E.reino; } }
        void AjeitaReino()
        {
            if (E.reino == null) E.reino = new ReinoVivo(); if (R.vilas == null) R.vilas = new List<Vila>(); if (R.amigos == null) R.amigos = new List<Amizade>(); while (R.vilas.Count < D.vilas.Length) R.vilas.Add(new Vila()); while (R.amigos.Count < D.reinos.Length) R.amigos.Add(new Amizade());
            foreach (var v in R.vilas) { v.nivel = Math.Max(0, Math.Min(VilaMax, v.nivel)); if (v.pedido == null || Pedido(v.pedido) == null) v.pedido = ""; }
        }
        public DadoPedido Pedido(string id) { return Array.Find(D.pedidos, p => p.id == id); }
        // quanto já foi feito de cada coisa pedida, desde sempre
        double Contado(string id) { switch (id) { case "peixe": return Pescados; case "planta": return E.jardim.colheitas; case "horda": return E.abates; case "cometa": return E.cometas; case "raposa": return E.raposa.alimentada; default: return E.baus; } }
        public bool PedidoPode(string id) { return id == "peixe" ? LagoAberto : id == "planta" ? JardimAberto : id == "horda" ? HordasAbertas : true; }

        // ---------- vilarejos ----------
        public int Vilarejo(string id) { return Array.FindIndex(D.vilas, v => v.id == id); }
        bool NoCirculo { get { return Circulo + 1 >= CirculoDoReino; } } public bool ReinoAlcanca { get { return NoCirculo; } }
        public bool ReinoAberto { get { return NoCirculo || R.vilas.Exists(v => v.nivel > 0); } }
        public static int CargaMax(int nivel) { return nivel >= VilaMax ? 4 : 3; }
        public double CustoDaVila(int i) { int n = R.vilas[i].nivel; return Math.Max(1000, ManaDeAgora * (n < VilaMax ? VilaSeg[n] : 0)); }
        /// <summary>O que falta para o vilarejo crescer, além da mana. Vazio: pode; "max": já está completo.</summary>
        public string FaltaNaVila(int i) { var v = R.vilas[i]; if (v.nivel >= VilaMax) return "max"; if (!NoCirculo) return "Abre no Círculo Estelar " + CirculoDoReino; int f = VilaPede[v.nivel] - v.feitos; return f > 0 ? "Atenda mais " + f + " pedido" + (f > 1 ? "s" : "") : ""; }
        public double EsperaDaCarroca(int i) { var v = R.vilas[i]; return Math.Max(1, v.desde + VilaMin[v.nivel] * 60 - Agora); }
        public bool CresceVila(int i)
        {
            double c = CustoDaVila(i); if (FaltaNaVila(i) != "" || !(E.mana >= c)) return false; E.mana -= c; var v = R.vilas[i]; if (++v.nivel == 1) { v.desde = Agora; v.carrocas = 1; v.proximo = Agora + 20; } return true;
        }
        /// <summary>Conta as carroças e os pedidos que chegaram, também com o jogo fechado.</summary>
        public void PassaReino(Func<double> sorte)
        {
            for (int i = 0; i < R.vilas.Count; i++)
            {
                var v = R.vilas[i]; if (v.nivel < 1) continue; double s = VilaMin[v.nivel] * 60; int mx = CargaMax(v.nivel); if (v.desde <= 0 || v.desde > Agora) v.desde = Agora;
                if (v.carrocas >= mx) v.desde = Agora; else { double k = Math.Floor((Agora - v.desde) / s); if (k > 0) { v.carrocas = (int)Math.Min(mx, v.carrocas + k); v.desde = v.carrocas >= mx ? Agora : v.desde + k * s; } }
                if (v.pedido == "" && Agora >= v.proximo) Pede(i, "", sorte()); if (v.pedido != "" && Contado(v.pedido) < v.desdePedido) v.desdePedido = Contado(v.pedido);
            }
        }
        void Pede(int i, string menos, double sorte)
        {
            var l = new List<DadoPedido>(); foreach (var p in D.pedidos) if (PedidoPode(p.id) && p.id != menos) l.Add(p); var l2 = l.FindAll(p => !R.vilas.Exists(v => v.nivel > 0 && v.pedido == p.id)); if (l2.Count > 0) l = l2; if (l.Count == 0) return;
            var x = l[(int)Math.Floor(sorte * l.Count)]; R.vilas[i].pedido = x.id; R.vilas[i].desdePedido = Contado(x.id);
        }
        public int FeitoDoPedido(int i) { var v = R.vilas[i]; return v.pedido == "" ? 0 : (int)Math.Max(0, Math.Min(Pedido(v.pedido).n, Contado(v.pedido) - v.desdePedido)); }
        public bool PedidoPronto(int i) { var v = R.vilas[i]; return v.pedido != "" && FeitoDoPedido(i) >= Pedido(v.pedido).n; }
        public bool ReinoAvisa { get { if (!ReinoAberto) return false; for (int i = 0; i < R.vilas.Count; i++) if (R.vilas[i].carrocas > 0 || PedidoPronto(i)) return true; return false; } }
        /// <summary>Recebe q cargas do vilarejo e devolve os textos do que chegou.</summary>
        List<string> Carga(int i, int q, double fragmentosPorAbate)
        {
            var t = new List<string>(); int lv = R.vilas[i].nivel; string id = D.vilas[i].id;
            if (id == "moinho")
            {
                int quer = q * (1 + lv / 3), m = Math.Min(quer, Math.Max(0, MaxRefeicoes - E.raposa.refeicoes)); E.raposa.refeicoes += m; if (m > 0) t.Add("+" + m + (m > 1 ? " refeições" : " refeição")); if (quer > m) { double x = (quer - m) * (12 + 2 * NivelRaposa); GanhaXp(x); t.Add("+" + Numeros.Fmt(x) + " xp para a raposa"); }
                if (JardimAberto) { int s = Math.Min(q, Math.Max(0, 3 + lv - R.sementes)); R.sementes += s; if (s > 0) t.Add("+" + s + " semente" + (s > 1 ? "s" : "") + " grátis"); }
            }
            if (id == "forja") { double f = Math.Ceiling((HordasAbertas ? fragmentosPorAbate : 2) * (3 + 2 * lv) * q); E.fragmentos += f; t.Add("+" + Numeros.Fmt(f) + " Fragmentos"); }
            if (id == "arqueiros") { int f = Math.Min((8 + 2 * lv) * q, FlechasMax - R.flechas); R.flechas += Math.Max(0, f); t.Add(f > 0 ? "+" + f + " flechas" : "Aljava cheia"); }
            R.cargas += q; return t;
        }
        public List<string> RecebeCarrocas(int i, double fragmentosPorAbate) { var v = R.vilas[i]; if (v.carrocas < 1) return null; int q = v.carrocas; v.carrocas = 0; if (q >= CargaMax(v.nivel)) v.desde = Agora; return Carga(i, q, fragmentosPorAbate); }
        public List<string> EntregaPedido(int i, double fragmentosPorAbate) { if (!PedidoPronto(i)) return null; var v = R.vilas[i]; v.pedido = ""; v.proximo = Agora + 900; v.feitos++; return Carga(i, 2, fragmentosPorAbate); }
        public bool TrocaPedido(int i, double sorte) { var v = R.vilas[i]; if (v.pedido == "" || v.troca > Agora) return false; v.troca = Agora + 600; Pede(i, v.pedido, sorte); return true; }

        // ---------- arqueiros na horda ----------
        /// <summary>Tira da aljava as flechas de uma rajada; dano é o de cada uma.</summary>
        public int Rajada(out double dano) { dano = 0; int lv = R.vilas[Vilarejo("arqueiros")].nivel; if (lv < 1 || R.flechas < 1) return 0; int q = Math.Min(2 + lv, R.flechas); dano = DanoDoRaio * 0.03 * lv * FlechaCada / q; R.flechas -= q; return q; }

        // ---------- amizade com os reinos ----------
        public int Reino(string id) { return Array.FindIndex(D.reinos, k => k.id == id); }
        public int Coracoes(string id) { return R.amigos[Reino(id)].coracoes; }
        public int CoracoesTodos { get { int t = 0; foreach (var a in R.amigos) t += a.coracoes; return t; } }
        public bool ReinosAbertos { get { return CoracoesTodos > 0 || R.vilas.TrueForAll(v => v.nivel >= 3); } }
        public double PresenteMana(int i) { int c = R.amigos[i].coracoes; return Math.Max(1000, ManaDeAgora * (c < AmizadeMax ? AmigoSeg[c] : 0)); }
        public double PresenteFragmentos(int i, double fragmentosPorAbate) { int c = R.amigos[i].coracoes; return Math.Ceiling((HordasAbertas ? fragmentosPorAbate : Batalha.FragmentosPorAbate(1)) * (c < AmizadeMax ? AmigoFrag[c] : 0)); }
        public int MetaDaMissao(int i) { return D.reinos[i].n * (R.amigos[i].coracoes + 1); }
        public int FeitoDaMissao(int i) { var a = R.amigos[i]; return a.desde < 0 ? 0 : (int)Math.Max(0, Math.Min(MetaDaMissao(i), Contado(D.reinos[i].pedido) - a.desde)); }
        public bool Presenteia(int i, bool fragmentos, double fragmentosPorAbate)
        {
            var a = R.amigos[i]; if (a.coracoes >= AmizadeMax || (fragmentos ? a.fragmentos : a.mana) || !ReinosAbertos || !NoCirculo) return false;
            if (fragmentos) { double c = PresenteFragmentos(i, fragmentosPorAbate); if (!(E.fragmentos >= c)) return false; E.fragmentos -= c; a.fragmentos = true; } else { double c = PresenteMana(i); if (!(E.mana >= c)) return false; E.mana -= c; a.mana = true; } return true;
        }
        /// <summary>Com os dois presentes e a missão feitos, ganha mais um coração.</summary>
        public bool VeAmizade(int i)
        {
            if (!ReinosAbertos) return false; var a = R.amigos[i]; double v = Contado(D.reinos[i].pedido); if (a.desde < 0 || v < a.desde) a.desde = v;
            if (a.coracoes >= AmizadeMax || !a.mana || !a.fragmentos || FeitoDaMissao(i) < MetaDaMissao(i)) return false; a.coracoes++; a.mana = a.fragmentos = false; a.desde = v; return true;
        }

        // ---------- Fortaleza Sombria ----------
        public static readonly int[] CercoToques = { 10, 14, 18, 22, 28 }; public static readonly double[] CercoCada = { 1.25, 1.12, 1, 0.9, 0.8 }, CercoVida = { 3.2, 2.9, 2.6, 2.35, 2.1 };
        public bool FortalezaAberta { get { return R.torres > 0 || R.amigos.TrueForAll(a => a.coracoes >= 3); } }
        public int Protecoes { get { return 3 + CoracoesTodos / 5; } }
        public double VenceTorre(double fragmentosPorAbate) { int s = R.torres; R.torres = Math.Min(TorresMax, s + 1); double f = Math.Ceiling((HordasAbertas ? fragmentosPorAbate : Batalha.FragmentosPorAbate(1)) * 30 * (s + 1)); E.fragmentos += f; return f; }
    }
}
