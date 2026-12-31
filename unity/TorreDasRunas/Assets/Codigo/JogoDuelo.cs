using UnityEngine;

namespace TorreDasRunas
{
    // Duelo Arcano
    public partial class Jogo
    {
        DueloNaTorre _due; bool _dueloAntes;
        void LigaDuelo(Transform mundo)
        {
            _due = new DueloNaTorre(_c, mundo, _m, _ef, _e, _mago); _due.AoAtacar = _som.DueloCarga; _due.AoChocar = () => { _som.DueloChoque(); _m.Treme(0.35f); }; _due.AoPerder = () => { _som.DueloFim(false); Salva(); };
            _due.AoVencer = (v, p) => { _som.DueloFim(true); _m.Treme(0.6f); Explode(p, Amarelo, 1.25f); var q = Tela(p); _i.Premio("Duelo vencido! +" + Numeros.Fmt(v), q.z > 0 ? (Vector2)q : new Vector2(300, 300)); FezParaOGigante("duelo"); Salva(); _i.Atualiza(); };
        }
        void PassoDoDuelo(float dt)
        {
            _due.Passo(dt, _t, _b.Ativa, _i.TemJanela || _treino != null || _m.Lago || _rei.Foco != "" || _m.Arrastando || _m.EhNoite || _m.Falta < 36, _i.Largura, _i.Altura, _i.Escala);
            bool d = _due.NaTela && !_b.Ativa; if (d) { _mago.Luta = true; _mago.Mira = _due.Mira; } else if (_dueloAntes && !_b.Ativa) _mago.Luta = false; _dueloAntes = d; _i.PlacaDoDuelo(d, _due.Lutando, _due.Falta, _due.Choque, _e.E.rival + 1); _som.DueloRaio(_due.Lutando && !_b.Ativa, _due.Choque, dt);
        }
    }
}
