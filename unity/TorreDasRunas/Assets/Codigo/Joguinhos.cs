using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    /// <summary>As regras de um minijogo de treino, num quadro de 360 por 360. Não usa nada do Unity.</summary>
    public abstract class Joguinho
    {
        public string Id = "", Msg = ""; public double Prepara = 1.3; public bool Fim; public Func<double> Sorte = new Random().NextDouble;
        /// <summary>Toca uma nota (1, 2, 3 e assim por diante).</summary>
        public Action<int> Nota = n => { };
        /// <summary>Acerto ou erro importante.</summary>
        public Action<bool> Efeito = b => { };
        public abstract void Comeca(double d); public abstract void Passo(double dt); public abstract double Q { get; } public abstract string[] Placar { get; }
        public virtual void Baixa(double x, double y) { } public virtual void Move(double x, double y) { } public virtual void Solta() { }
        /// <summary>O que o nível pede: números para mostrar antes e durante o treino.</summary>
        public abstract string[][] Desafio(double d);
        public void Anda(double dt) { dt = Math.Min(dt, 0.05); if (Prepara > 0) Prepara -= dt; else if (!Fim) Passo(dt); }
        protected int Dado(int n) { return (int)Math.Floor(Sorte() * n); }
        protected static double Arr(double x) { return Math.Floor(x + 0.5); }
        protected static string Num(double x) { return x.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ','); }
        protected static string[] Par(object a, string b) { return new[] { a.ToString(), b }; }
        protected static double Longe(double a, double b, double x, double y) { return Math.Sqrt((a - x) * (a - x) + (b - y) * (b - y)); }
        public static Joguinho Novo(string id) { Joguinho j = id == "selo" ? new JogoSelo() : id == "esf" ? new JogoEsferas() : id == "equ" ? new JogoEquilibrio() : id == "alqr" ? new JogoAlquimia() : id == "esp" ? new JogoEspelho() : (Joguinho)new JogoMemoria(); j.Id = id; return j; }
    }

    /// <summary>Desenhar o Selo: ligar as runas em ordem, sem soltar o dedo.</summary>
    public class JogoSelo : Joguinho
    {
        public struct Ponto { public double X, Y; }
        public int N, I, K, Feitos; public const int R = 4; public double Raio, T, Resta, Espera; public readonly List<Ponto> P = new List<Ponto>(), Risco = new List<Ponto>(); public bool Dedo;
        static int Quantos(double d) { return Math.Max(4, (int)Arr(5 + 3 * d)); } static double Folga(double d) { return 27 - 11 * d; } static double Tempo(double d) { return 8.2 - 2.8 * d; }
        public override string[][] Desafio(double d) { return new[] { Par(Quantos(d), "runas por selo"), Par(Arr(100 - Folga(d) / 0.9) + "%", "de precisão"), Par(Num(Tempo(d)) + " s", "por selo") }; }
        public override void Comeca(double d) { N = Quantos(d); Raio = Folga(d); T = Tempo(d); Faz(); Msg = "Ligue as runas em ordem, sem soltar"; }
        void Faz()
        {
            P.Clear(); int volta = 0; double vao = 82; while (P.Count < N) { if (++volta % 60 == 0) vao -= 4; double x = 50 + Sorte() * 260, y = 60 + Sorte() * 240; bool cabe = true; foreach (var p in P) if (Longe(p.X, p.Y, x, y) <= vao) cabe = false; if (cabe) P.Add(new Ponto { X = x, Y = y }); }
            I = 0; Resta = T; Risco.Clear(); Dedo = false;
        }
        void Proximo(bool ok) { if (ok) Feitos++; Efeito(ok); K++; if (K >= R) { Fim = true; return; } Faz(); Espera = 0.6; }
        public override void Passo(double dt) { if (Espera > 0) { Espera -= dt; return; } Resta -= dt; if (Resta <= 0) { Msg = "O tempo do selo acabou!"; Proximo(false); } }
        public override void Baixa(double x, double y) { if (Espera > 0) return; Dedo = true; I = 0; Risco.Clear(); Risco.Add(new Ponto { X = x, Y = y }); Move(x, y); }
        public override void Move(double x, double y)
        {
            if (!Dedo) return; Risco.Add(new Ponto { X = x, Y = y }); if (Risco.Count > 40) Risco.RemoveAt(0);
            if (I < P.Count && Longe(P[I].X, P[I].Y, x, y) <= Raio) { I++; Nota(I); if (I >= P.Count) { Dedo = false; Msg = "Selo completo!"; Proximo(true); } }
        }
        public override void Solta() { if (Dedo && I > 0 && I < P.Count) Msg = "Soltou! Comece da runa 1"; Dedo = false; I = 0; Risco.Clear(); }
        public override double Q { get { return Feitos / (double)R; } }
        public override string[] Placar { get { return new[] { "Selo " + Math.Min(K + 1, R) + " de " + R, "Feitos " + Feitos }; } }
    }

    /// <summary>Esferas de Mana: tocar nas boas antes que escapem; as sombrias roubam 2.</summary>
    public class JogoEsferas : Joguinho
    {
        public class Esfera { public double X, Y, Fase, V, Hit; public bool Sombria, Foi; public int I; }
        public double V, Cada; double _prox = 0.3; public int Total, Pegas, Boas; int _sombrias; public const double Raio = 23; public readonly List<bool> Saco = new List<bool>(); public readonly List<Esfera> O = new List<Esfera>();
        static double Veloz(double d) { return Math.Max(70, 84 + 112 * d); } static int Quantas(double d) { return (int)Arr(29 + 27 * d); } static int Sombras(double d) { return (int)Arr(Quantas(d) * (0.15 + 0.2 * d)); }
        public override string[][] Desafio(double d) { int n = Sombras(d); return new[] { Par(Quantas(d), "esferas"), Par(Num(Veloz(d) / 70) + "×", "de velocidade"), Par(n, n > 1 ? "são sombrias" : "é sombria") }; }
        public override void Comeca(double d)
        {
            V = Veloz(d); Total = Quantas(d); _sombrias = Sombras(d); for (int k = 0; k < Total; k++) Saco.Add(k < _sombrias); for (int k = Total - 1; k > 0; k--) { int j = Dado(k + 1); var t = Saco[k]; Saco[k] = Saco[j]; Saco[j] = t; } Cada = 18.0 / Total; Msg = "Toque nas esferas de mana!";
        }
        public override void Passo(double dt)
        {
            _prox -= dt; if (Saco.Count == 0 && !O.Exists(o => o.Hit <= 0)) { Fim = true; return; }
            if (_prox <= 0 && Saco.Count > 0) { _prox = Cada * (0.7 + Sorte() * 0.6); bool s = Saco[Saco.Count - 1]; Saco.RemoveAt(Saco.Count - 1); int i = Dado(4); var o = new Esfera { X = 40 + Sorte() * 280, Y = 380, Fase = Sorte() * 6, Sombria = s, I = i }; o.V = V * (0.85 + Sorte() * 0.3); O.Add(o); if (!s) Boas++; }
            foreach (var o in O) { o.Y -= o.V * dt; o.Fase += dt * 2; o.X += Math.Sin(o.Fase) * 30 * dt; if (o.Y < -30) o.Foi = true; }
            O.RemoveAll(o => o.Foi || o.Hit > 0.35); foreach (var o in O) if (o.Hit > 0) o.Hit += dt;
        }
        public override void Baixa(double x, double y)
        {
            Esfera m = null; double md = 1e9; foreach (var o in O) { if (o.Hit > 0) continue; double d = Longe(o.X, o.Y, x, y); if (d < Raio + 14 && d < md) { md = d; m = o; } } if (m == null) return; m.Hit = 0.001;
            if (m.Sombria) { Pegas = Math.Max(0, Pegas - 2); Msg = "Esfera sombria! -2"; Efeito(false); } else { Pegas++; Nota(Pegas % 6 + 1); Msg = Pegas + (Pegas == 1 ? " esfera" : " esferas"); }
        }
        public override double Q { get { return Boas > 0 ? Math.Min(1, Pegas / Math.Max(6, Boas * 0.9)) : 0; } }
        public override string[] Placar { get { int n = Saco.Count; foreach (var o in O) if (o.Hit <= 0 && !o.Foi) n++; return new[] { "Faltam " + n + " esferas", "Pegas " + Pegas }; } }
    }

    /// <summary>Equilíbrio do Cajado: segurar de um lado ou do outro para o cajado ficar na faixa verde.</summary>
    public class JogoEquilibrio : Joguinho
    {
        public const double Dura = 20; public double Resta = Dura, A, Vento, Zona, Centro, Dentro, Lado; double _w, _wt, _alvo, _wk, _zs, _zv, _zd, _zt = 3;
        static double Forca(double d) { return Math.Max(0.2, 0.7 + 1.3 * d); } static double Faixa(double d) { return 15 - 6 * d; } static double Anda2(double d) { return Math.Max(1, 4 + 8 * d); }
        public bool NaFaixa { get { return Math.Abs(A - Centro) < Zona; } }
        public override string[][] Desafio(double d) { return new[] { Par(Arr(Forca(d) * 5), "força do vento"), Par(Arr(2 * Faixa(d)) + "°", "de faixa verde"), Par(Arr(Anda2(d)) + "°", "anda por segundo") }; }
        public override void Comeca(double d) { double g = Math.PI / 180; A = (Sorte() < 0.5 ? -1 : 1) * 0.03; _wk = Forca(d); Zona = Faixa(d) * g; _zs = Anda2(d) * g; _zd = Sorte() < 0.5 ? -1 : 1; Msg = "Siga a faixa: segure à esquerda ou à direita"; }
        public override void Passo(double dt)
        {
            Resta -= dt; _wt -= dt; if (_wt <= 0) { _wt = 0.8 + Sorte() * 1.2; _alvo = (Sorte() * 2 - 1) * _wk; } Vento += (_alvo - Vento) * Math.Min(1, dt * 2);
            double f = 1.6 * Math.Sin(A) + Vento + Lado * 4.2 - 1.6 * _w; _w += f * dt; A += _w * dt; _zt -= dt; if (_zt <= 0) { _zt = 2 + Sorte() * 3; _zd = -_zd; } if (Math.Abs(Centro) > 0.26) _zd = -Math.Sign(Centro); _zv += (_zd * _zs - _zv) * Math.Min(1, dt * 5); Centro += _zv * dt;
            if (NaFaixa) Dentro += dt; if (Math.Abs(A) > 1) { Msg = "O cajado caiu!"; Efeito(false); Fim = true; return; } if (Resta <= 0) Fim = true;
        }
        public override void Baixa(double x, double y) { Lado = x < 180 ? -1 : 1; } public override void Move(double x, double y) { if (Lado != 0) Lado = x < 180 ? -1 : 1; } public override void Solta() { Lado = 0; }
        public override double Q { get { return Math.Min(1, Dentro / Dura); } }
        public override string[] Placar { get { return new[] { "Faltam " + Math.Ceiling(Math.Max(0, Resta)) + " s", "Na faixa " + Arr(Dentro) + " s" }; } }
    }

    /// <summary>Alquimia Rápida: pôr os 4 ingredientes no caldeirão na ordem da receita.</summary>
    public class JogoAlquimia : Joguinho
    {
        public static readonly string[] Ingredientes = { "cogumelo", "pena", "gema", "flor", "osso", "estrela", "folha", "gota", "lua" };
        public int V, K, Feitas, I; public const int R = 6; public double T, Resta, Borbulha, Estragou; public int[] Pote; public readonly int[] Receita = new int[4];
        static int Potes(double d) { return Math.Max(4, (int)Arr(6 + 3 * d)); } static double Tempo(double d) { return 5.5 - 2.4 * d; }
        public override string[][] Desafio(double d) { return new[] { Par(Potes(d), "ingredientes"), Par(R, "receitas"), Par(Num(Tempo(d)) + " s", "por receita") }; }
        public override void Comeca(double d) { V = Potes(d); T = Tempo(d); Pote = new int[V]; for (int k = 0; k < V; k++) Pote[k] = k; for (int k = V - 1; k > 0; k--) { int j = Dado(k + 1), t = Pote[k]; Pote[k] = Pote[j]; Pote[j] = t; } Nova(); Msg = "Siga a receita!"; }
        void Nova() { for (int k = 0; k < 4; k++) Receita[k] = Dado(V); I = 0; Resta = T; }
        void Proxima(bool ok) { if (ok) { Feitas++; Msg = "Poção " + Feitas + " pronta!"; } else Estragou = 0.5; Efeito(ok); K++; if (K >= R) { Fim = true; return; } Nova(); }
        /// <summary>Centro e meia altura de cada pote; a última fileira fica no meio.</summary>
        public static void Lugar(int k, int v, out double x, out double y, out double meia) { int r = k / 3, n = Math.Min(3, v - r * 3); x = 180 + (k % 3 - (n - 1) / 2.0) * 110; if (v > 6) { y = 219 + r * 46; meia = 20; } else { y = 236 + r * 65; meia = 29; } }
        public override void Passo(double dt) { if (Borbulha > 0) Borbulha -= dt; if (Estragou > 0) Estragou -= dt; Resta -= dt; if (Resta <= 0) { Msg = "O tempo da receita acabou!"; Proxima(false); } }
        public override void Baixa(double x, double y)
        {
            for (int k = 0; k < V; k++)
            {
                Lugar(k, V, out double px, out double py, out double h); if (Math.Abs(x - px) >= 50 || Math.Abs(y - py) > h + 3) continue;
                if (Pote[k] == Receita[I]) { I++; Borbulha = 0.3; Nota(I + 1); if (I >= 4) Proxima(true); } else { Msg = "Ingrediente errado! A poção estragou"; Proxima(false); } return;
            }
        }
        public override double Q { get { return Feitas / (double)R; } }
        public override string[] Placar { get { return new[] { "Receita " + Math.Min(K + 1, R) + " de " + R, "Poções " + Feitas }; } }
    }

    /// <summary>Duelo de Espelho: tocar no escudo da mesma cor antes que a magia chegue.</summary>
    public class JogoEspelho : Joguinho
    {
        public class Magia { public int E; public double K, X, Sai; }
        public static readonly string[] Nomes = { "Fogo", "Gelo", "Raio", "Sombra", "Folha", "Flor" }; public const int Total = 14; public int Cores, Soltas, Bloqueios, Aperta = -1; public double Voo, Vao, Clarao, Lancou, ApertaT; double _prox = 0.6; public readonly List<Magia> B = new List<Magia>();
        static int Quantas(double d) { return Math.Max(3, Math.Min(6, (int)Arr(3.4 + 2.6 * d))); } static double Chega(double d) { return 2 - 0.95 * d; } static double Entre(double d) { return 1.2 - 0.6 * d; }
        public override string[][] Desafio(double d) { return new[] { Par(Quantas(d), "cores"), Par(Num(Chega(d)) + " s", "para bloquear"), Par(Num(Entre(d)) + " s", "entre as magias") }; }
        public override void Comeca(double d) { Cores = Quantas(d); Voo = Chega(d); Vao = Entre(d); Msg = "Bloqueie com a cor certa!"; }
        public override void Passo(double dt)
        {
            _prox -= dt; if (_prox <= 0 && Soltas < Total) { Soltas++; _prox = Vao * (0.8 + Sorte() * 0.4); int e = Dado(Cores); B.Add(new Magia { E = e, X = 90 + Sorte() * 180 }); Lancou = 0.3; } if (Lancou > 0) Lancou -= dt; if (Clarao > 0) Clarao -= dt; if (ApertaT > 0) ApertaT -= dt;
            foreach (var b in B) { if (b.Sai > 0) { b.Sai += dt; continue; } b.K += dt / Voo; if (b.K >= 1) { b.Sai = 0.001; Clarao = 0.4; Msg = "Ai! Uma magia passou"; Efeito(false); } }
            B.RemoveAll(b => b.Sai > 0.4); if (Soltas >= Total && !B.Exists(b => b.Sai <= 0)) Fim = true;
        }
        public override void Baixa(double x, double y)
        {
            if (y < 290) return; int e = Math.Max(0, Math.Min(Cores - 1, (int)Math.Floor(x / (360.0 / Cores)))); Aperta = e; ApertaT = 0.15; Magia m = null; foreach (var b in B) if (b.Sai <= 0 && (m == null || b.K > m.K)) m = b; if (m == null) return;
            if (m.E == e) { m.Sai = 0.001; Bloqueios++; Nota(e + 2); Msg = "Bloqueou " + Nomes[e] + "!"; } else { Msg = "Esse era " + Nomes[m.E] + "!"; m.K = Math.Min(0.99, m.K + 0.25); Efeito(false); }
        }
        public override double Q { get { return Bloqueios / (double)Total; } }
        public override string[] Placar { get { return new[] { "Magia " + Math.Min(Soltas, Total) + " de " + Total, "Bloqueios " + Bloqueios }; } }
    }

    /// <summary>Runas de Memória: repetir a sequência que o cristal mostra. A cada acerto ela cresce uma runa.</summary>
    public class JogoMemoria : Joguinho
    {
        public int Tipos, Precisa, Certas, I, Chances, Acesa = -1, Errada = -1; public double Veloz, Prazo, Tremor; public bool Vez; public readonly List<int> Seq = new List<int>(); double _t; Action _depois; int _mostra = -1; bool _ligada;
        /// <summary>O prêmio de quem já acertou estas sequências, para o placar.</summary>
        public Func<int, int, string> Premio = (c, p) => "";
        /// <summary>0: aviso comum, 1: sua vez, 2: acerto, 3: erro.</summary>
        public int Tom;
        static int Runas(double d) { return Math.Max(4, Math.Min(8, (int)Arr(5 + 3 * d))); } static double Pressa(double d) { return Math.Max(1, 1.15 + 0.75 * d); } public static int Sequencias(double d) { return (int)Arr(6 + 4 * d); }
        public override string[][] Desafio(double d) { return new[] { Par(Runas(d), "runas diferentes"), Par(Num(Pressa(d)) + "×", "de velocidade"), Par(Sequencias(d), "sequências") }; }
        public override void Comeca(double d) { Prepara = 0; Tipos = Runas(d); Veloz = Pressa(d); Precisa = Sequencias(d); Prazo = 5.5 - 2 * d; for (int k = 0; k < 3; k++) Seq.Add(Dado(Tipos)); Mostra(0.9); }
        void Diz(string s, int tom) { Msg = s; Tom = tom; }
        void Depois(double seg, Action a) { _t = seg; _depois = a; }
        void Mostra(double espera) { Vez = false; I = 0; Acesa = -1; _mostra = 0; _ligada = false; Diz("Observe o cristal", 0); Depois(espera, Pisca); }
        void Pisca()
        {
            if (_ligada) { _ligada = false; Acesa = -1; _mostra++; Depois(0.2 / Veloz, Pisca); return; }
            if (_mostra >= Seq.Count) { Vez = true; Diz("Sua vez!", 1); Depois(Prazo, () => Erra(-1)); return; }
            _ligada = true; Acesa = Seq[_mostra]; Nota(Acesa + 1); Depois(0.56 / Veloz, Pisca);
        }
        /// <summary>Toque na runa r.</summary>
        public void Toca(int r)
        {
            if (!Vez) return; if (Seq[I] != r) { Erra(r); return; } Acesa = r; _apaga = 0.22; Nota(r + 1); I++; if (I < Seq.Count) { Depois(Prazo, () => Erra(-1)); return; }
            Certas++; Vez = false; Efeito(true); if (Certas >= Precisa) { Diz("Treino completo! Prêmio máximo", 2); Depois(1.5, () => Fim = true); return; }
            Diz("Isso! " + Premio(Certas, Precisa) + " garantido", 2); Seq.Add(Dado(Tipos)); Depois(1.1, () => Mostra(0.5));
        }
        double _apaga;
        void Erra(int r)
        {
            Vez = false; Errada = r; Tremor = 0.35; Efeito(false); if (Chances > 0) { Chances--; Diz(r < 0 ? "Tempo! O cristal mostra de novo" : "Quase! O cristal mostra de novo", 3); Depois(1.2, () => Mostra(0.4)); return; }
            Diz(r < 0 ? "O tempo acabou!" : "Ops, runa errada!", 3); Depois(1.3, () => Fim = true);
        }
        public override void Passo(double dt)
        {
            if (_apaga > 0) { _apaga -= dt; if (_apaga <= 0 && !_ligada) Acesa = -1; } if (Tremor > 0) { Tremor -= dt; if (Tremor <= 0) Errada = -1; }
            _t -= dt; if (_t <= 0 && _depois != null) { var a = _depois; _depois = null; a(); }
        }
        public override void Baixa(double x, double y) { int m = -1; double md = 46; for (int k = 0; k < Tipos; k++) { Lugar(k, Tipos, out double a, out double b); double d = Longe(a, b, x, y); if (d < md) { md = d; m = k; } } if (m >= 0) Toca(m); }
        /// <summary>As runas ficam em volta do cristal, com a mesma distância entre elas.</summary>
        public static void Lugar(int k, int n, out double x, out double y) { double a = k / (double)n * Math.PI * 2; x = 180 + Math.Sin(a) * 122; y = 180 - Math.Cos(a) * 122; }
        public override double Q { get { return Certas / (double)Precisa; } }
        public override string[] Placar { get { return new[] { "Sequência " + Math.Min(Precisa, Certas + 1) + " de " + Precisa, Certas > 0 ? "Prêmio " + Premio(Certas, Precisa) : "Prêmio: nenhum ainda" }; } }
    }
}
