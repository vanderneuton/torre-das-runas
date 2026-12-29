using System;
using UnityEngine;

namespace TorreDasRunas
{
    // som e música: volumes guardados no aparelho, tecla M e o clima da música (dia, noite ou horda)
    public partial class Jogo
    {
        SomDaMusica _musica; bool _somOn = true, _semM; readonly int[] _vols = new int[3]; static readonly string[] NomeVol = { "volume", "volume musica", "volume efeitos" }; static readonly int[] VolFabrica = { 80, 50, 80 };
        void LigaSom()
        {
            _som = new Som(gameObject); _musica = new SomDaMusica(gameObject); _somOn = PlayerPrefs.GetInt("som", 1) == 1; for (int i = 0; i < 3; i++) _vols[i] = Mathf.Clamp(PlayerPrefs.GetInt(NomeVol[i], VolFabrica[i]), 0, 100); Volumes();
        }
        void Volumes() { float g = _somOn ? _vols[0] / 100f : 0; _musica.Volume = g * _vols[1] / 100f; _som.Volume = g * _vols[2] / 100f; }
        void TrocaSom() { _somOn = !_somOn; PlayerPrefs.SetInt("som", _somOn ? 1 : 0); Volumes(); }
        void MudaVolume(int q, int v, bool fim) { _vols[q] = v; Volumes(); if (!fim) return; PlayerPrefs.SetInt(NomeVol[q], v); if (q != 1) _som.Compra(); }
        void PassoDoSom()
        {
            _musica.Passo(Time.unscaledDeltaTime, _b.Ativa ? "horda" : _m.EhNoite ? "noite" : "dia"); if (_semM) return; try { if (Input.GetKeyDown(KeyCode.M)) { TrocaSom(); _i.SomMudou(); } } catch (InvalidOperationException) { _semM = true; }
        }
    }
}
