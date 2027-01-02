using System.Collections.Generic;
using UnityEngine;

namespace TorreDasRunas
{
    // Reino Vivo: vilarejos, amizade com os reinos e a Fortaleza Sombria
    public partial class Jogo
    {
        ReinoNoMundo _rei; float _tReino, _toqueReino = -9;
        void LigaReino(Transform mundo)
        {
            _rei = new ReinoNoMundo(_c, mundo, _m, _ef, _e, _b, _mago); _rei.Clarao = _i.Clarao; _rei.MuroPronto = () => _cas == null || _cas.Firme; _rei.Toca = s => { if (s == "surge") _som.Invocacao(); else if (s == "orbe") _som.Toque(); else _som.Batalha("escudo"); };
            _i.AoVerLugar = VeLugar; _i.AoVerCasa = VeCasa; _i.AoTrocarPedido = i => { if (_e.TrocaPedido(i, Dado())) { _som.Toque(); _i.Atualiza(); } }; _i.AoReceberCarga = i => RecebeCarga(i, null);
            _i.AoCrescerVila = i =>
            {
                if (_b.Ativa || _rei.Obra || !_e.CresceVila(i)) return; var v = _e.D.vilas[i]; int n = _e.R.vilas[i].nivel; _som.Melhoria(); _rei.Foca(v.id); _i.NoReino(_rei.Foco); _rei.Cresce(i);
                if (n == 1) _i.Faixa(v.nome + " voltou à vida!", "As carroças vão trazer " + v.traz + ".", CorDe(v.brilho)); else if (n == Economia.VilaMax) _i.Faixa(v.nome + " está completa!", v.obra + " de pé.", CorDe(v.brilho)); Salva(); _i.Atualiza();
            };
            _i.AoEntregarPedido = i => { var t = _e.EntregaPedido(i, Frag); if (t == null) return; _som.Circulo(); _rei.Fogos(_e.D.vilas[i].id, 5); _i.Faixa(_e.D.vilas[i].nome + " agradece", string.Join("\n", t) + ".", CorDe(_e.D.vilas[i].brilho)); Salva(); _i.Atualiza(); };
            _i.AoPresentear = (i, f) => { if (!_e.Presenteia(i, f, Frag)) return; _som.Compra(); VeCoracao(i); Salva(); _i.Atualiza(); };
            _i.AoAtacar = () => { if (!_rei.ComecaCerco()) return; _som.Invocacao(); _i.NoReino(_rei.Foco); _i.Atualiza(); };
            _rei.AoCercoMudar = () => { _i.Cerco(_rei.Cerco, _rei.CercoTorre, _rei.CercoVidas, _rei.CercoVidasMax, _rei.Cerco ? _rei.CercoFeitos / (float)_rei.CercoMeta : 0); if (!_rei.Cerco) _i.Atualiza(); };
            _rei.AoCercoAcabar = venceu => _i.Faixa("A torre resistiu", "Tente de novo quando quiser!" + (_e.CoracoesTodos < 15 ? " Mais corações de amizade dão mais proteções." : ""), Azulado);
            _rei.AoVencerTorre = s =>
            {
                double f = _e.VenceTorre(Frag); _som.Circulo(); _m.Pulso = 1.5f; if (s == 4) _i.Faixa("Fortaleza da Alvorada!", "A Fortaleza Sombria caiu: +" + Numeros.Fmt(f) + " Fragmentos. As hordas dão 10% mais Fragmentos para sempre. O Manto e a Coroa da Alvorada estão em Cosméticos.", Amarelo); else _i.Faixa("Torre " + (s + 1) + " caiu!", "+" + Numeros.Fmt(f) + " Fragmentos.", Lilas); Salva();
            };
            _rei.AoCavaleiros = () => { _som.Invocacao(); _i.Flutua("Os cavaleiros do Reino Rubro chegaram!", new Vector2(_i.LivreParaTexto - 170, 190), new Color(1, 0.54f, 0.6f), 22); };
        }
        void VeLugar(string id) { if (_casa >= 0) { _som.Toque(); SaiDaCasa(); if (id == "") return; } if (_b.Ativa || _treino != null || _rei.Cerco || _rei.Obra) return; _som.Toque(); if (id == "" || _rei.Foco == id) SaiDoReino(); else { SaiDoLago(); _rei.Foca(id); _i.NoReino(id); } _i.Atualiza(); }
        void SaiDoReino() { if (_rei.Foco == "") return; _rei.Solta(); _i.NoReino(""); _i.Atualiza(); }
        void VeCoracao(int i)
        {
            double max = _e.EscudoMax; if (!_e.VeAmizade(i)) return; var k = _e.D.reinos[i]; int c = _e.R.amigos[i].coracoes; _som.Circulo(); _i.Faixa(k.nome + ": " + c + (c > 1 ? " corações" : " coração") + " de amizade!", k.ajudas[c], CorDe(k.brilho)); if (!_b.Ativa) { _rei.Fogos(k.id, 6); if (_rei.Foco != "" && !_rei.Cerco) { _rei.Foca(k.id); _i.NoReino(k.id); } } Salva(); _i.Atualiza();
        }
        void RecebeCarga(int i, Vector2? onde)
        {
            var t = _e.RecebeCarrocas(i, Frag); if (t == null) return; _som.Compra(); var w = _rei.Recebida(i); var q = Tela(w); var p = onde ?? (w != Vector3.zero && q.z > 0 && q.x > 0 && q.x < _i.LivreParaTexto * 2 && q.y > 60 ? (Vector2)q : new Vector2(_i.LivreParaTexto, 260)); for (int k = 0; k < t.Count; k++) _i.Flutua(t[k], p + new Vector2(-50, -20 - k * 26), k > 0 ? Color.white : CorDe(_e.D.vilas[i].brilho), 20); Salva(); _i.Atualiza();
        }
        /// <summary>O dedo está em cima da torre ou do mago? Aí o toque é da torre, mesmo com um vilarejo atrás.</summary>
        bool NaTorre(Vector2 p) { var a = Tela(new Vector3(0, 0, 0)); var b = Tela(new Vector3(0, _m.TH + 5, 0)); var m = Tela(new Vector3(0, _m.TH, 0) + _m.Cam.transform.right * 4.4f); float r = Mathf.Abs(m.x - b.x); return Mathf.Abs(p.x - m.x + (m.x > b.x ? r : -r)) < r && p.y > b.y && p.y < a.y + r; }
        bool TocaReino(Vector2 p)
        {
            if (_rei.Foco != "") { if (_rei.Cerco) _rei.TocaOrbe(p, Tela); return true; } // perto do vilarejo, o toque não canaliza mana na torre
            for (int i = 0; i < _e.R.vilas.Count; i++) { if (!_rei.Carga(i, out var w)) continue; var a = w + Vector3.up * 4; float raio = Mathf.Max(34, Mathf.Abs(Tela(a + Vector3.up * 6).y - Tela(a).y)); if (Perto(a, p, raio) && !Tapado(w)) { RecebeCarga(i, p); return true; } }
            float agora = Time.unscaledTime, antes = _toqueReino; _toqueReino = agora; if (agora - antes < 0.6f || _m.Lago || _treino != null) return false; // no meio de uma sequência de toques, a câmera não sai do lugar
            if (TocaCasa(p)) return true;
            // todos os lugares do mapa dão zoom, abertos ou não; se dois estão perto do dedo, vale o mais próximo
            string qual = ""; float perto = 1e9f; foreach (var l in _c.A.lugares)
            {
                bool f = l.id == "fortaleza"; float alto = f ? 40 : 16, largo = f ? 18 : 15; var s = Tela(_rei.Em(l.id, 0, alto * 0.4f, 0)); if (s.z <= 0) continue; float w = Mathf.Max(44, Mathf.Abs(Tela(_rei.Em(l.id, largo, 4, 0)).x - s.x) + 12), h = Mathf.Max(38, Mathf.Abs(Tela(_rei.Em(l.id, 0, alto, 0)).y - Tela(_rei.Em(l.id, 0, 0, 0)).y) * 0.6f + 12); if (Mathf.Abs(s.x - p.x) > w || Mathf.Abs(s.y - p.y) > h) continue;
                bool ve = false; for (int k = 0; k < 9 && !ve; k++) ve = !Tapado(_rei.Em(l.id, (k % 3 - 1) * largo * 0.8f, (k / 3 * 0.45f + 0.1f) * alto, 0)); if (!ve) continue; float d = new Vector2((s.x - p.x) / w, (s.y - p.y) / h).sqrMagnitude; if (d < perto) { perto = d; qual = l.id; }
            }
            if (qual != "" && !NaTorre(p)) { _i.AbreReino(qual); VeLugar(qual); return true; }
            return false;
        }
        void PassoDoReino(float dt)
        {
            if (_rei.Foco != "" && (_b.Ativa || _treino != null || _m.Lago || !_i.VendoReino)) SaiDoReino(); _rei.Passo(dt, _t); if (_casa < 0 && _i.LugarVisto != _rei.Foco) _i.NoReino(_rei.Foco); _tReino += dt; if (_tReino < 1) return; _tReino = 0; _e.PassaReino(Dado); for (int i = 0; i < _e.D.reinos.Length; i++) VeCoracao(i);
            if (_b.Ativa || _rei.Cerco || _i.TemJanela || _treino != null) return; var r = _e.R;
            if (!r.visto && _e.ReinoAlcanca) { r.visto = true; _i.Faixa("Vilarejos na névoa", "Três vilarejos sumiram em volta da torre. O mago já pode restaurá-los em Atividades, Reino Vivo.", Azulado); }
            else if (!r.vistoReinos && _e.ReinosAbertos) { r.vistoReinos = true; _i.Faixa("Três reinos querem amizade", "Eles viram os vilarejos renascer. Veja em Atividades, Reino Vivo.", Amarelo); }
            else if (!r.vistoFortaleza && _e.FortalezaAberta) { r.vistoFortaleza = true; _i.Faixa("A Fortaleza Sombria", "Com a ajuda dos reinos, o mago já pode atacar o lugar de onde vem a névoa. Veja em Atividades, Reino Vivo.", Lilas); }
        }
    }
}
