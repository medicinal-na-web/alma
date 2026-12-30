# Ciclo completo de um pedido da fila.csv em um comando so: abre pelo CRM, repete, volta ao CRM, envia e libera a tela.
# .\ciclo.ps1 <pedido>                                      ensaio: abre o pedido e vai ate "Dados corretos?". Nao grava nem envia
# .\ciclo.ps1 <pedido> -Telefone <numero> -Gravar           grava, volta ao CRM, confere a tela de envio e PARA antes de enviar
# .\ciclo.ps1 <pedido> -Telefone <numero> -Gravar -Enviar   faz tudo: grava, confere, envia ao cliente e libera o CRM
# -PelaFila: so o fila.ps1 usa. Uma pessoa ja autorizou aquela sessao, entao nao pergunta a cada pedido.
# Cada etapa so comeca se a anterior terminou bem. Se uma parar, para tudo, e uma pessoa confere antes de rodar de novo.
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [ValidatePattern('^(\d{10,11})?$')][string]$Telefone = '',
    [switch]$Gravar, [switch]$Enviar, [switch]$PelaFila)
$ErrorActionPreference = 'Stop'
$relogio = [Diagnostics.Stopwatch]::StartNew(); $registro = Join-Path $PSScriptRoot 'registro.csv'
$eu = (Get-Process -Id $PID).Path; $gravou = $false

function Etapa($nome, $arquivo, [string[]]$resto) {
    Write-Host "=== $nome"
    & $eu -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot $arquivo) @resto
    if ($LASTEXITCODE -ne 0) { throw "A etapa '$nome' nao terminou." }
}
# O registro e lido como o robo grava: quando;pedido;requisicao;serie;situacao;orcamento;preco;detalhe
function Registrado($situacoes) { if (Test-Path $registro) { @(Import-Csv $registro -Delimiter ';' -Encoding UTF8 | Where-Object { $_.pedido -eq $Pedido -and $situacoes -contains $_.situacao }) } else { @() } }
# A mesma formula em outra quantidade e outra linha: na fila vem em capsulas e potes, e no registro a serie vira 4/60/2.
function Chave($x) { "$($x.requisicao)-$($x.serie)$(if ($x.capsulas -or $x.potes) { "/$($x.capsulas)/$($x.potes)" })" }

