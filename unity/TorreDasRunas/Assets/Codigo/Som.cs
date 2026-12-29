using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Sons gerados por conta, sem arquivos de áudio, como no jogo original.</summary>
    public class Som
    {
        const int Taxa = 44100; static readonly int[] Penta = { 0, 2, 4, 7, 9 }; readonly AudioSource _s; readonly Dictionary<string, AudioClip> _c = new Dictionary<string, AudioClip>(); int _nota; float _ultimo;
        public bool Ligado { get { return !_s.mute; } set { _s.mute = !value; } }
        public Som(GameObject g) { _s = g.AddComponent<AudioSource>(); _s.playOnAwake = false; _s.spatialBlend = 0; }
        // sino: senoide com um harmônico leve e um pouco de eco
        static void Sino(float[] b, float em, int midi, float vol, float dur)
        {
            float f = 440 * Mathf.Pow(2, (midi - 69) / 12f); int ini = (int)(em * Taxa);
            for (int e = 0; e < 4; e++) { float v = vol * Mathf.Pow(0.32f, e); int o = ini + (int)(e * 0.11f * Taxa); for (int i = 0; o + i < b.Length && i < dur * Taxa; i++) { float t = i / (float)Taxa; b[o + i] += (Mathf.Sin(t * f * 2 * Mathf.PI) + 0.25f * Mathf.Sin(t * f * 2.01f * 2 * Mathf.PI)) * v * Mathf.Min(1, t / 0.004f) * Mathf.Exp(-t * 7.6f / dur); } }
        }
        void Toca(string nome, float vol, float dur, float passo, params int[] notas)
        {
            if (!_c.TryGetValue(nome, out var clip)) { float total = dur + passo * notas.Length + 0.4f; var b = new float[(int)(total * Taxa)]; for (int i = 0; i < notas.Length; i++) Sino(b, i * passo, notas[i], vol, dur); int s = Mathf.Min(b.Length, Taxa / 50); for (int i = 0; i < s; i++) b[b.Length - 1 - i] *= i / (float)s; clip = AudioClip.Create(nome, b.Length, 1, Taxa, false); clip.SetData(b, 0); _c[nome] = clip; }
            _s.PlayOneShot(clip);
        }
        public void Toque() { _nota = Time.unscaledTime - _ultimo < 0.6f ? (_nota + 1) % 15 : 0; _ultimo = Time.unscaledTime; Toca("toque" + _nota, 0.14f, 0.5f, 0, 72 + Penta[_nota % 5] + 12 * (_nota / 5)); }
        public void Compra() { Toca("compra", 0.16f, 0.4f, 0.07f, 79, 84); }
        public void Melhoria() { Toca("melhoria", 0.16f, 0.7f, 0.08f, 67, 71, 74, 79); }
        public void Invocacao() { Toca("invocacao", 0.16f, 0.7f, 0.09f, 76, 79, 84); }
        public void Circulo() { Toca("circulo", 0.15f, 1.6f, 0.12f, 60, 64, 67, 72, 76, 79); }
        public void Despertar() { Toca("despertar", 0.14f, 2.4f, 0.16f, 48, 55, 60, 64, 67, 72, 79, 84); }
    }
}
