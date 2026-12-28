# Da entrada na formula ja paga: abre o pedido pelo CRM, aprova UM orcamento e libera a tela. So o fila.ps1 usa valendo.
# .\aprova.ps1 <pedido> -Orcamento <n> -Cliente <n> -Valor 135.00 -Retirada "29/12/2026 16:00"            ensaio: vai ate "Dados corretos?" e cancela
# .\aprova.ps1 ... -Valendo              cria a requisicao de verdade. -PelaFila: a sessao ja foi autorizada por uma pessoa
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [Parameter(Mandatory = $true)][ValidatePattern('^\d{1,9}$')][string]$Orcamento,
    [Parameter(Mandatory = $true)][ValidatePattern('^\d+$')][string]$Cliente, [Parameter(Mandatory = $true)][ValidatePattern('^\d{1,6}\.\d\d$')][string]$Valor,
    [Parameter(Mandatory = $true)][ValidatePattern('^\d\d/\d\d/\d{4} \d\d:\d\d$')][string]$Retirada, [switch]$Valendo, [switch]$PelaFila)
$ErrorActionPreference = 'Stop'
$eu = (Get-Process -Id $PID).Path; $aprovou = $false
function Etapa($nome, $arquivo, [string[]]$resto) {
    Write-Host "=== $nome"
    & $eu -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot $arquivo) @resto
    if ($LASTEXITCODE -ne 0) { throw "A etapa '$nome' nao terminou." }
}
try {
    if ($Valendo -and !$PelaFila -and (Read-Host "Isto APROVA o orcamento $Orcamento do pedido $Pedido, de R$ $Valor, com retirada em $Retirada, e cria uma requisicao real. Digite APROVAR para seguir") -cne 'APROVAR') { Write-Host 'Cancelado.'; exit 1 }
    Etapa 'Abrir o pedido pago pelo CRM' 'crm.ps1' @($Pedido, '-Abrir', '-Pago')
    $r = @('aprovar', '-Pedido', $Pedido, '-Orcamento', $Orcamento, '-Cliente', $Cliente, '-Valor', $Valor, '-Retirada', $Retirada, '-PeloCiclo'); if ($Valendo) { $r += '-Valendo' }
    Etapa $(if ($Valendo) { 'Aprovar o orcamento' } else { 'Ensaiar a aprovacao' }) 'robo.ps1' $r
    $aprovou = [bool]$Valendo
    Etapa 'Liberar o CRM' 'liberar.ps1' @($Pedido)
    Write-Host $(if ($Valendo) { "Orcamento $Orcamento aprovado." } else { 'Ensaio da aprovacao completo. Nada foi aprovado.' }); exit 0
}
catch { Write-Host "PAREI: $($_.Exception.Message)$(if ($aprovou) { ' O orcamento JA FOI aprovado: nao repita.' })" -ForegroundColor Red; exit $(if ($aprovou) { 5 } else { 1 }) }
