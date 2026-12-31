using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    // A tela do Duelo Arcano: os dois magos frente a frente, o nível do rival (sobe a cada vitória sua), o tempo e quantos toques faltam
    public partial class Interface
    {
        VisualElement _duelo, _dueloCheia, _dueloFundo, _dueloMarca, _dueloEu, _dueloEle, _dueloRelogio; Label _dueloT, _dueloD, _dueloNivel, _dueloVit, _dueloMeu; bool _dueloVisto; int _dueloToques; float _dueloBate, _dueloFalta, _dueloTempo, _dueloX = 0.5f; static readonly Color AzulDuelo = H("#2f7fe0"), RubroDuelo = H("#d8344a");
        VisualElement Lutador(VisualElement pai, string foto, Color cor, bool direita, out Label nome, out Label sub, out VisualElement retrato)
        {
            var l = Ignora(new VisualElement()); l.style.flexDirection = direita ? FlexDirection.RowReverse : FlexDirection.Row; l.style.alignItems = Align.Center; l.style.flexGrow = l.style.flexShrink = 1; l.style.flexBasis = 0; pai.Add(l);
            var r = retrato = Ignora(Meio(Caixa(new VisualElement(), cor, 29))); r.style.width = r.style.height = 58; r.style.flexShrink = 0; r.style.overflow = Overflow.Hidden; r.style.borderLeftWidth = r.style.borderRightWidth = r.style.borderTopWidth = r.style.borderBottomWidth = 3; Raios(r, Color.Lerp(cor, Color.white, 0.22f)); var f = Icone(foto, 52, 0); r.Add(f); l.Add(r);
            var t = Ignora(new VisualElement()); t.style.marginLeft = t.style.marginRight = 8; t.style.flexShrink = 1; t.style.alignItems = direita ? Align.FlexEnd : Align.FlexStart; l.Add(t); t.Add(nome = Ignora(Titulo("", 15, CremeClaro))); t.Add(sub = Ignora(Titulo("", 14, Creme))); return l;
        }
        void MontaDuelo()
        {
            _duelo = Ignora(Caixa(new VisualElement(), H("#1b1a3a"), 18)); _duelo.style.position = Position.Absolute; _duelo.style.paddingLeft = _duelo.style.paddingRight = 10; _duelo.style.paddingTop = 8; _duelo.style.paddingBottom = 7; _duelo.style.borderLeftWidth = _duelo.style.borderRightWidth = _duelo.style.borderTopWidth = 3;
            var c = Ignora(Linha(_duelo)); Lutador(c, "b_cos_0_classico", AzulDuelo, false, out var eu, out _dueloMeu, out _dueloEu); eu.text = "Você"; _dueloMeu.style.color = H("#9fd2ff");
            var m = _dueloRelogio = Ignora(Meio(Caixa(new VisualElement(), Ouro, 13))); m.style.width = 62; m.style.height = 44; m.style.flexShrink = 0; m.Add(_dueloT = Ignora(Titulo("", 22, Tinta))); c.Add(m); Relevo(m, 11);
            Lutador(c, "i_av_rival", RubroDuelo, true, out var ele, out _dueloVit, out _dueloEle); ele.text = "Mago rival"; _dueloVit.style.color = H("#ffb0a8");
            var s = Ignora(Folga(new VisualElement(), 9, 0)); s.style.backgroundColor = Ouro; Raio(s, 8); s.style.alignSelf = Align.FlexEnd; s.style.marginTop = 2; s.Add(_dueloNivel = Ignora(Titulo("", 15, Tinta))); ele.parent.Insert(1, s);
            var b = Ignora(new VisualElement()); b.style.height = 24; b.style.marginTop = 7; _duelo.Add(b); _dueloFundo = Ignora(Caixa(new VisualElement(), RubroDuelo, 11)); _dueloFundo.style.position = Position.Absolute; _dueloFundo.style.left = _dueloFundo.style.right = _dueloFundo.style.top = _dueloFundo.style.bottom = 0; _dueloFundo.style.overflow = Overflow.Hidden; b.Add(_dueloFundo);
            _dueloCheia = Ignora(new VisualElement()); _dueloCheia.style.height = Length.Percent(100); _dueloFundo.Add(_dueloCheia); var luz = Ignora(Solto(_dueloFundo, 0, 0, 0, Livre)); luz.style.height = 7; luz.style.backgroundColor = new Color(1, 1, 1, 0.3f); _dueloMarca = Ignora(new VisualElement()); _dueloMarca.style.position = Position.Absolute; _dueloMarca.style.top = -9; _dueloMarca.style.width = _dueloMarca.style.height = 42; _dueloMarca.style.marginLeft = -21; _dueloMarca.generateVisualContent += PintaChoque; b.Add(_dueloMarca);
            _dueloD = Centro(Ignora(Titulo("", 16, CremeClaro))); _dueloD.style.marginTop = 6; _duelo.Add(_dueloD); Ve(_duelo, false); _raiz.Insert(_raiz.IndexOf(_livro), _duelo);
        }
        void PintaChoque(MeshGenerationContext c) { var m = new Vector2(21, 21); float g = _dueloTempo * 3; Pontas(c.painter2D, m, 21, 0.6f, 9, g, Tinta); Pontas(c.painter2D, m, 17.5f, 0.6f, 9, g, Ouro); Pontas(c.painter2D, m, 11, 0.55f, 9, -g, Color.white); }
        /// <summary>Conta um toque do duelo e faz o meu retrato pular.</summary>
        public void BateuNoDuelo() { _dueloToques++; _dueloBate = 1; }
        public void PlacaDoDuelo(bool ve, bool luta, float falta, float choque, int nivel)
        {
            if (ve != _dueloVisto) { _dueloVisto = ve; Ve(_duelo, ve); _cartaoCirculo.style.opacity = ve && _empe ? 0 : 1; if (ve) { _dueloToques = 0; _dueloBate = 0; _dueloX = 0.5f; _dueloFalta = 99; _dueloCheia.style.backgroundColor = RaioDoDuelo.CorDoMago(_e.E.caminho); Troca(_dueloEu[0], Foto(_e.Veste(0))); } } if (!ve) return;
            float w = _empe ? _wl - 20 : Mathf.Min(430, LivreL - 32), h = _empe ? 142 : 0; _duelo.style.width = w; _duelo.style.left = _empe ? 10 : Mathf.Min(LivreL - w - 12, Mathf.Max(LivreL / 2 - w / 2, _gigVe ? 290 : TemPlaca ? 236 : 12)); _duelo.style.top = _empe ? LivreA - h : LinhaDoMeio;
            float dt = Time.unscaledDeltaTime; _dueloTempo += dt; _dueloBate = Mathf.Max(0, _dueloBate - dt * 7); _dueloX = Mathf.Lerp(_dueloX, choque, Mathf.Min(1, dt * 14)); _dueloCheia.style.width = Length.Percent(_dueloX * 100); _dueloMarca.style.left = Length.Percent(_dueloX * 100); _dueloMarca.MarkDirtyRepaint();
            float g = 1 + 0.12f * _dueloBate, tremor = luta ? Mathf.Sin(_dueloTempo * 40) * _dueloBate * 5 : 0; _dueloEu.style.scale = new Scale(new Vector3(g, g, 1)); _dueloEle.style.rotate = new Rotate(Angle.Degrees(tremor)); float seg = Mathf.Ceil(Mathf.Max(0, falta)); if (luta && seg <= 5) { float q = 1 + 0.1f * (1 - (seg - falta)); _dueloRelogio.style.scale = new Scale(new Vector3(q, q, 1)); } else _dueloRelogio.style.scale = new Scale(Vector3.one);
            _dueloRelogio.style.backgroundColor = luta && seg <= 5 ? Pressa : Ouro; _dueloT.text = luta ? seg + "s" : "VS"; _dueloNivel.text = "Nível " + nivel; _dueloVit.text = nivel == 1 ? "Sem derrotas" : nivel - 1 + (nivel == 2 ? " derrota" : " derrotas"); _dueloMeu.text = Quantas(_dueloToques, "toque", "toques");
            int faltam = Mathf.Max(1, Mathf.CeilToInt((1 - choque) / (float)_e.EmpurraoDoDuelo - 0.001f)); _dueloD.text = !luta ? "Prepare-se para tocar!" : (faltam == 1 ? "Falta 1 toque!" : "Faltam " + faltam + " toques") + " para vencer";
        }
    }
}
