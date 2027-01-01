using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A animação rápida de cada botão das abas: ao tocar, o desenho faz o que ele é (o martelo bate, o livro folheia, a raposa pula...) e termina igual ao ícone parado.</summary>
    public partial class Interface
    {
        class Gesto { public VisualElement Q, Foto, Luz; public string Id; public float T = -1, L, A, Dura; }
        readonly List<Gesto> _gestos = new List<Gesto>(); int _abaTocada = -1;
        const float EsperaDoGesto = 0.34f;

        /// <summary>Põe o ícone numa caixinha que sabe se mexer.</summary>
        Gesto ComGesto(VisualElement foto, float larg, float alto, string id)
        {
            var g = new Gesto { Q = Ignora(new VisualElement()), Foto = foto, Id = id, L = larg, A = alto }; g.Q.style.width = larg; g.Q.style.height = alto; g.Q.style.flexShrink = 0; g.Q.Add(foto); g.Luz = Ignora(Solto(g.Q, 0, 0, 0, 0)); g.Luz.generateVisualContent += c => { if (g.T >= 0) Enfeita(c, g); }; return g;
        }
        void Mexe(Gesto g)
        {
            if (Opc.calmo) return; g.T = 0; g.Dura = DuraDoGesto(g.Id); if (!_gestos.Contains(g)) _gestos.Add(g); Posa(g);
        }
        static float DuraDoGesto(string id) { switch (id) { case "fus": case "atlas": case "path": case "reino": case "mage": case "selo": case "mem": return 0.55f; case "fest": case "alqr": case "alq": case "fish": return 0.6f; default: return 0.48f; } }
        void PassoDosGestos(float dt)
        {
            for (int i = _gestos.Count - 1; i >= 0; i--)
            {
                var g = _gestos[i]; g.T += dt / g.Dura; if (g.T >= 1) { g.T = -1; _gestos.RemoveAt(i); g.Foto.style.scale = new Scale(Vector3.one); g.Foto.style.rotate = new Rotate(Angle.Degrees(0)); g.Foto.style.translate = new Translate(0, 0); g.Luz.MarkDirtyRepaint(); } else Posa(g);
            }
        }
        static float Seno(float x) { return Mathf.Sin(x * Mathf.PI); }
        static float Macio(float x) { x = Mathf.Clamp01(x); return x * x * (3 - 2 * x); }
        static float Trecho(float k, float a, float b) { return Mathf.Clamp01((k - a) / (b - a)); }

        /// <summary>Posição do ícone no instante k (0 a 1). Sai do lugar e volta exatamente ao desenho parado.</summary>
        void Posa(Gesto g)
        {
            float k = g.T, x = 0, y = 0, sx = 1, sy = 1, r = 0, s = g.A, f = 1 - k; bool pe = false; // pe: gira e estica a partir do chão
            switch (g.Id)
            {
                case "forja": r = k < 0.35f ? -20 * Macio(k / 0.35f) : k < 0.5f ? Mathf.Lerp(-20, 12, Trecho(k, 0.35f, 0.5f)) : 12 * Mathf.Cos(Trecho(k, 0.5f, 1) * 9) * (1 - Trecho(k, 0.5f, 1)); pe = true; if (k > 0.5f) sy = 1 - 0.1f * (1 - Trecho(k, 0.5f, 0.75f)); break; // martelada
                case "fus": case "atlas": r = 360 * Macio(k); sx = sy = 1 - 0.12f * Seno(k); break; // as runas giram e se juntam
                case "path": r = 360 * Macio(k); break; // o dia vira noite
                case "reino": pe = true; r = 9 * Mathf.Sin(k * Mathf.PI * 4) * f; sx = sy = 1 + 0.1f * Seno(k); break; // o vento bate no moinho
                case "castelo": case "gar": case "upg": case "arvore": pe = true; sy = 1 + 0.26f * Mathf.Sin(k * Mathf.PI * 2.5f) * f; sx = 1 - 0.13f * Mathf.Sin(k * Mathf.PI * 2.5f) * f; break; // cresce
                case "list": case "spells": case "lib": sx = Mathf.Abs(Mathf.Cos(Macio(k) * Mathf.PI)) * 0.95f + 0.05f; sx = Mathf.Lerp(sx, 1, k > 0.97f ? 1 : 0); y = -s * 0.07f * Seno(k); break; // vira a página
                case "esp": case "mage": sx = Mathf.Cos(Macio(k) * Mathf.PI * 2); y = -s * 0.06f * Seno(k); break; // dá uma volta inteira
                case "arm": case "war": pe = true; float q = Trecho(k, 0, 0.3f); x = 0; sy = 1 - 0.16f * Seno(Mathf.Min(1, k * 2.2f)); sx = 1 + 0.1f * Seno(Mathf.Min(1, k * 2.2f)); r = k > 0.3f ? 7 * Mathf.Sin(k * 26) * f : -5 * q; break; // leva o golpe e segura
                case "pact": x = s * 0.07f * Mathf.Sin(k * 44) * f; sx = sy = 1 + 0.2f * Seno(k); break; // ruge
                case "relic": case "fam": r = 24 * Mathf.Sin(k * Mathf.PI * 3) * f; break; // balança no cordão
                case "achs": case "des": y = -s * 0.2f * Seno(k); sx = sy = 1 + 0.12f * Seno(k); r = 8 * Mathf.Sin(k * Mathf.PI * 2) * f; break; // ergue a taça
                case "fish": x = s * 0.16f * Mathf.Sin(k * Mathf.PI * 2); y = s * 0.04f * Mathf.Sin(k * Mathf.PI * 4); r = 11 * Mathf.Sin(k * Mathf.PI * 4) * f; break; // nada
                case "ceu": r = 144 * Macio(k) * (k < 1 ? 1 : 0); sx = sy = 1 + 0.25f * Seno(k); if (k > 0.99f) r = 0; break; // a estrela rodopia (144 graus: cai no mesmo desenho)
                case "pexp": case "pet": case "evo": case "ppet": case "hat": { pe = true; float j = Trecho(k, 0.15f, 0.7f); y = -s * 0.28f * Seno(j); float a = k < 0.15f ? Seno(k / 0.15f) : k > 0.7f ? Seno(Trecho(k, 0.7f, 1)) : 0; sy = 1 - 0.18f * a + 0.08f * Seno(j); sx = 1 + 0.13f * a - 0.05f * Seno(j); r = g.Id == "pexp" ? 9 * Mathf.Sin(j * Mathf.PI * 2) : -7 * Seno(j); break; } // pula
                case "cps": { float b = Mathf.Abs(Mathf.Sin(k * Mathf.PI * 3)); sx = sy = 1 - 0.13f * b * (1 - k * 0.4f); break; } // três toques seguidos
                case "mem": sx = sy = 1 + 0.06f * Seno(k); break;
                case "selo": r = -10 * Seno(k); break;
                case "equ": pe = true; r = 20 * Mathf.Sin(k * Mathf.PI * 3) * f; break; // quase cai e se equilibra
                case "alqr": case "alq": pe = true; r = 6 * Mathf.Sin(k * Mathf.PI * 5) * f; sy = 1 + 0.07f * Mathf.Sin(k * Mathf.PI * 4) * f; break; // borbulha
                case "up": { float b = Trecho(k, 0.42f, 1); sx = sy = k > 0.42f ? 1 + 0.17f * Mathf.Cos(b * 8) * (1 - b) : 1; r = k > 0.42f ? 6 * Mathf.Sin(b * 14) * (1 - b) : 0; break; } // a flecha acerta o alvo
                case "tre": y = -s * 0.24f * Mathf.Abs(Mathf.Sin(k * Mathf.PI * 2)) * (1 - 0.35f * k); r = -6 * Mathf.Sin(k * Mathf.PI * 2); break; // levanta o peso duas vezes
                case "daily": r = -6 * Seno(k); y = -s * 0.05f * Seno(k); break;
                case "contr": { float b = Trecho(k, 0.35f, 0.55f); sx = sy = k < 0.35f ? 1 + 0.16f * Macio(k / 0.35f) : 1.16f - 0.26f * b + 0.1f * Trecho(k, 0.55f, 0.8f); if (k > 0.8f) sx = sy = 1; break; } // carimba
                case "fest": r = 14 * Mathf.Sin(k * Mathf.PI * 4) * f; y = -s * 0.1f * Seno(k); break; // dança
                case "rel": r = 9 * Mathf.Sin(k * Mathf.PI * 6) * f; pe = true; break;
                case "awk": sx = 0.45f + 0.55f * Mathf.Abs(Mathf.Cos(k * Mathf.PI * 3)); y = -s * 0.16f * Seno(k); break; // bate as asas
                case "ati": pe = true; r = 17 * Mathf.Sin(k * Mathf.PI * 3) * f; break; // a placa balança
                case "cos": r = -22 * Seno(k); sx = sy = 1 + 0.08f * Seno(k); break;
                case "volta": x = -s * 0.24f * Seno(k); break;
                case "nao": x = 5 * Mathf.Sin(k * Mathf.PI * 5) * f; break;
                case "moeda": sx = Mathf.Cos(Macio(k) * Mathf.PI * 4); y = -3 * Seno(k); break;
                case "engrenagem": r = 180 * Macio(k); break;
                default: sx = sy = 1 + 0.15f * Seno(k); break;
            }
            if (pe) { float h = s * 0.46f, a = r * Mathf.Deg2Rad; x += h * Mathf.Sin(a); y += h * (1 - sy * Mathf.Cos(a)); }
            g.Foto.style.scale = new Scale(new Vector3(sx, sy, 1)); g.Foto.style.rotate = new Rotate(Angle.Degrees(r)); g.Foto.style.translate = new Translate(x, y); g.Luz.MarkDirtyRepaint();
        }

        static readonly Color Brasa = H("#ffb347"), Folhinha = H("#8fe36a"), Bolha = H("#9dff7a"), AguaClara = H("#a8ecff"), PapelClaro = H("#fff6d8"), Carimbo = H("#e8404f"); static readonly Color[] Festa = { H("#ff6a8a"), H("#ffd84a"), H("#6fe3ff"), H("#9dff7a"), H("#c79bff") };
        /// <summary>Os enfeites por cima do ícone: faíscas, folhas, bolhas, flecha, carimbo...</summary>
        void Enfeita(MeshGenerationContext c, Gesto g)
        {
            var p = c.painter2D; float k = g.T, s = g.A; var m = new Vector2(g.L / 2, s / 2); Vector2 P(float x, float y) { return m + new Vector2(x, y) * s; }
            void Chispa(float de, Vector2 o, int n, float a0, float a1, float longe, Color cor, Color outra) { float t = Trecho(k, de, 1); if (t <= 0 || t >= 1) return; float d = 1 - (1 - t) * (1 - t); for (int i = 0; i < n; i++) { float a = Mathf.Lerp(a0, a1, n > 1 ? i / (float)(n - 1) : 0.5f); Estrela(c, o + new Vector2(Mathf.Cos(a), -Mathf.Sin(a)) * s * (0.12f + longe * d * (0.75f + 0.25f * (i % 2))) + new Vector2(0, s * 0.18f * t * t), s * 0.105f * (1 - t) + 0.5f, i % 2 == 0 ? cor : outra); } }
            void Sobe(int n, Color cor, float alto, bool anel) { for (int i = 0; i < n; i++) { float t = Trecho(k, i * 0.08f, 0.6f + i * 0.08f); if (t <= 0 || t >= 1) continue; var o = P((i - (n - 1) / 2f) * 0.5f / n + 0.05f * Mathf.Sin(t * 9 + i * 2), 0.02f - alto * t); float r = s * (0.035f + 0.03f * (i % 3) / 2f) * Mathf.Min(1, (1 - t) * 3); if (anel) { p.strokeColor = Tinta; p.lineWidth = 4; p.BeginPath(); p.Arc(o, r, 0, 360); p.Stroke(); p.strokeColor = cor; p.lineWidth = 2; p.BeginPath(); p.Arc(o, r, 0, 360); p.Stroke(); } else { Disco(p, o, r + 1.5f, Tinta); Disco(p, o, r, cor); } } }
            void Traco(Vector2 a, Vector2 b, float larg, Color cor) { p.lineCap = LineCap.Round; p.strokeColor = cor; p.lineWidth = larg; p.BeginPath(); p.MoveTo(a); p.LineTo(b); p.Stroke(); }
            void Anel(float t, Color cor) { if (t <= 0 || t >= 1) return; cor.a = 1 - t; p.strokeColor = cor; p.lineWidth = 1 + s * 0.06f * (1 - t); p.BeginPath(); p.Arc(m, s * (0.3f + 0.34f * t), 0, 360); p.Stroke(); }
            switch (g.Id)
            {
                case "forja": Chispa(0.48f, P(0, -0.02f), 8, 0.1f, 3.04f, 0.5f, Brasa, H("#fff1a8")); break;
                case "fus": Anel(Trecho(k, 0.45f, 1), H("#e0b8ff")); Chispa(0.5f, m, 6, 0, 5.24f, 0.45f, H("#e0b8ff"), AguaClara); break;
                case "castelo": Chispa(0.1f, P(0, 0.3f), 6, 0.3f, 2.84f, 0.5f, H("#ffe27a"), AguaClara); break;
                case "gar": case "arvore": case "upg": Chispa(0.1f, P(0, -0.1f), 6, 0.2f, 2.94f, 0.45f, g.Id == "gar" ? Folhinha : H("#ffe27a"), g.Id == "gar" ? H("#ffb0d8") : AguaClara); break;
                case "list": case "lib": Chispa(0.3f, P(0, -0.1f), 5, 0.5f, 2.64f, 0.5f, H("#ffe27a"), AguaClara); break;
                case "spells": Chispa(0.25f, P(0, -0.1f), 7, 0.4f, 2.74f, 0.5f, H("#ff8a3a"), H("#ffe27a")); break;
                case "path": Chispa(0.45f, m, 6, 0, 5.24f, 0.42f, H("#ffd84a"), H("#c79bff")); break;
                case "esp": { float t = Trecho(k, 0.5f, 0.95f); if (t > 0 && t < 1) Estrela(c, P(-0.16f + 0.3f * t, -0.2f + 0.25f * t), s * 0.26f * Seno(t), Color.white); break; }
                case "mage": case "cos": for (int i = 0; i < 5; i++) { float t = Trecho(k, i * 0.07f, 0.72f + i * 0.07f), a = t * 7 + i * 1.257f; if (t > 0 && t < 1) { var o = P(0.42f * Mathf.Cos(a), 0.34f - 0.75f * t); if (g.Id == "mage") Estrela(c, o, s * 0.1f * Seno(t) + 0.5f, i % 2 == 0 ? H("#ffe27a") : AguaClara); else { Disco(p, o, s * 0.09f * Seno(t) + 1.5f, Tinta); Disco(p, o, s * 0.09f * Seno(t), Festa[i]); } } } break;
                case "arm": case "war": Anel(Trecho(k, 0.05f, 0.7f), H("#8fe8ff")); break;
                case "pact": for (int l = -1; l < 2; l += 2) for (int i = 0; i < 3; i++) { float t = Trecho(k, i * 0.1f, 0.6f + i * 0.12f); if (t <= 0 || t >= 1) continue; var o = P(l * (0.34f + 0.05f * i), 0.3f - 0.6f * t); Disco(p, o, s * 0.08f * (1 - t) + 1.5f, Tinta); Disco(p, o, s * 0.08f * (1 - t), t < 0.4f ? H("#ffe27a") : H("#ff6a2a")); } break;
                case "relic": case "fam": case "rel": Chispa(0.2f, P(0, g.Id == "relic" ? 0.12f : -0.1f), 5, 0.3f, 2.84f, 0.42f, g.Id == "relic" ? H("#ffb0d8") : H("#ffe27a"), AguaClara); break;
                case "achs": case "des": Chispa(0.15f, P(0, -0.15f), 8, 0, 3.14f, 0.5f, H("#fff1a8"), H("#ffd84a")); break;
                case "atlas": case "ceu": case "awk": Chispa(0.35f, m, 6, 0.5f, 5.74f, 0.46f, H("#fff1a8"), AguaClara); break;
                case "fish": Sobe(5, AguaClara, 0.6f, true); break;
                case "alqr": case "alq": Sobe(6, Bolha, 0.62f, false); break;
                case "cps": for (int i = 0; i < 3; i++) Anel(Trecho(k, 0.1f + i * 0.28f, 0.44f + i * 0.28f), H("#fff1a8")); break;
                case "mem": for (int i = 0; i < 5; i++) { float t = Trecho(k, i * 0.15f, 0.36f + i * 0.15f); if (t > 0 && t < 1) { float a = -Mathf.PI / 2 + i * 1.2566f; var o = P(0.35f * Mathf.Cos(a), 0.35f * Mathf.Sin(a)); var z = Festa[(i + 2) % 5]; z.a = 0.55f * Seno(t); Disco(p, o, s * 0.2f * Seno(t), z); Estrela(c, o, s * 0.17f * Seno(t), Color.white); } } break; // as runas acendem na ordem
                case "selo": { Vector2 V(int i) { float a = -Mathf.PI / 2 + i * 2.513f; return P(-0.04f + 0.3f * Mathf.Cos(a), 0.3f * Mathf.Sin(a)); } float n = Macio(Trecho(k, 0, 0.8f)) * 5; var z = H("#fff1a8"); z.a = Mathf.Min(1, (1 - k) * 5); for (int i = 0; i < 5 && i < n; i++) { var a = V(i); var b = Vector2.Lerp(a, V(i + 1), Mathf.Min(1, n - i)); Traco(a, b, s * 0.06f, z); if (n - i <= 1 && k < 0.8f) Estrela(c, b, s * 0.15f, Color.white); } break; } // a pena desenha o selo
                case "equ": Anel(Trecho(k, 0.6f, 1), H("#9dffb0")); break;
                case "up": { float t = Trecho(k, 0, 0.42f); if (t < 1) { var o = Vector2.Lerp(P(1.1f, -0.9f), P(0.02f, -0.02f), t * t); var d = new Vector2(0.77f, -0.63f) * s * 0.42f; Traco(o, o + d, s * 0.13f, Tinta); Traco(o, o + d, s * 0.06f, H("#ffd84a")); Disco(p, o + d, s * 0.07f, AguaClara); } Anel(Trecho(k, 0.42f, 1), H("#ffe27a")); Chispa(0.42f, m, 6, 0.3f, 5.54f, 0.45f, H("#ffe27a"), Color.white); break; }
                case "tre": case "nao": break;
                case "daily": { float t = Trecho(k, 0.1f, 0.5f), a = Mathf.Min(1, (1 - k) * 5); var z = H("#8ff06a"); z.a = a; var w = Tinta; w.a = a; Vector2 q0 = P(-0.3f, 0.02f), q1 = P(-0.08f, 0.24f), q2 = P(0.34f, -0.3f); for (int v = 0; v < 2; v++) { float l = s * (v == 0 ? 0.24f : 0.14f); var cor = v == 0 ? w : z; if (t > 0) Traco(q0, Vector2.Lerp(q0, q1, Mathf.Min(1, t * 2.5f)), l, cor); if (t > 0.4f) Traco(q1, Vector2.Lerp(q1, q2, (t - 0.4f) / 0.6f), l, cor); } break; } // o visto
                case "contr": { float t = Trecho(k, 0.4f, 1); if (t > 0) { Anel(t, Carimbo); Chispa(0.4f, m, 6, 0.3f, 5.54f, 0.42f, Carimbo, PapelClaro); } break; }
                case "fest": for (int i = 0; i < 12; i++) { float a = 0.25f + i * 0.24f, t = k, v = 0.55f + 0.3f * (i * 7 % 5) / 5f; var o = P(Mathf.Cos(a) * v * t * 1.1f, 0.05f - Mathf.Sin(a) * v * t * 1.6f + 1.0f * t * t); float q = s * 0.055f * Mathf.Min(1, (1 - t) * 4), h = q * Mathf.Cos(t * 16 + i); p.fillColor = Festa[i % 5]; p.BeginPath(); p.MoveTo(o + new Vector2(-q, -h)); p.LineTo(o + new Vector2(q, -h * 0.6f)); p.LineTo(o + new Vector2(q * 0.8f, h)); p.LineTo(o + new Vector2(-q * 0.8f, h * 0.8f)); p.ClosePath(); p.Fill(); } break; // confete
                case "reino": case "ati": case "pexp": case "pet": case "evo": case "ppet": case "hat": { float t = Trecho(k, 0.62f, 1); if (g.Id != "reino" && g.Id != "ati" && t > 0 && t < 1) for (int l = -1; l < 2; l += 2) for (int i = 0; i < 2; i++) { var z = PapelClaro; z.a = 0.85f * (1 - t); Disco(p, P(l * (0.24f + 0.3f * t + 0.1f * i), 0.42f - 0.1f * t * (i + 1)), s * (0.05f + 0.05f * t), z); } break; } // poeira da queda
                case "moeda": Chispa(0.1f, m, 5, 0.2f, 2.94f, 1.2f, Color.white, H("#ffe27a")); break;
            }
        }
    }
}
