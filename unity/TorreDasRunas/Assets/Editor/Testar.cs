using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Text;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace TorreDasRunas.Editor
{
    /// <summary>Menu "Testar uma horda": joga sozinho uma horda com chefe e uma Lua de Sangue, e guarda fotos, fluidez e erros em Logs/Teste. O progresso salvo não muda.</summary>
    public static class Testar
    {
        const string Chave = "torre-teste", Pasta = "Logs/Teste"; const BindingFlags Tudo = BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public;
        static readonly StringBuilder _texto = new StringBuilder(); static readonly Dictionary<string, int> _erros = new Dictionary<string, int>();
        static readonly List<float> _dia = new List<float>(), _luta = new List<float>(); static Jogo _j; static Economia _e; static Batalha _b; static Mundo _m; static Interface _i;
        static int _quadro, _parte, _foto, _feitico, _rodada; static float _t, _tb, _fim, _proxima, _toque; static bool _acaba;

        // deixar um arquivo "comecar" em Logs/Teste faz o mesmo que o menu, com o Unity atrás das outras janelas
        [InitializeOnLoadMethod] static void Espera() { EditorApplication.update -= Olha; EditorApplication.update += Olha; }
        static double _olhou; static void Olha()
        {
            if (EditorApplication.timeSinceStartup - _olhou < 1) return; _olhou = EditorApplication.timeSinceStartup; string f = Pasta + "/comecar"; if (EditorApplication.isPlayingOrWillChangePlaymode || EditorApplication.isCompiling || EditorApplication.isUpdating || !File.Exists(f)) return;
            if (!SessionState.GetBool(Chave + "-novo", false)) { SessionState.SetBool(Chave + "-novo", true); AssetDatabase.Refresh(); return; } SessionState.SetBool(Chave + "-novo", false); File.Delete(f); if (!EditorUtility.scriptCompilationFailed) Comeca();
        }

        [MenuItem("Torre das Runas/Testar uma horda")]
        static void Comeca() { if (EditorApplication.isPlaying) return; SessionState.SetBool(Chave, true); EditorSceneManager.OpenScene("Assets/Jogo.unity"); EditorApplication.isPlaying = true; }

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        static void Liga()
        {
            Jogo.Teste = SessionState.GetBool(Chave, false); if (!Jogo.Teste) return; SessionState.SetBool(Chave, false); Directory.CreateDirectory(Pasta);
            _texto.Clear(); _erros.Clear(); _dia.Clear(); _luta.Clear(); _j = null; _quadro = _parte = _foto = _feitico = _rodada = 0; _nome = ""; _quando = _t = _tb = _fim = _proxima = _toque = 0; _acaba = false;
            Application.logMessageReceived += Erro; EditorApplication.update += Passo; EditorApplication.playModeStateChanged += Muda;
        }
        static void Erro(string m, string pilha, LogType t) { if (t == LogType.Log) return; string k = t + ": " + m + "\n" + pilha; _erros.TryGetValue(k, out int n); _erros[k] = n + 1; }
        static void Muda(PlayModeStateChange s) { if (s != PlayModeStateChange.ExitingPlayMode) return; Application.logMessageReceived -= Erro; EditorApplication.update -= Passo; EditorApplication.playModeStateChanged -= Muda; Escreve(); Jogo.Teste = false; }
        static T Pega<T>(object o, string nome) { return (T)o.GetType().GetField(nome, Tudo).GetValue(o); }
        static void Foto(string nome) { ScreenCapture.CaptureScreenshot(Pasta + "/" + (++_foto).ToString("00") + "-" + nome + ".png"); Diz("foto " + nome); }
        static void Diz(string s) { _texto.AppendLine(_t.ToString("0.0") + " s: " + s); }

        static void Passo()
        {
            if (!EditorApplication.isPlaying || Time.frameCount == _quadro) return; _quadro = Time.frameCount; float dt = Time.unscaledDeltaTime; _t += dt;
            try
            {
                if (_j == null) { _j = UnityEngine.Object.FindAnyObjectByType<Jogo>(); if (_j == null) return; _e = Pega<Economia>(_j, "_e"); _b = Pega<Batalha>(_j, "_b"); _m = Pega<Mundo>(_j, "_m"); _i = Pega<Interface>(_j, "_i"); Diz("tela " + Screen.width + "x" + Screen.height + ", " + SystemInfo.graphicsDeviceName); }
                if (_t > 260) _acaba = true; if (_acaba) { EditorApplication.isPlaying = false; return; }
                if (_parte == 0 && _t > 4) _dia.Add(dt);
                if (_parte == 0 && _t > 8) { Foto("dia"); _parte = 1; Prepara(25, 8); }
                else if (_parte == 1 && _t > 9) { _m.ChamaNoite(); _parte = 2; _tb = _t; }
                else if (_parte == 2 && _b.Ativa) { _parte = 3; _tb = _t; _proxima = 5; Diz("horda " + _e.E.horda + (_b.Lua ? " com Lua de Sangue" : "") + ", " + _b.Total + " inimigos"); }
                else if (_parte == 2 && _t - _tb > 25) { Diz("ERRO: a horda não começou"); _acaba = true; }
                else if (_parte == 3) Luta(dt);
                else if (_parte == 4 && _t - _fim > 1.5f) { Foto("fim-da-horda"); _parte = 5; }
                else if (_parte == 5 && _t - _fim > 14) { Foto("depois"); if (_rodada++ == 0) { Prepara(30, 10); _e.E.luaEspera = 8; _parte = 1; } else _acaba = true; }
            }
            catch (Exception x) { Debug.LogException(x); _acaba = true; }
        }
        static void Prepara(int horda, int nivel)
        {
            _e.E.manaTorre = Economia.ManaDoCirculo(6); _e.E.horda = horda; _e.E.recorde = Math.Max(_e.E.recorde, horda); _e.E.fragmentos = 1e6; for (int i = 0; i < _e.E.arsenal.Length; i++) _e.E.arsenal[i] = nivel; for (int i = 0; i < _e.E.feiticos.Length; i++) _e.E.feiticos[i] = 3; _e.Usar(_e.E); _b.Cancela(); _i.Atualiza();
        }
        static void Luta(float dt)
        {
            float t = _t - _tb; if (t > 1) _luta.Add(dt);
            if (!_b.Ativa) { _fim = _t; _parte = 4; Diz("a horda acabou em " + t.ToString("0") + " s"); return; }
            if (t > _proxima && _feitico < 6) { int k = _feitico++; _proxima = t + 3; var alvo = _b.Inimigos.Find(e => e.Vivo); _b.Usa(k); if (_b.Mirando >= 0 && alvo != null) _b.Lanca(_b.Mirando, alvo.X, alvo.Z); EsperaFoto(0.55f, _e.D.feiticos[k].id); }
            if (_quando > 0 && _t > _quando) { _quando = 0; Foto(_nome); }
            if (_b.Golpe != null && _nome != "golpe" && _quando <= 0) EsperaFoto(1, "golpe");
            if (t > 60 && _t > _toque) { _toque = _t + 0.1f; foreach (var e in _b.Inimigos.ToArray()) if (e.Vivo) _b.Toca(e); }
            if (_rodada == 1 && _feitico == 6) { _feitico = 7; EsperaFoto(5, "lua-de-sangue"); }
        }
        static float _quando; static string _nome = ""; static void EsperaFoto(float s, string nome) { _quando = _t + s; _nome = nome; }
        static string Fluidez(List<float> l) { if (l.Count == 0) return "sem medida"; var v = l.ToArray(); Array.Sort(v); float soma = 0; foreach (var x in v) soma += x; return (l.Count / soma).ToString("0") + " quadros por segundo em média; o quadro mais lento de cada 100 levou " + (v[(int)(v.Length * 0.99f)] * 1000).ToString("0.0") + " ms; o pior, " + (v[v.Length - 1] * 1000).ToString("0.0") + " ms"; }
        static void Escreve()
        {
            _texto.AppendLine("de dia: " + Fluidez(_dia)); _texto.AppendLine("na horda: " + Fluidez(_luta)); _texto.AppendLine("erros e avisos: " + _erros.Count); foreach (var p in _erros) _texto.AppendLine(p.Value + "x " + p.Key);
            _texto.AppendLine("TERMINOU"); File.WriteAllText(Pasta + "/resultado.txt", _texto.ToString()); Debug.Log("Teste da horda: veja a pasta " + Pasta);
        }
    }
}
