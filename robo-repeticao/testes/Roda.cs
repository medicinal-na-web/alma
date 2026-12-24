using System; using System.IO; using System.Threading;
class Roda { static int Main(string[] a) { // pasta, modo(gravar|ensaio), controlados, clientePedido, capsulas (opcional)
    var c = new Config { CodigoFuncionario = "5040", ClientesLiberados = "53", CapsulasPermitidas = "30,60,90", EsperaTelaSegundos = 7, PausaMs = 150, PastaRegistro = a[0] };
    var p = new Pedido { NumeroPedido = "10717815", Requisicao = "224449", Serie = "0", Cliente = "53", ClientePedido = a[3], ItensControlados = a[2], ItensSemCadastro = "0", Capsulas = a.Length > 4 ? a[4] : "" };
    if (a[1] == "inspeciona") { Console.OutputEncoding = new System.Text.UTF8Encoding(false); Console.WriteLine(Robo.Inspeciona()); return 0; }
    Console.OutputEncoding = new System.Text.UTF8Encoding(false);
    return new Robo(c, delegate(string s) { Console.WriteLine("  " + s); }, delegate(string s) { Console.WriteLine("  PERGUNTA: " + s + " -> nao"); return false; }).Executa(p, a[1] == "gravar") ? 0 : 1; } }
