using System;
using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>O Colosso da Montanha: as peças, os movimentos (quadros-chave, iguais aos do jogo do navegador) e o caminho das montanhas até a torre.</summary>
    public class GiganteNoMundo
    {
        // ---------- movimentos ----------
        /// <summary>Uma pose. C: tronco (inclina, gira, tomba), H: agacha, K: cabeça, D e E: mãos, Dd e De: dedos fechados (0 a 1), P e Q: giro das palmas, B: boca, S: sobrancelha, X: tremor, O e U: cotovelos para baixo.</summary>
        class Pose
        {
            public Vector3 C = new Vector3(0.08f, 0, 0), K, D = new Vector3(1.85f, -0.3f, 0.35f), E = new Vector3(-1.85f, -0.3f, 0.35f); public float T, H = 0.06f, Dd = 0.75f, De = 0.75f, P = 1.1f, Q = 1.1f, B, S = -0.9f, X, O, U;
            public static Pose Meio(Pose a, Pose b, float k) { return new Pose { C = a.C + (b.C - a.C) * k, K = a.K + (b.K - a.K) * k, D = a.D + (b.D - a.D) * k, E = a.E + (b.E - a.E) * k, H = L(a.H, b.H, k), Dd = L(a.Dd, b.Dd, k), De = L(a.De, b.De, k), P = L(a.P, b.P, k), Q = L(a.Q, b.Q, k), B = L(a.B, b.B, k), S = L(a.S, b.S, k), X = L(a.X, b.X, k), O = L(a.O, b.O, k), U = L(a.U, b.U, k) }; }
            static float L(float a, float b, float k) { return a + (b - a) * k; }
        }
        static Vector3 v(float x, float y, float z) { return new Vector3(x, y, z); }
        static readonly Dictionary<string, Pose[]> Atos = new Dictionary<string, Pose[]>
        {
            { "arvore", new[] {
                new Pose { T = 0 },
                new Pose { T = 0.8f, C = v(0.12f, -0.3f, 0), K = v(0.35f, -0.35f, 0), D = v(2, 0.1f, 0.9f), Dd = 0.1f },
                new Pose { T = 1.7f, C = v(0.55f, -0.35f, -0.08f), H = 0.42f, K = v(0.1f, -0.2f, 0), D = v(1.25f, -0.95f, 1.75f), E = v(-1.7f, -0.1f, -0.2f), Dd = 0, P = 1.5f },
                new Pose { T = 2.1f, C = v(0.57f, -0.35f, -0.08f), H = 0.44f, K = v(0.1f, -0.2f, 0), D = v(1.25f, -0.97f, 1.75f), E = v(-1.7f, -0.1f, -0.2f), Dd = 1, P = 1.5f, S = 1 },
                new Pose { T = 2.5f, C = v(0.5f, -0.32f, -0.05f), H = 0.36f, K = v(0.1f, -0.2f, 0), D = v(1.25f, -0.9f, 1.72f), E = v(-1.75f, -0.1f, -0.3f), Dd = 1, P = 1.5f, S = 1, X = 1 },
                new Pose { T = 3, C = v(0.47f, -0.3f, -0.03f), H = 0.32f, K = v(0.05f, -0.2f, 0), D = v(1.25f, -0.84f, 1.7f), E = v(-1.8f, -0.1f, -0.35f), Dd = 1, P = 1.5f, S = 1, X = 1 },
                new Pose { T = 3.35f, C = v(-0.1f, -0.1f, 0.04f), H = 0.02f, K = v(-0.2f, -0.1f, 0), D = v(1.6f, 1.3f, 1.55f), E = v(-1.95f, 0.1f, -0.2f), Dd = 1, P = 1.4f, B = 0.5f },
                new Pose { T = 4.1f, C = v(0, -0.15f, 0), K = v(-0.05f, -0.45f, 0.1f), D = v(1.5f, 1.15f, 1.6f), Dd = 1, P = 1.4f },
                new Pose { T = 4.9f, C = v(0, -0.15f, 0), K = v(0, -0.4f, -0.1f), D = v(1.5f, 1.2f, 1.6f), Dd = 1, P = 1.4f },
                new Pose { T = 6.2f, D = v(1.95f, 0.75f, 1.15f), Dd = 1, P = 1.3f },
            } },
            { "rocha", new[] {
                new Pose { T = 0 },
                new Pose { T = 0.9f, C = v(0.6f, 0, 0), H = 0.46f, K = v(0.1f, 0, 0), D = v(1.05f, -0.95f, 1.75f), E = v(-1.05f, -0.95f, 1.75f), Dd = 0.1f, De = 0.1f, P = 1.5f, Q = 1.5f },
                new Pose { T = 1.3f, C = v(0.6f, 0, 0), H = 0.48f, K = v(0.1f, 0, 0), D = v(0.92f, -0.98f, 1.75f), E = v(-0.92f, -0.98f, 1.75f), Dd = 0.35f, De = 0.35f, P = 1.5f, Q = 1.5f },
                new Pose { T = 1.8f, C = v(0.46f, 0, 0), H = 0.36f, K = v(0.1f, 0, 0), D = v(0.92f, -0.7f, 1.75f), E = v(-0.92f, -0.7f, 1.75f), Dd = 0.35f, De = 0.35f, P = 1.5f, Q = 1.5f, X = 1 },
                new Pose { T = 2.5f, C = v(0.05f, 0, 0), H = 0.2f, K = v(0.05f, 0, 0), D = v(0.92f, 0.35f, 1.8f), E = v(-0.92f, 0.35f, 1.8f), Dd = 0.35f, De = 0.35f, P = 1.5f, Q = 1.5f },
                new Pose { T = 3, C = v(0.14f, 0, 0), H = 0.34f, K = v(-0.1f, 0, 0), D = v(0.92f, 0.05f, 1.8f), E = v(-0.92f, 0.05f, 1.8f), Dd = 0.35f, De = 0.35f, P = 1.5f, Q = 1.5f },
                new Pose { T = 3.3f, C = v(-0.12f, 0, 0), H = 0, K = v(-0.4f, 0, 0), D = v(1.05f, 1.75f, 1.75f), E = v(-1.05f, 1.75f, 1.75f), Dd = 0, De = 0, P = 1.5f, Q = 1.5f, B = 0.6f },
                new Pose { T = 4.1f, C = v(-0.06f, 0, 0), H = 0.05f, K = v(-0.55f, 0, 0), D = v(1.15f, 1.35f, 1.8f), E = v(-1.15f, 1.35f, 1.8f), Dd = 0, De = 0, P = 1.5f, Q = 1.5f, B = 0.7f },
                new Pose { T = 4.75f, C = v(0, 0, 0), H = 0.05f, K = v(-0.25f, 0, 0), D = v(0.95f, 1.2f, 1.8f), E = v(-0.95f, 1.2f, 1.8f), Dd = 0.3f, De = 0.3f, P = 1.5f, Q = 1.5f, B = 0.4f },
                new Pose { T = 5.05f, C = v(0.2f, 0, 0), H = 0.38f, K = v(0.05f, 0, 0), D = v(0.92f, 0.2f, 1.8f), E = v(-0.92f, 0.2f, 1.8f), Dd = 0.35f, De = 0.35f, P = 1.5f, Q = 1.5f },
                new Pose { T = 5.5f, C = v(0.1f, 0, 0), H = 0.2f, K = v(0.05f, 0, 0), D = v(0.92f, 0.3f, 1.8f), E = v(-0.92f, 0.3f, 1.8f), Dd = 0.35f, De = 0.35f, P = 1.5f, Q = 1.5f },
                new Pose { T = 6.4f, C = v(0.6f, 0, 0), H = 0.48f, K = v(0.1f, 0, 0), D = v(0.92f, -0.98f, 1.75f), E = v(-0.92f, -0.98f, 1.75f), Dd = 0.35f, De = 0.35f, P = 1.5f, Q = 1.5f },
                new Pose { T = 6.8f, C = v(0.5f, 0, 0), H = 0.4f, K = v(0.1f, 0, 0), D = v(1.25f, -0.8f, 1.7f), E = v(-1.25f, -0.8f, 1.7f), Dd = 0, De = 0, P = 1.5f, Q = 1.5f },
                new Pose { T = 7.6f },
            } },
            { "espreguicar", new[] {
                new Pose { T = 0 },
                new Pose { T = 0.9f, C = v(0.24f, 0, 0), H = 0.2f, K = v(0.35f, 0.1f, 0.1f), D = v(1.6f, -0.1f, 0.9f), E = v(-1.6f, -0.1f, 0.9f) },
                new Pose { T = 2, C = v(-0.18f, 0, 0.06f), H = 0, K = v(-0.4f, 0, 0.1f), D = v(2.15f, 3.2f, 0.2f), E = v(-2.35f, 2.95f, 0.2f), Dd = 1, De = 1, P = 0.4f, Q = 0.4f, O = 0.6f, U = 0.6f, B = 1.2f },
                new Pose { T = 2.9f, C = v(-0.24f, 0, -0.1f), H = 0, K = v(-0.45f, 0, -0.1f), D = v(2.05f, 3.3f, 0), E = v(-2.3f, 3.15f, 0), Dd = 0.7f, De = 0.7f, P = 0.4f, Q = 0.4f, O = 0.6f, U = 0.6f, B = 1.3f, X = 0.5f },
                new Pose { T = 3.6f, C = v(-0.15f, 0, 0.05f), H = 0, K = v(-0.3f, 0, 0), D = v(2.8f, 1.6f, 0.3f), E = v(-2.8f, 1.6f, 0.3f), Dd = 0, De = 0, P = 0.4f, Q = 0.4f, B = 0.6f },
                new Pose { T = 4.4f, C = v(0.14f, 0, 0), H = 0.14f, K = v(0.1f, -0.15f, 0), D = v(1.95f, 0, 0.6f), E = v(-1.95f, 0, 0.6f), Dd = 0.4f, De = 0.4f },
                new Pose { T = 5.4f },
            } },
            { "acenar", new[] {
                new Pose { T = 0 },
                new Pose { T = 0.8f, C = v(-0.02f, 0, 0.1f), K = v(-0.1f, 0, 0.12f), D = v(2.95f, 2.55f, 0.6f), Dd = 0, P = -1.2f, O = 1, B = 0.45f, S = -1.4f },
                new Pose { T = 1.2f, C = v(-0.02f, 0, 0.05f), K = v(-0.1f, 0, 0.06f), D = v(2, 3.05f, 0.7f), Dd = 0, P = -1.2f, O = 1, B = 0.5f, S = -1.4f },
                new Pose { T = 1.6f, C = v(-0.02f, 0, 0.1f), K = v(-0.1f, 0, 0.12f), D = v(2.95f, 2.55f, 0.6f), Dd = 0, P = -1.2f, O = 1, B = 0.5f, S = -1.4f },
                new Pose { T = 2, C = v(-0.02f, 0, 0.05f), K = v(-0.1f, 0, 0.06f), D = v(2, 3.05f, 0.7f), Dd = 0, P = -1.2f, O = 1, B = 0.5f, S = -1.4f },
                new Pose { T = 2.4f, C = v(-0.02f, 0, 0.1f), K = v(-0.1f, 0, 0.12f), D = v(2.95f, 2.55f, 0.6f), Dd = 0, P = -1.2f, O = 1, B = 0.45f, S = -1.4f },
                new Pose { T = 2.8f, C = v(-0.02f, 0, 0.05f), K = v(-0.1f, 0, 0.06f), D = v(2, 3.05f, 0.7f), Dd = 0, P = -1.2f, O = 1, B = 0.4f, S = -1.4f },
                new Pose { T = 3.2f, C = v(-0.02f, 0, 0.08f), K = v(-0.1f, 0, 0.08f), D = v(2.95f, 2.55f, 0.6f), Dd = 0, P = -1.2f, O = 1, B = 0.25f, S = -1.4f },
                new Pose { T = 4.4f },
            } },
            { "troca", new[] {
                new Pose { T = 0 },
                new Pose { T = 1.3f, C = v(0.2f, 0.1f, 0), H = 0.62f, K = v(0, 0, 0), D = v(1.9f, 0, 0.8f), E = v(-1.75f, -0.6f, 0.9f), Dd = 0.8f, De = 0.6f },
                new Pose { T = 2.3f, C = v(0.16f, -0.05f, 0), H = 0.62f, K = v(0.1f, 0, 0.05f), D = v(1.35f, 1.1f, 1.65f), E = v(-1.75f, -0.6f, 0.9f), Dd = 0.9f, De = 0.6f, P = 0, O = 1 },
                new Pose { T = 3, C = v(0.2f, -0.05f, 0), H = 0.62f, K = v(0, 0, 0.08f), D = v(1.5f, 1.2f, 1.95f), E = v(-1.75f, -0.6f, 0.9f), Dd = 0.12f, De = 0.6f, P = 0, O = 1, B = 0.35f, S = -1.4f },
                new Pose { T = 5, C = v(0.19f, -0.05f, 0), H = 0.62f, K = v(0, 0, 0.12f), D = v(1.5f, 1.26f, 1.95f), E = v(-1.75f, -0.6f, 0.9f), Dd = 0.12f, De = 0.6f, P = 0, O = 1, B = 0.3f, S = -1.4f },
            } },
        };
        const float Passada = 2.6f, S = 0.42f, Pisa = 0.62f, Quadril = 1.62f, L1 = 0.9f, L2 = 1.24f, C1 = 0.76f, C2 = 0.5f;
        static float Dura(string ato) { switch (ato) { case "arvore": case "plantar": return 6.2f; case "rocha": return 7.6f; case "espreguicar": return 5.4f; case "acenar": return 4.4f; case "troca": return 5; default: return Passada; } }
        static float Suave(float k) { k = Mathf.Clamp01(k); return k * k * (3 - 2 * k); }

        // ---------- peças ----------
        class Lado { public float S; public Transform A, B, M, D, T, P, Coxa, Canela, Pe; }
        readonly Cena _c; readonly Mundo _m; readonly Economia _e; readonly Dictionary<string, Mesh> _malhas; readonly float[] _chao; readonly Material _pele, _luz, _linha, _folha;
        readonly Transform _g, _corpo, _cab, _testa, _barba, _olhos, _arvore, _rocha, _cristal; readonly Lado[] _l = new Lado[2]; readonly List<Transform> _juntas = new List<Transform>(); readonly Quaternion[] _fq; readonly Vector3[] _fp;
        string _ultimo = ""; float _emenda = 1; readonly float[] _antes = new float[2]; Vector3 _pega, _pedra, _sobe, _desce, _devolve;

        Transform Peca(string nome, Transform pai, float x = 0, float y = 0, float z = 0)
        {
            var g = new GameObject(nome == "" ? "junta" : nome); var t = g.transform; t.SetParent(pai, false); t.localPosition = Eixo.P(x, y, z); if (!_malhas.TryGetValue(nome, out var m)) return t;
            g.AddComponent<MeshFilter>().sharedMesh = m; var r = g.AddComponent<MeshRenderer>(); r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = false; r.lightProbeUsage = UnityEngine.Rendering.LightProbeUsage.Off; r.reflectionProbeUsage = UnityEngine.Rendering.ReflectionProbeUsage.Off;
            r.sharedMaterials = nome == "luz" ? new[] { _luz } : new[] { nome == "arvore" ? _folha : _pele, _linha }; return t;
        }
        public GiganteNoMundo(Cena c, Transform raiz, Mundo m, Economia e)
        {
            _c = c; _m = m; _e = e; _malhas = Le(Resources.Load<TextAsset>("gigante").bytes, out _chao);
            _pele = c.Simples("Desenho"); _pele.name = "gigante"; _pele.SetColor("_Cor", Color.white); _pele.SetFloat("_Corte", -1); _pele.SetFloat("_Lados", 2); _pele.SetFloat("_Montanha", 2); // bem menos névoa, senão ele some de longe
            _luz = c.Simples("Chapado"); _luz.name = "olhos do gigante"; _luz.SetColor("_Cor", Color.white); _linha = c.Simples("Contorno"); _linha.name = "contorno do gigante"; _linha.SetFloat("_Teto", 60);
            { _malhas["arvore"] = c.Arvore(-7, new Color(0.1f, 0.35f, 0.285f)); _folha = c.Simples("Desenho"); _folha.name = "árvore do gigante"; _folha.SetColor("_Cor", Color.white); _folha.SetFloat("_Corte", -1); _folha.SetFloat("_Lados", 2); _folha.SetFloat("_Balanca", 1); } // pintada igual às árvores da mata: folhinhas, neve e névoa
            _g = new GameObject("Colosso da Montanha").transform; _g.SetParent(raiz, false); _g.localScale = Vector3.one * Tam;
            _corpo = Peca("", _g, 0, Quadril, 0); Peca("corpo", _corpo, 0, -Quadril, 0); _cab = Peca("cabeca", _corpo, 0, 1.7f, 0.52f); _testa = Peca("testa", _cab, 0, 0.6f, 0.45f); _barba = Peca("barba", _cab, 0, 0.08f, 0.4f); _olhos = Peca("", _cab, 0, 0.36f, 0); Peca("luz", _olhos, 0, -0.36f, 0);
            for (int i = 0; i < 2; i++)
            {
                float s = i == 0 ? 1 : -1; string q = i == 0 ? "" : "_e"; var l = _l[i] = new Lado { S = s }; l.A = Peca("braco" + q, _corpo, s * 1.5f, 1.5f, 0.05f); l.B = Peca("antebraco" + q, l.A, 0, -L1, 0); l.M = Peca("mao" + q, l.B, 0, -0.92f, 0.02f); l.D = Peca("dedos" + q, l.M, 0, -0.46f, 0); l.T = Peca("pontas" + q, l.D, 0, -0.3f, 0); l.P = Peca("polegar" + q, l.M, s * 0.42f, -0.14f, 0.1f);
                l.Coxa = Peca("coxa" + q, _g, s * 0.56f, Quadril, 0); l.Canela = Peca("canela" + q, l.Coxa, 0, -C1, 0); l.Pe = Peca("pe" + q, l.Canela, 0, -C2, 0);
            }
            _arvore = Peca("arvore", _g); _rocha = Peca("rocha", _g); _cristal = Peca("cristal", _g); { var a = c.Simples("Desenho"); a.name = "cristal do gigante"; a.SetColor("_Cor", Color.white); a.SetColor("_Emi", new Color(0.055f, 0.44f, 0.5f)); a.SetFloat("_Corte", -1); a.SetFloat("_Lados", 2); a.SetFloat("_Montanha", 2); _cristal.GetComponent<MeshRenderer>().sharedMaterials = new[] { a, _linha }; }
            _juntas.AddRange(new[] { _corpo, _cab, _testa, _barba }); foreach (var l in _l) _juntas.AddRange(new[] { l.A, l.B, l.M, l.D, l.T, l.P, l.Coxa, l.Canela, l.Pe }); _fq = new Quaternion[_juntas.Count]; _fp = new Vector3[_juntas.Count];
            // onde a árvore e a rocha esperam no chão e por onde a rocha voa: tirado das próprias poses
            Faz("arvore", 2.1f, 0); _pega = _arvore.localPosition; Faz("rocha", 1.3f, 0); _pedra = _rocha.localPosition; Faz("rocha", 3.3f, 0); _sobe = _rocha.localPosition; Faz("rocha", 4.75f, 0); _desce = _rocha.localPosition; Faz("rocha", 6.4f, 0); _devolve = _rocha.localPosition; _pronto = true; Faz("andar", 0, 0); _ultimo = ""; Ve(_g, false);
            // as árvores já plantadas: cada uma fica onde a mão dele alcança na parada
            for (int i = 0; i < 6; i++)
            {
                var t = _mata[i] = Peca("arvore", raiz); t.localScale = Vector3.one * Tam; float l = i < 3 ? 1 : -1, ar = Longe - Trecho * (i % 3); Poe(ar, -Passeio / 2, 0); var q = _g.localPosition + _g.localRotation * (_pega * Tam); float y = q.y;
                float s = Mathf.Sin(Az), c0 = Mathf.Cos(Az), ra = q.x * s - q.z * c0, oa = q.x * c0 + q.z * s; if (l < 0) y += Chao(ra, -oa) - Chao(ra, oa); t.localPosition = Eixo.P(s * ra + c0 * oa * l, y, c0 * ra - s * oa * l); t.localRotation = l > 0 ? _g.localRotation : Eixo.XYZ(0, Az + i * 1.7f, 0);
            }
        }
        readonly bool _pronto;
        static Dictionary<string, Mesh> Le(byte[] b, out float[] chao)
        {
            int o = 8, n = BitConverter.ToInt32(b, 0); chao = new float[BitConverter.ToInt32(b, 4)]; Buffer.BlockCopy(b, o, chao, 0, chao.Length * 4); o += chao.Length * 4; var d = new Dictionary<string, Mesh>();
            Vector3 N8(int k) { return new Vector3((sbyte)b[k] / 127f, (sbyte)b[k + 1] / 127f, (sbyte)b[k + 2] / 127f); }
            for (int k = 0; k < n; k++)
            {
                int ln = BitConverter.ToInt32(b, o), nv = BitConverter.ToInt32(b, o + 4), ni = BitConverter.ToInt32(b, o + 8); o += 12; string nome = System.Text.Encoding.UTF8.GetString(b, o, ln); o += (ln + 3) / 4 * 4; var p = new Vector3[nv]; var no = new Vector3[nv]; var c = new Color32[nv]; var t = new Vector4[nv]; var ix = new int[ni];
                for (int i = 0; i < nv; i++, o += 12) p[i] = new Vector3(BitConverter.ToSingle(b, o), BitConverter.ToSingle(b, o + 4), BitConverter.ToSingle(b, o + 8)); for (int i = 0; i < nv; i++, o += 4) no[i] = N8(o); for (int i = 0; i < nv; i++, o += 4) c[i] = new Color32(b[o], b[o + 1], b[o + 2], 255); for (int i = 0; i < nv; i++, o += 4) { var x = N8(o); t[i] = new Vector4(x.x, x.y, x.z, 0); }
                for (int i = 0; i < ni; i++) ix[i] = BitConverter.ToUInt16(b, o + i * 2); o += (ni * 2 + 3) / 4 * 4; var m = new Mesh { name = "gigante " + nome }; m.vertices = p; m.normals = no; m.colors32 = c; m.tangents = t; m.triangles = ix; m.RecalculateBounds(); m.UploadMeshData(true); d[nome] = m;
            }
            return d;
        }

        // ---------- a pose (contas nos eixos do original; o z troca de sinal só na hora de pôr na peça) ----------
        static Quaternion Base(Vector3 x, Vector3 y) { var z = Vector3.Cross(x, y); return Quaternion.LookRotation(new Vector3(-z.x, -z.y, z.z), new Vector3(y.x, y.y, -y.z)); }
        void Braco(Lado l, Vector3 alvo, float baixo)
        {
            // da posição da mão saem o ombro e o cotovelo, que aponta para fora e para trás
            var d = alvo - v(l.S * 1.5f, 1.5f, 0.05f); float D = Mathf.Min(L1 + L2 - 0.02f, Mathf.Max(0.6f, d.magnitude)); var u = d.normalized; var polo = Vector3.Lerp(v(l.S * 0.75f, -0.35f, -0.75f), v(l.S * 0.45f, -1, -0.15f), baixo); polo = (polo - u * Vector3.Dot(polo, u)).normalized;
            float k = (L1 * L1 + D * D - L2 * L2) / (2 * D), h = Mathf.Sqrt(Mathf.Max(0, L1 * L1 - k * k)); var co = u * k + polo * h; var f = (u * D - co).normalized; var y1 = co.normalized * -1; var x = Vector3.Cross(y1, polo * -1).normalized;
            var a = Base(x, y1); l.A.localRotation = a; var i = new Quaternion(-a.x, -a.y, -a.z, a.w); l.B.localRotation = i * Base(x, f * -1);
        }
        void Perna(Lado l, float h, float y, float z, float dedo)
        {
            float dy = h - y - 0.36f, D = Mathf.Min(C1 + C2 - 0.005f, Mathf.Sqrt(dy * dy + z * z)), a = Mathf.Acos(Mathf.Clamp((C1 * C1 + D * D - C2 * C2) / (2 * C1 * D), -1, 1)), j = Mathf.PI - Mathf.Acos(Mathf.Clamp((C1 * C1 + C2 * C2 - D * D) / (2 * C1 * C2), -1, 1)), r = Mathf.Atan2(z, dy);
            l.Coxa.localPosition = Eixo.P(l.S * 0.56f, h, 0); l.Coxa.localRotation = Eixo.XYZ(-r - a, 0, 0); l.Canela.localRotation = Eixo.XYZ(j, 0, 0); l.Pe.localRotation = Eixo.XYZ(r + a - j + dedo, 0, 0);
        }
        void Mao(Lado l, float dedos, float palma) { l.M.localRotation = Eixo.XYZ(0, -l.S * palma, 0); l.D.localRotation = Eixo.XYZ(-0.1f - dedos * 1.35f, 0, 0); l.T.localRotation = Eixo.XYZ(-0.15f - dedos * 1.5f, 0, 0); l.P.localRotation = Eixo.XYZ(-0.35f - dedos * 0.75f, 0, l.S * (0.55f - dedos * 0.75f)); }
        /// <summary>O meio da mão, nos eixos do gigante.</summary>
        Vector3 Palma(Lado l) { var p = Eixo.P(0, -0.42f, 0.3f); foreach (var t in new[] { l.M, l.B, l.A, _corpo }) p = t.localPosition + t.localRotation * p; return p; }
        static Pose Quadro(string ato, float t) { var q = Atos[ato]; int i = 0; while (i < q.Length - 2 && t > q[i + 1].T) i++; return Pose.Meio(q[i], q[i + 1], Suave((t - q[i].T) / (q[i + 1].T - q[i].T))); }

        /// <summary>Põe o gigante na pose. Devolve se um pé bateu no chão agora.</summary>
        bool Faz(string ato, float t, float dt)
        {
            if (ato != _ultimo) { if (dt > 0 && _ultimo != "") { for (int i = 0; i < _juntas.Count; i++) { _fq[i] = _juntas[i].localRotation; _fp[i] = _juntas[i].localPosition; } _emenda = 0; } else _emenda = 1; _ultimo = ato; }
            if (ato == "plantar") { ato = "arvore"; t = Dura("arvore") - t; } // a mesma cena de trás para a frente
            bool anda = ato == "andar" || ato == "andarArvore", pisou = false; Pose p;
            if (anda)
            {
                float f = Mathf.Repeat(t / Passada, 1), w = f * Mathf.PI * 2, sw = Mathf.Sin(w), cw = Mathf.Cos(w), bate = Mathf.Exp(-(f * 2 % 1) * 9), h = 0.12f + 0.05f * Mathf.Cos(2 * w) + 0.05f * bate; // afunda quando o pé bate no chão
                p = new Pose { C = v(0.1f + 0.05f * bate, 0.2f * cw, -0.075f * sw), H = h, K = v(0.02f - 0.07f * bate + 0.03f * sw, -0.16f * cw + 0.1f * sw, 0.05f * sw), D = v(1.9f + 0.06f * sw, -0.22f + 0.1f * Mathf.Abs(cw), 0.4f - 0.85f * cw), E = v(-1.9f + 0.06f * sw, -0.22f + 0.1f * Mathf.Abs(cw), 0.4f + 0.85f * cw), Dd = 0.62f + 0.15f * cw, De = 0.62f - 0.15f * cw };
                if (ato == "andarArvore") { p.D = v(1.95f, 0.75f + 0.08f * Mathf.Sin(2 * w), 1.15f - 0.12f * cw); p.Dd = 1; p.P = 1.3f; }
                for (int i = 0; i < 2; i++)
                {
                    float q = (f + i * 0.5f) % 1, y = 0, z, d = 0; if (q < Pisa) { z = S - 2 * S * q / Pisa; d = q < 0.07f ? -0.22f * (1 - q / 0.07f) : q > Pisa - 0.1f ? 0.3f * (q - Pisa + 0.1f) / 0.1f : 0; } else { float k = (q - Pisa) / (1 - Pisa); z = -S + 2 * S * Suave(k); y = 0.34f * Mathf.Sin(k * Mathf.PI); d = 0.3f * (1 - k) * (1 - k) - 0.22f * k * k; }
                    Perna(_l[i], Quadril - h, y, z, d); if (q < _antes[i]) pisou = true; _antes[i] = q;
                }
            }
            else { p = Quadro(ato, t); float kj = ato == "troca" ? Suave(t / 1.3f) : 0; Perna(_l[0], Quadril - p.H, 0, -0.14f + 0.55f * kj, 0); Perna(_l[1], Quadril - p.H, 0.3f * kj, 0.14f - 0.75f * kj, 0.9f * kj); }
            float tr = p.X > 0 ? Mathf.Sin(t * 46) * 0.018f * p.X : 0, resp = Mathf.Sin(t * 2.1f) * 0.012f, kx = p.K.x - p.C.x * 0.55f;
            _corpo.localPosition = Eixo.P(tr, Quadril - p.H, 0); _corpo.localRotation = Eixo.XYZ(p.C.x + resp, p.C.y, p.C.z + tr); _cab.localRotation = Eixo.XYZ(kx, p.K.y - p.C.y * 0.4f, p.K.z + tr); _cab.localPosition = Eixo.P(0, 1.7f - Mathf.Max(0, p.C.x) * 0.1f, 0.52f);
            Braco(_l[0], p.D, p.O); Braco(_l[1], p.E, p.U); Mao(_l[0], p.Dd, p.P); Mao(_l[1], p.De, p.Q);
            _barba.localRotation = Eixo.XYZ(0.62f * p.B - 0.06f - kx * 0.35f + Mathf.Sin(t * 4.8f - 0.8f) * 0.05f, 0, Mathf.Sin(t * 2.42f - 1) * 0.06f); _barba.localPosition = Eixo.P(0, 0.08f - 0.24f * p.B, 0.4f); _testa.localPosition = Eixo.P(0, 0.61f - 0.06f * p.S, 0.45f); _testa.localRotation = Eixo.XYZ(0.08f * p.S, 0, 0); _olhos.localScale = new Vector3(1, t % 3.7f > 3.58f && p.S <= 0 ? 0.12f : 1 - 0.15f * p.S, 1);
            if (_emenda < 1) { _emenda = Mathf.Min(1, _emenda + dt / 0.45f); float k = Suave(_emenda); for (int i = 0; i < _juntas.Count; i++) { _juntas[i].localRotation = Quaternion.Slerp(_fq[i], _juntas[i].localRotation, k); _juntas[i].localPosition = Vector3.Lerp(_fp[i], _juntas[i].localPosition, k); } }
            // o que ele carrega: cresce do chão em vez de brotar de uma vez
            bool arv = ato == "arvore" || ato == "andarArvore", roc = ato == "rocha"; Ve(_arvore, arv); Ve(_rocha, roc);
            if (arv) { bool a = ato == "arvore"; var q = Palma(_l[0]); float k = a ? Suave((t - 3) / 0.4f) : 1, fim = a ? Suave((t - 4.9f) / 1.3f) : 1; if (_pronto && a && t < 2.1f) q = _pega; _arvore.localPosition = q; _arvore.localRotation = Eixo.XYZ(0.12f * k - 0.6f * fim + tr * 3, 0, -0.12f * k - 0.3f * fim); }
            if (roc)
            {
                var q = (Palma(_l[0]) + Palma(_l[1])) * 0.5f; float g = 0; if (_pronto) { if (t < 1.3f) q = _pedra; if (t > 6.4f) q = _devolve; if (t > 3.3f && t < 4.75f) { float k = (t - 3.3f) / 1.45f; q = Vector3.Lerp(_sobe, _desce, k) + Vector3.up * (7.5f * k * (1 - k)); g = -Suave(k) * Mathf.PI * 2; } }
                _rocha.localPosition = q; _rocha.localRotation = Eixo.XYZ(g, 0, 0); _rocha.localScale = Vector3.one * Mathf.Max(0.01f, Suave(Mathf.Min(t, Dura("rocha") - t) / 0.8f));
            }
            bool cri = ato == "troca" && t > 2.5f; Ve(_cristal, cri); if (cri) { float k = Suave((t - 2.5f) / 0.7f), h = _relogio; _cristal.localPosition = Palma(_l[0]) + Vector3.up * (0.35f + 0.35f * k + Mathf.Sin(h * 2.4f) * 0.06f); _cristal.localScale = Vector3.one * Mathf.Max(0.01f, k * 1.15f); _cristal.localRotation = Eixo.XYZ(0, h * 1.5f, 0); }
            return pisou;
        }
        static void Ve(Transform t, bool sim) { if (t.gameObject.activeSelf != sim) t.gameObject.SetActive(sim); }

        // ---------- o caminho ----------
        const float Az = 3.72f, Longe = 295, Perto = 115, Trecho = 60, Tam = 17, Passeio = 64, Vel = 2 * S / Pisa / Passada * Tam;
        // o que ele faz pelo caminho, em roda: "andar" é um passeio de lado, sem escorregar; o resto é parado, de frente para a torre
        static readonly string[] Roteiro = { "andar", "arvore", "andarArvore", "andarArvore", "plantar", "andar", "rocha", "andar", "espreguicar", "andar", "acenar" }; // arranca a árvore da beira da trilha, passeia com ela e planta de volta no mesmo buraco
        readonly Transform[] _mata = new Transform[6]; float _rv = -1; // as árvores gigantes dos dois lados da trilha, uma dupla por parada; _rv: onde ele está
        int _i; float _ta, _d = Passeio / 2, _sentido = -1, _giro, _te, _tv = -1, _olha, _relogio; bool _acena, _esperava;
        public Action AoChegar, AoPisar;
        public bool AVista { get { return _g.gameObject.activeSelf; } }
        /// <summary>A câmera vira para ele e se afasta por alguns segundos.</summary>
        public void Olha(float seg) { _olha = Mathf.Max(_olha, seg); } public void NaoOlha() { _olha = 0; }
        public void Acena() { _acena = true; } public void VaiEmbora() { _tv = 0; }
        /// <summary>Onde fica a cabeça dele, para o toque.</summary>
        public Vector3 Cabeca { get { return _g.position + Vector3.up * 3.6f * Tam; } } public Vector3 Peito { get { return _g.position + Vector3.up * 2.2f * Tam; } }
        float Chao(float r, float o) { float i = Mathf.Clamp((r - 60) / 6, 0, 69.99f), j = Mathf.Clamp((o + 45) / 15, 0, 5.99f); int a = (int)i, b = (int)j; float u = i - a, w = j - b; return Mathf.Lerp(Mathf.Lerp(_chao[a * 7 + b], _chao[a * 7 + b + 1], w), Mathf.Lerp(_chao[a * 7 + 7 + b], _chao[a * 7 + 8 + b], w), u); }

        void Poe(float r, float o, float giro) { float s = Mathf.Sin(Az), c = Mathf.Cos(Az); _g.localPosition = Eixo.P(s * r + c * o, Chao(r, o) - 1, c * r - s * o); _g.localRotation = Eixo.XYZ(0, Az + Mathf.PI - 0.1f + giro, 0); }

        public void Passo(float dt, bool podeOlhar)
        {
            _relogio += dt; float esc = Mathf.Clamp01(_m.Noite); _pele.SetColor("_Emi", new Color(0.07f * esc, 0.08f * esc, 0.15f * esc)); bool vem = _e.TemGigante, chegou = _e.GiganteChegou; _olha = Mathf.Max(0, _olha - dt); if (vem) _tv = -1; if (!vem && _tv < 0) { Ve(_g, false); _rv = -1; for (int i = 0; i < 3; i++) Ve(_mata[i], true); _m.OlhaGigante = false; _esperava = false; return; } Ve(_g, true);
            float giro = 0, ta, alvo = chegou ? Perto : Longe - Trecho * Mathf.Min(2, Mathf.Floor((float)_e.CaminhoDoGigante * 3)); if (_rv < 0) _rv = vem ? alvo : Perto; if (vem && _rv < alvo - 1) _rv = alvo; string ato = "andar", n;
            bool mao = Roteiro[_i].EndsWith("Arvore") || Roteiro[_i] == "arvore" || Roteiro[_i] == "plantar";
            if (!vem) { _tv += dt; giro = Mathf.PI; ta = _tv; _i = 0; if (_tv > 1) _rv += Vel * dt; if (_rv >= Longe) { _tv = -1; _rv = -1; return; } }
            else if (_rv > alvo + 0.01f && !mao)
            {
                // muda de parada: vai para o meio da trilha e anda em direção à torre
                _i = 0; _ta += dt; ta = _ta; float falta = Passeio / 2 - _d; if (Mathf.Abs(falta) > 0.5f) { giro = -Mathf.Sign(falta) * Mathf.PI / 2; if (Mathf.Abs(giro - _giro) < 0.5f) _d += Mathf.Sign(falta) * Mathf.Min(Mathf.Abs(falta), Vel * dt); } else if (Mathf.Abs(_giro) < 0.4f) { _rv = Mathf.Max(alvo, _rv - Vel * dt); if (_rv <= alvo) { _ta = 0; _sentido = -1; } }
            }
            else if (chegou && !mao) { if (!_esperava) { _esperava = true; _te = 0; AoChegar?.Invoke(); } _te += dt; ato = "troca"; ta = Mathf.Min(Dura("troca"), _te); }
            else
            {
                _esperava = false; _ta += dt; if (_i == 0) _sentido = -1; n = Roteiro[_i]; if (_acena && n != "acenar" && !n.EndsWith("Arvore") && n != "arvore" && n != "plantar") { _i = 10; _ta = 0; n = "acenar"; } // pedido pronto: ele acena (se não estiver com a árvore na mão)
                bool anda = n.StartsWith("andar"), acabou = anda ? (_sentido > 0 ? _d >= Passeio : _d <= 0) : _ta >= Dura(n) * 1.15f; if (acabou) { if (anda) _sentido *= -1; if (n == "acenar") _acena = false; _ta = 0; _i = (_i + 1) % Roteiro.Length; n = Roteiro[_i]; }
                ato = n; ta = _ta; if (n.StartsWith("andar")) { giro = -_sentido * Mathf.PI / 2 + 0.1f; if (Mathf.Abs(giro - _giro) < 0.5f) _d = Mathf.Clamp(_d + Vel * dt * _sentido, 0, Passeio); } else ta = Mathf.Min(ta, Dura(n)); // só sai do lugar depois de virar
            }
            _giro += (giro - _giro) * Mathf.Min(1, dt * 2.5f); float r = _rv; Poe(r, _d - Passeio / 2, _giro);
            if (Faz(ato, ta, dt)) AoPisar?.Invoke();
            // a árvore da parada some do chão só quando está na mão dele
            float ea = ato == "plantar" ? Dura("arvore") - ta : ta; bool naMao = ato == "andarArvore" || (ato == "arvore" || ato == "plantar") && ea >= 2.1f; Ve(_arvore, naMao); int pa = Mathf.RoundToInt((Longe - r) / Trecho); for (int i = 0; i < 3; i++) Ve(_mata[i], !(naMao && i == pa)); bool olha = _olha > 0 && podeOlhar; _m.OlhaGigante = olha; _m.AltoDoGigante = _g.localPosition.y + (chegou ? 94 : 112); _m.LongeDoGigante = r; _m.LadoDoGigante = Az;
        }
    }
}
