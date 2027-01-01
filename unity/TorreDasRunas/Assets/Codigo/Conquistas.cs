using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoConquista { public string id, nome, texto; public Condicao meta; }
    [Serializable] public class DadoGrupo { public string nome, icone, cor; public string[] conquistas; }
    /// <summary>O que o mago já viveu lá fora: tudo só aumenta e fica no Despertar.</summary>
    [Serializable] public class Vivencias { public int arcoIris, neve, fendas, sombras, leys, leyMax, meteoros, baloes, raios, vagalumes, potes, ecos, ecoMelhor, bausDeOuro, lirios; }

    /// <summary>Conquistas (cada uma dá +2% de produção para sempre) e todas as contas que as metas usam.</summary>
    public partial class Economia
    {
        HashSet<string> _ganhas = new HashSet<string>(); double _selos; public Vivencias Viu { get { return E.viveu; } }
        void AjeitaConquistas() { if (E.conquistas == null) E.conquistas = new List<string>(); if (E.viveu == null) E.viveu = new Vivencias(); _ganhas = new HashSet<string>(E.conquistas); _antigas = 0; foreach (var c in D.conquistas) if (Saiu(c) && _ganhas.Contains(c.id)) _antigas++; }
        int _antigas; public int Conquistas { get { return E.conquistas.Count - _antigas; } } DadoConquista[] _asConquistas; /// <summary>As que dá para ganhar hoje.</summary>
        public DadoConquista[] AsConquistas { get { return _asConquistas ?? (_asConquistas = Array.FindAll(D.conquistas, c => !Saiu(c))); } } public bool Ganhou(string id) { return _ganhas.Contains(id); }
        public double PorConquista { get { return 0.02 + _selos; } } double MultConquistas { get { return 1 + PorConquista * E.conquistas.Count; } }
        /// <summary>Confere todas. Devolve as que foram ganhas agora.</summary>
        public List<DadoConquista> ConfereConquistas() { List<DadoConquista> l = null; foreach (var c in AsConquistas) if (!_ganhas.Contains(c.id) && ContaDe(c.meta) >= c.meta.n) { (l = l ?? new List<DadoConquista>()).Add(c); } if (l != null) foreach (var c in l) { E.conquistas.Add(c.id); _ganhas.Add(c.id); } return l; }

        /// <summary>Quanto já foi feito de uma condição: usada nas melhorias e nas conquistas.</summary>
        public double ContaDe(Condicao c)
        {
            switch (c.t)
            {
                case "familiares": { int n = 0; foreach (int q in E.familiares) n += q; return n; } case "maiorFamiliar": { int n = 0; foreach (int q in E.familiares) n = Math.Max(n, q); return n; }
                case "fam": return E.familiares[_fam[c.id]]; case "manaTotal": return E.manaTotal; case "mana": return E.manaTorre; case "circulo": return Circulo; case "toques": return E.toques; case "caminho": return c.id == "" ? (E.caminho != "" ? 1 : 0) : E.caminho == c.id ? 1 : 0; case "no": return Nivel(c.id); case "nos": { int n = 0; foreach (var p in E.nos) if (p.n > 0) n++; return n; }
                case "bestWave": return E.recorde; case "serie": return E.serie; case "trolls": return E.trolls; case "gosmas": return E.gosmas; case "lichs": return E.liches; case "kills": return E.abates; case "sinfonias": return E.sinfonias; case "bloodWins": return E.luasVencidas; case "feitico": return E.feiticos[Feitico(c.id)]; case "feiticos": { int n = 0; foreach (int q in E.feiticos) if (q > 0) n++; return n; } case "bichos": { int n = 0; foreach (int q in E.bestiario) if (q > 0) n++; return n; } case "estrelasDosBichos": { int n = 0; for (int i = 0; i < D.inimigos.Length; i++) n += Estrelas(i); return n; }
                case "despertares": return E.despertares; case "cometsCaught": return E.cometas; case "rains": return E.chuvas; case "bestCombo": return E.melhorCombo; case "waves": return E.ondas; case "discharges": return E.descargas; case "compassos": return E.grandes; case "cargas": return E.cargas; case "rajadas": return E.rajadas; case "transbordos": return E.transbordos; case "centelhas": return E.centelhas; case "erupcoes": return E.erupcoes; case "focoMax": return E.focoMax; case "afinidade": return E.afinidade;
                case "raposa": return NivelRaposa; case "refeicoes": return E.raposa.alimentada; case "viagens": return E.raposa.viagens; case "treino": return TreinoDe(c.id).nivel; case "memorias": return E.memoria.feitos; case "memoriaRecorde": return E.memoria.recorde; case "colheitas": return E.jardim.colheitas; case "lirios": return Viu.lirios; case "moedas": return E.poco.moedas; case "desejos": return E.poco.desejos; case "peixes": return Pescados; case "peixe": return E.peixes[Array.FindIndex(D.peixes, p => p.id == c.id)]; case "constTotal": return E.constelacoesFeitas; case "constelacoes": return ConstelacoesAchadas;
                case "dailySets": return E.diasCompletos; case "presentes": return E.presente.seguidos; case "contratos": return E.contrato.feitos; case "elixires": return E.caldeirao.feitos; case "elixiresJuntos": { int n = 0; foreach (var x in D.elixires) if (ComElixir(x.id)) n++; return n; } case "estudos": return E.biblioteca.lidos; case "forja": return E.forja; case "fusoes": return E.mesa.feitas; case "pedra": return E.mesa.melhor; case "merBought": return E.ofertas; case "duels": return E.duelos; case "rival": return E.rival; case "reliquias": return ReliquiasAchadas; case "xmasTotal": return E.festas[QualFesta("natal")].total; case "bolasDeNatal": return E.festas[QualFesta("natal")].max; case "baus": return E.baus; case "bausDeOuro": return Viu.bausDeOuro;
                case "rainbows": return Viu.arcoIris; case "snowmen": return Viu.neve; case "rifts": return Viu.fendas; case "wisps": return Viu.sombras; case "leys": return Viu.leys; case "leyMax": return Viu.leyMax; case "meteors": return Viu.meteoros; case "balloons": return Viu.baloes; case "bolts": return Viu.raios; case "flies": return Viu.vagalumes; case "jars": return Viu.potes; case "ecos": return Viu.ecos; case "ecoBest": return Viu.ecoMelhor; case "conquistas": return E.conquistas.Count;
                default: throw new Exception("conta sem dono: " + c.t);
            }
        }
    }
}
