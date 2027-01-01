using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A animação rápida de cada botão das abas: quando o mouse passa por cima, o desenho faz o que ele é (o martelo bate, o livro folheia, a raposa pula...) e termina igual ao ícone parado.</summary>
    public partial class Interface
    {
        class Gesto { public VisualElement Q, Foto, Luz; public VisualElement[] Pecas; public string[] Nomes; public int Usa; public string Id; public float T = -1, L, A, Dura; public bool Sob; public VisualElement[] Partes; }
        // desenhos com partes que se mexem sozinhas (ferramentas/arte/icones.py); juntas e paradas, são iguais ao desenho inteiro
        static readonly Dictionary<string, string[]> PartesDe = new Dictionary<string, string[]> { { "forja", new[] { "base", "martelo" } }, { "fus", new[] { "arcos", "verde", "rosa", "azul", "roxa" } }, { "spells", new[] { "base", "fogo", "raio", "gelo" } }, { "cps", new[] { "sol", "cristal", "dez" } },
            { "atlas", new[] { "base", "g0" } }, { "fish", new[] { "livro", "rabo", "peixe" } }, { "hist", new[] { "base", "pena" } }, { "des", new[] { "base", "fogo" } }, { "ceu", new[] { "lua", "estrela" } }, { "evo", new[] { "caudas", "cabeca" } }, { "ppet", new[] { "cabeca", "pincel" } }, { "hat", new[] { "cabeca", "chapeu" } },
            { "mem", new[] { "base", "cristal", "m0", "m1", "m2", "m3", "m4" } }, { "selo", new[] { "base", "pena" } }, { "equ", new[] { "base", "cajado" } }, { "esp", new[] { "espelho", "vulto" } }, { "up", new[] { "alvo", "flecha" } }, { "daily", new[] { "base", "v0", "v1", "v2", "lapis" } }, { "contr", new[] { "papel", "assina", "carimbo", "pena" } },
            { "gar", new[] { "base", "f0", "f1", "f2" } }, { "alq", new[] { "fogo", "base" } }, { "reino", new[] { "base", "pas" } }, { "alqr", new[] { "base", "liquido", "relogio" } } };
        // em que altura da pilha de partes entra o desenho de luz (linhas, raios): embaixo da pena e do lápis, por exemplo
        static readonly Dictionary<string, int> LuzEntre = new Dictionary<string, int> { { "mem", 1 }, { "selo", 1 }, { "contr", 1 }, { "daily", 1 } };
        readonly List<Gesto> _gestos = new List<Gesto>(); int _abaTocada = -1;

        /// <summary>Põe o ícone numa caixinha que sabe se mexer.</summary>
        Gesto ComGesto(VisualElement foto, float larg, float alto, string id)
        {
            var g = new Gesto { Q = Ignora(new VisualElement()), Foto = foto, Id = id, L = larg, A = alto }; g.Q.style.width = larg; g.Q.style.height = alto; g.Q.style.flexShrink = 0; g.Q.Add(foto); g.Luz = Ignora(Solto(g.Q, 0, 0, 0, 0)); g.Luz.generateVisualContent += c => { if (g.T >= 0) Enfeita(c, g); };
            if (PartesDe.TryGetValue(id, out var ps)) { foto.style.backgroundImage = StyleKeyword.None; g.Partes = new VisualElement[ps.Length]; for (int i = 0; i < ps.Length; i++) { var v = Ignora(Solto(foto, 0, 0, 0, 0)); Troca(v, "b_opc_" + (id == "cps" ? "combo" : id) + "_" + ps[i]); g.Partes[i] = v; } if (LuzEntre.TryGetValue(id, out int li)) { g.Luz.RemoveFromHierarchy(); foto.Insert(li, g.Luz); } }
            return g;
        }
        Gesto Mexe(Gesto g)
        {
            g.Sob = true; if (Opc.calmo || g.T >= 0) return g; g.T = 0; g.Dura = DuraDoGesto(g.Id); if (!_gestos.Contains(g)) _gestos.Add(g); Posa(g); return g;
        }
        // estes continuam enquanto o mouse estiver em cima; os outros tocam uma vez só
        static bool Continua(string id) { return Array.IndexOf(Uma, id) < 0; }
        static readonly string[] Uma = { "path", "nao", "moeda", "engrenagem", "volta", "fam", "upg", "war", "rel", "awk", "pet", "tre", "ati", "cos", "arm", "pact" };
        /// <summary>Solta uma pecinha do efeito (bolha, folha, runa...) neste ponto do desenho. t: tamanho; r: giro.</summary>
        void Solta(Gesto g, string nome, float x, float y, float t, float r = 0, float op = 1)
        {
            if (t <= 0.004f || g.Usa >= 14) return; if (g.Pecas == null) { g.Pecas = new VisualElement[14]; g.Nomes = new string[14]; } int i = g.Usa++; var v = g.Pecas[i]; float q = g.A * 0.3f; if (v == null) { v = g.Pecas[i] = Ignora(new VisualElement()); v.style.position = Position.Absolute; v.style.width = v.style.height = q; v.style.left = g.L / 2 - q / 2; v.style.top = g.A / 2 - q / 2; g.Q.Add(v); }
            if (g.Nomes[i] != nome) { g.Nomes[i] = nome; Troca(v, "b_fx_" + nome); } v.style.display = DisplayStyle.Flex; v.style.translate = new Translate(x * g.A, y * g.A); v.style.scale = new Scale(Vector3.one * (t / 0.3f)); v.style.rotate = new Rotate(Angle.Degrees(r)); v.style.opacity = op;
        }
        static void Guarda(Gesto g) { if (g.Pecas != null) for (int i = g.Usa; i < 14; i++) if (g.Pecas[i] != null) g.Pecas[i].style.display = DisplayStyle.None; }
        /// <summary>Aumenta uma parte sem tirar um ponto dela do lugar.</summary>
        static void Estica(VisualElement v, float s, float px, float py, float sx, float sy) { v.style.scale = new Scale(new Vector3(sx, sy, 1)); v.style.translate = new Translate(px * (1 - sx) * s, py * (1 - sy) * s); }
        static void Gira(VisualElement v, float s, float px, float py, float graus) { Roda(v, s, px, py, graus, true); }
        static void Anda(VisualElement v, float s, float x, float y) { v.style.translate = new Translate(x * s, y * s); }
        // pontos dos desenhos (icones_abas.py escreve todos eles ao gerar as imagens)
        static readonly Vector2[] PMem = { new Vector2(0, -0.318f), new Vector2(-0.336f, -0.075f), new Vector2(-0.207f, 0.32f), new Vector2(0.207f, 0.32f), new Vector2(0.336f, -0.075f) }, PSelo = { new Vector2(-0.012f, -0.154f), new Vector2(-0.152f, 0.28f), new Vector2(0.216f, 0.012f), new Vector2(-0.24f, 0.012f), new Vector2(0.129f, 0.28f) },
            PVisto = { new Vector2(-0.232f, -0.164f), new Vector2(-0.19f, -0.114f), new Vector2(-0.098f, -0.239f) }, PNome = { new Vector2(-0.219f, 0.137f), new Vector2(-0.184f, 0.069f), new Vector2(-0.15f, 0.146f), new Vector2(-0.107f, 0.077f), new Vector2(-0.073f, 0.146f), new Vector2(-0.022f, 0.111f), new Vector2(0.038f, 0.129f) }, PArv = { new Vector2(-0.34f, -0.008f), new Vector2(-0.222f, -0.251f), new Vector2(0, -0.345f), new Vector2(0.222f, -0.251f), new Vector2(0.34f, -0.008f) };
        static readonly Color[] CorMem = { H("#ffc02e"), H("#ff5f9a"), H("#4a9cff"), H("#b06cff"), H("#2fd0a8") };
        /// <summary>O lápis das tarefas: onde está a ponta no instante k, qual visto está fazendo e quanto dele já fez (0 a 1).</summary>
        static Vector2 Lapis(float k, out int qual, out float feito)
        {
            Vector2 V(int i, int j) { return PVisto[j] + new Vector2(0, 0.2093f * i); } var fim = V(2, 2); feito = 0; qual = 0; if (k < 0.1f) return Vector2.Lerp(fim, V(0, 0), Macio(k / 0.1f));
            float u = (k - 0.1f) / 0.3f; qual = Mathf.Min(2, (int)u); u -= qual; if (u > 1) u = 1; feito = Mathf.Clamp01(u / 0.68f); if (feito < 1) return feito < 0.35f ? Vector2.Lerp(V(qual, 0), V(qual, 1), feito / 0.35f) : Vector2.Lerp(V(qual, 1), V(qual, 2), (feito - 0.35f) / 0.65f);
            if (qual == 2) return fim; float w = Macio((u - 0.68f) / 0.32f); return Vector2.Lerp(V(qual, 2), V(qual + 1, 0), w) + new Vector2(0.03f, -0.03f) * Seno(w);
        }
        static Vector2 NoNome(float n) { int i = Mathf.Clamp((int)n, 0, 5); return Vector2.Lerp(PNome[i], PNome[i + 1], Mathf.Clamp01(n - i)); }
        /// <summary>Gira uma parte em volta de um ponto do desenho (em fração do tamanho, a partir do meio).</summary>
        static void Roda(VisualElement v, float s, float px, float py, float graus, bool deitado) { float a = graus * Mathf.Deg2Rad, c = Mathf.Cos(a), n = Mathf.Sin(a); v.style.translate = new Translate((px - px * c + py * n) * s, (py - px * n - py * c) * s); v.style.rotate = new Rotate(Angle.Degrees(deitado ? graus : 0)); }
        static void Orbita(VisualElement v, float s, float cx, float cy, float x, float y, float graus) { float a = graus * Mathf.Deg2Rad, c = Mathf.Cos(a), n = Mathf.Sin(a), dx = x - cx, dy = y - cy; v.style.translate = new Translate((cx + dx * c - dy * n - x) * s, (cy + dx * n + dy * c - y) * s); }
        void PosaPartes(Gesto g)
        {
            float k = Mathf.Repeat(g.T, 1), s = g.A; var v = g.Partes; switch (g.Id)
            {
                case "forja": Roda(v[1], s, 0.31f, 0.05f, k < 0.45f ? 38 * Macio(k / 0.45f) : k < 0.6f ? Mathf.Lerp(38, -9, Mathf.Pow(Trecho(k, 0.45f, 0.6f), 2)) : -9 * (1 - Macio(Trecho(k, 0.66f, 1))), true); break; // o martelo sobe e bate na bigorna
                case "fus": Roda(v[0], s, -0.01f, 0.01f, 360 * k, true); Orbita(v[1], s, 0, 0.02f, -0.3f, 0.25f, 360 * k); Orbita(v[2], s, 0, 0.02f, 0.3f, 0.23f, 360 * k); Orbita(v[3], s, 0, 0.02f, -0.01f, -0.27f, 360 * k); break; // as três runas giram em volta da roxa, sem virar de cabeça para baixo
                case "spells": { float f = Seno(k), q = 1 + 0.13f * Mathf.Sin(k * Mathf.PI * 6) * f, w = 1 - 0.07f * Mathf.Sin(k * Mathf.PI * 6) * f; v[1].style.scale = new Scale(new Vector3(w, q, 1)); v[1].style.translate = new Translate(0, -s * 0.1f * (q - 1)); bool pisca = k > 0.12f && k < 0.2f || k > 0.3f && k < 0.36f || k > 0.62f && k < 0.7f; v[2].style.translate = new Translate(pisca ? s * 0.02f : 0, pisca ? -s * 0.015f : 0); v[2].style.opacity = pisca ? 0.35f : 1; Roda(v[3], s, 0.33f, -0.16f, 60 * Macio(k), true); break; }
                case "cps": { float b = Mathf.Abs(Mathf.Sin(k * Mathf.PI * 3)); Estica(v[1], s, 0, 0, 1 - 0.16f * b, 1 - 0.16f * b); Estica(v[0], s, 0, 0, 1 + 0.06f * b, 1 + 0.06f * b); float z = 1 + 0.16f * Seno(Trecho(k, 0.66f, 1)); Estica(v[2], s, 0.3f, 0.3f, z, z); break; } // três toques seguidos no cristal
                case "atlas": Troca(v[1], "b_opc_atlas_g" + (int)(Mathf.Min(k, 0.999f) * 30)); break; // só o globo gira
                case "fish": { float y = 0.025f * Mathf.Sin(k * Mathf.PI * 2), a = 4 * Mathf.Sin(k * Mathf.PI * 2); Roda(v[1], s, 0, 0, a, true); Roda(v[2], s, 0, 0, a, true); float w = 1 - 0.34f * Mathf.Abs(Mathf.Sin(k * Mathf.PI * 4)); v[1].style.scale = new Scale(new Vector3(w, 1, 1)); Anda(v[1], s, 0.157f * (1 - w), y); Anda(v[2], s, 0, y); break; } // nada no lugar, batendo o rabo
                case "des": { float q = Mathf.Sin(k * Mathf.PI * 6); Estica(v[1], s, 0, 0.19f, 1 - 0.07f * q, 1 + 0.12f * q); break; }
                case "ceu": { float q = 1 + 0.1f * Seno(k); Estica(v[1], s, 0.158f, -0.056f, q, q); break; }
                case "evo": { float a = 7 * Mathf.Sin(k * Mathf.PI * 2); Gira(v[0], s, 0, 0.143f, a); break; } // as caudas abanam
                case "ppet": Anda(v[1], s, 0.11f * Mathf.Sin(k * Mathf.PI * 4), 0.05f * Mathf.Sin(k * Mathf.PI * 2)); break; // o pincel pinta de um lado para o outro
                case "hat": { float j = Trecho(k, 0.12f, 0.7f), a = k < 0.12f ? Seno(k / 0.12f) : k > 0.7f ? Seno(Trecho(k, 0.7f, 0.95f)) : 0; Gira(v[1], s, 0, 0, 10 * Mathf.Sin(j * Mathf.PI * 2) * (1 - j)); Anda(v[1], s, 0, -0.13f * Seno(j) + 0.02f * a); v[1].style.scale = new Scale(new Vector3(1 + 0.06f * a, 1 - 0.08f * a, 1)); break; } // o chapéu pula e cai no lugar
                case "mem": for (int i = 0; i < 5; i++) { float t = Trecho(k, 0.1f + i * 0.16f, 0.3f + i * 0.16f), q = 1 + 0.24f * Seno(t); Estica(v[2 + i], s, PMem[i].x, PMem[i].y, q, q); } { float q = 1 + 0.07f * Mathf.Abs(Mathf.Sin(k * Mathf.PI * 6)); Estica(v[1], s, 0, 0.03f, q, q); } break;
                case "selo": { float n = Trecho(k, 0.04f, 0.86f) * 5; int i = Mathf.Min(4, (int)n); var o = Vector2.Lerp(PSelo[i], PSelo[(i + 1) % 5], Macio(n - i)) - PSelo[0]; Anda(v[1], s, o.x, o.y); break; } // a pena segue as linhas do selo
                case "equ": Gira(v[1], s, -0.005f, 0.253f, 26 * Mathf.Sin(k * Mathf.PI * 5) * (1 - k) * (1 - k * 0.3f)); break; // quase cai para um lado, quase cai para o outro e se equilibra
                case "esp": { float q = Seno(Trecho(k, 0, 0.9f)), z = 1 + 0.2f * q; Estica(v[1], s, 0, 0.2f, z, z); break; } // o vulto vem para a frente do vidro
                case "up": { float a = Macio(Trecho(k, 0, 0.42f)), b = Trecho(k, 0.46f, 0.56f), d = 0.3f * a * (1 - b * b); Anda(v[1], s, 0.743f * d, -0.669f * d); float q = Trecho(k, 0.56f, 1), z = 1 - 0.08f * Mathf.Sin(q * 14) * (1 - q); Estica(v[0], s, -0.05f, 0.04f, z, z); if (q > 0) Gira(v[1], s, -0.075f, 0.013f, 7 * Mathf.Sin(q * 30) * (1 - q)); break; } // a flecha sai, volta voando e fica tremendo no alvo
                case "daily": { var o = Lapis(k, out int q, out float f) - PVisto[2] - new Vector2(0, 0.4186f); Anda(v[4], s, o.x, o.y); for (int i = 0; i < 3; i++) v[1 + i].style.opacity = k < 0.1f ? 1 - k / 0.1f : i < q || i == q && f >= 1 ? 1 : 0; break; } // o lápis faz os três vistos
                case "hist": { float a = Mathf.Sin(k * Mathf.PI); Roda(v[1], s, 0, 0, 7 * Mathf.Sin(k * Mathf.PI * 6) * a, true); Anda(v[1], s, -0.3f * a + 0.05f * Mathf.Sin(k * Mathf.PI * 14) * a, -0.3f * a); break; } // a pena escreve na capa
                case "contr":
                {
                    float n = Trecho(k, 0.1f, 0.6f) * 6; var o = k < 0.1f ? Vector2.Lerp(PNome[6], PNome[0], Macio(k / 0.1f)) : NoNome(n); o -= PNome[6]; Anda(v[3], s, o.x, o.y); v[1].style.opacity = k < 0.1f ? 1 - k / 0.1f : n >= 6 ? 1 : 0;
                    float c = Trecho(k, 0.64f, 0.76f), z = 1 + 0.9f * (1 - c * c); if (k < 0.1f) z = 1; Estica(v[2], s, 0.133f, 0.214f, z, z); v[2].style.opacity = k < 0.1f ? 1 - k / 0.1f : k < 0.64f ? 0 : Mathf.Min(1, c * 3); break;
                } // a pena assina e o selo de cera carimba
                case "gar": for (int i = 0; i < 3; i++) { float a = (6 + i) * Mathf.Sin(k * Mathf.PI * 2 + 0) * (i == 1 ? -1 : 1); Gira(v[1 + i], s, i == 0 ? -0.324f : i == 1 ? 0.332f : 0.162f, 0.374f, a); } break; // as flores balançam
                case "alq": { float q = Mathf.Sin(k * Mathf.PI * 8); Estica(v[0], s, 0, 0.4f, 1 + 0.05f * q, 1 + 0.13f * Mathf.Abs(q)); break; }
                case "alqr": { float q = Mathf.Sin(k * Mathf.PI * 4); Estica(v[1], s, -0.05f, 0.4f, 1, 1 + 0.06f * q); Gira(v[2], s, 0.2f, 0.25f, 9 * Mathf.Sin(k * Mathf.PI * 10) * Seno(Trecho(k, 0.5f, 1))); break; } // o líquido ferve e o relógio toca
                case "reino": Gira(v[1], s, 0.024f, -0.126f, 180 * k); break; // só as pás do moinho giram
            }
        }
        static float DuraDoGesto(string id)
        {
            switch (id)
            {
                case "forja": return 0.62f; case "list": case "spells": return 1.1f; case "castelo": case "des": case "cps": return 1.2f; case "fus": return 1.9f; case "path": return 0.7f; case "atlas": return 2.4f; case "fish": case "hist": case "gar": case "arvore": case "lib": case "equ": return 2.2f; case "mem": return 2.8f; case "selo": return 3; case "daily": return 2.6f; case "contr": return 2.6f;
                case "reino": return 3.2f; case "alq": case "alqr": case "mage": case "evo": case "ppet": case "esp": case "hat": return 1.9f; case "relic": case "achs": case "ceu": case "up": case "fest": case "pexp": return 1.6f; case "fam": case "upg": case "war": case "rel": case "awk": case "pet": case "tre": case "ati": case "cos": case "arm": case "pact": return 0.8f; default: return 0.48f;
            }
        }
        void PassoDosGestos(float dt)
        {
            for (int i = _gestos.Count - 1; i >= 0; i--)
            {
                var g = _gestos[i]; g.T += dt / g.Dura * (Continua(g.Id) && !g.Sob ? 1.8f : 1); if (g.T >= 1 && g.Sob && Continua(g.Id) && g.Q.panel != null) g.T -= 1; if (g.T >= 1) { g.T = 0; if (g.Partes != null) { PosaPartes(g); foreach (var v in g.Partes) { v.style.scale = new Scale(Vector3.one); v.style.opacity = 1; v.style.translate = new Translate(0, 0); v.style.rotate = new Rotate(Angle.Degrees(0)); } } g.Usa = 0; Guarda(g); g.T = -1; _gestos.RemoveAt(i); g.Foto.style.scale = new Scale(Vector3.one); g.Foto.style.rotate = new Rotate(Angle.Degrees(0)); g.Foto.style.translate = new Translate(0, 0); g.Luz.MarkDirtyRepaint(); } else Posa(g);
            }
        }
        static float Seno(float x) { return Mathf.Sin(x * Mathf.PI); }
        static float Macio(float x) { x = Mathf.Clamp01(x); return x * x * (3 - 2 * x); }
        static float Trecho(float k, float a, float b) { return Mathf.Clamp01((k - a) / (b - a)); }

        /// <summary>Posição do ícone no instante k (0 a 1). Sai do lugar e volta exatamente ao desenho parado.</summary>
        void Posa(Gesto g)
        {
            g.Usa = 0; Efeito(g); Guarda(g); if (g.Partes != null) { PosaPartes(g); g.Luz.MarkDirtyRepaint(); return; }
            float k = g.T, x = 0, y = 0, sx = 1, sy = 1, r = 0, s = g.A, f = 1 - k; bool pe = false; // pe: gira e estica a partir do chão
            switch (g.Id)
            {
                case "path": r = 360 * Macio(k); break; // o dia vira noite
                case "list": case "castelo": case "lib": case "relic": case "achs": case "fest": case "mage": case "arvore": break; // parados: só soltam os efeitos
                case "upg": pe = true; sy = 1 + 0.2f * Mathf.Sin(k * Mathf.PI * 2.5f) * f; sx = 1 - 0.1f * Mathf.Sin(k * Mathf.PI * 2.5f) * f; break; // cresce
                case "fam": y = -s * 0.1f * Mathf.Abs(Mathf.Sin(k * Mathf.PI * 2)) * f; r = 6 * Mathf.Sin(k * Mathf.PI * 2) * f; break; // o gênio flutua
                case "cos": r = -7 * Mathf.Sin(k * Mathf.PI * 2); break;
                case "pexp": case "pet": { pe = true; float j = Trecho(k, 0.15f, 0.65f); y = -s * 0.2f * Seno(j); float a = k < 0.15f ? Seno(k / 0.15f) : k > 0.65f ? Seno(Trecho(k, 0.65f, 0.95f)) : 0; sy = 1 - 0.14f * a + 0.06f * Seno(j); sx = 1 + 0.1f * a - 0.04f * Seno(j); break; } // pula
                case "arm": case "war": pe = true; float q = Trecho(k, 0, 0.3f); x = 0; sy = 1 - 0.16f * Seno(Mathf.Min(1, k * 2.2f)); sx = 1 + 0.1f * Seno(Mathf.Min(1, k * 2.2f)); r = k > 0.3f ? 7 * Mathf.Sin(k * 26) * f : -5 * q; break; // leva o golpe e segura
                case "pact": x = s * 0.07f * Mathf.Sin(k * 44) * f; sx = sy = 1 + 0.2f * Seno(k); break; // ruge
                case "tre": y = -s * 0.24f * Mathf.Abs(Mathf.Sin(k * Mathf.PI * 2)) * (1 - 0.35f * k); r = -6 * Mathf.Sin(k * Mathf.PI * 2); break; // levanta o peso duas vezes
                case "rel": r = 9 * Mathf.Sin(k * Mathf.PI * 6) * f; pe = true; break;
                case "awk": sx = 0.45f + 0.55f * Mathf.Abs(Mathf.Cos(k * Mathf.PI * 3)); y = -s * 0.16f * Seno(k); break; // bate as asas
                case "ati": pe = true; r = 17 * Mathf.Sin(k * Mathf.PI * 3) * f; break; // a placa balança
                case "volta": x = -s * 0.24f * Seno(k); break;
                case "nao": x = 5 * Mathf.Sin(k * Mathf.PI * 5) * f; break;
                case "moeda": sx = Mathf.Cos(Macio(k) * Mathf.PI * 4); y = -3 * Seno(k); break;
                case "engrenagem": r = 180 * Macio(k); break;
                default: sx = sy = 1 + 0.15f * Seno(k); break;
            }
            if (pe) { float h = s * 0.46f, a = r * Mathf.Deg2Rad; x += h * Mathf.Sin(a); y += h * (1 - sy * Mathf.Cos(a)); }
            g.Foto.style.scale = new Scale(new Vector3(sx, sy, 1)); g.Foto.style.rotate = new Rotate(Angle.Degrees(r)); g.Foto.style.translate = new Translate(x, y); g.Luz.MarkDirtyRepaint();
        }

        static float Acaso(int i) { return Mathf.Repeat(Mathf.Sin(i * 12.9898f) * 43758.5453f, 1); }
        static void Setinha(Painter2D p, Vector2 o, float r)
        {
            for (int v = 0; v < 2; v++) { p.BeginPath(); p.MoveTo(o + new Vector2(0, -r)); p.LineTo(o + new Vector2(r * 0.9f, r * 0.1f)); p.LineTo(o + new Vector2(r * 0.38f, r * 0.1f)); p.LineTo(o + new Vector2(r * 0.38f, r)); p.LineTo(o + new Vector2(-r * 0.38f, r)); p.LineTo(o + new Vector2(-r * 0.38f, r * 0.1f)); p.LineTo(o + new Vector2(-r * 0.9f, r * 0.1f)); p.ClosePath(); if (v == 0) { p.strokeColor = Tinta; p.lineWidth = 3.4f; p.lineJoin = LineJoin.Round; p.Stroke(); } else { p.fillColor = H("#7be05a"); p.Fill(); } }
        }
/// <summary>As pecinhas que saem do desenho: bolhas, runas, pétalas, gotas, orbes...</summary>
        void Efeito(Gesto g)
        {
            float k = g.T; float Vida(int i, int n, float dura) { float z = i / (float)n * (1 - dura); return Trecho(k, z, z + dura); } float Some(float t) { return Mathf.Min(1, Mathf.Min(t * 5, (1 - t) * 4)); }
            switch (g.Id)
            {
                case "relic": for (int i = 0; i < 7; i++) { float t = Vida(i, 7, 0.45f); if (t <= 0 || t >= 1) continue; float a = Acaso(i + 2) * 6.28f, d = i == 0 ? 0 : 0.14f + 0.22f * Acaso(i + 20); Solta(g, "faisca", Mathf.Cos(a) * d, 0.19f + Mathf.Sin(a) * d * 0.8f, (i == 0 ? 0.34f : 0.15f) * Seno(t), 40 * t); } break;
                case "achs": for (int i = 0; i < 12; i++) { float t = Vida(i, 12, 0.55f); if (t <= 0 || t >= 1) continue; float a = 0.5f + 2.14f * Acaso(i + 5), v = 0.34f + 0.16f * Acaso(i + 30); Solta(g, "faisca", Mathf.Cos(a) * v * t * 1.3f, -0.36f - Mathf.Sin(a) * v * t * 1.5f + 0.5f * t * t, 0.15f * Some(t), 200 * t * (i % 2 * 2 - 1)); } break;
                case "atlas": for (int i = 0; i < 5; i++) { float t = Vida(i, 5, 0.4f); if (t <= 0 || t >= 1) continue; float a = 0.6f + i * 1.9f; Solta(g, "faisca", -0.046f + Mathf.Cos(a) * 0.36f, -0.04f + Mathf.Sin(a) * 0.33f, 0.13f * Seno(t)); } break;
                case "fish": for (int i = 0; i < 7; i++) { float t = Vida(i, 7, 0.6f); if (t <= 0 || t >= 1) continue; Solta(g, "bolhaazul", -0.24f + 0.03f * Mathf.Sin(t * 9 + i * 2) - 0.1f * Acaso(i), 0.06f - 0.52f * t, (0.07f + 0.06f * Acaso(i + 8)) * Some(t)); } for (int i = 0; i < 4; i++) { float t = Trecho(k, 0.1f + (i / 2) * 0.45f, 0.4f + (i / 2) * 0.45f); if (t <= 0 || t >= 1) continue; Solta(g, "gota", 0.36f + (i % 2) * 0.1f * t, -0.2f - 0.2f * t + 0.55f * t * t + 0.1f * (i % 2), 0.09f * Some(t)); } break;
                case "arvore": for (int i = 0; i < 5; i++) { float t = Trecho(k, i * 0.14f, 0.3f + i * 0.14f); if (t > 0 && t < 1) Solta(g, "faisca", PArv[i].x, PArv[i].y, 0.34f * Seno(t), 50 * t); } for (int i = 0; i < 6; i++) { float t = Vida(i, 6, 0.55f); if (t <= 0 || t >= 1) continue; Solta(g, "folha", (Acaso(i + 4) - 0.5f) * 0.7f + 0.06f * Mathf.Sin(t * 7 + i), -0.2f + 0.55f * t, 0.1f * Some(t), 60 * Mathf.Sin(t * 5 + i)); } break;
                case "cps": for (int b = 0; b < 2; b++) { float t = Trecho(k, 0.14f + b * 0.34f, 0.52f + b * 0.34f); if (t > 0 && t < 1) for (int i = 0; i < 7; i++) { float a = i * 0.898f + b * 0.45f, d = 0.16f + 0.34f * (1 - (1 - t) * (1 - t)); Solta(g, "faisca", Mathf.Cos(a) * d, Mathf.Sin(a) * d, 0.17f * (1 - t), 30 * t); } } break;
                case "des": for (int i = 0; i < 6; i++) { float t = Vida(i, 6, 0.55f); if (t <= 0 || t >= 1) continue; Solta(g, "faisca", (Acaso(i + 1) - 0.5f) * 0.3f, 0.02f - 0.42f * t, 0.1f * Some(t), 90 * t); } break;
                case "ceu": for (int i = 0; i < 6; i++) { float t = Vida(i, 6, 0.45f); if (t <= 0 || t >= 1) continue; float a = i * 2.4f; Solta(g, "faisca", 0.158f + Mathf.Cos(a) * 0.32f, -0.056f + Mathf.Sin(a) * 0.32f, 0.16f * Seno(t), 30 * t); } break;
                case "evo": for (int i = 0; i < 7; i++) { float t = Vida(i, 7, 0.5f); if (t <= 0 || t >= 1) continue; float a = 0.3f + 2.54f * Acaso(i + 11); Solta(g, "faisca", Mathf.Cos(a) * (0.3f + 0.2f * t), 0.08f - Mathf.Sin(a) * (0.3f + 0.2f * t), 0.14f * Seno(t)); } break;
                case "ppet": for (int i = 0; i < 5; i++) { float t = Vida(i, 5, 0.5f); if (t <= 0 || t >= 1) continue; Solta(g, "tinta", -0.26f + 0.13f * i, -0.02f + 0.1f * (i % 2), 0.13f * Mathf.Min(1, Mathf.Min(t * 6, (1 - t) * 3)), i * 50); } break;
                case "hat": for (int i = 0; i < 7; i++) { float t = Trecho(k, 0.16f + 0.05f * i, 0.62f + 0.05f * i); if (t <= 0 || t >= 1) continue; float a = 0.1f + 0.49f * i; Solta(g, "faisca", Mathf.Cos(a) * (0.2f + 0.3f * t), -0.04f - Mathf.Sin(a) * 0.34f * t, 0.13f * Seno(t)); } break;
                case "mem": for (int i = 0; i < 5; i++) { float t = Trecho(k, 0.16f + i * 0.16f, 0.34f + i * 0.16f); if (t <= 0 || t >= 1) continue; for (int j = 0; j < 3; j++) { float a = j * 2.1f + i; Solta(g, "faisca", PMem[i].x + Mathf.Cos(a) * (0.08f + 0.1f * t), PMem[i].y + Mathf.Sin(a) * (0.08f + 0.1f * t), 0.1f * Seno(t)); } } break;
                case "selo": { float n = Trecho(k, 0.04f, 0.86f) * 5; for (int i = 1; i <= 5; i++) { float t = Mathf.Clamp01((n - i) * 1.4f + (i == 5 ? Trecho(k, 0.86f, 1) * 1.4f : 0)); if (t > 0 && t < 1) Solta(g, "faisca", PSelo[i % 5].x, PSelo[i % 5].y, 0.24f * Seno(t), 60 * t); } float q = Trecho(k, 0.86f, 1); if (q > 0 && q < 1) for (int i = 0; i < 8; i++) { float a = i * 0.785f; Solta(g, "faisca", -0.012f + Mathf.Cos(a) * (0.1f + 0.3f * q), 0.1f + Mathf.Sin(a) * (0.1f + 0.3f * q), 0.14f * Seno(q)); } break; }
                case "equ": { float q = Trecho(k, 0.8f, 1); if (q > 0 && q < 1) for (int i = 0; i < 6; i++) { float a = i * 1.047f; Solta(g, "faisca", Mathf.Cos(a) * (0.1f + 0.16f * q), -0.275f + Mathf.Sin(a) * (0.1f + 0.16f * q), 0.13f * Seno(q)); } break; }
                case "alqr": for (int i = 0; i < 6; i++) { float t = Vida(i, 6, 0.5f); if (t <= 0 || t >= 1) continue; Solta(g, "bolha", -0.24f + 0.3f * Acaso(i + 3), 0.36f - 0.26f * t, (0.05f + 0.05f * Acaso(i)) * Some(t)); } for (int i = 0; i < 5; i++) { float t = Vida(i, 5, 0.6f); if (t <= 0 || t >= 1) continue; if (i % 2 == 0) Solta(g, "vapor", -0.013f + 0.08f * Mathf.Sin(t * 4 + i), -0.42f - 0.24f * t, 0.12f + 0.12f * t, 0, 0.9f * Some(t)); else Solta(g, "bolha", -0.013f + 0.12f * (i - 2) * t, -0.44f - 0.28f * t, 0.1f * Some(t)); } break;
                case "alq": for (int i = 0; i < 9; i++) { float t = Vida(i, 9, 0.55f); if (t <= 0 || t >= 1) continue; float x = (Acaso(i + 6) - 0.5f) * 0.44f; if (i % 3 == 0) Solta(g, "vapor", x * 0.7f + 0.05f * Mathf.Sin(t * 5 + i), -0.3f - 0.32f * t, 0.14f + 0.16f * t, 0, 0.9f * Some(t)); else Solta(g, "bolha", x * (1 + 0.5f * t), -0.27f - 0.3f * t, (0.08f + 0.06f * Acaso(i + 2)) * Some(t)); } break;
                case "esp": for (int i = 0; i < 6; i++) { float t = Trecho(k, 0.16f + i * 0.09f, 0.55f + i * 0.09f); if (t <= 0 || t >= 1) continue; float a = new[] { 0.3f, 2.5f, 5.2f, 3.9f, 1.4f, 0.0f }[i], d = 0.5f * t * t; Solta(g, i % 2 == 0 ? "orbe" : "runa2", 0.01f + Mathf.Cos(a) * d, 0.05f - Mathf.Sin(a) * d * 0.9f, (0.06f + 0.22f * t) * Mathf.Min(1, (1 - t) * 5)); } break; // as magias saem do espelho e crescem
                case "up": { float q = Trecho(k, 0.56f, 0.9f); if (q > 0 && q < 1) for (int i = 0; i < 8; i++) { float a = i * 0.785f + 0.3f; Solta(g, "faisca", -0.075f + Mathf.Cos(a) * (0.08f + 0.34f * q), 0.013f + Mathf.Sin(a) * (0.08f + 0.34f * q), 0.15f * (1 - q)); } break; }
                case "daily": { Lapis(k, out int v, out float f); if (k > 0.1f) for (int i = 0; i < 3; i++) { float q = Trecho(k, 0.3f + i * 0.3f, 0.42f + i * 0.3f); if (q > 0 && q < 1) for (int j = 0; j < 4; j++) { float a = j * 1.57f + 0.6f; Solta(g, "faisca", -0.17f + Mathf.Cos(a) * (0.08f + 0.1f * q), -0.17f + 0.2093f * i + Mathf.Sin(a) * (0.08f + 0.1f * q), 0.1f * Seno(q)); } } break; }
                case "contr": { float q = Trecho(k, 0.76f, 1); if (q > 0 && q < 1) for (int i = 0; i < 8; i++) { float a = i * 0.785f; Solta(g, "faisca", 0.133f + Mathf.Cos(a) * (0.12f + 0.16f * q), 0.214f + Mathf.Sin(a) * (0.12f + 0.16f * q), 0.12f * Seno(q)); } break; }
                case "gar": for (int i = 0; i < 6; i++) { float t = Vida(i, 6, 0.42f); if (t <= 0 || t >= 1) continue; float d = (i % 2 * 2 - 1) * (0.1f + 0.12f * Acaso(i)); Solta(g, "gota", d * t, 0.05f - 0.5f * t + 0.56f * t * t, 0.1f * Some(t)); } for (int i = 0; i < 6; i++) { float t = Vida(i, 6, 0.6f); if (t <= 0 || t >= 1) continue; Solta(g, i % 3 == 2 ? "folha" : "petala", -0.46f + 0.92f * Acaso(i + 7) + 0.14f * t, 0.24f - 0.56f * t + 0.05f * Mathf.Sin(t * 8 + i), 0.1f * Some(t), 200 * t + i * 50); } break;
                case "lib": for (int i = 0; i < 7; i++) { float t = Vida(i, 7, 0.6f); if (t <= 0 || t >= 1) continue; float a = (Acaso(i + 12) - 0.5f) * 0.7f; Solta(g, "runa" + i % 3, 0.02f + a * (0.3f + 0.9f * t) + 0.04f * Mathf.Sin(t * 6 + i), -0.05f - 0.5f * t, 0.15f * Some(t), 16 * Mathf.Sin(t * 5 + i)); } for (int i = 0; i < 6; i++) { float t = Vida(i, 6, 0.4f); if (t > 0 && t < 1) Solta(g, "faisca", (Acaso(i + 21) - 0.5f) * 0.9f, (Acaso(i + 41) - 0.7f) * 0.6f, 0.12f * Seno(t)); } break; // as runas saem do livro, que fica parado
                case "mage": for (int i = 0; i < 8; i++) { float t = Vida(i, 8, 0.55f); if (t <= 0 || t >= 1) continue; Solta(g, "faisca", (i % 2 * 2 - 1) * (0.24f + 0.16f * Acaso(i + 1)) + 0.03f * Mathf.Sin(t * 7 + i), 0.36f - 0.72f * t, 0.14f * Seno(t)); } break;
            }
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
                case "forja": Chispa(0.58f, P(-0.02f, -0.12f), 9, 0.1f, 3.04f, 0.42f, Brasa, H("#fff1a8")); break;
                case "castelo": // um monte de faíscas e setinhas saindo do castelo
                    for (int i = 0; i < 22; i++) { float z = i * 0.618f % 1, t = Trecho(k, z * 0.5f, z * 0.5f + 0.5f); if (t <= 0 || t >= 1) continue; float a = 0.35f + 2.45f * Acaso(i), d = 0.16f + 0.5f * (1 - (1 - t) * (1 - t)) * (0.7f + 0.3f * z); Estrela(c, P(Mathf.Cos(a) * d, 0.08f - Mathf.Sin(a) * d * 1.05f + 0.1f * t * t), s * (0.06f + 0.04f * z) * Mathf.Min(1, (1 - t) * 2.2f) + 0.4f, i % 3 == 0 ? H("#ffe27a") : i % 3 == 1 ? AguaClara : Color.white); }
                    for (int i = 0; i < 4; i++) { float t = Trecho(k, i * 0.14f, i * 0.14f + 0.55f); if (t <= 0 || t >= 1) continue; var o = P(new[] { -0.3f, 0.26f, -0.06f, 0.36f }[i], 0.2f - 0.68f * t); Setinha(p, o, s * 0.11f * Mathf.Min(1, Mathf.Min(t * 5, (1 - t) * 4))); } break;
                case "upg": Chispa(0.1f, P(0, -0.1f), 6, 0.2f, 2.94f, 0.45f, H("#ffe27a"), AguaClara); break;
                case "fam": case "rel": Chispa(0.2f, P(0, -0.1f), 5, 0.3f, 2.84f, 0.42f, H("#ffe27a"), AguaClara); break; case "awk": Chispa(0.35f, m, 6, 0.5f, 5.74f, 0.46f, H("#fff1a8"), AguaClara); break;
                case "mem": // o cristal manda um raio, da cor de cada runa, até ela
                    for (int i = 0; i < 5; i++)
                    {
                        float t = Trecho(k, 0.06f + i * 0.16f, 0.3f + i * 0.16f); if (t <= 0 || t >= 1) continue; Vector2 a = P(0, 0.03f), b = P(PMem[i].x, PMem[i].y), u = (b - a) / (b - a).magnitude, w = new Vector2(-u.y, u.x); float vai = Mathf.Min(1, t * 3), f = Mathf.Min(1, (1 - t) * 2.5f); var z = CorMem[i];
                        for (int v = 0; v < 3; v++) { var q = v == 0 ? z : v == 1 ? Color.Lerp(z, Color.white, 0.45f) : Color.white; if (v == 0) q.a = 0.45f; p.strokeColor = q; p.lineWidth = s * (v == 0 ? 0.13f : v == 1 ? 0.07f : 0.03f) * f; p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round; p.BeginPath(); p.MoveTo(a); for (int j = 1; j <= 6; j++) { float x = j / 6f; if (x > vai + 0.01f) break; p.LineTo(Vector2.Lerp(a, b, x) + w * (j == 6 ? 0 : s * 0.022f * Mathf.Sin(j * 2.3f + k * 60))); } p.Stroke(); }
                    } break;
                case "selo": { float n = Trecho(k, 0.04f, 0.86f) * 5, a = Mathf.Min(1, (1 - k) * 8); for (int v = 0; v < 2; v++) { var z = v == 0 ? H("#ff8af0") : Color.white; z.a = a * (v == 0 ? 0.75f : 1); for (int i = 0; i < 5 && i < n; i++) { Vector2 q0 = P(PSelo[i].x, PSelo[i].y), q1 = P(PSelo[(i + 1) % 5].x, PSelo[(i + 1) % 5].y); Traco(q0, Vector2.Lerp(q0, q1, Macio(n - i)), s * (v == 0 ? 0.075f : 0.035f), z); } } break; }
                case "daily": { if (k < 0.1f) break; Lapis(k, out int q, out float f); if (f <= 0 || f >= 1) break; Vector2 V(int j) { return P(PVisto[j].x, PVisto[j].y + 0.2093f * q); } for (int v = 0; v < 2; v++) { p.strokeColor = v == 0 ? Tinta : H("#3fc455"); p.lineWidth = s * (v == 0 ? 0.075f : 0.048f); p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round; p.BeginPath(); p.MoveTo(V(0)); p.LineTo(Vector2.Lerp(V(0), V(1), Mathf.Min(1, f / 0.35f))); if (f > 0.35f) p.LineTo(Vector2.Lerp(V(1), V(2), (f - 0.35f) / 0.65f)); p.Stroke(); } break; }
                case "contr": { float n = Trecho(k, 0.1f, 0.6f) * 6; if (n > 0 && n < 6) { p.strokeColor = H("#3a2a90"); p.lineWidth = s * 0.026f; p.lineCap = LineCap.Round; p.lineJoin = LineJoin.Round; p.BeginPath(); p.MoveTo(P(PNome[0].x, PNome[0].y)); for (float x = 0.25f; x <= n; x += 0.25f) { var q = NoNome(x); p.LineTo(P(q.x, q.y)); } p.Stroke(); } break; }
                case "list": // brilhos subindo de dentro do livro
                    for (int i = 0; i < 16; i++) { float z = i * 0.618f % 1, t = Trecho(k, z * 0.5f, z * 0.5f + 0.5f); if (t <= 0 || t >= 1) continue; float q = Acaso(i + 3) - 0.5f; var o = P(q * (0.75f + 0.5f * t) + 0.03f * Mathf.Sin(t * 8 + i), (Acaso(i + 40) - 0.5f) * 0.3f - 0.55f * t); Estrela(c, o, s * (0.07f + 0.06f * (i % 3) / 2f) * Seno(Mathf.Min(1, t * 1.05f)) + 0.3f, i % 3 == 0 ? H("#ffe27a") : i % 3 == 1 ? AguaClara : H("#e0b8ff")); } break;
                case "spells": // o raio solta faíscas elétricas, o fogo solta brasas e o gelo solta flocos
                    for (int b = 0; b < 3; b++) { float t = Trecho(k, 0.1f + b * 0.22f, 0.32f + b * 0.22f); if (t <= 0 || t >= 1) continue; for (int i = 0; i < 3; i++) { float a = i * 2.1f + b * 1.1f + 0.5f; var u = new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * s; var n = new Vector2(-u.y, u.x) * 0.045f; var o = P(-0.33f, -0.18f); Vector2 q0 = o + u * 0.14f, q1 = o + u * 0.19f + n, q2 = o + u * 0.22f - n, q3 = o + u * 0.28f; for (int w = 0; w < 2; w++) { float l = (w == 0 ? 3.4f : 1.5f) * Mathf.Max(0.2f, Seno(t)); var z = w == 0 ? H("#ffb21e") : Color.white; Traco(q0, q1, l, z); Traco(q1, q2, l, z); Traco(q2, q3, l, z); } } }
                    for (int i = 0; i < 9; i++) { float z = i * 0.618f % 1, t = Trecho(k, z * 0.5f, z * 0.5f + 0.5f); if (t <= 0 || t >= 1) continue; var o = P((Acaso(i + 9) - 0.5f) * 0.34f + 0.04f * Mathf.Sin(t * 9 + i * 2), -0.1f - 0.46f * t); float r = s * (0.02f + 0.018f * (i % 3)) * (1 - t) + 0.5f; Disco(p, o, r + 1, H("#c23a12")); Disco(p, o, r, t < 0.45f ? H("#ffe27a") : H("#ff8a2a")); }
                    for (int i = 0; i < 7; i++) { float z = i * 0.618f % 1, t = Trecho(k, z * 0.45f, z * 0.45f + 0.55f); if (t <= 0 || t >= 1) continue; float a = i * 0.9f, r = s * 0.045f * Seno(t) + 0.4f; var o = P(0.33f + Mathf.Cos(a) * (0.1f + 0.1f * t), -0.16f + Mathf.Sin(a) * (0.1f + 0.08f * t) + 0.16f * t * t); for (int w = 0; w < 3; w++) { float b = w * 1.047f + t * 2; var u = new Vector2(Mathf.Cos(b), Mathf.Sin(b)) * r; Traco(o - u, o + u, 1.3f, Color.white); } } break;
                case "path": Chispa(0.45f, m, 6, 0, 5.24f, 0.42f, H("#ffd84a"), H("#c79bff")); break;
                case "arm": case "war": Anel(Trecho(k, 0.05f, 0.7f), H("#8fe8ff")); break;
                case "pact": for (int l = -1; l < 2; l += 2) for (int i = 0; i < 3; i++) { float t = Trecho(k, i * 0.1f, 0.6f + i * 0.12f); if (t <= 0 || t >= 1) continue; var o = P(l * (0.34f + 0.05f * i), 0.3f - 0.6f * t); Disco(p, o, s * 0.08f * (1 - t) + 1.5f, Tinta); Disco(p, o, s * 0.08f * (1 - t), t < 0.4f ? H("#ffe27a") : H("#ff6a2a")); } break;
                case "tre": case "nao": break;
                case "fest": for (int i = 0; i < 12; i++) { float a = 0.25f + i * 0.24f, t = k, v = 0.55f + 0.3f * (i * 7 % 5) / 5f; var o = P(Mathf.Cos(a) * v * t * 1.1f, 0.05f - Mathf.Sin(a) * v * t * 1.6f + 1.0f * t * t); float q = s * 0.055f * Mathf.Min(1, (1 - t) * 4), h = q * Mathf.Cos(t * 16 + i); p.fillColor = Festa[i % 5]; p.BeginPath(); p.MoveTo(o + new Vector2(-q, -h)); p.LineTo(o + new Vector2(q, -h * 0.6f)); p.LineTo(o + new Vector2(q * 0.8f, h)); p.LineTo(o + new Vector2(-q * 0.8f, h * 0.8f)); p.ClosePath(); p.Fill(); } break; // confete
                case "pexp": case "pet": { float t = Trecho(k, 0.62f, 1); if (t > 0 && t < 1) for (int l = -1; l < 2; l += 2) for (int i = 0; i < 2; i++) { var z = PapelClaro; z.a = 0.85f * (1 - t); Disco(p, P(l * (0.24f + 0.3f * t + 0.1f * i), 0.42f - 0.1f * t * (i + 1)), s * (0.05f + 0.05f * t), z); } break; } // poeira da queda
                case "moeda": Chispa(0.1f, m, 5, 0.2f, 2.94f, 1.2f, Color.white, H("#ffe27a")); break;
            }
        }
    }
}
