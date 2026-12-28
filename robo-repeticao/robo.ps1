# Robo de repeticao de formulas (MobyPharma / Formula Certa). Leia o LEIA.md antes.
# Uso:  .\robo.ps1            -> ensaio: vai ate "Dados corretos?", responde Nao e cancela (nao grava)
#       .\robo.ps1 inspecionar -> so le as janelas abertas e salva em inspecao.txt
#       .\robo.ps1 gravar      -> grava o orcamento (pede confirmacao)
#       .\robo.ps1 escolher -Pedido <n> -Cancelar a,b -Ficam c [-Valendo]  -> so o escolher.ps1 usa. Sem -Valendo so ensaia
#       .\robo.ps1 aprovar -Pedido <n> -Orcamento <n> -Cliente <n> -Valor 12.00 -Retirada "29/12/2026 16:00" [-Valendo]  -> orcamento pago vira requisicao. Sem -Valendo so ensaia
# Repete todas as linhas da fila.csv do mesmo pedido: o da primeira linha, ou -Pedido <numero>. -Linha <n> faz so aquela linha.
# -PeloCiclo: so o ciclo.ps1 e o aprova.ps1 usam. Ele ja pediu a confirmacao e o crm.ps1 acabou de abrir o pedido pelo numero, entao nao pergunta de novo.
# Para parar no meio: Ctrl+C, ou crie um arquivo PARAR.txt nesta pasta.
param([ValidateSet('ensaio','inspecionar','gravar','escolher','aprovar')][string]$Modo = 'ensaio', [int]$Linha = 0, [string]$Pedido = '', [string]$Pasta = $PSScriptRoot, [switch]$PeloCiclo, [string]$Cancelar = '', [string]$Ficam = '', [switch]$Valendo, [string]$Orcamento = '', [string]$Cliente = '', [string]$Valor = '', [string]$Retirada = '')
$ErrorActionPreference = 'Stop'
if ($ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage') {
    Write-Host 'Este servidor restringe scripts (modo de linguagem limitado). O TI precisa liberar este robo; nao tente contornar.' -ForegroundColor Red; exit 2
}
Add-Type -TypeDefinition ([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'Robo.cs')))

if ($Modo -eq 'inspecionar') {
    $saida = Join-Path $Pasta 'inspecao.txt'
    [IO.File]::WriteAllText($saida, [Robo]::Inspeciona(), [Text.Encoding]::UTF8)
    Write-Host "Pronto. Li as janelas, sem clicar em nada, e salvei em $saida"; exit 0
}

