using System;

namespace TorreDasRunas
{
    [Serializable] public class DadoRaposa { public string nome, texto, cor; public int nivel, caudas; public float tamanho; }
    [Serializable] public class DadoViagem { public string id, nome, cor; public double minutos; public int nivel; }
    /// <summary>O progresso da raposa. Fica no Despertar. As horas são segundos desde 1970.</summary>
    [Serializable]
    public class Raposa
    {
        public string nome = "", viagem = ""; public double xp, refeicaoEm, carinhoEm; public int refeicoes = 5, alimentada, achados, viagens;
        public double viagemFim, viagemDura, trazMana, trazXp, trazFragmentos, trazRunas;
    }

    /// <summary>A Raposa Rúnica: nível, evoluções, comida, carinho e expedições. Mesmas contas do jogo original.</summary>
    public partial class Economia
    {
        public const int NivelMaxRaposa = 100; public const double RefeicaoCada = 1800, CarinhoCada = 15; double _bolha = 1, _cometaRaposa = 1, _fogo = 1, _guarda;
        /// <summary>Avisa quando a raposa sobe de nível (nível novo, se evoluiu).</summary>
        public Action<int, bool> AoSubirRaposa;
        public Raposa Raposa { get { return E.raposa; } }
        public int NivelRaposa { get { return (int)Math.Min(NivelMaxRaposa, Math.Floor(Math.Sqrt(E.raposa.xp / 25))); } }
        public static double XpDoNivel(int l) { return 25.0 * l * l; }
        public int Estagio { get { int l = NivelRaposa, s = 0; for (int i = 0; i < D.raposas.Length; i++) if (l >= D.raposas[i].nivel) s = i; return s; } }
        public string NomeRaposa { get { return E.raposa.nome != "" ? E.raposa.nome : Estagio == 0 ? D.raposas[0].nome : "Sua raposa"; } }
        double MultRaposa { get { return (1 + 0.01 * NivelRaposa) * (Estagio >= 5 ? 2 : 1); } }
        double ToqueRaposa { get { return 1 + 0.02 * NivelRaposa; } }
        /// <summary>A Raposa Anciã guarda a torre com o jogo fechado.</summary>
        public double GuardaRaposa { get { return Estagio >= 4 ? 1.25 + _guarda : 1; } }
        public void GanhaXp(double n)
        {
            int l = NivelRaposa, s = Estagio; E.raposa.xp += n * (1 + 0.1 * Lido("fauna")) * (ComElixir("raposa") ? 2 : 1) * M("raposaluz", 0.25) * FxM("petxp"); int l1 = NivelRaposa; if (l1 > l) AoSubirRaposa?.Invoke(l1, Estagio > s);
        }

        // ---------- comida ----------
        public int MaxRefeicoes { get { return Tem("ninho") ? 7 : 5; } }
        public int Refeicoes(double agora)
        {
            var r = E.raposa; if (r.refeicaoEm <= 0 || r.refeicoes >= MaxRefeicoes) { r.refeicaoEm = agora; return r.refeicoes; }
            int k = (int)Math.Max(0, Math.Min(1000, Math.Floor((agora - r.refeicaoEm) / RefeicaoCada))); if (k > 0) { r.refeicoes = Math.Min(MaxRefeicoes, r.refeicoes + k); r.refeicaoEm += k * RefeicaoCada; } return r.refeicoes;
        }
        public double CustoRefeicao { get { return Math.Max(50, (ManaPorSegundo + ManaPorToque) * 90); } }
        public double XpRefeicao { get { return (40 + 6 * NivelRaposa) * (Tem("petisco") ? 2 : 1); } }
        public bool Alimenta(double agora)
        {
            double c = CustoRefeicao; if (Refeicoes(agora) <= 0 || !(E.mana >= c)) return false; var r = E.raposa; E.mana -= c; r.refeicoes--; if (r.refeicoes == MaxRefeicoes - 1) r.refeicaoEm = agora; r.alimentada++; GanhaXp(XpRefeicao); return true;
        }

