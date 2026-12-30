using UnityEngine;

namespace TorreDasRunas
{
    public partial class Jogo
    {
        // ---------- de perto da casa de um familiar ----------
        int _casa = -1;
        void VeCasa(int i)
        {
            if (_b.Ativa || _treino != null || _rei.Cerco || _rei.Obra || _due.Estado != "" || !_mor.TemCasa(i)) return; _som.Toque(); if (_casa == i) { SaiDaCasa(); return; }
            SaiDoLago(); SaiDoReino(); _casa = i; _mor.CameraDaCasa(i); _i.NaCasa(i); _i.Atualiza();
        }
        void SaiDaCasa() { if (_casa < 0) return; _casa = _mor.Vista = -1; _m.Afasta(); _i.NaCasa(-1); _i.Atualiza(); }
        bool TocaCasa(Vector2 p)
        {
            int qual = _mor.Perto(p, Tela, Tapado); if (qual < 0 || NaTorre(p)) return false; VeCasa(qual); return _casa == qual;
        }
        /// <summary>De perto, o toque faz o familiar pular de alegria.</summary>
        void TocaNaCasa(Vector2 p) { var q = _mor.Alegra(_casa, p, Tela); if (q == null) return; _som.Nota(UnityEngine.Random.Range(1, 9)); _ef.Estoura(q.Value, 14, Moradores.Cor(_e.D.familiares[_casa])); }
        void PassoDasCasas() { if (_casa >= 0 && (_b.Ativa || _treino != null || _m.Lago || _due.Estado != "" || _rei.Foco != "" || !_mor.TemCasa(_casa))) SaiDaCasa(); }
    }
}
