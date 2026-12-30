using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>Explosão de luz (vitórias e níveis novos) e a tela do fim da horda, com os prêmios chegando um por um.</summary>
    public partial class Interface
    {
        // ---------- explosão de luz ----------
        struct Brilho { public Vector2 P; public Color C; public float T, F, Giro; }
        readonly List<Brilho> _brilhos = new List<Brilho>(); VisualElement _luzes;
        public void Explode(Vector2 p, Color cor, float forca) { if (Opc.calmo) return; if (_brilhos.Count > 3) _brilhos.RemoveAt(0); _brilhos.Add(new Brilho { P = p, C = cor, F = forca, Giro = UnityEngine.Random.value * 6.28f }); Ve(_luzes, true); }
        void PintaLuzes(MeshGenerationContext c)
        {
            var p = c.painter2D; foreach (var b in _brilhos)
            {
                float k = b.T, d = 1 - (1 - k) * (1 - k) * (1 - k), f = 1 - k, R = 190 * b.F; var claro = Color.Lerp(b.C, Color.white, 0.6f);
                // clarão: discos cada vez menores e mais claros, com degraus de desenho animado
                float s = Mathf.Sin(Mathf.Min(1, k * 2.4f) * Mathf.PI); for (int i = 0; i < 3; i++) { var a = i == 2 ? Color.white : i == 1 ? claro : b.C; a.a = (i == 0 ? 0.35f : i == 1 ? 0.55f : 0.9f) * s; p.fillColor = a; p.BeginPath(); p.Arc(b.P, R * (0.62f - 0.2f * i) * (0.5f + 0.5f * s), Angle.Degrees(0), Angle.Degrees(360)); p.Fill(); }
                // raios pontudos que abrem e correm para fora
                for (int i = 0; i < 16; i++)
                {
                    float a = b.Giro + i * Mathf.PI / 8 + k * 0.5f, l = R * (i % 2 == 0 ? 1.25f : 0.85f) * d, r0 = l * k * 0.9f, w = R * 0.075f * f; if (w < 0.4f) continue; var u = new Vector2(Mathf.Cos(a), Mathf.Sin(a)); var v = new Vector2(-u.y, u.x) * w; var q = i % 2 == 0 ? claro : b.C; q.a = Mathf.Min(1, f * 1.7f); p.fillColor = q;
                    p.BeginPath(); p.MoveTo(b.P + u * r0); p.LineTo(b.P + u * (r0 + (l - r0) * 0.45f) + v); p.LineTo(b.P + u * l); p.LineTo(b.P + u * (r0 + (l - r0) * 0.45f) - v); p.ClosePath(); p.Fill();
                }
                for (int i = 0; i < 2; i++) { float e = Mathf.Clamp01(k * 1.25f - i * 0.18f); if (e <= 0 || e >= 1) continue; float o = 1 - (1 - e) * (1 - e); var q = i == 0 ? claro : b.C; q.a = 0.95f * (1 - e); p.strokeColor = q; p.lineWidth = 1 + 14 * b.F * (1 - e); p.BeginPath(); p.Arc(b.P, R * (0.2f + 1.05f * o), Angle.Degrees(0), Angle.Degrees(360)); p.Stroke(); }
                for (int i = 0; i < 12; i++) { float a = b.Giro * 2 + i * 0.5236f, r = R * (0.5f + 0.75f * ((i * 5) % 12) / 12f) * d; Estrela(c, b.P + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * r + new Vector2(0, 60 * k * k), (10 + i % 3 * 5) * b.F * f + 0.5f, i % 3 == 0 ? Color.white : i % 3 == 1 ? claro : b.C); }
            }
        }

        // ---------- fim da horda ----------
        VisualElement _vit, _vitRaios, _vitArte, _vitPapel, _vitCartao; readonly List<VisualElement> _vitItens = new List<VisualElement>(); readonly List<KeyValuePair<Label, double>> _vitConta = new List<KeyValuePair<Label, double>>(); float _vitT = -1; bool _vitGanhou; public Action AoItem; int _vitSoou; const float DuraVitoria = 12;
        struct Papel { public Vector2 P, V; public float G; public int C; } readonly Papel[] _papel = new Papel[46]; static readonly Color[] CorPapel = { H("#ffd23e"), H("#ff7ab0"), H("#7fe3d4"), H("#a987ff"), H("#8fe39a") };
        void MontaVitoria()
        {
            _luzes = Ignora(Solto(_raiz, 0, 0, 0, 0)); _luzes.generateVisualContent += PintaLuzes; Ve(_luzes, false);
            _vit = Ignora(Solto(_raiz, 0, 0, Livre, Livre)); _vit.style.alignItems = Align.Center; _vit.style.justifyContent = Justify.Center; Ve(_vit, false);
        }
        public bool VendoVitoria { get { return _vitT >= 0; } }
        void FechaVitoria() { _vitT = -1; Ve(_vit, false); _vit.Clear(); _vitItens.Clear(); _vitConta.Clear(); }
        VisualElement PremioDaHorda(VisualElement pai, string icone, Color cor, string valor, string oque, double conta)
        {
            var c = Ignora(Caixa(new VisualElement(), AzulFundo, 13)); c.style.width = 108; c.style.alignItems = Align.Center; c.style.overflow = Overflow.Hidden; c.style.marginLeft = c.style.marginRight = 4; c.style.marginTop = 8; c.style.flexShrink = 0; c.style.paddingBottom = 5; var q = Ignora(new VisualElement()); q.style.alignSelf = Align.Stretch; q.style.height = 58; q.style.alignItems = Align.Center; q.style.justifyContent = Justify.Center; q.style.overflow = Overflow.Hidden; q.style.backgroundColor = cor; q.style.borderBottomWidth = 2; q.style.borderBottomColor = Tinta; Raios(q, Color.Lerp(cor, Color.white, 0.2f)); q.Add(Icone(icone, 52, 0)); c.Add(q);
            var n = Titulo(valor, 19, Color.Lerp(cor, Color.white, 0.62f)); n.style.marginTop = 3; n.style.whiteSpace = WhiteSpace.NoWrap; n.style.unityTextAlign = TextAnchor.MiddleCenter; c.Add(n); var t = Texto(oque, 13, Creme); t.style.unityTextAlign = TextAnchor.MiddleCenter; t.style.paddingLeft = t.style.paddingRight = 4; c.Add(t); pai.Add(c); _vitItens.Add(c); if (conta > 0) _vitConta.Add(new KeyValuePair<Label, double>(n, conta)); return c;
        }
        /// <summary>A tela do fim da horda. "reliquias": o número da relíquia e quantos níveis ela ganhou.</summary>
        public void FimDaHorda(bool venceu, int horda, bool lua, double fragmentos, double vencidos, double manaPerdida, int proxima, List<KeyValuePair<int, int>> reliquias)
        {
            FechaVitoria(); _faixaT = 0; Ve(_faixa, false); _vitT = 0; _vitGanhou = venceu; _vitSoou = 0; var L = LivreL; _vit.style.width = L; _vit.style.top = _empe ? 132 : 0; _vit.style.height = _empe ? Mathf.Max(300, LivreA - 136) : _hl; Ve(_vit, true); _vit.BringToFront(); _luzes.BringToFront();
            var cor = venceu ? lua ? H("#b3263f") : H("#5a3fc0") : H("#5a2636"); float larg = Mathf.Min(_empe ? 398 : 500, L - 24);
            _vitRaios = Ignora(new VisualElement()); _vitRaios.style.position = Position.Absolute; float D = Mathf.Min(L * 1.25f, 640); _vitRaios.style.width = _vitRaios.style.height = D; _vitRaios.style.left = (L - D) / 2; _vitRaios.style.top = Length.Percent(50); _vitRaios.style.marginTop = -D / 2; _vitRaios.generateVisualContent += c => { if (!venceu) return; var p = c.painter2D; var m = new Vector2(D / 2, D / 2); for (int i = 0; i < 14; i++) { float a = i * 0.4488f, b = a + 0.2244f; p.fillColor = i % 2 == 0 ? new Color(1, 0.83f, 0.3f, 0.34f) : new Color(1, 0.95f, 0.7f, 0.24f); p.BeginPath(); p.MoveTo(m); p.LineTo(m + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * D / 2); p.LineTo(m + new Vector2(Mathf.Cos(b), Mathf.Sin(b)) * D / 2); p.ClosePath(); p.Fill(); } }; _vit.Add(_vitRaios);
            var k = Caixa(new VisualElement(), cor, 20); k.name = "vitoria"; k.style.width = larg; k.style.alignItems = Align.Center; k.style.flexShrink = 0; k.style.marginTop = _empe ? 62 : 84; k.style.paddingTop = _empe ? 46 : 62; k.style.paddingBottom = 12; k.style.paddingLeft = k.style.paddingRight = 12; k.style.borderLeftWidth = k.style.borderRightWidth = k.style.borderTopWidth = 3; k.style.borderBottomWidth = 6; _vit.Add(_vitCartao = k);
            var bri = Ignora(Solto(k, 4, 4, 4, Livre)); bri.style.height = 46; bri.style.backgroundColor = new Color(1, 1, 1, 0.09f); Raio(bri, 15); ClicaFundo(k, FechaVitoria);
            float ta = _empe ? 118 : 156; _vitArte = Icone(venceu ? "b_vitoria" : "b_derrota", ta, 0); _vitArte.style.position = Position.Absolute; _vitArte.style.top = _empe ? -74 : -98; _vitArte.style.left = larg / 2 - ta / 2 - 3; k.Add(_vitArte);
            // a faixa dourada com o número da horda
            var f = Ignora(Caixa(new VisualElement(), venceu ? Ouro : H("#8e93a8"), 12)); f.style.marginLeft = f.style.marginRight = -24; f.style.alignSelf = Align.Stretch; f.style.alignItems = Align.Center; f.style.paddingTop = 3; f.style.paddingBottom = 5; Relevo(f, 10); var tt = Titulo(venceu ? "Horda " + horda + " vencida!" : "O escudo caiu!", _empe ? 28 : 34, Tinta); tt.style.whiteSpace = WhiteSpace.NoWrap; f.Add(tt); k.Add(f);
            var sub = Texto(venceu ? lua ? "Lua de Sangue: o dobro de Fragmentos!" : "Seus prêmios" : "Horda " + horda + ". Treine mais e tente de novo!", 16, Creme); sub.style.marginTop = 8; sub.style.unityTextAlign = TextAnchor.MiddleCenter; k.Add(sub);
            var g = Ignora(new VisualElement()); g.style.flexDirection = FlexDirection.Row; g.style.flexWrap = Wrap.Wrap; g.style.justifyContent = Justify.Center; k.Add(g);
            if (fragmentos > 0) PremioDaHorda(g, "i_shard", H("#8a4fd0"), "0", "Fragmentos", fragmentos); if (vencidos > 0) PremioDaHorda(g, "b_espada", H("#b8503a"), "0", vencidos == 1 ? "inimigo vencido" : "inimigos vencidos", vencidos);
            if (venceu) PremioDaHorda(g, "i_flame", H("#c9762a"), "+" + Math.Round((_e.MultSerie - 1) * 100) + "%", "de mana, série de " + _e.E.serie, 0); else if (manaPerdida > 0) PremioDaHorda(g, "i_mana", H("#a03a4a"), "−" + Numeros.Fmt(manaPerdida), "de mana levada", 0);
            // relíquias: até 3 cartões; o resto vira um "+N"
            int cabe = reliquias.Count > 3 ? 2 : 3; for (int i = 0; i < reliquias.Count && i < cabe; i++) { var r = _e.D.reliquias[reliquias[i].Key]; PremioDaHorda(g, "b_rel_" + r.id, H(r.cor), "+" + reliquias[i].Value + (reliquias[i].Value == 1 ? " nível" : " níveis"), r.nome, 0); } if (reliquias.Count > 3) PremioDaHorda(g, "b_of_reliq", H("#e0803a"), "+" + (reliquias.Count - 2), "outras relíquias", 0);
            var prox = Texto(venceu ? proxima > horda + 1 ? "As mais fracas fugiram: a próxima é a horda " + proxima : "A próxima é a horda " + proxima : "Você volta para a horda " + proxima, 15, Creme); prox.style.marginTop = 10; prox.style.unityTextAlign = TextAnchor.MiddleCenter; k.Add(prox);
            var b0 = Meio(Caixa(new VisualElement(), venceu ? H("#5fc85a") : Azul, 12)); b0.style.height = 40; b0.style.width = 170; b0.style.marginTop = 8; b0.style.flexShrink = 0; Relevo(b0, 11); b0.Add(Titulo("Continuar", 18, venceu ? Tinta : Creme)); Clica(b0, FechaVitoria); k.Add(b0);
            _vitPapel = Ignora(Solto(_vit, 0, 0, 0, 0)); _vit.Insert(1, _vitPapel); _vitPapel.generateVisualContent += PintaPapel; float H0 = _empe ? LivreA - 136 : _hl; for (int i = 0; i < _papel.Length; i++) { float a = -Mathf.PI / 2 + (UnityEngine.Random.value - 0.5f) * 2.4f, v = 260 + UnityEngine.Random.value * 420; _papel[i] = new Papel { P = new Vector2(L / 2, H0 * 0.28f), V = new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * v, G = UnityEngine.Random.value * 6.28f, C = i % 5 }; } PoeVitoria(0);
        }
        void PintaPapel(MeshGenerationContext c)
        {
            if (!_vitGanhou || Opc.calmo || _vitT > 4) return; var p = c.painter2D; float f = Mathf.Clamp01((4 - _vitT) * 1.2f); foreach (var x in _papel) { float g = x.G + _vitT * (3 + x.C), w = 5.5f * Mathf.Cos(_vitT * 6 + x.G * 3); var u = new Vector2(Mathf.Cos(g), Mathf.Sin(g)); var v = new Vector2(-u.y, u.x) * w; u *= 7; var q = CorPapel[x.C]; q.a = f; p.fillColor = q; p.BeginPath(); p.MoveTo(x.P + u + v); p.LineTo(x.P + u - v); p.LineTo(x.P - u - v); p.LineTo(x.P - u + v); p.ClosePath(); p.Fill(); }
        }
        static float Salta(float x) { x = Mathf.Clamp01(x); return x <= 0 ? 0 : 1 + 2.4f * Mathf.Pow(x - 1, 3) + 1.4f * Mathf.Pow(x - 1, 2); }
        void PoeVitoria(float dt)
        {
            bool c = Opc.calmo; float t = c ? 99 : _vitT; var k = _vitCartao; float s = Mathf.Max(0.01f, Salta(t / 0.4f)); k.style.scale = new Scale(new Vector3(s, s, 1)); k.style.opacity = Mathf.Min(1, Mathf.Clamp01(t / 0.15f) * Mathf.Clamp01((DuraVitoria - _vitT) / 0.4f)); _vitRaios.style.opacity = Mathf.Clamp01((t - 0.2f) / 0.4f) * Mathf.Clamp01((DuraVitoria - _vitT) / 0.4f); if (!c) Gira(_vitRaios, _vitT * 14);
            float a = Mathf.Max(0.01f, Salta((t - 0.25f) / 0.45f)) * (c ? 1 : 1 + 0.03f * Mathf.Sin(_vitT * 3)); _vitArte.style.scale = new Scale(new Vector3(a, a, 1)); if (!c) Gira(_vitArte, _vitGanhou ? Mathf.Sin(_vitT * 2.1f) * 3 : Mathf.Sin(_vitT * 30) * 5 * Mathf.Clamp01(1 - _vitT));
            for (int i = 0; i < _vitItens.Count; i++) { float q = (t - 0.6f - i * 0.22f) / 0.35f, z = Mathf.Max(0.01f, Salta(q)); _vitItens[i].style.scale = new Scale(new Vector3(z, z, 1)); _vitItens[i].style.opacity = Mathf.Clamp01(q * 3); if (q > 0.3f && i >= _vitSoou) { _vitSoou = i + 1; if (_vitGanhou) AoItem?.Invoke(); } }
            foreach (var x in _vitConta) { float q = Mathf.Clamp01((t - 0.8f) / 0.9f); q = 1 - (1 - q) * (1 - q); x.Key.text = (x.Key == _vitConta[0].Key ? "+" : "") + Numeros.Fmt(Math.Floor(x.Value * q)); }
            if (dt > 0 && _vitT < 4) { for (int i = 0; i < _papel.Length; i++) { var x = _papel[i]; x.V.y += 520 * dt; x.V *= 1 - 1.5f * dt; x.P += x.V * dt; _papel[i] = x; } _vitPapel.MarkDirtyRepaint(); }
        }
        void PassoDaVitoria(float dt)
        {
            if (_brilhos.Count > 0) { for (int i = _brilhos.Count - 1; i >= 0; i--) { var b = _brilhos[i]; b.T += dt / 0.95f; if (b.T >= 1) _brilhos.RemoveAt(i); else _brilhos[i] = b; } _luzes.MarkDirtyRepaint(); if (_brilhos.Count == 0) Ve(_luzes, false); }
            if (_vitT < 0) return; _vitT += dt; if (_vitT >= DuraVitoria || (_lutando && _vitT > 1)) { FechaVitoria(); return; } PoeVitoria(dt);
        }
    }
}