$cfg = New-Object Config
$cfg.PastaRegistro = $Pasta
foreach ($l in [IO.File]::ReadAllLines((Join-Path $Pasta 'config.txt'))) {
    if ($l -match '^\s*(\w+)\s*=\s*(.*?)\s*$') {
        switch ($Matches[1]) {
            'codigo_funcionario' { $cfg.CodigoFuncionario = $Matches[2] }
            'clientes_liberados' { $cfg.ClientesLiberados = $Matches[2] }
            'capsulas_permitidas' { $cfg.CapsulasPermitidas = $Matches[2] }
            'desconto_maximo'    { $cfg.DescontoMaximo = [int]$Matches[2] }
            'preco_sobe'         { $cfg.PrecoSobe = [int]$Matches[2] }
            'preco_cai'          { $cfg.PrecoCai = [int]$Matches[2] }
            'espera_segundos'    { $cfg.EsperaTelaSegundos = [int]$Matches[2] }
        }
    }
}
$dizer = [Action[string]] { param($s) Write-Host ((Get-Date).ToString('HH:mm:ss') + '  ' + $s) }
if ($Modo -eq 'escolher') {
    $um = { param($t) [string[]]@("$t" -split '[ ,;]+' | Where-Object { $_ }) }
    $robo = New-Object Robo($cfg, $dizer, [Func[string,bool]] { param($s) $false })
    if ($robo.Escolhe($Pedido, [string[]]@(& $um $Cancelar), [string[]]@(& $um $Ficam), [bool]$Valendo)) { exit 0 } else { exit 1 }
}
if ($Modo -eq 'aprovar') {
    $inv = [Globalization.CultureInfo]::InvariantCulture; $quando = [datetime]::MinValue; $v = [decimal]0
    if (![datetime]::TryParseExact($Retirada, 'dd/MM/yyyy HH:mm', $inv, 'None', [ref]$quando)) { Write-Host 'Informe -Retirada como "29/12/2026 16:00".' -ForegroundColor Red; exit 2 }
    if ($Valor -notmatch '^\d{1,6}(\.\d{1,2})?$') { Write-Host 'Informe -Valor como 1180.50.' -ForegroundColor Red; exit 2 }
    $v = [decimal]::Parse($Valor, $inv)
    if ($Valendo -and !$PeloCiclo) {
        $r = Read-Host "Isto APROVA o orcamento $Orcamento do pedido $Pedido, de R$ $Valor, com retirada em $Retirada, e cria uma requisicao real. Digite APROVAR para seguir"
        if ($r -cne 'APROVAR') { Write-Host 'Cancelado.'; exit 1 }
    }
    $robo = New-Object Robo($cfg, $dizer, [Func[string,bool]] { param($s) if ($PeloCiclo -and $s -match 'O pedido aberto no MobyPharma e o \d+\?$') { return $true }; return ((Read-Host ($s + ' (S/N)')) -match '^[sS]') })
    if ($robo.Aprova($Pedido, $Orcamento, $Cliente, $v, $quando, [bool]$Valendo)) { exit 0 } else { exit 1 }
}
$fila = @(Import-Csv -Path (Join-Path $Pasta 'fila.csv') -Delimiter ';')
if ($Linha -lt 0 -or $Linha -gt $fila.Count -or !$fila.Count) { Write-Host "A fila.csv nao tem a linha $Linha." -ForegroundColor Red; exit 2 }
if ($Linha) { $linhas = @($fila[$Linha - 1]) }
else { if (!$Pedido) { $Pedido = $fila[0].pedido }; $linhas = @($fila | Where-Object { $_.pedido -eq $Pedido }) }
if (!$linhas.Count) { Write-Host "A fila.csv nao tem o pedido $Pedido." -ForegroundColor Red; exit 2 }
$formulas = New-Object 'System.Collections.Generic.List[Pedido]'
foreach ($f in $linhas) {
    $p = New-Object Pedido
    $p.NumeroPedido = $f.pedido; $p.Requisicao = $f.requisicao; $p.Serie = $f.serie
    $p.Cliente = $f.cliente; $p.ClientePedido = $f.cliente_pedido
    $p.ItensControlados = $f.itens_controlados; $p.ItensSemCadastro = $f.itens_sem_cadastro
    if ($f.PSObject.Properties['qsp']) { $p.Qsp = "$($f.qsp)".Trim().ToUpper() }
    foreach ($c in 'Capsulas', 'Potes', 'Original', 'Desconto', 'PrecoAntes', 'PrecoPago') { if ($f.PSObject.Properties[$c]) { $p.$c = "$($f.$c)".Trim() } }
    $formulas.Add($p)
    Write-Host "Pedido $($p.NumeroPedido), requisicao $($p.Requisicao)-$($p.Serie), capsulas: $(if ($p.Capsulas) { $p.Capsulas } else { 'iguais' }), potes: $(if ($p.Potes) { $p.Potes } else { 'iguais' }), Q.S.P.: $($p.Qsp), modo: $Modo"
}
if ($Modo -eq 'gravar' -and !$PeloCiclo) {
    $r = Read-Host "Isto GRAVA $($formulas.Count) orcamento(s) no Formula Certa. Digite GRAVAR para seguir"
    if ($r -cne 'GRAVAR') { Write-Host 'Cancelado.'; exit 1 }
}
$perguntar = [Func[string,bool]] { param($s) if ($PeloCiclo -and $s -match 'O pedido aberto no MobyPharma e o \d+\?$') { return $true }; return ((Read-Host ($s + ' (S/N)')) -match '^[sS]') }
$robo = New-Object Robo($cfg, $dizer, $perguntar)
if ($robo.ExecutaTodas($formulas, ($Modo -eq 'gravar'))) { exit 0 } else { exit 1 }
