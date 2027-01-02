using System.Collections.Generic;
using UnityEngine;
using Random = UnityEngine.Random;

namespace TorreDasRunas
{
    /// <summary>O canto próprio de um familiar, com móveis e animações só dele, no lugar da rotina comum de andar em volta da casa.</summary>
    public interface IRecanto
    {
        void Entra(int qual, Transform corpo, Dictionary<int, Transform> partes, int raiz);
        void Limpa();
        /// <summary>Move um familiar. Devolve a altura do chão embaixo dele.</summary>
        float Passo(int qual, float dt, float t, float pulo);
        /// <summary>Move as coisas do lugar. tam: 0 a 1, quanto a casa já surgiu.</summary>
        void Coisas(float dt, float t, float tam, bool perto);
        float Meia { get; } float Altura { get; }
    }

    /// <summary>O cantinho de estudo do Aprendiz de Vela: um escreve, um mexe o caldeirão, um faz livros e velas voarem e um cochila em cima do livro; de tempos em tempos eles trocam de lugar. As medidas são as de ferramentas/arte/casa_da_vela.py.</summary>
    public class CantoDoAprendiz : IRecanto
    {
        const int Mesa = 0, Panela = 1, Tapete = 2, Soneca = 3; const float Turno = 64, Tam = Mundo.Bicho;
        class Ator { public int J, Est = -1, Alvo = -1; public Transform T, Corpo, Cabeca, Olhos, Dir, Esq, Vela, Livro; public Trilho Rota; public float S, Tau, Yaw, Nod, Espera, Ergue; public Vector3 P; }
        class Livro { public Transform T, A, B; } class Fumo { public Transform T; public Material M; public Vector3 P, V; public float K = 1, Dur, Tam, Gira; }
        class Bolha { public Transform T; public float K, X, Z, Tam, Dur; }
        readonly Cena _c; readonly Mundo _m; readonly Efeitos _ef; readonly Transform _r; readonly List<Ator> _a = new List<Ator>(); readonly Ator[] _em = new Ator[4]; readonly float[] _w = new float[4];
        readonly Livro[] _liv = new Livro[8]; readonly Transform[] _velas = new Transform[6], _fogo = new Transform[6], _z = new Transform[3]; readonly Transform _pena, _colher, _folha, _pilha, _ave, _asa0, _asa1, _caldo, _chama, _ingr; readonly Material _tinta; readonly Bolha[] _bol = new Bolha[9]; readonly Fumo[] _fum = new Fumo[26];
        readonly Quadros _luz, _runa; readonly float[] _pontos; Color _cor, _corAlvo; int _qualCor; float _rel, _tFumo, _tCham, _tRuna, _mexe, _orb, _vooT = 9, _pula; bool _boom, _jogou, _acordou, _voou, _idea; Vector3 _vooDe;
        static readonly Vector3[] Posto = { new Vector3(-4.45f, 0.27f, 4.42f), new Vector3(4.5f, 0.57f, 4.24f), new Vector3(0, 0.12f, 6.4f), new Vector3(-6.7f, 0.3f, 7.42f) }, Pote = { new Vector3(4.5f, 1.36f, 5.75f) };
        static readonly Color[] Cores = { new Color(0.36f, 0.95f, 0.42f), new Color(0.75f, 0.36f, 1), new Color(0.3f, 0.75f, 1), new Color(1, 0.42f, 0.66f), new Color(1, 0.72f, 0.22f) };
        public float Meia { get { return 7.4f; } } public float Altura { get { return 3.1f; } }
        static float Su(float a, float b, float x) { x = Mathf.Clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); }
        static float Morro(float a, float b, float x) { return x <= a || x >= b ? 0 : Mathf.Sin((x - a) / (b - a) * Mathf.PI); }
        static void Ve(Transform t, bool v) { if (t != null && t.gameObject.activeSelf != v) t.gameObject.SetActive(v); }
        Transform Novo(string nome, Transform pai = null) { var t = _c.Monta(_c.Raiz[nome], pai == null ? _r : pai); return t; }
        Material Tinge(Transform t) { var r = t.GetComponent<MeshRenderer>(); var l = r.sharedMaterials; var m = new Material(l[0]); l[0] = m; r.sharedMaterials = l; return m; }
        Vector3 Fora(Vector3 p) { return _r.position + _r.rotation * (p * _r.localScale.x); }

