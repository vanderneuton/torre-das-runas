using System;
using System.Collections.Generic;
using UnityEngine;
using Random = UnityEngine.Random;

namespace TorreDasRunas
{
    /// <summary>Os acontecimentos da clareira: vagalumes, baús, Balão da Sorte, Eco Rúnico, Fenda das Sombras, Meteoro Rúnico e Nós de Ley.</summary>
    public class VivoNoMundo
    {
        readonly Cena _c; readonly Mundo _m; readonly Economia _e; readonly Efeitos _ef; readonly Mago _mago; readonly Transform _raiz; float _t;
        /// <summary>Ligações com a tela: texto que sobe de um lugar, aviso grande, som, onde um ponto aparece na tela e quanto dela está livre.</summary>
        public Action<string, Vector2, Color, float> Fala; public Action<string, string, Color> Aviso; public Action<string> Som; public Func<Vector3, Vector3> Tela; public Func<Rect> Livre; public Func<double> Frag; public Action AoGanhar;
        static Color H(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
        static Color Op(Color c, float a) { return new Color(c.r, c.g, c.b, Mathf.Clamp01(a)); }
        static void Ve(Transform t, bool v) { if (t.gameObject.activeSelf != v) t.gameObject.SetActive(v); }
        static double Dado { get { return Random.value * 0.999999; } }
        static string F(double v) { return "+" + Numeros.Fmt(v); }

        class Onda { public Chapa C; public float T = 9, R; public Color K; }
        class Vaga { public float X, Z, Y, Ph, Sp, Off; public Vector3 P; }
        class Sombra { public bool Viva; public float U, Ph, Lado, Pop; public Vector3 P; }
        class Ley { public string Est = ""; public float T, K, Ph, Giro, Anda; public Vector3 P, Runa; public Chapa Anel; public Placa Desenho; }
        readonly List<Onda> _ondas = new List<Onda>(); readonly Quadros _faixa, _brilho, _sombras, _lascas, _fogo; readonly Vector3[] _pt = new Vector3[18];

        public VivoNoMundo(Cena c, Transform raiz, Mundo m, Efeitos ef, Economia e, Mago mago)
        {
            _c = c; _m = m; _ef = ef; _e = e; _mago = mago; _raiz = new GameObject("Mundo vivo").transform; _raiz.SetParent(raiz, false);
            _faixa = new Quadros(c, _raiz, "faixas de mana", 200, null); _brilho = new Quadros(c, _raiz, "luzinhas", 120, c.Luz, true); _sombras = new Quadros(c, _raiz, "sombrinhas", 8, Resources.Load<Texture2D>("Efeitos/sombra")); _lascas = new Quadros(c, _raiz, "lascas de ley", 24, Resources.Load<Texture2D>("Efeitos/ley_faisca")); _fogo = new Quadros(c, _raiz, "fogo do meteoro", 12, Resources.Load<Texture2D>("Efeitos/fogo"));
            for (int i = 0; i < 40; i++) { float a = Random.value * 6.283f, r = 9 + Random.value * 15; _vag.Add(new Vaga { X = Mathf.Cos(a) * r, Z = Mathf.Sin(a) * r, Y = 0.7f + Random.value * 2, Ph = Random.value * 9, Sp = 0.25f + Random.value * 0.3f }); }
            for (int i = 0; i < 4; i++) { _runa[i] = new Placa(c, _raiz, "eco_" + i, false, 3060); _seq.Add(0); } _seq.Clear(); _fenda = new Placa(c, _raiz, "fenda", false, 3001); _poca = new Chapa(c, _raiz, 0, 1, 28); _alvo = new Chapa(c, _raiz, 1.4f, 1.9f, 6);
            Transform Um(string nome, Dictionary<string, Transform> partes) { var mapa = new Dictionary<int, Transform>(); var t = c.Monta(c.Raiz[nome], _raiz, mapa); foreach (var x in mapa.Values) partes[x.name] = x; t.gameObject.SetActive(false); return t; }
            var p = new Dictionary<string, Transform>(); for (int i = 0; i < 3; i++) { _bau[i] = Um("bau_" + new[] { "madeira", "prata", "ouro" }[i], p); _tampa[i] = p["tampa"]; } _bal = Um("balao_da_sorte", p); _presente = p["presente"]; _met = Um("meteoro", p); _tMet = Cena.TintaPropria(p["rocha"]);
        }

        // ---------- ajudas ----------
        void Solta(Vector3 p, float raio, Color cor) { Onda o = _ondas.Find(x => x.T > 1); if (o == null) _ondas.Add(o = new Onda { C = new Chapa(_c, _raiz, 0.85f, 1, 48) }); o.T = 0; o.R = raio; o.K = cor; o.C.T.position = p; }
        bool Perto(Vector3 q, Vector2 p, float raio, out float d) { var s = Tela(q); d = Vector2.Distance(s, p); return s.z > 0 && d <= raio; }
        void Diz(string s, Vector2 p, string cor, float dy = -20, float tam = 22) { Fala?.Invoke(s, p + new Vector2(0, dy), H(cor), tam); }
        /// <summary>Um lugar livre na clareira: ao lado da torre, fora do lago e dentro da parte da tela que está à mostra.</summary>
        public bool Lugar(out Vector3 p)
        {
            var tela = Livre(); var l = _m.LugarDoLago; for (int i = 0; i < 30; i++) { float a = _m.Yaw + (Random.value < 0.5f ? -1 : 1) * (1.7f + Random.value * 0.9f), r = 9 + Random.value * 3; p = Eixo.P(Mathf.Sin(a) * r, 0, Mathf.Cos(a) * r); if (new Vector2(p.x - l.x, p.z - l.z).magnitude < _c.A.medidas.lagoR + 3 || Mathf.Abs(Vector3.Dot(p, _m.Cam.transform.right)) < 7.4f) continue; /* nunca atrás da torre */ var s = Tela(p); if (s.z > 0 && tela.Contains(new Vector2(s.x, s.y))) return true; }
            p = Vector3.zero; return false;
        }
        void Faixa(Vector3 a, Vector3 b, float larg, Color cor, float balanco) { for (int i = 0; i < 18; i++) { float u = i / 17f, s = Mathf.Sin(u * Mathf.PI); var p = Vector3.Lerp(a, b, u); p.y += Mathf.Sin(u * 9 - _t * 7) * balanco * s; p.x += Mathf.Cos(u * 7 + _t * 5) * balanco * s; _pt[i] = p; } _faixa.Fita(_pt, 18, larg * 2, cor); }

        /// <summary>Um passo de tudo. Na horda, o que está na clareira se recolhe.</summary>
        public void Passo(float dt, float t, bool guerra, bool para)
        {
            _t = t; _faixa.Comeca(_m.Cam); _brilho.Comeca(_m.Cam); _sombras.Comeca(_m.Cam); _lascas.Comeca(_m.Cam); _fogo.Comeca(_m.Cam);
            Vagalumes(dt, t, guerra); Bau(dt, t, guerra, para); Balao(dt, t, guerra, para); Eco(dt, t, guerra, para); Fenda(dt, t, guerra, para); Meteoro(dt, t, guerra, para); Leys(dt, t, guerra, para);
            foreach (var o in _ondas) { if (o.T > 1) { o.C.Some(); continue; } o.T += dt / 0.6f; float k = Mathf.Min(1, o.T), e = 1 - (1 - k) * (1 - k); o.C.Poe(o.C.T.position, 0.5f + o.R * e, Op(o.K, 0.9f * (1 - k))); }
            _faixa.Fim(); _brilho.Fim(); _sombras.Fim(); _lascas.Fim(); _fogo.Fim();
        }
        /// <summary>O toque pegou alguma coisa que não é o cristal? (antes do peixe e do lago)</summary>
        public bool Toca(Vector2 p) { return TocaMeteoro(p) || TocaLey(p) || TocaSombra(p) || TocaEco(p) || TocaBau(p) || TocaBalao(p); }

        // ---------- vagalumes: só de noite ----------
        readonly List<Vaga> _vag = new List<Vaga>(); float _vk; int _pote;
        void Vagalumes(float dt, float t, bool guerra)
        {
            float n = _m.Noite; _vk += ((n > 0.35f && !guerra ? Mathf.Min(1, (n - 0.35f) / 0.3f) : 0) - _vk) * Mathf.Min(1, dt * 0.8f); if (n < 0.2f) _pote = 0; if (_vk < 0.01f) return;
            foreach (var f in _vag)
            {
                float u = t * f.Sp + f.Ph; f.P = Eixo.P(f.X + Mathf.Sin(u) * 2.6f + Mathf.Sin(u * 2.3f) * 0.6f, f.Y + Mathf.Sin(u * 1.9f) * 0.5f, f.Z + Mathf.Sin(u * 0.7f) * 2.2f); if (f.Off > 0) { f.Off -= dt; continue; }
                float b = 0.35f + 0.65f * Mathf.Pow(0.5f + 0.5f * Mathf.Sin(t * (1.6f + f.Ph % 1 * 1.4f) + f.Ph * 7), 3), k = b * _vk; _brilho.Poe(f.P, 1.1f + 0.7f * b, 1.1f + 0.7f * b, new Color(0.75f, 1, 0.35f, k * 0.8f)); _brilho.Poe(f.P, 0.35f, 0.35f, new Color(1, 1, 0.85f, k));
            }
        }
        public bool TocaVagalume(Vector2 p)
        {
            if (_vk < 0.5f) return false; Vaga m = null; float md = 28; foreach (var f in _vag) if (f.Off <= 0 && Perto(f.P, p, md, out float d)) { m = f; md = d; } if (m == null) return false;
            m.Off = 25; double v = _e.PegaVagalume(); _pote++; Diz(F(v), p, "#d8ff7a"); _ef.Estoura(m.P, 8, H("#e6ff8a")); Som?.Invoke("cometa"); int cabe = _e.CabemNoPote;
            if (_pote == cabe) { double b = _e.EnchePote(); _ef.Estoura(m.P, 30, H("#fff7a8")); Diz("Pote cheio! " + F(b), p, "#fff7a8", -50, 26); Aviso?.Invoke("Pote de vagalumes cheio!", F(b) + " de mana. Solte-os e pegue mais amanhã à noite.", H("#d8ff7a")); }
            else if (_e.Viu.vagalumes == 1) Aviso?.Invoke("Você pegou um vagalume", F(v) + " de mana. Pegue " + cabe + " numa mesma noite para encher o pote.", H("#d8ff7a")); AoGanhar?.Invoke(); return true;
        }

        // ---------- baús: madeira, prata e ouro ----------
        readonly Transform[] _bau = new Transform[3], _tampa = new Transform[3]; static readonly string[] BNome = { "Baú de Madeira", "Baú de Prata", "Baú de Ouro" }, BCor = { "#ffe7a0", "#cfe6ff", "#ffd36a" }; string _be = ""; int _bq, _btoques, _jorro; float _bt, _bprox = 90, _bvida, _btreme, _bfagulha, _bgiro; Vector3 _bp;
        public void SoltaBau(int qual = -1)
        {
            if (!Lugar(out _bp)) { _bprox = 15; return; } _bq = qual >= 0 ? qual : Economia.QualBau(Dado); var c = _m.Cam.transform.position; _bgiro = Mathf.Atan2(c.x - _bp.x, -c.z + _bp.z) + (Random.value - 0.5f) * 0.6f; _be = "cai"; _bt = 0; _btoques = 0; _bvida = 90; _jorro = 0; Ve(_bau[_bq], true); _tampa[_bq].localRotation = Quaternion.identity;
        }
        void Bau(float dt, float t, bool guerra, bool para)
        {
            const float S = 1.3f; if (_be == "") { if (guerra || para) return; _bprox -= dt; if (_bprox <= 0) SoltaBau(); return; } var g = _bau[_bq]; var luz = H(BCor[_bq]); if (guerra && _be != "abre" && _be != "some") { _be = "some"; _bt = 0; } _bt += dt; float roda = 0, precisa = _e.ToquesDoBau; var pos = _bp; var esc = Vector3.one * S;
            switch (_be)
            {
                case "cai": { float k = Mathf.Min(1, _bt / 0.7f); pos.y += (1 - k * k) * 9; if (k >= 1) { _be = "chao"; _bt = 0; _ef.Estoura(_bp, 16, H("#d8c8a8")); Solta(_bp + Vector3.up * 0.1f, 2.6f, H("#d8c8a8")); Som?.Invoke("erro"); } break; }
                case "chao": { float k = Mathf.Min(1, _bt / 0.45f), q = Mathf.Sin(k * Mathf.PI) * 0.25f * (1 - k); esc = new Vector3(S * (1 + q), S * (1 - q), S * (1 + q)); if (k >= 1) { _be = "espera"; _bt = 0; if (_e.E.baus == 0) Aviso?.Invoke("Um baú caiu na clareira!", "Toque nele várias vezes para abrir.", luz); } break; }
                case "espera":
                    {
                        _bvida -= dt; if (_bvida <= 0) { _be = "some"; _bt = 0; break; } _btreme = Mathf.Max(0, _btreme - dt); float sk = _btreme / 0.25f, f = _btoques / precisa; roda = Mathf.Sin(t * 50) * 0.12f * sk + (Mathf.Sin(t * 2.1f) > 0.97f ? Mathf.Sin(t * 40) * 0.05f : 0); esc = new Vector3(S * (1 + 0.08f * sk), S * (1 - 0.06f * sk), S * (1 + 0.08f * sk)); _tampa[_bq].localRotation = Eixo.XYZ(-0.18f * sk - 0.05f * f * (0.5f + 0.5f * Mathf.Sin(t * 8)), 0, 0);
                        if (f > 0) _brilho.Poe(_bp + Vector3.up * 1.25f, 0.6f + 2.4f * f, 0.6f + 2.4f * f, Op(luz, f * (0.6f + 0.3f * Mathf.Sin(t * 10)))); if ((_bfagulha -= dt) <= 0) { _bfagulha = 1.5f + Random.value * 2; _ef.Estoura(_bp + Vector3.up * 1.4f, 3, luz); } break;
                    }
                case "abre":
                    {
                        float k = Mathf.Min(1, _bt / 0.5f); _tampa[_bq].localRotation = Eixo.XYZ(-(1.95f + Mathf.Sin(k * Mathf.PI) * 0.35f) * k, 0, 0); float l = 3.1f + _bt * 1.9f; _brilho.Poe(_bp + Vector3.up * (1.25f + _bt * 0.6f), l, l, Op(luz, 1 - _bt / 2.5f));
                        if (_jorro < 6 && _bt > 0.15f + _jorro * 0.12f) { _jorro++; var de = _bp + Vector3.up * 1.6f; _ef.Estoura(de, 10, _jorro % 2 == 0 ? H("#ffd36a") : luz); _ef.Voa(de, _mago.PontaDoCajado, H("#ffd36a"), 0.6f, null); } if (_bt > 3.2f) { _be = "some"; _bt = 0; } break;
                    }
                default: { float k = Mathf.Min(1, _bt / 0.5f); esc = Vector3.one * Mathf.Max(0.001f, S * (1 - k)); pos.y += k * 0.6f; if (k >= 1) { _ef.Estoura(_bp, 10, Color.white); _be = ""; Ve(g, false); _bprox = (float)_e.ProximoBau(Dado); return; } break; }
            }
            g.position = pos; g.localRotation = Eixo.XYZ(0, _bgiro, roda); g.localScale = esc;
        }
        bool TocaBau(Vector2 p)
        {
            if (_be != "espera") return false; var a = Tela(_bp + Vector3.up * 0.6f); var b = Tela(_bp + Vector3.up * 1.6f); if (a.z <= 0 || Vector2.Distance(a, p) > Mathf.Max(40, Mathf.Abs(a.y - b.y) * 1.1f)) return false; _btoques++; _btreme = 0.25f; _ef.Estoura(_bp + Vector3.up * 1.3f, 5, H(BCor[_bq])); Som?.Invoke("toque");
            if (_btoques < _e.ToquesDoBau) { Diz(_btoques + "/" + _e.ToquesDoBau, p, BCor[_bq]); return true; }
            var r = _e.AbreBau(_bq, Frag()); string s = F(r[0]) + " de mana"; if (r[1] > 0) s += ", " + F(r[1]) + " xp para a raposa"; if (r[2] > 0) s += ", " + F(r[2]) + " Fragmentos"; if (r[3] > 0) s += ", " + F(r[3]) + " de mana extra (30 min de produção)"; _be = "abre"; _bt = 0; Som?.Invoke(_bq == 2 ? "circulo" : "compra"); Diz(BNome[_bq] + "! " + F(r[0]), p, BCor[_bq], -40, 26); Aviso?.Invoke(BNome[_bq] + " aberto!", s + ".", H(BCor[_bq])); AoGanhar?.Invoke(); return true;
        }

        // ---------- Balão da Sorte ----------
        readonly Transform _bal, _presente; string _le = ""; float _ls, _lt, _lprox = 150, _ldir, _lfag; Vector3 _lpara, _llado;
        public void SoltaBalao() { _le = "voa"; _ls = 0; _ldir = Random.value < 0.5f ? -1 : 1; var c = _m.Cam.transform.position; _lpara = new Vector3(c.x, 0, c.z).normalized; _llado = _m.Cam.transform.right; _llado.y = 0; _llado = _llado.normalized; Ve(_presente, true); if (_e.Viu.baloes == 0) Aviso?.Invoke("Um Balão da Sorte está passando!", "Toque nele para pegar o presente.", H("#ff9ad5")); }
        void Balao(float dt, float t, bool guerra, bool para)
        {
            if (_le == "") { Ve(_bal, false); if (guerra || para || _m.EhNoite || _m.Falta < 25) return; _lprox -= dt; if (_lprox > 0) return; _lprox = 300 + Random.value * 240; SoltaBalao(); } if (guerra && _le == "voa") { _le = ""; Ve(_bal, false); return; } Ve(_bal, true);
            if (_le == "voa")
            {
                _ls += dt / (float)_e.DuraBalao; if (_ls >= 1) { _le = ""; return; } _bal.position = _llado * (_ldir * (-17 + 34 * _ls)) + _lpara * 7 + Vector3.up * (_m.TH * 0.55f + 5 + Mathf.Sin(t * 1.3f) * 0.6f); _bal.localRotation = Eixo.XYZ(Mathf.Sin(t * 0.9f) * 0.06f, t * 0.3f, Mathf.Cos(t * 0.7f) * 0.06f); _bal.localScale = Vector3.one * Mathf.Max(0.001f, Mathf.Min(1, Mathf.Min(_ls, 1 - _ls) * 12)); _presente.localRotation = Eixo.XYZ(0, Mathf.Sin(t * 2) * 0.2f, 0);
                if ((_lfag -= dt) <= 0) { _lfag = 0.5f; _ef.Estoura(_bal.position + Vector3.up * -2.4f, 2, H("#ffd34a")); }
            }
            else { _lt += dt; float k = Mathf.Min(1, _lt / 1.4f); _bal.position += Vector3.up * (dt * (4 + k * 10)); _bal.localScale = Vector3.one * Mathf.Max(0.01f, 1 - k * k); _bal.localRotation = _bal.localRotation * Quaternion.Euler(0, -dt * 229, 0); Ve(_presente, false); if (k >= 1) { _le = ""; Ve(_bal, false); } }
        }
        bool TocaBalao(Vector2 p)
        {
            if (_le != "voa") return false; var q = _bal.position; var a = Tela(q); var b = Tela(q + Vector3.up * 2); if (a.z <= 0 || Vector2.Distance(a, p) > Mathf.Max(44, Vector2.Distance(a, b) * 1.3f)) return false; var r = _e.PegaBalao(Frag()); _le = "estoura"; _lt = 0; _ef.Estoura(q + Vector3.up * -2.4f, 40, H("#ff9ad5")); _ef.Estoura(q, 20, H("#ffd34a")); Som?.Invoke("circulo"); Diz("Balão da Sorte! " + F(r[0]), p, "#ff9ad5", -30, 28); if (r[2] > 0) Diz(F(r[2]) + " Fragmentos", p, "#c79bff", 4, 18); AoGanhar?.Invoke(); return true;
        }

        // ---------- Eco Rúnico: repetir a sequência de runas ----------
        readonly Placa[] _runa = new Placa[4]; readonly float[] _aces = new float[4]; readonly Vector3[] _rp = new Vector3[4]; static readonly Color[] ECor = { H("#7fe3ff"), H("#ff8ad0"), H("#ffd24a"), H("#8af27a") }; readonly List<int> _seq = new List<int>(); string _ee = ""; float _et, _ek, _eprox = 150, _efio; int _ei, _efi;
        public void ComecaEco() { _seq.Clear(); int n = _e.TamanhoDoEco; for (int i = 0; i < n; i++) { int k = Random.Range(0, 4); if (i > 0 && k == _seq[i - 1] && Random.value < 0.6f) k = (k + 1) % 4; _seq.Add(k); } _ee = "mostra"; _et = -0.9f; _ei = 0; _eprox = (float)_e.ProximoEco(Dado); Som?.Invoke("invocacao"); if (_e.Viu.ecos == 0) Aviso?.Invoke("Eco Rúnico!", "O cajado vai acender runas no ar: toque nelas na mesma ordem.", ECor[0]); }
        void FimDoEco(bool certo)
        {
            if (certo) { double v = _e.CompletaEco(_seq.Count); _ee = "venceu"; Som?.Invoke("circulo"); _m.Pulso = 1.5f; for (int i = 0; i < 4; i++) _ef.Estoura(_rp[i], 14, ECor[i]); Diz("Eco Rúnico! " + F(v), Tela(_mago.T.position + Vector3.up * 3.4f), "#ffd24a", -40, 28); AoGanhar?.Invoke(); }
            else { _ee = "perdeu"; Som?.Invoke("erro"); Aviso?.Invoke("A sequência se quebrou", "As runas se apagaram. Outro Eco virá.", H("#ff8f87")); }
        }
        void Eco(float dt, float t, bool guerra, bool para)
        {
            if ((guerra || para) && (_ee == "mostra" || _ee == "vez")) { _ee = "perdeu"; _eprox = 120; } if (_ee == "") { if (!guerra && !para && _e.E.toques >= 200 && (_eprox -= dt) <= 0) ComecaEco(); } bool on = _ee == "mostra" || _ee == "vez"; _ek = Mathf.Clamp01(_ek + (on ? 1.6f : -1.4f) * dt);
            if (_ee == "mostra") { _et += dt; int j = Mathf.FloorToInt(_et / 0.75f); if (_et >= 0 && j < _seq.Count && j >= _ei) { int k = _seq[j]; _aces[k] = 1; _ei = j + 1; _efi = k; _efio = 1; Som?.Invoke("toque"); _ef.Estoura(_rp[k], 6, ECor[k]); } if (_et >= _seq.Count * 0.75f + 0.2f) { _ee = "vez"; _ei = 0; _et = (float)_e.TempoDoEco; } }
            else if (_ee == "vez") { _et -= dt; if (_et <= 0) FimDoEco(false); } else if (_ee != "" && _ek <= 0) _ee = "";
            for (int i = 0; i < 4; i++) _aces[i] = Mathf.Max(0, _aces[i] - dt * 2.2f); _efio = Mathf.Max(0, _efio - dt / 0.35f); if (_ek <= 0.01f) { foreach (var r in _runa) r.Some(); return; }
            float e = 1 - Mathf.Pow(1 - _ek, 3); bool venceu = _ee == "venceu"; var meio = _mago.T.position + Vector3.up * 2.4f; var dir = _m.Cam.transform.right; dir.y = 0; dir = dir.normalized;
            for (int i = 0; i < 4; i++)
            {
                float x = (i - 1.5f) * 1.9f * e, y = 1 - Mathf.Abs(i - 1.5f) / 1.5f + 0.08f * Mathf.Sin(t * 2 + i) + (venceu ? (1 - _ek) * 2 : 0), l = _aces[i], s = 1.5f * (0.95f + 0.4f * l) * (0.3f + 0.7f * e), k = 0.62f + 0.38f * l, br = (l * 0.9f + (_ee == "vez" ? 0.12f + 0.08f * Mathf.Sin(t * 5 + i) : 0) + (venceu ? 0.6f : 0)) * e; _rp[i] = meio + dir * x + Vector3.up * y; _runa[i].Poe(_m.Cam, _rp[i], s, s, new Color(k, k, k, 0.95f * e), 0.15f * Mathf.Sin(t * 1.3f + i) + l * l * 0.9f); if (br > 0.02f) _brilho.Poe(_rp[i], s * 2, s * 2, Op(ECor[i], br));
            }
            if (_efio > 0) { Faixa(_mago.PontaDoCajado, _rp[_efi], 0.16f * _efio, Op(ECor[_efi], 0.7f * _efio), 0.12f); Faixa(_mago.PontaDoCajado, _rp[_efi], 0.05f * _efio, Op(Color.white, _efio), 0.12f); }
        }
        bool TocaEco(Vector2 p)
        {
            if (_ee != "vez" && _ee != "mostra") return false; int m = -1; float md = 48; for (int i = 0; i < 4; i++) if (Perto(_rp[i], p, md, out float d)) { m = i; md = d; } if (m < 0) return false; if (_ee == "mostra") return true;
            _aces[m] = 1; _efi = m; _efio = 1; if (m != _seq[_ei]) { FimDoEco(false); return true; } Som?.Invoke("toque"); _ef.Estoura(_rp[m], 10, ECor[m]); if (++_ei >= _seq.Count) FimDoEco(true); return true;
        }

        // ---------- Fenda das Sombras ----------
        readonly Placa _fenda; readonly Chapa _poca; readonly Sombra[] _so = { new Sombra(), new Sombra(), new Sombra(), new Sombra(), new Sombra(), new Sombra(), new Sombra(), new Sombra() }; string _fe = ""; float _fk, _ft, _fprox = 360, _ftiro; int _fsai, _fesc; Vector3 _fp, _falvo;
        public bool AbreFenda()
        {
            float x = Tela(Vector3.up * 4).x; bool ok = false; for (int i = 0; i < 8 && !ok; i++) ok = Lugar(out _fp) && Mathf.Abs(Tela(_fp).x - x) > Mathf.Min(210, Livre().width * 0.17f); if (!ok) { _fprox = 30; return false; } _fe = "aberta"; _fsai = _fesc = 0; _ft = 0.8f; foreach (var s in _so) { s.Viva = false; s.Pop = 0; } Som?.Invoke("invocacao");
            bool nova = _e.Viu.fendas == 0 && _e.Viu.sombras == 0; Aviso?.Invoke("Uma Fenda das Sombras se abriu!", nova ? "Toque nas sombrinhas antes que cheguem à torre e roubem mana. Desfaça todas para selar a fenda." : "Toque nas sombras antes que cheguem à torre.", H("#c9a0ff")); return true;
        }
        void Fenda(float dt, float t, bool guerra, bool para)
        {
            _ftiro = Mathf.Max(0, _ftiro - dt / 0.3f); if (guerra && _fe == "aberta") { _fe = "fecha"; _fprox = 240; foreach (var s in _so) s.Viva = false; }
            if (_fe == "") { if (!guerra && !para && _e.E.toques >= 500 && (_fprox -= dt) <= 0) AbreFenda(); if (_fe == "" && _ftiro <= 0) return; } _fk = Mathf.Clamp01(_fk + (_fe == "aberta" ? 1.5f : -1.2f) * dt); float k = _fk; var cam = _m.Cam.transform;
            if (_fe == "aberta")
            {
                _ft -= dt; if (_fsai < 8 && _ft <= 0) { var s = _so[_fsai++]; s.Viva = true; s.U = 0; s.Pop = 0; s.Ph = Random.value * 6; s.Lado = (Random.value - 0.5f) * 2; _ft = 1.3f; _ef.Estoura(_fp + Vector3.up * 1.2f, 6, H("#9a5af0")); }
                if (_fsai >= 8 && !Array.Exists(_so, s => s.Viva)) { _fe = "fecha"; _fprox = 420 + Random.value * 300; if (_fesc == 0) { double v = _e.SelaFenda(); Som?.Invoke("circulo"); Diz("Fenda selada! " + F(v), Tela(_fp), "#e0c8ff", -40, 28); _ef.Estoura(_fp + Vector3.up * 1.5f, 40, H("#c9a0ff")); AoGanhar?.Invoke(); } else Aviso?.Invoke("A fenda se fechou", _fesc + (_fesc > 1 ? " sombras chegaram à torre." : " sombra chegou à torre."), H("#ff8f87")); }
            }
            else if (_fe == "fecha" && k <= 0) _fe = "";
            if (k <= 0.01f) { _fenda.Some(); _poca.Some(); }
            else
            {
                _fenda.Poe(_m.Cam, _fp + cam.up * (5 * k * 0.35f), (3.4f + 0.25f * Mathf.Sin(t * 5)) * k, 5 * k, Color.white, 0.08f * Mathf.Sin(t * 2)); _poca.Poe(_fp + Vector3.up * 0.06f, (2.2f + 0.15f * Mathf.Sin(t * 3)) * k, new Color(0.1f, 0.06f, 0.18f, 0.5f * k)); var c = _fp + cam.up * (2.3f * k);
                for (int i = 0; i < 14; i++) { float r = Mathf.Repeat(i * 0.37f - t * 0.45f, 1), a = i / 14f * 6.283f + t * (1.5f + 3 * (1 - r)), q = (0.3f + 0.6f * r) * k; _brilho.Poe(c + cam.right * (Mathf.Cos(a) * 2.1f * r * k) + cam.up * (Mathf.Sin(a) * 2.9f * r * k), q, q, new Color(0.75f, 0.5f, 1, 0.95f)); }
            }
            var P = _fp; float dist = Mathf.Max(1, new Vector2(P.x, P.z).magnitude);
            foreach (var s in _so)
            {
                if (s.Viva)
                {
                    s.U += dt * (float)_e.PassoDaSombra / dist; float u = Mathf.Min(1, s.U), l = s.Lado * 2.5f * Mathf.Sin(u * Mathf.PI), v = 0.15f * Mathf.Sin(t * 7 + s.Ph), e = 1 - u * 0.15f; s.P = new Vector3((P.x * (1 - u) - P.z / dist * l) * e, P.y + 1.8f + u * 6.5f + 0.35f * Mathf.Sin(t * 4 + s.Ph), (P.z * (1 - u) + P.x / dist * l) * e); _sombras.Poe(s.P, 1.8f + v, 1.8f - v, new Color32(255, 255, 255, 255));
                    if (u >= 1) { s.Viva = false; _fesc++; double q = _e.SombraRouba(); if (q > 0) Diz("-" + Numeros.Fmt(q), Tela(s.P), "#ff8f87", 0, 20); Som?.Invoke("erro"); _ef.Estoura(s.P, 8, H("#2a1844")); }
                }
                else if (s.Pop > 0) { s.Pop -= dt * 3.5f; float q = Mathf.Max(0, s.Pop), e = 1 - q; s.P += Vector3.up * dt * 2.5f; _sombras.Poe(s.P, 1.8f * (1 + e * 0.9f) * q, 1.8f * (1 - e * 0.5f) * q + 0.05f, new Color32(255, 255, 255, 255), e * 2); }
            }
            if (_ftiro > 0) { float q = Mathf.Min(1, _ftiro * 1.6f), g = 0.4f + 0.6f * _ftiro; Faixa(_mago.PontaDoCajado, _falvo, 0.24f * g, Op(H("#b070ff"), 0.8f * q), 0.4f); Faixa(_mago.PontaDoCajado, _falvo, 0.07f * g, Op(Color.white, q), 0.4f); }
        }
        bool TocaSombra(Vector2 p)
        {
            Sombra m = null; float md = 46; foreach (var s in _so) if (s.Viva && Perto(s.P, p, md, out float d)) { m = s; md = d; } if (m == null) return false; m.Viva = false; m.Pop = 1; _falvo = m.P; _ftiro = 1; double v = _e.DesfazSombra(); Diz(F(v), p, "#e0c8ff"); _ef.Estoura(m.P, 14, H("#c9a0ff")); _mago.Magia(); Som?.Invoke("cometa"); AoGanhar?.Invoke(); return true;
        }

        // ---------- Meteoro Rúnico ----------
        readonly Transform _met; readonly List<Material> _tMet; readonly Chapa _alvo; string _me = ""; float _mt, _mprox = 420, _mtreme, _mrx, _mrz; int _mv, _mmax; Vector3 _mp, _ma;
        public bool SoltaMeteoro() { if (!Lugar(out _mp)) { _mprox = 30; return false; } var d = _m.Cam.transform.right; d.y = 0; d = d.normalized; float lado = Tela(_mp).x < Tela(Vector3.zero).x ? -1 : 1; _ma = _mp + d * (9 * lado) + Vector3.up * 15; _me = "cai"; _mt = 0; _mtreme = 0; _mv = _mmax = _e.VidaDoMeteoro; Ve(_met, true); Som?.Invoke("invocacao"); Aviso?.Invoke("Um Meteoro Rúnico está caindo!", "Toque nele várias vezes para quebrá-lo antes que chegue ao chão.", H("#ffb04a")); return true; }
        void EscondeMeteoro() { _me = ""; Ve(_met, false); _alvo.Some(); }
        void Meteoro(float dt, float t, bool guerra, bool para)
        {
            if (guerra && _me != "") { EscondeMeteoro(); _mprox = 240; return; } if (_me == "") { if (!guerra && !para && _e.E.toques >= 400 && (_mprox -= dt) <= 0) SoltaMeteoro(); return; } _mt += dt; _mtreme = Mathf.Max(0, _mtreme - dt * 4); Color brasa;
            if (_me == "cai")
            {
                float u = Mathf.Min(1, _mt / (float)_e.QuedaDoMeteoro), e = u * u * (0.6f + 0.4f * u), hp = _mv / (float)_mmax; var p = Vector3.Lerp(_ma, _mp, e) + Vector3.up * 1.2f; _mrx += dt * 1.6f; _mrz += dt * 1.1f; if (_mtreme > 0) p += new Vector3(Random.value - 0.5f, Random.value - 0.5f, 0) * (_mtreme * 0.6f); _met.position = p; _met.localRotation = Eixo.XYZ(_mrx, 0, _mrz); _met.localScale = Vector3.one * (1.3f * (0.65f + 0.35f * hp));
                float g = 3.2f + 0.4f * Mathf.Sin(t * 12), f = 2.3f + 0.25f * Mathf.Sin(t * 15), k = (1 - hp) * (0.55f + 0.25f * Mathf.Sin(t * 20)) + _mtreme * 0.3f; brasa = new Color(k, k * 0.35f, k * 0.1f); _brilho.Poe(p, g * 1.3f, g * 1.3f, new Color(1, 0.62f, 0.25f, 0.8f)); var d = (_ma - _mp).normalized; for (int i = 6; i >= 0; i--) { float q = 1.1f + i * 0.95f + 0.2f * Mathf.Sin(t * 9 + i), s = Mathf.Max(0.4f, 2.1f - i * 0.24f) * (1 + 0.1f * Mathf.Sin(t * 11 + i)); _fogo.Poe(p + d * q, s, s, new Color32(255, 255, 255, 255), t * 2 + i); } _fogo.Poe(p + d * 0.4f, f, f, new Color32(255, 255, 255, 235), t * 3);
                _alvo.Poe(_mp + Vector3.up * 0.08f, 0.6f + 0.6f * u + 0.08f * Mathf.Sin(t * 8), Op(H("#ff7a3a"), 0.35f + 0.5f * u), t * 0.6f);
                if (u >= 1) { _me = "cratera"; _mt = 0; _met.position = _mp + Vector3.up * 0.3f; _met.localRotation = Eixo.XYZ(0.3f, 0, 0.2f); _met.localScale = Vector3.one * 1.1f; Solta(_mp + Vector3.up * 0.15f, 10, H("#ffb04a")); _ef.Estoura(_mp + Vector3.up * 0.5f, 50, H("#a08060")); _ef.Estoura(_mp + Vector3.up * 0.8f, 20, H("#ff8a3a")); _m.Treme(0.6f); Som?.Invoke("erro"); _mprox = (float)_e.ProximoMeteoro(Dado); Aviso?.Invoke("O meteoro caiu e abriu uma cratera!", "Toque no cristal dele para colher um pouco de mana antes que ele apague.", H("#ffb04a")); }
            }
            else { float fo = Mathf.Max(0, 1 - _mt / 20), f = 1.2f * fo + 0.2f * Mathf.Sin(t * 9) * fo; brasa = new Color(0.5f * fo, 0.15f * fo, 0.05f * fo); var p = _met.position; _alvo.Poe(_mp + Vector3.up * 0.08f, 1.3f, Op(H("#3a2a20"), 0.55f)); _brilho.Poe(p + Vector3.up * 0.4f, 3, 3, new Color(0.5f, 0.9f, 1, 0.7f * fo)); if (f > 0.02f) _fogo.Poe(p + Vector3.up * 0.9f, f, f, Op(Color.white, fo * fo), t * 2); if (_mt > 20) EscondeMeteoro(); }
            foreach (var x in _tMet) x.SetColor("_Emi", brasa);
        }
        bool TocaMeteoro(Vector2 p)
        {
            if (_me == "" || !Perto(_met.position, p, 70, out _)) return false; var q = _met.position; if (_me == "cratera") { double c = _e.ColheCratera(); Diz(F(c), p, "#9ff3ff"); _ef.Estoura(q, 24, H("#7fe3ff")); Som?.Invoke("cometa"); EscondeMeteoro(); AoGanhar?.Invoke(); return true; }
            _mv--; _mtreme = 1; _ef.Voa(_mago.PontaDoCajado, q, H("#ffd6a0"), 0.22f, null); _ef.Estoura(q, 8, H("#ffb04a")); Som?.Invoke("toque"); _m.Pulso = Mathf.Max(_m.Pulso, 1); double v = _e.BateNoMeteoro(); Diz(F(v), p + new Vector2((Random.value - 0.5f) * 30, 0), "#ffd6a0", -24, 20);
            if (_mv <= 0) { double b = _e.QuebraMeteoro(); _mprox = (float)_e.ProximoMeteoro(Dado); Diz("Meteoro quebrado! " + F(b), p, "#ffb04a", -54, 28); _ef.Estoura(q, 60, H("#ffb04a")); _ef.Estoura(q, 30, H("#7fe3ff")); Solta(q, 7, H("#ffb04a")); _m.Treme(0.4f); Som?.Invoke("circulo"); EscondeMeteoro(); } AoGanhar?.Invoke(); return true;
        }

        // ---------- Nós de Ley ----------
        readonly List<Ley> _leys = new List<Ley>(); float _yprox = 200; int _ligados;
        static string Dura(double s) { return s % 60 == 0 ? s / 60 + " min" : Numeros.Tempo(s); } string Por { get { return "+" + Math.Round(_e.PorLey * 100) + "%"; } }
        public bool BrotaLey()
        {
            Ley n = _leys.Find(x => x.Est == ""); if (n == null) { if (_leys.Count >= _e.MaxLeys) return false; _leys.Add(n = new Ley { Anel = new Chapa(_c, _raiz, 1.4f, 1.9f, 6), Desenho = new Placa(_c, _raiz, "ley"), Ph = Random.value * 6 }); } bool ok = false; var p = Vector3.zero; for (int i = 0; i < 6 && !ok; i++) { ok = Lugar(out p); if (ok) foreach (var o in _leys) if (o.Est != "" && Vector3.Distance(o.P, p) < 4) ok = false; } if (!ok) return false;
            n.P = p; n.Est = "espera"; n.T = (float)_e.EsperaLey; n.K = 0.01f; n.Giro = 0; Som?.Invoke("toque"); if (_e.Viu.leys == 0) Aviso?.Invoke("Um Nó de Ley brotou na clareira!", "Toque nele para ancorá-lo ao cajado: " + Por + " de produção por " + Dura(_e.DuraLey) + ".", H("#3fd6a8")); return true;
        }
        void Leys(float dt, float t, bool guerra, bool para)
        {
            if (!guerra && !para && _e.E.toques >= 300 && (_yprox -= dt) <= 0) { _yprox = 150 + Random.value * 120; BrotaLey(); } int on = 0; var ponta = _mago.PontaDoCajado;
            foreach (var n in _leys)
            {
                if (n.Est == "") continue; n.T -= dt; bool li = n.Est == "ligado"; float y, op = 0.9f, giro;
                if (li) { on++; n.K = Mathf.Min(1, n.K + dt * 2); y = 2.3f + 0.15f * Mathf.Sin(t * 3 + n.Ph); n.Giro += dt * 1.5f; giro = n.Giro; n.Anda += dt * 0.8f; if (n.T <= 0) { n.Est = "some"; on--; Aviso?.Invoke("Um Nó de Ley se desfez", "Outro deve brotar na clareira daqui a pouco.", H("#3fd6a8")); } }
                else { y = 1.8f + 0.25f * Mathf.Sin(t * 2.5f + n.Ph); giro = 0.15f * Mathf.Sin(t * 2 + n.Ph); op = 0.5f + 0.35f * Mathf.Sin(t * 4 + n.Ph); if (n.Est == "espera") { n.K = Mathf.Min(1, n.K + dt * 2); if (n.T <= 0) n.Est = "some"; } else { n.K -= dt * 2; if (n.K <= 0.01f) { n.Est = ""; n.Anel.Some(); n.Desenho.Some(); continue; } } }
                n.Runa = n.P + Vector3.up * y * n.K; if (guerra) { n.Anel.Some(); n.Desenho.Some(); continue; } n.Anel.Poe(n.P + Vector3.up * 0.08f, n.K, Op(H(li ? "#ffd24a" : "#3fd6a8"), op), n.Anda); n.Desenho.Poe(_m.Cam, n.Runa, 2.1f * n.K, 2.1f * n.K, Color.white, giro); if (!li) continue;
                float k = Mathf.Min(1, n.T / 3), g = (0.7f + 0.3f * Mathf.Sin(t * 6 + n.Ph)) * k; Faixa(ponta, n.Runa, 0.16f * g, Op(H("#3fd6a8"), 0.6f * k), 0.12f); Faixa(ponta, n.Runa, 0.05f * g, Op(H("#f0fffa"), 0.95f * k), 0.12f);
                for (int i = 0; i < 4; i++) { float f = Mathf.Repeat(t * 0.5f + i / 4f, 1), a = i / 4f * 6.283f + t, s = 0.5f * (1 - f * 0.7f); _lascas.Poe(n.P + new Vector3(Mathf.Cos(a) * 0.9f * (1 - f), 0.3f + f * 3.2f, Mathf.Sin(a) * 0.9f * (1 - f)), s, s, Op(Color.white, 1 - f * f)); }
            }
            if (on != _ligados) { _ligados = on; _e.LigaLeys(on); }
        }
        bool TocaLey(Vector2 p)
        {
            Ley m = null; float md = 60; foreach (var n in _leys) if (n.Est == "espera" && Perto(n.Runa, p, md, out float d)) { m = n; md = d; } if (m == null) return false; m.Est = "ligado"; m.T = (float)_e.DuraLey; _e.AncoraLey(); _ef.Voa(_mago.PontaDoCajado, m.Runa, H("#b8fff0"), 0.35f, null); _ef.Estoura(m.Runa, 20, H("#3fd6a8")); _mago.Magia(); Som?.Invoke("melhoria"); Diz("Nó ancorado! " + Por + " por " + Dura(_e.DuraLey), p, "#b8fff0", -30, 24); AoGanhar?.Invoke(); return true;
        }
        /// <summary>Para as prévias: faz um acontecimento começar já.</summary>
        public void Agora(string que) { if (que.StartsWith("bau")) SoltaBau(que[3] - '0'); else if (que == "balao") { SoltaBalao(); _ls = 0.42f; } else if (que == "eco") ComecaEco(); else if (que == "fenda") AbreFenda(); else if (que == "meteoro") SoltaMeteoro(); else if (que == "ley") { BrotaLey(); BrotaLey(); if (_leys.Count > 0 && _leys[0].Est == "espera") { _leys[0].Est = "ligado"; _leys[0].T = 99; } } }
    }
}
