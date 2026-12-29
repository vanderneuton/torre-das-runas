// Faz no C# do Unity as mesmas contas que conferir-contas.js tirou do jogo original e compara uma por uma.
using System; using System.Collections.Generic; using System.IO; using System.Text.Json; using TorreDasRunas;
var op = new JsonSerializerOptions { IncludeFields = true, NumberHandling = System.Text.Json.Serialization.JsonNumberHandling.AllowNamedFloatingPointLiterals }; var dados = JsonSerializer.Deserialize<Dados>(File.ReadAllText(args[0]), op); using var doc = JsonDocument.Parse(File.ReadAllText(args[1])); int n = 0, ruins = 0;
void V(string o, double a, double b) { n++; if (Math.Abs(a - b) > (o[0] == 'b' ? 1e-6 : 1e-9) * Math.Max(1, Math.Abs(b))) { if (ruins++ < 25) Console.WriteLine($"DIFERENTE {o}: Unity {a:R}, jogo {b:R}"); } }
void T(string o, string a, string b) { n++; if (a != b) { if (ruins++ < 25) Console.WriteLine($"DIFERENTE {o}: Unity \"{a}\", jogo \"{b}\""); } }
int k = 0; foreach (var c in doc.RootElement.GetProperty("casos").EnumerateArray())
{
    var e = new Economia(dados, c.GetProperty("s").Deserialize<Estado>(op)); double D(string x) => c.GetProperty(x).GetDouble(); string o = "caso " + k++;
    V(o + " círculo", e.Circulo, D("fi")); V(o + " mana por segundo", e.ManaPorSegundo, D("mps")); V(o + " mana por toque", e.ManaPorToque, D("mpc")); V(o + " runas", e.RunasAoDespertar, D("runas"));
    for (int i = 0; i < dados.familiares.Length; i++) { var f = c.GetProperty("fam")[i]; string q = o + " " + dados.familiares[i].id; V(q + " cada", e.ManaDe(i), f[0].GetDouble()); V(q + " custo 1", e.Custo(i, 1), f[1].GetDouble()); V(q + " custo 10", e.Custo(i, 10), f[2].GetDouble()); V(q + " máximo", e.Maximo(i), f[3].GetDouble()); V(q + " aberto", e.Aberto(i) ? 1 : 0, f[4].GetDouble()); }
    for (int i = 0; i < dados.melhorias.Length; i++) { var m = c.GetProperty("mel")[i]; V(o + " " + dados.melhorias[i].id + " custo", e.Custo(dados.melhorias[i]), m[0].GetDouble()); V(o + " " + dados.melhorias[i].id + " liberada", e.Liberada(dados.melhorias[i]) ? 1 : 0, m[1].GetDouble()); }
}
k = 0; foreach (var c in doc.RootElement.GetProperty("casos").EnumerateArray())
{
    var e = new Economia(dados, c.GetProperty("s").Deserialize<Estado>(op)); var b = new Batalha(e); string o = "caso " + k++; int i = 0; foreach (var (q, v) in new[] { ("dano da torre", e.DanoDaTorre), ("dano do raio", e.DanoDoRaio), ("dano dos feitiços", e.DanoDosFeiticos), ("dano do toque", e.DanoDoToque), ("escudo", e.EscudoMax), ("saque", e.Saque), ("lentidão", e.Lentidao), ("pulos", e.PulosPorSegundo), ("nível", b.Nivel), ("próxima horda", b.Proxima(e.E.horda)), ("dano do inimigo", b.DanoDo(dados.inimigos[0])), ("hordas abertas", e.HordasAbertas ? 1 : 0) }) V(o + " " + q, v, c.GetProperty("bat")[i++].GetDouble());
    for (i = 0; i < dados.arsenal.Length; i++) V(o + " custo " + dados.arsenal[i].id, e.CustoArsenal(i), c.GetProperty("ars")[i].GetDouble());
    for (i = 0; i < dados.feiticos.Length; i++) { var f = c.GetProperty("fei")[i]; int lv = e.E.feiticos[i]; string id = dados.feiticos[i].id; V(o + " custo " + id, e.CustoFeitico(i), f[0].GetDouble()); V(o + " recarga " + id, e.Recarga(i, lv), f[1].GetDouble()); if (lv > 0) V(o + " força " + id, id == "cura" ? e.Cura(lv) : id == "cadeia" ? e.Saltos(lv) : id == "vento" ? e.Empurrao(lv) : e.Congela, f[2].GetDouble()); }
}
Console.WriteLine($"contas soltas: {n - ruins} de {n}"); k = 0; int vitorias = 0; foreach (var c in doc.RootElement.GetProperty("batalhas").EnumerateArray())
{
    var e = new Economia(dados, c.GetProperty("entra").Deserialize<Estado>(op)); double fix = c.GetProperty("fix").GetDouble(); var b = new Batalha(e) { Sorte = () => fix }; int kk = k++; string o = $"batalha {kk} (horda {e.E.horda})"; b.Comeca();
    var fila = (Queue<DadoInimigo>)typeof(Batalha).GetField("_fila", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance).GetValue(b); fila.Clear(); foreach (var t in c.GetProperty("tipos").EnumerateArray()) fila.Enqueue(dados.inimigos[t.GetInt32()]);
    var notas = c.GetProperty("notas"); int p = 0, q = 0, antes = ruins; double dt = 1.0 / 30, mana = 0;
    for (; p < 5400 && b.Ativa; p++)
    {
        b.Passo(dt); if (!b.Ativa) break;
        if (kk % 2 == 1 && p % 15 == 7) { int f = p / 15 % 6; if (e.E.feiticos[f] > 0 && b.Pronto[f] <= 1e-7) { b.Pronto[f] = 0; var x = b.Inimigos.Find(z => z.Vivo); if (x != null) b.Lanca(f, x.X, x.Z); } }
        if (kk % 3 != 0 && p % 9 == 4) { var x = b.Inimigos.Find(z => z.Vivo); if (x != null) b.Toca(x); }
        if (kk % 4 > 1 && p % 11 == 5 && b.Golpe != null) { if (b.Golpe.toques > 0) b.TocaGolpe(); else { var v = b.Voadores.Find(z => z.Vivo && z.T >= 0); if (v != null) b.Defende(v); } }
        if (p % 15 == 0 && q < notas.GetArrayLength() && ruins == antes) { var a = notas[q++]; string w = $"{o} aos {p / 30.0:0.0} s "; double hp = 0, d = 0; foreach (var x in b.Inimigos) { hp += x.Vida; d += x.Dist; } V(w + "escudo", b.Escudo, a[0].GetDouble()); V(w + "inimigos", b.Inimigos.Count, a[1].GetDouble()); V(w + "vida", hp, a[2].GetDouble()); V(w + "distância", d, a[3].GetDouble()); V(w + "fragmentos", e.E.fragmentos, a[4].GetDouble()); V(w + "tiros", b.Tiros.Count, a[5].GetDouble()); }
    }
    V(o + " duração", p, c.GetProperty("p").GetInt32()); var m = c.GetProperty("fim"); mana = e.E.mana; int j = 0; foreach (var x in new double[] { e.E.horda, e.E.recorde, e.E.fragmentos, mana, e.E.serie, e.E.abates, e.E.sinfonias, b.Perdeu ? 1 : 0 }) V(o + " fim " + j, x, m[j++].GetDouble()); if (!b.Perdeu) vitorias++;
}
Console.WriteLine($"{k} batalhas inteiras ({vitorias} vitórias)");
foreach (var f in doc.RootElement.GetProperty("numeros").EnumerateArray()) { double x = f[0].GetDouble(); T("número " + x, Numeros.Fmt(x), f[1].GetString()); T("número " + x, Numeros.Fmt2(x), f[2].GetString()); if (x < 1e9) T("tempo " + x, Numeros.Tempo(x), f[3].GetString()); }
Console.WriteLine($"{n - ruins} de {n} contas iguais às do jogo"); return ruins > 0 ? 1 : 0;
