using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Conversões do eixo do jogo original (three.js, mão direita) para o do Unity (mão esquerda): o z troca de sinal.</summary>
    public static class Eixo
    {
        public static Vector3 P(float x, float y, float z) { return new Vector3(x, y, -z); }
        /// <summary>Giro na ordem YXZ, em radianos do jogo original.</summary>
        public static Quaternion YXZ(float x, float y, float z) { return Quaternion.Euler(-x * Mathf.Rad2Deg, -y * Mathf.Rad2Deg, z * Mathf.Rad2Deg); }
        /// <summary>Giro na ordem XYZ (a padrão do three.js).</summary>
        public static Quaternion XYZ(float x, float y, float z) { return Quaternion.AngleAxis(-x * Mathf.Rad2Deg, Vector3.right) * Quaternion.AngleAxis(-y * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(z * Mathf.Rad2Deg, Vector3.forward); }
        public static float Volta(float a) { return Mathf.Atan2(Mathf.Sin(a), Mathf.Cos(a)); }
    }

    /// <summary>Paisagem, torre, cristal, dia e noite, luz e câmera.</summary>
    public class Mundo
    {
        public readonly Cena C; public readonly Camera Cam; public readonly Transform Raiz;
        public float TH { get; private set; } // altura do terraço da torre
        public float Yaw = 0.35f, Pitch = 0.26f, ZoomAlvo = 0.62f, Noite; public float Pulso; public bool Arrastando; public float ParadoHa = 99;
        public bool EhNoite { get; private set; } public float Falta { get; private set; }
        public Transform Cristal; Transform _nucleo, _halo, _torre, _nuvens; int _estagio = -1; float _cresce = 1, _zoom = 0.62f; readonly float _ts, _fh;
        readonly List<Material> _matNuvem; readonly List<Color> _corNuvem = new List<Color>(); float _raj, _rajT = 6, _rajK = 9;

        static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        static readonly Color CeuDia = H("#7fb3dd"), CeuNoite = H("#0b0f22"), CeuTarde = H("#d98a6a"), Fundo = H("#2f6fc6"), FundoN = H("#03050f"), Claro = H("#e8f4ff"), Morno = H("#ffb070"), Sol = H("#fff0c8"),
            SolDia = H("#ffe9c4"), SolNoite = H("#9fb0ff"), SolTarde = H("#ffa070"), HemiDia = H("#e6ecff"), HemiNoite = H("#9fb6ff"), ChaoDia = H("#4a5a3a"), ChaoNoite = H("#1a2030"), LuzCristal = H("#7fe3d4");
        static readonly Color ERuna = new Color(0.208f, 0.788f, 0.722f), EJanela = new Color(0.949f, 0.706f, 0.353f), ESala = new Color(1f, 0.69f, 0.439f), ECasa = new Color(1f, 0.604f, 0.235f), ECristal = new Color(0.247f, 0.749f, 0.682f);

        public Mundo(Cena c, Transform raiz)
        {
            C = c; Raiz = raiz; _ts = c.A.medidas.TS; _fh = c.A.medidas.FH; Falta = 60;
            C.MontaGrupo("mundo", raiz); _nuvens = C.Monta(C.Raiz["nuvens"], raiz); _matNuvem = C.MateriaisDoGrupo("nuvens"); foreach (var m in _matNuvem) _corNuvem.Add(m.HasProperty("_Cor") ? m.GetColor("_Cor") : Color.white);
            var mapa = new Dictionary<int, Transform>(); Cristal = C.Monta(C.Raiz["cristal"], raiz, mapa); foreach (var t in mapa.Values) { if (t.name == "nucleo") _nucleo = t; if (t.name == "halo") _halo = t; }
            var g = new GameObject("Câmera"); g.transform.SetParent(raiz, false); g.tag = "MainCamera"; Cam = g.AddComponent<Camera>(); g.AddComponent<AudioListener>();
            Cam.fieldOfView = 42; Cam.nearClipPlane = 0.5f; Cam.farClipPlane = 900; Cam.clearFlags = CameraClearFlags.SolidColor; Cam.backgroundColor = CeuDia; Cam.allowHDR = false; Cam.allowMSAA = true; Cam.renderingPath = RenderingPath.Forward;
            // o céu é uma caixa que acompanha a câmera
            var ceu = GameObject.CreatePrimitive(PrimitiveType.Cube); ceu.name = "Céu"; Object.Destroy(ceu.GetComponent<Collider>()); ceu.transform.SetParent(raiz, false);
            var mf = ceu.GetComponent<MeshFilter>(); var malha = Object.Instantiate(mf.sharedMesh); malha.bounds = new Bounds(Vector3.zero, Vector3.one * 5000); mf.sharedMesh = malha; var r = ceu.GetComponent<MeshRenderer>(); r.sharedMaterial = C.Simples("Ceu"); r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = false;
        }

        // a torre ganha um andar a cada 5 Círculos e cresce um pouco a cada Círculo
        void Torre(int circulo, float dt, bool jaPronta)
        {
            int c = circulo + 1, e = c / 5, andares = Mathf.Min(9, 2 + e); float alvo = (andares < 9 ? andares + 0.19f * (c % 5) : Mathf.Min(12, andares + 0.1f * (c - 35))) / andares;
            if (andares != _estagio) { bool nova = _estagio >= 0; if (_torre != null) Object.Destroy(_torre.gameObject); _torre = C.Monta(C.Raiz["torre_" + (andares - 2)], Raiz); if (nova) _cresce = Mathf.Min(_cresce, alvo) * Mathf.Min(1f, (float)_estagio / andares); _estagio = andares; }
            _cresce = jaPronta ? alvo : _cresce + (alvo - _cresce) * Mathf.Min(1, dt * 1.5f); _torre.localScale = new Vector3(_ts, _ts * _cresce, _ts); TH = andares * _fh * _ts * _cresce;
        }

        public System.Action AoAnoitecer, AoAmanhecer;

        public void Passo(float dt, float t, int circulo, float larguraPainel, float alturaPainel, bool jaPronta)
        {
            Torre(circulo, dt, jaPronta);
            Falta -= dt; if (Falta <= 0) { EhNoite = !EhNoite; Falta = EhNoite ? C.A.medidas.noite : C.A.medidas.dia; (EhNoite ? AoAnoitecer : AoAmanhecer)?.Invoke(); }
            float alvo = EhNoite ? 1 : Falta < 6 ? 0.5f * (1 - Falta / 6) : 0; Noite += (alvo - Noite) * Mathf.Min(1, dt * 1.2f);
            float n = Noite, tarde = Mathf.Max(0, 1 - Mathf.Abs(n - 0.45f) * 3.2f), pDia = EhNoite ? 1 : 1 - Mathf.Min(1, Falta / C.A.medidas.dia); Pulso = Mathf.Max(0, Pulso - dt * 3);

            // cores do céu
            Color ceu = Color.Lerp(Color.Lerp(CeuDia, CeuNoite, n), CeuTarde, tarde * 0.45f), alto = Color.Lerp(Color.Lerp(ceu, Fundo, 0.55f * (1 - n)), FundoN, 0.5f * n), baixo = Color.Lerp(Color.Lerp(ceu, Claro, 0.22f * (1 - n)), Morno, tarde * 0.35f);
            float sa = Mathf.Lerp(0.25f, 2.9f, pDia); var pSol = new Vector3(Mathf.Cos(sa) * 330, Mathf.Sin(sa) * 400 * (1 - n) + 60, -330); var pLua = new Vector3(-260, 330 * n + 40, -330);
            Vector3 ds = pSol.normalized, dl = pLua.normalized; Shader.SetGlobalColor("_CeuAlto", alto); Shader.SetGlobalColor("_CeuBaixo", baixo); Shader.SetGlobalColor("_CeuBrilho", Color.Lerp(Sol, Morno, tarde));
            Shader.SetGlobalVector("_DirSol", new Vector4(ds.x, ds.y, ds.z, 1 - n)); Shader.SetGlobalVector("_DirLua", new Vector4(dl.x, dl.y, dl.z, n)); Shader.SetGlobalFloat("_Giro", Yaw);

            // luz
            var pl = n > 0.5f ? pLua * 0.4f : new Vector3(Mathf.Cos(sa) * 30, 34 + Mathf.Sin(sa) * 16, 22); var d = (pl - new Vector3(0, TH / 2, 0)).normalized;
            Shader.SetGlobalVector("_SolDir", new Vector4(d.x, d.y, -d.z, 0)); Shader.SetGlobalVector("_SolCor", Color.Lerp(n > 0.5f ? SolNoite : SolDia, SolTarde, tarde * 0.6f) * Mathf.Lerp(1.2f, 0.45f, n));
            float hemi = Mathf.Lerp(0.5f, 0.42f, n); Shader.SetGlobalVector("_CeuCor", Color.Lerp(HemiDia, HemiNoite, n) * hemi); Shader.SetGlobalVector("_ChaoCor", Color.Lerp(ChaoDia, ChaoNoite, n) * hemi);
            Shader.SetGlobalColor("_NevoaCor", ceu); Cam.backgroundColor = ceu;

            // cristal
            Cristal.localPosition = new Vector3(0, TH + C.A.medidas.CRY_Y + Mathf.Sin(t * 1.4f) * 0.25f, 0); _nucleo.localRotation = Eixo.XYZ(0, t * 0.6f, 0); _nucleo.localScale = new Vector3(1 + Pulso * 0.25f, 1.7f + Pulso * 0.4f, 1 + Pulso * 0.25f);
            _halo.localScale = Vector3.one * (6 + Pulso * 3 + Mathf.Sin(t * 2) * 0.4f); var pc = Cristal.position; Shader.SetGlobalVector("_LuzPos", new Vector4(pc.x, pc.y, pc.z, 30)); Shader.SetGlobalVector("_LuzCor", LuzCristal * (1.6f + n * 1.6f + Pulso * 3));
            Emi("cristal", ECristal, 0.95f + Mathf.Sin(t * 2.3f) * 0.25f + Pulso * 0.35f); Emi("runa", ERuna, 0.55f + 0.35f * Mathf.Sin(t * 1.4f) + n * 0.4f); Emi("janela", EJanela, Mathf.Lerp(0.25f, 1.6f, n) + Mathf.Sin(t * 2) * 0.05f); Emi("sala", ESala, Mathf.Lerp(0.1f, 0.5f, n)); Emi("casa", ECasa, Mathf.Lerp(0.12f, 0.6f, n));

            // vento e nuvens
            _rajT -= dt; if (_rajT <= 0) { _rajT = 9 + Random.value * 12; _rajK = 0; } _rajK += dt; _raj = _rajK < 3 ? Mathf.Sin(_rajK / 3 * Mathf.PI) : 0; Shader.SetGlobalVector("_Vento", new Vector4(t % 5000, _raj, Mathf.Min(1.5f, Pulso), 0));
            _nuvens.localRotation = Quaternion.Euler(0, t * 0.12f % 360, 0); for (int i = 0; i < _matNuvem.Count; i++) { var k = _corNuvem[i]; _matNuvem[i].SetColor("_Cor", new Color(k.r * (1 - n * 0.6f), k.g * (1 - n * 0.58f), k.b * (1 - n * 0.45f), k.a)); }

            // câmera: sempre em volta do mago; larguraPainel e alturaPainel são a parte da tela coberta (0 a 1)
            float asp = Mathf.Max(0.2f, Cam.pixelWidth * (1 - larguraPainel) / Mathf.Max(1f, Cam.pixelHeight * (1 - alturaPainel))), h = TH + 7, dist = Mathf.Max(40, h * 1.8f + 18); if (asp < 1) dist /= Mathf.Max(0.55f, asp);
            _zoom += (ZoomAlvo - _zoom) * Mathf.Min(1, dt * 6); if (jaPronta) _zoom = ZoomAlvo; ParadoHa = Arrastando ? 0 : ParadoHa + dt; if (ParadoHa > 6) Yaw += dt * 0.02f;
            float recuo = dist * Mathf.Max(0, _zoom - 0.62f), meio = TH + 0.4f * _ts + 1.6f; dist *= _zoom; float cp = Mathf.Cos(Pitch), sp = Mathf.Sin(Pitch); var olha = new Vector3(0, meio, 0);
            Cam.transform.position = olha + Eixo.P(Mathf.Sin(Yaw) * dist * cp, dist * sp, Mathf.Cos(Yaw) * dist * cp); Cam.transform.LookAt(olha);
            Shader.SetGlobalVector("_Nevoa", new Vector4(150 + recuo, 430 + recuo * 1.3f, n, 0));
            Cam.ResetProjectionMatrix(); var p = Cam.projectionMatrix; p.m02 += larguraPainel; p.m12 -= alturaPainel; Cam.projectionMatrix = p;
        }
        void Emi(string papel, Color c, float k) { if (C.Papel.TryGetValue(papel, out var m)) m.SetColor("_Emi", c * k); }
        public void Gira(float dx, float dy) { Yaw -= dx * 0.006f; Pitch = Mathf.Clamp(Pitch + dy * 0.004f, 0.04f, 0.95f); ParadoHa = 0; }
        public void Zoom(float z) { ZoomAlvo = Mathf.Clamp(z, 0.45f, 1.45f); ParadoHa = 0; }
    }
}
