using System.Threading.Tasks;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Toca a música da torre sem emendas: enquanto um acorde soa, o próximo é composto em segundo plano e marcado para entrar na hora certa.</summary>
    public class SomDaMusica
    {
        readonly AudioSource[] _s = new AudioSource[3]; readonly AudioClip[] _c = new AudioClip[3]; readonly Compositor _comp = new Compositor(System.Environment.TickCount); Task<Compositor.Trecho> _faz; int _i; double _quando; float _vol, _quer; bool _toca;
        public SomDaMusica(GameObject g) { for (int i = 0; i < 3; i++) { var s = _s[i] = g.AddComponent<AudioSource>(); s.playOnAwake = false; s.spatialBlend = 0; s.volume = 0; s.priority = 0; } }
        /// <summary>De 0 (sem música) a 1.</summary>
        public float Volume { get { return _quer; } set { _quer = Mathf.Clamp01(value); } }
        /// <summary>clima: "dia", "noite" ou "horda"; a troca acontece na virada do acorde.</summary>
        public void Passo(float dt, string clima)
        {
            _vol = Mathf.MoveTowards(_vol, _quer, Mathf.Min(dt, 0.1f) * 2); foreach (var s in _s) s.volume = _vol; double agora = AudioSettings.dspTime;
            if (_quer <= 0 && _vol <= 0) { if (_toca) { _toca = false; foreach (var s in _s) s.Stop(); } return; }
            if (!_toca) { _toca = true; _quando = agora + 0.3; } if (_faz == null) { if (_quando - agora < 1.5) _faz = Task.Run(() => _comp.Proximo(clima)); return; }
            if (!_faz.IsCompleted) return; if (_faz.IsFaulted) { Debug.LogException(_faz.Exception); _faz = null; _quer = 0; return; }
            var t = _faz.Result; _faz = null; if (_quando < agora + 0.05) _quando = agora + 0.05; var f = _s[_i]; f.Stop(); if (_c[_i] != null) Object.Destroy(_c[_i]); var c = _c[_i] = AudioClip.Create("música", t.Som.Length / 2, 2, Compositor.Taxa, false); c.SetData(t.Som, 0); f.clip = c; f.PlayScheduled(_quando); _quando += t.Dura; _i = (_i + 1) % 3;
        }
    }
}
