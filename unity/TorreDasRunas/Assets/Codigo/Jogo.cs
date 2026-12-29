using System;
using System.IO;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Liga tudo. Nasce sozinho quando o jogo abre: a cena do Unity pode estar vazia.</summary>
    public class Jogo : MonoBehaviour
    {
        /// <summary>Ligado pelo menu "Testar uma horda": joga com um progresso de exemplo e nunca mexe no progresso salvo.</summary>
        public static bool Teste;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Comeca() { foreach (var c in Camera.allCameras) c.gameObject.SetActive(false); var g = new GameObject("Torre das Runas"); DontDestroyOnLoad(g); g.AddComponent<Jogo>(); }

        Economia _e; Cena _c; Mundo _m; Mago _mago; Moradores _mor; Efeitos _ef; Batalha _b; Guerra _g; bool _semTeclas, _abertas; Som _som; Interface _i; float _t, _tNumeros, _tSalva; int _circulo; bool _pronto; readonly float[] _toques = new float[20]; int _it; string _foto; float _fotoEm;
        string Arquivo { get { return Path.Combine(Application.persistentDataPath, "progresso.json"); } }
        static long Agora { get { return DateTimeOffset.UtcNow.ToUnixTimeSeconds(); } }

        void Awake()
        {
            QualitySettings.vSyncCount = 1; QualitySettings.antiAliasing = 4; QualitySettings.shadows = ShadowQuality.Disable; QualitySettings.anisotropicFiltering = AnisotropicFiltering.Enable; Application.runInBackground = true;
            for (int i = 0; i < _toques.Length; i++) _toques[i] = -9; var a = Environment.GetCommandLineArgs(); for (int i = 0; i < a.Length - 1; i++) if (a[i] == "-foto") _foto = a[i + 1]; if (Teste) _foto = "";
            var d = JsonUtility.FromJson<Dados>(Resources.Load<TextAsset>("dados").text); _e = new Economia(d, _foto != null ? Exemplo(d) : Le()); double fora = _foto != null || _e.E.salvoEm <= 0 ? 0 : Math.Max(0, Agora - _e.E.salvoEm), ganho; Relogio(false); _e.PassaBonus(fora); ganho = _e.Fora(fora);
            _c = new Cena(); var mundo = new GameObject("Mundo").transform; mundo.SetParent(transform, false); _m = new Mundo(_c, mundo); _ef = new Efeitos(_c, mundo); _mago = new Mago(_c, mundo); _mor = new Moradores(_c, mundo, d, _ef, _m); _som = new Som(gameObject) { Ligado = PlayerPrefs.GetInt("som", 1) == 1 }; _circulo = _e.Circulo;
            _i = new Interface(gameObject, _e) { AoTocar = Toque, AoArrastar = _m.Gira, AoZoom = _m.Zoom, ZoomAtual = () => _m.ZoomAlvo, AoComprarFamiliar = Invoca, AoComprarMelhoria = Melhora, AoDespertar = Desperta, SomLigado = () => _som.Ligado, AoSom = () => { _som.Ligado = !_som.Ligado; PlayerPrefs.SetInt("som", _som.Ligado ? 1 : 0); }, AoRecomecar = Recomeca, AoSair = () => { Salva(); Application.Quit(); } };
            LigaBatalha(); LigaArvore(); LigaCeu(mundo); if (ganho > 0) _i.Volta(ganho, fora, _b.Fora(fora)); _i.Atualiza();
        }
        void Update()
        {
            float dt = Mathf.Min(0.1f, Time.unscaledDeltaTime); _t += dt; Relogio(_m.EhNoite); if (!_m.EhNoite) _dia += dt; PassoDoCeu(dt); if (!_b.Ativa) _e.Ganhar(_e.ManaPorSegundo * Time.unscaledDeltaTime); int c = _e.Circulo;
            if (c > _circulo && _pronto) { _som.Circulo(); _m.Pulso = 1.5f; _ef.Estoura(_m.Cristal.position, 60, new Color(1, 0.84f, 0.42f)); } _circulo = c;
            bool ab = _e.HordasAbertas; if (ab && !_abertas && _pronto) { _som.Invocacao(); _i.Faixa("As hordas despertaram!", "O escudo mágico agora protege o castelo. Os inimigos saem da mata à noite: prepare-se na aba Batalha.", new Color(0.5f, 0.89f, 0.83f)); } _abertas = ab;
            _m.Arrastando = _i.Arrastando; _m.Passo(dt, _t, c, _i.Largura, _i.Altura, !_pronto); if (!_pronto) { _pronto = true; _mor.Mostra(_e.E.familiares, false); }
            _mago.Passo(dt, _t, _m); _mor.Passo(dt, _t); _ef.Passo(dt, _m.Cam); _b.Passo(dt); _mor.Abrigo = _b.Ativa; _g.Passo(dt); Mira(); _i.Passo(dt);
            _e.Ajudantes(Time.unscaledDeltaTime, (i, n) => { if (_e.E.familiares[i] - n < 2) _mor.Mostra(_e.E.familiares, true); }, null, no => { _m.Pulso = Mathf.Max(_m.Pulso, 0.6f); }); if (_e.Descarga(Time.unscaledTime, _b.Ativa) > 0) { _m.Pulso = 1.5f; _ef.Estoura(_m.Cristal.position, 40, new Color(0.62f, 0.95f, 0.9f)); }
            _tNumeros += dt; if (_tNumeros > 0.15f) { _tNumeros = 0; _i.Atualiza(); _i.Hora(_m.EhNoite, _m.Falta); } _tSalva += dt; if (_tSalva > 10) { _tSalva = 0; Salva(); }
            if (_foto != null && !Teste) { _fotoEm += dt; if (_fotoEm > 4 && _fotoEm < 90) { ScreenCapture.CaptureScreenshot(_foto); _fotoEm = 100; } if (_fotoEm > 102) Application.Quit(); }
        }

        // tudo vem do cajado: o toque carrega o cristal, a compra sai em forma de orbe de mana
        void Toque(Vector2 p)
        {
            float agora = Time.unscaledTime; if (agora - _toques[_it] < 1) return; _toques[_it] = agora; _it = (_it + 1) % _toques.Length; // até 20 toques por segundo
            if (_b.Ativa) { TocaNaBatalha(p); return; }
            double v = _e.Tocar(agora); if (_e.Onda > 0) { _g.Onda(); _ef.Estoura(_m.Cristal.position, 30, new Color(0.5f, 0.89f, 1)); } _m.Pulso = 1; _som.Toque(); _ef.Estoura(_m.Cristal.position, 6, new Color(0.62f, 0.95f, 0.9f)); _i.Flutua("+" + Numeros.Fmt2(v), p);
        }
        void Invoca(int i, int n)
        {
            if (!_e.Comprar(i, n)) return; _som.Compra(); _mago.Magia(); _m.Pulso = Mathf.Max(_m.Pulso, 0.6f); var cor = Moradores.Cor(_e.D.familiares[i]); bool novo = _e.E.familiares[i] - n < 2; var lugar = _mor.Lugar(i);
            _ef.Voa(_mago.PontaDoCajado, lugar, cor, 0.9f, () => { _ef.Estoura(lugar, 12, cor); if (novo) { _som.Invocacao(); _mor.Mostra(_e.E.familiares, true); } }); _i.Atualiza();
        }
        void Melhora(DadoMelhoria m)
        {
            if (!_e.Comprar(m)) return; _som.Melhoria(); _mago.Magia(); _m.Pulso = 1; bool fam = m.gens != null && m.gens.Length > 0; var lugar = fam ? _mor.Lugar(_e.Indice(m.gens[0])) : _m.Cristal.position; var cor = fam ? Moradores.Cor(_e.D.familiares[_e.Indice(m.gens[0])]) : new Color(1, 0.84f, 0.42f);
            _ef.Voa(_mago.PontaDoCajado, lugar, cor, 0.8f, () => _ef.Estoura(lugar, 24, cor)); _i.Atualiza();
        }
        void Desperta() { if (_e.RunasAoDespertar <= 0) return; _b.Cancela(); _g.Cancela(); if (!_e.Despertar()) return; _b.Cancela(); _som.Despertar(); _m.Pulso = 1.5f; for (int k = 0; k < 6; k++) _ef.Estoura(new Vector3(0, _m.TH * (k + 1) / 6f, 0), 30, new Color(0.75f, 0.6f, 1)); _mor.Mostra(_e.E.familiares, false); _circulo = _e.Circulo; Salva(); _i.Atualiza(); }
        void Recomeca() { _b.Cancela(); _g.Cancela(); _e.Usar(new Estado()); _b.Cancela(); _mor.Mostra(_e.E.familiares, false); _circulo = 0; Salva(); _i.Atualiza(); }

        // ---------- batalha: a horda chega quando anoitece ----------
        void LigaBatalha()
        {
            _b = new Batalha(_e); _g = new Guerra(_c, _m.Raiz, _m, _mago, _ef, _b, _e); _i.B = _b; _m.AoAnoitecer = () => { if (!_e.Tregua || _chamou) _b.Comeca(); _chamou = false; }; _m.AoAmanhecer = Amanhece; _i.Projeta = Projeta; _i.DaParaEsperar = () => _m.EhNoite ? _e.Tregua && !_b.Ativa : _m.Falta > 3; _i.AoEsperarNoite = () => { _chamou = true; if (_m.EhNoite) { if (_e.Tregua && !_b.Ativa) { _chamou = false; _b.Comeca(); } } else _m.ChamaNoite(); }; _i.AoUsarFeitico = _b.Usa;
            _i.AoComprarFeitico = i => { if (_e.ComprarFeitico(i)) Comprou(ColorUtility.TryParseHtmlString(_e.D.feiticos[i].cor, out var c) ? c : Color.white); }; _i.AoComprarArsenal = i => { if (_e.ComprarArsenal(i)) Comprou(ColorUtility.TryParseHtmlString(_e.D.arsenal[i].cor, out var c) ? c : Color.white); };
            _g.Toca = _som.Batalha; _g.Clarao = _i.Clarao; _g.Fala = (s, p, c) => { var q = Tela(p); if (q.z > 0) _i.Flutua(s, q, c, 18); }; _g.AoComecar = lua => { _i.ComecaHorda(lua); Salva(); };
            _g.AoAcharReliquia = (q, rar) => _achadas.Add(_e.D.reliquias[q].nome + " +" + rar.niveis);
            _g.AoVencer = (n, bonus, prox, lua) => { string rel = _achadas.Count == 0 ? "" : "\n" + (_achadas.Count == 1 ? "Relíquia: " : "Relíquias: ") + string.Join(", ", _achadas) + "."; _achadas.Clear(); _i.Faixa("Horda " + n + " vencida!", "+" + Numeros.Fmt(bonus) + " Fragmentos de bônus.\n" + (prox > n + 1 ? "As mais fracas fugiram: a próxima é a horda " + prox + "." : "A próxima é a horda " + prox + ".") + "\nSérie de " + _e.E.serie + (_e.E.serie == 1 ? " vitória" : " vitórias") + ": +" + Math.Round((_e.MultSerie - 1) * 100) + "% de mana." + rel, new Color(0.97f, 0.76f, 0.24f)); Salva(); };
            _g.AoPerder = mana => { _achadas.Clear(); _i.Faixa("O escudo caiu!", "Os inimigos levaram " + Numeros.Fmt(mana) + " de mana.\nVocê volta para a horda " + _e.E.horda + ".", new Color(1, 0.48f, 0.42f)); Salva(); };
            _g.AoGolpeAcertar = d => _i.Flutua("-" + Numeros.Fmt(d) + " de escudo", Projeta(0, 36, 0), new Color(1, 0.56f, 0.53f), 22); _g.AoGolpeAcabar = (e, defendeu, curou) => { if (defendeu) _i.Flutua("Defendido! Chefe tonto", _i.LugarDoGolpe(e), new Color(0.5f, 0.89f, 0.83f), 24); else if (curou) _i.Flutua("O Lich se curou", _i.LugarDoGolpe(e), new Color(0.5f, 0.89f, 1), 22); };
        }
        // ---------- cometas e Chuva de Mana ----------
        ChuvaDeMana _chuva; double _proxCometa = 35, _proxChuva;
        void LigaCeu(Transform mundo)
        {
            _chuva = new ChuvaDeMana(_c, mundo); _proxChuva = 300 + UnityEngine.Random.value * 240; _i.AoPegarCometa = p => { double v = _e.PegaCometa(UnityEngine.Random.value); _proxCometa = _e.ProximoCometa(UnityEngine.Random.value); _som.Cometa(); if (v > 0) _i.Premio("+" + Numeros.Fmt(v), p); else _m.Pulso = 1.5f; _i.Atualiza(); };
        }
        void PassoDoCeu(float dt)
        {
            _e.PassaBonus(Time.unscaledDeltaTime); if (!_i.TemCometa) { _proxCometa -= dt; if (_proxCometa <= 0 && !_b.Ativa) { _proxCometa = _e.ProximoCometa(UnityEngine.Random.value); _i.SoltaCometa(); } }
            _proxChuva -= dt; bool chove = _e.ChuvaFalta > 0; if (chove && (_b.Ativa || _m.EhNoite)) { _e.AcabaChuva(); chove = false; } else if (!chove && _proxChuva <= 0) { _proxChuva = 360 + UnityEngine.Random.value * 300; if (!_m.EhNoite && !_b.Ativa && _e.Circulo >= 1) { _e.ComecaChuva(); _som.Cometa(); } } _chuva.Passo(dt, chove, _m.Cam);
        }
        // ---------- árvore rúnica, caminho e trégua ----------
        bool _chamou; float _dia; readonly System.Collections.Generic.List<string> _achadas = new System.Collections.Generic.List<string>();
        void Relogio(bool noite) { _e.Noite = noite; _e.DiaDaSemana = (int)DateTime.Now.DayOfWeek; }
        static Color CorDe(string h) { return ColorUtility.TryParseHtmlString(h, out var c) ? c : Color.white; }
        void LigaArvore()
        {
            _i.AoAprender = (no, n) => { int k = 0; while (k < n && _e.Aprender(no)) k++; if (k == 0) return; Comprou(CorDe(no.cor)); _i.AtualizaArvore(); Salva(); }; _i.AoEscolher = no => { if (_e.Escolher(no)) { Comprou(CorDe(no.cor)); Salva(); } };
            _i.AoReembolsar = () => { if (_e.Reembolsar() > 0) { _som.Melhoria(); _i.Atualiza(); Salva(); } }; _i.AoMudarTregua = () => { _e.E.tregua = !_e.E.tregua; Salva(); }; _i.AoCaminho = id => { if (_b.Ativa || !_e.SeguirCaminho(id)) return; Comprou(CorDe(Array.Find(_e.D.caminhos, c => c.id == id).cor)); _som.Invocacao(); Salva(); };
        }
        void Comprou(Color cor) { _som.Melhoria(); _mago.Magia(); _m.Pulso = 1; _ef.Voa(_mago.PontaDoCajado, _m.Cristal.position, cor, 0.6f, () => _ef.Estoura(_m.Cristal.position, 24, cor)); _i.Atualiza(); }
        void Amanhece() { double v = _b.Amanhece(_dia); _dia = 0; if (v > 0 && _e.HordasAbertas) _ef.Estoura(_m.Cristal.position, 36, new Color(0.79f, 0.83f, 1)); }
        Vector3 Tela(Vector3 p) { var q = _m.Cam.WorldToScreenPoint(p); float s = _i.Escala; return new Vector3(q.x / s, (Screen.height - q.y) / s, q.z); }
        Vector3 Projeta(float x, float y, float z) { return Tela(Eixo.P(x, y, z)); }
        bool Chao(Vector2 p, out Vector3 q) { var r = _m.Cam.ScreenPointToRay(new Vector3(p.x * _i.Escala, Screen.height - p.y * _i.Escala, 0)); q = Vector3.zero; if (r.direction.y > -0.01f) return false; q = r.origin - r.direction * (r.origin.y / r.direction.y); return true; }
        void Mira()
        {
            if (_b.Ativa && !_semTeclas) try { for (int i = 0; i < _e.D.feiticos.Length; i++) if (Input.GetKeyDown(KeyCode.Alpha1 + i) || Input.GetKeyDown(KeyCode.Keypad1 + i)) _b.Usa(i); if (Input.GetKeyDown(KeyCode.Escape)) _b.Mirando = -1; } catch (InvalidOperationException) { _semTeclas = true; }
            Vector3 q = Vector3.zero; _g.Mira(_b.Ativa && _b.Mirando >= 0 && Chao(_i.Ponteiro, out q), q);
        }
        void TocaNaBatalha(Vector2 p)
        {
            if (_b.Mirando >= 0) { if (Chao(p, out var q)) _b.Lanca(_b.Mirando, q.x, -q.z); return; }
            if (_i.TocaGolpe(p)) { _som.Batalha("golpe"); return; } var e = _i.InimigoEm(p); if (e == null) { _i.Flutua("Sem mana durante a horda", p, new Color(0.78f, 0.81f, 0.9f), 16); return; }
            double d = _b.Toca(e); _som.Batalha("golpe"); _i.Flutua("-" + Numeros.Fmt(d), p, new Color(1, 0.88f, 0.5f), 20);
        }

        // ---------- progresso ----------
        Estado Le()
        {
            foreach (var f in new[] { Arquivo, Arquivo + ".antes" }) try { if (File.Exists(f)) { var e = JsonUtility.FromJson<Estado>(File.ReadAllText(f)); if (e != null && !double.IsNaN(e.mana)) return e; } } catch (Exception x) { Debug.LogWarning("Progresso ilegível em " + f + ": " + x.Message); }
            return new Estado();
        }
        void Salva()
        {
            if (_foto != null || _e == null) return; try { _e.E.salvoEm = Agora; string novo = Arquivo + ".novo"; File.WriteAllText(novo, JsonUtility.ToJson(_e.E)); if (File.Exists(Arquivo)) { File.Copy(Arquivo, Arquivo + ".antes", true); File.Delete(Arquivo); } File.Move(novo, Arquivo); } catch (Exception x) { Debug.LogWarning("Não consegui salvar: " + x.Message); }
        }
        void OnApplicationPause(bool p) { if (p) Salva(); }
        void OnApplicationQuit() { Salva(); }
        static Estado Exemplo(Dados d) { var e = new Estado { mana = 1e15, manaTorre = 2e15, manaTotal = 2e15, toques = 500, familiares = new int[d.familiares.Length] }; for (int i = 0; i < e.familiares.Length; i++) e.familiares[i] = 2; return e; }
    }
}
