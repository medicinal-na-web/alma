# Volta do MobyPharma para o CRM e envia o orcamento do pedido ao cliente, pela tela Enviar orcamento. Sem mouse e sem IA.
# .\enviar.ps1 <pedido> -Orcamentos 246253,246254 -Total 360,00 -Telefone 44999999999           confere tudo e PARA antes de enviar
# .\enviar.ps1 (o mesmo) -Enviar      envia de verdade, uma unica vez por pedido e lista de orcamentos
# So envia se a previa tiver exatamente esses orcamentos, esse total e esse telefone. Desmarca o link de pagamento.
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [Parameter(Mandatory = $true)][string]$Orcamentos,
    [Parameter(Mandatory = $true)][ValidatePattern('^[\d.]+,\d\d$')][string]$Total, [Parameter(Mandatory = $true)][ValidatePattern('^\d{10,11}$')][string]$Telefone,
    [switch]$Enviar, [int]$Espera = 40)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'comum.ps1')
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool PostMessageW(IntPtr h, uint m, IntPtr w, IntPtr l);'
$quero = (@($Orcamentos -split '[ ,;]+' | Where-Object { $_ }) | Sort-Object) -join ','
$log = Join-Path $PSScriptRoot 'enviados.csv'; $chave = "$Pedido;$quero"; $clicou = $false

function Um($tipo, $nome) { $x = @(Todos $crm $tipo | Where-Object { "$($_.Current.Name)".Trim() -match $nome }); if ($x.Count -eq 1) { $x[0] } }
function Previa { (Textos $crm) -join "`n" }
function Digitos($t) { "$t" -replace '\D', '' }

try {
    if ($Enviar -and (Test-Path $log) -and @(Get-Content $log | Where-Object { $_ -like "*;$chave;*" }).Count) { throw 'Este orcamento ja foi enviado, ou a tentativa ficou pela metade. Nao repito.' }
    if ((NovaFormula) -eq $true) {
        $m = @(Janela 'MobyPharma')[0]; $b = @(Todos $m | Where-Object { "$($_.Current.Name)" -replace '&', '' -eq 'Encaminhar CRM' })
        if ($b.Count -ne 1 -or !$b[0].Current.IsEnabled) { throw 'Nao achei Encaminhar CRM liberado no MobyPharma.' }
        [void][W.U]::PostMessageW([IntPtr]$b[0].Current.NativeWindowHandle, 0xF5, [IntPtr]::Zero, [IntPtr]::Zero); Diz 'Acionei Encaminhar CRM'
        [void](Aguarda 'o MobyPharma devolver o pedido' { (NovaFormula) -eq $false })
    }
    $crm = Dono; $titulo = '^Deseja enviar informa..es ao cliente'
    if (!(Um $CT::Text $titulo)) {
        $tres = Aguarda "o atendimento $Pedido aberto, com total $Total" { $k = @(Cartoes); if ($k.Count -eq 1 -and (Textos $k[0]) -contains $Total) { Aberto $Pedido } }
        Escolhe $tres 'Enviar or.amento'; Diz 'Abri Enviar orcamento'
        [void](Aguarda 'a tela de envio' { Um $CT::Text $titulo })
    }
    $campo = Aguarda 'o numero do pedido na tela de envio' { Um $CT::Edit '^Pedido' }
    if ((Digitos $campo.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).Current.Value) -notmatch "^0*31$Pedido$") { throw 'A tela de envio e de outro pedido.' }
    $para = Aguarda 'o telefone do cliente' { Um $CT::ComboBox '^Para:' }
    if ((Digitos $para.Current.Name) -notmatch "^($Telefone)+$") { throw 'O telefone da tela nao e o do cliente.' }

    # A previa em imagem nao e legivel: passa para Texto, confere e volta para Imagem.
    Aciona (Aguarda 'a opcao Texto' { Um $CT::RadioButton '^Texto$' })
    $txt = Aguarda 'a previa em texto' { $x = Previa; if ($x -match 'VALOR TOTAL') { $x } }
    $tem = (@([regex]::Matches($txt, '(?m)^\s*(\d{5,8}) - \d+ - ') | ForEach-Object { $_.Groups[1].Value }) | Sort-Object) -join ','
    if ($tem -ne $quero) { throw "A previa tem os orcamentos $tem e eu esperava $quero." }
    if ($txt -notmatch ('VALOR TOTAL: R\$ ?' + [regex]::Escape($Total) + '(\D|$)')) { throw "O total da previa nao e $Total." }
    Diz "Previa conferida: orcamentos $tem, total $Total"
    Aciona (Aguarda 'a opcao Imagem' { Um $CT::RadioButton '^Imagem$' })
    [void](Aguarda 'a previa em imagem' { (Um $CT::Image '^imagem-orcamento$') -and (Previa) -notmatch 'VALOR TOTAL' })

    $link = Aguarda 'a opcao do link de pagamento' { Um $CT::CheckBox '^Adicionar link de pagamento' }
    $marca = $link.GetCurrentPattern([Windows.Automation.TogglePattern]::Pattern)
    if ($marca.Current.ToggleState -ne 'Off') { $marca.Toggle() }
    [void](Aguarda 'o link desmarcado' { $marca.Current.ToggleState -eq 'Off' })
    $bt = @(Todos $crm $CT::Button | Where-Object { !"$($_.Current.Name)".Trim() -and $_.Current.ClassName -match 'ph-button' } | Sort-Object { $_.Current.BoundingRectangle.X })
    if ($bt.Count -ne 4 -or !$bt[3].Current.IsEnabled) { throw "Esperava 4 botoes no fim da tela de envio e achei $($bt.Count)." }
    if (!$Enviar) { Diz "Tudo conferido em $([int]$relogio.Elapsed.TotalSeconds) s. Parei antes de enviar, com a tela aberta."; exit 0 }

    Add-Content $log ('{0:yyyy-MM-dd HH:mm:ss};{1};ENVIANDO' -f (Get-Date), $chave) -Encoding ASCII
    $clicou = $true; Aciona $bt[3]; Diz 'Acionei o envio' # o da direita e o de enviar
    [void](Aguarda 'a tela de envio fechar' { !(Um $CT::Text $titulo) })
    Add-Content $log ('{0:yyyy-MM-dd HH:mm:ss};{1};TELA_FECHOU' -f (Get-Date), $chave) -Encoding ASCII
    Diz "A tela de envio fechou, em $([int]$relogio.Elapsed.TotalSeconds) s. Confira a mensagem na conversa."; exit 0
}
catch { Diz "PAREI: $($_.Exception.Message)"; if ($clicou) { Diz 'ATENCAO: o envio pode ja ter saido. Confira a conversa antes de repetir.' }; exit 1 }
