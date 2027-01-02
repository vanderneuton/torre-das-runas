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
        /// <summary>Quantas vezes o castelo é maior que as medidas das contas da batalha (muralha, escudo e mata continuam iguais nas contas).</summary>
        public const float E = 1.6f; /// <summary>Onde começa a mata, em metros do mundo.</summary>
        public const float Mata = 82 * E; /// <summary>Quantas vezes as construções e os familiares cresceram.</summary>
        public const float Casa = 1.5f, Bicho = 1.25f;
        public readonly Cena C; public readonly Camera Cam; public readonly Transform Raiz;
        public float TH { get; private set; } // altura do terraço da torre
        public float Yaw = 0.35f, Pitch = 0.26f, ZoomAlvo = 0.62f, Noite; public float Pulso; public bool Arrastando; public float ParadoHa = 99;
        public bool EhNoite { get; private set; } public float Falta { get; private set; }
        /// <summary>Força dos raios de sol na tela: mais fortes no fim da tarde; somem à noite, na horda e com o céu fechado.</summary>
        public float RaiosDeSol { get { float n = Noite; return (0.16f + 0.2f * Mathf.Clamp01(1 - Mathf.Abs(n - 0.25f) / 0.2f)) * Mathf.Clamp01(1 - (n - 0.3f) / 0.25f) * (1 - Cinza) * (1 - Temporal) * (1 - Alto); } }
        public Transform Cristal; Transform _nucleo, _halo, _torre; int _estagio = -1; float _cresce = 1, _zoom = 0.62f; readonly float _ts, _fh;
        float _raj, _rajT = 12, _rajK = 9, _ergue; const float Poente = 14; // _ergue: a câmera desce um pouco para mostrar o céu do fim da tarde e as estrelas
        /// <summary>O tempo (quem manda é o TempoNoMundo): céu nublado, tempestade e o clarão de um raio, de 0 a 1.</summary>
        public float Cinza, Temporal, Clarao; public float Rajada { get { return _raj; } } /// <summary>Quanto da rajada de vento já passou (0 a 1); fora dela, -1.</summary>
        public float NaRajada { get { return _rajK < 7 && !Guerra ? _rajK / 7 : -1; } }

        /// <summary>A horda está lutando: a noite espera, a câmera sobe e a luz clareia o campo.</summary>
        public float Roxo; static readonly Color RoxoCeu = H("#4a1a86"), RoxoLuz = H("#c08aff"); // noite do Dia das Bruxas
        public bool Guerra, Lua; public float Alto { get; private set; } float _lua, _treme;
        float Escuro { get { float k = Alto; return k * k * (3 - 2 * k); } }
        public void Treme(float k) { _treme = Mathf.Max(_treme, k); }
        /// <summary>No duelo a câmera se afasta (vezes) e sobe (radianos) o bastante para o rival caber na tela, e volta sozinha depois.</summary>
        public bool Duelo; public float DueloLonge = 1, DueloSobe; float _dl = 1, _ds; public float Base { get; private set; } public float Meio { get; private set; } public const float DueloTeto = 1.25f;
        public void ChamaNoite() { if (!EhNoite) Falta = Mathf.Min(Falta, 3); }
        /// <summary>A câmera chega perto do lago para pescar.</summary>
        public bool Lago; float _lago; public Vector3 LugarDoLago { get { return new Vector3(C.A.medidas.lago[0], 0, C.A.medidas.lago[1]); } }
        /// <summary>A câmera chega perto de um lugar do Reino Vivo; quando se afasta, volta para onde estava.</summary>
        public float PertoDoLugar { get; private set; } public bool Preso; bool _foca, _alto; Vector3 _fp; float _fa, _fm, _fe, _fy, _yaw0, _pit0, _zoom0; Vector3 _fOlho, _fOlha;
        public void Aproxima(Vector3 lugar, float angulo, float metade, float inclina, float altura, bool alto) { _volta = _volta && _foca && (_fp - lugar).sqrMagnitude < 1; if (!_volta) _pertoZ = _pertoAlvo = 1; _volta = true; if (!_foca) { _yaw0 = Yaw; _pit0 = Pitch; _zoom0 = ZoomAlvo; } else { Yaw = _yaw0; Pitch = _pit0; ZoomAlvo = _zoom0; } _foca = true; _fCasa = 0; _fp = lugar; _fa = angulo; _fm = metade; _fe = inclina; _fy = altura; _alto = alto; }
        /// <summary>Chega perto de uma casa, vendo de lado a frente dela. "meia": metros da metade da vista; "lado": 1 ou -1.</summary>
        public void AproximaCasa(Vector3 lugar, float angulo, float meia, float altura, float lado) { Aproxima(lugar, angulo, meia, 0.5f, altura, false); _fCasa = lado; }
        bool _volta; float _pertoZ = 1, _pertoAlvo = 1; // o zoom de quem está olhando um lugar de perto: não mexe no da torre
        float _fCasa; public void Afasta() { if (!_foca) return; _foca = Preso = false; Yaw = _yaw0; Pitch = _pit0; ZoomAlvo = _zoom0; }
        Vector3 NoLugar(float x, float y, float z) { float s = Mathf.Sin(_fa), c = Mathf.Cos(_fa); return Eixo.P(_fp.x + x * c + z * s, _fp.y + y, _fp.z - x * s + z * c); }
        /// <summary>Onde está a muralha do castelo agora (ela desliza quando o castelo cresce); o escudo fica 6 metros (vezes E) para fora.</summary>
        public float Muro = 46 * E;
        /// <summary>A câmera vira para o gigante e se afasta, para ele caber inteiro na tela.</summary>
        public bool OlhaGigante; public float AltoDoGigante = 100, LongeDoGigante = 100, LadoDoGigante; float _gk; public float VendoGigante { get { return _gk; } }
        public void FimDaHorda() { Guerra = false; Falta = 8; }

        static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        static readonly Color CeuDia = H("#7fb3dd"), CeuNoite = H("#0e1430"), CeuOuro = H("#eaa36c"), CeuRosa = H("#a3589c"), Fundo = H("#2f6fc6"), FundoN = H("#0b1238"), Claro = H("#e8f4ff"), Morno = H("#ffb070"), Sol = H("#fff0c8"),
            SolDia = H("#ffe9c4"), SolNoite = H("#9fb0ff"), SolOuro = H("#ffb255"), SolRosa = H("#ff86a4"), HemiOuro = H("#ffd6a8"), HemiRosa = H("#cf9cf5"), HemiDia = H("#e6ecff"), HemiNoite = H("#9fb6ff"), ChaoDia = H("#4a5a3a"), ChaoNoite = H("#1a2030"), LuzCristal = H("#7fe3d4"),
            GHemi = H("#d6dcff"), GChao = H("#4a5266"), GSol = H("#e4e8ff"), GCeu = H("#1e0f24"), LuaCeu = H("#5a0e1c"), Nublado = H("#8a96a8"), CeuRaio = H("#c8d6f0"), LuaLuz = H("#ff5a4a"), GCristal = H("#ff9fb8");
        static readonly Color ERuna = new Color(0.208f, 0.788f, 0.722f), EJanela = new Color(0.949f, 0.706f, 0.353f), ESala = new Color(1f, 0.69f, 0.439f), ECasa = new Color(1f, 0.604f, 0.235f), ECristal = new Color(0.247f, 0.749f, 0.682f);

        const float TamCristal = 1.25f; // o cristal do alto da torre
        public Mundo(Cena c, Transform raiz)
        {
            C = c; Raiz = raiz; _ts = c.A.medidas.TS; _fh = c.A.medidas.FH; Falta = 60;
            C.MontaGrupo("mundo", raiz); C.MontaPatio(raiz);
            var mapa = new Dictionary<int, Transform>(); Cristal = C.Monta(C.Raiz["cristal"], raiz, mapa); Cristal.localScale = Vector3.one * TamCristal; foreach (var t in mapa.Values) { if (t.name == "nucleo") _nucleo = t; if (t.name == "halo") _halo = t; }
            var g = new GameObject("Câmera"); g.transform.SetParent(raiz, false); g.tag = "MainCamera"; Cam = g.AddComponent<Camera>(); g.AddComponent<AudioListener>(); foreach (var q in new[] { new[] { "_MapaLuz", "Mapa/luz" }, new[] { "_MapaLuzFora", "Mapa/luzfora" } }) { var tx = Resources.Load<Texture2D>(q[1]); tx.wrapMode = TextureWrapMode.Clamp; Shader.SetGlobalTexture(q[0], tx); }
            Cam.fieldOfView = 42; Cam.nearClipPlane = 0.5f; Cam.farClipPlane = 2000; Cam.clearFlags = CameraClearFlags.SolidColor; Cam.backgroundColor = CeuDia; Cam.allowHDR = false; Cam.allowMSAA = true; Cam.renderingPath = RenderingPath.Forward;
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

        /// <summary>Quem está de pé pede aqui a sua sombra a cada quadro (lugar e, em w, o raio); a VidaNoMundo desenha todas juntas.</summary>
        public readonly List<Vector4> Sombras = new List<Vector4>(); public void Sombra(float x, float y, float z, float raio) { if (raio > 0.05f && Sombras.Count < 120) Sombras.Add(new Vector4(x, y, z, raio)); }
        public System.Action AoAnoitecer, AoAmanhecer;

        public void Passo(float dt, float t, int circulo, float larguraPainel, float alturaPainel, bool jaPronta)
        {
            Torre(circulo, dt, jaPronta);
            if (!Guerra) Falta -= dt; if (Falta <= 0) { EhNoite = !EhNoite; Falta = EhNoite ? C.A.medidas.noite : C.A.medidas.dia; (EhNoite ? AoAnoitecer : AoAmanhecer)?.Invoke(); }
            float alvo = EhNoite ? 1 : Falta < Poente ? 0.6f * (1 - Falta / Poente) : 0; Noite += (alvo - Noite) * Mathf.Min(1, dt * (EhNoite ? 0.9f : Falta < Poente ? 1.2f : 0.5f));
            float n = Noite, ouro = Mathf.SmoothStep(0, 1, n / 0.24f) * Mathf.SmoothStep(1, 0, (n - 0.3f) / 0.22f), rosa = Mathf.SmoothStep(0, 1, (n - 0.24f) / 0.2f) * Mathf.SmoothStep(1, 0, (n - 0.56f) / 0.38f), tarde = Mathf.Max(ouro, rosa), pDia = EhNoite ? 1 : 1 - Mathf.Min(1, Falta / C.A.medidas.dia); Pulso = Mathf.Max(0, Pulso - dt * 3);

            Alto += ((Guerra ? 1 : 0) - Alto) * Mathf.Min(1, dt * 1.6f); if (!Guerra && Alto < 0.001f) Alto = 0; _lua += ((Guerra && Lua ? 1 : 0) - _lua) * Mathf.Min(1, dt * 0.8f); float gn = Alto * n; Shader.SetGlobalFloat("_Luta", Alto);

            // cores do céu: no fim do dia ele fica dourado, depois rosa e violeta, e só então escurece (no amanhecer, ao contrário)
            _ergue += ((Guerra || Lago || Duelo || _foca ? 0 : Mathf.Max(tarde, 0.85f * n)) - _ergue) * Mathf.Min(1, dt * 0.8f); { float q = (1 - 0.6f * Cinza) * (1 - 0.8f * Temporal); Shader.SetGlobalVector("_Tarde", new Vector4(ouro * q, rosa * q, 0, 0)); }
            Color Cai(Color c, Color o, Color r, float k) { float q = (1 - 0.6f * Cinza) * k; return Color.Lerp(Color.Lerp(c, o, ouro * q), r, rosa * q); }
            Color ceu = Color.Lerp(Color.Lerp(Color.Lerp(Cai(Color.Lerp(CeuDia, CeuNoite, n), CeuOuro, CeuRosa, 0.7f), RoxoCeu, 0.45f * n * Roxo), GCeu, 0.5f * gn), LuaCeu, 0.45f * _lua); { ceu = Color.Lerp(ceu, Nublado, Cinza * (1 - n) * 0.45f); float es = 1 - 0.35f * Temporal; ceu = Color.Lerp(new Color(ceu.r * es, ceu.g * es, ceu.b * es), CeuRaio, 0.3f * Clarao); }
            Color alto = Color.Lerp(Color.Lerp(ceu, Fundo, 0.55f * (1 - n) * (1 - 0.7f * Cinza)), FundoN, 0.5f * n), baixo = Color.Lerp(Color.Lerp(ceu, Claro, 0.22f * (1 - n) * (1 - 0.6f * Cinza)), Morno, tarde * 0.35f);
            float sa = Mathf.Lerp(0.25f, 2.9f, pDia); var pSol = new Vector3(Mathf.Cos(sa) * 330, Mathf.Sin(sa) * 400 * (1 - n) + 60, -330); var pLua = new Vector3(-260, 330 * n + 40, -330);
            Vector3 ds = pSol.normalized, dl = pLua.normalized; Shader.SetGlobalColor("_CeuAlto", alto); Shader.SetGlobalColor("_CeuBaixo", baixo); Shader.SetGlobalColor("_CeuBrilho", Color.Lerp(Sol, Morno, tarde));
            Shader.SetGlobalVector("_DirSol", new Vector4(ds.x, ds.y, ds.z, (1 - n) * (1 - 0.7f * Cinza))); Shader.SetGlobalVector("_DirLua", new Vector4(dl.x, dl.y, dl.z, n)); Shader.SetGlobalFloat("_Giro", Yaw);

            // luz
            var pl = n > 0.5f ? pLua * 0.4f : new Vector3(Mathf.Cos(sa) * 30, 34 + Mathf.Sin(sa) * 16, 22); var d = (pl - new Vector3(0, TH / 2, 0)).normalized;
            Shader.SetGlobalVector("_SolDir", new Vector4(d.x, d.y, -d.z, 0)); var cs = Color.Lerp(Color.Lerp(Cai(Color.Lerp(SolDia, SolNoite, Mathf.SmoothStep(0, 1, (n - 0.4f) / 0.3f)), SolOuro, SolRosa, 0.75f), LuaLuz, 0.6f * _lua), GSol, 0.15f * gn); Shader.SetGlobalVector("_SolCor", cs * ((Mathf.Lerp(1.2f, 0.45f, n) + Alto * (0.5f * (1 - n) + 0.06f * n)) * (1 - 0.35f * Cinza) * (1 - 0.3f * Temporal) + 0.4f * Clarao));
            float hemi = Mathf.Lerp(0.5f, 0.42f, n) + Alto * (0.45f * (1 - n) + 0.08f * n) + 0.7f * Clarao; Shader.SetGlobalVector("_CeuCor", Color.Lerp(Color.Lerp(Color.Lerp(Cai(Color.Lerp(HemiDia, HemiNoite, n), HemiOuro, HemiRosa, 0.7f), RoxoLuz, 0.45f * n * Roxo), LuaLuz, 0.5f * _lua), GHemi, 0.1f * gn) * hemi); Shader.SetGlobalVector("_ChaoCor", Color.Lerp(Color.Lerp(ChaoDia, ChaoNoite, n), GChao, 0.25f * gn) * hemi);
            Shader.SetGlobalColor("_NevoaCor", ceu); Cam.backgroundColor = ceu;

            // cristal
            Cristal.localPosition = new Vector3(0, TH + C.A.medidas.CRY_Y + 1.1f + Mathf.Sin(t * 1.4f) * 0.25f, 0); _nucleo.localRotation = Eixo.XYZ(0, t * 0.6f, 0); _nucleo.localScale = new Vector3(1 + Pulso * 0.25f, 1.7f + Pulso * 0.4f, 1 + Pulso * 0.25f);
            _halo.localScale = Vector3.one * (6 + Pulso * 3 + Mathf.Sin(t * 2) * 0.4f); var pc = Cristal.position; Shader.SetGlobalVector("_LuzPos", new Vector4(pc.x, pc.y, pc.z, 30)); Shader.SetGlobalVector("_LuzCor", Color.Lerp(LuzCristal, GCristal, Alto) * (1.6f + n * 1.6f + Pulso * 3));
            Emi("cristal", ECristal, 0.95f + Mathf.Sin(t * 2.3f) * 0.25f + Pulso * 0.35f); Emi("runa", ERuna, 0.55f + 0.35f * Mathf.Sin(t * 1.4f) + n * 0.4f); Emi("janela", EJanela, Mathf.Lerp(0.25f, 1.6f, n) + Mathf.Sin(t * 2) * 0.05f); Emi("sala", ESala, Mathf.Lerp(0.1f, 0.5f, n)); Emi("casa", ECasa, Mathf.Lerp(0.12f, 0.6f, n));

            // vento: uma rajada de 7 segundos a cada 11 a 23
            _rajT -= dt; if (_rajT <= 0 && !Guerra) { _rajT = 11 + Random.value * 12; _rajK = 0; } _rajK += dt; float sopra = _rajK < 7 ? Mathf.Min(1, Mathf.Sin(_rajK / 7 * Mathf.PI) * 1.6f) : 0; _raj += (sopra - _raj) * Mathf.Min(1, dt * 2); Shader.SetGlobalVector("_Vento", new Vector4(t % 5000, _raj, Mathf.Min(1.5f, Pulso), 0));

            // câmera: sempre em volta do mago; larguraPainel e alturaPainel são a parte da tela coberta (0 a 1)
            float asp = Mathf.Max(0.2f, Cam.pixelWidth * (1 - larguraPainel) / Mathf.Max(1f, Cam.pixelHeight * (1 - alturaPainel))), h = TH + 7, dist = Mathf.Max(40, h * 1.8f + 18) + Muro * 0.42f; if (asp < 1) dist /= Mathf.Max(0.55f, asp);
            _zoom += (ZoomAlvo - _zoom) * Mathf.Min(1, dt * 6); if (jaPronta) _zoom = ZoomAlvo; ParadoHa = Arrastando ? 0 : ParadoHa + dt; if (ParadoHa > 6 && !Guerra && !Lago && !Duelo && !_foca) Yaw += dt * 0.02f;
            _dl += ((Duelo && !Guerra ? DueloLonge : 1) - _dl) * Mathf.Min(1, dt * 1.5f); _ds += ((Duelo && !Guerra ? DueloSobe : 0) - _ds) * Mathf.Min(1, dt * 1.5f); Base = dist * _zoom; float dia0 = Pitch * (1 - 0.6f * _ergue * Mathf.Clamp01((0.6f - Pitch) / 0.2f)), pit = _ds > 0.001f ? Mathf.Max(Pitch, Mathf.Min(DueloTeto, Pitch + _ds)) : dia0;
            float recuo = dist * Mathf.Max(0, _zoom * _dl - 0.62f), meio = TH + 0.4f * _ts + 1.6f; Meio = meio; dist *= _zoom * _dl; float cp = Mathf.Cos(pit), sp = Mathf.Sin(pit); var olha = new Vector3(0, meio, 0);
            var olho = olha + Eixo.P(Mathf.Sin(Yaw) * dist * cp, dist * sp, Mathf.Cos(Yaw) * dist * cp); float longe = 0;
            // batalha: a câmera sobe e olha a torre de cima, mostrando o campo todo até a mata
            if (Alto > 0) { float td = (Mata - 6) / Mathf.Tan(Cam.fieldOfView * 0.5f * Mathf.Deg2Rad) * 1.02f / Mathf.Clamp(Mathf.Min(1 - alturaPainel, Cam.pixelWidth * (1 - larguraPainel) / Mathf.Max(1f, Cam.pixelHeight)), 0.4f, 1), k = Escuro; td *= Mathf.Clamp(_zoom / 0.62f, 0.7f, 1.15f); olho = Vector3.Lerp(olho, Eixo.P(Mathf.Sin(Yaw) * td * Mathf.Cos(1.5f), td * Mathf.Sin(1.5f), Mathf.Cos(Yaw) * td * Mathf.Cos(1.5f)), k); olha = Vector3.Lerp(olha, Vector3.zero, k); longe = td * k; recuo *= 1 - Alto; }
            // pesca: olha o lago de fora para dentro, com a torre ao fundo
            _lago += ((Lago ? 1 : 0) - _lago) * Mathf.Min(1, dt * 3); if (!Lago && _lago < 0.002f) _lago = 0; if (_lago > 0) { var l = LugarDoLago; float dl2 = 8.2f / (Mathf.Tan(Cam.fieldOfView * 0.5f * Mathf.Deg2Rad) * Mathf.Min(1, asp)), k = _lago * _lago * (3 - 2 * _lago); olho = Vector3.Lerp(olho, l + l.normalized * (dl2 * Mathf.Cos(1.05f)) + Vector3.up * (dl2 * Mathf.Sin(1.05f)), k); olha = Vector3.Lerp(olha, l + Vector3.up * 0.6f, k); }
            PertoDoLugar += ((_foca && !Guerra ? 1 : 0) - PertoDoLugar) * Mathf.Min(1, dt * 2.6f); if (!_foca && PertoDoLugar < 0.002f) PertoDoLugar = 0;
            if (PertoDoLugar > 0)
            {
                // gira em volta do lugar sem parar, sobe, desce e chega perto ou longe, como na torre
                _pertoZ += (_pertoAlvo - _pertoZ) * Mathf.Min(1, dt * 6); float tg = Mathf.Tan(Cam.fieldOfView * 0.5f * Mathf.Deg2Rad), dy = Preso ? 0 : Yaw - _yaw0, sobe = Preso ? 0 : Pitch - _pit0;
                if (_foca && _fCasa != 0) { float dd = _fm / tg * Mathf.Max(1, 1.4f / asp) * _pertoZ, el = Mathf.Clamp(_fe + sobe, 0.1f, 1.35f), th = _fCasa * 0.95f + dy, zc = -4.6f * Casa * (0.5f + 0.5f * Mathf.Cos(Eixo.Volta(dy))); _fOlho = NoLugar(Mathf.Sin(th) * dd * Mathf.Cos(el), _fy + dd * Mathf.Sin(el), zc - Mathf.Cos(th) * dd * Mathf.Cos(el)); _fOlha = NoLugar(0, _fy, zc); }
                else if (_foca) { float dd = Mathf.Max(Mathf.Max(70, _alto ? 54 / tg : 0), Mathf.Min(_alto ? 225 : 150, _fm / (tg * asp))) * _pertoZ, el = Mathf.Clamp(_fe + sobe, _alto ? 0.1f : 0.2f, 1.35f); _fOlho = NoLugar(-Mathf.Sin(dy) * dd * Mathf.Cos(el), 7.5f + dd * Mathf.Sin(el), -Mathf.Cos(dy) * dd * Mathf.Cos(el) + 1); _fOlha = NoLugar(0, _fy, 1); }
                float k = PertoDoLugar * PertoDoLugar * (3 - 2 * PertoDoLugar); olho = Vector3.Lerp(olho, _fOlho, k); olha = Vector3.Lerp(olha, _fOlha, k);
            }
            // o gigante: gira até ele ficar atrás da torre, recua e sobe
            bool vg = OlhaGigante && !Guerra && !Lago && !_foca && !Duelo && !Arrastando; if (vg) { Yaw += Eixo.Volta(LadoDoGigante + Mathf.PI + (asp < 1 ? 0 : 0.05f) - Yaw) * Mathf.Min(1, dt * 2.5f); ParadoHa = 0; }
            _gk += ((vg ? 1 : 0) - _gk) * Mathf.Min(1, dt * 2.2f); if (!vg && _gk < 0.002f) _gk = 0; float gg = _gk * _gk * (3 - 2 * _gk); if (gg > 0) { float f = 1 + (asp < 1 ? 1.5f : 0.3f) * gg; olho.x *= f; olho.z *= f; olho.y += 14 * gg; float dh = new Vector2(olho.x, olho.z).magnitude, mira = (Mathf.Atan2(AltoDoGigante + (asp < 1 ? 0.45f * LongeDoGigante : 0) - olho.y, dh + LongeDoGigante) * 0.8f + Mathf.Atan2(TH - 4 - olho.y, dh) * 1.2f) * 0.5f; olha.x *= 1 - gg; olha.z *= 1 - gg; olha.y += (olho.y + Mathf.Tan(mira) * dh - olha.y) * gg; } Cam.nearClipPlane = 0.5f + 40 * _gk * _gk;
            _treme = Mathf.Max(0, _treme - dt * 2.2f); if (_treme > 0) olho += new Vector3((Random.value - 0.5f) * _treme * 0.35f, (Random.value - 0.5f) * _treme * 0.35f, 0);
            float ve = _ergue * (1 - gg) * (1 - PertoDoLugar) * (1 - _lago) * (1 - Alto) * Mathf.Clamp01((0.6f - Pitch) / 0.2f); olha.y += ve * 0.13f * dist; Cam.transform.position = olho; Cam.transform.LookAt(olha); Shader.SetGlobalVector("_Nevoa", new Vector4(430 + recuo + longe, 1700 + recuo * 1.3f + longe, n, 0));
            Cam.ResetProjectionMatrix(); var p = Cam.projectionMatrix; p.m02 += larguraPainel; p.m12 -= alturaPainel; Cam.projectionMatrix = p;
        }
        readonly Dictionary<string, List<Material>> _papel = new Dictionary<string, List<Material>>();
        void Emi(string papel, Color c, float k) { if (!_papel.TryGetValue(papel, out var l)) _papel[papel] = l = C.MateriaisDoPapel(papel); foreach (var m in l) m.SetColor("_Emi", c * k); }
        /// <summary>O zoom que os dedos ou a roda do mouse estão mudando: o da torre ou o do lugar visto de perto.</summary>
        public float ZoomDeAgora { get { return _foca ? _pertoAlvo : ZoomAlvo; } }
        public void Gira(float dx, float dy) { if (Lago) return; Yaw -= dx * 0.006f; Pitch = _foca ? Mathf.Clamp(Pitch + dy * 0.004f, _pit0 - _fe + 0.1f, _pit0 - _fe + 1.35f) : Mathf.Clamp(Pitch + dy * 0.004f, 0.04f, 0.95f); ParadoHa = 0; }
        public void Zoom(float z) { if (Lago) return; if (_foca) { if (!Preso) _pertoAlvo = Mathf.Clamp(z, 0.4f, 2.2f); return; } ZoomAlvo = Mathf.Clamp(z, 0.45f, 1.45f); ParadoHa = 0; }
    }
}
