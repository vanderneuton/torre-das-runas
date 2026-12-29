using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    /// <summary>Um manto do mago (tipo 0), uma pelagem da raposa (1) ou um acessório dela (2).</summary>
    [Serializable] public class DadoCosmetico { public string id, nome, meta, conta, placa; public int tipo; public double n; public bool festa; public string[] cores; }

    /// <summary>Roupas do mago e da raposa: só mudam o visual, abrem por metas e ficam para sempre.</summary>
    public partial class Economia
    {
        public int Mes = 1; static readonly string[] Primeira = { "classico", "natural", "none" };
        void AjeitaCosmeticos() { if (E.roupas == null) E.roupas = new List<string>(); if (E.veste == null || E.veste.Length != 3) E.veste = (string[])Primeira.Clone(); for (int t = 0; t < 3; t++) if (Array.FindIndex(D.cosmeticos, c => c.tipo == t && c.id == E.veste[t]) < 0) E.veste[t] = Primeira[t]; }
        public DadoCosmetico Veste(int tipo) { return Array.Find(D.cosmeticos, c => c.tipo == tipo && c.id == E.veste[tipo]); }
        static string Chave(DadoCosmetico c) { return c.tipo + ":" + c.id; }
        public bool TemRoupa(DadoCosmetico c) { return c.conta == "" || E.roupas.Contains(Chave(c)); }
        /// <summary>As metas de conquistas ainda não existem aqui: a tela não mostra essas roupas.</summary>
        public static bool MetaExiste(string conta) { return Array.IndexOf(new[] { "conquistas" }, conta) < 0; }
        /// <summary>Quanto já foi feito da meta e de quanto ela é.</summary>
        public double FeitoDaMeta(DadoCosmetico c, out double de)
        {
            de = c.n; switch (c.conta)
            {
                case "despertares": return E.despertares; case "afinidade": return Afinidade; case "erupcoes": return E.erupcoes; case "recorde": return E.recorde; case "abates": return E.abates; case "luz": case "trevas": return E.caminho == c.conta ? 1 : 0; case "refeicoes": return E.raposa.alimentada; case "bolhas": return E.raposa.achados; case "raposa": return NivelRaposa; case "colheitas": return E.jardim.colheitas; case "peixes": return Pescados; case "neve": return Mes == 12 ? 1 : 0;
                case "coroa": if (E.despertares / 3.0 > E.recorde / 25.0) { de = 3; return E.despertares; } return E.recorde;
                case "desafios": return Des.vencidos.Count; case "estrelas": return E.estrelas; case "fortaleza": return R.torres; case "carnaval": case "pascoa": case "saojoao": case "bruxas": case "natal": return E.festas[QualFesta(c.conta)].max;
                default: return 0;
            }
        }
        /// <summary>Guarda as roupas que já cumpriram a meta. Devolve a última que abriu agora, ou nada.</summary>
        public DadoCosmetico AbreRoupas() { DadoCosmetico nova = null; foreach (var c in D.cosmeticos) if (!TemRoupa(c) && FeitoDaMeta(c, out double de) >= de) { E.roupas.Add(Chave(c)); nova = c; } return nova; }
        public bool Vestir(DadoCosmetico c) { if (!TemRoupa(c) || E.veste[c.tipo] == c.id) return false; E.veste[c.tipo] = c.id; return true; }
    }
}
