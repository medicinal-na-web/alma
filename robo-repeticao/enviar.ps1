# Volta do MobyPharma para o CRM e envia o orcamento do pedido ao cliente, pela tela Enviar orcamento. Sem mouse e sem IA.
# .\enviar.ps1 <pedido> -Orcamentos 246253,246254 -Total 360,00 -Telefone 44999999999           confere tudo e PARA antes de enviar
# .\enviar.ps1 (o mesmo) -Enviar      envia de verdade, uma unica vez por pedido e lista de orcamentos
# Depois de enviar, espera o WhatsApp dizer se entregou. Saida 3 = o WhatsApp recusou (ex.: mais de 24 h sem mensagem do cliente).
# So envia se a previa tiver exatamente esses orcamentos, esse total e esse telefone. Desmarca o link de pagamento.
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [Parameter(Mandatory = $true)][string]$Orcamentos,
    [Parameter(Mandatory = $true)][ValidatePattern('^[\d.]+,\d\d$')][string]$Total, [Parameter(Mandatory = $true)][ValidatePattern('^\d{10,11}$')][string]$Telefone,
    [switch]$Enviar, [int]$Espera = 40)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'comum.ps1')
$quero = (@($Orcamentos -split '[ ,;]+' | Where-Object { $_ }) | Sort-Object) -join ','
$log = Join-Path $PSScriptRoot 'enviados.csv'; $chave = "$Pedido;$quero"; $clicou = $false

function Um($tipo, $nome) { $x = @(Todos $crm $tipo | Where-Object { "$($_.Current.Name)".Trim() -match $nome }); if ($x.Count -eq 1) { $x[0] } }
function Previa { (Textos $crm) -join "`n" }
function Digitos($t) { "$t" -replace '\D', '' }

try {
    $ja = if (Test-Path $log) { @(Get-Content $log | Where-Object { $_ -like "*;$chave;*" }) } else { @() }
    if ($Enviar -and $ja.Count -and $ja[-1] -notlike '*;NAO_ENTREGUE') { throw 'Este orcamento ja foi enviado, ou a tentativa ficou pela metade. Nao repito.' }
    VoltaAoCRM
    $crm = Dono; $titulo = '^Deseja enviar informa..es ao cliente'
    if (!(Um $CT::Text $titulo)) {
        $tres = Aguarda "o atendimento $Pedido aberto, com total $Total" { $k = @(Cartoes); if ($k.Count -eq 1 -and (Textos $k[0]) -contains $Total) { Aberto $Pedido } }
        Escolhe $tres 'Enviar or.amento' { Um $CT::Text $titulo }; Diz 'Abri Enviar orcamento'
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
    $clicou = $true; $hora = Get-Date; Aciona $bt[3]; Diz 'Acionei o envio' # o da direita e o de enviar
    [void](Aguarda 'a tela de envio fechar' { !(Um $CT::Text $titulo) })
    Add-Content $log ('{0:yyyy-MM-dd HH:mm:ss};{1};TELA_FECHOU' -f (Get-Date), $chave) -Encoding ASCII
    $e = ''; $fim = (Get-Date).AddSeconds(60)
    while (!$e -and (Get-Date) -lt $fim) { Start-Sleep 2; try { $e = Entrega @(Todos $crm | ForEach-Object { $_.Current }) $hora } catch { $e = '' } }
    if (!$e) { $e = 'SEM_CONFIRMACAO' }
    Add-Content $log ('{0:yyyy-MM-dd HH:mm:ss};{1};{2}' -f (Get-Date), $chave, $e) -Encoding ASCII
    Diz "Resposta do WhatsApp em $([int]$relogio.Elapsed.TotalSeconds) s: $e"
    if ($e -eq 'NAO_ENTREGUE') { exit 3 }; exit 0
}
catch { Diz "PAREI: $($_.Exception.Message)"; if ($clicou) { Diz 'ATENCAO: o envio pode ja ter saido. Confira a conversa antes de repetir.' }; exit 1 }
