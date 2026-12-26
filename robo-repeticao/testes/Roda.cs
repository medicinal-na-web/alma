using System; using System.IO; using System.Threading;
class Roda { static string M(string[] a, int n) { var m = (a.Length > 4 ? a[4] : "-").Split(','); return m.Length > n ? m[n].Replace("-", "") : ""; } static int Main(string[] a) { // pasta, modo(gravar|ensaio), controlados, clientePedido, capsulas[,potes[,original]] (opcional), lista serie:qsp (opcional, ex.: 0:N,1:S)
    var c = new Config { CodigoFuncionario = "5040", ClientesLiberados = "53", CapsulasPermitidas = a.Length > 4 && a[4].EndsWith("!") ? "" : a.Length > 4 && a[4].Contains("CAP") ? "qualquer" : "30,60,90", EsperaTelaSegundos = 7, PausaMs = 150, PastaRegistro = a[0] };
    var todas = new System.Collections.Generic.List<Pedido>();
    foreach (string f in (a.Length > 5 ? a[5] : "0:N").Split(',')) todas.Add(new Pedido { NumeroPedido = "10717815", Requisicao = "224449", Serie = f.Split(':')[0], Qsp = f.Split(':')[1].TrimEnd('C'), Cliente = "53", ClientePedido = a[3], ItensControlados = f.EndsWith("C") ? "1" : a[2], ItensSemCadastro = "0", Capsulas = M(a, 0), Potes = M(a, 1), Original = M(a, 2).TrimEnd((char)33) });
    if (a[1] == "inspeciona") { Console.OutputEncoding = new System.Text.UTF8Encoding(false); Console.WriteLine(Robo.Inspeciona()); return 0; }
    Console.OutputEncoding = new System.Text.UTF8Encoding(false);
    return new Robo(c, delegate(string s) { Console.WriteLine("  " + s); }, delegate(string s) { Console.WriteLine("  PERGUNTA: " + s + " -> nao"); return false; }).ExecutaTodas(todas, a[1] == "gravar") ? 0 : 1; } }
