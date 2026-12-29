using System;
using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Duelo Arcano: o mago rival sai da mata, para do lado de fora da muralha e os dois raios se chocam. Cada toque empurra o choque até ele.</summary>
    public class DueloNaTorre
    {
        const float Mata = 82; float _s = 2.6f, _sq = 2.6f; static readonly Color Ouro = new Color(1, 0.83f, 0.42f), Vermelho = new Color(1, 0.35f, 0.29f), Po = new Color(0.85f, 0.82f, 0.91f);
        readonly Mundo _m; readonly Efeitos _ef; readonly Economia _e; readonly Mago _mago; readonly Transform _t, _cabeca, _capa, _braco, _gema, _chama; readonly RaioDoDuelo _raio;
        string _st = ""; float _tempo, _pos = 0.5f, _k, _toque, _erg, _gy; bool _venceu, _puf; Vector3 _de, _para, _b0, _c0, _a0, _f0; double _prox = 60;
        public Action AoAtacar, AoPerder; public Action<double, Vector3> AoVencer; public bool Forca;
        public string Estado { get { return _st; } } public float Falta { get { return _tempo; } } public float Choque { get { return _pos; } } public bool Lutando { get { return _st == "luta"; } } public bool NaTela { get { return _st == "pronto" || _st == "luta"; } }
        public DueloNaTorre(Cena c, Transform raiz, Mundo m, Efeitos ef, Economia e, Mago mago)
        {
            _m = m; _ef = ef; _e = e; _mago = mago; var mapa = new Dictionary<int, Transform>(); _t = c.Monta(c.Raiz["rival"], raiz, mapa); foreach (var x in mapa.Values) switch (x.name) { case "cabeca": _cabeca = x; break; case "capa": _capa = x; break; case "braco": _braco = x; break; case "gema": _gema = x; break; case "chama": _chama = x; break; }
            _b0 = _braco.localPosition; _t.gameObject.SetActive(false); _raio = new RaioDoDuelo(c, raiz, m.Cam);
        }
        // na tela, o rival fica do tamanho do mago da torre: quanto mais longe da câmera, maior
        static float Tamanho(float zRival, float zMago) { return Mago.Tam * Mathf.Clamp(zRival / Mathf.Max(1, zMago), 1, 2.4f); }
        /// <summary>Onde o rival para: bem depois do escudo, que passa 6 metros da muralha, e antes das árvores.</summary>
        float Longe { get { return Mathf.Clamp(_m.Muro + 15, _m.Muro + 9, Mathf.Max(_m.Muro + 9, Mata - 4)); } }
        /// <summary>Procura, do lado de fora da muralha, um lugar que apareça inteiro na tela; se não couber, afasta e sobe a câmera só durante o duelo.</summary>
        bool Lugar(float larg, float alto, float escala, out Vector3 pe)
        {
            float W = Screen.width / escala, H = Screen.height / escala, x1 = W * (1 - larg), y1 = H * (1 - alto), r = Longe, lado = UnityEngine.Random.value < 0.5f ? -1 : 1, tan = Mathf.Tan(_m.Cam.fieldOfView * 0.5f * Mathf.Deg2Rad), asp = W / H; pe = Vector3.zero;
            float[] cz = { 1, 1.2f, 1.2f, 1.4f, 1.4f, 1.6f, 1.6f, 1.6f, 2, 2, 1.8f, 2, 2.4f, 2.4f, 2.4f, 2.8f, 2.8f, 3.2f, 3.2f, 3.8f, 3.8f, 4.4f }, cp = { 0, 0, 0.2f, 0.2f, 0.35f, 0.1f, 0.35f, 0.5f, 0.1f, 0.25f, 0.5f, 0.5f, 0.1f, 0.3f, 0.5f, 0.3f, 0.55f, 0.4f, 0.65f, 0.45f, 0.75f, 0.7f }, off = { 2.35f, 2.1f, 2.5f, 1.85f, 2.65f, 2.75f, 2.85f, 2.95f };
            foreach (float vao in new[] { 0.24f, 0.14f }) for (int i = 0; i < cz.Length; i++)
                {
                    float p = Mathf.Min(Mundo.DueloTeto, _m.Pitch + cp[i]), d = _m.Base * cz[i]; var olho = new Vector3(Mathf.Sin(_m.Yaw) * Mathf.Cos(p), Mathf.Sin(p), Mathf.Cos(_m.Yaw) * Mathf.Cos(p)) * d + new Vector3(0, _m.Meio, 0);
                    Vector3 f = (new Vector3(0, _m.Meio, 0) - olho).normalized, dir = new Vector3(Mathf.Cos(_m.Yaw), 0, -Mathf.Sin(_m.Yaw)), cima = Vector3.Cross(dir, f);
                    Vector3 Tela(Vector3 q) { var v = q - olho; float z = Vector3.Dot(v, f); return new Vector3((Vector3.Dot(v, dir) / (z * tan * asp) + 1 - larg) / 2 * W, (1 - Vector3.Dot(v, cima) / (z * tan) - alto) / 2 * H, z); }
                    float tx = Tela(new Vector3(0, _m.TH, 0)).x;
                    foreach (float o in off) for (int k = 0; k < 2; k++)
                        {
                            float a = _m.Yaw + (k == 0 ? lado : -lado) * o; var c = new Vector3(Mathf.Sin(a) * r, 0, Mathf.Cos(a) * r); float s = _sq = Tamanho(Tela(c + Vector3.up * 3).z, Tela(new Vector3(0, _m.TH + 2, 0)).z); Vector3 q = Tela(c + Vector3.up * 1.15f * s), topo = Tela(c + Vector3.up * 3.15f * s);
                            if (q.z < 1 || q.x < 60 || q.x > x1 - 60 || topo.y < (larg > 0 ? H * 0.2f : 125) || q.y > y1 - 110 || (larg > 0 && q.x < 480 && q.y > H - 150) || Mathf.Abs(q.x - tx) < Mathf.Min(100, W * vao)) continue;
                            var l = dir * 0.8f * s; if (Tapa(olho, c + Vector3.up * 0.7f * s) || Tapa(olho, c + Vector3.up * 2.7f * s) || Tapa(olho, c + l + Vector3.up * 1.4f * s) || Tapa(olho, c - l + Vector3.up * 1.4f * s)) continue;
                            pe = c; _m.DueloLonge = cz[i]; _m.DueloSobe = cp[i]; return true;
                        }
                }
            return false;
        }
        // a torre, a muralha ou um torreão está entre os dois pontos? (eixos do original)
        bool Tapa(Vector3 a, Vector3 b)
        {
            float R = _m.Muro, meia = 3.5f / R, volta = Mathf.PI * 2 - 2 * meia; int n = Mathf.Max(4, Mathf.RoundToInt(volta * R / 34));
            for (int i = 1; i < 90; i++)
            {
                var p = Vector3.Lerp(a, b, i / 90f); float r = Mathf.Sqrt(p.x * p.x + p.z * p.z); if (r < 6 && p.y < _m.TH + 1.5f) return true; if (Mathf.Abs(r - R + 0.8f) < 1 && p.y < 5.4f) return true; if (p.y > 14 || Mathf.Abs(r - R + 0.8f) > 3.6f) continue;
                float an = Mathf.Atan2(p.x, p.z); for (int t = 0; t <= n; t++) { float at = t == 0 ? meia + 2.6f / R : t == n ? -meia - 2.6f / R : meia + t / (float)n * volta; if (Mathf.Abs(Eixo.Volta(an - at)) * R < 3.6f) return true; }
            }
            return false;
        }
        void Comeca(float larg, float alto, float escala)
        {
            if (!Lugar(larg, alto, escala, out var p)) { float a = _m.Yaw + 2.5f * (UnityEngine.Random.value < 0.5f ? -1 : 1), r = Longe; p = new Vector3(Mathf.Sin(a) * r, 0, Mathf.Cos(a) * r); _m.DueloLonge = larg > 0 ? 1.8f : 3.8f; _m.DueloSobe = 0.5f; _sq = 2.4f; }
            _s = _sq; _para = p; _de = p.normalized * (Mata + 1); _t.gameObject.SetActive(true); _st = "anda"; _tempo = 0; _pos = 0.5f; _k = 0; _toque = 0; _puf = false;
        }
        void Fim(bool venceu)
        {
            _st = "fim"; _tempo = 1.6f; _venceu = venceu; _prox = _e.ProximoDuelo(UnityEngine.Random.value);
            if (venceu) { double v = _e.VenceDuelo(); _ef.Estoura(_t.position + Vector3.up * 2, 50, Ouro); AoVencer?.Invoke(v, _c0); } else { _e.PerdeDuelo(); _ef.Estoura(_mago.PontaDoCajado, 20, Vermelho); AoPerder?.Invoke(); }
        }
        /// <summary>Um toque do jogador empurra o choque.</summary>
        public void Toca() { if (_st != "luta") return; _toque = 1; _pos = Mathf.Min(1, _pos + (float)_e.EmpurraoDoDuelo); if (_pos >= 1) Fim(true); }
        /// <param name="ocupado">há uma tela por cima, um treino, ou a noite chega antes do fim</param>
        public void Passo(float dt, float t, bool guerra, bool ocupado, float larg, float alto, float escala)
        {
            if (guerra && _st != "" && _st != "fim") { _st = "fim"; _tempo = 0.01f; _venceu = false; _prox = _e.ProximoDuelo(UnityEngine.Random.value); }
            _m.Duelo = _st != ""; if (_st == "") { _raio.Some(); if (guerra || (_e.E.toques < 300 && !Forca)) return; if (!_m.EhNoite && _prox > 0) _prox -= dt; if (Forca || (_prox <= 0 && !ocupado)) { Forca = false; Comeca(larg, alto, escala); } return; }
            bool luta = NaTela || (_st == "fim" && !_venceu); float h = Mathf.Min(dt, 0.05f), passo = Mathf.Sin(t * 7.5f); bool anda = _st == "anda"; _erg += ((luta ? 1 : 0) - _erg) * Mathf.Min(1, h * 6); float e = _erg;
            _braco.localRotation = Eixo.XYZ((1 - e) * (anda ? 0.16f * passo : 0) + e * (0.34f + 0.03f * Mathf.Sin(t * 24)) - 0.3f * _toque, 0, 0); _braco.localPosition = _b0 + Vector3.up * (0.12f * e); _cabeca.localRotation = Eixo.XYZ(0.1f * e - 0.32f * _toque - 0.2f * Mathf.Max(0, _pos - 0.5f) * e, 0, 0.05f * Mathf.Sin(t * (anda ? 7.5f : 2.4f)));
            _capa.localRotation = Eixo.XYZ(0.1f + 0.05f * Mathf.Sin(t * 2.6f) + e * (0.2f + 0.07f * Mathf.Sin(t * 11)) + (anda ? 0.12f + 0.05f * passo : 0), 0, 0); _gema.localRotation = Eixo.XYZ(0, t * (1 + 3 * e), 0); _gema.localScale = Vector3.one * (1 + 0.12f * e * Mathf.Sin(t * 20));
            _chama.localScale = new Vector3(1 + 0.14f * Mathf.Sin(t * 17), (1.15f + 0.35f * e) * (1 + 0.18f * Mathf.Sin(t * 13)), 1 + 0.14f * Mathf.Cos(t * 15)); _chama.localRotation = Eixo.XYZ(0, t * 3, 0);
            float frente = Mathf.Atan2(-_para.x, -_para.z);
            if (anda)
            {
                _tempo += dt; float u = Mathf.Min(1, _tempo / 5), q = u < 0.85f ? u / 0.85f * 0.92f : 0.92f + (u - 0.85f) / 0.15f * 0.08f, s = Mathf.Sin(_tempo * 7.5f); var p = Vector3.Lerp(_de, _para, q); Poe(p.x, Mathf.Abs(s) * 0.16f, p.z, 0.06f, frente, s * 0.07f, Vector3.one);
                _raio.Some(); if (u >= 1) { _st = "pronto"; _tempo = 1.2f; AoAtacar?.Invoke(); } return;
            }
            _tempo -= dt; _toque = Mathf.Max(0, _toque - dt * 6); float y = 0, rx = 0, ry = 0, rz = 0; var esc = Vector3.one;
            if (_st == "pronto") { if (_tempo <= 0) { _st = "luta"; _tempo = 25; } }
            else if (_st == "luta") { _pos = Mathf.Max(0, _pos - (float)_e.ForcaDoRival * dt); if (_pos <= 0) Fim(false); else if (_tempo <= 0) Fim(_pos > 0.5f); rx = -0.45f * Mathf.Max(0, _pos - 0.35f) - 0.12f * _toque; rz = 0.05f * Mathf.Sin(t * 30) * _toque; esc = new Vector3(1 + 0.06f * _toque, 1 - 0.06f * _toque + 0.03f * Mathf.Sin(t * 6), 1 + 0.06f * _toque); }
            else
            {
                float u = 1 - Mathf.Max(0, _tempo) / 1.6f; if (_venceu) { ry = u * u * 25; y = u * u * 6; esc *= Mathf.Max(0.01f, 1 - u * u); if (u > 0.92f && !_puf) { _puf = true; _ef.Estoura(_t.position + Vector3.up, 30, Po); } }
                else { y = Mathf.Abs(Mathf.Sin(u * Mathf.PI * 3)) * 0.8f * (1 - u) - Mathf.Max(0, u - 0.6f) * 6; esc *= u > 0.6f ? Mathf.Max(0.01f, 1 - (u - 0.6f) * 2.5f) : 1; }
                if (_tempo <= 0) { _st = ""; _t.gameObject.SetActive(false); _raio.Some(); _m.Duelo = false; return; }
            }
            Poe(_para.x, y, _para.z, rx, frente + ry, rz, esc);
            _k = Mathf.Clamp01(_k + (_st == "luta" ? 3 : -1.6f) * dt); float carga = _st == "pronto" ? 1 - Mathf.Max(0, _tempo) / 1.2f : _k; if (carga <= 0.01f) { _raio.Some(); return; }
            if (_st != "fim") { _a0 = _mago.PontaDoCajado; _f0 = _gema.position; } _c0 = Vector3.Lerp(_a0, _f0, _pos); _raio.Desenha(_a0, _f0, _c0, carga, _k, _toque, t, _st == "fim", _e.E.caminho, escala);
            if (_st == "luta" && UnityEngine.Random.value < dt * 10) _ef.Estoura(_c0, 3, UnityEngine.Random.value < 0.5f ? RaioDoDuelo.CorDoMago(_e.E.caminho) : RaioDoDuelo.CorDoRival);
        }
        void Poe(float x, float y, float z, float rx, float ry, float rz, Vector3 esc) { _t.localPosition = Eixo.P(x, y, z); _t.localRotation = Eixo.XYZ(0, ry, 0) * Eixo.XYZ(rx, 0, 0) * Eixo.XYZ(0, 0, rz); _t.localScale = esc * _s; _m.Sombra(x, 0.17f, -z, 1.1f * _s * 1.15f * Mathf.Clamp01(esc.x)); }
        /// <summary>Para onde o mago aponta o cajado.</summary>
        public float Mira { get { return Mathf.Atan2(_para.x, _para.z); } }
    }

    /// <summary>Os dois raios em desenho animado: relâmpago em zigue-zague, bola de energia em cada cajado e a explosão no meio, tudo desenhado em pontos da tela, num desenho só.</summary>
    public class RaioDoDuelo
    {
        const int Max = 9000; readonly Vector3[] _v = new Vector3[Max]; readonly Color32[] _c = new Color32[Max]; readonly Mesh _malha; readonly GameObject _g; readonly Camera _cam; int _n; float _w, _h, _m00, _m02, _m11, _m12; readonly float[] _x = new float[64], _y = new float[64], _l = new float[64], _nx = new float[64], _ny = new float[64];
        static Color32 C(int h) { return new Color32((byte)(h >> 16), (byte)(h >> 8 & 255), (byte)(h & 255), 255); }
        static readonly Color32[] Nenhum = { C(0x0b5be0), C(0x22b4ff), C(0xdcf8ff) }, Luz = { C(0xe87a00), C(0xffc61f), C(0xfffbd6) }, Trevas = { C(0x5b16cc), C(0xa64dff), C(0xf3e2ff) }, Rival = { C(0xb0061f), C(0xff3a2c), C(0xffe6cf) }; static readonly Color32 Tinta = C(0x0a0912), Branco = C(0xffffff), Creme = C(0xfff0a8);
        static Color32[] Tons(string caminho) { return caminho == "luz" ? Luz : caminho == "trevas" ? Trevas : Nenhum; } public static Color CorDoMago(string caminho) { return Tons(caminho)[1]; } public static Color ClaroDoMago(string caminho) { return Tons(caminho)[2]; } public static Color CorDoRival { get { return Rival[1]; } }
        public RaioDoDuelo(Cena c, Transform raiz, Camera cam)
        {
            _cam = cam; var ix = new int[Max]; for (int i = 0; i < Max; i++) ix[i] = i; _malha = new Mesh { name = "raios do duelo" }; _malha.MarkDynamic(); _malha.vertices = _v; _malha.colors32 = _c; _malha.triangles = ix; _malha.bounds = new Bounds(Vector3.zero, Vector3.one * 1000);
            _g = new GameObject("raios do duelo"); _g.transform.SetParent(raiz, false); _g.AddComponent<MeshFilter>().sharedMesh = _malha; var r = _g.AddComponent<MeshRenderer>(); var m = c.Simples("Chapado"); m.SetFloat("_Lados", 0); m.SetFloat("_ZW", 0); m.renderQueue = 3900; r.sharedMaterial = m; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = false; _g.SetActive(false);
        }
        public void Some() { if (_g.activeSelf) _g.SetActive(false); }
        static float Hash(float a, float b) { double x = Math.Sin(a * 127.1 + b * 311.7) * 43758.5453; return (float)(x - Math.Floor(x)); }
        // a malha fica a 1 metro da câmera, então nada do cenário passa na frente dos raios
        Vector3 L(float x, float y) { return new Vector3((x / _w * 2 - 1 + _m02) / _m00, (1 - y / _h * 2 + _m12) / _m11, 1); }
        void Tri(float ax, float ay, float bx, float by, float cx, float cy, Color32 c) { if (_n + 3 > Max) return; _v[_n] = L(ax, ay); _v[_n + 1] = L(bx, by); _v[_n + 2] = L(cx, cy); _c[_n] = _c[_n + 1] = _c[_n + 2] = c; _n += 3; }
        void Fita(int n, float k, float mais, Color32 c)
        {
            for (int i = 0; i < n; i++)
            {
                int a = Mathf.Max(0, i - 1), b = Mathf.Min(n - 1, i + 1); float ux = _x[i] - _x[a], uy = _y[i] - _y[a], vx = _x[b] - _x[i], vy = _y[b] - _y[i], lu = Mathf.Sqrt(ux * ux + uy * uy), lv = Mathf.Sqrt(vx * vx + vy * vy); if (lu > 0) { ux /= lu; uy /= lu; } if (lv > 0) { vx /= lv; vy /= lv; } if (lu <= 0) { ux = vx; uy = vy; } if (lv <= 0) { vx = ux; vy = uy; }
                float mx = -(uy + vy), my = ux + vx, l = Mathf.Sqrt(mx * mx + my * my); if (l <= 0) l = 1; mx /= l; my /= l; float h = (_l[i] * k + mais) * Mathf.Min(1.7f, 1 / Mathf.Max(0.3f, mx * -uy + my * ux)); _nx[i] = mx * h; _ny[i] = my * h;
            }
            for (int i = 0; i < n - 1; i++) { int j = i + 1; Tri(_x[i] - _nx[i], _y[i] - _ny[i], _x[i] + _nx[i], _y[i] + _ny[i], _x[j] - _nx[j], _y[j] - _ny[j], c); Tri(_x[i] + _nx[i], _y[i] + _ny[i], _x[j] + _nx[j], _y[j] + _ny[j], _x[j] - _nx[j], _y[j] - _ny[j], c); }
        }
        void Estrela(float x, float y, float R, float r, int pontas, float giro, int tique, Color32 c, Color32 d, float dx, float dy)
        {
            int N = pontas * 2; float px = 0, py = 0; for (int i = 0; i <= N; i++) { int k = i % N; float a = giro + k / (float)N * Mathf.PI * 2, q = k % 2 == 1 ? r : R * (0.74f + 0.4f * Hash(k, tique)), qx = Mathf.Cos(a) * q, qy = Mathf.Sin(a) * q; if (i > 0) Tri(x, y, x + px, y + py, x + qx, y + qy, (px + qx) * dx + (py + qy) * dy > 0 ? d : c); px = qx; py = qy; }
        }
        void Estrela(float x, float y, float R, float r, int pontas, float giro, int tique, Color32 c) { Estrela(x, y, R, r, pontas, giro, tique, c, c, 0, 0); }
        void Disco(float x, float y, float r, Color32 c) { for (int i = 0; i < 20; i++) { float a = i / 20f * 6.2832f, b = (i + 1) / 20f * 6.2832f; Tri(x, y, x + Mathf.Cos(a) * r, y + Mathf.Sin(a) * r, x + Mathf.Cos(b) * r, y + Mathf.Sin(b) * r, c); } }
        void Anel(float x, float y, float r, float g, Color32 c) { float q = Mathf.Max(0, r - g), R = r + g; for (int i = 0; i < 32; i++) { float a = i / 32f * 6.2832f, b = (i + 1) / 32f * 6.2832f, ca = Mathf.Cos(a), sa = Mathf.Sin(a), cb = Mathf.Cos(b), sb = Mathf.Sin(b); Tri(x + ca * q, y + sa * q, x + ca * R, y + sa * R, x + cb * q, y + sb * q, c); Tri(x + ca * R, y + sa * R, x + cb * R, y + sb * R, x + cb * q, y + sb * q, c); } }
        void Lasca(float x, float y, float ux, float uy, float l, float w, Color32 c) { Tri(x + ux * l, y + uy * l, x - uy * w, y + ux * w, x + uy * w, y - ux * w, c); Tri(x - ux * l * 0.6f, y - uy * l * 0.6f, x - uy * w, y + ux * w, x + uy * w, y - ux * w, c); }
        // um raio de (ax, ay) até (bx, by): camada 0 = contorno, 1 = tom escuro, 2 = cor, 3 = miolo claro
        void Feixe(float ax, float ay, float bx, float by, float hw, float t, int lado, int camada, Color32[] C, float forca, bool ponta)
        {
            float dx = bx - ax, dy = by - ay, L = Mathf.Sqrt(dx * dx + dy * dy); if (L < 4) return; float ux = dx / L, uy = dy / L, px = -uy, py = ux, passo = Mathf.Max(L / 26, hw * 2.6f), anda = t * 4.5f, f = anda % 1; int id0 = Mathf.FloorToInt(anda), tique = Mathf.FloorToInt(t * 11), n = 0;
            float k0 = camada < 2 ? 1 : camada == 2 ? 0.7f : 0.28f, k1 = camada == 0 ? 2.4f : 0; var cor = camada == 0 ? Tinta : C[camada - 1];
            float Dobra(float s, int id) { float borda = Mathf.Min(1, Mathf.Min(s, L - s) / (passo * 0.9f)); return ((id % 2 != 0 ? 1 : -1) * (0.55f + 0.75f * Hash(id, lado)) + (Hash(id, tique + lado * 9) - 0.5f) * 0.5f) * hw * 1.15f * Mathf.Max(0, borda); }
            float Larg(float s) { float w = s / L - t * 1.7f; w -= Mathf.Floor(w); return hw * (0.72f + 0.38f * s / L) * (1 + 0.42f * Mathf.Max(0, 1 - Mathf.Abs(w - 0.5f) * 7)) * forca * (ponta ? Mathf.Min(1, (L - s) / (hw * 5) + 0.02f) : 1); }
            void Poe(float s, float o, float w) { _x[n] = ax + ux * s + px * o; _y[n] = ay + uy * s + py * o; _l[n++] = w; }
            int Q = Mathf.Min(34, Mathf.FloorToInt(L / passo) + 1);
            for (int i = 0; i <= Q; i++) { float s = (i + f) * passo; int id = i - id0; if (s < passo * 0.6f || s > L - passo * 1.1f || Hash(id, 5 + lado) < 0.42f) continue; float o = Dobra(s, id), sg = o < 0 ? -1 : 1, g = hw * (1.9f + 2.2f * Hash(id, tique / 2)) * forca, w = Larg(s) * 0.62f; n = 0; Poe(s - hw * 0.3f, o * 0.4f, w); Poe(s + g * 0.34f, o + sg * g * 0.52f, w * 0.72f); Poe(s + g * 0.5f, o + sg * g * 0.42f, w * 0.6f); Poe(s + g * 1.15f, o + sg * g * 1.05f, 0.01f); Fita(4, k0, k1, cor); }
            n = 0; Poe(0, 0, Larg(0)); for (int i = 0; i <= Q; i++) { float s = (i + f) * passo; if (s > hw * 0.6f && s < L - hw * 0.6f) Poe(s, Dobra(s, i - id0), Larg(s)); } Poe(L, 0, Larg(L)); Fita(n, k0, k1, cor);
        }
        void Bola(float x, float y, float R, float t, int lado, Color32[] C) { if (R < 1) return; int tq = Mathf.FloorToInt(t * 9) + lado * 50; float g = t * (lado == 1 ? -2.2f : 2.2f); Estrela(x, y, R + 3.4f, R * 0.62f + 2.6f, 9, g, tq, Tinta); Estrela(x, y, R, R * 0.62f, 9, g, tq, C[0]); Estrela(x, y, R * 0.8f, R * 0.54f, 9, g, tq, C[1]); Disco(x, y, R * 0.46f, C[2]); Disco(x, y, R * 0.27f, Branco); }
        void Estouro(float x, float y, float R, float t, float ux, float uy, Color32[] A, Color32[] B, float toque)
        {
            if (R < 2) return; int tq = Mathf.FloorToInt(t * 12); float dir = Mathf.Atan2(uy, ux), g = dir + (Hash(tq, 3) - 0.5f) * 0.35f, o = t * 1.5f % 1, r = R * (0.9f + 1.15f * o), e = (1 - o) * R * 0.13f; Anel(x, y, r, e + 2.2f * (1 - o), Tinta); Anel(x, y, r, e, Creme);
            for (int i = 0; i < 12; i++) { float v = t * (1.4f + 0.8f * Hash(i, 1)) + Hash(i, 2), k = Mathf.Floor(v), p = v - k, a = dir + (i % 2 == 1 ? 1 : -1) * (0.5f + 2.1f * Hash(i, k)), q = R * (0.75f + 1.35f * p + 0.4f * toque), l = R * 0.34f * (1 - p), cx = Mathf.Cos(a), cy = Mathf.Sin(a); if (l < 1.5f) continue; var c = cx * ux + cy * uy > 0 ? B : A; Lasca(x + cx * q, y + cy * q, cx, cy, l + 3.2f, l * 0.34f + 2, Tinta); Lasca(x + cx * q, y + cy * q, cx, cy, l, l * 0.34f, c[1]); }
            Estrela(x, y, R * 1.12f + 4, R * 0.64f + 3, 12, g, tq, Tinta); Estrela(x, y, R * 1.12f, R * 0.64f, 12, g, tq, A[1], B[1], ux, uy); Estrela(x, y, R * 0.76f, R * 0.46f, 12, g + 0.13f, tq + 7, Creme); Estrela(x, y, R * 0.52f, R * 0.32f, 10, g, tq + 3, Branco);
        }
        // ponto na tela; atrás da câmera, corta o raio antes dela
        bool Tela(Vector3 p, Vector3 q, out Vector2 s)
        {
            var t = _cam.transform; var v = t.InverseTransformPoint(p); s = Vector2.zero; if (v.z < 2) { var w = t.InverseTransformPoint(q); if (w.z < 2) return false; v = Vector3.Lerp(v, w, (2 - v.z) / (w.z - v.z)); }
            s = new Vector2((_m00 * v.x / v.z - _m02 + 1) / 2 * _w, (1 - (_m11 * v.y / v.z - _m12)) / 2 * _h); return true;
        }
        /// <summary>a = cajado do mago, b = cajado do rival, c = choque; carga = tamanho das bolas; k = força dos raios: no começo saem dos cajados até o choque, no fim afinam até sumir.</summary>
        public void Desenha(Vector3 a, Vector3 b, Vector3 c, float carga, float k, float toque, float t, bool fim, string caminho, float escala)
        {
            var P = _cam.projectionMatrix; _m00 = P.m00; _m02 = P.m02; _m11 = P.m11; _m12 = P.m12; _w = Screen.width / escala; _h = Screen.height / escala; if (!Tela(a, b, out var A) || !Tela(b, a, out var B)) { Some(); return; } if (!Tela(c, a, out var X)) X = B;
            var d = B - A; float L = Mathf.Max(1, d.magnitude), ux = d.x / L, uy = d.y / L, hw = Mathf.Clamp(3 + L * 0.024f, 5, 13), curto = Mathf.Clamp(L / 230, 0.72f, 1); var M = Tons(caminho); var R = Rival; int antes = _n; _n = 0;
            if (k > 0.01f) { float q = fim ? 1 : k, g = fim ? k : 0.35f + 0.65f * k, f = g * (1 + 0.3f * toque); Vector2 e1 = A + (X - A) * q, f1 = B + (X - B) * q; bool sai = q < 1; for (int n = 0; n < 4; n++) { Feixe(B.x, B.y, f1.x, f1.y, hw, t + 3.7f, 1, n, R, g, sai); Feixe(A.x, A.y, e1.x, e1.y, hw, t, 0, n, M, f, sai); } }
            Bola(B.x, B.y, hw * 1.75f * curto * carga, t, 1, R); Bola(A.x, A.y, hw * 1.75f * curto * carga * (1 + 0.25f * toque), t, 0, M);
            float e = fim ? k : Mathf.Max(0, (k - 0.75f) * 4); if (e > 0) Estouro(X.x, X.y, hw * 2.5f * curto * (fim ? 1.35f : 1) * e * (1 + 0.3f * toque), t, ux, uy, M, R, toque);
            for (int i = _n; i < antes; i++) _v[i] = Vector3.zero; _malha.vertices = _v; _malha.colors32 = _c; _g.transform.SetPositionAndRotation(_cam.transform.position, _cam.transform.rotation); if (!_g.activeSelf) _g.SetActive(true);
        }
    }
}
