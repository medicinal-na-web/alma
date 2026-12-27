# O cliente escolheu uma das opcoes do pedido: marca os outros orcamentos como Cancelado, volta ao CRM e reenvia so os escolhidos.
# .\escolher.ps1 <pedido> -Cancelar 246259 -Ficam 246260                                  ensaio: abre, confere a lista e fecha o menu sem cancelar
# .\escolher.ps1 (o mesmo) -Telefone <numero> -Valendo             cancela, volta ao CRM, confere a mensagem e PARA antes de enviar
# .\escolher.ps1 (o mesmo) -Telefone <numero> -Valendo -Enviar     faz tudo e libera o CRM
# -Cancelar e -Ficam, juntos, tem de ser todos os orcamentos disponiveis do pedido. Se houver outro, para.
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [Parameter(Mandatory = $true)][ValidatePattern('^\d{5,8}(,\d{5,8})*$')][string]$Cancelar,
    [Parameter(Mandatory = $true)][ValidatePattern('^\d{5,8}(,\d{5,8})*$')][string]$Ficam, [ValidatePattern('^(\d{10,11})?$')][string]$Telefone = '', [switch]$Valendo, [switch]$Enviar)
$ErrorActionPreference = 'Stop'
$eu = (Get-Process -Id $PID).Path; $registro = Join-Path $PSScriptRoot 'registro.csv'; $mexeu = $false
function Etapa($nome, $arquivo, [string[]]$resto) {
    Write-Host "=== $nome"
    & $eu -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot $arquivo) @resto
    if ($LASTEXITCODE -ne 0) { throw "A etapa '$nome' nao terminou." }
}
try {
    if ($Enviar -and !$Valendo) { throw '-Enviar so vale junto com -Valendo.' }
    if ($Valendo -and !$Telefone) { throw 'Falta o -Telefone do cliente.' }
    if ($Valendo) {
        $senha = if ($Enviar) { 'CANCELAR E ENVIAR' } else { 'CANCELAR' }
        if ((Read-Host "Isto CANCELA $Cancelar no pedido $Pedido; ficam $Ficam. Digite $senha para seguir") -cne $senha) { Write-Host 'Desisti, nada mudou.'; exit 1 }
    }
    Etapa 'Abrir o pedido pelo CRM' 'crm.ps1' @($Pedido, '-Abrir')
    $resto = @('escolher', '-Pedido', $Pedido, '-Cancelar', $Cancelar, '-Ficam', $Ficam)
    if (!$Valendo) {
        Etapa 'Ensaiar a escolha, sem cancelar' 'robo.ps1' $resto
        Etapa 'Liberar o CRM' 'liberar.ps1' @($Pedido)
        Write-Host 'Ensaio completo. Nada foi cancelado nem enviado.'; exit 0
    }
    $mexeu = $true
    Etapa 'Cancelar os nao escolhidos' 'robo.ps1' ($resto + '-Valendo')
    $u = @(Import-Csv $registro -Delimiter ';' -Encoding UTF8 | Where-Object { $_.pedido -eq $Pedido -and $_.situacao -eq 'ESCOLHA' })[-1]
    if (!$u -or $u.preco -notmatch '^[\d.]+,\d\d$') { throw 'Nao achei o total da escolha no registro.' }
    $para = @($Pedido, '-Orcamentos', $u.orcamento, '-Total', $u.preco, '-Telefone', $Telefone)
    if (!$Enviar) {
        Etapa 'Voltar ao CRM e conferir a mensagem, sem enviar' 'enviar.ps1' $para
        Write-Host "Cancelados: $Cancelar. A mensagem tem so $($u.orcamento), total $($u.preco). Nada foi enviado."; exit 0
    }
    Etapa 'Voltar ao CRM, conferir e enviar' 'enviar.ps1' ($para + '-Enviar')
    Etapa 'Liberar o CRM' 'liberar.ps1' @($Pedido)
    Write-Host "Enviado so o escolhido: $($u.orcamento), total $($u.preco)."; exit 0
}
catch {
    Write-Host "PAREI: $($_.Exception.Message)" -ForegroundColor Red
    if ($mexeu) { Write-Host 'Algum orcamento pode ja estar cancelado. Confira o pedido antes de repetir.' -ForegroundColor Red }
    exit 1
}
