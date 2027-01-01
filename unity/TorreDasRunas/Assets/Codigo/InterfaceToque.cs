using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>O que se sente ao apertar: o botão afunda e clareia, solta com um pulinho, e faíscas saem do dedo. As telas novas entram deslizando.</summary>
    public partial class Interface
    {
        class Aperto { public VisualElement E, Luz; public float T, Pula = -1; public bool Solto; }
        struct Estalo { public Vector2 P; public float T, Giro; }
        readonly List<Aperto> _apertos = new List<Aperto>(); readonly List<Estalo> _estalos = new List<Estalo>(); readonly List<KeyValuePair<float, Action>> _depois = new List<KeyValuePair<float, Action>>(); VisualElement _faiscas; float _entraT = 1; bool _entraVolta;

        /// <summary>Toque com efeito de apertar. "espera": segundos até agir. "gesto": a animação do desenho, que só toca quando o mouse passa por cima.</summary>
        void Clica(VisualElement e, Action a, float espera = 0, Func<Gesto> gesto = null)
        {
            e.RegisterCallback<PointerDownEvent>(ev => { if (ev.button <= 0) Afunda(e); }); e.RegisterCallback<PointerUpEvent>(ev => Solta(e)); e.RegisterCallback<PointerLeaveEvent>(ev => Solta(e)); e.RegisterCallback<PointerCancelEvent>(ev => Solta(e));
            if (gesto != null) { Gesto g = null; e.RegisterCallback<PointerEnterEvent>(ev => g = gesto()); e.RegisterCallback<PointerLeaveEvent>(ev => { if (g != null) g.Sob = false; }); }
            e.RegisterCallback<ClickEvent>(ev => { ev.StopPropagation(); Estala(ev.position); if (espera > 0 && !Opc.calmo) { if (_depois.Count == 0) _depois.Add(new KeyValuePair<float, Action>(espera, a)); } else a(); });
        }
        /// <summary>Toque sem efeito, para fundos de tela inteira.</summary>
        static void ClicaFundo(VisualElement e, Action a) { e.RegisterCallback<ClickEvent>(ev => { ev.StopPropagation(); a(); }); }
        void Afunda(VisualElement e)
        {
            var x = _apertos.Find(q => q.E == e); if (x == null) { x = new Aperto { E = e }; _apertos.Add(x); var l = x.Luz = Ignora(Solto(e, 0, 0, 0, 0)); l.style.backgroundColor = Color.white; l.style.opacity = 0; Raio(l, 9); } x.T = 0; x.Pula = -1; x.Solto = false;
        }
        void Solta(VisualElement e) { var x = _apertos.Find(q => q.E == e); if (x != null) x.Solto = true; }
        void Estala(Vector2 p) { if (Opc.calmo) return; _estalos.Add(new Estalo { P = p, Giro = UnityEngine.Random.value * 6.28f }); _faiscas.BringToFront(); Ve(_faiscas, true); }
        void MontaToque() { _faiscas = Ignora(Solto(_raiz, 0, 0, 0, 0)); _faiscas.generateVisualContent += PintaEstalos; Ve(_faiscas, false); }
        void Desliza(bool volta) { if (Opc.calmo) return; _entraT = 0; _entraVolta = volta; PoeEntrada(); }
        void PoeEntrada() { float k = 1 - (1 - _entraT) * (1 - _entraT) * (1 - _entraT); var c = _lista.contentContainer; c.style.opacity = k; c.style.translate = new Translate((_entraVolta ? -26 : 26) * (1 - k), 0); }

        void PassoDoToque(float dt)
        {
            for (int i = _depois.Count - 1; i >= 0; i--) { float t = _depois[i].Key - dt; var a = _depois[i].Value; if (t > 0) _depois[i] = new KeyValuePair<float, Action>(t, a); else { _depois.RemoveAt(i); a(); } }
            if (_entraT < 1) { _entraT = Mathf.Min(1, _entraT + dt / 0.2f); PoeEntrada(); }
            for (int i = _apertos.Count - 1; i >= 0; i--)
            {
                // desce rápido; ao soltar, passa um pouco do tamanho e volta
                var x = _apertos[i]; x.T += dt; if (x.Pula < 0 && ((x.Solto && x.T > 0.07f) || x.T > 1.2f)) x.Pula = 0; float g, y, luz;
                if (x.Pula < 0) { float k = Mathf.Clamp01(x.T / 0.06f); g = 1 - 0.08f * k; y = 3 * k; luz = 0.28f * k; }
                else { x.Pula += dt; float k = Mathf.Clamp01(x.Pula / 0.3f); g = 1 - 0.08f * Mathf.Cos(k * Mathf.PI * 2.5f) * (1 - k) * (1 - k * 0.35f); y = 3 * Mathf.Max(0, 1 - k * 4); luz = 0.28f * Mathf.Max(0, 1 - k * 2.2f); if (k >= 1) { x.E.style.scale = new Scale(Vector3.one); x.E.style.translate = new Translate(0, 0); x.Luz.RemoveFromHierarchy(); _apertos.RemoveAt(i); continue; } }
                if (Opc.calmo) { g = 1; y = 0; } x.E.style.scale = new Scale(new Vector3(g, g, 1)); x.E.style.translate = new Translate(0, y); x.Luz.style.opacity = luz;
            }
            if (_estalos.Count == 0) return; for (int i = _estalos.Count - 1; i >= 0; i--) { var s = _estalos[i]; s.T += dt / 0.42f; if (s.T >= 1) _estalos.RemoveAt(i); else _estalos[i] = s; } _faiscas.MarkDirtyRepaint(); if (_estalos.Count == 0) Ve(_faiscas, false);
        }
        void PintaEstalos(MeshGenerationContext c)
        {
            var p = c.painter2D; foreach (var s in _estalos)
            {
                float k = s.T, d = 1 - (1 - k) * (1 - k), f = 1 - k; var anel = H("#fff1c8"); anel.a = 0.9f * f; p.strokeColor = anel; p.lineWidth = 1 + 5 * f; p.BeginPath(); p.Arc(s.P, 6 + 24 * d, Angle.Degrees(0), Angle.Degrees(360)); p.Stroke();
                for (int i = 0; i < 7; i++) { float a = s.Giro + i * 0.898f; Estrela(c, s.P + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * (12 + (24 + i % 3 * 8) * d), 9 * f + 0.5f, i % 3 == 0 ? H("#8fe8ff") : i % 3 == 1 ? H("#ffe27a") : H("#ffb0d8")); }
            }
        }

        /// <summary>Relevo de botão: a parte de cima clara e a de baixo escura, como uma peça de verdade.</summary>
        static void Relevo(VisualElement e, float raio = 9) { var l = Ignora(new VisualElement()); l.style.position = Position.Absolute; l.style.left = l.style.right = 2; l.style.top = 1; l.style.height = Length.Percent(42); l.style.backgroundColor = new Color(1, 1, 1, 0.2f); Raio(l, raio - 1); var b = Ignora(new VisualElement()); b.style.position = Position.Absolute; b.style.left = b.style.right = b.style.top = b.style.bottom = 0; b.style.borderBottomWidth = 4; b.style.borderBottomColor = new Color(0.03f, 0.02f, 0.12f, 0.24f); Raio(b, raio); /* beira inteira, e não uma tira: a tira deixava os cantos de baixo falhados */ e.Insert(0, b); e.Insert(0, l); }
    }
}
