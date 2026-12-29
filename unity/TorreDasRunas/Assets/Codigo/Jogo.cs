using System;
using System.IO;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Liga tudo. Nasce sozinho quando o jogo abre: a cena do Unity pode estar vazia.</summary>
    public class Jogo : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Comeca() { foreach (var c in Camera.allCameras) c.gameObject.SetActive(false); var g = new GameObject("Torre das Runas"); DontDestroyOnLoad(g); g.AddComponent<Jogo>(); }

        Economia _e; Cena _c; Mundo _m; Mago _mago; Moradores _mor; Efeitos _ef; Som _som; Interface _i; float _t, _tNumeros, _tSalva; int _circulo; bool _pronto; readonly float[] _toques = new float[20]; int _it; string _foto; float _fotoEm;
        string Arquivo { get { return Path.Combine(Application.persistentDataPath, "progresso.json"); } }
        static long Agora { get { return DateTimeOffset.UtcNow.ToUnixTimeSeconds(); } }

        void Awake()
        {
            QualitySettings.vSyncCount = 1; QualitySettings.antiAliasing = 4; QualitySettings.shadows = ShadowQuality.Disable; QualitySettings.anisotropicFiltering = AnisotropicFiltering.Enable; Application.runInBackground = true;
            for (int i = 0; i < _toques.Length; i++) _toques[i] = -9; var a = Environment.GetCommandLineArgs(); for (int i = 0; i < a.Length - 1; i++) if (a[i] == "-foto") _foto = a[i + 1];
            var d = JsonUtility.FromJson<Dados>(Resources.Load<TextAsset>("dados").text); _e = new Economia(d, _foto != null ? Exemplo(d) : Le()); double fora = _foto != null || _e.E.salvoEm <= 0 ? 0 : Math.Max(0, Agora - _e.E.salvoEm), ganho = _e.Fora(fora);
            _c = new Cena(); var mundo = new GameObject("Mundo").transform; mundo.SetParent(transform, false); _m = new Mundo(_c, mundo); _ef = new Efeitos(_c, mundo); _mago = new Mago(_c, mundo); _mor = new Moradores(_c, mundo, d, _ef, _m); _som = new Som(gameObject) { Ligado = PlayerPrefs.GetInt("som", 1) == 1 }; _circulo = _e.Circulo;
            _i = new Interface(gameObject, _e) { AoTocar = Toque, AoArrastar = _m.Gira, AoZoom = _m.Zoom, ZoomAtual = () => _m.ZoomAlvo, AoComprarFamiliar = Invoca, AoComprarMelhoria = Melhora, AoDespertar = Desperta, SomLigado = () => _som.Ligado, AoSom = () => { _som.Ligado = !_som.Ligado; PlayerPrefs.SetInt("som", _som.Ligado ? 1 : 0); }, AoRecomecar = Recomeca, AoSair = () => { Salva(); Application.Quit(); } };
            if (ganho > 0) _i.Volta(ganho, fora); _i.Atualiza();
        }
        void Update()
        {
            float dt = Mathf.Min(0.1f, Time.unscaledDeltaTime); _t += dt; _e.Ganhar(_e.ManaPorSegundo * Time.unscaledDeltaTime); int c = _e.Circulo;
            if (c > _circulo && _pronto) { _som.Circulo(); _m.Pulso = 1.5f; _ef.Estoura(_m.Cristal.position, 60, new Color(1, 0.84f, 0.42f)); } _circulo = c;
            _m.Arrastando = _i.Arrastando; _m.Passo(dt, _t, c, _i.Largura, _i.Altura, !_pronto); if (!_pronto) { _pronto = true; _mor.Mostra(_e.E.familiares, false); }
            _mago.Passo(dt, _t, _m); _mor.Passo(dt, _t); _ef.Passo(dt, _m.Cam); _i.Passo(dt);
            _tNumeros += dt; if (_tNumeros > 0.15f) { _tNumeros = 0; _i.Atualiza(); _i.Hora(_m.EhNoite, _m.Falta); } _tSalva += dt; if (_tSalva > 10) { _tSalva = 0; Salva(); }
            if (_foto != null) { _fotoEm += dt; if (_fotoEm > 4 && _fotoEm < 90) { ScreenCapture.CaptureScreenshot(_foto); _fotoEm = 100; } if (_fotoEm > 102) Application.Quit(); }
        }

        // tudo vem do cajado: o toque carrega o cristal, a compra sai em forma de orbe de mana
        void Toque(Vector2 p)
        {
            float agora = Time.unscaledTime; if (agora - _toques[_it] < 1) return; _toques[_it] = agora; _it = (_it + 1) % _toques.Length; // até 20 toques por segundo
            double v = _e.Tocar(agora); _m.Pulso = 1; _som.Toque(); _ef.Estoura(_m.Cristal.position, 6, new Color(0.62f, 0.95f, 0.9f)); _i.Flutua("+" + Numeros.Fmt2(v), p);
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
        void Desperta() { if (!_e.Despertar()) return; _som.Despertar(); _m.Pulso = 1.5f; for (int k = 0; k < 6; k++) _ef.Estoura(new Vector3(0, _m.TH * (k + 1) / 6f, 0), 30, new Color(0.75f, 0.6f, 1)); _mor.Mostra(_e.E.familiares, false); _circulo = _e.Circulo; Salva(); _i.Atualiza(); }
        void Recomeca() { _e.Usar(new Estado()); _mor.Mostra(_e.E.familiares, false); _circulo = 0; Salva(); _i.Atualiza(); }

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