        public CantoDoAprendiz(Cena c, Mundo m, Efeitos ef, Transform raiz, CCasa casa)
        {
            _c = c; _m = m; _ef = ef; _r = new GameObject("Cantinho do Aprendiz de Vela").transform; _r.SetParent(raiz, false); _r.localPosition = new Vector3(casa.x, 0, casa.z); _r.localRotation = Quaternion.LookRotation(new Vector3(-casa.x, 0, -casa.z).normalized);
            Novo("canto_vela_moveis"); Novo("canto_vela_fogos"); _pontos = System.Array.Find(c.A.rotas, r => r.id == "canto_velas").p;
            for (int i = 0; i < 8; i++) { var g = new GameObject("livro voador").transform; g.SetParent(_r, false); _liv[i] = new Livro { T = g, A = Novo("canto_livro" + i % 4, g), B = Novo("canto_livro" + i % 4, g) }; }
            for (int i = 0; i < 6; i++) _velas[i] = Novo("canto_vela"); for (int i = 0; i < 6; i++) _fogo[i] = Novo("canto_chama"); for (int i = 0; i < 3; i++) _z[i] = Novo("canto_z");
            _pena = Novo("canto_pena"); _colher = Novo("canto_colher"); _pilha = Novo("canto_folha"); _pilha.localPosition = new Vector3(-4.32f, 1.075f, 5.28f); _folha = Novo("canto_folha"); _ave = Novo("canto_ave"); _asa0 = Novo("canto_asa", _ave); _asa1 = Novo("canto_asa", _ave); _ave.localScale = Vector3.zero;
            _caldo = Novo("canto_caldo"); _caldo.localPosition = Pote[0]; _caldo.localScale = Vector3.one * 1.03f; _tinta = Tinge(_caldo); _ingr = Novo("canto_bolha"); Tinge(_ingr).SetColor("_Cor", new Color(1, 0.45f, 0.6f)); Ve(_ingr, false); _chama = Novo("canto_chama"); _chama.localPosition = new Vector3(-4.35f, 8.95f, -0.9f);
            for (int i = 0; i < _bol.Length; i++) { _bol[i] = new Bolha { T = Novo("canto_bolha"), K = i / (float)_bol.Length }; var r = _bol[i].T.GetComponent<MeshRenderer>(); var l = r.sharedMaterials; l[0] = _tinta; r.sharedMaterials = l; }
            for (int i = 0; i < _fum.Length; i++) { var f = _fum[i] = new Fumo { T = Novo("canto_fumo") }; f.M = Tinge(f.T); Ve(f.T, false); }
            _luz = new Quadros(c, raiz, "luz das velas do Aprendiz", _pontos.Length / 4 + 30, c.Luz, true); _runa = new Quadros(c, raiz, "letras de magia", 40, Resources.Load<Texture2D>("Efeitos/estrela"), true); _cor = _corAlvo = Cores[0]; _rel = Random.value * 10;
        }
        public void Limpa() { _a.Clear(); for (int i = 0; i < 4; i++) _em[i] = null; }
        public void Entra(int qual, Transform corpo, Dictionary<int, Transform> p, int raiz)
        {
            var a = new Ator { J = qual, T = corpo, Corpo = p[raiz + 2], Cabeca = p[raiz + 3], Olhos = p[raiz + 4], Vela = p[raiz + 5], Livro = p[raiz + 8] };
            // andando ele leva a vela e o livro; trabalhando, as mãos ficam livres
            a.Dir = _c.Monta(_c.Raiz["canto_braco_d"], a.Vela.parent); a.Dir.localPosition = a.Vela.localPosition; a.Esq = _c.Monta(_c.Raiz["canto_braco"], a.Livro.parent); a.Esq.localPosition = a.Livro.localPosition; a.Est = Estacao(a); a.P = Posto[a.Est]; a.Tau = 3 + 2.7f * qual; _em[a.Est] = a; _a.Add(a);
        }
        int Estacao(Ator a) { return (a.J + (int)(_rel / Turno)) % 4; }
        static readonly Vector3 Praca = new Vector3(0, 0, 4.9f);
        static void Saida(int e, List<Vector3> l) { l.Add(Posto[e]); if (e == Mesa) { l.Add(new Vector3(-3.1f, 0, 3.7f)); l.Add(new Vector3(-2.2f, 0, 4.6f)); } else if (e == Panela) { l.Add(new Vector3(3.3f, 0, 3.6f)); l.Add(new Vector3(2.4f, 0, 4.5f)); } else if (e == Soneca) { l.Add(new Vector3(-5.2f, 0, 7.7f)); l.Add(new Vector3(-3, 0, 7.9f)); l.Add(new Vector3(-2.2f, 0, 6)); } }
        static Trilho Rota(int de, int para) { var a = new List<Vector3>(); Saida(de, a); var b = new List<Vector3>(); Saida(para, b); if (de != Tapete && para != Tapete) a.Add(Praca); for (int i = b.Count - 1; i >= 0; i--) a.Add(b[i]); var f = new float[a.Count * 3]; for (int i = 0; i < a.Count; i++) { f[i * 3] = a[i].x; f[i * 3 + 1] = a[i].y; f[i * 3 + 2] = a[i].z; } return new Trilho(f, true); }

