# Libera o CRM para o proximo pedido: pausa o atendimento aberto, com o status sugerido pelo CRM, e confere que voltou para a lista.
# -Ensaio: so depois de um ensaio. Sai do pedido vazio pelo Cancelar e aceita o CRM que ja voltou sozinho para a lista. Recusa se o robo gravou algo no pedido.
# .\liberar.ps1 <pedido>                So aceita o status Aguardando Confirmacao. Nao finaliza nem transfere.
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [int]$Espera = 40, [switch]$Ensaio)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'comum.ps1')
try {
    $registro = Join-Path $PSScriptRoot 'registro.csv'
    if ($Ensaio -and (Test-Path $registro) -and @(Import-Csv $registro -Delimiter ';' -Encoding UTF8 | Where-Object { $_.pedido -eq $Pedido -and $_.situacao -match '^(GRAVA|APROVA)' }).Count) { $Ensaio = $false; Diz 'O robo ja gravou neste pedido: nao uso o Cancelar.' }
    VoltaAoCRM -Vazio:$Ensaio; $crm = Dono # depois de um ensaio o pedido ainda esta aberto no MobyPharma
    $tres = Aguarda "o atendimento $Pedido aberto" { $a = Aberto $Pedido; if ($a) { $a } elseif ($Ensaio -and (Textos $crm) -match '^Procure o cliente para iniciar' -and !(TemAberto)) { 'lista' } }
    if ($tres -is [string] -and $tres -eq 'lista') { Diz 'O CRM ja estava na lista. Nao pausei.'; exit 0 }
    Escolhe $tres 'Pausar' { (Textos $crm) -contains 'Deseja pausar esse atendimento?' }
    [void](Aguarda 'a pergunta de pausar' { $x = Textos $crm; ($x -contains 'Deseja pausar esse atendimento?') -and @($x -match '^Aguardando Confirma..o$').Count })
    $status = @(Todos $crm $CT::ComboBox | Where-Object { "$($_.Current.Name)" -match '^Status' })
    if ($status.Count -ne 1 -or $status[0].Current.Name -notmatch 'Aguardando Confirma..o') { throw 'O status sugerido nao e Aguardando Confirmacao.' }
    $ok = @(Todos $crm $CT::Button | Where-Object { "$($_.Current.Name)".Trim() -ceq 'Confirmar' })
    if ($ok.Count -ne 1) { throw "Achei $($ok.Count) botoes Confirmar." }
    Aciona $ok[0]; Diz 'Pausei com o status Aguardando Confirmacao'
    [void](Aguarda 'a lista de atendimentos livre' { (Textos $crm) -match '^Procure o cliente para iniciar' -and !(TemAberto) })
    Diz "CRM livre para o proximo pedido, em $([int]$relogio.Elapsed.TotalSeconds) s."; exit 0
}
catch { Diz "PAREI: $($_.Exception.Message)"; exit 1 }
