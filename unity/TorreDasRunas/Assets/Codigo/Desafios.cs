using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoDesafio { public string id, nome, regra, premio, texto, cor; public int meta; public bool auto; }
    [Serializable] public class DadoEstrela { public string nome, tipo, texto, missao, conta; public double runas, vale, x, y, n; }
    /// <summary>agora: desafio desta torre; proximo: escolhido para o próximo Despertar; horda: maior horda vencida nesta torre.</summary>
    [Serializable] public class Desafio { public string agora = "", proximo = ""; public int meta, horda; public List<string> vencidos = new List<string>(), desligados = new List<string>(); }

    /// <summary>Desafios do Despertar (uma regra diferente até a meta, com prêmio para sempre) e Céu do Arquimago (as estrelas depois do Marco 10).</summary>
    public partial class Economia
    {
        public const int DesafiosAbrem = 2, FamiliaresNoDesafio = 25; const double DiaNormal = 90, DiaDoDesafio = 25; Desafio Des { get { return E.desafio; } }
        void AjeitaDesafios() { if (E.desafio == null) E.desafio = new Desafio(); if (Des.agora == null) Des.agora = ""; if (Des.proximo == null) Des.proximo = ""; if (Des.vencidos == null) Des.vencidos = new List<string>(); if (Des.desligados == null) Des.desligados = new List<string>(); if (E.estrelas < 0) E.estrelas = 0; RecalculaEstrelas(); }
        public bool NoDesafio(string id) { return Des.agora == id; } public bool Venceu(string id) { return Des.vencidos.Contains(id); }
        public bool PremioLigado(string id) { return Venceu(id) && !Des.desligados.Contains(id); }
        public bool DesafiosAbertos { get { return E.despertares >= DesafiosAbrem; } }
        public DadoDesafio DesafioDe(string id) { return Array.Find(D.desafios, d => d.id == id); }
        /// <summary>A meta é uma horda desta torre; para quem já foi longe ela sobe até um quarto do recorde e trava quando o desafio começa.</summary>
        public int AlvoDe(DadoDesafio d) { return Des.agora == d.id && Des.meta > 0 ? Des.meta : Math.Max(d.meta, E.recorde / 4); }
        public int FeitoNoDesafio { get { return Math.Min(Des.horda, Des.meta); } }
        // regras e prêmios
        public int LimiteDeFamiliares { get { return NoDesafio("poucos") ? FamiliaresNoDesafio : int.MaxValue; } }
        public double InimigoVida { get { return NoDesafio("furia") ? 2 : 1; } } public double InimigoAnda { get { return NoDesafio("furia") ? 1.4 : 1; } }
        /// <summary>Quantos segundos o dia dura.</summary>
        public double Dia { get { return NoDesafio("noite") ? DiaDoDesafio : DiaNormal; } }
        double EscudoDoDesafio { get { return NoDesafio("vidro") ? 1.0 / 3 : 1; } }

        Desafio DesafioNaTorreNova() { var d = Des; string n = d.proximo != "" && !Venceu(d.proximo) ? d.proximo : ""; return new Desafio { agora = n, meta = n != "" ? AlvoDe(DesafioDe(n)) : 0, vencidos = d.vencidos, desligados = d.desligados }; }
        public void Escolhe(string id) { if (!DesafiosAbertos || Venceu(id) || Des.agora == id) return; Des.proximo = Des.proximo == id ? "" : id; }
        public void Desiste() { Des.agora = ""; }
        public void LigaPremio(string id) { if (!Des.desligados.Remove(id)) Des.desligados.Add(id); }
        public void VenceuHorda(int n) { if (n > Des.horda) Des.horda = n; VoltaPagina(); }
        /// <summary>Se a meta foi cumprida, a regra some e o prêmio fica. Devolve o desafio vencido agora.</summary>
        public DadoDesafio ConfereDesafio() { if (Des.agora == "") return null; var d = DesafioDe(Des.agora); if (Des.horda < AlvoDe(d)) return null; Des.agora = ""; Des.vencidos.Add(d.id); return d; }
        /// <summary>Mestre de Armas: compra o mais barato entre feitiços e Melhorias da Torre.</summary>
        public bool ArmaSozinha()
        {
            if (!HordasAbertas) return false; double c = E.fragmentos; int a = -1, f = -1; for (int i = 0; i < D.arsenal.Length; i++) if (!ArsenalCheio(i) && CustoArsenal(i) <= c) { c = CustoArsenal(i); a = i; }
            for (int i = 0; i < D.feiticos.Length; i++) if (!FeiticoCheio(i) && CustoFeitico(i) <= c) { c = CustoFeitico(i); f = i; } return f >= 0 ? ComprarFeitico(f) : a >= 0 && ComprarArsenal(a);
        }

        // ---------- Céu do Arquimago ----------
        const double PassoEterna = 1.3; readonly Dictionary<string, double> _ceu = new Dictionary<string, double>();
        public int EstrelasComNome { get { return D.estrelas.Length; } } public bool CeuAberto { get { return Marco >= D.marcos.Length - 1; } }
        void RecalculaEstrelas() { _ceu.Clear(); for (int i = 0; i < E.estrelas && i < D.estrelas.Length; i++) { var s = D.estrelas[i]; _ceu.TryGetValue(s.tipo, out double v); _ceu[s.tipo] = (v > 0 ? v : 1) * s.vale; } if (E.estrelas > D.estrelas.Length) { _ceu.TryGetValue("prod", out double v); _ceu["prod"] = v * Math.Pow(1.2, E.estrelas - D.estrelas.Length); } }
        double DoCeu(string tipo) { return _ceu.TryGetValue(tipo, out double v) ? v : 1; }
        /// <summary>Runas ganhas no total que a estrela n (1, 2, ...) pede.</summary>
        public double RunasDaEstrela(int n) { int f = D.estrelas.Length; return n <= f ? D.estrelas[n - 1].runas : D.estrelas[f - 1].runas * Math.Pow(PassoEterna, n - f); }
        public DadoEstrela ProximaEstrela { get { int n = E.estrelas, f = D.estrelas.Length; return n < f ? D.estrelas[n] : new DadoEstrela { nome = "Estrela Eterna " + (n + 1 - f), texto = "Toda a produção +20%", tipo = "prod", vale = 1.2, missao = "", conta = "" }; } }
        public double FeitoDaEstrela(DadoEstrela s) { switch (s.conta) { case "horda": return E.recorde; case "desafios": return Des.vencidos.Count; case "golpes": return E.golpes; case "abates": return E.abates; case "fortaleza": return R.torres; case "vilas": int n = 0; foreach (var v in R.vilas) if (v.nivel >= 5) n++; return n; default: return 0; } }
        public bool PodeAcender { get { var s = ProximaEstrela; return CeuAberto && E.runas >= RunasDaEstrela(E.estrelas + 1) && FeitoDaEstrela(s) >= s.n; } }
        public DadoEstrela Acende() { if (!PodeAcender) return null; var s = ProximaEstrela; E.estrelas++; E.estrelaAviso = E.estrelas; RecalculaEstrelas(); return s; }
        /// <summary>Avisa uma vez por estrela, quando ela já pode ser acesa.</summary>
        public bool AvisaEstrela() { if (!PodeAcender || E.estrelaAviso > E.estrelas) return false; E.estrelaAviso = E.estrelas + 1; return true; }
    }
}