        // a mão (fora do ombro) aponta para um lugar do cantinho
        static readonly Vector3 MaoE = new Vector3(-0.06f, -0.2f, -0.28f), MaoD = new Vector3(0.06f, -0.2f, -0.28f);
        void Aponta(Ator a, Transform braco, Vector3 alvo, float k) { var d = Quaternion.Inverse(a.T.localRotation) * (Fora(alvo) - a.T.position) * (1 / Tam) - braco.localPosition; braco.localRotation = Quaternion.Slerp(braco.localRotation, Quaternion.FromToRotation(braco == a.Dir ? MaoD : MaoE, d), k); }
        Vector3 Mao(Ator a, Transform braco) { var q = a.T.localPosition + a.T.localRotation * ((braco.localPosition + braco.localRotation * (braco == a.Dir ? MaoD : MaoE) * 1.15f) * Tam); return Quaternion.Inverse(_r.rotation) * (q - _r.position); }

        public float Passo(int qual, float dt, float t, float pulo)
        {
            var a = _a[qual]; a.Tau += dt; float yaw = 0, pit = 0, rol = 0, cab = 0, cabY = 0, cabZ = 0, olho = Mathf.Repeat(t + a.J * 1.3f, 3.7f) < 0.13f ? 0.12f : 1, bd = 14, be = 14, bdz = 0, bez = 0, respira = 1 + 0.02f * Mathf.Sin(t * 2.2f + a.J), chao; var p = a.P;
            bool anda = a.Rota != null; int quer = Estacao(a); if (!anda && quer != a.Est && (a.Espera += dt) > 0.4f + a.J * 0.9f) { a.Espera = 0; a.Alvo = quer; if (_em[a.Est] == a) _em[a.Est] = null; a.Rota = Rota(a.Est, quer); a.S = 0; anda = true; }
            float w = _w[a.Est], u = 0;
            if (anda)
            {
                a.S += dt * 2.3f; p = a.Rota.Em(a.S); var d = a.Rota.Em(a.S + 0.5f) - a.Rota.Em(a.S - 0.5f); yaw = Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg; float f = t * 9 + a.J; chao = p.y; p.y += Mathf.Abs(Mathf.Sin(f)) * 0.14f; rol = Mathf.Sin(f) * 5; bd = 20 + 22 * Mathf.Sin(f); be = 24; cab = -3; cabZ = -Mathf.Sin(f) * 3;
                if (a.S >= a.Rota.L) { a.Rota = null; a.Est = a.Alvo; a.Tau = 0; _em[a.Est] = a; }
            }
            else
            {
                chao = Posto[a.Est].y; p = Posto[a.Est]; switch (a.Est)
                {
                    case Mesa: // molha a pena, escreve, tem uma ideia, e a folha vira passarinho
                        u = a.Tau % 15; { float esc = Su(1.9f, 2.4f, u) - Su(9, 9.4f, u); cab = -24 - 5 * esc + 30 * Morro(9.2f, 11.4f, u) + 26 * Su(11, 12, u) * (1 - Su(14, 15, u)); pit = -7 * esc; cabY = 9 * Mathf.Sin(u * 1.7f) * esc - 24 * Morro(0.1f, 2, u) + 22 * Morro(11, 14.6f, u); cabZ = 5 * Mathf.Sin(u * 0.9f); p.y += 0.16f * Mathf.Abs(Mathf.Sin((u - 9.3f) * 7)) * (u > 9.3f && u < 10.6f ? 1 : 0); bd = 46; bdz = -12; be = 40; rol = 1.5f * Mathf.Sin(u * 1.3f); } break;
                    case Panela: // mexe, joga um ingrediente, estoura fumaça colorida e ele ri
                        u = a.Tau % 17; { float mex = 1 - Su(10.2f, 10.7f, u) + Su(15.6f, 16.3f, u), sust = Morro(12.1f, 13.1f, u), ri = u > 13.1f && u < 15.4f ? 1 : 0; pit = -6 * mex + 24 * sust; rol = 5 * Mathf.Sin(_mexe) * mex; yaw = 9 * Mathf.Cos(_mexe) * mex; cab = -14 * mex + 14 * sust - 9 * ri * Mathf.Abs(Mathf.Sin(u * 11)); cabY = -12 * Mathf.Sin(_mexe) * mex; p.z -= 0.3f * sust; p.y += 0.5f * sust + 0.13f * ri * Mathf.Abs(Mathf.Sin(u * 9)); bd = 40 + 70 * sust + 40 * ri; be = 40 + 70 * sust + 30 * ri; bdz = 30 * sust; bez = -30 * sust; if (sust > 0) olho = 1.25f; if (ri > 0) olho = 0.25f; } break;
                    case Tapete: // levanta livros e velas, tudo gira em volta dele, e volta para o lugar
                        u = a.Tau % 21; { float er = a.Ergue, vai = 1 + 0.5f * Mathf.Sin(t * 1.7f); p.y += er * (0.85f + 0.16f * Mathf.Sin(t * 2.1f)) + 0.12f * Morro(0.1f, 0.9f, u); bd = 20 + er * (92 + 16 * Mathf.Sin(t * 2.3f)); be = 20 + er * (92 + 16 * Mathf.Sin(t * 2.3f + 1.6f)); bdz = er * (34 + 10 * vai); bez = -bdz; cab = 16 * er - 20 * Morro(17.6f, 20, u); pit = 4 * er - 16 * Morro(17.8f, 20, u); yaw = Mathf.Sin(t * 0.5f) * 18 * er + 360 * Su(14, 16, u); rol = 4 * Mathf.Sin(t * 1.3f) * er; olho = er > 0.5f ? Mathf.Min(olho, 0.9f) : olho; } break;
                    default: // cochila em cima do livro, acorda num susto, vira a página e cai no sono de novo
                        u = a.Tau % 22; { float dorme = 1 - Su(13, 13.25f, u) + Su(20.2f, 21.6f, u), nod = Morro(17, 18, u) + Morro(18.1f, 19.2f, u) + Morro(19.3f, 20.6f, u); respira = 1 + 0.035f * Mathf.Sin(t * 1.5f) * dorme; pit = -34 * dorme - 5 * nod; cab = -34 * dorme - 22 * nod + 12 * Morro(13, 14.4f, u); cabZ = 13 * dorme; cabY = 40 * Mathf.Sin((u - 13.6f) * 3.4f) * (Su(13.7f, 14, u) - Su(15.6f, 16, u)); p.y += 0.55f * Morro(13, 13.5f, u) + 0.02f * Mathf.Sin(t * 1.5f) * dorme; bd = 62 - 14 * dorme + 34 * Morro(16, 17.1f, u); be = 62 - 14 * dorme; bdz = 16; bez = -16; olho = dorme > 0.5f ? 0.1f : u < 14.5f ? 1.3f : Mathf.Min(olho, 1 - 0.75f * Su(16.8f, 17.6f, u) * (1 - 0.6f * Mathf.Abs(Mathf.Sin(u * 3)))); } break;
                }
            }
            if (pulo < 1) { p.y += Mathf.Sin(pulo * Mathf.PI) * 1.5f; yaw += pulo * 360; olho = 1.2f; bd = be = 120; }
            if (anda) a.Yaw += Mathf.Clamp(Eixo.Volta((yaw - a.Yaw) * Mathf.Deg2Rad) * Mathf.Rad2Deg, -520 * dt, 520 * dt); else { float falta = Eixo.Volta((yaw - a.Yaw) * Mathf.Deg2Rad) * Mathf.Rad2Deg; a.Yaw = Mathf.Abs(falta) > 60 && a.Tau < 1.2f ? a.Yaw + Mathf.Sign(falta) * 420 * dt : a.Yaw + falta * Mathf.Min(1, dt * 14); } a.P = p;
            a.T.localPosition = Fora(p); a.T.localRotation = _r.localRotation * Quaternion.Euler(0, a.Yaw + 180, 0) * Quaternion.Euler(pit, 0, rol); a.Corpo.localScale = new Vector3(2 - respira, respira, 2 - respira); a.Cabeca.localPosition = new Vector3(0, 1 + (respira - 1) * 0.9f, 0); a.Cabeca.localRotation = Quaternion.Euler(cab, cabY, cabZ); a.Olhos.localScale = new Vector3(1, olho, 1); a.Olhos.localPosition = new Vector3(0, 0.2f * (1 - olho), 0);
            a.Dir.localRotation = Quaternion.Euler(bd, 0, bdz); a.Esq.localRotation = Quaternion.Euler(be, 0, bez); a.Livro.localRotation = Quaternion.Euler(anda ? 8 + 3 * Mathf.Sin(t * 9) : 10, 0, 0); a.Vela.localRotation = Quaternion.Euler(6 + 3 * Mathf.Sin(t * 9 + 1), 0, 0); Ve(a.Livro, anda); Ve(a.Vela, anda); Ve(a.Esq, !anda); Ve(a.Dir, !anda);
            if (!anda) Maos(a, u, t); return chao;
        }
        void Maos(Ator a, float u, float t)
        {
            if (a.Est == Mesa)
            {
                // a ponta da pena corre pelas linhas da folha
                var tinta = new Vector3(-3.78f, 1.3f, 5.48f); var linha = Linha(u); float esc = Su(1.7f, 2.2f, u) * (1 - Su(9, 9.5f, u)), mol = Morro(0, 1.9f, u), alto = Morro(9.2f, 11.2f, u); var ponta = Vector3.Lerp(new Vector3(-4.1f, 1.45f, 5.1f), linha, esc); ponta = Vector3.Lerp(ponta, tinta + Vector3.up * (0.05f + 0.1f * Mathf.Abs(Mathf.Sin(u * 7))), Su(0, 0.6f, mol)); ponta = Vector3.Lerp(ponta, new Vector3(-3.95f, 3.1f, 4.75f), alto);
                _pena.localPosition = ponta; _pena.localRotation = Quaternion.Euler(-24 - 10 * alto, 12 * Mathf.Sin(u * 17) * esc, -24 + 5 * Mathf.Sin(u * 21) * esc); Aponta(a, a.Esq, ponta + new Vector3(0.02f, 0.2f, -0.12f), 1); Aponta(a, a.Dir, new Vector3(-4.75f, 1.15f, 5.25f), 1 - Su(11, 11.4f, u) * (1 - Su(14, 14.5f, u))); if (u > 11 && u < 14.4f) a.Dir.localRotation = Quaternion.Euler(130, 0, 24 + 20 * Mathf.Sin(t * 11));
            }
            else if (a.Est == Panela)
            {
                float mex = 1 - Su(10.2f, 10.7f, u) + Su(15.6f, 16.3f, u); if (mex > 0.5f) { var q = _colher.localPosition + _colher.localRotation * Vector3.up; Aponta(a, a.Dir, q + _colher.localRotation * Vector3.up * 0.18f, 1); Aponta(a, a.Esq, q + _colher.localRotation * Vector3.up * 0.48f, 1); }
                else if (u > 10.6f && u < 11.7f) { a.Esq.localRotation = Quaternion.Euler(Mathf.Lerp(40, 165, Morro(10.6f, 11.9f, u)), 0, -14); if (u < 11.25f) _ingr.localPosition = Mao(a, a.Esq) + Vector3.up * 0.12f; }
            }
            else if (a.Est == Soneca) { float vira = Morro(16, 17.1f, u); if (vira > 0) Aponta(a, a.Dir, new Vector3(-6.7f + 0.55f * Mathf.Cos((u - 16) / 1.1f * Mathf.PI), 1.15f + 0.35f * vira, 8.35f), 1); }
        }
        static Vector3 Linha(float u) { float k = Mathf.Clamp01((u - 2.2f) / 6.8f) * 5, l = Mathf.Min(4, Mathf.Floor(k)), x = k - l; return new Vector3(-4.1f - 0.42f * x + 0.02f * Mathf.Sin(u * 31), 1.11f + 0.025f * Mathf.Abs(Mathf.Sin(u * 19)) + (x > 0.93f ? 0.08f : 0), 5.46f - 0.09f * l); }

