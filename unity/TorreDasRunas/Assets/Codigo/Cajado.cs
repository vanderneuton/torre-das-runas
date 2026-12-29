using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    /// <summary>A magia do cajado a cada toque: Cajado em Repouso, Rajada Rúnica, Transbordo, Centelha Rara, Fervor com Erupção e a Concentração Arcana. Mesmas contas do jogo original.</summary>
    public partial class Economia
    {
        /// <summary>O que o último toque soltou além da mana comum: nome (repouso, rajada, transbordo, centelha, erupcao) e quanto.</summary>
        public readonly List<KeyValuePair<string, double>> Magias = new List<KeyValuePair<string, double>>();
        public Func<double> Sorte = new Random().NextDouble; double _repousa = double.NaN, _fervor, _fervorEm;
        void Solta(string nome, double v) { if (!(v > 0) || double.IsInfinity(v)) return; Ganhar(v); Magias.Add(new KeyValuePair<string, double>(nome, v)); }

        // ---------- Cajado em Repouso: sem tocar, a gema junta mana para o próximo toque ----------
        double RepousoMin { get { return Tem("paciente") ? 15 : 30; } }
        double RepousoMax { get { return Tem("cisterna") ? 600 : 300; } }
        double Repousou(double agora) { if (double.IsNaN(_repousa)) _repousa = agora; return Math.Min(RepousoMax, agora - _repousa); }
        /// <summary>Quanto a gema está carregada, de 0 a 1. Acima de 0,35 o próximo toque já solta a carga.</summary>
        public double Carga(double agora) { double s = Repousou(agora), a = RepousoMin, b = RepousoMax; return s < a ? s / a * 0.35 : 0.35 + 0.65 * (s - a) / (b - a); }
        void SoltaCarga(double agora) { double s = Repousou(agora); _repousa = agora; if (s < RepousoMin) return; int n = Magias.Count; Solta("repouso", ManaDeAgora * s * (Tem("cisterna") ? 0.15 : 0.1)); if (Magias.Count > n) E.cargas++; }

        // ---------- depois da mana do toque ----------
        public int RajadaCada { get { return Tem("cadencia") ? 75 : 100; } }
        /// <summary>De 0 a 1 nos últimos 10 toques antes da Rajada Rúnica.</summary>
        public double RajadaPerto { get { int c = RajadaCada; double n = E.toques % c; return n >= c - 10 ? (n - (c - 11)) / 10 : 0; } }
        public double Fervor(double agora) { return Math.Max(0, _fervor - (Tem("brasa") ? 0.1 : 0.2) * Math.Max(0, agora - _fervorEm)); }
        void MagiaDoToque(double v, double agora)
        {
            if (E.toques % RajadaCada == 0) { int n = Magias.Count; Solta("rajada", ManaDeAgora * (Tem("ressoar") ? 60 : 30)); if (Magias.Count > n) E.rajadas++; }
            if (Transborda && ++_transbordou >= ToquesDoTransbordo) { Transborda = false; _proxTransbordo = double.NaN; int n = Magias.Count; Solta("transbordo", ManaDeAgora * (Tem("enxurrada") ? 120 : 60)); if (Magias.Count > n) E.transbordos++; }
            if (v > 0 && Sorte() < (Tem("lapidada") ? 0.05 : 0.03) * (ComElixir("estelar") ? 2 : 1)) { Solta("centelha", v * ((Tem("estelar") ? 20 : 10) - 1)); E.centelhas++; }
            if (!(v > 0)) return; _fervor = Math.Min(1, Fervor(agora) + 0.05); _fervorEm = agora; if (_fervor >= 0.7) Ganhar(v); if (_fervor >= 1) { int n = Magias.Count; Solta("erupcao", ManaDeAgora * (Tem("vulcao") ? 40 : 20)); if (Magias.Count > n) E.erupcoes++; _fervor = 0; }
        }
        public int VezesDaCentelha { get { return Tem("estelar") ? 20 : 10; } }

        // ---------- Transbordo: de 3 em 3 a 6 em 6 minutos, 25 toques em 8 s ----------
        public const int ToquesDoTransbordo = 25; int _transbordou; double _transbordaAte, _proxTransbordo = double.NaN;
        public bool Transborda { get; private set; } public int ToquesNoTransbordo { get { return _transbordou; } }
        public void ComecaTransbordo(double agora) { Transborda = true; _transbordou = 0; _transbordaAte = agora + (Tem("comporta") ? 12 : 8); }
        public void PassaCajado(double agora, bool horda)
        {
            if (Transborda) { if (horda || agora > _transbordaAte) { Transborda = false; _proxTransbordo = double.NaN; } return; }
            if (double.IsNaN(_proxTransbordo)) { _proxTransbordo = agora + 180 + Sorte() * 180; return; } if (horda || E.afinidade < 200 || agora < _proxTransbordo) return; ComecaTransbordo(agora);
        }

        // ---------- Concentração Arcana: +1% de produção por minuto com o jogo aberto ----------
        public int Foco { get; private set; }
        public void Concentra(double segundos) { int m = (int)Math.Min(Tem("meditacao") ? 45 : 30, Math.Max(0, Math.Floor(segundos / 60))); Foco = m; if (m > E.focoMax) E.focoMax = m; }
        public double MultFoco { get { return 1 + (Tem("clareza") ? 2 : 1) / 100.0 * Foco; } }
    }
}
