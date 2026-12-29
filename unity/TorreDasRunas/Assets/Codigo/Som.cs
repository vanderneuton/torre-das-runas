using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Sons gerados por conta, sem arquivos de áudio, como no jogo original.</summary>
    public class Som
    {
        const int Taxa = 44100; static readonly int[] Penta = { 0, 2, 4, 7, 9 }; readonly AudioSource _s; readonly Dictionary<string, AudioClip> _c = new Dictionary<string, AudioClip>(); int _nota; float _ultimo;
        /// <summary>Volume dos efeitos, de 0 a 1.</summary>
        public float Volume { get { return _s.volume; } set { _s.volume = Mathf.Clamp01(value); } }
        // um pouco mais fortes, para o volume de fábrica (80% de 80%) soar como no jogo original; os picos ficam presos
        static float[] Forte(float[] b) { for (int i = 0; i < b.Length; i++) b[i] = Compositor.Teto(b[i] * 1.15f); return b; }
        public Som(GameObject g) { _s = g.AddComponent<AudioSource>(); _s.playOnAwake = false; _s.spatialBlend = 0; }
        // sino: senoide com um harmônico leve e um pouco de eco
        static void Sino(float[] b, float em, int midi, float vol, float dur)
        {
            float f = 440 * Mathf.Pow(2, (midi - 69) / 12f); int ini = (int)(em * Taxa);
            for (int e = 0; e < 4; e++) { float v = vol * Mathf.Pow(0.32f, e); int o = ini + (int)(e * 0.11f * Taxa); for (int i = 0; o + i < b.Length && i < dur * Taxa; i++) { float t = i / (float)Taxa; b[o + i] += (Mathf.Sin(t * f * 2 * Mathf.PI) + 0.25f * Mathf.Sin(t * f * 2.01f * 2 * Mathf.PI)) * v * Mathf.Min(1, t / 0.004f) * Mathf.Exp(-t * 7.6f / dur); } }
        }
        void Toca(string nome, float vol, float dur, float passo, params int[] notas)
        {
            if (!_c.TryGetValue(nome, out var clip)) { float total = dur + passo * notas.Length + 0.4f; var b = new float[(int)(total * Taxa)]; for (int i = 0; i < notas.Length; i++) Sino(b, i * passo, notas[i], vol, dur); int s = Mathf.Min(b.Length, Taxa / 50); for (int i = 0; i < s; i++) b[b.Length - 1 - i] *= i / (float)s; clip = AudioClip.Create(nome, b.Length, 1, Taxa, false); clip.SetData(Forte(b), 0); _c[nome] = clip; }
            _s.PlayOneShot(clip);
        }
        public void Toque() { _nota = Time.unscaledTime - _ultimo < 0.6f ? (_nota + 1) % 15 : 0; _ultimo = Time.unscaledTime; Toca("toque" + _nota, 0.14f, 0.5f, 0, 72 + Penta[_nota % 5] + 12 * (_nota / 5)); }
        static readonly int[] Memoria = { 72, 74, 76, 79, 81, 84, 86, 88 };
        /// <summary>Nota dos treinos, de 1 em diante.</summary>
        public void Nota(int n) { int k = Memoria[(n - 1 + 8) % 8]; Toca("nota" + k, 0.15f, 0.7f, 0, k); }
        public void Erro() { if (!_c.TryGetValue("erro", out var clip)) { var b = new float[(int)(0.5f * Taxa)]; Tom(b, 0, 220, 140, 0.16f, 0.45f, 1); clip = AudioClip.Create("erro", b.Length, 1, Taxa, false); clip.SetData(Forte(b), 0); _c["erro"] = clip; } _s.PlayOneShot(clip); }
        public void Compra() { Toca("compra", 0.16f, 0.4f, 0.07f, 79, 84); }
        public void Melhoria() { Toca("melhoria", 0.16f, 0.7f, 0.08f, 67, 71, 74, 79); }
        public void Invocacao() { Toca("invocacao", 0.16f, 0.7f, 0.09f, 76, 79, 84); }
        public void Circulo() { Toca("circulo", 0.15f, 1.6f, 0.12f, 60, 64, 67, 72, 76, 79); }
        public void Cometa() { Toca("cometa", 0.12f, 0.9f, 0.05f, 84, 88, 91, 96); }
        // ---------- batalha ----------
        // tom que desliza de f0 a f1; forma: 0 senoide, 1 triângulo, 2 dente de serra
        static void Tom(float[] b, float em, float f0, float f1, float vol, float dur, int forma)
        {
            int o = (int)(em * Taxa); double fase = 0; for (int i = 0; o + i < b.Length && i < dur * Taxa; i++) { float t = i / (dur * Taxa), f = f0 * Mathf.Pow(f1 / f0, t); fase += f / Taxa; float x = (float)(fase - System.Math.Floor(fase)), y = forma == 0 ? Mathf.Sin(x * 2 * Mathf.PI) : forma == 1 ? 4 * Mathf.Abs(x - 0.5f) - 1 : (2 * x - 1) * 0.6f; b[o + i] += y * vol * Mathf.Min(1, i / 90f) * (1 - t) * (1 - t); }
        }
        // chiado filtrado que vai de f0 a f1
        static void Chiado(float[] b, float em, float f0, float f1, float vol, float dur)
        {
            var r = new System.Random(7); int o = (int)(em * Taxa); float y = 0, z = 0; for (int i = 0; o + i < b.Length && i < dur * Taxa; i++) { float t = i / (dur * Taxa), k = 1 - Mathf.Exp(-2 * Mathf.PI * f0 * Mathf.Pow(f1 / f0, t) / Taxa); y += ((float)r.NextDouble() * 2 - 1 - y) * k; z += (y - z) * k; b[o + i] += z * vol * 2.2f * Mathf.Min(1, i / 200f) * (1 - t); }
        }
        readonly Dictionary<string, float> _quando = new Dictionary<string, float>();
        /// <summary>Sons da batalha. Os que se repetem muito têm um intervalo mínimo, para não virar barulho.</summary>
        public void Batalha(string nome)
        {
            float agora = Time.unscaledTime, min = nome == "escudo" ? 0.12f : nome == "abate" ? 0.06f : 0.03f; if (_quando.TryGetValue(nome, out float q) && agora - q < min) return; _quando[nome] = agora;
            if (!_c.TryGetValue(nome, out var clip))
            {
                float dur = nome == "vitoria" || nome == "derrota" || nome == "horda" ? 2.6f : nome == "chefe" || nome == "abateChefe" || nome == "sinfonia" ? 1.6f : 0.9f; var b = new float[(int)(dur * Taxa)];
                switch (nome)
                {
                    case "escudo": Tom(b, 0, 200, 90, 0.16f, 0.18f, 0); Chiado(b, 0, 1800, 500, 0.1f, 0.12f); break;
                    case "abate": Chiado(b, 0, 2400, 300, 0.14f, 0.22f); Sino(b, 0.02f, 88, 0.05f, 0.4f); break;
                    case "abateChefe": Chiado(b, 0, 2400, 200, 0.2f, 0.5f); Tom(b, 0, 110, 40, 0.35f, 0.5f, 0); Sino(b, 0.05f, 86, 0.07f, 0.8f); Sino(b, 0.17f, 91, 0.07f, 0.8f); break;
                    case "golpe": Tom(b, 0, 900, 220, 0.13f, 0.13f, 1); break;
                    case "horda": Tom(b, 0, 146.8f, 146.8f, 0.09f, 1, 2); Tom(b, 0, 220, 220, 0.07f, 1, 2); Tom(b, 0.7f, 174.6f, 174.6f, 0.09f, 1.5f, 2); Tom(b, 0.7f, 220, 220, 0.07f, 1.5f, 2); for (int i = 0; i < 5; i++) Tom(b, i * 0.35f, 120, 45, 0.3f, 0.3f, 0); break;
                    case "chefe": Tom(b, 0, 98, 65, 0.16f, 1.2f, 2); Tom(b, 0, 90, 35, 0.35f, 0.6f, 0); break;
                    case "vitoria": { int[] n = { 67, 71, 74, 79 }; for (int i = 0; i < 4; i++) Sino(b, i * 0.13f, n[i], 0.13f, 1); foreach (int m in new[] { 79, 83, 86 }) Sino(b, 0.6f, m, 0.09f, 1.6f); break; }
                    case "derrota": { int[] n = { 69, 65, 62, 57 }; for (int i = 0; i < 4; i++) Sino(b, i * 0.22f, n[i], 0.13f, 1.2f); break; }
                    case "sinfonia": { int[] n = { 72, 76, 79, 84, 88 }; for (int i = 0; i < 5; i++) Sino(b, i * 0.07f, n[i], 0.1f, 1); break; }
                    case "f_fogo": Chiado(b, 0, 500, 1800, 0.1f, 0.35f); Chiado(b, 0.36f, 1500, 120, 0.4f, 0.5f); Tom(b, 0.36f, 130, 40, 0.35f, 0.45f, 0); break;
                    case "f_raio": case "f_cadeia": Chiado(b, 0.3f, 7000, 900, 0.22f, 0.35f); Tom(b, 0.36f, 1400, 90, 0.1f, 0.3f, 2); break;
                    case "f_gelo": case "f_vento": Chiado(b, 0, 900, 5000, 0.14f, 0.7f); for (int i = 0; i < 4; i++) Sino(b, 0.25f + i * 0.06f, 96 - i * 3, 0.04f, 0.4f); break;
                    case "f_cura": { int[] n = { 72, 76, 79 }; for (int i = 0; i < 3; i++) Sino(b, i * 0.09f, n[i], 0.12f, 0.8f); break; }
                }
                for (int i = 0; i < Taxa / 50; i++) b[b.Length - 1 - i] *= i / (Taxa / 50f); clip = AudioClip.Create(nome, b.Length, 1, Taxa, false); clip.SetData(Forte(b), 0); _c[nome] = clip;
            }
            _s.PlayOneShot(clip);
        }
        /// <summary>Trovão: longe (0,5) ou em cima da torre (1).</summary>
        public void Trovao(float k) { string nome = k > 0.8f ? "trovao" : "trovao longe"; if (!_c.TryGetValue(nome, out var clip)) { var b = new float[(int)(2.4f * Taxa)]; Chiado(b, 0, k > 0.8f ? 5000 : 900, 90, 0.35f * k, 1.6f); Tom(b, 0.05f, 85, 32, 0.32f * k, 1.4f, 0); Chiado(b, 0.5f, 500, 60, 0.3f * k, 1.8f); for (int i = 0; i < Taxa / 50; i++) b[b.Length - 1 - i] *= i / (Taxa / 50f); clip = AudioClip.Create(nome, b.Length, 1, Taxa, false); clip.SetData(Forte(b), 0); _c[nome] = clip; } _s.PlayOneShot(clip); }
        public void Despertar() { Toca("despertar", 0.14f, 2.4f, 0.16f, 48, 55, 60, 64, 67, 72, 79, 84); }
    }
}