        void Solta(Vector3 p, Vector3 v, Color c, float tam, float dur) { foreach (var f in _fum) if (f.K >= 1) { f.P = p; f.V = v; f.K = 0; f.Dur = dur; f.Tam = tam; f.Gira = Random.value * 360; f.M.SetColor("_Cor", c); Ve(f.T, true); return; } }

        public void Coisas(float dt, float t, float tam, bool perto)
        {
            Ve(_r, tam > 0.01f); if (tam <= 0.01f) return; _r.localScale = Vector3.one * tam; _rel += dt; float noite = _m.Noite; _luz.Comeca(_m.Cam); _runa.Comeca(_m.Cam);
            for (int e = 0; e < 4; e++) _w[e] = Mathf.MoveTowards(_w[e], _em[e] != null ? 1 : 0, dt * 1.4f); float U(int e, float v) { return _em[e] != null ? _em[e].Tau % v : -1; }
            Caldeirao(U(Panela, 17), dt, t); Escrita(U(Mesa, 15), dt, t); Magia(U(Tapete, 21), dt, t); Sono(U(Soneca, 22), dt, t);
            // fumaça que sobe da chaminé, na cor da poção
            if ((_tCham -= dt) < 0) { _tCham = 0.75f; Solta(new Vector3(2.93f, 11.1f, -1.9f), new Vector3(0.35f, 1.1f, 0.1f), Color.Lerp(_cor, Color.white, 0.45f), 1.0f, 3.2f); }
            foreach (var f in _fum) { if (f.K >= 1) continue; f.K += dt / f.Dur; if (f.K >= 1) { Ve(f.T, false); continue; } f.V *= 1 - dt * 0.9f; f.P += (f.V + new Vector3(Mathf.Sin(t * 2 + f.Gira) * 0.25f, 0.35f, 0)) * dt; float s = f.Tam * Mathf.Sin(Mathf.Min(1, f.K * 3.2f) * Mathf.PI / 2) * (1 - Su(0.55f, 1, f.K)); f.T.localPosition = f.P; f.T.localScale = Vector3.one * Mathf.Max(0.001f, s); f.T.localRotation = Quaternion.Euler(0, f.Gira + f.K * 90, f.K * 40); }
            // chamas vivas: a da torre, as do fogo e o clarão de cada vela
            float ch = 1 + 0.07f * Mathf.Sin(t * 9) + 0.05f * Mathf.Sin(t * 17.3f); _chama.localScale = new Vector3(1.9f * (2 - ch), 2.1f * ch, 1.9f * (2 - ch)); _chama.localRotation = Quaternion.Euler(4 * Mathf.Sin(t * 3.1f), t * 40, 5 * Mathf.Sin(t * 2.3f)); Clarao(new Vector3(-4.35f, 10.3f, -0.9f), 5.5f + 8 * noite, 0.28f + 0.3f * noite, t, 0);
            for (int i = 0; i < 6; i++) { float q = i * Mathf.PI / 3, s = 0.62f + 0.16f * Mathf.Sin(t * 11 + i * 2.1f) + 0.1f * Mathf.Sin(t * 19 + i); _fogo[i].localPosition = new Vector3(4.5f + Mathf.Cos(q) * 0.62f, 0.12f, 5.75f + Mathf.Sin(q) * 0.62f); _fogo[i].localScale = new Vector3(0.62f, s, 0.62f); _fogo[i].localRotation = Quaternion.Euler(0, i * 50, 7 * Mathf.Sin(t * 7 + i)); } Clarao(new Vector3(4.5f, 0.5f, 6.9f), 3 + 3 * noite, 0.22f + 0.3f * noite, t, 3);
            for (int i = 0; i < _pontos.Length; i += 4) Clarao(new Vector3(_pontos[i], _pontos[i + 1] + 0.1f, _pontos[i + 2]), _pontos[i + 3] * 4 + 2.2f * noite, 0.3f + 0.34f * noite, t, i * 0.7f);
            _luz.Fim(); _runa.Fim();
        }
        void Clarao(Vector3 p, float s, float k, float t, float fase) { k *= 0.85f + 0.15f * Mathf.Sin(t * 8 + fase * 5) * Mathf.Sin(t * 5.3f + fase); _luz.Poe(Fora(p), s, s, new Color(1, 0.68f, 0.3f, k)); }

