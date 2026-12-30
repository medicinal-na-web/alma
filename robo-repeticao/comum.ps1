# Funcoes comuns de crm.ps1 e enviar.ps1: le o Chrome e o MobyPharma pela automacao do Windows, sem mouse.
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool PostMessageW(IntPtr h, uint m, IntPtr w, IntPtr l);'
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
# Em algumas maquinas o CRM mostra os botoes direto no atendimento, sem os tres pontinhos (SRV-MED-ROBO, 30/12). Finalizar fica ao lado e nunca e procurado.
function Direto($nome) { @(Todos $crm $CT::Button | Where-Object { "$($_.Current.Name)".Trim() -cmatch "^$nome$" -and $_.Current.BoundingRectangle.Width -gt 0 }) }
function TemAberto { [bool]((Menu3).Count -or (Direto 'Pausar').Count) }
function NovaFormula {
    $m = @(Janela 'MobyPharma'); if ($m.Count -ne 1) { return $null }
    $b = @(Todos $m[0] | Where-Object { $_.Current.Name -replace '&', '' -match '^Nova F.rmula$' })
    if ($b.Count -eq 1) { $b[0].Current.IsEnabled } else { $null }
}
function Dono { # janelas do Chrome com a tela Atendimentos; tem de haver uma so
    $c = @(Janela '^Atendimentos \| F.rmula ?Certa.*Chrome'); if ($c.Count -ne 1) { throw "Preciso de um Chrome com a tela Atendimentos do CRM. Achei $($c.Count)." }
    # Com outra janela por cima o Chrome para de se atualizar (visto em 25/12): minimizar e maximizar traz ele para a frente.
    $w = $c[0].GetCurrentPattern([Windows.Automation.WindowPattern]::Pattern); $w.SetWindowVisualState('Minimized'); Start-Sleep -Milliseconds 700; $w.SetWindowVisualState('Maximized')
    $c[0]
}
function VoltaAoCRM([switch]$Vazio) { # se houver pedido aberto no MobyPharma, devolve ao CRM. Nao grava nem envia nada
    # -Vazio: so depois de um ensaio. Pedido sem formula fica com Encaminhar CRM apagado, e a equipe sai pelo Cancelar (Ricardo, 30/12). Nao responde pergunta nenhuma.
    if ((NovaFormula) -ne $true) { return }
    $m = @(Janela 'MobyPharma')[0]; $b = @(Todos $m | Where-Object { "$($_.Current.Name)" -replace '&', '' -eq 'Encaminhar CRM' })
    if ($Vazio -and $b.Count -eq 1 -and !$b[0].Current.IsEnabled) {
        $x = @(Todos $m | Where-Object { "$($_.Current.Name)" -replace '&', '' -ceq 'Cancelar' })
        if ($x.Count -ne 1 -or !$x[0].Current.IsEnabled) { throw "Pedido vazio no MobyPharma e achei $($x.Count) Cancelar. Uma pessoa precisa sair dele." }
        [void][W.U]::PostMessageW([IntPtr]$x[0].Current.NativeWindowHandle, 0xF5, [IntPtr]::Zero, [IntPtr]::Zero); Diz 'Pedido vazio: acionei Cancelar no MobyPharma'
        [void](Aguarda 'o MobyPharma sair do pedido vazio. Se houver uma pergunta na tela, uma pessoa responde' { (NovaFormula) -eq $false }); return
    }
    if ($b.Count -ne 1 -or !$b[0].Current.IsEnabled) { throw 'Nao achei Encaminhar CRM liberado no MobyPharma.' }
    [void][W.U]::PostMessageW([IntPtr]$b[0].Current.NativeWindowHandle, 0xF5, [IntPtr]::Zero, [IntPtr]::Zero); Diz 'Acionei Encaminhar CRM'
    [void](Aguarda 'o MobyPharma devolver o pedido' { (NovaFormula) -eq $false })
}
function Entrega($lista, [datetime]$desde) { # como ficou a ultima mensagem da conversa, se ela for de $desde em diante. Vazio = ainda sem resposta do WhatsApp
    $l = @($lista); $d = @(0..($l.Count - 1) | Where-Object { "$($l[$_].Name)".Trim() -match '^\d\d/\d\d/\d{4} \d\d:\d\d$' }); if (!$d.Count) { return }
    $u = $d[-1]; $de = if ($d.Count -gt 1) { $d[-2] + 1 } else { 0 }
    if ([datetime]::ParseExact("$($l[$u].Name)".Trim(), 'dd/MM/yyyy HH:mm', $null) -lt $desde.AddMinutes(-1)) { return }
    if (@($l[$de..$u] | Where-Object { "$($_.ClassName)" -match 'error-message-icon' }).Count) { return 'NAO_ENTREGUE' } # o i vermelho vem antes da hora
    if (@($l[$u..($l.Count - 1)] | Where-Object { "$($_.Name)".Trim() -eq 'done_all' }).Count) { return 'ENTREGUE' } # os dois risquinhos vem depois
}
function Aberto($Pedido) { # se o atendimento deste pedido estiver aberto para trabalhar: os tres pontinhos ou, sem eles, 'direto' (um Abrir Moby e um Pausar na tela)
    $m = @(Menu3); $k = @(Cartoes) # a setinha de 40 px so existe fora do modo consulta
    $seta = @(Todos $crm $CT::Button | Where-Object { !"$($_.Current.Name)".Trim() -and $_.Current.ClassName -match 'mat-mdc-icon-button' -and [Math]::Abs($_.Current.BoundingRectangle.Width - 40) -lt 3 })
    $onde = if ($m.Count -eq 1) { $m[0] } elseif (!$m.Count -and (Direto 'Abrir Moby').Count -eq 1 -and (Direto 'Pausar').Count -eq 1) { 'direto' } else { $null }
    if (!$onde -or $seta.Count -lt 1 -or $k.Count -ne 1) { return $null }
    $t = @(Textos $k[0])
    if ($t -contains $Pedido -and $k[0].Current.ClassName -match '(^| )em-atendimento( |$)' -and @(Textos $crm | Where-Object { $_ -eq $t[0] }).Count -ge 2) { $onde }
}
function Escolhe($tres, $nome, [scriptblock]$apareceu) { # abre os tres pontinhos e aciona um item pelo nome exato ('.' = letra com acento)
    if ($tres -is [string]) { # botoes direto na tela. So repete o acionamento (a cada 5 s) quando ele apenas abre uma janela e $apareceu diz que ela ainda nao veio
        if (@('Abrir Moby', 'Enviar or.amento', 'Pausar') -cnotcontains $nome) { throw "Nao aciono $nome." }
        Aciona (Aguarda "o botao $nome liberado" { $b = @(Direto $nome); if ($b.Count -eq 1 -and $b[0].Current.IsEnabled) { $b[0] } })
        if (!$apareceu) { return }
        $script:abriu = Get-Date
        [void](Aguarda "a janela de $nome" { if (& $apareceu) { return $true }; if (((Get-Date) - $script:abriu).TotalSeconds -gt 5) { $b = @(Direto $nome); if ($b.Count -eq 1 -and $b[0].Current.IsEnabled) { Aciona $b[0] }; $script:abriu = Get-Date } })
        return
    }
    # Logo depois de Encaminhar CRM o primeiro acionamento se perde (visto em 25/12). Abrir o menu nao altera nada: repete a cada 5 s ate o menu aparecer.
    $script:abriu = [datetime]::MinValue
    $item = Aguarda "o item $nome" { if (!@(Todos $crm $CT::MenuItem).Count -and ((Get-Date) - $script:abriu).TotalSeconds -gt 5) { Aciona $tres; $script:abriu = Get-Date; Start-Sleep 1 }; $i = @(Todos $crm $CT::MenuItem | Where-Object { "$($_.Current.Name)".Trim() -cmatch "^$nome$" }); if ($i.Count -eq 1) { $i[0] } }
    Aciona $item
}
