using UnityEngine;

namespace TorreDasRunas
{
    // Expansão do Castelo, Forja do Cajado e Fusão de Runas
    public partial class Jogo
    {
        CasteloNoMundo _cas; ForjaNaTorre _forja;
        void LigaCastelo()
        {
            _forja = new ForjaNaTorre(_c, _mago, _ef, _e); _e.Lutando = () => _b.Ativa;
            _cas.AoMexer = r => { _som.Invocacao(); _mago.Magia(); _m.Pulso = 1.5f; _ef.Estoura(_mago.PontaDoCajado, 30, Lilas); _g.AneisDoCastelo(r); _mor.Mostra(_e.E.familiares, true); };
            _cas.AoErguer = () => _som.Batalha("abateChefe");
            _i.AoExpandir = () => { if (!_e.Expandir()) return; _som.Circulo(); Salva(); _i.Atualiza(); };
            _i.AoForjar = k => { if (!_e.Forjar(k)) return; _som.Circulo(); _mago.Magia(); _m.Pulso = 1; _forja.Forjou(k); Salva(); _i.Atualiza(); };
            _i.AoFundir = q => { if (_e.Pedras[q] >= 6) _som.Circulo(); else _som.Melhoria(); _forja.Fundiu(q); Salva(); };
            _e.AoCairPedra = q => { _i.CaiuPedra(q); _i.Flutua("Pedra Rúnica!", Tela(_mago.T.TransformPoint(new Vector3(0, 3.7f, 0))), new Color(0.71f, 0.61f, 1), 22); _ef.Estoura(_m.Cristal.position, 14, Lilas); };
        }
        void PassoDoCastelo(float dt) { _cas.Passo(dt); _forja.Passo(dt, _t, _b.Ativa, _m.Cam); }
    }
}
