using System;

namespace TorreDasRunas
{
    /// <summary>Compõe a música da torre, acorde por acorde, só com contas (igual ao jogo original): coro suave, baixo, harpa que nunca repete igual e tambores na horda. Não usa nada do Unity, para rodar em segundo plano.</summary>
    public class Compositor
    {
        public class Clima { public float Bpm, Coro, Harpa; public int[][] Acordes; public bool Tambores; }
        static readonly int[] Dm = { 50, 57, 62, 65, 69 }, Bb = { 46, 53, 62, 65, 70 }, F = { 41, 53, 60, 65, 69 }, C = { 48, 55, 60, 64, 67 }, Gm = { 43, 55, 62, 67, 70 }, La = { 45, 52, 61, 64, 69 };
        static readonly Clima Dia = new Clima { Bpm = 66, Coro = 1400, Harpa = 0.45f, Acordes = new[] { Dm, Bb, F, C } }, Noite = new Clima { Bpm = 60, Coro = 900, Harpa = 0.3f, Acordes = new[] { Dm, Bb, Gm, La } }, Horda = new Clima { Bpm = 92, Coro = 1100, Harpa = 0.55f, Acordes = new[] { Dm, Bb, Gm, La }, Tambores = true };
        public static Clima De(string nome) { return nome == "horda" ? Horda : nome == "noite" ? Noite : Dia; }
        /// <summary>Um trecho pronto: som nos dois lados (esquerda, direita, esquerda...) e quando o próximo deve começar. O resto é a cauda, que soa por cima dele.</summary>
        public class Trecho { public float[] Som; public double Dura; }

        public const int Taxa = 44100; readonly Random _r; int _acorde; float[] _seco, _eco;
        public Compositor(int semente) { _r = new Random(semente); }
        static float Hz(int midi) { return 440 * (float)Math.Pow(2, (midi - 69) / 12.0); }
        const double Volta = Math.PI * 2;

