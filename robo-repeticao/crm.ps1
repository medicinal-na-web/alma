# Abre um pedido no MobyPharma pelo CRM do Formula Certa, no Chrome ja aberto e com login feito. Sem mouse e sem IA.
# .\crm.ps1 10718046          pesquisa, abre o atendimento, confere e PARA antes de Abrir Moby
# .\crm.ps1 10718046 -Abrir   faz o mesmo e aciona Abrir Moby
# -Pago: so o aprova.ps1 usa. Aceita tambem o atendimento em Pagamento 1.
# Nunca aciona Enviar orcamento, Finalizar, Pausar nem Transferir. Nao digita senha.
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [switch]$Abrir, [switch]$Pago, [int]$Espera = 40)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'comum.ps1')

try {
    $crm = Dono
    $busca = Aguarda 'a pesquisa de atendimentos' { Todos $crm $CT::Edit | Where-Object { $_.Current.Name -like 'Pesquisar por nome do cliente*' } | Select-Object -First 1 }
    if ((Menu3).Count) { throw 'Ja existe um atendimento aberto no CRM. Volte para a lista antes.' }
    if ((NovaFormula) -eq $true) { throw 'O MobyPharma ja esta com um pedido aberto. Feche antes.' }

    $v = $busca.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern); $busca.SetFocus(); $v.SetValue(''); $v.SetValue($Pedido)
    [void](Aguarda 'o numero do pedido na pesquisa' { $v.Current.Value -eq $Pedido }); Diz "Pesquisei o pedido $Pedido" # a lista filtra sozinha

    $cartao = Aguarda "um unico atendimento com o numero $Pedido" { $k = @(Cartoes); if ($k.Count -eq 1 -and (Textos $k[0]) -contains $Pedido) { $k[0] } }
    $t = @(Textos $cartao)
    $eu = @(Todos $crm $CT::Button | Where-Object { $n = "$($_.Current.Name)".Trim(); $n -and (($t -join '|') -match ('Atendente: ' + [regex]::Escape($n) + '(\||$)')) })
    if ($eu.Count -ne 1) { throw 'O atendimento nao esta no nome do usuario deste CRM. Nao assumo sozinho.' }
    $pode = if ($Pago) { '^(Em Atendimento|Aguardando Confirma..o|Pagamento \d)$' } else { '^(Em Atendimento|Aguardando Confirma..o)$' }
    if (!($t -match $pode)) { throw 'O atendimento nao esta num status que eu possa abrir.' }
    # Clicar no cartao so consulta. O telefone retoma o atendimento, que ja esta no nome deste usuario (conferido acima).
    $fone = @(Todos $cartao $CT::Group | Where-Object { $_.Current.ClassName -match 'card-novo-atendimento__header__acoes' } | ForEach-Object { Todos $_ $CT::Group } | Where-Object { !$_.Current.ClassName -and !$_.Current.Name })
    if ($fone.Count -ne 1) { throw "Achei $($fone.Count) botoes de telefone no cartao." }
    Aciona $fone[0]; Diz 'Retomei o atendimento'

    $tres = Aguarda "o atendimento $Pedido aberto para trabalhar" { Aberto $Pedido }
    if (!$Abrir) { Diz "Conferido em $([int]$relogio.Elapsed.TotalSeconds) s. Parei antes de Abrir Moby."; exit 0 }

    Escolhe $tres 'Abrir Moby'; Diz 'Acionei Abrir Moby'
    [void](Aguarda 'o pedido aberto no MobyPharma, com Nova Formula liberada' { (NovaFormula) -eq $true })
    Diz "Pedido $Pedido aberto no MobyPharma em $([int]$relogio.Elapsed.TotalSeconds) s."; exit 0
}
catch { Diz "PAREI: $($_.Exception.Message)"; exit 1 }
