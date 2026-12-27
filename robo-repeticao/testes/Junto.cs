// O wine nao deixa um programa ler o menu de outro (o Windows deixa). Por isso, nos casos "escolha", o robo e a tela de mentira rodam no mesmo programa.
using System; using System.Threading;
class Junto { [STAThread] static int Main(string[] a) { // cenario, tela.log e o resto igual ao Roda
    var t = new Thread((ThreadStart)delegate { Falso.Main(new[] { a[0], a[1] }); }); t.SetApartmentState(ApartmentState.STA); t.IsBackground = true; t.Start(); Thread.Sleep(2500);
    var r = new string[a.Length - 2]; Array.Copy(a, 2, r, 0, r.Length); int rc = Roda.Main(r); Console.Out.Flush(); Environment.Exit(rc); return rc; } }
