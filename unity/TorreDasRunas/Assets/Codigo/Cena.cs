using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace TorreDasRunas
{
    [Serializable] public class CForma { public int nv, ni, pos, nor, cor, uv, ono, idx; }
    [Serializable] public class CMat { public string tipo, papel; public float[] cor, emi; public int tex, linha; public float opaco, corte, of, ou; public bool transp, soma, dois; }
    [Serializable] public class CNo { public string nome, grupo; public int pai, forma, mat, inst, ninst, icor; public float[] p, q, s; }
    [Serializable] public class CAnime { public int raiz, no, quadros, off; public float fps; public string clipe; }
    [Serializable] public class CCasa { public string id, nome; public float a, x, z; }
    [Serializable] public class CPasso { public float f, s, y, seg; public string acao, olha; }
    [Serializable] public class CSeq { public CPasso[] passos; }
    [Serializable] public class CRotina { public string id; public float v, passo, bob, pulo; public bool voa; public CSeq[] seqs; }
    [Serializable] public class CMedidas { public float TS, FH, CRY_Y, lagoR, dia, noite; public int estagio; public float[] jardimP, jardimQ, canteiros, poco, lago; public float jardimS; }
    [Serializable] public class CManto { public string id, festa, olhos, tecido; public bool liso; }
    [Serializable] public class CArquivo { public CForma[] formas; public CMat[] mats; public string[] texs; public CNo[] nos; public CAnime[] animes; public int[] andares; public CCasa[] casas; public CRotina[] rotinas; public CMedidas medidas; public CParte[] partes; public CLugar[] lugares; public float[] torres, festaP, bolas; public CManto[] mantos; public float[] luzes, fumos, espuma, dragao; public CChamine[] chamines; public CRota[] rotas; public float[] postes; }
    /// <summary>Um caminho do mapa em pontos x, y, z nos eixos do Unity (estrada, lago ou pasto), feito por ferramentas/arte/mapa.py.</summary>
    [Serializable] public class CRota { public string id; public float[] p; }
    [Serializable] public class CChamine { public string id; public float x, y, z; }

    /// <summary>Lê Resources/cena.bytes (os modelos do jogo original) e monta as peças no Unity.</summary>
    public class Cena
    {
        public CArquivo A; public readonly Dictionary<string, int> Raiz = new Dictionary<string, int>();
        public readonly Dictionary<string, Material> Papel = new Dictionary<string, Material>();
        byte[] _b; int _ini; Mesh[] _malhas; Material[] _mats; Texture2D[] _texs; Mesh _quadro; Material[] _linha; List<int>[] _filhos;
        const int Lote = 60000;

        public Cena()
        {
            _b = Resources.Load<TextAsset>("cena").bytes; int n = BitConverter.ToInt32(_b, 0); _ini = 4 + n;
            A = JsonUtility.FromJson<CArquivo>(System.Text.Encoding.UTF8.GetString(_b, 4, n));
            _malhas = new Mesh[A.formas.Length]; _mats = new Material[A.mats.Length]; _texs = new Texture2D[A.texs.Length]; _linha = new Material[4];
            _filhos = new List<int>[A.nos.Length];
            for (int i = 0; i < A.nos.Length; i++) { var no = A.nos[i]; if (no.pai >= 0) (_filhos[no.pai] ?? (_filhos[no.pai] = new List<int>())).Add(i); else if (!string.IsNullOrEmpty(no.nome)) Raiz[no.nome] = i; }
            for (int i = 0; i < A.texs.Length; i++) _texs[i] = Resources.Load<Texture2D>("Texturas/" + A.texs[i]);
        }

        // ---------- leitura ----------
        Vector3[] V3(int off, int n) { var v = new Vector3[n]; for (int i = 0, o = _ini + off; i < n; i++, o += 12) v[i] = new Vector3(BitConverter.ToSingle(_b, o), BitConverter.ToSingle(_b, o + 4), BitConverter.ToSingle(_b, o + 8)); return v; }
        Vector2[] V2(int off, int n) { var v = new Vector2[n]; for (int i = 0, o = _ini + off; i < n; i++, o += 8) v[i] = new Vector2(BitConverter.ToSingle(_b, o), BitConverter.ToSingle(_b, o + 4)); return v; }
        Vector3[] N8(int off, int n) { var v = new Vector3[n]; for (int i = 0, o = _ini + off; i < n; i++, o += 4) v[i] = new Vector3((sbyte)_b[o] / 127f, (sbyte)_b[o + 1] / 127f, (sbyte)_b[o + 2] / 127f); return v; }
        Color32[] C8(int off, int n) { var v = new Color32[n]; for (int i = 0, o = _ini + off; i < n; i++, o += 4) v[i] = off < 0 ? new Color32(255, 255, 255, 255) : new Color32(_b[o], _b[o + 1], _b[o + 2], 255); return v; }
        int[] Ix(CForma f) { var v = new int[f.ni]; for (int i = 0, o = _ini + f.idx; i < v.Length; i++) v[i] = f.nv < 65536 ? BitConverter.ToUInt16(_b, o + i * 2) : BitConverter.ToInt32(_b, o + i * 4); return v; }
        float[] Fl(int off, int n) { var v = new float[n]; Buffer.BlockCopy(_b, _ini + off, v, 0, n * 4); return v; }

        // pelagem da raposa: enquanto Pelo estiver posto, o que for montado troca as cores marcadas (1 pelo, 2 claro, 3 escuro, 4 patas, 5 brilho, 6 pelo claro)
        public Color32[] Pelo; public string PeloId = ""; readonly Dictionary<string, Mesh> _pintadas = new Dictionary<string, Mesh>(); readonly Dictionary<string, Material> _acesos = new Dictionary<string, Material>();
        Mesh Malha(int i)
        {
            var f = A.formas[i]; Color32[] cor = null; string pinta = ""; if (Pelo != null && f.cor >= 0) { cor = C8(f.cor, f.nv); bool tem = false; for (int k = 0; k < cor.Length; k++) { int q = 255 - _b[_ini + f.cor + k * 4 + 3]; if (q > 0 && q < Pelo.Length) { cor[k] = Pelo[q]; tem = true; } } if (tem) pinta = i + PeloId; } if (pinta != "" ? _pintadas.TryGetValue(pinta, out var ja) : (ja = _malhas[i]) != null) return ja; if (pinta == "") cor = C8(f.cor, f.nv);
            var m = new Mesh { name = "forma " + i }; if (f.nv > 65535) m.indexFormat = IndexFormat.UInt32;
            m.vertices = V3(f.pos, f.nv); m.normals = N8(f.nor, f.nv); m.colors32 = cor; if (f.uv >= 0) m.uv = V2(f.uv, f.nv);
            if (f.ono >= 0) { var o = N8(f.ono, f.nv); var t = new Vector4[f.nv]; for (int k = 0; k < t.Length; k++) t[k] = o[k]; m.tangents = t; }
            m.triangles = Ix(f); m.RecalculateBounds(); m.UploadMeshData(true); return pinta != "" ? _pintadas[pinta] = m : _malhas[i] = m;
        }
        readonly Dictionary<int, float> _largo = new Dictionary<int, float>();
        /// <summary>Largura do personagem no tamanho 1, para a sombra no chão (medida uma vez só).</summary>
        public float Largura(int raiz)
        {
            if (_largo.TryGetValue(raiz, out float l)) return l; Vector3 a = Vector3.one * 1e6f, b = Vector3.one * -1e6f;
            void Mede(int i, Func<Vector3, Vector3> f) { var n = A.nos[i]; if (n.forma >= 0 && n.mat >= 0 && !A.mats[n.mat].transp) { var F = A.formas[n.forma]; var v = V3(F.pos, F.nv); for (int k = 0; k < v.Length; k += 3) { var p = f(v[k]); a = new Vector3(Mathf.Min(a.x, p.x), 0, Mathf.Min(a.z, p.z)); b = new Vector3(Mathf.Max(b.x, p.x), 0, Mathf.Max(b.z, p.z)); } } if (_filhos[i] != null) foreach (int j in _filhos[i]) { var m = A.nos[j]; var o = new Vector3(m.p[0], m.p[1], m.p[2]); var g = new Quaternion(m.q[0], m.q[1], m.q[2], m.q[3]); Mede(j, v => f(o + g * new Vector3(v.x * m.s[0], v.y * m.s[1], v.z * m.s[2]))); } }
            Mede(raiz, v => v); float x = b.x - a.x, z = b.z - a.z; return _largo[raiz] = x < 0 ? 0 : Mathf.Min(0.62f * Mathf.Sqrt(x * z), 0.7f * Mathf.Min(x, z));
        }
        public Mesh Quadro()
        {
            if (_quadro != null) return _quadro; _quadro = new Mesh { name = "quadro" };
            _quadro.vertices = new[] { new Vector3(-0.5f, -0.5f, 0), new Vector3(-0.5f, 0.5f, 0), new Vector3(0.5f, 0.5f, 0), new Vector3(0.5f, -0.5f, 0) };
            _quadro.uv = new[] { new Vector2(0, 0), new Vector2(0, 1), new Vector2(1, 1), new Vector2(1, 0) }; _quadro.triangles = new[] { 0, 1, 2, 0, 2, 3 }; _quadro.bounds = new Bounds(Vector3.zero, Vector3.one * 2); return _quadro;
        }

        /// <summary>Onde ficam as janelas e lampiões acesos de uma peça (o meio de cada parte de cor chapada), para pôr o clarão da noite.</summary>
        public List<KeyValuePair<Vector3, Color>> Luzinhas(int raiz)
        {
            var g = new List<Vector4>(); var cs = new List<Color>(); void Olha(int i, Vector3 de)
            {
                var n = A.nos[i]; if (n.forma >= 0 && n.mat >= 0 && A.mats[n.mat].tipo == "chapado")
                {
                    var f = A.formas[n.forma]; var v = V3(f.pos, f.nv); var c = C8(f.cor, f.nv);
                    for (int k = 0; k < v.Length; k++) { var p = v[k] + de; int q = -1; for (int j = 0; j < g.Count && q < 0; j++) if ((new Vector3(g[j].x, g[j].y, g[j].z) / g[j].w - p).sqrMagnitude < 1.7f) q = j; if (q < 0) { g.Add(new Vector4(p.x, p.y, p.z, 1)); cs.Add(c[k]); } else g[q] = new Vector4(g[q].x + p.x, g[q].y + p.y, g[q].z + p.z, g[q].w + 1); }
                }
                if (_filhos[i] != null) foreach (int j in _filhos[i]) Olha(j, de + new Vector3(A.nos[j].p[0], A.nos[j].p[1], A.nos[j].p[2]));
            }
            Olha(raiz, Vector3.zero); var r = new List<KeyValuePair<Vector3, Color>>(); for (int i = 0; i < g.Count; i++) if (g[i].w > 2) r.Add(new KeyValuePair<Vector3, Color>(new Vector3(g[i].x, g[i].y, g[i].z) / g[i].w, cs[i])); return r;
        }

        // ---------- materiais ----------
        static Color Cor(float[] c, float a = 1) { return new Color(c[0], c[1], c[2], a); }
        static Shader Sh(string n) { return Resources.Load<Shader>("Shaders/" + n); }
        Material Mat(int i)
        {
            if (Pelo != null && A.mats[i].emi[0] + A.mats[i].emi[1] + A.mats[i].emi[2] > 0) { string k = i + PeloId; if (_acesos.TryGetValue(k, out var ac)) return ac; var g = Pelo; Pelo = null; ac = new Material(Mat(i)); Pelo = g; Color e = g[5]; ac.SetColor("_Emi", new Color(e.r * 0.5f, e.g * 0.5f, e.b * 0.5f)); return _acesos[k] = ac; }
            if (_mats[i] != null) return _mats[i]; var c = A.mats[i]; string sh = "Desenho";
            if (c.tipo == "brilho") sh = "Brilho"; else if (c.tipo == "chapado") sh = "Chapado"; else if (c.tipo == "chao" || c.tipo == "campo") sh = "Chao"; else if (c.tipo == "grama") sh = "Grama"; else if (c.tipo == "lago" || c.tipo == "queda" || c.tipo == "rio") sh = "Agua";
            var m = new Material(Sh(sh)) { name = c.tipo + " " + i };
            if (sh != "Grama" && sh != "Agua") m.SetColor("_Cor", Cor(c.cor, c.opaco));
            if (c.tex >= 0 && sh != "Chao") { m.SetTexture("_MainTex", _texs[c.tex]); _texs[c.tex].wrapMode = sh == "Brilho" ? TextureWrapMode.Clamp : TextureWrapMode.Repeat; _texs[c.tex].anisoLevel = 8; }
            if (sh == "Desenho") { m.SetColor("_Emi", Cor(c.emi)); m.SetFloat("_Corte", c.corte > 0 ? c.corte : -1); m.SetFloat("_Lados", c.dois ? 0 : 2); m.SetFloat("_Balanca", c.tipo == "arvore" ? 1 : c.tipo == "bandeira" ? 2 : 0); m.SetFloat("_Montanha", c.tipo == "montanha" ? 1 : 0); }
            if (sh == "Desenho" || sh == "Chao" || sh == "Agua" || sh == "Chapado") { m.SetFloat("_OF", c.of); m.SetFloat("_OU", c.ou); }
            if (sh == "Chao") { bool campo = c.tipo == "campo"; m.SetFloat("_Campo", campo ? 1 : 0); var mapa = Resources.Load<Texture2D>(campo ? "Mapa/fora" : "Mapa/castelo"); mapa.wrapMode = TextureWrapMode.Clamp; m.SetTexture("_MainTex", mapa); }
            if (sh == "Agua") { m.SetFloat("_Tipo", c.tipo == "lago" ? 0 : c.tipo == "queda" ? 1 : 2); m.SetFloat("_R", A.medidas.lagoR); }
            if (sh == "Chapado") { m.SetFloat("_Lados", c.dois ? 0 : 2); if (c.transp) { m.SetFloat("_ZW", 0); m.SetFloat("_De", (float)BlendMode.SrcAlpha); m.SetFloat("_Para", (float)(c.soma ? BlendMode.One : BlendMode.OneMinusSrcAlpha)); m.renderQueue = 3000; } }
            if (!string.IsNullOrEmpty(c.papel)) Papel[c.papel] = m; return _mats[i] = m;
        }
        Material Linha(bool fino, bool vento)
        {
            int k = (fino ? 1 : 0) + (vento ? 2 : 0); if (_linha[k] != null) return _linha[k];
            var m = new Material(Sh("Contorno")) { name = "contorno " + k }; m.SetFloat("_Teto", fino ? 14 : 60); m.SetFloat("_Balanca", vento ? 1 : 0); return _linha[k] = m;
        }
        void Veste(GameObject g, Mesh malha, CMat c, int mat, bool ono)
        {
            g.AddComponent<MeshFilter>().sharedMesh = malha; var r = g.AddComponent<MeshRenderer>(); r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; r.lightProbeUsage = LightProbeUsage.Off; r.reflectionProbeUsage = ReflectionProbeUsage.Off;
            // o segundo material desenha a mesma peça de novo, só o contorno preto
            r.sharedMaterials = c.linha > 0 && ono ? new[] { Mat(mat), Linha(c.linha == 2, c.tipo == "arvore") } : new[] { Mat(mat) };
        }

        // ---------- montagem ----------
        public Transform Monta(int i, Transform pai, Dictionary<int, Transform> mapa = null)
        {
            var n = A.nos[i]; var g = new GameObject(string.IsNullOrEmpty(n.nome) ? "peça" : n.nome); var t = g.transform; t.SetParent(pai, false);
            t.localPosition = new Vector3(n.p[0], n.p[1], n.p[2]); t.localRotation = new Quaternion(n.q[0], n.q[1], n.q[2], n.q[3]); t.localScale = new Vector3(n.s[0], n.s[1], n.s[2]);
            if (mapa != null) mapa[i] = t;
            if (n.mat >= 0)
            {
                var c = A.mats[n.mat];
                if (c.tipo == "grama") Grama(n, t); else if (n.inst >= 0) Repetidas(n, c, t);
                else if (n.forma < 0) { g.AddComponent<MeshFilter>().sharedMesh = Quadro(); var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = Mat(n.mat); r.shadowCastingMode = ShadowCastingMode.Off; }
                else Veste(g, Malha(n.forma), c, n.mat, A.formas[n.forma].ono >= 0);
            }
            if (_filhos[i] != null) foreach (int f in _filhos[i]) Monta(f, t, mapa);
            return t;
        }
        /// <summary>Peça feita só para a versão em Unity (Resources/patio.bytes): pedra sem contorno, borda com contorno e luz acesa.</summary>
        public void MontaPatio(Transform pai)
        {
            var b = Resources.Load<TextAsset>("patio").bytes; int o = 4, n = BitConverter.ToInt32(b, 0);
            for (int k = 0; k < n; k++)
            {
                int nv = BitConverter.ToInt32(b, o), ni = BitConverter.ToInt32(b, o + 4); o += 8; var p = new Vector3[nv]; var no = new Vector3[nv]; var c = new Color32[nv]; var t = new Vector4[nv]; var ix = new int[ni];
                for (int i = 0; i < nv; i++, o += 12) p[i] = new Vector3(BitConverter.ToSingle(b, o), BitConverter.ToSingle(b, o + 4), BitConverter.ToSingle(b, o + 8));
                for (int i = 0; i < nv; i++, o += 4) no[i] = new Vector3((sbyte)b[o] / 127f, (sbyte)b[o + 1] / 127f, (sbyte)b[o + 2] / 127f);
                for (int i = 0; i < nv; i++, o += 4) c[i] = new Color32(b[o], b[o + 1], b[o + 2], 255);
                for (int i = 0; i < nv; i++, o += 4) t[i] = new Vector4((sbyte)b[o] / 127f, (sbyte)b[o + 1] / 127f, (sbyte)b[o + 2] / 127f, 0);
                for (int i = 0; i < ni; i++, o += 2) ix[i] = BitConverter.ToUInt16(b, o);
                var m = new Mesh { name = "pátio " + k }; m.vertices = p; m.normals = no; m.colors32 = c; m.tangents = t; m.triangles = ix; m.RecalculateBounds(); m.UploadMeshData(true);
                var a = new Material(Sh("Desenho")) { name = "pátio " + k }; a.SetColor("_Cor", Color.white); a.SetColor("_Emi", k == 2 ? new Color(0.05f, 0.4f, 0.5f) : Color.black); a.SetFloat("_Corte", -1); a.SetFloat("_Lados", 2); a.SetFloat("_OF", k == 1 ? 0 : -1); a.SetFloat("_OU", k == 1 ? 0 : -4);
                var g = new GameObject("pátio " + k); g.transform.SetParent(pai, false); g.AddComponent<MeshFilter>().sharedMesh = m; var r = g.AddComponent<MeshRenderer>(); r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; r.lightProbeUsage = LightProbeUsage.Off; r.reflectionProbeUsage = ReflectionProbeUsage.Off; r.sharedMaterials = k == 1 ? new[] { a, Linha(false, false) } : new[] { a };
            }
        }
        // o piso antigo em volta da torre: dois anéis com a textura de pedrinhas e o meio-fio liso
        bool PisoVelho(CNo n) { if (n.mat < 0 || n.forma < 0) return false; var c = A.mats[n.mat]; return c.tipo == "desenho" && (c.tex >= 0 && c.of == -3 || c.ou == -16); }
        public void MontaGrupo(string grupo, Transform pai) { for (int i = 0; i < A.nos.Length; i++) if (A.nos[i].pai < 0 && A.nos[i].grupo == grupo && !PisoVelho(A.nos[i])) Monta(i, pai); }

        // árvores feitas só para a versão em Unity (Resources/arvores.bytes): cada uma entra no lugar da antiga com a mesma quantidade de pontos
        class Muda { public Vector3[] P, N, O; public Color32[] K; public Vector2[] U; public int[] X; }
        Dictionary<int, Muda> _mudas;
        Dictionary<int, Muda> Mudas
        {
            get
            {
                if (_mudas != null) return _mudas; _mudas = new Dictionary<int, Muda>(); var arq = Resources.Load<TextAsset>("arvores"); if (arq == null) return _mudas; var b = arq.bytes; int o = 4, q = BitConverter.ToInt32(b, 0);
                Vector3[] Dir(int n) { var v = new Vector3[n]; for (int i = 0; i < n; i++, o += 4) v[i] = new Vector3((sbyte)b[o] / 127f, (sbyte)b[o + 1] / 127f, (sbyte)b[o + 2] / 127f); return v; }
                for (int k = 0; k < q; k++)
                {
                    int id = BitConverter.ToInt32(b, o), nv = BitConverter.ToInt32(b, o + 4), ni = BitConverter.ToInt32(b, o + 8); o += 12; var m = new Muda { P = new Vector3[nv], K = new Color32[nv], U = new Vector2[nv], X = new int[ni] };
                    for (int i = 0; i < nv; i++, o += 12) m.P[i] = new Vector3(BitConverter.ToSingle(b, o), BitConverter.ToSingle(b, o + 4), BitConverter.ToSingle(b, o + 8)); m.N = Dir(nv);
                    for (int i = 0; i < nv; i++, o += 4) m.K[i] = new Color32(b[o], b[o + 1], b[o + 2], 255); m.O = Dir(nv);
                    for (int i = 0; i < nv; i++, o += 8) m.U[i] = new Vector2(BitConverter.ToSingle(b, o), BitConverter.ToSingle(b, o + 4));
                    for (int i = 0; i < ni; i++, o += 2) m.X[i] = BitConverter.ToUInt16(b, o); if (ni % 2 == 1) o += 2; _mudas[id] = m;
                }
                return _mudas;
            }
        }

        /// <summary>Uma árvore sozinha de arvores.bytes, já com a cor das folhas e sem balançar: a que o gigante arranca é da mesma família da mata.</summary>
        public Mesh Arvore(int id, Color folha)
        {
            var u = Mudas[id]; int n = u.P.Length; var k = new Color[n]; var ta = new Vector4[n]; var pe = new List<Vector3>(n); for (int i = 0; i < n; i++) { Color z = u.K[i]; k[i] = z.r > z.g * 1.15f ? z : new Color(z.r * folha.r, z.g * folha.g, z.b * folha.b, 1); ta[i] = u.O[i]; pe.Add(new Vector3(0, 0, 1e4f)); }
            var m = new Mesh { name = "árvore " + id }; m.vertices = u.P; m.normals = u.N; m.colors = k; m.tangents = ta; m.uv = u.U; m.SetUVs(1, pe); m.triangles = u.X; m.RecalculateBounds(); m.UploadMeshData(true); return m;
        }

        // peças repetidas (árvores, montanhas, nuvens...) entram juntas em poucas malhas
        void Repetidas(CNo n, CMat c, Transform pai)
        {
            var f = A.formas[n.forma]; var P = V3(f.pos, f.nv); var N = N8(f.nor, f.nv); var O = f.ono >= 0 ? N8(f.ono, f.nv) : null; var K = C8(f.cor, f.nv); var U = f.uv >= 0 ? V2(f.uv, f.nv) : null; var X = Ix(f);
            if (c.tipo == "arvore" && Mudas.TryGetValue(f.nv, out var u)) { P = u.P; N = u.N; O = u.O; K = u.K; U = u.U; X = u.X; f = new CForma { nv = P.Length }; }
            var M = Fl(n.inst, n.ninst * 12); var Q = n.icor >= 0 ? Fl(n.icor, n.ninst * 3) : null; bool arvore = c.tipo == "arvore"; int cabe = Mathf.Max(1, Lote / Mathf.Max(1, f.nv));
            for (int a = 0; a < n.ninst; a += cabe)
            {
                int q = Mathf.Min(cabe, n.ninst - a), nv = q * f.nv; var p = new Vector3[nv]; var no = new Vector3[nv]; var k = new Color[nv]; var ta = O != null ? new Vector4[nv] : null; var uv = U != null ? new Vector2[nv] : null; var pe = arvore ? new List<Vector3>(nv) : null; var ix = new int[q * X.Length];
                for (int j = 0; j < q; j++)
                {
                    int m = (a + j) * 12, b = j * f.nv; float m0 = M[m], m1 = M[m + 1], m2 = M[m + 2], m3 = M[m + 3], m4 = M[m + 4], m5 = M[m + 5], m6 = M[m + 6], m7 = M[m + 7], m8 = M[m + 8], m9 = M[m + 9], m10 = M[m + 10], m11 = M[m + 11];
                    // como no original, as normais passam pela matriz dividida pelo quadrado da escala de cada eixo
                    float ex = Mathf.Max(1e-8f, m0 * m0 + m4 * m4 + m8 * m8), ey = Mathf.Max(1e-8f, m1 * m1 + m5 * m5 + m9 * m9), ez = Mathf.Max(1e-8f, m2 * m2 + m6 * m6 + m10 * m10);
                    Color cor = Q != null ? new Color(Q[(a + j) * 3], Q[(a + j) * 3 + 1], Q[(a + j) * 3 + 2], 1) : Color.white; bool vira = m0 * (m5 * m10 - m6 * m9) - m1 * (m4 * m10 - m6 * m8) + m2 * (m4 * m9 - m5 * m8) < 0;
                    for (int i = 0; i < f.nv; i++)
                    {
                        Vector3 v = P[i], w = N[i]; int d = b + i; p[d] = new Vector3(m0 * v.x + m1 * v.y + m2 * v.z + m3, m4 * v.x + m5 * v.y + m6 * v.z + m7, m8 * v.x + m9 * v.y + m10 * v.z + m11);
                        w = new Vector3(w.x / ex, w.y / ey, w.z / ez); no[d] = new Vector3(m0 * w.x + m1 * w.y + m2 * w.z, m4 * w.x + m5 * w.y + m6 * w.z, m8 * w.x + m9 * w.y + m10 * w.z).normalized;
                        if (O != null) { w = O[i]; ta[d] = new Vector3(m0 * w.x + m1 * w.y + m2 * w.z, m4 * w.x + m5 * w.y + m6 * w.z, m8 * w.x + m9 * w.y + m10 * w.z).normalized; }
                        Color z = K[i]; k[d] = arvore && z.r > z.g * 1.15f ? z : new Color(z.r * cor.r, z.g * cor.g, z.b * cor.b, 1); if (U != null) uv[d] = U[i]; if (arvore) pe.Add(new Vector3(m3, m11, m7));
                    }
                    for (int i = 0; i < X.Length; i += 3) { int d = j * X.Length + i; ix[d] = X[i] + b; ix[d + 1] = X[vira ? i + 2 : i + 1] + b; ix[d + 2] = X[vira ? i + 1 : i + 2] + b; }
                }
                var malha = new Mesh { name = "repetidas" }; if (nv > 65535) malha.indexFormat = IndexFormat.UInt32; malha.vertices = p; malha.normals = no; malha.colors = k; if (ta != null) malha.tangents = ta; if (uv != null) malha.uv = uv; if (pe != null) malha.SetUVs(1, pe); malha.triangles = ix; malha.RecalculateBounds(); malha.UploadMeshData(true);
                var g = new GameObject("repetidas"); g.transform.SetParent(pai, false); Veste(g, malha, c, n.mat, O != null);
            }
        }

        // a grama é dividida em quadrados: o Unity só desenha os que aparecem na tela
        void Grama(CNo n, Transform pai)
        {
            var f = A.formas[n.forma]; var P = V3(f.pos, f.nv); var K = C8(f.cor, f.nv); var X = Ix(f); var T = Fl(n.inst, n.ninst * 4); const float lado = 34f; var casas = new Dictionary<int, List<int>>();
            for (int i = 0; i < n.ninst; i++) { int k = Mathf.FloorToInt((T[i * 4] + 170f) / lado) * 100 + Mathf.FloorToInt((T[i * 4 + 1] + 170f) / lado); if (!casas.TryGetValue(k, out var l)) casas[k] = l = new List<int>(); l.Add(i); }
            foreach (var l in casas.Values)
            {
                int nv = l.Count * f.nv; var p = new Vector3[nv]; var c = new Color32[nv]; var pe = new List<Vector4>(nv); var ix = new int[l.Count * X.Length];
                for (int j = 0; j < l.Count; j++)
                {
                    int o = l[j] * 4, b = j * f.nv; float x = T[o], z = T[o + 1], s = T[o + 2], e = T[o + 3], a = (s * 37.7f - Mathf.Floor(s * 37.7f)) * 6.2832f, sn = Mathf.Sin(a), cs = Mathf.Cos(a);
                    for (int i = 0; i < f.nv; i++) { Vector3 v = P[i] * e; p[b + i] = new Vector3(v.x * cs - v.z * sn + x, v.y, v.z * cs + v.x * sn + z); c[b + i] = K[i]; pe.Add(new Vector4(x, z, P[i].y, s)); }
                    for (int i = 0; i < X.Length; i++) ix[j * X.Length + i] = X[i] + b;
                }
                var m = new Mesh { name = "grama" }; if (nv > 65535) m.indexFormat = IndexFormat.UInt32; m.vertices = p; m.colors32 = c; m.SetUVs(0, pe); m.triangles = ix; m.RecalculateBounds(); m.UploadMeshData(true);
                var g = new GameObject("grama"); g.transform.SetParent(pai, false); Veste(g, m, A.mats[n.mat], n.mat, false);
            }
        }

        /// <summary>Movimento próprio de um familiar (asas, cauda, chama), gravado quadro a quadro do original.</summary>
        public class Anime { public Transform T; public float[] Q; public int Quadros; public float Fps; }
        public List<Anime> Animes(int raiz, Dictionary<int, Transform> mapa, string clipe = "")
        {
            var l = new List<Anime>(); foreach (var a in A.animes) if (a.raiz == raiz && (a.clipe ?? "") == clipe && mapa.ContainsKey(a.no)) l.Add(new Anime { T = mapa[a.no], Q = Fl(a.off, a.quadros * 10), Quadros = a.quadros, Fps = a.fps }); return l;
        }
        public static void Anima(List<Anime> l, float t)
        {
            foreach (var a in l)
            {
                float f = Mathf.Repeat(t * a.Fps, a.Quadros); int i = Mathf.Min((int)f, a.Quadros - 1), j = (i + 1) % a.Quadros; float k = f - i; i *= 10; j *= 10; var q = a.Q;
                a.T.localPosition = Vector3.Lerp(new Vector3(q[i], q[i + 1], q[i + 2]), new Vector3(q[j], q[j + 1], q[j + 2]), k);
                a.T.localRotation = Quaternion.Slerp(new Quaternion(q[i + 3], q[i + 4], q[i + 5], q[i + 6]), new Quaternion(q[j + 3], q[j + 4], q[j + 5], q[j + 6]), k);
                a.T.localScale = Vector3.Lerp(new Vector3(q[i + 7], q[i + 8], q[i + 9]), new Vector3(q[j + 7], q[j + 8], q[j + 9]), k);
            }
        }
        /// <summary>Volta as peças de um movimento à posição em que o modelo foi feito.</summary>
        public void Descansa(List<int> nos, Dictionary<int, Transform> mapa) { foreach (int i in nos) { var n = A.nos[i]; var t = mapa[i]; t.localPosition = new Vector3(n.p[0], n.p[1], n.p[2]); t.localRotation = new Quaternion(n.q[0], n.q[1], n.q[2], n.q[3]); t.localScale = new Vector3(n.s[0], n.s[1], n.s[2]); } }
        public List<int> Mexe(int raiz) { var l = new List<int>(); foreach (var a in A.animes) if (a.raiz == raiz && !l.Contains(a.no)) l.Add(a.no); return l; }
        public List<Material> MateriaisDoPapel(string papel) { var l = new List<Material>(); for (int i = 0; i < A.mats.Length; i++) if (A.mats[i].papel == papel) l.Add(Mat(i)); return l; }
        public List<Material> MateriaisDoGrupo(string grupo) { var l = new List<Material>(); foreach (var n in A.nos) if (n.grupo == grupo && n.mat >= 0 && !l.Contains(Mat(n.mat))) l.Add(Mat(n.mat)); return l; }
        /// <summary>Um clarão da cor pedida (a luz do arquivo é branca, para a cor sair certa).</summary>
        public Material BrilhoNovo(Color c) { if (_luz == null) _luz = Resources.Load<Texture2D>("Texturas/luz"); var x = new Material(Sh("Brilho")); if (_luz != null) x.SetTexture("_MainTex", _luz); x.SetColor("_Cor", c); return x; }
        Texture2D _luz;
        /// <summary>Dá cores só dela a uma peça montada (sem mudar as outras que usam a mesma tinta).</summary>
        public static List<Material> TintaPropria(Transform t) { var l = new List<Material>(); foreach (var r in t.GetComponentsInChildren<MeshRenderer>()) { var ms = (Material[])r.sharedMaterials.Clone(); ms[0] = new Material(ms[0]); l.Add(ms[0]); r.sharedMaterials = ms; } return l; }
        public Texture2D Luz { get { if (_luz == null) _luz = Resources.Load<Texture2D>("Texturas/luz"); return _luz; } }
        public Material Simples(string shader) { return new Material(Sh(shader)); }
    }
}
