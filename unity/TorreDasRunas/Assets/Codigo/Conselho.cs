using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoContrato { public string id, texto; public double meta, minutos, premio; }
    [Serializable] public class DadoLivro { public string id, nome, texto, efeito, icone, cor; public double custo, segundos; public int cada; }
    [Serializable] public class DadoElixir { public string id, nome, texto, cor, fundo; public double minutos; }
    [Serializable] public class DadoPresente { public string texto; public string[] icones; public bool bau, raposa; public double segundos, fragmentos, runas; }
    [Serializable] public class Contrato { public string id = ""; public double comeco, meta, fim, dura, prox; public int oferta = -1, feitos, perdidos; }
    [Serializable] public class Biblioteca { public string lendo = ""; public double fim, dura; public int[] niveis = new int[0]; public int lidos; }
    [Serializable] public class Caldeirao { public string prepara = ""; public double fim, dura; public int[] prontos = new int[0]; public double[] ate = new double[0]; public int feitos, bebidos; }
    [Serializable] public class PresenteDoDia { public string dia = ""; public int seguidos, total; }

    /// <summary>Contrato do Conselho, Biblioteca Arcana, Caldeirão de Elixires e Presente do Dia. Mesmas contas do jogo original.</summary>
    public partial class Economia
    {
        void AjeitaConselho()
        {
            if (E.contrato == null) E.contrato = new Contrato(); var c = E.contrato; if (c.id == null || Array.FindIndex(D.contratos, x => x.id == c.id) < 0) c.id = ""; if (c.oferta >= D.contratos.Length) c.oferta = -1;
            if (E.biblioteca == null) E.biblioteca = new Biblioteca(); var b = E.biblioteca; b.niveis = Cabe(b.niveis, D.livros.Length); if (b.lendo == null || Livro(b.lendo) < 0) b.lendo = "";
            if (E.caldeirao == null) E.caldeirao = new Caldeirao(); var a = E.caldeirao; a.prontos = Cabe(a.prontos, D.elixires.Length); if (a.ate == null || a.ate.Length != D.elixires.Length) a.ate = new double[D.elixires.Length]; if (a.prepara == null || Elixir(a.prepara) < 0) a.prepara = "";
            if (E.presente == null) E.presente = new PresenteDoDia(); if (E.presente.dia == null) E.presente.dia = "";
        }

        // ---------- Contrato do Conselho ----------
        public Action<string, DadoContrato, double> AoContrato; // chegou, cumpriu ou perdeu
        public DadoContrato ContratoAtual { get { return E.contrato.id == "" ? null : Array.Find(D.contratos, x => x.id == E.contrato.id); } }
        public DadoContrato ContratoOferta { get { return E.contrato.id == "" && E.contrato.oferta >= 0 ? D.contratos[E.contrato.oferta] : null; } }
        double Conta(DadoContrato c) { switch (c.id) { case "toques": return E.toques; case "cometas": return E.cometas; case "mana": return E.manaTorre; case "erupcoes": return E.erupcoes; case "compassos": return E.compassos; default: return E.rajadas; } }
        public double MetaContrato(DadoContrato c) { return c.id == "mana" ? Math.Max(1000, ManaPorSegundo * 900) : c.meta; }
        public double PrazoContrato(DadoContrato c) { return c.minutos * 60 * (Tem("lacre") ? 1.5 : 1); }
        public double PremioContrato(DadoContrato c) { return ManaDeAgora * c.premio * (Tem("conselheiro") ? 2 : 1); }
        double EsperaContrato(double minutos) { return minutos * 60 * (Tem("lacre") ? 0.5 : 1); }
        public double JaFez { get { var c = ContratoAtual; return c == null ? 0 : Math.Max(0, Conta(c) - E.contrato.comeco); } }
        public bool AceitaContrato() { var c = ContratoOferta; if (c == null) return false; var x = E.contrato; x.id = c.id; x.comeco = Conta(c); x.meta = MetaContrato(c); x.dura = PrazoContrato(c); x.fim = Agora + x.dura; x.oferta = -1; return true; }
        public bool RecusaContrato() { if (ContratoOferta == null) return false; E.contrato.oferta = -1; E.contrato.prox = Agora + EsperaContrato(5); return true; }
        void PassaContrato()
        {
            var x = E.contrato; if (x.id == "" && x.oferta < 0 && Agora >= x.prox && E.toques >= 30) { x.oferta = Math.Min(D.contratos.Length - 1, (int)(Sorte() * D.contratos.Length)); AoContrato?.Invoke("chegou", D.contratos[x.oferta], 0); }
            var c = ContratoAtual; if (c == null) return; if (Conta(c) - x.comeco >= x.meta) { double v = PremioContrato(c); Ganhar(v); x.feitos++; x.id = ""; x.prox = Agora + EsperaContrato(10); AoContrato?.Invoke("cumpriu", c, v); }
            else if (Agora >= x.fim) { x.perdidos++; x.id = ""; x.prox = Agora + EsperaContrato(10); AoContrato?.Invoke("perdeu", c, 0); }
        }

        // ---------- Biblioteca Arcana: um livro por vez, também com o jogo fechado ----------
        public const int MaxLivro = 10; public Action<DadoLivro> AoLer;
        int Livro(string id) { return Array.FindIndex(D.livros, x => x.id == id); }
        int Lido(string id) { return E.biblioteca.niveis[Livro(id)]; }
        public double CustoLivro(int i) { return D.livros[i].custo * Math.Pow(12, E.biblioteca.niveis[i]); }
        public double DuraLivro(int i) { return Arredonda(D.livros[i].segundos * Math.Pow(1.7, E.biblioteca.niveis[i]) * (1 - 0.05 * Lido("cronos")) * (Tem("escriba") ? 0.75 : 1)); }
        public double MultBiblioteca { get { return 1 + 0.05 * Lido("tratado") + (Tem("arquivista") ? 0.01 * E.biblioteca.lidos : 0); } }
        public bool Le(int i) { var b = E.biblioteca; if (b.lendo != "" || b.niveis[i] >= MaxLivro) return false; double c = CustoLivro(i); if (!(E.mana >= c)) return false; b.dura = DuraLivro(i); E.mana -= c; b.lendo = D.livros[i].id; b.fim = Agora + b.dura; return true; }
        void PassaBiblioteca() { var b = E.biblioteca; if (b.lendo == "" || Agora < b.fim) return; int i = Livro(b.lendo); b.lendo = ""; b.niveis[i]++; b.lidos++; AoLer?.Invoke(D.livros[i]); }

        // ---------- Caldeirão de Elixires ----------
        public Action<DadoElixir> AoFicarPronto;
        int Elixir(string id) { return Array.FindIndex(D.elixires, x => x.id == id); }
        public bool ComElixir(string id) { return E.caldeirao.ate[Elixir(id)] > Agora; }
        public int MaxElixir { get { return Tem("alambique") ? 5 : 3; } }
        public double DuraPreparo { get { return Tem("alambique") ? 120 : 180; } }
        public double DuraElixir(int i) { return D.elixires[i].minutos * 60 * (Tem("destilaria") ? 1.5 : 1); }
        public bool Prepara(int i) { var a = E.caldeirao; if (a.prepara != "" || a.prontos[i] >= MaxElixir || RunasLivres < 1) return false; E.runasGastas++; a.prepara = D.elixires[i].id; a.dura = DuraPreparo; a.fim = Agora + a.dura; return true; }
        public bool Bebe(int i) { var a = E.caldeirao; if (a.prontos[i] < 1) return false; a.prontos[i]--; a.ate[i] = Math.Max(Agora, a.ate[i]) + DuraElixir(i); a.bebidos++; return true; }
        void PassaCaldeirao() { var a = E.caldeirao; if (a.prepara == "" || Agora < a.fim) return; int i = Elixir(a.prepara); a.prepara = ""; a.prontos[i] = Math.Min(MaxElixir, a.prontos[i] + 1); a.feitos++; AoFicarPronto?.Invoke(D.elixires[i]); }
        public void PassaConselho() { PassaContrato(); PassaBiblioteca(); PassaCaldeirao(); }

        // ---------- Presente do Dia: 30 dias jogados, seguidos ou não ----------
        public bool TemPresente { get { return Hoje != "" && E.presente.dia != Hoje; } }
        /// <summary>O dia do próximo presente (ou o de hoje, se já foi aberto), de 0 a 29.</summary>
        public int DiaDoPresente { get { return (E.presente.seguidos + (TemPresente ? 0 : 29)) % 30; } }
        public double ForcaPresente { get { return 1 + Math.Min(0.5, 0.1 * (E.presente.seguidos / 7)); } }
        /// <summary>Abre o presente: mana, Fragmentos, experiência da raposa e runas.</summary>
        public double[] AbrePresente(double fragmentosPorAbate)
        {
            if (!TemPresente) return null; var g = D.presentes[DiaDoPresente]; double w = ForcaPresente, v = ManaDeAgora * g.segundos * w, f = Math.Ceiling((HordasAbertas ? fragmentosPorAbate : 2) * g.fragmentos * w), xp = g.raposa ? Arredonda((300 + 30 * NivelRaposa) * w) : 0; E.presente.dia = Hoje; E.presente.seguidos++; E.presente.total++;
            if (v > 0) Ganhar(v); E.fragmentos += f; if (xp > 0) { GanhaXp(xp); E.raposa.refeicoes = MaxRefeicoes; } E.runas += g.runas; return new[] { v, f, xp, g.runas };
        }
    }
}
