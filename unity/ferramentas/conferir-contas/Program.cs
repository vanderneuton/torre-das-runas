// Faz no C# do Unity as mesmas contas que conferir-contas.js tirou do jogo original e compara uma por uma.
using System; using System.Collections.Generic; using System.IO; using System.Text.Json; using TorreDasRunas;
var op = new JsonSerializerOptions { IncludeFields = true, NumberHandling = System.Text.Json.Serialization.JsonNumberHandling.AllowNamedFloatingPointLiterals }; var dados = JsonSerializer.Deserialize<Dados>(File.ReadAllText(args[0]), op); using var doc = JsonDocument.Parse(File.ReadAllText(args[1])); int n = 0, ruins = 0;
void V(string o, double a, double b) { n++; if (Math.Abs(a - b) > 1e-9 * Math.Max(1, Math.Abs(b))) { if (ruins++ < 25) Console.WriteLine($"DIFERENTE {o}: Unity {a:R}, jogo {b:R}"); } }
void T(string o, string a, string b) { n++; if (a != b) { if (ruins++ < 25) Console.WriteLine($"DIFERENTE {o}: Unity \"{a}\", jogo \"{b}\""); } }
int k = 0; foreach (var c in doc.RootElement.GetProperty("casos").EnumerateArray())
{
    var e = new Economia(dados, c.GetProperty("s").Deserialize<Estado>(op)); double D(string x) => c.GetProperty(x).GetDouble(); string o = "caso " + k++;
    V(o + " círculo", e.Circulo, D("fi")); V(o + " mana por segundo", e.ManaPorSegundo, D("mps")); V(o + " mana por toque", e.ManaPorToque, D("mpc")); V(o + " runas", e.RunasAoDespertar, D("runas"));
    for (int i = 0; i < dados.familiares.Length; i++) { var f = c.GetProperty("fam")[i]; string q = o + " " + dados.familiares[i].id; V(q + " cada", e.ManaDe(i), f[0].GetDouble()); V(q + " custo 1", e.Custo(i, 1), f[1].GetDouble()); V(q + " custo 10", e.Custo(i, 10), f[2].GetDouble()); V(q + " máximo", e.Maximo(i), f[3].GetDouble()); V(q + " aberto", e.Aberto(i) ? 1 : 0, f[4].GetDouble()); }
    for (int i = 0; i < dados.melhorias.Length; i++) { var m = c.GetProperty("mel")[i]; V(o + " " + dados.melhorias[i].id + " custo", e.Custo(dados.melhorias[i]), m[0].GetDouble()); V(o + " " + dados.melhorias[i].id + " liberada", e.Liberada(dados.melhorias[i]) ? 1 : 0, m[1].GetDouble()); }
}
foreach (var f in doc.RootElement.GetProperty("numeros").EnumerateArray()) { double x = f[0].GetDouble(); T("número " + x, Numeros.Fmt(x), f[1].GetString()); T("número " + x, Numeros.Fmt2(x), f[2].GetString()); if (x < 1e9) T("tempo " + x, Numeros.Tempo(x), f[3].GetString()); }
Console.WriteLine($"{n - ruins} de {n} contas iguais às do jogo"); return ruins > 0 ? 1 : 0;
