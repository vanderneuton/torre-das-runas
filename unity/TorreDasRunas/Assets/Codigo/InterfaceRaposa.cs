using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A aba Mascote: retrato, nome, comida, carinho, bônus, expedições e evoluções da raposa.</summary>
    public partial class Interface
    {
        public Action AoAlimentar, AoAfagar; public Action<DadoViagem> AoViajar; public Func<double> Relogio = () => 0; public Func<bool> TemBolha = () => false; public Func<double> FragmentosPorAbate = () => 0;
        VisualElement _pontoPet; static readonly Color Xp = H("#ffd23e"), Claro = H("#dfeaf4");
        class Coracao { public VisualElement E; public Vector2 P; public float T = 9; } readonly Coracao[] _cor = new Coracao[6]; int _ci;

        string AssinaDaRaposa() { return _e.Estagio + "," + _e.NivelRaposa + "," + _e.Raposa.viagem + _e.Voltou(Relogio()) + _e.MaxRefeicoes; }
        static string Minutos(double seg) { long m = (long)Math.Ceiling(seg / 60 - 1e-9); return m < 60 ? m + "min" : m % 60 == 0 ? m / 60 + "h" : m / 60 + "h " + m % 60 + "min"; }
        // raios de sol atrás do retrato
        static void Raios(VisualElement e, Color cor) { e.generateVisualContent += c => { var r = c.visualElement.contentRect; var p = c.painter2D; var m = r.center; float l = Mathf.Max(r.width, r.height); p.fillColor = cor; for (int i = 0; i < 12; i++) { float a = i * Mathf.PI / 6, b = a + Mathf.PI / 12; p.BeginPath(); p.MoveTo(m); p.LineTo(m + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * l); p.LineTo(m + new Vector2(Mathf.Cos(b), Mathf.Sin(b)) * l); p.ClosePath(); p.Fill(); } }; }
        VisualElement Trilho(VisualElement pai, Color cor) { var t = Caixa(new VisualElement(), Tinta, 6); t.style.height = 13; t.style.flexShrink = 0; var c = new VisualElement(); c.style.height = Length.Percent(100); c.style.backgroundColor = cor; Raio(c, 4); t.Add(c); pai.Add(t); return c; }
        VisualElement Botao2(VisualElement pai, Func<string> s, Func<bool> pode, Color cor, Action a) { var b = Caixa(new VisualElement(), cor, 12); b.style.minHeight = AltoBotao; b.style.paddingLeft = b.style.paddingRight = 12; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.style.flexShrink = 0; b.style.alignSelf = Align.FlexEnd; var l = Titulo("", 15, LetraDe(cor)); b.Add(l); Relevo(b); pai.Add(b); Clica(b, a); _vivos.Add(() => { l.text = s(); b.style.backgroundColor = pode() ? cor : Apagado; }); return b; }
        void Etiqueta(VisualElement pai, string s) { var e = Ignora(Solto(pai, 8, 8, Livre, Livre)); e.style.backgroundColor = Tinta; Raio(e, 10); e.style.paddingLeft = e.style.paddingRight = 10; e.style.paddingTop = e.style.paddingBottom = 3; e.Add(Titulo(s, 16, Creme)); }

        void MontaRaposa()
        {
            Opcoes(2, 60, "pexp", "evo"); int st = _e.Estagio, lv = _e.NivelRaposa; var d = _e.D.raposas[st]; bool ovo = st == 0; var c = Caixa(new VisualElement(), Cartao, 14); c.style.overflow = Overflow.Hidden; c.style.flexShrink = 0; c.style.marginBottom = 9; _lista.Add(c);
            var q = new VisualElement(); q.style.height = 204; q.style.flexShrink = 0; q.style.backgroundColor = H("#2f7f8a"); q.style.alignItems = Align.Center; q.style.justifyContent = Justify.Center; q.style.borderBottomWidth = 2; q.style.borderBottomColor = Tinta; q.style.overflow = Overflow.Hidden; Raios(q, H("#53949b")); MontaPetVivo(q, 190); Etiqueta(q, "Nível " + lv); c.Add(q);
            var t = new VisualElement(); t.style.paddingLeft = t.style.paddingRight = 12; t.style.paddingTop = 8; t.style.paddingBottom = 12; c.Add(t); var nome = Titulo("", 22, Creme); t.Add(nome); var tipo = Texto("", 14, Creme); t.Add(tipo); string caudas = ovo ? "Ainda no ovo" : d.caudas + (d.caudas == 1 ? " cauda" : " caudas");
            var lx = Linha(t); lx.style.justifyContent = Justify.SpaceBetween; lx.style.marginTop = 6; lx.style.marginBottom = 4; lx.Add(Texto("Experiência", 14, Creme)); var xp = Texto("", 14, Creme); lx.Add(xp); var cheia = Trilho(t, Xp);
            if (!ovo)
            {
                var ln = Linha(t); ln.style.marginTop = 10; ln.Add(Texto("Nome", 14, Creme)); var campo = new TextField { maxLength = 16, value = _e.Raposa.nome }; campo.style.flexGrow = 1; campo.style.marginLeft = 10; campo.style.marginRight = campo.style.marginTop = campo.style.marginBottom = 0; campo.style.height = 38; campo.style.fontSize = 16; ln.Add(campo);
                var dentro = campo.Q("unity-text-input"); if (dentro != null) { Caixa(dentro, Escura, 10); dentro.style.color = Creme; dentro.style.paddingLeft = 10; dentro.style.unityTextAlign = TextAnchor.MiddleLeft; } campo.RegisterValueChangedCallback(ev => _e.Raposa.nome = (ev.newValue ?? "").Replace("<", "").Replace(">", "").Trim());
            }
            _vivos.Add(() => { string n = _e.Raposa.nome; nome.text = n != "" ? n : d.nome; tipo.text = (n != "" ? d.nome + " · " : "") + caudas; double a = Economia.XpDoNivel(lv), b = Economia.XpDoNivel(lv + 1); xp.text = lv >= Economia.NivelMaxRaposa ? "Nível máximo" : Numeros.Fmt(_e.Raposa.xp - a) + " de " + Numeros.Fmt(b - a); cheia.style.width = Length.Percent(lv >= Economia.NivelMaxRaposa ? 100 : Mathf.Clamp01((float)((_e.Raposa.xp - a) / (b - a))) * 100); });

            // comida: volta uma a cada meia hora
            var co = CartaoDe("i_meat", H("#a8543a"), out var corpo); _lista.Add(co); corpo.Add(Titulo("Comida", 17, Creme)); var cx = Texto("", 14, Claro); corpo.Add(cx); var lr = Linha(corpo); lr.style.marginTop = 3; lr.style.marginBottom = 5; int max = _e.MaxRefeicoes; var pontos = new VisualElement[max]; for (int i = 0; i < max; i++) { var p = Caixa(new VisualElement(), Tinta, 4); p.style.width = 15; p.style.height = 14; p.style.marginRight = 2; p.style.borderBottomWidth = 2; p.style.flexShrink = 0; lr.Add(p); pontos[i] = p; } var prox = Texto("", 13, Claro); prox.style.marginLeft = 6; prox.style.flexShrink = 1; lr.Add(prox);
            Compra(corpo, "i_mana", () => "Alimentar " + Numeros.Fmt(_e.CustoRefeicao), () => _e.Refeicoes(Relogio()) > 0 && _e.E.mana >= _e.CustoRefeicao, () => { if (_e.Refeicoes(Relogio()) > 0 && _e.E.mana >= _e.CustoRefeicao) ComePet(); AoAlimentar?.Invoke(); }).style.alignSelf = Align.FlexEnd;
            _vivos.Add(() => { double g = Relogio(); int n = _e.Refeicoes(g); cx.text = "+" + Numeros.Fmt(_e.XpRefeicao) + " de experiência"; for (int i = 0; i < max; i++) pontos[i].style.backgroundColor = i < n ? Xp : Tinta; prox.text = n >= max ? "Refeições cheias" : "Mais uma em " + Numeros.Tempo(Math.Max(1, Economia.RefeicaoCada - (g - _e.Raposa.refeicaoEm))); });

            // carinho, bolha de mana ou os achados da expedição
            var ca = CartaoDe("i_carinho", H("#b23a68"), out corpo); _lista.Add(ca); var ct = Titulo("", 17, Creme); corpo.Add(ct); var cs = Texto("", 14, Claro); cs.style.marginBottom = 8; corpo.Add(cs); Func<bool> volta = () => _e.Voltou(Relogio()), fora = () => _e.EmViagem && !volta();
            Botao2(corpo, () => volta() ? "Receber os achados" : fora() ? "Em expedição" : TemBolha() ? "Pegar a bolha" : ovo ? "Aquecer" : _e.EsperaCarinho(Relogio()) > 0 ? "Espere " + Math.Ceiling(_e.EsperaCarinho(Relogio())) + " s" : "Fazer carinho", () => volta() || (!fora() && (TemBolha() || ovo || _e.EsperaCarinho(Relogio()) <= 0)), H("#ff9ac0"), () => { if (fora()) return; AlegraPet(); AoAfagar?.Invoke(); });
            _vivos.Add(() => { bool v = volta(), f = fora(), b = TemBolha(); ct.text = v ? "Voltou da expedição!" : b ? "Bolha de mana" : ovo ? "Aquecer o ovo" : "Carinho"; cs.text = v ? "Veja o que a raposa trouxe." : f ? "A raposa está fora da torre." : b ? "A raposa achou mana para você." : "+" + (ovo ? 2 : 10) + " de experiência"; });

            Secao("i_paw", "Bônus da raposa"); var g2 = Grade(); Bonus(g2, "i_mana", "+" + lv + "%", "de produção"); Bonus(g2, "i_hand", "+" + 2 * lv + "%", "de mana por toque"); if (st >= 5) Bonus(g2, "i_spark", "×2", "em toda a produção");
        }
        void MontaExpedicoes()
        {
            bool ovo = _e.Estagio == 0; if (ovo) { var tx = Texto("Quando o ovo chocar, a raposa vai poder explorar o mundo e trazer mana, Fragmentos e runas.", 14, Creme); tx.style.marginBottom = 8; _lista.Add(tx); } else foreach (var v in _e.D.viagens) MontaViagem(v);
        }
        void MontaEvolucoes()
        {
            int st = _e.Estagio; VisualElement corpo; for (int i = 0; i < _e.D.raposas.Length; i++)
            {
                var r = _e.D.raposas[i]; bool segredo = i > st + 1; var k = CartaoDe("b_raposa_" + i, i == st ? H("#2f7f8a") : i < st ? H("#4a6a52") : Escura, out corpo); _lista.Add(k); var li = Linha(corpo); li.style.justifyContent = Justify.SpaceBetween; var n = Titulo(segredo ? "???" : r.nome, 17, Creme); n.style.flexShrink = 1; li.Add(n); var q2 = Texto(i == st ? "Agora" : "Nível " + r.nivel, 13, i == st ? Ouro : H("#a9e8ff")); q2.style.flexShrink = 0; q2.style.marginLeft = 8; li.Add(q2);
                corpo.Add(Texto(segredo ? "Ainda é segredo" : i == 0 ? "Toque na torre e aqueça o ovo para chocar." : r.texto, 14, Claro)); if (segredo) k[0][0].style.unityBackgroundImageTintColor = new Color(0.04f, 0.05f, 0.1f, 1);
            }
        }
        void Bonus(VisualElement pai, string icone, string vale, string texto) { var b = Caixa(new VisualElement(), Cartao, 12); b.style.width = Length.Percent(48.5f); b.style.marginBottom = 9; b.style.flexDirection = FlexDirection.Row; b.style.alignItems = Align.Center; b.style.paddingTop = b.style.paddingBottom = 4; b.style.paddingRight = 6; b.Add(Icone(icone, 32, 6)); var t = new VisualElement(); t.style.flexGrow = 1; t.style.flexShrink = 1; t.style.flexBasis = 0; t.Add(Titulo(vale, 20, H("#8fe39a"))); t.Add(Texto(texto, 13, Claro)); b.Add(t); pai.Add(b); }
        void MontaViagem(DadoViagem v)
        {
            bool minha = _e.Raposa.viagem == v.id, voltou = minha && _e.Voltou(Relogio()), fecha = !minha && !_e.ViagemAberta(v); var c = CartaoDe("b_viagem_" + v.id, fecha ? Escura : H(v.cor), out var corpo); _lista.Add(c); if (fecha) c.style.opacity = 0.8f; var l = Linha(corpo); l.style.justifyContent = Justify.SpaceBetween; var n = Titulo(v.nome, 17, Creme); n.style.flexShrink = 1; l.Add(n); var m = Texto(Minutos(_e.DuraViagem(v)), 13, H("#a9e8ff")); m.style.marginLeft = 8; m.style.flexShrink = 0; l.Add(m);
            if (fecha) { corpo.Add(Texto("Abre com a raposa no nível " + v.nivel + ". A sua está no nível " + _e.NivelRaposa + ".", 14, Claro)); return; }
            var f = Fila(corpo); f.style.marginTop = 4; f.style.marginBottom = 6; var r = _e.Raposa; Func<double[]> traz = () => minha ? new[] { r.trazMana, r.trazXp, r.trazFragmentos, r.trazRunas } : _e.TrazDaViagem(v, FragmentosPorAbate()); var t0 = traz(); string[] ic = { "i_mana", "i_paw", "i_shard", "i_rune" }; var fichas = new Label[4]; for (int i = 0; i < 4; i++) if (t0[i] > 0) { var x = Linha(f); x.style.marginRight = 10; x.Add(Icone(ic[i], 20, 0)); fichas[i] = Texto("", 14, Creme); fichas[i].style.marginLeft = 4; x.Add(fichas[i]); }
            _vivos.Add(() => { var t = traz(); for (int i = 0; i < 4; i++) if (fichas[i] != null) fichas[i].text = Numeros.Fmt(t[i]) + (i == 1 ? " xp" : ""); });
            if (voltou) { corpo.Add(Texto("Ela voltou com uma bolsa cheia!", 14, Ouro)); Botao2(corpo, () => "Receber", () => true, Botao, () => AoAfagar?.Invoke()); }
            else if (minha) { var cheia = Trilho(corpo, Verde); var falta = Texto("", 14, Ouro); falta.style.marginTop = 4; corpo.Add(falta); _vivos.Add(() => { double s = Math.Max(0, r.viagemFim - Relogio()); cheia.style.width = Length.Percent(Mathf.Clamp01(1 - (float)(s / Math.Max(1, r.viagemDura))) * 100); falta.text = "Volta em " + Numeros.Tempo(s); }); }
            else Botao2(corpo, () => _e.EmViagem ? "Raposa ocupada" : "Explorar", () => !_e.EmViagem, Botao, () => { if (!_e.EmViagem) AoViajar?.Invoke(v); });
        }

        // corações que sobem quando ela ganha carinho
        public void Coracoes(Vector2 p) { for (int i = 0; i < 3; i++) { var c = _cor[_ci++ % _cor.Length] ?? (_cor[(_ci - 1) % _cor.Length] = NovoCoracao()); c.T = -0.12f * i; c.P = p + new Vector2((i - 1) * 22, -i * 5); } }
        Coracao NovoCoracao() { var e = Icone("i_carinho", 30, 0); e.style.position = Position.Absolute; Ve(e, false); _flutua.Add(e); return new Coracao { E = e }; }
        void PassoDaRaposa(float dt)
        {
            MexePet(dt);
            foreach (var c in _cor) { if (c == null || c.T > 1) continue; c.T += dt / 1.1f; Ve(c.E, c.T >= 0 && c.T < 1); if (c.T < 0) continue; float k = Mathf.Clamp01(c.T), g = Mathf.Min(1, k * 6); c.E.style.left = c.P.x - 15 + Mathf.Sin(k * 7) * 5; c.E.style.top = c.P.y - 15 - 58 * k; c.E.style.opacity = Mathf.Min(1, (1 - k) * 2.5f); c.E.style.scale = new Scale(new Vector3(g, g, 1)); }
        }
    }
}
