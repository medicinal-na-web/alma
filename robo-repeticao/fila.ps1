# Pega os pedidos da fila do n8n, um por vez, e roda o ciclo.ps1 em cada um. Fica em execucao ate Ctrl+C ou existir PARAR.txt nesta pasta.
# .\fila.ps1 -GuardarChave      uma vez so: pede a chave da fila e guarda cifrada para este usuario do Windows (chave-fila.txt)
# .\fila.ps1                    so ensaia, mesmo que a fila peca para gravar ou enviar
# .\fila.ps1 -Gravar            pode gravar, nunca envia
# .\fila.ps1 -Gravar -Enviar    pode gravar e enviar. Pede uma confirmacao no comeco, que vale para toda a sessao
# .\fila.ps1 -Gravar -Enviar -Aprovar    tambem da entrada nas formulas ja pagas (cria a requisicao)
# -Uma: atende um pedido e termina. Se um pedido parar, a fila inteira para: a tela precisa de uma pessoa.
param([switch]$GuardarChave, [switch]$Gravar, [switch]$Enviar, [switch]$Aprovar, [switch]$Uma, [int]$Intervalo = 30)
$ErrorActionPreference = 'Stop'
$arqChave = Join-Path $PSScriptRoot 'chave-fila.txt'; $registro = Join-Path $PSScriptRoot 'registro.csv'
$eu = (Get-Process -Id $PID).Path
function Diz($t) { Write-Host ('{0:HH:mm:ss}  {1}' -f (Get-Date), $t) }

if ($GuardarChave) {
    do {
        $k = Read-Host 'Cole a chave da fila (nao aparece na tela)' -AsSecureString
        if ($k.Length -eq 1) { $c = "$(Get-Clipboard)".Trim(); if ($c) { $k = ConvertTo-SecureString $c -AsPlainText -Force }; $c = '' } # aqui o Ctrl+V chega como uma tecla so
        if ($k.Length -lt 8) { Write-Host "Vieram so $($k.Length) caracteres. Copie a chave de novo e cole com o botao direito do mouse." }
    } until ($k.Length -ge 8)
    $k | ConvertFrom-SecureString | Set-Content $arqChave -Encoding ASCII
    Write-Host 'Chave guardada. So este usuario, neste servidor, consegue usar.'; exit 0
}

function Chama($corpo) {
    $texto = (New-Object Net.NetworkCredential('', (ConvertTo-SecureString (Get-Content $arqChave)))).Password
    Invoke-RestMethod -Uri $url -Method Post -Headers @{ 'X-Alma-Fila' = $texto } -ContentType 'application/json' -Body ($corpo | ConvertTo-Json -Depth 5 -Compress) -TimeoutSec 30
}
function Confere($p) { # o que chega da rede e conferido antes de virar fila.csv
    if ("$($p.pedido)" -notmatch '^\d{6,10}$' -or "$($p.telefone)" -notmatch '^\d{10,11}$' -or @('ensaio', 'gravar', 'enviar', 'aprovar') -notcontains $p.modo -or !@($p.formulas).Count) { throw 'A fila devolveu um pedido incompleto.' }
    foreach ($f in @($p.formulas)) {
        if ($p.modo -eq 'aprovar') {
            if ("$($f.orcamento)" -notmatch '^\d{1,9}$' -or "$($f.cliente)" -notmatch '^\d+$' -or "$($f.preco)" -notmatch '^\d{1,6}\.\d\d$' -or "$($f.retirada)" -notmatch '^\d\d/\d\d/\d{4} \d\d:\d\d$') { throw 'A fila devolveu uma aprovacao incompleta.' }
            continue
        }
        if ("$($f.requisicao)" -notmatch '^\d{1,9}$' -or "$($f.serie)" -notmatch '^\d$' -or "$($f.cliente)" -notmatch '^\d+$' -or "$($f.capsulas)" -notmatch '^\d{0,3}$' -or "$($f.potes)" -notmatch '^\d{0,2}$' -or "$($f.original)" -notmatch '^([A-Z]{1,4}(/\d{1,4}(\.\d+)?){3})?$' -or "$($f.desconto)" -notmatch '^\d{0,2}$' -or "$($f.precoantes)" -notmatch '^(\d{1,6}(\.\d{1,2})?)?$' -or "$($f.precopago)" -notmatch '^(\d{1,6}(\.\d{1,2})?)?$' -or "$($f.qsp)" -cnotmatch '^[SN]$') { throw 'A fila devolveu uma formula incompleta.' }
    }
}

