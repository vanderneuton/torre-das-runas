using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas
{
    /// <summary>A batalha na tela: placa da horda, escudo, feitiços, vida dos inimigos, golpes dos chefes e a aba Batalha.</summary>
    public partial class Interface
    {
        public Batalha B; public Action<int> AoUsarFeitico, AoComprarFeitico, AoComprarArsenal; public Action AoEsperarNoite; public Func<bool> DaParaEsperar;
        /// <summary>Leva um ponto do jogo original (x, y, z) para a tela; z negativo quer dizer atrás da câmera.</summary>
        public Func<float, float, float, Vector3> Projeta; public Vector2 Ponteiro { get; private set; } public float Escala { get { return _escala; } }

        float _wl = 1, _hl = 1, _escala = 1; VisualElement _guerra, _barras, _placa, _escudo, _emblema, _escudoCheio, _magias, _faixa, _clarao; Label _placaTexto, _escudoTexto, _dica, _faixaTitulo, _faixaTexto; float _faixaT, _faixaDe = 5, _claraoA; bool _lutando; Color _claraoCor; string _magiasAssina = "", _emblemaDe = "";
        class Vida { public VisualElement R, Cheia; public bool Usada; public int Tipo = -1; } readonly List<Vida> _vidas = new List<Vida>();
        class Magia { public int I; public VisualElement R, Sombra; public Label Seg; } readonly List<Magia> _botoes = new List<Magia>();
        VisualElement _golpe, _anelGolpe; Label _golpeNome, _golpeNum; float _golpeK = 1, _golpeBate; DadoGolpe _golpeDe; readonly VisualElement[] _voa = new VisualElement[3]; readonly Vector2[] _voaP = new Vector2[3]; Vector2 _golpeP;

        static readonly Color Cheia = H("#8fe39a"), Media = H("#f2d35a"), Pouca = H("#ff7a6b"), DoChefe = H("#ff4f6d"), Lilas = H("#c79bff");
        static T Ignora<T>(T e) where T : VisualElement { e.pickingMode = PickingMode.Ignore; return e; }
        static void Ve(VisualElement e, bool sim) { e.style.display = sim ? DisplayStyle.Flex : DisplayStyle.None; }
        static string IconeDeBatalha(string t) { switch (t) { case "merchant": return "i_coin"; case "duel": return "i_sword"; case "carga": case "rajada": case "trans": return "i_orb"; case "cent": return "i_star"; case "afin": return "i_hand"; case "foco": return "i_target"; case "fervor": return "i_flame"; case "contr": return "b_at_contr"; case "alq": return "b_at_fr_vigor"; case "lib": return "b_at_lv_tratado"; case "gar": return "b_at_gar"; case "fish": return "b_peixe_azul"; case "well": return "i_coin"; case "cst": return "i_star"; case "dailyx": return "b_at_daily"; case "ritmo": return "i_note"; case "mem": case "trnesf": return "i_orb"; case "trndur": return "i_hourglass"; case "pet": case "porb": case "pcomet": case "paway": return "i_paw"; case "pfire": return "i_flame"; case "exp": return "i_bag"; case "dmg": return "i_sword"; case "wallx": return "i_shield"; case "lootx": case "awayloot": return "i_shard"; case "spellup": return "i_flame"; case "chain": return "i_chain"; case "sinf": return "i_note"; case "serie": return "i_banner"; case "bossdmg": return "i_skull"; case "armorclick": return "i_punho"; case "forja": return "n_anvilff7a9c"; case "fus": return "i_r2"; default: return "i_spark"; } }
        float LivreL { get { return _wl * (1 - Largura); } } float LivreA { get { return _hl * (1 - Altura); } }

        void MontaGuerra()
        {
            _clarao = Ignora(Solto(_raiz, 0, 0, 0, 0)); Ve(_clarao, false); _guerra = Ignora(Solto(_raiz, 0, 0, 0, 0)); Ve(_guerra, false); _barras = Ignora(Solto(_raiz, 0, 0, 0, 0)); _barras.RemoveFromHierarchy(); _raiz.Insert(1, _barras); // a vida dos inimigos fica atrás das moedas e dos botões
            // golpe do chefe: nome, quanto tempo falta e quantos toques
            _golpe = Ignora(Solto(_guerra, 0, 0, Livre, Livre)); _golpe.style.width = 240; _golpe.style.height = 170; _golpe.style.alignItems = Align.Center; var gn = Ignora(Caixa(new VisualElement(), H("#a5283c"), 10)); gn.style.paddingLeft = gn.style.paddingRight = 10; gn.style.height = 30; gn.style.justifyContent = Justify.Center; gn.Add(_golpeNome = Titulo("", 16, Color.white)); _golpe.Add(gn);
            _anelGolpe = Ignora(new VisualElement()); _anelGolpe.style.width = _anelGolpe.style.height = 92; _anelGolpe.style.marginTop = 4; _anelGolpe.style.alignItems = Align.Center; _anelGolpe.style.justifyContent = Justify.Center; _anelGolpe.generateVisualContent += PintaAnel; _anelGolpe.Add(_golpeNum = Titulo("", 34, Color.white)); _golpeNum.style.unityTextOutlineColor = Tinta; _golpeNum.style.unityTextOutlineWidth = 1.5f; _golpe.Add(_anelGolpe); Ve(_golpe, false);
            for (int i = 0; i < 3; i++) { _voa[i] = Icone("b_espada", 72, 0); _voa[i].style.position = Position.Absolute; Ve(_voa[i], false); _guerra.Add(_voa[i]); }
            // placa da horda e vida do escudo
            _placa = Ignora(Solto(_guerra, 0, 0, Livre, Livre)); _placa.style.width = 210; _placa.style.height = 98; Troca(_placa, "b_placa"); _placa.style.alignItems = Align.Center; _placa.style.paddingTop = 50; _placa.Add(_placaTexto = Titulo("", 20, Creme));
            _escudo = Ignora(Solto(_guerra, 0, 0, Livre, Livre)); _escudo.style.height = 52; _escudo.style.flexDirection = FlexDirection.Row; _escudo.style.alignItems = Align.Center; _emblema = Icone("b_escudo_cheio", 52, 0); var trilho = Ignora(Caixa(new VisualElement(), Tinta, 9)); trilho.style.height = 26; trilho.style.flexGrow = 1; trilho.style.marginLeft = -6; trilho.style.overflow = Overflow.Hidden; trilho.style.justifyContent = Justify.Center;
            _escudoCheio = Ignora(Solto(trilho, 0, 0, Livre, 0)); Raio(_escudoCheio, 6); trilho.Add(_escudoTexto = Titulo("", 14, Color.white)); _escudoTexto.style.unityTextAlign = TextAnchor.MiddleCenter; _escudoTexto.style.unityTextOutlineColor = Tinta; _escudoTexto.style.unityTextOutlineWidth = 0.6f; _escudo.Add(trilho); _escudo.Insert(0, _emblema);
            // feitiços aprendidos
            var baixo = Ignora(Solto(_guerra, 0, Livre, Livre, 0)); baixo.style.alignItems = Align.Center; _dica = Texto("Toque no chão para lançar", 15, Tinta); var cd = Ignora(Caixa(new VisualElement(), Ouro, 10)); cd.style.paddingLeft = cd.style.paddingRight = 12; cd.style.paddingTop = cd.style.paddingBottom = 4; cd.style.marginBottom = 8; cd.Add(_dica); baixo.Add(cd); _magias = Ignora(new VisualElement()); _magias.style.flexDirection = FlexDirection.Row; baixo.Add(_magias); _magias.userData = baixo; _dica.userData = cd;
            // resultado da horda
            _faixa = Ignora(Vidro(new VisualElement(), 20)); _faixa.style.position = Position.Absolute; _faixa.style.paddingLeft = _faixa.style.paddingRight = 20; _faixa.style.paddingTop = 7; _faixa.style.paddingBottom = 9; _faixa.Add(_faixaTitulo = Titulo("", 19, Ouro)); _faixa.Add(_faixaTexto = Texto("", 14, Creme)); _faixaTitulo.style.unityTextAlign = _faixaTexto.style.unityTextAlign = TextAnchor.MiddleCenter; _faixaTexto.style.marginTop = 2; Ve(_faixa, false); _raiz.Add(_faixa);
        }
        const float Livre = float.NaN; // lado da caixa sem posição fixa
        void PintaAnel(MeshGenerationContext c)
        {
            var p = c.painter2D; var m = new Vector2(46, 46); p.lineWidth = 13; p.strokeColor = Tinta; p.BeginPath(); p.Arc(m, 39, Angle.Degrees(0), Angle.Degrees(360)); p.Stroke(); p.lineWidth = 8; p.strokeColor = Ouro; p.BeginPath(); p.Arc(m, 39, Angle.Degrees(-90), Angle.Degrees(-90 + 360 * Mathf.Clamp01(_golpeK))); p.Stroke();
        }
        void LugarDaGuerra()
        {
            if (_guerra == null) return; float l = LivreL; var baixo = (VisualElement)_magias.userData; baixo.style.width = l; baixo.style.bottom = _hl * Altura + (_empe ? 8 : 16);
            if (_empe) { _placa.style.left = 6; _placa.style.top = 80; _placa.style.width = 168; _placa.style.height = 78; _placa.style.paddingTop = 40; _placaTexto.style.fontSize = 17; _escudo.style.left = 184; _escudo.style.top = 130; _escudo.style.width = 230; } else { _placa.style.left = 16; _placa.style.top = 80; _placa.style.width = 210; _placa.style.height = 98; _placa.style.paddingTop = 50; _placaTexto.style.fontSize = 20; _escudo.style.left = 16; _escudo.style.top = 184; _escudo.style.width = 250; }
            _faixaL = l; ArrumaFaixa();
        }

        // ---------- o que acontece ----------
        public void Clarao(Color c, float a) { if (Opc.calmo) return; _claraoCor = c; _claraoA = Mathf.Max(_claraoA, a); }
        float _faixaL = 400; // no começo da horda a faixa fica ao lado da placa e do escudo, sem tampar
        void ArrumaFaixa() { float x = _lutando && !_empe ? 292 : _gigVe && !_empe ? 290 : TemPlaca && !_empe ? 236 : 16, f = Mathf.Min(360, _faixaL - x - 16); _faixa.style.width = f; _faixa.style.left = Mathf.Max(x, (_faixaL - f) / 2); _faixa.style.top = _empe ? (TemPlaca || TemEtiqueta ? 204 : 126) + EspacoDoGigante : _dueloVisto ? LinhaDoMeio + 132 : LinhaDoMeio + 6; }
        public void Faixa(string titulo, string texto, Color cor) { _faixaTitulo.text = titulo; _faixaTitulo.style.color = cor; _faixaTexto.text = texto; _faixaT = _faixaDe = 5; ArrumaFaixa(); Ve(_faixa, true); }
        public void ComecaHorda(bool lua) { FechaVitoria(); Troca(_placa, lua ? "b_sangue" : "b_placa"); _placaTexto.text = "Horda " + _e.E.horda; _faixaT = 0; Ve(_faixa, false); if (lua) { Faixa("Lua de Sangue!", "Inimigos com mais vida e o dobro de Fragmentos.", DoChefe); _faixaT = 4; } }
        // posição presa à parte livre da tela, sempre ao alcance do dedo
        // as medidas da batalha são E vezes menores que o mundo
        Vector3 NoCampo(float x, float y, float z) { return Projeta(x * Mundo.E, y * Mundo.E, z * Mundo.E); }
        Vector2 Preso(float x, float y, float z) { var p = NoCampo(x, y, z); if (p.z < 0) { p.x = LivreL - p.x; p.y = LivreA; } return new Vector2(Mathf.Clamp(p.x, 46, LivreL - 46), Mathf.Clamp(p.y, _empe ? 262 : 215, Mathf.Max(263, LivreA - 112))); }
        public Vector2 LugarDoGolpe(Inimigo e) { return Preso((float)e.X, 5, (float)e.Z); }
        /// <summary>Toque durante o golpe de um chefe. Devolve se acertou o aviso ou uma peça no ar.</summary>
        public bool TocaGolpe(Vector2 p)
        {
            if (B.Golpe == null) return false; if (B.Golpe.toques > 0) { if (Vector2.Distance(p, _golpeP) > 80) return false; _golpeBate = 1; B.TocaGolpe(); return true; }
            int m = -1; float d = 56; for (int i = 0; i < B.Voadores.Count && i < 3; i++) { var v = B.Voadores[i]; if (!v.Vivo || v.T < 0) continue; float q = Vector2.Distance(p, _voaP[i]); if (q < d) { d = q; m = i; } } if (m < 0) return false; B.Defende(B.Voadores[m]); Flutua("Defendeu!", p, Verde, 22); return true;
        }
        /// <summary>O inimigo mais perto do dedo, se houver algum ao alcance.</summary>
        public Inimigo InimigoEm(Vector2 p)
        {
            Inimigo m = null; float md = 1e9f; foreach (var e in B.Inimigos) { if (!e.Vivo) continue; var q = NoCampo((float)e.X, e.F.voa ? 2.4f : 1.2f, (float)e.Z); float d = Vector2.Distance(p, new Vector2(q.x, q.y)), cabe = e.F.chefe ? 70 : 46; if (q.z > 0 && d < cabe && d < md) { md = d; m = e; } } return m;
        }

        // ---------- a cada quadro ----------
        Vida NovaVida() { var r = Ignora(Caixa(new VisualElement(), new Color(0.03f, 0.04f, 0.08f, 0.85f), 4)); r.style.position = Position.Absolute; r.style.borderLeftWidth = r.style.borderRightWidth = r.style.borderTopWidth = r.style.borderBottomWidth = 1.5f; r.style.overflow = Overflow.Hidden; var c = Ignora(new VisualElement()); c.style.height = Length.Percent(100); r.Add(c); _barras.Add(r); var v = new Vida { R = r, Cheia = c }; _vidas.Add(v); return v; }
        void PassoDaGuerra(float dt)
        {
            if (_claraoA > 0) { _claraoA = Mathf.Max(0, _claraoA - dt * 1.8f); _clarao.style.backgroundColor = new Color(_claraoCor.r, _claraoCor.g, _claraoCor.b, _claraoA); Ve(_clarao, _claraoA > 0); }
            if (_faixaT > 0) { _faixaT -= dt; _faixa.style.opacity = Mathf.Clamp01(_faixaT * 2); { float k = Volta(Mathf.Clamp01((_faixaDe - _faixaT) * 3.5f)); _faixa.style.scale = new Scale(new Vector3(Mathf.Max(0.05f, k), Mathf.Max(0.05f, k), 1)); } if (_faixaT <= 0) Ve(_faixa, false); }
            if (B == null) return; bool luta = B.Ativa; if (luta != _lutando) { _lutando = luta; Ve(_guerra, luta); Ve(_barras, luta); Ve(_cartaoCirculo, !luta); } if (!luta) return;
            // vida dos inimigos
            int n = 0; bool mini = _empe;
            foreach (var e in B.Inimigos)
            {
                var p = NoCampo((float)e.X, e.F.chefe ? 9 : e.F.voa ? 6.6f : e.F.grande > 1 ? 4.5f * (float)e.F.grande * 1.45f : 4.5f, (float)e.Z); if (p.z < 0) continue; var v = n < _vidas.Count ? _vidas[n] : NovaVida(); n++; int tipo = e.F.chefe ? 2 : mini ? 1 : 0; float w = tipo == 2 ? 100 : tipo == 1 ? 30 : 44, h = tipo == 2 ? 12 : tipo == 1 ? 7 : 8;
                if (v.Tipo != tipo) { v.Tipo = tipo; v.R.style.width = w; v.R.style.height = h; var b = tipo == 2 ? H("#ffd27a") : Tinta; v.R.style.borderLeftColor = v.R.style.borderRightColor = v.R.style.borderTopColor = v.R.style.borderBottomColor = b; } if (!v.Usada) { v.Usada = true; Ve(v.R, true); }
                float k = Mathf.Clamp01((float)(e.Vida / e.Max)); v.R.style.left = p.x - w / 2; v.R.style.top = p.y - h / 2 - (tipo == 2 ? 30 : tipo == 1 ? 11 : 17); v.Cheia.style.width = Length.Percent(k * 100); v.Cheia.style.backgroundColor = e.F.chefe ? DoChefe : e.Frio > 0 ? H("#5fd0ff") : k > 0.6f ? Cheia : k > 0.3f ? Media : Pouca;
            }
            for (; n < _vidas.Count; n++) if (_vidas[n].Usada) { _vidas[n].Usada = false; Ve(_vidas[n].R, false); }
            // escudo
            double max = _e.EscudoMax; float s = Mathf.Clamp01((float)(B.Escudo / max)); _escudoCheio.style.width = Length.Percent(s * 100); _escudoCheio.style.backgroundColor = Guerra.CorDoEscudo(s); _escudoTexto.text = Numeros.Fmt(Math.Max(0, Math.Ceiling(B.Escudo))) + " / " + Numeros.Fmt(max); string em = s > 0.6f ? "b_escudo_cheio" : s > 0.27f ? "b_escudo_meio" : "b_escudo_fraco"; if (em != _emblemaDe) { _emblemaDe = em; Troca(_emblema, em); }
            Magias(); GolpeNaTela(dt);
        }
        void Magias()
        {
            string s = ""; foreach (int l in _e.E.feiticos) s += l > 0 ? "1" : "0"; if (s != _magiasAssina)
            {
                _magiasAssina = s; _magias.Clear(); _botoes.Clear(); float t = _empe ? 58 : 64;
                for (int i = 0; i < _e.D.feiticos.Length; i++)
                {
                    if (_e.E.feiticos[i] < 1) continue; int k = i; var f = _e.D.feiticos[i]; var b = Caixa(new VisualElement(), H("#2a2350"), 14); b.style.width = b.style.height = t; b.style.marginLeft = b.style.marginRight = 4; b.style.alignItems = Align.Center; b.style.justifyContent = Justify.Center; b.style.overflow = Overflow.Hidden; b.Add(Icone(f.icone, t - 18, 0));
                    var so = Ignora(Solto(b, 0, Livre, 0, 0)); so.style.backgroundColor = new Color(0.03f, 0.03f, 0.08f, 0.72f); var seg = Titulo("", 20, Color.white); seg.style.position = Position.Absolute; seg.pickingMode = PickingMode.Ignore; b.Add(seg); var te = Ignora(Texto(f.tecla, 12, Creme)); te.style.position = Position.Absolute; te.style.left = 5; te.style.top = 2; b.Add(te); Clica(b, () => AoUsarFeitico?.Invoke(k)); _magias.Add(b); _botoes.Add(new Magia { I = i, R = b, Sombra = so, Seg = seg });
                }
            }
            bool mudo = _e.NoDesafio("silencio"); foreach (var b in _botoes) { b.R.style.opacity = mudo ? 0.4f : 1; double r = B.Pronto[b.I]; b.Sombra.style.height = Length.Percent(r > 0 ? Mathf.Clamp01((float)(r / _e.Recarga(b.I, _e.E.feiticos[b.I]))) * 100 : 0); b.Seg.text = r > 0 ? Math.Ceiling(r).ToString() : ""; var c = B.Mirando == b.I ? Ouro : Tinta; b.R.style.borderLeftColor = b.R.style.borderRightColor = b.R.style.borderTopColor = b.R.style.borderBottomColor = c; }
            _dica.text = mudo ? "Torre Silenciosa: sem feitiços" : "Toque no chão para lançar"; ((VisualElement)_dica.userData).style.visibility = mudo && _botoes.Count > 0 || B.Mirando >= 0 ? Visibility.Visible : Visibility.Hidden;
        }
        void GolpeNaTela(float dt)
        {
            var g = B.Golpe; if (g != _golpeDe) { _golpeDe = g; Ve(_golpe, g != null); foreach (var v in _voa) Ve(v, false); if (g != null) { _golpeNome.text = g.nome; Ve(_anelGolpe, g.toques > 0); if (g.voam > 0) foreach (var v in _voa) Troca(v, g.id == "espada" ? "b_espada" : "b_caveiras"); } } if (g == null) return;
            var e = B.Golpeador; _golpeP = Preso((float)e.X, g.toques > 0 ? 4 : 10, (float)e.Z); float x = Mathf.Clamp(_golpeP.x, 100, Mathf.Max(100, LivreL - 100)); _golpe.style.left = x - 120; _golpe.style.top = _golpeP.y - (g.toques > 0 ? 80 : 60); _golpeK = 1 - (float)(B.GolpeT / g.dura); _golpeBate = Mathf.Max(0, _golpeBate - dt * 6);
            if (g.toques > 0) { _golpeP.x = x; _golpeNum.text = B.GolpeFaltam.ToString(); _golpeNum.style.fontSize = 34 + 14 * _golpeBate; _anelGolpe.MarkDirtyRepaint(); return; }
            Vector2 a = Preso((float)e.X, 5, (float)e.Z), b = Preso(0, (float)B.SR * 0.55f, 0), d = b - a; float L = Mathf.Max(1, d.magnitude);
            for (int i = 0; i < 3; i++)
            {
                bool vivo = i < B.Voadores.Count && B.Voadores[i].Vivo && B.Voadores[i].T >= 0; Ve(_voa[i], vivo); if (!vivo) continue; var v = B.Voadores[i]; float k = (float)B.Caminho(v), q = k * k * (3 - 2 * k), arco = Mathf.Sin(k * Mathf.PI), lado = (float)v.Lado * 180;
                var p = new Vector2(a.x + d.x * q - d.y / L * arco * lado, a.y + d.y * q + d.x / L * arco * lado - arco * Mathf.Max(30, 150 - L * 0.5f)); p.x = Mathf.Clamp(p.x, 34, _wl - 34); p.y = Mathf.Max(_empe ? 150 : 100, p.y); _voaP[i] = p; _voa[i].style.left = p.x - 36; _voa[i].style.top = p.y - 36; _voa[i].style.rotate = new Rotate(Angle.Degrees(g.id == "espada" ? (float)v.T * 700 % 360 : Mathf.Sin((float)v.T * 9) * 12));
            }
        }

        // ---------- aba Batalha ----------
        string AssinaDaBatalha() { string s = _e.HordasAbertas ? "a" + _e.E.horda : "f"; foreach (int l in _e.E.feiticos) s += "," + l; foreach (int l in _e.E.arsenal) s += "," + l; foreach (int l in _e.E.pactos) s += "," + l; foreach (int l in _e.E.bestiario) s += "," + (l > 0 ? 1 : 0); return s + _e.E.serie + "." + _e.E.recorde + _e.Nivel("tregua") + _e.Tregua; }
        static string Pct(double v) { return Numeros.Inteiro(Math.Round(v * 100)) + "%"; }
        string Efeito(int i, int l)
        {
            string id = _e.D.feiticos[i].id; if (id == "cura") return "Conserta " + Pct(_e.Cura(l)); string s = "Dano " + Numeros.Fmt(_e.DanoDoFeitico(i, l)); return id == "cadeia" ? s + " em " + _e.Saltos(l) : s;
        }
        VisualElement Quadro(VisualElement pai, string titulo, Color cor) { var q = Caixa(new VisualElement(), cor, 12); q.style.paddingLeft = q.style.paddingRight = 10; q.style.paddingTop = q.style.paddingBottom = 6; q.style.marginBottom = 7; q.style.flexShrink = 0; if (titulo != "") q.Add(Titulo(titulo, 16, Ouro)); pai.Add(q); return q; }
        void Secao(string icone, string titulo) { var l = Linha(_lista.contentContainer); l.style.marginTop = 4; l.style.marginBottom = 5; l.style.flexShrink = 0; l.Add(Icone(icone, 32, 0)); var t = Titulo(titulo, 18, CremeClaro); t.style.marginLeft = 8; l.Add(t); }
        void Item(string icone, string cor, string nome, string nivel, string texto, Func<string> efeito, bool cheio, string acao, Func<double> custo, Action compra)
        {
            var c = CartaoDe(icone, Color.Lerp(H(cor), Tinta, 0.35f), out var corpo); _lista.Add(c); var a = Linha(corpo); a.style.justifyContent = Justify.SpaceBetween; a.style.alignItems = Align.FlexStart; var n = Titulo(nome, 16, Creme); n.style.flexShrink = 1; a.Add(n); var ni = Texto(nivel, 13, H("#a9e8ff")); ni.style.flexShrink = 0; ni.style.marginLeft = 8; a.Add(ni); corpo.Add(Texto(texto, 14, H("#dfeaf4"))); var ef = Texto("", 14, Ouro); ef.style.marginTop = 1; ef.style.marginBottom = 4; corpo.Add(ef); _vivos.Add(() => ef.text = efeito());
            if (cheio) { var m = Caixa(new VisualElement(), H("#2c6b52"), 12); m.style.alignSelf = Align.FlexEnd; m.style.paddingLeft = m.style.paddingRight = 14; m.style.height = AltoBotao; m.style.justifyContent = Justify.Center; m.Add(Titulo("Máximo", 16, Creme)); corpo.Add(m); }
            else { var b = Compra(corpo, "i_shard", () => acao + " " + Numeros.Fmt(custo()), () => _e.E.fragmentos >= custo(), compra); b.style.alignSelf = Align.FlexEnd; }
        }
        void MontaBatalha()
        {
            if (!_e.HordasAbertas) { var q = Quadro(_lista.contentContainer, "Hordas da Névoa", H("#5a2430")); var ic = Icone("i_ab_war", 96, 0); ic.style.alignSelf = Align.Center; q.Insert(0, ic); var tx = Texto("Abrem no Círculo Estelar 3. Os inimigos derrotados deixam Fragmentos, que compram feitiços e melhorias da torre.", 14, Creme); tx.style.marginTop = 6; q.Add(tx); return; }
            Opcoes(3, 60, "spells", "arm", "pact"); var h = Quadro(_lista.contentContainer, "", Cartao); h.style.paddingTop = 6; h.style.paddingBottom = 8; var l = Linha(h); l.Add(Titulo("Horda " + _e.E.horda, 23, CremeClaro)); var pn = Folga(new VisualElement(), 9, 2); pn.style.backgroundColor = Escura; Raio(pn, 9); pn.style.marginLeft = 9; var nv = Texto("", 13, Creme); pn.Add(nv); l.Add(pn); var tp = Titulo("", 15, H("#ffd9a0")); tp.style.marginTop = 0; tp.style.marginBottom = 5; h.Add(tp); _vivos.Add(() => { nv.text = "nível " + B.Nivel; tp.text = _tempoDaHorda; });
            var d = new VisualElement(); d.style.flexDirection = FlexDirection.Row; d.style.justifyContent = Justify.SpaceBetween; h.Add(d); var def = Lado(d, "Sua defesa", H("#1f5863")); Vale3(def, "i_orb", "Torre por segundo", () => Numeros.Fmt(_e.DanoDoRaio)); Vale3(def, "i_hand", "Cada toque seu", () => Numeros.Fmt(_e.DanoDoToque)); Vale3(def, "i_shield", "Escudo", () => Numeros.Fmt(_e.EscudoMax));
            var ini = Lado(d, "Inimigos", H("#8a2b3c")); Vale3(ini, "i_skull", "Quantos vêm", () => (B.QuantosVem(_e.E.horda) + (_e.E.horda % 5 == 0 ? 1 : 0)).ToString()); Vale3(ini, "i_heart", "Vida de cada", () => Numeros.Fmt(Batalha.VidaBase(B.Nivel) * _e.PactoVida)); Vale3(ini, "i_sword", "Dano por segundo", () => Numeros.Fmt(B.DanoDo(_e.D.inimigos[0])));
            int nb = (_e.E.horda + 4) / 5 * 5; var ch = Linha(Caixa(new VisualElement(), H("#c22f4c"), 12)); var cf = ch.parent; cf.style.marginTop = 6; cf.style.paddingLeft = 8; cf.style.paddingTop = cf.style.paddingBottom = 2; h.Add(cf); ch.Add(Icone(nb % 25 == 0 ? "b_lich" : "b_chefe", 40, 0)); var ct = new VisualElement(); ct.style.marginLeft = 10; ct.style.flexShrink = 1; ch.Add(ct); ct.Add(Texto(nb == _e.E.horda ? "Chefe nesta horda" : "Chefe na horda " + nb, 14, H("#ffe0d8"))); ct.Add(Titulo(B.ChefeDa(nb).nome, 18, CremeClaro));
            var tr = new VisualElement(); tr.style.flexDirection = FlexDirection.Row; tr.style.justifyContent = Justify.SpaceBetween; tr.style.marginTop = 6; h.Add(tr); Terco(tr, "i_shard", () => Numeros.Fmt(_e.E.fragmentos), "Fragmentos"); Terco(tr, "i_bag", () => "×" + Numeros.Fmt2(_e.PactoSaque), "Recompensa"); Terco(tr, "i_crown", () => _e.E.recorde.ToString(), "Recorde");
            if (_e.E.serie > 0) { var se = Centro(Texto("Série de " + Quantas(_e.E.serie, "vitória", "vitórias") + ": +" + Pct(_e.MultSerie - 1) + " de mana", 14, Creme)); se.style.marginTop = 8; h.Add(se); }
            var es = Meio(Caixa(new VisualElement(), Rosa, 12)); es.style.minHeight = 38; es.style.marginTop = 7; es.style.flexShrink = 0; es.Add(Titulo(_e.Tregua ? "Chamar a horda" : "Esperar até a noite", 18, Tinta)); Clica(es, () => AoEsperarNoite?.Invoke()); h.Add(es); _vivos.Add(() => es.style.opacity = DaParaEsperar != null && DaParaEsperar() ? 1 : 0.45f);
            if (_e.Nivel("tregua") > 0) { var tg = Meio(Caixa(new VisualElement(), _e.Tregua ? Ouro : H("#a04a58"), 12)); tg.style.minHeight = AltoBotao; tg.style.marginTop = 6; tg.Add(Titulo(_e.Tregua ? "Trégua da Lua: ligada" : "Trégua da Lua: desligada", 16, _e.Tregua ? Tinta : CremeClaro)); Clica(tg, () => { AoMudarTregua?.Invoke(); Atualiza(); }); h.Add(tg); var tx = Centro(Texto(_e.Tregua ? "A horda só vem quando você chamar." : "As hordas vêm toda noite.", 13, Creme)); tx.style.marginTop = 5; h.Add(tx); }
            MontaBestiario();
        }
        string _tempoDaHorda = "";
        VisualElement Lado(VisualElement pai, string nome, Color cor) { var q = Folga(Caixa(new VisualElement(), cor, 12), 9, 8); q.style.width = Length.Percent(49); q.style.flexShrink = 0; q.Add(Titulo(nome, 16, CremeClaro)); pai.Add(q); return q; }
        void Vale3(VisualElement pai, string icone, string nome, Func<string> valor) { var l = Linha(pai); l.style.marginTop = 3; l.Add(Icone(icone, 26, 0)); var t = new VisualElement(); t.style.marginLeft = 7; t.style.flexShrink = 1; l.Add(t); t.Add(Texto(nome, 12, H("#f3e2dc"))); var v = Titulo("", 16, Color.white); t.Add(v); _vivos.Add(() => v.text = valor()); }
        void Terco(VisualElement pai, string icone, Func<string> valor, string nome) { var q = Folga(Meio(Caixa(new VisualElement(), Escura, 12)), 3, 3); q.style.width = Length.Percent(32); q.style.flexShrink = 0; q.Add(Icone(icone, 26, 0)); var v = Titulo("", 17, CremeClaro); v.style.marginTop = 0; q.Add(v); q.Add(Texto(nome, 12, Creme)); pai.Add(q); _vivos.Add(() => v.text = valor()); }
        void MontaFeiticos()
        {
            for (int i = 0; i < _e.D.feiticos.Length; i++) { int k = i, l = _e.E.feiticos[i]; var f = _e.D.feiticos[i]; bool cheio = _e.FeiticoCheio(i); Item(f.icone, f.cor, f.nome, l > 0 ? "nível " + l + " de " + f.max : "", f.texto, () => l < 1 ? Efeito(k, 1) + " · recarga " + Math.Round(_e.Recarga(k, 1)) + "s" : Efeito(k, l) + (cheio ? "" : ", depois " + Efeito(k, l + 1).Replace("Dano ", "").Replace("Conserta ", "")), cheio, l > 0 ? "Melhorar" : "Aprender", () => _e.CustoFeitico(k), () => AoComprarFeitico?.Invoke(k)); }
        }
        void MontaArsenal()
        {
            for (int i = 0; i < _e.D.arsenal.Length; i++) { int k = i, l = _e.E.arsenal[i]; var a = _e.D.arsenal[i]; bool cheio = _e.ArsenalCheio(i); Item(a.icone, a.cor, a.nome, l > 0 ? "nível " + l + (a.max > 0 ? " de " + a.max : "") : "", a.texto, () => a.mostra + " +" + Pct(_e.Arsenal(k, l)) + (cheio ? "" : ", depois +" + Pct(_e.Arsenal(k, l + 1))), cheio, "Melhorar", () => _e.CustoArsenal(k), () => AoComprarArsenal?.Invoke(k)); }
        }
    }
}