        void Caldeirao(float u, float dt, float t)
        {
            float w = _w[Panela], mex = u < 0 ? 0 : 1 - Su(10.2f, 10.7f, u) + Su(15.6f, 16.3f, u); _mexe += dt * (0.25f + 2.5f * mex * w); _caldo.localRotation = Quaternion.Euler(0, _mexe * 57 * 0.8f, 0); _cor = Color.Lerp(_cor, _corAlvo, Mathf.Min(1, dt * 5)); _tinta.SetColor("_Cor", _cor);
            var ponta = Pote[0] + new Vector3(Mathf.Sin(_mexe) * 0.5f, -0.35f, -0.28f + Mathf.Cos(_mexe) * 0.38f); var topo = Vector3.Lerp(new Vector3(5.25f, 2.3f, 5.0f), new Vector3(4.5f + Mathf.Sin(_mexe) * 0.26f, 2.75f, 4.72f + Mathf.Cos(_mexe) * 0.16f), w * mex); if (mex < 0.3f || w < 0.3f) ponta = Vector3.Lerp(ponta, Pote[0] + new Vector3(0.35f, -0.35f, 0.1f), 1 - Mathf.Min(mex, w) / 0.3f); _colher.localPosition = ponta; _colher.localRotation = Quaternion.FromToRotation(Vector3.up, topo - ponta);
            for (int i = 0; i < _bol.Length; i++) { var b = _bol[i]; b.K += dt / Mathf.Max(0.3f, b.Dur); if (b.K >= 1 || b.Dur == 0) { b.K = b.Dur == 0 ? b.K : 0; float a = Random.value * 6.283f, r = Random.value * 0.72f; b.X = Mathf.Cos(a) * r; b.Z = Mathf.Sin(a) * r; b.Tam = 0.18f + Random.value * 0.3f; b.Dur = 0.8f + Random.value * 1.1f; } float k = b.K < 0.85f ? Mathf.Sin(b.K / 0.85f * Mathf.PI / 2) : 1 + (b.K - 0.85f) * 2; b.T.localPosition = Pote[0] + new Vector3(b.X, 0.02f + 0.1f * b.K, b.Z); b.T.localScale = Vector3.one * (b.K > 0.94f ? 0.001f : b.Tam * k); }
            if ((_tFumo -= dt) < 0) { _tFumo = 0.5f; Solta(Pote[0] + new Vector3((Random.value - 0.5f) * 0.9f, 0.1f, (Random.value - 0.5f) * 0.9f), new Vector3((Random.value - 0.5f) * 0.3f, 0.9f, 0), Color.Lerp(_cor, Color.white, 0.25f), 0.5f + Random.value * 0.35f, 2); }
            bool voa = u > 10.7f && u < 12.05f; Ve(_ingr, voa); if (voa) { _ingr.localScale = Vector3.one * 0.42f; if (u > 11.25f) { if (!_jogou) { _jogou = true; _vooDe = _ingr.localPosition; } float k = (u - 11.25f) / 0.8f; _ingr.localPosition = Vector3.Lerp(_vooDe, Pote[0], k) + Vector3.up * (Mathf.Sin(k * Mathf.PI) * 1.1f); } } else _jogou = false;
            if (u > 12.05f && u < 12.6f && !_boom) { _boom = true; _qualCor = (_qualCor + 1) % Cores.Length; _corAlvo = Cores[_qualCor]; for (int i = 0; i < 11; i++) { float a = i * 0.571f, r = 1.1f + 0.5f * (i % 3); Solta(Pote[0] + new Vector3(Mathf.Cos(a) * 0.3f, 0.2f, Mathf.Sin(a) * 0.3f), new Vector3(Mathf.Cos(a) * r, 2.1f + 0.9f * (i % 4), Mathf.Sin(a) * r), Color.Lerp(_corAlvo, Color.white, 0.08f * (i % 4)), 1.1f + 0.35f * (i % 3), 1.9f + 0.14f * i); } _ef.Estoura(Fora(Pote[0] + Vector3.up * 0.4f), 26, _corAlvo); } if (u < 12) _boom = false;
        }
        void Escrita(float u, float dt, float t)
        {
            float w = _w[Mesa]; if (u < 0) { _pena.localPosition = new Vector3(-3.78f, 1.2f, 5.48f); _pena.localRotation = Quaternion.Euler(8, 0, -14); }
            // letras de luz saindo da folha enquanto escreve
            if (u > 2.2f && u < 9) for (int i = 0; i < 9; i++) { float k = Mathf.Repeat(t * 0.42f + i / 9f, 1), q = i * 2.4f; _runa.Poe(Fora(new Vector3(-4.32f + Mathf.Sin(q + k * 3) * (0.25f + k * 0.5f), 1.2f + k * 2.1f, 5.3f + Mathf.Cos(q) * 0.25f)), 0.34f * (1 - k * 0.5f), 0.34f * (1 - k * 0.5f), new Color(1, 0.86f, 0.45f, Mathf.Sin(k * Mathf.PI) * w), q + k * 2); }
            if (u > 9.25f && u < 9.6f && !_idea) { _idea = true; _ef.Estoura(Fora(new Vector3(-4.1f, 3.3f, 4.6f)), 12, new Color(1, 0.9f, 0.4f)); } if (u < 9) _idea = false;
            // a folha sobe, dobra, vira passarinho e voa até a janela de cima
            float v = u - 11; if (v >= 0 && !_voou) { _voou = true; _vooT = 0; } if (u >= 0 && u < 10.8f) _voou = false; if (_vooT < 9) _vooT += dt; float f = _vooT; bool voando = f < 7;
            float dob = Su(0.7f, 1.3f, f); _folha.localScale = Vector3.one * (voando ? Mathf.Max(0.001f, 1 - dob) : Su(7, 7.6f, f)); var casa = new Vector3(-4.32f, 1.1f, 5.28f); var alto = casa + new Vector3(0, 1.5f, 0.35f); _folha.localPosition = voando ? Vector3.Lerp(casa, alto, Su(0, 0.9f, f)) : casa; _folha.localRotation = voando ? Quaternion.Euler(0, 400 * Su(0.3f, 1.3f, f), 30 * Mathf.Sin(f * 6)) : Quaternion.identity;
            if (f - dt < 1 && f >= 1 && voando) _ef.Estoura(Fora(alto), 10, new Color(1, 0.95f, 0.8f)); _ave.localScale = Vector3.one * (voando ? Mathf.Max(0.001f, 1.25f * dob * (1 - Su(6.3f, 7, f))) : 0.001f); if (voando && f > 0.6f) { var p = Voo(f, alto); var q = Voo(f + 0.06f, alto); _ave.localPosition = p; var d = q - p; if (d.sqrMagnitude > 1e-6f) _ave.localRotation = Quaternion.LookRotation(d.normalized * -1); float bate = 34 * Mathf.Sin(f * 15); _asa0.localRotation = Quaternion.Euler(0, 0, 12 + bate); _asa1.localRotation = Quaternion.Euler(0, 180, 0) * Quaternion.Euler(0, 0, 12 + bate); for (int i = 1; i < 6; i++) _runa.Poe(Fora(Voo(f - i * 0.09f, alto)), 0.3f - 0.04f * i, 0.3f - 0.04f * i, new Color(1, 0.9f, 0.55f, 0.8f - 0.14f * i), i + f * 3); }
        }
        static Vector3 Voo(float f, Vector3 de)
        {
            float k = Mathf.Clamp01((f - 1) / 6), a = 2.2f + k * 9.4f, r = 3.4f * Mathf.Sin(Mathf.Min(1, k * 1.25f) * Mathf.PI) + 0.01f; var c = Vector3.Lerp(de, new Vector3(0, 5.3f, 3.6f), Su(0.15f, 1, k)); return c + new Vector3(Mathf.Cos(a) * r, Mathf.Sin(k * Mathf.PI) * 2.0f + 0.25f * Mathf.Sin(f * 5), Mathf.Abs(Mathf.Sin(a * 0.5f)) * r * 1.1f);
        }
        void Magia(float u, float dt, float t)
        {
            float quer = u < 0 ? 0 : Su(0.8f, 3.2f, u) * (1 - Su(15.6f, 17.6f, u)), w = _w[Tapete] * quer; var a = _em[Tapete]; if (a != null) a.Ergue = w; _orb += dt * (0.35f + 1.0f * w + 3.4f * (u < 0 ? 0 : Morro(13.6f, 16, u)));
            for (int i = 0; i < 8; i++)
            {
                // cada livro sobe na sua vez, bate as capas como asas e folheia sozinho
                float k = Su(0, 1, Mathf.Clamp01(w * 2.2f - i * 0.15f)), g = _orb * k + i * Mathf.PI / 4, r = Mathf.Lerp(1.5f, 2.35f + 0.25f * Mathf.Sin(t * 0.9f + i), k), ab = Mathf.Lerp(88, 12 + 26 * (0.5f + 0.5f * Mathf.Sin(t * 6.5f + i * 1.9f)), k); var b = _liv[i];
                b.T.localPosition = new Vector3(Mathf.Sin(g) * r, Mathf.Lerp(0.2f + 0.02f * (i % 2), 1.9f + 0.9f * (i % 2) + 0.35f * Mathf.Sin(t * 1.9f + i * 1.3f), k), 6.4f + Mathf.Cos(g) * r); b.T.localRotation = Quaternion.Euler(0, g * Mathf.Rad2Deg + 90, 0) * Quaternion.Euler(-16 * k, 0, 90 * (1 - k) + 10 * k * Mathf.Sin(t * 2 + i)); b.T.localScale = Vector3.one * (0.72f + 0.1f * k); b.A.localRotation = Quaternion.Euler(0, 0, ab); b.B.localRotation = Quaternion.Euler(0, 180, 0) * Quaternion.Euler(0, 0, ab);
            }
            for (int i = 0; i < 6; i++) { float k = Su(0, 1, Mathf.Clamp01(w * 1.9f - 0.3f - i * 0.1f)), g = -_orb * 0.8f * k + i * Mathf.PI / 3 + 0.3f, r = Mathf.Lerp(2.15f, 1.55f, k); var p = new Vector3(Mathf.Sin(g) * r, Mathf.Lerp(0.1f, 3.7f + 0.3f * Mathf.Sin(t * 1.6f + i * 2), k), 6.4f + Mathf.Cos(g) * r); _velas[i].localPosition = p; _velas[i].localRotation = Quaternion.Euler(7 * k * Mathf.Sin(t * 1.4f + i), 0, 7 * k * Mathf.Cos(t * 1.1f + i)); _velas[i].localScale = Vector3.one * (1 + 0.15f * k); Clarao(p + Vector3.up * 0.8f, 1.3f + 1.8f * _m.Noite, 0.42f, t, i * 1.7f); }
            if (w > 0.05f) for (int i = 0; i < 20; i++) { float k = Mathf.Repeat(t * 0.3f + i * 0.618f, 1), g = i * 2.4f + t * 0.8f + k * 3, r = 2.5f - 1.2f * k; _runa.Poe(Fora(new Vector3(Mathf.Sin(g) * r, 0.2f + k * 4.6f, 6.4f + Mathf.Cos(g) * r)), 0.34f, 0.34f, i % 3 == 0 ? new Color(1, 0.85f, 0.4f, Mathf.Sin(k * Mathf.PI) * w) : new Color(0.72f, 0.5f, 1, Mathf.Sin(k * Mathf.PI) * w), g); }
        }
        void Sono(float u, float dt, float t)
        {
            float d = u < 0 ? 0 : (1 - Su(12.7f, 13, u) + Su(21, 21.8f, u)) * _w[Soneca]; var frente = Quaternion.Inverse(_r.rotation) * (_m.Cam.transform.position - Fora(Posto[Soneca])); float g = Mathf.Atan2(frente.x, frente.z) * Mathf.Rad2Deg;
            for (int i = 0; i < 3; i++) { float k = Mathf.Repeat(t * 0.3f + i / 3f, 1), s = d * Mathf.Sin(k * Mathf.PI) * (0.5f + 0.75f * k); _z[i].localPosition = new Vector3(-6.4f + 0.35f * Mathf.Sin(k * 7) + k * 0.5f, 2.2f + k * 2.1f, 8.3f); _z[i].localScale = Vector3.one * Mathf.Max(0.001f, s); _z[i].localRotation = Quaternion.Euler(0, g + 180, 14 * Mathf.Sin(k * 7)); }
            if (u > 13 && u < 13.4f && !_acordou) { _acordou = true; _ef.Estoura(Fora(new Vector3(-6.6f, 3, 8)), 14, new Color(0.75f, 0.9f, 1)); } if (u < 12) _acordou = false;
        }
    }
}
