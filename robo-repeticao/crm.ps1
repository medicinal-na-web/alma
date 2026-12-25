# Abre um pedido no MobyPharma pelo CRM do Formula Certa, no Chrome ja aberto e com login feito. Sem mouse e sem IA.
# .\crm.ps1 10718046          pesquisa, abre o atendimento, confere e PARA antes de Abrir Moby
# .\crm.ps1 10718046 -Abrir   faz o mesmo e aciona Abrir Moby
# Nunca aciona Enviar orcamento, Finalizar, Pausar nem Transferir. Nao digita senha.
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [switch]$Abrir, [int]$Espera = 40)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$AE = [Windows.Automation.AutomationElement]; $CT = [Windows.Automation.ControlType]; $relogio = [Diagnostics.Stopwatch]::StartNew()

function Diz($t) { Write-Host ('{0:HH:mm:ss}  {1}' -f (Get-Date), $t) }
function Todos($de, $tipo) {
    $cond = if ($tipo) { New-Object Windows.Automation.PropertyCondition($AE::ControlTypeProperty, $tipo) } else { [Windows.Automation.Condition]::TrueCondition }
    @($de.FindAll('Descendants', $cond))
}
function Aciona($e) { $e.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke() }
function Aguarda($oque, [scriptblock]$teste) {
    $fim = (Get-Date).AddSeconds($Espera)
    do { try { $r = & $teste } catch { $r = $null }; if ($r) { return $r }; Start-Sleep -Milliseconds 500 } while ((Get-Date) -lt $fim)
    throw "Esperei $Espera s e nao apareceu: $oque"
}
function Janela($padrao) {
    $minha = (Get-Process -Id $PID).SessionId
    @(Todos1 | Where-Object { $_.Current.Name -match $padrao -and (Get-Process -Id $_.Current.ProcessId).SessionId -eq $minha })
}
function Todos1 { @($AE::RootElement.FindAll('Children', [Windows.Automation.Condition]::TrueCondition)) }
function Cartoes { @(Todos $crm $CT::Group | Where-Object { $_.Current.ClassName -match '(^| )card-novo-atendimento( |$)' }) }
function Textos($de) { @(Todos $de $CT::Text | ForEach-Object { "$($_.Current.Name)".Trim() } | Where-Object { $_ }) }
function Menu3 { @(Todos $crm $CT::Button | Where-Object { !"$($_.Current.Name)".Trim() -and $_.Current.ClassName -match 'mat-mdc-icon-button' -and $_.Current.BoundingRectangle.Width -ge 46 }) }
function NovaFormula {
    $m = @(Janela 'MobyPharma'); if ($m.Count -ne 1) { return $null }
    $b = @(Todos $m[0] | Where-Object { $_.Current.Name -replace '&', '' -match '^Nova F.rmula$' })
    if ($b.Count -eq 1) { $b[0].Current.IsEnabled } else { $null }
}

try {
    $c = @(Janela '^Atendimentos \| F.rmula ?Certa.*Chrome'); if ($c.Count -ne 1) { throw "Preciso de um Chrome com a tela Atendimentos do CRM. Achei $($c.Count)." }
    $crm = $c[0]
    $busca = Aguarda 'a pesquisa de atendimentos' { Todos $crm $CT::Edit | Where-Object { $_.Current.Name -like 'Pesquisar por nome do cliente*' } | Select-Object -First 1 }
    if ((Menu3).Count) { throw 'Ja existe um atendimento aberto no CRM. Volte para a lista antes.' }
    if ((NovaFormula) -eq $true) { throw 'O MobyPharma ja esta com um pedido aberto. Feche antes.' }

    $v = $busca.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern); $busca.SetFocus(); $v.SetValue(''); $v.SetValue($Pedido)
    [void](Aguarda 'o numero do pedido na pesquisa' { $v.Current.Value -eq $Pedido }); Diz "Pesquisei o pedido $Pedido" # a lista filtra sozinha

    $cartao = Aguarda "um unico atendimento com o numero $Pedido" { $k = @(Cartoes); if ($k.Count -eq 1 -and (Textos $k[0]) -contains $Pedido) { $k[0] } }
    $t = Textos $cartao; $cliente = $t[0]
    $eu = @(Todos $crm $CT::Button | Where-Object { $n = "$($_.Current.Name)".Trim(); $n -and (($t -join '|') -match ('Atendente: ' + [regex]::Escape($n) + '(\||$)')) })
    if ($eu.Count -ne 1) { throw 'O atendimento nao esta no nome do usuario deste CRM. Nao assumo sozinho.' }
    if ($t -notcontains 'Em Atendimento') { throw 'O atendimento nao esta Em Atendimento.' }
    # Clicar no cartao so consulta. O telefone retoma o atendimento, que ja esta no nome deste usuario (conferido acima).
    $fone = @(Todos $cartao $CT::Group | Where-Object { $_.Current.ClassName -match 'card-novo-atendimento__header__acoes' } | ForEach-Object { Todos $_ $CT::Group } | Where-Object { !$_.Current.ClassName -and !$_.Current.Name })
    if ($fone.Count -ne 1) { throw "Achei $($fone.Count) botoes de telefone no cartao." }
    Aciona $fone[0]; Diz 'Retomei o atendimento'

    $tres = Aguarda "o atendimento $Pedido aberto para trabalhar" {
        $m = @(Menu3); $k = @(Cartoes) # a setinha de 40 px so existe fora do modo consulta
        $seta = @(Todos $crm $CT::Button | Where-Object { !"$($_.Current.Name)".Trim() -and $_.Current.ClassName -match 'mat-mdc-icon-button' -and [Math]::Abs($_.Current.BoundingRectangle.Width - 40) -lt 3 })
        if ($m.Count -eq 1 -and $seta.Count -ge 1 -and $k.Count -eq 1 -and (Textos $k[0]) -contains $Pedido -and $k[0].Current.ClassName -match '(^| )em-atendimento( |$)' -and @(Textos $crm | Where-Object { $_ -eq $cliente }).Count -ge 2) { $m[0] }
    }
    if (!$Abrir) { Diz "Conferido em $([int]$relogio.Elapsed.TotalSeconds) s. Parei antes de Abrir Moby."; exit 0 }

    Aciona $tres
    $item = Aguarda 'o item Abrir Moby' { $i = @(Todos $crm $CT::MenuItem | Where-Object { "$($_.Current.Name)".Trim() -ceq 'Abrir Moby' }); if ($i.Count -eq 1) { $i[0] } }
    Aciona $item; Diz 'Acionei Abrir Moby'
    [void](Aguarda 'o pedido aberto no MobyPharma, com Nova Formula liberada' { (NovaFormula) -eq $true })
    Diz "Pedido $Pedido aberto no MobyPharma em $([int]$relogio.Elapsed.TotalSeconds) s."; exit 0
}
catch { Diz "PAREI: $($_.Exception.Message)"; exit 1 }
