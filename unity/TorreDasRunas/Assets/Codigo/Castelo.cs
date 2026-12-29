using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoExpansao { public string nome; public double raio, custo; public string[] itens; }
    [Serializable] public class DadoTrilha { public string id, nome, efeito, verbo, texto; public double custo, cada; public bool porcento; public string[] nomes, cores, brilhos; }
    [Serializable] public class DadoFusao { public double[] vale; public string[] cores, luzes, icones; }
    /// <summary>A mesa de Fusão de Runas: o nível da pedra em cada espaço (0: vazio), os toques já contados e o que já foi feito.</summary>
    [Serializable] public class Mesa { public int[] pedras = new int[0]; public int conta, feitas, melhor, caiu; }

    /// <summary>A Expansão do Castelo, a Forja do Cajado e a Fusão de Runas. Mesmas contas do jogo original.</summary>
    public partial class Economia
    {
        // ---------- Expansão do Castelo: abre espaço para familiares, jardim, poço e lago; volta ao começo no Despertar ----------
        public int CasteloMax { get { return D.expansoes.Length; } }
        public int Castelo { get { return Math.Max(1, Math.Min(CasteloMax, E.castelo)); } }
        public DadoExpansao Expansao(int nivel) { return D.expansoes[nivel - 1]; }
        public double RaioDoMuro { get { return Expansao(Castelo).raio; } }
        public double RaioDoEscudo { get { return RaioDoMuro + 6; } }
        public bool Cabe(int i) { return Castelo >= D.familiares[i].castelo; }
        public double CustoDoCastelo { get { return Expansao(Castelo + 1).custo; } }
        public bool PodeExpandir { get { return Castelo < CasteloMax && E.mana >= CustoDoCastelo; } }
        /// <summary>Algum familiar já descoberto espera a muralha crescer.</summary>
        public bool CasteloFazFalta { get { if (Castelo >= CasteloMax) return false; for (int i = 0; i < D.familiares.Length; i++) if (Aberto(i) && !Cabe(i)) return true; return false; } }
        /// <summary>A tela diz quando há luta: no meio dela a muralha não se mexe.</summary>
        public Func<bool> Lutando;
        public bool Expandir() { if (!PodeExpandir || (Lutando != null && Lutando())) return false; E.mana -= CustoDoCastelo; E.castelo = Castelo + 1; return true; }
        // quem já jogava antes da Expansão existir começa com o castelo do tamanho do que já usa
        void AjeitaCastelo()
        {
            if (E.castelo < 1)
            {
                int l = 1; for (int i = 0; i < D.familiares.Length; i++) if (E.familiares[i] > 0) l = Math.Max(l, D.familiares[i].castelo);
                foreach (var c in E.jardim.canteiros) if (!string.IsNullOrEmpty(c.planta)) l = Math.Max(l, 2); if (E.poco.moedas > 0) l = Math.Max(l, 3); foreach (int n in E.peixes) if (n > 0) l = Math.Max(l, 4); E.castelo = l;
            }
            E.castelo = Castelo; E.forja = Limite(E.forja); E.fLuz = Limite(E.fLuz); E.fRun = Limite(E.fRun); if (E.mesa == null) E.mesa = new Mesa(); if (E.mesa.pedras == null) E.mesa.pedras = new int[0]; E.desenho = E.desenho == null || E.desenho.Length != 3 ? new[] { -1, -1, -1 } : E.desenho;
        }
        static int Limite(int v) { return Math.Max(0, Math.Min(ForjaMax, v)); }

        // ---------- Forja do Cajado: Material (toques), Luz (dano) e Runas (produção); zera no Despertar ----------
        public const int ForjaMax = 6;
        public int Forja(int trilha) { return trilha == 0 ? E.forja : trilha == 1 ? E.fLuz : E.fRun; }
        public double CustoDaForja(int trilha) { return D.forja[trilha].custo * Math.Pow(100, Forja(trilha)) * (Tem("bigorna") ? 0.5 : 1); }
        public double ValeForja(int trilha, int nivel) { return 1 + D.forja[trilha].cada * nivel; }
        public double MultForja(int trilha) { return ValeForja(trilha, Forja(trilha)); }
        double MultCajado { get { return MultForja(2) * (Tem("tempera") ? 1 + 0.05 * E.forja : 1); } }
        public bool Forjar(int trilha)
        {
            if (Forja(trilha) >= ForjaMax) return false; double c = CustoDaForja(trilha); if (!(E.mana >= c)) return false; E.mana -= c;
            if (trilha == 0) E.forja++; else if (trilha == 1) E.fLuz++; else E.fRun++; return true;
        }
        /// <summary>O desenho que o cajado mostra: o do nível atual ou outro já alcançado, à escolha. Muda só a aparência.</summary>
        public int Desenho(int trilha) { int v = E.desenho[trilha], l = Forja(trilha); return v >= 0 && v <= l ? v : l; }
        public bool EscolheDesenho(int trilha, int nivel) { int l = Forja(trilha); if (nivel < 0 || nivel > l) return false; E.desenho[trilha] = nivel == l ? -1 : nivel; return true; }

        // ---------- Fusão de Runas: os toques trazem pedras; duas iguais viram uma mais forte. A mesa continua depois do Despertar ----------
        public const int PedraMax = 8;
        public int EspacosDaMesa { get { return Tem("bancada") ? 16 : 12; } }
        public int ToquesDaPedra { get { return Tem("cinzel") ? 80 : 120; } }
        /// <summary>Uma pedra acabou de cair neste espaço.</summary>
        public Action<int> AoCairPedra;
        public int[] Pedras { get { var g = E.mesa.pedras; int n = EspacosDaMesa; if (g.Length < n) Array.Resize(ref g, n); else { int k = g.Length; while (k > n && g[k - 1] == 0) k--; if (k != g.Length) Array.Resize(ref g, k); } return E.mesa.pedras = g; } }
        public double SomaDaMesa { get { double t = 0; foreach (int l in E.mesa.pedras) t += D.fusao.vale[l]; return t; } }
        double MultFusao { get { return 1 + SomaDaMesa; } }
        public bool MesaCheia { get { return EspacoLivre() < 0; } }
        int EspacoLivre() { var g = Pedras; for (int i = 0; i < EspacosDaMesa; i++) if (g[i] == 0) return i; return -1; }
        void ContaPedra()
        {
            var m = E.mesa; if (++m.conta < ToquesDaPedra) return; int i = EspacoLivre(); if (i < 0) { m.conta = ToquesDaPedra; return; }
            m.pedras[i] = 1; m.caiu++; m.conta = 0; AoCairPedra?.Invoke(i);
        }
        public bool Fundir(int a, int b)
        {
            var g = Pedras; if (a == b || a < 0 || b < 0 || a >= g.Length || b >= g.Length || g[a] == 0 || g[a] != g[b] || g[a] >= PedraMax) return false;
            g[b]++; g[a] = 0; E.mesa.feitas++; E.mesa.melhor = Math.Max(E.mesa.melhor, g[b]); return true;
        }
        public bool Muda(int de, int para) { var g = Pedras; if (g[de] == 0 || g[para] != 0) return false; g[para] = g[de]; g[de] = 0; return true; }
        /// <summary>O menor nível que tem um par para fundir (0: nenhum).</summary>
        public int ParDaMesa { get { var g = Pedras; for (int l = 1; l < PedraMax; l++) { int n = 0; foreach (int x in g) if (x == l) n++; if (n > 1) return l; } return 0; } }
        public int FundirTudo() { int k = 0, l; while ((l = ParDaMesa) > 0) { int a = Array.IndexOf(E.mesa.pedras, l), b = Array.IndexOf(E.mesa.pedras, l, a + 1); if (!Fundir(b, a)) break; k++; } return k; }
    }
}