        /// <summary>Compõe o próximo acorde: 16 colcheias.</summary>
        public Trecho Proximo(string clima)
        {
            var m = De(clima); var a = m.Acordes[_acorde++ % 4]; double batida = 60.0 / m.Bpm, dura = batida * 8; int n = (int)((dura * 1.06 + 2.2) * Taxa); _seco = new float[n]; _eco = new float[n];
            for (int i = 1; i < 4; i++) Coro(a[i], dura, m.Coro); Tom(0, Hz(a[0] - 12), Hz(a[0] - 12), 0.16f, dura * 0.95, 0.1f);
            for (int e = 0; e < 16; e++)
            {
                double t = e * batida / 2; if (_r.NextDouble() < m.Harpa * (e % 2 == 0 ? 1 : 0.6)) Sino(t, a[2 + _r.Next(3)] + 12 * _r.Next(2), 0.05f + (float)_r.NextDouble() * 0.03f, batida * 2.2, 0.6f);
                if (!m.Tambores) continue; if (e % 4 == 0) Tom(t, 55 * 2.2f, 55 * 0.6f, e % 8 == 0 ? 0.34f : 0.22f, 0.4, 0.15f); if (e >= 14) Tom(t, 85 * 2.2f, 85 * 0.6f, 0.16f, 0.2, 0.15f); if (e % 2 == 1) Chiado(t, 0.018f, 0.05);
            }
            var s = new float[n * 2]; Salao(s); return new Trecho { Som = s, Dura = dura };
        }
        void Poe(int i, float v, float eco) { _seco[i] += v; _eco[i] += v * eco; }
        // sobe em "sobe" segundos e cai em curva até quase nada
        static float Curva(double t, double sobe, double dur) { return t < sobe ? (float)(t / sobe) : (float)Math.Exp(-9.21 * (t - sobe) / dur); }
        void Tom(double em, float f0, float f1, float vol, double dur, float eco)
        {
            int o = (int)(em * Taxa), n = Math.Min(_seco.Length - o, (int)((dur + 0.01) * Taxa)); double fase = 0, f = f0, k = Math.Pow(f1 / f0, 1 / (dur * Taxa)); double q = Math.Pow(1e-4 / vol, 1 / (dur * Taxa)), g = vol; int s = (int)(0.01 * Taxa);
            for (int i = 0; i < n; i++) { fase += f / Taxa; f *= k; if (i > s) g *= q; Poe(o + i, (float)(Math.Sin(fase * Volta) * (i < s ? vol * i / s : g)), eco); }
        }
        // harpa: triângulo com um harmônico leve
        void Sino(double em, int midi, float vol, double dur, float eco)
        {
            int o = (int)(em * Taxa), n = Math.Min(_seco.Length - o, (int)((dur + 0.05) * Taxa)); double f = Hz(midi) / Taxa, x = 0;
            for (int i = 0; i < n; i++) { x += f; double y = x - Math.Floor(x), tri = 1 - 4 * Math.Abs(y - 0.5); Poe(o + i, (float)(tri + 0.25 * Math.Sin(x * 2.01 * Volta)) * vol * Curva(i / (double)Taxa, 0.004, dur), eco); }
        }
        void Chiado(double em, float vol, double dur) { int o = (int)(em * Taxa), n = Math.Min(_seco.Length - o, (int)((dur + 0.01) * Taxa)); float antes = 0; for (int i = 0; i < n; i++) { float x = (float)_r.NextDouble() * 2 - 1, y = (x - antes) * 0.5f; antes = x; Poe(o + i, y * vol * Curva(i / (double)Taxa, 0.002, dur), 0.05f); } }
        // coro: duas serras um pouco desafinadas, com os agudos cortados
        void Coro(int midi, double dura, float corte)
        {
            double w = Volta * corte / Taxa, al = Math.Sin(w) / (2 * 1.06), a0 = 1 + al, b1 = (1 - Math.Cos(w)) / a0, b0 = b1 / 2, a1 = -2 * Math.Cos(w) / a0, a2 = (1 - al) / a0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, p = _r.NextDouble(), q = _r.NextDouble(), fa = Hz(midi) * Math.Pow(2, -6 / 1200.0) / Taxa, fb = Hz(midi) * Math.Pow(2, 6 / 1200.0) / Taxa; int n = Math.Min(_seco.Length, (int)(dura * 1.05 * Taxa));
            for (int i = 0; i < n; i++)
            {
                p += fa; if (p >= 1) p -= 1; q += fb; if (q >= 1) q -= 1; double x = Serra(p, fa) + Serra(q, fb), y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; double t = i / (dura * Taxa), g = t < 0.35 ? t / 0.35 : t < 0.7 ? 1 : 1 - (t - 0.7) / 0.35; Poe(i, (float)(y * g * 0.045), 0.7f);
            }
        }
        // dente de serra sem o chiado das quinas
        static double Serra(double p, double d) { double y = 2 * p - 1; if (p < d) { double t = p / d; y -= t + t - t * t - 1; } else if (p > 1 - d) { double t = (p - 1) / d; y -= t * t + t + t + 1; } return y; }
        // eco de salão de pedra: oito ecos curtos que se realimentam e dois que os espalham, um pouco diferentes em cada ouvido
        static readonly int[] Voltas = { 1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617 }, Espalha = { 556, 441, 341, 225 };
        void Salao(float[] s)
        {
            int n = _seco.Length; var u = new float[n]; for (int l = 0; l < 2; l++)
            {
                Array.Clear(u, 0, n); foreach (int v in Voltas) { int d = v + l * 23, j = 0; var b = new float[d]; float baixo = 0; for (int i = 0; i < n; i++) { float y = b[j]; baixo = y * 0.75f + baixo * 0.25f; b[j] = _eco[i] * 0.12f + baixo * 0.8f; if (++j == d) j = 0; u[i] += y; } }
                foreach (int v in Espalha) { int d = v + l * 23, j = 0; var b = new float[d]; for (int i = 0; i < n; i++) { float y = b[j], x = u[i]; u[i] = y - x; b[j] = x + y * 0.5f; if (++j == d) j = 0; } }
                int fim = Taxa / 4; for (int i = 0; i < n; i++) s[i * 2 + l] = Teto((_seco[i] + u[i] * 0.45f) * 1.15f) * Math.Min(1, (n - i) / (float)fim);
            }
        }
        /// <summary>Segura os picos com suavidade, para nunca estalar.</summary>
        public static float Teto(float x) { float a = Math.Abs(x); return a < 0.7f ? x : Math.Sign(x) * (0.7f + 0.3f * (float)Math.Tanh((a - 0.7f) / 0.3f)); }
    }
}
