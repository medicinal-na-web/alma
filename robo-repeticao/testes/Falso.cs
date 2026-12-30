// Telas de mentira com os mesmos titulos e botoes do MobyPharma, so para testar o robo. Nao fala com nenhum sistema.
using System; using System.Drawing; using System.IO; using System.Windows.Forms; using System.Collections.Generic;
// Lista de orcamentos como a do sistema real: o Windows nao le, Ctrl+C copia a linha com os titulos, botao direito marca a linha e abre um menu do Windows.
class Grade : Control {
    [System.Runtime.InteropServices.DllImport("user32.dll")] static extern IntPtr CreatePopupMenu();
    [System.Runtime.InteropServices.DllImport("user32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] static extern bool AppendMenuW(IntPtr m, uint f, IntPtr id, string s);
    [System.Runtime.InteropServices.DllImport("user32.dll")] static extern int TrackPopupMenu(IntPtr m, uint f, int x, int y, int r, IntPtr h, IntPtr z);
    public string cen; public Action<string> L; public Action aviso; int sel = 2;
    public string[][] linhas = { new[] { "246254", "Disponível", "180,00" }, new[] { "246258", "Disponível", "1.200,00" }, new[] { "246253", "Disponível", "90,00" }, new[] { "246260", "Disponível", "470,70" } };
    public Grade() { SetStyle(ControlStyles.Selectable, true); }
    protected override bool IsInputKey(Keys k) { return true; }
    protected override void OnKeyDown(KeyEventArgs e) {
        if (e.KeyCode == Keys.Up && sel > 0) sel--; if (e.KeyCode == Keys.Down && sel < linhas.Length - 1) sel++;
        if (e.KeyCode == Keys.C && e.Control) Clipboard.SetText("Status\tOrçamento\tDescrição\tVlr. Líquido\r\n" + linhas[sel][1] + "\t" + linhas[sel][0] + "\tFORMULA\t" + linhas[sel][2] + "\r\n");
    }
    protected override void OnMouseDown(MouseEventArgs e) { Focus(); int i = (e.Y - 20) / 17 + (cen == "escolhalinha" ? 1 : 0); if (i >= 0 && i < linhas.Length) sel = i; }
    protected override void OnMouseUp(MouseEventArgs e) {
        if (e.Button != MouseButtons.Right) return;
        var m = CreatePopupMenu(); int n = 1; var p = PointToScreen(e.Location);
        foreach (var s in cen == "escolhamenu" ? new[] { "&Excluir", "&Alterar" } : new[] { "&Disponível", "&Indisponível", "&Cancelado", "&Não Trabalha" }) AppendMenuW(m, n == 1 ? 3u : 0u, new IntPtr(n++), s);
        int r = TrackPopupMenu(m, 0x100, p.X, p.Y, 0, Handle, IntPtr.Zero); if (r == 0) return;
        L("MENU " + r + " em " + linhas[sel][0]); if (cen == "escolhaaviso") aviso(); if (cen != "escolhanaomuda") linhas[sel][1] = new[] { "", "Disponível", "Indisponível", "Cancelado", "Não Trabalha" }[r];
    }
}
// Campo com o nome de classe da tela real de 30/12 (InfoPower): um EDIT registrado com outro nome.
class Picker : TextBox {
    [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
    struct WC { public uint style; public IntPtr proc; public int cx, wx; public IntPtr inst, icon, cursor, fundo; public IntPtr menu; public IntPtr nome; }
    [System.Runtime.InteropServices.DllImport("user32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] static extern bool GetClassInfoW(IntPtr i, string n, out WC w);
    [System.Runtime.InteropServices.DllImport("user32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] static extern ushort RegisterClassW(ref WC w);
    static bool feito;
    protected override CreateParams CreateParams { get {
        if (!feito) { WC w; GetClassInfoW(IntPtr.Zero, "EDIT", out w); w.style |= 0x4000; w.nome = System.Runtime.InteropServices.Marshal.StringToHGlobalUni("TwwDBDateTimePicker"); RegisterClassW(ref w); feito = true; }
        var c = base.CreateParams; c.ClassName = "TwwDBDateTimePicker"; return c; } }
}
class Falso {
    static string cen, log; static Form moby, orc, fundo; static Button bok, bca; static TextBox contem, volume, potes; static CheckBox cxQsp; static int vez = 0;
    static bool Cap { get { return cen == "capsula" || cen == "avisovolume" || cen == "mexeucontem" || cen == "semcaixas" || cen == "real" || cen == "recalcula" || cen == "contemestranho" || cen == "telanocampo"; } }
    static bool Real { get { return cen == "real" || cen == "recalcula" || cen == "contemestranho" || cen == "telanocampo"; } } // como na tela de 26/12: as telas abrem ao sair do cliente e a formula alterada pede 2 OK
    static bool recebeu = false, alterou = false; static int oks = 0;
    static void Consulta() { bok.Enabled = bca.Enabled = false; } // no sistema real a janela Orcamentos fica aberta, em consulta
    static void L(string s) { File.AppendAllText(log, s + "\n"); }
    static Form J(string t, int w, int h) { return new Form { Text = t, Width = w, Height = h, StartPosition = FormStartPosition.CenterScreen }; }
    static Button B(Form f, string t, int x, int y, EventHandler e) { var b = new Button { Text = t, Left = x, Top = y, Width = 150 }; if (e != null) b.Click += e; f.Controls.Add(b); return b; }
    static bool pk = false; static TextBox E(Control f, string t, int x, int y, bool on) { var b = (pk ? new Picker() : new TextBox()); b.Text = t; b.Left = x; b.Top = y; b.Width = 60; b.Enabled = on; f.Controls.Add(b); return b; }
    static string D(string titulo, string texto, params string[] bs) {
        string r = "X"; var f = J(titulo, 420, 220); if (titulo == "Atenção" && cen != "outraatencao") f.Paint += (o, e) => e.Graphics.DrawString(texto, f.Font, Brushes.Black, 5, 5); // como no sistema real: texto desenhado, ilegivel para o robo
        else f.Controls.Add(new TextBox { Text = texto, Multiline = true, ReadOnly = true, Width = 300, Height = 60 });
        int x = 5; foreach (var b in bs) { var n = b; B(f, b, x, 100, delegate { r = n.Replace("&", ""); f.Close(); }).Width = 90; x += 100; }
        f.ShowDialog(); L(titulo + "=" + r); return r;
    }
    [STAThread] internal static void Main(string[] a) {
        cen = a[0]; log = a[1];
        moby = J("FórmulaCerta - MobyPharma 6.0.563", 900, 500);
        string ped = cen == "outropedido" ? "10799999" : "10717815";
        moby.Controls.Add(new Label { Text = "Canal: WhatsApp - Filial/Número Pedido: 0031/" + ped + " - Atendente", Top = 60, Width = 600 });
        E(moby, "20/12/26", 5, 5, true); E(moby, cen == "datavelha" ? "23/12/26" : DateTime.Now.ToString("dd'/'MM'/'yy"), 90, 5, true);
        B(moby, "&Nova Fórmula", 5, 200, delegate { moby.BeginInvoke((Action)Nova); });
        B(moby, "Encaminhar CRM", 200, 200, delegate { L("ENCAMINHOU"); });
        if (cen == "orcaberta") moby.Shown += delegate { var o = J("FórmulaCerta - Orçamentos 6.0.1148", 700, 300); B(o, "&OK", 5, 5, null).Enabled = B(o, "&Cancelar", 200, 5, null).Enabled = false; o.FormClosed += delegate { L("fechou a que sobrou"); }; o.Show(); };
        if (cen.StartsWith("aprova")) B(moby, "Aprovar Orc.", 400, 200, delegate { L("APROVAR"); moby.BeginInvoke((Action)Aprova); });
        if (cen.StartsWith("escolha") || cen.StartsWith("aprova")) {
            moby.Controls.Add(new Panel { Left = 5, Top = 250, Width = 700, Height = 190 }); // outra lista, maior, que nao e a de orcamentos
            var g = new Grade { cen = cen, L = L, Left = 5, Top = 90, Width = 600, Height = 100, aviso = delegate { D("Aviso", "Motivo do cancelamento", "OK"); } }; moby.Controls.Add(g);
            if (cen == "escolhajacancelado") g.linhas[0][1] = "Cancelado";
        }
        if (cen == "aprovafundo") moby.Shown += delegate { fundo = J("FórmulaCerta - Receitas 6.0.1148", 800, 450); B(fundo, "&OK", 600, 5, null).Enabled = false; fundo.Show(); moby.Activate(); }; // sobrou, vazia, da formula anterior (visto em 28/12)
        Application.Run(moby);
    }
    // Aprovacao, na ordem vista em 27/12: funcionario, Dados Corretos?, Q.S.P., volume, embalagem, pagamento, preco, retirada, pendentes, impressao.
    static void Aprova() {
        var r = fundo ?? J("FórmulaCerta - Receitas 6.0.1148", 800, 450); bool dentro = true; r.Controls.Clear();
        Action sai = delegate { dentro = false; if (fundo != null) r.Controls.Clear(); else r.Close(); };
        E(r, cen == "aprovaoutro" ? "999999" : "246258", 5, 5, false); E(r, cen == "aprovacliente" ? "77" : "53", 5, 40, true);
        var x = new CheckBox { Text = "Q. S. P.", FlatStyle = FlatStyle.System, Left = 300, Top = 140, Checked = cen != "aprovanaoqsp" }; r.Controls.Add(x);
        B(r, "&OK", 600, 5, delegate { r.BeginInvoke((Action)delegate {
            if (cen != "aprovafundo") { var f = J("Funcionário Recepção", 420, 200); E(f, "1", 5, 5, true); var c = E(f, "5040", 80, 5, true); B(f, "&OK", 5, 80, delegate { f.Close(); }); B(f, "&Cancelar", 200, 80, null); f.ShowDialog(); L("func=" + c.Text); }
            if (D("Confirmação", "Dados Corretos?", "&Sim", "&Não") != "Sim") return;
            L("COMECOU"); D("Componente", "", "&Sim", "&Não", "Cancelar"); D("Volume-Base 20,00 G", "20,00", "&Ok", "&Cancelar"); D("Embalagem", "536", "&Ok", "&Cancelar"); D("Condições de Pagamento", "", "&OK", "&Cancelar");
            var p = J("Acréscimo e Desconto", 420, 300); E(p, "R$1200,00", 200, 5, false).Width = 90; E(p, cen == "aprovapreco" ? "R$1100,00" : "R$1200,00", 200, 120, false).Width = 90; B(p, "&OK", 5, 180, delegate { p.Close(); }); B(p, "&Cancelar", 200, 180, null); p.ShowDialog();
            var t = J("Retirada", 420, 220); pk = cen.StartsWith("aprovapicker"); var d = Mascara(t, "25/12/2026", 5); var h = Mascara(t, "12:22", 40); if (pk) { E(t, "", 300, 5, true).Visible = false; E(t, "", 300, 40, true).Visible = false; L("CLASSE"); } pk = false; string data = d.Text, hora = h.Text; // o valor so vale ao sair do campo
            d.Leave += delegate { data = d.Text; if (cen == "aprovadatarecusada") D("Atenção!", "Data de retirada deve ser maior ou igual a data de entrada!", "OK"); }; h.Leave += delegate { hora = h.Text; };
            B(t, "&OK", 5, 100, delegate { t.Close(); }); B(t, "&Cancelar", 200, 100, null); t.FormClosing += delegate { L("RETIRADA=" + data + " " + hora); }; t.ShowDialog();
            if (cen == "aprovacapacidade") D("Atenção!", "Capacidade de entrega em 01/02/2027 (Segunda) esgotada! Continua?", "&Sim", "&Não");
            if (cen != "aprovaunico") D("Atenção!", "", "Incluir Próximo", "&Cancelar"); if (cen == "aprovaerro") D("Erro", "Falha ao gravar", "OK");
            D("Ficha de Pesagem", "", "&Sim", "&Não"); D("Requisição", "", "&Sim", "&Não"); sai(); }); });
        B(r, "&Cancelar", 600, 40, delegate { r.BeginInvoke((Action)delegate { if (D("Atenção", "Dados não gravados. Confirma cancelamento?", "&Sim", "&Não") == "Sim") { L("DESCARTOU"); sai(); } }); });
        if (fundo != null) { r.Activate(); return; }
        r.FormClosing += (o, e) => { e.Cancel = dentro; }; r.ShowDialog();
    }
    static TextBox Mascara(Form f, string t, int y) { // digita por cima, pulando a barra, como o campo real
        var b = E(f, t, 100, y, true); b.Width = 90; if (cen == "aprovapickersolto") return b; // sem mascara: o que se digita entra no meio
        b.KeyPress += (o, e) => { e.Handled = true; if (!char.IsDigit(e.KeyChar)) return; int i = b.SelectionStart; while (i < b.Text.Length && !char.IsDigit(b.Text[i])) i++; if (i >= b.Text.Length) return; b.Text = b.Text.Substring(0, i) + e.KeyChar + b.Text.Substring(i + 1); b.SelectionStart = i + 1; };
        return b; }
    static void Nova() {
        if (cen == "outrapergunta") D("Aviso", "Apagar tudo?", "&Sim", "&Não");
        if (cen == "ia") D("Atenção", "Inteligência Artificial lendo a receita. Deseja efetuar a inclusão manual?", "&Sim", "&Não");
        orc = J("FórmulaCerta - Orçamentos 6.0.1148", 800, 450);
        E(orc, "0", 5, 5, false); var cli = E(orc, "", 5, 40, true); volume = E(orc, "", 60, 80, true); E(orc, "2880", 300, 80, true); potes = E(orc, "", 5, 120, true); E(orc, "1", 100, 120, true); contem = E(orc, "", 5, 160, true);
        var forma = new ComboBox { Left = 5, Top = 80, Width = 45 }; forma.Text = "5"; orc.Controls.Add(forma);
        if (cen != "semcaixas") foreach (var k in new[] { "Lib.Prolongada", "Blister" }) orc.Controls.Add(new CheckBox { Text = k, FlatStyle = FlatStyle.System, Left = 400, Top = k == "Blister" ? 160 : 120, Height = 20 });
        if (cen == "avisovolume") volume.Leave += delegate { D("Aviso", "Volume alterado", "OK"); };
        if (cen == "mexeucontem") volume.Leave += delegate { contem.Text = "9,00"; };
        var rep = new ComboBox { Left = 100, Top = 40, Width = 80 }; rep.Items.AddRange(new object[] { "SIM", "NÃO" }); orc.Controls.Add(rep);
        cxQsp = new CheckBox { Text = "Q. S. P.", FlatStyle = FlatStyle.System, Left = 300, Top = 140 }; orc.Controls.Add(cxQsp);
        recebeu = alterou = false; oks = 0;
        if (Real) { cli.Leave += delegate { if (!recebeu && cli.Text != "") Recebe(); }; volume.TextChanged += delegate { alterou = recebeu; }; potes.TextChanged += delegate { alterou = recebeu; }; }
        bok = B(orc, "&OK", 600, 5, delegate { L("OK " + ++oks); if (!(alterou && oks == 1)) orc.BeginInvoke((Action)Fluxo); });
        bca = B(orc, "&Cancelar", 600, 40, delegate { orc.BeginInvoke((Action)delegate { if (alterou) D("Componente", "", "&Sim", "&Não", "Cancelar"); if (D("Atenção", cen == "outraatencao" ? "Excluir o pedido inteiro?" : "Dados não gravados. Confirma cancelamento?", "&Sim", "&Não") == "Sim") { L("orc=Cancelar"); Consulta(); } }); });
        orc.FormClosed += delegate { L("orc=Fechou"); };
        orc.Shown += delegate { orc.BeginInvoke((Action)delegate { Requisicao(cli, rep); }); };
        orc.ShowDialog();
    }
    static void Requisicao(TextBox cli, ComboBox rep) {
        var f = J("Requisição", 500, 350); E(f, "0001", 5, 5, false);
        var g1 = new Panel { Top = 30, Height = 60, Width = 400 }; f.Controls.Add(g1);
        g1.Controls.Add(new RadioButton { Text = "Novo Orçamento Automático", Width = 300, Checked = true }); g1.Controls.Add(new RadioButton { Text = "Novo Orçamento Manual", Top = 25, Width = 300 });
        TextBox fi = null, n = null, s = null; var g = new Panel { Top = 100, Height = 90, Width = 480 }; f.Controls.Add(g);
        int y = 0; foreach (var t in new[] { "Nenhuma", "Fórmula", "&Requisição" }) { var r = new RadioButton { Text = t, Top = y, Checked = y == 0 }; g.Controls.Add(r); y += 25;
            if (y == 75) r.CheckedChanged += delegate { if (r.Checked && fi == null) { fi = E(g, "0001", 200, 30, true); n = E(g, "", 270, 30, true); s = E(g, "0", 340, 30, true); n.MaxLength = 6; } }; }
        B(f, "&OK", 5, 220, delegate { L("req=" + n.Text + "-" + s.Text); f.Close(); }); B(f, "&Cancelar", 200, 220, null);
        f.ShowDialog();
        System.Threading.Thread.Sleep(400); contem.Text = Cap ? "3,00" : "90,00"; volume.Text = Cap ? "120,00" : "1,00"; potes.Text = "1"; cli.Text = cen == "outrocliente" ? "77" : "53"; rep.Text = cen == "naorepetida" ? "NÃO" : "SIM"; if (Real) cli.Focus();
    }
    static void Recebe() { recebeu = true;
        if (cen == "telanocampo") D("Aviso", "Cliente bloqueado", "OK");
        D("Cadastro de Clientes", "cadastro", "&Atualizar", "&Cancelar");
        var f = J("Funcionário Recepção", 420, 200); E(f, "1", 5, 5, true); var c = E(f, "", 80, 5, true); E(f, "", 150, 5, false);
        B(f, "&OK", 5, 80, delegate { f.Close(); }); B(f, "&Cancelar", 200, 80, null); f.ShowDialog(); L("func=" + c.Text); }
    static void Acrescimo() {
        var f = J("Acréscimo e Desconto", 420, 300); f.Controls.Add(new Label { Text = "Preço Final", Top = 150 }); E(f, "R$180,00", 200, 5, false); E(f, "0", 100, 40, true); E(f, "R$0,00", 200, 40, true);
        var pc = E(f, "0", 100, 75, true); var vd = E(f, "R$0,00", 200, 75, true); var fim = E(f, "R$180,00", 200, 120, false); f.Controls.SetChildIndex(pc, 0); f.ActiveControl = pc;
        // Como no sistema real (27/12): o % so preenche o R$, e o preco final so muda ao sair do R$.
        Func<string, decimal> v = delegate(string x) { return decimal.Parse(x.Replace("R$", "").Replace(",", "."), System.Globalization.CultureInfo.InvariantCulture); };
        Func<decimal, string> r = delegate(decimal x) { return x.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture).Replace(".", ","); };
        pc.Leave += delegate { vd.Text = r(180m * v(pc.Text) / 100); };
        vd.Leave += delegate { if (cen != "descontorecusado") fim.Text = "R$" + r(180m - v(vd.Text)); };
        B(f, "&OK", 5, 180, delegate { f.Close(); }); B(f, "&Cancelar", 200, 180, null); f.ShowDialog(); L("desconto=" + v(vd.Text) + " final=" + fim.Text);
    }
    static void Fluxo() {
        if (!recebeu) Recebe();
        if (cen == "reaproveita") { // a mesma janela volta com outro texto
            var av = J("Atenção!", 420, 200); var tx = new TextBox { Multiline = true, ReadOnly = true, Width = 300, Height = 60 }; av.Controls.Add(tx);
            B(av, "&Fechar", 5, 100, delegate { av.Hide(); });
            tx.Text = "AVISO UM"; av.ShowDialog(); L("av1"); tx.Text = "AVISO DOIS"; av.ShowDialog(); L("av2"); }
        else { D("Atenção!", "**DOSE SEMPRE EM MCG**", "&Fechar"); D("Atenção!", "VIT D", "&Fechar"); }
        if (cen == "desconhecida") D("Interações graves", "Risco", "&Continuar", "&Cancelar");
        if (cen == "dosagem") D("Atenção!", "- Dosagem externa máxima: 2,00 %", "&OK", "&Cancelar");
        if (cen == "outroaviso") D("Atenção!", "Componente vencido", "&OK", "&Cancelar");
        if (cen == "travada") { System.Threading.Thread.Sleep(12000); return; }
        if (cen != "semqsp") cxQsp.Checked = D("Componente", "", "&Sim", "&Não", "Cancelar") == "Sim" && cen != "naomarcou";
        if (cen == "doisqsp") D("Componente", "", "&Sim", "&Não", "Cancelar");
        if (cen == "recalcula") contem.Text = "2,00"; if (cen == "contemestranho") contem.Text = "0,50";
        if (!Real) { var vb = J("Volume-Base 1,00 UN", 420, 200); var q = E(vb, contem.Text, 5, 5, true);
        B(vb, "&Ok", 5, 80, delegate { if (cen != "naomudou") contem.Text = decimal.Parse(q.Text.Replace(",", "."), System.Globalization.CultureInfo.InvariantCulture).ToString("0.00", System.Globalization.CultureInfo.InvariantCulture).Replace(".", ","); vb.Close(); });
        B(vb, "&Cancelar", 200, 80, null); vb.ShowDialog(); } L("contem=" + contem.Text); L("volume=" + volume.Text + " potes=" + potes.Text);
        if (D("Confirmação", cen == "outraconfirmacao" ? "Excluir a fórmula?" : "Dados Corretos?", "&Sim", "&Não") != "Sim") return;
        L("GRAVOU");
        D("Embalagem", "2880", "&Ok", "&Cancelar"); D("Condições de Pagamento", "", "&OK", "&Cancelar");
        if (cen == "erronofim") D("Erro", "Falha ao gravar", "OK");
        if (cen == "falhana2" && ++vez == 2) D("Erro", "Falha ao gravar", "OK");
        Acrescimo(); D("Retirada", "24/12/2026", "&OK", "&Cancelar", "&Recalcular");
        if (cen == "capacidade" || cen == "duascapacidades") D("Atenção!", "Capacidade de entrega em 01/02/2027 (Segunda) esgotada! Continua?", "&Sim", "&Não");
        if (cen == "duascapacidades") D("Atenção!", "Capacidade de entrega em 02/02/2027 (Terça) esgotada! Continua?", "&Sim", "&Não");
        if (cen == "outrapergunta2") D("Atenção!", "Excluir o orçamento?", "&Sim", "&Não");
        D("Orçamento " + (cen == "varias" ? 246199 + vez++ : 246199), "Mais Fórmula(s)?", "&Sim", "&Não"); Consulta();
    }
}
