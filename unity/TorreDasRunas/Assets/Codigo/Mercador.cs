using System;
using System.Collections.Generic;

namespace TorreDasRunas
{
    [Serializable] public class DadoOferta { public string id, nome, texto; public bool rara; }

    /// <summary>As ofertas do Mercador Viajante, com os mesmos preços do jogo original.</summary>
    public partial class Economia
    {
        /// <summary>3 ofertas comuns e, às vezes, uma rara.</summary>
        public List<DadoOferta> SorteiaOfertas(Func<double> sorte)
        {
            var comuns = new List<string>(); var raras = new List<string>(); foreach (var o in D.ofertas) (o.rara ? raras : comuns).Add(o.id); var pega = new List<string>();
            while (pega.Count < 3) { int i = (int)Math.Floor(sorte() * comuns.Count); pega.Add(comuns[i]); comuns.RemoveAt(i); } if (sorte() < (Tem("fregues") ? 0.35 : 0.25)) pega.Add(raras[(int)Math.Floor(sorte() * raras.Count)]);
            var l = new List<DadoOferta>(); foreach (var o in D.ofertas) if (pega.Contains(o.id)) l.Add(o); return l;
        }
        /// <summary>Segundos até o mercador voltar.</summary>
        public double VoltaDoMercador(double sorte) { return (240 + sorte * 180) * (Tem("fregues") ? 0.6 : 1); }
        int MaisAvancado { get { for (int i = E.familiares.Length - 1; i >= 0; i--) if (E.familiares[i] > 0) return i; return -1; } }
        double FragmentosDoSaco { get { return 15 + 4 * E.recorde; } }
        double Base { get { return Math.Max(ManaPorSegundo, 1); } }
        public static bool CustaFragmentos(string id) { return id == "reliq" || id == "garrafa" || id == "mapa"; }
        public double CustoOferta(string id)
        {
            switch (id)
            {
                case "pocao": return Math.Max(Base * 300, 500); case "saco": case "ampulheta": return Math.Max(Base * 600, 1000); case "reliq": return 60 + 12 * E.recorde; case "garrafa": return 40 + 8 * E.recorde; case "mapa": return 150 + 25 * E.recorde;
                default: int i = MaisAvancado; return i < 0 ? 1e300 : Math.Max(1, Custo(i, 1) * 0.5);
            }
        }
        public string TextoOferta(DadoOferta o) { if (o.id == "saco") return "+" + Numeros.Fmt(FragmentosDoSaco) + " Fragmentos"; if (o.id == "pergaminho") { int i = MaisAvancado; return "+1 " + (i < 0 ? "familiar" : D.familiares[i].nome) + " pela metade do preço"; } return o.texto; }
        /// <summary>Se a oferta serve agora (a poção espera o bônus que já está valendo, a nuvem espera a chuva passar).</summary>
        public bool OfertaServe(string id) { return id == "pocao" ? E.furiaFalta <= 0 : id == "garrafa" ? ChuvaFalta <= 0 : id != "pergaminho" || MaisAvancado >= 0; }
        public bool PodeComprarOferta(string id) { return OfertaServe(id) && (CustaFragmentos(id) ? E.fragmentos : E.mana) >= CustoOferta(id); }
        /// <summary>Compra a oferta e devolve o que veio dela, para mostrar na tela; vazio se não deu para comprar.</summary>
        public string CompraOferta(string id, Func<double> sorte)
        {
            if (!PodeComprarOferta(id)) return ""; double c = CustoOferta(id), m = Base; if (CustaFragmentos(id)) E.fragmentos -= c; else E.mana -= c; E.ofertas++; Fez("mer", 1);
            switch (id)
            {
                case "pocao": E.furia = 3; E.furiaFalta = E.furiaDura = 180; E.pocao = true; return "Produção ×3 por 3 minutos";
                case "saco": E.fragmentos += FragmentosDoSaco; return "+" + Numeros.Fmt(FragmentosDoSaco) + " Fragmentos";
                case "ampulheta": Ganhar(m * 1800); return "+" + Numeros.Fmt(m * 1800) + " de mana";
                case "garrafa": ComecaChuva(); return "Chuva de Mana!";
                case "pergaminho": int i = MaisAvancado; E.familiares[i]++; Fez("buy", 1); return "+1 " + D.familiares[i].nome;
                default: int q = AchaReliquia(id == "mapa", sorte, out var rar); E.reliquiaNova = true; return D.reliquias[q].nome + " +" + rar.niveis;
            }
        }
    }
}