        // ---------- carinho, bolha de mana, cometas e fogo-raposa ----------
        public double EsperaCarinho(double agora) { double d = agora - E.raposa.carinhoEm; return d < 0 ? 0 : Math.Max(0, CarinhoCada - d); }
        /// <summary>Carinho (ou calor, para o ovo). Falso se ainda é cedo.</summary>
        public bool Afaga(double agora) { bool ovo = Estagio == 0; double d = agora - E.raposa.carinhoEm; if (d >= 0 && d < (ovo ? 3 : CarinhoCada)) return false; E.raposa.carinhoEm = agora; GanhaXp(ovo ? 2 : 10); return true; }
        public double PegaBolha() { E.raposa.achados++; double v = (ManaPorSegundo + ManaPorToque) * 30 * (1 + NivelRaposa / 25.0) * _bolha; Ganhar(v); return v; }
        /// <summary>O cometa que o jogador deixou passar.</summary>
        public double RaposaPegaCometa() { double v = Math.Max(Math.Max(ManaPorSegundo * 45, ManaPorToque * 20), 12) * _cometaRaposa; Ganhar(v); E.cometas++; Fez("comet", 1); return v; }
        public double DanoDoFogo { get { return DanoDaTorre * 3 * (1 + NivelRaposa / 40.0) * _fogo; } }

        // ---------- expedições: contam mesmo com o jogo fechado ----------
        public bool EmViagem { get { return E.raposa.viagem != ""; } }
        public bool Voltou(double agora) { return EmViagem && agora >= E.raposa.viagemFim; }
        public double DuraViagem(DadoViagem v) { return v.minutos * 60 * (Tem("mochila") ? 0.75 : 1); }
        public bool ViagemAberta(DadoViagem v) { return Estagio >= 1 && NivelRaposa >= v.nivel; }
        /// <summary>O que a viagem traz: mana, experiência, Fragmentos e runas.</summary>
        public double[] TrazDaViagem(DadoViagem v, double fragmentosPorAbate)
        {
            int l = NivelRaposa; double m = ManaPorSegundo, k = (1 + l / 25.0) * FxM("exp"), sh = HordasAbertas ? fragmentosPorAbate : 0; double[] o;
            switch (v.id) { case "bosque": o = new[] { (m + ManaPorToque) * 600 * k, 150.0 + 10 * l, 0, 0 }; break; case "ruinas": o = new[] { m * 1800 * k, 500.0 + 20 * l, sh * 15, 0 }; break; case "picos": o = new[] { m * 7200 * k, 2000.0 + 40 * l, sh * 40, 0 }; break; default: o = new[] { m * 14400 * k, 5000.0 + 60 * l, sh * 60, 1.0 + l / 25 }; break; }
            if (Tem("mapa")) o[0] *= 2; o[0] = Math.Max(o[0], 100); return o;
        }
        public bool Viaja(DadoViagem v, double agora, double fragmentosPorAbate)
        {
            if (EmViagem || !ViagemAberta(v)) return false; var r = E.raposa; var t = TrazDaViagem(v, fragmentosPorAbate); r.viagem = v.id; r.viagemDura = DuraViagem(v); r.viagemFim = agora + r.viagemDura; r.trazMana = t[0]; r.trazXp = t[1]; r.trazFragmentos = t[2]; r.trazRunas = t[3]; return true;
        }
        /// <summary>Entrega o que a raposa trouxe: mana, experiência, Fragmentos e runas. Nulo se ela não voltou.</summary>
        public double[] RecebeViagem(double agora)
        {
            if (!Voltou(agora)) return null; var r = E.raposa; var t = new[] { r.trazMana, r.trazXp, r.trazFragmentos, r.trazRunas }; r.viagem = ""; r.viagens++; Ganhar(t[0]); E.fragmentos += t[2]; E.runas += t[3]; GanhaXp(t[1]); return t;
        }
    }
}