try {
    if ($Enviar -and !$Gravar) { throw '-Enviar so vale junto com -Gravar. Para enviar o que ja esta gravado, use o enviar.ps1.' }
    if ($Gravar -and !$Telefone) { throw 'Falta o -Telefone do cliente.' }
    $fila = @(Import-Csv (Join-Path $PSScriptRoot 'fila.csv') -Delimiter ';' | Where-Object { $_.pedido -eq $Pedido })
    if (!$fila.Count) { throw "A fila.csv nao tem o pedido $Pedido." }
    if ($Gravar) {
        $ja = @(Registrado 'GRAVADO', 'GRAVANDO' | ForEach-Object { Chave $_ })
        $repetida = @($fila | Where-Object { $ja -contains (Chave $_) })
        if ($repetida.Count) { throw "Ja gravada (ou parou no meio) neste pedido: $((@($repetida | ForEach-Object { Chave $_ })) -join ', '). Nao repito." }
        $aviso = if ($Enviar) { "Isto GRAVA $($fila.Count) orcamento(s) no pedido $Pedido e ENVIA ao telefone $Telefone. Digite GRAVAR E ENVIAR para seguir"; $senha = 'GRAVAR E ENVIAR' }
        else { "Isto GRAVA $($fila.Count) orcamento(s) no pedido $Pedido, sem enviar. Digite GRAVAR para seguir"; $senha = 'GRAVAR' }
        if (!$PelaFila -and (Read-Host $aviso) -cne $senha) { Write-Host 'Cancelado.'; exit 1 }
    }

    Etapa 'Abrir o pedido pelo CRM' 'crm.ps1' @($Pedido, '-Abrir')
    if (!$Gravar) {
        Etapa 'Ensaiar, sem gravar' 'robo.ps1' @('ensaio', '-Pedido', $Pedido, '-PeloCiclo')
        Etapa 'Liberar o CRM' 'liberar.ps1' @($Pedido, '-Ensaio')
        Write-Host "Ensaio completo em $([int]$relogio.Elapsed.TotalSeconds) s. Nada foi gravado nem enviado."; exit 0
    }
    $gravou = $true
    Etapa 'Repetir e gravar' 'robo.ps1' @('gravar', '-Pedido', $Pedido, '-PeloCiclo')

    # A mensagem leva o pedido inteiro. Conta com tudo o que o robo ja gravou nele; se houver algo de fora, o enviar.ps1 ve a diferenca e para.
    $fora = @(Registrado 'CANCELADO' | ForEach-Object { $_.orcamento }) # o cliente escolheu outra opcao
    $feitos = @(Registrado 'GRAVADO' | Where-Object { $fora -notcontains $_.orcamento }); $chaves = @($feitos | ForEach-Object { Chave $_ })
    $falta = @($fila | Where-Object { $chaves -notcontains (Chave $_) })
    if ($falta.Count) { throw "Sem registro de gravacao: $((@($falta | ForEach-Object { Chave $_ })) -join ', ')." }
    $pt = [Globalization.CultureInfo]::GetCultureInfo('pt-BR'); $soma = [decimal]0
    foreach ($f in $feitos) {
        if ($f.orcamento -notmatch '^\d+$' -or $f.preco -notmatch '^R\$ ?[\d.]+,\d\d$') { throw "Orcamento ou preco ilegivel no registro da $(Chave $f)." }
        $soma += [decimal]::Parse(($f.preco -replace '[^\d,]', ''), $pt)
    }
    $lista = @($feitos | ForEach-Object { $_.orcamento } | Sort-Object -Unique) -join ','
    if (@($lista -split ',').Count -ne $feitos.Count) { throw 'O registro tem o mesmo orcamento duas vezes.' }
    # Preco fora da faixa, sem preco anterior ou desconto que nao entrou: fica gravado, a tela e liberada e o cliente nao recebe.
    $preco = @($feitos | Where-Object { "$($_.detalhe)" -match 'PRECO: ' } | ForEach-Object { "$(Chave $_) $([regex]::Match($_.detalhe, 'PRECO: [^|]*').Value.Trim())" })
    if ($Enviar -and $preco.Count) {
        Etapa 'Voltar ao CRM e liberar, sem enviar' 'liberar.ps1' @($Pedido)
        Write-Host "NAO ENVIEI. $($preco -join '; '). Orcamentos $lista gravados; o vendedor confere o preco." -ForegroundColor Yellow; exit 4
    }
    $para = @($Pedido, '-Orcamentos', $lista, '-Total', $soma.ToString('N2', $pt), '-Telefone', $Telefone)

    if (!$Enviar -and $PelaFila) { # a tela de envio aberta travaria o proximo pedido da fila
        Etapa 'Voltar ao CRM e liberar, sem enviar' 'liberar.ps1' @($Pedido)
        Write-Host "Gravado em $([int]$relogio.Elapsed.TotalSeconds) s: orcamentos $lista. Nada foi enviado."; exit 0
    }
    if (!$Enviar) {
        Etapa 'Voltar ao CRM e conferir, sem enviar' 'enviar.ps1' $para
        Write-Host "Gravado e conferido em $([int]$relogio.Elapsed.TotalSeconds) s: orcamentos $lista. Nada foi enviado."; exit 0
    }
    $recusou = $false
    try { Etapa 'Voltar ao CRM, conferir e enviar' 'enviar.ps1' ($para + '-Enviar') } catch { if ($LASTEXITCODE -ne 3) { throw }; $recusou = $true }
    Etapa 'Liberar o CRM' 'liberar.ps1' @($Pedido)
    if ($recusou) { throw "Gravei os orcamentos $lista, mas o WhatsApp nao entregou a mensagem. Uma pessoa precisa falar com o cliente." }
    Write-Host "Ciclo completo em $([int]$relogio.Elapsed.TotalSeconds) s: orcamentos $lista. Rode a consulta 2."; exit 0
}
catch {
    Write-Host "PAREI O CICLO: $($_.Exception.Message)" -ForegroundColor Red
    if ($gravou) { Write-Host 'Pode ter gravado ou enviado alguma coisa. Confira o pedido, o registro.csv e a conversa antes de rodar de novo.' -ForegroundColor Red }
    exit 1
}
