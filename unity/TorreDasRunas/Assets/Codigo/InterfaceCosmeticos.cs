using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // Aba Cosméticos: mantos do mago, pelagens e acessórios da raposa (só visual)
    public partial class Interface
    {
        public Action<DadoCosmetico> AoVestir; static readonly string[] RoupaNome = { "Mantos", "Pelagens", "Acessórios" }, RoupaSeus = { "Seus mantos", "Suas pelagens", "Seus acessórios" }; int _guarda; VisualElement _pontoCos; bool _roupaNova;
        static string Foto(DadoCosmetico c) { return "b_cos_" + c.tipo + "_" + c.id; }
        public void RoupaNova() { _roupaNova = true; Atualiza(); }
        string AssinaDasRoupas() { return "/" + _guarda + string.Join(",", _e.E.veste) + _e.E.roupas.Count; }
        void GuardaRoupa(int n) { _guarda = n; _assina = ""; _lista.scrollOffset = Vector2.zero; Quantias(); Atualiza(); }
        void MontaRoupas()
        {
            _roupaNova = false; var c = Caixa(new VisualElement(), H("#5a2440"), 14); c.style.flexShrink = 0; c.style.overflow = Overflow.Hidden; c.style.marginBottom = 10; _lista.Add(c);
            // o ateliê, com o mago e a raposa como estão agora
            var s = new VisualElement(); s.style.height = 190; s.style.flexShrink = 0; s.style.overflow = Overflow.Hidden; s.style.borderBottomWidth = 2; s.style.borderBottomColor = Tinta; s.Add(NoAtelie("b_atelie", 605, 190, -339, 0)); s.Add(NoAtelie(Foto(_e.Veste(0)), 112, 126, -62, 44)); s.Add(NoAtelie(Foto(_e.Veste(_guarda == 2 ? 2 : 1)), 78, 78, 32, 92)); c.Add(s);
            var usa = _e.Veste(_guarda); var t = Folga(new VisualElement(), 12, 9); t.Add(Centro(Texto("Usando agora", 13, Ouro))); t.Add(Centro(Titulo(usa.nome, 21, Creme))); c.Add(t);
            var tem = new List<DadoCosmetico>(); var falta = new List<DadoCosmetico>(); foreach (var r in _e.D.cosmeticos) if (r.tipo == _guarda) { if (_e.TemRoupa(r)) tem.Add(r); else if (Economia.MetaExiste(r.conta)) falta.Add(r); }
            Roupas(RoupaSeus[_guarda], tem); Roupas("Para conquistar", falta); var d = Centro(Texto("As roupas só mudam o visual e ficam com você mesmo depois do Despertar.", 14, Claro)); d.style.marginTop = 4; _lista.Add(d);
        }
        VisualElement NoAtelie(string nome, float w, float h, float x, float y) { var i = Imagem(nome, w, h); i.style.position = Position.Absolute; i.style.left = Length.Percent(50); i.style.marginLeft = x; i.style.top = y; return i; }
        void Roupas(string titulo, List<DadoCosmetico> l)
        {
            if (l.Count == 0) return; var t = Titulo(titulo, 17, Ouro); t.style.marginTop = 2; t.style.marginBottom = 8; _lista.Add(t); var g = Grade();
            foreach (var r in l)
            {
                var c = r; bool tem = _e.TemRoupa(r), on = _e.E.veste[r.tipo] == r.id; var cor = tem ? H(r.placa) : H("#565a78"); var x = Caixa(new VisualElement(), Color.Lerp(H("#10122a"), cor, 0.46f), 14); x.style.width = Length.Percent(48.5f); x.style.marginBottom = 10; x.style.overflow = Overflow.Hidden; x.style.flexShrink = 0; if (on) x.style.borderLeftColor = x.style.borderRightColor = x.style.borderTopColor = x.style.borderBottomColor = H("#8dffa8");
                var p = Meio(new VisualElement()); p.style.height = 138; p.style.flexShrink = 0; p.style.overflow = Overflow.Hidden; p.style.backgroundColor = cor; Raios(p, Color.Lerp(cor, Color.white, 0.16f)); p.style.borderBottomWidth = 2; p.style.borderBottomColor = Tinta; var f = Imagem(Foto(r), r.tipo == 0 ? 113 : 127, 127); if (r.tipo == 2) { p.style.justifyContent = Justify.FlexEnd; f.style.width = f.style.height = 132; } if (!tem) f.style.unityBackgroundImageTintColor = new Color(0.03f, 0.03f, 0.06f, 1); p.Add(f); x.Add(p);
                var b = Folga(new VisualElement(), 8, 8); b.style.flexGrow = 1; b.style.justifyContent = Justify.SpaceBetween; x.Add(b); b.Add(Centro(Titulo(r.nome, 16, Creme)));
                if (tem)
                {
                    var k = Meio(on ? new VisualElement() : Caixa(new VisualElement(), H("#8f5cf5"), 12)); if (on) { k.style.backgroundColor = new Color(0.02f, 0.024f, 0.047f, 0.5f); Raio(k, 12); } k.style.height = 40; k.style.marginTop = 7; k.Add(Titulo(on ? "Usando" : r.id == "none" ? "Tirar" : "Vestir", 17, on ? H("#8dffa8") : H("#fff1c8"))); b.Add(k); if (!on) Clica(x, () => AoVestir?.Invoke(c));
                }
                else
                {
                    var m = Centro(Texto(r.meta, 14, Claro)); m.style.marginTop = 4; b.Add(m); _e.FeitoDaMeta(r, out double de); if (de > 1) { var z = new VisualElement(); z.style.marginTop = 6; var cheia = Trilho(z, Botao); var n = Centro(Texto("", 14, Ouro)); n.style.marginTop = 3; z.Add(n); b.Add(z); _vivos.Add(() => { double fez = Math.Min(Math.Floor(_e.FeitoDaMeta(c, out double q)), q); cheia.style.width = Length.Percent((float)(fez / q) * 100); n.text = Numeros.Inteiro(fez) + " de " + Numeros.Inteiro(q); }); }
                }
                g.Add(x);
            }
        }
    }
}
