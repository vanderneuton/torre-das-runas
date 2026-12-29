using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>O cometa que cruza a tela, o estouro de quando ele é pego e as placas dos bônus com tempo.</summary>
    public partial class Interface
    {
        public Action<Vector2> AoPegarCometa, AoPerderCometa; VisualElement _ceuCometa, _cometa, _caudaA, _caudaB, _cabecaC, _estouro; readonly VisualElement[] _poeira = new VisualElement[3]; Vector2 _c0, _c1, _cP; float _cT = 9, _eT = 9; public bool TemCometa { get { return _cT < 1; } }
        class Placa { public VisualElement R, Cheia, Ico; public Label Vale, Seg; public float T = 9; public double Ultimo; public bool Ve; } Placa _pFuria, _pChuva, _pPocao; VisualElement _placas;
        const float DuraCometa = 6.5f;

        void MontaCeu()
        {
            _placas = Ignora(Solto(_raiz, 0, 0, Livre, Livre)); _placas.style.flexDirection = FlexDirection.Row; _placas.style.justifyContent = Justify.Center; _pFuria = NovaPlaca("b_bonus_furia", "i_bo_furia", "Fúria Arcana", "Produção", H("#ffc62e")); _pPocao = NovaPlaca("b_bonus_pocao", "i_potion", "Poção Borbulhante", "Produção", H("#ff6a9c")); _pChuva = NovaPlaca("b_bonus_chuva", "i_bo_chuva", "Chuva de Mana", "Toques", H("#5fe0d0"));
            _ceuCometa = Ignora(Solto(_raiz, 0, 0, 0, 0)); _cometa = new VisualElement(); _cometa.style.position = Position.Absolute; _cometa.style.width = 172; _cometa.style.height = 95; Ve(_cometa, false); _ceuCometa.Add(_cometa); _caudaA = Camada("b_bonus_cauda1"); _caudaB = Camada("b_bonus_cauda2");
            for (int i = 0; i < 3; i++) { var p = Ignora(new VisualElement()); p.style.position = Position.Absolute; p.style.width = p.style.height = 16; p.generateVisualContent += c => Estrela(c, new Vector2(8, 8), 8, H("#ffe27a")); _cometa.Add(_poeira[i] = p); } _cabecaC = Camada("b_bonus_cometa");
            _cometa.RegisterCallback<PointerDownEvent>(e => { e.StopPropagation(); if (!TemCometa) return; _cT = 9; Ve(_cometa, false); _estouro.style.left = _cP.x - 130; _estouro.style.top = _cP.y - 130; _eT = 0; Ve(_estouro, true); AoPegarCometa?.Invoke(_cP); });
            _estouro = Ignora(new VisualElement()); _estouro.style.position = Position.Absolute; _estouro.style.width = _estouro.style.height = 260; _estouro.generateVisualContent += PintaEstouro; Ve(_estouro, false); _ceuCometa.Add(_estouro);
        }
        VisualElement Camada(string icone) { var e = Ignora(Solto(_cometa, 0, 0, 0, 0)); Troca(e, icone); return e; }
        Placa NovaPlaca(string fundo, string icone, string nome, string faz, Color cor)
        {
            var p = new Placa(); var r = p.R = Ignora(new VisualElement()); r.style.width = 250; r.style.height = 96; r.style.marginLeft = r.style.marginRight = 5; r.style.flexShrink = 0; Troca(r, fundo); p.Ico = Icone(icone, 80, 0); p.Ico.style.position = Position.Absolute; p.Ico.style.left = 5; p.Ico.style.top = 8; r.Add(p.Ico);
            var t = Ignora(Solto(r, 88, 22, 30, Livre)); var n = Contorno(Titulo(nome, 19, Color.white)); n.style.whiteSpace = WhiteSpace.NoWrap; t.Add(n); var l = Linha(t); l.pickingMode = PickingMode.Ignore; l.style.justifyContent = Justify.SpaceBetween; l.style.marginTop = 1; p.Vale = Contorno(Titulo("", 16, H("#ffe27a"))); p.Vale.userData = faz + " ×"; l.Add(p.Vale); p.Seg = Contorno(Titulo("", 15, Color.white)); l.Add(p.Seg);
            var b = Ignora(new VisualElement()); b.style.height = 9; b.style.marginTop = 3; b.style.backgroundColor = Tinta; Raio(b, 5); b.style.paddingLeft = b.style.paddingRight = b.style.paddingTop = b.style.paddingBottom = 2; p.Cheia = Ignora(new VisualElement()); p.Cheia.style.height = 5; p.Cheia.style.backgroundColor = cor; Raio(p.Cheia, 3); b.Add(p.Cheia); t.Add(b); Ve(r, false); _placas.Add(r); return p;
        }
        static Label Contorno(Label l) { l.style.unityTextOutlineColor = Tinta; l.style.unityTextOutlineWidth = 1.1f; l.pickingMode = PickingMode.Ignore; return l; }

        /// <summary>Um cometa cruza o alto da tela, abaixo dos contadores.</summary>
        public void SoltaCometa()
        {
            bool esq = UnityEngine.Random.value < 0.5f; float w = LivreL, y0 = _empe ? 262 + UnityEngine.Random.value * 30 : 130 + UnityEngine.Random.value * _hl * 0.2f, y1 = y0 + 25 + UnityEngine.Random.value * (_empe ? 50 : _hl * 0.22f); _c0 = new Vector2(esq ? -120 : w + 120, y0); _c1 = new Vector2(esq ? w + 120 : -120, y1); _cT = 0; Ve(_cometa, true); PoeCometa(0);
        }
        void PoeCometa(float dt)
        {
            _cT += dt / DuraCometa; if (_cT >= 1) { Ve(_cometa, false); AoPerderCometa?.Invoke(new Vector2(Mathf.Clamp(_c1.x, 60, LivreL - 60), Mathf.Max(60, _c1.y))); return; } float s = _cT * DuraCometa; bool volta = _c1.x < _c0.x; _cP = Vector2.Lerp(_c0, _c1, _cT); _cP.y -= Mathf.Sin(_cT * Mathf.PI) * 30; float ang = Mathf.Atan2(_c1.y - _c0.y, Mathf.Abs(_c1.x - _c0.x)) * Mathf.Rad2Deg;
            _cometa.style.left = _cP.x - (volta ? 45 : 127); _cometa.style.top = _cP.y - 47; _cometa.style.scale = new Scale(new Vector3(volta ? -1 : 1, 1, 1)); _cometa.style.rotate = new Rotate(Angle.Degrees(volta ? -ang : ang)); bool a = s % 0.36f < 0.18f; Ve(_caudaA, a); Ve(_caudaB, !a); _cabecaC.style.rotate = new Rotate(Angle.Degrees(-Mathf.Cos(s * 4.19f) * 5));
            for (int i = 0; i < 3; i++) { float k = (s / 0.9f + i / 3f) % 1, g = k < 0.35f ? 0.3f + k / 0.35f * 0.8f : 1.1f * (1 - (k - 0.35f) / 0.65f); _poeira[i].style.left = 172 * (0.34f - 0.1f * i) + 30 - 82 * k; _poeira[i].style.top = 95 * (i == 0 ? 0.3f : i == 1 ? 0.62f : 0.46f); _poeira[i].style.scale = new Scale(new Vector3(g, g, 1)); }
        }
        static void Pontas(Painter2D p, Vector2 m, float r, float dentro, int n, float giro, Color cor) { p.fillColor = cor; p.BeginPath(); for (int i = 0; i < n * 2; i++) { float a = giro + Mathf.PI * i / n - Mathf.PI / 2, q = i % 2 == 0 ? r * (n > 4 && i % 4 == 0 ? 0.86f : 1) : r * dentro; var v = m + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * q; if (i == 0) p.MoveTo(v); else p.LineTo(v); } p.ClosePath(); p.Fill(); }
        static void Estrela(MeshGenerationContext c, Vector2 m, float r, Color cor) { Pontas(c.painter2D, m, r, 0.38f, 4, 0, Tinta); Pontas(c.painter2D, m, r * 0.6f, 0.38f, 4, 0, cor); }
        void PintaEstouro(MeshGenerationContext c)
        {
            var m = new Vector2(130, 130); float k = _eT / 0.5f; if (k < 1) { float g = k < 0.45f ? 0.1f + k / 0.45f * 0.9f : k < 0.75f ? 1 : 1 - (k - 0.75f) * 1.2f, r = 85 * g, gi = -0.35f + 0.6f * k; float a = k < 0.75f ? 1 : (1 - k) * 4; Color t = Tinta, u = H("#ff6ab8"), w = H("#fff0a0"); t.a = u.a = w.a = a; Pontas(c.painter2D, m, r, 0.56f, 10, gi, t); Pontas(c.painter2D, m, r * 0.86f, 0.56f, 10, gi, u); Pontas(c.painter2D, m, r * 0.55f, 0.56f, 10, gi, w); }
            float q = Mathf.Clamp01(_eT / 0.75f), d = 1 - (1 - q) * (1 - q), z = q < 0.4f ? 0.3f + q / 0.4f * 0.9f : 1.2f * (1 - (q - 0.4f) / 0.6f); if (z > 0.02f) for (int i = 0; i < 8; i++) { float an = i * 0.785f + 0.3f; Estrela(c, m + new Vector2(Mathf.Cos(an), Mathf.Sin(an)) * (62 + i % 3 * 16) * d, 11 * z, i % 2 == 0 ? H("#8fe8ff") : H("#ffe27a")); }
        }

        // as placas nascem grandes no meio da torre e voam para o lugar delas; nada aparece durante a horda
        void PassoDoCeu(float dt)
        {
            if (_cT < 1) PoeCometa(dt); if (_eT < 0.8f) { _eT += dt; _estouro.MarkDirtyRepaint(); if (_eT >= 0.8f) Ve(_estouro, false); } bool luta = B != null && B.Ativa; bool f = _e.MultFuria > 1 && !luta, po = f && _e.E.pocao, c = _e.MultChuva > 1 && !luta; float s = _empe ? (f && c ? 0.76f : 0.84f) : 1;
            PassaPlaca(_pPocao, po, _e.MultFuria, _e.E.furiaFalta, _e.E.furiaDura, s, dt); PassaPlaca(_pFuria, f && !po, _e.MultFuria, _e.E.furiaFalta, _e.E.furiaDura, s, dt); PassaPlaca(_pChuva, c, _e.MultChuva, _e.ChuvaFalta, _e.ChuvaDura, s, dt);
        }
        void PassaPlaca(Placa p, bool ve, double mult, double falta, double dura, float s, float dt)
        {
            if (ve != p.Ve) { p.Ve = ve; Ve(p.R, ve); if (ve) { p.T = 0; p.Ultimo = falta; } } if (!ve) return; if (falta > p.Ultimo + 1) p.T = Mathf.Max(p.T, 1.9f); p.Ultimo = falta; p.T += dt; p.Vale.text = (string)p.Vale.userData + mult; int sg = (int)Math.Ceiling(falta); p.Seg.text = sg >= 60 ? sg / 60 + ":" + (sg % 60).ToString("00") : sg + "s"; p.Seg.style.color = falta <= 5 ? H("#ff8f9c") : Color.white; p.Cheia.style.width = Length.Percent(Mathf.Clamp01((float)(falta / Math.Max(1, dura))) * 100);
            float w = 260 * s, lado = (_pFuria.Ve || _pPocao.Ve) && _pChuva.Ve ? (p != _pChuva ? -w / 2 : w / 2) : 0, k = Mathf.Clamp01(p.T / 1.9f), g = s, vai = 1; if (k < 0.2f) { float u = k / 0.2f; g = Mathf.Lerp(0.1f, 1.6f, 1 - (1 - u) * (1 - u)); vai = 0; } else if (k < 0.62f) { g = 1.6f + (k - 0.2f) * 0.1f; vai = 0; } else if (k < 1) { float u = (k - 0.62f) / 0.38f; vai = u * u * (3 - 2 * u); g = Mathf.Lerp(1.64f, s, vai); } if (_empe) g = Mathf.Min(g, 1.45f); if (p.T > 1.9f && p.T < 2.35f) g *= 1 + 0.16f * Mathf.Sin((p.T - 1.9f) / 0.45f * Mathf.PI);
            var fim = new Vector2(LivreL / 2 + lado, _empe ? 180 : _hl - 180); var meio = new Vector2(LivreL / 2, LivreA * 0.4f); var o = Vector2.Lerp(meio, fim, vai); p.R.style.position = Position.Absolute; p.R.style.left = o.x - 130; p.R.style.top = o.y - 48; p.R.style.scale = new Scale(new Vector3(g, g, 1)); float b = Mathf.Sin(Time.unscaledTime * 3.9f); p.Ico.style.rotate = new Rotate(Angle.Degrees(b * 4)); p.Ico.style.scale = new Scale(new Vector3(1.04f + b * 0.045f, 1.04f + b * 0.045f, 1));
        }
        /// <summary>Prêmio que sobe na tela, bem visível.</summary>
        public void Premio(string s, Vector2 p) { Flutua(s, p + new Vector2(-30, 0), H("#ffd36a"), 28); }
    }

    /// <summary>A chuva de mana em volta da torre: um desenho só com todas as gotas.</summary>
    public class ChuvaDeMana
    {
        const int N = 260; readonly Vector3[] _p = new Vector3[N], _v = new Vector3[N * 4]; readonly Mesh _m; readonly GameObject _g; float _k;
        public ChuvaDeMana(Cena c, Transform raiz)
        {
            var cor = new Color32[N * 4]; var ix = new int[N * 6]; for (int i = 0; i < N; i++) { float a = UnityEngine.Random.value * 6.28f, r = Mathf.Sqrt(UnityEngine.Random.value) * 22; _p[i] = new Vector3(Mathf.Sin(a) * r, UnityEngine.Random.value * 30, Mathf.Cos(a) * r); int b = i * 4, k = i * 6; ix[k] = b; ix[k + 1] = b + 1; ix[k + 2] = b + 2; ix[k + 3] = b; ix[k + 4] = b + 2; ix[k + 5] = b + 3; var q = i % 3 == 0 ? new Color32(216, 255, 250, 255) : new Color32(95, 224, 208, 255); cor[b] = cor[b + 1] = cor[b + 2] = cor[b + 3] = q; }
            _m = new Mesh { name = "chuva de mana" }; _m.MarkDynamic(); _m.vertices = _v; _m.colors32 = cor; _m.triangles = ix; _m.bounds = new Bounds(Vector3.up * 15, Vector3.one * 70); _g = new GameObject("chuva de mana"); _g.transform.SetParent(raiz, false); _g.AddComponent<MeshFilter>().sharedMesh = _m; var mr = _g.AddComponent<MeshRenderer>(); var mat = c.Simples("Chapado"); mat.SetFloat("_Lados", 0); mr.sharedMaterial = mat; mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; mr.receiveShadows = false; _g.SetActive(false);
        }
        public void Passo(float dt, bool chove, Camera cam)
        {
            _k = Mathf.Clamp01(_k + (chove ? dt : -dt) * 1.5f); if (_g.activeSelf != _k > 0) _g.SetActive(_k > 0); if (_k <= 0) return; Vector3 dx = cam.transform.right * 0.11f * _k; for (int i = 0; i < N; i++) { _p[i].y -= dt * 14; if (_p[i].y < 0) _p[i].y += 30; var p = _p[i]; int b = i * 4; _v[b] = p - dx; _v[b + 1] = p + Vector3.up * 0.75f * _k; _v[b + 2] = p + dx; _v[b + 3] = p - Vector3.up * 0.2f * _k; } _m.vertices = _v; _m.bounds = new Bounds(Vector3.up * 15, Vector3.one * 70);
        }
    }
}
