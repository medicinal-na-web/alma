// Robo que repete uma formula no MobyPharma / Formula Certa.
// Trabalha pelas janelas e botoes do Windows (nome da janela + nome do botao), sem mouse e sem IA.
// Regra principal: tela que nao esta na lista = parar e deixar como esta, para uma pessoa olhar.
// Compativel com C# 5 (Add-Type do Windows PowerShell 5.1).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

public class ParadaException : Exception { public ParadaException(string m) : base(m) { } }

public class Pedido
{
    public string NumeroPedido, Requisicao, Serie, Cliente, ClientePedido, ItensControlados, ItensSemCadastro;
    public string Qsp = ""; // S ou N, como esta na requisicao original. A tela pergunta uma vez por formula
    public string Capsulas = ""; // vazio = mesma quantidade da requisicao. Vale para capsulas, comprimidos, saches e unidades
    public string Potes = ""; // vazio = mesmo numero de potes da requisicao
    public string Original = ""; // UNIDADE/VOLUME/CONTEM/POTES da requisicao, lido no banco (ex.: CAP/120/3/1). Obrigatorio para mudar
    public string Desconto = ""; // % inteiro da ultima compra (Ricardo, 26/12: repetir o desconto). Vazio ou 0 = sem desconto
    public string PrecoAntes = ""; // preco cheio da ultima compra, ja proporcional a quantidade e aos potes. Ex.: 180.00
    public string PrecoPago = ""; // o que o cliente pagou (cheio menos desconto), proporcional. Ricardo, 28/12: manter esse valor. Vazio = repete so o %
    public bool Muda { get { return !string.IsNullOrEmpty(Capsulas) || !string.IsNullOrEmpty(Potes); } }
    // A mesma formula pode entrar no pedido em quantidades diferentes (Ricardo, 27/12): no registro a serie vira 4/60/2.
    public string SerieRegistro { get { return Muda ? Serie + "/" + Capsulas + "/" + Potes : Serie; } }
}

public class Config
{
    public string CodigoFuncionario = "";
    public string ClientesLiberados = "";
    public string CapsulasPermitidas = ""; // vazio = nao muda quantidade nem potes; "qualquer" = de 1 a 999; ou uma lista: 30,60,90
    public int DescontoMaximo = 40, PrecoSobe = 15, PrecoCai = 20; // em %. Fora disso o orcamento fica gravado e nao e enviado
    public int EsperaTelaSegundos = 40;
    public int PausaMs = 700;
    public string PastaRegistro = ".";
    public string ClasseGrade = "^TcxGridSite$"; public int PrimeiraLinha = 28, AlturaLinha = 17; // lista de orcamentos do MobyPharma, em pontos da tela do 208
}

public class Janela
{
    public IntPtr H; public string Titulo; public string Classe; public uint Pid; public bool Ativa;
}

public class Controle
{
    public IntPtr H; public string Classe; public string Texto; public bool Habilitado; public int X, Y, L, A;
    public bool EhBotao { get { return Classe.IndexOf("button", StringComparison.OrdinalIgnoreCase) >= 0 || Classe.IndexOf("BitBtn", StringComparison.OrdinalIgnoreCase) >= 0; } }
    public bool EhCampo { get { return Classe.IndexOf("edit", StringComparison.OrdinalIgnoreCase) >= 0 && Classe.IndexOf("combo", StringComparison.OrdinalIgnoreCase) < 0; } }
}

public class Regra
{
    public string Nome, Titulo, Botao; public int Maximo; public bool DepoisDeGravar;
    public Regra(string nome, string titulo, string botao, int maximo, bool depois)
    { Nome = nome; Titulo = titulo; Botao = botao; Maximo = maximo; DepoisDeGravar = depois; }
}

