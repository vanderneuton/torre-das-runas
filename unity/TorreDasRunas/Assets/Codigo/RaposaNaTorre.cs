using System;
using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>A raposa no terraço, ao lado do mago: anda, brinca, dorme à noite, luta na horda e evolui.</summary>
    public class RaposaNaTorre
    {
        readonly Cena _c; readonly Transform _raiz, _bolhaT, _luzT; readonly Material _bolhaM, _luzM; readonly Mundo _m; readonly Efeitos _ef; readonly Economia _e; static float Sorte { get { return UnityEngine.Random.value; } }
        Transform _t, _corpo, _cabeca, _racha; readonly Transform[] _patas = new Transform[4]; Transform[] _caudas = new Transform[0]; int _mostra = -1; Vector3 _p, _alvo; bool _temAlvo, _temLugar, _estavaFora;
        float _yaw, _espera = 2, _pulo, _feliz, _evolui, _treme, _parte, _fogo = 1, _zz, _minuto, _proxBolha = 90; string _faz = ""; float _fazK, _fazDura = 1, _fazEm = 5; bool _fazSoltou;
        static readonly Vector3[] LugarPata = { new Vector3(0.17f, 0.46f, -0.28f), new Vector3(-0.17f, 0.46f, -0.28f), new Vector3(0.17f, 0.46f, 0.3f), new Vector3(-0.17f, 0.46f, 0.3f) };
        static readonly Color Dourado = new Color(1, 0.91f, 0.63f), Mana = new Color(0.62f, 0.95f, 0.9f), Achados = new Color(1, 0.83f, 0.42f);

        /// <summary>A raposa achou uma bolha de mana.</summary>
        public bool Bolha; public Action AoDormir, AoVoltar, AoEvoluir, AoFogo;
        float Tam { get { return _e.D.raposas[Mathf.Max(0, _mostra)].tamanho * 1.3f; } }
        public bool AVista { get { return _t != null && _t.gameObject.activeSelf; } }
        public Vector3 Meio { get { return _t.position + Vector3.up * 0.65f * Tam; } } public Vector3 Cabeca { get { return _t.position + Vector3.up * 1.2f * Tam; } } public Vector3 LugarBolha { get { return _bolhaT.position; } } public bool TemBolha { get { return _bolhaT.gameObject.activeSelf; } } public float Raio { get { return Mathf.Max(26, 60 * Tam); } }
        public void Pula() { if (_pulo <= 0) _pulo = 0.45f; } public void Festeja() { _feliz = 0.9f; } public void Treme(float k) { _treme = Mathf.Max(_treme, k); }
        public void Tocaram() { if (_mostra == 0) Treme(0.25f); else if (_pulo <= 0 && _feliz <= 0 && Sorte < 0.12f) _pulo = 0.45f; }
        /// <summary>Acordada e à toa, dá para o mago fazer carinho.</summary>
        public bool Livre;
        public void Parte() { Bolha = false; _parte = 1.2f; }
        public void PegouBolha() { Bolha = false; _proxBolha = 120 + Sorte * 120; _ef.Estoura(LugarBolha, 26, Mana); }

        public RaposaNaTorre(Cena c, Transform raiz, Mundo m, Efeitos ef, Economia e)
        {
            _c = c; _raiz = raiz; _m = m; _ef = ef; _e = e; _bolhaT = Luz("bolha de mana", _bolhaM = c.BrilhoNovo(Mana)); _luzT = Luz("luz da raposa", _luzM = c.BrilhoNovo(Dourado)); _estavaFora = _e.EmViagem;
        }
        Transform Luz(string nome, Material m) { var g = new GameObject(nome); g.transform.SetParent(_raiz, false); g.AddComponent<MeshFilter>().sharedMesh = _c.Quadro(); g.AddComponent<MeshRenderer>().sharedMaterial = m; g.SetActive(false); return g.transform; }

        void Monta(int st)
        {
            if (_t != null) UnityEngine.Object.Destroy(_t.gameObject); _mostra = st; _roupa = Roupa; Pinta(st); var mapa = new Dictionary<int, Transform>(); int r = _c.Raiz["raposa_" + st]; _t = _c.Monta(r, _raiz, mapa); _corpo = _cabeca = _racha = null; _caudas = new Transform[0];
            foreach (var par in new List<KeyValuePair<int, Transform>>(mapa)) switch (par.Value.name)
            {
                case "corpo": _corpo = par.Value; break; case "cabeca": _cabeca = par.Value; break; case "racha": _racha = par.Value; break;
                case "pata": for (int i = 0; i < 4; i++) { _patas[i] = i == 0 ? par.Value : _c.Monta(par.Key, _t); _patas[i].localPosition = LugarPata[i]; } break;
                case "cauda": _caudas = new Transform[_e.D.raposas[st].caudas]; for (int i = 0; i < _caudas.Length; i++) { _caudas[i] = i == 0 ? par.Value : _c.Monta(par.Key, _t); _caudas[i].localPosition = new Vector3(0, 0.66f, 0.4f); } break;
            }
            _c.Pelo = null; _c.PeloId = ""; string a = _e.E.veste[2]; if (st > 0 && _c.Raiz.TryGetValue("acess_" + a, out int no)) _c.Monta(no, a == "cachecol" ? _t : _cabeca); if (st > 0 && _c.Raiz.TryGetValue("acess_" + a + "_corpo", out no)) _c.Monta(no, _t); _t.localScale = Vector3.one * Tam;
        }
        string _roupa = ""; string Roupa { get { return _e.E.veste[1] + _e.E.veste[2]; } }
        static Color32 Cor(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        void Pinta(int st) { var p = _e.Veste(1); if (st == 0 || p.cores.Length < 5) return; var l = new Color32[7]; for (int i = 0; i < 5; i++) l[i + 1] = Cor(p.cores[i]); l[6] = Color32.Lerp(l[1], l[2], 0.4f); _c.Pelo = l; _c.PeloId = p.id; }
        void Pata(int i, float x) { _patas[i].localRotation = Eixo.XYZ(x, 0, 0); }
        void Pose(float t, bool anda, bool dorme, float abana)
        {
            for (int i = 0; i < 4; i++) Pata(i, dorme ? (i < 2 ? -1.35f : 1.35f) : anda ? Mathf.Sin(t * 14 + (i == 0 || i == 3 ? 0 : Mathf.PI)) * 0.6f : 0); int n = _caudas.Length; float meio = (n - 1) / 2f;
            for (int i = 0; i < n; i++) { float s = n > 1 ? (i - meio) / meio : 0; _caudas[i].localRotation = dorme ? Eixo.XYZ(0.12f, 1.5f + s * 0.35f + Mathf.Sin(t * 1.3f + i) * 0.05f, 0) : Eixo.XYZ(0.75f + (n > 1 ? 0.25f * (1 - Mathf.Abs(s)) : 0), s * Mathf.Min(1.25f, 0.3f * n) + Mathf.Sin(t * 4 + i * 0.7f) * 0.3f * abana, 0); }
        }
        static float Dura(string f) { switch (f) { case "senta": return 4; case "estica": return 1.8f; case "fareja": return 2.6f; case "rabo": return 1.7f; case "coca": return 2.4f; default: return 1.3f; } }
        static readonly string[] Brinca = { "senta", "estica", "fareja", "rabo", "coca", "bote", "senta", "fareja" };

        // parada, ela faz coisas sozinha: senta, coça a orelha, se espreguiça, fareja o chão, persegue o rabo, dá um bote
        void Sozinha(float dt, float t, bool livre, ref float y, ref float inclina, ref float gira, ref Vector3 cab, ref float cabY)
        {
            if (!livre) { _faz = ""; _fazEm = Mathf.Max(_fazEm, 3); return; }
            if (_faz == "") { _fazEm -= dt; if (_fazEm > 0) return; _faz = Brinca[Mathf.Min(7, (int)(Sorte * 8))]; _fazK = 0; _fazDura = Dura(_faz); _fazSoltou = false; _espera = Mathf.Max(_espera, _fazDura + 0.5f); }
            _fazK += dt / _fazDura; float k = Mathf.Min(1, _fazK), e = Mathf.Min(1, Mathf.Sin(Mathf.PI * k) * 2.2f), s = Tam;
            switch (_faz)
            {
                case "senta": case "coca": inclina = -0.42f * e; y -= 0.1f * s * e; Pata(0, 0.42f * e); Pata(1, 0.42f * e); if (_faz == "coca" && k > 0.2f && k < 0.85f) { Pata(2, -1.2f - 0.35f * Mathf.Abs(Mathf.Sin(t * 22))); cab.z = 0.35f; cab.y = -0.2f; } else Pata(2, -1.1f * e); Pata(3, -1.1f * e); cab.x = -0.25f * e; break;
                case "estica": inclina = 0.3f * e; y -= 0.06f * s * e; Pata(0, -1.15f * e); Pata(1, -1.15f * e); Pata(2, -0.3f * e); Pata(3, -0.3f * e); cab.x = -0.35f * e; break;
                case "fareja": inclina = 0.16f * e; cab.x = 0.55f * e + Mathf.Sin(t * 24) * 0.05f * e; cab.y = Mathf.Sin(t * 2.2f) * 0.4f * e; cabY -= 0.1f * e; break;
                case "rabo": gira += k * k * (3 - 2 * k) * Mathf.PI * 4; y += Mathf.Abs(Mathf.Sin(k * Mathf.PI * 4)) * 0.18f * s; cab.y = -0.5f * e; break;
                default:
                    if (k < 0.45f) { float c = Mathf.Sin(Mathf.PI * k / 0.45f); inclina = 0.18f * c; y -= 0.12f * s * c; Pata(0, -0.4f * c); Pata(1, -0.4f * c); Pata(2, -0.5f * c); Pata(3, -0.5f * c); }
                    else { float j = (k - 0.45f) / 0.55f, h = Mathf.Sin(Mathf.PI * Mathf.Min(1, j * 1.4f)); y += h * 0.55f * s; inclina = -0.35f * h + (j > 0.7f ? 0.2f * Mathf.Sin(Mathf.PI * (j - 0.7f) / 0.3f) : 0); if (!_fazSoltou && j > 0.72f) { _fazSoltou = true; _ef.Estoura(_t.position, 10, Dourado); } }
                    break;
            }
            if (_fazK >= 1) { _faz = ""; _fazEm = 6 + Sorte * 10; }
        }

        /// <param name="alvo">na horda, o inimigo mais perto do escudo (nos eixos do original)</param>
        public void Passo(float dt, float t, double agora, bool guerra, bool temAlvo, float alvoX, float alvoZ)
        {
            int st = _e.Estagio; float chao = _m.TH + 0.4f * _c.A.medidas.TS; if (_mostra < 0 || st < _mostra) { Monta(st); _evolui = 0; } else if (_roupa != Roupa) { bool vista = _t.gameObject.activeSelf; Monta(_mostra); _t.gameObject.SetActive(vista); } if (_mostra != st && _evolui <= 0) _evolui = 2.4f;
            /* ao lado do mago, onde as ameias não tampam */ if (!_temLugar) { _temLugar = true; _p = new Vector3(Mathf.Sin(_m.Yaw - 1.9f), 0, Mathf.Cos(_m.Yaw - 1.9f)) * 1.9f; _yaw = _m.Yaw; }
            // expedição: ela some num giro de magia e volta sozinha quando o tempo acaba
            bool voltou = _e.Voltou(agora), fora = _e.EmViagem && !voltou;
            if (_parte > 0) { _parte = Mathf.Max(0, _parte - dt); float k = 1 - _parte / 1.2f; _t.localScale = Vector3.one * Tam * Mathf.Max(0.01f, 1 - k * k); _t.localPosition += Vector3.up * dt * 3; _t.localRotation *= Quaternion.Euler(0, -dt * 12 * Mathf.Rad2Deg, 0); Acende(_bolhaT, false); if (_parte <= 0) { _ef.Estoura(_t.position + Vector3.up * 0.5f, 30, Dourado); Acende(_t, false); } return; }
            if (fora) { Acende(_t, false); Acende(_bolhaT, false); Acende(_luzT, false); _estavaFora = true; return; }
            if (_estavaFora) { _estavaFora = false; Acende(_t, true); _t.localScale = Vector3.one * Tam; _pulo = 0.45f; _ef.Estoura(Eixo.P(_p.x, chao + 0.8f, _p.z), 30, Dourado); if (voltou) AoVoltar?.Invoke(); }
            Acende(_t, true); bool ovo = _mostra == 0, dorme = !guerra && _m.EhNoite && !ovo && _feliz <= 0 && _evolui <= 0 && _pulo <= 0 && !Bolha && !voltou, anda = false; float quer = _m.Yaw, y = 0, gira = 0, s = Tam;
            if (guerra)
            {
                _temAlvo = false; if (temAlvo) quer = Mathf.Atan2(alvoX - _p.x, alvoZ - _p.z); if (st >= 3 && !_e.EmViagem) { _fogo -= dt; if (_fogo <= 0) { _fogo = 2.6f; if (temAlvo) { _pulo = 0.3f; AoFogo?.Invoke(); } } }
            }
            else if (!dorme && !ovo && _evolui <= 0)
            {
                _espera -= dt; if (!_temAlvo && _espera <= 0) { float a = _m.Yaw + (Sorte < 0.5f ? -1 : 1) * (1.1f + Sorte * 1.1f), r = 1.6f + Sorte * 0.8f; _alvo = new Vector3(Mathf.Sin(a) * r, 0, Mathf.Cos(a) * r); _temAlvo = true; }
                if (_temAlvo) { var d = _alvo - _p; float l = d.magnitude; if (l < 0.05f) { _temAlvo = false; _espera = 4 + Sorte * 8; } else { anda = true; _p += d / l * Mathf.Min(l, dt * 1.4f); quer = Mathf.Atan2(d.x, d.z); } }
                float raio = _p.magnitude; if (raio < 1.35f && raio > 0.01f) _p *= 1.35f / raio; // não passa por dentro do mago
            }
            _yaw += Eixo.Volta(quer - _yaw) * Mathf.Min(1, dt * (anda ? 8 : 3));
            if (_pulo > 0) { _pulo = Mathf.Max(0, _pulo - dt); y += Mathf.Sin(Mathf.PI * (1 - _pulo / 0.45f)) * 0.45f; }
            if (_feliz > 0) { _feliz = Mathf.Max(0, _feliz - dt); float k = 1 - _feliz / 0.9f; y += Mathf.Sin(Mathf.PI * k) * 0.7f; gira = k * Mathf.PI * 2; }
            if (_evolui > 0)
            {
                float k0 = 1 - _evolui / 2.4f; _evolui = Mathf.Max(0, _evolui - dt); float k = 1 - _evolui / 2.4f, luz = Mathf.Sin(Mathf.PI * k); y += luz * 1.6f; gira = k * k * Mathf.PI * 8; if (k0 < 0.5f && k >= 0.5f) { Monta(st); ovo = st == 0; s = Tam; _ef.Estoura(Eixo.P(_p.x, chao + 1.4f, _p.z), 60, Dourado); AoEvoluir?.Invoke(); }
                Acende(_luzT, true); _luzT.localPosition = Eixo.P(_p.x, chao + y + 0.6f * s, _p.z); _luzT.localScale = Vector3.one * (3.2f * luz + 0.3f); _luzM.SetColor("_Cor", new Color(Dourado.r, Dourado.g, Dourado.b, luz));
            }
            else Acende(_luzT, false);
            if (dorme) y -= 0.2f * s; float inclina = 0, tomba = 0;
            if (ovo) { float q = Mathf.Min(1, (float)_e.Raposa.xp / 225); _treme = Mathf.Max(0, _treme - dt); tomba = Mathf.Sin(t * (4 + 8 * _treme)) * (0.04f + 0.08f * q + 0.2f * _treme); if (_racha != null) Acende(_racha, q > 0.45f); }
            else
            {
                float sy = 1 + Mathf.Sin(t * (dorme ? 1.4f : 2.6f)) * (dorme ? 0.04f : 0.025f), cabY = dorme ? 0.72f : 1 + (anda ? Mathf.Abs(Mathf.Sin(t * 14)) * 0.03f : 0); _corpo.localScale = new Vector3(1, sy, 1);
                var cab = new Vector3(dorme ? 0.45f : guerra ? -0.1f : Mathf.Sin(t * 0.9f) * 0.08f, anda || guerra ? 0 : Mathf.Sin(t * 0.45f) * 0.35f, dorme ? 0.25f : anda ? 0 : Mathf.Sin(t * 0.7f) * 0.14f); Pose(t, anda, dorme, _feliz > 0 ? 2 : guerra ? 1.4f : 1);
                Sozinha(dt, t, !anda && !dorme && !guerra && _evolui <= 0 && _feliz <= 0 && _pulo <= 0 && !_temAlvo, ref y, ref inclina, ref gira, ref cab, ref cabY); _cabeca.localPosition = new Vector3(0, cabY, -0.42f); _cabeca.localRotation = Eixo.XYZ(cab.x, cab.y, cab.z);
                if (dorme) { _zz -= dt; if (_zz <= 0) { _zz = 2.2f; AoDormir?.Invoke(); } }
            }
            _t.localPosition = Eixo.P(_p.x, chao + y, _p.z); _t.localRotation = Eixo.YXZ(inclina, _yaw + gira, tomba);
            _m.Sombra(_p.x, chao + 0.3f, -_p.z, 0.62f * s * 1.25f / Mathf.Max(1, 1 + y * 0.4f)); Livre = !guerra && !dorme && !ovo && !voltou && _evolui <= 0;
            // bolha de mana que ela achou, ou os achados da expedição
            bool tem = (Bolha || voltou) && !guerra && !dorme; Acende(_bolhaT, tem); if (tem) { _bolhaM.SetColor("_Cor", voltou ? Achados : Mana); _bolhaT.localPosition = Eixo.P(_p.x, chao + y + 1.55f * s + 0.25f + Mathf.Sin(t * 3) * 0.12f, _p.z); _bolhaT.localScale = Vector3.one * (0.8f + Mathf.Sin(t * 6) * 0.08f); }
            _minuto += dt; if (_minuto >= 20) { _minuto = 0; _e.GanhaXp(1); } if (!Bolha) _proxBolha -= dt; if (!guerra && st >= 1 && !Bolha && !_e.EmViagem && _proxBolha <= 0) Bolha = true;
        }
        static void Acende(Transform t, bool sim) { if (t.gameObject.activeSelf != sim) t.gameObject.SetActive(sim); }
    }
}
