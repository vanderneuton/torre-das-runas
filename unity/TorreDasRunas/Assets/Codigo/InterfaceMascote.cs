using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A raposa viva da aba Mascote: respira, pisca, balança as caudas, olha em volta e pula quando é tocada. O ovo balança.</summary>
    public partial class Interface
    {
        VisualElement _pet, _petCaudaA, _petCaudaB, _petTronco, _petCabeca, _petAberta, _petFechada, _petSombra, _petCena, _petToca; Vector2 _petBase; float _petT, _petTam, _petPulo = 9, _petPisca, _petGesto = 3, _petGestoT = 9, _petFeliz; int _petQual; ArteDasAbas _petArte;
        static void Gira(VisualElement e, float graus) { e.style.rotate = new Rotate(Angle.Degrees(graus)); }
        static void Pivo(VisualElement e, float x, float y) { e.style.transformOrigin = new TransformOrigin(x, y, 0); }

        VisualElement GrupoPet(VisualElement pai, float t) { var g = Ignora(new VisualElement()); g.style.position = Position.Absolute; g.style.left = g.style.top = 0; g.style.width = g.style.height = t; pai.Add(g); return g; }
        VisualElement PecaPet(VisualElement pai, string nome, float t)
        {
            var f = Array.Find(_petArte.fotos, q => q.nome == nome); if (f == null) return null; var i = Ignora(Imagem(nome, f.w * t, f.h * t)); i.style.position = Position.Absolute; i.style.left = f.x * t; i.style.top = f.y * t; pai.Add(i); return i;
        }
        /// <summary>Monta a raposa (ou o ovo) em cima da almofada, com a pelagem e o acessório escolhidos.</summary>
        void MontaPetVivo(VisualElement q, float t)
        {
            if (_petArte == null) _petArte = JsonUtility.FromJson<ArteDasAbas>(Resources.Load<TextAsset>("mascote").text); int st = _e.Estagio; string p = "b_pet_" + st + "_" + _e.Veste(1).id + "_", a = "b_petc_" + st + "_" + _e.Veste(2).id + "_"; _petTam = t; _petCena = q;
            var palco = new VisualElement(); palco.style.width = palco.style.height = t; palco.style.flexShrink = 0; q.Add(palco); var al = Ignora(Imagem("b_pet_almofada", t * 1.12f, t * 1.12f)); al.style.position = Position.Absolute; al.style.left = -t * (st == 0 ? 0.06f : 0.1f); al.style.top = t * 0.31f; palco.Add(al);
            _petSombra = GrupoPet(palco, t); var so = Ignora(new VisualElement()); so.style.position = Position.Absolute; so.style.left = t * (st == 0 ? 0.24f : 0.2f); so.style.top = t * 0.845f; so.style.width = t * (st == 0 ? 0.52f : 0.5f); so.style.height = t * 0.12f; so.style.backgroundColor = new Color(0.25f, 0.03f, 0.15f, 0.45f); Raio(so, t * 0.06f); _petSombra.Add(so); Pivo(_petSombra, t * 0.45f, t * 0.9f);
            _petBola = null; _pet = GrupoPet(palco, t); _petCaudaA = _petCaudaB = _petTronco = _petCabeca = _petAberta = _petFechada = null;
            if (st == 0) { PecaPet(_pet, p + "corpo", t); Pivo(_pet, t * 0.5f, t * 0.94f); }
            else
            {
                Pivo(_pet, t * 0.45f, t * 0.95f); float R = st < 3 ? 1.12f : 1.26f, cy = st < 3 ? 0.86f : 0.94f; Func<float, float, Vector2> onde = (x, y) => new Vector2(t * (0.5f + (x - 0.1f) / (2 * R)), t * (0.5f - (y - cy) / (2 * R)));
                var c = onde(0.19f, 0.7f); _petCaudaB = GrupoPet(_pet, t); _petCaudaA = GrupoPet(_pet, t); PecaPet(_petCaudaB, p + "cauda1", t); PecaPet(_petCaudaA, p + "cauda0", t); Pivo(_petCaudaA, c.x, c.y); Pivo(_petCaudaB, c.x, c.y);
                _petTronco = GrupoPet(_pet, t); PecaPet(_petTronco, p + "corpo", t); PecaPet(_petTronco, a + "corpo", t); Pivo(_petTronco, t * 0.45f, t * 0.95f);
                c = onde(-0.14f, 0.92f); _petCabeca = GrupoPet(_pet, t); Pivo(_petCabeca, c.x, c.y); _petAberta = PecaPet(_petCabeca, p + "cabeca", t); _petFechada = PecaPet(_petCabeca, p + "pisca", t); PecaPet(_petCabeca, a + "cabeca", t); Ve(_petFechada, false); MontaAto(palco, t);
            }
            var fora = Contorno(Titulo("Em expedição", 22, CremeClaro)); fora.style.position = Position.Absolute; fora.style.left = 0; fora.style.right = 0; fora.style.top = t * 0.42f; fora.style.unityTextAlign = TextAnchor.MiddleCenter; q.Add(Ignora(fora)); _vivos.Add(() => { bool f = _e.EmViagem && !_e.Voltou(Relogio()); Ve(_pet, !f); Ve(_petSombra, !f); Ve(fora, f); });
            q.RegisterCallback<ClickEvent>(ev => { ev.StopPropagation(); if (_e.EmViagem && !_e.Voltou(Relogio())) return; Vector2 m = ev.position; AlegraPet(); if (st > 0) Coracoes(m); else Estala(m); }); MexePet(0);
        }
        /// <summary>Pulinho de alegria: ao ser tocada, ganhar comida ou carinho.</summary>
        void AlegraPet() { if (_ato == 3) { _ato = 0; _atoT = -5; } _petPulo = 0; _petFeliz = 1.1f; }
        void ComePet() { _petFeliz = 0; _ato = 4; _atoT = 0; }

        // ---------- o que ela faz: brinca de bola, segue a borboleta, cochila e come ----------
        VisualElement _petBola, _petBorb, _petCarne; readonly Label[] _petZ = new Label[3]; int _ato, _atoVem = 1; float _atoT = -2.5f; static readonly float[] AtoDura = { 0, 7.2f, 9, 9, 2.6f };
        VisualElement Brinquedo(VisualElement palco, string icone, float t) { var e = Icone(icone, t, 0); e.style.position = Position.Absolute; palco.Add(e); Ve(e, false); return e; }
        void MontaAto(VisualElement palco, float t)
        {
            _petBola = Brinquedo(palco, "b_pet_bola", t * 0.2f); _petBorb = Brinquedo(palco, "b_pet_borboleta", t * 0.23f); _petCarne = Brinquedo(palco, "i_meat", t * 0.27f); for (int i = 0; i < 3; i++) { var z = _petZ[i] = Ignora(Contorno(Titulo("Z", 20 + i * 6, CremeClaro))); z.style.position = Position.Absolute; palco.Add(z); Ve(z, false); }
        }
        static void PoeEm(VisualElement e, float x, float y, float lado) { e.style.left = x - lado / 2; e.style.top = y - lado / 2; }
        /// <summary>Um passo da brincadeira: devolve quanto a cabeça gira, quanto o corpo abaixa e se os olhos ficam fechados.</summary>
        void PassoDoAto(float dt, float t, out float cabeca, out float baixa, out bool dorme)
        {
            cabeca = baixa = 0; dorme = false; if (_petBola == null) return; _atoT += dt; if (Opc.calmo) { _ato = 0; _atoT = -2; }
            if (_ato == 0 && _atoT > 0) { _ato = _atoVem; _atoVem = _atoVem % 3 + 1; _atoT = 0; } if (_ato > 0 && _atoT > AtoDura[_ato]) { _ato = 0; _atoT = -2.2f - UnityEngine.Random.value * 2.5f; }
            float a = _atoT, chao = t * 0.86f; Ve(_petBola, _ato == 1); Ve(_petBorb, _ato == 2); Ve(_petCarne, _ato == 4); foreach (var z in _petZ) Ve(z, _ato == 3);
            if (_ato == 1)
            {
                // a bola chega rolando pela esquerda, leva três cabeçadas e vai embora
                float x, y = 0, R = t * 0.1f; if (a < 1.2f) { float k = a / 1.2f; x = Mathf.Lerp(-0.62f, 0.02f, 1 - (1 - k) * (1 - k)); y = Mathf.Abs(Mathf.Cos(k * 7.85f)) * 0.3f * (1 - k); }
                else if (a < 5.4f) { float b = (a - 1.2f) / 1.4f, k = b - Mathf.Floor(b); x = 0.02f - 0.16f * Mathf.Sin(k * Mathf.PI); y = 0.44f * 4 * k * (1 - k); if (k < dt / 1.4f * 1.5f && _petPulo > 1) { _petPulo = 0.1f; } cabeca = 10 * Mathf.Sin(k * Mathf.PI); }
                else { float k = (a - 5.4f) / 1.8f; x = Mathf.Lerp(0.02f, -0.75f, k * k); y = Mathf.Abs(Mathf.Sin(k * 9)) * 0.1f * (1 - k); }
                PoeEm(_petBola, x * t, chao - R - y * t, R * 2); Gira(_petBola, x * t / R * 57.3f);
            }
            else if (_ato == 2)
            {
                // a borboleta dá voltas, a raposa acompanha com a cabeça, e no fim ela pousa no focinho
                float vem = Mathf.Clamp01(a / 1.4f), vai = Mathf.Clamp01((a - 7.6f) / 1.4f), pousa = Mathf.SmoothStep(0, 1, Mathf.Clamp01((a - 4.6f) / 0.9f)) * (1 - vai); float x = 0.28f + 0.42f * Mathf.Sin(a * 1.5f), y = 0.14f + 0.12f * Mathf.Sin(a * 2.7f); x = Mathf.Lerp(x, 0.3f, pousa); y = Mathf.Lerp(y, 0.2f, pousa); x = Mathf.Lerp(-0.6f, x, 1 - (1 - vem) * (1 - vem)) + vai * vai * 1.2f; y -= vai * 0.4f;
                PoeEm(_petBorb, x * t, y * t, t * 0.23f); float asa = pousa > 0.9f ? 0.65f + 0.35f * Mathf.Sin(a * 5) : 0.25f + 0.75f * Mathf.Abs(Mathf.Sin(a * 15)); _petBorb.style.scale = new Scale(new Vector3(asa, 1, 1)); Gira(_petBorb, Mathf.Sin(a * 3) * 12 * (1 - pousa)); cabeca = Mathf.Clamp((x - 0.35f) * 26, -10, 11) * (1 - pousa); dorme = pousa > 0.95f && a % 1.6f < 1.1f;
            }
            else if (_ato == 3)
            {
                float k = Mathf.SmoothStep(0, 1, Mathf.Min(a, AtoDura[3] - a) / 0.9f); cabeca = -9 * k + Mathf.Sin(a * 1.4f) * 1.5f * k; baixa = k; dorme = k > 0.35f; for (int i = 0; i < 3; i++) { float u = Mathf.Repeat(a * 0.42f - i * 0.333f, 1), f = a < 0.9f + i * 0.7f ? 0 : Mathf.Sin(u * Mathf.PI) * k; _petZ[i].style.opacity = f; _petZ[i].style.left = t * (0.12f - 0.16f * u + 0.03f * Mathf.Sin(u * 9)); _petZ[i].style.top = t * (0.2f - 0.3f * u); }
            }
            else if (_ato == 4)
            {
                // a carne cai na frente dela e some em três mordidas
                float cai = Mathf.Clamp01(a / 0.45f), y = Mathf.Lerp(-0.1f, 0.6f, cai * cai); int mord = a < 0.7f ? 0 : Mathf.Min(3, 1 + (int)((a - 0.7f) / 0.45f)); float s = 1 - mord * 0.3f; _petCarne.style.scale = new Scale(new Vector3(Mathf.Max(0.01f, s), Mathf.Max(0.01f, s), 1)); PoeEm(_petCarne, t * 0.2f, y * t, t * 0.27f); if (a > 0.6f && a < 2.1f) { cabeca = -7 - 8 * Mathf.Abs(Mathf.Sin((a - 0.6f) * 7)); baixa = 0.5f; } if (a > 2.05f && a - dt <= 2.05f) { _petPulo = 0; _petFeliz = 1.1f; }
            }
        }
        void MexePet(float dt)
        {
            if (_petToca != null && !Opc.calmo) { _petT += _aba == 5 && _pet != null && _pet.panel != null ? 0 : dt; float r = Mathf.Sin(_petT * 1.7f); _petToca.style.scale = new Scale(new Vector3(1 + r * 0.008f, 1 + r * 0.022f, 1)); }
            if (_pet == null || _pet.panel == null) return; float t = _petTam; if (Opc.calmo) { _petFeliz = 0; _petPulo = 9; } else _petT += dt; float T = Opc.calmo ? 0 : _petT; _petPulo += dt / 0.62f; _petFeliz -= dt; _petGesto -= dt; _petGestoT += dt;
            // o pulo: abaixa, sobe e assenta
            float sobe = 0, ex = 1, ey = 1; if (_petPulo < 1) { float k = _petPulo; if (k < 0.18f) { float u = k / 0.18f; ey = 1 - 0.12f * u; ex = 1 + 0.08f * u; } else if (k < 0.72f) { float u = (k - 0.18f) / 0.54f; sobe = Mathf.Sin(u * Mathf.PI) * 0.17f; ey = 1 + 0.07f * Mathf.Sin(u * Mathf.PI); ex = 1 - 0.04f * Mathf.Sin(u * Mathf.PI); } else { float u = (k - 0.72f) / 0.28f; ey = 1 - 0.1f * Mathf.Sin(u * Mathf.PI); ex = 1 + 0.07f * Mathf.Sin(u * Mathf.PI); } }
            PassoDoAto(dt, t, out float ac, out float ab, out bool dorme); if (_ato != 0) _petGesto = Mathf.Max(_petGesto, 1); if (_petGesto <= 0) { _petGesto = 3.5f + UnityEngine.Random.value * 3; _petGestoT = Opc.calmo ? 9 : 0; _petQual = UnityEngine.Random.Range(0, 3); }
            float g = _petGestoT < 1.6f ? Mathf.Sin(Mathf.Clamp01(_petGestoT / 1.6f) * Mathf.PI) : 0; _petSombra.style.scale = new Scale(new Vector3(1 - sobe * 2, 1 - sobe * 2, 1)); _pet.style.translate = new Translate(0, -sobe * t);
            if (_petTronco == null) { float b = Mathf.Sin(T * 1.6f) * 1.2f + Mathf.Sin(_petGestoT * 22) * 7 * (_petGestoT < 1.6f ? 1 - _petGestoT / 1.6f : 0); Gira(_pet, b); _pet.style.scale = new Scale(new Vector3(ex, ey, 1)); return; }
            _pet.style.scale = new Scale(new Vector3(ex * (1 + ab * 0.025f), ey * (1 - ab * 0.045f), 1)); float ar = Mathf.Sin(T * (ab > 0.6f ? 1.5f : 2.3f)) * (1 + ab), abana = _petFeliz > 0 ? Mathf.Sin(T * 17) * 9 : Mathf.Sin(T * 2.1f) * 5 * (1 - 0.7f * ab) + (_petQual == 1 ? Mathf.Sin(_petGestoT * 14) * 7 * g : 0);
            Gira(_petCaudaA, abana); Gira(_petCaudaB, abana * 0.7f + Mathf.Sin(T * 2.1f + 1.1f) * 3); _petTronco.style.scale = new Scale(new Vector3(1 + ar * 0.008f, 1 + ar * 0.014f, 1)); Gira(_petCabeca, Mathf.Sin(T * 1.05f) * 1.6f + (_petQual == 0 ? 9 : _petQual == 2 ? -7 : 0) * g + ac); _petCabeca.style.translate = new Translate((_petQual == 2 ? -0.012f : 0) * g * t, -ar * 0.008f * t);
            _petPisca -= dt; if (_petPisca < -0.13f) _petPisca = 1.8f + UnityEngine.Random.value * 2.6f; bool fecha = !Opc.calmo && (_petFeliz > 0.15f || _petPisca < 0 || dorme); Ve(_petFechada, fecha); Ve(_petAberta, !fecha);
        }
    }
}
