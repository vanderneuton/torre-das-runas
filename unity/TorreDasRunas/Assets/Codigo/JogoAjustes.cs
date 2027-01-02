using System;
using System.IO;
using System.IO.Compression;
using System.Text;
using UnityEngine;

namespace TorreDasRunas
{
    // Configurações: qualidade, quadros por segundo, cópia de segurança e ferramentas de teste
    public partial class Jogo
    {
        float _lento; int _baixou;
        void LigaAjustes()
        {
            try { var s = PlayerPrefs.GetString("opcoes", ""); if (s != "") _i.Opc = JsonUtility.FromJson<OpcoesDoJogo>(s) ?? new OpcoesDoJogo(); } catch (Exception) { _i.Opc = new OpcoesDoJogo(); }
            Aplica(); _i.AoOpcoes = () => { _baixou = 0; _lento = 0; Aplica(); GuardaOpcoes(); }; _i.AoCopiar = Copia; _i.AoRestaurar = Restaura; _i.AoTestar = Ferramenta;
        }
        void GuardaOpcoes() { PlayerPrefs.SetString("opcoes", JsonUtility.ToJson(_i.Opc)); PlayerPrefs.Save(); }
        void Aplica() { var o = _i.Opc; int n = Mathf.Clamp(o.qualidade + _baixou, 0, 2); QualitySettings.antiAliasing = n == 0 ? 4 : n == 1 ? 2 : 0; Brilhos.Ligado = n < 2; QualitySettings.vSyncCount = o.trinta ? 0 : 1; Application.targetFrameRate = o.trinta ? 30 : -1; }
        // nitidez automática: se ficar uns segundos abaixo de 40 quadros, baixa um degrau
        void PassoDosAjustes(float dt)
        {
            if (!_i.Opc.automatica || _i.Opc.qualidade + _baixou >= 2 || !_pronto) return; bool pesado = Time.unscaledDeltaTime > (_i.Opc.trinta ? 1 / 24f : 1 / 40f); _lento = Mathf.Max(0, _lento + (pesado ? dt : -dt)); if (_lento > 5) { _lento = 0; _baixou++; Aplica(); }
        }
        void Copia()
        {
            Salva(); using (var m = new MemoryStream()) { using (var z = new GZipStream(m, System.IO.Compression.CompressionLevel.Optimal, true)) { var b = Encoding.UTF8.GetBytes(JsonUtility.ToJson(_e.E)); z.Write(b, 0, b.Length); } GUIUtility.systemCopyBuffer = "TORRE1" + Convert.ToBase64String(m.ToArray()); }
            _i.Opc.copia = Agora; GuardaOpcoes();
        }
        /// <summary>Lê o código copiado. Devolve o que deu errado, ou nada.</summary>
        string Restaura()
        {
            string s = (GUIUtility.systemCopyBuffer ?? "").Trim(); if (!s.StartsWith("TORRE1", StringComparison.Ordinal)) return "Não achei um código de cópia. Copie o código guardado e tente de novo."; Estado e;
            try { using (var m = new MemoryStream(Convert.FromBase64String(s.Substring(6)))) using (var z = new GZipStream(m, CompressionMode.Decompress)) using (var r = new StreamReader(z, Encoding.UTF8)) e = JsonUtility.FromJson<Estado>(r.ReadToEnd()); if (e == null || double.IsNaN(e.mana)) return "O código está incompleto. Copie de novo, inteiro."; } catch (Exception) { return "O código está incompleto. Copie de novo, inteiro."; }
            Salva(); try { if (File.Exists(Arquivo)) File.Copy(Arquivo, Arquivo + ".antes-da-copia", true); } catch (Exception x) { Debug.LogWarning(x.Message); }
            SaiDaCasa(); SaiDoLago(); SaiDoReino(); _b.Cancela(); _g.Cancela(); _e.Usar(e); _b.Cancela(); _mor.Mostra(_e.E.familiares, false); _circulo = _e.Circulo; Salva(); _i.Atualiza(); return "";
        }
        void Ferramenta(string id)
        {
            switch (id)
            {
                case "m3": _e.Ganhar(1e3); break; case "m6": _e.Ganhar(1e6); break; case "m9": _e.Ganhar(1e9); break; case "x10": _e.Ganhar(Math.Max(1000, _e.E.mana * 9)); break; case "sh": _e.E.fragmentos += 100; break;
                case "rel": _e.AchaReliquia(true, () => UnityEngine.Random.value, out _); _e.E.reliquiaNova = true; break; case "clk": _e.E.toques += 500; break; case "cmt": if (!_i.TemCometa) _i.SoltaCometa(); break; case "mer": _merVolta = 0; break; case "rain": _e.ComecaChuva(); _som.Cometa(); break; case "due": _due.Forca = true; break; case "noi": if (!_m.EhNoite) { _chamou = true; _m.ChamaNoite(); } break;
            }
            _i.Atualiza();
        }
    }
}
