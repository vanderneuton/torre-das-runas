using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Liga tudo. Nasce sozinho quando o jogo abre: a cena do Unity pode estar vazia.</summary>
    public partial class Jogo : MonoBehaviour
    {
        /// <summary>Ligado pelo menu "Testar uma horda": joga com um progresso de exemplo e nunca mexe no progresso salvo.</summary>
        public static bool Teste;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Comeca() { foreach (var c in Camera.allCameras) c.gameObject.SetActive(false); var g = new GameObject("Torre das Runas"); DontDestroyOnLoad(g); g.AddComponent<Jogo>(); }

        Economia _e; Cena _c; Mundo _m; Mago _mago; Moradores _mor; Efeitos _ef; Batalha _b; Guerra _g; bool _semTeclas, _abertas; Som _som; Interface _i; float _t, _tNumeros, _tSalva; int _circulo; bool _pronto; readonly float[] _toques = new float[20]; int _it; string _foto; float _fotoEm;
        string Arquivo { get { return Path.Combine(Application.persistentDataPath, "progresso.json"); } }
        static long Agora { get { return DateTimeOffset.UtcNow.ToUnixTimeSeconds(); } }

        void Awake()
        {
            QualitySettings.vSyncCount = 1; QualitySettings.antiAliasing = 4; QualitySettings.shadows = ShadowQuality.Disable; QualitySettings.anisotropicFiltering = AnisotropicFiltering.Enable; Application.runInBackground = true;
            for (int i = 0; i < _toques.Length; i++) _toques[i] = -9; var a = Environment.GetCommandLineArgs(); for (int i = 0; i < a.Length - 1; i++) if (a[i] == "-foto") _foto = a[i + 1]; if (Teste) _foto = "";
            var d = JsonUtility.FromJson<Dados>(Resources.Load<TextAsset>("dados").text); _e = new Economia(d, _foto != null ? Exemplo(d) : Le()); double fora = _foto != null || _e.E.salvoEm <= 0 ? 0 : Math.Max(0, Agora - _e.E.salvoEm), ganho; Relogio(false); _e.PassaBonus(fora); ganho = _e.Fora(fora);
            _c = new Cena(); var mundo = new GameObject("Mundo").transform; mundo.SetParent(transform, false); _m = new Mundo(_c, mundo); _m.Cam.gameObject.AddComponent<Brilhos>().M = _m; _ef = new Efeitos(_c, mundo); _cas = new CasteloNoMundo(_c, mundo, _m, _ef, _e); _mago = new Mago(_c, mundo); _mor = new Moradores(_c, mundo, d, _ef, _m) { Cabe = _e.Cabe }; LigaSom(); _circulo = _e.Circulo;
            _i = new Interface(gameObject, _e) { AoTocar = Toque, AoArrastar = _m.Gira, AoZoom = _m.Zoom, ZoomAtual = () => _m.ZoomDeAgora, AoComprarFamiliar = Invoca, AoComprarMelhoria = Melhora, AoDespertar = Desperta, SomLigado = () => _somOn, AoSom = TrocaSom, VolumeDe = q => _vols[q], AoVolume = MudaVolume, AoRecomecar = Recomeca, AoSair = () => { Salva(); Application.Quit(); } };
            LigaBatalha(); LigaArvore(); LigaCeu(mundo); LigaRaposa(mundo); LigaTreinos(); LigaAtividades(mundo); LigaConselho(); LigaCastelo(); LigaMercador(mundo); LigaDuelo(mundo); LigaReino(mundo); LigaFestas(mundo); LigaVivo(mundo); LigaDesafios(mundo); LigaGigante(mundo); LigaHistoria(); LigaAjustes(); if (ganho > 0) _i.Volta(ganho, fora, _b.Fora(fora)); _i.Atualiza();
        }
        void Update()
        {
            float dt = Mathf.Min(0.1f, Time.unscaledDeltaTime); _t += dt; Relogio(_m.EhNoite); if (!_m.EhNoite) _dia += dt; PassoDoCeu(dt); if (!_b.Ativa) _e.Ganhar(_e.ManaPorSegundo * Time.unscaledDeltaTime); int c = _e.Circulo;
            if (c > _circulo && _pronto) { _som.Circulo(); _m.Pulso = 1.5f; _ef.Estoura(_m.Cristal.position, 60, new Color(1, 0.84f, 0.42f)); Explode(_m.Cristal.position, Amarelo, 1.1f); } _circulo = c;
            bool ab = _e.HordasAbertas; if (ab && !_abertas && _pronto) { _som.Invocacao(); _i.Faixa("As hordas despertaram!", "A muralha e o escudo mágico surgiram em volta da torre. Os inimigos saem da mata à noite: prepare-se na aba Batalha.", new Color(0.5f, 0.89f, 0.83f)); } _abertas = ab;
            _m.Arrastando = _i.Arrastando; _m.Passo(dt, _t, c, _i.Largura, _i.Altura, !_pronto); if (!_pronto) { _pronto = true; _mor.Mostra(_e.E.familiares, false); }
            _mago.Passo(dt, _t, _m); _mor.Passo(dt, _t); _ef.Passo(dt, _m.Cam); _b.Passo(dt); _mor.Abrigo = _b.Ativa; _g.Passo(dt); PassoDaRaposa(dt); PassoDosTreinos(dt); PassoDasAtividades(dt); PassoDoConselho(dt); PassoDoCastelo(dt); PassoDoMercador(dt); PassoDoDuelo(dt); PassoDasCasas(); PassoDoReino(dt); PassoDasFestas(dt); PassoDoVivo(dt); PassoDosDesafios(dt); PassoDoGigante(dt); PassoDaHistoria(); PassoDosAjustes(dt); Mira(); _i.Passo(dt); PassoDoSom();
            _e.Ajudantes(Time.unscaledDeltaTime, (i, n) => { if (_e.E.familiares[i] - n < Moradores.Max) _mor.Mostra(_e.E.familiares, true); }, () => { _som.Circulo(); Salva(); }, null, no => { _m.Pulso = Mathf.Max(_m.Pulso, 0.6f); }); if (_e.Descarga(Time.unscaledTime, _b.Ativa) > 0) { _m.Pulso = 1.5f; _ef.Estoura(_m.Cristal.position, 40, new Color(0.62f, 0.95f, 0.9f)); }
            _tNumeros += dt; if (_tNumeros > 0.15f) { _tNumeros = 0; _i.Atualiza(); _i.Hora(_m.EhNoite, _m.Falta); } _tSalva += dt; if (_tSalva > 10) { _tSalva = 0; Salva(); }
            if (_foto != null && !Teste) { _fotoEm += dt; if (_fotoEm > 4 && _fotoEm < 90) { ScreenCapture.CaptureScreenshot(_foto); _fotoEm = 100; } if (_fotoEm > 102) Application.Quit(); }
        }

        // tudo vem do cajado: o toque carrega o cristal, a compra sai em forma de orbe de mana
        bool Conta() { float agora = Time.unscaledTime; if (agora - _toques[_it] < 1) return false; _toques[_it] = agora; _it = (_it + 1) % _toques.Length; return true; } // até 20 toques por segundo
        void Toque(Vector2 p)
        {
            if (!Conta()) return;
            if (_b.Ativa) { TocaNaBatalha(p); return; } if (_casa >= 0) { TocaNaCasa(p); return; }
            if (_rei.Foco != "") { TocaReino(p); return; } if (_due.Lutando) { _due.Toca(); _i.BateuNoDuelo(); } else if ((!_m.Lago && _fes.Toca(p, Tela, Tapado)) || TocaAtividade(p) || TocaReino(p)) return;
            Canaliza(p);
        }
        void Canaliza(Vector2 p)
        {
            double v = _e.Tocar(Time.unscaledTime); MostraMagias(p); NoCombo(p); _rap.Tocaram(); if (_e.Onda > 0) { _g.Onda(); _ef.Estoura(_m.Cristal.position, 30, new Color(0.5f, 0.89f, 1)); } _m.Pulso = 1; if (_due.Lutando) _som.DueloToque(_due.Choque); else _som.Toque(); _ef.Estoura(_m.Cristal.position, 6, new Color(0.62f, 0.95f, 0.9f)); _i.Flutua("+" + Numeros.Fmt2(v), p);
        }
        void Invoca(int i, int n)
        {
            if (!_e.Comprar(i, n)) return; _som.Compra(); _rap.Pula(); _mago.Magia(); _m.Pulso = Mathf.Max(_m.Pulso, 0.6f); var cor = Moradores.Cor(_e.D.familiares[i]); bool novo = _e.E.familiares[i] - n < Moradores.Max; var lugar = _mor.Lugar(i);
            _ef.Voa(_mago.PontaDoCajado, lugar, cor, 0.9f, () => { _ef.Estoura(lugar, 12, cor); if (novo) { _som.Invocacao(); _mor.Mostra(_e.E.familiares, true); } }); _i.Atualiza();
        }
        void Melhora(DadoMelhoria m)
        {
            if (!_e.Comprar(m)) return; _som.Melhoria(); _rap.Pula(); _mago.Magia(); _m.Pulso = 1; bool fam = m.gens != null && m.gens.Length > 0; var lugar = fam ? _mor.Lugar(_e.Indice(m.gens[0])) : _m.Cristal.position; var cor = fam ? Moradores.Cor(_e.D.familiares[_e.Indice(m.gens[0])]) : new Color(1, 0.84f, 0.42f);
            _ef.Voa(_mago.PontaDoCajado, lugar, cor, 0.8f, () => _ef.Estoura(lugar, 24, cor)); _i.Atualiza();
        }
        void Desperta() { if (_e.RunasAoDespertar <= 0) return; SaiDaCasa(); SaiDoLago(); SaiDoReino(); _b.Cancela(); _g.Cancela(); if (!_e.Despertar()) return; _b.Cancela(); _som.Despertar(); Explode(_m.Cristal.position, Lilas, 1.4f); _m.Pulso = 1.5f; for (int k = 0; k < 6; k++) _ef.Estoura(new Vector3(0, _m.TH * (k + 1) / 6f, 0), 30, new Color(0.75f, 0.6f, 1)); _mor.Mostra(_e.E.familiares, false); _circulo = _e.Circulo; Salva(); _i.Atualiza(); ComecouDesafio(); }
        void Recomeca() { SaiDaCasa(); SaiDoReino(); _b.Cancela(); _g.Cancela(); _e.Usar(new Estado()); _b.Cancela(); _mor.Mostra(_e.E.familiares, false); _circulo = 0; Salva(); _i.Atualiza(); }

        // ---------- batalha: a horda chega quando anoitece ----------
        double _fragAntes, _vencAntes; double Vencidos { get { double n = 0; foreach (int x in _e.E.bestiario) n += x; return n; } }
        void LigaBatalha()
        {
            _b = new Batalha(_e) { EmLevas = true }; _g = new Guerra(_c, _m.Raiz, _m, _mago, _ef, _b, _e); _i.B = _b; _m.AoAnoitecer = () => { if (!_e.Tregua || _chamou) _b.Comeca(); _chamou = false; }; _m.AoAmanhecer = Amanhece; _i.Projeta = Projeta; _i.DaParaEsperar = () => _m.EhNoite ? _e.Tregua && !_b.Ativa : _m.Falta > 3; _i.AoEsperarNoite = () => { _chamou = true; if (_m.EhNoite) { if (_e.Tregua && !_b.Ativa) { _chamou = false; _b.Comeca(); } } else _m.ChamaNoite(); }; _i.AoUsarFeitico = _b.Usa;
            _i.AoComprarFeitico = i => { if (_e.ComprarFeitico(i)) Comprou(ColorUtility.TryParseHtmlString(_e.D.feiticos[i].cor, out var c) ? c : Color.white); }; _i.AoComprarArsenal = i => { if (_e.ComprarArsenal(i)) Comprou(ColorUtility.TryParseHtmlString(_e.D.arsenal[i].cor, out var c) ? c : Color.white); };
            _g.Toca = _som.Batalha; _g.Clarao = _i.Clarao; _g.Fala = (s, p, c) => { var q = Tela(p); if (q.z > 0) _i.Flutua(s, q, c, 18); }; _g.AoComecar = lua => { _g.HordaPerdida = _e.E.horda; _fragAntes = _e.E.fragmentos; _vencAntes = Vencidos; _i.ComecaHorda(lua); Salva(); };
            _g.AoAcharReliquia = (q, rar) => { int j = _achadas.FindIndex(x => x.Key == q); if (j < 0) _achadas.Add(new KeyValuePair<int, int>(q, rar.niveis)); else _achadas[j] = new KeyValuePair<int, int>(q, _achadas[j].Value + rar.niveis); };
            _g.AoVencer = (n, bonus, prox, lua) => { _i.FimDaHorda(true, n, lua, Math.Max(bonus, _e.E.fragmentos - _fragAntes), Vencidos - _vencAntes, 0, prox, _achadas); _achadas.Clear(); Explode(_m.Cristal.position, Amarelo, 1.3f); FezParaOGigante("horda"); Salva(); };
            _g.AoPerder = mana => { _i.FimDaHorda(false, _g.HordaPerdida, false, Math.Max(0, _e.E.fragmentos - _fragAntes), Vencidos - _vencAntes, mana, _e.E.horda, _achadas); _achadas.Clear(); Salva(); };
            _i.AoItem = _som.Compra;
            _g.AoGolpeAcertar = d => _i.Flutua("-" + Numeros.Fmt(d) + " de escudo", Projeta(0, 36, 0), new Color(1, 0.56f, 0.53f), 22); _g.AoGolpeAcabar = (e, defendeu, curou) => { if (defendeu) _i.Flutua("Defendido! Chefe tonto", _i.LugarDoGolpe(e), new Color(0.5f, 0.89f, 0.83f), 24); else if (curou) _i.Flutua("O Lich se curou", _i.LugarDoGolpe(e), new Color(0.5f, 0.89f, 1), 22); };
        }
        // ---------- cometas e Chuva de Mana ----------
        ChuvaDeMana _chuva; double _proxCometa = 35, _proxChuva;
        void LigaCeu(Transform mundo)
        {
            _chuva = new ChuvaDeMana(_c, mundo); _proxChuva = 300 + UnityEngine.Random.value * 240; _i.AoPegarCometa = p => { double v = _e.PegaCometa(UnityEngine.Random.value); _proxCometa = _e.ProximoCometa(UnityEngine.Random.value); _som.Cometa(); if (v > 0) _i.Premio("+" + Numeros.Fmt(v), p); else _m.Pulso = 1.5f; _i.Atualiza(); };
        }
        void PassoDoCeu(float dt)
        {
            _e.PassaBonus(Time.unscaledDeltaTime); if (!_i.TemCometa) { _proxCometa -= dt; if (_proxCometa <= 0 && !_b.Ativa) { _proxCometa = _e.ProximoCometa(UnityEngine.Random.value); _i.SoltaCometa(); } }
            _proxChuva -= dt; bool chove = _e.ChuvaFalta > 0; if (chove && (_b.Ativa || _m.EhNoite)) { _e.AcabaChuva(); chove = false; } else if (!chove && _proxChuva <= 0) { _proxChuva = 360 + UnityEngine.Random.value * 300; if (!_m.EhNoite && !_b.Ativa && _e.Circulo >= 1) { _e.ComecaChuva(); _som.Cometa(); } } _chuva.Passo(dt, chove, _m.Cam);
        }
        // ---------- a raposa ----------
        RaposaNaTorre _rap; static double Hora { get { return DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() / 1000.0; } } static readonly Color Fogo = new Color(1, 0.6f, 0.23f), Amarelo = new Color(1, 0.83f, 0.42f);
        void LigaRaposa(Transform mundo)
        {
            _rap = new RaposaNaTorre(_c, mundo, _m, _ef, _e); _i.Relogio = () => Hora; _i.TemBolha = () => _rap.Bolha; _i.FragmentosPorAbate = () => Batalha.FragmentosPorAbate(_b.Nivel); _i.AoAfagar = MexeNaRaposa;
            _i.AoAlimentar = () => { if (!_e.Alimenta(Hora)) return; _som.Melhoria(); _mago.Magia(); _rap.Pula(); if (_rap.AVista) { var q = _rap.Meio; _ef.Voa(_mago.PontaDoCajado, q, Amarelo, 0.45f, () => _ef.Estoura(q, 18, Amarelo)); } _i.Atualiza(); };
            _i.AoViajar = v => { if (!_e.Viaja(v, Hora, Batalha.FragmentosPorAbate(_b.Nivel))) return; _rap.Parte(); _som.Invocacao(); Salva(); _i.Atualiza(); };
            _i.AoPerderCometa = p => { if (_e.Estagio < 2 || _b.Ativa) return; double v = _e.RaposaPegaCometa(); _som.Cometa(); _rap.Pula(); _i.Flutua("+" + Numeros.Fmt(v), p, Fogo, 22); };
            _rap.AoDormir = () => { var q = Tela(_rap.Cabeca); if (q.z > 0 && !_b.Ativa) _i.Flutua("z", q, new Color(0.79f, 0.83f, 1), 20); }; _rap.AoVoltar = () => _i.Faixa(_e.NomeRaposa + " voltou da expedição!", "Toque nela para ver o que trouxe.", Amarelo); _rap.AoEvoluir = () => { _som.Circulo(); Explode(_rap.Meio, Amarelo, 0.9f); };
            _rap.AoFogo = () => { var e = _b.MaisPerto; if (e == null) return; var q = Eixo.P((float)e.X, 1, (float)e.Z) * Mundo.E; _ef.Voa(_rap.Cabeca, q, Fogo, 0.55f, () => { _b.FogoRaposa(e); _ef.Estoura(q, 12, Fogo); }); };
            _e.AoSubirRaposa = (l, evoluiu) =>
            {
                if (evoluiu) { int s = _e.Estagio; if (s == 1) _i.Faixa("O Ovo Rúnico chocou!", "Nasceu um filhote de raposa. Dê um nome para ela na aba Mascote.", Amarelo); else _i.Faixa(_e.NomeRaposa + " evoluiu: " + _e.D.raposas[s].nome + "!", _e.D.raposas[s].texto, Amarelo); }
                else if (_rap.AVista) { var q = Tela(_rap.Cabeca); if (q.z > 0) _i.Flutua("Mascote nível " + l, q, Amarelo, 18); }
            };
        }
        void PassoDaRaposa(float dt) { var e = _b.Ativa ? _b.Alvo ?? _b.MaisPerto : null; _rap.Passo(dt, _t, Hora, _b.Ativa, e != null, e != null ? (float)e.X * Mundo.E : 0, e != null ? (float)e.Z * Mundo.E : 0); }
        void MexeNaRaposa()
        {
            if (_e.EmViagem)
            {
                var t = _e.RecebeViagem(Hora); if (t == null) return; _som.Circulo(); if (_rap.AVista) _ef.Estoura(_rap.Meio, 36, Amarelo);
                string s = "+" + Numeros.Fmt(t[0]) + " de mana, +" + Numeros.Fmt(t[1]) + " de experiência"; if (t[2] > 0) s += ", +" + Numeros.Fmt(t[2]) + " Fragmentos"; if (t[3] > 0) s += ", +" + Numeros.Fmt(t[3]) + (t[3] == 1 ? " runa" : " runas"); _i.Faixa("Achados da expedição", s + ".", Amarelo); Salva(); _i.Atualiza(); return;
            }
            var q = Tela(_rap.Cabeca); if (_rap.Bolha) { double v = _e.PegaBolha(); _rap.PegouBolha(); _som.Cometa(); _i.Flutua("+" + Numeros.Fmt(v), q); _i.Atualiza(); return; }
            bool ovo = _e.Estagio == 0; if (ovo) _rap.Treme(0.6f); if (!_e.Afaga(Hora)) { if (!ovo) _rap.Pula(); return; } if (ovo) return; _rap.Festeja(); _som.Toque(); _i.Coracoes(q); _i.Atualiza();
        }
        bool TocaRaposa(Vector2 p)
        {
            if (!_rap.AVista) return false; var q = Tela(_rap.Meio); bool sim = q.z > 0 && Vector2.Distance(q, p) <= _rap.Raio; if (!sim && _rap.TemBolha) { q = Tela(_rap.LugarBolha); sim = Vector2.Distance(q, p) <= 34; } if (sim) MexeNaRaposa(); return sim;
        }
        // ---------- treinos e Combo do Cajado ----------
        Joguinho _treino; static readonly Color Ciano = new Color(0.62f, 0.95f, 0.9f);
        void LigaTreinos()
        {
            _i.AoTreinar = Treina; _i.AoPararTreino = AcabaTreino; _i.AoMelhorarTreino = i => { if (_e.ComprarMelTreino(i)) Comprou(CorDe(_e.D.treinoMelhorias[i].cor)); }; _i.AoMelhorarCompasso = i => { if (_e.ComprarMelCompasso(i)) Comprou(CorDe(_e.D.compassoMelhorias[i].cor)); };
        }
        void Treina(string id)
        {
            if (_treino != null || _b.Ativa || _e.FaltaDescanso(id) > 0) return; var j = Joguinho.Novo(id); j.Nota = _som.Nota; j.Efeito = ok => { if (ok) { _som.Melhoria(); _ef.Estoura(_mago.PontaDoCajado, 10, Amarelo); } else _som.Erro(); };
            if (j is JogoMemoria m) { m.Chances = _e.Tem("lembranca") ? 1 : 0; m.Premio = (c, p) => "+" + _e.PremioMemoria(c, p) + "%"; } double d = _e.Dificuldade(id); j.Comeca(d); _treino = j; _som.Invocacao(); _i.AbreTreino(j, Array.Find(_e.D.treinos, t => t.id == id), d);
        }
        void PassoDosTreinos(float dt)
        {
            double agora = Time.unscaledTimeAsDouble; _e.PerdeCombo(agora); _i.Combo(!_b.Ativa && _treino == null && _rei.Foco == "", Tela(_mago.T.position), agora, dt);
            if (_treino == null) return; _treino.Anda(dt); if (_treino.Fim) AcabaTreino(); else _i.PassoDoTreino();
        }
        void AcabaTreino()
        {
            var j = _treino; if (j == null) return; _treino = null; _i.FechaTreino(); int nivel = _e.TreinoDe(j.Id).nivel; double v = j is JogoMemoria m ? _e.TerminaMemoria(m.Certas, m.Precisa) : _e.TerminaTreino(j.Id, j.Q, j is JogoEsferas f ? f.Pegas : 0); if (v > 0) FezParaOGigante("treino");
            if (v > 0) { _som.Circulo(); _m.Pulso = 1; _ef.Estoura(_mago.PontaDoCajado, 36, j is JogoMemoria ? Ciano : Amarelo); if (j is JogoEsferas) _i.Premio("+" + Numeros.Fmt(v), Tela(_m.Cristal.position)); } if (_e.TreinoDe(j.Id).nivel > nivel) Explode(_mago.PontaDoCajado, Ciano, 0.8f); Salva(); _i.Atualiza();
        }
        void NoCombo(Vector2 p)
        {
            double agora = Time.unscaledTimeAsDouble; int n = _e.SomaCombo(agora), max = _e.MaxSeguidas; if (n <= 0) return; if (n % 10 == 0) { _som.Combo(n / 10); _ef.Estoura(_mago.PontaDoCajado, 6 + n / 5, Interface.CorDoToque((float)n / max)); }
            var g = _e.ComboCompleto(agora); if (g == null) return; _som.ComboCompleto(); _m.Pulso = 1.5f; _ef.Estoura(_mago.PontaDoCajado, 60, Amarelo); var q = Tela(_m.Cristal.position); var o = q.z > 0 ? (Vector2)q : p; _i.Explode(o, Amarelo, 1); _i.Premio("Combo completo! +" + Numeros.Fmt(g[0]), o + new Vector2(0, 40)); if (g[1] > 0) _i.Flutua("+" + Numeros.Fmt(g[1]) + " Fragmentos", o + new Vector2(0, 84), Lilas, 18); Salva(); _i.Atualiza();
        }
        // ---------- atividades: tarefas do dia, jardim, poço, lago e constelações ----------
        AtividadesNoMundo _ati; double _proxEstrelas = 100; int _hoje; bool _moedaNoAr; double Frag { get { return Batalha.FragmentosPorAbate(_b.Nivel); } } static readonly Color Azulado = new Color(0.75f, 0.9f, 1), Lilas = new Color(0.78f, 0.61f, 1);
        void LigaAtividades(Transform mundo)
        {
            _ati = new AtividadesNoMundo(_c, mundo, _m, _ef, _e); _i.AoReceberTarefa = t => { if (!_e.RecebeTarefa(t)) return; Comprou(Amarelo); Salva(); };
            _i.AoPlantar = (i, s) => { if (!_e.Planta(i, s)) return; _som.Melhoria(); _mago.Magia(); var q = _ati.Canteiro(i, 0.8f); _ef.Voa(_mago.PontaDoCajado, q, new Color(0.54f, 0.87f, 0.42f), 0.7f, () => _ef.Estoura(q, 14, new Color(0.54f, 0.87f, 0.42f))); Salva(); _i.Atualiza(); };
            _i.AoColher = i => { Colhe(i, false); Salva(); _i.Atualiza(); }; _i.AoColherTudo = () => { double v = 0; for (int i = 0; i < Economia.MaxCanteiros; i++) v += Colhe(i, true); if (v > 0) { _som.Circulo(); _i.Premio("+" + Numeros.Fmt(v), Tela(_ati.Canteiro(1, 1))); } Salva(); _i.Atualiza(); }; _i.AoJogarMoeda = () => JogaMoeda(false);
            _i.AoIrAoLago = VaiAoLago; _i.AoSairDoLago = SaiDoLago; _i.AoTocarEstrela = _som.Toque; _i.AoSumirEstrelas = () => _proxEstrelas = _e.ProximaConstelacao(false, UnityEngine.Random.value);
            _i.AoDesenhar = (i, p) =>
            {
                bool nova = _e.E.constelacoes[i] == 0; double v = _e.Desenha(i); _proxEstrelas = _e.ProximaConstelacao(true, UnityEngine.Random.value); _som.Circulo(); _m.Pulso = 1.5f; _ef.Estoura(_m.Cristal.position, 30, new Color(1, 0.95f, 0.66f)); _i.Premio("+" + Numeros.Fmt(v), p);
                if (nova) _i.Faixa("Nova constelação: " + _e.D.constelacoes[i].nome + "!", "+2% de produção para sempre (" + _e.ConstelacoesAchadas + " de " + _e.D.constelacoes.Length + ").", Amarelo); Salva(); _i.Atualiza();
            };
        }
        double Colhe(int i, bool quieto)
        {
            var c = _e.CanteiroDe(i).planta; var t = _e.Colhe(i, Frag); if (t == null) return 0; var q = _ati.Canteiro(i, 1); _ef.Estoura(q, 22, c == "cogu" ? Lilas : c == "lirio" ? Azulado : Amarelo); if (quieto) return t[0];
            _som.Circulo(); var p = Tela(q); if (p.z <= 0) return t[0]; _i.Premio("+" + Numeros.Fmt(t[0]), p); if (t[1] > 0) _i.Flutua("+" + Numeros.Fmt(t[1]) + " Fragmentos", p + new Vector3(0, 30, 0), Lilas, 18); if (c == "estrela") _i.Flutua("Produção ×1,5 por 20 min", p + new Vector3(-60, 30, 0), Amarelo, 18); return t[0];
        }
        bool JogaMoeda(bool quieto)
        {
            if (_moedaNoAr || !_e.JogaMoeda()) return false; _moedaNoAr = true; _ati.PocoLivre = false; var w = _ati.Poco; if (!quieto) { _som.Compra(); _mago.Magia(); }
            _ef.Voa(_mago.PontaDoCajado, w, Amarelo, 0.8f, () =>
            {
                _moedaNoAr = false; _ati.PocoLivre = true; _ef.Estoura(w + Vector3.up * 0.3f, 18, Azulado); string tipo = _e.PremioDoPoco(UnityEngine.Random.value, UnityEngine.Random.value, Frag, out double v, out int _); if (tipo == "desejo") { _som.Circulo(); _ef.Estoura(w, 60, Amarelo); if (!quieto) _i.Faixa("Desejo realizado!", "Toda a produção ×2 por 5 minutos.", Amarelo); } else if (!quieto) _som.Cometa(); if (tipo == "raposa") _rap.Pula();
                if (!quieto && tipo != "desejo") { var p = Tela(w + Vector3.up * 1.5f); if (p.z > 0) _i.Flutua("+" + Numeros.Fmt(v) + (tipo == "fragmentos" ? " Fragmentos" : tipo == "raposa" ? " xp para a raposa" : ""), p, tipo == "fragmentos" ? Lilas : tipo == "raposa" ? Fogo : Amarelo, 24); } Salva(); _i.Atualiza();
            }); _i.Atualiza(); return true;
        }
        void VaiAoLago() { if (_m.Lago || _b.Ativa || !_e.LagoAberto || _treino != null || _rei.Cerco) return; SaiDaCasa(); SaiDoReino(); _m.Lago = true; _ati.Apressa(); _i.NoLago(true); _som.Toque(); _i.Atualiza(); }
        void SaiDoLago() { if (!_m.Lago) return; _m.Lago = false; _i.NoLago(false); _i.Atualiza(); }
        void PassoDasAtividades(float dt)
        {
            if (_m.Lago && (_b.Ativa || !_e.LagoAberto || _treino != null)) SaiDoLago(); _ati.Passo(dt, _b.Ativa); if (_e.JardimAberto && _e.Nivel("jardineiro") > 0 && _e.Prontas > 0) for (int i = 0; i < Economia.MaxCanteiros; i++) Colhe(i, true); if (!_b.Ativa && _e.PocoAberto && _e.Nivel("balde") > 0 && _e.FaltaPoco <= 0) JogaMoeda(true);
            if (!_i.TemEstrelas) { _proxEstrelas -= dt; if (_proxEstrelas <= 0 && !_b.Ativa && !_m.Lago && _rei.Foco == "" && _treino == null) { _proxEstrelas = 30; _i.MostraEstrelas(UnityEngine.Random.Range(0, _e.D.constelacoes.Length), _m.Yaw, _m.TH + 0.4f * _c.A.medidas.TS + 1.8f); } } _i.PassoDasEstrelas(dt, _m.Yaw, _m.Arrastando, _b.Ativa || _treino != null || _rei.Foco != "");
        }
        bool Perto(Vector3 q, Vector2 p, float raio) { var t = Tela(q); return t.z > 0 && Vector2.Distance(t, p) <= raio; }
        bool TocaAtividade(Vector2 p)
        {
            if (_i.TocaEstrela(p) || !_m.Lago && _viv.Toca(p)) return true;
            if (_ati.Pulando && Perto(_ati.Peixe, p, (_m.Lago ? 80 : 48) * (float)_e.AlcanceDoToque))
            {
                int k = _ati.Especie, m = _e.MetasFeitas(k); var f = _e.D.peixes[k]; double v = _e.Pesca(k, UnityEngine.Random.value, Frag, out bool dois); _ati.Pescado(); FezParaOGigante("peixe"); _rap.Pula(); if (f.minutos >= 15 || _e.MetasFeitas(k) > m) _som.Circulo(); else _som.Cometa(); _i.Flutua((dois ? "2× " : "") + f.nome + "!", p + new Vector2(-40, -34), CorDe(f.cor), 22); _i.Flutua("+" + Numeros.Fmt(v), p, Ciano, 24); Salva(); _i.Atualiza(); return true;
            }
            if (_m.Lago) return true; if (_e.LagoAberto && Chao(p, out var q)) { var d = q - _m.LugarDoLago; if (new Vector2(d.x, d.z).magnitude < _c.A.medidas.lagoR * 1.1f && !Tapado(q)) { VaiAoLago(); return true; } } if (_viv.TocaVagalume(p) || TocaRaposa(p) || TocaBoneco(p) || TocaMercador(p)) return true;
            if (_e.JardimAberto) for (int i = 0; i < _e.Canteiros; i++) if (_e.Pronta(i) && Perto(_ati.Canteiro(i, 0.9f), p, 36)) { Colhe(i, false); Salva(); _i.Atualiza(); return true; }
            if (_e.PocoAberto && !_moedaNoAr && Perto(_ati.Poco + Vector3.up * 0.6f, p, 46) && !Tapado(_ati.Poco)) { if (_e.FaltaPoco > 0) _i.Flutua("Enchendo: " + Numeros.Tempo(Math.Ceiling(_e.FaltaPoco)), p, Azulado, 18); else if (!JogaMoeda(false)) _i.Flutua("Mana insuficiente", p, new Color(1, 0.6f, 0.6f), 18); return true; } return TocaGigante(p);
        }
        /// <summary>A torre está na frente deste lugar? Então o toque é do cristal.</summary>
        bool Tapado(Vector3 q)
        {
            var o = _m.Cam.transform.position; var d = q - o; float a = d.x * d.x + d.z * d.z, k = a < 0.01f ? 0 : -(o.x * d.x + o.z * d.z) / a; if (k <= 0 || k >= 1) return false; var c = o + d * k; return c.y < _m.TH + 1 && new Vector2(c.x, c.z).magnitude < 4.5f;
        }
        // ---------- magia do cajado, contratos, biblioteca, caldeirão e presente do dia ----------
        CajadoNaTorre _caj; double _focoDesde, _antes; float _presenteEm; static readonly Color Laranja = new Color(1, 0.62f, 0.35f), Rosado = new Color(1, 0.6f, 0.84f);
        void LigaConselho()
        {
            _caj = new CajadoNaTorre(_c, _mago, _e); _focoDesde = _antes = Hora; _presenteEm = _e.E.salvoEm > 0 ? 2.5f : 60;
            _i.AoAceitarContrato = () => { if (!_e.AceitaContrato()) return; Comprou(Amarelo); Salva(); }; _i.AoRecusarContrato = () => { if (_e.RecusaContrato()) { _i.Atualiza(); Salva(); } };
            _i.AoLerLivro = k => { if (!_e.Le(k)) return; Comprou(CorDe(_e.D.livros[k].cor)); Salva(); }; _i.AoPrepararElixir = k => { if (!_e.Prepara(k)) return; Comprou(CorDe(_e.D.elixires[k].cor)); Salva(); };
            _i.AoBeberElixir = k => { if (!_e.Bebe(k)) return; _som.Cometa(); _mago.Magia(); _ef.Estoura(_mago.PontaDoCajado, 24, CorDe(_e.D.elixires[k].cor)); Salva(); _i.Atualiza(); }; _i.AoAbrirPresente = () => { var t = _e.AbrePresente(Frag); if (t == null) return null; _som.Circulo(); _ef.Estoura(_m.Cristal.position, 40, Rosado); Salva(); _i.Atualiza(); return t; };
            _e.AoContrato = (que, c, v) => { if (que == "chegou") _som.Invocacao(); else if (que == "cumpriu") { _som.Circulo(); _ef.Estoura(_m.Cristal.position, 40, Amarelo); _i.Faixa("Contrato cumprido!", "O Conselho pagou +" + Numeros.Fmt(v) + " de mana.", Amarelo); } Salva(); _i.Atualiza(); };
            _e.AoLer = d => { int n = _e.E.biblioteca.niveis[Array.IndexOf(_e.D.livros, d)]; _som.Circulo(); _i.Faixa("Livro lido: " + d.nome, "Nível " + n + ": " + d.efeito.Replace("{n}", (d.cada * n).ToString()) + ".", Lilas); Salva(); _i.Atualiza(); }; _e.AoFicarPronto = d => { _som.Circulo(); _i.Faixa(d.nome + " pronto!", "Está na prateleira do caldeirão, na aba Atividades.", CorDe(d.cor)); Salva(); _i.Atualiza(); };
        }
        void PassoDoConselho(float dt)
        {
            double h = Hora; if (h - _antes > 60) _focoDesde = h; _antes = h; _e.Concentra(h - _focoDesde); _e.PassaCajado(Time.unscaledTime, _b.Ativa); if (!_b.Ativa) _e.PassaConselho(); _caj.Passo(dt, _t, Time.unscaledTimeAsDouble, _b.Ativa);
            if (_presenteEm > 0 && !_i.TemJanela && !_b.Ativa && _treino == null) { _presenteEm -= dt; if (_presenteEm <= 0 && _e.TemPresente && _foto == null) _i.VePresente(); }
        }
        // o que o toque soltou além da mana comum
        void MostraMagias(Vector2 p)
        {
            if (_e.Transborda) _i.Flutua(_e.ToquesNoTransbordo + "/" + Economia.ToquesDoTransbordo, p + new Vector2(30, -20), Laranja, 18); int falta = (int)(_e.RajadaCada - _e.E.toques % _e.RajadaCada); if (falta <= 5) _i.Flutua("Rajada em " + falta, p + new Vector2(0, -42), Rosado, 18);
            foreach (var x in _e.Magias)
            {
                string s = "+" + Numeros.Fmt(x.Value); Color c = Amarelo; float y = -70; switch (x.Key) { case "repouso": s = "Cajado Carregado " + s; break; case "rajada": s = "Rajada Rúnica " + s; c = Rosado; y = -55; break; case "transbordo": s = "Transbordo! " + s; c = Laranja; y = -60; break; case "centelha": s = "Centelha Rara! ×" + _e.VezesDaCentelha; c = new Color(1, 0.95f, 0.54f); break; default: s = "Erupção! " + s; c = new Color(1, 0.54f, 0.35f); y = -85; break; }
                _i.Flutua(s, p + new Vector2(-60, y), c, 22); _ef.Estoura(_m.Cristal.position, x.Key == "centelha" ? 18 : 32, c); if (x.Key == "repouso" || x.Key == "rajada") { _m.Pulso = 1.5f; var q = c; _ef.Voa(_mago.PontaDoCajado, _m.Cristal.position, q, 0.4f, () => _ef.Estoura(_m.Cristal.position, 30, q)); }
            }
        }
        // ---------- árvore rúnica, caminho e trégua ----------
        bool _chamou; float _dia; readonly List<KeyValuePair<int, int>> _achadas = new List<KeyValuePair<int, int>>();
        void Relogio(bool noite) { var hj = DateTime.Now; if (hj.DayOfYear != _hoje) { _hoje = hj.DayOfYear; _e.Mes = hj.Month; _e.MudaDia(hj); _e.Hoje = hj.Year + "-" + hj.Month + "-" + hj.Day; } _e.Noite = noite; _e.Agora = Hora; _e.DiaDaSemana = (int)DateTime.Now.DayOfWeek; }
        static Color CorDe(string h) { return ColorUtility.TryParseHtmlString(h, out var c) ? c : Color.white; }
        void LigaArvore()
        {
            _i.AoAprender = (no, n) => { int k = 0; while (k < n && _e.Aprender(no)) k++; if (k == 0) return; Comprou(CorDe(no.cor)); _i.AtualizaArvore(); Salva(); }; _i.AoEscolher = no => { if (_e.Escolher(no)) { Comprou(CorDe(no.cor)); Salva(); } };
            _i.AoReembolsar = () => { if (_e.Reembolsar() > 0) { _som.Melhoria(); _i.Atualiza(); Salva(); } }; _i.AoMudarTregua = () => { _e.E.tregua = !_e.E.tregua; Salva(); }; _i.AoCaminho = id => { if (_b.Ativa || !_e.SeguirCaminho(id)) return; Comprou(CorDe(Array.Find(_e.D.caminhos, c => c.id == id).cor)); _som.Invocacao(); Salva(); };
        }
        /// <summary>Explosão de luz na tela, no lugar do mundo onde a coisa aconteceu.</summary>
        void Explode(Vector3 onde, Color cor, float forca) { var q = Tela(onde); if (q.z > 0) _i.Explode(q, cor, forca); }
        void Comprou(Color cor) { _som.Melhoria(); _rap.Pula(); _mago.Magia(); _m.Pulso = 1; _ef.Voa(_mago.PontaDoCajado, _m.Cristal.position, cor, 0.6f, () => _ef.Estoura(_m.Cristal.position, 24, cor)); _i.Atualiza(); }
        void Amanhece() { double v = _b.Amanhece(_dia); _dia = 0; if (v > 0 && _e.HordasAbertas) _ef.Estoura(_m.Cristal.position, 36, new Color(0.79f, 0.83f, 1)); }
        Vector3 Tela(Vector3 p) { var q = _m.Cam.WorldToScreenPoint(p); float s = _i.Escala; return new Vector3(q.x / s, (Screen.height - q.y) / s, q.z); }
        Vector3 Projeta(float x, float y, float z) { return Tela(Eixo.P(x, y, z)); }
        bool Chao(Vector2 p, out Vector3 q) { var r = _m.Cam.ScreenPointToRay(new Vector3(p.x * _i.Escala, Screen.height - p.y * _i.Escala, 0)); q = Vector3.zero; if (r.direction.y > -0.01f) return false; q = r.origin - r.direction * (r.origin.y / r.direction.y); return true; }
        void Mira()
        {
            if (_b.Ativa && !_semTeclas) try { for (int i = 0; i < _e.D.feiticos.Length; i++) if (Input.GetKeyDown(KeyCode.Alpha1 + i) || Input.GetKeyDown(KeyCode.Keypad1 + i)) _b.Usa(i); if (Input.GetKeyDown(KeyCode.Escape)) _b.Mirando = -1; } catch (InvalidOperationException) { _semTeclas = true; }
            Vector3 q = Vector3.zero; _g.Mira(_b.Ativa && _b.Mirando >= 0 && Chao(_i.Ponteiro, out q), q);
        }
        void TocaNaBatalha(Vector2 p)
        {
            if (_b.Mirando >= 0) { if (Chao(p, out var q)) _b.Lanca(_b.Mirando, q.x / Mundo.E, -q.z / Mundo.E); return; }
            if (_i.TocaGolpe(p)) { _som.Batalha("golpe"); return; } var e = _i.InimigoEm(p); if (e == null) { _i.Flutua("Sem mana durante a horda", p, new Color(0.78f, 0.81f, 0.9f), 16); return; }
            double d = _b.Toca(e); _som.Batalha("golpe"); _i.Flutua("-" + Numeros.Fmt(d), p, new Color(1, 0.88f, 0.5f), 20);
        }

        // ---------- progresso ----------
        Estado Le()
        {
            foreach (var f in new[] { Arquivo, Arquivo + ".antes" }) try { if (File.Exists(f)) { var e = JsonUtility.FromJson<Estado>(File.ReadAllText(f)); if (e != null && !double.IsNaN(e.mana)) return e; } } catch (Exception x) { Debug.LogWarning("Progresso ilegível em " + f + ": " + x.Message); }
            return new Estado();
        }
        void Salva()
        {
            if (_foto != null || _e == null) return; try { _e.E.salvoEm = Agora; string novo = Arquivo + ".novo"; File.WriteAllText(novo, JsonUtility.ToJson(_e.E)); if (File.Exists(Arquivo)) { File.Copy(Arquivo, Arquivo + ".antes", true); File.Delete(Arquivo); } File.Move(novo, Arquivo); } catch (Exception x) { Debug.LogWarning("Não consegui salvar: " + x.Message); }
        }
        void OnApplicationPause(bool p) { if (p) Salva(); }
        void OnApplicationQuit() { Salva(); }
        static Estado Exemplo(Dados d) { var e = new Estado { mana = 1e15, manaTorre = 2e15, manaTotal = 2e15, toques = 500, familiares = new int[d.familiares.Length] }; for (int i = 0; i < e.familiares.Length; i++) e.familiares[i] = 2; return e; }
    }
}
