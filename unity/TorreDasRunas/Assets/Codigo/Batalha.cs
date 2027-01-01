using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    public class Inimigo
    {
        public DadoInimigo F; public double Vida, Max, Dist, Ang, Passo, Bateu, Espera, Frio, Atira, CuraEm = 2, Tonto, GolpeEm = 4; public float Nasceu; public int Chamou, Golpes; public double Parede; public bool Pequeno; public object Corpo;
        public bool Vivo { get { return Vida > 0; } }
        /// <summary>Onde está, nos eixos do jogo original (x para o lado, z para a frente do portão).</summary>
        public double Raio { get { return Parede + Dist * (Batalha.Mata + 1 - Parede); } }
        public double X { get { return Math.Sin(Ang) * Raio; } }
        public double Z { get { return Math.Cos(Ang) * Raio; } }
    }
    public class Tiro { public DadoInimigo F; public double X0, Y0, Z0, X1, Y1, Z1, T, Dano; public object Corpo; public double K { get { return Math.Min(1, T / F.dura); } } }

    /// <summary>O que a tela mostra de cada acontecimento da batalha. A batalha funciona igual sem nada disso.</summary>
    public class Palco
    {
        public virtual void Nasce(Inimigo e) { } public virtual void Morre(Inimigo e, double fragmentos) { } public virtual void Some(Inimigo e) { }
        public virtual void Atira(Tiro s) { } public virtual void TiroBate(Tiro s) { } public virtual void TiroSome(Tiro s) { } public virtual void Bate(Inimigo e, double dano) { }
        public virtual void Invoca(Inimigo e) { } public virtual void CuraVizinhos(Inimigo e) { } public virtual void Divide(Inimigo e) { }
        public virtual void Lanca(int feitico, double x, double y, double z, bool cristal) { } public virtual void FeiticoBate(int feitico, double x, double z, List<Inimigo> quem) { } public virtual void Sinfonia(string[] trio) { }
        public virtual void GolpeComeca(Inimigo e, DadoGolpe g) { } public virtual void GolpeAcerta(double dano) { } public virtual void GolpeAcaba(Inimigo e, bool defendeu, bool curou) { } public virtual void GolpeSome() { } public virtual void Reliquia(Inimigo e, int qual, DadoRaridade rar) { } public virtual void Bestiario(Inimigo e, bool nova, int estrelas) { }
        public virtual void Comeca(bool lua) { } public virtual void Vence(int horda, double bonus, int proxima, bool lua) { } public virtual void Perde(double mana) { } public virtual void Folego() { }
    }

    /// <summary>As hordas, com as mesmas contas do jogo original. Não usa nada do Unity, para poder ser comparada com ele.</summary>
    public class Batalha
    {
        public const double Mata = 82; /// <summary>Raio do escudo: 6 metros para fora da muralha.</summary>
        public double SR { get { return _e.RaioDoEscudo; } } const double Frio = 0.35, Carga = 0.35, Facil = 12; const int Pulos = 4, PorQuadro = 6;
        const double Golpe1 = 4, GolpeCada = 6.5, TontoPor = 3; const int GolpeMax = 3;
        readonly Economia _e; public Palco P = new Palco(); public Func<double> Sorte;
        public bool Ativa { get; private set; } public bool Lua { get; private set; } public bool Perdeu; public double Escudo; public int Total { get; private set; }
        public readonly List<Inimigo> Inimigos = new List<Inimigo>(); readonly Queue<DadoInimigo> _fila = new Queue<DadoInimigo>(); public readonly List<Tiro> Tiros = new List<Tiro>();
        /// <summary>A horda sai da fumaça em duas levas: metade 1 segundo depois que ela aparece, o resto 2 segundos depois. Desligado, todos nascem juntos, como no jogo do navegador.</summary>
        public bool EmLevas; int _vem, _saiu; double _leva; double _dura, _a0, _soma, _somaT, _segura, _t; public int Faltam { get { return Inimigos.Count + _fila.Count; } }

        public Batalha(Economia e) { _e = e; var r = new Random(); Sorte = r.NextDouble; Escudo = e.EscudoMax; Pronto = new double[e.D.feiticos.Length]; Desde = new double[Pronto.Length]; }

        // ---------- números da horda ----------
        public static double VidaBase(int nivel) { return 15 * Math.Pow(1.28, nivel - 1); }
        public static int Quantos(int n) { return Math.Min(6 + (int)Math.Floor(n * 0.8), 30); }
        public int QuantosVem(int n) { return Quantos(n) + 2 * _e.Pacto("multidao"); }
        public static double FragmentosPorAbate(int nivel) { return Math.Ceiling(1 + nivel * 0.5); }
        public int NivelDe(int horda) { return horda + 2 * Math.Min(_e.Circulo, 6); } // o Círculo só pesa nas hordas até o 6
        public int Nivel { get { return NivelDe(_e.E.horda); } }
        public double DanoDo(DadoInimigo f) { return 2 * Math.Pow(1.22, Nivel - 1) * f.bate * _e.PactoDano; }
        static List<int> Tipos(int n)
        {
            var p = n < 3 ? new List<int> { 0 } : n < 6 ? new List<int> { 0, 1 } : n < 9 ? new List<int> { 0, 1, 2 } : n < 14 ? new List<int> { 0, 1, 2, 4, 4 } : n < 19 ? new List<int> { 0, 1, 2, 4, 4, 5 } : n < 30 ? new List<int> { 0, 1, 2, 4, 4, 5, 6 } : new List<int> { 0, 1, 2, 4, 4, 5, 6, 8 };
            if (n >= 7) p.Add(9); if (n >= 12) p.Add(10); if (n >= 24) p.Add(11); return p;
        }
        public DadoInimigo ChefeDa(int n) { return _e.D.inimigos[n % 25 == 0 ? 7 : 3]; }
        // segundos de tiros que a horda inteira aguenta: as fracas demais são puladas depois de uma vitória
        double Peso(int n)
        {
            var tipos = Tipos(n); int q = QuantosVem(n); double hp = VidaBase(NivelDe(n)) * _e.PactoVida, t = 0; Func<DadoInimigo, double> vida = f => f.vida * (f.chefe ? _e.PactoChefe : 1) * (f.divide ? 1.6 : 1) * (f.chama ? 1.5 : 1) / (f.casca < 1 ? 1 - f.casca : 1);
            for (int i = 0; i < q; i++) t += vida(_e.D.inimigos[tipos[(i * 7 + n) % tipos.Count]]); if (n % 5 == 0) t += vida(ChefeDa(n)); return t * hp / _e.DanoDoRaio;
        }
        public int Proxima(int n) { int p = n + 1, rec = Math.Max(_e.E.recorde, n), teto = (rec / 5 + 1) * 5; if (_e.E.desafio.agora != "") teto = Math.Min(teto, _e.AlvoDe(_e.DesafioDe(_e.E.desafio.agora)) / 2); while (p < teto && Peso(p) <= Facil) p++; return p; }

        // ---------- começo e fim ----------
        public bool Comeca()
        {
            if (Ativa || !_e.HordasAbertas) return false; int n = _e.E.horda, q = QuantosVem(n); _dura = 0; var tipos = Tipos(n); _fila.Clear(); Inimigos.Clear(); Tiros.Clear();
            for (int i = 0; i < q; i++) _fila.Enqueue(_e.D.inimigos[tipos[(int)Math.Floor(Sorte() * tipos.Count)]]); if (n % 5 == 0) _fila.Enqueue(ChefeDa(n));
            Ativa = true; Total = _vem = _fila.Count; _saiu = 0; _leva = 0; _a0 = Sorte() * 6.28; _soma = _somaT = 0; _segura = Carga; _folego = false; RaioPara(); GolpeLimpa(); Escudo = _e.EscudoMax;
            // Lua de Sangue: inimigos com 30% mais vida e o dobro de Fragmentos
            Lua = false; if (_e.E.recorde >= 4) { if (Sorte() < 0.15 || _e.E.luaEspera >= 8) { Lua = true; _e.E.luaEspera = 0; _e.E.luas++; } else _e.E.luaEspera++; }
            P.Comeca(Lua); return true;
        }
        void Limpa() { foreach (var e in Inimigos) P.Some(e); Inimigos.Clear(); foreach (var s in Tiros) P.TiroSome(s); Tiros.Clear(); _fila.Clear(); RaioPara(); GolpeLimpa(); Mirando = -1; Ativa = false; }
        public void Cancela() { if (Ativa) Limpa(); Lua = false; Escudo = _e.EscudoMax; _orbes.Clear(); Array.Clear(Pronto, 0, Pronto.Length); _trio.Clear(); }
        void Acaba(bool perdeu)
        {
            var s = _e.E; bool lua = Lua; if (lua && !perdeu) s.luasVencidas++; Lua = false; int n = s.horda; Limpa(); Perdeu = perdeu;
            if (!perdeu) { double bonus = Math.Ceiling(FragmentosPorAbate(Nivel) * 3 * _e.Saque * _e.PactoSaque); s.fragmentos += bonus; int p = Proxima(n); s.recorde = Math.Max(s.recorde, n); s.horda = p; _e.VenceuHorda(n); s.serie++; { int l = _e.Nivel("reservatorio"); if (l > 0) _e.Ganhar(_e.ManaPorSegundo * _dura * 0.2 * l); } P.Vence(n, bonus, p, lua); }
            else { double leva = s.mana * 0.1; s.mana -= leva; s.horda = Math.Max(1, n - 1); s.serie = _e.Tem("baluarte") ? s.serie / 2 : 0; P.Perde(leva); }
        }
        /// <summary>Ao amanhecer: 30 segundos de produção mais os bônus da noite contados sobre o dia que passou, se a noite não foi perdida. O escudo volta inteiro.</summary>
        public double Amanhece(double dia) { double m = _e.MultNoite, v = Perdeu ? 0 : _e.ManaPorSegundo / m * (30 + (m - 1) * Math.Min(_e.Dia, dia)); Perdeu = false; if (v > 0) _e.Ganhar(v); Escudo = _e.EscudoMax; return v; }

        // ---------- hordas com o jogo fechado: a torre luta sozinha, uma horda por noite, até a primeira que não vence ----------
        public class Vigia { public int Vencidas, Ultima; public double Fragmentos; public string Parou = ""; }
        /// <summary>Segundos que a torre leva para vencer a horda n sozinha, ou 0 se perde.</summary>
        public double Simula(int n)
        {
            int nivel = NivelDe(n), q = QuantosVem(n); var tipos = Tipos(n); var L = new List<DadoInimigo>(); for (int i = 0; i < q; i++) L.Add(_e.D.inimigos[tipos[(i * 7 + n) % tipos.Count]]); if (n % 5 == 0) L.Add(ChefeDa(n));
            double hp0 = VidaBase(nivel) * _e.PactoVida, atk = 2 * Math.Pow(1.22, nivel - 1) * _e.PactoDano, dps = _e.DanoDoRaio, lento = _e.Lentidao, tot = 0; Func<DadoInimigo, double> vida = f => hp0 * f.vida * (f.chefe ? _e.PactoChefe : 1) * (f.divide ? 1.6 : 1) * (f.chama ? 1.5 : 1), casca = f => f.casca < 1 ? 1 - f.casca : 1;
            foreach (var f in L) tot += vida(f) / casca(f); if (tot <= dps * 12) return 12 + L.Count * 0.25; if (tot > dps * 900) return 0; double w0 = _e.EscudoMax, w = w0, g = _e.Regenera * w0, t = 0, dt = 0.25, anda = _e.InimigoAnda; bool folego = _e.Venceu("vidro"); int m = L.Count; var hp = new double[m]; var d = new double[m]; var k = new double[m]; for (int i = 0; i < m; i++) { hp[i] = vida(L[i]); d[i] = 1; }
            while (t < 900)
            {
                t += dt; int a = -1; for (int i = 0; i < m; i++) if (hp[i] > 0 && (a < 0 || d[i] < d[a])) a = i; if (a >= 0) hp[a] -= dps * dt * casca(L[a]); int vivos = 0;
                for (int i = 0; i < m; i++) { if (hp[i] <= 0) continue; vivos++; var f = L[i]; double para = f.para; if (d[i] > para) d[i] = Math.Max(para, d[i] - dt / 30 * f.veloz * lento * anda); else { k[i] -= dt; if (k[i] <= 0) { k[i] = f.tiro != "" ? f.cada : 1; w -= atk * f.bate; } } }
                w = Math.Min(w0, w + g * dt); if (w <= 0) { if (!folego) return 0; folego = false; w = w0 * 0.35; for (int i = 0; i < m; i++) d[i] = Math.Min(1, d[i] + (L[i].chefe ? 0.08 : 0.2)); } if (vivos == 0) return t;
            }
            return 0;
        }
        public Vigia Fora(double segundos)
        {
            var o = new Vigia(); if (!_e.HordasAbertas || !(segundos > 60) || _e.Tregua) return o; double resta = Math.Min(segundos, _e.HorasDeVigilia * 3600); var s = _e.E;
            for (int v = 0; v < 5000; v++)
            {
                int n = s.horda; double pede = _e.Dia + 25 * 0.3; if (resta < pede) { o.Parou = "tempo"; break; } double t = Simula(n); if (t <= 0) { o.Parou = "forte"; break; } resta -= pede + t + 8;
                double por = FragmentosPorAbate(NivelDe(n)), l = _e.Saque * _e.PactoSaque; int q = QuantosVem(n) + (n % 5 == 0 ? 1 : 0); double fr = Math.Ceiling(por * l) * q + (n % 5 == 0 ? Math.Ceiling(por * 7 * l) : 0) + Math.Ceiling(por * 3 * l);
                int p = Proxima(n); s.fragmentos += fr; o.Fragmentos += fr; s.abates += q; s.recorde = Math.Max(s.recorde, n); s.horda = p; _e.VenceuHorda(n); s.serie++; o.Vencidas++; o.Ultima = n;
            }
            return o;
        }

        void Nasce(DadoInimigo f, double ang, double dist)
        {
            double hp = VidaBase(Nivel) * f.vida * _e.PactoVida * (f.chefe ? _e.PactoChefe : 1) * (Lua ? 1.3 : 1); var e = new Inimigo { F = f, Parede = SR + 0.7, Vida = hp, Max = hp, Dist = dist, Ang = ang, Passo = Sorte() * 6 }; Inimigos.Add(e); P.Nasce(e);
        }

        // ---------- um passo ----------
        public void Passo(double dt)
        {
            _t += dt; for (int i = 0; i < Pronto.Length; i++) { Pronto[i] = Math.Max(0, Pronto[i] - dt); Desde[i] += dt; } Orbes(dt); if (!Ativa) return; _dura += dt; { double g = _e.Regenera; if (g > 0 && Escudo > 0) Escudo = Math.Min(_e.EscudoMax, Escudo + _e.EscudoMax * g * dt); }
            _leva += dt; int meia = (_vem + 1) / 2, podem = !EmLevas || _leva >= 3 ? _vem : _leva >= 1 ? meia : 0;
            for (int k = 0; k < PorQuadro && _fila.Count > 0 && _saiu < podem; k++)
            {
                // em levas, cada metade já cerca a torre inteira: a segunda entra nos vãos da primeira
                int i = _saiu++, v = !EmLevas ? i : i < meia ? i * 2 : (i - meia) * 2 + 1; double passo = Math.PI * 2 / _vem; var f = _fila.Dequeue(); double a = _a0 + (v + (Sorte() - 0.5) * 0.7) * passo; Nasce(f, a, 1 + Sorte() * 0.08);
            }
            double lento = _e.Lentidao, veloz = _e.InimigoAnda; _somaT -= dt;
            for (int i = 0; i < Inimigos.Count; i++)
            {
                var e = Inimigos[i]; var f = e.F; if (e.Frio > 0) e.Frio -= dt; bool longe = f.tiro != ""; bool anda = e.Dist > f.para && !(f.chefe && (e.Tonto > 0 || Golpeia(e)));
                if (anda) e.Dist = Math.Max(f.para, e.Dist - dt * (1.0 / 30) * f.veloz * veloz * (e.Frio > 0 ? Frio : lento));
                if (longe && !anda && e.Vivo) { e.Espera -= dt * (e.Frio > 0 ? 0.5 : 1); if (e.Espera <= 0) { e.Espera = f.cada * (0.85 + Sorte() * 0.3); Atira(e); } }
                if (e.Atira > 0) e.Atira = Math.Max(0, e.Atira - dt); e.Passo += dt * 8; e.Bateu = Math.Max(0, e.Bateu - dt); e.Nasceu += (float)dt;
                if (f.chama && e.Vivo && e.Chamou < 2 && e.Vida / e.Max < (e.Chamou > 0 ? 0.33 : 0.66)) Chama(e);
                if (f.cura && e.Vivo) { e.CuraEm -= dt; if (e.CuraEm <= 0) { e.CuraEm = 3; Cura(e); } }
                if (e.Dist <= 0 && !(e.Tonto > 0)) { e.Espera -= dt; if (e.Espera <= 0) { e.Espera = 1; double d = DanoDo(f); Escudo -= d; _soma += d; if (_somaT <= 0) { P.Bate(e, _soma); _soma = 0; _somaT = 0.2; } } }
            }
            if (Caiu()) return;
            Inimigos.RemoveAll(e => !e.Vivo); Raio(dt); VoamTiros(dt); Golpes(dt);
            if (Caiu()) return;
            Inimigos.RemoveAll(e => !e.Vivo); if (_fila.Count == 0 && Inimigos.Count == 0 && Tiros.Count == 0) Acaba(false);
        }
        // Segundo Fôlego: uma vez por horda, o escudo que caiu volta com 35% e empurra todo mundo
        bool _folego; bool Caiu() { if (Escudo > 0) return false; if (!_e.Venceu("vidro") || _folego) { Escudo = 0; Acaba(true); return true; } _folego = true; Escudo = _e.EscudoMax * 0.35; foreach (var e in Inimigos) e.Dist = Math.Min(1, e.Dist + (e.F.chefe ? 0.08 : 0.2)); P.Folego(); return false; }
        double _voz;
        /// <summary>Voz do Cajado: um feitiço pronto a cada 0,8 s. A Bola de Fogo cai onde há mais inimigos juntos; a cura espera o escudo baixar de 65%.</summary>
        public void VozDoCajado(double dt)
        {
            if (!Ativa || !_e.PremioLigado("silencio") || (_voz += dt) < 0.8) return; _voz = 0; var vivos = Inimigos.FindAll(e => e.Vivo); if (vivos.Count == 0 || Mirando >= 0) return;
            for (int i = 0; i < Pronto.Length; i++)
            {
                if (!PodeLancar(i)) continue; var f = _e.D.feiticos[i]; if (f.id == "cura") { if (Escudo < _e.EscudoMax * 0.65) { Lanca(i, 0, 0); return; } continue; } if (f.id == "vento" && !vivos.Exists(e => e.Dist < 0.35)) continue; if (!f.mira) { Lanca(i, 0, 0); return; }
                Inimigo m = null; int q = -1; foreach (var a in vivos) { int n = 0; foreach (var o in vivos) if (Longe(o, a.X, a.Z) < 6) n++; if (n > q) { q = n; m = a; } } Lanca(i, m.X, m.Z); return;
            }
        }
        void Chama(Inimigo x) { x.Chamou++; for (int i = 0; i < 4; i++) { Nasce(_e.D.inimigos[2], x.Ang + (i - 1.5) * 0.06, Math.Min(1, x.Dist + 0.04)); Total++; } P.Invoca(x); }
        static double Longe(Inimigo a, double x, double z) { double dx = a.X - x, dz = a.Z - z; return Math.Sqrt(dx * dx + dz * dz); }
        void Cura(Inimigo x) { int n = 0; foreach (var o in Inimigos) if (o.Vivo && o.Vida < o.Max && Longe(o, x.X, x.Z) < 7) { o.Vida = Math.Min(o.Max, o.Vida + o.Max * 0.08); n++; } if (n > 0) P.CuraVizinhos(x); }
        void Atira(Inimigo e)
        {
            var f = e.F; double a = e.Ang + (Sorte() - 0.5) * 0.05; var s = new Tiro { F = f, X0 = e.X, Y0 = f.mao, Z0 = e.Z, X1 = Math.Sin(a) * SR, Y1 = 1 + Sorte() * 2, Z1 = Math.Cos(a) * SR, Dano = DanoDo(f) }; Tiros.Add(s); e.Atira = 0.5; P.Atira(s);
        }
        void VoamTiros(double dt) { for (int i = 0; i < Tiros.Count; i++) { var s = Tiros[i]; s.T += dt; if (s.K >= 1) { Escudo -= s.Dano; P.TiroBate(s); Tiros.RemoveAt(i--); } } }

        // ---------- dano ----------
        void Fere(Inimigo e, double d) { if (!e.Vivo) return; if (e.F.chefe) { if (_e.Tem("selo")) d *= 2; d *= (1 + _e.Reliquia("boss")) * (1 + 0.5 * _e.Nivel("golpe")) * _e.FxM("boss"); if (e.Tonto > 0) d *= 1.5; } e.Vida -= d; e.Bateu = 0.12; if (!e.Vivo) Morre(e); }
        void Morre(Inimigo e)
        {
            var s = _e.E; double fr = Math.Ceiling(FragmentosPorAbate(Nivel) * (e.F.chefe ? 8 : 1) * _e.Saque * _e.PactoSaque * (Lua ? 2 : 1)); s.fragmentos += fr; s.abates++; _e.Fez("kill", 1); int nota = _e.Anota(e.F); if (nota > 0) P.Bestiario(e, nota == 1, _e.Estrelas(Array.IndexOf(_e.D.inimigos, e.F))); Vigilia(e); if (e.F.id == "troll") s.trolls++; if (e.F.id == "lich") s.liches++;
            if (e.F.divide && !e.Pequeno) { s.gosmas++; for (int i = 0; i < 2; i++) { Nasce(e.F, e.Ang + (i > 0 ? 0.05 : -0.05), Math.Min(1, e.Dist + 0.02)); var g = Inimigos[Inimigos.Count - 1]; g.Pequeno = true; g.Vida = g.Max = e.Max * 0.35; Total++; } P.Divide(e); if (_e.Tem("geleia")) _e.Ganhar(_e.ManaPorSegundo * 30); }
            double suga = Math.Min(_e.Reliquia("leech"), 0.05); if (suga > 0) Escudo = Math.Min(_e.EscudoMax, Escudo + _e.EscudoMax * suga);
            double seg = (_e.Tem("tre3") ? 20 : 0) * (e.F.chefe ? 10 : 1) + 5 * _e.Vale("d_alma"); if (seg > 0) _e.Ganhar(_e.ManaPorSegundo * seg);
            if (e.F.chefe || Sorte() < _e.ChanceDeReliquia) { int q = _e.AchaReliquia(e.F.chefe, Sorte, out var rar); s.reliquiaNova = true; P.Reliquia(e, q, rar); }
            P.Morre(e, fr);
        }
        // Vigília do Cajado: cada abate adianta a recarga dos feitiços (nunca abaixo de 4 s por feitiço)
        void Vigilia(Inimigo e)
        {
            int l = _e.Nivel("vigilia"); if (l < 1) return; if (_e.Tem("guardiao")) Escudo = Math.Min(_e.EscudoMax, Escudo + _e.EscudoMax * (e.F.chefe ? 0.05 : 0.01));
            double corta = 0.1 * l * (e.F.chefe ? 5 : 1) * (1 + Math.Min(_e.Reliquia("vigil"), 1)) * (_e.Tem("vigia") ? 2 : 1); for (int i = 0; i < Pronto.Length; i++) if (Pronto[i] > 0) Pronto[i] = Math.Max(Math.Max(0, 4 - Desde[i]), Pronto[i] - corta);
        }
        /// <summary>O jogador tocou num inimigo. Devolve o dano.</summary>
        public double Toca(Inimigo e) { double d = e.Pequeno && _e.Tem("dissolver") ? e.Vida + 1 : _e.DanoDoToque * (e.F.casca < 1 && _e.Tem("martelo") ? 3 : 1); Fere(e, d); return d; }

        /// <summary>O inimigo mais perto do escudo.</summary>
        public Inimigo MaisPerto { get { Inimigo m = null; foreach (var e in Inimigos) if (e.Vivo && (m == null || e.Dist < m.Dist)) m = e; return m; } }
        /// <summary>O fogo-raposa chegou no inimigo.</summary>
        /// <summary>Dano que vem de fora da torre: flechas dos arqueiros e cavaleiros do Reino Rubro.</summary>
        public void Ajuda(Inimigo e, double d) { if (Ativa && e.Vivo && Inimigos.Contains(e)) Fere(e, d); }
        public void FogoRaposa(Inimigo e) { if (Ativa && e.Vivo && Inimigos.Contains(e)) Fere(e, _e.DanoDoFogo); }

        // ---------- raio do cristal: um só, contínuo, que salta de um inimigo para outro ----------
        public Inimigo Alvo { get; private set; } double _via, _dano, _ang, _pisca;
        void RaioPara() { Alvo = null; _dano = 0; }
        static double Dif(double a, double b) { return Math.Atan2(Math.Sin(a - b), Math.Cos(a - b)); }
        Inimigo Escolhe() { Inimigo m = null; double mv = 1e9; foreach (var e in Inimigos) { if (!e.Vivo) continue; double v = e.Dist + 0.12 * Math.Abs(Dif(e.Ang, _ang)) / Math.PI - (e == Alvo ? 0.1 : 0); if (v < mv) { mv = v; m = e; } } return m; }
        void Raio(double dt)
        {
            double fr = _e.PulosPorSegundo, dps = _e.DanoDoRaio, salto = 1 / (Pulos * fr); _pisca -= dt; _segura = Math.Max(0, _segura - dt); if (Inimigos.Count == 0 || _segura > 0 || !(dps > 0)) { RaioPara(); return; }
            double resta = dt;
            for (int n = 0; n < 40 && resta > 1e-6; n++)
            {
                var e = Escolhe(); if (e == null) { Alvo = null; break; } if (e != Alvo) { Alvo = e; _via = 0; }
                if (_via < 1) { double q = Math.Min(resta, (1 - _via) * salto); _via += q / salto; _dano = Math.Min(dps / fr, _dano + dps * q); resta -= q; if (_via < 0.999) break; _via = 1; _ang = e.Ang; }
                double casca = e.F.casca, falta = e.Vida / casca * 1.001, p = Math.Min(resta, Math.Max(0, (falta - _dano) / dps)); _dano += dps * p; resta -= p;
                double d = Math.Min(_dano, falta); _dano -= d; if (d > 0) { double antes = e.Bateu; Fere(e, d * casca); if (e.Vivo) { if (_pisca > 0) e.Bateu = antes; else _pisca = 0.3; } }
            }
        }

        // ---------- feitiços ----------
        public readonly double[] Pronto, Desde; public int Mirando = -1; class Orbe { public int I; public double T, X, Z; } readonly List<Orbe> _orbes = new List<Orbe>(); readonly List<KeyValuePair<string, double>> _trio = new List<KeyValuePair<string, double>>();
        public bool PodeLancar(int i) { return Ativa && !_e.NoDesafio("silencio") && _e.E.feiticos[i] > 0 && Pronto[i] <= 0; }
        /// <summary>Toque no botão: os de mira esperam o toque no chão, os outros saem na hora.</summary>
        public void Usa(int i) { if (!PodeLancar(i)) return; if (_e.D.feiticos[i].mira) { Mirando = Mirando == i ? -1 : i; return; } Lanca(i, 0, 0); }
        public void Lanca(int i, double x, double z)
        {
            if (!PodeLancar(i)) return; Mirando = -1; var f = _e.D.feiticos[i]; Sinfonia(f.id); Pronto[i] = _e.Recarga(i, _e.E.feiticos[i]); Desde[i] = 0; double y = 0.8; bool cristal = false;
            Inimigo m = null; if (f.id == "raio") m = MaisForte(null); else if (f.id == "cadeia") foreach (var e in Inimigos) if (e.Vivo && (m == null || !(m.Raio < e.Raio))) m = e;
            if (m != null) { x = m.X; z = m.Z; } else if (f.id != "fogo") cristal = true;
            _orbes.Add(new Orbe { I = i, X = x, Z = z }); P.Lanca(i, x, y, z, cristal);
        }
        Inimigo MaisForte(Inimigo menos) { Inimigo m = null; foreach (var e in Inimigos) if (e.Vivo && e != menos && (m == null || !(m.Vida > e.Vida))) m = e; return m; }
        void Orbes(double dt) { for (int i = 0; i < _orbes.Count; i++) { var o = _orbes[i]; o.T += dt; if (o.T / 0.38 >= 1) { _orbes.RemoveAt(i--); Chega(o); } } }
        void Chega(Orbe o)
        {
            int i = o.I, lv = Math.Max(1, _e.E.feiticos[i]); string id = _e.D.feiticos[i].id; double d = _e.DanoDoFeitico(i, lv); var vivos = Inimigos.FindAll(e => e.Vivo); var quem = new List<Inimigo>();
            if (id == "fogo") { double r = _e.Tem("fogo2") ? 9 : 6; foreach (var e in vivos) if (Longe(e, o.X, o.Z) < r + (e.F.chefe ? 1.5 : 0)) { quem.Add(e); Fere(e, d); } }
            else if (id == "raio") { var a = MaisForte(null); if (a != null) { quem.Add(a); Fere(a, d); if (_e.Tem("raio2")) { Inimigo b = null; foreach (var e in vivos) if (e != a && e.Vivo && (b == null || !(b.Vida > e.Vida))) b = e; if (b != null) { quem.Add(b); Fere(b, d); } } } }
            else if (id == "gelo") foreach (var e in vivos) { e.Frio = _e.Congela; quem.Add(e); Fere(e, d); }
            else if (id == "cadeia") { int s = _e.Saltos(lv); double x = 0, z = 0; while (vivos.Count > 0 && quem.Count < s) { int bi = 0; double bd = double.PositiveInfinity; for (int k = 0; k < vivos.Count; k++) { double q = Longe(vivos[k], x, z); if (q < bd) { bd = q; bi = k; } } var e = vivos[bi]; vivos.RemoveAt(bi); x = e.X; z = e.Z; quem.Add(e); Fere(e, d); d *= 0.9; } }
            else if (id == "vento") { double p = _e.Empurrao(lv); foreach (var e in vivos) { e.Dist = Math.Min(1, e.Dist + p * (e.F.chefe ? 0.3 : 1)); if (_e.Tem("furacao")) e.Frio = Math.Max(e.Frio, 4); quem.Add(e); Fere(e, d); } }
            else if (id == "cura") Escudo = Math.Min(_e.EscudoMax, Escudo + _e.EscudoMax * _e.Cura(lv));
            P.FeiticoBate(i, o.X, o.Z, quem);
        }
        // Sinfonia Arcana: três feitiços diferentes em 6 segundos
        void Sinfonia(string id)
        {
            double janela = _e.Tem("regente") ? 10 : 6; _trio.RemoveAll(c => !(_t - c.Value < janela) || c.Key == id); _trio.Add(new KeyValuePair<string, double>(id, _t)); if (_trio.Count < 3) return;
            var trio = new[] { _trio[0].Key, _trio[1].Key, _trio[2].Key }; _trio.Clear(); _e.E.sinfonias++; double d = _e.DanoDosFeiticos * 8 * (_e.Tem("acorde") ? 3 : 1); foreach (var e in Inimigos.FindAll(e => e.Vivo)) Fere(e, d);
            _e.E.fragmentos += FragmentosPorAbate(Nivel) * 3 * (_e.Tem("acorde") ? 2 : 1); P.Sinfonia(trio);
        }

        // ---------- golpes dos chefes: sempre com aviso; quem reage tocando defende e deixa o chefe tonto ----------
        public Inimigo Golpeador { get; private set; } public DadoGolpe Golpe { get; private set; } public double GolpeT { get; private set; } public int GolpeFaltam { get; private set; }
        public class Voador { public double T, Lado; public bool Vivo = true; } public readonly List<Voador> Voadores = new List<Voador>(); bool _falhou;
        public double Caminho(Voador v) { return Math.Min(1, v.T / (Golpe.dura - 0.6)); }
        bool Golpeia(Inimigo e) { return Golpe != null && Golpeador == e; }
        void GolpeLimpa() { if (Golpe != null) P.GolpeSome(); Golpe = null; Golpeador = null; Voadores.Clear(); }
        void GolpeInicia(Inimigo e, string id)
        {
            var g = Array.Find(_e.D.golpes, x => x.id == id); Golpe = g; Golpeador = e; GolpeT = 0; GolpeFaltam = g.toques > 0 ? g.toques : g.voam; Voadores.Clear(); e.Golpes++; for (int i = 0; i < g.voam; i++) Voadores.Add(new Voador { T = -0.6 - i * 0.55, Lado = (i - (g.voam - 1) / 2.0) * 0.5 }); P.GolpeComeca(e, g);
        }
        void GolpeFim(bool defendeu) { var e = Golpeador; var g = Golpe; GolpeLimpa(); e.GolpeEm = GolpeCada; bool cura = false; if (defendeu) { e.Tonto = TontoPor; _e.E.golpes++; } else if (g.cura > 0 && e.Vivo) { e.Vida = Math.Min(e.Max, e.Vida + e.Max * g.cura); cura = true; } P.GolpeAcaba(e, defendeu, cura); }
        void GolpeAcerta() { double d = _e.EscudoMax * Golpe.dano; Escudo -= d; P.GolpeAcerta(d); }
        void Golpes(double dt)
        {
            if (Golpe != null && !Golpeador.Vivo) GolpeLimpa();
            foreach (var e in Inimigos) if (e.F.chefe && e.Vivo) { if (e.Tonto > 0) e.Tonto = Math.Max(0, e.Tonto - dt); if (Golpe != null) continue; e.GolpeEm -= dt; if (e.GolpeEm <= 0 && e.Golpes < GolpeMax) GolpeInicia(e, e.F.id == "lich" ? (e.Golpes % 2 == 0 ? "caveiras" : "ritual") : (e.Golpes % 2 == 0 ? "investida" : "espada")); }
            if (Golpe == null) return; GolpeT += dt; if (Golpe.toques > 0) { if (GolpeT >= Golpe.dura) { GolpeAcerta(); GolpeFim(false); } return; }
            int vivos = 0; foreach (var v in Voadores) { if (!v.Vivo) continue; vivos++; v.T += dt; if (v.T < 0) continue; if (Caminho(v) >= 1) { v.Vivo = false; GolpeAcerta(); _falhou = true; } } if (vivos == 0) { bool f = _falhou; _falhou = false; GolpeFim(!f); }
        }
        /// <summary>Toque no chefe enquanto ele prepara o golpe.</summary>
        public void TocaGolpe() { if (Golpe == null || Golpe.toques == 0) return; GolpeFaltam--; Golpeador.Bateu = 0.12; Fere(Golpeador, _e.DanoDoToque); if (Golpe == null) return; if (!Golpeador.Vivo) { GolpeLimpa(); return; } if (GolpeFaltam <= 0) GolpeFim(true); }
        /// <summary>Toque numa espada ou caveira no ar.</summary>
        public void Defende(Voador v) { v.Vivo = false; }
    }
}