public class Robo
{
    delegate bool EnumProc(IntPtr h, IntPtr p);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr p);
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr pai, EnumProc f, IntPtr p);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "SendMessageTimeoutW")]
    static extern IntPtr LerTexto(IntPtr h, uint m, IntPtr w, StringBuilder l, uint f, uint t, out IntPtr r);
    [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "SendMessageTimeoutW")]
    static extern IntPtr Enviar(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint t, out IntPtr r);
    [DllImport("user32.dll", EntryPoint = "PostMessageW")] static extern bool Postar(IntPtr h, uint m, IntPtr w, IntPtr l);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool liga);
    [DllImport("user32.dll")] static extern IntPtr SetFocus(IntPtr h);
    [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] struct GUIINFO { public int Tamanho, Marcas; public IntPtr Ativa, Foco, Captura, Menu, Move, Cursor; public RECT R; }
    [DllImport("user32.dll")] static extern bool GetGUIThreadInfo(uint t, ref GUIINFO g);

    const uint WM_GETTEXT = 0x0D, WM_CHAR = 0x102, BM_CLICK = 0xF5, BM_GETCHECK = 0xF0, EM_SETSEL = 0xB1, WM_CLOSE = 0x10;
    const string T_MOBY = @"MobyPharma";
    const string T_ORC = @"^F.rmulaCerta - Or.amentos";
    const string T_FUNDO = @"^F.rmulaCerta - Receitas"; // fica aberta ao fundo e nao participa
    const string T_REQ = @"^Requisi..o$";
    const string T_FUNC = @"^Funcion.rio Recep..o$";
    const string T_CONFIRMA = @"^Confirma..o$";

    // Telas conhecidas (video de 23/12 e ensaio de 24/12). O que nao estiver aqui faz o robo parar.
    static readonly Regra[] Regras = new Regra[] {
        new Regra("Cadastro do cliente",     @"^Cadastro de Clientes$",       "Cancelar", 1, false),
        new Regra("Aviso do componente",     @"^Aten..o!?$",                  "Fechar",  40, false),
        new Regra("Q.S.P.?",                 @"^Componente$",                 "Nao",     40, false),
        new Regra("Quanto contem",           @"^Volume-Base",                 "Ok",       1, false),
        new Regra("Embalagem",               @"^Embalagem$",                  "Ok",       1, true),
        new Regra("Condicoes de pagamento",  @"^Condi..es de Pagamento$",     "OK",       1, true),
        new Regra("Acrescimo e desconto",    @"^Acr.scimo e Desconto$",       "OK",       1, true),
        new Regra("Retirada",                @"^Retirada$",                   "OK",       1, true)
    };

    static bool aprovando = false; // na aprovacao a formula abre na janela "Receitas", que fora dela fica aberta ao fundo e nao participa

    readonly Config cfg; readonly Action<string> diz; readonly Func<string, bool> pergunta;
    readonly List<string> avisos = new List<string>();
    readonly Dictionary<string, int> vezes = new Dictionary<string, int>(); bool passouFuncionario = false;
    string orcamento = "", preco = ""; IntPtr conferido = IntPtr.Zero;

    public Robo(Config c, Action<string> dizer, Func<string, bool> perguntar) { cfg = c; diz = dizer; pergunta = perguntar; }

    // ---------- leitura das janelas ----------
    static string Classe(IntPtr h) { var s = new StringBuilder(256); GetClassName(h, s, 256); return s.ToString(); }
    static string Texto(IntPtr h)
    {
        var s = new StringBuilder(4000); IntPtr r;
        LerTexto(h, WM_GETTEXT, new IntPtr(4000), s, 2, 2000, out r);
        return s.ToString();
    }
    static string Limpa(string s)
    {
        s = (s ?? "").Replace("&", "").Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var b = new StringBuilder();
        foreach (char c in s) if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark) b.Append(c);
        return b.ToString();
    }
    static bool Casa(string titulo, string padrao) { return Regex.IsMatch(titulo ?? "", padrao, RegexOptions.IgnoreCase); }

    public static List<Janela> Janelas()
    {
        var todas = new List<Janela>(); var pids = new Dictionary<uint, bool>();
        EnumWindows(delegate(IntPtr h, IntPtr p)
        {
            if (!IsWindowVisible(h)) return true;
            RECT r; GetWindowRect(h, out r);
            uint pid; GetWindowThreadProcessId(h, out pid);
            var tb = new StringBuilder(512); GetWindowText(h, tb, 512); string t = tb.ToString(); // funciona mesmo com o programa ocupado
            if (t.Length > 0 && Casa(t, T_MOBY + "|" + T_ORC + "|" + T_FUNDO)) pids[pid] = true;
            if (r.R - r.L < 60 || r.B - r.T < 40) return true;
            todas.Add(new Janela { H = h, Titulo = t, Classe = Classe(h), Pid = pid, Ativa = IsWindowEnabled(h) });
            return true;
        }, IntPtr.Zero);
        // Um navegador com "MobyPharma" no titulo nao pode ser confundido com o programa.
        todas.RemoveAll(delegate(Janela j) { return !pids.ContainsKey(j.Pid) || (!aprovando && Casa(j.Titulo, T_FUNDO)) || Casa(j.Classe, "Chrome|Mozilla|IEFrame|ConsoleWindow|CabinetWClass"); });
        return todas; // da frente para tras
    }

    public static List<Controle> Controles(IntPtr pai)
    {
        var l = new List<Controle>();
        EnumChildWindows(pai, delegate(IntPtr h, IntPtr p)
        {
            if (!IsWindowVisible(h)) return true;
            RECT r; GetWindowRect(h, out r);
            l.Add(new Controle { H = h, Classe = Classe(h), Texto = Texto(h), Habilitado = IsWindowEnabled(h), X = r.L, Y = r.T, L = r.R - r.L, A = r.B - r.T });
            return true;
        }, IntPtr.Zero);
        return l;
    }

    static List<Controle> Campos(IntPtr pai, bool soHabilitados)
    {
        var l = Controles(pai).FindAll(delegate(Controle c) { return c.EhCampo && (!soHabilitados || c.Habilitado); });
        // Alguns componentes tem um campo dentro do outro: fica so o de dentro.
        l.RemoveAll(delegate(Controle c) { return Controles(c.H).Exists(delegate(Controle f) { return f.EhCampo; }); });
        l.Sort(delegate(Controle a, Controle b) { return Math.Abs(a.Y - b.Y) > 8 ? a.Y.CompareTo(b.Y) : a.X.CompareTo(b.X); });
        return l;
    }

    static List<Controle> Botoes(IntPtr janela, string nome)
    {
        return Controles(janela).FindAll(delegate(Controle c) { return c.EhBotao && Limpa(c.Texto) == Limpa(nome); });
    }

    static Janela PrimeiraAtiva()
    {
        // As telas da formula abrem em outro programa (FCReceitas) e podem ficar ATRAS do MobyPharma,
        // que continua ativo. Por isso ele so conta quando nao ha outra janela do sistema esperando.
        Janela moby = null;
        foreach (var j in Janelas())
        {
            if (!j.Ativa || IsIconic(j.H)) continue;
            if (!Casa(j.Titulo, T_MOBY)) return j;
            if (moby == null) moby = j;
        }
        return moby;
    }

    // Janela da frente, so quando o programa responde e a tela parou de mudar. Ocupado = null = continuar esperando.
    static Janela Frente()
    {
        var a = PrimeiraAtiva(); IntPtr r;
        if (a == null || Enviar(a.H, 0, IntPtr.Zero, IntPtr.Zero, 2, 1000, out r) == IntPtr.Zero) return null;
        Thread.Sleep(150);
        var b = PrimeiraAtiva();
        if (b == null || b.H != a.H || b.Titulo != a.Titulo || Enviar(b.H, 0, IntPtr.Zero, IntPtr.Zero, 2, 1000, out r) == IntPtr.Zero) return null;
        return b;
    }

    Janela Ache(string titulo)
    {
        foreach (var j in Janelas()) if (Casa(j.Titulo, titulo)) return j;
        return null;
    }

    string Descreve(Janela j)
    {
        if (j == null) return "(nenhuma janela)";
        var b = new List<string>();
        foreach (var c in Controles(j.H)) if (c.EhBotao && c.Texto.Trim().Length > 0) b.Add(c.Texto.Replace("&", ""));
        return "\"" + j.Titulo + "\" [botoes: " + string.Join(", ", b.ToArray()) + "]";
    }

    // Janela + textos: a mesma janela pode voltar com outro aviso dentro.
    static string Assinatura(Janela j)
    {
        var b = new StringBuilder(j.H.ToString());
        foreach (var c in Controles(j.H)) b.Append('|').Append(c.Texto);
        return b.ToString();
    }

    // ---------- acoes ----------
    void VeSeMandaramParar()
    {
        if (File.Exists(Path.Combine(cfg.PastaRegistro, "PARAR.txt"))) throw new ParadaException("Encontrei o arquivo PARAR.txt.");
    }

    void Clica(Janela j, string botao)
    {
        VeSeMandaramParar();
        var l = Botoes(j.H, botao);
        if (l.Count != 1) throw new ParadaException("Esperava um botao \"" + botao + "\" e achei " + l.Count + " em " + Descreve(j));
        if (!l[0].Habilitado) throw new ParadaException("O botao \"" + botao + "\" esta apagado em " + Descreve(j));
        // Um clique so, sem repetir: se a tela nao andar, o robo para em vez de clicar de novo.
        Postar(l[0].H, BM_CLICK, IntPtr.Zero, IntPtr.Zero);
        Thread.Sleep(cfg.PausaMs);
    }

    void Escreve(Janela j, Controle campo, string valor)
    {
        VeSeMandaramParar();
        uint pid, dele = GetWindowThreadProcessId(campo.H, out pid), meu = GetCurrentThreadId();
        SetForegroundWindow(j.H);
        AttachThreadInput(meu, dele, true);
        try { SetFocus(campo.H); } finally { AttachThreadInput(meu, dele, false); }
        IntPtr r;
        Enviar(campo.H, EM_SETSEL, IntPtr.Zero, new IntPtr(-1), 2, 3000, out r);
        foreach (char c in valor) Enviar(campo.H, WM_CHAR, new IntPtr(c), new IntPtr(1), 2, 3000, out r);
        Thread.Sleep(200);
        string lido = Texto(campo.H).Trim();
        if (lido.TrimStart('0') != valor.TrimStart('0') && (Numero(lido) < 0 || Numero(lido) != Numero(valor))) throw new ParadaException("Digitei " + valor + " e a tela mostra \"" + lido + "\".");
    }

    // "1.090,00" -> 1090. Devolve -1 se nao for numero.
    static decimal Numero(string s)
    {
        decimal n;
        return decimal.TryParse((s ?? "").Trim().Replace(".", "").Replace(",", "."), NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out n) ? n : -1;
    }

    // A caixa "Q. S. P." da formula tem de terminar igual a da requisicao original.
    void ConfereQsp(Pedido p)
    {
        var l = Controles(Ache(T_ORC).H).FindAll(delegate(Controle c) { return Limpa(c.Texto).Replace(" ", "") == "q.s.p."; });
        IntPtr r = IntPtr.Zero;
        if (l.Count != 1 || Enviar(l[0].H, BM_GETCHECK, IntPtr.Zero, IntPtr.Zero, 2, 3000, out r) == IntPtr.Zero) throw new ParadaException("Nao consegui ler a caixa Q.S.P. da formula.");
        string tem = r.ToInt32() == 1 ? "S" : "N";
        if (tem != p.Qsp) throw new ParadaException("O Q.S.P. da formula ficou " + tem + " e na requisicao original e " + p.Qsp + ".");
        diz("Q.S.P. da formula igual ao original: " + tem);
    }

    // ---------- mudar a quantidade e os potes ----------
    // Em capsula, comprimido e sache a quantidade e o campo "Volume", e "Contem" e quantas capsulas ha em cada dose:
    // mexer nele mudaria a dose. So quando a unidade e UN (volume 1) a quantidade e o "Contem" (conferido no banco em 26/12).
    static bool PeloVolume(string[] o) { return o[0] != "UN" || o[2] == "0"; }

    static string[] LeOriginal(Pedido p)
    {
        var o = (p.Original ?? "").Trim().Split('/');
        if (o.Length != 4 || !Regex.IsMatch(o[0], "^[A-Z]{1,4}$") || !Regex.IsMatch(o[1], @"^\d{1,4}(\.\d+)?$") || !Regex.IsMatch(o[2], @"^\d{1,4}(\.\d+)?$") || !Regex.IsMatch(o[3], @"^[1-9]\d?$")
            || (!string.IsNullOrEmpty(p.Capsulas) && (!Regex.IsMatch(o[0], "^(CAP|CP|ENV|UN)$") || (o[0] == "UN" && o[2] != "0" && o[1] != "1")))) // em g e ml so os potes
            throw new ParadaException("Nao sei mudar a quantidade ou os potes desta formula (original " + (p.Original == "" ? "vazio" : p.Original) + "). Vai para o vendedor.");
        return o;
    }

    // Volume, Contem e Qtd. Potes. Os nomes ao lado sao desenhados e o Windows nao le; as caixas de marcar da mesma linha sim:
    // "Lib.Prolongada" fica na linha de Qtd. Potes e "Blister" na linha de Contem. O Volume fica a mesma distancia, para cima.
    static Controle[] CamposDaFormula(Janela orc)
    {
        int potesY = 0, contemY = 0, achei = 0;
        foreach (var c in Controles(orc.H))
        {
            string t = Limpa(c.Texto).Replace(" ", "");
            if (t.StartsWith("lib.prolong")) { potesY = c.Y + c.A / 2; achei++; }
            if (t == "blister") { contemY = c.Y + c.A / 2; achei++; }
        }
        if (achei != 2 || contemY - potesY < 20) throw new ParadaException("Nao achei as linhas de Qtd. Potes e Contem na formula.");
        var campos = Campos(orc.H, false).FindAll(delegate(Controle c) { return Numero(c.Texto) >= 0 && Classe(GetParent(c.H)).IndexOf("combo", StringComparison.OrdinalIgnoreCase) < 0; });
        var r = new Controle[3]; int[] ys = { potesY - (contemY - potesY), contemY, potesY };
        for (int i = 0; i < 3; i++)
        {
            var linha = campos.FindAll(delegate(Controle c) { return Math.Abs(c.Y + c.A / 2 - ys[i]) <= 7; });
            linha.Sort(delegate(Controle a, Controle b) { return a.X.CompareTo(b.X); });
            if (linha.Count == 0) throw new ParadaException("Nao achei o campo " + new string[] { "Volume", "Contem", "Qtd. Potes" }[i] + " na formula.");
            r[i] = linha[0];
        }
        return r;
    }

    // esperado = volume, contem, potes. Qualquer diferenca = nao sei o que a tela tem: parar.
    // recalcula: em capsula o proprio Formula Certa refaz as capsulas por dose no fim (3 viraram 2 no ensaio de 26/12, e tambem na
    // repeticao igual gravada no mesmo dia; acontece em ~15% das repeticoes com varias capsulas por dose). A dose em mg nao muda: so anota.
    void ConfereCampos(string[] esperado, string quando, bool recalcula)
    {
        var f = CamposDaFormula(Ache(T_ORC)); var tem = new string[3]; bool igual = true;
        for (int i = 0; i < 3; i++)
        {
            decimal n = Numero(Texto(f[i].H)); tem[i] = n.ToString("0.##", CultureInfo.InvariantCulture);
            if (n == Numero(esperado[i].Replace(".", ","))) continue;
            if (i == 1 && recalcula && n >= 1 && n <= 9 && n == Math.Floor(n)) avisos.Add("CAPSULAS POR DOSE recalculadas pelo sistema: de " + esperado[1] + " para " + tem[1]);
            else igual = false;
        }
        string lido = "volume " + tem[0] + ", contem " + tem[1] + ", potes " + tem[2];
        if (!igual) throw new ParadaException("A formula mostra " + lido + " " + quando + ", e eu esperava volume " + esperado[0] + ", contem " + esperado[1] + ", potes " + esperado[2] + ".");
        diz("Conferido " + quando + ": " + lido);
    }

    static string[] Esperado(Pedido p)
    {
        var o = LeOriginal(p); bool troca = !string.IsNullOrEmpty(p.Capsulas), v = PeloVolume(o);
        return new string[] { troca && v ? p.Capsulas : o[1], troca && !v ? p.Capsulas : o[2], string.IsNullOrEmpty(p.Potes) ? o[3] : p.Potes };
    }

    // O sistema so aceita o numero ao sair do campo. Tab pela fila de mensagens: se abrir um aviso, o robo nao fica preso nele.
    void EscreveESai(Janela orc, Controle campo, string valor)
    {
        Escreve(orc, campo, valor);
        Postar(campo.H, 0x100, new IntPtr(9), new IntPtr(1)); // WM_KEYDOWN, VK_TAB
        Thread.Sleep(cfg.PausaMs);
        Espera(delegate { return Frente() != null; }, "a formula depois da mudanca");
        var j = Frente();
        if (j == null || !Casa(j.Titulo, T_ORC)) throw new ParadaException("Apareceu uma tela ao mudar a formula: " + Descreve(j));
    }

    static bool TemFoco(Controle c)
    {
        uint pid; var g = new GUIINFO(); g.Tamanho = Marshal.SizeOf(typeof(GUIINFO));
        return GetGUIThreadInfo(GetWindowThreadProcessId(c.H, out pid), ref g) && g.Foco == c.H;
    }

    void PreencheFuncionario(Janela j)
    {
        if (passouFuncionario) throw new ParadaException("Pediu o codigo do funcionario duas vezes.");
        var linha = Linha(Campos(j.H, true), 2);
        if (linha == null) throw new ParadaException("Nao achei o campo do codigo do funcionario.");
        Escreve(j, linha[1], cfg.CodigoFuncionario);
        passouFuncionario = true;
        diz("Codigo do funcionario preenchido");
    }

    void Conta(Regra regra)
    {
        int n; vezes.TryGetValue(regra.Nome, out n); vezes[regra.Nome] = n + 1;
        if (n + 1 > regra.Maximo) throw new ParadaException("A tela \"" + regra.Nome + "\" apareceu vezes demais.");
    }

    // Ao sair do campo do cliente o sistema abre "Cadastro de Clientes" e "Funcionario Recepcao" (na repeticao igual isso acontece no OK).
    // O clique vai pela fila de mensagens: com SetFocus o robo ficava preso esperando essas telas fecharem (visto em 26/12).
    void SaiDoCliente(Controle campo)
    {
        int cliques = 0; DateTime parada = DateTime.MinValue; string anterior = "";
        Espera(delegate
        {
            var f = Frente();
            if (f == null || Assinatura(f) == anterior) { parada = DateTime.MinValue; return false; }
            if (Casa(f.Titulo, Regras[0].Titulo)) { Conta(Regras[0]); anterior = Assinatura(f); diz(Regras[0].Nome + ": " + Regras[0].Botao); Clica(f, Regras[0].Botao); parada = DateTime.MinValue; return false; }
            if (Casa(f.Titulo, T_FUNC)) { PreencheFuncionario(f); anterior = Assinatura(f); Clica(f, "OK"); parada = DateTime.MinValue; return false; }
            if (!Casa(f.Titulo, T_ORC)) throw new ParadaException("Tela que eu nao conheco: " + Descreve(f));
            if (parada == DateTime.MinValue) parada = DateTime.Now;
            if (cliques > 0 && (DateTime.Now - parada).TotalMilliseconds < 1500) return false; // as telas demoram um pouco para abrir
            if (cliques > 0 && TemFoco(campo)) return true;
            if (cliques == 3) throw new ParadaException("Nao consegui entrar no campo Volume.");
            cliques++; parada = DateTime.Now;
            SetForegroundWindow(f.H);
            Postar(campo.H, 0x201, new IntPtr(1), new IntPtr(0x30003)); // WM_LBUTTONDOWN e WM_LBUTTONUP no canto do campo
            Postar(campo.H, 0x202, IntPtr.Zero, new IntPtr(0x30003));
            return false;
        }, "o campo Volume da formula");
    }

    // Na formula ja preenchida, antes do OK: confere que os campos sao os da requisicao e troca o volume e os potes.
    void MudaFormula(Pedido p)
    {
        var o = LeOriginal(p); var novo = Esperado(p);
        ConfereCampos(new string[] { o[1], o[2], o[3] }, "antes de mudar", false);
        if (Numero(novo[0]) != Numero(o[1]) || Numero(novo[2]) != Numero(o[3])) SaiDoCliente(CamposDaFormula(Ache(T_ORC))[0]);
        var orc = Ache(T_ORC); var f = CamposDaFormula(orc);
        if (Numero(novo[0]) != Numero(o[1])) { EscreveESai(orc, f[0], novo[0]); diz("Quantidade: de " + o[1] + " para " + novo[0]); }
        if (Numero(novo[2]) != Numero(o[3])) { EscreveESai(orc, f[2], novo[2]); diz("Potes: de " + o[3] + " para " + novo[2]); }
        // Em UN a quantidade so muda depois, na janela Volume-Base.
        ConfereCampos(new string[] { novo[0], o[2], novo[2] }, "depois de mudar", false);
    }

    // Unidades: a quantidade e trocada na janela "Volume-Base".
    void TrocaContem(Janela j, string antes, string novo)
    {
        var campos = Campos(j.H, true);
        if (campos.Count != 1 || Numero(campos[0].Texto) != Numero(antes)) throw new ParadaException("Nao achei a quantidade " + antes + " em " + Descreve(j));
        Escreve(j, campos[0], novo);
        diz("Quantidade: de " + antes + " para " + novo);
    }

    static decimal Reais(Controle c) { return Numero(Regex.Replace(Texto(c.H), @"[R$\s]", "")); }

    // Janela "Acrescimo e Desconto": Preco Original | Acrescimo % e R$ | Desconto % e R$ | Preco Final. Aqui o orcamento ja esta gravado:
    // se algo nao bate, segue sem desconto e deixa anotado PRECO, e o ciclo.ps1 nao envia ao cliente.
    void Desconta(Janela j, Pedido p)
    {
        var c = Campos(j.H, false).FindAll(delegate(Controle k) { return Reais(k) >= 0; });
        if (c.Count == 0) return; // sem preco legivel, o ciclo.ps1 ja nao envia
        preco = Texto(c[c.Count - 1].H).Trim();
        decimal cheio = Reais(c[0]), antes = p.PrecoAntes == "" ? 0 : decimal.Parse(p.PrecoAntes, CultureInfo.InvariantCulture); int d = p.Desconto == "" ? 0 : int.Parse(p.Desconto);
        decimal pago = string.IsNullOrEmpty(p.PrecoPago) ? 0 : decimal.Parse(p.PrecoPago, CultureInfo.InvariantCulture);
        string valores = "antes R$ " + antes.ToString("0.00", CultureInfo.InvariantCulture) + ", agora R$ " + cheio.ToString("0.00", CultureInfo.InvariantCulture) + ", sem desconto";
        if (antes <= 0) { Preco("nao tenho o preco da ultima compra"); return; }
        if (cheio > antes * (100 + cfg.PrecoSobe) / 100 || cheio < antes * (100 - cfg.PrecoCai) / 100) { Preco("fora da faixa: " + valores); return; }
        diz("Preco dentro da faixa: " + valores);
        // Ricardo, 28/12: o cliente paga o mesmo valor da ultima compra, mesmo que a tabela tenha subido. Se hoje sai igual ou menor, vale o de hoje.
        if (pago > 0 ? pago >= cheio : d == 0) return;
        if (c.Count != 6 || Reais(c[1]) != 0 || Reais(c[2]) != 0 || Reais(c[3]) != 0 || Reais(c[4]) != 0 || Reais(c[5]) != cheio || !c[4].Habilitado) { Preco("a tela do desconto nao esta como eu esperava"); return; }
        // Ricardo, 27/12: o preco final fica sem centavos. Por isso entra o desconto em R$, nao em %.
        decimal quero = pago > 0 ? Math.Floor(pago) : Math.Round(cheio * (100 - d) / 100, 0, MidpointRounding.AwayFromZero); // nunca acima do que ele pagou
        if (pago > 0 && cheio - quero > cheio * cfg.DescontoMaximo / 100) { Preco("manter o valor pago daria desconto acima de " + cfg.DescontoMaximo + "%: " + valores); return; }
        if (quero <= 0 || quero >= cheio) return; // valor pequeno demais: arredondado, nao sobra desconto
        Escreve(j, c[4], (cheio - quero).ToString("0.00", CultureInfo.InvariantCulture).Replace(".", ","));
        Postar(c[4].H, 0x100, new IntPtr(9), new IntPtr(1)); // Tab: o preco final so muda ao sair do campo em R$ (visto em 27/12)
        Thread.Sleep(cfg.PausaMs);
        Espera(delegate { var f = Frente(); if (f != null && f.H != j.H) throw new ParadaException("Apareceu uma tela ao dar o desconto: " + Descreve(f)); return f != null && Reais(c[5]) == quero; }, "o preco final de R$ " + quero.ToString("0", CultureInfo.InvariantCulture) + " com o desconto");
        preco = Texto(c[5].H).Trim();
        diz((pago > 0 ? "Mantido o valor pago na ultima compra: preco final " : "Desconto da ultima compra: " + d + "%, arredondado: preco final ") + preco);
    }

    void Preco(string motivo) { avisos.Add("PRECO: " + motivo); diz("PRECO: " + motivo + ". Fica gravado e nao vai ao cliente."); }

    // Os campos de cima para baixo; devolve a primeira linha com pelo menos n campos lado a lado.
    static List<Controle> Linha(List<Controle> campos, int n)
    {
        for (int i = 0; i < campos.Count; i++)
        {
            var linha = campos.FindAll(delegate(Controle c) { return Math.Abs(c.Y - campos[i].Y) <= 8; });
            if (linha.Count >= n) return linha;
        }
        return null;
    }

    void Espera(Func<bool> pronto, string oque)
    {
        var fim = DateTime.Now.AddSeconds(cfg.EsperaTelaSegundos);
        while (!pronto())
        {
            VeSeMandaramParar();
            if (DateTime.Now > fim) throw new ParadaException("Esperei " + cfg.EsperaTelaSegundos + " s por: " + oque + ". Na frente esta " + Descreve(Frente()));
            Thread.Sleep(250);
        }
    }

    // ---------- travas antes de comecar ----------
    public static void ConferePedido(Pedido p, Config c, string registro, bool gravar)
    {
        foreach (string v in new string[] { p.NumeroPedido, p.Requisicao, p.Serie, p.Cliente, p.ClientePedido })
            if (!Regex.IsMatch(v ?? "", @"^\d+$")) throw new ParadaException("Linha da fila incompleta ou com texto no lugar de numero.");
        if (p.ItensControlados != "0") throw new ParadaException("Tem item controlado (ou a conferencia nao foi feita). Vai para o vendedor.");
        if (p.ItensSemCadastro != "0") throw new ParadaException("Tem item sem cadastro de produto: nao da para saber se e controlado. Vai para o vendedor.");
        if (p.Cliente != p.ClientePedido) throw new ParadaException("O cliente da requisicao nao e o cliente do pedido. Vai para o vendedor.");
        if (Array.IndexOf(c.ClientesLiberados.Split(new char[] { ',', ' ' }, StringSplitOptions.RemoveEmptyEntries), p.Cliente) < 0)
            throw new ParadaException("Cliente fora da lista liberada para teste (clientes_liberados).");
        if (p.Qsp != "S" && p.Qsp != "N") throw new ParadaException("Nao sei como o Q.S.P. esta na requisicao " + p.Requisicao + "-" + p.Serie + " (coluna qsp da fila). Vai para o vendedor.");
        if (!Regex.IsMatch(c.CodigoFuncionario, @"^\d+$")) throw new ParadaException("Falta o codigo_funcionario na configuracao.");
        if (!Regex.IsMatch(p.Desconto ?? "", @"^\d{0,2}$") || (p.Desconto != "" && int.Parse(p.Desconto) > c.DescontoMaximo)) throw new ParadaException("Desconto da ultima compra acima do limite de " + c.DescontoMaximo + "%. Vai para o vendedor.");
        if (!Regex.IsMatch(p.PrecoAntes ?? "", @"^(\d{1,6}(\.\d{1,2})?)?$")) throw new ParadaException("Preco anterior invalido na fila: " + p.PrecoAntes);
        if (!Regex.IsMatch(p.PrecoPago ?? "", @"^(\d{1,6}(\.\d{1,2})?)?$")) throw new ParadaException("Valor pago invalido na fila: " + p.PrecoPago);
        if (p.Muda)
        {
            string pode = (c.CapsulasPermitidas ?? "").Trim().ToLowerInvariant();
            if (pode == "") throw new ParadaException("Mudar quantidade ou potes nao esta liberado em capsulas_permitidas. Vai para o vendedor.");
            if (!string.IsNullOrEmpty(p.Capsulas))
            {
                if (!Regex.IsMatch(p.Capsulas, @"^[1-9]\d{0,2}$")) throw new ParadaException("Quantidade invalida na fila: " + p.Capsulas);
                if (pode != "qualquer" && Array.IndexOf(pode.Split(new char[] { ',', ' ' }, StringSplitOptions.RemoveEmptyEntries), p.Capsulas) < 0)
                    throw new ParadaException("A quantidade " + p.Capsulas + " nao esta em capsulas_permitidas. Vai para o vendedor.");
            }
            if (!string.IsNullOrEmpty(p.Potes) && !Regex.IsMatch(p.Potes, @"^[1-9]\d?$")) throw new ParadaException("Numero de potes invalido na fila: " + p.Potes);
            LeOriginal(p);
        }
        // GRAVANDO sem GRAVADO depois = parou no meio: tambem nao repete, uma pessoa confere.
        if (gravar && File.Exists(registro)) // o ensaio nao grava, entao pode repetir
            foreach (string l in File.ReadAllLines(registro, Encoding.UTF8))
            {
                var k = l.Split(';');
                if (k.Length > 4 && k[1] == p.NumeroPedido && k[2] == p.Requisicao && k[3] == p.SerieRegistro && (k[4] == "GRAVADO" || k[4] == "GRAVANDO"))
                    throw new ParadaException("Esta formula ja foi gravada (ou parou no meio) neste pedido em " + k[0] + ". Nao repito.");
            }
    }

    void Registra(Pedido p, string situacao, string detalhe)
    {
        string arq = Path.Combine(cfg.PastaRegistro, "registro.csv");
        if (!File.Exists(arq)) File.WriteAllText(arq, "quando;pedido;requisicao;serie;situacao;orcamento;preco;detalhe\r\n", Encoding.UTF8);
        File.AppendAllText(arq, string.Join(";", new string[] { DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"), p.NumeroPedido, p.Requisicao, p.SerieRegistro, situacao, orcamento, preco,
            Regex.Replace(detalhe ?? "", @"[;\r\n]+", " ") }) + "\r\n", Encoding.UTF8);
    }

    // Consulta = OK e Cancelar apagados: nao ha nada pendente de gravar nessa janela.
    static bool EmConsulta(Janela orc)
    {
        var ok = Botoes(orc.H, "OK"); var ca = Botoes(orc.H, "Cancelar");
        return ok.Count == 1 && ca.Count == 1 && !ok[0].Habilitado && !ca[0].Habilitado;
    }

    // A janela Orcamentos continua aberta atras do MobyPharma e impediria a proxima repeticao.
    // So e fechada em consulta, quando ja nao ha o que perder.
    void FechaOrcamentos(Janela moby)
    {
        bool pediu = false; var desde = DateTime.MaxValue;
        Espera(delegate
        {
            var f = Frente();
            if (f == null) return false;
            if (f.H == moby.H) return true;
            if (!Casa(f.Titulo, T_ORC)) throw new ParadaException("Tela que eu nao conheco ao fechar: " + Descreve(f));
            if (!EmConsulta(f)) desde = DateTime.MaxValue; else if (desde == DateTime.MaxValue) desde = DateTime.Now;
            // Espera a tela assentar: em 27/12, fechada assim que gravou, ela deu um erro de banco (cursor) e ficou aberta.
            if (!pediu && desde != DateTime.MaxValue && (DateTime.Now - desde).TotalSeconds >= 2) { pediu = true; Postar(f.H, WM_CLOSE, IntPtr.Zero, IntPtr.Zero); }
            return false;
        }, "a volta para o MobyPharma");
    }

    // ---------- o cliente escolheu uma das opcoes: cancelar as outras ----------
    // Na lista "Itens do Pedido" do MobyPharma: clique direito na linha, "Cancelado" (Ricardo, 27/12). O Windows nao le a lista,
    // mas Ctrl+C copia a linha marcada, com os titulos das colunas: o robo confere o numero antes e a situacao depois.
    [DllImport("user32.dll")] static extern bool GetKeyboardState(byte[] k);
    [DllImport("user32.dll")] static extern bool SetKeyboardState(byte[] k);
    [DllImport("user32.dll")] static extern bool OpenClipboard(IntPtr h);
    [DllImport("user32.dll")] static extern bool CloseClipboard();
    [DllImport("user32.dll")] static extern bool EmptyClipboard();
    [DllImport("user32.dll")] static extern IntPtr GetClipboardData(uint f);
    [DllImport("kernel32.dll")] static extern IntPtr GlobalLock(IntPtr h);
    [DllImport("kernel32.dll")] static extern bool GlobalUnlock(IntPtr h);
    [DllImport("user32.dll")] static extern int GetMenuItemCount(IntPtr m);
    [DllImport("user32.dll")] static extern uint GetMenuState(IntPtr m, uint i, uint f);
    [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "GetMenuStringW")] static extern int GetMenuString(IntPtr m, uint i, StringBuilder s, int n, uint f);

    class Item { public string Numero, Situacao; public decimal Valor; public bool Disponivel { get { return Situacao == "disponivel"; } } }

    static string AreaDeTransferencia(bool limpar)
    {
        for (int i = 0; i < 20; i++, Thread.Sleep(100))
        {
            if (!OpenClipboard(IntPtr.Zero)) continue;
            try
            {
                if (limpar) { EmptyClipboard(); return ""; }
                IntPtr h = GetClipboardData(13), p = h == IntPtr.Zero ? h : GlobalLock(h); // CF_UNICODETEXT
                if (p == IntPtr.Zero) return "";
                try { return Marshal.PtrToStringUni(p); } finally { GlobalUnlock(h); }
            }
            finally { CloseClipboard(); }
        }
        throw new ParadaException("A area de transferencia do Windows esta ocupada.");
    }

    void Tecla(Janela j, Controle g, int tecla, bool ctrl)
    {
        VeSeMandaramParar();
        uint pid, dele = GetWindowThreadProcessId(g.H, out pid), meu = GetCurrentThreadId(); IntPtr r;
        SetForegroundWindow(j.H);
        AttachThreadInput(meu, dele, true); var antes = new byte[256]; GetKeyboardState(antes);
        try
        {
            SetFocus(g.H);
            var k = new byte[256]; if (ctrl) k[0x11] = k[0xA2] = 0x80;
            SetKeyboardState(k); Enviar(g.H, 0x100, new IntPtr(tecla), new IntPtr(1), 2, 3000, out r);
        }
        finally { SetKeyboardState(antes); AttachThreadInput(meu, dele, false); }
        Thread.Sleep(80);
    }

    // A linha marcada, ou null se esta lista nao for a de orcamentos.
    Item LeLinha(Janela j, Controle g)
    {
        string txt = "";
        for (int v = 0; v < 3 && txt == ""; v++)
        {
            AreaDeTransferencia(true); Tecla(j, g, 'C', true);
            for (int i = 0; i < 10 && txt == ""; i++) { txt = AreaDeTransferencia(false); if (txt == "") Thread.Sleep(100); }
        }
        var l = new List<string>(txt.Split('\n')); l.RemoveAll(delegate(string s) { return s.Trim() == ""; });
        if (l.Count != 2) return null;
        var t = new List<string>(l[0].TrimEnd('\r').Split('\t')).ConvertAll(new Converter<string, string>(Limpa)); var c = l[1].TrimEnd('\r').Split('\t');
        int o = t.IndexOf("orcamento"), s1 = t.IndexOf("status"), q = t.IndexOf("vlr. liquido");
        if (o < 0 || s1 < 0 || q < 0 || c.Length != t.Count) return null;
        return new Item { Numero = c[o].Trim(), Situacao = Limpa(c[s1]), Valor = Numero(Regex.Replace(c[q], @"[R$\s]", "")) };
    }

    // Vai ate a primeira linha e desce lendo uma por uma, ate parar de andar.
    List<Item> LeLista(Janela j, Controle g)
    {
        Item a = LeLinha(j, g), b;
        for (int i = 0; ; i++) { Tecla(j, g, 0x26, false); b = LeLinha(j, g); if (a == null || b == null || i > 60) throw new ParadaException("Nao consegui ler a lista de orcamentos."); if (a.Numero == b.Numero) break; a = b; }
        var l = new List<Item>();
        while (l.Count == 0 || l[l.Count - 1].Numero != b.Numero)
        {
            if (!Regex.IsMatch(b.Numero, @"^\d{5,8}$") || b.Valor < 0 || l.Exists(delegate(Item x) { return x.Numero == b.Numero; })) throw new ParadaException("Linha da lista que eu nao entendi: orcamento \"" + b.Numero + "\".");
            l.Add(b); Tecla(j, g, 0x28, false); b = LeLinha(j, g);
            if (b == null || l.Count > 60) throw new ParadaException("Nao consegui ler a lista de orcamentos.");
        }
        return l;
    }

    static IntPtr MenuAberto(uint thread)
    {
        IntPtr achei = IntPtr.Zero;
        EnumWindows(delegate(IntPtr h, IntPtr p) { uint pid; if (IsWindowVisible(h) && Classe(h) == "#32768" && GetWindowThreadProcessId(h, out pid) == thread) achei = h; return achei == IntPtr.Zero; }, IntPtr.Zero);
        return achei;
    }

    // Abre o menu da linha e poe o destaque em "Cancelado". So aperta Enter se for para valer; senao fecha com Esc.
    void MenuCancelado(Controle g, IntPtr ponto, bool valendo)
    {
        uint pid, th = GetWindowThreadProcessId(g.H, out pid); IntPtr w = IntPtr.Zero, m;
        Postar(g.H, 0x204, new IntPtr(2), ponto); Postar(g.H, 0x205, IntPtr.Zero, ponto); // botao direito, pela fila de mensagens
        Espera(delegate { return (w = MenuAberto(th)) != IntPtr.Zero; }, "o menu do orcamento");
        bool certo = false;
        try
        {
            if (Enviar(w, 0x1E1, IntPtr.Zero, IntPtr.Zero, 2, 3000, out m) == IntPtr.Zero || m == IntPtr.Zero) throw new ParadaException("Nao consegui ler o menu do orcamento.");
            int n = GetMenuItemCount(m), alvo = -1; var nomes = new List<string>();
            for (int i = 0; i < n; i++) { var s = new StringBuilder(100); GetMenuString(m, (uint)i, s, 100, 0x400); nomes.Add(Limpa(s.ToString())); if (nomes[i] == "cancelado") alvo = i; }
            if (nomes.IndexOf("disponivel") < 0 || alvo < 0 || (GetMenuState(m, (uint)alvo, 0x400) & 3) != 0) throw new ParadaException("O menu do orcamento nao e o que eu conheco: " + string.Join(", ", nomes.ToArray()));
            for (int i = 0; i <= n && !certo; i++) { Postar(w, 0x100, new IntPtr(0x28), new IntPtr(1)); Thread.Sleep(200); certo = (GetMenuState(m, (uint)alvo, 0x400) & 0x80) != 0; }
            if (!certo) throw new ParadaException("Nao consegui destacar Cancelado no menu.");
        }
        finally { if (!certo || !valendo) Postar(w, 0x100, new IntPtr(0x1B), new IntPtr(1)); }
        if (valendo) Postar(w, 0x100, new IntPtr(0x0D), new IntPtr(1));
        Espera(delegate { return MenuAberto(th) == IntPtr.Zero; }, "o menu do orcamento fechar");
    }

    static string Lista(List<Item> l) { return string.Join(",", l.ConvertAll(delegate(Item x) { return x.Numero; }).ToArray()); }

    // cancelar e ficam, juntos, tem de ser exatamente os orcamentos disponiveis do pedido: se houver outro, uma pessoa decide.
    public bool Escolhe(string pedido, string[] cancelar, string[] ficam, bool valendo)
    {
        int feitos = 0;
        try
        {
            var todos = new List<string>(cancelar); todos.AddRange(ficam); todos.Sort();
            if (cancelar.Length == 0 || ficam.Length == 0 || !Regex.IsMatch(pedido ?? "", @"^\d+$") || todos.Exists(delegate(string s) { return !Regex.IsMatch(s, @"^\d{5,8}$"); })) throw new ParadaException("Preciso do pedido, dos orcamentos a cancelar e dos que ficam.");
            for (int i = 1; i < todos.Count; i++) if (todos[i] == todos[i - 1]) throw new ParadaException("O orcamento " + todos[i] + " aparece duas vezes na escolha.");
            Janela j = null; Espera(delegate { return (j = Frente()) != null; }, "o MobyPharma");
            if (!Casa(j.Titulo, T_MOBY)) throw new ParadaException("Deixe o MobyPharma na frente, sem outra janela do sistema. Agora esta " + Descreve(j));
            var grades = Controles(j.H).FindAll(delegate(Controle c) { return c.Habilitado && Regex.IsMatch(c.Classe, cfg.ClasseGrade); });
            grades.Sort(delegate(Controle a, Controle b) { return (b.L * b.A).CompareTo(a.L * a.A); });
            var g = grades.Find(delegate(Controle c) { return LeLinha(j, c) != null; });
            if (g == null) throw new ParadaException("Nao achei a lista de orcamentos do pedido.");
            foreach (string numero in cancelar)
            {
                var l = LeLista(j, g); var livres = l.FindAll(delegate(Item x) { return x.Disponivel; }).ConvertAll(delegate(Item x) { return x.Numero; });
                var espero = todos.FindAll(delegate(string s) { return !valendo || Array.IndexOf(cancelar, s) < 0 || Array.IndexOf(cancelar, s) >= feitos; }); livres.Sort();
                if (string.Join(",", livres.ToArray()) != string.Join(",", espero.ToArray())) throw new ParadaException("O pedido tem disponiveis os orcamentos " + string.Join(",", livres.ToArray()) + " e eu esperava " + string.Join(",", espero.ToArray()) + ".");
                if (feitos == 0) diz("Lista do pedido conferida: " + string.Join(",", livres.ToArray()));
                int i = l.FindIndex(delegate(Item x) { return x.Numero == numero; });
                var ponto = new IntPtr(((cfg.PrimeiraLinha + cfg.AlturaLinha * i) << 16) | 60);
                Postar(g.H, 0x201, new IntPtr(1), ponto); Postar(g.H, 0x202, IntPtr.Zero, ponto); Thread.Sleep(300);
                NaLinha(j, g, numero); MenuCancelado(g, ponto, false); Thread.Sleep(300); NaLinha(j, g, numero); // primeiro abre e fecha o menu, para ver se a linha e mesmo essa
                if (!valendo) { diz("Orcamento " + numero + ": cheguei em Cancelado e fechei o menu, sem escolher"); feitos++; continue; }
                MenuCancelado(g, ponto, true); Item depois = null;
                Espera(delegate { var f = Frente(); if (f == null) return false; if (f.H != j.H) throw new ParadaException("Apareceu uma tela ao cancelar: " + Descreve(f)); depois = LeLinha(j, g); return depois != null && depois.Numero == numero && depois.Situacao == "cancelado"; }, "o orcamento " + numero + " ficar Cancelado");
                feitos++; orcamento = numero; preco = ""; Registra(new Pedido { NumeroPedido = pedido }, "CANCELADO", "o cliente escolheu " + string.Join(",", ficam));
                diz("Orcamento " + numero + ": Cancelado");
            }
            var fim = LeLista(j, g).FindAll(delegate(Item x) { return Array.IndexOf(ficam, x.Numero) >= 0; });
            if (fim.Count != ficam.Length || fim.Exists(delegate(Item x) { return !x.Disponivel; })) throw new ParadaException("No fim, os orcamentos escolhidos nao estao todos disponiveis.");
            decimal soma = 0; foreach (var x in fim) soma += x.Valor;
            orcamento = Lista(fim); preco = soma.ToString("N2", CultureInfo.GetCultureInfo("pt-BR"));
            Registra(new Pedido { NumeroPedido = pedido }, valendo ? "ESCOLHA" : "ENSAIO", "cancelados " + string.Join(",", cancelar));
            diz((valendo ? "Escolha pronta" : "Ensaio da escolha pronto, nada foi cancelado") + ": ficam " + orcamento + ", total " + preco); return true;
        }
        catch (Exception e)
        {
            diz("PAREI: " + e.Message); diz(!valendo ? "Nada foi cancelado." : "ATENCAO: confira a lista do pedido. Confirmados como cancelados: " + feitos + ".");
            return false;
        }
    }

    // ---------- o cliente pagou: aprovar o orcamento, que vira requisicao ----------
    // Passo a passo visto em 27/12, no pedido de teste do Ricardo. So muda a data e a hora da retirada; o resto e confirmar o que ja veio.
    static readonly string[] Aprovacao = { "Embalagem", "Condicoes de pagamento", "Quanto contem" };

    static bool SaoBotoes(Janela j, params string[] nomes)
    {
        foreach (string n in nomes) if (Botoes(j.H, n).Count != 1) return false;
        return Controles(j.H).FindAll(delegate(Controle c) { return c.EhBotao && c.Texto.Trim() != ""; }).Count == nomes.Length;
    }

    static bool LeQsp(Janela f)
    {
        var l = Controles(f.H).FindAll(delegate(Controle c) { return Limpa(c.Texto).Replace(" ", "") == "q.s.p."; }); IntPtr r = IntPtr.Zero;
        if (l.Count != 1 || Enviar(l[0].H, BM_GETCHECK, IntPtr.Zero, IntPtr.Zero, 2, 3000, out r) == IntPtr.Zero) throw new ParadaException("Nao consegui ler a caixa Q.S.P. da formula.");
        return r.ToInt32() == 1;
    }

    // Campo com mascara: comeca no inicio e so os numeros sao digitados. O valor so vale ao SAIR do campo, por isso o Tab no fim.
    void EscreveMascara(Janela j, Controle campo, string valor)
    {
        VeSeMandaramParar();
        uint pid, dele = GetWindowThreadProcessId(campo.H, out pid), meu = GetCurrentThreadId(); IntPtr r;
        SetForegroundWindow(j.H); AttachThreadInput(meu, dele, true);
        try { SetFocus(campo.H); } finally { AttachThreadInput(meu, dele, false); }
        Enviar(campo.H, 0x100, new IntPtr(0x24), new IntPtr(1), 2, 3000, out r); // Home
        foreach (char c in valor) if (char.IsDigit(c)) { Enviar(campo.H, WM_CHAR, new IntPtr(c), new IntPtr(1), 2, 3000, out r); Thread.Sleep(60); }
        if (Texto(campo.H).Trim() != valor) // campo sem mascara: seleciona tudo e escreve com as barras. Ainda sem sair, para nada valer errado.
        {
            Enviar(campo.H, EM_SETSEL, IntPtr.Zero, new IntPtr(-1), 2, 3000, out r);
            foreach (char c in valor) { Enviar(campo.H, WM_CHAR, new IntPtr(c), new IntPtr(1), 2, 3000, out r); Thread.Sleep(60); }
        }
        string antes = Texto(campo.H).Trim(); if (antes != valor) throw new ParadaException("Escrevi " + valor + " na retirada e a tela mostra \"" + antes + "\". Nao sai do campo.");
        Postar(campo.H, 0x100, new IntPtr(9), new IntPtr(1)); Thread.Sleep(cfg.PausaMs);
        Espera(delegate { return Frente() != null; }, "a janela Retirada depois de escrever " + valor);
        var f = Frente(); if (f == null || f.H != j.H) throw new ParadaException("Apareceu uma tela ao escrever " + valor + " na retirada: " + Descreve(f));
        Espera(delegate { return !TemFoco(campo); }, "sair do campo da retirada");
        string lido = Texto(campo.H).Trim(); if (lido != valor) throw new ParadaException("Escrevi " + valor + " na retirada e a tela mostra \"" + lido + "\".");
    }

    // Na tela de verdade (SRV-MED-ROBO, 30/12) a data e a hora sao TwwDBDateTimePicker, sem "edit" no nome. So a janela Retirada aceita essa classe.
    static List<Controle> CamposRetirada(Janela j, string formato)
    {
        var l = Controles(j.H).FindAll(delegate(Controle c) { return c.Habilitado && (c.EhCampo || c.Classe.IndexOf("DateTimePicker", StringComparison.OrdinalIgnoreCase) >= 0) && Regex.IsMatch(c.Texto.Trim(), formato); });
        l.RemoveAll(delegate(Controle c) { return Controles(c.H).Exists(delegate(Controle f) { return l.Exists(delegate(Controle g) { return g.H == f.H; }); }); }); // campo dentro do outro: fica o de dentro
        return l;
    }

    void MarcaRetirada(Janela j, DateTime quando)
    {
        string data = quando.ToString("dd'/'MM'/'yyyy"), hora = quando.ToString("HH':'mm");
        var d = CamposRetirada(j, @"^\d\d/\d\d/\d{4}$");
        var h = CamposRetirada(j, @"^\d\d:\d\d$");
        if (d.Count != 1 || h.Count != 1) throw new ParadaException("Nao achei a data e a hora na janela Retirada.");
        EscreveMascara(j, d[0], data); EscreveMascara(j, h[0], hora);
        if (Texto(d[0].H).Trim() != data || Texto(h[0].H).Trim() != hora) throw new ParadaException("A retirada nao ficou " + data + " " + hora + ".");
        avisos.Add("RETIRADA " + data + " " + hora); diz("Retirada: " + data + " " + hora);
    }

    public static void ConfereAprovacao(string pedido, string numero, string cliente, decimal valor, DateTime quando, Config c, string registro, bool valendo)
    {
        if (!Regex.IsMatch(pedido ?? "", @"^\d+$") || !Regex.IsMatch(numero ?? "", @"^\d{5,8}$") || valor <= 0) throw new ParadaException("Preciso do pedido, do orcamento e do valor pago.");
        if (Array.IndexOf(c.ClientesLiberados.Split(new char[] { ',', ' ' }, StringSplitOptions.RemoveEmptyEntries), cliente) < 0) throw new ParadaException("Cliente fora da lista liberada para teste (clientes_liberados).");
        if (!Regex.IsMatch(c.CodigoFuncionario, @"^\d+$")) throw new ParadaException("Falta o codigo_funcionario na configuracao.");
        if (quando <= DateTime.Now || quando > DateTime.Now.AddDays(60) || quando.DayOfWeek == DayOfWeek.Sunday) throw new ParadaException("Data de retirada invalida: " + quando.ToString("dd'/'MM'/'yyyy HH':'mm") + ".");
        if (valendo && File.Exists(registro))
            foreach (string l in File.ReadAllLines(registro, Encoding.UTF8))
            {
                var k = l.Split(';');
                if (k.Length > 5 && k[5] == numero && (k[4] == "APROVADO" || k[4] == "APROVANDO")) throw new ParadaException("O orcamento " + numero + " ja foi aprovado (ou parou no meio) em " + k[0] + ". Nao repito.");
            }
    }

    public bool Aprova(string pedido, string numero, string cliente, decimal valor, DateTime quando, bool valendo)
    {
        var relogio = Stopwatch.StartNew(); bool podeTerAprovado = false; var linha = new Pedido { NumeroPedido = pedido, Requisicao = numero, Serie = "0" };
        orcamento = numero; preco = valor.ToString("N2", CultureInfo.GetCultureInfo("pt-BR")); avisos.Clear(); vezes.Clear(); passouFuncionario = false; aprovando = false;
        try
        {
            ConfereAprovacao(pedido, numero, cliente, valor, quando, cfg, Path.Combine(cfg.PastaRegistro, "registro.csv"), valendo);
            Janela moby = null; Espera(delegate { return (moby = Frente()) != null; }, "o MobyPharma");
            if (!Casa(moby.Titulo, T_MOBY)) throw new ParadaException("Deixe o MobyPharma na frente, sem outra janela do sistema. Agora esta " + Descreve(moby));
            ConfereTelaDoPedido(linha, moby);
            var grades = Controles(moby.H).FindAll(delegate(Controle c) { return c.Habilitado && Regex.IsMatch(c.Classe, cfg.ClasseGrade); });
            grades.Sort(delegate(Controle a, Controle b) { return (b.L * b.A).CompareTo(a.L * a.A); });
            var g = grades.Find(delegate(Controle c) { return LeLinha(moby, c) != null; });
            if (g == null) throw new ParadaException("Nao achei a lista de orcamentos do pedido.");
            var lista = LeLista(moby, g); int i = lista.FindIndex(delegate(Item x) { return x.Numero == numero; });
            if (i < 0 || !lista[i].Disponivel) throw new ParadaException("O orcamento " + numero + (i < 0 ? " nao esta neste pedido." : " esta " + lista[i].Situacao + "."));
            if (lista[i].Valor != valor) throw new ParadaException("O orcamento " + numero + " vale " + lista[i].Valor.ToString("0.00", CultureInfo.InvariantCulture) + " e eu esperava " + valor.ToString("0.00", CultureInfo.InvariantCulture) + ".");
            var ponto = new IntPtr(((cfg.PrimeiraLinha + cfg.AlturaLinha * i) << 16) | 60);
            Postar(g.H, 0x201, new IntPtr(1), ponto); Postar(g.H, 0x202, IntPtr.Zero, ponto); Thread.Sleep(300); NaLinha(moby, g, numero);
            diz("Orcamento " + numero + " marcado na lista, " + preco); aprovando = true; Clica(moby, "Aprovar Orc.");

            Janela rec = null;
            Espera(delegate
            {
                var f = Frente(); if (f == null || f.H == moby.H) return false;
                if (!Casa(f.Titulo, T_FUNDO)) throw new ParadaException("Tela que eu nao conheco: " + Descreve(f));
                if (!Mostra(f, numero)) return false; // a que ja estava ao fundo conta so depois de carregar este orcamento
                rec = f; return true;
            }, "a formula do orcamento " + numero);
            if (!Campos(rec.H, false).Exists(delegate(Controle c) { return c.Texto.Trim().TrimStart('0') == cliente; })) throw new ParadaException("A formula aberta nao e do cliente " + cliente + ".");
            bool qsp = LeQsp(rec); diz("Formula do orcamento " + numero + " aberta, Q.S.P.: " + (qsp ? "S" : "N"));
            Clica(rec, "OK");

            var quieto = Stopwatch.StartNew(); string anterior = ""; bool retirada = false, capacidade = false, pendentes = false, ficha = false; var fim = DateTime.Now.AddSeconds(cfg.EsperaTelaSegundos);
            while (true)
            {
                VeSeMandaramParar(); var j = Frente();
                // Acabou quando a formula sai da tela e nada mais aparece por 4 s. A janela "Receitas" pode continuar aberta ao fundo, vazia (visto em 28/12).
                if (retirada && ficha && j != null && (j.H == moby.H || (j.H == rec.H && !Mostra(rec, numero)))) { if (quieto.ElapsedMilliseconds > 4000) break; Thread.Sleep(200); continue; }
                quieto.Restart();
                if (j == null || j.H == moby.H || j.H == rec.H || Assinatura(j) == anterior)
                {
                    if (DateTime.Now > fim) throw new ParadaException("A tela nao andou em " + cfg.EsperaTelaSegundos + " s. Na frente esta " + Descreve(j));
                    Thread.Sleep(200); continue;
                }
                string agora = Assinatura(j); Regra regra = null; foreach (var r in Regras) if (Casa(j.Titulo, r.Titulo)) regra = r;
                string nome = regra == null ? "" : regra.Nome;
                if (Casa(j.Titulo, T_FUNC)) { PreencheFuncionario(j); agora = Assinatura(j); Clica(j, "OK"); }
                else if (Casa(j.Titulo, T_CONFIRMA))
                {
                    // O funcionario nem sempre e perguntado de novo (visto em 28/12). Sem ele, so segue se ler "Dados corretos?" na tela.
                    if (podeTerAprovado || !SaoBotoes(j, "Sim", "Nao") || (!passouFuncionario && !Controles(j.H).Exists(delegate(Controle c) { return !c.EhBotao && Limpa(c.Texto).IndexOf("dados corretos") >= 0; }))) throw new ParadaException("Confirmacao fora da ordem esperada: " + Descreve(j));
                    foreach (var c in Controles(j.H)) if (!c.EhBotao && c.Texto.Trim().Length > 3 && Limpa(c.Texto).IndexOf("dados corretos") < 0) throw new ParadaException("A confirmacao nao e \"Dados corretos?\": " + c.Texto);
                    if (!valendo)
                    {
                        Clica(j, "Nao"); Espera(delegate { var f = Frente(); return f != null && f.H == rec.H; }, "a volta para a formula");
                        Clica(rec, "Cancelar"); bool descartou = false;
                        Espera(delegate
                        {
                            var f = Frente(); if (f == null) return false; if (f.H == moby.H) return true; if (f.H == rec.H) return !Mostra(rec, numero);
                            if (!EhPergunta(f, "confirma cancelamento")) throw new ParadaException("Tela que eu nao conheco ao cancelar: " + Descreve(f));
                            if (!descartou) { descartou = true; Clica(f, "Sim"); } return false;
                        }, "o fim do cancelamento");
                        Registra(linha, "ENSAIO", "aprovacao"); diz("Ensaio da aprovacao pronto em " + (int)relogio.Elapsed.TotalSeconds + " s: respondi Nao em \"Dados corretos?\" e cancelei. Nada foi aprovado."); return true;
                    }
                    podeTerAprovado = true; Registra(linha, "APROVANDO", ""); diz("Dados corretos? Sim. A partir daqui o orcamento pode virar requisicao."); Clica(j, "Sim");
                }
                else if (nome == "Cadastro do cliente" && !podeTerAprovado) { Conta(regra); diz(nome + ": " + regra.Botao); Clica(j, regra.Botao); }
                else if (!podeTerAprovado && !(nome == "Aviso do componente" && SaoBotoes(j, "Fechar"))) throw new ParadaException("Tela fora da ordem esperada: " + Descreve(j));
                else if (nome == "Aviso do componente" && SaoBotoes(j, "Fechar")) { Conta(regra); foreach (var c in Controles(j.H)) if (!c.EhBotao && c.Texto.Trim().Length > 3) avisos.Add(c.Texto.Trim()); Clica(j, "Fechar"); }
                else if (nome == "Q.S.P.?") { Conta(regra); if (vezes[nome] > 1) throw new ParadaException("A tela perguntou o Q.S.P. mais de uma vez."); diz("Q.S.P.: " + (qsp ? "Sim" : "Nao")); Clica(j, qsp ? "Sim" : "Nao"); }
                else if (Array.IndexOf(Aprovacao, nome) >= 0) { Conta(regra); diz(nome + ": " + regra.Botao); Clica(j, regra.Botao); }
                else if (nome == "Acrescimo e desconto")
                {
                    Conta(regra); var c = Campos(j.H, false).FindAll(delegate(Controle k) { return Reais(k) >= 0; });
                    // O cliente ja pagou este valor. Se a tela mostrar outro, uma pessoa decide.
                    if (c.Count == 0 || Reais(c[c.Count - 1]) != valor) throw new ParadaException("O preco final na aprovacao e " + (c.Count == 0 ? "ilegivel" : Texto(c[c.Count - 1].H).Trim()) + " e o cliente pagou " + preco + ".");
                    diz("Preco final conferido: " + preco); Clica(j, regra.Botao);
                }
                else if (nome == "Retirada") { Conta(regra); MarcaRetirada(j, quando); agora = Assinatura(j); retirada = true; Clica(j, regra.Botao); }
                else if (retirada && !capacidade && !pendentes && Casa(j.Titulo, @"^Aten..o!?$") && SoSimNao(j, "capacidade de entrega")) { capacidade = true; avisos.Add("CAPACIDADE DE ENTREGA: segui"); diz("Aviso de capacidade de entrega: Sim"); Clica(j, "Sim"); }
                // "O(s) orcamento(s) abaixo estao pendentes": Incluir Proximo aprovaria outro orcamento sozinho. Um por vez, sempre Cancelar.
                else if (retirada && !pendentes && Casa(j.Titulo, @"^Aten..o!?$") && SaoBotoes(j, "Incluir Proximo", "Cancelar")) { pendentes = true; diz("Outros orcamentos pendentes: nao incluo"); Clica(j, "Cancelar"); }
                // Ricardo, 27/12: responder sempre Nao as duas perguntas de impressao.
                else if (retirada && !ficha && Casa(j.Titulo, "^Ficha de Pesagem$") && SaoBotoes(j, "Sim", "Nao")) { ficha = true; diz("Imprimir ficha de pesagem: Nao"); Clica(j, "Nao"); }
                else if (ficha && Casa(j.Titulo, T_REQ) && SaoBotoes(j, "Sim", "Nao")) { diz("Imprimir requisicao: Nao"); Clica(j, "Nao"); }
                else throw new ParadaException("Tela que eu nao conheco: " + Descreve(j));
                anterior = agora; fim = DateTime.Now.AddSeconds(cfg.EsperaTelaSegundos);
            }
            Registra(linha, "APROVADO", string.Join(" | ", avisos.ToArray()));
            diz("Orcamento " + numero + " aprovado em " + (int)relogio.Elapsed.TotalSeconds + " s. Confira no banco a requisicao, a data e a hora."); return true;
        }
        catch (Exception e)
        {
            Registra(linha, podeTerAprovado ? "APROVANDO" : "PAROU", e.Message); diz("PAREI: " + e.Message);
            diz(podeTerAprovado ? "ATENCAO: o orcamento pode ja ter virado requisicao. Confira antes de repetir." : "Nada foi aprovado por mim. A tela ficou como estava."); return false;
        }
        finally { aprovando = false; }
    }

    static bool Mostra(Janela j, string numero) { return Controles(j.H).Exists(delegate(Controle c) { return c.Texto.Trim() == numero; }); }

    void NaLinha(Janela j, Controle g, string numero)
    {
        var x = LeLinha(j, g); if (x == null || x.Numero != numero || !x.Disponivel) throw new ParadaException("Fui para a linha do orcamento " + numero + " e a tela marcou " + (x == null ? "outra coisa" : x.Numero + ", " + x.Situacao) + ".");
    }

    // ---------- o roteiro ----------
    // Varias formulas no mesmo pedido, uma depois da outra. Confere todas antes de comecar e para na primeira que falhar.
    public bool ExecutaTodas(List<Pedido> formulas, bool gravar)
    {
        var vistas = new Dictionary<string, bool>(); var gravados = new List<string>();
        try
        {
            if (formulas.Count == 0) throw new ParadaException("Nenhuma formula para este pedido na fila.");
            foreach (var p in formulas)
            {
                ConferePedido(p, cfg, Path.Combine(cfg.PastaRegistro, "registro.csv"), gravar);
                if (p.NumeroPedido != formulas[0].NumeroPedido) throw new ParadaException("As formulas sao de pedidos diferentes.");
                string chave = p.Requisicao.TrimStart('0') + "-" + int.Parse(p.Serie), quanto = p.Original == "" ? "" : string.Join("/", Esperado(p));
                if (!vistas.ContainsKey(chave)) vistas[chave] = quanto == ""; // sem o retrato do banco nao da para saber se e outra quantidade
                else if (quanto == "" || vistas[chave]) throw new ParadaException("A requisicao " + chave + " esta duas vezes na fila deste pedido.");
                chave += " " + quanto;
                if (vistas.ContainsKey(chave)) throw new ParadaException("A requisicao " + chave + " esta duas vezes na fila deste pedido, com a mesma quantidade.");
                vistas[chave] = true;
            }
        }
        catch (ParadaException e) { diz("PAREI: " + e.Message); diz("Nao comecei nenhuma formula."); return false; }
        for (int i = 0; i < formulas.Count; i++)
        {
            if (formulas.Count > 1) diz("--- Formula " + (i + 1) + " de " + formulas.Count);
            if (!Executa(formulas[i], gravar))
            {
                if (formulas.Count > 1) diz("PEDIDO INCOMPLETO: terminei " + i + " de " + formulas.Count + " formulas" + (gravados.Count > 0 ? ", orcamentos " + string.Join(",", gravados.ToArray()) : "") + ". Nao envie ao cliente antes de completar.");
                return false;
            }
            if (gravar) gravados.Add(orcamento);
        }
        if (gravar) diz("Pedido completo: " + formulas.Count + " formula(s), orcamentos " + string.Join(",", gravados.ToArray()));
        return true;
    }

    public bool Executa(Pedido p, bool gravar)
    {
        var relogio = Stopwatch.StartNew(); bool podeTerGravado = false; orcamento = preco = ""; avisos.Clear(); vezes.Clear(); passouFuncionario = false;
        try
        {
            ConferePedido(p, cfg, Path.Combine(cfg.PastaRegistro, "registro.csv"), gravar);
            var moby = AbreNovaFormula(p);
            EscolheRequisicao(p);
            ConfereFormula(p);
            if (p.Muda) MudaFormula(p);

            Clica(Ache(T_ORC), "OK");
            string anterior = "", ultima = ""; bool capacidade = false, segundoOk = false; var desdeOk = DateTime.Now;
            var fim = DateTime.Now.AddSeconds(cfg.EsperaTelaSegundos);
            while (true)
            {
                VeSeMandaramParar();
                var j = Frente();
                bool esperando = j == null || Casa(j.Titulo, T_ORC) || Casa(j.Titulo, T_MOBY) || Assinatura(j) == anterior;
                if (esperando)
                {
                    // Formula alterada: o 1o OK so leva aos componentes, e o 2o segue para o Q.S.P. (visto em 26/12). Nada foi gravado ate aqui.
                    if (j == null) desdeOk = DateTime.Now;
                    if (p.Muda && !segundoOk && !podeTerGravado && ultima == "" && j != null && Casa(j.Titulo, T_ORC) && (DateTime.Now - desdeOk).TotalSeconds > 4)
                    {
                        segundoOk = true; diz("Segundo OK, depois da mudanca"); Clica(j, "OK");
                        fim = DateTime.Now.AddSeconds(cfg.EsperaTelaSegundos);
                        continue;
                    }
                    if (DateTime.Now > fim) throw new ParadaException("A tela nao andou em " + cfg.EsperaTelaSegundos + " s. Na frente esta " + Descreve(j));
                    Thread.Sleep(200);
                    continue;
                }
                string agora = Assinatura(j);
                if (Casa(j.Titulo, T_FUNC))
                {
                    PreencheFuncionario(j);
                    agora = Assinatura(j);
                    Clica(j, "OK");
                }
                else if (Casa(j.Titulo, T_CONFIRMA))
                {
                    if (!passouFuncionario || podeTerGravado) throw new ParadaException("Confirmacao fora da ordem esperada: " + Descreve(j));
                    if (Botoes(j.H, "Sim").Count != 1 || Botoes(j.H, "Nao").Count != 1) throw new ParadaException("Confirmacao com botoes diferentes: " + Descreve(j));
                    foreach (var c in Controles(j.H))
                        if (!c.EhBotao && c.Texto.Trim().Length > 3 && Limpa(c.Texto).IndexOf("dados corretos") < 0)
                            throw new ParadaException("A confirmacao nao e \"Dados corretos?\": " + c.Texto);
                    ConfereQsp(p);
                    // Mudou algo: a formula tem de mostrar o que foi pedido, e so isso, antes de qualquer Sim.
                    if (p.Muda) ConfereCampos(Esperado(p), "antes de Dados corretos", LeOriginal(p)[0] == "CAP");
                    if (!gravar)
                    {
                        Clica(j, "Nao");
                        Espera(delegate { var f = Frente(); return f != null && Casa(f.Titulo, T_ORC); }, "a volta para a janela Orcamentos");
                        Clica(Ache(T_ORC), "Cancelar");
                        // "Dados nao gravados. Confirma cancelamento?" Sim = descartar. No sistema real o texto e desenhado e o
                        // Windows nao le (24/12): vale o titulo Atencao com so Sim e Nao, logo depois do nosso Cancelar, uma vez.
                        bool descartou = false; int qsp = 0;
                        Espera(delegate
                        {
                            var f = Frente();
                            if (f == null) return false;
                            if (f.H == moby.H || (Casa(f.Titulo, T_ORC) && EmConsulta(f))) return true;
                            if (Casa(f.Titulo, T_ORC)) return false;
                            // Com a formula alterada, o Cancelar sai dos componentes e o Q.S.P. e perguntado de novo (visto em 26/12).
                            if (Casa(f.Titulo, "^Componente$") && !descartou && qsp++ < 2) { Clica(f, "Nao"); return false; }
                            if (EhPergunta(f, "confirma cancelamento"))
                            {
                                if (!descartou) { descartou = true; Clica(f, "Sim"); }
                                return false;
                            }
                            throw new ParadaException("Tela que eu nao conheco ao cancelar: " + Descreve(f));
                        }, "o fim do cancelamento");
                        FechaOrcamentos(moby);
                        Registra(p, "ENSAIO", string.Join(" | ", avisos.ToArray()));
                        diz("Ensaio completo em " + (int)relogio.Elapsed.TotalSeconds + " s: cheguei em \"Dados corretos?\", respondi Nao e cancelei. Nada foi gravado.");
                        return true;
                    }
                    podeTerGravado = true;
                    Registra(p, "GRAVANDO", "");
                    diz("Dados corretos? Sim. A partir daqui o sistema grava.");
                    Clica(j, "Sim");
                }
                else if (Casa(j.Titulo, @"^Or.amento \d+"))
                {
                    if (!podeTerGravado) throw new ParadaException("Pergunta de mais formulas antes da hora: " + Descreve(j));
                    orcamento = Regex.Match(j.Titulo, @"\d+").Value;
                    Clica(j, "Nao");
                    break;
                }
                else if (podeTerGravado && ultima == "Retirada" && !capacidade && Casa(j.Titulo, @"^Aten..o!?$") && SoSimNao(j, "capacidade de entrega"))
                {
                    // "Capacidade de entrega em <data> esgotada! Continua?" (visto em 26/12). Regra do Ricardo, 26/12: desconsiderar sempre.
                    // O texto e desenhado e o Windows nao le: vale so logo depois de Retirada, uma vez.
                    capacidade = true; avisos.Add("CAPACIDADE DE ENTREGA: segui");
                    diz("Aviso de capacidade de entrega: Sim");
                    Clica(j, "Sim");
                }
                else
                {
                    Regra regra = null;
                    foreach (var r in Regras) if (Casa(j.Titulo, r.Titulo)) regra = r;
                    if (regra == null) throw new ParadaException("Tela que eu nao conheco: " + Descreve(j));
                    if (regra.DepoisDeGravar != podeTerGravado) throw new ParadaException("Tela fora da ordem esperada: " + Descreve(j));
                    Conta(regra); int n = vezes[regra.Nome] - 1;
                    // Mesmo titulo, mas com OK e Cancelar: "DOSAGEM ULTRAPASSADA!" (visto em 25/12). Regra do Ricardo, 25/12: aceitar quando a
                    // repeticao e igual a original. O robo nunca altera dose; se a quantidade ou os potes mudaram, vai para uma pessoa.
                    bool dosagem = false;
                    if (regra.Nome == "Aviso do componente" && Botoes(j.H, "Fechar").Count == 0)
                    {
                        var t = new List<string>();
                        foreach (var c in Controles(j.H)) if (!c.EhBotao && Regex.IsMatch(c.Texto, @"dosagem.*m.xima", RegexOptions.IgnoreCase)) t.Add(Regex.Replace(c.Texto, @"\s+", " ").Trim());
                        if (t.Count == 0 || Botoes(j.H, "OK").Count != 1 || Botoes(j.H, "Cancelar").Count != 1) throw new ParadaException("Aviso que eu nao conheco: " + Descreve(j));
                        if (p.Muda) throw new ParadaException("Dosagem ultrapassada em formula com a quantidade alterada. Vai para uma pessoa. " + t[0]);
                        dosagem = true; avisos.Add("DOSAGEM ACEITA (repeticao igual): " + t[0]);
                        diz("Dosagem ultrapassada, aceita por ser repeticao igual: " + t[0]);
                    }
                    if (regra.Nome == "Aviso do componente" && !dosagem)
                        foreach (var c in Controles(j.H))
                            if (!c.EhBotao && c.Texto.Trim().Length > 3) avisos.Add(c.Texto.Trim());
                    if (regra.Nome == "Acrescimo e desconto")
                    {
                        Desconta(j, p); agora = Assinatura(j);
                    }
                    string botao = dosagem ? "OK" : regra.Botao;
                    if (regra.Nome == "Q.S.P.?" && p.Qsp == "S")
                    {
                        // Uma pergunta por formula, sobre o ultimo componente. Outra em seguida = nao sei a qual responder Sim.
                        if (n > 0) throw new ParadaException("A tela perguntou o Q.S.P. mais de uma vez.");
                        botao = "Sim";
                    }
                    if (p.Muda && regra.Nome == "Quanto contem")
                    {
                        var o = LeOriginal(p); var novo = Esperado(p);
                        if (Numero(novo[1]) != Numero(o[2])) { TrocaContem(j, o[2], novo[1]); agora = Assinatura(j); }
                    }
                    diz(regra.Nome + ": " + botao); ultima = regra.Nome;
                    Clica(j, botao);
                }
                anterior = agora;
                fim = DateTime.Now.AddSeconds(cfg.EsperaTelaSegundos);
            }

            Registra(p, "GRAVADO", string.Join(" | ", avisos.ToArray()));
            FechaOrcamentos(moby);
            diz("Gravado o orcamento " + orcamento + (preco == "" ? "" : ", " + preco) + ", em " + (int)relogio.Elapsed.TotalSeconds + " s.");
            diz("Confira se ele apareceu no pedido. Encaminhar ao CRM e enviar ao cliente continuam com uma pessoa.");
            return true;
        }
        catch (Exception e)
        {
            Registra(p, podeTerGravado && orcamento == "" ? "GRAVANDO" : "PAROU", e.Message);
            diz("PAREI: " + e.Message);
            diz(podeTerGravado ? "ATENCAO: o orcamento pode ja ter sido gravado. Confira antes de repetir." : "Nada foi gravado por mim. A tela ficou como estava.");
            return false;
        }
    }

    Janela AbreNovaFormula(Pedido p)
    {
        var moby = Frente();
        if (moby != null && Casa(moby.Titulo, T_ORC) && EmConsulta(moby) && Ache(T_MOBY) != null) // sobrou da formula anterior
        {
            FechaOrcamentos(Ache(T_MOBY));
            moby = Frente();
        }
        if (moby == null || !Casa(moby.Titulo, T_MOBY)) throw new ParadaException("Deixe o MobyPharma aberto, na frente e sem outra janela do sistema. Agora esta " + Descreve(moby));
        if (conferido == moby.H) // segunda formula em diante: o pedido ja foi conferido, so espera o botao liberar
            Espera(delegate { var b = Botoes(moby.H, "Nova Formula"); return b.Count == 1 && b[0].Habilitado; }, "Nova Formula liberada para a proxima formula");
        else ConfereTelaDoPedido(p, moby);
        conferido = moby.H;
        diz("Pedido " + p.NumeroPedido + ": abrindo Nova Formula");
        Clica(moby, "Nova Formula");
        return moby;
    }

    void ConfereTelaDoPedido(Pedido p, Janela moby)
    {
        bool achei = false;
        foreach (var c in Controles(moby.H)) if (Regex.IsMatch(c.Texto, @"(^|\D)" + p.NumeroPedido + @"(\D|$)")) achei = true;
        if (!achei && !pergunta("Nao consigo ler o numero do pedido na tela. O pedido aberto no MobyPharma e o " + p.NumeroPedido + "?"))
            throw new ParadaException("O pedido aberto nao e o " + p.NumeroPedido + ".");
        // Data final do filtro = hoje; com data antiga o orcamento novo fica fora do pedido.
        var datas = new List<Controle>();
        foreach (var c in Controles(moby.H)) if (Regex.IsMatch(c.Texto.Trim(), @"^\d\d/\d\d/(\d\d|\d{4})$")) datas.Add(c);
        datas.Sort(delegate(Controle a, Controle b) { return Math.Abs(a.Y - b.Y) > 8 ? a.Y.CompareTo(b.Y) : a.X.CompareTo(b.X); });
        string hoje = DateTime.Now.ToString("dd'/'MM'/'yy");
        if (datas.Count >= 2)
        {
            string d = datas[1].Texto.Trim(); if (d.Length == 10) d = d.Substring(0, 6) + d.Substring(8);
            if (d != hoje) throw new ParadaException("A data final do filtro do MobyPharma e " + d + ". Mude para hoje, " + hoje + ", e abra o pedido de novo pelo CRM.");
        }
        else if (!pergunta("Nao consigo ler as datas do filtro. A data final do periodo no MobyPharma e hoje, " + hoje + "?"))
            throw new ParadaException("Ajuste a data final do filtro para hoje e abra o pedido de novo pelo CRM.");
    }

    // Janela "Atencao" so com Sim e Nao. O texto e desenhado e o Windows nao le: so usar logo depois do clique que a provoca.
    // Se der para ler algum texto, tem de ser o esperado.
    static bool EhPergunta(Janela f, string esperado) { return Limpa(f.Titulo) == "atencao" && SoSimNao(f, esperado); }
    static bool SoSimNao(Janela f, string esperado)
    {
        var cs = Controles(f.H);
        bool outroTexto = cs.Exists(delegate(Controle c) { return !c.EhBotao && c.Texto.Trim().Length > 3 && Limpa(c.Texto).IndexOf(esperado) < 0; });
        return !outroTexto && cs.FindAll(delegate(Controle c) { return c.EhBotao; }).Count == 2 && Botoes(f.H, "Sim").Count == 1 && Botoes(f.H, "Nao").Count == 1;
    }

    void EscolheRequisicao(Pedido p)
    {
        bool incluiu = false;
        Espera(delegate
        {
            var f = Frente();
            if (f == null || Casa(f.Titulo, T_REQ) || Casa(f.Titulo, T_MOBY) || Casa(f.Titulo, T_ORC)) return f != null && Casa(f.Titulo, T_REQ);
            // "Inteligencia Artificial lendo a receita. Deseja efetuar a inclusao manual?" aparece quando o pedido tem anexo (visto em 25/12).
            if (EhPergunta(f, "inclusao manual"))
            {
                if (!incluiu) { incluiu = true; diz("Aviso de inclusao manual: Sim"); Clica(f, "Sim"); }
                return false;
            }
            throw new ParadaException("Tela que eu nao conheco: " + Descreve(f));
        }, "a janela Requisicao (se ela nao abrir sozinha, clique em Novo Orc.)");
        var j = Frente();
        Clica(j, "Novo Orcamento Automatico");
        Clica(j, "Requisicao");
        List<Controle> linha = null;
        Espera(delegate { linha = Linha(Campos(j.H, true), 3); return linha != null; }, "os campos de filial, numero e serie");
        if (linha.Count != 3) throw new ParadaException("Esperava filial, numero e serie e achei " + linha.Count + " campos.");
        if (linha[0].Texto.Trim().TrimStart('0') != "1") throw new ParadaException("A filial da requisicao nao e a 1.");
        Escreve(j, linha[1], p.Requisicao);
        Escreve(j, linha[2], p.Serie);
        if (Texto(linha[1].H).Trim().TrimStart('0') != p.Requisicao.TrimStart('0')) throw new ParadaException("O numero da requisicao mudou na tela.");
        diz("Requisicao " + p.Requisicao + "-" + p.Serie);
        Clica(j, "OK");
        Espera(delegate
        {
            var f = Frente();
            if (f != null && !Casa(f.Titulo, T_REQ) && !Casa(f.Titulo, T_ORC) && !Casa(f.Titulo, T_MOBY)) throw new ParadaException("Tela que eu nao conheco: " + Descreve(f));
            return f != null && Casa(f.Titulo, T_ORC);
        }, "a formula preenchida");
    }

    void ConfereFormula(Pedido p)
    {
        Espera(delegate
        {
            var f = Ache(T_ORC); if (f == null) return false;
            return Campos(f.H, false).FindAll(delegate(Controle c) { return c.Texto.Trim().TrimStart('0') == p.Cliente; }).Count > 0;
        }, "o codigo do cliente " + p.Cliente + " na formula");
        var orc = Ache(T_ORC);
        // "Form. Repetida" = SIM. Sem essa marca, nao e repeticao.
        if (!Controles(orc.H).Exists(delegate(Controle c) { return !c.EhBotao && Limpa(c.Texto) == "sim"; }))
            throw new ParadaException("A formula nao apareceu como \"Form. Repetida: SIM\" (ou nao consegui ler). Vai para uma pessoa.");
        diz("Formula carregada: cliente " + p.Cliente + ", repetida SIM");
    }

    // ---------- inspecao: so le, e troca letras por "a" e numeros por "9" nos campos ----------
    public static string Inspeciona()
    {
        var s = new StringBuilder();
        foreach (var j in Janelas())
        {
            s.AppendLine("JANELA " + j.Classe + " ativa=" + j.Ativa + " titulo=" + Regex.Replace(j.Titulo, @"\d{4,}", "9999"));
            foreach (var c in Controles(j.H))
            {
                string t = c.Texto.Trim();
                if (!c.EhBotao) t = Regex.Replace(Regex.Replace(t, @"\p{L}", "a"), @"\d", "9");
                if (t.Length > 60) t = t.Substring(0, 60) + "...";
                s.AppendLine("  " + c.Classe + " " + (c.Habilitado ? "ligado" : "apagado") + " x=" + c.X + " y=" + c.Y + " l=" + c.L + " a=" + c.A + " \"" + t.Replace("\r", " ").Replace("\n", " ") + "\"");
            }
        }
        return s.Length == 0 ? "Nenhuma janela do MobyPharma encontrada nesta area de trabalho." : s.ToString();
    }
}