try {
    if ($Enviar -and !$Gravar) { throw '-Enviar so vale junto com -Gravar.' }
    if ($Aprovar -and !$Enviar) { throw '-Aprovar so vale junto com -Gravar -Enviar.' }
    $url = ''; foreach ($l in Get-Content (Join-Path $PSScriptRoot 'config.txt')) { if ($l -match '^\s*fila_url\s*=\s*(\S+)\s*$') { $url = $Matches[1] } }
    if ($url -notmatch '^https://' -and $url -notmatch '^http://127\.0\.0\.1[:/]') { throw 'Falta o fila_url no config.txt (tem de ser https).' }
    if (!(Test-Path $arqChave)) { throw 'Falta a chave. Rode: .\fila.ps1 -GuardarChave' }
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    if ($Gravar) {
        $senha = if ($Aprovar) { 'GRAVAR, ENVIAR E APROVAR' } elseif ($Enviar) { 'GRAVAR E ENVIAR' } else { 'GRAVAR' }
        if ((Read-Host "Esta sessao podera $senha sozinha todos os pedidos da fila. Digite $senha para seguir") -cne $senha) { Write-Host 'Cancelado.'; exit 1 }
    }
    Diz "Fila ligada. Pode: $(if ($Aprovar) { 'gravar, enviar e aprovar' } elseif ($Enviar) { 'gravar e enviar' } elseif ($Gravar) { 'gravar, sem enviar' } else { 'so ensaiar' })."
    $ultimo = ''; $falhas = 0
    while ($true) {
        if (Test-Path (Join-Path $PSScriptRoot 'PARAR.txt')) { Diz 'Achei o PARAR.txt. Fim.'; exit 0 }
        try { $p = Chama @{ acao = 'pegar' }; $falhas = 0 }
        catch { $falhas++; Diz "A fila nao respondeu ($falhas de 5)."; if ($falhas -ge 5) { throw 'A fila nao responde. Confira o n8n e a chave.' }; Start-Sleep -Seconds $Intervalo; continue }
        if ($p.tem -ne $true) {
            if ("$($p.motivo)" -ne $ultimo) { $ultimo = "$($p.motivo)"; Diz "$ultimo" }
            if ($Uma) { exit 0 }
            Start-Sleep -Seconds $Intervalo; continue
        }
        $ultimo = ''; Confere $p
        if ($p.modo -eq 'aprovar') { # formula ja paga: um orcamento por vez. Se um parar, os outros nao comecam.
            $feitas = 0; $codigo = 0
            foreach ($f in @($p.formulas)) {
                Diz "Pedido $($p.pedido), orcamento $($f.orcamento): $(if ($Aprovar) { 'dar entrada' } else { 'so ensaiar a entrada' })"
                $a = @("$($p.pedido)", '-Orcamento', "$($f.orcamento)", '-Cliente', "$($f.cliente)", '-Valor', "$($f.preco)", '-Retirada', "$($f.retirada)", '-PelaFila'); if ($Aprovar) { $a += '-Valendo' }
                & $eu -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'aprova.ps1') @a
                $codigo = $LASTEXITCODE; if ($codigo -eq 0 -or $codigo -eq 5) { $feitas++ }; if ($codigo -ne 0) { break }
            }
            $tudo = $feitas -eq @($p.formulas).Count
            $detalhe = if (!$Aprovar) { "Entrada so ensaiada: $feitas de $(@($p.formulas).Count). NADA APROVADO." } else { "ENTRADA: $feitas de $(@($p.formulas).Count) aprovado(s)." }
            $r = $null; foreach ($n in 1..5) { try { $r = Chama @{ acao = 'resultado'; pedido = "$($p.pedido)"; resultado = $(if ($tudo -and $Aprovar) { 'FEITO' } else { 'PAROU' }); orcamentos = @(); detalhe = $detalhe }; break } catch { Diz "Nao consegui anotar o resultado ($n de 5)."; Start-Sleep -Seconds ([Math]::Min($Intervalo, 10)) } }
            if ($codigo -ne 0) { throw "O pedido $($p.pedido) parou na entrada da formula. $detalhe Uma pessoa confere a tela." }
            if ($r.ok -ne $true) { throw "A entrada do pedido $($p.pedido) terminou, mas a fila nao anotou. Corrija na tabela antes de continuar." }
            Diz $detalhe; if ($Uma) { exit 0 }; continue
        }
        # Vale o menor entre o que a fila pede e o que esta sessao pode fazer.
        $modo = 'ensaio'; if ($Gravar -and $p.modo -ne 'ensaio') { $modo = 'gravar' }; if ($Enviar -and $p.modo -eq 'enviar') { $modo = 'enviar' }
        Diz "Pedido $($p.pedido), $(@($p.formulas).Count) formula(s), modo: $modo"
        # Controlado, cadastro e cliente do pedido ja foram conferidos no banco: a fila so entrega linha PRONTO.
        $linhas = @('pedido;requisicao;serie;cliente;cliente_pedido;itens_controlados;itens_sem_cadastro;capsulas;potes;original;desconto;precoantes;precopago;qsp') + @($p.formulas | ForEach-Object { "$($p.pedido);$($_.requisicao);$($_.serie);$($_.cliente);$($_.cliente);0;0;$($_.capsulas);$($_.potes);$($_.original);$($_.desconto);$($_.precoantes);$($_.precopago);$($_.qsp)" })
        Set-Content (Join-Path $PSScriptRoot 'fila.csv') $linhas -Encoding ASCII
        $resto = @("$($p.pedido)", '-Telefone', "$($p.telefone)", '-PelaFila'); if ($modo -ne 'ensaio') { $resto += '-Gravar' }; if ($modo -eq 'enviar') { $resto += '-Enviar' }
        $comecou = (Get-Date).AddSeconds(-1)
        & $eu -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'ciclo.ps1') @resto
        $ok = $LASTEXITCODE -eq 0; $semEnviar = $LASTEXITCODE -eq 4 # 4 = gravou, o preco ficou fora da faixa, nao enviou e a tela ja esta livre

        $orc = @(); if ($modo -ne 'ensaio' -and (Test-Path $registro)) {
            $gravadas = @(Import-Csv $registro -Delimiter ';' -Encoding UTF8 | Where-Object { $_.pedido -eq "$($p.pedido)" -and $_.situacao -eq 'GRAVADO' })
            $orc = @(foreach ($f in @($p.formulas)) { $g = @($gravadas | Where-Object { $_.requisicao -eq "$($f.requisicao)" -and $_.serie -eq "$($f.serie)$(if ("$($f.capsulas)$($f.potes)") { "/$($f.capsulas)/$($f.potes)" })" }) | Select-Object -Last 1; if ($g) { @{ requisicao = "$($f.requisicao)"; serie = "$($f.serie)"; capsulas = "$($f.capsulas)"; potes = "$($f.potes)"; orcamento = $g.orcamento; preco = ("$($g.preco)" -replace '[^\d,]', '') -replace ',', '.' } } })
        }
        $entrega = ''; $enviados = Join-Path $PSScriptRoot 'enviados.csv'
        if ($modo -eq 'enviar' -and (Test-Path $enviados)) { $u = @(Get-Content $enviados | Where-Object { $_ -like "*;$($p.pedido);*" })[-1]; if ($u -and [datetime]$u.Substring(0, 19) -ge $comecou -and $u -match ';(ENTREGUE|NAO_ENTREGUE|SEM_CONFIRMACAO)$') { $entrega = " Mensagem: $($Matches[1])." } }
        $fim = @{ acao = 'resultado'; pedido = "$($p.pedido)"; resultado = $(if ($ok) { 'FEITO' } else { 'PAROU' }); orcamentos = $orc; detalhe = $(if ($ok) { "Terminou no modo $modo.$entrega" } elseif ($semEnviar) { 'PRECO PARA O VENDEDOR: gravado, nao enviado. Conferir o preco antes de mandar ao cliente.' } elseif ($entrega) { "Parou no modo $modo.$entrega" } else { "Parou no modo $modo. Conferir a tela do servidor antes de repetir." }) }
        $avisou = $false; foreach ($n in 1..5) { try { $r = Chama $fim; $avisou = $r.ok -eq $true; break } catch { Diz "Nao consegui anotar o resultado ($n de 5)."; Start-Sleep -Seconds ([Math]::Min($Intervalo, 10)) } }
        if (!$ok -and !$semEnviar) { throw "O pedido $($p.pedido) parou. A fila para aqui, para uma pessoa conferir a tela." }
        if (!$avisou) { throw "O pedido $($p.pedido) terminou, mas a fila nao anotou. Corrija na tabela antes de continuar." }
        Diz "Pedido $($p.pedido) $(if ($semEnviar) { 'ficou para o vendedor' } else { 'terminado' }) e anotado na fila."
        if ($Uma) { exit 0 }
    }
}
catch { Write-Host "PAREI A FILA: $($_.Exception.Message)" -ForegroundColor Red; exit 1 }
